/* Pages FYSU plein écran. Une seule image 3D (WebGL) passe de scène en scène et fait les transitions entre les photos. */
(function () {
  "use strict";
  var D = document, W = innerWidth, H = innerHeight, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); }, cl = function (x, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)); }, mix = function (a, b, t) { return a + (b - a) * t; }, ss = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ---------- les transitions ---------- */
  var MODE = { fondu: 0, nuit: 1, fentes: 2, ombrelle: 3, onde: 4, brume: 5, gouttes: 6, soie: 7, portes: 8, verre: 9, vent: 10, approche: 11 };
  var VS = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
  var FS = "precision highp float;varying vec2 v;uniform sampler2D tA,tB;uniform vec4 cA,cB;uniform vec2 R,C;uniform float p,T;uniform int M;" +
    "vec3 A(vec2 u){return texture2D(tA,clamp(u,0.,1.)*cA.xy+cA.zw).rgb;}vec3 B(vec2 u){return texture2D(tB,clamp(u,0.,1.)*cB.xy+cB.zw).rgb;}" +
    "float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}" +
    "float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}" +
    "float fb(vec2 q){return n(q)*.5+n(q*2.03+3.1)*.27+n(q*4.1+7.7)*.15+n(q*8.3)*.08;}" +
    "float L(vec3 c){return dot(c,vec3(.3,.59,.11));}" +
    "vec3 bA(vec2 u,float r){vec3 s=vec3(0.);for(int i=0;i<14;i++){float k=float(i),a=k*2.4;s+=A(u+vec2(cos(a),sin(a)*R.x/R.y)*sqrt((k+.5)/14.)*r);}return s/14.;}" +
    "vec3 bB(vec2 u,float r){vec3 s=vec3(0.);for(int i=0;i<14;i++){float k=float(i),a=k*2.4;s+=B(u+vec2(cos(a),sin(a)*R.x/R.y)*sqrt((k+.5)/14.)*r);}return s/14.;}" +
    "vec2 z(vec2 u,float s){return (u-C)/s+C;}" +
    "void main(){float as=R.x/R.y,m=min(R.x,R.y);vec2 u=v,q=vec2((u.x-C.x)*as,u.y-C.y);vec3 c;" +
    // la nuit : les fenêtres et les lampes s'allument avant que le ciel tombe
    "if(M==1){vec3 a=A(u),b=B(u);float k=smoothstep(.10,.45,b.r-b.b*.55-.12*a.g);float d=mix(.40+.35*(1.-u.y)+.1*n(u*3.),.02+.33*h(floor(u*vec2(14.*as,14.)))*.9,k);float t=smoothstep(d,d+.26,p);c=mix(a,b,t);c*=1.-.18*sin(p*3.1416)*(1.-k);c+=b*k*t*(1.-t)*.9;}" +
    // le mur percé : on passe par les fentes
    "else if(M==2){float s=m/5.2;vec2 g=(u-C)*R/s*vec2(1.,.82);float r=floor(g.y);g.x+=.5*mod(r,2.);vec2 i=vec2(floor(g.x),r),f=fract(g)-.5;float ds=length((i+.5)*vec2(1.,1.2))*.045,e=clamp((p*1.5-ds-.12*h(i))/.62,0.,1.);e=e*e*(3.-2.*e);vec2 w=mix(vec2(.0,.0),vec2(.105,.27),smoothstep(0.,.28,e));w=mix(w,vec2(.52,.52),smoothstep(.34,1.,e));vec2 o=abs(f)-w;float x=max(o.x,o.y),px=1.4/s;float in_=1.-smoothstep(-px,px,x);vec3 a=A(z(u,1.+.10*p));vec3 b=B(z(u,mix(1.22,1.,p)));float sh=smoothstep(0.,.05,f.x+w.x)*.55+.45;sh=mix(sh,1.,smoothstep(.5,.95,e));a*=1.-.35*smoothstep(.06,.0,x)*step(0.,x)*(1.-e);c=mix(a,b*sh,in_);}" +
    // l'ombrelle et ses 24 nervures
    "else if(M==3){float an=atan(q.y,q.x)+p*.5,rr=length(q),N=24.,f=fract(an/6.28318*N),e=clamp(p*1.75-rr*.62,0.,1.);e=e*e*(3.-2.*e);float ed=(f-e)*rr*6.28318/N*R.y;float in_=1.-smoothstep(-.8,.8,ed);in_=e>=.999?1.:in_;vec3 a=A(z(u,1.+.06*p)),b=B(z(u,mix(1.25,1.,p)));a*=1.-.45*smoothstep(26.,0.,ed)*step(0.,ed)*step(.001,e);b*=1.-.4*(1.-e)*smoothstep(0.,1.,f/max(e,.01));c=mix(a,b,in_);float rib=smoothstep(1.6,.2,abs(ed))*step(.002,e)*(1.-step(.995,e));c=mix(c,vec3(.93,.85,.72),rib*.7);}" +
    // l'onde : un cercle part et change l'image derrière lui
    "else if(M==4){float d=length(q*vec2(1.,1.7)),R0=p*2.1,w=d-R0;float env=exp(-abs(w)*5.)*sin(min(p*3.1416,3.1416));float s=sin(w*46.)*env;vec2 dir=normalize(q+1e-4);vec2 o=dir*s*vec2(.035/as,.035);float t=smoothstep(.10,-.16,w);c=mix(A(u+o),B(u+o),t);c+=s*.10*vec3(.85,1.,1.);}" +
    // la brume
    "else if(M==5){float f=fb(vec2(u.x*as,u.y)*2.6+vec2(T*.05-p*.6,p*.25)),s=sin(p*3.1416),t=smoothstep(f-.22,f+.22,mix(-.1,1.1,p));vec3 a=bA(u,.085*smoothstep(0.,.6,p)),b=bB(u,.085*smoothstep(1.,.4,p));c=mix(a,b,t);vec3 mi=mix(bA(vec2(.5),.5),bB(vec2(.5),.5),p);mi=mix(vec3(L(mi)),mi,.6)*.75+.25;c=mix(c,mi,clamp(s*(.12+f*.95),0.,.74));}" +
    // la pluie : l'image suivante apparaît dans les gouttes
    "else if(M==6){float t=0.;vec2 o=vec2(0.);float hl=0.;for(int k=0;k<3;k++){float s=m/(k==0?3.2:(k==1?6.5:13.));vec2 g=u*R/s+float(k)*17.3,i=floor(g);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(x,y);float r1=h(j+float(k)),r2=h(j*1.7+3.);vec2 ce=j+.5+(vec2(r1,r2)-.5)*.7;ce.y+=.0;float st0=(k==0?.30:(k==1?.13:.0))+.42*h(j*2.3+9.);float e=clamp((p-st0)/.34,0.,1.);float ra=e*(.28+.25*r2);ra=mix(ra,1.35,smoothstep(.72,1.,p)*(k==0?1.:0.));vec2 d=(g-ce)*vec2(1.,.90);float l=length(d),an=atan(d.y,d.x);l*=1.+.10*sin(an*2.+r1*6.3)+.05*sin(an*3.+r2*6.3);float in_=smoothstep(ra,ra-1.6/s-.03,l)*step(.001,ra);if(in_>t){t=in_;float q0=l/max(ra,.001);float w=(1.-smoothstep(.46,.74,p));o=-d*s/R*(1.9*q0*q0*q0+.25)*w;hl=(smoothstep(.80,1.,q0)*(.30+.25*d.y/max(ra,.001)*-1.)-smoothstep(.16,.05,length(d/max(ra,.001)+vec2(.38,.46)))*.5)*w;}}}vec3 a=bA(u,.012*smoothstep(0.,.3,p));c=mix(a,B(u+o)*(1.-hl),t);}" +
    // le drap
    "else if(M==7){float s=sin(p*3.1416),w=u.x*2.2+u.y*1.3,f1=sin(w*4.2+p*5.+1.5*sin(u.y*3.+p*2.)),f2=sin(w*8.7-p*4.+u.x*3.);vec2 o=vec2(f1*.050+f2*.016,f2*.022)*s;float t=smoothstep(-.22,.22,p*2.1-.55-(u.x*.55+u.y*.45)+f1*.13);c=mix(A(u+o),B(u+o),t);float li=cos(w*4.2+p*5.+1.5*sin(u.y*3.+p*2.));c*=1.+li*.22*s;c=mix(c,vec3(.93,.80,.70),s*.20*(.6+.4*f1));}" +
    // les portes coulissantes
    "else if(M==8){float e=p*p*(3.-2.*p)*.5,d=abs(u.x-.5),sg=u.x<.5?1.:-1.;vec3 b=B((u-.5)/mix(1.18,1.,p)+.5);b*=.55+.45*smoothstep(0.,.8,p);if(d<e){float sh=smoothstep(0.,.05,e-d);c=b*mix(mix(.5,1.,p),1.,sh);}else{c=A(vec2(u.x+sg*e,u.y));float j=d-e;c=mix(vec3(.03),c,smoothstep(.0,.0+1.5/R.x,j-.004*step(.001,e)));c*=.75+.25*smoothstep(0.,.06,j+1.-min(1.,p*30.));}}" +
    // le panneau de verre céladon
    "else if(M==9){float w=.46,x=mix(-w-.02,1.02,p*p*(3.-2.*p)),l=u.x-x;if(l<0.)c=B(u);else if(l>w)c=A(u);else{float k=fract(l*R.x/m*22.)-.5;vec2 o=vec2(k*.03,0.);float t=smoothstep(.0,1.,1.-l/w);vec3 a=mix(bA(u+o,.05),bB(u+o,.05),step(.5,1.-l/w)*0.+t);c=mix(a,vec3(.66,.82,.74)*(.72+.45*L(a)),.62)*(1.+k*.10);float ed=min(l,w-l)*R.x;c=mix(vec3(.05,.06,.055),c,smoothstep(3.,5.,ed));float hd=step(abs(l-w+.05*m/R.x*2.),1.6/R.x)*step(abs(u.y-.5),.09);c=mix(c,vec3(.12),hd);}}" +
    // le paysage qui défile
    "else if(M==10){float s=sin(p*3.1416),r=.55*s*s;vec3 a=vec3(0.);float t=smoothstep(.28,.72,p+(.12*(n(vec2(u.y*14.,2.))-.5)));for(int i=0;i<18;i++){float k=(float(i)+h(u*R*.37))/18.-.5;float x=u.x+k*r;a+=mix(A(vec2(x+p*.25,u.y)),B(vec2(x-(1.-p)*.25,u.y)),t);}c=a/18.;}" +
    // on s'approche : le regard avance vers un point, la photo suivante s'ouvre depuis ce point
    "else if(M==11){float e=p*p*(3.-2.*p),s=sin(p*3.1416),t=smoothstep(.30,.78,p-.22*length(q)+.10);vec3 a=vec3(0.),b=vec3(0.);for(int i=0;i<12;i++){float k=(float(i)+h(u*R*.37))/12.;a+=A(z(u,1.+1.9*e+k*.34*s));b+=B(z(u,mix(.66,1.,e)+k*.16*s*(1.-p)));}c=mix(a,b,t)/12.;}" +
    "else c=mix(A(u),B(u),smoothstep(0.,1.,p));gl_FragColor=vec4(c,1.);}";
  var G = (function () {
    var cv = D.createElement("canvas"), gl, tex = {}, u = {}, ok = false, host = null, ordre = [];
    cv.id = "gl"; cv.setAttribute("aria-hidden", "true");
    function init() {
      gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) return false;
      var pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); });
      gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      ["tA", "tB", "cA", "cB", "R", "C", "p", "T", "M"].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); }); gl.uniform1i(u.tA, 0); gl.uniform1i(u.tB, 1); tex = {}; ordre = []; return true;
    }
    try { ok = init(); } catch (e) { console.error(e); ok = false; }
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ok = false; cv.style.visibility = "hidden"; });
    cv.addEventListener("webglcontextrestored", function () { try { ok = init(); } catch (e) {} });
    // les photos sont décodées en dehors du défilement, à la taille de l'écran
    function charge(src) {
      var t = tex[src]; if (t) return t; t = tex[src] = { ok: 0 };
      var max = Math.min(1800, Math.round(Math.max(W * 1.5, H * 1.5) * Math.min(1.6, devicePixelRatio || 1)));
      fetch(src).then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b).then(function (i) { if (i.width <= max * 1.25) return i; return createImageBitmap(i, { resizeWidth: max, resizeHeight: Math.round(i.height * max / i.width), resizeQuality: "high" }).catch(function () { return i; }); }); }).then(function (i) { t.im = i; t.r = i.width / i.height; t.ok = 1; }).catch(function () { delete tex[src]; });
      return t;
    }
    function pose(t) {
      t.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, t.im);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); }); if (t.im.close) t.im.close(); t.im = null; t.ok = 2;
    }
    function use(src) { // cinq images au plus dans la carte graphique
      var t = charge(src); if (!t.ok) return null; if (t.ok === 1) pose(t);
      ordre = ordre.filter(function (s) { return s !== src; }); ordre.push(src); while (ordre.length > 5) { var o = tex[ordre.shift()]; if (o) { gl.deleteTexture(o.t); } for (var k in tex) if (tex[k] === o) delete tex[k]; } return t;
    }
    var cad = function (t, f, w, h) { var s = w / h, x = 1, y = 1; if (t.r > s) x = s / t.r; else y = t.r / s; return [x, y, (1 - x) * f[0], (1 - y) * f[1]]; };
    return {
      get ok() { return ok; }, charge: function (s) { if (ok) charge(s); },
      dessine: function (st, a, b, fa, fb, mode, p, c, T) {
        if (!ok) return false; var x = use(a), y = use(b); if (!x || !y) return false;
        var w = st.clientWidth, h = st.clientHeight, q = Math.min(devicePixelRatio || 1, w < 700 ? 1.6 : 1.25), cw = Math.round(w * q), ch = Math.round(h * q);
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } gl.viewport(0, 0, cw, ch);
        if (host !== st) { st.insertBefore(cv, st.querySelector(".om")); host = st; }
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, y.t);
        gl.uniform4fv(u.cA, cad(x, fa, w, h)); gl.uniform4fv(u.cB, cad(y, fb, w, h)); gl.uniform2f(u.R, cw, ch); gl.uniform2f(u.C, c[0], c[1]); gl.uniform1f(u.p, p); gl.uniform1f(u.T, T); gl.uniform1i(u.M, MODE[mode] || 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.visibility = "visible"; return true;
      },
      cache: function (st) { if (host === st) cv.style.visibility = "hidden"; }
    };
  })();

  /* ---------- lettres et mots ---------- */
  $(".lt").forEach(function (h) { var t = h.textContent; h.setAttribute("aria-label", t); h.innerHTML = ""; t.split("").forEach(function (c, k) { var i = D.createElement("i"); i.textContent = c; i.setAttribute("aria-hidden", "true"); i.style.setProperty("--k", k); h.appendChild(i); }); });
  $(".tx").forEach(function (t) { [].forEach.call(t.children, function (e, k) { e.style.setProperty("--i", k); }); });
  var S = [];

  $(".film").forEach(function (el) {
    var F = JSON.parse(el.getAttribute("data-f")), st = el.querySelector(".st"), tx = $(".tx", el), t0 = 0, im = [];
    F.forEach(function (f, k) { f.a = t0; t0 += f.h; f.b = t0; if (k < F.length - 1) t0 += f.d; });
    el.style.height = (t0 * 82 + 100) + "lvh"; im[0] = st.querySelector("img.a");
    S.push({ el: el, st: st, pin: 1, pas: function (p, near, now) {
      if (near) F.slice(0, 2).forEach(function (f) { G.charge(f.s); });
      var t = p * t0, k = 0; while (k < F.length - 1 && t > F[k + 1].a) k++; // image k, ou passage de k à k+1
      var f = F[k], g = F[k + 1], q = g ? cl((t - f.b) / f.d) : 0, fo = function (f, t) { var x = cl((t - (f.a - (f.i ? .6 : 0))) / (f.b - f.a + (f.i ? .6 : 0) + (f.o ? .6 : 0) || 1)); return [mix(f.x[0], f.x[1], x), f.y]; };
      if (g) G.charge(g.s); if (F[k + 2]) G.charge(F[k + 2].s);
      var pin = p > 0 && p < 1, dessin = false, u = q >= 1 ? k + 1 : k;
      if (pin && q > 0 && q < 1) dessin = G.dessine(st, f.s, g.s, fo(f, t), fo(g, t), reduce ? "fondu" : f.m, q, f.c || [.5, .5], now / 1000);
      if (!dessin) G.cache(st); if (q >= .5) u = k + 1;
      st.classList.toggle("cl", !!F[u].cl); st.classList.toggle("cd", !!F[u].cd); F.forEach(function (f, j) { if (Math.abs(j - u) > 1 && !im[j]) return; if (!im[j]) { var i = im[j] = D.createElement("img"); i.alt = f.t || ""; i.decoding = "async"; i.src = f.s; st.insertBefore(i, st.firstChild); } im[j].className = j === u ? "a" : ""; });
      if (im[u]) { var o = fo(F[u], t); im[u].style.objectPosition = (o[0] * 100).toFixed(2) + "% " + (o[1] * 100).toFixed(2) + "%"; }
      el._nom = null; tx.forEach(function (x) { if (x.dataset.nom && t >= F[+x.dataset.a].a - .25) el._nom = x.dataset.nom; var a = +x.dataset.a, b = +x.dataset.b, A = F[a].a - (a ? .22 : 9), B = F[b].b + (b < F.length - 1 ? F[b].d * .3 : 9); if (x.dataset.de) A = F[a].a + (+x.dataset.de); if (x.dataset.ju) B = F[a].a + (+x.dataset.ju); x.classList.toggle("vu", t >= A && t < B); });
    } });
  });

  $(".phrase").forEach(function (el) {
    var P = $("p:not(.s)", el), sp = []; P.forEach(function (p) { p.innerHTML = p.textContent.split(" ").map(function (m) { return "<span>" + m + "</span>"; }).join(" "); sp = sp.concat($("span", p)); });
    S.push({ el: el, libre: function (r) { var x = cl((H * .86 - r.top - H * .2) / (r.height * .55 + H * .12)) * (sp.length + 5); sp.forEach(function (s, k) { s.style.setProperty("--o", cl((x - k) / 5).toFixed(3)); }); } });
  });

  $(".lg").forEach(function (el) {
    var ra = el.querySelector(".ra"), fi = $("figure", ra), nb = el.querySelector(".ti span"), max = 0;
    function me() { max = Math.max(0, ra.scrollWidth - el.clientWidth); el.style.height = "calc(" + Math.round(max * (W < 900 ? 1.05 : .9)) + "px + 100lvh)"; } me(); addEventListener("resize", me); addEventListener("load", me);
    S.push({ el: el, st: el.querySelector(".st"), pin: 1, pas: function (p) {
      ra.style.transform = "translate3d(" + (-p * max).toFixed(1) + "px,0,0)";
      fi.forEach(function (f) { var r = f.getBoundingClientRect(); f.style.setProperty("--x", cl((r.left + r.width) / (W + r.width)).toFixed(4)); });
      if (nb) nb.textContent = Math.min(fi.length, Math.round(p * (fi.length - 1)) + 1) + " / " + fi.length;
    } });
    el.addEventListener("focusin", function (e) { var f = e.target.closest("figure"); if (f && max) scrollTo(0, el.offsetTop + cl(f.offsetLeft / max) * (el.offsetHeight - H)); });
  });

  $(".sv").forEach(function (el) {
    var im = $(".im img", el), pa = $(".pa", el), cur = 0; if (im[0]) im[0].className = "a";
    S.push({ el: el, libre: function () {
      var k = 0, y = W < 900 ? H * .82 : H * .55; pa.forEach(function (p, i) { if (p.getBoundingClientRect().top < y) k = i; }); if (im[k + 1]) im[k + 1].loading = "eager";
      pa.forEach(function (p, i) { p.classList.toggle("a", i === k); }); if (k === cur) return; im.forEach(function (x, i) { x.className = i === k ? "a" : i === cur ? "p" : ""; }); cur = k;
    } });
  });

  // on avance vers une ouverture dans la photo (4 points, en fraction de l'image) jusqu'à être de l'autre côté
  $(".po").forEach(function (el) {
    var st = el.querySelector(".st"), a = el.querySelector(".im"), b = el.querySelector(".b"), Q = JSON.parse(el.getAttribute("data-q")), R = +el.getAttribute("data-r"), tx = $(".tx", el);
    S.push({ el: el, st: st, pin: 1, pas: function (p) {
      var w = st.clientWidth, h = st.clientHeight, cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4, s = Math.max(w, h * R), iw = s, ih = s / R;
      var ox = cl((cx * iw - w / 2) / Math.max(1, iw - w)) * (iw - w), oy = .5 * (ih - h); a.style.objectPosition = (iw > w + 1 ? ox / (iw - w) * 100 : 50) + "% 50%";
      var pt = Q.map(function (q) { return [q[0] * iw - ox, q[1] * ih - oy]; }), X = cx * iw - ox, Y = cy * ih - oy;
      var qw = Math.min(pt[1][0] - pt[0][0], pt[2][0] - pt[3][0]), qh = Math.min(pt[3][1] - pt[0][1], pt[2][1] - pt[1][1]), Z = Math.max(w / qw, h / qh) * 1.25;
      var e = cl((p - .16) / .62), z = Math.pow(Z, e * e * (1.6 - .6 * e)), k = cl(1 - (Z / z - 1) / (Z - 1)), tX = mix(X, w / 2, ss(0, .5, k)), tY = mix(Y, h / 2, ss(0, .5, k));
      a.style.transform = "translate(" + (tX - X * z).toFixed(2) + "px," + (tY - Y * z).toFixed(2) + "px) scale(" + z.toFixed(4) + ")";
      b.style.clipPath = e >= 1 ? "none" : "polygon(" + pt.map(function (q) { return (tX + (q[0] - X) * z).toFixed(1) + "px " + (tY + (q[1] - Y) * z).toFixed(1) + "px"; }).join(",") + ")";
      b.style.opacity = ss(.02, .22, e).toFixed(3); b.style.transform = "scale(" + mix(1.3, 1, ss(.2, 1, e)).toFixed(4) + ")";
      var fx = (el.getAttribute("data-bx") || ".5,.5").split(","); b.style.objectPosition = (mix(+fx[0], +fx[1], cl((p - .7) / .3)) * 100).toFixed(1) + "% 50%";
      tx.forEach(function (x, i) { x.classList.toggle("vu", i ? p > .8 : p < .3); });
    } });
  });

  // un objet se construit : le trait, le verre, le liquide, le bouchon, le nom (objets.js)
  $(".obj").forEach(function (el) {
    var st = el.querySelector(".st"), cv = el.querySelector("canvas"), tx = $(".tx", el), o = null, essai = 0, cle = "", rgb = function (s) { return (s.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(function (x) { return /^color/.test(s) ? +x : x / 255; }); };
    S.push({ el: el, st: st, pin: 1, stable: 0, vif: 1, pas: function (p, near) {
      if (near && !essai) { essai = 1; o = window.FYSU && FYSU.objet && FYSU.objet(cv, { objet: el.dataset.objet, nom: el.dataset.n, pret: function () { cle = ""; } }); }
      if (reduce) p = 1; tx.forEach(function (x) { x.classList.toggle("vu", p >= +x.dataset.a && p < +x.dataset.b); }); if (!o) return;
      var w = st.clientWidth, h = st.clientHeight, cs = getComputedStyle(st), k = p.toFixed(5) + cs.backgroundColor + w + h; if (k === cle) return; cle = k;
      o.taille(w, h, Math.min(devicePixelRatio || 1, w < 700 ? 2 : 1.75)); var f = rgb(cs.backgroundColor), a = w / h;
      o.dessine(p, { fond: f, trait: rgb(cs.color), sombre: cl((.62 - f[1]) / .35), x: a < .95 ? 0 : .3, y: a < .95 ? .27 : .02, z: a < .95 ? Math.min(.66, a * 1.26) : .86 });
    } });
  });

  $(".mo").forEach(function (el) {
    var g = el.querySelector(".g"), tx = $(".tx", el);
    S.push({ el: el, st: el.querySelector(".st"), pin: 1, pas: function (p) { var e = ss(0, .72, p), z = mix(3.02, W < 700 ? 1.24 : 1.06, e); g.style.transform = "translate(-50%,-50%) scale(" + z.toFixed(4) + ")"; el.style.setProperty("--q", ss(.35, .8, p).toFixed(3)); tx.forEach(function (x) { x.classList.toggle("vu", p > .5); }); } });
  });

  $(".pls").forEach(function (el) { var li = $("li", el), gr = el.querySelector(".gr"), N = gr && +gr.getAttribute("data-n"), un = gr && gr.getAttribute("data-u"); S.push({ el: el, st: el.querySelector(".st"), pin: 1, pas: function (p) { li.forEach(function (l, i) { l.classList.toggle("vu", p > .46 + i * .06); }); if (gr) gr.textContent = Math.round(N * (reduce ? 1 : ss(0, .5, p))).toLocaleString("fr-FR") + un; } }); });

  $(".niv").forEach(function (v) { var b = $("button", v), e = $(".etage", v.parentNode); b.forEach(function (x, i) { x.addEventListener("click", function () { b.forEach(function (y, j) { y.setAttribute("aria-pressed", j === i); e[j].hidden = j !== i; }); e[i].querySelector("[data-plan]").dispatchEvent(new Event("rejouer")); }); }); });

  /* ---------- la boucle : tout suit le défilement, avec un peu d'inertie ---------- */
  var last = 0, fonds = $("[data-fond]");
  S.forEach(function (s) { s.p = -1; });
  function tour(now) {
    requestAnimationFrame(tour); var dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    S.forEach(function (s) {
      var r = s.el.getBoundingClientRect(), vu = r.bottom > -H * .5 && r.top < H * 1.6;
      if (!vu) { if (s.vu && s.pas) { s.p = r.top > 0 ? 0 : 1; s.pas(s.p, false, now); } s.vu = false; return; }
      if (s.libre) { if (r.top !== s.y || !s.vu) { s.y = r.top; s.libre(r); } s.vu = true; return; }
      var m = r.height - s.st.clientHeight, g = cl(-r.top / Math.max(1, m)), ref = s.p < 0 || !s.vu, was = s.p;
      if (ref || reduce || g <= 0 || g >= 1) s.p = g; else { var d = g - s.p; s.p = Math.abs(d * m) < .4 ? g : s.p + d * (1 - Math.exp(-dt * 10)); }
      if (s.p !== was || ref || s.wh !== W + H * 9 || s.vif || (s.el.classList.contains("film") && s.p > 0 && s.p < 1 && !s.stable)) { s.wh = W + H * 9; s.pas(s.p, true, now); }
      s.vu = true;
    });
    var f = null; fonds.forEach(function (e) { if (e.getBoundingClientRect().top < H * .55) f = e; }); if (f) D.body.classList.toggle("n", f.getAttribute("data-fond") === "n");
  }
  addEventListener("resize", function () { W = innerWidth; H = innerHeight; });
  requestAnimationFrame(tour);

  /* ---------- menu ---------- */
  var pil = D.querySelector(".pil"), menu = D.querySelector(".menu"), ch = $("[data-nom]");
  if (pil && menu) {
    var nav = menu.querySelector("nav"), ici = pil.querySelector("span"), titre = ici.textContent, but = 0;
    ch.forEach(function (c, k) { var a = D.createElement("a"), b = D.createElement("b"), s = D.createElement("span"); a.href = "#" + c.id; a.style.setProperty("--i", k); b.textContent = c.getAttribute("data-nom"); s.textContent = c.getAttribute("data-m") || ""; a.appendChild(b); a.appendChild(s); nav.appendChild(a); });
    var montre = function (v) { menu.classList.toggle("on", v); menu.inert = !v; pil.setAttribute("aria-expanded", v); D.documentElement.style.overflow = v ? "hidden" : ""; }; menu.inert = true;
    pil.addEventListener("click", function () { montre(!menu.classList.contains("on")); });
    nav.addEventListener("click", function (e) { var a = e.target.closest("a"); if (!a) return; e.preventDefault(); montre(false); aller(a.getAttribute("href").slice(1)); });
    addEventListener("keydown", function (e) { if (e.key === "Escape") montre(false); });
    setInterval(function () { var n = null; ch.forEach(function (c) { if (!c.classList.contains("tx") && c.getBoundingClientRect().top < H * .5) n = c; }); var hf = D.getElementById("haut"), l = n ? n._nom || n.getAttribute("data-nom") : hf && hf._nom; ici.textContent = l && scrollY > H * .3 ? l : titre; }, 250);
  }
  // un lieu peut être une image au milieu d'une scène : on va jusqu'à elle
  function aller(id) {
    var e = D.getElementById(id); if (!e) return; var y = e.getBoundingClientRect().top + scrollY, f = e.closest(".film,.lg");
    if (f && e !== f) { var s = f.getBoundingClientRect().top + scrollY, m = f.offsetHeight - H; if (f.classList.contains("lg")) { var ra = f.querySelector(".ra"), mx = ra.scrollWidth - f.clientWidth; y = s + cl((e.offsetLeft - 20) / mx) * m; } else { var F = JSON.parse(f.getAttribute("data-f")), t = 0, T = 0, k = +e.dataset.a; F.forEach(function (x, i) { if (i < k) t += x.h + x.d; T += x.h + (i < F.length - 1 ? x.d : 0); }); y = s + (t + .12) / T * m; } }
    if (e.classList.contains("pa") && W < 900) y -= H * .5;
    scrollTo({ top: y + 2, behavior: "instant" }); S.forEach(function (s) { s.p = -1; }); history.replaceState(null, "", "#" + id);
  }
  $('a[href^="#"]').forEach(function (a) { if (!a.closest(".menu")) a.addEventListener("click", function (e) { e.preventDefault(); aller(a.getAttribute("href").slice(1)); }); });
  if (location.hash.length > 1) { var va = function () { aller(decodeURIComponent(location.hash.slice(1))); }; addEventListener("load", function () { setTimeout(va, 60); }); }
  addEventListener("hashchange", function () { aller(decodeURIComponent(location.hash.slice(1))); });
  // en partant vers une visite 3D, on retient où revenir
  D.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href*="/batiment/"]'); if (!a) return; var l = a.closest("[id]"); try { sessionStorage.setItem("residence-retour", l ? "#" + l.id : ""); } catch (x) {} }, true);
  // le choix : le soir tombe d'un côté, puis de l'autre
  var chx = $(".chx a"); if (chx.length && !reduce) { var n = 0; setInterval(function () { if (!D.hidden) chx[n++ % chx.length].classList.toggle("s"); }, 3200); }
  window.__f = { S: S, G: G, aller: aller };
})();
