/* « Voir la vidéo » (video of the week, YouTube) and « Chanson MamaBoon » on the home page (Jeff, 26 Dec 2026): the song in the
   ordering panel, right of the logo (Jeff's box), the video of the week, « Notre histoire en chanson », in its own place at the top, above the carousel (js/theme.js), with or without a theme. A link straight to a dish or an
   order has no video on top: it is then under the baubles on the right. Without room at the sides (phones): beside the logo.
   Loaded by /api/ui.js (server/chanson.mjs); edited in Admin › Site web › Site.
   Both start by themselves: the video small and silent (a click opens it large, with its sound), the song when the ordering panel shows.
   A browser may refuse sound before the visitor's first touch: the song then starts at that touch. One sound at a time: the song, the radio,
   the Christmas music or the sound of a carousel video. The song makes way for a carousel video with its
   sound, and goes on when the ordering panel is back. */
(() => {
  const M = window.MB_SONS; if (!M) return;
  const D = document, H = D.documentElement, dit = (fr, en) => /^en/.test(H.lang) ? en : fr, YT = 'https://www.youtube-nocookie.com';
  const lu = (z, k) => { try { return z.getItem(k); } catch { return null; } }, garder = (z, k, v) => { try { v === null ? z.removeItem(k) : z.setItem(k, v); } catch { /* private window */ } };
  const COUPEE = 'mb-chanson', OU = 'mb-chanson-t', FORME = [52, 56, 53, 43, 38, 65, 74, 68, 85, 80, 95, 84, 86, 95, 78, 71, 79, 71, 67, 81, 88, 93, 86, 85, 63, 73, 70, 66, 76, 74, 88, 89, 76, 77, 80, 79, 83, 85, 85, 100, 88, 84, 82, 64]; /* loudness of the song */
  /* the song's turn: the ordering panel is the slide shown (always, without a carousel) */
  const panneau = () => !window.MB_THEME?.diapos?.length || !!window.MB_THEME_API?.panneau(), radio = () => D.querySelector('#radio-audio'), radioJoue = () => { const r = radio(); return !!r && !r.paused; };
  const el = (t, c, h = '') => { const e = D.createElement(t); e.className = c; e.innerHTML = h; return e; }, TRI = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 4.500v15l13-7.500z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 4.500h4.500v15H6zM13.500 4.500H18v15h-4.500z"/></svg>';
  const cartes = el('div', 'ms', (M.video ? `<button type="button" class="ms-video"><img alt="" width="480" height="270"><span class="ms-film"></span><span class="ms-rond">${TRI}</span><span class="ms-mot"></span><span class="ms-voix"></span></button>` : '') + (M.chanson ? `<div class="ms-chanson" role="group"><b class="ms-titre"></b><button type="button" class="ms-rond ms-jouer">${TRI}</button><span class="ms-onde">${FORME.map(h => `<i style="height:${h}%"></i>`).join('')}<input type="range" min="0" max="1000" value="0"></span><small class="ms-temps">0:00</small></div>` : ''));
  const bords = el('div', 'ms-bords'), V = cartes.querySelector('.ms-video'), C = cartes.querySelector('.ms-chanson'); let vuV = true;
  const direct = !!location.hash || [...new URLSearchParams(location.search).keys()].some(k => !/^(ui|theme|lang|utm_.*|fbclid|gclid|nouveau|source)$/.test(k)), rangee = V && !direct ? el('section', 'ms-haut') : null;
  for (const x of [cartes, bords]) x.setAttribute('data-brut', ''); const $ = q => cartes.querySelector(q) || bords.querySelector(q) || (V?.matches(q) ? V : V?.querySelector(q));

  /* ── song ── */
  let son = null, veut = M.auto && lu(localStorage, COUPEE) !== '0', finie = false, attend = false, clef = false, retour = false, ecrit = 0;
  const joue = () => !!son && !son.paused && !clef, mn = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function dessin() {
    if (!M.chanson) return; const b = $('.ms-jouer'), j = joue(), d = son.duration || 0, t = son.currentTime || 0, r = $('input');
    if (b.dataset.j !== String(j)) { b.dataset.j = String(j); b.innerHTML = j ? PAUSE : TRI; } b.setAttribute('aria-label', j ? dit('Mettre la chanson en pause', 'Pause the song') : dit('Écouter la chanson', 'Play the song'));
    r.value = d ? Math.round(t / d * 1000) : 0; r.setAttribute('aria-valuetext', mn(t)); const n = d ? t / d * FORME.length : 0; $('.ms-onde').querySelectorAll('i').forEach((x, i) => x.classList.toggle('lu', i < n));
    $('.ms-temps').textContent = d ? `${mn(t)} / ${mn(d)}` : mn(t); }
  function taire(fin) { attend = false; couper(); if (fin) veut = false; if (joue()) son.pause(); }
  function jouer() {
    if (!son) return; couper(); finie = false; clef = false; son.muted = false; const p = son.play(); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click();
    p?.then(() => { attend = false; }, e => { if (e.name === 'NotAllowedError') attend = true; dessin(); }); }
  function seule() { if (veut && !voix && !finie && son?.paused && panneau() && !radioJoue() && !D.hidden && !D.querySelector('dialog[open]')) jouer(); }
  if (M.chanson) {
    son = new Audio(); son.preload = 'metadata'; son.volume = .6; son.src = M.chanson; const t0 = Number(lu(sessionStorage, OU)); if (t0 > 0) son.addEventListener('loadedmetadata', () => { if (t0 < son.duration - 5 && son.currentTime < 1) son.currentTime = t0; }, { once: true });
    for (const e of ['play', 'pause', 'loadedmetadata']) son.addEventListener(e, dessin);
    son.addEventListener('timeupdate', () => { if (clef) return; dessin(); if (Math.abs(son.currentTime - ecrit) > 2) { ecrit = son.currentTime; garder(sessionStorage, OU, ecrit.toFixed(1)); } });
    son.addEventListener('ended', () => { finie = true; son.currentTime = 0; garder(sessionStorage, OU, null); dessin(); });
    son.addEventListener('error', () => { $('.ms-chanson').hidden = true; });
    $('.ms-jouer').onclick = () => { if (joue()) { taire(true); garder(localStorage, COUPEE, '0'); } else { veut = true; garder(localStorage, COUPEE, '1'); jouer(); } };
    $('input').oninput = e => { if (son.duration) { son.currentTime = e.target.value / 1000 * son.duration; dessin(); } };
    /* first touch: the refused song starts; on another slide, phones only need the player to be unlocked by a touch */
    for (const e of ['click', 'keydown', 'touchend']) D.addEventListener(e, x => {
      if (navigator.userActivation?.hasBeenActive === false || x.target.closest?.('.ms,.ms-video,.ms-bords,a,.radio,.th-son,.th-note')) return; if (panneau()) { if (attend) seule(); return; }
      if (clef !== false || !veut || finie || !son.paused || !matchMedia('(pointer:coarse)').matches || son.dataset.ouvert) return; son.dataset.ouvert = '1'; clef = true; son.muted = true;
      son.play().then(() => { if (!clef) return; son.pause(); }, () => {}).then(() => { if (!clef) return; clef = false; son.muted = false; dessin(); if (panneau()) seule(); }); }, true);
    D.addEventListener('play', e => { if (e.target === radio()) taire(true); }, true);
    D.addEventListener('visibilitychange', () => { if (D.hidden) { retour = joue(); if (retour) son.pause(); } else if (retour) { retour = false; if (!radioJoue()) jouer(); } }); }

  /* ── video: it plays by itself, silently (the picture stays until YouTube really plays). On top, a click gives it its sound in its frame, another one
     takes it away (Jeff, 26 Dec 2026); in the small card, or if the browser stops it, it opens large with its sound ── */
  const adresse = (id, o) => `${YT}/embed/${id}?${new URLSearchParams({ playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin, ...o })}`, cadre = (src, titre) => { const f = D.createElement('iframe'); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = titre; f.src = src; return f; };
  const sobre = matchMedia('(prefers-reduced-motion:reduce)').matches || !!navigator.connection?.saveData; let film = null, pret = false, voix = false, reprise = false, etat = -1;
  const dire = o => film?.contentWindow?.postMessage(JSON.stringify(o), YT), ordre = f => dire({ event: 'command', func: f, args: [] });
  function apercu() {
    if (!M.video || sobre || !pret || !V.isConnected) return; if ((!vuV && !voix) || D.querySelector('dialog.ms-grand')) return ordre('pauseVideo');
    if (film?.isConnected) return ordre('playVideo');
    film = cadre(adresse(M.video, { autoplay: 1, mute: 1, controls: 0, loop: 1, playlist: M.video, disablekb: 1, fs: 0, iv_load_policy: 3 }), dit('Aperçu de la vidéo', 'Video preview')); film.tabIndex = -1; film.setAttribute('aria-hidden', 'true');
    film.onload = () => { V.classList.remove('ms-vit'); dire({ event: 'listening', id: 1, channel: 'widget' }); }; $('.ms-film').replaceChildren(film); }
  function couper() { if (!voix) return; voix = false; ordre('mute'); mots(); apercu(); }
  function parler() {
    if (voix) { couper(); if (reprise) jouer(); return; }
    reprise = joue(); taire(false); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click(); voix = true; ordre('unMute'); dire({ event: 'command', func: 'setVolume', args: [80] }); ordre('playVideo'); mots();
    setTimeout(() => { if (voix && etat === 2) { const r = reprise; couper(); grand(r); } }, 1500); } /* sound refused in the frame (some phones) */
  D.addEventListener('play', e => { if (e.target === radio()) couper(); }, true); D.addEventListener('visibilitychange', () => { if (!voix) return; if (D.hidden) ordre('pauseVideo'); else apercu(); });
  addEventListener('message', e => { if (e.origin !== YT || !film || e.source !== film.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch { return; } const s = m.event === 'onStateChange' ? m.info : m.info?.playerState; if (Number.isInteger(s)) etat = s; if (s === 1) V.classList.add('ms-vit'); else if (s === -1 && V.classList.contains('ms-vit')) { V.classList.remove('ms-vit'); setTimeout(relancer, 3000); } });
  /* YouTube stopped it on the way: the picture is back, and the video starts again (six times at most) */
  let relances = 0; function relancer() { if (etat !== -1 || !film || ++relances > 6) return; const r = voix && reprise; couper(); film.remove(); film = null; apercu(); if (r) jouer(); }
  let grand = null; if (M.video) { $('img').src = M.vignette; if (window.IntersectionObserver) new IntersectionObserver(l => { vuV = l[l.length - 1].isIntersecting; apercu(); }, { threshold: .2 }).observe(V);
    grand = avant => {
      const reprend = avant === true || joue(); taire(false); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click();
      const d = el('dialog', 'ms-grand', `<div><button type="button" class="ms-fermer">✕</button><p><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${M.video}"></a></p></div>`), nom = M.titre || dit('La vidéo de la semaine', 'Video of the week');
      d.setAttribute('aria-label', nom); d.querySelector('button').setAttribute('aria-label', dit('Fermer la vidéo', 'Close the video')); d.querySelector('a').textContent = dit('Voir sur YouTube', 'Watch on YouTube'); d.querySelector('p').before(cadre(adresse(M.video, { autoplay: 1 }), nom));
      d.onclick = e => { if (e.target === d || e.target.closest('.ms-fermer')) d.close(); }; d.onclose = () => { d.remove(); apercu(); if (reprend) jouer(); }; D.body.append(d); d.showModal(); apercu(); };
    V.onclick = () => rangee && film && V.matches('.ms-vit') ? parler() : grand(); }

  /* ── place: right of the logo; put back when the page is drawn again ── */
  function mots() { if (M.video) { $('.ms-mot').textContent = rangee ? dit('Notre histoire en chanson', 'Our story in song') : dit('Voir la vidéo', 'Watch the video'); $('.ms-voix').innerHTML = `<span aria-hidden=true>${voix ? '🔇' : '🔊'}</span> ${voix ? dit('Couper le son', 'Sound off') : dit('Activer le son', 'Sound on')}`; if (rangee) V.setAttribute('aria-pressed', String(voix)); if (M.titre) V.title = M.titre; } if (M.chanson) { $('.ms-titre').innerHTML = `<span aria-hidden="true">🎵</span> ${dit('Chanson MamaBoon', 'MamaBoon song')}`; $('.ms-chanson').setAttribute('aria-label', dit('Chanson MamaBoon', 'MamaBoon song')); $('input').setAttribute('aria-label', dit('Position dans la chanson', 'Position in the song')); dessin(); } }
  function poser() { const logo = D.querySelector('.v3-promesse>.v3-logo,.iv-a>.iv-logo'); if (!logo) return; const l = el('div', 'ms-ligne'); logo.before(l); l.append(logo, cartes); mots(); placer(); seule(); apercu(); }
  /* at the sides: where Jeff drew them under the top of the slide, sooner on a low screen, never on the baubles */
  const page = e => { let x = 0, y = 0; for (let k = e; k; k = k.offsetParent) { x += k.offsetLeft; y += k.offsetTop; } return [x, y]; }; /* where it is, without the carousel's movement */
  /* on top (Jeff, 26 Dec 2026): above the carousel, with the margins of the panel; put back when the page is drawn again */
  function dessus(une) {
    const z = une.parentNode, c = getComputedStyle(une.matches('.th-hors') && z.querySelector('.th-diapo:not(.th-hors)') || une); rangee.style.marginLeft = c.marginLeft; rangee.style.marginRight = c.marginRight; if (rangee.parentNode === z) return;
    rangee.style.marginTop = c.marginTop; (z.querySelector('.th-diapo') || une).before(rangee); if (V.parentNode !== rangee) { V.removeAttribute('style'); rangee.append(V); mots(); } window.MB_THEME_API?.placer(); }
  function placer() {
    const une = cartes.closest('.v2-une,#intro-v3'); if (!une) return; if (rangee) dessus(une); const e = rangee || une, [x, y] = page(e), W = H.clientWidth, marge = Math.min(x, W - x - e.offsetWidth), bord = !!V && !rangee && marge >= 165;
    const mettre = (c, z, avant) => { if (!c || c.parentNode === z) return false; if (z !== bords) c.removeAttribute('style'); avant ? z.prepend(c) : z.append(c); return true; };
    if (!bord) bords.remove(); else if (!bords.isConnected) D.body.append(bords); if (mettre(V, rangee || (bord ? bords : cartes), true)) mots();
    if (!bord) return;
    const pose = (c, g, l, h, dy, centre) => { if (!c) return; const b = D.querySelector(`.th-cotes img:${g ? 'first' : 'last'}-child`)?.getBoundingClientRect(), sous = b?.height > 60 ? b.bottom + scrollY + 14 : y, [a, z] = g ? [0, x] : [x + e.offsetWidth, W];
      Object.assign(c.style, { left: Math.round(Math.max(a + 14, Math.min(centre - l / 2, z - 14 - l))) + 'px', top: Math.round(Math.max(sous, Math.min(y + dy, innerHeight - h - 14))) + 'px', width: l + 'px', height: h + 'px' }); };
    const lv = Math.min(240, marge - 28), hv = Math.round(lv * 2 / 3); pose(V, false, lv, hv, 420, (x + e.offsetWidth + W) / 2);
    bords.style.setProperty('--e', Math.max(lv / 480, hv / 270) * 1.02); }
  D.addEventListener('mb-vue', () => { placer(); seule(); apercu(); }); for (const e of ['mb-place', 'resize', 'load']) addEventListener(e, placer);
  new MutationObserver(mots).observe(H, { attributes: true, attributeFilter: ['lang'] });
  const partir = () => { new MutationObserver(poser).observe(D.body, { childList: true, subtree: true }); poser(); }, charge = () => setTimeout(() => { pret = true; apercu(); }, 800);
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir); D.readyState === 'complete' ? charge() : addEventListener('load', charge);
  window.MB_CHANSON = { joue: () => joue() || voix, voix: () => voix, taire };
})();
