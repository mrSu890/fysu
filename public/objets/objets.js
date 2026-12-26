/* Les objets FYSU qui se construisent : le trait, puis le verre, le liquide, la pompe, le bouchon, le nom.
   Tout est calculé en direct (WebGL2), sans bibliothèque. Aucune cote ici : les proportions sont relevées sur les photos.
   var o = FYSU.objet(canvas, { objet: "parfum" | "gel" | "lait" | "the", nom: "saudade" | "sukha" | "limerence" });
   o.dessine(p, { fond: [r,v,b], trait: [r,v,b], sombre: 0..1, x: décalage, y: décalage, z: taille, az: angle })   p : 0 → 1 */
(function () {
  "use strict";
  var BASE = "/objets/", T = "/boutique/t/";
  var cl = function (x, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)); }, mix = function (a, b, t) { return a + (b - a) * t; };
  var ss = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  var doux = function (a, b, x) { x = cl((x - a) / (b - a)); return 1 - Math.pow(1 - x, 3); };
  var PI = Math.PI;

  /* ---------- formes ---------- */
  // demi-largeur du corps selon la hauteur : pied, gorge creusée, bloc
  var PROFIL = [[0, .965], [.025, 1], [.2, 1], [.24, .992], [.29, .966], [.36, .925], [.44, .892], [.52, .872], [.6, .866], [.67, .876], [.725, .905], [.76, .945], [.782, .985], [.8, 1], [1.4, 1], [2.2, 1], [3, 1], [3.55, 1], [3.6, .99], [3.63, .965], [3.64, .93]];
  var CORPS = { parfum: { haut: 3.64, cav: [.77, .97, 3.46], niveau: 3.24, tube: .05 }, gel: { haut: 3.72, cav: [.82, .96, 3.54], niveau: 3.34, tube: .075 } };
  // un carré aux coins ronds, parcouru en rond (n : points par coin)
  function carre(w, c, n) { var o = []; for (var k = 0; k < 4; k++) { var cx = (k === 0 || k === 3 ? 1 : -1) * (w - c), cy = (k < 2 ? 1 : -1) * (w - c); for (var i = 0; i <= n; i++) { var a = k * PI / 2 + i / n * PI / 2; o.push([cx + Math.cos(a) * c, cy + Math.sin(a) * c, Math.cos(a), Math.sin(a)]); } } return o; }
  function Maille() { this.v = []; this.i = []; }
  Maille.prototype.p = function (x, y, z, a, b, c) { this.v.push(x, y, z, a, b, c); return this.v.length / 6 - 1; };
  Maille.prototype.bandes = function (n, m, ferme) { var d = this.d || 0; for (var j = 0; j < n - 1; j++) for (var i = 0; i < (ferme ? m : m - 1); i++) { var a = d + j * m + i, b = d + j * m + (i + 1) % m; this.i.push(a, b, a + m, b, b + m, a + m); } this.d = this.v.length / 6; };
  function corps(haut) { // le bloc : profil balayé sur le carré arrondi
    var M = new Maille(), P = PROFIL.map(function (q) { return [q[0] > 3 ? q[0] - 3.64 + haut : q[0], q[1]]; }), c = .1;
    P.forEach(function (q, j) { var a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], dz = b[0] - a[0], dw = b[1] - a[1], l = Math.hypot(dz, dw) || 1; carre(q[1], c, 6).forEach(function (e) { M.p(e[0], e[1], q[0], e[2] * dz / l, e[3] * dz / l, -dw / l); }); });
    M.bandes(P.length, 28, 1);
    [[P[P.length - 1], 1], [P[0], -1]].forEach(function (x) { var k = M.p(0, 0, x[0][0], 0, 0, x[1]), r = carre(x[0][1], c, 6).map(function (e) { return M.p(e[0], e[1], x[0][0], 0, 0, x[1]); }); r.forEach(function (a, i) { M.i.push(k, a, r[(i + 1) % 28]); }); }); M.d = M.v.length / 6;
    return M;
  }
  function tour(M, prof, n, strie) { // une pièce tournée : profil [rayon, hauteur]
    var N = n || 48; prof.forEach(function (q, j) { var a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], dz = b[1] - a[1], dr = b[0] - a[0], l = Math.hypot(dz, dr) || 1; for (var i = 0; i < N; i++) { var t = i / N * 2 * PI, r = q[0], x = 0; if (strie) { x = Math.sin(t * strie) * .55; r += Math.cos(t * strie) * .008; } var u = t + x * .5; M.p(Math.cos(t) * r, Math.sin(t) * r, q[1], Math.cos(u) * dz / l, Math.sin(u) * dz / l, -dr / l); } }); M.bandes(prof.length, N, 1); return M;
  }
  var dur = function (l) { var o = []; l.forEach(function (q, i) { o.push(q); if (i && i < l.length - 1) o.push([q[0], q[1]]); }); return o; }; // arêtes nettes
  function facettes(l) { var M = []; for (var i = 0; i < l.length - 1; i++) M.push([l[i], l[i + 1]]); return M; }
  function piece(l, n, strie) { var M = new Maille(); facettes(l).forEach(function (s, i) { tour(M, s, n, i === 1 && strie ? strie : 0); }); return M; }
  function bec() { // la pompe : un bec courbe qui s'affine
    var C = [[.3, 4.93, .02, .02], [.27, 4.91, .05, .035], [.17, 4.85, .13, .06], [.04, 4.82, .19, .085], [-.12, 4.84, .19, .09], [-.32, 4.89, .16, .08], [-.55, 4.92, .13, .066], [-.75, 4.89, .105, .058], [-.92, 4.8, .085, .052], [-1, 4.73, .075, .05], [-1.01, 4.72, .02, .02]], M = new Maille(), N = 20;
    C.forEach(function (q, j) { var a = C[Math.max(0, j - 1)], b = C[Math.min(C.length - 1, j + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz); tx /= l; tz /= l; for (var i = 0; i < N; i++) { var t = i / N * 2 * PI, u = Math.cos(t), w = Math.sin(t); M.p(q[0] + tz * w * q[3], u * q[2], q[1] - tx * w * q[3], tz * w, u * q[3] / q[2], -tx * w); } }); M.bandes(C.length, N, 1); return M;
  }
  function boule(n) { var P = [], k = n || 24; for (var i = 0; i <= k; i++) { var a = -PI / 2 + i / k * PI; P.push([Math.cos(a), Math.sin(a)]); } var M = new Maille(); P.forEach(function (q) { for (var i = 0; i < 48; i++) { var t = i / 48 * 2 * PI; M.p(Math.cos(t) * q[0], Math.sin(t) * q[0], q[1], Math.cos(t) * q[0], Math.sin(t) * q[0], q[1]); } }); M.bandes(P.length, 48, 1); return M; }
  // le kiban : 24 nervures ; o = 0 replié, 1 ouvert. Recalculé pendant l'ouverture.
  var K = { haut: 4.88, r0: .2, R: 1.2, bas: 4.2 }, KL = Math.hypot(K.R - K.r0, K.haut - K.bas);
  function nervure(o, s) { // un point de la toile : s de 0 (sommet) à 1 (bord)
    var a = mix(1.5, Math.atan2(K.haut - K.bas, K.R - K.r0), o), r = K.r0 + Math.cos(a) * KL * s, z = K.haut - Math.sin(a) * KL * s; return [r, z + Math.sin(s * PI) * -.05 * o, a];
  }
  function kiban(o) {
    var M = new Maille(), N = 96, S = 7; o = cl(o);
    for (var f = 0; f < 2; f++) { // dessus, puis dessous
      for (var j = 0; j <= S; j++) for (var i = 0; i < N; i++) { var s = j / S, q = nervure(o, s), t = i / N * 2 * PI, w = Math.cos(t * 24), pli = (1 - o) * .16 * s + .012 * o * s, r = Math.max(.02, q[0] - pli * (.5 - .5 * w)) - f * .015, n = t - Math.sin(t * 24) * (.5 * (1 - o) + .34 * o * ss(.02, .4, s)), z = q[1] - f * .05, up = Math.cos(q[2]), ho = Math.sin(q[2]); var sg = f ? -1 : 1; M.p(Math.cos(t) * r, Math.sin(t) * r, z, Math.cos(n) * ho * sg, Math.sin(n) * ho * sg, up * sg); }
      M.bandes(S + 1, N, 1);
    }
    var b = nervure(o, 1); [0, 1].forEach(function (k) { for (var i = 0; i < N; i++) { var t = i / N * 2 * PI, w = Math.cos(t * 24), r = b[0] - ((1 - o) * .16 + .012 * o) * (.5 - .5 * w); M.p(Math.cos(t) * (r + .006), Math.sin(t) * (r + .006), b[1] - k * .05, Math.cos(t), Math.sin(t), .2); } }); M.bandes(2, N, 1);
    return M;
  }
  function tube(r, a, b, fond, haut) { var M = new Maille(), N = 96, H = 40; for (var j = 0; j <= H; j++) for (var i = 0; i <= N; i++) { var t = i / N * 2 * PI, e = Math.min(j, H - j) < 1 ? .012 : 0; M.p(Math.cos(t) * (r - e), Math.sin(t) * (r - e), mix(a, b, j / H), Math.cos(t), Math.sin(t), 0); } M.bandes(H + 1, N + 1, 0); [[a, -1, fond], [b, 1, haut]].forEach(function (x) { if (!x[2]) return; var k = M.p(0, 0, x[0], 0, 0, x[1]), l = []; for (var i = 0; i < N; i++) { var t = i / N * 2 * PI; l.push(M.p(Math.cos(t) * (r - .012), Math.sin(t) * (r - .012), x[0], 0, 0, x[1])); } l.forEach(function (q, i) { M.i.push(k, q, l[(i + 1) % N]); }); }); return M; }

  /* ---------- le trait ---------- */
  function Traits() { this.v = []; }
  Traits.prototype.l = function (P, a, b, e, op) { // points, début et fin du tracé, épaisseur, force
    var L = [0], i; for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); var t = L[L.length - 1] || 1;
    for (i = 1; i < P.length; i++) { var A = P[i - 1], B = P[i], ta = mix(a, b, L[i - 1] / t), tb = mix(a, b, L[i] / t), v = this.v; [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]].forEach(function (k) { v.push(A[0], A[1], A[2], B[0], B[1], B[2], k[0], k[1], ta, tb, e || 1, op || 1); }); } return this;
  };
  Traits.prototype.cercle = function (r, z, a, b, e, op, d) { var P = []; for (var i = 0; i <= 64; i++) { var t = (d || 0) + i / 64 * 2 * PI; P.push([Math.cos(t) * r, Math.sin(t) * r, z]); } return this.l(P, a, b, e, op); };
  Traits.prototype.carre = function (w, z, a, b, e, op, c) { var P = carre(w, c === undefined ? .1 : c, 5).map(function (q) { return [q[0], q[1], z]; }); P.push(P[0]); return this.l(P, a, b, e, op); };
  function traitsCorps(haut, cav) {
    var t = new Traits(); t.l([[0, 0, -.35], [0, 0, 6]], 0, .5, .8, .35);
    t.carre(1, 0, .02, .2, 1.3); t.carre(1, .2, .1, .28); t.carre(.866, .6, .18, .36, 1, .7); t.carre(1, .8, .26, .44); t.carre(1, haut - .04, .55, .82, 1.3); t.carre(.93, haut, .62, .86, 1, .6);
    var P = PROFIL.map(function (q) { return [q[0] > 3 ? q[0] - 3.64 + haut : q[0], q[1]]; }), s = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    s.forEach(function (k, i) { [0, 1].forEach(function (m) { t.l(P.map(function (q) { var w = q[1], v = w - .1; return m ? [k[0] * w, k[1] * v, q[0]] : [k[0] * v, k[1] * w, q[0]]; }), .1 + i * .03 + m * .015, .72 + i * .03 + m * .015, 1.1, .9); }); });
    var c = cav[0]; t.carre(c, cav[1], .5, .66, .8, .4); t.carre(c, cav[2], .72, .9, .8, .4); s.forEach(function (k, i) { t.l([[k[0] * (c - .03), k[1] * (c - .03), cav[1]], [k[0] * (c - .03), k[1] * (c - .03), cav[2]]], .56 + i * .02, .84 + i * .02, .8, .4); });
    return t;
  }

  /* ---------- lumière et matières ---------- */
  var LUM = "uniform float S;uniform vec3 F;" +
    // un studio : deux grandes boîtes à lumière sur les côtés, une en haut, le fond de la page derrière
    "float bo(float x,float c,float w,float s){return smoothstep(w+s,w-s,abs(x-c));}" +
    "vec3 env(vec3 d,float r){float a=atan(d.x,-d.y),z=d.z;float g=bo(a,-1.02,.11,.035+r)*bo(z,.18,.55,.10+r)*3.4*(.45+.55*smoothstep(-.4,.6,z))+bo(a,-.62,.012,.012+r)*bo(z,.18,.55,.1+r)*2.+bo(a,1.32,.07,.02+r)*bo(z,.12,.62,.10+r)*4.2+bo(a,2.75,.22,.12+r)*bo(z,.3,.4,.2+r)*.9+bo(a,-2.42,.05,.03+r)*bo(z,.25,.45,.25+r)*2.2+bo(a,-2.05,.03,.02+r)*bo(z,.2,.5,.2+r)*1.4+smoothstep(.80-r,.97,z)*1.1;" +
    "vec3 n=vec3(.010)+vec3(.030,.032,.034)*smoothstep(-.4,.9,z)+g*vec3(1.,.97,.93)*.9;vec3 j=F*mix(.05,.42,smoothstep(-.3,.95,z))*(1.-.55*bo(a,-1.75,.14,.06+r)-.45*bo(a,1.85,.2,.06+r))+g*.62;return mix(j,n,S);}" +
    // ce qu'on voit à travers le verre
    "vec3 dos(vec3 d){float a=atan(d.x,d.y);vec3 n=vec3(.60,.62,.58)*(.12+.95*exp(-a*a*3.2)*smoothstep(-.75,.35,d.z)*smoothstep(1.,.2,d.z));return mix(F,n,S);}";
  var VS = "#version 300 es\nlayout(location=0)in vec3 a;layout(location=1)in vec3 b;uniform mat4 V;uniform mat3 M;uniform vec3 D;uniform float E;out vec3 o,n,w,N;void main(){o=a*E;n=b;vec3 p=M*(o+D);w=p;N=M*b;gl_Position=V*vec4(p,1.);}";
  var FS = "#version 300 es\nprecision highp float;in vec3 o,n,w,N;out vec4 c;uniform vec3 O,D,Cv,Sg,Sl,Et;uniform mat3 M;uniform float H,Ht,Nv,Tb,Al,Lt,Tr,Ro,Nm,Cr;uniform int m;uniform sampler2D X;" + LUM +
    "float fr(float x,float f){return f+(1.-f)*pow(1.-x,5.);}" +
    // dans un bloc : le rayon entre, traverse la cavité, le liquide, la paille, et ressort
    "vec3 bloc(vec3 P,vec3 d,vec3 g){vec3 r=refract(d,g,.667);if(dot(r,r)<.1)r=reflect(d,g);vec3 i=1./(r+vec3(1e-5));float wl=P.z<.8?mix(1.,.9,smoothstep(.2,.55,P.z)):1.;vec3 tx=(sign(r)*vec3(wl,wl,0.)-vec3(P.xy,0.))*i;float tz=r.z>0.?(Ht-P.z)*i.z:-P.z*i.z,te=max(0.,min(min(tx.x,tx.y),tz));" +
    "vec3 ne=te==tz?vec3(0,0,sign(r.z)):(tx.x<tx.y?vec3(sign(r.x),0,0):vec3(0,sign(r.y),0));" +
    "vec3 b0=vec3(-Cv.x,-Cv.x,Cv.y),b1=vec3(Cv.x,Cv.x,min(Cv.z,H)),q0=(b0-P)*i,q1=(b1-P)*i,mn=min(q0,q1),mx=max(q0,q1);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),mx.z);float lv=0.,ca=0.,su=0.;vec3 pa=vec3(0.);" +
    "if(t1>t0){ca=t1-t0;float tn=(Nv-P.z)*i.z,z0=P.z+r.z*t0,z1=P.z+r.z*t1;float u0=t0,u1=t1;if(z0>Nv&&z1>Nv)u1=u0;else if(z0>Nv)u0=tn;else if(z1>Nv)u1=tn;lv=max(0.,u1-u0);" +
    "su=exp(-pow((P.z+r.z*t0-Nv)*34.,2.))+.5*exp(-pow((P.z+r.z*t1-Nv)*40.,2.));" +
    "vec3 pe=P+r*t0;float ed=min(Cv.x-abs(abs(mn.x)>abs(mn.y)&&t0==mn.x?pe.y:pe.x),min(pe.z-Cv.y,Cv.z-pe.z));su+=0.;pa.x=smoothstep(.0,.05,ed);}" +
    "vec2 a2=r.xy;float A=dot(a2,a2),B=dot(P.xy,a2),tc=-B/max(A,1e-4),dd=length(P.xy+a2*tc),tb=Tb*(P.z+r.z*tc>3.?2.1:1.);float pl=smoothstep(tb+.012,tb-.012,dd)*step(P.z+r.z*tc,H)*step(.9,P.z+r.z*tc)*step(1e-3,Tr);" +
    "vec3 x=refract(r,-ne,1.5),s;if(dot(x,x)<.1){vec3 rr=reflect(r,-ne);vec3 y=rr*vec3(1.,1.,1.);s=env(M*y,.12)*.55+dos(M*y)*.25;}else s=dos(M*x);" +
    "float gl=max(0.,te-ca);vec3 T=exp(-Sg*gl);if(Lt>.5&&lv>.001){float hz=clamp((P.z-1.)/2.4,0.,1.);vec3 la=Sl*mix(.62,1.,.5+.5*dot(M*vec3(0,0,1),vec3(0,0,1))*hz)*mix(vec3(.86),vec3(.80,.77,.72),S);s=mix(s,la*(.72+.28*pa.x),1.);}else s*=exp(-Sl*lv);" +
    "s=mix(s,s*(1.+.7*S)+vec3(.05),clamp(su,0.,1.)*.45*step(P.z,H));s=mix(s,mix(vec3(.02),Lt>-.5&&Tr>1.5?vec3(.62,.55,.42)*mix(1.,.5,S):vec3(.018),1.)*exp(-Sl*lv*.4),pl*(Lt>.5?0.:1.));return s*T*mix(.72,1.,pa.x*step(.001,ca)+step(ca,.001));}" +
    "void main(){if(o.z+D.z>H)discard;vec3 V=normalize(w-O),g=normalize(N);if(m==0?!gl_FrontFacing:dot(g,V)>0.)g=-g;float nv=clamp(-dot(g,V),0.,1.);vec3 R=reflect(V,g);vec3 k;float al=Al;" +
    "if(m==0){vec3 lo=transpose(M)*V,ln=normalize(n)*(gl_FrontFacing?1.:-1.);k=gl_FrontFacing?bloc(o,lo,ln):Sg.x>1.?vec3(.012):F*mix(.7,.12,S);k+=fr(nv,.036)*mix(.72,1.,S)*env(R,.02);" +
      "if(Nm>0.&&ln.y<-.9){vec2 u=vec2(o.x/Et.x,(o.z-Et.y)/Et.z);u=vec2(u.x*.5+.5,1.-u.y);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 t=texture(X,u);float av=smoothstep(Nm*1.3-.3,Nm*1.3,u.x);k=mix(k,vec3(Sg.x>1.?.86:.05),t.a*(1.-av));}}}" +
    "else if(m==1){k=vec3(.010)+env(R,Ro)*fr(nv,.05)*mix(1.,.62,Ro);k+=vec3(.035)*pow(max(0.,dot(g,normalize(vec3(-.6,-.6,.5)))),2.)*(1.+3.*Ro);}" +
    "else if(m==2){vec3 r=refract(V,g,.667);float t=-2.*dot(r,g);vec3 q=normalize(-g*0.+(w+r*t)-(w-g));vec3 x=refract(r,-q,1.5);if(dot(x,x)<.1)x=reflect(r,-q);k=(dos(x)*.95+env(x,.02)*.55)*exp(-vec3(1.05,1.02,1.02)*t*.80)*mix(.05,1.25,smoothstep(.12,.85,nv))+pow(max(0.,dot(R,normalize(vec3(-.55,-.6,.58)))),60.)*1.6*mix(vec3(1.),vec3(1.,.97,.93),S)+fr(nv,.043)*env(R,.01);}" +
    "else if(m==3){float tr=exp(-2.3/max(.25,nv));k=dos(refract(V,g,.8))*tr*vec3(.5,.52,.5)+env(R,.02)*fr(nv,.05)*1.25;}" +
    "else if(m==4){float an=atan(o.x,-o.y)/6.28318+.5;if(an>Nm*1.02-o.z*.012)discard;vec2 u=vec2(an,1.-(o.z+Cr)/9.65);vec3 t=abs(normalize(n).z)>.9?vec3(.80,.78,.74):texture(X,u).rgb;if(!gl_FrontFacing)t=vec3(.55,.53,.50);float mo=(dot(t,vec3(.33))<.0?0.:1.);float dl=max(0.,dot(g,normalize(vec3(-.75,-.6,.35)))),d2=max(0.,dot(g,normalize(vec3(.9,-.25,.25))));vec3 li=mix(vec3(.60)+.46*dl+.12*d2,vec3(.045)+1.05*dl+.30*d2,S);k=t*t*li*1.12;float jo=abs(o.z+Cr-7.62);k*=1.-.55*smoothstep(.02,.0,jo);k=sqrt(k)*sqrt(k)*1.;k+=env(R,.5)*.012;}" +
    "else{k=vec3(.80,.78,.74)*mix(.8,.25+.6*max(0.,dot(g,normalize(vec3(-.7,-.6,.4)))),S);}" +
    // le bord qui monte : une ligne de lumière, comme du verre qu'on coule
    "float b=smoothstep(.05,.0,H-(o.z+D.z))*step(.001,Tr);k+=b*mix(vec3(.0),vec3(.85),S);k=mix(k,k*(1.-b*.7*(1.-S)),1.);" +
    "k*=mix(.72,1.,smoothstep(.0,.35,max(k.r,k.g)));k=pow(clamp(k/(1.+max(0.,max(k.r,max(k.g,k.b))-1.)*.6),0.,1.),vec3(.4545));c=vec4(k*al,al);}";
  var VL = "#version 300 es\nlayout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec4 k;layout(location=3)in vec2 e;uniform mat4 V;uniform mat3 M;uniform vec3 D;uniform vec2 R;uniform float q;out float t,s,f;void main(){vec4 A=V*vec4(M*(a+D),1.),B=V*vec4(M*(b+D),1.);vec2 x=normalize((B.xy/B.w-A.xy/A.w)*R+vec2(1e-6));vec4 P=mix(A,B,k.x);float l=(e.x*q*.5+1.);P.xy+=vec2(-x.y,x.x)*k.y*l/R*2.*P.w;P.z-=.0009*P.w;t=mix(k.z,k.w,k.x);s=k.y*l;f=e.y;gl_Position=P;gl_PointSize=1.;}";
  var FL = "#version 300 es\nprecision highp float;in float t,s,f;out vec4 c;uniform float p,al,q,ep;uniform vec3 co;void main(){if(t>p)discard;float a=smoothstep(q*.5*ep+1.,q*.5*ep-.2,abs(s))*f*al;float he=exp(-(p-t)*38.)*step(p,.999);a=min(1.,a*(1.+he*1.6));c=vec4(co*a,a);}";
  var VO = "#version 300 es\nlayout(location=0)in vec3 a;uniform mat4 V;uniform float E;out vec2 u;void main(){u=a.xy;gl_Position=V*vec4(a.xy*E,0.,1.);}";
  var FO = "#version 300 es\nprecision highp float;in vec2 u;out vec4 c;uniform float al,S,E,rd;uniform mat3 M;void main(){vec2 q=(transpose(M)*vec3(u*E,0.)).xy;float d=rd>0.?length(q)-1.:length(max(abs(q)-.9,0.))-.1;d=max(d,0.);float a=(.55*exp(-d*5.)+.22*exp(-d*1.3))*al*smoothstep(1.,.45,length(u));c=S>.5?vec4(vec3(.5,.5,.48)*a*.16,0.):vec4(0.,0.,0.,a*.62);}";

  /* ---------- matrices ---------- */
  function vue(fov, asp, e, c, dx, dy, zo) { // caméra e → c, hauteur = z ; dx, dy : décalage à l'écran
    var f = [c[0] - e[0], c[1] - e[1], c[2] - e[2]], l = Math.hypot(f[0], f[1], f[2]); f = f.map(function (x) { return x / l; }); var s = [f[1], -f[0], 0], n = Math.hypot(s[0], s[1]); s = [s[0] / n, s[1] / n, 0]; var u = [s[1] * f[2], -s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
    var t = zo / Math.tan(fov / 2), N = l * .4, Z = l * 2.2, a = -(Z + N) / (Z - N), b = -2 * Z * N / (Z - N), d = function (v) { return -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); };
    var X = [s[0], s[1], s[2], d(s)], Y = [u[0], u[1], u[2], d(u)], W = [f[0], f[1], f[2], d(f)], m = []; for (var i = 0; i < 4; i++) m.push(X[i] * t / asp + dx * W[i], Y[i] * t + dy * W[i], -W[i] * a + (i === 3 ? b : 0), W[i]); return m;
  }

  function Objet(cv, op) {
    var gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" }); if (!gl) return null;
    var kind = op.objet === "lait" ? "gel" : op.objet, self = this, pr = {}, G = {}, tex = null, texOk = 0, mort = false, dernier = null;
    function prog(v, f) { var P = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); }); gl.linkProgram(P); var u = {}, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(P, i).name; u[a] = gl.getUniformLocation(P, a); } return { p: P, u: u }; }
    function maille(M, dyn) { var va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(M.v), dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(M.i), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a: va, b: vb, n: M.i.length }; }
    function traits(t, dyn) { var va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(t.v), dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 2, 40]].forEach(function (x) { gl.enableVertexAttribArray(x[0]); gl.vertexAttribPointer(x[0], x[1], gl.FLOAT, false, 48, x[2]); }); gl.bindVertexArray(null); return { a: va, b: vb, n: t.v.length / 12 }; }
    var maj = function (g, v) { gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); };
    function traitsKiban(o) { var t = new Traits(), i, j; for (i = 0; i < 24; i++) { var a = i / 24 * 2 * PI, P = []; for (j = 0; j <= 5; j++) { var q = nervure(o, j / 5); P.push([Math.cos(a) * q[0], Math.sin(a) * q[0], q[1]]); } t.l(P, .0 + i * .018, .5 + i * .018, 1, .9); } var b = nervure(o, 1); t.cercle(b[0], b[1], .5, 1, 1.2); t.cercle(b[0], b[1] - .05, .55, 1, .8, .5); t.cercle(K.r0, K.haut, .1, .5, 1); return t; }
    function init() {
      pr.s = prog(VS, FS); pr.l = prog(VL, FL); pr.o = prog(VO, FO); G = {};
      var sol = new Maille();[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { sol.p(q[0], q[1], 0, 0, 0, 1); }); sol.i = [0, 1, 2, 0, 2, 3]; G.sol = maille(sol);
      if (kind === "the") {
        G.tube = maille(tube(1, 0, 7.62, 1, 0)); G.col = maille(tube(.93, 7.3, 8.3, 0, 0)); G.cape = maille(tube(1, 0, 2.03, 0, 1));
        var t = new Traits(), i; t.l([[0, 0, -.5], [0, 0, 10.4]], 0, .4, .8, .35); for (i = 0; i <= 8; i++) t.cercle(1, i * 7.62 / 8, .04 + i * .085, .2 + i * .085, i === 0 || i === 8 ? 1.3 : .8, i === 0 || i === 8 ? 1 : .45, i); t.cercle(1, 9.65, .8, .96, 1.3); t.cercle(1, 7.7, .74, .9, 1, .7);
        for (i = 0; i < 12; i++) { var a = i / 12 * 2 * PI; t.l([[Math.cos(a), Math.sin(a), 0], [Math.cos(a), Math.sin(a), 9.65]], .1 + (i % 4) * .03, .86 + (i % 4) * .03, .8, i % 3 ? .4 : .85); } G.traits = traits(t);
      } else {
        var C = CORPS[kind]; G.corps = maille(corps(C.haut)); G.traits = traits(traitsCorps(C.haut, C.cav));
        if (kind === "parfum") {
          G.col = maille(piece([[.02, 3.62], [.44, 3.62], [.44, 3.7], [.395, 3.71], [.395, 4.3], [.02, 4.3]], 48)); G.kiban = maille(kiban(0), 1); G.tk = traits(traitsKiban(0), 1); G.bague = maille(piece([[.02, 4.84], [.215, 4.84], [.225, 4.88], [.215, 4.92], [.12, 4.95]], 40)); G.boule = maille(boule());
          var b = new Traits(); b.cercle(1, 0, 0, .7, 1); var P = [], Q = []; for (var j = 0; j <= 48; j++) { var c = j / 48 * 2 * PI; P.push([Math.cos(c), 0, Math.sin(c)]); Q.push([0, Math.cos(c), Math.sin(c)]); } b.l(P, .15, .9, 1).l(Q, .3, 1, 1); G.tb = traits(b);
        } else {
          G.anneau = maille(piece([[.02, 3.7], [.37, 3.7], [.37, 3.84], [.02, 3.84]], 40)); G.col = maille(piece([[.3, 3.84], [.415, 3.84], [.415, 4.36], [.4, 4.38], [.02, 4.38]], 240, 60)); G.tige = maille(piece([[.3, 4.38], [.305, 4.38], [.305, 4.58], [.28, 4.6], [.2, 4.6], [.19, 4.84], [.02, 4.84]], 40)); G.bec = maille(bec());
          var tp = new Traits(); tp.cercle(.415, 3.84, 0, .4, 1).cercle(.415, 4.36, .1, .5, 1).cercle(.305, 4.58, .3, .7, 1); tp.l([[-1, 0, 4.76], [-.75, 0, 4.95], [-.4, 0, 4.97], [-.1, 0, 4.93], [.3, 0, 4.95]], .4, 1, 1.1).l([[-1, 0, 4.68], [-.75, 0, 4.83], [-.4, 0, 4.82], [-.1, 0, 4.75], [.3, 0, 4.91]], .45, 1, 1.1); G.tp = traits(tp);
        }
      }
      tex = gl.createTexture(); texOk = 0; if (self.im) pose(self.im);
    }
    function pose(i) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); var x = gl.getExtension("EXT_texture_filter_anisotropic"); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); texOk = 1; }
    init();
    var src = kind === "the" ? BASE + "the-" + (op.nom || "saudade") + ".webp" : kind === "gel" ? T + "encre-" + op.objet + ".png" : T + "nom-" + (op.nom || "saudade") + ".png";
    var im = new Image(); im.onload = function () { self.im = im; if (mort) return; try { pose(im); } catch (e) {} if (dernier) self.dessine(dernier[0], dernier[1]); if (op.pret) op.pret(); }; im.src = src;
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); mort = true; });
    cv.addEventListener("webglcontextrestored", function () { mort = false; try { init(); if (dernier) self.dessine(dernier[0], dernier[1]); } catch (e) { mort = true; } });

    this.taille = function (w, h, d) { var W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; return true; } return false; };
    this.detruit = function () { mort = true; var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); };
    this.dessine = function (p, o) {
      dernier = [p, o]; if (mort) return; p = cl(p);
      var W = cv.width, H = cv.height, asp = W / H, q = Math.max(1, Math.min(W, H) / 420), the = kind === "the", haut = the ? 9.65 : 5.55, sb = o.sombre;
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      var az = o.az !== undefined ? o.az : mix(-1.15, .36, ss(0, 1, p)), ca = Math.cos(az), sa = Math.sin(az), M = [ca, sa, 0, -sa, ca, 0, 0, 0, 1], fov = .40, dist = haut * 3.1, el = mix(.30, .075, ss(.05, .9, p));
      var eye = [0, -Math.cos(el) * dist, haut * .49 + Math.sin(el) * dist], V = vue(fov, asp, eye, [0, 0, haut * .49], o.x || 0, o.y || 0, (o.z || 1) * .5 / .5);
      var S = pr.s, u = S.u, lin = function (c) { return c.map(function (x) { return Math.pow(x, 2.2); }); }, fond = lin(o.fond);
      gl.useProgram(S.p); gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix3fv(u.M, false, M); gl.uniform3fv(u.O, eye); gl.uniform3fv(u.F, fond); gl.uniform1f(u.S, sb); gl.uniform1i(u.X, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      var pose_ = function (g, m, d, x) { x = x || {}; gl.uniform1i(u.m, m); gl.uniform3f(u.D, d[0], d[1], d[2]); gl.uniform1f(u.E, x.e || 1); gl.uniform1f(u.H, x.h === undefined ? 99 : x.h); gl.uniform1f(u.Al, x.al === undefined ? 1 : x.al); gl.uniform1f(u.Ro, x.ro || 0); gl.uniform1f(u.Tr, x.tr || 0); gl.uniform1f(u.Nm, x.nm || 0); gl.uniform1f(u.Cr, x.cr || 0); gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); };
      var ombre = function (a, r) { if (a <= 0) return; gl.useProgram(pr.o.p); gl.uniformMatrix4fv(pr.o.u.V, false, V); gl.uniformMatrix3fv(pr.o.u.M, false, M); gl.uniform1f(pr.o.u.E, 4.2); gl.uniform1f(pr.o.u.al, a); gl.uniform1f(pr.o.u.S, sb); gl.uniform1f(pr.o.u.rd, r); gl.depthMask(false); gl.bindVertexArray(G.sol.a); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); gl.useProgram(S.p); };
      var trait = function (g, pp, a, d, e) { if (a <= 0 || pp <= 0) return; var L = pr.l; gl.useProgram(L.p); gl.uniformMatrix4fv(L.u.V, false, V); gl.uniformMatrix3fv(L.u.M, false, M); gl.uniform3f(L.u.D, d[0], d[1], d[2]); gl.uniform2f(L.u.R, W, H); gl.uniform1f(L.u.q, q * 1.15); gl.uniform1f(L.u.ep, e || 1); gl.uniform1f(L.u.p, pp); gl.uniform1f(L.u.al, a); gl.uniform3fv(L.u.co, o.trait); gl.depthMask(false); gl.bindVertexArray(g.a); gl.drawArrays(gl.TRIANGLES, 0, g.n); gl.depthMask(true); gl.useProgram(S.p); };
      if (the) {
        var en = ss(.30, .62, p), de = 1 - doux(.62, .82, p), tq = ss(0, .32, p);
        ombre(ss(.34, .6, p), 1);
        gl.uniform3f(u.Cv, 0, 0, 0);
        if (en > 0) pose_(G.tube, 4, [0, 0, 0], { nm: en * 1.12 });
        if (p > .42) pose_(G.col, 5, [0, 0, 0], { al: ss(.5, .56, p) });
        if (p > .56) pose_(G.cape, 4, [0, 0, 7.62 + de * 2.6], { nm: ss(.5, .64, p) * 1.2, cr: 7.62, al: 1 });
        trait(G.traits, tq, 1 - ss(.46, .66, p) * .999, [0, 0, 0]);
      } else {
        var C = CORPS[kind], parf = kind === "parfum", h = ss(.24, .46, p) * (C.haut + .08), plein = p > .47, ni = mix(C.cav[1] - .05, C.niveau, ss(.45, .60, p)), fini = ss(.985, 1, 0);
        ombre(ss(.26, .46, p), 0);
        gl.uniform3f(u.Cv, C.cav[0], C.cav[1], C.cav[2]); gl.uniform1f(u.Ht, C.haut); gl.uniform1f(u.Nv, ni); gl.uniform1f(u.Tb, C.tube * ss(.50, .54, p));
        if (parf) { gl.uniform3f(u.Sg, 2.5, 2.55, 2.5); var li = { sukha: [.42, .40, .62], saudade: [.34, .36, .52], limerence: [.34, .40, .42] }[op.nom] || [.4, .4, .6]; gl.uniform3fv(u.Sl, li); gl.uniform1f(u.Lt, 0); }
        else { gl.uniform3f(u.Sg, .20, .10, .14); gl.uniform1f(u.Lt, op.objet === "lait" ? 1 : 0); if (op.objet === "lait") gl.uniform3f(u.Sl, .92, .86, .78); else gl.uniform3f(u.Sl, .15, .16, .46); } gl.uniform3fv(u.Et, parf ? [.667, 1.744, .775] : [.92, 1.72, 1.012]);
        var nom = texOk ? ss(.86, .97, p) : 0;
        if (h > 0) { gl.enable(gl.CULL_FACE); if (!plein) { gl.cullFace(gl.FRONT); pose_(G.corps, 0, [0, 0, 0], { h: h, tr: 1 }); } gl.cullFace(gl.BACK); pose_(G.corps, 0, [0, 0, 0], { h: plein ? 99 : h, tr: plein ? (parf ? 1 : 2) : 1, nm: nom }); gl.disable(gl.CULL_FACE); }
        trait(G.traits, ss(0, .28, p), 1 - ss(.40, .52, p), [0, 0, 0]);
        if (parf) {
          var vi = 1 - doux(.54, .64, p); if (p > .54) pose_(G.col, 1, [0, 0, vi * 1.7], { ro: .28, al: ss(.54, .57, p) });
          // le kiban : d'abord replié, il descend, s'ouvre, puis la bille se pose
          var tk = ss(.58, .68, p), dk = (1 - doux(.60, .74, p)) * 1.1, ou = doux(.68, .84, p), ma = ss(.70, .80, p);
          if (tk > 0) { if (Math.abs((this.ou === undefined ? -1 : this.ou) - ou) > 1e-4) { maj(G.kiban, kiban(ou).v); maj(G.tk, traitsKiban(ou).v); this.ou = ou; } if (ma > 0) { if (ma < 1) { gl.depthMask(true); } pose_(G.kiban, 3, [0, 0, dk], { al: ma }); pose_(G.bague, 1, [0, 0, dk], { ro: .05, al: ma }); } trait(G.tk, tk, mix(1, sb > .5 ? .16 : 0, ss(.78, .92, p)), [0, 0, dk], mix(1, .8, ma)); }
          var tb = ss(.76, .82, p), db = (1 - doux(.78, .89, p)) * .8; if (tb > 0) { var mb = ss(.82, .88, p); if (mb > 0) { gl.uniform1f(u.E, .325); pose_(G.boule, 2, [0, 0, 5.24 + db], { e: .325, al: mb }); } if (mb < 1) { traitBoule(tb, 1 - mb, 5.24 + db); } }
        } else {
          var vg = (1 - doux(.56, .70, p)) * 2.2, a2 = ss(.56, .62, p); if (p > .5) pose_(G.anneau, 1, [0, 0, 0], { ro: .1, al: ss(.5, .54, p) * .55 });
          if (a2 > 0) { pose_(G.col, 1, [0, 0, vg], { ro: .3, al: a2 }); }
          var v2 = (1 - doux(.64, .82, p)) * 1.6, a3 = ss(.66, .74, p); trait(G.tp, ss(.54, .70, p), 1 - ss(.72, .82, p), [0, 0, v2]); if (a3 > 0) { pose_(G.tige, 1, [0, 0, v2], { ro: .16, al: a3 }); pose_(G.bec, 1, [0, 0, v2], { ro: .1, al: a3 }); }
        }
      }
      function traitBoule(pp, a, z) { var L = pr.l; gl.useProgram(L.p); var V2 = V.slice(), r = .325; for (var i = 0; i < 4; i++) { V2[12 + i] = V[12 + i] + V[8 + i] * z; } for (i = 0; i < 12; i++) V2[i] = V[i] * r; gl.uniformMatrix4fv(L.u.V, false, V2); gl.uniformMatrix3fv(L.u.M, false, M); gl.uniform3f(L.u.D, 0, 0, 0); gl.uniform2f(L.u.R, W, H); gl.uniform1f(L.u.q, q * 1.15); gl.uniform1f(L.u.ep, 1); gl.uniform1f(L.u.p, pp); gl.uniform1f(L.u.al, a); gl.uniform3fv(L.u.co, o.trait); gl.depthMask(false); gl.bindVertexArray(G.tb.a); gl.drawArrays(gl.TRIANGLES, 0, G.tb.n); gl.depthMask(true); gl.useProgram(S.p); }
      gl.bindVertexArray(null);
    };
  }
  window.FYSU = window.FYSU || {};
  window.FYSU.objet = function (cv, op) { try { var o = new Objet(cv, op); return o && o.dessine ? o : null; } catch (e) { console.error(e); return null; } };
})();
