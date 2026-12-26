// Lecture des fichiers de la boutique, faite dans les ateliers (atelier.js) pour que l'image ne saccade jamais.
const degonfle=async b=>new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
// distances : 1/d sur 16 bits, prédiction plane, compressées
// l'atelier marque d'un signe moins le fond collé à un objet : la couleur de l'objet y bave
function plans(b,w,h,k){const N=w*h,q=new Int32Array(N),o=new Float32Array(N);for(let y=0,i=0;y<h;y++){let acc=0;for(let x=0;x<w;x++,i++){const z=b[i]|b[i+N]<<8,r=(z>>1)^-(z&1);acc+=r;q[i]=acc+(y?q[i-w]:0);const v=q[i]&65535;o[i]=(v>32767?-1:1)/Math.max((v&32767)*k,1e-3)}}return o}
// la distance de chaque pixel est rangée à la fin de la photo ; c : la plus proche et la plus lointaine par bande verticale, pour ne dessiner que ce qu'on voit
const BANDES=40;
export async function profondeur(f){const e=new DataView(await f.slice(-8).arrayBuffer()),l=e.getUint32(0,true),w=e.getUint16(4,true),hf=e.getUint16(6,true),h=hf&0x7fff,o=plans(await degonfle(f.slice(f.size-8-l,f.size-8)),w,h,hf>h?6e-4:3e-4),c=new Float32Array(BANDES*2);
 for(let i=0;i<BANDES;i++){const x0=Math.max(0,Math.floor(i*w/BANDES)-2),x1=Math.min(w,Math.ceil((i+1)*w/BANDES)+2);let a=1e9,b=0;for(let y=0;y<h;y+=3)for(let x=x0;x<x1;x+=2){const d=o[y*w+x];if(d<a)a=d;if(d>b)b=d}c[2*i]=a;c[2*i+1]=b}
 return{o,w,h,c}}
// une photo, découpée en bandes : elle part vers la carte graphique morceau par morceau
export async function photo(f){const m=await createImageBitmap(f),w=m.width,h=m.height,n=Math.ceil(w*h/6e5);if(n<2)return{w,h,l:[m]};
 try{const p=Math.ceil(h/n),l=[];for(let y=0;y<h;y+=p)l.push(await createImageBitmap(m,0,y,w,Math.min(p,h-y)));m.close();return{w,h,l}}catch{return{w,h,l:[m]}}}
// une rotation : toutes ses images, et le mouvement de chaque point d'une image à la suivante
async function tete(f){const d=new DataView(await f.slice(0,32).arrayBuffer()),u=(i)=>d.getUint16(i,true),L=i=>d.getUint32(i,true),n=u(0),t=new Uint32Array(await f.slice(32,32+4*n).arrayBuffer());let p=32+4*n;const prend=l=>f.slice(p,p+=l),m=prend(L(4));p+=L(8);return{n,t,m,mw:u(12),mh:u(14),mn:u(16),me:u(18)/16,im:[...t].map(l=>f.slice(p,p+=l,'image/webp'))}}
export async function rotation(f){const e=await tete(f),[l,m]=await Promise.all([Promise.all(e.im.map(b=>createImageBitmap(b,{premultiplyAlpha:'none'}).catch(()=>createImageBitmap(b)))),e.mn?degonfle(e.m):null]);
 return{l,m:m&&{o:m,w:e.mw,h:e.mh,n:e.mn,e:e.me}}}
// une hauteur du tour complet : le décor (large, puis net au centre), sa distance, et pour chaque couche du produit le mouvement (ou la distance, pour un objet solide) et les images détourées
export async function cran(f,o){const n=new DataView(await f.slice(0,4).arrayBuffer()).getUint32(0,true),t=new Uint32Array(await f.slice(4,4+4*n).arrayBuffer());let p=4+4*n,k=0;const B=[...t].map(l=>f.slice(p,p+=l)),im=b=>createImageBitmap(b.slice(0,b.size,'image/webp'),{premultiplyAlpha:'none'}).catch(()=>createImageBitmap(b));
 const P=im(B[k++]),N=im(B[k++]),dist=([w,h])=>degonfle(B[k++]).then(b=>plans(b,w,h,6e-4)),z=dist(o.Z),y=dist(o.Y),c=o.c.map(q=>({m:q.x?dist([q.f[0],q.f[1]*q.n]):degonfle(B[k++]).then(b=>{const l=q.f[0]*q.f[1],m=new Uint8Array(b.length);for(let j=0,i=0;j<q.n;j++)for(let v=0;v<4;v++)for(let x=0;x<l;x++,i++){if(j)b[i]=b[i]+b[i-4*l]&255;m[(j*l+x)*4+v]=b[i]}return m}),l:[...Array(q.n)].map(()=>im(B[k++]))})),r=o.om?degonfle(B[k++]).then(b=>{const l=o.om[0]*o.om[1];for(let i=l;i<b.length;i++)b[i]=b[i]+b[i-l]&255;return b}):null,m=o.mur?[...Array(o.mur[2])].map(()=>im(B[k++])):[];
 return{P:await P,N:await N,z:await z,y:await y,c:await Promise.all(c.map(async q=>({m:await q.m,l:await Promise.all(q.l)}))),r:await r,mur:await Promise.all(m)}}
export const morceaux=async f=>(await tete(f)).im;
// ce que chaque travail rend, et ce qui se transmet sans copie
export async function travail(f,m,o){
 if(m==='g'){const r=await cran(f,o);return[r,[r.P,r.N,r.z.buffer,r.y.buffer,...(r.r?[r.r.buffer]:[]),...r.mur,...r.c.flatMap(q=>[q.m.buffer,...q.l])]]}
 if(m==='s'){const r=await rotation(f);return[r,[...r.l,...(r.m?[r.m.o.buffer]:[])]]}
 if(m==='i'){const im=await createImageBitmap(f);return[{im},[im]]}
 const[im,p]=await Promise.all([photo(f),m==='z'?profondeur(f):null]);return[{im,p},[...im.l,...(p?[p.o.buffer,p.c.buffer]:[])]]}
