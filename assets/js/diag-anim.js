/* It's about space! — diagrammes animés, du collier de salles de bains au plan masse.
   creerDiagramme(hote, D, opts) -> { rendre(t), duree, taille() }
   opts : planImg (url du plan masse), cible() -> {x, y, w, h} de l'image du plan masse dans l'hôte (px),
          fin() appelée une fois la dernière image atteinte.
   Monde : coordonnées du dessin (px à 300 dpi), recalées sur le diagramme 4. Aucun fondu : tout se dessine,
   se déplie, grandit ou apparaît d'un coup. */
function creerDiagramme(hote, D, opts) {
  opts = opts || {};
  var NS = 'http://www.w3.org/2000/svg', XL = 'http://www.w3.org/1999/xlink';
  var uid = 'dg' + Math.random().toString(36).slice(2, 7);
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var pr = function (t, a, b) { return cl((t - a) / (b - a)); };
  var ez = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var eo = function (x) { return 1 - Math.pow(1 - x, 3); };
  var lerp = function (a, b, e) { return a + (b - a) * e; };
  var ENCRE = '#151514', ROUGE = '#e2001a', GRIS_C = '#ececec', GRIS_F = '#d1d1d1';
  var F = function (v) { return (+v).toFixed(2); };

  /* ---------- calendrier (secondes) ---------- */
  var T = {
    hachures: 3.0,                       // les rayures et « Salle de bains » s'en vont
    glisse: [3.4, 5.0],                  // les salles de bains basculent et glissent le long du bras
    plie: [5.1, 8.1],                    // le bras se plie, articulation par articulation
    poche: [8.4, 9.5], tirets: [8.5, 9.6], zones: 9.0,
    e3: 11.4,                            // étape 3
    facade: [11.6, 12.5], cotes: [12.2, 12.8], pivot: [12.9, 13.6], balaye: [13.8, 15.9],
    e4: 17.4,                            // étape 4
    murs4: [18.6, 19.5], fond: [19.4, 20.0], axes: 19.9, retrait: [21.6, 22.2], deplie: [22.3, 24.2], pieces: 24.0,
    e5: 29.6,                            // étape 5
    clairs: [30.3, 31.4, 30.9, 32.0], fonces: 32.2, etiq: 33.1, uni: [34.4, 35.2, 36.4, 37.2],
    e6: 38.6,                            // étape 6
    tourne: [38.8, 40.4], glisseG: [40.6, 41.7], miroir: [41.9, 43.4],
    e7: 44.2,                            // étape 7
    zoom: [44.3, 48.6], ville: [44.4, 47.6], noir: [45.4, 46.3], bascule: 48.6, fin: 49.6
  };
  var DUREE = T.fin + 0.01;

  var svg = el('svg', { 'class': 'diag-anim-dessin', role: 'img', 'aria-label': opts.titre || 'Diagrammes', preserveAspectRatio: 'xMidYMid meet' }, hote);
  svg.style.display = 'block'; svg.style.width = '100%'; svg.style.height = '100%'; svg.style.overflow = 'hidden';
  var defs = el('defs', {}, svg);
  var cam = el('g', {}, svg);
  var W = 1200, H = 900;

  /* ---------- plan masse (étape 7), en dessous de tout ---------- */
  var PL = D.plan, ALPHA = Math.atan2(2, 3);                 // les deux carrés du plan sont tournés de 33,7°
  var Cs = [(1278 + 2222.8) / 2, (2013.8 + 2919.2) / 2];      // centre du carré du diagramme 4
  var LX = 2222.8 - 1278, LY = 2919.2 - 2013.8;              // côtés du carré
  var Pm = [(PL.P1[0] + PL.P2[0]) / 2, (PL.P1[1] + PL.P2[1]) / 2];
  var Kp = (59.35 / LY + 67.1 / LX) / 2;                     // px du plan par unité du dessin
  var dPaire = Math.hypot(PL.P2[0] - PL.P1[0], PL.P2[1] - PL.P1[1]) / Kp;  // entre les centres des deux carrés
  var DX = dPaire / 2;                                       // décalage vers la gauche (étape 6)
  var gVille = el('g', { transform: 'translate(' + F(Cs[0]) + ' ' + F(Cs[1]) + ') rotate(' + F(-ALPHA * 180 / Math.PI) + ') scale(' + (1 / Kp).toFixed(5) + ') translate(' + F(-Pm[0]) + ' ' + F(-Pm[1]) + ')' }, cam);
  var cVille = el('clipPath', { id: uid + 'v' }, defs), rond = el('circle', { cx: Pm[0], cy: Pm[1], r: 0 }, cVille);
  gVille.setAttribute('clip-path', 'url(#' + uid + 'v)');
  var imgPlan = null;
  if (opts.planImg) { imgPlan = el('image', { x: 0, y: 0, width: PL.W, height: PL.H, preserveAspectRatio: 'none' }, gVille); imgPlan.setAttribute('href', opts.planImg); imgPlan.setAttributeNS(XL, 'href', opts.planImg); }
  var gVilleVec = el('g', {}, gVille);
  el('rect', { x: 0, y: 0, width: PL.W, height: PL.H, fill: '#fff' }, gVilleVec);
  el('path', { d: PL.routes, fill: 'none', stroke: '#cfcfcf', 'stroke-width': 0.9, 'vector-effect': 'non-scaling-stroke' }, gVilleVec);
  el('path', { d: PL.bat, fill: '#bababa', 'fill-rule': 'evenodd', stroke: '#bababa', 'stroke-width': 0.6, 'vector-effect': 'non-scaling-stroke' }, gVilleVec);

  /* ---------- le dessin (étapes 1 à 6) ---------- */
  var gPlan = el('g', { id: uid + 'plan' }, cam);
  var fondBlanc = el('rect', { x: 1278, y: 2013.8, width: LX, height: LY, fill: '#fff' }, gPlan);
  var gFonds = el('g', {}, gPlan);

  /* bras articulé (étapes 1-2) */
  var Z2 = D.zig, N = Z2.length, ANC = 4;                    // le segment 4 (horizontal) reste en place
  var seg2 = []; for (var i = 0; i < N - 1; i++) { var a = Z2[i], b = Z2[i + 1]; seg2.push({ L: Math.hypot(b[0] - a[0], b[1] - a[1]), th: Math.atan2(b[1] - a[1], b[0] - a[0]) }); }
  var relJ = [];                                             // angle de chaque articulation, vers l'extérieur
  for (i = 0; i < N - 1; i++) {
    if (i === ANC) { relJ.push(0); continue; }
    var r = i > ANC ? seg2[i].th - seg2[i - 1].th : seg2[i].th - seg2[i + 1].th;
    while (r > Math.PI) r -= 2 * Math.PI; while (r < -Math.PI) r += 2 * Math.PI; relJ.push(r);
  }
  function chaine(eJ) {                                      // eJ(i) : avancement de l'articulation i (0 à 1)
    var th = []; th[ANC] = 0;
    for (var i = ANC + 1; i < N - 1; i++) th[i] = th[i - 1] + relJ[i] * eJ(i);
    for (i = ANC - 1; i >= 0; i--) th[i] = th[i + 1] + relJ[i] * eJ(i);
    var P = []; P[ANC] = Z2[ANC].slice(); P[ANC + 1] = Z2[ANC + 1].slice();
    for (i = ANC + 2; i < N; i++) P[i] = [P[i - 1][0] + seg2[i - 1].L * Math.cos(th[i - 1]), P[i - 1][1] + seg2[i - 1].L * Math.sin(th[i - 1])];
    for (i = ANC - 1; i >= 0; i--) P[i] = [P[i + 1][0] - seg2[i].L * Math.cos(th[i]), P[i + 1][1] - seg2[i].L * Math.sin(th[i])];
    return { P: P, th: th };
  }
  var Y0 = Z2[ANC][1];
  var deplie = chaine(function () { return 0; }).P;          // le bras tendu (étape 1)
  var b2 = D.b2.slice().sort(function (a, b) { return a[0] - b[0]; });
  var BOITES = b2.map(function (b) {
    var c = [b[0], b[1]], best = 0, bd = 1e9;
    for (var s = 0; s < N - 1; s++) {
      var o = Z2[s], ux = Math.cos(seg2[s].th), uy = Math.sin(seg2[s].th), nx = uy, ny = -ux;
      var rx = c[0] - o[0], ry = c[1] - o[1], u = rx * ux + ry * uy, v = rx * nx + ry * ny;
      var tt = cl(u / seg2[s].L), d = Math.hypot(rx - ux * tt * seg2[s].L, ry - uy * tt * seg2[s].L) + (v < 0 ? 1000 : 0);
      if (d < bd) { bd = d; best = s; var bu = u, bv = v; }
    }
    var rel = b[4] - seg2[best].th; rel = ((rel % Math.PI) + Math.PI) % Math.PI;
    return { s: best, u2: bu, v2: bv, r2: rel, L: b[2], S: b[3], xu: deplie[best][0] + bu };
  });
  var xm = BOITES.reduce(function (a, b) { return a + b.xu; }, 0) / BOITES.length, pas = 146;
  BOITES.forEach(function (b, i) {
    b.u1 = xm + (i - (BOITES.length - 1) / 2) * pas - deplie[b.s][0];
    var r = b.r2; b.r1 = Math.PI / 2;
    // la boîte bascule du côté où elle glisse, comme un domino
    if (Math.abs(r - Math.PI / 2) < 0.2) b.r2v = r;
    else if (b.u2 > b.u1) b.r2v = r < Math.PI / 2 ? r + Math.PI : r;
    else b.r2v = r < Math.PI / 2 ? r : r - Math.PI;
    b.vFin = (b.L * Math.abs(Math.sin(b.r2v)) + b.S * Math.abs(Math.cos(b.r2v))) / 2;
  });
  function boite(P, th, b, e) {
    var s = b.s, o = P[s], ux = Math.cos(th[s]), uy = Math.sin(th[s]), nx = uy, ny = -ux;
    var u = lerp(b.u1, b.u2, e), r = lerp(b.r1, b.r2v, e);
    var v = (b.L * Math.abs(Math.sin(r)) + b.S * Math.abs(Math.cos(r))) / 2;  // posée sur le bras pendant la bascule
    v += (b.v2 - b.vFin) * e;
    var cx = o[0] + ux * u + nx * v, cy = o[1] + uy * u + ny * v, ph = th[s] + r;
    var ax = Math.cos(ph) * b.L / 2, ay = Math.sin(ph) * b.L / 2, bx = -Math.sin(ph) * b.S / 2, by = Math.cos(ph) * b.S / 2;
    return [[cx + ax + bx, cy + ay + by], [cx + ax - bx, cy + ay - by], [cx - ax - bx, cy - ay - by], [cx - ax + bx, cy - ay + by]];
  }
  var pts = function (P) { return P.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };

  /* fonds gris */
  var cPoche = el('clipPath', { id: uid + 'p' }, defs), rPoche = el('rect', { x: 1200, y: 2160, width: 1100, height: 0 }, cPoche);
  var poche = el('polygon', { fill: GRIS_C, 'clip-path': 'url(#' + uid + 'p)', points: pts(Z2.concat([[2222.8, 2347], [1278, 2347]])) }, gFonds);
  var rClairs = [], clairs = D.light.map(function (p, i) {
    var c = el('clipPath', { id: uid + 'l' + i }, defs); rClairs.push(el('rect', { x: p.bb[0] - 5, y: p.bb[1] - 5, width: p.bb[2] - p.bb[0] + 10, height: 0 }, c));
    return el('path', { d: p.d, fill: GRIS_C, 'clip-path': 'url(#' + uid + 'l' + i + ')' }, gFonds);
  });
  var fonces = D.dark.map(function (p) { return el('path', { d: p.d, fill: GRIS_F, transform: 'scale(0)' }, gFonds); });

  /* pointillés : chaque ligne se trace tiret par tiret */
  var gTirets = el('g', { stroke: ENCRE, 'stroke-width': 1.4, fill: 'none' }, gPlan);
  function ligne(l, garde) {
    var a = l.a, b = l.b, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return l.s.map(function (s, i) {
      var e = el('line', { x1: s[0], y1: s[1], x2: s[2], y2: s[3] }, gTirets); e.style.display = 'none';
      var m = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2];
      return { e: e, f: Math.hypot(m[0] - a[0], m[1] - a[1]) / L, k: garde ? garde[i] : 0, v: false };
    });
  }
  function voir(d, v) { if (d.v !== v) { d.v = v; d.e.style.display = v ? '' : 'none'; } }
  var L3 = D.L3.map(function (l) { var hautA = l.a[1] < l.b[1]; return { t: ligne(l, l.k), depuisA: hautA }; });
  var L4 = D.L4.map(function (l) { return { l: l, t: ligne(l, l.d) }; });
  var L5 = D.L5.map(function (l) { return { l: l, t: ligne(l) }; });

  /* traits du cadre et graduation de façade */
  var cadre = el('g', { stroke: ENCRE, 'stroke-width': 3, 'stroke-linecap': 'square', fill: 'none' }, gPlan);
  var YF = 2013.8, YB = 2919.2, XG = 1278, XD = 2222.8;
  var facade = el('line', {}, cadre), murG = el('line', {}, cadre), murD = el('line', {}, cadre), fond = el('line', {}, cadre);
  var gTics = el('g', { stroke: ENCRE, 'stroke-width': 1.5 }, gPlan);
  var tics = D.med3.map(function (s) { var e = el('line', { x1: s[0], y1: s[1], x2: s[2], y2: s[3] }, gTics); e.style.display = 'none'; return { e: e, y: Math.min(s[1], s[3]), v: false }; });

  /* bras paramétrique */
  var pat = el('pattern', { id: uid + 'h', patternUnits: 'userSpaceOnUse', width: 11, height: 11, patternTransform: 'rotate(45)' }, defs);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 11, stroke: ENCRE, 'stroke-width': 1.6 }, pat);
  var gBras = el('g', { stroke: ENCRE, 'stroke-width': 9, fill: 'none', 'stroke-linejoin': 'miter', 'stroke-miterlimit': 6 }, gPlan);
  var pZig = el('polyline', {}, gBras);
  var pBox = BOITES.map(function () { return el('polygon', {}, gBras); });
  var tSdb = el('text', { 'font-family': 'Arial, Helvetica, sans-serif', 'font-size': 27, fill: ENCRE, 'text-anchor': 'middle', x: xm, y: Y0 + 52 }, gPlan);
  tSdb.textContent = 'Salle de bains / Bathrooms';
  // coins des boîtes 1 et 8 posés sur les segments d'extrémité (pivots de l'étape 3)
  var fin2 = chaine(function () { return 1; });
  function coinSur(P, s, rects) {
    var a = P[s], b = P[s + 1], best = null, bd = 1e9;
    rects.forEach(function (R) { R.forEach(function (p) {
      var dx = b[0] - a[0], dy = b[1] - a[1], t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
      if (t < 0.05 || t > 0.95) return;
      var d = Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / Math.hypot(dx, dy); if (d < bd) { bd = d; best = p; }
    }); });
    return best;
  }
  var rectsFin = BOITES.map(function (b) { return boite(fin2.P, fin2.th, b, 1); });
  // pivots : le coin de la première et de la dernière salle de bains posé sur le segment d'extrémité (mesurés sur le diagramme 3)
  function coinPres(q) { var best = null, bd = 1e9; rectsFin.forEach(function (R) { R.forEach(function (p) { var d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = p; } }); }); return bd < 12 ? best : q; }
  var coinG = coinPres([1326.2, 2245.3]), coinD = coinPres([2161.1, 2206.3]);

  /* dessin exact (raster vectorisé) */
  var P4 = D.P4;
  var idxHaut = [], idxBas = [], idxMil = [];
  P4.forEach(function (p, i) {
    if (p.bb[3] < 2316) idxHaut.push(i);
    else if (p.bb[1] > 2620 && (p.bb[2] - p.bb[0]) > 80 && (p.bb[3] - p.bb[1]) > 80) idxBas.push(i);
    else idxMil.push(i);
  });
  var masque = el('mask', { id: uid + 'm', maskUnits: 'userSpaceOnUse', x: 1100, y: 1800, width: 1400, height: 1400 }, defs);
  el('rect', { x: 1100, y: 1800, width: 1400, height: 1400, fill: 'black' }, masque);
  var balayage = el('rect', { x: 1100, y: 2400, width: 1400, height: 0, fill: 'white' }, masque);
  var gHaut = el('g', { mask: 'url(#' + uid + 'm)', fill: ENCRE }, gPlan);
  idxHaut.forEach(function (i) { el('path', { d: P4[i].d, 'fill-rule': 'evenodd' }, gHaut); });
  var gBas = el('g', { fill: ENCRE }, gPlan);
  idxBas.forEach(function (i) { el('path', { d: P4[i].d, 'fill-rule': 'evenodd' }, gBas); });
  el('rect', { x: 1384.2, y: 2818, width: 9, height: 101.2 }, gBas);   // mur plein (dessiné creux dans l'original)

  /* axes de symétrie */
  var AX = D.axes.map(function (a) { return { x1: a[0], y1: a[1], x2: a[2], y2: a[3] }; });
  function distLigne(p, a) { var dx = a.x2 - a.x1, dy = a.y2 - a.y1; return Math.abs((p[0] - a.x1) * dy - (p[1] - a.y1) * dx) / Math.hypot(dx, dy); }
  var pieces = idxMil.map(function (i) {
    var p = P4[i], best = 0, bd = 1e9; AX.forEach(function (a, k) { var d = distLigne(p.c, a); if (d < bd) { bd = d; best = k; } });
    var g = el('g', { fill: ENCRE }, gPlan); el('path', { d: p.d, 'fill-rule': 'evenodd' }, g);
    return { i: i, c: p.c, ax: AX[best], g: g };
  });
  pieces.sort(function (a, b) { return Math.hypot(a.c[0] - 1750, a.c[1] - 2462) - Math.hypot(b.c[0] - 1750, b.c[1] - 2462); });
  var arrivee = {};                                           // moment où chaque forme est en place
  idxHaut.forEach(function (i) { arrivee[i] = 0; }); idxBas.forEach(function (i) { arrivee[i] = T.deplie[1]; });
  pieces.forEach(function (p, k) { p.t0 = T.pieces + k * 0.16; arrivee[p.i] = p.t0 + 0.9; });
  arrivee.f = 0;
  L4.forEach(function (o) {
    var ta = arrivee[o.l.oa], tb = arrivee[o.l.ob];
    o.t0 = Math.max(ta, tb, T.deplie[1] - 0.3) + 0.08; o.depuisA = ta <= tb;
    o.dur = Math.max(0.25, Math.hypot(o.l.b[0] - o.l.a[0], o.l.b[1] - o.l.a[1]) / 260);
  });
  L5.forEach(function (o) {
    var k = o.l.o; o.t0 = k[0] === 'l' ? (k[1] === '0' ? T.clairs[0] : T.clairs[2]) + 0.3 : T.fonces + (+k[1]) * 0.3 + 0.2; o.dur = 0.6;
  });

  /* repères d'angle droit (étape 3) */
  var gMarques = el('g', { stroke: ROUGE, 'stroke-width': 3, fill: 'none' }, gPlan);
  var R3 = D.red3, marques = [];
  for (i = 0; i < R3.length; i++) for (var j = i + 1; j < R3.length; j++) {
    var A = R3[i], B = R3[j], coin = null;
    [[2, 0], [0, 0], [2, 2], [0, 2]].forEach(function (q) { if (!coin && Math.hypot(A[q[0]] - B[q[1]], A[q[0] + 1] - B[q[1] + 1]) < 1) coin = [A[q[0]], A[q[0] + 1]]; });
    if (coin) {
      var bout = function (s) { return Math.hypot(s[0] - coin[0], s[1] - coin[1]) < 1 ? [s[2], s[3]] : [s[0], s[1]]; };
      var g = el('g', {}, gMarques); el('polyline', { points: pts([bout(A), coin, bout(B)]) }, g);
      marques.push({ g: g, c: coin });
    }
  }
  marques.sort(function (a, b) { return a.c[0] - b.c[0]; });

  var gAxes = el('g', { stroke: ROUGE, 'stroke-width': 3, 'stroke-dasharray': '38 9 5 9', fill: 'none' }, gPlan);
  var lAxes = AX.map(function () { return el('line', {}, gAxes); });

  var gLab = el('g', { 'font-family': 'Arial, Helvetica, sans-serif', 'font-size': 27, fill: ENCRE, 'text-anchor': 'middle' }, gPlan);
  var labZ = [[1317, 2296.7]].concat(D.lab3.map(function (l) { return [l[0], l[1]]; })).sort(function (a, b) { return a[0] - b[0]; });
  var tZones = labZ.map(function (p, i) { var t = el('text', { x: p[0], y: p[1] + 9 }, gLab); t.textContent = 'zone ' + (i + 1); return t; });
  var labS = [[1418, 2468], [1730, 2560], [2060, 2470]];
  var tShared = labS.map(function (p, i) { var t = el('text', { x: p[0], y: p[1] + 9 }, gLab); t.textContent = 'Shared zone ' + (i + 1); return t; });

  /* carrés noirs du plan masse */
  var cNoir = el('clipPath', { id: uid + 'n' }, defs), rNoir = el('rect', { x: 1270, y: 2005, width: LX + 16, height: 0 }, cNoir);
  el('rect', { x: XG - 1.5, y: YF - 1.5, width: LX + 3, height: LY + 3, fill: '#000', 'clip-path': 'url(#' + uid + 'n)' }, gPlan);

  /* le double, en miroir (étape 6) */
  var double = el('use', {}, cam);
  double.setAttribute('href', '#' + uid + 'plan'); double.setAttributeNS(XL, 'href', '#' + uid + 'plan');

  /* ---------- outils ---------- */
  function setL(l, x1, y1, x2, y2) { l.setAttribute('x1', F(x1)); l.setAttribute('y1', F(y1)); l.setAttribute('x2', F(x2)); l.setAttribute('y2', F(y2)); }
  function vis(e, v) { e.style.display = v ? '' : 'none'; }
  function tracer(lst, p, depuisA) { lst.forEach(function (d) { voir(d, p > 0 && (depuisA ? d.f : 1 - d.f) <= p); }); }
  function retourne(ax, s) {
    var dx = ax.x2 - ax.x1, dy = ax.y2 - ax.y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, k = s - 1;
    var a = 1 + k * nx * nx, b = k * nx * ny, d = 1 + k * ny * ny;
    return 'matrix(' + [a, b, b, d, ax.x1 - (a * ax.x1 + b * ax.y1), ax.y1 - (b * ax.x1 + d * ax.y1)].map(function (v) { return v.toFixed(4); }).join(' ') + ')';
  }

  /* ---------- caméra ---------- */
  function cadrage(r, marge) {                                // un rectangle du monde, cadré dans l'hôte
    var m = marge == null ? 0.07 : marge, s = Math.min(W * (1 - 2 * m) / (r[2] - r[0]), H * (1 - 2 * m) / (r[3] - r[1]));
    return { c: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], s: s, phi: 0 };
  }
  function interp(A, B, e) { return { c: [lerp(A.c[0], B.c[0], e), lerp(A.c[1], B.c[1], e)], s: Math.exp(lerp(Math.log(A.s), Math.log(B.s), e)), phi: lerp(A.phi, B.phi, e) }; }
  var K1, K2, K3, K4, K6;
  function cadrages() {
    K1 = cadrage([deplie[0][0] - 20, Y0 - 140, deplie[N - 1][0] + 20, Y0 + 90]);
    K2 = cadrage([1250, 2120, 2250, 2360]);
    K3 = cadrage([1250, 1900, 2250, 2360]);
    K4 = cadrage([1255, 1995, 2245, 2940], 0.05);
    var demi = (dPaire + LY) / 2;
    K6 = cadrage([Cs[0] - demi, Cs[1] - LX / 2, Cs[0] + demi, Cs[1] + LX / 2], 0.08);
  }
  function camFinale() {                                       // l'image du plan masse exactement à sa place
    var c = opts.cible ? opts.cible() : null;
    if (!c || !c.w) { var s0 = Math.min(W / PL.W, H / PL.H); c = { w: PL.W * s0, h: PL.H * s0 }; c.x = (W - c.w) / 2; c.y = (H - c.h) / 2; }
    var si = c.w / PL.W, s = si * Kp;
    return { s: s, phi: ALPHA, Q: [c.x + si * Pm[0], c.y + si * Pm[1]] };
  }
  function poserCam(c, s, phi) {
    cam.setAttribute('transform', 'translate(' + F(W / 2) + ' ' + F(H / 2) + ') rotate(' + (phi * 180 / Math.PI).toFixed(4) + ') scale(' + s.toFixed(6) + ') translate(' + F(-c[0]) + ' ' + F(-c[1]) + ')');
  }
  function camera(t) {
    if (t < T.zoom[0]) {
      var k = K1;
      k = interp(k, K2, ez(pr(t, T.plie[0] - 0.2, T.plie[1])));
      k = interp(k, K3, ez(pr(t, T.e3, T.e3 + 1.6)));
      k = interp(k, K4, ez(pr(t, T.e4, T.e4 + 2.0)));
      var rr = Math.PI / 2 * ez(pr(t, T.tourne[0], T.tourne[1]));
      k.s /= Math.abs(Math.cos(rr)) + Math.abs(Math.sin(rr));        // le carré reste entier pendant qu'il tourne
      k = interp(k, K6, ez(pr(t, T.glisseG[0] - 0.1, T.glisseG[1])));
      return poserCam(k.c, k.s, 0);
    }
    var f = camFinale(), e = ez(pr(t, T.zoom[0], T.zoom[1]));
    var s = Math.exp(lerp(Math.log(K6.s), Math.log(f.s), e)), phi = lerp(0, f.phi, e);
    var Q = [lerp(W / 2, f.Q[0], e), lerp(H / 2, f.Q[1], e)];
    var dx = (Q[0] - W / 2) / s, dy = (Q[1] - H / 2) / s, co = Math.cos(-phi), si = Math.sin(-phi);
    poserCam([Cs[0] - (co * dx - si * dy), Cs[1] - (si * dx + co * dy)], s, phi);
  }

  /* ---------- une image ---------- */
  var finie = false;
  function rendre(t) {
    t = Math.max(0, Math.min(t, DUREE - 0.005));
    camera(t);

    /* étapes 1 et 2 : le bras */
    var hach = t < T.hachures;
    vis(tSdb, hach);
    var eG = ez(pr(t, T.glisse[0], T.glisse[1]));
    var ch = chaine(function (i) { var d = Math.abs(i - ANC) - 1, a = T.plie[0] + d * 0.42; return ez(pr(t, a, a + 1.5)); });
    var P = ch.P.map(function (p) { return p.slice(); });
    // étape 3 : les segments d'extrémité pivotent jusqu'aux murs
    var pv = ez(pr(t, T.pivot[0], T.pivot[1])), ligneP = P;
    if (pv > 0 && coinG && coinD) {
      var g0 = [XG, lerp(P[0][1], coinG[1], pv)], d0 = [XD, lerp(P[N - 1][1], coinD[1], pv)];
      ligneP = [g0, coinG.slice()].concat(P.slice(1, N - 1)).concat([coinD.slice(), d0]);
    }
    pZig.setAttribute('points', pts(ligneP));
    BOITES.forEach(function (b, i) {
      pBox[i].setAttribute('points', pts(boite(P, ch.th, b, eG)));
      pBox[i].setAttribute('fill', hach ? 'url(#' + uid + 'h)' : 'none');
    });
    rPoche.setAttribute('height', F(200 * Math.min(ez(pr(t, T.poche[0], T.poche[1])), 1 - ez(pr(t, T.e3, T.e3 + 0.6)))));
    var sep = pr(t, T.tirets[0], T.tirets[1]), ret = ez(pr(t, T.retrait[0], T.retrait[1]));
    L3.forEach(function (o) {
      o.t.forEach(function (d) { var f = o.depuisA ? d.f : 1 - d.f; voir(d, sep > 0 && f <= sep && (d.k || f <= 1 - ret)); });
    });
    tZones.forEach(function (z, i) { vis(z, t >= T.zones + i * 0.14 && t < T.e4); });

    /* étape 3 : façade, murs prolongés */
    var fa = ez(pr(t, T.facade[0], T.facade[1]));
    setL(facade, XG, YF, lerp(XG, XD, fa), YF); vis(facade, fa > 0);
    var mv = ez(pr(t, T.cotes[0], T.cotes[1])), mv2 = ez(pr(t, T.murs4[0], T.murs4[1]));
    var yM = lerp(lerp(YF, 2347, mv), YB, mv2);
    setL(murG, XG, YF, XG, yM); setL(murD, XD, YF, XD, yM); vis(murG, mv > 0); vis(murD, mv > 0);
    var fo = ez(pr(t, T.fond[0], T.fond[1])); setL(fond, XG, YB, lerp(XG, XD, fo), YB); vis(fond, fo > 0);
    var gr = ez(pr(t, T.facade[0] + 0.2, T.facade[1] + 0.2));
    tics.forEach(function (d) { var v = t < T.e4 && gr > 0 && gr >= pr(d.y, 1914, 1996); if (d.v !== v) { d.v = v; vis(d.e, v); } });
    var ys = t < T.balaye[0] ? 2400 : lerp(2330, 2000, ez(pr(t, T.balaye[0], T.balaye[1])));
    balayage.setAttribute('y', F(ys)); balayage.setAttribute('height', F(2400 - ys));
    marques.forEach(function (m, i) {
      var t0 = m.c[1] > 2100 ? T.pivot[1] - 0.05 + (m.c[0] > 1750 ? 0.12 : 0) : T.balaye[1] + i * 0.07;
      var k = Math.min(eo(pr(t, t0, t0 + 0.35)), 1 - ez(pr(t, T.e4, T.e4 + 0.4)));
      vis(m.g, k > 0.001);
      m.g.setAttribute('transform', 'translate(' + F(m.c[0]) + ' ' + F(m.c[1]) + ') scale(' + k.toFixed(3) + ') translate(' + F(-m.c[0]) + ' ' + F(-m.c[1]) + ')');
    });

    /* étape 4 : axes, miroir, pièces */
    var rax = ez(pr(t, T.e5, T.e5 + 0.8));
    lAxes.forEach(function (l, i) {
      var a = AX[i], p = ez(pr(t, T.axes + i * 0.4, T.axes + 0.9 + i * 0.4));
      setL(l, a.x1, a.y1, lerp(a.x1, a.x2, p * (1 - rax)), lerp(a.y1, a.y2, p * (1 - rax))); vis(l, p > 0 && rax < 1);
    });
    var pm = ez(pr(t, T.deplie[0], T.deplie[1])), ym = (AX[0].y1 + AX[1].y1) / 2;
    gBas.setAttribute('transform', 'translate(0 ' + F(ym) + ') scale(1 ' + Math.max(pm, 0.002).toFixed(4) + ') translate(0 ' + F(-ym) + ')');
    vis(gBas, pm > 0);
    pieces.forEach(function (p) {
      var q = ez(pr(t, p.t0, p.t0 + 0.9));
      p.g.setAttribute('transform', retourne(p.ax, Math.max(q, 0.002))); vis(p.g, q > 0);
    });
    L4.forEach(function (o) { var p = pr(t, o.t0, o.t0 + o.dur); o.t.forEach(function (d) { voir(d, d.k ? t >= T.retrait[0] : (p > 0 && (o.depuisA ? d.f : 1 - d.f) <= p)); }); });

    /* étape 5 : espaces communs et plateformes */
    var c1 = eo(pr(t, T.clairs[0], T.clairs[1])), c2 = eo(pr(t, T.clairs[2], T.clairs[3]));
    var uni = Math.min(ez(pr(t, T.uni[0], T.uni[1])), 1 - ez(pr(t, T.uni[2], T.uni[3])));
    var gc = Math.round(lerp(236, 209, uni)), col = 'rgb(' + gc + ',' + gc + ',' + gc + ')';
    clairs.forEach(function (c, i) {
      var b = D.light[i].bb, h = (b[3] - b[1] + 10) * (i === 0 ? c1 : c2), r = rClairs[i];
      r.setAttribute('height', F(h)); r.setAttribute('y', F(i === 0 ? b[1] - 5 : b[3] + 5 - h)); c.setAttribute('fill', col);
    });
    fonces.forEach(function (f, i) {
      var c = D.dark[i].c, q = Math.max(eo(pr(t, T.fonces + i * 0.3, T.fonces + 1 + i * 0.3)), 0.0001);
      f.setAttribute('transform', 'translate(' + F(c[0]) + ' ' + F(c[1]) + ') scale(' + q.toFixed(4) + ') translate(' + F(-c[0]) + ' ' + F(-c[1]) + ')');
    });
    L5.forEach(function (o) { tracer(o.t, pr(t, o.t0, o.t0 + o.dur), true); });
    tShared.forEach(function (z, i) { vis(z, t >= T.etiq + i * 0.3 && t < T.e6); });

    /* étape 6 : rotation de 90°, glissement à gauche, miroir */
    var rot = -90 * ez(pr(t, T.tourne[0], T.tourne[1])), dxg = -DX * ez(pr(t, T.glisseG[0], T.glisseG[1]));
    gPlan.setAttribute('transform', 'translate(' + F(dxg) + ' 0) rotate(' + F(rot) + ' ' + F(Cs[0]) + ' ' + F(Cs[1]) + ')');
    var mi = ez(pr(t, T.miroir[0], T.miroir[1]));
    vis(double, mi > 0);
    var s = Math.max(mi, 0.002);
    double.setAttribute('transform', 'matrix(' + (-s).toFixed(4) + ' 0 0 1 ' + F(Cs[0] * (1 + s)) + ' 0)');

    /* étape 7 : le plan masse */
    var rv = ez(pr(t, T.ville[0], T.ville[1]));
    rond.setAttribute('r', F(t < T.ville[0] ? 0 : lerp(75, 2800, rv)));
    vis(gVille, t >= T.ville[0]);
    var nr = ez(pr(t, T.noir[0], T.noir[1]));
    rNoir.setAttribute('height', F((LY + 16) * nr));
    var fini = t >= T.bascule;
    vis(gVilleVec, !fini || !imgPlan); vis(gPlan, !fini || !imgPlan); vis(double, mi > 0 && (!fini || !imgPlan));
    if (t >= T.fin - 0.02 && !finie) { finie = true; if (opts.fin) opts.fin(); }
    if (t < T.fin - 0.02) finie = false;
  }
  function taille() {
    var r = hote.getBoundingClientRect(); W = Math.max(50, r.width); H = Math.max(50, r.height);
    svg.setAttribute('viewBox', '0 0 ' + F(W) + ' ' + F(H)); cadrages();
  }
  taille(); rendre(0);
  return { rendre: rendre, duree: DUREE, taille: taille, svg: svg, T: T };
}
if (typeof module !== 'undefined') module.exports = creerDiagramme;
