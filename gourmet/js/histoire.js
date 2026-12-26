/* « Notre Histoire », the video on the story page (owner, 27 Dec 2026). The video is the one of the home page, edited in Admin › Site web › Site;
   server/chanson.mjs sends it to this page as MB_HISTOIRE. A picture first: nothing heavy is loaded before the visitor asks for it. */
(() => {
  const M = window.MB_HISTOIRE, D = document, z = D.getElementById('histoire-film'); if (!M || !z) return;
  const en = () => /^en/.test(D.documentElement.lang), nom = () => en() && M.nom === 'Notre Histoire' ? 'Our Story' : M.nom || (en() ? 'The video' : 'La vidéo'), b = D.createElement('button');
  b.type = 'button'; b.className = 'hf-b'; b.innerHTML = '<img alt="" width="1280" height="720"><i aria-hidden="true"><svg viewBox="0 0 24 24" width="38" height="38"><path fill="currentColor" d="M8 4.500v15l12-7.500z"/></svg></i><b></b>';
  if (M.affiche) b.querySelector('img').src = M.affiche; else b.querySelector('img').remove();
  const mots = () => { b.querySelector('b').textContent = nom(); b.setAttribute('aria-label', (en() ? 'Play the video: ' : 'Lire la vidéo : ') + nom()); };
  const radio = () => D.querySelector('#radio-audio'), couperRadio = () => { const r = radio(); if (r && !r.paused) D.querySelector('#radio-play')?.click(); };
  b.onclick = () => {
    couperRadio(); let f; const src = M.film || M.src;
    if (src) { f = D.createElement('video'); Object.assign(f, { src: innerWidth < 700 && M.leger || src, poster: M.affiche || '', controls: true, playsInline: true, autoplay: true }); f.onplay = couperRadio; D.addEventListener('play', e => { if (e.target === radio()) f.pause(); }, true); }
    else { f = D.createElement('iframe'); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `https://www.youtube-nocookie.com/embed/${M.yt}?autoplay=1&playsinline=1&rel=0`; }
    f.title = nom(); z.replaceChildren(f); f.focus({ preventScroll: true }); if (src) f.play().catch(() => {}); };
  mots(); new MutationObserver(mots).observe(D.documentElement, { attributes: true, attributeFilter: ['lang'] }); z.append(b); z.hidden = false;
})();
