/* English for the kitchen and counter apps (owner, 20 Dec 2026: « add languages flag in pos apps »).
   Loaded the first time English is chosen. The apps keep drawing in French; this file rewrites the text on screen as it appears,
   and keeps the French text so « FR » puts it back without reloading (an order being typed is never lost).
   Dish and section names come from the website's own English menu (catalogue.js + en.js), never a second list. */
window.MB_EN = (() => {
  const U = {
    'Modifier le code': 'Change the code', 'Code de la commande': 'Code of the order', 'Type de menu': 'Menu type', 'Paiement prévu': 'Planned payment', 'Le numéro du client et le QR code ne changent pas. Prévoir un paiement n’encaisse rien.': 'The customer number and the QR code do not change. Planning a payment takes no money.', 'Code modifié.': 'Code changed.',
    'Ticket client': 'Customer ticket', 'Ticket cuisine': 'Kitchen ticket', 'Addition': 'Bill', 'Réimprimer': 'Print again', 'Les plats à préparer.': 'The dishes to prepare.', 'Le numéro et le QR code du client.': 'The customer’s number and QR code.', 'Chaque plat avec son prix.': 'Each dish with its price.', 'Une copie ne crée ni commande ni paiement. Un ticket déjà sorti porte la mention DUPLICATA.': 'A copy creates no order and no payment. A ticket already printed is marked DUPLICATA.', 'L’addition n’est pas un ticket de caisse : le ticket officiel sort de votre caisse enregistreuse.': 'The bill is not an official receipt: that one comes from your cash register.', 'Dernières impressions': 'Latest prints', 'Envoyé à l’imprimante. S’il ne sort pas, ouvrez « Dernières impressions ».': 'Sent to the printer. If it does not come out, open “Latest prints”.', 'Envoyé à l’imprimante.': 'Sent to the printer.', 'Imprimé': 'Printed', 'Jamais sorti': 'Never came out', 'Les 24 dernières heures. Un ticket qui n’est pas sorti reste ici.': 'The last 24 hours. A ticket that did not come out stays here.', 'Vérifiez que l’imprimante est allumée et qu’elle a du papier, puis touchez « Réessayer ».': 'Check that the printer is on and has paper, then tap “Try again”.', 'Plus besoin': 'Not needed', 'Aucune impression pour le moment.': 'Nothing printed yet.', 'Ticket retiré de la liste.': 'Ticket removed from the list.', 'Des tickets ne sont jamais sortis.': 'Some tickets never came out.', 'Voir et réimprimer': 'See and print again', 'Scanner QR': 'Scan QR', 'Scanner un ticket': 'Scan a ticket', 'Placez le QR code du client devant la caméra.': 'Hold the customer’s QR code in front of the camera.', 'Ou le numéro du ticket': 'Or the ticket number', 'Changer de caméra': 'Switch camera', 'Lire une photo': 'Read a picture', 'Vérification…': 'Checking…', 'Ce QR code n’est pas un ticket MamaBoon.': 'This QR code is not a MamaBoon ticket.', 'Ticket vérifié': 'Ticket checked', 'Ticket': 'Ticket', 'Déjà remise au client': 'Already given to the customer', 'Commande annulée': 'Order cancelled', 'Aucun QR code lisible sur cette photo.': 'No readable QR code in this picture.', 'Photo illisible.': 'Picture not readable.', 'Tapez le numéro du ticket.': 'Type the ticket number.', 'Lecteur non chargé. Vérifiez le Wi-Fi.': 'Reader not loaded. Check the Wi-Fi.', 'Pas de caméra sur cet appareil. Tapez le numéro du ticket.': 'No camera on this device. Type the ticket number.', 'La caméra est bloquée. Autorisez-la pour cette appli dans les réglages de la tablette. Tapez le numéro du ticket.': 'The camera is blocked. Allow it for this app in the tablet’s settings. Type the ticket number.', 'Cette version de l’appli n’a pas accès à la caméra : installez la nouvelle appli Caisse (administration, « Applis »). Tapez le numéro du ticket.': 'This version of the app cannot use the camera: install the new Counter app (admin, “Apps”). Type the ticket number.', 'Ticket inconnu. Demandez son numéro au client.': 'Unknown ticket. Ask the customer for the number.',
    'Tickets': 'Tickets', 'Prêt à imprimer': 'Ready to print', 'La prochaine commande sortira ici.': 'The next order will come out here.', 'Voir un ticket d’exemple': 'See a sample ticket', 'Imprimer sur papier': 'Print on paper', 'Rejouer': 'Play again', 'Appeler': 'Call', 'Exemple': 'Sample', 'Essai': 'Test', 'Commandée le': 'Ordered on', 'Pas de téléphone': 'No phone number', 'Aucune commande en ce moment.': 'No orders right now.', 'Sonner à chaque nouvelle commande': 'Ring for each new order', 'Le ticket papier sort tout seul quand une imprimante est réglée pour la boutique.': 'The paper ticket comes out by itself when a printer is set for the shop.',
    'Caissier': 'Cashier', 'Cuisine': 'Kitchen', 'Caisse': 'Counter', 'Site': 'Website', 'Boutique': 'Shop', 'Les deux boutiques': 'Both shops', 'Quelle boutique ?': 'Which shop?', 'Cette tablette affichera seulement ses commandes.': 'This tablet will show only its orders.',
    'Commandes en ligne': 'Online orders', 'Nouvelle commande': 'New order', 'Commandes': 'Orders', 'Commande': 'Order', 'Réglages': 'Settings',
    'Installer l’appli': 'Install the app', 'Installer l’application': 'Install the app', 'Installer la version simple': 'Install the simple version',
    'Télécharger l’appli Android': 'Download the Android app', 'Ajouter à l’écran d’accueil': 'Add to Home Screen', 'Sur l’écran d’accueil': 'On the home screen',
    'Sur place': 'Eat in', 'À emporter': 'Takeaway', 'Livraison': 'Delivery', 'Retrait': 'Pickup', 'Touchez un plat pour l’ajouter.': 'Tap a dish to add it.',
    'Touchez un plat pour l’ajouter': 'Tap a dish to add it', 'Total': 'Total', 'Valider': 'Confirm', 'Plat, ingrédient…': 'Dish, ingredient…', 'Chercher un plat': 'Search a dish',
    'Menu Ticket Resto': 'Meal voucher menu', 'Menu d’équipe': 'Team menu', 'Ticket Restaurant': 'Meal voucher', 'Carte': 'Menu', 'Boons': 'Boons',
    'Ajouter': 'Add', 'Ajouter un': 'Add one', 'Ajouter à la commande': 'Add to order', 'Ajouté : ': 'Added: ', '‹ Ajouter des plats': '‹ Add dishes',
    'Annuler': 'Cancel', 'Annuler la commande': 'Cancel the order', 'Annulée': 'Cancelled', 'Commande annulée': 'Order cancelled', 'Garder la commande': 'Keep the order',
    'Autre': 'Other', 'Avec couverts': 'With cutlery', 'Boissons en plus': 'Extra drinks', 'Desserts en plus': 'Extra desserts', 'Entrées en plus': 'Extra starters',
    'Dessert au prix formule, un par formule': 'Dessert at set-lunch price, one per set lunch', 'Formules, boisson comprise': 'Set lunches, drink included',
    'Budget': 'Budget', 'Budget du client': 'Customer’s budget', 'Rien dans ce budget.': 'Nothing in this budget.', 'Pas de menu complet à ce prix. Plats dans le budget :': 'No full menu at this price. Dishes within the budget:',
    'Changer de caissier': 'Change cashier', 'Connexion caissier': 'Cashier sign-in', 'Nom d’utilisateur': 'Username', 'Mot de passe': 'Password',
    'Chaque personne a son nom et son mot de passe. L’administrateur crée les comptes dans « Utilisateurs », rôle « Caissier ».': 'Each person has their own name and password. The administrator creates the accounts in « Utilisateurs », role « Caissier ».',
    'Les commandes sont notées à ce nom. Pour changer, la personne suivante saisit son nom et son mot de passe.': 'Orders are recorded under this name. To change, the next person enters their name and password.',
    'Choisir': 'Choose', 'Client': 'Customer', 'Nom du client': 'Customer name', 'Table ou nom': 'Table or name', 'Table': 'Table', 'Téléphone': 'Phone', 'Message': 'Message',
    'Commencer': 'Start', 'Commencée': 'Started', 'En attente': 'Waiting', 'En cours': 'In progress', 'En cuisson': 'Cooking', 'Prête': 'Ready', 'Prêtes': 'Ready',
    'Remettre': 'Hand over', 'Remise au client': 'Handed to customer', 'Livrée': 'Delivered', 'Terminé': 'Done', 'Terminées aujourd’hui': 'Finished today',
    'Commande commencée.': 'Order started.', 'Commande en attente.': 'Order waiting.', 'Commande en cuisson.': 'Order cooking.', 'Commande prête.': 'Order ready.',
    'Commande remise.': 'Order handed over.', 'Commande terminée.': 'Order finished.', 'Commande payée et remise.': 'Order paid and handed over.',
    'Commande d’essai': 'Test order', 'Commande d’essai créée.': 'Test order created.', 'Créer la commande d’essai': 'Create the test order', 'Essai, pas une vraie commande': 'Test, not a real order',
    'Elle apparaît ici et l’e-mail de confirmation part vraiment à l’adresse indiquée, avec la copie à la boutique. Elle ne compte pas dans les ventes.': 'It appears here and the confirmation e-mail really goes to the address given, with the copy to the shop. It does not count in sales.',
    'Compris': 'Got it', 'Confirmer': 'Confirm', 'Confirmer la livraison': 'Confirm delivery', 'Fermer': 'Close', 'Retour': 'Back', 'Ouvrir': 'Open', 'Modifier': 'Edit', 'Partager': 'Share',
    'Détails': 'Details', 'Voir la commande': 'See the order', 'État de la commande': 'Order status', 'Envoyer': 'Send', 'Envoyer en cuisine': 'Send to kitchen', 'Envoyée en cuisine.': 'Sent to the kitchen.',
    'Encaisser': 'Take payment', 'Encaisser et remettre': 'Take payment and hand over', 'Espèces': 'Cash', 'Sur facture': 'On invoice', 'Payer plus tard': 'Pay later',
    'Paiement': 'Payment', 'Paiement noté.': 'Payment recorded.', 'Paiement reçu': 'Payment received', 'Payée': 'Paid', 'Non payée': 'Not paid', 'Payée et remise': 'Paid and handed over',
    'Remise': 'Discount', 'Mélange': 'Mix', 'Enlever': 'Remove', 'Enlever le dernier': 'Remove the last one', 'Enlever un': 'Remove one', 'Enlevé': 'Removed', 'Retirer': 'Remove', 'Vider': 'Empty',
    'Deux de moins': 'Two fewer', 'Deux de plus': 'Two more', 'Personnes': 'People', 'Taille de l’équipe': 'Team size', 'Remplir': 'Fill', 'Remplir d’un geste': 'Fill in one tap', 'Trop d’extras': 'Too many extras',
    'Menu d’équipe ajouté.': 'Team menu added.', 'Indisponible': 'Unavailable', 'Aucun plat en vente. Ouvrez-les dans l’administration.': 'No dish on sale. Open them in the administration.',
    'Aucun plat ne correspond. Essayez un autre mot.': 'No dish matches. Try another word.', 'Note pour la cuisine': 'Note for the kitchen', 'Notes rapides': 'Quick notes',
    'Sans coriandre': 'No coriander', 'Sans piment': 'No chilli', 'Heure rapide': 'Quick time', 'Tout de suite': 'Right away', 'Aujourd’hui': 'Today', 'Service': 'Service', 'Tous': 'All',
    'Aucune commande du site pour le moment. Elles arrivent ici toutes seules.': 'No website orders yet. They arrive here by themselves.',
    'Aucune commande pour le moment.': 'No orders yet.', 'Aucune commande terminée aujourd’hui.': 'No order finished today.', 'Aucune nouvelle commande. Elles arrivent ici toutes seules.': 'No new order. They arrive here by themselves.',
    'Rien pour le moment.': 'Nothing for now.', 'Appelez le client pour le prix de la livraison.': 'Call the customer for the delivery price.', '2. Appelez le client pour son accord et le paiement.': '2. Call the customer for their agreement and the payment.',
    'Prix de la livraison, en €': 'Delivery price, in €', 'Livraison confirmée, le client reçoit un e-mail.': 'Delivery confirmed, the customer gets an e-mail.', 'Livreur : ': 'Courier: ',
    'E-mail de confirmation envoyé.': 'Confirmation e-mail sent.', 'E-mail d’annulation envoyé.': 'Cancellation e-mail sent.', 'E-mail envoyé.': 'E-mail sent.',
    'E-mail non parti : appelez le client.': 'E-mail not sent: call the customer.', 'E-mail « commande reçue » envoyé.': '« Order received » e-mail sent.', 'Écrire un e-mail': 'Write an e-mail', 'Votre e-mail': 'Your e-mail',
    'Le client n’a pas été prévenu par e-mail.': 'The customer was not told by e-mail.', 'Pour prévenir par téléphone :': 'To tell them by phone:', 'Raison': 'Reason',
    'Votre commande aura environ 15 minutes de retard. Merci de votre patience.': 'Your order will be about 15 minutes late. Thank you for your patience.',
    'Le serveur ne répond pas. Réessayez.': 'The server is not answering. Try again.', 'Pas de connexion. Vérifiez le Wi-Fi.': 'No connection. Check the Wi-Fi.', 'Le serveur ne répond pas. Rien n’est perdu, réessayez dans une minute.': 'The server is not answering. Nothing is lost, try again in a minute.', 'Le menu ne s’est pas chargé. La commande est gardée, réessayez.': 'The menu did not load. The order is kept, try again.',
    'Connexion perdue. Les nouvelles commandes n’arrivent pas : vérifiez le Wi-Fi.': 'Connection lost. New orders are not arriving: check the Wi-Fi.', 'Réessayer': 'Try again',
    'Imprimante': 'Printer', 'Imprimantes trouvées': 'Printers found', 'Imprimer': 'Print', 'Ne plus imprimer ici': 'Stop printing here', 'Copies': 'Copies', 'Papier': 'Paper', 'Adresse IP': 'IP address', 'Port': 'Port', 'Tester': 'Test',
    'Aucune imprimante réglée pour cette boutique.': 'No printer set up for this shop.', 'Imprimante réglée : un ticket d’essai arrive.': 'Printer set: a test ticket is coming.', 'Ticket envoyé à l’imprimante.': 'Ticket sent to the printer.',
    'Recherche sur le Wi-Fi, quelques secondes…': 'Searching the Wi-Fi, a few seconds…', 'Chercher à nouveau': 'Search again', 'Saisir l’adresse à la main': 'Enter the address by hand', 'Saisissez l’adresse IP.': 'Enter the IP address.',
    'Touchez « Tester » : la bonne imprimante sort un petit ticket.': 'Tap « Test »: the right printer prints a small ticket.', 'Essai en cours…': 'Testing…',
    'Un navigateur ne peut pas parler à une imprimante du réseau. Il faut l’appli Android, qui la cherche et imprime toute seule.': 'A browser cannot talk to a network printer. You need the Android app, which finds it and prints by itself.',
    'L’appli Android imprime aussi les tickets sur l’imprimante de la boutique, sans PC.': 'The Android app also prints tickets on the shop printer, with no PC.', 'Ou la version simple, sans impression directe :': 'Or the simple version, without direct printing:',
    'Ouvrez cette page dans': 'Open this page in', 'en haut à droite.': 'at the top right.', 'Touchez': 'Tap', 'Touchez le menu': 'Tap the menu',
    'Sonner tant qu’une nouvelle commande n’est pas commencée': 'Ring until a new order is started', 'Écouter la sonnerie': 'Play the ringtone', 'Touchez ici pour activer la sonnerie des nouvelles commandes': 'Tap here to turn on the new-order ringtone',
    'Gardez l’appli ouverte et la tablette branchée : fermée, elle ne sonne pas.': 'Keep the app open and the tablet plugged in: closed, it does not ring.',
    'Écran de retrait': 'Pickup screen', 'À ouvrir sur une tablette ou une télé tournée vers les clients : les numéros en préparation et prêts, sans nom.': 'Open on a tablet or TV facing customers: numbers being prepared and ready.',
    'Boons': 'Boons', 'Bánh mì': 'Bánh mì', 'Desserts': 'Desserts', 'Boissons': 'Drinks', 'Nems': 'Nems', 'Phở et plus': 'Phở and more', 'Cơm': 'Cơm',
    'Plusieurs moyens': 'Several ways', 'Le reste': 'The rest', 'Le compte est bon.': 'The amounts add up.', 'Montant incorrect.': 'Wrong amount.', 'Espèces reçues': 'Cash received', 'Compte juste': 'Exact amount', 'Choisissez le paiement.': 'Choose the payment.',
    'Langue': 'Language', 'Passer en français': 'Passer en français', 'Switch to English': 'Switch to English'
  };
  const J = { 'lun.': 'Mon', 'mar.': 'Tue', 'mer.': 'Wed', 'jeu.': 'Thu', 'ven.': 'Fri', 'sam.': 'Sat', 'dim.': 'Sun' }, M = { 'janv.': 'Jan', 'févr.': 'Feb', mars: 'Mar', avr: 'Apr', 'avr.': 'Apr', mai: 'May', juin: 'Jun', 'juil.': 'Jul', août: 'Aug', 'sept.': 'Sep', 'oct.': 'Oct', 'nov.': 'Nov', 'déc.': 'Dec' };
  const R = [
    [/^(lun\.|mar\.|mer\.|jeu\.|ven\.|sam\.|dim\.) (\d{1,2}) (\S+)$/, (m, j, d, mo) => `${J[j]} ${d} ${M[mo] || mo}`],
    [/^Terminées \((\d+)\)$/, 'Finished ($1)'], [/^(\d+) prête\(s\)$/, '$1 ready'], [/^Connecté : (.+?)(\. Changer de caissier)?$/, (m, n, c) => 'Signed in: ' + n + (c ? '. Change cashier' : '')],
    [/^Annuler la commande de (.+) \?$/, 'Cancel $1’s order?'], [/^Appeler (.+)$/, 'Call $1'], [/^Encaisser (.+)$/, 'Take payment $1'], [/^E-mail à (.+)$/, 'E-mail to $1'],
    [/^Ouvrir l’écran (.+)$/, 'Open the $1 screen'], [/^Prévenir par e-mail : (.+)$/, 'Tell them by e-mail: $1'], [/^À rembourser au client : (.+)\.$/, 'To refund to the customer: $1.'],
    [/^Étiquettes : (.+)$/, 'Labels: $1'], [/^reste (.+)$/, '$1 left'], [/^Bonus membre (.+) %$/, 'Member bonus $1 %'], [/^Commande : (.+)$/, 'Order: $1'],
    [/^Acompte de (.+) : rendu au client, sauf si la raison est « Client absent »\.$/, 'Deposit of $1: refunded to the customer, unless the reason is « Client absent ».'],
    [/^L’acompte de (.+) sera rendu au client\.$/, 'The deposit of $1 will be refunded to the customer.'],
    [/^Cette commande est payée : (.+) à rembourser au client\. Le remboursement n’est pas automatique\.$/, 'This order is paid: $1 to refund to the customer. The refund is not automatic.'],
    [/^1\. Demandez le prix à (.+)\.$/, '1. Ask $1 for the price.'], [/^Un Mama Mango Coco à (.+) par formule\.$/, 'One Mama Mango Coco at $1 per set lunch.'],
    [/^Reste à payer : (.+)$/, 'Left to pay: $1'], [/^Il y a (.+) de trop\.$/, '$1 too much.'], [/^Il manque (.+)\.$/, '$1 missing.'], [/^À rendre : (.+)$/, 'Change to give: $1'],
    [/^Commandée le (.+)$/, 'Ordered on $1'], [/^Enlever un (.+)$/, 'Remove one $1'], [/^Ajouter un (.+)$/, 'Add one $1'], [/^Ajouter (.+)$/, 'Add $1'], [/^(\d+) commandes?$/, (m, n) => n + (n === '1' ? ' order' : ' orders')]
  ];
  let plats = {}, prets = false, obs = null; const orig = new Map(), ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
  const tr = s => { if (U[s]) return U[s]; if (plats[s]) return plats[s]; for (const [re, p] of R) if (re.test(s)) return s.replace(re, p); const e = window.EN ? EN.tr(s) : s; return e !== s ? e : null; };
  function noeud(n) {
    if (n.nodeType === 3) { const v = n.nodeValue, t = v.replace(/\s+/g, ' ').trim(); if (!t) return; const e = tr(t); if (e && e !== t) { if (!orig.has(n)) orig.set(n, v); n.nodeValue = (/^\s/.test(v) ? ' ' : '') + e + (/\s$/.test(v) ? ' ' : ''); } return; }
    if (n.nodeType !== 1 || n.matches('script,style,[data-brut]')) return;
    for (const a of ATTR) if (n.hasAttribute(a)) { const v = n.getAttribute(a), e = tr(v); if (e && e !== v) { const k = orig.get(n) || {}; if (!(a in k)) k[a] = v; orig.set(n, k); n.setAttribute(a, e); } }
    n.childNodes.forEach(noeud);
  }
  const charger = src => new Promise((ok, ko) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.append(s); });
  async function preparer() {
    if (prets) return; prets = true;
    try { await charger('/js/catalogue.js'); await charger('/js/en.js');
      const n = EN.noms(); CARTE.forEach(s => s.plats.forEach(p => { const e = n[p.id]; if (e) { if (e[0]) plats[p.nom] = e[0]; if (e[1] && p.desc) plats[p.desc] = e[1]; } }));
    } catch { /* words still switch; dish names stay French */ }
  }
  async function on() {
    document.documentElement.lang = 'en'; noeud(document.body);
    if (!obs) obs = new MutationObserver(l => l.forEach(x => x.type === 'characterData' ? noeud(x.target) : x.type === 'attributes' ? noeud(x.target) : x.addedNodes.forEach(noeud)));
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    await preparer(); noeud(document.body);
  }
  function off() {
    if (obs) obs.disconnect(); document.documentElement.lang = 'fr';
    orig.forEach((v, n) => { if (!n.isConnected) return; if (n.nodeType === 3) n.nodeValue = v; else for (const a in v) n.setAttribute(a, v[a]); }); orig.clear();
  }
  return { on, off, tr };
})();
