/* The ticket printer (owner's own design, MamaBoon-Tickets.html, 30 Dec 2026): a green and copper printer, the paper comes out step by step.
   Shared by the home page (js/dernieres.js), the admin preview (js/admin-dernieres.js) and the printer app (js/tickets.js), and the customer's receipt on the order page (js/site.js, js/v2.js). Styles: css/ticket.css.
   MBTicket.html(paper, { son }) = the markup; MBTicket.imprimer(element) = the animation; MBTicket.court(...) = the short paper of an order. */
window.MBTicket = (() => {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/css/ticket.css';
  const pret = new Promise(ok => { css.onload = css.onerror = ok; }); document.head.append(css);
  const CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const LIEU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.700"/></svg>';
  const HP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5Z"/><path class="tk-muet" d="m16 9 6 6m0-6-6 6"/><path class="tk-ondes" d="M15 8q4 4 0 8m3-11q7 7 0 14"/></svg>';
  /** paper: HTML already escaped by the caller */
  const GARDER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>';
  const html = (papier, { son = true, garder = false } = {}) => `<div class="tk"><div class="tk-v"><div class="tk-f"><div class="tk-p">${papier}</div></div></div><div class="tk-m"><div class="tk-couvercle"></div><div class="tk-fente"></div><div class="tk-cuivre"></div><span class="tk-led"></span><div class="tk-logo" role="img" aria-label="MamaBoon"></div>${garder ? `<button type="button" class="tk-garder">${GARDER}</button>` : ''}${son ? `<button type="button" class="tk-son" aria-pressed="false" aria-label="Son de l’imprimante" title="Son de l’imprimante">${HP}</button>` : ''}</div></div>`;
  /** the short paper: number and time, picture, who, dish, shop */
  const court = () => `<div class="tk-i"><span class="tk-n"></span><span class="tk-h"></span></div><img class="tk-img" alt=""><div class="tk-q"></div><div class="tk-d"></div><div class="tk-o">${LIEU}<span class="tk-ville"></span><span class="tk-age"></span></div><div class="tk-code" aria-hidden="true"></div>`;
  /* the noise of the printer: off until someone presses the button of the machine */
  let ctx = null, actif = false;
  function tic(n) {
    if (!ctx || !actif) return; const l = Math.ceil(.03 * ctx.sampleRate), b = ctx.createBuffer(1, l, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < l; i++) d[i] = ((Math.random() - .5) * .22 + .1 * Math.sin(2 * Math.PI * 850 * i / ctx.sampleRate)) * Math.exp(-4 * i / l);
    for (let j = 0; j < n; j++) { const a = ctx.createBufferSource(); a.buffer = b; a.connect(ctx.destination); a.start(ctx.currentTime + .028 * j + (j >= 11 ? .085 : 0) + (j >= 22 ? .075 : 0)); } }
  document.addEventListener('click', async e => { const b = e.target.closest?.('.tk-son'); if (!b || !window.AudioContext) return; ctx ??= new AudioContext(); await ctx.resume(); actif = !actif;
    document.querySelectorAll('.tk-son').forEach(x => x.setAttribute('aria-pressed', String(actif))); if (!actif) ctx.suspend(); else if (b.closest('.tk-recu')) imprimer(b.closest('.tk')); /* the receipt is printed once: with the sound on, print it again */ else tic(3); });
  /** The paper comes out in three goes, the green light blinks. On the slim version it comes out sideways. ecrire: called once the old paper is gone */
  async function imprimer(e, ecrire) {
    const tk = e.closest?.('.tk') || e.querySelector('.tk'), f = tk?.querySelector('.tk-f'); if (!f) return ecrire?.(); const cote = tk.classList.contains('tk-mini');
    f.getAnimations().forEach(a => a.cancel()); if (CALME) return ecrire?.();
    if (ecrire) { await f.animate([{ transform: 'none', opacity: 1 }, { transform: cote ? 'translateX(26%)' : 'translateY(-26%) rotate(-3deg)', opacity: 0 }], { duration: 240, easing: 'ease-in' }).finished.catch(() => { /* cancelled */ }); ecrire(); }
    tk.classList.add('tk-marche'); tic(31); const pas = (offset, n) => ({ offset, transform: cote ? `translateX(${-n}%)` : `translateY(${n}%)`, easing: 'steps(10,end)' });
    await f.animate([pas(0, 100), pas(.31, 66), pas(.39, 66), pas(.66, 30), pas(.73, 30), pas(.97, 0), pas(1, 0)], { duration: 1070 }).finished.catch(() => { /* cancelled */ }); tk.classList.remove('tk-marche'); }
  /** The customer's receipt (owner, 30 Dec 2026: « give the receipt this new ticket look »): the card .num-retrait of the order page becomes the paper of the printer.
      Its texts are moved, not written again: number, name, dishes, payment, note. o = the order; en = English page; anime = the paper comes out */
  /* lien = the order's own link: its QR code is on top of the ticket, read by the counter app (js/scan-ticket.js); borne = kiosk: the customer scans it with the phone instead of saving */
  function retrait(z, o, { en = false, lien = '', borne = false, anime = true } = {}) {
    const de = q => z.querySelector(':scope>' + q), r = document.createElement('div'), jour = o.date ? new Date(o.date + 'T12:00').toLocaleDateString(en ? 'en-GB' : 'fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
    r.className = 'tk-recu'; r.innerHTML = html(`<div class="tk-i" data-brut><span>${en ? 'Pickup' : 'Retrait'}</span><span class="tkr-h"></span></div>${lien ? '<div class="tkr-qr" data-brut></div>' : ''}<div class="tkr-c"></div><div class="tk-o" data-brut>${LIEU}<span class="tk-ville"></span></div><div class="tkr-c tkr-bas"></div><div class="tk-code" aria-hidden="true"></div>`, { garder: !!lien && !borne }) + (lien ? `<p class="tkr-aide" role="status" data-brut>${borne ? en ? 'Scan the QR code with your phone to keep your ticket.' : 'Scannez le QR code avec votre téléphone pour garder votre ticket.' : en ? 'Save your ticket and show the QR code at the counter.' : 'Enregistrez votre ticket et montrez le QR code à la caisse.'}</p>` : '');
    r.querySelector('.tkr-h').textContent = [jour, o.heure].filter(Boolean).join(' '); r.querySelector('.tk-ville').textContent = o.boutique || '';
    if (lien) r.querySelector('.tkr-qr').innerHTML = MBQR.svg(lien, en ? 'QR code of the order' : 'QR code de la commande');
    const [haut, bas] = r.querySelectorAll('.tkr-c'); for (const [c, q, n] of [[haut, 'span', 'tkr-t'], [haut, 'b', 'tkr-n'], [haut, 'strong', 'tkr-nom'], [haut, 'div', 'tkr-l'], [bas, 'em', 'tkr-p'], [bas, 'small', 'tkr-s']]) { const e = de(q); if (e) { e.classList.add(n); c.append(e); } }
    const s = r.querySelector('.tk-son'); const g = r.querySelector('.tk-garder'); if (g) { g.title = en ? 'Save the ticket' : 'Enregistrer le ticket'; g.setAttribute('aria-label', g.title);
      g.onclick = async () => { const a = r.querySelector('.tkr-aide'); g.disabled = true; try { a.textContent = await enregistrer(r, o, lien, en); } catch (e) { if (e.name !== 'AbortError') a.textContent = en ? 'Not saved. Take a screenshot of the ticket.' : 'Pas enregistré. Faites une capture d’écran du ticket.'; } g.disabled = false; }; }
    if (en) { s.title = 'Printer sound'; s.setAttribute('aria-label', s.title); } z.replaceWith(r); if (anime) imprimer(r); return r; }
  /** The ticket as a picture, drawn again line by line (1080 px wide): the QR code stays sharp whatever the phone */
  async function image(r, lien) {
    await document.fonts?.ready; const L = 1080, B = 84, corps = getComputedStyle(r.querySelector('.tkr-s') || r).fontFamily, c = document.createElement('canvas'), x = c.getContext('2d'), ops = []; let y = 90; const dit = q => (r.querySelector(q)?.innerText || '').replace(/\s+/g, ' ').trim();
    const texte = (t, police, h, couleur = '#182f26') => { if (!t) return; x.font = police; let l = ''; const poser = () => { const s = l, b = y; ops.push(() => { x.font = police; x.fillStyle = couleur; x.textAlign = 'center'; x.fillText(s, L / 2, b + h * .76); }); y += h; }; for (const m of t.split(' ')) { if (l && x.measureText(l + ' ' + m).width > L - 2 * B) { poser(); l = m; } else l = l ? l + ' ' + m : m; } poser(); };
    const trait = () => { y += 24; const b = y; ops.push(() => { x.strokeStyle = '#89958b'; x.lineWidth = 3; x.setLineDash([12, 10]); x.beginPath(); x.moveTo(B, b); x.lineTo(L - B, b); x.stroke(); }); y += 30; };
    { const [g, d] = [...r.querySelectorAll('.tk-i span')].map(e => e.innerText.toUpperCase()), b = y; ops.push(() => { x.font = '40px MBMono,monospace'; x.fillStyle = '#182f26'; x.textAlign = 'left'; x.fillText(g, B, b + 36); x.textAlign = 'right'; x.fillText(d, L - B, b + 36); }); y += 50; } trait();
    { const M = MBQR.matrice(lien), n = M.length + 8, p = Math.floor(560 / n), g = (L - n * p) / 2, b = y; ops.push(() => { x.fillStyle = '#fff'; x.fillRect(g, b, n * p, n * p); x.fillStyle = '#000'; M.forEach((l, j) => l.forEach((v, i) => { if (v) x.fillRect(g + (i + 4) * p, b + (j + 4) * p, p, p); })); }); y += n * p + 10; }
    texte(dit('.tkr-t'), '42px MBMono,monospace', 60); y += 8; texte(dit('.tkr-n'), '700 250px MBSerif,Georgia,serif', 250, '#093f2b'); texte(dit('.tkr-nom'), '700 84px MBSerif,Georgia,serif', 104, '#093f2b'); trait();
    r.querySelectorAll('.tkr-l>span').forEach(e => { texte(e.innerText.replace(/\s+/g, ' ').trim(), '600 44px ' + corps, 58); y += 12; }); trait();
    texte(dit('.tk-ville').toUpperCase(), '42px MBMono,monospace', 58); y += 16; { const t = dit('.tkr-p'); if (t) { const b = y; ops.push(() => { x.font = '700 46px ' + corps; const l = x.measureText(t).width + 100; x.fillStyle = '#093f2b'; x.beginPath(); x.roundRect ? x.roundRect((L - l) / 2, b, l, 88, 44) : x.rect((L - l) / 2, b, l, 88); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(t, L / 2, b + 60); }); y += 112; } }
    texte(dit('.tkr-s'), '500 38px ' + corps, 52, '#38503f'); trait(); texte('MamaBoon', '700 60px MBSerif,Georgia,serif', 80, '#093f2b'); y += 50;
    c.width = L; c.height = Math.ceil(y); x.fillStyle = '#fffefb'; x.fillRect(0, 0, L, c.height); ops.forEach(f => f()); return new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(new Error('image')), 'image/png')); }
  /** Saves it on the phone. iPhone and iPad: their own sheet, with « Save Image »; everywhere else: straight into the downloads. → what to tell the customer */
  async function enregistrer(r, o, lien, en) {
    const b = await image(r, lien), nom = `MamaBoon-${String(o.num || 'ticket').replace(/[^\w-]/g, '')}.png`, f = new File([b], nom, { type: 'image/png' }), pomme = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (pomme && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return en ? 'Show the QR code at the counter.' : 'Montrez le QR code à la caisse.'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return en ? 'Ticket saved. Show the QR code at the counter.' : 'Ticket enregistré. Montrez le QR code à la caisse.'; }
  return { html, court, imprimer, retrait, image, pret };
})();
