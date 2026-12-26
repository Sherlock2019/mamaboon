/* « Voir la vidéo » (video of the week, YouTube) and « Chanson MamaBoon », beside the logo of the home page's ordering panel (Jeff, 26 Dec 2026).
   Loaded by /api/ui.js (server/chanson.mjs); edited in Admin › Site web › Site.
   Both start by themselves when the panel shows: the video small and silent (a click opens it large, with its sound), the song with its sound.
   A browser may refuse sound before the visitor's first touch: the song then starts at that touch. One sound at a time: the song, the radio,
   the Christmas music or the sound of a carousel video. Once started, the song goes on while the carousel turns. */
(() => {
  const M = window.MB_SONS; if (!M) return;
  const D = document, H = D.documentElement, dit = (fr, en) => /^en/.test(H.lang) ? en : fr, YT = 'https://www.youtube-nocookie.com';
  const lu = (z, k) => { try { return z.getItem(k); } catch { return null; } }, garder = (z, k, v) => { try { v === null ? z.removeItem(k) : z.setItem(k, v); } catch { /* private window */ } };
  const COUPEE = 'mb-chanson', OU = 'mb-chanson-t', FORME = [52, 56, 53, 43, 38, 65, 74, 68, 85, 80, 95, 84, 86, 95, 78, 71, 79, 71, 67, 81, 88, 93, 86, 85, 63, 73, 70, 66, 76, 74, 88, 89, 76, 77, 80, 79, 83, 85, 85, 100, 88, 84, 82, 64]; /* loudness of the song */
  /* the ordering panel is the slide shown (always, without a carousel) */
  const panneau = () => !window.MB_THEME?.diapos?.length || !!window.MB_THEME_API?.panneau(), radio = () => D.querySelector('#radio-audio'), radioJoue = () => { const r = radio(); return !!r && !r.paused; };
  const el = (t, c, h = '') => { const e = D.createElement(t); e.className = c; e.innerHTML = h; return e; }, TRI = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 4.500v15l13-7.500z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 4.500h4.500v15H6zM13.500 4.500H18v15h-4.500z"/></svg>';
  const cartes = el('div', 'ms', (M.video ? `<button type="button" class="ms-video"><img alt="" width="480" height="270"><span class="ms-film"></span><span class="ms-rond">${TRI}</span><span class="ms-mot"></span></button>` : '') + (M.chanson ? `<div class="ms-chanson" role="group"><b class="ms-titre"></b><button type="button" class="ms-rond ms-jouer">${TRI}</button><span class="ms-onde">${FORME.map(h => `<i style="height:${h}%"></i>`).join('')}<input type="range" min="0" max="1000" value="0"></span><small class="ms-temps">0:00</small></div>` : ''));
  cartes.setAttribute('data-brut', ''); const $ = q => cartes.querySelector(q);

  /* ── song ── */
  let son = null, veut = M.auto && lu(localStorage, COUPEE) !== '0', finie = false, attend = false, clef = false, retour = false, ecrit = 0;
  const joue = () => !!son && !son.paused && !clef, mn = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function dessin() {
    if (!M.chanson) return; const b = $('.ms-jouer'), j = joue(), d = son.duration || 0, t = son.currentTime || 0, r = $('input');
    if (b.dataset.j !== String(j)) { b.dataset.j = String(j); b.innerHTML = j ? PAUSE : TRI; } b.setAttribute('aria-label', j ? dit('Mettre la chanson en pause', 'Pause the song') : dit('Écouter la chanson', 'Play the song'));
    r.value = d ? Math.round(t / d * 1000) : 0; r.setAttribute('aria-valuetext', mn(t)); const n = d ? t / d * FORME.length : 0; $('.ms-onde').querySelectorAll('i').forEach((x, i) => x.classList.toggle('lu', i < n));
    $('.ms-temps').textContent = d ? `${mn(t)} / ${mn(d)}` : mn(t); }
  function taire(fin) { attend = false; if (fin) veut = false; if (joue()) son.pause(); }
  function jouer() {
    if (!son) return; finie = false; clef = false; son.muted = false; const p = son.play(); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click();
    p?.then(() => { attend = false; }, e => { if (e.name === 'NotAllowedError') attend = true; dessin(); }); }
  function seule() { if (veut && !finie && son?.paused && panneau() && !radioJoue() && !D.hidden && !D.querySelector('dialog[open]')) jouer(); }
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
      if (navigator.userActivation?.hasBeenActive === false || x.target.closest?.('.ms,a,.radio,.th-son,.th-note')) return; if (panneau()) { if (attend) seule(); return; }
      if (clef !== false || !veut || finie || !son.paused || !matchMedia('(pointer:coarse)').matches || son.dataset.ouvert) return; son.dataset.ouvert = '1'; clef = true; son.muted = true;
      son.play().then(() => { if (!clef) return; son.pause(); }, () => {}).then(() => { if (!clef) return; clef = false; son.muted = false; dessin(); if (panneau()) seule(); }); }, true);
    D.addEventListener('play', e => { if (e.target === radio()) taire(true); }, true);
    D.addEventListener('visibilitychange', () => { if (D.hidden) { retour = joue(); if (retour) son.pause(); } else if (retour) { retour = false; if (!radioJoue()) jouer(); } }); }

  /* ── video: silent and small in its card (the picture stays until YouTube really plays), large with its sound on a click ── */
  const adresse = (id, o) => `${YT}/embed/${id}?${new URLSearchParams({ playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin, ...o })}`, cadre = (src, titre) => { const f = D.createElement('iframe'); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = titre; f.src = src; return f; };
  const sobre = matchMedia('(prefers-reduced-motion:reduce)').matches || !!navigator.connection?.saveData; let film = null, pret = false;
  const dire = o => film?.contentWindow?.postMessage(JSON.stringify(o), YT), ordre = f => dire({ event: 'command', func: f, args: [] });
  function apercu() {
    if (!M.video || sobre || !pret || !cartes.isConnected) return; if (!panneau() || D.querySelector('dialog.ms-grand')) return ordre('pauseVideo');
    if (film?.isConnected) return ordre('playVideo');
    film = cadre(adresse(M.video, { autoplay: 1, mute: 1, controls: 0, loop: 1, playlist: M.video, disablekb: 1, fs: 0, iv_load_policy: 3 }), dit('Aperçu de la vidéo', 'Video preview')); film.tabIndex = -1; film.setAttribute('aria-hidden', 'true');
    film.onload = () => { cartes.classList.remove('ms-vit'); dire({ event: 'listening', id: 1, channel: 'widget' }); }; $('.ms-film').replaceChildren(film); }
  addEventListener('message', e => { if (e.origin !== YT || !film || e.source !== film.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch { return; } const s = m.event === 'onStateChange' ? m.info : m.info?.playerState; if (s === 1) cartes.classList.add('ms-vit'); });
  if (M.video) { $('img').src = M.vignette;
    $('.ms-video').onclick = () => {
      const reprend = joue(); taire(false); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click();
      const d = el('dialog', 'ms-grand', `<div><button type="button" class="ms-fermer">✕</button><p><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${M.video}"></a></p></div>`), nom = M.titre || dit('La vidéo de la semaine', 'Video of the week');
      d.setAttribute('aria-label', nom); d.querySelector('button').setAttribute('aria-label', dit('Fermer la vidéo', 'Close the video')); d.querySelector('a').textContent = dit('Voir sur YouTube', 'Watch on YouTube'); d.querySelector('p').before(cadre(adresse(M.video, { autoplay: 1 }), nom));
      d.onclick = e => { if (e.target === d || e.target.closest('.ms-fermer')) d.close(); }; d.onclose = () => { d.remove(); apercu(); if (reprend) jouer(); }; D.body.append(d); d.showModal(); apercu(); }; }

  /* ── place: right of the logo; put back when the page is drawn again ── */
  function mots() { if (M.video) { $('.ms-mot').textContent = dit('Voir la vidéo', 'Watch the video'); if (M.titre) $('.ms-video').title = M.titre; } if (M.chanson) { $('.ms-titre').innerHTML = `<span aria-hidden="true">🎵</span> ${dit('Chanson MamaBoon', 'MamaBoon song')}`; $('.ms-chanson').setAttribute('aria-label', dit('Chanson MamaBoon', 'MamaBoon song')); $('input').setAttribute('aria-label', dit('Position dans la chanson', 'Position in the song')); dessin(); } }
  function poser() { const logo = D.querySelector('.v3-promesse>.v3-logo,.iv-a>.iv-logo'); if (!logo) return; const l = el('div', 'ms-ligne'); logo.before(l); l.append(logo, cartes); mots(); seule(); apercu(); }
  D.addEventListener('mb-vue', () => { seule(); apercu(); });
  new MutationObserver(mots).observe(H, { attributes: true, attributeFilter: ['lang'] });
  const partir = () => { new MutationObserver(poser).observe(D.body, { childList: true, subtree: true }); poser(); }, charge = () => setTimeout(() => { pret = true; apercu(); }, 800);
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir); D.readyState === 'complete' ? charge() : addEventListener('load', charge);
  window.MB_CHANSON = { joue, taire };
})();
