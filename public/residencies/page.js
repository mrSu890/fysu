/* Pages FYSU : onglets, photos qu'on glisse, bascule photo / plan, plans par niveau */
(function () {
  var D = document, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, $ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  D.documentElement.classList.add("js");

  // onglets : la partie où l'on se trouve
  var tabs = $(".tabs a"), box = D.querySelector(".tabs"), parts = tabs.map(function (a) { return D.querySelector(a.getAttribute("href")); }), cur = -1, here = "";
  function suivre() {
    var k = 0, y = innerHeight * .4; parts.forEach(function (p, i) { if (p && p.getBoundingClientRect().top < y) k = i; });
    $(".lieu[id]").forEach(function (l) { var r = l.getBoundingClientRect(); if (r.top < y && r.bottom > 0) here = l.id; });
    if (k === cur) return; cur = k; tabs.forEach(function (a, i) { a.setAttribute("aria-current", i === k); });
    if (box && tabs[k]) box.scrollTo({ left: tabs[k].offsetLeft - box.offsetLeft - box.clientWidth / 2 + tabs[k].offsetWidth / 2, behavior: reduce ? "auto" : "smooth" });
  }
  var att = 0; addEventListener("scroll", function () { if (!att) att = requestAnimationFrame(function () { att = 0; suivre(); }); }, { passive: true }); suivre();

  // en partant vers une visite 3D, on retient où revenir
  D.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href*="/batiment/"]'); if (!a) return; var l = a.closest(".lieu,.part"); try { sessionStorage.setItem("residence-retour", "#" + ((l && l.id) || here || "")); } catch (x) {} }, true);

  // ouverture : les photos se fondent l'une dans l'autre
  $(".hero").forEach(function (h) {
    var im = $("img", h), k = 0;
    if (h.classList.contains("tri") && innerWidth >= 900) { im.forEach(function (x) { if (x.dataset.src) { x.src = x.dataset.src; delete x.dataset.src; } }); return; }
    if (im.length < 2 || reduce) return;
    setInterval(function () {
      if (D.hidden || h.getBoundingClientRect().bottom < 0) return; var q = (k + 1) % im.length, x = im[q];
      if (x.dataset.src) { x.src = x.dataset.src; delete x.dataset.src; } if (!x.complete || !x.naturalWidth) return;
      im[k].classList.remove("a"); x.classList.add("a"); k = q;
    }, 4200);
  });

  $(".med").forEach(function (m) {
    var rail = m.querySelector(".rail"), it = [].slice.call(rail.children), cap = m.querySelector(".cap"), n = m.querySelector(".n"), vue = m.querySelector(".vue"), k = 0, seg = $(".seg button", m);
    function dire() { var pl = m.classList.contains("pl"); cap.textContent = pl ? "Plan" : it[k].alt; n.textContent = pl || it.length < 2 ? "" : (k + 1) + " / " + it.length; }
    function aller(q) { rail.scrollTo({ left: rail.clientWidth * ((q + it.length) % it.length), behavior: reduce ? "auto" : "smooth" }); }
    rail.addEventListener("scroll", function () { var q = Math.round(rail.scrollLeft / rail.clientWidth); if (q !== k && it[q]) { k = q; dire(); if (it[k + 1]) it[k + 1].loading = "eager"; } }, { passive: true });
    if (it.length > 1) ["g", "d"].forEach(function (c, q) {
      var b = D.createElement("button"); b.type = "button"; b.className = "ar " + c; b.setAttribute("aria-label", q ? "Photo suivante" : "Photo précédente"); b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="' + (q ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7") + '"/></svg>';
      b.addEventListener("click", function () { aller(k + (q ? 1 : -1)); }); vue.appendChild(b);
    });
    seg.forEach(function (b, q) { b.addEventListener("click", function () {
      m.classList.toggle("pl", !!q); seg.forEach(function (x, j) { x.setAttribute("aria-pressed", j === q); }); var p = m.querySelector(".plan"); if (p) { p.classList.toggle("va", !!q); p.dispatchEvent(new Event("rejouer")); } dire();
    }); });
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { if (it[1]) it[1].loading = "eager"; o.disconnect(); } }, { rootMargin: "20% 0px" }).observe(m);
    dire();
  });

  // plans par niveau
  $(".niv").forEach(function (v) { var b = $("button", v), e = $(".etage", v.parentNode); b.forEach(function (x, i) { x.addEventListener("click", function () { b.forEach(function (y, j) { y.setAttribute("aria-pressed", j === i); e[j].hidden = j !== i; }); e[i].querySelector("[data-plan]").dispatchEvent(new Event("rejouer")); }); }); });

  var ob = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vu"); ob.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
  $(".ap").forEach(function (x) { ob.observe(x); });
})();
