/* Seasonal theme on the public pages (Jeff, 26 Dec 2026). Loaded by /api/ui.js only when a theme is active (server/themes.mjs).
   Every desktop page: garland in the header. Home page: garlands and baubles beside the green panel, a carousel (the slides of
   Admin › Site, then the ordering panel, untouched, always last; it also runs without a theme) and Mama flying round and round. Decorations never take a click.
   Above the carousel: the video of the week (.ms-haut, js/chanson.js); garlands and flight then start from there. */
(() => {
  const T = window.MB_THEME; if (!T) return;
  const A = `assets/themes/${T.id}-`, D = document, H = D.documentElement, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ACCUEIL = /^\/(index\.html)?$/.test(location.pathname), dit = (fr, en) => /^en/.test(H.lang) ? en : fr, el = (t, c, h = '') => { const e = D.createElement(t); e.className = c; e.innerHTML = h; return e; };
  const visible = e => !!e && e.getClientRects().length > 0, haut = r => r.top + scrollY;
  /* a link straight to a dish, a group or an order opens on the ordering panel, not on the video */
  const direct = !!location.hash || [...new URLSearchParams(location.search).keys()].some(k => !/^(ui|theme|lang|utm_.*|fbclid|gclid|nouveau|source)$/.test(k));
  const S = T.diapos || [], P = S.length + 1; /* P = place of the ordering panel */
  let hero = null, diapos = [], points = null, cotes = null, bande = null, vue = S.length && ACCUEIL && !direct && !CALME ? 1 : P, garde = 0, glisse = null;
  const trouver = () => ACCUEIL ? D.querySelector('#contenu .v2-page>.v2-une,#contenu>#intro-v3') : null, cadre = () => diapos[vue - 1] || hero, dessus = () => ACCUEIL ? D.querySelector('.ms-haut') : null, sommet = () => dessus() || cadre();

  /* ── music (Jeff, 26 Dec 2026): browsers allow no sound before the visitor touches the page, so it starts at the first touch, softly.
     ♪ stops it and the choice is remembered. Never two sounds at once: the radio or the video's sound stops the music, and the other way round. ── */
  let musique = null, essai = false; const COUPEE = 'mb-theme-musique', radio = () => D.querySelector('#radio-audio'), video = () => diapos[vue - 1]?.querySelector('video');
  const autreSon = () => { const r = radio(), v = video(); return (r && !r.paused) || (v && !v.paused && !v.muted) || window.MB_CHANSON?.joue(); }, noter = v => { try { localStorage.setItem(COUPEE, v); } catch { /* private window */ } };
  const etatM = () => points?.querySelector('.th-note')?.setAttribute('aria-pressed', String(!!musique && !musique.paused));
  function chanter(on) {
    if (on && !musique) { musique = new Audio(A + 'musique.mp3'); musique.loop = true; musique.volume = .35; musique.onplay = musique.onpause = etatM; }
    if (!musique) return; if (!on) return musique.pause(); window.MB_CHANSON?.taire(true);
    const r = radio(), v = video(); if (r && !r.paused) D.querySelector('#radio-play')?.click(); if (v && !v.muted) { v.muted = true; mots(); } musique.play().catch(() => {}); }
  if (T.musique && ACCUEIL) {
    const premier = e => { if (essai || attend || !hero || window.MB_SONS?.auto || e.target.closest?.('.th-note,.th-son,.radio') || autreSon()) return; essai = true; let non = false; try { non = localStorage.getItem(COUPEE) === '0'; } catch { /* private window */ } if (!non) chanter(true); };
    D.addEventListener('click', premier, true);
    D.addEventListener('play', e => { if (musique && !musique.paused && (e.target === radio() || (e.target === video() && !e.target.muted))) chanter(false); }, true);
    let reprendre = false; D.addEventListener('visibilitychange', () => { if (D.hidden) { reprendre = !!musique && !musique.paused; chanter(false); } else if (reprendre && !autreSon()) chanter(true); }); }
  function mots() {
    if (!points) return; const nom = (q, t) => points.querySelector(q)?.setAttribute('aria-label', t), titre = i => S[i].titre || `${dit('Diapositive', 'Slide')} ${i + 1}`;
    diapos.forEach((d, i) => { const v = d.querySelector('video'), son = d.querySelector('.th-son'); d.querySelector('.th-cmd').textContent = dit('Commander maintenant', 'Order now'); d.setAttribute('aria-label', titre(i)); nom(`[data-d="${i + 1}"]`, titre(i));
      if (son) { son.textContent = v.muted ? dit('Activer le son', 'Sound on') : dit('Couper le son', 'Sound off'); son.setAttribute('aria-pressed', String(!v.muted)); } });
    points.setAttribute('aria-label', dit('Carrousel', 'Carousel'));
    nom('[data-p]', dit('Diapositive précédente', 'Previous slide')); nom('[data-p]:last-of-type', dit('Diapositive suivante', 'Next slide')); nom(`[data-d="${P}"]`, dit('Commander', 'Order')); nom('.th-note', dit('Musique de Noël', 'Christmas music')); }
  new MutationObserver(mots).observe(H, { attributes: true, attributeFilter: ['lang'] });

  /* ── carousel ── */
  function aller(n, anime = true) {
    if (!diapos.length) return; n = n < 1 ? P : n > P ? 1 : n; const change = n !== vue, sens = n > vue ? 100 : -100, avant = cadre().getBoundingClientRect(); vue = n; attend = false; clearTimeout(garde);
    diapos.forEach((d, i) => { d.classList.toggle('th-hors', i !== n - 1); if (i !== n - 1) d.querySelector('video')?.pause(); }); hero.classList.toggle('th-hors', n !== P);
    points.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.d === n)));
    const v = video(); if (v) { if (change) { if (v.ended) v.load(); else try { v.currentTime = 0; } catch { /* not loaded yet */ } } jouer(v); veiller(v, -1); } else if (n !== P) garde = setTimeout(() => aller(n + 1), S[n - 1].duree * 1000);
    const suivante = n !== P && diapos[n]?.querySelector('video'); if (suivante) suivante.preload = 'auto'; /* the next one gets ready */
    glisse?.cancel(); placer(); /* measured before the slide moves */
    if (change && anime && !CALME) { glisse = cadre().animate([{ transform: `translateX(${sens}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }); glisse.onfinish = glisse.oncancel = () => { glisse = null; }; glisse.finished.then(placer, () => {}); }
    if (avant.bottom < 0) scrollBy(0, cadre().getBoundingClientRect().height - avant.height); /* already reading further down: the page does not jump */
    if (n === P) { prevoir(1500); const reste = tour?.onde ? (1 - part()) * tour.an.effect.getTiming().duration : 0; if (reste > 1e4) tour.fini = true; tourner(reste > 1e4 ? reste : 16000); /* the round begun over the video ends here, then the video again */ } else if (!tour || (!dessus() && change && (n === 1 || !tour.onde))) { arreter(true); voler(); } /* Mama starts with the video (Jeff, 26 Dec 2026) and flies on over the next slides */ D.dispatchEvent(new Event('mb-vue')); /* js/chanson.js */
  }
  /* the carousel goes round without end (Jeff, 26 Dec 2026): after the ordering panel, slide 1 again, once Mama has finished her round. It stops for a
     visitor who has clicked in the panel or has something in the basket, and waits while somebody moves, scrolls, or reads further down the page */
  let pris = false, geste = 0; const PANIER = 'mbg-panier', auPanier = () => { try { const v = JSON.parse(localStorage.getItem(PANIER) || 'null'); return !!v && (Array.isArray(v) ? v.length : Object.keys(v).length) > 0; } catch { return false; } };
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'touchmove', 'keydown', 'scroll']) addEventListener(e, x => { if (e !== 'scroll' || x.target === D) geste = Date.now(); }, { passive: true, capture: true });
  D.addEventListener('click', e => { if (vue === P && hero?.contains(e.target) && !e.target.closest('.ms')) pris = true; }, true); D.addEventListener('input', e => { if (hero?.contains(e.target) && !e.target.closest('.ms')) pris = true; }, true);
  function tourner(ms) {
    clearTimeout(garde); if (direct || CALME || pris) return;
    garde = setTimeout(() => {
      if (vue !== P || !hero || pris || auPanier()) return; const r = hero.getBoundingClientRect();
      if (D.hidden || r.top < -60 || r.top > innerHeight * .95 || Date.now() - geste < 4000 || D.querySelector('dialog[open]')) return tourner(3000);
      if (tour && !tour.fini) { const d = tour.an.effect.getTiming().duration; tour.fini = true; return tourner(Math.max(100, (1 - part()) * d)); }
      aller(1); }, ms); }
  /* videos start with their sound (Jeff, 26 Dec 2026). A browser may refuse sound before the first touch of the page: then the video starts muted and
     the sound comes at that first touch. « Couper le son » holds for the visit; never over the radio or the music.
     The video on top (js/chanson.js) or the MamaBoon song makes way for the clip each time it comes back, and goes on afterwards */
  let attend = false; const MUET = 'mb-video-son', coupe = () => { try { return sessionStorage.getItem(MUET) === '0'; } catch { return false; } };
  const autreChant = () => { const r = radio(); return (!!r && !r.paused) || (!!musique && !musique.paused) || !!window.MB_CHANSON?.voix?.(); }, sonVoulu = () => S[vue - 1]?.son !== false && !coupe() && !autreChant();
  function jouer(v) {
    attend = false; v.muted = !sonVoulu(); if (!v.muted) window.MB_CHANSON?.taire(false); mots(); const p = v.play(); if (p) p.catch(() => { if (v.muted || video() !== v) return; v.muted = true; attend = true; mots(); v.play().catch(() => {}); }); }
  for (const e of ['click', 'keydown', 'touchend']) D.addEventListener(e, x => { const v = video(); if (!attend || !v || x.target.closest?.('.th-diapo button,.th-points,a,.radio,.ms-bords,.ms-haut button,.ms-video') || navigator.userActivation?.hasBeenActive === false) return; attend = false; if (!sonVoulu()) return; v.muted = false; window.MB_CHANSON?.taire(false); mots(); if (v.paused) v.play().catch(() => { v.muted = true; attend = true; mots(); v.play().catch(() => {}); }); }, true);
  /* video blocked or too slow (no progress for 15 s): the next slide comes anyway */
  function veiller(v, avant) { garde = setTimeout(() => { if (video() !== v) return; if (v.currentTime - avant < .5) aller(vue + 1); else veiller(v, v.currentTime); }, 15000); }
  function monter(h) {
    const cs = getComputedStyle(h), marge = cs.margin, rayon = cs.borderRadius, leger = innerWidth < 700 || (navigator.connection || {}).saveData;
    diapos = S.map((x, i) => { const film = x.type === 'video', d = el('section', 'th-diapo', `<div class="th-ecran">${film ? '<video muted playsinline width="1280" height="720"></video>' : '<img alt="" width="1280" height="720">'}</div><div class="th-bas">${x.titre ? '<p class="th-titre"></p>' : ''}${film ? '<button type="button" class="th-son"></button>' : ''}<button type="button" class="th-cmd"></button></div>`), m = d.querySelector('video,img');
      d.style.margin = marge; d.style.borderRadius = rayon; if (x.affiche) d.style.setProperty('--fond', `url("${new URL(x.affiche, location.href).href}")`); if (x.titre) d.querySelector('.th-titre').textContent = x.titre;
      if (film) { m.muted = true; m.preload = i === vue - 1 ? 'auto' : 'none'; if (x.affiche) m.poster = x.affiche; m.src = leger && x.leger || x.src; m.onended = () => { if (vue === i + 1) aller(i + 2); }; } else m.src = x.src;
      return d; });
    points = el('div', 'th-points', `${T.musique ? '<button type="button" class="th-note" aria-pressed="false">♪</button>' : ''}<button type="button" data-p>‹</button>${Array.from({ length: P }, (_, i) => `<button type="button" data-d="${i + 1}"><i></i></button>`).join('')}<button type="button" data-p>›</button>`);
    points.setAttribute('role', 'group'); points.classList.toggle('th-plein', P > 3);
    h.before(...diapos); D.body.append(points); mots(); etatM();
    diapos.forEach(diapo => { const v = diapo.querySelector('video'), son = diapo.querySelector('.th-son');
    if (son) son.onclick = () => { attend = false; v.muted = !v.muted; try { sessionStorage.setItem(MUET, v.muted ? '0' : '1'); } catch { /* private window */ } mots(); if (!v.muted) { chanter(false); window.MB_CHANSON?.taire(false); const r = radio(); if (r && !r.paused) D.querySelector('#radio-play')?.click(); } if (v.paused) v.play().catch(() => {}); };
    diapo.querySelector('.th-cmd').onclick = () => { pris = true; aller(P); const q = (hero.querySelector('select') || hero).getBoundingClientRect(); if (q.top < 100 || q.bottom > innerHeight * .9) scrollBy({ top: q.top - innerHeight * .4, behavior: CALME ? 'auto' : 'smooth' }); };
    let x0 = null; diapo.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); diapo.addEventListener('touchend', e => { const dx = x0 === null ? 0 : x0 - e.changedTouches[0].clientX; if (dx > 45) aller(vue + 1); else if (dx < -45 && vue > 1) aller(vue - 1); x0 = null; }, { passive: true }); });
    points.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.matches('.th-note')) { const on = !musique || musique.paused; noter(on ? '1' : '0'); chanter(on); } else aller(b.dataset.d ? +b.dataset.d : vue + (b.nextElementSibling ? -1 : 1)); };
    aller(vue, false);
  }
  /* a link to a place of the ordering panel shows that panel first */
  D.addEventListener('click', e => { if (vue !== P && diapos.length && !cadre().contains(e.target) && !points.contains(e.target) && e.target.closest?.('a[href*="#"],[data-compte],#v2-tete button,.v2-onglets a,.v2-onglets button')) { pris = true; aller(P, false); } }, true);
  addEventListener('hashchange', () => { pris = true; if (vue !== P) aller(P, false); });

  /* ── garlands ── */
  function placer() {
    if (glisse) return;
    const W = H.clientWidth, nav = [...D.querySelectorAll('.v2-nav,#menu')].find(visible);
    if (T.id && nav && W >= 1000) {
      const tete = D.querySelector('#v2-tete') || nav.closest('#entete') || nav.parentElement; if (!bande || bande.parentNode !== tete) { bande?.remove(); bande = el('span', 'th-entete'); bande.setAttribute('aria-hidden', 'true'); tete.append(bande); }
      const badges = [...D.querySelectorAll('.v2-badges>*,.v2-badges .cartes-ent>*')].filter(visible).map(e => e.getBoundingClientRect().right), G = badges.length ? Math.max(...badges) : 0;
      const droite = [...D.querySelectorAll('#v2-tete .v2-lang,#v2-tete .app-btn,#v2-tete .v2-pan')].filter(visible).map(e => e.getBoundingClientRect().left).filter(x => x > G), R = droite.length ? Math.min(...droite) : W, s = Math.min(1, Math.max(.45, (R - G) / 260)), c = Math.max(W / 2, G + 72 * s);
      bande.style.width = 839 * s + 'px'; bande.style.left = c - 425 * s - tete.getBoundingClientRect().left + 'px'; bande.style.top = (tete.contains(nav) ? nav.getBoundingClientRect().top - tete.getBoundingClientRect().top : tete.offsetHeight) - 88 * s + 'px'; bande.hidden = c + 62 * s > R || R - G < 90;
    } else if (bande) { bande.remove(); bande = null; }
    if (!hero) return; if (T.id) garnir(W); const r = cadre().getBoundingClientRect(), tel = W < 700;
    if (points) { points.style.top = haut(r) + (tel ? vue === P ? 28 : r.height : 0) + 'px'; points.style.left = r.left + (tel && vue === P ? 158 + points.offsetWidth / 2 : r.width / 2) + 'px'; }
    recaler(); dispatchEvent(new Event('mb-place')); /* js/chanson.js */
  }
  function garnir(W) {
    if (!cotes) { cotes = el('div', 'th-cotes', `<img alt="" src="${A}gauche.webp"><img alt="" src="${A}droite.webp">`); cotes.setAttribute('aria-hidden', 'true'); D.body.append(cotes); }
    const film = W < 700 ? null : dessus()?.querySelector('.ms-cadre'), r = (film || cadre()).getBoundingClientRect(), k = film ? Math.min(1, (r.height + 86) / 405) : 1, /* round the video on top, not lower than it */ y = haut(r), [g, d] = cotes.children, bordD = T.id === 'tet' ? 205 : 102, largD = T.id === 'tet' ? 470 : 473, m = Math.min(r.left, W - r.right), coin = m < 90;
    const sg = coin ? .42 : Math.min(k, r.left / 290), sd = W < 700 ? .27 : coin ? .42 : Math.min(k, (W - r.right) / (largD - bordD - 30));
    cotes.classList.toggle('th-coin', coin); cotes.style.height = y + 480 + 'px'; g.hidden = coin && W < 1000; d.hidden = W < 700 && vue !== P;
    Object.assign(g.style, { width: 470 * sg + 'px', left: (coin ? -8 * sg : r.left - 265 * sg) + 'px', top: y - (coin ? 24 : 56) * sg + 'px' });
    Object.assign(d.style, { width: largD * sd + 'px', left: (coin ? W - (largD - 14) * sd : r.right - bordD * sd) + 'px', top: y - (coin ? 24 : 56) * sd + 'px' });
  }

  /* ── Mama flies round and round, along the loop drawn by Jeff: [share of the page width, share of the panel height]. Right along the top, a turn at
     the right edge, back to the left over the dishes, out by the left edge (null = just outside) and in again, without end. ── */
  const LIGNE = [[null, .752], [0, .703], [.072, .64], [.148, .585], [.21, .515], [.31, .467], [.435, .447], [.537, .388], [.677, .312], [.787, .287], [.891, .371], [.947, .45], [.973, .53], [.953, .636], [.9, .735], [.767, .819], [.643, .855], [.508, .893], [.373, .917], [.204, .884], [.1, .848], [0, .797]];
  /* second drawing (Jeff, 26 Dec 2026): from the box on the left of the video, up and down over it, a turn at the right edge, back along the bottom.
     This is the round that starts with slide 1. With the video of the week on top, she keeps this line, over it and the carousel; without it, the round ends
     over the ordering panel, where the next rounds take the line above. Turns: right edge, left edge. */
  const ONDE = [[.112, .668], [.171, .674], [.224, .688], [.291, .681], [.322, .634], [.331, .542], [.339, .462], [.364, .432], [.390, .458], [.415, .569], [.442, .681], [.470, .753], [.526, .771], [.576, .753], [.600, .668], [.606, .554], [.610, .428], [.620, .342], [.643, .330], [.678, .357], [.715, .408], [.747, .485], [.779, .551], [.814, .563], [.843, .535], [.852, .428], [.864, .317], [.895, .289], [.931, .312], [.968, .390], [1.000, .504], [1.016, .611], [1.007, .708], [.976, .769], [.917, .807], [.861, .828], [.738, .835], [.649, .870], [.531, .914], [.447, .883], [.336, .845], [.246, .819], [.179, .817], [.137, .775]], VIRAGES = [31, 43];
  let minuteur = 0, tour = null, reste = 0, teinte = 0; /* reste = how far round she was (0 to 1) */
  function prevoir(ms) { if (!T.vol || CALME || !ACCUEIL) return; clearTimeout(minuteur); minuteur = setTimeout(voler, ms); }
  const part = () => { const e = tour.an.effect.getComputedTiming(); return e.progress || 0; }, surOnde = () => vue !== P || !!dessus(), mesure = () => { const r = sommet().getBoundingClientRect(); return [H.clientWidth, Math.round(haut(r)), Math.round(r.height)]; };
  function arreter(oublier) { clearTimeout(minuteur); if (!tour) return; reste = oublier ? 0 : part(); clearInterval(tour.eclats); tour.an.cancel(); tour.ciel.remove(); tour = null; }
  function trajet([W, y0, haute], v, ciel, onde) {
    const l = Math.min(300, Math.max(165, W * .17)), h = l * .45, ht = Math.min(onde ? 1e4 : haute, Math.max(420, (innerHeight - (W < 700 ? 125 : 95) - y0) / .917)), /* the whole loop fits in the first screen */ P = (onde ? ONDE : LIGNE).map(([x, y]) => [x === null ? -l * .6 : x * W, y * ht]), n = P.length, K = [];
    for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
      for (let j = 0; j < 8; j++) { const t = j / 8, q = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); K.push([q(0), q(1)]); } }
    const N = K.length, L = [0]; for (let i = 1; i <= N; i++) L.push(L[i - 1] + Math.hypot(K[i % N][0] - K[i - 1][0], K[i % N][1] - K[i - 1][1]));
    const [vd, vg] = VIRAGES.map(i => L[i * 8] / L[N]), borne = x => Math.max(-1, Math.min(1, x)), cap = s => borne(s < (vd + vg) / 2 ? (vd - s) / .018 : (s - .988) / .012); /* second line: she climbs steeply, so the side she shows depends on the turns only */
    v.style.width = l + 'px'; ciel.style.height = y0 + ht + h + 'px';
    /* steady speed; the nose follows the line; she turns round (rotateY) where the line changes direction, so the buffalo always leads */
    const cles = L.map((d, i) => { const a = K[(i + N - 3) % N], b = K[(i + 3) % N], [x, y] = K[i % N], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / g, uy = (b[1] - a[1]) / g, f = onde ? cap(d / L[N]) : borne(ux / .4), pente = onde ? f * Math.asin(borne(uy)) * 22 : ux * uy * 24;
      return { offset: i === N ? 1 : d / L[N], transform: `translate(${(x - l / 2).toFixed(1)}px,${(y0 + y - h / 2).toFixed(1)}px) perspective(900px) rotate(${pente.toFixed(1)}deg) rotateY(${(90 - 90 * f).toFixed(1)}deg)` }; });
    const an = v.animate(cles, { duration: L[N] / Math.min(200, Math.max(85, W * .1)) * 1000, fill: 'forwards' }); an.onfinish = encore; an.ligne = { K, L }; return an; }
  /* end of a round: the next one. From the second line to the first: at the nearest point, sliding over to it */
  function encore() {
    if (!tour) return; const avant = tour.an, [x, y] = avant.ligne.K[0], passe = tour.onde && !surOnde(); tour.onde = surOnde(); tour.an = trajet(tour.m, tour.v, tour.ciel, tour.onde); avant.cancel(); if (!passe) return;
    const { K, L } = tour.an.ligne, n = K.length, loin = k => Math.hypot(k[0] - x, k[1] - y); let i = 0; for (let j = 1; j < n * .3; j++) if (loin(K[j]) < loin(K[i])) i = j;
    tour.an.currentTime = L[i] / L[n] * tour.an.effect.getTiming().duration; tour.ciel.animate([{ transform: `translate(${x - K[i][0]}px,${y - K[i][1]}px)` }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' }); }
  function voler() {
    if (tour || !hero || CALME || !T.vol || !ACCUEIL) return;
    const img = n => `<span class="th-face"><img alt="" src="${A}${n}.webp" width="760" height="342"></span>`, ciel = el('div', 'th-ciel', `<span class="th-vol">${img('vol')}${img('vol-g')}</span>`), v = ciel.firstChild; ciel.setAttribute('aria-hidden', 'true'); D.body.append(ciel);
    const m = mesure(), onde = surOnde(); tour = { ciel, v, m, onde, an: trajet(m, v, ciel, onde) }; if (reste) tour.an.currentTime = reste * tour.an.effect.getTiming().duration;
    tour.eclats = setInterval(() => { /* stars behind her, in all the colours of the rainbow one after the other; everything rests while the panel is out of sight */
      const c = hero && cadre().getBoundingClientRect(), vu = !!c && c.bottom > 0 && sommet().getBoundingClientRect().top < innerHeight && !D.hidden, { an } = tour; if (!vu) { if (an.playState === 'running') an.pause(); return; } if (an.playState === 'paused') an.play();
      const q = v.getBoundingClientRect(), W = H.clientWidth; if (q.right < 0 || q.left > W || q.width < 40) return; const retour = tour.x !== undefined && q.left < tour.x; tour.x = q.left;
      for (let i = W < 700 ? 1 : 0; i < 3; i++) { const e = el('i', 'th-eclat'), t = 9 + Math.random() * 13, dx = q.width * Math.random() * .3; e.style.cssText = `left:${retour ? q.right - dx : q.left + dx}px;top:${q.top + scrollY + q.height * (.55 + Math.random() * .4)}px;width:${t}px;height:${t}px;--c:hsl(${teinte = (teinte + 25) % 360} 100% 52%)`; e.onanimationend = () => e.remove(); ciel.append(e); } }, 90);
  }
  /* the page moved or changed size: same place on the loop, new line */
  function recaler() { if (!tour || !hero) return; const m = mesure(); if (m.every((x, i) => Math.abs(x - tour.m[i]) < 3)) return; const p = part(), pause = tour.an.playState === 'paused'; tour.an.cancel(); tour.m = m; tour.an = trajet(m, tour.v, tour.ciel, tour.onde); tour.an.currentTime = p * tour.an.effect.getTiming().duration; if (pause) tour.an.pause(); }

  /* ── the home page is drawn again when the shop or the language changes: put everything back, before the picture is painted ── */
  const taille = window.ResizeObserver ? new ResizeObserver(() => placer()) : null;
  function suivre() {
    const h = trouver(); if (h !== hero) { diapos.forEach(d => d.remove()); points?.remove(); diapos = []; points = null; hero = h; if (taille) { taille.disconnect(); taille.observe(D.body); } if (h) { if (S.length) monter(h); if (vue === P) prevoir(2000); } else { cotes?.remove(); cotes = null; arreter(); } placer(); }
    else if (T.id && !bande?.isConnected && H.clientWidth >= 1000) placer(); }
  const partir = () => { new MutationObserver(suivre).observe(D.body, { childList: true, subtree: true }); suivre(); placer(); addEventListener('resize', placer); addEventListener('load', placer); D.fonts?.ready.then(placer); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
  window.MB_THEME_API = { aller, voler, placer, panneau: () => vue === P, taire: () => { chanter(false); attend = false; const v = video(); if (v && !v.muted) { v.muted = true; mots(); } }, vue: () => vue, tour: () => tour };
})();
