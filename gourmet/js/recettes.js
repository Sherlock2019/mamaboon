/* Shop by recipe: 10 Vietnamese classics often listed online and NOT on the MamaBoon menu, cooked at home with MamaBoon Market products.
   Ingredients compared with published recipes (Nov 2026); quantities are home suggestions, to be validated by MamaBoon.
   m: [market product id, quantity for ONE person, in the unit of the product's format: g, ml, or pieces].
   a: bought elsewhere [name, quantity for one person (0 = to taste), shop, unit]. shop: b meat, v poultry, p fish, c seafood, m market. unit: g (default) or u (pieces). */
const RECETTES = [
  { id: 'goi-cuon', sec: 'entrees', vn: 'Gỏi cuốn', nom: 'Rouleaux de printemps', nomEn: 'Fresh summer rolls', desc: 'Crevettes, porc, vermicelles et herbes, sauce hoisin cacahuète.', descEn: 'Prawns, pork, vermicelli and herbs, hoisin peanut sauce.',
    m: [['galettes', 30], ['vermicelles', 30], ['menthe', .25], ['coriandre', .15], ['germes', 20], ['hoisin', 20], ['cacahuetes-grillees', 10], ['piment', 5]],
    a: [['Crevettes', 60, 'c'], ['Poitrine de porc', 50, 'b'], ['Salade verte', 30, 'm'], ['Concombre', 30, 'm']] },
  { id: 'banh-xeo', sec: 'entrees', vn: 'Bánh xèo', nom: 'Crêpe croustillante', nomEn: 'Crispy pancake', desc: 'Crêpe au curcuma et coco, porc, crevettes, germes de soja.', descEn: 'Turmeric coconut pancake, pork, prawns, bean sprouts.',
    m: [['farine-banh-xeo', 60], ['lait-coco', 60], ['germes', 50], ['ciboule', .2], ['menthe', .25], ['nuoc-mam', 15], ['sucre-palme', 8], ['citron-vert', .5], ['piment-frais', 2]],
    a: [['Crevettes', 60, 'c'], ['Poitrine de porc', 60, 'b'], ['Salade verte', 50, 'm'], ['Huile de cuisson', 0, 'm']] },
  { id: 'goi-du-du', sec: 'entrees', vn: 'Gỏi đu đủ', nom: 'Salade de papaye verte', nomEn: 'Green papaya salad', desc: 'Papaye verte, crevettes, herbes et cacahuètes.', descEn: 'Green papaya, prawns, herbs and peanuts.',
    m: [['papaye-verte', .3], ['cacahuetes-grillees', 12], ['coriandre', .15], ['rau-ram', .2], ['oignons-frits', 8], ['nuoc-mam', 12], ['sucre-palme', 8], ['citron-vert', .5], ['piment-frais', 2]],
    a: [['Crevettes', 80, 'c'], ['Carottes', 30, 'm'], ['Ail', 3, 'm']] },
  { id: 'bun-cha', sec: 'plats', vn: 'Bún chả', nom: 'Porc grillé et vermicelles de Hanoï', nomEn: 'Hanoi grilled pork and vermicelli', desc: 'Boulettes de porc grillées, bouillon aigre-doux, herbes.', descEn: 'Grilled pork patties, sweet and sour broth, herbs.',
    m: [['vermicelles', 100], ['nuoc-mam', 25], ['sucre-palme', 12], ['vinaigre', 10], ['echalote', 20], ['citronnelle', .5], ['perilla', .25], ['menthe', .25], ['piment-frais', 2], ['poivre', 1]],
    a: [['Porc haché', 110, 'b'], ['Poitrine de porc', 60, 'b'], ['Salade verte', 40, 'm'], ['Carottes', 30, 'm'], ['Ail', 4, 'm']] },
  { id: 'bun-bo-hue', sec: 'plats', vn: 'Bún bò Huế', nom: 'Soupe épicée de Huế', nomEn: 'Spicy Huế noodle soup', desc: 'Bœuf et porc, citronnelle, pâte de crevettes et piment.', descEn: 'Beef and pork, lemongrass, shrimp paste and chilli.',
    m: [['vermicelles', 100], ['citronnelle', 1], ['mam-tom', 8], ['satay', 8], ['echalote', 20], ['nuoc-mam', 10], ['sucre-palme', 6], ['gingembre-frais', 8], ['germes', 40], ['ciboule', .2], ['coriandre', .2], ['citron-vert', .5]],
    a: [['Jarret de bœuf', 120, 'b'], ['Jarret de porc', 120, 'b'], ['Os à bouillon', 200, 'b'], ['Oignon', 30, 'm']] },
  { id: 'thit-kho', sec: 'plats', vn: 'Thịt kho trứng', nom: 'Porc caramélisé aux œufs', nomEn: 'Caramelised pork and eggs', desc: 'Porc mijoté à l’eau de coco, œufs, riz jasmin.', descEn: 'Pork braised in coconut water, eggs, jasmine rice.',
    m: [['eau-coco', 165], ['nuoc-mam', 20], ['sucre-palme', 12], ['echalote', 15], ['poivre', 1], ['riz-jasmin', 90]],
    a: [['Poitrine de porc', 180, 'b'], ['Œufs', 1, 'm', 'u'], ['Ail', 4, 'm']] },
  { id: 'canh-chua', sec: 'plats', vn: 'Canh chua cá', nom: 'Soupe aigre-douce au poisson', nomEn: 'Sweet and sour fish soup', desc: 'Poisson, tamarin, ananas, gombo et herbes.', descEn: 'Fish, tamarind, pineapple, okra and herbs.',
    m: [['tamarin', 20], ['gombo', 40], ['germes', 40], ['ngo-gai', .2], ['nuoc-mam', 15], ['sucre-palme', 10], ['oignons-frits', 5], ['piment-frais', 2], ['riz-jasmin', 90]],
    a: [['Poisson à chair ferme', 150, 'p'], ['Ananas', 60, 'm'], ['Tomates', 80, 'm'], ['Ail', 4, 'm']] },
  { id: 'bo-luc-lac', sec: 'plats', vn: 'Bò lúc lắc', nom: 'Bœuf sauté « lúc lắc »', nomEn: 'Shaking beef', desc: 'Dés de bœuf saisis au wok, sauce d’huître, citron vert et poivre.', descEn: 'Wok-seared beef cubes, oyster sauce, lime and pepper.',
    m: [['huitre', 12], ['tamari', 8], ['nuoc-mam', 4], ['sucre-palme', 4], ['poivre', 1], ['citron-vert', .5], ['riz-jasmin', 90]],
    a: [['Bœuf à griller', 150, 'b'], ['Cresson', 30, 'm'], ['Oignon rouge', 30, 'm'], ['Tomates', 50, 'm'], ['Beurre', 5, 'm'], ['Ail', 4, 'm']] },
  { id: 'ca-ri-ga', sec: 'plats', vn: 'Cà ri gà', nom: 'Curry de poulet au coco', nomEn: 'Chicken coconut curry', desc: 'Poulet, patate douce, citronnelle et lait de coco.', descEn: 'Chicken, sweet potato, lemongrass and coconut milk.',
    m: [['curry', 6], ['lait-coco', 130], ['citronnelle', .5], ['patate-douce', 120], ['echalote', 20], ['nuoc-mam', 10], ['sucre-palme', 4], ['basilic', .2]],
    a: [['Cuisses de poulet', 200, 'v'], ['Carottes', 60, 'm'], ['Baguette', 80, 'm'], ['Ail', 4, 'm']] },
  { id: 'che-chuoi', sec: 'desserts', vn: 'Chè chuối', nom: 'Banane et perles au lait de coco', nomEn: 'Banana and tapioca in coconut milk', desc: 'Bananes fondantes, perles de tapioca, cacahuètes.', descEn: 'Soft bananas, tapioca pearls, peanuts.',
    m: [['perles', 20], ['lait-coco', 100], ['sucre-palme', 25], ['cacahuetes-grillees', 8]],
    a: [['Bananes', 1, 'm', 'u']] }
];

/* How to cook them, in our own words. t: minutes, cooking included. To be validated by MamaBoon. */
const ETAPES = {
  'goi-cuon': { t: 40, fr: ['Faites cuire la poitrine de porc 25 minutes dans l’eau frémissante, à cœur, puis tranchez-la finement.', 'Pochez les crevettes 2 à 3 minutes, décortiquez-les et coupez-les en deux dans la longueur.', 'Faites cuire les vermicelles, rincez-les à l’eau froide et égouttez-les.', 'Passez une galette de riz sous l’eau, posez salade, concombre, vermicelles, germes, herbes et porc, puis roulez en glissant les crevettes au dernier tour.', 'Mélangez la sauce hoisin avec un peu d’eau et de sauce piment, parsemez de cacahuètes et servez à côté.'],
    en: ['Simmer the pork belly for 25 minutes until cooked through, then slice it thinly.', 'Poach the prawns for 2 to 3 minutes, peel them and halve them lengthways.', 'Cook the vermicelli, rinse in cold water and drain.', 'Wet a rice paper, add lettuce, cucumber, vermicelli, bean sprouts, herbs and pork, then roll, tucking in the prawns on the last turn.', 'Mix the hoisin sauce with a little water and chilli sauce, top with peanuts and serve on the side.'] },
  'banh-xeo': { t: 50, fr: ['Mélangez la préparation avec le lait de coco, de l’eau (selon le paquet) et la ciboule. Laissez reposer 20 minutes.', 'Faites dorer le porc en fines tranches et les crevettes dans une poêle huilée.', 'Versez une louche de pâte très fine, ajoutez les germes de soja, couvrez 2 minutes.', 'Découvrez et laissez cuire jusqu’à ce que la crêpe soit dorée et croustillante. Le porc doit être bien cuit. Pliez en deux.', 'Mélangez sauce de poisson, sucre, citron vert, piment et un peu d’eau. Servez avec la salade et la menthe.'],
    en: ['Mix the batter mix with the coconut milk, water (see the pack) and spring onion. Rest for 20 minutes.', 'Brown the thinly sliced pork and the prawns in an oiled pan.', 'Pour in a very thin ladle of batter, add the bean sprouts, cover for 2 minutes.', 'Uncover and cook until golden and crisp. The pork must be fully cooked. Fold in half.', 'Mix fish sauce, sugar, lime, chilli and a little water. Serve with lettuce and mint.'] },
  'goi-du-du': { t: 25, fr: ['Épluchez la papaye, retirez les graines et râpez-la en fins bâtonnets avec les carottes.', 'Pochez les crevettes 2 à 3 minutes et décortiquez-les.', 'Mélangez sauce de poisson, sucre, jus de citron vert, ail et piment hachés.', 'Assaisonnez la papaye et les carottes, ajoutez les herbes et les crevettes.', 'Parsemez de cacahuètes et d’oignons frits au moment de servir.'],
    en: ['Peel the papaya, remove the seeds and shred it finely with the carrots.', 'Poach the prawns for 2 to 3 minutes and peel them.', 'Mix fish sauce, sugar, lime juice, chopped garlic and chilli.', 'Dress the papaya and carrots, add the herbs and prawns.', 'Top with peanuts and fried onions just before serving.'] },
  'bun-cha': { t: 60, fr: ['Hachez échalotes, ail et citronnelle. Mélangez-en la moitié au porc haché et l’autre à la poitrine en tranches, avec la moitié de la sauce de poisson, du sucre et du poivre. Laissez mariner 30 minutes au frais.', 'Formez de petites galettes avec le porc haché.', 'Grillez galettes et tranches jusqu’à ce qu’elles soient bien cuites et dorées.', 'Faites tiédir de l’eau avec le reste de sauce de poisson, de sucre et le vinaigre ; ajoutez piment et carottes en lamelles.', 'Servez la viande dans le bouillon, avec les vermicelles cuits, la salade, la pérille et la menthe.'],
    en: ['Chop shallots, garlic and lemongrass. Mix half with the minced pork and half with the sliced belly, with half the fish sauce, some sugar and pepper. Chill for 30 minutes.', 'Shape the minced pork into small patties.', 'Grill the patties and slices until cooked through and browned.', 'Warm some water with the remaining fish sauce, sugar and the vinegar; add chilli and sliced carrots.', 'Serve the meat in the broth, with cooked vermicelli, lettuce, perilla and mint.'] },
  'bun-bo-hue': { t: 180, fr: ['Blanchissez os et jarrets 5 minutes, rincez-les, puis couvrez d’eau propre avec l’oignon, la citronnelle écrasée et le gingembre.', 'Laissez frémir : environ 1 h 30 à 2 h, jusqu’à ce que bœuf et porc soient tendres. Retirez-les et tranchez-les.', 'Délayez la pâte de crevettes dans un peu d’eau froide, laissez reposer, versez le liquide clair dans le bouillon.', 'Faites revenir les échalotes avec l’huile pimentée, ajoutez-les au bouillon avec la sauce de poisson et le sucre. Goûtez.', 'Répartissez vermicelles cuits et viande, versez le bouillon bouillant, ajoutez germes, ciboule, coriandre et citron vert.'],
    en: ['Blanch bones and shanks for 5 minutes, rinse, then cover with fresh water, the onion, crushed lemongrass and ginger.', 'Simmer for about 1 h 30 to 2 h, until beef and pork are tender. Take them out and slice.', 'Dilute the shrimp paste in a little cold water, let it settle, pour the clear liquid into the broth.', 'Fry the shallots with the chilli oil, add to the broth with fish sauce and sugar. Taste.', 'Divide cooked vermicelli and meat, pour over the boiling broth, add bean sprouts, spring onion, coriander and lime.'] },
  'thit-kho': { t: 105, fr: ['Coupez le porc en gros cubes, mélangez-le avec la sauce de poisson, l’ail, les échalotes et le poivre. 20 minutes au frais.', 'Faites cuire les œufs durs 9 minutes et écalez-les.', 'Faites fondre le sucre dans une cocotte jusqu’au caramel brun, ajoutez le porc et enrobez-le.', 'Versez l’eau de coco (complétez avec de l’eau à hauteur) et laissez mijoter 1 heure, jusqu’à ce que le porc soit tendre.', 'Ajoutez les œufs pour les 20 dernières minutes. Servez avec le riz jasmin cuit.'],
    en: ['Cut the pork into large cubes, mix with fish sauce, garlic, shallots and pepper. Chill for 20 minutes.', 'Hard-boil the eggs for 9 minutes and peel them.', 'Melt the sugar in a pot to a brown caramel, add the pork and coat it.', 'Pour in the coconut water (top up with water to cover) and simmer for 1 hour, until the pork is tender.', 'Add the eggs for the last 20 minutes. Serve with cooked jasmine rice.'] },
  'canh-chua': { t: 40, fr: ['Faites tremper le tamarin dans un bol d’eau chaude, écrasez-le et filtrez.', 'Faites revenir l’ail, ajoutez 400 ml d’eau par personne, le jus de tamarin, l’ananas, la sauce de poisson et le sucre. Portez à ébullition.', 'Ajoutez le poisson en morceaux et laissez frémir 6 à 8 minutes, jusqu’à ce qu’il soit cuit à cœur.', 'Ajoutez gombos et tomates 3 minutes, puis les germes de soja 1 minute. Goûtez : aigre, doux et salé.', 'Parsemez de coriandre longue, d’oignons frits et de piment. Servez avec le riz cuit.'],
    en: ['Soak the tamarind in a bowl of hot water, mash and strain.', 'Fry the garlic, add 400 ml water per person, the tamarind juice, pineapple, fish sauce and sugar. Bring to the boil.', 'Add the fish pieces and simmer for 6 to 8 minutes, until cooked through.', 'Add okra and tomatoes for 3 minutes, then bean sprouts for 1 minute. Taste: sour, sweet and salty.', 'Top with culantro, fried onions and chilli. Serve with cooked rice.'] },
  'bo-luc-lac': { t: 40, fr: ['Coupez le bœuf en cubes de 2 cm. Mélangez avec sauce d’huître, sauce soja, sauce de poisson, sucre et ail. 20 minutes au frais.', 'Disposez cresson et tomates sur un plat. Faites cuire le riz.', 'Chauffez fortement un wok avec un peu d’huile, saisissez le bœuf par petites quantités 2 à 3 minutes en secouant la poêle.', 'Ajoutez l’oignon rouge et le beurre, mélangez 30 secondes.', 'Versez sur le cresson. Servez avec une petite sauce citron vert, sel et poivre noir.'],
    en: ['Cut the beef into 2 cm cubes. Mix with oyster sauce, soy sauce, fish sauce, sugar and garlic. Chill for 20 minutes.', 'Arrange watercress and tomatoes on a plate. Cook the rice.', 'Heat a wok until very hot with a little oil, sear the beef in small batches for 2 to 3 minutes, shaking the pan.', 'Add the red onion and butter, toss for 30 seconds.', 'Pour over the watercress. Serve with a small lime, salt and black pepper dip.'] },
  'ca-ri-ga': { t: 70, fr: ['Mélangez le poulet avec la moitié du curry, l’ail et la sauce de poisson. 20 minutes au frais.', 'Faites revenir échalotes, citronnelle écrasée et le reste du curry, puis dorez le poulet.', 'Couvrez d’eau à hauteur, ajoutez les carottes et laissez mijoter 20 minutes.', 'Ajoutez la patate douce, le lait de coco et le sucre, 20 minutes de plus : le poulet doit être cuit à cœur et les légumes tendres.', 'Parsemez de basilic thaï. Servez avec la baguette.'],
    en: ['Mix the chicken with half the curry powder, the garlic and fish sauce. Chill for 20 minutes.', 'Fry shallots, crushed lemongrass and the rest of the curry powder, then brown the chicken.', 'Cover with water, add the carrots and simmer for 20 minutes.', 'Add the sweet potato, coconut milk and sugar for 20 more minutes: the chicken must be cooked through and the vegetables tender.', 'Top with Thai basil. Serve with the baguette.'] },
  'che-chuoi': { t: 40, fr: ['Faites cuire les perles de tapioca dans beaucoup d’eau bouillante (temps du paquet), jusqu’à ce qu’elles soient tendres. Rincez-les.', 'Chauffez le lait de coco avec un verre d’eau, le sucre et une pincée de sel, sans faire bouillir fort.', 'Ajoutez les bananes en rondelles et laissez frémir 8 à 10 minutes.', 'Ajoutez les perles et mélangez 2 minutes.', 'Servez tiède ou froid, avec les cacahuètes.'],
    en: ['Cook the tapioca pearls in plenty of boiling water (time on the pack) until tender. Rinse.', 'Heat the coconut milk with a glass of water, the sugar and a pinch of salt, without boiling hard.', 'Add the sliced bananas and simmer for 8 to 10 minutes.', 'Add the pearls and stir for 2 minutes.', 'Serve warm or cold, with the peanuts.'] }
};
/* detailed recipe and video found online (checked 30 Nov 2026): [url, title, author]. Other people's sites, in English. */
const LIENS_RECETTES = {
 "goi-cuon": [
  [
   "https://www.hungryhuy.com/how-to-make-goi-cuon-vietnamese-spring-rolls/",
   "Vietnamese Spring Rolls (Gỏi Cuốn) w/ Peanut Dipping Sauce",
   "Hungry Huy"
  ],
  [
   "https://www.youtube.com/watch?v=S2CZtOsI1gs",
   "How to Make Authentic Vietnamese Pork and Shrimp Spring Rolls (Goi Cuon Recipe)",
   "Takes Two Eggs"
  ]
 ],
 "banh-xeo": [
  [
   "https://greatcurryrecipes.net/2022/05/12/banh-xeo-recipe/",
   "Banh Xeo Recipe",
   "The Curry Guy"
  ],
  [
   "https://www.youtube.com/watch?v=V8dhQQYvWR0",
   "How To Make Vietnamese Pancakes 'Banh Xeo' - Marion's Kitchen",
   "Marion Grasby"
  ]
 ],
 "goi-du-du": [
  [
   "https://www.sbs.com.au/food/recipe/green-papaya-salad-with-prawn-and-pork/r26hpo45a",
   "Green papaya salad with prawn and pork recipe",
   "SBS Food"
  ],
  [
   "https://www.youtube.com/watch?v=l89xD_o0ztY",
   "Goi Du Du Tom-Vietnamese Shrimp Papaya Salad",
   "Tasty KV Kitchen"
  ]
 ],
 "bun-cha": [
  [
   "https://kvalifood.com/posts/bun-cha-vietnamese-grilled-pork/",
   "Bún Chả - Vietnamese Grilled Pork with Rice Noodles",
   "Kvalifood"
  ],
  [
   "https://www.youtube.com/watch?v=iZJzTScgB-c",
   "Bún chả - Vietnamese Grilled Pork with Vermicelli Recipe",
   "Helen's Recipes (Vietnamese Food)"
  ]
 ],
 "bun-bo-hue": [
  [
   "https://takestwoeggs.com/bun-bo-hue-vietnamese-spicy-beef-noodle-soup/",
   "Bun Bo Hue (Spicy Vietnamese Beef Noodle Soup)",
   "Takes Two Eggs"
  ],
  [
   "https://www.youtube.com/watch?v=eOmQbJljnqE",
   "How to make BUN BO HUE - Vietnamese Spicy Beef Noodle Soup",
   "Helen's Recipes (Vietnamese Food)"
  ]
 ],
 "thit-kho": [
  [
   "https://www.sbs.com.au/food/the-cook-up-with-adam-liaw/recipe/vietnamese-thit-kho-braised-pork-belly/rbbzl2hcv",
   "Vietnamese thit kho (braised pork belly) recipe",
   "SBS Food"
  ],
  [
   "https://www.youtube.com/watch?v=KNAQCwmCsL8",
   "Caramelized Pork and Eggs (Thit Kho Tau)",
   "Helen's Recipes (Vietnamese Food)"
  ]
 ],
 "canh-chua": [
  [
   "https://www.saveur.com/article/Recipes/Classic-Sour-Fish-Soup/",
   "Canh Chua Cá (Sour Fish Soup)",
   "Saveur"
  ],
  [
   "https://www.youtube.com/watch?v=vO81lQvYodI",
   "Canh Chua Cá - Vietnamese Sweet & Sour Fish Soup",
   "Helen's Recipes (Vietnamese Food)"
  ]
 ],
 "bo-luc-lac": [
  [
   "https://thewoksoflife.com/shaking-beef-recipe-vietnamese-bo-luc-lac/",
   "Bò Lúc Lắc (Shaking Beef Recipe)",
   "The Woks of Life"
  ],
  [
   "https://www.youtube.com/watch?v=VNYIjrRYm60",
   "Vietnamese Shaking Beef - Bò lúc lắc",
   "Helen's Recipes (Vietnamese Food)"
  ]
 ],
 "ca-ri-ga": [
  [
   "https://greatcurryrecipes.net/2025/07/15/vietnamese-chicken-curry/",
   "Vietnamese Chicken Curry",
   "The Curry Guy"
  ],
  [
   "https://www.youtube.com/watch?v=e567LE4GPK0",
   "Vietnamese Chicken Curry Recipe - CÀ RI GÀ",
   "Helen's Recipes (Vietnamese Food)"
  ]
 ],
 "che-chuoi": [
  [
   "https://www.hungryhuy.com/vietnamese-banana-coconut-tapioca-dessert-che-chuoi/",
   "Vietnamese Banana, Coconut & Tapioca Dessert (Chè Chuối)",
   "Hungry Huy"
  ],
  [
   "https://www.youtube.com/watch?v=zMYZCY6-9Ek",
   "Che chuoi - Banana with coconut milk and tapioca pearls dessert",
   "Helen's Recipes (Vietnamese Food)"
  ]
 ]
};
