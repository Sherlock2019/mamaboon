/* MamaBoon admin: « Thèmes et fêtes » (Jeff, 26 Dec 2026): which seasonal decoration the public site wears. Rules and dates: server/themes.mjs. */
window.mbAdminThemes = async A => {
  const { $, $$, esc, api, cadre, dire, action } = A, fr = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  let E = await api('v2/theme').catch(x => { cadre('<h1>Thèmes et fêtes</h1>'); dire(x.message, false); return null; }); if (!E) return;
  const nom = id => (E.liste.find(t => t.id === id) || {}).nom;
  const carte = (v, titre, texte, img) => `<label class="tm-c"><input type="radio" name="tm" value="${v}"${E.choix === v ? ' checked' : ''}>${img ? `<span class="tm-i"><img src="assets/themes/${img}-gauche.webp" alt=""><img src="assets/themes/${img}-vol.webp" alt=""></span>` : ''}<b>${titre}</b><small>${texte}</small></label>`;
  const dessiner = () => { cadre(`<h1>Thèmes et fêtes</h1>
      <section class="carte"><p class="${E.actif ? 'ok' : ''}" role="status">${E.actif ? `En ligne maintenant : <b>${esc(nom(E.actif))}</b>${E.choix === 'auto' ? ' (automatique)' : ''}` : 'Aucune décoration en ligne aujourd’hui.'}</p>
        <form id="tm-f"><div class="tm-g">${carte('auto', 'Automatique', 'Chaque fête s’affiche à ses dates, puis s’enlève seule.')}${E.liste.map(t => carte(t.id, esc(t.nom), `En automatique : du ${fr(t.du)} au ${fr(t.au)}`, t.id)).join('')}${carte('aucun', 'Aucun thème', 'Le site sans décoration.')}</div>
        <label class="bascule"><input type="checkbox" name="vol"${E.vol ? ' checked' : ''}> Mama survole la page d’accueil</label>
        <div class="tm-t"><label for="tm-taille">Taille de la carriole de Mama : <output id="tm-pc" for="tm-taille"></output></label><input type="range" id="tm-taille" name="taille" min="50" max="200" step="5" value="${E.taille}">
          <p class="aide">100 % = la taille d’origine. L’image montre la vraie taille sur cet écran ; sur téléphone, elle reste plus petite que l’écran.</p><div class="tm-v"><img alt="Aperçu de la carriole" src="assets/themes/${E.liste.some(t => t.id === E.choix) ? E.choix : E.actif || 'noel'}-vol.webp"></div></div>
        <label class="bascule"><input type="checkbox" name="video"${E.video ? ' checked' : ''}> Carrousel d’accueil (ses vidéos et photos se changent dans l’onglet Site)</label>
        <label class="bascule"><input type="checkbox" name="musique"${E.musique ? ' checked' : ''}> Musique de Noël sur l’accueil : elle démarre au premier clic du visiteur, le bouton ♪ la coupe</label>
        <label class="bascule"><input type="checkbox" name="projecteur"${E.projecteur ? ' checked' : ''}> Petit projecteur et son faisceau de lumière sur la vidéo du haut de l’accueil (ordinateurs)</label>
        <fieldset class="tm-h"><legend>❄ Neige, bonhomme de neige et enfants en luge</legend><p class="aide">Sur l’accueil, avec les thèmes Noël et Nouvel An.</p>
          <label class="bascule"><input type="checkbox" name="neige"${E.neige ? ' checked' : ''}> Il neige sur l’accueil</label>
          <label>Force au départ<select name="force">${['Légère', 'Forte', 'Tempête'].map((n, i) => `<option value="${i + 1}"${E.force === i + 1 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="bascule"><input type="checkbox" name="curseur"${E.curseur ? ' checked' : ''}> Curseur pour les visiteurs (thème Noël seulement) : aucune, légère, forte, tempête</label>
          <label class="bascule"><input type="checkbox" name="bonshommes"${E.bonshommes ? ' checked' : ''}> Bonhomme de neige et enfants en luge</label>
          <div class="tm-t"><label for="tm-bonhomme">Taille du bonhomme de neige : <output for="tm-bonhomme"></output></label><input type="range" id="tm-bonhomme" name="tailleBonhomme" min="50" max="160" step="5" value="${E.tailleBonhomme}">
            <label for="tm-luge">Taille des enfants en luge : <output for="tm-luge"></output></label><input type="range" id="tm-luge" name="tailleLuge" min="50" max="160" step="5" value="${E.tailleLuge}">
            <p class="aide">100 % = la taille d’origine. Sur ordinateur seulement. En grand, ils passent derrière les guirlandes et s’arrêtent avant la vidéo. Sur un ordinateur portable, le bonhomme est debout sur la carte des commandes : il n’a pas la place de grandir.</p>
            <div class="tm-v tm-v2"><img id="tm-ib" alt="Aperçu du bonhomme de neige" src="assets/themes/bonhomme-bol.webp"><img id="tm-il" alt="Aperçu des enfants en luge" src="assets/themes/enfants-luge.webp"></div></div></fieldset>
        <label class="bascule"><input type="checkbox" name="ciel"${E.ciel ? ' checked' : ''}> Fond de l’accueil selon l’heure du visiteur : matin, jour, soir, nuit</label>
        <p class="aide">Voir : ${[['aube', 'matin'], ['jour', 'jour'], ['soir', 'soir'], ['nuit', 'nuit']].map(([c, n]) => `<a href="/?ciel=${c}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p>
        <p class="aide">La carte des dernières commandes se règle dans l’onglet Site.</p>
        <p class="rang"><button class="btn lime">Enregistrer</button></p></form>
        <p class="aide">Voir sans rien changer pour vos clients : ${E.liste.map(t => `<a href="/?theme=${t.id}" target="_blank" rel="noopener">${esc(t.nom)}</a>`).join(' · ')} · <a href="/?theme=off" target="_blank" rel="noopener">fin de l’aperçu</a></p></section>`);
    /* same sum as trajet() in theme.js */
    const taille = () => { const v = +$('#tm-taille').value; $('#tm-pc').textContent = v + ' %'; $('.tm-v img').style.width = Math.min(innerWidth * .9, v / 100 * .8 * Math.min(300, Math.max(165, innerWidth * .17))) + 'px'; }; $('#tm-taille').oninput = taille; taille();
    /* snowman 200 px, children 290 px wide at 100 % on a large screen (js/bonshommes.js) */
    for (const [c, i, l] of [['#tm-bonhomme', '#tm-ib', 200], ['#tm-luge', '#tm-il', 290]]) { const e = $(c), o = $(`output[for="${c.slice(1)}"]`), f = () => { o.textContent = e.value + ' %'; $(i).style.width = `min(${l * e.value / 100}px, ${l * e.value / 100 / 9.8}%)`; }; e.oninput = f; f(); }
    $('#tm-f').onsubmit = action(async e => { e.preventDefault(); const f = $('#tm-f'); E = await api('v2/theme', { choix: f.tm.value, vol: f.vol.checked, taille: +f.taille.value, tailleBonhomme: +f.tailleBonhomme.value, tailleLuge: +f.tailleLuge.value, video: f.video.checked, musique: f.musique.checked, neige: f.neige.checked, force: +f.force.value, curseur: f.curseur.checked, bonshommes: f.bonshommes.checked, ciel: f.ciel.checked, projecteur: f.projecteur.checked }); dessiner(); dire(E.actif ? `Enregistré. Le site porte le thème « ${nom(E.actif)} ».` : 'Enregistré. Le site est sans décoration.'); }); };
  dessiner();
};
