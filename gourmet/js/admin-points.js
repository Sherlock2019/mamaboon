/* MamaBoon admin: « Points de vente et marque » (founder's request, 25 Dec 2026): name and logo; each shop shown or hidden, its hours, public
   holidays, closures, and its three order modes. The server checks everything again (server/enseigne.mjs). */
window.mbAdminPoints = async A => {
  const { $, $$, esc, api, cadre, dire, action } = A, J = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Jeu'], [5, 'Ven'], [6, 'Sam'], [0, 'Dim']];
  let E = await api('v2/enseigne').catch(x => { cadre('<h1>Points de vente et marque</h1>'); dire(x.message, false); return null; }); if (!E) return;
  let logo = E.logoPerso ? E.logo : '';
  const auj = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), fr = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  const prochains = E.feries.filter(f => f.date >= auj).slice(0, 11), coche = (k, v, t, aide = '') => `<label class="rang"><input type="checkbox" data-k="${k}"${v ? ' checked' : ''}> <span>${t}${aide ? ` <small>${aide}</small>` : ''}</span></label>`;
  const plage = ([a, z] = ['', '']) => `<div class="rang" data-plage><label>De<input type="time" step="900" required value="${a}"></label><label>À<input type="time" step="900" required value="${z}"></label><button type="button" data-moins>Retirer</button></div>`;
  const carte = ([b, p]) => `<form class="carte pv" data-point="${b}"><h2>${esc(p.nom)} <span class="pastille ${p.actif ? 'payee' : ''}">${p.actif ? 'Visible sur le site' : 'Masquée'}</span></h2><p>${esc(p.adresse)}. ${esc(p.texte)}.</p>
      ${coche('actif', p.actif, 'Boutique visible sur le site', 'Masquée : elle disparaît du site et ne prend plus de commande en ligne. Sa caisse et sa cuisine continuent de marcher.')}
      <h3>Modes de commande</h3>${coche('retrait', p.retrait, 'Click & collect')}${coche('surPlace', p.surPlace, 'Sur place')}${coche('livraison', p.livraison, 'Livraison')}
      <h3>Horaires d’ouverture</h3><div class="rang">${J.map(([k, t]) => `<label class="rang"><input type="checkbox" data-j="${k}"${p.jours.includes(k) ? ' checked' : ''}> <span>${t}</span></label>`).join('')}</div><div data-plages>${p.heures.map(plage).join('')}</div><div class="rang"><button type="button" data-plus>Ajouter une plage</button></div><p class="aide">Les mêmes heures valent pour tous les jours cochés, au quart d’heure. La dernière heure est le dernier retrait possible.</p>
      <h3>Jours fériés fermés</h3><div class="grille">${prochains.map(f => `<label class="rang"><input type="checkbox" data-f="${f.id}"${p.feries.includes(f.id) ? ' checked' : ''}> <span>${esc(f.nom)} <small>${fr(f.date)}</small></span></label>`).join('')}</div><div class="rang"><button type="button" data-tous="1">Tous fermés</button><button type="button" data-tous="">Tous ouverts</button></div><p class="aide">Le choix vaut chaque année : les dates sont calculées.</p>
      <h3>Fermetures exceptionnelles</h3><div class="rang"><input type="date" data-date min="${auj}" aria-label="Date de fermeture"><button type="button" data-ferme>Ajouter</button></div><ul data-fermes>${p.fermetures.map(ligne).join('')}</ul>
      <div class="rang pv-fin"><button>Enregistrer ${esc(p.nom)}</button></div></form>`;
  function ligne(d) { return `<li data-d="${esc(d)}">${fr(d)} <button type="button" class="lien" data-oter>Retirer</button></li>`; }
  const dessiner = () => {
    cadre(`<h1>Points de vente et marque</h1>
      <form class="carte pv" id="ens"><h2>Marque</h2><label>Nom de l’enseigne<input name="nom" required minlength="2" maxlength="40" value="${esc(E.nom)}"></label>
        <p>Logo actuel, visible sur le site, les applis et l’administration :</p><p><img id="ens-l" src="${esc(logo || E.logo)}" alt="Logo" style="max-width:260px;max-height:170px;background:#032F17;padding:12px;border-radius:12px"></p>
        <label>Choisir un autre logo (JPG, PNG ou WebP)<input type="file" id="ens-f" accept="image/jpeg,image/png,image/webp"></label>
        <label class="rang"><input type="checkbox" id="ens-b" checked> <span>Poser le logo sur un fond blanc arrondi <small>conseillé quand le logo a des lettres foncées : l’en-tête du site est vert foncé</small></span></label>
        <div class="rang"><button>Enregistrer la marque</button>${E.logoPerso ? '<button type="button" id="ens-o">Revenir au logo officiel</button>' : ''}</div></form>
      ${Object.entries(E.points).map(carte).join('')}`);
    let fichier = null;
    const preparer = async () => { const im = await createImageBitmap(fichier), fond = $('#ens-b').checked, r = Math.min(1, 900 / Math.max(im.width, im.height)), w = Math.round(im.width * r), h = Math.round(im.height * r), m = fond ? Math.round(Math.max(w, h) * .05) : 0, c = document.createElement('canvas'); c.width = w + 2 * m; c.height = h + 2 * m; const g = c.getContext('2d');
      if (fond) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, c.width, c.height, Math.round(c.height * .07)); g.fill(); } g.drawImage(im, m, m, w, h); return new Promise((ok, non) => c.toBlob(x => x ? ok(x) : non(new Error('Image illisible.')), 'image/png')); };
    const apercu = action(async () => { if (fichier) $('#ens-l').src = URL.createObjectURL(await preparer()); });
    $('#ens-f').onchange = action(async e => { const f = e.target.files[0]; if (!f) return; if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new Error('Choisissez une image JPG, PNG ou WebP.'); fichier = f; await apercu(); }); $('#ens-b').onchange = apercu;
    if ($('#ens-o')) $('#ens-o').onclick = action(async () => { if (!confirm('Remettre le logo officiel MamaBoon sur tout le site ?')) return; E = await api('v2/enseigne', { nom: E.nom, logo: '' }); logo = ''; dessiner(); dire('Logo officiel remis.'); });
    $('#ens').onsubmit = action(async e => { e.preventDefault(); let l = logo; if (fichier) { const r = await fetch('/api/admin/photo', { method: 'POST', headers: { 'content-type': 'image/png', 'x-mb': '1' }, body: await preparer() }), b = await r.json(); if (!r.ok) { const x = new Error(b.erreur); x.code = r.status; throw x; } l = b.photo; }
      E = await api('v2/enseigne', { nom: e.target.nom.value, logo: l }); logo = E.logoPerso ? E.logo : ''; dessiner(); dire('Marque enregistrée. Le site change tout de suite.'); });
    $$('[data-point]').forEach(f => { const b = f.dataset.point, q = s => [...f.querySelectorAll(s)];
      f.addEventListener('click', e => { const x = e.target; if (x.matches('[data-plus]')) { if (q('[data-plage]').length < 3) f.querySelector('[data-plages]').insertAdjacentHTML('beforeend', plage()); else dire('Trois plages au maximum.', false); }
        if (x.matches('[data-moins]')) { if (q('[data-plage]').length > 1) x.closest('[data-plage]').remove(); else dire('Gardez au moins une plage.', false); } if (x.matches('[data-tous]')) q('[data-f]').forEach(i => { i.checked = !!x.dataset.tous; }); if (x.matches('[data-oter]')) x.closest('li').remove();
        if (x.matches('[data-ferme]')) { const d = f.querySelector('[data-date]').value; if (!d) return dire('Choisissez une date.', false); if (!q('[data-d]').some(l => l.dataset.d === d)) f.querySelector('[data-fermes]').insertAdjacentHTML('beforeend', ligne(d)); } });
      f.onsubmit = action(async e => { e.preventDefault(); const K = k => f.querySelector(`[data-k="${k}"]`).checked, n = E.points[b].nom;
        if (E.points[b].actif && !K('actif') && !confirm(`Masquer ${n} sur le site ? Les clients ne pourront plus y commander en ligne.`)) return;
        E = await api('v2/point', { boutique: b, actif: K('actif'), retrait: K('retrait'), surPlace: K('surPlace'), livraison: K('livraison'), jours: q('[data-j]:checked').map(x => +x.dataset.j), heures: q('[data-plage]').map(x => [...x.querySelectorAll('input')].map(i => i.value)), feries: q('[data-f]:checked').map(x => x.dataset.f), fermetures: q('[data-d]').map(x => x.dataset.d) });
        dessiner(); dire(`${n} enregistrée. Le site change tout de suite.`); }); }); };
  dessiner();
};
