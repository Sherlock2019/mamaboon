/* Video of the week (YouTube) and « Chanson MamaBoon » on the home page (Jeff, 26 Dec 2026): the song in the
   ordering panel, right of the logo (Jeff's box), the video of the week, « Notre histoire en chanson », in its own place at the top, above the carousel (js/theme.js), with or without a theme; with several videos it is a carousel too. ONE place only,
   whatever the link: the small « Voir la vidéo » picture in the corner came back twice and its code was removed (owner, 27 Dec 2026: « fix it for good »).
   Pictures, and MP4 marked « grand » (owner, 1 Jan 2027: greeting video, the two New Year scrolls, then the song video, and round again): a layer over the whole top section, from the menu to the panel, garlands included (the owner's red box); then it fades and the usual banner is there, nothing has moved; a click goes to the menu. A picture is silent; the videos sound by themselves. What does not fill the section (a 16:9 video) stands on its own blurred picture.
   Do not add another place: server/test-accueil-video.mjs stops the deploy. The kiosk and the counter never load this file (server/chanson.mjs).
   Loaded by /api/ui.js (server/chanson.mjs); edited in Admin › Site web › Site.
   Phones (owner, 27 Dec 2026): the Christmas clip alone at the top, then this video takes its place (css/chanson.css, last lines).
   Both start by themselves. Sound (Jeff, 26 Dec 2026: on by itself for both videos): they take turns, the Christmas clip while it shows, the video
   on top the rest of the time, as soon as the browser allows sound; the song plays when it is asked for, or when the video cannot sound.
   Under the video: pause, back to the start, full screen, sound. A click on the picture, or the full screen button, opens it full screen with all the
   controls of YouTube and its link, from the same place.
   A browser may refuse sound before the visitor's first touch: it then starts at that touch. One sound at a time: the song, the radio,
   the Christmas music or the sound of a carousel video. The song makes way for a carousel video with its
   sound, and goes on when the ordering panel is back. */
(() => {
  const M = window.MB_SONS; if (!M) return;
  const LISTE = (M.videos || []).filter(v => !v.quand || window.MB_THEME?.id === v.quand), N = LISTE.length, FILMS = LISTE.some(v => !v.image), X = () => LISTE[ici]; let ici = 0; /* top carousel: the video shown */
  const D = document, H = D.documentElement, dit = (fr, en) => /^en/.test(H.lang) ? en : fr, YT = 'https://www.youtube-nocookie.com';
  const lu = (z, k) => { try { return z.getItem(k); } catch { return null; } }, garder = (z, k, v) => { try { v === null ? z.removeItem(k) : z.setItem(k, v); } catch { /* private window */ } };
  const COUPEE = 'mb-chanson', OU = 'mb-chanson-t', FORME = [52, 56, 53, 43, 38, 65, 74, 68, 85, 80, 95, 84, 86, 95, 78, 71, 79, 71, 67, 81, 88, 93, 86, 85, 63, 73, 70, 66, 76, 74, 88, 89, 76, 77, 80, 79, 83, 85, 85, 100, 88, 84, 82, 64]; /* loudness of the song */
  /* the song's turn: the ordering panel is the slide shown (always, without a carousel) */
  const panneau = () => !window.MB_THEME?.diapos?.length || !!window.MB_THEME_API?.panneau(), radio = () => D.querySelector('#radio-audio'), radioJoue = () => { const r = radio(); return !!r && !r.paused; };
  const el = (t, c, h = '') => { const e = D.createElement(t); e.className = c; e.innerHTML = h; return e; }, TRI = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 4.500v15l13-7.500z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 4.500h4.500v15H6zM13.500 4.500H18v15h-4.500z"/></svg>';
  const cartes = el('div', 'ms', (N ? `<button type="button" class="ms-video"><img alt="" width="480" height="270"><span class="ms-film"></span><span class="ms-rond">${TRI}</span></button>` : '') + (M.chanson ? `<div class="ms-chanson" role="group"><b class="ms-titre"></b><button type="button" class="ms-rond ms-jouer">${TRI}</button><span class="ms-onde">${FORME.map(h => `<i style="height:${h}%"></i>`).join('')}<input type="range" min="0" max="1000" value="0"></span><small class="ms-temps">0:00</small></div>` : ''));
  const V = cartes.querySelector('.ms-video'), C = cartes.querySelector('.ms-chanson'); let vuV = true;
  const rangee = V ? el('section', window.MB_UI4 ? 'ms-haut' : 'ms-haut ms-grand', `<div class="ms-place"><div class="ms-cadre">${N > 1 ? `<button type="button" class="ms-f ms-av">‹</button><button type="button" class="ms-f ms-ap">›</button><span class="ms-pts" aria-hidden="true">${LISTE.map(() => '<i></i>').join('')}</span>` : ''}<div class="ms-barre"><button type="button" class="ms-c ms-pause"></button><button type="button" class="ms-c ms-debut"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M5 5h2.500v14H5zM19 5v14L8.500 12z"/></svg></button><button type="button" class="ms-c ms-plein"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.500" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button><h2 class="ms-nom"></h2><button type="button" class="ms-son"></button></div></div></div>`) : null, boite = rangee?.querySelector('.ms-cadre');
  const I = rangee && LISTE.some(v => v.image || v.grand) ? el('div', 'ms-image', `<a class="ms-ia" href="#la-carte"><img class="ms-flou" alt="" aria-hidden="true"><img class="ms-net" alt=""><span class="ms-ifilm"></span></a><span class="ms-ib"><button type="button" class="ms-son ms-ison"></button><a class="ms-icmd" href="#la-carte">${dit('Commander maintenant', 'Order now')}</a></span>${N > 1 ? '<button type="button" class="ms-f ms-iav">‹</button><button type="button" class="ms-f ms-iap">›</button>' : ''}`) : null, PI = I?.querySelector('.ms-net');
  /* phones: the place of the video only, the middle of the picture, so that its words can be read */
  function placerI() {
    if (!I) return; const im = !!(X()?.image || X()?.grand), c = im && boite.getClientRects().length ? boite.getBoundingClientRect() : null; I.classList.toggle('ms-vu', !!c); if (im) I.classList.toggle('ms-ig', !!X().grand); H.classList.toggle('ms-plein-haut', !!c); boite.inert = !!c; if (!c) return; if (I.parentNode !== D.body) D.body.append(I);
    const W = H.clientWidth, r = rangee.getBoundingClientRect(), s = getComputedStyle(rangee), tel = W < 700, z = r.top - parseFloat(s.marginTop), y = rangee.parentNode.getBoundingClientRect().top, h0 = tel ? c.top : z - y > 0 && z - y < 40 ? y : z, /* right under the menu: the content's own margin is covered too */ b = tel ? c.bottom : r.bottom + parseFloat(s.marginBottom) - 2, h = tel ? Math.min(b - h0, W / 1.65) : b - h0, l = Math.min(W, h * 2.56);
    const k = `left:${Math.round(tel ? 0 : Math.max(0, Math.min(W - l, c.left + c.width / 2 - l / 2)))}px;top:${Math.round(h0 + scrollY + (b - h0 - h) / 2)}px;width:${Math.round(l)}px;height:${Math.round(h)}px`; if (k !== I.dataset.k) { I.dataset.k = k; I.style.cssText = k; } }
  /* owner, 27 Dec 2026 (phone screenshot: « on mobile live order is missing »): the song video now opens the page, so on phones it gets its own « Commander maintenant » under it, like the Christmas slide had */
  if (rangee) rangee.insertAdjacentHTML('beforeend', `<a class="ms-cmd" href="#la-carte">${dit('Commander maintenant', 'Order now')}</a>`);
  if (V) boite.prepend(V); cartes.setAttribute('data-brut', ''); const $ = q => cartes.querySelector(q) || (V?.matches(q) ? V : V?.querySelector(q));

  /* ── song ── */
  const sobre = matchMedia('(prefers-reduced-motion:reduce)').matches || !!navigator.connection?.saveData;
  let veutV = false, son = null, veut = M.auto && lu(localStorage, COUPEE) !== '0', finie = false, attend = false, clef = false, retour = false, ecrit = 0;
  const joue = () => !!son && !son.paused && !clef, mn = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function dessin() {
    if (!M.chanson) return; const b = $('.ms-jouer'), j = joue(), d = son.duration || 0, t = son.currentTime || 0, r = $('input');
    if (b.dataset.j !== String(j)) { b.dataset.j = String(j); b.innerHTML = j ? PAUSE : TRI; } b.setAttribute('aria-label', j ? dit('Mettre la chanson en pause', 'Pause the song') : dit('Écouter la chanson', 'Play the song'));
    r.value = d ? Math.round(t / d * 1000) : 0; r.setAttribute('aria-valuetext', mn(t)); const n = d ? t / d * FORME.length : 0; $('.ms-onde').querySelectorAll('i').forEach((x, i) => x.classList.toggle('lu', i < n));
    $('.ms-temps').textContent = d ? `${mn(t)} / ${mn(d)}` : mn(t); }
  function taire(fin) { attend = false; couper(); if (fin) { veut = veutV = false; mots(); } if (joue()) son.pause(); }
  function jouer(essai) {
    if (!son) return; couper(); finie = false; clef = false; son.muted = false; const p = son.play(); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click();
    p?.then(() => { attend = false; if (essai && veutV && filme()) parler(true); }, e => { if (e.name === 'NotAllowedError') attend = true; dessin(); }); }
  function seule() {
    if (voix || joue() || !panneau() || radioJoue() || D.hidden || D.querySelector('dialog[open]') || (veutV && X()?.image)) return;
    if (veutV && pauseV) return; if (veutV && permis()) { if (filme()) return parler(true); clearTimeout(secours); secours = setTimeout(() => { if (!voix && !filme() && !X()?.image && !pauseV && panneau() && !radioJoue() && !D.hidden && !D.querySelector('dialog[open]') && veut && !finie && son?.paused) jouer(); }, 6000); return; }
    if (veutV && (X().src || X().film)) return; /* the video asks for the sound itself: never the song first */ if (veut && !finie && son?.paused) jouer(veutV); }
  if (M.chanson) {
    son = new Audio(); son.preload = 'metadata'; son.volume = .6; son.src = M.chanson; const t0 = Number(lu(sessionStorage, OU)); if (t0 > 0) son.addEventListener('loadedmetadata', () => { if (t0 < son.duration - 5 && son.currentTime < 1) son.currentTime = t0; }, { once: true });
    for (const e of ['play', 'pause', 'loadedmetadata']) son.addEventListener(e, dessin);
    son.addEventListener('timeupdate', () => { if (clef) return; dessin(); if (Math.abs(son.currentTime - ecrit) > 2) { ecrit = son.currentTime; garder(sessionStorage, OU, ecrit.toFixed(1)); } });
    son.addEventListener('ended', () => { finie = true; son.currentTime = 0; garder(sessionStorage, OU, null); dessin(); });
    son.addEventListener('error', () => { $('.ms-chanson').hidden = true; });
    $('.ms-jouer').onclick = () => { if (joue()) { taire(true); garder(localStorage, COUPEE, '0'); } else { veut = true; veutV = false; garder(localStorage, COUPEE, '1'); jouer(); } };
    $('input').oninput = e => { if (son.duration) { son.currentTime = e.target.value / 1000 * son.duration; dessin(); } };
    /* first touch: the refused song starts; on another slide, phones only need the player to be unlocked by a touch */
    for (const e of ['click', 'keydown', 'touchend']) D.addEventListener(e, x => {
      if (navigator.userActivation?.hasBeenActive === false || x.target.closest?.('.ms,.ms-haut button,.ms-image button,.ms-video,.pj,a,.radio,.th-son,.th-note')) return; if (panneau()) return;
      if (clef !== false || !veut || finie || !son.paused || !matchMedia('(pointer:coarse)').matches || son.dataset.ouvert) return; son.dataset.ouvert = '1'; clef = true; son.muted = true;
      son.play().then(() => { if (!clef) return; son.pause(); }, () => {}).then(() => { if (!clef) return; clef = false; son.muted = false; dessin(); if (panneau()) seule(); }); }, true);
    D.addEventListener('play', e => { if (e.target === radio()) taire(true); }, true);
    D.addEventListener('visibilitychange', () => { if (D.hidden) { retour = joue(); if (retour) son.pause(); } else if (retour) { retour = false; if (!radioJoue()) jouer(); } }); }

  /* ── video: it plays by itself, silently (the picture stays until YouTube really plays). A click opens it full
     screen with its sound (owner, 26 Dec 2026), in a large window where the browser has no full screen (iPhone) ── */
  /* sound always on at each page load (owner, 26 Dec 2026): asked for at once, and at the first touch when the browser refuses; a cut lasts for this page only */
  let libre = false; const permis = () => libre || navigator.userActivation?.hasBeenActive !== false, filme = () => !!film && V.classList.contains('ms-vit'); let secours = 0, main = false, pauseV = false;
  veutV = !!rangee && FILMS && M.auto && !sobre;
  for (const e of ['pointerdown', 'mousedown', 'click', 'keydown', 'touchend']) D.addEventListener(e, x => { if (!permis() || x.target.closest?.('.ms,.ms-haut button,.ms-image button,.ms-video,.pj,a,.radio,.th-son,.th-note')) return; if (rangee && boite.querySelector('.ms-son').getAttribute('aria-pressed') !== String(allume())) mots(); if (veutV || attend) seule(); }, true); /* first touch: the sound comes */
  const adresse = (id, o) => `${YT}/embed/${id}?${new URLSearchParams({ playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin, ...o })}`, cadre = (src, titre) => { const f = D.createElement('iframe'); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = titre; f.src = src; return f; };
  let film = null, pret = false, voix = false, etat = -1, tps = 0; /* tps = where the YouTube preview is, in seconds */
  const dire = o => film?.contentWindow?.postMessage(JSON.stringify(o), YT), ordre = f => film?.tagName === 'VIDEO' ? { pauseVideo: () => film.pause(), playVideo: () => film.play().catch(() => {}), mute: () => { film.muted = true; }, unMute: () => { film.muted = false; } }[f]() : dire({ event: 'command', func: f, args: [] });
  function apercu() {
    if (!N || sobre || !pret || !V.isConnected || X().image) return; if (pauseV || !panneau() || (!vuV && !voix) || D.querySelector('dialog.ms-grand')) return ordre('pauseVideo');
    if (film?.isConnected) return ordre('playVideo');
    const x = X(); if (x.src || x.film) { /* MP4 of the site: uploaded, or our copy of a YouTube clip */
      const f = film = D.createElement('video'); Object.assign(f, { muted: true, playsInline: true, loop: N === 1, poster: x.affiche || '', preload: 'auto', volume: .8, tabIndex: -1, src: innerWidth < 700 && x.leger || x.film || x.src }); f.onplaying = () => { if (f === film) { etat = 1; V.classList.add('ms-vit'); seule(); if (!f.dataset.vu) { f.dataset.vu = '1'; rouler(); } /* its seconds count from its first picture, not from the loading */ } }; f.onpause = () => { if (f === film && !f.ended) etat = 2; };
      f.onended = () => { if (f === film) montrer(ici + 1); }; f.onerror = () => { if (N > 1) setTimeout(() => { if (f === film) montrer(ici + 1); }, 3000); }; (x.grand ? I.querySelector('.ms-ifilm') : $('.ms-film')).replaceChildren(f); if (!veutV || permis() || !panneau() || radioJoue()) return ordre('playVideo');
      f.muted = false; return f.play().then(() => { libre = true; if (f === film && !voix) parler(true); }, () => { if (f !== film || voix) return; f.muted = true; ordre('playVideo'); }); }
    film = cadre(adresse(x.yt, { autoplay: 1, mute: 1, controls: 0, ...(N === 1 ? { loop: 1, playlist: x.yt } : {}), disablekb: 1, fs: 0, iv_load_policy: 3 }), dit('Aperçu de la vidéo', 'Video preview')); film.tabIndex = -1; film.setAttribute('aria-hidden', 'true');
    film.onload = () => { V.classList.remove('ms-vit'); dire({ event: 'listening', id: 1, channel: 'widget' }); }; $('.ms-film').replaceChildren(film); }
  /* the top carousel goes round (Jeff, 26 Dec 2026): the next video at the end of this one or after its time; never while somebody listens to it
     (sound asked for, full screen) or has paused it, under somebody's hand, or out of sight */
  /* no automatic subtitles from YouTube over the lyrics (owner, 26 Dec 2026); the visitor can still turn them on in full screen */
  const sansTitres = f => { for (const args of [['captions'], ['cc']]) f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'unloadModule', args }), YT); };
  let minute = 0, geste = 0;
  function montrer(n) {
    const sens = n < ici ? -40 : 40; couper(); main = pauseV = false; film?.remove(); film = null; etat = -1; tps = 0; ici = (n + N) % N; V.classList.remove('ms-vit'); image(); mots(); if (!sobre && !X().image) V.animate([{ transform: `translateX(${sens}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
    apercu(); seule(); rouler(); }
  function rouler(ms) { clearTimeout(minute); if (N < 2 || sobre || !rangee) return; minute = setTimeout(() => { if (main || pauseV || !panneau() || !vuV || D.hidden || !V.isConnected || Date.now() - geste < 4000 || D.querySelector('dialog[open]')) return rouler(3000); montrer(ici + 1); }, ms || X().duree * 1000); }
  const image = () => { const x = X(); const fixe = x.image || x.grand && (x.affiche || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='); if (fixe) { const neuve = PI.src && !PI.src.endsWith(fixe); PI.src = I.querySelector('.ms-flou').src = fixe; PI.alt = x.nom || dit('Image MamaBoon', 'MamaBoon picture'); if (neuve && !sobre) PI.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }); } placerI(); V.querySelector('img').src = X().affiche || LISTE.find(v => v.affiche)?.affiche || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; };
  if (rangee && N > 1) {
    for (const [c, n] of [['.ms-av', -1], ['.ms-ap', 1]]) { boite.querySelector(c).onclick = () => { if (!panneau()) window.MB_THEME_API.aller(0); montrer(ici + n); }; const b = I?.querySelector(c.replace('ms-a', 'ms-ia')); if (b) b.onclick = boite.querySelector(c).onclick; } for (const e of ['pointermove', 'pointerdown', 'touchstart']) boite.addEventListener(e, () => { geste = Date.now(); }, { passive: true });
    let x0 = null; for (const z of [boite, I]) z?.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); for (const z of [boite, I]) z?.addEventListener('touchend', e => { const dx = x0 === null ? 0 : x0 - e.changedTouches[0].clientX; x0 = null; if (Math.abs(dx) > 45) montrer(ici + Math.sign(dx)); }, { passive: true }); }
  function couper() { if (!voix) return; voix = false; ordre('mute'); mots(); apercu(); }
  function parler(a) { /* a: by itself; without sound in the frame (some phones) the song comes instead */
    const reprise = joue(), rate = () => { if (!voix || pauseV) return; veutV = main = false; couper(); if (a) seule(); else grand(reprise); }; taire(false); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click(); voix = true; ordre('unMute'); dire({ event: 'command', func: 'setVolume', args: [80] }); ordre('playVideo'); mots();
    const f = film; setTimeout(() => { if (f === film && etat === 2 && !D.hidden) rate(); }, 1500);
    setTimeout(() => { if (f === film && etat !== 1 && etat !== 3 && !D.hidden) rate(); }, 7000); } /* sound refused in the frame (some phones) */
  /* what the sound button says: on = this video sounds, or will when its turn comes */
  const allume = () => voix || (veutV && permis() && !joue() && !radioJoue());
  /* a clip of the lower carousel sounds: sound is allowed here, and this video has its turn after it. Both buttons then say « Couper le son » */
  for (const e of ['playing', 'volumechange']) D.addEventListener(e, x => { const v = x.target; if (!rangee || v.tagName !== 'VIDEO' || !v.closest('.th-diapo') || v.muted || v.paused) return; libre = true; mots(); }, true);
  /* this video waits for the end of the lower carousel (owner, 26 Dec 2026); a visitor who asks for it goes to the ordering panel, and it starts */
  const venir = () => window.MB_THEME_API?.aller(0);
  function bouton() {
    if (!film && panneau()) return grand(); if (boite.querySelector('.ms-son').getAttribute('aria-pressed') === 'true') { veut = veutV = main = false; window.MB_THEME_API?.taire(); couper(); return mots(); }
    veutV = main = true; pauseV = false; if (panneau()) parler(); else venir(); }
  function lire() { pauseV = false; if (veutV) parler(); else { apercu(); mots(); } }
  function arreter() { pauseV = true; couper(); apercu(); mots(); }
  function debut() { if (!film) return grand(); if (film.tagName === 'VIDEO') film.currentTime = 0; else dire({ event: 'command', func: 'seekTo', args: [0, true] }); lire(); }
  if (rangee) {
    const q = c => boite.querySelector(c); q('.ms-son').onclick = bouton; if (I) I.querySelector('.ms-ison').onclick = bouton; q('.ms-pause').onclick = () => !panneau() ? venir() : !film ? grand() : pauseV ? lire() : arreter(); q('.ms-debut').onclick = () => { if (!panneau()) venir(); debut(); }; q('.ms-plein').onclick = () => grand(); }
  D.addEventListener('play', e => { if (e.target === radio()) taire(true); }, true); D.addEventListener('visibilitychange', () => { if (!voix) return; if (D.hidden) ordre('pauseVideo'); else apercu(); });
  addEventListener('message', e => { if (e.origin !== YT || !film || e.source !== film.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch { return; } const s = m.event === 'onStateChange' ? m.info : m.info?.playerState; const avant = etat; if (Number.isInteger(s)) etat = s; if (m.info?.currentTime >= 0) tps = m.info.currentTime; if (s === 0 && N > 1) return montrer(ici + 1); if (s === 1) { if (avant !== 1) sansTitres(film); V.classList.add('ms-vit'); if (pauseV) { if (m.event === 'onStateChange') ordre('pauseVideo'); } else if (voix) { if (m.event === 'onStateChange') ordre('unMute'); } else if (avant !== 1) seule(); } else if (s === -1 && V.classList.contains('ms-vit')) { V.classList.remove('ms-vit'); setTimeout(relancer, 3000); } });
  /* YouTube stopped it on the way: the picture is back, and the video starts again (six times at most) */
  let relances = 0; function relancer() { if (etat !== -1 || !film || pauseV) return; if (N > 1) return montrer(ici + 1); if (++relances > 6) return; couper(); film.remove(); film = null; tps = 0; apercu(); }
  let grand = null; if (N) { image(); if (window.IntersectionObserver) new IntersectionObserver(l => { const avant = vuV; vuV = l[l.length - 1].isIntersecting; if (vuV && !avant && X().image) rouler(); /* phones: it only now comes on the screen, and gets its whole time */ apercu(); }, { threshold: .2 }).observe(V);
    grand = avant => {
      const reprend = avant === true || joue(), t = film?.tagName === 'VIDEO' ? film.currentTime : film ? tps : 0; pauseV = false; taire(false); window.MB_THEME_API?.taire(); if (radioJoue()) D.querySelector('#radio-play')?.click();
      const d = el('dialog', 'ms-grand', `<div><button type="button" class="ms-fermer">✕</button><p><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${X().yt}"></a></p></div>`), x = X(), nom = x.titre || x.nom || dit('La vidéo de la semaine', 'Video of the week');
      d.setAttribute('aria-label', nom); d.querySelector('button').setAttribute('aria-label', dit('Fermer la vidéo', 'Close the video')); d.querySelector('a').textContent = dit('Voir sur YouTube', 'Watch on YouTube'); d.querySelector('p').before(x.src ? Object.assign(D.createElement('video'), { src: x.src + (t > 1 ? '#t=' + t.toFixed(1) : ''), controls: true, autoplay: true, playsInline: true }) : cadre(adresse(x.yt, { autoplay: 1, ...(t > 1 ? { start: Math.floor(t) } : {}) }), nom)); if (x.src) d.querySelector('p').remove();
      d.onclick = e => { if (e.target === d || e.target.closest('.ms-fermer')) d.close(); }; d.onclose = () => { d.remove(); mots(); apercu(); rouler(); if (veutV) seule(); else if (reprend) jouer(); }; D.body.append(d); d.showModal(); apercu(); const k = d.querySelector('iframe'); if (k) for (const ms of [1500, 3000, 5000]) setTimeout(() => sansTitres(k), ms);
      const z = d.firstChild, f = z.requestFullscreen || z.webkitRequestFullscreen; if (f) { const sorti = () => { if (!(D.fullscreenElement || D.webkitFullscreenElement)) d.close(); }; /* leaving full screen closes it */
        for (const e of ['fullscreenchange', 'webkitfullscreenchange']) z.addEventListener(e, sorti); Promise.resolve(f.call(z)).catch(() => {}); } };
    V.onclick = () => grand(); }

  /* ── place: right of the logo; put back when the page is drawn again ── */
  function mots() { if (N) { const { nom, titre } = X(); boite?.querySelectorAll('.ms-pts i').forEach((x, i) => x.classList.toggle('ici', i === ici)); I?.querySelector('.ms-iav')?.setAttribute('aria-label', dit('Précédent', 'Previous')); I?.querySelector('.ms-iap')?.setAttribute('aria-label', dit('Suivant', 'Next')); boite?.querySelector('.ms-av')?.setAttribute('aria-label', I ? dit('Précédent', 'Previous') : dit('Vidéo précédente', 'Previous video')); boite?.querySelector('.ms-ap')?.setAttribute('aria-label', I ? dit('Suivant', 'Next') : dit('Vidéo suivante', 'Next video'));
    rangee.querySelector('.ms-nom').textContent = dit(nom, { 'Notre Histoire': 'Our Story', 'Joyeux Noël': 'Merry Christmas' }[nom] || nom); { const j = allume(), q = c => boite.querySelector(c), nomme = (c, m) => { q(c).title = m; q(c).setAttribute('aria-label', m); }; q('.ms-son').setAttribute('aria-pressed', String(j)); V.setAttribute('aria-label', `${dit('Voir en plein écran', 'Watch full screen')} : ${nom}`);
      q('.ms-son').innerHTML = `<span aria-hidden=true>${j ? '🔇' : '🔊'}</span> ${j ? dit('Couper le son', 'Sound off') : veutV && !permis() ? dit('Son au 1er clic', 'Sound at 1st click') : dit('Activer le son', 'Sound on')}`; if (I) { const s = I.querySelector('.ms-ison'); s.innerHTML = q('.ms-son').innerHTML; s.setAttribute('aria-pressed', String(j)); } const arret = pauseV || !panneau(); q('.ms-pause').innerHTML = arret ? TRI : PAUSE;
      nomme('.ms-pause', arret ? dit('Reprendre la vidéo', 'Play the video') : dit('Mettre la vidéo en pause', 'Pause the video')); nomme('.ms-debut', dit('Revenir au début', 'Back to the start')); nomme('.ms-plein', dit('Plein écran', 'Full screen')); } V.title = titre || nom; } if (M.chanson) { $('.ms-titre').innerHTML = `<span aria-hidden="true">🎵</span> ${dit('Chanson MamaBoon', 'MamaBoon song')}`; $('.ms-chanson').setAttribute('aria-label', dit('Chanson MamaBoon', 'MamaBoon song')); $('input').setAttribute('aria-label', dit('Position dans la chanson', 'Position in the song')); dessin(); } }
  function poser() { { const h = D.querySelector('.v3-haut'); if (h) { if (h.contains(cartes)) return; h.append(cartes); mots(); placer(); seule(); apercu(); return; } } const logo = D.querySelector('.v3-promesse>.v3-logo,.iv-a>.iv-logo'); if (!logo) return; const l = el('div', 'ms-ligne'); logo.before(l); l.append(logo, cartes); mots(); placer(); seule(); apercu(); }
  /* on top (Jeff, 26 Dec 2026): above the carousel, with the margins of the panel; put back when the page is drawn again */
  function dessus(une) {
    const z = une.parentNode, c = getComputedStyle(une.matches('.th-hors') && z.querySelector('.th-diapo:not(.th-hors)') || une); rangee.style.marginLeft = c.marginLeft; rangee.style.marginRight = c.marginRight; if (rangee.parentNode === z) return;
    rangee.style.marginTop = c.marginTop; (z.querySelector('.th-diapo') || une).before(rangee); window.MB_THEME_API?.placer(); }
  function placer() { const une = cartes.closest('.v2-une,#intro-v3'); if (une && rangee) dessus(une); }
  D.addEventListener('mb-vue', () => { mots(); placer(); seule(); apercu(); placerI(); }); for (const e of ['mb-place', 'resize', 'load']) addEventListener(e, () => { placer(); placerI(); }); if (I) setInterval(() => { if (!D.hidden) placerI(); }, 400);
  new MutationObserver(mots).observe(H, { attributes: true, attributeFilter: ['lang'] });
  const partir = () => { new MutationObserver(poser).observe(D.body, { childList: true, subtree: true }); poser(); }, charge = () => setTimeout(() => { pret = true; apercu(); rouler(); for (const v of LISTE) if (v.image) new Image().src = v.image; }, 800);
  /* a link to a section (« Commander », #la-carte): this row and the photos push the section down while the page is drawn. Aim again until it no
     longer moves, 8 s at most, and never once the visitor has touched the page (27 Dec 2026) */
  if (rangee && location.hash.length > 1) {
    let libre = true, h = null, id = ''; const t0 = Date.now(), stop = () => { libre = false; }; try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* not an address of ours */ }
    for (const e of ['wheel', 'touchstart', 'pointerdown', 'mousedown', 'keydown']) addEventListener(e, stop, { passive: true, once: true, capture: true });
    const viser = () => { const c = libre && id && D.getElementById(id); if (c && rangee.isConnected && c.getClientRects().length && !D.querySelector('dialog[open]')) { const n = Math.round(c.getBoundingClientRect().top + scrollY); if (h === null || Math.abs(n - h) > 4) { h = n; c.scrollIntoView({ block: 'start', behavior: 'instant' }); } } if (libre && Date.now() - t0 < 8000) setTimeout(viser, 200); }; setTimeout(viser, 200);
  }
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir); D.readyState === 'complete' ? charge() : addEventListener('load', charge);
  window.MB_CHANSON = { tourne: () => !!film && etat === 1 && !pauseV && panneau(), /* the top video moves (js/projecteur.js) */ joue: () => joue() || voix, voix: () => !!D.querySelector('dialog.ms-grand'), taire }; /* voix: behind the full screen, everything else stays silent */
})();
