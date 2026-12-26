/* Snow on the home page with its slider: none, light, strong, storm (owner, 26 Dec 2026; first a light snow with a stop button). Christmas and New Year themes only.
   Admin › Thèmes et fêtes sets whether it snows, the strength at the start and whether visitors have the slider (server/themes.mjs: neige 0 to 3, curseur).
   Drawn on one canvas over the page, under the header and under Mama; it never takes a click. The visitor's choice is remembered.
   Phones (under 1000 px): light snow, no slider (owner, 26 Dec 2026, evening).
   Less motion asked for on the device: no snow until the slider is moved. It rests while the page is hidden. */
(() => {
  const T = window.MB_THEME || {}; if (!T.neige || !/^\/(index\.html)?$/.test(location.pathname)) return;
  const D = document, H = D.documentElement, CLE = 'mb-neige', en = () => /^en/.test(H.lang), lu = () => { try { const v = localStorage.getItem(CLE); return /^[0-3]$/.test(v || '') ? +v : null; } catch { return null; } };
  const c = D.createElement('canvas'), g = c.getContext('2d'); if (!g) return; c.className = 'ng'; c.setAttribute('aria-hidden', 'true');
  /* one flake per « aire » square pixels, between min and max; v = speed, vent = wind in pixels a second */
  const NOMS = [['Aucune', 'None'], ['Légère', 'Light'], ['Forte', 'Strong'], ['Tempête', 'Storm']], FORCES = [{ aire: 1e9, min: 0, max: 0, v: 1, vent: 0 }, { aire: 27000, min: 16, max: 60, v: 1, vent: 4 }, { aire: 14000, min: 30, max: 120, v: 1.9, vent: 38 }, { aire: 7200, min: 55, max: 240, v: 4.4, vent: 300 }];
  const TEL = H.clientWidth < 1000, CURSEUR = T.curseur && !TEL;
  let force = (CURSEUR ? lu() : null) ?? (matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : TEL ? 1 : T.neige), W = 0, B = 0, flocons = [], image = 0, avant = 0, vit = FORCES[force].v, vent = FORCES[force].vent;
  /* two drawings made once: a soft flake and a star with six arms, white with a pale blue edge, to be seen on cream and on green alike */
  const dessin = f => { const s = D.createElement('canvas'); s.width = s.height = 144; const k = s.getContext('2d'); k.translate(72, 72); k.scale(3, 3); f(k); return s; };
  const ROND = dessin(k => { const d = k.createRadialGradient(0, 0, 2, 0, 0, 22); d.addColorStop(0, '#fff'); d.addColorStop(.5, '#f4faff'); d.addColorStop(.78, '#a5cdea'); d.addColorStop(1, '#a5cdea00'); k.fillStyle = d; k.beginPath(); k.arc(0, 0, 22, 0, 7); k.fill(); });
  const ETOILE = dessin(k => { k.lineCap = 'round'; for (const [l, x] of [[5.500, '#8dbfe2'], [2.400, '#fff']]) { k.lineWidth = l; k.strokeStyle = x; for (let i = 0; i < 6; i++) { k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -20); k.moveTo(-5.500, -17); k.lineTo(0, -11.500); k.lineTo(5.500, -17); k.moveTo(-4, -10); k.lineTo(0, -6); k.lineTo(4, -10); k.stroke(); k.rotate(Math.PI / 3); } } });
  /* four times as big as at first: twice, then twice again (owner, 26 Dec 2026), so fewer of them in the strong snow and the storm; the big ones are near: they fall faster and the wind takes them further */
  const un = y => { const etoile = Math.random() < .28, k = Math.random(); return { x: Math.random() * W, y, t: etoile ? 48 + k * 28 : 20 + k * 24, v: 22 + k * 30, p: .7 + k * .6, a: Math.random() * 6.28, o: 10 + Math.random() * 16, r: (Math.random() - .5) * .8, f: .65 + Math.random() * .35, s: etoile ? ETOILE : ROND }; };
  const combien = () => { const F = FORCES[force]; return Math.max(F.min, Math.min(F.max, Math.round(W * B / F.aire))); };
  function mesurer() { const w = H.clientWidth, h = innerHeight, k = Math.min(1.5, devicePixelRatio || 1); if (w === W && Math.abs(h - B) < 130 && h <= B) return; W = w; B = h; c.width = W * k; c.height = B * k; c.style.width = W + 'px'; c.style.height = B + 'px'; g.setTransform(k, 0, 0, k, 0, 0); for (const x of flocons) if (x.x > W) x.x = Math.random() * W; }
  function tour(t) {
    image = requestAnimationFrame(tour); if (t - avant < (force > 1 ? 14 : 30)) return; /* light: about 30 pictures a second are enough */
    const d = Math.min(.1, (t - avant) / 1000), F = FORCES[force], doux = Math.min(1, d * 1.6), n = combien(); avant = t; vit += (F.v - vit) * doux; vent += (F.vent - vent) * doux; g.clearRect(0, 0, W, B);
    const rafale = vent * (1 + .35 * Math.sin(t / 1700) + .2 * Math.sin(t / 610)); for (let i = Math.min(n - flocons.length, Math.ceil(n * d)); i > 0; i--) flocons.push(un(-40 - Math.random() * B * .4)); /* more snow comes from above, less snow finishes falling */
    for (let i = flocons.length - 1; i >= 0; i--) { let x = flocons[i]; x.y += x.v * vit * d; x.x += rafale * x.p * d; x.a += d; if (x.y > B + 42) { if (flocons.length > n) { flocons.splice(i, 1); continue; } x = flocons[i] = un(-42); } if (x.x > W + 56) x.x -= W + 112;
      g.globalAlpha = x.f; g.save(); g.translate(x.x + Math.sin(x.a) * x.o, x.y); g.rotate(x.a * x.r); g.drawImage(x.s, -x.t / 2, -x.t / 2, x.t, x.t); g.restore(); } }
  /* the slider: a card in the bottom left corner when the margin is wide enough, else a small button that opens it */
  const z = D.createElement('div'); z.className = 'ng-r ng-mini'; z.setAttribute('role', 'group');
  z.innerHTML = `<button type="button" class="ng-b" aria-expanded="false" aria-controls="ng-p"><span class="ng-i" aria-hidden="true">${T.bonshommes && window.mbBonhomme ? window.mbBonhomme(0, 'bm', '38 0 124 124') : '❄'}</span><span class="ng-t"></span></button>
    <div class="ng-p" id="ng-p"><span class="ng-i" aria-hidden="true">❄</span><div class="ng-c"><input type="range" min="0" max="3" step="1"><div class="ng-l" aria-hidden="true">${NOMS.map((_, i) => `<span style="--i:${i}"></span>`).join('')}</div></div></div>`;
  const b = z.querySelector('.ng-b'), i = z.querySelector('input'), titre = z.querySelector('.ng-t'), noms = [...z.querySelectorAll('.ng-l span')];
  function regler() { const joue = force > 0 && !D.hidden; H.dataset.neige = force; c.classList.toggle('ng-fin', !force); if (joue && !image) { mesurer(); if (!flocons.length) flocons = Array.from({ length: combien() }, () => un(Math.random() * B)); avant = performance.now(); image = requestAnimationFrame(tour); } if (!joue && image) { cancelAnimationFrame(image); image = 0; } if (!force) flocons = []; mots(); }
  function mots() { const e = en() ? 1 : 0; z.setAttribute('aria-label', e ? 'Snow' : 'Neige'); titre.textContent = e ? 'Snow' : 'Neige'; i.setAttribute('aria-label', e ? 'How much snow' : 'Force de la neige'); i.setAttribute('aria-valuetext', NOMS[force][e]); i.value = force; i.style.setProperty('--p', force / 3); noms.forEach((s, k) => { s.textContent = NOMS[k][e]; s.classList.toggle('ng-ici', k === force); }); }
  const choisir = n => { if (n === force) return; force = n; try { localStorage.setItem(CLE, String(n)); } catch { /* private window */ } regler(); }, ouvrir = o => { z.classList.toggle('ng-ouvert', o); b.setAttribute('aria-expanded', String(o)); };
  i.oninput = () => choisir(+i.value); noms.forEach((s, k) => { s.onclick = () => choisir(k); }); b.onclick = () => ouvrir(!z.classList.contains('ng-ouvert'));
  D.addEventListener('pointerdown', e => { if (!z.contains(e.target)) ouvrir(false); }); z.addEventListener('keydown', e => { if (e.key === 'Escape' && z.classList.contains('ng-ouvert')) { ouvrir(false); b.focus(); } });
  function taille() { const q = [...D.querySelectorAll('.ms-haut,.v2-une:not(.th-hors),.th-diapo:not(.th-hors),#intro-v3')].map(e => e.getBoundingClientRect()).find(r => r.height > 60); z.classList.toggle('ng-mini', H.clientWidth < 1000 || !q || q.left < 290); }
  const partir = () => { D.body.append(c); if (CURSEUR) { D.body.append(z); taille(); for (const e of ['mb-place', 'resize', 'load']) addEventListener(e, taille); D.addEventListener('mb-vue', taille); } regler(); addEventListener('resize', () => { if (force) mesurer(); }); D.addEventListener('visibilitychange', regler); new MutationObserver(mots).observe(H, { attributes: true, attributeFilter: ['lang'] }); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
})();
