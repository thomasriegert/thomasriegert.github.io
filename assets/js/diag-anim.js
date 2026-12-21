/* It's about space! — diagrammes animés (5 étapes).
   creerDiagramme(hote, D, opts) -> { rendre(t), duree, etapes }
   Coordonnées : celles du dessin (px à 300 dpi), recalées sur le diagramme 4. */
function creerDiagramme(hote, D, opts) {
  opts = opts || {};
  var NS = 'http://www.w3.org/2000/svg';
  var uid = 'dg' + Math.random().toString(36).slice(2, 7);
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var pr = function (t, a, b) { return cl((t - a) / (b - a)); };
  var ez = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var eo = function (x) { return 1 - Math.pow(1 - x, 3); };
  var lerp = function (a, b, e) { return a + (b - a) * e; };
  var ENCRE = '#151514', ROUGE = '#e2001a', GRIS_C = '#ececec', GRIS_F = '#d1d1d1';

  var ETAPES = [
    { t: 0, fr: 'Collier de salles de bains', en: 'A necklace of bathrooms' },
    { t: 3.6, fr: 'Le collier se segmente et génère des espaces communs', en: 'The necklace folds, generating common spaces below' },
    { t: 9.6, fr: 'Les murs se prolongent jusqu’à toucher la façade', en: 'Walls extend to meet the façade at right angles' },
    { t: 15.2, fr: 'L’appartement est mis en miroir selon quatre axes', en: 'The flat is mirrored along four axes' },
    { t: 26.2, fr: 'Des plateformes relient les deux espaces communs', en: 'Platforms join the two common spaces into one' }
  ];
  var DUREE = 37.6, HV = opts.carre ? 1200 : 900;

  var svg = el('svg', { viewBox: '0 0 1200 ' + HV, 'class': 'diag-anim', role: 'img', 'aria-label': 'Diagrammes animés' }, hote);
  var defs = el('defs', {}, svg);
  var clip = el('clipPath', { id: uid + 'c' }, defs); el('rect', { x: 0, y: 0, width: 1200, height: HV }, clip);
  var scene = el('g', { 'clip-path': 'url(#' + uid + 'c)' }, svg);
  var cam = el('g', {}, scene);

  /* ---------- géométrie 1 → 2 ---------- */
  var Y1 = 2236;
  var Z2 = D.zig, N = Z2.length;
  var Z1 = Z2.map(function (p) { return [p[0], Y1]; });
  var b2 = D.b2.slice().sort(function (a, b) { return a[0] - b[0]; });
  var b1x = D.b1x.slice().sort(function (a, b) { return a - b; });
  function segInfo(Z, s) {
    var a = Z[s], b = Z[s + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    var ux = dx / L, uy = dy / L; return { o: a, u: [ux, uy], n: [uy, -ux], th: Math.atan2(dy, dx) };
  }
  function distSeg(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], t = cl(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  var BOITES = b2.map(function (b, i) {
    var c = [b[0], b[1]], best = 0, bd = 1e9;
    for (var s = 0; s < N - 1; s++) {
      var gi = segInfo(Z2, s), vv = (c[0] - gi.o[0]) * gi.n[0] + (c[1] - gi.o[1]) * gi.n[1];
      var d = distSeg(c, Z2[s], Z2[s + 1]) + (vv < 0 ? 1000 : 0);
      if (d < bd) { bd = d; best = s; }
    }
    var g2 = segInfo(Z2, best), g1 = segInfo(Z1, best);
    var rx = c[0] - g2.o[0], ry = c[1] - g2.o[1];
    var rel = b[4] - g2.th; rel = ((rel % Math.PI) + Math.PI) % Math.PI;
    var c1 = [b1x[i], Y1 - 45.3];
    return {
      s: best,
      u1: (c1[0] - g1.o[0]), v1: 45.3, r1: Math.PI / 2, L1: 90.6, S1: 57,
      u2: rx * g2.u[0] + ry * g2.u[1], v2: rx * g2.n[0] + ry * g2.n[1], r2: rel, L2: b[2], S2: b[3]
    };
  });
  function etat12(e, croissance) {
    var Z = Z1.map(function (p, i) { return [lerp(p[0], Z2[i][0], e), lerp(p[1], Z2[i][1], e)]; });
    var rects = BOITES.map(function (b, i) {
      var g = segInfo(Z, b.s), k = croissance ? croissance(i) : 1;
      var u = lerp(b.u1, b.u2, e), v = lerp(b.v1, b.v2, e), r = lerp(b.r1, b.r2, e);
      var L = lerp(b.L1, b.L2, e), S = lerp(b.S1, b.S2, e);
      if (k < 1) { L *= k; v *= k; }
      var cx = g.o[0] + g.u[0] * u + g.n[0] * v, cy = g.o[1] + g.u[1] * u + g.n[1] * v;
      var ph = g.th + r, ax = Math.cos(ph) * L / 2, ay = Math.sin(ph) * L / 2, bx = -Math.sin(ph) * S / 2, by = Math.cos(ph) * S / 2;
      return [[cx + ax + bx, cy + ay + by], [cx + ax - bx, cy + ay - by], [cx - ax - bx, cy - ay - by], [cx - ax + bx, cy - ay + by]];
    });
    return { Z: Z, rects: rects };
  }
  var pts = function (P) { return P.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };

  /* ---------- calques ---------- */
  var gFonds = el('g', {}, cam);
  var cPoche = el('clipPath', { id: uid + 'p' }, defs), rPoche = el('rect', { x: 1200, y: 2160, width: 1100, height: 0 }, cPoche);
  var poche = el('polygon', { fill: GRIS_C, 'clip-path': 'url(#' + uid + 'p)' }, gFonds);
  poche.setAttribute('points', pts(Z2.concat([[2222.8, 2347], [1278, 2347]])));
  var rClairs = [];
  var clairs = D.light.map(function (p, i) {
    var c = el('clipPath', { id: uid + 'l' + i }, defs); rClairs.push(el('rect', { x: p.bb[0] - 5, y: p.bb[1] - 5, width: p.bb[2] - p.bb[0] + 10, height: 0 }, c));
    return el('path', { d: p.d, fill: GRIS_C, 'clip-path': 'url(#' + uid + 'l' + i + ')' }, gFonds);
  });
  var foncés = D.dark.map(function (p) { return el('path', { d: p.d, fill: GRIS_F, transform: 'scale(0)' }, gFonds); });

  function lignes(S, attrs, p) { var g = el('g', attrs, p); S.forEach(function (s) { el('line', { x1: s[0], y1: s[1], x2: s[2], y2: s[3] }, g); }); return g; }
  var fin = { stroke: ENCRE, 'stroke-width': 1.4, fill: 'none' };
  var gThin3 = lignes(D.thin3, fin, cam), gThin4 = lignes(D.thin4, fin, cam), gThin5 = lignes(D.thin5, fin, cam);
  var gGrille = lignes(D.med3, { stroke: ENCRE, 'stroke-width': 1.5 }, cam);
  // séparateurs : tirets ordonnés du haut vers le bas
  function tirets(g) { return Array.prototype.slice.call(g.childNodes).map(function (l) { var x1 = +l.getAttribute('x1'), y1 = +l.getAttribute('y1'), x2 = +l.getAttribute('x2'), y2 = +l.getAttribute('y2'); return { e: l, y: Math.min(y1, y2), r: Math.hypot((x1 + x2) / 2 - 1750, (y1 + y2) / 2 - 2462) }; }); }
  var tirets3 = tirets(gThin3), tirets4 = tirets(gThin4), tirets5 = tirets(gThin5);
  function montrerSi(L, f) { L.forEach(function (d) { var v = f(d); if (d.v !== v) { d.v = v; d.e.style.display = v ? '' : 'none'; } }); }
  var tics = tirets(gGrille);

  // cadre (façade, murs extérieurs, fond)
  var cadre = el('g', { stroke: ENCRE, 'stroke-width': 3, 'stroke-linecap': 'square', fill: 'none' }, cam);
  var YF = 2013.8, YB = 2919.2, XG = 1278, XD = 2222.8;
  var facade = el('line', {}, cadre), murG = el('line', {}, cadre), murD = el('line', {}, cadre), fond = el('line', {}, cadre);

  // collier paramétrique (étapes 1-2)
  var gParam = el('g', { stroke: ENCRE, 'stroke-width': 9, fill: 'none', 'stroke-linejoin': 'miter', 'stroke-miterlimit': 6 }, cam);
  var pZig = el('polyline', {}, gParam);
  var pBox = BOITES.map(function () { return el('polygon', {}, gParam); });

  // masque pour le dessin exact de l'appartement du haut
  var masque = el('mask', { id: uid + 'm', maskUnits: 'userSpaceOnUse', x: 1100, y: 1800, width: 1400, height: 1400 }, defs);
  el('rect', { x: 1100, y: 1800, width: 1400, height: 1400, fill: 'black' }, masque);
  var mParam = el('g', { stroke: 'white', 'stroke-width': 13, fill: 'none', 'stroke-linejoin': 'miter', 'stroke-miterlimit': 6 }, masque);
  var fin2 = etat12(1);
  el('polyline', { points: pts(fin2.Z) }, mParam);
  fin2.rects.forEach(function (r) { el('polygon', { points: pts(r) }, mParam); });
  var balayage = el('rect', { x: 1100, y: 2400, width: 1400, height: 0, fill: 'white' }, masque);

  var P4 = D.P4.map(function (p) { return p; });
  var haut = P4.filter(function (p) { return p.bb[3] < 2316; });
  var bas = P4.filter(function (p) { return p.bb[1] > 2620 && (p.bb[2] - p.bb[0]) > 80 && (p.bb[3] - p.bb[1]) > 80; });
  var milieu = P4.filter(function (p) { return haut.indexOf(p) < 0 && bas.indexOf(p) < 0; });

  var gHaut = el('g', { mask: 'url(#' + uid + 'm)', fill: ENCRE }, cam);
  haut.forEach(function (p) { el('path', { d: p.d, 'fill-rule': 'evenodd' }, gHaut); });
  var gBas = el('g', { fill: ENCRE }, cam);
  bas.forEach(function (p) { el('path', { d: p.d, 'fill-rule': 'evenodd' }, gBas); });
  el('rect', { x: 1384.2, y: 2818, width: 3, height: 101 }, gBas); el('rect', { x: 1390.2, y: 2818, width: 3, height: 101 }, gBas);

  // axes rouges
  var AX = D.axes.map(function (a) { return { x1: a[0], y1: a[1], x2: a[2], y2: a[3] }; });
  // pièces du milieu : chacune se retourne autour de l'axe le plus proche
  function centreD(d) { var n = d.match(/-?\d+(\.\d+)?/g).map(Number), sx = 0, sy = 0, k = 0; for (var i = 0; i + 1 < n.length; i += 2) { sx += n[i]; sy += n[i + 1]; k++; } return [sx / k, sy / k]; }
  function distLigne(p, a) { var dx = a.x2 - a.x1, dy = a.y2 - a.y1, L = Math.hypot(dx, dy); return Math.abs((p[0] - a.x1) * dy - (p[1] - a.y1) * dx) / L; }
  var pieces = milieu.map(function (p) { return { d: p.d, c: p.c }; });
  pieces.forEach(function (p) {
    var best = 0, bd = 1e9; AX.forEach(function (a, i) { var d = distLigne(p.c, a); if (d < bd) { bd = d; best = i; } });
    p.ax = AX[best]; p.surAxe = bd < 12;
    p.g = el('g', { fill: ENCRE }, cam); el('path', { d: p.d, 'fill-rule': 'evenodd' }, p.g);
  });
  pieces.sort(function (a, b) { return Math.hypot(a.c[0] - 1750, a.c[1] - 2462) - Math.hypot(b.c[0] - 1750, b.c[1] - 2462); });

  // repères d'angle droit (étape 3)
  var gMarques = el('g', { stroke: ROUGE, 'stroke-width': 3, fill: 'none' }, cam);
  var R3 = D.red3, marques = [];
  for (var i = 0; i < R3.length; i++) for (var j = i + 1; j < R3.length; j++) {
    var a = R3[i], b = R3[j], coin = null;
    if (Math.hypot(a[2] - b[0], a[3] - b[1]) < 1) coin = [a[2], a[3]];
    else if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1) coin = [a[0], a[1]];
    else if (Math.hypot(a[2] - b[2], a[3] - b[3]) < 1) coin = [a[2], a[3]];
    else if (Math.hypot(a[0] - b[2], a[1] - b[3]) < 1) coin = [a[0], a[1]];
    if (coin) {
      var bout = function (s) { return Math.hypot(s[0] - coin[0], s[1] - coin[1]) < 1 ? [s[2], s[3]] : [s[0], s[1]]; };
      var g = el('g', {}, gMarques), pa = bout(a), pb = bout(b);
      el('polyline', { points: pts([pa, coin, pb]) }, g);
      marques.push({ g: g, c: coin });
    }
  }
  marques.sort(function (a, b) { return a.c[0] - b.c[0]; });

  var gAxes = el('g', { stroke: ROUGE, 'stroke-width': 3, 'stroke-dasharray': '38 9 5 9', fill: 'none' }, cam);
  var lAxes = AX.map(function () { return el('line', {}, gAxes); });

  // étiquettes
  var gLab = el('g', { 'font-family': 'Arial, Helvetica, sans-serif', 'font-size': 27, fill: ENCRE, 'text-anchor': 'middle' }, cam);
  var labZ = [[1317, 2296.7]].concat(D.lab3.map(function (l) { return [l[0], l[1]]; })).sort(function (a, b) { return a[0] - b[0]; });
  var tZones = labZ.map(function (p, i) { var t = el('text', { x: p[0], y: p[1] + 8, opacity: 0 }, gLab); t.textContent = 'zone ' + (i + 1); return t; });
  var labS = [[1418, 2468], [1730, 2560], [2060, 2470]];
  var tShared = labS.map(function (p, i) { var t = el('text', { x: p[0], y: p[1] + 8, opacity: 0 }, gLab); t.textContent = 'Shared zone ' + (i + 1); return t; });

  // légende d'étape
  var gLeg = el('g', { 'font-family': "'Hanken Grotesk', system-ui, sans-serif" }, svg);
  if (opts.legende === false) gLeg.style.display = 'none';
  var lNum = el('text', { x: 40, y: 58, 'font-size': 15, fill: '#6d6c68', 'letter-spacing': '1.5' }, gLeg);
  var lFr = el('text', { x: 40, y: 92, 'font-size': 26, fill: ENCRE }, gLeg);
  var lEn = el('text', { x: 40, y: 122, 'font-size': 19, fill: '#6d6c68', 'font-style': 'italic' }, gLeg);

  function setL(l, x1, y1, x2, y2) { l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); }
  function op(e, v) { e.setAttribute('opacity', v.toFixed(3)); }
  function retourne(ax, s) {
    var dx = ax.x2 - ax.x1, dy = ax.y2 - ax.y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, k = s - 1;
    var a = 1 + k * nx * nx, b = k * nx * ny, d = 1 + k * ny * ny;
    var tx = ax.x1 - (a * ax.x1 + b * ax.y1), ty = ax.y1 - (b * ax.x1 + d * ax.y1);
    return 'matrix(' + [a, b, b, d, tx, ty].map(function (v) { return v.toFixed(4); }).join(' ') + ')';
  }
  function camera(t) {
    var A = { x: 1750, y: 2232, s: 1.12 }, B = { x: 1750, y: 2168, s: 1.12 }, C = { x: 1750, y: 2466, s: opts.carre ? 1.1 : 0.8 };
    var e1 = ez(pr(t, 9.8, 11.6)), e2 = ez(pr(t, 15.2, 17.2));
    var x = lerp(lerp(A.x, B.x, e1), C.x, e2), y = lerp(lerp(A.y, B.y, e1), C.y, e2), s = lerp(lerp(A.s, B.s, e1), C.s, e2);
    cam.setAttribute('transform', 'translate(' + (600 - x * s).toFixed(2) + ' ' + (HV / 2 - y * s).toFixed(2) + ') scale(' + s.toFixed(4) + ')');
  }
  var etapeAff = -1;
  function legende(t) {
    var k = 0; for (var i = 0; i < ETAPES.length; i++) if (t >= ETAPES[i].t) k = i;
    if (k !== etapeAff) { etapeAff = k; if (opts.surEtape) opts.surEtape(k, ETAPES[k]); lNum.textContent = (k + 1) + ' / 5'; lFr.textContent = ETAPES[k].fr; lEn.textContent = ETAPES[k].en; }

  }

  function rendre(t) {
    t = ((t % DUREE) + DUREE) % DUREE;
    camera(t); legende(t);

    /* étape 1-2 : collier */
    var trace = eo(pr(t, 0.15, 1.2));
    var morph = ez(pr(t, 3.8, 6.4));
    var st = etat12(morph, function (i) { return eo(pr(t, 0.7 + i * 0.13, 1.25 + i * 0.13)); });
    var Zs = st.Z, xmax = lerp(XG, XD, trace), Zc = [Zs[0]];
    for (var s = 1; s < Zs.length; s++) { if (Zs[s][0] <= xmax) Zc.push(Zs[s]); else { var a = Zs[s - 1], b = Zs[s], f = (xmax - a[0]) / (b[0] - a[0]); Zc.push([xmax, lerp(a[1], b[1], f)]); break; } }
    pZig.setAttribute('points', pts(Zc));
    st.rects.forEach(function (r, i) { pBox[i].setAttribute('points', pts(r)); op(pBox[i], t >= 0.7 + i * 0.13 ? 1 : 0); });
    var bascule = t >= 9.7 ? 1 : 0;
    op(gParam, 1 - bascule);
    rPoche.setAttribute('height', (200 * Math.min(ez(pr(t, 6.3, 7.4)), 1 - ez(pr(t, 9.7, 10.3)))).toFixed(1));
    // séparateurs et zones
    var sep = pr(t, 6.4, 7.6);
    montrerSi(tirets3, function (d) { return sep > 0 && sep >= pr(d.y, 2270, 2350); });
    tZones.forEach(function (z, i) { op(z, t >= 7.0 + i * 0.14 && t < 15.2 ? 1 : 0); });

    /* étape 3 : façade et prolongement des murs */
    op(gHaut, bascule);
    var fa = ez(pr(t, 10.2, 11.2));
    setL(facade, XG, YF, lerp(XG, XD, fa), YF); op(facade, fa > 0 ? 1 : 0);
    var mv = ez(pr(t, 10.7, 11.4)), mv2 = ez(pr(t, 16.4, 17.3));
    var yM = lerp(YF, 2347, mv), yM2 = lerp(yM, YB, mv2);
    setL(murG, XG, YF, XG, yM2); setL(murD, XD, YF, XD, yM2); op(murG, mv > 0 ? 1 : 0); op(murD, mv > 0 ? 1 : 0);
    var fo = ez(pr(t, 17.1, 17.8)); setL(fond, XG, YB, lerp(XG, XD, fo), YB); op(fond, fo > 0 ? 1 : 0);
    var gr = ez(pr(t, 10.4, 11.3));
    montrerSi(tics, function (d) { return t < 15.2 && gr > 0 && gr >= pr(d.y, 1914, 1996); });
    var ys = lerp(2322, 2000, ez(pr(t, 11.5, 13.6)));
    if (t < 9.7) ys = 2400;
    balayage.setAttribute('y', ys.toFixed(1)); balayage.setAttribute('height', (2400 - ys).toFixed(1));
    marques.forEach(function (m, i) {
      var t0 = m.c[1] > 2100 ? lerp(11.5, 13.6, (2322 - m.c[1]) / 322) + 0.1 : 13.6 + i * 0.07;
      var k = Math.min(eo(pr(t, t0, t0 + 0.35)), 1 - ez(pr(t, 15.2, 15.6)));
      op(m.g, k > 0.001 ? 1 : 0);
      m.g.setAttribute('transform', 'translate(' + m.c[0] + ' ' + m.c[1] + ') scale(' + k.toFixed(3) + ') translate(' + (-m.c[0]) + ' ' + (-m.c[1]) + ')');
    });

    /* étape 4 : axes et miroir */
    lAxes.forEach(function (l, i) {
      var a = AX[i], p = ez(pr(t, 17.6 + i * 0.4, 18.5 + i * 0.4));
      setL(l, a.x1, a.y1, lerp(a.x1, a.x2, p), lerp(a.y1, a.y2, p)); op(l, p > 0 ? 1 : 0);
    });
    var ret = ez(pr(t, 26.2, 27.0));
    if (ret > 0) lAxes.forEach(function (l, i) { var a = AX[i]; setL(l, a.x1, a.y1, lerp(a.x2, a.x1, ret), lerp(a.y2, a.y1, ret)); op(l, ret < 1 ? 1 : 0); });
    var pm = ez(pr(t, 19.9, 21.8)), sM = lerp(0, 1, pm);
    var ym = (AX[0].y1 + AX[1].y1) / 2;
    gBas.setAttribute('transform', 'translate(0 ' + ym + ') scale(1 ' + (Math.abs(sM) < 0.002 ? 0.002 : sM).toFixed(4) + ') translate(0 ' + (-ym) + ')');
    op(gBas, pm > 0 ? 1 : 0);
    pieces.forEach(function (p, i) {
      var t0 = 21.6 + i * 0.14, q = ez(pr(t, t0, t0 + 1.0));
      var s = lerp(0, 1, q);
      if (Math.abs(s) < 0.002) s = 0.002;
      p.g.setAttribute('transform', retourne(p.ax, s)); op(p.g, q > 0 ? 1 : 0);
    });
    var r4 = lerp(0, 760, eo(pr(t, 22.6, 24.2)));
    montrerSi(tirets4, function (d) { return t >= 22.6 && d.r <= r4; });

    /* étape 5 : espaces communs et plateformes */
    var c1 = eo(pr(t, 26.8, 27.8)), c2 = eo(pr(t, 27.4, 28.4)), uni = Math.min(ez(pr(t, 31.2, 32.0)), 1 - ez(pr(t, 33.4, 34.2)));
    var gc = Math.round(lerp(236, 209, uni)), col = 'rgb(' + gc + ',' + gc + ',' + gc + ')';
    clairs.forEach(function (c, i) {
      var b = D.light[i].bb, h = (b[3] - b[1] + 10) * (i === 0 ? c1 : c2), r = rClairs[i];
      r.setAttribute('height', h.toFixed(1)); r.setAttribute('y', (i === 0 ? b[1] - 5 : b[3] + 5 - h).toFixed(1));
      c.setAttribute('fill', col);
    });
    var r5 = lerp(0, 760, eo(pr(t, 27.9, 29.0)));
    montrerSi(tirets5, function (d) { return t >= 27.9 && d.r <= r5; });
    foncés.forEach(function (f, i) {
      var c = D.dark[i].c, q = eo(pr(t, 28.6 + i * 0.3, 29.6 + i * 0.3)), k = Math.max(q, 0.0001); f.setAttribute('transform', 'translate(' + c[0] + ' ' + c[1] + ') scale(' + k.toFixed(3) + ') translate(' + (-c[0]) + ' ' + (-c[1]) + ')');
    });
    tShared.forEach(function (z, i) { op(z, t >= 29.6 + i * 0.3 ? 1 : 0); });
  }
  rendre(0);
  return { rendre: rendre, duree: DUREE, etapes: ETAPES, svg: svg };
}
if (typeof module !== 'undefined') module.exports = creerDiagramme;
