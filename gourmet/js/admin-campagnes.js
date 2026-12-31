/* MamaBoon admin › MamaBoon Club, « E-mails automatiques » (owner, 31 Dec 2026): birthday gift and win-back offer. Server: server/campagnes.mjs. */
window.mbAdminCampagnes = async ({ zone, esc, api, action, dire, euro, admin }) => {
  let E; try { E = await api('club/campagnes'); } catch (x) { zone.innerHTML = `<p class="ko">${esc(x.message)}</p>`; return; }
  const T = { anniversaire: ['Cadeau d’anniversaire', 'Part le jour de l’anniversaire, si le client a donné sa date de naissance.'], relance: ['Offre de retour', 'Part après une longue absence. Un seul message, puis plus rien tant que le client n’a pas recommandé.'] };
  const champ = (k, n, t, v, min, max) => `<label style="display:grid;gap:4px">${t}<input type="number" min="${min}" max="${max}" step="${n === 'pct' ? '0.5' : '1'}" data-c="${k}" data-n="${n}" value="${v}"${admin ? '' : ' disabled'}></label>`;
  const dessiner = () => {
    zone.innerHTML = `<h2>E-mails automatiques</h2><p class="aide">Envoyés entre 10 h et 19 h, seulement aux membres qui ont coché « Recevoir mes offres » dans leur compte. La remise s’applique toute seule quand le membre commande connecté. Elle ne s’ajoute pas au bonus membre : le plus avantageux des deux compte.</p>
      <p><b>${E.accord}</b> membre(s) sur ${E.membres} ont accepté.${E.courriel ? '' : ' <b class="ko">L’envoi d’e-mails n’est pas configuré sur le serveur : rien ne part.</b>'}</p>
      ${Object.entries(E.regles).map(([k, r]) => { const b = E.bilan[k]; return `<div class="carte" data-camp="${k}"><h3>${T[k][0]}</h3><p class="aide">${T[k][1]}</p><div class="rang" style="align-items:end;gap:16px"><label class="rang"><input type="checkbox" data-c="${k}" data-n="actif"${r.actif ? ' checked' : ''}${admin ? '' : ' disabled'}> <span>En marche</span></label>${k === 'relance' ? champ(k, 'jours', 'Après combien de jours d’absence', r.jours, 14, 365) : ''}${champ(k, 'pct', 'Remise, en %', r.pct, 1, 50)}${champ(k, 'valable', 'Valable combien de jours', r.valable, 1, 90)}</div><p>${b.envoyes} envoyé(s), ${b.utilises} utilisé(s), ${euro(b.ca / 100)} de commandes, ${euro(b.remise / 100)} de remise.</p></div>`; }).join('')}
      ${E.retenus && E.retenus.commande + E.retenus.desabonne ? `<p>Messages arrêtés juste avant l’envoi : ${E.retenus.commande} client(s) venaient de commander, ${E.retenus.desabonne} s’étaient désabonné(s).</p>` : ''}
      ${admin ? '<p class="rang"><button type="button" class="btn vert" id="cp-ok">Enregistrer les e-mails</button></p>' : ''}`;
    if (admin) zone.querySelector('#cp-ok').onclick = action(async () => { const R = {}; zone.querySelectorAll('[data-c]').forEach(i => { (R[i.dataset.c] ||= {})[i.dataset.n] = i.type === 'checkbox' ? i.checked : i.value === '' ? null : Number(i.value); }); E = await api('club/campagnes', R); dessiner(); dire('E-mails automatiques enregistrés.'); });
  };
  dessiner();
};
