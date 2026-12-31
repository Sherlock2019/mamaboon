/* Admin › Mode d’emploi: every feature in one table (owner, 31 Dec 2026: « update mod emploi with all the feature in table »).
   One line = [name, what it does, tab to open, state, what is missing]. States: ok = works; vous = waits for the owner; partie = works, a part is still missing.
   Keep it true: change the line in the same commit as the feature. English in admin-en-mots.js. */
window.mbGuideFonctions = [
  ['Caisse et paiements', [
    ['Menu tactile avec photos', 'La caisse montre chaque plat avec sa photo et son prix. Un geste l’ajoute.', 'applis', 'ok'],
    ['Raccourcis à la caisse', '« Mes raccourcis » : choisir ses favoris et ses menus complets, gardés sur chaque caisse.', 'applis', 'ok'],
    ['Espèces, carte, Ticket Restaurant et paiement mixte', 'La caisse enregistre le moyen de paiement, calcule la monnaie et partage un paiement en deux.', 'applis', 'partie', 'Le terminal de carte n’est pas relié : tapez le montant dessus.'],
    ['Paiement en ligne', 'Le client paie sur le site avant de venir.', 'paiements', 'vous', 'Vos clés PayGreen.'],
    ['Paiement par QR', 'Le client scanne l’addition et paie avec son téléphone.', 'paiements', 'vous', 'Vos clés PayGreen.'],
    ['Retrouver une commande et réimprimer', 'Recherche par numéro, téléphone ou date. La copie porte la mention DUPLICATA.', 'applis', 'ok'],
    ['Remboursement validé par un responsable', 'Toute la commande ou une partie. Le caissier demande, le responsable valide avec son mot de passe et une raison.', 'applis', 'ok'],
    ['Clôture de la journée', 'Compter les espèces, les cartes et les tickets, puis comparer avec les ventes. Ne remplace pas la clôture légale de la caisse officielle.', 'compta', 'ok'],
    ['Tickets imprimés', 'Ticket cuisine, ticket client et addition sur l’imprimante de la boutique.', 'zelty', 'vous', 'L’adresse IP de chaque imprimante.']]],
  ['Commandes et cuisine', [
    ['Toutes les commandes au même endroit', 'Le site, la borne et la caisse arrivent dans la même liste.', 'commandes', 'partie', 'Uber Eats et Deliveroo ne sont pas encore reliés.'],
    ['Borne de commande', 'Le client commande seul, avec des suggestions et un selfie facultatif.', 'applis', 'ok'],
    ['Écran cuisine', 'Les commandes à préparer, en cours et prêtes. Un écran peut montrer un seul poste : chaud, froid ou boissons.', 'applis', 'ok'],
    ['Écran de retrait et QR', 'Le numéro s’affiche quand c’est prêt. La caisse scanne le QR du client avant de remettre le sac.', 'applis', 'ok'],
    ['Stock partagé entre le site, la borne et la caisse', 'Les portions sont réservées avant chaque commande : la dernière n’est vendue qu’une fois.', 'stock', 'ok'],
    ['Ingrédients réservés', 'Deux plats qui partagent un ingrédient ne peuvent pas le vendre deux fois. La page montre le stock, le réservé et le libre.', 'stock', 'vous', 'Les recettes remplies.'],
    ['Last Minute Promotion', 'Vendre moins cher, avant la fermeture, ce qui reste.', 'v2', 'ok'],
    ['Contrôles d’ouverture et de fermeture', 'Les listes à cocher de la salle et de la cuisine, signées.', 'applis', 'ok']]],
  ['Stock, recettes et achats', [
    ['Stock actuel de chaque plat, tops et flops', 'Une tuile par plat, avec les portions qui restent à Antibes et à Sophia. Les 10 tops et les 10 flops s’affichent au-dessus, pour les plats, les menus et les menus business : aujourd’hui, 3 jours, semaine, mois ou année.', 'stock', 'ok'],
    ['Commander par lots de 100 portions', 'Touchez un plat : les recettes calculent les viandes, nouilles, riz, sauces, pains et légumes à acheter. La liste s’imprime.', 'stock', 'partie', 'Les quantités des recettes sont à vérifier en cuisine. Rien n’est envoyé aux fournisseurs.'],
    ['Réception de la commande', '« Reçue » ajoute les portions et les ingrédients au stock de la boutique, en une fois.', 'stock', 'ok'],
    ['Prix des ingrédients et prix de la commande', 'Tous les ingrédients des recettes, avec leur prix au kilo, au litre ou à la pièce. La commande affiche son total hors taxe.', 'stock', 'partie', 'Vos prix de fournisseurs. En attendant, des prix indicatifs de grossistes, avec leur source.'],
    ['Redémarrer', 'Remettre 100 portions de chaque plat, leurs ingrédients, et vider les écrans. Une copie est faite avant.', 'applis', 'ok'],
    ['Recettes et coût des plats', 'Les ingrédients, les quantités et le coût de chaque plat.', 'stock', 'vous', 'Vos quantités et vos prix d’achat.'],
    ['Déduction automatique des ingrédients', 'Quand la cuisine lance une commande, ses ingrédients sortent du stock.', 'stock', 'vous', 'Les recettes remplies.'],
    ['Ce que je peux produire maintenant', 'Le nombre de portions possibles avec les ingrédients qui restent.', 'stock', 'vous', 'Les recettes remplies.'],
    ['Que commander, et quand', 'La liste d’achats de la semaine, par fournisseur.', 'stock', 'vous', 'Vos ingrédients et vos fournisseurs.'],
    ['Cuisine centrale et livraisons', 'Sophia cuisine et livre Antibes. Chaque boutique confirme ce qu’elle reçoit.', 'atelier', 'ok'],
    ['Prévision des ventes', 'Combien de chaque plat, par jour et par boutique.', 'atelier', 'ok'],
    ['Prévision heure par heure', 'Plat par plat, avec l’erreur mesurée sur les 7 derniers jours ouverts. Un nouveau plat prend la moyenne de sa famille.', 'previsions', 'ok'],
    ['Allergènes et viandes', 'Les informations que la loi demande d’afficher.', 'fiches', 'ok']]],
  ['Marketing et site', [
    ['AIsight : chiffres et conseils', 'Nouveaux clients, clients qui reviennent, panier, visites, avis et publicité. Les conseils montrent les chiffres qui les justifient.', 'aisight', 'ok'],
    ['Avis de l’IA sur vos chiffres', 'L’IA lit les totaux d’AIsight et propose cinq actions.', 'aisight', 'vous', 'Une clé d’IA, à enregistrer dans Ventes.'],
    ['Sites de démonstration pour d’autres restaurants', '15 modèles. Un nom et un menu (PDF, Word ou texte collé) suffisent pour créer un site à ouvrir ou à télécharger.', 'solution', 'ok'],
    ['Offres, revenus et plan de lancement', 'Les trois offres et leurs prix, l’état réel de chaque fonction, le simulateur et ce qu’il reste à faire avant de vendre.', 'solution', 'partie', 'Un espace séparé par restaurant et l’abonnement en ligne.'],
    ['Créateur de site', 'Trois modèles, vos couleurs, vos textes, vos sections. Aperçu avant de publier, retour en arrière en un clic.', 'usine', 'ok'],
    ['Studio des applis', 'Le modèle BoonOS ou Square et la couleur, pour toutes les caisses, cuisines et écrans de retrait. Trois modèles pour la borne.', 'usineapps', 'ok']]],
  ['Clients et fidélité', [
    ['Compte client et historique', 'Chaque client retrouve ses commandes et ses coordonnées.', 'inscrits', 'ok'],
    ['Commander à nouveau', 'Le client reprend une ancienne commande en un geste. Le panier lui dit si un prix a changé ou si un plat manque.', 'inscrits', 'ok'],
    ['Statuts et points', 'Discovery, Jade, Gold et Black Lotus, selon les achats de l’année.', 'club', 'ok'],
    ['Carte de fidélité et récompenses', 'Le client montre le QR de « Mon compte ». La caisse ajoute ses points et retire la récompense.', 'club', 'ok'],
    ['Bonus membre', 'Une remise qui grandit avec le total des commandes.', 'inscrits', 'ok'],
    ['Cadeau d’anniversaire', 'Un e-mail et une remise le jour de l’anniversaire, pour les clients qui l’acceptent.', 'club', 'ok'],
    ['Offre de retour', 'Un e-mail aux clients absents depuis 45 jours, s’ils l’acceptent.', 'club', 'ok'],
    ['Groupes de clients', 'Nouveaux, réguliers, VIP et inactifs, calculés tout seuls. Vous réglez aussi votre propre groupe, par exemple 3 commandes et 50 € en 30 jours.', 'club', 'ok'],
    ['Question après chaque commande', 'Une note de 1 à 5 demandée par e-mail le lendemain du repas. Une mauvaise note devient un client à rappeler.', 'avis', 'ok']]],
  ['Entreprises et groupes', [
    ['Commande groupée', 'Chacun choisit et paie sa part, avec une remise de groupe.', 'v2', 'ok'],
    ['Livraison partagée', 'Un seul coursier pour tout le groupe. Le client voit ce qu’il économise.', 'v2', 'partie', 'Réserver le coursier automatiquement.'],
    ['Menus Ticket Restaurant par budget', 'Des menus complets composés selon le budget du client.', 'croisiere', 'ok'],
    ['Entreprises payées sur facture', 'Un code par entreprise, sans paiement au retrait.', 'v2', 'ok'],
    ['Commandes régulières', 'Les mêmes repas chaque semaine, créés tout seuls. Une date s’annule avant l’heure limite.', 'entreprises', 'ok'],
    ['Une facture par mois', 'Toutes les commandes remises d’une entreprise sur une seule facture, avec la TVA. Une erreur se corrige avec un avoir.', 'entreprises', 'vous', 'Votre SIRET et votre IBAN.']]],
  ['Direction', [
    ['Tableau de bord', 'Le résultat de chaque boutique et les alertes, la plus urgente en premier.', 'pilotage', 'ok'],
    ['Ventes, remises et remboursements du jour', 'Par boutique, par canal et par moyen de paiement.', 'compta', 'ok'],
    ['Rentabilité', 'Ce qui reste par canal, par boutique et par plat, après les ingrédients, l’emballage, la livraison et les commissions.', 'canaux', 'vous', 'Le coût de vos plats et vos commissions.'],
    ['Suggestions les plus rentables', 'Le site propose d’abord les accompagnements qui rapportent le plus.', 'tarifs', 'vous', 'Le coût de vos plats.'],
    ['Activité de l’équipe', 'Qui a fait quoi, et à quelle heure. Gardé un an.', 'utilisateurs', 'ok'],
    ['Droits de chaque personne', 'Chacun ne voit que ses onglets et sa boutique.', 'utilisateurs', 'ok'],
    ['Plusieurs boutiques', 'Horaires, prix et services propres à chaque boutique. Une boutique peut être masquée.', 'points', 'partie', 'Le stock d’une troisième boutique.'],
    ['Comparer les boutiques', 'Les chiffres des boutiques côte à côte, et ce que l’une peut prendre à l’autre.', 'reseau', 'ok'],
    ['Liaisons avec d’autres logiciels', 'Import des ventes (CSV) et envoi à la caisse par HubRise.', 'zelty', 'ok'],
    ['API pour vos partenaires', 'Un logiciel envoie ses commandes en cuisine et reçoit leur statut. Jamais deux fois la même commande.', 'partenaires', 'vous', 'Un partenaire à relier.']]]];
window.mbGuideTable = ({ permis, nomOnglet, esc }) => { const E = { ok: ['✓', 'En marche'], partie: ['◐', 'En partie'], vous: ['!', 'À activer'] }, tout = window.mbGuideFonctions.flatMap(([, l]) => l), n = k => tout.filter(f => f[3] === k).length;
  return `<section class="carte g-fonctions" id="guide-fonctions"><h2>Toutes les fonctions</h2><p class="g-bilan">${Object.entries(E).map(([k, [i, t]]) => `<span class="g-etat g-${k}">${i} <span>${t}</span> <b>${n(k)}</b></span>`).join('')}</p><p class="aide">« À activer » : la fonction est prête, il manque une information que vous seul avez. « En partie » : elle marche, et la colonne « Ce qui manque » dit ce qui reste à faire.</p>
    <div class="g-defile"><table><thead><tr><th>Fonction</th><th>Ce qu’elle fait</th><th>État</th><th>Ce qui manque</th><th>Où</th></tr></thead>${window.mbGuideFonctions.map(([m, l]) => `<tbody><tr class="g-mod"><th colspan="5" scope="colgroup">${esc(m)}</th></tr>${l.map(([nom, quoi, o, e, reste]) => `<tr><th scope="row">${esc(nom)}</th><td>${esc(quoi)}</td><td><span class="g-etat g-${e}">${E[e][0]} <span>${E[e][1]}</span></span></td><td>${reste ? esc(reste) : ''}</td><td>${permis(o) ? `<button type="button" data-guide-o="${o}">${esc(nomOnglet(o))}</button>` : esc(nomOnglet(o))}</td></tr>`).join('')}</tbody>`).join('')}</table></div></section>`; };
/* Admin › Mode d’emploi: the daily processes, step by step (owner, 31 Dec 2026: « update all process in mode d'emploi: stock refill, stock order, etc. »).
   One card = [title, when, tab to open, steps]. The words between « » are the real button names: change them in the same commit as the button. English in admin-en-mots.js. */
window.mbGuideProcessus = [
  ['Stock et achats', [
    ['Remettre des portions en stock', 'Quand un plat passe en orange (moins de 20 portions) ou en rouge (moins de 10).', 'stock', ['À droite, choisissez la boutique : Antibes ou Sophia.', 'Regardez « Tops et flops » : ce qui part vite, et ce qui reste. Puis « Stock actuel » sur chaque plat.', 'Touchez le plat. Chaque toucher ajoute 100 portions.', 'Les portions sont déjà là ? « Ajouter au stock maintenant ».', 'Il faut acheter les ingrédients ? « Commander ».', 'Dès l’ajout, le site, la borne et la caisse vendent le nouveau stock.']],
    ['Commander les ingrédients', 'Quand vous préparez des lots de 100 portions.', 'stock', ['Touchez les plats à produire : 100 portions à chaque fois.', 'Lisez « Ingrédients à commander » : les recettes donnent les quantités, par famille.', 'Vérifiez le prix. Le signe ≈ veut dire prix indicatif, pas encore celui de votre fournisseur.', '« Imprimer la liste d’achats », puis passez la commande à vos fournisseurs. Rien ne leur est envoyé d’ici.', '« Commander » garde la liste dans « En attente de livraison ». Le stock ne bouge pas encore.']],
    ['Recevoir la livraison', 'Quand les ingrédients arrivent.', 'stock', ['Comptez ce qui est livré.', 'Dans « En attente de livraison », touchez « Reçue : ajouter au stock ».', 'Les portions et les ingrédients entrent ensemble dans le stock de la boutique.', 'Il manque quelque chose ? Corrigez la quantité dans « Ingrédients », plus bas sur la page.', 'La livraison ne vient pas ? « Annuler ».']],
    ['Mettre à jour les prix d’achat', 'À chaque nouveau tarif ou nouvelle facture.', 'stock', ['Ouvrez « Prix des ingrédients », sous les plats.', 'Écrivez le prix hors taxe : par kilo, par litre ou par pièce.', '« Enregistrer les prix ». Votre prix remplace le prix indicatif.', 'Le coût des plats et le prix des commandes changent tout de suite.', 'Une hausse de plus de 5 % apparaît dans Boon OS.']],
    ['Ce que le stock fait tout seul', 'À chaque vente, sur le site, la borne ou la caisse.', 'stock', ['Le client commande : ses portions sont réservées.', 'La cuisine touche « En cuisson » : les ingrédients sortent du stock, une seule fois.', 'Une commande annulée avant la cuisine rend ses portions.', 'À 0 portion, le plat est en rupture partout.']],
    ['Arrêter la vente d’un plat', 'Quand il manque un ingrédient en plein service.', 'applis', ['Dans l’app Cuisine, touchez « Stock ».', 'Touchez « Rupture » sur le plat : il n’est plus en vente dans cette boutique.', 'Quand il revient, « Remettre en vente ».']],
    ['Faire l’inventaire', 'Une fois par semaine, ou quand un chiffre paraît faux.', 'stock', ['En bas de la page Stock, touchez « Mode inventaire (téléphone) ».', 'Comptez, et tapez la quantité de chaque ingrédient.', 'Enregistrez : le stock réel remplace le stock calculé.', 'L’écart est gardé en euros.']],
    ['Envoyer des ingrédients à l’autre boutique', 'Quand Sophia aide Antibes, ou l’inverse.', 'stock', ['Dans la page Stock, allez à « Transfert entre boutiques ».', 'Choisissez l’ingrédient, le sens et la quantité.', '« Transférer » : la quantité sort d’une boutique et entre dans l’autre.', 'Pour des plats déjà cuisinés, passez par l’Atelier : la boutique compte et confirme.']],
    ['Repartir à neuf', 'Avant une ouverture, ou après des essais.', 'applis', ['Dans Apps, allez à « Redémarrer », en bas de la page.', 'Tapez votre mot de passe et le mot REDEMARRER.', 'Chaque plat repart à 100 portions, avec ses ingrédients, et les écrans sont vides.', 'Une copie est faite d’abord. Les anciennes commandes restent dans « Commandes ».']]]],
  ['Service et fin de journée', [
    ['Une commande, du client au retrait', 'Pour le site, la borne et la caisse.', 'applis', ['La commande arrive dans l’app Cuisine et sonne.', '« Commencer », puis « En cuisson » : les ingrédients sortent du stock.', '« Prête » : le numéro s’affiche sur l’écran de retrait.', 'La caisse scanne le QR du client, encaisse s’il n’a pas payé, puis « Remettre ».']],
    ['Rembourser un client', 'Toute la commande, ou une partie.', 'applis', ['À la caisse, retrouvez la commande par numéro, téléphone ou date.', 'Le caissier choisit le montant et la raison, puis « Envoyer la demande ».', 'Un responsable valide avec son mot de passe.', 'Le remboursement est retiré des ventes du jour.']],
    ['Clôturer la journée', 'Chaque soir, après le dernier client.', 'compta', ['Dans Comptabilité, ouvrez « Clôturer la journée ».', 'Comptez les espèces, les cartes et les tickets.', 'Regardez l’écart : il est figé avec la clôture.', 'Faites aussi la clôture légale sur votre caisse officielle.']]]]];
window.mbGuideEtapes = ({ permis, nomOnglet, esc }) => `<section class="carte g-proc" id="guide-processus"><h2>Les processus, étape par étape</h2><p class="aide">Les mots entre « » sont les boutons à toucher.</p>${window.mbGuideProcessus.map(([m, l]) => `<h3>${esc(m)}</h3><div class="g-pl">${l.map(([t, quand, o, e]) => `<article><h4>${esc(t)}</h4><p>${esc(quand)}</p><ol>${e.map(x => `<li><span>${esc(x).replace(/« /g, '«\u00a0').replace(/ ([»:?])/g, '\u00a0$1')}</span></li>`).join('')}</ol>${permis(o) ? `<button type="button" data-guide-o="${o}"><span>Ouvrir</span> <span>${esc(nomOnglet(o))}</span></button>` : ''}</article>`).join('')}</div>`).join('')}</section>`;
