/* English version. P = products (id|name|description), M = menu, T = caterer cards (in order), U = interface (French=>English). */
const EN = (() => {
  const P = `nuoc-mam|Fish sauce|The base of Vietnamese cooking. Dilute with lime, sugar, garlic and chilli for nems and bo bún.
tamari|Soy sauce|For marinades, stir-fries and fried eggs on rice.
hoisin|Hoisin sauce|Thick, sweet and salty. Served beside phở and fresh rolls.
piment|Chilli garlic sauce|Lifts a bánh mì, a broth or fried rice. Start small.
satay|Lemongrass chilli oil|Chilli and lemongrass slowly cooked in oil. One spoon is enough for a bowl of bún.
tamarin|Tamarind paste|The tang in southern sweet and sour soups.
farine-riz|Rice flour|For crispy bánh xèo pancakes and steamed dumplings.
farine-gluant|Glutinous rice flour|For coconut balls and soft desserts.
tapioca|Tapioca starch|Thickens sauces and gives doughs their stretch.
lait-coco|Coconut milk|For curries, rice pudding and desserts.
epices-pho|Phở spice mix|Star anise, cinnamon, cardamom, coriander. Toast before adding to the broth.
badiane|Whole star anise|The star of phở. One or two per litre of broth.
cannelle|Cinnamon sticks|Warm and sweet, for broths and bò kho.
poivre|Black pepper|Grind at the last moment over a bò lúc lắc.
cinq-epices|Five-spice|For glazing pork and duck.
curcuma|Ground turmeric|The colour of bánh xèo and central Vietnamese marinades.
nouilles-pho|Flat rice noodles|For phở and stir-fried noodles. Soak for 20 minutes.
vermicelles|Rice vermicelli|The base of bo bún, bún chả and fresh rolls.
vermicelles-soja|Glass noodles|Clear and firm, in nem filling or soup.
galettes|Round rice paper|Dip in water for fresh rolls, fry for nems.
galettes-sesame|Sesame rice crackers|Grill until they puff up, to serve with salads.
riz-jasmin|Jasmine rice|Long and fragrant, the everyday rice.
riz-gluant|Sticky rice|Steamed for xôi, savoury or sweet.
riz-brise|Broken rice|The rice of Saigon's cơm tấm, with grilled pork and egg.
bonbon-coco|Coconut caramels|A Mekong delta sweet, wrapped in rice paper.
gingembre|Candied ginger|Spicy then sweet, with hot tea.
chocolat|70% dark chocolate|Vietnamese cocoa with red fruit and spice notes.
perles|Tapioca pearls|To make bubble tea at home.
cacahuetes|Peanut sesame brittle|Thin and crunchy. Contains peanuts and sesame.
chips-banane|Banana chips|Dried and crisp, for drinks or a snack.
cafe|Ground coffee|Dark roast, for the phin filter with condensed milk.
phin|Single-cup coffee filter|Set it on the cup, pour the water, wait for the drip.
lait-concentre|Sweetened condensed milk|Essential for cà phê sữa đá.
the-lotus|Lotus green tea|Green tea scented with lotus flower, a Hanoi speciality.
the-jasmin|Jasmine green tea|Light and floral, hot or iced.
eau-coco|Coconut water|Drink it very cold.
basilic|Thai basil|Aniseed flavour, torn over phở at the table.
coriandre|Coriander|Leaves and stems, for bánh mì and soups.
citronnelle|Fresh lemongrass|Crushed in a broth or chopped in a marinade.
tofu|Firm tofu|Brown in the pan, then glaze with soy sauce.
germes|Bean sprouts|Raw and crunchy in bo bún, or flash-fried.
banh-bao|Steamed buns|Soft dough, reheat in a steamer.
coffret-pho|Phở box|Flat noodles, phở spices, hoisin sauce, chilli sauce and fish sauce.
coffret-nems|Nem box|Rice paper, glass noodles, fish sauce and black pepper.
coffret-cafe|Saigon coffee box|Ground coffee, phin filter and sweetened condensed milk.
coffret-the|Tea and sweets box|Lotus tea, jasmine tea, candied ginger and coconut caramels.
nuoc-cham|Ready-made nem sauce|Diluted fish sauce, sweet and lemony, for dipping nems.
huitre|Oyster sauce|Thick and salty, for stir-fried greens.
soja-epaisse|Thick soy sauce|Gives caramelised pork its colour.
mam-tom|Fermented shrimp paste|Very strong, the sauce for Hanoi's bún đậu.
vinaigre|Rice vinegar|For pickles and cold sauces.
huile-sesame|Sesame oil|A few drops at the end of cooking.
oignons-frits|Fried onions|The crunch on bo bún, xôi and soups.
do-chua|Carrot and daikon pickles|The tang in a bánh mì, ready to use.
ail-vinaigre|Pickled garlic and chilli|Put it on the table with phở.
muoi-tom|Chilli shrimp salt|For green fruit, mango and pineapple.
sucre-palme|Palm sugar|Caramel notes, for marinades and desserts.
cacahuetes-grillees|Crushed roasted peanuts|Sprinkle on boons and salads. Contains peanuts.
champignons|Dried wood ear mushrooms|Soak for nem filling.
shiitake|Dried shiitake mushrooms|For broths and slow-cooked dishes.
farine-banh-xeo|Crispy pancake mix|Rice flour and turmeric. Add water and coconut milk.
farine-banh-bao|Steamed bun mix|To make bánh bao at home.
cardamome|Black cardamom|Smoky, the signature of northern phở broth.
citronnelle-seche|Dried lemongrass|For marinades when fresh is not available.
curry|Curry powder|For chicken curry with coconut milk.
riz-st25|ST25 fragrant rice|A Vietnamese long-grain variety with a distinct aroma.
riz-complet|Red wholegrain rice|Nutty flavour, longer cooking.
riz-noir|Black sticky rice|For coconut rice pudding and desserts.
mi-trung|Egg noodles|For stir-fried noodles and wonton soup.
hu-tieu|Thin rice noodles|For the clear southern soup with pork and shrimp.
banh-canh|Thick noodles|Round and springy, in soup.
mi-goi|Instant phở noodles|Ready in three minutes.
galettes-carrees|Square rice paper|Easy to roll, for small nems.
liseron|Water spinach|Stir-fry fast with plenty of garlic.
pak-choi|Pak choi|Steamed or stir-fried, with a drizzle of oyster sauce.
chou-chinois|Chinese cabbage|Sweet in soup, crunchy in salad.
daikon|White radish|For pickles and broths.
taro|Taro|Melting in nems, soups and desserts.
melon-amer|Bitter melon|Stuffed and simmered in soup. Bitter, as the name says.
gombo|Okra|In the sweet and sour soup canh chua.
aubergine|Long aubergine|Grilled, with spring onion oil.
patate-douce|Sweet potato|Roasted, steamed or fried.
gingembre-frais|Fresh ginger|Char it before adding to phở.
echalote|Shallots|The base of frying and marinades.
piment-frais|Fresh chillies|Small and hot. Serve on the side.
mangue|Mango|Ripe for dessert, green in salad.
dragon|Dragon fruit|Fresh and mild, cut in cubes.
litchi|Lychees|In season, eat well chilled.
longane|Longans|A lychee cousin, more musky.
ramboutan|Rambutans|A hairy shell, juicy flesh.
mangoustan|Mangosteens|White flesh, sweet and tangy.
pomelo|Pomelo|In salad with shrimp and herbs.
citron-vert|Limes|For every sauce, every bowl, every iced tea.
passion|Passion fruit|Very fragrant, in juice or on yoghurt.
papaye-verte|Green papaya|Grated in salad with peanuts and dried beef.
coco-frais|Drinking coconut|Pierce, drink, then eat the flesh.
perilla|Perilla|Green and purple leaves, with bún chả.
rau-ram|Vietnamese coriander|Peppery, with chicken salad.
ngo-gai|Sawtooth coriander|The scent of southern phở.
menthe|Mint|In fresh rolls and boons.
ciboule|Spring onion|Chopped over everything, or melted in hot oil.
dau-hu-chien|Fried tofu|Ready to simmer with tomato and spring onion.
lait-soja|Soy milk|Plain, cold or warm.
nems-surgeles|Nems to fry|Frozen, fry without thawing.
ha-cao|Steamed shrimp dumplings|Ten minutes in the steamer.
durian|Durian|Frozen flesh, very strong aroma.
robusta|Robusta coffee beans|Bold and low in acidity, the taste of Vietnamese coffee.
arabica|Đà Lạt arabica coffee|Softer and more floral, for espresso or filter.
cafe-instant|Instant milk coffee|Coffee, milk and sugar. Just add hot water.
artichaut|Artichoke infusion|A Đà Lạt speciality, slightly sweet.
oolong|Oolong tea|Between green and black, round in the mouth.
gingembre-the|Ginger infusion|Spicy, drink it hot.
canne|Sugar cane juice|Served iced with a squeeze of lime.
fruits-seches|Mixed dried fruit|Jackfruit, banana, taro and sweet potato.
mangue-sechee|Dried mango|Soft, nothing to prepare.
ramen-sari|Ramen Sari, Ottogi|Plain noodles with no seasoning, for hotpots and broths.
ramen-bogojang|Bogojang|Thick Korean-style noodles.
ramen-shin-bol|Shin Big Bowl, Nongshim|The big spicy Korean bowl, just add boiling water.
ramen-mama-tomyum|Mama Tom Yum|Hot and sour Thai noodles.
ramen-jin-tuong|Jin black soy sauce, Ottogi|Noodles to toss in black soy sauce.
ramen-mama-creme|Mama creamy Tom Yum|The creamy version of tom yum.
ramen-koreno|Koreno Jumbo, Thai soup|Large size, hot and sour broth.
ramen-mama-porc|Mama pork|Mild pork-flavoured broth.
ramen-lau-thai|Lẩu Thái shrimp|Inspired by Thai hotpot, shrimp flavour.
ramen-chajang|Koreno Chajang|Korean noodles in black sauce.
ramen-jin-jjajang|Jin Jjajang, Ottogi|Smooth black sauce, to toss.
ramen-fromage|Cheese ramen, Ottogi|Melting cheese-flavoured noodles.
ramen-carbo|Buldak Carbo, Samyang|Very spicy chicken, softened with a creamy sauce.
ramen-bac-kinh|Beijing black sauce, Ottogi|Noodles in black bean sauce.
ramen-de-nhat|Đệ Nhất|Vietnamese noodles in broth.
ramen-mama-noir|Mama rich broth|Thai noodles in a rich broth.
ramen-jin-cay|Jin spicy, Ottogi|The hot Korean ramen.
ramen-yeul|Yeul spicy bowl, Ottogi|Ready-to-pour bowl, nicely hot.
ramen-chapagetti|Olive oil Chapagetti, Nongshim|Black sauce and olive oil, to toss.
bio-riz|Organic jasmine rice|Long and fragrant, for every day.
bio-vermicelles|Organic rice vermicelli|For boons and fresh rolls.
bio-coco|Organic coconut milk|For curries and desserts.
bio-tamari|Organic gluten-free tamari|Soy sauce without wheat.
bio-huile|Organic sesame oil|A few drops at the end of cooking.
bio-curcuma|Organic ground turmeric|For marinades and bánh xèo.
bio-tofu|Organic firm tofu|Brown it in the pan.
bio-gingembre|Organic ginger|For broths and infusions.
bio-citronnelle|Organic lemongrass|For chicken marinades.
bio-cafe|Organic ground coffee|For the phin filter.
bio-the|Organic green tea|Light, hot or iced.
bio-chocolat|Organic 70% dark chocolate|Intense cocoa.
galettes-soc-trang|Flaky mung bean cake|A Sóc Trăng speciality.`;
  const M = `jour-0|Dish of the day|Changes every day, as Mama feels inspired.
entrees-0|3 vegan nems|Organic tofu, organic vegetables, rice vermicelli, mushrooms, hand-rolled and fried.
entrees-1|3 pork nems|Organic minced pork, organic carrots, vermicelli, wood ear mushrooms, nuoc mam sauce. Fresh chilli on request.
boons-0|Boon Dalat, white and smoked organic tofu|Vermicelli, 2 vegan nems with organic tofu and no egg, vegetables, organic smoked tofu, herbs, peanuts.
boons-1|Boon Saigon, crispy organic pork|Vermicelli, crispy roast pork (organic or free-range), 2 homemade organic pork nems, vegetables, herbs, peanuts, nuoc mam.
boons-2|Boon Hoi An, lemongrass chicken|Vermicelli, marinated chicken (organic or free-range), 2 homemade organic pork nems, vegetables, herbs, peanuts, nuoc mam.
boons-3|Boon Hanoi, free-range Galician beef|Vermicelli, marinated Galician beef, 2 homemade organic pork nems, vegetables, herbs, peanuts, nuoc mam.
banhmi-0|Bánh mì Dalat, vegetarian|Label rouge half baguette, organic smoked tofu, fresh vegetables, house sauce.
banhmi-1|Bánh mì Hoi An, chicken|Label rouge baguette, marinated organic chicken, fresh vegetables, house sauce.
banhmi-2|Bánh mì Saigon, pork|Hot sandwich, crispy-skin roast pork, fresh vegetables, traditional sauce.
banhmi-3|Bánh mì Hanoi, beef|Hot sandwich, marinated free-range Galician beef, fresh vegetables, house sauce.
coms-0|Cơm Saigon, organic pork|Organic glazed pork, organic white rice, soy sauce.
coms-1|Cơm Hoi An, organic chicken|Marinated chicken (organic or free-range), organic white rice, organic soy sauce.
coms-2|Cơm Dalat, organic smoked tofu|Organic tofu, organic white rice, house sauce.
coms-3|Cơm Hanoi, free-range Galician beef|Marinated Galician beef, organic white rice.
desserts-0|Mama Yuzu|Yuzu and lychee cheesecake.
desserts-1|Mama Mango Coco|Tapioca pearls in coconut milk, mango coulis.
boissons-0|Montcalm mineral water|50 cl.
boissons-1|Vals sparkling water|50 cl.
boissons-2|Unfiltered apple juice|Organic, 25 cl.
boissons-3|Grape juice|Organic, 25 cl.
boissons-4|Pineapple juice|Organic, 25 cl.
boissons-5|Mango passion smoothie|Organic, 25 cl.
boissons-6|Mango coconut smoothie|Organic, 25 cl.
boissons-7|Pineapple ginger smoothie|Organic, 25 cl.
boissons-8|Super detox kombucha|Ginger, lemon and matcha. Organic, 33 cl.
boissons-9|Lemon kombucha|Organic, 33 cl.
boissons-10|Mint kombucha|Mint from Grasse. Organic, 33 cl.
boissons-11|Ginger beer kombucha|Organic, 33 cl.
boissons-12|Fizz cola|Organic, 33 cl.
boissons-13|Ginger ale|Organic, 33 cl.
boissons-14|Old-style lemonade|Organic, 33 cl.
boissons-15|Lychee raspberry nectar|33 cl.
boissons-16|Bacho IPA beer|Craft, 33 cl.
boissons-17|Bacho Yuma amber beer|Craft, 33 cl.
boissons-18|Bacho blond lager|Craft, 33 cl.
aussi-0|Phở|Broth made on site and simmered for several hours.
aussi-1|Fresh salad|From this price. Vegetables and herbs, organic olive oil, gluten-free tamari, lemon. With smoked tofu, chicken, beef or crispy pork.
aussi-2|Cơm Baie Halong|Beef simmered bò kho style, tender carrots, fragrant rice.
aussi-3|Mama Riz Coco|Coconut rice pudding, mango caramel, caramelised almonds.
aussi-4|Bubble tea|Black tea, tapioca pearls, a touch of milk.
aussi-5|Virgin Mojito|Fresh mint, lime, sparkling water.
aussi-6|Virgin Sunrise|Fresh orange juice, grenadine, crushed ice.`;
  const T = `Boon Hanoi|Marinated beef, nems, vermicelli, herbs
Cơm Saigon|Glazed pork, white rice, raw vegetables
Boon Saigon|Crispy pork, nems, vermicelli, herbs
Pâté chaud|Vietnamese puff pastry
Mama Mango Coco|Tapioca pearls, coconut, mango
Phở bò|Homemade broth and beef
Cơm Sadec|Rice and chicken
Cơm Baie Halong|Slow-cooked beef, carrots, rice
Pork nems|Three hand-rolled nems
Boon Dalat|White and smoked tofu, vermicelli
Bánh mì Dalat|Smoked tofu, fresh vegetables
Boon Hoi An|Lemongrass chicken, nems, vermicelli
Bánh mì Hoi An|Marinated chicken, fresh vegetables
Bánh mì Saigon|Crispy roast pork
Bánh mì Hanoi|Marinated beef, fresh vegetables
Nems in a cone|To eat on the go
Boon Hanoi to go|Marinated beef, nems, peanuts
Boon Saigon to go|Crispy pork, herbs, peanuts
Stir-fried noodles|Noodles, peanuts, lime
Marinated chicken|Grilled and fragrant
Phở|Broth, beef and fresh herbs
Oven-fresh pâtés chauds|The daily batch
Mama Yuzu|Yuzu and lychee cheesecake
Good Morning Saigon|Pâté chaud and iced coffee
Hello Bánh mì|Bánh mì, pâté chaud and a drink
Iced Vietnamese coffee|Vietnamese coffee and ice
Iced drinks|Kombucha iced tea €4.90, coffee latte €5.50, coffee €4.50
Mocktails|Virgin Mojito €6.50, Virgin Sunrise €5
Artisan ice cream|Ice creams and sorbets
Frozen fruit sorbets|Orange, lemon or coconut
Cocktails|Aperol or elderflower Spritz
Bacho beers|Craft, 33 cl`;
  const U = `Aller au contenu=>Skip to content
Ma boutique=>My shop
Je suis à=>I am in
Du mardi au samedi, 11h30 à 15h30 et 17h30 à 21h=>Tuesday to Saturday, 11:30am to 3:30pm and 5:30pm to 9pm
Du lundi au vendredi, 9h à 17h=>Monday to Friday, 9am to 5pm
Menu=>Menu
Rechercher=>Search
Rechercher un produit=>Search for a product
Téléphone=>Phone
Panier=>Basket
Traiteur Gourmet=>Gourmet caterer
Ticket Resto Menu=>Meal voucher menu
Idées de Recettes=>Recipe Ideas
À Sophia Antipolis=>In Sophia Antipolis
Menus Équipe=>Team Menus
menu équipe=>team menu
Pour 4, 6, 8 ou 10 personnes, chacun choisit sa formule=>For 4, 6, 8 or 10 people, everyone picks a set lunch
Les quatre formules pour 4, 6, 8 ou 10 personnes. Chacun choisit la sienne.=>The four set lunches for 4, 6, 8 or 10 people. Everyone picks their own.
Composer l’équipe=>Build the team order
Nous sommes=>We are
Équipe complète=>Team complete
Voir le plat=>See the dish
Plat précédent=>Previous dish
Plat suivant=>Next dish
Les 5 Rouleaux du Port + bière blonde 33 cl=>Five Harbour Rolls + 33 cl lager
De gauche à droite, chaque rouleau de printemps est coupé en deux et servi avec sa sauce : crevettes, citronnelle et menthe (nuoc-mâm au citron vert) · crabe et mangue verte (sauce au tamarin) · langouste et avocat (aïoli au gingembre et au citron vert) · poulpe et concombre (sauce aux herbes et au citron vert) · saumon fumé et aneth (mayonnaise au piment). La planche est accompagnée d’une bière blonde bien fraîche, 33 cl.=>From left to right, each fresh roll is cut in half and served with its own sauce: prawn, lemongrass and mint (lime nuoc mam) · crab and green mango (tamarind sauce) · spiny lobster and avocado (ginger-lime aioli) · octopus and cucumber (herb-lime sauce) · smoked salmon and dill (chilli mayonnaise). Served with an ice-cold 33 cl lager.
Menu Gourmet=>Gourmet Menu
Nos best sellers=>Our best sellers
À la carte=>Full menu
Menu Ticket Resto=>Ticket Resto menu
Commander pour mon équipe=>Order for my team
Phở et plus=>Phở and more
Boons, bánh mì, phở, nems : toute la carte=>Boons, bánh mì, phở, spring rolls: the full menu
(ouverture 02/2027)=>(opening 02/2027)
Les 5 Rouleaux du Port + bière blonde=>Five Harbour Rolls + lager
Cinq rouleaux entiers à partager, coupés en deux, avec leurs sauces : crevettes, citronnelle et menthe (nuoc-mâm au citron vert) · crabe et mangue verte (sauce au tamarin) · langouste et avocat (aïoli au gingembre et citron vert) · poulpe et concombre (sauce aux herbes et citron vert) · saumon fumé et aneth (mayonnaise au piment). Avec une bière blonde 33 cl.=>Five whole rolls to share, cut in half, each with its sauce: prawn, lemongrass and mint (lime nuoc mam) · crab and green mango (tamarind sauce) · spiny lobster and avocado (ginger-lime aioli) · octopus and cucumber (herb-lime sauce) · smoked salmon and dill (chilli mayonnaise). With a 33 cl lager.
Planches et formules=>Platters and set menus
Planche Escale pour deux=>Port of Call Platter for Two
Planche Saïgon–Antibes pour deux=>Saigon–Antibes Platter for Two
Salade de papaye pour quatre=>Papaya Salad for Four
4 nems au porc, 2 rouleaux frais au tofu et 1 mini bánh mì coupé en deux.=>4 pork spring rolls, 2 tofu fresh rolls and 1 mini bánh mì cut in half.
4 nems au porc, 2 rouleaux frais aux crevettes et 1 petite salade de crevettes.=>4 pork spring rolls, 2 prawn fresh rolls and 1 small prawn salad.
Salade de papaye verte aux crevettes, à la langouste et au crabe, herbes fraîches, cacahuètes et échalotes frites.=>Green papaya salad with prawns, spiny lobster and crab, fresh herbs, peanuts and fried shallots.
6 nems au porc et 2 mini-salades aux crevettes ou au poulpe.=>6 pork spring rolls and 2 mini prawn or octopus salads.
35,00 € par personne, sur précommande : grande salade de papaye aux crevettes, langouste et crabe, herbes fraîches et vinaigrette citronnelle-citron vert · 20 nems assortis au porc et aux crevettes · 10 rouleaux frais crevettes-crabe, coupés en deux · 5 mini bánh mì au porc laqué, coupés en deux · 10 huîtres sur glace.=>€35.00 per person, pre-order only: large papaya salad with prawns, spiny lobster and crab, fresh herbs and lemongrass-lime dressing · 20 assorted pork and prawn spring rolls · 10 prawn-crab fresh rolls, halved · 5 mini lacquered pork bánh mì, halved · 10 oysters on ice.
Grand Apéro, pour 10 personnes=>Grand Aperitif, for 10 people
Grand Apéro Croisière pour 10=>Grand Cruise Aperitif for 10
Le plateau pour 10 personnes, soit 24,90 € par personne, sur précommande : grande salade vietnamienne aux crevettes, à la langouste et au crabe, avec mangue verte, herbes fraîches et vinaigrette citronnelle-citron vert · 20 nems assortis au porc et aux crevettes · 10 rouleaux frais crevettes-crabe, coupés en deux · 5 mini bánh mì au porc laqué, coupés en deux · 10 huîtres sur glace.=>The platter for 10 people, €24.90 per person, pre-order only: large Vietnamese salad with prawns, spiny lobster and crab, green mango, fresh herbs and lemongrass-lime dressing · 20 assorted pork and prawn spring rolls · 10 prawn-crab fresh rolls, halved · 5 mini lacquered pork bánh mì, halved · 10 oysters on ice.
Photos d’illustration. Les menus Événements en mer sont des idées à composer avec la boutique.=>Illustration photos. The Events at sea menus are ideas to put together with the shop.
Rejoindre MamaBoon=>Join MamaBoon
MamaBoon recrute=>MamaBoon is hiring
Antibes, poste saisonnier=>Antibes, seasonal job
Joindre mon CV (PDF ou Word, 5 Mo maximum, facultatif)=>Attach my CV (PDF or Word, 5 MB max, optional)
Votre candidature part depuis votre messagerie vers job@mamaboon.fr. Si vous joignez un CV, il est déposé sur notre serveur, visible seulement par l’équipe MamaBoon, et effacé au bout de 6 mois.=>Your application is sent from your own mailbox to job@mamaboon.fr. If you attach a CV, it is stored on our server, visible only to the MamaBoon team, and deleted after 6 months.
Nous recrutons=>We are hiring
Devenir franchisé=>Become a franchisee
Ouvrir un MamaBoon=>Open a MamaBoon
Ouvrez votre MamaBoon, à votre façon=>Open your MamaBoon, your way
Ouvrez votre MamaBoon, à Votre Façon, avec la Richesse de votre Région=>Open your MamaBoon, your way, with the riches of your region
Une carte vietnamienne qui a fait ses preuves. Des producteurs de votre région. Un MamaBoon qui ressemble à votre ville.=>A proven Vietnamese menu. Producers from your region. A MamaBoon that looks like your town.
Imaginez un restaurant où l’on revient pour les nems maison, le bánh mì au porc laqué ou le phở, et où l’on découvre au fil des saisons vos spécialités. Avec MamaBoon, vous partez d’une carte déjà exploitée à Antibes et Sophia Antipolis. Vous la faites vivre avec les produits, les artisans et les habitudes de votre région.=>Picture a restaurant people come back to for the homemade nems, the lacquered pork bánh mì or the phở, and where they discover your specialities season after season. With MamaBoon, you start from a menu already served in Antibes and Sophia Antipolis, and bring it to life with the produce, craftspeople and habits of your region.
Des recettes signatures et la liberté de créer=>Signature recipes and the freedom to create
Les Boons, bánh mì, nems et phở donnent à chaque MamaBoon son identité. À partir de cette carte commune, vous pouvez créer un plat du jour, choisir vos fournisseurs locaux et proposer des spécialités qui ont du sens chez vous. Près d’un port, imaginez une salade de papaye verte avec l’arrivage du jour. Dans un quartier de bureaux, créez des menus à partager pour les entreprises voisines.=>Boons, bánh mì, nems and phở give every MamaBoon its identity. From this shared menu, you can create a dish of the day, choose your local suppliers and offer specialities that make sense where you are. Near a harbour, picture a green papaya salad with the day’s catch. In an office district, create sharing menus for the companies next door.
Une enseigne reconnue, trois activités à développer=>A recognised brand, three businesses to grow
MamaBoon figure dans le Guide régional Gault&Millau PACA Corse 2024–2025. Selon votre emplacement et votre clientèle, votre projet peut s’appuyer sur le traiteur vietnamien, les menus d’entreprise et l’épicerie asiatique Boon Market.=>MamaBoon is listed in the Gault&Millau PACA Corse 2024–2025 regional guide. Depending on your location and customers, your project can build on Vietnamese catering, company menus and the Boon Market Asian grocery.
Présentez-nous votre projet=>Tell us about your project
Le programme de franchise est en préparation. Parlez-nous de votre ville, de votre parcours et du MamaBoon que vous aimeriez y ouvrir. Nous vous recontacterons pour échanger avec vous et vous présenter les conditions du programme.=>The franchise programme is being prepared. Tell us about your town, your background and the MamaBoon you would like to open there. We will get back to you to talk it through and present the programme’s conditions.
Quels produits, producteurs ou spécialités de votre région aimeriez-vous faire découvrir dans votre MamaBoon ?=>Which products, producers or specialities from your region would you like to showcase in your MamaBoon?
Présenter mon projet=>Present my project
Candidature=>Apply
Ouvrez votre MamaBoon=>Open your MamaBoon
MamaBoon Antibes cherche son futur franchisé !=>MamaBoon Antibes is looking for its future franchisee!
Opportunité Franchise=>Franchise Opportunity
MamaBoon Sophia Antipolis cherche son futur franchisé !=>MamaBoon Sophia Antipolis is looking for its future franchisee!
Sophia Antipolis cherche son futur franchisé !=>Sophia Antipolis is looking for its future franchisee!
🌿 MamaBoon Sophia Antipolis cherche son futur franchisé !=>🌿 MamaBoon Sophia Antipolis is looking for its future franchisee!
Reprenez une boutique en activité, avec la cuisine centrale MamaBoon sur place.=>Take over a trading shop, with the MamaBoon central kitchen on site.
Devenez franchisé MamaBoon et reprenez notre boutique de Sophia Antipolis=>Become a MamaBoon franchisee and take over our Sophia Antipolis shop
Ce que vous reprenez=>What you take over
Une enseigne à la réputation déjà établie=>A brand with an established reputation
Reprenez un restaurant déjà rentable depuis 3 ans et la première boutique MamaBoon, là où tout a commencé.=>Take over a restaurant that has been profitable for 3 years, the very first MamaBoon shop, where it all began.
Découvrir la reprise=>Discover the takeover
C’est au cœur du Vieil Antibes que l’histoire de MamaBoon a commencé.=>The MamaBoon story began in the heart of Old Antibes.
C’est ici que nous avons accueilli nos premiers clients, fait évoluer notre carte et construit l’esprit de la maison. Après trois ans d’activité, notre première boutique a fait ses preuves et garde une place particulière dans notre histoire.=>This is where we welcomed our first customers, shaped our menu and built the spirit of the house. After three years of trading, our first shop has proved itself and keeps a special place in our story.
Aujourd’hui, MamaBoon se développe. Nous cherchons=>Today, MamaBoon is growing. We are looking for
la personne ou l’équipe qui reprendra notre premier succès en franchise=>the person or team who will take over our first success as a franchise
C’est ici, notre page blanche, que nous avons construit, rénové, installé notre équipement, décoré, accueilli nos premiers clients, fait évoluer notre carte et construit l’esprit de la maison. Après trois ans d’activité, d’erreurs et de leçons apprises, notre première boutique a fait ses preuves et garde une place particulière dans notre histoire.=>This was our blank page: here we built, renovated, installed our equipment, decorated, welcomed our first customers, shaped our menu and built the spirit of the house. After three years of trading, mistakes and lessons learned, our first shop has proved itself and keeps a special place in our story.
, avec toute notre expérience et nos erreurs passées transformées en succès, pour continuer son histoire et le faire grandir en y apportant leurs talents, leur personnalité et leur passion. Nous souhaitons le confier à des gens qui aiment accueillir, qui ont envie de s’investir dans la vie du quartier et qui sauront faire grandir MamaBoon Antibes… à leur façon. Chaque MamaBoon aura la personnalité de son patron bienveillant.=>, with all our experience and past mistakes turned into success, to continue its story and help it grow with their talents, personality and passion. We would like to hand it to people who love welcoming guests, who want to get involved in the life of the neighbourhood and who will grow MamaBoon Antibes… in their own way. Every MamaBoon will have the personality of its caring owner.
, pour le développer et le faire grandir en y apportant leurs talents, leur personnalité et leur passion. Nous souhaitons le confier à des gens qui aiment accueillir, qui ont envie de s’investir dans la vie du quartier et qui sauront faire grandir MamaBoon Antibes… à leur façon. Chaque MamaBoon aura la personnalité de son patron bienveillant.=>, to develop it and help it grow with their talents, personality and passion. We would like to hand it to people who love welcoming guests, who want to get involved in the life of the neighbourhood and who will grow MamaBoon Antibes… in their own way. Every MamaBoon will have the personality of its caring owner.
la personne ou l’équipe qui reprendra cette première boutique en franchise=>the person or team who will take over this first shop as a franchise
. Nous souhaitons la confier à des gens qui aiment accueillir, qui ont envie de s’investir dans la vie du quartier et qui sauront faire grandir MamaBoon Antibes à leur façon.=>. We would like to hand it to people who love welcoming guests, who want to get involved in the life of the neighbourhood and who will grow MamaBoon Antibes in their own way.
Une boutique en activité, une réputation déjà établie=>A trading shop with an established reputation
Une clientèle et des ventes déjà établies.=>An established customer base and sales.
Vous reprenez une boutique qui génère du chiffre d’affaires, avec=>You take over a shop that generates revenue, with
trois ans d’historique de ventes=>three years of sales history
pour comprendre l’activité, sa saisonnalité et préparer votre prévisionnel.=>to understand the business and its seasonality and to prepare your forecast.
Une adresse référencée par Gault&Millau.=>An address listed by Gault&Millau.
Le macaron affiché sur notre site met en valeur cette reconnaissance. MamaBoon Antibes bénéficie aussi d’une note de=>The badge shown on our site highlights this recognition. MamaBoon Antibes also has a rating of
4,7 sur 5 sur Google, avec environ 1 000 avis=>4.7 out of 5 on Google, with about 1,000 reviews
Une communauté Instagram développée depuis quatre ans.=>An Instagram community built over four years.
Vous bénéficiez de la visibilité de l’enseigne et d’un canal déjà établi pour présenter vos nouveautés, vos offres et vos événements.=>You benefit from the brand's visibility and an established channel to present your new dishes, offers and events.
Voir le compte Instagram MamaBoon=>See the MamaBoon Instagram account
Une excellente réputation sur Google.=>An excellent reputation on Google.
Une excellente réputation sur Google=>An excellent reputation on Google
, avec=>, with
plus de 1 000 avis et une note supérieure à 4,7 sur 5=>more than 1,000 reviews and a rating above 4.7 out of 5
MamaBoon Antibes réunit=>MamaBoon Antibes has
plus de 1 000 avis Google, avec une note supérieure à 4,7 sur 5=>more than 1,000 Google reviews, rated above 4.7 out of 5
. Une confiance déjà acquise auprès des habitués du quartier comme des visiteurs de passage, qui vous accompagne dès le premier jour.=>. Trust already earned with neighbourhood regulars and passing visitors alike, with you from day one.
Le macaron affiché sur notre site met en valeur cette reconnaissance.=>The badge shown on our site highlights this recognition.
Plus de 1 000 avis Google=>More than 1,000 Google reviews
993 avis Google=>993 Google reviews
Découvrir le Menu Croisière=>Discover the Cruise Menu
Le Menu Croisière, une nouvelle source de chiffre d’affaires à développer.=>The Cruise Menu, a new source of revenue to develop.
Le Menu Croisière,=>The Cruise Menu.
pour le goût et la qualité de notre Menu.=>for the taste and quality of our Menu.
Vous bénéficiez de l’enseigne et du savoir-faire de MamaBoon, de menus éprouvés, d’une logistique déjà en place, de l’approvisionnement de vos plats depuis notre cuisine centrale et d’un accompagnement à la reprise et durant toute la franchise, pour faire grandir les revenus de votre MamaBoon, car=>You benefit from the MamaBoon brand and know-how, proven menus, logistics already in place, your dishes supplied from our central kitchen and support with the takeover and throughout the franchise, to grow your MamaBoon’s revenue, because
Pensée pour les plaisanciers, les équipages et les groupes en escale à Antibes, cette offre de=>Designed for boaters, crews and groups stopping over in Antibes, this offer of
planches apéritives vietnamiennes et de box à partager sur précommande=>Vietnamese aperitif platters and sharing boxes on pre-order
ouvre la possibilité de capter des commandes de groupe pour les apéritifs et les repas à bord.=>opens the way to group orders for aperitifs and meals on board.
Lors d’un échange confidentiel, nous vous présenterons=>In a confidential meeting, we will show you
le chiffre d’affaires mensuel et annuel, le nombre de commandes, le panier moyen, le coût des produits et les principales charges=>the monthly and annual revenue, the number of orders, the average basket, the cost of goods and the main expenses
, dont le loyer et le personnel. Vous pourrez ainsi évaluer l’activité actuelle et chiffrer le potentiel du Menu Croisière dans votre prévisionnel.=>, including rent and staff. You can then assess the current business and put a figure on the Cruise Menu's potential in your forecast.
En résumé, vous reprenez un commerce qui a fait ses preuves=>In short, you are taking over a proven business
, avec une clientèle, trois ans de chiffre d’affaires, une reconnaissance par Gault&Millau et une présence en ligne déjà établie. Le=>, with customers, three years of revenue, recognition from Gault&Millau and an established online presence. The
vous donne une piste concrète pour développer les ventes auprès des yachts et de la clientèle du port d’Antibes.=>gives you a concrete way to grow sales with yachts and customers of the port of Antibes.
Devenez franchisé MamaBoon et reprenez notre première boutique à Antibes=>Become a MamaBoon franchisee and take over our first shop in Antibes
C’est au cœur du Vieil Antibes que l’histoire de MamaBoon a commencé. C’est ici que nous avons accueilli nos premiers clients, fait évoluer notre carte et construit l’esprit de la maison. Trois ans plus tard, cette première boutique a fait ses preuves et garde une place particulière dans notre histoire.=>The MamaBoon story began in the heart of Old Antibes. This is where we welcomed our first customers, shaped our menu and built the spirit of the house. Three years on, this first shop has proved itself and keeps a special place in our story.
Aujourd’hui, MamaBoon se développe. Nous cherchons la personne ou l’équipe qui reprendra notre première boutique en franchise. Nous aimerions la confier à des gens qui aiment accueillir, qui ont envie de s’investir dans la vie du quartier et qui sauront faire grandir MamaBoon Antibes à leur façon.=>Today, MamaBoon is growing. We are looking for the person or team who will take over our first shop as a franchise. We would like to hand it to people who love welcoming guests, who want to get involved in the life of the neighbourhood and who will grow MamaBoon Antibes in their own way.
Une boutique en activité, avec un nouveau relais de croissance=>A trading shop, with a new source of growth
Une clientèle déjà établie.=>An established customer base.
Vous reprenez une boutique qui génère déjà du chiffre d’affaires, avec une carte connue de ses clients et une offre sur place et à emporter.=>You take over a shop that already generates revenue, with a menu its customers know and an eat-in and takeaway offer.
Trois ans d’historique de chiffre d’affaires.=>Three years of revenue history.
Les ventes réelles vous permettent d’évaluer la reprise, de comprendre la saisonnalité et de bâtir votre prévisionnel.=>Actual sales let you value the takeover, understand the seasonality and build your forecast.
Une organisation en place.=>An organisation in place.
Vous bénéficiez de l’enseigne MamaBoon, de l’approvisionnement depuis notre cuisine centrale à Sophia Antipolis et d’un accompagnement à la reprise et durant toute la franchise, pour faire grandir les revenus de votre MamaBoon, car=>You benefit from the MamaBoon brand, supplies from our central kitchen in Sophia Antipolis and support with the takeover and throughout the franchise, to grow your MamaBoon’s revenue, because
votre succès, c’est notre succès ! 🤝🚀=>your success is our success! 🤝🚀
Le Menu Croisière, une nouvelle source de revenus prêt à lancer !=>The Cruise Menu, a new source of revenue ready to launch!
Pensée pour les plaisanciers, les équipages et les groupes en escale à Antibes, cette offre de planches apéritives vietnamiennes et de box à partager sur précommande permet de viser des commandes de groupe pour les apéritifs et les repas à bord.=>Designed for boaters, crews and groups stopping over in Antibes, this offer of Vietnamese aperitif platters and sharing boxes on pre-order lets you target group orders for aperitifs and meals on board.
Les chiffres à regarder avant de vous lancer=>The figures to look at before you start
Lors d’un échange confidentiel, nous vous présenterons le chiffre d’affaires mensuel et annuel, le nombre de commandes, le panier moyen, le coût des produits et les principales charges, dont le loyer et le personnel. Vous pourrez ainsi évaluer l’activité actuelle et chiffrer le potentiel du Menu Croisière dans votre prévisionnel.=>In a confidential meeting, we will show you the monthly and annual revenue, the number of orders, the average basket, the cost of goods and the main expenses, including rent and staff. You can then assess the current business and put a figure on the Cruise Menu's potential in your forecast.
Envie de reprendre l’adresse où tout a commencé ?=>Fancy taking over the place where it all began?
Envoyez-nous un message privé avec quelques mots sur votre parcours et votre projet. Nous vous présenterons la boutique et les conditions de reprise.=>Send us a private message with a few words about your background and your project. We will show you the shop and the takeover terms.
Franchise MamaBoon=>MamaBoon franchise
Nous recrutons aussi=>We are hiring too
Envie d’ouvrir votre propre MamaBoon ?=>Want to open your own MamaBoon?
Nous livrons à votre bateau=>We deliver to your boat
· Bientôt à Antibes=>· Coming soon to Antibes
Le bateau se balance doucement, le soleil descend sur Antibes et la mer prend des reflets d’or. On trinque sur le pont, on se passe le plat de nems encore chauds, et personne n’a envie de regarder l’heure.=>The boat rocks gently, the sun sets over Antibes and the sea turns gold. Glasses clink on deck, a plate of still-warm nems goes round, and nobody wants to check the time.
C’est pour ces soirs-là qu’on a imaginé le Menu Croisière MamaBoon. Des rouleaux frais aux crevettes et au crabe, une salade de papaye verte préparée au gré de l’arrivage, et de quoi prolonger l’apéro jusqu’à la dernière lueur.=>That is the evening the MamaBoon Cruise Menu was made for. Fresh prawn and crab rolls, a green papaya salad made with the day’s catch, and enough to stretch the aperitif until the last light.
Bientôt à emporter à la boutique ou livré à bord de votre bateau.=>Soon to take away from the shop or delivered on board your boat.
Me prévenir à l’ouverture des réservations=>Let me know when bookings open
D’ici 6 mois=>Within 6 months
D’ici 12 mois=>Within 12 months
D’ici 18 mois=>Within 18 months
Postuler=>Apply
Ma candidature=>My application
Ma candidature franchise=>My franchise application
Candidature spontanée=>Open application
Copier ma candidature=>Copy my application
Cuisiner, servir, vendre, livrer à bord ou ouvrir votre propre MamaBoon : choisissez votre façon de nous rejoindre.=>Cook, serve, sell, deliver on board or open your own MamaBoon: choose how you join us.
Annonces d’exemple : postes, contrats et dates seront confirmés par MamaBoon.=>Example posts: roles, contracts and dates will be confirmed by MamaBoon.
Cuisinier ou cuisinière=>Cook
Équipier ou équipière de restauration=>Restaurant crew member
Vendeur ou vendeuse Boon Market=>Boon Market sales assistant
Livreur ou livreuse Menu Croisière=>Cruise Menu delivery rider
Bases MamaBoon, nems, bouillons et sauces maison, en cuisine centrale.=>MamaBoon bases, spring rolls, broths and homemade sauces in the central kitchen.
Accueil, service, préparation des Boons et bánh mì, encaissement.=>Welcoming, service, making Boons and bánh mì, till.
Mise en rayon, conseil et caisse pour l’ouverture de l’épicerie en février 2027.=>Shelving, advice and till for the grocery opening in February 2027.
Livraison des Menus Croisière à bord, aux ports d’Antibes et de Juan-les-Pins.=>Delivering Cruise Menus on board, in the ports of Antibes and Juan-les-Pins.
Antibes, en saison=>Antibes, in season
Disponible à partir du=>Available from
Lien vers votre CV ou LinkedIn (facultatif)=>Link to your CV or LinkedIn (optional)
Quelques mots sur vous=>A few words about you
Prénom et nom=>First and last name
Ville ou zone visée=>Target city or area
Apport personnel=>Personal contribution
Expérience=>Experience
Ouverture souhaitée=>Desired opening
Votre projet=>Your project
Vous voulez porter la cuisine vietnamienne de MamaBoon dans votre ville ? Le programme de franchise est en préparation : présentez-vous, nous vous recontactons avec les conditions.=>Want to bring MamaBoon’s Vietnamese cooking to your city? The franchise programme is being prepared: introduce yourself and we will get back to you with the terms.
Une table reconnue=>A recognised table
MamaBoon est au guide régional Gault&Millau PACA Corse 2024-2025.=>MamaBoon is in the Gault&Millau PACA Corse 2024-2025 regional guide.
Des recettes maison=>Homemade recipes
Boons, bánh mì, nems et phở préparés à partir des bases MamaBoon.=>Boons, bánh mì, spring rolls and phở made from MamaBoon bases.
Trois métiers=>Three businesses
Traiteur, menus d’entreprise et épicerie asiatique Boon Market.=>Caterer, business menus and the Boon Market Asian grocery.
Moins de 50 000 €=>Under €50,000
50 000 à 100 000 €=>€50,000 to €100,000
100 000 à 200 000 €=>€100,000 to €200,000
Plus de 200 000 €=>Over €200,000
Restauration=>Restaurants
Commerce=>Retail
Autre secteur=>Other sector
Première création=>First business
Dans l’année=>Within a year
D’ici 2 ans=>Within 2 years
Plus tard=>Later
Candidature copiée=>Application copied
Votre messagerie s’ouvre=>Your e-mail app is opening
Événements en mer=>Events at sea
Photos et dessins d’illustration. Les menus Événements en mer sont des idées à composer avec la boutique.=>Illustration photos and drawings. The Events at sea menus are ideas to put together with the shop.
Baptême du Bateau=>Boat Christening
Table du Capitaine=>Captain’s Table
Escale Baie d’Halong=>Ha Long Bay Stopover
Coffret Régate=>Regatta Box
Brise du Couchant=>Sunset Breezer
Retour au Pont=>Back to Deck
Pour 10 à 20 invités : champagne pour le baptême, Tapas de Langouste, nems aux crevettes, rouleaux de printemps et Mousse Coco Mangue pour trinquer au nouveau nom.=>For 10 to 20 guests: champagne for the christening, spiny lobster tapas, prawn spring rolls, fresh rolls and coconut mango mousse to toast the new name.
L’apéro du coucher de soleil : Saïgon Mules et Virgin Mules, Planche Croisière aux crevettes, chips de crevette et citron vert. Servi à l’heure dorée.=>The sunset aperitif: Saigon Mules and Virgin Mules, prawn sharing platter, prawn crackers and lime. Served at golden hour.
Le retour de navigation : Bò bún Croisière, bánh mì Saïgon, nems maison et bières artisanales bien fraîches pour l’équipage affamé.=>Back from sailing: Cruise Bò bún, Saigon bánh mì, homemade spring rolls and ice-cold craft beers for a hungry crew.
Une box étanche par équipier, prête avant le départ : bánh mì, rouleau de printemps, fruit frais et eau de coco. Se mange d’une main, barre dans l’autre.=>One watertight box per crew member, ready before the start: bánh mì, fresh roll, fresh fruit and coconut water. Eat with one hand, helm in the other.
Le dîner au mouillage : Salade Fraîcheur aux crevettes, phở bò ou Cơm Saïgon, Mousse Coco Mangue et vin blanc de Provence.=>Dinner at anchor: fresh prawn salad, beef phở or Cơm Saigon, coconut mango mousse and Provence white wine.
Le voyage au Vietnam sans quitter le port : nems, gỏi cuốn, Boon Hanoï, Cơm Baie d’Halong et café glacé vietnamien.=>A trip to Vietnam without leaving the port: spring rolls, gỏi cuốn, Boon Hanoi, Cơm Ha Long Bay and Vietnamese iced coffee.
Vermicelles, bœuf mariné à la citronnelle, nems coupés, crudités, herbes fraîches, cacahuètes et échalotes frites.=>Rice vermicelli, lemongrass beef, sliced spring rolls, raw vegetables, fresh herbs, peanuts and fried shallots.
Bò bún Croisière=>Cruise Bò bún
Prix et provenance à l’ardoise.=>Price and origin on the board.
L’épicerie asiatique MamaBoon : découvrez déjà les produits, rayon par rayon.=>The MamaBoon Asian grocery: browse the products now, aisle by aisle.
Photos d’illustration.=>Illustration photos.
Menus pour quatre, avec champagne=>Sets for four, with champagne
Set Crevettes & Coriandre pour quatre=>Prawn & Coriander Set for four
Tapas de Langouste pour quatre=>Spiny Lobster Tapas for four
Salade de crevettes à la coriandre et tapas MamaBoon à partager, avec une bouteille de champagne.=>Prawn and coriander salad with MamaBoon tapas to share, with a bottle of champagne.
Tapas de langouste et Salade Fraîcheur à partager, avec une bouteille de champagne. Sur réservation.=>Spiny lobster tapas and fresh salad to share, with a bottle of champagne. On reservation.
Prix sur demande=>Price on request
Haute Saison=>High season
Disponible Haute saison=>Available in high season
Disponible Printemps – Été=>Available spring – summer
De mai à septembre=>May to September
Appelez-nous pour vos commandes hors saison=>Call us for off-season orders
Contactez-nous pour vos commandes hors saison=>Contact us for off-season orders
Menu Team=>Team Menu
Voir le port d’Antibes en direct (webcam)=>See the port of Antibes live (webcam)
Port Vauban en direct · plein écran=>Port Vauban live · full screen
Février 2027=>February 2027
Cocktails=>Cocktails
Sophia prépare les bases MamaBoon. Antibes ajoute l’arrivage du jour au moment de servir.=>Sophia prepares the MamaBoon bases. Antibes adds the day's catch when serving.
La planche et 2 Saïgon Mules.=>The platter and 2 Saigon Mules.
La planche et 2 Virgin Saïgon Mules.=>The platter and 2 Virgin Saigon Mules.
6 nems maison au porc et 2 mini Salades Fraîcheur aux crevettes ou au poulpe, selon l’arrivage.=>6 home-made pork nems and 2 mini fresh salads with prawns or octopus, depending on the catch.
Vermicelles, légumes, herbes, cacahuètes, 2 nems au porc et l’arrivage du jour.=>Vermicelli, vegetables, herbs, peanuts, 2 pork nems and the day's catch.
3 Planches Croisière à emporter, sauces à part. Sur précommande.=>3 Cruise Sharing Platters to take away, sauces on the side. Pre-order only.
3 huîtres, selon l’arrivage=>3 oysters, depending on the catch
Langouste, sur réservation=>Spiny lobster, on reservation
Prix et provenance à l’ardoise, donnés par la boutique.=>Price and origin on the board, given by the shop.
À l’ardoise=>On the board
Apéro Croisière pour deux=>Cruise Aperitif for two
Apéro Croisière pour deux, sans alcool=>Cruise Aperitif for two, alcohol-free
Planche Croisière pour deux=>Cruise Sharing Platter for two
Boon du Port=>Harbour Noodle Bowl
Coffret Yacht pour six=>Yacht Box for six
La Planche Croisière avec 2 Saïgon Mules.=>The Cruise Sharing Platter with 2 Saigon Mules.
La Planche Croisière avec 2 Virgin Saïgon Mules.=>The Cruise Sharing Platter with 2 Virgin Saigon Mules.
6 nems maison au porc, 2 mini Salades Fraîcheur aux crevettes ou au poulpe selon l’arrivage, citron vert, sauces à part.=>6 home-made pork nems, 2 mini fresh salads with prawns or octopus depending on the catch, lime, sauces on the side.
Vermicelles, légumes, herbes, cacahuètes, 2 nems maison au porc et le produit de la mer de l’arrivage.=>Vermicelli, vegetables, herbs, peanuts, 2 home-made pork nems and the seafood of the day's catch.
Trois Planches Croisière avec l’arrivage, en boîtes fermées, sauces à part. Sur précommande.=>Three Cruise Sharing Platters with the day's catch, in closed boxes, sauces on the side. Pre-order only.
Saïgon Mule=>Saigon Mule
Virgin Saïgon Mule=>Virgin Saigon Mule
Vodka, ginger beer et citron vert.=>Vodka, ginger beer and lime.
Ginger beer sans alcool, citron vert et concombre.=>Alcohol-free ginger beer, lime and cucumber.
En supplément, selon l’arrivage=>Extras, depending on the catch
Trois huîtres ouvertes à la commande, si le service le permet=>Three oysters opened to order, when service allows
Langouste cuite et portionnée, sur réservation, avec la Salade Fraîcheur=>Cooked, portioned spiny lobster, on reservation, with the fresh salad
Prix selon l’arrivage, donné par la boutique.=>Price depending on the catch, given by the shop.
Bientôt à Antibes : les plats MamaBoon, dressés avec l’arrivage du port, livrés à bord de votre bateau ou prêts à emporter. Préparez déjà votre pré-demande, la boutique vous répond pour la première date.=>Coming soon to Antibes: MamaBoon dishes finished with the catch of the port, delivered on board your boat or ready to take away. Send your pre-request now, the shop will reply for the first date.
Les plats MamaBoon, dressés avec l’arrivage du port, livrés à bord dans les ports d’Antibes ou prêts à emporter. Choisissez, la boutique d’Antibes confirme.=>MamaBoon dishes finished with the catch of the port, delivered on board in Antibes ports or ready to take away. Choose, the Antibes shop confirms.
Les plats MamaBoon dressés avec l’arrivage du port, livrés à bord à Antibes=>MamaBoon dishes finished with the catch of the port, delivered on board in Antibes
Prix TTC. La livraison au port, le minimum de commande, l’heure et les allergènes sont confirmés par la boutique ; la commande est ferme après sa réponse. Votre demande part de votre messagerie : ce site n’en garde rien.=>Prices include VAT. Delivery to the port, minimum order, time and allergens are confirmed by the shop; the order is firm after its reply. Your request is sent from your own e-mail: this site keeps nothing.
Antibes uniquement=>Antibes only
Bientôt à Antibes : les plats MamaBoon livrés à bord de votre bateau ou prêts à emporter, préparés par la boutique d’Antibes. Préparez déjà votre pré-demande, la boutique vous répond pour la première date.=>Coming soon to Antibes: MamaBoon dishes delivered on board your boat or ready to take away, prepared by the Antibes shop. Send your pre-request now, the shop will reply for the first date.
Les plats MamaBoon pour l’équipage et les invités, livrés à bord dans les ports d’Antibes ou prêts à emporter. Choisissez, la boutique d’Antibes confirme.=>MamaBoon dishes for the crew and guests, delivered on board in Antibes ports or ready to take away. Choose, the Antibes shop confirms.
Port Gallice, Juan-les-Pins (Antibes)=>Port Gallice, Juan-les-Pins (Antibes)
Autre port d’Antibes=>Another port in Antibes
Les plats MamaBoon livrés à bord, dans les ports d’Antibes=>MamaBoon dishes delivered on board, in Antibes ports
Menu Croisière, Antibes=>Cruise Menu, Antibes
Bientôt à Antibes et Juan-les-Pins : les plats MamaBoon livrés à bord de votre bateau ou prêts à emporter. Préparez déjà votre pré-demande, la boutique vous répond pour la première date.=>Coming soon to Antibes and Juan-les-Pins: MamaBoon dishes delivered on board your boat or ready to take away. Send your pre-request now, the shop will reply for the first date.
Préparer ma pré-demande=>Prepare my pre-request
Bientôt : livré à bord=>Coming soon: delivered on board
Les plats MamaBoon livrés à bord, à Antibes et Juan-les-Pins=>MamaBoon dishes delivered on board, in Antibes and Juan-les-Pins
Boutique d’Antibes=>Antibes shop
Formules et carte=>Set lunches and menu
Prix de la carte=>Menu prices
Découvrir le Menu Croisière=>Discover the Cruise Menu
Menu Croisière=>Cruise Menu
Yacht Party, pour 6 personnes=>Yacht Party, for 6 people
Yacht Party pour six=>Yacht Party for Six
Tout pour faire la fête à six : 1 bouteille de champagne, 6 cocktails Saïgon Mule ou Virgin, 2 Planches Croisière, Les 5 Rouleaux du Port, salade de papaye aux crevettes, nems maison et glaces artisanales.=>Everything for a party of six: 1 bottle of champagne, 6 Saigon Mule or Virgin cocktails, 2 Harbour Sharing Platters, the 5 Harbour Rolls, prawn papaya salad, homemade spring rolls and artisan ice cream.
Livré à bord=>Delivered on board
Antibes · Juan-les-Pins=>Antibes · Juan-les-Pins
Les plats MamaBoon pour l’équipage et les invités, livrés à bord ou prêts à emporter. Choisissez, la boutique confirme.=>MamaBoon dishes for the crew and guests, delivered on board or ready to take away. Choose, the shop confirms.
Formules=>Set lunches
Personnes à bord=>People on board
Livraison à bord=>Delivery on board
Retrait à la boutique d’Antibes=>Pick up at the Antibes shop
Port=>Port
Port Vauban, Antibes=>Port Vauban, Antibes
Port Gallice, Juan-les-Pins=>Port Gallice, Juan-les-Pins
Autre port proche=>Another nearby port
Nom du port=>Port name
Nom du bateau=>Boat name
Quai, ponton ou place (facultatif)=>Quay, pontoon or berth (optional)
Votre nom=>Your name
Téléphone ou WhatsApp=>Phone or WhatsApp
Message : allergies, préférences (facultatif)=>Message: allergies, preferences (optional)
Appeler la boutique d’Antibes=>Call the Antibes shop
Voir le port sur Google Maps=>See the port on Google Maps
Voir la boutique sur Google Maps=>See the shop on Google Maps
Prix de la carte, TTC. La livraison au port, le minimum de commande, l’heure et les allergènes sont confirmés par la boutique ; la commande est ferme après sa réponse. Votre demande part de votre messagerie : ce site n’en garde rien.=>Menu prices, VAT included. Delivery to the port, minimum order, time and allergens are confirmed by the shop; the order is firm after its reply. Your request is sent from your own e-mail: this site keeps nothing.
Choisissez au moins un plat.=>Choose at least one dish.
Indiquez le nombre de personnes.=>Enter the number of people.
Indiquez le nom du port.=>Enter the port name.
Indiquez le nom du bateau.=>Enter the boat name.
Indiquez votre nom.=>Enter your name.
Indiquez un e-mail ou un téléphone.=>Enter an e-mail or a phone number.
Nos plats=>Our dishes
Menu Business=>Business Menu
Voir toutes nos boutiques=>See all our shops
Entrées en plus=>Extra starters
Desserts en plus=>Extra desserts
Une boisson, une entrée et un dessert par personne au maximum=>One drink, one starter and one dessert per person at most
Menu équipe : une boisson, une entrée et un dessert par personne au maximum.=>Team menu: one drink, one starter and one dessert per person at most.
Calculer mon menu équipe=>Team menu calculator
Indiquez le nombre de personnes et le budget par personne : nous listons les menus équipe possibles, le total ne dépasse jamais votre budget.=>Enter the number of people and the budget per person: we list the team menus that fit, the total never goes over your budget.
Choisissez, ou touchez Auto : nous composons le menu. Chacun reçoit le même menu ; pour panacher, utilisez la liste ci-dessous.=>Choose, or tap Auto: we build the menu. Everyone gets the same menu; to mix, use the list below.
Formule=>Set lunch
Boisson en plus=>Extra drink
Choisir une formule=>Choose a set lunch
Sans boisson en plus=>No extra drink
Budget par personne :=>Budget per person:
Remise équipe :=>Team discount:
aucune=>none
, boisson de la formule comprise.=>, the set lunch drink included.
Boisson de la formule comprise.=>The set lunch drink is included.
Aucun menu équipe dans ce budget.=>No team menu fits this budget.
Boissons en plus=>Extra drinks
Une par personne au maximum=>One per person at most
Eau comprise=>Water included
Thé glacé compris=>Iced tea included
1 boisson=>1 drink
1 repas=>1 meal
Boissons du menu équipe : une par personne au maximum.=>Team menu drinks: one per person at most.
4 à 10 personnes=>4 to 10 people
Retirer les menus équipe=>Remove the team menus
Les menus équipe se commandent pour 4, 6, 8 ou 10 personnes.=>Team menus are for 4, 6, 8 or 10 people.
Petit midi=>Small lunch
Reprenez une boutique en activité, avec la cuisine centrale MamaBoon sur place, des menus Entreprise ciblés pour 2 750 entreprises et 46 000 clients potentiels de la Technopole Sophia Antipolis.=>Take over a shop already trading, with the MamaBoon central kitchen on site, and Business menus aimed at the 2,750 companies and 46,000 potential customers of the Sophia Antipolis technology park.
Formules du midi=>Lunch formulas
Midi Cơm Hanoï bœuf · 4 à 10 personnes=>Hanoi beef Cơm lunch · 4 to 10 people
Chercher une radio=>Search a radio
Un écosystème riche d’entreprises=>A rich business ecosystem
Travailler à Sophia Antipolis=>Working in Sophia Antipolis
entreprises=>companies
Voir les entreprises sur la carte officielle ↗=>See the companies on the official map ↗
Emplois=>Jobs
Entreprises=>Companies
Nationalités=>Nationalities
Écoles de premier cycle (Alpes-Maritimes)=>Primary schools (Alpes-Maritimes)
Nouveaux logements d’ici fin 2025=>New homes by the end of 2025
Carte et chiffres : sophia-antipolis.fr · fond de carte © contributeurs OpenStreetMap=>Map and figures: sophia-antipolis.fr · base map © OpenStreetMap contributors
Bánh bao porc, salade croquante=>Pork bánh bao, crunchy salad
Bánh bao porc, salade croquante et thé glacé maison=>Pork bánh bao, crunchy salad and home-made iced tea
Midi Bánh mì=>Bánh mì lunch
Midi Cơm=>Cơm lunch
Formules du midi, moins de 25 €=>Lunch formulas under €25
Menus plat et boisson=>Main and drink menus
Plat=>Main
Entrée=>Starter
Dessert=>Dessert
Boisson=>Drink
Midi Boon Saïgon=>Boon Saigon lunch
Boon signature au porc croustillant et eau=>Signature boon with crispy pork, and water
Dalat tofu=>Dalat tofu
Hoï An poulet=>Hoi An chicken
Saïgon porc=>Saigon pork
Hanoï bœuf=>Hanoi beef
À emporter=>Takeaway
Livraison rapide=>Fast delivery
Entreprise (facultatif)=>Company (optional)
Radio à bord=>Onboard radio
La radio passe par votre connexion, directement depuis la station.=>The radio streams over your own connection, straight from the station.
Touchez ▶ pour écouter=>Tap ▶ to listen
Chercher une radio…=>Search a radio…
Chargement…=>Loading…
Connexion…=>Connecting…
En direct=>Live
En pause=>Paused
Cette radio ne répond pas, choisissez-en une autre.=>This station is not answering, pick another one.
Aucune radio trouvée=>No station found
Liste des radios indisponible=>Station list unavailable
Radios indisponibles pour le moment=>Radios unavailable for now
Paiement en ligne par carte (CB, Visa, Mastercard) : bientôt=>Online card payment (CB, Visa, Mastercard): coming soon
Livraison=>Delivery
CycloSophia, à vélo-cargo=>CycloSophia, by cargo bike
Réunions, formations et déjeuners d’équipe livrés sur la technopole de Sophia Antipolis, sur précommande. Organisez la livraison directement avec CycloSophia :=>Meetings, training days and team lunches delivered across the Sophia Antipolis technology park, pre-ordered. Arrange the delivery directly with CycloSophia:
Coursier sur demande (Uber Direct)=>Courier on request (Uber Direct)
Commandez ci-dessous en retrait, puis appelez la boutique pour être livré par coursier : frais selon votre adresse.=>Order below for pick-up, then call the shop to have it delivered by courier: the fee depends on your address.
Appeler la boutique=>Call the shop
📍 Où nous trouver (Google Maps)=>📍 Find us (Google Maps)
🚲 CycloSophia=>🚲 CycloSophia
🛵 Coursier sur demande=>🛵 Courier on request
Adresse (facultatif)=>Address (optional)
À vos côtés pour faire grandir vos Revenus=>By your side to grow your revenue
Le Menu Croisière pour le port d’Antibes.=>The Cruise Menu for the port of Antibes.
Pensée pour les plaisanciers, les équipages et les groupes en escale à Antibes, cette offre de planches apéritives vietnamiennes et de box à partager sur précommande ouvre la possibilité de capter des commandes de groupe pour les apéritifs et les repas à bord.=>Designed for yachtsmen, crews and groups stopping over in Antibes, this offer of Vietnamese aperitif boards and sharing boxes, pre-ordered, opens the way to group orders for aperitifs and meals on board.
Tous les plats=>All dishes
Votre Style=>Your style
Sandwichs (bánh mì)=>Sandwiches (bánh mì)
Riz (cơm)=>Rice (cơm)
Salades=>Salads
Végétarien=>Vegetarian
Sans porc=>No pork
Prix croissant=>Price: low to high
Prix décroissant=>Price: high to low
Type de plat=>Type of dish
Trier=>Sort
Aucune salade pour l’instant.=>No salad for now.
Aucun plat avec ce filtre.=>No dish with this filter.
Midi Boon=>Boon lunch
Boon au choix et eau=>Boon of your choice and water
🛵 Livraison rapide=>🛵 Fast delivery
Le midi rapide=>The quick lunch
Mama Mango Coco avec une formule=>Mama Mango Coco with a set lunch
au-dessus de votre budget=>over your budget
Autres menus tout prêts=>More ready-made menus
Bánh mì Hanoï et eau=>Bánh mì Hanoi and water
Spécialités=>Specialities
Le Cơm Hoï An se choisit dans « Composer mon repas ».=>Cơm Hoi An can be chosen in “Build my meal”.
Phở : appelez la boutique pour connaître sa disponibilité, son prix et ses allergènes.=>Phở: call the shop for availability, price and allergens.
À Sophia Antipolis, la carte et les prix peuvent différer : ils sont confirmés par la boutique.=>In Sophia Antipolis the menu and prices may differ: the shop confirms them.
Déjeuner d’équipe=>Team lunch
Trois choix, un seul contact pour la commande et la facture.=>Three choices, one contact for the order and the invoice.
HT par personne=>excl. VAT per person
Poulet Hoï An=>Hoi An chicken
Porc Saïgon=>Saigon pork
Tofu Dalat=>Dalat tofu
Jour=>Day
Heure souhaitée=>Preferred time
Réception=>Pick-up or delivery
Retrait à la boutique=>Pick up at the shop
Adresse de livraison=>Delivery address
Entreprise=>Company
Contact (commande et facture)=>Contact (order and invoice)
Adresse de facturation (facultatif)=>Billing address (optional)
Le prix de la livraison est indiqué par la boutique avant de valider la commande.=>The shop gives you the delivery price before you confirm the order.
Préparer ma demande=>Prepare my request
Copier ma demande=>Copy my request
Appeler Sophia Antipolis=>Call Sophia Antipolis
Commande à passer au plus tard la veille, du lundi au vendredi. La boutique confirme le créneau, la composition et les allergènes ; la commande est ferme après sa réponse. Votre demande part de votre messagerie : ce site n’en garde rien.=>Order by the day before at the latest, Monday to Friday. The shop confirms the time slot, the contents and the allergens; the order is firm after its reply. Your request is sent from your own e-mail: this site keeps nothing.
Pour une très grande commande, appelez la boutique.=>For a very large order, call the shop.
Choisissez un jour à partir de demain.=>Choose a day from tomorrow.
La boutique de Sophia Antipolis est ouverte du lundi au vendredi.=>The Sophia Antipolis shop is open Monday to Friday.
Choisissez une heure.=>Choose a time.
Indiquez l’adresse de livraison.=>Enter the delivery address.
Indiquez votre entreprise et un contact.=>Enter your company and a contact.
E-mail invalide.=>Invalid e-mail.
Téléphone invalide.=>Invalid phone number.
Votre messagerie s’ouvre : envoyez l’e-mail.=>Your e-mail app opens: send the message.
Demande copiée=>Request copied
La copie est bloquée par le navigateur.=>Your browser blocked the copy.
Plat du jour=>Dish of the day
Entrées=>Starters
Desserts=>Desserts
Boissons=>Drinks
Aussi chez MamaBoon=>Also at MamaBoon
Composer mon repas=>Build my meal
Culture=>Culture
Épicerie salée=>Pantry
Sauces=>Sauces
Condiments=>Condiments
Aides à la cuisine=>Cooking essentials
Épices et aromates=>Spices and herbs
Riz et nouilles=>Rice & noodles
Riz=>Rice
Nouilles et vermicelles=>Noodles and vermicelli
Galettes de riz=>Rice paper
Fruits et légumes=>Fruit & veg
Légumes=>Vegetables
Fruits=>Fruit
Herbes fraîches=>Fresh herbs
Frais et surgelés=>Chilled & frozen
Tofu et soja=>Tofu and soy
Surgelés=>Frozen
Cafés et thés=>Coffee & tea
Café=>Coffee
Thé=>Tea
Boissons fraîches=>Cold drinks
Épicerie sucrée=>Sweet treats
Confiseries=>Sweets
Chocolat et pâtisserie=>Chocolate and baking
À grignoter=>Snacks
Coffrets=>Gift boxes
À cuisiner=>To cook
À offrir=>To give
Le Meilleur du Vietnam et de la France dans votre assiette.=>The best of Vietnam and France on your plate.
Donnez votre avis=>Give us your feedback
Saison 2027=>2027 season
Votre avis compte=>Your feedback matters
Dites-nous ce qui vous a plu, ce que nous pouvons améliorer, et les plats ou idées que vous aimeriez.=>Tell us what you liked, what we can do better, and the dishes or ideas you would like.
Votre note (facultatif)=>Your rating (optional)
Un plat que vous aimeriez voir chez nous=>A dish you would like us to make
Une idée pour le site ou la boutique=>An idea for the website or the shop
Vous pouvez me répondre à cette adresse=>You may reply to me at this address
Donnez une note, ou écrivez-nous un message, un plat ou une idée.=>Give a rating, or write us a message, a dish or an idea.
Indiquez votre e-mail pour que nous puissions vous répondre.=>Enter your email so we can reply.
Le site internet=>The website
Votre message=>Your message
Prénom (facultatif)=>First name (optional)
E-mail (facultatif, pour vous répondre)=>Email (optional, so we can reply)
Votre avis reste privé : seule l’équipe MamaBoon le lit.=>Your feedback stays private: only the MamaBoon team reads it.
Envoyer mon avis=>Send my feedback
Choisissez une note de 1 à 5 étoiles.=>Choose a rating from 1 to 5 stars.
Merci pour votre avis !=>Thank you for your feedback!
Toute l’équipe MamaBoon le lira.=>The whole MamaBoon team will read it.
Vous pouvez aussi le partager sur Google :=>You can also share it on Google:
MamaBoon Antibes sur Google=>MamaBoon Antibes on Google
MamaBoon Sophia Antipolis sur Google=>MamaBoon Sophia Antipolis on Google
1 sur 5=>1 out of 5
2 sur 5=>2 out of 5
3 sur 5=>3 out of 5
4 sur 5=>4 out of 5
5 sur 5=>5 out of 5
Le marché=>The market
La maison=>The house
Notre histoire=>Our story
Notre Histoire=>Our story
Mon compte=>My account
Accès membre=>Member access
Bonus membre=>Member bonus
Se connecter ou créer votre compte=>Sign in or create your account
pour bénéficier de réductions pour nos membres !=>to enjoy discounts for our members!
Créer mon compte=>Create my account
Créez votre compte pour bénéficier de réductions pour nos membres !=>Create your account to enjoy discounts for our members!
Menu Ticket Restos=>Meal voucher menus
Des menus pour vos titres-restaurant, jusqu’à 25 €=>Menus for your French meal vouchers, up to €25
Nos boutiques=>Our shops
Nous suivre=>Follow us
Informations=>Information
Mentions légales=>Legal notice
Conditions de vente=>Terms of sale
Confidentialité=>Privacy
© 2026 SAS MamaBoon.=>© 2026 SAS MamaBoon.
© 2026 SAS MamaBoon. La vente en ligne de l’épicerie ouvre bientôt.=>© 2026 SAS MamaBoon. Online grocery sales open soon.
Faire mon marché=>Shop the market
Voir la carte=>See the menu
Les rayons du marché=>Market aisles
Pour remplir le placard=>Fill the cupboard
Toute l’épicerie=>The whole grocery
Commander chez MamaBoon Traiteur=>Order from MamaBoon Traiteur
Le bo bún, à la maison=>Bo bún at home
Vermicelles froids, bœuf saisi à la citronnelle, herbes et germes croquants. Ajoutez votre viande ou un tofu : le reste est dans ce panier.=>Cold vermicelli, lemongrass beef, herbs and crunchy sprouts. Add your meat or tofu: the rest is in this basket.
Coffrets à cuisiner et à offrir=>Boxes to cook and to give
Né vietnamien, grandi en France=>Born Vietnamese, raised in France
Un avion Air France sur le tarmac, sur une photo ancienne=>An Air France plane on the tarmac, in an old photo
Dzien et Nga préparent les vermicelles maison=>Dzien and Nga making the vermicelli by hand
Dzien et Yann au Vietnam, au bord de l’eau=>Dzien and Yann in Vietnam, by the water
Nems croustillants MamaBoon=>Crispy MamaBoon nems
Isabelle, Dzien, Yann et David à table=>Isabelle, Dzien, Yann and David at the table
Le port d’Antibes=>The port of Antibes
Légumes frais et bol MamaBoon face au vieil Antibes=>Fresh vegetables and a MamaBoon bowl facing old Antibes
Phở aux herbes fraîches=>Phở with fresh herbs
Salade, radis et jeunes pousses de saison=>Salad, radishes and young seasonal shoots
MamaBoon est né de l’histoire de Dzien Frédéric Nguyen Tran, vietnamien de naissance et français de cœur : une cuisine qui préserve l’âme des recettes familiales et célèbre les produits frais de la Côte d’Azur.=>MamaBoon was born from the story of Dzien Frédéric Nguyen Tran, Vietnamese by birth and French at heart: cooking that keeps the soul of family recipes and celebrates fresh produce from the Côte d’Azur.
Lire notre histoire=>Read our story
Deux adresses sur la Côte d’Azur=>Two addresses on the Côte d’Azur
Ajouter=>Add
Bientôt=>Soon
Catalogue en préparation : références et prix à confirmer avant l’ouverture de la vente en ligne.=>Catalogue in preparation: products and prices to be confirmed before online sales open.
Accueil=>Home
Épicerie=>Grocery
Rayons=>Aisles
Tout voir=>See all
Filtrer=>Filter
Végétal uniquement=>Plant-based only
Prix maximum=>Maximum price
Trier par=>Sort by
notre choix=>our choice
prix croissant=>lowest price
prix décroissant=>highest price
nom=>name
Aucun produit ne correspond. Essayez un mot plus court, élargissez le prix ou=>No product matches. Try a shorter word, widen the price or
voyez toute l’épicerie=>see the whole grocery
Ce produit n’existe plus=>This product no longer exists
Voir toute l’épicerie=>See the whole grocery
Quantité=>Quantity
Ajouter au panier=>Add to basket
Retrait=>Pickup
Boutique=>Shop
Ingrédients et allergènes=>Ingredients and allergens
Voir l’étiquette du produit ou demander en boutique=>See the product label or ask in the shop
Dans le même rayon=>In the same aisle
Ajouté au panier.=>Added to basket.
Voir le panier=>See basket
Commander=>Order
Voir les menus=>See the menus
Commander par téléphone=>Order by phone
Commander en ligne=>Order online
Prix en boutique=>Price in the shop
Indisponible en ligne=>Unavailable online
végé=>veggie
La carte MamaBoon Traiteur=>The MamaBoon Traiteur menu
Produits bio, labellisés et frais dès que possible, cuisinés sur place. Prix de la carte en ligne d’Antibes, relevés le 29 novembre 2026. La carte peut varier d’une boutique à l’autre. Allergènes indicatifs, à confirmer en boutique.=>Organic, certified and fresh produce whenever possible, cooked on site. Prices from the Antibes online menu, read on 29 November 2026. The menu may vary between shops. Allergens are indicative, please confirm in the shop.
Choisissez, voyez le total et les allergènes, puis passez commande en ligne.=>Choose, see the total and allergens, then order online.
Entrée=>Starter
Plat=>Main
Dessert=>Dessert
Boisson=>Drink
Personnes=>People
Sans entrée=>No starter
Choisir un plat=>Choose a main
Sans dessert=>No dessert
Sans boisson=>No drink
Allergènes :=>Allergens:
aucun indiqué sur la carte, à confirmer en boutique=>none listed on the menu, please confirm in the shop
J’ai 18 ans ou plus. La vente d’alcool est interdite aux mineurs : une pièce d’identité peut être demandée.=>I am 18 or over. Alcohol is not sold to minors: proof of age may be asked for.
Interdit aux moins de 18 ans. L’abus d’alcool est dangereux pour la santé, à consommer avec modération.=>Not for sale to under-18s. Alcohol abuse is dangerous for your health, drink in moderation.
Origine de la viande : à demander en boutique=>Origin of the meat: please ask the shop
Origine de la viande :=>Origin of the meat:
L’abus d’alcool est dangereux pour la santé, à consommer avec modération.=>Alcohol abuse is dangerous for your health, drink in moderation.
Ces plats ne figurent pas sur la carte en ligne d’Antibes. Appelez la boutique pour connaître leur disponibilité, leur prix et leurs allergènes.=>These dishes are not on the Antibes online menu. Call the shop for availability, prices and allergens.
Prix de la carte en ligne d’Antibes ou des affiches MamaBoon, disponibilité selon la boutique et la saison. L’abus d’alcool est dangereux pour la santé, à consommer avec modération.=>Prices from the Antibes online menu or MamaBoon posters, availability depends on shop and season. Alcohol abuse is dangerous for your health, drink in moderation.
Valeur de mon titre=>Value of my voucher
Bánh mì et eau=>Bánh mì and water
Cơm ou boon, avec boisson=>Cơm or boon, with a drink
Grand midi, jusqu’à 25 €=>Big lunch, up to €25
Midi Dalat=>Dalat lunch
Midi Hoï An=>Hoi An lunch
Midi Saïgon=>Saigon lunch
Midi Hanoï=>Hanoi lunch
Cơm au choix et eau=>Any cơm and water
Cơm au choix et cola=>Any cơm and cola
Cơm Saïgon, Hoï An, Dalat ou Hanoï=>Cơm Saigon, Hoi An, Dalat or Hanoi
Boon Dalat et eau=>Boon Dalat and water
Boon Saïgon et eau=>Boon Saigon and water
Boon Hanoï fraîcheur=>Fresh Boon Hanoi
Boon Hoï An kombucha=>Boon Hoi An and kombucha
Duo végétal=>Veggie duo
Duo Hoï An=>Hoi An duo
Prix : somme des articles de la carte en ligne d’Antibes, à ajouter un par un au panier de commande. Titres-restaurant plafonnés par la loi à 25 € par personne et par jour ; Ticket Restaurant accepté dans les deux boutiques. Allergènes : voir chaque plat dans la carte.=>Prices: sum of the items on the Antibes online menu, to add one by one to the order basket. French meal vouchers are capped by law at €25 per person per day; Ticket Restaurant is accepted in both shops. Allergens: see each dish in the menu.
Boon Hanoï=>Boon Hanoi
Cơm Saïgon=>Cơm Saigon
Bánh mì Saïgon=>Bánh mì Saigon
Boon Hoï An=>Boon Hoi An
Bœuf fermier de Galice, nems, vermicelles et herbes=>Free-range Galician beef, nems, vermicelli and herbs
Porc bio laqué sur riz blanc bio=>Organic glazed pork on organic white rice
Un cơm au choix et une eau : deux titres de 9 €=>Any cơm and a water: two €9 vouchers
Porc rôti croustillant, baguette label rouge=>Crispy roast pork, label rouge baguette
Poulet fermier à la citronnelle=>Free-range lemongrass chicken
Votre panier est vide=>Your basket is empty
Commencez par une sauce de poisson et un paquet de vermicelles.=>Start with a fish sauce and a pack of vermicelli.
Voir l’épicerie=>See the grocery
Votre panier=>Your basket
Mode de réception=>How to receive it
Créneau=>Time
Voir sur le plan=>See on the map
Votre commande · MamaBoon Antibes=>Your order · MamaBoon Antibes
Votre commande · MamaBoon Sophia Antipolis=>Your order · MamaBoon Sophia Antipolis
Retrait en boutique=>Shop pickup
Total=>Total
Copier ma liste de courses=>Copy my shopping list
La vente en ligne ouvre bientôt : aucune commande n’est envoyée pour l’instant.=>Online sales open soon: no order is sent for now.
Liste copiée=>List copied
La copie est bloquée par le navigateur. Sélectionnez la liste à la main.=>The browser blocked copying. Select the list by hand.
Commander à Antibes=>Order in Antibes
Commander à Sophia Antipolis=>Order in Sophia Antipolis
Itinéraire=>Directions
Comment s’y rendre=>How to get there
Retrait à notre restaurant=>Pick up at our restaurant
Encore faim ? Découvrez notre Sélection Gourmet=>Still hungry? Try our Gourmet Selection
L’heure de se détendre=>Time to relax
Envie de plus ?=>Hungry for more?
Voici notre Menu Gourmet=>Here is our Gourmet Menu
Boissons et glaces, défilement horizontal=>Drinks and ice creams, horizontal scrolling
Vos coordonnées=>Your details
Nom=>Name
E-mail=>Email
Jour de retrait=>Pickup day
Livraison ou retrait=>Delivery or pickup
Livraison par=>Delivery by
Coursier jusqu’à votre adresse=>Courier to your address
À vélo-cargo, Sophia Antipolis=>By cargo bike, Sophia Antipolis
Adresse de livraison=>Delivery address
Numéro, rue, ville=>Number, street, town
Bâtiment, étage, accueil (facultatif)=>Building, floor, reception (optional)
Vous commandez ici, une seule fois. La boutique vous appelle pour confirmer le prix de la livraison et le paiement.=>You order here, only once. The shop calls you to confirm the delivery price and the payment.
Jour de livraison=>Delivery day
Heure de départ de la boutique=>Time it leaves the shop
Paiement à convenir par téléphone avec la boutique, avec le prix de la livraison.=>Payment agreed by phone with the shop, with the delivery price.
Le total ne comprend pas encore la livraison.=>The total does not include delivery yet.
Le prix de la livraison est confirmé.=>The delivery price is confirmed.
La boutique vous appelle pour confirmer le prix de la livraison et le paiement.=>The shop calls you to confirm the delivery price and the payment.
à confirmer=>to be confirmed
Message (facultatif)=>Message (optional)
Paiement=>Payment
Carte bancaire, Apple Pay, Google Pay=>Bank card, Apple Pay, Google Pay
Carte bancaire (Mollie)=>Bank card (Mollie)
PayPal=>PayPal
Ticket Restaurant + espèces ou carte, au retrait=>Ticket Restaurant (meal voucher) + cash or card, on pickup
Paiement en boutique, au retrait (carte ou espèces)=>Pay in the shop, on pickup (card or cash)
Payer au retrait, en boutique=>Pay at pickup, in the shop
Ticket Restaurant, au retrait en boutique=>Ticket Restaurant (meal voucher), at pickup in the shop
Moyens de paiement acceptés=>Accepted payment methods
Réglez au retrait, en boutique, en Ticket Restaurant.=>Pay at pickup, in the shop, with Ticket Restaurant (meal voucher).
J’accepte les=>I accept the
conditions de vente=>terms of sale
Commander avec obligation de paiement=>Order with obligation to pay
Payer et commander=>Pay and order
Paiement sécurisé sur la page du prestataire : aucun numéro de carte ne passe par notre site.=>Secure payment on the provider’s page: no card number passes through our site.
Un article du panier n’est pas encore en vente. Retirez-le pour commander.=>An item in your basket is not on sale yet. Remove it to order.
Paiement annulé. Votre panier est toujours là.=>Payment cancelled. Your basket is still here.
Merci, votre commande est payée=>Thank you, your order is paid
Merci, votre commande est enregistrée=>Thank you, your order is confirmed
Paiement en cours de vérification=>Checking your payment
Commande annulée=>Order cancelled
Réglez au retrait, en boutique.=>Pay at pickup, in the shop.
Cette page se met à jour toute seule. Si vous avez fermé la page de paiement, retournez au panier.=>This page updates by itself. If you closed the payment page, go back to the basket.
Commande de test : aucun argent n’a été encaissé.=>Test order: no money was taken.
Commande introuvable=>Order not found
Vérifiez le lien reçu après votre commande.=>Check the link you received after your order.
Numéro de commande=>Order number
Votre numéro de retrait=>Your pickup number
Commande payée=>Order paid
À payer au retrait=>To pay at pickup
Il s’affiche sur l’écran de la boutique quand votre commande est prête.=>It shows on the shop screen when your order is ready.
Imprimer=>Print
Retour à l’accueil=>Back to home
Dzien Frédéric Nguyen Tran grandit entre deux cultures : les souvenirs de la cuisine familiale vietnamienne, et une vie quotidienne construite en France, entre marchés locaux et produits de saison.=>Dzien Frédéric Nguyen Tran grows up between two cultures: memories of Vietnamese family cooking, and a daily life built in France, between local markets and seasonal produce.
D’un voyage entre deux pays à une table qui les réunit=>From a journey between two countries to a table that unites them
Racines=>Roots
Vietnamien de naissance, français de cœur=>Vietnamese by birth, French at heart
Les souvenirs de la cuisine familiale vietnamienne accompagnent une vie construite en France.=>Memories of Vietnamese family cooking accompany a life built in France.
Carrière=>Career
Une carrière dans le tourisme=>A career in tourism
Un métier de rencontres et de partage, qui nourrit déjà l’envie de faire découvrir sa culture.=>A job of meeting people and sharing, already feeding the urge to introduce others to his culture.
La naissance de MamaBoon=>The birth of MamaBoon
Dzien partage sa vision de la tradition culinaire vietnamienne : authentique, saine et accessible, avec des produits bio et locaux.=>Dzien shares his vision of Vietnamese culinary tradition: authentic, healthy and affordable, with organic and local produce.
L’équipe=>The team
Yann rejoint l’aventure=>Yann joins the adventure
Passé par Phở 24, la plus grande enseigne de phở du Vietnam, Yann devient associé, directeur R&D et logistique.=>Formerly with Phở 24, Vietnam’s largest phở franchise, Yann becomes partner, R&D and logistics director.
L’identité=>The identity
Isabelle donne un visage à MamaBoon=>Isabelle gives MamaBoon a face
Directrice artistique, Isabelle Debrailly imagine le logo et l’identité visuelle : une douceur d’enfance.=>Artistic director Isabelle Debrailly designs the logo and visual identity: a childhood sweetness.
Aujourd’hui=>Today
Deux adresses, une même famille=>Two addresses, one family
MamaBoon accueille ses clients à Antibes et à Sophia Antipolis : chaque client est un ami qui partage le voyage.=>MamaBoon welcomes guests in Antibes and Sophia Antipolis: every guest is a friend sharing the journey.
Un voyage au Vietnam=>A journey to Vietnam
Le 11 avril 1976, il quitte Saïgon avec sa famille pour fuir les conséquences de la guerre et construire une nouvelle vie en France. En avril 2023, il fait son premier voyage au Vietnam, en famille, pour retrouver ses racines et faire découvrir la cuisine et la culture du pays.=>On 11 April 1976 he leaves Saigon with his family to flee the consequences of the war and build a new life in France. In April 2023 he makes his first journey to Vietnam, with his family, to find his roots and share the country’s food and culture.
Saïgon=>Saigon
Baie de Lan Ha=>Lan Ha Bay
Hué=>Hue
Hanoï=>Hanoi
Lire le récit sur mamaboon.fr=>Read the story on mamaboon.fr (in French)
« Chez MamaBoon, la cuisine préserve l’âme des recettes vietnamiennes tout en célébrant les produits frais, locaux et de saison disponibles en France. »=>“At MamaBoon, the cooking keeps the soul of Vietnamese recipes while celebrating the fresh, local, seasonal produce available in France.”
Dzien Frédéric Nguyen Tran, fondateur=>Dzien Frédéric Nguyen Tran, founder
Quatre engagements=>Four commitments
Authentique=>Authentic
Des recettes inspirées de la cuisine familiale vietnamienne.=>Recipes inspired by Vietnamese family cooking.
Bio et frais=>Organic and fresh
Des ingrédients bio et naturels chaque fois que possible, tout fait maison.=>Organic and natural ingredients wherever possible, all homemade.
Local=>Local
Légumes français et produits de saison de nos producteurs.=>French vegetables and seasonal produce from our growers.
Généreux=>Generous
Une cuisine saine qui ne sacrifie jamais la gourmandise.=>Healthy food that never sacrifices pleasure.
Les Booners, l’équipe qui cuisine avec cœur=>The Booners, the team that cooks with heart
Fondateur=>Founder
Associé, directeur R&D et logistique=>Partner, R&D and logistics director
Directrice artistique=>Artistic director
Ils nous aiment=>They love us
« Les meilleurs nems que je n’ai jamais mangés… on est proche d’un grand restaurant gastronomique. Bravo et merci au chef. »=>“The best nems I’ve ever eaten… close to fine-dining level. Bravo and thanks to the chef.”
« Le Boon Saïgon ? Une pure merveille ! Un équilibre parfait entre fraîcheur et saveurs, avec des produits locaux et bio. »=>“The Boon Saigon? Pure wonder! A perfect balance of freshness and flavour, with local organic produce.”
« Pas toujours facile de trouver des options véganes : le Boon Dalat végane était absolument superbe, et tout est bio. »=>“Not always easy to find vegan options: the vegan Boon Dalat was absolutely gorgeous, and everything is organic.”
Le Vietnam chez vous=>Vietnam at your place
Déjeuners d’entreprise, anniversaires, dîners de famille, plateaux à partager : parlez-nous de votre événement, on cuisine le reste.=>Corporate lunches, birthdays, family dinners, sharing platters: tell us about your event, we cook the rest.
Nous appeler=>Call us
Page introuvable=>Page not found
Cette page n’existe pas ou a changé d’adresse.=>This page does not exist or has moved.
À la une=>Highlights
Diapositive précédente=>Previous slide
Diapositive suivante=>Next slide
Plats précédents=>Previous dishes
Plats suivants=>Next dishes
Plats du traiteur, défilement horizontal=>Caterer dishes, scroll sideways
Sections de la carte=>Menu sections
Végétal ou végétarien=>Plant-based or vegetarian
Ramen=>Ramen
Le coin ramen=>The ramen corner
Tous les ramen=>All ramen
Corée, Thaïlande, Vietnam : 2,50 € le ramen, vendu à l’unité.=>Korea, Thailand, Vietnam: €2.50 per ramen, sold individually.
1 paquet=>1 pack
1 bol=>1 bowl
MamaBoon Traiteur : actuellement ouvert=>MamaBoon Traiteur: now open
MamaBoon Market : ouverture en février 2027=>MamaBoon Market: opening February 2027
MamaBoon Market ouvre en février 2027. Références et prix à confirmer d’ici là.=>MamaBoon Market opens in February 2027. Products and prices to be confirmed by then.
© 2026 SAS MamaBoon. MamaBoon Traiteur est ouvert, MamaBoon Market ouvre en février 2027.=>© 2026 SAS MamaBoon. MamaBoon Traiteur is open, MamaBoon Market opens in February 2027.
MamaBoon Market ouvre en février 2027 : aucune commande n’est envoyée pour l’instant.=>MamaBoon Market opens in February 2027: no order is sent for now.
Ouverture en février 2027=>Opening February 2027
L’épicerie asiatique arrive : découvrez déjà les rayons.=>The Asian market is coming: explore the aisles now.
Actuellement ouvert, à Antibes et à Sophia Antipolis.=>Now open, in Antibes and Sophia Antipolis.
MamaBoon Traiteur est ouvert. MamaBoon Market, l’épicerie asiatique, ouvre en février 2027.=>MamaBoon Traiteur is open. MamaBoon Market, the Asian grocery, opens in February 2027.
Découvrir le Market=>Explore the Market
Carte bancaire (Stancer)=>Bank card (Stancer)
Carte bancaire (myPOS)=>Bank card (myPOS)
Carte bancaire (Square)=>Bank card (Square)
Mon budget Ticket Restaurant est de :=>My meal voucher budget is:
Trouver mon menu=>Find my menu
Indiquez votre budget en euros, par exemple 15.=>Enter your budget in euros, for example 15.
restent sur votre budget=>left in your budget
Voir tous les menus=>See all menus
Ou choisissez vos plats, le total se calcule tout seul=>Or pick your dishes, the total adds up by itself
Tout enlever=>Clear all
25 € maximum par jour en titres-restaurant, le reste se règle autrement.=>€25 maximum per day in meal vouchers, the rest is paid another way.
Appeler la boutique=>Call the shop
Copier ma liste=>Copy my list
Vider le panier=>Empty basket
Panier vidé=>Basket emptied
Pour les plats, finalisez sur la page de commande de MamaBoon Traiteur ou par téléphone.=>For dishes, finish on the MamaBoon Traiteur order page or by phone.
Commander les plats en ligne=>Order the dishes online
Menu Bánh Bao=>Bánh Bao menu
1 grand bánh bao vapeur au porc, salade croquante=>1 large steamed pork bánh bao, crunchy salad
Thé glacé maison=>Homemade iced tea
Choisir un cơm=>Choose a cơm
Choisissez, voyez le total et les allergènes, puis ajoutez au panier.=>Choose, see the total and allergens, then add to the basket.
1 part=>1 portion
1 menu=>1 menu
Produits bio=>Organic
Placard bio=>Organic pantry
Frais bio=>Organic chilled
Cafés et thés bio=>Organic coffee & tea
Exemples de produits : la certification bio de chaque référence sera confirmée par le fournisseur avant l’ouverture.=>Example products: each item’s organic certification will be confirmed by the supplier before opening.
Déjà bio chez MamaBoon Traiteur=>Already organic at MamaBoon Traiteur
Pour aller avec=>Goes well with
Voir tous les résultats=>See all results
Suggestions=>Suggestions
Plats, produits, cà phê…=>Dishes, products, cà phê…
Recherche=>Search
Budget Ticket Restaurant par personne :=>Meal voucher budget per person:
@mamaboon sur Instagram=>@mamaboon on Instagram
Commander sur Zelty=>Order on Zelty
Commander en ligne=>Order online
La commande en ligne s’ouvre dans un nouvel onglet : choisissez-y les mêmes plats, puis payez. Gardez cette page comme liste.=>Online ordering opens in a new tab: pick the same dishes there, then pay. Keep this page as your list.
Pas disponible en commande en ligne d’après la carte du 29 novembre :=>Not available for online ordering according to the 29 November menu:
Le paiement par carte sur ce site ouvre bientôt. En attendant, commandez en ligne.=>Card payment on this site opens soon. Until then, order online.
Commande sur Zelty=>Order on Zelty
Zelty s’ouvre dans un nouvel onglet : choisissez-y les mêmes plats, puis payez sur Zelty. Gardez cette page comme liste.=>Zelty opens in a new tab: pick the same dishes there, then pay on Zelty. Keep this page as your list.
Pas disponible sur Zelty d’après sa carte du 29 novembre :=>Not available on Zelty according to its 29 November menu:
Voir le plan=>See the map
Voir le menu=>See the menu
Où nous trouver=>Find us
Emploi=>Jobs
Plan Google Maps, Antibes=>Google map, Antibes
Plan Google Maps, Sophia Antipolis=>Google map, Sophia Antipolis
Gault&Millau, guide régional PACA Corse 2024 2025=>Gault&Millau, PACA Corsica regional guide 2024 2025
Google, 993 avis=>Google, 993 reviews
Inscrivez-vous à nos dégustations gratuites et promotions=>Sign up for our free tastings and offers
Dégustations et promotions=>Tastings and offers
Rejoignez notre liste e-mail pour être informé de nos dégustations gratuites et de nos promotions.=>Join our email list to hear about our free tastings and offers.
Prénom (facultatif)=>First name (optional)
Site=>Site
J’accepte de recevoir par e-mail les dégustations et promotions MamaBoon. Je peux me désinscrire à tout moment.=>I agree to receive MamaBoon tastings and offers by email. I can unsubscribe at any time.
M’inscrire=>Sign up
Merci, vous êtes inscrit=>Thank you, you are signed up
Nous vous écrirons pour les prochaines dégustations gratuites et promotions.=>We will write to you about the next free tastings and offers.
Se désinscrire=>Unsubscribe
Vous ne recevrez plus nos e-mails.=>You will no longer receive our emails.
Confirmer la désinscription=>Confirm
C’est fait=>Done
Votre adresse a été retirée de notre liste.=>Your address has been removed from our list.
Avec=>With
Indiquez votre budget et cochez « Avec » : nous listons ce qui est possible, le total ne dépasse jamais votre budget.=>Enter your budget and tick “With”: we list what is possible, the total never goes over your budget.
Choisissez, ou touchez Auto : nous composons le menu. Vos choix à la main sont gardés.=>Choose, or tap Auto: we build the menu. Items you picked yourself are kept.
Possible avec ce budget :=>Possible with this budget:
ou=>or
Auto=>Auto
Ou cochez « Avec », indiquez votre budget et touchez Auto : nous composons le menu. Vos choix à la main sont gardés.=>Or tick “With”, enter your budget and tap Auto: we build the menu. Items you picked yourself are kept.
Cochez au moins une case « Avec ».=>Tick at least one “With” box.
Menu composé. Touchez encore Auto pour une autre idée.=>Menu ready. Tap Auto again for another idea.
Menu composé : c’est la seule possibilité.=>Menu ready: it is the only possibility.
Comment recevoir votre commande ?=>How would you like to receive your order?
Retrait en boutique, paiement ici=>Shop pickup, pay here
Livraison avec Uber Eats=>Delivery with Uber Eats
Commande préparée par la boutique d’Antibes. Uber Eats indique si votre adresse est desservie.=>Order prepared by the Antibes shop. Uber Eats tells you whether it delivers to your address.
Aperçu privé : aucune commande n’est envoyée.=>Private preview: no order is sent.
Aperçu : la vente est fermée, rien n’a été envoyé.=>Preview: sales are closed, nothing was sent.
Livraison sur Uber Eats=>Delivery on Uber Eats
Livraison sur Deliveroo=>Delivery on Deliveroo
Commande préparée par la boutique d’Antibes. Deliveroo indique si votre adresse est desservie.=>Order prepared by the Antibes shop. Deliveroo tells you whether it delivers to your address.
Deliveroo s’ouvre dans un nouvel onglet : choisissez-y vos plats et payez sur Deliveroo. La carte et les prix peuvent y être différents.=>Deliveroo opens in a new tab: pick your dishes and pay on Deliveroo. Menu and prices may differ there.
Uber Eats s’ouvre dans un nouvel onglet : choisissez-y vos plats et payez sur Uber Eats. La carte et les prix peuvent y être différents.=>Uber Eats opens in a new tab: pick your dishes and pay on Uber Eats. Menu and prices may differ there.
L’épicerie n’est pas livrée par Uber Eats :=>Groceries are not delivered by Uber Eats:
La livraison Uber Eats n’est pas proposée pour cette boutique. Choisissez Antibes en haut de la page.=>Uber Eats delivery is not offered for this shop. Choose Antibes at the top of the page.
Mettre en pause=>Pause
Relancer le défilement=>Play
Livraison=>Delivery
Heure de retrait=>Pickup time
Choisir=>Choose
Télécharger l’app MamaBoon=>Get the MamaBoon app
App=>App
App installée. Merci !=>App installed. Thank you!
L’app MamaBoon=>The MamaBoon app
Ouvrez ce site dans Safari.=>Open this site in Safari.
Touchez Partager (le carré avec une flèche).=>Tap Share (the square with an arrow).
Touchez « Sur l’écran d’accueil », puis Ajouter.=>Tap “Add to Home Screen”, then Add.
Touchez le menu (trois traits).=>Tap the menu (three lines).
Touchez « Ajouter la page à », puis « Écran d’accueil ».=>Tap “Add page to”, then “Home screen”.
Touchez le menu ⋮ du navigateur.=>Tap the browser menu ⋮.
Touchez « Installer l’application » ou « Ajouter à l’écran d’accueil ».=>Tap “Install app” or “Add to Home screen”.
Avec Chrome ou Edge : ouvrez le menu du navigateur.=>With Chrome or Edge: open the browser menu.
Choisissez « Installer MamaBoon » ou « Installer cette page ».=>Choose “Install MamaBoon” or “Install this page”.
Sur votre téléphone : ouvrez ce site et touchez App.=>On your phone: open this site and tap App.
Fermer=>Close
Raccourcis=>Shortcuts
Traiteur=>Food
Tickets=>Vouchers
Trouver=>Find us
Appeler=>Call
Administration=>Admin
1 botte=>1 bunch
3 tiges=>3 stems
1 pièce=>1 piece
4 pièces=>4 pieces
10 pièces=>10 pieces
12 pièces=>12 pieces
4 personnes=>Serves 4
1 coffret=>1 box
10 sachets=>10 sachets
20 sachets=>20 bags
poisson=>fish
arachide=>peanut
gluten=>gluten
œuf=>egg
œufs=>eggs
soja=>soy
sésame=>sesame
lait=>milk
Recettes=>Recipes
Plats=>Mains
Nombre de personnes=>Number of people
Une personne de moins=>One person fewer
Une personne de plus=>One person more
Ajouter les ingrédients=>Add the ingredients
Combiner avec d’autres plats=>Combine with other dishes
Voir les ingrédients=>See the ingredients
À acheter ailleurs=>To buy elsewhere
Ajouter le tout=>Add everything
Effacer=>Clear
1 ingrédient=>1 ingredient
Listes établies d’après les ingrédients de notre carte. Quantités indicatives pour cuisiner à la maison, à valider par MamaBoon. Allergènes : voir l’étiquette de chaque produit.=>Lists based on the ingredients on our menu. Quantities are home-cooking suggestions, to be validated by MamaBoon. Allergens: see each product label.
Salade verte=>Lettuce
Concombre=>Cucumber
Ail=>Garlic
Carottes=>Carrots
Huile de friture=>Frying oil
Huile de cuisson=>Cooking oil
Huile d’olive=>Olive oil
Mayonnaise=>Mayonnaise
Porc haché=>Minced pork
Poitrine de porc=>Pork belly
Échine de porc=>Pork shoulder
Poulet=>Chicken
Bœuf à griller=>Beef for grilling
Bœuf à mijoter=>Stewing beef
Bœuf à phở=>Beef for phở
Os à bouillon=>Broth bones
Amandes=>Almonds
Yuzu (jus)=>Yuzu juice
Fromage frais=>Cream cheese
Œufs=>Eggs
Sucre=>Sugar
Biscuits=>Biscuits
Beurre=>Butter
Payer par carte=>Pay by card
Le paiement par carte sur ce site ouvre bientôt. En attendant, commandez sur Zelty.=>Card payment on this site opens soon. Until then, order on Zelty.
Crédits photos=>Photo credits
Photo d’illustration=>Illustration photo
Installer=>Install
Accès rapide=>Quick access
Commander un plat=>Order a dish
La carte=>The menu
Ticket Resto=>Meal vouchers
Composer=>Build a meal
Selon mon budget=>Within my budget
Cuisiner à la maison=>Cook at home
Ouvrir dans Chrome=>Open in Chrome
Copier le lien=>Copy the link
Lien copié=>Link copied
Touchez « Ouvrir dans Chrome » ci-dessous.=>Tap “Open in Chrome” below.
Si rien ne s’ouvre : copiez le lien et collez-le dans Chrome.=>If nothing opens: copy the link and paste it into Chrome.
Dans Chrome, touchez Installer.=>In Chrome, tap Install.
Pas d’option d’installation ? Touchez « Ouvrir dans Chrome ».=>No install option? Tap “Open in Chrome”.
Sur votre téléphone : ouvrez ce site et touchez Installer.=>On your phone: open this site and tap Install.
10 classiques vietnamiens à cuisiner chez vous. Choisissez le nombre de personnes : les produits MamaBoon vont dans votre panier, la viande et le poisson frais se prennent au marché près de chez vous.=>10 Vietnamese classics to cook at home. Choose the number of people: MamaBoon products go into your basket, fresh meat and fish are for your nearby market.
Recettes vietnamiennes souvent citées en ligne, hors carte MamaBoon. Quantités indicatives pour cuisiner à la maison, à valider par MamaBoon. Photos d’illustration. Allergènes : voir l’étiquette de chaque produit.=>Vietnamese recipes often listed online, not on the MamaBoon menu. Quantities are home-cooking suggestions, to be validated by MamaBoon. Illustration photos. Allergens: see each product label.
Prêt à acheter chez MamaBoon=>Ready to buy at MamaBoon
Au marché près de chez vous=>At your nearby market
Boucherie=>Butcher
Poissonnerie=>Fishmonger
Marché ou supermarché=>Market or supermarket
Copier la liste du marché=>Copy the market list
Crevettes=>Prawns
Jarret de bœuf=>Beef shank
Jarret de porc=>Pork hock
Oignon=>Onion
Oignon rouge=>Red onion
Poisson à chair ferme=>Firm fish
Ananas=>Pineapple
Tomates=>Tomatoes
Cresson=>Watercress
Cuisses de poulet=>Chicken thighs
Bananes=>Bananas
Baguette=>Baguette
Voir la recette=>See the recipe
Temps total=>Total time
Ingrédients=>Ingredients
Préparation=>Method
Votre panier est prêt=>Your basket is ready
Les produits MamaBoon sont déjà cochés. Décochez ce que vous avez à la maison.=>MamaBoon products are already ticked. Untick what you have at home.
Les produits frais à prendre ailleurs.=>Fresh products to buy elsewhere.
Volaille=>Poultry
Fruits de mer=>Seafood
Partenaire bio MamaBoon=>MamaBoon organic partner
Partenaires MamaBoon : nos engagements=>MamaBoon partners: our commitments
Recette détaillée=>Detailed recipe
Voir la vidéo sur YouTube=>Watch the video on YouTube
Ce site=>This site
Budgets proposés=>Suggested budgets
Autre budget=>Another budget
9 € · Petit midi=>€9 · Small lunch
10 € · Bánh mì=>€10 · Bánh mì
12 € · Bánh mì + boisson=>€12 · Bánh mì + drink
15 € · Cơm + boisson=>€15 · Cơm + drink
18 € · Boon + boisson=>€18 · Boon + drink
18 € · Entrée + plat (2 × 9 €)=>€18 · Starter + main (2 × €9)
18 € · Plat + dessert (2 × 9 €)=>€18 · Main + dessert (2 × €9)
20 € · Plat + boisson + dessert=>€20 · Main + drink + dessert
24 € · Entrée + plat + dessert (2 × 12 €)=>€24 · Starter + main + dessert (2 × €12)
25 € · Menu Gourmet complet=>€25 · Full Gourmet menu
Menu prêt à commander=>Menu ready to order
Plateau prêt à commander=>Tray ready to order
Dans votre budget=>Within your budget
Au-dessus du budget=>Over budget
Il reste de quoi ajouter :=>There is enough left to add:
à compléter par carte ou en espèces=>to top up by card or cash
Pile dans votre budget=>Exactly your budget
Rester dans votre budget :=>Stay within your budget:`;
  const lignes = (t, sep) => Object.fromEntries(t.split('\n').map(l => { const [k, ...r] = l.split(sep); return [k, r]; }));
  const ui = Object.fromEntries(U.split('\n').map(l => { const i = l.indexOf('=>'); return [l.slice(0, i), l.slice(i + 2)]; }));
  const regles = [
    [/^(\d+) choix$/, (m, n) => `${n} item${n > 1 ? 's' : ''}`], [/^Menus dès (.+)$/, 'Menus from $1'],
    [/^(\d+) ingrédients$/, '$1 ingredients'], [/^(\d+) plats? pour (\d+) personnes?$/, (m, a, b) => `${a} dish${a > 1 ? 'es' : ''} for ${b} ${b > 1 ? 'people' : 'person'}`],
    [/^(\d+) produits?$/, (m, n) => `${n} product${n > 1 ? 's' : ''}`],
    [/^(\d+) résultats?$/, (m, n) => `${n} result${n > 1 ? 's' : ''}`],
    [/^(\d+) menus? pour votre budget de (.+)$/, (m, n, b) => `${n} menu${n > 1 ? 's' : ''} for your budget of ${b}`],
    [/^Pas de menu complet à ce prix, mais (\d+) plats? pour (.+)$/, (m, n, b) => `No full menu at this price, but ${n} dish${n > 1 ? 'es' : ''} for ${b}`],
    [/^Le premier plat est à (.+)\. Essayez un budget un peu plus grand\.$/, 'The first dish costs $1. Try a slightly bigger budget.'],
    [/^Aucun menu avec ces options pour (.+)\. Le moins cher est à (.+)\.$/, 'No menu with these options for $1. The cheapest is $2.'],
    [/^\+ (\d+) boissons?$/, (m, n) => `+ ${n} drink${n === '1' ? '' : 's'}`], [/^(\d+) boissons? de trop$/, (m, n) => `${n} drink${n === '1' ? '' : 's'} too many`],
    [/^Pas possible avec (.+) par personne\.$/, 'Not possible with $1 per person.'],
    [/^(\d+) (boisson|entrée|dessert)s?$/, (m, n, k) => `${n} ${{ boisson: 'drink', entrée: 'starter', dessert: 'dessert' }[k]}${n === '1' ? '' : 's'}`], [/^Plan : marchés près de MamaBoon (.+)$/, 'Map: markets near MamaBoon $1'],
    [/^Économie jusqu’à (.+)$/, 'Save up to $1'], [/^Économie (.+)$/, 'You save $1'],
    [/^(\d+) articles?$/, (m, n) => `${n} item${n === '1' ? '' : 's'}`],
    [/^(\d+) personnes$/, '$1 people'], [/^encore (\d+) repas à choisir$/, (m, n) => `${n} more to choose`], [/^(\d+) repas de trop$/, '$1 too many'],
    [/^À partir de (\d+) repas$/, 'From $1 meals'], [/^Sophia Antipolis, dès (\d+) repas$/, 'Sophia Antipolis, from $1 meals'], [/^(\d+) repas$/, (m, n) => `${n} meal${n === '1' ? '' : 's'}`], [/^(.+) HT$/, '$1 excl. VAT'], [/^Il manque (\d+) repas \(minimum (\d+)\)$/, '$1 more needed (minimum $2)'], [/^Choisissez au moins (\d+) repas\.$/, 'Choose at least $1 meals.'], [/^Un Mama Mango Coco à (.+) par formule\.$/, 'One Mama Mango Coco at $1 per set lunch.'],
    [/^Pas possible avec (.+)\.$/, 'Not possible with $1.'], [/^à partir de (.+)$/, 'from $1'], [/^il manque (.+)$/, '$1 short'], [/^dépasse de (.+)$/, '$1 over'], [/^(\d+) possibles?$/, '$1 possible'], [/^Au-dessus du budget \((\d+)\)$/, 'Over budget ($1)'],
    [/^Il vous reste (.+)$/, 'You have $1 left'], [/^Budget dépassé de (.+)$/, 'Over budget by $1'],
    [/^Encore (.+)$/, 'One more $1'], [/^Retirer (?!un )(.+)$/, 'Remove $1'], [/^Ajouter (?!un |les )(.+)(?<! au panier)$/, 'Add $1'],
    [/^dès (.+)$/, 'from $1'],
    [/^Ajouter les (\d+) ingrédients, (.+)$/, 'Add the $1 ingredients, $2'],
    [/^Résultats pour « (.+) »$/, 'Results for “$1”'],
    [/^Boutique choisie : (.+)$/, 'Shop selected: $1'],
    [/^titres? de (.+?)( \+ .+)?$/, (m, v, r) => `${m.startsWith('titres') ? 'vouchers' : 'voucher'} of ${v}${r || ''}`],
    [/^Ajouter (.+) au panier$/, 'Add $1 to basket'],
    [/^Panier, (\d+) articles?$/, 'Basket, $1 item(s)'],
    [/^Retirer un (.+)$/, 'Remove one $1'], [/^Ajouter un (.+)$/, 'Add one $1'],
    [/^Allergènes : (.+)$/, (m, l) => 'Allergens: ' + l.split(', ').map(x => ui[x] || x).join(', ')],
    [/^(.+) \| ([^|]+)$/, (m, t, n) => (tr(t)) + ' | ' + n]
  ];
  function tr(s) {
    if (ui[s]) return ui[s];
    for (const [re, par] of regles) if (re.test(s)) return s.replace(re, par);
    return s;
  }
  function donnees() {
    const p = lignes(P, '|'), m = lignes(M, '|'), t = T.split('\n').map(l => l.split('|'));
    PRODUITS.forEach(x => { x.fr = x.nom + ' ' + x.desc; if (p[x.id]) [x.nom, x.desc] = p[x.id]; x.format = tr(x.format); });
    CARTE.forEach(s => { s.nom = tr(s.nom); if (s.note) s.note = tr(s.note); s.plats.forEach(x => { if (m[x.id]) [x.nom, x.desc] = m[x.id]; x.allergenes = x.allergenes.split(', ').map(tr).join(', '); }); });
    MENU_BANH_BAO.nom = tr(MENU_BANH_BAO.nom); MENU_BANH_BAO.lignes = MENU_BANH_BAO.lignes.map(tr);
    TRAITEUR.forEach((x, i) => { if (t[i]) [x.nom, x.desc] = t[i]; });
MENUS_EQUIPE.forEach(x => { if (x.boisson) { x.boisson = CARTE.flatMap(c => c.plats).find(p => p.id === x.ids[0]).nom; x.nom = x.boisson + ', ' + tr('menu équipe'); return; } x.formule = tr(x.formule); x.court = tr(x.court); x.nom = x.formule + (x.court ? ' ' + x.court : '') + ', ' + tr('menu équipe'); }); AJOUT.nom = tr(AJOUT.nom); AJOUT.desc = tr(AJOUT.desc);
    BANNIERE.forEach(b => { b[1] = tr(b[1]); b[2] = tr(b[2]); });
    RAYONS.forEach(r => { r.nom = tr(r.nom); for (const k in r.sous) r.sous[k] = tr(r.sous[k]); });
    Object.values(BOUTIQUES).forEach(b => { b.horaires = tr(b.horaires); });
  }
  const ATTR = ['placeholder', 'aria-label', 'alt', 'title', 'label'];
  function noeud(n) {
    if (n.nodeType === 3) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t) { const e = tr(t); if (e !== t) n.nodeValue = (/^\s/.test(n.nodeValue) ? ' ' : '') + e + (/\s$/.test(n.nodeValue) ? ' ' : ''); } return; }
    if (n.nodeType !== 1 || n.matches('script,style,[data-brut]')) return;
    for (const a of ATTR) if (n.hasAttribute(a)) { const v = n.getAttribute(a), e = tr(v); if (e !== v) n.setAttribute(a, e); }
    n.childNodes.forEach(noeud);
  }
  function activer() {
    document.documentElement.lang = 'en';
    noeud(document.body); document.title = tr(document.title);
    new MutationObserver(l => l.forEach(x => x.type === 'characterData' ? noeud(x.target) : x.addedNodes.forEach(noeud))).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  const noms = () => ({ ...lignes(P, '|'), ...lignes(M, '|') });
  return { donnees, activer, tr, noms };
})();
