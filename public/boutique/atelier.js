// L'atelier : les photos se décodent à côté, pour que l'image ne saccade jamais pendant qu'on marche.
import {profondeur,rotations} from './lire.js';
self.onmessage=async({data:{id,f,m}})=>{try{if(m==='s'){const l=await rotations(f);self.postMessage({id,l},l);return}
 const[im,p]=await Promise.all([createImageBitmap(f),m==='z'?profondeur(f):null]);self.postMessage({id,im,p},p?[im,p.o.buffer]:[im])}catch(e){self.postMessage({id,non:String(e)})}};
