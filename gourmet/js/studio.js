/* Boon Factory: the design made in Admin › Boon Factory, applied to the public site (server/studio.mjs). Loaded only when a design is published, or in the
   preview of the admin. It never touches prices, dishes or the order itself: colours, font, corners, three texts, order of the sections, added sections. */
(() => {
  const E = window.MB_STUDIO, D = document, H = D.documentElement; if (!E) return;
  let S = E.site; const en = () => H.lang === 'en', esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), dit = (o, k) => (en() && o[k + 'En']) || o[k] || '';
  const FONTS = { montserrat: "'Montserrat',sans-serif", nunito: "'Nunito',sans-serif", classique: "Georgia,'Times New Roman',serif", bebas: "'Bebas Neue','Arial Narrow',sans-serif" };
  /* dark or white text, whichever reads best on a colour */
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }, rapport = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, encre = h => rapport(h, '#10140f') >= rapport(h, '#ffffff') ? '#10140f' : '#ffffff';
  /* a title colour that would not be read on the background gives way to the ink */
  const lisible = (c, fond) => rapport(c, fond) >= 4.5 ? c : encre(fond);
  const SEL = { une: '.v2-une', qui: '.v3-qui', carte: '#la-carte', tickets: '#tickets', plus: '.v2-plusloin' }, TX = { titre: '.v3-promesse h2', phrase: '.v3-promesse>p', bouton: '.v2-une .v2-go .v2-b1' };
  function peindre() {
    const M = S && E.modeles[S.modele], actif = S && (S.modele !== 'mamaboon' || Object.keys(S.couleurs).length), V = ['--st-f', '--st-fi', '--st-p', '--st-pi', '--st-a', '--st-ai', '--st-t', '--st-c', '--st-ci', '--st-l'];
    if (actif) { const c = { ...M, ...S.couleurs }, sombre = lum(c.fond) < 0.2, carte = sombre ? '#241e1a' : '#ffffff'; H.dataset.studio = '1'; H.dataset.modele = S.modele; H.toggleAttribute('data-st-sombre', sombre);
      [c.fond, encre(c.fond), c.principal, encre(c.principal), c.accent, encre(c.accent), lisible(c.principal, c.fond), carte, encre(carte), sombre ? '#4a3f37' : '#dcdfd4'].forEach((v, i) => H.style.setProperty(V[i], v)); }
    else { delete H.dataset.studio; delete H.dataset.modele; H.removeAttribute('data-st-sombre'); V.forEach(v => H.style.removeProperty(v)); }
    const r = S?.rayon; if (r === null || r === undefined) { delete H.dataset.stRayon; H.style.removeProperty('--st-r'); } else { H.dataset.stRayon = '1'; H.style.setProperty('--st-r', r + 'px'); }
    const f = S && FONTS[S.police]; if (f) { H.dataset.stPolice = '1'; H.style.setProperty('--st-police', f); } else { delete H.dataset.stPolice; H.style.removeProperty('--st-police'); } }
  const ajout = x => { const s = D.createElement('section'); s.className = `v2-bloc st-x st-${x.type}`; s.dataset.stId = x.id; const l = x.lien && dit(x, 'bouton');
    s.innerHTML = `${x.photo ? `<img src="${esc(x.photo)}" alt="" loading="lazy">` : ''}<div>${dit(x, 'titre') ? `<h2>${esc(dit(x, 'titre'))}</h2>` : ''}${dit(x, 'texte') ? `<p>${esc(dit(x, 'texte')).replace(/\n/g, '<br>')}</p>` : ''}${l ? `<a class="v2-b1" href="${esc(x.lien)}"${/^https:/.test(x.lien) ? ' target="_blank" rel="noopener"' : ''}>${esc(l)}</a>` : ''}</div>`; return s; };
  /* the home page only: the page is drawn by v2.js, then arranged here */
  function ranger() {
    const P = D.querySelector('#contenu>.v2-page'); if (!P || !P.querySelector('#la-carte')) return; vue.disconnect();
    for (const [k, s] of Object.entries(TX)) { const z = D.querySelector(s); if (!z) continue; z.dataset.stAvant ??= z.textContent; const t = S?.textes && dit(S.textes, k) || z.dataset.stAvant; if (z.textContent !== t) z.textContent = t; }
    P.querySelectorAll(':scope>.st-x').forEach(x => x.remove()); const B = S?.blocs || Object.keys(SEL).map(id => ({ id, visible: true })), N = {}, haut = n => { while (n && n.parentElement !== P) n = n.parentElement; return n; };
    for (const x of S?.ajouts || []) { N[x.id] = ajout(x); P.append(N[x.id]); } for (const [k, s] of Object.entries(SEL)) { const n = haut(P.querySelector(s)); if (n) N[k] = n; }
    const L = B.filter(b => N[b.id]).map(b => { N[b.id].hidden = !b.visible; N[b.id].toggleAttribute('data-st-cache', !b.visible); return N[b.id]; }), la = [...P.children].filter(n => L.includes(n));
    /* each section goes in the place another one leaves; what is not in the list does not move. Nothing is moved when the order is already right: a film would start again */
    if (la.some((n, i) => n !== L[i])) { const R = la.map(n => { const m = D.createComment(''); n.before(m); return m; }); L.forEach((n, i) => { if (R[i].nextSibling !== n) R[i].after(n); }); R.forEach(m => m.remove()); }
    regarder(); }
  const vue = new MutationObserver(() => ranger()), regarder = () => { const z = D.getElementById('contenu'); if (z) vue.observe(z, { childList: true, subtree: false }); };
  const poser = () => { peindre(); ranger(); };
  peindre(); if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => { regarder(); ranger(); }); else { regarder(); ranger(); } D.addEventListener('mb-langue', poser);
  if (E.apercu) { addEventListener('message', e => { if (e.origin !== location.origin || e.source !== parent || e.data?.type !== 'studio') return; S = e.data.site; poser(); if (e.data.aller) (D.querySelector(SEL[e.data.aller]) || D.querySelector(`[data-st-id="${CSS.escape(e.data.aller)}"]`))?.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    /* a look, not a shop: links and orders stay still in the preview */
    addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a && !a.getAttribute('href').startsWith('#')) { e.preventDefault(); e.stopPropagation(); } }, true); addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); }, true);
    parent.postMessage({ type: 'studio-pret' }, location.origin); }
})();
