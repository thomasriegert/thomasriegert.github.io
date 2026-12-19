// Palettes : les lettres d'un texte tournent comme sur un tableau d'affichage avant de se fixer.
// Sert au sous-titre d'un projet, aux informations de la fiche et à la légende des documents.
const PAL_SIGNES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzéèàç0123456789';
const palHasard = () => PAL_SIGNES[Math.floor(Math.random() * PAL_SIGNES.length)];
const palCalme = matchMedia('(prefers-reduced-motion: reduce)');
function palDecouper(el) {
  if (el.dataset.pal) return;
  el.dataset.pal = '1';
  const marche = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const noeuds = [];
  while (marche.nextNode()) noeuds.push(marche.currentNode);
  noeuds.forEach(n => {
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(m => {
      if (!m) return;
      if (/^\s+$/.test(m)) { frag.append(m); return; }
      const mot = document.createElement('span');
      mot.className = 'mot';
      for (const ch of m) {
        const c = document.createElement('span');
        c.className = 'pal';
        c.textContent = ch;
        c.dataset.f = ch;
        mot.append(c);
      }
      frag.append(mot);
    });
    n.replaceWith(frag);
  });
}
function palettes(el, attente = 0, pas = 14) {
  palDecouper(el);
  const jeton = (el._palJeton = (el._palJeton || 0) + 1);
  const pals = [...el.querySelectorAll('.pal')];
  pals.forEach(c => { c.textContent = c.dataset.f; c.style.width = ''; c.style.opacity = ''; });
  el.classList.add('pal-pret');
  if (palCalme.matches) return;
  pals.forEach(c => { c.style.opacity = 0; });
  // les largeurs sont mesurées au moment de tourner, une fois les polices chargées
  setTimeout(() => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    if (el._palJeton !== jeton) return;
    pals.forEach(c => { c.style.width = c.getBoundingClientRect().width + 'px'; });
    pals.forEach((c, i) => {
      const tours = 2 + Math.floor(Math.random() * 2);
      const depart = Math.min(i * pas, 420);
      for (let t = 0; t <= tours; t++) setTimeout(() => {
        if (el._palJeton !== jeton) return;
        c.style.opacity = '';
        c.textContent = t === tours ? c.dataset.f : palHasard();
        c.animate({ transform: ['rotateX(-90deg)', 'rotateX(0)'] }, { duration: 85, easing: 'ease-out' });
      }, depart + t * 85);
    });
  }), attente);
}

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
      if (e.intersectionRatio >= .3) { if (!s.classList.contains('vu')) s.dispatchEvent(new Event('ecran-vu')); s.classList.add('vu'); }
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
// les documents glissent derrière, et ses lettres tournent comme les palettes d'un tableau d'affichage
// pour devenir la légende du document suivant. Au dernier document, elle repart avec lui.
{
  const docs = [...document.querySelectorAll('.ecran-doc')];
  const large = matchMedia('(min-width: 761px)');
  if (docs.length && large.matches) {
    const html = document.documentElement;
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    const boite = document.createElement('div');
    boite.className = 'legende-fixe';
    boite.setAttribute('aria-hidden', 'true');
    document.body.append(boite);
    html.classList.add('legendes-fixes');

    // Pour chaque document : la ligne du titre (français / anglais) et celle du logiciel
    const lignes = docs.map(d => {
      const c = d.querySelector('figcaption');
      return [c?.querySelector('b')?.textContent.trim() || '', c?.querySelector('.logiciels')?.textContent.trim() || ''];
    });
    const signes = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzéèàç0123456789/';
    const hasard = () => signes[Math.floor(Math.random() * signes.length)];

    const couche = textes => {
      const el = document.createElement('div');
      el.className = 'legende-couche';
      textes.forEach((t, n) => {
        const l = document.createElement('div');
        l.className = n ? 'pal-ligne logiciels' : 'pal-ligne';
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

    let actuel = -1, active = null, jeton = 0;
    const montrer = k => {
      if (k === actuel) return;
      const avant = actuel;
      actuel = k;
      boite.classList.toggle('visible', k >= 0);
      if (k < 0) return;
      const ancienne = active;
      const nouvelle = couche(lignes[k]);
      boite.append(nouvelle);
      active = nouvelle;
      const moi = ++jeton;
      if (avant < 0 || !ancienne || calme.matches) { ancienne?.remove(); return; }

      // les palettes de l'ancienne légende se rabattent, de gauche à droite
      const vieilles = [...ancienne.querySelectorAll('.pal')];
      vieilles.forEach((c, i) => c.animate(
        { transform: ['rotateX(0)', 'rotateX(90deg)'], opacity: [1, 0] },
        { duration: 110, delay: Math.min(i * 9, 260), easing: 'ease-in', fill: 'forwards' }));
      setTimeout(() => ancienne.remove(), 420);

      // puis chaque palette de la nouvelle tourne deux ou trois fois avant de s'arrêter sur la bonne lettre
      [...nouvelle.querySelectorAll('.pal-ligne')].forEach((l, n) => {
        [...l.children].forEach((c, i) => {
          const fin = c.textContent;
          c.style.width = c.getBoundingClientRect().width + 'px';   // la palette garde la largeur de sa lettre
          if (fin === '\u00a0') return;
          c.style.opacity = 0;
          const tours = 2 + Math.floor(Math.random() * 2);
          const depart = 90 + Math.min(i * 14, 380) + n * 60;
          for (let t = 0; t <= tours; t++) {
            setTimeout(() => {
              if (moi !== jeton && !nouvelle.isConnected) return;
              c.style.opacity = '';
              c.textContent = t === tours ? fin : hasard();
              c.animate({ transform: ['rotateX(-90deg)', 'rotateX(0)'] }, { duration: 85, easing: 'ease-out' });
            }, depart + t * 85);
          }
        });
      });
    };

    let attente = false;
    const mesurer = () => {
      attente = false;
      const milieu = innerHeight / 2;
      const der = docs[docs.length - 1].getBoundingClientRect();
      let k = docs.findIndex(d => { const r = d.getBoundingClientRect(); return r.top <= milieu && r.bottom > milieu; });
      // en bas de page, la légende reste accrochée au dernier document et remonte avec lui
      if (k < 0 && der.top < milieu && der.bottom > 0) k = docs.length - 1;
      const dy = k === docs.length - 1 ? Math.min(0, der.bottom - innerHeight) : 0;
      boite.style.transform = dy ? `translateY(${dy}px)` : '';
      montrer(k);
    };
    addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(mesurer); } }, { passive: true });
    addEventListener('resize', mesurer);
    mesurer();
  }
}

// Arrivée sur un projet : le sous-titre se compose en palettes juste après le titre
{
  const html = document.documentElement;
  const chapeau = document.querySelector('.ecran-titre .chapeau');
  if (chapeau && (html.classList.contains('arrivee') || html.classList.contains('arrivee-suite')))
    palettes(chapeau, html.classList.contains('arrivee') ? 1050 : 380, 12);
}

// Écran de texte : à chaque arrivée, les informations de la fiche (pas les intitulés) se composent en palettes
document.querySelectorAll('.ecran-texte').forEach(s => {
  const dds = [...s.querySelectorAll('dd')];
  if (!dds.length) return;
  s.addEventListener('ecran-vu', () => dds.forEach((dd, j) => palettes(dd, 140 + (j % 6) * 70 + (dd.closest('.en') ? 220 : 0), 10)));
});
