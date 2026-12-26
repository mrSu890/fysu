// Résidence FYSU, visite complète. Repère : x largeur, y profondeur (0 côté arrivée, 24 côté lac), z hauteur, en mètres.
// Dans three.js : X = x, Y = z, Z = -y. Toute la lumière est précalculée, pour le jour et pour le soir. Chaque partie du bâtiment se charge quand on s'en approche.
import * as T from '/residencies/maison/three.module.min.js';
/* ---------- plans des cinq niveaux ---------- */
const {NIV,plan}=(()=>{// x de gauche à droite, y depuis la façade du lac, en mètres ; les images sont le modèle 3D vu de dessus, plafonds ôtés
const NIV=[
{n:'Sous-sol',s:'Les bains, le cinéma, le bowling et tout le staff',r:[
 ['Gym : force, cardio et parquet de yoga',0,0,11.4,9,'v'],['Piscine intérieure, 11 × 4 m',11.4,0,28.2,9,'e'],['Onsen, bassin chaud et bain froid',28.2,0,36,9,'e'],['Sauna, tout en hinoki',36,0,42,4.5,'h'],['Hammam, carreaux céladon',36,4.5,42,9,'c'],
 ['Caves privées, une par suite',0,9,7.4,13.8,'v'],['Passage de la gym',7.4,9,9.4,13.8,'g'],['Barbier et coiffeur',9.4,9,16.8,13.8,'v'],['Vestiaires et douches, femmes',16.8,9,23.4,13.8,'w'],['Vestiaires et douches, hommes',23.4,9,30,13.8,'w'],['Escalier des bains',30,9,33.6,13.8,'n'],['Repos des bains, pierre de lave et transats',33.6,9,42,13.8,'v'],
 ['Couloir',0,13.8,42,16.2,'g'],['Foyer et bar',16.8,16.2,25.2,23.4,'v'],['Escalier',11.4,16.2,14.1,24,'n'],['Deux ascenseurs',14.1,16.2,16.8,21.8,'n'],['Cinéma et conférences, 24 places',16.8,23.4,25.2,31.5,'v'],['Salle d’écoute',11.4,24,16.8,31.5,'v'],['Sas de la salle d’écoute',14.1,22.05,16.8,24,'n'],['Bowling, trois pistes',25.2,16.2,33.6,31.5,'v'],
 ['Cuisine de préparation',0,16.2,11.4,24,'t'],['Vestiaire du staff, femmes',0,24,4.95,27.2,'t'],['Vestiaire du staff, hommes',4.95,24,9.9,27.2,'t'],['Cantine et repos du staff, sous une verrière',0,27.2,9.9,31.5,'v'],['Couloirs du staff',9.9,31.5,35.2,33,'g'],['Buanderie du bâtiment',35.2,20.1,42,27.6,'t'],['Local technique : ballons, pompes de la piscine',35.2,27.6,42,31.5,'t'],['Escalier de service et monte-charge',36,16.2,42,20.1,'n']]},
{n:'Rez-de-chaussée',s:'Recevoir, lire, manger, boire le thé, travailler',r:[
 ['Salon de cérémonie du thé',0,0,7.2,9,'v'],['Bibliothèque',7.2,0,16.8,11,'v'],['Salon zen : l’arbre, l’eau, trois salons creusés',16.8,0,30,13.8,'v'],['Attente des soins, verre céladon',30,0,35.4,9,'c'],['Cabine de soins 1',35.4,0,42,4.5,'v'],['Cabine de soins 2',35.4,4.5,42,9,'v'],
 ['Préparation du thé',0,9,2.8,14.4,'w'],['Jardin d’entrée du thé',2.8,9,7.2,14.4,'j'],['Toilettes femmes',9.05,11,12.4,14.4,'w'],['Toilettes PMR',12.4,11,14.2,14.4,'w'],['Toilettes hommes',14.2,11,16.8,14.4,'w'],['Escalier des bains',30,9,33.6,13.8,'n'],['Salon de jeux : billard, échecs, cartes',33.6,9,42,13.8,'v'],
 ['Couloir',0,14.4,16.8,16.2,'g'],['Cuisine ouverte du restaurant',0,16.2,3.9,24,'w'],['Restaurant omakase, 16 places',3.9,16.2,11.4,24,'c'],['Escalier',11.4,16.2,14.1,24,'n'],['Deux ascenseurs',14.1,16.2,16.8,21.8,'n'],['Lobby et réception',16.8,13.8,25.2,24,'v'],['Alcôve des clés et bureau d’accueil',25.2,16.2,28.2,24,'w'],['Espace de travail',28.2,16.2,36,24,'v'],['Salle de réunion',28.2,16.2,31.05,19.65,'w'],['Livraisons et escalier de service',36,16.2,42,24,'n'],['Couloir',25.2,13.8,42,16.2,'g'],['Terrasse du lac',-.4,-2,42.4,0,'b'],['Pont du jardin creusé',19.6,-7,26.4,-2,'b']]},
{n:'Premier étage',s:'Sept suites',r:[
 ...[0,1,2,3,4].map(i=>['Suite '+(i+1),8.4*i,0,8.4*i+8.4,13.8,'s']),['Couloir',0,13.8,16.8,16.2,'g'],['Galerie autour du grand arbre',16.8,13.8,25.2,24,'v'],['Couloir',25.2,13.8,42,16.2,'g'],['Suite 6, côté forêt',.3,16.2,11.1,24,'q'],['Escalier',11.4,16.2,14.1,24,'n'],['Deux ascenseurs',14.1,16.2,16.8,21.8,'n'],['Suite 7, côté forêt',25.2,16.2,42,24,'q'],['Escalier de service et monte-charge',36,16.2,42,20.1,'n']]},
{n:'Deuxième étage',s:'Six suites et le jardin zen',r:[
 ...[0,1,2,3,4].map(i=>['Suite '+(i+8),8.4*i,0,8.4*i+8.4,13.8,'s']),['Couloir',0,13.8,42,16.2,'g'],['Jardin japonais zen, à ciel ouvert',0,16.2,11.4,24,'z'],['Escalier',11.4,16.2,14.1,24,'n'],['Deux ascenseurs',14.1,16.2,16.8,21.8,'n'],['Palier vitré des ascenseurs',16.8,16.2,19,21.4,'g'],['Terrasse plantée, à ciel ouvert',19,16.2,25.2,24,'j'],['Suite 13, côté forêt',25.2,16.2,42,24,'q'],['Escalier de service et monte-charge',36,16.2,42,20.1,'n']]},
{n:'Troisième étage',s:'Deux grandes suites, deux suites',r:[
 ['Grande suite 1, avec patio',0,0,17.4,13.8,'p'],['Suite 14',17.4,0,24.6,13.8,'s'],['Grande suite 2, avec patio',24.6,0,42,13.8,'p'],
 ['Couloir',0,13.8,42,16.2,'g'],['Escalier',11.4,16.2,14.1,24,'n'],['Deux ascenseurs',14.1,16.2,16.8,21.8,'n'],['Palier vitré des ascenseurs',16.8,16.2,19,21.4,'g'],['Suite 15, côté forêt',25.2,16.2,42,24,'q'],['Escalier de service et monte-charge',36,16.2,42,20.1,'n']]}];
const K_={bo:'#7a5236',cu:'#1c1b1a',co:'#a4643a',ec:'#d8cfbf',pi:'#8f8a81',no:'#0e0d0c',ce:'#b4d9c8',ea:'#5f9a97',ve:'#5c7a45',or:'#b98a4a',me:'#5a5f62'};
const R=(x,y,w,h,f,o='')=>`<rect x="${x.toFixed(3)}" y="${y.toFixed(3)}" width="${w.toFixed(3)}" height="${h.toFixed(3)}" fill="${f}" ${o}/>`,C=(x,y,r,f,o='')=>`<circle cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${r}" fill="${f}" ${o}/>`,LG=(d,c='#0e0d0c',w=.05,o='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${o}/>`;
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const FAUX=/^(Escalier de service|Livraisons)/,CAD=[[-7,33.7],[-7,28],[-1,24.5],[-1,24.5],[-1,24.5]],DEF=[-1,-4,-1,-1,-1];
function plan(k){const F=NIV[k],[y0,y1]=CAD[k];let h=`<image href="img/p${k}.jpg" x="-.5" y="${y0}" width="43" height="${y1-y0}" preserveAspectRatio="none"/>`;
 for(const[n,a,b,c,d]of F.r)if(FAUX.test(n))h+=R(a+.12,b+.12,c-a-.24,d-b-.24,'#1b1917','stroke="#3b352f" stroke-width=".06"');
 const D={'Salon zen':[19.2,3.4],'Lobby':[18.6,15.4],'Bibliothèque':[15.2,6.6],'Alcôve':[27.2,20.6],'Piscine':[24.6,7.2],'Allées':[7,11.33],'Restaurant':[9.1,20.1],'Cabine de soins 1':[36.6,2.7],'Cabine de soins 2':[36.6,6.3],'Cuisine ouverte':[3,20],'Cuisine de prép':[3,18.6],'Jardin d’entrée':[5.3,10],'Jardin japonais':[6.0,20.2],'Terrasse plantée':[21.9,17.2],'Terrasse du lac':[17,-.95],'Pont':[23.4,-3],'Galerie autour':[18.4,17.6],'Cinéma':[17.9,29.6],'Salle d’écoute':[12.6,30.2],'Sas':[15.5,23.0],'Bowling':[28.2,18.2],'Foyer':[18.4,20.6],'Barbier':[13.4,12.0],'Caves':[3.4,11.42],'Cantine':[4.3,28.1],'Couloirs du staff':[22,32.25],'Buanderie du':[36.6,21.4],'Local technique':[38.6,30.0],'Vestiaire du staff, f':[2.6,25.8],'Vestiaire du staff, h':[7.3,25.8],'Couloir des':[21,15],'Espace de travail':[32.0,19.4],'Salle de réunion':[30.5,16.95],'Attente':[32.4,6.1],'Salon de cérémonie':[1.2,8.3],'Gym':[5.4,6.2],'Onsen':[35.1,3.4],'Hammam':[37.3,6.8],'Repos':[35.2,12.3],'Jardin creusé':[40.4,-3],'Salon de jeux':[38.3,12.3],'Vestiaires et douches, femmes':[20.6,11.6],'Vestiaires et douches, hommes':[26.2,11.6]};
 F.r.forEach(([n,a,b,c,d,t],i)=>{let x=(a+c)/2,y=(b+d)/2;for(const q in D)if(n.startsWith(q))[x,y]=D[q];if(t=='s'){x=a+3.8;y=8.1}if(t=='q'){x=a+(a<1?5.0:8.0);y=a<1?19.0:18.3}if(t=='p'){x=a+5.9;y=7.0}if(n.startsWith('Entrée privée'))return;h+=C(x,y,.80,'#12110f','opacity=".88"')+`<text x="${x}" y="${y+.36}">${i+1}</text>`});
 return `<svg viewBox="-.5 ${y0} 43 ${y1-y0}" role="img" aria-label="Plan, ${F.n}">${h}</svg>`}
// plan du quartier
function quartier(){const P=Math.PI;let h=R(0,0,210,150,'#3c4a35')+`<path d="M0 0H210V26C180 34 150 22 118 29S50 40 0 27Z" fill="#46706f"/><path d="M0 27C50 40 86 36 118 29S180 34 210 26" fill="none" stroke="#83aaa2" stroke-width=".8"/>`;
 const ch=(d,w=2.2)=>`<path d="${d}" fill="none" stroke="#8d8573" stroke-width="${w}" stroke-linecap="round"/>`;h+=ch('M0 118C40 108 70 122 106 112S170 118 210 104',3.4)+ch('M106 112V93')+ch('M106 60C80 52 56 60 30 54M106 60C130 50 160 58 186 50')+ch('M30 54C24 74 34 92 40 110M186 50C190 74 176 92 172 112')+ch('M106 60V40',1.6);
 const bat=(x,y,r,s=1,moi)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">`+(moi?`<path d="M-21 -12H21V8.1H15V12H-21Z" fill="#171513" stroke="#b4d9c8" stroke-width=".9"/><rect x="-20" y="4.2" width="9" height="7" fill="#a39c8d"/><rect x="-1.6" y="4.4" width="5.6" height="7" fill="#5c7a45"/>`:`<path d="M-17 -10H17V6H8V10H-17Z" fill="#26221e" stroke="#0f0e0d" stroke-width=".6"/><rect x="-14" y="-7" width="12" height="7" fill="#46543a"/>`)+`<path d="M-17 -11.4H17" stroke="#d8b98a" stroke-width=".7"/></g>`;
 const B=[[106,76,0,1,1],[42,78,-9,.95],[170,80,8,.95],[30,134,6,.85],[84,138,-4,.8],[140,136,5,.85],[188,134,-6,.75]];
 let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;const pts=[];for(let i=0;i<900;i++){const x=rnd()*210,y=32+rnd()*118;if(B.some(([a,b,,s,m])=>Math.abs(x-a)<(m?25:21)*s&&Math.abs(y-b)<(m?16:14)*s))continue;const f=(X,Y)=>Math.hypot(x-X,y-Y);if(Math.abs(y-(112+5*Math.sin(x/28)))<5)continue;if(y<37)continue;if(pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[2]*.95))continue;pts.push([x,y,2.2+2.6*rnd()])}
 h+=pts.sort((a,b)=>a[1]-b[1]).map(([x,y,q],i)=>C(x+.7,y+.9,q,'#1d2619','opacity=".5"')+C(x,y,q,['#50683f','#5c7a45','#48603a','#6d7f45','#86703a'][i%11==0?4:i%4])+C(x-q*.25,y-q*.25,q*.5,'#7f9c5c','opacity=".45"')).join('');
 h+=B.map(b=>bat(...b)).join('')+`<g class="q"><text x="106" y="99">Résidence FYSU</text><text x="106" y="14">Le lac</text></g>`;return `<svg viewBox="0 0 210 150" role="img" aria-label="Plan du quartier : la résidence dans un parc boisé, entourée de bâtiments bas du même esprit, au bord du lac">${h}</svg>`}
const aire=r=>/^Suite (7|13|15),/.test(r[0])?107:r[0]=='Espace de travail'?51:(r[3]-r[1])*(r[4]-r[2]);

return{NIV,plan}})();
const $=i=>document.getElementById(i),coarse=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion:reduce)').matches,EYE=1.58;
const canvas=$('c');let R;
try{R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){$('lt').textContent='La 3D ne peut pas s’afficher sur cet appareil.';throw e}
R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=3.0;R.outputColorSpace=T.SRGBColorSpace;
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );','color = agxDefaultContrastApprox( color ); color = pow( max( color, 0. ), vec3( 1.18 ) ); { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = l + 1.16 * ( color - l ); }');
let quality=coarse?1.5:2;
const scene=new T.Scene();scene.background=new T.Color(0x0b0b0a);
const cam=new T.PerspectiveCamera(66,1,.04,90);cam.rotation.order='YXZ';
const prog=p=>$('bar').firstChild.style.width=Math.round(p*100)+'%';
const TL=new T.TextureLoader(),aniso=Math.min(8,R.capabilities.getMaxAnisotropy());
const tex=(f,srgb,rep=true)=>TL.loadAsync(f).then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t});
const v3=a=>new T.Vector3(a[0],a[2],-a[1]);
const U={mx:{value:0},LMX:{value:10},time:{value:0}};
const EM={celv:[.50,.25],celm:[.46,.22],ledg:[5.5,6.5],ledr:[1.,1.2],ledw2:[6.5,7.5],opa:[1.5,1.9],panfond:[1.35,1.45],toilel:[.8,.5],toileo:[.46,.40],led:[16,15],ledk:[9,13],ledc:[5,5.5],ledw:[9,12],ledb:[6,30],omb:[1.6,2.4],spot:[14,12],bulb:[14,20],cel:[.085,.045],celb:[.24,.16],celd:[.9,.8],celp:[.05,.03],opal:[4,8],amb:[.26,.30],flamme:[9,14],halo:[1.2,1.5],ecran:[1.9,1.5]};
const SOLS=new Set(['plank','lava','dalle','carr','piste','sol','plk','lavp','solc','granitp']),NOIRS=new Set(['sol','piste','solc','granitp']);
let META;                                  // zones, obstacles, sols, portes, passages
const NOMS=['Sous-sol','Rez-de-chaussée','Premier étage','Deuxième étage','Troisième étage'];

/* ---------- réflexions planes : sol satiné, eau, miroirs ---------- */
const mkRT=mip=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter,samples:mip?0:2});
const mirU={tMir:{value:null},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0},fY:{value:0}},rtF=mkRT(true),rtM=mkRT(false),vcam=new T.PerspectiveCamera(),_p=new T.Plane(),_q=new T.Vector4(),_c4=new T.Vector4();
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
const E={};let emis=[];
function patch(m,z,o){
  m.dithering=true;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{gZ:{value:new T.Vector2(1,1)}},z,U,o.L,o.floor?mirU:{},o.mir||{});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
varying vec3 vWP;${o.e?'attribute vec3 aJ;attribute vec3 aS;uniform float mx;varying vec3 vE;':''}${o.lm?'attribute vec2 aL;varying vec2 vL;':''}`)
     .replace('#include <project_vertex>',`#include <project_vertex>
vWP=(modelMatrix*vec4(transformed,1.)).xyz;${o.e?'vE=mix(aJ*aJ*aJ,aS*aS*aS,mx);':''}${o.lm?'vL=aL;':''}`);
    let f=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;uniform vec3 bLo,bHi,bC;uniform float mx,LMX,time;uniform vec2 gZ;${o.e?'varying vec3 vE;':''}${o.lm?'varying vec2 vL;uniform sampler2D tJ,tS;':''}
${o.floor||o.mir?'uniform sampler2D tMir;uniform mat4 mMir;uniform float uMir,uLod;':''}${o.floor?'uniform float fY;':''}`);
    f=f.replace('#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',`reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
      { vec3 P=clamp(vWP,bLo+.01,bHi-.01);vec3 a=(bHi-P)/reflectVec,b=(bLo-P)/reflectVec,c=max(a,b);float d=min(min(c.x,c.y),c.z);reflectVec=normalize(P+reflectVec*d-bC); }`));
    f=f.replace('#include <lights_fragment_maps>',`
      vec3 bE=vec3(0.);float so=1.;
      ${o.lm?'{vec3 a=texture2D(tJ,vL).rgb,b=texture2D(tS,vL).rgb;bE=mix(a*a*a,b*b*b,mx)*LMX;}':''}
      ${o.e?'bE=vE*LMX;':''}
      bE*=mix(gZ.x,gZ.y,mx);irradiance+=bE*PI;
      ${o.lm||o.e?'so=clamp(dot(bE,vec3(.33))/'+(o.metal?'.05':'.10')+(o.metal?',.55,1.);':',.12,1.);'):''}
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        radiance+=so*getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
      #endif`);
    if(o.floor)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec2 uv=q.xy/q.w;float D=length(vViewPosition);
        vec3 acc=vec3(0.);float w=0.;float st=.030*clamp(3./D,.35,1.8)*(roughnessFactor*2.2);
        for(int i=-7;i<=7;i++){float k=float(i)*.62;float g=exp(-k*k/7.);acc+=g*textureLod(tMir,uv+vec2((mod(float(i)+8.,2.)-.5)*st*.35,k*st),uLod+1.2).rgb;w+=g;}
        float c=saturate(dot(normalize(vViewPosition),normal));float fr=${o.noir?'.045+.80*pow(1.-c,4.0)':'.030+.42*pow(1.-c,4.4)'};
        outgoingLight=mix(outgoingLight,totalDiffuse*(1.-fr*.6)+acc/w*fr,uMir*step(abs(vWP.y-fY),.03)); }
      #include <opaque_fragment>`);
    if(o.mir&&!o.water)f=f.replace('#include <opaque_fragment>',`
      { vec4 q=mMir*vec4(vWP,1.);vec3 r=texture2D(tMir,q.xy/q.w).rgb*vec3(${o.tint});outgoingLight=mix(outgoingLight,r,uMir); }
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
  m.customProgramCacheKey=()=>[o.e,o.lm,o.floor,o.noir,!!o.mir,o.water,o.clear,o.metal,o.tint].join();return m;
}
const nv=a=>new T.Vector2(a,a),C=c=>new T.Color(c[0],c[1],c[2]);
const ambre=()=>{const u={mx:U.mx,k:{value:new T.Color()}};emis.push([u.k.value,[1,1,1],EM.amb,1]);
  return new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 vU;varying vec3 n,p;void main(){vU=uv;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=-q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader:'varying vec2 vU;varying vec3 n,p;uniform vec3 k;void main(){float w=fwidth(vU.x),f=sin(fract(vU.x)*3.14159);float r=mix(.30+pow(max(f,0.),1.7)*.80,.72,clamp(w*2.2-.35,0.,1.));float g=exp(-3.4*vU.y)+.70*exp(-4.2*(1.-vU.y))+.16,t=g*r;vec3 c=mix(vec3(1.,.17,.012),vec3(1.,.36,.055),clamp(t,0.,1.))*t*k;float fr=.04+.6*pow(1.-abs(dot(normalize(n),normalize(p))),5.);gl_FragColor=vec4(c+fr*.05*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})};
function material(n,g,D,mir,z,L){
  if(n=='amb')return ambre();
  const d=D[n],o={e:!!g.ej,lm:!!g.l,metal:d.metal,L},two=['curt','leaf','cera','band','linen','l_shade','abat','moq','brass','bronze','voile','wool','soie1','soie2','soie3','soie4','ardoise','bille4','omb','abj','voilec','drapb'].includes(n)?T.DoubleSide:T.FrontSide;
  if(d.smoke){const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d'),im=x.createImageData(64,256);for(let j=0;j<256;j++)for(let i=0;i<64;i++){const a=Math.sin(i/63*Math.PI)**1.6*(j/255)**1.4;im.data.set([225,220,212,a*62],(j*64+i)*4)}x.putImageData(im,0,0);return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,side:T.DoubleSide,color:0x777570})}
  if(d.ink)return new T.MeshBasicMaterial({color:0x080807,alphaMap:E[d.ink],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  if(d.glass){
    if(d.glass=='water'){o.mir=mir;o.water=true;return patch(new T.MeshStandardMaterial({color:0x223330,roughness:.05,transparent:true,depthWrite:false}),z,o)}
    if(d.glass=='gel')return patch(new T.MeshStandardMaterial({color:C(d.c),roughness:.12,transparent:true,opacity:.88,emissive:C(d.c),emissiveIntensity:n=='verreg'?.30:.10}),z,o);
    o.clear=d.glass=='pane'?.75:1.1;return patch(new T.MeshStandardMaterial({color:0xffffff,roughness:.03,transparent:true,opacity:d.glass=='pane'?.012:.07,depthWrite:false,side:d.glass=='pane'?T.DoubleSide:T.FrontSide}),z,o);
  }
  if(d.ek&&!d.t){const m=new T.MeshBasicMaterial({color:0xffffff});emis.push([m.color,d.e,EM[d.ek],1]);return m}
  const p={roughness:d.r,metalness:d.metal||0,side:two,color:C(d.c)};
  if(d.t)p.map=E[d.t];if(d.n&&d.ns){p.normalMap=E[d.n];p.normalScale=nv(d.ns)}
  if(d.vc){p.vertexColors=true;p.color.multiplyScalar(1.5)}
  if(d.metal)p.envMapIntensity=n=='laim'?1.9:1.25;else if(d.coat)p.envMapIntensity=1+.7*d.coat;
  if(d.mirror){o.mir=mir;o.tint=d.c.map(c=>(c*1.12).toFixed(3)).join();return patch(new T.MeshStandardMaterial({color:C(d.c),metalness:1,roughness:.03}),z,o)}
  if(SOLS.has(n)){o.floor=(g.k=='q'||n=='sol')&&!/^d:.*:[0-8]$/.test(g.v);o.noir=NOIRS.has(n)}
  const m=new T.MeshStandardMaterial(p);
  if(d.ek){m.emissive=new T.Color(1,1,1);m.emissiveMap=E[d.t];if(n=='cel'||n=='celb'||n=='celp')m.color.set(0xffffff);emis.push([m.emissive,d.t=='celg'?[1,1,.86]:d.e,EM[d.ek],1])}
  return patch(m,z,o);
}


/* ---------- parties du bâtiment ---------- */
const mods={},cache={},MAXI=coarse?5:12;let sky,DEFENV=null,horloge=0;
async function fichier(f,suivi){
  if(cache[f])return cache[f];
  return cache[f]=(async()=>{
    const r=await fetch('m/'+f+'.bin');if(!r.ok)throw Error(f+' '+r.status);let t;
    if(suivi){const rd=r.body.getReader(),ch=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;suivi(n)}t=await new Blob(ch).arrayBuffer()}else t=await r.arrayBuffer();
    const hl=new DataView(t).getUint32(0,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(t,4,hl)));for(const k of['mousse','herbe'])if(j.mt[k])Object.assign(j.mt[k],{t:'mousse',n:'grav_n',ns:1.1,c:[.80,.74,.66]});
    const buf=await new Response(new Blob([new Uint8Array(t,4+hl)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();t=null;
    const need=new Set();for(const g of j.g){const d=j.mt[g.m];if(d.t)need.add(d.t+'|1');if(d.n&&d.ns)need.add(d.n+'|0');if(d.ink)need.add(d.ink+'|2')}
    const [tJ,tS]=await Promise.all(['jour','soir'].map(m=>tex('m/'+f+'_'+m+'.jpg',false,false).then(t=>{t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t})));
    await Promise.all([...need].map(async s=>{const[n,k]=s.split('|');E[n]??=tex('t/'+n+(k=='2'?'.png':'.jpg'),k=='1',!/^(celg|ink|tapis|ecran|panf|toile)/.test(n)).then(t=>E[n]=t);await E[n]}));
    // géométries partagées entre deux suites identiques
    const A=(K,d)=>new K(buf,d[0],d[1]);
    for(const g of j.g){const G=new T.BufferGeometry(),s=A(Int16Array,g.p),n=A(Int8Array,g.n),X=new Float32Array(s.length),N=new Int8Array(n.length);
      for(let i=0;i<s.length;i+=3){X[i]=s[i]*g.s+g.c[0];X[i+1]=s[i+2]*g.s+g.c[2];X[i+2]=-(s[i+1]*g.s+g.c[1]);N[i]=n[i];N[i+1]=n[i+2];N[i+2]=-n[i+1]}
      G.setAttribute('position',new T.BufferAttribute(X,3));G.setAttribute('normal',new T.BufferAttribute(N,3,true));G.setAttribute('uv',new T.BufferAttribute(A(Float32Array,g.u),2));
      if(g.l)G.setAttribute('aL',new T.BufferAttribute(A(Uint16Array,g.l),2,true));
      if(g.ej){G.setAttribute('aJ',new T.BufferAttribute(A(Uint8Array,g.ej),3,true));G.setAttribute('aS',new T.BufferAttribute(A(Uint8Array,g.es),3,true))}
      if(g.vc){const s=A(Uint8Array,g.vc),f=new Float32Array(s.length);for(let i=0;i<s.length;i++)f[i]=(s[i]/255)**2;G.setAttribute('color',new T.BufferAttribute(f,3))}
      G.setIndex(new T.BufferAttribute(A(g.i4?Uint32Array:Uint16Array,g.i),1));G.computeBoundingSphere();g.G=G;g.N0=new T.Vector3(N[0],N[1],N[2]).normalize();if(j.mt[g.m].mirror||j.mt[g.m].glass=='water')G.computeBoundingBox()}
    j.LU={tJ:{value:tJ},tS:{value:tS}};j.n=0;return j;
  })().catch(e=>{delete cache[f];throw e});
}
const charge={};
function charger(id,suivi){// charge et pose une partie ; renvoie toujours la même promesse
  if(mods[id])return Promise.resolve(mods[id]);if(charge[id])return charge[id];
  const S=META.mods[id];
  return charge[id]=fichier(S.f,suivi).then(j=>{poser(id,S,j);delete charge[id];return mods[id]}).catch(e=>{delete charge[id];throw e});
}
const GAIN={};// pièces très sombres, légèrement relevées
function poser(id,S,j){
  const o=S.o,G=new T.Group();G.position.set(o[0],o[2],-o[1]);G.updateMatrixWorld(true);G.matrixAutoUpdate=false;G.updateMatrix();
  const D=new T.Group();D.position.copy(G.position);D.matrixAutoUpdate=false;D.updateMatrix();// les portes restent visibles des deux côtés du mur
  const M={id,j,G,D,f:S.f,sols:[],mir:[],emis:[],meshes:[],zu:[],zn:j.zn,env:{},t:++horloge,feuilles:{}};j.n++;
  for(const z of j.zn){let lo,hi,c;if(Array.isArray(z)){const[n,x0,y0,x1,y1,cc]=z;lo=[x0+o[0],y0+o[1],o[2]+(n=='Galerie'||n=='Entrée'||n=='Suite'?-.5:-.1)];hi=[x1+o[0],y1+o[1],o[2]+(/Balcon|Dehors|Patio|Terrasse/.test(n)?4:3)];c=[cc[0]+o[0],cc[1]+o[1],cc[2]+o[2]]}
    else{lo=[z.r[0]+o[0],z.r[1]+o[1],z.zz[0]+o[2]];hi=[z.r[2]+o[0],z.r[3]+o[1],(z.dehors?z.zz[1]+6:z.zz[1])+o[2]];c=[z.c[0]+o[0],z.c[1]+o[1],z.c[2]+o[2]]}
    const a=v3(lo),b=v3(hi);M.zu.push({bLo:{value:a.clone().min(b)},bHi:{value:a.clone().max(b)},bC:{value:v3(c)},gZ:{value:new T.Vector2(...[GAIN[Array.isArray(z)?z[0]:z.n]||1].flat().flatMap((g,i,l)=>l.length>1?[g]:[g,g]))}})}
  const sauve=emis;emis=M.emis;
  for(const g of j.g){
    if(S.v&&g.v&&!/^d:/.test(g.v)&&g.v!=S.v)continue;
    if(S.v=='X'&&/^d:sx/.test(g.v))continue;
    const d=j.mt[g.m],reflet=d.mirror||(d.glass=='water'&&g.k=='q'),mu={tMir:{value:rtM.texture},mMir:{value:new T.Matrix4()},uMir:{value:0},uLod:{value:0}};
    const m=new T.Mesh(g.G,material(g.m,g,j.mt,mu,M.zu[g.z],j.LU));m.matrixAutoUpdate=false;m.userData={z:g.z,n:g.m};
    if(m.material.isMeshStandardMaterial)m.material.envMap=DEFENV;
    if(m.material.transparent)m.renderOrder=d.glass=='gel'?1:d.glass=='solid'?3:d.ink?4:d.glass=='pane'?6:d.smoke?7:2;
    M.meshes.push(m);
    if(/^d:/.test(g.v)){let[,p,k]=g.v.split(':');if(p=='sx')p=id;else if(S.inst)p=id+'_'+p;(M.feuilles[p]??=[]).push([+k,m]);if(+k<9)m.userData.porte=p;const q=new T.Group();q.matrixAutoUpdate=false;q.add(m);D.add(q);q.userData.k=+k;q.userData.p=p;m.userData.piv=q;if(+k==9&&SOLS.has(g.m)&&g.k=='q')M.sols.push(m)}else{G.add(m);
      if(SOLS.has(g.m)&&(g.k=='q'||g.m=='sol'))M.sols.push(m);
      if(reflet){const c=g.G.boundingBox.getCenter(new T.Vector3()).add(G.position);M.mir.push({M:m,u:mu,P:c.clone(),N:g.N0,C:c,z:g.z})}}
  }
  emis=sauve;M.solid=M.meshes.filter(m=>!m.material.transparent&&m.userData.n!='spot');
  scene.add(G,D);G.updateMatrixWorld(true);D.updateMatrixWorld(true);mods[id]=M;lumiere(M,U.mx.value);for(const p in M.feuilles)poserPorte(p);file.push(...j.zn.map((_,i)=>[id,i]));dirty=4;menage();
}
function menage(){// garde en mémoire les parties les plus récentes
  const L=Object.values(mods).filter(m=>!['A','K','K2','F'].includes(m.id)&&!visibles.has(m.id)&&m.id!=ici.m).sort((a,b)=>a.t-b.t);
  while(Object.keys(mods).filter(m=>!/^(K2?|F|E)$/.test(m)).length>MAXI&&L.length)retirer(L.shift().id);
}
function retirer(id){const M=mods[id];if(!M)return;scene.remove(M.G,M.D);M.meshes.forEach(m=>m.material.dispose());for(const k in M.env)M.env[k].forEach(t=>t&&t.dispose());delete mods[id];
  if(--M.j.n<=0){M.j.g.forEach(g=>g.G.dispose());M.j.LU.tJ.value.dispose();M.j.LU.tS.value.dispose();delete cache[M.f]}for(const p in PT)if(PT[p].m.includes(id)){PT[p].k=PT[p].want=PT[p].ouvert?1:0}}
function lumiere(M,k){for(const[c,e,v]of M.emis){const a=v[0]*(1-k)+v[1]*k,w=[1.058,1.12,1.31].map((x,i)=>x*(1-k)+[1.17,1.36,1.85][i]*k);c.setRGB(e[0]*a*w[0],e[1]*a*w[1],e[2]*a*w[2])}}
function setMix(k){U.mx.value=k;for(const i in mods)lumiere(mods[i],k);dirty=Math.max(dirty,2)}
/* ---------- reflets d'ambiance : une pièce capturée à la fois ---------- */
let pm;const file=[];
function sonde(id,i){// capture une pièce, une fois par ambiance
  const M=mods[id];if(!M)return;const k=want,E_=M.env[k]??=[];
  if(!E_[i]){pm??=new T.PMREMGenerator(R);const vis=[];for(const q in mods){vis.push([mods[q].G,mods[q].G.visible]);mods[q].G.visible=q==id;for(const d of mods[q].D.children){vis.push([d,d.visible]);d.visible=!!PT[d.userData.p]?.m.includes(id)}}
    const rt=new T.WebGLCubeRenderTarget(coarse?96:128,{type:T.HalfFloatType,generateMipmaps:false}),cc=new T.CubeCamera(.05,60,rt),keep=U.mx.value;setMix(k);cc.position.copy(M.zu[i].bC.value);scene.add(cc);cc.updateMatrixWorld(true);const um=mirU.uMir.value;mirU.uMir.value=0;M.mir.forEach(m=>m.u.uMir.value=0);cc.update(R,scene);scene.remove(cc);mirU.uMir.value=um;const o=pm.fromCubemap(rt.texture);rt.dispose();E_[i]=o.texture;setMix(keep);vis.forEach(([g,v])=>g.visible=v)}
  for(const m of M.meshes)if(m.userData.z==i&&m.material.isMeshStandardMaterial)m.material.envMap=E_[i];
  DEFENV??=E_[i];dirty=Math.max(dirty,2);
}
const toutSonder=()=>{file.length=0;const L=[];for(const id in mods)mods[id].j.zn.forEach((_,i)=>L.push([id,i]));L.sort((a,b)=>(b[0]==ici.m)-(a[0]==ici.m));file.push(...L)};

/* ---------- portes ---------- */
const PT={};const ASC={asc:{lv:0,go:null,m:'K',cab:'cab',p:'asc'},bsc:{lv:0,go:null,m:'K2',cab:'K2_cab',p:'bsc'}},asc=ASC.asc,LIFT=Object.values(ASC),enRoute=()=>LIFT.some(q=>q.go);// deux ascenseurs, deux cabines
function initPortes(){for(const id in META.por){const p=META.por[id];PT[id]={...p,id,k:p.ouvert?1:0,want:p.ouvert?1:0,man:null,glisse:true,A:/^[ab]sc\d/.test(id)?ASC[id.slice(0,3)]:null,x:p.ax?(p.a+p.b)/2:p.p,y:p.ax?p.p:(p.a+p.b)/2}}}
const M4=new T.Matrix4(),M5=new T.Matrix4();
function poserPorte(id){const p=PT[id];if(!p)return;const e=p.k*p.k*(3-2*p.k);
  for(const m of p.m){const M=mods[m];if(!M||!M.feuilles[id])continue;const o=META.mods[m].o;
    for(const[k,f]of M.feuilles[id]){if(k==9)continue;const v=p.v[k]||p.v[0],g=v[2],q=f.userData.piv;
      if(p.glisse){const d=p.ouvert?(g?1:-1)*(p.b-p.a)*(1-e):(g?1:-1)*(v[1]-v[0])*.96*e;q.matrix.makeTranslation(p.ax?d:0,0,p.ax?0:-d)}
      else{const h=g?v[1]:v[0],hx=(p.ax?h:p.p)-o[0],hy=(p.ax?p.p:h)-o[1],s=(p.ax?1:-1)*(g?-1:1)*p.sens,a=s*e*1.5;q.matrix.makeTranslation(hx,0,-hy).multiply(M4.makeRotationY(a)).multiply(M5.makeTranslation(-hx,0,hy))}
      q.matrixWorldNeedsUpdate=true}
    M.D.updateMatrixWorld(true)}
}
const prete=p=>p.m.every(m=>mods[m])&&(!p.A||p.A.lv==p.lv&&!p.A.go);
function portes(dt){// ouverture à l'approche, fermeture derrière soi
  let att=null;
  for(const id in PT){const p=PT[id];const cb=LIFT.find(q=>q.cab==id);if(cb){p.want=cb.go?0:PT[cb.p+cb.lv].want;if(p.k!=p.want){p.k=Math.max(0,Math.min(1,p.k+Math.sign(p.want-p.k)*dt/.9));poserPorte(id);dirty=2}continue}
    if(p.verrou)continue;
    const d=p.lv==me.lv&&!me.saut?Math.hypot(p.x-me.x,p.y-me.y):99;
    if(d>3.6&&!p.ouvert)p.man=null;
    let w=p.man??(p.ouvert||d<1.75?1:d>2.6?0:p.want);if(p.A?.go)w=0;
    if(d<5&&!p.pre){p.pre=1;p.m.forEach(m=>charger(m).catch(()=>{p.pre=0}))}
    if(d>9)p.pre=0;
    if(p.A&&w&&!p.A.go&&p.A.lv!=p.lv&&d<9){p.A.lv=p.lv;cabine(META.z[p.lv],p.A)}
    if(w&&!prete(p)){if(d<2.2)att=p;w=0}
    p.want=w;if(p.k!=w){p.k=Math.max(0,Math.min(1,p.k+Math.sign(w-p.k)*dt/(p.glisse?.9:.75)));poserPorte(id);dirty=2}}
  $('att').textContent=att?'Chargement de la pièce…':'';
}
function cabine(z,q=asc){const K=mods[q.m];if(!K)return;for(const g of[K.G,K.D]){g.position.y=z;g.updateMatrix();g.updateMatrixWorld(true)}for(const u of K.zu){for(const n of['bLo','bHi','bC'])u[n].value.y+=z-(K.z0||0)}K.mir.forEach(m=>{m.C.y+=z-(K.z0||0);m.P.y+=z-(K.z0||0)});K.z0=z;dirty=2}

/* ---------- ce qui est visible depuis ici ---------- */
let visibles=new Set(),ici={m:'A',n:'',lv:1};const FR=new T.Frustum(),PM=new T.Matrix4(),BX=new T.Box3();
const VP=new T.Vector4();
const cadre=(x,f)=>{// emprise de la baie à l'écran, réduite à celle de la baie d'avant
  let a=9,b=-9,c=9,d=-9;for(let i=0;i<8;i++){VP.set(x[i&1?3:0],x[i&2?5:2],-x[i&4?4:1],1).applyMatrix4(PM);if(VP.w<.05)return f;const u=VP.x/VP.w,v=VP.y/VP.w;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}
  const r=[Math.max(a,f[0]),Math.min(b,f[1]),Math.max(c,f[2]),Math.min(d,f[3])];return r[0]<r[1]&&r[2]<r[3]?r:null};
const BR_=new T.Box3(new T.Vector3(21.2,.4,-11),new T.Vector3(25,3.6,-7.4));const TMP={};let bMat;function cachettes(V){// vantaux et cadres : visibles dès qu'une des deux pièces l'est ; un panneau sombre attend le vrai vantail
  for(const id in mods)for(const d of mods[id].D.children){const p=PT[d.userData.p];d.visible=p?p.m.some(m=>V.has(m)):V.has(id)}
  for(const id in PT){const p=PT[id];if(/cab$/.test(id))continue;const faut=p.m.some(m=>V.has(m))&&!p.m.some(m=>mods[m]?.feuilles[id]);let t=TMP[id];if(!faut){if(t)t.visible=false;continue}
    if(!t){bMat??=new T.MeshBasicMaterial({color:0x1a120c});const w=p.b-p.a,g=new T.BoxGeometry(p.ax?w:.05,p.h,p.ax?.05:w);t=TMP[id]=new T.Mesh(g,bMat);t.position.set(p.x,p.z+p.h/2,-p.y);scene.add(t)}t.visible=true}
}
function voir(){// de passage en passage, seulement si la baie est dans le champ et la porte ouverte
  FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const V=new Set([ici.m]);let front=[[ici.m,[-1.02,1.02,-1.02,1.02]]];
  for(let k=0;k<4&&front.length;k++){const nx=[];for(const[m,f]of front)for(const[a,b,x,id,vi]of META.pas){const o=a==m?b:b==m?a:null;if(!o||V.has(o)||!mods[o]||m=='A'&&x[2]-me.h>3&&!mods.Z)continue;
      if(id){const p=PT[id];if(!(p.k>0||vi))continue;if(p.A&&p.A.lv!=p.lv&&o==p.A.m)continue}
      BX.min.set(x[0]-.1,x[2],-x[4]-.1);BX.max.set(x[3]+.1,x[5],-x[1]+.1);const pr=BX.distanceToPoint(cam.position)<.6;if(!pr&&!FR.intersectsBox(BX))continue;const g=pr?f:cadre(x,f);if(!g||coarse&&k&&(g[1]-g[0])*(g[3]-g[2])<.012)continue;V.add(o);nx.push([o,g])}front=nx}
  if(mods.F&&ici.z&&ici.z.d&&/^[AR]$/.test(ici.m))V.add('F');
  if(ici.m=='A'&&me.lv==1&&mods.Z&&!V.has('Z')&&FR.intersectsBox(BR_))V.add('Z');// la branche qui passe par la fente appartient au salon zen : elle reste là
  visibles=V;cachettes(V);for(const id in mods){const v=V.has(id);if(mods[id].G.visible!=v)mods[id].G.visible=v;if(v)mods[id].t=++horloge}
}

/* ---------- déplacement ---------- */
const me={x:21,y:-15.4,yaw:0,pit:.15,h:0,lv:1,saut:0};
const X_=-1,Y_=-18,CS=.1,NX=440,NY=530,GR=[];const cx=i=>i*CS+X_+.05,cy=j=>j*CS+Y_+.05,id=(i,j)=>j*NX+i,ix=x=>Math.floor((x-X_)/CS),iy=y=>Math.floor((y-Y_)/CS);
function grilles(){for(let l=0;l<META.z.length;l++){const g=new Uint8Array(NX*NY),b=(r,m,v)=>{const a0=Math.max(0,Math.ceil((r[0]-m-X_)/CS-.5)),a1=Math.min(NX-1,Math.floor((r[2]+m-X_)/CS-.5)),b0=Math.max(0,Math.ceil((r[1]-m-Y_)/CS-.5)),b1=Math.min(NY-1,Math.floor((r[3]+m-Y_)/CS-.5));for(let j=b0;j<=b1;j++)for(let i=a0;i<=a1;i++)g[id(i,j)]=v};
    for(const z of META.zn)if(z.lv==l)b(z.r,.0,1);for(const p in PT)if(PT[p].lv==l&&!PT[p].verrou){const q=PT[p];b(q.ax?[q.a+.02,q.p-.42,q.b-.02,q.p+.42]:[q.p-.42,q.a+.02,q.p+.42,q.b-.02],0,1)}
    for(const p of META.pas)if(!p[3]&&!p[4]&&Math.abs(p[2][2]-META.z[l])<.5){const x=p[2];b([x[0],x[1]-.3,x[3],x[4]+.3],0,1)}
    for(const c of META.col[l])b(c,.20,0);GR[l]=g}}
const libre=(x,y,l=me.lv)=>{const i=ix(x),j=iy(y);return i>=0&&j>=0&&i<NX&&j<NY&&GR[l][id(i,j)]==1};
function sol(x,y,l=me.lv){let h=null;for(const s of META.sol[l]){const r=s.r;if(x>=r[0]&&x<r[2]&&y>=r[1]&&y<r[3])h=s.zz?s.zz[0]+(s.zz[1]-s.zz[0])*((s.ax?y-r[1]:x-r[0])/(s.ax?r[3]-r[1]:r[2]-r[0])):s.z}
  if(h!=null)return h;const z=zone(x,y,l);return z?z.z:META.z[l]}
const zone=(x,y,l=me.lv)=>META.zn.find(z=>z.lv==l&&x>=z.r[0]-.12&&x<z.r[2]+.12&&y>=z.r[1]-.12&&y<z.r[3]+.12);
function pres(x,y,must,l=me.lv){let b=-1,bd=1e9;const g=GR[l],i0=ix(x),j0=iy(y);for(let r=0;r<NX;r++){if(b>=0&&r*r*CS*CS>bd*1.3)break;for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i+=(Math.abs(j-j0)==r?1:Math.max(1,2*r))){if(i<0||j<0||i>=NX||j>=NY)continue;const k=id(i,j);if(g[k]&&(!must||must[k]<1e8)){const d=(cx(i)-x)**2+(cy(j)-y)**2;if(d<bd){bd=d;b=k}}}}return b}
const barre=(x,y)=>{for(const i in PT){const p=PT[i];if(p.lv!=me.lv||p.k>.55)continue;const u=p.ax?x:y,v=p.ax?y:x;if(u>p.a-.15&&u<p.b+.15&&Math.abs(v-p.p)<.34&&Math.abs(v-p.p)<Math.abs((p.ax?me.y:me.x)-p.p))return true}return false};
const ESC=[{x0:11.4,x1:14.1,y0:-.1,y1:1.55,xm:12.75,bas:0,haut:4},{x0:30,x1:33.6,y0:10.1,y1:11.25,xm:31.8,bas:0,haut:1}];
function etageSuivant(x0){// dans un escalier, on change de niveau en traversant le palier intermédiaire
  for(const e of ESC)if(me.x>e.x0&&me.x<e.x1&&me.y<e.y1&&me.y>e.y0){if(x0<=e.xm&&me.x>e.xm&&me.lv<e.haut){me.lv++;chgNiv()}else if(x0>e.xm&&me.x<=e.xm&&me.lv>e.bas){me.lv--;chgNiv()}}}
let cote=1,evite=0;function pas(dx,dy){const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.05));let mv=false;
  for(let i=0;i<n;i++){const x0=me.x,t=(a,b)=>libre(a,b)&&!barre(a,b)&&(me.x=a,me.y=b,mv=true),a=dx/n,b=dy/n,L=Math.hypot(a,b)||1,u=a/L,v=b/L,voie=(X,Y)=>[.1,.2,.3].every(e=>libre(X+u*e,Y+v*e));let ok=false;
    if(evite<=0||voie(me.x,me.y))ok=t(me.x+a,me.y+b);
    if(!ok&&evite<=0)for(const g of[.45,.8,1.15]){for(const s of[cote,-cote]){const c=Math.cos(g),q=Math.sin(g)*s,k=.35+.65*c;if(t(me.x+(a*c-b*q)*k,me.y+(a*q+b*c)*k)){cote=s;ok=true;break}}if(ok)break}
    // un obstacle qu'on peut contourner (l'arbre, le bassin, un meuble) : on cherche le côté le plus court et on longe ; un mur plein arrête
    if(!ok){let D_=9,S_=cote,Z_=0;const long=(s,z)=>{for(let d=.05;d<2.45;d+=.05){const r=Math.min(d,z),X=me.x-v*s*d-u*r,Y=me.y+u*s*d-v*r;if(!libre(X,Y)||barre(X,Y))return 9;if(voie(X,Y))return d}return 9};
      for(const s of[cote,-cote]){for(const z of[0,.16]){const d=long(s,z);if(d<D_-.02){D_=d;S_=s;Z_=z}}if(evite>0&&D_<9)break}
      if(D_<9){const w=L*(Z_?.6:.85);for(const r of Z_?[1,.5,0]:[0,.3,1])if(t(me.x-v*S_*w-u*w*r,me.y+u*S_*w-v*w*r)){ok=true;cote=S_;evite=12;break}}else evite=0}else evite--;
    if(!ok)(Math.abs(a)>1e-5&&t(me.x+a,me.y))||(Math.abs(b)>1e-5&&t(me.x,me.y+b));etageSuivant(x0)}return mv}
function chemin(x,y){
  const g=GR[me.lv],s=pres(me.x,me.y),D=new Float32Array(NX*NY).fill(1e9),pv=new Int32Array(NX*NY).fill(-1);D[s]=0;const bk=[[s]];
  for(let b=0;b<bk.length;b++)for(const k of bk[b]||[]){if(Math.floor(D[k]*4)<b)continue;const i=k%NX,j=Math.floor(k/NX);
    for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)if(a||c){const I=i+a,J=j+c;if(I<0||J<0||I>=NX||J>=NY)continue;const q=id(I,J);if(!g[q]||(a&&c&&!(g[id(I,j)]&&g[id(i,J)])))continue;const d=D[k]+(a&&c?1.4142:1);if(d<D[q]-1e-3){D[q]=d;pv[q]=k;const z=Math.floor(d*4);(bk[z]??=[]).push(q)}}}
  let e=pres(x,y,D);if(e<0)return[];const out=[];for(;e>=0;e=pv[e])out.push([cx(e%NX),cy(Math.floor(e/NX))]);out.reverse();
  const los=(a,b)=>{const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.05);for(let i=1;i<n;i++)if(!libre(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true};
  const r=[];let i=0;while(i<out.length-1){let k=i+1;for(let q=Math.min(out.length-1,i+90);q>i;q--)if(los(out[i],out[q])){k=q;break}r.push(out[k]);i=k}return r;
}
let path=[];
/* ---------- escalier et ascenseur ---------- */
function commandes(){const c=$('cmd'),z=ici.n;let h='';
  if(z=='Ascenseur'&&!enRoute())h='<span>Ascenseur</span>'+NOMS.map((n,i)=>`<button data-a="${i}" ${i==me.lv?'disabled':''}>${n}</button>`).join('');
  else if(/^Escalier/.test(z)){const e=ESC[z=='Escalier'?0:1];h='<span>'+z+'</span>'+(me.lv<e.haut?`<button data-e="1">Monter</button>`:'')+(me.lv>e.bas?`<button data-e="-1">Descendre</button>`:'')}
  if(c.dataset.h!=h){c.dataset.h=h;c.innerHTML=h;c.hidden=!h;$('hint').style.visibility=h?'hidden':''}}
$('cmd').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a!=null)monterA(+b.dataset.a);else if(ici.n!='Escalier')path=+b.dataset.e>0?[[31.0,14.5],[31.0,10.75],[32.7,10.75],[32.7,14.5],[31.8,14.55]]:[[32.7,14.5],[32.7,10.75],[31.0,10.75],[31.0,14.5],[31.8,14.55]];else if(+b.dataset.e>0)path=[[12.8,6.95],[12.1,6.7],[12.1,.9],[13.4,.9],[13.4,6.75],[12.8,6.95]];else path=[[12.8,6.95],[13.4,6.7],[13.4,.9],[12.1,.9],[12.1,6.75],[12.8,6.95]];b.blur();dirty=2};
const modAsc=l=>['M','A','A','C2','C3'][l];
function monterA(l){const q=ici.m=='K2'?ASC.bsc:asc;if(enRoute()||l==me.lv)return;path=[];q.go={de:META.z[me.lv],a:META.z[l],l,t:0,T:1.2+Math.abs(META.z[l]-META.z[me.lv])/3.2,p:charger(modAsc(l)).then(()=>q.go&&(q.go.ok=1)).catch(()=>q.go&&(q.go.ok=1))};commandes()}
function ascenseur(dt){for(const q of LIFT)if(q.go)course(dt,q)}
function course(dt,q){const g=q.go,p=PT[q.p+q.lv];if(p.k>0||PT[q.cab].k>0){dirty=2;return}
  g.t=Math.min(g.t+dt,g.ok?g.T:g.T*.8);const u=g.t/g.T,e=u*u*(3-2*u),z=g.de+(g.a-g.de)*e;me.h=z;cabine(z,q);dirty=2;if(u>=1){me.lv=q.lv=g.l;q.go=null;me.h=META.z[me.lv];chgNiv();toutSonder()}}

/* ---------- lieux ---------- */
const A=(x,y,u,v)=>Math.atan2(-(u-x),v-y);
const LX=[["Foyer", 0, 17.8, 8.7, 22.4, 3.0, -0.06, 1], ["Cinéma", 0, 17.8, -0.2, 22.4, -7.0, -0.04], ["Salle d’écoute", 0, 15.3, -0.7, 13.7, -7.0, -0.1], ["Bowling", 0, 28.6, 4.9, 29.6, -5.0, -0.08], ["Barbier et coiffeur", 0, 10.6, 11.6, 15.2, 14.4, -0.08], ["Piscine", 0, 13.2, 15.9, 23, 21.5, -0.1], ["Onsen", 0, 29.0, 17.2, 34, 22.6, -0.14], ["Sauna", 0, 36.7, 21.7, 41, 22.7, -0.12], ["Hammam", 0, 36.7, 17.2, 41, 16.8, -0.1], ["Repos", 0, 35.0, 14.2, 41, 12, -0.1], ["Gym", 0, 10.6, 16.4, 3, 22.5, -0.08], ["Passage de la gym", 0, 8.4, 10.6, 8.5, 15, -0.04], ["Vestiaire femmes", 0, 20.1, 10.9, 18.4, 14.2, -0.06], ["Vestiaire hommes", 0, 26.7, 10.9, 28.4, 14.2, -0.06], ["Couloir", 0, 26.6, 9, 41, 9, -0.05], ["Caves privées", 0, 2.8, 12.6, 7, 12.7, -0.06], ["Escalier des bains", 0, 31.0, 14.55, 31.0, 11, 0.12], ["Cantine du staff", 0, 9.2, -4.2, 2.5, -6.6, -0.08], ["Vestiaire du staff", 0, 2.5, -2.7, 2.0, -0.3, -0.08], ["Buanderie du bâtiment", 0, 35.9, 0.9, 41.4, -1.2, -0.1], ["Local technique", 0, 35.8, -5.6, 41, -5.2, -0.04], ["Couloir du staff", 0, 34.4, 3.0, 34.4, -7, -0.04], ["Cuisine de préparation", 0, 10.6, 0.9, 2.5, 6.5, -0.08], ["Arrivée", 1, 21, -15.4, 21, 4, 0.15], ["Lobby", 1, 21.6, 0.9, 24.0, 8.6, -0.02, 1], ["Réception", 1, 22.35, 3.1, 25.4, 6.4, -0.06], ["Salon du lobby", 1, 20.4, 3.4, 17.4, 1.3, -0.1], ["Salon zen", 1, 19.2, 11.3, 24.4, 18.6, -0.02], ["Salon creusé", 1, 27.95, 15.5, 22.6, 18.0, -0.02], ["Couloir", 1, 15.6, 8.7, 0, 8.7, -0.06], ["Bibliothèque", 1, 8.4, 13.7, 14.6, 20.4, -0.06], ["Espace de travail", 1, 33.0, 7.0, 34.6, 1.5, -0.06], ["Salle de réunion", 1, 30.6, 4.8, 28.9, 7.0, -0.1], ["Toilettes femmes", 1, 9.75, 10.2, 11.2, 12.8, -0.05], ["Toilettes hommes", 1, 14.95, 10.2, 16.2, 12.8, -0.05], ["Toilettes PMR", 1, 13.25, 10.2, 13.5, 13, -0.12], ["Jardin du thé", 1, 5.0, 10.0, 5.4, 15, -0.12], ["Cérémonie du thé", 1, 6.5, 15.7, 3.0, 20.8, -0.1], ["Restaurant", 1, 9.5, 6.9, 5.0, 1.8, -0.12], ["Attente des soins", 1, 30.7, 15.7, 33.9, 23, -0.08], ["Massage 1", 1, 36.0, 23.3, 41, 20.4, -0.12], ["Massage 2", 1, 36.0, 18.9, 41, 16.2, -0.12], ["Salon de jeux", 1, 34.3, 13.6, 40.5, 11.6, -0.12], ["Terrasse du lac", 1, 21.3, 26.4, 24.6, 34, -0.06], ["Galerie de l’arbre", 2, 17.6, 8.9, 22.6, 2.8, -0.03, 1], ["Couloir", 2, 15.6, 9, 0, 9, -0.05], ["Suite 1", 2, 3.55, 17.7, 5.9, 23.2, -0.1], ["Suite 1, chambre et bain", 2, 6.95, 19.75, 2.0, 20.3, -0.05], ["Suite 1, bain", 2, 2.2, 18.0, 1.1, 23.4, -0.08], ["Suite 1, dressing", 2, 2.6, 14.3, 0.5, 13.2, -0.1], ["Suite 1, linge", 2, 2.2, 11.95, 1.0, 10.3, -0.18], ["Suite 1, entrée", 2, 4.1, 10.75, 7.6, 12.3, -0.08], ["Suite 2", 2, 11.95, 17.7, 14.3, 23.2, -0.1], ["Suite 3", 2, 20.35, 17.7, 22.700000000000003, 23.2, -0.1], ["Suite 4", 2, 28.750000000000004, 17.7, 31.1, 23.2, -0.1], ["Suite 5", 2, 37.15, 17.7, 39.5, 23.2, -0.1], ["Suite 6", 2, 4.9, 5.35, 3.0, 0.8, -0.08], ["Suite 6, chambre et bain", 2, 6.2, 3.75, 10.3, 3.4, -0.05], ["Suite 7", 2, 32.8, 5.4, 29.799999999999997, 0.6, -0.08], ["Suite 7, chambre et bain", 2, 34.9, 3.45, 40.8, 1.9, -0.08], ["Suite 7, dressing", 2, 34.2, 4.35, 35.5, 5.8, -0.1], ["Palier", 3, 17.9, 7.2, 17.5, 3.0, -0.1, 1], ["Jardin zen", 3, 9.7, 7.2, 3.4, 2.2, -0.18], ["Couloir", 3, 13.6, 9, 34, 9, -0.04], ["Suite 8", 3, 3.55, 17.7, 5.9, 23.2, -0.1], ["Suite 9", 3, 11.95, 17.7, 14.3, 23.2, -0.1], ["Suite 10", 3, 20.35, 17.7, 22.700000000000003, 23.2, -0.1], ["Suite 11", 3, 28.750000000000004, 17.7, 31.1, 23.2, -0.1], ["Suite 12", 3, 37.15, 17.7, 39.5, 23.2, -0.1], ["Suite 13", 3, 32.8, 5.4, 29.799999999999997, 0.6, -0.08], ["Palier", 4, 17.9, 7.2, 17.5, 3.0, -0.1, 1], ["Couloir", 4, 11.0, 9, 30, 9, -0.04], ["Vue sur le jardin zen", 4, 2.6, 8.9, 4.6, 2, -0.42], ["Grande suite 1", 4, 5.9, 19.6, 2.0, 23.4, -0.08], ["Bureau", 4, 6.75, 13.35, 1.2, 12.1, -0.1], ["Chambre et bain", 4, 12.9, 20.2, 16.6, 20.0, -0.05], ["Grand bain", 4, 15.2, 18.6, 16.4, 23.4, -0.08], ["Dressing", 4, 14.15, 13.9, 17.2, 12.0, -0.1], ["Patio", 4, 6.0, 16.6, 9.4, 16.8, -0.06], ["Grande suite 2", 4, 30.5, 19.6, 26.6, 23.4, -0.08], ["Suite 14", 4, 20.95, 17.7, 23.0, 23.2, -0.1], ["Suite 15", 4, 32.8, 5.4, 29.799999999999997, 0.6, -0.08]];
function aller(s){// s : [nom, niveau, x, y, regarde x, regarde y, tangage]
  path=[];me.saut=1;$('fade').style.opacity=1;const z=zone(s[2],s[3],s[1]),m=z?z.m:'A';
  const t=setTimeout(()=>$('att').textContent='Chargement de '+s[0]+'…',500);
  Promise.all([charger(m),new Promise(r=>setTimeout(r,still?0:270))]).then(()=>{clearTimeout(t);$('att').textContent='';const l=s[1];let x=s[2],y=s[3];if(!libre(x,y,l)){const k=pres(x,y,null,l);x=cx(k%NX);y=cy(Math.floor(k/NX))}
    for(const i in PT){PT[i].k=PT[i].want=PT[i].ouvert?1:0;PT[i].man=null;poserPorte(i)}LIFT.forEach(q=>q.go=null);Object.assign(me,{x,y,lv:l,yaw:A(s[2],s[3],s[4],s[5]),pit:s[6]??-.05,saut:0});me.h=sol(x,y,l);chgNiv();situer();toutSonder();voisins();dirty=5;for(let i=0;i<3&&file.length;i++)sonde(...file.shift());$('fade').style.opacity=0},e=>{console.error(e);clearTimeout(t);me.saut=0;$('att').textContent='Cette pièce n’a pas pu se charger. Réessaie.';$('fade').style.opacity=0;setTimeout(()=>$('att').textContent='',3000)});
}
function situer(){const z=zone(me.x,me.y);if(z){ici={m:z.m,n:z.n,s:z.s,lv:me.lv,z}}}
let vz='';function voisins(){// précharge ce qui touche la partie où l'on est
  if(vz==ici.m)return;vz=ici.m;const L=[];for(const[a,b,x,id]of META.pas){const o=a==ici.m?b:b==ici.m?a:null;if(o&&!mods[o]&&!/^s\d/.test(o)&&!(id&&/^staff/.test(id)))L.push([o,Math.hypot((x[0]+x[3])/2-me.x,(x[1]+x[4])/2-me.y)+Math.abs(x[2]-me.h)*4])}
  if(META.mods.F&&/^[AR]$/.test(ici.m)&&!mods.F)L.push(['F',14]);L.sort((a,b)=>a[1]-b[1]);(async()=>{const d=ici.m;for(const[o]of coarse?L.slice(0,4):L){if(ici.m!=d)return;try{await charger(o)}catch(e){}await new Promise(r=>setTimeout(r,250))}})()}
function chgNiv(){navig();dirty=3}
let navL=-1;function navig(){document.querySelectorAll('#niv button').forEach((b,i)=>b.setAttribute('aria-pressed',i==me.lv));if(navL==me.lv)return;navL=me.lv;$('nav').innerHTML=LX.map((s,i)=>s[1]==me.lv?`<button data-i="${i}">${s[0]}</button>`:'').join('');$('nav').scrollLeft=0;label=''}

const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function lieu(h){h=slug(decodeURIComponent((h||'').replace(/^#/,'')));return h?LX.find(s=>slug(s[0])==h):null}
addEventListener('hashchange',()=>{const s=lieu(location.hash);if(s&&self.__v)aller(s)});
/* ---------- commandes ---------- */
const keys={},J={x:0,y:0,id:null};let dirty=3,drag=null,hinted=false;
const hideHint=()=>{if(!hinted){hinted=true;setTimeout(()=>$('hint').style.opacity=0,1500)}};
canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),m:0};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!=drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.hypot(dx,dy);if(drag.m<6)return;const k=cam.fov*Math.PI/180/innerHeight*1.25;me.yaw+=dx*k;me.pit=Math.max(-1.3,Math.min(1.3,me.pit+dy*k));dirty=2;hideHint()});
const up=e=>{if(!drag||e.pointerId!=drag.id)return;const d=drag;drag=null;if(e.type=='pointerup'&&d.m<8&&performance.now()-d.t<450)tap(d.sx,d.sy)};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
const ray=new T.Raycaster();
function tap(x,y){hideHint();if(enRoute()||me.saut)return;ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);ray.far=40;const L=[];for(const m of visibles)for(const o of mods[m].meshes)if(!o.userData.piv&&!o.material.transparent&&!/^(leaf|bark|voile|baleine)/.test(o.userData.n))L.push(o);for(const m in mods)for(const d of mods[m].D.children)if(d.visible)L.push(...d.children);const h=ray.intersectObjects(L,false)[0];if(!h)return;
  const p=h.object.userData.porte&&PT[h.object.userData.porte],qx=h.point.x,qy=-h.point.z;
  if(p&&!/cab$/.test(p.id)){if(p.verrou){$('att').textContent='Réservé au personnel';setTimeout(()=>$('att').textContent='',1600);return}
    if(h.distance<3.4&&p.k>.5){p.man=0;return}p.man=1;p.m.forEach(m=>charger(m).catch(()=>{}));if(h.distance>1.6){const s=p.ax?Math.sign(me.y-p.p):Math.sign(me.x-p.p);path=chemin(p.ax?p.x:p.p+s*.75,p.ax?p.p+s*.75:p.y)}dirty=2;return}
  const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(Math.abs(h.point.y-me.h)>2.6)return;const f=Math.abs(n.y)>.5?0:.35;path=chemin(qx+n.x*f,qy-n.z*f);dirty=2}
const joy=$('joy'),kn=joy.firstElementChild;
const jm=e=>{const r=joy.getBoundingClientRect();let a=(e.clientX-r.left-52)/40,b=(e.clientY-r.top-52)/40;const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}J.x=a;J.y=b;kn.style.transform=`translate(${a*32}px,${b*32}px)`;path=[];dirty=2};
joy.addEventListener('pointerdown',e=>{J.id=e.pointerId;joy.setPointerCapture(J.id);jm(e);hideHint()});joy.addEventListener('pointermove',e=>e.pointerId==J.id&&jm(e));
for(const t of['pointerup','pointercancel'])joy.addEventListener(t,()=>{J.id=null;J.x=J.y=0;kn.style.transform=''});
const KM={ArrowUp:'f',KeyW:'f',KeyZ:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',ArrowRight:'r',KeyA:'sl',KeyQ:'sl',KeyD:'sr'};
addEventListener('keydown',e=>{const k=KM[e.code];if(k&&!$('plan').classList.contains('on')&&!document.activeElement?.closest?.('nav')){keys[k]=1;path=[];dirty=2;hideHint();e.preventDefault()}if(e.code=='Escape')$('plan').classList.remove('on')});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b){aller(LX[+b.dataset.i]);hideHint();b.blur()}});
$('niv').innerHTML=['Sous-sol','Rez','1er','2e','3e'].map((n,i)=>`<button data-l="${i}" aria-pressed="false" aria-label="${NOMS[i]}">${n}</button>`).join('');
$('niv').onclick=e=>{const b=e.target.closest('button');if(b){const l=+b.dataset.l;if(l!=me.lv)aller(LX.find(s=>s[1]==l&&s[7])||LX.find(s=>s[1]==l));b.blur()}};
let want=0;
const ambiance=k=>{want=k;for(const[i,v]of[['mj',0],['ms',1]])$(i).setAttribute('aria-pressed',v==k);dirty=3;try{localStorage.setItem('residence-amb',k)}catch(e){}};
$('mj').onclick=()=>ambiance(0);$('ms').onclick=()=>ambiance(1);

/* ---------- plan ---------- */
let planN=0;
function dessPlan(){
  $('pt').innerHTML=NIV.map((n,i)=>`<button aria-pressed="${i==planN}" data-i="${i}">${n.n}</button>`).join('');$('pl').innerHTML=plan(planN);const s=$('pl').firstElementChild;
  if(planN==me.lv)s.insertAdjacentHTML('beforeend',`<g transform="translate(${me.x} ${24-me.y}) rotate(${-me.yaw*180/Math.PI})"><path d="M0 0L-1.3 -2.8L1.3 -2.8Z" fill="#d6f5e6" opacity=".6"/><circle r=".5" fill="#fff" stroke="#12110f" stroke-width=".14"/></g>`);
  $('pc').innerHTML=NIV[planN].r.map((r,i)=>`<li><b>${i+1}</b> ${r[0]}</li>`).join('');
}
$('pt').onclick=e=>{const b=e.target.closest('button');if(b){planN=+b.dataset.i;dessPlan()}};
$('pl').onclick=e=>{const s=$('pl').firstElementChild,p=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse()),k=pres(p.x,24-p.y,null,planN);if(k<0)return;const x=cx(k%NX),y=cy(Math.floor(k/NX)),z=zone(x,y,planN);$('plan').classList.remove('on');const u=z?(z.r[0]+z.r[2])/2:x,v=z?(z.r[1]+z.r[3])/2:y+1;aller([z?(z.s||z.n):'',planN,x,y,Math.hypot(u-x,v-y)<.6?x:u,Math.hypot(u-x,v-y)<.6?y+3:v,-.05])};
$('bp').onclick=()=>{planN=me.lv;dessPlan();$('plan').classList.add('on')};$('bx').onclick=()=>$('plan').classList.remove('on');

/* ---------- image ---------- */
function size(){
  const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,quality);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;
  cam.fov=Math.min(80,Math.max(58,2*Math.atan(Math.tan(31*Math.PI/180)/cam.aspect)*180/Math.PI));cam.updateProjectionMatrix();
  const a=w*pr,b=h*pr;rtF.setSize(Math.round(a*.4),Math.round(b*.4));rtM.setSize(Math.round(a*.6),Math.round(b*.6));mirU.uLod.value=Math.max(1,Math.log2(a*.4/200));dirty=3;
}
addEventListener('resize',size);
const UP=new T.Vector3(0,1,0),lr=new T.Raycaster();let planarOn=true;
const seen=m=>{const S=[];for(const i of visibles)S.push(...mods[i].solid);for(const k of[0,-.6,.6]){const q=m.C.clone().addScaledVector(m.N,.03);if(m.N.y>.5)q.z+=k;else q.z+=k*.8;const v=q.sub(cam.position);lr.set(cam.position,v.clone().normalize());lr.far=v.length()-.05;if(!lr.intersectObjects(S,false).length)return true}return false};
let waterOn=false,frame=0,mirVu=null;
function draw(){
  cam.position.set(me.x,me.h+EYE,-me.y);cam.rotation.set(me.pit,me.yaw,0);cam.updateMatrixWorld();situer();voir();
  mirU.uMir.value=0;waterOn=false;const M=[...visibles].map(i=>mods[i]),mir=M.flatMap(m=>m.mir),sols=Object.values(mods).flatMap(m=>m.sols);mir.forEach(m=>m.u.uMir.value=0);
  if(planarOn){
    let b=null,bd=9;frame++;
    for(const m of mir){const d=m.C.distanceTo(cam.position)-(m.N.y>.5?ici.z&&ici.z.d?9:1.2:0);if(d<bd&&cam.position.clone().sub(m.P).dot(m.N)>.02&&FR.intersectsObject(m.M)){bd=d;b=m}}
    if(b){if(b!=mirVu?.m||frame-mirVu.f>8)mirVu={m:b,f:frame,ok:seen(b)};if(!mirVu.ok)b=null}
    if(b&&planar(rtM,b.P,b.N,b.u.mMir.value,[b.M])){b.u.uMir.value=1;waterOn=b.N.y>.5}
    const keep=mir.map(m=>m.u.uMir.value);mir.forEach(m=>m.u.uMir.value=0);mirU.tMir.value=null;
    const z=zone(me.x,me.y),fy=sol(me.x,me.y);mirU.fY.value=fy;
    if(!/^Escalier/.test(ici.n)&&planar(rtF,new T.Vector3(0,fy,0),UP,mirU.mMir.value,[...sols,sky])){mirU.tMir.value=rtF.texture;mirU.uMir.value=1}
    mir.forEach((m,i)=>m.u.uMir.value=keep[i]);
  }
  R.render(scene,cam);
}
function sim(dt){
  portes(dt);ascenseur(dt);
  const f=(keys.f||0)-(keys.b||0)-J.y,s=(keys.sr||0)-(keys.sl||0)+J.x*.9,r=(keys.l||0)-(keys.r||0);
  if(r){me.yaw+=r*1.7*dt;dirty=2}
  if(!enRoute()&&!me.saut){
    if(Math.hypot(f,s)>.05){const v=1.9*dt,c=Math.cos(me.yaw),n=Math.sin(me.yaw);if(pas((-n*f+c*s)*v,(c*f+n*s)*v))dirty=2}
    else if(path.length){let v=1.9*dt;while(path.length&&v>0){const[x,y]=path[0],d=Math.hypot(x-me.x,y-me.y),q=Math.min(d,v),nx=d>1e-6?me.x+(x-me.x)/d*q:x,ny=d>1e-6?me.y+(y-me.y)/d*q:y;if(barre(nx,ny))break;const x0=me.x;me.x=nx;me.y=ny;etageSuivant(x0);if(d<=v+1e-6){path.shift();v-=d}else{v=0;if(!drag&&d>.5){let a=Math.atan2(-(x-me.x),y-me.y)-me.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));me.yaw+=a*Math.min(1,dt*2.4)}}}dirty=2}
    const h=sol(me.x,me.y);if(Math.abs(h-me.h)>.0005){me.h+=(h-me.h)*Math.min(1,dt*(/^Escalier/.test(ici.n)?16:9));dirty=2}
  }
  const k=U.mx.value;if(k!=want){const q=still?want:Math.abs(want-k)<.004?want:k+Math.sign(want-k)*Math.min(Math.abs(want-k),dt/1.1);setMix(q);if(q==want)toutSonder()}
}
let last=0,slow=0,label='',calme=0;
function loop(t){
  requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;if($('plan').classList.contains('on'))return;sim(dt);
  if(waterOn&&!still&&planarOn){U.time.value+=dt;dirty=Math.max(dirty,1)}
  if(file.length&&U.mx.value==want&&++calme>3){calme=0;sonde(...file.shift())}
  if(dirty>0){dirty--;draw();voisins();commandes();
    if(raw<.5&&!file.length){if(raw>.036){if(++slow>30){slow=0;if(quality>1){quality=Math.max(1,quality-.3);size()}else if(planarOn&&raw>.05)planarOn=false}}else slow=Math.max(0,slow-1)}
    const n=ici.s?(ici.n=='Suite'?ici.s:ici.s+', '+ici.n.toLowerCase()):ici.n;if(n!=label){label=n;$('rm').textContent=n;document.querySelectorAll('#nav button').forEach(b=>{const s=LX[+b.dataset.i],z=zone(s[2],s[3],s[1]),on=!!z&&z.n==ici.n&&z.s==ici.s||!!(ici.s&&z&&z.s==ici.s);b.setAttribute('aria-current',on);if(on){const N=$('nav');N.scrollTo({left:b.offsetLeft-N.clientWidth/2+b.clientWidth/2,behavior:'smooth'})}})}}
}
async function start(){
  try{
    META=await(await fetch('plan.json')).json();initPortes();grilles();
    const tot=(META.mods.A.mo+META.mods.K.mo+(META.mods.F?.mo||0))*1e6;
    const pan=Promise.all(['jour','soir'].map(m=>tex('t/parc_'+m+'.jpg',false,false).then(t=>{t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t})));
    const[pJ,pS]=await pan;prog(.12);
    sky=new T.Mesh(new T.SphereGeometry(70,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{mx:U.mx,pJ:{value:pJ},pS:{value:pS}},
      vertexShader:'varying vec3 d;void main(){vec4 w=modelMatrix*vec4(position,1.);d=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'varying vec3 d;uniform float mx;uniform sampler2D pJ,pS;void main(){vec3 n=normalize(d);float u=fract(.5+atan(n.x,-n.z)/6.2831853),v=.5-asin(clamp(n.y,-1.,1.))/3.14159265;vec2 q=vec2(u,1.-clamp((v-.16)/.56,.002,.998));vec3 a=texture2D(pJ,q).rgb,b=texture2D(pS,q).rgb;gl_FragColor=vec4(mix(a*a*a,b*b*b,mx)*10.,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
    sky.renderOrder=-1;sky.frustumCulled=false;sky.onBeforeRender=(r,s,c)=>{sky.position.setFromMatrixPosition(c.matrixWorld);sky.updateMatrixWorld()};scene.add(sky);
    let k=0;try{k=+localStorage.getItem('residence-amb')||0}catch(e){}if(self.__mode!=null)k=self.__mode;ambiance(k);setMix(k);
    const cible=lieu(location.hash);
    if(cible){const z=zone(cible[2],cible[3],cible[1]),m=z?z.m:'A',mo=(META.mods[m].mo*.75+1)*1e6;await charger(m,n=>prog(.12+.7*Math.min(1,n/mo)));prog(.88);$('lt').textContent='Mise en lumière';
      let x=cible[2],y=cible[3];if(!libre(x,y,cible[1])){const k=pres(x,y,null,cible[1]);x=cx(k%NX);y=cy(Math.floor(k/NX))}
      Object.assign(me,{x,y,lv:cible[1],yaw:A(cible[2],cible[3],cible[4],cible[5]),pit:cible[6]??-.05});me.h=sol(x,y,cible[1]);
      setTimeout(()=>Promise.all([charger('K'),charger('K2')]).then(()=>{cabine(META.z[asc.lv]);cabine(META.z[ASC.bsc.lv],ASC.bsc);return charger('A')}).then(()=>{toutSonder();voisins()}).catch(()=>{}),900);
    }else{await charger('A',n=>prog(.12+.7*Math.min(1,n/tot)));prog(.88);$('lt').textContent='Mise en lumière';await charger('K');await charger('K2');if(META.mods.F)await charger('F').catch(()=>{});cabine(0);cabine(0,ASC.bsc);
    me.yaw=A(21,-15.4,21,5)}
    situer();navig();size();situer();toutSonder();for(let i=0;i<5&&file.length;i++)sonde(...file.shift());for(const m in mods)for(const o of mods[m].meshes)if(o.material.isMeshStandardMaterial&&!o.material.envMap)o.material.envMap=DEFENV;
    prog(1);draw();const L=$('load');L.style.opacity=0;L.style.pointerEvents='none';setTimeout(()=>L.remove(),800);
    self.__v={cam,me,aller,commandes,draw,sim,charger,mods,PT,META,LX,libre,pres,chemin,zone,sol,GR,NX,NY,cx,cy,asc,ASC,monterA,setMix,ambiance,poserPorte,voir,situer,sonde,file,toutSonder,visibles:()=>visibles,ici:()=>ici,R,scene,path:()=>path,setPath:p=>path=p,pas,
      async spot(i,k){const s=LX[i],z=zone(s[2],s[3],s[1]);await charger(z.m);ambiance(k);setMix(k);let[x,y]=[s[2],s[3]];if(!libre(x,y,s[1])){const q=pres(x,y,null,s[1]);x=cx(q%NX);y=cy(Math.floor(q/NX))}Object.assign(me,{x,y,lv:s[1],yaw:A(s[2],s[3],s[4],s[5]),pit:s[6]??-.05,saut:0});me.h=sol(x,y,s[1]);situer();toutSonder();while(file.length)sonde(...file.shift());draw();$('rm').textContent=ici.s||ici.n}};
    if(!self.__manual)requestAnimationFrame(loop);
  }catch(e){console.error(e);$('lt').textContent='La visite n’a pas pu se charger. Recharge la page, ou mets ton navigateur à jour.'}
}

start();
