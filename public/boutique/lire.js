// Lecture des fichiers de la boutique, faite dans les ateliers (atelier.js) pour que l'image ne saccade jamais.
const degonfle=async b=>new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
// distances : 1/d sur 16 bits, prédiction plane, compressées
function plans(b,w,h,k){const N=w*h,q=new Int32Array(N),o=new Float32Array(N);for(let y=0,i=0;y<h;y++){let acc=0;for(let x=0;x<w;x++,i++){const z=b[i]|b[i+N]<<8,r=(z>>1)^-(z&1);acc+=r;q[i]=acc+(y?q[i-w]:0);o[i]=1/Math.max(q[i]*k,1e-3)}}return o}
// la distance de chaque pixel est rangée à la fin de la photo ; c : la plus proche et la plus lointaine par bande verticale, pour ne dessiner que ce qu'on voit
const BANDES=40;
export async function profondeur(f){const e=new DataView(await f.slice(-8).arrayBuffer()),l=e.getUint32(0,true),w=e.getUint16(4,true),hf=e.getUint16(6,true),h=hf&0x7fff,o=plans(await degonfle(f.slice(f.size-8-l,f.size-8)),w,h,hf>h?6e-4:3e-4),c=new Float32Array(BANDES*2);
 for(let i=0;i<BANDES;i++){const x0=Math.max(0,Math.floor(i*w/BANDES)-2),x1=Math.min(w,Math.ceil((i+1)*w/BANDES)+2);let a=1e9,b=0;for(let y=0;y<h;y+=3)for(let x=x0;x<x1;x+=2){const d=o[y*w+x];if(d<a)a=d;if(d>b)b=d}c[2*i]=a;c[2*i+1]=b}
 return{o,w,h,c}}
// une photo, découpée en bandes : elle part vers la carte graphique morceau par morceau
export async function photo(f){const m=await createImageBitmap(f),w=m.width,h=m.height,n=Math.ceil(w*h/6e5);if(n<2)return{w,h,l:[m]};
 try{const p=Math.ceil(h/n),l=[];for(let y=0;y<h;y+=p)l.push(await createImageBitmap(m,0,y,w,Math.min(p,h-y)));m.close();return{w,h,l}}catch{return{w,h,l:[m]}}}
// une rotation : toutes ses images, le mouvement de chaque point d'une image à la suivante, et ses distances à chaque angle
async function tete(f){const d=new DataView(await f.slice(0,32).arrayBuffer()),u=(i)=>d.getUint16(i,true),L=i=>d.getUint32(i,true),n=u(0),t=new Uint32Array(await f.slice(32,32+4*n).arrayBuffer());let p=32+4*n;const prend=l=>f.slice(p,p+=l),m=prend(L(4)),z=prend(L(8));return{n,t,m,z,mw:u(12),mh:u(14),mn:u(16),me:u(18)/16,zw:u(20),zh:u(22),zn:u(24),zx:u(26),zy:u(28),im:[...t].map(l=>f.slice(p,p+=l,'image/webp'))}}
export async function rotation(f){const e=await tete(f),[l,m,z]=await Promise.all([Promise.all(e.im.map(b=>createImageBitmap(b,{premultiplyAlpha:'none'}).catch(()=>createImageBitmap(b)))),e.mn?degonfle(e.m):null,e.zn?degonfle(e.z).then(b=>plans(b,e.zw,e.zh*e.zn,1.2e-3)):null]);
 return{l,m:m&&{o:m,w:e.mw,h:e.mh,n:e.mn,e:e.me},z:z&&{o:z,w:e.zw,h:e.zh,n:e.zn,x:e.zx,y:e.zy}}}
export const morceaux=async f=>(await tete(f)).im;
// ce que chaque travail rend, et ce qui se transmet sans copie
export async function travail(f,m){
 if(m==='s'){const r=await rotation(f);return[r,[...r.l,...(r.m?[r.m.o.buffer]:[]),...(r.z?[r.z.o.buffer]:[])]]}
 if(m==='i'){const im=await createImageBitmap(f);return[{im},[im]]}
 const[im,p]=await Promise.all([photo(f),m==='z'?profondeur(f):null]);return[{im,p},[...im.l,...(p?[p.o.buffer,p.c.buffer]:[])]]}
