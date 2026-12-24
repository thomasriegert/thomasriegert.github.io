// Visionneuse : clic sur un document pour l'agrandir. On y zoome sans que la page bouge :
// molette, clic ou double-clic sur ordinateur ; pincer, glisser ou toucher deux fois sur téléphone.
// Flèches pour passer d'un document à l'autre, Échap pour fermer.
{
  const lb = document.getElementById('lb');
  const tous = [...document.querySelectorAll('[data-zoom]')];
  if (lb && tous.length) {
    const scene = document.getElementById('lb-scene');
    const big = document.getElementById('lb-img');
    const txt = document.getElementById('lb-txt');
    const html = document.documentElement;
    const MAX = 6;
    let imgs = tous, i = 0, s = 1, tx = 0, ty = 0, w = 0, h = 0;

    const borner = () => {
      const r = scene.getBoundingClientRect();
      const mx = Math.max(0, (w * s - r.width) / 2), my = Math.max(0, (h * s - r.height) / 2);
      tx = Math.min(mx, Math.max(-mx, tx)); ty = Math.min(my, Math.max(-my, ty));
    };
    const poser = (anime = false) => {
      borner();
      big.style.transition = anime ? 'transform .3s cubic-bezier(.2, .7, .2, 1)' : 'none';
      big.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
      lb.classList.toggle('zoome', s > 1.01);
    };
    // zoome vers s2 en gardant immobile le point (px, py) de l'écran
    const zoomer = (s2, px, py, anime) => {
      s2 = Math.min(MAX, Math.max(1, s2));
      const r = scene.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      tx = px - cx - (px - cx - tx) * (s2 / s);
      ty = py - cy - (py - cy - ty) * (s2 / s);
      s = s2;
      if (s === 1) { tx = 0; ty = 0; }
      poser(anime);
    };
    const ajuster = () => {
      // taille de l'image entière dans la visionneuse, avant zoom
      const r = scene.getBoundingClientRect();
      const k = Math.min(r.width / (big.naturalWidth || 1), r.height / (big.naturalHeight || 1), 1.0 * Infinity);
      w = (big.naturalWidth || r.width) * Math.min(k, 9); h = (big.naturalHeight || r.height) * Math.min(k, 9);
      const f = Math.min(r.width / w, r.height / h, 1); w *= f; h *= f;
      big.style.width = w + 'px'; big.style.height = h + 'px';
      s = 1; tx = 0; ty = 0; poser();
    };
    const open = k => {
      if (lb.hidden) imgs = tous.filter(im => im.getClientRects().length);
      i = (k + imgs.length) % imgs.length;
      big.removeAttribute('style');
      big.src = imgs[i].currentSrc || imgs[i].src;
      big.alt = imgs[i].alt;
      txt.textContent = imgs[i].dataset.legende || '';
      lb.hidden = false;
      html.classList.add('lb-ouvert');
      if (big.complete) ajuster(); else big.onload = ajuster;
      document.getElementById('lb-x').focus({ preventScroll: true });
    };
    const close = () => { lb.hidden = true; html.classList.remove('lb-ouvert'); imgs[i]?.focus?.({ preventScroll: true }); };
    tous.forEach(im => im.addEventListener('click', () => { const v = tous.filter(x => x.getClientRects().length); imgs = v; open(v.indexOf(im)); }));
    document.getElementById('lb-x').addEventListener('click', close);
    document.getElementById('lb-pv').addEventListener('click', e => { e.stopPropagation(); open(i - 1); });
    document.getElementById('lb-nx').addEventListener('click', e => { e.stopPropagation(); open(i + 1); });
    addEventListener('resize', () => { if (!lb.hidden) ajuster(); });

    // Molette : zoom autour du pointeur
    lb.addEventListener('wheel', e => {
      e.preventDefault();
      zoomer(s * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX, e.clientY);
    }, { passive: false });

    // Doigts et souris : pincer pour zoomer, glisser pour se déplacer, toucher pour zoomer ou fermer
    const pts = new Map();
    let pince = null, bouge = false, dernierTap = 0;
    lb.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      lb.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
      bouge = pts.size > 1 ? true : false;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pince = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s, tx, ty };
      }
    });
    lb.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(p.x - p.x0, p.y - p.y0) > 6) bouge = true;
      if (pts.size === 2 && pince) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const r = scene.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const s2 = Math.min(MAX, Math.max(1, pince.s * d / pince.d));
        tx = mx - cx - (pince.mx - cx - pince.tx) * (s2 / pince.s);
        ty = my - cy - (pince.my - cy - pince.ty) * (s2 / pince.s);
        s = s2; poser();
      } else if (pts.size === 1 && s > 1) {
        tx += dx; ty += dy; poser();
      }
    });
    const lever = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size < 2) pince = null;
      if (pts.size || bouge) return;
      const surImage = e.target === big;
      if (e.pointerType === 'mouse') {
        // clic : zoom sur le point cliqué, ou retour à l'image entière ; clic à côté de l'image : fermer
        if (surImage) zoomer(s > 1.01 ? 1 : 2.5, e.clientX, e.clientY, true);
        else if (s <= 1.01) close();
        else zoomer(1, e.clientX, e.clientY, true);
        return;
      }
      const t = performance.now();
      if (t - dernierTap < 300) { dernierTap = 0; zoomer(s > 1.01 ? 1 : 2.5, e.clientX, e.clientY, true); return; }
      dernierTap = t;
      if (!surImage && s <= 1.01) setTimeout(() => { if (dernierTap === t) close(); }, 300);
    };
    lb.addEventListener('pointerup', lever);
    lb.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pince = null; });

    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
      if (e.key === 'ArrowLeft') open(i - 1);
      if (e.key === 'ArrowRight') open(i + 1);
      if (e.key === '+' || e.key === '=') { const r = scene.getBoundingClientRect(); zoomer(s * 1.5, r.left + r.width / 2, r.top + r.height / 2, true); }
      if (e.key === '-') { const r = scene.getBoundingClientRect(); zoomer(s / 1.5, r.left + r.width / 2, r.top + r.height / 2, true); }
    });
  }
}

// Page d'un projet : Échap ramène à la liste des projets (si la visionneuse est ouverte, Échap la ferme d'abord).
{
  const retour = document.querySelector('.p-tete .retour');
  if (retour) addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const lb = document.getElementById('lb');
    if (lb && !lb.hidden) return;
    if (document.activeElement?.matches('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    location.href = retour.href;
  });
}

// Écran tactile : un premier toucher sur une fenêtre la floute et montre le projet, un second l'ouvre
{
  const tactile = matchMedia('(hover: none)');
  const fenetres = [...document.querySelectorAll('.fenetre')];
  fenetres.forEach(f => f.addEventListener('click', e => {
    if (!tactile.matches || f.classList.contains('revele')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    fenetres.forEach(x => x.classList.toggle('revele', x === f));
  }, true));
  document.addEventListener('click', e => { if (!e.target.closest('.fenetre')) fenetres.forEach(x => x.classList.remove('revele')); });
  addEventListener('pageshow', () => fenetres.forEach(x => x.classList.remove('revele')));
}

// Ouverture d'un projet depuis l'accueil, en deux temps :
// 1. l'image se dérogne sur place (le cadre s'élargit jusqu'à montrer l'image entière) ;
// 2. la page projet s'ouvre et l'image glisse au centre (transition entre les pages, définie en CSS).
{
  const pos = v => ({ left: 0, top: 0, center: .5, right: 1, bottom: 1 }[v] ?? (parseFloat(v) / 100 || 0));
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let clone = null;
  const reset = () => {
    clone?.remove(); clone = null; document.body.classList.remove('ouverture');
    document.querySelectorAll('.fenetre img').forEach(i => { i.style.transition = i.style.transform = i.style.filter = ''; });
  };

  document.querySelectorAll('.fenetre[data-vt]').forEach(a => a.addEventListener('click', async e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calme.matches || clone) return;
    const img = a.querySelector('img');
    if (!img.complete || !img.naturalWidth) return;
    e.preventDefault();

    // Mesures sans l'effet de survol (flou et léger zoom)
    img.style.transition = 'none'; img.style.transform = 'none'; img.style.filter = 'none';
    const r = a.getBoundingClientRect();
    let ir;
    if (getComputedStyle(img).position === 'absolute') {
      // fenêtre cadrée en zoom : l'élément image est déjà l'image entière, à l'échelle de la fenêtre
      const b = img.getBoundingClientRect();
      ir = { left: b.left, top: b.top, width: b.width, height: b.height };
    } else {
      const [cx = 'center', cy = 'center'] = (getComputedStyle(img).objectPosition || a.dataset.cadrage || 'center').split(/\s+/);
      const px = pos(cx), py = pos(cy);
      const k = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
      const W0 = img.naturalWidth * k, H0 = img.naturalHeight * k;
      ir = { left: r.left - (W0 - r.width) * px, top: r.top - (H0 - r.height) * py, width: W0, height: H0 };
    }
    // Image entière à la même échelle ; réduite seulement si elle dépasse de l'écran
    // l'image entière reste sous l'en-tête
    const haut = document.querySelector('.entete')?.getBoundingClientRect().bottom || 0;
    const m = Math.max(innerWidth * .04, 16), maxW = innerWidth - 2 * m, maxH = innerHeight - haut - 2 * m;
    const s = Math.min(1, maxW / ir.width, maxH / ir.height);
    const W = ir.width * s, H = ir.height * s;
    // La partie visible reste en place : l'image se complète autour d'elle, sans sortir de l'écran
    let x = r.left + (ir.left - r.left) * s, y = r.top + (ir.top - r.top) * s;
    x = Math.min(Math.max(x, m), innerWidth - m - W);
    y = Math.min(Math.max(y, haut + m), innerHeight - m - H);

    clone = document.createElement('div');
    clone.className = 'ouvre';
    clone.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    const im = new Image();
    im.src = img.currentSrc || img.src; im.alt = '';
    const i0 = { l: ir.left - r.left, t: ir.top - r.top };
    im.style.cssText = `width:${ir.width}px;height:${ir.height}px;left:${i0.l}px;top:${i0.t}px`;
    const voile = document.createElement('i');
    clone.append(im, voile);
    document.body.append(clone);
    document.body.classList.add('ouverture');

    const t = { duration: 700, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' };
    const anims = [
      clone.animate({ left: [r.left + 'px', x + 'px'], top: [r.top + 'px', y + 'px'], width: [r.width + 'px', W + 'px'], height: [r.height + 'px', H + 'px'] }, t),
      im.animate({ left: [i0.l + 'px', '0px'], top: [i0.t + 'px', '0px'], width: [ir.width + 'px', W + 'px'], height: [ir.height + 'px', H + 'px'] }, t),
      voile.animate({ opacity: [.62, 0] }, { duration: 350, easing: 'ease-out', fill: 'forwards' }),
      im.animate({ filter: ['grayscale(1)', 'grayscale(0)'] }, t)          // l'image prend sa couleur en se déroulant
    ];
    await anims[0].finished;
    await new Promise(res => setTimeout(res, 150));
    try { sessionStorage.setItem('ouverture', JSON.stringify({ url: new URL(a.href).pathname, x, y, w: W, h: H })); } catch (e) {}
    location.href = a.href;
  }));

  // Retour par le bouton « précédent » du navigateur : on remet l'accueil tel quel
  addEventListener('pageshow', e => { if (e.persisted) reset(); });
}

// Avant la capture de la transition, on retire le flou du survol
addEventListener('pageswap', e => { if (e.viewTransition) document.documentElement.classList.add('vt-depart'); });
addEventListener('pageshow', () => document.documentElement.classList.remove('vt-depart'));

// Écrans de la page projet : le contenu glisse en place quand l'écran arrive
{
  const ecrans = document.querySelectorAll('.ecran:not(.ecran-titre)');
  if (ecrans.length && 'IntersectionObserver' in window) {
    // À chaque passage, dans les deux sens : le contenu arrive du côté d'où vient l'écran,
    // et se remet en attente une fois l'écran sorti de la vue.
    const vu = new IntersectionObserver(es => es.forEach(e => {
      const s = e.target;
      if (e.intersectionRatio >= .3) s.classList.add('vu');
      else if (e.intersectionRatio === 0) {
        s.classList.remove('vu');
        s.dataset.sens = e.boundingClientRect.top < 0 ? 'haut' : 'bas';
      }
    }), { threshold: [0, .3], rootMargin: `-${document.querySelector('.entete').offsetHeight + 1}px 0px -1px 0px` });
    ecrans.forEach(s => vu.observe(s));
  } else ecrans.forEach(s => s.classList.add('vu'));
  const entete = document.querySelector('.entete');
  const hauteur = () => document.documentElement.style.setProperty('--haut-entete', entete.offsetHeight + 'px');
  addEventListener('resize', hauteur);
  document.fonts?.ready.then(hauteur);
}

// Retour par le bouton « précédent » (page restaurée par le navigateur) : on rejoue le dévoilement
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  const html = document.documentElement;
  let d = null;
  try { d = sessionStorage.getItem('depuis-projet'); sessionStorage.removeItem('depuis-projet'); } catch (_) {}
  if (d && html.dataset.vue === 'accueil') { html.classList.remove('retour-accueil'); void html.offsetWidth; html.classList.add('retour-accueil'); }
});

// Légende unique des documents (grand écran) : elle reste en place en bas de l'écran pendant que
// les documents glissent derrière, et passe d'un titre à l'autre par un fondu rapide. Au dernier document, elle repart avec lui.
{
  const tous = [...document.querySelectorAll('.ecran-doc')];
  if (tous.length) {
    const html = document.documentElement;
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    const etroit = matchMedia('(max-width: 700px)');
    const boite = document.createElement('div');
    boite.className = 'legende-fixe';
    boite.setAttribute('aria-hidden', 'true');
    document.body.append(boite);
    html.classList.add('legendes-fixes');
    // sonde de la petite hauteur d'écran (100svh), qui ne change pas avec la barre de Safari
    const sonde = document.createElement('div');
    sonde.style.cssText = 'position:absolute;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    document.body.append(sonde);

    // Pour chaque document : la ligne du titre (français / anglais) et celle du logiciel
    const lignes = d => {
      const c = d.querySelector('figcaption');
      const titre = c?.querySelector('b')?.textContent.trim() || '', logiciel = c?.querySelector('.logiciels')?.textContent.trim() || '';
      // sur un écran étroit, le titre français et sa traduction passent sur deux lignes
      const t = etroit.matches && titre.includes(' / ') ? [...titre.split(' / '), logiciel] : [titre, logiciel];
      t.lien = c?.querySelector('.logiciels a')?.href || '';          // crédit cliquable (ex. agence)
      return t;
    };
    const signes = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzéèàç0123456789/';
    const hasard = () => signes[Math.floor(Math.random() * signes.length)];

    const couche = textes => {
      const el = document.createElement('div');
      el.className = 'legende-couche';
      textes.forEach((t, n) => {
        const lien = n === textes.length - 1 && n && textes.lien;
        const l = document.createElement(lien ? 'a' : 'div');
        if (lien) { l.href = lien; l.target = '_blank'; l.rel = 'noopener'; }
        l.className = n === textes.length - 1 && n ? 'pal-ligne logiciels' : 'pal-ligne';
        for (const ch of t) {
          const c = document.createElement('span');
          c.className = 'pal';
          c.textContent = ch === ' ' ? '\u00a0' : ch;
          l.append(c);
        }
        el.append(l);
      });
      return el;
    };

    let actuel = null, texte = '', active = null, jeton = 0;
    const montrer = d => {
      if (d === actuel) return;
      const avant = actuel;
      actuel = d;
      boite.classList.toggle('visible', !!d);
      if (!d) return;
      // deux écrans de suite avec la même légende (vues séparées sur téléphone) : elle ne bouge pas
      const t = lignes(d);
      if (avant && active && t.join('|') === texte) return;
      texte = t.join('|');
      const ancienne = active;
      const nouvelle = couche(t);
      boite.append(nouvelle);
      active = nouvelle;
      const moi = ++jeton;
      if (!avant || !ancienne || calme.matches) { ancienne?.remove(); return; }

      // fondu enchaîné rapide : l'ancienne légende s'efface pendant que la nouvelle apparaît
      ancienne.animate({ opacity: [1, 0] }, { duration: 160, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => ancienne.remove(), 200);
      nouvelle.animate({ opacity: [0, 1] }, { duration: 200, delay: 60, easing: 'ease-in-out', fill: 'backwards' });
    };

    let attente = false;
    const mesurer = () => {
      attente = false;
      // seuls les écrans affichés comptent (certains n'existent qu'en mode ordinateur ou téléphone)
      const docs = tous.filter(d => d.getClientRects().length);
      if (!docs.length) return montrer(null);
      const milieu = innerHeight / 2;
      const der = docs[docs.length - 1].getBoundingClientRect();
      let k = docs.findIndex(d => { const r = d.getBoundingClientRect(); return r.top <= milieu && r.bottom > milieu; });
      // en bas de page, la légende reste accrochée au dernier document et remonte avec lui
      if (k < 0 && der.top < milieu && der.bottom > 0) k = docs.length - 1;
      const dy = k === docs.length - 1 ? Math.min(0, der.bottom - sonde.getBoundingClientRect().height) : 0;
      boite.style.transform = dy ? `translateY(${dy}px)` : '';
      montrer(k < 0 ? null : docs[k]);
    };
    addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(mesurer); } }, { passive: true });
    addEventListener('resize', mesurer);
    mesurer();
  }
}

// Mode téléphone, écran de texte : l'aimant s'arrête paragraphe par paragraphe, mais jamais sur un
// paragraphe qui laisserait voir le document suivant en dessous ; la fin du texte se cale en bas de l'écran.
{
  const portrait = matchMedia('(orientation: portrait)');
  const textes = [...document.querySelectorAll('.ecran-texte')];
  if (textes.length) {
    textes.forEach(t => { const f = document.createElement('div'); f.className = 'fin-texte'; f.setAttribute('aria-hidden', 'true'); t.append(f); });
    const regler = () => textes.forEach(t => {
      const points = [...t.querySelectorAll('.p-corps > dl, .p-texte > *')];
      if (!portrait.matches) { points.forEach(p => p.style.scrollSnapAlign = ''); return; }
      const entete = document.querySelector('.entete')?.offsetHeight || 0;
      const vue = (window.visualViewport?.height || innerHeight) - entete;
      const fin = t.getBoundingClientRect().bottom + scrollY;
      points.forEach(p => {
        const haut = p.getBoundingClientRect().top + scrollY - 18;
        p.style.scrollSnapAlign = haut + vue > fin ? 'none' : '';
      });
    });
    addEventListener('resize', regler);
    addEventListener('load', regler);
    document.fonts?.ready.then(regler);
    regler();
  }
}

/* Vidéos : lecture relancée dès qu'elles sont visibles (iPhone, mode économie d'énergie…), un toucher la lance sinon */
(function () {
  var vids = document.querySelectorAll('video.film');
  if (!vids.length) return;
  /* Si le téléphone refuse la lecture automatique (iPhone en économie d'énergie…), la vidéo est montrée comme une image :
     Safari lit le MP4 dans une balise img, en boucle, fluide et sans clic ; sinon, image animée WebP. */
  function enImage(v) {
    if (v.dataset.enImage) return; v.dataset.enImage = '1';
    var i = new Image(); i.className = 'film';
    i.alt = v.getAttribute('aria-label') || '';
    if (v.getAttribute('width')) { i.width = +v.getAttribute('width'); i.height = +v.getAttribute('height'); }
    var essais = [v.currentSrc || v.src, v.dataset.anim].filter(Boolean);   // d'abord la vidéo elle-même en image (Safari, fluide), sinon l'image animée
    i.onload = function () { if (io) io.unobserve(v); v.replaceWith(i); };
    i.onerror = function () { if (essais.length) i.src = essais.shift(); };
    i.src = essais.shift();
  }
  function lire(v) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () { enImage(v); }); }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) lire(e.target); });
  }, { threshold: 0.1 }) : null;
  vids.forEach(function (v) {
    v.setAttribute('muted', '');
    if (io) io.observe(v); else lire(v);
    v.addEventListener('click', function () { lire(v); });
  });
})();

/* Sentient City : des lettres sont « non identifiées » un instant (souvent « ? »), aux couleurs de l'image principale.
   La vraie lettre reste en place (invisible) et la remplaçante est posée par-dessus : rien ne bouge. */
(function () {
  var main = document.querySelector('main.projet');
  if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var page = main.dataset.effet === 'ovni';                          // la page Sentient City elle-même
  var lien = main.querySelector('.suite b[data-effet="ovni"]');      // ou un lien précédent / suivant vers elle
  if (!page && !lien) return;
  if (page) document.documentElement.classList.add('ovni');
  var COUL = ['#d60600', '#e5db00', '#2cd013', '#21c4df', '#df20de'];
  var LETTRES = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var LETTRE = /[A-Za-zÀ-ÿ]/;
  /* par groupe : sélecteur, nombre moyen de lettres changées à chaque battement */
  var GROUPES = (page ? [
    ['.ecran-titre h1, .ecran-titre .chapeau, .ecran-titre .retour', 0.9],
    ['.ecran-texte .p-texte p', 4.5],                 /* texte (colonne de droite) : très présent */
    ['.ecran-texte dt, .ecran-texte dd', 1.2],       /* informations (colonne de gauche) : discret */
    ['.legende-fixe', 0.8],
    ['.entete', 0.6],
    ['.texte-feuille-titre', 0.9],
    ['.texte-feuille .p-texte p', 4.5],
    ['.texte-feuille dt, .texte-feuille dd', 1.2]
  ] : []).concat([['.suite b[data-effet="ovni"]', 1]]);
  var hasard = function (n) { return Math.floor(Math.random() * n); };
  var visible = function (el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  };
  function noeuds(sel) {
    var res = [];
    document.querySelectorAll(sel).forEach(function (el) {
      if (!visible(el)) return;
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t;
      while ((t = w.nextNode())) {
        if (t.parentNode.nodeName === 'OVNI-L') continue;
        if (LETTRE.test(t.data)) res.push(t);
      }
    });
    return res;
  }
  function change(ns) {
    var t = ns[hasard(ns.length)];
    if (!t.isConnected) return;
    var pos = [];
    for (var i = 0; i < t.data.length; i++) if (LETTRE.test(t.data[i])) pos.push(i);
    if (!pos.length) return;
    var i0 = pos[hasard(pos.length)], orig = t.data[i0];
    var milieu = t.splitText(i0); milieu.splitText(1);
    var s = document.createElement('ovni-l'); s.textContent = orig;
    s.setAttribute('data-c', Math.random() < 0.45 ? '?' : LETTRES[hasard(LETTRES.length)]);
    s.style.setProperty('--c', COUL[hasard(COUL.length)]);
    milieu.parentNode.replaceChild(s, milieu);
    setTimeout(function () {
      if (!s.isConnected) return;
      var p = s.parentNode; p.replaceChild(document.createTextNode(orig), s); p.normalize();
    }, 350 + hasard(1100));
  }
  (function boucle() {
    if (!document.hidden) GROUPES.forEach(function (g) {
      var n = Math.floor(g[1]) + (Math.random() < g[1] % 1 ? 1 : 0);
      if (!n) return;
      var ns = noeuds(g[0]); if (!ns.length) return;
      for (var k = 0; k < n; k++) change(ns);
    });
    setTimeout(boucle, 180 + hasard(420));
  })();
})();

/* It's about space! : le titre est malaxé par deux « mains » à des endroits au hasard (tirer, comprimer, étirer, tordre).
   Le vrai texte reste en place (transparent) ; un canevas WebGL posé dessus dessine sa version déformée. */
(function () {
  var main = document.querySelector('main.projet');
  if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (main.dataset.effet === 'pate') malaxe(main.querySelector('.ecran-titre h1'));
  main.querySelectorAll('.suite b[data-effet="pate"]').forEach(malaxe);
  if (main.dataset.effet === 'pate') document.addEventListener('feuille', function (e) { if (e.detail.ouverte) malaxe(e.detail.titre); });
  function malaxe(h1) {
  var toile = document.createElement('canvas'); toile.className = 'pate-toile'; toile.setAttribute('aria-hidden', 'true');
  var gl = toile.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return;
  var VS = 'attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(a,0.,1.);}';
  var FS = 'precision highp float;uniform sampler2D t;uniform vec2 r;uniform vec4 m1,m2,o1,o2;varying vec2 uv;' +
    'vec2 main_(vec2 p,vec4 m,vec4 o){vec2 d=p-m.xy;float w=exp(-dot(d,d)/(m.z*m.z))*m.w;float a=-w*o.z;' +
    'vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*d/(1.+w*o.w);return m.xy+q-w*o.xy;}' +
    'void main(){vec2 p=uv*r;p=main_(p,m1,o1);p=main_(p,m2,o2);gl_FragColor=texture2D(t,p/r);}';
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['t', 'r', 'm1', 'm2', 'o1', 'o2'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
  var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  var W, H, M, taille, lettres = [];
  function prepare() {
    var cs = getComputedStyle(h1), dpr = Math.min(devicePixelRatio || 1, 3);
    taille = parseFloat(cs.fontSize); M = Math.round(taille * .45);
    var b = h1.getBoundingClientRect(); W = b.width + 2 * M; H = b.height + 2 * M;
    toile.style.left = -M + 'px'; toile.style.top = -M + 'px'; toile.style.width = W + 'px'; toile.style.height = H + 'px';
    toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr);
    var c = document.createElement('canvas'); c.width = toile.width; c.height = toile.height;
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    h1.classList.remove('pate-pret'); x.fillStyle = getComputedStyle(h1).color; if (toile.isConnected) h1.classList.add('pate-pret');
    x.textBaseline = 'alphabetic';
    var asc = x.measureText('Hg').fontBoundingBoxAscent;
    lettres = [];
    var w = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT), n, rg = document.createRange();
    while ((n = w.nextNode())) for (var i = 0; i < n.data.length; i++) {
      if (!n.data[i].trim()) continue;
      rg.setStart(n, i); rg.setEnd(n, i + 1); var r = rg.getBoundingClientRect();
      var lx = r.left - b.left + M, top = r.top - b.top + M;
      x.fillText(n.data[i], lx, top + (asc || r.height * .8));
      lettres.push([lx + r.width / 2, top + r.height * .55]);
    }
    gl.viewport(0, 0, toile.width, toile.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }
  /* une main : un endroit, un geste, une durée ; l'intensité monte puis redescend doucement */
  var hasard = function (a, b) { return a + Math.random() * (b - a); };
  function nouvelleMain(t, retard) {
    var l = lettres[Math.floor(Math.random() * lettres.length)] || [W / 2, H / 2], g = Math.random(), o = [0, 0, 0, 0], k = taille;
    if (g < .3) { var an = hasard(0, 6.283); o = [Math.cos(an) * k * .16, Math.sin(an) * k * .16, 0, 0]; }   // tirer
    else if (g < .55) o = [0, 0, 0, hasard(-.28, -.18)];                                                       // comprimer
    else if (g < .75) o = [0, 0, 0, hasard(.22, .34)];                                                         // étirer
    else o = [0, 0, (Math.random() < .5 ? -1 : 1) * hasard(.25, .4), 0];                                       // tordre
    return { x: l[0] + hasard(-.2, .2) * k, y: l[1] + hasard(-.15, .15) * k, r: k * hasard(.45, .7), o: o,
      t0: t + (retard || 0), d: hasard(2200, 3600) };
  }
  var mains = [], actif = false, demarre = false;
  function image(t) {
    if (!actif || !h1.isConnected) { demarre = false; return; }
    for (var i = 0; i < 2; i++) {
      var m = mains[i]; if (!m || t > m.t0 + m.d) m = mains[i] = nouvelleMain(t, hasard(200, 1200));
      var u = Math.max(0, Math.min(1, (t - m.t0) / m.d)), e = Math.pow(Math.sin(Math.PI * u), 2);
      gl.uniform4f(i ? U.m2 : U.m1, m.x, m.y, m.r, e);
      gl.uniform4f(i ? U.o2 : U.o1, m.o[0], m.o[1], m.o[2], m.o[3]);
    }
    gl.uniform2f(U.r, W, H); gl.uniform1i(U.t, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(image);
  }
  function lance() { if (actif && !demarre) { demarre = true; requestAnimationFrame(image); } }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
    prepare(); h1.appendChild(toile); h1.classList.add('pate-pret');
    var minuteur; addEventListener('resize', function () { clearTimeout(minuteur); minuteur = setTimeout(function () { prepare(); mains = []; }, 150); });
    new IntersectionObserver(function (es) { actif = es[0].isIntersecting && !document.hidden; lance(); }).observe(h1);
    document.addEventListener('visibilitychange', function () { actif = !document.hidden; lance(); });
    var lien = h1.closest('a');                                   // survol d'un lien : la couleur change, on redessine
    if (lien) ['mouseenter', 'mouseleave'].forEach(function (ev) { lien.addEventListener(ev, function () { requestAnimationFrame(prepare); }); });
  });
  }
})();

/* Competition Ex Machina : « Ex Machina » change de typographie chaque seconde, avec un brouillage de diffusion
   façon vieille télévision. Le vrai mot reste en place (invisible) : la ligne ne bouge jamais ; la version changeante
   est posée par-dessus, sur la même ligne de base, et resserrée si elle est plus large. */
(function () {
  var main = document.querySelector('main.projet');
  if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cibles = [];
  if (main.dataset.effet === 'machina') cibles.push(main.querySelector('.ecran-titre h1'));
  main.querySelectorAll('.suite b[data-effet="machina"]').forEach(function (b) { cibles.push(b); });
  if (!cibles.length) return;
  var POLICES = ['', 'Pacifico', 'Monoton', 'Shrikhand', 'VT323', 'UnifrakturMaguntia', 'Bungee', 'Abril Fatface',
    'Major Mono Display', 'Righteous', 'Cinzel Decorative', 'Press Start 2P', 'Lobster', 'Courier New'];
  POLICES.forEach(function (f) { if (f && document.fonts) document.fonts.load('40px "' + f + '"', 'Ex Machina').catch(function () {}); });
  function repere() { var r = document.createElement('ex-r'); r.className = 'machina-r'; return r; }
  function enveloppe(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t, s = document.createElement('ex-machina');
    s.className = 'machina';
    while ((t = w.nextNode())) {
      var i = t.data.indexOf('Ex Machina'); if (i < 0) continue;
      var m = t.splitText(i); m.splitText('Ex Machina'.length);
      m.parentNode.replaceChild(s, m); s.appendChild(m); return s;
    }
    while (el.firstChild) s.appendChild(el.firstChild); el.appendChild(s); return s;
  }
  function installe(el) {
    var s = enveloppe(el), texte = s.textContent, police = '';
    var r0 = repere(); s.appendChild(r0);
    var v = document.createElement('ex-v'); v.className = 'machina-v'; v.setAttribute('aria-hidden', 'true');
    v.textContent = texte; var r1 = repere(); v.appendChild(r1); s.appendChild(v);
    function applique(f) {
      police = f; v.style.fontFamily = f ? '"' + f + '", serif' : '';
      var W0 = s.getBoundingClientRect().width / 1, w = v.offsetWidth;
      v.style.setProperty('--sx', Math.min(1, W0 / w).toFixed(3));
      v.style.setProperty('--dy', (r0.offsetTop - r1.offsetTop) + 'px');      // même ligne de base que le vrai mot
    }
    var minuterie;
    function brouille() {
      if (!el.isConnected) { clearInterval(minuterie); return; }
      var r = el.getBoundingClientRect();
      if (document.hidden || r.bottom < 0 || r.top > innerHeight) return;
      v.classList.remove('brouille'); void v.offsetWidth; v.classList.add('brouille');
      setTimeout(function () {
        var f; do { f = POLICES[Math.floor(Math.random() * POLICES.length)]; } while (f === police);
        applique(f);
      }, 150);
      setTimeout(function () { v.classList.remove('brouille'); }, 400);
    }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
      s.classList.add('pret'); applique(''); minuterie = setInterval(brouille, 1000);
      var minuteur; addEventListener('resize', function () { clearTimeout(minuteur); minuteur = setTimeout(function () { applique(police); }, 150); });
    });
  }
  cibles.forEach(installe);
  if (main.dataset.effet === 'machina') document.addEventListener('feuille', function (e) { if (e.detail.ouverte) installe(e.detail.titre); });
})();

/* Echo IV : un projecteur, comme des extraterrestres qui cherchent activement quelqu'un.
   Le halo s'allume d'un coup, fouille par petits bonds tremblants, puis s'échappe dans une direction au hasard ;
   quatre à six secondes d'obscurité, et ça recommence. Sur le titre (et les mentions d'Echo IV en précédent / suivant),
   et de temps en temps, sur la page Echo IV, n'importe où sur l'écran que l'on regarde. */
(function () {
  var main = document.querySelector('main.projet');
  if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var page = main.dataset.effet === 'phare';
  var hasard = function (a, b) { return a + Math.random() * (b - a); };
  var dort = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  /* un trajet tremblant de (x0,y0) à (x1,y1) */
  function trajet(x0, y0, x1, y1, tremble, n) {
    var k = [];
    for (var i = 0; i <= n; i++) {
      var u = i / n, j = (i === 0 || i === n) ? 0 : tremble;
      k.push({ transform: 'translate(' + (x0 + (x1 - x0) * u + hasard(-j, j)) + 'px,' + (y0 + (y1 - y0) * u + hasard(-j, j)) + 'px)' });
    }
    return k;
  }
  /* une recherche complète ; zone = {x, y, w, h} dans le repère du halo, d = diamètre */
  async function recherche(h, zone, d) {
    var pt = function () { return [zone.x + hasard(0, zone.w) - d / 2, zone.y + hasard(0, zone.h) - d / 2]; };
    var p = pt();
    h.style.width = h.style.height = d + 'px';
    h.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    h.animate({ opacity: [0, 1] }, { duration: 50, fill: 'forwards' });                         // s'allume d'un coup
    var bonds = 3 + Math.floor(Math.random() * 3);
    for (var b = 0; b < bonds; b++) {
      var q = pt();
      await h.animate(trajet(p[0], p[1], q[0], q[1], d * .04, 6),
        { duration: hasard(220, 480), easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'forwards' }).finished;   // bond nerveux
      await h.animate(trajet(q[0], q[1], q[0], q[1], d * .025, 5), { duration: hasard(120, 380), fill: 'forwards' }).finished; // hésite, tremble
      p = q;
    }
    var a = hasard(0, 6.283), loin = d * hasard(2.5, 4);
    var e = h.animate(trajet(p[0], p[1], p[0] + Math.cos(a) * loin, p[1] + Math.sin(a) * loin, d * .08, 8),
      { duration: 650, easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' });                 // s'échappe
    h.animate({ opacity: [1, 1, 0] }, { duration: 650, fill: 'forwards' });
    await e.finished;
    h.getAnimations().forEach(function (x) { x.cancel(); }); h.style.opacity = 0;
  }
  /* sur le titre et ses mentions */
  var cibles = [];
  if (page) cibles.push(main.querySelector('.ecran-titre h1'));
  main.querySelectorAll('.suite b[data-effet="phare"]').forEach(function (b) { cibles.push(b); });
  function projecteurTitre(el) {
    var h = document.createElement('phare-h'); h.setAttribute('aria-hidden', 'true'); el.appendChild(h);
    (async function boucle() {
      await dort(hasard(300, 1500));
      for (;;) {
        if (!el.isConnected) return;
        var r = el.getBoundingClientRect();
        if (document.hidden || r.bottom < 0 || r.top > innerHeight) { await dort(500); continue; }
        var fs = parseFloat(getComputedStyle(el).fontSize);
        var rg = document.createRange(); rg.setStartBefore(el.firstChild); rg.setEndBefore(h);
        var t = rg.getBoundingClientRect();
        await recherche(h, { x: t.left - r.left, y: t.top - r.top + t.height / 2 - fs * .3, w: t.width, h: fs * .6 }, fs * 1.5);
        await dort(hasard(4000, 6000));                                                          // obscurité : 4 à 6 s
      }
    })();
  }
  cibles.forEach(projecteurTitre);
  if (!page) return;
  var vu = function (el, f) { new IntersectionObserver(function (es) { f(es[0].isIntersecting); }, { threshold: .6 }).observe(el); };

  /* Écran du texte : le projecteur (le même que sur le titre, bien rond) suit un parcours écrit d'avance, de mot en mot */
  function projecteurTexte(bloc) {
    bloc.style.position = 'relative';
    var ht = document.createElement('phare-h'); ht.className = 'phare-mot'; ht.setAttribute('aria-hidden', 'true'); bloc.appendChild(ht);
    var D = 0;
    var mot = function (phrase, m) {                       // centre du mot m, dans la première occurrence de la phrase
      var w = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT), t;
      while ((t = w.nextNode())) {
        var i = t.data.indexOf(phrase); if (i < 0) continue;
        var k = i + phrase.indexOf(m), rg = document.createRange(); rg.setStart(t, k); rg.setEnd(t, k + m.length);
        var r = rg.getBoundingClientRect(), b = bloc.getBoundingClientRect();
        D = parseFloat(getComputedStyle(t.parentNode).fontSize) * 3.6;
        return [r.left - b.left + r.width / 2 - D / 2, r.top - b.top + r.height / 2 - D / 2];
      }
      return null;
    };
    var ici = null, jeton = 0;
    var bond = async function (q) {                                    // bond nerveux puis hésitation tremblante
      await ht.animate(trajet(ici[0], ici[1], q[0], q[1], D * .04, 6), { duration: hasard(320, 520), easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'forwards' }).finished;
      ici = q;
    };
    var hesite = function (ms) { return ht.animate(trajet(ici[0], ici[1], ici[0], ici[1], D * .03, 7), { duration: ms, fill: 'forwards' }).finished; };
    var allume = function (q) {
      ici = q; ht.style.width = ht.style.height = D + 'px';
      ht.style.transform = 'translate(' + q[0] + 'px,' + q[1] + 'px)';
      return ht.animate({ opacity: [0, 1] }, { duration: 50, fill: 'forwards' }).finished;   // s'allume d'un coup
    };
    var echappe = async function () {                                  // s'échappe comme sur le titre
      var a = hasard(0, 6.283), loin = D * hasard(2.5, 4);
      var e = ht.animate(trajet(ici[0], ici[1], ici[0] + Math.cos(a) * loin, ici[1] + Math.sin(a) * loin, D * .08, 8),
        { duration: 650, easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' });
      ht.animate({ opacity: [1, 1, 0] }, { duration: 650, fill: 'forwards' });
      await e.finished; ht.getAnimations().forEach(function (x) { x.cancel(); }); ht.style.opacity = 0;
    };
    var parcours = async function (moi) {
      var ok = function () { return moi === jeton; };
      var suite = async function (mots) {
        var q = mot.apply(null, mots[0]); if (!q || !ok()) return; await allume(q); await hesite(1000);
        for (var i = 1; i < mots.length; i++) { if (!ok()) return; var q2 = mot.apply(null, mots[i]); if (!q2) continue; await bond(q2); await hesite(1000); }
        if (ok()) await echappe();
      };
      while (ok()) {
        await dort(2000); if (!ok()) return;
        await suite([['quatre artistes', 'quatre'], ['quatre artistes', 'artistes']]);
        await dort(1000); if (!ok()) return;
        await suite([['le sculpteur', 'sculpteur'], ["l'écrivain", 'écrivain'], ['le danseur', 'danseur'], ['le peintre', 'peintre']]);
        await dort(2000); if (!ok()) return;
        await suite([['tour restaurée', 'tour'], ['tour restaurée', 'restaurée'], ['ruban de circulation', 'ruban'], ['ruban de circulation', 'circulation']]);
        await dort(3000); if (!ok()) return;
        var q = mot('un écho', 'écho'); if (!q) return;                   // l'écho, de façon dramatique
        ici = q; ht.style.width = ht.style.height = D + 'px';
        ht.animate([{ transform: 'translate(' + q[0] + 'px,' + q[1] + 'px) scale(2.6)' }, { transform: 'translate(' + q[0] + 'px,' + q[1] + 'px) scale(1)' }],
          { duration: 700, easing: 'cubic-bezier(.2, .8, .2, 1.15)', fill: 'forwards' });
        await ht.animate({ opacity: [0, 1, .3, 1, .55, 1] }, { duration: 700, fill: 'forwards' }).finished;
        if (!ok()) return; await hesite(3200); if (!ok()) return;
        await echappe();
        await dort(5000);
      }
    };
    return function (oui) {
      jeton++; if (oui) parcours(jeton); else { ht.getAnimations().forEach(function (a) { a.cancel(); }); ht.style.opacity = 0; ici = null; }
    };
  }
  var blocPage = main.querySelector('.ecran-texte .p-texte');
  if (blocPage) vu(main.querySelector('.ecran-texte'), projecteurTexte(blocPage));
  var arretFeuille = null;
  document.addEventListener('feuille', function (e) {                 // la feuille du texte (téléphone) a les mêmes effets
    if (e.detail.ouverte) {
      projecteurTitre(e.detail.titre);
      var b = e.detail.feuille.querySelector('.p-texte'); if (b) { arretFeuille = projecteurTexte(b); arretFeuille(true); }
    } else if (arretFeuille) { arretFeuille(false); arretFeuille = null; }
  });

  /* Coupe et axonométrie : le phare prend vie (lanterne qui s'allume, faisceaux qui tournent) */
  main.querySelectorAll('phare-scene').forEach(function (sc) {
    var img = sc.parentNode.querySelector('img'), ecran = sc.closest('.ecran-doc');
    var place = function () {
      sc.style.left = img.offsetLeft + 'px'; sc.style.top = img.offsetTop + 'px';
      sc.style.width = img.offsetWidth + 'px'; sc.style.height = img.offsetHeight + 'px';
    };
    if (window.ResizeObserver) new ResizeObserver(place).observe(img);
    img.addEventListener('load', place); place();
    var minuteur;
    vu(ecran, function (oui) {
      clearTimeout(minuteur);
      if (oui) { place(); minuteur = setTimeout(function () { sc.classList.add('vivant'); }, 700); }
      else sc.classList.remove('vivant');
    });
  });
})();

/* Téléphone : l'écran du texte ne montre que la fiche en français ; la fiche, le texte et la version anglaise
   s'ouvrent dans une feuille détachée de la page, avec les mêmes effets que la page. */
(function () {
  var bouton = document.querySelector('.texte-ouvrir');
  if (!bouton) return;
  var ecran = bouton.closest('.ecran-texte'), html = document.documentElement, feuille = null;
  var annonce = function (f, ouverte) {
    document.dispatchEvent(new CustomEvent('feuille', { detail: { feuille: f, titre: f.querySelector('.texte-feuille-titre'), ouverte: ouverte } }));
  };
  function ferme() {
    if (!feuille) return;
    var f = feuille; feuille = null; annonce(f, false);
    f.animate({ transform: ['translateY(0)', 'translateY(100%)'] }, { duration: 320, easing: 'cubic-bezier(.4, 0, .9, .6)', fill: 'forwards' })
      .finished.then(function () { f.remove(); });
    html.classList.remove('lb-ouvert'); bouton.focus({ preventScroll: true });
  }
  var propre = function (n) {                                       // copie sans les éléments ajoutés par les effets
    n.querySelectorAll('ovni-l').forEach(function (o) { o.replaceWith(document.createTextNode(o.textContent)); });
    n.querySelectorAll('.fin-texte, phare-h').forEach(function (o) { o.remove(); });
    n.normalize(); return n;
  };
  bouton.addEventListener('click', function () {
    feuille = document.createElement('div'); feuille.className = 'texte-feuille'; feuille.setAttribute('role', 'dialog'); feuille.setAttribute('aria-modal', 'true');
    var haut = document.createElement('div'); haut.className = 'texte-feuille-haut';
    var titre = document.createElement('div'); titre.className = 'texte-feuille-titre'; titre.textContent = bouton.dataset.titre || '';
    var fermer = document.createElement('button'); fermer.type = 'button'; fermer.className = 'texte-fermer'; fermer.setAttribute('aria-label', 'Fermer / Close'); fermer.textContent = '×';
    fermer.addEventListener('click', ferme);
    haut.append(titre, fermer);
    var corps = document.createElement('div'); corps.className = 'texte-feuille-corps';
    ecran.querySelectorAll('.p-corps').forEach(function (c) { corps.appendChild(propre(c.cloneNode(true))); });
    feuille.append(haut, corps);
    document.body.appendChild(feuille);
    html.classList.add('lb-ouvert');
    feuille.animate({ transform: ['translateY(100%)', 'translateY(0)'] }, { duration: 380, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    if (window.ajusteLignes) window.ajusteLignes(feuille);
    annonce(feuille, true);
    fermer.focus({ preventScroll: true });
  });
  addEventListener('keydown', function (e) {                       // Échap referme la feuille (et ne quitte pas le projet)
    if (feuille && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); ferme(); }
  }, true);
})();

/* Phrases qui doivent tenir sur une seule ligne quoi qu'il arrive : réduites juste assez si la colonne est trop étroite */
(function () {
  function ajuste(racine) {
    (racine || document).querySelectorAll('.une-ligne').forEach(function (s) {
      s.style.fontSize = '';
      var pw = s.parentElement.clientWidth; if (!pw) return;
      var w = s.getBoundingClientRect().width;
      if (w > pw) s.style.fontSize = (parseFloat(getComputedStyle(s).fontSize) * pw / w * .98) + 'px';
    });
  }
  window.ajusteLignes = ajuste;
  var m; addEventListener('resize', function () { clearTimeout(m); m = setTimeout(function () { ajuste(); }, 120); });
  addEventListener('load', function () { ajuste(); });
  if (document.fonts) document.fonts.ready.then(function () { ajuste(); });
  ajuste();
})();

/* Le Briehly : l'automne. Une branche aux feuilles rouge-orangé pousse depuis le « y » du titre (et des mentions
   du projet en précédent / suivant), se balance et perd parfois une feuille ; sur l'écran du texte, des tas de
   feuilles mortes entourent le texte, et le vent les balaie quand on passe au premier document. */
(function () {
  var main = document.querySelector('main.projet');
  if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var page = main.dataset.effet === 'automne';
  var cibles = [];
  if (page) cibles.push(main.querySelector('.ecran-titre h1'));
  main.querySelectorAll('.suite b[data-effet="automne"]').forEach(function (b) { cibles.push(b); });
  if (!cibles.length) return;
  var NS = 'http://www.w3.org/2000/svg';
  var COUL = ['#a8321e', '#c2421f', '#d45a24', '#e0742b', '#b8461a', '#e6923a', '#8e2a17', '#cf5a1e'];
  var hasard = function (a, b) { return a + Math.random() * (b - a); };
  var au = function (t) { return t[Math.floor(Math.random() * t.length)]; };
  var dort = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  /* deux formes de feuilles, définies une fois */
  var defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0);
  defs.style.position = 'absolute'; defs.setAttribute('aria-hidden', 'true');
  defs.innerHTML = '<symbol id="feuille-a" viewBox="0 0 20 30"><path d="M10 1C17 8 18 18 10 29 2 18 3 8 10 1Z"/><path d="M10 4V28" stroke="rgba(60,20,10,.35)" stroke-width="1" fill="none"/></symbol>' +
    '<symbol id="feuille-b" viewBox="0 0 20 30"><path d="M10 1C13 5 17 5 15 9 19 10 19 14 15 15 18 18 16 22 12 21L11 29H9L8 21C4 22 2 18 5 15 1 14 1 10 5 9 3 5 7 5 10 1Z"/><path d="M10 5V28" stroke="rgba(60,20,10,.35)" stroke-width="1" fill="none"/></symbol>';
  document.body.appendChild(defs);
  function feuille(taille, parent) {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'feuille-morte'); s.setAttribute('viewBox', '0 0 20 30');
    s.style.width = taille + 'px'; s.style.height = taille * 1.5 + 'px'; s.style.color = au(COUL);
    var u = document.createElementNS(NS, 'use'); u.setAttribute('href', Math.random() < .55 ? '#feuille-a' : '#feuille-b'); s.appendChild(u);
    if (parent) parent.appendChild(s); return s;
  }

  /* ---- la branche : le « y » devient la branche, des rameaux et des feuilles lui poussent dessus ;
          un petit rameau avant le « B ». Tout reste accroché aux lettres quand la page change de taille ---- */
  function branche(el) {
    el.classList.add('automne-titre');
    var graine = Math.floor(Math.random() * 1e9), svg = null, traits = [], feuilles = [], fs = 16, poussee = false;
    function construire() {
      var a0 = graine >>> 0;                                            // hasard « rejouable » : même branche après un redimensionnement
      var rnd = function () { a0 = (a0 + 0x6D2B79F5) >>> 0; var t = a0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      var hz = function (a, b) { return a + rnd() * (b - a); };
      if (svg) svg.remove();
      traits = []; feuilles = [];
      var tn = null, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t;
      while ((t = w.nextNode())) if (t.data.trim() && !(t.parentNode.closest && t.parentNode.closest('svg'))) tn = t;
      if (!tn) return;
      var i = tn.data.replace(/\s+$/, '').length - 1;
      var rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 1);
      var r = rg.getBoundingClientRect(), b = el.getBoundingClientRect(); fs = parseFloat(getComputedStyle(el).fontSize);
      var X = r.left - b.left, Y = r.top - b.top, w0 = r.width, h0 = r.height;
      var by = Y - fs * .9, W = X + w0 + fs * 1.7, H = h0 + fs * 1.6;
      svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'branche'); svg.setAttribute('aria-hidden', 'true');
      svg.style.left = '0px'; svg.style.top = by + 'px'; svg.style.width = W + 'px'; svg.style.height = H + 'px';
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var pt = function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); };
      var groupe = function (origine, cls) {
        var g = document.createElementNS(NS, 'g'); if (cls) g.setAttribute('class', cls);
        g.style.transformOrigin = origine[0] + 'px ' + origine[1] + 'px'; svg.appendChild(g); return g;
      };
      var trait = function (g, a, e, ep, retard, duree) {
        var c = [(a[0] + e[0]) / 2 + (e[1] - a[1]) * .25, (a[1] + e[1]) / 2 - (e[0] - a[0]) * .25];
        var p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M' + pt(a) + 'Q' + pt(c) + ' ' + pt(e)); p.setAttribute('class', 'rameau');
        p.style.strokeWidth = ep + 'px'; g.appendChild(p); traits.push([p, retard, duree]);
      };
      var feuillage = function (g, bouts, fixe) {
        bouts.forEach(function (bo) {
          var n = fixe || 1 + Math.floor(rnd() * 2);
          for (var k = 0; k < n; k++) {
            var tl = fs * hz(.17, .27), u = document.createElementNS(NS, 'use');
            u.setAttribute('href', rnd() < .55 ? '#feuille-a' : '#feuille-b');
            u.setAttribute('width', tl); u.setAttribute('height', tl * 1.5); u.setAttribute('x', -tl / 2); u.setAttribute('y', -tl * 1.5);
            var fg = document.createElementNS(NS, 'g'); fg.setAttribute('class', 'feuille-branche'); fg.style.color = COUL[Math.floor(rnd() * COUL.length)];
            fg.setAttribute('transform', 'translate(' + (bo[0][0] + hz(-2, 2)) + ' ' + (bo[0][1] + hz(-2, 2)) + ') rotate(' + hz(-170, 170).toFixed(0) + ')');
            var inner = document.createElementNS(NS, 'g'); inner.appendChild(u); fg.appendChild(inner);
            g.appendChild(fg); feuilles.push([inner, bo[1] + hz(0, 350), fg]);
          }
        });
      };
      /* le « y » */
      var P = function (u, v) { return [X + w0 * u, Y - by + h0 * v]; };
      var bras = P(.86, .34), gauche = P(.16, .34), noeud = P(.5, .62);
      var gy = groupe(noeud), bouts = [];
      var rameau = function (g, liste, a, ang, l, retard, milieu) {
        var e = [a[0] + Math.cos(ang) * l, a[1] + Math.sin(ang) * l];
        trait(g, a, e, fs * .035, retard, 500); liste.push([e, retard + 450]);
        if (milieu !== false) liste.push([[(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], retard + 250]);
        return e;
      };
      var e1 = rameau(gy, bouts, bras, -.75, fs * .62, 0);
      rameau(gy, bouts, e1, -.2, fs * .32, 450); rameau(gy, bouts, e1, -1.35, fs * .26, 500);
      rameau(gy, bouts, bras, .15, fs * .42, 150);
      rameau(gy, bouts, gauche, -2.1, fs * .34, 250);
      rameau(gy, bouts, noeud, -.1, fs * .3, 300);
      [bras, gauche, noeud].forEach(function (a, k) { bouts.push([a, 100 + k * 120]); });   // rien sous le « y » : le sous-titre reste lisible
      feuillage(gy, bouts);
      /* le petit rameau avant le « B » : il a sa propre base, il ne flotte pas */
      var tB = null, iB = -1, w2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t2;
      while ((t2 = w2.nextNode()) && iB < 0) { var k2 = t2.data.indexOf('B'); if (k2 >= 0) { tB = t2; iB = k2; } }
      if (tB) {
        var rB = document.createRange(); rB.setStart(tB, iB); rB.setEnd(tB, iB + 1);
        var qb = rB.getBoundingClientRect();
        var ab = [qb.left - b.left + fs * .02, qb.top - b.top - by + qb.height * .42];
        var gb = groupe(ab, 'b'), bb = [];
        var eb = rameau(gb, bb, ab, -2.75, fs * .34, 350, true);          // le bout et le milieu du rameau
        rameau(gb, bb, [(ab[0] + eb[0]) / 2, (ab[1] + eb[1]) / 2], -2.2, fs * .15, 550, false);   // une petite tige de côté
        bb.push([[ab[0] - fs * .05, ab[1] - fs * .05], 650]);           // et contre le « B »
        feuillage(gb, bb, 2);                                            // deux feuilles à chaque endroit : au moins cinq
      }
      el.appendChild(svg);
      if (poussee) svg.classList.add('vivante');                         // déjà poussée : redessinée telle quelle
    }
    var pousse = function () {
      poussee = true;
      traits.forEach(function (tr) {
        var l = tr[0].getTotalLength(); tr[0].style.strokeDasharray = l; tr[0].style.strokeDashoffset = l;
        tr[0].animate({ strokeDashoffset: [l, 0] }, { duration: tr[2], delay: tr[1], easing: 'cubic-bezier(.3, .1, .3, 1)', fill: 'backwards' });
        tr[0].style.strokeDashoffset = 0;
      });
      feuilles.forEach(function (f) { f[0].animate({ transform: ['scale(0)', 'scale(1.15)', 'scale(1)'] }, { duration: 700, delay: f[1], easing: 'ease-out', fill: 'backwards' }); });
      setTimeout(function () { if (svg) svg.classList.add('vivante'); }, 1400);
    };
    construire();
    /* avant de pousser, on la cache ; elle suit le titre quand la page change de taille */
    if (svg) svg.style.visibility = 'hidden';
    var minuteur, refait = function () { clearTimeout(minuteur); minuteur = setTimeout(function () { var cache = !poussee; construire(); if (cache && svg) svg.style.visibility = 'hidden'; }, 120); };
    addEventListener('resize', refait);
    if (window.ResizeObserver) new ResizeObserver(refait).observe(el);
    var montre = function () { if (svg) svg.style.visibility = ''; pousse(); };
    /* elle pousse quand on la voit pour la première fois ; puis perd de temps en temps une feuille */
    var vue = false;
    new IntersectionObserver(function (es) { if (es[0].isIntersecting && !vue) { vue = true; setTimeout(montre, 600); chute(); } }, { threshold: .5 }).observe(el);
    async function chute() {
      await dort(4000);
      for (;;) {
        await dort(hasard(7000, 13000));
        if (!el.isConnected) return;
        if (document.hidden) continue;
        if (!feuilles.length) continue;
        var f = au(feuilles), rb = f[2].getBoundingClientRect(); if (!rb.width) continue;
        var c = feuille(rb.width * .9); c.classList.add('feuille-chute');
        c.style.left = rb.left + 'px'; c.style.top = rb.top + 'px'; c.style.color = f[2].style.color; document.body.appendChild(c);
        f[0].animate({ transform: ['scale(1)', 'scale(0)'] }, { duration: 150, fill: 'forwards' });
        var h = fs * hasard(2.5, 4.5), k = [];
        for (var j = 0; j <= 10; j++) k.push({ transform: 'translate(' + (Math.sin(j * .9) * fs * .35 + j * fs * .05).toFixed(1) + 'px,' + (h * j / 10).toFixed(1) + 'px) rotate(' + (j * 38 * (Math.random() < .5 ? 1 : -1)).toFixed(0) + 'deg)', opacity: j < 7 ? 1 : (10 - j) / 3 });
        c.animate(k, { duration: 3200, easing: 'ease-in', fill: 'forwards' }).finished.then(function () { c.remove(); });
        await dort(4000);
        f[0].animate({ transform: ['scale(0)', 'scale(1)'] }, { duration: 900, easing: 'ease-out', fill: 'forwards' });   // repousse
      }
    }
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
    cibles.forEach(branche);
    if (page) document.addEventListener('feuille', function (e) { if (e.detail.ouverte) setTimeout(function () { branche(e.detail.titre); }, 400); });
  });

  /* ---- pendant qu'on lit, des feuilles tombent du haut de l'écran et forment deux ou trois tas,
          vus en élévation, posés sur une ligne sous le texte ; les tas restent ---- */
  if (!page) return;
  var ecran = main.querySelector('.ecran-texte');
  if (!ecran) return;
  ecran.classList.add('automne-texte');
  var calque = document.createElement('div'); calque.className = 'tas-feuilles'; calque.setAttribute('aria-hidden', 'true'); ecran.appendChild(calque);
  var DOUX = ['#b0664e', '#c4835c', '#a65a44', '#cf9a6c', '#9a5442', '#bd7552', '#c99068', '#b45d3c'];
  var sol = 0, centres = [], bacs = {}, nb = 0, MAX = 140, enCours = false, visible = false;
  function prepare() {                                                // la ligne du sol : juste sous le texte
    var b = ecran.getBoundingClientRect(), bas = 0;
    ecran.querySelectorAll('dt, dd, .p-texte p, .texte-ouvrir').forEach(function (n) {
      if (!n.offsetParent) return;
      var dy = 0, a = n.closest('.p-corps > *'); if (a) dy = new DOMMatrix(getComputedStyle(a).transform).m42;
      bas = Math.max(bas, n.getBoundingClientRect().bottom - dy - b.top);
    });
    sol = Math.min(b.height - 4, bas + 26);
    if (!centres.length) {
      var W = b.width, n = Math.random() < .5 ? 2 : 3;
      centres = n === 2 ? [W * hasard(.12, .3), W * hasard(.6, .85)] : [W * hasard(.08, .22), W * hasard(.42, .58), W * hasard(.78, .94)];
    }
  }
  var haut = function (x) { var h = 0; for (var k = Math.floor((x - 6) / 3); k <= Math.floor((x + 6) / 3); k++) h = Math.max(h, bacs[k] || 0); return h; };
  function tombe() {
    if (nb >= MAX) return;
    nb++;
    var c = au(centres), h0 = haut(c), sig = 12 + h0 * 1.6, x, essai = 0;
    do { x = c + (Math.random() + Math.random() + Math.random() - 1.5) * sig * 1.3; sig *= 1.25; }   // en monticule,
    while (haut(x) > 20 && ++essai < 8);                                                          // qui s'étale sans jamais monter jusqu'au texte
    var tl = hasard(9, 15), h = Math.min(haut(x), 20), y = sol - h - tl * .35;
    var b = ecran.getBoundingClientRect(), y0 = -b.top - 40;                          // depuis le haut de l'écran
    var f = feuille(tl, calque); f.style.color = au(DOUX); f.style.left = x + 'px'; f.style.top = '0px';
    var rot = hasard(-75, 75), ech = hasard(.45, .75), x0 = x + hasard(-60, 60), k = [], n = 12;
    for (var j = 0; j <= n; j++) {
      var u = j / n, yy = y0 + (y - y0) * u, xx = x0 + (x - x0) * u + Math.sin(u * 9 + nb) * 18 * (1 - u);
      k.push({ transform: 'translate(-50%,-50%) translate(0px,' + yy.toFixed(1) + 'px) translateX(' + (xx - x).toFixed(1) + 'px) rotate(' + (j < n ? (rot + j * 47 * (nb % 2 ? 1 : -1)) : rot).toFixed(0) + 'deg) scaleY(' + (j < n ? 1 : ech) + ')', opacity: j === 0 ? 0 : 1 });
    }
    f.animate(k, { duration: hasard(2600, 4400), easing: 'linear', fill: 'forwards' });
    for (var q = Math.floor((x - 7) / 3); q <= Math.floor((x + 7) / 3); q++) {        // le tas monte un peu
      var dd = Math.abs(q * 3 - x); bacs[q] = Math.max(bacs[q] || 0, h + tl * .3 * Math.max(0, 1 - dd / 9));
    }
  }
  async function pluie() {
    if (enCours) return; enCours = true;
    prepare();
    while (visible && nb < MAX) {
      if (!document.hidden) tombe();
      await dort(hasard(250, 650));
    }
    enCours = false;
  }
  new IntersectionObserver(function (es) {
    visible = es[es.length - 1].intersectionRatio >= .55;
    if (visible) setTimeout(pluie, 600);
  }, { threshold: [0, .55] }).observe(ecran);
})();

// It's about space! : diagrammes animés, du collier de salles de bains au plan masse.
// Ils tournent quand l'écran est visible ; à la fin, on passe à l'écran suivant (le plan masse)
// sans que rien ne bouge : la dernière image est exactement celle de l'écran suivant.
(function () {
  var hotes = document.querySelectorAll('.diag-anim');
  if (!hotes.length) return;
  var calme = matchMedia('(prefers-reduced-motion: reduce)');
  function charger(src) {
    return new Promise(function (ok, ko) {
      if (window.creerDiagramme) return ok();
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s);
    });
  }
  hotes.forEach(function (h) {
    var sec = h.closest('.ecran'), suiv = sec && sec.nextElementSibling;
    while (suiv && !(suiv.classList.contains('ecran-doc') && suiv.getClientRects().length)) suiv = suiv.nextElementSibling;
    var imgSuiv = suiv && suiv.querySelector('.imgs img');
    var A = null, t = 0, actif = false, der = 0, rq = 0, parti = false, termine = false;
    function cible() {
      if (!imgSuiv || !imgSuiv.naturalWidth) return null;
      // position de l'image dans son cadre (indépendante du glissement d'arrivée de l'écran), reportée dans notre cadre
      var r = imgSuiv.getBoundingClientRect(), n = imgSuiv.closest('.imgs').getBoundingClientRect(), s = h.closest('.imgs').getBoundingClientRect(), hh = h.getBoundingClientRect();
      return { x: r.left - n.left + s.left - hh.left, y: r.top - n.top + s.top - hh.top, w: r.width, h: r.height };
    }
    function fin() {
      termine = true;
      if (!actif || !suiv) return;
      var entete = document.querySelector('.entete'), haut = entete ? entete.offsetHeight : 0;
      var s = sec.getBoundingClientRect();
      if (Math.abs(s.top - haut) > 3) return;                  // l'écran n'est pas posé : on garde la dernière image
      suiv.classList.add('vu'); suiv.removeAttribute('data-sens');
      window.scrollBy({ top: suiv.getBoundingClientRect().top - s.top, behavior: 'instant' });
    }
    function boucle(now) {
      rq = 0; if (!actif || !A) return;
      if (der) t = Math.min(A.duree, t + Math.min(0.1, (now - der) / 1000));
      der = now; A.rendre(t);
      if (t < A.duree) rq = requestAnimationFrame(boucle);
    }
    function lance() {
      if (!actif || !A || rq) return;
      if (calme.matches) { A.rendre(A.T.e6 - 0.4); return; }
      if (termine) { termine = false; t = 0; }
      der = 0; rq = requestAnimationFrame(boucle);
    }
    function prepare() {
      if (parti) return; parti = true;
      if (imgSuiv) { imgSuiv.loading = 'eager'; if (imgSuiv.decode) imgSuiv.decode().catch(function () {}); }
      Promise.all([charger(h.dataset.js), fetch(h.dataset.src).then(function (r) { return r.json(); })]).then(function (r) {
        A = window.creerDiagramme(h, r[1], { planImg: h.dataset.plan, cible: cible, fin: fin, titre: h.getAttribute('aria-label') });
        if ('ResizeObserver' in window) new ResizeObserver(function () { A.taille(); A.rendre(t); }).observe(h);
        lance();
      });
    }
    h.diagAller = function (x) { t = x; termine = false; if (A) A.rendre(t); lance(); };   // pour vérifier un moment précis
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) prepare(); }, { rootMargin: '100% 0px' }).observe(h);
    new IntersectionObserver(function (es) {
      var avant = actif; actif = es[0].isIntersecting && !document.hidden;
      if (actif && !avant) lance();
      // à l'approche de la fin, l'écran suivant est déjà en place (sans glissement visible au passage)
    }, { threshold: 0.35 }).observe(h);
    document.addEventListener('visibilitychange', function () { if (document.hidden) actif = false; else if (h.getBoundingClientRect().bottom > 0 && h.getBoundingClientRect().top < innerHeight) { actif = true; lance(); } });
    setInterval(function () { if (A && suiv && t > A.T.e6 && !suiv.classList.contains('vu')) { suiv.classList.add('vu'); suiv.removeAttribute('data-sens'); } }, 500);
  });
})();

// Le dessin de Jeanne (viewBox 0 0 160 132) : un corps commun, des bras et des accessoires selon la scène.
var JEANNE_DESSIN = '<svg viewBox="0 0 160 132" aria-hidden="true">' +
  '<g class="fig" fill="none" stroke="#151514" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
  // corps : gilet, col Claudine, boutons
  '<path fill="#fff" d="M18 132C20 106 33 93 49 89L61 89C77 93 90 106 92 132"/>' +
  '<path d="M52.5 97L51 132M57.5 97L59 132"/>' +
  '<circle cx="52.3" cy="108" r="1.1" fill="#151514"/><circle cx="51.8" cy="120" r="1.1" fill="#151514"/>' +
  '<path fill="#fff" d="M49 88.5C43.5 92 44.5 99 52 97L55 94.5L58 97C65.5 99 66.5 92 61 88.5"/>' +
  '<path d="M49.5 81.5L49.5 89M60.5 81.5L60.5 89"/>' +
  // tête
  '<g class="tete">' +
  '<circle fill="#ebe8e1" cx="55" cy="32" r="7"/><path d="M52 30.8C53.2 28.2 57 28.3 57.8 31C58.3 33.2 55.8 34.6 54.6 33.2"/>' +
  '<ellipse fill="#fff" cx="55" cy="62" rx="18.5" ry="20.5"/>' +
  '<path fill="#ebe8e1" d="M36.2 60C34.2 44 44 37.6 55 37.6C66 37.6 75.8 44 73.8 60C72.6 55 70.6 51.6 67.6 50.4C64.6 52.4 60.6 50.4 58.6 48C56 51 50.6 52 47.4 49.6C44.2 51.8 39.4 53.6 36.2 60Z"/>' +
  '<path d="M41 52.5C42.6 50.6 44.4 50 46 50.6M62 49.8C64.2 51 65.8 51.2 67.4 50.4" stroke-width=".9"/>' +
  '<path d="M36.7 58.6C33.6 58.4 33.4 65.6 37 66.4M73.3 58.6C76.4 58.4 76.6 65.6 73 66.4"/>' +
  '<circle cx="36.4" cy="69.2" r="1.3" fill="#fff"/><circle cx="73.6" cy="69.2" r="1.3" fill="#fff"/>' +
  '<g class="joues" stroke="none" fill="#f0b9ae" opacity=".7"><circle class="joue" cx="44" cy="71" r="3.3"/><circle class="joue" cx="66" cy="71" r="3.3"/></g>' +
  '<path class="sourcils" d="M43.4 54.6Q47 52.8 50.4 54.4M59.6 54.4Q63 52.8 66.6 54.6" stroke-width="1.1"/>' +
  '<g class="yeux" fill="#151514" stroke="none"><ellipse class="oeil-g" cx="47" cy="62" rx="1.15" ry="1.45"/><ellipse class="oeil-d" cx="63" cy="62" rx="1.15" ry="1.45"/></g>' +
  '<path class="yeux-rieurs" d="M44.6 63Q47 60.4 49.4 63M60.6 63Q63 60.4 65.4 63" stroke-width="1.2" style="display:none"/>' +
  '<path class="clin" d="M60.6 62.4Q63 64.2 65.4 62.4" stroke-width="1.2" style="display:none"/>' +
  '<circle cx="47" cy="62" r="6.2"/><circle cx="63" cy="62" r="6.2"/>' +
  '<path d="M53.2 61.2Q55 59.4 56.8 61.2M40.8 61L36.8 59.4M69.2 61L73.2 59.4"/>' +
  '<path d="M33.6 63.4L31.6 62.8M33.8 65.4L31.8 65.8M76.4 63.4L78.4 62.8M76.2 65.4L78.2 65.8" stroke-width=".8"/>' +
  '<path d="M55.4 64.6Q53.4 68.6 55.8 69.6"/>' +
  '<path class="bouche" d="M49.4 74.2Q55 79.6 60.6 74.2"/>' +
  '<ellipse class="bouche-o" cx="55" cy="75.6" rx="2" ry="2.4" style="display:none"/>' +
  '</g>' +
  // bras qui fait coucou
  '<g class="bras bras-coucou" style="display:none">' +
  '<path fill="#fff" d="M79 114C84 100 88.5 89 92 78.5L100.6 81.4C97.6 92.6 93.8 103.8 89 116"/>' +
  '<path d="M91 82.6L99.6 85.4" stroke-width="1"/>' +
  '<path fill="#fff" d="M93.4 78.6C92.2 72 93.6 63.6 97 64.2C97.6 59.2 101 59 101.8 63C102.6 59 106 59.6 106 63.6C108.2 61.2 110.2 63 109.4 67.6C108.8 73.8 105.6 78.4 100.6 80.4Z"/>' +
  '<path fill="#fff" d="M93.6 74.2C90.6 72.6 89.6 68.6 91.8 67.8C93.4 67.4 94.4 69.6 94.6 71.2"/>' +
  '<path d="M97 64.2L97.6 70.6M101.8 63L101.6 70.2M106 63.6L105 70" stroke-width=".9"/>' +
  '</g>' +
  // main posée sur le cœur
  '<g class="bras bras-moi" style="display:none">' +
  '<path fill="#fff" d="M87 126C83 115 77 108.6 68.6 104.4L65 110.6C71.6 113 76.4 117.6 78.6 128Z"/>' +
  '<path fill="#fff" d="M62.2 98.2C66 96.8 69.8 98.8 70.2 102.2C70.6 105.6 67.6 108 63.8 107.6C61.4 107.4 60 105.4 60.2 103.2C60.4 100.8 60.8 98.8 62.2 98.2Z"/>' +
  '<path d="M61.6 101.2L66.6 100.2M61.4 103.8L66.8 103.2" stroke-width=".8"/>' +
  '</g>' +
  // bras qui montre du doigt (épaule en 84,108 ; tourné par la scène)
  '<g class="bras bras-pointe" style="display:none"><g class="pointe-rot">' +
  '<path fill="#fff" d="M82 103C92 102 104 101.4 112 101.8L112.6 110.2C104 110.8 92 111.6 83 113Z"/>' +
  '<path d="M108.6 101.9L109.2 110.3" stroke-width="1"/>' +
  '<path fill="#fff" d="M112.4 101.8C116 99.6 121.8 100.6 122.6 104C123.2 108.4 119.4 111.6 115.2 111.1C113.4 110.9 112.4 109.8 112.4 108.4Z"/>' +
  '<path fill="#fff" d="M121.2 102.2L130.6 102C132.8 102 132.8 105.4 130.6 105.4L122.6 105.6"/>' +
  '<path d="M116.4 105.2L119.6 105.1M116.2 107.8L119.2 107.7" stroke-width=".8"/>' +
  '</g></g>' +
  // deux mains qui tiennent un livre ouvert
  '<g class="bras bras-livre" style="display:none">' +
  '<path fill="#fff" d="M28 124C30 114 34 107 39 103L44.5 106.6C40.6 110.6 37.6 117 36.2 126Z"/>' +
  '<path fill="#fff" d="M82 124C80 114 76 107 71 103L65.5 106.6C69.4 110.6 72.4 117 73.8 126Z"/>' +
  '<path fill="#fff" d="M55 99.4C49 96.6 43.4 96 38.6 97.4L39.4 112.4C44.2 111 49.4 111.6 55 114.4C60.6 111.6 65.8 111 70.6 112.4L71.4 97.4C66.6 96 61 96.6 55 99.4Z"/>' +
  '<path d="M55 99.4L55 114.4M42 101.4L51.6 103.2M42 104.6L51.6 106.4M42 107.8L49 109M58.4 103.2L68 101.4M58.4 106.4L68 104.6M58.4 109.6L65 108.4" stroke-width=".7"/>' +
  '<path class="page" fill="#fff" d="M55 99.4C61 96.6 66.6 96 71.4 97.4L70.6 112.4C65.8 111 60.6 111.6 55 114.4Z" style="display:none"/>' +
  '<circle fill="#fff" cx="40.4" cy="106.4" r="3.4"/><circle fill="#fff" cx="69.6" cy="106.4" r="3.4"/>' +
  '</g>' +
  // l'arrosoir et le pot de fleurs
  '<g class="bras bras-arrosoir" style="display:none">' +
  '<g class="pot"><path fill="#fff" d="M126 120L144 120L142 132L128 132Z"/><path d="M125 120L145 120" stroke-width="1.6"/>' +
  '<g class="pousse"><path d="M135 120C134.6 114 133.4 110 131 106.6M135 120C135.6 113 137.4 109.6 140.4 107.4M135 120L135.2 110.4" stroke-width="1.1"/>' +
  '<path fill="#fff" stroke-width=".9" d="M131 106.6C127.4 106.8 125.8 103.2 127.2 100.6C129.6 101 131.4 103.4 131 106.6Z"/>' +
  '<path fill="#fff" stroke-width=".9" d="M140.4 107.4C141.2 103.8 144.8 102.8 146.8 104.6C145.6 107 143 108.4 140.4 107.4Z"/>' +
  '<path fill="#fff" stroke-width=".9" d="M135.2 110.4C133.4 107.4 134.6 103.6 137.2 102.8C138.2 105.6 137.6 108.8 135.2 110.4Z"/></g></g>' +
  '<path fill="#fff" d="M80 114C86 106 92 100 99 96.6L102.4 103C96 106.4 91 111.4 87.4 118Z"/>' +
  '<g class="arrosoir">' +
  '<path fill="#fff" d="M101 88.4L115.4 88.4L117.4 103.6L99 103.6Z"/>' +
  '<path d="M103 88.4C103.4 82 113 82 113.4 88.4"/>' +
  '<path fill="#fff" d="M116.6 95.6L128.4 87.2L129.6 88.8L117.2 99.2Z"/>' +
  '<ellipse fill="#fff" cx="130.2" cy="87.4" rx="2.4" ry="3.2" transform="rotate(-36 130.2 87.4)"/>' +
  '<path d="M104 93.6L112.8 93.6" stroke-width=".8"/>' +
  '<circle fill="#fff" cx="101.6" cy="98.6" r="3.3"/>' +
  '</g>' +
  '<g class="gouttes" fill="#9cc6dc" stroke="#151514" stroke-width=".7">' +
  '<path d="M0 -3C1.4 -1 2 0.4 2 1.4A2 2 0 0 1 -2 1.4C-2 0.4 -1.4 -1 0 -3Z"/>' +
  '<path d="M0 -3C1.4 -1 2 0.4 2 1.4A2 2 0 0 1 -2 1.4C-2 0.4 -1.4 -1 0 -3Z"/>' +
  '<path d="M0 -3C1.4 -1 2 0.4 2 1.4A2 2 0 0 1 -2 1.4C-2 0.4 -1.4 -1 0 -3Z"/>' +
  '</g>' +
  '</g>' +
  // les poings serrés contre le cœur
  '<g class="bras bras-coeur" style="display:none">' +
  '<path fill="#fff" d="M30 124C33 112 40 104 48 100.5L51 106C45 109 40 115 38 126Z"/>' +
  '<path fill="#fff" d="M80 124C77 112 70 104 62 100.5L59 106C65 109 70 115 72 126Z"/>' +
  '<g class="poings">' +
  '<path fill="#fff" d="M46.6 98.6C49 95.8 54.4 96.4 55.2 99.6C56 103 53 105.6 49.6 105C47 104.6 45.6 101.4 46.6 98.6Z"/>' +
  '<path fill="#fff" d="M63.4 98.6C61 95.8 55.6 96.4 54.8 99.6C54 103 57 105.6 60.4 105C63 104.6 64.4 101.4 63.4 98.6Z"/>' +
  '<path d="M48.6 99.4L52.4 99M57.6 99L61.4 99.4M48.4 102L52 101.8M58 101.8L61.6 102" stroke-width=".8"/>' +
  '</g>' +
  '</g>' +
  // les mains en cœur devant la poitrine
  '<g class="bras bras-mains-coeur" style="display:none">' +
  '<path fill="#fff" d="M30 124C33 113 38 105 45 99.6L49.6 104.6C43.6 109 40 115.4 38.6 126Z"/>' +
  '<path fill="#fff" d="M80 124C77 113 72 105 65 99.6L60.4 104.6C66.4 109 70 115.4 71.4 126Z"/>' +
  '<g class="mains-coeur">' +
  '<path fill="#fff" d="M55 112.6C44.6 105 39.8 99.4 42.2 93.4C44.4 88.4 50.8 88.2 55 93.2C59.2 88.2 65.6 88.4 67.8 93.4C70.2 99.4 65.4 105 55 112.6Z"/>' +
  '<path fill="#f3b3aa" d="M55 106.4C48.8 101.8 46.4 98.4 47.8 95.4C49 93 52.6 93 55 96.4C57.4 93 61 93 62.2 95.4C63.6 98.4 61.2 101.8 55 106.4Z"/>' +
  '</g>' +
  '</g>' +
  // la main en visière au-dessus des yeux
  '<g class="bras bras-visiere" style="display:none">' +
  '<path fill="#fff" d="M74 116C83 106 90 96 94.4 83L102.4 86.4C97.6 100 88.6 110.6 80.6 119Z"/>' +
  '<path fill="#fff" d="M102 87.6C100.4 73.6 87 61.4 72.6 52.2L68.4 57.6C81.6 66 92 75.6 94.4 84.6Z"/>' +
  '<path d="M84.4 60.8L80.4 66.4" stroke-width="1"/>' +
  '<path fill="#fff" d="M42.6 51.8C50 48.6 60 47.2 70 47.8C72.8 48 73 51.8 70.6 52.4C61 53.4 51.2 55 44.4 56.2C41.8 56.6 41 53 42.6 51.8Z"/>' +
  '<path d="M50 51.4L56 50.6M49.4 53.8L57 52.8" stroke-width=".8"/>' +
  '</g>' +
  // petits cœurs
  '<g class="coeurs" fill="#e88f86" stroke="none">' +
  '<path d="M0 2.8C-3.8 0 -4.6 -2.4 -3.2 -3.6C-2 -4.6 -0.6 -3.8 0 -2.6C0.6 -3.8 2 -4.6 3.2 -3.6C4.6 -2.4 3.8 0 0 2.8Z"/>' +
  '<path d="M0 2.8C-3.8 0 -4.6 -2.4 -3.2 -3.6C-2 -4.6 -0.6 -3.8 0 -2.6C0.6 -3.8 2 -4.6 3.2 -3.6C4.6 -2.4 3.8 0 0 2.8Z"/>' +
  '<path d="M0 2.8C-3.8 0 -4.6 -2.4 -3.2 -3.6C-2 -4.6 -0.6 -3.8 0 -2.6C0.6 -3.8 2 -4.6 3.2 -3.6C4.6 -2.4 3.8 0 0 2.8Z"/>' +
  '</g>' +
  '</g>' +
  '</svg>';

/* Les Tilleuls de Jeanne : Jeanne, petite mamie à lunettes, vient dire un mot ici et là.
   Sur « Jeanne » : « C'est moi ! » · sous « convivial » : « Important ! » · sur le plan de situation : « J'habite ici ! »
   · sur le plan des deux chambres : « C'est ma chambre ! » · sur les photos de maquette : « J'aime lire ! » puis
   « T'as vu mes plantes ? ». Chaque scène a son geste. Un clic sur elle : « bisous ! ». */
(function () {
  var main = document.querySelector('main.projet');
  if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var page = main.dataset.effet === 'jeanne';
  var mentions = [];
  if (!page) return;

  var cadre = document.createElement('div');
  cadre.className = 'jeanne'; cadre.setAttribute('aria-hidden', 'true');
  cadre.innerHTML = JEANNE_DESSIN;
  document.body.appendChild(cadre);
  var bulle = document.createElement('div'); bulle.className = 'jeanne-bulle'; bulle.setAttribute('aria-hidden', 'true'); document.body.appendChild(bulle);
  var svg = cadre.querySelector('svg'), fig = svg.querySelector('.fig');
  var $ = function (s) { return svg.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(svg.querySelectorAll(s)); };
  var dort = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var fini = function (a) { return a && a.finished ? a.finished.catch(function () {}) : dort(0); };
  var vis = function (el, v) { if (el) el.style.display = v ? '' : 'none'; };
  var C = { x: 0, y: 0, W: 0, H: 0 };                       // le cadre, en px de la page

  function neutre() {
    $$('.bras').forEach(function (b) { vis(b, false); });
    vis($('.yeux'), true); vis($('.oeil-d'), true); vis($('.yeux-rieurs'), false); vis($('.clin'), false);
    vis($('.bouche'), true); vis($('.bouche-o'), false); vis($('.page'), false);
    $$('.coeurs path, .gouttes path').forEach(function (p) { p.style.opacity = 0; });
    svg.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    $('.pointe-rot').setAttribute('transform', '');
    $('.yeux').setAttribute('transform', ''); $('.sourcils').setAttribute('transform', '');
    $('.arrosoir').setAttribute('transform', ''); $('.pousse').style.transform = 'scale(0)'; $('.bras-visiere').style.transform = '';
    fig.style.transform = ''; fig.style.transformOrigin = ''; fig.setAttribute('transform', '');
    $('.tete').style.transform = '';
  }
  function placer(x, y, H, sens) {                            // x, y : coin haut gauche (px de la page)
    C = { x: x, y: y, W: H * 160 / 132, H: H };
    cadre.style.left = x + 'px'; cadre.style.top = y + 'px'; cadre.style.width = C.W + 'px'; cadre.style.height = H + 'px';
    svg.style.transform = sens === 'gauche' ? 'translateX(100%)' : sens === 'droite' ? 'translateX(-100%)' : 'translateY(100%)';
    cadre.classList.add('visible');
  }
  var pt = function (u, v) { return [C.x + u / 160 * C.W, C.y + v / 132 * C.H]; };  // unités du dessin -> px de la page
  async function dit(texte, u, v, ancre, duree) {
    var p = pt(u, v);
    bulle.textContent = texte;
    bulle.style.fontSize = Math.max(16, C.H * 0.2) + 'px';
    bulle.classList.add('visible');
    var w = bulle.offsetWidth, h = bulle.offsetHeight, k = ancre === 'fin' ? 1 : ancre === 'milieu' ? .5 : 0;
    var gx = Math.max(scrollX + 6, Math.min(p[0] - w * k, scrollX + innerWidth - w - 6));   // toujours lisible, dans l'écran
    bulle.style.left = gx + 'px'; bulle.style.top = (p[1] - h / 2) + 'px';
    bulle.style.transformOrigin = (k * 100) + '% 60%';
    var a = bulle.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .7 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
    await dort(duree || 1600);
    await fini(bulle.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }));
    a.cancel(); bulle.classList.remove('visible');
  }
  function cligne(delai) { return $('.yeux').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)', offset: .5 }, { transform: 'scaleY(1)' }], { duration: 200, delay: delai || 0 }); }
  function coeurs(u, v, n) {                                 // des petits cœurs qui montent
    $$('.coeurs path').slice(0, n || 3).forEach(function (c, i) {
      var dx = (i - 1) * 9;
      c.animate([{ transform: 'translate(' + u + 'px,' + v + 'px) scale(0)', opacity: 1 },
        { transform: 'translate(' + (u + dx * .5) + 'px,' + (v - 10) + 'px) scale(1.1)', opacity: 1, offset: .35 },
        { transform: 'translate(' + (u + dx) + 'px,' + (v - 26) + 'px) scale(.8)', opacity: 1, offset: .9 },
        { transform: 'translate(' + (u + dx) + 'px,' + (v - 30) + 'px) scale(0)', opacity: 1 }],
        { duration: 1300, delay: i * 180, easing: 'ease-out', fill: 'both' });
    });
  }
  async function monte(dur) {
    await fini(svg.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(4%)', offset: .8 }, { transform: 'translateY(7%)' }], { duration: dur || 650, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }));
  }
  async function descend() {
    await fini(svg.animate([{ transform: getComputedStyle(svg).transform }, { transform: 'translateY(100%)' }], { duration: 460, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }));
    cadre.classList.remove('visible');
  }
  // oriente le bras tendu vers un point de la page (le doigt sur la cible)
  function viser(px, py) {
    var e = pt(84, 108), u = C.W / 160, a = Math.atan2((py - e[1]) / u, (px - e[0]) / u) * 180 / Math.PI;
    $('.pointe-rot').setAttribute('transform', 'rotate(' + a.toFixed(1) + ' 84 108)');
  }
  var etroit = function () { return innerWidth < 760 || matchMedia('(orientation: portrait)').matches; };
  var taille = function () { return Math.max(70, Math.min(140, innerHeight * 0.16)); };
  var entete = function () { var e = document.querySelector('.entete'); return e ? e.getBoundingClientRect().bottom : 0; };
  var rect = function (el) { var r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, top: r.top }; };
  function rectMot(racine, mot) {
    var w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), t;
    while ((t = w.nextNode())) {
      var i = t.data.indexOf(mot);
      if (i >= 0 && t.parentNode.getClientRects().length) { var rg = document.createRange(); rg.setStart(t, i); rg.setEnd(t, i + mot.length); var r = rg.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, top: r.top, el: t.parentNode }; }
    }
    return null;
  }

  /* ---------- les scènes ---------- */
  var S = {};
  // « C'est moi ! » : elle sort de derrière son prénom, la main sur le cœur, et sautille
  S.moi = async function (r, fs) {
    var H = Math.min(taille() * 0.85, r.top + fs * .2 - entete() - 6);
    if (H < 46) return;
    placer(r.x + r.w / 2 - 0.34 * H * 160 / 132, r.y + fs * .2 - H, H);
    neutre(); vis($('.bras-moi'), true);
    await monte();
    vis($('.yeux'), false); vis($('.yeux-rieurs'), true);
    svg.animate([{ transform: 'translateY(7%)' }, { transform: 'translateY(-3%)' }, { transform: 'translateY(7%)' }, { transform: 'translateY(0%)' }, { transform: 'translateY(7%)' }], { duration: 760, easing: 'ease-in-out', fill: 'forwards' });
    $$('.joue').forEach(function (j) { j.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 2 }); });
    await dit("C'est moi !", 82, 46, 'debut', 1700);
    vis($('.yeux'), true); vis($('.yeux-rieurs'), false);
    await descend();
  };
  // « Important ! » : sous le mot, elle le montre du doigt en tapotant, les sourcils levés
  S.important = async function (r) {
    var H = taille() * 0.9, W = H * 160 / 132;
    placer(r.x + r.w * 0.55 - 92 / 160 * W, r.y + r.h + 2 - 22 / 132 * H, H);
    neutre(); vis($('.bras-pointe'), true);
    $('.pointe-rot').setAttribute('transform', 'rotate(-72 84 108)');
    await monte(560);
    $('.sourcils').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-2.6px)' }], { duration: 200, fill: 'forwards' });
    vis($('.bouche'), false); vis($('.bouche-o'), true);
    var tape = $('.bras-pointe').animate([{ transform: 'translate(0,0)' }, { transform: 'translate(1.2px,-4px)' }, { transform: 'translate(0,0)' }], { duration: 260, iterations: 4, easing: 'ease-in-out' });
    var d = dit('Important !', 32, 62, 'fin', 1500);
    bulle.animate([{ rotate: '0deg' }, { rotate: '-5deg' }, { rotate: '4deg' }, { rotate: '0deg' }], { duration: 400, delay: 250 });
    await d; tape.cancel();
    vis($('.bouche'), true); vis($('.bouche-o'), false);
    await descend();
  };
  // « J'habite ici ! » : une épingle en cœur tombe sur la résidence, elle surgit à côté et la montre
  S.habite = async function (img) {
    var r = rect(img), bx = r.x + r.w * 0.535, by = r.y + r.h * 0.49;
    var pin = document.createElement('div'); pin.className = 'jeanne-epingle';
    pin.innerHTML = '<svg viewBox="0 0 24 32"><path d="M12 31C12 31 2.4 19.6 2.4 11.8A9.6 9.6 0 0 1 21.6 11.8C21.6 19.6 12 31 12 31Z" fill="#fff" stroke="#151514" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M12 16.4C8.6 13.8 7.8 11.6 9 10.4C10 9.4 11.4 10 12 11.2C12.6 10 14 9.4 15 10.4C16.2 11.6 15.4 13.8 12 16.4Z" fill="#e88f86"/></svg>';
    var ph = Math.max(26, taille() * 0.32);
    pin.style.width = ph * 24 / 32 + 'px'; pin.style.height = ph + 'px'; pin.style.left = (bx - ph * 12 / 32) + 'px'; pin.style.top = (by - ph) + 'px';
    document.body.appendChild(pin);
    await fini(pin.animate([{ transform: 'translateY(-' + (ph * 3) + 'px)' }, { transform: 'translateY(0) scale(1.1,.86)', offset: .62 }, { transform: 'translateY(-' + ph * .3 + 'px)', offset: .8 }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-in' }));
    var H = taille() * 0.82, W = H * 160 / 132;
    placer(bx - ph * 0.5 - 132 / 160 * W, by - 92 / 132 * H, H);
    neutre(); vis($('.bras-pointe'), true);
    viser(bx, by - ph * 0.62);
    await monte(600);
    cligne(200);
    pin.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 500, iterations: 2, easing: 'ease-in-out' });
    coeurs(55, 22, 2);
    await dit("J'habite ici !", 30, 40, 'fin', 1800);
    await descend();
    await fini(pin.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }));
    pin.remove();
  };
  // « C'est ma chambre ! » : elle sort de derrière le plan par la gauche, penchée, et envoie un cœur dans sa chambre
  S.chambre = async function (img) {
    var r = rect(img), rx = r.x + r.w * 0.27, ry = r.y + r.h * 0.5;
    var H = taille() * (etroit() ? 0.7 : 1), W = H * 160 / 132;
    var cote = r.x - scrollX > W * 0.95;
    neutre(); vis($('.bras-pointe'), true);
    if (cote) {
      placer(r.x - W, ry - 104 / 132 * H, H, 'gauche');
      $('.pointe-rot').setAttribute('transform', 'rotate(-4 84 108)');
      fig.style.transformOrigin = '55px 132px';
      await fini(svg.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(-4%)', offset: .8 }, { transform: 'translateX(0)' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }));
      fig.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(7deg)' }], { duration: 400, fill: 'forwards', easing: 'ease-out' });
    } else {
      placer(r.x + r.w * 0.56 - 55 / 160 * W, r.y + H * 0.06 - H, H);
      viser(rx, ry);
      await monte();
    }
    cligne(100);
    // un cœur part du doigt et va se poser dans la chambre
    var depart = cote ? pt(133, 100) : pt(104, 128);
    var c = document.createElement('div'); c.className = 'jeanne-coeur';
    c.innerHTML = '<svg viewBox="-5 -5 10 9"><path d="M0 2.8C-3.8 0 -4.6 -2.4 -3.2 -3.6C-2 -4.6 -0.6 -3.8 0 -2.6C0.6 -3.8 2 -4.6 3.2 -3.6C4.6 -2.4 3.8 0 0 2.8Z" fill="#e88f86"/></svg>';
    var cs = Math.max(14, H * 0.16); c.style.width = cs + 'px'; c.style.height = cs + 'px'; c.style.left = (depart[0] - cs / 2) + 'px'; c.style.top = (depart[1] - cs / 2) + 'px';
    document.body.appendChild(c);
    var dx = rx - depart[0], dy = ry - depart[1];
    c.animate([{ transform: 'translate(0,0) scale(0)' }, { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - 40) + 'px) scale(1)', offset: .5 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.5)', offset: .85 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.2)' }], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' });
    await dit("C'est ma chambre !", 55, 12, 'milieu', 1900);
    c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.2)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(0)' }], { duration: 250, fill: 'forwards' }).finished.then(function () { c.remove(); });
    if (cote) {
      fig.animate([{ transform: 'rotate(7deg)' }, { transform: 'rotate(0deg)' }], { duration: 250, fill: 'forwards' });
      await fini(svg.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], { duration: 460, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }));
      cadre.classList.remove('visible');
    } else await descend();
  };
  // « C'est ici que sont mes tilleuls ! » : trois tilleuls poussent dans le creux du L, elle surgit à côté et les montre
  S.tilleuls = async function (img) {
    var r = rect(img), sx = r.x + r.w * (etroit() ? 0.11 : 0.2), sy = r.y + r.h * 0.66;
    var H = taille() * (etroit() ? 0.62 : 0.85), W = H * 160 / 132;
    var bois = document.createElement('div'); bois.className = 'jeanne-arbres';
    var arbre = function (x, h) {
      var b = 80, cy = b - h * 0.66, rr = h * 0.3, d = '';
      for (var i = 0; i < 9; i++) {
        var a0 = i / 9 * Math.PI * 2, a1 = (i + 1) / 9 * Math.PI * 2, am = (a0 + a1) / 2, k = rr * 1.28;
        if (!i) d += 'M' + (x + rr * Math.cos(a0)).toFixed(1) + ' ' + (cy + rr * Math.sin(a0)).toFixed(1);
        d += 'Q' + (x + k * Math.cos(am)).toFixed(1) + ' ' + (cy + k * Math.sin(am)).toFixed(1) + ' ' + (x + rr * Math.cos(a1)).toFixed(1) + ' ' + (cy + rr * Math.sin(a1)).toFixed(1);
      }
      return '<g class="arbre"><path d="M' + (x - 1.6) + ' ' + b + 'C' + (x - 1.2) + ' ' + (b - h * .2) + ' ' + (x - 1.4) + ' ' + (b - h * .35) + ' ' + (x - 1.8) + ' ' + (cy + rr * .6) +
        'M' + (x + 1.6) + ' ' + b + 'C' + (x + 1.2) + ' ' + (b - h * .2) + ' ' + (x + 1.4) + ' ' + (b - h * .35) + ' ' + (x + 1.8) + ' ' + (cy + rr * .6) + '"/>' +
        '<path fill="#fff" d="' + d + 'Z"/><path d="M' + (x - rr * .4) + ' ' + (cy + rr * .1) + 'Q' + x + ' ' + (cy - rr * .35) + ' ' + (x + rr * .45) + ' ' + (cy - rr * .05) + '" stroke-width=".8"/></g>';
    };
    bois.innerHTML = '<svg viewBox="0 0 180 90"><g fill="none" stroke="#151514" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 10)">' +
      arbre(98, 62) + arbre(127, 76) + arbre(154, 56) + '<path d="M76 80H176" stroke-width="1"/></g></svg>';
    var bh = H * 90 / 132, bw = bh * 2;
    bois.style.width = bw + 'px'; bois.style.height = bh + 'px'; bois.style.left = (sx - bw * 0.16) + 'px'; bois.style.top = (sy - bh) + 'px';
    document.body.appendChild(bois);
    var arbres = Array.prototype.slice.call(bois.querySelectorAll('.arbre'));
    var a0 = arbres.map(function (a, i) { return a.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.12, .92)', offset: .7 }, { transform: 'scale(1)' }], { duration: 650, delay: i * 220, easing: 'cubic-bezier(.3,1.5,.6,1)', fill: 'both' }); });
    await fini(a0[a0.length - 1]);
    placer(sx - 55 / 160 * W, sy - H, H);
    neutre(); vis($('.bras-coeur'), true);
    await monte(620);
    await fini($('.yeux').animate([{ transform: 'translate(0,0)' }, { transform: 'translate(1.6px,.4px)' }], { duration: 300, fill: 'forwards' }));
    arbres.forEach(function (a, i) { a.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 1600, delay: i * 120, iterations: 2, easing: 'ease-in-out' }); });
    await dort(450);
    vis($('.yeux'), false); vis($('.yeux-rieurs'), true);
    // elle serre les poings contre son cœur et se balance de bonheur
    fig.style.transformOrigin = '55px 132px';
    fig.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-3.5deg)' }, { transform: 'rotate(3.5deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0deg)' }], { duration: 1700, easing: 'ease-in-out' });
    var p = $('.poings'); p.style.transformBox = 'view-box'; p.style.transformOrigin = '55px 101px';
    p.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 520, iterations: 3, easing: 'ease-in-out' });
    $$('.joue').forEach(function (j) { j.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 850, iterations: 2 }); });
    coeurs(55, 92, 3);
    await dit('Mes tilleuls !', 55, 8, 'milieu', 2100);
    vis($('.yeux'), true); vis($('.yeux-rieurs'), false);
    await descend();
    await Promise.all(arbres.map(function (a, i) { return fini(a.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 300, delay: i * 90, easing: 'ease-in', fill: 'forwards' })); }));
    bois.remove();
  };
  // « Quelle vue ! » : dans le patio, elle se hisse sur la pointe des pieds, la main en visière, et la vue se dessine
  // devant elle : l'horizon, les collines, la forêt, le canal, le soleil qui se lève et deux oiseaux qui passent
  S.vue = async function (img) {
    var r = rect(img);
    var px0 = r.x + r.w * 0.632, px1 = r.x + r.w * 0.816, py0 = r.y + r.h * 0.265, py1 = r.y + r.h * 0.595;
    var pw = px1 - px0, ph = py1 - py0;
    // la vue, qui remplit le patio
    var VH = 100 * ph / pw, hz = VH * 0.5;
    var vue = document.createElement('div'); vue.className = 'jeanne-vue';
    vue.style.left = px0 + 'px'; vue.style.top = py0 + 'px'; vue.style.width = pw + 'px'; vue.style.height = ph + 'px';
    var arbre = function (x, y, k) { return '<g class="v-arbre"><path d="M' + x + ' ' + y + 'V' + (y - 5 * k) + '"/><circle fill="#fff" cx="' + x + '" cy="' + (y - 7.5 * k) + '" r="' + (4 * k) + '"/></g>'; };
    var rayons = ''; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; rayons += 'M' + (10 * Math.cos(a)).toFixed(1) + ' ' + (10 * Math.sin(a)).toFixed(1) + 'L' + (14 * Math.cos(a)).toFixed(1) + ' ' + (14 * Math.sin(a)).toFixed(1); }
    vue.innerHTML = '<svg viewBox="0 0 100 ' + VH.toFixed(1) + '"><defs><clipPath id="jv-ciel"><rect x="0" y="0" width="100" height="' + hz.toFixed(1) + '"/></clipPath></defs>' +
      '<g fill="none" stroke="#151514" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<g clip-path="url(#jv-ciel)"><g class="v-soleil"><g class="v-rayons"><path d="' + rayons + '"/></g><circle fill="#f6e3a8" r="7"/></g></g>' +
      '<path class="v-trace" d="M4 ' + hz + 'H96"/>' +
      '<path class="v-trace" d="M4 ' + hz + 'C14 ' + (hz - 9) + ' 26 ' + (hz - 11) + ' 38 ' + (hz - 4) + 'C46 ' + (hz - 9) + ' 58 ' + (hz - 10) + ' 70 ' + hz + '"/>' +
      '<g class="v-foret">' + arbre(12, hz - 3, 1) + arbre(20, hz - 6.5, 1.2) + arbre(29, hz - 7, 1) + arbre(47, hz - 5, 1.1) + arbre(55, hz - 6.5, .9) + '</g>' +
      '<path class="v-trace" stroke-width=".8" d="M6 ' + (hz + 9) + 'C18 ' + (hz + 6) + ' 30 ' + (hz + 12) + ' 44 ' + (hz + 9) + 'S70 ' + (hz + 6) + ' 94 ' + (hz + 10) + '"/>' +
      '<path class="v-trace" stroke-width=".8" d="M10 ' + (hz + 15) + 'C24 ' + (hz + 12) + ' 38 ' + (hz + 18) + ' 52 ' + (hz + 15) + 'S78 ' + (hz + 12) + ' 92 ' + (hz + 16) + '"/>' +
      '</g></svg>';
    document.body.appendChild(vue);
    var vs = vue.querySelector('svg'), traces = Array.prototype.slice.call(vs.querySelectorAll('.v-trace'));
    traces.forEach(function (t) { var L = t.getTotalLength(); t.style.strokeDasharray = L; t.style.strokeDashoffset = L; t.dataset.l = L; });
    var arbresV = Array.prototype.slice.call(vs.querySelectorAll('.v-arbre')), soleil = vs.querySelector('.v-soleil'), rayonsG = vs.querySelector('.v-rayons');
    arbresV.forEach(function (a) { a.style.transform = 'scale(0)'; });
    soleil.style.transform = 'translate(76px,' + (hz + 9) + 'px)';
    // Jeanne, plus petite, en bas à droite du patio, tournée vers la gauche
    var H = Math.min(taille() * 0.8, ph * 0.62, pw * 0.7 * 132 / 160), W = H * 160 / 132;
    neutre(); vis($('.bras-visiere'), true);
    fig.setAttribute('transform', 'translate(110 0) scale(-1 1)');
    placer(px1 - pw * 0.06 - 92 / 160 * W, py1 - 3 - H, H);
    var bras = $('.bras-visiere'); bras.style.transformBox = 'view-box'; bras.style.transformOrigin = '80px 116px';
    bras.style.transform = 'rotate(-30deg) translateY(12px)';
    await monte(620);
    // elle regarde autour d'elle, curieuse
    var yeux = $('.yeux'), tete = $('.tete');
    await fini(yeux.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-1.6px,0)' }, { transform: 'translate(-1.6px,0)', offset: .45 }, { transform: 'translate(1.6px,0)', offset: .75 }, { transform: 'translate(1.6px,0)' }], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' }));
    tete.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }], { duration: 300, fill: 'forwards' });
    // la main en visière, sur la pointe des pieds, penchée vers la vue
    bras.animate([{ transform: 'rotate(-30deg) translateY(12px)' }, { transform: 'rotate(4deg) translateY(-1px)', offset: .75 }, { transform: 'rotate(0) translateY(0)' }], { duration: 480, easing: 'ease-out', fill: 'forwards' });
    yeux.animate([{ transform: 'translate(1.6px,0) scaleY(1)' }, { transform: 'translate(1.6px,-.4px) scaleY(.45)' }], { duration: 300, fill: 'forwards' });
    svg.animate([{ transform: 'translateY(7%)' }, { transform: 'translateY(1%)' }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
    fig.style.transformOrigin = '0 0';
    await dort(350);
    // la vue se dessine
    traces.forEach(function (t, i) { t.animate([{ strokeDashoffset: t.dataset.l }, { strokeDashoffset: 0 }], { duration: 900, delay: i * 220, easing: 'ease-in-out', fill: 'forwards' }); });
    arbresV.forEach(function (a, i) { a.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .7 }, { transform: 'scale(1)' }], { duration: 450, delay: 500 + i * 120, easing: 'ease-out', fill: 'forwards' }); });
    soleil.animate([{ transform: 'translate(76px,' + (hz + 9) + 'px)' }, { transform: 'translate(76px,' + (hz - 24) + 'px)' }], { duration: 1600, delay: 700, easing: 'ease-out', fill: 'forwards' });
    rayonsG.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(90deg)' }], { duration: 4000, iterations: Infinity });
    // deux oiseaux traversent, elle les suit des yeux
    var ois = document.createElement('div'); ois.className = 'jeanne-oiseaux';
    var oiseau = '<svg viewBox="0 0 24 10"><path d="M1 5Q6 0 12 6Q18 0 23 5" fill="none" stroke="#151514" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    ois.innerHTML = oiseau + oiseau; document.body.appendChild(ois);
    var tw = Math.max(10, pw * 0.11), x0 = px1 - tw, x1 = px0 + tw * 0.2, y0 = py0 + hz / 100 * pw * 0.28;
    Array.prototype.slice.call(ois.children).forEach(function (o, i) {
      o.style.width = tw * (1 - i * .25) + 'px'; o.style.height = tw * .42 * (1 - i * .25) + 'px'; o.style.left = x0 + 'px'; o.style.top = (y0 + i * tw * .8) + 'px';
      o.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + (x1 - x0) * .5 + 'px,' + (-tw * .5) + 'px)' }, { transform: 'translate(' + (x1 - x0) + 'px,' + (tw * .1) + 'px)' }], { duration: 2200, delay: 1200 + i * 260, easing: 'linear', fill: 'both' });
      o.querySelector('path').animate([{ d: 'path("M1 5Q6 0 12 6Q18 0 23 5")' }, { d: 'path("M1 3Q6 8 12 6Q18 8 23 3")' }], { duration: 230, iterations: 14, direction: 'alternate' });
    });
    yeux.animate([{ transform: 'translate(-1.6px,-.6px) scaleY(.45)' }, { transform: 'translate(1.6px,-.4px) scaleY(.45)' }], { duration: 2200, delay: 1200, easing: 'linear', fill: 'forwards' });
    await dort(3300);
    // émerveillée
    yeux.getAnimations().forEach(function (a) { a.cancel(); });
    await fini(bras.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-30deg) translateY(12px)' }], { duration: 300, fill: 'forwards' }));
    vis(yeux, false); vis($('.yeux-rieurs'), true);
    tete.animate([{ transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-2deg)' }], { duration: 900, easing: 'ease-in-out', fill: 'forwards' });
    svg.animate([{ transform: 'translateY(1%)' }, { transform: 'translateY(-3%)' }, { transform: 'translateY(4%)' }, { transform: 'translateY(1%)' }], { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
    $$('.joue').forEach(function (j) { j.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 800, iterations: 2 }); });
    coeurs(40, 20, 3);
    await dit('Quelle vue !', 16, 26, 'fin', 1900);
    ois.remove();
    vis(yeux, true); vis($('.yeux-rieurs'), false);
    // tout repart : elle redescend, le soleil se couche, la vue s'efface
    var fin = descend();
    soleil.getAnimations().forEach(function (a) { a.cancel(); });
    soleil.animate([{ transform: 'translate(76px,' + (hz - 24) + 'px)' }, { transform: 'translate(76px,' + (hz + 9) + 'px)' }], { duration: 600, easing: 'ease-in', fill: 'forwards' });
    arbresV.forEach(function (a) { a.getAnimations().forEach(function (x) { x.cancel(); }); a.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }); });
    await Promise.all(traces.map(function (t) { t.getAnimations().forEach(function (x) { x.cancel(); }); return fini(t.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: t.dataset.l }], { duration: 600, easing: 'ease-in', fill: 'forwards' })); }).concat([fin]));
    vue.remove();
  };
  // « J'aime lire ! » : elle lit, tourne deux pages, lève les yeux, et des cœurs s'envolent
  S.lire = async function (img) {
    var r = rect(img), H = taille(), W = H * 160 / 132;
    placer(r.x + r.w * 0.3 - 55 / 160 * W, r.y - H, H);
    neutre(); vis($('.bras-livre'), true);
    $('.yeux').setAttribute('transform', 'translate(0 1.8)');
    await monte(700);
    var page = $('.page'); vis(page, true);
    for (var k = 0; k < 2; k++) {
      await fini(page.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }], { duration: 520, easing: 'ease-in-out', fill: 'forwards' }));
      await dort(380);
    }
    vis(page, false);
    $('.yeux').setAttribute('transform', '');
    cligne(150);
    vis($('.yeux'), false); vis($('.yeux-rieurs'), true);
    coeurs(76, 44, 3);
    await dit("J'aime lire !", 80, 40, 'debut', 1700);
    vis($('.yeux'), true); vis($('.yeux-rieurs'), false);
    await descend();
  };
  // « T'as vu mes plantes ? » : elle arrose, la pousse grandit dans le pot, et elle fait un clin d'œil
  S.plantes = async function (img) {
    var r = rect(img), H = taille(), W = H * 160 / 132;
    placer(r.x + r.w * 0.62 - 70 / 160 * W, r.y - H, H);
    neutre(); vis($('.bras-arrosoir'), true);
    await monte(650);
    await fini($('.arrosoir').animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(24deg)' }], { duration: 420, easing: 'ease-out', fill: 'forwards' }));
    $$('.gouttes path').forEach(function (g, i) {
      g.animate([{ transform: 'translate(' + (132.6 + i * .8) + 'px,101.6px) scale(.6)', opacity: 1 }, { transform: 'translate(' + (134.6 + i * .6) + 'px,117px) scale(1)', opacity: 1, offset: .9 }, { transform: 'translate(' + (134.8 + i * .6) + 'px,119.5px) scale(0)', opacity: 1 }],
        { duration: 620, delay: i * 210, iterations: 3, easing: 'ease-in', fill: 'both' });
    });
    $('.pousse').animate([{ transform: 'scale(0)' }, { transform: 'scale(1.08)', offset: .8 }, { transform: 'scale(1)' }], { duration: 1500, delay: 300, easing: 'ease-out', fill: 'forwards' });
    await dort(1700);
    $('.arrosoir').animate([{ transform: 'rotate(24deg)' }, { transform: 'rotate(0deg)' }], { duration: 300, fill: 'forwards' });
    vis($('.oeil-d'), false); vis($('.clin'), true);
    await dit('T\u2019as vu mes plantes ?', 30, 24, 'fin', 1900);
    vis($('.oeil-d'), true); vis($('.clin'), false);
    await descend();
  };
  // « coucou ! » : sur les mentions des pages voisines
  S.coucou = async function (r) {
    var H = Math.min(taille() * 0.7, r.top - entete() - 6);
    if (H < 44) return;
    placer(r.x + r.w / 2 - 0.34 * H * 160 / 132, r.y + 4 - H, H);
    neutre(); vis($('.bras-coucou'), true);
    await monte();
    var b = $('.bras-coucou'); b.style.transformBox = 'view-box'; b.style.transformOrigin = '86px 113px';
    b.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(0)' }], { duration: 1500, easing: 'ease-in-out' });
    cligne(380);
    await dit('coucou !', 110, 62, 'debut', 1500);
    await descend();
  };

  /* ---------- quand : chaque scène se joue quand son écran est posé, une fois par passage ---------- */
  var file = Promise.resolve(), occupee = false, dernierDefil = 0;
  addEventListener('scroll', function () { dernierDefil = performance.now(); }, { passive: true });
  async function calme() { while (performance.now() - dernierDefil < 700 || document.hidden) await dort(200); }
  async function pose(el) {                                   // attend que l'écran ait fini de glisser en place
    var a = null;
    for (var k = 0; k < 30; k++) {
      var r = el.getBoundingClientRect(), b = [r.left, r.top, r.width, r.height].map(Math.round).join();
      if (b === a) return; a = b; await dort(90);
    }
  }
  function jouer(nom, arg, encoreVisible, el) {
    file = file.then(async function () {
      await calme(); await dort(250);
      if (el) await pose(el);
      if (encoreVisible && !encoreVisible()) return;
      occupee = true;
      try { await S[nom].apply(null, typeof arg === 'function' ? arg() : [arg]); } catch (e) { cadre.classList.remove('visible'); }
      occupee = false;
    });
    return file;
  }
  function surveiller(el, nom, arg, delai) {
    var joue = false, dansVue = false;
    new IntersectionObserver(function (es) {
      var e = es[0];
      if (e.intersectionRatio === 0) { joue = false; dansVue = false; return; }
      dansVue = e.intersectionRatio >= 0.6;
      if (dansVue && !joue) {
        joue = true;
        setTimeout(function () { jouer(nom, arg, function () { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && el.getClientRects().length; }, el); }, delai || 1300);
      }
    }, { threshold: [0, 0.6] }).observe(el);
  }
  if (page) {
    var h1 = main.querySelector('.ecran-titre h1');
    if (h1) surveiller(h1, 'moi', function () { var r = rectMot(h1, 'Jeanne'); return r ? [r, parseFloat(getComputedStyle(h1).fontSize)] : [null]; }, 1200);
    var texte = main.querySelector('.ecran-texte');
    if (texte) surveiller(texte, 'important', function () { return [rectMot(texte, 'convivial')]; }, 1500);
    document.addEventListener('feuille', function (e) {
      if (e.detail.ouverte) setTimeout(function () { jouer('important', function () { return [rectMot(e.detail.feuille, 'convivial')]; }); }, 900);
    });
    var regles = [['01-plan-de-situation', 'habite'], ['02-plan-rez-de-chaussee', 'tilleuls'], ['03-plan-r1', 'vue'], ['04-plan-deux-chambres', 'chambre'], ['05-maquette-chambre', 'lire'], ['06-maquette-fenetre', 'plantes']];
    main.querySelectorAll('.ecran-doc .imgs img').forEach(function (img) {
      regles.forEach(function (rg) { if ((img.currentSrc || img.src).indexOf(rg[0]) >= 0 || (img.getAttribute('src') || '').indexOf(rg[0]) >= 0) surveiller(img, rg[1], img, rg[1] === 'plantes' ? 1600 : 1300); });
    });
  }
  svg.addEventListener('click', function () {
    if (!occupee) return;
    coeurs(55, 20, 3); cligne(0);
  });
})();

/* Les Tilleuls de Jeanne, en précédent / suivant : « Les Tilleuls de » et, à la place du prénom, Jeanne en personne,
   sur la même ligne, sans rien déranger de l'alignement (elle déborde au-dessus, comme une illustration).
   Avec une souris : elle la suit des yeux, de la tête et du buste, fait coucou de son côté, rosit au survol.
   Sans souris (téléphone) : elle est toujours là, fait coucou, puis un cœur avec ses mains, et ainsi de suite. */
(function () {
  var mentions = Array.prototype.slice.call(document.querySelectorAll('.suite b[data-effet="jeanne"]'));
  if (!mentions.length || typeof JEANNE_DESSIN === 'undefined') return;
  var calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tactile = matchMedia('(hover: none)').matches;
  var souris = null;
  var maj = function (e) { souris = { x: e.clientX, y: e.clientY }; };
  addEventListener('pointermove', maj, { passive: true });
  var cl = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var dort = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var fini = function (a) { return a && a.finished ? a.finished.catch(function () {}) : dort(0); };
  var VB = [22, 18, 70, 90];                                   // en buste, la tête bien lisible

  var minis = mentions.map(function (b) {
    var m = document.createElement('jeanne-mini');
    m.setAttribute('aria-label', 'Jeanne'); m.setAttribute('role', 'img');
    if (tactile) m.classList.add('tactile');
    var f = document.createElement('jm-fenetre');   // pas un span : la règle « .suite span » le rapetisserait
    f.innerHTML = JEANNE_DESSIN;
    m.appendChild(f);
    b.appendChild(m);
    var svg = f.querySelector('svg'); svg.setAttribute('viewBox', VB.join(' '));
    var q = function (s) { return svg.querySelector(s); };
    svg.querySelectorAll('.bras').forEach(function (g) { g.style.display = 'none'; });
    q('.gouttes') && (q('.gouttes').style.display = 'none');
    var o = { m: m, svg: svg, lien: b.closest('a'), fig: q('.fig'), tete: q('.tete'), yeux: q('.yeux'), rieurs: q('.yeux-rieurs'), bras: q('.bras-coucou'),
      mainsCoeur: q('.bras-mains-coeur'), coeurs: Array.prototype.slice.call(svg.querySelectorAll('.coeurs path')),
      joues: Array.prototype.slice.call(svg.querySelectorAll('.joue')), cur: { ex: 0, ey: 0, rot: 0, hx: 0, pen: 0 }, coucou: 0, survol: false, visible: true };
    var heureux = function (v) { o.rieurs.style.display = v ? '' : 'none'; o.yeux.style.display = v ? 'none' : ''; };
    var rosit = function () { o.joues.forEach(function (j) { j.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 700 }); }); };
    o.heureux = heureux; o.rosit = rosit;
    if (o.lien && !tactile) {
      o.lien.addEventListener('pointerenter', function () { o.survol = true; heureux(true); rosit(); });
      o.lien.addEventListener('pointerleave', function () { o.survol = false; heureux(false); });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { o.visible = es[0].isIntersecting; }).observe(m);
    (function cligne() {
      setTimeout(function () {
        if (!o.survol && o.yeux.style.display !== 'none') o.yeux.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)', offset: .5 }, { transform: 'scaleY(1)' }], { duration: 180 });
        cligne();
      }, 2500 + Math.random() * 3500);
    })();
    return o;
  });

  /* ---- sans souris : coucou d'en bas, puis un cœur avec les mains ---- */
  if (tactile) {
    if (calme) return;
    var vague = function (o) {
      o.bras.style.display = '';
      return fini(o.bras.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(0)' }],
        { duration: 1500, easing: 'ease-in-out' })).then(function () { o.bras.style.display = 'none'; });
    };
    var coeurMains = async function (o) {
      o.mainsCoeur.style.display = ''; o.heureux(true); o.rosit();
      var mc = o.svg.querySelector('.mains-coeur');
      mc.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 520, iterations: 3, easing: 'ease-in-out' });
      o.coeurs.slice(0, 2).forEach(function (c, i) {
        c.animate([{ transform: 'translate(55px,92px) scale(0)', opacity: 1 }, { transform: 'translate(' + (55 + (i ? 8 : -8)) + 'px,70px) scale(1)', opacity: 1, offset: .5 },
          { transform: 'translate(' + (55 + (i ? 14 : -14)) + 'px,52px) scale(0)', opacity: 1 }], { duration: 1200, delay: 200 + i * 350, easing: 'ease-out', fill: 'both' });
      });
      await dort(1700);
      o.mainsCoeur.style.display = 'none'; o.heureux(false);
    };
    minis.forEach(function (o) {
      (async function () {                                     // toujours là : coucou, puis un cœur avec les mains
        await dort(700);
        for (var n = 0; ; n++) {
          while (!o.visible || document.hidden) await dort(400);
          if (n % 2 === 0) await vague(o); else await coeurMains(o);
          await dort(1400);
        }
      })();
    });
    return;
  }

  /* ---- avec une souris : tout se tourne vers elle ---- */
  var t0 = performance.now();
  function image(now) {
    var s = (now - t0) / 1000;
    minis.forEach(function (o) {
      if (!o.visible) return;
      var r = o.svg.getBoundingClientRect(); if (!r.width) return;
      var k = r.width / VB[2];
      var hx = r.left + (55 - VB[0]) * k, hy = r.top + (62 - VB[1]) * k;
      var cible = souris || { x: innerWidth / 2, y: innerHeight / 2 };
      var dx = cible.x - hx, dy = cible.y - hy, d = Math.hypot(dx, dy);
      var t = { ex: cl(dx / 90, -1, 1) * 1.6, ey: cl(dy / 90, -1, 1) * 1.5, rot: cl(dx / 260, -1, 1) * 11 + cl(dy / 400, -1, 1) * (dx < 0 ? -3 : 3),
        hx: cl(dx / 300, -1, 1) * 2.2, pen: cl(dx / 500, -1, 1) * 5 };
      var c = o.cur;
      for (var key in t) c[key] += (t[key] - c[key]) * 0.14;
      if (!calme && souris && d < Math.max(140, r.height * 3) && now - o.coucou > 4200) {
        o.coucou = now; o.cote = dx < 0 ? -1 : 1;
        o.bras.style.display = '';
        o.bras.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(0)' }],
          { duration: 1500, easing: 'ease-in-out' }).finished.then(function () { o.bras.style.display = 'none'; o.cote = 1; }).catch(function () {});
      }
      var miroir = o.cote === -1 ? -1 : 1;
      var souffle = calme ? 0 : Math.sin(s * 2.1) * 0.7;
      o.fig.setAttribute('transform', 'translate(55 132) rotate(' + c.pen.toFixed(2) + ') scale(' + miroir + ' 1) translate(-55 ' + (-132 + souffle).toFixed(2) + ')');
      o.tete.setAttribute('transform', 'translate(' + (c.hx * miroir).toFixed(2) + ' 0) rotate(' + (c.rot * miroir).toFixed(2) + ' 55 84)');
      o.yeux.setAttribute('transform', 'translate(' + (c.ex * miroir).toFixed(2) + ' ' + c.ey.toFixed(2) + ')');
      o.rieurs.setAttribute('transform', 'translate(' + (c.ex * miroir * .6).toFixed(2) + ' ' + (c.ey * .5).toFixed(2) + ')');
    });
    requestAnimationFrame(image);
  }
  requestAnimationFrame(image);
})();
