/* Shared by the kitchen app and the counter app: sign-in, server calls, sound, screen kept on, install. */
window.MB = (() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], APP = document.body.dataset.app, NOM = { cuisine: 'Cuisine', caisse: 'Caisse' }[APP];
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), euro = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const lire = k => { try { return localStorage.getItem('mb-' + APP + '-' + k) || ''; } catch { return ''; } }, garder = (k, v) => { try { localStorage.setItem('mb-' + APP + '-' + k, v); } catch { /* private mode */ } };
  async function api(chemin, corps) {
    let r; try { r = await fetch('/api/cuisine/' + chemin, { method: corps ? 'POST' : 'GET', headers: corps ? { 'content-type': 'application/json', 'x-mb': '1' } : {}, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined }); }
    catch { const e = new Error('Pas de connexion. Vérifiez le Wi-Fi.'); e.reseau = true; throw e; }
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
  const propre = /kitchenapp|-pos\./i.test(location.hostname), installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const svg = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  /* header of both apps (owner, 19 Dec 2026): install the app, and who is signed in / change cashier */
  const boutonTete = () => `${installee() ? '' : `<button type="button" class="b clair ic" data-installer aria-label="Installer l’appli">${svg('<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M4 20h16"/>')}<span class="li">Installer l’appli</span></button>`}`, boutonQui = moi => `<button type="button" class="b clair ic" id="qui" aria-label="Connecté : ${esc(moi.nom)}. Changer de caissier">${svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')}<span class="lq">${esc(moi.nom)}</span></button>`, boutonsTete = moi => boutonTete() + boutonQui(moi);
  const brancherQui = (moi, partir) => { $('#qui').onclick = () => { dialogue(`<h2>Connecté : ${esc(moi.nom)}</h2><p>Les commandes sont notées à ce nom. Pour changer, la personne suivante saisit son nom et son mot de passe.</p><div class="fin"><button type="button" class="b contour" data-fermer>Retour</button><button type="button" class="b plein" id="chg">Changer de caissier</button></div>`); $('#chg').onclick = partir; }; };
  addEventListener('appinstalled', () => $$('[data-installer]').forEach(b => b.remove()));
  const boutonInstaller = () => installee() ? '' : '<button type="button" class="b contour" data-installer>Installer l’appli</button>';
  document.addEventListener('click', e => { if (!e.target.closest('[data-installer]')) return; if (invite) { invite.prompt(); invite = null; return; }
    dialogue(`<h2>Installer l’appli</h2>${ios() ? '<ol><li>Ouvrez cette page dans <b>Safari</b>.</li><li>Touchez <b>Partager</b> (le carré avec une flèche).</li><li>Touchez <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li></ol>' : '<ol><li>Ouvrez cette page dans <b>Chrome</b>.</li><li>Touchez le menu <b>⋮</b> en haut à droite.</li><li>Touchez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</li></ol>'}<div class="fin"><button type="button" class="b plein" data-fermer>Compris</button></div>`); });
  /* installed from its own address only */
  if (propre) { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw-tablette.js').catch(() => {}); } else document.querySelector('link[rel=manifest]')?.remove();

  const D = () => $('#dlg'), dialogue = (html, large = false) => { const d = D(); d.className = large ? 'large' : ''; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; return d; }, fermer = () => D().open && D().close();
  document.addEventListener('click', e => { if (e.target.closest('[data-fermer]')) fermer(); });

  const connexion = (apres, msg = '') => { fermer(); $('#app').innerHTML = `<main class="entree"><form id="cx"><img src="/assets/logo-fr.webp" alt="MamaBoon Gourmet" width="230"><h1>${NOM}</h1><h2>Connexion caissier</h2><p>Chaque personne a son nom et son mot de passe. L’administrateur crée les comptes dans « Utilisateurs », rôle « Caissier ».</p><label>Nom d’utilisateur<input name="nom" autocomplete="username" autocapitalize="none" required></label><label>Mot de passe<input name="motdepasse" type="password" autocomplete="current-password" required></label><p class="ko" id="cx-m" role="alert">${esc(msg)}</p><button class="b plein">Ouvrir</button>${boutonInstaller()}</form></main>`;
    $('#cx').onsubmit = async e => { e.preventDefault(); const f = e.target, b = f.querySelector('button'); b.disabled = true; try { await api('connexion', { nom: f.nom.value, motdepasse: f.motdepasse.value }); apres(); } catch (x) { $('#cx-m').textContent = x.message; b.disabled = false; } }; };
  const sortir = async apres => { try { await api('deconnexion', {}); } catch { /* the cookie goes at the next sign-in */ } connexion(apres); };
  /* ── screens used by both apps: one order, e-mail, cancel. agir(id, body, message, button) resolves to the order, or null ── */
  const tel = t => String(t).replace(/[^\d+]/g, '');
  const type = o => o.livraison ? 'Livraison' : o.service === 'place' ? 'Sur place' : o.pos ? 'À emporter' : 'Retrait';
  /* the five steps set by the kitchen (owner, 19 Dec 2026), same words in both apps */
  const ETATS = ['recue', 'acceptee', 'preparation', 'prete', 'remise'], etat = (o, e = o.etape) => ({ recue: 'En attente', acceptee: 'Commencée', preparation: 'En cuisson', prete: 'Prête', remise: o.livraison ? 'Livrée' : 'Remise', annulee: 'Annulée' })[e];
  /* where the order comes from: the website or the counter */
  const source = o => o.pos ? '<span class="src caisse"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 11h16v9H4Z M7 11V4h10v7 M8 15.500h8"/></svg>Caisse</span>' : '<span class="src site"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5.500 5 12.500 0 18c-5-5.500-5-12.500 0-18"/></svg>Site</span>';
  const paye = o => `<span class="paye ${o.paiement.etat}">${o.paiement.etat === 'payee' ? 'Payée' : o.paiement.etat === 'facture' ? 'Sur facture' : 'Non payée'}</span>`;
  const contact = o => `<div class="contact">${o.client.tel ? `<a class="b contour" href="tel:${esc(tel(o.client.tel))}">Appeler ${esc(o.client.tel)}</a>` : ''}${o.client.email ? '<button class="b contour" id="ecrire">Écrire un e-mail</button>' : ''}</div>`;
  function fiche(o, { sous = '', haut = '', boutons = '', agir, raisons }) {
    const actif = !['remise', 'annulee'].includes(o.etape);
    dialogue(`<h2>${type(o)} ${esc(o.heure)} <small>${sous}</small></h2><p>${source(o)} ${esc(o.id)} · ${esc(o.boutiqueNom)} ${paye(o)}</p><p>Commandée le ${new Date(o.creeLe).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })}${o.par ? ', par ' + esc(o.par) : ''}</p>${haut}${o.etape === 'annulee' ? `<p class="ko">Annulée${o.annulation.raison ? ' : ' + esc(o.annulation.raison) : ''}${o.annulation.rembourser ? '. À rembourser au client.' : ''}</p>` : ''}
      <table><tbody>${o.lignes.map(l => `<tr><td><b>${l.q}</b></td><td>${esc(l.nom)} <small>${esc(l.format)}</small></td><td>${euro(l.cents * l.q)}</td></tr>`).join('')}${o.remise ? `<tr><td></td><td>Bonus membre ${String(o.remise.pct).replace('.', ',')} %</td><td>−${euro(o.remise.cents)}</td></tr>` : ''}${o.frais ? `<tr><td></td><td>Livraison</td><td>${euro(o.frais)}</td></tr>` : ''}<tr class="tot"><td></td><td>Total</td><td>${euro(o.total)}</td></tr></tbody></table>
      <p><b>${esc(o.paiement.texte)}</b></p>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}${o.etiquettes.length ? `<p>Étiquettes : ${o.etiquettes.map(esc).join(', ')}</p>` : ''}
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
  return { boutonTete, boutonQui, boutonsTete, brancherQui, ETATS, etat, source, tel, type, paye, fiche, annuler, $, $$, esc, euro, lire, garder, api, dire, sonner, sonPret, dialogue, fermer, connexion, sortir, boutonInstaller };
})();
