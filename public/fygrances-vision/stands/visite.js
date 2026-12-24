// Visite des stands. Modèle en mètres : x largeur, y profondeur, z hauteur. Dans three.js : X=x, Y=z, Z=-y.
import * as T from './three.module.min.js';
const $=i=>document.getElementById(i),PI=Math.PI;
/* murs et meubles à ne pas traverser : [x0,y0,x1,y1] ; vues : [nom, x, y, vers x, vers y, vers z, champ] */
const ST={
 S:{nom:'Étagère',ex:1.18,box:[-2.5,-3.3,2.5,-.1],col:[[-.62,-.50,.62,0],[-2.4,-.42,-1.1,0],[1.1,-.42,2.4,0]],probe:[-.05,-.95,1.3],
  v:[['Face',0,-2.45,0,0,1.32],['Testeurs',-.12,-.98,-.2,-.3,1.0,50],['Niche',0,-1.15,0,-.1,1.52,58],['Coffret',.45,-.98,.33,-.3,.98,48],['De côté',1.25,-1.5,0,-.1,1.25]]},
 M:{nom:'Îlot',ex:1.08,box:[-6.7,-6.7,6.7,6.7],col:[[-1.2,-1.02,1.2,-.42],[-.93,-1.24,-.17,-1],[-1.2,.62,1.2,1.05],...[-4.4,0,4.4].flatMap(y=>[[-5.2,y-.3,-4.6,y+.3],[4.6,y-.3,5.2,y+.3]])],probe:[-.2,-1.35,1.45],
  v:[['Arrivée',-2.3,-3.9,0,-.1,1.15],['Testeurs',-.42,-1.62,-.42,-.72,.95,52],['Tiroir à touches',-.55,-1.62,-.55,-1.08,.86,55],['Coffret',.3,-1.42,.27,-.76,.95,46],['Niche',0,-.1,0,.75,1.46,74],['Vendeur',.35,.3,-.35,-1.6,1.1,74],['Dos',1.3,3.3,0,1.05,1.2]]},
 L:{nom:'Boutique',ex:1.3,box:[-3.8,-5.7,9.8,4.42],col:[[-4,-.2,.02,5],[5.6,-.2,10,5],[0,-.16,.24,.1],[3.71,.85,4.39,4.05],[.75,1.35,2.35,2.15],[.41,.41,.83,.83]],probe:[3.1,1.6,1.5],probe2:[1.6,1.0,1.55],
  v:[['Façade',1.9,-4.6,3.0,2,1.35],['Entrée',2.75,.1,3.5,3.4,1.2],['Comptoir',2.95,1.25,4.1,2.5,1.0,70],['Testeurs',3.35,1.55,4.0,1.6,.96,52],['Vitrine',1.55,.85,1.55,1.75,.9,68],['Vasque',3.2,3.95,4.05,3.65,.95,62],['Thé',1.65,3.6,1.65,4.7,1.25,64],['Mur de verre',4.85,1.4,5.8,2.6,1.25,74],['Vendeur',5.05,3.5,2.6,.6,1.0,74]]}
};
const TILE={oak:.9,yaki:.85,plaster:1.9,floor:2.6,stone:1.6,parquet:1,steel:.5,steeld:.5};
let R,cam,scene,canvas,cur=null,me={x:0,y:0,yaw:0,pit:0},fov=66,zoom=1,dirty=0,running=false,quality,to=null,targets=[],floors=[];
const TL=new T.TextureLoader(),cache={};
const tex=(n,srgb,rep)=>cache[n+rep]??=TL.loadAsync('t/'+n).then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/rep)}t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t});
/* sol satiné : réflexion plane floue */
const mir={tMir:{value:null},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:1}},vcam=new T.PerspectiveCamera();let rt;
function planar(){
 const cp=cam.position,rf=p=>(p.y=-p.y,p);vcam.position.copy(rf(cp.clone()));
 const f=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),t=rf(cp.clone().add(f)),u=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);u.y=-u.y;
 vcam.up.copy(u);vcam.lookAt(t);vcam.near=cam.near;vcam.far=cam.far;vcam.updateMatrixWorld();vcam.projectionMatrix.copy(cam.projectionMatrix);
 mir.mMir.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
 const P=new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(0,1,0),new T.Vector3(0,.013,0)).applyMatrix4(vcam.matrixWorldInverse),c=new T.Vector4(P.normal.x,P.normal.y,P.normal.z,P.constant),e=vcam.projectionMatrix.elements;
 const q=new T.Vector4((Math.sign(c.x)+e[8])/e[0],(Math.sign(c.y)+e[9])/e[5],-1,(1+e[10])/e[14]);c.multiplyScalar(2/c.dot(q));e[2]=c.x;e[6]=c.y;e[10]=c.z+1;e[14]=c.w;
 mir.uMir.value=0;mir.tMir.value=null;floors.forEach(o=>o.visible=false);R.setRenderTarget(rt);R.clear();R.render(scene,vcam);R.setRenderTarget(null);floors.forEach(o=>o.visible=true);mir.tMir.value=rt.texture;mir.uMir.value=1;
}
function patch(m,o){
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{eMax:{value:o.e}},o.floor?mir:{});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+(o.v?'attribute vec3 aE;varying vec3 vE;':'')).replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;'+(o.v?'vE=aE*aE;':''));
  let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float eMax;'+(o.v?'varying vec3 vE;':'')+(o.floor?'uniform sampler2D tMir;uniform mat4 mMir;uniform float uMir,uLod;':''));
  f=f.replace('#include <lights_fragment_maps>',`vec3 bE=vec3(0.);
   #ifdef USE_LIGHTMAP
   bE=texture2D(lightMap,vLightMapUv).rgb*eMax;
   #endif
   ${o.v?'bE=vE*eMax;':''}${o.soft?'bE=max(bE,vec3(.42,.38,.33));':''}
   irradiance+=bE*PI;float so=clamp(dot(bE,vec3(.33))/.09,.12,1.);
   #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
   radiance+=so*getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
   #ifdef USE_CLEARCOAT
   clearcoatRadiance+=so*getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);
   #endif
   #endif`);
  if(o.floor)f=f.replace('#include <opaque_fragment>',`{vec4 q=mMir*vec4(vWP,1.);vec2 uv=q.xy/q.w;float D=length(vViewPosition),rr=roughnessFactor,st=.05*rr*clamp(3./D,.35,1.8),w=0.;vec3 a=vec3(0.);
   for(int i=-6;i<=6;i++){float k=float(i)*.7,g=exp(-k*k/7.);a+=g*textureLod(tMir,uv+vec2((mod(float(i)+8.,2.)-.5)*st*.4,k*st),uLod+1.).rgb;w+=g;}
   float fr=.04+.6*pow(1.-saturate(dot(normalize(vViewPosition),normal)),4.2);outgoingLight=mix(outgoingLight,totalDiffuse*(1.-fr*.6)+a/w*fr*1.1,uMir);}
   #include <opaque_fragment>`);
  if(o.clear)f=f.replace('#include <premultiplied_alpha_fragment>','').replace('#include <opaque_fragment>','outgoingLight=totalDiffuse*diffuseColor.a+totalSpecular+totalEmissiveRadiance;\n#include <opaque_fragment>');
  s.fragmentShader=f};
 m.customProgramCacheKey=()=>[o.v,o.floor,o.clear,o.soft].join();return m}
const C=(r,g,b)=>new T.Color(r,g,b),V2=a=>new T.Vector2(a,a),Std=T.MeshStandardMaterial,Ph=T.MeshPhysicalMaterial,Ba=T.MeshBasicMaterial;
const SOLID={gold:[.80,.60,.38,.26,1],bronze:[.42,.25,.105,.3,1],black:[.010,.010,.010,.32],blackm:[.012,.012,.012,.62],ceil:[.016,.0145,.0125,.95],cream:[.70,.665,.60,.5],creamc:[.76,.735,.69,.8],wallm:[.60,.565,.51,.7],ceram:[.018,.017,.016,.42],bag:[.82,.81,.79,.8],insert:[.78,.775,.76,.95],lait:[.80,.74,.63,.35],liqn:[.55,.36,.17,.12],steml:[.10,.17,.06,.45],spathe:[.70,.72,.56,.22],spadix:[.62,.52,.16,.6],leaf:[.022,.06,.02,.28],branch:[.05,.032,.022,.75],incense:[.018,.014,.011,.95],plastic:[.012,.0115,.011,.3],cord:[.02,.018,.015,.8],liq:[.1,.06,.03,.1]};
const GLOW={led:[1,.74,.46,5],ledc:[1,.84,.64,5],hall:[1,.95,.88,6],diff:[1,.78,.52,4.2],fil:[1,.62,.28,9],lens:[1,.8,.58,9]};
async function material(n,g,e,lm,over){
 const o={e,v:g.k=='v',floor:false,soft:n=='spathe'},L=lm?{lightMap:lm}:{};
 const t=(f,s)=>tex(f+'.jpg',s,TILE[n]);let m;
 if(n=='oak')m=new Std({map:await t('oak',1),color:C(1.25,1.18,1.1),normalMap:await t('oak_n'),normalScale:V2(.45),roughnessMap:await t('oak_r'),roughness:.95,...L});
 else if(n=='yaki')m=new Std({map:await t('wood_col',1),color:C(.8,.78,.76),normalMap:await t('wood_n'),normalScale:V2(1.6),roughness:.42,...L});
 else if(n=='plaster')m=new Std({map:await t('plaster',1),normalMap:await t('plaster_n'),normalScale:V2(.5),roughness:.85,...L});
 else if(n=='floor'){o.floor=true;m=new Std({map:await t('floor',1),roughnessMap:await t('floor_r'),roughness:.62,...L})}
 else if(n=='stone'&&g.k!='v'){o.floor=true;m=new Std({map:await t('stone',1),roughness:.24,...L})}
 else if(n=='stone'||n=='parquet')m=new Std({map:await t(n,1),roughness:.38,...L});
 else if(n=='steel'||n=='steeld')m=new Std({color:n=='steel'?C(.60,.585,.565):C(.052,.048,.044),metalness:1,roughnessMap:await t('steel_r'),roughness:.66,normalMap:await t('steel_n'),normalScale:V2(.3),...L});
 else if(n=='white')m=new Std({color:C(.80,.79,.765),roughness:.85,...L});
 else if(['vialb','glassb','capb'].includes(n)){m=new Std({color:C(.0045,.0042,.004),roughness:.05,...L});m.userData.k=.62}
 else if(n=='gel')m=new Ph({color:C(.62,.40,.09),emissive:C(.20,.125,.025),roughness:.12,...L});
 else if(n.startsWith('pr:'))m=new Std({map:await tex(n.slice(3)+'.jpg',1,0),roughness:.85,...L});
 else if(n.startsWith('dec:')){const[,f,c]=n.split(':');m=new Std({color:c=='black'?C(.02,.02,.02):C(.70,.66,.55),alphaMap:await tex(f+'.png',0,0),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:.6})}
 else if(n=='celadon')m=new Ba({map:await tex('celadon.jpg',1,0),color:C(1.15,1.15,1.15)});
 else if(/^front|^sky/.test(n))m=new Ba({map:await tex(n+'.jpg',1,0),color:C(1.4,1.4,1.4)});
 else if(n=='washi'||n=='washio')m=new Ba({map:await tex('washi.jpg',1,.42),color:C(1.45,1.12,.78),side:T.DoubleSide});
 else if(GLOW[n]){const c=GLOW[n];m=new Ba({color:C(c[0]*c[3],c[1]*c[3],c[2]*c[3]),side:T.DoubleSide})}
 else if(['gclear','gar','gshelf','bulbg'].includes(n)){o.clear=true;o.v=false;o.e=1;m=new Std({color:n=='gshelf'?0x86a897:0xd8e4dc,emissive:n=='gshelf'?0x0c1612:0,transparent:true,opacity:n=='gshelf'?.18:n=='gar'?.03:.09,roughness:.05,premultipliedAlpha:true,depthWrite:false});m.userData.k=n=='gar'?.015:n=='gshelf'?.3:.8}
 else{const c=SOLID[n]||[.5,.5,.5,.6];m=new Std({color:C(c[0],c[1],c[2]),roughness:c[3],metalness:c[4]||0,side:n=='spathe'?T.DoubleSide:T.FrontSide,...L})}
 if(m.lightMap)m.lightMap.channel=1;m.dithering=true;
 if(m.isMeshBasicMaterial)return m;if(['yaki','oak','ceram','black','blackm','plastic'].includes(n))m.envMapIntensity=.5;if(m.userData.k)m.envMapIntensity=m.userData.k;return patch(m,o)}
/* chargement */
async function load(k,prog){
 const r=await fetch(`d/${k}.json`);if(!r.ok)throw Error('d '+r.status);const rd=r.body.getReader(),ch=[];let n=0;const total=SIZES[k];
 for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;prog(.7*Math.min(1,n/total))}
 const j=JSON.parse(await new Blob(ch).text()),s=atob(j.data),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);
 const buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),M=j.meta,A=(K,d)=>new K(buf,d[0],d[1]);
 scene=new T.Scene();scene.background=new T.Color(0x0b0c0a);floors=[];targets=[];
 const lm={};for(const g of['env','lm'])if(M.e[g]){const t=await TL.loadAsync(`d/${k}_${g}.jpg`);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;lm[g]=t}prog(.78);
 let c=0;await Promise.all(M.g.map(async g=>{
  const G=new T.BufferGeometry(),p=A(Float32Array,g.p),P=new Float32Array(p.length),q=A(Int8Array,g.n),N=new Int8Array(q.length);
  for(let i=0;i<p.length;i+=3){P[i]=p[i];P[i+1]=p[i+2];P[i+2]=-p[i+1];N[i]=q[i];N[i+1]=q[i+2];N[i+2]=-q[i+1]}
  G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(N,3,true));G.setAttribute('uv',new T.BufferAttribute(A(Float32Array,g.u),2));
  if(g.l)G.setAttribute('uv1',new T.BufferAttribute(A(Uint16Array,g.l),2,true));if(g.c)G.setAttribute('aE',new T.BufferAttribute(A(Uint8Array,g.c),3,true));G.setIndex(new T.BufferAttribute(A(Uint32Array,g.i),1));
  const l=lm[g.k]||null,m=await material(g.m,g,M.e[g.k]||1,l,0),o=new T.Mesh(G,m);o.matrixAutoUpdate=false;if(m.transparent)o.renderOrder=g.m.startsWith('dec')?1:2;
  G.computeBoundingBox();o.userData.cx=(G.boundingBox.min.x+G.boundingBox.max.x)/2;scene.add(o);if(g.k!='g')targets.push(o);if((g.m=='floor'||g.m=='stone')&&g.k!='v'&&!m.map?.x)floors.push(o);prog(.78+.17*(++c/M.g.length))}));
 /* capture des reflets : les spots y deviennent de vrais disques lumineux */
 const pm=new T.PMREMGenerator(R),tmp=[];for(const s of M.spots){const d=new T.Mesh(new T.CircleGeometry(.10,20),new Ba({color:C(s.c[0],s.c[1],s.c[2]).multiplyScalar(Math.min(60,s.w*.32)),side:T.DoubleSide}));d.position.set(s.p[0],s.p[2]-.02,-s.p[1]);d.rotation.x=PI/2;scene.add(d);tmp.push(d)}
 const cap=a=>{const rtc=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}),cc=new T.CubeCamera(.05,30,rtc);cc.position.set(a[0],a[2],-a[1]);scene.add(cc);cc.updateMatrixWorld(true);cc.update(R,scene);scene.remove(cc);const o=pm.fromCubemap(rtc.texture);rtc.dispose();return o.texture};
 mir.uMir.value=0;mir.tMir.value=null;const e1=cap(ST[k].probe);scene.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.material.envMap=e1});
 const e2=cap(ST[k].probe);scene.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial){o.material.envMap=e2;o.material.needsUpdate=true}});e1.dispose();
 tmp.forEach(d=>{d.geometry=new T.CircleGeometry(.024,20)});prog(1)}
let SIZES={S:1,M:1,L:1};
/* déplacement */
const free=(x,y,r=.2)=>{const s=ST[cur],b=s.box;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])return false;for(const c of s.col){const dx=Math.max(c[0]-x,0,x-c[2]),dy=Math.max(c[1]-y,0,y-c[3]);if(dx*dx+dy*dy<r*r)return false}return true};
function step(dx,dy){const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.04));let mv=0;for(let i=0;i<n;i++){const a=dx/n,b=dy/n,t=(x,y)=>free(x,y)&&(me.x=x,me.y=y,mv=1);t(me.x+a,me.y+b)||(Math.abs(a)>1e-5&&t(me.x+a,me.y))||(Math.abs(b)>1e-5&&t(me.x,me.y+b))}return mv}
const EYE=1.58;
function view(v,now){const a={x:v[1],y:v[2],yaw:Math.atan2(-(v[3]-v[1]),v[4]-v[2]),pit:Math.atan2(v[5]-EYE,Math.hypot(v[3]-v[1],v[4]-v[2])),z:(v[6]||66)/66};
 if(now||matchMedia('(prefers-reduced-motion:reduce)').matches){Object.assign(me,a);zoom=a.z;to=null}
 else{let d=a.yaw-me.yaw;a.yaw=me.yaw+Math.atan2(Math.sin(d),Math.cos(d));$('voile').style.opacity=1;setTimeout(()=>{Object.assign(me,a);zoom=a.z;to=null;size();dirty=4;$('voile').style.opacity=0},260)}size();dirty=4;
 document.querySelectorAll('#vues button').forEach(b=>b.setAttribute('aria-pressed',b.textContent==v[0]))}
function size(){if(!R)return;const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,quality);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;const base=Math.min(82,Math.max(58,2*Math.atan(Math.tan(28*PI/180)/cam.aspect)*180/PI));cam.fov=Math.max(18,Math.min(88,base*zoom));cam.updateProjectionMatrix();rt.setSize(Math.round(w*pr*.4),Math.round(h*pr*.4));mir.uLod.value=Math.max(1,Math.log2(w*pr*.4/200));dirty=3}
const keys={},J={x:0,y:0},ptr=new Map();let drag=null,pinch=0;
function init(){
 canvas=$('c3');R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.toneMapping=T.AgXToneMapping;quality=matchMedia('(pointer:coarse)').matches?1.75:2;
 T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );','color = agxDefaultContrastApprox( color ); color = pow( max( color, 0. ), vec3( 1.22 ) ); { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = l + 1.16 * ( color - l ); }');
 cam=new T.PerspectiveCamera(66,1,.04,40);cam.rotation.order='YXZ';rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const dist=()=>{const[a,b]=[...ptr.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.addEventListener('pointerdown',e=>{ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(ptr.size==2){pinch=dist();drag=null}else drag={sx:e.clientX,sy:e.clientY,t:performance.now(),m:0}});
 canvas.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptr.size==2){const d=dist();zoom=Math.max(.3,Math.min(1.3,zoom*pinch/d));pinch=d;size();return}
  if(!drag)return;drag.m+=Math.hypot(dx,dy);if(drag.m<6)return;const k=cam.fov*PI/180/innerHeight*1.2;me.yaw+=dx*k;me.pit=Math.max(-1.3,Math.min(1.2,me.pit+dy*k));dirty=2;hide()});
 const up=e=>{ptr.delete(e.pointerId);const d=drag;drag=null;if(d&&e.type=='pointerup'&&d.m<8&&performance.now()-d.t<450)tap(d.sx,d.sy)};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.3,Math.min(1.3,zoom*Math.exp(e.deltaY*.0012)));size()},{passive:false});
 const joy=$('joy'),kn=joy.firstElementChild;let id=null;const jm=e=>{const r=joy.getBoundingClientRect();let a=(e.clientX-r.left-50)/38,b=(e.clientY-r.top-50)/38;const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}J.x=a;J.y=b;kn.style.transform=`translate(${a*30}px,${b*30}px)`;to=null;dirty=2};
 joy.addEventListener('pointerdown',e=>{id=e.pointerId;joy.setPointerCapture(id);jm(e);hide()});joy.addEventListener('pointermove',e=>e.pointerId===id&&jm(e));for(const t of['pointerup','pointercancel'])joy.addEventListener(t,()=>{id=null;J.x=J.y=0;kn.style.transform=''});
 const KM={ArrowUp:'f',KeyW:'f',KeyZ:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',ArrowRight:'r',KeyA:'sl',KeyQ:'sl',KeyD:'sr'};
 addEventListener('keydown',e=>{if(!running)return;if(e.code=='Escape')return fermer();const k=KM[e.code];if(k){keys[k]=1;to=null;dirty=2;hide();e.preventDefault()}});addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});addEventListener('resize',size)}
const hide=()=>$('aide').style.opacity=0,ray=new T.Raycaster();
function tap(x,y){hide();ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);const h=ray.intersectObjects(targets,false)[0];if(!h)return;const X=h.point.x,Y=-h.point.z,d=Math.hypot(X-me.x,Y-me.y),gap=h.point.y<.05?0:.75;if(d<gap+.1){zoom=Math.max(.45,zoom*.8);size();return}to={x:me.x+(X-me.x)*(d-gap)/d,y:me.y+(Y-me.y)*(d-gap)/d};dirty=2}
let last=0,slow=0;
function loop(t){if(!running)return;requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;
 const f=(keys.f||0)-(keys.b||0)-J.y,s=(keys.sr||0)-(keys.sl||0)+J.x*.9,r=(keys.l||0)-(keys.r||0);if(r){me.yaw+=r*1.6*dt;dirty=2}
 if(Math.hypot(f,s)>.05){const v=1.5*dt,c=Math.cos(me.yaw),n=Math.sin(me.yaw);if(step((-n*f+c*s)*v,(c*f+n*s)*v))dirty=2}
 else if(to){const dx=to.x-me.x,dy=to.y-me.y,d=Math.hypot(dx,dy),v=Math.min(d,1.7*dt);if(d<.03||!step(dx/d*v,dy/d*v))to=null;dirty=2}
 if(dirty<=0)return;dirty--;draw();if(raw<.4){if(raw>.036){if(++slow>20){slow=0;if(quality>1){quality=Math.max(1,quality-.35);size()}}}else slow=Math.max(0,slow-1)}}
function draw(){cam.position.set(me.x,EYE,-me.y);cam.rotation.set(me.pit,me.yaw,0);cam.updateMatrixWorld();if(floors.length)planar();R.render(scene,cam)}
function clean(){scene?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.lightMap?.dispose();o.material.dispose()}});scene=null}
export function fermer(){running=false;$('visite').hidden=true;document.documentElement.style.overflow='';ptr.clear();window.__retour?.focus()}
export async function ouvrir(k,o={}){
 SIZES=window.TAILLES;$('visite').hidden=false;document.documentElement.style.overflow='hidden';$('vnom').textContent=ST[k].nom;$('vues').innerHTML=ST[k].v.map((v,i)=>`<button data-i="${i}">${v[0]}</button>`).join('');$('vues').onclick=e=>{const b=e.target.closest('button');if(b&&scene){hide();view(ST[k].v[+b.dataset.i])}};
 document.querySelectorAll('#vst button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==k));
 try{if(!R)init();if(cur!=k||!scene){$('charge').hidden=false;const bar=$('charge').querySelector('i');bar.style.width='0';running=false;clean();cur=k;await load(k,p=>bar.style.width=p*100+'%');if(cur!=k)return;R.toneMappingExposure=ST[k].ex*1.55;view(ST[k].v[0],true);$('aide').style.opacity=1}
 $('charge').hidden=true;size();if(!o.stop&&!running){running=true;last=performance.now();requestAnimationFrame(loop)}}
 catch(e){console.error(e);$('charge').hidden=false;$('charge').querySelector('p').textContent='La visite ne s’ouvre pas sur cet appareil. Les images restent disponibles sur la page.'}}
window.__v={view:(k,i)=>{view(ST[k].v[i],true);draw()},draw,ex:x=>R.toneMappingExposure=x,info:()=>R.info.render};
