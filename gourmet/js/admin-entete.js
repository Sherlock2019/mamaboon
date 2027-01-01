/* MamaBoon admin › Site web › Menu du haut (owner, 1 Jan 2027, red box): the menu row of the site, in its order, with a picture of the row at the top of the page.
   Rules: server/entete.mjs; drawing on the site: js/v2.js (ENT). */
window.mbAdminEntete = async ({ $, $$, esc, api, cadre, dire, action }) => {
  let E = await api('v2/entete'), L = structuredClone(E.liste), change = false;
  const COUL = [['', 'Couleur habituelle'], ['sans', 'Sans couleur'], ['jaune', 'Jaune'], ['orange', 'Orange'], ['bleu', 'Bleu']], HABIT = { croisiere: 'orange', market: 'jaune', franchise: 'bleu' };
  const nom = x => x.nom || x.defaut || 'Nouveau lien', teinte = x => x.couleur === 'sans' ? '' : x.couleur || HABIT[x.id] || '';
  const vue = () => { const V = L.filter(x => x.allume !== false && !x.masque); $('#en-vue').innerHTML = V.map(x => `<span class="${teinte(x)}">${esc(nom(x))}</span>`).join('') || '<em>Aucun lien affiché</em>'; };
  const touche = () => { if (change) return; change = true; $('#en-etat').hidden = false; };
  const ligne = (x, i) => { const n = esc(nom(x)); return `<li data-i="${i}"${x.masque || x.allume === false ? ' class="off"' : ''}>
      <div class="en-dep"><button type="button" class="mg-dep" data-en="-1" title="Monter" aria-label="Monter ${n}"${i ? '' : ' disabled'}>↑</button><button type="button" class="mg-dep" data-en="1" title="Descendre" aria-label="Descendre ${n}"${i < L.length - 1 ? '' : ' disabled'}>↓</button></div>
      <label>Nom<input type="text" name="nom" maxlength="40" value="${esc(x.nom)}" placeholder="${esc(x.defaut || 'Nom du lien')}"></label>
      <label>En anglais<input type="text" name="en" maxlength="40" value="${esc(x.en)}" placeholder="${esc(x.defautEn || 'Name in English')}"></label>
      <label>Couleur<select name="couleur">${COUL.map(([v, t]) => `<option value="${v}"${v === x.couleur ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="bascule"><input type="checkbox" name="vu"${x.masque ? '' : ' checked'}> Afficher</label>
      ${x.url === undefined ? '' : `<label class="en-url">Adresse du lien<input type="text" name="url" maxlength="300" value="${esc(x.url)}" placeholder="https://… ou recettes.html"></label><button type="button" class="lien" data-enx>Retirer ce lien</button>`}
      ${x.allume === false ? `<small class="en-note">${x.id === 'market' ? 'Éteint dans Boon Market' : x.id === 'franchise' ? 'Éteint dans Franchise' : 'Menu en brouillon : pas encore publié'}</small>` : x.ou ? `<small class="en-note">${esc(x.ou)}</small>` : ''}</li>`; };
  const dessiner = () => { const y = scrollY;
    cadre(`<h1>Menu du haut</h1><section class="carte"><h2>Aperçu</h2><div class="en-vue" id="en-vue" aria-label="Aperçu du menu du haut"></div><p class="aide">Sur ordinateur, c’est la rangée sous le logo. Sur téléphone, les mêmes liens sont dans le menu ☰.</p></section>
      <section class="carte"><h2>Les liens</h2><p>Changez l’ordre, le nom ou la couleur, et décochez « Afficher » pour retirer un lien du menu. Sa page reste en ligne.</p><ol class="en-l">${L.map(ligne).join('')}</ol>
      <p><button type="button" class="tab-b" id="en-plus"${L.filter(x => x.url !== undefined).length >= E.max ? ' disabled' : ''}>+ Ajouter un lien</button></p>
      <p class="rang en-e"><button type="button" class="btn vert" id="en-ok">Enregistrer le menu du haut</button><b id="en-etat"${change ? '' : ' hidden'}>Modifications non enregistrées</b>${E.origine ? '' : '<button type="button" class="lien" id="en-def">Remettre le menu d’origine</button>'}</p></section>`); if (scrollY !== y) scrollTo({ top: y, behavior: 'instant' }); vue();
    const de = e => Number(e.target.closest('[data-i]').dataset.i);
    $$('.en-l input,.en-l select').forEach(x => { x.oninput = e => { const l = L[de(e)]; if (x.name === 'vu') { l.masque = !x.checked; x.closest('li').classList.toggle('off', l.masque || l.allume === false); } else l[x.name] = x.value; touche(); vue(); }; });
    $$('[data-en]').forEach(b => { b.onclick = e => { const i = de(e), d = Number(b.dataset.en), j = i + d; [L[i], L[j]] = [L[j], L[i]]; change = true; dessiner(); ($(`[data-i="${j}"] [data-en="${d}"]:not(:disabled)`) || $(`[data-i="${j}"] [data-en]:not(:disabled)`))?.focus({ preventScroll: true }); }; });
    $$('[data-enx]').forEach(b => { b.onclick = e => { const i = de(e); if (!confirm(`Retirer le lien « ${nom(L[i])} » ?`)) return; L.splice(i, 1); change = true; dessiner(); }; });
    $('#en-plus').onclick = () => { L.push({ id: 'l-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nom: '', en: '', couleur: '', masque: false, url: '', allume: true }); change = true; dessiner(); $(`[data-i="${L.length - 1}"] [name=nom]`).focus(); };
    const garder = (liste, mot) => action(async () => { E = await api('v2/entete', { liste }); L = structuredClone(E.liste); change = false; dessiner(); dire(mot); });
    $('#en-ok').onclick = () => garder(L.map(({ id, nom, en, couleur, masque, url }) => ({ id, nom, en, couleur, masque, ...(url === undefined ? {} : { url }) })), 'Menu du haut enregistré : il est en ligne.')();
    if ($('#en-def')) $('#en-def').onclick = () => { if (confirm('Remettre l’ordre, les noms et les couleurs d’origine ? Vos liens ajoutés seront retirés.')) garder([], 'Menu d’origine remis en ligne.')(); }; };
  dessiner();
};
