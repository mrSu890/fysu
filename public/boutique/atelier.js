// L'atelier : les photos se décodent à côté, pour que l'image ne saccade jamais pendant qu'on marche.
import {travail} from './lire.js';
self.onmessage=async({data:{id,f,m,o}})=>{try{const[r,t]=await travail(f,m,o);self.postMessage({id,...r},t)}catch(e){self.postMessage({id,non:String(e)})}};
