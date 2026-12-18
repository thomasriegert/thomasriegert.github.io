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
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') open(i - 1);
      if (e.key === 'ArrowRight') open(i + 1);
    });
  }
}

// Ouverture d'un projet depuis l'accueil, en deux temps :
// 1. l'image se dérogne sur place (le cadre s'élargit jusqu'à montrer l'image entière) ;
// 2. la page projet s'ouvre et l'image glisse au centre (transition entre les pages, définie en CSS).
{
  const pos = v => ({ left: 0, top: 0, center: .5, right: 1, bottom: 1 }[v] ?? (parseFloat(v) / 100 || 0));
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let clone = null;
  const reset = () => { clone?.remove(); clone = null; document.body.classList.remove('ouverture'); };

  document.querySelectorAll('.fenetre[data-vt]').forEach(a => a.addEventListener('click', async e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calme.matches || clone) return;
    const img = a.querySelector('img');
    if (!img.complete || !img.naturalWidth) return;
    e.preventDefault();

    const r = img.getBoundingClientRect();
    const ratio = img.naturalWidth / img.naturalHeight;
    const [cx = 'center', cy = 'center'] = (a.dataset.cadrage || 'center').split(/\s+/);
    const px = pos(cx), py = pos(cy);

    // Taille de l'image dans la fenêtre (rognée), puis taille entière à la même échelle
    const k = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
    let W = img.naturalWidth * k, H = img.naturalHeight * k;
    const W0 = W, H0 = H;
    const m = Math.max(innerWidth * .04, 16), maxW = innerWidth - 2 * m, maxH = innerHeight - 2 * m;
    const s = Math.min(1, maxW / W, maxH / H);
    W *= s; H *= s;
    // L'image reste où elle est : elle s'ouvre depuis le côté du cadrage, sans sortir de l'écran
    let x = r.left - (W - r.width) * px, y = r.top - (H - r.height) * py;
    x = Math.min(Math.max(x, m), innerWidth - m - W);
    y = Math.min(Math.max(y, m), innerHeight - m - H);

    clone = document.createElement('div');
    clone.className = 'ouvre';
    clone.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;view-transition-name:${a.dataset.vt}`;
    const im = new Image();
    im.src = img.currentSrc || img.src; im.alt = '';
    im.style.cssText = `width:${W0}px;height:${H0}px;left:${-(W0 - r.width) * px}px;top:${-(H0 - r.height) * py}px`;
    const voile = document.createElement('i');
    clone.append(im, voile);
    document.body.append(clone);
    document.body.classList.add('ouverture');

    const t = { duration: 700, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' };
    const anims = [
      clone.animate({ left: [r.left + 'px', x + 'px'], top: [r.top + 'px', y + 'px'], width: [r.width + 'px', W + 'px'], height: [r.height + 'px', H + 'px'] }, t),
      im.animate({ left: [-(W0 - r.width) * px + 'px', '0px'], top: [-(H0 - r.height) * py + 'px', '0px'], width: [W0 + 'px', W + 'px'], height: [H0 + 'px', H + 'px'] }, t),
      voile.animate({ opacity: [.62, 0] }, { duration: 350, easing: 'ease-out', fill: 'forwards' })
    ];
    await anims[0].finished;
    await new Promise(res => setTimeout(res, 150));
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
    const vu = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('vu'); vu.unobserve(e.target); }
    }), { rootMargin: '0px 0px -25% 0px' });
    ecrans.forEach(s => vu.observe(s));
  } else ecrans.forEach(s => s.classList.add('vu'));
  const entete = document.querySelector('.entete');
  const hauteur = () => document.documentElement.style.setProperty('--haut-entete', entete.offsetHeight + 'px');
  addEventListener('resize', hauteur);
  document.fonts?.ready.then(hauteur);
}

// Défilement aimanté, écran par écran : un geste de molette ou de pavé tactile = un écran.
// (Sur téléphone, l'aimantation native du navigateur fait le même travail.)
{
  const html = document.documentElement;
  if (html.classList.contains('defile')) {
    const lb = document.getElementById('lb');
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    const entete = () => document.querySelector('.entete').offsetHeight;
    // Arrêts : le haut de chaque écran, et la fin des écrans plus hauts que la fenêtre
    const arrets = () => {
      const hh = entete(), fin = html.scrollHeight - innerHeight, a = [];
      document.querySelectorAll('.ecran').forEach(e => {
        const haut = e.getBoundingClientRect().top + scrollY - hh;
        a.push(haut);
        const bas = haut + e.offsetHeight - (innerHeight - hh);
        if (bas > haut + 4) a.push(bas);
      });
      a.push(fin);
      return [...new Set(a.map(v => Math.round(Math.min(Math.max(v, 0), fin))))].sort((x, y) => x - y);
    };
    let anim = null, derniere = 0, dernierPas = 0, cumul = 0;
    const aller = cible => {
      const depart = scrollY, d = cible - depart;
      if (Math.abs(d) < 2) return;
      if (calme.matches) { scrollTo(0, cible); return; }
      const duree = 900, t0 = performance.now();
      const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      cancelAnimationFrame(anim);
      const pas = now => {
        const t = Math.min(1, (now - t0) / duree);
        scrollTo(0, depart + d * ease(t));
        anim = t < 1 ? requestAnimationFrame(pas) : null;
      };
      anim = requestAnimationFrame(pas);
    };
    const suivant = sens => {
      const a = arrets(), y = scrollY;
      const c = sens > 0 ? a.find(v => v > y + 2) : [...a].reverse().find(v => v < y - 2);
      if (c !== undefined) aller(c);
    };
    addEventListener('wheel', e => {
      if (e.ctrlKey || (lb && !lb.hidden)) return;
      html.classList.add('roue');
      e.preventDefault();
      const now = performance.now(), ecart = now - derniere;
      derniere = now;
      if (anim) return;
      // Inertie du pavé tactile : on attend la fin du geste précédent avant d'en accepter un nouveau
      if (ecart < 200 && now - dernierPas < 1400) return;
      if (ecart > 200) cumul = 0;
      cumul += e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      if (Math.abs(cumul) < 20) return;
      suivant(Math.sign(cumul));
      cumul = 0; dernierPas = now;
    }, { passive: false });
    addEventListener('keydown', e => {
      if ((lb && !lb.hidden) || e.target.closest?.('input, textarea')) return;
      const k = e.key;
      if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); html.classList.add('roue'); suivant(1); }
      if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); html.classList.add('roue'); suivant(-1); }
    });
  }
}
