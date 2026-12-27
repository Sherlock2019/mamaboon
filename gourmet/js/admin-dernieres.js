/* MamaBoon admin › Site web › Site: the switch of the last orders card (owner, 26 Dec 2026), mockup orders or real ones. Rules: server/dernieres.mjs.
   Called by js/admin-carrousel.js each time it draws the tab; saved at once, apart from the carousels. */
window.mbAdminDernieres = (() => {
  let E = null;
  const MOT = { instant: 'vient de commander', jour: 'a commandé aujourd’hui', hier: 'a commandé hier', semaine: 'a commandé cette semaine' };
  return async ({ $, esc, api, dire, action }) => {
    const h = $('.carte'); if (!h || $('#der')) return; const z = document.createElement('section'); z.className = 'carte'; z.id = 'der'; z.style.marginBottom = '18px'; h.before(z);
    const dessiner = () => { z.innerHTML = `<h2>Dernières commandes sur l’accueil</h2>
      <p class="${E.reel && E.montre ? 'ok' : ''}" role="status">${!E.montre ? 'La carte est <b>cachée</b> sur l’accueil.' : E.reel ? 'En ligne maintenant : <b>vraies commandes</b>.' : 'En ligne maintenant : <b>commandes d’exemple</b>, inventées, sur les adresses de test seulement.'}</p>
      <p class="rang"><button type="button" class="btn ${E.reel ? '' : 'lime'}" id="der-b">${E.reel ? 'Revenir aux exemples' : 'Passer aux vraies commandes'}</button></p>
      <label class="bascule"><input type="checkbox" id="der-m"${E.montre ? ' checked' : ''}> Afficher la carte sur l’accueil</label>
      <p class="aide">À activer à l’ouverture du site. Sur votre vrai domaine (mamaboon.com, mamaboon.fr), les vraies commandes s’affichent d’office, jamais les exemples. Vos clients voient le plat et la boutique, jamais un nom, un montant ou un numéro. Commandes d’essai, annulées ou non payées en ligne, et alcool : jamais affichés.${E.reel && !E.nb ? ' <b>Aucune vraie commande depuis ' + E.heures + ' heures : la carte est cachée.</b>' : ''}</p>
      ${E.nb ? `<details><summary>${E.reel ? 'Affichées' : 'Seraient affichées'} : ${E.nb} commande${E.nb > 1 ? 's' : ''} des ${E.heures} dernières heures</summary><ul>${E.liste.map(x => `<li>Un client ${MOT[x.quand]} <b>${esc(x.plat)}</b> à ${esc(x.ville)}</li>`).join('')}</ul></details>` : E.reel ? '' : '<p class="aide">Aucune vraie commande ces ' + E.heures + ' dernières heures : la carte serait cachée jusqu’à la première.</p>'}`;
      $('#der-m').onchange = action(async () => { E = await api('v2/dernieres', { montre: $('#der-m').checked }); dessiner(); dire(E.montre ? 'La carte est affichée sur l’accueil.' : 'La carte est cachée.'); });
      $('#der-b').onclick = action(async () => { E = await api('v2/dernieres', { reel: !E.reel }); dessiner(); dire(E.reel ? 'La carte montre les vraies commandes.' : 'La carte montre les exemples.'); }); };
    if (E) dessiner(); try { E = await api('v2/dernieres'); if (z.isConnected) dessiner(); } catch (x) { if (z.isConnected && !E) z.innerHTML = `<h2>Dernières commandes sur l’accueil</h2><p class="aide">${esc(x.message)}</p>`; } };
})();
