(function () {
  var track = document.getElementById("track");
  var slides = Array.prototype.slice.call(track.children);
  var count = document.getElementById("count");
  var prev = document.getElementById("prev"), next = document.getElementById("next");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var n = slides.length, i = 0, H = window.innerHeight;
  var pad = function (k) { return (k < 10 ? "0" : "") + k; };

  // sommaire : une entrée par diapositive nommée (data-nav), groupée par chapitre (data-ch)
  var som = null, panel = null, sbtn = document.getElementById("som");
  if (sbtn) {
    panel = document.createElement("div"); panel.className = "som-p"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Sommaire");
    panel.innerHTML = '<div class="hd mono"><span>Sommaire</span><button type="button">Fermer</button></div><div class="cols2"></div>';
    var box = panel.lastChild, grp = null, name = ""; som = [];
    slides.forEach(function (s, k) {
      var t = s.getAttribute("data-nav"); if (!t) return;
      if (s.getAttribute("data-ch") !== name) { name = s.getAttribute("data-ch"); grp = document.createElement("div"); var h = document.createElement("p"); h.className = "mono"; h.textContent = name; grp.appendChild(h); box.appendChild(grp); }
      var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.k = k; if (som.length) som[som.length - 1].next = k; som.push(b); grp.appendChild(b);
      b.addEventListener("click", function () { show(false); go(k, true); });
    });
    document.body.appendChild(panel);
    sbtn.addEventListener("click", function () { show(true); });
    panel.querySelector(".hd button").addEventListener("click", function () { show(false); });
    ["touchstart", "touchmove", "touchend", "wheel"].forEach(function (e) { panel.addEventListener(e, function (x) { x.stopPropagation(); }, { passive: true }); });
  }
  function show(v) { panel.classList.toggle("on", v); if (v) { panel.querySelector(".hd button").focus({ preventScroll: true }); } }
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
    count.textContent = pad(i + 1) + " / " + pad(n);
    prev.disabled = i === 0; next.disabled = i === n - 1;
    try { history.replaceState(null, "", i ? "#" + (slides[i].getAttribute("data-id") || i + 1) : location.pathname); } catch (e) {}
    if (som) som.forEach(function (b) { b.setAttribute("aria-current", !!(b.k <= i && (b.next === undefined || b.next > i))); });
  }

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
    if (reduce || !s.classList.contains("draw") || m < 2) return go(i + dir);
    var p = s.scrollTop / m, to = dir > 0 ? STOPS.find(function (x) { return x > p + .01; }) : STOPS.slice().reverse().find(function (x) { return x < p - .01; });
    if (to === undefined) return go(i + dir);
    var a = s.scrollTop, b = Math.round(to * m), t0 = performance.now(), d = 900 + 2600 * Math.abs(to - p), id = ++tw;
    (function f(t) {
      if (id !== tw) return;
      var x = Math.max(0, Math.min(1, (t - t0) / d)); s.scrollTop = a + (b - a) * (x * x * (3 - 2 * x));
      if (x < 1) requestAnimationFrame(f);
    })(t0);
  }

  // doigt : la page suit le doigt, puis passe à la suivante selon la distance ou l'élan
  var y0 = 0, dy = 0, dragging = false, last = [], native = null;
  window.addEventListener("touchstart", function (e) {
    tw++; dragging = true; native = null; y0 = e.touches[0].clientY; dy = 0; last = [[performance.now(), y0]];
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (!dragging) return;
    var y = e.touches[0].clientY;
    dy = y - y0;
    if (native === null && Math.abs(dy) > 4) native = canScroll(dy < 0 ? 1 : -1);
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

  // molette / pavé tactile : un geste = une diapositive (l'élan ne fait pas défiler plusieurs diapositives)
  var lockUntil = 0, lastWheel = 0;
  window.addEventListener("wheel", function (e) {
    var now = performance.now(); tw++;
    if (now < lockUntil && slides[i].classList.contains("draw")) { e.preventDefault(); lastWheel = now; return; }
    if (canScroll(e.deltaY > 0 ? 1 : -1)) { lastWheel = now; return; }
    e.preventDefault();
    var quiet = now - lastWheel > 160;
    lastWheel = now;
    if (!quiet || now < lockUntil) return;
    if (Math.abs(e.deltaY) < 4) return;
    lockUntil = now + 450;
    go(i + (e.deltaY > 0 ? 1 : -1));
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
