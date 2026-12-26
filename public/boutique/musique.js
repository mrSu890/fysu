// La musique de la boutique : les albums du site (/api/music), choisis dans la boutique, joués pendant toute la visite.
// Même mémoire que le lecteur du site (context/MusicPlayerContext.tsx) : l'album et la seconde en cours suivent d'un côté à l'autre.
const CLE='fysu-music-player',suivis=new Set,prets=new Map();
const son=new Audio();son.preload='metadata';son.setAttribute('playsinline','');
let reprise=0,seconde=-1,replie=false,cours=null,liste=null;
const dit=()=>suivis.forEach(f=>f());
const garde=()=>{const m=musique;if(!m.album||!m.file.length)return;try{sessionStorage.setItem(CLE,JSON.stringify({album:m.album,queue:m.file,index:m.i,time:son.currentTime||reprise,collapsed:replie,playing:m.joue,from:'boutique'}))}catch{}};
// les titres d'un album sont lus d'avance : sur iPhone, la musique doit partir dans le geste même
const titres=slug=>{let p=prets.get(slug);if(!p){p=fetch('/api/music?slug='+encodeURIComponent(slug)).then(r=>r.ok?r.json():null).then(a=>{const l=(a?.tracks||[]).filter(t=>t?.audio_url);if(!l.length)throw 0;const x={album:{id:a.id,slug:a.slug,title:a.title,artist:a.artist??null,cover_url:a.cover_url??null,brand:a.brand},file:l};p.fait=x;return x});p.catch(()=>prets.delete(slug));prets.set(slug,p)}return p};
const lance=i=>{const m=musique,t=m.file[i];if(!t)return;reprise=0;m.i=i;son.src=t.audio_url;son.play()?.catch(()=>{m.joue=false;dit()});ecran();dit()};
export const musique={albums:null,album:null,file:[],i:0,joue:false,
 get titre(){return this.file[this.i]||null},
 suivre(f){suivis.add(f)},
 charger(){return liste??=fetch('/api/music').then(r=>r.ok?r.json():[]).then(l=>{this.albums=Array.isArray(l)?l:[];for(const a of this.albums)titres(a.slug).catch(()=>{});dit()}).catch(()=>{this.albums??=[];liste=null;dit()})},
 jouer(slug,i=0){const f=x=>{this.album=x.album;this.file=x.file;lance(i)},p=titres(slug);if(p.fait)f(p.fait);else p.then(f).catch(()=>{})},
 joueTitre(i){if(i===this.i)this.bascule();else lance(i)},
 bascule(){if(!son.src)return;if(son.paused)son.play()?.catch(()=>{});else son.pause()},
 suivant(){if(this.file.length)lance((this.i+1)%this.file.length)},
 precedent(){if(!this.file.length)return;if(son.currentTime>3)son.currentTime=0;else lance(Math.max(this.i-1,0))},
 cours(e){cours=e;if(e)e.style.width=(son.duration>0?son.currentTime/son.duration*100:0)+'%'}};
const m=musique;
son.onplay=()=>{m.joue=true;ecran();garde();dit()};son.onpause=()=>{m.joue=false;ecran();garde();dit()};
son.onloadedmetadata=()=>{if(reprise>0){son.currentTime=reprise;reprise=0}};
son.ontimeupdate=()=>{m.cours(cours);const s=Math.floor(son.currentTime);if(s!==seconde){seconde=s;garde()}};
son.onended=()=>{if(m.i<m.file.length-1)lance(m.i+1);else if(m.file.length)lance(0)};
// l'écran verrouillé et les écouteurs commandent aussi
function ecran(){const s=navigator.mediaSession,t=m.titre;if(!s||!t)return;try{s.metadata=new MediaMetadata({title:t.title,artist:t.artist||m.album.artist||'',album:m.album.title,artwork:m.album.cover_url?[{src:m.album.cover_url}]:[]});s.playbackState=m.joue?'playing':'paused';for(const[n,f]of[['play',()=>m.bascule()],['pause',()=>m.bascule()],['nexttrack',()=>m.suivant()],['previoustrack',()=>m.precedent()]])s.setActionHandler(n,f)}catch{}}
// on retrouve l'album en cours ; s'il jouait en arrivant du site, il reprend (au premier toucher si le téléphone l'exige)
try{const v=JSON.parse(sessionStorage.getItem(CLE)||'null'),l=Array.isArray(v?.queue)?v.queue:[],i=Math.min(Math.max(+v?.index||0,0),l.length-1);if(v?.album&&l[i]?.audio_url){m.album=v.album;m.file=l;m.i=i;replie=!!v.collapsed;reprise=+v.time||0;son.src=l[i].audio_url;
 if(v.playing){const G=['pointerup','touchend','click','keydown'],f=()=>{G.forEach(g=>removeEventListener(g,f,true));if(son.paused)son.play()?.catch(()=>{})};son.play().catch(()=>G.forEach(g=>addEventListener(g,f,true)))}}}catch{}
addEventListener('pagehide',garde);
export const etiquetteMusique=(b,t)=>{b.classList.toggle('joue',m.joue);b.setAttribute('aria-label',m.titre?`${t.music}, ${m.titre.title}`:t.music)};
