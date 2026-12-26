// La réserve : la boutique se télécharge à l'avance (depuis l'entrée du site), dans l'ordre où l'on en a besoin,
// et reste gardée dans le navigateur. Rien n'est téléchargé deux fois. Changer VERSION quand un fichier de v, s, m, d ou t change.
export const VERSION='boutique-4';
const BASE='/boutique/';
let boite;const ouvrir=()=>boite??=(async()=>{try{const c=await caches.open(VERSION);for(const k of await caches.keys())if(/^boutique-/.test(k)&&k!==VERSION)caches.delete(k);return c}catch{return null}})();
const enCours=new Map(),pause=ms=>new Promise(r=>setTimeout(r,ms));
// un fichier : dans la réserve s'il y est, sinon téléchargé et rangé
export function prendre(u,pression='high'){let p=enCours.get(u);if(p)return p;p=(async()=>{const c=await ouvrir(),url=BASE+u;try{const r=await c?.match(url);if(r)return await r.blob()}catch{}
 const f=async()=>{const r=await fetch(url+'?v='+VERSION,{priority:pression});if(!r.ok)throw Error(u+' '+r.status);return r.blob()};const b=await f().catch(()=>pause(700).then(f));
 try{await c?.put(url,new Response(b,{headers:{'Content-Type':b.type||'application/octet-stream'}}))}catch{}return b})();enCours.set(u,p);p.then(()=>enCours.delete(u),()=>enCours.delete(u));return p}
const present=async u=>{try{return!!(await(await ouvrir())?.match(BASE+u))}catch{return false}};
export const leger=()=>matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<700;
// ---------- l'ordre : l'entrée, le comptoir et ses parfums, puis les autres lieux, puis les kiban
const v=l=>l.map(n=>`v/${n}.jpg`),suite=(p,n)=>[...Array(n)].map((_,i)=>p+(i+1)),objet=(l,k,n=2)=>[...v(suite(`${l}-${k}-`,n)),`v/${k}.jpg`,`v/d_${k}.jpg`];
// un produit vu de plus haut et de plus bas : photo, centre net, rotation (la pompe des soins, la lampe éteinte). Se télécharge quand on arrive dans son lieu.
const HAUTS={parfum:4,soin:4,the:3,coffret:2,encens:3,lampe:3};
export const hauts=k=>[...Array(HAUTS[k.split('-')[0]]||0)].flatMap((_,i)=>{const o=x=>[`v/${x}_h${i}.jpg`,`v/d_${x}_h${i}.jpg`,`s/${x}_h${i}.bin`];return[...o(k),...(k.startsWith('soin')?[`s/${k}_h${i}-t.bin`]:[]),...(k==='lampe'?[`s/lampe-m_h${i}.bin`,...o('lampe-off')]:[])]});
export const ajoute=l=>{const n=l.filter(u=>!file.includes(u)&&!enCours.has(u));if(n.length){file.push(...n);tourne()}};
const P=['sukha','saudade','limerence'],TH=['sukha','limerence','saudade'],SO=['soin-gel','soin-lait'];
export function liste(tout,dedans){const m=leger()?'-m':'';
 const un=['d/tour.json','d/noms.json','v/A.jpg',...v(suite('AC',7)),'v/C.jpg',...P.flatMap(k=>[...objet('C','parfum-'+k),`s/parfum-${k}.bin`,`s/parfum-${k}-o.bin`])];
 if(!tout)return un;
 return[...un,...v([...suite('AJ',5),'J',...suite('JO',3),'O',...suite('JT',12),'T']),'d/sonde-O.json',...['kiban-noir','kiban-blanc','kiban-jaune','kiban-bleu'].map(k=>`v/sans-${k}.jpg`),
  ...TH.flatMap(k=>[...objet('T','the-'+k),`s/the-${k}.bin`,`s/the-${k}-o.bin`]),...objet('C','coffret'),'s/coffret.bin',...v([...suite('CS',4),'S']),...SO.flatMap(k=>[...objet('S',k),`s/${k}.bin`,`s/${k}-t.bin`,`s/${k}-p.bin`]),
  ...['noir','jaune','bleu','blanc'].map(k=>`m/kiban-${k}${m}.glb`),...objet('O','lampe',3),'s/lampe.bin','s/lampe-m.bin',...objet('O','encens',4),'s/encens.bin',
  ...v([...suite('parfum-sukha-parfum-saudade-',2),...suite('parfum-saudade-parfum-limerence-',2),...suite('parfum-limerence-coffret-',2),'soin-gel-soin-lait-1',...suite('the-sukha-the-limerence-',2),...suite('the-limerence-the-saudade-',2)]),
  't/logo.png','t/nom-sukha.png','t/nom-saudade.png','t/nom-limerence.png','t/encre-gel.png','t/encre-lait.png','v/sac.jpg',
  // le reste seulement une fois dans la boutique : la mise en boîte, lever les yeux, la lampe éteinte
  ...(dedans?[...P.flatMap(k=>[`v/parfum-${k}_b.jpg`,`s/b-parfum-${k}.bin`]),'s/b-coffret.bin',...v(['A_w','C_w','S_w','O_w','T_w']),'v/lampe-off.jpg','v/d_lampe-off.jpg','s/lampe-off.bin']:[])]}
// ---------- le téléchargement d'avance : discret, il laisse passer ce qu'on demande vraiment
const CODE=['app.js','site.js','catalogue.js','musique.js','reserve.js','atelier.js','lire.js','style.css','lib/three.module.min.js','lib/loaders/GLTFLoader.js','lib/utils/BufferGeometryUtils.js','lib/libs/meshopt_decoder.module.js'];
let file=[],actifs=0,fini=null,libre=()=>true;
export const etat=()=>({reste:file.length+actifs});
function tourne(){while(actifs<3&&file.length){if(!libre()){setTimeout(tourne,250);return}const u=file.shift();actifs++;(async()=>{try{if(u.startsWith('!'))await fetch(BASE+u.slice(1),{priority:'low'}).then(r=>r.blob());else if(!await present(u))await prendre(u,'low')}catch{}finally{actifs--;tourne()}})()}if(!file.length&&!actifs)fini?.()}
export function avance(tout,o={}){const c=navigator.connection;if(c?.saveData||/2g/.test(c?.effectiveType||''))return Promise.resolve();if(o.libre)libre=o.libre;const n=[...(o.code?CODE.map(x=>'!'+x):[]),...liste(tout,!o.code)];file=n.filter(u=>!enCours.has(u));tourne();return new Promise(r=>fini=r)}
// on reste sur le site : on garde l'essentiel, on arrête le reste
export const alleger=()=>{const u=new Set(liste(false));file=file.filter(x=>x.startsWith('!')||u.has(x))};
// passer devant tout le monde (le lieu qu'on vient de toucher)
export const devant=l=>{const s=new Set(l);file=[...l.filter(x=>file.includes(x)),...file.filter(x=>!s.has(x))]};
