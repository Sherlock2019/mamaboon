/* Indicative supply prices (owner, 31 Dec 2026: « add a list of supply ingredients, price per kg », « give the price of the order »).
   Published French wholesale prices, read on 31 Dec 2026, used ONLY while the shop has not typed its own price, and always shown as « indicatif » with their source.
   Per kg (unit g), per litre (unit ml) or per piece. An ingredient with no published price found is left out on purpose: never add a guess here.
   [price, product as sold, source, date read on the page, address, notes]. Notes: see NOTES; « poids » = the source sells by the piece, the weight per piece is our estimate. */
export const NOTES = {
  pasbio: 'Prix du produit non bio.', poids: 'Poids par pièce estimé.', entier: 'Prix du produit entier, avant épluchage.', os: 'Cuisse avec os, non bio : désossée et bio, elle coûte plus cher.',
  hacher: 'Viande à hacher, avant le hachage.', petit: 'Petit conditionnement : un bidon ou un sac coûte moins cher au kilo.', surgele: 'Produit surgelé.', proche: 'Produit proche, pas exactement le même.'
};
const FM = 'Foodomarket', FT = 'Foodotrends', EG = 'Epicerie-Grossiste', AG = 'Agidra', D = '30/12/2026', L = '31/12/2026', fm = u => 'https://www.foodomarket.com/produits/' + u, eg = u => 'https://www.epicerie-grossiste.com/' + u, G = 'https://www.foodotrends.com/guide';
export const PRIX = {
  porc: [2.33, 'Porc à hacher, sans gorge', 'Rungis, Web-agri', '07/10/2026', 'https://www.web-agri.fr/marches-agricoles/rungis/porc', ['hacher']],
  'porc-laque': [6, 'Échine de porc désossée', FM, D, fm('echine-de-porc/echine-de-porc-desosse')],
  poitrine: [6.56, 'Poitrine de porc désossée', FM, D, fm('poitrine-de-porc/poitrine-de-porc-desosse'), ['pasbio']],
  boeuf: [14.44, 'Bavette d’aloyau', FM, D, fm('bavettes/bavette-d-aloyau-de-boeuf-pad-ue')],
  'boeuf-mijoter': [13.02, 'Paleron, prix moyen', FT, '12/2026', G + '/prix-paleron'],
  'boeuf-pho': [12.5, 'Rond de gîte, prix moyen', FT, '12/2026', G + '/prix-rond-de-gite'],
  'os-boeuf': [4.44, 'Os à moelle', FM, D, fm('boeuf-surgele/os-a-moelle-gouttiere-de-boeuf-surgele'), ['surgele']],
  poulet: [2.7, 'Cuisse de poulet standard', 'Rungis, Web-agri', '04/12/2026', 'https://www.web-agri.fr/marches-agricoles/rungis/poulet', ['os']],
  crevettes: [16.46, 'Crevettes décortiquées, 800 g à 13,17 €', FM, D, fm('crustaces-surgeles/crevette-scampi-decortiquee-16-20-congele'), ['surgele']],
  vermicelles: [3.8, 'Vermicelles de riz, 12 × 250 g', AG, L, 'https://www.agidra.com/p/exotic-food-vermicelle-de-riz-250-gr/281092', ['petit']],
  'nouilles-pho': [6.28, 'Nouilles de riz, 6 × 250 g à 9,42 €', EG, L, eg('grossiste-les-nouilles/grossiste-nouilles-de-riz-3990.html'), ['petit']],
  nouilles: [4.33, 'Nouilles de blé, 6 × 400 g à 10,38 €', EG, L, eg('grossiste-les-nouilles/grossiste-nouilles-asiatiques-de-ble-4307.html'), ['petit']],
  galette: [0.058, 'Galettes 22 cm, 6 × 400 g à 13,86 €, 10 g la feuille', EG, L, eg('grossiste-cuisiner-les-nems/grossiste-galettes-de-riz-22cm-400g-3240.html'), ['poids']],
  riz: [2.18, 'Riz jasmin, sac de 20 kg à 43,60 €', 'Angkor Épicerie', L, 'https://angkorepicerieasie.com/riz-galettes/1829-riz-parfume-jasmin-grains-longs-2026-3661945120016.html', ['pasbio']],
  baguette: [0.62, 'Baguette précuite 250 g, 33 pièces à 20,52 €', 'Maison Vaugeois', L, 'https://www.maison-vaugeois.fr/pains-et-viennoiserie/955-baguette-entiere-precuite-surgele-le-carton.html', ['surgele']],
  'nuoc-mam': [5.56, 'Sauce nuoc-mâm, 250 ml à 1,39 €', AG, L, 'https://www.agidra.com/grossiste-sauce-nuoc-mam-bouteille-250ml-exotic-food/produit-2810061.html', ['petit']],
  'sauce-soja': [5.94, 'Sauce soja, 6 × 500 ml', EG, L, eg('grossiste-les-sauces-asiatiques/grossiste-sauce-soja-superieure-light-884.html'), ['pasbio', 'petit']],
  'lait-coco': [4.13, 'Lait de coco, 12 × 400 g à 19,80 €', EG, L, eg('grossiste-la-noix-de-coco/grossiste-lait-de-coco-4149.html'), ['petit']],
  huile: [1.76, 'Huile de tournesol, 10 L à 17,60 €', FM, D, fm('huile/huile-de-tournesol-bingoil-10l')],
  'huile-olive': [6.49, 'Huile d’olive extra vierge, 1 L', FM, D, fm('huile/huile-d-olive-extra-vierge'), ['pasbio']],
  mayonnaise: [2.12, 'Mayonnaise, seau de 5 L à 10,59 €', FM, D, fm('sauce/mayo-snack-colona')],
  sucre: [1.69, 'Sucre semoule, 1 kg', FM, D, fm('sucre-semoule/sucre-semoule-fin'), ['petit']],
  miel: [7.49, 'Miel de fleurs, 1 kg', FM, D, fm('miel-liquide/miel-de-fleurs-liquide')],
  cacahuetes: [4.22, 'Arachides grillées salées, 500 g à 2,11 €', FM, D, fm('arachides-secs/arachide-blanchie-frite-sale'), ['proche']],
  amandes: [13.9, 'Amandes effilées, 1 kg', FM, D, fm('amande/amande-effilee')],
  champignons: [20.63, 'Champignons noirs séchés, 6 × 80 g', EG, L, eg('grossiste-cuisiner-les-nems/grossiste-champignons-noirs-seches-entiers-943.html'), ['petit']],
  carottes: [0.6, 'Carotte', FM, D, fm('carotte/carotte-belgique')],
  oignons: [0.79, 'Oignon, sac de 5 kg', FM, D, fm('oignon/oignon-725')],
  chou: [0.8, 'Chou blanc', FM, D, fm('choux/chou-blanc-france')],
  echalote: [1.96, 'Échalote', FT, D, G], ail: [4.46, 'Ail blanc', FT, D, G],
  gingembre: [2.7, 'Gingembre', FM, D, fm('gingembre/gingembre')],
  citronnelle: [17, 'Citronnelle en bâtons', FT, D, G + '/prix-citronnelle-baton-thai'],
  piment: [5.96, 'Piment rouge', FT, D, G],
  concombre: [0.78, 'Concombre, la pièce', FM, D, fm('concombre/concombre-espagne')],
  salade: [3.93, 'Laitue à 1,18 € la pièce, 300 g', FM, D, fm('salade/laitue'), ['poids']],
  herbes: [6.25, 'Coriandre à 0,50 € la botte, 80 g', FM, D, fm('coriandre/coriandre-maroc'), ['poids']],
  'citron-vert': [0.36, 'Citron vert à 4,46 € le kg, 80 g pièce', FM, D, fm('agrumes/citron-vert-lime-bresil'), ['poids']],
  orange: [0.26, 'Orange à jus à 1,30 € le kg, 200 g pièce', FM, D, fm('agrumes/orange-a-jus'), ['poids']],
  mangue: [3.66, 'Mangue bateau', FT, D, G, ['entier']],
  tofu: [3.63, 'Tofu ferme, 300 g', AG, '02/2025', 'https://www.agidra.com/grossiste-tofu-ferme-paquet-300g/produit-810092.html', ['pasbio']],
  oeufs: [0.24, 'Œuf frais, la pièce', FM, D, fm('oeuf/oeuf-frais')],
  beurre: [10.8, 'Beurre doux, 250 g à 2,70 €', FM, D, fm('beurre-doux/beurre-doux-725')],
  lait: [1.12, 'Lait demi-écrémé, 1 L', FM, D, fm('lait-de-vache/lait-demi-ecreme')]
};
