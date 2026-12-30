/* Printer app « Tickets » (owner, 30 Dec 2026: « as this printer app in apps list back end », « for pos printer app as details of order, name, phone, date, time of order »).
   Same sign-in, same server routes and same paper printer as the counter app (js/tablette.js). Each new order comes out of the printer on the screen (js/ticket.js) with
   the customer's name and phone, the date and time of the order, the dishes and the payment. Staff only: these details never reach the public home page. */
(() => {
  const { $, $$, esc, euro, lire, garder, api, dire, sonner, sonPret, dialogue, connexion, sortir, tel, type, etat, codes, boutonTete, boutonQui, brancherQui, boutonLangue, boutonImprimante, brancherImprimante, boutonInstaller } = window.MB, T = window.MBTicket;
  let D = null, btq = lire('btq'), choisi = '', connues = null, brut = '', minuteur = 0, son = lire('son') !== 'non', dernierOk = Date.now(), montre = '';
  const file = []; let presse = false;
  const EXEMPLE = { id: 'EXEMPLE', exemple: true, num: 'A042', boutiqueNom: 'Antibes', service: '', livraison: false, date: '', heure: '', creeLe: new Date().toISOString(), etape: 'recue', photo: '/assets/ticket/banhmi.webp', client: { nom: 'Inès Exemple', tel: '06 00 00 00 00', adresse: '', societe: '' }, lignes: [{ q: 1, nom: 'Bánh mì Hoï An', format: '', cents: 0 }, { q: 2, nom: 'Nems de porc', format: '', cents: 0 }], etiquettes: [], note: '', total: 0, paiement: { etat: 'payee', texte: 'Payée' } };
  const trouver = id => id === 'EXEMPLE' ? EXEMPLE : D?.commandes.find(o => o.id === id), liste = () => [...(D?.commandes || [])].sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  const quand = (t, o) => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', ...o }), heureDe = o => quand(o.creeLe, { hour: '2-digit', minute: '2-digit' }), jourDe = o => quand(o.creeLe, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const pour = o => o.date && o.date !== D?.aujourdhui ? `${new Date(o.date + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} ${o.heure}` : o.heure;

  /* the paper: everything the counter needs, in the order it is read */
  const papier = o => `<div class="tk-i"><span>Ticket N° ${esc(o.num || '')}</span><span>${heureDe(o)}</span></div>${o.exemple || o.test ? `<p class="tkt-essai">${o.exemple ? 'Exemple' : 'Essai'}</p>` : ''}${o.photo ? `<img class="tk-img" src="${esc(/^(\/|https:)/.test(o.photo) ? o.photo : '/' + o.photo)}" alt="">` : ''}
    <div class="tk-d">${esc(o.client.nom)}</div>${o.client.societe ? `<p>${esc(o.client.societe)}</p>` : ''}${o.client.tel ? `<a class="tkt-tel" href="tel:${esc(tel(o.client.tel))}">${esc(o.client.tel)}</a>` : '<p>Pas de téléphone</p>'}
    <p class="tkt-date"><span>Commandée le</span> <b>${jourDe(o)}</b> <b>${heureDe(o)}</b></p>
    <p class="tkt-type"><b>${type(o)}</b>${pour(o) ? ` <b>${esc(pour(o))}</b>` : ''}<br><span>${esc(o.boutiqueNom)}</span></p>
    <ul class="tkt-l">${o.lignes.map(l => `<li><b>${l.q}</b><span>${esc(l.nom)}${l.format && l.format !== '1 part' ? ` <small>${esc(l.format)}</small>` : ''}</span>${l.cents ? `<i>${euro(l.cents * l.q)}</i>` : ''}</li>`).join('')}${o.remise ? `<li><b></b><span>Bonus membre</span><i>−${euro(o.remise.cents)}</i></li>` : ''}${o.remiseGroupe ? `<li><b></b><span>Remise de groupe</span><i>−${euro(o.remiseGroupe.cents)}</i></li>` : ''}${o.frais ? `<li><b></b><span>Livraison</span><i>${euro(o.frais)}</i></li>` : ''}</ul>
    ${o.exemple ? '' : `<p class="tkt-total"><span>Total</span><b>${euro(o.total)}</b></p>`}<p class="tkt-paye">${esc(o.paiement.texte)}</p>${o.alcool ? '<p class="tkt-note">Alcool : vérifier l’âge du client (18 ans)</p>' : ''}${o.note ? `<p class="tkt-note">${esc(o.note)}</p>` : ''}${o.client.adresse ? `<p>${esc(o.client.adresse)}</p>` : ''}${o.acces ? `<p>${esc(o.acces)}</p>` : ''}
    ${codes(o)}<div class="tk-code" aria-hidden="true"></div><p class="tkt-id">${o.exemple || o.interne ? '' : esc(o.id)}</p>`;
  const vide = '<div class="tk-i"><span>MamaBoon</span><span></span></div><div class="tk-d">Prêt à imprimer</div><p>La prochaine commande sortira ici.</p><div class="tk-code" aria-hidden="true"></div>';

  /* puts one order on the printer. anime: the old paper goes, the new one comes out */
  async function poser(id, anime) {
    const o = trouver(id), z = $('#imp'); if (!z) return; choisi = o ? id : ''; if (!z.firstChild) z.innerHTML = T.html(vide);
    const h = o ? papier(o) : vide, ecrire = () => { const p = z.querySelector('.tk-p'); if (p) { p.innerHTML = h; p.closest('.tk-v').scrollTop = 0; } montre = h; };
    boutons(o); marquer(); if (!anime) { if (h !== montre) ecrire(); return; }
    await T.imprimer(z.querySelector('.tk'), ecrire); }
  function boutons(o) { const b = $('#acts'); if (!b) return; b.innerHTML = !o ? '<button type="button" class="b contour" id="ex">Voir un ticket d’exemple</button>' : `${o.exemple ? '' : '<button type="button" class="b plein" id="pap">Imprimer sur papier</button>'}<button type="button" class="b contour" id="rej">Rejouer</button>${o.client.tel && !o.exemple ? `<a class="b contour" href="tel:${esc(tel(o.client.tel))}">Appeler</a>` : ''}`;
    if ($('#ex')) $('#ex').onclick = () => { EXEMPLE.creeLe = new Date().toISOString(); poser('EXEMPLE', true); }; if ($('#rej')) $('#rej').onclick = () => poser(o.id, true);
    if ($('#pap')) $('#pap').onclick = async e => { const x = e.currentTarget; x.disabled = true; try { await api('commandes/' + encodeURIComponent(o.id), { action: 'imprimer' }); dire('Ticket envoyé à l’imprimante.'); } catch (y) { y.code === 401 ? partir() : dire(y.message, false); } x.disabled = false; }; }
  const marquer = () => $$('#lst button').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === choisi)));
  /* several orders at once: one ticket after the other */
  async function presser() { if (presse) return; presse = true; while (file.length) { const id = file.shift(); if (trouver(id) && $('#imp')) { await poser(id, true); if (file.length) await new Promise(r => setTimeout(r, 2500)); } } presse = false; }

  function dessiner() {
    const imp = Object.entries(D.imprimante).filter(([, x]) => x.actif && !x.enLigne || x.erreur);
    if (!$('#imp')) {
      $('#app').innerHTML = `<header class="tete"><img src="/api/logo" alt="MamaBoon" height="46"><h1>Tickets</h1>${D.moi.boutique ? `<b>${esc(D.boutiques[D.moi.boutique])}</b>` : `<select id="btq" aria-label="Boutique"><option value="">Les deux boutiques</option>${Object.entries(D.boutiques).map(([k, n]) => `<option value="${k}"${k === btq ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`}${boutonQui(D.moi)}${boutonLangue()}<span class="esp"></span>${boutonTete()}<button type="button" class="b clair" id="reg">Réglages</button></header>
        <p class="bandeau ko" id="hors" hidden>Connexion perdue. Les nouvelles commandes n’arrivent pas : vérifiez le Wi-Fi.</p><button type="button" class="bandeau" id="reveil" hidden>Touchez ici pour activer la sonnerie des nouvelles commandes</button><div id="pan"></div>
        <main class="tkt"><section class="tkt-imp" aria-label="Ticket"><div id="imp" role="status"></div><div class="tkt-act" id="acts"></div></section><section class="tkt-lst"><h2>Commandes <b class="nb" id="nb"></b></h2><ul id="lst"></ul></section></main>`;
      montre = ''; brancherQui(D.moi, partir); if ($('#btq')) $('#btq').onchange = e => { btq = e.target.value; garder('btq', btq); connues = null; brut = ''; choisi = ''; file.length = 0; charger(); }; $('#reveil').onclick = () => setTimeout(veiller, 150);
      $('#reg').onclick = () => { dialogue(`<h2>Réglages</h2><label class="choix"><input type="checkbox" id="son"${son ? ' checked' : ''}> Sonner à chaque nouvelle commande</label><p><button type="button" class="b contour" id="tst">Écouter la sonnerie</button> ${boutonImprimante()} ${boutonInstaller()}</p><p class="aide">Le ticket papier sort tout seul quand une imprimante est réglée pour la boutique.</p><div class="fin"><button type="button" class="b contour" data-fermer>Fermer</button></div>`); $('#son').onchange = e => { son = e.target.checked; garder('son', son ? 'oui' : 'non'); veiller(); }; $('#tst').onclick = () => { if (!sonner()) setTimeout(sonner, 200); }; brancherImprimante(D, btq); };
      $('#lst').onclick = e => { const b = e.target.closest('button'); if (!b) return; file.length = 0; poser(b.dataset.id, true); $('#imp').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; }
    $('#pan').innerHTML = imp.map(([k, x]) => `<p class="bandeau ko">Imprimante ${esc(D.boutiques[k])} : ${x.erreur ? esc(x.erreur) : 'rien n’imprime en ce moment, vérifiez la tablette ou le PC qui imprime'}.</p>`).join('');
    const l = liste(); $('#nb').textContent = l.length; $('#lst').innerHTML = l.map(o => `<li><button type="button" data-id="${esc(o.id)}" class="s-${esc(o.etape)}"><b class="num">${esc(o.num || '')}</b><span class="tkt-n">${esc(o.client.nom)}<small>${esc(o.client.tel || '')}</small></span><span class="tkt-h"><b>${heureDe(o)}</b><small class="etat s-${esc(o.etape)}">${etat(o)}</small></span></button></li>`).join('') || '<li class="vide">Aucune commande en ce moment.</li>'; marquer(); }

  const veiller = () => { const r = $('#reveil'); if (r) r.hidden = !son || sonPret(); const h = $('#hors'); if (h) h.hidden = Date.now() - dernierOk < 20000; };
  const partir = () => { clearTimeout(minuteur); D = null; brut = ''; connues = null; choisi = ''; file.length = 0; sortir(charger); };
  async function charger() {
    clearTimeout(minuteur);
    try { const x = await api('commandes?app=tickets&b=' + encodeURIComponent(btq)); dernierOk = Date.now(); D = x; if (x.moi.boutique) btq = x.moi.boutique; const t = JSON.stringify([x.commandes, x.imprimante, x.moi]);
      if (t !== brut || !$('#imp')) { brut = t; dessiner(); }
      const l = liste(), neuves = connues ? l.filter(o => !connues.has(o.id) && !['annulee', 'remise'].includes(o.etape)).reverse() : l.slice(0, 1); connues = new Set([...(connues || []), ...l.map(o => o.id)]);
      if (neuves.length) { const premiere = !montre; file.push(...neuves.map(o => o.id)); if (son && !premiere) sonner(); presser(); } else if (!presse) poser(choisi && trouver(choisi) ? choisi : l[0]?.id || '', false); }
    catch (e) { if (e.code === 401) { D = null; brut = ''; connues = null; return connexion(charger); } if (!D) $('#app').innerHTML = `<main class="entree"><p>${esc(e.message)}</p></main>`; }
    veiller(); clearTimeout(minuteur); minuteur = setTimeout(charger, 5000); }
  T.pret.then(charger);
})();
