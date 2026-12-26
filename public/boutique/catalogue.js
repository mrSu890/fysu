// Lieux : cap de départ, demi-largeur à montrer au minimum (degrés), angle vertical minimum.
// Les noms, prix et disponibilités affichés viennent du site (/api/boutique) ; ici, seulement la mise en scène.
export const LIEUX={
 A:{az0:4,az:32,pi:-4,demi:21,fov:52,points:[{lieu:'C',p:[5.3,5.6,1.42]},{lieu:'O',p:[2.62,12.5,1.45]},{lieu:'T',p:[5.45,9.6,2.05]}]},
 C:{url:'comptoir',az:90,pi:-9,demi:17,fov:44},
 S:{url:'soins',az:90,pi:-11,demi:15,fov:44,port:{az:79.7,pi:-8,demi:19}},   // téléphone debout : la vasque et le robinet restent dans l'image
 O:{url:'kiban-collector',az:0,pi:-10,demi:21,fov:50},
 T:{url:'salon-de-the',az:90,pi:-13,demi:15.5,fov:46}};
const parfum=nom=>({nom,t:'tParfum',taille:'100 ml',lieu:'C',tour:360,sym:90,geste:['spray'],demi:7,fov:34,bas:4.2});
const the=nom=>({nom,t:'tThe',lieu:'T',tour:360,sym:360,geste:['open','shut'],demi:6.5,fov:35,bas:3.6});
const soin=n=>({nom:'Sukha',n,court:n,t:'tCorps',taille:'500 ml',lieu:'S',tour:360,sym:90,geste:['pump'],demi:7,fov:32,bas:4});
// washi : part de lumière qui traverse le papier. lum : au repos, [azimut et hauteur des deux lumières], [force de l'ambiance et des lumières], [teinte] ; puis [teinte en main]
const kiban=(court,t,washi,lum)=>({washi,lum,nom:'Kiban',n:court,court,t,lieu:'O',dem:1,tenu:1,geste:['under','over'],retourne:-1.62,incl:.62,cadre:[.46,.86]});
const encens=(court,t)=>({n:'nEncens',court,t,lieu:'O',dem:1,feu:1,tour:90,sym:90,geste:['light','extinguish'],demi:7.4,fov:33,bas:2.4});
export const PRODUITS={
 'parfum-sukha':parfum('Sukha'),'parfum-saudade':parfum('Saudade'),'parfum-limerence':parfum('Limerence'),
 coffret:{n:'nCoffret',court:'nCoffret',t:'tCoffret',lieu:'C',tour:360,arc:32,demi:9.4,fov:34,bas:3.2},
 'soin-gel':soin('nGel'),'soin-lait':soin('nLait'),
 'the-sukha':the('Sukha'),'the-limerence':the('Limerence'),'the-saudade':the('Saudade'),
 'kiban-noir':kiban('noir','tNoir',.06,[[0,65,0,45],[.1,3.1,2.58],[.53,.44,.37],[1,.84,.72]]),'kiban-blanc':kiban('blanc','tUp',.42,[[315,65,0,25],[.02,3.32,.89],[1.79,1.66,1.6],[2.02,1.84,1.74]]),'kiban-jaune':kiban('jaune','tUp',.5,[[270,25,225,25],[0,.96,1.44],[2.5,2.19,2.6],[2.64,2.45,2.7]]),'kiban-bleu':kiban('bleu','tUp',.2,[[270,65,315,25],[1.11,1.23,1.96],[3.12,3.04,2.74],[3.74,4,3.85]]),
 lampe:{n:'nLampe',court:'nLampe',t:'tLampe',lieu:'O',dem:1,tour:90,sym:90,geste:['off','on'],demi:9.6,fov:38,bas:3},
 encens:encens('cInox','tInox'),'encens-bronze':encens('cBronze','tBronze')};
