// Boutique FYSU : chaque point de vue est une photo calculée. En marchant, on passe de photo en photo, recollées grâce à la distance de chaque pixel.
// De près, le produit reste à sa place : chaque angle est lui aussi une photo. Seuls les kiban se prennent en main (3D).
// Repère : x largeur, y profondeur (rue à y=0), z hauteur, en mètres.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {LIEUX,PRODUITS} from './catalogue.js';
import {site,charge,prix,photo,fiche,sac,demander,h,blocs} from './site.js';
import {prendre as lire,avance,ajoute,hauts,devant,leger} from './reserve.js';
import {travail,morceaux} from './lire.js';
import {musique,etiquetteMusique} from './musique.js';
const $=i=>document.getElementById(i),D=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},doux=t=>t*t*t*(t*(6*t-15)+10),souple=t=>mix(.5-.5*Math.cos(Math.PI*t),t*t*(3-2*t),.5),V3=(a,b,c)=>new T.Vector3(a,b,c),pause=ms=>new Promise(r=>setTimeout(r,ms));
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,arcs=(a,b)=>((b-a+540)%360+360)%360-180;
const cv=$('c');let R;
try{R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){await charge;$('pct').replaceChildren(site.t.no3d,h('br'),h('a',{href:'/',class:'lien'},site.t.goSite));throw e}
let dpr=Math.min(devicePixelRatio||1,2);R.setPixelRatio(dpr);R.toneMapping=T.CustomToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
// courbe de tons des kiban : fidèle dans les tons moyens, épaule douce dans les hautes lumières
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping( vec3 c ){c*=toneMappingExposure;vec3 h=.5+.5*(1.-exp(-(c-.5)/.5));return mix(c,h,step(.5,c));}');
const S=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.02,60);cam.up.set(0,0,1);
// ---------- fichiers
const LEGER=leger();
const json=async u=>JSON.parse(await(await lire(u)).text());
let fait=0;const total=5,pas=()=>{$('pct').textContent=String(Math.round(++fait/total*100)).padStart(2,'0')};
const[TOUR,NOMS]=await Promise.all([json('d/tour.json'),json('d/noms.json')]);pas();
const VU=Object.fromEntries(Object.entries(TOUR.vues).map(([k,v])=>[k,{...v,bas:v.b,haut:v.h,p:V3(...v.e),f:new T.Vector4(v.az*D,v.w*D,v.b*D,v.h*D)}]));
const PROD=TOUR.prod,SQ=TOUR.sq,ouvre=new T.Vector4(0,0,1,1);
const rectUV=(n,r)=>{const v=VU[n];return new T.Vector4((r[0]+v.w)/(2*v.w),1-(r[3]-v.b)/(v.h-v.b),(r[2]+v.w)/(2*v.w),1-(r[1]-v.b)/(v.h-v.b))};
const octets=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
// deux ateliers décodent à côté du fil principal ; sans eux, on décode ici
// une file à nous : un clic passe devant tout ce qui se prépare, et rien d'autre ne démarre tant qu'il attend
const ateliers=[],attend_=new Map(),FA=[];let nAt=0;try{for(let i=0;i<2;i++){const w=new Worker(new URL('atelier.js',import.meta.url),{type:'module'});w.n=0;w.onmessage=({data:d})=>{const a=attend_.get(d.id);if(!a)return;attend_.delete(d.id);w.n--;d.non?a.no(Error(d.non)):a.ok(d);distribue()};w.onerror=()=>{ateliers.length=0;for(const a of[...attend_.values(),...FA])a.no(Error('atelier'));attend_.clear();FA.length=0};ateliers.push(w)}}catch{}
function distribue(){while(FA.length&&ateliers.length){const w=ateliers.reduce((a,b)=>b.n<a.n?b:a),t=ateliers.reduce((q,x)=>q+x.n,0);let i=FA.findIndex(x=>!x.e?.lent&&!x.e?.tour);if(i<0){if(t>=2||route&&!marche)return;i=FA.findIndex(x=>!x.e?.lent);if(i<0)i=0}else if(w.n>=3)return;
 const x=FA.splice(i,1)[0];if(x.e?.mort?.()){x.no(Error('inutile'));continue}const id=++nAt;attend_.set(id,x);w.n++;w.postMessage({id,f:x.f,m:x.m,o:x.o})}}
async function decode(u,m,o,e){const f=typeof u==='string'?await lire(u):u;if(ateliers.length)try{return await new Promise((ok,no)=>{FA.push({f,m,o,e,ok,no});distribue();setTimeout(()=>{if(!e?.lent&&!e?.tour)no(Error('lent'))},9000)})}catch(q){if(e?.mort?.())throw q}
 return(await travail(f,m,o))[0]}
let marche=null,route=null;
// ce qui part vers la carte graphique part par petits morceaux : jamais plus de quelques millisecondes par image affichée.
// Ce qu'on attend passe devant ce qu'on prépare, et rien ne se prépare pendant qu'on bouge.
const gl=R.getContext(),souffle=()=>self.__manual||document.hidden?pause(0):new Promise(requestAnimationFrame),F_=[[],[]];let envoi=0;
const monter=(f,e)=>new Promise((ok,no)=>{F_[e?.lent?1:0].push({f,ok,no,e});if(!envoi)envoyer()});
const enMouvement=()=>marche||doigts.size||E.film||Math.abs(E.va)+Math.abs(E.vph)>4;
async function envoyer(){envoi=1;await 0;while(F_[0].length||F_[1].length){const b=enMouvement(),t0=performance.now();while((F_[0].length||F_[1].length&&!b)&&performance.now()-t0<(b?2.5:5)){const x=F_[0].shift()||F_[1].shift();try{x.ok(x.f())}catch(q){x.no(q)}}await souffle()}envoi=0}
const presse=e=>{if(!e.lent)return;e.lent=false;distribue();const l=F_[1].filter(x=>x.e===e);if(l.length){F_[0].push(...l);F_[1]=F_[1].filter(x=>x.e!==e)}};
const taillee=(t,mip,f=T.LinearFilter)=>{t.source.dataReady=false;t.flipY=false;t.generateMipmaps=!!mip;t.minFilter=mip?T.LinearMipmapLinearFilter:f;t.magFilter=f;t.unpackAlignment=1;t.needsUpdate=true;R.initTexture(t);return t};
const photoT=(w,h,mip)=>taillee(new T.Texture({width:w,height:h}),mip);
const pileT=(w,h,n,rg)=>{const t=new T.DataArrayTexture(null,w,h,n);if(rg)t.format=T.RGFormat;return taillee(t)};
function morceau(t,y,m,w,h,n=1,f=gl.RGBA,k=gl.UNSIGNED_BYTE){const c=t.isDataArrayTexture?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D;R.state.activeTexture(gl.TEXTURE0);R.state.bindTexture(c,R.properties.get(t).__webglTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 if(t.isDataArrayTexture)gl.texSubImage3D(c,0,0,0,y,w,h,n,f,k,m);else gl.texSubImage2D(c,0,0,y,w,h,f,k,m);if(t.generateMipmaps&&y+h>=t.image.height)gl.generateMipmap(c);R.state.unbindTexture()}
function poser_(q,mip,e){let t,y=0;const l=[monter(()=>t=photoT(q.w,q.h,mip),e)];for(const m of q.l){const y0=y;y+=m.height;l.push(monter(()=>{morceau(t,y0,m,m.width,m.height);m.close?.()},e))}return Promise.all(l).then(()=>t)}
// les distances partent aussi par bandes
function poserZ(p,e){let t;const l=[monter(()=>t=taillee(new T.DataTexture(null,p.w,p.h,T.RedFormat,T.FloatType),0,T.NearestFilter),e)],n=Math.max(64,Math.floor(4e5/p.w));for(let y=0;y<p.h;y+=n)l.push(monter(()=>morceau_(t,0,y,p.w,Math.min(n,p.h-y),p.o.subarray(y*p.w,Math.min(p.h,y+n)*p.w)),e));return Promise.all(l).then(()=>t)}
const bmp=async(u,mip,e)=>poser_((await decode(u,'p',0,e)).im,mip,e);
const VIDE=new T.DataTexture(new Uint8Array([10,9,8,255]),1,1);VIDE.needsUpdate=true;const PV=new T.DataArrayTexture(new Uint8Array([128,128,128,255]),1,1,1);PV.needsUpdate=true;
// une vue : photo large, centre net s'il existe, distances
const vues=new Map();
function vue(n,lent){let e=vues.get(n);if(e){vues.delete(n);vues.set(n,e);if(!lent)presse(e);return e.pr}const v=VU[n],lieu=/^[A-Z]$/.test(n)&&n!=='J',large=/_[wb]$/.test(n);e={x:null,lent:!!lent,mo:0};
 e.pr=(async()=>{const[a,b]=await Promise.all([decode(`v/${n}.jpg`,large?'p':'z',0,e),v.net?decode(`v/d_${n}.jpg`,'p',0,e):null]);const[t,d,z]=await Promise.all([poser_(a.im,lieu,e),b?poser_(b.im,1,e):null,a.p&&poserZ(a.p,e)]);
  e.mo=(a.im.w*a.im.h*(lieu?1.33:1)+(b?b.im.w*b.im.h*1.33:0)+(z?a.p.w*a.p.h:0))*4e-6;return e.x={n,t,d,z,c:a.p?.c,r:d?rectUV(n,v.net):ouvre,f:v.f,p:v.p}})();e.pr.catch(()=>vues.delete(n));vues.set(n,e);return e.pr}
// la lampe éteinte le reste partout : chaque photo où on la voit a son petit morceau sans lumière
const offT={},nuit=x=>E.eteinte&&x?.nuit||x;
async function vueL(n){const x=await vue(n);if(!E.eteinte)return x;if(n==='lampe'){const y=await vue('lampe-off');return x.nuit={...x,t:y.t,d:y.d,r:y.r}}const o=TOUR.off?.[n];if(!o)return x;try{return x.nuit={...x,d:await(offT[n]??=bmp(`v/off-${n}.jpg`,1)),r:rectUV(n,o)}}catch{delete offT[n];return x}}
const oublie=(n,x)=>{[x.t,x.d,x.z].forEach(jeter);if(n!=='lampe'&&x.nuit)jeter(x.nuit.d);x.nuit=null;delete offT[n];if(n==='lampe-off'){const y=vues.get('lampe')?.x;if(y)y.nuit=null}};
const jeter=t=>{if(!t)return;for(const u of[U,GU,...US])for(const k in u)if(u[k].value===t)u[k].value=t.isDataArrayTexture?PV:VIDE;t.dispose()};
// les photos les plus anciennes sont rendues, un peu après l'arrivée pour ne pas gêner le mouvement
const menage=garde=>{let t=0;for(const e of vues.values())t+=e.mo;const g=new Set(garde);for(const[n,e]of[...vues]){if(t<=(LEGER?110:300))break;if(!e.x||g.has(n))continue;t-=e.mo;vues.delete(n);monter(()=>oublie(n,e.x),{lent:1})}};
// ---------- à l'arrêt : la photo exacte, et par-dessus les images du produit qui tourne
const PANO=`
const float PI_=3.14159265;
vec2 puv(vec3 d,vec4 f){float a=mod(atan(d.x,d.y)-f.x+PI_,2.*PI_)-PI_;return vec2(a/(2.*f.y)+.5,1.-(asin(clamp(d.z,-1.,1.))-f.z)/(f.w-f.z));}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// un nuage passe : la carte dit ce que devient chaque point quand le jour baisse de moitié
uniform sampler2D tJ;uniform vec4 fJ;uniform float eJ;vec3 jour(vec3 c,vec3 d){return abs(eJ)<.002?c:c*pow(textureLod(tJ,clamp(puv(d,fJ),.003,.997),0.).rgb,vec3(eJ));}
vec3 flou(sampler2D t,vec4 f,vec3 d,float r){vec2 u=puv(d,f);if(r<.0006)return texture2D(t,clamp(u,.001,.999)).rgb;
 vec2 k=vec2(r/(2.*f.y),r/(f.w-f.z));float lod=log2(max(1.,r/(2.*f.y)*float(textureSize(t,0).x)*.42));vec3 s=vec3(0.);float w=0.;
 for(int i=0;i<18;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/18.);vec3 c=textureLod(t,clamp(u+vec2(cos(a),sin(a))*q*k,.001,.999),lod).rgb;float g=1.+2.5*dot(c,vec3(.33));s+=c*g;w+=g;}return s/w;}`;
const NP=5,U={tA:{value:VIDE},fA:{value:new T.Vector4(0,1,-1,1)},tB:{value:VIDE},fB:{value:new T.Vector4(0,1,-1,1)},mB:{value:0},tL:{value:VIDE},fL:{value:new T.Vector4(0,1,-1,1)},mL:{value:0},bord:{value:new T.Vector2(.012,.012)},bl:{value:0},dim:{value:1},tJ:{value:VIDE},fJ:{value:new T.Vector4(0,1,-1,1)},eJ:{value:0},tps:{value:0},iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()}};
for(let i=0;i<NP;i++){U['t'+i]={value:VIDE};U['r'+i]={value:new T.Vector4(0,0,1,1)};U['a'+i]={value:0}}
const n8=[...Array(NP).keys()];
// les images du produit qui tourne : 0 lumière sur le mur, 1 corps, 2 tête (bouchon, pompe, couvercle)
const US=[0,1,2].map(()=>({s:{value:PV},m:{value:PV},r:{value:new T.Vector4(0,0,1,1)},q:{value:new T.Vector4()},k:{value:new T.Vector2()}}));
const usD=[0,1,2].flatMap(i=>['s','m','r','q','k'].map(c=>[c+'_'+i,US[i][c]]));
const TOURNE=`uniform highp sampler2DArray ${[0,1,2].map(i=>`s_${i},m_${i}`)};uniform vec4 ${[0,1,2].map(i=>`r_${i},q_${i}`)};uniform vec2 ${[0,1,2].map(i=>'k_'+i)};
// entre deux angles, chaque point avance le long de son propre mouvement : pas d'image double
vec4 tourne(highp sampler2DArray s,highp sampler2DArray m,vec4 q,vec2 k,vec2 u){if(q.z<.004)return texture(s,vec3(u,q.x));vec2 F=(texture(m,vec3(u,q.x)).rg*255.-128.)*k;F=(texture(m,vec3(u-q.z*F,q.x)).rg*255.-128.)*k;return mix(texture(s,vec3(u-q.z*F,q.x)),texture(s,vec3(u+(1.-q.z)*F,q.y)),q.z);}
vec3 angle(vec3 c,highp sampler2DArray s,highp sampler2DArray m,vec4 r,vec4 q,vec2 k,vec2 u,vec2 bd){if(q.w<=0.)return c;vec2 p=(u-r.xy)/(r.zw-r.xy);if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))return c;vec2 e=min(p,1.-p);vec4 x=tourne(s,m,q,k,p);return mix(c,x.rgb,x.a*q.w*smoothstep(0.,bd.x,e.x)*smoothstep(0.,bd.y,e.y));}
`;
const FRAG='out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n';
const ciel=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{...U,...Object.fromEntries(usD)},depthTest:false,depthWrite:false,toneMapped:false,glslVersion:T.GLSL3,
 vertexShader:'uniform mat4 iP,iV;varying vec3 vD;void main(){gl_Position=vec4(position.xy,1.,1.);vec4 e=iP*vec4(position.xy,1.,1.);vD=mat3(iV)*(e.xyz/e.w);}',
 fragmentShader:FRAG+PANO+TOURNE+`uniform sampler2D tA,tB,tL,${n8.map(i=>'t'+i)};uniform vec4 fA,fB,fL,${n8.map(i=>'r'+i)};uniform vec2 bord;uniform float mB,mL,bl,dim,tps,${n8.map(i=>'a'+i)};varying vec3 vD;
vec3 piece(vec3 c,sampler2D t,vec4 r,float p,vec2 u,vec2 m){if(p<=0.)return c;vec2 q=(u-r.xy)/(r.zw-r.xy);if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return c;vec2 e=min(q,1.-q);float b=smoothstep(0.,m.x,e.x)*smoothstep(0.,m.y,e.y);return mix(c,texture2D(t,q).rgb,p*b);}
// même chose, floue comme le fond quand on tient un kiban
vec3 pieceF(vec3 c,sampler2D t,vec4 r,float p,vec2 u,float R){if(p<=0.)return c;vec2 z=r.zw-r.xy,q=(u-r.xy)/z;if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return c;vec2 e=min(q,1.-q),k=vec2(R/(2.*fA.y),R/(fA.w-fA.z))/z;float b=smoothstep(0.,.10,e.x)*smoothstep(0.,.10,e.y),lod=log2(max(1.,k.x*float(textureSize(t,0).x)*.42)),w=0.;vec3 s=vec3(0.);for(int i=0;i<14;i++){float a=float(i)*2.39996,h=sqrt((float(i)+.5)/14.);vec3 x=textureLod(t,clamp(q+vec2(cos(a),sin(a))*h*k,.004,.996),lod).rgb;float g=1.+2.5*dot(x,vec3(.33));s+=x*g;w+=g;}return mix(c,s/w,p*b);}
void main(){vec3 d=normalize(vD);vec2 u=puv(d,fA);vec3 c=flou(tA,fA,d,bl);if(mL>0.){vec2 e=min(u,1.-u)*vec2(2.*fA.y,fA.w-fA.z);float w=smoothstep(0.,.07,min(e.x,e.y));if(w<1.)c=mix(c,flou(tL,fL,d,bl),mL*(1.-w));}if(mB>0.)c=mix(c,flou(tB,fB,d,bl),mB);
 if(bl<.012){${[0,1].map(i=>`c=piece(c,t${i},r${i},a${i},u,vec2(.045));`).join('')}c=angle(c,s_0,m_0,r_0,q_0,k_0,u,vec2(.045));c=angle(c,s_1,m_1,r_1,q_1,k_1,u,bord);c=angle(c,s_2,m_2,r_2,q_2,k_2,u,vec2(.012));c=piece(c,t2,r2,a2,u,vec2(.012));${[3,4].map(i=>`c=piece(c,t${i},r${i},a${i},u,vec2(.045));`).join('')}}else{${[0,3,4].map(i=>`c=pieceF(c,t${i},r${i},a${i},u,bl);`).join('')}}
 c=jour(c,d);gl_FragColor=vec4(c*dim+(hs(gl_FragCoord.xy+fract(tps)*61.)-.5)*.014,1.);}`}));
ciel.frustumCulled=false;ciel.renderOrder=-100;S.add(ciel);
const calque=(i,t,r,a)=>{if(t)U['t'+i].value=t;if(r)U['r'+i].value.copy(r);U['a'+i].value=a};
// ---------- en marche : les deux photos les plus proches, déformées par leurs distances puis mélangées
const NX=400,NY=224,grille=new T.BufferGeometry();{const p=new Float32Array((NX+1)*(NY+1)*3),x=new Uint32Array(NX*NY*6);let i=0;for(let b=0;b<=NY;b++)for(let a=0;a<=NX;a++){p[i++]=a/NX;p[i++]=b/NY;i++}i=0;for(let a=0;a<NX;a++)for(let b=0;b<NY;b++){const o=b*(NX+1)+a;x.set([o,o+1,o+NX+1,o+1,o+NX+2,o+NX+1],i);i+=6}grille.setAttribute('position',new T.BufferAttribute(p,3));grille.setIndex(new T.BufferAttribute(x,1))}
// les bandes de la photo qui tombent dans l'écran : le reste n'est pas dessiné
const mv=new T.Matrix4(),v5=new T.Vector4();
function bandes(e){const c=e.c;if(!c){grille.setDrawRange(0,Infinity);return}const n=c.length/2,m=NX/n,f=e.f;mv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);let a=n,b=-1;
 for(let i=0;i<n;i++){let x0=1e9,x1=-1e9;for(let s=0;s<2;s++)for(let q=0;q<2;q++)for(let l=0;l<3;l++){const A=f.x+((i+s)/n-.5)*2*f.y,L=f.z+(f.w-f.z)*l/2,d=c[2*i+q],k=Math.cos(L)*d;v5.set(e.p.x+Math.sin(A)*k,e.p.y+Math.cos(A)*k,e.p.z+Math.sin(L)*d,1).applyMatrix4(mv);if(v5.w<.02){x0=-9;x1=9}else{const x=v5.x/v5.w;x0=Math.min(x0,x);x1=Math.max(x1,x)}}if(x0<1.2&&x1>-1.2){a=Math.min(a,i);b=i}}
 if(b<0)grille.setDrawRange(0,0);else grille.setDrawRange(a*m*NY*6,(b-a+1)*m*NY*6)}
const GU={t:{value:VIDE},d:{value:VIDE},z:{value:VIDE},r:{value:ouvre},nd:{value:0},ech:{value:1500},f:{value:null},e:{value:null}};
const toile=new T.Mesh(grille,new T.ShaderMaterial({uniforms:{...GU,bord:U.bord,...Object.fromEntries(usD)},side:T.DoubleSide,toneMapped:false,glslVersion:T.GLSL3,
 vertexShader:`uniform highp sampler2D z;uniform vec4 f;uniform vec3 e;varying vec2 u;varying vec3 vP;
float Z(vec2 u,vec2 s){return texelFetch(z,clamp(ivec2(u*s),ivec2(0),ivec2(s)-1),0).r;}
void main(){u=position.xy;vec2 s=vec2(textureSize(z,0)),k=vec2(.5/${NX}.,.5/${NY}.);float a=f.x+(u.x-.5)*2.*f.y,l=f.w-u.y*(f.w-f.z),q=Z(u,s),n=q;
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)n=min(n,Z(u+k*vec2(i,j),s));if(n<q*.94)q=n;       // les objets fins débordent un peu : le tri se fait au pixel près ensuite
 vP=e+vec3(sin(a)*cos(l),cos(a)*cos(l),sin(l))*q;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 fragmentShader:FRAG+TOURNE+`uniform highp sampler2D z;uniform sampler2D t,d;uniform vec4 r,f;uniform float nd,ech;uniform vec2 bord;uniform vec3 e;varying vec2 u;varying vec3 vP;
vec2 S_;
// la couleur de la photo au point u, produit tourné compris
vec3 teinte(vec2 x){vec3 c=textureLod(t,x,max(0.,log2(float(textureSize(t,0).x)/(2.*f.y*ech))-.3)).rgb;if(nd>0.){vec2 k=(x-r.xy)/(r.zw-r.xy);vec2 b=min(k,1.-k);float w=smoothstep(0.,.045,min(b.x,b.y));if(w>0.)c=mix(c,textureLod(d,clamp(k,0.,1.),max(0.,log2(float(textureSize(d,0).x)/((r.z-r.x)*2.*f.y*ech))-.3)).rgb,w);}
 c=angle(c,s_0,m_0,r_0,q_0,k_0,x,vec2(.045));c=angle(c,s_1,m_1,r_1,q_1,k_1,x,bord);return angle(c,s_2,m_2,r_2,q_2,k_2,x,vec2(.012));}
float Zn(vec2 u){return texelFetch(z,clamp(ivec2(u*S_),ivec2(0),ivec2(S_)-1),0).r;}
// distance lissée sur une surface continue ; au bord d'un objet, celle du voisin qui a la même couleur : le bord suit la photo, pas la grille des distances
float Z(vec2 u){vec2 p=u*S_-.5,w=fract(p);ivec2 i=ivec2(floor(p)),m=ivec2(S_)-1,o=ivec2(0);float a=texelFetch(z,clamp(i,o,m),0).r,b=texelFetch(z,clamp(i+ivec2(1,0),o,m),0).r,c=texelFetch(z,clamp(i+ivec2(0,1),o,m),0).r,d=texelFetch(z,clamp(i+1,o,m),0).r;float h=max(max(a,b),max(c,d)),l=min(min(a,b),min(c,d));if(h>l*1.025){vec3 k=teinte(u);vec2 g=(vec2(i)+.5)/S_,s=1./S_;vec3 u1=vec3(1.);vec4 e=vec4(dot(abs(teinte(g)-k),u1)+.05*(w.x+w.y),dot(abs(teinte(g+vec2(s.x,0.))-k),u1)+.05*(1.-w.x+w.y),dot(abs(teinte(g+vec2(0.,s.y))-k),u1)+.05*(1.+w.x-w.y),dot(abs(teinte(g+s)-k),u1)+.05*(2.-w.x-w.y));float m=min(min(e.x,e.y),min(e.z,e.w));return e.x==m?a:e.y==m?b:e.z==m?c:d;}return 1./mix(mix(1./a,1./b,w.x),mix(1./c,1./d,w.x),w.y);}
vec2 vers(vec3 d){float a=mod(atan(d.x,d.y)-f.x+3.14159265,6.2831853)-3.14159265;return vec2(a/(2.*f.y)+.5,(f.w-asin(clamp(d.z,-1.,1.)))/(f.w-f.z));}
vec3 dir(vec2 u){float a=f.x+(u.x-.5)*2.*f.y,l=f.w-u.y*(f.w-f.z);return vec3(sin(a)*cos(l),cos(a)*cos(l),sin(l));}
// le pixel u de la photo, remis à sa vraie distance, tombe-t-il bien ici ? (écart en pixels d'écran)
float ecart(vec2 u,vec3 o,vec3 v,out float l){vec3 p=e+dir(u)*Z(u)-o;l=length(p);return length(cross(p/l,v))*ech;}
bool cherche(float q,vec3 o,vec3 v,inout vec2 u,inout float l){vec3 w=o-e;float b=dot(w,v),c=dot(w,w);vec2 x=u;for(int i=0;i<4;i++){float k=b*b-c+q*q;if(k<0.)return false;vec3 p=w+v*(-b+sqrt(k));x=vers(p/q);if(x.x<0.||x.x>1.||x.y<0.||x.y>1.)return false;float n=Z(x);if(abs(n-q)<.004*q)break;q=n;}float m;if(ecart(x,o,v,m)>2.2)return false;u=x;l=m;return true;}
void main(){S_=vec2(textureSize(z,0));vec3 o=cameraPosition,v=normalize(vP-o);vec2 x=u;float l,m=distance(o,e);bool bon=ecart(x,o,v,l)<1.6,bord=false;
 if(!bon){float a=1e9,b=0.;vec2 k=vec2(1./${NX}.,1./${NY}.)*.8;for(int i=-2;i<3;i++)for(int j=-2;j<3;j++){float q=Zn(u+k*.5*vec2(i,j));a=min(a,q);b=max(b,q);}
  bon=cherche(a,o,v,x,l);if(!bon&&b>a*1.02)bon=cherche(b,o,v,x,l);if(!bon){vec2 e2=vec2(2.*f.y,f.w-f.z),w=vec2(0.);float c=mix(a,b,.5);if(b>a*1.03)for(int i=-2;i<3;i++)for(int j=-2;j<3;j++){vec2 y=k*.5*vec2(i,j)*e2;w+=Zn(u+k*.5*vec2(i,j))>c?y:-y;}x=clamp(u+w/max(length(w),1e-6)*(.0048+2.*2.*f.y/float(textureSize(t,0).x))/e2,.001,.999);l=max(distance(vP,o),b);}}   // rien ici sur cette photo : la couleur du fond d'à côté, jamais celle de l'objet
 // au ras d'un objet, la photo mêle sa couleur à celle du fond : on prend le fond juste à côté
 if(bon&&m>.003){float q=Z(x)*.965-.002;float R_=max(.0016,2.8*2.*f.y/float(textureSize(t,0).x));vec2 k=max(.8/S_,R_/vec2(2.*f.y,f.w-f.z)),g=vec2(0.);for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 h=vec2(cos(a),sin(a));if(Zn(x+h*k)<q){g+=h;bord=true;}}if(bord)x=clamp(x-g/max(length(g),1e-4)*k*1.4*min(1.,m*60.),.001,.999);}
 vec3 c=teinte(x);
 gl_FragColor=vec4(c,!bon?-l-100.:bord?-l:l);bon=bon&&!bord;float h=clamp(1.-.05/max(l,.05),0.,1.);gl_FragDepth=bon?.8*h:.8+.2*h;}`}));
toile.frustumCulled=false;const SG=new T.Scene();SG.add(toile);
// ---------- le tour complet : un angle tous les six degrés, en largeur et en hauteur. Entre quatre angles voisins, chaque point du produit suit son propre mouvement ; le décor suit ses distances.
const GRI=TOUR.gri||{},TE=()=>new T.Vector4();
const nouveauCran=()=>{const u={P:{value:PV},N:{value:PV},Z:{value:PV},Y:{value:PV},Q:{value:PV},R:{value:PV},rm:{value:0},iP:U.iP,iV:U.iV,tps:U.tps,pr:{value:TE()},nr:{value:TE()},el:{value:V3(0,0,0)},lay:{value:V3(0,0,0)},cen:{value:V3(0,0,0)},r:{value:1},az:{value:0},op:{value:0},qm:{value:V3(0,0,0)},qi:{value:V3(0,0,0)}};for(const c of[0,1])Object.assign(u,{['S'+c]:{value:PV},['M'+c]:{value:PV},['A'+c]:{value:TE()},['O'+c]:{value:TE()},['F'+c]:{value:new T.Vector2()},['Y'+c]:{value:TE()}});
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,glslVersion:T.GLSL3,vertexShader:ciel.material.vertexShader,
 fragmentShader:FRAG+`uniform highp sampler2DArray P,N,Z,Y,Q,R,S0,M0,S1,M1;uniform vec4 pr,nr,A0,O0,Y0,A1,O1,Y1;uniform vec2 F0,F1;uniform vec3 el,lay,cen,qm,qi;uniform float r,az,op,tps,rm;varying vec3 vD;
const float D_=.017453292519943295,PI_=3.141592653589793;vec3 o;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 haut(float l){return cen+r*vec3(-sin(az)*cos(l),-cos(az)*cos(l),sin(l));}
vec2 cadre(vec2 x,vec4 q){return vec2((x.x-q.x)/(q.z-q.x),(q.w-x.y)/(q.w-q.y));}
// distance du décor : lissée sur une surface, franche au bord d'un objet ; ras : fond collé à un objet, dont la couleur bave
bool ras;
float loin_(highp sampler2DArray Z,vec2 u,float L,float B){vec2 s=vec2(textureSize(Z,0).xy),p=u*s-.5,f=fract(p);ivec2 i=ivec2(floor(p)),m=ivec2(s)-1,O=ivec2(0);int k=int(L);float a=texelFetch(Z,ivec3(clamp(i,O,m),k),0).r,b=texelFetch(Z,ivec3(clamp(i+ivec2(1,0),O,m),k),0).r,c=texelFetch(Z,ivec3(clamp(i+ivec2(0,1),O,m),k),0).r,d=texelFetch(Z,ivec3(clamp(i+1,O,m),k),0).r,q=f.y<.5?(f.x<.5?a:b):(f.x<.5?c:d);
 ras=q<0.;a=abs(a);b=abs(b);c=abs(c);d=abs(d);if(max(max(a,b),max(c,d))>B*min(min(a,b),min(c,d)))return abs(q);return 1./mix(mix(1./a,1./b,f.x),mix(1./c,1./d,f.x),f.y);}
float loin(vec2 x,float L){vec2 u=cadre(x,nr),e=min(u,1.-u);return min(e.x,e.y)>.003?loin_(Y,u,L,1.05):loin_(Z,cadre(x,pr),L,1.05);}
vec3 dv;vec2 sa;
// direction p vue d'une hauteur l : azimut et hauteur dans la photo
vec2 vers(vec3 p,float l){return vec2(atan(dot(p.xy,vec2(sa.y,-sa.x)),dot(p.xy,sa)),asin(clamp(p.z,-1.,1.)))/D_+vec2(0.,l);}
vec3 decor(vec2 x,bool k){float L=k?lay.y:lay.x;vec2 u=cadre(x,pr);vec3 c=texture(P,vec3(clamp(u,.002,.998),L)).rgb;vec2 v=cadre(x,nr),e=min(v,1.-v);float w=smoothstep(0.,.05,min(e.x,e.y));if(w>0.)c=mix(c,texture(N,vec3(clamp(v,0.,1.),L)).rgb,w);
 if(qm.x>0.){vec2 h=clamp(u,.002,.998);c=max(c-.50196+mix(texture(Q,vec3(h,L*qm.y+qi.x)).rgb,texture(Q,vec3(h,L*qm.y+qi.y)).rgb,qi.z),0.);}
 // l'ombre du produit tourne avec lui
 if(rm>0.){vec2 h=(vec2(x.x*cos((k?el.y:el.x)*D_),-x.y)*A0.y-(k?O0.zw:O0.xy))/A0.zw;if(all(greaterThan(h,vec2(0.)))&&all(lessThan(h,vec2(1.))))c*=mix(texture(R,vec3(h,L*A0.x+Y0.x)).r,texture(R,vec3(h,L*A0.x+Y0.y)).r,Y0.z)*1.5;}return c;}
// le point du décor vu dans la direction dv, retrouvé dans la photo prise à la hauteur l
void photo(vec2 X,float l,float L,float k,out vec2 x,out float v,out float m){vec3 w=o-haut(l*D_);float b=dot(w,dv),c=dot(w,w),h=length(w-b*dv)/D_,q=loin(X,L),f=1e3;x=X;for(int i=0;i<4;i++){m=-b+sqrt(max(b*b-c+q*q,0.));x=vers((w+dv*m)/q,l);float n=loin(x,L);f=abs(1./n-1./q)*h;if(f<.012)break;q=n;}
 f/=1.+8.*smoothstep(1.8*r,3.*r,m);v=(1.-smoothstep(.03,.10,f))*(ras?mix(1.,.01,smoothstep(0.,.15,k)):1.)+.004*exp(-6.*f)+1e-7;}
vec4 mouv(highp sampler2DArray M,vec2 p,vec2 s,float k,vec2 F){return(texture(M,vec3(p/s,k))*255.-128.)/127.*F.xxyy;}
// un objet solide : même chose, dans le repère du produit tourné de t
void solide(highp sampler2DArray S,highp sampler2DArray M,vec4 A,vec2 O,vec2 ax,float k,float l,float t,vec2 X,out vec4 c,out float v,out float m){float cl=cos(l*D_),ct=cos(t),st=sin(t);mat2 R=mat2(ct,-st,st,ct);vec3 g=vec3(ax+R*(o.xy-ax),o.z),d=vec3(R*dv.xy,dv.z),w=g-haut(l*D_);float b=dot(w,d),cc=dot(w,w),h=length(w-b*d)/D_,f=1e3;vec2 u=(vec2(X.x*cl,-X.y)*A.y-O)/A.zw;float q=loin_(M,clamp(u,0.,1.),k,1.015);
 for(int i=0;i<4;i++){m=-b+sqrt(max(b*b-cc+q*q,0.));vec2 x=vers((w+d*m)/q,l);u=(vec2(x.x*cl,-x.y)*A.y-O)/A.zw;float n=loin_(M,clamp(u,0.,1.),k,1.015);f=abs(1./n-1./q)*h;if(f<.004)break;q=n;}
 v=(1.-smoothstep(.015,.06,f))*(ras?.03:1.)+.0005;c=texture(S,vec3(u,k));c.rgb*=c.a;}
float pm;   // distance du produit
vec4 produitS(highp sampler2DArray S,highp sampler2DArray M,vec4 A,vec4 O,vec2 ax,vec4 Y,vec2 X){vec2 s=A.zw,c=vec2(X.x*cos(el.z*D_),-X.y)*A.y-mix(O.xy,O.zw,lay.z);if(any(lessThan(c,vec2(-6.)))||any(greaterThan(c,s+6.)))return vec4(0.);
 vec4 t[4];float h[4],m[4],g=1e9,fy=smoothstep(.15,.85,Y.z),fh=smoothstep(.15,.85,lay.z);for(int i=0;i<4;i++){float a=float(i&1),b=float(i>>1),w=(a>.5?fy:1.-fy)*(b>.5?fh:1.-fh);h[i]=0.;m[i]=1e9;t[i]=vec4(0.);if(w>.004){float v;solide(S,M,A,b>.5?O.zw:O.xy,ax,(b>.5?lay.y:lay.x)*A.x+(a>.5?Y.y:Y.x),b>.5?el.y:el.x,(Y.z-a)*Y.w,X,t[i],v,m[i]);h[i]=w*v;if(v>.3&&t[i].a>.5)g=min(g,m[i]);}}
 vec4 R=vec4(0.);float q=0.;for(int i=0;i<4;i++){float w=h[i]*mix(.06,1.,t[i].a)*(t[i].a>.5?mix(1.,.02,smoothstep(.008,.025,m[i]/g-1.)):1.);R+=t[i]*w;q+=w;}pm=min(pm,g);return R/max(q,1e-6);}
// le produit : quatre angles voisins, chacun avancé le long de son mouvement
vec4 produit(highp sampler2DArray S,highp sampler2DArray M,vec4 A,vec4 O,vec2 F,vec4 Y,vec2 X){if(A.x<.5)return vec4(0.);if(Y.w>0.)return produitS(S,M,A,O,F,Y,X);vec2 s=A.zw,x=vec2(X.x*cos(el.z*D_),-X.y)*A.y,c=x-mix(O.xy,O.zw,lay.z);if(any(lessThan(c,vec2(-6.)))||any(greaterThan(c,s+6.)))return vec4(0.);
 float j=lay.x*A.x,k=lay.y*A.x,f=Y.z,w=lay.z;vec2 p=x;vec4 m=mouv(M,p-O.xy,s,j+Y.x,F);p=x-f*m.xy-w*m.zw;m=mouv(M,p-O.xy,s,j+Y.x,F);p=x-f*m.xy-w*m.zw;m=mouv(M,p-O.xy,s,j+Y.x,F);
 vec4 R=vec4(0.);float h,F1=smoothstep(.15,.85,f),W1=smoothstep(.15,.85,w);vec4 t;vec2 y=m.xy;
 h=(1.-F1)*(1.-W1);if(h>.002){t=texture(S,vec3((x-f*y-w*m.zw-O.xy)/s,j+Y.x));R+=vec4(t.rgb*t.a,t.a)*h;}
 h=F1*(1.-W1);if(h>.002){t=texture(S,vec3((x+(1.-f)*y-w*m.zw-O.xy)/s,j+Y.y));R+=vec4(t.rgb*t.a,t.a)*h;}
 if(w>.002){vec2 q=x+(1.-w)*m.zw-O.zw;if(f>.002)y=mouv(M,q-f*y,s,k+Y.x,F).xy;h=(1.-F1)*W1;if(h>.002){t=texture(S,vec3((q-f*y)/s,k+Y.x));R+=vec4(t.rgb*t.a,t.a)*h;}
  h=F1*W1;if(h>.002){t=texture(S,vec3((q+(1.-f)*y)/s,k+Y.y));R+=vec4(t.rgb*t.a,t.a)*h;}}
 return R;}
void main(){dv=normalize(vD);sa=vec2(sin(az),cos(az));o=haut(el.z*D_);vec2 X=clamp(vers(dv,el.z),pr.xy+.1,pr.zw-.1);pm=1e9;
 vec4 a=produit(S0,M0,A0,O0,F0,Y0,X),b=produit(S1,M1,A1,O1,F1,Y1,X);vec3 c=vec3(0.);bool cache=qm.z>0.&&a.a>0.;float dd=1e9;
 if(max(a.a,b.a)<.996||cache){float z=clamp(smoothstep(.32,.68,lay.z),.015,.985);if(lay.z<.002||lay.z>.998){bool k=lay.z>.5;c=decor(X,k);if(cache)dd=loin(X,k?lay.y:lay.x);}
  else{// une seule photo suffit presque partout ; la deuxième sert à mi-chemin, et là où la première ne voit rien
   vec2 x,y;float v=1e-7,w=1e-7,m=1e9,n=1e9;bool s=z>.5;if(s)photo(X,el.y,lay.y,1.-lay.z,y,w,n);else photo(X,el.x,lay.x,lay.z,x,v,m);
   if(abs(z-.5)<.48||max(v,w)<.97){if(s)photo(X,el.x,lay.x,lay.z,x,v,m);else photo(X,el.y,lay.y,1.-lay.z,y,w,n);
    float p=v*(1.-z),q=w*z,t=(m-n)/min(m,n);p*=mix(1.,.03,smoothstep(.04,.12,t)*smoothstep(0.,.4,w));q*=mix(1.,.03,smoothstep(.04,.12,-t)*smoothstep(0.,.4,v));c=(decor(x,false)*p+decor(y,true)*q)/(p+q);dd=(m*p+n*q)/(p+q);}
   else{c=s?decor(y,true):decor(x,false);dd=s?n:m;}}}
 if(cache)a*=smoothstep(.95,.965,dd/pm);   // ce qui est devant le produit le cache
 c=c*(1.-a.a)+a.rgb;c=c*(1.-b.a)+b.rgb;gl_FragColor=vec4(c,1.);}`}));m.frustumCulled=false;return m};
const cran=nouveauCran(),CU=cran.material.uniforms,SC=new T.Scene();cran.material.transparent=false;SC.add(cran);
// le tour est calculé à la finesse de ses images, pas à celle de l'écran, puis agrandi proprement : c'est ce qui tient soixante images par seconde
const CT=new T.WebGLRenderTarget(4,4,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false});let QG=1.3;const tailleG=()=>{const k=Math.min(dpr,QG);CT.setSize(Math.round(W*k),Math.round(H*k))};
const ecran=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:CT.texture},op:CU.op,tps:U.tps},transparent:true,depthTest:false,depthWrite:false,toneMapped:false,glslVersion:T.GLSL3,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:FRAG+`uniform sampler2D t;uniform float op,tps;varying vec2 u;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 z=vec2(textureSize(t,0)),p=u*z,c=floor(p-.5)+.5,f=p-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),g=b+d,h=(c+d/g)/z,i=(c-1.)/z,j=(c+2.)/z;
 vec4 s=vec4(texture2D(t,vec2(h.x,h.y)).rgb,1.)*g.x*g.y+vec4(texture2D(t,vec2(h.x,i.y)).rgb,1.)*g.x*a.y+vec4(texture2D(t,vec2(i.x,h.y)).rgb,1.)*a.x*g.y+vec4(texture2D(t,vec2(j.x,h.y)).rgb,1.)*e.x*g.y+vec4(texture2D(t,vec2(h.x,j.y)).rgb,1.)*g.x*e.y;
 gl_FragColor=vec4(max(s.rgb/s.w,0.)+(hs(gl_FragCoord.xy+fract(tps)*61.)-.5)*.014,op);}`}));ecran.frustumCulled=false;ecran.renderOrder=-95;ecran.visible=false;S.add(ecran);
let GA=null;const jeteG=G=>{if(!G)return;G.mort=true;if(GA===G)GA=null;for(const t of[G.P,G.N,G.Z,G.Y,G.Q,G.R,...G.c.flatMap(q=>[q.S,q.M])])if(t)monter(()=>{for(const k in CU)if(CU[k].value===t)CU[k].value=PV;t.dispose()},{lent:1})};
// le tour d'un produit se charge depuis la hauteur de face, vers le haut et vers le bas ; on n'en garde qu'un
function tour(k){const g=GRI[k];if(GA?.k===k)return GA;if(GA)jeteG(GA);if(!g)return null;const n=g.l.length,G=GA={k,g,n,a:g.m,b:g.m-1,ok:[],c:g.c.map(()=>({})),e:{lent:false,tour:true,mort:()=>G.mort},mort:false};
 const ordre=[...g.l.keys()].sort((a,b)=>Math.abs(a-g.m)-Math.abs(b-g.m)||b-a);
 G.pr=(async()=>{await monter(()=>{G.P=pileT(g.P[0],g.P[1],n)},G.e);await monter(()=>{G.N=pileT(g.N[0],g.N[1],n);for(const x of'ZY'){const t=G[x]=new T.DataArrayTexture(null,g[x][0],g[x][1],n);t.format=T.RedFormat;t.type=T.HalfFloatType;taillee(t,0,T.NearestFilter)}},G.e);
  for(const[i,q]of g.c.entries())await monter(()=>{G.c[i].S=pileT(q.w,q.h,q.n*n);if(q.x){const t=G.c[i].M=new T.DataArrayTexture(null,q.f[0],q.f[1],q.n*n);t.format=T.RedFormat;t.type=T.HalfFloatType;taillee(t,0,T.NearestFilter)}else G.c[i].M=pileT(q.f[0],q.f[1],q.n*n)},G.e);if(g.om)await monter(()=>{G.R=new T.DataArrayTexture(null,g.om[0],g.om[1],g.c[0].n*n);G.R.format=T.RedFormat;taillee(G.R)},G.e);if(g.mur)await monter(()=>{G.Q=pileT(g.mur[0],g.mur[1],g.mur[2]*n)},G.e);
  let j=0;const suivant=async()=>{while(j<ordre.length&&!G.mort){const i=ordre[j++],d=await decode(`g/${k}-${i}.bin`,'g',{Z:g.Z,Y:g.Y,c:g.c,mur:g.mur,om:g.om},G.e);if(G.mort)return;const im=(t,m,y,w,h)=>monter(()=>{if(!G.mort)morceau(t,y,m,w,h);m.close?.()},G.e);
    await Promise.all([im(G.P,d.P,i,g.P[0],g.P[1]),im(G.N,d.N,i,g.N[0],g.N[1]),...[['Z',d.z],['Y',d.y]].map(([x,o])=>monter(()=>{if(!G.mort)morceau(G[x],i,o,g[x][0],g[x][1],1,gl.RED,gl.FLOAT)},G.e)),...d.c.flatMap((q,c)=>{const u=g.c[c];return[monter(()=>{if(!G.mort)morceau(G.c[c].M,i*u.n,q.m,u.f[0],u.f[1],u.n,...(u.x?[gl.RED,gl.FLOAT]:[]))},G.e),...q.l.map((m,x)=>im(G.c[c].S,m,i*u.n+x,u.w,u.h))]}),g.om&&monter(()=>{if(!G.mort)morceau(G.R,i*g.c[0].n,d.r,g.om[0],g.om[1],g.c[0].n,gl.RED)},G.e),...d.mur.map((m,x)=>im(G.Q,m,i*g.mur[2]+x,g.mur[0],g.mur[1]))]);
    G.ok[i]=1;if(G.ok[g.m]){let a=g.m,b=g.m;while(G.ok[a-1])a--;while(G.ok[b+1])b++;G.a=a;G.b=b}}};await Promise.all([suivant(),suivant()])})();G.pr.catch(e=>{if(!G.mort){console.error(e);jeteG(G)}});return G}
// règle l'image : hauteur ph, angle x du produit
function regleTour(G,ph,x,op){const g=G.g,l=g.l;ecran.visible=op>0;if(op<=0)return;let i=G.a;while(i<G.b-1&&ph>l[i+1])i++;const j=Math.min(G.b,i+1),w=j>i?clamp((ph-l[i])/(l[j]-l[i]),0,1):0,V=(k,v)=>{CU[k].value=v};
 V('P',G.P);V('N',G.N);V('Z',G.Z);V('Y',G.Y);V('Q',G.Q||PV);V('R',G.R||PV);V('rm',G.R?1:0);V('r',g.r);V('az',g.az*D);V('op',op);CU.pr.value.set(-g.P[2],g.P[3],g.P[2],g.P[4]);CU.nr.value.set(...g.N.slice(2));CU.el.value.set(l[i],l[j],mix(l[i],l[j],w));CU.lay.value.set(i,j,w);CU.cen.value.set(...g.p);
 for(const c of[0,1]){const q=g.c[c],A=CU['A'+c].value;if(!q){A.set(0,0,0,0);continue}A.set(q.n,q.g,q.w,q.h);V('S'+c,G.c[c].S);V('M'+c,G.c[c].M);CU['O'+c].value.set(...q.o[i],...q.o[j]);CU['F'+c].value.set(...(q.x||q.e));let t=(x-q.a)/q.p,a=Math.floor(t),f=t-a,b;if(q.a){t=clamp(t,0,q.n-1);a=Math.min(q.n-2,Math.floor(t));f=t-a;b=a+1}else{a=(a%q.n+q.n)%q.n;b=(a+1)%q.n}CU['Y'+c].value.set(a,b,f,q.x?q.p*D:0)}
 if(g.mur){const n=g.mur[2],t=((x/g.mur[3])%n+n)%n,a=Math.floor(t)%n;CU.qm.value.set(1,n,g.dev);CU.qi.value.set(a,(a+1)%n,t-Math.floor(t))}else CU.qm.value.set(0,0,g.dev)}
const cible=()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false}),CA=cible(),CB=cible(),CC=cible(),CD=cible();
const MU={a:{value:CA.texture},b:{value:CB.texture},c:{value:CC.texture},d:{value:CD.texture},tA:U.tA,fA:U.fA,tJ:U.tJ,fJ:U.fJ,eJ:U.eJ,iP:U.iP,iV:U.iV,nc:{value:V3(0,0,0)},k:{value:0},tps:U.tps};
const melange=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:MU,depthTest:false,depthWrite:false,toneMapped:false,glslVersion:T.GLSL3,vertexShader:'uniform mat4 iP,iV;varying vec2 u;varying vec3 vD;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);vec4 e=iP*vec4(position.xy,1.,1.);vD=mat3(iV)*(e.xyz/e.w);}',
 fragmentShader:FRAG+PANO+`uniform sampler2D a,b,c,d,tA;uniform vec4 fA;uniform vec3 nc;varying vec3 vD;uniform float k,tps;varying vec2 u;
// une photo déformée, lue avec ses voisins : seuls comptent ceux qu'elle montre vraiment
// a : distance ; négatif au ras d'un objet ; très négatif là où la photo ne voyait rien
void lit(sampler2D s,out vec3 c,out float w,out float l){ivec2 z=textureSize(s,0);vec2 p=u*vec2(z)-.5,f=fract(p);ivec2 i=ivec2(floor(p));c=vec3(0.);w=0.;l=0.;float m=0.;for(int k=0;k<4;k++){ivec2 o=ivec2(k&1,k>>1);vec4 t=texelFetch(s,clamp(i+o,ivec2(0),z-1),0);float b=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y),q=b*(t.a>0.?1.:t.a==0.?0.:t.a>-100.?.25:.0015);c+=t.rgb*q;w+=q;if(t.a>0.){l+=t.a*q;m+=q;}}c/=max(w,1e-7);l=m>0.?l/m:0.;}
void main(){vec3 A,B;float p,q,x,y;lit(a,A,p,x);lit(b,B,q,y);float vu_=max(p,q);p*=1.-k;q*=k;
 if(x>0.&&y>0.){float e=(x-y)/max(min(x,y),.05);p*=mix(1.,.06,smoothstep(.04,.12,e));q*=mix(1.,.06,smoothstep(.04,.12,-e));}
 else if(vu_<.3){vec4 g=vec4(0.),h=vec4(0.);if(nc.x>0.)g=texelFetch(c,min(ivec2(u*vec2(textureSize(c,0))),textureSize(c,0)-1),0);if(nc.y>0.)h=texelFetch(d,min(ivec2(u*vec2(textureSize(d,0))),textureSize(d,0)-1),0);float m=(g.a>0.?1.:0.),n=(h.a>0.?1.:0.);if(m*n>0.){m=g.a<h.a*1.04?1.:.1;n=h.a<g.a*1.04?1.:.1;}if(m+n>0.){A=B=(g.rgb*m+h.rgb*n)/(m+n);p=1.;}else if(vu_<=0.){A=texture2D(tA,clamp(puv(normalize(vD),fA),.002,.998)).rgb;p=1.;}}
 gl_FragColor=vec4(jour((A*p+B*q)/max(p+q,1e-7),normalize(vD)),vu_>.6&&max(x,y)>0.?max(x*step(.02,p),y*step(.02,q)):0.);}`}));melange.frustumCulled=false;const SM=new T.Scene();SM.add(melange);
// le mélange passe par une dernière image : les bords y sont adoucis le long de leur direction, plus de marches d'escalier en marchant
const CM=cible(),CN=cible(),plan_=(t,frag)=>{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:t.texture},tps:U.tps},depthTest:false,depthWrite:false,toneMapped:false,glslVersion:T.GLSL3,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:FRAG+'uniform sampler2D t;uniform float tps;varying vec2 u;'+frag}));m.frustumCulled=false;return m};
const SN=new T.Scene();SN.add(plan_(CM,`float Y(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec4 T(ivec2 o){return texelFetch(t,clamp(ivec2(gl_FragCoord.xy)+o,ivec2(0),textureSize(t,0)-1),0);}
void main(){vec2 k=1./vec2(textureSize(t,0));vec4 c4=T(ivec2(0));vec3 c=c4.rgb;float m=Y(c),lo=m,hi=m,pr=c4.a,lt=c4.a,s=0.;vec3 n[8];float l[8];
 for(int i=0;i<8;i++){int q=i<4?i:i+1;ivec2 o=ivec2(q%3-1,q/3-1);vec4 z=T(o);n[i]=z.rgb;l[i]=Y(n[i]);lo=min(lo,l[i]);hi=max(hi,l[i]);pr=min(pr,z.a);lt=max(lt,z.a);}
 if(pr>lt*.975||hi-lo<max(.018,hi*.07)){gl_FragColor=vec4(c,1.);return;}   // pas de bord d'objet ici : l'image reste nette
 // une miette isolée, restée d'un bord : elle prend la couleur de ses voisines
 if(c4.a<=0.){float ec=.045+.12*m,w=0.;for(int i=0;i<8;i++)if(abs(l[i]-m)<ec)s+=1.;if(s<3.5){vec3 x=vec3(0.);for(int i=0;i<8;i++)if(abs(l[i]-m)>=ec){x+=n[i];w+=1.;}c=x/max(w,1.);m=Y(c);}}
 {float a=l[5],b=l[7],d=l[0],e=l[2];vec2 g=vec2((d+e)-(a+b),(a+d)-(b+e));float r=max((a+b+d+e)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*k;vec2 v=gl_FragCoord.xy*k;
  vec3 x=.5*(texture(t,v-g/6.).rgb+texture(t,v+g/6.).rgb),y=x*.5+.25*(texture(t,v-g*.5).rgb+texture(t,v+g*.5).rgb);float z=Y(y);if(s<.5||s>3.)c=z<lo||z>hi?x:y;}
 gl_FragColor=vec4(c,1.);}`));
const lisse=plan_(CN,`float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){gl_FragColor=vec4(texture(t,u).rgb+(hs(gl_FragCoord.xy+fract(tps)*61.)-.5)*.014,1.);}`);lisse.renderOrder=-90;lisse.visible=false;S.add(lisse);
function peindre(e,c){bandes(e);GU.ech.value=c.height/(2*Math.tan(cam.fov*D/2));GU.t.value=e.t;GU.d.value=e.d||VIDE;GU.nd.value=e.d?1:0;GU.z.value=e.z;GU.r.value=e.r;GU.f.value=e.f;GU.e.value=e.p;R.setRenderTarget(c);R.setClearColor(0,0);R.clear();R.render(SG,cam)}
// ---------- kiban : lumière mesurée sur place, modèles 3D
const pm=new T.PMREMGenerator(R),env={};
async function lumiere(n){if(!env[n])env[n]=json(`d/sonde-${n}.json`).then(j=>{const a=new Uint16Array(octets(j.d).buffer),t=new T.DataTexture(a,j.w,j.h,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;return pm.fromEquirectangular(t).texture});return env[n]}
const mxA=Math.min(8,R.capabilities.getMaxAnisotropy());
// deux lumières et leurs ombres. Au repos : celles qui redonnent la photo, kiban par kiban ; en main : le jour vient de gauche et de derrière
const soleil=n=>{const l=new T.DirectionalLight(0xffffff,1);l.castShadow=n>1024||!LEGER;l.shadow.mapSize.set(n,n);l.shadow.radius=4;l.shadow.bias=-.0004;S.add(l,l.target);return l},sol=soleil(2048),sol2=soleil(1024);
const MAIN=[[270,45,0,45],[1.2,1.4,1.6]],vers3=(a,e)=>V3(Math.sin(a*D)*Math.cos(e*D),Math.cos(a*D)*Math.cos(e*D),Math.sin(e*D)),dl1=V3(0,0,0);
const cle=(k,c,r,e)=>{const[A,P]=PRODUITS[k].lum,[B,Q]=MAIN;S.environmentIntensity=mix(P[0],Q[0],e);
 [sol,sol2].forEach((l,i)=>{dl1.copy(vers3(A[i*2],A[i*2+1])).lerp(vers3(B[i*2],B[i*2+1]),e).normalize();l.target.position.copy(c);l.position.copy(c).addScaledVector(dl1,r*5);l.intensity=mix(P[i+1],Q[i+1],e);const q=l.shadow.camera;q.left=q.bottom=-r*1.4;q.right=q.top=r*1.4;q.near=r;q.far=r*9;q.updateProjectionMatrix();l.shadow.normalBias=r*.004})};
const GL=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const glb=async f=>(await GL.parseAsync(await(await lire(`m/${f}${LEGER?'-m':''}.glb`)).arrayBuffer(),'')).scene;
function habille(root,k,kG){
 root.updateMatrixWorld(true);root.traverse(q=>{if(!q.isMesh)return;q.castShadow=q.receiveShadow=true;const m=q.material,n=m.name;
  for(const t of[m.map,m.normalMap,m.roughnessMap])if(t)t.anisotropy=mxA;
  m.side=/^Washi/.test(n)?T.FrontSide:m.side;m.shadowSide=T.DoubleSide;if(m.isMeshPhysicalMaterial&&m.anisotropy)m.anisotropy=0;
   if(/Washi interieur/.test(n))q.castShadow=false;
   // le washi laisse passer la lumière : ce qui frappe une face éclaire l'autre
   const tr=/^Washi/.test(n)?(PRODUITS[k].washi||0):0,ao=!!q.geometry.attributes.color;
   m.customProgramCacheKey=()=>'kiban'+(tr?1:0)+(ao?1:0);m.onBeforeCompile=p=>{p.uniforms.kT={value:tr};p.uniforms.kG=kG;let f='uniform vec3 kG;\n'+p.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=kG;\n#include <opaque_fragment>');
    if(ao)f=f.replace('#include <aomap_fragment>','float kao=smoothstep(.1,.85,vColor.r);reflectedLight.indirectSpecular*=kao;reflectedLight.directSpecular*=kao;');
    if(tr)f='uniform float kT;\n'+f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 {vec3 kB=BRDF_Lambert(material.diffuseColor)*kT;
 #if NUM_DIR_LIGHTS>0
 for(int i=0;i<NUM_DIR_LIGHTS;i++)reflectedLight.directDiffuse+=directionalLights[i].color*max(0.,-dot(geometryNormal,directionalLights[i].direction))*kB;
 #endif
 #ifdef USE_ENVMAP
 reflectedLight.indirectDiffuse+=getIBLIrradiance(-geometryNormal)*kB;
 #endif
 }`);p.fragmentShader=f}});return root}
const Y2Z=new T.Matrix4().makeRotationX(Math.PI/2),modeles=new Map();
function modele(k){let e=modeles.get(k);if(e){modeles.delete(k);modeles.set(k,e);return e}
 e=(async()=>{const g=new T.Group(),kG={value:V3(1,1,1)};g.add(habille(await glb(k),k,kG));const bx=new T.Box3().setFromObject(g),c=bx.getCenter(V3(0,0,0)),s=bx.getSize(V3(0,0,0));g.children[0].position.sub(c);
  const w=new T.Matrix4().set(...PROD[k].m.flat()).multiply(Y2Z).multiply(new T.Matrix4().makeTranslation(c)),p=V3(0,0,0),q=new T.Quaternion();w.decompose(p,q,V3(1,1,1));const tx=new Set;g.traverse(o=>{if(o.isMesh)for(const v of Object.values(o.material))if(v?.isTexture)tx.add(v)});for(const t of tx)await monter(()=>R.initTexture(t));await R.compileAsync(g,cam,S).catch(()=>{});return{k,g,kG,s,r:s.length()/2,p,q}})();e.catch(()=>modeles.delete(k));modeles.set(k,e);return e}
const jette=async garde=>{const l=[...modeles.keys()].filter(k=>!garde.includes(k));while(modeles.size>(LEGER?2:3)&&l.length){const k=l.shift(),e=await modeles.get(k);modeles.delete(k);e.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of[o.material].flat()){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}}})}};
// ---------- état
const E={lieu:'A',az:4,pi:-4,vaz:0,vpi:0,zoom:1,zc:1,ang:0,va:0,emb:0,embA:0,g:0,gc:0,gd:.7,p:0,off:0,offC:0,feux:{encens:1,'encens-bronze':1},tenu:null,yaw:0,pitch:0,vy:0,vp:0,gK:0,occupe:false,sac:[],sacA:0,arrive:0,debut:.001,vers:null,vo:0,voC:0,fb:0,angT:0,ph:0,phT:0,vph:0,phR:null,dph:0,mG:0,film:null,cK:0,cPi:0,cFov:40,large:null,recadre:null};
const deP=n=>PRODUITS[n]?.lieu||n,gros=()=>PRODUITS[E.lieu]&&!E.tenu?E.lieu:null;
let W=1,H=1;
// une animation avance avec l'image, jamais à côté : c'est ce qui la rend régulière
const animes=new Set,anime=(d,f)=>new Promise(async ok=>{const a={t:0,d,f,ok};animes.add(a);if(self.__pas)while(animes.has(a)){self.__pas();await pause(0)}});
const avanceAnimes=dt=>{for(const a of[...animes]){const t=Math.min(1,a.t+dt/a.d*(E.vite||1));if(a.f(t)===false)continue;a.t=t;if(t>=1){animes.delete(a);a.ok()}}};
const regl=n=>LIEUX[n]?.port&&W<H*.75?{...LIEUX[n],...LIEUX[n].port}:LIEUX[n]||{az:VU[n].az,pi:VU[n].pi-(W<H?PRODUITS[n].bas:0),demi:PRODUITS[n].demi,fov:PRODUITS[n].fov};
function fov(n){const L=regl(n),v=VU[n];return Math.min(clamp(2*Math.atan(Math.tan(L.demi*D)/cam.aspect)/D,L.fov,Math.min(74,(L.port?84:0)||v.haut-v.bas-3)),2*Math.atan(Math.tan((v.w-1)*D)/cam.aspect)/D)}   // écran très large : on se rapproche plutôt que de dépasser le bord de la photo
const bornes=()=>{const v=E.large===E.lieu&&!E.recadre?VU[E.lieu+'_w']:VU[E.lieu],h=(E.fb||cam.fov)/2,w=Math.atan(Math.tan(h*D)*cam.aspect)/D;return{a:Math.max(0,v.w-w-1.5),b:Math.max(v.bas+h+.5,E.large===E.lieu?LIEUX[E.lieu].pi-19:-90),h:v.haut-h-.5}};
const borne=()=>{const b=bornes(),v=VU[E.lieu];E.az=v.az+clamp(arcs(v.az,E.az),-b.a,b.a);E.pi=b.b<b.h?clamp(E.pi,b.b,b.h):(b.b+b.h)/2};
// place du volet : en bas sur téléphone, à droite sur grand écran. L'image se décale pour que le produit reste visible.
const PH=()=>!(W>=900||H<=480&&W>H);let vuX=0,vuY=0;
function decale(dt){E.vo+=(E.voC-E.vo)*(calme?1:1-Math.exp(-dt*7));if(Math.abs(E.voC-E.vo)<.001)E.vo=E.voC;if(E.vo>0){const l=Math.min(460,W*.52)*(document.documentElement.dir==='rtl'?-1:1);vuX=PH()?0:l/2*E.vo;vuY=PH()?H*.262*E.vo:0;cam.setViewOffset(W,H,vuX,vuY,W,H)}else if(cam.view?.enabled)cam.clearViewOffset()}
let QM=LEGER?1.2:1.6;const tailleM=()=>{const k=Math.min(dpr,QM);for(const c of[CA,CB,CM,CN])c.setSize(Math.round(W*k),Math.round(H*k));for(const c of[CC,CD])c.setSize(Math.ceil(W*k/2),Math.ceil(H*k/2));tailleG()};
function taille(){W=innerWidth;H=innerHeight;R.setSize(W,H,false);cam.aspect=W/H;tailleM();if(!marche){cam.fov=fov(E.lieu)/E.zoom;const L=regl(E.lieu);if(gros()){E.az=L.az;E.pi=L.pi}}cam.updateProjectionMatrix();borne()}
const dirA=(a,p,o=V3(0,0,0))=>o.set(Math.sin(a*D)*Math.cos(p*D),Math.cos(a*D)*Math.cos(p*D),Math.sin(p*D));
const vise=(p,a,i)=>{cam.position.copy(p);cam.lookAt(dirA(a,i).add(p));cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert()};
// ---------- parcours
const pt=n=>[...VU[n].e,VU[n].az,LIEUX[n]?LIEUX[n].pi:VU[n].pi],lonP=P=>{let l=0;for(let i=1;i<P.length;i++)l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]);return l};
const LIENS=Object.values(TOUR.ch).filter(c=>c.photos.every(n=>VU[n])).map(c=>({de:c.de,a:c.a,ph:c.photos,pts:c.pts.map((p,i,l)=>PRODUITS[c.a]||PRODUITS[c.de]?(i?pt(c.a):pt(c.de)):p),lon:lonP(c.pts),court:!!(PRODUITS[c.a]||PRODUITS[c.de])}));
function parcours(a,b){const d={[a]:0},pr={},q=[a],vu=new Set;while(q.length){q.sort((x,y)=>d[x]-d[y]);const n=q.shift();if(n===b)break;if(vu.has(n))continue;vu.add(n);for(const l of LIENS){const o=l.de===n?l.a:l.a===n?l.de:null;if(!o)continue;const c=d[n]+l.lon+.15;if(c<(d[o]??1e9)){d[o]=c;pr[o]=[n,l];q.push(o)}}}
 if(!pr[b])return null;const L=[];for(let n=b;n!==a;n=pr[n][0])L.unshift([pr[n][1],pr[n][0]]);
 const P=[],ph=[],rac=[];let s0=0;for(const[l,de]of L){const inv=l.de!==de,p=inv?[...l.pts].reverse():l.pts,f=inv?[...l.ph].reverse():l.ph;f.forEach((n,i)=>{if(ph.at(-1)?.n!==n)ph.push({n,s:s0+l.lon*i/(f.length-1)})});P.push(...(P.length?p.slice(1):p));s0+=l.lon;rac.push(s0)}rac.pop();
 // rééchantillonné tous les 4 cm, angles adoucis
 const N=Math.max(24,Math.round(s0/.04)),X=[];let j=0,acc=0,seg=0;const len=i=>Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1],P[i+1][2]-P[i][2]);seg=len(0);
 for(let i=0;i<=N;i++){const s=s0*i/N;while(j<P.length-2&&s>acc+seg){acc+=seg;j++;seg=len(j)}const t=clamp((s-acc)/Math.max(seg,1e-6),0,1),A=P[j],B=P[j+1];X.push([mix(A[0],B[0],t),mix(A[1],B[1],t),mix(A[2],B[2],t),A[3]+arcs(A[3],B[3])*t,mix(A[4],B[4],t)])}
 for(let i=1;i<=N;i++)X[i][3]=X[i-1][3]+arcs(X[i-1][3],X[i][3]);
 for(let k=0;k<2;k++){const Y=X.map(r=>[...r]);for(let i=1;i<N;i++)for(let c=0;c<5;c++){const w=Math.min(i,N-i,c>2?14:rac.some(r=>Math.abs(r-s0*i/N)<.3)?5:0);let m=0;for(let q=-w;q<=w;q++)m+=Y[i+q][c];X[i][c]=m/(2*w+1)}}
 return{ph,X,N,lon:s0}}
// avant de partir : le produit revient de face, et le regard revient dans la photo nette
async function neutre(){const p=PRODUITS[E.lieu];if(E.tenu)return;E.zc=1;
 if(!p){if(E.large){const v=VU[E.lieu],h=cam.fov/2,w=Math.atan(Math.tan(h*D)*cam.aspect)/D,a=Math.max(0,v.w-w),b=v.bas+h,c=v.haut-h;E.vaz=E.vpi=0;E.vers=null;const q=[v.az+clamp(arcs(v.az,E.az),-a,a),b<c?clamp(E.pi,b,c):(b+c)/2];if(Math.abs(q[0]-E.az)+Math.abs(q[1]-E.pi)>.3){E.recadre=q;await jusque(()=>Math.abs(q[0]-E.az)+Math.abs(q[1]-E.pi)<.4,60);E.recadre=null}}return}
 E.gc=0;E.va=E.vph=0;E.retour=Math.round(E.ang/p.tour)*p.tour;if(GRI[E.lieu])E.phR=face(E.lieu);
 await jusque(()=>Math.abs(E.ang-E.retour)<.12&&E.g<.01&&Math.abs(E.off-E.offC)<.01&&Math.abs(E.zoom-1)<.012&&(E.phR==null||E.ph===E.phR&&!E.mG),110);E.ang=E.angT=0;E.g=0;E.retour=E.phR=null}
// si l'attente se voit, une ligne fine le dit
async function patience(p){const t=setTimeout(()=>$('attente').classList.add('on'),140);try{return await p}finally{clearTimeout(t);$('attente').classList.remove('on')}}
let ensuite=null,souhait=null;const connus=new Set;
const plusTard=f=>{if(!E.occupe&&!marche&&!route)return false;souhait=f;E.vite=3;if(marche)marche.vite=2.8;return true};
async function aller(n){
 if(route){if(n!==route||ensuite){ensuite=n;if(marche)marche.vite=2.8;barre(n)}return}
 if(marche||E.occupe||n===E.lieu&&!E.tenu)return;V.quitte();E.vers=null;route=n;ensuite=null;barre(n);if(PRODUITS[n])vue(deP(n)).catch(()=>{});
 // la destination est prise tout de suite : un autre clic pendant qu'on repose un produit la remplace, il ne part pas à côté
 try{if(E.film)await emballe(E.lieu,0);if(E.tenu)await reposer();else if(repos)await repos}catch(e){console.error(e)}
 if(ensuite){n=ensuite;ensuite=null;route=n;barre(n)}
 if(n===E.lieu){route=null;distribue();ui(E.lieu);return}E.occupe=true;E.arrive=1;ui(null);barre(n);const trajet=[E.lieu,n].sort().join('>'),connu=connus.has(trajet);connus.add(trajet);
 try{const r=parcours(E.lieu,n),L=regl(n);if(!r)throw Error('pas de chemin');if(!calme)for(const x of r.ph.slice(0,3))vue(x.n).catch(()=>{});
  if(calme){await neutre();$('noir').style.opacity=1;await Promise.all([pause(260),vueL(n)]);pose(n,await vueL(n));$('noir').style.opacity=0}
  else{devant(r.ph.map(x=>`v/${x.n}.jpg`));const n0=Math.min(2,r.ph.length),v=[],P=r.ph.slice(0,3).map((x,i)=>vueL(x.n).then(y=>v[i]=y));P[2]?.catch(()=>{});await Promise.all([neutre(),patience(Promise.all(P.slice(0,n0)).then(()=>P[2]&&Promise.race([P[2],pause(300)])))]);const m={r,n,v,t:0,d:clamp(r.lon/2.05+1.15,1.45,6.4)*((connu||n==='A')&&r.lon>1.5?.55:1),ez:r.lon<1.6?souple:doux,az0:E.az,pi0:E.pi,L,f0:cam.fov,f1:fov(n),pas:0};
   {let k=n0;const suite_=async()=>{while(k<r.ph.length){const i=k++;while(i>(m.i||0)+5&&i<r.ph.length-1)await pause(20);m.v[i]=await vueL(r.ph[i].n)}};Promise.all([suite_(),suite_(),suite_()]).catch(e=>m.err=e)}
   if(ensuite)m.vite=2.8;for(const u of US)u.q.value.w=0;await new Promise(ok=>{m.fin=ok;marche=m})}
 }catch(e){console.error(e)}
 document.body.style.cursor='';E.occupe=false;route=null;distribue();const x=ensuite;ensuite=null;if(x&&x!==E.lieu)return aller(x);ui(E.lieu)}
function avanceMarche(dt){const m=marche,r=m.r;{let q=m.i||0;while(q<r.ph.length-1&&m.v[q+1])q++;const libre=q===r.ph.length-1?1:clamp((r.ph[q].s-m.ez(m.t)*r.lon)/.6,.05,1);m.fr=(m.fr??1)+(libre-(m.fr??1))*(1-Math.exp(-dt*(libre<(m.fr??1)?12:3)))}
 let t=Math.min(1,m.t+dt/m.d*(m.vite||1)*m.fr),s=m.ez(t)*r.lon,i=0;while(i<r.ph.length-2&&s>r.ph[i+1].s)i++;
 if(!m.v[i+1]){if(m.err){if(!m.secours){m.secours=1;$('noir').style.opacity=1;vueL(m.n).then(v=>pose(m.n,v)).catch(()=>location.reload()).finally(()=>$('noir').style.opacity=0)}}t=m.t;s=m.ez(t)*r.lon;i=0;while(i<r.ph.length-2&&s>r.ph[i+1].s)i++}m.t=t;
 const e=s/r.lon,x=e*r.N,j=Math.min(r.N-1,Math.floor(x)),f=x-j,A=r.X[j],B=r.X[j+1],q=c=>mix(A[c],B[c],f),u0=1-ss(0,Math.min(.55,.25+.6/r.lon),e),u1=ss(1-Math.min(.55,.25+.6/r.lon),1,e);
 cam.fov=mix(m.f0,m.f1,m.ez(t));cam.updateProjectionMatrix();
 const loin=ss(.8,2.5,r.lon),ph=s*4.3,bob=Math.sin(ph*2)*.005*loin*Math.sin(Math.PI*t);let az=q(3)+arcs(r.X[0][3],m.az0)*u0+arcs(r.X[r.N][3],m.L.az)*u1,pi=q(4)+(m.pi0-r.X[0][4])*u0+(m.L.pi-r.X[r.N][4])*u1;
 vise(V3(q(0),q(1),q(2)+bob),az,pi);
 const a=r.ph[i],b=r.ph[i+1];if(i!==m.i)for(let q=0;q<i-1;q++)if(m.v[q]&&/^(J|[A-Z]{2}\d+)$/.test(r.ph[q].n)){const o=r.ph[q].n,x=vues.get(o)?.x||m.v[q];m.v[q]=null;oublie(o,x);vues.delete(o)}m.i=i;m.k=ss(.06,.94,clamp((s-a.s)/(b.s-a.s),0,1));for(const n in noms)noms[n].o=Math.max((a.n===n?1-m.k:0)+(b.n===n?m.k:0),m.n===n?ss(.25,.6,e):0,r.ph[0].n===n?1-ss(.4,.75,e):0);
 if(m.t>=1)pose(m.n,m.v.at(-1))}
function pose(n,v){U.bord.value.set(...(n==='lampe'?[.03,.055]:[.012,.012]));U.tB.value=U.tL.value=VIDE;U.mL.value=0;const L=regl(n);E.lieu=n;E.az=L.az;E.pi=L.pi;E.ang=E.angT=E.va=E.vph=E.g=E.gc=E.p=E.cK=0;E.off=E.offC=n==='lampe'&&E.eteinte?1:0;if(n==='lampe')v=vues.get(n)?.x||v;E.phR=E.retour=E.film=E.large=E.recadre=null;E.mG=0;E.ph=E.phT=face(n);ecran.visible=false;if(GA&&GA.k.replace('lampe-off','lampe')!==n)jeteG(GA);E.zoom=E.zc=1;for(const k in noms)noms[k].o=k===n?1:0;U.tA.value=v.t;U.fA.value.copy(v.f);U.mB.value=0;for(let i=0;i<NP;i++)U['a'+i].value=0;for(const u of US)u.q.value.w=0;if(v.d)calque(0,v.d,v.r,1);const f=marche?.fin;marche=null;cam.fov=fov(n);cam.updateProjectionMatrix();if(!PRODUITS[n])borne();vise(VU[n].p,E.az,E.pi);menage([n,deP(n)]);if(n==='O')lumiere('O').then(x=>{S.environment=x}).catch(()=>{});if(n==='C'&&E.sac.length)montreSac();f?.();jourDe(n);prechauffe(n)}
// ---------- images du produit qui tourne
const suites=new Map();
function suite(k,lent){if(!SQ[k])return null;let e=suites.get(k);if(e){suites.delete(k);suites.set(k,e);if(!lent)presse(e);return e}
 e={k,...SQ[k],pret:false,lent:!!lent,r:rectUV(SQ[k].vue,SQ[k].rect)};suites.set(k,e);
 e.pr=(async()=>{const d=await decode(`s/${k}.bin`,'s',0,e),{width:w,height:h}=d.l[0];e.n=d.l.length;e.mo=w*h*e.n*4e-6;allege();
  await Promise.all([monter(()=>e.t=pileT(w,h,e.n),e),...d.l.map((m,i)=>monter(()=>{morceau(e.t,i,m,w,h);m.close?.()},e)),d.m&&monter(()=>{const q=d.m;e.m=pileT(q.w,q.h,q.n,1);morceau(e.m,0,q.o,q.w,q.h,q.n,gl.RG);e.f=new T.Vector2(q.e/127/w,q.e/127/h)},e)]);e.pret=true})();e.pr.catch(x=>{console.error(x);suites.delete(k)});return e}
// les rotations les plus anciennes sont rendues, jamais celles du produit qu'on regarde
function allege(){const L=E.lieu,g=k=>PRODUITS[L]&&(k===L||k.startsWith(L+'_')||k.startsWith(L+'-'));let t=0;for(const x of suites.values())t+=x.mo||0;for(const[o,x]of[...suites]){if(t<=(LEGER?130:420))break;if(!x.pret||g(o))continue;suites.delete(o);t-=x.mo;x.pret=false;monter(()=>{jeter(x.t);jeter(x.m)},{lent:1})}}
// l'angle x dans la pile n° c : l'image juste avant, la suivante, et où on en est entre les deux
function montre(c,e,x,a,boucle){const u=US[c];if(!e?.pret||a<=0){u.q.value.w=0;return}const N=e.n;let i=Math.floor(x),f=x-i;if(boucle)i=(i%N+N)%N;else if(x<=0){i=0;f=0}else if(x>=N-1){i=N-1;f=0}
 if(!e.m)f=f<.5?0:(i=boucle?(i+1)%N:Math.min(N-1,i+1),0);u.s.value=e.t;u.m.value=e.m||PV;u.r.value.copy(e.r);if(e.f)u.k.value.copy(e.f);u.q.value.set(i,boucle?(i+1)%N:Math.min(N-1,i+1),f,a)}
// ---------- hauteurs : on monte et on descend librement autour du produit
const face=k=>GRI[k]?GRI[k].l[GRI[k].m]:0,eteint=n=>n.replace('lampe','lampe-off');
// règle le produit tel qu'on le voit depuis la photo n ; z : ses distances suivent aussi l'angle
function regle(k){const n=k,p=PRODUITS[k],x=E.ang,rep=p.arc?360:p.sym,h=Math.abs(arcs(0,x*360/rep))*rep/360,a=ss(.15,1.6,p.arc?Math.abs(x):h),la=k==='lampe',off=la?E.off:0,e=suite(n),i=e?p.arc?(x+p.arc)/e.pas:x/e.pas:0;
 const te=SQ[n+'-t']?suite(n+'-t'):null,at=te?ss(.15,1.6,Math.abs(arcs(0,x))):0;
 montre(1,e,i,Math.max(a,n===k?0:at)*(1-off),!p.arc);
 const H=la?suite(n.replace('lampe','lampe-m')):null;montre(0,H,H?x/H.pas:0,a*(1-off),1);
 if(la){const o=off>0?suite(eteint(n)):null;montre(2,o,o?x/o.pas:0,a*off,1)}
 else if(n===k&&E.p&&SQ[k+'-p']){const t=suite(k+'-p');montre(2,t,E.p*(t.n-1),1)}
 else if(te)montre(2,te,x/te.pas,at,1)
 else if(n===k&&E.g>0&&SQ[k+'-o']){const o=suite(k+'-o');montre(2,o,(k.startsWith('parfum')?E.g:doux(E.g))*(o.n-1),ss(0,.05,E.g))}
 else US[2].q.value.w=0}
function morceau_(t,x,y,w,h,o){R.state.activeTexture(gl.TEXTURE0);R.state.bindTexture(gl.TEXTURE_2D,R.properties.get(t).__webglTexture);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,w,h,gl.RED,gl.FLOAT,o);R.state.unbindTexture()}
// jusqu'où descend l'image sous le centre du produit, pour le garder au-dessus de l'interface
const bas_=k=>{const v=VU[k],h=cam.fov/2,b=v.bas+h+.4,c=v.haut-h-.4,q=v.pi-(W<H?PRODUITS[k].bas:0);return v.pi-(b<c?clamp(q,b,c):(b+c)/2)};
const oeil=V3(0,0,0);
// au bout de la course, on ralentit jusqu'à l'arrêt : l'image ne glisse jamais, rien ne rebondit
// vers le bout, chaque pas compte un peu moins ; en sens inverse, on repart aussitôt
const butee=(y,d,lo,hi)=>{const m=Math.min(6,(hi-lo)*.3);if(m<.05)return clamp(y,lo,hi);const s=Math.sign(d),b=s>0?hi:lo;let r=Math.max(0,(b-y)*s),l=Math.min(Math.max(0,r-m),d*s);r-=l;d=d*s-l;return b-s*r*Math.exp(-d/m)};
function orbite(dt){const k=gros(),N=GRI[k],m=face(k),G=GA&&N&&GA.k.replace('lampe-off','lampe')===k&&GA.b>GA.a?GA:null;if(!N){E.pi=VU[k].pi-bas_(k);oeil.copy(VU[k].p);return}
 const l=N.l,lo=l[G?G.a:N.m],hi=l[G?G.b:N.m];
 if(E.g>.02&&E.phR==null){E.phT=E.ph;E.vph=0}
 else if(E.phR!=null){const q=E.phR-E.ph,p=q*(1-Math.exp(-dt*9))+Math.sign(q)*dt*5;E.ph=Math.abs(p)>=Math.abs(q)?E.phR:E.ph+p;E.phT=E.ph;E.vph=0}
 else if(doigts.size){// dph : ce que le doigt a demandé depuis la dernière image
  const o=E.ph;if(E.dph)E.phT=G?butee(clamp(E.phT,lo,hi),E.dph,lo,hi):E.ph;E.dph=0;E.ph+=(E.phT-E.ph)*(1-Math.exp(-dt*34));E.vph=mix(E.vph,(E.ph-o)/Math.max(dt,.004),.35)}
 else{const v=E.vph,x=E.ph+v/4.2,f=v>0&&x>hi?v/Math.max(hi-E.ph,.05):v<0&&x<lo?v/Math.min(lo-E.ph,-.05):4.2,e=Math.exp(-f*dt);E.ph=clamp(E.ph+v*(1-e)/f,lo,hi);E.vph=Math.abs(v*e)<.15?0:v*e;
  if(!E.vph&&Math.abs(E.ph-m)<.9){const q=m-E.ph;E.ph=Math.abs(q)<.02?m:E.ph+q*(1-Math.exp(-dt*3))}E.phT=E.ph}
 // à la hauteur de face, la photo la plus fine ; ailleurs, le tour complet
 const d=Math.abs(E.ph-m),c=G&&(d>0||doigts.size&&E.mG>0)?1:0;E.mG=G?clamp(Math.max(E.mG+(c?dt/.14:-dt/(E.phR!=null?.16:.34)),ss(0,1.4,d)),0,1):0;
 E.pi=-E.ph-bas_(k);const f=VU[k].az*D+Math.PI,g=Math.cos(E.ph*D);oeil.set(N.p[0]+Math.sin(f)*g*N.r,N.p[1]+Math.cos(f)*g*N.r,N.p[2]+Math.sin(E.ph*D)*N.r);if(G)regleTour(G,E.ph,E.ang,E.mG)}
const noms={};
for(const[k,n]of Object.entries({...NOMS,'soin-gel':{x:[-.04,.04],y:[.0618576,.1058576],z:.04012,s:1},'soin-lait':{x:[-.04,.04],y:[.0618576,.1058576],z:.04012,s:1}})){const p=PROD[k];if(!p)continue;const g=new T.Group(),m=new T.Mesh(new T.PlaneGeometry(n.x[1]-n.x[0],n.y[1]-n.y[0]),new T.MeshBasicMaterial({color:n.s?0x121110:0xffffff,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,opacity:0}));m.rotation.x=Math.PI/2;m.position.set((n.x[0]+n.x[1])/2,-n.z-.0001,(n.y[0]+n.y[1])/2);m.renderOrder=5;g.position.set(...p.piv);g.rotation.z=p.rz*D;g.add(m);g.visible=false;S.add(g);
 if(!n.s)m.material.color.setRGB(.76,.725,.63,T.LinearSRGBColorSpace).convertSRGBToLinear();
 noms[k]={g,m,rz:p.rz*D,o:0,c:0,charge(){if(this.c)return;this.c=1;new T.TextureLoader().load(n.s?`t/encre-${k.split('-')[1]}.png`:`t/nom-${k.split('-')[1]}.png`,t=>{t.anisotropy=mxA;m.material.map=t;m.material.needsUpdate=true})}}}
const nv=V3(0,0,0),dv=V3(0,0,0);
function etiquettes(){for(const k in noms){const n=noms[k];n.g.visible=n.o>.01&&!!n.m.material.map;if(n.o>.01)n.charge();if(!n.g.visible)continue;const a=n.rz+(k===E.lieu&&!marche?E.ang*D:0);n.g.rotation.z=a;nv.set(Math.sin(a),-Math.cos(a),0);n.m.getWorldPosition(dv);const c=nv.dot(dv.subVectors(cam.position,dv).normalize());n.m.material.opacity=n.o*(1-(k===E.lieu?E.embA:0))*ss(.03,.3,c)*(k.startsWith('soin')?.92:.88)}}
function produit(dt){const n=gros(),p=PRODUITS[n];if(!p||marche)return;const e=suite(n);
 if(E.retour!=null){const f=1-Math.exp(-dt*9),q=E.retour-E.ang;E.ang+=clamp(q*f,-dt*620,dt*620)+Math.sign(q)*Math.min(Math.abs(q*(1-f)),dt*8);E.angT=E.ang;E.va=0}
 else if(!e?.pret){E.ang=E.angT=E.va=0}
 else if(doigts.size){const o=E.ang;E.ang+=(E.angT-E.ang)*(1-Math.exp(-dt*30));E.va=mix(E.va,(E.ang-o)/Math.max(dt,.004),.35)}
 else if(!doigts.size){E.ang+=E.va*dt;E.va*=Math.exp(-dt*2.3);const l=p.arc;if(l&&Math.abs(E.ang)>l){E.ang+=(clamp(E.ang,-l,l)-E.ang)*(1-Math.exp(-dt*10));E.va*=Math.exp(-dt*14)}if(Math.abs(E.va)<5){if(E.mG<.5){const c=Math.round(E.ang/e.pas)*e.pas;E.ang+=(c-E.ang)*(1-Math.exp(-dt*3))}else if(Math.abs(E.va)<.4)E.va=0}E.angT=E.ang}
 {const q=dt/E.gd*(E.vite||1);E.g+=clamp(E.gc-E.g,-q,q)}E.zoom+=(E.zc-E.zoom)*(1-Math.exp(-dt*10));E.off+=clamp(E.offC-E.off,-dt/.14,dt/.14);
 orbite(dt);{const v=vues.get(n)?.x,q=(face(n)-E.ph)*D;if(v&&GRI[n]){U.fA.value.copy(v.f);U.fA.value.z+=q;U.fA.value.w+=q}
 if(n==='lampe'){const v=E.off>0?vues.get('lampe-off')?.x:null;U.mB.value=v?E.off:0;if(v){U.tB.value=v.t;U.fB.value.copy(v.f);U.fB.value.z+=q;U.fB.value.w+=q;calque(1,v.d,v.r,E.off)}else U.a1.value=0}}
 regle(n)}
// ce dont on aura besoin se prépare pendant qu'on regarde : à l'arrivée sur un produit, tout est déjà là
async function prechauffe(n){await pause(PRODUITS[n]?60:350);if(self.__manual&&!self.__pre)return;const ok=()=>E.lieu===n&&!marche,L=deP(n);
 try{if(PRODUITS[n]){await suite(n)?.pr;if(!ok())return;if(n==='lampe'&&E.eteinte){await suite('lampe-off')?.pr;if(!ok())return}const G=tour(n==='lampe'&&E.eteinte?'lampe-off':n);if(SQ[n+'-t'])await suite(n+'-t')?.pr;if(n==='lampe')await suite('lampe-m')?.pr;if(!ok())return;
   for(const q of['-p','-o'])if(SQ[n+q])await suite(n+q)?.pr;if(SQ['b-'+n])lire(`s/b-${n}.bin`).catch(()=>{});await G?.pr;
   if(n==='lampe'&&ok()&&VU['lampe-off'])await Promise.all([vue('lampe-off',1),suite('lampe-off',1)?.pr])}
  else{const P=deLieu(n).map(x=>x[0]).filter(k=>VU[k]);
   for(const x of n==='A'?['AC1','AC2','AC3','AJ1','AJ2']:P.flatMap(k=>[...LIENS.find(l=>l.de===n&&l.a===k)?.ph.slice(1,-1)||[],k])){if(!ok())return;await vue(x,1)}
   if(VU[n+'_w']){const x=await vue(n+'_w',1);if(!ok())return;U.tL.value=x.t;U.fL.value.copy(x.f);E.large=n}
   if(n==='O')for(const k of LEGER?['kiban-noir']:['kiban-noir','kiban-jaune']){if(!ok()||E.tenu)return;await creux(k);await modele(k);await pause(200)}
   for(const k of P.slice(0,LEGER?3:4)){if(!ok())return;await suite(k,1)?.pr}ajoute(P.flatMap(hauts))}
 }catch(e){console.error(e)}}
// ---------- kiban en main
const vides={},trous=[{k:null},{k:null}],actifs=[];
async function creux(k){if(!PROD[k].sans)return null;const f=(E.eteinte&&TOUR.offk?.includes(k)?'off-':'')+'sans-'+k;return vides[f]??=bmp(`v/${f}.jpg`,1).catch(e=>{delete vides[f];throw e})}
async function prendre(k){const p=PRODUITS[k];if(!p?.tenu||E.occupe||route||marche||E.tenu?.k===k||E.lieu!=='O')return;V.quitte();E.occupe=true;E.arrive=1;E.vers=null;document.body.style.cursor='progress';$('pts').classList.add('off');
 try{devant([`m/${k}${LEGER?'-m':''}.glb`,`v/sans-${k}.jpg`]);const[m,c]=await patience(Promise.all([modele(k),creux(k),lumiere('O').then(x=>S.environment=x)]));if(E.tenu)E.tenu.c=0;let t=trous.find(t=>t.k===k)||trous.find(t=>!t.k)||trous[0];t.k=k;if(c)calque(3+trous.indexOf(t),c,rectUV('O',PROD[k].rect),1);
  let a=actifs.find(o=>o.m===m);if(!a){a={k,m,t:0,c:1};actifs.push(a);S.add(m.g)}a.c=1;E.tenu=a;E.yaw=E.pitch=0;E.vy=calme?0:-.55;E.vp=0;E.zc=1;E.gK=0;E.pc=undefined;if(calme)a.t=1;ui('O')}catch(e){console.error(e)}
 E.occupe=false;document.body.style.cursor='';jette([k])}
let repos=null;const reposer=()=>repos??=reposer_().finally(()=>repos=null);
async function reposer_(){if(!E.tenu)return;const a=E.tenu;a.c=0;if(calme)a.t=0;E.tenu=null;E.gK=0;E.zc=1;ui(E.lieu);await new Promise(r=>{let i=0;const v=()=>a.t<=.02||++i>90?r():self.__pas?(self.__pas(),v()):setTimeout(v,30);v()})}
const cp=V3(0,0,0),cd=V3(0,0,0),cu=V3(0,0,0),cr=V3(0,0,0),q1=new T.Quaternion(),q2=new T.Quaternion(),mt=new T.Matrix4(),ex=new T.Euler(),v4=V3(0,0,0),v3g=V3(0,0,0);
function place(a,dt){a.t=clamp(a.t+Math.sign(a.c-a.t)*Math.min(Math.abs(a.c-a.t),dt/(a.c>a.t?1.05:.8)),0,1);const e=doux(a.t),m=a.m,h=Math.tan(cam.fov*D/2),P=PRODUITS[a.k],c=P.cadre,b=W>H?1.25:1,d=Math.max(m.s.y/(2*h*c[0]*b),Math.max(m.s.x,m.s.z*.8)/(2*h*cam.aspect*c[1]*(W>H?.6:1)))/(a===E.tenu?E.zoom:1)*(PH()?1+.62*E.vo:1);
 cam.getWorldDirection(cd);cr.setFromMatrixColumn(cam.matrixWorld,0);cu.setFromMatrixColumn(cam.matrixWorld,1);cp.copy(cam.position).addScaledVector(cd,d+m.r*.3).addScaledVector(cu,2*h*d*(W>H?.02:H<720?.10:.05));
 mt.makeBasis(cr,cu,cr.clone().cross(cu));q1.setFromRotationMatrix(mt);ex.set((P.incl||.1)+E.pitch,E.yaw-.38,0,'XYZ');q2.setFromEuler(ex);if(a!==E.tenu&&a.q)q2.copy(a.q);else a.q=q2.clone();q1.multiply(q2);
 m.g.position.lerpVectors(m.p,cp,e);m.g.position.z+=Math.sin(Math.PI*e)*m.s.y*.25*(1-e);m.g.quaternion.slerpQuaternions(m.q,q1,ss(.12,1,e));m.kG.value.set(...P.lum[2]).lerp(v3g.set(...P.lum[3]),e);if(a===E.tenu||!E.tenu)cle(a.k,m.g.position,m.r,e);
 if(a.t===0&&a.c===0){S.remove(m.g);const t=trous.find(t=>t.k===a.k);if(t){t.k=null;U['a'+(3+trous.indexOf(t))].value=0}actifs.splice(actifs.indexOf(a),1)}}
// ---------- vapeur, brume, fumée
const BR='float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}\n';
const voile=(w,h,frag,s=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,toneMapped:false,uniforms:{tps:U.tps,s:{value:s},o:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float tps,s,o;'+BR+frag}));m.visible=false;m.renderOrder=8;m.up.set(0,0,1);S.add(m);return m};
const vap=(TOUR.tasses||[]).map((c,i)=>{const m=voile(.075,.20,'void main(){float t=tps*.32+s;vec2 p=v;p.x+=(n(vec2(p.y*2.2-t*.9,s))-.5)*.62*p.y;float f=n(vec2(p.x*5.+s,p.y*2.4-t*1.7))*.6+n(vec2(p.x*11.,p.y*5.-t*2.6))*.4;float w=mix(.10,.24,p.y);float a=smoothstep(w,0.,abs(p.x-.5))*smoothstep(0.,.10,v.y)*pow(1.-v.y,1.5)*smoothstep(.32,.8,f);gl_FragColor=vec4(vec3(.86,.85,.82),a*o);}',i*7.3);m.position.set(c[0],c[1],c[2]+.098);return m});
// encens : un filet droit, qui ondule puis se défait
const feux=[['encens',1.88,0],['encens-bronze',1.62,5.3]].filter(x=>PRODUITS[x[0]]).map(([k,x,g])=>{const p=V3(x,14.12,1.129),f=voile(.16,.42,`float fil(float x,float w){return exp(-x*x/(w*w));}
void main(){float y=v.y,t=tps*.42+s;float am=smoothstep(.04,.80,y);float d1=(n(vec2(y*3.1-t*1.5,1.7))-.5)*.62*am*am+(n(vec2(y*8.-t*2.6,4.1))-.5)*.16*am;float d2=(n(vec2(y*2.7-t*1.35,9.2))-.5)*.72*am*am+(n(vec2(y*9.-t*2.7,6.3))-.5)*.18*am;
 float x=v.x-.5,w=mix(.0075,.060,pow(y,1.5));float a=fil(x-d1,w)*mix(1.,.55,y)+fil(x-d2,w*1.25)*.55*smoothstep(.16,.5,y)+fil(x-mix(d1,d2,.5),w*2.6)*.16*am;a*=.72+.5*n(vec2(x*14.,y*16.-t*6.));a*=smoothstep(0.,.012,y)*pow(1.-y,1.25);gl_FragColor=vec4(vec3(.80,.77,.73),clamp(a*.62,0.,.8)*o);}`,g);f.position.set(p.x,p.y,p.z+.21);
 const b=voile(.018,.018,'void main(){float r=length(v-.5)*2.;float p=.82+.18*n(vec2(tps*2.3,3.));vec3 c=mix(vec3(1.,.30,.05),vec3(1.,.80,.45),exp(-r*r*70.));gl_FragColor=vec4(c,(exp(-r*r*42.)+.30*exp(-r*r*7.)*(1.-r))*p*o);}');b.position.copy(p);b.material.blending=T.AdditiveBlending;b.renderOrder=9;return{k,f,b,v:1}});
// parfum : une brume de fines gouttes
const NB=1200,bg=new T.BufferGeometry(),bd=new Float32Array(NB*3),bs=new Float32Array(NB*4);for(let i=0;i<NB;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*(.10+.22*Math.random());bd.set([1,r*Math.cos(a),r*Math.sin(a)],i*3);bs.set([Math.random()*.20,.6+.8*Math.random(),.5+Math.random(),Math.random()],i*4)}bg.setAttribute('position',new T.BufferAttribute(bd,3));bg.setAttribute('g',new T.BufferAttribute(bs,4));
const bu={t:{value:9},o:{value:V3(0,0,0)},ax:{value:V3(-1,0,0)},ay:{value:V3(0,1,0)},ech:{value:600}},brume=new T.Points(bg,new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,toneMapped:false,uniforms:bu,vertexShader:`attribute vec4 g;uniform float t,ech;uniform vec3 o,ax,ay;varying float al;void main(){float a=max(t-g.x,0.);float k=4.6*g.z;float d=1.55*g.y*(1.-exp(-k*a))/k;vec3 v=normalize(ax*position.x+ay*position.y+vec3(0,0,1)*position.z);vec3 p=o+v*d;p.z-=.018*a*a;p+=.010*a*vec3(sin(g.w*40.+a*3.),cos(g.w*57.+a*2.),0.);float s=.0010+.030*(1.-exp(-2.2*a));vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=ech*s/max(-m.z,.05);al=(t<g.x?0.:1.)*exp(-2.4*a)*smoothstep(1.7,1.,a)*(.0040/(s*s*30.+.004)*.10+.012)*smoothstep(.06,.22,-m.z);}`,fragmentShader:'varying float al;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p)*4.;if(r>1.)discard;gl_FragColor=vec4(vec3(.93,.96,.94),al*exp(-r*2.6)*(1.-r));}'}));brume.frustumCulled=false;brume.visible=false;brume.renderOrder=7;S.add(brume);
function vaporise(k){const p=PROD[k],a=p.rz*D;bu.o.value.set(p.piv[0]+Math.sin(a)*.0095,p.piv[1]-Math.cos(a)*.0095,p.piv[2]+.1118);bu.ax.value.set(Math.sin(a),-Math.cos(a),0);bu.ay.value.set(Math.cos(a),Math.sin(a),0);bu.t.value=0;brume.visible=true}
function effets(dt){const b=(m,on,v)=>{const u=m.material.uniforms.o;u.value+=((on?v:0)-u.value)*(1-Math.exp(-dt*3));m.visible=u.value>.008;if(m.visible)m.lookAt(cam.position.x,cam.position.y,m.position.z)};
 const i=marche?0:1,L=deP(E.lieu);for(const v of vap)b(v,i&&L==='T',.34);const o=L==='O'&&!marche&&!E.tenu;for(const q of feux){const c=E.feux[q.k];q.v+=(c-q.v)*(1-Math.exp(-dt*.9));b(q.f,o&&c,q.v);b(q.b,o&&c,1)}if(brume.visible){bu.t.value+=dt;bu.ech.value=H*dpr/(2*Math.tan(cam.fov*D/2));if(bu.t.value>2.2)brume.visible=false}}
// ---------- le sac, posé sur le comptoir après l'achat
let sacT=null;async function montreSac(){if(!TOUR.sac)return;sacT??=await bmp('v/sac.jpg');if(E.lieu==='C'){E.sacA=0;calque(4,sacT,rectUV('C',TOUR.sac),0);E.sacC=1}}
// ---------- gestes
const jusque=async(f,n=400)=>{for(let i=0;i<n&&!f();i++){if(self.__pas)self.__pas();else await pause(16)}},attend=async s=>{if(self.__pas)for(let i=0;i<s*30;i++)self.__pas();else await pause(s*1000)};
async function faire(){const k=E.tenu?.k||gros(),p=PRODUITS[k];if(!p?.geste||E.occupe||route||marche)return;
 if(p.tenu){E.gK=E.gK?0:1;E.vy=E.vp=0;E.pc=E.gK?p.retourne:0}
 else if(p.feu)E.feux[k]=E.feux[k]?0:1;
 else{E.occupe=true;$('geste').disabled=true;try{
  if(k==='lampe'){E.phR=face(k);await patience(Promise.all([vue('lampe-off'),suite('lampe-off')?.pr,jusque(()=>E.ph===E.phR&&!E.mG)]));E.offC=E.offC?0:1;E.eteinte=!!E.offC;if(E.eteinte)ajoute(['O-lampe-3','O-lampe-2','O-lampe-1','O'].map(n=>`v/off-${n}.jpg`));await jusque(()=>E.off===E.offC);E.phR=null;tour(E.offC?'lampe-off':'lampe')}
  else if(k.startsWith('the')){const o=!E.gc;await patience(Promise.all([suite(k+'-o')?.pr,o&&tourneA0()]));E.gd=.85;E.gc=o?1:0}
  else if(k.startsWith('soin')){await patience(Promise.all([suite(k+'-p')?.pr,tourneA0()]));await anime(.2,t=>E.p=mix(.02,1,ss(0,1,t)));await anime(.12,()=>{});await anime(.36,t=>E.p=mix(1,.02,ss(0,1,t)));E.p=0}
  else if(k.startsWith('parfum')){await patience(Promise.all([suite(k+'-o')?.pr,tourneA0()]));E.gd=.8;E.gc=1;await jusque(()=>E.g>=1);await anime(.12,()=>{});vaporise(k);await anime(1.5,()=>{});E.gc=0;await jusque(()=>E.g<=0)}
 }catch(e){console.error(e)}$('geste').disabled=false;E.occupe=false;E.vite=0}
 texteGeste()}
// de face, à la hauteur d'où partent les gestes
async function tourneA0(){const k=E.lieu,p=PRODUITS[k],t=p.sym===90&&!/^(parfum|soin)/.test(k)?90:360;E.va=E.vph=0;E.retour=Math.round(E.ang/t)*t;if(GRI[k])E.phR=face(k);await jusque(()=>Math.abs(E.ang-E.retour)<.12&&(E.phR==null||E.ph===E.phR&&!E.mG));E.ang=E.angT=0;E.retour=E.phR=null}
const texteGeste=()=>{const k=E.tenu?.k||gros(),p=PRODUITS[k];if(!p)return;$('geste').disabled=false;const besoin=k.startsWith('soin')?k+'-p':/^(parfum|the)/.test(k)?k+'-o':null;const on=p.tenu?E.gK:k==='lampe'?E.offC:p.feu?E.feux[k]:E.gc;$('geste').textContent=p.geste?site.t[p.geste[on&&p.geste[1]?1:0]]:'';$('geste').hidden=!p.geste||!!besoin&&!SQ[besoin]||k==='lampe'&&!VU['lampe-off']};
const voir=async k=>{if(route&&!PRODUITS[k].tenu)return aller(k);if(plusTard(()=>voir(k)))return;if(PRODUITS[k].tenu){if(E.lieu!=='O')await aller('O');await prendre(k)}else await aller(k)};
// ---------- interface
const T_=()=>site.t,NB4=['C','S','O','T'],nomLieu=n=>n==='O'?'Kiban Collector':T_()[n];
const UNIQUE=/^(one size|onesize|taille unique|unique|os|tu)$/i;
const reel=k=>site.reel[k],nomDe=k=>{const p=PRODUITS[k],r=reel(k);if(r)return r.name;const n=p.n&&T_()[p.n];return p.nom?n?p.nom+(p.tenu?' ':', ')+n.toLowerCase():p.nom:n};
const formats={},formatDe=k=>{const l=reel(k)?.sizes||[];return l.find(s=>s.id===formats[k])||(k.startsWith('parfum')&&l.find(s=>s.stock>0&&/^100\s*ml/i.test(s.label)))||l.find(s=>s.stock>0)||l[0]};
const typeDe=k=>{const p=PRODUITS[k],r=reel(k),f=formatDe(k),t=r?f&&!UNIQUE.test(f.label)&&k!=='coffret'?f.label:null:p.taille;return[T_()[p.t],t,f?.unit&&f.price>0?prix(Math.round(f.unit.value))+'/'+f.unit.unit:null].filter(Boolean).join(', ')};
const prixDe=k=>{const r=reel(k);if(!r||!(r.price>0))return'';const f=formatDe(k);return f?prix(f.price):(r.from?site.form.from+' ':'')+prix(r.price)};
// ce que propose le bouton vert, selon la disponibilité réglée dans l'admin
function action(k){const r=reel(k),t=T_();if(!r)return PRODUITS[k].dem?{m:'demande',t:t.request}:{m:'avis',t:t.notify};if(r.mode==='available'||r.mode==='preorder')return r.compose?{m:'lien',t:t.compose}:{m:'achat',t:r.mode==='available'?t.add:t.preorder};return r.mode==='quote'?{m:'demande',t:t.request}:{m:'avis',t:t.notify}}
const pageDe=k=>{const r=reel(k);return'/product/'+encodeURIComponent(r.slug)+(r.color?'?color='+encodeURIComponent(r.color.hex):'')};
const PTS=$('pts');let pts=[];
function point(nom,f,p,c){const b=h('button',{class:'pt'+(c?' '+c:''),onclick:f},h('i'),h('span',null,nom));PTS.append(b);pts.push({b,p})}
function points(){PTS.replaceChildren();pts=[];PTS.classList.toggle('off',!!E.tenu);if(E.occupe||marche||E.tenu||PRODUITS[E.lieu])return;
 if(E.lieu==='A')for(const p of LIEUX.A.points)point(nomLieu(p.lieu),()=>aller(p.lieu),V3(...p.p));
 else for(const[k]of deLieu(E.lieu)){const m=PROD[k];point(courtDe(k),()=>voir(k),V3((m.lo[0]+m.hi[0])/2,(m.lo[1]+m.hi[1])/2,m.hi[2]+.035),'pr')}}
const courtDe=k=>{const p=PRODUITS[k];return p.court?T_()[p.court]:p.nom};
const deLieu=n=>Object.entries(PRODUITS).filter(([k,p])=>p.lieu===n&&(p.tenu?PROD[k]:VU[k]));
const bouton=(t,f,c)=>h('button',{onclick:f,'aria-current':c?'true':null},t);
// une phrase d'aide, la première fois seulement : elle s'efface dès qu'on a compris
const vus={};let aideT=0;function aide(m,doux){const a=$('aide');if(doux&&!m&&a.dataset.m==='thanks'&&!vus.thanks)return;if(!m){a.classList.remove('on');if(a.dataset.m)vus[a.dataset.m]=1;return}if(vus[m]){a.classList.remove('on');return}a.dataset.m=m;a.textContent=T_()[m];a.className='mono on'+(m==='look'?'':' f');clearTimeout(aideT);aideT=setTimeout(()=>aide(),m==='thanks'?9000:7000)}
function majFiche(k){const r=reel(k),n=nomDe(k),a=action(k),p=prixDe(k),l=deLieu(PRODUITS[k].lieu),i=l.findIndex(x=>x[0]===k);$('nom').textContent=n;$('nom').className=n.length>26?'tres':n.length>12?'long':'';$('typ').textContent=[typeDe(k),r?.status].filter(Boolean).join('. ');
 $('cta').replaceChildren(h('span',null,a.t),p?h('span',null,p):'');$('rang').textContent=`${i+1}/${l.length}`;$('plus').textContent=T_().details;$('plus').hidden=!r;
 $('format').hidden=!k.startsWith('parfum');$('format').textContent=nomDe('coffret');texteGeste()}
// la barre des lieux : toujours là, toujours au même endroit, l'entrée comprise
const BARRE=['A',...NB4],court_=n=>n==='O'?'Kiban':T_()[n];
function barre(n){const l=deP(n),b=$('barre');if(b.dataset.l!==site.locale||!b.firstChild){b.dataset.l=site.locale;b.replaceChildren(...BARRE.map(x=>h('button',{onclick:()=>versLieu(x),'data-l':x},court_(x))))}
 for(const x of b.children){x.textContent=court_(x.dataset.l);x.dataset.l===l?x.setAttribute('aria-current','true'):x.removeAttribute('aria-current')}
 const a=b.querySelector('[aria-current]');if(b.scrollWidth>b.clientWidth+1)b.scrollTo({left:a.offsetLeft-(b.clientWidth-a.offsetWidth)/2,behavior:calme?'auto':'smooth'})}
function versLieu(n){if(!route&&plusTard(()=>versLieu(n))){barre(n);return}souhait=null;aller(n)}
// un cran en arrière : du produit au lieu, du lieu à l'entrée
const dessus=()=>E.tenu||gros()?deP(E.lieu):E.lieu==='A'?null:'A';
function retour(){const n=dessus();if(route||!n||plusTard(retour))return;E.tenu?reposer():aller(n)}
function ui(n){const k=n&&(E.tenu?.k||gros()),L=n&&!k;$('lieu').classList.toggle('off',!L);$('fiche').classList.toggle('off',!k);$('ombre').classList.toggle('p',!!k);const d=n&&dessus();$('rep').classList.toggle('off',!d);if(d)$('rep').lastChild.textContent=nomLieu(d);if(n)barre(n);else aide();
 if(L){$('l-prod').replaceChildren(...(n==='A'?[]:deLieu(n).map(([k])=>bouton(courtDe(k),()=>voir(k)))))}
 if(k){majFiche(k);if(reel(k))fiche(reel(k).slug).catch(()=>{})}
 points();if(n){adresse(k||n);if(!E.merci)aide(n==='A'?'look':k?'turn':null,1)}}
$('logo').onclick=()=>versLieu('A');$('rep').onclick=retour;$('geste').onclick=()=>{aide();faire()};$('format').onclick=()=>voir('coffret');$('prec').onclick=()=>voisin(-1);$('suiv').onclick=()=>voisin(1);$('plus').onclick=()=>voletFiche(E.tenu?.k||gros());$('cta').onclick=()=>agir(E.tenu?.k||gros());$('sac').onclick=()=>{if(!marche&&!E.occupe)V.ouvert==='sac'?V.ferme():voletSac()};
$('mus').onclick=()=>{const f=()=>V.ouvert==='musique'?V.ferme():voletMusique();if(!plusTard(f))f()};musique.suivre(()=>{etiquetteMusique($('mus'),T_());if(V.ouvert==='musique')contenuMusique()});
$('vers-site').onclick=()=>{try{sessionStorage.setItem('fysu:xp','site')}catch{}};
function textes(){const t=T_();$('vers-site').textContent=t.site;$('ici').textContent=t.boutique;$('t-sac').textContent=t.bag;$('logo').setAttribute('aria-label','FYSU, '+t.A);$('v-x').setAttribute('aria-label',t.close);$('prec').setAttribute('aria-label',t.prev);$('suiv').setAttribute('aria-label',t.next);cv.setAttribute('aria-label',t.look);document.title='FYSU, '+t.boutique;$('t-mus').textContent=t.music;etiquetteMusique($('mus'),t);compte()}
const compte=b=>{const n=sac.nombre(),e=$('nsac');e.textContent=n;e.classList.toggle('on',n>0);$('sac').setAttribute('aria-label',`${T_().bag}, ${n}`);if(b){e.classList.add('bond');setTimeout(()=>e.classList.remove('bond'),260)}};
sac.suivre(()=>{compte();if(V.ouvert==='sac')contenuSac()});
// ---------- adresse : le bouton « retour » du téléphone ramène au lieu d'avant, et chaque produit a son lien
const dest=()=>{const a=decodeURIComponent(location.hash.slice(1));return PRODUITS[a]?a:Object.keys(LIEUX).find(k=>LIEUX[k].url===a)||'A'};
function adresse(k){const u='/boutique'+(k==='A'?'':'#'+(LIEUX[k]?.url||k));if(location.pathname+location.hash!==u)history.pushState({},'',u)}
async function suivre(){if(V.ouvert&&!history.state?.volet)V.clot();const d=dest();for(let i=0;i<400&&(marche||E.occupe);i++)await pause(40);if(dest()!==d||(E.tenu?.k||E.lieu)===d)return;if(LIEUX[d])E.tenu&&d==='O'?reposer():aller(d);else voir(d)}
addEventListener('popstate',suivre);addEventListener('keydown',e=>{if(e.key==='Tab')document.body.classList.add('clavier')});addEventListener('pointerdown',()=>document.body.classList.remove('clavier'));
// ---------- volet : détails, sac, demandes
const VO=$('volet');
const V={ouvert:null,apres:null,
 ouvre(n,titre,sous,court,apres){const deja=this.ouvert;this.ouvert=n;this.apres=apres||null;$('v-t').textContent=titre;$('v-s').textContent=sous||'';$('v-s').hidden=!sous;VO.classList.toggle('court',!!court);$('v-corps').scrollTop=0;aide();
  if(!deja){this.avant=document.activeElement;VO.hidden=false;VO.style.transform='';VO.offsetHeight;VO.classList.add('ici');if(!history.state?.volet)history.pushState({volet:1},'');$('v-x').focus({preventScroll:true})}
  {const c=PH()||!!(E.tenu||gros());$('bas').style.opacity=c?0:'';$('bas').inert=c}this.mesure()},
 mesure(){if(!this.ouvert)return;const objet=E.tenu||gros();E.voC=PH()?objet?clamp(VO.offsetHeight/(H*.66),0,1):0:1},
 ferme(){if(this.ouvert)history.state?.volet?history.back():this.clot()},
 quitte(){if(this.ouvert){this.apres=null;this.clot();if(history.state?.volet)history.replaceState({},'')}},
 clot(){if(!this.ouvert)return;this.ouvert=null;E.voC=0;VO.style.transform='';VO.classList.remove('ici','tire');$('bas').style.opacity='';$('bas').inert=false;setTimeout(()=>{if(!this.ouvert){VO.hidden=true;$('v-corps').replaceChildren();$('v-pied').replaceChildren()}},520);this.avant?.focus?.({preventScroll:true});const f=this.apres;this.apres=null;f?.()}};
$('v-x').onclick=()=>V.ferme();addEventListener('keydown',e=>{if(e.key==='Escape'&&V.ouvert){e.preventDefault();V.ferme()}});
{let y0=null,y=0,v=0,t=0;const T0=$('v-tete');T0.addEventListener('pointerdown',e=>{if(!PH()||e.target.closest('button'))return;y0=e.clientY;y=v=0;t=e.timeStamp;T0.setPointerCapture(e.pointerId);VO.classList.add('tire')});
 T0.addEventListener('pointermove',e=>{if(y0==null)return;const n=e.clientY-y0,d=e.timeStamp-t;if(d>0)v=v*.6+(n-y)/d*.4;y=n;t=e.timeStamp;const p=y>0?y:y*60/(60-y);VO.style.transform=`translateY(${p}px)`;E.voC=clamp((VO.offsetHeight-Math.max(0,y))/(H*.66),0,1)*(E.tenu||gros()?1:0)});
 const fin=()=>{if(y0==null)return;y0=null;VO.classList.remove('tire');if(y+v*180>VO.offsetHeight*.4)V.ferme();else{VO.style.transform='';V.mesure()}};T0.addEventListener('pointerup',fin);T0.addEventListener('pointercancel',fin)}
const vert=(t,p,f)=>h('button',{class:'cta',onclick:f},h('span',null,t),p&&h('span',null,p));
async function voletFiche(k){const r=reel(k);if(!r||plusTard(()=>voletFiche(k)))return;const id='fiche-'+k,zone=h('div',null,h('div',{class:'att'}));
 const pied=()=>{const a=action(k);$('v-s').textContent=[typeDe(k),r.status].filter(Boolean).join('. ');$('v-pied').replaceChildren(vert(a.t,prixDe(k),()=>agir(k)))};
 V.ouvre(id,nomDe(k),' ');const buy=/^(available|preorder)$/.test(r.mode);
 $('v-corps').replaceChildren(...(buy&&r.sizes.length>1&&!r.compose?[h('div',{class:'bloc'},h('h3',null,T_().format),h('div',{class:'formats'},r.sizes.map(s=>h('button',{'aria-pressed':formatDe(k)===s?'true':'false',disabled:s.stock<=0,onclick:e=>{formats[k]=s.id;for(const b of e.currentTarget.parentNode.children)b.setAttribute('aria-pressed',b===e.currentTarget);pied();majFiche(k)}},s.label))))]:[]),zone);pied();
 const plus=h('a',{class:'lien',href:pageDe(k)},T_().full);let l=[];try{l=await fiche(r.slug)}catch{}if(V.ouvert!==id)return;zone.replaceChildren(...blocs(l),h('div',{class:'bloc'},plus))}
function contenuSac(){const l=sac.lire(),t=T_();$('v-corps').replaceChildren(...(l.length?l.map(i=>h('div',{class:'piece'},h('a',{class:'im',href:'/product/'+encodeURIComponent(i.slug||''),tabindex:'-1','aria-hidden':'true'},(i.selectedImageUrl||i.product_images?.[0]?.url)&&h('img',{src:photo(i.selectedImageUrl||i.product_images[0].url,160),alt:''})),h('div',null,h('b',null,i.name),h('small',null,[i.selectedColorName,UNIQUE.test(i.selectedSizeLabel||'')?null:i.selectedSizeLabel].filter(Boolean).join(', ')),h('small',null,prix((i.price||0)*i.quantity))),h('div',{class:'qte'},h('button',{'aria-label':t.less+', '+i.name,onclick:()=>sac.changer(i.id,i.selectedSizeId,-1)},'−'),h('span',null,String(i.quantity)),h('button',{'aria-label':t.more+', '+i.name,onclick:()=>sac.changer(i.id,i.selectedSizeId,1)},'+')))):[h('p',null,t.empty)]));
 $('v-pied').replaceChildren(...(l.length?[h('div',{class:'somme'},h('span',null,t.total),h('span',null,prix(sac.total()))),h('a',{class:'cta',href:'/checkout'},h('span',null,t.pay))]:[]),h('button',{class:'lien',onclick:()=>V.ferme()},t.keep));requestAnimationFrame(()=>V.mesure())}
// ---------- la musique : les albums du site, au choix, pendant toute la visite
const TRAITS={prec:'M5 4v12M16 4.6v10.8L7.5 10z',lire:'M6 3.6v12.8L16.5 10z',pause:'M6.5 4v12M13.5 4v12',suiv:'M15 4v12M4 4.6v10.8l8.5-5.4z'};
const trait=(n,t,f)=>{const b=h('button',{'aria-label':t,onclick:f,class:'tr '+n});b.innerHTML=`<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="${TRAITS[n]}"/></svg>`;return b};
function contenuMusique(){const t=T_(),m=musique,l=m.albums;
 const rang=(a)=>{const on=m.album?.slug===a.slug;return h('button',{class:'disque'+(on?' on':'')+(on&&m.joue?' joue':''),'aria-pressed':on?'true':'false',onclick:()=>on?m.bascule():m.jouer(a.slug)},h('span',{class:'pochette'},a.cover_url&&h('img',{src:photo(a.cover_url,160),alt:'',loading:'lazy'})),h('span',{class:'tx'},h('b',null,a.title),a.artist&&h('small',null,a.artist)),h('span',{class:'barres','aria-hidden':'true'},h('i'),h('i'),h('i'),h('i')))};
 const titres=m.album&&m.file.length>1?h('ol',{class:'titres'},m.file.map((x,i)=>h('li',null,h('button',{'aria-current':i===m.i?'true':null,onclick:()=>m.joueTitre(i)},h('span',{class:'mono'},String(i+1)),x.title)))):null;
 const y=$('v-corps').scrollTop;$('v-corps').replaceChildren(...(l==null?[h('div',{class:'att'})]:l.length?l.flatMap(a=>[rang(a),m.album?.slug===a.slug?titres:null]).filter(Boolean):[h('p',null,t.noMusic)]));$('v-corps').scrollTop=y;
 const c=m.titre;$('v-pied').replaceChildren(...(c?[h('div',{class:'platine'},h('div',{class:'tx'},h('b',null,c.title),h('small',null,c.artist||m.album.artist||m.album.title)),trait('prec',t.trackPrev,()=>m.precedent()),trait(m.joue?'pause':'lire',m.joue?t.pause:t.play,()=>m.bascule()),trait('suiv',t.trackNext,()=>m.suivant())),h('div',{class:'cours'},h('i',{id:'cours'}))]:[]));m.cours($('cours'));requestAnimationFrame(()=>V.mesure())}
function voletMusique(){V.ouvre('musique',T_().music,T_().pick,1);contenuMusique();musique.charger()}
function voletSac(ajoute,apres){V.ouvre('sac',T_().bag,ajoute?T_().added:'',1,apres);contenuSac()}
function voletDemande(k,m){const r=reel(k),f=site.form,quote=m==='demande',er=h('p',{class:'err',role:'alert',hidden:true});
 const mail=h('input',{type:'email',inputmode:'email',autocomplete:'email',maxlength:'254'}),nom=quote&&h('input',{autocomplete:'name',maxlength:'100'}),msg=quote&&h('textarea',{rows:'2',maxlength:'1500'}),piege=h('input',{class:'piege',tabindex:'-1',autocomplete:'off','aria-hidden':'true'}),env=h('button',{class:'cta',type:'submit',form:'dem'},h('span',null,f.send));
 V.ouvre('demande',action(k).t,[nomDe(k),typeDe(k)].filter(Boolean).join(', '),1);
 const dit=t=>{er.textContent=t;er.hidden=false};
 $('v-corps').replaceChildren(h('form',{class:'dem',id:'dem',novalidate:true,onsubmit:async e=>{e.preventDefault();er.hidden=true;const v={email:mail.value.trim(),website:piege.value};if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)){dit(f.invalid);mail.focus();return}if(quote){v.name=nom.value.trim();v.message=msg.value.trim();if(v.message.length<3){dit(f.required);msg.focus();return}}env.disabled=true;
  try{await demander(k,r,r?v:{...v,message:[v.name,v.message].filter(Boolean).join(' : ')});if(V.ouvert!=='demande')return;$('v-corps').replaceChildren(h('p',{role:'status'},quote?f.thanksQuote:f.thanks));$('v-pied').replaceChildren(h('button',{class:'lien',onclick:()=>V.ferme()},T_().keep));V.mesure()}catch{dit(f.error);env.disabled=false}}},
  quote&&h('label',null,f.name,nom),h('label',null,f.email,mail),quote&&h('label',null,f.message,msg),piege,er));$('v-pied').replaceChildren(env);V.mesure();if(!PH())mail.focus()}
// ---------- le bouton vert
async function agir(k){if(!k||plusTard(()=>agir(k)))return;const a=action(k),r=reel(k);if(a.m==='lien'){location.href=pageDe(k);return}if(a.m!=='achat')return voletDemande(k,a.m);
 const f=formatDe(k);if(!f||f.stock<=0)return voletDemande(k,'avis');sac.ajouter(r,f);
 // le parfum et le coffret rentrent dans leur boîte, puis le sac s'ouvre
 if(V.ouvert){V.clot();if(history.state?.volet)history.replaceState({},'')}
 if(SQ['b-'+k]&&!calme){try{await emballe(k,1)}catch(e){console.error(e);E.occupe=false}}compte(1);voletSac(1,()=>{if(E.film)emballe(k,0)})}
// la mise en boîte : un film calculé à trente images par seconde, décodé un peu d'avance ; la caméra recule, le suit, puis revient sur la boîte fermée
async function film(k){const s=SQ['b-'+k],f=await morceaux(await lire(`s/b-${k}.bin`)),e={n:f.length,im:[],tx:null,vu:-1,k:0,r:rectUV(k,s.rect)},dem=new Set;
 e.avance=i=>Promise.all([...Array(12)].map((_,j)=>i+j).filter(j=>j<e.n&&!e.im[j]&&!dem.has(j)).map(j=>{dem.add(j);return decode(f[j],'i').then(r=>{e.im[j]=r.im},()=>{}).finally(()=>dem.delete(j))}));await e.avance(0);return e}
// l'image x du film ; si elle n'est pas encore décodée, le film l'attend
function filme(e,x){const i=Math.min(e.n-1,Math.floor(x));if(i<=e.vu)return;if(!e.im[i])return false;const m=e.im[i];e.tx??=[0,1].map(()=>photoT(m.width,m.height));e.k^=1;morceau(e.tx[e.k],0,m,m.width,m.height);U.t2.value=e.tx[e.k];for(let j=Math.max(0,e.vu);j<=i;j++){e.im[j]?.close?.();e.im[j]=null}e.vu=i;e.avance(i+1)}
const CINE={parfum:[[.6,-13.4,50],[1.75,-13.4,50],[2.95,-25.5,37]],coffret:[[.4,-41,37],[1.9,-41,33]]};
async function emballe(k,sens){E.occupe=true;aide();
 if(sens){$('fiche').classList.add('off');const B=k+'_b',[e,,b]=await patience(Promise.all([film(k),tourneA0(),VU[B]?vue(B):null]));if(b){U.tB.value=b.t;U.fB.value.copy(b.f)}U.r2.value.copy(e.r);E.film=e;
  const c=[[0,E.pi,cam.fov],...CINE[k]||CINE.parfum],l=W>H?44:60,fin=c.at(-1)[0];E.cK=1;
  await anime(fin,t=>{const s=t*fin;if(filme(e,s*30)===false)return false;U.a2.value=E.embA=ss(0,.1,s);if(b)U.mB.value=ss(0,.3,s);let i=0;while(i<c.length-2&&s>c[i+1][0])i++;const q=doux(clamp((s-c[i][0])/(c[i+1][0]-c[i][0]),0,1));E.cPi=mix(c[i][1],c[i+1][1],q);E.cFov=Math.min(l,mix(c[i][2],c[i+1][2],q))})}
 else if(E.film){const e=E.film,a=U.mB.value;await anime(.7,t=>{E.cK=1-doux(t);U.a2.value=E.embA=1-ss(0,.6,t);U.mB.value=a*(1-ss(.1,.9,t))});E.film=null;E.cK=0;U.tB.value=VIDE;e.im.forEach(m=>m?.close?.());e.tx?.forEach(jeter)}
 E.vite=0;E.occupe=false;if(!sens&&E.lieu===k)ui(k)}
// ---------- doigts : tout glissement tourne le produit, où qu'il commence ; seules les flèches changent de produit
const doigts=new Map();let g0=null;
function cadreP(k,z){const m=z&&PROD[k].zone||PROD[k];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<8;i++){v4.set(i&1?m.hi[0]:m.lo[0],i&2?m.hi[1]:m.lo[1],i&4?m.hi[2]:m.lo[2]).project(cam);const x=(v4.x+1)/2*W,y=(1-v4.y)/2*H;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return[x0,y0,x1,y1]}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);doigts.set(e.pointerId,[e.clientX,e.clientY]);if(marche)marche.vite=2.2;if(E.occupe&&E.film)E.vite=2.5;E.arrive=1;if(doigts.size===1)g0={x:e.clientX,y:e.clientY,t:performance.now(),d:0,sx:0,sy:0};E.vaz=E.vpi=E.vy=E.vp=E.va=E.vph=E.dph=0;E.angT=E.ang;E.phT=E.ph;E.vers=null});
cv.addEventListener('pointermove',e=>{const p=doigts.get(e.pointerId);if(!p||!g0)return;const ox=p[0],oy=p[1],pr=E.tenu||gros();if(doigts.size===2){const[a,b]=[...doigts.keys()],o=doigts.get(e.pointerId===a?b:a),d0=Math.hypot(ox-o[0],oy-o[1]),d1=Math.hypot(e.clientX-o[0],e.clientY-o[1]);const q=d1/Math.max(d0,1),mi=E.tenu?.75:1;if(!pr||E.zc<=mi+.001&&q<1)g0.pz=(g0.pz||1)*q;else g0.pz=1;if(pr)E.zc=clamp(E.zc*q,mi,E.tenu?2.8:1.9);if(g0.pz<.7&&!g0.recule){g0.recule=1;retour()}p[0]=e.clientX;p[1]=e.clientY;g0.d=99;return}
 const dx=e.clientX-ox,dy=e.clientY-oy;p[0]=e.clientX;p[1]=e.clientY;g0.d+=Math.hypot(dx,dy);if(g0.d>30)aide();if(marche||E.occupe)return;const dt=Math.max(8,e.timeStamp-(g0.te||e.timeStamp-16))/1000;g0.te=e.timeStamp;
 if(E.tenu){E.yaw+=dx*.0088;E.pitch=clamp(E.pitch+dy*.0075,-1.75,1.65);E.vy=dx*.0088*60;E.vp=dy*.0075*60;E.pc=undefined}
 else if(gros()){const n=Math.hypot(dx,dy),o=Math.exp(-n/28);g0.sx=g0.sx*o+Math.abs(dx);g0.sy=g0.sy*o+Math.abs(dy);const r=g0.sy/Math.max(g0.sx+g0.sy,1e-6),gh=g0.d<3?0:ss(.05,.24,1-r),gv=g0.d<3?0:ss(.10,.30,r),a=PRODUITS[E.lieu].arc,z=1/E.zoom;if(E.gc&&g0.d>8){E.gc=0;texteGeste()}
  if(SQ[E.lieu])E.angT+=dx*gh*.44*z*(a&&Math.abs(E.angT)>a?.25:1);E.dph+=dy*gv*.2*z}
 else{const k=cam.fov/H;E.az-=dx*k;E.pi+=dy*k;E.vaz=-dx*k*60;E.vpi=dy*k*60;borne()}});
const leve=e=>{const p=doigts.get(e.pointerId);doigts.delete(e.pointerId);if(!p||!g0||doigts.size)return;const dt=performance.now()-g0.t;if(g0.te&&e.timeStamp-g0.te>90)E.va=E.vph=0;
 if(g0.d<9&&dt<450&&!marche&&!E.tenu&&!gros()){const k=touche(e.clientX,e.clientY);if(k&&k!==E.lieu)voir(k)}g0=null};
cv.addEventListener('pointerup',leve);cv.addEventListener('pointercancel',e=>{doigts.delete(e.pointerId);g0=null});
cv.addEventListener('wheel',e=>{e.preventDefault();if(E.tenu||gros())E.zc=clamp(E.zc*Math.exp(-e.deltaY*.0012),E.tenu?.75:1,E.tenu?2.8:1.9)},{passive:false});
// un doigt posé sur un bouton puis glissé n'est pas un choix : seul un vrai toucher compte
{let x=0,y=0,b=0;addEventListener('pointerdown',e=>{x=e.clientX;y=e.clientY;b=0},true);addEventListener('pointermove',e=>{if(e.buttons)b=Math.max(b,Math.hypot(e.clientX-x,e.clientY-y))},true);$('bas').addEventListener('click',e=>{if(e.detail&&b>12){e.preventDefault();e.stopPropagation()}},true)}
const voisin=s=>{const k=E.tenu?.k||gros();if(!k)return;const l=deLieu(deP(k==='O'?k:PRODUITS[k].lieu)).map(x=>x[0]),i=l.indexOf(k);voir(l[(i+s+l.length)%l.length])};
cv.addEventListener('keydown',e=>{const a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key],pr=E.tenu||gros();if(e.key==='Escape')return V.ouvert?null:retour();if(!a)return;e.preventDefault();if(pr&&e.shiftKey)voisin(a[0]);else if(E.tenu){E.yaw+=a[0]*.2;E.pitch-=a[1]*.15}else if(pr){E.va+=a[0]*60;E.vph+=a[1]*42}else{E.az+=a[0]*5;E.pi+=a[1]*4;borne()}});
function touche(x,y){let best=null,bd=1e9;for(const[k]of deLieu(deP(E.lieu))){const c=cadreP(k),d=Math.hypot(x-(c[0]+c[2])/2,y-(c[1]+c[3])/2);if(x>c[0]-14&&x<c[2]+14&&y>c[1]-14&&y<c[3]+14&&d<bd){best=k;bd=d}}return best}
// ---------- boucle
let av=0,lent=0;
// le jour bouge un peu, comme dehors : un nuage, une éclaircie. Seules les parties que le jour éclaire changent.
const jours={};let jourA='',jourE=0;
const jourDe=n=>{if(calme||jours[n]!==undefined||!/^[ACSOT]$/.test(n))return;jours[n]=null;bmp(`v/jour-${n}.jpg`,0).then(t=>jours[n]=t).catch(()=>{delete jours[n]})};
function jourBouge(dt){const t=U.tps.value,l=E.lieu,arret=!marche&&!gros();if(arret&&jourA!==l&&!jourE&&jours[l]){U.tJ.value=jours[l];U.fJ.value.copy(VU[l+'_w'].f);jourA=l}
 const ici=arret&&jourA===l,c=ici?clamp(.20+.44*(Math.sin(t*.21)*.5+Math.sin(t*.127+1.3)*.35+Math.sin(t*.083+4)*.35),-.25,.72):0;jourE+=(c-jourE)*(1-Math.exp(-dt*(ici?.45:3)));if(!ici&&Math.abs(jourE)<.004)jourE=0;U.eJ.value=jourE}
function etape(dt){if(souhait&&!E.occupe&&!marche&&!route){const f=souhait;souhait=null;E.vite=0;f()}U.tps.value=(U.tps.value+dt)%1000;jourBouge(dt);decale(dt);avanceAnimes(dt);
 if(marche)avanceMarche(dt);
 if(!marche){if(!doigts.size){const f=Math.exp(-dt*4);E.az+=E.vaz*dt;E.pi+=E.vpi*dt;E.vaz*=f;E.vpi*=f}
  if(!E.arrive&&E.lieu==='A'&&E.debut){E.debut+=dt;E.az=mix(LIEUX.A.az0,LIEUX.A.az,doux(clamp((E.debut-.6)/6,0,1)))}
  if(E.recadre){const f=1-Math.exp(-dt*11);E.az+=arcs(E.az,E.recadre[0])*f;E.pi+=(E.recadre[1]-E.pi)*f}else if(E.vers){const f=1-Math.exp(-dt*1.6);E.az+=arcs(E.az,E.vers[0])*f;E.pi+=(E.vers[1]-E.pi)*f}
  if(gros())produit(dt);else E.zoom+=(E.zc-E.zoom)*(1-Math.exp(-dt*10));const f0=mix(fov(E.lieu),E.cFov,E.cK)/(E.tenu?1:E.zoom),f=PH()?mix(f0,Math.min(f0*1.6,92),E.vo):f0;E.fb=f0;if(Math.abs(f-cam.fov)>.001){cam.fov=f;cam.updateProjectionMatrix()}
  const G=gros();if(!G){if(!E.recadre)borne()}else if(E.cK)E.pi=mix(E.pi,E.cPi,E.cK);if(E.large===E.lieu&&U.mL.value<1)U.mL.value=Math.min(1,U.mL.value+dt/.4);const t=U.tps.value,r=calme?0:gros()?.35:1;vise(G?oeil:VU[E.lieu].p,E.az+Math.sin(t*.31)*.16*r,E.pi+Math.sin(t*.43)*.10*r);
  if(E.lieu==='C'&&E.sacC){E.sacA=Math.min(1,E.sacA+dt/.5);U.a4.value=ss(0,1,E.sacA)}}
 const tenu=actifs.length?Math.max(...actifs.map(a=>doux(a.t))):0;U.bl.value=tenu*.030;U.dim.value=1-tenu*.42;
 if(E.tenu&&!doigts.size){const f=Math.exp(-dt*2.2);E.yaw+=E.vy*dt;E.pitch=clamp(E.pitch+E.vp*dt,-1.75,1.65);E.vy*=f;E.vp*=f;if(E.pc!==undefined){E.pitch+=(E.pc-E.pitch)*(1-Math.exp(-dt*4));if(Math.abs(E.pc-E.pitch)<.002)E.pc=undefined}}
 for(const a of[...actifs])place(a,dt);effets(dt);etiquettes();
 U.iP.value.copy(cam.projectionMatrixInverse);U.iV.value.copy(cam.matrixWorld);
 for(const p of pts){v4.copy(p.p).project(cam);const x=(v4.x+1)/2*W,y=(1-v4.y)/2*H,ok=v4.z<1&&x>12&&x<W-12;p.b.classList.toggle('g',x>W*.66);p.b.style.transform=x>W*.66?`translate(${x+22}px,${y}px) translateX(-100%) translateX(22px)`:`translate(${x}px,${y}px)`;p.b.style.opacity=ok?1:0;p.b.style.pointerEvents=ok?'':'none'}}
function dessine(){const m=marche;if(m||!gros())ecran.visible=false;ciel.visible=!m&&!(ecran.visible&&CU.op.value>=1);lisse.visible=!!m;if(ecran.visible){R.setRenderTarget(CT);R.render(SC,cam);R.setRenderTarget(null)}
 if(m){const i=m.i||0,st=nuit(vues.get(deP(m.n))?.x),s=st&&st!==m.v[i]&&st!==m.v[i+1]?st:null,b=m.v[i+2]||(m.v[i-1]===s?null:s),a=m.v[i-1]||(b===s?null:s);peindre(m.v[i],CA);peindre(m.v[i+1],CB);const plein=QM>.95;if(a&&plein)peindre(a,CC);if(b&&plein)peindre(b,CD);MU.nc.value.set(a&&plein?1:0,b&&plein?1:0,0);MU.k.value=m.k||0;R.setRenderTarget(CM);R.render(SM,cam);R.setRenderTarget(CN);R.render(SN,cam)}R.setRenderTarget(null);R.setClearColor(0x0b0a09,1);R.render(S,cam)}
let pair=0,vif=0,lM=0,nM=0,lG=0,nG=0;
function boucle(t){requestAnimationFrame(boucle);if(document.hidden){av=t;return}
 // au repos sur téléphone : une image sur deux suffit, l'appareil ne chauffe pas
 if(marche||doigts.size||E.occupe||actifs.length||E.vo!==E.voC||E.lieu==='A'&&!E.arrive||E.phR!=null||E.mG>0&&E.mG<1||E.retour!=null||animes.size||Math.abs(E.va)+Math.abs(E.vph)+Math.abs(E.vaz)+Math.abs(E.vpi)>.5)vif=t;if(LEGER&&t-vif>900&&(++pair&1))return;
 const brut=t-av,dt=Math.min(.05,brut/1000||0);
 if(marche&&av){lM+=brut;nM++}else if(nM>=20){if(lM/nM>19.5&&QM>.8){QM=Math.max(.8,QM*.86);tailleM()}lM=nM=0}
 if(!marche&&av&&ecran.visible&&t-vif<200){lG+=brut;if(++nG>=40){if(lG/nG>19.5&&QG>.95){QG=Math.max(.95,QG*.86);tailleG()}lG=nG=0}}
 else if(av&&!marche&&t-vif<900){lent=lent*.95+brut*.05;if(lent>26&&dpr>1.25&&t>4000){dpr=Math.max(1.25,dpr-.25);R.setPixelRatio(dpr);taille();lent=17}}
 av=t;etape(dt);dessine()}
// ---------- ouverture
// tous les calculs de l'image sont préparés derrière l'écran de chargement : la première marche ne bloque pas
function amorce(){const v=vues.get(deP(E.lieu))?.x||vues.get(E.lieu)?.x;if(!v)return;peindre(v,CA);peindre(v,CB);MU.nc.value.set(0,0,0);ciel.visible=false;lisse.visible=ecran.visible=true;CU.op.value=.001;CU.el.value.set(0,6,3);CU.lay.value.set(0,0,.5);R.setRenderTarget(CT);R.render(SC,cam);R.setRenderTarget(CM);R.render(SM,cam);R.setRenderTarget(CN);R.render(SN,cam);R.setRenderTarget(null);R.render(S,cam);ecran.visible=false;R.compileAsync(S,cam).catch(()=>{})}
addEventListener('resize',()=>{taille();V.mesure()});
await MeshoptDecoder.ready;pas();
// arrivée directe sur un lieu ou un produit (/boutique#parfum-sukha), ou retour du paiement (/boutique?merci=1)
E.merci=new URLSearchParams(location.search).has('merci');let D0=E.merci?'C':dest();const N0=PRODUITS[D0]?.tenu?'O':VU[D0]?D0:'A';
if(E.merci){E.sac.push('merci');history.replaceState({},'','/boutique#comptoir')}
try{sessionStorage.setItem('fysu:xp','boutique')}catch{}
const v0=vue(N0);v0.then(pas);await Promise.race([charge,pause(4000)]);textes();const x0=await v0;W=innerWidth;H=innerHeight;cam.aspect=W/H;pose(N0,x0);if(N0==='A')E.az=LIEUX.A.az0;taille();etape(0);amorce();dessine();pas();ui(N0);
charge.then(()=>{textes();if(route)barre(ensuite||route);if(!marche&&!E.occupe&&!V.ouvert)ui(E.lieu)});
$('load').classList.add('fin');setTimeout(()=>$('load').remove(),1400);cv.focus?.({preventScroll:true});
if(E.merci){E.vers=[74,-9];aide('thanks');E.merci=false}
if(PRODUITS[D0]?.tenu)prendre(D0);
self.__v={E,V,jours,T,R,S,sol,sol2,modele,lumiere,site,vue,sac,musique,suite,vaporise,emballe,anime,US,GRI,tour,get GA(){return GA},CU,cran,ecran,CT,face,CA,etape,draw:dessine,run:(s,p=1/30)=>{for(let i=0;i<s/p;i++)etape(p)},aller,versLieu,retour,prendre,reposer,voir,faire,agir,touche,cam,taille,U,suites,vues,cadreP,parcours,noms,get marche(){return marche},get route(){return route}};
if(!self.__manual)requestAnimationFrame(boucle);
// un téléphone peut reprendre la mémoire graphique quand la page passe en arrière-plan : on rouvre au même endroit
let perdu=false;R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();perdu=true;if(!document.hidden)recharge()});
document.addEventListener('visibilitychange',()=>{if(perdu&&!document.hidden)recharge()});
function recharge(){let n=0;try{const t=+sessionStorage.getItem('fysu:perdu')||0;n=Date.now()-t<20000;sessionStorage.setItem('fysu:perdu',Date.now())}catch{}if(!n)location.reload()}
// le reste de la boutique se télécharge en fond, sans gêner la marche
if(!self.__manual||self.__pre)avance(true,{libre:()=>!marche&&!route});
