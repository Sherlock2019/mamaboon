/* MamaBoon admin: « Thèmes et fêtes » (Jeff, 26 Dec 2026): which seasonal decoration the public site wears. Rules and dates: server/themes.mjs. */
window.mbAdminThemes = async A => {
  const { $, $$, esc, api, cadre, dire, action, envoyerPhoto } = A, fr = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  let E = await api('v2/theme').catch(x => { cadre('<h1>Thèmes et fêtes</h1>'); dire(x.message, false); return null; }); if (!E) return;
  /* the greeting video (owner, 31 Dec 2026, red box) = the first video over the whole top section shown today, in the top carousel (since 1 Jan 2027; the lower one before); the full list stays in « Site » */
  let K = await api('v2/carrousel').catch(() => null), C = await api('v2/chanson').catch(() => null), avant = null, envoi = false; const voeux = () => C?.videos.find(d => d.type === 'video' && d.grand && d.actif && (d.quand === 'toujours' || d.quand === K.theme));
  const boiteVoeux = () => { const d = voeux(); return `<b>Vidéo de vœux</b>${d ? `<video controls muted playsinline preload="metadata" src="${esc(d.src)}"${d.affiche ? ` poster="${esc(d.affiche)}"` : ''}></video>` : ''}<p><label class="tab-b">${d ? 'Changer la vidéo' : 'Ajouter une vidéo'}<input type="file" class="vh" id="tm-video" accept="video/mp4,video/quicktime"></label>${avant ? '<button type="button" class="tab-b" id="tm-avant">Remettre la précédente</button>' : ''}</p><p class="aide">Elle passe en premier sur l’accueil. MP4 (H.264), en largeur, 10 secondes environ.</p>`; };
  const poserVoeux = () => { const z = $('#tm-voeux'); if (!z) return; z.innerHTML = boiteVoeux();
    /* one action: the chosen file is sent, then online; nothing else of this page is saved or lost */
    const mettre = async o => { C = await api('v2/chanson'); const L = structuredClone(C.videos), v = voeux(), d = v && L.find(x => x.id === v.id); avant = d ? { src: d.src, affiche: d.affiche } : null; if (d) Object.assign(d, o); else L.unshift({ id: 'voeux-' + Date.now().toString(36), type: 'video', nom: 'Vidéo de vœux', titre: '', quand: K.theme || 'toujours', duree: 10, grand: true, actif: true, ...o }); C = await api('v2/chanson', { videos: L, chanson: C.chanson, auto: C.auto, src: C.src, nom: C.nom, rouleaux: true }); poserVoeux(); };
    $('#tm-video').onchange = action(async () => { const f = $('#tm-video').files[0]; if (!f) return; if (envoi) throw new Error('Un envoi est déjà en cours.'); envoi = true; try { const { envoyerVideo, couverture } = window.mbEnvoiVideo({ dire, envoyerPhoto }, () => K); const src = await envoyerVideo(f), { affiche } = await couverture(src); await mettre({ src, affiche }); dire('La vidéo de vœux est en ligne.'); } finally { envoi = false; if ($('#tm-video')) $('#tm-video').value = ''; } });
    if ($('#tm-avant')) $('#tm-avant').onclick = action(async () => { const x = avant; await mettre(x); avant = null; poserVoeux(); dire('La vidéo précédente est de nouveau en ligne.'); }); };
  const nom = id => (E.liste.find(t => t.id === id) || {}).nom;
  const carte = (v, titre, texte, img) => `<label class="tm-c"><input type="radio" name="tm" value="${v}"${E.choix === v ? ' checked' : ''}>${img ? `<span class="tm-i"><img src="assets/themes/${img}-gauche.webp" alt=""><img src="assets/themes/${img}-vol.webp" alt=""></span>` : ''}<b>${titre}</b><small>${texte}</small></label>`;
  const dessiner = () => { cadre(`<h1>Thèmes et fêtes</h1>
      <section class="carte"><p class="${E.actif ? 'ok' : ''}" role="status">${E.actif ? `En ligne maintenant : <b>${esc(nom(E.actif))}</b>${E.choix === 'auto' ? ' (automatique)' : ''}` : 'Aucune décoration en ligne aujourd’hui.'}</p>
        <form id="tm-f"><div class="tm-g">${carte('auto', 'Automatique', 'Chaque fête s’affiche à ses dates, puis s’enlève seule.')}${E.liste.map(t => carte(t.id, esc(t.nom), `En automatique : du ${fr(t.du)} au ${fr(t.au)}`, t.id)).join('')}${carte('aucun', 'Aucun thème', 'Le site sans décoration.')}</div>
        <label class="bascule"><input type="checkbox" name="vol"${E.vol ? ' checked' : ''}> Mama survole la page d’accueil</label>
        <label class="bascule"><input type="checkbox" name="video"${E.video ? ' checked' : ''}> Carrousel d’accueil (ses vidéos et photos se changent dans l’onglet Site)</label>
        <label class="bascule"><input type="checkbox" name="musique"${E.musique ? ' checked' : ''}> Musique de Noël sur l’accueil : elle démarre au premier clic du visiteur, le bouton ♪ la coupe</label>
        <label class="bascule"><input type="checkbox" name="projecteur"${E.projecteur ? ' checked' : ''}> Petit projecteur et son faisceau de lumière sur la vidéo du haut de l’accueil (ordinateurs)</label>
        <fieldset class="tm-h"><legend>❄ Neige, bonhomme de neige et enfants en luge</legend><p class="aide">Sur l’accueil, avec les thèmes Noël et Nouvel An.</p>
          <div class="tm-2"><div>
          <label class="bascule"><input type="checkbox" name="neige"${E.neige ? ' checked' : ''}> Il neige sur l’accueil</label>
          <label>Force au départ<select name="force">${['Légère', 'Forte', 'Tempête'].map((n, i) => `<option value="${i + 1}"${E.force === i + 1 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="bascule"><input type="checkbox" name="curseur"${E.curseur ? ' checked' : ''}> Curseur pour les visiteurs (thème Noël seulement) : aucune, légère, forte, tempête</label>
          <label class="bascule"><input type="checkbox" name="bonshommes"${E.bonshommes ? ' checked' : ''}> Bonhomme de neige et enfants en luge</label>
          ${K && C ? '<div class="tm-v" id="tm-voeux"></div>' : ''}
          </div><div class="tm-t" role="group" aria-label="Tailles"><b>Tailles</b>
            ${[['tm-taille', 'taille', 'Carriole de Mama', 200, (E.liste.some(t => t.id === E.choix) ? E.choix : E.actif || 'noel') + '-vol'], ['tm-bonhomme', 'tailleBonhomme', 'Bonhomme de neige', 160, 'bonhomme-bol'], ['tm-luge', 'tailleLuge', 'Enfants en luge', 160, 'enfants-luge']].map(([id, nom, titre, max, img]) => `<div class="tm-l"><span><img alt="" src="assets/themes/${img}.webp"></span><label for="${id}">${titre}&nbsp;: <output for="${id}"></output><input type="range" id="${id}" name="${nom}" min="50" max="${max}" step="5" value="${E[nom]}"></label></div>`).join('')}
            <p class="aide">100 % = la taille d’origine. La carriole change avec tous les thèmes, aussi sur téléphone ; les deux autres, sur ordinateur. Sur un petit écran, le bonhomme n’a pas la place de grandir.</p></div></div></fieldset>
        <label class="bascule"><input type="checkbox" name="ciel"${E.ciel ? ' checked' : ''}> Fond de l’accueil selon l’heure du visiteur : matin, jour, soir, nuit</label>
        <p class="aide">Voir : ${[['aube', 'matin'], ['jour', 'jour'], ['soir', 'soir'], ['nuit', 'nuit']].map(([c, n]) => `<a href="/?ciel=${c}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p>
        <p class="aide">La carte des dernières commandes se règle dans l’onglet Site.</p>
        <p class="rang"><button class="btn lime">Enregistrer</button></p></form>
        <p class="aide">Voir sans rien changer pour vos clients : ${E.liste.map(t => `<a href="/?theme=${t.id}" target="_blank" rel="noopener">${esc(t.nom)}</a>`).join(' · ')} · <a href="/?theme=off" target="_blank" rel="noopener">fin de l’aperçu</a></p></section>`);
    poserVoeux();
    /* sizes, right of the snow options (owner, 30 Dec 2026, red box): the small picture follows the slider */
    $$('.tm-l').forEach(l => { const e = l.querySelector('input'), f = () => { l.querySelector('output').textContent = e.value + ' %'; l.querySelector('img').style.transform = `scale(${(e.value / e.max).toFixed(3)})`; }; e.oninput = f; f(); });
    $('#tm-f').onsubmit = action(async e => { e.preventDefault(); const f = $('#tm-f'); E = await api('v2/theme', { choix: f.tm.value, vol: f.vol.checked, taille: +f.taille.value, tailleBonhomme: +f.tailleBonhomme.value, tailleLuge: +f.tailleLuge.value, video: f.video.checked, musique: f.musique.checked, neige: f.neige.checked, force: +f.force.value, curseur: f.curseur.checked, bonshommes: f.bonshommes.checked, ciel: f.ciel.checked, projecteur: f.projecteur.checked }); dessiner(); dire(E.actif ? `Enregistré. Le site porte le thème « ${nom(E.actif)} ».` : 'Enregistré. Le site est sans décoration.'); }); };
  dessiner();
};
