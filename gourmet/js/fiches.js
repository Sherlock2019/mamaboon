/* MamaBoon Gourmet: baseline dish sheets (owner, 3 Dec 2026).
   Quantities = the owner's "Menu Gourmet" starting points (per portion, × 10 here), to be TESTED by the Sophia kitchen.
   Ready-to-serve weights (cooked rice, cooked noodles, hydrated vermicelli) are turned into what is bought through bases whose
   conversion ratios are ASSUMPTIONS to check (named "à vérifier"). Ingredient ids reuse the back office's ids; new ones get price 0.
   Combos (Good Morning Saigon, Hello Bánh mì) and resale drinks (beers, juices, kombucha, water) have no sheet: they use other dishes or stock. */
window.MB_FICHES = {
  /* [id, name, unit (g | ml | piece), usable weight %] */
  ingredients: [
    ['porc', 'Porc haché', 'g', 100], ['crevettes', 'Crevettes décortiquées', 'g', 100], ['galette', 'Galettes de riz', 'piece', 100], ['vermicelles', 'Vermicelles de riz (sec)', 'g', 100],
    ['champignons', 'Champignons noirs (secs)', 'g', 100], ['carottes', 'Carottes', 'g', 85], ['oignons', 'Oignons', 'g', 90], ['oeufs', 'Œufs', 'piece', 100], ['huile', 'Huile de friture', 'ml', 100],
    ['baguette', 'Baguettes', 'piece', 100], ['pate', 'Pâté', 'g', 100], ['porc-laque', 'Échine de porc (à laquer)', 'g', 75], ['boeuf', 'Bœuf (bavette)', 'g', 95], ['citronnelle', 'Citronnelle', 'g', 70],
    ['concombre', 'Concombres', 'piece', 100], ['salade', 'Salade', 'g', 80], ['herbes', 'Herbes fraîches (coriandre, menthe)', 'g', 70], ['cacahuetes', 'Cacahuètes', 'g', 100],
    ['nuoc-mam', 'Nuoc-mâm', 'ml', 100], ['sucre', 'Sucre', 'g', 100], ['citron-vert', 'Citrons verts', 'piece', 100], ['mayonnaise', 'Mayonnaise', 'g', 100], ['piment', 'Piments frais', 'g', 90],
    ['echalote', 'Échalotes', 'g', 85], ['assaisonnement', 'Assaisonnement (sel, sucre, poivre)', 'g', 100], ['chou', 'Chou blanc', 'g', 85], ['tofu', 'Tofu ferme bio', 'g', 100], ['tofu-fume', 'Tofu fumé bio', 'g', 100],
    ['poulet', 'Cuisse de poulet désossée bio', 'g', 95], ['poitrine', 'Poitrine de porc bio avec la peau', 'g', 100], ['boeuf-mijoter', 'Bœuf à mijoter (paleron)', 'g', 95], ['boeuf-pho', 'Bœuf à phở (tranché fin)', 'g', 100],
    ['os-boeuf', 'Os de bœuf à moelle', 'g', 100], ['riz', 'Riz jasmin bio (cru)', 'g', 100], ['riz-rond', 'Riz rond (cru)', 'g', 100], ['nouilles-pho', 'Nouilles de riz plates (sèches)', 'g', 100],
    ['nouilles', 'Nouilles à sauter (sèches)', 'g', 100], ['sauce-soja', 'Sauce soja bio', 'ml', 100], ['tamari', 'Tamari sans gluten', 'ml', 100], ['huile-olive', 'Huile d’olive bio', 'ml', 100],
    ['jus-citron', 'Jus de citron', 'ml', 100], ['ail', 'Ail', 'g', 85], ['gingembre', 'Gingembre', 'g', 85], ['cinq-epices', 'Cinq-épices', 'g', 100], ['epices-pho', 'Épices à phở (badiane, cannelle, girofle)', 'g', 100],
    ['miel', 'Miel', 'g', 100], ['pate-feuilletee', 'Pâte feuilletée (crue)', 'g', 100], ['lait-coco', 'Lait de coco', 'ml', 100], ['tapioca', 'Perles de tapioca (sèches)', 'g', 100], ['mangue', 'Mangue (pulpe)', 'g', 100],
    ['amandes', 'Amandes', 'g', 100], ['fromage-frais', 'Fromage frais (type cream cheese)', 'g', 100], ['biscuits', 'Biscuits sablés', 'g', 100], ['beurre', 'Beurre', 'g', 100], ['yuzu', 'Jus de yuzu', 'ml', 100],
    ['litchi', 'Litchis (égouttés)', 'g', 100], ['the-noir', 'Thé noir', 'g', 100], ['lait', 'Lait', 'ml', 100], ['sirop', 'Sirop de sucre', 'ml', 100], ['glace', 'Glace pilée', 'g', 100],
    ['eau-gazeuse', 'Eau gazeuse', 'ml', 100], ['orange', 'Oranges à presser', 'piece', 100], ['grenadine', 'Sirop de grenadine', 'ml', 100], ['cafe', 'Café vietnamien moulu', 'g', 100],
    ['lait-concentre', 'Lait concentré sucré', 'g', 100], ['prosecco', 'Prosecco', 'ml', 100], ['aperol', 'Aperol', 'ml', 100], ['glace-artisanale', 'Glaces et sorbets artisanaux', 'g', 100], ['givres', 'Fruits givrés (orange, citron, coco)', 'piece', 100]],
  /* shared bases: [id, name, unit, quantity made, lines] */
  preparations: [
    ['riz-cuit', 'Riz cuit (1 kg cru ≈ 2,5 kg cuit, à vérifier)', 'g', 2500, [['riz', 1000]]],
    ['vermicelles-cuites', 'Vermicelles cuites (1 kg sec ≈ 3 kg, à vérifier)', 'g', 3000, [['vermicelles', 1000]]],
    ['nouilles-pho-cuites', 'Nouilles de phở cuites (1 kg sec ≈ 2,5 kg, à vérifier)', 'g', 2500, [['nouilles-pho', 1000]]],
    ['nouilles-cuites', 'Nouilles sautées cuites (1 kg sec ≈ 2,5 kg, à vérifier)', 'g', 2500, [['nouilles', 1000]]],
    ['tapioca-cuit', 'Perles de tapioca cuites (1 kg sec ≈ 2,5 kg, à vérifier)', 'g', 2500, [['tapioca', 1000]]],
    ['crudites', 'Crudités (salade, concombre, carotte)', 'g', 1000, [['salade', 500], ['carottes', 250], ['concombre', 1]]],
    ['nem-porc', 'Nems de porc roulés (fournée de 30)', 'piece', 30, [['galette', 30], ['porc', 780], ['carottes', 270], ['vermicelles', 90], ['champignons', 30], ['echalote', 90], ['assaisonnement', 30]]],
    ['nem-tofu', 'Nems au tofu roulés (fournée de 30)', 'piece', 30, [['galette', 30], ['tofu', 780], ['carottes', 180], ['chou', 180], ['vermicelles', 90], ['champignons', 30], ['echalote', 60], ['assaisonnement', 30]]],
    ['nuoc-cham', 'Sauce nuoc-chấm', 'ml', 2000, [['nuoc-mam', 400], ['sucre', 300], ['citron-vert', 12], ['piment', 30]]],
    ['sauce-vege', 'Sauce végétale (soja, citron vert)', 'ml', 1000, [['sauce-soja', 300], ['sucre', 150], ['citron-vert', 8], ['piment', 10]]],
    ['sauce-riz', 'Sauce maison des cơm (soja, ail)', 'ml', 1000, [['sauce-soja', 600], ['sucre', 150], ['ail', 30]]],
    ['sauce-maison', 'Sauce maison bánh mì', 'g', 1000, [['mayonnaise', 800], ['sauce-soja', 100], ['ail', 20], ['sucre', 30]]],
    ['pickles', 'Pickles de carotte', 'g', 2000, [['carottes', 1600], ['sucre', 160]]],
    ['boeuf-citronnelle', 'Bœuf mariné à la citronnelle', 'g', 1000, [['boeuf', 950], ['citronnelle', 80], ['nuoc-mam', 40], ['sucre', 30], ['huile', 30]]],
    ['poulet-marine', 'Poulet mariné à la citronnelle', 'g', 1000, [['poulet', 950], ['citronnelle', 60], ['ail', 20], ['nuoc-mam', 40], ['sucre', 30], ['huile', 20]]],
    ['porc-croustillant', 'Porc rôti croustillant', 'g', 1000, [['poitrine', 1450], ['cinq-epices', 8], ['sucre', 10], ['nuoc-mam', 20]]],
    ['porc-laque-cuit', 'Porc laqué', 'g', 1000, [['porc-laque', 1350], ['miel', 60], ['sauce-soja', 60], ['ail', 15], ['cinq-epices', 5]]],
    ['bo-kho', 'Bò kho (bœuf, carottes et sauce)', 'g', 2300, [['boeuf-mijoter', 1400], ['carottes', 700], ['citronnelle', 60], ['oignons', 200], ['ail', 30], ['cinq-epices', 10], ['nuoc-mam', 80], ['sucre', 40], ['huile', 60]]],
    ['bouillon-pho', 'Bouillon de phở', 'ml', 10000, [['os-boeuf', 5000], ['oignons', 600], ['gingembre', 200], ['epices-pho', 40], ['nuoc-mam', 150], ['sucre', 60]]],
    ['riz-coco', 'Riz au lait de coco', 'g', 1000, [['riz-rond', 250], ['lait-coco', 750], ['sucre', 80]]]],
  /* public reference recipes collected by the owner (3 Dec 2026), shown on each dish sheet */
  sources: (() => { const nems = ['Hungry Huy · chả giò (nems)', 'https://www.hungryhuy.com/vietnamese-spring-rolls-egg-rolls-recipe-cach-lam-cha-gio-nem-ran/'],
      poulet = ['RecipeTin Eats · poulet citronnelle et vermicelles', 'https://www.recipetineats.com/vietnamese-chicken-noodle-bowl/'], porc = ['Vicky Pham · porc rôti croustillant (thịt heo quay)', 'https://vickypham.com/blog/crispy-oven-roasted-pork-belly-thit-heo-quay/'];
    return { '3 nems de porc': nems, '3 nems végétaliens': nems, 'Nems en cornet': nems, 'Pâté chaud': ['Hungry Huy · pâté chaud', 'https://www.hungryhuy.com/pate-chaud/'],
      'Cơm Baie Halong': ['Hungry Huy · bò kho', 'https://www.hungryhuy.com/bo-kho-recipe-vietnamese-beef-stew/'], 'Boon Hoï An, poulet à la citronnelle': poulet, 'Bánh mì Hoï An, poulet': poulet, 'Cơm Hoï An, poulet bio': poulet, 'Cơm Sadec': poulet, 'Poulet mariné': poulet,
      'Boon Saïgon, porc bio croustillant': porc, 'Bánh mì Saïgon, porc': porc, 'Phở': ['Viet World Kitchen · phở bò', 'https://www.vietworldkitchen.com/blog/2008/10/pho-beef-noodle-soup.html'],
      'Mama Mango Coco': ['The Woks of Life · mango sago', 'https://thewoksoflife.com/mango-sago/'] }; })(),
  /* Production Manager: ESTIMATED minutes per batch [hands-on, waiting (cooking, marinating, resting)] until the kitchen enters its own.
     Bases by id (one batch = the quantity the base makes); dishes by name (one batch = the dish's batch size, assembly and service). */
  temps: {
    'riz-cuit': [10, 25], 'vermicelles-cuites': [10, 10], 'nouilles-pho-cuites': [10, 10], 'nouilles-cuites': [10, 10], 'tapioca-cuit': [10, 30], crudites: [25, 0],
    'nem-porc': [75, 0], 'nem-tofu': [75, 0], 'farce-nem': [30, 0], 'nuoc-cham': [10, 0], 'sauce-vege': [10, 0], 'sauce-riz': [10, 0], 'sauce-maison': [10, 0], pickles: [20, 60],
    'boeuf-citronnelle': [20, 120], 'poulet-marine': [20, 120], 'porc-croustillant': [20, 150], 'porc-laque-cuit': [20, 120], 'bo-kho': [30, 150], 'bouillon-pho': [30, 360], 'riz-coco': [10, 40],
    '3 nems de porc': [25, 0], '3 nems vegetaliens': [25, 0], 'nems en cornet': [25, 0], 'pate chaud': [30, 25], 'salade fraicheur': [15, 0], 'phở': [15, 0], 'pho': [15, 0], 'mama yuzu': [30, 240],
    'mama mango coco': [15, 0], 'mama riz coco': [10, 0], 'glaces artisanales': [5, 0], 'glaces givres': [5, 0], 'cafe viet glace': [15, 0], 'bubble tea': [15, 0], 'virgin mojito': [10, 0], 'virgin sunrise': [10, 0], cocktails: [10, 0],
    boon: [20, 0], 'banh mi': [15, 0], com: [12, 0] },
  /* [dish name exactly as on the site, shelf life (days), sales keywords, lines for 10 portions, point to confirm] */
  plats: [
    ['3 nems de porc', 2, 'nems de porc, nems porc', [['nem-porc', 30], ['nuoc-cham', 300]], ''],
    ['3 nems végétaliens', 2, 'nems vegetaliens, nem vege', [['nem-tofu', 30], ['sauce-vege', 300]], 'Le site indique « poisson » dans les allergènes : vient-il de la farce ou de la sauce ?'],
    ['Nems en cornet', 2, 'cornet', [['nem-porc', 30], ['nuoc-cham', 250]], 'Variété et nombre de nems par cornet à confirmer.'],
    ['Pâté chaud', 2, 'pate chaud, pates chauds', [['pate-feuilletee', 500], ['porc', 350], ['echalote', 50], ['assaisonnement', 20], ['oeufs', 0.5]], 'Farce au porc proposée, à confirmer par la cheffe.'],
    ['Salade fraîcheur', 2, 'salade fraicheur', [['crudites', 1400], ['herbes', 80], ['huile-olive', 120], ['tamari', 80], ['jus-citron', 100], ['tofu-fume', 900]], 'Version tofu fumé ; même poids pour poulet, bœuf ou porc.'],
    ['Boon Hanoï, bœuf fermier de Galice', 2, 'boon hanoi', [['vermicelles-cuites', 1500], ['crudites', 850], ['herbes', 80], ['cacahuetes', 100], ['boeuf-citronnelle', 900], ['nem-porc', 20], ['nuoc-cham', 350]], ''],
    ['Boon Saïgon, porc bio croustillant', 2, 'boon saigon', [['vermicelles-cuites', 1500], ['crudites', 850], ['herbes', 80], ['cacahuetes', 100], ['porc-croustillant', 900], ['nem-porc', 20], ['nuoc-cham', 350]], ''],
    ['Boon Hoï An, poulet à la citronnelle', 2, 'boon hoi an', [['vermicelles-cuites', 1500], ['crudites', 850], ['herbes', 80], ['cacahuetes', 100], ['poulet-marine', 900], ['nem-porc', 20], ['nuoc-cham', 350]], ''],
    ['Boon Dalat, tofu blanc et fumé bio', 2, 'boon dalat', [['vermicelles-cuites', 1500], ['crudites', 850], ['herbes', 80], ['cacahuetes', 100], ['tofu', 500], ['tofu-fume', 500], ['nem-tofu', 20], ['sauce-vege', 350]], 'Sauce végétale proposée.'],
    ['Bánh mì Hanoï, bœuf', 2, 'banh mi hanoi', [['baguette', 5], ['pickles', 250], ['crudites', 200], ['herbes', 40], ['sauce-maison', 180], ['boeuf-citronnelle', 850]], '115 g de pain par sandwich ≈ une demi-baguette.'],
    ['Bánh mì Saïgon, porc', 2, 'banh mi saigon', [['baguette', 5], ['pickles', 250], ['crudites', 200], ['herbes', 40], ['sauce-maison', 180], ['porc-croustillant', 850]], '115 g de pain par sandwich ≈ une demi-baguette.'],
    ['Bánh mì Hoï An, poulet', 2, 'banh mi hoi an', [['baguette', 5], ['pickles', 250], ['crudites', 200], ['herbes', 40], ['sauce-maison', 180], ['poulet-marine', 850]], '115 g de pain par sandwich ≈ une demi-baguette.'],
    ['Bánh mì Dalat, végétarien', 2, 'banh mi dalat', [['baguette', 5], ['pickles', 250], ['crudites', 200], ['herbes', 40], ['sauce-maison', 180], ['tofu-fume', 850]], '115 g de pain par sandwich ≈ une demi-baguette.'],
    ['Cơm Saïgon, porc bio', 2, 'com saigon', [['riz-cuit', 1800], ['porc-laque-cuit', 1000], ['crudites', 600], ['sauce-soja', 200]], 'Porc laqué ici, porc croustillant dans le Boon et le bánh mì Saïgon : deux préparations tant que la cheffe ne les regroupe pas.'],
    ['Cơm Hanoï, bœuf fermier de Galice', 2, 'com hanoi', [['riz-cuit', 1800], ['boeuf-citronnelle', 1000], ['sauce-riz', 150]], 'Jus de cuisson ou sauce maison proposé.'],
    ['Cơm Hoï An, poulet bio', 2, 'com hoi an', [['riz-cuit', 1800], ['poulet-marine', 1000], ['crudites', 600], ['sauce-riz', 200]], ''],
    ['Cơm Dalat, tofu fumé bio', 2, 'com dalat', [['riz-cuit', 1800], ['tofu-fume', 1000], ['sauce-riz', 200]], ''],
    ['Cơm Sadec', 2, 'sadec', [['riz-cuit', 1800], ['poulet-marine', 1000], ['crudites', 600], ['sauce-riz', 200]], 'Le menu dit riz et poulet : garniture et jus proposés.'],
    ['Cơm Baie Halong', 2, 'baie halong, bo kho', [['riz-cuit', 1800], ['bo-kho', 2300]], ''],
    ['Phở', 2, 'pho', [['bouillon-pho', 4000], ['nouilles-pho-cuites', 1500], ['boeuf-pho', 900], ['oignons', 150], ['herbes', 80], ['citron-vert', 2.5]], ''],
    ['Nouilles sautées', 2, 'nouilles sautees', [['nouilles-cuites', 1800], ['crudites', 900], ['sauce-soja', 200], ['huile', 80], ['cacahuetes', 100], ['citron-vert', 2.5]], 'Nouilles et sauce à confirmer.'],
    ['Poulet mariné', 2, 'poulet marine', [['poulet-marine', 1200]], 'Garniture ou sauce servie au comptoir à confirmer.'],
    ['Mama Mango Coco', 2, 'mango coco', [['tapioca-cuit', 550], ['lait-coco', 650], ['mangue', 450], ['sucre', 60]], ''],
    ['Mama Yuzu', 3, 'mama yuzu, cheesecake', [['biscuits', 250], ['beurre', 100], ['fromage-frais', 650], ['oeufs', 2.4], ['sucre', 120], ['yuzu', 80], ['litchi', 200]], ''],
    ['Mama Riz Coco', 2, 'riz coco', [['riz-coco', 1000], ['mangue', 150], ['sucre', 100], ['amandes', 100]], 'Caramel de mangue et amandes caramélisées : sucre compté ici.'],
    ['Glaces artisanales', 30, 'glaces', [['glace-artisanale', 1000]], '2 boules (100 g) par portion ; suivre chaque parfum à part.'],
    ['Glacés givrés', 30, 'givres', [['givres', 10]], 'Orange, citron ou coco : suivre les trois à part.'],
    ['Café viet glacé', 2, 'cafe viet, cafe glace', [['cafe', 200], ['lait-concentre', 250], ['glace', 1000]], '75 ml de café fort par verre ; lait concentré si commandé avec lait.'],
    ['Bubble tea', 2, 'bubble tea', [['the-noir', 40], ['tapioca-cuit', 500], ['lait', 400], ['sirop', 150], ['glace', 700]], ''],
    ['Virgin Mojito', 2, 'virgin mojito', [['citron-vert', 8], ['sirop', 150], ['herbes', 50], ['eau-gazeuse', 1500], ['glace', 1000]], '25 ml de jus de citron vert par verre ≈ 0,8 citron.'],
    ['Virgin Sunrise', 2, 'virgin sunrise', [['orange', 18], ['grenadine', 150], ['glace', 1000]], '180 ml de jus par verre ≈ 1,8 orange.'],
    ['Cocktails', 2, 'spritz, cocktail', [['prosecco', 900], ['aperol', 600], ['eau-gazeuse', 300], ['orange', 1.5], ['glace', 1000]], 'Spritz Aperol ; le Spritz Sureau (100 ml prosecco, 30 ml liqueur de sureau) a sa propre fiche à créer.']]
};
