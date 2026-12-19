// Visionneuse : clic sur une image d'un projet pour l'agrandir, flèches pour naviguer, Échap pour fermer.
{
  const lb = document.getElementById('lb');
  const imgs = [...document.querySelectorAll('[data-zoom]')];
  if (lb && imgs.length) {
    const big = document.getElementById('lb-img');
    const txt = document.getElementById('lb-txt');
    let i = 0;
    const open = k => {
      i = (k + imgs.length) % imgs.length;
      big.src = imgs[i].currentSrc || imgs[i].src;
      big.alt = imgs[i].alt;
      txt.textContent = imgs[i].dataset.legende || '';
      lb.hidden = false;
      document.getElementById('lb-x').focus();
    };
    const close = () => { lb.hidden = true; imgs[i].focus?.(); };
    imgs.forEach((im, k) => im.addEventListener('click', () => open(k)));
    document.getElementById('lb-x').addEventListener('click', close);
    document.getElementById('lb-pv').addEventListener('click', e => { e.stopPropagation(); open(i - 1); });
    document.getElementById('lb-nx').addEventListener('click', e => { e.stopPropagation(); open(i + 1); });
    lb.addEventListener('click', e => { if (e.target === lb || e.target === big) close(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
      if (e.key === 'ArrowLeft') open(i - 1);
      if (e.key === 'ArrowRight') open(i + 1);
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
    if (a.classList.contains('zoom')) {
      // fenêtre cadrée en zoom : l'élément image est déjà l'image entière, à l'échelle de la fenêtre
      const b = img.getBoundingClientRect();
      ir = { left: b.left, top: b.top, width: b.width, height: b.height };
    } else {
      const [cx = 'center', cy = 'center'] = (a.dataset.cadrage || 'center').split(/\s+/);
      const px = pos(cx), py = pos(cy);
      const k = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
      const W0 = img.naturalWidth * k, H0 = img.naturalHeight * k;
      ir = { left: r.left - (W0 - r.width) * px, top: r.top - (H0 - r.height) * py, width: W0, height: H0 };
    }
    // Image entière à la même échelle ; réduite seulement si elle dépasse de l'écran
    const m = Math.max(innerWidth * .04, 16), maxW = innerWidth - 2 * m, maxH = innerHeight - 2 * m;
    const s = Math.min(1, maxW / ir.width, maxH / ir.height);
    const W = ir.width * s, H = ir.height * s;
    // La partie visible reste en place : l'image se complète autour d'elle, sans sortir de l'écran
    let x = r.left + (ir.left - r.left) * s, y = r.top + (ir.top - r.top) * s;
    x = Math.min(Math.max(x, m), innerWidth - m - W);
    y = Math.min(Math.max(y, m), innerHeight - m - H);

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
      voile.animate({ opacity: [.62, 0] }, { duration: 350, easing: 'ease-out', fill: 'forwards' })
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
// les documents glissent derrière, et se transforme en la légende du document suivant.
{
  const docs = [...document.querySelectorAll('.ecran-doc')];
  const large = matchMedia('(min-width: 761px)');
  if (docs.length && large.matches) {
    const html = document.documentElement;
    const boite = document.createElement('div');
    boite.className = 'legende-fixe';
    boite.setAttribute('aria-hidden', 'true');
    document.body.append(boite);
    html.classList.add('legendes-fixes');
    const suite = document.querySelector('.suite');
    const textes = docs.map(d => d.querySelector('figcaption')?.innerHTML || '');
    let actuel = -1, couche = null;
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    const montrer = k => {
      if (k === actuel) return;
      const sens = k > actuel ? 1 : -1;
      const avant = actuel;
      actuel = k;
      boite.classList.toggle('visible', k >= 0);
      if (k < 0) return;                       // hors des documents : la légende s'efface sur place
      const nouvelle = document.createElement('div');
      nouvelle.className = 'legende-couche';
      nouvelle.innerHTML = textes[k];
      boite.append(nouvelle);
      const ancienne = couche;
      couche = nouvelle;
      if (avant < 0 || !ancienne || calme.matches) { ancienne?.remove(); return; }
      const t = { duration: 520, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' };
      ancienne.animate({ opacity: [1, 0], filter: ['blur(0)', 'blur(6px)'], transform: ['none', `translateY(${-10 * sens}px)`] }, t)
        .finished.then(() => ancienne.remove());
      nouvelle.animate({ opacity: [0, 1], filter: ['blur(6px)', 'blur(0)'], transform: [`translateY(${10 * sens}px)`, 'none'] }, { ...t, delay: 60 });
    };
    let attente = false;
    const mesurer = () => {
      attente = false;
      const milieu = innerHeight / 2;
      let k = docs.findIndex(d => { const r = d.getBoundingClientRect(); return r.top <= milieu && r.bottom > milieu; });
      // la navigation de fin de page arrive sous la légende : on l'efface
      if (suite && suite.getBoundingClientRect().top < boite.getBoundingClientRect().bottom) k = -1;
      montrer(k);
    };
    addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(mesurer); } }, { passive: true });
    addEventListener('resize', mesurer);
    mesurer();
  }
}
