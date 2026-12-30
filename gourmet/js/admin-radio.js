/* MamaBoon admin › Site web › Site: the look of the radio (owner, 30 Dec 2026). Called by js/admin-carrousel.js each time it draws the tab; saved at once.
   Colours and layout: end of css/site.css. The three pictures are photos of the real thing (assets/radio-apercu-*.webp). */
window.mbAdminRadio = (() => {
  let E = null; const L = [['bois', 'Vintage en bois'], ['cassette', 'Radio-cassette'], ['bleu', 'Bleu']];
  return async ({ $, esc, api, dire, action }) => {
    const h = $('.carte'); if (!h || $('#rad')) return; const z = document.createElement('section'); z.className = 'carte'; z.id = 'rad'; z.style.marginBottom = '18px'; h.before(z);
    const dessiner = () => { z.innerHTML = `<h2>Radio du site</h2><p>Choisissez son modèle : le changement est visible tout de suite sur le site.</p><div class="rad-l">${L.map(([k, n]) => `<label><input type="radio" name="rad" value="${k}"${E.design === k ? ' checked' : ''}><img src="assets/radio-apercu-${k}.webp" alt=""><b>${n}</b></label>`).join('')}</div><p class="aide">Sur un écran très large, la radio entière est dans l’en-tête vert. Ailleurs (écran d’ordinateur courant, téléphone), la place manque : elle garde sa ligne et prend les couleurs du modèle.</p>`;
      z.querySelectorAll('[name=rad]').forEach(x => { x.onchange = action(async () => { E = await api('v2/radio', { design: x.value }); dessiner(); z.querySelector('[name=rad]:checked').focus(); dire(`Radio « ${L.find(y => y[0] === E.design)[1]} » en ligne.`); }); }); };
    if (E) dessiner(); try { E = await api('v2/radio'); if (z.isConnected) dessiner(); } catch (x) { if (z.isConnected && !E) z.innerHTML = `<h2>Radio du site</h2><p class="aide">${esc(x.message)}</p>`; } };
})();
