// Lecture d'une photo : l'image décodée et la distance de chaque pixel (rangée à la fin du fichier : 1/d sur 16 bits, prédiction plane, compressée).
export async function profondeur(f){const e=new DataView(await f.slice(-8).arrayBuffer()),l=e.getUint32(0,true),w=e.getUint16(4,true),h=e.getUint16(6,true),b=new Uint8Array(await new Response(f.slice(f.size-8-l,f.size-8).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),N=w*h,q=new Int32Array(N),o=new Float32Array(N);
 for(let y=0,i=0;y<h;y++){let acc=0;for(let x=0;x<w;x++,i++){const z=b[i]|b[i+N]<<8,r=(z>>1)^-(z&1);acc+=r;q[i]=acc+(y?q[i-w]:0);o[i]=1/Math.max(q[i]*3e-4,1e-3)}}
 return{o,w,h}}
export async function rotations(f){const b=await f.arrayBuffer(),d=new DataView(b),n=d.getUint32(0,true);let p=4+4*n;const l=[];for(let i=0;i<n;i++){const t=d.getUint32(4+4*i,true);l.push(new Blob([new Uint8Array(b,p,t)],{type:'image/webp'}));p+=t}return Promise.all(l.map(x=>createImageBitmap(x)))}
