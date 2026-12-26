/* Seasonal theme on the public pages (Jeff, 26 Dec 2026). Loaded by /api/ui.js only when a theme is active (server/themes.mjs).
   Every desktop page: garland in the header. Home page: garlands and baubles beside the green panel, a 2-slide carousel (1 = the theme's video,
   2 = the ordering panel, untouched) and Mama flying across. Decorations never take a click. */
(() => {
  const T = window.MB_THEME; if (!T) return;
  const A = `assets/themes/${T.id}-`, D = document, H = D.documentElement, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ACCUEIL = /^\/(index\.html)?$/.test(location.pathname), dit = (fr, en) => /^en/.test(H.lang) ? en : fr, el = (t, c, h = '') => { const e = D.createElement(t); e.className = c; e.innerHTML = h; return e; };
  const visible = e => !!e && e.getClientRects().length > 0, haut = r => r.top + scrollY;
  /* a link straight to a dish, a group or an order opens on the ordering panel, not on the video */
  const direct = !!location.hash || [...new URLSearchParams(location.search).keys()].some(k => !/^(ui|theme|lang|utm_.*|fbclid|gclid|nouveau|source)$/.test(k));
  let hero = null, diapo = null, points = null, cotes = null, bande = null, vue = T.video && ACCUEIL && !direct && !CALME ? 1 : 2, garde = 0, glisse = null;
  const trouver = () => ACCUEIL ? D.querySelector('#contenu .v2-page>.v2-une,#contenu>#intro-v3') : null, cadre = () => vue === 1 && diapo ? diapo : hero;

  /* ── music (Jeff, 26 Dec 2026): browsers allow no sound before the visitor touches the page, so it starts at the first touch, softly.
     ♪ stops it and the choice is remembered. Never two sounds at once: the radio or the video's sound stops the music, and the other way round. ── */
  let musique = null, essai = false; const COUPEE = 'mb-theme-musique', radio = () => D.querySelector('#radio-audio'), video = () => diapo?.querySelector('video');
  const autreSon = () => { const r = radio(), v = video(); return (r && !r.paused) || (v && !v.paused && !v.muted); }, noter = v => { try { localStorage.setItem(COUPEE, v); } catch { /* private window */ } };
  const etatM = () => points?.querySelector('.th-note')?.setAttribute('aria-pressed', String(!!musique && !musique.paused));
  function chanter(on) {
    if (on && !musique) { musique = new Audio(A + 'musique.mp3'); musique.loop = true; musique.volume = .35; musique.onplay = musique.onpause = etatM; }
    if (!musique) return; if (!on) return musique.pause();
    const r = radio(), v = video(); if (r && !r.paused) D.querySelector('#radio-play')?.click(); if (v && !v.muted) { v.muted = true; mots(); } musique.play().catch(() => {}); }
  if (T.musique && ACCUEIL) {
    const premier = e => { if (essai || !hero || e.target.closest?.('.th-note,.th-son,.radio') || autreSon()) return; essai = true; let non = false; try { non = localStorage.getItem(COUPEE) === '0'; } catch { /* private window */ } if (!non) chanter(true); };
    D.addEventListener('click', premier, true);
    D.addEventListener('play', e => { if (musique && !musique.paused && (e.target === radio() || (e.target === video() && !e.target.muted))) chanter(false); }, true);
    let reprendre = false; D.addEventListener('visibilitychange', () => { if (D.hidden) { reprendre = !!musique && !musique.paused; chanter(false); } else if (reprendre && !autreSon()) chanter(true); }); }
  function mots() {
    if (!diapo) return; const v = video(), txt = (q, t) => { const e = diapo.querySelector(q); e.textContent = t; }, nom = (q, t) => points.querySelector(q)?.setAttribute('aria-label', t);
    txt('.th-cmd', dit('Commander maintenant', 'Order now')); txt('.th-son', v.muted ? dit('Activer le son', 'Sound on') : dit('Couper le son', 'Sound off')); diapo.querySelector('.th-son').setAttribute('aria-pressed', String(!v.muted));
    diapo.setAttribute('aria-label', dit('Vidéo de fête MamaBoon', 'MamaBoon season video')); points.setAttribute('aria-label', dit('Carrousel', 'Carousel'));
    nom('[data-p]', dit('Diapositive précédente', 'Previous slide')); nom('[data-p]:last-of-type', dit('Diapositive suivante', 'Next slide')); nom('[data-d="1"]', dit('Vidéo de fête', 'Season video')); nom('[data-d="2"]', dit('Commander', 'Order')); nom('.th-note', dit('Musique de Noël', 'Christmas music')); }
  new MutationObserver(mots).observe(H, { attributes: true, attributeFilter: ['lang'] });

  /* ── carousel ── */
  function aller(n, anime = true) {
    if (!diapo) return; const change = n !== vue, avant = cadre().getBoundingClientRect(); vue = n; clearTimeout(garde);
    diapo.classList.toggle('th-hors', n !== 1); hero.classList.toggle('th-hors', n === 1);
    points.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.d === n)));
    const v = diapo.querySelector('video'); if (n === 1) { if (change) { if (v.ended) v.load(); else try { v.currentTime = 0; } catch { /* not loaded yet */ } } const p = v.play(); if (p) p.catch(() => {}); garde = setTimeout(() => { if (vue === 1) aller(2); }, 20000); /* video blocked or too slow: the ordering panel comes anyway */ } else v.pause();
    glisse?.cancel(); placer(); /* measured before the slide moves */
    if (change && anime && !CALME) { glisse = cadre().animate([{ transform: `translateX(${n === 1 ? -100 : 100}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }); glisse.onfinish = glisse.oncancel = () => { glisse = null; }; glisse.finished.then(placer, () => {}); }
    if (avant.bottom < 0) scrollBy(0, cadre().getBoundingClientRect().height - avant.height); /* already reading further down: the page does not jump */
    if (n === 2) prevoir(1500);
  }
  function monter(h) {
    const cs = getComputedStyle(h), marge = cs.margin, rayon = cs.borderRadius, petit = innerWidth < 700, src = `${A}${petit || (navigator.connection || {}).saveData ? 854 : 1280}.mp4`;
    diapo = el('section', 'th-diapo', `<div class="th-ecran"><video muted playsinline preload="auto" poster="${A}video.webp" src="${src}" width="1280" height="720"></video></div><div class="th-bas"><button type="button" class="th-son"></button><button type="button" class="th-cmd"></button></div>`);
    diapo.style.margin = marge; diapo.style.borderRadius = rayon;
    points = el('div', 'th-points', `${T.musique ? '<button type="button" class="th-note" aria-pressed="false">♪</button>' : ''}<button type="button" data-p>‹</button><button type="button" data-d="1"><i></i></button><button type="button" data-d="2"><i></i></button><button type="button" data-p>›</button>`);
    points.setAttribute('role', 'group');
    h.before(diapo); D.body.append(points);
    const v = diapo.querySelector('video'), son = diapo.querySelector('.th-son'); v.muted = true; mots(); etatM();
    v.onended = () => { if (vue === 1) aller(2); };
    son.onclick = () => { v.muted = !v.muted; mots(); if (!v.muted) { chanter(false); const r = radio(); if (r && !r.paused) D.querySelector('#radio-play')?.click(); } if (v.paused) v.play().catch(() => {}); };
    diapo.querySelector('.th-cmd').onclick = () => { aller(2); const y = hero.getBoundingClientRect().top; if (y < 60) scrollBy(0, y - 150); };
    points.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.matches('.th-note')) { const on = !musique || musique.paused; noter(on ? '1' : '0'); chanter(on); } else aller(b.dataset.d ? +b.dataset.d : 3 - vue); };
    let x0 = null; diapo.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); diapo.addEventListener('touchend', e => { if (x0 !== null && x0 - e.changedTouches[0].clientX > 45) aller(2); x0 = null; }, { passive: true });
    aller(vue, false);
  }
  /* a link to a place of the ordering panel shows that panel first */
  D.addEventListener('click', e => { if (vue === 1 && diapo && !diapo.contains(e.target) && !points.contains(e.target) && e.target.closest?.('a[href*="#"],[data-compte],#v2-tete button,.v2-onglets a,.v2-onglets button')) aller(2, false); }, true);
  addEventListener('hashchange', () => { if (vue === 1) aller(2, false); });

  /* ── garlands ── */
  function placer() {
    if (glisse) return;
    const W = H.clientWidth, nav = [...D.querySelectorAll('.v2-nav,#menu')].find(visible);
    if (nav && W >= 1000) {
      const tete = D.querySelector('#v2-tete') || nav.closest('#entete') || nav.parentElement; if (!bande || bande.parentNode !== tete) { bande?.remove(); bande = el('span', 'th-entete'); bande.setAttribute('aria-hidden', 'true'); tete.append(bande); }
      const badges = [...D.querySelectorAll('.v2-badges>*,.v2-badges .cartes-ent>*')].filter(visible).map(e => e.getBoundingClientRect().right), G = badges.length ? Math.max(...badges) : 0;
      const droite = [...D.querySelectorAll('#v2-tete .v2-lang,#v2-tete .app-btn,#v2-tete .v2-pan')].filter(visible).map(e => e.getBoundingClientRect().left).filter(x => x > G), R = droite.length ? Math.min(...droite) : W, s = Math.min(1, Math.max(.45, (R - G) / 260)), c = Math.max(W / 2, G + 72 * s);
      bande.style.width = 839 * s + 'px'; bande.style.left = c - 425 * s - tete.getBoundingClientRect().left + 'px'; bande.style.top = (tete.contains(nav) ? nav.getBoundingClientRect().top - tete.getBoundingClientRect().top : tete.offsetHeight) - 88 * s + 'px'; bande.hidden = c + 62 * s > R || R - G < 90;
    } else if (bande) { bande.remove(); bande = null; }
    if (!hero) return;
    if (!cotes) { cotes = el('div', 'th-cotes', `<img alt="" src="${A}gauche.webp"><img alt="" src="${A}droite.webp">`); cotes.setAttribute('aria-hidden', 'true'); D.body.append(cotes); }
    const r = cadre().getBoundingClientRect(), y = haut(r), [g, d] = cotes.children, bordD = T.id === 'tet' ? 205 : 102, largD = T.id === 'tet' ? 470 : 473, m = Math.min(r.left, W - r.right), coin = m < 90;
    const sg = coin ? .42 : Math.min(1, r.left / 290), sd = W < 700 ? .27 : coin ? .42 : Math.min(1, (W - r.right) / (largD - bordD - 30));
    cotes.classList.toggle('th-coin', coin); cotes.style.height = y + 480 + 'px'; g.hidden = coin && W < 1000; d.hidden = W < 700 && vue === 1;
    Object.assign(g.style, { width: 470 * sg + 'px', left: (coin ? -8 * sg : r.left - 265 * sg) + 'px', top: y - (coin ? 24 : 56) * sg + 'px' });
    Object.assign(d.style, { width: largD * sd + 'px', left: (coin ? W - (largD - 14) * sd : r.right - bordD * sd) + 'px', top: y - (coin ? 24 : 56) * sd + 'px' });
    if (points) { const tel = W < 700; points.style.top = y + (tel ? vue === 1 ? r.height : 28 : 0) + 'px'; points.style.left = r.left + (tel && vue === 2 ? 226 : r.width / 2) + 'px'; }
  }

  /* ── Mama flies across the page, along the line drawn by Jeff: [share of the width, pixels under the top of the panel] ── */
  const LIGNE = [[-.2, 540], [.075, 500], [.158, 519], [.2135, 508], [.354, 531], [.39, 482], [.525, 500], [.64, 371], [.7226, 391], [.829, 428], [.93, 322], [1.2, 300]];
  let minuteur = 0, enVol = false;
  function prevoir(ms) { if (!T.vol || CALME || !ACCUEIL) return; clearTimeout(minuteur); minuteur = setTimeout(voler, ms); }
  function voler() {
    if (enVol || !hero) return; const r = cadre().getBoundingClientRect(), W = H.clientWidth, k = W < 700 ? .66 : 1;
    if (D.hidden || vue === 1 || r.top + 300 * k < 60 || r.top + 300 * k > innerHeight) return prevoir(4000); /* only when it can be seen */
    enVol = true; const y0 = haut(r), l = Math.min(300, Math.max(165, W * .17)), h = l * 500 / 1110, P = LIGNE.map(([x, y]) => [x * W + (x > 1 ? l * .4 : x < 0 ? -l * .4 : 0), y * k]);
    const ciel = el('div', 'th-ciel', `<span class="th-vol"><img alt="" src="${A}vol.webp" width="760" height="342"></span>`), v = ciel.firstChild; ciel.setAttribute('aria-hidden', 'true'); ciel.style.height = y0 + 640 * k + 'px'; v.style.width = l + 'px'; D.body.append(ciel);
    const K = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < 8; j++) { const t = j / 8, q = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); K.push([q(0), q(1)]); } }
    K.push(P.at(-1)); const tot = K.at(-1)[0] - K[0][0], pente = i => { const a = K[Math.max(0, i - 3)], b = K[Math.min(K.length - 1, i + 3)]; return Math.max(-14, Math.min(9, Math.atan2(b[1] - a[1], b[0] - a[0]) * 28)); };
    let der = 0; const cles = K.map(([x, y], i) => ({ offset: der = i === K.length - 1 ? 1 : Math.max(der, Math.min(1, (x - K[0][0]) / tot)), transform: `translate(${(x - l / 2).toFixed(1)}px,${(y0 + y - h / 2).toFixed(1)}px) rotate(${pente(i).toFixed(1)}deg)` }));
    const eclats = setInterval(() => { const q = v.getBoundingClientRect(); if (q.right < 0 || q.left > W || D.hidden) return; for (let i = 0; i < 2; i++) { const e = el('i', 'th-eclat'), t = 5 + Math.random() * 11; e.style.cssText = `left:${q.left + q.width * Math.random() * .3}px;top:${q.top + scrollY + q.height * (.55 + Math.random() * .4)}px;width:${t}px;height:${t}px`; e.onanimationend = () => e.remove(); ciel.append(e); } }, 90);
    const fin = () => { clearInterval(eclats); setTimeout(() => ciel.remove(), 1500); enVol = false; prevoir(40000); }, an = v.animate(cles, { duration: W < 700 ? 9000 : 14000, fill: 'both' }); an.onfinish = fin; an.oncancel = fin;
  }

  /* ── the home page is drawn again when the shop or the language changes: put everything back, before the picture is painted ── */
  const taille = window.ResizeObserver ? new ResizeObserver(() => placer()) : null;
  function suivre() {
    const h = trouver(); if (h !== hero) { diapo?.remove(); points?.remove(); diapo = points = null; hero = h; if (taille) { taille.disconnect(); taille.observe(D.body); } if (h) { if (T.video) monter(h); else prevoir(2000); if (vue === 2) prevoir(2000); } else { cotes?.remove(); cotes = null; } placer(); }
    else if (!bande?.isConnected && H.clientWidth >= 1000) placer(); }
  const partir = () => { new MutationObserver(suivre).observe(D.body, { childList: true, subtree: true }); suivre(); placer(); addEventListener('resize', placer); addEventListener('load', placer); D.fonts?.ready.then(placer); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
  window.MB_THEME_API = { aller, voler, vue: () => vue };
})();
