// Lien avec le site : textes dans la langue du visiteur, vrais produits, vrai sac (le même que sur le site), demandes.
const EN={A:'Entrance',C:'Counter',S:'Care',T:'Tea room',site:'Site',boutique:'Boutique',music:'Music',pick:'Pick an album. It plays for the whole visit.',noMusic:'No album yet.',play:'Play',pause:'Pause',trackNext:'Next track',trackPrev:'Previous track',bag:'Bag',prev:'Previous product',next:'Next product',details:'Details',close:'Close',format:'Size',add:'Add to bag',preorder:'Pre-order',notify:'Notify me',request:'On request',compose:'Build the set',full:'See the full page',spray:'Spray',open:'Open',shut:'Close the lid',pump:'Press the pump',under:'See underneath',over:'See the top',off:'Switch off',on:'Switch on',light:'Light the incense',extinguish:'Put out the incense',empty:'Your bag is empty.',added:"It's in your bag.",total:'Total',pay:'Go to checkout',keep:'Continue the visit',less:'Remove one',more:'Add one',thanks:'Thank you. Your bag is waiting at the counter.',look:'Drag to look around, tap a place.',turn:'Drag in any direction to turn the piece.',no3d:"This device can't display the 3D boutique.",goSite:'Go to the site',tParfum:'Eau de parfum',tThe:'Tea',tCoffret:'Three 7.5 ml bottles',tCorps:'For the body',tNoir:'Washi and bamboo, 3D-printed structure',tUp:'Upcycled piece',tLampe:'Paper and charred wood',tInox:'Stainless steel',tBronze:'Bronze',cInox:'Steel incense',cBronze:'Bronze incense',nCoffret:'Discovery set',nGel:'Body wash',nLait:'Body lotion',nLampe:'Lamp',nEncens:'Incense holder',noir:'Black',blanc:'White',jaune:'Yellow',bleu:'Blue'};
const FORM={email:'Email',name:'Name',message:'Your request',placeholder:'',send:'Send',thanks:"Thank you! We'll email you as soon as it's available.",thanksQuote:"Thank you! We'll get back to you soon.",invalid:'Please enter a valid email address.',required:'Please describe your request.',error:'Something went wrong. Please try again.',from:'From'};
export const site={locale:'en',t:EN,form:FORM,reel:{}};
export const charge=(async()=>{try{const r=await fetch('/api/boutique');if(!r.ok)throw 0;const j=await r.json();site.locale=j.locale;site.t={...EN,...j.text};site.form={...FORM,...j.form};site.reel=j.products||{};document.documentElement.lang=j.locale;if(/^(ar|he)$/.test(j.locale))document.documentElement.dir='rtl'}catch{}return site})();
export const prix=n=>{try{return new Intl.NumberFormat(site.locale,{style:'currency',currency:'EUR',minimumFractionDigits:Number.isInteger(n)?0:2}).format(n)}catch{return n+' €'}};
// photo du site à la bonne taille (même réglage que lib/supabaseImageLoader.ts)
export const photo=(u,w)=>!u||!u.includes('supabase.co')||!u.includes('/storage/v1/object/public/')||/\.(svg|gif)(\?|$)/i.test(u)?u:u.split('?')[0].replace('/object/public/','/render/image/public/')+`?width=${w}&height=${w*4}&resize=contain&quality=75`;
// contenu d'une fiche, gardé une fois lu
const fiches=new Map();
export const fiche=slug=>{let p=fiches.get(slug);if(!p){p=fetch('/api/boutique?fiche='+encodeURIComponent(slug)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>j.blocks||[]);p.catch(()=>fiches.delete(slug));fiches.set(slug,p)}return p};
// ---------- le sac : exactement celui du site (context/CartContext.tsx), dans le navigateur
const CLE='fysu_cart_v1',suivis=new Set;
export const sac={
 lire(){try{const v=JSON.parse(localStorage.getItem(CLE)||'[]');return Array.isArray(v)?v:[]}catch{return[]}},
 ecrire(l){try{localStorage.setItem(CLE,JSON.stringify(l))}catch{}suivis.forEach(f=>f())},
 suivre(f){suivis.add(f)},
 nombre(){return this.lire().reduce((s,i)=>s+(i.quantity||0),0)},
 total(){return this.lire().reduce((s,i)=>s+(i.price||0)*(i.quantity||0),0)},
 ajouter(r,f){const l=this.lire(),i=l.find(x=>x.id===r.id&&x.selectedSizeId===f.id);if(i)i.quantity=Math.min(f.stock||1,20,i.quantity+1);else l.push({id:r.id,name:r.name,slug:r.slug,price:f.price,product_type:r.type,availability:r.mode,product_images:r.image?[{id:0,url:r.image,color:r.color?.hex||''}]:[],product_sizes:r.sizes.map(s=>({id:s.id,product_id:r.id,size:s.label,stock:s.stock,is_active:true})),selectedSizeId:f.id,selectedSizeLabel:f.label,selectedColorName:r.color?.name||null,selectedColorHex:r.color?.hex||null,selectedImageUrl:f.image||r.image||null,quantity:1});this.ecrire(l)},
 changer(id,t,d){this.ecrire(this.lire().map(x=>x.id===id&&x.selectedSizeId===t?{...x,quantity:Math.min(20,x.quantity+d)}:x).filter(x=>x.quantity>0))}};
addEventListener('storage',e=>{if(e.key===CLE)suivis.forEach(f=>f())});
export async function demander(k,r,v){const corps=r?{productId:r.id,kind:r.mode==='quote'?'quote':'notify',locale:site.locale,...v}:{key:k,...v};const q=await fetch(r?'/api/product-requests':'/api/boutique',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corps)});if(!q.ok)throw Error(q.status)}
// ---------- petites pièces de page
export function h(b,p,...c){const e=document.createElement(b);for(const k in p||{}){const v=p[k];if(v==null||v===false)continue;if(k.startsWith('on'))e[k]=v;else if(k==='class')e.className=v;else e.setAttribute(k,v===true?'':v)}e.append(...c.flat().filter(x=>x!=null&&x!==false));return e}
export const blocs=l=>l.map(b=>{const t=b.title?h('h3',null,b.title):null;
 if(b.kind==='text')return h('div',{class:'bloc'+(b.lead?' tete':'')},t,h('p',null,b.text));
 if(b.kind==='notes')return h('div',{class:'bloc'},t,h('dl',{class:'notes'},b.rows.map(r=>h('div',{class:r.label?null:'seul'},r.label&&h('dt',null,r.label),h('dd',null,r.notes.map(n=>h('span',{class:'note'},n.image&&h('img',{src:photo(n.image,96),alt:'',loading:'lazy'}),n.name)))))));
 if(b.kind==='gauges')return h('div',{class:'bloc'},t,h('div',{class:'jauges'},b.rows.map(r=>h('div',{role:'img','aria-label':`${r.label}, ${r.value}/10`},h('span',null,r.label),h('i',{style:`--v:${r.value*10}%`})))));
 if(b.kind==='rows')return h('div',{class:'bloc'},t,h('dl',{class:'lignes'},b.rows.map(r=>h('div',null,h('dt',null,r.label),h('dd',null,r.value)))));
 if(b.kind==='steps')return h('div',{class:'bloc'},t,h('ol',{class:'pas'},b.steps.map((s,i)=>h('li',null,h('span',null,String(i+1)),s))));
 return null}).filter(Boolean);
