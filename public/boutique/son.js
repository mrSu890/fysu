// Sons de la boutique, fabriqués sur place (aucun fichier). Éteints au départ.
let C=null,G=null,fond=null;export const son={actif:false};
const al=Math.random;let br=null;
function bruit(){if(br)return br;const n=C.sampleRate*3,b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=al()*2-1;return br=b}
function src(t,dur,off=al()*2){const s=C.createBufferSource();s.buffer=bruit();s.loop=true;s.start(t,off,dur+.1);return s}
const filtre=(type,f,q=.7)=>{const b=C.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
const env=(t,pts)=>{const g=C.createGain();g.gain.setValueAtTime(0,t);for(const[dt,v]of pts)g.gain.linearRampToValueAtTime(v,t+dt);return g};
const lier=(...n)=>{for(let i=1;i<n.length;i++)n[i-1].connect(n[i]);n.at(-1).connect(G)};
const pan=x=>{const p=C.createStereoPanner?C.createStereoPanner():C.createGain();if(p.pan)p.pan.value=x;return p};
let echo=null;
export async function basculer(){if(!C){C=new(window.AudioContext||window.webkitAudioContext)();G=C.createGain();G.gain.value=0;const co=C.createDynamicsCompressor();G.connect(co);co.connect(C.destination);
  // la pièce : réverbération courte et sourde
  const n=C.sampleRate*.9|0,ir=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=.35*((al()*2-1)-l);d[i]=l*Math.exp(-i/n*6.5)}}echo=C.createConvolver();echo.buffer=ir;const e=C.createGain();e.gain.value=.5;G.connect(echo);echo.connect(e);e.connect(co);
  const s=C.createBufferSource();s.buffer=bruit();s.loop=true;const g=C.createGain();g.gain.value=.030;const a=filtre('lowpass',210,.3),b=filtre('highpass',45,.3);s.connect(a);a.connect(b);b.connect(g);g.connect(G);s.start();fond=g}
 await C.resume();son.actif=!son.actif;G.gain.cancelScheduledValues(C.currentTime);G.gain.linearRampToValueAtTime(son.actif?.9:0,C.currentTime+.35);return son.actif}
const si=f=>(...a)=>{if(!son.actif||!C)return;try{f(C.currentTime+.01,...a)}catch{}};
export const pas=si((t,cote,force=1)=>{const p=pan(cote*.18),v=.9+al()*.2;const a=C.createOscillator();a.frequency.setValueAtTime(92*v,t);a.frequency.exponentialRampToValueAtTime(48,t+.07);lier(a,env(t,[[.004,.16*force],[.09,0]]),p);a.start(t);a.stop(t+.12);
 const s=src(t,.09);lier(s,filtre('bandpass',620*v,.8),env(t,[[.003,.10*force],[.045,.02*force],[.09,0]]),p);const r=src(t+.05,.12);lier(r,filtre('bandpass',2300*v,.6),env(t+.05,[[.03,.010*force],[.12,0]]),p)});
export const verre=si((t,force=1,h=1)=>{for(const[f,a,d]of[[2140,.030,.55],[3420,.020,.38],[5230,.012,.24],[7680,.006,.14]]){const o=C.createOscillator();o.frequency.value=f*h*(1+(al()-.5)*.006);lier(o,env(t,[[.0015,a*force],[.05,a*.42*force],[d,0]]));o.start(t);o.stop(t+d+.05)}const s=src(t,.02);lier(s,filtre('highpass',4200),env(t,[[.001,.05*force],[.012,0]]))});
export const brume=si(t=>{const a=src(t,.06);lier(a,filtre('bandpass',1500,1.2),env(t,[[.004,.10],[.03,.02],[.05,0]]));const s=src(t+.03,.62),f=filtre('bandpass',6200,.5);f.frequency.setValueAtTime(5200,t+.03);f.frequency.linearRampToValueAtTime(7600,t+.35);lier(s,f,env(t+.03,[[.025,.17],[.22,.13],[.34,.03],[.6,0]]))});
export const pompe=si(t=>{const s=src(t,.3),f=filtre('lowpass',900,1.5);f.frequency.linearRampToValueAtTime(380,t+.22);lier(s,f,env(t,[[.03,.10],[.16,.06],[.26,0]]));const c=src(t+.18,.03);lier(c,filtre('bandpass',2600,2),env(t+.18,[[.002,.09],[.025,0]]));const u=src(t+.52,.2);lier(u,filtre('bandpass',1100,1),env(t+.52,[[.05,.035],[.18,0]]))});
export const papier=si((t,d=.5,f=1)=>{for(let i=0;i<7;i++){const x=t+al()*d,l=.04+al()*.10,s=src(x,l);lier(s,filtre('bandpass',2400+al()*3200,.7),env(x,[[l*.3,.030*f*(.5+al())],[l,0]]))}});
export const bouchon=si(t=>{const s=src(t,.28);lier(s,filtre('bandpass',1500,.9),env(t,[[.12,.030],[.2,.05],[.24,0]]));const o=C.createOscillator();o.frequency.setValueAtTime(240,t+.2);o.frequency.exponentialRampToValueAtTime(130,t+.27);lier(o,env(t+.2,[[.005,.16],[.08,0]]));o.start(t+.2);o.stop(t+.32)});
export const declic=si(t=>{for(const[x,f,a]of[[0,3100,.16],[.045,2200,.10]]){const s=src(t+x,.02);lier(s,filtre('bandpass',f,3),env(t+x,[[.001,a],[.016,0]]))}const o=C.createOscillator();o.frequency.value=180;lier(o,env(t,[[.002,.06],[.03,0]]));o.start(t);o.stop(t+.05)});
export const allumette=si(t=>{const s=src(t,.8),f=filtre('bandpass',3400,.5);f.frequency.linearRampToValueAtTime(1500,t+.6);lier(s,f,env(t,[[.03,.16],[.12,.05],[.3,.09],[.8,0]]))});
export const poser=si((t,f=1)=>{const o=C.createOscillator();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(82,t+.06);lier(o,env(t,[[.003,.16*f],[.09,0]]));o.start(t);o.stop(t+.12);const s=src(t,.05);lier(s,filtre('bandpass',900,.8),env(t,[[.002,.06*f],[.04,0]]))});
