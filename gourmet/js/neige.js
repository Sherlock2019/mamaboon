/* Light snow on the home page, with a button to stop it (owner, 26 Dec 2026). With the Christmas and New Year themes only (server/themes.mjs).
   Drawn on one canvas over the page, under the header and under Mama; it never takes a click. The visitor's choice is remembered.
   Less motion asked for on the device: no snow until the button is pressed. It rests while the page is hidden. */
(() => {
  if (!/^(noel|nouvelan)$/.test(window.MB_THEME?.id || '') || !/^\/(index\.html)?$/.test(location.pathname)) return;
  const D = document, H = D.documentElement, CLE = 'mb-neige', dit = (fr, en) => /^en/.test(H.lang) ? en : fr, lu = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
  const c = D.createElement('canvas'), g = c.getContext('2d'), b = D.createElement('button'); if (!g) return; c.className = 'ng'; c.setAttribute('aria-hidden', 'true'); b.type = 'button'; b.className = 'ng-b';
  let tombe = lu() ? lu() === '1' : !matchMedia('(prefers-reduced-motion:reduce)').matches, W = 0, B = 0, flocons = [], image = 0, avant = 0;
  /* two drawings made once: a soft flake and a star with six arms, white with a pale blue edge, to be seen on cream and on green alike */
  const dessin = f => { const s = D.createElement('canvas'); s.width = s.height = 48; const k = s.getContext('2d'); k.translate(24, 24); f(k); return s; };
  const ROND = dessin(k => { const d = k.createRadialGradient(0, 0, 2, 0, 0, 22); d.addColorStop(0, '#fff'); d.addColorStop(.5, '#f4faff'); d.addColorStop(.78, '#a5cdea'); d.addColorStop(1, '#a5cdea00'); k.fillStyle = d; k.beginPath(); k.arc(0, 0, 22, 0, 7); k.fill(); });
  const ETOILE = dessin(k => { k.lineCap = 'round'; for (const [l, x] of [[7, '#8dbfe2'], [3, '#fff']]) { k.lineWidth = l; k.strokeStyle = x; for (let i = 0; i < 6; i++) { k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -19); k.moveTo(-5, -15); k.lineTo(0, -10); k.lineTo(5, -15); k.stroke(); k.rotate(Math.PI / 3); } } });
  const un = y => { const etoile = Math.random() < .28; return { x: Math.random() * W, y, t: etoile ? 12 + Math.random() * 7 : 5 + Math.random() * 6, v: 22 + Math.random() * 30, a: Math.random() * 6.28, o: 10 + Math.random() * 16, r: (Math.random() - .5) * .8, f: .65 + Math.random() * .35, s: etoile ? ETOILE : ROND }; };
  function mesurer() { const w = H.clientWidth, h = innerHeight, k = Math.min(1.5, devicePixelRatio || 1); if (w === W && Math.abs(h - B) < 130 && h <= B) return; W = w; B = h; c.width = W * k; c.height = B * k; c.style.width = W + 'px'; c.style.height = B + 'px'; g.setTransform(k, 0, 0, k, 0, 0);
    const n = Math.max(16, Math.min(60, Math.round(W * B / 27000))); /* lightly */ while (flocons.length < n) flocons.push(un(Math.random() * B)); flocons.length = n; for (const x of flocons) if (x.x > W) x.x = Math.random() * W; }
  function tour(t) {
    image = requestAnimationFrame(tour); if (t - avant < 30) return; const d = Math.min(.1, (t - avant) / 1000); avant = t; g.clearRect(0, 0, W, B); /* about 30 pictures a second are enough */
    flocons.forEach((x, i) => { x.y += x.v * d; x.a += d; if (x.y > B + 12) x = flocons[i] = un(-12); g.globalAlpha = x.f; g.save(); g.translate(x.x + Math.sin(x.a) * x.o, x.y); g.rotate(x.a * x.r); g.drawImage(x.s, -x.t / 2, -x.t / 2, x.t, x.t); g.restore(); }); }
  function regler() { const joue = tombe && !D.hidden; c.classList.toggle('ng-fin', !tombe); if (joue && !image) { mesurer(); avant = performance.now(); image = requestAnimationFrame(tour); } if (!joue && image) { const z = image; image = 0; cancelAnimationFrame(z); } mots(); }
  function mots() { b.innerHTML = `<span aria-hidden="true">❄</span> <span>${tombe ? dit('Arrêter la neige', 'Stop the snow') : dit('Faire neiger', 'Let it snow')}</span>`; b.setAttribute('aria-pressed', String(tombe)); }
  b.onclick = () => { tombe = !tombe; try { localStorage.setItem(CLE, tombe ? '1' : '0'); } catch { /* private window */ } regler(); };
  const partir = () => { D.body.append(c, b); regler(); addEventListener('resize', () => { if (tombe) mesurer(); }); D.addEventListener('visibilitychange', regler); new MutationObserver(mots).observe(H, { attributes: true, attributeFilter: ['lang'] }); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
})();
