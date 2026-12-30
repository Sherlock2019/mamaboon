/* The ticket printer (owner's own design, MamaBoon-Tickets.html, 30 Dec 2026): a green and copper printer, the paper comes out step by step.
   Shared by the home page (js/dernieres.js), the admin preview (js/admin-dernieres.js) and the printer app (js/tickets.js). Styles: css/ticket.css.
   MBTicket.html(paper, { son }) = the markup; MBTicket.imprimer(element) = the animation; MBTicket.court(...) = the short paper of an order. */
window.MBTicket = (() => {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/css/ticket.css';
  const pret = new Promise(ok => { css.onload = css.onerror = ok; }); document.head.append(css);
  const CALME = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const LIEU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.700"/></svg>';
  const HP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5Z"/><path class="tk-muet" d="m16 9 6 6m0-6-6 6"/><path class="tk-ondes" d="M15 8q4 4 0 8m3-11q7 7 0 14"/></svg>';
  /** paper: HTML already escaped by the caller */
  const html = (papier, { son = true } = {}) => `<div class="tk"><div class="tk-v"><div class="tk-f"><div class="tk-p">${papier}</div></div></div><div class="tk-m"><div class="tk-couvercle"></div><div class="tk-fente"></div><div class="tk-cuivre"></div><span class="tk-led"></span><div class="tk-logo" role="img" aria-label="MamaBoon"></div>${son ? `<button type="button" class="tk-son" aria-pressed="false" aria-label="Son de l’imprimante" title="Son de l’imprimante">${HP}</button>` : ''}</div></div>`;
  /** the short paper: number and time, picture, who, dish, shop */
  const court = () => `<div class="tk-i"><span class="tk-n"></span><span class="tk-h"></span></div><img class="tk-img" alt=""><div class="tk-q"></div><div class="tk-d"></div><div class="tk-o">${LIEU}<span class="tk-ville"></span><span class="tk-age"></span></div><div class="tk-code" aria-hidden="true"></div>`;
  /* the noise of the printer: off until someone presses the button of the machine */
  let ctx = null, actif = false;
  function tic(n) {
    if (!ctx || !actif) return; const l = Math.ceil(.03 * ctx.sampleRate), b = ctx.createBuffer(1, l, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < l; i++) d[i] = ((Math.random() - .5) * .22 + .1 * Math.sin(2 * Math.PI * 850 * i / ctx.sampleRate)) * Math.exp(-4 * i / l);
    for (let j = 0; j < n; j++) { const a = ctx.createBufferSource(); a.buffer = b; a.connect(ctx.destination); a.start(ctx.currentTime + .028 * j + (j >= 11 ? .085 : 0) + (j >= 22 ? .075 : 0)); } }
  document.addEventListener('click', async e => { const b = e.target.closest?.('.tk-son'); if (!b || !window.AudioContext) return; ctx ??= new AudioContext(); await ctx.resume(); actif = !actif;
    document.querySelectorAll('.tk-son').forEach(x => x.setAttribute('aria-pressed', String(actif))); if (actif) tic(3); else ctx.suspend(); });
  /** The paper comes out in three goes, the green light blinks. On the slim version it comes out sideways. ecrire: called once the old paper is gone */
  async function imprimer(e, ecrire) {
    const tk = e.closest?.('.tk') || e.querySelector('.tk'), f = tk?.querySelector('.tk-f'); if (!f) return ecrire?.(); const cote = tk.classList.contains('tk-mini');
    f.getAnimations().forEach(a => a.cancel()); if (CALME) return ecrire?.();
    if (ecrire) { await f.animate([{ transform: 'none', opacity: 1 }, { transform: cote ? 'translateX(26%)' : 'translateY(-26%) rotate(-3deg)', opacity: 0 }], { duration: 240, easing: 'ease-in' }).finished.catch(() => { /* cancelled */ }); ecrire(); }
    tk.classList.add('tk-marche'); tic(31); const pas = (offset, n) => ({ offset, transform: cote ? `translateX(${-n}%)` : `translateY(${n}%)`, easing: 'steps(10,end)' });
    await f.animate([pas(0, 100), pas(.31, 66), pas(.39, 66), pas(.66, 30), pas(.73, 30), pas(.97, 0), pas(1, 0)], { duration: 1070 }).finished.catch(() => { /* cancelled */ }); tk.classList.remove('tk-marche'); }
  return { html, court, imprimer, pret };
})();
