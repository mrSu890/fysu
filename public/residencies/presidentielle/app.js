// Visite de la Résidence FYSU, suite présidentielle. Repère du modèle : x largeur, y profondeur (patio au fond), z hauteur, en mètres.
// Dans three.js : X = x, Y = z, Z = -y. Toute la lumière est précalculée, pour le jour et pour le soir.
import * as T from './three.module.min.js';
const $=i=>document.getElementById(i),coarse=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion:reduce)').matches,EYE=1.58;
const canvas=$('c');let R;
try{R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){$('lt').textContent='La 3D ne peut pas s’afficher sur cet appareil.';throw e}
R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=3.0;R.outputColorSpace=T.SRGBColorSpace;
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );','color = agxDefaultContrastApprox( color ); color = pow( max( color, 0. ), vec3( 1.18 ) ); { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = l + 1.16 * ( color - l ); }');
let quality=coarse?1.75:2;
const scene=new T.Scene();scene.background=new T.Color(0x0b0b0a);
const cam=new T.PerspectiveCamera(66,1,.04,60);cam.rotation.order='YXZ';

/* ---------- chargement ---------- */
const prog=p=>$('bar').firstChild.style.width=Math.round(p*100)+'%';
async function getModel(){
  const r=await fetch('model.json');if(!r.ok)throw Error('model '+r.status);
  const rd=r.body.getReader(),ch=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;prog(.6*Math.min(1,n/SIZE))}
  const j=JSON.parse(await new Blob(ch).text()),s=atob(j.data),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);
  j.buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();j.data=null;return j;
}
const SIZE=11e6,TL=new T.TextureLoader(),aniso=Math.min(8,R.capabilities.getMaxAnisotropy());
const tex=(f,srgb,rep=true)=>TL.loadAsync('t/'+f).then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t});

/* ---------- pièces : boîte de projection des reflets ---------- */
const v3=a=>new T.Vector3(a[0],a[2],-a[1]);
const PR=[];
function setZones(zn){for(const[n,x0,y0,x1,y1,c]of zn){const a=v3([Math.max(-1.7,x0),y0,n=='Galerie'?-.5:-.1]),b=v3([x1,y1,n=='Jardin'||n=='Patio'?4:3]);PR.push({n,r:[x0,y0,x1,y1],u:{bLo:{value:a.clone().min(b)},bHi:{value:a.clone().max(b)},bC:{value:v3(c)}}})}}
const U={mx:{value:0},tJ:{value:null},tS:{value:null},LMX:{value:10},time:{value:0}};
const EM={led:[16,28],ledk:[9,13],ledc:[5,16],ledw:[9,22],ledb:[6,34],omb:[1.6,3.2],spot:[14,14],bulb:[14,20],cel:[.10,.098],celb:[.25,.30]};

/* ---------- réflexions planes : sol satiné, eau, miroirs ---------- */
const mkRT=mip=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter,samples:mip?0:2});
const mirU={tMir:{value:null},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}},rtF=mkRT(true),rtM=mkRT(false),vcam=new T.PerspectiveCamera(),_p=new T.Plane(),_q=new T.Vector4(),_c4=new T.Vector4();
function planar(rt,P,N,mat4,hide){
  const cp=cam.position;if(cp.clone().sub(P).dot(N)<=0.01)return false;
  const refl=p=>p.sub(N.clone().multiplyScalar(2*p.clone().sub(P).dot(N)));
  vcam.position.copy(refl(cp.clone()));
  const f=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),t=refl(cp.clone().add(f)),u=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);u.reflect(N);
  vcam.up.copy(u);vcam.lookAt(t);vcam.near=cam.near;vcam.far=cam.far;vcam.updateMatrixWorld();vcam.projectionMatrix.copy(cam.projectionMatrix);
  mat4.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  _p.setFromNormalAndCoplanarPoint(N,P).applyMatrix4(vcam.matrixWorldInverse);_c4.set(_p.normal.x,_p.normal.y,_p.normal.z,_p.constant);
  const m=vcam.projectionMatrix,e=m.elements;_q.set((Math.sign(_c4.x)+e[8])/e[0],(Math.sign(_c4.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  _c4.multiplyScalar(2/_c4.dot(_q));e[2]=_c4.x;e[6]=_c4.y;e[10]=_c4.z+1-.002;e[14]=_c4.w;
  vcam.projectionMatrixInverse.copy(m).invert();
  hide.forEach(o=>o.visible=false);R.setRenderTarget(rt);R.clear();R.render(scene,vcam);R.setRenderTarget(null);hide.forEach(o=>o.visible=true);return true;
}

/* ---------- matières ---------- */
const E={},emis=[];
function patch(m,z,o){
  m.dithering=true;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,PR[z].u,U,o.floor?mirU:{},o.mir||{});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
varying vec3 vWP;${o.e?'attribute vec3 aJ;attribute vec3 aS;uniform float mx;varying vec3 vE;':''}${o.lm?'attribute vec2 aL;varying vec2 vL;':''}`)
     .replace('#include <project_vertex>',`#include <project_vertex>
vWP=(modelMatrix*vec4(transformed,1.)).xyz;${o.e?'vE=mix(aJ*aJ*aJ,aS*aS*aS,mx);':''}${o.lm?'vL=aL;':''}`);
    let f=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform vec3 bLo,bHi,bC;uniform float mx,LMX,time;${o.e?'varying vec3 vE;':''}${o.lm?'varying vec2 vL;uniform sampler2D tJ,tS;':''}
${o.floor||o.mir?'uniform sampler2D tMir;uniform mat4 mMir;uniform float uMir,uLod;':''}`);
    f=f.replace('#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',`reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
      { vec3 P=clamp(vWP,bLo+.01,bHi-.01);vec3 a=(bHi-P)/reflectVec,b=(bLo-P)/reflectVec,c=max(a,b);float d=min(min(c.x,c.y),c.z);reflectVec=normalize(P+reflectVec*d-bC); }`));
    f=f.replace('#include <lights_fragment_maps>',`
      vec3 bE=vec3(0.);float so=1.;
      ${o.lm?'{vec3 a=texture2D(tJ,vL).rgb,b=texture2D(tS,vL).rgb;bE=mix(a*a*a,b*b*b,mx)*LMX;}':''}
      ${o.e?'bE=vE*LMX;':''}
      irradiance+=bE*PI;
      ${o.lm||o.e?'so=clamp(dot(bE,vec3(.33))/'+(o.metal?'.05':'.10')+',.12,1.);':''}
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        radiance+=so*getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
      #endif`);
    if(o.floor)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec2 uv=q.xy/q.w;float D=length(vViewPosition);
        vec3 acc=vec3(0.);float w=0.;float st=.030*clamp(3./D,.35,1.8)*(roughnessFactor*2.2);
        for(int i=-7;i<=7;i++){float k=float(i)*.62;float g=exp(-k*k/7.);acc+=g*textureLod(tMir,uv+vec2((mod(float(i)+8.,2.)-.5)*st*.35,k*st),uLod+1.2).rgb;w+=g;}
        float c=saturate(dot(normalize(vViewPosition),normal));float fr=.030+.42*pow(1.-c,4.4);
        outgoingLight=mix(outgoingLight,totalDiffuse*(1.-fr*.6)+acc/w*fr,uMir); }
      #include <opaque_fragment>`);
    if(o.mir&&!o.water)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec3 r=texture2D(tMir,q.xy/q.w).rgb*vec3(.84,.86,.84);outgoingLight=mix(outgoingLight,r,uMir); }
      #include <opaque_fragment>`);
    if(o.water)f=f.replace('#include <opaque_fragment>',`
      { vec2 p=vWP.xz;vec2 w=vec2(sin(p.x*9.+time*.9+sin(p.y*7.))+.6*sin(p.y*15.-time*1.2+p.x*5.),sin(p.y*8.-time*.8+sin(p.x*6.))+.6*sin(p.x*13.+time*1.1))*.0042;
        vec4 q=mMir*vec4(vWP,1.);vec3 r=mix(outgoingLight*.0+vec3(.02),texture2D(tMir,q.xy/q.w+w).rgb,uMir);
        float c=saturate(normalize(vViewPosition).y*viewMatrix[1].y+dot(normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz)-normalize(vViewPosition).y*viewMatrix[1].y);
        float fr=.035+.965*pow(1.-c,4.6);outgoingLight=r;diffuseColor.a=clamp(fr*1.05+.03,0.,1.); }
      #include <opaque_fragment>`);
    if(o.clear)f=f.replace('#include <opaque_fragment>','{float c=saturate(dot(normalize(vViewPosition),normal)*(gl_FrontFacing?1.:-1.));float fr=.04+.96*pow(1.-abs(c),5.);diffuseColor.a=clamp(fr*'+o.clear+'+opacity,0.,1.);outgoingLight=(totalSpecular+totalDiffuse*.3)/max(diffuseColor.a,.02);}\n#include <opaque_fragment>');
    s.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>[o.e,o.lm,o.floor,!!o.mir,o.water,o.clear,o.metal].join();return m;
}
const nv=a=>new T.Vector2(a,a),C=c=>new T.Color(c[0],c[1],c[2]);
function material(n,g,D,mir){
  const d=D[n],o={e:!!g.ej,lm:!!g.l,metal:d.metal},two=['curt','leaf','cera','band','linen','l_shade','brass','bronze'].includes(n)?T.DoubleSide:T.FrontSide;
  if(d.smoke){const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d'),im=x.createImageData(64,256);for(let j=0;j<256;j++)for(let i=0;i<64;i++){const a=Math.sin(i/63*Math.PI)**1.6*(j/255)**1.4;im.data.set([225,220,212,a*62],(j*64+i)*4)}x.putImageData(im,0,0);return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,side:T.DoubleSide,color:0x777570})}
  if(d.ink)return new T.MeshBasicMaterial({color:0x080807,alphaMap:E[d.ink],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  if(d.glass){
    if(d.glass=='water'){o.mir=mir;o.water=true;return patch(new T.MeshStandardMaterial({color:0x223330,roughness:.05,transparent:true,depthWrite:false}),g.z,o)}
    if(d.glass=='gel')return patch(new T.MeshStandardMaterial({color:C(d.c),roughness:.12,transparent:true,opacity:.88,emissive:C(d.c),emissiveIntensity:.10}),g.z,o);
    o.clear=d.glass=='pane'?.75:1.1;return patch(new T.MeshStandardMaterial({color:0xffffff,roughness:.03,transparent:true,opacity:d.glass=='pane'?.012:.07,depthWrite:false,side:d.glass=='pane'?T.DoubleSide:T.FrontSide}),g.z,o);
  }
  if(d.ek&&!d.t){const m=new T.MeshBasicMaterial({color:0xffffff});emis.push([m.color,d.e,EM[d.ek],1]);return m}
  const p={roughness:d.r,metalness:d.metal||0,side:two,color:C(d.c)};
  if(d.t)p.map=E[d.t];if(d.n&&d.ns){p.normalMap=E[d.n];p.normalScale=nv(d.ns)}
  if(d.vc){p.vertexColors=true;p.color.multiplyScalar(1.5)}
  if(d.metal)p.envMapIntensity=1.25;
  if(d.mirror){o.mir=mir;return patch(new T.MeshStandardMaterial({color:C(d.c),metalness:1,roughness:.03}),g.z,o)}
  if(n=='plank'||n=='lava')o.floor=g.k=='q';
  const m=new T.MeshStandardMaterial(p);
  if(d.ek){m.emissive=new T.Color(1,1,1);m.emissiveMap=E[d.t];if(n=='cel'||n=='celb')m.color.set(0xffffff);emis.push([m.emissive,d.t=='celg'?[1,1,.86]:d.e,EM[d.ek],1])}
  return patch(m,g.z,o);
}

/* ---------- monde ---------- */
let META;const floors=[],mirrors=[],solid=[];let sky;
function build(j){
  META=j;setZones(j.zn);const B=j.buf,A=(K,d)=>new K(B,d[0],d[1]);U.LMX.value=j.lm;
  for(const g of j.g){
    const G=new T.BufferGeometry();let P;
    if(g.k=='q')P=A(Float32Array,g.p);else{const s=A(Int16Array,g.p);P=new Float32Array(s.length);for(let i=0;i<s.length;i+=3){P[i]=s[i]/3000+8.7;P[i+1]=s[i+1]/3000+8;P[i+2]=s[i+2]/3000+1.2}}
    const X=new Float32Array(P.length),n=A(Int8Array,g.n),N=new Int8Array(n.length);
    for(let i=0;i<P.length;i+=3){X[i]=P[i];X[i+1]=P[i+2];X[i+2]=-P[i+1];N[i]=n[i];N[i+1]=n[i+2];N[i+2]=-n[i+1]}
    G.setAttribute('position',new T.BufferAttribute(X,3));G.setAttribute('normal',new T.BufferAttribute(N,3,true));G.setAttribute('uv',new T.BufferAttribute(A(Float32Array,g.u),2));
    if(g.l)G.setAttribute('aL',new T.BufferAttribute(A(Float32Array,g.l),2));
    if(g.ej){G.setAttribute('aJ',new T.BufferAttribute(A(Uint8Array,g.ej),3,true));G.setAttribute('aS',new T.BufferAttribute(A(Uint8Array,g.es),3,true))}
    if(g.c){const s=A(Uint8Array,g.c),f=new Float32Array(s.length);for(let i=0;i<s.length;i++)f[i]=(s[i]/255)**2;G.setAttribute('color',new T.BufferAttribute(f,3))}
    G.setIndex(new T.BufferAttribute(A(Uint32Array,g.i),1));
    const d=j.mt[g.m],mu=d.mirror||(d.glass=='water'&&g.k=='q')?{tMir:{value:rtM.texture},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}}:{tMir:{value:rtM.texture},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}};
    const M=new T.Mesh(G,material(g.m,g,j.mt,mu));M.matrixAutoUpdate=false;M.userData={z:g.z,n:g.m};scene.add(M);
    if(M.material.transparent)M.renderOrder=d.glass=='gel'?1:d.glass=='solid'?3:d.ink?4:d.glass=='pane'?6:d.smoke?7:2;
    if(g.k=='q'&&!M.material.transparent)solid.push(M);
    if((g.m=='plank'||g.m=='lava')&&g.k=='q')floors.push(M);
    if(d.mirror||(d.glass=='water'&&g.k=='q')){G.computeBoundingBox();const c=G.boundingBox.getCenter(new T.Vector3()),nn=new T.Vector3(N[0],N[1],N[2]).normalize();mirrors.push({M,u:mu,P:c.clone(),N:nn,C:c,z:g.z})}
  }
  sky=new T.Mesh(new T.SphereGeometry(40,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{mx:U.mx,a0:{value:C([1*2.6*.945,.93*2.6,.84*2.6*1.17])},a1:{value:C([.62*2.6*.945,.76*2.6,2.6*1.17])},b0:{value:C([.55*.27*.885,.55*.27,.85*.27*1.36])},b1:{value:C([.1*.27*.885,.18*.27,.5*.27*1.36])}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform float mx;uniform vec3 a0,a1,b0,b1;void main(){float h=clamp(normalize(d).y/.8,0.,1.);gl_FragColor=vec4(mix(mix(a0,a1,h),mix(b0,b1,h),mx),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  sky.position.set(8.7,0,-7);scene.add(sky);
}
function setMix(k){U.mx.value=k;for(const[c,e,v]of emis){const a=v[0]*(1-k)+v[1]*k,w=[0,1,2].map(i=>META.wb.jour[i]*(1-k)+META.wb.soir[i]*k);c.setRGB(e[0]*a*w[0],e[1]*a*w[1],e[2]*a*w[2])}dirty=Math.max(dirty,2)}
const envs={};let pm;
function probes(k){// capture des reflets de chaque pièce, une fois par ambiance
  if(!envs[k]){pm??=new T.PMREMGenerator(R);const keep=U.mx.value;setMix(k);
    if(!Object.keys(envs).length){const z=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType}),dk=pm.fromCubemap(z.texture).texture;apply(PR.map(()=>dk))}
    let maps;for(let n=0;n<(Object.keys(envs).length?1:2);n++){maps=PR.map(p=>{const rt=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:false}),cc=new T.CubeCamera(.05,50,rt);cc.position.copy(p.u.bC.value);scene.add(cc);cc.updateMatrixWorld(true);cc.update(R,scene);scene.remove(cc);const o=pm.fromCubemap(rt.texture);rt.dispose();return o.texture});apply(maps)}
    envs[k]=maps;setMix(keep)}
  apply(envs[k]);
}
function apply(maps){scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.material.envMap=maps[o.userData.z]})}

/* ---------- déplacement ---------- */
const me={x:8.8,y:1,yaw:-.04,pit:-.04,h:-.54,eye:EYE,seat:null};
const ground=(x,y)=>x>7.6&&x<10&&y<2.76?(y<2.2?-.54:y<2.48?-.36:-.18):0;
function free(x,y,r=.2){for(const c of META.col){const a=Math.max(c[0]-x,0,x-c[2]),b=Math.max(c[1]-y,0,y-c[3]);if(a*a+b*b<r*r)return false}return true}
const CS=.1,NX=174,NY=138;let GR;const cx=i=>i*CS+.05,id=(i,j)=>j*NX+i;
function gridInit(){GR=new Uint8Array(NX*NY);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)GR[id(i,j)]=free(cx(i),cx(j),.22)?1:0}
function near(x,y,must){let b=-1,bd=1e9;for(let k=0;k<GR.length;k++)if(GR[k]&&(!must||must[k]<1e8)){const d=(cx(k%NX)-x)**2+(cx(Math.floor(k/NX))-y)**2;if(d<bd){bd=d;b=k}}return b}
function stand(){if(me.seat){const k=near(me.x,me.y);me.x=cx(k%NX);me.y=cx(Math.floor(k/NX));me.seat=null;me.eye=EYE}}
function step(dx,dy){stand();const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.05));let mv=false;
  for(let i=0;i<n;i++){const t=(a,b)=>free(a,b)&&(me.x=a,me.y=b,mv=true),a=dx/n,b=dy/n;t(me.x+a,me.y+b)||(Math.abs(a)>1e-5&&t(me.x+a,me.y))||(Math.abs(b)>1e-5&&t(me.x,me.y+b))}return mv}
function pathTo(x,y){
  const s=near(me.x,me.y),D=new Float32Array(NX*NY).fill(1e9),pv=new Int32Array(NX*NY).fill(-1);D[s]=0;const bk=[[s]];
  for(let b=0;b<bk.length;b++)for(const k of bk[b]||[]){if(Math.floor(D[k]*8)<b)continue;const i=k%NX,j=Math.floor(k/NX);
    for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)if(a||c){const I=i+a,J=j+c;if(I<0||J<0||I>=NX||J>=NY)continue;const q=id(I,J);if(!GR[q]||(a&&c&&!(GR[id(I,j)]&&GR[id(i,J)])))continue;const d=D[k]+Math.hypot(a,c);if(d<D[q]-1e-4){D[q]=d;pv[q]=k;const z=Math.floor(d*8);(bk[z]??=[]).push(q)}}}
  let e=near(x,y,D);if(e<0)return[];const out=[];for(;e>=0;e=pv[e])out.push([cx(e%NX),cx(Math.floor(e/NX))]);out.reverse();
  const los=(a,b)=>{const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.05);for(let i=1;i<n;i++)if(!free(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,.21))return false;return true};
  const r=[];let i=0;while(i<out.length-1){let k=i+1;for(let q=Math.min(out.length-1,i+70);q>i;q--)if(los(out[i],out[q])){k=q;break}r.push(out[k]);i=k}return r;
}
let path=[];
// nom, x, y, lacet, tangage, hauteur des yeux absolue si l'on s'assoit ou s'allonge
const SP=[["Entrée", 8.8, 1.0, -0.04, -0.02], ["Galerie", 12.3, 3.7, 1.56, -0.03], ["Patio", 10.95, 8.35, 2.41, -0.08, 1.45], ["Salon", 7.55, 9.5, 1.05, -0.16], ["Assis au salon", 3.9, 10.75, -0.13, 0.0, 0.66], ["Salle à manger", 6.6, 5.1, 1.06, -0.1], ["Cuisine", 2.0, 6.7, 1.57, -0.08], ["Thé et écoute", 8.95, 9.45, -0.41, -0.12], ["Bureau", 5.6, 2.65, 1.58, -0.08], ["Chambre", 12.6, 13.25, -2.39, -0.18], ["Allongé", 15.15, 10.72, 0.07, 0.0, 0.42], ["Bain", 13.4, 6.5, -1.13, -0.14], ["Dans l’eau", 16.4, 7.7, 1.5, 0.05, 0.42], ["Vasques", 15.5, 6.25, -1.97, -0.12], ["Seconde chambre", 13.25, 3.5, -2.18, -0.2], ["Salle de douche", 11.85, 2.4, 2.66, -0.14]];
function go(s){path=[];$('fade').style.opacity=1;setTimeout(()=>{[,me.x,me.y,me.yaw,me.pit]=s;if(s[5]!=null){me.seat=s[0];me.h=0;me.eye=s[5]}else{me.seat=null;me.eye=EYE;if(!free(me.x,me.y)){const k=near(me.x,me.y);me.x=cx(k%NX);me.y=cx(Math.floor(k/NX))}me.h=ground(me.x,me.y)}dirty=4;$('fade').style.opacity=0},still?0:270)}
const room=()=>{if(me.seat)return me.seat;const{x,y}=me;for(const p of PR){const[a,b,c,d]=p.r;if(x>=a&&x<c&&y>=b&&y<d)return p.n=='Galerie'&&x>7.6&&x<10&&y<2.76?'Entrée':p.n=='Salle à manger'&&x<2.9?'Cuisine':p.n=='Couloir'?'Galerie':p.n=='Bain'&&x>14.6&&y<6.7?'Vasques':p.n}return'Salon'};

/* ---------- commandes ---------- */
const keys={},J={x:0,y:0,id:null};let dirty=3,drag=null,hinted=false;
const hideHint=()=>{if(!hinted){hinted=true;setTimeout(()=>$('hint').style.opacity=0,1200)}};
canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),m:0};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.hypot(dx,dy);if(drag.m<6)return;const k=cam.fov*Math.PI/180/innerHeight*1.25;me.yaw+=dx*k;me.pit=Math.max(-1.3,Math.min(1.3,me.pit+dy*k));dirty=2;hideHint()});
const up=e=>{if(!drag||e.pointerId!=drag.id)return;const d=drag;drag=null;if(e.type=='pointerup'&&d.m<8&&performance.now()-d.t<450)tap(d.sx,d.sy)};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
const ray=new T.Raycaster();
function tap(x,y){hideHint();ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);const h=ray.intersectObjects(solid,false)[0];if(!h||me.seat=='Patio')return;const n=h.face.normal,q=h.point.clone().addScaledVector(n,Math.abs(n.y)>.5?0:.35);stand();path=pathTo(q.x,Math.min(13.6,-q.z));dirty=2}
const joy=$('joy'),kn=joy.firstElementChild;
const jm=e=>{const r=joy.getBoundingClientRect();let a=(e.clientX-r.left-52)/40,b=(e.clientY-r.top-52)/40;const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}J.x=a;J.y=b;kn.style.transform=`translate(${a*32}px,${b*32}px)`;path=[];dirty=2};
joy.addEventListener('pointerdown',e=>{J.id=e.pointerId;joy.setPointerCapture(J.id);jm(e);hideHint()});joy.addEventListener('pointermove',e=>e.pointerId==J.id&&jm(e));
for(const t of['pointerup','pointercancel'])joy.addEventListener(t,()=>{J.id=null;J.x=J.y=0;kn.style.transform=''});
const KM={ArrowUp:'f',KeyW:'f',KeyZ:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',ArrowRight:'r',KeyA:'sl',KeyQ:'sl',KeyD:'sr'};
addEventListener('keydown',e=>{const k=KM[e.code];if(k&&!$('plan').classList.contains('on')&&!document.activeElement?.closest?.('nav')){keys[k]=1;path=[];dirty=2;hideHint();e.preventDefault()}if(e.code=='Escape')$('plan').classList.remove('on')});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
$('nav').innerHTML=SP.map((s,i)=>`<button data-i="${i}">${s[0]}</button>`).join('');
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b){go(SP[+b.dataset.i]);hideHint();b.blur()}});
let want=0;
const ambiance=k=>{want=k;for(const[i,v]of[['mj',0],['ms',1]])$(i).setAttribute('aria-pressed',v==k);dirty=3;try{localStorage.setItem('residence-suite-ambiance',k)}catch(e){}};
$('mj').onclick=()=>ambiance(0);$('ms').onclick=()=>ambiance(1);

/* ---------- plan ---------- */
function drawPlan(){
  const Y=y=>16.4-y,B=(x0,y0,x1,y1,f,x='')=>`<rect x="${x0}" y="${Y(y1)}" width="${x1-x0}" height="${y1-y0}" fill="${f}" ${x}/>`,tx=(t,x,y)=>`<text x="${x}" y="${Y(y)+.15}">${t}</text>`,g='#39413a',s='#33312e';
  let h=B(-1.75,0,0,4.4,g)+B(17.4,0,19.15,4.4,g)+B(0,13.8,17.4,16.3,g)+B(0,0,17.4,13.8,'#4a3d32')+B(7.6,0,10,2.2,s)+B(10.1,0,12.7,2.75,s)+B(12.95,4.45,17.4,8.95,s)+B(7.3,4.6,11.4,8.8,g);
  for(const c of META.col){const w=c[2]-c[0],l=c[3]-c[1];if(c[0]<0||c[1]<0||c[2]>17.41||c[3]>13.75||w*l>14)continue;h+=B(...c,Math.min(w,l)<.13?'#0c0c0b':'#2b241e')}
  h+=B(1.92,10.17,6.38,11.07,'#b9b2a5')+B(1.92,11.07,2.82,13.03,'#b9b2a5')+B(5.48,11.07,6.38,12.3,'#b9b2a5')+B(3.44,11.6,4.84,12.5,'#1b2421')+B(3.44,5.15,4.46,8.25,'#a98a68')+B(9.35,11.4,10.45,12.5,'#a98a68')+B(14.25,10.3,16.05,12.4,'#b9b2a5','rx=".1"')+B(13.75,.85,15.85,2.65,'#b9b2a5','rx=".1"')+B(14,6.75,17,8.65,'#46655f')+B(7.75,5.15,8.95,7.75,'#46655f')+B(1.89,.95,2.81,3.35,'#a98a68')+B(13,8.9,17.4,9,'#a9d6c0')+B(0,5.25,.12,8.15,'#a9d6c0');
  for(const q of[[-.12,-.12,17.52,0],[-.12,4.4,0,13.8],[17.4,4.4,17.52,13.8],[11.5,13.8,11.6,16.3]])h+=B(...q,'#0c0c0b');
  h+=B(0,13.74,17.4,13.84,'#9fb4b4')+[2.2,2.48,2.76].map(y=>`<path d="M7.6 ${Y(y)}H10" stroke="#1b1712" stroke-width=".04"/>`).join('');
  h+=tx('Entrée',8.8,1.1)+tx('Bureau',4.3,2.3)+tx('Galerie',9.2,3.65)+tx('Douche',11.4,2.0)+tx('Chambre 2',15.3,3.4)+tx('Patio',10.2,6.6)+tx('Bain',15.5,7.7)+tx('Cuisine',1.8,6.7)+tx('Repas',5.9,6.7)+tx('Salon',4.4,9.5)+tx('Thé et écoute',10,10.0)+tx('Chambre',14.9,9.45)+tx('Jardin',5.2,15);
  h+=`<g transform="translate(${me.x} ${Y(me.y)}) rotate(${-me.yaw*180/Math.PI})"><path d="M0 0L-.6 -1.3L.6 -1.3Z" fill="#cfe6d9" opacity=".5"/><circle r=".2" fill="#fff"/></g>`;
  $('s0').innerHTML=h;
}
$('s0').onclick=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('s0').getScreenCTM().inverse()),k=near(p.x,Math.min(13.6,16.4-p.y));$('plan').classList.remove('on');go(['',cx(k%NX),cx(Math.floor(k/NX)),me.yaw,-.05])};
$('bp').onclick=()=>{drawPlan();$('plan').classList.add('on')};$('bx').onclick=()=>$('plan').classList.remove('on');

/* ---------- image ---------- */
function size(){
  const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,quality);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;
  cam.fov=Math.min(80,Math.max(58,2*Math.atan(Math.tan(31*Math.PI/180)/cam.aspect)*180/Math.PI));cam.updateProjectionMatrix();
  const a=w*pr,b=h*pr;rtF.setSize(Math.round(a*.4),Math.round(b*.4));rtM.setSize(Math.round(a*.7),Math.round(b*.7));mirU.uLod.value=Math.max(1,Math.log2(a*.4/200));dirty=3;
}
addEventListener('resize',size);
const FR=new T.Frustum(),PM=new T.Matrix4(),UP=new T.Vector3(0,1,0),lr=new T.Raycaster();let planarOn=true;
const seen=m=>{for(const k of[0,-.6,.6]){const q=m.C.clone().addScaledVector(m.N,.03);if(m.N.y>.5)q.z+=k;else q.z+=k*.8;const v=q.sub(cam.position);lr.set(cam.position,v.clone().normalize());lr.far=v.length()-.05;if(!lr.intersectObjects(solid,false).length)return true}return false};
let waterOn=false;
function draw(){
  cam.position.set(me.x,me.h+me.eye,-me.y);cam.rotation.set(me.pit,me.yaw,0);cam.updateMatrixWorld();
  mirU.uMir.value=0;mirrors.forEach(m=>m.u.uMir.value=0);waterOn=false;
  if(planarOn){
    FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));let b=null,bd=9;
    for(const m of mirrors){const d=m.C.distanceTo(cam.position)-(m.N.y>.5?1.2:0);if(d<bd&&cam.position.clone().sub(m.P).dot(m.N)>.02&&FR.intersectsObject(m.M)&&seen(m)){bd=d;b=m}}
    if(b&&planar(rtM,b.P,b.N,b.u.mMir.value,[b.M])){b.u.uMir.value=1;waterOn=b.N.y>.5}
    const keep=mirrors.map(m=>m.u.uMir.value);mirrors.forEach(m=>m.u.uMir.value=0);mirU.tMir.value=null;
    if(planar(rtF,new T.Vector3(0,0,0),UP,mirU.mMir.value,[...floors,sky])){mirU.tMir.value=rtF.texture;mirU.uMir.value=1}
    mirrors.forEach((m,i)=>m.u.uMir.value=keep[i]);
  }
  R.render(scene,cam);
}
function sim(dt){
  const f=(keys.f||0)-(keys.b||0)-J.y,s=(keys.sr||0)-(keys.sl||0)+J.x*.9,r=(keys.l||0)-(keys.r||0);
  if(r){me.yaw+=r*1.7*dt;dirty=2}
  if(Math.hypot(f,s)>.05){const v=1.6*dt,c=Math.cos(me.yaw),n=Math.sin(me.yaw);if(step((-n*f+c*s)*v,(c*f+n*s)*v))dirty=2}
  else if(path.length){let v=1.6*dt;while(path.length&&v>0){const[x,y]=path[0],d=Math.hypot(x-me.x,y-me.y);if(d<=v){me.x=x;me.y=y;path.shift();v-=d}else{me.x+=(x-me.x)/d*v;me.y+=(y-me.y)/d*v;v=0;if(!drag&&d>.5){let a=Math.atan2(-(x-me.x),y-me.y)-me.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));me.yaw+=a*Math.min(1,dt*2.4)}}}dirty=2}
  if(!me.seat){const h=ground(me.x,me.y);if(Math.abs(h-me.h)>.0005){me.h+=(h-me.h)*Math.min(1,dt*9);dirty=2}}
  const k=U.mx.value;if(k!=want){const q=still?want:Math.abs(want-k)<.004?want:k+Math.sign(want-k)*Math.min(Math.abs(want-k),dt/1.1);setMix(q);if(q==want)probes(want)}
}
let last=0,slow=0,label='';
function loop(t){
  requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;sim(dt);
  if(waterOn&&!still&&planarOn){U.time.value+=dt;dirty=Math.max(dirty,1)}
  if(dirty<=0||$('plan').classList.contains('on'))return;dirty--;draw();
  if(raw<.5){if(raw>.034){if(++slow>24){slow=0;if(quality>1){quality=Math.max(1,quality-.35);size()}else if(planarOn&&raw>.05)planarOn=false}}else slow=Math.max(0,slow-1)}
  const n=room();if(n!=label){label=n;$('rm').textContent=n;document.querySelectorAll('#nav button').forEach(b=>{const on=b.textContent==n;b.setAttribute('aria-current',on);if(on){const N=$('nav');N.scrollTo({left:b.offsetLeft-N.clientWidth/2+b.clientWidth/2,behavior:'smooth'})}})}
}
async function start(){
  try{
    const j=await getModel(),need=new Set();for(const g of j.g){const d=j.mt[g.m];if(d.t)need.add(d.t+'|1');if(d.n&&d.ns)need.add(d.n+'|0');if(d.ink)need.add(d.ink+'|2')}
    let n=0;const N=need.size+2,tick=()=>prog(.6+.35*(++n/N));
    await Promise.all([...[...need].map(async s=>{const[f,k]=s.split('|');E[f]=await tex(f+(k=='2'?'.png':'.jpg'),k=='1',!/^(celg|ink|tapis)/.test(f));tick()}),
      ...[['tJ','lm_jour'],['tS','lm_soir']].map(async([u,f])=>{const t=await tex(f+'.jpg',false,false);t.generateMipmaps=false;t.minFilter=T.LinearFilter;U[u].value=t;tick()})]);
    $('lt').textContent='Mise en lumière';await new Promise(r=>setTimeout(r,30));
    build(j);gridInit();size();let k=0;try{k=+localStorage.getItem('residence-suite-ambiance')||0}catch(e){}
    if(self.__mode!=null)k=self.__mode;ambiance(k);setMix(k);probes(k);prog(1);draw();
    const L=$('load');L.style.opacity=0;L.style.pointerEvents='none';setTimeout(()=>L.remove(),800);
    self.__v={me,go,draw,SP,sim,free,near,setMix,probes,ambiance,ground,pathTo,R,scene,step,set:q=>{Object.assign(me,q);draw()},spot(i,k){const s=SP[i];[,me.x,me.y,me.yaw,me.pit]=s;me.seat=s[5]!=null?s[0]:null;me.eye=s[5]??EYE;me.h=s[5]!=null?0:ground(me.x,me.y);want=k;setMix(k);probes(k);draw();$('rm').textContent=room()}};
    if(!self.__manual)requestAnimationFrame(loop);
  }catch(e){console.error(e);$('lt').textContent='La visite n’a pas pu se charger. Recharge la page, ou mets ton navigateur à jour.'}
}
start();
