/* New Year greeting on the home page (owner, 1 Jan 2027: « 2026, then sliding to the left, Happy Tasty New 2027 in the middle »): a band in the middle of the screen,
   the old year slides out to the left, the greeting comes in from the right, stays a moment, then everything goes. About 8 s, at each opening of the home page.
   New Year theme only, from 1 January to the theme's last day (server/themes.mjs); the years follow the calendar. It never takes a click. To see it on another day: ?theme=nouvelan.
   Not for a link straight to a dish, a shop or an order, nor on the kiosk. Less motion asked for on the device: the greeting alone, without sliding. Look: css/theme.css (.an). */
(() => {
  const D = document, d = new Date(), dec = d.getMonth() === 11, u = new URLSearchParams(location.search);
  if (window.MB_THEME?.id !== 'nouvelan' || !/^\/(index\.html)?$/.test(location.pathname) || D.documentElement.hasAttribute('data-kiosque')) return;
  if (u.get('theme') !== 'nouvelan' && (d.getMonth() !== 0 || location.hash || /(^|&)(groupe|gb|gp|promo|offre|boutique|annule|id|rayon|dans|kiosque|caisse)=/.test(location.search.slice(1)))) return;
  const an = d.getFullYear() + (dec ? 1 : 0);
  const partir = () => {
    const e = D.createElement('div'); e.className = 'an notranslate'; e.translate = false; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `Happy Tasty New ${an}`);
    /* fireworks behind the words: place in % of the band, size, colour, start in seconds */
    const feu = ([x, y, t, c, q]) => `<svg class="an-feu" viewBox="-50 -50 100 100" aria-hidden="true" style="left:${x}%;top:${y}%;--t:${t}px;--c:${c};--q:${q}s"><path d="${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, l = i % 2 ? 34 : 47, p = r => (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); return 'M' + p(l * .45) + 'L' + p(l); }).join('')}"/></svg>`;
    const feux = [[20, 34, 130, '#f7c934', 2.4], [82, 38, 150, '#ff6b5e', 2.8], [50, 24, 120, '#8fc7ff', 3.2], [33, 80, 110, '#fff3c0', 3.6], [68, 78, 130, '#f7c934', 4]];
    e.innerHTML = `<div class="an-b">${feux.map(feu).join('')}<b class="an-vieux">${an - 1}</b><p class="an-neuf">Happy Tasty New <b>${an}</b></p></div>`;
    D.body.append(e); setTimeout(() => e.remove(), 8200);
  };
  /* the page first, and only when somebody is looking */
  const voir = () => { if (D.hidden) D.addEventListener('visibilitychange', voir, { once: true }); else setTimeout(partir, 500); };
  D.readyState === 'complete' ? voir() : addEventListener('load', voir, { once: true });
})();
