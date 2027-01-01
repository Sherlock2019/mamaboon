/* MamaBoon admin › Site web › Site: « Nos best sellers », the rolling strip of the home page (owner, 1 Jan 2027). Dishes, pictures and videos in one list, in the order of the page.
   Called by js/admin-carrousel.js each time it draws the tab: what is not saved yet stays here (L). Rules: server/bande.mjs; drawing on the site: js/v2.js. */
window.mbAdminBande = (() => {
  let E = null, L = [], change = false, occupe = false;
  return async ({ $, esc, api, dire, action, envoyerPhoto }) => {
    const apres = $('#car-ok')?.closest('section') || $('#ms-f') || $('main h1, h1'); /* under « Carrousel du bas » (owner, 1 Jan 2027, red box) */ if (!apres || $('#bs-f')) return; const z = document.createElement('section'); z.className = 'carte'; z.id = 'bs-f'; apres.after(z);
    const nomT = id => (E.themes.find(t => t.id === id) || {}).nom, recu = m => { change = true; dessiner(); dire(m + ' Cliquez sur « Enregistrer Nos best sellers » pour mettre en ligne.'); };
    const { envoyerVideo, couverture } = window.mbEnvoiVideo({ dire, envoyerPhoto }, () => E, () => null);
    /* wider than high = two places on a computer */
    const enLargeur = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth > i.naturalHeight * 1.15); i.onerror = () => ok(true); i.src = src; });
    const charger = async (f, type) => { if (occupe) throw new Error('Un envoi est déjà en cours.'); occupe = true; try {
      if (type === 'image') { dire('Envoi de l’image…'); const src = await envoyerPhoto(f, 1600); return { src, affiche: '', large: await enLargeur(src) }; }
      const src = await envoyerVideo(f), { affiche } = await couverture(src); return { src, affiche, large: affiche ? await enLargeur(affiche) : true }; } finally { occupe = false; } };
    const boutons = (i, nom) => `<button type="button" class="tab-b" data-bs="-1" aria-label="Monter ${esc(nom)}"${i ? '' : ' disabled'}>↑ Monter</button><button type="button" class="tab-b" data-bs="1" aria-label="Descendre ${esc(nom)}"${i < L.length - 1 ? '' : ' disabled'}>↓ Descendre</button>`;
    const ligne = (x, i) => { if (x.type === 'plat') { const p = E.plats.find(p => p.id === x.id) || { nom: x.id }; return `<li class="bs-p" data-i="${i}">${p.photo ? `<img alt="" src="${esc(p.photo)}" width="64" height="48">` : ''}<b>${i + 1}. ${esc(p.nom)}</b><div class="car-b">${boutons(i, p.nom)}</div></li>`; }
      const im = x.type === 'image', la = x.quand === 'toujours' || x.quand === E.theme, nom = `${im ? 'Image' : 'Vidéo'} ${i + 1}`;
      return `<li class="bs-d" data-i="${i}"><div class="car-v">${im ? `<img alt="" src="${esc(x.src)}">` : `<video controls muted playsinline preload="metadata" src="${esc(x.src)}"${x.affiche ? ` poster="${esc(x.affiche)}"` : ''}></video>`}</div>
        <div class="car-c"><p><b>${i + 1}. ${im ? 'Image' : 'Vidéo'}</b> <span class="pastille ${!change && x.actif && la ? 'payee' : ''}">${change ? 'À enregistrer' : !x.actif ? 'Éteinte' : la ? 'En ligne' : `Attend : ${esc(nomT(x.quand))}`}</span></p>
          <label>Titre affiché (facultatif)<input type="text" name="titre" maxlength="60" value="${esc(x.titre)}"></label>
          <label>Quand l’afficher ?<select name="quand"><option value="toujours">Toujours</option>${E.themes.map(t => `<option value="${t.id}"${t.id === x.quand ? ' selected' : ''}>Pendant le thème ${esc(t.nom)}</option>`).join('')}</select></label>
          <label>Bouton « Commander » : mène à<select name="vers"><option value="">Pas de bouton</option>${[...E.rubriques, { id: 'la-carte', nom: 'Toute la carte' }].map(r => `<option value="${esc(r.id)}"${r.id === x.vers ? ' selected' : ''}>${esc(r.nom)}</option>`).join('')}</select></label>
          ${x.vers ? `<label>Place du bouton, en bas<select name="pos">${[['droite', 'À droite'], ['centre', 'Au centre'], ['gauche', 'À gauche']].map(([v, t]) => `<option value="${v}"${v === x.pos ? ' selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
          <label class="bascule"><input type="checkbox" name="large"${x.large ? ' checked' : ''}> Sur deux places (image en largeur)</label>
          <label class="bascule"><input type="checkbox" name="actif"${x.actif ? ' checked' : ''}> ${im ? 'Afficher cette image' : 'Afficher cette vidéo'}</label>
          <div class="car-b"><label class="tab-b">${im ? 'Changer l’image' : 'Changer la vidéo'}<input type="file" class="vh" data-bsf accept="${im ? 'image/jpeg,image/png,image/webp' : 'video/mp4,video/quicktime'}"></label>${boutons(i, nom)}<button type="button" class="tab-b" data-bsx>Retirer</button></div></div></li>`; };
    const dessiner = () => { const y = scrollY, plein = L.filter(x => x.type !== 'plat').length >= E.max;
      z.innerHTML = `<h2>Carrousel Nos best sellers</h2><p>La bande qui défile toute seule sous « Commander maintenant ». Glissez-y vos images et vos vidéos entre les plats, dans l’ordre que vous voulez.</p>
        <ol class="car-l">${L.map(ligne).join('')}</ol>
        <div class="car-b"><label class="tab-b${plein ? ' car-non' : ''}">+ Ajouter une image<input type="file" class="vh" id="bs-img" accept="image/jpeg,image/png,image/webp"${plein ? ' disabled' : ''}></label><label class="tab-b${plein ? ' car-non' : ''}">+ Ajouter une vidéo<input type="file" class="vh" id="bs-mp4" accept="video/mp4,video/quicktime"${plein ? ' disabled' : ''}></label></div>
        <p class="aide">${E.max} images et vidéos au maximum. Rien n’est coupé : une image en largeur prend deux places, une image en hauteur une seule. Les vidéos (MP4 H.264) tournent sans le son, avec un bouton pour l’activer. Les plats se choisissent dans « Version du site », Meilleures ventes sur l’accueil.</p>
        <p class="rang car-e"><button type="button" class="btn lime" id="bs-ok">Enregistrer Nos best sellers</button>${change ? '<b>Modifications non enregistrées</b>' : ''}</p>`; if (scrollY !== y) scrollTo(0, y);
      const de = e => Number(e.target.closest('[data-i]').dataset.i);
      z.querySelectorAll('.bs-d input:not([type=file]),.bs-d select').forEach(x => { x.onchange = e => { L[de(e)][x.name] = x.type === 'checkbox' ? x.checked : x.value; if (!change || x.name === 'vers') { change = true; dessiner(); } }; });
      z.querySelectorAll('[data-bs]').forEach(b => { b.onclick = e => { const i = de(e), j = i + Number(b.dataset.bs); [L[i], L[j]] = [L[j], L[i]]; change = true; dessiner(); const s = `[data-i="${j}"] [data-bs="${b.dataset.bs}"]`; (z.querySelector(s + ':not(:disabled)') || z.querySelector(`[data-i="${j}"] [data-bs]:not(:disabled)`))?.focus(); }; });
      z.querySelectorAll('[data-bsx]').forEach(b => { b.onclick = e => { const i = de(e); if (!confirm('Retirer cet élément de Nos best sellers ?')) return; L.splice(i, 1); change = true; dessiner(); }; });
      z.querySelectorAll('[data-bsf]').forEach(x => { x.onchange = action(async () => { const f = x.files[0], d = L[Number(x.closest('[data-i]').dataset.i)]; if (!f) return; Object.assign(d, await charger(f, d.type)); recu(d.type === 'image' ? 'Image reçue.' : 'Vidéo reçue.'); }); });
      for (const [id, type] of [['#bs-img', 'image'], ['#bs-mp4', 'video']]) z.querySelector(id).onchange = action(async () => { const f = z.querySelector(id).files[0]; if (!f) return; const n = await charger(f, type); L.splice(Math.min(1, L.length), 0, { id: 'b-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, titre: '', quand: 'toujours', actif: true, ...n }); recu(type === 'image' ? 'Image reçue.' : 'Vidéo reçue.'); });
      z.querySelector('#bs-ok').onclick = action(async () => { if (occupe) throw new Error('Attendez la fin de l’envoi.'); E = await api('v2/bande', { liste: L }); L = structuredClone(E.liste); change = false; dessiner(); dire('Nos best sellers : c’est en ligne.'); }); };
    if (E) dessiner();
    try { const n = await api('v2/bande'); if (change || occupe) return; E = n; L = structuredClone(E.liste); if (z.isConnected) dessiner(); } catch (x) { if (z.isConnected && !E) z.innerHTML = `<h2>Nos best sellers</h2><p class="aide">${esc(x.message)}</p>`; } };
})();
