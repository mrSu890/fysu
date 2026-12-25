// Visite de la maison du lac FYSU. Repère du modèle : x largeur, y profondeur (lac au sud), z hauteur, en mètres.
// Dans three.js : X = x, Y = z, Z = -y. Toute la lumière est précalculée, pour le jour et pour le soir.
import * as T from './three.module.min.js';
const $=i=>document.getElementById(i),coarse=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion:reduce)').matches,EYE=1.58;
const canvas=$('c');let R;
try{R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){$('lt').textContent='La 3D ne peut pas s’afficher sur cet appareil.';throw e}
R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=2;R.outputColorSpace=T.SRGBColorSpace;
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );','color = agxDefaultContrastApprox( color ); color = pow( max( color, 0. ), vec3( 0.98 ) ); { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = l + 1.08 * ( color - l ); }');
let quality=coarse?1.6:1.8,fin=false;const DPR=Math.min(devicePixelRatio||1,3);
const scene=new T.Scene();scene.background=new T.Color(0x0b0b0a);
const cam=new T.PerspectiveCamera(66,1,.05,900);cam.rotation.order='YXZ';

/* ---------- chargement ---------- */
const prog=p=>$('bar').firstChild.style.width=Math.round(p*100)+'%';
async function getModel(){
  const[jr,r]=await Promise.all([fetch('model.json'),fetch('model.bin')]);if(!jr.ok||!r.ok)throw Error('model '+jr.status+' '+r.status);
  const rd=r.body.getReader(),ch=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;prog(.6*Math.min(1,n/SIZE))}
  const j=await jr.json();
  j.buf=await new Response(new Blob(ch).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();j.data=null;return j;
}
const SIZE=18663573,TL=new T.TextureLoader(),aniso=Math.min(8,R.capabilities.getMaxAnisotropy());
const tex=(f,srgb,rep=true)=>TL.loadAsync('t/'+f).then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t});

/* ---------- pièces : boîte de projection des reflets ---------- */
const v3=a=>new T.Vector3(a[0],a[2],-a[1]);
const PR=[],ZL=[-3.2,0,3.6];
function setZones(zn){for(const[n,x0,y0,x1,y1,c,h,,,lv,fl]of zn){const a=v3([x0,y0,fl]),b=v3([x1,y1,h]);PR.push({n,lv,r:[x0,y0,x1,y1],u:{bLo:{value:a.clone().min(b)},bHi:{value:a.clone().max(b)},bC:{value:v3(c)}}})}}
const U={mx:{value:0},tJ:{value:null},tS:{value:null},LMX:{value:10},time:{value:0}};
const EM={"film":[1.5,1.7],"plafc":[1.2,1.0],"ledm":[4,8],"ledv":[3,5],"niche":[0,.42],"abatl":[1.2,7],"plafl":[1.7,2.2],"plafb":[.45,.8],"ledt":[1.2,5],"led":[16,15],"ledk":[9,13],"ledw":[9,12],"omb":[.25,2.4],"spot":[14,30],"bulb":[4,24],"celb":[.24,.30],"opal":[1,8]};

/* ---------- réflexions planes : sol satiné, eau, miroirs ---------- */
const mkRT=mip=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter,samples:mip?0:2});
const mkU=()=>({tMir:{value:null},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}}),mirL=[mkU(),mkU(),mkU()],rtF=mkRT(true),rtM=mkRT(false),vcam=new T.PerspectiveCamera(),_p=new T.Plane(),_q=new T.Vector4(),_c4=new T.Vector4();
function planar(rt,P,N,mat4,hide){hide=hide.filter(o=>o.visible);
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
    Object.assign(s.uniforms,PR[z].u,U,o.floor?mirL[PR[z].lv]:{},o.mir||{},o.brick?briU:{});if(o.floor)s.fragmentShader='#define FK '+o.fk+'\n'+s.fragmentShader;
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
      ${o.lm||o.e?'so=clamp(dot(bE,vec3(.33))/.12,'+(o.metal?'.6':'.15')+',1.);':''}
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        radiance+=so*getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
      #endif`);
    if(o.floor)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec2 uv=q.xy/q.w;float D=length(vViewPosition);
        vec3 acc=vec3(0.);float w=0.;float st=.030*clamp(3./D,.35,1.8)*(roughnessFactor*2.2);
        for(int i=-7;i<=7;i++){float k=float(i)*.62;float g=exp(-k*k/7.);acc+=g*textureLod(tMir,uv+vec2((mod(float(i)+8.,2.)-.5)*st*.3,k*st)*FK,uLod*FK+.5).rgb;w+=g;}
        float c=saturate(dot(normalize(vViewPosition),normal));float fr=.045+.62*pow(1.-c,4.4);
        outgoingLight=mix(outgoingLight,totalDiffuse*(1.-fr*.6)+acc/w*fr,uMir); }
      #include <opaque_fragment>`);
    if(o.mir&&!o.water)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec3 r=texture2D(tMir,q.xy/q.w).rgb*vec3(${o.tint});outgoingLight=mix(outgoingLight,r,uMir); }
      #include <opaque_fragment>`);
    if(o.water)f=f.replace('#include <opaque_fragment>',`
      { vec2 p=vWP.xz;float tt=time;vec2 w=vec2(sin(p.x*9.+tt*.9+sin(p.y*7.))+.6*sin(p.y*15.-tt*1.2+p.x*5.),sin(p.y*8.-tt*.8+sin(p.x*6.))+.6*sin(p.x*13.+tt*1.1));
        vec2 a=p*4.6;float cs=0.;for(int i=0;i<3;i++){float k=float(i);a+=vec2(sin(a.y*1.3+tt*.5+k*1.7),cos(a.x*1.2-tt*.45+k*2.3))*.75;cs+=1./(.12+abs(sin(a.x+a.y*.6)));}cs=pow(clamp(cs/15.,0.,1.),1.5);
        vec4 q=mMir*vec4(vWP,1.);vec3 r=mix(totalSpecular*.8+vec3(.012,.02,.02),texture2D(tMir,q.xy/q.w+w*.0075).rgb,uMir);
        vec3 V=normalize(vViewPosition),Nw=normalize((viewMatrix*vec4(normalize(vec3(w.x*.035,1.,w.y*.035)),0.)).xyz);
        float c=saturate(dot(V,Nw)),fr=.03+.97*pow(1.-c,4.4),lum=mix(1.,.30,mx);vec3 tint=(vec3(.014,.066,.060)+vec3(.030,.062,.056)*cs)*lum*float(${o.tl});
        float al=mix(.32+.12*cs,.60,1.-c);float A=clamp(fr+al*(1.-fr),0.,1.);outgoingLight=(r*fr+tint*al*(1.-fr))/A;diffuseColor.a=A; }
      #include <opaque_fragment>`);
    if(o.clear)f=f.replace('#include <opaque_fragment>','{float c=saturate(dot(normalize(vViewPosition),normal)*(gl_FrontFacing?1.:-1.));float fr=.04+.96*pow(1.-abs(c),5.);diffuseColor.a=clamp(fr*'+o.clear+'+opacity,0.,1.);outgoingLight=(totalSpecular+totalDiffuse*.3)/max(diffuseColor.a,.02);}\n#include <opaque_fragment>');
    if(o.brick)f=f.replace('#include <common>','#include <common>\nuniform sampler2D tB;uniform float uB;uniform vec2 rB;').replace('#include <opaque_fragment>',`
      { float jo=texture2D(map,vMapUv).r;vec2 n2=texture2D(normalMap,vNormalMapUv).xy*2.-1.;float D=length(vViewPosition);vec2 uv=gl_FragCoord.xy/rB,a=n2*.055*clamp(5./D,.45,1.4),q=vec2(.0045)*clamp(5./D,.5,1.5);
        vec3 r=vec3(0.);for(int i=0;i<4;i++){vec2 w=vec2(i<2?-1.:1.,mod(float(i),2.)*2.-1.);r+=texture2D(tB,clamp(uv+a+w*q,.002,.998)).rgb*.25;}
        vec3 g=r*vec3(.80,.97,.88)+bE*vec3(.055,.085,.068);g=mix(vec3(.30,.38,.34)*max(bE,vec3(.02)),g,uB);
        outgoingLight=mix(vec3(.05,.055,.052)*bE,g+totalSpecular*.6,smoothstep(.25,.75,jo));diffuseColor.a=1.; }
      #include <opaque_fragment>`);
    s.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>[o.e,o.lm,o.floor,!!o.mir,o.water,o.clear,o.metal,o.tint,o.brick,o.fk,o.tl,z&&0].join();return m;
}
const nv=a=>new T.Vector2(a,a),C=c=>new T.Color(c[0],c[1],c[2]);
const briU={tB:{value:null},uB:{value:0},rB:{value:new T.Vector2(1,1)}},rtB=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:2}),bricks=[];
const DBL=new Set(['voile','lame','galets','noyp','cera','porc','cuirt','velb','lin2','tissg','tissr','tissu','laqt','laqv','carro','matte','briq','blackm','inoxb','band','linen','velours','anthr','l_shade','abatl','brass','bronze','laim','leaf','pin','erable','arbres','arbresloin','omb','cuirn','mousse','niche','livre','terre']);
function material(n,g,D,mir){
  const d=D[n],o={e:!!g.ej,lm:!!g.l,metal:d.metal},two=DBL.has(n)?T.DoubleSide:T.FrontSide;
  if(d.marche){const m=new T.MeshStandardMaterial({color:C(d.c),roughness:.12,transparent:true,opacity:.86});return patch(m,g.z,o)}
  if(d.smoke)return new T.MeshBasicMaterial({visible:false});
  if(d.ink)return new T.MeshBasicMaterial({visible:false});
  if(d.glass=='garde')return patch(new T.MeshStandardMaterial({color:0x9fc4b2,roughness:.05,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide}),g.z,o);
  if(d.glass){
    if(d.glass=='brique'){o.brick=1;return patch(new T.MeshStandardMaterial({map:E[d.t],normalMap:E[d.n],normalScale:nv(.5),roughness:.12,side:T.DoubleSide,color:0xffffff}),g.z,Object.assign(o,{e:false}))}
    if(d.glass=='water'){o.mir=mir;o.water=true;o.tl={'Jardin intérieur':'1.',Dehors:'.95',Piscine:'.75'}[PR[g.z].n]||'.55';return patch(new T.MeshStandardMaterial({color:0x223330,roughness:.05,transparent:true,depthWrite:false}),g.z,o)}
    if(d.glass=='gel')return patch(new T.MeshStandardMaterial({color:C(d.c),roughness:.12,transparent:true,opacity:.88}),g.z,o);
    o.clear=d.glass=='pane'?.75:1.1;return patch(new T.MeshStandardMaterial({color:0xffffff,roughness:.03,transparent:true,opacity:d.glass=='pane'?.012:.07,depthWrite:false,side:d.glass=='pane'?T.DoubleSide:T.FrontSide}),g.z,o);
  }
  if(d.ek&&!d.t&&!(d.c[0]+d.c[1]+d.c[2])){const m=new T.MeshBasicMaterial({color:0xffffff,side:two});emis.push([m.color,d.e,EM[d.ek]||[1,1]]);return m}
  const p={roughness:d.r,metalness:d.metal||0,side:two,color:C(d.c)};
  if(d.t)p.map=E[d.t];if(d.n&&d.ns){p.normalMap=E[d.n];p.normalScale=nv(d.ns)}
  if(d.vc&&g.c){p.vertexColors=true;if(!d.feu&&n!='sol'&&n!='livre')p.color.multiplyScalar(1.5);if(n=='livre')p.color.set(1,1,1)}
  if(d.voile){p.transparent=true;p.opacity=d.op||.62;p.depthWrite=false;p.color.multiplyScalar(1.15)}
  if(d.metal)p.envMapIntensity=1.25;if(d.feu||n=='sol'||n=='mousse')p.envMapIntensity=0;
  if(d.mirror){o.mir=mir;o.tint=d.c.map(c=>(c*1.12).toFixed(3)).join();return patch(new T.MeshStandardMaterial({color:C(d.c),metalness:1,roughness:.03}),g.z,o)}
  if(n=='vert'||n=='plank'){o.floor=g.k=='q';o.fk=n=='vert'?'.45':'1.3'}
  const m=new T.MeshStandardMaterial(p);
  if(d.ek){m.emissive=new T.Color(1,1,1);if(d.t)m.emissiveMap=E[d.t];if(n=='celw')m.color.set(0xffffff);emis.push([m.emissive,d.t=='celg'?[1,1,.86]:d.e,EM[d.ek]||[1,1]])}
  return patch(m,g.z,o);
}

/* ---------- monde ---------- */
let META;const plantes=[],koi=[];
function nage(t){const m=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0);for(const M of koi){M.userData.D.forEach((d,i)=>{const a=d.p+t*d.v,x=d.x+Math.cos(a)*d.a,y=d.y+Math.sin(a)*d.b,vx=-Math.sin(a)*d.a*Math.sign(d.v),vy=Math.cos(a)*d.b*Math.sign(d.v);m.compose(new T.Vector3(x,d.z,-y),q.setFromAxisAngle(Y,Math.atan2(vy,vx)+Math.PI+.10*Math.sin(t*3+d.p)),new T.Vector3().setScalar(d.s));M.setMatrixAt(i,m)});M.instanceMatrix.needsUpdate=true}}
let META_;const VT=[],MS=[];const floors=[],mirrors=[],solid=[],herbes=[];let sky;
function build(j){
  META=j;setZones(j.zn);const B=j.buf,A=(K,d)=>new K(B,d[0],d[1]),dec=a=>{const f=new Float32Array(a.length);for(let i=0;i<a.length;i++)f[i]=(a[i]/255)**2;return f};U.LMX.value=j.lm;HT=j.hs;HT.z=A(Float32Array,HT.d);
  for(const g of j.g){
    const G=new T.BufferGeometry();let P;
    if(g.k=='q')P=A(Float32Array,g.p);else{const s=A(Int16Array,g.p);P=new Float32Array(s.length);for(let i=0;i<s.length;i++)P[i]=s[i]/g.e+j.C0[i%3]}
    const X=new Float32Array(P.length),n=A(Int8Array,g.n),N=new Int8Array(n.length);
    for(let i=0;i<P.length;i+=3){X[i]=P[i];X[i+1]=P[i+2];X[i+2]=-P[i+1];N[i]=n[i];N[i+1]=n[i+2];N[i+2]=-n[i+1]}
    G.setAttribute('position',new T.BufferAttribute(X,3));G.setAttribute('normal',new T.BufferAttribute(N,3,true));if(g.u)G.setAttribute('uv',new T.BufferAttribute(A(Float32Array,g.u),2));
    if(g.l)G.setAttribute('aL',new T.BufferAttribute(A(Float32Array,g.l),2));
    if(g.ej){G.setAttribute('aJ',new T.BufferAttribute(A(Uint8Array,g.ej),3,true));G.setAttribute('aS',new T.BufferAttribute(A(Uint8Array,g.es),3,true))}
    if(g.c)G.setAttribute('color',new T.BufferAttribute(dec(A(Uint8Array,g.c)),3));
    G.setIndex(new T.BufferAttribute(A(Uint32Array,g.i),1));G.computeBoundingSphere();
    const d=j.mt[g.m],mu={tMir:{value:rtM.texture},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}};
    const M=new T.Mesh(G,material(g.m,g,j.mt,mu));M.matrixAutoUpdate=false;M.userData={z:g.z,n:g.m,lv:PR[g.z].lv,q:g.k=='q'};scene.add(M);if(g.d!=null)(VT[g.d]??=[]).push(M);else MS.push(M);
    if(M.material.transparent)M.renderOrder=d.glass=='gel'?1:d.glass=='solid'?3:d.voile?5:d.glass=='pane'?6:2;
    if(d.glass=='brique')bricks.push(M);
    if(g.k=='q'&&!M.material.transparent)solid.push(M);
    if((g.m=='vert'||g.m=='plank')&&g.k=='q'&&N[1]>100)floors.push(M);
    if(d.mirror||d.glass=='water'){G.computeBoundingBox();const B=G.boundingBox.clone(),c=B.getCenter(new T.Vector3()),nn=new T.Vector3(N[0],N[1],N[2]).normalize();mirrors.push({M,B,u:mu,P:c.clone(),N:nn,C:c,z:g.z})}
  }
  // herbe : touffes par cases de 10 m
  {const h=j.herbe,p=A(Float32Array,h.p),tj=A(Uint8Array,h.j),ts=A(Uint8Array,h.s),t=A(Float32Array,h.t),tc=dec(A(Uint8Array,h.c)),X=new Float32Array(t.length);for(let i=0;i<t.length;i+=3){X[i]=t[i];X[i+1]=t[i+2];X[i+2]=-t[i+1]}
    const pos=new T.BufferAttribute(X,3),co=new T.BufferAttribute(tc,3),ix=new T.BufferAttribute(A(Uint16Array,h.i),1),mt=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
    mt.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 iJ,iS;uniform float mx,LMX;').replace('#include <color_vertex>','#include <color_vertex>\nvColor*=mix(iJ*iJ*iJ,iS*iS*iS,mx)*LMX;')};
    const cs={};for(let i=0;i<p.length/5;i++)(cs[Math.floor(p[i*5]/10)+'_'+Math.floor(p[i*5+1]/10)]??=[]).push(i);const M4=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0);
    for(const k in cs){const L=cs[k],G=new T.BufferGeometry();G.setAttribute('position',pos);G.setAttribute('color',co);G.setIndex(ix);const a=new Uint8Array(L.length*3),b=new Uint8Array(L.length*3),I=new T.InstancedMesh(G,mt,L.length),c=new T.Vector3();
      L.forEach((i,k)=>{const o=i*5,v=new T.Vector3(p[o],p[o+2],-p[o+1]);c.add(v);for(let u=0;u<3;u++){a[k*3+u]=tj[i*3+u];b[k*3+u]=ts[i*3+u]}I.setMatrixAt(k,M4.compose(v,q.setFromAxisAngle(Y,p[o+3]),new T.Vector3().setScalar(p[o+4])))});
      G.setAttribute('iJ',new T.InstancedBufferAttribute(a,3,true));G.setAttribute('iS',new T.InstancedBufferAttribute(b,3,true));I.computeBoundingSphere();I.userData={c:c.divideScalar(L.length)};herbes.push(I);scene.add(I)}}
  // plantes : copies d'un même modèle, éclairées par leur place dans le jardin
  {const h=j.jard,I=A(Float32Array,h.ins),nI=I.length/9,geo=h.pr.map(p=>{const s=A(Int16Array,p.p),X=new Float32Array(s.length);for(let i=0;i<s.length;i+=3){X[i]=s[i]/h.q;X[i+1]=s[i+2]/h.q;X[i+2]=-s[i+1]/h.q}return{pos:new T.BufferAttribute(X,3),c:new T.BufferAttribute(dec(A(Uint8Array,p.c)),3),j:new T.BufferAttribute(A(Uint8Array,p.j),3,true),s:new T.BufferAttribute(A(Uint8Array,p.s),3,true),i:new T.BufferAttribute(A(Uint16Array,p.i),1),e:p.e}});
    const mt=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});mt.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 pJ,pS;attribute vec4 iF;uniform float mx,LMX;').replace('#include <color_vertex>','#include <color_vertex>\nvColor*=mix(pJ*pJ*pJ*iF.x,pS*pS*pS*iF.yzw,mx)*LMX;')};
    const mk=(k,L)=>{const g=geo[k],G=new T.BufferGeometry();G.setAttribute('position',g.pos);G.setAttribute('color',g.c);G.setAttribute('pJ',g.j);G.setAttribute('pS',g.s);G.setIndex(g.i);const f=new Float32Array(L.length*4),M=new T.InstancedMesh(G,mt,L.length),m=new T.Matrix4(),c=new T.Vector3();L.forEach((q,n)=>{m.makeScale(q[4],q[4],q[4]).setPosition(q[1],q[3],-q[2]);M.setMatrixAt(n,m);f.set([q[5],q[6],q[7],q[8]],n*4);c.add(new T.Vector3(q[1],q[3],-q[2]))});G.setAttribute('iF',new T.InstancedBufferAttribute(f,4));M.computeBoundingSphere();M.userData={c:c.divideScalar(L.length),r:M.boundingSphere.radius,e:g.e};scene.add(M);return M};
    const cs={};for(let i=0;i<nI;i++){const q=[...I.subarray(i*9,i*9+9)],x=q[1],y=q[2],z=x>7.7&&x<11.4&&y>7&&y<17?'p':y>21?(x<11?'no':'ne'):x<0?(y>6?'oh':'ob'):x>26?(y>8?'eh':'eb'):x<13?'so':'se';(cs[q[0]+z]??=[q[0],[]])[1].push(q)}
    for(const k in cs)plantes.push(mk(cs[k][0],cs[k][1]));
    // carpes
    const R0=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();for(let k=0;k<4;k++){const L=[],D=[];for(let i=0;i<5;i++){const cour=i<3,o=cour?[9.55,8.6+R0()*4.2,-.20]:[[8.6,26.4],[16.8,26.6]][i-3].concat(-.62);D.push({x:o[0],y:o[1],z:o[2]-R0()*.08,a:cour?.7+R0()*.7:.7+R0()*.9,b:cour?.8+R0()*1.2:.9+R0()*1.4,v:(.16+R0()*.14)*(R0()<.5?-1:1),p:R0()*6.3,s:.8+R0()*.45});L.push([0,0,0,0,1,.75,1,.95,.85])}const M=mk(h.koi[k],L);M.frustumCulled=false;M.userData.D=D;M.renderOrder=0;koi.push(M)}nage(0)}
  // flammes
  {const r=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})(),P=[],V=[],I=[],f=(x,y,z,h)=>{for(const a of[0,1.57]){const b=a+r()*3,c=Math.cos(b)*h*.3,d=Math.sin(b)*h*.3,k=P.length/3;P.push(x-c,z,-y+d,x+c,z,-y-d,x+c,z+h,-y-d,x-c,z+h,-y+d);V.push(0,0,1,0,1,1,0,1);I.push(k,k+1,k+2,k,k+2,k+3)}};
for(const q of j.feu)f(...q);
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(V,2));G.setIndex(I);const m=new T.MeshBasicMaterial({map:E.flamme,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});emis.push([m.color,[1,1,1],[1.5,2.2]]);const M=new T.Mesh(G,m);M.renderOrder=7;scene.add(M)}
  // paysage peint à 360°, bande fine à l’horizon et ciel au-dessus
  const u={mx:U.mx,a0:{value:null},a1:{value:null},b0:{value:null},b1:{value:null},ca:{value:null},cb:{value:null}};
  sky=new T.Mesh(new T.SphereGeometry(600,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 d;varying vec3 e;void main(){d=position;e=cameraPosition;vec4 w=vec4(position+cameraPosition,1.);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 d,e;uniform float mx;uniform sampler2D a0,a1,b0,b1,ca,cb;
      vec3 P(sampler2D s,sampler2D t,vec2 u){vec3 a=u.x<.5?textureLod(s,vec2(clamp(u.x*2.,.0002,.9998),u.y),0.).rgb:textureLod(t,vec2(clamp(u.x*2.-1.,.0002,.9998),u.y),0.).rgb;return a*a*a;}
      void main(){vec3 n=normalize(d);vec3 o=e-vec3(13.,1.8,2.);o.y*=.35;vec3 q=normalize(n*420.+o);float lat=asin(clamp(q.y,-1.,1.))*57.29578,u=fract(.5+atan(q.x,-q.z)/6.2831853),v=(lat+14.)/45.;
        vec3 c=vec3(0.),h=c;float k=smoothstep(25.,30.,lat);
        if(k<1.){vec2 w=vec2(u,clamp(v,.004,.996));if(mx<1.)c+=P(a0,a1,w)*(1.-mx);if(mx>0.)c+=P(b0,b1,w)*mx;}
        if(k>0.){vec2 w=vec2(u,clamp(lat/90.,.004,.996));vec3 a=textureLod(ca,w,0.).rgb,b=textureLod(cb,w,0.).rgb;h=mix(a*a*a,b*b*b,mx);}
        gl_FragColor=vec4(mix(c,h,k)*10.,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);
}
const pano=async k=>{const a=['jour','soir'][k],l=f=>tex(f+'_'+a+'.jpg',false,false).then(t=>{t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t}),u=sky.material.uniforms,[x,y,z]=await Promise.all([l('pano0'),l('pano1'),l('ciel')]);if(k){u.b0.value=x;u.b1.value=y;u.cb.value=z}else{u.a0.value=x;u.a1.value=y;u.ca.value=z}};
const amb={};const charge=k=>amb[k]??=Promise.all([pano(k),tex('lm_'+['jour','soir'][k]+'.jpg',false,false).then(t=>{t.generateMipmaps=false;t.minFilter=T.LinearFilter;U[k?'tS':'tJ'].value=t})]);
function setMix(k){U.mx.value=k;for(const[c,e,v]of emis){const a=v[0]*(1-k)+v[1]*k;c.setRGB(e[0]*a,e[1]*a,e[2]*a)}dirty=Math.max(dirty,2)}
const envs={};let pm;
function probes(k){// reflets de chaque pièce, une fois par ambiance
  if(!envs[k]){pm??=new T.PMREMGenerator(R);const keep=U.mx.value;setMix(k);herbes.forEach(h=>h.visible=false);
    if(!Object.keys(envs).length){const z=new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType}),dk=pm.fromCubemap(z.texture).texture;apply(PR.map(()=>dk))}
    const maps=PR.map(p=>{const rt=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:false}),cc=new T.CubeCamera(.05,900,rt);cc.position.copy(p.u.bC.value);scene.add(cc);cc.updateMatrixWorld(true);cc.update(R,scene);scene.remove(cc);const o=pm.fromCubemap(rt.texture);rt.dispose();return o.texture});
    envs[k]=maps;setMix(keep)}
  apply(envs[k]);
}
function apply(maps){scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.material.envMap=maps[o.userData.z]})}

/* ---------- déplacement ---------- */
const me={lv:1,x:12.6,y:26,yaw:3.14,pit:0,h:-.4,eye:EYE,seat:null};
let HT;const solT=(x,y)=>{const a=Math.min(HT.nx-1.01,Math.max(0,(x-HT.x0)/HT.s)),b=Math.min(HT.ny-1.01,Math.max(0,(y-HT.y0)/HT.s)),i=a|0,j=b|0,u=a-i,v=b-j,k=j*HT.nx+i,q=HT.z;return(q[k]*(1-u)+q[k+1]*u)*(1-v)+(q[k+HT.nx]*(1-u)+q[k+HT.nx+1]*u)*v};
const inR=(x,y,a,b,c,d)=>x>a&&x<c&&y>b&&y<d;
// hauteur du sol : 0 sous-sol, 1 rez-de-chaussée, 2 étage ; les escaliers et la rampe relient les niveaux
function pente(x,y){const a=META.esc.haut,b=META.esc.bas;
  if(inR(x,y,a[0]-.05,a[2]-.3,a[1]+.05,a[3]+.3))return 3.6*Math.min(1,Math.max(0,(y-a[2]+.1)/(a[3]-a[2])));
  if(inR(x,y,b[0]-.05,b[2]-.3,b[1]+.05,b[3]+.3))return-3.2*Math.min(1,Math.max(0,(y-b[2]+.1)/(b[3]-b[2])));return null}
const RX=[20.5,25.0],rampe=(x,y)=>x>RX[0]-.6&&x<RX[1]+.6&&y>20.9&&y<42.2?-3.2+2.87*Math.min(1,Math.max(0,(y-21)/21)):null;
function ground(x,y,lv=me.lv){
  const p=pente(x,y);if(lv==2)return p>0?p:y<0?3.58:3.6;if(lv==0){const r=rampe(x,y);if(r!=null)return r;if(p<0)return p;if(x>6.4&&x<19.5&&y>6.4&&y<16.74)return x>11.8&&x<13.25&&y>15.5?-3.2-.18*Math.ceil((16.75-y)/.25):-4.1;return-3.2}
  if(p!=null)return p;if(x>13.5&&x<18.6&&y>7.4&&y<15.4)return-.13;if(x>0&&x<26&&y>0&&y<21)return 0;const r=rampe(x,y);if(r!=null&&x>RX[0]&&x<RX[1])return r;if(x>6.15&&x<20.5&&y>-5.2&&y<=0)return x>15.85&&x<18.15&&y>-4.5&&y<-2.75?-.42:-.02;if(x>0&&x<=6.15&&y>-3.2&&y<=0)return-.02;if(x>10.2&&x<13.4&&y<=-5.2&&y>-7.3)return-.19-.17*Math.floor((-5.2-y)/.42);if(x>10.8&&x<15.4&&y>=21&&y<22.2)return-.1;if(x>11.6&&x<14.6&&y>=22.2&&y<30.1)return-.28;return solT(x,y)}
// passage d'un niveau à l'autre, au milieu des volées et en haut de la rampe
function suite(x,y,lv){const a=META.esc.haut,b=META.esc.bas;if(inR(x,y,a[0],17,a[1],a[3]+.2))return y>19.1?(lv==1?2:lv):(lv==2?1:lv);if(inR(x,y,b[0],17,b[1],b[3]+.2))return y>18.85?(lv==1?0:lv):(lv==0?1:lv);if(x>RX[0]&&x<RX[1]&&y>30&&y<44)return y>38?(lv==0?1:lv):(lv==1?0:lv);return lv}
const DOM=[(x,y)=>inR(x,y,.35,6.6,25.65,20.7)||inR(x,y,20.45,20.6,25.05,40),(x,y)=>!(x<-16||x>42||y<-46.5||y>50),(x,y)=>inR(x,y,0,-2.2,6.15,7.4)||inR(x,y,0,7.3,7.4,20.6)||inR(x,y,7.3,16.6,18.8,20.6)||inR(x,y,18.6,7.4,25.7,20.6)||inR(x,y,21.4,-1.7,26,7.5)];
function free(x,y,r=.2,lv=me.lv){if(!DOM[lv](x,y))return false;const L=CL[lv];for(let i=0;i<L.length;i++){const c=L[i],a=Math.max(c[0]-x,0,x-c[2]),b=Math.max(c[1]-y,0,y-c[3]);if(a*a+b*b<r*r)return false}return true}
const CL=[[],[],[]],CS=.2,NX=300,NY=490,N1=NX*NY,OX=-17,OY=-47;let GR,LK;const cx=i=>OX+(i%NX)*CS+.1,cy=k=>OY+Math.floor(k%N1/NX)*CS+.1,lvK=k=>Math.floor(k/N1),id=(i,j)=>j*NX+i;
function gridInit(){META.col.forEach((c,i)=>CL[META.niv[i]].push(c));GR=new Uint8Array(N1*3);LK=new Int32Array(N1*3).fill(-1);
  for(let l=0;l<3;l++)for(let k=0;k<N1;k++)if(l==1||(cx(k)>-1&&cx(k)<27&&cy(k)>-3&&cy(k)<41))GR[l*N1+k]=free(cx(k),cy(k),.21,l)?1:0;
  const lie=(x0,y0,x1,y1,a,b)=>{for(let k=0;k<N1;k++)if(inR(cx(k),cy(k),x0,y0,x1,y1)&&GR[a*N1+k]&&GR[b*N1+k]){LK[a*N1+k]=b*N1+k;LK[b*N1+k]=a*N1+k}};const a=META.esc.haut,b=META.esc.bas;
  lie(a[0],18.9,a[1],19.3,1,2);lie(b[0],18.7,b[1],19.0,1,0);lie(RX[0],37,RX[1],39,1,0)}
function near(x,y,must,lv=me.lv){let b=-1,bd=1e9;for(let k=lv*N1;k<(lv+1)*N1;k++)if(GR[k]&&(!must||must[k]<1e8)){const d=(cx(k)-x)**2+(cy(k)-y)**2;if(d<bd){bd=d;b=k}}return b}
function stand(){if(me.seat){const k=near(me.x,me.y);me.x=cx(k);me.y=cy(k);me.seat=null;me.eye=EYE}}
function step(dx,dy){stand();const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.05));let mv=false;
  for(let i=0;i<n;i++){const t=(a,b)=>free(a,b)&&(me.x=a,me.y=b,me.lv=suite(a,b,me.lv),mv=true),a=dx/n,b=dy/n;t(me.x+a,me.y+b)||(Math.abs(a)>1e-5&&t(me.x+a,me.y))||(Math.abs(b)>1e-5&&t(me.x,me.y+b))}return mv}
function pathTo(x,y,lv=me.lv){
  const s=near(me.x,me.y),D=new Float32Array(N1*3).fill(1e9),pv=new Int32Array(N1*3).fill(-1);D[s]=0;const bk=[[s]],put=(q,d,k)=>{if(d<D[q]-1e-4){D[q]=d;pv[q]=k;(bk[Math.floor(d*8)]??=[]).push(q)}};
  for(let b=0;b<bk.length;b++){const L=bk[b];if(!L)continue;for(let n=0;n<L.length;n++){const k=L[n];if(Math.floor(D[k]*8)<b)continue;const o=lvK(k)*N1,m=k-o,i=m%NX,j=Math.floor(m/NX);if(LK[k]>=0)put(LK[k],D[k]+.2,k);
    for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)if(a||c){const I=i+a,J=j+c;if(I<0||J<0||I>=NX||J>=NY)continue;const q=o+id(I,J);if(!GR[q]||(a&&c&&!(GR[o+id(I,j)]&&GR[o+id(i,J)])))continue;put(q,D[k]+Math.hypot(a,c),k)}}}
  let e=near(x,y,D,lv);if(e<0)return[];const out=[];for(;e>=0;e=pv[e])out.push([cx(e),cy(e),lvK(e)]);out.reverse();
  const los=(a,b)=>{const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.05);for(let i=1;i<n;i++)if(!free(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,.2,a[2]))return false;return true};
  const r=[];let i=0;while(i<out.length-1){let k=i+1;for(let q=Math.min(out.length-1,i+70);q>i;q--)if(out[q][2]==out[i][2]&&los(out[i],out[q])){k=q;break}r.push(out[k]);i=k}return r;
}
let path=[];
// nom, x, y, lacet (0 nord, 3,14 lac), tangage, hauteur des yeux si l’on s’assoit ou s’allonge
const SP=[["Allée",13.1,36.0,3.14,.03,,1],["Entrée",12.9,19.1,3.05,-.02,,1],["Jardin intérieur",16.6,7.0,.62,.06,,1],["Bassin aux poissons",7.0,8.2,-.95,-.08,,1],["Salon",13.2,5.95,1.98,-.08,,1],["Assis au salon",9.4,3.7,3.35,-.02,.62,1],["Salle à manger",16.4,5.5,-2.3,-.04,,1],["Cuisine",21.75,.8,-.6,-.06,,1],["Cellier",21.8,7.0,-1.5,-.03,,1],["Bibliothèque",21.75,8.8,-.6,-.05,,1],["Cinéma",21.7,19.9,-2.55,-.06,,1],["Petit bar",21.0,18.6,.95,-.05,,1],["Bureau",5.6,18.55,-1.05,-.05,,1],["Escalier",5.4,13.6,.75,-.04,,1],["Chambre d’amis",5.3,4.5,2.3,-.1,,1],["Bain",4.35,5.8,.55,-.08,,1],["Buanderie",4.4,11.0,1.05,-.08,,1],["Vestiaire",17.6,18.45,.1,-.05,,1],["Palier",6.4,13.6,.55,-.05,,2],["Couloir vitré",19.45,16.9,3.14,-.02,,2],["Suite",5.0,6.4,2.45,-.12,,2],["Balcon",3.1,-1.2,3.14,-.02,,2],["Onsen",2.95,7.75,.5,-.12,,2],["Dans l’eau de l’onsen",1.6,9.7,1.9,.02,1.1,2],["Dressing",5.02,8.95,.0,-.03,,2],["Chambre des enfants",20.7,12.7,-1.25,-.1,,2],["Chambre d’ado",22.1,7.0,-2.75,-.1,,2],["Balcon d’ado",23.6,-.9,3.14,.0,,2],["Salle de jeux",25.1,16.0,.9,-.08,,2],["Bain des enfants",16.4,18.6,.9,-.08,,2],["Lingerie",8.9,18.6,0,-.05,,2],["Sous-sol",5.4,13.6,.45,-.05,,0],["Piscine",12.6,14.9,2.55,-.12,,0],["Dans la piscine",9.0,14.0,3.0,.10,-.60,0],["Sauna",15.4,8.95,2.4,-.12,,0],["Hammam",17.0,8.95,-2.5,-.12,,0],["Sport et yoga",14.0,16.0,-2.4,-.08,,0],["Vestiaire du spa",16.4,18.55,-.9,-.06,,0],["Cave à vin",4.9,12.4,2.05,-.06,,0],["Serveurs",12.5,18.65,.2,-.05,,0],["Local technique",6.9,18.7,-1.0,-.04,,0],["Garage",21.0,19.5,-2.6,-.05,,0],["Rampe",22.7,33,3.14,-.02,,0],["Terrasse",19.2,-4.8,1.05,.08,,1],["Bassin ouest",-1.45,4.6,.75,-.16,,1],["Bassin est",27.1,5.2,-.8,-.16,,1],["Bord du lac",11,-44,.02,.03,,1]];
const pose=s=>{[,me.x,me.y,me.yaw,me.pit]=s;me.lv=s[6]??1;if(s[5]!=null){me.seat=s[0];me.h=ZL[me.lv];me.eye=s[5]}else{me.seat=null;me.eye=EYE;if(!free(me.x,me.y)){const k=near(me.x,me.y);me.x=cx(k);me.y=cy(k)}me.h=ground(me.x,me.y)}portes(9)};
function go(s){path=[];$('fade').style.opacity=1;setTimeout(()=>{pose(s);dirty=4;$('fade').style.opacity=0},still?0:270)}
const zi=(x,y)=>{for(let i=0;i<PR.length-1;i++){const p=PR[i],[a,b,c,d]=p.r;if(p.lv==me.lv&&x>=a&&x<c&&y>=b&&y<d)return i}return PR.length-1};
const room=()=>{if(me.seat)return me.seat;const{x,y,lv}=me,n=PR[zi(x,y)].n;return n!='Dehors'?(n=='Salon'&&x>16.1?'Salle à manger':n=='Jardin intérieur'&&x<11.7?'Bassin aux poissons':n):lv==2?(x>20?'Balcon d’ado':'Balcon'):rampe(x,y)!=null&&x>RX[0]&&x<RX[1]?'Rampe':y<0&&y>-5.3&&x>0&&x<20.6?'Terrasse':y<-38?'Bord du lac':y>21&&x>4&&x<20?'Allée':x<0&&y>-3&&y<16?'Bassin ouest':x>26&&x<34&&y>-3&&y<18?'Bassin est':'Jardin'};
// portes : une seule s'ouvre à la fois, celle vers laquelle on va ; les autres se referment
const ouv=[],distP=d=>{const v=d.v??=(Math.abs(d.s[1])>0||(d.c[0]>6.2&&d.c[0]<6.5&&d.n==1)),w=d.w/2-.08,dx=me.x-d.c[0],dy=me.y-d.c[1];return v?Math.hypot(dx,Math.max(0,Math.abs(dy)-w)):Math.hypot(Math.max(0,Math.abs(dx)-w),dy)};
let porteA=-1;const _h=new T.Matrix4(),_i=new T.Matrix4();
function portes(dt){let mv=false,b=-1,bs=1e9;const fx=-Math.sin(me.yaw),fy=Math.cos(me.yaw);
  META.dr.forEach((d,i)=>{if(Math.abs(d.c[2]-me.h)>1.7)return;const g=d.w>3,q=distP(d);if(q>(g?5.5:1.45))return;if(g){d.o=1;return}
    let s=q;const dx=d.c[0]-me.x,dy=d.c[1]-me.y,l=Math.hypot(dx,dy)||1;if(q>.35)s-=.45*(dx*fx+dy*fy)/l;if(path.length)for(let k=0,a=[me.x,me.y];k<Math.min(3,path.length);k++){const c=path[k],v=d.v,A=v?0:1,B=1-A,p=d.c[A];if((a[A]-p)*(c[A]-p)<=0){const t=(p-a[A])/((c[A]-a[A])||1e-6);if(Math.abs(a[B]+(c[B]-a[B])*t-d.c[B])<d.w/2){s-=3;break}}a=c}
    if(i==porteA)s-=.12;if(s<bs){bs=s;b=i}});porteA=b;
  META.dr.forEach((d,i)=>{const o=ouv[i]??0,t=i==b||(d.w>3&&d.o)?1:0;d.o=0;if(o==t)return;let q=o+Math.sign(t-o)*Math.min(Math.abs(t-o),dt*(d.w>3?.7:t?2.1:1.5));if(still)q=t;ouv[i]=q;const e=q*q*(3-2*q);
    for(const M of VT[i]||[]){if(d.r){const[hx,hy,an]=d.r;M.matrix.makeTranslation(hx,0,-hy).multiply(_h.makeRotationY(an*Math.PI/180*e)).multiply(_i.makeTranslation(-hx,0,hy))}else M.matrix.makeTranslation(d.s[0]*e,d.s[2]*e,-d.s[1]*e);M.matrixWorldNeedsUpdate=true;M.updateMatrixWorld(true)}mv=true});if(mv)dirty=Math.max(dirty,2)}

/* ---------- commandes ---------- */
const keys={},J={x:0,y:0,id:null};let dirty=3,drag=null,hinted=false;
const hideHint=()=>{if(!hinted){hinted=true;setTimeout(()=>$('hint').style.opacity=0,1200)}};
canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),m:0};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.hypot(dx,dy);if(drag.m<6)return;const k=cam.fov*Math.PI/180/innerHeight*1.25;me.yaw+=dx*k;me.pit=Math.max(-1.3,Math.min(1.3,me.pit+dy*k));dirty=2;hideHint()});
const up=e=>{if(!drag||e.pointerId!=drag.id)return;const d=drag;drag=null;if(e.type=='pointerup'&&d.m<8&&performance.now()-d.t<450)tap(d.sx,d.sy)};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
const ray=new T.Raycaster();
function tap(x,y){hideHint();ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);const h=ray.intersectObjects(solid.filter(o=>o.visible),false)[0];if(!h)return;const n=h.face.normal,q=h.point.clone().addScaledVector(n,Math.abs(n.y)>.5?0:.35),z=h.point.y;stand();const l=h.object.userData.lv,out=PR[h.object.userData.z].n=='Dehors';path=pathTo(q.x,-q.z,out?(z>3?2:1):z>3.3?2:z<-.65?0:l);dirty=2}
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
const ambiance=async(k,init)=>{for(const[i,v]of[['mj',0],['ms',1]])$(i).setAttribute('aria-pressed',v==k);try{localStorage.setItem('maison-lac-ambiance',k)}catch(e){}if(!init){await charge(k);want=k;dirty=3}};
$('mj').onclick=()=>ambiance(0);$('ms').onclick=()=>ambiance(1);

/* ---------- plan ---------- */
const NOM=[
[['Cave à vin',3.3,10.6],['Sous-sol',4.6,17.2],['Technique',8.6,19.0],['Serveurs',12.6,20.1],['Vestiaire spa',16.9,19.0],['Garage',22.85,17.4],['Rampe',22.75,23.6],['Piscine',8.95,11.4],['Sauna',14.8,8.0],['Hammam',17.9,7.6],['Détente',15.8,10.0],['Sport et yoga',16.4,14.0]],
[['Chambre d’amis',3.2,4.35],['Bain',3.3,6.3],['Buanderie',2.6,11.5],['Escalier',4.7,16.6],['Bureau',7.2,18.8],['Entrée',12.3,18.9],['WC',15.9,19.8],['Vestiaire',17.7,18.6],['Bar',20.0,19.9],['Salon',10.1,5.35],['Repas',18.2,5.3],['Cuisine',24.3,.7],['Cellier',23.4,7.4],['Bibliothèque',23.3,12.6],['Cinéma',23.4,16.0],['Poissons',9.55,10.4],['Jardin zen',16.1,7.9],['Terrasse',10.6,-4.4],['Miroir d’eau',8.5,26.2]],
[['Suite',4.2,5.6],['Balcon',3.1,-1.2],['Onsen',2.2,10.9],['Dressing',5.0,9.6],['Palier',4.5,16.2],['Couloir vitré',13,17.2],['Lingerie',9,20.0],['WC',11.3,18.9],['Bain enfants',15.6,20.0],['Chambre d’ado',23.6,2.9],['Douche',24.4,9.0],['Balcon',23.7,-1.0],['Enfants',22.8,12.6],['Salle de jeux',23,17.4]]];
let etage=1;
function drawPlan(){
  const L=etage,Y=y=>22.4-y,B=(x0,y0,x1,y1,f,x='')=>`<rect x="${x0}" y="${Y(y1)}" width="${x1-x0}" height="${y1-y0}" fill="${f}" ${x}/>`,ci=(x,y,r,f)=>`<circle cx="${x}" cy="${Y(y)}" r="${r}" fill="${f}"/>`,V='#24503f',W='#5a4030',P='#5b5d58',K='#b86447',N='#14130f',G='#9fd3bb',S='#3a3732',E='#2a6a70',LI_='#aca596';let h='';
  const etg=(q,f,k)=>{let d='';for(let i=0;i<48;i++){const t=i/48*6.2832,r=(1+.10*Math.sin(2*t+q[4])+.07*Math.sin(3*t+2*q[4])+.035*Math.sin(5*t+q[4]))*k;d+=(i?'L':'M')+(q[0]+Math.cos(t)*q[2]*r).toFixed(2)+' '+Y(q[1]+Math.sin(t)*q[3]*r).toFixed(2)}return`<path d="${d}Z" fill="${f}"/>`},ET=[[-4.5,7.4,2.6,4.5,1.0],[24.4,-4.9,3.3,2.2,2.2],[29.7,9.4,1.8,4.0,3.1],[2.6,-7.7,3.6,1.9,4.4]];
  if(L){const I=META.vert;for(const[x,y,s,k]of I)h+=`<circle cx="${x}" cy="${Y(y)}" r="${s}" fill="${['#4f7d3c','#3f6b35','#6b9447'][k%3]}" opacity=".55"/>`;for(const q of ET)h+=etg(q,'#8f8b80',1.22)+etg(q,'#1f6a70',1.03);h+=B(5.28,22.38,19.22,30.32,P)+B(5.6,22.7,18.9,30,'#1f6a70')+B(11.6,22.2,14.6,30,'#a9a79d')+B(19.9,21,25.6,30.4,'#b8644799')}
  if(L==1){h+=B(6.15,-5.2,20.5,0,P)+B(0,-3.2,6.15,0,P)+B(10.8,21,15.4,22.2,P)+B(20.5,21,25,30.4,S)+B(0,0,26,21,V)+B(0,0,6.15,5,W)+B(0,10.5,4.9,13,S)+B(4.5,18.1,9.6,21,W)+B(21.2,8.2,26,14.4,W)+B(21.2,14.4,26,21,'#4a2a20')+B(18.7,18.1,21.3,21,'#4a2a20')+B(6.4,6.4,19.6,16.4,P)+B(7.75,7.4,11.35,16.4,'#1f6a70')+B(11.7,7.4,13.5,15.4,'#3f5a2a')+B(13.5,7.4,18.6,15.4,'#b9b6ab')}
  if(L==2)h+=B(20.5,21,25,30.4,S)+B(6.15,-1.7,21.4,7.4,'#2f2a26')+B(21.4,-1.7,26,0,P)+B(0,-2.2,6.15,0,P)+B(0,0,6.15,7.4,W)+B(0,7.4,7.4,21,W)+B(7.4,16.4,18.75,21,W)+B(18.6,7.4,26,21,W)+B(21.4,0,26,7.5,W)+B(0,7.05,3.95,12.5,S)+B(4.0,8.5,6.05,12.55,'#5e1218')+B(10.45,18.1,18.75,21,S)+B(23.1,7.7,26,10.3,S);
  if(L==0)h=B(0,8.2,6.35,21,V)+B(6.2,16.75,19.6,18.2,V)+B(6.2,18.2,19.6,21,S)+B(19.5,8.2,26,21,S)+B(20.5,21,25,30.4,'#4a4743')+B(6.2,6.4,13.3,16.8,S)+B(13.3,6.4,16.35,9.3,'#a5814f')+B(16.35,6.4,19.6,9.3,'#4c7a66')+B(13.3,9.3,19.6,11.1,S)+B(13.3,11.1,16.1,16.8,'#8a6c44')+B(16.1,11.1,19.6,16.8,'#26262a')+B(7.5,7.3,10.4,15.3,'#1f8078');
  META.col.forEach((c,i)=>{if(META.niv[i]!=L)return;const w=c[2]-c[0],l=c[3]-c[1];if(w*l>9||c[1]>21||c[1]<-5.3||c[0]<-.1||c[2]>26.1||L==0&&c[0]>=7.4&&c[2]<=10.5||L==1&&c[0]>=6.3&&c[2]<=19.7&&c[1]>=6.9&&c[3]<16.4)return;if(Math.min(w,l)<.45&&Math.max(w,l)>.6&&w*l<8)h+=B(...c,Math.min(w,l)<.125?N:K);else h+=B(...c,'#8a7a6a','rx=".08"')});
  const esc=(a,s)=>{let q=B(a[0],a[2],a[1],a[3],'#9fcbb8');for(let i=1;i<18;i++)q+=B(a[0],a[2]+(a[3]-a[2])*i/18-.02,a[1],a[2]+(a[3]-a[2])*i/18+.02,'#2b4a40');return q},{haut,bas}=META.esc;if(L>0)h+=esc(haut);if(L<2)h+=esc(bas);
  if(L==1){h+=B(2.15,1.55,4.25,4.05,LI_)+B(.5,7.0,2.4,9.6,E)+B(7.85,1.57,12.35,4.47,'#26211f')+B(8.85,1.6,11.35,3.5,'#5a3a26')+B(9.25,1.99,10.95,2.85,N)+ci(14.35,2.35,.95,'#b1573f')+B(12.45,16.36,18.35,16.48,G)+B(0,8.55,.11,10.2,G);
    for(const[x,y]of[[12.35,8.6],[12.95,10],[12.3,11.4],[12.95,12.7],[12.35,14],[13,14.9]])h+=`<circle cx="${x}" cy="${Y(y)}" r=".95" fill="#6f9a45" opacity=".55"/>`;
    h+=ci(16.95,9.15,.8,'#a8322b')+ci(17.15,13.75,.75,'#4f7a3a')+ci(9.55,14.2,.55,'#cfd6cf')+ci(16.1,13,.4,'#77786f')+ci(14.9,11,.42,'#77786f')}
  if(L==2)h+=B(2.78,1.89,5.66,4.31,LI_)+B(23.52,4.08,25.64,5.74,LI_)+B(22,13.2,23.15,15.26,'#5b8f7f')+B(23.95,13.2,25.1,15.26,'#c47a58')+B(.5,8.2,2.3,10.3,E)+B(0,10.8,.11,12.2,G);
  for(const d of META.dr){if(d.n!=L)continue;const w=d.w/2,v=d.s[1]!=0||(!d.r&&d.w<3&&d.c[0]>6.2&&d.c[0]<6.5);h+=v?B(d.c[0]-.09,d.c[1]-w,d.c[0]+.09,d.c[1]+w,'#e9d9b0'):B(d.c[0]-w,d.c[1]-.09,d.c[0]+w,d.c[1]+.09,'#e9d9b0')}
  const dim=(x0,y0,x1,y1,t,v)=>`<path d="M${x0} ${Y(y0)}L${x1} ${Y(y1)}" stroke="#eef1e8" stroke-width=".04" opacity=".6"/><text class="d" x="${(x0+x1)/2}" y="${Y((y0+y1)/2)-.18}" ${v?`transform="rotate(-90 ${x0} ${Y((y0+y1)/2)})"`:''}>${t}</text>`;
  if(L==1)h+=dim(-1.1,0,-1.1,21,'21,0 m',1)+dim(0,-6.5,26,-6.5,'26,0 m');
  for(const[t,x,y]of NOM[L])h+=`<text x="${x}" y="${Y(y)+.2}">${t}</text>`;
  if(me.lv==L)h+=`<g transform="translate(${me.x} ${Y(me.y)}) rotate(${-me.yaw*180/Math.PI})"><path d="M0 0L-.8 -1.8L.8 -1.8Z" fill="#fff" opacity=".45"/><circle r=".3" fill="#fff" stroke="#14130f" stroke-width=".08"/></g>`;
  $('s0').innerHTML=h;$('s0').setAttribute('viewBox',['-1.2 -3.4 28.4 20.6','-2.1 -7.6 30.2 37.4','-1.2 -.2 28.4 26.4'][L]);document.querySelectorAll('#niv button').forEach((b,i)=>b.setAttribute('aria-pressed',2-i==L));
}
$('niv').onclick=e=>{const b=e.target.closest('button');if(b){etage=+b.dataset.l;drawPlan()}};
$('s0').onclick=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('s0').getScreenCTM().inverse()),k=near(p.x,22.4-p.y,null,etage);$('plan').classList.remove('on');go(['',cx(k),cy(k),me.yaw,-.03,,etage])};
$('bp').onclick=()=>{etage=me.lv;drawPlan();$('plan').classList.add('on')};$('bx').onclick=()=>$('plan').classList.remove('on');

/* ---------- image ---------- */
function size(){
  const w=innerWidth,h=innerHeight,net=Math.min(DPR,Math.sqrt((coarse?2.9e6:5e6)/(w*h))),pr=fin?Math.max(net,Math.min(DPR,quality)):Math.min(DPR,quality);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;
  cam.fov=Math.min(80,Math.max(58,2*Math.atan(Math.tan(31*Math.PI/180)/cam.aspect)*180/Math.PI));cam.updateProjectionMatrix();
  const a=w*pr,b=h*pr;rtF.setSize(Math.round(a*.45),Math.round(b*.45));rtM.setSize(Math.round(a*.6),Math.round(b*.6));rtB.setSize(Math.round(a*.6),Math.round(b*.6));briU.rB.value.set(a,b);mirL.forEach(u=>u.uLod.value=Math.max(.6,Math.log2(a*.45/260)));if(!fin)dirty=3;
}
addEventListener('resize',()=>{fin=false;size()});
const FR=new T.Frustum(),PM=new T.Matrix4(),UP=new T.Vector3(0,1,0),lr=new T.Raycaster();let planarOn=true;
const _v=new T.Vector3(),pts=[[0,0],[-.34,-.34],[.34,-.34],[-.34,.34],[.34,.34]];
const GR_=new Set(['evh','evm','evb','plu','ban','fab','bam']),petites=()=>plantes.filter(p=>!GR_.has(p.userData.e));
const seen=m=>{const S=m.B.getSize(new T.Vector3());for(const[a,b]of m.N.y>.5?pts:[[0,0],[-.35,0],[.35,0]]){const q=m.C.clone().addScaledVector(m.N,.03);q.x+=a*S.x;q.z+=(m.N.y>.5?b:a)*S.z;const v=q.sub(cam.position);lr.set(cam.position,v.clone().normalize());lr.far=v.length()-.05;if(!lr.intersectObjects(solid.filter(o=>o.visible),false).length)return true}return false};
let waterOn=false;
function draw(){
  cam.position.set(me.x,me.h+me.eye,-me.y);cam.rotation.set(me.pit,me.yaw,0);cam.updateMatrixWorld();
  mirL.forEach(u=>{u.uMir.value=0;u.tMir.value=null});briU.uB.value=0;mirrors.forEach(m=>m.u.uMir.value=0);waterOn=false;culls();const mirU=mirL[me.lv],pl=planarOn||fin;
  FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));if(pl){
    FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));let b=null,bd=13;
    for(const m of mirrors){if(!m.M.visible)continue;const d=m.B.distanceToPoint(cam.position);if(d<bd&&cam.position.clone().sub(m.P).dot(m.N)>.02&&FR.intersectsObject(m.M)&&seen(m)){bd=d;b=m}}
    if(b&&planar(rtM,b.P,b.N,b.u.mMir.value,b.N.y>.9?[b.M,...mirrors.filter(m=>m.N.y>.9&&Math.abs(m.P.y-b.P.y)<.004).map(m=>m.M),...koi,...petites()]:[b.M,...petites()])){b.u.uMir.value=1;waterOn=b.N.y>.5;for(const m of mirrors)if(m!=b&&Math.abs(m.P.y-b.P.y)<.004&&m.N.y>.9&&b.N.y>.9){m.u.mMir.value.copy(b.u.mMir.value);m.u.uMir.value=1}}
    const keep=mirrors.map(m=>m.u.uMir.value);mirrors.forEach(m=>m.u.uMir.value=0);
    if(me.h>ZL[me.lv]-.3&&floors.some(f=>f.userData.lv==me.lv&&FR.intersectsObject(f))&&planar(rtF,new T.Vector3(0,ZL[me.lv],0),UP,mirU.mMir.value,[...floors,...herbes,...petites()])){mirU.tMir.value=rtF.texture;mirU.uMir.value=1}
    mirrors.forEach((m,i)=>m.u.uMir.value=keep[i]);
  }
  if(bricks.some(b=>b.visible&&FR.intersectsObject(b)&&b.geometry.boundingSphere.distanceToPoint(cam.position)<26)){const bv=bricks.map(b=>b.visible);bricks.forEach(b=>b.visible=false);R.setRenderTarget(rtB);R.clear();R.render(scene,cam);R.setRenderTarget(null);bricks.forEach((b,i)=>b.visible=bv[i]);briU.tB.value=rtB.texture;briU.uB.value=1}
  R.render(scene,cam);
}
const CLOS=new Set(['Cellier','Bibliothèque','Cinéma','Petit bar','Buanderie','Toilettes','Vestiaire','Lingerie','Bain des enfants','Dressing','Cave à vin','Local technique','Serveurs','Vestiaire du spa','Garage']),proche=(p,r)=>{const[a,b,c,d]=p.r;return p.lv==me.lv&&Math.max(a-me.x,0,me.x-c)<r&&Math.max(b-me.y,0,me.y-d)<r};
const SPA=new Set(['Piscine','Sauna','Hammam','Détente','Sport et yoga']);
const culls=()=>{const{x,y,lv}=me,hall=x<7&&y>12.5,ici=PR[zi(x,y)].n,spa=SPA.has(ici)||ici=='Couloir du sous-sol',sous=lv==0||hall||(y>20&&x>15),hors=lv||x<6.4&&y>12.9||y>19||x>19.5||ici=='Piscine',puits=lv==1&&x>4.8&&x<14&&y>5&&y<18||lv==2&&x>5.9&&x<20;
  const vis=(l,n,z,q)=>n=='Dehors'?hors:!q&&CLOS.has(n)&&!proche(PR[z],n=='Garage'?7:n=='Petit bar'||n=='Cinéma'?4.5:2.4)?false:l==0?(SPA.has(n)?spa||(n=='Piscine'&&puits):sous&&!(lv==1&&hall&&n=='Garage')):lv==0?(x<6.4&&y>12.9?n=='Escalier'||n=='Palier':ici=='Piscine'?n=='Jardin intérieur'||n=='Palier'||n=='Couloir vitré':y>21):true;
  for(const M of MS)M.visible=vis(M.userData.lv,PR[M.userData.z].n,M.userData.z,M.userData.q);VT.forEach((L,i)=>L&&L.forEach(M=>M.visible=vis(M.userData.lv,PR[M.userData.z].n,M.userData.z,M.userData.q)));
  for(const h of herbes)h.visible=hors&&lv>0&&h.userData.c.distanceTo(cam.position)<(coarse?(fin?44:26):44);
  const loin={cou:20,fou:26,iri:24,nen:26,aga:26,gra:34,fat:34,lin:34,str:34,pap:34};for(const p of plantes)p.visible=(lv>0?hors:p.userData.e=='nen'&&ici=='Piscine')&&p.userData.c.distanceTo(cam.position)-p.userData.r<(loin[p.userData.e]||90)*(coarse&&!fin?.7:1);for(const k of koi)k.visible=puits||lv==1&&y>20||ici=='Piscine'};
// l’œil s’adapte : plus sombre dehors, plus ouvert dedans
const EXJ={Dehors:1.8,'Jardin intérieur':2.5,Bibliothèque:2.0,Salon:3.2,Cinéma:3.2,'Petit bar':3.2,'Cave à vin':6,'Couloir vitré':3,Dressing:5.2,x:3.4},EXS={Dehors:4.6,'Jardin intérieur':4.6,Bibliothèque:1.9,x:2.9};let ex=0;
function expo(dt){const n=PR[zi(me.x,me.y)].n,k=U.mx.value,t=(EXJ[n]||EXJ.x)*(1-k)+(EXS[n]||EXS.x)*k;if(!ex||still)ex=t;const d=t-ex;if(Math.abs(d)>.004){ex+=d*Math.min(1,dt*2.2);dirty=Math.max(dirty,1)}R.toneMappingExposure=ex}
function sim(dt){
  const f=(keys.f||0)-(keys.b||0)-J.y,s=(keys.sr||0)-(keys.sl||0)+J.x*.9,r=(keys.l||0)-(keys.r||0);
  if(r){me.yaw+=r*1.7*dt;dirty=2}
  if(Math.hypot(f,s)>.05){const v=1.6*dt,c=Math.cos(me.yaw),n=Math.sin(me.yaw);if(step((-n*f+c*s)*v,(c*f+n*s)*v))dirty=2}
  else if(path.length){let v=1.6*dt;while(path.length&&v>0){const[x,y,l]=path[0],d=Math.hypot(x-me.x,y-me.y);if(d<=v){me.x=x;me.y=y;me.lv=l;path.shift();v-=d}else{me.x+=(x-me.x)/d*v;me.y+=(y-me.y)/d*v;v=0;if(!drag&&d>.5){let a=Math.atan2(-(x-me.x),y-me.y)-me.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));me.yaw+=a*Math.min(1,dt*2.4)}}}dirty=2}
  portes(dt);
  if(!me.seat){const h=ground(me.x,me.y);if(Math.abs(h-me.h)>.0005){me.h+=(h-me.h)*Math.min(1,dt*9);dirty=2}}
  const k=U.mx.value;if(k!=want){const q=still?want:Math.abs(want-k)<.004?want:k+Math.sign(want-k)*Math.min(Math.abs(want-k),dt/1.1);setMix(q);if(q==want)probes(want)}
}
let last=0,slow=0,label='',calme=0;
function loop(t){
  requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;sim(dt);expo(dt);if($('plan').classList.contains('on'))return;
  // en mouvement : image légère ; à l'arrêt : une image nette, avec tous les reflets
  if(dirty>0){if(fin){fin=false;size()}dirty--;calme=0;if(!still){U.time.value+=dt;if(koi[0]&&koi[0].visible)nage(U.time.value)}draw();
    if(raw<.5){if(raw>.036){if(++slow>20){slow=0;if(quality>1.15){quality=Math.max(1.15,quality-.2);size()}else if(planarOn&&raw>.05)planarOn=false}}else slow=Math.max(0,slow-1)}}
  else if(!fin&&(calme+=raw)>.22){fin=true;size();draw()}
  const n=room();if(n!=label){label=n;$('rm').textContent=n;document.querySelectorAll('#nav button').forEach(b=>{const on=b.textContent==n;b.setAttribute('aria-current',on);if(on){const N=$('nav');N.scrollTo({left:b.offsetLeft-N.clientWidth/2+b.clientWidth/2,behavior:'smooth'})}})}
}
async function start(){
  try{
    const j=await getModel(),need=new Set(['flamme.png|1']);for(const g of j.g){const d=j.mt[g.m];if(!d)throw Error(g.m);if(d.t)need.add(d.t+'.jpg|'+(d.glass?0:1));if(d.n&&(d.ns||d.glass))need.add(d.n+'.jpg|0')}
    let n=0;const L=[...need];await Promise.all(L.map(async s=>{const[f,k]=s.split('|');E[f.split('.')[0]]=await tex(f,k=='1',!/^(celg|ratisse|flamme)/.test(f));prog(.6+.25*(++n/L.length))}));
    $('lt').textContent='Mise en lumière';await new Promise(r=>setTimeout(r,30));build(j);let k=0;try{k=+localStorage.getItem('maison-lac-ambiance')||0}catch(e){}if(self.__mode!=null)k=self.__mode;
    await charge(k);prog(.95);gridInit();size();pose(SP[0]);ambiance(k,1);setMix(k);want=k;probes(k);expo(0);prog(1);draw();
    const Q=$('load');Q.style.opacity=0;Q.style.pointerEvents='none';setTimeout(()=>Q.remove(),800);
    self.__v={get meta(){return META},ouv,pick(x,y){ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),cam);return ray.intersectObjects(scene.children.filter(o=>o.visible&&o!=sky),false).slice(0,6).map(h=>[h.object.userData.n,PR[h.object.userData.z]?.n,h.distance.toFixed(2),h.point.y.toFixed(2),h.object.material.transparent])},SP,get path(){return path},set path(p){path=p},pose,portes,size,mirL,set fin(v){fin=v;size()},me,go,draw,SP,sim,free,near,setMix,ground,pathTo,R,scene,step,cam,expoSet(v){R.toneMappingExposure=v},charge,expo,room,async spot(i,k){await charge(k);pose(SP[i]);want=k;setMix(k);probes(k);ex=0;expo(1);draw();$('rm').textContent=room()}};
    if(!self.__manual)requestAnimationFrame(loop);setTimeout(()=>charge(1-k),4000);
  }catch(e){console.error(e);$('lt').textContent='La visite n’a pas pu se charger. Recharge la page, ou mets ton navigateur à jour.'}
}
start();
