/* MamaBoon admin: « Allergènes et viandes » (founder's request, 25 Dec 2026): what the law asks to show on each dish. One page, one save.
   The server checks everything again (server/legal.mjs). */
window.mbAdminFiches = async A => {
  const { $, $$, esc, api, cadre, dire, action } = A; let E = await api('v2/fiches').catch(x => { cadre('<h1>Allergènes et viandes</h1>'); dire(x.message, false); return null; }); if (!E) return;
  const ligne = p => `<li class="fl" data-id="${esc(p.id)}"><h3>${esc(p.nom)} ${p.viande && !p.origine ? '<span class="pastille">Origine à compléter</span>' : ''}${p.verifie ? '<span class="pastille payee">Vérifié</span>' : '<span class="pastille">À vérifier</span>'}</h3>
      <div class="fl-a" role="group" aria-label="Allergènes, ${esc(p.nom)}">${E.liste.map(a => `<label><input type="checkbox" data-a="${esc(a)}"${p.allergenes.includes(a) ? ' checked' : ''}> ${esc(a)}</label>`).join('')}</div>
      <div class="rang">${p.viande || p.origine ? `<label class="fl-o">Origine de la viande<input data-o maxlength="120" value="${esc(p.origine)}" placeholder="Porc : né, élevé et abattu en France"></label>` : ''}<label class="rang"><input type="checkbox" data-al${p.alcool ? ' checked' : ''}> <span>Contient de l’alcool</span></label><label class="rang"><input type="checkbox" data-v${p.verifie ? ' checked' : ''}> <span>Allergènes vérifiés avec la recette</span></label></div></li>`;
  const lire = l => ({ allergenes: [...l.querySelectorAll('[data-a]:checked')].map(i => i.dataset.a), origine: l.querySelector('[data-o]')?.value || '', alcool: l.querySelector('[data-al]').checked, verifie: l.querySelector('[data-v]').checked });
  const dessiner = () => {
    const G = [...new Set(E.plats.map(p => p.groupe))], sans = E.plats.filter(p => p.viande && !p.origine).length, av = E.plats.filter(p => !p.verifie).length;
    cadre(`<h1>Allergènes et viandes</h1><p>Ces informations s’affichent sur la fiche de chaque plat. ${sans ? `<b>${sans} plat${sans > 1 ? 's' : ''} avec viande sans origine.</b> ` : 'Toutes les viandes ont une origine. '}${av ? `<b>${av} plat${av > 1 ? 's' : ''} à vérifier.</b>` : 'Tous les plats sont vérifiés.'}</p>
      <p class="aide">Origine : pays de naissance, d’élevage et d’abattage pour le bœuf ; pays d’élevage et d’abattage pour le porc, l’agneau et la volaille. Tant qu’elle manque, le site écrit « à demander en boutique ». Un plat avec alcool demande au client de confirmer ses 18 ans.</p>
      <form id="fl">${G.map(g => `<section class="carte"><h2>${esc(g)}</h2><ul class="fl-l">${E.plats.filter(p => p.groupe === g).map(ligne).join('')}</ul></section>`).join('')}<div class="rang fl-fin"><button>Enregistrer</button><span id="fl-n" role="status"></span></div></form>`);
    const avant = Object.fromEntries($$('.fl').map(l => [l.dataset.id, JSON.stringify(lire(l))])), change = () => $$('.fl').filter(l => JSON.stringify(lire(l)) !== avant[l.dataset.id]);
    $('#fl').oninput = () => { const n = change().length; $('#fl-n').textContent = n ? `${n} plat${n > 1 ? 's' : ''} modifié${n > 1 ? 's' : ''}, à enregistrer` : ''; };
    $('#fl').onsubmit = action(async e => { e.preventDefault(); const l = change(); if (!l.length) return dire('Aucun changement.'); E = await api('v2/fiches', { fiches: Object.fromEntries(l.map(x => [x.dataset.id, lire(x)])) }); dessiner(); dire(`${l.length} fiche${l.length > 1 ? 's' : ''} enregistrée${l.length > 1 ? 's' : ''}. Le site est à jour.`); }); };
  dessiner();
};
