// Lecture d'une photo : l'image décodée et la distance de chaque pixel (rangée à la fin du fichier : 1/d sur 16 bits, prédiction plane, compressée).
export async function profondeur(f){const e=new DataView(await f.slice(-8).arrayBuffer()),l=e.getUint32(0,true),w=e.getUint16(4,true),h=e.getUint16(6,true),b=new Uint8Array(await new Response(f.slice(f.size-8-l,f.size-8).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),N=w*h,q=new Int32Array(N),o=new Float32Array(N);
 for(let y=0,i=0;y<h;y++){let acc=0;for(let x=0;x<w;x++,i++){const z=b[i]|b[i+N]<<8,r=(z>>1)^-(z&1);acc+=r;q[i]=acc+(y?q[i-w]:0);o[i]=1/Math.max(q[i]*3e-4,1e-3)}}
 return{o,w,h}}
// une rotation : un fichier qui contient toutes ses images
export async function morceaux(f){const d=new DataView(await f.slice(0,4).arrayBuffer()),n=d.getUint32(0,true),t=new Uint32Array(await f.slice(4,4+4*n).arrayBuffer());let p=4+4*n;return[...t].map(x=>f.slice(p,p+=x,'image/webp'))}
export const rotations=async f=>Promise.all((await morceaux(f)).map(x=>createImageBitmap(x)));
