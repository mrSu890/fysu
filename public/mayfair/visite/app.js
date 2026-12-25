// Visite de la boutique. Repère du modèle : x largeur, y profondeur, z hauteur (mètres).
// Dans three.js : X = x, Y = z, Z = -y.
import * as T from './three.module.min.js';
const $=i=>document.getElementById(i),F2=3.6,EYE=1.6;
const canvas=$('c'),coarse=matchMedia('(pointer:coarse)').matches;
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=3.4;R.outputColorSpace=T.SRGBColorSpace;
let quality=coarse?1.75:2;
const scene=new T.Scene();scene.background=new T.Color(0x0b0c0a);
const cam=new T.PerspectiveCamera(70,1,.05,40);cam.rotation.order='YXZ';

/* ---------- chargement ---------- */
const bar=$('bar').firstChild,prog=p=>bar.style.width=Math.round(p*100)+'%';
async function getModel(){
  const r=await fetch('model.json');if(!r.ok)throw Error('model '+r.status);
  const total=6302568,rd=r.body.getReader(),ch=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;prog(.75*Math.min(1,n/total))}
  const j=JSON.parse(await new Blob(ch).text());
  const s=atob(j.data),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);
  j.buf=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();j.data=null;return j;
}
const TL=new T.TextureLoader(),aniso=Math.min(8,R.capabilities.getMaxAnisotropy());
let nt=0;const NT=29;
const tex=(n,srgb,rep=true)=>TL.loadAsync('t/'+n+'.jpg').then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;prog(.75+.2*(++nt/NT));return t});

/* ---------- pièces : boîte de projection des reflets + point de capture ---------- */
const PR=[{lo:[0,0,0],hi:[7.25,9.65,3],c:[4.3,3.6,1.5]},{lo:[0,9.75,0],hi:[4.4,14.05,3],c:[2.4,10.4,1.5]},{lo:[4.48,9.75,0],hi:[9,13.8,3],c:[5.1,10.6,1.5]},
 {lo:[7.75,3.2,0],hi:[9,8.7,6.9],c:[8.35,5.4,3.2]},{lo:[0,6.1,3.6],hi:[9,13.8,6.6],c:[5.2,7.5,5.2]},{lo:[2.65,3.15,3.6],hi:[7.6,6,6.6],c:[5.2,5.3,5.2]},{lo:[0,0,3.6],hi:[5.1,6,6.6],c:[1.8,2.4,5.2]},{lo:[7.62,6.6,0],hi:[8.96,9.6,2.6],c:[8.1,8.7,1.5]},{lo:[5.2,0,3.6],hi:[8.97,3.08,6.6],c:[7.6,2.2,5.1]}];
const LV=p=>p==4||p==5||p==6||p==8?1:0;
const v3=a=>new T.Vector3(a[0],a[2],-a[1]);
for(const p of PR){const a=v3(p.lo),b=v3(p.hi);p.u={bLo:{value:a.clone().min(b)},bHi:{value:a.clone().max(b)},bC:{value:v3(p.c)}}}

/* ---------- réflexions planes (sol satiné, miroirs) ---------- */
const mirU={tMir:{value:null},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}};
const mkRT=mip=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter,samples:mip?0:2});
const rtF=mkRT(true),rtM=mkRT(false),vcam=new T.PerspectiveCamera();
const _p=new T.Plane(),_q=new T.Vector4(),_c4=new T.Vector4();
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
const E={};// textures
const OCC={value:1};
function patch(m,pr,o={}){
  const U=PR[pr].u;m.dithering=true;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U,{eMax:{value:o.eMax||0},occ:{value:o.occ||.045}},o.floor?mirU:{},o.mir||{});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+(o.e?'\nattribute vec3 aE;varying vec3 vE;':'')).replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;'+(o.e?'vE=aE;':''));
    let f=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform vec3 bLo,bHi,bC;uniform float eMax,occ;${o.e?'varying vec3 vE;':''}
${o.floor||o.mir?'uniform sampler2D tMir;uniform mat4 mMir;uniform float uMir,uLod;':''}`);
    f=f.replace('#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',`reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
      { vec3 P=clamp(vWP,bLo+.01,bHi-.01);vec3 a=(bHi-P)/reflectVec,b=(bLo-P)/reflectVec,c=max(a,b);float d=min(min(c.x,c.y),c.z);reflectVec=normalize(P+reflectVec*d-bC); }`));
    f=f.replace('#include <lights_fragment_maps>',`
      vec3 bE=vec3(0.);
      #ifdef USE_LIGHTMAP
        bE=texture2D(lightMap,vLightMapUv).rgb*lightMapIntensity;
      #endif
      ${o.e?'bE=vE*eMax;':''}
      irradiance+=bE*PI;
      float so=1.;
      ${o.lit?'so=clamp(dot(bE,vec3(.33))/occ,.08,1.);':''}
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        #ifdef USE_ANISOTROPY
          radiance+=so*getIBLAnisotropyRadiance(geometryViewDir,geometryNormal,material.roughness,material.anisotropyB,material.anisotropy);
        #else
          radiance+=so*getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
        #endif
      #endif`);
    if(o.floor)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec2 uv=q.xy/q.w+vec2(normal.x,normal.y)*0.;float D=length(vViewPosition);
        float rr=roughnessFactor;vec3 acc=vec3(0.);float w=0.;float st=.030*clamp(3./D,.35,1.8)*(rr*2.);
        for(int i=-7;i<=7;i++){float k=float(i)*.62;float g=exp(-k*k/7.);acc+=g*textureLod(tMir,uv+vec2((mod(float(i)+8.,2.)-.5)*st*.3,k*st),uLod+1.).rgb;w+=g;}
        float c=saturate(dot(normalize(vViewPosition),normal));float fr=.060+.66*pow(1.-c,4.);
        outgoingLight=mix(outgoingLight,totalDiffuse*(1.-fr*.6)+acc/w*fr*1.15,uMir); }
      #include <opaque_fragment>`);
    if(o.mir)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec3 r=texture2D(tMir,q.xy/q.w).rgb*vec3(${o.tint});outgoingLight=mix(outgoingLight,r,uMir); }
      #include <opaque_fragment>`);
    if(o.clear)f=f.replace('#include <premultiplied_alpha_fragment>','').replace('#include <opaque_fragment>','outgoingLight=totalDiffuse*diffuseColor.a+totalSpecular+totalEmissiveRadiance;\n#include <opaque_fragment>');
    if(o.shade)f=f.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=.42+.58*pow(saturate(dot(normal,normalize(vViewPosition))),.8);');
    s.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>[o.e,o.floor,!!o.mir,o.tint,o.clear,o.lit,o.shade].join();
  return m;
}
// AgX avec un contraste plus franc
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );','color = agxDefaultContrastApprox( color ); color = pow( max( color, 0. ), vec3( 1.22 ) ); { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = l + 1.20 * ( color - l ); }');
const S=T.MeshStandardMaterial,Ph=T.MeshPhysicalMaterial,nv=(a)=>new T.Vector2(a,a);
function material(n,pr,g,meta,mir){
  const lit=!!g.lm||!!g.e,o={e:!!g.e,lit,eMax:meta.e},lmI={};
  if(g.lm){lmI.lightMap=E['lm'+LV(pr)];lmI.lightMapIntensity=meta.lm[LV(pr)]}
  const oak=()=>({map:E.oak,normalMap:E.oak_n,normalScale:nv(.32),roughnessMap:E.oak_r,roughness:.95,...lmI});
  const steel=(r=.72)=>({color:new T.Color(.60,.585,.565),metalness:1,roughness:r,...lmI});
  const glow=(t,k,r=.26)=>new Ph({color:0x101411,roughness:r,emissive:0xffffff,emissiveMap:E[t],emissiveIntensity:k,ior:1.5});
  const mk={
    oak:()=>new S(oak()),oakv:()=>new S({...oak(),vertexColors:false}),
    floor:()=>(o.floor=true,new S({color:new T.Color(.40,.385,.36),map:E.floor,normalMap:E.floor_n,normalScale:nv(.35),roughnessMap:E.floor_r,roughness:.60,...lmI})),
    steel:()=>(o.occ=.09,new S({...steel(),roughnessMap:E.steel_r,normalMap:E.steel_n,normalScale:nv(.35)})),
    steelv:()=>(o.occ=.05,new S({...steel(.30),envMapIntensity:2.4})),
    black:()=>new S({map:E.black,normalMap:E.black_n,normalScale:nv(.6),roughness:.62,...lmI}),
    blackv:()=>new S({color:0x0d0d0d,roughness:.42}),blackv2:()=>new S({color:0x070707,roughness:.8,...lmI}),blackw:()=>new S({color:0x15120f,roughness:.8,...lmI}),
    ceil:()=>new S({color:new T.Color(.84,.755,.70),roughness:.95,...lmI}),
    white:()=>new S({color:new T.Color(.80,.765,.725),roughness:.85,...lmI}),whitee:()=>new S({color:new T.Color(.85,.85,.83),roughness:.95,...lmI}),
    rug:()=>new S({map:E.rug,roughness:1,normalMap:E.cloth_n,normalScale:nv(.5),...lmI}),
    pg:()=>glow('pg',.86),pgu:()=>glow('pgu',.115),grid:()=>glow('grid',.31,.34),pf:()=>glow('pf',.30,.4),pf2:()=>glow('pf2',.16,.4),pf3:()=>glow('pf3',.16,.4),
    pst:()=>glow('pst',.42),nose:()=>new S({color:0xb8b2a6,roughness:.42,metalness:.35,...lmI}),
    gcel:()=>new Ph({color:new T.Color(.43,.565,.505),roughness:.20,specularIntensity:1,...lmI}),
    city:()=>new T.MeshBasicMaterial({map:E.city,color:new T.Color(.55,.55,.55)}),court:()=>new T.MeshBasicMaterial({map:E.court,color:new T.Color(1.2,1.2,1.2)}),pave:()=>new T.MeshBasicMaterial({map:E.pave,color:new T.Color(.6,.6,.6)}),
    slat:()=>new S({color:new T.Color(.58,.54,.46),roughness:.95,normalMap:E.cloth_n,normalScale:nv(.5),emissive:new T.Color(.12,.110,.090),side:T.DoubleSide}),
    gback:()=>new T.MeshBasicMaterial({color:new T.Color(.03,.04,.036)}),
    basin:()=>new S({map:E.black,color:new T.Color(.34,.34,.34),normalMap:E.black_n,normalScale:nv(.12),roughness:.40,...lmI}),
    dark:()=>new S({map:E.black,color:new T.Color(2.75,2.52,2.28),normalMap:E.black_n,normalScale:nv(.5),roughness:.80,...lmI}),
    dc0:()=>new S({map:E.black,color:new T.Color(1.55,1.42,1.29),normalMap:E.black_n,normalScale:nv(.4),roughness:.9,...lmI}),
    dc1:()=>new S({map:E.black,color:new T.Color(3.3,3.05,2.78),normalMap:E.black_n,normalScale:nv(.4),roughness:.9,...lmI}),
    bulbd:()=>new T.MeshBasicMaterial({color:new T.Color(5,4.1,3)}),
    led:()=>new T.MeshBasicMaterial({color:new T.Color(3.4,2.7,1.9)}),sky:()=>new T.MeshBasicMaterial({color:new T.Color(2.2,2.3,2.4)}),bulb:()=>new T.MeshBasicMaterial({color:new T.Color(3.6,3.2,2.6)}),
    paper:()=>(o.shade=1,new S({color:0x99907f,emissive:new T.Color(1,.78,.52),emissiveIntensity:1.0,roughness:.9})),lampg:()=>(o.shade=1,new S({color:0xaa9f8a,emissive:new T.Color(1,.74,.44),emissiveIntensity:.8,roughness:.3})),
    // couche du soir : laque, laiton, moquette, abat-jour
    laque:()=>new Ph({color:new T.Color(.0075,.0062,.0055),roughness:.05,specularIntensity:1,ior:1.7,envMapIntensity:1.3,...lmI}),lac:()=>new Ph({color:new T.Color(.007,.0065,.006),roughness:.14,...lmI}),
    brass:()=>(o.occ=.05,new S({color:new T.Color(.60,.40,.19),metalness:1,roughness:.42,envMapIntensity:1.8,...lmI})),brassv:()=>(o.occ=.04,new S({color:new T.Color(.60,.40,.19),metalness:1,roughness:.28,envMapIntensity:2.2})),
    moq:()=>new S({color:new T.Color(.027,.0165,.0125),roughness:1,normalMap:E.cloth_n,normalScale:nv(.9),...lmI}),
    shade:()=>(o.shade=1,new S({color:0x99805c,emissive:new T.Color(1,.62,.30),emissiveIntensity:1.05,roughness:.9})),
    char:()=>new S({map:E.char,normalMap:E.char_n,normalScale:nv(1.3),roughness:.62,...lmI}),
    fysu:()=>(o.shade=0,new S({color:0x2a241e,emissive:0xffffff,emissiveMap:E.fysu,emissiveIntensity:.62,roughness:.8})),fysui:()=>new S({color:0x3a3024,emissive:0xffffff,emissiveMap:E.fysu,emissiveIntensity:.8,roughness:.85}),
    glass:()=>(o.clear=1,new Ph({specularIntensity:.32,color:0xbfd8cc,transparent:true,opacity:.04,roughness:.04,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide})),
    glassv:()=>(o.clear=1,new Ph({color:0xd8e4dc,transparent:true,opacity:.10,roughness:.05,premultipliedAlpha:true,depthWrite:false,ior:1.6})),
    gtable:()=>(o.clear=1,new S({color:0x7f9c8d,transparent:true,opacity:.42,roughness:.06,premultipliedAlpha:true,depthWrite:false})),
    gshelf:()=>(o.clear=1,new S({color:0x86a897,emissive:0x5f7a6a,emissiveIntensity:.08,transparent:true,opacity:.26,roughness:.08,premultipliedAlpha:true,depthWrite:false})),
    gedge:()=>new S({color:0x3d5a4c,emissive:0x7fa892,emissiveIntensity:.55,roughness:.15}),gedgev:()=>new S({color:0x5c7a6c,emissive:0x86ab98,emissiveIntensity:.45,roughness:.15}),
    lens:()=>new S({color:0x050505,roughness:.06,vertexColors:false,side:T.DoubleSide}),
    liquid:()=>new T.MeshBasicMaterial({vertexColors:true,color:0x8a8a8a}),
    cloth:()=>new Ph({vertexColors:true,map:E.cloth,normalMap:E.cloth_n,normalScale:nv(.55),roughness:.92,side:T.DoubleSide,specularIntensity:.5}),
    linen:()=>new S({vertexColors:true,map:E.cloth,normalMap:E.cloth_n,normalScale:nv(.7),roughness:.95,side:T.DoubleSide}),
    leather:()=>new S({vertexColors:true,normalMap:E.leather_n,normalScale:nv(.35),roughness:.40,side:T.DoubleSide}),
    ceram:()=>new S({vertexColors:true,roughness:.48,side:T.DoubleSide}),matte:()=>new S({vertexColors:true,roughness:.85,side:T.DoubleSide}),paperv:()=>new S({vertexColors:true,roughness:.7,side:T.DoubleSide}),
    glossv:()=>new S({vertexColors:true,roughness:.2,side:T.DoubleSide}),leaf:()=>new S({vertexColors:true,roughness:.5,side:T.DoubleSide}),
  };
  if(n.startsWith('mirro')){const f=n.startsWith('mirrof');o.mir=mir;o.tint=f?'.50,.38,.275':'.80,.835,.80';return patch(new S({color:f?new T.Color(.42,.31,.22):new T.Color(.62,.65,.62),metalness:1,roughness:.03}),pr,o)}
  const m=mk[n]();if(!g.e&&g.k=='v'&&['ceram','matte'].includes(n))m.color.setScalar(.5);
  return m.isMeshBasicMaterial?m:patch(m,pr,o);
}

/* ---------- monde ---------- */
let META,floorMeshes=[],mirrors=[],quads=[];
function build(j){
  META=j.meta;const B=j.buf,ty={p:0};
  const A=(C,d)=>new C(B,d[0],d[1]);
  const s2l=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4),lut=Float32Array.from({length:256},(_,i)=>s2l(i/255));
  for(const g of META.g){
    const G=new T.BufferGeometry();let P;
    if(g.k=='q')P=A(Float32Array,g.p);else{const s=A(Int16Array,g.p);P=new Float32Array(s.length);for(let i=0;i<s.length;i+=3){P[i]=s[i]*.00025+4.5;P[i+1]=s[i+1]*.00025+7;P[i+2]=s[i+2]*.00025+3.6}}
    const X=new Float32Array(P.length);for(let i=0;i<P.length;i+=3){X[i]=P[i];X[i+1]=P[i+2];X[i+2]=-P[i+1]}
    const n=A(Int8Array,g.n),N=new Int8Array(n.length);for(let i=0;i<n.length;i+=3){N[i]=n[i];N[i+1]=n[i+2];N[i+2]=-n[i+1]}
    G.setAttribute('position',new T.BufferAttribute(X,3));G.setAttribute('normal',new T.BufferAttribute(N,3,true));
    let uv;if(g.k=='q')uv=A(Float32Array,g.uv);else{const s=A(Int16Array,g.uv);uv=new Float32Array(s.length);for(let i=0;i<s.length;i++)uv[i]=s[i]/1024}
    G.setAttribute('uv',new T.BufferAttribute(uv,2));if(g.lm)G.setAttribute('uv1',new T.BufferAttribute(A(Float32Array,g.lm),2));
    const lin=d=>{const s=A(Uint8Array,d),f=new Float32Array(s.length);for(let i=0;i<s.length;i++)f[i]=lut[s[i]];return new T.BufferAttribute(f,3)};
    if(g.c)G.setAttribute('color',lin(g.c));if(g.e)G.setAttribute('aE',lin(g.e));
    G.setIndex(new T.BufferAttribute(A(Uint32Array,g.i),1));
    let mu=null;if(g.m.startsWith('mirro'))mu={tMir:{value:rtM.texture},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}};
    const m=material(g.m,g.pr,g,META,mu);if(m.lightMap)m.lightMap.channel=1;
    const M=new T.Mesh(G,m);M.matrixAutoUpdate=false;M.userData={pr:g.pr,n:g.m};scene.add(M);
    if(m.transparent)M.renderOrder=g.m=='glassv'?3:2;
    if(g.k=='q')quads.push(M);if(g.m=='floor')floorMeshes.push(M);
    if(mu){const c=META.mir[+g.m.slice(6)].map(v3),wd=c[1].distanceTo(c[0]),nn=c[1].clone().sub(c[0]).cross(c[3].clone().sub(c[0])).normalize();mirrors.push({wd,M,u:mu,P:c[0],N:nn,C:c[0].clone().add(c[2]).multiplyScalar(.5),lv:LV(g.pr)})}
  }
}
function probes(){// capture des reflets de chaque pièce
  const pm=new T.PMREMGenerator(R);
  // carte noire de même taille d'abord : les programmes ne sont compilés qu'une fois
  const z=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}),dk=pm.fromCubemap(z.texture).texture;scene.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.material.envMap=dk});
  for(const size of[256,256]){
    const maps=PR.map(p=>{const rt=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:false}),cc=new T.CubeCamera(.05,30,rt);cc.position.copy(p.u.bC.value);scene.add(cc);cc.updateMatrixWorld(true);cc.update(R,scene);scene.remove(cc);const o=pm.fromCubemap(rt.texture);rt.dispose();return o.texture});
    scene.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial){const had=o.material.envMap;if(had&&!had.__d){had.__d=1;had.dispose()}o.material.envMap=maps[o.userData.pr];}});
  }
}

/* ---------- déplacement ---------- */
const me={x:3.62,y:.5,l:0,yaw:.10,pit:-.04,h:0};
const inStair=(x,y,l=me.l)=>x>7.74&&y>=3.16&&y<7.952&&!(l==0&&y>6.9);// sous la volée : toilettes, niveau 0
const height=(l,x,y)=>inStair(x,y,l)?Math.max(0,Math.min(F2,(y-3.2)/.264*(F2/19)+F2/38)):l*F2;
function free(l,x,y,r=.21){
  if(inStair(x,y,l))return x>8.06&&x<8.70;
  for(const c of META.col[l]){const dx=Math.max(c[0]-x,0,x-c[2]),dy=Math.max(c[1]-y,0,y-c[3]);if(dx*dx+dy*dy<r*r)return false}
  return true;
}
const levelAt=(l,x,y)=>x>7.74&&y>=3.16&&y<8.3&&!(l==0&&y>6.9)?(y>5.6?1:0):l;
function step(dx,dy){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.05));let mv=false;
  for(let i=0;i<n;i++){
    const t=(a,b)=>{const l=levelAt(me.l,a,b);if(!free(l,a,b))return false;me.x=a;me.y=b;me.l=l;return mv=true};
    const a=dx/n,b=dy/n;t(me.x+a,me.y+b)||(Math.abs(a)>1e-5&&t(me.x+a,me.y))||(Math.abs(b)>1e-5&&t(me.x,me.y+b));
  }return mv;
}
const CS=.12,NX=75,NY=117;let GR=null;const id=(l,i,j)=>l*NX*NY+j*NX+i,cx=i=>i*CS+.06,cy=j=>j*CS+.06;
function gridInit(){GR=new Uint8Array(2*NX*NY);for(let l=0;l<2;l++)for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=cx(i),y=cy(j);GR[id(l,i,j)]=(levelAt(l,x,y)==l&&free(l,x,y,.24))?1:0}}
function near(l,x,y,must){let b=-1,bd=1e9;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)if(GR[id(l,i,j)]&&(!must||must.has(id(l,i,j)))){const d=(cx(i)-x)**2+(cy(j)-y)**2;if(d<bd){bd=d;b=id(l,i,j)}}return b}
const unid=k=>{const l=k>=NX*NY?1:0;k-=l*NX*NY;return[l,k%NX,Math.floor(k/NX)]};
function pathTo(l,x,y){
  const s=near(me.l,me.x,me.y),D=new Float32Array(2*NX*NY).fill(1e9),pv=new Int32Array(2*NX*NY).fill(-1);D[s]=0;
  const bk=[[s]];for(let b=0;b<bk.length;b++)for(const k of bk[b]||[]){const[L,i,j]=unid(k);if(Math.floor(D[k]*8)<b)continue;
    for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)if(a||c){const I=i+a,J=j+c;if(I<0||J<0||I>=NX||J>=NY)continue;const l2=levelAt(L,cx(I),cy(J)),q=id(l2,I,J);if(!GR[q])continue;if(a&&c&&!(GR[id(L,I,j)]&&GR[id(L,i,J)]))continue;const d=D[k]+Math.hypot(a,c);if(d<D[q]-1e-4){D[q]=d;pv[q]=k;const z=Math.floor(d*8);(bk[z]??=[]).push(q)}}}
  const seen=new Set();for(let k=0;k<D.length;k++)if(D[k]<1e8)seen.add(k);
  let e=near(l,x,y,seen);if(e<0)return[];const out=[];for(;e>=0;e=pv[e]){const[L,i,j]=unid(e);out.push([L,cx(i),cy(j)])}out.reverse();
  const los=(a,b)=>{if(a[0]!=b[0])return false;const n=Math.ceil(Math.hypot(a[1]-b[1],a[2]-b[2])/.06);for(let i=1;i<n;i++)if(!free(a[0],a[1]+(b[1]-a[1])*i/n,a[2]+(b[2]-a[2])*i/n,.22))return false;return true};
  const r=[out[0]];let i=0;while(i<out.length-1){let k=i+1;for(let q=Math.min(out.length-1,i+60);q>i;q--)if(los(out[i],out[q])){k=q;break}r.push(out[k]);i=k}
  return r.slice(1);
}
let path=[],turn=null;
const SP=[['Entrée',0,3.62,.50,.10,-.04],['Comptoir parfums',0,4.1,2.6,-.42,-.08],['Lavabo',0,4.4,8.9,-2.3,-.32],['Vêtements',0,2.0,.85,.50,-.06],['Alcôve parfums',0,1.35,7.35,.18,-.10],['Espace objets',0,3.1,9.95,.22,-.06],['Cabine accessible',0,2.75,10.35,1.58,-.08],['Coin thé',0,4.95,10.1,-.62,-.08],['Toilettes',0,8.12,9.05,-3.02,-.10],['Escalier',0,8.36,1.3,0,.10],['Salon vêtements',1,7.55,12.2,2.4,-.10],['Pièces suspendues',1,7.75,11.7,1.32,-.04],['Verrière',1,1.5,12.5,3.05,-.06],['Cabines',1,3.0,5.3,-1.66,-.04],['Caisse',1,3.3,5.7,3.08,-.12],['Réserve',1,1.7,.6,.25,-.06],['Back-office',1,8.05,2.35,2.40,-.12]];
function go(s){path=[];turn=null;$('fade').style.opacity=1;setTimeout(()=>{[,me.l,me.x,me.y,me.yaw,me.pit]=s;if(!free(me.l,me.x,me.y)){const[L,i,j]=unid(near(me.l,me.x,me.y));me.x=cx(i);me.y=cy(j)}me.h=height(me.l,me.x,me.y);dirty=6;$('fade').style.opacity=0},290)}
const room=()=>{const{l,x,y}=me;if(inStair(x,y))return'Escalier';if(l)return y>12.1&&x<8?'Pièces suspendues':y<6.05?(x>5.15&&y<3.12?'Back-office':x<2.6||y<3.12?'Réserve':x<3.85&&y<4.8?'Caisse':'Cabines'):x<1.9?'Verrière':'Salon vêtements';if(x<1.8&&y>7.2&&y<9.65)return'Alcôve parfums';if(x<1.7&&y>9.7&&y<11.42)return'Cabine accessible';if(x>7.55&&y>6.9&&y<9.7)return'Toilettes';return y>9.7?(x<4.45?'Espace objets':'Coin thé'):x>7.1?'Escalier':x>4.3&&y>2.4?'Comptoir parfums':x<2.4?'Vêtements':y<2.9?'Entrée':'Vitrines'};

/* ---------- commandes ---------- */
const keys={},J={x:0,y:0,id:null};let dirty=3,drag=null,hinted=false;
const hideHint=()=>{if(!hinted){hinted=true;setTimeout(()=>$('hint').style.opacity=0,1200)}};
canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),m:0};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.hypot(dx,dy);if(drag.m<6)return;turn=null;const k=cam.fov*Math.PI/180/innerHeight*1.25;me.yaw+=dx*k;me.pit=Math.max(-1.25,Math.min(1.25,me.pit+dy*k));dirty=2;hideHint()});
const up=e=>{if(!drag||e.pointerId!=drag.id)return;const d=drag;drag=null;if(e.type=='pointerup'&&d.m<8&&performance.now()-d.t<450)tap(d.sx,d.sy)};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
const ray=new T.Raycaster();
function tap(x,y){
  hideHint();ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);
  const h=ray.intersectObjects(quads,false).find(h=>!h.object.material.transparent);if(!h)return;
  const p=h.point,n=h.face.normal,q=p.clone().addScaledVector(n,Math.abs(n.y)>.5?0:.35),X=q.x,Y=-q.z,l=X>7.6&&Y>6.9&&Y<9.7&&p.y<2.6&&me.l==0?0:inStair(X,Y)?(Y>5.6?1:0):p.y>F2-.05?1:0;
  path=pathTo(l,X,Y);dirty=2;
}
const joy=$('joy'),kn=joy.firstElementChild;
const jm=e=>{const r=joy.getBoundingClientRect();let a=(e.clientX-r.left-52)/40,b=(e.clientY-r.top-52)/40;const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}J.x=a;J.y=b;kn.style.transform=`translate(${a*32}px,${b*32}px)`;path=[];dirty=2};
joy.addEventListener('pointerdown',e=>{J.id=e.pointerId;joy.setPointerCapture(J.id);jm(e);hideHint()});joy.addEventListener('pointermove',e=>e.pointerId==J.id&&jm(e));
for(const t of['pointerup','pointercancel'])joy.addEventListener(t,()=>{J.id=null;J.x=J.y=0;kn.style.transform=''});
const KM={ArrowUp:'f',KeyW:'f',KeyZ:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',ArrowRight:'r',KeyA:'sl',KeyQ:'sl',KeyD:'sr'};
addEventListener('keydown',e=>{const k=KM[e.code];if(k&&!$('plan').classList.contains('on')&&document.activeElement?.closest?.('nav')==null){keys[k]=1;path=[];dirty=2;hideHint();e.preventDefault()}if(e.code=='Escape')$('plan').classList.remove('on')});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
$('nav').innerHTML=SP.map((s,i)=>`<button data-i="${i}">${s[0]}</button>`).join('');
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b){go(SP[+b.dataset.i]);hideHint();b.blur()}});

/* ---------- plan ---------- */
function drawPlan(){
  const lab=[[['Vêtements',1.55,6.2],['Vitrines',3.0,3.4],['Parfums',5.4,8.6],['Objets',2.95,9.2],['Objets',3.0,10.7],['Thé',6.4,10.9],['Escalier',7.95,5.5],['Entrée',4.4,.5],['Alcôve',1.0,8.3],['Cabine',.85,10.35],['WC',8.25,8.8]],[['Verrière',1.35,13.2],['Salon',6.3,7.4],['Suspendus',4.3,12.55],['Cabines',5.7,3.75],['Caisse',3.25,4.1],['Réserve',1.75,1.6],['Back-office',7.0,2.3],['Vide',8.35,5.5],['Arrivée',8.0,10.6]]];
  for(let l=0;l<2;l++){
    let h='';for(const c of META.col[l]){const x0=Math.max(0,c[0]),y0=Math.max(0,c[1]),x1=Math.min(9,c[2]),y1=Math.min(14,c[3]);if(x1-x0>.02&&y1-y0>.02)h+=`<rect x="${x0}" y="${14-y1}" width="${x1-x0}" height="${y1-y0}" fill="#0f100e"/>`}
    for(let i=0;i<18;i++)h+=`<rect x="7.87" y="${14-3.2-(i+1)*.264}" width="1.13" height=".264" fill="none" stroke="#7f8a7c" stroke-width=".02"/>`;
    h+=`<rect x="0" y="0" width="9" height="14" fill="none" stroke="#cfe0cc" stroke-width=".06"/>`+lab[l].map(a=>`<text x="${a[1]}" y="${14-a[2]+.15}">${a[0]}</text>`).join('');
    if(me.l==l)h+=`<g transform="translate(${me.x} ${14-me.y}) rotate(${-me.yaw*180/Math.PI})"><path d="M0 0L-.45 -.95L.45 -.95Z" fill="#cfe0cc" opacity=".35"/><circle r=".16" fill="#fff"/></g>`;
    $('s'+l).innerHTML=h;
    $('s'+l).onclick=e=>{const r=$('s'+l).getBoundingClientRect(),x=(e.clientX-r.left)/r.width*9.3-.15,y=14-((e.clientY-r.top)/r.height*14.3-.15);const L=x>7.74&&y>3.2&&y<7.95?(y>5.6?1:0):l,[a,i,j]=unid(near(L,x,y));$('plan').classList.remove('on');go(['',a,cx(i),cy(j),me.yaw,-.05])};
  }
}
$('bp').onclick=()=>{drawPlan();$('plan').classList.add('on')};$('bx').onclick=()=>$('plan').classList.remove('on');

/* ---------- image ---------- */
function size(){
  const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,quality);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;
  cam.fov=Math.min(82,Math.max(62,2*Math.atan(Math.tan(30*Math.PI/180)/cam.aspect)*180/Math.PI));cam.updateProjectionMatrix();
  const a=w*pr,b=h*pr;rtF.setSize(Math.round(a*.4),Math.round(b*.4));rtM.setSize(Math.round(a*.7),Math.round(b*.7));mirU.uLod.value=Math.max(1,Math.log2(a*.4/200));dirty=3;
}
addEventListener('resize',size);
const FR=new T.Frustum(),PM=new T.Matrix4(),UP=new T.Vector3(0,1,0);
let planarOn=true;const lr=new T.Raycaster();
// un miroir ne compte que si on le voit vraiment (pas à travers un mur)
const seen=m=>{const p=m.C.clone().addScaledVector(m.N,.03);for(const k of m.wd>2?[0,-.17,.17,-.33,.33,-.47,.47]:[0,-.33,.33]){const q=p.clone();q.x+=k*Math.abs(m.N.z)*Math.max(1,m.wd>2?m.wd:1);q.z+=k*Math.abs(m.N.x)*Math.max(1,m.wd>2?m.wd:1);const v=q.sub(cam.position);lr.set(cam.position,v.clone().normalize());lr.far=v.length()-.03;if(!lr.intersectObjects(quads,false).some(h=>!h.object.material.transparent))return true}return false};
function draw(){
  cam.position.set(me.x,me.h+EYE,-me.y);cam.rotation.set(me.pit,me.yaw,0);cam.updateMatrixWorld();
  mirU.uMir.value=0;mirrors.forEach(m=>m.u.uMir.value=0);
  if(planarOn){
    FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    let b=null,bd=9;for(const m of mirrors){const e=cam.position.clone().sub(m.C),d=m.wd>2?Math.hypot(e.dot(m.N),Math.max(0,Math.hypot(e.x*m.N.z,e.z*m.N.x)-m.wd/2)):e.length();if(d<bd&&m.lv==(me.h>1.7?1:0)&&seen(m)&&m.lv==(me.h>1.7?1:0)&&cam.position.clone().sub(m.P).dot(m.N)>.02&&FR.intersectsObject(m.M)){bd=d;b=m}}
    const L=me.h>F2-.6?1:0,fl=floorMeshes.filter(f=>LV(f.userData.pr)==L);
    if(b){// les miroirs poses sur le meme mur partagent le reflet
      const co=mirrors.filter(m=>m==b||m.lv==b.lv&&m.N.dot(b.N)>.99&&Math.abs(m.P.clone().sub(b.P).dot(b.N))<.04);
      if(planar(rtM,b.P,b.N,b.u.mMir.value,co.map(m=>m.M)))for(const m of co){m.u.mMir.value.copy(b.u.mMir.value);m.u.uMir.value=1}}
    const keep=mirrors.map(m=>m.u.uMir.value);mirrors.forEach(m=>m.u.uMir.value=0);
    mirU.tMir.value=null;
    if(planar(rtF,new T.Vector3(0,L*F2,0),UP,mirU.mMir.value,fl)){mirU.tMir.value=rtF.texture;mirU.uMir.value=1}
    mirrors.forEach((m,i)=>m.u.uMir.value=keep[i]);
    floorMeshes.forEach(f=>f.visible=true);
  }
  R.render(scene,cam);
}
let last=0,slow=0,fast=0,label='';
function sim(dt){
  let f=(keys.f||0)-(keys.b||0)-J.y,s=(keys.sr||0)-(keys.sl||0)+J.x*.9;const r=(keys.l||0)-(keys.r||0);
  if(r){me.yaw+=r*1.7*dt;dirty=2}
  if(Math.hypot(f,s)>.05){const v=1.9*dt,c=Math.cos(me.yaw),n=Math.sin(me.yaw);if(step((-n*f+c*s)*v,(c*f+n*s)*v))dirty=2}
  else if(path.length){
    let v=1.9*dt;while(path.length&&v>0){const[l,x,y]=path[0],d=Math.hypot(x-me.x,y-me.y);if(d<=v){me.x=x;me.y=y;me.l=l;path.shift();v-=d}else{me.x+=(x-me.x)/d*v;me.y+=(y-me.y)/d*v;me.l=levelAt(me.l,me.x,me.y);v=0;
      if(!drag&&d>.5){let a=Math.atan2(-(x-me.x),y-me.y)-me.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));me.yaw+=a*Math.min(1,dt*2.4)}}}dirty=2;
  }
  const h=height(me.l,me.x,me.y);if(Math.abs(h-me.h)>.0005){me.h+=(h-me.h)*Math.min(1,dt*10);dirty=2}
}
function loop(t){
  requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;sim(dt);
  if(dirty<=0||$('plan').classList.contains('on'))return;dirty--;draw();
  // qualité adaptée à l'appareil
  if(raw<.5){if(raw>.034){if(++slow>24){slow=0;if(quality>1){quality=Math.max(1,quality-.35);size()}else if(planarOn&&raw>.05)planarOn=false}}else slow=Math.max(0,slow-1)}
  const n=room();if(n!=label){label=n;$('rm').textContent=n;$('lv').textContent=inStair(me.x,me.y)?'Vers l’étage':me.l?'Étage':'Rez-de-chaussée';document.querySelectorAll('#nav button').forEach(b=>{const on=b.textContent==n;b.setAttribute('aria-current',on);if(on){const N=$('nav');N.scrollTo({left:b.offsetLeft-N.clientWidth/2+b.clientWidth/2,behavior:'smooth'})}})}
}
async function start(){
  try{
    const list=[['oak',1],['oak_n'],['oak_r'],['floor',1],['floor_n'],['floor_r'],['steel_r'],['steel_n'],['black',1],['black_n'],['cloth',1],['cloth_n'],['leather_n'],['rug',1],['pst',1],['char',1],['char_n'],['fysu',1],['city',1],['court',1],['pave',1],['pgu',1],['grid',1],['pf',1],['pf2',1],['pf3',1],['lm0',1],['lm1',1]];
    const[j]=await Promise.all([getModel(),...list.map(async a=>{E[a[0]]=await tex(a[0],!!a[1],!/^(pf|pg|pst|grid|lm|rug)/.test(a[0]))})]);
    for(const n of['lm0','lm1']){E[n].generateMipmaps=false;E[n].minFilter=T.LinearFilter;E[n].needsUpdate=true}
    $('lt').textContent='Mise en lumière';await new Promise(r=>setTimeout(r,30));
    build(j);gridInit();size();probes();prog(1);me.h=0;draw();
    const L=$('load');L.style.opacity=0;L.style.pointerEvents='none';setTimeout(()=>L.remove(),800);
    window.__v={me,go,draw,SP,pathTo,step,free,R,mirU,scene,set:(q)=>{Object.assign(me,q);me.h=q.h??height(me.l,me.x,me.y);draw()},sim,get path(){return path},set path(p){path=p}};
    if(!self.__manual)requestAnimationFrame(loop);
  }catch(e){console.error(e);$('lt').textContent='La visite n’a pas pu se charger. Recharge la page, ou mets ton navigateur à jour.'}
}
start();
