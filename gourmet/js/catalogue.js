/* MamaBoon — all the content lives here.
   CARTE (trattoria): dishes, prices and allergens from the Antibes Zelty page (read 29 Nov 2026),
   plus dishes shown only on mamaboon.fr or the MamaBoon demo site (section "Aussi chez MamaBoon").
   PRODUITS (épicerie): DEMO catalogue. Names are generic, prices are placeholders to validate (ramen: 2.50 € given by MamaBoon).
   Prices and "on sale" are managed in the admin page; the values here are the starting point. */

/* true: every order goes to Zelty. The site's own checkout is closed, in the browser AND on the server. */
const COMMANDES_ZELTY = false;
/* true: a shop without its own Uber Eats page shows the Antibes one. Preview: panier.html?apercu=commande */
const UBER_PAR_ANTIBES = true;
/* Uber Direct (courier on request): off for now (owner, 7 Dec 2026); true shows it again in the baskets and the header */
const UBER_DIRECT = false;
/* "Vider le panier" button */
const VIDER_PANIER = true;
/* MamaBoon Market opening (February 2027): set to true to remove the notice */
const MARCHE_OUVERT = false;

/* contact details; leave whatsapp empty to hide the button (international format, digits only) */
/* MamaBoon's organic partners, shown on the recipe pages. Add ['Name', 'https://…'] when MamaBoon gives them; empty = only the commitments link.
   b meat, v poultry, p fish, c seafood */
const PARTENAIRES_BIO = { b: [], v: [], p: [], c: [] };
const ENGAGEMENTS = 'https://mamaboon.fr/missions-et-valeurs/';
const CONTACT = { nous: 'admin@mamaboon.com' /* the « Nous contacter » section (owner, 1 Jan 2027) */, email: 'contact@mamaboon.fr', emploi: 'job@mamaboon.fr', whatsapp: '' };
/* franchise section of "Rejoindre MamaBoon": these are the default texts; the owner changes them in the admin "Franchise" tab (3 Dec 2026) */
const FRANCHISE_DEF = { actif: true, titre: 'Ouvrez votre MamaBoon, à Votre Façon, avec la Richesse de votre Région', accroche: 'Une carte vietnamienne qui a fait ses preuves. Des producteurs de votre région. Un MamaBoon qui ressemble à votre ville.',
  intro: 'Imaginez un restaurant où l’on revient pour les nems maison, le bánh mì au porc laqué ou le phở, et où l’on découvre au fil des saisons vos spécialités. Avec MamaBoon, vous partez d’une carte déjà exploitée à Antibes et Sophia Antipolis. Vous la faites vivre avec les produits, les artisans et les habitudes de votre région.',
  atouts: [['Des recettes signatures et la liberté de créer', 'Les Boons, bánh mì, nems et phở donnent à chaque MamaBoon son identité. À partir de cette carte commune, vous pouvez créer un plat du jour, choisir vos fournisseurs locaux et proposer des spécialités qui ont du sens chez vous. Près d’un port, imaginez une salade de papaye verte avec l’arrivage du jour. Dans un quartier de bureaux, créez des menus à partager pour les entreprises voisines.'],
    ['Une enseigne reconnue, trois activités à développer', 'MamaBoon figure dans le Guide régional Gault&Millau PACA Corse 2024–2025. Selon votre emplacement et votre clientèle, votre projet peut s’appuyer sur le traiteur vietnamien, les menus d’entreprise et l’épicerie asiatique Boon Market.'],
    ['Présentez-nous votre projet', 'Le programme de franchise est en préparation. Parlez-nous de votre ville, de votre parcours et du MamaBoon que vous aimeriez y ouvrir. Nous vous recontacterons pour échanger avec vous et vous présenter les conditions du programme.']],
  apports: ['Moins de 50 000 €', '50 000 à 100 000 €', '100 000 à 200 000 €', 'Plus de 200 000 €'], delais: ['D’ici 6 mois', 'D’ici 12 mois', 'D’ici 18 mois'], question: 'Quels produits, producteurs ou spécialités de votre région aimeriez-vous faire découvrir dans votre MamaBoon ?', bouton: 'Candidature', email: '',
  /* every text of the section editable in the admin (owner, 7 Dec 2026) */
  sur: 'Franchise MamaBoon', legende: 'À vos côtés pour faire grandir vos Revenus', recrute: 'Nous recrutons aussi', formTitre: 'Ma candidature franchise',
  experiences: ['Restauration', 'Commerce', 'Autre secteur', 'Première création'],
  /* the franchise package, same marks as the Antibes post */
  pack: "### Ce que nous vous apportons\n\n- [google] **La réputation de l’enseigne MamaBoon sur Google**, avec **plus de 1 000 avis et une note supérieure à 4,7 sur 5** pour le goût et la qualité de notre Menu.\n- [gaultmillau] **Une enseigne reconnue.** MamaBoon figure dans le Guide régional Gault&Millau PACA Corse 2024–2025 : une reconnaissance qui accompagne votre MamaBoon.\n- [instagram] **Une communauté Instagram développée depuis quatre ans.** Vous bénéficiez de la visibilité de l’enseigne et d’un canal déjà établi pour présenter vos nouveautés, vos offres et vos événements.\n- [appli] **Un site web et une App dédiés à votre MamaBoon.** Vos clients commandent depuis leur smartphone pour multiplier vos commandes, et vous disposez d’un espace de gestion dédié à votre boutique dans notre site web : menu, prix, stock, commandes, équipe et ventes.\n- [menus] **Un menu pour chaque type de clients :** Gourmet, Entreprise, Plage et Port de plaisance, et vos menus personnalisés.\n- [engrenages] **Vous allez démarrer tout de suite** en gagnant 3 ans de recherche, de développement et de marketing, avec **une organisation déjà en place.** Vous bénéficiez de l’enseigne et du savoir-faire de MamaBoon, de menus éprouvés, d’une logistique déjà en place, de l’approvisionnement de vos plats depuis notre cuisine centrale et d’un accompagnement à l’ouverture et durant toute la franchise, pour faire grandir les revenus de votre MamaBoon, car !!votre succès, c’est notre succès ! 🤝🚀!!" };
/* MamaBoon Sophia Antipolis takeover proposal (owner, 8 Dec 2026): shown on the franchise page when the visitor's shop is Sophia.
   Same marks as Antibes; no Menu Croisière (Antibes only). Google reviews and Gault&Millau are the brand's (the reviews are the
   Antibes shop's), so they are worded as the brand's reputation, not as Sophia's own figures. */
FRANCHISE_DEF.soph = { badge: 'Franchise MamaBoon', titre: '🌿 MamaBoon Sophia Antipolis cherche son futur franchisé !', accroche: 'Reprenez une boutique en activité, avec la cuisine centrale MamaBoon sur place, des menus Entreprise ciblés pour 2 750 entreprises et 46 000 clients potentiels de la Technopole Sophia Antipolis.', bouton: 'Découvrir la reprise',
  /* intro = the owner's text, word for word (8 Dec 2026); its closing call to action is the last paragraph of the post */
  post: "## 🌿 MamaBoon Sophia Antipolis cherche son futur franchisé !\n\n**Reprenez une boutique en activité, avec la cuisine centrale MamaBoon sur place.**\n\nÀ Sophia Antipolis, votre boutique est **la première servie à chaque production**. Les plats passent directement de la cuisine à votre comptoir, tout juste préparés et prêts à servir. **Pas de trajet entre la cuisine et la boutique**. Vous économisez les frais de livraison pour cet approvisionnement et gagnez du temps sur le réassort du midi.\n\n### Ce que vous reprenez\n\n- **Une boutique qui réalise déjà du chiffre d’affaires**, avec une clientèle en place, une carte vietnamienne et un historique de ventes pour préparer votre prévisionnel.\n- **Une organisation déjà en place**, avec les recettes MamaBoon, une production sur place et un accompagnement à la reprise et au quotidien.\n- **Des outils et des canaux de vente existants**, avec le site, l’application, l’espace de gestion de la boutique et la visibilité de la marque sur Instagram **@mamaboon**.\n\n### 💼 Le potentiel à Sophia, les commandes d’entreprise\n\nLe **Menu Business** est conçu pour les réunions, formations et déjeuners d’équipe. Une seule entreprise peut commander pour tout un service et revenir chaque semaine. Avec la cuisine sur place, vous pouvez préparer les quantités confirmées et servir à l’heure du déjeuner.\n\n### Une enseigne à la réputation déjà établie\n\n- [google] **La réputation de l’enseigne MamaBoon sur Google**, avec **plus de 1 000 avis et une note supérieure à 4,7 sur 5** pour le goût et la qualité de notre Menu.\n- [gaultmillau] **Une enseigne référencée par Gault&Millau.** Le macaron affiché sur notre site met en valeur cette reconnaissance.\n- [appli] **Un site web et une App dédiés à votre MamaBoon.** Vos clients commandent depuis leur smartphone pour multiplier vos commandes, et vous disposez d’un espace de gestion dédié à votre boutique dans notre site web : menu, prix, stock, commandes, équipe et ventes.\n- [instagram] **Une communauté Instagram développée depuis quatre ans.** Vous bénéficiez de la visibilité de l’enseigne et d’un canal déjà établi pour présenter vos nouveautés, vos offres et vos événements.\n\n[titre-business]\n\nEn plus du Menu Gourmet, **un Menu Business pensé pour les entreprises de Sophia Antipolis** : formules du midi payables en Ticket Restaurant, menus d’équipe de 4 à 10 personnes et vos menus personnalisés. [Découvrir le Menu Business](business.html)\n\n[bandeau-business]\n\n[titre-gourmet]\n\n**Votre carte signature, déjà éprouvée.** Boons, bánh mì, cơm, phở et nems maison : la carte MamaBoon servie à Antibes et à Sophia Antipolis, préparée chaque jour dans la cuisine centrale, juste à côté de votre comptoir. Vous pouvez y ajouter votre plat du jour et vos spécialités. [Voir le Menu Gourmet](index.html#la-carte)\n\n[bandeau-gourmet]\n\n- [engrenages] **Vous allez démarrer tout de suite** en gagnant 3 ans de recherche, de développement et de marketing, avec **une organisation déjà en place.** Vous bénéficiez de l’enseigne et du savoir-faire de MamaBoon, de menus éprouvés, de la cuisine centrale MamaBoon sur place et d’un accompagnement à la reprise et durant toute la franchise, pour faire grandir les revenus de votre MamaBoon, car !!votre succès, c’est notre succès ! 🤝🚀!!\n\n### Les chiffres à regarder avant de vous lancer\n\nLors d’un échange confidentiel, nous vous présenterons **le chiffre d’affaires mensuel et annuel, le nombre de commandes, le panier moyen, le coût des produits et les principales charges**, dont le loyer et le personnel. Vous pourrez ainsi évaluer l’activité actuelle et chiffrer le potentiel des commandes d’entreprise dans votre prévisionnel.\n\n> **En résumé, vous reprenez une boutique en activité avec la cuisine centrale MamaBoon sur place**, une clientèle, un historique de ventes, une enseigne reconnue par Gault&Millau et une présence en ligne déjà établie. Le **Menu Business** vous donne une piste concrète pour développer les commandes des entreprises de Sophia Antipolis.\n\n**Envie de reprendre MamaBoon Sophia Antipolis ?** Écrivez-nous en message privé avec quelques mots sur votre parcours. Lors d’un premier échange confidentiel, nous vous présenterons la boutique, ses chiffres et les conditions de reprise." };
/* MamaBoon Antibes banner + takeover post at the top of the franchise page (owner, 6 Dec 2026); post marks: ## title, ### subtitle, - point, **bold**, [text](https://link), [logos], > highlighted box; the last plain paragraph is the call to action */
FRANCHISE_DEF.ant = { badge: 'Franchise MamaBoon', titre: 'MamaBoon Antibes cherche son futur franchisé !', accroche: 'Reprenez un restaurant déjà rentable depuis 3 ans et la première boutique MamaBoon, là où tout a commencé.', bouton: 'Découvrir la reprise',
  post: "## Devenez franchisé MamaBoon et reprenez notre première boutique à Antibes\n\n**C’est au cœur du Vieil Antibes que l’histoire de MamaBoon a commencé.** C’est ici, notre page blanche, que nous avons construit, rénové, installé notre équipement, décoré, accueilli nos premiers clients, fait évoluer notre carte et construit l’esprit de la maison. Après trois ans d’activité, d’erreurs et de leçons apprises, notre première boutique a fait ses preuves et garde une place particulière dans notre histoire.\n\nAujourd’hui, MamaBoon se développe. Nous cherchons **la personne ou l’équipe qui reprendra notre premier succès en franchise**, avec toute notre expérience et nos erreurs passées transformées en succès, pour continuer son histoire et le faire grandir en y apportant leurs talents, leur personnalité et leur passion. Nous souhaitons le confier à des gens qui aiment accueillir, qui ont envie de s’investir dans la vie du quartier et qui sauront faire grandir MamaBoon Antibes… à leur façon. Chaque MamaBoon aura la personnalité de son patron bienveillant.\n\n### Une réputation déjà établie\n\n- [google] **Une clientèle et des ventes déjà établies.** Vous reprenez une boutique qui génère du chiffre d’affaires, avec **trois ans d’historique de ventes** pour comprendre l’activité, sa saisonnalité et préparer votre prévisionnel. **La réputation de l’enseigne MamaBoon sur Google**, avec **plus de 1 000 avis et une note supérieure à 4,7 sur 5** pour le goût et la qualité de notre Menu.\n- [gaultmillau] **Une adresse référencée par Gault&Millau.** Le macaron affiché sur notre site met en valeur cette reconnaissance.\n- [appli] **Un site web et une App dédiés à votre MamaBoon.** Vos clients commandent depuis leur smartphone pour multiplier vos commandes, et vous disposez d’un espace de gestion dédié à votre boutique dans notre site web : menu, prix, stock, commandes, équipe et ventes.\n- [menus] **Un menu pour chaque type de clients :** Gourmet, Entreprise, Plage et Port de plaisance, et vos menus personnalisés.\n- [instagram] **Une communauté Instagram développée depuis quatre ans.** Vous bénéficiez de la visibilité de l’enseigne et d’un canal déjà établi pour présenter vos nouveautés, vos offres et vos événements.\n- [croisiere] **Le Menu Croisière,** Pensée pour les plaisanciers, les équipages et les groupes en escale à Antibes, cette offre de **planches apéritives vietnamiennes et de box à partager sur précommande** ouvre la possibilité de capter des commandes de groupe pour les apéritifs et les repas à bord. [Découvrir le Menu Croisière](croisiere.html)\n\n[bandeau-croisiere]\n\n- [engrenages] **Vous allez démarrer tout de suite** en gagnant 3 ans de recherche, de développement et de marketing, avec **une organisation déjà en place.** Vous bénéficiez de l’enseigne et du savoir-faire de MamaBoon, de menus éprouvés, d’une logistique déjà en place, de l’approvisionnement de vos plats depuis notre cuisine centrale et d’un accompagnement à la reprise et durant toute la franchise, pour faire grandir les revenus de votre MamaBoon, car !!votre succès, c’est notre succès ! 🤝🚀!!\n\n### Les chiffres à regarder avant de vous lancer\n\nLors d’un échange confidentiel, nous vous présenterons **le chiffre d’affaires mensuel et annuel, le nombre de commandes, le panier moyen, le coût des produits et les principales charges**, dont le loyer et le personnel. Vous pourrez ainsi évaluer l’activité actuelle et chiffrer le potentiel du Menu Croisière dans votre prévisionnel.\n\n> **En résumé, vous reprenez un commerce qui a fait ses preuves**, avec une clientèle, trois ans de chiffre d’affaires, une reconnaissance par Gault&Millau et une présence en ligne déjà établie. Le **Menu Croisière** vous donne une piste concrète pour développer les ventes auprès des yachts et de la clientèle du port d’Antibes.\n\n**Envie de reprendre l’adresse où tout a commencé ?** Envoyez-nous un message privé avec quelques mots sur votre parcours et votre projet. Nous vous présenterons la boutique et les conditions de reprise." };

const BOUTIQUES = {
  antibes: {
    nom: 'Antibes', adresse: '35 rue des Revennes, 06600 Antibes', tel: '04 93 00 13 56',
    horaires: 'Du mardi au samedi, 11h30 à 15h30 et 17h30 à 21h',
    zelty: 'https://mamaboon.zelty-order.fr/restaurants/5700',
    uber: 'https://www.ubereats.com/fr/store/mamaboon/Xz9kUMhHSAKJ65nlbGmpzw',
    deliveroo: 'https://deliveroo.fr/fr/menu/nice/antibes-centre-ville/mamaboon-35-rue-des-revennes' /* owner, 14 Dec 2026 */
  },
  sophia: {
    nom: 'Sophia Antipolis', adresse: '1 place Bermond, 06560 Valbonne', tel: '04 93 61 45 92',
    horaires: 'Du lundi au vendredi, 9h à 17h',
    zelty: 'https://mamaboonsophia.zelty-order.fr/',
    uber: '' /* no Uber Eats shop known for Sophia */
  }
};

/* aisles hidden from visitors (owner's request, 2 Dec 2026); their products stay in the catalogue */
const RAYONS_CACHES = ['coffrets'];
const RAYONS = [
  { id: 'salee', nom: 'Épicerie salée', sous: { sauces: 'Sauces', condiments: 'Condiments', aides: 'Aides à la cuisine', epices: 'Épices et aromates' }, art: ['bouteille', '#8a3b12', 'Nước mắm'] },
  { id: 'riz', nom: 'Riz et nouilles', sous: { ramen: 'Ramen', riz: 'Riz', nouilles: 'Nouilles et vermicelles', galettes: 'Galettes de riz' }, art: ['nouilles', '#f3e3b5', 'Phở'] },
  { id: 'primeur', nom: 'Fruits et légumes', sous: { legumes: 'Légumes', fruits: 'Fruits', herbes: 'Herbes fraîches' }, art: ['dragon', '#e0407f'] },
  { id: 'frais', nom: 'Frais et surgelés', sous: { tofu: 'Tofu et soja', surgele: 'Surgelés' }, art: ['bao', '#fffaf0'] },
  { id: 'boissons', nom: 'Cafés et thés', sous: { cafe: 'Café', the: 'Thé', fraiches: 'Boissons fraîches' }, art: ['phin', '#b9c0b4'] },
  { id: 'sucree', nom: 'Épicerie sucrée', sous: { confiserie: 'Confiseries', chocolat: 'Chocolat et pâtisserie', snacks: 'À grignoter' }, art: ['sachet', '#f7c934', 'Kẹo dừa'] },
  { id: 'bio', nom: 'Produits bio', sous: { placard: 'Placard bio', frais: 'Frais bio', boissons: 'Cafés et thés bio' }, art: ['feuilles', '#4d8f22'] },
  { id: 'coffrets', nom: 'Coffrets', sous: { cuisine: 'À cuisiner', cadeaux: 'À offrir' }, art: ['coffret', '#f04a0c', 'Quà'] }
];

/* Real photos: add  'product-id': 'assets/file.jpg'  here to replace a drawing. */
const PHOTOS = Object.fromEntries(['ramen-sari', 'ramen-bogojang', 'ramen-shin-bol', 'ramen-mama-tomyum', 'ramen-jin-tuong', 'ramen-mama-creme', 'ramen-koreno', 'ramen-mama-porc', 'ramen-lau-thai', 'ramen-chajang', 'ramen-jin-jjajang', 'ramen-fromage', 'ramen-carbo', 'ramen-bac-kinh', 'ramen-de-nhat', 'ramen-mama-noir', 'ramen-jin-cay', 'ramen-yeul', 'ramen-chapagetti'].map(id => [id, 'assets/ramen/' + id + '.webp']));
/* illustration photos from Wikimedia Commons and Flickr, free licences (authors and licences: credits-photos.html) */
'nuoc-mam tamari satay farine-riz farine-gluant lait-coco epices-pho badiane cannelle poivre cinq-epices curcuma vermicelles galettes-sesame riz-jasmin gingembre perles cacahuetes chips-banane cafe phin lait-concentre the-lotus the-jasmin coriandre citronnelle germes banh-bao huitre vinaigre huile-sesame oignons-frits ail-vinaigre sucre-palme cacahuetes-grillees shiitake farine-banh-bao cardamome curry riz-st25 riz-noir mi-goi liseron pak-choi chou-chinois daikon taro melon-amer aubergine patate-douce piment-frais mangue dragon litchi longane ramboutan mangoustan pomelo citron-vert passion papaye-verte coco-frais perilla rau-ram menthe ciboule dau-hu-chien lait-soja nems-surgeles ha-cao durian arabica cafe-instant artichaut oolong gingembre-the canne mangue-sechee galettes-soc-trang riz-gluant piment tamarin tapioca nouilles-pho vermicelles-soja galettes galettes-carrees riz-brise bonbon-coco chocolat eau-coco basilic tofu nuoc-cham soja-epaisse hoisin mam-tom do-chua muoi-tom champignons farine-banh-xeo riz-complet mi-trung hu-tieu banh-canh gingembre-frais echalote ngo-gai robusta fruits-seches bio-the gombo'.split(' ').forEach(id => { PHOTOS[id] = 'assets/produits/' + id + '.webp'; });
Object.entries({'bio-riz': 'riz-jasmin', 'bio-vermicelles': 'vermicelles', 'bio-coco': 'lait-coco', 'bio-tamari': 'tamari', 'bio-huile': 'huile-sesame', 'bio-curcuma': 'curcuma', 'bio-citronnelle': 'citronnelle', 'bio-cafe': 'cafe', 'bio-tofu': 'tofu', 'bio-gingembre': 'gingembre-frais', 'bio-chocolat': 'chocolat', 'citronnelle-seche': 'citronnelle'}).forEach(([id, x]) => { PHOTOS[id] = 'assets/produits/' + x + '.webp'; });
/* gift boxes: shown as the photos of what they contain */
const CONTENU_COFFRET = {'coffret-pho': ['nouilles-pho', 'epices-pho', 'hoisin', 'piment', 'nuoc-mam'], 'coffret-nems': ['galettes', 'vermicelles-soja', 'nuoc-mam', 'poivre'], 'coffret-cafe': ['cafe', 'phin', 'lait-concentre'], 'coffret-the': ['the-lotus', 'the-jasmin', 'gingembre', 'bonbon-coco']};

/* id, nom, nom vietnamien, rayon, sous-rayon, prix démo, format, dessin, couleur, description, végétal */
const PRODUITS = [
  ['nuoc-mam', 'Sauce de poisson', 'Nước mắm', 'salee', 'sauces', 5.9, '500 ml', 'bouteille', '#8a3b12', 'La base de la cuisine vietnamienne. À diluer avec citron vert, sucre, ail et piment pour les nems et le bo bún.', 0],
  ['tamari', 'Sauce soja', 'Nước tương', 'salee', 'sauces', 4.5, '250 ml', 'bouteille', '#3a2016', 'Pour les marinades, les sautés et les œufs au plat sur riz.', 1],
  ['hoisin', 'Sauce hoisin', 'Tương đen', 'salee', 'sauces', 3.9, '240 g', 'bocal', '#4a1d12', 'Épaisse et sucrée-salée. On la sert à côté du phở et des rouleaux de printemps.', 1],
  ['piment', 'Sauce piment et ail', 'Tương ớt', 'salee', 'sauces', 3.5, '250 ml', 'bouteille', '#d8321c', 'Relève un bánh mì, un bouillon ou un riz sauté. Dosez petit pour commencer.', 1],
  ['satay', 'Huile pimentée à la citronnelle', 'Sa tế', 'salee', 'sauces', 4.9, '100 g', 'bocal', '#c8471a', 'Piment et citronnelle confits dans l’huile. Une cuillère suffit pour un bol de bún.', 1],
  ['tamarin', 'Pâte de tamarin', 'Me chua', 'salee', 'sauces', 3.2, '200 g', 'bocal', '#6b3d1c', 'L’acidité des soupes aigres-douces du Sud.', 1],
  ['farine-riz', 'Farine de riz', 'Bột gạo', 'salee', 'aides', 2.4, '400 g', 'sachet', '#f4efe0', 'Pour les crêpes croustillantes bánh xèo et les raviolis vapeur.', 1],
  ['farine-gluant', 'Farine de riz gluant', 'Bột nếp', 'salee', 'aides', 2.6, '400 g', 'sachet', '#f1dfe4', 'Pour les perles de coco et les desserts moelleux.', 1],
  ['tapioca', 'Fécule de tapioca', 'Bột năng', 'salee', 'aides', 2.2, '400 g', 'sachet', '#e3ecf2', 'Épaissit les sauces et donne leur élasticité aux pâtes.', 1],
  ['lait-coco', 'Lait de coco', 'Nước cốt dừa', 'salee', 'aides', 2.3, '400 ml', 'conserve', '#f5f1e6', 'Pour les currys, le riz au lait et les desserts.', 1],
  ['epices-pho', 'Mélange d’épices à phở', 'Gia vị phở', 'salee', 'aides', 3.9, '50 g', 'sachet', '#b06a2c', 'Badiane, cannelle, cardamome, coriandre. À torréfier avant de parfumer le bouillon.', 1],
  ['badiane', 'Badiane entière', 'Hoa hồi', 'salee', 'epices', 4.2, '50 g', 'bocal', '#7a3f1a', 'L’étoile du phở. Une ou deux par litre de bouillon.', 1],
  ['cannelle', 'Cannelle en bâtons', 'Quế', 'salee', 'epices', 4.8, '60 g', 'bocal', '#a2592a', 'Chaude et sucrée, pour les bouillons et le bò kho.', 1],
  ['poivre', 'Poivre noir', 'Tiêu đen', 'salee', 'epices', 6.9, '70 g', 'bocal', '#2b2a26', 'À moudre au dernier moment sur un bò lúc lắc.', 1],
  ['cinq-epices', 'Cinq-épices', 'Ngũ vị hương', 'salee', 'epices', 3.4, '50 g', 'bocal', '#8f4b1f', 'Pour laquer le porc et le canard.', 1],
  ['curcuma', 'Curcuma moulu', 'Bột nghệ', 'salee', 'epices', 2.9, '60 g', 'bocal', '#f0a818', 'La couleur du bánh xèo et des marinades du Centre.', 1],
  ['nouilles-pho', 'Nouilles de riz plates', 'Bánh phở', 'riz', 'nouilles', 2.9, '400 g', 'nouilles', '#f3e3b5', 'Pour la soupe phở et les nouilles sautées. Trempage 20 minutes.', 1],
  ['vermicelles', 'Vermicelles de riz', 'Bún', 'riz', 'nouilles', 2.6, '400 g', 'nouilles', '#f7f1df', 'La base du bo bún, du bún chả et des rouleaux de printemps.', 1],
  ['vermicelles-soja', 'Vermicelles de soja', 'Miến', 'riz', 'nouilles', 2.4, '250 g', 'nouilles', '#e9ece4', 'Transparents et fermes, dans la farce des nems ou en soupe.', 1],
  ['galettes', 'Galettes de riz rondes', 'Bánh tráng', 'riz', 'galettes', 2.9, '400 g', 'galette', '#f6efdc', 'À passer sous l’eau pour les rouleaux, à frire pour les nems.', 1],
  ['galettes-sesame', 'Galettes de riz au sésame', 'Bánh tráng mè', 'riz', 'galettes', 3.4, '300 g', 'galette', '#ead9b4', 'À griller jusqu’à ce qu’elles gonflent, pour accompagner les salades.', 1],
  ['riz-jasmin', 'Riz jasmin', 'Gạo thơm', 'riz', 'riz', 4.9, '1 kg', 'sac', '#f4efe0', 'Long et parfumé, le riz de tous les jours.', 1],
  ['riz-gluant', 'Riz gluant', 'Gạo nếp', 'riz', 'riz', 5.4, '1 kg', 'sac', '#efe1c0', 'Cuit à la vapeur pour le xôi, salé ou sucré.', 1],
  ['riz-brise', 'Riz brisé', 'Gạo tấm', 'riz', 'riz', 4.6, '1 kg', 'sac', '#f0ead8', 'Le riz du cơm tấm de Saïgon, avec porc grillé et œuf.', 1],
  ['bonbon-coco', 'Caramels à la noix de coco', 'Kẹo dừa', 'sucree', 'confiserie', 4.2, '200 g', 'sachet', '#f7c934', 'La douceur du delta du Mékong, enveloppée de papier de riz.', 1],
  ['gingembre', 'Gingembre confit', 'Mứt gừng', 'sucree', 'confiserie', 3.9, '150 g', 'sachet', '#e6b455', 'Piquant puis sucré, avec un thé chaud.', 1],
  ['chocolat', 'Chocolat noir 70 %', 'Sô cô la', 'sucree', 'chocolat', 6.5, '80 g', 'tablette', '#4b2415', 'Cacao vietnamien, notes de fruits rouges et d’épices.', 1],
  ['perles', 'Perles de tapioca', 'Trân châu', 'sucree', 'chocolat', 3.6, '250 g', 'sachet', '#3d2b33', 'Pour préparer un bubble tea à la maison.', 1],
  ['cacahuetes', 'Nougatine cacahuète et sésame', 'Kẹo đậu phộng', 'sucree', 'snacks', 3.8, '180 g', 'sachet', '#c98a3a', 'Fine et croquante. Contient des arachides et du sésame.', 1],
  ['chips-banane', 'Chips de banane', 'Chuối sấy', 'sucree', 'snacks', 3.4, '150 g', 'sachet', '#f3d247', 'Séchées et croustillantes, pour l’apéritif ou le goûter.', 1],
  ['cafe', 'Café moulu', 'Cà phê', 'boissons', 'cafe', 8.9, '250 g', 'sac', '#4a2c19', 'Torréfaction foncée, à préparer au filtre phin avec du lait concentré.', 1],
  ['phin', 'Filtre à café individuel', 'Phin', 'boissons', 'cafe', 7.5, '1 pièce', 'phin', '#b9c0b4', 'Posez-le sur la tasse, versez l’eau, attendez que ça goutte.', 1],
  ['lait-concentre', 'Lait concentré sucré', 'Sữa đặc', 'boissons', 'cafe', 2.9, '397 g', 'conserve', '#ffffff', 'L’indispensable du cà phê sữa đá.', 0],
  ['the-lotus', 'Thé vert au lotus', 'Trà sen', 'boissons', 'the', 9.5, '100 g', 'boite', '#e59bb0', 'Un thé vert parfumé à la fleur de lotus, spécialité de Hanoï.', 1],
  ['the-jasmin', 'Thé vert au jasmin', 'Trà lài', 'boissons', 'the', 6.9, '100 g', 'boite', '#7fb23a', 'Léger et floral, chaud ou glacé.', 1],
  ['eau-coco', 'Eau de coco', 'Nước dừa', 'boissons', 'fraiches', 2.5, '330 ml', 'conserve', '#a9d8c8', 'À boire très fraîche.', 1],
  ['basilic', 'Basilic thaï', 'Húng quế', 'primeur', 'herbes', 2.2, '1 botte', 'herbe', '#4d8f22', 'Anisé, à effeuiller sur le phở au moment de servir.', 1],
  ['coriandre', 'Coriandre', 'Ngò', 'primeur', 'herbes', 1.8, '1 botte', 'herbe', '#6cae2a', 'Feuilles et tiges, pour le bánh mì et les soupes.', 1],
  ['citronnelle', 'Citronnelle fraîche', 'Sả', 'primeur', 'herbes', 2.4, '3 tiges', 'herbe', '#a9c94a', 'Écrasée dans un bouillon ou hachée dans une marinade.', 1],
  ['tofu', 'Tofu ferme', 'Đậu hũ', 'frais', 'tofu', 2.9, '300 g', 'tofu', '#fbf5e4', 'À dorer à la poêle, puis à laquer de sauce soja.', 1],
  ['germes', 'Germes de soja', 'Giá', 'primeur', 'legumes', 1.9, '250 g', 'sachet', '#eef0d8', 'Crus et croquants dans le bo bún, ou saisis au wok.', 1],
  ['banh-bao', 'Brioches vapeur', 'Bánh bao', 'frais', 'surgele', 5.9, '4 pièces', 'bao', '#fffaf0', 'Pâte moelleuse à réchauffer à la vapeur.', 0],
  ['coffret-pho', 'Coffret phở', 'Bộ nấu phở', 'coffrets', 'cuisine', 24, '4 personnes', 'coffret', '#7fb23a', 'Nouilles plates, épices à phở, sauce hoisin, sauce piment et sauce de poisson.', 0],
  ['coffret-nems', 'Coffret nems', 'Bộ làm chả giò', 'coffrets', 'cuisine', 19, '4 personnes', 'coffret', '#f7c934', 'Galettes de riz, vermicelles de soja, sauce de poisson et poivre noir.', 0],
  ['coffret-cafe', 'Coffret café de Saïgon', 'Bộ cà phê', 'coffrets', 'cadeaux', 22, '1 coffret', 'coffret', '#f04a0c', 'Café moulu, filtre phin et lait concentré sucré.', 0],
  ['coffret-the', 'Coffret thés et douceurs', 'Bộ trà bánh', 'coffrets', 'cadeaux', 26, '1 coffret', 'coffret', '#e59bb0', 'Thé au lotus, thé au jasmin, gingembre confit et caramels coco.', 1],
  ['nuoc-cham', 'Sauce pour nems prête à servir', 'Nước chấm', 'salee', 'sauces', 4.2, '250 ml', 'bouteille', '#d9822b', 'Sauce de poisson allongée, sucrée et citronnée, pour tremper les nems.', 0],
  ['huitre', 'Sauce d’huître', 'Dầu hào', 'salee', 'sauces', 4.4, '255 g', 'bouteille', '#2e1a12', 'Épaisse et salée, pour les légumes sautés au wok.', 0],
  ['soja-epaisse', 'Sauce soja épaisse', 'Hắc xì dầu', 'salee', 'sauces', 3.9, '250 ml', 'bouteille', '#1f130e', 'Donne sa couleur au porc caramélisé.', 1],
  ['mam-tom', 'Pâte de crevettes fermentées', 'Mắm tôm', 'salee', 'sauces', 4.6, '200 g', 'bocal', '#7d5a78', 'Très puissante, la sauce du bún đậu de Hanoï.', 0],
  ['vinaigre', 'Vinaigre de riz', 'Giấm gạo', 'salee', 'condiments', 2.9, '500 ml', 'bouteille', '#f0e6c4', 'Pour les pickles et les sauces froides.', 1],
  ['huile-sesame', 'Huile de sésame', 'Dầu mè', 'salee', 'condiments', 4.8, '150 ml', 'bouteille', '#b8731f', 'Quelques gouttes en fin de cuisson.', 1],
  ['oignons-frits', 'Oignons frits', 'Hành phi', 'salee', 'condiments', 3.6, '100 g', 'bocal', '#c98a3a', 'Le croquant sur le bo bún, le xôi et les soupes.', 1],
  ['do-chua', 'Pickles carotte et daikon', 'Đồ chua', 'salee', 'condiments', 4.5, '350 g', 'bocal', '#f39a2d', 'L’acidulé du bánh mì, prêt à l’emploi.', 1],
  ['ail-vinaigre', 'Ail et piment au vinaigre', 'Tỏi ớt ngâm', 'salee', 'condiments', 3.9, '200 g', 'bocal', '#eadfb6', 'À poser sur la table avec le phở.', 1],
  ['muoi-tom', 'Sel au piment et crevettes', 'Muối tôm', 'salee', 'condiments', 3.2, '100 g', 'bocal', '#e2622a', 'Pour les fruits verts, la mangue et l’ananas.', 0],
  ['sucre-palme', 'Sucre de palme', 'Đường thốt nốt', 'salee', 'condiments', 4.2, '250 g', 'sachet', '#c98f4a', 'Notes de caramel, pour les marinades et les desserts.', 1],
  ['cacahuetes-grillees', 'Cacahuètes grillées concassées', 'Đậu phộng rang', 'salee', 'condiments', 2.9, '150 g', 'sachet', '#d8a860', 'À parsemer sur les boons et les salades. Contient des arachides.', 1],
  ['champignons', 'Champignons noirs séchés', 'Nấm mèo', 'salee', 'aides', 3.4, '50 g', 'sachet', '#4a3a34', 'À réhydrater pour la farce des nems.', 1],
  ['shiitake', 'Champignons parfumés séchés', 'Nấm hương', 'salee', 'aides', 5.9, '70 g', 'sachet', '#8a6a4a', 'Pour les bouillons et les plats mijotés.', 1],
  ['farine-banh-xeo', 'Préparation pour crêpes croustillantes', 'Bột bánh xèo', 'salee', 'aides', 3.2, '400 g', 'sachet', '#f7cf3a', 'Farine de riz et curcuma. Ajoutez eau et lait de coco.', 1],
  ['farine-banh-bao', 'Préparation pour brioches vapeur', 'Bột bánh bao', 'salee', 'aides', 3.4, '400 g', 'sachet', '#f8f3e6', 'Pour réussir les bánh bao à la maison.', 1],
  ['cardamome', 'Cardamome noire', 'Thảo quả', 'salee', 'epices', 5.4, '50 g', 'bocal', '#3d2417', 'Fumée, elle signe le bouillon du phở du Nord.', 1],
  ['citronnelle-seche', 'Citronnelle séchée', 'Sả khô', 'salee', 'epices', 3.2, '40 g', 'bocal', '#c9c27a', 'Pour les marinades, quand la fraîche manque.', 1],
  ['curry', 'Poudre de curry', 'Bột cà ri', 'salee', 'epices', 3.3, '60 g', 'bocal', '#e0a21a', 'Pour le curry de poulet au lait de coco.', 1],
  ['riz-st25', 'Riz parfumé ST25', 'Gạo ST25', 'riz', 'riz', 7.9, '1 kg', 'sac', '#eef2dd', 'Variété vietnamienne à grain long et au parfum marqué.', 1],
  ['riz-complet', 'Riz rouge complet', 'Gạo lứt', 'riz', 'riz', 5.9, '1 kg', 'sac', '#b5583f', 'Goût de noisette, cuisson plus longue.', 1],
  ['riz-noir', 'Riz gluant noir', 'Nếp than', 'riz', 'riz', 6.4, '1 kg', 'sac', '#4b3550', 'Pour le riz au lait de coco et les desserts.', 1],
  ['mi-trung', 'Nouilles aux œufs', 'Mì trứng', 'riz', 'nouilles', 3.2, '400 g', 'nouilles', '#f2c14b', 'Pour les nouilles sautées et les soupes wonton.', 0],
  ['hu-tieu', 'Nouilles de riz fines', 'Hủ tiếu', 'riz', 'nouilles', 2.9, '400 g', 'nouilles', '#f4eddc', 'La soupe claire du Sud, avec porc et crevettes.', 1],
  ['banh-canh', 'Nouilles épaisses', 'Bánh canh', 'riz', 'nouilles', 3.4, '400 g', 'nouilles', '#fbf4e6', 'Rondes et élastiques, en soupe.', 1],
  ['mi-goi', 'Nouilles instantanées goût phở', 'Phở gói', 'riz', 'nouilles', 1.4, '65 g', 'sachet', '#88c013', 'Prêtes en trois minutes.', 0],
  ['galettes-carrees', 'Galettes de riz carrées', 'Bánh tráng vuông', 'riz', 'galettes', 3.1, '300 g', 'galette', '#f6efdc', 'Faciles à rouler, pour les petits nems.', 1],
  ['liseron', 'Liseron d’eau', 'Rau muống', 'primeur', 'legumes', 3.5, '1 botte', 'feuilles', '#5b9a1e', 'À sauter vite avec beaucoup d’ail.', 1],
  ['pak-choi', 'Pak choï', 'Cải thìa', 'primeur', 'legumes', 2.6, '500 g', 'feuilles', '#8cc63f', 'Vapeur ou sauté, avec un filet de sauce d’huître.', 1],
  ['chou-chinois', 'Chou chinois', 'Cải thảo', 'primeur', 'legumes', 2.9, '1 pièce', 'feuilles', '#c8dd7a', 'Doux en soupe, croquant en salade.', 1],
  ['daikon', 'Radis blanc', 'Củ cải trắng', 'primeur', 'legumes', 2.2, '1 pièce', 'racine', '#fbfaf2', 'Pour les pickles et les bouillons.', 1],
  ['taro', 'Taro', 'Khoai môn', 'primeur', 'legumes', 3.9, '500 g', 'racine', '#a58474', 'Fondant dans les nems, les soupes et les desserts.', 1],
  ['melon-amer', 'Melon amer', 'Khổ qua', 'primeur', 'legumes', 3.2, '1 pièce', 'longue', '#7fb83a', 'Farci et mijoté en soupe. Amer, comme son nom.', 1],
  ['gombo', 'Gombo', 'Đậu bắp', 'primeur', 'legumes', 3.4, '250 g', 'longue', '#5f9a30', 'Dans la soupe aigre-douce canh chua.', 1],
  ['aubergine', 'Aubergine longue', 'Cà tím', 'primeur', 'legumes', 2.8, '500 g', 'longue', '#6b3f86', 'Grillée, nappée d’huile à la ciboule.', 1],
  ['patate-douce', 'Patate douce', 'Khoai lang', 'primeur', 'legumes', 2.6, '1 kg', 'racine', '#c0573d', 'Rôtie, vapeur ou en beignets.', 1],
  ['gingembre-frais', 'Gingembre frais', 'Gừng', 'primeur', 'legumes', 1.9, '200 g', 'racine', '#dfb676', 'À griller avant de le plonger dans le phở.', 1],
  ['echalote', 'Échalotes', 'Hành tím', 'primeur', 'legumes', 2.2, '250 g', 'grappe', '#a3456f', 'La base des fritures et des marinades.', 1],
  ['piment-frais', 'Piments frais', 'Ớt', 'primeur', 'legumes', 1.6, '50 g', 'piment', '#d8321c', 'Petits et forts. À servir à part.', 1],
  ['mangue', 'Mangue', 'Xoài', 'primeur', 'fruits', 3.2, '1 pièce', 'mangue', '#f7b32b', 'Mûre en dessert, verte en salade.', 1],
  ['dragon', 'Fruit du dragon', 'Thanh long', 'primeur', 'fruits', 4.5, '1 pièce', 'dragon', '#e0407f', 'Frais et doux, à couper en cubes.', 1],
  ['litchi', 'Litchis', 'Vải', 'primeur', 'fruits', 5.9, '500 g', 'grappe', '#d0405a', 'De saison, à manger bien frais.', 1],
  ['longane', 'Longanes', 'Nhãn', 'primeur', 'fruits', 5.9, '500 g', 'grappe', '#c99a5b', 'Cousin du litchi, plus musqué.', 1],
  ['ramboutan', 'Ramboutans', 'Chôm chôm', 'primeur', 'fruits', 6.5, '500 g', 'grappe', '#e2472f', 'Une coque chevelue, une chair juteuse.', 1],
  ['mangoustan', 'Mangoustans', 'Măng cụt', 'primeur', 'fruits', 7.9, '500 g', 'grappe', '#5e2a52', 'Chair blanche, sucrée et acidulée.', 1],
  ['pomelo', 'Pomelo', 'Bưởi', 'primeur', 'fruits', 4.9, '1 pièce', 'agrume', '#d8e07a', 'En salade avec crevettes et herbes.', 1],
  ['citron-vert', 'Citrons verts', 'Chanh', 'primeur', 'fruits', 1.9, '4 pièces', 'agrume', '#7fb92c', 'Pour chaque sauce, chaque bol, chaque thé glacé.', 1],
  ['passion', 'Fruits de la passion', 'Chanh dây', 'primeur', 'fruits', 3.9, '4 pièces', 'agrume', '#7a3f78', 'Très parfumés, en jus ou sur un yaourt.', 1],
  ['papaye-verte', 'Papaye verte', 'Đu đủ xanh', 'primeur', 'fruits', 3.9, '1 pièce', 'mangue', '#7fb23a', 'Râpée en salade avec cacahuètes et bœuf séché.', 1],
  ['coco-frais', 'Noix de coco à boire', 'Dừa tươi', 'primeur', 'fruits', 4.5, '1 pièce', 'coco', '#a9cf5a', 'Percez, buvez, puis mangez la chair.', 1],
  ['perilla', 'Pérille', 'Tía tô', 'primeur', 'herbes', 2.4, '1 botte', 'herbe', '#7a4a78', 'Feuilles vertes et pourpres, avec le bún chả.', 1],
  ['rau-ram', 'Coriandre vietnamienne', 'Rau răm', 'primeur', 'herbes', 2.4, '1 botte', 'herbe', '#3f7f2c', 'Poivrée, avec la salade de poulet.', 1],
  ['ngo-gai', 'Coriandre longue', 'Ngò gai', 'primeur', 'herbes', 2.4, '1 botte', 'herbe', '#5f9f2f', 'Le parfum du phở du Sud.', 1],
  ['menthe', 'Menthe', 'Húng lủi', 'primeur', 'herbes', 1.9, '1 botte', 'herbe', '#4fa04a', 'Dans les rouleaux et les boons.', 1],
  ['ciboule', 'Ciboule', 'Hành lá', 'primeur', 'herbes', 1.6, '1 botte', 'herbe', '#4f9a2a', 'Ciselée sur tout, ou fondue dans l’huile chaude.', 1],
  ['dau-hu-chien', 'Tofu frit', 'Đậu hũ chiên', 'frais', 'tofu', 3.4, '250 g', 'tofu', '#e0a94a', 'Prêt à mijoter avec tomates et ciboule.', 1],
  ['lait-soja', 'Lait de soja', 'Sữa đậu nành', 'frais', 'tofu', 2.6, '1 l', 'bouteille', '#f6eedb', 'Nature, à boire froid ou tiède.', 1],
  ['nems-surgeles', 'Nems à frire', 'Chả giò', 'frais', 'surgele', 7.9, '10 pièces', 'nems', '#d79a3a', 'Surgelés, à frire sans décongeler.', 0],
  ['ha-cao', 'Raviolis vapeur aux crevettes', 'Há cảo', 'frais', 'surgele', 6.9, '12 pièces', 'bao', '#fdf3ea', 'Dix minutes au panier vapeur.', 0],
  ['durian', 'Durian', 'Sầu riêng', 'frais', 'surgele', 9.9, '300 g', 'sachet', '#b7c24a', 'Chair surgelée, au parfum très puissant.', 1],
  ['robusta', 'Café robusta en grains', 'Cà phê Robusta', 'boissons', 'cafe', 9.5, '250 g', 'sac', '#2f1a10', 'Corsé et peu acide, le goût du café vietnamien.', 1],
  ['arabica', 'Café arabica de Đà Lạt', 'Cà phê Arabica', 'boissons', 'cafe', 11.5, '250 g', 'sac', '#8a5a34', 'Plus doux et plus floral, pour l’espresso ou le filtre.', 1],
  ['cafe-instant', 'Café au lait instantané', 'Cà phê sữa', 'boissons', 'cafe', 5.9, '10 sachets', 'boite', '#b5803f', 'Café, lait et sucre. Versez l’eau chaude.', 0],
  ['artichaut', 'Infusion d’artichaut', 'Trà atisô', 'boissons', 'the', 5.9, '20 sachets', 'boite', '#9db36a', 'Spécialité de Đà Lạt, légèrement sucrée.', 1],
  ['oolong', 'Thé oolong', 'Trà ô long', 'boissons', 'the', 8.9, '100 g', 'boite', '#c9a24a', 'Entre vert et noir, rond en bouche.', 1],
  ['gingembre-the', 'Infusion au gingembre', 'Trà gừng', 'boissons', 'the', 4.9, '20 sachets', 'boite', '#e0a63a', 'Piquante, à boire bien chaude.', 1],
  ['canne', 'Jus de canne à sucre', 'Nước mía', 'boissons', 'fraiches', 2.5, '330 ml', 'conserve', '#cfe07a', 'Servi glacé, avec un trait de citron vert.', 1],
  ['fruits-seches', 'Fruits séchés assortis', 'Trái cây sấy', 'sucree', 'snacks', 4.6, '200 g', 'sachet', '#e58a3a', 'Jacquier, banane, taro et patate douce.', 1],
  ['mangue-sechee', 'Mangue séchée', 'Xoài sấy', 'sucree', 'snacks', 4.4, '150 g', 'sachet', '#f5a623', 'Moelleuse, sans rien à préparer.', 1],
  ['galettes-soc-trang', 'Gâteau feuilleté au haricot mungo', 'Bánh pía', 'sucree', 'chocolat', 6.9, '4 pièces', 'boite', '#f2d27a', 'Spécialité de Sóc Trăng.', 0],
  ['ramen-sari', 'Ramen Sari, Ottogi', '라면사리', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles nature, sans sachet d’épices, pour fondues et bouillons.', 0],
  ['ramen-bogojang', 'Bogojang', '본고장면', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles épaisses à la coréenne.', 0],
  ['ramen-shin-bol', 'Shin Big Bowl, Nongshim', '辛라면', 'riz', 'ramen', 2.5, '1 bol', 'sachet', '#d8321c', 'Le grand bol coréen épicé, prêt avec de l’eau bouillante.', 0],
  ['ramen-mama-tomyum', 'Mama Tom Yum', 'มาม่า', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles thaïes acidulées et relevées.', 0],
  ['ramen-jin-tuong', 'Jin sauce soja noire, Ottogi', 'Xốt tương', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles à mélanger avec une sauce soja noire.', 0],
  ['ramen-mama-creme', 'Mama Tom Yum crémeux', 'มาม่า', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'La version crémeuse du tom yum.', 0],
  ['ramen-koreno', 'Koreno Jumbo, soupe thaïe', 'Koreno', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Grand format, bouillon aigre-piquant.', 0],
  ['ramen-mama-porc', 'Mama porc', 'มาม่า', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Bouillon doux au goût de porc.', 0],
  ['ramen-lau-thai', 'Lẩu Thái crevette', 'Mì Lẩu Thái', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Inspiré de la fondue thaïe, goût crevette.', 0],
  ['ramen-chajang', 'Koreno Chajang', 'Chajang', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles coréennes à la sauce noire.', 0],
  ['ramen-jin-jjajang', 'Jin Jjajang, Ottogi', '진짜장', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Sauce noire onctueuse, à mélanger.', 0],
  ['ramen-fromage', 'Ramen au fromage, Ottogi', 'Mì phô mai', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles fondantes goût fromage.', 0],
  ['ramen-carbo', 'Buldak Carbo, Samyang', '불닭볶음면', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Poulet très épicé, adouci d’une sauce crémeuse.', 0],
  ['ramen-bac-kinh', 'Sauce noire de Pékin, Ottogi', 'Mì tương đen Bắc Kinh', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles sautées à la sauce noire.', 0],
  ['ramen-de-nhat', 'Đệ Nhất', 'Đệ Nhất mì gia', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles vietnamiennes en bouillon.', 0],
  ['ramen-mama-noir', 'Mama bouillon corsé', 'มาม่า', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Nouilles thaïes au bouillon corsé.', 0],
  ['ramen-jin-cay', 'Jin épicé, Ottogi', 'Mì Jin cay', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Le ramen coréen relevé.', 0],
  ['ramen-yeul', 'Yeul épicé en bol, Ottogi', 'Mì Yeul cay', 'riz', 'ramen', 2.5, '1 bol', 'sachet', '#d8321c', 'Bol prêt à verser, bien piquant.', 0],
  ['ramen-chapagetti', 'Chapagetti à l’huile d’olive, Nongshim', '짜파게티', 'riz', 'ramen', 2.5, '1 paquet', 'sachet', '#d8321c', 'Sauce noire et huile d’olive, à mélanger.', 0],
  ['bio-riz', 'Riz jasmin bio', 'Gạo thơm hữu cơ', 'bio', 'placard', 5.9, '1 kg', 'sac', '#dfe9c0', 'Long et parfumé, pour tous les jours.', 1],
  ['bio-vermicelles', 'Vermicelles de riz bio', 'Bún hữu cơ', 'bio', 'placard', 3.6, '400 g', 'nouilles', '#eef3dc', 'Pour les boons et les rouleaux de printemps.', 1],
  ['bio-coco', 'Lait de coco bio', 'Nước cốt dừa hữu cơ', 'bio', 'placard', 3.2, '400 ml', 'conserve', '#dff0d0', 'Pour les currys et les desserts.', 1],
  ['bio-tamari', 'Tamari bio sans gluten', 'Tương tamari', 'bio', 'placard', 6.5, '250 ml', 'bouteille', '#2f1d14', 'Sauce soja sans blé.', 1],
  ['bio-huile', 'Huile de sésame bio', 'Dầu mè hữu cơ', 'bio', 'placard', 7.2, '250 ml', 'bouteille', '#b8731f', 'Quelques gouttes en fin de cuisson.', 1],
  ['bio-curcuma', 'Curcuma bio moulu', 'Bột nghệ hữu cơ', 'bio', 'placard', 3.9, '60 g', 'bocal', '#f0a818', 'Pour les marinades et le bánh xèo.', 1],
  ['bio-tofu', 'Tofu ferme bio', 'Đậu hũ hữu cơ', 'bio', 'frais', 3.6, '250 g', 'tofu', '#fbf5e4', 'À dorer à la poêle.', 1],
  ['bio-gingembre', 'Gingembre bio', 'Gừng hữu cơ', 'bio', 'frais', 2.6, '200 g', 'racine', '#dfb676', 'Pour les bouillons et les infusions.', 1],
  ['bio-citronnelle', 'Citronnelle bio', 'Sả hữu cơ', 'bio', 'frais', 2.9, '3 tiges', 'herbe', '#a9c94a', 'Pour les marinades de poulet.', 1],
  ['bio-cafe', 'Café bio moulu', 'Cà phê hữu cơ', 'bio', 'boissons', 10.9, '250 g', 'sac', '#4a2c19', 'Pour le filtre phin.', 1],
  ['bio-the', 'Thé vert bio', 'Trà xanh hữu cơ', 'bio', 'boissons', 7.9, '100 g', 'boite', '#7fb23a', 'Léger, à boire chaud ou glacé.', 1],
  ['bio-chocolat', 'Chocolat noir bio 70 %', 'Sô cô la hữu cơ', 'bio', 'placard', 7.2, '80 g', 'tablette', '#4b2415', 'Cacao intense.', 1]
].map(([id, nom, vn, rayon, sous, prix, format, dessin, couleur, desc, vegetal]) =>
  ({ id, nom, vn, rayon, sous, prix, format, dessin, couleur, desc, vegetal: !!vegetal, photo: PHOTOS[id] }));

/* [nom, prix, description, allergènes, végétal, 1 = indisponible en ligne, 2 = proposé ici mais pas sur Zelty] */
const CARTE = [
 {
  "id": "jour",
  "nom": "Plat du jour",
  "vn": "",
  "dessin": [
   "bol",
   "#88c013"
 ],
  "note": "",
  "plats": [
   [ "Plat du jour", 14.5, "Il change tous les jours, selon l’inspiration de la Mama.", "", 0, 1
  ]
 ]
 },
 {
  "id": "entrees",
  "nom": "Entrées",
  "vn": "Khai vị",
  "dessin": [
   "nems",
   "#d79a3a"
 ],
  "note": "",
  "plats": [
   [ "3 nems végétaliens", 9.9, "Tofu bio, légumes bio, vermicelles de riz, champignons, roulés à la main et frits.", "poisson", 0
  ],
   [ "3 nems de porc", 10.9, "Porc bio haché, carottes bio, vermicelles, champignons noirs, sauce nuoc mam. Piment frais sur demande.", "poisson", 0
  ]
 ]
 },
 {
  "id": "boons",
  "nom": "Boons",
  "vn": "Bún",
  "image": "assets/boon-saigon.jpg",
  "note": "",
  "plats": [
   [ "Boon Dalat, tofu blanc et fumé bio", 15.99, "Vermicelles, 2 nems végétaliens au tofu bio sans œuf, légumes, tofu fumé bio, herbes, cacahuètes.", "arachide", 0
  ],
   [ "Boon Saïgon, porc bio croustillant", 17.99, "Vermicelles, porc rôti croustillant bio ou fermier, 2 nems maison au porc bio, légumes, herbes, cacahuètes, nuoc mam.", "poisson, arachide", 0
  ],
   [ "Boon Hoï An, poulet à la citronnelle", 16.99, "Vermicelles, poulet mariné bio ou fermier, 2 nems maison au porc bio, légumes, herbes, cacahuètes, nuoc mam.", "poisson, arachide", 0
  ],
   [ "Boon Hanoï, bœuf fermier de Galice", 17.99, "Vermicelles, bœuf de Galice mariné, 2 nems maison au porc bio, légumes, herbes, cacahuètes, nuoc mam.", "poisson, arachide", 0
  ]
 ]
 },
 {
  "id": "banhmi",
  "nom": "Bánh mì",
  "vn": "Bánh mì",
  "image": "assets/banh-mi.png",
  "note": "",
  "plats": [
   [ "Bánh mì Dalat, végétarien", 9.9, "Demi-baguette label rouge, tofu fumé bio, légumes frais, sauce maison.", "gluten, œuf, soja, arachide", 1
  ],
   [ "Bánh mì Hoï An, poulet", 10.9, "Baguette label rouge, poulet bio mariné, légumes frais, sauce maison.", "gluten, œuf, soja", 0
  ],
   [ "Bánh mì Saïgon, porc", 11.9, "Sandwich chaud, porc rôti à la peau croustillante, légumes frais, sauce traditionnelle.", "gluten, œuf, soja", 0
  ],
   [ "Bánh mì Hanoï, bœuf", 12.9, "Sandwich chaud, bœuf de Galice fermier mariné, légumes frais, sauce maison.", "gluten, œuf, soja, arachide", 0
  ]
 ]
 },
 {
  "id": "coms",
  "nom": "Cơm",
  "vn": "Cơm",
  "dessin": [
   "bol",
   "#b5632e"
 ],
  "note": "",
  "plats": [
   [ "Cơm Saïgon, porc bio", 15.5, "Porc laqué bio, riz blanc bio, sauce soja.", "gluten, œuf, soja", 0
  ],
   [ "Cơm Hoï An, poulet bio", 15.5, "Poulet mariné bio ou fermier, riz blanc bio, sauce soja bio.", "œuf, soja", 0
  ],
   [ "Cơm Dalat, tofu fumé bio", 15.5, "Tofu bio, riz blanc bio, sauce maison.", "œuf, soja", 1
  ],
   [ "Cơm Hanoï, bœuf fermier de Galice", 15.5, "Bœuf de Galice mariné, riz blanc bio.", "œuf, soja, sésame", 0
  ]
 ]
 },
 {
  "id": "desserts",
  "nom": "Desserts",
  "vn": "Tráng miệng",
  "dessin": [
   "coupe",
   "#f7b32b"
 ],
  "note": "",
  "plats": [
   [ "Mama Yuzu", 7.5, "Cheesecake au yuzu et au litchi.", "lait, œuf, gluten", 0, 2
  ],
   [ "Mama Mango Coco", 4.5, "Perles de tapioca au lait de coco, coulis de mangue.", "", 0, 2
  ]
 ]
 },
 {
  "id": "boissons",
  "nom": "Boissons",
  "vn": "Đồ uống",
  "image": "assets/bubble-tea.png",
  "note": "L’abus d’alcool est dangereux pour la santé, à consommer avec modération.",
  "plats": [
   [ "Eau minérale Montcalm", 2.5, "50 cl.", "", 0
  ],
   [ "Eau gazeuse Vals", 2.9, "50 cl.", "", 0
  ],
   [ "Jus de pomme non filtré", 3.9, "Bio, 25 cl.", "", 0
  ],
   [ "Jus de raisin", 3.9, "Bio, 25 cl.", "", 0
  ],
   [ "Jus d’ananas", 3.9, "Bio, 25 cl.", "", 0
  ],
   [ "Smoothie mangue passion", 4.9, "Bio, 25 cl.", "", 0
  ],
   [ "Smoothie mangue coco", 4.9, "Bio, 25 cl.", "", 0
  ],
   [ "Smoothie ananas gingembre", 4.9, "Bio, 25 cl.", "", 0, 1
  ],
   [ "Kombucha super détox", 4.9, "Gingembre, citron et matcha. Bio, 33 cl.", "", 0
  ],
   [ "Kombucha citron", 4.9, "Bio, 33 cl.", "", 0
  ],
   [ "Kombucha menthe", 4.9, "Menthe de Grasse. Bio, 33 cl.", "", 0
  ],
   [ "Kombucha ginger beer", 4.9, "Bio, 33 cl.", "", 0
  ],
   [ "Fizz cola", 4.5, "Bio, 33 cl.", "", 0
  ],
   [ "Ginger ale", 4.5, "Bio, 33 cl.", "", 0, 1
  ],
   [ "Limonade d’antan", 4.5, "Bio, 33 cl.", "", 0
  ],
   [ "Nectar litchi framboise", 4.9, "33 cl.", "", 0, 1
  ],
   [ "Bière IPA Bacho", 6.5, "Artisanale, 33 cl.", "", 0
  ],
   [ "Bière ambrée Yuma Bacho", 6.5, "Artisanale, 33 cl.", "", 0
  ],
   [ "Bière blonde lager Bacho", 6.5, "Artisanale, 33 cl.", "", 0
  ]
 ]
 },
 {
  "id": "aussi",
  "nom": "Aussi chez MamaBoon",
  "vn": "",
  "image": "assets/pho-closeup.jpg",
  "note": "Ces plats ne figurent pas sur la carte en ligne d’Antibes. Appelez la boutique pour connaître leur disponibilité, leur prix et leurs allergènes.",
  "plats": [
   [ "Phở", null, "Bouillon confectionné sur place, mijoté plusieurs heures.", "", 0
  ],
   [ "Salade fraîcheur", 9.99, "À partir de ce prix. Légumes et herbes, huile d’olive bio, tamari sans gluten, citron. Avec tofu fumé, poulet, bœuf ou porc croustillant.", "", 0
  ],
   [ "Cơm Baie Halong", null, "Bœuf mijoté façon bò kho, carottes fondantes, riz parfumé.", "", 0
  ],
   [ "Mama Riz Coco", null, "Riz au lait de coco, caramel de mangue, amandes caramélisées.", "", 0
  ],
   [ "Bubble tea", null, "Thé noir, perles de tapioca, touche de lait.", "", 0
  ],
   [ "Virgin Mojito", 6.5, "Menthe fraîche, citron vert, pétillant.", "", 0
  ],
   [ "Virgin Sunrise", 5, "Orange pressée, grenadine, glace pilée.", "", 0
  ]
 ]
 }
].map(s => ({ ...s, plats: s.plats.map(([nom, prix, desc, allergenes, vegetal, indispo], i) =>
  ({ id: s.id + '-' + i, nom, prix, desc, allergenes, vegetal: !!vegetal, indispo: indispo === 1, horsZelty: !!indispo })) }));

/* ── Traiteur Gourmet (trattoria page) ──
   Set to false to hide it from visitors (private preview: index.html?apercu=traiteur). */
const TRAITEUR_ACTIF = true;

/* [photo, nom, description, prix ou null, commande en ligne sur Zelty] */
const TRAITEUR_PLAT = { 'boon-hanoi-photo': 'boons-3', 'com-saigon': 'coms-0', 'boon-saigon-photo': 'boons-1', 'mango-coco': 'desserts-1', nems: 'entrees-1', 'boon-dalat': 'boons-0', 'banhmi-dalat': 'banhmi-0', 'boon-hoian': 'boons-2', 'banhmi-hoian': 'banhmi-1', 'banhmi-saigon': 'banhmi-2', 'banhmi-hanoi': 'banhmi-3', 'boon-hanoi': 'boons-3', 'boon-saigon': 'boons-1', 'mama-yuzu': 'desserts-0' };
const TRAITEUR = [
  ['boon-hanoi-photo', 'Boon Hanoï', 'Bœuf mariné, nems, vermicelles, herbes', 17.99, 1],
  ['com-saigon', 'Cơm Saïgon', 'Porc laqué, riz blanc, crudités', 15.5, 1],
  ['boon-saigon-photo', 'Boon Saïgon', 'Porc croustillant, nems, vermicelles, herbes', 17.99, 1],
  ['pate-chaud', 'Pâté chaud', 'Feuilleté vietnamien', null, 0],
  ['mango-coco', 'Mama Mango Coco', 'Perles de tapioca, coco, mangue', 4.5, 0],
  ['pho-bo', 'Phở bò', 'Bouillon maison et bœuf', null, 0],
  ['com-sadec', 'Cơm Sadec', 'Riz et poulet', null, 0],
  ['baie-halong', 'Cơm Baie Halong', 'Bœuf mijoté, carottes, riz', null, 0],
  ['nems', 'Nems de porc', 'Trois nems roulés à la main', 10.9, 1],
  ['boon-dalat', 'Boon Dalat', 'Tofu blanc et fumé, vermicelles', 15.99, 1],
  ['banhmi-dalat', 'Bánh mì Dalat', 'Tofu fumé, légumes frais', 9.9, 1],
  ['boon-hoian', 'Boon Hoï An', 'Poulet à la citronnelle, nems, vermicelles', 16.99, 1],
  ['banhmi-hoian', 'Bánh mì Hoï An', 'Poulet mariné, légumes frais', 10.9, 1],
  ['banhmi-saigon', 'Bánh mì Saïgon', 'Porc rôti croustillant', 11.9, 1],
  ['banhmi-hanoi', 'Bánh mì Hanoï', 'Bœuf mariné, légumes frais', 12.9, 1],
  ['nems-cornet', 'Nems en cornet', 'À manger sur le pouce', null, 0],
  ['boon-hanoi', 'Boon Hanoï à emporter', 'Bœuf mariné, nems, cacahuètes', 17.99, 1],
  ['boon-saigon', 'Boon Saïgon à emporter', 'Porc croustillant, herbes, cacahuètes', 17.99, 1],
  ['nouilles-sautees', 'Nouilles sautées', 'Nouilles, cacahuètes, citron vert', null, 0],
  ['poulet-grille', 'Poulet mariné', 'Grillé et parfumé', null, 0],
  ['pho', 'Phở', 'Bouillon, bœuf et herbes fraîches', null, 0],
  ['pate-chaud-four', 'Pâtés chauds du four', 'La fournée', null, 0],
  ['mama-yuzu', 'Mama Yuzu', 'Cheesecake yuzu et litchi', 7.5, 0],
  ['good-morning', 'Good Morning Saigon', 'Pâté chaud et café glacé', 8.9, 0],
  ['hello-banhmi', 'Hello Bánh mì', 'Bánh mì, pâté chaud et boisson', null, 0],
  ['cafe-glace', 'Café viet glacé', 'Café vietnamien et glaçons', null, 0],
  ['boissons-glacees', 'Boissons glacées', 'Thé glacé kombucha 4,90 €, café latte 5,50 €, café 4,50 €', null, 0],
  ['mocktails', 'Mocktails', 'Virgin Mojito 6,50 €, Virgin Sunrise 5 €', null, 0],
  ['glaces', 'Glaces artisanales', 'Crèmes glacées et sorbets', 5.5, 0],
  ['givres', 'Glacés givrés', 'Orange, citron ou coco', 6, 0],
  ['cocktails', 'Cocktails', 'Spritz Aperol ou Sureau', 7.9, 0],
  ['bieres', 'Bières Bacho', 'Artisanales, 33 cl', 6.5, 1]
].map(([photo, nom, desc, prix, enLigne]) => ({ id: prix ? TRAITEUR_PLAT[photo] || 't-' + photo : null, photo: 'assets/traiteur/' + photo + '.webp', nom, desc, prix, enLigne }));


/* The four formulas (counter and online) and the ready-made ideas of "Composer mon repas".
   A choice is a list of dish ids from CARTE: its price is always the exact sum (Petit midi has its own price). */
/* dishes with a real MamaBoon photo (assets/carte-photo/<id>.webp), used when Admin > Menus > "Images des plats" is on Photos réelles (owner, 5 Dec 2026) */
const PHOTOS_REELLES = ["jour-0","entrees-0","entrees-1","boons-0","boons-1","boons-2","boons-3","banhmi-0","banhmi-1","banhmi-2","banhmi-3","coms-0","coms-1","coms-2","coms-3","desserts-0","desserts-1"];
const MENU_BANH_BAO = { id: 'menu-banhbao', nom: 'Petit midi', prix: 9, dessin: 'bao', couleur: '#fffaf0',
  /* photos instead of the drawing (owner, 5 Dec 2026): bánh bao (free licence, credits-photos.html) and the iced tea from the owner's drinks poster */
  photo: 'assets/produits/banh-bao.webp', boisson: 'assets/traiteur/the-glace.webp',
  lignes: ['Bánh bao porc, salade croquante', 'Thé glacé maison'] };
/* The only add-on: one per formula at most (checked by the server too). On sale when its base dessert is. */
const AJOUT = { id: 'menu-mango', base: 'desserts-1', nom: 'Mama Mango Coco avec une formule', desc: 'Perles de tapioca au lait de coco, coulis de mangue.', prix: 3.5 };
const FORMULES = [
  { cle: 'petit', id: MENU_BANH_BAO.id, nom: MENU_BANH_BAO.nom, desc: 'Bánh bao porc, salade croquante et thé glacé maison', choix: [['', [MENU_BANH_BAO.id]]] },
  /* every main dish is in a formula, so the team menus list them all (owner, 7 Dec 2026); new choices go LAST to keep the eq-<cle>-<i> ids */
  { cle: 'banhmi', nom: 'Midi Bánh mì', desc: 'Bánh mì et eau', choix: [['Dalat tofu', ['banhmi-0', 'boissons-0']], ['Hoï An poulet', ['banhmi-1', 'boissons-0']], ['Saïgon porc', ['banhmi-2', 'boissons-0']], ['Hanoï bœuf', ['banhmi-3', 'boissons-0']]] },
  { cle: 'com', nom: 'Midi Cơm', desc: 'Cơm au choix et eau', choix: [['Saïgon porc', ['coms-0', 'boissons-0']], ['Dalat tofu', ['coms-2', 'boissons-0']], ['Hanoï bœuf', ['coms-3', 'boissons-0']], ['Hoï An poulet', ['coms-1', 'boissons-0']]] },
  { cle: 'boon', nom: 'Midi Boon', desc: 'Boon au choix et eau', choix: [['Saïgon porc', ['boons-1', 'boissons-0']], ['Dalat tofu', ['boons-0', 'boissons-0']], ['Hoï An poulet', ['boons-2', 'boissons-0']], ['Hanoï bœuf', ['boons-3', 'boissons-0']]] }
];
const IDEES = [
  { nom: 'Bánh mì Hanoï et eau', choix: [['', ['banhmi-3', 'boissons-0']]] },
  { nom: 'Boon Dalat et eau', choix: [['', ['boons-0', 'boissons-0']]] },
  { nom: 'Cơm au choix et cola', choix: [['Saïgon porc', ['coms-0', 'boissons-12']], ['Hoï An poulet', ['coms-1', 'boissons-12']], ['Dalat tofu', ['coms-2', 'boissons-12']], ['Hanoï bœuf', ['coms-3', 'boissons-12']]] },
  { nom: 'Boon Hanoï fraîcheur', choix: [['', ['boons-3', 'boissons-4']]] },
  { nom: 'Boon Hoï An kombucha', choix: [['', ['boons-2', 'boissons-9']]] },
  { nom: 'Duo végétal', choix: [['', ['banhmi-0', 'entrees-0', 'boissons-1']]] },
  { nom: 'Duo Hoï An', choix: [['', ['banhmi-1', 'entrees-1', 'boissons-1']]] }
];
[...FORMULES, ...IDEES].forEach(m => { m.choix = m.choix.map(([court, ids]) => ({ court, ids })); });
/* Team menus: the formulas for 4, 6, 8 or 10 people. No discount by default (owner, 29 Dec 2026: "no team discount"); a percentage can still be set in the admin. */
let REMISE_EQUIPE = 0;
const TAILLES_EQUIPE = [4, 6, 8, 10];
const MENUS_EQUIPE = FORMULES.flatMap(m => m.choix.map((c, i) => ({ id: 'eq-' + m.cle + '-' + i, formule: m.nom, court: c.court, ids: c.ids, nom: m.nom + (c.court ? ' ' + c.court : '') + ', menu équipe' })));
/* extra drinks of a team, at the team discount: no alcohol, one per person at most (checked by the server too) */
[['b', 'boissons'], ['e', 'entrees'], ['d', 'desserts']].forEach(([cat, sec]) => CARTE.find(x => x.id === sec).plats.filter(p => p.prix && !/bacho/i.test(p.nom)).forEach(p => MENUS_EQUIPE.push({ id: 'e' + cat + '-' + p.id, cat, boisson: p.nom, ids: [p.id], nom: p.nom + ', menu équipe' })));
/* the dishes created in the back office (a shop's imported menu) are extras of a team too: called again when they change, on the site and on the server */
/* lunch formulas of a shop (Jeff, 25 Dec 2026), set in Admin › Catalogue par boutique: { cle, nom, prix (null = sum of the dishes), actif, parts: [{ nom, ids }] }.
   Every possible choice is a line of its own, like a team menu, so the basket, the kitchen, the stock and the VAT know its dishes. Never above 25 €. */
const PLAFOND_MIDI = 25;
const CHOIX_MIDI = (fs, b, nom) => (fs || []).filter(f => f.actif).flatMap(f => f.parts.reduce((t, p) => t.flatMap(x => p.ids.map(id => [...x, id])), [[]]).map(ids => ({ id: 'ef-' + b + '-' + f.cle + '-' + ids.join('-'), cat: 'f', midi: f.cle, b, fixe: f.prix, boisson: f.nom, ids, nom: f.nom + ' : ' + ids.map(nom).join(', '), neuf: true })));
const EXTRAS_NEUFS = (l, midi = []) => { for (let i = MENUS_EQUIPE.length - 1; i >= 0; i--) if (MENUS_EQUIPE[i].neuf) MENUS_EQUIPE.splice(i, 1);
  l.forEach(p => { const cat = { boissons: 'b', entrees: 'e', desserts: 'd' }[p.sous]; if (cat) MENUS_EQUIPE.push({ id: 'e' + cat + '-' + p.id, cat, boisson: p.nom, ids: [p.id], nom: p.nom + ', menu équipe', neuf: true }); }); MENUS_EQUIPE.push(...midi); };
/* dishes a shop sells only inside its menus (Ticket Restaurant, team), not à la carte: [{ id, nom, plats }], filled by the page */
const HORS_CARTE = [];
const BOISSONS_EQUIPE_OK = items => ['eb-', 'ee-', 'ed-'].every(px => Object.entries(items).reduce((t, [id, q]) => t + (id.startsWith(px) ? q : 0), 0) <= NB_EQUIPE(items));
const PRIX_EQUIPE = (plein, remise) => Math.round(Math.round(plein * 100) * (100 - remise) / 100) / 100;
/* Mama Mango Coco already has its price with a formula (AJOUT): a team never pays more */
const PRIX_EXTRA = (m, plein, remise, dessert = 0) => m.cat === 'f' ? m.fixe || Math.round((plein - (m.ids.includes(AJOUT.base) ? Math.max(0, dessert - AJOUT.prix) : 0)) * 100) / 100 : m.cat && m.ids[0] === AJOUT.base ? Math.min(AJOUT.prix, PRIX_EQUIPE(plein, remise)) : PRIX_EQUIPE(plein, remise);
const NB_EQUIPE = items => Object.entries(items).reduce((t, [id, q]) => t + (id.startsWith('eq-') ? q : 0), 0);
/* any basket made of teams of 4, 6, 8 or 10 */
const EQUIPE_OK = n => !n || (n >= 4 && n % 2 === 0);
/* prices and hidden dishes; called again once the admin's changes are known */
function calculerMenus() {
  const tous = CARTE.flatMap(x => x.plats), prix = id => id === MENU_BANH_BAO.id ? (MENU_BANH_BAO.masque ? undefined : MENU_BANH_BAO.prix) : (tous.find(p => p.id === id) || {}).prix;
  [...FORMULES, ...IDEES].forEach(m => {
    m.choix = m.choix.filter(c => c.ids.every(id => prix(id)));
    m.choix.forEach(c => { c.prix = Math.round(c.ids.reduce((t, id) => t + prix(id), 0) * 100) / 100; });
    m.prix = Math.min(...m.choix.map(c => c.prix));
  });
  MENUS_EQUIPE.forEach(m => { m.masque = !m.ids.every(id => prix(id)); m.plein = m.masque ? 0 : Math.round(m.ids.reduce((t, id) => t + prix(id), 0) * 100) / 100; m.prix = PRIX_EXTRA(m, m.plein, REMISE_EQUIPE, prix(AJOUT.base)); if (m.cat === 'f' && m.prix > PLAFOND_MIDI) m.masque = true; });
}
calculerMenus();
/* how many formulas a basket contains (= how many add-ons it may hold) */
const NB_FORMULES = items => { const q = id => items[id] || 0, par = {};
  FORMULES.filter(m => !m.id).forEach(m => m.choix.forEach(c => { par[c.ids[0]] = q(c.ids[0]); }));
  return q(MENU_BANH_BAO.id) + Math.min(q('boissons-0'), Object.values(par).reduce((a, b) => a + b, 0)); };

/* How the menu is shown: three families sharing three toppings, then the specialities. Every other dish keeps its section.
   hors: not shown in the menu, still available in "Composer mon repas". Second cơm: change it here after looking at sales and margin. */
const CARTE_VUE = { tete: [['banhmi', ['banhmi-0', 'banhmi-1', 'banhmi-2']], ['boons', ['boons-0', 'boons-2', 'boons-1']], ['coms', ['coms-0', 'coms-2']], ['specialites', ['boons-3', 'banhmi-3', 'coms-3', 'aussi-0', 'jour-0']]], hors: ['coms-1'],
  notes: { coms: 'Le Cơm Hoï An se choisit dans « Composer mon repas ».', specialites: 'Phở : appelez la boutique pour connaître sa disponibilité, son prix et ses allergènes.' } };
const sectionsCarte = () => {
  const tous = CARTE.flatMap(x => x.plats), pris = new Set([...CARTE_VUE.hors, ...CARTE_VUE.tete.flatMap(x => x[1])]);
  return [...CARTE_VUE.tete.map(([id, ids]) => ({ id, nom: id === 'specialites' ? 'Spécialités' : CARTE.find(x => x.id === id).nom, plats: ids.map(i => tous.find(p => p.id === i)).filter(Boolean), note: CARTE_VUE.notes[id] || '' })),
    ...CARTE.map(x => ({ ...x, plats: x.plats.filter(p => !pris.has(p.id)) }))].filter(x => x.plats.length);
};

/* Team lunch (Sophia Antipolis). prixHT, min and choix given by MamaBoon (2 Dec 2026).
   livraison: delivery price in € excl. VAT, null until MamaBoon gives it (then "confirmed by the shop"). */
/* Menu Croisière (owner's menu, 2 Dec 2026; prices "à tester"). [id, name, English name, description, price TTC]. The Apéro comes first. */
const CROISIERE = {
  accroche: 'Sophia prépare les bases MamaBoon. Antibes ajoute l’arrivage du jour au moment de servir.',
  /* Grand Apéro Croisière for 10, 249 € (owner, 2 Dec 2026) */
  grand: [['grand-apero', 'Grand Apéro Croisière pour 10', 'Grand Cruise Aperitif for 10', '35,00 € par personne, sur précommande : grande salade de papaye aux crevettes, langouste et crabe, herbes fraîches et vinaigrette citronnelle-citron vert · 20 nems assortis au porc et aux crevettes · 10 rouleaux frais crevettes-crabe, coupés en deux · 5 mini bánh mì au porc laqué, coupés en deux · 10 huîtres sur glace.', 350]],
  /* party for six with champagne and cocktails (owner, 3 Dec 2026); price to be set by the owner */
  fete: [['fete-six', 'Yacht Party pour six', 'Yacht Party for Six', 'Tout pour faire la fête à six : 1 bouteille de champagne, 6 cocktails Saïgon Mule ou Virgin, 2 Planches Croisière, Les 5 Rouleaux du Port, salade de papaye aux crevettes, nems maison et glaces artisanales.', null]],
  /* sets for four with champagne: prawn 80 €, spiny lobster 120 € (owner, 2 Dec 2026) */
  sets: [
    ['set-crevettes', 'Set Crevettes & Coriandre pour quatre', 'Prawn & Coriander Set for Four', 'Salade de crevettes à la coriandre et tapas MamaBoon à partager, avec une bouteille de champagne.', 80],
    ['set-langouste', 'Tapas de Langouste pour quatre', 'Spiny Lobster Tapas for Four', 'Tapas de langouste et Salade Fraîcheur à partager, avec une bouteille de champagne. Sur réservation.', 120]
  ],
  /* marine event menus, mockups for inspiration (owner, 2 Dec 2026): prices to set by the shop */
  evenements: [
    ['ev-bapteme', 'Baptême du Bateau', 'Boat Christening', 'Pour 10 à 20 invités : champagne pour le baptême, Tapas de Langouste, nems aux crevettes, rouleaux de printemps et Mousse Coco Mangue pour trinquer au nouveau nom.', null],
    ['ev-sunset', 'Brise du Couchant', 'Sunset Breezer', 'L’apéro du coucher de soleil : Saïgon Mules et Virgin Mules, Planche Croisière aux crevettes, chips de crevette et citron vert. Servi à l’heure dorée.', null],
    ['ev-back', 'Retour au Pont', 'Back to Deck', 'Le retour de navigation : Bò bún Croisière, bánh mì Saïgon, nems maison et bières artisanales bien fraîches pour l’équipage affamé.', null],
    ['ev-regate', 'Coffret Régate', 'Regatta Box', 'Une box étanche par équipier, prête avant le départ : bánh mì, rouleau de printemps, fruit frais et eau de coco. Se mange d’une main, barre dans l’autre.', null],
    ['ev-capitaine', 'Table du Capitaine', 'Captain’s Table', 'Le dîner au mouillage : Salade Fraîcheur aux crevettes, phở bò ou Cơm Saïgon, Mousse Coco Mangue et vin blanc de Provence.', null],
    ['ev-halong', 'Escale Baie d’Halong', 'Ha Long Bay Stopover', 'Le voyage au Vietnam sans quitter le port : nems, gỏi cuốn, Boon Hanoï, Cơm Baie d’Halong et café glacé vietnamien.', null]
  ],
  plats: [
    /* owner's "Planches et formules" table, 2 Dec 2026 */
    ['escale', 'Planche Escale pour deux', 'Port of Call Platter for Two', '4 nems au porc, 2 rouleaux frais au tofu et 1 mini bánh mì coupé en deux.', 26.9],
    ['saigon-antibes', 'Planche Saïgon–Antibes pour deux', 'Saigon–Antibes Platter for Two', '4 nems au porc, 2 rouleaux frais aux crevettes et 1 petite salade de crevettes.', 32.9],
    ['planche', 'Planche Croisière pour deux', 'Harbour Sharing Platter', '6 nems au porc et 2 mini-salades aux crevettes ou au poulpe.', 29],
    /* owner, 2 Dec 2026: launch price */
    ['rouleaux-port', 'Les 5 Rouleaux du Port + bière blonde 33 cl', 'Five Harbour Rolls + 33 cl lager', 'De gauche à droite, chaque rouleau de printemps est coupé en deux et servi avec sa sauce : crevettes, citronnelle et menthe (nuoc-mâm au citron vert) · crabe et mangue verte (sauce au tamarin) · langouste et avocat (aïoli au gingembre et au citron vert) · poulpe et concombre (sauce aux herbes et au citron vert) · saumon fumé et aneth (mayonnaise au piment). La planche est accompagnée d’une bière blonde bien fraîche, 33 cl.', 39.9],
    ['salade-papaye', 'Salade de papaye pour quatre', 'Papaya Salad for Four', 'Salade de papaye verte aux crevettes, à la langouste et au crabe, herbes fraîches, cacahuètes et échalotes frites.', 40],
    ['apero', 'Apéro Croisière pour deux', 'Aperitif for Two', 'La planche et 2 Saïgon Mules.', 49],
    ['apero-sa', 'Apéro Croisière pour deux, sans alcool', 'Alcohol-free Aperitif for Two', 'La planche et 2 Virgin Saïgon Mules.', 43],
    ['boon', 'Boon du Port', 'Harbour Noodle Bowl', 'Vermicelles, légumes, herbes, cacahuètes, 2 nems au porc et l’arrivage du jour.', 21],
    /* Bò bún Croisière: 16 € (owner, 2 Dec 2026) */
    ['bobun', 'Bò bún Croisière', 'Bo Bun Bowl', 'Vermicelles, bœuf mariné à la citronnelle, nems coupés, crudités, herbes fraîches, cacahuètes et échalotes frites.', 16],
    ['box', 'Coffret Yacht pour six', 'Takeaway Sharing Box', '3 Planches Croisière à emporter, sauces à part. Sur précommande.', 87]
  ],
  boissons: [['mule', 'Saïgon Mule', '', 'Vodka, ginger beer et citron vert.', 10], ['virgin', 'Virgin Saïgon Mule', '', 'Ginger beer sans alcool, citron vert et concombre.', 7]],
  /* illustration photos supplied by the owner (2 Dec 2026), cropped to one per dish */
  photos: { 'fete-six': 'assets/croisiere/photos/grand-apero.webp', 'rouleaux-port': 'assets/croisiere/photos/rouleaux-port.webp', escale: 'assets/croisiere/photos/ev-back.webp', 'saigon-antibes': 'assets/croisiere/photos/planche.webp', 'salade-papaye': 'assets/croisiere/photos/boon.webp', 'grand-apero': 'assets/croisiere/photos/grand-apero.webp', 'ev-bapteme': 'assets/croisiere/photos/ev-bapteme.webp', 'ev-sunset': 'assets/croisiere/photos/ev-sunset.webp', 'ev-back': 'assets/croisiere/photos/ev-back.webp', 'ev-regate': 'assets/croisiere/photos/ev-regate.webp', 'ev-capitaine': 'assets/croisiere/photos/ev-capitaine.webp', 'ev-halong': 'assets/croisiere/photos/ev-halong.webp', 'apero': 'assets/croisiere/photos/apero.webp', 'apero-sa': 'assets/croisiere/photos/apero-sa.webp', 'planche': 'assets/croisiere/photos/planche.webp', 'boon': 'assets/croisiere/photos/boon.webp', 'bobun': 'assets/croisiere/photos/bobun.webp', 'box': 'assets/croisiere/photos/box.webp', 'set-crevettes': 'assets/croisiere/photos/set-crevettes.webp', 'set-langouste': 'assets/croisiere/photos/set-langouste.webp', 'mule': 'assets/croisiere/photos/mule.webp', 'virgin': 'assets/croisiere/photos/virgin.webp' },
  supplements: [['huitres', '3 huîtres, selon l’arrivage'], ['langouste', 'Langouste, sur réservation']]
};
/* Menu Yacht announced as coming soon (2 Dec 2026): false = open, removes every "Bientôt" */
const YACHT_BIENTOT = true;
/* Removed by the owner on 2 Dec 2026 (duplicate of the team menus). true = show it again. */
const DEJEUNER_EQUIPE = false;
const EQUIPE = { boutique: 'sophia', prixHT: 12.5, min: 12, max: 200, livraison: null, choix: [['poulet', 'Poulet Hoï An', '#e8b04a'], ['porc', 'Porc Saïgon', '#b5632e'], ['tofu', 'Tofu Dalat', '#88c013']] };

/* Banner slides: photo, title, line, dish id for the price (null = link to the Ticket Resto Menu), colour */
const BANNIERE = [
  ['com-hanoi', 'Menu Ticket Restos', 'Des menus pour vos titres-restaurant, jusqu’à 25 €', null, 'vert'],
  ['boon-hanoi', 'Boon Hanoï', 'Bœuf fermier de Galice, nems, vermicelles et herbes', 'boons-3', 'mandarine'],
  ['com-saigon', 'Cơm Saïgon', 'Porc bio laqué sur riz blanc bio', 'coms-0', 'lime'],
  ['banhmi-saigon', 'Bánh mì Saïgon', 'Porc rôti croustillant, baguette label rouge', 'banhmi-2', 'soleil'],
  ['boon-hoian', 'Boon Hoï An', 'Poulet fermier à la citronnelle', 'boons-2', 'lime']
];
/* Salade fraîcheur and Mama Riz Coco: free-licence illustration photos (credits-photos.html) until the owner sends their own (14 Dec 2026) */
const PHOTOS_AUSSI = ['traiteur/pho', 'carte/aussi-1', 'traiteur/baie-halong', 'carte/aussi-3', 'bubble-tea.png', 'traiteur/mocktails', 'traiteur/mocktails'];

/* Everything from the trattoria that has a price and can go in the basket */
const PLATS_VENTE = () => [
  ...[...CARTE, ...HORS_CARTE].flatMap(s => s.plats.filter(p => p.prix).map(p => ({ id: p.id, nom: p.nom, vn: '', desc: p.desc, prix: p.prix, format: '1 part', rayon: 'trattoria', sous: s.id, plat: true, photo: p.nouveau ? p.photo : p.photo || (s.id === 'aussi' ? (PHOTOS_AUSSI[p.id.split('-')[1]] ? 'assets/' + PHOTOS_AUSSI[p.id.split('-')[1]] + (PHOTOS_AUSSI[p.id.split('-')[1]].includes('.') ? '' : '.webp') : '') : 'assets/carte/' + p.id + '.webp'), dessin: 'bol', couleur: '#88c013' }))),
  ...TRAITEUR.filter(t => t.id && t.id.startsWith('t-')).map(t => ({ id: t.id, nom: t.nom, vn: '', desc: t.desc, prix: t.prix, format: '1 part', rayon: 'trattoria', sous: 'traiteur', plat: true, photo: t.photo })),
  { id: MENU_BANH_BAO.id, nom: MENU_BANH_BAO.nom, vn: '', desc: MENU_BANH_BAO.lignes.join(', '), prix: MENU_BANH_BAO.prix, format: '1 menu', rayon: 'trattoria', sous: 'menus', plat: true, photo: MENU_BANH_BAO.photo || '', dessin: 'bao', couleur: '#fffaf0' },
  { id: AJOUT.id, nom: AJOUT.nom, vn: '', desc: AJOUT.desc, prix: AJOUT.prix, format: '1 part', rayon: 'trattoria', sous: 'menus', plat: true, photo: AJOUT.photo || 'assets/carte/desserts-1.webp', dessin: 'bol', couleur: '#88c013' },
  ...MENUS_EQUIPE.filter(m => !m.masque).map(m => ({ id: m.id, nom: m.nom, vn: '', desc: '', prix: m.prix, format: m.cat === 'b' ? '1 boisson' : m.cat === 'f' ? '1 repas' : m.cat ? '1 part' : '1 repas', rayon: 'trattoria', sous: 'menus', plat: true, photo: (m.neuf && m.cat !== 'f') || m.ids[0] === MENU_BANH_BAO.id ? '' : 'assets/carte/' + m.ids[0] + '.webp', dessin: 'bao', couleur: '#fffaf0' }))
];
/* Rejoindre MamaBoon (owner, 2 Dec 2026). Example posts: titles, contracts and dates to confirm by MamaBoon. */
const RECRUTEMENT = [
  ['cuisine', 'Cuisinier ou cuisinière', 'Sophia Antipolis', 'Bases MamaBoon, nems, bouillons et sauces maison, en cuisine centrale.'],
  ['equipier', 'Équipier ou équipière de restauration', 'Antibes', 'Accueil, service, préparation des Boons et bánh mì, encaissement.'],
  ['croisiere', 'Livreur ou livreuse Menu Croisière', 'Antibes, poste saisonnier', 'Livraison des Menus Croisière à bord, aux ports d’Antibes et de Juan-les-Pins.']
];
/* shops added, and addresses changed, in Admin › Points de vente (25 Dec 2026). The server runs this file without a page: nothing to add there. */
if (typeof window !== 'undefined') for (const [k, p] of Object.entries(window.MB_ENSEIGNE?.points || {})) if (p.adresse) BOUTIQUES[k] = { horaires: p.horaires, zelty: 'index.html?boutique=' + k + '#la-carte', ...(BOUTIQUES[k] || {}), ...(p.nom ? { nom: p.nom } : {}), adresse: p.adresse, tel: p.tel };
