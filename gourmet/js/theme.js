/* Seasonal theme on the public pages (Jeff, 26 Dec 2026). Loaded by /api/ui.js only when a theme is active (server/themes.mjs).
   Every page, phones too: garland in the header. Home page: garlands and baubles beside the green panel, a carousel (the slides of
   Admin › Site, then the ordering panel, untouched, always last; it also runs without a theme) and Mama flying from edge to edge of the screen. Decorations never take a click, except Mama: she then goes like a rocket.
   Above the carousel: the video of the week (.ms-haut, js/chanson.js); garlands and flight then start from there. */
(() => {
  const T = window.MB_THEME; if (!T) return;
  const A = `assets/themes/${T.id}-`, D = document, H = D.documentElement, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ACCUEIL = /^\/(index\.html)?$/.test(location.pathname), dit = (fr, en) => /^en/.test(H.lang) ? en : fr, el = (t, c, h = '') => { const e = D.createElement(t); e.className = c; e.innerHTML = h; return e; };
  const visible = e => !!e && e.getClientRects().length > 0, haut = r => r.top + scrollY;
  /* a link straight to a dish, a group or an order opens on the ordering panel, not on the video. Only these names count: chat apps and networks add their own to every link (zarsrc, fbclid, igshid...) */
  const direct = !!location.hash || [...new URLSearchParams(location.search).keys()].some(k => /^(groupe|gb|gp|promo|offre|boutique|annule|id|k|b|d|m|r|q|rayon|sous|apercu|dans|kiosque|caisse)$/.test(k));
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
    if (!diapos.length) return; n = n < 1 ? P : n > P ? 1 : n; const change = n !== vue, sens = n > vue ? 100 : -100, avant = cadre().getBoundingClientRect(), repere = hero.nextElementSibling, y0 = repere?.getBoundingClientRect().top; vue = n; attend = false; clearTimeout(garde);
    diapos.forEach((d, i) => { d.classList.toggle('th-hors', i !== n - 1); if (i !== n - 1) d.querySelector('video')?.pause(); }); hero.classList.toggle('th-hors', n !== P);
    points.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.d === n)));
    const v = video(); if (v) { if (change) { if (v.ended) v.load(); else try { v.currentTime = 0; } catch { /* not loaded yet */ } } jouer(v); veiller(v, -1); } else if (n !== P) garde = setTimeout(() => aller(n + 1), S[n - 1].duree * 1000);
    const suivante = n !== P && diapos[n]?.querySelector('video'); if (suivante) suivante.preload = 'auto'; /* the next one gets ready */
    glisse?.cancel(); placer(); /* measured before the slide moves */
    if (change && anime && !CALME) { glisse = cadre().animate([{ transform: `translateX(${sens}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }); glisse.onfinish = glisse.oncancel = () => { glisse = null; }; glisse.finished.then(placer, () => {}); }
    if (avant.bottom < 0) scrollBy({ top: repere ? repere.getBoundingClientRect().top - y0 : cadre().getBoundingClientRect().height - avant.height, behavior: 'instant' }); /* already reading further down: the page does not jump */
    if (n === P) prevoir(600); /* once through, then the panel stays (owner, 26 Dec 2026): the video on top starts, js/chanson.js */ else arreter(true); /* Mama only flies once the Santa video is over, never over it (owner, 26 Dec 2026, evening) */ D.dispatchEvent(new Event('mb-vue')); /* js/chanson.js */
  }
  /* videos start with their sound (Jeff, 26 Dec 2026). A browser may refuse sound before the first touch of the page: then the video starts muted and
     the sound comes at that first touch. « Couper le son » holds for the visit; never over the radio or the music.
     The video on top (js/chanson.js) or the MamaBoon song makes way for the clip each time it comes back, and goes on afterwards */
  let attend = false; const MUET = 'mb-video-son', coupe = () => { try { return sessionStorage.getItem(MUET) === '0'; } catch { return false; } };
  const autreChant = () => { const r = radio(); return (!!r && !r.paused) || (!!musique && !musique.paused) || !!window.MB_CHANSON?.voix?.(); }, sonVoulu = () => S[vue - 1]?.son !== false && !coupe() && !autreChant();
  function jouer(v) {
    attend = false; v.muted = !sonVoulu(); if (!v.muted) window.MB_CHANSON?.taire(false); mots(); const p = v.play(); if (p) p.catch(() => { if (v.muted || video() !== v) return; v.muted = true; attend = true; mots(); v.play().catch(() => {}); }); }
  for (const e of ['click', 'keydown', 'touchend']) D.addEventListener(e, x => { const v = video(); if (!attend || !v || x.target.closest?.('.th-diapo button,.th-points,a,.radio,.ms-haut button,.ms-video') || navigator.userActivation?.hasBeenActive === false) return; attend = false; if (!sonVoulu()) return; v.muted = false; window.MB_CHANSON?.taire(false); mots(); if (v.paused) v.play().catch(() => { v.muted = true; attend = true; mots(); v.play().catch(() => {}); }); }, true);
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
    diapo.querySelector('.th-cmd').onclick = () => { aller(P); const q = (hero.querySelector('select') || hero).getBoundingClientRect(); if (q.top < 100 || q.bottom > innerHeight * .9) scrollBy({ top: q.top - innerHeight * .4, behavior: CALME ? 'auto' : 'smooth' }); };
    let x0 = null; diapo.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); diapo.addEventListener('touchend', e => { const dx = x0 === null ? 0 : x0 - e.changedTouches[0].clientX; if (dx > 45) aller(vue + 1); else if (dx < -45 && vue > 1) aller(vue - 1); x0 = null; }, { passive: true }); });
    points.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.matches('.th-note')) { const on = !musique || musique.paused; noter(on ? '1' : '0'); chanter(on); } else aller(b.dataset.d ? +b.dataset.d : vue + (b.nextElementSibling ? -1 : 1)); };
    aller(vue, false);
  }
  /* a link to a place of the ordering panel shows that panel first */
  D.addEventListener('click', e => { if (vue !== P && diapos.length && !e.target.closest?.('.th-inter') && !cadre().contains(e.target) && !points.contains(e.target) && e.target.closest?.('a[href*="#"],[data-compte],#v2-tete button,.v2-onglets a,.v2-onglets button')) { aller(P, false); } }, true);
  addEventListener('hashchange', () => { if (vue !== P) aller(P, false); });

  /* ── garlands ── */
  /* their little lights blink yellow, red and green (owner, 28 Dec 2026), phones and computers. One spot per bulb of the pictures (their own pixels), plus a few on the bare branches;
     Tet has lanterns, no bulbs. One slow timer for all, stopped in a hidden tab: under 3 flashes a second, still for visitors who ask for less motion */
  const BULBES = { entete: [839, 104, [[36, 77], [61, 74], [87, 76], [133, 79], [170, 86], [190, 86], [207, 74], [230, 83], [253, 82], [280, 68], [307, 80], [344, 64], [503, 34], [537, 55], [560, 62], [588, 78], [609, 64], [648, 83], [670, 70], [688, 75], [712, 84], [732, 71], [751, 72], [778, 75]]],
    gauche: [470, 478, [[45, 50], [95, 64], [130, 30], [209, 49], [272, 46], [248, 71], [148, 140], [96, 168], [45, 160], [62, 200]]],
    droite: [473, 478, [[85, 45], [125, 58], [161, 77], [182, 58], [165, 110], [211, 96], [243, 87], [225, 140], [261, 64], [280, 42], [300, 25], [346, 46], [372, 20], [397, 77], [420, 110], [415, 160], [405, 215], [330, 175]]] };
  let phase = 0; const eclairer = () => { for (const l of D.querySelectorAll('.th-lum')) l.dataset.f = phase; };
  function bulbes(boite, cle, e, img) {
    let l = boite.querySelector('.th-lum-' + cle); if (T.id === 'tet') return l?.remove(); const [w, h, L] = BULBES[cle];
    if (!l) { l = el('span', 'th-lum th-lum-' + cle, L.map(([x, y]) => `<i style="left:${(x / w * 100).toFixed(2)}%;top:${(y / h * 100).toFixed(2)}%"></i>`).join('')); l.dataset.f = phase; boite.append(l); }
    l.style.setProperty('--e', e.toFixed(3)); l.style.aspectRatio = w + '/' + h; if (img) { l.hidden = img.hidden; Object.assign(l.style, { width: img.style.width, left: img.style.left, top: img.style.top || '0px' }); }
  }
  if (!CALME) setInterval(() => { if (!D.hidden) { phase = (phase + 1) % 6; eclairer(); } }, 550);
  /* the visitor's own switch for these lights, right of the basket (owner, 29 Dec 2026, red box): the owner's photo of a wall switch, as sent = on, rocker turned over and dark = off: on by default, the choice is remembered. Computers, V2 and V3 */
  const LUM = 'mb-theme-lumieres'; let allume = true, inter = null, mot = null; try { allume = localStorage.getItem(LUM) !== '0'; } catch { /* private window */ } H.classList.toggle('th-eteint', !allume);
  const direInter = () => { if (!inter) return; const m = allume ? dit('Éteindre les lumières', 'Turn the lights off') : dit('Allumer les lumières', 'Turn the lights on'); if (inter.title !== m) { inter.title = m; inter.setAttribute('aria-label', m); } inter.setAttribute('aria-pressed', String(allume)); if (mot) mot.textContent = allume ? 'On' : 'Off'; };
  /* its state under it, « On » or « Off » instead of « Guirlandes » (owner, 30 Dec 2026, red cross); two lines when the window is narrow. The button already says it to screen readers */
  function interrupteur(W) {
    const tete = D.querySelector('#v2-tete'), ok = W >= 1000 && !!T.id && T.id !== 'tet' && !H.hasAttribute('data-kiosque') && visible(tete), pan = ok && [...tete.querySelectorAll('.v2-pan')].find(visible); H.classList.toggle('th-avec-inter', !!pan); if (!pan) { inter?.remove(); mot?.remove(); inter = mot = null; return; }
    if (!inter || inter.parentNode !== tete) { inter?.remove(); inter = el('button', 'th-inter', '<svg viewBox="0 0 45 88" aria-hidden="true"><clipPath id="th-bascule"><rect x="14" y="18" width="18" height="50"/></clipPath><image href="assets/interrupteur.webp" width="45" height="88"/><g class="th-bascule"><image href="assets/interrupteur.webp" width="45" height="88" clip-path="url(#th-bascule)"/></g></svg>'); inter.type = 'button';
      inter.onclick = () => { allume = !allume; try { localStorage.setItem(LUM, allume ? '1' : '0'); } catch { /* private window */ } H.classList.toggle('th-eteint', !allume); interrupteur(H.clientWidth); }; mot?.remove(); mot = el('span', 'th-mot', ''); mot.setAttribute('aria-hidden', 'true'); mot.onclick = () => inter?.click(); tete.append(inter, mot); }
    const p = pan.getBoundingClientRect(), t = tete.getBoundingClientRect(), large = W - p.right >= 100, c = large ? 62 : 54, l = Math.round(c * 45 / 88); Object.assign(inter.style, { width: l + 'px', height: c + 'px', left: p.right - t.left + (large ? 71 - l / 2 : 12) + 'px', top: p.top - t.top + (p.height - c) / 2 + 'px' }); direInter();
    mot.classList.toggle('th-mot-2', !large); const m = mot.offsetWidth, i = inter.getBoundingClientRect(), n = [...D.querySelectorAll('.v2-nav,#menu')].find(visible), u = large && n && [...n.querySelectorAll('a,button')].find(visible), g = u ? W - Math.max(12, u.getBoundingClientRect().left) + 6 : 0; /* g: past the garland's tip */ Object.assign(mot.style, { left: Math.min(Math.max(i.left + i.width / 2 - m / 2, g), W - m - 3, large ? p.right + 95 - m : W) /* never into the radio, 98 px after the basket (js/v2.js), however long the menu row is */ - t.left + 'px', top: i.bottom - t.top + (large ? 9 : 3) + 'px' });
  }
  function placer() {
    if (glisse) return; let long = 0; interrupteur(H.clientWidth);
    const W = H.clientWidth, nav = [...D.querySelectorAll('.v2-nav,#menu')].find(visible);
    const tuner = T.id && W < 700 ? [D.querySelector('.v2-rtop .radio')].find(visible) : null; H.classList.toggle('th-sous', !!tuner); H.classList.toggle('th-haut', !tuner && W < 1000);
    const hote = tuner && ([D.querySelector('.v2-appl')].find(visible) || tuner.closest('.v2-rtop')); D.querySelectorAll('.th-hote').forEach(e => e !== hote && e.classList.remove('th-hote')); hote?.classList.add('th-hote');
    if (hote) { /* phones (owner, 29 Dec 2026, red box: above the tuner, no baubles): the garland hangs right under the header, across the whole width, before the install button and the radio; without a radio it stays in the header */
      if (!bande || bande.parentNode !== hote) { bande?.remove(); bande = el('span', 'th-entete'); bande.setAttribute('aria-hidden', 'true'); hote.append(bande); }
      bande.hidden = false; bande.style.width = W + 'px'; bande.style.left = W * (.5 - 425 / 839) + 'px'; bande.style.top = '0px'; long = W / 839;
    } else if (T.id && W >= 1000 && visible(D.querySelector('#v2-tete'))) { /* computers, V2 and V3 (owner, 28 Dec 2026: « more space on the green header so the top ribbon is centred »): css/theme.css makes the header taller, the ribbon is in the middle, under the badges.
         29 Dec 2026, owner's drawing: Ticket Restaurant and the cards go right, next to the flag, and the bow moves up into the middle of the gap after Deliveroo; the header is then its normal height. Gap too small: under the badges as before */
      const tete = D.querySelector('#v2-tete'), tr = tete.querySelector('.v2-badges .tr'), R = visible(tr) ? tr.getBoundingClientRect().left : 0, G = R ? Math.max(0, ...[...tr.parentNode.children].filter(e => e !== tr && visible(e)).map(e => e.getBoundingClientRect()).filter(q => q.left < R).map(q => q.right)) : 0;
      const k = (R - G - 14) / 126, monte = k >= .6, s = monte ? Math.min(.93, k, (tete.querySelector('.v2-barre')?.offsetHeight || 80) / 84) : W < 1300 ? .85 : .93, x = monte ? (G + R) / 2 /* in the middle of the gap, not of the page (owner, 29 Dec 2026, red box and arrow) */ : W / 2; H.classList.toggle('th-monte', monte); long = s; if (!bande || bande.parentNode !== tete) { bande?.remove(); bande = el('span', 'th-entete'); bande.setAttribute('aria-hidden', 'true'); tete.append(bande); }
      bande.hidden = false; bande.style.width = 839 * s + 'px'; bande.style.left = x - 425 * s - tete.getBoundingClientRect().left + 'px'; bande.style.top = tete.offsetHeight - 11 - 88 * s + 'px'; /* 11: the bow's tips just clear of the blue band, css/theme.css */
    } else if (T.id && nav && W >= 1000) {
      const tete = D.querySelector('#v2-tete') || nav.closest('#entete') || nav.parentElement; if (!bande || bande.parentNode !== tete) { bande?.remove(); bande = el('span', 'th-entete'); bande.setAttribute('aria-hidden', 'true'); tete.append(bande); }
      const badges = [...D.querySelectorAll('.v2-badges>*,.v2-badges .cartes-ent>*')].filter(visible).map(e => e.getBoundingClientRect().right), G = badges.length ? Math.max(...badges) : 0;
      const droite = [...D.querySelectorAll('#v2-tete .v2-lang,#v2-tete .app-btn,#v2-tete .v2-pan')].filter(visible).map(e => e.getBoundingClientRect().left).filter(x => x > G), R = droite.length ? Math.min(...droite) : W, s = Math.min(1, Math.max(.45, (R - G) / 260)), c = Math.max(W / 2, G + 72 * s);
      bande.style.width = 839 * s + 'px'; bande.style.left = c - 425 * s - tete.getBoundingClientRect().left + 'px'; bande.style.top = (tete.contains(nav) ? nav.getBoundingClientRect().top - tete.getBoundingClientRect().top : tete.offsetHeight) - 88 * s + 'px'; bande.hidden = c + 62 * s > R || R - G < 90;
    } else if (T.id && W < 1000 && visible(D.querySelector('#v2-tete .v2-barre'))) { /* phones and tablets (owner, 28 Dec 2026: « same as desktop »): across the whole header, bow in the middle under the buttons; css/theme.css keeps it behind them and leaves it room below */
      const tete = D.querySelector('#v2-tete'), b = tete.querySelector('.v2-barre'), s = Math.min(W / 839, .72); if (!bande || bande.parentNode !== tete) { bande?.remove(); bande = el('span', 'th-entete'); bande.setAttribute('aria-hidden', 'true'); tete.append(bande); }
      bande.hidden = false; bande.style.width = 839 * s + 'px'; bande.style.left = W / 2 - 425 * s + 'px'; bande.style.top = b.offsetTop + b.offsetHeight - (W < 700 ? 20 : 88 * s) + 'px';
    } else if (bande) { bande.remove(); bande = null; }
    if (bande) { bulbes(bande, 'entete', parseFloat(bande.style.width) / 839); const un = W >= 1000 && nav && [...nav.querySelectorAll('a,button')].find(visible); allonger(long, W, un ? Math.max(12, Math.round(un.getBoundingClientRect().left)) : 0); } if (!hero) return; if (T.id) garnir(W); const r = cadre().getBoundingClientRect(), tel = W < 700;
    if (points) { points.style.top = haut(r) + (tel ? vue === P ? 28 : r.height : 0) + 'px'; points.style.left = r.left + (tel && vue === P ? 158 + points.offsetWidth / 2 : r.width / 2) + 'px'; }
    recaler(); dispatchEvent(new Event('mb-place')); /* js/chanson.js */
  }
  /* phones, and computers in V2 and V3 (owner, 29 Dec 2026: « make the light strip longer »): the ribbon goes on to both edges of the screen with pieces of its own picture, one in two turned over so that the joins match, lights included */
  /* lo (computers; owner, 29 Dec 2026, evening, red marks on a screenshot: « shorten the top garland like this »): the garland is as wide as the menu, from its first button to the same distance from the right edge, and each side ends with the thin tip of the picture */
  function allonger(s, W, lo = 0) {
    let z = bande.querySelector('.th-bouts'); if (!s) return z?.remove(); const g = bande.getBoundingClientRect().left, cle = [T.id, W, s.toFixed(3), Math.round(g), lo].join(); if (z?.dataset.cle === cle) return; z?.remove();
    z = el('span', 'th-bouts'); z.dataset.cle = cle; Object.assign(z.style, { left: -g + 'px', width: W + 'px' }); const tet = T.id === 'tet', [a, b, c, d] = tet ? [0, 171, 640, 839] : [60, 230, 609, 779], fond = getComputedStyle(bande).backgroundImage;
    const bout = (x, de, fin, tourne) => { const l = fin - de, L = tet ? [] : BULBES.entete[2].filter(p => p[0] > de + 8 && p[0] < fin - 8), t = el('span', 'th-bout', L.length ? '<span class="th-lum" data-f="' + phase + '" style="--e:' + s.toFixed(3) + '">' + L.map(p => '<i style="left:' + ((p[0] - de) / l * 100).toFixed(2) + '%;top:' + (p[1] / 1.04).toFixed(2) + '%"></i>').join('') + '</span>' : ''); Object.assign(t.style, { left: x + 'px', width: l * s + 'px', backgroundImage: fond, backgroundSize: 839 * s + 'px ' + 104 * s + 'px', backgroundPosition: -de * s + 'px 0', transform: tourne ? 'scaleX(-1)' : '' }); z.append(t); };
    if (lo) { /* n = what is missing beyond the joint, in points of the picture: whole pairs, then a piece turned over up to m and the picture from m to its tip */
      let n = (g + a * s - lo) / s, x = g + a * s, m; const l = (b - a) * s, r = (d - c) * s;
      if (n > a + 4) { for (; n > 2 * b - a; n -= 2 * (b - a)) { bout(x -= l, a, b, true); bout(x -= l, a, b, false); } m = (n + a) / 2; bout(x -= (m - a) * s, a, m, true); bout(x -= m * s, 0, m, false); }
      n = (W - lo - g - d * s) / s; x = g + d * s;
      if (n > 839 - d + 4) { for (; n > d + 839 - 2 * c; n -= 2 * (d - c)) { bout(x, c, d, true); bout(x + r, c, d, false); x += 2 * r; } m = (d + 839 - n) / 2; bout(x, m, d, true); bout(x + (d - m) * s, m, 839, false); }
      return bande.prepend(z); }
    for (let x = g + a * s, t = true; x > 0; t = !t) { x -= (b - a) * s; bout(x, a, b, t); }
    for (let x = g + d * s, t = true; x < W; x += (d - c) * s, t = !t) bout(x, c, d, t);
    bande.prepend(z);
  }
  function garnir(W) {
    if (!cotes) { cotes = el('div', 'th-cotes', '<img alt=""><img alt="">'); cotes.setAttribute('aria-hidden', 'true'); D.body.append(cotes); }
    const film = W < 700 ? null : dessus()?.querySelector('.ms-place'), r = (film || cadre()).getBoundingClientRect(), k = film ? Math.min(1, (r.height + 86) / 405, film.closest('.ms-grand') && W >= 1000 ? Math.max(.75, (r.left - 190) / 371) : 1) /* beside the bigger video (2 Jan 2027): a little smaller when the window is narrow, the snowman and the children keep their room */ : 1, /* round the video on top, not lower than it */ y = haut(r), [g, d] = cotes.children, bordD = T.id === 'tet' ? 205 : 102, largD = T.id === 'tet' ? 470 : 473, m = Math.min(r.left, W - r.right), coin = m < 90;
    /* round the smaller video: whole branches; the others have a rectangle cut out, made for a panel that fills it (owner, 26 Dec 2026: no square) */
    const entier = film && T.id !== 'tet' ? '-entier' : ''; for (const [i, c] of [[g, 'gauche'], [d, 'droite']]) { const s = `${A}${c}${entier}${H.dataset.ciel === 'nuit' ? '-nuit' : ''}.webp`; /* -nuit: without the shadow made for a cream page */ if (i.getAttribute('src') !== s) i.src = s; }
    const sg = coin ? .42 : Math.min(k, r.left / 290), sd = W < 700 ? .27 : coin ? .42 : Math.min(k, (W - r.right) / (largD - bordD - 30));
    cotes.classList.toggle('th-coin', coin); cotes.style.height = y + 480 + 'px'; g.hidden = coin && W < 1000; d.hidden = W < 700 && vue !== P;
    Object.assign(g.style, { width: 470 * sg + 'px', left: (coin ? -8 * sg : film && T.id !== 'tet' ? Math.min(r.left - 265 * sg, Math.max(r.left - 363 * sg, 126)) /* owner, 29 Dec 2026 (drawing): as far out as the right one, up to the edge of the panel, the video in the middle; never on the snowman's place */ : r.left - 265 * sg) + 'px', top: y - (coin ? 24 : 56) * sg + 'px' });
    Object.assign(d.style, { width: largD * sd + 'px', left: (coin ? W - (largD - 14) * sd : r.right - bordD * sd) + 'px', top: y - (coin ? 24 : 56) * sd + 'px' }); bulbes(cotes, 'gauche', sg, g); bulbes(cotes, 'droite', sd, d);
    /* the film a little left of the centre, towards the middle of what the two branches leave free: .36 of the way = 19 px on a wide screen; the whole way (53 px) was too far left, too close to the left baubles (owner, 29 Dec 2026, two arrows). 288 and 70 = inner edge of each drawing. Only the film moves, the branches are placed from .ms-place */
    film?.style.setProperty('--dec', !coin && W >= 1000 && T.id !== 'tet' ? (.36 * ((r.left + r.right) / 2 - (parseFloat(g.style.left) + 288 * sg + parseFloat(d.style.left) + 70 * sd) / 2)).toFixed(1) + 'px' : '0px');
  }

  /* ── Mama crosses the screen, goes out by one edge and comes back by the opposite one, at the same place, for ever (owner, 26 Dec 2026, evening;
     it replaces the closed loops drawn before). A click on her: she takes off like a rocket, with a burst of stars and a twinkling sound.
     One line = one crossing: [side she faces when she comes in (1 right, -1 left), points as shares of the screen, edge she leaves by, place on that edge].
     She comes in opposite the edge the line before went out by; the first line follows the last. ── */
  const PASSAGES = [
    [1, [[.15, .6], [.3, .46], [.42, .52], [.55, .7], [.7, .56], [.85, .38]], 'droite', .42],
    [1, [[.16, .52], [.34, .64], [.5, .56]], 'haut', .68],
    [1, [[.72, .74], [.8, .5]], 'droite', .34],
    [1, [[.18, .34], [.38, .5], [.54, .66]], 'bas', .66],
    [1, [[.7, .24], [.8, .44], [.86, .64], [.76, .78], [.58, .74], [.38, .56], [.18, .46]], 'gauche', .48],
    [-1, [[.84, .58], [.62, .54], [.44, .4]], 'haut', .3],
    [-1, [[.24, .76], [.13, .58], [.16, .4], [.32, .34], [.52, .5], [.76, .66]], 'droite', .62]];
  let minuteur = 0, tour = null, reste = 0, teinte = 0; /* reste = how far round she was (0 to 1) */
  function prevoir(ms) { if (!T.vol || CALME || !ACCUEIL) return; clearTimeout(minuteur); minuteur = setTimeout(voler, ms); }
  const part = () => tour.an.effect.getComputedTiming().progress || 0, mesure = () => [H.clientWidth, innerHeight];
  function arreter(oublier) { clearTimeout(minuteur); if (!tour) return; reste = oublier || tour.luge ? 0 : part(); clearInterval(tour.eclats); tour.an.cancel(); if (tour.luge) window.MBLuge.finir(); tour.ciel.remove(); tour = null; }
  const largeur = W => Math.min(W * .9, (T.taille || 100) / 100 * .8 * Math.min(300, Math.max(165, W * .17))); /* 20 % smaller (owner, 29 Dec 2026), then the size chosen in the admin, 100 % = this one (owner, 30 Dec 2026) */
  function trajet([W, B], v) {
    const l = largeur(W), h = l * .45, m = l * .62, PAS = 22, borne = (x, k = 1) => Math.max(-k, Math.min(k, x)); /* m: far enough out to be out of sight, even nose up */
    const sortie = (bord, k) => ({ droite: [W + m, k * B], gauche: [-m, k * B], haut: [k * W, -m], bas: [k * W, B + m] })[bord], OPPOSE = { droite: 'gauche', gauche: 'droite', haut: 'bas', bas: 'haut' }, n = PASSAGES.length;
    const lignes = PASSAGES.map(([, pts, bord, k], i) => { const [, , b, q] = PASSAGES[(i + n - 1) % n]; return [sortie(OPPOSE[b], q), ...pts.map(([x, y]) => [x * W, y * B]), sortie(bord, k)]; });
    const vers = (p, a, b) => [p[0] + b[0] - a[0], p[1] + b[1] - a[1]], etapes = []; let total = 0;
    lignes.forEach((L, i) => {
      const avant = lignes[(i + n - 1) % n], apres = lignes[(i + 1) % n], P = [vers(avant[avant.length - 2], avant[avant.length - 1], L[0]), ...L, vers(apres[1], apres[0], L[L.length - 1])], fin = []; /* same slope out and in */
      for (let j = 1; j < P.length - 2; j++) for (let s = 0; s < 16; s++) { const [a, b, c, d] = P.slice(j - 1, j + 3), t = s / 16; fin.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
      fin.push(L[L.length - 1]); const long = [0]; for (let j = 1; j < fin.length; j++) long.push(long[j - 1] + Math.hypot(fin[j][0] - fin[j - 1][0], fin[j][1] - fin[j - 1][1]));
      const D0 = long[long.length - 1], N = Math.ceil(D0 / PAS), K = []; let j = 0; /* equal steps: steady speed */
      for (let s = 0; s <= N; s++) { const x = D0 * s / N; while (j < fin.length - 2 && long[j + 1] < x) j++; const t = (x - long[j]) / (long[j + 1] - long[j] || 1); K.push([0, 1].map(q => fin[j][q] + (fin[j + 1][q] - fin[j][q]) * t)); }
      /* the side she shows follows left and right; it stays the same while she climbs or dives, and turns softly */
      let cote = PASSAGES[i][0]; const caps = K.map((k, s) => { const a = K[Math.max(0, s - 2)], b = K[Math.min(N, s + 2)], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / g; if (Math.abs(ux) > .3) cote = Math.sign(ux); return [cote, (b[1] - a[1]) / g]; }), R = Math.max(2, Math.round(l * .35 / PAS));
      K.forEach(([x, y], s) => { let f = 0, u = 0; for (let q = -R; q <= R; q++) { const c = caps[Math.max(0, Math.min(N, s + q))]; f += c[0]; u += c[1]; } f /= 2 * R + 1; u /= 2 * R + 1;
        etapes.push([total + D0 * s / N, `translate(${(x - l / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px) perspective(900px) rotate(${(f * borne(Math.asin(borne(u)) * 57.3, 58)).toFixed(1)}deg) rotateY(${(90 - 90 * f).toFixed(1)}deg)`]); });
      total += D0; });
    v.style.width = l + 'px'; /* two steps at the same moment, out by one edge and in by the other: she jumps, unseen */
    let fait = 0; /* never a step back, even by a rounding: the browser would refuse the whole flight */
    return v.animate(etapes.map(([d, transform], i) => ({ offset: fait = i === etapes.length - 1 ? 1 : Math.min(1, Math.max(fait, d / total)), transform })), { duration: total / Math.min(200, Math.max(85, W * .1)) * 1000, iterations: Infinity }); }

  /* stars: red and green in turn at Christmas (owner, 26 Dec 2026), all the colours of the rainbow for the other themes */
  function etoile(x, y, t) { const e = el('i', 'th-eclat'); e.style.cssText = `left:${x - t / 2}px;top:${y - t / 2}px;width:${t}px;height:${t}px;--c:hsl(${T.id === 'noel' ? (teinte = teinte ? 0 : 1) ? '355 95% 50%' : '125 95% 44%' : `${teinte = (teinte + 25) % 360} 100% 52%`})`; e.onanimationend = () => e.remove(); tour.ciel.append(e); return e; }
  /* the sound, made here: a breath of air for the rocket, then little bells, high and light. Only at a click, so the browser allows it */
  let ondes = null, dernier = 0;
  function tinter() {
    try {
      ondes ||= new (window.AudioContext || window.webkitAudioContext)(); if (ondes.state !== 'running') ondes.resume(); const t0 = ondes.currentTime + .03, sortie = ondes.createGain(); sortie.gain.value = .5; sortie.connect(ondes.destination);
      const bruit = ondes.createBuffer(1, ondes.sampleRate * 1.6, ondes.sampleRate), d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const air = ondes.createBufferSource(), filtre = ondes.createBiquadFilter(), ga = ondes.createGain(); air.buffer = bruit; filtre.type = 'bandpass'; filtre.Q.value = 1.2; filtre.frequency.setValueAtTime(300, t0); filtre.frequency.exponentialRampToValueAtTime(3200, t0 + .5); filtre.frequency.exponentialRampToValueAtTime(500, t0 + 1.6);
      ga.gain.setValueAtTime(.001, t0); ga.gain.exponentialRampToValueAtTime(.3, t0 + .25); ga.gain.exponentialRampToValueAtTime(.001, t0 + 1.55); air.connect(filtre).connect(ga).connect(sortie); air.start(t0);
      const NOTES = [1568, 1760, 2093, 2349, 2637, 3136, 3520, 4186];
      for (let i = 0; i < 26; i++) { const t = t0 + i * .085 + Math.random() * .05, f = NOTES[Math.floor(Math.random() * NOTES.length)], fort = .16 * (1 - i / 34);
        for (const [k, g, duree] of [[1, fort, .55], [2.76, fort * .3, .22]]) { const o = ondes.createOscillator(), v = ondes.createGain(); o.frequency.value = f * k; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + duree); o.connect(v).connect(sortie); o.start(t); o.stop(t + duree + .02); } }
    } catch { /* no sound in this browser: she flies all the same */ } }
  const DUREE_FUSEE = 2800;
  function decoller() {
    if (!tour) return; const t = performance.now(); tour.fusee = t + DUREE_FUSEE; tour.an.playbackRate = Math.max(3, tour.an.playbackRate); if (t - dernier < 400) return; dernier = t; tinter();
    const q = tour.v.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
    for (let i = 0, n = H.clientWidth < 700 ? 26 : 46; i < n; i++) { const a = Math.random() * 6.283, r = 70 + Math.random() * 190; etoile(x, y, 10 + Math.random() * 20).animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(1.4)`, opacity: 1, offset: .55 }, { transform: `translate(${Math.cos(a) * r * 1.15}px,${Math.sin(a) * r * 1.15 + 40}px) scale(.3) rotate(120deg)`, opacity: 0 }], { duration: 1250, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }); } }
  function voler() {
    if (tour || !hero || CALME || !T.vol || !ACCUEIL) return;
    const img = n => `<span class="th-face"><img alt="" src="${A}${n}.webp" width="760" height="342"></span>`, ciel = el('div', 'th-ciel', `<span class="th-vol">${img('vol')}${img('vol-g')}<span class="th-prise"></span></span>`), v = ciel.firstChild; ciel.setAttribute('aria-hidden', 'true'); D.body.append(ciel);
    /* computers, top of the page: she tows the children's sledge (js/luge.js; owner, 1 Jan 2027); otherwise her usual way */
    const m = mesure(), Z = window.MBLuge?.plan(false, largeur(m[0])), tire = Z && window.MBLuge.lancer(Z, v, ciel); tour = { ciel, v, m, an: tire || trajet(m, v), luge: tire ? Z.cle : '', n: 0, fusee: 0 }; if (reste && !tire) tour.an.currentTime = reste * tour.an.effect.getTiming().duration; v.lastChild.onclick = decoller;
    tour.eclats = setInterval(() => { /* phones: she flies while the videos or the panel are in sight; further down the page she fades out and waits */
      const c = hero && cadre().getBoundingClientRect(), ici = !!c && c.bottom > 0 && sommet().getBoundingClientRect().top < innerHeight, vu = !!c && !D.hidden && (ici || H.clientWidth >= 1000), { an } = tour; ciel.classList.toggle('th-loin', !vu); ciel.classList.toggle('th-suit', vu && !ici); /* computers: she goes on while the page scrolls (owner, 27 Dec 2026), and takes no click over the dishes */ if (!vu) { if (an.playState === 'running') an.pause(); tour.p = null; return; } if (an.playState === 'paused') an.play();
      /* towing the sledge she passes over the video's buttons at every round: near a button the click is for the button, not for her (1 Jan 2027) */
      if (tour.luge) { const q = v.getBoundingClientRect(), M = 30; v.lastChild.style.pointerEvents = [...D.querySelectorAll('[class*="ms-"] button,[class*="ms-"] a,.pj-bt,.v2-nav a,.v2-une button,.v2-une a,#intro-v3 a,#intro-v3 button')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.left < q.right + M && r.right > q.left - M && r.top < q.bottom + M && r.bottom > q.top - M; }) ? 'none' : ''; }
      if (!tour.change) { const Z = window.MBLuge?.plan(!!tour.luge, largeur(H.clientWidth)), k = Z ? Z.cle : ''; if (k === tour.luge || (k && tour.refus === k)) tour.n = 0; else if (++tour.n > (k ? 6 : 1)) changer(k); }
      /* the rocket: six times faster, then back to her usual speed little by little */
      const encore = tour.fusee - performance.now(), vise = encore > 0 ? 1 + 5 * Math.min(1, encore / 1000) : 1, allure = an.playbackRate + (vise - an.playbackRate) * .5; if (allure !== 1) an.playbackRate = Math.abs(allure - 1) < .03 ? 1 : allure;
      const q = v.getBoundingClientRect(), W = H.clientWidth, x = q.left + q.width / 2, y = q.top + q.height / 2, p = tour.p; tour.p = [x, y]; if (!p) return; const dx = x - p[0], dy = y - p[1], d = Math.hypot(dx, dy); if (d < .5 || d > Math.min(W, innerHeight) * .5 || q.right < 0 || q.left > W || q.bottom < 0 || q.top > innerHeight) return; /* still, just jumped to the other edge, or out of sight */
      const l = v.offsetWidth, vite = an.playbackRate > 1.5, nb = (W < 700 ? 2 : 3) * (vite ? 4 : 1); for (let i = 0; i < nb; i++) { const k = l * (.24 + Math.random() * .24) + d * Math.random(), e = (Math.random() - .35) * l * .22; etoile(x - dx / d * k, y - dy / d * k + e, (9 + Math.random() * 13) * (vite ? 1.35 : 1)); } }, 90);
  }
  /* from the sledge to her usual way, or back: the page was scrolled, or its blocks moved */
  function changer(k) { const x = tour; x.change = true; x.ciel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: 'forwards' }).onfinish = () => { if (tour !== x) return; arreter(true); voler(); if (!tour) return; if (!tour.luge) tour.refus = k; tour.ciel.animate([{ opacity: 0 }, { opacity: 1 }], 400); }; }
  /* the window changed size: same place on the way, new line (a phone's address bar comes and goes: no change for so little) */
  function recaler() { if (!tour || !hero || tour.luge) return; const m = mesure(), t = tour.m; if (Math.abs(m[0] - t[0]) < 3 && Math.abs(m[1] - t[1]) < (m[0] < 700 ? 130 : 3)) return; const p = part(), { playState, playbackRate } = tour.an; tour.an.cancel(); tour.m = m; tour.an = trajet(m, tour.v); tour.an.currentTime = p * tour.an.effect.getTiming().duration; tour.an.playbackRate = playbackRate; if (playState === 'paused') tour.an.pause(); }

  /* ── the home page is drawn again when the shop or the language changes: put everything back, before the picture is painted ── */
  const taille = window.ResizeObserver ? new ResizeObserver(() => placer()) : null;
  let cachee = false; /* in a hidden frame the page has no width: nothing is visible, each redraw called for another one and the browser froze */
  function suivre() {
    if (!H.clientWidth) { cachee = true; return; } const h = trouver(); if (h !== hero) { diapos.forEach(d => d.remove()); points?.remove(); diapos = []; points = null; hero = h; if (taille) { taille.disconnect(); taille.observe(D.body); } if (h) { if (S.length) monter(h); if (vue === P) prevoir(2000); } else { cotes?.remove(); cotes = null; arreter(); } placer(); }
    else if (T.id && !bande?.isConnected && (H.clientWidth >= 1000 || D.querySelector('#v2-tete .v2-barre'))) placer(); }
  let installee = null; const appli = () => { const o = D.body.classList.contains('app-ok'); if (o !== installee) { installee = o; placer(); } }; /* app installed: the line of the install button goes away, the garland moves to the radio, on every page */
  const partir = () => { new MutationObserver(suivre).observe(D.body, { childList: true, subtree: true }); new MutationObserver(appli).observe(D.body, { attributes: true, attributeFilter: ['class'] }); suivre(); placer(); addEventListener('resize', () => { if (cachee && H.clientWidth) { cachee = false; suivre(); } placer(); }); addEventListener('load', placer); D.fonts?.ready.then(placer); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
  window.MB_THEME_API = { aller, voler, placer, panneau: () => vue === P, taire: () => { chanter(false); attend = false; const v = video(); if (v && !v.muted) { v.muted = true; mots(); } }, vue: () => vue, tour: () => tour };
})();
