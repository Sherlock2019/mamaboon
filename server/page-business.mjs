/* The text of the Menu Business page (owner, 30 Dec 2026), under the menu finder: title, the three formulas, what the page can do, an example.
   Setting `pageBusiness`; nothing saved = the owner's text below. In the example, {budget} is the amount below and {nombre} the number of menus,
   counted by the page itself on today's dishes and prices: never typed by hand. */
export const DEFAUT = {
  affiche: true, titre: 'Menu Business MamaBoon', accroche: 'Votre pause déjeuner, à votre goût et à votre budget.',
  intro: 'Que vous déjeuniez seul, entre collègues ou lors d’une réunion professionnelle, MamaBoon vous propose des menus prêts à commander ou faciles à personnaliser en quelques clics, selon vos envies, votre budget et vos préférences alimentaires.',
  t1: 'Trois formules adaptées à vos besoins',
  formules: [
    { ico: '🎟️', nom: 'Menu Ticket Restaurant', quoi: 'Composez votre repas selon la valeur de vos titres-restaurant.', plus: 'Profitez pleinement de votre budget déjeuner.' },
    { ico: '👥', nom: 'Déjeuner d’équipe', quoi: 'Indiquez le nombre de personnes et le budget individuel. Choisissez un menu commun ou panachez les plats.', plus: 'Organisez facilement un déjeuner entre collègues.' },
    { ico: '🍱', nom: 'Plateau réunion', quoi: 'Une formule complète avec entrée, plat et dessert.', plus: 'Un repas pratique et gourmand pour vos réunions, formations et séminaires.' }],
  t2: 'Toutes les fonctionnalités et leurs avantages',
  points: [
    ['⚡', 'Menus prêts à commander', 'Gagnez du temps avec des suggestions déjà composées.'],
    ['🎨', 'Menus personnalisables', 'Modifiez librement votre entrée, plat, dessert et boisson.'],
    ['💶', 'Budget personnalisable', 'Choisissez un montant prédéfini ou saisissez votre propre budget.'],
    ['🔍', 'Recherche automatique de menus', 'Découvrez les combinaisons correspondant à votre budget.'],
    ['🍜', 'Des centaines de combinaisons', 'Variez vos déjeuners chaque jour sans vous lasser.'],
    ['🥗', 'Préférences alimentaires', 'Trouvez plus facilement les plats adaptés à vos goûts.'],
    ['🍽️', 'Choix de la formule', 'Plat seul, plat et boisson, entrée et plat, dessert ou menu complet.'],
    ['📊', 'Tri par prix', 'Comparez rapidement les différentes possibilités.'],
    ['🧮', 'Calcul instantané du prix', 'Visualisez immédiatement le montant de votre repas.'],
    ['💰', 'Suivi du budget restant', 'Découvrez combien il vous reste à dépenser.'],
    ['💡', 'Suggestions alternatives', 'Trouvez une autre combinaison pour respecter votre budget.'],
    ['💳', 'Complément de paiement', 'Identifiez immédiatement le montant à compléter si vous dépassez votre budget.'],
    ['👥', 'Calcul du budget d’équipe', 'Maîtrisez le coût total selon le nombre de participants.'],
    ['🔄', 'Panachage des menus', 'Permettez à chacun de choisir selon ses envies.'],
    ['📅', 'Commande à l’avance', 'Planifiez votre déjeuner et réduisez votre temps d’attente.'],
    ['🛒', 'Ajout au panier en un clic', 'Commandez votre formule complète en toute simplicité.'],
    ['📝', 'Demande de devis', 'Organisez vos événements professionnels et grandes commandes.']].map(([ico, nom, plus]) => ({ ico, nom, plus, actif: true })),
  t3: 'Exemple concret', budget: 25,
  exemple: 'Avec un budget Ticket Restaurant de {budget} €, le configurateur propose {nombre} combinaisons pour une formule plat, dessert et boisson.',
  fin: 'En quelques clics, vous trouvez le menu qui vous ressemble et qui respecte votre budget.' };
/* English of the text above; a text changed in the admin is shown as typed */
const EN = {
  'Menu Business MamaBoon': 'MamaBoon Business Menu', 'Votre pause déjeuner, à votre goût et à votre budget.': 'Your lunch break, to your taste and your budget.',
  [DEFAUT.intro]: 'Whether you have lunch alone, with colleagues or during a business meeting, MamaBoon offers menus ready to order or easy to customise in a few clicks, to suit your tastes, your budget and your dietary preferences.',
  [DEFAUT.t1]: 'Three formulas to suit your needs', 'Menu Ticket Restaurant': 'Ticket Restaurant menu', 'Déjeuner d’équipe': 'Team lunch', 'Plateau réunion': 'Meeting tray',
  [DEFAUT.formules[0].quoi]: 'Build your meal around the value of your meal vouchers.', [DEFAUT.formules[0].plus]: 'Make the most of your lunch budget.',
  [DEFAUT.formules[1].quoi]: 'Enter the number of people and the budget per person. Choose one menu for all or mix the dishes.', [DEFAUT.formules[1].plus]: 'Organise a lunch with colleagues with ease.',
  [DEFAUT.formules[2].quoi]: 'A complete formula with starter, main and dessert.', [DEFAUT.formules[2].plus]: 'A practical and tasty meal for your meetings, training days and seminars.',
  [DEFAUT.t2]: 'All the features and their benefits', [DEFAUT.t3]: 'A concrete example',
  [DEFAUT.exemple]: 'With a Ticket Restaurant budget of €{budget}, the menu finder offers {nombre} combinations for a main, dessert and drink.', [DEFAUT.fin]: 'In a few clicks, you find the menu that suits you and respects your budget.',
  ...Object.fromEntries([['Ready-to-order menus', 'Save time with ready-made suggestions.'], ['Customisable menus', 'Freely change your starter, main, dessert and drink.'], ['Your own budget', 'Choose a preset amount or enter your own budget.'], ['Automatic menu search', 'See the combinations that match your budget.'], ['Hundreds of combinations', 'Vary your lunches every day without getting bored.'], ['Dietary preferences', 'Find the dishes that suit you more easily.'], ['Choice of formula', 'Main only, main and drink, starter and main, dessert or full menu.'], ['Sort by price', 'Compare the options quickly.'], ['Instant price', 'See the price of your meal at once.'], ['Remaining budget', 'See how much you have left to spend.'], ['Alternative suggestions', 'Find another combination that respects your budget.'], ['Amount to add', 'See at once how much to add if you go over your budget.'], ['Team budget', 'Control the total cost for the number of people.'], ['Mixed menus', 'Let everyone choose what they like.'], ['Order ahead', 'Plan your lunch and cut your waiting time.'], ['Add to basket in one click', 'Order your complete formula with ease.'], ['Ask for a quote', 'Organise your business events and large orders.']].flatMap(([n, p], i) => [[DEFAUT.points[i].nom, n], [DEFAUT.points[i].plus, p]])) };
export const etat = s => ({ ...DEFAUT, ...(s.pageBusiness || {}), propre: !!s.pageBusiness });
export const publique = s => { const { propre, ...e } = etat(s); if (!e.affiche) return { affiche: false };
  const p = { ...e, points: e.points.filter(x => x.actif).map(({ actif, ...x }) => x) }, tous = [p.titre, p.accroche, p.intro, p.t1, p.t2, p.t3, p.exemple, p.fin, ...p.formules.flatMap(x => [x.nom, x.quoi, x.plus]), ...p.points.flatMap(x => [x.nom, x.plus])];
  return { ...p, en: Object.fromEntries(tous.filter(x => Object.hasOwn(EN, x)).map(x => [x, EN[x]])) }; };
/* null = back to the text above */
export const lire = (d, Err) => {
  if (d === null) return null;
  const txt = (v, nom, max, vide = false) => { const x = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''; if (!x && !vide) throw new Err(400, `${nom} : écrivez un texte.`); if (x.length > max) throw new Err(400, `${nom} : ${max} caractères au maximum.`); return x; };
  if (!d || typeof d !== 'object' || !Array.isArray(d.formules) || d.formules.length !== 3 || !Array.isArray(d.points) || d.points.length > 30) throw new Err(400, 'Texte de la page incomplet.');
  if (!Number.isInteger(d.budget) || d.budget < 5 || d.budget > 25) throw new Err(400, 'Budget de l’exemple : un nombre entier entre 5 et 25 €.');
  const points = d.points.filter(x => x && typeof x.nom === 'string' && x.nom.trim()).map((x, i) => ({ ico: txt(x.ico, `Ligne ${i + 1}, image`, 8, true), nom: txt(x.nom, `Ligne ${i + 1}, nom`, 60), plus: txt(x.plus, `Ligne ${i + 1}, avantage`, 160), actif: x.actif !== false }));
  return { affiche: d.affiche !== false, titre: txt(d.titre, 'Titre', 80), accroche: txt(d.accroche, 'Accroche', 160, true), intro: txt(d.intro, 'Présentation', 600, true), t1: txt(d.t1, 'Titre des formules', 100),
    formules: d.formules.map((x, i) => ({ ico: txt(x?.ico, `Formule ${i + 1}, image`, 8, true), nom: txt(x?.nom, `Formule ${i + 1}, nom`, 60), quoi: txt(x?.quoi, `Formule ${i + 1}, texte`, 240), plus: txt(x?.plus, `Formule ${i + 1}, avantage`, 160) })),
    t2: txt(d.t2, 'Titre des fonctionnalités', 100), points, t3: txt(d.t3, 'Titre de l’exemple', 100), budget: d.budget, exemple: txt(d.exemple, 'Exemple', 300, true), fin: txt(d.fin, 'Phrase de fin', 200, true) }; };
