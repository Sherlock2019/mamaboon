/* Shared by the kitchen app and the counter app: sign-in, server calls, sound, screen kept on, install. */
window.MB = (() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], APP = document.body.dataset.app, NOM = { cuisine: 'Cuisine', caisse: 'Caisse', tickets: 'Tickets' }[APP];
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), euro = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const lire = k => { try { return localStorage.getItem('mb-' + APP + '-' + k) || ''; } catch { return ''; } }, garder = (k, v) => { try { localStorage.setItem('mb-' + APP + '-' + k, v); } catch { /* private mode */ } };
  async function api(chemin, corps) {
    let r; try { r = await fetch('/api/cuisine/' + chemin, { method: corps ? 'POST' : 'GET', headers: corps ? { 'content-type': 'application/json', 'x-mb': '1' } : {}, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined }); }
    catch { const e = new Error(navigator.onLine === false ? 'Pas de connexion. Vérifiez le Wi-Fi.' : 'Le serveur ne répond pas. Rien n’est perdu, réessayez dans une minute.'); e.reseau = true; throw e; }
    const b = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(b.erreur || 'Le serveur ne répond pas. Réessayez.'); e.code = r.status; e.reseau = r.status >= 502; throw e; } return b;
  }
  let mt; const dire = (t, ok = true) => { const p = $('#toast'); p.textContent = t; p.className = ok ? '' : 'ko'; p.hidden = false; clearTimeout(mt); mt = setTimeout(() => { p.hidden = true; }, ok ? 3500 : 7000); };

  /* sound: browsers need one touch before any sound */
  let ctx = null; const reveiller = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; } veille(); };
  document.addEventListener('click', reveiller, true);
  const sonner = () => { if (!ctx || ctx.state !== 'running') return false; [[880, 0], [1175, .18], [1568, .36]].forEach(([f, t]) => { const o = ctx.createOscillator(), g = ctx.createGain(), d = ctx.currentTime + t; o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.0001, d); g.gain.exponentialRampToValueAtTime(.5, d + .02); g.gain.exponentialRampToValueAtTime(.0001, d + .5); o.start(d); o.stop(d + .55); }); return true; };
  const sonPret = () => !!ctx && ctx.state === 'running';
  let verrou = null; async function veille() { if (verrou || !navigator.wakeLock || document.visibilityState !== 'visible') return; try { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } catch { verrou = null; } }
  document.addEventListener('visibilitychange', veille);

  /* install */
  let invite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
  const propre = /kitchenapp|-pos\.|^(pos|kitchen)\./i.test(location.hostname), /* own address (old or clear one: pos.…, kitchen.…, 21 Dec 2026) */ natif = window.MBNatif || null, android = /Android/i.test(navigator.userAgent), installee = () => !!natif || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const svg = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  /* header of both apps (owner, 19 Dec 2026): install the app, and who is signed in / change cashier */
  const boutonTete = () => `${installee() ? '' : `<button type="button" class="b clair ic" data-installer aria-label="Installer l’appli">${svg('<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M4 20h16"/>')}<span class="li">Installer l’appli</span></button>`}`, boutonQui = moi => `<button type="button" class="b clair ic" id="qui" aria-label="Connecté : ${esc(moi.nom)}. Changer de caissier">${svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')}<span class="lq">${esc(moi.nom)}</span></button>`;
  const brancherQui = (moi, partir) => { $('#qui').onclick = () => { dialogue(`<h2>Connecté : ${esc(moi.nom)}</h2><p>Les commandes sont notées à ce nom. Pour changer, la personne suivante saisit son nom et son mot de passe.</p><div class="fin"><button type="button" class="b contour" data-fermer>Retour</button><button type="button" class="b plein" id="chg">Changer de caissier</button></div>`); $('#chg').onclick = partir; }; };
  addEventListener('appinstalled', () => $$('[data-installer]').forEach(b => b.remove()));
  const boutonInstaller = () => installee() ? '' : '<button type="button" class="b contour" data-installer>Installer l’appli</button>';
  /* language flag (owner, 20 Dec 2026: « add languages flag in pos apps »): FR / EN per tablet, switched without reloading (js/app-en.js) */
  const DRAP = { fr: '<rect width="8" height="16" fill="#0055A4"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#EF4135"/>',
    en: '<rect width="24" height="16" fill="#012169"/><path d="M0 0l24 16M24 0L0 16" stroke="#fff" stroke-width="3.200"/><path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.300"/><path d="M12 0v16M0 8h24" stroke="#fff" stroke-width="5"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="3"/>' };
  let langue = (() => { try { return localStorage.getItem('mb-app-langue') === 'en' ? 'en' : 'fr'; } catch { return 'fr'; } })();
  const drap = l => `<svg class="drap" viewBox="0 0 24 16" width="28" height="19" aria-hidden="true">${DRAP[l]}</svg>`;
  const boutonLangue = () => `<div class="langues" role="group" aria-label="Langue" data-brut>${['fr', 'en'].map(l => `<button type="button" class="b clair lg-b" data-langue="${l}" lang="${l}" title="${l === 'fr' ? 'Français' : 'English'}"${l === langue ? ' aria-pressed="true"' : ' aria-pressed="false"'}>${drap(l)}<span>${l.toUpperCase()}</span></button>`).join('')}</div>`;
  const appliquerLangue = async () => { $$('[data-langue]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.langue === langue)));
    if (langue === 'en') { if (!window.MB_EN) await new Promise(ok => { const s = document.createElement('script'); s.src = '/js/app-en.js'; s.onload = s.onerror = ok; document.head.append(s); }); window.MB_EN?.on(); } else window.MB_EN?.off(); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-langue]'); if (!b || b.dataset.langue === langue) return; langue = b.dataset.langue; try { localStorage.setItem('mb-app-langue', langue); } catch { /* private mode: this visit only */ } appliquerLangue(); });
  if (langue === 'en') document.addEventListener('DOMContentLoaded', appliquerLangue); if (langue === 'en' && document.readyState !== 'loading') setTimeout(appliquerLangue);
  document.addEventListener('click', e => { if (!e.target.closest('[data-installer]')) return;
    if (android) { dialogue(`<h2>Installer l’appli</h2><p>L’appli Android imprime aussi les tickets sur l’imprimante de la boutique, sans PC.</p><p><a class="b plein" href="/applis.html">Télécharger l’appli Android</a></p>${invite ? '<p class="aide">Ou la version simple, sans impression directe :</p><p><button type="button" class="b contour" id="simple">Installer la version simple</button></p>' : ''}<div class="fin"><button type="button" class="b contour" data-fermer>Fermer</button></div>`); if ($('#simple')) $('#simple').onclick = () => { invite?.prompt(); invite = null; fermer(); }; return; }
    if (invite) { invite.prompt(); invite = null; return; }
    dialogue(`<h2>Installer l’appli</h2>${ios() ? '<ol><li>Ouvrez cette page dans <b>Safari</b>.</li><li>Touchez <b>Partager</b> (le carré avec une flèche).</li><li>Touchez <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li></ol>' : '<ol><li>Ouvrez cette page dans <b>Chrome</b>.</li><li>Touchez le menu <b>⋮</b> en haut à droite.</li><li>Touchez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li></ol>'}<div class="fin"><button type="button" class="b plein" data-fermer>Compris</button></div>`); });
  /* installed from its own address only */
  if (propre) { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw-tablette.js').catch(() => {}); } else document.querySelector('link[rel=manifest]')?.remove();
  /* new release = the app updates itself (owner, 20 Dec 2026: the counter still showed a removed field). The apps stay open all day, so every 2 minutes
     they compare their own files with the server's; when one changed they reload, but only when nothing is being typed: no dialog open and an empty
     basket at the counter (window.mbOccupe, set by the page) */
  { const F = ['/js/tablette.js', '/js/routines.js', '/js/' + (APP === 'tickets' ? 'tickets' : /cuisine/.test(location.pathname) ? 'cuisine' : 'caisse') + '.js', '/css/tablette.css'];
    const sig = () => Promise.all(F.map(u => fetch(u, { method: 'HEAD', cache: 'no-store' }).then(r => r.ok ? r.headers.get('etag') || r.headers.get('last-modified') || '' : ''))).then(l => l.join('|'));
    let vu = '', neuf = false; sig().then(s => { vu = s; }).catch(() => {});
    setInterval(async () => { try { if (!neuf) { const s = await sig(); if (vu && s && !s.split('|').includes('') && s !== vu) neuf = true; else if (!vu) vu = s; }
      if (neuf && !$('#dlg')?.open && !(window.mbOccupe && window.mbOccupe())) location.reload(); } catch { /* offline: try again later */ } }, window.__MB_MAJ_MS || 120000); }

  const D = () => $('#dlg'), dialogue = (html, large = false) => { const d = D(); d.className = large ? 'large' : ''; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; return d; }, fermer = () => D().open && D().close();
  document.addEventListener('click', e => { if (e.target.closest('[data-fermer]')) fermer(); });

  /* private link (owner, 20 Dec 2026: « have them pre-filled for me »): #id=…&mdp=… fills the sign-in on the device that opens it and is kept there only.
     The part after # never reaches the server, and no password is written in this public file */
  { const h = new URLSearchParams(location.hash.slice(1)); if (h.get('id') && h.get('mdp')) { garder('acces', JSON.stringify([h.get('id'), h.get('mdp')])); history.replaceState(null, '', location.pathname + location.search); } }
  const acces = () => { try { const x = JSON.parse(lire('acces')); return Array.isArray(x) ? x.map(String) : ['', '']; } catch { return ['', '']; } };
  const connexion = (apres, msg = '') => { fermer(); $('#app').innerHTML = `<main class="entree"><form id="cx"><img src="/api/logo" alt="MamaBoon" width="230"><h1>${NOM}</h1><h2>Connexion caissier</h2><p>Chaque personne a son nom et son mot de passe. L’administrateur crée les comptes dans « Utilisateurs », rôle « Caissier ».</p><label>Nom d’utilisateur<input name="nom" autocomplete="username" autocapitalize="none" required value="${esc(acces()[0])}"></label><label>Mot de passe<input name="motdepasse" type="password" autocomplete="current-password" required value="${esc(acces()[1])}"></label><p class="ko" id="cx-m" role="alert">${esc(msg)}</p><button class="b plein">Ouvrir</button>${boutonInstaller()}</form></main>`;
    $('#cx').onsubmit = async e => { e.preventDefault(); const f = e.target, b = f.querySelector('button'); b.disabled = true; try { await api('connexion', { nom: f.nom.value, motdepasse: f.motdepasse.value }); apres(); } catch (x) { $('#cx-m').textContent = x.message; if (x.code === 401) garder('acces', ''); b.disabled = false; } }; };
  const sortir = async apres => { try { await api('deconnexion', {}); } catch { /* the cookie goes at the next sign-in */ } connexion(apres); };
  /* ── how the customer pays, same form in both apps (owner, 20 Dec 2026: mixed payment). One way, or several amounts that must add up to the total;
     with cash: what the customer hands over and the change to give ── */
  const MOY = [['carte', 'Carte'], ['especes', 'Espèces'], ['ticket', 'Ticket Restaurant']], enCents = v => { const t = String(v || '').trim().replace(',', '.'); return t === '' ? 0 : /^\d{1,5}(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : NaN; }, enTexte = c => (c / 100).toFixed(2).replace('.', ',');
  const reglement = (legende, plusTard = false) => `<fieldset class="moyens" id="regl"><legend>${legende}</legend>${[...MOY, ['mixte', 'Plusieurs moyens'], ...(plusTard ? [['', 'Payer plus tard']] : [])].map(([k, t]) => `<label class="choix"><input type="radio" name="m" value="${k}" required> ${t}</label>`).join('')}
      <div class="parts" id="rg-p" hidden>${MOY.map(([k, t]) => `<div class="part"><label for="rg-${k}">${t}</label><input id="rg-${k}" inputmode="decimal" autocomplete="off" placeholder="0,00"><button type="button" class="b contour" data-reste="${k}">Le reste</button></div>`).join('')}<p role="status" id="rg-r"></p></div>
      <div class="parts" id="rg-m" hidden><div class="part"><label for="rg-recu">Espèces reçues</label><input id="rg-recu" inputmode="decimal" autocomplete="off" placeholder="0,00"></div><div class="billets" id="rg-b" role="group" aria-label="Espèces reçues"></div><p role="status" id="rg-d"></p></div><p class="ko" role="alert" id="rg-e"></p></fieldset>`;
  const partsDe = () => MOY.map(([moyen]) => ({ moyen, cents: enCents($('#rg-' + moyen).value) }));
  function brancherReglement(total, prevu) {
    let vuCash = -1; const R = $('#regl');
    const maj = () => { const m = R.querySelector('[name=m]:checked')?.value, P = partsDe(), som = P.reduce((t, p) => t + p.cents, 0), cash = m === 'especes' ? total : m === 'mixte' ? P[1].cents || 0 : 0, recu = enCents($('#rg-recu').value), r = total - som, l = $('#rg-r');
      $('#rg-e').textContent = ''; $('#rg-p').hidden = m !== 'mixte'; $('#rg-m').hidden = !(cash > 0);
      l.className = r === 0 ? 'ok' : r < 0 || Number.isNaN(r) ? 'ko' : ''; l.textContent = Number.isNaN(r) ? 'Montant incorrect.' : r > 0 ? `Reste à payer : ${euro(r)}` : r < 0 ? `Il y a ${euro(-r)} de trop.` : 'Le compte est bon.';
      if (cash !== vuCash) { vuCash = cash; $('#rg-b').innerHTML = [cash, ...[500, 1000, 2000, 5000, 10000, 20000].filter(x => x > cash).slice(0, 3)].map((x, i) => `<button type="button" data-billet="${x}">${i ? x / 100 + ' €' : 'Compte juste'}</button>`).join(''); }
      const d = $('#rg-d'); d.className = !recu ? '' : recu >= cash ? 'rendre' : 'ko'; d.textContent = Number.isNaN(recu) ? 'Montant incorrect.' : !recu ? '' : recu >= cash ? `À rendre : ${euro(recu - cash)}` : `Il manque ${euro(cash - recu)}.`; };
    R.oninput = maj; R.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.reste) { const autres = partsDe().filter(p => p.moyen !== d.reste).reduce((t, p) => t + (p.cents || 0), 0); $('#rg-' + d.reste).value = total > autres ? enTexte(total - autres) : ''; } else if (d.billet) $('#rg-recu').value = enTexte(+d.billet); maj(); };
    /* the split the customer chose in the basket: filled in, staff can change it */
    if (prevu?.length) { R.querySelector(`[value=${prevu.length > 1 ? 'mixte' : prevu[0].moyen}]`).checked = true; if (prevu.length > 1) prevu.forEach(p => { $('#rg-' + p.moyen).value = enTexte(p.cents); }); } maj();
  }
  /** what the form says: { moyen, paiements?, recu? }, or null with the reason shown in the form */
  function lireReglement(total) {
    const non = t => { $('#rg-e').textContent = t; $('#rg-e').scrollIntoView({ block: 'nearest' }); return null; }, moyen = $('#regl [name=m]:checked')?.value; if (moyen === undefined) return non('Choisissez le paiement.'); const x = { moyen }; let cash = moyen === 'especes' ? total : 0;
    if (moyen === 'mixte') { const P = partsDe(); if (P.some(p => Number.isNaN(p.cents))) return non('Montant incorrect.'); const L = P.filter(p => p.cents > 0), r = total - L.reduce((t, p) => t + p.cents, 0); if (r) return non(r > 0 ? `Reste à payer : ${euro(r)}` : `Il y a ${euro(-r)} de trop.`);
      if (L.length === 1) { x.moyen = L[0].moyen; } else x.paiements = L; cash = L.find(p => p.moyen === 'especes')?.cents || 0; }
    if (cash) { const recu = enCents($('#rg-recu').value); if (Number.isNaN(recu)) return non('Montant incorrect.'); if (recu) { if (recu < cash) return non(`Il manque ${euro(cash - recu)}.`); x.recu = recu; } }
    return x;
  }
  /* ── screens used by both apps: one order, e-mail, cancel. agir(id, body, message, button) resolves to the order, or null ── */
  const tel = t => String(t).replace(/[^\d+]/g, '');
  const type = o => o.livraison ? 'Livraison' : o.service === 'place' ? 'Sur place' : o.pos ? 'À emporter' : 'Retrait';
  /* the five steps set by the kitchen (owner, 19 Dec 2026), same words in both apps */
  const ETATS = ['recue', 'acceptee', 'preparation', 'prete', 'remise'], etat = (o, e = o.etape) => ({ recue: 'En attente', acceptee: 'Commencée', preparation: 'En cuisson', prete: 'Prête', remise: o.livraison ? 'Livrée' : 'Remise', annulee: 'Annulée' })[e];
  /* where the order comes from: the website or the counter */
  /* short service number (A042), shown first wherever the order is (owner, 20 Dec 2026) */
  const source = o => (o.num ? `<b class="num">${esc(o.num)}</b>` : '') + (o.pos ? '<span class="src caisse"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 11h16v9H4Z M7 11V4h10v7 M8 15.500h8"/></svg>Caisse</span>' : '<span class="src site"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5.500 5 12.500 0 18c-5-5.500-5-12.500 0-18"/></svg>Site</span>');
  const paye = o => `<span class="paye ${o.paiement.etat}">${o.paiement.etat === 'payee' ? 'Payée' : o.paiement.etat === 'facture' ? 'Sur facture' : 'Non payée'}</span>`;
  const contact = o => `<div class="contact">${o.client.tel ? `<a class="b contour" href="tel:${esc(tel(o.client.tel))}">Appeler ${esc(o.client.tel)}</a>` : ''}${o.client.email ? '<button class="b contour" id="ecrire">Écrire un e-mail</button>' : ''}</div>`;
  function fiche(o, { sous = '', haut = '', boutons = '', agir, raisons }) {
    const actif = !['remise', 'annulee'].includes(o.etape);
    dialogue(`<h2>${type(o)} ${esc(o.heure)} <small>${sous}</small></h2><p>${source(o)} ${esc(o.id)} · ${esc(o.boutiqueNom)} ${paye(o)}</p><p>Commandée le ${new Date(o.creeLe).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })}${o.par ? ', par ' + esc(o.par) : ''}</p>${haut}${o.etape === 'annulee' ? `<p class="ko">Annulée${o.annulation.raison ? ' : ' + esc(o.annulation.raison) : ''}${o.annulation.rembourser ? '. À rembourser au client.' : ''}</p>` : ''}
      <table><tbody>${o.lignes.map(l => `<tr><td><b>${l.q}</b></td><td>${esc(l.nom)} <small>${esc(l.format)}</small></td><td>${euro(l.cents * l.q)}</td></tr>`).join('')}${o.remise ? `<tr><td></td><td>Bonus membre ${String(o.remise.pct).replace('.', ',')} %</td><td>−${euro(o.remise.cents)}</td></tr>` : ''}${o.remiseGroupe ? `<tr><td></td><td>Remise de groupe ${esc(o.remiseGroupe.code)}</td><td>−${euro(o.remiseGroupe.cents)}</td></tr>` : ''}${o.frais ? `<tr><td></td><td>Livraison</td><td>${euro(o.frais)}</td></tr>` : ''}<tr class="tot"><td></td><td>Total</td><td>${euro(o.total)}</td></tr></tbody></table>
      <p><b>${esc(o.paiement.texte)}</b></p>${o.alcool ? '<p class="note">Alcool : vérifier l’âge du client (18 ans)</p>' : ''}${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}${o.etiquettes.length ? `<p>Étiquettes : ${o.etiquettes.map(esc).join(', ')}</p>` : ''}
      <h3>Client</h3><p>${[o.client.nom + (o.client.societe ? ', ' + o.client.societe : ''), o.client.tel, o.client.email, o.client.adresse, o.acces && 'Accès : ' + o.acces, o.livreur && 'Livreur : ' + o.livreur].filter(Boolean).map(esc).join('<br>')}</p>
      ${o.mail ? `<p class="${o.mail.etat === 'ok' ? 'ok' : 'ko'}">${o.mail.etat === 'ok' ? { recue: 'E-mail « commande reçue » envoyé.', confirme: 'E-mail de confirmation envoyé.', annule: 'E-mail d’annulation envoyé.' }[o.mail.type] || 'E-mail envoyé.' : 'E-mail non parti : appelez le client.'}</p>` : ''}${contact(o)}
      <div class="fin">${actif ? '<button class="b danger" id="ann">Annuler la commande</button>' : ''}<button class="b contour" id="impr">Imprimer</button><button class="b contour" data-fermer>Fermer</button>${actif ? boutons : ''}</div>`, true);
    if ($('#ecrire')) $('#ecrire').onclick = () => ecrire(o, agir); if ($('#ann')) $('#ann').onclick = () => annuler(o, agir, raisons); $('#impr').onclick = e => agir(o.id, { action: 'imprimer' }, 'Ticket envoyé à l’imprimante.', e.currentTarget).then(() => { if ($('#impr')) $('#impr').disabled = false; });
  }
  function ecrire(o, agir) { dialogue(`<form id="f"><h2>E-mail à ${esc(o.client.nom)}</h2><p>${esc(o.client.email)}</p><label>Message<textarea name="t" rows="5" maxlength="600" required>Votre commande aura environ 15 minutes de retard. Merci de votre patience.</textarea></label><div class="fin"><button type="button" class="b contour" data-fermer>Retour</button><button class="b plein">Envoyer</button></div></form>`); $('#f').onsubmit = async e => { e.preventDefault(); if (await agir(o.id, { action: 'message', texte: e.target.t.value }, 'E-mail envoyé.', e.target.querySelector('.plein'))) fermer(); }; }
  function annuler(o, agir, raisons) {
    dialogue(`<form id="f"><h2>Annuler la commande de ${esc(o.client.nom)} ?</h2><fieldset><legend>Raison</legend>${Object.entries(raisons).map(([k, t]) => `<label class="choix"><input type="radio" name="r" value="${k}" required> ${esc(t)}</label>`).join('')}</fieldset>
      ${o.client.email ? `<label class="choix"><input type="checkbox" name="p" checked> Prévenir par e-mail : ${esc(o.client.email)}</label><label>Message en plus (facultatif)<textarea name="t" rows="2" maxlength="600"></textarea></label>` : ''}
      ${o.paiement.etat === 'payee' ? `<p class="ko">Cette commande est payée : ${euro(o.total)} à rembourser au client. Le remboursement n’est pas automatique.</p>` : o.acompte ? `<p class="ko">Acompte de ${euro(o.acompte)} : rendu au client, sauf si la raison est « Client absent ».</p>` : ''}
      <div class="fin"><button type="button" class="b contour" data-fermer>Garder la commande</button><button class="b danger">Annuler la commande</button></div></form>`);
    $('#f').onsubmit = async e => { e.preventDefault(); const f = e.target, prevenir = !!f.p && f.p.checked, r = await agir(o.id, { action: 'annuler', raison: f.r.value, message: f.t ? f.t.value.trim() : '', prevenir }, '', f.querySelector('button.danger')); if (!r) return;
      dialogue(`<h2>Commande annulée</h2><p>${prevenir ? `Un e-mail part à ${esc(o.client.email)}.` : 'Le client n’a pas été prévenu par e-mail.'}</p>${r.annulation?.rembourser ? `<p class="ko">À rembourser au client : ${euro(o.paiement.etat === 'payee' ? o.total : o.acompte)}.</p>` : ''}${o.client.tel ? `<p>Pour prévenir par téléphone :</p><p><a class="b plein" href="tel:${esc(tel(o.client.tel))}">Appeler ${esc(o.client.tel)}</a></p>` : ''}<div class="fin"><button class="b contour" data-fermer>Fermer</button></div>`); };
  }
  /* ── printer of this tablet (20 Dec 2026). The Android app gives window.MBNatif (android/…/MainActivity.java); a browser cannot reach a printer ── */
  const boutonImprimante = () => `<button type="button" class="b contour" data-imprimante>${svg('<path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7Z"/>')}Imprimante</button>`;
  const attentes = {}; window.mbNatif = (quoi, x) => { const f = attentes[quoi]; delete attentes[quoi]; f?.(x); };
  const demander = (quoi, f, ms) => new Promise(r => { attentes[quoi] = r; f(); setTimeout(() => { if (attentes[quoi] === r) { delete attentes[quoi]; r(null); } }, ms); });
  /** shops = { key: name } this person may set; b = the one shown first */
  async function imprimante(shops, b) {
    if (!natif) return void dialogue(`<h2>Imprimante</h2><p>Un navigateur ne peut pas parler à une imprimante du réseau. Il faut l’appli Android, qui la cherche et imprime toute seule.</p><p><a class="b plein" href="/applis.html">Télécharger l’appli Android</a></p><p class="aide">Sur iPad : gardez un PC de la boutique allumé avec le « pont » (administration, « Caisse &amp; plateformes »).</p><div class="fin"><button type="button" class="b contour" data-fermer>Fermer</button></div>`);
    if (!shops[b]) b = Object.keys(shops)[0];
    let V; try { V = await api('imprimante?b=' + b); } catch (e) { return dire(e.message, false); }
    const N = JSON.parse(natif.etat()), ici = N.id && V.appareils.some(a => a.id === N.id);
    const d = dialogue(`<h2>Imprimante</h2>${Object.keys(shops).length > 1 ? `<label>Boutique<select id="i-b">${Object.entries(shops).map(([k, n]) => `<option value="${k}"${k === b ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
      <p class="${ici && N.ok ? 'ok' : ici ? 'ko' : ''}" id="i-e">${ici ? `Cette tablette imprime sur ${esc(V.ip)}. ${esc(N.etat)}` : V.actif && V.ip ? `Imprimante de la boutique : ${esc(V.ip)}. Cette tablette n’imprime pas encore.` : 'Aucune imprimante réglée pour cette boutique.'}</p>
      <div class="i-tete"><h3>Imprimantes trouvées</h3><button type="button" class="b contour" id="i-c">Chercher à nouveau</button></div><div id="i-l" aria-live="polite"></div>
      <form id="i-f"><details><summary>Saisir l’adresse à la main</summary><label>Adresse IP<input name="ip" inputmode="decimal" placeholder="192.168.1.50" value="${esc(V.ip)}"></label><label>Port<input name="port" type="number" min="1" max="65535" value="${V.port}"></label><p><button type="button" class="b contour" data-te="">Tester</button> <button type="button" class="b plein" data-ch="">Choisir</button></p></details>
      <div class="i-deux"><label>Papier<select name="large"><option value="48">80 mm</option><option value="32"${V.large === 32 ? ' selected' : ''}>58 mm</option></select></label><label>Copies<select name="copies">${[1, 2, 3].map(n => `<option${n === V.copies ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div></form>
      <p id="i-m" role="status"></p><div class="fin">${ici ? '<button type="button" class="b danger" id="i-s">Ne plus imprimer ici</button>' : ''}<button type="button" class="b contour" data-fermer>Fermer</button></div>`, true);
    const f = $('#i-f'), dit = (t, ok = true) => { const p = $('#i-m'); if (p) { p.textContent = t; p.className = ok ? 'ok' : 'ko'; p.scrollIntoView({ block: 'nearest' }); } }, port = () => Number(f.port.value) || 9100;
    if ($('#i-b')) $('#i-b').onchange = e => imprimante(shops, e.target.value);
    const chercher = async () => { const z = $('#i-l'), c = $('#i-c'); c.disabled = true; z.innerHTML = '<p>Recherche sur le Wi-Fi, quelques secondes…</p>'; const l = await demander('trouve', () => natif.chercher(port()), 45000); if (!z.isConnected) return; c.disabled = false;
      z.innerHTML = l?.length ? `<ul class="i-liste">${l.map(x => `<li><span><b>${esc(x.nom || 'Imprimante')}</b><small>${esc(x.ip)}${ici && x.ip === V.ip ? ', utilisée' : ''}</small></span><button type="button" class="b contour" data-te="${esc(x.ip)}">Tester</button><button type="button" class="b plein" data-ch="${esc(x.ip)}">Choisir</button></li>`).join('')}</ul>${l.length > 1 ? '<p class="aide">Touchez « Tester » : la bonne imprimante sort un petit ticket.</p>' : ''}` : '<p class="ko">Aucune imprimante trouvée. Vérifiez qu’elle est allumée et reliée à la même box que la tablette (pas le Wi-Fi invité), puis cherchez à nouveau.</p>'; };
    $('#i-c').onclick = chercher;
    d.onclick = async e => { const t = e.target.closest('[data-te]'), c = e.target.closest('[data-ch]'), bt = t || c; if (!bt) return; const ip = (bt.dataset.te || bt.dataset.ch || f.ip.value).trim(); if (!ip) return dit('Saisissez l’adresse IP.', false); bt.disabled = true;
      if (t) { dit('Essai en cours…'); const ok = await demander('essai', () => natif.tester(ip, port()), 12000); dit(ok ? `Ticket envoyé à ${ip}. Il est sorti ? Touchez « Choisir ».` : `${ip} ne répond pas.`, !!ok); }
      else try { const r = await api('imprimante', { action: 'associer', boutique: b, ip, port: port(), large: Number(f.large.value), copies: Number(f.copies.value), app: APP, nom: N.modele, appareil: N.id }); natif.demarrer(r.cle, r.id); await api('imprimante', { action: 'essai', boutique: b }); await imprimante(shops, b); $('#i-e').textContent = `Cette tablette imprime sur ${ip}.`; $('#i-e').className = 'ok'; return dire('Imprimante réglée : un ticket d’essai arrive.'); } catch (x) { dit(x.message, false); }
      if (bt.isConnected) bt.disabled = false; };
    if ($('#i-s')) $('#i-s').onclick = async () => { try { await api('imprimante', { action: 'retirer', boutique: b, appareil: N.id }); natif.arreter(); await imprimante(shops, b); } catch (x) { dit(x.message, false); } };
    chercher();
  }
  const brancherImprimante = (D, b) => { const x = $('[data-imprimante]'); if (x) x.onclick = () => imprimante(D.moi.boutique ? { [D.moi.boutique]: D.boutiques[D.moi.boutique] } : D.boutiques, b); };
  return { reglement, brancherReglement, lireReglement, boutonImprimante, brancherImprimante, boutonTete, boutonQui, brancherQui, ETATS, etat, source, tel, type, paye, fiche, annuler, $, $$, esc, euro, lire, garder, api, dire, sonner, sonPret, dialogue, fermer, connexion, sortir, boutonInstaller, boutonLangue };
})();
