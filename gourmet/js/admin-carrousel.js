/* MamaBoon admin: « Site » = the home page carousel editor (Jeff, 26 Dec 2026). Rules and uploads: server/carrousel.mjs; drawing on the site: js/theme.js. */
window.mbAdminCarrousel = async A => {
  const { $, $$, esc, api, cadre, dire, action, envoyerPhoto } = A;
  let E = await api('v2/carrousel').catch(x => { cadre('<h1>Site</h1>'); dire(x.message, false); return null; }); if (!E) return;
  let L = structuredClone(E.liste), change = false, occupe = false;
  const nomT = id => (E.themes.find(t => t.id === id) || {}).nom, nouveau = () => 'd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const etatDe = d => !d.actif ? ['', 'Éteinte'] : !E.allume ? ['', 'Carrousel éteint'] : d.quand === 'toujours' || d.quand === E.theme ? ['payee', 'En ligne aujourd’hui'] : ['', `Attend : ${nomT(d.quand)}`];
  const lire = () => $$('.car-d').forEach(x => { const d = L.find(y => y.id === x.dataset.id), v = n => x.querySelector(`[name=${n}]`); d.titre = v('titre').value; d.quand = v('quand').value; d.actif = v('actif').checked; if (v('duree')) d.duree = Number(v('duree').value); if (v('son')) d.son = v('son').checked; });
  const carte = (d, i) => { const [c, t] = change ? ['', 'À enregistrer'] : etatDe(d); return `<li class="car-d" data-id="${esc(d.id)}">
      <div class="car-v">${d.type === 'video' ? `<video controls muted playsinline preload="metadata" src="${esc(d.src)}"${d.affiche ? ` poster="${esc(d.affiche)}"` : ''}></video>` : `<img alt="" src="${esc(d.src)}">`}</div>
      <div class="car-c"><p><b>${i + 1}. ${d.type === 'video' ? 'Vidéo' : 'Photo'}</b> <span class="pastille ${c}">${esc(t)}</span></p>
        <label>Titre affiché (facultatif)<input type="text" name="titre" maxlength="80" value="${esc(d.titre)}"></label>
        <label>Quand l’afficher ?<select name="quand"><option value="toujours">Toujours</option>${E.themes.map(x => `<option value="${x.id}"${x.id === d.quand ? ' selected' : ''}>Pendant le thème ${esc(x.nom)}</option>`).join('')}</select></label>
        ${d.type === 'photo' ? `<label>Durée en secondes<input type="number" name="duree" min="3" max="20" value="${d.duree}"></label>` : ''}
        ${d.type === 'video' ? `<label class="bascule"><input type="checkbox" name="son"${d.son === false ? '' : ' checked'}> Démarrer avec le son</label>` : ''}
        <label class="bascule"><input type="checkbox" name="actif"${d.actif ? ' checked' : ''}> Afficher cette diapositive</label>
        <div class="car-b"><label class="tab-b">${d.type === 'video' ? 'Changer la vidéo' : 'Changer la photo'}<input type="file" class="vh" data-rempl accept="${d.type === 'video' ? 'video/mp4,video/quicktime' : 'image/jpeg,image/png,image/webp'}"></label>
          <button type="button" class="tab-b" data-haut aria-label="Monter la diapositive ${i + 1}"${i ? '' : ' disabled'}>↑ Monter</button><button type="button" class="tab-b" data-bas aria-label="Descendre la diapositive ${i + 1}"${i < L.length - 1 ? '' : ' disabled'}>↓ Descendre</button><button type="button" class="tab-b" data-retirer>Retirer</button></div></div></li>`; };
  /* the file goes in pieces: nginx accepts 4 MB a request */
  const envoyerVideo = async f => {
    if (!/\.(mp4|m4v|mov)$/i.test(f.name) && f.type !== 'video/mp4') throw new Error('Choisissez une vidéo MP4.'); if (f.size > E.poids) throw new Error('Vidéo trop lourde : 30 Mo au maximum.');
    let id = '', de = 0, r = {}; while (de < f.size) { const b = f.slice(de, de + E.morceau), fin = de + b.size >= f.size, x = await fetch(`/api/admin/v2/video?de=${de}${id ? '&id=' + id : ''}${fin ? '&fin=1' : ''}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-mb': '1' }, body: b }); r = await x.json().catch(() => ({})); if (!x.ok) { const e = new Error(r.erreur || 'Envoi refusé.'); e.code = x.status; throw e; } id = r.id; de += b.size; dire(`Envoi de la vidéo : ${Math.round(de / f.size * 100)} %`); }
    return r.video; };
  /* cover = first picture of the video, drawn by this browser */
  const couverture = async src => { const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = src; try { await new Promise((ok, non) => { v.onloadeddata = ok; v.onerror = non; setTimeout(non, 20000); }); const c = document.createElement('canvas'), r = Math.min(1, 1280 / v.videoWidth); c.width = Math.round(v.videoWidth * r); c.height = Math.round(v.videoHeight * r); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)); return { affiche: await envoyerPhoto(new File([b], 'couverture.jpg', { type: 'image/jpeg' }), 1280), s: v.duration }; } catch { return { affiche: '', s: 0 }; } };
  const charger = async (f, type) => { if (occupe) throw new Error('Un envoi est déjà en cours.'); occupe = true; try { if (type === 'photo') { dire('Envoi de la photo…'); const src = await envoyerPhoto(f, 1600); return { src, affiche: src, leger: '' }; } const src = await envoyerVideo(f), { affiche, s } = await couverture(src); return { src, affiche, leger: '', mot: `${s ? ` Elle dure ${Math.round(s)} s.` : ''}${f.size > 8e6 ? ` Elle est lourde (${(f.size / 1e6).toFixed(0)} Mo) : sur téléphone, elle mettra du temps à démarrer.` : ''}` }; } finally { occupe = false; } };
  const fini = m => { change = true; dessiner(); dire(m + ' Cliquez sur « Enregistrer le carrousel » pour la mettre en ligne.'); };
  const dessiner = () => {
    const y = scrollY; cadre(`<h1>Site</h1>
      <section class="carte"><h2>Carrousel de la page d’accueil</h2><p>Les diapositives passent dans cet ordre, puis le panneau de commande, et le carrousel recommence. Il s’arrête sur le panneau dès que le client clique pour commander ou a un plat dans son panier.</p>
        ${E.allume ? '' : '<p class="ko">Le carrousel est éteint : cochez « Carrousel d’accueil » dans l’onglet Thèmes et fêtes.</p>'}
        <ol class="car-l">${L.map(carte).join('')}<li class="car-fixe"><b>${L.length + 1}. Panneau de commande</b><small>Toujours en dernier, il ne se retire pas.</small></li></ol>
        <div class="car-b"><label class="tab-b${L.length >= E.max ? ' car-non' : ''}">+ Ajouter une vidéo<input type="file" class="vh" data-plus="video" accept="video/mp4,video/quicktime"${L.length >= E.max ? ' disabled' : ''}></label><label class="tab-b${L.length >= E.max ? ' car-non' : ''}">+ Ajouter une photo<input type="file" class="vh" data-plus="photo" accept="image/jpeg,image/png,image/webp"${L.length >= E.max ? ' disabled' : ''}></label></div>
        <p class="aide">Vidéo MP4 (H.264), 30 Mo au maximum ; en largeur (16/9), autour de 10 secondes, c’est l’idéal. ${E.max} diapositives au maximum. Le son démarre avec la vidéo ; si le navigateur le bloque, il arrive au premier clic du visiteur.</p>
        <p class="rang car-e"><button type="button" class="btn lime" id="car-ok">Enregistrer le carrousel</button>${change ? '<b>Modifications non enregistrées</b>' : ''} <a href="/" target="_blank" rel="noopener">Voir le site</a></p></section>`);
    scrollTo(0, y);
    const modifier = fn => e => { lire(); fn(e.target.closest('.car-d')?.dataset.id, e); };
    $$('.car-d input:not([type=file]),.car-d select').forEach(x => { x.onchange = () => { lire(); if (!change) { change = true; dessiner(); } }; });
    $$('[data-haut],[data-bas]').forEach(b => { b.onclick = modifier(id => { const i = L.findIndex(d => d.id === id), j = i + (b.matches('[data-haut]') ? -1 : 1); [L[i], L[j]] = [L[j], L[i]]; change = true; dessiner(); }); });
    $$('[data-retirer]').forEach(b => { b.onclick = modifier(id => { if (!confirm('Retirer cette diapositive du carrousel ?')) return; L = L.filter(d => d.id !== id); change = true; dessiner(); }); });
    $$('[data-rempl]').forEach(x => { x.onchange = action(async () => { const f = x.files[0]; if (!f) return; lire(); const d = L.find(y => y.id === x.closest('.car-d').dataset.id), { mot = '', ...n } = await charger(f, d.type); lire(); Object.assign(d, n); fini((d.type === 'video' ? 'Vidéo reçue.' : 'Photo reçue.') + mot); }); });
    $$('[data-plus]').forEach(x => { x.onchange = action(async () => { const f = x.files[0], type = x.dataset.plus; if (!f) return; const { mot = '', ...n } = await charger(f, type); lire(); L.push({ id: nouveau(), type, titre: '', quand: 'toujours', duree: 6, actif: true, ...n }); fini((type === 'video' ? 'Vidéo reçue.' : 'Photo reçue.') + mot); }); });
    $('#car-ok').onclick = action(async () => { if (occupe) throw new Error('Attendez la fin de l’envoi.'); lire(); E = await api('v2/carrousel', { liste: L }); L = structuredClone(E.liste); change = false; dessiner(); dire('Carrousel enregistré : il est en ligne.'); });
  };
  dessiner();
};
