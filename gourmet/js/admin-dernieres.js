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
      <p style="margin:18px 0 0"><b>Présentation</b></p><div class="der-ch" role="group" aria-label="Présentation">
        <button type="button" class="der-s" data-der="ticket" aria-pressed="${E.style !== 'carte'}"><span class="der-v" id="der-tk"></span><b>Imprimante à tickets</b><small>Chaque commande s’imprime. Sur téléphone : version compacte.</small></button>
        <button type="button" class="der-s" data-der="carte" aria-pressed="${E.style === 'carte'}"><span class="der-v"><span class="der-c"><img src="/assets/traiteur/banhmi-hoian.webp" alt=""><span>Inès a commandé<b>Bánh mì Hoï An</b>à Antibes</span></span></span><b>Carte verte</b><small>Une petite carte, une commande après l’autre.</small></button></div>
      <label class="bascule"><input type="checkbox" id="der-m"${E.montre ? ' checked' : ''}> Afficher la carte sur l’accueil</label>
      <p class="aide">À activer à l’ouverture du site. Sur votre vrai domaine (mamaboon.com, mamaboon.fr), les vraies commandes s’affichent d’office, jamais les exemples. Vos clients voient le plat et la boutique, jamais un nom, un montant ou un numéro. Commandes d’essai, annulées ou non payées en ligne, et alcool : jamais affichés.${E.reel && !E.nb ? ' <b>Aucune vraie commande depuis ' + E.heures + ' heures : la carte est cachée.</b>' : ''}</p>
      ${E.nb ? `<details><summary>${E.reel ? 'Affichées' : 'Seraient affichées'} : ${E.nb} commande${E.nb > 1 ? 's' : ''} des ${E.heures} dernières heures</summary><ul>${E.liste.map(x => `<li>Un client ${MOT[x.quand]} <b>${esc(x.plat)}</b> à ${esc(x.ville)}</li>`).join('')}</ul></details>` : E.reel ? '' : '<p class="aide">Aucune vraie commande ces ' + E.heures + ' dernières heures : la carte serait cachée jusqu’à la première.</p>'}`;
      $('#der-m').onchange = action(async () => { E = await api('v2/dernieres', { montre: $('#der-m').checked }); dessiner(); dire(E.montre ? 'La carte est affichée sur l’accueil.' : 'La carte est cachée.'); });
      $('#der-b').onclick = action(async () => { E = await api('v2/dernieres', { reel: !E.reel }); dessiner(); dire(E.reel ? 'La carte montre les vraies commandes.' : 'La carte montre les exemples.'); });
      z.querySelectorAll('[data-der]').forEach(b => { b.onclick = action(async () => { E = await api('v2/dernieres', { style: b.dataset.der }); dessiner(); dire(E.style === 'carte' ? 'L’accueil montre la carte verte.' : 'L’accueil montre l’imprimante à tickets.'); }); }); apercu(); };
    /* the printer prints its example once when the page opens, then each time the hand comes on it */
    const outil = () => window.MBTicket ? Promise.resolve() : new Promise((ok, non) => { const s = document.createElement('script'); s.src = '/js/ticket.js'; s.onload = ok; s.onerror = non; document.head.append(s); });
    const apercu = async () => { try { await outil(); } catch { return; } const p = $('#der-tk'); if (!p) return; p.innerHTML = MBTicket.html(MBTicket.court(), { son: false }); const q = (s, x) => { p.querySelector(s).textContent = x; };
      q('.tk-n', 'Ticket N° 042'); q('.tk-h', '13:57'); q('.tk-q', 'Inès a commandé'); q('.tk-d', 'Bánh mì Hoï An'); q('.tk-ville', 'Antibes'); p.querySelector('.tk-img').src = '/assets/ticket/banhmi.webp'; MBTicket.imprimer(p); p.onpointerenter = () => MBTicket.imprimer(p); };
    if (E) dessiner(); try { E = await api('v2/dernieres'); if (z.isConnected) dessiner(); } catch (x) { if (z.isConnected && !E) z.innerHTML = `<h2>Dernières commandes sur l’accueil</h2><p class="aide">${esc(x.message)}</p>`; } };
})();
