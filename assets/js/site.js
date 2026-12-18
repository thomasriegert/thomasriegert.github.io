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

// Transition : on retire le flou du survol juste avant la capture, et on le rétablit au retour.
addEventListener('pageswap', e => { if (e.viewTransition) document.documentElement.classList.add('vt-depart'); });
addEventListener('pageshow', () => document.documentElement.classList.remove('vt-depart'));
