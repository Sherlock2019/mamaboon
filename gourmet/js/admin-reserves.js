/* MamaBoon admin › Cuisine & stock, « Ingrédients réservés » (owner, 31 Dec 2026): what is on the shelf, what the open orders of every channel already need, what is free.
   Server: server/remise.mjs (reserves). */
window.mbAdminReserves = async ({ zone, estAdmin, esc, api, action, dire }) => {
  let E; try { E = await api('ingredients-reserves'); } catch (x) { zone.innerHTML = x.code === 403 ? '' : `<p class="ko">${esc(x.message)}</p>`; return; }
  const n = x => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
  const dessiner = () => { zone.innerHTML = `<section class="carte"><h2>Ingrédients réservés</h2><p class="aide">Une commande réserve ses ingrédients dès qu’elle est passée, sur le site, à la borne ou à la caisse. Libre : ce qu’il reste pour les prochaines commandes.</p>
      ${E.suivi ? E.boutiques.map(b => `<h3>${esc(b.nom)}</h3>${b.lignes.length ? `<div style="overflow-x:auto"><table class="frais"><thead><tr><th>Ingrédient</th><th>En stock</th><th>Réservé</th><th>Libre</th></tr></thead><tbody>${b.lignes.map(l => `<tr><td>${esc(l.nom)}</td><td>${n(l.la)} ${esc(l.unite)}</td><td>${n(l.promis)} ${esc(l.unite)}</td><td${l.libre < 0 ? ' class="ko"' : ''}>${n(l.libre)} ${esc(l.unite)}</td></tr>`).join('')}</tbody></table></div>` : '<p>Aucun ingrédient réservé en ce moment.</p>'}`).join('') : '<p>Le suivi commence quand la déduction par la cuisine est ouverte, avec vos vraies recettes.</p>'}
      ${estAdmin ? `<label class="rang"><input type="checkbox" id="rs-a"${E.actif ? ' checked' : ''}> <span>Refuser une commande quand les ingrédients libres ne suffisent pas</span></label>` : ''}</section>`;
    const a = zone.querySelector('#rs-a'); if (a) a.onchange = action(async () => { E = await api('ingredients-reserves', { actif: a.checked }); dessiner(); dire(E.actif ? 'Les commandes sont limitées aux ingrédients libres.' : 'Les ingrédients ne bloquent plus les commandes.'); }); };
  dessiner();
};
