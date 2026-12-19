/* MamaBoon Gourmet — admin page */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const euro = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const api = async (chemin, corps) => {
    const r = await fetch('/api/admin/' + chemin, corps === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json', 'x-mb': '1' }, body: JSON.stringify(corps) });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(b.erreur || 'Erreur'); e.code = r.status; throw e; }
    return b;
  };
  const dire = (t, ok = true) => { const m = $('#msg'); m.textContent = t; m.className = ok ? 'ok' : 'ko'; };
  const NOMS = { stancer: 'Stancer : carte bancaire (recommandé, frais les plus bas)', mypos: 'myPOS : carte bancaire', square: 'Square : carte bancaire', stripe: 'Stripe : carte bancaire, Visa, Mastercard, Apple Pay, Google Pay', paypal: 'PayPal', mollie: 'Mollie : carte bancaire et moyens européens', boutique: 'Paiement au retrait, en boutique' };
  const CHAMPS = { secretKey: 'Clé secrète (sk_live_… ou sk_test_…)', webhookSecret: 'Secret du webhook (whsec_…)', clientId: 'Client ID', clientSecret: 'Secret', apiKey: 'Clé API (live_… ou test_…)', configPack: 'Pack de configuration', accessToken: 'Jeton d’accès (access token)', locationId: 'Identifiant d’établissement (location ID)' };
  const NOMCHAMP = { 'stancer.secretKey': 'Clé secrète (sprod_… ou stest_…)' };
  const MODES = { paypal: 'paypalMode', square: 'squareMode', mypos: 'myposMode' };
  /* public prices read on the providers' own pages on 19 Dec 2026: [provider, offer, monthly fee, % and fixed fee for an ordinary EEA consumer card, other cards, source, note] */
  const TARIFS_LE = '19/12/2026';
  const TARIFS = [
    ['stancer', 'Stancer', 0, .7, .15, 'Hors EEE : 2,5 % + 0,25 €', 'https://stancer.com/fr/pricing-conditions.pdf', 'Grille officielle datée d’août 2024. Certaines cartes plus chères sont facturées au coût réel + 10 %.'],
    ['mypos', 'myPOS One', 0, 2.19, .2, 'Autres cartes et Amex : 3,19 % + 0,20 €', 'https://www.mypos.com/fr-fr/pricing-and-fees', ''],
    ['mypos', 'myPOS Plus', 19, 1.39, .15, 'Autres cartes et Amex : 2,99 % + 0,15 €', 'https://www.mypos.com/fr-fr/pricing-and-fees', ''],
    ['mypos', 'myPOS Pro', 39, 1.29, .1, 'Autres cartes et Amex : 2,99 % + 0,10 €', 'https://www.mypos.com/fr-fr/pricing-and-fees', ''],
    ['square', 'Square', 0, 1.4, .25, 'Royaume-Uni et hors EEE : 2,9 % + 0,25 €', 'https://squareup.com/fr/fr/payments/our-fees', ''],
    ['stripe', 'Stripe', 0, 1.5, .25, 'Cartes premium : 2,8 % + 0,25 € ; Royaume-Uni : 2,5 % + 0,25 € ; hors EEE : 3,15 % + 0,25 €', 'https://stripe.com/fr/pricing', ''],
    ['mollie', 'Mollie, réseau Cartes Bancaires', 0, 1.2, .25, 'Cartes professionnelles : 2,9 % + 0,25 €', 'https://www.mollie.com/fr/pricing', ''],
    ['mollie', 'Mollie, Visa et Mastercard', 0, 1.8, .25, 'Professionnelles et Amex : 2,9 % + 0,25 € ; hors EEE : 3,25 % + 0,25 €', 'https://www.mollie.com/fr/pricing', ''],
    ['paypal', 'PayPal', 0, 2.9, .35, 'Client au Royaume-Uni : + 1,29 % ; hors EEE : + 1,99 %', 'https://www.paypal.com/fr/business/paypal-business-fees', 'Paiement par carte sans compte PayPal : 1,2 % + 0,35 €.']
  ];
  /* meal-voucher issuers: the commission is due whatever the technical route */
  const TR_EMETTEURS = [
    ['Edenred (Ticket Restaurant)', '3,80 % + 0,55 % de frais techniques', '1,10 € HT par semaine d’activité, plus l’ouverture du compte (15 à 20 € HT, une fois)', [4.35, 0], '01 74 31 86 00', 'https://click.edenred.fr/redforce/marchand/epm/tarifs_prestations_ticket%20restaurant.pdf', 'grille officielle, 5 janvier 2026'],
    ['Pluxee (ex-Sodexo)', '3,9 % + 0,08 €', '2,50 à 15 € par mois selon le chiffre d’affaires', [3.9, .08], '09 69 39 77 47', 'https://www.ecomstream.eu/payment-methods/what-is-titres-restaurant/', 'comparatif, à confirmer auprès de Pluxee'],
    ['Swile et Bimpli', '3,85 % HT + 0,04 € (les 0,04 € sont offerts sur les cartes Swile)', 'Aucun relevé', [3.85, .04], '05 61 61 10 40', 'https://www.ecomstream.eu/payment-methods/what-is-titres-restaurant/', 'comparatif, à confirmer auprès de Swile'],
    ['Up Déjeuner', '0,55 % + 0,30 % + 0,06 €, plus une commission non publiée', 'Sur devis', null, '0 825 084 288', 'https://www.ecomstream.eu/payment-methods/what-is-titres-restaurant/', 'comparatif, à confirmer auprès d’Up']
  ];
  const TR_TARIFS = [
    ['Stripe (accès anticipé)', 'Non publié', 'Non publié (Swile : tarif carte Stripe habituel)', 'Pluxee, Up Déjeuner, Bimpli, Swile. Pas Edenred.', 'https://docs.stripe.com/payments/meal-vouchers/fr-meal-vouchers'],
    ['CONECS', '0 €', '0 € chez CONECS ; seul le prestataire de paiement facture', 'Cartes labellisées CONECS', 'https://www.conecs.fr/faq/'],
    ['Lyra (PayZen), offre Go', '17,50 € HT, mise en service 174 € HT', '0,20 € par paiement CONECS (indicatif) ; 100 transactions incluses, puis 0,10 € HT. À confirmer par devis.', 'Bimpli, Up Déjeuner, Pluxee', 'https://www.payzen.eu/tarifs/'],
    ['Edenred en direct', 'Voir la commission Edenred ci-dessus', 'Coût du raccordement en ligne non publié', 'Edenred seulement', 'https://www.edenred.fr/ticket-restaurant/comment-accepter-ticket-restaurant'],
    ['Clickeat Pro', '59 € HT par boutique, installation 299 € HT, engagement 1 an', '1 % + 0,10 € par paiement, plus 1 % de frais techniques par commande', 'Tous les titres, selon Clickeat', 'https://www.click-eat.fr/tarifs'],
    ['Viva.com (autre choix)', '4,99 à 19,99 €', '0,15 € par paiement CONECS', 'Cartes CONECS', 'https://www.ecomstream.eu/payment-methods/what-is-titres-restaurant/'],
    ['Sogecommerce, Société Générale (autre choix)', '33 €, mise en service 300 €', 'Option CONECS gratuite', 'Cartes CONECS', 'https://www.ecomstream.eu/payment-methods/what-is-titres-restaurant/']
  ];
  const pct = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %';
  const lienX = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const hook = m => `<code>${esc(etat.base)}/api/pay/${m}/webhook</code>`;
  /* full setup of each card provider; the last steps are the same for all */
  const FIN_GUIDE = m => [
    `Collez ${m === 'mypos' ? 'le pack' : 'les clés'} dans les champs ci-dessus, puis « Enregistrer les clés ». Elles sont chiffrées ; ne les envoyez jamais par message.`,
    ...(MODES[m] ? ['Réglez « Mode » sur « Mode réel » quand vous utilisez les clés réelles. Les clés de test ne marchent qu’en « Bac à sable ».'] : []),
    'Cliquez « Tester la connexion » : le message doit être vert et indiquer « mode réel ».',
    'Cochez « Proposer aux clients », et vérifiez que « Ouvrir la boutique aux clients » est coché en haut de cette page.',
    `Passez une vraie petite commande avec votre carte, vérifiez qu’elle est « Payée » dans « Commandes en ligne », puis remboursez-la depuis votre espace prestataire.`
  ];
  const GUIDES = {
    stancer: () => [`Créez votre compte sur ${lienX('https://manage.stancer.com/', 'manage.stancer.com')} : SIRET, pièce d’identité du dirigeant, IBAN de la société.`, 'Attendez la validation du compte : sans elle, seule la clé de test (stest_…) fonctionne.', 'Dans la rubrique développeurs, copiez la clé secrète réelle (elle commence par sprod_).', `Si votre espace propose une adresse de notification (webhook), collez-y ${hook('stancer')}`],
    mypos: () => [`Ouvrez un compte professionnel sur ${lienX('https://www.mypos.com/fr-fr', 'mypos.com')} et choisissez le forfait (One, Plus ou Pro, voir le tableau des prix).`, 'Faites vérifier l’entreprise : SIRET, pièce d’identité, adresse.', `Dans l’espace marchand, ajoutez une boutique en ligne avec l’adresse du site : <code>${esc(etat.base)}</code>`, 'Dans l’intégration de cette boutique, générez le pack de configuration et copiez-le en entier.', 'Aucun webhook à saisir : le site donne son adresse à myPOS à chaque paiement.', 'À savoir : myPOS ne peut pas encaisser l’acompte de 50 % du Ticket Restaurant papier. Pour cette option, il faut Stancer, Square, Stripe, Mollie ou PayPal.'],
    square: () => [`Créez un compte sur ${lienX('https://squareup.com/fr/fr', 'squareup.com')} et faites-le valider (SIRET, pièce d’identité, IBAN).`, `Ouvrez ${lienX('https://developer.squareup.com/apps', 'l’espace développeurs')} et créez une application, par exemple « Site MamaBoon ».`, 'Passez l’application en « Production », puis copiez le jeton d’accès (access token).', 'Dans « Locations », copiez l’identifiant de l’établissement. Il doit être en euros.', `Dans « Webhooks », ajoutez un abonnement vers ${hook('square')} avec l’événement <code>payment.updated</code>.`],
    stripe: () => [`Créez un compte sur ${lienX('https://dashboard.stripe.com/register', 'stripe.com')} et activez-le : SIRET, pièce d’identité, IBAN.`, 'Dans les réglages des moyens de paiement, activez les cartes, Apple Pay et Google Pay.', `Dans ${lienX('https://dashboard.stripe.com/apikeys', 'Développeurs › Clés API')}, en mode réel, copiez la clé secrète (sk_live_…).`, `Dans « Webhooks », ajoutez l’adresse ${hook('stripe')} avec les événements <code>checkout.session.completed</code> et <code>checkout.session.async_payment_succeeded</code>.`, 'Copiez le secret de ce webhook (whsec_…) : il va dans le deuxième champ.'],
    paypal: () => [`Ouvrez un compte PayPal Business sur ${lienX('https://www.paypal.com/fr/business', 'paypal.com')} et confirmez l’e-mail, l’identité et l’IBAN.`, `Dans ${lienX('https://developer.paypal.com/dashboard/applications', 'l’espace développeurs')}, passez sur « Live » et créez une application.`, 'Copiez le Client ID et le Secret.', `Dans cette application, ajoutez un webhook vers ${hook('paypal')} avec l’événement <code>CHECKOUT.ORDER.APPROVED</code>.`],
    mollie: () => [`Créez un compte sur ${lienX('https://www.mollie.com/fr', 'mollie.com')} et complétez le dossier : SIRET, pièce d’identité, IBAN.`, 'Dans les moyens de paiement, activez « Cartes Bancaires » (le tarif le plus bas), puis Visa et Mastercard.', `Dans ${lienX('https://my.mollie.com/dashboard/developers/api-keys', 'Développeurs › Clés API')}, copiez la clé réelle (live_…).`, 'Aucun webhook à saisir : Mollie reçoit l’adresse automatiquement.']
  };
  const guidePaie = m => GUIDES[m] ? `<details class="pf-guide" open><summary>Configuration complète, étape par étape</summary><ol>${[...GUIDES[m](), ...FIN_GUIDE(m)].map(x => `<li>${x}</li>`).join('')}</ol></details>` : '';
  const prixPaie = m => { const l = TARIFS.filter(t => t[0] === m); return l.length ? `<p class="pf-prix">${l.map(t => `<span><b>${t[1]}</b> ${pct(t[3])} + ${euro(t[4])}${t[2] ? `, ${euro(t[2])} par mois` : ', sans abonnement'}</span>`).join('')}</p>` : ''; };
  const TR_DEBUT = ['Demandez l’agrément de chaque boutique (un par SIRET) sur ' + lienX('https://www.cntr.fr/', 'cntr.fr') + '. Comptez un à deux mois. Si la boutique accepte déjà les titres-restaurant, il existe déjà.', 'Signez un contrat avec chaque émetteur voulu (téléphones dans le tableau des émetteurs) et donnez l’IBAN de remboursement.'];
  const TR_ID = 'Demandez un « identifiant CONECS e-commerce » par boutique sur ' + lienX('https://www.conecs.fr/e-commercants/', 'conecs.fr') + '. Celui de la carte de domiciliation ne marche pas en ligne.';
  const TR_FIN = 'Notez les identifiants ci-dessous et passez l’étape à « Identifiants reçus ». Le connecteur du site est ensuite à programmer et à tester avant l’ouverture aux clients.';
  const TR_GUIDES = {
    passerelle: [...TR_DEBUT, 'Configurez d’abord Stripe par carte (voir son guide plus bas).', 'Inscrivez-vous sur la ' + lienX('https://docs.stripe.com/payments/meal-vouchers/fr-meal-vouchers', 'liste d’attente Stripe') + ' et attendez son accord.', 'Déclarez à Stripe le SIRET de chaque boutique (1 à 3 jours ouvrés).', 'Pour Swile, demandez à Swile d’autoriser le paiement en ligne de chaque boutique.', TR_FIN],
    conecs: [...TR_DEBUT, TR_ID, 'Choisissez un prestataire de paiement compatible CONECS (Lyra, Viva.com, Sogecommerce…). L’API directe de CONECS est réservée, sous conditions, aux éditeurs et à ceux qui sont leur propre prestataire.', TR_FIN],
    lyra: [...TR_DEBUT, TR_ID, 'Demandez un devis PayZen avec l’option CONECS sur ' + lienX('https://www.payzen.eu/tarifs/', 'payzen.eu') + ' et signez le contrat.', 'Transmettez à Lyra le SIRET et l’identifiant CONECS e-commerce de chaque boutique.', 'Dans l’espace PayZen, récupérez l’identifiant de boutique et les clés. Gardez les clés secrètes hors de cette page.', TR_FIN],
    edenred: [...TR_DEBUT, 'Appelez Edenred (01 74 31 86 00) : demandez l’acceptation en ligne, son prix et l’accès technique pour votre propre site.', 'Faites préciser par écrit le plafond, les annulations et les remboursements.', TR_FIN],
    clickeat: [...TR_DEBUT, 'Demandez une démonstration sur ' + lienX('https://www.click-eat.fr/tarifs', 'click-eat.fr') + ' et faites confirmer par écrit les titres acceptés et les frais.', 'Signez pour chaque boutique (59 € HT par mois chacune, engagement d’un an).', 'Clickeat installe sa propre page de commande : menu, horaires et caisse sont à régler chez eux.', 'Notez l’avancement ci-dessous. Cette page remplacerait la commande sur notre site : décidez avant de signer.']
  };
  const AIDE = {
    stancer: ['https://manage.stancer.com/', 'La clé se trouve dans votre espace Stancer, rubrique développeurs.'],
    mypos: ['https://merchant.mypos.com/', 'Créez une boutique en ligne dans myPOS, puis copiez son pack de configuration. Choisissez « mode réel » pour encaisser.'],
    square: ['https://developer.squareup.com/apps', 'Événement du webhook : payment.updated. Choisissez « mode réel » pour encaisser.'],
    stripe: ['https://dashboard.stripe.com/apikeys', 'Événements du webhook : checkout.session.completed et checkout.session.async_payment_succeeded.'],
    paypal: ['https://developer.paypal.com/dashboard/applications', 'Événement du webhook : CHECKOUT.ORDER.APPROVED. Choisissez « mode réel » pour encaisser.'],
    mollie: ['https://my.mollie.com/dashboard/developers/api-keys', 'Mollie reçoit l’adresse du webhook automatiquement.']
  };
  /* online meal-voucher card routes (owner, 19 Dec 2026): a record of the owner's steps; none takes money yet */
  const TR_ETATS = { etudier: 'À étudier', demande: 'Demande envoyée', contrat: 'Contrat signé', identifiants: 'Identifiants reçus', abandon: 'Abandonné' };
  const TR_ROUTES = () => [
    ['passerelle', 'Passerelle carte existante (Stripe)', 'Garder notre prestataire de carte. Stripe accepte en ligne Pluxee, Up Déjeuner et Bimpli, en accès anticipé sur liste d’attente ; pas la carte Edenred. Swile passe comme une carte Mastercard si Swile accepte le restaurant.', 'agrément CNTR de chaque boutique, accords avec les émetteurs, SIRET de chaque boutique enregistré chez Stripe (1 à 3 jours).', 'https://docs.stripe.com/payments/meal-vouchers/fr-meal-vouchers'],
    ['conecs', 'API CONECS', 'Réseau commun à plusieurs émetteurs de titres-restaurant ; intégration directe sur notre site, sous réserve d’accord.', 'agrément CNTR, identifiant e-commerce CONECS pour chaque boutique, prestataire de paiement compatible CONECS.', ''],
    ['lyra', 'Lyra (PayZen)', 'Paiement en ligne par carte et par titres-restaurant CONECS sur la même page, avec complément par carte si le solde ne suffit pas.', 'contrat Lyra / PayZen, agrément CNTR, identifiant CONECS.', ''],
    ['edenred', 'Edenred (API / intégration)', 'Acceptation directe de la carte Ticket Restaurant® d’Edenred en ligne.', 'contrat d’acceptation Edenred, agrément CNTR.', 'https://www.edenred.fr/ticket-restaurant/comment-accepter-ticket-restaurant'],
    ['clickeat', 'Clickeat', 'Solution de commande en ligne toute faite pour restaurants.', 'abonnement Clickeat ; elle remplacerait une partie de notre propre commande en ligne.', '']
  ];
  const STATUTS = { attente: 'Paiement en attente', a_payer: 'À payer en boutique', payee: 'Payée', prete: 'Prête', retiree: 'Retirée', annulee: 'Annulée' };
  let etat, commandes = [], onglet = 'pilotage', menuEd = null, brouillon = null;
  const filtreEL = { p: '', b: '', q: '' };
  const BOUT_N = { antibes: 'Antibes', sophia: 'Sophia Antipolis', deux: 'Les deux boutiques' };

  function connexion(lien) {
    $('#app').innerHTML = `<form class="boite" id="f"><img src="assets/embleme.png" width="84" alt=""><h1>${lien ? 'Choisir le mot de passe du compte admin' : 'Administration'}</h1>
      ${lien ? '' : '<label>Nom d’utilisateur<input id="nom" autocomplete="username" required maxlength="30" value="admin" autocapitalize="none" spellcheck="false"></label>'}
      <label>Mot de passe${lien ? ' (3 caractères minimum)' : ''}<input type="password" id="mdp" autocomplete="${lien ? 'new-password' : 'current-password'}" required ${lien ? 'minlength="3"' : ''}></label>
      ${lien ? '<label>Encore une fois<input type="password" id="mdp2" autocomplete="new-password" required></label>' : ''}<button class="btn vert">${lien ? 'Enregistrer' : 'Se connecter'}</button><p id="msg" role="status"></p><p><a href="index.html">Retour au site</a></p></form>`;
    $('#mdp').focus();
    $('#f').onsubmit = async e => {
      e.preventDefault();
      if (lien && $('#mdp').value !== $('#mdp2').value) return dire('Les deux mots de passe sont différents.', false);
      try { await api(lien ? 'setup' : 'login', lien ? { lien, motdepasse: $('#mdp').value } : { nom: $('#nom').value.trim().toLowerCase(), motdepasse: $('#mdp').value }); history.replaceState(null, '', 'admin.html'); demarrer(); } catch (x) { dire(x.message, false); }
    };
  }

  /* menu order (owner, 3 Dec 2026), following the Boon OS loop: help | steer | produce | offer | sell | people | money | grow | settings.
     Each person only sees the tabs their account may open. */
  /* menu order set by the owner (4 Dec 2026): Boon Brain > Menus > Commandes > Ventes > Atelier > Stock > Comptabilité > Équipe >
     Inscrits > (target marketing, later) > Franchise > Boon Market; the tabs not in that list follow, in their previous order */
  const MENU = [['pilotage', 'Boon Brain'], ['boutique', 'Ma boutique'], ['|'], ['croisiere', 'Menus'], ['commandes', 'Commandes'], ['enligne', 'Commandes en ligne'], ['ventes', 'Ventes'], ['|'], ['atelier', 'Atelier'], ['stock', 'Stock'], ['|'], ['compta', 'Comptabilité'], ['equipe', 'Équipe'], ['|'], ['inscrits', 'Inscrits'], ['avis', 'Avis clients'], ['franchise', 'Franchise'], ['catalogue', 'Boon Market'], ['|'], ['guide', 'Mode d’emploi'], ['site', 'Site'], ['v2', 'Version du site'], ['bascule', 'Website Switch'], ['paiements', 'Paiements'], ['zelty', 'Caisse & plateformes'], ['utilisateurs', 'Utilisateurs']];
  const moi = () => (etat && etat.moi) || { role: 'admin', sections: [] };
  /* « Commandes en ligne » (owner, 19 Dec 2026) is opened with the same right as « Commandes » */
  const permis = k => (k === 'enligne' && (k = 'commandes'), k === 'guide' || k === 'compte' || (k === 'utilisateurs' || k === 'v2' || k === 'bascule' ? moi().role === 'admin' : moi().role === 'admin' || (moi().sections || []).includes(k)));
  const CACHES = []; /* tabs hidden for now (none: Produits renamed Boon Market, owner 3 Dec 2026) */
  const ongletsVisibles = () => MENU.filter(([k]) => k === '|' || (permis(k) && !CACHES.includes(k))).filter((x, i, l) => x[0] !== '|' || (i > 0 && l[i - 1][0] !== '|' && i < l.length - 1));

  /* Mode d’emploi of every tab (owner, 3 Dec 2026): shown on the Mode d’emploi page and, folded, at the top of each tab */
  const GUIDE = () => [
    ['boutique', 'Ma boutique', 'La page du gérant de boutique : alertes, inventaire du soir, demande de livraison urgente, liens vers son équipe et ses ventes.', 'Le gérant voit sa boutique d’un coup d’œil et prévient l’Atelier à temps, sans rien jeter qui pourrait se vendre.',
      ['Alertes : les plats qui ne tiendront pas jusqu’à la prochaine livraison, les plats sur leur dernier jour avec la remise décidée par Boon Brain, et les invendus à donner au personnel ou à jeter.', 'Inventaire du soir : compter chaque plat à la fermeture ; l’Atelier voit le stock tout de suite.', 'Demande urgente : plats, portions, pour quand ; elle arrive en tête de la liste du chef dans l’Atelier, qui l’accepte puis la marque livrée.', 'Mon équipe et mes ventes : le même planning et les mêmes ventes, limités à la boutique du gérant.', 'Compte gérant : dans Utilisateurs, choisir la boutique du compte et cocher Ma boutique, Équipe et Ventes.']],
        ['pilotage', 'Boon Brain', 'Comment chaque boutique se porte (CA, achats, salaires, frais, bénéfice ou perte), pourquoi le résultat a changé, puis toutes les alertes des autres onglets, la plus urgente en premier.', 'Savoir tout de suite si une boutique perd de l’argent et pourquoi, sans ouvrir cinq onglets ; ne rien oublier (commande, facture, production).', ['Choisissez la boutique (ou Toutes) et la période : aujourd’hui, cette semaine, ce mois.', 'Lisez « Pourquoi ? » : les plus gros écarts en euros par rapport à la période précédente.', 'Traitez ensuite les alertes rouges puis orange avec « Ouvrir ».', 'Traitez les lignes rouges, puis orange, avec « Ouvrir ».', 'Chaque ligne dit quel moteur l’a produite (Prévision, Production, Achats…).', 'En bas : ajoutez vos pics saisonniers (été, Noël…), ils relèvent prévisions, production et achats.']],
        ['enligne', 'Commandes en ligne', 'Toutes les commandes passées sur le site (V1, V2, V3), payées ou non, avec le moyen de paiement et le détail de chaque commande.', 'Voir d’un coup d’œil ce qui est payé, ce qui reste à encaisser et comment chaque client paie.', ['Filtrez par paiement (payées, non payées, acompte), par boutique ou cherchez un nom, un numéro.', 'Ouvrez « Détails » pour les plats, le créneau, le client et l’historique.', 'Les statuts se changent dans l’onglet Commandes.']],
        ['commandes', 'Commandes', 'Les commandes passées sur le site, à préparer ou à encaisser.', 'Ne rater aucune commande web et suivre son statut.', ['La liste se met à jour toutes les 30 secondes.', 'Ouvrez une commande pour voir les articles et le client.', 'Changez son statut quand elle est prête ou remise.']],
        ['stock', 'Stock', 'Ingrédients, recettes, préparations de base, stock par boutique, fournées de la semaine, bons de commande, inventaire.', 'Savoir quoi commander et quand, et connaître le vrai coût de chaque plat.', ['Saisissez ingrédients (prix, fournisseur, délai) et recettes.', '« Quand acheter » et les bons de commande se calculent avec le moteur Prévision.', '« Commande reçue » ajoute le stock et la facture en Comptabilité.', 'Faites un inventaire : l’écart avec le stock théorique est gardé en euros.', 'Un changement de prix est mémorisé : une hausse de plus de 5 % apparaît dans Boon Brain.', 'Fournisseurs : qui livre quoi, délai, jours de livraison, fournisseur de secours et plan B.']],
        /* rewritten for V5, the six cascaded rules (owner, 4 Dec 2026: "update this as well") */
        /* rewritten for V6, the recommended strategy (owner, 4 Dec 2026: "rename V6 recommended strategy, put it first") */
        ['atelier', 'Atelier', 'La cuisine de Sophia prépare tous les plats et livre les deux boutiques. Antibes ne garde aucune réserve.', 'Ne jamais manquer d’un plat, sans jeter, avec le moins de jours de cuisine et de tournées.', ['En haut, « À faire aujourd’hui » : quoi faire, qui, avant quand, avec le bouton. Les problèmes d’abord.', '1 · Compter : il reste = avant + reçu − vendu − jeté. Le soir, la boutique compte. Un écart sans explication met un drapeau 🚩 dans Boon Brain. Les pertes (produits périmés, perdus) se notent ici et s’affichent en haut de Boon Brain.', '2 · Calendrier : l’Atelier choisit tout seul le moins de jours de cuisine et de tournées sans jamais laisser une boutique vide.', '3 · Combien et quand livrer : ce qu’on va vendre jusqu’à la prochaine livraison − ce qu’il reste. Un plat se garde 2 jours (réglable sur sa fiche).', '4 · Cuisiner : « Produire » donne la liste du chef, les meilleures ventes d’abord.', '5 · Acheter : 7 jours d’ingrédients en réserve. Le panier (la liste de courses) est validé par l’administrateur.', '6 · Vérifier : la boutique compte ce qu’elle reçoit et clique « Reçu ».', '<b>Ce que vous gagnez :</b> avec des plats qui se gardent 2 jours, <b>4 jours de cuisine au lieu de 5</b> et <b>3 tournées par semaine au lieu d’une livraison chaque jour d’ouverture (5)</b>, sans rupture. Les chiffres exacts de la semaine sont à l’étape 2.'], 'flux6'],
        ['equipe', 'Équipe', 'Planning de la semaine, masse salariale, CA par heure travaillée, recrutement, fiches salariés.', 'Avoir assez de monde aux heures fortes, sans heures inutiles, et suivre les candidatures.', ['Tapez les horaires dans le planning : tout s’enregistre seul.', 'Ajoutez, retirez ou remplacez quelqu’un pour la semaine.', 'Le tableau « CA par heure travaillée » montre les jours trop chargés en heures.', 'Les salaires estimés passent tout seuls en Comptabilité.', 'Pointage : arrivée et départ de chacun, comparés au planning ; absences, retards et oublis vont dans Boon Brain.']],
        ['ventes', 'Ventes', 'Ce qui se vend : meilleurs et moins bons produits, canaux, boutiques, heures, jours.', 'Décider sur des chiffres (carte, horaires, promotions) et nourrir les prévisions.', ['Importez le fichier CSV de votre caisse ou d’une plateforme (Uber Eats, Deliveroo…) : associez les colonnes une fois, le modèle est gardé pour les fois suivantes.', 'Choisissez la période et la boutique.', 'Ces ventes servent au moteur Prévision, à l’Atelier, au Stock et à la Comptabilité.']],
        ['compta', 'Comptabilité', 'Compte de résultat simplifié, TVA, factures à payer, conseils du mois, export pour l’expert-comptable.', 'Savoir chaque mois si l’on gagne de l’argent et quoi corriger.', ['Ajoutez les dépenses ou laissez les commandes reçues s’ajouter seules.', 'Lisez les conseils : food cost, masse salariale, loyers, pertes.', 'En début de mois, envoyez l’export CSV à votre comptable.', 'Comptage de caisse : chaque soir, fond + espèces du ticket Z contre le tiroir ; les écarts vont dans Boon Brain.']],
        ['catalogue', 'Boon Market', 'Les produits de l’épicerie Boon Market (pas les plats : les plats sont dans Menus et dans l’Atelier) : prix, photo, textes, mise en vente.', 'Mettre le site à jour sans développeur.', ['Cherchez un produit, modifiez-le, enregistrez.', 'Mettez en vente ou retirez de la vente.']],
        ['croisiere', 'Menus', 'Le Menu Gourmet (la carte), le Menu Croisière et les menus que vous créez, chacun avec sa page.', 'Changer la carte ou lancer une offre (brunch, événement…) sans toucher au code.', ['Menu Gourmet : les plats de la carte par rubrique (nom, prix, photo, en vente ou masqué) ; leurs fiches ingrédients sont dans l’Atelier.', 'Croisière : plats, prix, thème, photos.', '« Créer un menu » : rubriques, plats, prix, photos.', 'Gardez-le en brouillon et vérifiez avec « Aperçu », puis cochez « Publié ».']],
        ['franchise', 'Franchise', 'Les textes de la page franchise : « MamaBoon Antibes cherche son futur franchisé ! » en haut, puis « Ouvrez votre MamaBoon ».', 'Présenter le projet de franchise et recevoir des candidatures.', ['Modifiez la bannière et l’annonce MamaBoon Antibes, puis titre, textes, blocs et choix du formulaire.', 'Choisissez l’e-mail qui reçoit les candidatures, ou masquez la page.']],
        ['inscrits', 'Inscrits', 'Les personnes inscrites aux dégustations et promotions.', 'Garder le contact avec vos clients.', ['Téléchargez la liste (CSV) et importez-la dans votre outil d’envoi d’e-mails.']],
        ['avis', 'Avis clients', 'Les avis laissés avec le bouton « Donnez votre avis » en bas de chaque page : note, boutique, message, plat souhaité, idée.', 'Savoir ce qui plaît, ce qu’il faut améliorer et ce que les clients aimeraient, et leur répondre.', ['Chaque nouvel avis arrive aussi en alerte WhatsApp (quand le PC du bureau est allumé).', 'Répondez par e-mail quand le client a laissé son adresse.', 'Retirez un avis une fois traité si vous le souhaitez.']],
        ['site', 'Site', 'La fréquentation du site : visiteurs, pages, d’où ils viennent, pays, appareils, carte des clics.', 'Savoir si le site attire et ce que les visiteurs font.', ['Choisissez la période.', '« Ne plus compter mon adresse » pour ne pas fausser les chiffres.']],
        ['v2', 'Version du site', 'Le choix entre la V1 (le site d’origine) et la V2 (commande en deux étapes), et les réglages de la V2 : créneaux, livraison, meilleures ventes, entreprises, devis et ventes.', 'Changer de version sans développeur, et revenir en arrière à tout moment.', ['« Voir la V2 » : passez une commande d’essai, rien n’est encaissé.', 'Vérifiez la liste « Avant d’ouvrir la V2 ».', 'Réglez chaque boutique : préparation, créneaux, zones et frais de livraison.', '« Mettre la V2 en ligne ». Pour revenir : « Mettre la V1 en ligne ».']],
        ['bascule', 'Website Switch', 'Le bouton qui envoie les visiteurs de mamaboon.fr vers le nouveau site, ou qui les laisse sur l’ancien.', 'Mettre le nouveau site en service sans toucher au domaine, aux e-mails ni à WordPress, et revenir en arrière en un clic.', ['Une seule fois : collez la ligne dans WordPress (étape 1 de la page).', 'Cliquez sur « Vérifier l’installation ».', 'Essayez avec le lien d’essai : vous seul voyez le changement.', '« Envoyer les visiteurs vers le nouveau site ». Pour revenir : « Revenir à l’ancien site ».']],
        ['paiements', 'Paiements', 'Les moyens de paiement en ligne et leurs clés.', 'Encaisser sur le site en toute sécurité.', ['Enregistrez les clés du prestataire, vérifiez-les, puis activez le moyen de paiement.']],
        ['zelty', 'Caisse & plateformes', 'Nos applis pour tablette (Caisse et Cuisine), l’imprimante de tickets, votre caisse (Zelty, Lightspeed, SumUp…), le lien « Commander en ligne » de chaque boutique, et l’envoi des commandes du site à la caisse via HubRise.', 'Éviter de ressaisir les commandes web en caisse et garder le site lié à votre outil de commande.', ['Applis Caisse et Cuisine : ouvrez leur adresse sur la tablette, connectez-vous, puis « Installer l’appli ».', 'Pour l’équipe, créez un compte dans « Utilisateurs » avec l’onglet « Commandes » coché et sa boutique choisie.', 'Choisissez votre caisse et les liens de commande en ligne.', 'Reliez chaque boutique, puis vérifiez qu’une commande test arrive en caisse.']],
        ['utilisateurs', 'Utilisateurs', 'Les comptes du back office : un nom d’utilisateur et un mot de passe par personne, et les onglets que chacun peut ouvrir.', 'Donner accès au stock ou au planning sans montrer les salaires, les ventes ou les clés de paiement.', ['« Ajouter une personne » : nom, mot de passe, onglets cochés.', 'Changez les onglets d’un compte puis « Enregistrer les droits » : la personne est déconnectée et retrouve ses nouveaux droits.', 'Désactivez un compte quand quelqu’un part ; chacun change son mot de passe dans « Mon compte ».']]];
  /* the Atelier circuit as a coloured cycle (owner, 5 Dec 2026: "add a simplified friendly coloured version of this in the mode
     d'emploi", "or a cycle circle"): 8 stops clockwise, each arrow = what happens next; the centre = what runs all the time */
  const FLUX6 = () => { const N = [['st', 'Combien il reste ?', '🌙 compté le soir · écart → 🚩'], ['pl', 'Combien on va vendre ?', '📈 même jour, 4 semaines'], ['pl', 'Combien et quand livrer ?', '🚚 + 1 jour de secours'],
      ['ok', 'Combien cuisiner ?', '🍳 meilleures ventes d’abord'], ['q', 'Quoi acheter ?', '🧺 le panier, validé'], ['st', 'Livrer et vérifier', '✅ la boutique clique « Reçu »']];
    const C = { st: ['#e3f4df', '#5aa646', '#1b5e20'], q: ['#fff4cc', '#e0b100', '#5c4400'], pl: ['#efe9fb', '#8f74d6', '#3d2a7a'], ok: ['#e3f0fb', '#5b9bd5', '#0d3c61'] };
    const R = 250, cx = 350, cy = 322, ang = k => (-90 + k * 360 / N.length) * Math.PI / 180, P = (k, r = R) => [cx + r * Math.cos(ang(k)), cy + r * Math.sin(ang(k))];
    /* each arrow starts and ends just outside the boxes (box 192×64 + 8 px), whatever the box's place on the circle */
    const sort = (k, s) => { const [x0, y0] = P(k); let d = 0; while (d < 0.6) { d += 0.005; const t = ang(k) + s * d; if (Math.abs(cx + R * Math.cos(t) - x0) > 118 || Math.abs(cy + R * Math.sin(t) - y0) > 40) break; } return d; };
    const arc = k => { const a1 = ang(k) + sort(k, 1), a2 = ang(k + 1) - sort(k + 1, -1), p = t => `${(cx + R * Math.cos(t)).toFixed(1)} ${(cy + R * Math.sin(t)).toFixed(1)}`; return `<path d="M ${p(a1)} A ${R} ${R} 0 0 1 ${p(a2)}" class="f6-arc" marker-end="url(#f6-fl)"/>`; };
    const noeud = ([c, t1, t2], k) => { const [x, y] = P(k), [f, s, tx] = C[c], xt = (x + 8).toFixed(1); return `<g data-f6-i="${k}" role="button" tabindex="0" aria-label="Étape ${k + 1} : ${t1} (ouvrir dans « Comment ça marche »)"><title>Étape ${k + 1} : ouvrir dans « Comment ça marche »</title><rect x="${(x - 110).toFixed(1)}" y="${(y - 32).toFixed(1)}" width="220" height="64" rx="16" fill="${f}" stroke="${s}" stroke-width="2.5"/><circle cx="${(x - 110).toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="${s}" stroke="#fff" stroke-width="2.5"/><text x="${(x - 110).toFixed(1)}" y="${(y + 5.5).toFixed(1)}" text-anchor="middle" class="f6-n">${k + 1}</text><text x="${xt}" y="${(y - 5).toFixed(1)}" text-anchor="middle" class="f6-t1" fill="${tx}">${t1}</text><text x="${xt}" y="${(y + 17).toFixed(1)}" text-anchor="middle" class="f6-t2" fill="${tx}">${t2}</text></g>`; };
    return `<div class="f6"><p class="f6-t">Le circuit de l’Atelier : les 6 étapes, chaque jour</p><p class="f6-aide">Cliquez une étape pour l’ouvrir dans « Comment ça marche ».</p><svg viewBox="0 0 700 646" class="f6-svg" role="group" aria-label="Le circuit en 6 étapes, les mêmes que « Comment ça marche » : 1 combien il reste, 2 combien on va vendre, 3 combien livrer, 4 combien cuisiner, 5 quoi acheter, 6 livrer et vérifier, puis retour à l’étape 1">
      <defs><marker id="f6-fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#0b3d1f"/></marker></defs>
      ${N.map((x, k) => arc(k)).join('')}
      <circle cx="${cx}" cy="${cy}" r="118" fill="#f6faef" stroke="#cfe3c4" stroke-width="2"/>
      <text x="${cx}" y="${cy - 34}" text-anchor="middle" class="f6-c1">Toute la journée</text>
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" class="f6-c2">🧾 chaque vente</text>
      <text x="${cx}" y="${cy + 18}" text-anchor="middle" class="f6-c2">🗑️ chaque perte notée</text>
      <text x="${cx}" y="${cy + 46}" text-anchor="middle" class="f6-c3">mettent le stock à jour</text>
      ${N.map(noeud).join('')}</svg></div>`; };
  /* steps written "N · Titre : …" are the app's numbered steps: they alone go in the numbered list (prefix dropped, so the list
     number = the step number); lines before them (e.g. the to-do list) and after them (e.g. the gain) are plain paragraphs */
  const etapesHtml = etapes => { const num = e => /^\d+ · /.test(e), i0 = etapes.findIndex(num);
    if (i0 < 0) return `<ol>${etapes.map(e => `<li>${e}</li>`).join('')}</ol>`;
    const i1 = etapes.length - [...etapes].reverse().findIndex(num), p = l => l.map(e => `<p class="g-hors">${e}</p>`).join('');
    return `${p(etapes.slice(0, i0))}<ol start="${etapes[i0].match(/^\d+/)[0]}">${etapes.slice(i0, i1).map(e => `<li>${e.replace(/^\d+ · /, '')}</li>`).join('')}</ol>${p(etapes.slice(i1))}`; };
  /* a click (or Enter) on a stop of the circle opens that step in the explainer ("Comment ça marche"), unfolding it if needed */
  const f6Aller = g => { const k = g.dataset.f6I, bt = () => document.querySelector(`#wf [data-wf-i="${k}"]`); if (!document.getElementById('wf')) return;
    if (!bt()) document.getElementById('wf-plie')?.click(); const b = bt(); if (b) { b.click(); document.getElementById('wf')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
  document.addEventListener('click', e => { const g = e.target.closest && e.target.closest('[data-f6-i]'); if (g) f6Aller(g); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-f6-i]')) { e.preventDefault(); f6Aller(e.target.closest('[data-f6-i]')); } });
  const blocGuide = () => { const x = onglet !== 'guide' && GUIDE().find(([k]) => k === onglet); if (!x) return ''; const [, t, quoi, pb, etapes, schema] = x;
    /* opens unfolded on every tab (owner, 4 Dec 2026: "open mode d'emploi by default on every tab"); a fold lasts until the tab changes */
    return `<details class="carte guide-tab" open><summary><b>📘 Mode d’emploi · ${t}</b> <small>${pb}</small></summary><dl><dt>Ce que c’est</dt><dd>${quoi}</dd><dt>Le problème réglé</dt><dd>${pb}</dd><dt>Comment s’en servir</dt><dd>${etapesHtml(etapes)}</dd></dl>${schema === 'flux6' ? FLUX6() : ''}</details>`; };
  const cadre = contenu => {
    if (!permis(onglet)) onglet = (MENU.find(([k]) => k !== '|' && k !== 'guide' && permis(k)) || ['guide'])[0];
    $('#app').innerHTML = `<header><a href="index.html"><img src="assets/logo-fr.webp" width="200" alt="MamaBoon Gourmet"></a><nav>${ongletsVisibles().map(([k, v]) => k === '|' ? '<span class="sep" aria-hidden="true"></span>' : `<button data-o="${k}" ${k === onglet ? 'aria-current="page"' : ''}>${v}</button>`).join('')}</nav><span class="moi"><button class="lien" data-o="compte" title="Mon compte">${esc(moi().nom || 'admin')}</button><button class="lien" id="sortir">Se déconnecter</button></span></header>
      <main>${moi().defaut ? '<p class="v-demo">Vous utilisez le mot de passe par défaut : changez-le dans <button type="button" class="lien" data-o="compte">Mon compte</button>.</p>' : ''}<p id="msg" role="status"></p>${/<\/h1>/.test(contenu) ? contenu.replace(/<\/h1>/, '</h1>' + blocGuide()) : blocGuide() + contenu}</main>`;
    $$('[data-o]').forEach(b => { b.onclick = () => { onglet = b.dataset.o; menuEd = null; brouillon = null; afficher(); }; });
    $('#sortir').onclick = async () => { await api('logout', {}); connexion(); };
  };
  const action = fn => async (...a) => { try { await fn(...a); } catch (x) { if (x.code === 401) return connexion(); dire(x.message, false); } };

  const vues = {
    ventes() { window.mbVentes(); },
    pilotage() { window.mbGestion('pilotage'); },
    stock() { window.mbGestion('stock'); },
    atelier() { window.mbGestion('atelier'); },
    /* accounts (owner, 3 Dec 2026): admin creates people and chooses which tabs each one may open; checked again on the server */
    utilisateurs() {
      cadre('<h1>Utilisateurs</h1><p>Chargement…</p>');
      action(async () => { const L = await api('utilisateurs'), T = MENU.filter(([k]) => k !== '|' && k !== 'guide' && k !== 'utilisateurs' && k !== 'bascule');
        const btqSel = (u, attr) => `<label>Boutique du gérant <select ${attr}><option value="">Toutes (pas de gérant)</option>${[['sophia', 'Sophia Antipolis'], ['antibes', 'Antibes']].map(([k, v]) => `<option value="${k}"${u && u.boutique === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;
        const MODELE_GERANT = `<div class="u-modele carte-int" id="u-modele" hidden><h3>🏪 Modèle « Gérant de boutique »</h3><p>Onglets cochés : <b>Ma boutique</b>, <b>Équipe</b>, <b>Ventes</b>. Choisir sa boutique ci-dessus. Le gérant peut :</p><ul>
          <li><b>Comptage du soir</b> : il saisit chaque soir les plats restants de sa boutique ; l’Atelier voit ce stock.</li>
          <li><b>Livraison urgente</b> : plats, quantités, « avant » jour et heure, note. La demande arrive en tête de la liste du chef de l’Atelier (Accepter / Refuser, puis Livré) et en alerte rouge dans Boon Brain.</li>
          <li><b>Planning de l’équipe</b> : la même page Équipe que l’administrateur, avec seulement les personnes de sa boutique.</li>
          <li><b>Ventes et caisse</b> : seulement les chiffres de sa boutique. Le serveur filtre : il ne peut pas lire l’autre boutique, même par l’API.</li>
          <li><b>Fin de vie des plats</b> : les plats proches de leur date limite s’affichent avec la remise proposée par Boon Brain, pour les vendre au lieu de les jeter. Après la fermeture, une liste « donner ou jeter » apparaît.</li>
          <li><b>Pas de réglages de l’entreprise</b> : le serveur refuse, et ses enregistrements ne touchent jamais l’autre boutique.</li></ul></div>`;
        const cases = (u, pfx) => `<div class="u-secs">${T.map(([k, v]) => `<label><input type="checkbox" name="${pfx}" value="${k}"${u && (u.role === 'admin' || u.sections.includes(k)) ? ' checked' : ''}${u && u.role === 'admin' ? ' disabled' : ''}> ${v}</label>`).join('')}</div>`;
        cadre(`<h1>Utilisateurs</h1><p>Chaque personne a son nom d’utilisateur et son mot de passe, et ne voit que les onglets cochés. Un administrateur voit tout et gère les comptes. Le serveur vérifie ces droits à chaque action.</p>
          <section class="carte"><h2>Comptes (${L.length})</h2>${L.map(u => `<article class="u-l carte-int" data-u="${esc(u.id)}"><div class="u-tete"><b>${esc(u.nom)}</b><span class="pastille ${u.role === 'admin' ? 'payee' : ''}">${u.role === 'admin' ? 'Administrateur' : u.boutique ? 'Gérant de boutique' : 'Utilisateur'}</span>${u.actif ? '' : '<span class="pastille annulee">Désactivé</span>'}${u.defaut ? '<span class="pastille">Mot de passe par défaut</span>' : ''}${u.boutique ? `<span class="pastille">Gérant · ${u.boutique === 'sophia' ? 'Sophia Antipolis' : 'Antibes'}</span>` : ''}</div>
            ${cases(u, 'sec-' + u.id)}<div class="rang"><label>Rôle <select data-role><option value="utilisateur"${u.role !== 'admin' && !u.boutique ? ' selected' : ''}>Utilisateur</option><option value="gerant"${u.role !== 'admin' && u.boutique ? ' selected' : ''}>Gérant de boutique</option><option value="admin"${u.role === 'admin' ? ' selected' : ''}>Administrateur</option></select></label>${btqSel(u, 'data-btq')}<button type="button" data-enr>Enregistrer les droits</button><button type="button" data-act>${u.actif ? 'Désactiver' : 'Réactiver'}</button><button type="button" data-mdp>Nouveau mot de passe</button>${u.id === moi().id ? '' : '<button type="button" class="lien" data-suppr>Supprimer</button>'}</div></article>`).join('')}</section>
          <form class="carte u-form" id="u-f"><h2>Ajouter une personne</h2><div class="rang"><label>Nom d’utilisateur<input name="nom" required maxlength="30" pattern="[a-z0-9][a-z0-9._-]{1,29}" placeholder="ex. linh" autocapitalize="none"></label><label>Mot de passe<input name="mdp" type="password" required minlength="3" autocomplete="new-password"></label><label>Rôle<select name="role"><option value="utilisateur">Utilisateur</option><option value="gerant">Gérant de boutique</option><option value="admin">Administrateur</option></select></label>${btqSel(null, 'name="btq"')}</div>
            ${MODELE_GERANT}
            <p class="aide">Onglets autorisés. Le rôle « Gérant de boutique » coche Ma boutique, Équipe et Ventes et demande sa boutique ; il ne voit que l’équipe, les comptages et les ventes de sa boutique.</p>${cases(null, 'secs')}<button class="btn vert">Créer le compte</button></form>`);
        const envoi = async corps => { await api('utilisateurs', corps); dire('Enregistré.'); vues.utilisateurs(); };
        /* store manager template (owner, 5 Dec 2026): role "Gérant de boutique" = a normal user tied to one shop with Ma boutique, Équipe and Ventes */
        const GER = ['boutique', 'equipe', 'ventes'];
        const gabarit = (role, btq, boites, carte) => { const maj = () => { const g = role.value === 'gerant'; btq.required = g; if (carte) carte.hidden = !g; if (g) boites().forEach(i => { if (!i.disabled) i.checked = GER.includes(i.value); }); };
          role.addEventListener('change', () => { if (role.value !== 'gerant') btq.value = ''; maj(); });
          btq.addEventListener('change', () => { if (btq.value && role.value !== 'gerant') { role.value = 'gerant'; maj(); } }); maj.init = () => { btq.required = role.value === 'gerant'; if (carte) carte.hidden = role.value !== 'gerant'; }; maj.init(); };
        const roleEnvoye = (role, btq) => { if (role === 'gerant' && !btq) { dire('Choisir la boutique du gérant.', false); return null; } return role === 'gerant' ? 'utilisateur' : role; };
        $$('[data-u]').forEach(a => { const id = a.dataset.u, u = L.find(x => x.id === id);
          gabarit(a.querySelector('[data-role]'), a.querySelector('[data-btq]'), () => $$(`[name="sec-${id}"]`), null);
          a.querySelector('[data-enr]').onclick = action(async () => { const b = a.querySelector('[data-btq]').value, r = roleEnvoye(a.querySelector('[data-role]').value, b); if (!r) return; await envoi({ action: 'modifier', id, role: r, boutique: r === 'admin' ? '' : b, sections: $$(`[name="sec-${id}"]:checked`).map(i => i.value) }); });
          a.querySelector('[data-act]').onclick = action(() => envoi({ action: 'modifier', id, actif: !u.actif }));
          a.querySelector('[data-mdp]').onclick = action(async () => { const m = prompt(`Nouveau mot de passe pour ${u.nom} (3 caractères minimum) :`); if (!m) return; await envoi({ action: 'motdepasse', id, motdepasse: m }); });
          const s = a.querySelector('[data-suppr]'); if (s) s.onclick = action(async () => { if (!confirm(`Supprimer le compte ${u.nom} ?`)) return; await envoi({ action: 'supprimer', id }); }); });
        { const f = $('#u-f'); gabarit(f.role, f.btq, () => $$('[name="secs"]'), $('#u-modele')); }
        $('#u-f').onsubmit = action(async e => { e.preventDefault(); const f = e.target, r = roleEnvoye(f.role.value, f.btq.value); if (!r) return; await envoi({ action: 'creer', nom: f.nom.value.trim().toLowerCase(), motdepasse: f.mdp.value, role: r, boutique: r === 'admin' ? '' : f.btq.value, sections: $$('[name="secs"]:checked').map(i => i.value) }); });
      })();
    },
    compte() {
      const m = moi();
      cadre(`<h1>Mon compte</h1><section class="carte"><p>Connecté en tant que <b>${esc(m.nom || '')}</b> (${m.role === 'admin' ? 'administrateur' : 'utilisateur'}).</p>
        <form id="c-f" class="u-form"><h2>Changer mon mot de passe</h2><div class="rang"><label>Mot de passe actuel<input name="a" type="password" required autocomplete="current-password"></label><label>Nouveau mot de passe<input name="n" type="password" required minlength="3" autocomplete="new-password"></label><label>Encore une fois<input name="n2" type="password" required autocomplete="new-password"></label></div><button class="btn vert">Changer le mot de passe</button></form>
        <p class="aide">Un mot de passe long (une petite phrase) protège mieux les commandes, les salaires et les clés de paiement.</p></section>`);
      $('#c-f').onsubmit = action(async e => { e.preventDefault(); const f = e.target; if (f.n.value !== f.n2.value) return dire('Les deux nouveaux mots de passe sont différents.', false); await api('moi/motdepasse', { ancien: f.a.value, nouveau: f.n.value }); await charger(); afficher(); dire('Mot de passe changé.'); });
    },
    /* "Mode d'emploi" (owner, 3 Dec 2026): for each tab, what it is, the problem it solves, how to use it */
    guide() {
      const G = GUIDE();
      const rangMenu = k => MENU.findIndex(([x]) => x === k), GV = G.filter(([k]) => permis(k)).sort((a, b) => rangMenu(a[0]) - rangMenu(b[0]));
      cadre(`<h1>Mode d’emploi</h1><p>Pour chaque onglet : ce que c’est, le problème qu’il règle, et comment s’en servir. Le système fonctionne sans IA : chaque calcul suit une règle simple, expliquée dans « Boon Brain · Boon OS · moteurs ».</p>
        <nav class="guide-sommaire">${GV.map(([k, t]) => `<a href="#guide-${k}">${t}</a>`).join('')}</nav>
        ${GV.map(([k, t, quoi, pb, etapes]) => `<section class="carte guide" id="guide-${k}"><div class="g-tete"><h2>${t}</h2><button type="button" data-guide-o="${k}">Ouvrir l’onglet</button></div>
          <dl><dt>Ce que c’est</dt><dd>${quoi}</dd><dt>Le problème réglé</dt><dd>${pb}</dd><dt>Comment s’en servir</dt><dd>${etapesHtml(etapes)}</dd></dl></section>`).join('')}`);
      $$('[data-guide-o]').forEach(b => { b.onclick = () => { onglet = b.dataset.guideO; afficher(); scrollTo(0, 0); }; });
    },
    equipe() { window.mbGestion('equipe'); },
    boutique() { window.mbGestion('boutique'); },
    compta() { window.mbGestion('compta'); },
    site() { window.mbSite(); },
    /* V1 / V2 switch and every V2 setting (owner, 13 Dec 2026), in admin-v2.js */
    bascule() { window.mbAdminV2.bascule({ $, $$, esc, cadre, api, dire, action }); },
    v2() { window.mbAdminV2.vue({ $, $$, esc, euro, api, cadre, dire, action, etat }); },
    commandes() {
      const actives = commandes.filter(o => !['retiree', 'annulee', 'attente'].includes(o.statut)), reste = commandes.filter(o => !actives.includes(o));
      const ligne = o => `<article class="cmd"><div><b>${esc(o.id)}</b> <span class="pastille ${o.statut}">${STATUTS[o.statut]}</span>${o.test ? ' <span class="pastille test">TEST, pas d’argent réel</span>' : ''}${o.statut === 'annulee' && o.payeLe ? ' <span class="pastille test">Payée : à rembourser</span>' : ''}${o.acompte ? ` <span class="pastille ${o.acompte.statut === 'paye' ? 'payee' : o.acompte.statut === 'a_rembourser' ? 'test' : ''}">Acompte ${euro(o.acompte.cents / 100)} : ${{ attente: 'pas encore payé', paye: 'payé par carte, remboursé au retrait', rembourse: 'remboursé', a_rembourser: 'à rembourser dans ' + esc(o.acompte.fournisseur), garde: 'conservé (non retirée)' }[o.acompte.statut] || esc(o.acompte.statut)}</span>` : ''}
        <p>${esc(o.client.nom)}, <a href="tel:${esc(o.client.tel)}">${esc(o.client.tel)}</a>, <a href="mailto:${esc(o.client.email)}">${esc(o.client.email)}</a></p>${o.client.societe || o.client.adresse ? `<p>${[o.client.societe, o.client.adresse].filter(Boolean).map(esc).join(', ')}</p>` : ''}<p>${o.mode && o.mode !== 'retrait' ? 'Livraison' : 'Retrait'} <b>${esc(o.date)} ${esc(o.heure || '')}</b> à <b>${o.boutique === 'sophia' ? 'Sophia Antipolis' : 'Antibes'}</b>, ${o.titreResto ? '<b>Ticket Restaurant, au retrait</b>' : o.coursier && o.methode === 'boutique' ? 'paiement à convenir avec le client' : esc(o.methode)}</p>${o.note ? `<p>« ${esc(o.note)} »</p>` : ''}${o.envoi ? `<p class="${o.envoi.etat === 'erreur' ? 'ko' : 'ok'}">${o.envoi.etat === 'ok' ? 'Envoyée à la caisse' : o.envoi.etat === 'non' ? 'Test : non envoyée à la caisse' : 'Pas dans la caisse, à saisir à la main : ' + esc(o.envoi.message)}</p>` : ''}
        <ul>${o.lignes.map(l => `<li>${l.q} × ${esc(l.nom)} (${esc(l.format)})</li>`).join('')}</ul></div><div class="cote"><b class="somme">${euro(o.total / 100)}</b>
        ${['payee', 'a_payer', 'prete'].includes(o.statut) && !o.test && o.envoi?.etat !== 'ok' && Object.values(etat.hubrise.boutiques).some(b => b.relie) ? `<button data-z="${o.id}">Envoyer à la caisse</button>` : ''}${o.statut === 'attente' ? `<button data-v="${o.id}">Vérifier le paiement</button>` : ''}${o.statut === 'a_payer' && !(o.coursier && !o.coursier.confirme) ? `<button data-s="payee" data-id="${o.id}">Marquer payée</button>` : ''}${['payee', 'a_payer'].includes(o.statut) && !(o.coursier && !o.coursier.confirme) ? `<button data-s="prete" data-id="${o.id}">Prête</button>` : ''}${o.statut === 'prete' ? `<button data-s="retiree" data-id="${o.id}">Retirée</button>` : ''}${!['retiree', 'annulee'].includes(o.statut) ? `<button class="lien" data-s="annulee" data-id="${o.id}">Annuler</button>` : ''}</div>${o.v2 ? window.mbAdminV2.detail(o, esc) : ''}</article>`;
      cadre(`<h1>Commandes</h1>${actives.map(ligne).join('') || '<p>Aucune commande à préparer.</p>'}${reste.length ? `<h2>Autres</h2>${reste.map(ligne).join('')}` : ''}<p class="aide">Annuler une commande payée ne rembourse pas : faites le remboursement dans Stripe, PayPal ou Mollie.</p>`);
      window.mbAdminV2.brancher({ $$, api, action, dire, refaire: async () => { await charger(); afficher(); } });
      /* Ticket Restaurant deposit (owner, 18 Dec 2026): « Payée » / « Retirée » refund it; on « Annuler » the shop chooses: kept (not collected) or refunded */
      $$('[data-s]').forEach(b => { b.onclick = action(async () => { const o = commandes.find(x => x.id === b.dataset.id), acpt = o?.acompte?.statut === 'paye'; if (b.dataset.s === 'annulee' && !confirm('Annuler cette commande ?')) return;
        const x = { statut: b.dataset.s }; if (b.dataset.s === 'annulee' && acpt) x.acompte = confirm(`Rembourser l’acompte de ${euro(o.acompte.cents / 100)} au client ?\n\nOK = rembourser (annulation par la boutique)\nAnnuler = le garder (commande non retirée)`) ? 'rembourser' : 'garder';
        await api('orders/' + b.dataset.id, x); await charger(); afficher(); }); });
      $$('[data-z]').forEach(b => { b.onclick = action(async () => { b.disabled = true; const o = await api('hubrise/envoyer', { id: b.dataset.z }); await charger(); afficher(); dire(o.envoi?.etat === 'ok' ? 'Envoyée à la caisse.' : o.envoi?.message || 'Non envoyée.', o.envoi?.etat === 'ok'); }); });
      $$('[data-v]').forEach(b => { b.onclick = action(async () => { const o = await api('orders/' + b.dataset.v, { verifier: true }); await charger(); afficher(); dire(o.payeLe ? 'Paiement confirmé.' : 'Pas encore payé.'); }); });
    },
    /* « Commandes en ligne » (owner, 19 Dec 2026): every order placed on the site (V1, V2, V3), paid or not, how it is paid, and its details */
    enligne() {
      const F = filtreEL, PAY = { stancer: 'Carte bancaire (Stancer)', mypos: 'Carte bancaire (myPOS)', square: 'Carte bancaire (Square)', stripe: 'Carte bancaire (Stripe)', paypal: 'PayPal', mollie: 'Carte bancaire (Mollie)', boutique: 'Au retrait, en boutique', simu: 'Simulateur (essai)', facture: 'Sur facture (entreprise)' };
      const moyen = o => o.coursier ? `Livraison ${esc(o.coursier.livreur || '')}, réglée avec la boutique` : o.titreResto ? 'Ticket Restaurant au retrait' + (o.acompte ? ` + acompte ${euro(o.acompte.cents / 100)} par carte (${esc(PAY[o.acompte.fournisseur] || o.acompte.fournisseur)})` : '') : esc(PAY[o.methode] || o.methode);
      const paye = o => o.payeLe ? ['payee', 'Payée'] : o.statut === 'annulee' ? ['annulee', 'Annulée'] : o.acompte?.statut === 'paye' ? ['', 'Acompte payé, reste à encaisser'] : o.statut === 'attente' ? ['annulee', 'Non payée (paiement pas terminé)'] : ['annulee', 'Non payée, à encaisser'];
      const etatP = o => o.payeLe ? 'payees' : o.acompte?.statut === 'paye' ? 'acompte' : 'nonpayees';
      const q = F.q.trim().toLowerCase(), l = commandes.filter(o => (!F.p || etatP(o) === F.p) && (!F.b || o.boutique === F.b) && (!q || [o.id, o.client?.nom, o.client?.email, o.client?.tel, o.client?.societe].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.creeLe || '').localeCompare(a.creeLe || ''));
      const tot = l.reduce((t, o) => t + (o.statut === 'annulee' ? 0 : o.total), 0), enc = l.reduce((t, o) => t + (o.payeLe && o.statut !== 'annulee' ? o.total : 0), 0);
      const quand = d => d ? new Date(d).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
      cadre(`<h1>Commandes en ligne</h1>
        <section class="carte"><form id="el-f" class="rang"><label>Paiement <select name="p"><option value="">Toutes</option><option value="payees"${F.p === 'payees' ? ' selected' : ''}>Payées</option><option value="nonpayees"${F.p === 'nonpayees' ? ' selected' : ''}>Non payées</option><option value="acompte"${F.p === 'acompte' ? ' selected' : ''}>Acompte payé</option></select></label>
          <label>Boutique <select name="b"><option value="">Les deux</option><option value="antibes"${F.b === 'antibes' ? ' selected' : ''}>Antibes</option><option value="sophia"${F.b === 'sophia' ? ' selected' : ''}>Sophia Antipolis</option></select></label>
          <label>Chercher <input type="search" name="q" value="${esc(F.q)}" placeholder="Nom, e-mail, téléphone, n°"></label></form>
          <p><b>${l.length}</b> commande(s) · total ${euro(tot / 100)} hors annulées · encaissé en ligne ou en boutique ${euro(enc / 100)}</p></section>
        <div class="v-defile"><table class="v-tab el-tab"><thead><tr><th>Passée le</th><th>N°</th><th>Client</th><th>Boutique · réception</th><th>Moyen de paiement</th><th>Paiement</th><th>Total</th><th>Détails</th></tr></thead><tbody>
        ${l.map(o => { const [cl, txt] = paye(o); return `<tr><td>${quand(o.creeLe)}</td><td><b>${esc(o.id)}</b>${o.test ? '<br><span class="pastille test">Essai</span>' : ''}</td><td>${esc(o.client?.nom || '')}<br><small><a href="tel:${esc(o.client?.tel || '')}">${esc(o.client?.tel || '')}</a><br><a href="mailto:${esc(o.client?.email || '')}">${esc(o.client?.email || '')}</a>${o.client?.societe ? '<br>' + esc(o.client.societe) : ''}</small></td>
          <td>${o.boutique === 'sophia' ? 'Sophia Antipolis' : 'Antibes'}<br><small>${o.mode && o.mode !== 'retrait' ? 'Livraison' : 'Retrait'} · ${esc(o.date || '')} ${esc(o.heure || '')}</small></td><td>${moyen(o)}</td><td><span class="pastille ${cl}">${txt}</span><br><small>${esc(STATUTS[o.statut] || o.statut)}</small></td><td><b>${euro(o.total / 100)}</b></td>
          <td><details><summary>Voir</summary><ul>${o.lignes.map(x => `<li>${x.q} × ${esc(x.nom)} (${esc(x.format || '')}) · ${euro(x.cents * x.q / 100)}</li>`).join('')}${o.frais ? `<li>Livraison · ${euro(o.frais / 100)}</li>` : ''}</ul>${o.client?.adresse ? `<p>Adresse : ${esc(o.client.adresse)}</p>` : ''}${o.note ? `<p>Message : ${esc(o.note)}</p>` : ''}${o.paiement?.ref ? `<p><small>Réf. paiement : ${esc(o.paiement.ref)}</small></p>` : ''}<ol class="el-j">${(o.journal || []).map(j => `<li><small>${quand(j.a)}</small> ${esc(j.texte)}</li>`).join('')}</ol></details></td></tr>`; }).join('') || '<tr><td colspan="8">Aucune commande pour ce filtre.</td></tr>'}</tbody></table></div>
        <p class="aide">Les statuts se changent dans l’onglet Commandes. Les commandes de la caisse, d’Uber Eats ou de Deliveroo n’apparaissent pas ici (voir Ventes).</p>`);
      const f = $('#el-f'); f.onchange = () => { Object.assign(filtreEL, Object.fromEntries(new FormData(f))); afficher(); }; f.q.onsearch = f.onchange; f.onsubmit = e => { e.preventDefault(); f.onchange(); };
    },
    paiements() {
      const pret = etat.produits.filter(p => p.vendable).length;
      cadre(`<h1>Paiements</h1>
        ${etat.fort ? '' : '<p class="ko">Mot de passe trop court : choisissez-en un d’au moins 12 caractères (lien créé par lien-admin.sh) avant d’ouvrir la vente.</p>'}${etat.zelty ? '<p class="ko">Toutes les commandes se font sur l’outil de commande de la caisse. Le paiement sur ce site est fermé, même si les réglages ci-dessous sont activés.</p>' : ''}<section class="carte"><h2>Vente en ligne</h2><label class="bascule"><input type="checkbox" id="vente" ${etat.vente ? 'checked' : ''} ${etat.zelty || (!etat.fort && !etat.vente) ? 'disabled' : ''}> Ouvrir la boutique aux clients</label>
        <p class="aide">Il faut aussi au moins un moyen de paiement actif (${etat.methodes.filter(m => m.actif && m.configure).length} actuellement) et des produits mis en vente (${pret} actuellement).</p></section>
        <section class="carte"><h2>Menus Équipe</h2><form id="f-remise"><label>Remise pour 4, 6, 8 et 10 personnes (%)<input name="r" type="number" min="0" max="50" step="1" required inputmode="numeric" value="${etat.remiseEquipe}"></label><div class="rang"><button class="btn vert">Enregistrer la remise</button></div></form><p class="aide">Appliquée aux quatre formules, sur le site et à la commande. 0 = pas de remise. Le déjeuner d’équipe de Sophia (12 repas et plus) n’est pas concerné.</p></section>
        <section class="carte" id="prix-cartes"><h2>Prix de chaque prestataire de carte</h2><div class="v-defile"><table class="pf-tab"><thead><tr><th>Prestataire</th><th>Abonnement</th><th>Par paiement, carte européenne</th><th>Frais sur 12 €</th><th>Sur 30 €</th><th>300 commandes de 14 € par mois</th><th>Autres cartes</th></tr></thead><tbody>${TARIFS.map(([id, n, ab, p, f, autres, src, note]) => `<tr><td><a href="#pay-${id}" data-vers="pay-${id}">${n}</a></td><td>${ab ? euro(ab) + ' / mois' : '0 €'}</td><td><b>${pct(p)} + ${euro(f)}</b></td><td>${euro(12 * p / 100 + f)}</td><td>${euro(30 * p / 100 + f)}</td><td>${euro(ab + 300 * (14 * p / 100 + f))}</td><td>${autres}${note ? `<br><small>${note}</small>` : ''}<br>${lienX(src, 'Source')}</td></tr>`).join('')}</tbody></table></div><p class="aide">Prix publics relevés le ${TARIFS_LE} chez chaque prestataire ; ils peuvent changer, vérifiez avant de signer. La colonne « 300 commandes » est un exemple, abonnement compris. Un seul prestataire de carte suffit. Le guide de configuration est dans la carte de chaque prestataire, plus bas.</p></section>
        <section class="carte" id="titres-resto"><h2>Cartes titres-restaurant, paiement en ligne</h2>
          <p class="ko">Pas encore en service : aucune de ces voies n’encaisse aujourd’hui. Il faut le contrat, puis un connecteur à programmer sur le site. En attendant, le Ticket Restaurant se règle au retrait (avec l’acompte de 50 % par carte).</p>
          <p class="aide">À savoir (documentation Stripe) : plafond de 25 € par jour et par salarié, produits alimentaires seulement (pas les frais de livraison ni l’alcool), complément par une autre carte au-delà ; un paiement en titre-restaurant ne se rembourse pas une fois encaissé. Il faut l’agrément CNTR de chaque boutique.</p>
          <h3>1. Commission de chaque émetteur</h3><p class="aide">Elle est due quelle que soit la solution technique choisie.</p>
          <div class="v-defile"><table class="pf-tab"><thead><tr><th>Émetteur</th><th>Par paiement</th><th>Frais fixes</th><th>Sur 12 €</th><th>Sur 25 € (plafond du jour)</th><th>Contact et source</th></tr></thead><tbody>${TR_EMETTEURS.map(([n, p, fixe, c, tel, src, sn]) => `<tr><td>${n}</td><td><b>${p}</b></td><td>${fixe}</td>${[12, 25].map(x => `<td>${c ? euro(x * c[0] / 100 + c[1]) : 'Sur devis'}</td>`).join('')}<td>${tel}<br>${lienX(src, 'Source')} <small>(${sn})</small></td></tr>`).join('')}</tbody></table></div>
          <h3>2. Prix de chaque solution en ligne</h3><p class="aide">À ajouter à la commission de l’émetteur.</p>
          <div class="v-defile"><table class="pf-tab"><thead><tr><th>Solution</th><th>Par mois et mise en service</th><th>Par paiement</th><th>Cartes acceptées</th><th>Source</th></tr></thead><tbody>${TR_TARIFS.map(([n, m, p, c, src]) => `<tr><td>${n}</td><td>${m}</td><td><b>${p}</b></td><td>${c}</td><td>${lienX(src, 'Source')}</td></tr>`).join('')}</tbody></table></div>
          <p class="aide">Relevé le ${TARIFS_LE}. « Non publié » : le prestataire ne donne son prix que sur demande.</p>
          <h3>3. Configuration de chaque solution</h3>
          ${TR_ROUTES().map(([id, nom, quoi, besoin, lien]) => { const r = (etat.titresResto || {})[id] || {}; return `<form class="tr-route" data-tr="${id}"><h3>${nom} <span class="pastille ${r.etat === 'identifiants' ? 'payee' : r.etat === 'abandon' ? 'annulee' : ''}">${TR_ETATS[r.etat || 'etudier']}</span></h3><p>${quoi}</p><p class="aide">Il faut : ${besoin}${lien ? ` <a href="${lien}" target="_blank" rel="noopener">En savoir plus</a>` : ''}</p>
            <details class="pf-guide" open><summary>Configuration complète, étape par étape</summary><ol>${TR_GUIDES[id].map(x => `<li>${x}</li>`).join('')}</ol></details>
            <label>Où en est-on ?<select name="etat">${Object.entries(TR_ETATS).map(([k, v]) => `<option value="${k}"${(r.etat || 'etudier') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
            <label>Identifiants reçus (n° CNTR, identifiant CONECS, n° de boutique… jamais de clé secrète)<input name="ids" maxlength="300" value="${esc(r.ids || '')}"></label>
            <label>Notes (contact, commissions, délais)<textarea name="note" rows="2" maxlength="600">${esc(r.note || '')}</textarea></label>
            <div class="rang"><button class="btn vert">Enregistrer</button>${r.le ? `<small>Mis à jour le ${new Date(r.le).toLocaleDateString('fr-FR')}</small>` : ''}</div></form>`; }).join('')}</section>
        ${etat.methodes.map(m => `<section class="carte" id="pay-${m.id}"><h2>${NOMS[m.id]}</h2><p><span class="pastille ${m.configure ? (m.actif ? 'payee' : '') : 'annulee'}">${m.configure ? (m.actif ? 'Actif' : 'Prêt, désactivé') : 'Clés à saisir'}</span>${m.test ? ' <span class="pastille test">Mode test : aucun argent encaissé</span>' : ''}</p>${prixPaie(m.id)}
          <label class="bascule"><input type="checkbox" data-m="${m.id}" ${m.actif ? 'checked' : ''} ${m.configure ? '' : 'disabled'}> Proposer aux clients</label>
          ${etat.cles[m.id] ? `<form data-cles="${m.id}">${etat.cles[m.id].map(c => `<label>${NOMCHAMP[m.id + '.' + c.champ] || CHAMPS[c.champ]}${c.defini ? ` <small>enregistrée, finit par …${esc(c.fin)}</small>` : ''}<input type="password" autocomplete="off" name="${c.champ}" placeholder="${c.defini ? 'Laisser vide pour garder' : 'Coller ici'}"></label>`).join('')}
          ${MODES[m.id] ? `<label>Mode <select data-mode="${MODES[m.id]}"><option value="sandbox"${etat[MODES[m.id]] === 'sandbox' ? ' selected' : ''}>Bac à sable (test)</option><option value="live"${etat[MODES[m.id]] === 'live' ? ' selected' : ''}>Mode réel</option></select></label>` : ''}
          <div class="rang"><button class="btn vert">Enregistrer les clés</button><button type="button" data-test="${m.id}">Tester la connexion</button>${etat.cles[m.id].some(c => c.defini) ? `<button type="button" class="lien" data-eff="${m.id}">Effacer les clés</button>` : ''}<span data-res="${m.id}"></span></div>
          <p class="aide">${!['mollie', 'mypos'].includes(m.id) ? `Adresse du webhook : <code>${esc(etat.base)}/api/pay/${m.id}/webhook</code><br>` : ''}${AIDE[m.id][1]} <a href="${AIDE[m.id][0]}" target="_blank" rel="noopener">Obtenir les clés</a></p></form>` : '<p class="aide">Le client règle sur place : espèces, carte ou titres-restaurant acceptés par la boutique.</p>'}${guidePaie(m.id)}</section>`).join('')}`);
      const regler = action(async b => { etat = await api('settings', b); afficher(); dire('Enregistré.'); });
      $$('[data-vers]').forEach(a => { a.onclick = e => { e.preventDefault(); document.getElementById(a.dataset.vers)?.scrollIntoView({ block: 'start' }); }; });
      $('#vente').onchange = e => regler({ vente: e.target.checked });
      $('#f-remise').onsubmit = e => { e.preventDefault(); regler({ remiseEquipe: Number(e.target.r.value) }); };
      $$('[data-mode]').forEach(c => { c.onchange = () => regler({ [c.dataset.mode]: c.value }); });
      $$('[data-m]').forEach(c => { c.onchange = () => regler({ methode: { id: c.dataset.m, actif: c.checked } }); });
      $$('[data-tr]').forEach(f => { f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); regler({ titresResto: { route: f.dataset.tr, etat: d.etat, ids: d.ids, note: d.note } }); }; });
      $$('[data-cles]').forEach(f => { f.onsubmit = action(async e => { e.preventDefault(); etat = await api('keys/' + f.dataset.cles, Object.fromEntries(new FormData(f))); afficher(); dire('Clés enregistrées, chiffrées.'); }); });
      $$('[data-test]').forEach(b => { b.onclick = action(async () => { const r = $(`[data-res="${b.dataset.test}"]`); r.textContent = 'Test en cours…'; const x = await api('test/' + b.dataset.test, {}); r.textContent = x.message; r.className = x.ok ? 'ok' : 'ko'; }); });
      $$('[data-eff]').forEach(b => { b.onclick = action(async () => { if (!confirm('Effacer ces clés ?')) return; const f = b.dataset.eff; etat = await api('keys/' + f, Object.fromEntries(etat.cles[f].map(c => [c.champ, null]))); afficher(); dire('Clés effacées.'); }); });
    },
    zelty() {
      /* "Caisse & plateformes" (owner, 3 Dec 2026): neutral for any client; the till is chosen here, Zelty is one choice (MamaBoon's) */
      const z = etat.hubrise, plats = etat.produits.filter(p => p.vendable || p.rayon === 'trattoria'), ca = etat.caisse || {}, nomC = ca.nom || 'Zelty', BT = typeof BOUTIQUES !== 'undefined' ? BOUTIQUES : {};
      const CAISSES = ['Zelty', 'MamaBoon Caisse', 'Lightspeed', 'SumUp / Tiller', 'Square', 'Innovorder', 'Autre'];
      cadre(`<h1>Caisse & plateformes</h1>
        <section class="carte"><h2>Votre caisse et la commande en ligne</h2><form id="cz" class="u-form"><div class="rang"><label>Votre caisse<select name="nom">${CAISSES.map(c => `<option${c === nomC ? ' selected' : ''} value="${c}">${c === 'MamaBoon Caisse' ? 'MamaBoon Caisse (notre appli)' : c}</option>`).join('')}</select></label></div>
          <p class="aide">Lien « Commander en ligne » de chaque boutique sur le site (votre outil de commande, ou vide pour garder le lien actuel).</p>
          <div class="rang">${Object.entries(BT).map(([k, b]) => `<label>${esc(b.nom)}<input name="l-${k}" type="url" maxlength="300" placeholder="${esc(b.zelty || 'https://…')}" value="${esc((ca.liens || {})[k] || '')}"></label>`).join('')}</div>
          <button class="btn vert">Enregistrer</button></form></section>
        <div id="maison"></div>
        <section class="carte"><h2>Envoyer les commandes du site à votre caisse (HubRise)</h2>${nomC === 'MamaBoon Caisse' ? '<p class="ok">Avec MamaBoon Caisse, les commandes du site arrivent déjà dans l’appli Cuisine : HubRise n’est pas nécessaire. Il sert seulement à envoyer les commandes à une autre caisse.</p>' : ''}${nomC === 'Zelty' ? `<ol class="etapes-z"><li>Créez un compte HubRise et un point de vente par boutique.</li><li>Dans Zelty, MarketPlace, « Hubrise V2 » : touchez Activer et copiez la clé Zelty.</li><li>Dans HubRise, Connexions : ajoutez « Zelty Bridge » et collez-y la clé Zelty (jamais ici).</li><li>Dans HubRise, Paramètres, Developer : créez un client OAuth 2.0 et collez ses deux valeurs ci-dessous.</li><li>Reliez chaque boutique, puis saisissez le code Zelty de chaque plat (le nombre à la fin de l’adresse du produit dans Zelty).</li><li>Faites une vraie petite commande avant d’activer.</li></ol>`
          : `<ol class="etapes-z"><li>Vérifiez sur hubrise.com que ${esc(nomC === 'Autre' ? 'votre caisse' : nomC)} se connecte à HubRise.</li><li>Créez un compte HubRise et un point de vente par boutique, puis reliez-y votre caisse (connexion proposée par HubRise).</li><li>Dans HubRise, Paramètres, Developer : créez un client OAuth 2.0 et collez ses deux valeurs ci-dessous.</li><li>Reliez chaque boutique, puis saisissez le code caisse de chaque plat.</li><li>Faites une vraie petite commande avant d’activer.</li></ol>`}<p class="aide">HubRise est payant : 35 € HT par boutique et par mois d’après son site. Les coordonnées des clients passent par HubRise.</p></section>
        <section class="carte"><h2>Identifiants HubRise</h2><form id="hk">${etat.cles.hubrise.map(c => `<label>${c.champ === 'clientId' ? 'Client ID' : 'Client secret'}${c.defini ? ` <small>enregistré, finit par …${esc(c.fin)}</small>` : ''}<input type="password" name="${c.champ}" autocomplete="off" placeholder="${c.defini ? 'Laisser vide pour garder' : 'Coller ici'}"></label>`).join('')}<div class="rang"><button class="btn vert">Enregistrer</button></div></form></section>
        <section class="carte"><h2>Envoi automatique</h2><label class="bascule"><input type="checkbox" id="ha" ${z.actif ? 'checked' : ''}> Envoyer chaque commande payée à votre caisse (${esc(nomC)})</label><p class="aide">Une commande dont un article n’a pas de code n’est pas envoyée : elle est signalée dans Commandes.</p></section>
        ${Object.entries(z.boutiques).map(([id, b]) => `<section class="carte"><h2>${esc(b.nom)}</h2><p><span class="pastille ${b.relie ? 'payee' : 'annulee'}">${b.relie ? 'Reliée : ' + esc(b.lieu) : 'Non reliée'}</span></p><div class="rang"><button data-hc="${id}">${b.relie ? 'Relier de nouveau' : 'Relier à HubRise'}</button>${b.relie ? `<button class="lien" data-hd="${id}">Déconnecter</button>` : ''}</div><details><summary>Codes caisse des plats <small>${plats.filter(p => b.refs[p.id]).length} sur ${plats.length}</small></summary><form data-hr="${id}"><label>Code du moyen de paiement en ligne (facultatif)<input type="text" name="refPaiement" maxlength="40" value="${esc(b.refPaiement)}"></label><table>${plats.map(p => `<tr><td>${esc(p.nom)}</td><td><input type="text" maxlength="40" data-ref="${esc(p.id)}" value="${esc(b.refs[p.id] || '')}" aria-label="Code ${esc(p.nom)}"></td></tr>`).join('')}</table><button class="btn vert">Enregistrer les codes</button></form></details></section>`).join('')}`);
      if (moi().role === 'admin') window.mbAdminV2.tablettes({ $, $$, esc, api, dire, action });
      $('#cz').onsubmit = action(async e => { e.preventDefault(); const f = e.target; etat = await api('settings', { caisse: { nom: f.nom.value, liens: Object.fromEntries(Object.keys(BT).map(k => [k, f['l-' + k].value.trim()])) } }); afficher(); dire('Enregistré : le site utilise ces liens « Commander en ligne ».'); });
      $('#hk').onsubmit = action(async e => { e.preventDefault(); etat = await api('keys/hubrise', Object.fromEntries(new FormData(e.target))); afficher(); dire('Enregistré, chiffré.'); });
      $('#ha').onchange = action(async e => { const v = e.target.checked; e.target.checked = !v; etat = await api('hubrise/actif', { actif: v }); afficher(); dire('Enregistré.'); });
      $$('[data-hc]').forEach(b => { b.onclick = action(async () => { location.href = (await api('hubrise/connecter', { boutique: b.dataset.hc })).url; }); });
      $$('[data-hd]').forEach(b => { b.onclick = action(async () => { if (!confirm('Déconnecter cette boutique ?')) return; etat = await api('hubrise/deconnecter', { boutique: b.dataset.hd }); afficher(); }); });
      $$('[data-hr]').forEach(f => { f.onsubmit = action(async e => { e.preventDefault(); etat = await api('hubrise/refs', { boutique: f.dataset.hr, refPaiement: f.refPaiement.value, refs: Object.fromEntries([...f.querySelectorAll('[data-ref]')].map(i => [i.dataset.ref, i.value])) }); afficher(); dire('Codes enregistrés.'); }); });
    },
    /* customer feedback from the footer button (owner, 10 Dec 2026) */
    avis() {
      const a = etat.avis || { n: 0, moyenne: 0 }, BQ = { antibes: 'Antibes', sophia: 'Sophia Antipolis', site: 'Site internet' };
      cadre(`<h1>Avis clients</h1><p><b>${a.n}</b> avis${a.notes ? ` · note moyenne <b>${String(a.moyenne).replace('.', ',')} / 5</b> sur ${a.notes} note(s)` : ''}. Les clients les laissent avec le bouton « Donnez votre avis » en bas de chaque page : une note, un message, un plat qu’ils aimeraient, une idée. Ils restent privés ; une alerte WhatsApp vous prévient de chaque nouvel avis.</p>${etat.fort ? '<p class="rang"><a class="btn vert" href="/api/admin/avis.csv">Télécharger les avis (CSV)</a></p><div id="liste-avis"></div>' : '<p class="ko">Pour protéger ces avis, choisissez d’abord un mot de passe d’au moins 12 caractères (lien créé par lien-admin.sh).</p>'}`);
      if (etat.fort) action(async () => { const l = await api('avis'); if (!$('#liste-avis')) return;
        $('#liste-avis').innerHTML = l.length ? `<table class="frais avis-tab"><thead><tr><th>Date</th><th>Note</th><th>Boutique</th><th>Message</th><th>Client</th><th></th></tr></thead><tbody>${l.map(x => `<tr><td>${esc(x.le.slice(0, 10).split('-').reverse().join('/'))}</td>${x.note ? `<td class="avis-note" title="${x.note} sur 5">${'★'.repeat(x.note)}<span>${'★'.repeat(5 - x.note)}</span></td>` : '<td class="avis-sans">—</td>'}<td>${esc(BQ[x.boutique] || x.boutique)}</td><td class="avis-msg">${x.message ? esc(x.message) : ''}${x.plats ? `<p><b>Plat souhaité :</b> ${esc(x.plats)}</p>` : ''}${x.idees ? `<p><b>Idée :</b> ${esc(x.idees)}</p>` : ''}${!x.message && !x.plats && !x.idees ? '<i>Sans message</i>' : ''}${x.page ? `<small>Page : ${esc(x.page)}</small>` : ''}</td><td>${esc(x.prenom)}${x.email ? `${x.prenom ? '<br>' : ''}<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : ''}${x.rappel ? '<br><b class="avis-rep">Souhaite une réponse</b>' : ''}</td><td><button class="lien" data-ret-avis="${esc(x.id)}">Retirer</button></td></tr>`).join('')}</tbody></table>` : '<p>Aucun avis pour l’instant.</p>';
        $$('[data-ret-avis]').forEach(b => { b.onclick = action(async () => { if (!confirm('Retirer cet avis ?')) return; await api('avis/retirer', { id: b.dataset.retAvis }); await charger(); afficher(); }); }); })();
    },
    inscrits() {
      cadre(`<h1>Inscrits</h1><p><b>${etat.inscrits}</b> personne(s) veulent recevoir les dégustations et promotions.</p>${etat.fort ? '<p class="rang"><a class="btn vert" href="/api/admin/abonnes.csv">Télécharger la liste (CSV)</a></p><p class="aide">Le site n’envoie pas d’e-mails : importez la liste dans votre outil d’envoi et mettez dans chaque message le lien de désinscription fourni.</p><div id="liste-ins"></div>' : '<p class="ko">Pour protéger ces adresses, choisissez d’abord un mot de passe d’au moins 12 caractères (lien créé par lien-admin.sh).</p>'}<h2>Comptes clients</h2><p class="aide">Créés par les clients dans leur panier ou à l’accueil. Mot de passe oublié : vérifiez qui appelle (nom, téléphone, dernière commande), puis donnez un mot de passe provisoire ; le client en choisit un nouveau à sa connexion.</p><div id="liste-cpt"></div>`);
      action(async () => { const l = await api('clients'); if (!$('#liste-cpt')) return; $('#liste-cpt').innerHTML = l.length ? `<table class="frais"><tr><th>Client</th><th>E-mail</th><th>Téléphone</th><th>Créé le</th><th>Commandes</th><th></th></tr>${l.map(c => `<tr><td>${esc(c.prenom)} ${esc(c.nom)}</td><td>${esc(c.email)}</td><td>${esc(c.tel)}</td><td>${esc(c.le.slice(0, 10))}</td><td>${c.commandes}</td><td><button class="lien" data-cmdp="${esc(c.id)}">Mot de passe provisoire</button></td></tr>`).join('')}</table>` : '<p>Aucun compte pour l’instant.</p>';
        $$('[data-cmdp]').forEach(b => { b.onclick = action(async () => { if (!confirm('Remplacer le mot de passe de ce client ? Son ancien mot de passe ne marchera plus.')) return; const r = await api('clients/motdepasse', { id: b.dataset.cmdp }); b.outerHTML = `<b>${esc(r.motdepasse)}</b>`; }); }); })();
      if (etat.fort) action(async () => { const l = await api('abonnes'); if (!$('#liste-ins')) return; $('#liste-ins').innerHTML = l.length ? `<table class="frais">${l.map(x => `<tr><td>${esc(x.email)}</td><td>${esc(x.prenom)}</td><td>${esc(x.langue)}</td><td>${esc(x.le.slice(0, 10))}</td><td><button class="lien" data-ret="${esc(x.email)}">Retirer</button></td></tr>`).join('')}</table>` : '<p>Personne pour l’instant.</p>';
        $$('[data-ret]').forEach(b => { b.onclick = action(async () => { if (!confirm('Retirer cette adresse ?')) return; await api('abonnes/retirer', { email: b.dataset.ret }); await charger(); afficher(); }); }); })();
    },
    /* "Menus" tab (owner, 3 Dec 2026): the built-in Menu Croisière and the menus the owner creates (draft until published) */
    croisiere() {
      if (menuEd === 'croisiere') return vues.menuCroisiere();
      if (menuEd === 'gourmet') return vues.menuGourmet();
      if (menuEd) return vues.menuPerso();
      const L = etat.menus || [], nbP = mn => mn.groupes.reduce((t, g) => t + g.plats.length, 0);
      cadre(`<h1>Menus</h1><p>Chaque menu a sa page sur le site. Un nouveau menu reste en <b>brouillon</b> (visible seulement par vous, avec « Aperçu ») jusqu’à ce que vous cochiez « Publié ».</p>
        <section class="carte"><div class="mn-liste">
          <article class="mn-l"><div><b>🍜 Menu Gourmet</b><small>Sophia et Antibes · la carte : plats, prix, photos, en vente ou masqués</small></div><span class="pastille payee">En ligne</span><div class="rang"><a class="lien" href="index.html#la-carte" target="_blank" rel="noopener">Voir</a><button type="button" class="btn" data-mn="gourmet">Modifier</button></div></article>
          <article class="mn-l"><div><b>⚓ Menu Croisière</b><small>Antibes · plats, prix, thème, image de fond et photos</small></div><span class="pastille payee">En ligne</span><div class="rang"><a class="lien" href="croisiere.html?b=antibes" target="_blank" rel="noopener">Voir</a><button type="button" class="btn" data-mn="croisiere">Modifier</button></div></article>
          ${L.map(mn => `<article class="mn-l"><div><b>${esc(mn.titre)}</b><small>${esc(BOUT_N[mn.boutique] || '')} · ${nbP(mn)} plat(s) · ${mn.groupes.length} rubrique(s)</small></div><span class="pastille ${mn.publie ? 'payee' : ''}">${mn.publie ? 'Publié' : 'Brouillon'}</span><div class="rang"><a class="lien" href="menu.html?m=${esc(mn.id)}${mn.publie ? '' : '&apercu=1'}" target="_blank" rel="noopener">${mn.publie ? 'Voir' : 'Aperçu'}</a><button type="button" class="btn" data-mn="${esc(mn.id)}">Modifier</button></div></article>`).join('')}
        </div><div class="rang"><button type="button" class="btn vert" id="mn-cree">Créer un menu</button></div></section>
        <section class="carte" id="mn-images"><h2>Images des plats</h2><p class="aide">Sur le site (cartes des plats, Ticket Resto, menus équipe) : les dessins MamaBoon, ou les vraies photos des plats. Un plat sans vraie photo garde son dessin ; pour en ajouter une (par exemple depuis Instagram), ouvrez Menu Gourmet › le plat › Photo : une photo ajoutée à un plat passe toujours en premier.</p>
          <div class="rang">${[['photos', '📷 Photos réelles'], ['dessins', '🎨 Dessins']].map(([v, t]) => `<label class="bascule"><input type="radio" name="mn-img" value="${v}"${(etat.imagesPlats || 'photos') === v ? ' checked' : ''}> ${t}</label>`).join('')}</div></section>`);
      $$('[name=mn-img]').forEach(r => { r.onchange = action(async () => { etat = await api('settings', { imagesPlats: r.value }); afficher(); dire(r.value === 'dessins' ? 'Le site montre les dessins des plats.' : 'Le site montre les vraies photos des plats (dessin si aucune photo).'); }); });
      $$('[data-mn]').forEach(b => { b.onclick = () => { menuEd = b.dataset.mn; brouillon = null; afficher(); scrollTo(0, 0); }; });
      $('#mn-cree').onclick = action(async () => { const id = 'm-' + Date.now().toString(36); etat = await api('settings', { menus: [...L, { id, titre: 'Nouveau menu', accroche: '', boutique: 'deux', publie: false, photo: '', groupes: [{ titre: 'Nos plats', plats: [{ nom: 'Premier plat', desc: '', prix: null, photo: '' }] }] }] }); menuEd = id; brouillon = null; afficher(); dire('Menu créé en brouillon : il n’apparaît pas sur le site avant « Publié ».'); });
    },
    menuPerso() {
      const L = etat.menus || []; if (!brouillon || brouillon.id !== menuEd) { const x = L.find(mn => mn.id === menuEd); if (!x) { menuEd = null; return vues.croisiere(); } brouillon = JSON.parse(JSON.stringify(x)); }
      const mn = brouillon, prixV = p => p === null || p === undefined ? '' : String(p);
      cadre(`<p><button type="button" class="lien" id="mn-retour">← Tous les menus</button></p><h1>${esc(mn.titre)}</h1>
        <form id="mn-f" class="carte mn-form" novalidate>
          <div class="mn-tete"><label>Titre du menu<input name="titre" maxlength="80" required value="${esc(mn.titre)}"></label>
            <label>Boutique<select name="boutique">${Object.entries(BOUT_N).map(([k, v]) => `<option value="${k}"${mn.boutique === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
            <label class="mn-oui"><input type="checkbox" name="publie"${mn.publie ? ' checked' : ''}> Publié sur le site</label></div>
          <label>Présentation (facultatif)<textarea name="accroche" rows="2" maxlength="400">${esc(mn.accroche)}</textarea></label>
          ${mn.groupes.map((g, gi) => `<fieldset class="mn-groupe" data-g="${gi}"><legend><input name="g-titre" maxlength="80" value="${esc(g.titre)}" aria-label="Titre de la rubrique ${gi + 1}"></legend>
            ${g.plats.map((d, di) => `<div class="mn-plat" data-d="${di}"><span class="mn-ph">${d.photo ? `<img src="${esc(d.photo)}" alt="">` : '<em>photo</em>'}</span>
              <div class="mn-ch"><input name="d-nom" maxlength="100" placeholder="Nom du plat" value="${esc(d.nom)}" aria-label="Nom du plat"><input name="d-prix" type="number" min="0" max="10000" step="0.1" placeholder="Prix €" title="Vide : « Prix sur demande »" value="${prixV(d.prix)}" aria-label="Prix"><textarea name="d-desc" rows="2" maxlength="600" placeholder="Description" aria-label="Description">${esc(d.desc)}</textarea></div>
              <div class="mn-act"><label class="depot petit">Photo<input type="file" data-ph accept="image/jpeg,image/png,image/webp"></label>${d.photo ? '<button type="button" class="lien" data-ph-x>Retirer la photo</button>' : ''}<button type="button" class="lien" data-d-x>Supprimer le plat</button></div></div>`).join('')}
            <div class="rang"><button type="button" data-d-plus>+ Ajouter un plat</button><button type="button" class="lien" data-g-x>Supprimer la rubrique</button></div></fieldset>`).join('')}
          <div class="rang"><button type="button" id="mn-g-plus">+ Ajouter une rubrique</button></div>
          <p class="erreur" id="mn-err" role="alert"></p>
          <div class="rang"><button class="btn vert">Enregistrer</button><a class="lien" href="menu.html?m=${esc(mn.id)}&apercu=1" target="_blank" rel="noopener">Aperçu sur le site</a><button type="button" class="lien" id="mn-suppr">Supprimer ce menu</button></div>
          <p class="aide">Les changements ne sont visibles sur le site qu’après « Enregistrer ». Prix TTC en euros ; laissez vide pour « Prix sur demande ».</p></form>`);
      const f = $('#mn-f');
      const lire = () => { mn.titre = f.titre.value.trim(); mn.boutique = f.boutique.value; mn.publie = f.publie.checked; mn.accroche = f.accroche.value.trim();
        mn.groupes = $$('.mn-groupe').map(fs => ({ titre: fs.querySelector('[name=g-titre]').value.trim(), plats: [...fs.querySelectorAll('.mn-plat')].map(r => { const v = n => r.querySelector(`[name=${n}]`).value.trim(), g = mn.groupes[+fs.dataset.g], old = g && g.plats[+r.dataset.d]; return { nom: v('d-nom'), desc: v('d-desc'), prix: v('d-prix') === '' ? null : Math.round(Number(v('d-prix')) * 100) / 100, photo: old ? old.photo : '' }; }) })); };
      const redessiner = () => { lire(); vues.menuPerso(); };
      $('#mn-retour').onclick = () => { if (JSON.stringify((lire(), mn)) !== JSON.stringify(L.find(x => x.id === mn.id)) && !confirm('Quitter sans enregistrer les changements ?')) return; menuEd = null; brouillon = null; afficher(); };
      $$('[data-d-plus]').forEach(b => { b.onclick = () => { lire(); mn.groupes[+b.closest('.mn-groupe').dataset.g].plats.push({ nom: '', desc: '', prix: null, photo: '' }); vues.menuPerso(); }; });
      $$('[data-d-x]').forEach(b => { b.onclick = () => { lire(); mn.groupes[+b.closest('.mn-groupe').dataset.g].plats.splice(+b.closest('.mn-plat').dataset.d, 1); vues.menuPerso(); }; });
      $$('[data-g-x]').forEach(b => { b.onclick = () => { if (!confirm('Supprimer cette rubrique et ses plats ?')) return; lire(); mn.groupes.splice(+b.closest('.mn-groupe').dataset.g, 1); vues.menuPerso(); }; });
      $('#mn-g-plus').onclick = () => { lire(); mn.groupes.push({ titre: 'Nouvelle rubrique', plats: [{ nom: '', desc: '', prix: null, photo: '' }] }); vues.menuPerso(); };
      $$('[data-ph]').forEach(i => { i.onchange = action(async () => { const fi = i.files[0]; if (!fi) return; dire('Envoi de la photo…'); const u = await envoyerPhoto(fi); lire(); mn.groupes[+i.closest('.mn-groupe').dataset.g].plats[+i.closest('.mn-plat').dataset.d].photo = u; vues.menuPerso(); dire('Photo ajoutée : cliquez sur « Enregistrer ».'); }); });
      $$('[data-ph-x]').forEach(b => { b.onclick = () => { lire(); mn.groupes[+b.closest('.mn-groupe').dataset.g].plats[+b.closest('.mn-plat').dataset.d].photo = ''; vues.menuPerso(); }; });
      f.onsubmit = action(async e => { e.preventDefault(); lire(); mn.groupes = mn.groupes.map(g => ({ ...g, plats: g.plats.filter(d => d.nom) })).filter(g => g.titre || g.plats.length);
        const err = !mn.titre ? 'Donnez un titre au menu.' : mn.groupes.some(g => !g.titre) ? 'Donnez un titre à chaque rubrique.' : mn.groupes.some(g => g.plats.some(d => d.prix !== null && !(d.prix >= 0 && d.prix <= 10000))) ? 'Un prix est invalide.' : '';
        $('#mn-err').textContent = err; if (err) return;
        etat = await api('settings', { menus: L.map(x => x.id === mn.id ? mn : x) }); brouillon = null; afficher(); dire(mn.publie ? 'Enregistré : le menu est en ligne.' : 'Enregistré en brouillon (pas encore sur le site).'); });
      $('#mn-suppr').onclick = action(async () => { if (!confirm(`Supprimer le menu « ${mn.titre} » ? Cette action est définitive.`)) return; etat = await api('settings', { menus: L.filter(x => x.id !== mn.id) }); menuEd = null; brouillon = null; afficher(); dire('Menu supprimé.'); });
    },
    /* Menu Gourmet (owner, 3 Dec 2026): the site carte by section; each dish opens the dish editor (name, price, photo, texts, on sale, hidden) */
    menuGourmet() {
      const R = etat.rayons.find(r => r.id === 'trattoria') || { sous: {} }, P = etat.produits.filter(p => p.rayon === 'trattoria' && p.sous !== 'menus');
      const grp = Object.entries(R.sous).map(([k, v]) => ({ k, v, l: P.filter(p => p.sous === k) })).filter(g => g.l.length);
      cadre(`<p><button type="button" class="lien" id="mn-retour">← Tous les menus</button></p><h1>Menu Gourmet</h1><p>La carte MamaBoon de Sophia et d’Antibes : nom, prix, photo, description, en vente ou masqué. Chaque changement est visible tout de suite sur le site. Les ingrédients et quantités de chaque plat sont dans l’onglet <a href="#" data-va-atelier>Atelier</a> (section 6).</p>
        ${grp.map(g => `<section class="carte"><h2>${esc(g.v)} <small>${g.l.length} plat(s)</small></h2><div class="grille-prod">${g.l.map(p => `<button class="prod${p.masque ? ' off' : ''}" data-p="${esc(p.id)}"><span class="img">${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : '<em>dessin</em>'}</span><b>${esc(p.nom)}</b><span>${euro(p.prix)}${p.format ? ', ' + esc(p.format) : ''}</span><span class="pastille ${p.masque ? 'annulee' : p.vendable ? 'payee' : ''}">${p.masque ? 'Masqué' : p.vendable ? 'En vente' : 'Sur la carte'}</span></button>`).join('')}</div></section>`).join('') || '<p>Aucun plat sur la carte.</p>'}`);
      $('#mn-retour').onclick = () => { menuEd = null; afficher(); scrollTo(0, 0); };
      const va = $('[data-va-atelier]'); if (va) va.onclick = e => { e.preventDefault(); const n = $('[data-o=atelier]'); if (n) n.click(); };
      $$('[data-p]').forEach(b => { b.onclick = () => fiche(b.dataset.p); });
    },
    menuCroisiere() {
      const c = { theme: 'azur', fond: '', bande: '', photos: {}, plats: {}, ...(etat.croisiere || {}) }, CR = typeof CROISIERE !== 'undefined' ? CROISIERE : { sets: [], plats: [], boissons: [], photos: {} };
      const plats = [...(CR.grand || []), ...(CR.sets || []), ...(CR.fete || []), ...(CR.evenements || []), ...CR.plats, ...CR.boissons], TH = [['azur', 'Azur, ciel bleu'], ['marine', 'Marine, bleu nuit'], ['lagon', 'Lagon, turquoise'], ['coucher', 'Coucher de soleil']];
      cadre(`<p><button type="button" class="lien" id="mn-retour">← Tous les menus</button></p><h1>Menu Croisière</h1><p>Plats, prix, thème, image de fond et photos de la page <a href="croisiere.html?b=antibes" target="_blank" rel="noopener">Menu Croisière</a> (Antibes). Chaque changement est visible tout de suite sur le site.</p>
        <section class="carte"><h2>Plats et prix</h2><form id="cr-plats"><div class="v-defile"><table class="v-tab mn-cr"><thead><tr><th>Plat</th><th>Prix TTC €</th><th>Description</th><th>Masquer</th></tr></thead><tbody>${plats.map(([id, nom, , desc, prix]) => { const o = c.plats[id] || {}; return `<tr data-id="${esc(id)}"><td><input name="nom" maxlength="100" value="${esc(o.nom || nom)}" aria-label="Nom"></td><td><input name="prix" type="number" min="0" max="10000" step="0.1" value="${o.prix !== undefined && o.prix !== null ? o.prix : prix ?? ''}" placeholder="sur demande" aria-label="Prix"></td><td><textarea name="desc" rows="2" maxlength="800" aria-label="Description">${esc(o.desc || desc)}</textarea></td><td><input type="checkbox" name="masque"${o.masque ? ' checked' : ''} aria-label="Masquer ce plat"></td></tr>`; }).join('')}</tbody></table></div>
          <div class="rang"><button class="btn vert">Enregistrer les plats</button><button type="button" class="lien" id="cr-plats-def">Tout remettre par défaut</button></div><p class="aide">Prix vide : « Disponible Haute saison ». Un plat masqué disparaît du site (il reste ici).</p></form></section>
        <section class="carte"><h2>Thème</h2><div class="th-choix">${TH.map(([k, v]) => `<label class="th-${k}"><input type="radio" name="th" value="${k}"${c.theme === k ? ' checked' : ''}> ${v}</label>`).join('')}</div></section>
        <section class="carte"><h2>Thème</h2><div class="th-choix">${TH.map(([k, v]) => `<label class="th-${k}"><input type="radio" name="th" value="${k}"${c.theme === k ? ' checked' : ''}> ${v}</label>`).join('')}</div></section>
        <section class="carte"><h2>Image de fond</h2><div class="apercu-fond th-${esc(c.theme)}">${c.fond ? `<img src="${esc(c.fond)}" alt="Image de fond actuelle">` : '<em>Aucune image : couleur du thème seule.</em>'}</div>
          <div class="rang"><label class="depot">Choisir une image (tableau, photo)<input type="file" id="cr-fond" accept="image/jpeg,image/png,image/webp"></label>${c.fond ? '<button type="button" class="lien" id="cr-sansfond">Retirer l’image</button>' : ''}</div>
          <p class="aide">L’image apparaît en haut de la page, sous un voile de la couleur du thème pour garder le texte lisible. JPG, PNG ou WebP, réduite à 1800 px.</p></section>
        <section class="carte"><h2>Bande d’image sous le titre</h2><div class="apercu-fond">${c.bande === 'off' ? '<em>Bande masquée sur le site.</em>' : `<img src="${esc(c.bande || 'assets/croisiere/apero-bateau.webp')}" alt="Bande d’image actuelle">`}</div>
          <div class="rang"><label class="depot">Changer l’image<input type="file" id="cr-bande" accept="image/jpeg,image/png,image/webp"></label>${c.bande !== 'off' ? '<button type="button" class="lien" id="cr-bande-off">Masquer la bande</button>' : ''}${c.bande ? '<button type="button" class="lien" id="cr-bande-def">Remettre l’image par défaut</button>' : ''}</div>
          <p class="aide">Image large sous « Menu Croisière » (idéalement 1600 px de large ou plus). Vous pouvez aussi la masquer.</p></section>
        <section class="carte"><h2>Photos des plats</h2><div class="grille-prod">${plats.map(([id, nom]) => { const ph = c.photos[id] || (CR.photos || {})[id] || ''; return `<div class="prod"><span class="img">${ph ? `<img src="${esc(ph)}" alt="" loading="lazy">` : '<em>sans photo</em>'}</span><b>${esc(nom)}</b><span class="pastille ${c.photos[id] ? 'payee' : ''}">${c.photos[id] ? 'Votre photo' : 'Photo par défaut'}</span><label class="depot">Changer la photo<input type="file" data-crp="${esc(id)}" accept="image/jpeg,image/png,image/webp"></label>${c.photos[id] ? `<button type="button" class="lien" data-crx="${esc(id)}">Remettre par défaut</button>` : ''}</div>`; }).join('')}</div>
          <p class="aide">Par exemple vos photos Instagram : crevettes, Saint-Jacques, assiette apéro, nems aux crevettes. Enregistrez la photo depuis Instagram sur votre téléphone ou ordinateur, puis choisissez-la ici.</p></section>`);
      const reg = async cr => { etat = await api('settings', { croisiere: cr }); afficher(); dire('Enregistré.'); };
      $('#mn-retour').onclick = () => { menuEd = null; afficher(); };
      $('#cr-plats').onsubmit = action(async e => { e.preventDefault(); const o = {};
        $$('#cr-plats tbody tr').forEach(tr => { const id = tr.dataset.id, d = plats.find(x => x[0] === id), v = n => tr.querySelector(`[name=${n}]`), x = {}, p = v('prix').value.trim();
          if (v('nom').value.trim() && v('nom').value.trim() !== d[1]) x.nom = v('nom').value.trim(); if (v('desc').value.trim() && v('desc').value.trim() !== d[3]) x.desc = v('desc').value.trim();
          const pn = p === '' ? null : Math.round(Number(p) * 100) / 100; if (pn !== (d[4] ?? null)) x.prix = pn; if (v('masque').checked) x.masque = true; if (Object.keys(x).length) o[id] = x; });
        await reg({ plats: o }); });
      $('#cr-plats-def').onclick = action(async () => { if (!confirm('Remettre tous les noms, prix et descriptions du Menu Croisière par défaut ?')) return; await reg({ plats: {} }); });
      $$('[name=th]').forEach(i => { i.onchange = action(() => reg({ theme: i.value })); });
      $('#cr-fond').onchange = action(async e => { const f = e.target.files[0]; if (!f) return; dire('Envoi de l’image…'); await reg({ fond: await envoyerPhoto(f, 1800) }); });
      $('#cr-bande').onchange = action(async e => { const f = e.target.files[0]; if (!f) return; dire('Envoi de l’image…'); await reg({ bande: await envoyerPhoto(f, 2000) }); });
      if ($('#cr-bande-off')) $('#cr-bande-off').onclick = action(() => reg({ bande: 'off' }));
      if ($('#cr-bande-def')) $('#cr-bande-def').onclick = action(() => reg({ bande: '' }));
      if ($('#cr-sansfond')) $('#cr-sansfond').onclick = action(() => reg({ fond: '' }));
      $$('[data-crp]').forEach(i => { i.onchange = action(async () => { const f = i.files[0]; if (!f) return; dire('Envoi de la photo…'); const u = await envoyerPhoto(f); await reg({ photos: { ...c.photos, [i.dataset.crp]: u } }); }); });
      $$('[data-crx]').forEach(b => { b.onclick = action(() => { const p = { ...c.photos }; delete p[b.dataset.crx]; return reg({ photos: p }); }); });
    },
    /* franchise section of the "Rejoindre MamaBoon" page (owner, 3 Dec 2026); empty fields use the default texts */
    franchise() {
      const D = typeof FRANCHISE_DEF !== 'undefined' ? FRANCHISE_DEF : { titre: '', intro: '', atouts: [], apports: [] }, F = etat.franchise || {}, AD = D.ant || {}, AF = F.ant || {}, SD = D.soph || {}, SF = F.soph || {}, at = [0, 1, 2, 3].map(k => (F.atouts && F.atouts.length ? F.atouts : D.atouts)[k] || ['', '']);
      cadre(`<h1>Franchise</h1><p>La page <a href="franchise.html" target="_blank" rel="noopener">Opportunité Franchise</a> (dans la barre de menu du site ; <b>le « Titre de la bannière » ci-dessous est aussi le texte de l’entrée de menu et du pied de page</b>) : en haut la bannière et l’annonce de la boutique choisie par le visiteur (MamaBoon Antibes ou MamaBoon Sophia Antipolis), puis la section « ${esc(F.titre || D.titre)} ». Les changements sont visibles sur le site dès l’enregistrement.</p>
        <section class="carte"><h2>Image de la page</h2><div class="apercu-fond">${F.photo ? `<img src="${esc(F.photo)}" alt="Image actuelle">` : '<em>Mosaïque MamaBoon par défaut : Boon Saïgon, bánh mì Hội An, nems, phở bò.</em>'}</div>
          <div class="rang"><label class="depot">Choisir une image<input type="file" id="fr-photo" accept="image/jpeg,image/png,image/webp"></label>${F.photo ? '<button type="button" class="lien" id="fr-photo-x">Revenir à la mosaïque</button>' : ''}</div></section>
        <form id="fr-f" class="carte fr-form"><label class="fr-oui"><input type="checkbox" name="actif"${F.actif !== false ? ' checked' : ''}> Afficher la section franchise sur le site</label>
          <fieldset class="fr-ant-adm"><legend>MamaBoon Antibes (haut de la page)</legend>
            <label class="fr-oui"><input type="checkbox" name="a_visible"${AF.visible !== false ? ' checked' : ''}> Afficher l’offre de MamaBoon Antibes (menu, pied de page et page franchise quand le visiteur a choisi Antibes)</label>
            <label>Texte dans la barre de menu<input name="a_menu" maxlength="40" value="${esc(AF.menu || '')}" placeholder="Opportunité Franchise"><span class="aide">Court : c’est l’entrée du menu du site et du pied de page. Vide = « Opportunité Franchise ».</span></label>
            <label>Badge<input name="a_badge" maxlength="40" value="${esc(AF.badge || AD.badge || '')}"></label>
            <label>Titre de la bannière<input name="a_titre" maxlength="100" value="${esc(AF.titre || AD.titre || '')}"></label>
            <label>Phrase sous le titre<textarea name="a_accroche" rows="2" maxlength="240">${esc(AF.accroche || AD.accroche || '')}</textarea></label>
            <label>Texte du bouton<input name="a_bouton" maxlength="40" value="${esc(AF.bouton || AD.bouton || '')}"></label>
            <label>Annonce<span class="aide">Repères : <b>## </b>titre, <b>### </b>sous-titre, <b>- </b>point de liste, <b>**gras**</b>, <b>[texte](https://lien)</b> ou <b>[texte](croisiere.html)</b>, <b>[gaultmillau]</b>, <b>[google]</b>, <b>[instagram]</b> pour les logos (en début de point : à gauche du texte), <b>[croisiere]</b> (enseigne Menu Croisière) et <b>[engrenages]</b> en début de point pour une icône, <b>!!texte!!</b> pour un texte en gros caractères gras, <b>[bandeau-croisiere]</b> pour le bandeau des plats du Menu Croisière, <b>[logos]</b> pour la ligne Gault&amp;Millau, Google, Instagram, <b>&gt; </b>encadré. Une ligne vide sépare les paragraphes ; le dernier paragraphe est mis en avant.</span><textarea name="a_post" rows="24" maxlength="8000">${esc(AF.post || AD.post || '')}</textarea></label>
          </fieldset>
          <fieldset class="fr-ant-adm"><legend>MamaBoon Sophia Antipolis (haut de la page quand le visiteur a choisi Sophia)</legend>
            <label class="fr-oui"><input type="checkbox" name="s_visible"${SF.visible !== false ? ' checked' : ''}> Afficher l’offre de MamaBoon Sophia Antipolis (menu, pied de page et page franchise quand le visiteur a choisi Sophia)</label>
            <label>Texte dans la barre de menu<input name="s_menu" maxlength="40" value="${esc(SF.menu || '')}" placeholder="Opportunité Franchise"><span class="aide">Court : c’est l’entrée du menu du site et du pied de page. Vide = « Opportunité Franchise ».</span></label>
            <label>Badge<input name="s_badge" maxlength="40" value="${esc(SF.badge || SD.badge || '')}"></label>
            <label>Titre de la bannière<input name="s_titre" maxlength="100" value="${esc(SF.titre || SD.titre || '')}"></label>
            <label>Phrase sous le titre<textarea name="s_accroche" rows="2" maxlength="240">${esc(SF.accroche || SD.accroche || '')}</textarea></label>
            <label>Texte du bouton<input name="s_bouton" maxlength="40" value="${esc(SF.bouton || SD.bouton || '')}"></label>
            <label>Annonce<span class="aide">Mêmes repères qu’Antibes, plus, seuls sur une ligne : <b>[titre-gourmet]</b> et <b>[bandeau-gourmet]</b> (titre et plats du Menu Gourmet avec leurs prix), <b>[titre-business]</b> (logo Ticket Restaurant + « Ticket Resto Menu ») et <b>[bandeau-business]</b> (formules du Menu Business et menus d’équipe) ; en début de point : <b>[menus-sophia]</b> (icônes Gourmet et Entreprise) ou <b>[entreprise]</b> (logo Ticket Restaurant).</span><textarea name="s_post" rows="24" maxlength="8000">${esc(SF.post || SD.post || '')}</textarea></label>
          </fieldset>
          <h3 class="fr-sous-adm">Section « Ouvrez votre MamaBoon »</h3>
          <label>Badge au-dessus du titre<input name="sur" maxlength="40" value="${esc(F.sur || D.sur || '')}"></label>
          <label>Titre<input name="titre" maxlength="80" value="${esc(F.titre || D.titre)}"></label>
          <label>Phrase d’accroche<textarea name="accroche" rows="2" maxlength="240">${esc(F.accroche || D.accroche)}</textarea></label>
          <label>Légende sous le logo « mains et box »<input name="legende" maxlength="120" value="${esc(F.legende || D.legende || '')}"></label>
          <label>Présentation<textarea name="intro" rows="4" maxlength="1200">${esc(F.intro || D.intro)}</textarea></label>
          <label>Texte du second bouton (vers les offres d’emploi)<input name="recrute" maxlength="40" value="${esc(F.recrute || D.recrute || '')}"></label>
          <fieldset><legend>Blocs (laissez un titre vide pour retirer le bloc)</legend>${at.map(([t, d], k) => `<div class="fr-atout"><input name="at${k}" maxlength="80" placeholder="Titre" value="${esc(t)}" aria-label="Titre du bloc ${k + 1}"><textarea name="ad${k}" rows="4" maxlength="800" placeholder="Texte" aria-label="Texte du bloc ${k + 1}">${esc(d)}</textarea></div>`).join('')}</fieldset>
          <label>Pack franchise (entre les blocs et le formulaire)<span class="aide">Mêmes repères que l’annonce : <b>### </b>titre, <b>- </b>point, <b>[gaultmillau]</b> <b>[google]</b> <b>[instagram]</b> <b>[croisiere]</b> <b>[engrenages]</b> <b>[appli]</b> (mini site web) <b>[menus]</b> (carte de menu) en début de point, <b>**gras**</b>, <b>!!gros!!</b>. Videz le champ pour revenir au pack par défaut.</span><textarea name="pack" rows="12" maxlength="8000">${esc(F.pack || D.pack || '')}</textarea></label>
          <label>Titre du formulaire<input name="formTitre" maxlength="80" value="${esc(F.formTitre || D.formTitre || '')}"></label>
          <label>Choix « Expérience », un par ligne<textarea name="experiences" rows="4">${esc((F.experiences && F.experiences.length ? F.experiences : D.experiences || []).join('\n'))}</textarea></label>
          <label>Choix « Apport personnel », un par ligne<textarea name="apports" rows="4">${esc((F.apports && F.apports.length ? F.apports : D.apports).join('\n'))}</textarea></label>
          <label>Choix « Ouverture souhaitée », un par ligne<textarea name="delais" rows="3">${esc((F.delais && F.delais.length ? F.delais : D.delais || []).join('\n'))}</textarea></label>
          <label>Question sous « Votre projet »<input name="question" maxlength="240" value="${esc(F.question || D.question)}"></label>
          <label>Texte du bouton d’envoi<input name="bouton" maxlength="40" value="${esc(F.bouton || D.bouton)}"></label>
          <label>E-mail qui reçoit les candidatures (vide : ${esc(typeof CONTACT !== 'undefined' ? CONTACT.email : '')})<input name="email" type="email" maxlength="120" value="${esc(F.email || '')}"></label>
          <div class="rang"><button class="btn vert">Enregistrer</button><button type="button" class="lien" id="fr-def">Remettre les textes par défaut</button></div></form>`);
      const f = $('#fr-f');
      $('#fr-photo').onchange = action(async e => { const fi = e.target.files[0]; if (!fi) return; dire('Envoi de l’image…'); etat = await api('settings', { franchise: { photo: await envoyerPhoto(fi, 1600) } }); afficher(); dire('Image enregistrée.'); });
      if ($('#fr-photo-x')) $('#fr-photo-x').onclick = action(async () => { etat = await api('settings', { franchise: { photo: '' } }); afficher(); dire('Mosaïque remise.'); });
      f.onsubmit = action(async e => { e.preventDefault(); const v = n => f[n].value.trim();
        const ant = { badge: v('a_badge'), titre: v('a_titre'), accroche: v('a_accroche'), bouton: v('a_bouton'), post: f.a_post.value.replace(/\r/g, '').trim() };
        const antMenu = v('a_menu'), sophMenu = v('s_menu'); /* menu entry text, kept out of the "unchanged = default" sweep below */
        Object.keys(ant).forEach(k => { if (ant[k] === (AD[k] || '')) ant[k] = ''; }); /* unchanged = default, so later default updates still show */
        const soph = { badge: v('s_badge'), titre: v('s_titre'), accroche: v('s_accroche'), bouton: v('s_bouton'), post: f.s_post.value.replace(/\r/g, '').trim() };
        Object.keys(soph).forEach(k => { if (soph[k] === (SD[k] || '')) soph[k] = ''; });
        /* show / hide each shop's offer (owner, 8 Dec 2026) */
        ant.visible = f.a_visible.checked; soph.visible = f.s_visible.checked;
        ant.menu = antMenu; soph.menu = sophMenu; /* owner, 11 Dec 2026: short text for the menu entry */
        const franchise = { ant, soph, actif: f.actif.checked, titre: v('titre'), accroche: v('accroche'), intro: v('intro'), question: v('question'), bouton: v('bouton'), atouts: [0, 1, 2, 3].map(k => [v('at' + k), v('ad' + k)]).filter(a => a[0]), apports: v('apports').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 8), delais: v('delais').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 8), email: v('email'),
          sur: v('sur'), legende: v('legende'), recrute: v('recrute'), formTitre: v('formTitre'), pack: f.pack.value.replace(/\r/g, '').trim(), experiences: v('experiences').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 8) };
        /* unchanged = default, so later default updates still show (owner, 7 Dec 2026) */
        ['sur', 'legende', 'recrute', 'formTitre', 'pack'].forEach(k => { if (franchise[k] === (D[k] || '')) franchise[k] = ''; });
        if (franchise.experiences.join('\n') === (D.experiences || []).join('\n')) franchise.experiences = [];
        etat = await api('settings', { franchise }); afficher(); dire('Enregistré. La page Ouvrez votre MamaBoon est à jour.'); });
      $('#fr-def').onclick = action(async () => { if (!confirm('Remettre les textes franchise par défaut ?')) return; etat = await api('settings', { franchise: { ant: { badge: '', titre: '', accroche: '', bouton: '', post: '' }, actif: true, titre: '', accroche: '', intro: '', question: '', bouton: '', atouts: [], apports: [], delais: [], email: '', sur: '', legende: '', recrute: '', formTitre: '', pack: '', experiences: [] } }); afficher(); dire('Textes par défaut remis.'); });
    },
    catalogue() {
      const nomR = id => (etat.rayons.find(r => r.id === id) || {}).nom || '', f = sansAccent(filtre.q);
      const l = etat.produits.filter(p => (!filtre.rayon || p.rayon === filtre.rayon) && (!f || sansAccent(p.nom + ' ' + p.vn).includes(f)) && (!filtre.etat || (filtre.etat === 'vente' ? p.vendable : filtre.etat === 'non' ? !p.vendable && !p.masque : p.masque)));
      cadre(`<div class="tete-cat"><h1>Produits</h1><button class="btn vert" id="ajouter">Ajouter un produit</button></div><p>Modifiez le prix, la photo et les textes, puis mettez en vente. Seuls les produits « En vente » peuvent être achetés.</p>
        <section class="carte"><label class="bascule"><input type="checkbox" id="mk-vis"${(etat.market || {}).visible === true ? ' checked' : ''}> Afficher « Boon Market » dans le menu du site</label><p class="aide">${(etat.market || {}).visible === true ? 'Visible pour tous les visiteurs.' : 'Masqué pour l’instant. Aperçu sans le publier : ajoutez ?apercu=market à l’adresse du site.'}</p></section>
        <div class="filtres"><input type="search" id="fq" placeholder="Chercher un produit" aria-label="Chercher un produit" value="${esc(filtre.q)}"><select id="fr" aria-label="Rayon"><option value="">Tous les rayons</option>${etat.rayons.map(r => `<option value="${r.id}"${filtre.rayon === r.id ? ' selected' : ''}>${esc(r.nom)}</option>`).join('')}</select><select id="fe" aria-label="État"><option value="">Tous</option><option value="vente"${filtre.etat === 'vente' ? ' selected' : ''}>En vente</option><option value="non"${filtre.etat === 'non' ? ' selected' : ''}>Pas en vente</option><option value="masque"${filtre.etat === 'masque' ? ' selected' : ''}>Masqués</option></select></div>
        <div class="rang"><span><b>${l.length}</b> affiché(s), <b>${etat.produits.filter(p => p.vendable).length}</b> en vente</span><button id="tv">Mettre en vente les ${l.length} affichés</button><button id="tr">Retirer de la vente</button></div>
        <div class="grille-prod">${l.map(p => `<button class="prod${p.masque ? ' off' : ''}" data-p="${esc(p.id)}"><span class="img">${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : '<em>dessin</em>'}</span><b>${esc(p.nom)}</b><span>${euro(p.prix)}, ${esc(p.format)}</span><span class="pastille ${p.masque ? 'annulee' : p.vendable ? 'payee' : ''}">${p.masque ? 'Masqué' : p.vendable ? 'En vente' : 'Pas en vente'}</span></button>`).join('') || '<p>Aucun produit.</p>'}</div>`);
      $('#mk-vis').onchange = action(async e => { const v = e.target.checked; e.target.checked = !v; etat = await api('settings', { market: { visible: v } }); afficher(); dire(v ? 'Boon Market est visible dans le menu.' : 'Boon Market est masqué du menu.'); });
      $('#fq').oninput = e => { filtre.q = e.target.value; const c = e.target.selectionStart; afficher(); $('#fq').focus(); $('#fq').setSelectionRange(c, c); };
      $('#fr').onchange = e => { filtre.rayon = e.target.value; afficher(); };
      $('#fe').onchange = e => { filtre.etat = e.target.value; afficher(); };
      const lot = v => action(async () => { if (!confirm(`${v ? 'Mettre en vente' : 'Retirer de la vente'} ${l.length} produit(s) ?`)) return; etat = await api('lot', { ids: l.filter(p => !p.masque || !v).map(p => p.id), vendable: v }); afficher(); dire('Enregistré.'); });
      $('#tv').onclick = lot(true); $('#tr').onclick = lot(false);
      $('#ajouter').onclick = () => fiche(null);
      $$('[data-p]').forEach(b => { b.onclick = () => fiche(b.dataset.p); });
    }
  };
  const sansAccent = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtre = { q: '', rayon: '', etat: '' };
  /* resize in the browser, then send */
  async function envoyerPhoto(fichier, max = 1000) {
    if (!/^image\/(jpeg|png|webp)$/.test(fichier.type)) throw new Error('Choisissez une image JPG, PNG ou WebP.');
    const im = await createImageBitmap(fichier), r = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .88));
    const rep = await fetch('/api/admin/photo', { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-mb': '1' }, body: blob }), b = await rep.json();
    if (!rep.ok) { const e = new Error(b.erreur); e.code = rep.status; throw e; } return b.photo;
  }
  function fiche(id) {
    const p = etat.produits.find(x => x.id === id) || { nom: '', vn: '', desc: '', nomEn: '', descEn: '', format: '', prix: '', rayon: filtre.rayon || etat.rayons[0].id, sous: '', photo: '', base: false };
    let photo = p.photo;
    const t = (n, l, m, extra = '') => `<label>${l}<input type="text" name="${n}" maxlength="${m}" value="${esc(p[n])}" ${extra}></label>`;
    cadre(`<button class="lien" id="retour">Retour aux produits</button><h1>${id ? esc(p.nom) : 'Nouveau produit'}</h1><form id="fp" class="fiche-prod"><div><div class="apercu" id="apercu"></div><label class="depot">Choisir une photo<input type="file" id="ph" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="lien" id="sansph">Retirer la photo</button></div>
      <div class="champs-prod">${t('nom', 'Nom', 80, 'required')}${t('vn', 'Nom d’origine', 60)}<label>Prix (€)<input type="number" name="prix" step="0.01" min="0.1" max="999" required value="${p.prix}"></label>${t('format', 'Format (ex. 500 ml)', 30, 'required')}
      <label>Rayon<select name="rayon">${etat.rayons.map(r => `<option value="${r.id}"${r.id === p.rayon ? ' selected' : ''}>${esc(r.nom)}</option>`).join('')}</select></label><label>Sous-rayon<select name="sous"></select></label>
      <label class="large">Description<textarea name="desc" maxlength="400" rows="2">${esc(p.desc)}</textarea></label>${t('nomEn', 'Nom en anglais', 80, 'placeholder="Laisser vide : traduction du site"')}<label class="large">Description en anglais<textarea name="descEn" maxlength="400" rows="2">${esc(p.descEn)}</textarea></label>
      <div class="large"><label class="bascule"><input type="checkbox" name="vendable" ${p.vendable ? 'checked' : ''}> En vente</label> <label class="bascule"><input type="checkbox" name="vegetal" ${p.vegetal ? 'checked' : ''}> Végétal</label> <label class="bascule"><input type="checkbox" name="masque" ${p.masque ? 'checked' : ''}> Masquer du site</label></div>
      <div class="large rang"><button class="btn vert">Enregistrer</button>${id && !p.base ? '<button type="button" class="lien" id="suppr">Supprimer</button>' : ''}</div></div></form>`);
    const f = $('#fp'), ap = () => { $('#apercu').innerHTML = photo ? `<img src="${esc(photo)}" alt="">` : '<em>Sans photo : le dessin est affiché</em>'; $('#sansph').hidden = !photo; };
    const sous = () => { const r = etat.rayons.find(x => x.id === f.rayon.value); f.sous.innerHTML = Object.entries(r.sous).map(([k, v]) => `<option value="${k}"${k === p.sous ? ' selected' : ''}>${esc(v)}</option>`).join(''); };
    ap(); sous(); f.rayon.onchange = sous;
    const retour = () => { afficher(); scrollTo(0, 0); };
    $('#retour').onclick = retour; $('#sansph').onclick = () => { photo = ''; ap(); };
    $('#ph').onchange = action(async e => { if (!e.target.files[0]) return; dire('Envoi de la photo…'); photo = await envoyerPhoto(e.target.files[0]); ap(); dire('Photo prête. Enregistrez pour la publier.'); });
    if ($('#suppr')) $('#suppr').onclick = action(async () => { if (!confirm('Supprimer ce produit ?')) return; etat = await api('produit', { id, supprimer: true }); retour(); dire('Produit supprimé.'); });
    f.onsubmit = action(async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); etat = await api('produit', { ...d, id: id || undefined, prix: Number(d.prix), photo, vendable: f.vendable.checked, vegetal: f.vegetal.checked, masque: f.masque.checked }); retour(); dire('Produit enregistré. Le site est à jour.'); });
    scrollTo(0, 0);
  }
  /* ═════════ CYCLE DEMO (owner, 4 Dec 2026: "a demo button that shows the full cycle, how the Atelier works, from
     commande > ventes > atelier > stock > comptabilité"). A guided tour: it opens each real tab in turn, highlights the
     block that matters and explains how it feeds the next step. It only reads: nothing is saved (in Ventes it may tick the
     page's own "Données de démonstration" view box when there are no sales yet, a display choice that is not stored). */
  const CYCLE = [
    ['commandes', 'Le client commande', ['main .cmd', 'main h1'],
      'Une commande du site (payée en ligne ou à payer en boutique) arrive ici. Vous la suivez : <b>payée</b> ou <b>à payer</b> → <b>Prête</b> → <b>Retirée</b> ; « Envoyer à la caisse » la passe dans votre caisse. Les ventes au comptoir et sur Uber Eats ou Deliveroo arrivent par la caisse.',
      'chaque commande devient une vente.'],
    ['ventes', 'Chaque vente est comptée', ['.v-kpi', '#v-corps'],
      'Ventes = caisse + plateformes + commandes du site. Ces chiffres nourrissent la <b>prévision</b> (même jour de la semaine, 4 dernières semaines) et le <b>stock en rayon</b> de chaque plat : livré par l’atelier − vendu.',
      'les plats vendus manquent en rayon : l’Atelier réapprovisionne.'],
    ['atelier', 'L’Atelier réapprovisionne les boutiques', ['#at-rupt', '#v2', '#at-min-etat', 'main h1'],
      'Un plat passe sous son minimum en boutique : la cuisine centrale le <b>livre</b> depuis son stock de plats prêts. S’il n’y en a pas assez, <b>Produire</b> planifie la fournée de demain et met au panier les ingrédients qui manquent. La carte « Ruptures » montre les quatre cas avec leurs boutons.',
      'la production consomme les ingrédients du stock.'],
    ['stock', 'Les ingrédients se consomment et se commandent', ['main .g-kpi', 'main h1'],
      'Chaque fournée retire les ingrédients de la fiche du plat. Quand les jours de stock tombent sous le délai du fournisseur, l’ingrédient passe <b>À commander</b> : la commande va au panier, un administrateur la confirme, puis « Reçue » remet le stock à niveau et enregistre la facture.',
      'ventes et factures arrivent en comptabilité.'],
    ['compta', 'Le résultat du mois', ['main .g-kpi', 'main h1'],
      'Chiffre d’affaires (les ventes) − achats matières (les factures fournisseurs) − salaires et charges (le planning) − frais fixes = <b>résultat</b>. Food cost et masse salariale sont comparés aux objectifs, avec l’export comptable du mois.',
      'le cycle recommence avec la prochaine commande.']];
  const TOUR = window.MB_TOUR = window.MB_TOUR || { i: -1, minuterie: 0, ventesDemo: false };
  const tourEtapes = () => CYCLE.filter(([k]) => permis(k));
  const tourFin = () => { TOUR.i = -1; clearInterval(TOUR.minuterie); $$('.tour-cible').forEach(e => e.classList.remove('tour-cible')); const p = document.getElementById('tour'); if (p) p.remove(); document.removeEventListener('keydown', tourTouches); };
  const tourTouches = e => { if (TOUR.i < 0) return; if (e.key === 'Escape') tourFin(); else if (e.key === 'ArrowRight' && !e.target.closest('input, select, textarea')) tourAller(TOUR.i + 1); else if (e.key === 'ArrowLeft' && !e.target.closest('input, select, textarea')) tourAller(TOUR.i - 1); };
  const tourCible = sels => { for (const s of sels) { const e = document.querySelector(s); if (e && e.offsetParent !== null) return e; } return null; };
  const tourAller = n => { const L = tourEtapes(); if (!L.length) return dire('Aucun onglet du cycle n’est ouvert pour votre compte.', false); if (n >= L.length) return tourFin(); TOUR.i = Math.max(0, n);
    const [k, titre, sels, texte, ensuite] = L[TOUR.i]; clearInterval(TOUR.minuterie); $$('.tour-cible').forEach(e => e.classList.remove('tour-cible'));
    if (onglet !== k) { onglet = k; menuEd = null; brouillon = null; afficher(); }
    let p = document.getElementById('tour'); if (!p) { p = document.createElement('aside'); p.id = 'tour'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Démo du cycle'); document.body.append(p); document.addEventListener('keydown', tourTouches); }
    p.innerHTML = `<div class="tour-chaine" aria-hidden="true">${L.map(([kk, , , , , ], j) => `<span class="${j === TOUR.i ? 'ici' : j < TOUR.i ? 'fait' : ''}">${(ongletsVisibles().find(([o]) => o === kk) || [kk, kk])[1]}</span>`).join('<i>›</i>')}</div>
      <p class="tour-n">Démo du cycle · étape ${TOUR.i + 1} sur ${L.length}</p><h2>${titre}</h2><p>${texte}</p>${TOUR.i < L.length - 1 ? `<p class="tour-ens"><b>Ensuite :</b> ${ensuite}</p>` : `<p class="tour-ens">↻ ${ensuite}</p>`}<p class="tour-note" hidden></p>
      <div class="rang"><button type="button" class="btn" id="tour-prec"${TOUR.i ? '' : ' disabled'}>‹ Précédent</button><button type="button" class="btn vert" id="tour-suiv">${TOUR.i < L.length - 1 ? 'Suivant ›' : 'Terminer'}</button><button type="button" class="lien" id="tour-x">Quitter la démo</button></div>`;
    $('#tour-prec').onclick = () => tourAller(TOUR.i - 1); $('#tour-suiv').onclick = () => tourAller(TOUR.i + 1); $('#tour-x').onclick = tourFin;
    /* each tab draws itself (some after loading their data): look for the block, highlight it, keep it highlighted on redraws */
    let essais = 0, vu = false; const cherche = () => { if (TOUR.i < 0) return clearInterval(TOUR.minuterie); essais++;
      if (k === 'ventes' && !TOUR.ventesDemo && document.querySelector('#v-corps .carte h2') && !document.querySelector('.v-kpi') && document.querySelector('#v-demo') && !document.querySelector('#v-demo').checked) { TOUR.ventesDemo = true; const c = document.querySelector('#v-demo'); c.checked = true; c.dispatchEvent(new Event('change')); const nt = document.querySelector('#tour .tour-note'); if (nt) { nt.hidden = false; nt.textContent = 'Pas encore de ventes : la démo affiche les ventes de démonstration de la page (rien n’est enregistré).'; } }
      const c = tourCible(sels); if (c) { if (!c.classList.contains('tour-cible')) { $$('.tour-cible').forEach(e => e.classList.remove('tour-cible')); c.classList.add('tour-cible'); } if (!vu) { vu = true; c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
      if (essais > 240) clearInterval(TOUR.minuterie); };
    TOUR.minuterie = setInterval(cherche, 250); cherche(); };
  /* started from the Atelier's "Démo du cycle" card (owner, 4 Dec 2026: "move the demo cycle into Atelier") */
  window.mbTourCycle = () => { TOUR.ventesDemo = false; tourAller(0); };
  const afficher = () => { if (!permis(onglet)) onglet = (MENU.find(([k]) => k !== '|' && k !== 'guide' && permis(k)) || ['guide'])[0]; vues[onglet](); };
  window.MB_ADMIN = { cadre, api, action, dire, envoyerPhoto, etat: () => etat, majEtat: e => { if (e && typeof e === 'object') etat = e; } };
  const charger = async () => { etat = await api('state'); commandes = permis('commandes') ? await api('orders') : []; };
  async function demarrer() {
    const lien = new URLSearchParams(location.hash.slice(1)).get('lien');
    if (lien) return connexion(lien);
    const zl = new URLSearchParams(location.hash.slice(1)).get('zelty');
    /* « ⚙ Configurer » links from the basket (owner, 19 Dec 2026): admin.html#o=paiements-stripe opens Paiements at Stripe */
    const lo = (new URLSearchParams(location.hash.slice(1)).get('o') || '').match(/^([a-z0-9]+)(?:-([a-z-]+))?$/), cible = lo && vues[lo[1]] ? lo : null;
    try { await charger(); if (zl) { onglet = 'zelty'; history.replaceState(null, '', 'admin.html'); } if (cible) { onglet = cible[1]; history.replaceState(null, '', 'admin.html'); } afficher();
      if (cible?.[2]) { const el = document.getElementById('pay-' + cible[2]) || document.getElementById(cible[2]); if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('cible'); } } if (zl) dire(zl === 'ok' ? 'Boutique reliée à HubRise.' : 'HubRise n’a pas confirmé la liaison. Recommencez.', zl === 'ok'); } catch (x) { connexion(); if (x.code !== 401) dire('Le serveur ne répond pas.', false); }
  }
  setInterval(action(async () => { if (etat && (onglet === 'commandes' || (onglet === 'enligne' && !document.activeElement?.closest?.('#el-f, details'))) && !document.hidden && $('main')) { await charger(); afficher(); } }), 30000);
  demarrer();
})();
