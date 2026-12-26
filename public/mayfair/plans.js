/* Plans dessinés au défilement : dalle → murs → mobilier → volumes → lumières.
   Les cotes viennent des modèles 3D des visites (mètres : x largeur, y profondeur, z hauteur). */
(function () {
  "use strict";

  /* ---------- données ---------- */
  // w : murs [x0,y0,x1,y1]   f : mobilier [x0,y0,x1,y1,z0,z1]   c : cylindres [x,y,r,z0,z1,r haut]
  // o : au sol (tapis, vitrages)   g : surfaces lumineuses [x0,y0,x1,y1,z0,z1,teinte,nx,ny]
  // v : vitrages [x0,y0,x1,y1,hauteur]   pit / pool : creux et bassins [x0,y0,x1,y1,profondeur]   cc : cercles [x,y,r,z]
  // dernier nombre de g : 1 halo seul, 3 lames, 4 fentes de terre cuite, 5 eau, 6 éclaire des deux côtés
  // inner : faces intérieures des murs d'enceinte [x0,y0,x1,y1,nx,ny]
  var V1 = [2.55, 1.15, 3.25, 2.65], V2 = [2.55, 4.15, 3.25, 5.75];
  var vit = function (v) { return [[v[0] + .17, v[1] + .42, v[2] - .17, v[3] - .42, 0, .7], [v[0], v[1], v[2], v[3], .7, .86], [v[0], v[1], v[2], v[3], .86, 1.06]]; };
  var steps = []; for (var q = 0; q < 13; q++) steps.push([7.79, 3.2 + q * .264, 8.96, 3.2 + (q + 1) * .264, 0, (q + 1) * .1895]);
  var chair = function (x, y) { return [[x, y, x + .8, y + .84, .28, .46], [x + .62, y, x + .8, y + .84, .46, .86]]; };
  var sofa = function (x, y) { return [[x, y, x + .76, y + 2.14, .12, .46], [x, y, x + .2, y + 2.14, .46, .78]]; };
  var tea = function (x, y) { return [[x, y, x + 1.6, y + .8, .69, .74], [x + .1, y + .07, x + .15, y + .12, 0, .69], [x + .1, y + .68, x + .15, y + .73, 0, .69], [x + 1.45, y + .07, x + 1.5, y + .12, 0, .69], [x + 1.45, y + .68, x + 1.5, y + .73, 0, .69],
    [x + .22, y - .48, x + .58, y - .12, .4, .46], [x + 1.02, y - .48, x + 1.38, y - .12, .4, .46], [x + .22, y + .92, x + .58, y + 1.28, .4, .46], [x + 1.02, y + .92, x + 1.38, y + 1.28, .4, .46]]; };
  var CEL = [.60, .88, .77], AMB = [1, .66, .32], WARM = [1, .84, .62], DAY = [.86, .93, 1];
  var H = 2.5;

  var A0 = {
    slab: [[0, 0, 9, 14], [.49, 13.9, 3.96, 14.3]], z: 0, box: [0, 0, 9, 14],
    inner: [[0, 14, 0, 0, 1, 0], [9, 0, 9, 14, -1, 0], [.49, 14, 0, 14, 0, -1], [9, 14, 3.96, 14, 0, -1], [3.96, 14.3, .49, 14.3, 0, -1]],
    w: [[3.86, 2.86, 4.04, 3.04], [7.56, 3.2, 7.75, 9.6], [7.1, 3.13, 7.75, 3.2], [1.75, 7.75, 1.85, 9.6], [0, 9.6, 1.95, 9.75], [4.05, 9.6, 7.75, 9.75], [8.65, 9.6, 9, 9.75], [4.37, 11.52, 4.48, 14], [1.6, 10.8, 1.7, 11.41], [0, 11.33, 1.7, 11.41], [7.62, 6.61, 9, 6.77]],
    f: [[5, 3.7, 5.8, 8.1, 0, .96], [5.18, 7.3, 5.62, 7.94, .8, .965], [7.2, 3.2, 7.56, 9.6, 0, .95], [2.55, 7.05, 3.35, 8.45, 0, .3], [2.25, 6.75, 3.65, 8.75, .3, .36], [0, 7.87, .5, 9.49, 0, .44], [.52, 9.24, 1.75, 9.59, .84, .92],
      [1.65, 11.95, 2.35, 12.45, 0, .3], [1.4, 11.7, 2.6, 12.7, .3, .36], [3.2, 12.3, 3.7, 12.8, 0, .78], [.5, 12.05, .95, 12.5, 0, 1], [8.36, 10.55, 9, 13.05, 0, .93], [8.76, 10.7, 9, 12.9, 1.5, 1.53], [8.76, 10.7, 9, 12.9, 1.92, 1.95],
      [.11, 10.91, 1.01, 11.33, .44, .49], [8.56, 8.13, 8.95, 9.18, .66, .86], [8.1, 6.78, 8.47, 7.31, .1, .42], [5.27, .29, 5.53, .55, 0, .52]].concat(vit(V1), vit(V2), steps, tea(5.6, 11.6)),
    c: [[6.42, 8.98, .2, 0, .36], [6.4, 12, .34, 1.72, 2.08]].concat([.65, 1.5, 2.35, 3.4, 4.25, 5.1, 5.95].map(function (y) { return [.4, y, .02, 0, 2.5]; })),
    o: [[3.76, .11, 5.04, 1.35], [0, .03, 9, .08], [4.53, 13.9, 8.9, 13.96]],
    g: [[7.18, 9.6, 7.18, 3.2, .95, 2.4, CEL, -1, 0], [7.19, 9.6, 7.19, 3.2, .08, .9, CEL, -1, 0], [6.42, 9.58, 4.5, 9.58, .06, 2.5, AMB, 0, -1], [4.35, 13.94, 4.35, 11.6, .06, 2.5, AMB, -1, 0], [3.9, 14.28, .55, 14.28, .9, 2.15, WARM, 0, -1], [1.72, 9.57, .03, 9.57, .95, 2.5, CEL, 0, -1], [8.88, 13.86, 4.55, 13.86, .05, 2.5, DAY, 0, -1, 3]]
  };
  var A1 = {
    slab: [[0, 0, 7.75, 14], [7.7, 0, 9, 3.24], [7.7, 7.95, 9, 14], [5.75, -.1, 7.95, .05]], z: 3.6, box: [0, -.1, 9, 14],
    inner: [[0, 14, 0, 0, 1, 0], [9, 0, 9, 14, -1, 0], [9, 14, 0, 14, 0, -1]],
    w: [[0, 6, 6.16, 6.11], [7.34, 6, 7.75, 6.11], [7.62, 3.1, 7.75, 6], [2.55, 3.06, 2.67, 3.65], [2.55, 4.55, 2.67, 6], [2.55, 3.07, 9, 3.15], [3.82, 3.15, 3.9, 4.6], [5.07, 3.15, 5.13, 4.55], [6.27, 3.15, 6.33, 4.55], [5.1, 0, 5.2, 1.05], [5.1, 2.05, 5.2, 3.07]],
    f: [[2.55, 6.25, 4.75, 6.8, .7, .75], [2.62, 6.3, 2.68, 6.36, 0, .7], [2.62, 6.69, 2.68, 6.75, 0, .7], [4.62, 6.3, 4.68, 6.36, 0, .7], [4.62, 6.69, 4.68, 6.75, 0, .7], [4.95, 6.11, 5.75, 6.39, .95, .98], [4.95, 6.11, 5.75, 6.39, 1.4, 1.43], [4.95, 6.11, 5.75, 6.39, 1.85, 1.88],
      [3.5, 8.2, 4.4, 9.5, .06, .39], [3.74, 10.44, 4.66, 12.46, .22, .45], [3.8, 12.1, 4.6, 12.4, .45, .62], [2.2, 7.3, 2.65, 7.68, 0, .47], [2.65, 3.15, 3.82, 3.6, .1, .96], [2.72, .02, 5.02, .46, 0, 2.14], [2.72, 2.62, 5.02, 3.06, 0, 2.14], [.97, 5.36, 1.85, 5.98, 0, 2.2], [2, 4.63, 2.6, 5.95, 0, .92],
      [5.75, .02, 7.85, .76, 0, .45], [6.05, 1.1, 7.2, 1.72, .7, .74], [8.36, .35, 8.97, 2.75, 0, .91], [5.55, 2.66, 7.15, 3.07, .08, 2], [6.44, 1.8, 6.8, 2.16, 0, .47], [1.92, .04, 2.62, .4, 0, .62], [7.64, 6.15, 7.68, 7.92, 0, 1.0]].concat(sofa(2.05, 7.83), chair(5.05, 7.88), chair(5.05, 8.98)),
    c: [[2.62, 10.75, .2, 0, .36], [4.86, 3.5, .17, 0, .44], [6.06, 3.5, .17, 0, .44], [7.26, 3.5, .17, 0, .44]].concat([6.6, 8.2, 8.75, 10.35, 10.9, 12.5].map(function (y) { return [.47, y, .016, 0, 1.65]; })),
    r: [[.47, 6.6, .47, 8.2, 1.65], [.47, 8.75, .47, 10.35, 1.65], [.47, 10.9, .47, 12.5, 1.65], [.42, .35, .42, 5.75, 1.7]],
    o: [[2, 6.98, 6.15, 12.35], [.95, 13.91, 8.88, 13.97]],
    g: [[.02, 6.12, .02, 13.95, 0, 2.5, CEL, 1, 0], [8.86, 13.88, .97, 13.88, .05, 2.5, DAY, 0, -1, 3], [5.09, 4.58, 3.91, 4.58, .01, 2.35, CEL, 0, -1], [6.28, 4.58, 5.11, 4.58, .01, 2.35, CEL, 0, -1], [7.49, 4.58, 6.34, 4.58, .01, 2.35, CEL, 0, -1], [2.42, 7.3, 2.42, 7.7, .5, .85, AMB, 0, 0, 1]]
  };
  var B0 = {
    slab: [[0, 0, 10.6, 23.45]], z: 0, box: [0, 0, 10.6, 23.45],
    inner: [[0, 23.45, 0, 0, 1, 0], [10.6, 0, 10.6, 23.45, -1, 0], [10.6, 23.45, 0, 23.45, 0, -1]],
    w: [[3.86, 2.86, 4.04, 3.04], [10.14, .85, 10.6, .92], [1.04, 7.75, 1.77, 7.85], [1.77, 7.75, 1.85, 9.6], [0, 9.6, 1.95, 9.75], [3.75, 9.6, 4.18, 9.75], [4.07, 11.52, 4.18, 14], [0, 14.3, 4.18, 14.36], [0, 14, .49, 14.3], [3.71, 14, 4.18, 14.3], [5.7, 8.17, 10.6, 8.22], [5.7, 8.22, 5.8, 14.36], [5.7, 15.54, 5.95, 19.27], [5.97, 21, 6.08, 23.45],
      [5.8, 10.77, 7.32, 10.87], [8.15, 10.77, 8.7, 10.87], [8.65, 10.87, 8.7, 15.8], [7.2, 12.02, 8.65, 12.1], [7.25, 13.27, 8.65, 13.33], [7.25, 14.47, 8.65, 14.53], [7.2, 15.72, 9.2, 15.88], [10.05, 15.75, 10.6, 15.88], [5.95, 15.8, 6.05, 15.9], [7.0, 15.8, 7.2, 15.88], [7.8, 15.88, 7.9, 17.74], [5.95, 17.65, 7.8, 17.74], [5.95, 19.15, 9.35, 19.27], [10.25, 19.15, 10.6, 19.27]],
    f: [[7.7, 1.75, 8.5, 6.35, 0, .96], [7.88, 5.55, 8.32, 6.19, .8, .965], [10.24, .92, 10.6, 8.12, 0, .95], [2.55, 7.05, 3.35, 8.45, 0, .3], [2.25, 6.75, 3.65, 8.75, .3, .36], [1.35, 8.6, 1.77, 9.5, .4, .49], [1.65, 11.95, 2.35, 12.45, 0, .3], [1.4, 11.7, 2.6, 12.7, .3, .36], [2.95, 12.3, 3.45, 12.8, 0, .78], [.6, 11, 1.05, 11.45, 0, 1],
      [2.95, 14.36, 3.75, 14.64, .95, .98], [2.95, 14.36, 3.75, 14.64, 1.4, 1.43], [2.95, 14.36, 3.75, 14.64, 1.85, 1.88], [3.05, 17.65, 3.9, 18.95, .06, .39], [5.24, 18.09, 5.66, 18.51, 0, .46], [1.95, 16.75, 2.4, 17.13, 0, .47], [2.94, 19.86, 3.86, 21.88, .22, .45], [3, 21.52, 3.8, 21.82, .45, .62], [9.96, 20.03, 10.6, 22.47, 0, .93], [10.36, 20.15, 10.6, 22.35, 1.5, 1.53], [10.36, 20.15, 10.6, 22.35, 1.92, 1.95],
      [10.14, 11.1, 10.58, 15.6, 0, 2.14], [6.04, 18.54, 7.84, 19.15, 0, .9], [7.9, 15.9, 8.61, 17.68, 0, .45], [8.76, 16.2, 9.34, 17.3, .7, .74], [10.16, 17.32, 10.58, 18.22, 0, 2], [5.84, 8.22, 6.7, 8.83, 0, 2.2], [5.86, 10.19, 7.26, 10.77, .3, .92], [5.83, 9.02, 6.19, 9.72, 0, .62], [6.05, 17.19, 6.98, 17.64, .66, .86], [7.63, 16.42, 7.8, 17.64, 0, 1.13], [7.08, 16.76, 7.6, 17.12, .1, .42], [8.2, 10.87, 8.65, 12.02, .1, .96], [5.82, .29, 6.08, .55, 0, .52]].concat(vit(V1), vit(V2), sofa(1.8, 17.28), chair(4.22, 17.33), chair(4.22, 18.43), tea(7.2, 21.05)),
    c: [[1.8, 20.62, .2, 0, .36], [8, 21.45, .34, 1.72, 2.08], [8.42, 12.5, .15, 0, .44], [8.42, 13.7, .15, 0, .44], [8.42, 14.9, .15, 0, .44]].concat([.65, 1.5, 2.35, 3.4, 4.25, 5.1, 5.95].map(function (y) { return [.4, y, .02, 0, 2.5]; }), [6.35, 7.15, 7.95, 8.7].map(function (x) { return [x, 7.8, .02, 0, 2.5]; })),
    r: [[.47, 15.45, .47, 17.05, 1.65], [.47, 17.75, .47, 19.35, 1.65], [.47, 20.05, .47, 21.65, 1.65], [7, 8.6, 10.5, 8.6, 1.7]],
    o: [[4.31, .11, 5.59, 1.35], [0, .03, 10.6, .08], [1.72, 16.45, 5.1, 21.5], [.95, 23.36, 5.93, 23.42], [6.13, 23.36, 10.5, 23.42]],
    g: [[10.22, 8.12, 10.22, .92, .95, 2.4, CEL, -1, 0], [10.23, 8.12, 10.23, .92, .08, .9, CEL, -1, 0], [4.05, 13.94, 4.05, 11.6, .06, 2.5, AMB, -1, 0], [5.95, 23.39, 5.95, 21.05, .06, 2.5, AMB, -1, 0], [3.65, 14.28, .55, 14.28, .9, 2.15, WARM, 0, -1], [.02, 14.4, .02, 23.4, 0, 2.5, CEL, 1, 0], [5.9, 23.33, .97, 23.33, .05, 2.5, DAY, 0, -1, 3], [10.48, 23.33, 6.15, 23.33, .05, 2.5, DAY, 0, -1, 3], [7.19, 15.69, 7.19, 12.15, .01, 2.35, CEL, -1, 0], [2.17, 16.75, 2.17, 17.1, .5, .85, AMB, 0, 0, 1]]
  };
  var flacon = function (x, y, z) { return { f: [[x - .025, y - .025, x + .025, y + .025, z, z + .052]], c: [[x, y, .010, z + .052, z + .062], [x, y, .034, z + .06, z + .074, .008], [x, y, .010, z + .074, z + .092]] }; };
  var S0 = (function () {
    var s = { slab: [[-1.05, -1.35, 1.05, .1]], z: 0, box: [-1.05, -1.35, 1.05, .1], inner: [], w: [[-1.05, 0, 1.05, .1]],
      f: [[-.6, -.47, .6, -.17, .775, .98], [-.47, -.455, .07, -.185, .98, .994], [-.41, -.16, -.31, -.06, 1.42, 1.562], [-.275, -.16, -.175, -.06, 1.42, 1.562], [-.14, -.16, -.04, -.06, 1.42, 1.562], [.243, -.394, .357, -.275, .98, 1.004], [.355, -.322, .475, -.198, .98, 1]],
      c: [[.135, -.11, .025, 1.401, 1.643], [.22, -.11, .025, 1.401, 1.643], [.305, -.11, .025, 1.401, 1.643], [.44, -.11, .014, 1.405, 1.42], [.44, -.11, .012, 1.42, 1.438, .054]],
      panel: { x0: -.6, x1: .6, y0: -.17, y1: 0, z0: .776, z1: 2.06, n: [-.52, .52, 1.4, 1.74], back: -.045 }, o: [],
      g: [[.518, -.05, -.518, -.05, 1.4, 1.74, CEL, 0, -1], [.595, -.32, -.595, -.32, .70, .775, WARM, 0, -1, 1]] };
    [-.398, -.228, -.058].forEach(function (x) { var b = flacon(x, -.266, .994); s.f = s.f.concat(b.f); s.c = s.c.concat(b.c); });
    return s;
  })();
  var M0 = (function () {
    var s = { slab: [[-1.6, -1.3, 1.6, 1.3]], z: 0, box: [-1.6, -1.3, 1.6, 1.3], inner: [], w: [], o: [],
      f: [[-1.2, -1.02, 1.2, -.42, .012, .15], [-1.165, -.985, 1.165, -.455, .15, .212], [-1.2, -1.02, 1.2, -.42, .212, .9], [-1.2, -1.02, 1.2, -.42, .9, .932], [-.916, -1.207, -.184, -1.02, .815, .875], [-.69, -.885, -.15, -.615, .932, .946],
        [-1.115, -.756, -1.005, -.645, .932, 1.094], [-.998, -.678, -.882, -.562, .932, 1.094], [.159, -.833, .281, -.707, .932, .956], [.278, -.766, .4, -.638, .932, .952],
        [-.93, .71, -.83, .81, 1.467, 1.63], [-.63, .71, -.53, .81, 1.467, 1.63], [-.33, .71, -.23, .81, 1.467, 1.63], [.47, .74, .57, .84, .992, 1.155], [.605, .74, .705, .84, .992, 1.155], [.74, .74, .84, .84, .992, 1.155], [-.9, .72, -.82, .8, .992, 1.143], [-.76, .72, -.68, .8, .992, 1.143], [.704, .705, .896, .835, 1.467, 1.707], [-1.06, .64, 1.06, .9, 1.457, 1.467]],
      c: [[.16, .76, .025, 1.469, 1.711], [.27, .76, .025, 1.469, 1.711], [.38, .76, .025, 1.469, 1.711], [.12, .76, .05, .993, 1.056, .09], [-.36, .76, .012, .998, 1.034, .06], [.8, -.69, .1, .932, .942], [.8, -.69, .011, .942, 2], [.8, -.69, .31, 1.977, 2.116, .07], [.8, -.69, .05, 2.116, 2.15, .085], [.8, -.69, .085, 2.15, 2.24, .085], [.8, -.69, .085, 2.24, 2.282, .035]],
      panel: { x0: -1.2, x1: 1.2, y0: .62, y1: 1.04, z0: .092, z1: 2.352, n: [-1.06, 1.06, .992, 1.932], back: .9, seams: [[-.6, .092, .992], [0, .092, .992], [.6, .092, .992]] },
      g: [[1.058, .895, -1.058, .895, .992, 1.932, CEL, 0, -1], [1.176, -1.0, -1.176, -1.0, .15, .206, WARM, 0, -1, 2], [1.1, -.69, .5, -.69, 1.95, 1.977, AMB, 0, -1, 1]] };
    [-.618, -.448, -.278].forEach(function (x) { var b = flacon(x, -.696, .946); s.f = s.f.concat(b.f); s.c = s.c.concat(b.c); });
    [-.765, -.465, -.165].forEach(function (x) { var b = flacon(x, .73, 1.467); s.f = s.f.concat(b.f); s.c = s.c.concat(b.c); });
    return s;
  })();

  // p : téléphone (vertical), l : ordinateur (horizontal). az / el : angle final de la vue. az0 : orientation du plan.
  var SPACES = {
    A: { lv: [A0, A1], p: { az: -34, el: 45, az0: -90, up: 11.6 }, l: { az: -40, el: 42, side: 1 }, gap: 1.1 },
    B: { lv: [B0], p: { az: -13, el: 52 }, l: { az: -54, el: 44, az0: -90 } },
    S: { lv: [S0], p: { az: -30, el: 24 }, l: { az: -30, el: 24 }, one: 1 },
    M: { lv: [M0], p: { az: -32, el: 28 }, l: { az: -32, el: 28 }, one: 1 }
  };

  // une page peut fournir ses propres espaces (FYSU Residencies : plans-data.js)
  if (window.PLAN_SPACES) for (var ks in window.PLAN_SPACES) SPACES[ks] = window.PLAN_SPACES[ks];

  /* ---------- projection ---------- */
  var D2R = Math.PI / 180;
  function basis(az, el) {
    var a = az * D2R, e = el * D2R, c = Math.cos(a), s = Math.sin(a), se = Math.sin(e), ce = Math.cos(e);
    return { r: [c, s, 0], u: [-s * se, c * se, ce], d: [-s * ce, c * ce, -se] };
  }
  function windowOf(box, h, b, m) {
    var U = [], V = [];
    [box[0], box[2]].forEach(function (x) { [box[1], box[3]].forEach(function (y) { [0, h].forEach(function (z) {
      U.push(x * b.r[0] + y * b.r[1]); V.push(x * b.u[0] + y * b.u[1] + z * b.u[2]); }); }); });
    return [Math.min.apply(0, U) - m, Math.min.apply(0, V) - m, Math.max.apply(0, U) + m, Math.max.apply(0, V) + m];
  }
  window.PLANS = { SPACES: SPACES, basis: basis, windowOf: windowOf, H: H };

  /* ---------- géométrie ---------- */
  function hash0(n) { var s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }
  // face : 9 nombres par sommet = position 3, normale 3, sorte, retard, repère
  // sorte : 0 dalle, 1 mur, 2 dessus de mur, 3 mobilier, 4 lumière
  function build(L, one) {
    var F = [], E = [], G = [], n = 0, hash = one ? function () { return .1; } : hash0;
    function tri(a, b, c, N, k, s) { [a, b, c].forEach(function (p) { F.push(p[0], p[1], p[2], N[0], N[1], N[2], k, s, 0); }); }
    function quad(a, b, c, d, N, k, s) { tri(a, b, c, N, k, s); tri(a, c, d, N, k, s); }
    // trait : a 3, b 3, début, fin du tracé, retard, genre (0 toujours, 1 seulement en volume), couche (0 enceinte, 1 mur, 2 mobilier)
    function line(a, b, t0, t1, s, g, w) { E.push(a[0], a[1], a[2], b[0], b[1], b[2], t0, t1, s, g, w); }
    function ring(pts, z, s, g, w) {
      var len = [0], i, m = pts.length; for (i = 0; i < m; i++) { var p = pts[i], q = pts[(i + 1) % m]; len.push(len[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
      for (i = 0; i < m; i++) { var a = pts[i], b = pts[(i + 1) % m]; line([a[0], a[1], z], [b[0], b[1], z], len[i] / len[m], len[i + 1] / len[m], s, g, w); }
    }
    function prism(pts, z0, z1, top, k, s, w, round) {
      var m = pts.length, i, T = top || pts;
      for (i = 0; i < m; i++) {
        var j = (i + 1) % m, a = pts[i], b = pts[j], c = T[j], d = T[i], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1;
        quad([a[0], a[1], z0], [b[0], b[1], z0], [c[0], c[1], z1], [d[0], d[1], z1], [nx / l, ny / l, 0], k, s);
        if (!round) line([a[0], a[1], z0], [d[0], d[1], z1], 0, 1, s, 1, w);
      }
      for (i = 1; i < m - 1; i++) { tri([T[0][0], T[0][1], z1], [T[i][0], T[i][1], z1], [T[i + 1][0], T[i + 1][1], z1], [0, 0, 1], k === 1 ? 2 : k, s); }
      ring(T, z1, s, 0, w); ring(pts, z0, s, 1, w);
    }
    var R = function (b) { return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; };
    // contour libre (sens direct) : découpe en triangles, volume, creux
    var P2 = function (a, i) { var o = []; for (; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
    function ears(p) {
      var x = p.map(function (_, i) { return i; }), o = [], gd = 0;
      var cr = function (a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); };
      while (x.length > 3 && gd++ < 4000) {
        var cut = -1;
        for (var i = 0; i < x.length && cut < 0; i++) {
          var a = p[x[(i + x.length - 1) % x.length]], b = p[x[i]], c = p[x[(i + 1) % x.length]]; if (cr(a, b, c) <= 1e-9) continue;
          if (!x.some(function (k) { var q = p[k]; return q !== a && q !== b && q !== c && cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0; })) cut = i;
        }
        if (cut < 0) cut = 0;
        o.push([x[(cut + x.length - 1) % x.length], x[cut], x[(cut + 1) % x.length]]); x.splice(cut, 1);
      }
      o.push(x); return o;
    }
    function free(pts, z0, z1, s) {
      var m = pts.length;
      for (var i = 0; i < m; i++) {
        var a = pts[i], b = pts[(i + 1) % m], p = pts[(i + m - 1) % m], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1, px = a[0] - p[0], py = a[1] - p[1];
        quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [nx / l, ny / l, 0], 3, s);
        if (Math.abs(Math.atan2(px * -nx - py * ny, px * -ny + py * nx)) > .6) line([a[0], a[1], z0], [a[0], a[1], z1], 0, 1, s, 1, 2);
      }
      ears(pts).forEach(function (t) { tri([pts[t[0]][0], pts[t[0]][1], z1], [pts[t[1]][0], pts[t[1]][1], z1], [pts[t[2]][0], pts[t[2]][1], z1], [0, 0, 1], 3, s); });
      ring(pts, z1, s, 0, 2); ring(pts, z0, s, 1, 2);
    }
    var holes = (L.pit || []).concat(L.pool || []), slab = L.slab;
    holes.forEach(function (h) {
      var o = []; slab.forEach(function (r) {
        var x0 = Math.max(r[0], h[0]), y0 = Math.max(r[1], h[1]), x1 = Math.min(r[2], h[2]), y1 = Math.min(r[3], h[3]);
        if (x0 >= x1 || y0 >= y1) return o.push(r);
        if (r[1] < y0) o.push([r[0], r[1], r[2], y0]); if (y1 < r[3]) o.push([r[0], y1, r[2], r[3]]);
        if (r[0] < x0) o.push([r[0], y0, x0, y1]); if (x1 < r[2]) o.push([x1, y0, r[2], y1]);
      }); slab = o;
      var p = R(h), z = -h[4], c = [h[0], h[1], h[2], h[3]];
      quad([c[0], c[1], z], [c[2], c[1], z], [c[2], c[3], z], [c[0], c[3], z], [0, 0, 1], 6, .1);
      [[0, 1, 0, 1], [1, 2, -1, 0], [2, 3, 0, -1], [3, 0, 1, 0]].forEach(function (e) {
        var a = p[e[0]], b = p[e[1]]; quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], 0], [a[0], a[1], 0], [e[2], e[3], 0], 6, .1);
        line([a[0], a[1], z], [a[0], a[1], 0], 0, 1, .1, 1, 2);
      });
      ring(p, 0, .1, 0, 2); ring(p, z, .1, 1, 2);
    });
    (L.pp || []).forEach(function (h) {
      var p = P2(h, 1), z = -h[0], m = p.length;
      ears(p).forEach(function (t) { tri([p[t[0]][0], p[t[0]][1], z], [p[t[1]][0], p[t[1]][1], z], [p[t[2]][0], p[t[2]][1], z], [0, 0, 1], 6, .1); });
      for (var i = 0; i < m; i++) { var a = p[i], b = p[(i + 1) % m], nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1; quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], 0], [a[0], a[1], 0], [nx / l, ny / l, 0], 6, .1); }
      ring(p, 0, .1, 0, 2); ring(p, z, .1, 1, 2);
    });
    if (L.st) for (var si = 0; si < L.st.length; si += 6) tri([L.st[si], L.st[si + 1], 0], [L.st[si + 2], L.st[si + 3], 0], [L.st[si + 4], L.st[si + 5], 0], [0, 0, 1], 0, 0);
    slab.forEach(function (r) { quad([r[0], r[1], 0], [r[2], r[1], 0], [r[2], r[3], 0], [r[0], r[3], 0], [0, 0, 1], 0, 0); });
    (L.v || []).forEach(function (v) {
      var h = v[4] || H, n = Math.max(1, Math.round(Math.hypot(v[2] - v[0], v[3] - v[1]) / 1.7)), sh = hash(++n);
      line([v[0], v[1], 0], [v[2], v[3], 0], 0, 1, sh, 0, 1); line([v[0], v[1], h], [v[2], v[3], h], 0, 1, 0, 2, 0);
      for (var i = 0; i <= n; i++) { var x = v[0] + (v[2] - v[0]) * i / n, y = v[1] + (v[3] - v[1]) * i / n; line([x, y, 0], [x, y, h], 0, 1, 0, 2, 0); }
    });
    (L.cc || []).forEach(function (c) { var q = []; for (var i = 0; i < 26; i++) { var t = i / 26 * Math.PI * 2; q.push([c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]]); } ring(q, c[3], hash(++n), 0, 2); });
    L.inner.forEach(function (w) {
      quad([w[0], w[1], 0], [w[2], w[3], 0], [w[2], w[3], H], [w[0], w[1], H], [w[4], w[5], 0], 5, 0);
      line([w[0], w[1], H], [w[2], w[3], H], 0, 1, 0, 2, 0); line([w[0], w[1], 0], [w[0], w[1], H], 0, 1, 0, 2, 0); line([w[2], w[3], 0], [w[2], w[3], H], 0, 1, 0, 2, 0); line([w[0], w[1], 0], [w[2], w[3], 0], 0, 1, 0, 2, 0);
    });
    L.w.forEach(function (w) { prism(R(w), 0, w[4] || H, null, 1, hash(++n), 1); });
    (L.f || []).forEach(function (f) { prism(R(f), f[4], f[5], null, 3, hash(++n), 2); });
    (L.q || []).forEach(function (q) { free(P2(q, 2), q[0], q[1], hash(++n)); });
    // traits libres : branches, garde-corps, sable ratissé
    (L.b || []).forEach(function (b) { line([b[0], b[1], b[2]], [b[3], b[4], b[5]], 0, 1, b[6] === undefined ? hash(++n) : b[6], b[7] || 0, 2); });
    (L.c || []).forEach(function (c) {
      var m = c[2] > .15 ? 28 : 14, a = [], b = [], r1 = c[5] === undefined ? c[2] : c[5];
      for (var i = 0; i < m; i++) { var t = i / m * Math.PI * 2; a.push([c[0] + Math.cos(t) * c[2], c[1] + Math.sin(t) * c[2]]); b.push([c[0] + Math.cos(t) * r1, c[1] + Math.sin(t) * r1]); }
      prism(a, c[3], c[4], b, 3, hash(++n), 2, true);
    });
    (L.r || []).forEach(function (r) { line([r[0], r[1], r[4]], [r[2], r[3], r[4]], 0, 1, hash(++n), 0, 2); });
    (L.o || []).forEach(function (o) { ring(R(o), .004, hash(++n), 0, 2); });
    if (L.panel) {
      var p = L.panel, N = [0, -1, 0], s = .1, x0 = p.x0, x1 = p.x1, a0 = p.n[0], a1 = p.n[1], c0 = p.n[2], c1 = p.n[3], y = p.y0, k = 3;
      [[x0, x1, p.z0, c0], [x0, x1, c1, p.z1], [x0, a0, c0, c1], [a1, x1, c0, c1]].forEach(function (r) { quad([r[0], y, r[2]], [r[1], y, r[2]], [r[1], y, r[3]], [r[0], y, r[3]], N, k, s); });
      quad([a0, p.back, c0], [a1, p.back, c0], [a1, p.back, c1], [a0, p.back, c1], N, k, s);
      quad([a0, y, c0], [a1, y, c0], [a1, p.back, c0], [a0, p.back, c0], [0, 0, 1], k, s);
      quad([a1, y, c0], [a1, p.back, c0], [a1, p.back, c1], [a1, y, c1], [-1, 0, 0], k, s); quad([a0, y, c0], [a0, p.back, c0], [a0, p.back, c1], [a0, y, c1], [1, 0, 0], k, s);
      quad([x0, y, p.z1], [x1, y, p.z1], [x1, p.y1, p.z1], [x0, p.y1, p.z1], [0, 0, 1], k, s);
      quad([x1, y, p.z0], [x1, p.y1, p.z0], [x1, p.y1, p.z1], [x1, y, p.z1], [1, 0, 0], k, s); quad([x0, y, p.z0], [x0, p.y1, p.z0], [x0, p.y1, p.z1], [x0, y, p.z1], [-1, 0, 0], k, s);
      var bx = [[x0, y], [x1, y], [x1, p.y1], [x0, p.y1]]; ring(bx, p.z1, s, 0, 2); ring(bx, p.z0, s, 1, 2);
      bx.forEach(function (b) { line([b[0], b[1], p.z0], [b[0], b[1], p.z1], 0, 1, s, 1, 2); });
      [[a0, c0, a1, c0], [a1, c0, a1, c1], [a1, c1, a0, c1], [a0, c1, a0, c0]].forEach(function (e) { line([e[0], y, e[1]], [e[2], y, e[3]], 0, 1, s, 1, 2); });
      line([a0, p.back, c0], [a1, p.back, c0], 0, 1, s, 1, 2); line([a1, p.back, c0], [a1, p.back, c1], 0, 1, s, 1, 2); line([a0, p.back, c0], [a0, p.back, c1], 0, 1, s, 1, 2);
      (p.seams || []).forEach(function (e) { line([e[0], y, e[1]], [e[0], y, e[2]], 0, 1, s, 1, 2); });
    }
    L.g.forEach(function (g, i) {
      if (g[9] === 1) return;
      if (g[9] === 5) {
        var w = [[g[0], g[1], 0, 0], [g[2], g[1], 1, 0], [g[2], g[3], 1, 1], [g[0], g[3], 0, 1]];
        [0, 1, 2, 0, 2, 3].forEach(function (k) { G.push(w[k][0], w[k][1], g[4], 0, 0, i + 500, w[k][2], w[k][3], g[10] ? 2 : 1); }); return;
      }
      var a = [g[0], g[1]], b = [g[2], g[3]], N = [g[7], g[8], 0], len = Math.hypot(b[0] - a[0], b[1] - a[1]) * (g[9] === 3 ? -1 : 1);
      [[a, 4, 0], [b, 4, 1], [b, 5, 1], [a, 4, 0], [b, 5, 1], [a, 5, 0]].forEach(function (v) { G.push(v[0][0], v[0][1], g[v[1]], N[0], N[1], i + (g[9] === 4 ? 400 : 0), v[2], v[1] - 4, g[9] === 4 ? len + 100 * Math.round((g[5] - g[4]) * 20) : len); });
    });
    return { F: new Float32Array(F), E: new Float32Array(E), G: new Float32Array(G) };
  }

  /* ---------- programmes ---------- */
  var COMMON = "#version 300 es\nprecision highp float;\nuniform vec3 uR,uU,uD;uniform vec4 uV;uniform vec2 uO;uniform float uRise,uRiseW;\n" +
    "float st(float p,float s){return smoothstep(0.,1.,clamp((p-s*.45)/.55,0.,1.));}\n" +
    "vec4 pj(vec3 p){vec2 q=(vec2(dot(p,uR),dot(p,uU))+uO-uV.xy)*uV.zw;return vec4(q,dot(p,uD)*.012,1.);}\n";
  var VS_F = COMMON + "layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 k;out vec3 vN,vP;out vec2 vK;\n" +
    "void main(){float w=k.x;float r=w<.5?1.:(w>5.5?st(uRise,k.y):(w>4.5||w<2.5?uRiseW:st(uRise,k.y)));vec3 q=vec3(p.xy,p.z*r);if(w>1.5&&w<2.5&&r<.001)q.z=.002;vN=n;vP=q;vK=k.xy;gl_Position=pj(q);}";
  var LIGHT = "uniform vec4 uS[16];uniform vec4 uC[16];uniform vec2 uN[16];uniform int uL;\n" +
    "vec3 li(vec3 P,vec3 N){vec3 s=vec3(0.);for(int i=0;i<uL;i++){vec2 a=uS[i].xy,b=uS[i].zw,d=b-a;float t=clamp(dot(P.xy-a,d)/max(dot(d,d),1e-5),0.,1.);vec2 v=P.xy-(a+d*t);float l=length(v);" +
    "float f=dot(uN[i],uN[i])<.5?1.:smoothstep(-.02,.25*uK,dot(v,uN[i])+.02);float g=N.z>.5?1.:clamp(.35-.65*dot(normalize(v+1e-4),N.xy),0.,1.);s+=uC[i].rgb*uC[i].a*f*g*exp(-l/uK*1.15);}return s/(1.+.5*max(s.r,max(s.g,s.b)));}\n";
  var FS_F = "#version 300 es\nprecision highp float;in vec3 vN,vP;in vec2 vK;out vec4 o;uniform float uFill,uShade,uDark,uA,uK;uniform vec3 uD;" + LIGHT +
    "void main(){float k=vK.x;if((k>4.5&&k<5.5||k>5.5&&vN.z<.5)&&dot(vN,uD)>-.001)discard;vec3 pa=vec3(.93,.93,.925),bl=vec3(.07,.07,.07);" +
    "float t=vN.z>.5?1.:(abs(vN.x)>abs(vN.y)?.62:.80);if(k<.5)t=1.;float s=mix(1.,t,uShade);vec3 c=pa*s;vec3 dk=vec3(.165,.165,.162)*(vN.z>.5?(k<.5?1.:(k>5.5?.8:1.45)):(abs(vN.x)>abs(vN.y)?.92:1.15));" +
    "c=mix(c,dk+li(vP,vN)*(k<.5?.62:.5),uDark);" +
    "if(k>1.5&&k<2.5){float f=uFill;c=mix(pa,mix(vec3(.72),bl,smoothstep(.45,1.,f)),smoothstep(0.,.4,f));c=mix(c,bl,uDark);}o=vec4(c*uA,uA);}";
  var VS_E = COMMON + "uniform vec2 uPx;uniform float uW,uDrW,uDrF,uDrS;layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec3 t;layout(location=3) in vec2 g;layout(location=4) in vec2 c;out float vA;\n" +
    "void main(){float w=g.y;float dr=w<.5?uDrS:(w<1.5?uDrW:uDrF);float l=w<.5?dr:clamp((dr-t.z*.6)/.4,0.,1.);float rz=w<1.5?uRiseW:st(uRise,t.z);vA=g.x>.5?smoothstep(0.,.12,rz):1.;" +
    "vec3 A=vec3(a.xy,a.z*rz),B=vec3(b.xy,b.z*rz);float f=g.x>.5?1.:clamp((l-t.x)/max(t.y-t.x,1e-4),0.,1.);if(l<=0.)f=0.;B=mix(A,B,f);if(f<=0.)vA=0.;" +
    "vec4 P=pj(A),Q=pj(B);vec2 d=(Q.xy-P.xy)*uPx;float L=length(d);d=L>1e-4?d/L:vec2(1.,0.);vec2 nn=vec2(-d.y,d.x);vec4 r=mix(P,Q,c.x);r.xy+=(nn*c.y+d*(c.x-.5)*.6)*uW/uPx;r.z-=.0011*uV.w*0.+.0006;gl_Position=r;if(vA<=0.)gl_Position=vec4(2.,2.,2.,1.);}";
  var FS_E = "#version 300 es\nprecision highp float;in float vA;out vec4 o;uniform vec4 uCol;void main(){float a=uCol.a*vA;o=vec4(uCol.rgb*a,a);}";
  var VS_G = COMMON + "layout(location=0) in vec3 p;layout(location=1) in vec2 n;layout(location=2) in vec4 k;out vec4 vK;out vec2 vN;void main(){vK=k;vN=n;vec4 q=pj(p+vec3(n*.004,0.));q.z-=.0004;gl_Position=q;}";
  var FS_G = "#version 300 es\nprecision highp float;in vec4 vK;in vec2 vN;out vec4 o;uniform vec4 uC[16];uniform vec3 uD;uniform float uA;void main(){int q=int(vK.x+.5),kd=q/100,i=q-kd*100;float on=uC[i].a;if(kd==5){if(vK.w>1.5&&length(vK.yz-.5)>.5)discard;vec3 w=uC[i].rgb*(.62+.10*sin(vK.y*9.+vK.z*5.)*sin(vK.z*11.-vK.y*4.))*(.55+.45*on);float a=smoothstep(0.,.5,on)*uA;o=vec4(w*a,a);return;}if(dot(vN,uD.xy)>-.001)discard;if(kd==4){float T=floor(vK.w/100.),l=vK.w-T*100.;vec2 P=vec2(vK.y*l,vK.z*T*.05);float row=floor(P.y/.45),h=fract(sin(row*17.3+floor(P.x/.62+.5*mod(row,2.))*7.1)*431.7);vec2 c=vec2(fract(P.x/.62+.5*mod(row,2.))-.5,fract(P.y/.45)-.5)*vec2(.62,.45),e=fwidth(P)*.6;vec2 m=smoothstep(vec2(.085,.155)+e,vec2(.085,.155)-e,abs(c));float a=m.x*m.y*step(vK.y,on*1.02)*smoothstep(0.,.15,on)*uA*(h<.1?.0:1.);o=vec4(mix(uC[i].rgb,vec3(1.,.93,.8),.35)*a*(.7+.3*h),a);return;}float r=step(vK.y,on*1.02);float L=abs(vK.w),x=vK.y*L;if(vK.w<0.&&fract(x/.17)>.52)discard;float n=max(1.,floor(L/.62+.5)),j=abs(fract(vK.y*n+.5)-.5)*L/n;float sm=vK.w<0.?1.:mix(.72,1.,smoothstep(.0,max(.012,fwidth(j)*1.2),j));vec3 c=mix(uC[i].rgb,vec3(1.,.99,.95),.42-.34*vK.z)*(.98-.22*vK.z)*sm*(.6+.4*on);float a=r*smoothstep(0.,.15,on)*uA;o=vec4(c*a,a);}";
  /* ---------- une scène ---------- */
  function Scene(slide) {
    var key = slide.getAttribute("data-plan"), S = SPACES[key], cv = slide.querySelector("canvas"), gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) return null;
    function prog(v, f) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); });
      gl.linkProgram(p); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name; u[a.replace("[0]", "")] = gl.getUniformLocation(p, a); } return { p: p, u: u };
    }
    var PF = prog(VS_F, FS_F), PE = prog(VS_E, FS_E), PG = prog(VS_G, FS_G);
    function vao(data, stride, at, inst) {
      var v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      var o = 0; at.forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o); if (inst) gl.vertexAttribDivisor(i, 1); o += n * 4; });
      if (inst) { var c = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, c); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -.5, 1, -.5, 0, .5, 1, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 0, 0); }
      return { v: v, n: data.length / stride };
    }
    var LV = S.lv.map(function (L) { var g = build(L, S.one); return { L: L, F: vao(g.F, 9, [3, 3, 3]), E: vao(g.E, 11, [3, 3, 3, 2], true), G: g.G.length ? vao(g.G, 9, [3, 2, 4]) : null }; });
    var self = this, W = 0, Hh = 0, dpr = 1, mode = "", conf;
    var scaleK = S.K || (S.one ? .42 : 2.1);

    function layout() {
      dpr = Math.min(window.devicePixelRatio || 1, 2.5); W = cv.clientWidth; Hh = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
      mode = W / Hh > 1.05 ? "l" : "p"; conf = S[mode]; self.dirty = true;
    }
    this.layout = layout; this.moved = function () { return W !== cv.clientWidth || Hh !== cv.clientHeight; }; this.dirty = true;
    var ss = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, li = function (a, b, x) { return Math.max(0, Math.min(1, (x - a) / (b - a))); }, mix = function (a, b, t) { return a + (b - a) * t; };

    // intro : 0→1 à l'arrivée sur la page (la dalle se pose seule) ; p : défilement 0→1
    this.draw = function (p, intro) {
      if (!W) layout(); self.dirty = false; p *= .87;
      var az0 = conf.az0 || 0, tilt = ss(.40, .60, p), b = basis(mix(az0, conf.az, tilt), mix(90, conf.el, tilt)), b0 = basis(az0, 90), b1 = basis(conf.az, conf.el);
      var w0 = S.lv.map(function (L) { return windowOf(L.box, 0, b0, 0); }), w1 = S.lv.map(function (L) { return windowOf(L.box, H, b1, S.one ? .08 : .3); });
      var o0 = [[0, 0]], o1 = [[0, 0]];
      for (var li0 = 1; li0 < S.lv.length; li0++) {
        var a0 = o0[li0 - 1], A = w0[li0 - 1], Z = w0[li0];
        if (conf.cols) { var q0 = Math.floor(li0 / conf.cols), c0 = li0 - q0 * conf.cols, bw = Math.max.apply(0, w0.map(function (w) { return w[2] - w[0]; })), bh = Math.max.apply(0, w0.map(function (w) { return w[3] - w[1]; })), left = S.lv.length - q0 * conf.cols, sh = left < conf.cols ? (conf.cols - left) * (bw + S.gap) / 2 : 0;
          o0.push([c0 * (bw + S.gap) + sh, -q0 * (bh + S.gap)]); }
        else o0.push(conf.side ? [a0[0] + A[2] - Z[0] + S.gap, 0] : [0, a0[1] + A[3] - Z[1] + S.gap]);
        o1.push(conf.step ? [conf.step[0] * li0, conf.step[1] * li0] : (conf.side ? [w1[0][2] - w1[1][0] - 1.2, 0] : [0, conf.up * li0]));
      }
      var bb = function (w, o) { var r = [1e9, 1e9, -1e9, -1e9]; w.forEach(function (q, i) { r[0] = Math.min(r[0], q[0] + o[i][0]); r[1] = Math.min(r[1], q[1] + o[i][1]); r[2] = Math.max(r[2], q[2] + o[i][0]); r[3] = Math.max(r[3], q[3] + o[i][1]); }); return r; };
      var fit = function (r, m) { return Math.min(W * m / (r[2] - r[0]), Hh * m / (r[3] - r[1])); };
      // cadrage : la vue courante tient toujours dans l'écran, du plan au volume
      var up = ss(.43, .60, p), oc = o0.map(function (o, i) { return [mix(o[0], o1[i][0], tilt), mix(o[1], o1[i][1], tilt)]; });
      var rc = bb(S.lv.map(function (L) { return windowOf(L.box, S.one ? H * Math.max(up, tilt) : H * up, b, (S.one ? .08 : .3) * tilt); }), oc);
      var sc = fit(rc, mix(S.one ? .74 : (mode === "l" ? .9 : .88), mode === "l" ? .97 : .96, tilt)), cx = (rc[0] + rc[2]) / 2, cy = (rc[1] + rc[3]) / 2;
      var V = [cx, cy, 2 * sc / W, 2 * sc / Hh];
      self.at = function (x, y, z, i) { var o = oc[i || 0]; return [(1 + (x * b.r[0] + y * b.r[1] + z * b.r[2] + o[0] - cx) * V[2]) / 2 * W, (1 - (x * b.u[0] + y * b.u[1] + z * b.u[2] + o[1] - cy) * V[3]) / 2 * Hh]; };
      var drW = li(.02, .15, p), fill = li(.15, .21, p), drF = S.one ? li(.04, .37, p) : li(.20, .40, p), riseW = up, rise = li(.47, .66, p), shade = ss(.60, .69, p), dark = ss(.68, .74, p), lights = li(.725, .84, p);

      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      LV.forEach(function (lv, i) {
        var L = lv.L, off = oc[i], nl = Math.min(16, L.g.length);
        var seg = [], col = [], nor = [];
        for (var j = 0; j < nl; j++) { var g = L.g[j], on = ss(j / nl * .62, j / nl * .62 + .38, lights); if (g[9] === 5) { var lx = g[2] - g[0], ly = g[3] - g[1], mn = Math.min(lx, ly) / 2; if (lx > ly) seg.push(g[0] + mn, g[1] + mn, g[2] - mn, g[1] + mn); else seg.push(g[0] + mn, g[1] + mn, g[0] + mn, g[3] - mn); }
          else seg.push(g[0], g[1], g[2], g[3]); col.push(g[6][0], g[6][1], g[6][2], on); if (g[9] === 6) nor.push(0, 0); else nor.push(g[7], g[8]); }
        function common(P) { gl.useProgram(P.p); var u = P.u; gl.uniform3fv(u.uR, b.r); gl.uniform3fv(u.uU, b.u); if (u.uD) gl.uniform3fv(u.uD, b.d); gl.uniform4fv(u.uV, V); gl.uniform2fv(u.uO, off); gl.uniform1f(u.uRise, rise); gl.uniform1f(u.uRiseW, riseW); return u; }
        if (i) gl.clear(gl.DEPTH_BUFFER_BIT);
        var u;
        {
          // la dalle se pose : découpe verticale pendant l'intro
          var it = 1 - Math.pow(1 - Math.max(0, Math.min(1, intro * (1 + .25 * (LV.length - 1)) - i * .25)), 3);
          if (it < 1) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.round(cv.height * (1 - it)), cv.width, Math.round(cv.height * it)); }
          u = common(PF); gl.uniform1f(u.uFill, fill); gl.uniform1f(u.uShade, shade); gl.uniform1f(u.uDark, dark); gl.uniform1f(u.uA, 1); gl.uniform1f(u.uK, scaleK);
          gl.uniform4fv(u.uS, seg); gl.uniform4fv(u.uC, col); gl.uniform2fv(u.uN, nor); gl.uniform1i(u.uL, nl);
          gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2); gl.bindVertexArray(lv.F.v); gl.drawArrays(gl.TRIANGLES, 0, lv.F.n); gl.disable(gl.POLYGON_OFFSET_FILL);
          if (lv.G && lights > 0) { u = common(PG); gl.uniform4fv(u.uC, col); gl.uniform1f(u.uA, 1); gl.bindVertexArray(lv.G.v); gl.drawArrays(gl.TRIANGLES, 0, lv.G.n); }
          u = common(PE); gl.uniform2f(u.uPx, W / 2, Hh / 2); gl.uniform1f(u.uW, W > 700 ? 1.15 : .95); gl.uniform1f(u.uDrW, drW); gl.uniform1f(u.uDrF, drF); gl.uniform1f(u.uDrS, 1);
          var lc = [mix(.13, .93, dark), mix(.135, .915, dark), mix(.12, .88, dark), mix(.9, .34, dark)]; gl.uniform4fv(u.uCol, lc);
          gl.bindVertexArray(lv.E.v); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lv.E.n); gl.depthMask(true);
          gl.disable(gl.SCISSOR_TEST);
        }
      });
    };
  }

  /* ---------- lien avec la présentation ---------- */
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide.draw")), all = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!slides.length) return page();
  var st = slides.map(function (s) { return { el: s, k: all.indexOf(s), sc: null, p: -1, t: 0, on: 0, bad: false }; });
  function ensure(o) {
    if (o.sc || o.bad || o.lost) return;
    if (!o.ev) { o.ev = 1; var c = o.el.querySelector("canvas");
      c.addEventListener("webglcontextlost", function (e) { if (!c.isConnected) return; e.preventDefault(); o.sc = null; o.lost = 1; });
      c.addEventListener("webglcontextrestored", function () { o.lost = 0; }); }
    try { o.sc = new Scene(o.el); if (!o.sc.draw) throw 0; } catch (e) { o.sc = null; o.bad = true; o.el.classList.add("nogl"); if (e) console.error(e); }
  }
  function drop(o) { // les téléphones n'acceptent qu'une poignée de contextes 3D à la fois
    var c = o.el.querySelector("canvas"), n = c.cloneNode(false), g = c.getContext("webgl2"), x = g && g.getExtension("WEBGL_lose_context");
    o.sc = null; o.ev = 0; o.lost = 0; o.p = -1; c.parentNode.replaceChild(n, c); if (x) x.loseContext();
  }
  window.addEventListener("resize", function () { st.forEach(function (o) { if (o.sc && o.sc.moved()) o.sc.layout(); }); });
  var last = 0, seen = -1, since = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var cur = all.findIndex(function (s) { return s.classList.contains("on"); });
    if (cur !== seen) { seen = cur; since = now; }
    st.forEach(function (o) {
      if (Math.abs(o.k - cur) > 1) { o.on = 0; if (o.sc && Math.abs(o.k - cur) > 3) drop(o); return; }
      if (o.k === cur || now - since > 1000) ensure(o);
      if (!o.sc) return;
      var m = o.el.scrollHeight - o.el.clientHeight, goal = reduce ? 1 : (m > 0 ? o.el.scrollTop / m : 1), here = o.k === cur;
      if (here) o.on = Math.min(1, o.on + dt / 1.1); else if (goal > .5) o.on = 1;
      if (o.p < 0 || !here) o.p = goal;
      var d = goal - o.p, was = o.p, wi = o.i; o.p = Math.abs(d) < .0004 ? goal : o.p + d * (1 - Math.exp(-dt * 11)); o.i = goal > .02 ? 1 : o.on;
      if (o.p !== was || o.i !== wi || o.sc.dirty) o.sc.draw(o.p, o.i);
    });
  }
  requestAnimationFrame(loop);
  window.PLANS.st = st;

  /* ---------- pages qui défilent normalement (residencies/page.js) ----------
     .scrub : le plan avance avec le défilement. Les autres se dessinent seuls en quelques secondes, dès qu'on les voit. */
  function page() {
    // un niveau seul : BAT:2 = troisième niveau du bâtiment
    Object.keys(SPACES).forEach(function (k) { var S = SPACES[k]; if (S.lv.length > 1) S.lv.forEach(function (L, i) { SPACES[k + ":" + i] = { lv: [L], K: S.K, p: { az: -30, el: 56 }, l: { az: -30, el: 56 } }; }); });
    var P = Array.prototype.slice.call(document.querySelectorAll("[data-plan]")).map(function (e) {
      var o = { el: e, sc: null, p: -1, t: 0, on: 0, scrub: e.classList.contains("scrub"), pts: Array.prototype.slice.call(e.querySelectorAll("i[data-x]")) };
      e.addEventListener("rejouer", function () { o.t = 0; o.p = -1; e.classList.remove("fini"); }); return o;
    });
    if (!P.length) return;
    window.addEventListener("resize", function () { P.forEach(function (o) { if (o.sc && o.sc.moved()) o.sc.layout(); }); });
    var last = 0;
    requestAnimationFrame(function tour(now) {
      requestAnimationFrame(tour);
      var dt = Math.min(.05, (now - last) / 1000), H = window.innerHeight; last = now;
      P.forEach(function (o) {
        var e = o.el, r = e.getBoundingClientRect(), vis = r.width > 0 && getComputedStyle(e).visibility !== "hidden" && r.bottom > 0 && r.top < H;
        if (!vis) { if (o.sc && (r.width === 0 || r.bottom < -2 * H || r.top > 3 * H || !o.scrub && (o.away = (o.away || 0) + dt) > 4)) { drop(o); o.away = 0; } return; }
        o.away = 0; ensure(o); if (!o.sc) return;
        if (o.sc.moved()) o.sc.layout();
        var was = o.p, on = o.on, goal;
        if (o.scrub) { goal = reduce ? 1 : Math.max(0, Math.min(1, -(r.top - 52) / Math.max(1, r.height - H))); o.on = Math.min(1, o.on + dt / 1.1); if (o.p < 0) o.p = goal; var d = goal - o.p; o.p = Math.abs(d) < .0004 ? goal : o.p + d * (1 - Math.exp(-dt * 11)); }
        else { if (r.top < H * .72 && r.bottom > H * .28) o.t += dt; o.on = Math.min(1, o.t / .8); var x = Math.max(0, Math.min(1, (o.t - .5) / 5.2)); o.p = reduce ? 1 : x; if (reduce) o.on = 1; }
        if (o.p !== was || o.on !== on || o.sc.dirty) {
          o.sc.draw(o.p, o.on);
          if (o.pts.length && o.p > .7) { o.pts.forEach(function (q) { var a = o.sc.at(+q.getAttribute("data-x"), +q.getAttribute("data-y"), .4); q.style.transform = "translate(" + a[0].toFixed(1) + "px," + a[1].toFixed(1) + "px)"; }); e.classList.toggle("fini", o.p > .99); }
        }
      });
    });
    window.PLANS.st = P;
  }
})();
