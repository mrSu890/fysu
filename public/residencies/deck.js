(function () {
  var track = document.getElementById("track");
  var slides = Array.prototype.slice.call(track.children);
  var count = document.getElementById("count");
  var prev = document.getElementById("prev"), next = document.getElementById("next");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var n = slides.length, i = 0, H = window.innerHeight;
  var pad = function (k) { return (k < 10 ? "0" : "") + k; };

  // menu : les autres lieux en bandes d'images, puis les chapitres (data-ch, data-n, data-ph, data-line sur la première diapositive) et leurs pièces (data-nav)
  var som = null, panel = null, sbtn = document.getElementById("som");
  if (sbtn) {
    panel = document.createElement("div"); panel.className = "menu"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Menu"); panel.inert = true;
    panel.innerHTML = '<div class="in"></div>';
    var box = panel.firstChild, lieux = document.getElementById("lieux"), rooms = null, name = "", el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
    som = [];
    if (lieux) box.appendChild(lieux.content.cloneNode(true));
    var add = function (b, k) { b.type = "button"; b.k = k; if (som.length) som[som.length - 1].next = k; som.push(b); b.addEventListener("click", function () { show(false); go(k, true); }); };
    slides.forEach(function (s, k) {
      var c = s.getAttribute("data-ch"), t = s.getAttribute("data-nav");
      if (c && c !== name) {
        name = c; var g = el("div", "ch"), b = el("button", "chb"), im = s.getAttribute("data-ph");
        b.appendChild(el("span", "nb", s.getAttribute("data-n"))); var tx = el("span", "tx"); tx.appendChild(el("span", "nm", c)); if (s.getAttribute("data-line")) tx.appendChild(el("span", "ln", s.getAttribute("data-line"))); b.appendChild(tx);
        if (im) { var m = el("img"); m.alt = ""; m.setAttribute("data-src", im); b.appendChild(m); }
        add(b, k); g.appendChild(b); rooms = el("div", "rooms"); g.appendChild(rooms); box.appendChild(g);
        if (!t) return;
      }
      if (!t || !rooms) return;
      var r = el("button", "", t); add(r, k); rooms.appendChild(r);
    });
    Array.prototype.forEach.call(box.children, function (e, k) { e.style.setProperty("--d", Math.min(k, 9) * 45 + "ms"); });
    document.body.appendChild(panel);
    sbtn.addEventListener("click", function () { show(!panel.classList.contains("on")); });
    ["touchstart", "touchmove", "touchend", "wheel"].forEach(function (e) { panel.addEventListener(e, function (x) { x.stopPropagation(); }, { passive: true }); });
    panel.addEventListener("click", function (e) { if (!e.target.closest("a,button")) show(false); });
  }
  function show(v) {
    if (v) { panel.querySelectorAll("img[data-src]").forEach(function (m) { m.src = m.getAttribute("data-src"); m.removeAttribute("data-src"); }); var c = panel.querySelector(".ch [aria-current=true]"); panel.firstChild.scrollTop = 0; c = c && c.closest(".ch"); if (c && c.offsetTop > H * .55) panel.firstChild.scrollTop = c.offsetTop - H * .3; }
    panel.classList.toggle("on", v); panel.inert = !v; document.body.classList.toggle("menu-on", v); sbtn.setAttribute("aria-expanded", v);
  }

  // en partant vers la visite 3D, on retient où revenir
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href*="/batiment/"]'); if (a) try { sessionStorage.setItem("residence-retour", location.hash || ""); } catch (x) {} }, true);

  slides.forEach(function (s, k) { s.style.top = (k * 100) + "%"; });

  function place(offset, animate) {
    track.style.transition = animate ? "transform " + (reduce ? ".25s linear" : ".8s var(--ease)") : "none";
    track.style.transform = "translate3d(0," + (-i * H + (offset || 0)) + "px,0)";
  }
  function go(k, far) {
    var from = i; tw++;
    i = Math.max(0, Math.min(n - 1, k));
    if (i !== from) slides[i].scrollTop = i > from || far ? 0 : slides[i].scrollHeight;
    if (far && Math.abs(i - from) > 1) { // saut depuis le sommaire : on ne fait pas défiler toute la présentation
      place(0, false);
      if (track.animate && !reduce) track.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out" });
    } else place(0, true);
    slides.forEach(function (s, j) { s.classList.toggle("on", j === i); });
    pret(i); document.body.classList.toggle("nu", slides[i].classList.contains("cover")); document.body.classList.toggle("blanc", slides[i].classList.contains("blanc"));
    count.textContent = pad(i + 1) + " / " + pad(n);
    prev.disabled = i === 0; next.disabled = i === n - 1;
    try { history.replaceState(null, "", i ? "#" + (slides[i].getAttribute("data-id") || i + 1) : location.pathname); } catch (e) {}
    if (som) som.forEach(function (b) { b.setAttribute("aria-current", !!(b.k <= i && (b.next === undefined || b.next > i))); });
  }

  // couverture : les photos se succèdent sous le nom, qui ne bouge pas
  slides.forEach(function (s) {
    var im = s.querySelectorAll(".show img"), k = 0; if (im.length < 2) return;
    im[0].classList.add("a");
    setInterval(function () {
      if (!s.classList.contains("on") || document.hidden || document.body.classList.contains("menu-on")) return;
      var q = (k + 1) % im.length, x = im[q]; if (x.dataset.src) { x.src = x.dataset.src; delete x.dataset.src; }
      if (!x.complete || !x.naturalWidth) return;
      im[k].classList.remove("a"); x.classList.add("a"); k = q; x = im[(k + 1) % im.length]; if (x.dataset.src) { x.src = x.dataset.src; delete x.dataset.src; }
    }, 2600);
  });

  // carrousels de photos : on glisse, la suivante dépasse, le point actif s'étire et se remplit pendant l'attente
  slides.forEach(function (s) {
    Array.prototype.forEach.call(s.querySelectorAll(".car"), function (c) {
      var rail = c.querySelector(".rail"), it = Array.prototype.slice.call(rail.children), cur = 0, ctl = document.createElement("div"), dots = [];
      ctl.className = "ctl"; ctl.innerHTML = '<span class="dots"></span><span class="cap mono" aria-live="polite"></span>'; c.appendChild(ctl);
      var cap = ctl.lastChild, box = ctl.firstChild, txt = function () { return it[cur].getAttribute("data-c") || ""; };
      cap.textContent = txt();
      if (it.length < 2) { c.classList.add("un"); return; }
      function to(k) { rail.scrollTo({ left: k >= it.length - 1 ? rail.scrollWidth : it[k].offsetLeft - it[0].offsetLeft, behavior: reduce ? "auto" : "smooth" }); }
      function stop() { c.classList.add("stop"); }
      it.forEach(function (_, k) {
        var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Photo " + (k + 1)); b.innerHTML = "<i></i>"; box.appendChild(b); dots.push(b);
        b.addEventListener("click", function () { stop(); to(k); });
        b.firstChild.addEventListener("animationend", function () { if (k === cur && !document.body.classList.contains("menu-on")) to((cur + 1) % it.length); });
      });
      ["‹", "›"].forEach(function (g, q) { var b = document.createElement("button"); b.type = "button"; b.className = "ar " + (q ? "nx" : "pv"); b.setAttribute("aria-label", q ? "Photo suivante" : "Photo précédente"); b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4"><path d="' + (q ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7") + '"/></svg>'; c.appendChild(b); b.addEventListener("click", function () { stop(); to((cur + (q ? 1 : -1) + it.length) % it.length); }); });
      function mark() { dots.forEach(function (b, k) { b.setAttribute("aria-current", k === cur); }); }
      mark();
      rail.addEventListener("scroll", function () {
        var x = rail.scrollLeft, max = rail.scrollWidth - rail.clientWidth, w = it[1].offsetLeft - it[0].offsetLeft, k = x >= max - 3 ? it.length - 1 : Math.min(it.length - 1, Math.round(x / w));
        if (k === cur) return; cur = k; mark(); cap.textContent = txt();
      }, { passive: true });
      rail.addEventListener("pointerdown", stop); rail.addEventListener("touchstart", stop, { passive: true });
      rail.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }, { passive: true });
    });
    // image épinglée : l'avancée du défilement pilote le flou, l'ombre et le texte
    if (s.classList.contains("veil")) {
      var f = function () { var m = s.scrollHeight - s.clientHeight; s.style.setProperty("--p", m > 1 ? Math.max(0, Math.min(1, s.scrollTop / m)).toFixed(4) : 1); };
      s.addEventListener("scroll", f, { passive: true }); f();
    }
  });
  // les photos d'une diapositive et de la suivante sont prêtes avant qu'on y arrive
  function pret(k) { [k, k + 1].forEach(function (q) { if (slides[q]) slides[q].querySelectorAll("img[loading=lazy]").forEach(function (m) { m.loading = "eager"; }); }); }

  // une diapositive plus haute que l'écran défile d'abord en elle-même ; on change de diapositive arrivé au bord
  function canScroll(dir) {
    var s = slides[i];
    if (s.scrollHeight <= s.clientHeight + 1) return false;
    return dir > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 1 : s.scrollTop > 0;
  }

  // clavier et flèches : dans un plan animé, on avance d'une étape avant de changer de diapositive
  var STOPS = [0, .47, .78, 1], tw = 0;
  function step(dir) {
    var s = slides[i], m = s.scrollHeight - s.clientHeight;
    if (reduce || !/(^| )(draw|veil)( |$)/.test(s.className) || m < 2) return go(i + dir);
    var p = s.scrollTop / m, ST = s.classList.contains("draw") ? STOPS : [0, 1], to = dir > 0 ? ST.find(function (x) { return x > p + .01; }) : ST.slice().reverse().find(function (x) { return x < p - .01; });
    if (to === undefined) return go(i + dir);
    var a = s.scrollTop, b = Math.round(to * m), t0 = performance.now(), d = 900 + (s.classList.contains("draw") ? 2600 : 700) * Math.abs(to - p), id = ++tw;
    (function f(t) {
      if (id !== tw) return;
      var x = Math.max(0, Math.min(1, (t - t0) / d)); s.scrollTop = a + (b - a) * (x * x * (3 - 2 * x));
      if (x < 1) requestAnimationFrame(f);
    })(t0);
  }

  // doigt : la page suit le doigt, puis passe à la suivante selon la distance ou l'élan
  var x0 = 0, y0 = 0, dy = 0, dragging = false, last = [], native = null;
  window.addEventListener("touchstart", function (e) {
    tw++; dragging = true; native = null; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dy = 0; last = [[performance.now(), y0]];
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (!dragging) return;
    var y = e.touches[0].clientY;
    dy = y - y0;
    if (native === null && Math.max(Math.abs(dy), Math.abs(e.touches[0].clientX - x0)) > 5) native = Math.abs(e.touches[0].clientX - x0) > Math.abs(dy) ? true : canScroll(dy < 0 ? 1 : -1);
    if (native !== false) return;
    last.push([performance.now(), y]); if (last.length > 6) last.shift();
    var edge = (i === 0 && dy > 0) || (i === n - 1 && dy < 0);
    place(edge ? dy * 0.3 : dy, false);
  }, { passive: true });
  window.addEventListener("touchend", function () {
    if (!dragging) return;
    dragging = false;
    if (native !== false) return;
    var a = last[0], b = last[last.length - 1];
    var v = b && a && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    if (dy < -H * 0.15 || v < -0.35) go(i + 1);
    else if (dy > H * 0.15 || v > 0.35) go(i - 1);
    else go(i);
  });

  window.addEventListener("touchcancel", function () { if (dragging && native === false) go(i); dragging = false; });

  // molette / pavé tactile : un geste = une diapositive. Les petits mouvements s'additionnent (un pavé tactile commence tout doucement),
  // l'élan qui suit ne compte pas, et une molette qu'on continue de tourner avance diapositive par diapositive
  var lockUntil = 0, lastWheel = 0, acc = 0, neuf = true, avant = 0;
  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? H : 1), a = Math.abs(d), gap = now - lastWheel; tw++; lastWheel = now;
    if (now >= lockUntil && canScroll(d > 0 ? 1 : -1)) { neuf = false; acc = 0; avant = a; return; }
    e.preventDefault();
    if (gap > 130 || (a >= 50 && a === avant) || a > avant * 1.7 + 8) { if (!neuf) acc = 0; neuf = true; }
    avant = a;
    if (now < lockUntil) { neuf = false; return; }
    if (!neuf) return;
    if (acc * d < 0) acc = 0;
    acc += d; if (Math.abs(acc) < 24) return;
    lockUntil = now + 620; neuf = false; acc = 0;
    go(i + (d > 0 ? 1 : -1));
  }, { passive: false });

  document.addEventListener("keydown", function (e) {
    if (panel && panel.classList.contains("on")) { if (e.key === "Escape") show(false); return; }
    if (e.target.closest && e.target.closest("a,button") && (e.key === "Enter" || e.key === " ")) return;
    if (["ArrowDown", "ArrowRight", "PageDown", " ", "Enter"].indexOf(e.key) >= 0) { e.preventDefault(); step(1); }
    if (["ArrowUp", "ArrowLeft", "PageUp"].indexOf(e.key) >= 0) { e.preventDefault(); step(-1); }
    if (e.key === "Home") go(0);
    if (e.key === "End") go(n - 1);
  });
  prev.addEventListener("click", function () { step(-1); });
  next.addEventListener("click", function () { step(1); });
  window.addEventListener("resize", function () { H = window.innerHeight; place(0, false); });

  function lire() { var h = decodeURIComponent((location.hash || "").slice(1)), k = slides.findIndex(function (s) { return h && s.getAttribute("data-id") === h; }), q = parseInt(h, 10); return k >= 0 ? k : q > 0 ? Math.min(n, q) - 1 : 0; }
  window.addEventListener("hashchange", function () { go(lire(), true); });
  i = lire();
  place(0, false);
  requestAnimationFrame(function () { requestAnimationFrame(function () { go(i); }); });
})();
