/* MamaBoon — back office (owner, 2 Dec 2026): Pilotage, Stock, Équipe, Comptabilité.
   Stock: recipes with shared preparations and usable weight, "I want to make X", "what can I make now" (safety margin),
   when to buy (days of cover vs supplier lead time), weekly batches and purchase orders by supplier, food cost per dish.
   Équipe: staff, weekly hours, payroll estimate, recruitment pipeline. Comptabilité: revenue from sales, purchases,
   payroll, other costs, VAT estimate, bills to pay, ratios and advice. One private server file (admin only).
   Until the owner saves his own data, clearly labelled demo data is shown. */
(() => {
  const A = () => window.MB_ADMIN;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const eur = n => (Number(n) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const nb = (n, d = 1) => (Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: d });
  const pc = n => Number.isFinite(n) ? nb(n * 100, 0) + ' %' : '–';
  const fJ = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
  const auj = () => fJ.format(new Date());
  const plus = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const jw = j => (new Date(j + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const lundi = j => plus(j, -jw(j));
  const fr = j => j ? j.split('-').reverse().join('/') : '';
  const frc = j => j ? new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
  const mois = j => j.slice(0, 7), nomMois = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const uid = p => (p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).slice(0, 40);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const UN = { g: 'g', ml: 'ml', piece: 'pièce' }, UNP = { g: '€/kg', ml: '€/L', piece: '€/pièce' };
  const qte = (q, u) => u === 'piece' ? nb(q, 1) + ' pc' : Math.abs(q) >= 1000 ? nb(q / 1000, 2) + (u === 'g' ? ' kg' : ' L') : nb(q, 0) + ' ' + u;
  const prixU = i => i.unite === 'piece' ? i.prix : i.prix / 1000;
  const BOUT = { sophia: 'Sophia Antipolis', antibes: 'Antibes', deux: 'Les deux' };
  const CATS = { achats: 'Achats matières', salaires: 'Salaires nets', charges: 'Charges sociales', loyer: 'Loyer', energie: 'Énergie, eau', emballages: 'Emballages', marketing: 'Marketing', banque: 'Banque, terminaux', assurance: 'Assurance', entretien: 'Entretien, réparations', impots: 'Impôts et taxes', autre: 'Autre' };
  const ETAPES = [['recue', 'Reçue'], ['entretien', 'Entretien'], ['essai', 'Essai'], ['offre', 'Offre'], ['embauche', 'Embauché'], ['refus', 'Refusé']];
  const moisDefaut = () => +auj().slice(8) < 10 ? mois(plus(auj().slice(0, 8) + '01', -1)) : mois(auj());
  const lireShop = () => { try { return localStorage.getItem('mb-g-shop') || 'deux'; } catch { return 'deux'; } };
  const G = { d: null, demo: false, ventes: null, prod: {}, sem: lundi(auj()), moisC: moisDefaut(), shop: lireShop(), ajout: {}, retire: {} };
  /* one colour per employee in the planning (owner, 3 Dec 2026): chosen in Salariés, else a fixed colour from this palette */
  const PAL = ['#2e7d32', '#1565c0', '#c62828', '#6a1b9a', '#ef6c00', '#00838f', '#ad1457', '#5d4037', '#827717', '#283593'];
  const couleur = e => /^#[0-9a-f]{6}$/i.test(e.couleur || '') ? e.couleur : PAL[Math.max(0, G.d.employes.indexOf(e)) % PAL.length];
  const SHOPS = { sophia: 'Sophia Antipolis', antibes: 'Antibes', deux: 'Les deux boutiques' };
  /* stock of the shop being viewed (or both) */
  const st = i => { const x = i.stocks || { sophia: i.stock || 0, antibes: 0 }; return G.shop === 'deux' ? (x.sophia || 0) + (x.antibes || 0) : (x[G.shop] || 0); };
  const somme = i => { i.stock = Math.round(((i.stocks.sophia || 0) + (i.stocks.antibes || 0)) * 1000) / 1000; };
  const avecShop = (b, fn) => { const o = G.shop; G.shop = b; try { return fn(); } finally { G.shop = o; } };

  /* ── demo data (labelled everywhere) ── */
  const DEMO = () => {
    const F = { b: 'Boucherie (démo)', m: 'Marée (démo)', a: 'Grossiste asiatique (démo)', p: 'Primeur (démo)', l: 'Boulangerie (démo)', c: 'Cash & carry (démo)' };
    const ING = [['porc', 'Porc haché', 'g', 8000, 9.8, 'b', 2, 1000, 100], ['crevettes', 'Crevettes décortiquées', 'g', 2500, 22, 'm', 2, 1000, 100], ['galette', 'Galettes de riz', 'piece', 700, 0.03, 'a', 5, 500, 100],
      ['vermicelles', 'Vermicelles de riz (sec)', 'g', 9000, 3.2, 'a', 5, 5000, 100], ['champignons', 'Champignons noirs', 'g', 1200, 18, 'a', 5, 500, 100], ['carottes', 'Carottes', 'g', 5000, 1.4, 'p', 1, 5000, 85],
      ['oignons', 'Oignons', 'g', 3000, 1.2, 'p', 1, 5000, 90], ['oeufs', 'Œufs', 'piece', 90, 0.25, 'c', 2, 30, 100], ['huile', 'Huile de friture', 'ml', 15000, 2.6, 'c', 3, 10000, 100],
      ['baguette', 'Baguettes', 'piece', 30, 0.55, 'l', 1, 20, 100], ['pate', 'Pâté', 'g', 1500, 12, 'c', 3, 1000, 100], ['porc-laque', 'Échine de porc (à laquer)', 'g', 5000, 8.5, 'b', 2, 2000, 75],
      ['boeuf', 'Bœuf (bavette)', 'g', 3500, 19, 'b', 2, 1000, 95], ['citronnelle', 'Citronnelle', 'g', 600, 9, 'a', 3, 500, 70], ['concombre', 'Concombres', 'piece', 20, 0.7, 'p', 1, 12, 100],
      ['salade', 'Salade', 'g', 2500, 4, 'p', 1, 1000, 80], ['herbes', 'Herbes fraîches (coriandre, menthe)', 'g', 500, 25, 'p', 1, 250, 70], ['cacahuetes', 'Cacahuètes', 'g', 2500, 7, 'a', 5, 1000, 100],
      ['echalotes', 'Échalotes frites', 'g', 1200, 9, 'a', 5, 1000, 100], ['nuoc-mam', 'Nuoc-mâm', 'ml', 5000, 6, 'a', 5, 1000, 100], ['sucre', 'Sucre', 'g', 5000, 1.1, 'c', 3, 5000, 100],
      ['citron-vert', 'Citrons verts', 'piece', 50, 0.3, 'p', 1, 30, 100], ['mayonnaise', 'Mayonnaise', 'g', 2500, 4.5, 'c', 3, 1000, 100], ['piment', 'Piments frais', 'g', 300, 12, 'p', 1, 250, 90]]
      .map(([id, nom, unite, stock, prix, f, delai, lot, rendement]) => ({ id, nom, unite, stock, prix, fournisseur: F[f], delai, lot, rendement, dlc: '', boutique: 'sophia' }));
    const preparations = [['farce-nem', 'Farce à nems', 'g', 5000, [['porc', 3000], ['champignons', 250], ['vermicelles', 300], ['carottes', 600], ['oignons', 500], ['oeufs', 6]]],
      ['nuoc-cham', 'Sauce nuoc-chấm', 'ml', 2000, [['nuoc-mam', 400], ['sucre', 300], ['citron-vert', 12], ['piment', 30]]], ['pickles', 'Pickles de carotte', 'g', 2000, [['carottes', 1600], ['sucre', 160]]],
      ['boeuf-citronnelle', 'Bœuf mariné à la citronnelle', 'g', 1000, [['boeuf', 950], ['citronnelle', 80], ['nuoc-mam', 40], ['sucre', 30], ['huile', 30]]]].map(([id, nom, unite, q, lignes]) => ({ id, nom, unite, qte: q, lignes }));
    const recettes = [['nems', '3 nems au porc', 'nem', 50, 40, 6.5, [['farce-nem', 75], ['galette', 3], ['huile', 30], ['nuoc-cham', 40], ['salade', 20], ['herbes', 3]]],
      ['banh-mi', 'Bánh mì au porc laqué', 'banh mi', 30, 60, 11.9, [['baguette', 1], ['porc-laque', 110], ['pate', 20], ['pickles', 40], ['concombre', 0.15], ['herbes', 4], ['mayonnaise', 15], ['piment', 1]]],
      ['bo-bun', 'Bò bún (Boon)', 'boon, bo bun', 40, 45, 16.99, [['vermicelles', 90], ['boeuf-citronnelle', 120], ['farce-nem', 50], ['galette', 2], ['huile', 20], ['salade', 40], ['carottes', 30], ['concombre', 0.2], ['herbes', 6], ['cacahuetes', 15], ['echalotes', 8], ['nuoc-cham', 60]]],
      ['rouleau', 'Rouleau frais aux crevettes', 'rouleau, spring roll', 30, 20, 4.5, [['galette', 1], ['crevettes', 40], ['vermicelles', 15], ['salade', 15], ['herbes', 3]]]]
      .map(([id, nom, mots, lot, parJour, prix, lignes]) => ({ id, nom, prix, lot, parJour, mots, lignes }));
    const employes = [['linh', 'Linh (démo)', 'Cheffe de cuisine', 'sophia', 'CDI', 16.5, 39], ['minh', 'Minh (démo)', 'Cuisinier', 'sophia', 'CDI', 13.2, 35], ['sophie', 'Sophie (démo)', 'Responsable boutique', 'antibes', 'CDI', 14.5, 35],
      ['karim', 'Karim (démo)', 'Équipier', 'antibes', 'CDD', 12.1, 24], ['julie', 'Julie (démo)', 'Extra week-end', 'antibes', 'Extra', 12.1, 12]]
      .map(([id, nom, poste, boutique, contrat, taux, heures]) => ({ id, nom, poste, boutique, contrat, taux, heures, debut: '2025-06-01', fin: '', tel: '', email: '', actif: true }));
    const MOD = { linh: [0, 1, 2, 3, 4].map(w => [w, '08:00', '12:00', '12:30', '16:30']), minh: [1, 2, 3, 4, 5].map(w => [w, '09:00', '13:00', '13:30', '16:30']),
      sophie: [1, 2, 3, 4, 5].map(w => [w, '11:00', '15:00', '17:00', '20:00']), karim: [2, 4, 5].map(w => [w, '11:30', '15:30', '17:30', '21:30']), julie: [5].map(w => [w, '11:00', '15:00', '17:00', '21:00']) };
    const heures = []; const l0 = lundi(auj());
    for (let s = -52; s <= 0; s++) for (const [e, l] of Object.entries(MOD)) for (const [w, a, b, c, d] of l) { const j = plus(l0, s * 7 + w); heures.push({ id: uid('h' + heures.length), emp: e, jour: j, debut: a, fin: b }, { id: uid('h' + heures.length + 'b'), emp: e, jour: j, debut: c, fin: d }); }
    const candidatures = [['Candidat A (démo)', 'Cuisinier ou cuisinière', 'recue', -1], ['Candidat B (démo)', 'Équipier ou équipière de restauration', 'recue', -5], ['Candidat C (démo)', 'Équipier ou équipière de restauration', 'entretien', -8],
      ['Candidat D (démo)', 'Vendeur ou vendeuse Boon Market', 'essai', -12], ['Candidat E (démo)', 'Livreur ou livreuse Menu Croisière', 'offre', -15], ['Candidat F (démo)', 'Cuisinier ou cuisinière', 'refus', -20]]
      .map(([nom, poste, etape, d], i) => ({ id: 'cand-' + i, nom, poste, email: '', tel: '', source: i % 2 ? 'Rejoindre MamaBoon' : 'Indeed', etape, date: plus(auj(), d), note: '' }));
    const depenses = []; let g = 7; const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647;
    for (let k = 11; k >= 0; k--) { const d0 = new Date(); d0.setUTCDate(1); d0.setUTCMonth(d0.getUTCMonth() - k); const m = d0.toISOString().slice(0, 7), courant = k === 0, ajd = auj();
      const add = (j, cat, libelle, fournisseur, ht, tva, ech) => { const date = `${m}-${String(j).padStart(2, '0')}`; if (date > ajd && !ech) return; depenses.push({ id: uid('d' + depenses.length), date: date > ajd ? ajd : date, cat, libelle, fournisseur, ht: Math.round(ht * 100) / 100, tva, paye: !courant || !ech, echeance: ech ? plus(ajd, ech) : '', boutique: /Antibes/.test(libelle) ? 'antibes' : /Sophia/.test(libelle) ? 'sophia' : 'deux' }); };
      add(1, 'loyer', 'Loyer Sophia Antipolis', 'Bailleur (démo)', 2400, 20, courant ? 3 : 0); add(1, 'loyer', 'Loyer Antibes', 'Bailleur (démo)', 1800, 20, courant ? 3 : 0);
      add(8, 'energie', 'Électricité et gaz', 'Énergie (démo)', 610 + rnd() * 120, 20); add(10, 'assurance', 'Assurance multirisque', 'Assureur (démo)', 118, 0); add(12, 'banque', 'Frais bancaires et TPE', 'Banque (démo)', 46, 0);
      add(15, 'emballages', 'Emballages et boîtes', 'Emballages (démo)', 340 + rnd() * 90, 20, courant ? 9 : 0); add(18, 'marketing', 'Publicité Instagram', 'Meta (démo)', 220, 20);
      for (const j of [2, 9, 16, 23]) { add(j, 'achats', 'Viandes', F.b, 1100 + rnd() * 250, 5.5); add(j + 1, 'achats', 'Produits asiatiques', F.a, 750 + rnd() * 200, 5.5); add(j + 2, 'achats', 'Fruits et légumes', F.p, 420 + rnd() * 120, 5.5); add(j + 3, 'achats', 'Poissons et crustacés', F.m, 280 + rnd() * 90, 5.5); }
      if (courant) add(28, 'achats', 'Crevettes (facture à régler)', F.m, 410, 5.5, 12); }
    return { v: 1, demo: true, ingredients: ING, preparations, recettes, employes, heures, candidatures, depenses, reglages: { marge: 10, charges: 42, demo: true } };
  };

  /* demo stock = a few days of real use, so only some items are urgent */
  const stockDemo = () => { const c = consoJour(rythme()), J = [9, 6, 12, 4, 8, 15, 7, 10, 5, 11, 1.2, 9, 6, 13, 3.5, 8, 2, 10, 7, 14, 6, 9, 4.5, 11];
    G.d.ingredients.forEach((i, k) => { const u = c[i.id] || 0; if (!u) return; const q = u * ((i.delai || 0) + J[k % J.length]); const tot = i.unite === 'piece' ? Math.ceil(q) : Math.round(q / 50) * 50, so = i.unite === 'piece' ? Math.ceil(tot * 0.65) : Math.round(tot * 0.65 / 50) * 50; i.stocks = { sophia: so, antibes: Math.max(0, tot - so) }; somme(i); }); };
  /* ── load, save ── */
  const charger = async () => {
    const [g, v] = await Promise.all([A().api('gestion'), A().api(`ventes?de=${plus(auj(), -400)}&a=${auj()}`).catch(() => ({ lignes: [] }))]); poser(g, v); };
  const poser = (g, v) => {
    G.demo = !!g.vide || !!g.reglages?.demo; G.d = g.vide ? DEMO() : { ingredients: [], preparations: [], recettes: [], employes: [], heures: [], candidatures: [], depenses: [], reglages: { marge: 10, charges: 42 }, ...g }; G.d.demandes = G.d.demandes || [];
    G.ventes = (v.lignes || []).filter(l => !l.b || l.b === 'antibes' || l.b === 'sophia' || !(window.MB_BTQ || {})[l.b]) /* Boon OS covers Sophia and Antibes; another shop is in « Ventes » */.map(l => ({ ...l, j: fJ.format(new Date(l.d)) })); G.caisseAuto = v.caisseAuto || null; G.urlCaisse = v.url || '';
    /* Atelier / Hub: the two real shops as starting distribution points (saved with the first change) */
    if (!(G.d.destinations || []).length) G.d.destinations = [{ id: 'sophia', nom: 'Sophia Antipolis', type: 'bistro', boutique: 'sophia', actif: true }, { id: 'antibes', nom: 'Antibes', type: 'bistro', boutique: 'antibes', actif: true }];
    G.d.besoins = G.d.besoins || []; G.d.lots = G.d.lots || []; G.d.ecarts = G.d.ecarts || []; G.d.pics = G.d.pics || [];
    G.d.fournisseurs = G.d.fournisseurs || []; G.d.pointages = G.d.pointages || []; G.d.caisses = G.d.caisses || []; G.d.comptesPlats = G.d.comptesPlats || []; G.d.commandes = G.d.commandes || []; G.d.chantiers = G.d.chantiers || [];
    if (g.vide) stockDemo();
    G.d.ingredients.forEach(i => { if (!i.stocks) { i.stocks = { sophia: i.stock || 0, antibes: 0 }; } somme(i); });
    if (G.demo) scenarioRuptures();
  };
  /* DEMO SHORTAGES (owner, 4 Dec 2026: "add mockup data for atelier showing how shortages are handled"). Demo mode only.
     Built at each load with today's dates and NEVER saved (ids "demo-r-", stripped by sauver): one case per way the Atelier
     handles a shortage. 1 shop under its minimum, central kitchen has portions ready: deliver (🚚). 2 shop under its minimum,
     nothing ready: produce tomorrow, ingredients to the basket. 3 ingredient under its minimum, order already on its way:
     receive it. 4 ingredient under its minimum, no order yet: order from the backup supplier, waiting in the basket. */
  const SCEN = 'demo-r-';
  const estScen = x => String(x && x.id || '').startsWith(SCEN) || /\(lot DEMO-R-/.test(String(x && x.note || ''));
  const scenarioRuptures = () => {
    for (const k of ['lots', 'comptesPlats', 'commandes']) G.d[k] = G.d[k].filter(x => !estScen(x));
    G.scen = null; G.scenStocks = {}; G.scenBas = {}; G.memo = null;
    /* automated test suites that check the base demo figures set this key; visitors and the owner always get the scenario */
    try { if (localStorage.getItem('mb-demo-ruptures') === 'off') return; } catch { /* private mode: scenario on */ }
    const vend = (r, b) => r && moyJour(r, b) > 0, deux = r => vend(r, 'sophia') && vend(r, 'antibes');
    const L = G.d.recettes.filter(deux).sort((a, b) => moyJour(b, 'antibes') - moyJour(a, 'antibes'));
    const A1 = [rec('bo-bun'), ...L].find(deux), B1 = [rec('nems'), ...L].find(r => deux(r) && r !== A1 && !(pretDe(r) > 0)) || L.find(r => r !== A1);
    if (!A1 || !B1) return;
    const hier = plus(auj(), -1), N = r => r.lot > 0 ? r.lot : 20;
    /* case 1: Antibes has 2 portions left, the central kitchen has two batches ready */
    G.d.comptesPlats.push({ id: SCEN + 'cp-a', jour: hier, boutique: 'antibes', recette: A1.id, qte: 2 });
    G.d.lots.push({ id: SCEN + 'lot-a', recette: A1.id, qte: N(A1) * 2, jour: hier, dlc: plus(hier, Math.min(3, Math.max(2, A1.conservation || 3))), operateur: 'Linh (démo)', envois: [], statut: 'produit', note: 'Démo rupture : fournée prête à livrer' });
    /* case 2: both shops almost out of the second dish, nothing ready at the central kitchen */
    G.d.comptesPlats.push({ id: SCEN + 'cp-b1', jour: hier, boutique: 'sophia', recette: B1.id, qte: 3 }, { id: SCEN + 'cp-b2', jour: hier, boutique: 'antibes', recette: B1.id, qte: 4 });
    /* cases 3 and 4: two ingredients under the central kitchen's minimum (half a day and 0.4 day of use left) */
    G.memo = null; const M = stockAtelierMin(), choisir = ids => ids.map(id => M.find(x => x.id === id)).find(Boolean);
    const C3 = choisir(['crevettes', 'porc', 'boeuf']) || M[0], C4 = choisir(['galette', 'vermicelles', 'herbes'].filter(id => !C3 || id !== C3.id)) || M.find(x => x !== C3);
    const baisser = (x, j) => { if (!x) return; G.scenStocks[x.id] = { ...(x.i.stocks || {}) }; const q = x.uj * j; x.i.stocks = { sophia: x.i.unite === 'piece' ? Math.floor(q) : Math.round(q), antibes: 0 }; G.scenBas[x.id] = { ...x.i.stocks }; somme(x.i); };
    baisser(C3, 0.5); baisser(C4, 0.4);
    const pack = (x, j) => arrondiLot(x.uj * j, x.i);
    if (C3) G.d.commandes.push({ id: SCEN + 'cmd-route', jour: hier, fournisseur: C3.i.fournisseur || '', lignes: [[C3.id, pack(C3, 7)]], statut: 'envoyee', recue: '', source: `Rupture ${C3.i.nom} (démo) : stock sous le minimum, commande urgente`, confirme: hier, par: 'admin (démo)', paiement: 'livraison' });
    if (C4) G.d.commandes.push({ id: SCEN + 'cmd-panier', jour: auj(), fournisseur: 'Fournisseur de secours (démo)', lignes: [[C4.id, pack(C4, 5)]], statut: 'panier', recue: '', source: `Rupture ${C4.i.nom} (démo) : fournisseur habituel en rupture, plan B` });
    G.scen = { a: A1.id, b: B1.id, c3: C3 && C3.id, c4: C4 && C4.id }; G.memo = null; };
  /* the demo card that walks through the four cases, with each case's live state and its action */
  const blocRuptures = () => { if (!G.demo || !G.scen || !platsVisible()) return ''; const S = G.scen, T = reaprovTous(), M = stockAtelierMin(), x = id => T.find(y => y.r.id === id), lieu = (id, b) => ((x(id) || {}).lieux || []).find(y => y.b === b);
    const st = (ok, txt) => `<span class="pl-st ${ok ? 'ok' : 'rouge'}"><span aria-hidden="true">${ok ? '✓' : '!'}</span> ${txt}</span>`, va = (id, t) => `<a href="#${id}" class="btn" data-at-va="${id}">${t}</a>`;
    const out = [];
    { const X = x(S.a), l = lieu(S.a, 'antibes'); if (X && l) { const ok = l.s.q != null && l.s.q >= l.min;
      out.push(['Une boutique passe sous son minimum, la cuisine centrale a du stock', `${esc(X.r.nom)} à Antibes : <b>${nb(l.s.q ?? 0, 0)}</b> en rayon pour un mini de ${nb(l.min, 0)} (${seuilB('antibes')} j de ventes). La cuisine centrale a <b>${nb(X.pret, 0)}</b> portions prêtes.`, ok ? st(true, 'livré : au-dessus du minimum') : st(false, 'sous le minimum'), 'Livrer jusqu’au maxi sans attendre la prochaine livraison fixe, en prenant d’abord les portions à la date limite la plus proche.', ok ? '' : `<button type="button" class="btn vert" data-livrer="${X.r.id}:antibes">🚚 Livrer Antibes</button>`]); } }
    { const X = x(S.b); if (X) { const ls = X.lieux.map(l => `${BTQ[l.b].split(' ')[0]} <b>${nb(l.s.q ?? 0, 0)}</b> / mini ${nb(l.min, 0)}`).join(' · ');
      out.push([X.pret > 0 ? 'Les deux boutiques manquent d’un plat, le stock central ne suffit pas' : 'Les deux boutiques manquent d’un plat, rien n’est prêt',`${esc(X.r.nom)} : ${ls}. Stock central : <b>${nb(X.pret, 0)}</b> portion(s).`, X.aFaire ? st(false, `${nb(X.produire - X.planifie, 0)} portions à produire`) : st(true, `planifié : ${nb(X.planifie, 0)} portions demain`), 'Produire demain ce qui manque aux deux boutiques + le stock de sécurité de la cuisine centrale, en fournées entières ; les ingrédients qui manquent pour cette fournée partent au panier.', X.aFaire ? `<button type="button" class="btn vert" data-cmd="${X.r.id}">Produire ${nb(X.produire - X.planifie, 0)}</button>` : X.planifie > 0 ? `<button type="button" class="btn" data-cmd-voir="${X.r.id}">Voir la commande</button>` : '']); } }
    { const c = M.find(y => y.id === S.c3), o = G.d.commandes.find(y => y.id === SCEN + 'cmd-route'); if (c) {
      out.push(['Un ingrédient passe sous le minimum, une commande est déjà en route', `${esc(c.i.nom)} : <b>${qte(c.st, c.i.unite)}</b> à la cuisine centrale (${nb(c.jours, 1)} j) pour un minimum de ${qte(c.M, c.i.unite)}. ${o && o.statut === 'envoyee' ? `En route : ${qte(c.rt, c.i.unite)} chez ${esc(o.fournisseur || 'le fournisseur')}, confirmée hier.` : ''}`, o && o.statut === 'recue' ? st(true, 'reçue : stock remonté') : `<span class="pl-st orange"><span aria-hidden="true">!</span> sous le minimum · commande en route</span>`, 'Ne pas commander deux fois : la quantité en route compte déjà. À la livraison, « Reçue » l’ajoute au stock et enregistre la facture.', o && o.statut === 'envoyee' ? va('at-cmd', 'Recevoir la commande') : '']); } }
    { const c = M.find(y => y.id === S.c4), o = G.d.commandes.find(y => y.id === SCEN + 'cmd-panier'); if (c) {
      out.push(['Un ingrédient manque et le fournisseur habituel est en rupture', `${esc(c.i.nom)} : <b>${qte(c.st, c.i.unite)}</b> (${nb(c.jours, 1)} j) pour un minimum de ${qte(c.M, c.i.unite)}. Fournisseur habituel : ${esc(c.i.fournisseur || '–')}, en rupture.`, o && o.statut === 'panier' ? `<span class="pl-st orange"><span aria-hidden="true">!</span> au panier, à confirmer</span>` : o ? st(true, 'commande confirmée') : st(false, 'sous le minimum'), 'Plan B : commande au fournisseur de secours (fiche Stock › Fournisseurs), mise au panier ; un administrateur la confirme et choisit le paiement.', o && o.statut === 'panier' ? va('g-panier', 'Voir le panier') : '']); } }
    if (!out.length) return '';
    return `<section class="carte at-rupt" id="at-rupt"><h2>Ruptures : comment l’Atelier les gère <small class="pastille">exemple (démo)</small></h2>
      <p class="aide">Quatre ruptures d’exemple, recréées à chaque ouverture de la page avec la date du jour et jamais enregistrées. Les boutons marchent comme en vrai : essayez-les.</p>
      <ol class="at-rupt-l">${out.map(([t, faits, etat, regle, btn]) => `<li><div class="at-rupt-t"><b>${t}</b>${etat}</div><p>${faits}</p><p class="aide"><b>Ce que fait l’Atelier :</b> ${regle}</p>${btn ? `<div class="rang">${btn}</div>` : ''}</li>`).join('')}</ol></section>`; };
  /* ═════════ ATELIER WORKFLOW DEMO (owner, 4 Dec 2026: "move the demo cycle into Atelier and create a detailed workflow,
     step by step, showing how it works from shortage, shipping, producing and supply order, with different scenarios and
     mockup data"). Five scenarios with fixed example figures (they do not read nor write the owner's data), each a chain of
     steps: what happens, the figures, the rule the Atelier applies, the button that does it, and "Voir dans la page" to
     highlight that real block. Shown in V1 and V2, with or without demo data. Nothing is saved. */
  const PH = { rupture: ['🔴', 'Rupture'], livraison: ['🚚', 'Livraison'], production: ['🍳', 'Production'], commande: ['🧺', 'Commande fournisseur'], reception: ['📦', 'Réception'], client: ['🧾', 'Commande client'] };
  const C_KPI = ['.v2-kpi > div:first-child', '#at-min-etat'], C_TAB = ['.v2-t', '#plats'], C_LIVR = ['.v2-t [data-livrer]', '#plats'], C_CENT = ['.v2-voie:nth-child(2)', '#at-min-etat'], C_PROD = ['.v2-etapes > li:nth-child(2)', '#at-cmd'], C_PAN = ['.v2-panier', '.v2-etapes > li:nth-child(3)', '#at-cmd'], C_RECU = ['.v2-etapes > li:nth-child(4)', '#at-cmd'], C_CAL = ['.v2-cal', '#at-planning'], C_REC = ['.v2-voie:nth-child(1) .at-recep', '.v2-voie:nth-child(1)', '#plats'];
  const tabWf = (tete, lignes) => `<div class="v-defile"><table class="v-tab wf-t"><thead><tr>${tete.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${lignes.map(l => `<tr>${l.map((c, k) => `<td${k ? '' : ' class="wf-l"'}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const ko = t => `<span class="pl-st rouge"><span aria-hidden="true">!</span> ${t}</span>`, okW = t => `<span class="pl-st ok"><span aria-hidden="true">✓</span> ${t}</span>`, orW = t => `<span class="pl-st orange"><span aria-hidden="true">!</span> ${t}</span>`;
  const SCENARIOS = () => [
    { id: 'livrer', titre: 'Livrer depuis le stock central', resume: 'Bo bun à Antibes sous son minimum, la cuisine centrale a des portions prêtes : une livraison suffit.', pas: [
      ['rupture', 'Antibes passe sous son minimum', 'Le bo bun se vend 6 fois par jour à Antibes. Le mini (zone de sécurité) est de 1,5 jour de ventes = 9 portions.', tabWf(['Antibes · Bo bun', 'Portions'], [['Livré par la cuisine centrale', '30'], ['− ventes de caisse', '24'], ['− commandes en ligne', '2'], ['<b>= en rayon</b>', '<b>4</b>'], ['Mini · maxi', '9 · 18'], ['État', ko('sous le minimum')]]), 'En rayon = livré − ventes de caisse − commandes en ligne. Sous le mini, la ligne passe en rouge et le compteur « plats sous le minimum » monte.', 'Rien à cliquer : l’alerte est calculée à chaque vente reçue de la caisse.', C_KPI],
      ['livraison', 'La cuisine centrale a du stock', 'Avant de produire, l’Atelier regarde les plats prêts à la cuisine centrale.', tabWf(['Cuisine centrale · Bo bun', ''], [['Portions prêtes', '40 (2 fournées de 20)'], ['Produites', 'hier · date limite dans 2 jours'], ['Stock de sécurité', '20 portions'], ['Dish total time to live', '1 j en cuisine + 2 j en boutique = 3 j ' + okW('≤ 3 j')]]), 'On livre d’abord les portions à la date limite la plus proche, et jamais un plat qui dépasserait 3 jours entre la production et la vente.', 'Colonne « Cuisine centrale » du cockpit.', C_CENT],
      ['livraison', 'Livrer jusqu’au maxi', 'Antibes est livrée le lundi et le jeudi, mais un plat sous sa zone de sécurité part sans attendre le jour fixe.', tabWf(['', 'Avant', 'Livré', 'Après'], [['Antibes en rayon', '4', '+14', '<b>18</b> (maxi)'], ['Cuisine centrale', '40', '−14', '<b>26</b>']]), 'Une livraison remonte le plat à son maxi (3 jours de ventes), pas plus : moins de pertes, moins de trajets.', 'Bouton « 🚚 livrer » sur la ligne du plat.', C_LIVR],
      ['reception', 'Antibes confirme la réception', 'À l’arrivée, la boutique compte et confirme : 14 reçues sur 14.', tabWf(['Antibes', 'Portions'], [['Envoyées', '14'], ['Reçues', '14'], ['Écart (perte)', '0']]), 'Un manque à la réception est enregistré comme perte, au prix de revient du plat.', 'Bloc « Réceptions à confirmer » des boutiques.', C_REC],
      ['production', 'Pas de production nécessaire', 'Il reste 26 portions à la cuisine centrale, au-dessus de son stock de sécurité (20).', tabWf(['Cuisine centrale', ''], [['Prêtes après livraison', '26'], ['Stock de sécurité', '20'], ['À produire', okW('rien')]]), 'On ne produit que sous le stock de sécurité, et en fournées entières.', 'Le plat affiche « ✓ couvert ».', C_TAB]] },
    { id: 'produire', titre: 'Produire : rien n’est prêt', resume: 'Nems presque épuisés dans les deux boutiques, 0 portion à la cuisine centrale : production demain puis livraison.', pas: [
      ['rupture', 'Les deux boutiques manquent de nems', 'Sophia vend 8 nems (portions) par jour, Antibes 6.', tabWf(['Nems', 'En rayon', 'Mini', 'Maxi', 'État'], [['Sophia', '3', '8', '16', ko('sous le minimum')], ['Antibes', '4', '9', '18', ko('sous le minimum')]]), 'Deux boutiques sous leur mini en même temps : la livraison doit couvrir les deux.', 'Compteur « plats sous le minimum » : 1 · 1.', C_KPI],
      ['livraison', 'Livraison impossible aujourd’hui', 'La cuisine centrale n’a aucune portion prête.', tabWf(['Cuisine centrale · Nems', ''], [['Portions prêtes', '0'], ['Stock de sécurité', '28 (2 j des deux boutiques)'], ['État', ko('sous le stock de sécurité')]]), 'Pas de stock central : on ne peut pas livrer, il faut produire.', 'Colonne « Cuisine centrale » : compteur « plats prêts sous le minimum ».', C_CENT],
      ['production', 'Calculer la fournée de demain', 'L’Atelier additionne ce qui manque aux deux boutiques et le stock de sécurité de la cuisine centrale.', tabWf(['Besoin', 'Portions'], [['Sophia : maxi 16 − 3', '13'], ['Antibes : maxi 18 − 4', '14'], ['Stock de sécurité central', '28'], ['Total', '55'], ['<b>En fournées entières de 10</b>', '<b>60</b>']]), 'Produire = besoins des boutiques + stock de sécurité, arrondi à la fournée entière.', 'Bouton « Produire 60 » sur la ligne du plat, ou « Tout produire » (étape 2).', C_PROD],
      ['commande', 'Ingrédients : tout est en stock', 'La fiche du plat (pour 10 portions) × 6 donne les ingrédients de la fournée.', tabWf(['Ingrédient', 'Fiche ×10', 'Pour 60', 'En stock', ''], [['Porc haché', '0,8 kg', '4,8 kg', '7 kg', okW('ok')], ['Galettes de riz', '20', '120', '300', okW('ok')], ['Vermicelles', '0,2 kg', '1,2 kg', '3 kg', okW('ok')], ['Carottes', '0,3 kg', '1,8 kg', '4 kg', okW('ok')]]), 'Seuls les ingrédients qui manquent partent au panier. Ici rien : aucune commande fournisseur.', 'Étape 3 « Confirmer les commandes fournisseurs » : panier vide.', C_PAN],
      ['livraison', 'Demain : produire puis livrer', 'La fournée sort le matin ; les ingrédients sont retirés du stock.', tabWf(['', 'Livré', 'Après'], [['Sophia', '+13', '16 (maxi)'], ['Antibes', '+14', '18 (maxi)'], ['Cuisine centrale', '60 − 27', '33 ' + okW('≥ 28')]]), 'Chaque livraison remonte le plat au maxi ; le reste devient le stock de sécurité.', 'Tableau « Livraisons · 7 prochains jours ».', C_CAL]] },
    { id: 'manque', titre: 'Production bloquée : il manque un ingrédient', resume: 'Bo bun à Sophia, pas assez de crevettes pour la fournée : commande fournisseur urgente, réception, puis production.', pas: [
      ['rupture', 'Sophia passe sous son minimum', 'Le bo bun se vend 12 fois par jour à Sophia : mini 12, maxi 24.', tabWf(['Bo bun', 'En rayon', 'Mini', 'Prêtes en cuisine'], [['Sophia', '5 ' + ko('sous le mini'), '12', '6']]), 'Sous le mini, l’Atelier livre ce qui est prêt et produit le reste.', 'Ligne rouge dans « Boutiques · plats en rayon ».', C_KPI],
      ['livraison', 'Livrer les 6 portions prêtes', 'Mieux vaut 6 portions tout de suite que rien jusqu’à demain.', tabWf(['', 'Avant', 'Après'], [['Sophia en rayon', '5', '11 ' + orW('encore sous le mini')], ['Cuisine centrale', '6', '0']]), 'Livraison partielle : on livre ce qu’on a, le manque passe en production.', 'Bouton « 🚚 livrer ».', C_LIVR],
      ['production', 'Calculer la fournée', 'Besoin : Sophia jusqu’au maxi + stock de sécurité central.', tabWf(['Besoin', 'Portions'], [['Sophia : maxi 24 − 11', '13'], ['Stock de sécurité (2 j × 18 / jour)', '36'], ['<b>Fournées de 10</b>', '<b>50</b>']]), 'La fournée est calculée, puis l’Atelier vérifie chaque ingrédient de la fiche.', 'Bouton « Produire 50 ».', C_PROD],
      ['commande', 'Il manque 3 kg de crevettes', 'Fiche de 10 : 0,9 kg de crevettes. Pour 50 : 4,5 kg. En stock : 1,5 kg.', tabWf(['Ingrédient', 'Pour 50', 'En stock', 'Manque', 'Commandé'], [['Crevettes', '4,5 kg', '1,5 kg', ko('3 kg'), '<b>4 kg</b> (2 colis de 2 kg)'], ['Vermicelles', '1 kg', '3 kg', '–', '–'], ['Herbes', '0,5 kg', '0,8 kg', '–', '–']]), '« Produire » met au panier seulement ce qui manque, arrondi au colis du fournisseur. Les produits frais partent mardi et vendredi ; une rupture part en commande urgente.', 'Panier à confirmer : l’administrateur choisit le paiement et confirme.', C_PAN],
      ['reception', 'Réception des crevettes', 'Le fournisseur (délai 1 jour) livre le lendemain matin.', tabWf(['Commande', ''], [['Crevettes', '4 kg × 18 € = 72 € HT'], ['Stock après réception', '5,5 kg ' + okW('assez pour 50')], ['Comptabilité', 'facture de 72 € HT ajoutée seule']]), '« Reçue » ajoute le stock et enregistre la facture en Comptabilité.', 'Étape 4 « Recevoir les livraisons ».', C_RECU],
      ['livraison', 'Produire 50 et livrer Sophia', 'La fournée sort à 10 h ; Sophia est remontée à son maxi.', tabWf(['', 'Après'], [['Sophia en rayon', '11 + 13 = 24 (maxi)'], ['Cuisine centrale', '50 − 13 = 37 ' + okW('≥ 36')]]), 'Le cycle est bouclé : rupture → livraison partielle → production → achat → réception → livraison.', 'Tableau « Livraisons · 7 prochains jours ».', C_CAL]] },
    { id: 'planb', titre: 'Fournisseur en rupture : plan B', resume: 'Galettes de riz sous le minimum, le fournisseur habituel n’en a plus : commande au fournisseur de secours.', pas: [
      ['rupture', 'Galettes de riz sous le minimum', 'La cuisine centrale utilise 300 galettes par jour. Son minimum : 3 jours.', tabWf(['Galettes de riz', ''], [['En stock', '120 (0,4 jour)'], ['Minimum de la cuisine centrale', '900 (3 j)'], ['État', ko('sous le minimum')]]), 'Un ingrédient sous son minimum bloque les prochaines fournées de nems et de rouleaux.', 'Colonne « Cuisine centrale » : ingrédients sous le minimum.', C_CENT],
      ['commande', 'Le fournisseur habituel est en rupture', 'Asia Frais (sec, commandé le lundi) répond : plus de galettes avant mardi prochain.', tabWf(['Fournisseur', 'Délai', 'État'], [['Asia Frais (habituel)', '2 j', ko('en rupture 7 jours')], ['Tang Frères (secours)', '1 j', okW('disponible · prix +8 %')]]), 'Chaque fournisseur a sa fiche (Stock › Fournisseurs) : ce qu’il livre, son délai, et un fournisseur de secours.', 'Stock › Fournisseurs : fournisseur de secours et plan B.', C_CENT],
      ['commande', 'Commander au fournisseur de secours', 'Commande de 1 000 galettes (2 colis de 500) chez Tang Frères, mise au panier avec la note « plan B ».', tabWf(['Panier', ''], [['Fournisseur', 'Tang Frères (secours)'], ['Quantité', '1 000 galettes'], ['Montant', '46 € HT'], ['État', orW('à confirmer')]]), 'Une commande au panier n’est envoyée qu’après confirmation d’un administrateur, qui choisit le paiement.', 'Panier à confirmer : « Confirmer ».', C_PAN],
      ['reception', 'Réception et facture', 'Livraison le lendemain : 1 000 galettes reçues.', tabWf(['', ''], [['Stock après réception', '1 120 (3,7 j) ' + okW('au-dessus du minimum')], ['Comptabilité', 'facture 46 € HT'], ['Boon OS', orW('prix +8 % signalé')]]), 'Une hausse de prix de plus de 5 % apparaît dans Boon OS ; on repasse au fournisseur habituel dès qu’il est livré.', 'Étape 4 « Recevoir les livraisons ».', C_RECU],
      ['production', 'Les fournées reprennent', 'Les nems et rouleaux de printemps peuvent être produits normalement.', tabWf(['Plat', 'Fournée'], [['Nems', okW('possible')], ['Rouleaux de printemps', okW('possible')]]), 'Aucune boutique n’a manqué : le stock de sécurité a couvert le jour de délai.', 'Ligne du plat : « ✓ couvert » ou « Produire ».', C_PROD]] },
    { id: 'groupe', titre: 'Grosse commande client : 40 bo bun vendredi', resume: 'Un déjeuner d’équipe commandé sur le site : production planifiée, ingrédients ajoutés à la commande de produits frais, livraison le jour même.', pas: [
      ['client', 'Commande de 40 bo bun', 'Une entreprise commande 40 bo bun sur le site, à retirer à Sophia vendredi à 12 h, payés en ligne.', tabWf(['Commande', ''], [['Plat', 'Bo bun × 40'], ['Retrait', 'Sophia · vendredi 12 h'], ['Paiement', okW('payée en ligne')]]), 'Les commandes du site arrivent dans l’onglet Commandes ; elles comptent comme des ventes.', 'Onglet Commandes : la commande et son statut.', C_TAB],
      ['rupture', 'Le rayon de vendredi ne suffit pas', 'Les commandes en ligne sont retirées du stock en rayon.', tabWf(['Sophia · Bo bun vendredi', 'Portions'], [['Prévu en rayon', '22'], ['− commande de groupe', '40'], ['<b>= manque</b>', ko('18 + le mini de 12')]]), 'En rayon = livré − ventes de caisse − commandes en ligne : une grosse commande crée la rupture à l’avance.', 'Ligne du plat dans « Boutiques · plats en rayon ».', C_KPI],
      ['production', 'Production jeudi pour vendredi', 'Jeudi, l’Atelier produit le manque + le mini + le stock de sécurité.', tabWf(['Besoin', 'Portions'], [['Commande de groupe (manque)', '18'], ['Mini de Sophia', '12'], ['Stock de sécurité', '30'], ['<b>Fournées de 10</b>', '<b>60</b>']]), 'Produite jeudi, vendue vendredi : 1 jour, bien sous le dish total time to live de 3 jours.', 'Bouton « Produire » sur la ligne du plat.', C_PROD],
      ['commande', 'Ingrédients dans la commande de mardi', 'Les produits frais partent le mardi et le vendredi : la commande de mardi est augmentée.', tabWf(['Ingrédient', 'En plus', 'Fournisseur'], [['Crevettes', '+5 kg', 'Metro (frais)'], ['Herbes fraîches', '+1 kg', 'Primeur'], ['Vermicelles', 'en stock', '–']]), 'Avec quelques jours d’avance, pas de commande urgente : tout part avec la commande normale.', 'Panier : commande de produits frais.', C_PAN],
      ['livraison', 'Livraison vendredi matin, retrait à 12 h', 'Sophia reçoit 60 portions ; 40 sont remises au client.', tabWf(['Sophia · vendredi', 'Portions'], [['Livrées', '60'], ['− commande de groupe', '40'], ['En rayon pour la journée', '20 ' + okW('≥ mini 12')]]), 'Vente comptée, ingrédients sortis du stock, facture fournisseur et chiffre d’affaires en Comptabilité.', 'Tableau « Livraisons · 7 prochains jours ».', C_CAL]] }];
  /* V5 demos rebuilt from scratch (owner, 4 Dec 2026: "rebuild the 2 demos from scratch" for V5): three short example
     scenarios, each step = one of the six rules, with fixed example figures (they never read nor write the owner's data) */
  Object.assign(PH, { r1: ['🧾', '1 · Stock boutique'], r2: ['🔴', '2 · Minimum 2 jours'], r3: ['🚚', '3 · Livraison'], r4: ['🍳', '4 · Production'], r5: ['🧂', '5 · Ingrédients 7 j'], r6: ['🧺', '6 · Commande'] });
  const R5 = n => [`#v5-r${n}`];
  const SCENARIOS5 = () => [
    { id: 'semaine', titre: 'Une semaine normale', resume: 'Bo bun (se garde 6 jours) : les 6 règles s’enchaînent pour la livraison du jeudi, sans rupture.', pas: [
      ['r1', 'Ventes et commandes › stock des boutiques', 'Mercredi soir, après les ventes du jour.', tabWf(['Bo bun', 'Antibes', 'Sophia'], [['Livré lundi', '36', '72'], ['− ventes de caisse', '24', '50'], ['− commandes en ligne', '2', '2'], ['<b>= en rayon</b>', '<b>10</b>', '<b>20</b>']]), 'Le stock en rayon se met à jour à chaque vente de caisse et commande en ligne.', 'Règle 1 : tableau du stock en rayon.', R5(1)],
      ['r2', 'Au-dessus de 2 jours : pas de rupture', 'Antibes vend 6 bo bun par jour, Sophia 12.', tabWf(['', 'En rayon', 'Minimum (2 j)', 'État'], [['Antibes', '10', '12', ko('sous 2 jours demain matin')], ['Sophia', '20', '24', ko('sous 2 jours')]]), 'SI moins de 2 jours de ventes ALORS rupture. Ici la livraison de jeudi arrive le matin : elle suffit, rien d’urgent si la cuisine n’a rien de prêt.', 'Règle 2 : liste des plats sous 2 jours.', R5(2)],
      ['r3', 'Livraison du jeudi', 'Jeudi › lundi = 4 jours. Objectif = 2 + 4 = 6 jours de ventes.', tabWf(['Jeudi', 'Stock attendu', 'Objectif (6 j)', 'À livrer'], [['Antibes', '10', '36', '<b>26</b>'], ['Sophia', '20', '72', '<b>52</b>']]), 'Chaque livraison remonte la boutique à 2 jours + les jours jusqu’à la livraison suivante : elle ne passe jamais sous 2 jours.', 'Règle 3 : tableau de la prochaine livraison.', R5(3)],
      ['r4', 'Production du mercredi', 'La cuisine centrale produit la veille de la livraison.', tabWf(['Bo bun', 'Portions'], [['Livraisons (26 + 52)', '78'], ['+ sécurité 1 jour (6 + 12)', '18'], ['− déjà prêt', '10'], ['<b>À produire (fournées de 10)</b>', '<b>90</b>']]), 'Production = livraisons + 1 jour de sécurité − prêt, en fournées entières.', 'Règle 4 : bouton « Produire pour la livraison ».', R5(4)],
      ['r5', 'Ingrédients : 7 jours couverts', 'Bo bun : 90 g de crevettes par portion, 18 portions par jour.', tabWf(['Crevettes', ''], [['Par jour', '1,6 kg'], ['Objectif 7 jours', '11,3 kg'], ['En stock', '12 kg ' + okW('7,4 j')]]), 'SI le stock couvre moins de 7 jours de production ALORS il manque. Ici non.', 'Règle 5 : tableau des ingrédients.', R5(5)],
      ['r6', 'Commande du lundi : rien pour les crevettes', 'La commande de la semaine ne prend que ce qui manque pour revenir à 7 jours.', tabWf(['Crevettes', ''], [['Objectif + délai (7 + 1 j)', '13 kg'], ['− stock − en route', '12 kg'], ['À commander', '1 kg › <b>2 kg</b> (colis)']]), 'Quantité = objectif + délai − stock − en route, arrondie au colis ; l’administrateur confirme.', 'Règle 6 : « Mettre la commande au panier ».', R5(6)]] },
    { id: 'urgence', titre: 'Rupture avant la livraison', resume: 'Nems à Antibes sous 2 jours un samedi : livrés tout de suite depuis le stock de sécurité, puis remis à niveau lundi.', pas: [
      ['r1', 'Stock d’Antibes samedi midi', 'Un gros midi : 14 nems vendus.', tabWf(['Nems · Antibes', ''], [['En rayon', '4'], ['Ventes par jour', '6']]), 'Chaque vente baisse le stock en rayon.', 'Règle 1.', R5(1)],
      ['r2', 'Sous 2 jours : rupture', 'Minimum = 2 × 6 = 12. Il en reste 4.', tabWf(['Nems · Antibes', ''], [['Minimum (2 j)', '12'], ['En rayon', '4 ' + ko('rupture')], ['Prêt à la cuisine centrale', '15 (sécurité)']]), 'SI sous 2 jours ET la cuisine centrale en a de prêts ALORS livraison tout de suite, jusqu’à 2 jours + jours avant la prochaine livraison (lundi).', 'Règle 2 : bouton « 🚚 Livrer maintenant ».', R5(2)],
      ['r2', 'Livrer maintenant', 'Objectif jusqu’à lundi : 2 + 2 jours = 24. Il y a 15 prêts.', tabWf(['', 'Avant', 'Après'], [['Antibes en rayon', '4', '19 ' + okW('≥ 12')], ['Cuisine centrale', '15', '0']]), 'On livre ce qui est prêt, le reste attend la livraison de lundi.', 'Règle 2 : « 🚚 Livrer ».', R5(2)],
      ['r4', 'Dimanche : la production refait la sécurité', 'La production de dimanche (veille de lundi) ajoute le stock de sécurité utilisé.', tabWf(['Nems', 'Portions'], [['Livraisons de lundi', '42'], ['+ sécurité 1 jour', '14'], ['− prêt', '0'], ['<b>À produire</b>', '<b>60</b>']]), 'La sécurité utilisée samedi est reconstituée avant la livraison suivante.', 'Règle 4.', R5(4)]] },
    { id: 'ingredient', titre: 'Ingrédient sous 7 jours', resume: 'Galettes de riz (sec) : il en reste pour 3 jours ; la commande du lundi remet 7 jours + le délai du fournisseur.', pas: [
      ['r5', 'Galettes de riz : 3 jours de stock', '300 galettes par jour pour les nems et les rouleaux.', tabWf(['Galettes de riz', ''], [['Par jour', '300'], ['Objectif 7 jours', '2 100'], ['En stock', '900 ' + ko('3 j')], ['En route', '0']]), 'SI moins de 7 jours ALORS il manque : la cuisine ne tiendrait pas la semaine sans nouvelle livraison.', 'Règle 5 : ligne rouge.', R5(5)],
      ['r6', 'Commande du lundi', 'Délai du fournisseur : 2 jours.', tabWf(['Calcul', 'Galettes'], [['Objectif + délai (7 + 2 j)', '2 700'], ['− stock − en route', '900'], ['= 1 800 › colis de 500', '<b>2 000</b>'], ['Montant', '92 € HT']]), 'Une commande par fournisseur, au panier.', 'Règle 6 : « Mettre la commande au panier ».', R5(6)],
      ['r6', 'L’administrateur confirme', 'Il choisit le paiement (à la livraison) et confirme : la commande part.', tabWf(['Panier', ''], [['Fournisseur', 'Asia Frais'], ['État', okW('confirmée, en route')]]), 'Rien ne part sans la confirmation de l’administrateur.', 'Panier à confirmer : « Confirmer ».', R5(6)],
      ['r5', 'Mercredi : réception', '« Reçue » ajoute le stock et la facture en Comptabilité.', tabWf(['Galettes', ''], [['Stock mercredi matin', '300 (1 j)'], ['+ reçues', '2 000'], ['= stock', '2 300 ' + okW('7,7 j')]]), 'Après chaque commande, le stock couvre de nouveau 7 jours.', 'Commandes en route : « Recevoir ».', R5(5)]] }];
  /* V6 demos (owner, 4 Dec 2026: "make demo fit to V6"): the worked examples of the owner's "Mode d'emploi Atelier" with fixed
     figures (they never read nor write the owner's data), each step = one of the six steps of the recommended strategy */
  Object.assign(PH, { s1: ['🧾', '1 · Compter'], s2: ['📅', '2 · Calendrier'], s3: ['⏱', '3 · Assez jusqu’à la livraison ?'], s4: ['🍳', '4 · Cuisiner'], s5: ['🧺', '5 · Acheter'], s6: ['✅', '6 · Vérifier'] });
  /* "I don't understand what those steps are for, what is panier? make the process stupid simple" (owner, 4 Dec 2026): one plain
     sentence per step saying what it is for, and the words used, explained */
  const BUT6 = { s1: 'Savoir combien de plats il reste vraiment dans chaque boutique.', s2: 'Savoir quels jours chaque boutique est ouverte et combien elle va vendre.', s3: 'Vérifier que chaque livraison suffit jusqu’à la suivante, sans garder un plat trop vieux.', s4: 'Décider combien de portions la cuisine de Sophia prépare, et vérifier qu’on a les ingrédients et le temps.', s5: 'Acheter aux fournisseurs juste les ingrédients qui manquent.', s6: 'Vérifier que tout est bien arrivé et que ça marche.' };
  const ETAPES6 = [['🧾', 'Compter', 'Chaque soir, la boutique compte ses plats.'], ['📅', 'Calendrier', 'Quels jours chaque boutique est ouverte.'], ['⏱', 'Assez ?', 'Chaque livraison doit tenir jusqu’à la suivante.'], ['🍳', 'Cuisiner', 'Sophia prépare ce qui manque, les meilleures ventes d’abord.'], ['🧺', 'Acheter', 'La liste de courses (le panier) part chez les fournisseurs après accord.'], ['✅', 'Vérifier', 'La boutique confirme ce qu’elle a reçu.']];
  const MOTS6 = [['Panier', 'la liste de courses pour les fournisseurs : le chef la prépare, l’administrateur la valide, puis la commande part.'], ['Tournée', 'le trajet de la cuisine de Sophia vers la boutique d’Antibes (mardi et vendredi).'], ['Plat A', 'un des plats qui rapportent le plus (80 % du chiffre) : il ne doit jamais manquer.'], ['Lot', 'des portions préparées ensemble, prêtes à 8 h : elles se gardent 2 jours sauf si le chef règle autre chose.'], ['Jour de secours', 'un jour de ventes en plus pour les plats A, au cas où la livraison suivante ne viendrait pas.'], ['Écart', 'la différence entre ce que la boutique devrait avoir et ce qu’elle compte.']];
  const R6 = n => [`#v6-r${n}`];
  /* "forget the scenarios, it's confusing; create a demo that explains how it works", then "explain each step of the logic of
     the pipeline, focus, no distraction" (owner, 5 Dec 2026): one card, the 6 steps of the pipeline in order, each = what goes
     in › the rule › what comes out, with ONE running example (Bò bún at Antibes) whose output feeds the next step */
  const PIPE6 = () => { const c = (t, k = '') => `<span class="x6-ch ${k}">${t}</span>`, op = t => `<span class="x6-op">${t}</span>`;
    return [
      { t: 'Combien il reste ?', ent: 'Ce qu’on avait, ce qu’on a reçu, vendu et jeté.', regle: 'Il reste = avant + reçu − vendu − jeté. Le soir, on compte. Si ça ne colle pas, Boon OS met un drapeau rouge 🚩.', sort: 'Le stock de chaque plat, dans chaque boutique.',
        ex: `${c('6 avant')}${op('+')}${c('24 reçus')}${op('−')}${c('23 vendus')}${op('−')}${c('2 jetés')}${op('=')}${c('5', 'b')}<br>${c('on compte 4')}${op('→')}${c('🚩 Boon OS : 1 manquant', 'r')}${op('→')}${c('il reste 4', 'v')}`, sel: '#v6-r1' },
      { t: 'Combien on va vendre ?', ent: 'Les ventes des 4 derniers mardis (ou mercredis…).', regle: 'On fait la moyenne. Boutique fermée = 0.', sort: 'Les ventes prévues, jour par jour.',
        ex: `${c('24, 27, 25, 28')}${op('→')}${c('mardi : 26', 'b')}${op('·')}${c('mercredi : 22', 'b')}`, sel: '#v6-r2' },
      { t: 'Combien et quand livrer ?', ent: 'Ce qu’il reste et ce qu’on va vendre jusqu’à la prochaine livraison.', regle: 'On livre ce qu’on va vendre, moins ce qu’il reste. Un plat se garde 2 jours. Pas assez ? Alerte rouge.', sort: 'Combien livrer à chaque boutique, et quand : le calendrier production et livraisons, en haut de la page, montre la prochaine tournée.',
        ex: `${c('mardi 26')}${op('+')}${c('mercredi 22')}${op('−')}${c('il reste 4')}${op('=')}${c('44 à livrer', 'b')}`, sel: '#v6-r3' },
      { t: 'Combien cuisiner ?', ent: 'Ce qu’il faut livrer aux deux boutiques.', regle: 'On cuisine ce qu’il faut livrer, moins ce qui est déjà prêt. Les plats qui se vendent le plus d’abord.', sort: 'La liste du chef.',
        ex: `${c('Antibes 44')}${op('+')}${c('Sophia 20')}${op('−')}${c('6 déjà prêts')}${op('→')}${c('60 à cuisiner', 'b')}`, sel: '#v6-r4' },
      { t: 'Quoi acheter ?', ent: 'Les recettes et le stock de la cuisine.', regle: 'On garde toujours 7 jours d’ingrédients. Ce qui manque va dans le panier (= la liste de courses). Le patron valide.', sort: 'Le panier (la liste de courses) : le patron le valide, puis il part chez les fournisseurs.',
        ex: `${c('herbes : il faut 12 kg pour 7 jours')}${op('−')}${c('on a 9 kg')}${op('→')}${c('3 kg au panier', 'b')}${op('→')}${c('le patron valide ✓', 'v')}`, sel: '#v6-r5' },
      { t: 'Livrer et vérifier', ent: 'Les plats cuisinés.', regle: 'Le chef livre. La boutique compte et clique « Reçu ».', sort: 'Le stock est à jour. On recommence à l’étape 1.',
        ex: `${c('44 livrés')}${op('→')}${c('44 reçus ✓', 'v')}${op('→')}${c('il reste 4 + 44 = 48', 'b')}${op('↺')}${c('étape 1 ce soir')}`, sel: '#v6-r6' }]; };
  const blocExplique6 = () => { const E = PIPE6(), N = E.length, w = G.wf = G.wf && G.wf.v === 'v6' ? G.wf : { s: 0, i: 0, plie: false, v: 'v6' }, i = Math.min(w.i, N - 1), e = E[i];
    return `<section class="carte wf x6" id="wf" aria-label="Comment marche l’Atelier">
      <div class="wf-tete"><h2>▶ Comment ça marche : 6 questions, dans l’ordre</h2><button type="button" class="lien" id="wf-plie" aria-expanded="${!w.plie}">${w.plie ? 'Afficher' : 'Replier'}</button></div>
      ${w.plie ? '' : `<ol class="x6-fil">${E.map((x, k) => `<li class="${k === i ? 'ici' : k < i ? 'fait' : ''}"><button type="button" data-wf-i="${k}"${k === i ? ' aria-current="step"' : ''}><b>${k + 1}</b> ${x.t}</button></li>`).join('')}</ol>
      <article class="x6-pas" aria-live="polite"><p class="tour-n">Étape ${i + 1} sur ${N}</p><h3>${e.t}</h3>
        <div class="x6-flux"><div><b>On part de</b><p>${e.ent}</p></div><span class="x6-fl" aria-hidden="true">›</span><div class="x6-r"><b>Le calcul</b><p>${e.regle}</p></div><span class="x6-fl" aria-hidden="true">›</span><div><b>Résultat</b><p>${e.sort}</p></div></div>
        <div class="x6-ex"><b>Exemple · Bò bún à Antibes</b><p>${e.ex}</p></div>
        <div class="rang"><button type="button" class="btn" id="wf-prec"${i ? '' : ' disabled'}>‹ Précédent</button><button type="button" class="btn vert" id="wf-suiv">${i < N - 1 ? 'Étape suivante ›' : 'Recommencer'}</button><button type="button" class="btn" id="wf-voir">Voir l’étape ${i + 1} dans la page</button></div></article>`}
      <p class="x6-live"><button type="button" class="lien" id="wf-live"${G.live ? ' disabled' : ''}>Essayer avec les vrais boutons (démo live, rien n’est enregistré)</button></p></section>`; };
  const scenAct = () => uiAt() === 'v6' ? [{ titre: 'Comment ça marche', resume: '', pas: PIPE6().map(e => ['s1', e.t, '', '', '', '', [e.sel]]) }] : uiAt() === 'v5' ? SCENARIOS5() : SCENARIOS();
  const blocWorkflow = () => { if (uiAt() === 'v6') return blocExplique6(); const S = scenAct(), v6 = uiAt() === 'v6', v5 = uiAt() === 'v5', w = G.wf = G.wf && G.wf.v === uiAt() ? G.wf : { s: 0, i: 0, plie: false, v: uiAt() }, sc = S[w.s] || S[0], N = sc.pas.length, i = Math.min(w.i, N - 1), [ph, titre, faits, tab, regle, bouton] = sc.pas[i];
    return `<section class="carte wf" id="wf" aria-label="Démo du cycle de l’Atelier">
      <div class="wf-tete"><h2>▶ Démo du cycle · ${v6 ? 'la stratégie recommandée sur des exemples' : v5 ? 'les 6 règles sur des exemples' : 'comment l’Atelier gère une rupture'}</h2><button type="button" class="lien" id="wf-plie" aria-expanded="${!w.plie}">${w.plie ? 'Afficher' : 'Replier'}</button></div>
      ${v6 ? `<ol class="wf-6">${ETAPES6.map(([ic, t, d], k) => `<li><b><span aria-hidden="true">${ic}</span> ${k + 1} · ${t}</b><small>${d}</small></li>`).join('')}</ol><details class="wf-mots"><summary>Les mots utilisés</summary><dl>${MOTS6.map(([m, d]) => `<dt>${m}</dt><dd>${d}</dd>`).join('')}</dl></details>` : ''}<p class="aide">${v6 ? 'Compter › calendrier › assez jusqu’à la livraison ? › cuisiner › acheter › vérifier' : v5 ? 'Ventes › stock des boutiques › minimum 2 jours › livraison lundi et jeudi › production › ingrédients 7 jours › commande' : 'Rupture › livraison › production › commande fournisseur › réception'}, pas à pas, sur ${S.length} exemples chiffrés. Rien n’est enregistré : vos données ne changent pas.</p>
      ${w.plie ? '' : `<div class="wf-scen" role="group" aria-label="Scénarios">${S.map((x, k) => `<button type="button" data-wf-s="${k}" aria-pressed="${k === w.s}"><b>${k + 1}</b> ${x.titre}</button>`).join('')}</div>
      <p class="wf-res"><b>Scénario ${w.s + 1} :</b> ${sc.resume}</p>
      <ol class="wf-chaine">${sc.pas.map(([p, t], k) => `<li class="${k === i ? 'ici' : k < i ? 'fait' : ''}"><button type="button" data-wf-i="${k}" title="${esc(t)}"${k === i ? ' aria-current="step"' : ''}><span aria-hidden="true">${PH[p][0]}</span> ${PH[p][1]}</button></li>`).join('')}</ol>
      <article class="wf-pas" aria-live="polite"><p class="tour-n">Étape ${i + 1} sur ${N} · ${PH[ph][0]} ${PH[ph][1]}</p>${v6 && BUT6[ph] ? `<p class="wf-but"><b>À quoi ça sert :</b> ${BUT6[ph]}</p>` : ''}<h3>${titre}</h3><p>${faits}</p>${tab}
        <p class="aide"><b>${v6 ? 'À retenir' : 'Règle de l’Atelier'} :</b> ${regle}</p><p class="aide"><b>Dans la page :</b> ${bouton}</p>
        <div class="rang"><button type="button" class="btn" id="wf-prec"${i ? '' : ' disabled'}>‹ Précédent</button><button type="button" class="btn vert" id="wf-suiv">${i < N - 1 ? 'Étape suivante ›' : w.s < S.length - 1 ? 'Scénario suivant ›' : 'Recommencer'}</button><button type="button" class="btn" id="wf-voir">Voir dans la page</button></div></article>
      <p class="wf-cycle"><button type="button" class="lien" id="wf-cycle">Voir aussi le cycle complet sur 5 onglets : Commandes › Ventes › Atelier › Stock › Comptabilité</button></p>`}
      <div class="wf-live rang"><button type="button" class="btn vert" id="wf-live"${G.live ? ' disabled' : ''}>▶ Démo live : ${v6 ? 'les 6 étapes avec les vrais boutons' : v5 ? 'les 6 règles avec les vrais boutons' : 'faites chaque étape avec les vrais boutons'}</button><small>${v6 ? 'Une étape à la fois, à votre rythme : « Faire cette étape » clique le vrai bouton de l’étape (transfert, tournée, produire, panier) et dit si ça marche. Rien n’est enregistré, tout est remis comme avant à la fin.' : v5 ? 'Une étape par règle, à votre rythme : « Faire cette étape » clique le vrai bouton de la règle (livrer, produire, commander) et dit si ça marche. Rien n’est enregistré, tout est remis comme avant à la fin.' : 'Étape par étape, à votre rythme : chaque section et chaque scénario de cette page (livrer, produire, confirmer, recevoir). « Faire cette étape » clique le vrai bouton et dit si ça marche : un audit de l’Atelier. Rien n’est enregistré, tout est remis comme avant à la fin.'}</small></div></section>`; };
  const brancherWf = () => { const w = G.wf; if (!$('#wf') || !w) return;
    /* the guide's circle follows the explainer: its current step is highlighted */
    document.querySelectorAll('[data-f6-i]').forEach(g => g.classList.toggle('ici', uiAt() === 'v6' && !w.plie && +g.dataset.f6I === w.i));
    const redessiner = () => { const s = $('#wf'); s.outerHTML = blocWorkflow(); brancherWf(); };
    const aller = (s, i) => { w.s = s; w.i = i; redessiner(); $('#wf .wf-pas h3')?.scrollIntoView({ block: 'nearest' }); };
    $('#wf-plie').onclick = () => { w.plie = !w.plie; redessiner(); };
    $$('[data-wf-s]').forEach(b => { b.onclick = () => aller(+b.dataset.wfS, 0); });
    $$('[data-wf-i]').forEach(b => { b.onclick = () => aller(w.s, +b.dataset.wfI); });
    const N = () => (scenAct()[w.s] || scenAct()[0]).pas.length, nS = scenAct().length;
    if ($('#wf-prec')) $('#wf-prec').onclick = () => aller(w.s, Math.max(0, w.i - 1));
    if ($('#wf-suiv')) $('#wf-suiv').onclick = () => w.i < N() - 1 ? aller(w.s, w.i + 1) : aller((w.s + 1) % nS, 0);
    if ($('#wf-voir')) $('#wf-voir').onclick = () => { const sels = (scenAct()[w.s] || scenAct()[0]).pas[w.i][6] || [], c = sels.map(s => document.querySelector(s)).find(e => e && e.offsetParent !== null);
      if (!c) return A().dire('Ce bloc n’est pas affiché ici (passez en interface V2, ou il n’y a pas encore de données).', false);
      $$('.tour-cible').forEach(e => e.classList.remove('tour-cible')); c.classList.add('tour-cible'); c.scrollIntoView({ block: 'center', behavior: 'smooth' }); clearTimeout(G.wfT); G.wfT = setTimeout(() => c.classList.remove('tour-cible'), 5000); };
    if ($('#wf-cycle')) $('#wf-cycle').onclick = () => { if (window.mbTourCycle) window.mbTourCycle(); };
    if ($('#wf-live')) $('#wf-live').onclick = () => demoLive(uiAt() === 'v6' ? SCEN_V6() : uiAt() === 'v5' ? SCEN_V5() : null); };
  /* ═════════ LIVE DEMO / AUDIT (owner, 4 Dec 2026: "a live demo button under Démo du cycle where a script goes through each
     step of each scenario clicking the real buttons of the Atelier page, each real section, automatically; it is a good
     audit of whether the Atelier page fully works"); then (same evening): "move demo live [to the bottom of the card] and
     do not automate it, let each user go through each step". The owner reads what a step will do and presses "Faire cette
     étape": the script clicks the page's own button (its real handler runs) and checks the effect on the data; "Étape
     suivante" when ready, "Précédent" undoes the last step. Saving is switched off while the demo is open (sauver returns
     at once), confirm() answers yes only while a step runs, and the data, the shortage scenario and the view choices are
     put back exactly as they were on Terminer or when the owner opens another tab. Each step is graded ✓ works / ✗ broken /
     – nothing to do with today's data. */
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const visible = e => !!e && e.offsetParent !== null;
  const ouvrirParents = e => { let d = e && e.parentElement && e.parentElement.closest('details'); while (d) { d.open = true; if (d.id === 'v2-outils') G.v2outils = true; if (d.classList.contains('at-outils')) G.outils = true; d = d.parentElement && d.parentElement.closest('details'); } };
  const montrer = async (e, ms) => { if (!e) return; ouvrirParents(e); $$('.tour-cible').forEach(x => x.classList.remove('tour-cible')); e.classList.add('tour-cible'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); await pause(ms ?? G.live.vit); };
  const cliquer = async (sel, attendre = 500) => { const e = typeof sel === 'string' ? $(sel) : sel; if (!e) return false; await montrer(e); e.click(); await pause(attendre); await retourCmd(); return true; };
  /* "Produire" opens the real order page of the dish: show it, then use its own "← Retour" button */
  const retourCmd = async () => { if (!G.vueCmd || !G.live) return; G.live.pageCmd = (G.live.pageCmd || 0) + 1; const r = $('#cp-retour'); if (!r) return; await montrer($('#g-corps h1 ~ *') || r, G.live.vit * 1.5); await montrer(r); r.click(); await pause(400); };
  const ligneLive = (lib, sc) => reaprovTous().find(x => x.r.id === lib) || null;
  const SCEN_LIVE = () => [
    ['Les sections de l’Atelier', [
      ['Compteurs du cockpit', async () => visible($('.v2-kpi')) ? [1, `${$$('.v2-kpi > div').length} compteurs affichés`, $('.v2-kpi')] : [0, 'compteurs absents']],
      ['Aujourd’hui en 4 étapes', async () => { const n = $$('.v2-etapes > li').length; return n === 4 ? [1, '4 étapes affichées', $('.v2-etapes')] : [0, `${n} étape(s)`]; }],
      ['Carte « Ruptures » (démo)', async () => G.demo && G.scen ? (visible($('#at-rupt')) ? [1, `${$$('#at-rupt .at-rupt-l > li').length} cas d’exemple`, $('#at-rupt')] : [0, 'carte absente']) : [2, 'pas de données de démonstration']],
      ['Ventes de caisse automatiques', async () => { const d = $('.v2-caisse'); if (!d) return [0, 'bloc absent']; const o = d.open; await montrer(d); d.querySelector('summary').click(); await pause(300); const ok = d.open !== o; d.open = o; return ok ? [1, 's’ouvre et se ferme'] : [0, 'ne s’ouvre pas']; }],
      ['Boutiques · plats en rayon', async () => { const n = $$('.v2-t tbody tr').length; return n ? [1, `${n} plat(s), barres mini / maxi`, $('.v2-t')] : [2, 'aucun plat vendu']; }],
      ['Cuisine centrale · plats prêts', async () => visible($('.v2-voie:nth-child(2)')) ? [1, 'stock central et comptage', $('.v2-voie:nth-child(2)')] : [0, 'bloc absent']],
      ['Livraisons · 7 prochains jours', async () => visible($('.v2-cal')) ? [1, `${$$('.v2-cal td.va').length} livraison(s) prévue(s)`, $('.v2-cal')] : [0, 'calendrier absent']],
      ['Outils détaillés (interface V1)', async () => { const d = $('#v2-outils'); if (!d) return [0, 'bloc absent']; await montrer(d.querySelector('summary')); d.open = true; G.v2outils = true; await pause(300); return visible($('#v2-outils .at-nav')) ? [1, 'ouverts, menu des sections affiché', $('#v2-outils .at-nav')] : [0, 'menu des sections absent']; }],
      ...[['at-min-etat', 'Stock vs minimum'], ['plats', '1 · Plats et réassort'], ['at-cmd', '2 · Commandes fournisseurs'], ['at-dlc', '3 · À vendre (dates limites)'], ['at-ventes', '4 · Ventes'], ['at-planning', '5 · Planning'], ['fiches', '6 · Fiches des plats'], ['at-outils', '7 · Autres outils']].map(([id, t]) => [`Section ${t}`, async () => {
        const a = $(`#v2-outils .at-nav [data-at-va="${id}"]`); if (!a) return platsVisible() || ['at-planning', 'at-outils'].includes(id) ? [0, 'lien absent du menu'] : [2, 'section masquée (plats désactivés)'];
        await cliquer(a, 400); const c = document.getElementById(id); return visible(c) ? [1, 'le lien ouvre la section', c] : [0, 'le lien ne mène nulle part']; }])]],
    ['Rupture en boutique › livrer depuis le stock central', [
      ['Repérer un plat sous le minimum avec du stock central', async () => { const T = reaprovTous(), pref = G.scen ? [G.scen.a] : [];
        const c = [...pref.map(id => T.find(x => x.r.id === id)), ...T].filter(Boolean).flatMap(x => x.lieux.filter(l => l.min && l.s.q != null && l.s.q < l.min && x.pret > 0).map(l => [x, l]))[0];
        if (!c) return [2, 'aucun plat sous le minimum avec des portions prêtes aujourd’hui'];
        G.live.liv = { rid: c[0].r.id, b: c[1].b, q: c[1].s.q, pret: c[0].pret, nom: c[0].r.nom };
        const e = $(`.v2-t [data-livrer="${c[0].r.id}:${c[1].b}"]`); return [1, `${esc(c[0].r.nom)} à ${BTQ[c[1].b]} : ${nb(c[1].s.q, 0)} en rayon pour un mini de ${nb(c[1].min, 0)} · ${nb(c[0].pret, 0)} prêtes`, e && e.closest('tr')]; }],
      ['Cliquer « 🚚 livrer »', async () => { const L = G.live.liv; if (!L) return [2, 'étape précédente sans cas']; const e = $(`.v2-t [data-livrer="${L.rid}:${L.b}"]`); if (!e) return [0, 'bouton « livrer » introuvable'];
        await cliquer(e, 700); const x = ligneLive(L.rid), l = x && x.lieux.find(y => y.b === L.b);
        return l && l.s.q > L.q && x.pret < L.pret ? [1, `${BTQ[L.b]} : ${nb(L.q, 0)} → ${nb(l.s.q, 0)} en rayon · stock central ${nb(L.pret, 0)} → ${nb(x.pret, 0)}`, $(`.v2-t [data-livrer="${L.rid}:${L.b}"]`)?.closest('tr')] : [0, `rien n’a bougé (${esc($('#msg')?.textContent || '')})`]; }],
      ['La boutique confirme la réception', async () => { const n0 = $$('[data-rc-ok]').length; if (!n0) return [2, 'aucune réception à confirmer'];
        const b = $('[data-rc-ok]'); await cliquer(b, 700); const n1 = $$('[data-rc-ok]').length; return n1 < n0 ? [1, `réception confirmée (${n0} → ${n1} à confirmer)`] : [0, 'la réception reste à confirmer']; }]]],
    ['Rien n’est prêt › produire, ingrédients au panier', [
      ['Repérer un plat à produire', async () => { const T = reaprov(), x = (G.scen && T.find(y => y.r.id === G.scen.b && y.aFaire)) || T.find(y => y.aFaire);
        if (!x) return [2, 'tout est planifié ou couvert aujourd’hui']; G.live.prod = { rid: x.r.id, nom: x.r.nom, n: x.produire - x.planifie, pan: G.d.commandes.filter(c => c.statut === 'panier').length };
        return [1, `${esc(x.r.nom)} : ${nb(x.produire - x.planifie, 0)} portions à produire`, $(`[data-v2-cmd="${x.r.id}"]`)?.closest('tr')]; }],
      ['Cliquer « Produire »', async () => { const P = G.live.prod; if (!P) return [2, 'étape précédente sans cas']; const e = $(`[data-v2-cmd="${P.rid}"]`); if (!e) return [0, 'bouton « Produire » introuvable'];
        G.live.pageCmd = 0; await cliquer(e, 800); const x = reaprovTous().find(y => y.r.id === P.rid), pan = G.d.commandes.filter(c => c.statut === 'panier').length;
        return x && !x.aFaire ? [1, `${esc(P.nom)} planifié demain (${nb(x.planifie, 0)} portions) · panier ${P.pan} → ${pan} commande(s)${G.live.pageCmd ? ' · page de la commande ouverte puis « Retour »' : ''}`, $(`[data-v2-voir="${P.rid}"]`)?.closest('tr') || $('.v2-panier')] : [0, `toujours à produire (${esc($('#msg')?.textContent || '')})`]; }],
      ['« Tout produire » pour les autres plats', async () => { const e = $('[data-v2-tout]'); if (!e) return [2, 'plus rien à produire']; const n0 = reaprov().filter(x => x.aFaire).length;
        await cliquer(e, 900); const n1 = reaprov().filter(x => x.aFaire).length; return n1 < n0 ? [1, `${n0 - n1} plat(s) planifié(s), étape 2 cochée`, $('.v2-etapes > li:nth-child(2)')] : [0, 'aucun plat planifié']; }]]],
    ['Ingrédient sous le minimum › commande fournisseur', [
      ['Panier à confirmer', async () => { const P = G.d.commandes.filter(c => c.statut === 'panier'); if (!P.length) return [2, 'panier vide']; const c = P.find(x => x.id === SCEN + 'cmd-panier') || P[0]; G.live.pan = c.id;
        return [1, `${P.length} commande(s) au panier · ${esc(c.fournisseur || 'sans fournisseur')} ${eur(totalCmd(c))} HT`, $('.v2-panier')]; }],
      ['Choisir le paiement', async () => { const s = $(`.v2-panier [data-pa-mode="${G.live.pan}"]`); if (!G.live.pan) return [2, 'pas de commande']; if (!s) return estAdmin() ? [0, 'choix du paiement introuvable'] : [2, 'réservé à l’administrateur'];
        await montrer(s); const v = [...s.options].map(o => o.value).find(v => v === 'livraison') || s.options[s.options.length - 1].value; s.value = v; s.dispatchEvent(new Event('change')); await pause(300);
        return (G.paMode || {})[G.live.pan] === v ? [1, `paiement : ${esc(PAIE[v] || v)}`, s] : [0, 'le choix n’est pas gardé']; }],
      ['Cliquer « Confirmer »', async () => { const id = G.live.pan; if (!id) return [2, 'pas de commande']; const e = $(`[data-pa-ok="${id}"]`); if (!e) return estAdmin() ? [0, 'bouton « Confirmer » introuvable'] : [2, 'réservé à l’administrateur'];
        await cliquer(e, 700); const c = G.d.commandes.find(x => x.id === id); return c && c.statut === 'envoyee' ? [1, `confirmée (${esc(PAIE[c.paiement] || '')}), étape 4 : en route`, $('.v2-etapes > li:nth-child(4)')] : [0, 'toujours au panier']; }]]],
    ['Commande en route › réception au stock', [
      ['Commande à recevoir', async () => { const R = G.d.commandes.filter(c => c.statut === 'envoyee'); if (!R.length) return [2, 'rien en route']; const c = R.find(x => x.id === SCEN + 'cmd-route') || R[0], [iid] = c.lignes[0] || [], i = ing(iid);
        G.live.rec = { id: c.id, iid, st: i ? centrale(i) : 0, dep: G.d.depenses.length }; return [1, `${esc(c.fournisseur || 'sans fournisseur')} · ${c.lignes.length} ingrédient(s) · ${eur(totalCmd(c))} HT`, $('.v2-etapes > li:nth-child(4)')]; }],
      ['Cliquer « Recevoir » (étape 4)', async () => { if (!G.live.rec) return [2, 'pas de commande']; const e = $('[data-v2-aller="at-cmd"]'); if (!e) return [0, 'bouton « Recevoir » introuvable'];
        await cliquer(e, 500); return visible($('#at-cmd')) ? [1, 'section 2 « Commandes fournisseurs » ouverte', $('#at-cmd')] : [0, 'la section ne s’ouvre pas']; }],
      ['Cliquer « Reçue : ajouter au stock »', async () => { const R = G.live.rec; if (!R) return [2, 'pas de commande']; const e = $(`[data-co-recu="${R.id}"]`); if (!e) return [0, 'bouton « Reçue » introuvable'];
        await cliquer(e, 800); const c = G.d.commandes.find(x => x.id === R.id), i = ing(R.iid), st = i ? centrale(i) : 0;
        return c && c.statut === 'recue' ? [1, `reçue : ${i ? `${esc(i.nom)} ${qte(R.st, i.unite)} → ${qte(st, i.unite)}` : 'stock ajouté'}${G.d.depenses.length > R.dep ? ' · facture en Comptabilité' : ''}`, $('#at-cmd')] : [0, 'toujours en route']; }]]]];
  /* V5 live demo, rebuilt from scratch (owner, 4 Dec 2026): one step per rule, clicking V5's own buttons */
  const SCEN_V5 = () => [['Les 6 règles de l’Atelier', [
    ['Règle 1 · stock des boutiques', async () => { const R = regles5(), n = R.plats.length; if (!n) return [2, 'aucun plat vendu'];
      const x = R.plats[0], l = x.lieux[0]; return $('#v5-r1 .v5-t') ? [1, `${n} plat(s) suivis · ex. ${esc(x.r.nom)} à ${BTQ[l.b]} : ${l.q == null ? '?' : nb(l.q, 0)} en rayon (${esc(l.s.src)})`, $('#v5-r1')] : [0, 'règle 1 absente']; }],
    ['Règle 2 · plats sous 2 jours', async () => { const S = regles5().plats.flatMap(x => x.lieux.filter(l => l.sous).map(l => `${x.r.nom} ${BTQ[l.b].split(' ')[0]} ${nb(l.q, 0)}/${nb(l.min, 0)}`));
      return S.length ? [1, `${S.length} rupture(s) repérée(s) : ${esc(S.slice(0, 3).join(', '))}${S.length > 3 ? '…' : ''}`, $('#v5-r2')] : [2, 'aucun plat sous 2 jours aujourd’hui', $('#v5-r2')]; }],
    ['Règle 2 · livrer tout de suite', async () => { const e = $('[data-v5-livrer]'); if (!e) return [2, 'rien à livrer en urgence (pas de rupture, ou rien de prêt)', $('#v5-r2')];
      const [rid, b] = e.dataset.v5Livrer.split(':'), av = regles5().plats.find(x => x.r.id === rid).lieux.find(l => l.b === b).q; await cliquer(e, 700);
      const ap = regles5().plats.find(x => x.r.id === rid)?.lieux.find(l => l.b === b).q; return ap > av ? [1, `${esc(rec(rid).nom)} à ${BTQ[b]} : ${nb(av, 0)} → ${nb(ap, 0)} en rayon`, $('#v5-r2')] : [0, `rien n’a bougé (${esc($('#msg')?.textContent || '')})`]; }],
    ['Règles 3 et 4 · produire pour la prochaine livraison', async () => { const e = $('[data-v5-prod]'); if (!e) return [2, 'la prochaine livraison est déjà couverte', $('#v5-r4')]; const R0 = regles5(), n = R0.plats.filter(x => x.aFaire).length;
      await cliquer(e, 800); const R = regles5(); return !R.plats.some(x => x.aFaire) ? [1, `${n} plat(s) planifié(s) le ${frc(R.jp)} pour la livraison du ${frc(R.nd)}`, $('#v5-r4')] : [0, 'production non planifiée']; }],
    ['Règle 5 · ingrédients sur 7 jours', async () => { const I = regles5().ings; if (!I.length) return [2, 'pas de fiches ingrédients']; const c = I.filter(x => x.court);
      return [1, c.length ? `${c.length} ingrédient(s) sous 7 jours : ${esc(c.slice(0, 3).map(x => `${x.i.nom} ${nb(x.couvre, 1)} j`).join(', '))}` : `les ${I.length} ingrédients couvrent 7 jours`, $('#v5-r5')]; }],
    ['Règle 6 · commande au panier', async () => { const e = $('[data-v5-cmd]'); if (!e) return [2, 'rien à commander : 7 jours couverts', $('#v5-r6')]; const n0 = G.d.commandes.filter(c => c.statut === 'panier').length;
      await cliquer(e, 700); const n1 = G.d.commandes.filter(c => c.statut === 'panier').length; return n1 > n0 ? [1, `${n1 - n0} commande(s) fournisseur au panier, à confirmer`, $('#v5-r6')] : [0, 'panier inchangé']; }]]]];
  /* V6 live demo (owner, 4 Dec 2026: "make demo fit to V6"): one step per step of the recommended strategy, V6's own buttons */
  const SCEN_V6 = () => [['La stratégie recommandée', [
    ['Étape 1 · stock attendu par boutique', async () => { const R = regles6(), x = R.plats.find(y => (y.s.antibes || {}).q != null) || R.plats[0]; if (!x) return [2, 'aucun plat vendu'];
      const s = x.s.antibes || x.s.sophia; G.live.s6 = { rid: x.r.id };
      return $('#v6-r1 .v6-stock') ? [1, `${R.plats.length} plat(s) · ex. ${esc(x.r.nom)} à Antibes : ${esc(s.src || '')} = ${s.q == null ? '?' : nb(s.q, 0)} attendu(s)`, $('#v6-r1')] : [0, 'tableau du stock absent']; }],
    ['Étape 1 · noter un retrait', async () => { const f = $('[data-v6-retf]'); if (!f) return [0, 'formulaire absent']; const rid = (G.live.s6 || {}).rid || f.elements.r.value, r = rec(rid);
      f.elements.b.value = 'antibes'; f.elements.r.value = rid; f.elements.q.value = '1'; f.elements.m.value = 'Perte'; const n0 = G.d.ecarts.length, av = stock6(r, 'antibes').att;
      await cliquer(f.querySelector('[data-v6-ret]'), 600); const ap = stock6(r, 'antibes').att;
      return G.d.ecarts.length > n0 && av != null && Math.round(av - ap) === 1 ? [1, `1 ${esc(r.nom)} noté en perte à Antibes : attendu ${nb(av, 0)} → ${nb(ap, 0)}`, $('#v6-r1')] : [0, 'le retrait n’est pas compté']; }],
    ['Étape 1 · comptage du soir', async () => { const b0 = $('[data-v6-cpt="antibes"]'); if (!b0) return [0, 'bouton « Compter Antibes » absent']; await cliquer(b0, 500);
      const L = $$('[data-c6^="antibes:"]'); if (!L.length) return [0, 'pas de cases de comptage']; const i = L.find(e => +e.value >= 2) || L[0]; i.value = String(Math.max(0, (+i.value || 0) - 1)); await montrer(i);
      const n0 = G.d.comptesPlats.length; await cliquer($('[data-v6-cpt-ok="antibes"]'), 700); const d = dernierComptage6('antibes');
      return G.d.comptesPlats.length > n0 && d ? [1, `${d.n} plat(s) comptés : écart total ${nb(d.tot, 0)} = ${nb(d.expl, 0)} expliqué(s) + ${nb(d.inex, 0)} non expliqué(s), à revoir`, $('.v6-bilan') || $('#v6-r1')] : [0, 'comptage non enregistré']; }],
    ['Étape 1 · revoir un écart', async () => { const e = $('[data-v6-clore]'); if (!e) return [2, 'aucun écart à revoir', $('#v6-r1')]; const id = e.dataset.v6Clore, n = $(`[data-v6-note="${id}"]`); if (n) n.value = 'Portion offerte à un client (démo)';
      await cliquer(e, 600); const x = G.d.ecarts.find(y => y.id === id); return x && x.etat === 'resolu' ? [1, `écart clôturé avec sa cause, gardé dans l’historique`, $('#v6-r1')] : [0, 'écart toujours ouvert']; }],
    ['Étape 2 · calendrier des deux boutiques', async () => { const n = $$('#v6-r2 .v6-cal tbody tr').length, R = regles6();
      return n === 5 ? [1, `7 jours · production ${frc(R.P)} · tournée Antibes ${frc(R.T)} · Antibes fermée le lundi`, $('#v6-r2')] : [0, `${n} ligne(s) au calendrier`]; }],
    ['Étape 3 · assez jusqu’à la livraison ?', async () => { const R = regles6(), al = R.alertes;
      return [1, `tournée du ${frc(R.T)} : ${nb(R.plats.reduce((t, x) => t + x.besA, 0), 0)} portions pour Antibes${al.length ? ` · ${al.length} alerte(s), la première : ${esc(c6txt(al[0]))}` : ' · tout est couvert'}`, $('#v6-r3')]; }],
    ['Étape 3 · envoyer aujourd’hui', async () => { const e = $('#v6-r3 [data-v6-tournee]') || $('#v6-r3 [data-v6-sophia]'); if (!e) return [2, 'ni tournée ni transfert aujourd’hui (jour sans cuisine)', $('#v6-r3')];
      const b = e.matches('[data-v6-tournee]') ? 'antibes' : 'sophia', av = regles6().plats.reduce((t, x) => t + ((x.s[b] || {}).transit || 0), 0); await cliquer(e, 700);
      const ap = regles6().plats.reduce((t, x) => t + ((x.s[b] || {}).transit || 0), 0); return ap > av ? [1, `${BTQ[b]} : ${nb(ap - av, 0)} portions en route, à confirmer à l’arrivée`, $('#v6-r3')] : /partie/.test($('#msg') ? MBLangue.fr($('#msg')) : '') ? [1, esc(MBLangue.fr($('#msg'))), $('#v6-r3')] : [2, `rien à envoyer à ${BTQ[b]} (${esc(($('#msg') && MBLangue.fr($('#msg'))) || 'couvert ou rien de prêt')})`, $('#v6-r3')]; }],
    ['Étape 4 · cuisiner', async () => { const e = $('#v6-r4 [data-v6-prod]'); if (!e) return [2, 'la prochaine production est déjà couverte', $('#v6-r4')]; const n = regles6().plats.filter(x => x.aFaire).length;
      await cliquer(e, 800); const R = regles6(); return !R.plats.some(x => x.aFaire) ? [1, `${n} plat(s) planifié(s) le ${frc(R.P)}, plats A d’abord${R.bases.some(x => x.q > 0) ? ` · ${R.bases.filter(x => x.q > 0).length} base(s) en une fois` : ''}`, $('#v6-r4')] : [0, 'production non planifiée']; }],
    ['Étape 4 · plan 7 jours', async () => { const P = plan7(); return $('#v6-plan') ? [1, `${P.J.length} jour(s) de cuisine · ${P.manques.length ? `${P.manques.length} manque(s), le premier : ${esc(P.manques[0].x ? P.manques[0].x.r.nom : 'heures du chef')} (${esc(P.manques[0].cause)})` : 'ingrédients et heures du chef suffisent'}`, $('#v6-plan')] : [0, 'plan absent']; }],
    ['Étape 5 · acheter (panier)', async () => { const e = $('#v6-r5 [data-v6-cmd]'); if (!e) return [2, 'rien à acheter jusqu’à la prochaine réception', $('#v6-r5')]; const n0 = G.d.commandes.filter(c => c.statut === 'panier').length;
      await cliquer(e, 700); const n1 = G.d.commandes.filter(c => c.statut === 'panier').length; return n1 > n0 ? [1, `${n1 - n0} commande(s) dans la liste de courses, à valider par l’administrateur`, $('#v6-r5')] : [0, 'panier inchangé']; }],
    ['Étape 6 · vérifier', async () => { const n = $$('#v6-r6 .g-kpi > div').length; return n === 4 ? [1, `4 chiffres du pilote · ${aConfirmer().length} réception(s) à confirmer`, $('#v6-r6')] : [0, `${n} chiffre(s) affiché(s)`]; }]]]];
  const c6txt = a => `${BTQ[a.b].split(' ')[0]} ${a.type === 'hors' ? 'pas couvert' : 'secours'} le ${frc(a.j)}, agir avant ${frc(a.avant)} 8 h`;
  /* what each step will do, shown before the owner presses "Faire cette étape" (owner, 4 Dec 2026: "do not automate it,
     let each user go through each step") */
  const QUOI_LIVE = {
    'Étape 1 · stock attendu par boutique': 'Lit ce que chaque boutique devrait avoir : dernier comptage + livraisons reçues − ventes − retraits.',
    'Étape 1 · noter un retrait': 'Note 1 portion tombée (perte) à Antibes avec le formulaire « Noter un retrait » : l’attendu doit baisser de 1.',
    'Étape 1 · comptage du soir': 'Clique « Compter Antibes ce soir », tape une portion de moins que l’attendu, puis « Enregistrer » : l’écart est expliqué ou mis à revoir.',
    'Étape 1 · revoir un écart': 'Écrit la cause d’un écart et clique « Clôturer » : l’écart sort de la liste mais reste dans l’historique.',
    'Étape 2 · calendrier des deux boutiques': 'Vérifie le calendrier sur 7 jours : jours d’ouverture des deux boutiques, cuisine, tournées d’Antibes, fournisseurs.',
    'Étape 3 · assez jusqu’à la livraison ?': 'Calcule si chaque livraison tient jusqu’à la suivante (plus un jour de secours pour les plats A) et montre les alertes avec l’heure limite.',
    'Étape 3 · envoyer aujourd’hui': 'Clique « Tournée Antibes du jour » un jour de tournée, sinon « Transfert interne Sophia » : les portions partent « en route » jusqu’à la confirmation de la boutique.',
    'Étape 4 · cuisiner': 'Clique « Produire » : la production du prochain jour de cuisine est planifiée, plats A d’abord, et les ingrédients qui manquent vont dans la liste de courses.',
    'Étape 4 · plan 7 jours': 'Lit le plan des 7 jours de cuisine : ce qui manque (ingrédient ou heures du chef), où, à quel service et avant quand agir.',
    'Étape 5 · acheter (panier)': 'Clique « Mettre le panier à confirmer » : la liste de courses des fournisseurs, à valider par l’administrateur.',
    'Étape 6 · vérifier': 'Vérifie les 4 chiffres du pilote et les réceptions à confirmer.',
    'Règle 1 · stock des boutiques': 'Lit le stock en rayon de chaque plat dans chaque boutique : livré − ventes de caisse − commandes en ligne.',
    'Règle 2 · plats sous 2 jours': 'Cherche les plats qui ont moins de 2 jours de ventes en rayon (aujourd’hui + demain).',
    'Règle 2 · livrer tout de suite': 'Clique « 🚚 Livrer maintenant » sur le premier plat en rupture : la boutique doit remonter grâce aux plats prêts de la cuisine centrale.',
    'Règles 3 et 4 · produire pour la prochaine livraison': 'Clique « Produire pour la livraison » : la production de la veille est planifiée (livraisons + 1 jour de sécurité − prêt) et les ingrédients qui manquent vont au panier.',
    'Règle 5 · ingrédients sur 7 jours': 'Vérifie que chaque ingrédient couvre 7 jours de production des deux boutiques (frais : jusqu’à la prochaine commande de frais).',
    'Règle 6 · commande au panier': 'Clique « Mettre la commande au panier » : une commande par fournisseur remet 7 jours de stock + le délai, à confirmer par l’administrateur.',
    'Compteurs du cockpit': 'Vérifie les 4 compteurs en haut du cockpit : plats sous le minimum, plats prêts, stock de la cuisine centrale, livraisons.',
    'Aujourd’hui en 4 étapes': 'Vérifie la liste du jour : ventes de caisse, produire et livrer, confirmer les commandes, recevoir.',
    'Carte « Ruptures » (démo)': 'Vérifie la carte des 4 ruptures d’exemple et leurs boutons.',
    'Ventes de caisse automatiques': 'Clique le titre du bloc « Ventes de caisse automatiques » : il doit s’ouvrir.',
    'Boutiques · plats en rayon': 'Vérifie le tableau des plats en rayon de chaque boutique (barres mini / maxi).',
    'Cuisine centrale · plats prêts': 'Vérifie le bloc de la cuisine centrale : plats prêts et comptage du stock.',
    'Livraisons · 7 prochains jours': 'Vérifie le calendrier des livraisons des 7 prochains jours.',
    'Outils détaillés (interface V1)': 'Ouvre « Tous les outils détaillés » en bas du cockpit.',
    'Repérer un plat sous le minimum avec du stock central': 'Cherche un plat sous le minimum dans une boutique alors que la cuisine centrale a des portions prêtes.',
    'Cliquer « 🚚 livrer »': 'Clique « 🚚 livrer » sur la ligne de ce plat : la boutique doit remonter à son maxi et le stock central baisser.',
    'La boutique confirme la réception': 'Clique « Confirmer » dans « Réceptions à confirmer » : la boutique compte ce qu’elle a reçu.',
    'Repérer un plat à produire': 'Cherche un plat dont la cuisine centrale n’a plus assez de portions prêtes.',
    'Cliquer « Produire »': 'Clique « Produire » sur la ligne du plat : la fournée de demain est planifiée et les ingrédients qui manquent vont au panier. La page de la commande s’ouvre, puis « ← Retour ».',
    '« Tout produire » pour les autres plats': 'Clique « Tout produire » (étape 2) : tous les autres plats à produire sont planifiés.',
    'Panier à confirmer': 'Regarde le panier : les commandes fournisseurs qui attendent l’administrateur.',
    'Choisir le paiement': 'Choisit « À la livraison » dans la liste du paiement de la commande.',
    'Cliquer « Confirmer »': 'Clique « Confirmer » : la commande part chez le fournisseur et passe « en route ».',
    'Commande à recevoir': 'Cherche une commande fournisseur en route.',
    'Cliquer « Recevoir » (étape 4)': 'Clique « Recevoir » (étape 4) : la section 2 « Commandes fournisseurs » s’ouvre.',
    'Cliquer « Reçue : ajouter au stock »': 'Clique « Reçue : ajouter au stock de l’atelier » : le stock monte et la facture va en Comptabilité.' };
  const quoiLive = et => QUOI_LIVE[et] || (/^Section /.test(et) ? `Clique le lien « ${esc(et.replace(/^Section /, ''))} » du menu des outils : la section doit s’ouvrir.` : '');
  const demoLive = S0 => { if (G.live) return; const avant = JSON.stringify(G.d);
    const L = (S0 || SCEN_LIVE()).flatMap(([sc, E]) => E.map(([et, fn]) => [sc, et, fn])), N = L.length, sym = ['✗', '✓', '–'], cls = ['ko', 'ok', 'na'];
    G.live = { vit: 450, k: 0, fait: false, occupe: false, res: [], snaps: [], sauve: { d: avant, scen: G.scen, scenStocks: JSON.stringify(G.scenStocks || {}), scenBas: JSON.stringify(G.scenBas || {}), paMode: JSON.stringify(G.paMode || {}), v2outils: G.v2outils, outils: G.outils, vueCmd: G.vueCmd, ui: uiAt(), wf: { ...(G.wf || {}) } } };
    if (!S0 && uiAt() === 'v1') { try { localStorage.setItem('mb-atelier-ui', 'v2'); } catch { /* private mode */ } }
    G.wf = { ...(G.wf || { s: 0, i: 0 }), plie: true }; rendre();
    let p = document.getElementById('live'); if (!p) { p = document.createElement('aside'); p.id = 'live'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Démo live de l’Atelier'); document.body.append(p); }
    /* state before each step, so "Précédent" can undo it */
    const etatPas = () => ({ d: JSON.stringify(G.d), paMode: JSON.stringify(G.paMode || {}), v2outils: G.v2outils, outils: G.outils, ctx: JSON.stringify({ liv: G.live.liv, prod: G.live.prod, pan: G.live.pan, rec: G.live.rec }) });
    const remettre = s => { G.d = JSON.parse(s.d); G.paMode = JSON.parse(s.paMode); G.v2outils = s.v2outils; G.outils = s.outils; G.vueCmd = null; Object.assign(G.live, JSON.parse(s.ctx)); $$('.tour-cible').forEach(x => x.classList.remove('tour-cible')); rendre(); };
    /* leaving the Atelier (another admin tab) ends the demo and puts the data back first */
    const quitter = e => { if (G.live && e.target.closest && e.target.closest('nav [data-o], [data-o="compte"]') && !e.target.closest('[data-o="atelier"]')) fin('Vous avez quitté l’Atelier : démo arrêtée.'); };
    document.addEventListener('click', quitter, true);
    const dessiner = () => { const V = G.live, [sc, et] = L[V.k], r = V.fait ? V.res[V.k] : null, debut = V.k === 0 || L[V.k - 1][0] !== sc;
      p.innerHTML = `<p class="tour-n">Démo live · étape ${V.k + 1} sur ${N}</p><h2>${esc(sc)}</h2>
        <div class="live-pas"><h3>${esc(et)}</h3><p>${quoiLive(et)}</p>${r ? `<p class="live-r ${cls[r[2]]}"><b aria-hidden="true">${sym[r[2]]}</b> ${r[2] === 1 ? 'Ça marche' : r[2] === 0 ? 'En panne' : 'Rien à faire aujourd’hui'} : ${r[3]}</p>` : `<p class="aide">${debut ? 'Nouveau scénario. ' : ''}Appuyez sur « Faire cette étape » quand vous êtes prêt.</p>`}</div>
        <div class="rang"><button type="button" class="btn" id="live-prec"${V.k || V.fait ? '' : ' disabled'}>‹ Précédent</button>${V.fait ? `<button type="button" class="btn vert" id="live-suiv">${V.k < N - 1 ? 'Étape suivante ›' : 'Voir le bilan'}</button>` : '<button type="button" class="btn vert" id="live-faire">▶ Faire cette étape</button>'}<button type="button" class="lien" id="live-x">Terminer</button></div>
        ${V.res.filter(Boolean).length ? `<details class="live-plie"><summary>Déjà fait : ${V.res.filter(x => x && x[2] === 1).length} ✓ · ${V.res.filter(x => x && x[2] === 0).length} ✗ · ${V.res.filter(x => x && x[2] === 2).length} –</summary><ol class="live-res">${V.res.map(x => x ? `<li class="${cls[x[2]]}"><b aria-hidden="true">${sym[x[2]]}</b> <span>${esc(x[1])}</span> <small>${x[3]}</small></li>` : '').join('')}</ol></details>` : ''}`;
      if ($('#live-faire')) $('#live-faire').onclick = faire; if ($('#live-suiv')) $('#live-suiv').onclick = suivant;
      $('#live-prec').onclick = precedent; $('#live-x').onclick = () => fin(''); };
    const faire = async () => { const V = G.live; if (!V || V.occupe || V.fait) return; V.occupe = true; $('#live-faire').disabled = true; $('#live-faire').textContent = 'En cours…';
      if (vueC !== 'atelier' || !$('#wf')) return fin('Vous avez quitté l’Atelier : démo arrêtée.');
      V.snaps[V.k] = etatPas(); const [sc, et, fn] = L[V.k], conf0 = window.confirm; window.confirm = () => true; let r;
      try { r = await fn(); } catch (x) { r = [0, 'erreur : ' + esc(x.message)]; } finally { window.confirm = conf0; }
      await retourCmd(); if (!G.live) return; V.res[V.k] = [sc, et, r[0], r[1]]; V.fait = true; V.occupe = false; dessiner(); if (r[2] && r[2].isConnected) await montrer(r[2], 0); };
    const suivant = () => { const V = G.live; if (V.k >= N - 1) return fin(''); V.k++; V.fait = false; dessiner(); };
    const precedent = () => { const V = G.live; if (V.occupe) return; if (!V.fait) { if (!V.k) return; V.k--; } remettre(V.snaps[V.k]); V.res.length = V.k; V.fait = false; dessiner(); };
    /* put everything back as it was and show the summary */
    const fin = titre => { if (!G.live) return; document.removeEventListener('click', quitter, true);
      const s = G.live.sauve; $$('.tour-cible').forEach(x => x.classList.remove('tour-cible'));
      G.d = JSON.parse(s.d); G.scen = s.scen; G.scenStocks = JSON.parse(s.scenStocks); G.scenBas = JSON.parse(s.scenBas); G.paMode = JSON.parse(s.paMode); G.v2outils = s.v2outils; G.outils = s.outils; G.vueCmd = s.vueCmd; G.wf = s.wf;
      if (s.ui === 'v1') { try { localStorage.setItem('mb-atelier-ui', 'v1'); } catch { /* private mode */ } }
      const res = G.live.res.filter(Boolean), n = k => res.filter(r => r[2] === k).length, remis = JSON.stringify(G.d) === avant; G.live = null; G.dernierAudit = res;
      if (vueC === 'atelier' && $('#g-corps')) rendre();
      p.innerHTML = `<p class="tour-n">Démo live · audit de l’Atelier</p><h2>${titre || (res.length === N ? 'Démo terminée' : 'Démo arrêtée')}</h2>
        <p class="live-bilan"><span class="ok">✓ ${n(1)} marche(nt)</span> <span class="ko">✗ ${n(0)} en panne</span> <span class="na">– ${n(2)} rien à faire aujourd’hui</span> <span>${res.length} / ${N} étapes faites</span></p>
        <p class="aide">${remis ? 'Données remises exactement comme avant : rien n’a été enregistré.' : 'Attention : les données n’ont pas pu être remises à l’identique, rechargez la page.'}</p>
        <ol class="live-res">${res.map(([sc, e, r, d], k) => `${k === 0 || res[k - 1][0] !== sc ? `<li class="live-sc">${esc(sc)}</li>` : ''}<li class="${cls[r]}"><b aria-hidden="true">${sym[r]}</b> <span>${esc(e)}</span> <small>${d}</small></li>`).join('')}</ol>
        <div class="rang"><button type="button" class="btn vert" id="live-encore">Recommencer</button><button type="button" class="lien" id="live-fermer">Fermer</button></div>`;
      $('#live-fermer').onclick = () => p.remove(); $('#live-encore').onclick = () => { p.remove(); demoLive(); }; };
    dessiner(); };
  /* demo mode: the first save keeps the whole demo set (so nothing disappears), still marked as demo */
  const sauver = async (...secs) => {
    if (G.live) return; /* live demo: the real buttons run, nothing reaches the server, the data is put back at the end */
    const d = G.d, corps = {}; for (const k of (G.demo && !d.v2 ? ['ingredients', 'preparations', 'recettes', 'employes', 'heures', 'candidatures', 'depenses', 'destinations', 'besoins', 'lots', 'ecarts', 'pics', 'fournisseurs', 'pointages', 'caisses', 'comptesPlats', 'commandes', 'demandes', 'chantiers', 'reglages'] : secs)) if (d[k] !== undefined) corps[k] = d[k];
    /* the demo shortages are never saved: their lots, counts and orders are left out, the lowered stocks are saved as they were */
    for (const k of ['lots', 'comptesPlats', 'commandes']) if (corps[k]) corps[k] = corps[k].filter(x => !estScen(x));
    /* an ingredient the user changed since (transfer, reception, count) is saved as it is now: their action wins */
    if (corps.ingredients && G.scenStocks && Object.keys(G.scenStocks).length) corps.ingredients = corps.ingredients.map(i => { const s = G.scenStocks[i.id], bas = (G.scenBas || {})[i.id];
      return s && bas && (i.stocks || {}).sophia === bas.sophia && (i.stocks || {}).antibes === bas.antibes ? { ...i, stocks: { ...s }, stock: Math.round(((s.sophia || 0) + (s.antibes || 0)) * 1000) / 1000 } : i; });
    if (corps.reglages) corps.reglages = { marge: d.reglages.marge || 0, charges: d.reglages.charges || 0, demo: !!G.demo, auto: !!d.reglages.auto, partSophia: d.reglages.partSophia ?? 60, plats: d.reglages.plats !== false, nouveau: !!d.reglages.nouveau, modulesOff: !!d.reglages.modulesOff, seuilCaisse: d.reglages.seuilCaisse ?? 5, margePlats: d.reglages.margePlats ?? 5, joursBoutique: d.reglages.joursBoutique ?? 3, joursAtelier: d.reglages.joursAtelier ?? 3, stockMin: !!d.reglages.stockMin, minOff: !!d.reglages.minOff, livraisons: { sophia: (d.reglages.livraisons || {}).sophia || 0, antibes: (d.reglages.livraisons || {}).antibes || 0 }, seuils: { sophia: (d.reglages.seuils || {}).sophia || 0, antibes: (d.reglages.seuils || {}).antibes || 0 }, joursCentral: d.reglages.joursCentral || 0, jourCommande: d.reglages.jourCommande || 0, joursLivr: { sophia: (d.reglages.joursLivr || {}).sophia || [], antibes: (d.reglages.joursLivr || {}).antibes || [] }, joursFrais: d.reglages.joursFrais || [], cycleMax: d.reglages.cycleMax || 0, v6Tour: d.reglages.v6Tour || [], v6Cuisine: d.reglages.v6Cuisine || [], v6Pret: d.reglages.v6Pret || 0, v6Trajet: d.reglages.v6Trajet || 0, v6MargeH: d.reglages.v6MargeH || 0, atelier: d.reglages.atelier || 'sophia' };
    const r = await A().api('gestion/tout', corps); Object.assign(G.d, r); G.d.v2 = true; A().dire('Enregistré.');
  };
  const viderDemo = async () => { if (!confirm('Effacer toutes les données de démonstration et commencer avec les vôtres ?')) return;
    G.d = { ingredients: [], preparations: [], recettes: [], employes: [], heures: [], candidatures: [], depenses: [], reglages: { marge: 10, charges: 42 } }; G.demo = false; G.d.v2 = true;
    await A().api('gestion/tout', { ...G.d, reglages: { marge: 10, charges: 42, demo: false } }); A().dire('Données de démonstration effacées. Ajoutez vos ingrédients, recettes et salariés.'); rendre(); };
  const bandeau = () => G.demo ? `<p class="v-demo">Données de démonstration : ingrédients, recettes, prix, salariés et dépenses sont des exemples. Remplacez-les par les vôtres. <button type="button" class="lien" id="g-vider">Effacer la démo et commencer</button></p>` : '';

  /* ── stock engine ── */
  /* shelf life of a dish in days, set by the chef on its sheet; 2 days when not set (owner, 4 Dec 2026) */
  const consJ = r => Math.max(1, Math.round((r && r.conservation) > 0 ? r.conservation : 2));
  const ing = id => G.d.ingredients.find(i => i.id === id), prepa = id => G.d.preparations.find(p => p.id === id), rec = id => G.d.recettes.find(r => r.id === id);
  const marge = () => (G.d.reglages.marge || 0) / 100;
  /* raw quantity of each ingredient for 1 portion: shared preparations expanded, usable weight applied */
  const besoin1 = (lignes, k = 1, acc = {}, prof = 0) => { if (prof > 6) return acc;
    for (const [ref, q] of lignes || []) { const i = ing(ref); if (i) { acc[ref] = (acc[ref] || 0) + q * k / ((i.rendement || 100) / 100); continue; } const p = prepa(ref); if (p && p.qte) besoin1(p.lignes, k * q / p.qte, acc, prof + 1); }
    return acc; };
  const cout1 = r => Object.entries(besoin1(r.lignes)).reduce((t, [id, q]) => t + q * prixU(ing(id)), 0);
  const besoins = prod => { const t = {}; for (const [rid, n] of Object.entries(prod)) { const r = rec(rid); if (!r || !(n > 0)) continue; for (const [id, q] of Object.entries(besoin1(r.lignes))) t[id] = (t[id] || 0) + q * n; } return t; };
  const possible = r => { const b = besoin1(r.lignes); let max = Infinity, lim = null; for (const [id, q] of Object.entries(b)) { const n = Math.floor(st(ing(id)) * (1 - marge()) / q + 1e-9); if (n < max) { max = n; lim = id; } } return { max: Number.isFinite(max) ? max : 0, lim }; };
  const arrondiLot = (q, i) => i.lot > 0 ? Math.ceil(q / i.lot - 1e-9) * i.lot : Math.ceil(q);
  /* portions per day for each recipe: from the last 28 days of sales when they match its keywords, else the owner's estimate */
  /* per-render cache (cleared by rendre): the forecast, purchase timing and per-dish figures are computed once per shop and render */
  const memo = (k, f) => { const c = G.memo || (G.memo = new Map()); if (!c.has(k)) c.set(k, f()); return c.get(k); };
  const rythme = () => memo('r:' + G.shop, rythme0);
  const rythme0 = () => {
    const de = plus(auj(), -28), L = (G.ventes || []).filter(l => l.j >= de && (G.shop === 'deux' || (l.b || 'sophia') === G.shop)), o = {}, part = G.shop === 'deux' ? 1 : G.shop === 'sophia' ? (G.d.reglages.partSophia ?? 60) / 100 : 1 - (G.d.reglages.partSophia ?? 60) / 100;
    for (const r of G.d.recettes) { const mots = (r.mots || '').split(',').map(norm).map(s => s.trim()).filter(Boolean); let n = 0; const jour = [0, 0, 0, 0, 0, 0, 0];
      if (mots.length) for (const l of L) if (mots.some(m => norm(l.p).includes(m))) { n += l.q; jour[jw(l.j)] += l.q; }
      o[r.id] = n > 0 ? { parJour: n / 28, jour: jour.map(x => x / 4), source: 'ventes' } : { parJour: (r.parJour || 0) * part, jour: [1, 1, 1, 1, 1.2, 1.3, 0].map(x => (r.parJour || 0) * part * x), source: 'estimation' }; }
    return o; };
  /* ═════════ BOON OS · forecast engine (owner, 3 Dec 2026): rules now; an AI can replace it later, the rule stays as fallback ═════════
     forecast of a day = same-weekday average of the last 4 weeks (rythme) × last year's seasonality × the owner's peaks */
  let saisonC = new Map();
  const saisonnalite = (j, b) => { const L = G.ventes || []; if (!L.length) return { k: 1, ok: false };
    const cle = j + b + L.length; if (saisonC.has(cle)) return saisonC.get(cle);
    const vieux = L.reduce((m, l) => l.j < m ? l.j : m, '9999'), ly = plus(j, -364), baseFin = plus(auj(), -365), baseDeb = plus(baseFin, -27); let r = { k: 1, ok: false };
    if (vieux <= baseDeb) { const V = L.filter(l => b === 'deux' || (l.b || 'sophia') === b), som = (a, z) => V.filter(l => l.j >= a && l.j <= z).reduce((t, l) => t + l.q, 0), a = som(plus(ly, -3), plus(ly, 3)) / 7, base = som(baseDeb, baseFin) / 28;
      if (a > 0 && base > 0) r = { k: Math.min(2.5, Math.max(0.5, a / base)), ok: true }; }
    saisonC.set(cle, r); return r; };
  const picsDu = (j, b) => (G.d.pics || []).filter(p => p.debut <= j && j <= p.fin && (p.boutique === 'deux' || b === 'deux' || p.boutique === b));
  const coefJour = (j, b) => saisonnalite(j, b).k * picsDu(j, b).reduce((k, p) => k * (1 + p.coef / 100), 1);
  const IA = {}; /* engines handed to an AI later: window.BoonOS.brancher('prevision', fn); fn returns a number or nothing */
  window.BoonOS = { brancher: (nom, fn) => { IA[nom] = fn; }, debrancher: nom => { delete IA[nom]; }, actifs: () => Object.keys(IA) };
  const prevoir = (R, r, j, b) => { const regle = R[r.id].jour[jw(j)] * coefJour(j, b);
    if (IA.prevision) { try { const v = IA.prevision({ recette: r.id, nom: r.nom, jour: j, boutique: b, regle }); if (Number.isFinite(v) && v >= 0) return v; } catch { /* the rule answers */ } } return regle; };
  const consoJour = R => { const c = {}; for (const r of G.d.recettes) for (const [id, q] of Object.entries(besoin1(r.lignes))) c[id] = (c[id] || 0) + q * R[r.id].parJour; return c; };
  const quandAcheter = () => [...memo('qa:' + G.shop, quandAcheter0)];
  const quandAcheter0 = () => { const R = rythme(), c = consoJour(R), k7 = [1, 2, 3, 4, 5, 6, 7].reduce((t, d) => t + coefJour(plus(auj(), d), G.shop), 0) / 7;
    return G.d.ingredients.map(i => { const u = (c[i.id] || 0) * k7, cover = u > 0 ? st(i) * (1 - marge()) / u : Infinity, d = i.delai || 0, cmd = Number.isFinite(cover) ? Math.floor(cover - d - 1) : null;
      const statut = !Number.isFinite(cover) ? 'ok' : cover <= d ? 'rouge' : cover <= d + 3 ? 'orange' : 'ok', dlcProche = i.dlc && i.dlc <= plus(auj(), 2);
      return { i, u, cover, cmd: cmd == null ? null : plus(auj(), Math.max(0, cmd)), statut: dlcProche && statut === 'ok' ? 'orange' : statut, dlcProche }; }).sort((a, b) => a.cover - b.cover); };
  /* next 7 days: batches per recipe, then purchase orders per supplier */
  const plan = () => { const R = rythme(), jours = [...Array(7)].map((_, k) => plus(auj(), k + 1)), lots = [], tot = {};
    for (const j of jours) for (const r of G.d.recettes) { const n = Math.round(prevoir(R, r, j, G.shop)); if (n <= 0) continue; tot[r.id] = (tot[r.id] || 0) + n; lots.push({ j, r, n, lots: r.lot > 0 ? Math.ceil(n / r.lot) : 1 }); }
    const b = besoins(tot), cmds = {};
    for (const [id, q] of Object.entries(b)) { const i = ing(id), manque = q * (1 + marge()) - st(i); if (manque <= 0) continue; const a = arrondiLot(manque, i), f = i.fournisseur || 'Sans fournisseur';
      (cmds[f] = cmds[f] || { f, lignes: [], total: 0, delai: 0 }).lignes.push({ i, besoin: q, a, cout: a * prixU(i) }); cmds[f].total += a * prixU(i); cmds[f].delai = Math.max(cmds[f].delai, i.delai || 0); }
    for (const c of Object.values(cmds)) c.avant = plus(auj(), Math.max(0, 1 - c.delai));
    return { jours, lots, tot, cmds: Object.values(cmds).sort((a, b) => b.total - a.total), R }; };

  /* ── accounting engine ── */
  const tvaVente = l => /bi[eè]re|\bvin\b|champagne|spritz|cocktail|mule|ros[ée] de|blanc de|rouge de/i.test(l.p) && !/virgin|sans alcool|mocktail/i.test(l.p) ? 20 : 10;
  let caC = null, caR = null;
  const caMois = () => { if (caC && caR === G.ventes) return caC; caR = G.ventes; const o = caC = {}; for (const l of G.ventes || []) { const m = mois(l.j), x = o[m] = o[m] || { ttc: 0, ht: 0, tva: 0, n: 0 }, t = l.m / 100, r = tvaVente(l); x.ttc += t; x.ht += t / (1 + r / 100); x.tva += t - t / (1 + r / 100); x.n += l.q; } return o; };
  const caDemo = m => { let g = Number(m.replace('-', '')); const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647; const jours = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(), fin = m === mois(auj()) ? +auj().slice(8) : jours;
    let ttc = 0; for (let d = 1; d <= fin; d++) { const w = jw(`${m}-${String(d).padStart(2, '0')}`); if (w === 6) continue; ttc += (G.d.recettes.reduce((t, r) => t + (r.parJour || 0) * (r.prix || 0), 0) * 0.8) * (w >= 4 ? 1.25 : 1) * (0.85 + rnd() * 0.3); }
    return { ttc, ht: ttc / 1.1, tva: ttc - ttc / 1.1, n: 0, demo: true }; };
  const heuresSeg = h => { const [a, b] = [h.debut, h.fin].map(x => +x.slice(0, 2) * 60 + +x.slice(3)); return Math.max(0, (b - a + (b < a ? 1440 : 0)) / 60); };
  const paieMois = m => { const ch = (G.d.reglages.charges || 0) / 100, o = {}; for (const h of G.d.heures) if (mois(h.jour) === m) { const e = G.d.employes.find(x => x.id === h.emp); if (!e) continue; const x = o[e.id] = o[e.id] || { e, h: 0 }; x.h += heuresSeg(h); }
    const l = Object.values(o).map(x => ({ ...x, brut: x.h * (x.e.taux || 0), charges: x.h * (x.e.taux || 0) * ch })); return { l, brut: l.reduce((t, x) => t + x.brut, 0), charges: l.reduce((t, x) => t + x.charges, 0) }; };
  const bilanMois = m => { const CA = caMois(), v = CA[m] || (G.demo ? caDemo(m) : { ttc: 0, ht: 0, tva: 0, n: 0 }), dep = G.d.depenses.filter(d => mois(d.date) === m), som = c => dep.filter(d => c.includes(d.cat)).reduce((t, d) => t + d.ht, 0);
    const paie = paieMois(m), salReel = som(['salaires', 'charges']), salaires = salReel > 0 ? salReel : paie.brut + paie.charges;
    const achats = som(['achats']), autres = som(['loyer', 'energie', 'emballages', 'marketing', 'banque', 'assurance', 'entretien', 'impots', 'autre']), tvaDed = dep.reduce((t, d) => t + d.ht * (d.tva || 0) / 100, 0);
    return { m, v, achats, salaires, salEstime: !(salReel > 0), autres, resultat: v.ht - achats - salaires - autres, tvaCol: v.tva, tvaDed, dep, paie }; };

  /* ── shared bits ── */
  const kpi = l => `<div class="v-kpi g-kpi">${l.map(([t, v, s, cl]) => `<div${cl ? ` class="${cl}"` : ''}><span>${t}</span><b>${v}</b><small>${s || ''}</small></div>`).join('')}</div>`;
  const pastille = s => `<span class="pastille g-${s}">${{ rouge: 'À commander', orange: 'Bientôt', ok: 'OK' }[s]}</span>`;
  const csv = (nom, rows) => { const t = '﻿' + rows.map(r => r.map(x => { const s = String(x ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const refOpts = (sel, avecPrep = true) => `${G.d.ingredients.map(i => `<option value="${i.id}"${sel === i.id ? ' selected' : ''}>${esc(i.nom)} (${UN[i.unite]})</option>`).join('')}${avecPrep ? `<optgroup label="Préparations">${G.d.preparations.map(p => `<option value="${p.id}"${sel === p.id ? ' selected' : ''}>${esc(p.nom)} (${UN[p.unite]})</option>`).join('')}</optgroup>` : ''}`;
  const uniteRef = id => { const x = ing(id) || prepa(id); return x ? UN[x.unite] : ''; };

  /* ═════════ PILOTAGE ═════════ */
  /* ═════════ BOON OS · engines and Boon Brain (owner, 3 Dec 2026). Rules only; each engine says where an AI could help later. ═════════ */
  const MOTEURS = [
    ['prevision', 'Prévision', 'Ventes', 'Même jour de la semaine, moyenne de 4 semaines (ou votre estimation) × saisonnalité de l’an dernier × vos pics saisonniers', 'Prévision par plat, boutique, jour et heure ; météo, événements, pics de saison'],
    ['production', 'Production', 'Atelier', 'Somme des besoins de chaque point ; un lot par plat, DLC selon la conservation', 'Quantités optimales selon la prévision et les pertes passées'],
    ['achats', 'Achats et ruptures', 'Stock', 'Besoin des 7 prochains jours (saisonnalité comprise) + réserve − stock, arrondi au conditionnement ; jours de stock comparés au délai fournisseur', 'Commandes selon la prévision et la fiabilité des fournisseurs'],
    ['effectifs', 'Effectifs', 'Équipe', 'CA par heure travaillée par jour ; alerte sous 70 % de la moyenne de la boutique', 'Planning recommandé selon la charge prévue'],
    ['gaspillage', 'Gaspillage', 'Atelier', 'Pertes et écarts d’inventaire en € et en % du CA ; lots à DLC proche ou dépassée', 'Détection de surproduction et de stock dormant'],
    ['marges', 'Marges', 'Comptabilité', 'Food cost et masse salariale comparés aux objectifs ; hausse de prix fournisseur de plus de 5 % et les plats touchés', 'Explication des écarts de marge'],
    ['synthese', 'Synthèse', 'Boon OS', 'Toutes les alertes des autres moteurs, triées par urgence : rouge, orange, jaune', 'Réponses aux questions du dirigeant (« pourquoi Antibes a baissé cette semaine ? »)']];
  const hausses = () => G.d.ingredients.map(i => { const h = i.historique || []; if (h.length < 2) return null; const [d1, p1] = h[h.length - 1], p0 = h[h.length - 2][1]; if (d1 < plus(auj(), -30) || !(p0 > 0) || p1 <= p0 * 1.05) return null;
    return { i, pct: (p1 / p0 - 1) * 100, plats: G.d.recettes.filter(r => besoin1(r.lignes)[i.id] && r.prix > 0).map(r => ({ r, fc: cout1(r) / (r.prix / 1.1) })).sort((a, b) => b.fc - a.fc) }; }).filter(Boolean);
  const brainActions = () => { const out = [], dem = plus(auj(), 1), tot = totauxJour(dem), nTot = Object.values(tot).reduce((a, b) => a + b, 0), faits = new Set(G.d.lots.filter(l => l.jour === dem && l.statut !== 'perdu').map(l => l.recette));
    if (!nTot) out.push(['Préparer les besoins de demain', `Atelier : « Remplir depuis les ventes » propose les portions de chaque point pour le ${frc(dem)}`, 'atelier', 'jaune', 'Prévision', 'besoins']);
    else if (Object.keys(tot).some(rid => tot[rid] > 0 && !faits.has(rid))) out.push(['Lancer la production de demain', `${nb(nTot, 0)} portions pour ${pointsActifs().length} point(s), le ${frc(dem)}`, 'atelier', 'orange', 'Production', 'production']);
    /* missing inventory (owner, 5 Dec 2026): an evening count lower than expected, not explained by logged removals, until it is closed */
    { const M = G.d.ecarts.filter(e => e.etat === 'ouvert' && e.type === 'inventaire' && e.qte > 0); if (M.length) out.unshift([`🚩 Inventaire manquant : ${nb(M.reduce((t, e) => t + e.qte, 0), 0)} portion(s)`, `${M.slice(0, 3).map(e => `${esc((rec(e.ref) || {}).nom || e.ref)} à ${BTQ[e.boutique] || e.boutique}`).join(', ')}${M.length > 3 ? '…' : ''} : compté moins que prévu, sans explication (vol, vente non enregistrée ?). À vérifier puis clôturer dans l’Atelier.`, 'atelier', 'rouge', 'Gaspillage', 'inventaire']); }
    for (const d of (G.d.demandes || []).filter(x => x.etat === 'ouverte')) out.unshift([`🚨 Demande urgente de ${BTQ[d.boutique]}`, `${lignesDem(d)} · pour ${fmtAvant(d.avant)}${d.note ? ' · ' + esc(d.note) : ''} : à accepter dans l’Atelier`, 'atelier', 'rouge', 'Réassort', 'demande']);
    const perim = G.d.lots.filter(l => l.statut === 'produit' && l.dlc && l.dlc < auj()), proches = G.d.lots.filter(l => l.statut === 'produit' && l.dlc && l.dlc >= auj() && l.dlc <= dem);
    if (perim.length) out.push([`${perim.length} lot(s) à DLC dépassée`, 'Retirez-les et passez-les en « Perdu » dans l’Atelier', 'atelier', 'rouge', 'Gaspillage', 'perimes']);
    if (proches.length) out.push([`${proches.length} lot(s) à DLC aujourd’hui ou demain`, proches.slice(0, 3).map(l => `${l.id.toUpperCase()} (${esc(rec(l.recette)?.nom || '')})`).join(', ') + ' : à vendre en premier', 'atelier', 'orange', 'Gaspillage', 'dlc']);
    { const m = mois(auj()), B = bilanMois(m), p = valeurPertesMois(m); if (p > 0 && B.v.ht && p / B.v.ht > 0.02) out.push([`Pertes à ${pc(p / B.v.ht)} du CA ce mois`, `${eur(p)} de pertes et d’écarts : voir les motifs dans l’Atelier`, 'atelier', 'orange', 'Gaspillage', 'pertes']); }
    for (const x of hausses()) out.push([`${esc(x.i.nom)} : prix +${nb(x.pct, 0)} %`, x.plats.length ? `Food cost : ${x.plats.slice(0, 2).map(p => `${esc(p.r.nom)} ${pc(p.fc)}`).join(', ')}${x.plats.some(p => p.fc > 0.33) ? ' : au-dessus de 33 %, revoir le prix de vente ou le fournisseur' : ''}` : 'Aucun plat ne l’utilise encore', 'stock', x.plats.some(p => p.fc > 0.33) ? 'orange' : 'jaune', 'Marges', 'prix']);
    const P = prodData(); if (P) { const faibles = []; for (const s of P) { const ca = s.ca.reduce((a, b) => a + b, 0), hh = s.h.reduce((a, b) => a + b, 0); if (!(ca > 0 && hh > 0)) continue; const moy = ca / hh; s.ca.forEach((c, k) => { if (s.h[k] > 2 && c / s.h[k] < moy * 0.7) faibles.push({ s, k, v: c / s.h[k], moy }); }); }
      faibles.sort((a, b) => a.v / a.moy - b.v / b.moy).slice(0, 2).forEach(f => out.push([`Revoir le planning du ${JOURS[f.k].toLowerCase()} à ${SHOPS[f.s.b]}`, `${eur(f.v)} de CA par heure travaillée contre ${eur(f.moy)} en moyenne (4 semaines)`, 'equipe', 'jaune', 'Effectifs', 'planning'])); }
    for (const p of (G.d.pics || []).filter(p => p.fin >= auj() && p.debut <= plus(auj(), 14))) out.push([`Pic « ${esc(p.nom)} » ${p.debut <= auj() ? 'en cours' : 'le ' + fr(p.debut)} (${p.coef > 0 ? '+' : ''}${nb(p.coef, 0)} %)`, `${p.boutique === 'deux' ? 'Les deux boutiques' : SHOPS[p.boutique]} : prévisions, production et achats en tiennent compte ; vérifiez le planning et le stock`, 'equipe', 'jaune', 'Prévision', 'pic']);
    if (platsVisible()) { const R = reaprov().flatMap(x => x.lieux.filter(l => l.jours != null && l.jours < 1 && l.moy > 0).map(l => `${x.r.nom} à ${BTQ[l.b]} (${nb(l.jours, 1)} j)`));
      if (R.length) out.unshift([`${R.length} plat(s) bientôt en rupture`, R.slice(0, 4).join(', ') + ' : « Commander » dans l’Atelier (section 1)', 'atelier', 'rouge', 'Production', 'rupture']); }
    return [...alarmesNouveau(), ...alarmesStock(), ...out]; };
  const boonOs = () => { const s = saisonnalite(plus(auj(), 1), 'deux'), vieux = (G.ventes || []).reduce((m, l) => l.j < m ? l.j : m, '9999');
    return `<section class="carte"><h2>Boon OS · moteurs</h2><p class="aide">Chaque recommandation de cette page vient d’un moteur à règles simples, sans IA. Le moteur Prévision peut recevoir un module d’IA plus tard : s’il ne répond pas, la règle reprend la main.</p>
      <div class="b-moteurs">${MOTEURS.map(([k, n, o, r, ia]) => `<article class="b-mot"><div class="b-mot-t"><b>${n}</b><span class="b-onglet">${o}</span>${IA[k] ? '<span class="pastille payee">IA branchée</span>' : '<span class="pastille">Règle</span>'}</div><p><span>Règle utilisée aujourd’hui</span>${r}</p><p class="b-ia"><span>Où l’IA aidera plus tard</span>${ia}</p></article>`).join('')}</div>
      <p class="aide">Saisonnalité de l’an dernier : ${s.ok ? `<b>active</b> (demain : × ${nb(s.k, 2)})` : `<b>pas encore active</b> : il faut un an de ventes importées${vieux < '9999' ? ` (les plus anciennes datent du ${fr(vieux)})` : ''}. En attendant, vos pics saisonniers ci-dessous s’appliquent.`}</p></section>
      <section class="carte"><h2>Pics saisonniers</h2><p class="aide">Vos périodes fortes ou creuses connues (été, Noël, Festival de Cannes, vacances scolaires…). Le pourcentage s’applique aux prévisions, à la production de l’Atelier et aux achats de ces jours-là.</p>
        <div class="v-defile"><table class="v-tab g-edit" id="b-pics"><thead><tr><th>Nom</th><th>Du</th><th>Au</th><th>Boutique</th><th>Effet (%)</th><th></th></tr></thead><tbody>${G.d.pics.map(p => `<tr data-id="${p.id}"><td><input name="nom" maxlength="60" value="${esc(p.nom)}" aria-label="Nom"></td><td><input name="debut" type="date" value="${p.debut}" aria-label="Début"></td><td><input name="fin" type="date" value="${p.fin}" aria-label="Fin"></td><td><select name="boutique">${Object.entries(BOUT).map(([k, v]) => `<option value="${k}"${p.boutique === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td><input name="coef" type="number" min="-90" max="300" step="5" value="${p.coef}" aria-label="Effet en %"></td><td><button type="button" class="lien" data-pic-x="${p.id}">Retirer</button></td></tr>`).join('') || '<tr><td colspan="6">Aucun pic pour l’instant.</td></tr>'}</tbody></table></div>
        <div class="rang"><button type="button" id="b-pic-plus">Ajouter un pic</button><span class="g-auto">Enregistrement automatique</span></div></section>`; };
  const brancherPilotage = () => { brancherPanier();
    $$('[data-db-sem]').forEach(b => { b.onclick = () => { const k = +b.dataset.dbSem, l = G.dbSem || lundi(auj()); G.dbSem = k ? plus(l, k) : null; if (G.dbSem && G.dbSem > auj()) G.dbSem = null; rendre(); }; });
    if ($('#db-sem')) $('#db-sem').onchange = e => { const v = e.target.value; G.dbSem = v && v <= auj() ? lundi(v) : null; if (G.dbSem === lundi(auj())) G.dbSem = null; rendre(); };
    const lire = () => $$('#b-pics tbody tr[data-id]').map(tr => { const v = n => tr.querySelector(`[name=${n}]`).value; const d = v('debut') || auj(), f = v('fin') || d; return { id: tr.dataset.id, nom: v('nom').trim() || 'Pic', debut: d <= f ? d : f, fin: d <= f ? f : d, boutique: v('boutique'), coef: Math.min(300, Math.max(-90, Math.round(Number(v('coef')) || 0))) }; });
    $$('#b-pics input, #b-pics select').forEach(i => { i.onchange = A().action(async () => { G.d.pics = lire(); saisonC = new Map(); await sauver('pics'); rendre(); }); });
    $('#b-pic-plus').onclick = A().action(async () => { G.d.pics = [...lire(), { id: uid('pic'), nom: 'Nouveau pic', debut: auj(), fin: plus(auj(), 7), boutique: 'deux', coef: 20 }]; await sauver('pics'); rendre(); });
    $$('[data-pic-x]').forEach(b => { b.onclick = A().action(async () => { G.d.pics = lire().filter(p => p.id !== b.dataset.picX); await sauver('pics'); rendre(); }); });
  };
  /* the 8 most urgent, plus the first line of every engine not yet shown, so no engine is buried under stock alerts */
  const visibles = a => { const cle = x => x[5] || x[4], v = a.slice(0, 8), vus = new Set(v.map(cle)); for (const x of a.slice(8)) if (!vus.has(cle(x))) { vus.add(cle(x)); v.push(x); } return a.filter(x => v.includes(x)); };
  /* ═════════ BUSINESS DASHBOARD (owner, 3 Dec 2026; Boon OS sections 4 and 5): revenue, costs and profit per store, why, alarms ═════════
     Revenue from imported sales (demo estimate when none). Expenses carry a shop; shared ones are split by revenue share.
     Expenses are spread over their month (rent paid on the 1st counts 1/30 per day), so a day or a week can be compared. */
  const PER_DB = { jour: ['Aujourd’hui', 'même jour la semaine dernière'], semaine: ['Cette semaine', 'mêmes jours la semaine dernière'], mois: ['Ce mois', 'mêmes jours le mois dernier'] };
  const finMois = m => plus(mois(plus(m + '-28', 4)) + '-01', -1);
  const bornesDb = (p, prec) => { const a = auj();
    if (p === 'jour') return prec ? { de: plus(a, -7), fin: plus(a, -7) } : { de: a, fin: a };
    if (p === 'semaine') { const l = G.dbSem || lundi(a), f0 = plus(l, 6), f = f0 < a ? f0 : a; return prec ? { de: plus(l, -7), fin: plus(f, -7) } : { de: l, fin: f }; }
    const d1 = a.slice(0, 8) + '01', n = +a.slice(8); if (!prec) return { de: d1, fin: a };
    const pm = mois(plus(d1, -1)) + '-01', f = plus(pm, n - 1), fm = finMois(mois(pm)); return { de: pm, fin: f < fm ? f : fm }; };
  const joursEntre = (de, fin) => { const o = []; for (let j = de; j <= fin; j = plus(j, 1)) o.push(j); return o; };
  const caDemoJour = j => { const w = jw(j); if (w === 6) return 0; let g = Number(j.replace(/-/g, '')) % 2147483647 || 7; g = (g * 16807) % 2147483647; return G.d.recettes.reduce((t, r) => t + (r.parJour || 0) * (r.prix || 0), 0) * 0.8 * (w >= 4 ? 1.25 : 1) * (0.85 + g / 2147483647 * 0.3); };
  const caDb = (de, fin) => { const L = (G.ventes || []).filter(l => l.j >= de && l.j <= fin), o = { sophia: { ttc: 0, ht: 0 }, antibes: { ttc: 0, ht: 0 } };
    if ((G.ventes || []).length) { for (const l of L) { const b = l.b === 'antibes' ? 'antibes' : 'sophia', t = l.m / 100; o[b].ttc += t; o[b].ht += t / (1 + tvaVente(l) / 100); } return { o, demo: false, L }; }
    if (!G.demo) return { o, demo: false, L };
    const ps = (G.d.reglages.partSophia ?? 60) / 100; for (const j of joursEntre(de, fin)) { const t = caDemoJour(j); if (ouvert6('sophia', j)) o.sophia.ttc += t * ps; if (ouvert6('antibes', j)) o.antibes.ttc += t * (1 - ps); } /* a closed shop sells nothing, demo included */ for (const b of ['sophia', 'antibes']) o[b].ht = o[b].ttc / 1.1; return { o, demo: true, L }; };
  /* one store's (or both stores') figures for a range */
  const chiffresDb = (de, fin, b) => { const C = caDb(de, fin), tot = C.o.sophia.ht + C.o.antibes.ht, part = bb => bb === 'deux' ? 1 : tot > 0 ? C.o[bb].ht / tot : bb === 'sophia' ? (G.d.reglages.partSophia ?? 60) / 100 : 1 - (G.d.reglages.partSophia ?? 60) / 100;
    const ca = b === 'deux' ? tot : C.o[b].ht, quote = d => b === 'deux' ? 1 : (d.boutique === b ? 1 : (!d.boutique || d.boutique === 'deux') ? part(b) : 0);
    let achats = 0, salReel = 0, autres = 0; const moisVus = new Set(joursEntre(de, fin).map(mois));
    for (const m of moisVus) { const jm = joursEntre(de, fin).filter(j => mois(j) === m).length, k = jm / +finMois(m).slice(8);
      for (const d of G.d.depenses.filter(x => mois(x.date) === m)) { const v = d.ht * quote(d) * k; if (d.cat === 'achats') achats += v; else if (d.cat === 'salaires' || d.cat === 'charges') salReel += v; else autres += v; } }
    const ch = (G.d.reglages.charges || 0) / 100; let paie = 0;
    for (const h of G.d.heures) { if (h.jour < de || h.jour > fin) continue; const e = G.d.employes.find(x => x.id === h.emp); if (!e) continue; const k = b === 'deux' ? 1 : e.boutique === b ? 1 : e.boutique === 'deux' ? 0.5 : 0; paie += heuresSeg(h) * (e.taux || 0) * (1 + ch) * k; }
    const salaires = salReel > 0 ? salReel : paie, res = ca - achats - salaires - autres;
    return { ca, ttc: b === 'deux' ? C.o.sophia.ttc + C.o.antibes.ttc : C.o[b].ttc, achats, salaires, salEstime: !(salReel > 0), autres, res, demo: C.demo, L: C.L.filter(l => b === 'deux' || (l.b === 'antibes' ? 'antibes' : 'sophia') === b) }; };
  /* "why": the biggest changes in euros against the previous period, plain words */
  const pourquoi = (x, y) => { const pct = (a, b) => b ? Math.round((a / b - 1) * 100) : null, it = [
      { k: 'CA', d: x.ca - y.ca, txt: `chiffre d’affaires ${x.ca >= y.ca ? '+' : '−'}${eur(Math.abs(x.ca - y.ca))}${pct(x.ca, y.ca) !== null ? ` (${pct(x.ca, y.ca) > 0 ? '+' : ''}${pct(x.ca, y.ca)} %)` : ''}` },
      { k: 'achats', d: -(x.achats - y.achats), txt: `achats matières ${x.achats >= y.achats ? '+' : '−'}${eur(Math.abs(x.achats - y.achats))}` },
      { k: 'salaires', d: -(x.salaires - y.salaires), txt: `masse salariale ${x.salaires >= y.salaires ? '+' : '−'}${eur(Math.abs(x.salaires - y.salaires))}` },
      { k: 'autres', d: -(x.autres - y.autres), txt: `autres frais ${x.autres >= y.autres ? '+' : '−'}${eur(Math.abs(x.autres - y.autres))}` }].filter(z => Math.abs(z.d) >= 1).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 3);
    const alertes = []; if (x.ca > 0 && x.achats / x.ca > 0.33) alertes.push(`food cost à ${pc(x.achats / x.ca)} (cible 28 à 32 %)`); if (x.ca > 0 && x.salaires / x.ca > 0.38) alertes.push(`masse salariale à ${pc(x.salaires / x.ca)} (cible ≤ 35 %)`); if (x.res < 0) alertes.push('en perte sur la période');
    return { it, alertes, d: x.res - y.res }; };
  /* gauges and charts for Boon Brain (owner, 3 Dec 2026). Status colours always come with an icon and a word. */
  const ST = { bon: ['#0aac23', '✓', 'Dans la cible'], att: ['#fbb315', '!', 'À surveiller'], mal: ['#dc3c3d', '✕', 'Hors cible'] };
  const jauge = (nom, v, cible, sens, max) => { if (!Number.isFinite(v)) return `<div class="jg"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="#e3e9dd" stroke-width="11" stroke-linecap="round"/></svg><b>–</b><span>${nom}</span></div>`;
    const s = sens === 'max' ? (v <= cible ? 'bon' : v <= cible + 0.03 ? 'att' : 'mal') : (v >= cible ? 'bon' : v >= 0 ? 'att' : 'mal'), f = Math.max(0, Math.min(1, v / max)), a = Math.PI * (1 - f), x = 60 + 50 * Math.cos(a), y = 62 - 50 * Math.sin(a), ct = Math.PI * (1 - Math.min(1, cible / max)), tx = 60 + 50 * Math.cos(ct), ty = 62 - 50 * Math.sin(ct), tx2 = 60 + 38 * Math.cos(ct), ty2 = 62 - 38 * Math.sin(ct);
    return `<div class="jg" title="${nom} : ${pc(v)} · cible ${sens === 'max' ? '≤' : '≥'} ${pc(cible)}"><svg viewBox="0 0 120 70" role="img" aria-label="${nom} ${pc(v)}, cible ${sens === 'max' ? 'au plus' : 'au moins'} ${pc(cible)}"><path d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="#e3e9dd" stroke-width="11" stroke-linecap="round"/>${f > 0 ? `<path d="M10 62 A50 50 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${ST[s][0]}" stroke-width="11" stroke-linecap="round"/>` : ''}<line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${tx2.toFixed(1)}" y2="${ty2.toFixed(1)}" stroke="#032F17" stroke-width="2.5"/></svg>
      <b>${pc(v)}</b><span>${nom}</span><small class="jg-${s}">${ST[s][1]} ${ST[s][2]}</small></div>`; };
  /* daily bars: revenue per store (grouped) and result of the view (green above zero, red below) */
  const graphiques = (cur, vue) => { const jours = G.dbP === 'jour' ? joursEntre(plus(auj(), -6), auj()) : joursEntre(cur.de, cur.fin), mags = vue === 'deux' ? ['sophia', 'antibes'] : [vue], COUL = { sophia: '#257de0', antibes: '#f47230' };
    const ca = jours.map(j => mags.map(b => chiffresDb(j, j, b).ca)), res = jours.map(j => chiffresDb(j, j, vue).res), maxCa = Math.max(1, ...ca.flat()), ext = Math.max(1, ...res.map(Math.abs)), W = 640, H = 170, g = 34, l = (W - g) / jours.length, bw = Math.max(3, Math.min(26, (l - 6) / mags.length - 2)), jl = j => j.slice(8) + '/' + j.slice(5, 7), pas = Math.ceil(jours.length / 12);
    const barresCa = jours.map((j, i) => mags.map((b, k) => { const h = ca[i][k] / maxCa * (H - 30), x = g + i * l + (l - mags.length * (bw + 2)) / 2 + k * (bw + 2); return `<rect x="${x.toFixed(1)}" y="${(H - 18 - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" rx="2" fill="${COUL[b]}"><title>${SHOPS[b]} · ${frc(j)} : ${eur(ca[i][k])} HT</title></rect>`; }).join('')).join('');
    const z = H / 2, barresR = jours.map((j, i) => { const h = Math.abs(res[i]) / ext * (z - 16), x = g + i * l + (l - bw) / 2, pos = res[i] >= 0; return `<rect x="${x.toFixed(1)}" y="${(pos ? z - h : z).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${pos ? '#0aac23' : '#dc3c3d'}"><title>${frc(j)} : ${pos ? 'bénéfice' : 'perte'} ${eur(res[i])}</title></rect>`; }).join('');
    const axeX = (y) => jours.map((j, i) => i % pas ? '' : `<text x="${(g + i * l + l / 2).toFixed(1)}" y="${y}" text-anchor="middle" class="ax">${jl(j)}</text>`).join('');
    return `<div class="db-graphs"><figure class="db-fig"><figcaption>Chiffre d’affaires HT par jour${G.dbP === 'jour' ? ' (7 derniers jours)' : ''}</figcaption>${mags.length > 1 ? `<p class="db-leg">${mags.map(b => `<span><i style="background:${COUL[b]}"></i>${SHOPS[b]}</span>`).join('')}</p>` : ''}
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Chiffre d’affaires HT par jour"><line x1="${g}" y1="${H - 18}" x2="${W}" y2="${H - 18}" class="base"/><text x="${g - 4}" y="14" text-anchor="end" class="ax">${eur(maxCa).replace(/,\d+/, '')}</text>${barresCa}${axeX(H - 4)}</svg></figure>
      <figure class="db-fig"><figcaption>Résultat par jour · ${vue === 'deux' ? 'les deux boutiques' : SHOPS[vue]}</figcaption><p class="db-leg"><span><i style="background:#0aac23"></i>✓ bénéfice</span><span><i style="background:#dc3c3d"></i>✕ perte</span></p>
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Résultat par jour"><line x1="${g}" y1="${z}" x2="${W}" y2="${z}" class="base"/><text x="${g - 4}" y="${z + 4}" text-anchor="end" class="ax">0</text>${barresR}${axeX(H - 4)}</svg></figure></div>`; };
  /* week view (owner, 3 Dec 2026: "give table for all days in 1 week, add a calendar to view week per week") */
  const semaineDb = vue => { const l = G.dbSem || lundi(auj()), J = joursEntre(l, plus(l, 6)), cols = vue === 'deux' ? ['sophia', 'antibes'] : [vue], NOMJ = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    const lig = J.map(j => j > auj() ? { j, futur: true } : { j, ca: cols.map(b => chiffresDb(j, j, b).ca), x: chiffresDb(j, j, vue) }), passe = lig.filter(r => !r.futur), som = k => passe.reduce((t, r) => t + r.x[k], 0);
    return `<div class="db-sem"><div class="rang db-cal"><button type="button" data-db-sem="-7" aria-label="Semaine précédente">‹ Semaine précédente</button><label>Semaine du <input type="date" id="db-sem" value="${l}"></label><button type="button" data-db-sem="7" aria-label="Semaine suivante"${plus(l, 7) > auj() ? ' disabled' : ''}>Semaine suivante ›</button>${l !== lundi(auj()) ? '<button type="button" class="lien" data-db-sem="0">Cette semaine</button>' : ''}</div>
      <div class="v-defile"><table class="v-tab db-semt"><thead><tr><th>Jour</th>${cols.map(b => `<th>CA HT ${vue === 'deux' ? SHOPS[b].split(' ')[0] : ''}</th>`).join('')}${vue === 'deux' ? '<th>CA HT total</th>' : ''}<th>Achats matières</th><th>Masse salariale</th><th>Autres frais</th><th>Résultat</th></tr></thead>
      <tbody>${lig.map((r, i) => `<tr${r.futur ? ' class="db-futur"' : ''}><td><b>${NOMJ[i]}</b> ${fr(r.j)}</td>${r.futur ? `<td colspan="${cols.length + (vue === 'deux' ? 1 : 0) + 4}">à venir</td>` : `${r.ca.map(v => `<td>${eur(v)}</td>`).join('')}${vue === 'deux' ? `<td><b>${eur(r.x.ca)}</b></td>` : ''}<td>${eur(r.x.achats)}</td><td>${eur(r.x.salaires)}</td><td>${eur(r.x.autres)}</td><td class="${r.x.res >= 0 ? 'up' : 'down'}"><b>${eur(r.x.res)}</b></td>`}</tr>`).join('')}</tbody>
      <tfoot><tr><th>Semaine${passe.length < 7 ? ` (${passe.length} j)` : ''}</th>${cols.map((b, k) => `<th>${eur(passe.reduce((t, r) => t + r.ca[k], 0))}</th>`).join('')}${vue === 'deux' ? `<th>${eur(som('ca'))}</th>` : ''}<th>${eur(som('achats'))}</th><th>${eur(som('salaires'))}</th><th>${eur(som('autres'))}</th><th class="${som('res') >= 0 ? 'up' : 'down'}">${eur(som('res'))}</th></tr></tfoot></table></div></div>`; };
  const tableauDeBord = () => { const p = G.dbP = G.dbP || 'mois', vue = G.dbB = G.dbB || 'deux', cur = bornesDb(p, false), pre = bornesDb(p, true), cols = vue === 'deux' ? ['sophia', 'antibes', 'deux'] : [vue];
    const nomB = b => b === 'deux' ? 'Les deux boutiques' : SHOPS[b], fl = (a, b, inv) => { if (!b) return ''; const v = Math.round((a / b - 1) * 100), bon = inv ? v <= 0 : v >= 0; return `<small class="${bon ? 'up' : 'down'}">${v > 0 ? '+' : ''}${v} %</small>`; };
    const cartes = cols.map(b => { const x = chiffresDb(cur.de, cur.fin, b), y = chiffresDb(pre.de, pre.fin, b), w = pourquoi(x, y), r = v => x.ca ? pc(v / x.ca) : '–';
      return `<article class="db-b${x.res < 0 ? ' db-perte' : ''}"><h3>${nomB(b)}</h3><p class="db-res"><span>${x.res >= 0 ? 'Bénéfice' : 'Perte'}</span><b>${eur(x.res)}</b>${x.ca ? `<small>marge ${pc(x.res / x.ca)}</small>` : ''}</p>
        <div class="jg-r">${jauge('Food cost', x.ca ? x.achats / x.ca : NaN, 0.32, 'max', 0.6)}${jauge('Masse salariale', x.ca ? x.salaires / x.ca : NaN, 0.35, 'max', 0.7)}${jauge('Marge', x.ca ? x.res / x.ca : NaN, 0.10, 'min', 0.4)}</div>
        <table class="db-t"><tbody><tr><td>Chiffre d’affaires HT</td><td>${eur(x.ca)} ${fl(x.ca, y.ca)}</td></tr><tr><td>Achats matières</td><td>${eur(x.achats)} <small>${r(x.achats)}</small></td></tr><tr><td>Masse salariale${x.salEstime ? ' <small>(planning)</small>' : ''}</td><td>${eur(x.salaires)} <small>${r(x.salaires)}</small></td></tr><tr><td>Autres frais</td><td>${eur(x.autres)} <small>${r(x.autres)}</small></td></tr></tbody></table>
        <p class="db-why"><b>Pourquoi ?</b> Résultat ${w.d >= 0 ? '+' : '−'}${eur(Math.abs(w.d))} vs ${PER_DB[p][1]}${w.it.length ? ' : ' + w.it.map(z => z.txt).join(', ') : ''}.${w.alertes.length ? ` <span class="down">Attention : ${w.alertes.join(', ')}.</span>` : ''}</p></article>`; }).join('');
    const xs = chiffresDb(cur.de, cur.fin, vue), prod = {}; for (const l of xs.L) prod[l.p] = (prod[l.p] || 0) + l.m / 100; const rang = Object.entries(prod).sort((a, b) => b[1] - a[1]), can = {}; for (const l of xs.L) { const c = l.c || 'site'; can[c] = (can[c] || 0) + l.m / 100; } const totC = Object.values(can).reduce((a, b) => a + b, 0);
    return `<section class="carte db"><div class="g-tete"><h2>Performance des boutiques</h2><div class="rang"><span class="v-per" role="group" aria-label="Boutique">${[['deux', 'Toutes'], ['sophia', 'Sophia'], ['antibes', 'Antibes']].map(([k, v]) => `<button type="button" data-db-b="${k}" aria-pressed="${vue === k}">${v}</button>`).join('')}</span><span class="v-per" role="group" aria-label="Période">${Object.entries(PER_DB).map(([k, v]) => `<button type="button" data-db-p="${k}" aria-pressed="${p === k}">${v[0]}</button>`).join('')}</span></div></div>
      <p class="aide">Du ${fr(cur.de)} au ${fr(cur.fin)}, comparé aux ${PER_DB[p][1]}. ${xs.demo ? '<b>Chiffre d’affaires de démonstration</b> : importez vos ventes dans l’onglet Ventes. ' : ''}Frais lissés sur leur mois (un loyer compte 1/30 par jour) et frais partagés répartis selon le CA de chaque boutique, pour comparer un jour ou une semaine ; l’onglet Comptabilité garde les montants exacts du mois.</p>
      <div class="db-grille">${cartes}</div>
      ${p === 'semaine' ? semaineDb(vue) : ''}
      ${graphiques(cur, vue)}
      ${xs.L.length ? `<div class="v-grille db-ventes"><div><h3>Meilleures ventes</h3><ol>${rang.slice(0, 3).map(([k, v]) => `<li>${esc(k)} <b>${eur(v)}</b></li>`).join('')}</ol><h3>Moins vendus</h3><ol>${rang.slice(-3).reverse().map(([k, v]) => `<li>${esc(k)} <b>${eur(v)}</b></li>`).join('')}</ol></div><div><h3>Canaux</h3><ul>${Object.entries(can).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li>${esc(k)} <b>${eur(v)}</b> <small>${pc(v / totC)}</small></li>`).join('')}</ul><button type="button" class="g-btn" data-aller="ventes">Voir le détail des ventes</button></div></div>` : `<p class="aide">Les meilleures ventes et les canaux apparaîtront ici dès que des ventes seront importées (onglet Ventes).</p>`}</section>`; };
  /* sales ranking: shops, dishes, hours, days (owner, 31 Dec 2026); drawn by js/classement.js, its own period and shop */
  const classementCarte = () => window.MBClassement ? MBClassement.carte(G.ventes || [], { auj: auj(), periode: G.clP = G.clP || 'mois', boutique: G.clB = G.clB || 'deux', plats: (G.d.recettes || []).map(r => r.nom).filter(Boolean) }) : '';
  /* today's alerts, every engine in one list: used by the Boon Brain page and, on the server, by the team's data (owner, 20 Dec 2026) */
  const syntheseJour = () => {
    const debutMois = +auj().slice(8) < 10, m = debutMois ? mois(plus(auj().slice(0, 8) + '01', -1)) : mois(auj()), B = bilanMois(m), Q = ['sophia', 'antibes'].flatMap(b => avecShop(b, () => quandAcheter().map(x => ({ ...x, b })))).sort((a, b) => a.cover - b.cover), rouge = Q.filter(x => x.statut === 'rouge'), orange = Q.filter(x => x.statut === 'orange'), P = avecShop('deux', plan);
    const aPayer = G.d.depenses.filter(d => !d.paye).sort((a, b) => (a.echeance || a.date).localeCompare(b.echeance || b.date)), retard = aPayer.filter(d => (d.echeance || d.date) < auj());
    const nouv = G.d.candidatures.filter(c => c.etape === 'recue'), vieux = nouv.filter(c => c.date && c.date <= plus(auj(), -3));
    const sem = G.d.heures.filter(h => h.jour >= lundi(auj()) && h.jour < plus(lundi(auj()), 7)), hSem = sem.reduce((t, h) => t + heuresSeg(h), 0);
    const actions = [
      /* basket first: unconfirmed supplier orders hold up tomorrow's production */
      ...(() => { const P = platsVisible() ? G.d.commandes.filter(c => c.statut === 'panier') : []; return P.length ? [[`${P.length} commande(s) fournisseur à confirmer`, `${eur(P.reduce((t, c) => t + totalCmd(c), 0))} HT dans le panier : ${estAdmin() ? 'confirmez-les dans le panier ci-dessus' : 'en attente de l’administrateur'}`, 'atelier', 'rouge', 'Achats et ruptures']] : []; })(),
      ...((G.d.mouvements || [])[0]?.manque || []).map(k => { const [b, id] = k.includes(':') ? k.split(':') : ['sophia', k]; return [`Recompter ${esc(ing(id)?.nom || id)} · ${SHOPS[b] || ''}`, 'Les ventes ont épuisé le stock théorique : faites un inventaire', 'stock', 'orange']; }),
      ...rouge.map(x => [`Commander ${esc(x.i.nom)} · ${SHOPS[x.b]}`, `${nb(x.cover, 1)} jour(s) de stock, livraison en ${x.i.delai} j (${esc(x.i.fournisseur || 'fournisseur ?')})`, 'stock', 'rouge']),
      ...retard.map(d => [`Payer ${esc(d.libelle)}`, `${eur(d.ht * (1 + d.tva / 100))} TTC, échéance dépassée (${fr(d.echeance || d.date)})`, 'compta', 'rouge']),
      ...vieux.map(c => [`Répondre à ${esc(c.nom)}`, `Candidature ${esc(c.poste)} reçue le ${fr(c.date)}`, 'equipe', 'orange']),
      ...orange.slice(0, 4).map(x => [`Prévoir ${esc(x.i.nom)} · ${SHOPS[x.b]}`, x.dlcProche ? `Date limite le ${fr(x.i.dlc)} : à utiliser en premier` : `Commander avant le ${fr(x.cmd)}`, 'stock', 'orange']),
      ...aPayer.filter(d => !retard.includes(d)).slice(0, 3).map(d => [`À payer : ${esc(d.libelle)}`, `${eur(d.ht * (1 + d.tva / 100))} TTC le ${fr(d.echeance || d.date)}`, 'compta', 'jaune']), ...brainActions()]
      /* Boon Brain: every engine's alerts in one list, most urgent first, each tagged with the engine that raised it */
      .map(a => a[4] ? a : [...a, { stock: 'Achats et ruptures', compta: 'Comptabilité', equipe: 'Équipe', atelier: 'Production' }[a[2]] || 'Synthèse'])
      .map((a, k) => [a, k]).sort((x, y) => ({ rouge: 0, orange: 1, jaune: 2 }[x[0][3]] - { rouge: 0, orange: 1, jaune: 2 }[y[0][3]]) || x[1] - y[1]).map(x => x[0]);
    return { actions, debutMois, m, B, Q, rouge, orange, P, aPayer, retard, nouv, vieux, sem, hSem }; };
  const pilotage = () => { const { actions, debutMois, m, B, Q, rouge, orange, P, aPayer, retard, nouv, vieux, sem, hSem } = syntheseJour();
    return `<h1>Boon OS</h1>${bandeau()}<p class="aide">Comment chaque boutique se porte, pourquoi, et ce qu’il faut faire aujourd’hui, ${frc(auj())}.</p>
      ${chantiersCarte()}
      ${calendrierCarte()}
      ${equipeIA()}
      ${pertesBrain()}
      ${finVieBrain()}
      ${tableauDeBord()}
      ${classementCarte()}
      ${panierCarte()}
      ${carteStockSemaine()}
      <section class="carte"><h2>Aujourd’hui (${actions.length})</h2>${actions.length ? `<ul class="g-actions">${(G.toutVoir ? actions : visibles(actions)).map(([t, d, o, c, m]) => `<li class="g-a-${c}"><div><b>${t}</b><small>${d}</small><small class="b-moteur">Boon OS · ${m}</small></div><button type="button" data-aller="${o}">Ouvrir</button></li>`).join('')}</ul>${actions.length > visibles(actions).length && !G.toutVoir ? `<p><button type="button" class="g-btn" id="b-tout">Voir les ${actions.length - visibles(actions).length} autres</button></p>` : ''}` : '<p>Rien d’urgent. Bonne journée !</p>'}</section>
      <div class="v-grille"><section class="carte"><h2>Stock</h2><p><b>${rouge.length}</b> ingrédient(s) à commander, <b>${orange.length}</b> à surveiller. Valeur du stock : <b>${eur(G.d.ingredients.reduce((t, i) => t + i.stock * prixU(i), 0))}</b> (Sophia ${eur(G.d.ingredients.reduce((t, i) => t + (i.stocks?.sophia || 0) * prixU(i), 0))}, Antibes ${eur(G.d.ingredients.reduce((t, i) => t + (i.stocks?.antibes || 0) * prixU(i), 0))}).</p><p>Cette semaine : ${P.lots.length} fournée(s) prévue(s), ${P.cmds.length} bon(s) de commande pour ${eur(P.cmds.reduce((t, c) => t + c.total, 0))} HT.</p><button type="button" class="g-btn" data-aller="stock">Voir le stock</button></section>
      <section class="carte"><h2>Équipe</h2><p><b>${G.d.employes.filter(e => e.actif).length}</b> salarié(s) actif(s), <b>${nb(hSem, 1)} h</b> planifiées cette semaine.</p><p><b>${nouv.length}</b> candidature(s) à traiter, ${G.d.candidatures.filter(c => ['entretien', 'essai', 'offre'].includes(c.etape)).length} en cours.</p><button type="button" class="g-btn" data-aller="equipe">Voir l’équipe</button></section>
      <section class="carte"><h2>Comptabilité</h2><p>TVA estimée du mois : <b>${eur(B.tvaCol - B.tvaDed)}</b> (collectée ${eur(B.tvaCol)} − déductible ${eur(B.tvaDed)}).</p><p><b>${aPayer.length}</b> facture(s) à payer pour ${eur(aPayer.reduce((t, d) => t + d.ht * (1 + d.tva / 100), 0))} TTC.</p><button type="button" class="g-btn" data-aller="compta">Voir la comptabilité</button></section></div>
      ${boonOs()}`; };

  /* ═════════ STOCK ═════════ */
  /* ═════════ new modules (owner, 3 Dec 2026): suppliers, clock-in, cash count. Enabled for everyone by the owner (3 Dec 2026):
     on unless "modulesOff" is ticked (older saves wrote nouveau: false, so that key can no longer mean "off") ═════════ */
  const nouveauActif = () => !G.d.reglages.modulesOff;
  const nouveauVisible = () => nouveauActif() || /[?&]apercu=nouveau\b/.test(location.search);
  const interNouveau = () => `<label class="pl-on"><input type="checkbox" data-nouveau${nouveauActif() ? ' checked' : ''}> Afficher « Fournisseurs », « Pointage » et « Comptage de caisse » à tous les utilisateurs</label>`;
  const banNouveau = () => nouveauActif() ? '' : '<p class="v-demo">Aperçu : visible seulement avec <code>?apercu=nouveau</code> dans l’adresse, jusqu’à ce que vous cochiez la case en bas de cette carte.</p>';
  const fournisseursListe = () => { const noms = new Set([...G.d.fournisseurs.map(f => f.nom), ...G.d.ingredients.map(i => i.fournisseur).filter(Boolean)]);
    return [...noms].sort((a, b) => a.localeCompare(b)).map(nom => { const f = G.d.fournisseurs.find(x => x.nom === nom) || { id: '', nom, tel: '', email: '', delai: 0, jours: '', secours: '', plan: '', note: '' }, ings = G.d.ingredients.filter(i => i.fournisseur === nom);
      return { f, ings, delai: f.delai || Math.max(0, ...ings.map(i => i.delai || 0)), urgents: avecShop('deux', quandAcheter).filter(x => x.i.fournisseur === nom && x.statut === 'rouge').map(x => x.i) }; }); };
  const fournisseursCarte = () => { if (!nouveauVisible()) return ''; const L = fournisseursListe(), sans = L.filter(x => !x.f.secours && x.ings.length), sansF = G.d.ingredients.filter(i => !i.fournisseur);
    return `<section class="carte" id="g-fourn"><h2>Fournisseurs</h2>${banNouveau()}<p class="aide">Qui vous livre quoi, en combien de jours, et que faire s’il manque : le fournisseur de secours et le plan B. La liste se crée à partir des fournisseurs indiqués sur les ingrédients.</p>
      ${sans.length ? `<p class="v-demo">⚠ ${sans.length} fournisseur(s) sans solution de secours : ${sans.map(x => `<b>${esc(x.f.nom)}</b>${x.urgents.length ? ` (${x.urgents.length} ingrédient(s) à commander maintenant)` : ''}`).join(', ')}.</p>` : ''}
      ${sansF.length ? `<p class="aide">${sansF.length} ingrédient(s) sans fournisseur : ${sansF.slice(0, 8).map(i => esc(i.nom)).join(', ')}${sansF.length > 8 ? '…' : ''} (à compléter dans « Ingrédients »).</p>` : ''}
      <form id="g-fourn-f"><div class="v-defile"><table class="v-tab g-edit g-fourn"><thead><tr><th>Fournisseur</th><th>Ce qu’il fournit</th><th>Délai (j)</th><th>Jours de livraison</th><th>Téléphone</th><th>E-mail</th><th>Secours</th><th>Plan B</th><th>Lien de paiement</th></tr></thead><tbody>${L.map(x => `<tr data-nom="${esc(x.f.nom)}"><td><b>${esc(x.f.nom)}</b>${x.urgents.length ? `<small class="down">${x.urgents.length} à commander</small>` : ''}</td>
        <td><small>${x.ings.length ? x.ings.map(i => esc(i.nom)).join(', ') : '–'}</small></td><td><input name="delai" type="number" min="0" max="60" value="${x.delai}" aria-label="Délai ${esc(x.f.nom)}"></td><td><input name="jours" maxlength="60" value="${esc(x.f.jours)}" placeholder="lun, jeu" aria-label="Jours de livraison"></td>
        <td><input name="tel" maxlength="30" value="${esc(x.f.tel)}" aria-label="Téléphone"></td><td><input name="email" type="email" maxlength="120" value="${esc(x.f.email)}" aria-label="E-mail"></td><td><input name="secours" maxlength="80" value="${esc(x.f.secours)}" placeholder="autre fournisseur" aria-label="Fournisseur de secours"></td><td><input name="plan" maxlength="400" value="${esc(x.f.plan)}" placeholder="ex. cash & carry, plat retiré" aria-label="Plan B"></td><td><input name="lien" type="url" maxlength="300" pattern="https://.+" value="${esc(x.f.lienPaiement || '')}" placeholder="https://… (page de paiement du fournisseur)" aria-label="Lien de paiement de ${esc(x.f.nom)}"></td></tr>`).join('') || '<tr><td colspan="9">Aucun fournisseur : indiquez-les sur les ingrédients.</td></tr>'}</tbody></table></div>
        <div class="rang"><button class="btn vert">Enregistrer les fournisseurs</button><span class="aide">Le délai s’applique à tous ses ingrédients (calcul « commander avant le »).</span></div></form>${interNouveau()}</section>`; };
  /* ── clock-in / clock-out (Équipe): compared with the planning; alarms for absence, late arrival, missing clock-out, extra time ── */
  const maintenant = () => new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const minutesH = h => { const [a, b] = String(h || '').split(':').map(Number); return a * 60 + b; };
  const RETARD = 10, ABSENCE = 15, OUBLI = 30, SUP = 30;
  const etatPointage = (e, j, heure = j === auj() ? maintenant() : '23:59') => { const plan = G.d.heures.filter(h => h.emp === e.id && h.jour === j).sort((a, b) => a.debut.localeCompare(b.debut)), pts = G.d.pointages.filter(p => p.emp === e.id && p.jour === j).sort((a, b) => a.entree.localeCompare(b.entree));
    const prevu = plan.reduce((t, h) => t + heuresSeg(h) * 60, 0), fait = pts.reduce((t, p) => t + (p.sortie ? Math.max(0, minutesH(p.sortie) - minutesH(p.entree)) : 0), 0), now = minutesH(heure);
    let s = ['', '–', ''];
    if (plan.length && !pts.length) s = now >= minutesH(plan[0].debut) + ABSENCE ? ['rouge', 'Absent ou non pointé', `prévu à ${plan[0].debut}`] : ['', 'Pas encore arrivé', `prévu à ${plan[0].debut}`];
    else if (pts.length) { const ret = plan.length ? minutesH(pts[0].entree) - minutesH(plan[0].debut) : 0, ouvert = pts.find(p => !p.sortie), finPrevue = plan.length ? minutesH(plan[plan.length - 1].fin) : null;
      if (ouvert && finPrevue != null && now >= finPrevue + OUBLI) s = ['orange', 'Départ non pointé', `fin prévue ${plan[plan.length - 1].fin}`];
      else if (ret > RETARD) s = ['orange', `Retard de ${ret} min`, `arrivé à ${pts[0].entree}`];
      else if (!ouvert && plan.length && fait - prevu > SUP) s = ['jaune', `+${Math.round(fait - prevu)} min`, 'au-delà du planning'];
      else s = ['ok', ouvert ? 'Présent' : 'Terminé', `arrivé à ${pts[0].entree}`]; }
    else if (!plan.length) s = ['', 'Pas prévu', ''];
    return { e, plan, pts, prevu, fait, s }; };
  const pointageCarte = () => { if (!nouveauVisible()) return ''; const j = G.ptJour = G.ptJour || auj(), L = G.d.employes.filter(e => e.actif !== false).map(e => etatPointage(e, j)).sort((a, b) => (b.plan.length - a.plan.length) || a.e.nom.localeCompare(b.e.nom));
    return `<section class="carte" id="g-pointage"><div class="g-tete"><h2>Pointage</h2><label>Jour <input type="date" id="pt-jour" value="${j}" max="${auj()}"></label></div>${banNouveau()}
      <p class="aide">Chaque salarié pointe son arrivée et son départ (téléphone ou caisse). Comparé au planning : absent après ${ABSENCE} min, retard au-delà de ${RETARD} min, départ oublié ${OUBLI} min après la fin prévue, heures en plus au-delà de ${SUP} min. Les alertes vont dans Boon OS.</p>
      <div class="v-defile"><table class="v-tab g-pt"><thead><tr><th>Salarié</th><th>Prévu</th><th>Pointé</th><th>Statut</th><th></th></tr></thead><tbody>${L.map(x => { const ouvert = x.pts.find(p => !p.sortie);
        return `<tr data-pt-emp="${x.e.id}"><td><b>${esc(x.e.nom)}</b><small>${esc(SHOPS[x.e.boutique] || '')}</small></td><td>${x.plan.map(h => `${h.debut}–${h.fin}`).join(', ') || '–'}</td>
          <td>${x.pts.map(p => `<span class="pt-seg"><input type="time" data-pt-e="${p.id}" value="${p.entree}" aria-label="Arrivée"> → <input type="time" data-pt-s="${p.id}" value="${p.sortie || ''}" aria-label="Départ"> <button type="button" class="lien" data-pt-x="${p.id}" aria-label="Supprimer ce pointage">×</button></span>`).join('') || '–'}${x.fait ? `<small>${duree(x.fait)} travaillées${x.prevu ? ` / ${duree(x.prevu)} prévues` : ''}</small>` : ''}</td>
          <td>${x.s[0] ? `<span class="pl-st ${x.s[0] === 'ok' ? 'ok' : x.s[0] === 'jaune' ? 'orange' : x.s[0]}"><span aria-hidden="true">${x.s[0] === 'ok' ? '✓' : '!'}</span> ${esc(x.s[1])}</span>` : esc(x.s[1])}<small>${esc(x.s[2])}</small></td>
          <td>${j === auj() ? (ouvert ? `<button type="button" class="btn" data-pt-depart="${x.e.id}">Départ</button>` : `<button type="button" class="btn vert" data-pt-arrivee="${x.e.id}">Arrivée</button>`) : `<button type="button" class="lien" data-pt-ajout="${x.e.id}">Ajouter</button>`}</td></tr>`; }).join('') || '<tr><td colspan="5">Aucun salarié actif.</td></tr>'}</tbody></table></div>${interNouveau()}</section>`; };
  const brancherPointage = () => { if (!$('#g-pointage')) return; const j = G.ptJour;
    $('#pt-jour').onchange = e => { if (e.target.value) { G.ptJour = e.target.value; rendre(); } };
    $$('[data-pt-arrivee]').forEach(b => { b.onclick = A().action(async () => { const h = maintenant(); G.d.pointages.push({ id: uid('pt'), emp: b.dataset.ptArrivee, jour: auj(), entree: h, sortie: '' }); await sauver('pointages'); rendre(); A().dire(`Arrivée pointée à ${h}.`); }); });
    $$('[data-pt-depart]').forEach(b => { b.onclick = A().action(async () => { const h = maintenant(), p = G.d.pointages.find(x => x.emp === b.dataset.ptDepart && x.jour === auj() && !x.sortie); if (!p) return; p.sortie = minutesH(h) < minutesH(p.entree) ? p.entree : h; await sauver('pointages'); rendre(); A().dire(`Départ pointé à ${p.sortie}.`); }); });
    $$('[data-pt-ajout]').forEach(b => { b.onclick = A().action(async () => { const pl = G.d.heures.find(h => h.emp === b.dataset.ptAjout && h.jour === j); G.d.pointages.push({ id: uid('pt'), emp: b.dataset.ptAjout, jour: j, entree: pl ? pl.debut : '09:00', sortie: pl ? pl.fin : '' }); await sauver('pointages'); rendre(); A().dire('Pointage ajouté : corrigez les heures si besoin.'); }); });
    const corrige = (attr, champ) => $$(`[${attr}]`).forEach(i => { i.onchange = A().action(async () => { const p = G.d.pointages.find(x => x.id === i.getAttribute(attr)); if (!p) return; if (champ === 'entree' && !i.value) return A().dire('L’arrivée est obligatoire.', false); p[champ] = i.value; await sauver('pointages'); rendre(); A().dire('Pointage corrigé.'); }); });
    corrige('data-pt-e', 'entree'); corrige('data-pt-s', 'sortie');
    $$('[data-pt-x]').forEach(b => { b.onclick = A().action(async () => { if (!confirm('Supprimer ce pointage ?')) return; G.d.pointages = G.d.pointages.filter(x => x.id !== b.dataset.ptX); await sauver('pointages'); rendre(); }); }); };
  /* ── cash count (Comptabilité): counted cash vs opening float + cash taken according to the till's Z report ── */
  const seuilCaisse = () => G.d.reglages.seuilCaisse ?? 5;
  const ecartCaisse = c => c.compte - (c.fond + c.especes);
  const caisseCarte = () => { if (!nouveauVisible()) return ''; const L = G.d.caisses.filter(c => c.jour >= plus(auj(), -30)).sort((a, b) => b.jour.localeCompare(a.jour) || a.boutique.localeCompare(b.boutique)), dernier = b => G.d.caisses.filter(c => c.boutique === b).sort((a, c) => c.jour.localeCompare(a.jour))[0];
    const manquants = Object.keys(BTQ).filter(b => !G.d.caisses.some(c => c.boutique === b && c.jour === plus(auj(), -1)));
    return `<section class="carte" id="g-caisse"><h2>Comptage de caisse</h2>${banNouveau()}
      <p class="aide">Chaque soir et par boutique : fond de caisse + espèces encaissées selon le ticket Z de la caisse = ce qui doit être dans le tiroir. L’écart avec le comptage réel est signalé dans Boon OS au-delà de <b>${eur(seuilCaisse())}</b>.</p>
      ${manquants.length ? `<p class="v-demo">Comptage d’hier manquant : ${manquants.map(b => BTQ[b]).join(', ')}.</p>` : ''}
      <form class="g-form" id="cs-f"><label>Jour<input name="jour" type="date" required value="${auj()}" max="${auj()}"></label><label>Boutique<select name="boutique">${Object.entries(BTQ).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label>Fond de caisse (€)<input name="fond" type="number" min="0" step="0.01" required value="${(dernier('sophia') || {}).fond ?? 150}"></label><label>Espèces selon le ticket Z (€)<input name="especes" type="number" min="0" step="0.01" required></label>
        <label>Compté dans le tiroir (€)<input name="compte" type="number" min="0" step="0.01" required></label><label>Par<input name="par" maxlength="60" placeholder="Prénom"></label><label class="g-large">Note<input name="note" maxlength="200" placeholder="ex. erreur de rendu, remboursement"></label><button class="btn vert">Enregistrer le comptage</button></form>
      <div class="rang"><label>Alerte au-delà de <input id="cs-seuil" type="number" min="0" max="1000" step="1" value="${seuilCaisse()}"> € d’écart</label></div>
      ${L.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Jour</th><th>Boutique</th><th>Fond</th><th>Espèces (Z)</th><th>Attendu</th><th>Compté</th><th>Écart</th><th>Par</th><th></th></tr></thead><tbody>${L.map(c => { const e = ecartCaisse(c), mal = Math.abs(e) > seuilCaisse();
        return `<tr class="${mal ? 'g-manque' : ''}"><td>${fr(c.jour)}</td><td>${BTQ[c.boutique]}</td><td>${eur(c.fond)}</td><td>${eur(c.especes)}</td><td>${eur(c.fond + c.especes)}</td><td>${eur(c.compte)}</td><td><span class="pl-st ${mal ? 'rouge' : 'ok'}"><span aria-hidden="true">${mal ? '!' : '✓'}</span> ${e > 0 ? '+' : ''}${eur(e)}</span></td><td>${esc(c.par || '')}${c.note ? `<small>${esc(c.note)}</small>` : ''}</td><td><button type="button" class="lien" data-cs-x="${c.id}" aria-label="Supprimer">×</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="aide">Aucun comptage sur 30 jours.</p>'}${interNouveau()}</section>`; };
  const brancherCaisse = () => { const f = $('#cs-f'); if (!f) return;
    f.boutique.onchange = () => { const d = G.d.caisses.filter(c => c.boutique === f.boutique.value).sort((a, c) => c.jour.localeCompare(a.jour))[0]; f.fond.value = d ? d.fond : 150; };
    f.onsubmit = A().action(async e => { e.preventDefault(); const n = k => Math.round(Math.max(0, +f[k].value || 0) * 100) / 100, c = { id: uid('cs'), jour: f.jour.value, boutique: f.boutique.value, fond: n('fond'), especes: n('especes'), compte: n('compte'), par: f.par.value.trim(), note: f.note.value.trim() };
      G.d.caisses = [...G.d.caisses.filter(x => !(x.jour === c.jour && x.boutique === c.boutique)), c]; await sauver('caisses'); rendre(); const ec = ecartCaisse(c);
      A().dire(Math.abs(ec) > seuilCaisse() ? `Comptage enregistré : écart de ${eur(ec)}, signalé dans Boon OS.` : `Comptage enregistré : écart ${eur(ec)}.`, Math.abs(ec) <= seuilCaisse()); });
    $('#cs-seuil').onchange = A().action(async e => { G.d.reglages.seuilCaisse = Math.min(1000, Math.max(0, Math.round(+e.target.value) || 0)); await sauver('reglages'); rendre(); });
    $$('[data-cs-x]').forEach(b => { b.onclick = A().action(async () => { if (!confirm('Supprimer ce comptage ?')) return; G.d.caisses = G.d.caisses.filter(x => x.id !== b.dataset.csX); await sauver('caisses'); rendre(); }); }); };
  /* Boon Brain alarms from clock-in and cash count (only once the modules are visible) */
  const alarmesNouveau = () => { if (!nouveauVisible()) return []; const out = [], hier = plus(auj(), -1);
    const auj_ = G.d.employes.filter(e => e.actif !== false).map(e => etatPointage(e, auj())), hier_ = G.d.employes.filter(e => e.actif !== false).map(e => etatPointage(e, hier));
    const abs = auj_.filter(x => x.s[0] === 'rouge'); if (abs.length) out.push([`${abs.length} salarié(s) absent(s) ou non pointé(s)`, abs.map(x => `${esc(x.e.nom)} (${x.s[2]})`).join(', ') + ' : appelez-les ou trouvez un remplaçant', 'equipe', 'rouge', 'Effectifs', 'absence']);
    const ret = auj_.filter(x => /^Retard/.test(x.s[1])); if (ret.length) out.push([`${ret.length} retard(s) aujourd’hui`, ret.map(x => `${esc(x.e.nom)} : ${x.s[1].toLowerCase()}`).join(', '), 'equipe', 'orange', 'Effectifs', 'retard']);
    const oub = [...auj_, ...hier_].filter(x => x.s[1] === 'Départ non pointé'); if (oub.length) out.push([`${oub.length} départ(s) non pointé(s)`, oub.map(x => esc(x.e.nom)).join(', ') + ' : corrigez le pointage (onglet Équipe)', 'equipe', 'orange', 'Effectifs', 'oubli']);
    const sup = hier_.filter(x => x.s[0] === 'jaune'); if (sup.length) out.push([`Heures en plus hier : ${sup.map(x => esc(x.e.nom)).join(', ')}`, sup.map(x => `${esc(x.e.nom)} ${x.s[1]}`).join(', ') + ' par rapport au planning', 'equipe', 'jaune', 'Effectifs', 'sup']);
    const manq = Object.keys(BTQ).filter(b => !G.d.caisses.some(c => c.boutique === b && c.jour === hier)); if (manq.length) out.push([`Caisse d’hier non comptée : ${manq.map(b => BTQ[b]).join(', ')}`, 'Comptez le tiroir et saisissez le ticket Z (onglet Comptabilité)', 'compta', 'orange', 'Caisse', 'caisse-manque']);
    const ecarts = G.d.caisses.filter(c => c.jour >= plus(auj(), -7) && Math.abs(ecartCaisse(c)) > seuilCaisse()); if (ecarts.length) out.push([`Écart de caisse : ${ecarts.map(c => `${BTQ[c.boutique]} ${fr(c.jour)} ${ecartCaisse(c) > 0 ? '+' : ''}${eur(ecartCaisse(c))}`).slice(0, 3).join(', ')}`, 'Vérifiez le ticket Z, les remboursements et le rendu de monnaie', 'compta', 'rouge', 'Caisse', 'caisse-ecart']);
    return out; };
  const stock = () => {
    const P = plan(), Q = quandAcheter(), R = P.R, valeur = G.d.ingredients.reduce((t, i) => t + st(i) * prixU(i), 0);
    const prodRes = () => { const b = besoins(G.prod); const l = Object.entries(b).map(([id, q]) => { const i = ing(id), avec = q * (1 + marge()), manque = Math.max(0, avec - st(i)), a = manque > 0 ? arrondiLot(manque, i) : 0; return { i, q, avec, manque, a, cout: a * prixU(i) }; }).sort((x, y) => y.manque - x.manque);
      return l.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Besoin</th><th>+ ${nb(marge() * 100, 0)} % sécurité</th><th>En stock</th><th>Manque</th><th>À acheter (par lot)</th><th>Coût HT</th></tr></thead><tbody>${l.map(x => `<tr${x.manque > 0 ? ' class="g-manque"' : ''}><td>${esc(x.i.nom)}</td><td>${qte(x.q, x.i.unite)}</td><td>${qte(x.avec, x.i.unite)}</td><td>${qte(st(x.i), x.i.unite)}</td><td>${x.manque > 0 ? qte(x.manque, x.i.unite) : 'OK'}</td><td>${x.a ? qte(x.a, x.i.unite) : '–'}</td><td>${x.a ? eur(x.cout) : '–'}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="6">Total à acheter</th><th>${eur(l.reduce((t, x) => t + x.cout, 0))}</th></tr></tfoot></table></div>`
        : '<p class="aide">Indiquez des quantités ci-dessus.</p>'; };
    const h = `<h1>Stock · ${SHOPS[G.shop]}</h1>${bandeau()}${window.MBStockPlats ? MBStockPlats.html() : ''}
      <div class="g-shops" role="group" aria-label="Boutique">${Object.entries(SHOPS).map(([k, v]) => `<button type="button" data-shop="${k}" aria-pressed="${G.shop === k}">${v}</button>`).join('')}<span class="aide">Tous les calculs ci-dessous portent sur ${G.shop === 'deux' ? 'le stock des deux boutiques additionné' : 'le stock et les ventes de ' + SHOPS[G.shop]}.</span></div>
      <div class="g-reg"><label>Marge de sécurité <input type="number" id="g-marge" min="0" max="50" step="1" value="${G.d.reglages.marge || 0}"> %</label><span class="aide">Gardée en réserve dans tous les calculs : ce que vous pouvez produire, quand acheter, combien commander.</span><label>Part de Sophia dans les ventes estimées <input type="number" id="g-part" min="0" max="100" step="5" value="${G.d.reglages.partSophia ?? 60}"> %</label></div>
      ${kpi([(np => np && !valeur ? ['Valeur du stock', '–', 'prix d’achat à renseigner ci-dessous'] : ['Valeur du stock', eur(valeur), np ? `${np} ingrédients sans prix d’achat` : G.d.ingredients.length + ' ingrédients'])(G.d.ingredients.filter(i => !(i.prix > 0) && st(i) > 0).length), ['À commander', String(Q.filter(x => x.statut === 'rouge').length), 'stock ≤ délai de livraison', Q.some(x => x.statut === 'rouge') ? 'g-neg' : ''], ['À surveiller', String(Q.filter(x => x.statut === 'orange').length), 'dans les 3 jours suivants'], ['Commandes de la semaine', eur(P.cmds.reduce((t, c) => t + c.total, 0)), P.cmds.length + ' fournisseur(s), HT']])}
      ${(() => { const R0 = G.d.reglages, mv = G.d.mouvements || [], nomR = id => rec(id)?.nom || id, nomI = id => ing(id)?.nom || id, inc = Object.entries(mv[0]?.inconnus || {});
        return `<section class="carte" id="g-auto"><div class="g-tete"><h2>Déduction automatique des ventes</h2><label class="bascule"><input type="checkbox" id="g-auto-on"${R0.auto ? ' checked' : ''}> ${R0.auto ? 'Activée' : 'Désactivée'}</label></div>
          ${R0.cuisine ? '<p><b>Site, borne et caisse : déjà déduits.</b> <span>Les ingrédients sortent du stock quand la cuisine lance la commande. Ce réglage ne sert plus qu’aux ventes importées d’Uber Eats et Deliveroo.</span></p>' : ''}
          <p class="aide">${R0.auto ? `Active depuis le ${fr(R0.debut)}. Chaque vente reconnue par les mots-clés d’une recette (site, fichiers de la caisse et des plateformes importés) retire ses ingrédients du stock, une seule fois, préparations et rendement compris. Mise à jour à l’ouverture de l’admin, après chaque import et toutes les 10 minutes${R0.depuis ? ` ; dernière : ${new Date(R0.depuis).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}. Un inventaire remet le stock réel.` : 'Activez pour retirer automatiquement du stock les ingrédients de chaque plat vendu, à partir d’aujourd’hui : l’historique n’est pas déduit.'}</p>
          ${mv.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Quand</th><th>Ventes</th><th>Portions déduites</th><th>Ingrédients retirés</th></tr></thead><tbody>${mv.slice(0, 6).map(x => `<tr><td>${new Date(x.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${x.ventes}</td><td>${Object.entries(x.portions || {}).map(([k, n]) => `${esc(nomR(k))} × ${nb(n, 0)}`).join(', ') || '–'}</td><td>${Object.entries(x.ingredients || {}).slice(0, 6).map(([k, q]) => `${esc(nomI(k))} ${qte(q, ing(k)?.unite || 'g')}`).join(', ')}${Object.keys(x.ingredients || {}).length > 6 ? '…' : ''}${(x.manque || []).length ? `<small class="down">Stock épuisé : ${x.manque.map(k => esc(nomI(k))).join(', ')}, faites un inventaire</small>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
          ${inc.length ? `<p class="aide"><b>Vendus mais non reconnus</b> (dernière mise à jour) : ${inc.slice(0, 12).map(([p, n]) => `${esc(p)} (${nb(n, 0)})`).join(', ')}. Ajoutez un mot-clé dans la recette correspondante, ou ignorez les boissons et produits sans recette.</p>` : ''}</section>`; })()}
      <details class="carte" id="g-prod"${Object.values(G.prod).some(Boolean) ? ' open' : ''}><summary>Calculer une liste d’achats sans toucher au stock</summary><p class="aide">Indiquez le nombre de portions : la liste d’achats se calcule avec la marge de sécurité et les lots du fournisseur.</p>
        <div class="g-prod-in">${G.d.recettes.map(r => `<label>${esc(r.nom)}<input type="number" min="0" max="100000" step="1" data-prod="${r.id}" value="${G.prod[r.id] || ''}"></label>`).join('')}<button type="button" class="g-btn" id="g-semaine">Remplir avec la semaine prévue</button><button type="button" class="lien" id="g-zero">Remettre à zéro</button></div>
        <div id="g-prod-res">${prodRes()}</div></details>
      <section class="carte" id="g-peux"><h2>Ce que je peux produire maintenant</h2><p class="aide">Avec le stock actuel, en gardant ${nb(marge() * 100, 0)} % de réserve. Le coût matière tient compte des préparations et des pertes (rendement).</p>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Plat</th><th>Portions possibles</th><th>Ingrédient limitant</th><th>Coût matière</th><th>Prix TTC</th><th>Food cost</th><th>Marge brute / portion</th></tr></thead><tbody>${G.d.recettes.map(r => { const p = possible(r), c = cout1(r), ht = (r.prix || 0) / 1.1, fc = ht ? c / ht : NaN;
          return `<tr><td>${esc(r.nom)}</td><td><b>${nb(p.max, 0)}</b></td><td>${p.lim ? esc(ing(p.lim).nom) : '–'}</td><td>${eur(c)}</td><td>${eur(r.prix)}</td><td class="${fc > 0.33 ? 'down' : 'up'}">${pc(fc)}</td><td>${eur(ht - c)}</td></tr>`; }).join('')}</tbody></table></div></section>
      <section class="carte" id="g-quand"><h2>Quand acheter quoi</h2><p class="aide">Consommation par jour calculée sur les 28 derniers jours de ventes (onglet Ventes) quand le plat est reconnu par ses mots-clés, sinon sur votre estimation par jour. Commandez au plus tard à la date indiquée pour être livré à temps.</p>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Stock</th><th>Conso / jour</th><th>Jours de stock</th><th>Livraison</th><th>Commander avant le</th><th>État</th></tr></thead><tbody>${Q.map(x => `<tr><td>${esc(x.i.nom)}${x.dlcProche ? ` <small class="down">DLC ${fr(x.i.dlc)}</small>` : ''}</td><td>${qte(st(x.i), x.i.unite)}</td><td>${x.u ? qte(x.u, x.i.unite) : '–'}</td><td>${Number.isFinite(x.cover) ? nb(x.cover, 1) : '∞'}</td><td>${x.i.delai || 0} j</td><td>${x.cmd ? fr(x.cmd) : '–'}</td><td>${pastille(x.statut)}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="carte"><h2>Plan de la semaine</h2><p class="aide">Du ${fr(P.jours[0])} au ${fr(P.jours[6])}. Portions prévues par plat et par jour (${Object.values(R).some(x => x.source === 'ventes') ? 'd’après vos ventes' : 'd’après vos estimations'}), découpées en fournées de la taille indiquée dans la recette.</p>
        <div class="v-defile"><table class="v-tab g-plan"><thead><tr><th>Plat</th>${P.jours.map(j => `<th>${frc(j)}</th>`).join('')}<th>Total</th></tr></thead><tbody>${G.d.recettes.map(r => `<tr><td>${esc(r.nom)}<small>${R[r.id].source === 'ventes' ? 'ventes' : 'estimation'} · fournée ${r.lot || '–'}</small></td>${P.jours.map(j => { const x = P.lots.find(l => l.j === j && l.r === r); return `<td>${x ? `<b>${x.n}</b><small>${x.lots} fournée${x.lots > 1 ? 's' : ''}</small>` : '–'}</td>`; }).join('')}<td><b>${P.tot[r.id] || 0}</b></td></tr>`).join('')}</tbody></table></div>
        <h3>Bons de commande</h3>${P.cmds.length ? P.cmds.map((c, k) => `<details class="g-cmd"><summary><b>${esc(c.f)}</b><span>${eur(c.total)} HT · commander avant le ${fr(c.avant)}</span></summary><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Besoin semaine</th><th>À commander</th><th>Coût HT</th></tr></thead><tbody>${c.lignes.map(l => `<tr><td>${esc(l.i.nom)}</td><td>${qte(l.besoin, l.i.unite)}</td><td><b>${qte(l.a, l.i.unite)}</b></td><td>${eur(l.cout)}</td></tr>`).join('')}</tbody></table>
          <div class="rang"><button type="button" data-bc-csv="${k}">Exporter (CSV)</button><button type="button" data-bc-print="${k}">Imprimer</button><button type="button" class="btn" data-bc-recu="${k}">Commande reçue : ajouter au stock de ${G.shop === 'deux' ? 'Sophia' : SHOPS[G.shop]}</button></div></details>`).join('') : '<p>Le stock couvre la semaine prévue : rien à commander.</p>'}</section>
      <section class="carte" id="g-transfert"><h2>Transfert entre boutiques</h2><p class="aide">La cuisine de Sophia prépare les bases pour Antibes : enregistrez ici ce qui part d’une boutique vers l’autre.</p>
        <form class="g-form" id="g-tr-f"><label class="g-large">Ingrédient<select name="ing">${G.d.ingredients.map(i => `<option value="${i.id}">${esc(i.nom)} (Sophia ${qte(i.stocks.sophia, i.unite)} · Antibes ${qte(i.stocks.antibes, i.unite)})</option>`).join('')}</select></label><label>Sens<select name="sens"><option value="sophia">Sophia → Antibes</option><option value="antibes">Antibes → Sophia</option></select></label><label>Quantité<input name="q" type="number" min="0" step="any" required></label><p class="aide" id="g-tr-u"></p><button class="btn">Transférer</button></form></section>
      ${fournisseursCarte()}
      <section class="carte"><h2>Ingrédients</h2><p class="aide">Prix d’achat HT par kg, par litre ou par pièce. Rendement : la part utilisable après épluchage, parage ou cuisson (ex. 85 % pour les carottes). Lot : la quantité minimale vendue par le fournisseur.</p>
        <div class="v-defile"><table class="v-tab g-edit" id="g-ing"><thead><tr><th>Nom</th><th>Unité</th><th>Stock Sophia</th><th>Stock Antibes</th><th>Prix HT</th><th>Fournisseur</th><th>Délai (j)</th><th>Lot</th><th>Rendement %</th><th>DLC</th><th></th></tr></thead><tbody>${G.d.ingredients.map(i => `<tr data-id="${i.id}"><td><input name="nom" value="${esc(i.nom)}" maxlength="80" aria-label="Nom"></td><td><select name="unite">${Object.entries(UN).map(([k, v]) => `<option value="${k}"${i.unite === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td><input name="stockS" type="number" min="0" step="any" value="${i.stocks.sophia}" aria-label="Stock Sophia"></td><td><input name="stockA" type="number" min="0" step="any" value="${i.stocks.antibes}" aria-label="Stock Antibes"></td><td><input name="prix" type="number" min="0" step="any" value="${i.prix}" aria-label="Prix"><small>${UNP[i.unite]}</small></td><td><input name="fournisseur" value="${esc(i.fournisseur)}" maxlength="80" aria-label="Fournisseur"></td><td><input name="delai" type="number" min="0" max="60" value="${i.delai}" aria-label="Délai"></td><td><input name="lot" type="number" min="0" step="any" value="${i.lot}" aria-label="Lot"></td><td><input name="rendement" type="number" min="1" max="100" value="${i.rendement || 100}" aria-label="Rendement"></td><td><input name="dlc" type="date" value="${i.dlc || ''}" aria-label="Date limite"></td><td><button type="button" class="lien" data-suppr-ing="${i.id}" aria-label="Supprimer ${esc(i.nom)}">×</button></td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" id="g-ing-plus">Ajouter un ingrédient</button><button type="button" class="btn" id="g-ing-ok">Enregistrer les ingrédients</button><button type="button" id="g-inventaire">Mode inventaire (téléphone)</button></div></section>
      <section class="carte"><h2>Préparations et recettes</h2><p class="aide">Une préparation (farce, sauce, marinade) se fait en une fois et sert à plusieurs plats : ses ingrédients sont comptés une seule fois. Une recette indique les quantités pour <b>une portion</b>. Mots-clés : les mots qui reconnaissent le plat dans vos ventes (ex. « nem »).</p>
        ${[...G.d.preparations.map(p => ['prep', p]), ...G.d.recettes.map(r => ['rec', r])].map(([t, x]) => `<details class="g-rec" data-t="${t}" data-id="${x.id}"><summary>${t === 'prep' ? 'Préparation' : 'Recette'} · <b>${esc(x.nom)}</b> <small>${t === 'rec' ? `coût ${eur(cout1(x))} · prix ${eur(x.prix)}` : `pour ${qte(x.qte, x.unite)}`}</small></summary>
          <div class="g-rec-tete"><label>Nom<input name="nom" value="${esc(x.nom)}" maxlength="80"></label>${t === 'prep' ? `<label>Quantité obtenue<input name="qte" type="number" min="0.001" step="any" value="${x.qte}"></label><label>Unité<select name="unite">${Object.entries(UN).map(([k, v]) => `<option value="${k}"${x.unite === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`
            : `<label>Prix TTC (€)<input name="prix" type="number" min="0" step="0.01" value="${x.prix}"></label><label>Fournée (portions)<input name="lot" type="number" min="0" step="1" value="${x.lot}"></label><label>Estimation / jour<input name="parJour" type="number" min="0" step="1" value="${x.parJour}"></label><label class="g-large">Mots-clés dans les ventes<input name="mots" value="${esc(x.mots)}" maxlength="120"></label>`}</div>
          <table class="v-tab g-lignes"><tbody>${(x.lignes || []).map(([ref, q]) => `<tr><td><select name="ref">${refOpts(ref, t === 'rec')}</select></td><td><input name="q" type="number" min="0" step="any" value="${q}"> <small>${uniteRef(ref)}</small></td><td><button type="button" class="lien" data-moins aria-label="Retirer">×</button></td></tr>`).join('')}</tbody></table>
          <div class="rang"><button type="button" data-ligne-plus>Ajouter un ingrédient</button><button type="button" class="btn" data-rec-ok>Enregistrer</button><button type="button" class="lien" data-rec-suppr>Supprimer</button></div></details>`).join('')}
        <div class="rang"><button type="button" id="g-prep-plus">Nouvelle préparation</button><button type="button" id="g-rec-plus">Nouvelle recette</button></div></section>`;
    return [h, P, prodRes]; };

  const brancherFourn = () => { const f = $('#g-fourn-f'); if (!f) return;
    f.onsubmit = A().action(async e => { e.preventDefault(); const v = (tr, n) => tr.querySelector(`[name=${n}]`).value.trim();
      G.d.fournisseurs = $$('#g-fourn-f tbody tr[data-nom]').map(tr => { const nom = tr.dataset.nom, old = G.d.fournisseurs.find(x => x.nom === nom), delai = Math.min(60, Math.max(0, Math.round(+v(tr, 'delai')) || 0));
        G.d.ingredients.filter(i => i.fournisseur === nom).forEach(i => { i.delai = delai; });
        return { id: (old && old.id) || uid('f'), nom, tel: v(tr, 'tel'), email: v(tr, 'email'), delai, jours: v(tr, 'jours'), secours: v(tr, 'secours'), plan: v(tr, 'plan'), note: (old && old.note) || '', conges: (old && old.conges) || '', lienPaiement: /^https:\/\/[^\s<>"'`\\]+$/.test(v(tr, 'lien')) ? v(tr, 'lien').slice(0, 300) : '' }; });
      await sauver('fournisseurs', 'ingredients'); rendre(); A().dire(`${G.d.fournisseurs.length} fournisseur(s) enregistré(s).`); }); };
  const brancherStock = (P, prodRes) => { brancherFourn();
    window.MBStockPlats?.brancher({ api: A().api, dire: A().dire, esc, qte, shop: G.shop, recharger: async () => { await charger(); rendre(); } });
    $$('[data-shop]').forEach(b => { b.onclick = () => { G.shop = b.dataset.shop; try { localStorage.setItem('mb-g-shop', G.shop); } catch { /* private mode */ } rendre(); }; });
    $('#g-part').onchange = A().action(async e => { G.d.reglages.partSophia = Math.min(100, Math.max(0, Number(e.target.value) || 0)); await sauver('reglages'); rendre(); });
    { const f = $('#g-tr-f'), unite = () => { const i = ing(f.ing.value); $('#g-tr-u').textContent = i ? `En ${UN[i.unite]}` : ''; }; f.ing.onchange = unite; unite();
      f.onsubmit = A().action(async e => { e.preventDefault(); const i = ing(f.ing.value), de = f.sens.value, vers = de === 'sophia' ? 'antibes' : 'sophia', q = Math.min(Number(f.q.value) || 0, i.stocks[de]);
        if (!(q > 0)) return A().dire(`Rien à transférer : ${SHOPS[de]} a ${qte(i.stocks[de], i.unite)} de ${i.nom}.`, false);
        i.stocks[de] = Math.round((i.stocks[de] - q) * 1000) / 1000; i.stocks[vers] = Math.round((i.stocks[vers] + q) * 1000) / 1000; somme(i); await sauver('ingredients'); rendre(); A().dire(`${qte(q, i.unite)} de ${i.nom} transférés de ${SHOPS[de]} vers ${SHOPS[vers]}.`); }); }
    $('#g-auto-on').onchange = A().action(async e => { G.d.reglages.auto = e.target.checked; await sauver('reglages'); rendre(); A().dire(e.target.checked ? 'Déduction automatique activée : les ventes à partir d’aujourd’hui retireront leurs ingrédients du stock.' : 'Déduction automatique désactivée.'); });
    $('#g-marge').onchange = A().action(async e => { G.d.reglages.marge = Math.min(50, Math.max(0, Number(e.target.value) || 0)); await sauver('reglages'); rendre(); });
    const majProd = () => { $$('[data-prod]').forEach(i => { G.prod[i.dataset.prod] = Number(i.value) || 0; }); $('#g-prod-res').innerHTML = prodRes(); };
    $$('[data-prod]').forEach(i => { i.oninput = majProd; });
    $('#g-semaine').onclick = () => { $$('[data-prod]').forEach(i => { i.value = P.tot[i.dataset.prod] || 0; }); majProd(); };
    $('#g-zero').onclick = () => { $$('[data-prod]').forEach(i => { i.value = ''; }); majProd(); };
    /* price history (Boon OS, 3 Dec 2026): each price change is kept with its date, so price rises show up in the margins */
    const histo = (x, p) => { const h = [...(x?.historique || [])]; if (x && x.prix > 0 && p > 0 && Math.abs(p - x.prix) > 1e-9) { if (!h.length) h.push([plus(auj(), -1), x.prix]); h.push([auj(), p]); } return h.slice(-24); };
    const lireIng = () => $$('#g-ing tbody tr').map(tr => { const v = n => tr.querySelector(`[name=${n}]`).value; return { ...(ing(tr.dataset.id) || { boutique: 'sophia' }), id: tr.dataset.id, nom: v('nom').trim() || 'Sans nom', unite: v('unite'), stocks: { sophia: Math.max(0, Number(v('stockS')) || 0), antibes: Math.max(0, Number(v('stockA')) || 0) }, stock: Math.max(0, Number(v('stockS')) || 0) + Math.max(0, Number(v('stockA')) || 0), prix: Math.max(0, Number(v('prix')) || 0), fournisseur: v('fournisseur').trim(), delai: Math.min(60, Math.max(0, Number(v('delai')) || 0)), lot: Math.max(0, Number(v('lot')) || 0), rendement: Math.min(100, Math.max(1, Number(v('rendement')) || 100)), dlc: v('dlc'), historique: histo(ing(tr.dataset.id), Math.max(0, Number(v('prix')) || 0)) }; });
    $('#g-ing-ok').onclick = A().action(async () => { G.d.ingredients = lireIng(); await sauver('ingredients'); rendre(); });
    $('#g-ing-plus').onclick = A().action(async () => { G.d.ingredients = lireIng(); G.d.ingredients.push({ id: uid('ing'), nom: 'Nouvel ingrédient', unite: 'g', stock: 0, stocks: { sophia: 0, antibes: 0 }, prix: 0, fournisseur: '', delai: 2, lot: 0, rendement: 100, dlc: '', boutique: 'sophia' }); rendre(); const l = $$('#g-ing tbody tr'); l[l.length - 1].querySelector('input').select(); });
    $$('[data-suppr-ing]').forEach(b => { b.onclick = A().action(async () => { const id = b.dataset.supprIng, u = [...G.d.recettes, ...G.d.preparations].filter(x => (x.lignes || []).some(l => l[0] === id)); if (u.length) return A().dire(`Utilisé dans : ${u.map(x => x.nom).join(', ')}. Retirez-le d’abord de ces recettes.`, false); if (!confirm('Supprimer cet ingrédient ?')) return; G.d.ingredients = lireIng().filter(i => i.id !== id); await sauver('ingredients'); rendre(); }); });
    $('#g-inventaire').onclick = inventaire;
    $$('.g-rec').forEach(d => {
      const t = d.dataset.t, liste = t === 'prep' ? 'preparations' : 'recettes';
      d.querySelector('[data-ligne-plus]').onclick = () => { const tr = document.createElement('tr'), first = G.d.ingredients[0]?.id; tr.innerHTML = `<td><select name="ref">${refOpts(first, t === 'rec')}</select></td><td><input name="q" type="number" min="0" step="any" value="1"> <small>${uniteRef(first)}</small></td><td><button type="button" class="lien" data-moins aria-label="Retirer">×</button></td>`; d.querySelector('.g-lignes tbody').append(tr); brancherLignes(d); };
      d.querySelector('[data-rec-ok]').onclick = A().action(async () => { const v = n => d.querySelector(`.g-rec-tete [name=${n}]`)?.value, lignes = [...d.querySelectorAll('.g-lignes tr')].map(tr => [tr.querySelector('[name=ref]').value, Number(tr.querySelector('[name=q]').value)]).filter(l => l[0] && l[1] > 0 && l[0] !== d.dataset.id);
        const x = G.d[liste].find(y => y.id === d.dataset.id); Object.assign(x, t === 'prep' ? { nom: v('nom').trim() || x.nom, qte: Math.max(0.001, Number(v('qte')) || 1), unite: v('unite'), lignes } : { nom: v('nom').trim() || x.nom, prix: Math.max(0, Number(v('prix')) || 0), lot: Math.max(0, Number(v('lot')) || 0), parJour: Math.max(0, Number(v('parJour')) || 0), mots: v('mots').trim(), lignes });
        await sauver(liste); rendre(); });
      d.querySelector('[data-rec-suppr]').onclick = A().action(async () => { if (t === 'prep' && G.d.recettes.some(r => r.lignes.some(l => l[0] === d.dataset.id))) return A().dire('Cette préparation est utilisée dans une recette : retirez-la d’abord.', false); if (!confirm('Supprimer ?')) return; G.d[liste] = G.d[liste].filter(y => y.id !== d.dataset.id); await sauver(liste); rendre(); });
      brancherLignes(d); });
    $('#g-prep-plus').onclick = A().action(async () => { const id = uid('prep'); G.d.preparations.push({ id, nom: 'Nouvelle préparation', unite: 'g', qte: 1000, lignes: [] }); await sauver('preparations'); rendre(); const d = $(`.g-rec[data-id="${id}"]`); d.open = true; d.scrollIntoView({ block: 'center' }); });
    $('#g-rec-plus').onclick = A().action(async () => { const id = uid('rec'); G.d.recettes.push({ id, nom: 'Nouvelle recette', prix: 0, lot: 20, parJour: 0, mots: '', lignes: [] }); await sauver('recettes'); rendre(); const d = $(`.g-rec[data-id="${id}"]`); d.open = true; d.scrollIntoView({ block: 'center' }); });
    const bc = k => P.cmds[+k];
    $$('[data-bc-csv]').forEach(b => { b.onclick = () => { const c = bc(b.dataset.bcCsv); csv(`commande-${norm(c.f).replace(/[^a-z0-9]+/g, '-')}-${auj()}.csv`, [['Fournisseur', 'Ingrédient', 'Quantité', 'Unité', 'Coût HT estimé'], ...c.lignes.map(l => [c.f, l.i.nom, l.i.unite === 'piece' ? l.a : l.a / 1000, l.i.unite === 'piece' ? 'pièce' : l.i.unite === 'g' ? 'kg' : 'L', l.cout.toFixed(2).replace('.', ',')])]); }; });
    $$('[data-bc-print]').forEach(b => { b.onclick = () => { const c = bc(b.dataset.bcPrint), w = open('', '_blank'); if (!w) return A().dire('Autorisez les fenêtres pour imprimer.', false); w.document.write(`<meta charset="utf-8"><title>Bon de commande ${esc(c.f)}</title><style>body{font:15px sans-serif;margin:30px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:6px;text-align:left}</style><h1>Bon de commande</h1><p><b>MamaBoon</b> → ${esc(c.f)}<br>Date : ${fr(auj())} · livraison souhaitée avant le ${fr(plus(auj(), Math.max(1, c.delai)))}</p><table><tr><th>Article</th><th>Quantité</th></tr>${c.lignes.map(l => `<tr><td>${esc(l.i.nom)}</td><td>${qte(l.a, l.i.unite)}</td></tr>`).join('')}</table><p>Total estimé : ${eur(c.total)} HT</p>`); MBLangue.page(w); w.document.close(); w.print(); }; });
    $$('[data-bc-recu]').forEach(b => { b.onclick = A().action(async () => { const c = bc(b.dataset.bcRecu); if (!confirm(`Ajouter cette commande au stock de ${G.shop === 'deux' ? 'Sophia Antipolis' : SHOPS[G.shop]} et enregistrer la dépense de ${eur(c.total)} HT ?`)) return;
      const dest = G.shop === 'deux' ? 'sophia' : G.shop; for (const l of c.lignes) { l.i.stocks[dest] = Math.round((l.i.stocks[dest] + l.a) * 1000) / 1000; somme(l.i); }
      G.d.depenses.push({ id: uid('dep'), date: auj(), cat: 'achats', libelle: 'Commande ' + c.f, fournisseur: c.f, ht: Math.round(c.total * 100) / 100, tva: 5.5, paye: false, echeance: plus(auj(), 30), boutique: dest });
      await sauver('ingredients', 'depenses'); rendre(); A().dire('Stock mis à jour. La facture est ajoutée à la comptabilité, à payer sous 30 jours (modifiable).'); }); });
  };
  const brancherLignes = d => { d.querySelectorAll('[data-moins]').forEach(b => { b.onclick = () => b.closest('tr').remove(); }); d.querySelectorAll('[name=ref]').forEach(s => { s.onchange = () => { s.closest('tr').querySelector('small').textContent = uniteRef(s.value); }; }); };
  /* stock count on a phone: one big field per ingredient */
  const inventaire = () => {
    const b = G.invShop = G.invShop || (G.shop === 'deux' ? 'sophia' : G.shop);
    A().cadre(`<button class="lien" id="g-retour">Retour au stock</button><h1>Inventaire · ${SHOPS[b]}</h1><div class="g-shops">${['sophia', 'antibes'].map(k => `<button type="button" data-inv-shop="${k}" aria-pressed="${b === k}">${SHOPS[k]}</button>`).join('')}</div><p class="aide">Comptez et saisissez la quantité réelle dans cette boutique. Les champs modifiés sont surlignés.</p><input type="search" id="g-inv-q" class="g-inv-q" placeholder="Chercher un ingrédient" aria-label="Chercher un ingrédient">
      <div class="g-inv">${G.d.ingredients.map(i => `<label data-n="${esc(norm(i.nom))}"><span>${esc(i.nom)}<small>${esc(i.fournisseur)}</small></span><input type="number" inputmode="decimal" min="0" step="any" data-inv="${i.id}" value="${i.stocks[b]}"><em>${UN[i.unite]}</em></label>`).join('')}</div><div class="rang g-inv-ok"><button type="button" class="btn" id="g-inv-ok">Enregistrer l’inventaire</button></div>`);
    $('#g-retour').onclick = () => window.mbGestion('stock');
    $$('[data-inv-shop]').forEach(x => { x.onclick = () => { G.invShop = x.dataset.invShop; inventaire(); }; });
    $('#g-inv-q').oninput = e => { const q = norm(e.target.value); $$('.g-inv label').forEach(l => { l.hidden = q && !l.dataset.n.includes(q); }); };
    $$('[data-inv]').forEach(i => { i.oninput = () => i.closest('label').classList.toggle('g-modif', Number(i.value) !== ing(i.dataset.inv).stocks[b]); });
    /* the gap between theoretical and counted stock is kept in euros, not silently overwritten (owner's Boon OS document, 3 Dec 2026) */
    $('#g-inv-ok').onclick = A().action(async () => { let total = 0, n = 0; $$('[data-inv]').forEach(i => { const x = ing(i.dataset.inv), reel = Math.max(0, Number(i.value) || 0), theo = x.stocks[b] || 0, d = Math.round((theo - reel) * 1000) / 1000;
        if (Math.abs(d) > 0.0005) { const v = Math.round(d * prixU(x) * 100) / 100; total += v; n++; G.d.ecarts.push({ id: uid('e'), jour: auj(), type: 'inventaire', boutique: b, ref: x.id, qte: d, valeur: v, motif: 'Inventaire' }); }
        x.stocks[b] = reel; somme(x); });
      await sauver('ingredients', 'ecarts'); await window.mbGestion('stock'); A().dire(`Inventaire de ${SHOPS[b]} enregistré.${n ? ` Écart : ${n} ingrédient(s), ${eur(total)} ${total > 0 ? 'manquant(s)' : 'en plus'} (voir Atelier · Pertes).` : ' Aucun écart.'}`); });
  };

  /* ═════════ ÉQUIPE ═════════ */
  /* the Équipe tab shows the figure the Comptabilité tab uses, refreshed after every automatic save (owner, 3 Dec 2026) */
  const lienCompta = () => { const b = bilanMois(mois(auj())); return `Comptabilité de ${nomMois(mois(auj()))}, mise à jour automatiquement : salaires et charges <b>${eur(b.salaires)}</b> ${b.salEstime ? '(estimés depuis ce planning)' : '(montants réels saisis en dépenses)'} · résultat estimé <b class="${b.resultat < 0 ? 'down' : 'up'}">${eur(b.resultat)}</b> <button type="button" class="lien" data-vers-compta>Voir la comptabilité</button>`; };
  /* sales per hour worked, per shop and weekday, last 4 full weeks: imported sales / planning hours (owner's Boon OS document, 3 Dec 2026) */
  const prodData = () => {
    const de = plus(lundi(auj()), -28), a = plus(lundi(auj()), -1), Lv = (G.ventes || []).filter(l => l.j >= de && l.j <= a); if (!Lv.length) return null;
    return ['sophia', 'antibes'].map(b => { const ca = [0, 0, 0, 0, 0, 0, 0], h = [0, 0, 0, 0, 0, 0, 0];
      for (const l of Lv) if ((l.b || 'sophia') === b) ca[jw(l.j)] += l.m / 100;
      for (const x of G.d.heures) { if (x.jour < de || x.jour > a) continue; const e = G.d.employes.find(y => y.id === x.emp); if (!e) continue; const k = e.boutique === b ? 1 : e.boutique === 'deux' ? 0.5 : 0; if (k) h[jw(x.jour)] += heuresSeg(x) * k; }
      return { b, ca: ca.map(v => v / 4), h: h.map(v => v / 4) }; }); };
  const productivite = () => {
    const lignes = prodData();
    if (!lignes) return `<section class="carte"><h2>CA par heure travaillée</h2><p class="aide">Importez vos ventes (onglet Ventes) : le CA de chaque jour sera divisé par les heures du planning de la boutique, pour comparer jours et boutiques.</p></section>`;
    const cell = (c, hh) => hh > 0 ? `<b>${eur(c / hh)}</b><small>${eur(c)} · ${nb(hh, 1)} h</small>` : c > 0 ? `<small>${eur(c)} · pas d’heures</small>` : '–';
    return `<section class="carte"><h2>CA par heure travaillée</h2><p class="aide">Moyenne des 4 dernières semaines complètes : CA TTC du jour ÷ heures du planning de la boutique (les salariés « les deux » comptent pour moitié). Un chiffre bas = trop d’heures pour l’activité, à revoir dans le planning.</p>
      <div class="v-defile"><table class="v-tab a-prod"><thead><tr><th>Boutique</th>${JOURS.map(x => `<th>${x}</th>`).join('')}<th>Semaine</th></tr></thead><tbody>${lignes.map(x => { const c = x.ca.reduce((s, v) => s + v, 0), hh = x.h.reduce((s, v) => s + v, 0); return `<tr><td><b>${SHOPS[x.b]}</b></td>${x.ca.map((v, i) => `<td>${cell(v, x.h[i])}</td>`).join('')}<td>${cell(c, hh)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  };
  const equipe = () => {
    const s0 = G.sem, jours = [...Array(7)].map((_, k) => plus(s0, k)), ch = (G.d.reglages.charges || 0) / 100, actifs = G.d.employes.filter(e => e.actif);
    /* week rows (owner, 3 Dec 2026): who has shifts this week + who was added; an empty week starts from all active staff */
    const dansSem = new Set(G.d.heures.filter(h => h.jour >= s0 && h.jour < plus(s0, 7)).map(h => h.emp)), ajout = (G.ajout[s0] || []).filter(id => !(G.retire[s0] || []).includes(id));
    const rangs = dansSem.size || ajout.length ? G.d.employes.filter(e => dansSem.has(e.id) || ajout.includes(e.id)) : actifs.filter(e => !(G.retire[s0] || []).includes(e.id)), horsSem = G.d.employes.filter(e => !rangs.includes(e));
    const cell = (e, j) => G.d.heures.filter(h => h.emp === e.id && h.jour === j).sort((a, b) => a.debut.localeCompare(b.debut)).map(h => `${h.debut}-${h.fin}`).join('\n');
    const lignes = rangs.map(e => { const hs = G.d.heures.filter(h => h.emp === e.id && h.jour >= s0 && h.jour < plus(s0, 7)), tot = hs.reduce((t, h) => t + heuresSeg(h), 0), sup = Math.max(0, tot - 35), cout = (Math.min(tot, 35) * e.taux + sup * e.taux * 1.25) * (1 + ch); return { e, tot, sup, cout }; });
    const P = paieMois(G.moisC), cand = G.d.candidatures;
    return `<h1>Équipe</h1>${bandeau()}
      ${kpi([['Salariés actifs', String(actifs.length), G.d.employes.length - actifs.length + ' inactif(s)'], ['Heures cette semaine', nb(lignes.reduce((t, x) => t + x.tot, 0), 1) + ' h', 'planning ci-dessous'], ['Coût de la semaine', eur(lignes.reduce((t, x) => t + x.cout, 0)), `brut + ${nb(ch * 100, 0)} % de charges (estimation)`], ['Candidatures à traiter', String(cand.filter(c => c.etape === 'recue').length), cand.filter(c => ['entretien', 'essai', 'offre'].includes(c.etape)).length + ' en cours']])}
      ${pointageCarte()}
      <section class="carte"><div class="g-tete"><h2>Planning et heures</h2><div class="rang"><button type="button" data-sem="-7" aria-label="Semaine précédente">‹</button><b>Semaine du ${fr(s0)}</b><button type="button" data-sem="7" aria-label="Semaine suivante">›</button><button type="button" id="g-copie">Copier la semaine précédente</button></div></div>
        <p class="aide">Écrivez les horaires de chaque jour, un service par ligne ou séparés par une virgule, par exemple <code>11:00-15:00, 17:30-21:00</code> ou <code>9h-14h30</code>. Au-delà de 35 h, les heures sont comptées majorées de 25 % (à adapter à votre convention collective).</p>
        <div class="v-defile"><table class="v-tab g-planning"><thead><tr><th>Salarié</th>${jours.map(j => `<th>${frc(j)}</th>`).join('')}<th>Total</th><th>Contrat</th><th>Coût estimé</th></tr></thead><tbody>${lignes.map(({ e, tot, sup, cout }) => `<tr data-emp="${e.id}" style="--c:${couleur(e)}"><td><b class="g-qui">${esc(e.nom)}</b><small>${esc(e.poste)} · ${BOUT[e.boutique]}</small><span class="g-pl-act"><select data-remp aria-label="Remplacer ${esc(e.nom)} cette semaine"><option value="">Remplacer par…</option>${G.d.employes.filter(x => x !== e).map(x => `<option value="${x.id}">${esc(x.nom)}</option>`).join('')}</select><button type="button" class="lien" data-retire aria-label="Retirer ${esc(e.nom)} du planning de la semaine">Retirer</button></span></td>${jours.map(j => { const c = cell(e, j); return `<td><textarea data-j="${j}" rows="2" placeholder="–"${c ? ' class="g-plein"' : ''} aria-label="${esc(e.nom)} ${frc(j)}">${c}</textarea></td>`; }).join('')}<td><b>${nb(tot, 1)} h</b>${sup ? `<small class="down">dont ${nb(sup, 1)} h sup.</small>` : ''}</td><td>${nb(e.heures, 0)} h${Math.abs(tot - e.heures) > 2 ? `<small class="${tot > e.heures ? 'down' : ''}">${tot > e.heures ? '+' : ''}${nb(tot - e.heures, 1)} h</small>` : ''}</td><td>${eur(cout)}</td></tr>`).join('')}</tbody></table></div>
        <div class="rang g-pl-plus"><select id="g-pl-ajout" aria-label="Ajouter un salarié au planning"><option value="">Ajouter au planning…</option>${horsSem.map(x => `<option value="${x.id}">${esc(x.nom)}${x.actif ? '' : ' (inactif)'}</option>`).join('')}<option value="+">+ Nouveau salarié</option></select></div>
        <p class="erreur" id="g-pl-err" role="alert"></p><div class="rang"><button type="button" class="btn" id="g-pl-ok">Enregistrer le planning</button><span class="g-auto" id="g-pl-etat">Enregistrement automatique à chaque modification</span></div>
        <p class="g-lien-compta">${lienCompta()}</p></section>
      ${productivite()}
      <section class="carte"><div class="g-tete"><h2>Masse salariale</h2><label>Mois <select id="g-mois">${[...Array(12)].map((_, k) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - k); const m = d.toISOString().slice(0, 7); return `<option value="${m}"${m === G.moisC ? ' selected' : ''}>${nomMois(m)}</option>`; }).join('')}</select></label></div>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Salarié</th><th>Heures</th><th>Taux brut</th><th>Brut</th><th>Charges patronales</th><th>Coût total</th></tr></thead><tbody>${P.l.map(x => `<tr><td>${esc(x.e.nom)}</td><td>${nb(x.h, 1)} h</td><td>${eur(x.e.taux)}/h</td><td>${eur(x.brut)}</td><td>${eur(x.charges)}</td><td><b>${eur(x.brut + x.charges)}</b></td></tr>`).join('') || '<tr><td colspan="6">Aucune heure ce mois-ci.</td></tr>'}</tbody><tfoot><tr><th>Total</th><th>${nb(P.l.reduce((t, x) => t + x.h, 0), 1)} h</th><th></th><th>${eur(P.brut)}</th><th>${eur(P.charges)}</th><th>${eur(P.brut + P.charges)}</th></tr></tfoot></table></div>
        <div class="rang"><label>Taux de charges patronales <input type="number" id="g-charges" min="0" max="100" step="1" value="${G.d.reglages.charges || 0}"> %</label><button type="button" id="g-paie-csv">Exporter pour le cabinet de paie (CSV)</button></div><p class="aide">Estimation à partir des heures saisies. Le bulletin de paie officiel reste fait par votre cabinet ou logiciel de paie.</p></section>
      <section class="carte"><h2>Recrutement</h2><p class="aide">Les candidatures de la page <a href="rejoindre.html" target="_blank" rel="noopener">MamaBoon recrute</a> arrivent par e-mail : ajoutez-les ici pour suivre chaque étape.</p>
        <div class="g-kanban">${ETAPES.map(([k, v]) => `<div class="g-col"><h3>${v} <small>${cand.filter(c => c.etape === k).length}</small></h3>${cand.filter(c => c.etape === k).map(c => `<article class="g-cand${k === 'recue' && c.date <= plus(auj(), -3) ? ' g-vieux' : ''}" data-cand="${c.id}"><b>${esc(c.nom)}</b><small>${esc(c.poste)}</small><small>${fr(c.date)}${c.source ? ' · ' + esc(c.source) : ''}</small>${c.email || c.tel ? `<small>${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a> ` : ''}${c.tel ? `<a href="tel:${esc(c.tel)}">${esc(c.tel)}</a>` : ''}</small>` : ''}${c.note ? `<p>${esc(c.note)}</p>` : ''}<select data-etape aria-label="Étape de ${esc(c.nom)}">${ETAPES.map(([a, b]) => `<option value="${a}"${a === c.etape ? ' selected' : ''}>${b}</option>`).join('')}</select>${k === 'embauche' && !G.d.employes.some(e => e.nom === c.nom) ? '<button type="button" data-cand-emp>Créer le salarié</button>' : ''}<button type="button" class="lien" data-cand-suppr>Retirer</button></article>`).join('')}</div>`).join('')}</div>
        <form class="g-form" id="g-cand-f"><h3>Ajouter une candidature</h3><label>Nom<input name="nom" required maxlength="80"></label><label>Poste<input name="poste" maxlength="80" list="g-postes"></label><datalist id="g-postes">${(typeof RECRUTEMENT !== 'undefined' ? RECRUTEMENT : []).map(x => `<option value="${esc(x[1])}">`).join('')}</datalist><label>E-mail<input name="email" type="email" maxlength="120"></label><label>Téléphone<input name="tel" maxlength="30"></label><label>Source<input name="source" maxlength="40" placeholder="Rejoindre MamaBoon, Indeed…"></label><label class="g-large">Note<input name="note" maxlength="600"></label><button class="btn">Ajouter</button></form></section>
      <section class="carte"><h2>Salariés</h2><div class="v-defile"><table class="v-tab g-edit" id="g-emp"><thead><tr><th>Nom</th><th>Poste</th><th>Boutique</th><th>Contrat</th><th>Taux brut €/h</th><th>Heures / semaine</th><th>Entrée</th><th>Couleur</th><th>Actif</th><th></th></tr></thead><tbody>${G.d.employes.map(e => `<tr data-id="${e.id}"><td><input name="nom" value="${esc(e.nom)}" maxlength="80" aria-label="Nom"></td><td><input name="poste" value="${esc(e.poste)}" maxlength="60" aria-label="Poste"></td><td><select name="boutique">${Object.entries(BOUT).map(([k, v]) => `<option value="${k}"${e.boutique === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td><select name="contrat">${['CDI', 'CDD', 'Extra', 'Apprenti', 'Stage'].map(c => `<option${e.contrat === c ? ' selected' : ''}>${c}</option>`).join('')}</select></td><td><input name="taux" type="number" min="0" step="0.01" value="${e.taux}" aria-label="Taux"></td><td><input name="heures" type="number" min="0" max="60" step="0.5" value="${e.heures}" aria-label="Heures"></td><td><input name="debut" type="date" value="${e.debut || ''}" aria-label="Entrée"></td><td><input name="couleur" type="color" value="${couleur(e)}" aria-label="Couleur dans le planning"></td><td><input name="actif" type="checkbox"${e.actif ? ' checked' : ''} aria-label="Actif"></td><td><button type="button" class="lien" data-suppr-emp="${e.id}" aria-label="Supprimer">×</button></td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" id="g-emp-plus">Ajouter un salarié</button><button type="button" class="btn" id="g-emp-ok">Enregistrer les salariés</button></div></section>`; };

  const brancherEquipe = () => { brancherPointage();
    $$('[data-sem]').forEach(b => { b.onclick = () => { G.sem = plus(G.sem, +b.dataset.sem); rendre(); }; });
    const lirePlanning = () => { const err = [], nouv = [];
      $$('.g-planning tbody tr').forEach(tr => tr.querySelectorAll('[data-j]').forEach(i => { const v = i.value.trim(); i.classList.remove('g-faux'); if (!v || v === '–') return;
        for (const seg of v.split(/[,;\n]/).map(s => s.trim()).filter(Boolean)) { const m = seg.replace(/\s/g, '').replace(/h(\d{2})/gi, ':$1').replace(/h/gi, '').match(/^(\d{1,2})(?::(\d{2}))?-(\d{1,2})(?::(\d{2}))?$/), f = (h, mn) => String(h).padStart(2, '0') + ':' + (mn || '00');
          if (!m || +m[1] > 23 || +m[3] > 23) { err.push(`${frc(i.dataset.j)} : « ${seg} »`); i.classList.add('g-faux'); continue; } nouv.push({ id: uid('h'), emp: tr.dataset.emp, jour: i.dataset.j, debut: f(m[1], m[2]), fin: f(m[3], m[4]) }); } }));
      return { err, nouv }; };
    const enrPlanning = async () => { const { err, nouv } = lirePlanning(); if (err.length) { $('#g-pl-err').textContent = 'Horaires illisibles : ' + err.join(', ') + '. Format : 11:00-15:00'; return false; }
      $('#g-pl-err').textContent = ''; const s0 = G.sem, emps = new Set($$('.g-planning tbody tr').map(tr => tr.dataset.emp)); G.d.heures = [...G.d.heures.filter(h => !(emps.has(h.emp) && h.jour >= s0 && h.jour < plus(s0, 7))), ...nouv]; await sauver('heures'); return true; };
    $('#g-pl-ok').onclick = A().action(async () => { if (await enrPlanning()) rendre(); });
    /* automatic save (owner, 3 Dec 2026): each changed cell is saved at once and the Comptabilité figure refreshed;
       the table itself is redrawn only when the cursor leaves it, so typing in the next cell is never lost */
    const majCompta = () => { const p = $('.g-lien-compta'); if (p) p.innerHTML = lienCompta(); };
    $$('.g-planning [data-j]').forEach(i => { i.onchange = A().action(async () => { i.classList.toggle('g-plein', !!i.value.trim() && i.value.trim() !== '–'); $('#g-pl-etat').textContent = 'Enregistrement…'; if (await enrPlanning()) { $('#g-pl-etat').textContent = 'Enregistré, comptabilité à jour'; majCompta(); G.redessiner = true; } else $('#g-pl-etat').textContent = 'Non enregistré : corrigez l’horaire en rouge'; }); });
    $('.g-planning').addEventListener('focusout', e => { if (G.redessiner && !e.currentTarget.contains(e.relatedTarget)) setTimeout(() => { if (G.redessiner && !$('.g-planning')?.contains(document.activeElement)) { G.redessiner = false; rendre(); } }, 600); });
    $('.g-lien-compta').onclick = e => { if (e.target.closest('[data-vers-compta]')) document.querySelector('[data-o="compta"]')?.click(); };
    /* add, remove or replace someone in this week's planning (owner, 3 Dec 2026) */
    const rangIds = () => $$('.g-planning tbody tr').map(tr => tr.dataset.emp);
    $('#g-pl-ajout').onchange = A().action(async e => { let id = e.target.value; if (!id || !(await enrPlanning())) { e.target.value = ''; return; } const s0 = G.sem;
      if (id === '+') { G.d.employes = lireEmp(); id = uid('emp'); G.d.employes.push({ id, nom: 'Nouveau salarié', poste: '', boutique: 'sophia', contrat: 'CDI', taux: 12.1, heures: 35, debut: auj(), fin: '', tel: '', email: '', actif: true }); await sauver('employes'); A().dire('Salarié ajouté : complétez son nom, son contrat et son taux dans « Salariés ».'); }
      G.ajout[s0] = [...new Set([...rangIds(), id])]; G.retire[s0] = (G.retire[s0] || []).filter(x => x !== id); rendre(); $(`.g-planning tr[data-emp="${id}"] [data-j]`)?.focus(); });
    $$('.g-planning [data-retire]').forEach(b => { b.onclick = A().action(async () => { const tr = b.closest('tr'), id = tr.dataset.emp, s0 = G.sem, e = G.d.employes.find(x => x.id === id), n = G.d.heures.filter(h => h.emp === id && h.jour >= s0 && h.jour < plus(s0, 7)).length;
      if (n && !confirm(`Retirer ${e.nom} du planning de la semaine ? Ses ${n} service(s) de la semaine seront effacés.`)) return; if (!(await enrPlanning())) return;
      G.ajout[s0] = rangIds().filter(x => x !== id); G.retire[s0] = [...(G.retire[s0] || []), id]; G.d.heures = G.d.heures.filter(h => !(h.emp === id && h.jour >= s0 && h.jour < plus(s0, 7))); await sauver('heures'); rendre(); }); });
    $$('.g-planning [data-remp]').forEach(sel => { sel.onchange = A().action(async () => { const de = sel.closest('tr').dataset.emp, vers = sel.value, s0 = G.sem; if (!vers) return; if (!(await enrPlanning())) { sel.value = ''; return; }
      const a = G.d.employes.find(x => x.id === de), b = G.d.employes.find(x => x.id === vers); if (!confirm(`Remplacer ${a.nom} par ${b.nom} cette semaine ? Ses services passent à ${b.nom}.`)) { sel.value = ''; return; }
      G.d.heures = G.d.heures.map(h => h.emp === de && h.jour >= s0 && h.jour < plus(s0, 7) ? { ...h, emp: vers } : h); G.ajout[s0] = [...new Set(rangIds().map(x => x === de ? vers : x))]; G.retire[s0] = [...(G.retire[s0] || []).filter(x => x !== vers), de];
      if (!b.actif) { b.actif = true; await sauver('employes', 'heures'); } else await sauver('heures'); rendre(); A().dire(`${b.nom} remplace ${a.nom} cette semaine. La comptabilité est à jour.`); }); });
    $('#g-copie').onclick = A().action(async () => { const s0 = G.sem, p0 = plus(s0, -7), prev = G.d.heures.filter(h => h.jour >= p0 && h.jour < s0); if (!prev.length) return A().dire('La semaine précédente est vide.', false); if (G.d.heures.some(h => h.jour >= s0 && h.jour < plus(s0, 7)) && !confirm('Remplacer le planning de cette semaine par celui de la semaine précédente ?')) return;
      G.d.heures = [...G.d.heures.filter(h => !(h.jour >= s0 && h.jour < plus(s0, 7))), ...prev.map(h => ({ ...h, id: uid('h'), jour: plus(h.jour, 7) }))]; await sauver('heures'); rendre(); });
    $('#g-mois').onchange = e => { G.moisC = e.target.value; rendre(); };
    $('#g-charges').onchange = A().action(async e => { G.d.reglages.charges = Math.min(100, Math.max(0, Number(e.target.value) || 0)); await sauver('reglages'); rendre(); });
    $('#g-paie-csv').onclick = () => { const P = paieMois(G.moisC); csv(`heures-${G.moisC}.csv`, [['Mois', 'Salarié', 'Poste', 'Contrat', 'Heures', 'Taux brut', 'Brut estimé'], ...P.l.map(x => [G.moisC, x.e.nom, x.e.poste, x.e.contrat, x.h.toFixed(2).replace('.', ','), String(x.e.taux).replace('.', ','), x.brut.toFixed(2).replace('.', ',')])]); };
    const cand = id => G.d.candidatures.find(c => c.id === id);
    $$('[data-cand]').forEach(a => { const c = cand(a.dataset.cand);
      a.querySelector('[data-etape]').onchange = A().action(async e => { c.etape = e.target.value; await sauver('candidatures'); rendre(); });
      a.querySelector('[data-cand-suppr]').onclick = A().action(async () => { if (!confirm('Retirer cette candidature ?')) return; G.d.candidatures = G.d.candidatures.filter(x => x !== c); await sauver('candidatures'); rendre(); });
      const ce = a.querySelector('[data-cand-emp]'); if (ce) ce.onclick = A().action(async () => { G.d.employes.push({ id: uid('emp'), nom: c.nom, poste: c.poste, boutique: 'sophia', contrat: 'CDI', taux: 12.1, heures: 35, debut: auj(), fin: '', tel: c.tel, email: c.email, actif: true }); await sauver('employes'); rendre(); A().dire('Salarié créé : complétez son contrat et son taux horaire ci-dessous.'); }); });
    $('#g-cand-f').onsubmit = A().action(async e => { e.preventDefault(); const f = e.target, v = n => f[n].value.trim(); if (!v('nom')) return; G.d.candidatures.push({ id: uid('cand'), nom: v('nom'), poste: v('poste'), email: v('email'), tel: v('tel'), source: v('source'), etape: 'recue', date: auj(), note: v('note') }); await sauver('candidatures'); rendre(); });
    const lireEmp = () => $$('#g-emp tbody tr').map(tr => { const v = n => tr.querySelector(`[name=${n}]`); const x = G.d.employes.find(e => e.id === tr.dataset.id) || {}; return { ...x, id: tr.dataset.id, nom: v('nom').value.trim() || 'Sans nom', poste: v('poste').value.trim(), boutique: v('boutique').value, contrat: v('contrat').value, taux: Math.max(0, Number(v('taux').value) || 0), heures: Math.min(60, Math.max(0, Number(v('heures').value) || 0)), debut: v('debut').value, couleur: v('couleur').value, fin: x.fin || '', tel: x.tel || '', email: x.email || '', actif: v('actif').checked }; });
    $('#g-emp-ok').onclick = A().action(async () => { G.d.employes = lireEmp(); await sauver('employes'); rendre(); });
    /* employees save themselves too: a new rate or contract changes the payroll and the Comptabilité tab at once */
    $$('#g-emp input, #g-emp select').forEach(i => { i.onchange = A().action(async () => { G.d.employes = lireEmp(); await sauver('employes'); majCompta();
      if (i.name === 'couleur') $(`.g-planning tr[data-emp="${i.closest('tr').dataset.id}"]`)?.style.setProperty('--c', i.value); }); });
    $('#g-emp-plus').onclick = () => { G.d.employes = lireEmp(); G.d.employes.push({ id: uid('emp'), nom: 'Nouveau salarié', poste: '', boutique: 'sophia', contrat: 'CDI', taux: 12.1, heures: 35, debut: auj(), fin: '', tel: '', email: '', actif: true }); rendre(); };
    $$('[data-suppr-emp]').forEach(b => { b.onclick = A().action(async () => { if (!confirm('Supprimer ce salarié et ses heures ? (Pour garder l’historique, décochez plutôt « Actif ».)')) return; const id = b.dataset.supprEmp; G.d.employes = lireEmp().filter(e => e.id !== id); G.d.heures = G.d.heures.filter(h => h.emp !== id); await sauver('employes', 'heures'); rendre(); }); });
  };

  /* ═════════ COMPTABILITÉ ═════════ */
  const compta = () => {
    const m = G.moisC, B = bilanMois(m), CA = caMois(), douze = [...Array(12)].map((_, k) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 11 + k); return bilanMois(d.toISOString().slice(0, 7)); });
    const max = Math.max(1, ...douze.map(b => Math.max(b.v.ht, b.achats + b.salaires + b.autres)));
    const aPayer = G.d.depenses.filter(d => !d.paye).sort((a, b) => (a.echeance || a.date).localeCompare(b.echeance || b.date)), ttc = d => d.ht * (1 + (d.tva || 0) / 100);
    const r = x => B.v.ht ? x / B.v.ht : NaN, fc = r(B.achats), ms = r(B.salaires), loy = r(B.dep.filter(d => d.cat === 'loyer').reduce((t, d) => t + d.ht, 0));
    const conseils = [], enCours = m === mois(auj()), partiel = enCours && +auj().slice(8) < 25;
    if (B.v.demo) conseils.push(['jaune', 'Chiffre d’affaires de démonstration : importez les ventes de votre caisse et des plateformes dans l’onglet Ventes pour des chiffres réels.']);
    if (partiel) conseils.push(['jaune', `Mois en cours (${+auj().slice(8)} jour(s)) : le loyer et les factures du mois sont déjà comptés alors que les ventes ne le sont qu’en partie. Les ratios seront fiables en fin de mois ; choisissez le mois dernier pour une vue complète.`]);
    else if (fc > 0.33) conseils.push(['rouge', `Food cost à ${pc(fc)} (objectif 28 à 32 %) : vérifiez les plats au food cost le plus élevé dans Stock, les pertes et les prix fournisseurs.`]);
    else if (B.v.ht) conseils.push(['vert', `Food cost à ${pc(fc)} : dans la cible.`]);
    if (!partiel && ms > 0.38) conseils.push(['rouge', `Masse salariale à ${pc(ms)} du CA (objectif ≤ 35 %) : comparez le planning aux heures les plus calmes (onglet Ventes, par heure).`]);
    if (!partiel && loy > 0.1) conseils.push(['orange', `Loyers à ${pc(loy)} du CA : au-delà de 8 à 10 %, augmenter le chiffre d’affaires (traiteur, croisière, entreprises) devient prioritaire.`]);
    const retard = aPayer.filter(d => (d.echeance || d.date) < auj()), bientot = aPayer.filter(d => !retard.includes(d) && (d.echeance || d.date) <= plus(auj(), 7));
    if (retard.length) conseils.push(['rouge', `${retard.length} facture(s) en retard pour ${eur(retard.reduce((t, d) => t + ttc(d), 0))} TTC.`]);
    if (bientot.length) conseils.push(['orange', `${bientot.length} facture(s) à payer dans les 7 jours : ${eur(bientot.reduce((t, d) => t + ttc(d), 0))} TTC.`]);
    { const tv = B.tvaCol - B.tvaDed; conseils.push(['jaune', tv > 0 ? `TVA estimée du mois : ${eur(tv)}. Mettez-la de côté chaque semaine (environ ${eur(tv / 4)}) pour ne pas être surpris à l’échéance.` : `Crédit de TVA estimé de ${eur(-tv)} ce mois-ci (plus de TVA payée sur les achats que collectée) : il se déduit de la prochaine déclaration ou se rembourse, voyez-le avec votre expert-comptable.`]); }
    { const p = valeurPertesMois(m); if (p > 0) conseils.push([B.v.ht && p / B.v.ht > 0.02 ? 'orange' : 'jaune', `Pertes et écarts d’inventaire du mois : ${eur(p)}${B.v.ht ? ` (${pc(p / B.v.ht)} du CA)` : ''}, déjà payés dans les achats. Le détail par motif est dans l’onglet Atelier.`]); }
    if (B.salEstime && B.salaires) conseils.push(['jaune', 'Salaires estimés à partir des heures du planning : ajoutez les montants réels (salaires nets et charges) dans les dépenses quand vous recevez les bulletins.']);
    conseils.push(['jaune', 'Chaque début de mois, envoyez l’export comptable (bouton ci-dessous) et les factures à votre expert-comptable.']);
    return `<h1>Comptabilité</h1>${bandeau()}
      <div class="g-tete"><label>Mois <select id="g-mois">${douze.slice().reverse().map(b => `<option value="${b.m}"${b.m === m ? ' selected' : ''}>${nomMois(b.m)}</option>`).join('')}</select></label><div class="rang"><button type="button" id="g-export">Export comptable du mois (CSV)</button><button type="button" id="g-print">Imprimer le récapitulatif</button></div></div>
      ${caisseCarte()}
      <section class="carte" id="g-vj"><h2>Ventes par jour</h2><p>Chargement…</p></section>
      ${kpi([['Chiffre d’affaires HT', eur(B.v.ht), (B.v.demo ? 'démonstration · ' : CA[m] ? 'ventes importées · ' : '') + eur(B.v.ttc) + ' TTC'], ['Achats matières', eur(B.achats), 'food cost ' + pc(fc), fc > 0.33 ? 'g-neg' : ''], ['Salaires et charges', eur(B.salaires), (B.salEstime ? 'estimés (planning) · ' : 'réels · ') + pc(ms) + ' du CA', ms > 0.38 ? 'g-neg' : ''], ['Résultat estimé', eur(B.resultat), 'avant amortissements et impôts', B.resultat < 0 ? 'g-neg' : '']])}
      <section class="carte"><h2>Conseils du mois</h2><ul class="g-actions">${conseils.map(([c, t]) => `<li class="g-a-${c}"><div>${t}</div></li>`).join('')}</ul></section>
      <div class="v-grille"><section class="carte"><h2>Compte de résultat simplifié</h2><table class="v-tab"><tbody>
        <tr><td>Chiffre d’affaires HT</td><td><b>${eur(B.v.ht)}</b></td></tr><tr><td>− Achats matières</td><td>${eur(B.achats)}</td></tr><tr><td><b>= Marge brute</b></td><td><b>${eur(B.v.ht - B.achats)}</b> <small>${pc(r(B.v.ht - B.achats))}</small></td></tr>
        <tr><td>− Salaires et charges ${B.salEstime ? '<small>(estimés)</small>' : ''}</td><td>${eur(B.salaires)}</td></tr>${Object.entries(CATS).filter(([k]) => !['achats', 'salaires', 'charges'].includes(k)).map(([k, v]) => { const x = B.dep.filter(d => d.cat === k).reduce((t, d) => t + d.ht, 0); return x ? `<tr><td>− ${v}</td><td>${eur(x)}</td></tr>` : ''; }).join('')}
        <tr class="g-total"><td><b>= Résultat estimé</b></td><td class="${B.resultat < 0 ? 'down' : 'up'}"><b>${eur(B.resultat)}</b></td></tr></tbody></table></section>
      <section class="carte"><h2>TVA du mois (estimation)</h2><table class="v-tab"><tbody><tr><td>TVA collectée sur les ventes</td><td>${eur(B.tvaCol)}</td></tr><tr><td>− TVA déductible sur les dépenses</td><td>${eur(B.tvaDed)}</td></tr><tr class="g-total"><td><b>= TVA à reverser</b></td><td><b>${eur(B.tvaCol - B.tvaDed)}</b></td></tr></tbody></table><p class="aide">Taux estimés : 10 % sur les plats et boissons sans alcool, 20 % sur l’alcool. Le montant officiel est celui de votre déclaration, à valider avec votre expert-comptable.</p></section></div>
      <section class="carte"><h2>12 derniers mois</h2><div class="g-barres">${douze.map(b => `<div class="g-b"><div class="g-b-z"><i class="g-ca" style="height:${(b.v.ht / max * 100).toFixed(1)}%" title="CA HT ${eur(b.v.ht)}"></i><i class="g-ch" style="height:${((b.achats + b.salaires + b.autres) / max * 100).toFixed(1)}%" title="Charges ${eur(b.achats + b.salaires + b.autres)}"></i></div><small>${nomMois(b.m).slice(0, 4)}</small><small class="${b.resultat < 0 ? 'down' : 'up'}">${nb(b.resultat / 1000, 1)} k€</small></div>`).join('')}</div><p class="aide"><span class="g-leg g-ca"></span> CA HT <span class="g-leg g-ch"></span> charges (achats, salaires, frais). En dessous : résultat estimé.</p></section>
      <section class="carte"><h2>Factures à payer (${aPayer.length})</h2>${aPayer.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Échéance</th><th>Libellé</th><th>Fournisseur</th><th>TTC</th><th></th></tr></thead><tbody>${aPayer.map(d => `<tr class="${(d.echeance || d.date) < auj() ? 'g-manque' : ''}"><td>${fr(d.echeance || d.date)}</td><td>${esc(d.libelle)}</td><td>${esc(d.fournisseur)}</td><td>${eur(ttc(d))}</td><td><button type="button" data-payer="${d.id}">Marquer payée</button></td></tr>`).join('')}</tbody></table></div>` : '<p>Tout est payé.</p>'}</section>
      <section class="carte"><h2>Dépenses de ${nomMois(m)}</h2>
        <form class="g-form" id="g-dep-f"><label>Date<input name="date" type="date" required value="${m === mois(auj()) ? auj() : m + '-01'}"></label><label>Boutique<select name="boutique"><option value="deux">Partagée (répartie selon le CA)</option><option value="sophia">Sophia Antipolis</option><option value="antibes">Antibes</option></select></label><label>Catégorie<select name="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label class="g-large">Libellé<input name="libelle" required maxlength="120" placeholder="Facture électricité, Metro…"></label><label>Fournisseur<input name="fournisseur" maxlength="80"></label><label>Montant HT (€)<input name="ht" type="number" min="0" step="0.01" required></label><label>TVA<select name="tva">${[[20, '20 %'], [10, '10 %'], [5.5, '5,5 %'], [2.1, '2,1 %'], [0, 'Sans TVA']].map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Échéance<input name="echeance" type="date"></label><label class="bascule"><input name="paye" type="checkbox" checked> Déjà payée</label><button class="btn">Ajouter la dépense</button></form>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Date</th><th>Catégorie</th><th>Libellé</th><th>HT</th><th>TVA</th><th>TTC</th><th>Payée</th><th></th></tr></thead><tbody>${B.dep.slice().sort((a, b) => b.date.localeCompare(a.date)).map(d => `<tr><td>${fr(d.date)}</td><td>${CATS[d.cat]}</td><td>${esc(d.libelle)}<small>${esc(d.fournisseur)}</small></td><td>${eur(d.ht)}</td><td>${nb(d.tva, 1)} %</td><td>${eur(ttc(d))}</td><td><input type="checkbox" data-paye="${d.id}"${d.paye ? ' checked' : ''} aria-label="Payée"></td><td><button type="button" class="lien" data-suppr-dep="${d.id}" aria-label="Supprimer">×</button></td></tr>`).join('') || '<tr><td colspan="8">Aucune dépense ce mois-ci.</td></tr>'}</tbody><tfoot><tr><th colspan="3">Total</th><th>${eur(B.dep.reduce((t, d) => t + d.ht, 0))}</th><th></th><th>${eur(B.dep.reduce((t, d) => t + ttc(d), 0))}</th><th colspan="2"></th></tr></tfoot></table></div></section>`; };

  /* daily sales per shop, from the orders themselves (owner, 20 Dec 2026): same figures as the end-of-day e-mail */
  async function ventesJour() { const z = $('#g-vj'), m = G.moisC, e2 = c => eur(c / 100); if (!z) return; const lire = async q => { const r = await fetch('/api/admin/ventes-jour?' + q, { cache: 'no-store' }), j = await r.json(); if (!r.ok) throw new Error(j.erreur || 'Le serveur ne répond pas.'); return j; };
    try { const { jours } = await lire('mois=' + m); if (!z.isConnected || m !== G.moisC) return; const som = (b, k) => jours.filter(x => !b || x.boutique === b).reduce((t, x) => t + x[k], 0), bs = [...new Set(jours.map(x => x.boutique))];
      z.innerHTML = `<h2>Ventes par jour</h2><p class="aide">Commandes encaissées dans MamaBoon (site, borne, comptoir), TTC. Les mêmes chiffres partent par e-mail chaque soir. Les ventes tapées seulement dans une autre caisse n’y sont pas, et ce tableau ne s’ajoute pas au compte de résultat.</p>${jours.length ? `<p>${bs.map(b => `${esc(jours.find(x => x.boutique === b).nom)} : <b>${e2(som(b, 'total'))}</b>`).join(' · ')} · Total : <b>${e2(som('', 'total'))}</b></p><div class="v-defile"><table class="v-tab"><thead><tr><th>Jour</th><th>Boutique</th><th>Commandes</th><th>Encaissé</th><th>Paiements</th><th>Pas encore payé</th><th>Remboursé</th><th></th></tr></thead><tbody>${jours.map(x => `<tr><td>${fr(x.date)}</td><td>${esc(x.nom)}</td><td>${x.nb}</td><td><b>${e2(x.total)}</b></td><td>${x.moyens.map(y => `${esc(y.nom)} ${e2(y.total)}`).join('<br>') || '–'}</td><td>${x.aEncaisser.nb ? e2(x.aEncaisser.total) : '–'}</td><td>${x.rembourse ? e2(x.rembourse) : '–'}</td><td><button type="button" data-vj="${x.date}" data-vb="${x.boutique}">Détail</button></td></tr>`).join('')}</tbody></table></div><div id="g-vj-d" role="status"></div>` : '<p>Aucune vente ce mois-ci.</p>'}`;
      z.onclick = async e => { const b = e.target.closest('[data-vj]'); if (!b) return; const d = $('#g-vj-d'); try { const x = await lire(`jour=${b.dataset.vj}&b=${b.dataset.vb}`); d.innerHTML = `<h3>${esc(x.nom)}, ${fr(x.date)}</h3><div class="v-defile"><table class="v-tab"><thead><tr><th>Plat</th><th>Quantité</th><th>Total</th></tr></thead><tbody>${x.plats.map(p => `<tr><td>${esc(p.nom)}</td><td>${p.q}</td><td>${e2(p.total)}</td></tr>`).join('') || '<tr><td colspan="3">Aucun plat payé ce jour.</td></tr>'}</tbody></table></div><div class="v-defile"><table class="v-tab"><thead><tr><th>Heure</th><th>Numéro</th><th>Canal</th><th>Paiement</th><th>Total</th></tr></thead><tbody>${x.commandes.map(o => `<tr><td>${esc(o.heure)}</td><td>${esc(o.num)}</td><td>${esc(o.canal)}</td><td>${esc(o.moyen)}</td><td>${e2(o.total)}</td></tr>`).join('')}</tbody></table></div><div id="g-cj"></div>`; await window.mbAdminCloture({ zone: $('#g-cj'), date: x.date, b: x.boutique, nom: x.nom, ventes: x, esc, api: A().api, action: A().action, dire: A().dire, fini: () => b.click() }); d.scrollIntoView({ block: 'nearest' }); } catch (x) { d.textContent = x.message; } };
    } catch (x) { if (z.isConnected) z.innerHTML = `<h2>Ventes par jour</h2><p>${esc(x.message)}</p>`; } }
  const brancherCompta = () => { brancherCaisse(); ventesJour();
    $('#g-mois').onchange = e => { G.moisC = e.target.value; rendre(); };
    const dep = id => G.d.depenses.find(d => d.id === id);
    $$('[data-payer]').forEach(b => { b.onclick = A().action(async () => { dep(b.dataset.payer).paye = true; await sauver('depenses'); rendre(); }); });
    $$('[data-paye]').forEach(c => { c.onchange = A().action(async () => { dep(c.dataset.paye).paye = c.checked; await sauver('depenses'); rendre(); }); });
    $$('[data-suppr-dep]').forEach(b => { b.onclick = A().action(async () => { if (!confirm('Supprimer cette dépense ?')) return; G.d.depenses = G.d.depenses.filter(d => d.id !== b.dataset.supprDep); await sauver('depenses'); rendre(); }); });
    $('#g-dep-f').onsubmit = A().action(async e => { e.preventDefault(); const f = e.target; G.d.depenses.push({ id: uid('dep'), date: f.date.value, cat: f.cat.value, libelle: f.libelle.value.trim(), fournisseur: f.fournisseur.value.trim(), ht: Math.round(Number(f.ht.value) * 100) / 100, tva: Number(f.tva.value), paye: f.paye.checked, echeance: f.echeance.value, boutique: f.boutique ? f.boutique.value : 'deux' }); await sauver('depenses'); rendre(); });
    $('#g-export').onclick = () => { const B = bilanMois(G.moisC), n = x => x.toFixed(2).replace('.', ',');
      csv(`compta-${G.moisC}.csv`, [['Date', 'Journal', 'Catégorie', 'Libellé', 'Tiers', 'HT', 'TVA', 'TTC', 'Payé'],
        ['', 'Ventes', 'Chiffre d’affaires', `Ventes ${nomMois(G.moisC)}${B.v.demo ? ' (démonstration)' : ''}`, '', n(B.v.ht), n(B.v.tva), n(B.v.ttc), ''],
        ...B.dep.map(d => [fr(d.date), 'Achats', CATS[d.cat], d.libelle, d.fournisseur, n(d.ht), n(d.ht * d.tva / 100), n(d.ht * (1 + d.tva / 100)), d.paye ? 'oui' : 'non']),
        ...(B.salEstime ? B.paie.l.map(x => ['', 'Paie (estimation)', 'Salaires', `${x.e.nom}, ${nb(x.h, 1)} h`, '', n(x.brut + x.charges), '0', n(x.brut + x.charges), '']) : [])]); };
    $('#g-print').onclick = () => print();
  };

  /* ═════════ ATELIER / HUB (owner's Boon OS document, 3 Dec 2026, rules only, no AI) ═════════
     The kitchen of one shop (Sophia by default) produces for every distribution point: needs per point and day,
     one production order, lots with use-by date and operator, dispatch per point (traceability), losses in euros. */
  const TYPES = { bistro: 'Bistro (restaurant)', express: 'Express (grab & go)', traiteur: 'Traiteur B2B (lunch boxes)', fridge: 'MamaFridge (frigo)' };
  const MOTIFS = ['Produit périmé (DLC dépassée)', 'Produit perdu (vol, oubli, manquant)', 'Surproduction', 'Casse ou chute', 'Erreur de préparation', 'Retour client', 'Autre'];
  const AT = () => G.d.reglages.atelier || 'sophia';
  const pointsActifs = () => G.d.destinations.filter(d => d.actif);
  const besoinDe = (j, did) => Object.fromEntries((G.d.besoins.find(b => b.jour === j && b.dest === did) || { lignes: [] }).lignes);
  const totauxJour = j => { const t = {}; for (const d of [...pointsActifs().map(p => p.id), 'central']) for (const [rid, q] of Object.entries(besoinDe(j, d))) t[rid] = (t[rid] || 0) + q; return t; };
  /* preparations to make for a set of dishes (e.g. 3 kg nem filling), deepest shared bases included */
  const prepas = (lignes, k = 1, acc = {}, prof = 0) => { if (prof > 6) return acc; for (const [ref, q] of lignes || []) { const p = prepa(ref); if (p && p.qte) { acc[ref] = (acc[ref] || 0) + q * k; prepas(p.lignes, k * q / p.qte, acc, prof + 1); } } return acc; };
  const prepasDe = tot => { const a = {}; for (const [rid, n] of Object.entries(tot)) { const r = rec(rid); if (r && n > 0) prepas(r.lignes, n, a); } return a; };
  const stockAt = i => (i.stocks || {})[AT()] || 0;
  const coutLot = l => { const r = rec(l.recette); return r ? cout1(r) * l.qte : 0; };
  const valeurPertesMois = m => G.d.ecarts.filter(e => mois(e.jour) === m).reduce((t, e) => t + (e.valeur || 0), 0);
  /* ═════════ STOCK PER DISH (owner, 3 Dec 2026): batch sheet of each dish, portions ready and makeable, days of cover,
     anti-waste batches (never more than sells before the use-by date), refill order to the supplier pack. Rules only.
     Shipped switched off: visible with ?apercu=plats until the owner ticks "show to everyone". */
  /* enabled for everyone by the owner (3 Dec 2026): on unless switched off; ?apercu=plats still shows it when off */
  const platsActif = () => G.d.reglages.plats !== false;
  const platsVisible = () => platsActif() || /[?&]apercu=plats\b/.test(location.search);
  const ficheN = () => G.ficheN || 10, couvJ = () => G.couvJ || 3;
  const motsPlat = r => [norm(r.nom), ...(r.mots || '').split(',').map(norm)].map(s => s.trim()).filter(s => s.length >= 3);
  const dansLeMenu = (r, nom) => { const n = norm(nom || ''); return n.length >= 3 && motsPlat(r).some(k => n.includes(k) || k.includes(n)); };
  const pretDe = r => G.d.lots.filter(l => l.recette === r.id && l.statut === 'produit' && (!l.dlc || l.dlc >= auj())).reduce((t, l) => t + Math.max(0, (l.qte || 0) - (l.envois || []).reduce((s, e) => s + e[1], 0)), 0);
  /* location = the shop whose stock, forecast and menus are shown (atelier shop by default); ready lots are counted at the atelier */
  const LIEUX = { sophia: 'Sophia Antipolis', antibes: 'Antibes', deux: 'Les deux boutiques' };
  const lieu = () => G.platsLieu || 'deux';
  const stockL = i => ((i.stocks || {}).sophia || 0) + ((i.stocks || {}).antibes || 0); /* central stock: all ingredients are at the atelier */
  const platsCalc = () => [...memo('pc:' + lieu() + ':' + couvJ(), platsCalc0)];
  const platsCalc0 = () => { const b0 = lieu(), R = avecShop(b0, rythme), jours = [...Array(7)].map((_, k) => plus(auj(), k + 1)), m = marge();
    return G.d.recettes.map(r => { const D = jours.reduce((t, j) => t + prevoir(R, r, j, b0), 0) / 7, b = besoin1(r.lignes); let P = Infinity, lim = null;
      for (const [id, q] of Object.entries(b)) { const i = ing(id); if (!i || !(q > 0)) continue; const n = Math.floor(stockL(i) * (1 - m) / q + 1e-9); if (n < P) { P = n; lim = i; } }
      if (!Number.isFinite(P)) P = 0; const pret = b0 === AT() || b0 === 'deux' ? pretDe(r) : 0, C = consJ(r), H = Math.min(couvJ(), C), N = r.lot > 0 ? r.lot : 20;
      const F = Math.ceil(Math.max(0, D * H - pret) / N - 1e-9), J = D > 0 ? (pret + P) / D : Infinity;
      return { r, D, b, P: Math.max(0, P), lim, pret, C, H, N, F, J }; }); };
  /* refill = what the chosen batches need, + safety margin, − atelier stock, rounded up to the supplier pack */
  const commandePlats = (L, choix) => { const bes = {}; for (const x of L) { const f = choix[x.r.id] ?? x.F; if (!(f > 0)) continue; for (const [id, q] of Object.entries(x.b)) bes[id] = (bes[id] || 0) + q * f * x.N; }
    return Object.entries(bes).map(([id, q]) => { const i = ing(id); if (!i) return null; const s = stockL(i), manque = q * (1 + marge()) - s, a = manque > 0 ? arrondiLot(manque, i) : 0; return { i, q, s, a, cout: a * prixU(i) }; })
      .filter(Boolean).sort((a, b) => b.cout - a.cout || a.i.nom.localeCompare(b.i.nom)); };
  /* the owner's menus (Menus tab), read from the admin state so both tabs always edit the same list */
  const tousMenus = () => ((A().etat && A().etat()) || {}).menus || [];
  /* the site's carte (catalogue.js), drinks bought in and the dish of the day left out; read-only here (edited in Produits) */
  const carteSite = () => typeof CARTE === 'undefined' ? null : { id: 'carte', titre: 'Carte du site', boutique: 'deux', lecture: true,
    groupes: [...CARTE.filter(c => !['boissons', 'jour'].includes(c.id)).map(c => ({ titre: c.nom, plats: c.plats.map(d => ({ nom: d.nom, prix: d.prix, desc: d.desc })) })),
      /* counter / Gourmet page dishes not on the carte, when a baseline sheet exists for them (combos and resale drinks have none) */
      { titre: 'Comptoir et page Gourmet', plats: (typeof TRAITEUR === 'undefined' ? [] : TRAITEUR).filter((d, k, l) => FICHES()[norm(d.nom)] && !CARTE.some(c => c.plats.some(x => norm(x.nom) === norm(d.nom))) && l.findIndex(y => norm(y.nom) === norm(d.nom)) === k).map(d => ({ nom: d.nom, prix: d.prix, desc: d.desc })) }].filter(g => g.plats.length) };
  const descCarte = nom => { const c = carteSite(); return c ? (c.groupes.flatMap(g => g.plats).find(d => norm(d.nom) === norm(nom)) || {}).desc : ''; };
  const menusAtelier = () => [...(carteSite() ? [carteSite()] : []), ...tousMenus().filter(mn => lieu() === 'deux' || mn.boutique === 'deux' || mn.boutique === lieu())];
  const recDuPlat = (nom, strict) => G.d.recettes.find(r => norm(r.nom) === norm(nom)) || (strict ? null : G.d.recettes.find(r => dansLeMenu(r, nom)));
  /* baseline sheets (fiches.js): proposals for 10 portions, missing ingredients / bases created with price 0 */
  const FICHES = () => { const F = window.MB_FICHES; if (!F) return {}; return G.fichesIdx = G.fichesIdx || Object.fromEntries(F.plats.map(([nom, conservation, mots, lignes, note]) => [norm(nom), { nom, conservation, mots, lignes, note: note || '', source: (F.sources || {})[nom] || null }])); };
  const assurerRefs = (lignes, prof = 0) => { const F = window.MB_FICHES; if (!F || prof > 4) return; for (const [ref] of lignes) { if (ing(ref) || prepa(ref)) continue;
      const i = F.ingredients.find(x => x[0] === ref); if (i) { G.d.ingredients.push({ id: i[0], nom: i[1], unite: i[2], stock: 0, stocks: { sophia: 0, antibes: 0 }, prix: 0, fournisseur: '', delai: 2, lot: 0, rendement: i[3], dlc: '', boutique: 'sophia' }); continue; }
      const p = F.preparations.find(x => x[0] === ref); if (p) { assurerRefs(p[4], prof + 1); G.d.preparations.push({ id: p[0], nom: p[1], unite: p[2], qte: p[3], lignes: p[4].map(l => [...l]) }); } } };
  const creerFichesCarte = async () => { const c = carteSite(); if (!c) return; const manquants = c.groupes.flatMap(g => g.plats).filter(d => !G.d.recettes.some(r => norm(r.nom) === norm(d.nom)) && FICHES()[norm(d.nom)]);
    if (!manquants.length) return A().dire('Tous les plats de la carte ont déjà une fiche.');
    if (!confirm(`Créer ${manquants.length} fiche(s) de base pour la carte (10 portions, propositions à vérifier par la cuisine) ?\nLes ingrédients manquants seront ajoutés au stock avec un prix à 0, à compléter.`)) return;
    for (const d of manquants) { const P = FICHES()[norm(d.nom)]; assurerRefs(P.lignes);
      G.d.recettes.push({ id: uid('rec'), nom: d.nom.slice(0, 80), prix: Number.isFinite(d.prix) ? d.prix : 0, lot: 10, parJour: 0, mots: P.mots, conservation: P.conservation, lignes: P.lignes.map(([ref, q]) => [ref, +(q / 10).toFixed(4)]) }); }
    await sauver('ingredients', 'preparations', 'recettes'); rendre(); A().dire(`${manquants.length} fiche(s) créée(s). Vérifiez chaque fiche avec la cuisine et saisissez le prix des nouveaux ingrédients (onglet Stock).`); };
  /* ── dish sheet import: recipe text, list, CSV / Excel paste or .xlsx file; ChatGPT prompt; AI slot (BoonOS.brancher('fiche', fn)) ── */
  const UNITES = [[/^(kg|kgs|kilos?|kilogrammes?)$/, 'g', 1000], [/^(g|gr|grs|grammes?)$/, 'g', 1], [/^(l|litres?)$/, 'ml', 1000], [/^dl$/, 'ml', 100], [/^cl$/, 'ml', 10], [/^ml$/, 'ml', 1],
    [/^(pc|pcs|pieces?|p|u|unites?|x|feuilles?|galettes?)$/, 'piece', 1], [/^(lb|lbs|pounds?)$/, 'g', 453.6], [/^(oz|ounces?)$/, 'g', 28.35], [/^(cups?|c|tasses?)$/, 'ml', 240],
    [/^(tbsp|tbs|tablespoons?|cs|cas)$/, 'ml', 15], [/^(tsp|teaspoons?|cc|cac)$/, 'ml', 5],
    [/^(heads?|bunch(es)?|packs?|packets?|cloves?|cans?|handfuls?|pinch(es)?|bottes?|sachets?|paquets?|boites?|gousses?|poignees?|pincees?|tetes?|bouquets?)$/, '?', 1]];
  const unite = w => UNITES.find(([re]) => re.test(norm(w || '').replace(/\.$/, '')));
  const nombre = s => { s = String(s).replace(/,/g, '.'); const f = s.match(/^(\d+)\/(\d+)$/); if (f) return f[1] / f[2]; const r = s.split(/\s*[-–à]\s*/).map(parseFloat).filter(Number.isFinite); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : NaN; };
  /* English recipe sites: common ingredient names to our French names, before matching */
  const EN = [[/pork belly/, 'poitrine de porc'], [/ground pork|minced pork|\bpork\b/, 'porc'], [/shrimp|prawn/, 'crevettes'], [/rice paper|spring roll wrapper|banh trang/, 'galettes de riz'],
    [/rice noodle|rice vermicelli|vermicelli noodle|banh hoi|\bbun\b/, 'vermicelles de riz'], [/lettuce/, 'salade'], [/\bmint\b|cilantro|coriander|basil|perilla|chives|\bherbs?\b/, 'herbes fraiches'],
    [/carrot/, 'carottes'], [/cucumber/, 'concombres'], [/peanut/, 'cacahuetes'], [/fish sauce/, 'nuoc mam'], [/sugar/, 'sucre'], [/\blimes?\b/, 'citrons verts'], [/garlic/, 'ail'],
    [/chil[ie]|sambal|sriracha/, 'piments'], [/beef/, 'boeuf'], [/chicken/, 'poulet'], [/\beggs?\b/, 'oeufs'], [/shallot/, 'echalotes'], [/onion/, 'oignons'], [/lemongrass/, 'citronnelle'],
    [/soy sauce/, 'sauce soja'], [/coconut milk/, 'lait de coco'], [/\btofu\b/, 'tofu'], [/ginger/, 'gingembre'], [/bean sprout/, 'pousses de soja'], [/mayo/, 'mayonnaise'], [/baguette/, 'baguettes'], [/\brice\b/, 'riz'], [/\boil\b/, 'huile']];
  const traduire = nom => { const n = norm(nom); const t = EN.find(([re]) => re.test(n)); return t ? t[1] : nom; };
  const SANS = /^(sel|salt|eau|water|poivre|black pepper|pepper)\b/;
  const VIDES = new Set(['sauce', 'bio', 'frai', 'fraiche', 'sec', 'seche', 'maison', 'fresh', 'dried', 'ground', 'minced', 'green', 'red', 'leaf', 'medium', 'large', 'small', 'avec', 'pour', 'and', 'the']);
  const motsN = s => norm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2).map(w => w.replace(/(s|x)$/, '')).filter(w => !VIDES.has(w));
  const trouverRef = nom => { const n = motsN(nom); if (!n.length) return null; const nj = n.join(' '); let best = null, sc = 0;
    for (const x of [...G.d.ingredients, ...G.d.preparations]) { const k = motsN(x.nom); if (!k.length) continue; const kj = k.join(' '), com = k.filter(w => n.includes(w)).length;
      const s = kj === nj ? 100 : nj.includes(kj) ? 60 + kj.length : kj.includes(nj) ? 50 + nj.length : com ? 10 * com + com / k.length : 0; if (s > sc) { sc = s; best = x; } }
    return best; };
  const NUM = '(\\d+(?:[.,]\\d+)?(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?|\\d+\\/\\d+)';
  const lireLigne = brut => { const l = brut.replace(/^\s*[-•*·–]\s*/, '').trim(); if (!l || l.length > 120 || /\b(minutes?|min|heures?|°)\b/i.test(l)) return null;
    const cel = l.split(/\t|;/).map(s => s.trim()).filter(Boolean);
    if (cel.length >= 2) { const iq = cel.findIndex(c => new RegExp('^' + NUM + '\\s*[a-zA-Zéèû.]*$').test(c)); if (iq < 0) return null; const m = cel[iq].match(new RegExp('^' + NUM + '\\s*(.*)$')), nom = cel.find((c, k) => k !== iq && !/^[\d.,]+$/.test(c) && !unite(c));
      const u = unite(m[2]) || unite(cel.find((c, k) => k !== iq && unite(c)) || ''); return nom ? { nom, q: nombre(m[1]), u, brut: l } : null; }
    let m = l.match(new RegExp('^' + NUM + '\\s*([a-zA-Zéèû]+\\.?)?\\s+(?:de\\s+|d[\'’]\\s*)?(.+)$'));
    if (m) { const u = unite(m[2]); return { nom: u ? m[3] : ((m[2] || '') + ' ' + m[3]).trim(), q: nombre(m[1]), u, brut: l }; }
    m = l.match(new RegExp('^(.+?)\\s*[:=,–-]?\\s+' + NUM + '\\s*([a-zA-Zéèû]+\\.?)?$'));
    if (m && (!m[3] || unite(m[3]))) return { nom: m[1].replace(/[:=,–-]\s*$/, ''), q: nombre(m[2]), u: unite(m[3]), brut: l };
    return null; };
  const lireFiche = txt => { const pour = (txt.match(/pour\s+(\d+)\s*(personnes?|portions?|pers\.?|parts?|couverts?)/i) || [])[1];
    return { pour: pour ? +pour : null, lignes: txt.split(/\r?\n/).map(lireLigne).filter(x => x && Number.isFinite(x.q) && x.q > 0).map(x => ({ ...x, nom: x.nom.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() })).filter(x => x.nom && !SANS.test(norm(x.nom))) }; };
  /* minimal .xlsx reader (zip + XML), first sheet only, browser-native inflate */
  const lireXlsx = async buf => { const v = new DataView(buf), u8 = new Uint8Array(buf); let e = u8.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Fichier Excel illisible.');
    const n = v.getUint16(e + 10, true), F = {}; let p = v.getUint32(e + 16, true);
    for (let k = 0; k < n; k++) { const ln = v.getUint16(p + 28, true); F[new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln))] = { meth: v.getUint16(p + 10, true), taille: v.getUint32(p + 20, true), off: v.getUint32(p + 42, true) }; p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    const lire = async nom => { const f = F[nom]; if (!f) return ''; const d = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true), b = u8.subarray(d, d + f.taille);
      return f.meth === 0 ? new TextDecoder().decode(b) : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); };
    const X = s => new DOMParser().parseFromString(s || '<x/>', 'application/xml'), tx = el => [...el.getElementsByTagName('t')].map(t => t.textContent).join('');
    const ss = [...X(await lire('xl/sharedStrings.xml')).getElementsByTagName('si')].map(tx), fe = Object.keys(F).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
    if (!fe) throw new Error('Aucune feuille dans ce fichier Excel.');
    return [...X(await lire(fe)).getElementsByTagName('row')].map(r => [...r.getElementsByTagName('c')].map(c => { const t = c.getAttribute('t'), x = c.getElementsByTagName('v')[0]?.textContent ?? ''; return t === 's' ? ss[+x] || '' : t === 'inlineStr' ? tx(c) : x; }).join('\t')).join('\n'); };
  const promptGPT = (r, n) => `Tu es chef de cuisine. Donne la fiche technique du plat « ${r.nom} » pour ${n} portions.\nRéponds uniquement par une ligne par ingrédient, au format : quantité unité ingrédient (exemple : 1500 g Vermicelles de riz).\nUnités : g, ml ou pc. Quantités nettes, sans étapes de préparation.\nUtilise autant que possible ces ingrédients de notre stock :\n${[...G.d.ingredients, ...G.d.preparations].map(x => `- ${x.nom} (${UN[x.unite]})`).join('\n')}`;
  /* ═════════ ATELIER, simple view (owner, 3 Dec 2026): 1 stock per shop · 2 will run out · 3 sell before use-by ·
     4 shop > menu > dishes (status, batches, order) · 5 sales per week · 6 kitchen planning · 7 menus and dish sheets · 8 other tools ═════════ */
  const BTQ = { sophia: 'Sophia Antipolis', antibes: 'Antibes' };
  const calcLieu = b => { const o = G.platsLieu; G.platsLieu = b; try { return platsCalc(); } finally { G.platsLieu = o; } };
  const stockB = (i, b) => (i.stocks || {})[b] || 0;
  const photoDe = r => { if (r.photo) return r.photo; const n = norm(r.nom), C = typeof CARTE !== 'undefined' ? CARTE : [], T = typeof TRAITEUR !== 'undefined' ? TRAITEUR : [];
    for (const c of C) for (const d of c.plats) if (norm(d.nom) === n) { const t = T.find(x => x.id === d.id && x.photo); return (t && t.photo) || c.image || ''; }
    const t = T.find(x => x.photo && norm(x.nom) === n); return t ? t.photo : ''; };
  const etatBoutiques = () => Object.keys(BTQ).map(b => { const Q = avecShop(b, quandAcheter), P = calcLieu(b);
    return { b, valeur: G.d.ingredients.reduce((t, i) => t + stockB(i, b) * prixU(i), 0), rouge: Q.filter(x => x.statut === 'rouge'), orange: Q.filter(x => x.statut === 'orange' && !x.dlcProche),
      dlc: G.d.ingredients.filter(i => stockB(i, b) > 0 && i.dlc && i.dlc <= plus(auj(), 2)).sort((x, y) => x.dlc.localeCompare(y.dlc)),
      ruptures: P.filter(x => x.D > 0 && x.J < couvJ()).sort((x, y) => x.J - y.J) }; });
  /* lots to sell first: still at the atelier (produced) or sent to a shop, use-by today or tomorrow */
  const lotsAVendre = () => { const o = { sophia: [], antibes: [] }, fin = plus(auj(), 1);
    for (const l of G.d.lots) { if (l.statut === 'perdu' || !l.dlc || l.dlc > fin) continue; const r = rec(l.recette), env = (l.envois || []).reduce((s, e) => s + e[1], 0);
      if (l.statut === 'produit' && l.qte - env > 0.01 && o[AT()]) o[AT()].push({ l, r, q: l.qte - env, ou: 'à l’atelier' });
      for (const [d, q] of l.envois || []) { const dest = G.d.destinations.find(x => x.id === d), b = dest && dest.boutique; if (o[b]) o[b].push({ l, r, q, ou: dest.nom }); } }
    return o; };
  const secStock = E => { const ings = G.d.ingredients.filter(i => stockB(i, 'sophia') > 0 || stockB(i, 'antibes') > 0).sort((a, b) => a.nom.localeCompare(b.nom));
    return `<section class="carte at-s" id="at-stock"><h2>1 · Stock par boutique</h2><div class="at-btq">${E.map(e => `<article class="at-b"><h3>${BTQ[e.b]}</h3><div class="at-chiffres">
        <div><b>${eur(e.valeur)}</b><span>valeur du stock</span></div>
        <div class="${e.ruptures.length ? 'mal' : 'bien'}"><b>${e.ruptures.length}</b><span>plat(s) bientôt en rupture</span></div>
        <div class="${e.rouge.length ? 'mal' : 'bien'}"><b>${e.rouge.length}</b><span>ingrédient(s) à commander</span></div>
        <div class="${e.dlc.length ? 'att' : 'bien'}"><b>${e.dlc.length}</b><span>DLC dans 2 jours</span></div></div></article>`).join('')}</div>
      <details class="at-inv"><summary>Inventaire détaillé (${ings.length} ingrédients en stock)</summary><div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Sophia</th><th>Antibes</th><th>Valeur</th><th>DLC</th><th>Fournisseur</th></tr></thead>
        <tbody>${ings.map(i => `<tr><td>${esc(i.nom)}</td><td>${qte(stockB(i, 'sophia'), i.unite)}</td><td>${qte(stockB(i, 'antibes'), i.unite)}</td><td>${eur((stockB(i, 'sophia') + stockB(i, 'antibes')) * prixU(i))}</td><td class="${i.dlc && i.dlc <= plus(auj(), 2) ? 'down' : ''}">${i.dlc ? fr(i.dlc) : '–'}</td><td>${esc(i.fournisseur || '–')}</td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" class="lien" data-aller="stock">Modifier le stock (onglet Stock)</button></div></details></section>`; };
  const secRupture = E => `<section class="carte at-s" id="at-rupture"><h2>2 · Bientôt en rupture : à réapprovisionner</h2><div class="at-btq">${E.map(e => `<article class="at-b"><h3>${BTQ[e.b]}</h3>
      ${e.ruptures.length ? `<h4>Plats (stock pour moins de ${couvJ()} jour(s))</h4><ul class="at-l">${e.ruptures.slice(0, 12).map(x => `<li><button type="button" class="lien" data-pl-voir="${x.r.id}">${esc(x.r.nom)}</button><span class="pl-st ${x.J < 1 ? 'rouge' : 'orange'}"><span aria-hidden="true">!</span> ${nb(x.J, 1)} j</span><small>${x.J < 1 ? 'rupture aujourd’hui' : 'épuisé le ' + frc(plus(auj(), Math.floor(x.J)))} · lancer ${x.F} fournée(s)${x.lim ? ` · manque : ${esc(x.lim.nom)}` : ''}</small></li>`).join('')}</ul>` : '<p class="ok">✓ Aucun plat en rupture dans les prochains jours.</p>'}
      ${e.rouge.length || e.orange.length ? `<h4>Ingrédients à commander</h4><ul class="at-l">${[...e.rouge, ...e.orange].slice(0, 12).map(x => `<li><b>${esc(x.i.nom)}</b><span class="pl-st ${x.statut}"><span aria-hidden="true">!</span> ${Number.isFinite(x.cover) ? nb(x.cover, 1) + ' j' : '–'}</span><small>${x.cmd ? 'commander avant le ' + frc(x.cmd) : ''} · ${esc(x.i.fournisseur || 'sans fournisseur')} (délai ${nb(x.i.delai || 0, 0)} j)</small></li>`).join('')}</ul>` : '<p class="ok">✓ Aucun ingrédient à commander.</p>'}</article>`).join('')}</div>
      <div class="rang"><button type="button" class="lien" data-aller="stock">Bons de commande (onglet Stock)</button></div></section>`;
  const secDlc = E => { const lots = lotsAVendre();
    return `<section class="carte at-s" id="at-dlc"><h2>3 · À vendre avant la date limite</h2><div class="at-btq">${E.map(e => { const L = lots[e.b] || [];
      return `<article class="at-b"><h3>${BTQ[e.b]}</h3>${L.length ? `<h4>Plats produits</h4><ul class="at-l">${L.map(x => `<li><b>${esc(x.r ? x.r.nom : x.l.recette)}</b> · ${nb(x.q, 0)} portion(s)<span class="pl-st ${x.l.dlc < auj() ? 'rouge' : 'orange'}"><span aria-hidden="true">!</span> DLC ${x.l.dlc === auj() ? 'aujourd’hui' : x.l.dlc < auj() ? 'dépassée' : 'demain'}</span><small>lot ${esc(x.l.id.toUpperCase())} · ${esc(x.ou)}${x.l.dlc < auj() ? ' · à retirer (perte)' : ' · à proposer en premier ou en promotion'}</small></li>`).join('')}</ul>` : ''}
        ${e.dlc.length ? `<h4>Ingrédients</h4><ul class="at-l">${e.dlc.map(i => `<li><b>${esc(i.nom)}</b> · ${qte(stockB(i, e.b), i.unite)}<span class="pl-st ${i.dlc < auj() ? 'rouge' : 'orange'}"><span aria-hidden="true">!</span> DLC ${frc(i.dlc)}</span><small>à utiliser en priorité dans la production</small></li>`).join('')}</ul>` : ''}
        ${!L.length && !e.dlc.length ? '<p class="ok">✓ Rien à écouler en urgence.</p>' : ''}</article>`; }).join('')}</div></section>`; };
  /* sales per week (Monday to Sunday) per shop and dish: the dish's sales keywords, as in the forecast */
  const secVentes = () => { const b = G.ventesLieu || 'deux', l0 = lundi(auj()), sem = [3, 2, 1, 0].map(k => plus(l0, -7 * k)), fin = plus(l0, 7);
    const V = (G.ventes || []).filter(l => l.j >= sem[0] && l.j < fin && (b === 'deux' || (l.b || 'sophia') === b)), ix = j => sem.filter(s => j >= s).length - 1;
    const lignes = G.d.recettes.map(r => { const mots = (r.mots || '').split(',').map(norm).map(s => s.trim()).filter(Boolean); const q = [0, 0, 0, 0];
      if (mots.length) for (const l of V) if (mots.some(m => norm(l.p).includes(m))) q[ix(l.j)] += l.q; return { r, q }; }).filter(x => x.q.some(v => v > 0)).sort((a, c) => c.q[2] - a.q[2]);
    const tot = [0, 0, 0, 0]; for (const l of V) tot[ix(l.j)] += l.q;
    const tend = (a, c) => !c ? '' : a > c * 1.1 ? '<span class="up">▲</span>' : a < c * 0.9 ? '<span class="down">▼</span>' : '<span>=</span>';
    return `<section class="carte at-s" id="at-ventes"><div class="g-tete"><h2>4 · Ventes par semaine</h2><label>Boutique <select id="at-v-b">${Object.entries({ deux: 'Les deux', ...BTQ }).map(([k, v]) => `<option value="${k}"${b === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <p class="aide">Portions vendues par semaine (site, caisse, plateformes). ▲▼ : semaine dernière par rapport à la précédente.</p>
      ${lignes.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Plat</th>${sem.map((s, k) => `<th>${k === 3 ? 'Cette semaine<small>en cours</small>' : 'Sem. du ' + frc(s)}</th>`).join('')}<th>Tendance</th></tr></thead><tbody>${lignes.map(x => `<tr><td><button type="button" class="lien" data-pl-voir="${x.r.id}">${esc(x.r.nom)}</button></td>${x.q.map(v => `<td>${nb(v, 0)}</td>`).join('')}<td>${tend(x.q[2], x.q[1])}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th>Toutes les ventes</th>${tot.map(v => `<th>${nb(v, 0)}</th>`).join('')}<th>${tend(tot[2], tot[1])}</th></tr></tfoot></table></div>` : '<p class="aide">Pas encore de ventes sur ces 4 semaines : importez-les dans l’onglet Ventes.</p>'}</section>`; };
  /* ═════════ DISH STOCK AND REFILL (owner, 3 Dec 2026). The shops hold DISHES, the atelier (Sophia) holds ALL ingredients.
     Per dish and location: portions on the shelf, sales per day, days left. Refill = expected sales from tomorrow until the
     next restock (days to cover, capped by the dish's shelf life) + 5 %, minus what will still be on the shelf tonight.
     Kitchen total = sum of the locations − portions ready at the atelier. "Commander" plans tomorrow's production per location
     and creates the supplier orders for every ingredient of these portions (bases included), against the central stock,
     what is already ordered and what other planned production will use. ═════════ */
  const centrale = i => ((i.stocks || {}).sophia || 0) + ((i.stocks || {}).antibes || 0);
  const margePl = () => (G.d.reglages.margePlats ?? 5) / 100;
  const motsVente = r => { const m = (r.mots || '').split(',').map(norm).map(s => s.trim()).filter(Boolean); return m.length ? m : [norm(r.nom)]; };
  const destBoutique = id => (G.d.destinations.find(d => d.id === id) || {}).boutique;
  /* portions sold since a day, split (owner, 4 Dec 2026: "take into account the till sales + the online orders"):
     till / platforms (imported or sent by the till) and the site's own online orders (paid, or paid in shop) */
  const venduPar = (r, b, depuis, inclus) => { const m = motsVente(r), o = { caisse: 0, ligne: 0 };
    for (const l of G.ventes || []) if ((l.b || 'sophia') === b && (inclus ? l.j >= depuis : l.j > depuis) && m.some(k => norm(l.p).includes(k))) o[l.c === 'site' ? 'ligne' : 'caisse'] += l.q;
    return o; };
  const vendu = (r, b, depuis, inclus) => { const o = venduPar(r, b, depuis, inclus); return o.caisse + o.ligne; };
  const moyJour = (r, b) => ((avecShop(b, rythme) || {})[r.id] || {}).parJour || 0;
  const ventesPrevues = (r, b, de, n) => { const R = avecShop(b, rythme); if (!R[r.id]) return 0; let t = 0; for (let k = 0; k < n; k++) t += prevoir(R, r, plus(de, k), b); return t; };
  /* share of today's sales still to come (shops open about 11:00-21:00, Paris time) */
  const resteAujourdhui = () => { const h = +new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).slice(0, 2); return h < 11 ? 1 : h >= 21 ? 0 : (21 - h) / 10; };
  const DEMO_J = [0.4, 2.6, 1.2, 3.5, 0.8, 2.1, 4.2, 1.6, 0.3, 2.9];
  /* last shop count of a dish: latest day, then latest time (several counts a day keep their history) */
  const dernierCompte = (r, b) => G.d.comptesPlats.filter(c => c.recette === r.id && c.boutique === b).sort((x, y) => (y.jour + (y.h || '')).localeCompare(x.jour + (x.h || '')))[0] || null;
  /* a shop removal of this dish: a loss on one of its lots, or a removal logged on the dish itself (waste, staff meal, other) */
  const retraitDe = (e, r) => e.ref === r.id || (() => { const l = G.d.lots.find(x => x.id === e.ref); return !!l && l.recette === r.id; })();
  /* portions on the shelf: last evening count + portions delivered by the atelier since − sold since − lost since (demo: an example stock) */
  const stockPlat = (r, b) => memo('sp:' + r.id + ':' + b, () => {
    const C = dernierCompte(r, b), d0 = C ? C.jour : '';
    const env = G.d.lots.filter(l => l.recette === r.id && l.statut !== 'perdu' && (!d0 || l.jour > d0)).flatMap(l => (l.envois || []).filter(([d]) => destBoutique(d) === b).map(([, q]) => ({ j: l.jour, q })));
    const livre = env.reduce((t, x) => t + x.q, 0);
    if (!C && !livre) { if (!G.demo) return { q: null, src: 'à compter' }; const k = G.d.recettes.indexOf(r); return { q: Math.round(moyJour(r, b) * DEMO_J[(k + (b === 'antibes' ? 3 : 0)) % DEMO_J.length]), src: 'exemple (démo)' }; }
    /* demo, shop never counted and never delivered before today: today's deliveries ADD to the example stock (they used to replace it) */
    if (!C && G.demo && !env.some(x => x.j < auj())) { const k = G.d.recettes.indexOf(r), ex = Math.round(moyJour(r, b) * DEMO_J[(k + (b === 'antibes' ? 3 : 0)) % DEMO_J.length]), V0 = venduPar(r, b, auj(), true);
      return { q: Math.max(0, Math.round(ex + livre - V0.caisse - V0.ligne)), caisse: V0.caisse, ligne: V0.ligne, livre, perdu: 0, src: `exemple ${nb(ex, 0)} (démo) + livré ${nb(livre, 0)}${V0.caisse + V0.ligne ? ` − vendu ${nb(V0.caisse + V0.ligne, 0)}` : ''}` }; }
    const debut = C ? d0 : env.map(x => x.j).sort()[0];
    const perdu = G.d.ecarts.filter(e => e.type === 'perte' && e.boutique === b && (!d0 || e.jour > d0)).filter(e => retraitDe(e, r)).reduce((t, e) => t + e.qte, 0);
    const V = venduPar(r, b, debut, !C), base = C ? C.qte : 0;
    return { q: Math.max(0, Math.round(base + livre - V.caisse - V.ligne - perdu)), caisse: V.caisse, ligne: V.ligne, livre, perdu,
      src: `${C ? `compté ${nb(base, 0)} le ${fr(d0)} + ` : ''}livré ${nb(livre, 0)} − caisse ${nb(V.caisse, 0)} − en ligne ${nb(V.ligne, 0)}${perdu ? ` − pertes ${nb(perdu, 0)}` : ''}` }; });
  /* minimums (owner, 3 Dec 2026; switched off until ticked, preview ?apercu=stockmin): each shop keeps at least N portions of
     every dish it sells; the atelier keeps J days of ingredients (last 4 weeks of sales) and orders weekly to stay near that floor */
  const stockMinActif = () => !G.d.reglages.minOff; /* enabled for everyone by the owner (3 Dec 2026); older saves wrote stockMin: false, so a new off key */
  const stockMinVisible = () => stockMinActif() || /[?&]apercu=stockmin\b/.test(location.search);
  const minPl = () => stockMinVisible() ? Math.max(1, G.d.reglages.joursBoutique ?? 3) : 0; /* days of the shop's own sales of each dish (owner: 3 days, last month) */
  const joursAt = () => Math.max(1, G.d.reglages.joursAtelier ?? 3);
  /* 3-level process (owner, 4 Dec 2026): shops refill from the central kitchen's DISH stock when under their threshold
     (Antibes 3 days, Sophia 1 day of their own sales); the central kitchen keeps 3 days of dishes for both shops and produces
     when under it; ingredients are ordered once a week (fixed weekday) for next week's production + 3 days of safety */
  const seuilB = b => { const v = (G.d.reglages.seuils || {})[b]; return Math.max(1, Math.min(30, v > 0 ? Math.round(v) : b === AT() ? 1 : 3)); };
  const seuilTxt = () => Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} ${seuilB(b)} j`).join(', ');
  const joursCentral = () => Math.max(1, Math.min(30, G.d.reglages.joursCentral || 3));
  const JOURS_SEM = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const jourCmd = () => Math.max(1, Math.min(7, G.d.reglages.jourCommande || 1));
  const prochCmd = () => { for (let k = 0; k < 7; k++) { const j = plus(auj(), k); if (jw(j) === jourCmd() - 1) return j; } return auj(); };
  /* fewer deliveries (owner, 3 Dec 2026: "maximize stock to minimize the number of deliveries between the atelier in Sophia
     and the Antibes store"): each shop is delivered every N days (Antibes 3 by default, Sophia, next to the atelier, every
     day); a delivery covers the sales until the next one + margin + minimum; no delivery in between unless a dish would run out. */
  /* FIXED DELIVERY DAYS (owner, 4 Dec 2026, replaces "every N days"): each shop is delivered on chosen weekdays (Antibes
     Monday and Thursday, Sophia next to the kitchen every day, by default); a delivery covers the days until the next one */
  const NOMS_J = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  const joursLivr = b => { const v = (G.d.reglages.joursLivr || {})[b] || []; return v.length ? v : b === AT() ? [0, 1, 2, 3, 4, 5, 6] : [0, 3]; };
  const estJourLivr = (b, j) => joursLivr(b).includes(jw(j));
  const prochLivrDe = (b, de) => { for (let k = 0; k < 8; k++) { const j = plus(de, k); if (estJourLivr(b, j)) return j; } return de; };
  const prochLivr = b => prochLivrDe(b, plus(auj(), 1));
  const ecartJ = (a, z) => Math.round((new Date(z) - new Date(a)) / 864e5);
  const couvLivr = (b, j) => ecartJ(j, prochLivrDe(b, plus(j, 1))); /* days a delivery on day j must cover */
  const livr = b => couvLivr(b, prochLivr(b));
  const joursLivrTxt = b => joursLivr(b).length === 7 ? 'tous les jours' : joursLivr(b).map(k => NOMS_J[k]).join(', ');
  /* BEST SELLERS FIRST (owner, 4 Dec 2026): A = the dishes making 80 % of revenue (last 4 weeks), B = the next 15 %, C = the rest.
     Shown on every dish; A checked daily, C dishes with few sales listed in Monday's review. The owner's rule (4 Dec 2026):
     ANY dish under its shop's safe zone is delivered from the central stock, and the central kitchen keeps its configured days
     for every dish, so the class does not change the quantities. */
  const classes = () => memo('abc', () => { const L = G.d.recettes.map(r => ({ id: r.id, v: Object.keys(BTQ).reduce((t, b) => t + moyJour(r, b), 0) * (r.prix || 1) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v), tot = L.reduce((t, x) => t + x.v, 0), o = {}; let c = 0;
    for (const x of L) { o[x.id] = c < tot * 0.8 ? 'A' : c < tot * 0.95 ? 'B' : 'C'; c += x.v; } return o; });
  const classe = r => classes()[r.id] || 'C';
  const badgeAbc = r => `<span class="abc abc-${classe(r)}" title="${{ A: 'Meilleure vente (80 % du chiffre)', B: 'Vente moyenne', C: 'Petite vente' }[classe(r)]}">${classe(r)}</span>`;
  /* SHELF LIFE CAPS THE DAYS (owner, 4 Dec 2026): days in the shop + days at the central kitchen never exceed what the dish keeps.
     Per dish and shop: refill-when-below (min) = threshold days, fill-up-to (max) = threshold + days until the next delivery,
     both capped by the shelf life; the central kitchen keeps what is left of the shelf life after the shop's maximum. */
  /* WHOLE LIFE CYCLE OF A DISH (owner, 4 Dec 2026: "make the whole dish life cycle 3 days"): from production at the central
     kitchen to sale in a shop, a dish spends at most N days (3 by default, configurable), or less if its own shelf life is shorter */
  const cycleMax = () => Math.max(1, Math.min(30, Math.round(G.d.reglages.cycleMax || 3)));
  const choixCycle = () => `<label class="cyc-max"><b>Dish total time to live</b> (cuisine centrale + boutique) <input type="number" min="1" max="30" step="1" data-cycle-max value="${cycleMax()}" aria-label="Dish total time to live, en jours"> jour(s)</label>`;
  const reaprovTous = () => memo('reap:' + cycleMax() + ':' + couvJ() + ':' + margePl() + ':' + minPl() + ':' + JSON.stringify(G.d.reglages.seuils || {}) + ':' + JSON.stringify(G.d.reglages.joursLivr || {}) + ':' + joursCentral(), () => { const dem = plus(auj(), 1), f0 = resteAujourdhui(), mn = minPl();
    return G.d.recettes.map(r => { const N = r.lot > 0 ? r.lot : 10, garde = Math.min(consJ(r), cycleMax()), H = Math.min(couvJ(), garde), cl = classe(r);
      const lieux = Object.keys(BTQ).map(b => { const s = stockPlat(r, b), moy = moyJour(r, b), soir = Math.max(0, (s.q || 0) - ventesPrevues(r, b, auj(), 1) * f0), I = livr(b);
        const jMin = Math.min(mn ? seuilB(b) : 0, garde), jMax = Math.max(1, Math.min(jMin + I, garde)), capDlc = moy > 0 && jMin + I > garde;
        const min = mn && moy > 0 ? Math.ceil(moy * jMin - 1e-9) : 0, prev = ventesPrevues(r, b, dem, jMax), max = moy > 0 ? Math.max(min, Math.ceil(prev * (1 + margePl()) - 1e-9)) : 0;
        const pl = prochLivr(b), jourLivr = pl === dem, jusqua = jourLivr ? 0 : ecartJ(dem, pl), rupture = !jourLivr && moy > 0 && soir - ventesPrevues(r, b, dem, jusqua) < 0, sousZone = moy > 0 && min > 0 && soir < min, urgence = !jourLivr && (sousZone || rupture);
        const besoin = jourLivr || urgence ? Math.max(0, Math.ceil(max - soir - 1e-9)) : 0;
        return { b, s, moy, prev, min, max, jMin, jMax, capDlc, I, pl, jourLivr, rupture, urgence, jours: moy > 0 && s.q != null ? s.q / moy : null, besoin }; });
      /* central dish stock (finished portions at the atelier): transfers come out of it first; production keeps it at
         joursCentral days of both shops' sales (less if the dish does not keep; none for C dishes), in full batches */
      const pret = pretDe(r), total = lieux.reduce((t, x) => t + x.besoin, 0), moyT = lieux.reduce((t, x) => t + x.moy, 0), jMaxB = Math.max(0, ...lieux.filter(l => l.moy > 0).map(l => l.jMax));
      const jC = Math.max(0, Math.min(joursCentral(), garde - jMaxB)), capC = moyT > 0 && jC < joursCentral(), minC = mn && moyT > 0 ? Math.ceil(moyT * jC - 1e-9) : 0;
      const brut = Math.max(0, total + minC - pret), produire = brut > 0 ? Math.ceil(brut / N - 1e-9) * N : 0;
      const faitDem = G.d.lots.some(l => l.jour === dem && l.recette === r.id && l.statut !== 'perdu'), planifie = faitDem ? 0 : G.d.besoins.filter(x => x.jour === dem).reduce((t, x) => t + ((x.lignes.find(l => l[0] === r.id) || [0, 0])[1]), 0);
      return { r, N, H, cl, lieux, pret, minC, jC, moyT, garde, plafond: lieux.some(l => l.capDlc) || capC, capC, alerteDlc: false, total, produire, planifie, aFaire: produire > planifie, F: produire > 0 ? Math.ceil(produire / N - 1e-9) : 0, jmin: Math.min(...lieux.map(x => x.jours ?? Infinity)), vend: lieux.some(x => x.moy > 0) }; }); });
  const choixLivr = () => `<div class="jl-choix">${choixCycle()}${Object.keys(BTQ).map(b => `<fieldset class="jl" data-jl-b="${b}"><legend>Livrer ${BTQ[b]}</legend>${NOMS_J.map((n, k) => `<label><input type="checkbox" data-jl="${b}:${k}"${joursLivr(b).includes(k) ? ' checked' : ''}> ${n}</label>`).join('')}</fieldset>`).join('')}</div>`;
  /* TWO INGREDIENT CYCLES (owner, 4 Dec 2026): dry and frozen once a week, fresh produce on two fixed days (Tuesday and Friday by default) */
  const joursFrais = () => (G.d.reglages.joursFrais || []).length ? G.d.reglages.joursFrais : [1, 4];
  const prochFrais = () => { for (let k = 0; k < 8; k++) { const j = plus(auj(), k); if (joursFrais().includes(jw(j))) return j; } return auj(); };
  const cycleFrais = () => { const p = prochFrais(); for (let k = 1; k < 8; k++) if (joursFrais().includes(jw(plus(p, k)))) return k; return 7; };
  const estFrais = i => i.cycle ? i.cycle === 'frais' : delaiIng(i) <= 1; /* not set: fresh when the supplier delivers the next day */
  const choixFrais = () => `<fieldset class="jl"><legend>Produits frais chaque</legend>${NOMS_J.map((n, k) => `<label><input type="checkbox" data-jf="${k}"${joursFrais().includes(k) ? ' checked' : ''}> ${n}</label>`).join('')}</fieldset>`;
  const brancherJours = () => {
    $$('[data-jl]').forEach(c => { c.onchange = A().action(async () => { const f = c.closest('.jl'), b = f.dataset.jlB, v = [...f.querySelectorAll('[data-jl]')].filter(x => x.checked).map(x => +x.dataset.jl.split(':')[1]);
      if (!v.length) { c.checked = true; return A().dire('Gardez au moins un jour de livraison.', false); } G.d.reglages.joursLivr = { ...(G.d.reglages.joursLivr || {}), [b]: v }; await sauver('reglages'); rendre(); A().dire(`${BTQ[b]} livré : ${joursLivrTxt(b)}.`); }); });
    $$('[data-jf]').forEach(c => { c.onchange = A().action(async () => { const v = [...c.closest('.jl').querySelectorAll('[data-jf]')].filter(x => x.checked).map(x => +x.dataset.jf);
      if (!v.length) { c.checked = true; return A().dire('Gardez au moins un jour de commande de produits frais.', false); } G.d.reglages.joursFrais = v; await sauver('reglages'); rendre(); }); });
    $$('[data-cycle-max]').forEach(i => { i.onchange = A().action(async () => { G.d.reglages.cycleMax = Math.min(30, Math.max(1, Math.round(+i.value) || 3)); await sauver('reglages'); rendre(); A().dire(`Dish total time to live : ${cycleMax()} jour(s), cuisine centrale + boutique.`); }); });
    $$('[data-cyc]').forEach(s => { s.onchange = A().action(async () => { const i = ing(s.dataset.cyc); if (!i) return; i.cycle = s.value; await sauver('ingredients'); rendre(); }); }); };
  const txtPlafond = x => x.plafond ? `<small class="pl-dlc" title="Jours à la cuisine centrale + jours en boutique ≤ dish total time to live">⏱ time to live ${nb(x.garde, 0)} j${consJ(x.r) < cycleMax() ? ' (le plat se garde ' + nb(x.garde, 0) + ' j)' : ''} : ${x.lieux.filter(l => l.capDlc).map(l => `${BTQ[l.b].split(' ')[0]} max ${nb(l.jMax, 0)} j`).concat(x.capC ? [`central ${nb(x.jC, 0)} j`] : []).join(', ')}</small>` : '';
  const reaprov = () => reaprovTous().filter(x => x.vend || x.lieux.some(l => (l.s.q || 0) > 0)).sort((a, b) => a.jmin - b.jmin);
  /* ingredients available for new production: central stock + orders on their way − what the other planned production will use */
  const dispoIngredients = sauf => { const d = {}; for (const i of G.d.ingredients) d[i.id] = centrale(i);
    for (const c of G.d.commandes) if (c.statut === 'envoyee' || c.statut === 'panier') for (const [id, q] of c.lignes) d[id] = (d[id] || 0) + q;
    const res = {}; for (const B of G.d.besoins.filter(x => x.jour >= auj())) { const faits = new Set(G.d.lots.filter(l => l.jour === B.jour && l.statut !== 'perdu').map(l => l.recette)); for (const [rid, q] of B.lignes) if (!sauf.includes(rid) && !faits.has(rid)) res[rid] = (res[rid] || 0) + q; }
    for (const [id, q] of Object.entries(besoins(res))) d[id] = (d[id] || 0) - q; return d; };
  const totalCmd = c => c.lignes.reduce((t, [id, q]) => t + (ing(id) ? q * prixU(ing(id)) : 0), 0);
  /* ingredient lines of a batch: need, central stock, on their way, held for other planned production, to order (supplier pack) */
  const lignesCmd = (prod, sauf) => { const dispo = dispoIngredients(sauf), route = {};
    for (const c of G.d.commandes) if (c.statut === 'envoyee' || c.statut === 'panier') for (const [id, q] of c.lignes) route[id] = (route[id] || 0) + q;
    return Object.entries(besoins(prod)).map(([id, q]) => { const i = ing(id); if (!i) return null; const st = centrale(i), rt = route[id] || 0, d = dispo[id] || 0, manque = q - d;
      return { id, i, q, st, rt, res: Math.max(0, st + rt - d), cmd: manque > 1e-9 ? arrondiLot(manque, i) : 0 }; }).filter(Boolean)
      .sort((a, b) => (b.cmd > 0) - (a.cmd > 0) || (a.i.fournisseur || '').localeCompare(b.i.fournisseur || '') || a.i.nom.localeCompare(b.i.nom)); };
  /* move q portions of a dish from the central dish stock to a point (oldest use-by first): the moved part becomes a lot
     dated the delivery day, sent to that point, so the shop's shelf stock counts it */
  const transferer = (r, pid, q, jour) => { let reste = q; const L = G.d.lots.filter(l => l.recette === r.id && l.statut === 'produit' && (!l.dlc || l.dlc >= auj())).sort((a, b) => (a.dlc || '').localeCompare(b.dlc || ''));
    for (const l of L) { if (reste <= 0) break; const dispo = Math.max(0, (l.qte || 0) - (l.envois || []).reduce((t, e) => t + e[1], 0)), t = Math.min(dispo, reste); if (t <= 0) continue;
      reste -= t;
      /* the whole rest of the lot goes: send the lot itself (a lot of 0 portions is not valid) */
      if (t >= dispo - 1e-9) { l.envois = [...(l.envois || []), [pid, t]]; l.statut = 'envoye'; l.jourEnvoi = jour; continue; }
      l.qte = Math.round((l.qte - t) * 1000) / 1000;
      G.d.lots.push({ id: nouvelId('t' + jour.slice(2).replace(/-/g, '') + '-' + r.id), recette: r.id, qte: t, jour, dlc: l.dlc, operateur: l.operateur || '', envois: [[pid, t]], statut: 'envoye', note: ('Depuis le stock central (lot ' + l.id.toUpperCase() + ')').slice(0, 200) }); }
    return q - reste; };
  /* deliver a dish to a store from the central dish stock: up to the store's threshold + cover until its next delivery */
  const livrerBoutique = async (rid, b) => { const x = reaprovTous().find(y => y.r.id === rid); if (!x) return; const l = x.lieux.find(y => y.b === b), pts = pointsActifs(), p = pts.find(q => q.boutique === b && q.type === 'bistro') || pts.find(q => q.boutique === b);
    if (!p) return A().dire(`Aucun point actif pour ${BTQ[b]} (Atelier › autres outils › points de distribution).`, false);
    if (!(x.pret > 0)) return A().dire(`Stock central de ${x.r.nom} vide : cliquez « Produire » (cuisine centrale) ; les ingrédients sont commandés selon sa fiche × portions.`, false);
    const cible = Math.max(0, Math.ceil(l.max - (l.s.q || 0) - 1e-9)), n = Math.min(x.pret, cible);
    if (!n) return A().dire(`${BTQ[b]} a assez de ${x.r.nom} : ${l.s.q ?? 0} en rayon pour un maximum de ${l.max} (se garde ${x.garde} j).`);
    if (!confirm(`Livrer ${n} portion(s) de ${x.r.nom} à ${BTQ[b]} depuis le stock central (${x.pret} prête(s)) ?`)) return;
    const fait = transferer(x.r, p.id, n, auj()); await sauver('lots'); rendre(); A().dire(`${fait} portion(s) de ${x.r.nom} livrée(s) à ${BTQ[b]}. Stock central : ${x.pret - fait} portion(s).`); };
  const commander = async rids => { const R = reaprovTous().filter(x => rids.includes(x.r.id) && (x.produire > 0 || x.total > 0));
    if (!R.length) return A().dire('Rien à commander : le stock des boutiques couvre les ventes prévues.');
    const dem = plus(auj(), 1), pts = pointsActifs();
    /* 1. tomorrow's production per location (needs per point); ready portions go first to the most urgent location */
    const ligneB = (dest, rid, n) => { let B = G.d.besoins.find(y => y.jour === dem && y.dest === dest); if (!B) { B = { id: ('b' + dem.replace(/-/g, '') + '-' + dest).slice(0, 40), jour: dem, dest, lignes: [] }; G.d.besoins.push(B); }
      B.lignes = B.lignes.filter(([k]) => k !== rid); if (n > 0) B.lignes.push([rid, n]); };
    for (const x of R) { let pret = x.pret, pourBoutiques = 0; const L = x.lieux.slice().sort((a, b) => (a.jours ?? 0) - (b.jours ?? 0));
      for (const l of L) { const p = pts.find(q => q.boutique === l.b && q.type === 'bistro') || pts.find(q => q.boutique === l.b); if (!p) continue;
        const pris = transferer(x.r, p.id, Math.min(pret, l.besoin), dem); pret -= pris; const n = l.besoin - pris; pourBoutiques += n; ligneB(p.id, x.r.id, n); }
      ligneB('central', x.r.id, Math.max(0, x.produire - pourBoutiques)); }
    /* 2. every ingredient of these portions, against what is available, rounded to the supplier's pack, one order per supplier */
    const rows = lignesCmd(Object.fromEntries(R.filter(x => x.produire > 0).map(x => [x.r.id, x.produire])), rids), parF = {};
    for (const x of rows) if (x.cmd > 0) (parF[x.i.fournisseur || ''] = parF[x.i.fournisseur || ''] || []).push([x.id, x.cmd]);
    const src = R.map(x => `${x.r.nom} ${x.produire}`).join(', ').slice(0, 200), nouvelles = Object.entries(parF).map(([f, lignes]) => ({ id: uid('cmd'), jour: auj(), fournisseur: f, lignes, statut: 'panier', recue: '', source: src }));
    G.d.commandes.push(...nouvelles); await sauver('lots', 'besoins', 'commandes');
    /* then show the order page of this batch: dishes, every ingredient, the supplier orders created */
    G.vueCmd = { nouveau: true, plats: R.map(x => ({ r: x.r, n: x.produire, F: x.F, lieux: x.lieux.map(l => [l.b, l.besoin]), pret: x.pret })), rows, cmds: nouvelles.map(c => c.id) };
    rendre(); setTimeout(() => scrollTo({ top: 0, behavior: 'instant' }), 0);
    A().dire(`Production de demain planifiée : ${R.map(x => `${x.r.nom} ${x.produire} portions`).join(' · ')} (section 5). ${nouvelles.length ? `${nouvelles.length} commande(s) fournisseur dans le panier, à confirmer par l’administrateur : ${nouvelles.map(c => `${c.fournisseur || 'sans fournisseur'} ${eur(totalCmd(c))}`).join(', ')}.` : 'Le stock central couvre tous les ingrédients : aucune commande nécessaire.'}`); };
  const puce = (j, H) => j == null ? '<span class="pl-st"><span aria-hidden="true">?</span> à compter</span>' : `<span class="pl-st ${j < 1 ? 'rouge' : j < H ? 'orange' : 'ok'}"><span aria-hidden="true">${j < H ? '!' : '✓'}</span> ${nb(j, 1)} j</span>`;
  const secReaprov = () => { if (!platsVisible()) return ''; const { menus, sel, choixM, lect } = modelePlats(), T = Object.fromEntries(reaprovTous().map(x => [x.r.id, x])), cpt = !!G.compter;
    const ligne = x => `<tr data-pl="${x.r.id}"><td><button type="button" class="lien pl-nom" data-pl-voir="${x.r.id}">${esc(x.r.nom)}</button> ${badgeAbc(x.r)}<small>se garde ${nb(x.garde, 0)} j · fournée de ${nb(x.N, 0)}</small>${txtPlafond(x)}</td>
      ${x.lieux.map(l => `<td>${cpt ? `<input type="number" min="0" max="100000" step="1" data-cpt="${x.r.id}:${l.b}" value="${l.s.q ?? ''}" aria-label="${esc(x.r.nom)} : portions à ${BTQ[l.b]}">` : `<b>${l.s.q == null ? '?' : nb(l.s.q, 0)}</b> portion(s) ${puce(l.jours, x.H)}<small>${nb(l.moy, 1)} vendus / jour · ${esc(l.s.src)}${l.moy > 0 ? (l.min && l.s.q != null && l.s.q < l.min ? ` · <b class="down">sous le mini (${nb(l.min, 0)})</b> · maxi ${nb(l.max, 0)}` : ` · mini ${nb(l.min, 0)} · maxi ${nb(l.max, 0)}`) : ''}${l.rupture && !l.urgence ? ` · <b class="down">rupture avant la livraison du ${frc(l.pl)}</b>` : ''}</small>`}</td>`).join('')}
      <td><b>${nb(x.pret, 0)}</b>${x.minC ? `<small class="${x.pret < x.minC ? 'down' : ''}">min ${nb(x.minC, 0)}</small>` : ''}</td><td>${x.produire > 0 ? `<b>${nb(x.produire, 0)}</b> portions<small>${x.lieux.map(l => `${BTQ[l.b].split(' ')[0]} ${nb(l.besoin, 0)}${l.urgence ? ' (livraison urgente : rupture avant le ' + frc(l.pl) + ')' : l.jourLivr ? '' : ' (livraison le ' + frc(l.pl) + ')'}`).join(' + ')}${x.pret ? ` − prêt ${nb(x.pret, 0)}` : ''} · ${x.F} fournée(s)</small>` : '<span class="ok">✓ couvert</span>'}${x.planifie > 0 ? `<small class="up">✓ planifié pour demain : ${nb(x.planifie, 0)} portions</small>` : ''}</td>
      <td>${x.aFaire ? `<button type="button" class="btn" data-cmd="${x.r.id}">Commander</button>` : ''}${x.planifie > 0 ? `<button type="button" class="${x.aFaire ? 'lien' : 'btn'}" data-cmd-voir="${x.r.id}">Voir la commande</button>${x.aFaire ? '' : `<button type="button" class="lien" data-cmd="${x.r.id}">Recalculer</button>`}` : ''}</td></tr>`;
    const sans = (d, gi, di) => `<tr class="pl-sans"><td><b>${esc(d.nom)}</b><small>pas encore de fiche ingrédients</small></td><td colspan="5"><button type="button" class="lien" data-pl-creer="${gi}:${di}">Créer sa fiche${FICHES()[norm(d.nom)] ? ' (fiche de base MamaBoon)' : ''}</button></td></tr>`;
    const lignes = choixM ? (choixM.mn.groupes || []).map((g, gi) => `<tr class="pl-rub"><th colspan="6">${esc(g.titre)} <small>${(g.plats || []).length} plat(s)</small></th></tr>${(g.plats || []).map((d, di) => { const r = recDuPlat(d.nom, lect); return r && T[r.id] ? ligne(T[r.id]) : sans(d, gi, di); }).join('')}`).join('')
      : reaprov().map(ligne).join('') || '<tr><td colspan="6">Aucun plat vendu ni en stock.</td></tr>';
    const aCmd = (choixM ? [...new Set((choixM.mn.groupes || []).flatMap(g => (g.plats || []).map(d => recDuPlat(d.nom, lect)?.id)).filter(Boolean))].map(id => T[id]) : reaprov()).filter(x => x && x.aFaire);
    return `<section class="carte at-s" id="plats"><div class="g-tete"><h2>1 · Stock des plats et réassort</h2><div class="rang">
        <label>Menu <select id="pl-menu"><option value="tous"${sel === 'tous' ? ' selected' : ''}>Tous les plats vendus</option>${menus.map(m => `<option value="${esc(m.mn.id)}"${sel === m.mn.id ? ' selected' : ''}>${esc(m.mn.titre)}</option>`).join('')}</select></label>
        <label>Couvrir <input id="pl-h" type="number" min="1" max="14" step="1" value="${couvJ()}"> jour(s)</label><label>Marge <input id="pl-marge" type="number" min="0" max="50" step="1" value="${nb(margePl() * 100, 0)}"> %</label>${stockMinVisible() ? `${Object.keys(BTQ).map(b => `<label>Seuil ${BTQ[b].split(' ')[0]} <input data-seuil="${b}" type="number" min="1" max="30" step="1" value="${seuilB(b)}" aria-label="Seuil ${BTQ[b]} en jours de ventes"> j</label>`).join('')}<label>Stock central <input id="pl-central" type="number" min="1" max="30" step="1" value="${joursCentral()}"> j</label>` : ''}</div></div>
      ${choixLivr()}
      ${platsActif() ? '' : '<p class="v-demo">Aperçu : cette vue est désactivée pour les utilisateurs ; visible ici avec <code>?apercu=plats</code>.</p>'}
      <p class="aide">Portions en rayon par boutique et jours restants. « À produire » = ventes prévues + ${nb(margePl() * 100, 0)} %${minPl() ? ` + seuil (${seuilTxt()} de ventes)` : ''} − ce qui reste ; la cuisine centrale livre depuis son stock de plats et produit pour garder ${joursCentral()} j des deux boutiques. « Commander » planifie demain et met les ingrédients dans le panier. Détail : « La formule ».</p>
      <div class="rang">${aCmd.length ? `<button type="button" class="btn vert" id="pl-tout">Tout commander (${aCmd.length} plat(s), ${nb(aCmd.reduce((t, x) => t + x.produire, 0), 0)} portions)</button>` : '<span class="ok">✓ Tous les plats sont couverts.</span>'}${cpt ? '<button type="button" class="btn" id="pl-cpt-ok">Enregistrer le comptage</button><button type="button" class="lien" id="pl-compter">Annuler</button>' : '<button type="button" id="pl-compter">Compter les plats en rayon</button>'}</div>
      <div class="v-defile"><table class="v-tab pl-tab"><thead><tr><th>Plat</th>${Object.keys(BTQ).map(b => `<th>${BTQ[b]}<small>livré ${joursLivrTxt(b)} · prochaine ${prochLivr(b) === plus(auj(), 1) ? 'demain' : 'le ' + frc(prochLivr(b))}</small></th>`).join('')}<th>Stock central</th><th>À produire</th><th></th></tr></thead><tbody>${lignes}</tbody></table></div>
      <details class="pl-formule"><summary>La formule</summary><ul>
        <li><b>En rayon</b> = dernier comptage du soir + portions livrées par l’atelier depuis − portions vendues depuis − pertes. Sans comptage : livré − vendu. « Compter les plats en rayon » remet les compteurs à jour.</li>
        <li><b>Jours restants</b> = portions en rayon ÷ ventes moyennes par jour de la boutique (4 dernières semaines, ou votre estimation).</li>
        <li><b>Besoin d’une boutique</b> = ventes prévues de demain sur ${couvJ()} jour(s) (moins si le plat se garde moins longtemps) × (1 + ${nb(margePl() * 100, 0)} %)${minPl() ? ` + seuil de la boutique (${seuilTxt()} de ses ventes moyennes, dernier mois)` : ''} − portions qui resteront ce soir (en rayon − ventes encore prévues aujourd’hui).</li>
        <li><b>Jours de livraison fixes</b> : ${Object.keys(BTQ).map(b => `${BTQ[b]} ${joursLivrTxt(b)} (${joursLivr(b).length} par semaine)`).join(', ')}. Une livraison remonte chaque plat à son <b>maxi</b>. Entre deux livraisons, dès qu’un plat passe <b>sous sa zone de sécurité</b> (mini), la cuisine centrale le livre si elle en a en stock.</li>
        <li><b>Mini et maxi par plat</b> : mini = seuil de la boutique (${seuilTxt()} de ses ventes) ; maxi = ventes prévues sur seuil + jours jusqu’à la livraison suivante, + ${nb(margePl() * 100, 0)} %. Jours à la cuisine centrale + jours en boutique ≤ <b>dish total time to live</b> (${cycleMax()} j, ou moins si le plat se garde moins longtemps) (⏱).</li>
        <li><b>A, B, C</b> : A = plats qui font 80 % du chiffre (4 dernières semaines), B = 15 % suivants, C = le reste : les A se surveillent chaque jour, les C peu vendus sont listés dans la revue du lundi (Boon OS).</li>
        <li><b>À produire</b> = somme des boutiques − portions déjà prêtes à l’atelier (envoyées d’abord à la boutique la plus urgente).</li>
        <li><b>Commander</b> : ingrédients des portions à produire (préparations comprises, rendement compris) − stock central − commandes déjà en route + ce que la production déjà prévue va utiliser, arrondi au lot du fournisseur ; une commande par fournisseur.</li></ul></details></section>`; };
  /* section 2: supplier orders on their way, received (stock + invoice) or cancelled */
  /* atelier stock floor: per ingredient, use per day = Σ dishes (both shops' sales per day, last 4 weeks) × ingredient per portion;
     minimum = J days of use; weekly order = use during the supplier's delay + 7 days + minimum − (stock + on its way), rounded to
     the pack: at each delivery the stock is back to minimum + 7 days, and just before the next one, at the minimum. */
  const delaiIng = i => { const f = G.d.fournisseurs.find(x => x.nom === i.fournisseur); return Math.max(1, i.delai || (f && f.delai) || 1); };
  const stockAtelierMin = () => memo('sam:' + joursAt(), () => { const J = joursAt(), parJ = {}, cf = cycleFrais();
    for (const r of G.d.recettes) { const n = Object.keys(BTQ).reduce((t, b) => t + moyJour(r, b), 0); if (n > 0) parJ[r.id] = n; }
    const u = besoins(parJ), route = {}; for (const c of G.d.commandes) if (c.statut === 'envoyee' || c.statut === 'panier') for (const [id, q] of c.lignes) route[id] = (route[id] || 0) + q;
    return Object.entries(u).map(([id, uj]) => { const i = ing(id); if (!i || !(uj > 0)) return null; const st = centrale(i), rt = route[id] || 0, d = delaiIng(i), M = uj * J, point = M + uj * d, dispo = st + rt, fr = estFrais(i), P = fr ? cf : 7;
      const brut = uj * (d + P) + M - dispo, q = brut > 1e-9 ? arrondiLot(brut, i) : 0, quand = dispo <= point ? 0 : Math.floor((dispo - point) / uj);
      return { id, i, uj, M, st, rt, d, fr, P, jours: st / uj, q, quand, etat: st < M ? 'rouge' : quand <= 0 ? 'orange' : 'ok' }; }).filter(Boolean)
      .sort((a, b) => a.quand - b.quand || a.jours - b.jours); });
  const blocStockAtelier = () => { if (!stockMinVisible()) return ''; const L = stockAtelierMin(), parT = { sec: {}, frais: {} }; for (const x of L) if (x.q > 0) { const T = parT[x.fr ? 'frais' : 'sec']; (T[x.i.fournisseur || ''] = T[x.i.fournisseur || ''] || []).push(x); }
    const fJ = nom => (G.d.fournisseurs.find(f => f.nom === nom) || {}).jours || '', parF = { ...parT.sec }, sous = L.filter(x => x.etat === 'rouge').length, tot = T => eur(Object.values(T).flat().reduce((t, x) => t + x.q * prixU(x.i), 0));
    for (const [f, l] of Object.entries(parT.frais)) parF[f] = [...(parF[f] || []), ...l]; const aOrd = Object.keys(parF).length, nS = Object.keys(parT.sec).length, nF = Object.keys(parT.frais).length;
    return `<div class="at-min" id="at-min"><h3>Stock de l’atelier : minimum ${joursAt()} jours, deux cycles de commande</h3>
      <div class="rang"><label>Sec et surgelé : commande chaque <select id="at-cmd-jour">${JOURS_SEM.map((n, k) => `<option value="${k + 1}"${jourCmd() === k + 1 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><span class="aide">prochaine : ${prochCmd() === auj() ? '<b>aujourd’hui</b>' : frc(prochCmd())}</span>${choixFrais()}<span class="aide">prochaine commande de frais : ${prochFrais() === auj() ? '<b>aujourd’hui</b>' : frc(prochFrais())} (couvre ${cycleFrais()} j)</span><label>Minimum de l’atelier <input id="at-min-j" type="number" min="1" max="30" step="1" value="${joursAt()}"> jour(s) de ventes</label></div>
      <div class="rang">${nS ? `<button type="button" class="btn vert" data-at-cyc="sec">Commande sec et surgelé (${nS} fournisseur(s), ${tot(parT.sec)} HT)</button>` : '<span class="ok">✓ Sec et surgelé : rien à commander.</span>'}${nF ? `<button type="button" class="btn vert" data-at-cyc="frais">Commande produits frais (${nF} fournisseur(s), ${tot(parT.frais)} HT)</button>` : '<span class="ok">✓ Produits frais : rien à commander.</span>'}${nS && nF ? `<button type="button" class="lien" id="at-min-cmd">Tout commander</button>` : ''}</div>
      ${stockMinActif() ? '' : '<p class="v-demo">Aperçu : minimums désactivés pour les utilisateurs ; visibles ici avec <code>?apercu=stockmin</code> jusqu’à ce que vous cochiez la case ci-dessous.</p>'}
      <p class="aide">Utilisation par jour = ventes moyennes par jour des 4 dernières semaines (Sophia + Antibes) × ingrédients de la fiche de chaque plat. Minimum = ${joursAt()} jours d’utilisation. Quantité = utilisation pendant le délai du fournisseur + le cycle (<b>7 jours</b> pour le sec et le surgelé, <b>${cycleFrais()} jours</b> pour les produits frais, commandés ${joursFrais().map(k => JOURS_SEM[k]).join(' et ')}) + minimum − (stock + en route), arrondie au lot. Un ingrédient est « frais » quand son fournisseur livre le lendemain ; changez-le dans la colonne Cycle.${sous ? ` <b class="down">${sous} ingrédient(s) déjà sous le minimum.</b>` : ''}</p>
      ${L.length ? (() => { const agir = x => x.q > 0 || x.etat !== 'ok' || x.quand < 7, A1 = L.filter(agir), A2 = L.filter(x => !agir(x));
        const tab = l => `<div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Cycle</th><th>Par jour</th><th>Minimum</th><th>Stock atelier</th><th>En route</th><th>Délai</th><th>Seuil atteint</th><th>Quantité à commander</th></tr></thead><tbody>${l.map(x => `<tr class="${x.etat === 'rouge' && !x.rt ? 'g-manque' : ''}"><td>${esc(x.i.nom)}<small>${esc(x.i.fournisseur || 'sans fournisseur')}</small></td><td><select data-cyc="${x.id}" aria-label="Cycle de ${esc(x.i.nom)}"><option value=""${!x.i.cycle ? ' selected' : ''}>auto (${x.fr ? 'frais' : 'sec'})</option><option value="sec"${x.i.cycle === 'sec' ? ' selected' : ''}>sec, surgelé</option><option value="frais"${x.i.cycle === 'frais' ? ' selected' : ''}>frais</option></select></td><td>${qte(x.uj, x.i.unite)}</td><td>${qte(x.M, x.i.unite)}</td><td><b>${qte(x.st, x.i.unite)}</b><small>${nb(x.jours, 1)} j</small></td><td>${x.rt ? qte(x.rt, x.i.unite) : '–'}</td><td>${nb(x.d, 0)} j</td>
          <td><span class="pl-st ${x.etat === 'rouge' && x.rt && !x.q ? 'orange' : x.etat}"><span aria-hidden="true">${x.etat === 'ok' ? '✓' : '!'}</span> ${x.etat === 'rouge' ? (x.rt && !x.q ? 'sous le minimum · commande en route' : 'sous le minimum') : x.quand <= 0 ? 'cette semaine' : x.quand < 7 ? 'le ' + frc(plus(auj(), x.quand)) : 'dans ' + nb(x.quand, 0) + ' j'}</span></td><td>${x.q > 0 ? `<b>${qte(x.q, x.i.unite)}</b> · ${eur(x.q * prixU(x.i))}` : '–'}</td></tr>`).join('')}</tbody></table></div>`;
        return `${A1.length ? tab(A1) : '<p class="ok">✓ Aucun ingrédient à commander dans les 7 prochains jours.</p>'}${A2.length ? `<details class="at-plie"><summary>Tous les autres ingrédients (${A2.length}) · couverts plus de 7 jours</summary>${tab(A2)}</details>` : ''}`; })() : '<p class="aide">Pas encore de ventes ni de fiches ingrédients pour calculer le minimum.</p>'}
      ${aOrd ? `<ul class="at-l">${Object.entries(parF).map(([f, l]) => `<li><b>${esc(f || 'Sans fournisseur')}</b> · ${l.length} ingrédient(s) · ${eur(l.reduce((t, x) => t + x.q * prixU(x.i), 0))} HT<small>${fJ(f) ? 'livre : ' + esc(fJ(f)) + ' · ' : ''}délai ${nb(Math.max(...l.map(x => x.d)), 0)} j</small></li>`).join('')}</ul>` : ''}
      <label class="pl-on"><input type="checkbox" id="at-min-on"${stockMinActif() ? ' checked' : ''}> Activer les minimums pour tous (boutiques : ${nb(G.d.reglages.joursBoutique ?? 3, 0)} jours de ventes de chaque plat, atelier : ${joursAt()} jours, sur les ventes du dernier mois)</label></div>`; };
  /* ORDER BASKET (owner, 3 Dec 2026): every supplier order lands in the basket; only an admin confirms it (the server checks),
     choosing how it is paid. Card = the supplier's own payment page (its link in Stock › Fournisseurs): the shop's payment
     gateway collects money from customers into the shop's account, so it cannot pay a supplier. */
  const estAdmin = () => ((((A().etat && A().etat()) || {}).moi) || { role: 'admin' }).role === 'admin';
  const PAIE = { carte: 'Carte (page de paiement du fournisseur)', virement: 'Virement', livraison: 'À la livraison' };
  const fournDe = c => G.d.fournisseurs.find(x => x.nom === c.fournisseur) || {};
  /* payment chosen in the basket, kept while the page redraws (until confirmed); default: card when the supplier has a payment link */
  const modePaie = c => ((G.paMode || {})[c.id]) || (fournDe(c).lienPaiement ? 'carte' : 'virement');
  const lignesTab = c => `<table class="v-tab"><tbody>${c.lignes.map(([id, q]) => { const i = ing(id); return `<tr><td>${esc(i ? i.nom : id)}</td><td><b>${i ? qte(q, i.unite) : nb(q, 2)}</b></td><td>${i ? eur(q * prixU(i)) : ''}</td></tr>`; }).join('')}</tbody></table>`;
  const panierCarte = vide => { if (!platsVisible()) return ''; const P = G.d.commandes.filter(c => c.statut === 'panier');
    if (!P.length) return vide ? `<section class="carte g-panier g-panier-vide" id="g-panier"><h3>🧺 Panier : commandes fournisseurs à confirmer (0)</h3><p class="aide">Panier vide. « Commander » (section 1) et « Créer les commandes de la semaine » y mettent les commandes fournisseurs ; un administrateur les confirme ici.</p></section>` : ''; const adm = estAdmin(), tot = P.reduce((t, c) => t + totalCmd(c), 0);
    return `<section class="carte g-panier" id="g-panier"><h3>🧺 Panier : commandes fournisseurs à confirmer (${P.length})</h3>
      <p class="aide">${adm ? 'Vérifiez chaque commande, choisissez le paiement et confirmez : elle passe dans « Commandes en cours » (Atelier, section 2), prête à être imprimée ou envoyée au fournisseur.' : 'Ces commandes attendent la confirmation d’un administrateur : seul un administrateur peut les confirmer et les payer.'} Total ${eur(tot)} HT.</p>
      ${P.map(c => { const f = fournDe(c); return `<details class="g-cmd" open data-pa="${c.id}"><summary><b>${esc(c.fournisseur || 'Sans fournisseur')}</b><span>${eur(totalCmd(c))} HT · ajoutée le ${fr(c.jour)}</span></summary><p class="aide">Pour : ${esc(c.source)}</p>${lignesTab(c)}
        <div class="rang">${adm ? `<label>Paiement <select data-pa-mode="${c.id}">${Object.entries(PAIE).map(([k, v]) => `<option value="${k}"${modePaie(c) === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label><button type="button" class="btn vert" data-pa-ok="${c.id}">Confirmer la commande</button>` : '<span class="pl-st orange"><span aria-hidden="true">!</span> à confirmer par l’administrateur</span>'}<button type="button" class="lien" data-pa-x="${c.id}">Retirer du panier</button></div></details>`; }).join('')}
      ${adm && P.length > 1 ? `<div class="rang"><button type="button" class="btn vert" id="pa-tout">Tout confirmer (${P.length} commandes, ${eur(tot)} HT)</button></div>` : ''}</section>`; };
  const payeDepense = c => { const d = G.d.depenses.find(x => !x.paye && x.libelle === 'Commande ' + (c.fournisseur || 'sans fournisseur') && x.date === c.recue && Math.abs(x.ht - Math.round(totalCmd(c) * 100) / 100) < 0.01); if (d) d.paye = true; return !!d; };
  const brancherPanier = () => { const moiNom = () => String((((A().etat && A().etat()) || {}).moi || {}).nom || 'admin').slice(0, 30);
    $$('[data-pa-mode]').forEach(s => { s.onchange = () => { (G.paMode = G.paMode || {})[s.dataset.paMode] = s.value; $$(`[data-pa-mode="${s.dataset.paMode}"]`).forEach(o => { o.value = s.value; }); }; });
    const confirmer = (c, mode) => { c.statut = 'envoyee'; c.confirme = auj(); c.par = moiNom(); c.paiement = PAIE[mode] ? mode : 'virement'; };
    $$('[data-pa-ok]').forEach(b => { b.onclick = A().action(async () => { const c = G.d.commandes.find(x => x.id === b.dataset.paOk); if (!c) return; const s = $(`[data-pa-mode="${c.id}"]`);
      confirmer(c, s ? s.value : ''); await sauver('commandes'); rendre(); A().dire(`Commande ${c.fournisseur || ''} confirmée (${PAIE[c.paiement]}) : elle est dans « Commandes en cours », à imprimer ou envoyer au fournisseur.`); }); });
    if ($('#pa-tout')) $('#pa-tout').onclick = A().action(async () => { const P = G.d.commandes.filter(c => c.statut === 'panier'); if (!confirm(`Confirmer les ${P.length} commandes du panier (${eur(P.reduce((t, c) => t + totalCmd(c), 0))} HT) ?`)) return;
      for (const c of P) { const s = $(`[data-pa-mode="${c.id}"]`); confirmer(c, s ? s.value : ''); } await sauver('commandes'); rendre(); A().dire(`${P.length} commande(s) confirmée(s).`); });
    $$('[data-pa-x]').forEach(b => { b.onclick = A().action(async () => { if (!confirm('Retirer cette commande du panier ?')) return; G.d.commandes = G.d.commandes.filter(x => !(x.id === b.dataset.paX && x.statut === 'panier')); await sauver('commandes'); rendre(); }); });
    $$('[data-pa-paye]').forEach(b => { b.onclick = A().action(async () => { const c = G.d.commandes.find(x => x.id === b.dataset.paPaye); if (!c || !confirm(`Le paiement de ${eur(totalCmd(c))} HT à ${c.fournisseur || 'ce fournisseur'} est-il fait ?`)) return;
      c.paye = auj(); const dep = c.statut === 'recue' && payeDepense(c); await sauver(...(dep ? ['commandes', 'depenses'] : ['commandes'])); rendre(); A().dire('Commande marquée payée' + (dep ? ', facture réglée dans la comptabilité.' : '.')); }); }); };
  const secCommandes = (v6 = false) => { if (!platsVisible()) return ''; const L = G.d.commandes.filter(c => c.statut === 'envoyee').sort((a, b) => b.jour.localeCompare(a.jour)), H = G.d.commandes.filter(c => c.statut === 'recue' || c.statut === 'annulee').sort((a, b) => (b.recue || b.jour).localeCompare(a.recue || a.jour)).slice(0, 8), adm = estAdmin();
    const delai = c => Math.max(0, ...c.lignes.map(([id]) => (ing(id) || {}).delai || 0));
    const paie = c => { const f = fournDe(c), lien = /^https:\/\//.test(f.lienPaiement || '') ? f.lienPaiement : '';
      if (c.paye) return `<span class="pl-st ok"><span aria-hidden="true">✓</span> payée le ${fr(c.paye)}</span>`;
      if (!c.paiement) return '';
      return `<span class="pl-st orange"><span aria-hidden="true">€</span> à payer : ${esc(PAIE[c.paiement])}</span>${adm ? `${c.paiement === 'carte' ? (lien ? `<a class="btn" href="${esc(lien)}" target="_blank" rel="noopener noreferrer">Payer par carte chez ${esc(c.fournisseur || 'le fournisseur')}</a>` : '<small class="down">Ajoutez le lien de paiement du fournisseur dans Stock › Fournisseurs.</small>') : ''}<button type="button" class="lien" data-pa-paye="${c.id}">Marquer payée</button>` : ''}`; };
    return `<section class="carte at-s" id="at-cmd"><h2>${v6 ? 'Commandes fournisseurs en route' : '2 · Commandes fournisseurs' + (stockMinVisible() ? ' et stock de l’atelier' : '')}</h2>${v6 ? '' : panierCarte(true) + blocStockAtelier()}<h3>Commandes confirmées en cours</h3>
      ${L.length ? L.map(c => `<details class="g-cmd" open><summary><b>${esc(c.fournisseur || 'Sans fournisseur')}</b><span>${eur(totalCmd(c))} HT · ${c.confirme ? `confirmée le ${fr(c.confirme)}${c.par ? ' par ' + esc(c.par) : ''}` : 'commandée le ' + fr(c.jour)} · livraison prévue le ${frc(plus(c.confirme || c.jour, delai(c)))}</span></summary>
        <p class="aide">Pour : ${esc(c.source)}</p>${lignesTab(c)}
        <div class="rang">${paie(c)}</div>
        <div class="rang"><button type="button" data-co-print="${c.id}">Imprimer / envoyer</button><button type="button" class="btn vert" data-co-recu="${c.id}">Reçue : ajouter au stock de l’atelier</button>${adm ? `<button type="button" class="lien" data-co-x="${c.id}">Annuler</button>` : ''}</div></details>`).join('') : '<p class="ok">✓ Aucune commande confirmée en cours.</p>'}
      ${H.length ? `<details><summary>Dernières commandes reçues ou annulées</summary><ul class="at-l">${H.map(c => `<li><b>${esc(c.fournisseur || 'Sans fournisseur')}</b> · ${eur(totalCmd(c))} HT<small>${c.statut === 'recue' ? 'reçue le ' + fr(c.recue) : 'annulée'} · commandée le ${fr(c.jour)}${c.paye ? ' · payée le ' + fr(c.paye) : c.paiement ? ' · à payer' : ''}</small>${c.statut === 'recue' && !c.paye && c.paiement && adm ? ` <button type="button" class="lien" data-pa-paye="${c.id}">Marquer payée</button>` : ''}</li>`).join('')}</ul></details>` : ''}</section>`; };
  /* current stock against the minimums (owner, 3 Dec 2026: "the current inventory status of it at the top of the atelier page"):
     each shop's dishes (portions on the shelf vs minimum = 3 days of that shop's sales) and the central kitchen's ingredients
     (stock vs minimum = 3 days of use by all dishes), from last month's sales */
  const etatMinimums = () => { if (!stockMinVisible()) return ''; const T = reaprov(), A2 = stockAtelierMin(), sousA = A2.filter(x => x.st < x.M), sousC = T.filter(x => x.minC && x.pret < x.minC);
    const etat = (q, m) => q == null ? '<span class="pl-st"><span aria-hidden="true">?</span> à compter</span>' : !m ? '<span class="pl-st ok"><span aria-hidden="true">✓</span> pas de vente</span>' : q < m ? `<span class="pl-st rouge" title="sous le minimum"><span aria-hidden="true">!</span> −${nb(m - q, 0)}</span>` : `<span class="pl-st ok" title="au-dessus du minimum"><span aria-hidden="true">✓</span> ok</span>`;
    const boutique = b => { const L = T.map(x => ({ x, l: x.lieux.find(y => y.b === b) })).filter(o => o.l.moy > 0 || (o.l.s.q || 0) > 0), sous = L.filter(o => o.l.s.q != null && o.l.min && o.l.s.q < o.l.min);
      return `<article class="at-b"><h3>${BTQ[b]}</h3><p class="${sous.length ? 'down' : 'ok'}"><b>${sous.length ? `${sous.length} plat(s) sous le minimum` : '✓ Tous les plats au-dessus du minimum'}</b> <small>sur ${L.length} plat(s) · seuil ${seuilB(b)} j de ventes</small></p>
        <table class="v-tab"><thead><tr><th>Plat</th><th>En rayon</th><th>Minimum</th><th>État</th></tr></thead><tbody>${L.map(({ x, l }) => `<tr class="${l.s.q != null && l.min && l.s.q < l.min ? 'g-manque' : ''}"><td><button type="button" class="lien" data-livrer="${x.r.id}:${b}" title="Livrer depuis le stock central">🚚 ${esc(x.r.nom)}</button></td><td><b>${l.s.q == null ? '?' : nb(l.s.q, 0)}</b></td><td>${l.min ? nb(l.min, 0) : '–'}</td><td>${etat(l.s.q, l.min)}</td></tr>`).join('') || '<tr><td colspan="4">Aucun plat vendu.</td></tr>'}</tbody></table></article>`; };
    return `<section class="carte at-s" id="at-min-etat"><h2>Stock actuel par rapport au minimum</h2><p class="aide">Seuils = ${seuilTxt()} de ventes de chaque plat dans chaque boutique (la cuisine centrale les réapprovisionne depuis son stock de plats, qui garde ${joursCentral()} j des deux boutiques), et ${nb(joursAt(), 0)} jours d’ingrédients à la cuisine centrale (Sophia, qui produit pour les deux boutiques), calculés sur les ventes du dernier mois.</p>
      <div class="at-btq">${Object.keys(BTQ).map(boutique).join('')}
      <article class="at-b"><h3>Cuisine centrale (Sophia) · plats prêts</h3><p class="${sousC.length ? 'down' : 'ok'}"><b>${sousC.length ? `${sousC.length} plat(s) sous ${joursCentral()} jours` : `✓ Tous les plats au-dessus de ${joursCentral()} jours`}</b> <small>stock prêt à livrer · minimum = ${joursCentral()} j de ventes des deux boutiques</small></p>
        <table class="v-tab"><thead><tr><th>Plat</th><th>Prêts</th><th>Minimum</th><th>État</th></tr></thead><tbody>${T.map(x => `<tr class="${x.minC && x.pret < x.minC ? 'g-manque' : ''}"><td>${esc(x.r.nom)}</td><td><b>${nb(x.pret, 0)}</b></td><td>${x.minC ? nb(x.minC, 0) : '–'}</td><td>${!x.minC ? '–' : x.pret >= x.minC ? '<span class="pl-st ok"><span aria-hidden="true">✓</span> ok</span>' : x.produire > x.planifie ? `<button type="button" class="btn" data-cprod="${x.r.id}" title="Commande les ingrédients selon la fiche du plat × portions">Produire ${nb(x.produire - x.planifie, 0)}</button>` : `<span class="pl-st ok"><span aria-hidden="true">✓</span> ${nb(x.planifie, 0)} demain</span>`}</td></tr>`).join('') || '<tr><td colspan="4">Aucun plat vendu.</td></tr>'}</tbody></table>
        <p class="aide">« Produire » planifie la fournée et met au panier les ingrédients de la fiche du plat × portions. Ingrédients de la cuisine : ${sousA.length ? `<b class="down">${sousA.length} sous le minimum</b>` : 'tous au-dessus du minimum'}, détail en <a href="#at-cmd" data-at-va="at-cmd">section 2</a>.</p></article></div>${uiAt() === 'v1' ? blocReceptions() : ''}</section>`; };
  /* "Aujourd'hui" (owner: "make the atelier simpler"): the four things to act on, each opening its section */
  const resumeAtelier = () => { const aF = reaprov().filter(x => x.aFaire), P = G.d.commandes.filter(c => c.statut === 'panier'), R = G.d.commandes.filter(c => c.statut === 'envoyee'), L = lotsAVendre();
    const nV = Object.values(L).reduce((t, l) => t + (l || []).length, 0) + G.d.ingredients.filter(i => centrale(i) > 0 && i.dlc && i.dlc <= plus(auj(), 2)).length, adm = estAdmin();
    const tuile = (id, n, titre, sous, ton) => `<a href="#${id}" data-at-va="${id}" class="at-tuile ${n ? ton : 'ok'}"><b>${nb(n, 0)}</b><span>${titre}</span><small>${n ? sous : '✓ rien à faire'}</small></a>`;
    return `<div class="at-res" aria-label="Aujourd’hui">
      ${tuile('plats', aF.length, 'plat(s) à produire', `${nb(aF.reduce((t, x) => t + x.produire, 0), 0)} portions · « Commander »`, 'rouge')}
      ${tuile(P.length ? 'g-panier' : 'at-cmd', P.length, 'commande(s) à confirmer', `${eur(P.reduce((t, c) => t + totalCmd(c), 0))} HT · ${adm ? 'à confirmer' : 'attend l’administrateur'}`, 'orange')}
      ${tuile('at-cmd', R.length, 'commande(s) à recevoir', `${R.filter(c => c.paiement && !c.paye).length} à payer · « Reçue » à la livraison`, 'jaune')}
      ${tuile('at-dlc', nV, 'à vendre vite', 'date limite proche', 'orange')}</div>`; };
  /* order page of a batch, opened by "Commander" (just created) or "Voir la commande" (planned dish, recomputed now) */
  const voirCmd = rid => { const x = reaprovTous().find(y => y.r.id === rid); if (!x || !(x.planifie > 0)) return; const dem = plus(auj(), 1), par = {};
    for (const B of G.d.besoins.filter(y => y.jour === dem)) { const q = (B.lignes.find(l => l[0] === rid) || [0, 0])[1], b = destBoutique(B.dest); if (q > 0 && b) par[b] = (par[b] || 0) + q; }
    G.vueCmd = { nouveau: false, plats: [{ r: x.r, n: x.planifie, F: Math.ceil(x.planifie / x.N - 1e-9), lieux: Object.keys(BTQ).map(b => [b, par[b] || 0]), pret: 0 }], rows: lignesCmd({ [rid]: x.planifie }, [rid]),
      cmds: G.d.commandes.filter(c => c.statut !== 'annulee' && c.jour >= plus(auj(), -3) && (c.source || '').includes(x.r.nom)).map(c => c.id) };
    rendre(); setTimeout(() => scrollTo({ top: 0, behavior: 'instant' }), 0); };
  const pageCmd = () => { const v = G.vueCmd, cm = v.cmds.map(id => G.d.commandes.find(c => c.id === id)).filter(Boolean), aC = v.rows.filter(x => x.cmd > 0), cout = aC.reduce((t, x) => t + x.cmd * prixU(x.i), 0), nP = v.plats.reduce((t, p) => t + p.n, 0);
    return `<h1>Atelier</h1>${bandeau()}<div class="rang"><button type="button" class="lien" id="cp-retour">← Retour au stock des plats</button></div>
      <section class="carte at-s" id="at-cmd-page"><div class="g-tete"><h2>Commande des ingrédients · ${v.plats.length === 1 ? esc(v.plats[0].r.nom) : v.plats.length + ' plats'}</h2><div class="rang"><button type="button" id="cp-print">Imprimer</button></div></div>
        ${v.nouveau ? `<p class="ok">✓ Production de demain planifiée (${frc(plus(auj(), 1))}) ${cm.length ? `; ${cm.length} commande(s) fournisseur ajoutée(s) au panier, à confirmer par l’administrateur` : ': le stock central couvre tous les ingrédients, aucune commande nécessaire'}.</p>` : `<p class="aide">Production planifiée pour demain (${frc(plus(auj(), 1))}). Quantités recalculées maintenant avec le stock de l’atelier et les commandes en route.</p>`}
        <h3>La fournée</h3><div class="v-defile"><table class="v-tab"><thead><tr><th>Plat</th><th>Portions</th>${Object.values(BTQ).map(n => `<th>${n}</th>`).join('')}<th>Fournées</th><th>Ingrédients commandés</th></tr></thead><tbody>${v.plats.map(p => `<tr><td><b>${esc(p.r.nom)}</b>${p.pret ? `<small>− ${nb(p.pret, 0)} prêtes à l’atelier</small>` : ''}</td><td><b>${nb(p.n, 0)}</b></td>${p.lieux.map(([, q]) => `<td>${nb(q, 0)}</td>`).join('')}<td>${nb(p.F, 0)} × ${nb(p.r.lot > 0 ? p.r.lot : 10, 0)}</td><td>${(p.r.lignes || []).length ? `<b>${nb(p.n / 10, 1)} × fiche de 10</b><small>${nb(p.n, 0)} portions = ${nb(p.n / 10, 1)} × les quantités de la fiche pour 10 portions</small>` : '<span class="pl-st rouge"><span aria-hidden="true">!</span> pas de fiche</span>'}</td></tr>`).join('')}</tbody>
          ${v.plats.length > 1 ? `<tfoot><tr><th>Total</th><th>${nb(nP, 0)}</th><th colspan="${Object.keys(BTQ).length + 1}"></th></tr></tfoot>` : ''}</table></div>
        <h3>Tous les ingrédients de la fournée</h3>
        <div class="v-defile"><table class="v-tab cp-ing"><thead><tr><th>Ingrédient</th><th>Fournisseur</th><th>Besoin</th><th>Stock atelier</th><th>En route</th><th>Réservé ailleurs</th><th>À commander</th><th>Coût HT</th></tr></thead><tbody>${v.rows.map(x => `<tr class="${x.cmd > 0 ? 'g-manque' : ''}"><td>${esc(x.i.nom)}</td><td>${esc(x.i.fournisseur || '–')}</td><td><b>${qte(x.q, x.i.unite)}</b></td><td>${qte(x.st, x.i.unite)}</td><td>${x.rt ? qte(x.rt, x.i.unite) : '–'}</td><td>${x.res > 1e-9 ? qte(x.res, x.i.unite) : '–'}</td><td>${x.cmd > 0 ? `<b>${qte(x.cmd, x.i.unite)}</b>${x.i.lot > 0 ? `<small>lot de ${qte(x.i.lot, x.i.unite)}</small>` : ''}` : '<span class="ok">✓ couvert</span>'}</td><td>${x.cmd > 0 ? eur(x.cmd * prixU(x.i)) : ''}</td></tr>`).join('') || `<tr><td colspan="8">Aucune fiche ingrédients pour ce plat : créez-la dans la section 6.</td></tr>`}</tbody>
          <tfoot><tr><th colspan="6">${v.rows.length} ingrédient(s) · ${aC.length} à commander</th><th colspan="2">${eur(cout)} HT</th></tr></tfoot></table></div>
        <p class="aide">Besoin = fiche de 10 portions × (portions ÷ 10), préparations de base et rendement compris. À commander = besoin − (stock atelier + en route − réservé pour l’autre production prévue), arrondi au lot du fournisseur.</p>
        <h3>Commandes fournisseurs ${v.nouveau ? 'ajoutées au panier' : 'liées à ce plat'}</h3>
        ${cm.length ? `<ul class="at-l">${cm.map(c => `<li><b>${esc(c.fournisseur || 'Sans fournisseur')}</b> · ${c.lignes.length} ligne(s) · ${eur(totalCmd(c))} HT<small>${c.statut === 'recue' ? 'reçue le ' + fr(c.recue) : c.statut === 'panier' ? 'au panier · à confirmer par l’administrateur' : 'confirmée · en route'}${v.nouveau ? '' : ' · ' + esc(c.source)}</small> <button type="button" class="lien" data-cp-print="${c.id}">Imprimer / envoyer</button></li>`).join('')}</ul>` : `<p class="ok">✓ Le stock de l’atelier${v.rows.some(x => x.rt) ? ' et les commandes en route' : ''} couvrent tous les ingrédients de cette fournée : aucune commande fournisseur à faire.</p>`}
        <div class="rang">${cm.some(c => c.statut === 'panier') ? `<button type="button" class="btn vert" id="cp-suivi">Voir le panier (${cm.filter(c => c.statut === 'panier').length} commande(s) fournisseur à confirmer)</button>` : `<button type="button" id="cp-suivi">Voir les commandes fournisseurs</button>`}<button type="button" id="cp-retour2">Retour au stock des plats</button></div></section>`; };
  const brancherCmdPage = () => { const sortir = id => { G.vueCmd = null; rendre(); setTimeout(() => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: 'instant' }); }, 0); };
    $('#cp-retour').onclick = () => sortir('plats'); $('#cp-retour2').onclick = () => sortir('plats'); $('#cp-suivi').onclick = () => sortir(G.d.commandes.some(c => c.statut === 'panier') ? 'g-panier' : 'at-cmd');
    $$('[data-cp-print]').forEach(b => { b.onclick = () => imprimerCmd(b.dataset.cpPrint); });
    $('#cp-print').onclick = () => { const p = $('#at-cmd-page').cloneNode(true); p.querySelectorAll('button').forEach(b => b.remove()); imprimer('Commande des ingrédients', p.innerHTML); }; };
  const imprimerCmd = id => { const c = G.d.commandes.find(x => x.id === id); if (!c) return; const f = G.d.fournisseurs.find(x => x.nom === c.fournisseur) || {};
    imprimer('Bon de commande', `<h1>Bon de commande · MamaBoon atelier ${esc(SHOPS[AT()])}</h1><p><b>${esc(c.fournisseur || 'Fournisseur')}</b>${f.tel ? ' · ' + esc(f.tel) : ''}${f.email ? ' · ' + esc(f.email) : ''}<br>Date : ${fr(c.jour)}</p><table><tr><th>Ingrédient</th><th>Quantité</th><th>Prix HT</th></tr>${c.lignes.map(([id, q]) => { const i = ing(id); return `<tr><td>${esc(i ? i.nom : id)}</td><td>${i ? qte(q, i.unite) : nb(q, 2)}</td><td>${i ? eur(q * prixU(i)) : ''}</td></tr>`; }).join('')}<tr><th colspan="2">Total HT</th><th>${eur(totalCmd(c))}</th></tr></table>`); };
  /* section 3: what to sell or use before its use-by date: lots in the shops and at the atelier, ingredients at the atelier */
  const secDlc2 = () => { if (!platsVisible()) return ''; const lots = lotsAVendre(), ings = G.d.ingredients.filter(i => centrale(i) > 0 && i.dlc && i.dlc <= plus(auj(), 2)).sort((a, b) => a.dlc.localeCompare(b.dlc));
    const li = x => `<li><b>${esc(x.r ? x.r.nom : x.l.recette)}</b> · ${nb(x.q, 0)} portion(s)<span class="pl-st ${x.l.dlc < auj() ? 'rouge' : 'orange'}"><span aria-hidden="true">!</span> DLC ${x.l.dlc === auj() ? 'aujourd’hui' : x.l.dlc < auj() ? 'dépassée' : 'demain'}</span><small>lot ${esc(x.l.id.toUpperCase())} · ${esc(x.ou)}${x.l.dlc < auj() ? ' · à retirer (perte)' : ' · à proposer en premier ou en promotion'}</small></li>`;
    if (!Object.values(lots).some(l => (l || []).length) && !ings.length) return `<section class="carte at-s" id="at-dlc"><h2>3 · À vendre avant la date limite</h2><p class="ok">✓ Rien à écouler en urgence : ni plat en boutique, ni ingrédient de l’atelier à date courte.</p></section>`;
    return `<section class="carte at-s" id="at-dlc"><h2>3 · À vendre avant la date limite</h2><div class="at-btq">${Object.keys(BTQ).map(b => `<article class="at-b"><h3>${BTQ[b]}</h3>${(lots[b] || []).length ? `<ul class="at-l">${lots[b].map(li).join('')}</ul>` : '<p class="ok">✓ Aucun plat à écouler en urgence.</p>'}</article>`).join('')}
      <article class="at-b"><h3>Atelier (ingrédients)</h3>${ings.length ? `<ul class="at-l">${ings.map(i => `<li><b>${esc(i.nom)}</b> · ${qte(centrale(i), i.unite)}<span class="pl-st ${i.dlc < auj() ? 'rouge' : 'orange'}"><span aria-hidden="true">!</span> DLC ${frc(i.dlc)}</span><small>à utiliser en priorité dans la production</small></li>`).join('')}</ul>` : '<p class="ok">✓ Aucun ingrédient à date courte.</p>'}</article></div></section>`; };
  const brancherReaprov = () => { if (!$('#plats')) return;
    $$('[data-cmd]').forEach(b => { b.onclick = A().action(() => commander([b.dataset.cmd])); });
    $$('[data-cmd-voir]').forEach(b => { b.onclick = () => voirCmd(b.dataset.cmdVoir); }); brancherPanier();
    $$('[data-livrer]').forEach(b => { b.onclick = A().action(() => { const [rid, bq] = b.dataset.livrer.split(':'); return livrerBoutique(rid, bq); }); });
    $$('[data-cprod]').forEach(b => { b.onclick = A().action(() => commander([b.dataset.cprod])); });
    $$('[data-livr]').forEach(i => { i.onchange = A().action(async () => { const L = { sophia: 0, antibes: 0, ...(G.d.reglages.livraisons || {}) }; L[i.dataset.livr] = Math.min(14, Math.max(1, Math.round(+i.value) || 1)); G.d.reglages.livraisons = L; await sauver('reglages'); rendre(); }); });
    $$('[data-seuil]').forEach(i => { i.onchange = A().action(async () => { const S = { sophia: 0, antibes: 0, ...(G.d.reglages.seuils || {}) }; S[i.dataset.seuil] = Math.min(30, Math.max(1, Math.round(+i.value) || 1)); G.d.reglages.seuils = S; await sauver('reglages'); rendre(); }); });
    if ($('#pl-central')) $('#pl-central').onchange = A().action(async e => { G.d.reglages.joursCentral = Math.min(30, Math.max(1, Math.round(+e.target.value) || 3)); await sauver('reglages'); rendre(); });
    if ($('#at-cmd-jour')) $('#at-cmd-jour').onchange = A().action(async e => { G.d.reglages.jourCommande = Math.min(7, Math.max(1, +e.target.value || 1)); await sauver('reglages'); rendre(); });
    if ($('#pl-min')) $('#pl-min').onchange = A().action(async e => { G.d.reglages.joursBoutique = Math.min(30, Math.max(1, Math.round(+e.target.value) || 3)); await sauver('reglages'); rendre(); });
    if ($('#at-min-j')) $('#at-min-j').onchange = A().action(async e => { G.d.reglages.joursAtelier = Math.min(30, Math.max(1, Math.round(+e.target.value) || 3)); await sauver('reglages'); rendre(); });
    if ($('#at-min-on')) $('#at-min-on').onchange = A().action(async e => { G.d.reglages.minOff = !e.target.checked; await sauver('reglages'); rendre(); A().dire(e.target.checked ? 'Minimums actifs pour tous : rayon et atelier.' : 'Minimums désactivés (aperçu avec ?apercu=stockmin).'); });
    if ($('#at-min-cmd')) $('#at-min-cmd').onclick = A().action(() => commandeSemaine());
    $$('[data-at-cyc]').forEach(b => { b.onclick = A().action(() => commandeSemaine(b.dataset.atCyc)); });
    if ($('#pl-tout')) $('#pl-tout').onclick = A().action(async () => { const ids = $$('.btn[data-cmd]').map(b => b.dataset.cmd); if (!confirm(`Commander ${ids.length} plat(s) : production de demain et commandes fournisseurs ?`)) return; await commander(ids); });
    if ($('#pl-marge')) $('#pl-marge').onchange = A().action(async e => { G.d.reglages.margePlats = Math.min(50, Math.max(0, Math.round(+e.target.value) || 0)); await sauver('reglages'); rendre(); });
    if ($('#pl-compter')) $('#pl-compter').onclick = () => { G.compter = !G.compter; rendre(); };
    if ($('#pl-cpt-ok')) $('#pl-cpt-ok').onclick = A().action(async () => { const j = auj(); let n = 0;
      for (const i of $$('[data-cpt]')) { if (i.value === '') continue; const [rid, b] = i.dataset.cpt.split(':'), q = Math.max(0, Math.round(+i.value) || 0);
        G.d.comptesPlats = G.d.comptesPlats.filter(c => !(c.jour === j && c.boutique === b && c.recette === rid)); G.d.comptesPlats.push({ id: uid('cp'), jour: j, boutique: b, recette: rid, qte: q }); n++; }
      G.compter = false; await sauver('comptesPlats'); rendre(); A().dire(`${n} comptage(s) enregistré(s) pour ce soir : le stock en rayon repart de ces chiffres.`); });
    $$('[data-co-recu]').forEach(b => { b.onclick = A().action(async () => { const c = G.d.commandes.find(x => x.id === b.dataset.coRecu); if (!c) return; const t = totalCmd(c), at = AT();
      if (!confirm(`Ajouter cette commande au stock de l’atelier et enregistrer la dépense de ${eur(t)} HT ?`)) return;
      for (const [id, q] of c.lignes) { const i = ing(id); if (!i) continue; i.stocks = i.stocks || { sophia: 0, antibes: 0 }; i.stocks[at] = Math.round(((i.stocks[at] || 0) + q) * 1000) / 1000; somme(i); }
      c.statut = 'recue'; c.recue = auj();
      G.d.depenses.push({ id: uid('dep'), date: auj(), cat: 'achats', libelle: 'Commande ' + (c.fournisseur || 'sans fournisseur'), fournisseur: c.fournisseur || '', ht: Math.round(t * 100) / 100, tva: 5.5, paye: !!c.paye, echeance: plus(auj(), 30), boutique: at });
      await sauver('ingredients', 'commandes', 'depenses'); rendre(); A().dire('Commande reçue : stock de l’atelier mis à jour, facture ajoutée à la comptabilité.'); }); });
    $$('[data-co-x]').forEach(b => { b.onclick = A().action(async () => { const c = G.d.commandes.find(x => x.id === b.dataset.coX); if (!c || !confirm('Annuler cette commande ?')) return; c.statut = 'annulee'; await sauver('commandes'); rendre(); }); });
    $$('[data-co-print]').forEach(b => { b.onclick = () => imprimerCmd(b.dataset.coPrint); }); };
  /* one choice of shop and menu, shared by section 4 (status) and section 7 (dish sheets); the site carte matches exact names only */
  const modelePlats = () => { const tous = platsCalc(), menus = menusAtelier().map(mn => ({ mn, ids: new Set((mn.groupes || []).flatMap(g => (g.plats || []).map(d => recDuPlat(d.nom, mn.lecture)?.id)).filter(Boolean)) }));
    if (G.platsMenu && G.platsMenu !== 'tous' && G.platsMenu !== 'autres' && !menus.some(x => x.mn.id === G.platsMenu)) G.platsMenu = null;
    const dans = new Set(menus.flatMap(x => [...x.ids])), sel = G.platsMenu || 'tous', choixM = menus.find(x => x.mn.id === sel);
    const L = tous.filter(x => sel === 'tous' || (sel === 'autres' ? !dans.has(x.r.id) : choixM ? choixM.ids.has(x.r.id) : true));
    return { tous, menus, dans, sel, choixM, L, lect: !!(choixM && choixM.mn.lecture) }; };
  const platsCarte = () => { if (!platsVisible()) return '';
    const { tous, menus, dans, sel, choixM, L, lect } = modelePlats();
    const choix = G.platsChoix = G.platsChoix || {}, cmd = commandePlats(L, choix), aCmd = cmd.filter(c => c.a > 0), total = aCmd.reduce((t, c) => t + c.cout, 0);
    const corps = ligne => choixM ? (choixM.mn.groupes || []).map((g, gi) => `<tr class="pl-rub"><th colspan="6">${esc(g.titre)} <small>${(g.plats || []).length} plat(s)</small></th></tr>${(g.plats || []).map((d, di) => { const r = recDuPlat(d.nom, lect), x = r && tous.find(y => y.r.id === r.id);
        return x ? ligne(x, d.nom !== x.r.nom ? d.nom : '') : `<tr class="pl-sans"><td><b>${esc(d.nom)}</b><small>pas encore de fiche ingrédients</small></td><td colspan="5"><button type="button" class="lien" data-pl-creer="${gi}:${di}">Créer sa fiche${FICHES()[norm(d.nom)] ? ' (fiche de base MamaBoon)' : ''}</button></td></tr>`; }).join('')}`).join('')
      : L.map(x => ligne(x)).join('') || '<tr><td colspan="6">Aucun plat.</td></tr>';
    const etat = x => !(x.D > 0) ? ['ok', '✓', 'Pas de vente prévue'] : x.J < 1 ? ['rouge', '!', 'Rupture aujourd’hui'] : x.J < couvJ() ? ['orange', '!', 'Épuisé le ' + frc(plus(auj(), Math.floor(x.J)))] : ['ok', '✓', 'Jusqu’au ' + frc(plus(auj(), Math.floor(x.J)))];
    return `<section class="carte at-s" id="plats"><div class="g-tete"><h2>4 · Boutique › menu › plats</h2><div class="rang">
        <label>Boutique <select id="pl-lieu">${Object.entries(LIEUX).map(([k, v]) => `<option value="${k}"${lieu() === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Menu <select id="pl-menu"><option value="tous"${sel === 'tous' ? ' selected' : ''}>Tous les plats</option>${menus.map(x => `<option value="${esc(x.mn.id)}"${sel === x.mn.id ? ' selected' : ''}>${esc(x.mn.titre)}</option>`).join('')}${dans.size && dans.size < G.d.recettes.length ? `<option value="autres"${sel === 'autres' ? ' selected' : ''}>Hors menu</option>` : ''}</select></label>
        <label>Couvrir <input id="pl-h" type="number" min="1" max="14" step="1" value="${couvJ()}"> jour(s)</label></div></div>
      ${platsActif() ? '' : '<p class="v-demo">Aperçu : cette vue est désactivée pour les utilisateurs ; visible ici avec <code>?apercu=plats</code>.</p>'}
      <p class="aide">État de chaque plat avec le stock de ${LIEUX[lieu()]} : portions prêtes, faisables, jours avant rupture, fournées à lancer sans gaspiller, puis ce qu’il faut commander. Cliquez sur un plat pour ouvrir sa fiche (section 7).</p>
      <div class="v-defile"><table class="v-tab pl-tab"><thead><tr><th>Plat</th><th>Prévision / jour</th><th>Prêt (lots)</th><th>Faisable avec le stock</th><th>Autonomie</th><th>Fournées à lancer</th></tr></thead><tbody>${corps((x, alias = '') => { const [c, ic, t] = etat(x), f = choix[x.r.id] ?? x.F; return `<tr data-pl="${x.r.id}"><td><button type="button" class="lien pl-nom" data-pl-voir="${x.r.id}">${esc(alias || x.r.nom)}</button>${alias ? `<small>fiche : ${esc(x.r.nom)}</small>` : ''}<small>fournée de ${nb(x.N, 0)} · se garde ${nb(x.C, 0)} j</small>${(x.r.lignes || []).length ? '' : '<small class="down">ingrédients à saisir</small>'}</td><td>${nb(x.D, 1)}</td><td>${nb(x.pret, 0)}</td><td><b>${nb(x.P, 0)}</b> portion(s)${x.lim ? `<small>limité par ${esc(x.lim.nom)}</small>` : ''}</td>
        <td><span class="pl-st ${c}"><span aria-hidden="true">${ic}</span> ${Number.isFinite(x.J) ? nb(x.J, 1) + ' j' : '–'}</span><small>${t}</small></td><td><input type="number" min="0" max="100" step="1" data-pl-f="${x.r.id}" value="${f}" aria-label="Fournées de ${esc(x.r.nom)}"> <small>= ${nb(f * x.N, 0)} portions${f !== x.F ? ` · conseillé ${x.F}` : ''}</small></td></tr>`; })}</tbody></table></div>
      <h3>Stock à commander pour ces fournées</h3>${aCmd.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Besoin des fournées</th><th>+ ${nb(marge() * 100, 0)} % sécurité</th><th>En stock</th><th>À commander (lot fournisseur)</th><th>Fournisseur</th><th>Coût HT</th></tr></thead><tbody>${aCmd.map(c => `<tr><td>${esc(c.i.nom)}</td><td>${qte(c.q, c.i.unite)}</td><td>${qte(c.q * (1 + marge()), c.i.unite)}</td><td>${qte(c.s, c.i.unite)}</td><td><b>${qte(c.a, c.i.unite)}</b>${c.i.lot > 0 ? `<small>par ${qte(c.i.lot, c.i.unite)}</small>` : ''}</td><td>${esc(c.i.fournisseur || '–')}<small>délai ${nb(c.i.delai || 0, 0)} j</small></td><td>${eur(c.cout)}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="6">Total</th><th>${eur(total)}</th></tr></tfoot></table></div>`
        : `<p class="aide" id="pl-rien">${cmd.length ? 'Le stock couvre toutes ces fournées : rien à commander.' : 'Aucune fournée à lancer : rien à commander.'}</p>`}
      <div class="rang"><button type="button" id="pl-conseil">Revenir aux fournées conseillées</button>${aCmd.length ? '<button type="button" id="pl-imp">Imprimer le bon de réassort</button>' : ''}</div>
      <details class="pl-formule"><summary>La formule</summary><ul>
        <li><b>Fiche de fournée</b> : quantité d’un ingrédient = quantité par portion × N portions ÷ rendement (épluchage, cuisson). Les préparations partagées (farce, sauce) sont détaillées jusqu’aux ingrédients.</li>
        <li><b>Faisable</b> = le plus petit, sur les ingrédients du plat, de ⌊ stock × (1 − marge) ÷ quantité par portion ⌋ ; l’ingrédient qui donne ce minimum est le facteur limitant. Chaque plat est compté seul : des plats qui partagent un ingrédient se partagent aussi ce stock.</li>
        <li><b>Prévision / jour</b> = moyenne des 7 prochains jours du moteur Prévision (ventes des 4 dernières semaines × saisonnalité × pics, ou votre estimation).</li>
        <li><b>Autonomie</b> = (prêt + faisable) ÷ prévision par jour.</li>
        <li><b>Fournées conseillées</b> = ⌈ (prévision par jour × min(jours à couvrir, conservation du plat) − prêt) ÷ taille de fournée ⌉ : on ne produit jamais plus que ce qui se vend avant la DLC.</li>
        <li><b>À commander</b> = besoin des fournées × (1 + marge) − stock, arrondi au lot du fournisseur.</li></ul></details></section>`; };
  /* section 7: the chosen menu as a list of dish sheets (photo, reference recipe, ingredients for N portions, edit, import, delete); owner menus: add / remove dishes */
  /* a closed sheet is only its header; the full sheet is built when opened (keeps the page light with dozens of dishes) */
  const ficheHtml = (x, N0, plein) => { const pr = prepas(x.r.lignes, N0), lig = Object.entries(x.b).map(([id, q]) => ({ i: ing(id), q })).filter(y => y.i), P = FICHES()[norm(x.r.nom)], ph = photoDe(x.r);
    const tete = `<summary>${ph ? `<img class="pl-mini" src="${esc(ph)}" alt="" loading="lazy">` : '<span class="pl-mini vide" aria-hidden="true"></span>'}<span><b>${esc(x.r.nom)}</b> <small>pour ${nb(N0, 0)} portions · ${(x.r.lignes || []).length ? `${lig.length} ingrédient(s) · coût ${eur(cout1(x.r) * N0)}${x.r.prix > 0 ? ` · food cost ${nb(cout1(x.r) / (x.r.prix / 1.1) * 100, 0)} %` : ''}` : '<span class="down">ingrédients à saisir</span>'}</small></span></summary>`;
    if (!plein) return `<details class="g-rec pl-fiche" data-fiche="${x.r.id}" data-vide>${tete}<p class="aide">Ouverture…</p></details>`;
    return `<details class="g-rec pl-fiche" data-fiche="${x.r.id}" open><summary>${ph ? `<img class="pl-mini" src="${esc(ph)}" alt="" loading="lazy">` : '<span class="pl-mini vide" aria-hidden="true"></span>'}<span><b>${esc(x.r.nom)}</b> <small>pour ${nb(N0, 0)} portions · ${(x.r.lignes || []).length ? `${lig.length} ingrédient(s) · coût ${eur(cout1(x.r) * N0)}${x.r.prix > 0 ? ` · food cost ${nb(cout1(x.r) / (x.r.prix / 1.1) * 100, 0)} %` : ''}` : '<span class="down">ingrédients à saisir</span>'}</small></span></summary>
      <div class="pl-fiche-tete"><div class="pl-photo">${ph ? `<img src="${esc(ph)}" alt="${esc(x.r.nom)}" loading="lazy">` : '<em>Pas de photo</em>'}<label class="depot">Changer la photo<input type="file" data-pl-photo="${x.r.id}" accept="image/jpeg,image/png,image/webp"></label>${x.r.photo ? `<button type="button" class="lien" data-pl-sansphoto="${x.r.id}">Photo du site</button>` : ''}</div>
        <div class="pl-infos">${P && P.source ? `<p>Recette de référence : <a href="${esc(P.source[1])}" target="_blank" rel="noopener noreferrer">${esc(P.source[0])}</a></p>` : ''}${P && P.note ? `<p class="aide">À confirmer : ${esc(P.note)}</p>` : ''}
          <p><label>Se garde <input type="number" min="1" max="60" step="1" data-cons="${x.r.id}" value="${consJ(x.r)}"> jour(s)</label> · fournée de ${nb(x.N, 0)} · ${x.D > 0 ? `${nb(x.D, 1)} vendus / jour prévus` : 'pas de vente prévue'}</p></div></div>
      <div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Par portion</th><th>Pour ${nb(N0, 0)} portions</th><th>Stock atelier</th><th>Fiches possibles</th></tr></thead><tbody>${lig.map(y => { const s = stockL(y.i), k = y.q > 0 ? Math.floor(s * (1 - marge()) / (y.q * N0) + 1e-9) : 0; return `<tr class="${k < 1 ? 'g-manque' : ''}"><td>${esc(y.i.nom)}${(y.i.rendement || 100) < 100 ? `<small>rendement ${nb(y.i.rendement, 0)} %</small>` : ''}</td><td>${qte(y.q, y.i.unite)}</td><td><b>${qte(y.q * N0, y.i.unite)}</b></td><td>${qte(s, y.i.unite)}</td><td>${k}</td></tr>`; }).join('') || '<tr><td colspan="5">Aucun ingrédient : ajoutez-les ci-dessous ou importez la recette.</td></tr>'}</tbody></table></div>
      ${Object.keys(pr).length ? `<p class="aide">Préparations à faire d’abord : ${Object.entries(pr).map(([id, q]) => `${esc(prepa(id).nom)} <b>${qte(q, prepa(id).unite)}</b>`).join(' · ')}</p>` : ''}
      <form class="pl-edit" data-pl-ed="${x.r.id}"><h4>Modifier la fiche</h4><div class="rang"><label>Nom <input name="nom" maxlength="80" required value="${esc(x.r.nom)}"></label><label>Prix TTC (€) <input name="prix" type="number" min="0" max="10000" step="0.01" value="${x.r.prix || ''}"></label><label>Fournée <input name="lot" type="number" min="1" max="1000" step="1" value="${x.N}"> portions</label></div>
        <p class="aide">Ingrédients et quantités nettes pour ${nb(N0, 0)} portions (enregistrées par portion).</p>
        <table class="v-tab g-lignes"><tbody>${(x.r.lignes || []).map(([ref, q]) => `<tr><td><select name="ref" aria-label="Ingrédient">${refOpts(ref)}</select></td><td><input name="q" type="number" min="0" step="any" value="${+(q * N0).toFixed(3)}" aria-label="Quantité pour ${nb(N0, 0)} portions"> <small>${uniteRef(ref)}</small></td><td><button type="button" class="lien" data-pl-moins aria-label="Retirer">×</button></td></tr>`).join('')}</tbody></table>
        <details class="pl-imp"${(x.r.lignes || []).length ? '' : ' open'}><summary>Importer la recette (fichier, page web, ChatGPT, IA)</summary>
          ${P ? `<div class="rang"><button type="button" data-pl-prop>Utiliser la fiche de base MamaBoon</button><small>point de départ à tester par la cuisine</small></div>` : ''}
          <div class="rang pl-url"><label>Adresse d’une recette en ligne <input type="url" name="url" placeholder="https://… (page de recette)" maxlength="500"></label><button type="button" data-pl-url>Importer la page</button></div>
          <div class="rang"><label>Fichier de recette <input type="file" data-pl-fic accept=".txt,.csv,.tsv,.xlsx,.md,text/plain,text/csv"></label><label>Recette prévue pour <input name="pour" type="number" min="1" max="1000" step="1" value="${N0}"> portions</label></div>
          <textarea name="txt" rows="5" placeholder="…ou collez la recette ici, une ligne par ingrédient : « 2 kg vermicelles de riz », « Carottes ; 300 ; g », ou un tableau copié d’Excel. « Pour 4 personnes » est reconnu."></textarea>
          <div class="rang"><button type="button" data-pl-lire>Lire et calculer pour ${nb(N0, 0)} portions</button><button type="button" data-pl-gpt>Copier la demande pour ChatGPT</button><a class="lien" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Ouvrir ChatGPT</a><button type="button" data-pl-ia>Générer avec l’IA</button></div>
          <p class="aide">Chaque ligne « quantité unité ingrédient » est reconnue (kg→g, l/cl→ml, pièces, lb, oz, cup, tbsp) et rapprochée de vos ingrédients ; les quantités sont recalculées pour ${nb(N0, 0)} portions. Les lignes non reconnues sont surlignées : choisissez l’ingrédient, vérifiez, puis « Enregistrer la fiche ».</p></details>
        <div class="rang"><button type="button" data-pl-ligne>Ajouter un ingrédient</button><button class="btn vert">Enregistrer la fiche</button><button type="button" class="lien rouge" data-pl-suppr="${x.r.id}">Supprimer la fiche</button></div></form></details>`; };
  const fichesCarte = () => { if (!platsVisible()) return '';
    const { tous, choixM, L, lect, sel } = modelePlats(), N0 = ficheN(), vus = new Set(), xs = r => tous.find(y => y.r.id === r.id);
    const carteManque = (menusAtelier().find(m => m.lecture) || { groupes: [] }).groupes.flatMap(g => g.plats).filter(d => !G.d.recettes.some(r => norm(r.nom) === norm(d.nom)) && FICHES()[norm(d.nom)]).length;
    const une = (r, extra = '') => { if (vus.has(r.id)) return `<p class="aide pl-meme">${esc(r.nom)} : même fiche que plus haut.${extra}</p>`; vus.add(r.id); return `<div class="pl-plat">${ficheHtml(xs(r), N0, (G.fichesOuvertes || new Set()).has(r.id) || G.platsOuvrir === r.id)}${extra}</div>`; };
    const retirer = (gi, di, nom) => lect ? '' : `<button type="button" class="lien pl-x" data-pl-x="${gi}:${di}" aria-label="Retirer ${esc(nom)} du menu">Retirer « ${esc(nom)} » du menu</button>`;
    const corps = choixM ? (choixM.mn.groupes || []).map((g, gi) => `<h3 class="pl-rub-t">${esc(g.titre)} <small>${(g.plats || []).length} plat(s)</small></h3>${(g.plats || []).map((d, di) => { const r = recDuPlat(d.nom, lect);
        return r ? une(r, retirer(gi, di, d.nom)) : `<div class="pl-plat pl-sans"><b>${esc(d.nom)}</b> <small>pas encore de fiche</small> <button type="button" class="btn" data-pl-creer="${gi}:${di}">Créer sa fiche${FICHES()[norm(d.nom)] ? ' (fiche de base MamaBoon)' : ''}</button>${retirer(gi, di, d.nom)}</div>`; }).join('')}
        ${lect ? '' : `<form class="rang pl-ajout" data-pl-add="${gi}"><input name="nom" maxlength="100" required list="pl-recs" placeholder="Ajouter un plat à « ${esc(g.titre)} »" aria-label="Plat à ajouter à ${esc(g.titre)}"><input name="prix" type="number" min="0" max="10000" step="0.1" placeholder="Prix TTC €" aria-label="Prix"><button class="btn">Ajouter</button></form>`}`).join('')
      : L.map(x => une(x.r)).join('') || '<p class="aide">Aucune fiche.</p>';
    return `<section class="carte at-s" id="fiches"><div class="g-tete"><h2>6 · Menus et fiches des plats</h2><div class="rang"><span class="pl-choix">${esc(choixM ? choixM.mn.titre : sel === 'autres' ? 'Hors menu' : 'Tous les plats')}</span><button type="button" class="lien" data-at-haut>changer de menu (section 1)</button></div></div>
      <p class="aide">Chaque plat a sa fiche : photo, recette de référence, ingrédients et quantités pour ${nb(N0, 0)} portions, durée de conservation. Tout se modifie ici. ${lect ? 'La carte du site (noms, prix, photos sur le site) se modifie dans l’onglet <button type="button" class="lien" data-aller="croisiere">Menus</button>, « Menu Gourmet ».' : choixM ? 'Ajoutez ou retirez des plats de ce menu ici : le menu du site change aussi.' : ''}</p>
      ${carteManque ? `<p class="v-demo">${carteManque} plat(s) de la carte sans fiche : <button type="button" class="btn" id="pl-base">Créer les fiches de base (10 portions)</button></p>` : ''}
      <div class="rang"><label>Fiches pour <input id="pl-n" type="number" min="1" max="1000" step="1" value="${N0}"> portions</label><button type="button" id="pl-nouvelle">Nouvelle fiche (plat hors menu)</button><button type="button" class="lien" data-aller="croisiere">Gérer les menus</button></div>
      <datalist id="pl-recs">${G.d.recettes.map(r => `<option value="${esc(r.nom)}">`).join('')}</datalist>
      ${corps}
      <label class="pl-on"><input type="checkbox" id="pl-on"${platsActif() ? ' checked' : ''}> Afficher le réassort des plats, les commandes, les fiches et le Production Manager à tous les utilisateurs de l’Atelier</label></section>`; };
  const brancherPlats = () => { if (!$('#plats')) return; const L = () => platsCalc();
    if ($('#pl-lieu')) $('#pl-lieu').onchange = e => { G.platsLieu = e.target.value; G.platsMenu = null; G.platsChoix = {}; rendre(); };
    if ($('#pl-menu')) $('#pl-menu').onchange = e => { G.platsMenu = e.target.value; G.platsChoix = {}; rendre(); };
    /* add / remove dishes of the chosen menu: same settings call as the Menus tab, admin state refreshed so both tabs agree */
    const menuCourant = () => menusAtelier().find(mn => mn.id === $('#pl-menu').value);
    const majMenu = async (fn, msg) => { const mn = tousMenus().find(m => m.id === $('#pl-menu').value); if (!mn) return; const copie = structuredClone(mn); if (fn(copie) === false) return;
      const e = await A().api('settings', { menus: tousMenus().map(x => x.id === copie.id ? copie : x) }); if (A().majEtat) A().majEtat(e); rendre(); A().dire(msg + (copie.publie ? ' Le menu en ligne est à jour.' : ' (menu en brouillon)')); };
    $$('[data-pl-x]').forEach(b => { b.onclick = A().action(async () => { const [gi, di] = b.dataset.plX.split(':').map(Number);
      await majMenu(mn => { const d = mn.groupes[gi]?.plats[di]; if (!d) return false; if (mn.groupes[gi].plats.length === 1 && mn.groupes.length === 1) { A().dire('Un menu garde au moins un plat : supprimez le menu dans l’onglet Menus.', false); return false; }
        if (!confirm(`Retirer « ${d.nom} » du menu « ${mn.titre} » ?${mn.publie ? ' Il disparaît aussi du site.' : ''}`)) return false; mn.groupes[gi].plats.splice(di, 1); if (!mn.groupes[gi].plats.length) mn.groupes.splice(gi, 1); }, 'Plat retiré du menu.'); }); });
    $$('[data-pl-add]').forEach(f => { f.onsubmit = A().action(async e => { e.preventDefault(); const gi = +f.dataset.plAdd, nom = f.nom.value.trim().replace(/[<>]/g, '').slice(0, 100), px = f.prix.value === '' ? null : Math.min(10000, Math.max(0, +f.prix.value));
      if (!nom) return; await majMenu(mn => { const g = mn.groupes[gi]; if (!g) return false; if (g.plats.length >= 40) { A().dire('40 plats au plus par rubrique.', false); return false; } g.plats.push({ nom, desc: '', prix: Number.isFinite(px) ? px : null, photo: '' }); }, `« ${nom} » ajouté au menu.${recDuPlat(nom) ? '' : ' Créez sa fiche ingrédients pour suivre son stock.'}`); }); });
    $$('[data-pl-creer]').forEach(b => { b.onclick = A().action(async () => { const [gi, di] = b.dataset.plCreer.split(':').map(Number), d = menuCourant()?.groupes[gi]?.plats[di]; if (!d) return;
      const nom = d.nom.slice(0, 80), id = uid('rec'), P = FICHES()[norm(nom)]; if (P) assurerRefs(P.lignes);
      G.d.recettes.push({ id, nom, prix: Number.isFinite(d.prix) ? d.prix : 0, lot: 10, parJour: 0, mots: P ? P.mots : norm(nom).slice(0, 120), conservation: P ? P.conservation : 2, lignes: P ? P.lignes.map(([ref, q]) => [ref, +(q / 10).toFixed(4)]) : [] });
      await sauver('recettes', 'ingredients', 'preparations');
      G.platsOuvrir = id; rendre(); A().dire(P ? `Fiche « ${nom} » créée avec la fiche de base MamaBoon (10 portions) : à vérifier avec la cuisine.` : `Fiche « ${nom} » créée (fournée de 10) : ajoutez ses ingrédients, à la main, par import ou avec ChatGPT.`); }); });
    /* open / close a sheet: build the full sheet on opening, remember which ones are open */
    G.fichesOuvertes = G.fichesOuvertes || new Set();
    $$('.pl-fiche').forEach(d => { d.ontoggle = () => { const id = d.dataset.fiche;
      if (!d.open) { G.fichesOuvertes.delete(id); return; } G.fichesOuvertes.add(id); if (!d.hasAttribute('data-vide')) return;
      const x = platsCalc().find(y => y.r.id === id); if (!x) return; const t = document.createElement('div'); t.innerHTML = ficheHtml(x, ficheN(), true); d.replaceWith(t.firstElementChild); brancherPlats(); }; });
    /* open a dish's sheet from any section (status table, run-out list, weekly sales) */
    $$('[data-pl-voir]').forEach(b => { b.onclick = () => { const id = b.dataset.plVoir; if (!$(`.pl-fiche[data-fiche="${id}"]`)) G.platsMenu = 'tous'; G.platsOuvrir = id; rendre(); }; });
    $$('[data-at-haut]').forEach(b => { b.onclick = () => $('#plats').scrollIntoView({ block: 'start' }); });
    /* shelf life in a sheet: wired here too, because sheets are built when opened (it was dead on lazily built sheets) */
    $$('[data-cons]').forEach(i => { i.onchange = A().action(async () => { const r = rec(i.dataset.cons); if (!r) return; r.conservation = Math.min(60, Math.max(1, Math.round(Number(i.value) || 2))); await sauver('recettes'); rendre(); }); });
    $$('[data-pl-photo]').forEach(i => { i.onchange = A().action(async e => { const f = e.target.files[0], r = rec(i.dataset.plPhoto); if (!f || !r) return; A().dire('Envoi de la photo…');
      r.photo = await A().envoyerPhoto(f); G.platsOuvrir = r.id; await sauver('recettes'); rendre(); A().dire(`Photo de « ${r.nom} » enregistrée.`); }); });
    $$('[data-pl-sansphoto]').forEach(b => { b.onclick = A().action(async () => { const r = rec(b.dataset.plSansphoto); if (!r) return; r.photo = ''; G.platsOuvrir = r.id; await sauver('recettes'); rendre(); A().dire('Photo du site remise.'); }); });
    $$('[data-pl-suppr]').forEach(b => { b.onclick = A().action(async () => { const r = rec(b.dataset.plSuppr); if (!r) return;
      if (!confirm(`Supprimer la fiche « ${r.nom} » ? Le plat reste sur les menus et sur le site ; seule sa fiche ingrédients est effacée.`)) return;
      G.d.recettes = G.d.recettes.filter(x => x.id !== r.id); G.d.besoins = G.d.besoins.map(x => ({ ...x, lignes: x.lignes.filter(l => l[0] !== r.id) })); await sauver('recettes', 'besoins'); rendre(); A().dire(`Fiche « ${r.nom} » supprimée.`); }); });
    if ($('#pl-nouvelle')) $('#pl-nouvelle').onclick = A().action(async () => { const id = uid('rec'); G.d.recettes.push({ id, nom: 'Nouveau plat', prix: 0, lot: 10, parJour: 0, mots: '', conservation: 2, lignes: [] }); await sauver('recettes');
      G.platsMenu = 'tous'; G.platsOuvrir = id; rendre(); A().dire('Nouvelle fiche créée : donnez-lui un nom et ses ingrédients.'); });
    /* ingredient sheet edited here, in batch quantities */
    $$('[data-pl-ed]').forEach(f => { const N0 = ficheN(), tb = f.querySelector('tbody');
      const brancherL = () => tb.querySelectorAll('[data-pl-moins]').forEach(b => { b.onclick = () => b.closest('tr').remove(); });
      f.querySelector('[data-pl-ligne]').onclick = () => { if (!G.d.ingredients.length) return A().dire('Ajoutez d’abord des ingrédients dans l’onglet Stock.', false); const tr = document.createElement('tr');
        tr.innerHTML = `<td><select name="ref" aria-label="Ingrédient">${refOpts(G.d.ingredients[0].id)}</select></td><td><input name="q" type="number" min="0" step="any" value="" aria-label="Quantité pour ${nb(N0, 0)} portions"> <small></small></td><td><button type="button" class="lien" data-pl-moins aria-label="Retirer">×</button></td>`;
        const maj = () => { tr.querySelector('small').textContent = uniteRef(tr.querySelector('select').value); }; tr.querySelector('select').onchange = maj; maj(); tb.append(tr); brancherL(); tr.querySelector('input').focus(); };
      brancherL();
      /* import: parsed lines become rows of the sheet, scaled from "pour" portions to the sheet size; same ingredient = row replaced */
      const ajouterLignes = txt => { const { pour, lignes } = lireFiche(txt); if (pour) f.pour.value = pour; const k = N0 / Math.max(1, +f.pour.value || N0); let ok = 0, ko = 0;
        for (const y of lignes) { const tr0 = traduire(y.nom), ref = (tr0 !== y.nom && trouverRef(tr0)) || trouverRef(y.nom), cible = ref ? ref.unite : null, mauvaise = ref && (y.u ? y.u[1] !== cible : cible !== 'piece' && y.q < 20), gml = u => u === 'g' || u === 'ml', q = +(y.q * (y.u && (y.u[1] === cible || (gml(y.u[1]) && gml(cible))) ? y.u[2] : 1) * k).toFixed(3);
          let tr = ref && [...tb.querySelectorAll('tr')].find(t => t.querySelector('select').value === ref.id); if (!tr) { tr = document.createElement('tr'); tb.append(tr); }
          tr.className = !ref || mauvaise ? 'g-manque' : ''; tr.innerHTML = `<td><select name="ref" aria-label="Ingrédient">${ref ? '' : '<option value="">— choisir —</option>'}${refOpts(ref ? ref.id : '')}</select>${!ref ? `<small>non reconnu : « ${esc(y.brut)} »</small>` : mauvaise ? `<small>unité à vérifier : « ${esc(y.brut)} »</small>` : ''}</td><td><input name="q" type="number" min="0" step="any" value="${q}" aria-label="Quantité pour ${nb(N0, 0)} portions"> <small>${ref ? UN[cible] : ''}</small></td><td><button type="button" class="lien" data-pl-moins aria-label="Retirer">×</button></td>`;
          const s = tr.querySelector('select'); s.onchange = () => { tr.querySelector('td:nth-child(2) small').textContent = uniteRef(s.value); tr.className = ''; }; ref && !mauvaise ? ok++ : ko++; }
        brancherL(); if (!lignes.length) return A().dire('Aucune ligne « quantité + ingrédient » trouvée dans ce texte.', false);
        A().dire(`${ok} ingrédient(s) reconnu(s)${ko ? `, ${ko} à vérifier (surlignés)` : ''}, calculés pour ${nb(N0, 0)} portions. Vérifiez puis « Enregistrer la fiche ».`, !ko); };
      f.querySelector('[data-pl-lire]').onclick = () => ajouterLignes(f.txt.value);
      f.querySelector('[data-pl-fic]').onchange = A().action(async e => { const fi = e.target.files[0]; if (!fi) return; if (fi.size > 2e6) return A().dire('Fichier trop lourd (2 Mo au plus).', false);
        if (/\.xls$/i.test(fi.name)) return A().dire('Ancien format .xls : enregistrez-le en .xlsx ou .csv depuis Excel.', false);
        const txt = /\.xlsx$/i.test(fi.name) ? await lireXlsx(await fi.arrayBuffer()) : await fi.text(); f.txt.value = txt.slice(0, 20000); ajouterLignes(f.txt.value); e.target.value = ''; });
      f.querySelector('[data-pl-gpt]').onclick = async () => { const r = rec(f.dataset.plEd), t = promptGPT(r, N0); f.pour.value = N0;
        try { await navigator.clipboard.writeText(t); A().dire('Demande copiée : collez-la dans ChatGPT, puis collez sa réponse dans la zone de texte et cliquez « Lire ».'); } catch { f.txt.value = t; f.txt.select(); A().dire('Copiez ce texte (Ctrl+C) dans ChatGPT, puis remplacez-le ici par sa réponse.'); } };
      /* AI: a plugged engine first (BoonOS.brancher('fiche', fn)), else the AI set in Ventes through the server */
      f.querySelector('[data-pl-ia]').onclick = A().action(async () => { const r = rec(f.dataset.plEd), liste = [...G.d.ingredients, ...G.d.preparations].map(x => `- ${x.nom} (${UN[x.unite]})`).join('\n'); let t = '';
        if (IA.fiche) { try { t = await IA.fiche({ nom: r.nom, portions: N0, ingredients: G.d.ingredients.map(i => ({ id: i.id, nom: i.nom, unite: i.unite })), prompt: promptGPT(r, N0) }); } catch { t = ''; } }
        if (!t) t = (await A().api('ia/fiche', { nom: r.nom.slice(0, 100), portions: N0, desc: (descCarte(r.nom) || '').slice(0, 600), ingredients: liste.slice(0, 8000) })).texte;
        if (typeof t !== 'string' || !t.trim()) return A().dire('L’IA n’a pas répondu : saisissez ou importez la recette.', false); f.pour.value = N0; f.txt.value = t; ajouterLignes(t); });
      f.querySelector('[data-pl-url]').onclick = A().action(async () => { const u = f.url.value.trim(); if (!/^https:\/\//i.test(u)) return A().dire('Collez l’adresse complète de la page (https://…).', false);
        const r = await A().api('recette-url', { url: u }); f.txt.value = `${r.nom || ''}${r.portions ? `\nPour ${r.portions} portions` : ''}\n${r.lignes.join('\n')}`; if (r.portions) f.pour.value = r.portions;
        ajouterLignes(f.txt.value); if (!r.portions) A().dire(`Recette lue sur ${r.source}, mais le nombre de portions n’est pas indiqué : saisissez-le (« Recette prévue pour ») puis cliquez « Lire ».`, false); });
      const bProp = f.querySelector('[data-pl-prop]'); if (bProp) bProp.onclick = A().action(async () => { const r = rec(f.dataset.plEd), P = FICHES()[norm(r.nom)]; if (!P) return; assurerRefs(P.lignes); tb.innerHTML = '';
        for (const [ref, q10] of P.lignes) { const tr = document.createElement('tr'); tr.innerHTML = `<td><select name="ref" aria-label="Ingrédient">${refOpts(ref)}</select></td><td><input name="q" type="number" min="0" step="any" value="${+(q10 * N0 / 10).toFixed(3)}" aria-label="Quantité pour ${nb(N0, 0)} portions"> <small>${uniteRef(ref)}</small></td><td><button type="button" class="lien" data-pl-moins aria-label="Retirer">×</button></td>`; tb.append(tr); }
        brancherL(); A().dire(`Fiche de base remplie pour ${nb(N0, 0)} portions (${P.lignes.length} lignes). Vérifiez les quantités avec la cuisine, puis « Enregistrer la fiche ». Les nouveaux ingrédients ont un prix à 0 : saisissez-le dans l’onglet Stock.`); });
      f.onsubmit = A().action(async e => { e.preventDefault(); const r = rec(f.dataset.plEd); if (!r) return;
        r.lignes = [...tb.querySelectorAll('tr')].map(tr => [tr.querySelector('select').value, (Number(tr.querySelector('input').value) || 0) / N0]).filter(([ref, q]) => q > 0 && (ing(ref) || prepa(ref)));
        r.lot = Math.min(1000, Math.max(1, Math.round(+f.lot.value) || 10)); G.platsOuvrir = r.id;
        const nom = f.nom.value.trim().replace(/[<>]/g, '').slice(0, 80); if (nom && nom !== r.nom) { if (!r.mots) r.mots = norm(nom).slice(0, 120); r.nom = nom; }
        if (f.prix.value !== '') r.prix = Math.min(10000, Math.max(0, +f.prix.value || 0)); await sauver('recettes', 'ingredients', 'preparations'); rendre(); A().dire(`Fiche « ${r.nom} » enregistrée : ${r.lignes.length} ingrédient(s), fournée de ${r.lot}.`); }); });
    if (G.platsOuvrir) { const d = $(`.pl-fiche[data-fiche="${G.platsOuvrir}"]`); G.fichesOuvertes.add(G.platsOuvrir); G.platsOuvrir = null; if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start', behavior: 'instant' }), 0); } }
    if ($('#pl-h')) $('#pl-h').onchange = e => { G.couvJ = Math.min(14, Math.max(1, Math.round(+e.target.value) || 3)); G.platsChoix = {}; rendre(); };
    if ($('#pl-n')) $('#pl-n').onchange = e => { G.ficheN = Math.min(1000, Math.max(1, Math.round(+e.target.value) || 20)); const o = $$('.pl-fiche[open]').map(d => d.dataset.fiche); rendre(); o.forEach(id => { const d = $(`.pl-fiche[data-fiche="${id}"]`); if (d) d.open = true; }); };
    $$('[data-pl-f]').forEach(i => { i.onchange = () => { G.platsChoix[i.dataset.plF] = Math.min(100, Math.max(0, Math.round(+i.value) || 0)); rendre(); $(`[data-pl-f="${i.dataset.plF}"]`)?.focus(); }; });
    if ($('#pl-conseil')) $('#pl-conseil').onclick = () => { G.platsChoix = {}; rendre(); };
    if ($('#pl-base')) $('#pl-base').onclick = A().action(creerFichesCarte);
    const imp = $('#pl-imp'); if (imp) imp.onclick = () => { const c = commandePlats(L().filter(x => $(`[data-pl="${x.r.id}"]`)), G.platsChoix).filter(x => x.a > 0), par = {};
      c.forEach(x => (par[x.i.fournisseur || 'Sans fournisseur'] = par[x.i.fournisseur || 'Sans fournisseur'] || []).push(x));
      imprimer('Bon de réassort', `<h1>Bon de réassort · ${esc(LIEUX[lieu()])} ·${fr(auj())}</h1>${Object.entries(par).map(([f, l]) => `<h2>${esc(f)}</h2><table><tr><th>Ingrédient</th><th>Quantité</th><th>Coût HT</th></tr>${l.map(x => `<tr><td>${esc(x.i.nom)}</td><td>${qte(x.a, x.i.unite)}</td><td>${eur(x.cout)}</td></tr>`).join('')}</table>`).join('')}`); };
    if ($('#pl-on')) $('#pl-on').onchange = A().action(async e => { G.d.reglages.plats = e.target.checked; await sauver('reglages'); rendre(); }); };
  const nouvelId = base => { let id = base.slice(0, 36), k = 1; while (G.d.lots.some(l => l.id === id)) id = base.slice(0, 33) + '-' + ++k; return id; };

  /* ═════════ PRODUCTION MANAGER (owner, 3 Dec 2026). Rules, no AI needed; an AI can review the plan (optional button).
     1. consolidate: each shared base is made once for all dishes of the day, in whole batches
     2. schedule on the cooks of the day: when a cook is free, the ready task with the longest remaining chain goes first;
        waiting time (cooking, marinating, resting) does not hold the cook, who moves on to the next task
     3. cost: ingredients + hands-on minutes × average hourly cost with employer charges
     4. compare with cooking dish by dish (each dish makes its own bases): minutes and set-ups saved ═════════ */
  const SETUP = 10; /* minutes to set up and clean a station, per task */
  const tempsDe = (x, type) => { const T = (window.MB_FICHES && window.MB_FICHES.temps) || {};
    if (x.minutes > 0) return { a: x.minutes, w: x.attente || 0, src: 'saisi' };
    const n = norm(x.nom), lib = T[x.id] || T[n] || (type === 'rec' ? T[Object.keys(T).find(k => /^[a-z ]+$/.test(k) && k.length > 2 && n.startsWith(k + ' ')) || ''] : null);
    return lib ? { a: lib[0], w: lib[1] || 0, src: 'estimé' } : { a: type === 'prep' ? 20 : 15, w: 0, src: 'par défaut' }; };
  const equipeDu = j => { const ids = new Set(G.d.heures.filter(h => h.jour === j).map(h => h.emp)); return G.d.employes.filter(e => e.actif !== false && ids.has(e.id) && (e.boutique === AT() || e.boutique === 'deux')); };
  const tauxCharge = () => { const l = G.d.employes.filter(e => e.actif !== false && e.taux > 0 && (e.boutique === AT() || e.boutique === 'deux')); return (l.length ? l.reduce((s, e) => s + e.taux, 0) / l.length : 13) * (1 + (G.d.reglages.charges || 0) / 100); };
  /* a task of many batches is split between cooks (each part pays its own set-up) when that shortens it: parts ≈ 90 min of work at least */
  const tachesProd = (aFaire, separe, K, seuil = 90) => { const G_ = {}, surplus = [];
    const ajouter = (gid, o, n, parFournee) => { const m = Number.isFinite(seuil) ? Math.max(1, Math.min(n, K, Math.floor(parFournee * n / seuil))) : 1; G_[gid] = [];
      for (let i = 0, reste = n; i < m; i++) { const k = Math.ceil(reste / (m - i)); reste -= k;
        G_[gid].push({ ...o, nTot: n, id: m > 1 ? gid + '#' + (i + 1) : gid, groupe: gid, a: parFournee * k + SETUP, detail: m > 1 ? `${k} fournée(s) sur ${n} · partie ${i + 1}/${m}` : o.detail }); } };
    const base = (pid, q, suffixe, pr) => { const p = prepa(pid); if (!p) return; const n = Math.max(1, Math.ceil(q / p.qte - 1e-9)), t = tempsDe(p, 'prep');
      ajouter('p:' + pid + suffixe, { ref: pid, type: 'prep', nom: p.nom, detail: `${n} fournée(s) · ${qte(q, p.unite)}`, w: t.w, src: t.src, depsG: (p.lignes || []).map(([r]) => r).filter(r => pr[r]).map(r => 'p:' + r + suffixe) }, n, t.a);
      const reste = n * p.qte - q; if (!separe && reste > p.qte * 0.05) surplus.push({ p, reste }); };
    const plat = (rid, n, suffixe, pr) => { const r = rec(rid), N = r.lot > 0 ? r.lot : 10, k = Math.ceil(n / N - 1e-9), t = tempsDe(r, 'rec');
      ajouter('r:' + rid + suffixe, { ref: rid, type: 'rec', nom: r.nom, detail: `${nb(n, 0)} portions · ${k} fournée(s)`, w: t.w, src: t.src, depsG: (r.lignes || []).map(([x]) => x).filter(x => pr[x]).map(x => 'p:' + x + suffixe) }, k, t.a); };
    const L = Object.entries(aFaire).filter(([rid, n]) => rec(rid) && n > 0);
    if (separe) for (const [rid, n] of L) { const pr = prepas(rec(rid).lignes, n), s = '@' + rid; for (const [pid, q] of Object.entries(pr)) base(pid, q, s, pr); plat(rid, n, s, pr); }
    else { const pr = prepasDe(Object.fromEntries(L)); for (const [pid, q] of Object.entries(pr)) base(pid, q, '', pr); for (const [rid, n] of L) plat(rid, n, '', pr); }
    const T = {}; for (const parts of Object.values(G_)) for (const x of parts) T[x.id] = { ...x, deps: x.depsG.flatMap(g => (G_[g] || []).map(y => y.id)) };
    return { T, surplus, groupes: G_ }; };
  const ordonnancer = (T, K) => { const L = Object.values(T), memo = {}, succ = {}; L.forEach(t => t.deps.forEach(d => (succ[d] = succ[d] || []).push(t)));
    const rang = t => memo[t.id] ?? (memo[t.id] = t.a + t.w + Math.max(0, ...(succ[t.id] || []).map(rang)));
    const libre = Array(Math.max(1, K)).fill(0), fait = {}, ordre = [];
    while (ordre.length < L.length) { const c = libre.indexOf(Math.min(...libre)), prets = L.filter(t => !fait[t.id] && t.deps.every(d => fait[d])).map(t => ({ t, pret: Math.max(0, ...t.deps.map(d => fait[d].fin)) }));
      if (!prets.length) break; const dispo = prets.filter(x => x.pret <= libre[c] + 1e-9), x = (dispo.length ? dispo : prets.filter(y => y.pret === Math.min(...prets.map(z => z.pret)))).sort((a, b) => rang(b.t) - rang(a.t))[0];
      const deb = Math.max(x.pret, libre[c]), finA = deb + x.t.a; libre[c] = finA; fait[x.t.id] = { ...x.t, cuisinier: c, deb, finA, fin: finA + x.t.w, rang: rang(x.t) }; ordre.push(fait[x.t.id]); }
    return { ordre, fin: Math.max(0, ...ordre.map(x => x.fin)), actif: L.reduce((s, t) => s + t.a, 0), n: L.length }; };
  /* strategies tried: no split, parts of ≥ 90 min, parts of ≥ 45 min; kept: earliest end, then least work */
  const planProd = (aFaire, K) => { const essais = [Infinity, 90, 45].map(seuil => { const g = tachesProd(aFaire, false, K, seuil); return { seuil, g, P: ordonnancer(g.T, K) }; })
      .sort((a, b) => a.P.fin - b.P.fin || a.P.actif - b.P.actif), { g, P, seuil } = essais[0], s = tachesProd(aFaire, true, K, seuil), S = ordonnancer(s.T, K);
    const ing_ = Object.entries(aFaire).reduce((t, [rid, n]) => t + (rec(rid) ? cout1(rec(rid)) * n : 0), 0), mo = P.actif / 60 * tauxCharge(), port = Object.values(aFaire).reduce((a, b) => a + b, 0);
    return { ...P, S, surplus: g.surplus, ing: ing_, mo, port, partages: Object.entries(g.groupes).filter(([gid, parts]) => parts[0].type === 'prep' && new Set(Object.values(g.T).filter(u => u.type === 'rec' && u.depsG.includes(gid)).map(u => u.groupe)).size >= 2)
      .map(([gid, parts]) => ({ nom: parts[0].nom, detail: parts.length > 1 ? `${parts[0].nTot} fournée(s), en ${parts.length} parties` : parts[0].detail, plats: new Set(Object.values(g.T).filter(u => u.type === 'rec' && u.depsG.includes(gid)).map(u => u.groupe)).size })),
      decoupes: Object.values(g.groupes).filter(parts => parts.length > 1).map(parts => ({ nom: parts[0].nom, n: parts.length })) }; };
  const hhmm = (debut, m) => { const [h, mi] = debut.split(':').map(Number), x = Math.round(h * 60 + mi + m); return `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const duree = m => m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`;
  const prodCarte = (j, besoinsJour) => { if (!platsVisible()) return '';
    const src = G.prodSrc || (Object.keys(besoinsJour).length ? 'besoins' : 'prevision'), R = src === 'prevision' ? avecShop('deux', rythme) : null;
    const aFaire = src === 'besoins' ? besoinsJour : Object.fromEntries(G.d.recettes.map(r => [r.id, Math.round(prevoir(R, r, j, 'deux'))]).filter(([, n]) => n > 0));
    const eq = equipeDu(j), K = G.prodK || Math.max(1, eq.length || 2), debut = G.prodDebut || '07:00';
    const tete = `<div class="g-tete"><h2>Production Manager · ${frc(j)}</h2><div class="rang"><label>Base <select id="pm-src"><option value="besoins"${src === 'besoins' ? ' selected' : ''}>Besoins saisis</option><option value="prevision"${src === 'prevision' ? ' selected' : ''}>Prévision des ventes</option></select></label>
      <label>Cuisiniers <input id="pm-k" type="number" min="1" max="20" step="1" value="${K}"></label><label>Début <input id="pm-debut" type="time" value="${debut}"></label></div></div>`;
    if (!Object.keys(aFaire).length) return `<section class="carte" id="pm">${tete}<p class="aide">Rien à produire ce jour-là : saisissez les besoins par point ou choisissez « Prévision des ventes ».</p></section>`;
    const P = planProd(aFaire, K), gagne = Math.max(0, P.S.fin - P.fin), coutT = P.ing + P.mo, estimes = [...new Map(P.ordre.filter(t => t.src !== 'saisi').map(t => [t.type + t.ref, t])).values()];
    const noms = [...Array(K)].map((_, c) => eq[c] ? esc(eq[c].nom.replace(/\s*\(démo\)/, '')) : `Cuisinier ${c + 1}`), pct = m => (m / P.fin * 100).toFixed(2);
    const conseils = [];
    const longs = [...new Map(P.ordre.filter(t => t.w >= 60).sort((a, b) => a.deb - b.deb).map(t => [t.groupe || t.id, t])).values()].slice(0, 3); if (longs.length) conseils.push(`Lancez d’abord ${longs.map(t => `<b>${esc(t.nom)}</b> (${duree(t.w)} d’attente)`).join(', ')} : pendant l’attente, l’équipe avance le reste.`);
    P.partages.slice(0, 4).forEach(t => conseils.push(`<b>${esc(t.nom)}</b> : une seule session pour ${t.plats} plats (${esc(t.detail)}).`));
    P.decoupes.slice(0, 3).forEach(x => conseils.push(`<b>${esc(x.nom)}</b> : partagé entre ${x.n} cuisiniers pour finir plus tôt.`));
    P.surplus.slice(0, 3).forEach(x => conseils.push(`Fournée entière de <b>${esc(x.p.nom)}</b> : il restera ${qte(x.reste, x.p.unite)}, à utiliser demain ou à réduire.`));
    const charge = noms.map((_, c) => P.ordre.filter(t => t.cuisinier === c).reduce((s, t) => s + t.a, 0)); if (K > 1 && Math.max(...charge) > 1.5 * Math.min(...charge)) conseils.push(`Charge inégale (${charge.map(duree).join(' / ')}) : les tâches restantes dépendent d’une préparation ; préparez-la plus tôt la veille si possible.`);
    if (P.fin > 8 * 60) conseils.push(`La production dépasse 8 h : ajoutez un cuisinier ou préparez les bases longues la veille.`);
    if (estimes.length) conseils.push(`${estimes.length} temps sont des estimations : saisissez vos temps réels ci-dessous pour un plan exact.`);
    G.prodDernier = { P, noms: noms.map(n => n.replace(/&[^;]+;/g, '')), debut, K, coutT };
    const graduations = [...Array(Math.ceil(P.fin / 60) + 1)].map((_, h) => h * 60).filter(m => m <= P.fin).map(m => `<span style="left:${pct(m)}%">${hhmm(debut, m)}</span>`).join('');
    return `<section class="carte" id="pm">${tete}
      <p class="aide">Les bases communes à plusieurs plats sont faites une seule fois pour toute la journée, puis l’ordre des tâches est calculé pour finir au plus tôt : à chaque cuisinier libre, la tâche prête dont la chaîne est la plus longue ; pendant une cuisson ou une marinade, le cuisinier passe à la suite. ${eq.length ? `Équipe du jour à ${SHOPS[AT()]} : ${eq.map(e => esc(e.nom)).join(', ')}.` : 'Aucun planning ce jour-là dans l’onglet Équipe : nombre de cuisiniers à saisir.'}</p>
      ${kpi([['Fin de production', hhmm(debut, P.fin), `${duree(P.fin)} · ${K} cuisinier(s)`], ['Travail en cuisine', duree(P.actif), `${P.n} tâches · ${nb(P.port, 0)} portions`],
        ['Coût du jour', eur(coutT), `ingrédients ${eur(P.ing)} + main-d’œuvre ${eur(P.mo)} · ${eur(coutT / Math.max(1, P.port))}/portion`], ['Gagné vs plat par plat', duree(Math.max(0, P.S.actif - P.actif)) + ' de travail', `${Math.max(0, P.S.n - P.n)} mise(s) en place évitée(s) · ${gagne > 0 ? `fin ${duree(gagne)} plus tôt` : 'même heure de fin (la chaîne la plus longue décide)'} · ${eur(Math.max(0, P.S.actif - P.actif) / 60 * tauxCharge())} économisés`]])}
      <div class="pm-gantt" role="img" aria-label="Planning de production par cuisinier">${noms.map((nm, c) => `<div class="pm-ligne"><span class="pm-qui">${nm}</span><div class="pm-piste">${P.ordre.filter(t => t.cuisinier === c).map(t => `<i class="pm-t ${t.type}" style="left:${pct(t.deb)}%;width:${pct(t.a)}%" title="${hhmm(debut, t.deb)}–${hhmm(debut, t.finA)} · ${esc(t.nom)} · ${esc(t.detail)}"><b>${esc(t.nom)}</b></i>${t.w ? `<i class="pm-w" style="left:${pct(t.finA)}%;width:${pct(t.w)}%" title="Attente ${duree(t.w)} (cuisson, repos) : ${esc(t.nom)}, jusqu’à ${hhmm(debut, t.fin)}"></i>` : ''}`).join('')}</div></div>`).join('')}
        <div class="pm-ligne pm-heures"><span></span><div class="pm-piste">${graduations}</div></div></div>
      <p class="pm-legende"><i class="pm-t prep"></i> base <i class="pm-t rec"></i> plat (assemblage, cuisson, service) <i class="pm-w"></i> attente sans cuisinier</p>
      ${conseils.length ? `<details class="at-plie"><summary><b>Conseils (${conseils.length})</b> <small>${conseils[0]}</small></summary><ul class="pm-conseils">${conseils.slice(1).map(c => `<li>${c}</li>`).join('')}</ul></details>` : ''}
      <details class="pm-ordre"><summary>Ordre des tâches (${P.n})</summary><div class="v-defile"><table class="v-tab"><thead><tr><th>Début</th><th>Fin</th><th>Qui</th><th>Tâche</th><th>Quantité</th><th>Attente</th></tr></thead><tbody>${P.ordre.slice().sort((a, b) => a.deb - b.deb).map(t => `<tr><td>${hhmm(debut, t.deb)}</td><td>${hhmm(debut, t.fin)}</td><td>${noms[t.cuisinier]}</td><td>${t.type === 'prep' ? 'Base · ' : ''}<b>${esc(t.nom)}</b>${t.src !== 'saisi' ? `<small>temps ${t.src}</small>` : ''}</td><td>${esc(t.detail)}</td><td>${t.w ? duree(t.w) : '–'}</td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" id="pm-imp">Imprimer la feuille de production</button></div></details>
      <details class="pm-temps"${estimes.length && G.prodTempsOuvert ? ' open' : ''}><summary>Temps par fournée (minutes) : ${estimes.length ? `${estimes.length} à vérifier` : 'tous saisis'}</summary>
        <p class="aide">Travail = temps où un cuisinier est occupé pour une fournée ; attente = cuisson, marinade ou repos sans cuisinier. ${SETUP} min de mise en place et de nettoyage sont ajoutées par tâche.</p>
        <form id="pm-tf"><div class="v-defile"><table class="v-tab"><thead><tr><th>Base ou plat</th><th>Fournée</th><th>Travail</th><th>Attente</th><th>Source</th></tr></thead><tbody>${[...new Map(P.ordre.map(t => [t.type + t.ref, t])).values()].sort((a, b) => (a.type === b.type ? a.nom.localeCompare(b.nom) : a.type === 'prep' ? -1 : 1)).map(t => { const x = t.type === 'prep' ? prepa(t.ref) : rec(t.ref), tp = tempsDe(x, t.type);
          return `<tr data-pm-t="${t.type}:${t.ref}"><td>${t.type === 'prep' ? 'Base · ' : ''}${esc(x.nom)}</td><td>${t.type === 'prep' ? qte(x.qte, x.unite) : nb(x.lot > 0 ? x.lot : 10, 0) + ' portions'}</td><td><input name="a" type="number" min="1" max="1440" step="1" value="${tp.a}" aria-label="Minutes de travail"></td><td><input name="w" type="number" min="0" max="2880" step="5" value="${tp.w}" aria-label="Minutes d’attente"></td><td class="${tp.src === 'saisi' ? 'up' : ''}">${tp.src}</td></tr>`; }).join('')}</tbody></table></div>
        <button class="btn vert">Enregistrer les temps</button></form></details>
      <div class="rang"><button type="button" id="pm-ia">Demander l’avis de l’IA</button><small>facultatif : envoie ce plan (plats, quantités, temps, équipe) à l’IA réglée dans l’onglet Ventes</small></div><div id="pm-ia-r" class="pm-ia" hidden></div></section>`; };
  const brancherProd = j => { if (!$('#pm')) return;
    $('#pm-src').onchange = e => { G.prodSrc = e.target.value; rendre(); };
    $('#pm-k').onchange = e => { G.prodK = Math.min(20, Math.max(1, Math.round(+e.target.value) || 1)); rendre(); };
    $('#pm-debut').onchange = e => { if (/^\d\d:\d\d$/.test(e.target.value)) { G.prodDebut = e.target.value; rendre(); } };
    const tf = $('#pm-tf'); if (tf) tf.onsubmit = A().action(async e => { e.preventDefault(); let n = 0;
      $$('[data-pm-t]').forEach(tr => { const [type, ref] = tr.dataset.pmT.split(':'), x = type === 'prep' ? prepa(ref) : rec(ref), a = Math.round(+tr.querySelector('[name=a]').value), w = Math.round(+tr.querySelector('[name=w]').value);
        if (!x || !(a > 0)) return; x.minutes = Math.min(1440, a); x.attente = Math.min(2880, Math.max(0, w || 0)); n++; });
      G.prodTempsOuvert = true; await sauver('preparations', 'recettes'); rendre(); A().dire(`${n} temps enregistrés : le plan est recalculé.`); });
    /* print sheet and AI summary come from the computed plan (the task table may be folded) */
    const lignesPlan = () => { const D = G.prodDernier; return D ? D.P.ordre.slice().sort((a, b) => a.deb - b.deb).map(t => [hhmm(D.debut, t.deb), hhmm(D.debut, t.fin), D.noms[t.cuisinier], (t.type === 'prep' ? 'Base · ' : '') + t.nom, t.detail, t.w ? duree(t.w) : '–']) : []; };
    const imp = $('#pm-imp'); if (imp) imp.onclick = () => { const rows = lignesPlan().map(l => `<tr>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
      imprimer('Feuille de production', `<h1>Feuille de production · ${esc(frc(j))} · atelier ${esc(SHOPS[AT()])}</h1><table><tr><th>Début</th><th>Fin</th><th>Qui</th><th>Tâche</th><th>Quantité</th><th>Attente</th></tr>${rows}</table>`); };
    /* the AI button exists only when there is something to produce (server 2 error, owner screenshot 4 Dec 2026) */
    if ($('#pm-ia')) $('#pm-ia').onclick = A().action(async () => { const D = G.prodDernier; if (!D) return; const P = D.P;
      const resume = `Atelier ${SHOPS[AT()]}, ${frc(j)}, ${D.K} cuisinier(s), début ${D.debut}. Fin ${hhmm(D.debut, P.fin)} (${duree(P.fin)}), travail ${duree(P.actif)}, ${nb(P.port, 0)} portions, coût ${eur(D.coutT)} (ingrédients ${eur(P.ing)}, main-d’œuvre ${eur(P.mo)}). Plat par plat : fin ${duree(P.S.fin)}, ${P.S.n} tâches.\nTâches (début | fin | qui | tâche | quantité | attente) :\n${lignesPlan().map(l => l.join(' | ')).join('\n')}`;
      const r = await A().api('ia/production', { resume: resume.slice(0, 12000) }), box = $('#pm-ia-r'); box.hidden = false; box.textContent = r.texte || 'Pas de réponse.'; }); };
  const atelier = () => {
    const j = G.atJour = G.atJour || plus(auj(), 1), pts = pointsActifs(), tot = totauxJour(j), nTot = Object.values(tot).reduce((a, b) => a + b, 0);
    const deja = G.d.lots.filter(l => l.jour === j && l.statut !== 'perdu'), fait = Object.fromEntries(deja.map(l => [l.recette, true]));
    const aFaire = Object.fromEntries(Object.entries(tot).filter(([rid, n]) => n > 0 && !fait[rid])), bes = besoins(aFaire), pr = prepasDe(aFaire);
    const manques = Object.entries(bes).map(([id, q]) => ({ i: ing(id), q, s: stockAt(ing(id)) })).filter(x => x.i).sort((a, b) => (b.q - b.s) - (a.q - a.s));
    const recents = G.d.lots.filter(l => l.jour >= plus(auj(), -14) || l.statut === 'produit').sort((a, b) => b.jour.localeCompare(a.jour) || a.id.localeCompare(b.id));
    const dlcRisque = G.d.lots.filter(l => l.statut !== 'perdu' && l.dlc && l.dlc <= plus(auj(), 1) && l.dlc >= plus(auj(), -3));
    const m = mois(auj()), pertesM = valeurPertesMois(m), nomPt = id => (G.d.destinations.find(d => d.id === id) || {}).nom || id;
    const E = platsVisible();
    if (G.vueCmd && E) return pageCmd();
    const v1 = `<h1>Atelier</h1>${uiAt() === 'v1' ? blocWorkflow() : ''}${bandeau()}
      <nav class="at-nav" aria-label="Sections de l’Atelier">${[['at-min-etat', 'Stock vs minimum'], ['plats', '1 Plats et réassort'], ['at-cmd', '2 Commandes'], ['at-dlc', '3 À vendre'], ['at-ventes', '4 Ventes'], ['at-planning', '5 Planning'], ['fiches', '6 Fiches'], ['at-outils', '7 Outils']].filter(([id]) => E || ['at-planning', 'at-outils'].includes(id)).map(([id, t]) => `<a href="#${id}" data-at-va="${id}">${t}</a>`).join('')}</nav>
      ${uiAt() === 'v1' ? blocRuptures() : ''}
      ${E ? etatMinimums() : ''}
      ${E ? resumeAtelier() : ''}
      ${secReaprov()}
      ${secCommandes()}
      ${secDlc2()}
      ${E ? secVentes() : ''}
      <div class="g-tete at-h" id="at-planning"><h2>5 · Planning de la cuisine</h2><div class="rang"><button type="button" data-aj="-1" aria-label="Jour précédent">‹</button><label>Jour <input type="date" id="a-jour" value="${j}"></label><button type="button" data-aj="1" aria-label="Jour suivant">›</button></div></div>
      ${G.d.reglages.auto ? '<p class="v-demo">La déduction automatique du stock à la vente est active : pour les plats produits ici, l’atelier retire déjà les ingrédients au lancement. Pour ne pas les compter deux fois, utilisez l’un ou l’autre (onglet Stock).</p>' : ''}
      <details class="carte at-plie" id="at-besoins"${G.besoinsOuvert ? ' open' : ''}><summary><b>Besoins par point</b> · ${nb(nTot, 0)} portion(s) le ${frc(j)} <small>remplis par « Commander » (section 1), modifiables ici</small></summary>
        <p class="aide">Portions à livrer à chaque point ce jour-là. « Remplir depuis les ventes » : moyenne du même jour de la semaine sur 4 semaines × saisonnalité × pics.</p>
        <div class="v-defile"><table class="v-tab a-mat"><thead><tr><th>Plat</th>${pts.map(p => `<th>${esc(p.nom)}<small>${TYPES[p.type].split(' ')[0]}</small></th>`).join('')}<th>Total</th></tr></thead><tbody>${G.d.recettes.map(r => `<tr><td><b>${esc(r.nom)}</b>${fait[r.id] ? '<small class="up">lot produit</small>' : ''}</td>${pts.map(p => { const q = besoinDe(j, p.id)[r.id] || ''; return `<td><input type="number" min="0" max="5000" step="1" data-ar="${r.id}" data-ad="${p.id}" value="${q}" aria-label="${esc(r.nom)} pour ${esc(p.nom)}"></td>`; }).join('')}<td><b>${nb(tot[r.id] || 0, 0)}</b></td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" id="a-remplir">Remplir depuis les ventes</button><button type="button" class="lien" id="a-vider">Tout effacer pour ce jour</button></div></details>
      <section class="carte"><h2>Ordre de production · ${frc(j)} · atelier ${SHOPS[AT()]}</h2>
        ${Object.keys(aFaire).length ? `<div class="v-grille"><div><h3>Plats</h3><table class="v-tab"><tbody>${Object.entries(aFaire).map(([rid, n]) => `<tr><td>${esc(rec(rid).nom)}</td><td><b>${nb(n, 0)}</b> portions${rec(rid).lot > 0 ? ` <small>(${Math.ceil(n / rec(rid).lot)} fournée(s))</small>` : ''}</td></tr>`).join('')}</tbody></table>
          <h3>Préparations de base</h3>${Object.keys(pr).length ? `<table class="v-tab"><tbody>${Object.entries(pr).map(([id, q]) => `<tr><td>${esc(prepa(id).nom)}</td><td><b>${qte(q, prepa(id).unite)}</b></td></tr>`).join('')}</tbody></table>` : '<p class="aide">Aucune préparation partagée.</p>'}</div>
          <div><h3>Ingrédients (stock de l’atelier)</h3><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Besoin</th><th>En stock</th><th>Manque</th></tr></thead><tbody>${manques.map(x => `<tr class="${x.q > x.s ? 'g-manque' : ''}"><td>${esc(x.i.nom)}</td><td>${qte(x.q, x.i.unite)}</td><td>${qte(x.s, x.i.unite)}</td><td>${x.q > x.s ? `<b>${qte(x.q - x.s, x.i.unite)}</b> <small>${esc(x.i.fournisseur || '')}</small>` : '–'}</td></tr>`).join('')}</tbody></table>
          ${manques.some(x => x.q > x.s) ? '<p class="aide">Les manques sont aussi dans les bons de commande de l’onglet Stock.</p>' : ''}</div></div>
          <form class="g-form" id="a-lancer-f"><label>Opérateur<input name="op" maxlength="60" placeholder="Prénom"></label><button class="btn vert">Lancer la production (${Object.keys(aFaire).length} lot(s))</button></form>
          <p class="aide">Crée un lot par plat (numéro, date, DLC selon la durée de conservation du plat, opérateur), retire les ingrédients du stock de l’atelier et prépare les envois selon les besoins.</p>`
          : `<p>${nTot ? 'Tous les lots de ce jour sont produits.' : 'Rien à produire ce jour-là : cliquez « Commander » dans la section 1, ou ouvrez « Besoins par point » ci-dessus.'}</p>`}</section>
      ${prodCarte(j, aFaire)}
      ${fichesCarte()}
      <details class="at-outils" id="at-outils"${G.outils ? ' open' : ''}><summary>7 · Autres outils : points de distribution, lots et envois, pertes <small>${pts.length} point(s) · pertes du mois ${eur(pertesM)}</small></summary>
      ${ptsCarte()}
      ${lotsCarte(j)}
      ${pertesCarte()}</details>`;
    return E && uiAt() === 'v6' ? pageV6(v1) : E && uiAt() === 'v5' ? pageV5(v1) : E && uiAt() === 'v2' ? pageV2(v1) : (E ? choixUi() : '') + v1;
  };


  /* ═════════ MA BOUTIQUE: the store manager's page (owner, 5 Dec 2026) and the Boon Brain end-of-life rules ═════════ */
  const moiU = () => (((A().etat && A().etat()) || {}).moi || {});
  const moiB = () => ['sophia', 'antibes'].includes(moiU().boutique) ? moiU().boutique : '';
  const heureP = () => { const [h, m] = new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false }).split(':').map(Number); return h + (m || 0) / 60; };
  const fermeP = b => Math.max(...(SERV6[b] || [['', 21]]).map(x => x[1]));
  /* x = share of the last-day portions that would be left at closing; fin = last 3 hours before closing */
  /* order history (owner, 5 Dec 2026): ordered on, expected (supplier lead time), received on, delay, or missed when the expected day has passed */
/* SUPPLIER HOLIDAYS (owner, 5 Dec 2026: "so we can stock during supplier holidays"): closures stored on the supplier card as
     "AAAA-MM-JJ:AAAA-MM-JJ;…". A delivery expected during a closure moves to the day after; the last order day to be delivered
     before the closure = first closed day − lead time − 1. */
  const congesDe = f => String((f && f.conges) || '').split(';').map(x => x.split(':')).filter(p => /^\d{4}-\d\d-\d\d$/.test(p[0]) && /^\d{4}-\d\d-\d\d$/.test(p[1] || '') && p[0] <= p[1]);
  const fermeF = (nom, j) => congesDe((G.d.fournisseurs || []).find(x => x.nom === nom)).some(([a, z]) => j >= a && j <= z);
  const congesJ = j => (G.d.fournisseurs || []).filter(f => congesDe(f).some(([a, z]) => j >= a && j <= z));
  const delaiF = f => f.delai || Math.max(0, ...G.d.ingredients.filter(i => i.fournisseur === f.nom).map(i => i.delai || 0));
  const congesProches = (n = 45) => { const A = auj(), L = []; (G.d.fournisseurs || []).forEach(f => congesDe(f).forEach(([a, z]) => { if (z >= A && a <= plus(A, n)) L.push({ f, a, z, jours: ecartJ(a, z) + 1, dernier: plus(a, -delaiF(f) - 1) }); })); return L.sort((x, y) => x.a.localeCompare(y.a)); };
  const congesBloc = () => { const P = congesProches(45), A = auj(), adm = estAdmin(), L = fournisseursListe(), n = L.reduce((t, x) => t + congesDe(x.f).length, 0);
    return `<div class="c6-conges" id="v6-conges">${P.length ? `<ul class="c6-al">${P.map(x => `<li class="${x.dernier <= plus(A, 2) ? 'urg' : ''}">🏖️ <b>${esc(x.f.nom)}</b> fermé du ${fr(x.a)} au ${fr(x.z)} (${x.jours} j) : <b>stocker avant</b>, dernière commande ${x.dernier < A ? `<span class="down">dépassée : appeler le secours${x.f.secours ? ' (' + esc(x.f.secours) + ')' : ''}</span>` : 'le ' + fr(x.dernier)} pour ${x.jours} jour(s) de fermeture.</li>`).join('')}</ul>` : ''}
      <details class="v6-plus"${G.cgOuv ? ' open' : ''} data-cg-fold><summary>🏖️ Congés des fournisseurs (${n} période(s))</summary><div class="v-defile"><table class="v-tab c6-cg"><thead><tr><th>Fournisseur</th><th>Fermetures</th>${adm ? '<th>Ajouter une fermeture</th>' : ''}</tr></thead><tbody>${L.map((x, i) => `<tr><td><b>${esc(x.f.nom)}</b><small>délai ${x.delai} j</small></td><td>${congesDe(x.f).map(([a, z], k) => `<span class="pl-st">${fr(a)} → ${fr(z)}${adm ? ` <button type="button" class="lien" data-cg-del="${i}:${k}" aria-label="Supprimer cette fermeture">✕</button>` : ''}</span>`).join(' ') || '–'}</td>${adm ? `<td><input type="date" data-cg-a="${i}" aria-label="Fermé du"> <input type="date" data-cg-z="${i}" aria-label="au"> <button type="button" class="btn" data-cg-add="${i}">Ajouter</button></td>` : ''}</tr>`).join('') || '<tr><td colspan="3">Aucun fournisseur.</td></tr>'}</tbody></table></div>
      <p class="aide">Pendant les congés d’un fournisseur, ses livraisons attendues sont décalées après la réouverture, et l’app rappelle la dernière date de commande pour stocker avant.</p></details></div>`; };
  const brancherConges = () => { const L = fournisseursListe(), fo = $('[data-cg-fold]'); if (fo) fo.ontoggle = () => { G.cgOuv = fo.open; };
    const save = async (x, list) => { let f = G.d.fournisseurs.find(y => y.nom === x.f.nom); if (!f) { f = { ...x.f, id: uid('f'), delai: x.delai }; G.d.fournisseurs.push(f); }
      f.conges = list.map(p => p.join(':')).join(';').slice(0, 400); G.memo = null; G.cgOuv = true; await sauver('fournisseurs'); G.ancre6 = '#v6-cal'; rendre(); };
    $$('[data-cg-add]').forEach(b => { b.onclick = A().action(async () => { const i = +b.dataset.cgAdd, x = L[i], a = $(`[data-cg-a="${i}"]`).value, z = $(`[data-cg-z="${i}"]`).value || a;
      if (!a) return A().dire('Choisir la date de début de la fermeture.', false); if (z < a) return A().dire('La fin est avant le début.', false);
      await save(x, [...congesDe(x.f), [a, z]].sort((p, q) => p[0].localeCompare(q[0]))); A().dire(`Congés de ${x.f.nom} enregistrés.`); }); });
    $$('[data-cg-del]').forEach(b => { b.onclick = A().action(async () => { const [i, k] = b.dataset.cgDel.split(':').map(Number), x = L[i]; await save(x, congesDe(x.f).filter((_, n) => n !== k)); }); }); };
  const delaiCmd = c => { const f = (G.d.fournisseurs || []).find(x => x.nom === c.fournisseur); return (f && f.delai) || Math.max(0, ...c.lignes.map(([id]) => (ing(id) || {}).delai || 0)); };
  const suiviCmd = c => { const cmd = c.confirme || c.jour, A = auj(); let att = plus(cmd, delaiCmd(c)); for (let k = 0; k < 90 && fermeF(c.fournisseur, att); k++) att = plus(att, 1);
    if (c.statut === 'annulee') return { cmd, att, cls: '', txt: 'Annulée', k: 'annulee' };
    if (c.statut === 'recue') { const e = ecartJ(att, c.recue || att); return e > 0 ? { cmd, att, e, cls: 'g-manque', txt: `En retard de ${e} j`, k: 'retard' } : { cmd, att, e, cls: 'ok', txt: e < 0 ? `À l’heure (${-e} j d’avance)` : 'À l’heure', k: 'heure' }; }
    const e = ecartJ(att, A); return e > 0 ? { cmd, att, e, cls: 'g-manque', txt: `Manquée : pas reçue, ${e} j de retard`, k: 'manquee' } : { cmd, att, cls: '', txt: e === 0 ? 'En route, attendue aujourd’hui' : 'En route', k: 'route' }; };
  /* production and delivery calendar (owner, 5 Dec 2026: "production and shipping calendar" at the top of the Atelier): 14 days from today,
     kitchen days at Sophia, trips to Antibes, supplier deliveries expected (lead time), late ones in red on today, closed days */
  const periode6 = () => { const A = auj(), vue = G.c6vue || '2s', dec = G.c6dec || 0, lundi = j => plus(j, -jw(j));
    let jours, titre, mois = '';
    if (vue === 'mois') { const d = new Date(A + 'T12:00:00Z'); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + dec); const m0 = d.toISOString().slice(0, 10), e = new Date(d); e.setUTCMonth(e.getUTCMonth() + 1); const fin = plus(e.toISOString().slice(0, 10), -1), deb = lundi(m0);
      jours = Array.from({ length: Math.ceil((ecartJ(deb, fin) + 1) / 7) * 7 }, (_, k) => plus(deb, k)); mois = m0.slice(0, 7); titre = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }
    else if (vue === 'semaine') { const deb = plus(lundi(A), 7 * dec); jours = Array.from({ length: 7 }, (_, k) => plus(deb, k)); titre = `semaine du ${jc6(deb)} au ${jc6(plus(deb, 6))}`; }
    else { const deb = plus(A, 14 * dec); jours = Array.from({ length: 14 }, (_, k) => plus(deb, k)); titre = dec ? `du ${jc6(deb)} au ${jc6(plus(deb, 13))}` : '14 prochains jours'; }
    return { A, vue, dec, jours, titre, mois }; };
  const barre6 = () => { const { vue, dec, titre } = periode6();
    const vb = (k, t) => `<button type="button" class="sm6-chip${vue === k ? ' on' : ''}" data-c6-vue="${k}" aria-pressed="${vue === k}">${t}</button>`;
    return `<div class="c6-barre"><span class="c6-vues">${vb('semaine', 'Semaine')}${vb('2s', '2 semaines')}${vb('mois', 'Mois')}</span><span class="c6-nav"><button type="button" class="btn" data-c6-nav="-1" aria-label="Période précédente">‹</button><b class="c6-titre">${titre}</b><button type="button" class="btn" data-c6-nav="1" aria-label="Période suivante">›</button>${dec ? '<button type="button" class="lien" data-c6-nav="0">Aujourd’hui</button>' : ''}</span></div>`; };
  const cal6 = R => { const { A, vue, dec, jours, titre, mois } = periode6();
    const env = G.d.commandes.filter(c => c.statut === 'envoyee').map(c => ({ c, s: suiviCmd(c) })), rec = G.d.commandes.filter(c => c.statut === 'recue' && c.recue);
    const cell = j => { const w = jw(j), cu = V6.cuisine.includes(w), tr = V6.tour.includes(w), so = ouvert6('sophia', j), an = ouvert6('antibes', j), passe = j < A, it = [];
      if (cu) it.push(`<li class="c6-prod${j === R.P ? ' c6-proch' : ''}">🍳 Production${j === R.P ? ' · prochaine' : ''}</li>`);
      if (tr) it.push(`<li class="c6-liv${j === R.T ? ' c6-proch' : ''}">🚚 Livraison Antibes${j === R.T ? ' · prochaine' : ''}</li>`);
      if (joursFrais().includes(w)) it.push('<li class="c6-four">🥬 Livraison frais</li>');
      if (w === jourCmd() - 1) it.push('<li class="c6-four">📦 Livraison sec, surgelé</li>');
      G.d.commandes.filter(c => (c.statut === 'envoyee' || c.statut === 'recue') && (c.confirme || c.jour) === j).forEach(c => it.push(`<li class="c6-cmd">🛒 Commande ${esc(c.fournisseur || '')}</li>`));
      if (j === A) G.d.commandes.filter(c => c.statut === 'panier').forEach(c => it.push(`<li class="c6-cmd c6-apasser">🛒 ${esc(c.fournisseur || '')} : à commander (panier)</li>`));
      congesJ(j).forEach(f => it.push(`<li class="c6-conge">🏖️ ${esc(f.nom)} fermé</li>`));
      if (!passe) env.filter(x => x.s.att === j || (j === A && x.s.att < A)).forEach(x => it.push(`<li class="c6-four${x.s.att < A ? ' c6-retard' : ''}">📦 ${esc(x.c.fournisseur || 'Fournisseur')}${x.s.att < A ? ` · en retard (attendue le ${fr(x.s.att)})` : ''}</li>`));
      rec.filter(c => c.recue === j && j <= A).forEach(c => it.push(`<li class="c6-four c6-recu">📦 ${esc(c.fournisseur || 'Fournisseur')} · reçue</li>`));
      const ferme = [!so && 'Sophia', !an && 'Antibes'].filter(Boolean), hors = mois && j.slice(0, 7) !== mois;
      /* figures (owner: "past weeks and future weeks predictions based on sales averages"): past days = portions sold per shop
         (till and online sales), today and later = forecast per shop from the same-weekday averages the planner uses */
      const nums = passe ? (() => { const v = BS.map(b => [b, vendu6(b, j)]); totV += v.reduce((t, x) => t + x[1], 0); return v.some(x => x[1]) ? `<div class="c6-n c6-vendu" title="Portions vendues">vendu ${v.filter(x => x[1]).map(([b, q]) => `${nomB6(b)} <b>${nb(q, 0)}</b>`).join(' · ')}</div>` : '<div class="c6-n c6-rien">aucune vente</div>'; })()
        : (() => { const v = BS.map(b => [b, prevB6(b, j)]).filter(x => x[1] > 0); totP += v.reduce((t, x) => t + x[1], 0); return v.length ? `<div class="c6-n c6-prev" title="Portions prévues (moyenne des mêmes jours de semaine)">≈ ${v.map(([b, q]) => `${nomB6(b)} <b>${nb(q, 0)}</b>`).join(' · ')}</div>` : ''; })();
      return `<div class="c6-j${j === A ? ' c6-auj' : ''}${!so && !an ? ' c6-ferme' : ''}${passe ? ' c6-passe' : ''}${hors ? ' c6-hors' : ''}" data-c6-j="${j}"><div class="c6-d">${j === A ? 'Aujourd’hui · ' : ''}${mois ? +j.slice(8) : jc6(j)}</div>${nums}<ul>${it.join('') || '<li class="c6-rien">rien de prévu</li>'}</ul>${ferme.length ? `<small>Fermé : ${ferme.join(', ')}</small>` : ''}</div>`; };
    const BS = Object.keys(BTQ); let totP = 0, totV = 0; const cases = jours.map(cell).join('');
    return `<details class="c6" id="v6-cal"${G.c6ferme ? '' : ' open'}><summary>📅 Calendrier production et livraisons · prochaine production <b>${jc6(R.P)}</b> · prochaine livraison à Antibes <b>${jc6(R.T)}</b></summary>${congesBloc()}
      
      <div class="v-defile"><div class="c6-grille${mois ? ' c6-mois' : ''}">${mois ? NOMS_J.map(n => `<div class="c6-entete">${n}</div>`).join('') : ''}${cases}</div></div><p class="c6-tot">Sur la période : ${totV ? `<b>${nb(totV, 0)}</b> portions vendues (jours passés)` : jours[0] < A ? 'aucune vente enregistrée les jours passés' : ''}${totV || jours[0] < A ? ' · ' : ''}${totP ? `<b>≈ ${nb(totP, 0)}</b> portions prévues (aujourd’hui et après, moyenne des mêmes jours de semaine)` : 'rien de prévu'}</p><p class="aide">🍳 cuisine à Sophia · 🚚 livraison vers Antibes · 🥬📦 livraison fournisseur (jours habituels, attendue selon son délai, ou reçue) · 🛒 commande passée ou à passer · 🏖️ fournisseur fermé · en rouge : en retard. Les jours passés montrent le calendrier prévu.</p></details>`; };
  const vendu6 = (b, j) => (memo('vj6:' + b, () => { const m = {}; ventesB6(b).forEach(({ l }) => { const d = l.j || String(l.d || '').slice(0, 10); if (d) m[d] = (m[d] || 0) + (Number(l.q) || 0); }); return m; }))[j] || 0;
  const prevB6 = (b, j) => ouvert6(b, j) ? memo(`pb6:${b}:${j}`, () => G.d.recettes.reduce((t, r) => t + prev6(r, b, j), 0)) : 0;
  const brancherCal6 = () => { const d = $('#v6-cal'); if (d) d.ontoggle = () => { G.c6ferme = !d.open; }; $$('[data-c6-vue]').forEach(b => { b.onclick = () => { G.c6vue = b.dataset.c6Vue; G.c6dec = 0; G.ancre6 = '#v6-smart'; rendre(); }; });
    $$('[data-c6-nav]').forEach(b => { b.onclick = () => { const n = +b.dataset.c6Nav; G.c6dec = n ? (G.c6dec || 0) + n : 0; G.ancre6 = '#v6-smart'; rendre(); }; }); };
  const histo6 = () => { const H = G.d.commandes.filter(c => c.statut !== 'panier').map(c => ({ c, s: suiviCmd(c) })).sort((x, y) => (y.s.cmd || '').localeCompare(x.s.cmd || '') || String(y.c.id).localeCompare(String(x.c.id)));
    if (!H.length) return '<div class="v6-histo" id="v6-histo"><h4>📜 Historique des commandes</h4><p class="aide">Aucune commande passée pour l’instant.</p></div>';
    const n = kk => H.filter(x => x.s.k === kk).length, R = H.filter(x => x.s.k === 'retard'), moyR = R.length ? Math.round(R.reduce((t, x) => t + x.s.e, 0) / R.length * 10) / 10 : 0;
    return `<div class="v6-histo" id="v6-histo"><h4>📜 Historique des commandes (${H.length})</h4><p class="v6-histo-k"><span class="ok">✓ ${n('heure')} à l’heure</span> · <span class="${R.length ? 'g-manque' : ''}">${R.length} en retard${R.length ? ` (${String(moyR).replace('.', ',')} j en moyenne)` : ''}</span> · <span class="${n('manquee') ? 'g-manque' : ''}">${n('manquee')} manquée(s)</span> · ${n('route')} en route${n('annulee') ? ` · ${n('annulee')} annulée(s)` : ''}</p>
      <div class="v-defile"><table class="v-tab v6-histo-t"><thead><tr><th>Fournisseur</th><th>Commandée le</th><th>Attendue le</th><th>Reçue le</th><th>Montant HT</th><th>Suivi</th></tr></thead><tbody>${H.slice(0, 40).map(({ c, s: x }) => `<tr class="${x.k === 'manquee' || x.k === 'retard' ? 'g-manque' : ''}"><td>${esc(c.fournisseur || 'Sans fournisseur')}</td><td>${fr(x.cmd)}</td><td>${fr(x.att)}</td><td>${c.statut === 'recue' ? fr(c.recue || '') : '–'}</td><td>${eur(totalCmd(c))}</td><td><b class="${x.cls}">${x.txt}</b></td></tr>`).join('')}</tbody></table></div>${H.length > 40 ? `<p class="aide">Les 40 plus récentes sur ${H.length}.</p>` : ''}</div>`; };
  const pctRemise = (x, fin) => { const p = x <= 0.2 ? 0 : x <= 0.3 ? 20 : x <= 0.6 ? 30 : 40; return p && fin ? Math.min(50, p + 10) : p; };
  /* discount decided by Boon Brain for portions on their LAST day: compare them with what should still sell today */
  const remise6 = (r, b, n) => { if (!n) return { pct: 0, txt: '' };
    if (!ouvert6(b, auj())) return { pct: 0, txt: 'boutique fermée aujourd’hui : ne se vendront pas' };
    const ev = Math.round(prev6(r, b, auj()) * resteAujourdhui()), reste = Math.max(0, n - ev), x = reste / n, fin = fermeP(b) - heureP() <= 3;
    const pct = pctRemise(x, fin);
    return { pct, ev, txt: pct ? `${nb(n, 0)} à finir aujourd’hui, environ ${nb(ev, 0)} vente(s) prévue(s) d’ici la fermeture : ${nb(reste, 0)} resteraient${fin ? ' (dernier service : +10 points)' : ''}` : `${nb(ev, 0)} vente(s) prévue(s) d’ici la fermeture : se vendront sans remise` }; };
  /* portions of each dish at shop b: already past their life (perime), on their last day (dernier), last day tomorrow (demain) */
  const finVie6 = b => { const out = []; for (const x of regles6().plats) { const s = (x.s || {})[b] || {}; if (s.q == null) continue;
      const tot = s.q, g = k => Math.min(tot, bon6(x.r, b, plus(auj(), k)) ?? tot), g0 = g(0), g1 = g(1), g2 = g(2);
      const perime = Math.max(0, Math.round(tot - g0)), dernier = Math.max(0, Math.round(g0 - g1)), demain = Math.max(0, Math.round(g1 - g2));
      if (perime || dernier || demain) out.push({ r: x.r, perime, dernier, demain, rem: remise6(x.r, b, dernier) }); }
    return out; };
  /* unsold at closing: still within their life tonight -> staff meal (2 per person on today's planning), the rest is thrown;
     already past their date -> thrown, never given (hygiene rule: no food past its use-by date) */
  const don6 = (b, F) => { const staff = new Set(G.d.heures.filter(h => h.jour === auj() && (G.d.employes.find(e => e.id === h.emp) || {}).boutique !== (b === 'sophia' ? 'antibes' : 'sophia')).map(h => h.emp)).size;
    let cap = staff * 2; const L = F.map(x => { const v = Math.max(0, x.dernier - Math.max(0, x.rem.ev || 0)), donner = Math.min(v, cap); cap -= donner; return { ...x, invendu: v, donner, jeter: v - donner + x.perime }; });
    return { staff, L }; };
  const fmtAvant = a => a ? `${a.slice(0, 10) === auj() ? 'aujourd’hui' : frc(a.slice(0, 10))}${a.length > 10 ? ' à ' + a.slice(11) : ''}` : 'dès que possible';
  const lignesDem = d => (d.lignes || []).map(([rid, q]) => `${nb(q, 0)} ${esc((rec(rid) || {}).nom || rid)}`).join(', ');
  const ETAT_DEM = { ouverte: ['rouge', 'envoyée au chef'], acceptee: ['orange', 'acceptée, en préparation'], livree: ['ok', 'livrée'], refusee: ['gris', 'refusée'] };
  const pageBoutique = () => { const mb = moiB(), b = mb || (G.btqVue = G.btqVue || 'antibes'), R = regles6(), F = finVie6(b), D = don6(b, F), hp = heureP();
    const rupt = R.plats.filter(x => moyJour(x.r, b) > 0).map(x => ({ x, t: tient6(x.r, b) })).filter(y => y.t && !y.t.ok);
    const dem = (G.d.demandes || []).filter(x => x.boutique === b).sort((x, y) => (y.h || y.jour).localeCompare(x.h || x.jour)).slice(0, 12), pre = G.btqPre || {};
    const plats = G.d.recettes.filter(r => moyJour(r, b) > 0 || stock6(r, b).q != null).sort((x, y) => x.nom.localeCompare(y.nom));
    const opts = sel => `<option value="">Plat…</option>${plats.map(r => `<option value="${r.id}"${sel === r.id ? ' selected' : ''}>${esc(r.nom)}</option>`).join('')}`;
    const proch = (() => { const t = new Date(Date.now() + 2 * 36e5).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false }); return t; })();
    const dc = dernierComptage6(b), promo = F.filter(x => x.dernier), dem2 = F.filter(x => x.demain), apres = D.L.filter(x => x.invendu || x.perime);
    return `<h1>Ma boutique · ${BTQ[b]}</h1>${bandeau()}
      ${mb ? '' : `<p class="rang"><label>Boutique <select id="btq-b">${Object.entries(BTQ).map(([k, v]) => `<option value="${k}"${k === b ? ' selected' : ''}>${v}</option>`).join('')}</select></label><small class="aide">Vue administrateur : la page que voit le gérant de chaque boutique.</small></p>`}
      <section class="carte btq" id="btq-alertes"><h2>🚨 Alertes</h2>
        ${rupt.length ? `<h3>Ne tiendra pas jusqu’à la prochaine livraison</h3><ul class="at-l">${rupt.map(y => `<li><b>${esc(y.x.r.nom)}</b><span class="pl-st rouge"><span aria-hidden="true">!</span> rupture ${/^\d{4}-\d\d-\d\d/.test(String(y.t.avant || '')) ? fmtAvant(String(y.t.avant).replace('T', ' ').slice(0, 16)) : esc(String(y.t.avant || ''))}</span> <button type="button" class="btn" data-btq-urg="${y.x.r.id}">Demander une livraison urgente</button></li>`).join('')}</ul>` : '<p class="ok">✓ Tous les plats tiennent jusqu’à la prochaine livraison.</p>'}
        <h3>⏳ Bientôt périmés : vendre en promotion plutôt que jeter</h3>
        ${promo.length ? `<div class="v-defile"><table class="v-tab" id="btq-promo"><thead><tr><th>Plat</th><th>Dernier jour</th><th>Remise Boon OS</th><th>Pourquoi</th></tr></thead><tbody>${promo.map(x => `<tr><td>${esc(x.r.nom)}</td><td>${nb(x.dernier, 0)} portion(s)</td><td>${x.rem.pct ? `<b class="pl-st orange">−${x.rem.pct} %</b>` : '<span class="pl-st ok">sans remise</span>'}</td><td><small>${esc(x.rem.txt)}</small></td></tr>`).join('')}</tbody></table></div><p class="aide">Appliquez la remise en caisse et mettez ces portions en avant.</p>` : '<p class="ok">✓ Aucun plat sur son dernier jour.</p>'}
        ${dem2.length ? `<p class="aide">Demain, dernier jour pour : ${dem2.map(x => `${esc(x.r.nom)} (${nb(x.demain, 0)})`).join(', ')}. Mettez-les devant.</p>` : ''}
        <h3>🌙 Invendus en fin de vie : la décision de Boon OS</h3>
        ${apres.length ? `<div class="v-defile"><table class="v-tab" id="btq-fin"><thead><tr><th>Plat</th><th>Donner au personnel</th><th>Jeter</th><th></th></tr></thead><tbody>${apres.map(x => `<tr><td>${esc(x.r.nom)}${x.perime ? `<small class="down">${nb(x.perime, 0)} déjà périmée(s)</small>` : ''}</td><td>${x.donner ? `<b>${nb(x.donner, 0)}</b> <small>ce soir, à la fermeture</small>` : '–'}</td><td>${x.jeter ? `<b class="down">${nb(x.jeter, 0)}</b>` : '–'}</td><td class="rang">${x.donner ? `<button type="button" data-btq-ret="${x.r.id}:${x.donner}:Repas du personnel">Noter : donné au personnel</button>` : ''}${x.jeter ? `<button type="button" data-btq-ret="${x.r.id}:${x.jeter}:Produit périmé">Noter : jeté</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
          <p class="aide">Règle : ce qui est encore bon ce soir est donné au personnel à la fermeture (2 portions par personne, ${D.staff} personne(s) au planning aujourd’hui) ; le reste est jeté. Un produit dont la date est dépassée n’est jamais donné (règle d’hygiène).${hp < fermeP(b) ? ` Estimation avant la fermeture (${String(Math.floor(fermeP(b))).padStart(2, '0')} h) : recomptez à la fermeture.` : ''}</p>` : '<p class="ok">✓ Rien à donner ni à jeter.</p>'}</section>
      <section class="carte btq" id="btq-inv"><h2>📋 Inventaire du soir</h2><p class="aide">À la fermeture, comptez les portions de chaque plat. L’Atelier et l’administrateur voient votre stock tout de suite ; un écart sans explication met un drapeau 🚩 dans Boon OS.${dc ? ` Dernier comptage : ${fr(dc.jour)}, ${dc.n} plat(s).` : ''}</p>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Plat</th><th>Attendu</th><th>Compté</th></tr></thead><tbody>${plats.map(r => { const st = stock6(r, b); return `<tr><td>${esc(r.nom)}</td><td>${st.q == null ? '–' : nb(st.q, 0)}</td><td><input type="number" min="0" step="1" inputmode="numeric" data-c6="${b}:${r.id}" aria-label="Compté : ${esc(r.nom)}"></td></tr>`; }).join('')}</tbody></table></div>
        <div class="rang"><button type="button" class="btn vert" data-btq-cpt="${b}">Enregistrer l’inventaire</button></div></section>
      <section class="carte btq" id="btq-dem"><h2>🚚 Demande de livraison urgente au chef de l’Atelier</h2>
        <form class="g-form" id="btq-dem-f">${[0, 1, 2].map(k => `<div class="rang"><label>Plat<select name="r${k}">${opts(k === 0 ? pre.rid : '')}</select></label><label>Portions<input name="q${k}" type="number" min="1" max="999" step="1" value="${k === 0 && pre.rid ? (pre.q || 10) : ''}"></label></div>`).join('')}
          <div class="rang"><label>Pour le<input name="dj" type="date" value="${auj()}" required></label><label>avant<input name="dh" type="time" value="${proch}"></label><label>Note<input name="note" maxlength="200" placeholder="ex. rupture au service du midi"></label></div>
          <button class="btn vert">Envoyer la demande au chef</button></form>
        ${dem.length ? `<h3>Mes demandes</h3><ul class="at-l" id="btq-dem-l">${dem.map(d => `<li><b>${lignesDem(d)}</b> · pour ${fmtAvant(d.avant)}<span class="pl-st ${ETAT_DEM[d.etat][0]}">${ETAT_DEM[d.etat][1]}</span>${d.note ? `<small>${esc(d.note)}</small>` : ''}</li>`).join('')}</ul>` : ''}</section>
      <section class="carte btq"><h2>Mon équipe et mes ventes</h2><div class="rang"><button type="button" class="btn" data-aller="equipe">👥 Planning de mon équipe</button><button type="button" class="btn" data-aller="ventes">📈 Ventes de ma boutique</button></div>
        <p class="aide">${mb ? `Vous ne voyez que l’équipe et les ventes de ${BTQ[b]}.` : 'Un gérant ne voit que l’équipe et les ventes de sa boutique (réglage du compte dans Utilisateurs).'}</p></section>`; };
  /* the Atelier chef's answer to an urgent request (Atelier to-do, Boon Brain) */
  const brancherDem = () => { $$('[data-dem-et]').forEach(x => { x.onclick = A().action(async () => { const [id, et] = x.dataset.demEt.split(':'), d = (G.d.demandes || []).find(y => y.id === id); if (!d) return;
      d.etat = et; d.rep = moiU().nom ? String(moiU().nom).slice(0, 30) : ''; await sauver('demandes'); rendre(); A().dire({ acceptee: 'Demande acceptée : la boutique le voit.', livree: 'Demande marquée livrée.', refusee: 'Demande refusée.' }[et]); }); }); };
  const brancherBoutique = () => { brancherDem();
    if ($('#btq-b')) $('#btq-b').onchange = e => { G.btqVue = e.target.value; G.btqPre = null; rendre(); };
    $$('[data-btq-urg]').forEach(x => { x.onclick = () => { G.btqPre = { rid: x.dataset.btqUrg, q: 10 }; rendre(); $('#btq-dem')?.scrollIntoView({ block: 'start' }); }; });
    $$('[data-btq-cpt]').forEach(x => { x.onclick = A().action(() => compter6(x.dataset.btqCpt)); });
    $$('[data-btq-ret]').forEach(x => { x.onclick = A().action(async () => { const [rid, q, m] = x.dataset.btqRet.split(':'), r = rec(rid), b = moiB() || G.btqVue || 'antibes'; if (!r) return;
      G.d.ecarts.push({ id: uid('e'), jour: auj(), h: new Date().toISOString(), type: 'perte', boutique: b, ref: r.id, qte: +q, valeur: Math.round(cout1(r) * q * 100) / 100, motif: m });
      await sauver('ecarts'); rendre(); A().dire(`Noté : ${q} ${r.nom} (${m}).`); }); });
    const fm = $('#btq-dem-f'); if (fm) fm.onsubmit = A().action(async e => { e.preventDefault(); const b = moiB() || G.btqVue || 'antibes', L = [0, 1, 2].map(k => [fm['r' + k].value, Math.round(+fm['q' + k].value || 0)]).filter(([r, q]) => r && q > 0);
      if (!L.length) return A().dire('Choisissez au moins un plat et un nombre de portions.', false);
      G.d.demandes = [...(G.d.demandes || []), { id: uid('dem'), jour: auj(), h: new Date().toISOString(), boutique: b, lignes: L, avant: (fm.dj.value + (fm.dh.value ? ' ' + fm.dh.value : '')).slice(0, 20), note: fm.note.value.trim().replace(/[<>]/g, '').slice(0, 200), etat: 'ouverte', par: String(moiU().nom || '').slice(0, 30) }];
      G.btqPre = null; await sauver('demandes'); rendre(); A().dire('Demande envoyée au chef de l’Atelier : elle apparaît en tête de sa liste.'); }); };
  /* Boon Brain: end-of-life products of both shops, with the discount and the give-away-or-throw decision */
  const finVieBrain = () => { if (!G.d.recettes.length) return ''; const L = ['sophia', 'antibes'].flatMap(b => { const D = don6(b, finVie6(b)); return D.L.map(x => ({ b, ...x })); });
    return `<section class="carte" id="b-finvie"><div class="g-tete"><h2>⏳ Fin de vie : promotions conseillées et invendus</h2><button type="button" class="lien" data-aller="boutique">Ma boutique</button></div>
      ${L.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Boutique</th><th>Plat</th><th>Dernier jour</th><th>Remise conseillée</th><th>Demain</th><th>Si invendu ce soir</th></tr></thead><tbody>${L.map(x => `<tr><td>${BTQ[x.b]}</td><td>${esc(x.r.nom)}</td><td>${x.dernier ? nb(x.dernier, 0) : '–'}</td><td>${x.dernier ? (x.rem.pct ? `<b class="pl-st orange">−${x.rem.pct} %</b>` : 'sans remise') : '–'}</td><td>${x.demain ? nb(x.demain, 0) : '–'}</td><td>${x.donner ? `${nb(x.donner, 0)} au personnel` : ''}${x.donner && x.jeter ? ' · ' : ''}${x.jeter ? `<span class="down">${nb(x.jeter, 0)} à jeter</span>` : ''}${!x.donner && !x.jeter ? '–' : ''}</td></tr>`).join('')}</tbody></table></div>
        <p class="aide">Boon OS décide : remise selon ce qui resterait à la fermeture (0, 20, 30 ou 40 %, +10 points au dernier service) ; invendus encore bons ce soir donnés au personnel (2 par personne au planning), le reste jeté ; jamais de don après la date (hygiène).</p>` : '<p class="aide">✓ Aucun plat en fin de vie aujourd’hui ni demain.</p>'}</section>`; };
  /* V1 tools kept for V6 (owner, 5 Dec 2026: "keep only what is useful to v6 and integrate them in the v6 workflow"); V1 uses them too */
  const ptsCarte = (titre = 'Points de distribution') => `<section class="carte"><div class="g-tete"><h2>${titre}</h2><label>Atelier (cuisine centrale) <select id="a-site">${Object.entries({ sophia: 'Sophia Antipolis', antibes: 'Antibes' }).map(([k, v]) => `<option value="${k}"${AT() === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <p class="aide">Restaurants, points Express, clients traiteur B2B et MamaFridge que l’atelier approvisionne. Les nouveaux canaux s’ajoutent ici quand ils existent.</p>
        <div class="v-defile"><table class="v-tab g-edit" id="a-dest"><thead><tr><th>Nom</th><th>Type</th><th>Boutique de rattachement</th><th>Actif</th><th></th></tr></thead><tbody>${G.d.destinations.map(d => `<tr data-id="${d.id}"><td><input name="nom" maxlength="60" value="${esc(d.nom)}" aria-label="Nom"></td><td><select name="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${d.type === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td><select name="boutique">${Object.entries(BOUT).map(([k, v]) => `<option value="${k}"${d.boutique === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td><input type="checkbox" name="actif"${d.actif ? ' checked' : ''} aria-label="Actif"></td><td><button type="button" class="lien" data-dest-x="${d.id}">Retirer</button></td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" id="a-dest-plus">Ajouter un point</button><span class="g-auto">Enregistrement automatique</span></div></section>`;
  const lotsCarte = (j, titre = 'Lots et envois') => { const recents = G.d.lots.filter(l => l.jour >= plus(auj(), -14) || l.statut === 'produit').sort((a, b) => b.jour.localeCompare(a.jour) || a.id.localeCompare(b.id)), nomPt = id => (G.d.destinations.find(d => d.id === id) || {}).nom || id;
    return `<section class="carte"><div class="g-tete"><h2>${titre}</h2><div class="rang"><button type="button" id="a-bl">Bons de livraison du ${frc(j)}</button><button type="button" id="a-etiq">Étiquettes des lots du ${frc(j)}</button></div></div>
        <div class="rang"><label>Retrouver un lot <input id="a-trace" placeholder="Numéro de lot ou plat" autocomplete="off"></label></div><div id="a-trace-r" class="a-trace"></div>
        ${recents.length ? `<div class="v-defile"><table class="v-tab a-lots"><thead><tr><th>Lot</th><th>Plat</th><th>Qté</th><th>Produit</th><th>DLC</th><th>Vers (point de vente)</th><th>Statut</th></tr></thead><tbody>${recents.map(l => { const r = rec(l.recette), env = l.envois.reduce((t, x) => t + x[1], 0); return `<tr data-lot="${l.id}" class="${l.statut !== 'perdu' && l.dlc && l.dlc < auj() ? 'g-manque' : ''}"><td><code>${l.id.toUpperCase()}</code></td><td>${esc(r ? r.nom : l.recette)}</td><td>${nb(l.qte, 0)}</td><td>${fr(l.jour)}${l.operateur ? `<small>${esc(l.operateur)}</small>` : ''}</td><td>${fr(l.dlc)}</td><td>${l.envois.map(([d, q]) => `<span class="lot-vers">→ ${esc(nomPt(d))} · ${nb(q, 0)}</span>`).join('') || '<small>pas encore envoyé</small>'}${Math.abs(env - l.qte) > 0.01 ? `<small class="down">${nb(l.qte - env, 0)} non affecté(s)</small>` : ''}</td><td><select data-lot-st aria-label="Statut du lot">${[['produit', 'Produit'], ['envoye', 'Envoyé'], ['perdu', 'Perdu']].map(([k, v]) => `<option value="${k}"${l.statut === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="aide">Aucun lot pour l’instant.</p>'}</section>`; };
  /* losses by category: expired and lost products first (owner: "add produits périmés and products lost") */
  const catPerte = e => e.type === 'inventaire' ? 'Écart d’inventaire' : /périm|DLC/i.test(e.motif || '') ? 'Produit périmé' : /perdu|vol|lot entier|manquant/i.test(e.motif || '') ? 'Produit perdu' : 'Autre perte';
  const CATS_P = ['Produit périmé', 'Produit perdu', 'Écart d’inventaire', 'Autre perte'];
  const pertesCat = m => { const o = Object.fromEntries(CATS_P.map(k => [k, { v: 0, n: 0 }])); for (const e of G.d.ecarts.filter(x => mois(x.jour) === m)) { const x = o[catPerte(e)]; x.v += e.valeur || 0; x.n++; } return o; };
  const pertesTuiles = () => { const o = pertesCat(mois(auj())); return `<div class="g-kpi pertes-k">${CATS_P.map(k => `<div><b class="${o[k].v > 0 ? 'down' : ''}">${eur(o[k].v)}</b><span>${k}</span><small>${o[k].n} ligne(s) ce mois-ci</small></div>`).join('')}</div>`; };
  const pertesCarte = () => { const pertesM = valeurPertesMois(mois(auj()));
    return `<section class="carte"><h2>Pertes et gaspillage</h2><p class="aide">Ce qui part à la poubelle sort du stock et apparaît en euros ici et dans la Comptabilité : le food cost devient réel.</p>${pertesTuiles()}
        <form class="g-form" id="a-perte-f"><label>Quoi<select name="ref"><optgroup label="Lots">${G.d.lots.filter(l => l.statut !== 'perdu').slice(-40).reverse().map(l => `<option value="lot:${l.id}">Lot ${l.id.toUpperCase()} · ${esc(rec(l.recette)?.nom || '')}</option>`).join('')}</optgroup><optgroup label="Ingrédients">${G.d.ingredients.map(i => `<option value="ing:${i.id}">${esc(i.nom)} (${UN[i.unite]})</option>`).join('')}</optgroup></select></label>
          <label>Quantité<input name="q" type="number" min="0" step="any" required placeholder="portions, g, ml ou pièces"></label><label>Boutique<select name="b">${Object.entries({ sophia: 'Sophia Antipolis', antibes: 'Antibes' }).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
          <label>Motif<select name="motif">${MOTIFS.map(x => `<option>${x}</option>`).join('')}</select></label><button class="btn">Enregistrer la perte</button></form>
        ${(() => { const l = G.d.ecarts.filter(e => e.jour >= plus(auj(), -30)).sort((a, b) => b.jour.localeCompare(a.jour)); return l.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Date</th><th>Catégorie</th><th>Quoi</th><th>Boutique</th><th>Quantité</th><th>Valeur</th><th>Motif</th></tr></thead><tbody>${l.map(e => { const i = ing(e.ref), lt = G.d.lots.find(x => x.id === e.ref); return `<tr><td>${fr(e.jour)}</td><td>${catPerte(e)}</td><td>${esc(i ? i.nom : lt ? 'Lot ' + lt.id.toUpperCase() + ' · ' + (rec(lt.recette)?.nom || '') : rec(e.ref) ? rec(e.ref).nom : e.ref)}</td><td>${SHOPS[e.boutique] || ''}</td><td>${i ? qte(e.qte, i.unite) : nb(e.qte, 0) + ' portion(s)'}</td><td class="${e.valeur > 0 ? 'down' : 'up'}">${eur(e.valeur)}</td><td>${esc(e.motif || '')}</td></tr>`; }).join('')}</tbody></table></div><p class="aide">30 derniers jours · ce mois-ci : <b>${eur(pertesM)}</b>. Un écart d’inventaire positif = du stock manquant au comptage.</p>` : '<p class="aide">Aucune perte enregistrée sur 30 jours.</p>'; })()}</section>`; };
  /* Boon Brain · the owner's projects (owner, 8 Dec 2026): steps, status and note per project, saved in G.d.chantiers (admin only) */
  const CHANTIERS = [
    ['paiement', '💳', 'Configurer le paiement par carte bancaire', ['Choisir le prestataire de paiement (Stancer, Stripe, myPOS, Mollie…) et comparer les frais', 'Ouvrir le compte marchand (Kbis, RIB, pièce d’identité du gérant)', 'Coller les clés dans Admin › Paiements, en mode test', 'Passer une commande test : paiement, e-mail de confirmation, remboursement', 'Passer en mode réel et vérifier le premier vrai paiement']],
    ['livraison', '🛵', 'Mettre en place la livraison directe', ['Définir les zones (Antibes, Sophia Antipolis), les jours et les créneaux', 'Fixer le prix de la livraison et le minimum de commande', 'Choisir qui livre (salarié, coursier, Uber Direct, Stuart…) et vérifier l’assurance', 'Ajouter l’option « Livraison » au panier et au paiement du site', 'Tester une commande livrée de bout en bout']],
    ['wordpress', '🌐', 'Intégrer le nouveau site dans mamaboon.fr (WordPress)', ['Sauvegarder le WordPress actuel (fichiers et base de données)', 'Installer l’extension WPCode (ou ouvrir le thème enfant) et coller le snippet ci-dessous dans le pied de page', 'Faire pointer les liens « Commander » du menu WordPress vers le nouveau site', 'Vérifier sur téléphone et sur ordinateur, en HTTPS', 'Faire la même chose sur mamaboon.com : le bouton mène aussi à https://commande.mamaboon.fr/ (un seul panier)', 'Campagne Sophia Antipolis : utiliser le lien https://commande.mamaboon.fr/business.html']],
    /* owner's plan, 10 Dec 2026: the homepages stay where they are; the ordering site is commande.mamaboon.fr, and
       commande.mamaboon.com redirects to it (the server side is ready and gets HTTPS by itself once DNS points here) */
    ['dns', '🔗', 'Mettre le site de commande sur commande.mamaboon.fr', ['Vérifier dans AWS (EC2 › Elastic IPs) que 15.237.116.247 est une IP fixe, avant de publier les liens', 'Zone DNS de mamaboon.fr : ajouter un enregistrement A « commande » → 15.237.116.247 (TTL 300 si possible)', 'Zone DNS de mamaboon.com : ajouter le même enregistrement A « commande » → 15.237.116.247', 'Ne rien changer d’autre : les pages d’accueil et les e-mails (MX, SPF, DKIM) restent en place', 'Le serveur active HTTPS tout seul dans les 5 minutes qui suivent la propagation (équipe technique : passer l’adresse du site à commande.mamaboon.fr)', 'Vérifier sur téléphone : https://commande.mamaboon.fr, https://commande.mamaboon.com (renvoie vers .fr) et le lien Menu Business', 'Passer une commande payée pour Sophia et une pour Antibes : chacune arrive une seule fois sur la bonne caisse Zelty']]];
  const SNIPPET_WP = '<!-- MamaBoon : bouton vers la boutique en ligne (WPCode, pied de page) — campagne Sophia : https://commande.mamaboon.fr/business.html -->\n<a href="https://commande.mamaboon.fr/" style="position:fixed;right:16px;bottom:16px;z-index:99999;background:#0b3d20;color:#ffd33d;padding:14px 22px;border-radius:999px;font:700 16px/1 system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.25)">Commander en ligne</a>';
  /* ── calendar (owner, 20 Dec 2026): holidays, school holidays zone B, events per location, and the week's sales pattern.
     Data from the server (calendrier.mjs): each item says its source and when it was checked; « à confirmer » when not yet published ── */
  const CAL_LIEUX = { '': 'Tous les lieux', antibes: 'Antibes', cannes: 'Cannes', nice: 'Nice', sophia: 'Sophia Antipolis' }, CAL_TYPES = { '': 'Tous les types', ferie: 'Jours fériés', ecole: 'Vacances scolaires', culture: 'Culture', sport: 'Sport', affaires: 'Affaires et congrès', nautisme: 'Yachts et nautisme', autre: 'Autre' };
  const CAL_ICO = { ferie: '🇫🇷', ecole: '🎒', culture: '🎭', sport: '🏅', affaires: '💼', nautisme: '⛵', autre: '📌' };
  const calendrierCarte = () => `<section class="carte" id="b-cal"><h2>📅 Calendrier : fêtes, vacances et événements</h2><p class="aide">Ce qui peut changer la fréquentation de chaque boutique. Jours fériés calculés, vacances scolaires zone B lues chaque jour sur data.education.gouv.fr, événements vérifiés sur le site de l’organisateur (lien et date de vérification sur chaque ligne).</p>
    <div class="r" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><label>Lieu <select id="cal-l">${Object.entries(CAL_LIEUX).map(([k, v]) => `<option value="${k}"${(G.calL || '') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Type <select id="cal-t">${Object.entries(CAL_TYPES).map(([k, v]) => `<option value="${k}"${(G.calT || '') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>Période <select id="cal-p">${[[30, '30 jours'], [90, '3 mois'], [180, '6 mois'], [365, '12 mois']].map(([k, v]) => `<option value="${k}"${(G.calP || 90) === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label><small id="cal-s" class="aide"></small></div>
    <div id="cal-l2"><p class="aide">Chargement…</p></div>${estAdmin() ? `<details><summary>Ajouter un événement</summary><form id="cal-f" class="r" style="display:flex;flex-wrap:wrap;gap:8px;align-items:end"><label>Titre <input name="titre" required maxlength="100"></label><label>Lieu <select name="lieu">${Object.entries(CAL_LIEUX).map(([k, v]) => `<option value="${k || 'tous'}">${k ? v : 'Tous'}</option>`).join('')}</select></label><label>Type <select name="type">${Object.entries(CAL_TYPES).filter(([k]) => k && k !== 'ferie' && k !== 'ecole').map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Du <input type="date" name="debut" required></label><label>Au <input type="date" name="fin"></label><label>Source (lien) <input type="url" name="source" placeholder="https://"></label><button class="b">Ajouter</button></form></details>` : ''}
    <h3>Ventes selon le jour et l’heure (8 dernières semaines)</h3><div id="cal-v"></div></section>`;
  const brancherCalendrier = () => { const z = $('#b-cal'); if (!z) return;
    const dessiner = async () => { const de = auj(), a = plus(de, G.calP || 90); let d; try { d = await A().api(`calendrier?de=${de}&a=${a}`); } catch (e) { $('#cal-l2').innerHTML = `<p class="aide">Calendrier indisponible : ${esc(e.message)}</p>`; return; }
      const L = d.evenements.filter(e => (!G.calL || e.lieu === 'tous' || e.lieu === G.calL) && (!G.calT || e.type === G.calT));
      if (!$('#cal-s')) return; /* page left before it was loaded */ $('#cal-s').textContent = d.ecoles.le ? `Vacances scolaires lues le ${new Date(d.ecoles.le).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${d.ecoles.erreur ? ' (dernière lecture en échec : ' + d.ecoles.erreur + ')' : ''}` : 'Vacances scolaires : pas encore lues';
      $('#cal-l2').innerHTML = L.length ? `<table class="tab"><thead><tr><th>Quand</th><th>Quoi</th><th>Lieu</th><th>Source</th></tr></thead><tbody>${L.map(e => `<tr><td>${frc(e.debut)}${e.fin && e.fin !== e.debut ? ' → ' + frc(e.fin) : ''}</td><td>${CAL_ICO[e.type] || ''} <b>${esc(e.titre)}</b>${e.confirme === false ? ' <span class="rouge">à confirmer</span>' : ''}${e.note ? `<br><small>${esc(e.note)}</small>` : ''}</td><td>${e.lieu === 'tous' ? 'Tous' : esc(CAL_LIEUX[e.lieu] || e.lieu)}</td><td><small>${/^https?:/.test(e.source || '') ? `<a href="${esc(e.source)}" target="_blank" rel="noopener">lien</a>` : esc(e.source || '')}${e.verifie ? ' · vérifié le ' + esc(frc(e.verifie)) : ''}</small>${e.ajoute && estAdmin() ? ` <button class="b" data-cal-x="${esc(e.id)}">Retirer</button>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="aide">Rien sur cette période pour ce filtre.</p>';
      $$('[data-cal-x]').forEach(b => b.onclick = async () => { await A().api('calendrier/retirer', { id: b.dataset.calX }); dessiner(); }); };
    $('#cal-l').onchange = e => { G.calL = e.target.value; dessiner(); }; $('#cal-t').onchange = e => { G.calT = e.target.value; dessiner(); }; $('#cal-p').onchange = e => { G.calP = +e.target.value; dessiner(); };
    const f = $('#cal-f'); if (f) f.onsubmit = async e => { e.preventDefault(); try { await A().api('calendrier', Object.fromEntries(new FormData(f))); f.reset(); dessiner(); } catch (x) { alert(x.message); } };
    /* sales by weekday and hour, from Boon Brain's own sales lines */
    const de = plus(auj(), -56), V = (G.ventes || []).filter(l => l.j >= de), J = [0, 0, 0, 0, 0, 0, 0], H = Array(24).fill(0);
    for (const l of V) { J[jw(l.j)] += l.m / 100; H[+new Date(l.d).toLocaleString('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' })] += l.m / 100; }
    const barre = (lab, v) => { const mx = Math.max(1, ...v); return `<div style="display:flex;gap:4px;align-items:flex-end;height:110px">${v.map((x, i) => `<div style="flex:1;text-align:center;font-size:11px" title="${esc(lab[i])} : ${eur(x)}"><div style="background:#2f6b3f;height:${Math.round(x / mx * 80)}px;border-radius:3px 3px 0 0"></div>${esc(lab[i])}</div>`).join('')}</div>`; };
    const sem = J.slice(0, 5).reduce((t, x) => t + x, 0), we = J[5] + J[6], hs = [...Array(16)].map((_, i) => i + 7);
    $('#cal-v').innerHTML = V.length ? `<p>Semaine (lun–ven) : <b>${eur(sem)}</b> · Week-end : <b>${eur(we)}</b> · ${V.length} lignes de vente${G.demo ? ' (démo)' : ''}</p>${barre(['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'], J)}${barre(hs.map(h => h + 'h'), hs.map(h => H[h]))}` : '<p class="aide">Pas encore de ventes sur 8 semaines.</p>';
    dessiner(); };
  const chantiersCarte = () => { if (!estAdmin()) return ''; const S = Object.fromEntries((G.d.chantiers || []).map(c => [c.id, c])), ET = { afaire: 'À faire', encours: 'En cours', fait: 'Fait' };
    const reste = CHANTIERS.filter(([id]) => (S[id]?.etat || 'afaire') !== 'fait').length;
    return `<section class="carte" id="b-chantiers"><h2>🚧 Chantiers (${reste} à terminer)</h2><p class="aide">Les grands chantiers de MamaBoon, étape par étape. Changez l’état et ajoutez une note : tout s’enregistre.</p>
      <ol class="b-chantiers">${CHANTIERS.map(([id, ic, t, et]) => { const c = S[id] || {}, e = c.etat || 'afaire';
        return `<li class="b-ch b-ch-${e}" data-ch="${id}"><div class="b-ch-tete"><h3><span aria-hidden="true">${ic}</span> ${t}</h3><select data-ch-etat="${id}" aria-label="État : ${t}">${Object.entries(ET).map(([k, v]) => `<option value="${k}"${k === e ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
          <ol class="b-ch-etapes">${et.map(s => `<li>${s}</li>`).join('')}</ol>${id === 'wordpress' ? `<details class="b-ch-snip"><summary>Snippet à coller dans WordPress</summary><pre>${esc(SNIPPET_WP)}</pre><button type="button" class="btn" data-ch-copier>Copier le snippet</button></details>` : ''}
          <label class="b-ch-note">Note <input data-ch-note="${id}" maxlength="400" value="${esc(c.note || '')}" placeholder="Qui, quand, où on en est"></label>${c.maj ? `<small>Mis à jour le ${fr(c.maj)}</small>` : ''}</li>`; }).join('')}</ol></section>`; };
  const brancherChantiers = () => { const maj = (id, f) => { G.d.chantiers = G.d.chantiers || []; let c = G.d.chantiers.find(x => x.id === id); if (!c) G.d.chantiers.push(c = { id, etat: 'afaire', note: '' }); f(c); c.maj = auj(); return sauver('chantiers'); };
    $$('[data-ch-etat]').forEach(s => { s.onchange = async () => { await maj(s.dataset.chEtat, c => { c.etat = s.value; }); rendre(); }; });
    $$('[data-ch-note]').forEach(i => { i.onchange = () => maj(i.dataset.chNote, c => { c.note = i.value.trim().slice(0, 400); }); });
    const b = $('[data-ch-copier]'); if (b) b.onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(SNIPPET_WP) : Promise.reject()).then(() => A().dire('Snippet copié.'), () => A().dire('Copie impossible : sélectionnez le texte du snippet.')); };
  /* Boon Brain · the MamaBoon AI team, a FUTURE feature (owner, 8 Dec 2026): roles defined, switched on once the server has a GPU */
  const EQUIPE_IA = [
    ['👩‍🍳', 'Chef', 'Menus, fiches recettes et fournées, plan de production de l’Atelier sur 7 jours, coût par plat', 'Changer un prix seul'],
    ['📦', 'Approvisionnement', 'Stock par boutique, ruptures, commandes fournisseurs, réserve de 7 jours, anti-gaspillage', 'Envoyer une commande à un fournisseur'],
    ['🏪', 'Opérations', 'Les deux boutiques au quotidien : planning, pointages, écarts de caisse, contrôles d’hygiène', 'Modifier une fiche salarié'],
    ['🛠️', 'Développeur', 'Site, back-office et Boon OS : corrections, tests, nouvelle version prête à publier', 'Toucher au site en ligne'],
    ['🔍', 'Contrôleur', 'Relit le code et chaque affirmation : prix, allergènes, avis Google, promotions', 'Écrire des fonctions'],
    ['📣', 'Marketing', 'Instagram, dégustations et promotions, réponses aux avis Google, saison du Menu Croisière', 'Contacter un client lui-même'],
    ['💼', 'Boon Business', 'Entreprises de Sophia Antipolis, Ticket Restaurant, devis repas d’équipe et traiteur', 'Envoyer un devis'],
    ['🤝', 'Franchise', 'Candidats franchisés pour Antibes et Sophia, dossier de franchise, questions-réponses', 'Promettre des chiffres'],
    ['📊', 'Finance', 'Analyse des ventes, marge par plat, résultat du mois à partir des vraies données', 'Inventer un chiffre'],
    ['⚖️', 'Conformité', 'Allergènes, CGV, document d’information franchise (loi Doubin), règles d’hygiène', 'Donner un avis juridique définitif'],
    ['🧭', 'Conseiller', 'Note de la semaine : le problème à régler en premier, les questions difficiles', 'Décider à votre place']];
  const equipeIA = () => !estAdmin() ? '' : `<details class="carte b-ia" id="b-ia"><summary><h2>🤖 Équipe IA MamaBoon <span class="pl-st jaune">fonction à venir</span></h2></summary>
    <p class="aide">${EQUIPE_IA.length} assistants IA, chacun avec son rôle, prêts à être activés quand le serveur aura une carte graphique (GPU). Ils préparent, proposent et vérifient ; vous décidez, et rien n’est envoyé sans vous. Aujourd’hui, Boon OS fonctionne sans IA, avec des règles simples.</p>
    <div class="v-defile"><table class="v-tab"><thead><tr><th>Rôle</th><th>S’occupe de</th><th>Ne fait jamais</th><th>État</th></tr></thead><tbody>${EQUIPE_IA.map(([ic, r, q, n]) => `<tr><td><span aria-hidden="true">${ic}</span> <b>${r}</b></td><td>${q}</td><td>${n}</td><td><span class="pl-st jaune">Rôle défini · attend le serveur GPU</span></td></tr>`).join('')}</tbody></table></div></details>`;
  /* Boon Brain, at the top: this month's losses by category, link to the Atelier's detail */
  const pertesBrain = () => { const m = mois(auj()), o = pertesCat(m), tot = CATS_P.reduce((t, k) => t + o[k].v, 0), n = CATS_P.reduce((t, k) => t + o[k].n, 0);
    return `<section class="carte pertes-brain" id="b-pertes"><div class="g-tete"><h2>🗑️ Pertes et gaspillage · ${nomMois(m)}</h2><button type="button" class="lien" data-aller="atelier">Détail dans l’Atelier</button></div>${n ? `<p class="aide">Total du mois : <b class="${tot > 0 ? 'down' : ''}">${eur(tot)}</b>. Les produits périmés et perdus sont l’argent à récupérer en premier.</p>${pertesTuiles()}` : '<p class="aide">Aucune perte enregistrée ce mois-ci.</p>'}</section>`; };
  /* V6: menus and dishes first (shop + menu choice, dish sheets) */
  const blocMenus6 = () => { if (!platsVisible()) return ''; const { menus, dans, sel } = modelePlats();
    return `<details class="v6-plus v6-menus" id="v6-menus"${G.v6menus ? ' open' : ''}><summary>🍽️ Menus et plats : le menu de chaque boutique, les fiches des plats (ingrédients, conservation)</summary>
      <section class="carte at-s" id="plats"><div class="rang"><label>Boutique <select id="pl-lieu">${Object.entries(LIEUX).map(([k, v]) => `<option value="${k}"${lieu() === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Menu <select id="pl-menu"><option value="tous"${sel === 'tous' ? ' selected' : ''}>Tous les plats</option>${menus.map(x => `<option value="${esc(x.mn.id)}"${sel === x.mn.id ? ' selected' : ''}>${esc(x.mn.titre)}</option>`).join('')}${dans.size && dans.size < G.d.recettes.length ? `<option value="autres"${sel === 'autres' ? ' selected' : ''}>Hors menu</option>` : ''}</select></label></div></section>
      ${fichesCarte().replace('<h2>6 · Menus et fiches des plats</h2>', '<h2>Fiches des plats</h2>').replace('<button type="button" class="lien" data-at-haut>changer de menu (section 1)</button>', '')}</details>`; };
  const imprimer = (titre, corps) => { const w = open('', '_blank'); if (!w) return A().dire('Autorisez les fenêtres pour imprimer.', false); w.document.write(`<meta charset="utf-8"><title>${esc(titre)}</title><style>body{font:14px sans-serif;margin:24px}table{border-collapse:collapse;width:100%;margin:8px 0 22px}td,th{border:1px solid #999;padding:6px;text-align:left}.etq{display:inline-block;width:62mm;border:2px solid #000;border-radius:6px;padding:8px;margin:4px;vertical-align:top;font-size:13px}.etq b{font-size:15px}h2{margin:18px 0 4px}</style>${corps}<script>MBLangue.page(w); setTimeout(()=>print(),300)<\/script>`); w.document.close(); };


  /* ═════════ ATELIER V2 (owner, 3 Dec 2026: "save current atelier ui as v1 and create a brand new atelier ui ... easy to use,
     manage inventory resupply while minimizing inventory and delivery trips"). V1 stays available (switch at the top, kept per
     browser). V2 = one cockpit: the day in 4 steps, then 3 lanes (shops' dishes vs minimum, central kitchen ingredients vs
     minimum, delivery trips of the week); every V1 tool stays below, folded. ═════════ */
  /* ═════════ STORE RECEIPTS (owner, 4 Dec 2026): each shop confirms what arrived; a shortfall is a loss taken off its shelf ═════════ */
  const aConfirmer = () => G.d.lots.filter(l => l.statut !== 'perdu' && l.jour <= auj() && l.jour >= plus(auj(), -7))
    .flatMap(l => (l.envois || []).filter(([d, q]) => q > 0 && !(l.recus || []).some(x => x[0] === d)).map(([d, q]) => ({ l, d, q, b: destBoutique(d), r: rec(l.recette) }))).filter(x => x.b === 'sophia' || x.b === 'antibes');
  const recevoir = (l, d, q0) => { const env = ((l.envois || []).find(e => e[0] === d) || [0, 0])[1], q = Math.min(env, Math.max(0, q0)), manque = Math.round((env - q) * 1000) / 1000, r = rec(l.recette);
    l.recus = [...(l.recus || []).filter(x => x[0] !== d), [d, q]];
    if (manque > 0) G.d.ecarts.push({ id: uid('e'), jour: auj(), type: 'perte', boutique: destBoutique(d), ref: l.id, qte: manque, valeur: Math.round((r ? cout1(r) : 0) * manque * 100) / 100, motif: 'Manquant à la réception' });
    return manque; };
  const blocReceptions = () => { if (!platsVisible()) return ''; const L = aConfirmer();
    return `<div class="v2-recep"><h4>Réceptions en boutique à confirmer (${L.length})</h4>${L.length ? `<p class="aide">La boutique compte ce qui arrive et confirme. Un manque est enregistré en perte et retiré du rayon.</p><ul class="at-l">${L.map(x => `<li><b>${esc(x.r ? x.r.nom : x.l.recette)}</b> → ${BTQ[x.b]}<small>envoyé ${nb(x.q, 0)} le ${fr(x.l.jour)} · lot ${esc(x.l.id.toUpperCase())}</small><span class="rang"><label>reçu <input type="number" min="0" max="${x.q}" step="1" value="${x.q}" data-rc aria-label="Portions reçues de ${esc(x.r ? x.r.nom : '')} à ${BTQ[x.b]}"></label><button type="button" class="btn" data-rc-ok="${x.l.id}|${x.d}">Reçu</button></span></li>`).join('')}</ul>${L.length > 1 ? `<button type="button" class="lien" data-rc-tout>Tout reçu comme envoyé (${L.length})</button>` : ''}` : '<p class="ok">✓ Toutes les livraisons sont confirmées.</p>'}</div>`; };
  /* ═════════ WEEKLY COUNT OF THE CENTRAL DISH STOCK (owner, 4 Dec 2026): counted vs expected; the gap is recorded and corrects the stock ═════════ */
  const dernierComptageC = () => G.d.ecarts.filter(e => e.ref === 'comptage-central').sort((a, b) => b.jour.localeCompare(a.jour))[0] || null;
  const ecartComptage = j => G.d.ecarts.filter(e => e.jour === j && e.motif === 'Comptage central' && e.ref !== 'comptage-central').reduce((o, e) => ({ q: o.q + e.qte, v: o.v + (e.valeur || 0) }), { q: 0, v: 0 });
  const retirerCentral = (r, q) => { let reste = q; const L = G.d.lots.filter(l => l.recette === r.id && l.statut === 'produit' && (!l.dlc || l.dlc >= auj())).sort((a, b) => (a.dlc || '').localeCompare(b.dlc || ''));
    for (const l of L) { if (reste <= 0) break; const env = (l.envois || []).reduce((t, e) => t + e[1], 0), dispo = Math.max(0, (l.qte || 0) - env), t = Math.min(dispo, reste); if (t <= 0) continue; reste -= t;
      if (t >= dispo - 1e-9) { if (env > 0) { l.qte = env; l.statut = 'envoye'; } else l.statut = 'perdu'; } else l.qte = Math.round((l.qte - t) * 1000) / 1000; } };
  const blocComptageCentral = T => { const cpt = !!G.cptC, dc = dernierComptageC(), e = dc ? ecartComptage(dc.jour) : null;
    return `<div class="rang">${cpt ? '<button type="button" class="btn vert" data-cc-ok>Enregistrer le comptage</button><button type="button" class="lien" data-cc-go>Annuler</button>' : '<button type="button" data-cc-go>Compter le stock central</button>'}<small>${dc ? `dernier comptage le ${fr(dc.jour)} · écart ${nb(e.q, 0)} portion(s), ${eur(e.v)}` : 'jamais compté : à faire chaque lundi'}</small></div>
      <ul class="v2-ings">${T.map(x => `<li><span>${esc(x.r.nom)}<small>${nb(x.pret, 0)} prêts / sécurité ${nb(x.minC, 0)}${x.planifie > 0 ? ` · ${nb(x.planifie, 0)} produits demain` : ''}</small></span><span>${cpt ? `<input type="number" min="0" max="100000" step="1" data-cc="${x.r.id}" value="${Math.round(x.pret)}" aria-label="${esc(x.r.nom)} : portions comptées à la cuisine centrale">` : `${barre(x.pret, x.minC, x.minC + Math.round(x.moyT * 2), `${x.r.nom} : ${x.pret} prêts, sécurité ${x.minC}`)}${x.minC && x.pret < x.minC && x.produire > x.planifie ? `<button type="button" class="btn" data-cprod="${x.r.id}">Produire ${nb(x.produire - x.planifie, 0)}</button>` : ''}`}</span></li>`).join('') || '<li>Aucun plat vendu.</li>'}</ul>`; };
  const compterCentral = async () => { const j = auj(); let n = 0, ec = 0;
    for (const i of $$('[data-cc]')) { if (i.value === '') continue; const r = rec(i.dataset.cc); if (!r) continue; const att = Math.round(pretDe(r)), q = Math.max(0, Math.round(+i.value) || 0), d = att - q; n++;
      if (d > 0) retirerCentral(r, d);
      if (d < 0) G.d.lots.push({ id: nouvelId('c' + j.slice(2).replace(/-/g, '') + '-' + r.id), recette: r.id, qte: -d, jour: j, dlc: plus(j, Math.min(consJ(r), cycleMax())), operateur: '', envois: [], recus: [], statut: 'produit', note: 'Trouvé au comptage du stock central' });
      if (d) { G.d.ecarts.push({ id: uid('e'), jour: j, type: 'inventaire', boutique: AT(), ref: r.id, qte: d, valeur: Math.round(cout1(r) * d * 100) / 100, motif: 'Comptage central' }); ec += d; } }
    G.d.ecarts.push({ id: uid('e'), jour: j, type: 'inventaire', boutique: AT(), ref: 'comptage-central', qte: 0, valeur: 0, motif: 'Comptage central' });
    G.cptC = false; await sauver('lots', 'ecarts'); rendre(); A().dire(`Comptage du stock central enregistré (${n} plat(s)) : ${ec ? `écart de ${nb(ec, 0)} portion(s), stock corrigé` : 'aucun écart'}.`); };
  /* ═════════ AUTOMATIC TILL SALES (owner, 4 Dec 2026): one secret key per shop; the till or its export tool sends the day's sales ═════════ */
  const derVente = b => (G.ventes || []).filter(l => (l.b === 'antibes' ? 'antibes' : 'sophia') === b).map(l => l.j).sort().pop() || '';
  const blocCaisseAuto = () => { if (!G.caisseAuto) return ''; const adm = estAdmin(), J = G.jetonNeuf, C = G.caisseAuto, hd = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
    return `<details class="v2-caisse"${J ? ' open' : ''}><summary>Ventes de caisse automatiques · ${Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} : ${C[b] ? (C[b].dernier ? 'reçues le ' + hd(C[b].dernier) : 'clé créée, rien reçu') : 'non branchée'}`).join(' · ')}</summary>
      <p class="aide">Chaque boutique a sa clé secrète. La caisse ou son outil d’export (Zelty, Zapier, Make…) envoie les ventes du jour en POST à <code>${esc(G.urlCaisse)}</code>, avec l’en-tête <code>Authorization: Bearer &lt;clé&gt;</code> et le corps JSON <code>{"lignes":[{"d":"2026-12-04T12:30:00Z","p":"Bò bún","q":2,"m":3398}]}</code> (m = montant TTC en centimes). Les doublons sont ignorés, le stock en rayon se met à jour seul. Le réglage se fait du côté de la caisse : demandez-le à votre fournisseur de caisse.</p>
      ${J ? `<p class="v-demo">Clé de ${BTQ[J.b]}, affichée une seule fois : copiez-la maintenant · <code>${esc(J.jeton)}</code></p>` : ''}
      ${adm ? `<div class="rang">${Object.keys(BTQ).map(b => `<button type="button" data-ca-cle="${b}">${C[b] ? 'Nouvelle clé' : 'Créer la clé'} · ${BTQ[b].split(' ')[0]}</button>${C[b] ? `<button type="button" class="lien" data-ca-x="${b}">Retirer la clé ${BTQ[b].split(' ')[0]}</button>` : ''}`).join('')}</div>` : '<p class="aide">Seul un administrateur crée les clés.</p>'}</details>`; };
  const brancherStockPlus = () => {
    $$('[data-rc-ok]').forEach(b => { b.onclick = A().action(async () => { const [lid, d] = b.dataset.rcOk.split('|'), l = G.d.lots.find(x => x.id === lid); if (!l) return; const q = Math.max(0, Math.round(+b.closest('li').querySelector('[data-rc]').value || 0));
      const m = recevoir(l, d, q); await sauver('lots', 'ecarts'); rendre(); A().dire(m ? `Réception confirmée : ${nb(m, 0)} portion(s) manquante(s), enregistrée(s) en perte.` : 'Réception confirmée.', !m); }); });
    $$('[data-rc-tout]').forEach(b => { b.onclick = A().action(async () => { const L = aConfirmer(); if (!confirm(`Confirmer ${L.length} réception(s) comme envoyées ?`)) return; for (const x of L) recevoir(x.l, x.d, x.q); await sauver('lots', 'ecarts'); rendre(); A().dire(`${L.length} réception(s) confirmée(s).`); }); });
    $$('[data-cc-go]').forEach(b => { b.onclick = () => { G.cptC = !G.cptC; rendre(); }; });
    $$('[data-cc-ok]').forEach(b => { b.onclick = A().action(compterCentral); });
    $$('[data-ca-cle]').forEach(b => { b.onclick = A().action(async () => { const bt = b.dataset.caCle; if (G.caisseAuto[bt] && !confirm(`Créer une nouvelle clé pour ${BTQ[bt]} ? L’ancienne cessera de fonctionner.`)) return;
      const r = await A().api('ventes/jeton', { boutique: bt }); G.jetonNeuf = { b: bt, jeton: r.jeton }; G.caisseAuto[bt] = { fin: r.jeton.slice(-4), le: new Date().toISOString(), dernier: '' }; if (r.url) G.urlCaisse = r.url; rendre(); A().dire(`Clé de ${BTQ[bt]} créée : copiez-la, elle ne sera plus affichée.`); }); });
    $$('[data-ca-x]').forEach(b => { b.onclick = A().action(async () => { const bt = b.dataset.caX; if (!confirm(`Retirer la clé de ${BTQ[bt]} ? La caisse ne pourra plus envoyer ses ventes.`)) return; await A().api('ventes/jeton', { boutique: bt, retirer: true }); G.caisseAuto[bt] = null; if (G.jetonNeuf && G.jetonNeuf.b === bt) G.jetonNeuf = null; rendre(); }); }); };
  /* ═════════ 4 FIGURES OF THE WEEK + MONDAY REVIEW (owner, 4 Dec 2026), shown in Boon Brain ═════════ */
  const kpiStock = () => memo('ks', () => { const de = plus(auj(), -6), a = auj();
    const P = G.d.lots.filter(l => l.jour >= de && l.jour <= a && !/^(Depuis le stock central|Trouvé au comptage)/.test(l.note || '')), coutProd = P.reduce((t, l) => t + coutLot(l), 0);
    const pertes = G.d.ecarts.filter(e => e.jour >= de && e.jour <= a).reduce((t, e) => t + (e.valeur || 0), 0);
    const rupt = reaprovTous().flatMap(x => x.lieux.filter(l => l.moy > 0 && l.s.q === 0).map(l => `${x.r.nom} · ${BTQ[l.b].split(' ')[0]}`));
    const traj = {}; for (const b of Object.keys(BTQ)) traj[b] = new Set(G.d.lots.filter(l => l.statut !== 'perdu' && l.jour >= de && l.jour <= a && (l.envois || []).some(([d, q]) => q > 0 && destBoutique(d) === b)).map(l => l.jour)).size;
    const R = G.d.recettes.map(r => ({ m: motsVente(r), c: cout1(r) })); let ht = 0, mat = 0;
    for (const l of (G.ventes || []).filter(l => l.j >= de && l.j <= a)) { ht += l.m / 100 / (1 + tvaVente(l) / 100); const n = norm(l.p), x = R.find(y => y.m.some(k => n.includes(k))); if (x) mat += x.c * l.q; }
    return { perte: coutProd > 0 ? pertes / coutProd : NaN, pertes, coutProd, rupt, traj, fc: ht > 0 ? mat / ht : NaN }; });
  const carteStockSemaine = () => { if (!platsVisible()) return ''; const k = kpiStock(), T = reaprovTous(), C = T.filter(x => x.cl === 'C' && x.moyT > 0 && x.moyT < 1), plaf = T.filter(x => x.plafond && x.vend), dc = dernierComptageC(), L = aConfirmer(), ok = c => c ? '<span class="pl-st ok"><span aria-hidden="true">✓</span> fait</span>' : '<span class="pl-st orange"><span aria-hidden="true">!</span> à faire</span>';
    const venteOk = Object.keys(BTQ).every(b => derVente(b) >= plus(auj(), -1));
    return `<section class="carte" id="db-stock"><h2>Stock : 4 chiffres de la semaine</h2><p class="aide">7 derniers jours. Cibles : pertes ≤ 3 % de ce qui est produit, aucune rupture, livraisons = jours fixes, food cost ≤ 32 %.</p>
      ${kpi([['Pertes', Number.isFinite(k.perte) ? pc(k.perte) : '–', k.coutProd > 0 ? `${eur(k.pertes)} sur ${eur(k.coutProd)} produits` : 'aucune production cette semaine', k.perte > 0.03 ? 'g-neg' : ''],
        ['Ruptures en rayon', String(k.rupt.length), k.rupt.length ? esc(k.rupt.slice(0, 3).join(', ')) + (k.rupt.length > 3 ? '…' : '') : 'aucun plat vendu à 0 en ce moment', k.rupt.length ? 'g-neg' : ''],
        ['Livraisons faites', Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} ${k.traj[b]}`).join(' · '), `prévu : ${Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} ${joursLivr(b).length}`).join(' · ')} par semaine`],
        ['Food cost', Number.isFinite(k.fc) ? pc(k.fc) : '–', Number.isFinite(k.fc) ? 'coût matière des plats vendus ÷ CA HT' : 'importez les ventes de la semaine', k.fc > 0.32 ? 'g-neg' : '']])}
      <h3>Revue du lundi</h3><ul class="g-revue">
        <li>${ok(dc && dc.jour >= plus(auj(), -6))} <b>Compter le stock central</b> <small>${dc ? `dernier comptage le ${fr(dc.jour)}, écart ${nb(ecartComptage(dc.jour).q, 0)} portion(s) (${eur(ecartComptage(dc.jour).v)})` : 'jamais compté'} · Atelier, « Compter le stock central »</small></li>
        <li>${ok(!L.length)} <b>Réceptions confirmées par les boutiques</b> <small>${L.length ? `${L.length} livraison(s) à confirmer` : 'toutes confirmées'}</small></li>
        <li>${ok(venteOk)} <b>Ventes de caisse à jour</b> <small>${Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} : ${derVente(b) ? fr(derVente(b)) : 'aucune'}`).join(' · ')}</small></li>
        <li>${ok(!C.length)} <b>Plats C peu vendus</b> <small>${C.length ? C.map(x => `${esc(x.r.nom)} (${nb(x.moyT, 1)} / jour)`).join(', ') + ' : garder, produire moins souvent ou retirer de la carte' : 'aucun plat sous 1 vente par jour'}</small></li>
        <li>${ok(!plaf.length)} <b>Plats limités par le dish total time to live (${cycleMax()} j)</b> <small>${plaf.length ? `${plaf.length} plat(s) : ${plaf.slice(0, 6).map(x => `${esc(x.r.nom)} ${nb(x.garde, 0)} j`).join(', ')}${plaf.length > 6 ? '…' : ''} · vérifiez leur durée de conservation dans leur fiche` : 'aucun'}</small></li>
        <li><b>Ajuster les niveaux</b> <small>zones de sécurité (${seuilTxt()}), stock central (${joursCentral()} j), jours de livraison (${Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} ${joursLivrTxt(b)}`).join(', ')}) : Atelier</small></li></ul>
      <button type="button" class="g-btn" data-aller="atelier">Ouvrir l’Atelier</button></section>`; };
  const alarmesStock = () => { if (!platsVisible()) return []; const out = [], L = aConfirmer().filter(x => x.l.jour < auj()), dc = dernierComptageC();
    if (L.length) out.push([`${L.length} livraison(s) non confirmée(s) par les boutiques`, `${[...new Set(L.map(x => BTQ[x.b]))].join(', ')} : comptez et confirmez la réception dans l’Atelier`, 'atelier', 'orange', 'Production', 'reception']);
    if (!dc || dc.jour < plus(auj(), -6)) out.push(['Compter le stock central de plats', dc ? `Dernier comptage le ${fr(dc.jour)} : à faire chaque lundi` : 'Jamais compté : à faire chaque lundi', 'atelier', 'jaune', 'Gaspillage', 'comptage']);
    if ((G.ventes || []).length) { const vx = Object.keys(BTQ).filter(b => derVente(b) < plus(auj(), -1)); if (vx.length) out.push([`Ventes de caisse en retard : ${vx.map(b => BTQ[b]).join(', ')}`, vx.map(b => `${BTQ[b]} : dernières ventes ${derVente(b) ? 'du ' + fr(derVente(b)) : 'jamais reçues'}`).join(' · ') + ' : le stock en rayon n’est plus à jour', 'atelier', 'orange', 'Prévision', 'ventes-retard']); }
    return out; };
  /* Atelier versions (owner, 4 Dec 2026: "save this atelier workflow version as V4, start from scratch with V5"): V5 = the six
     cascaded rules (default for everyone, once: a choice made before V5 existed is reset to V5 one time), V4 = the cockpit
     (stored value 'v2', kept so saved choices and tests stay valid), V1 = the full page */
  /* "show only V6 as the default process + V5 as optional" (owner, 4 Dec 2026, later): V4 and V1 leave the switcher; a choice of
     V4 or V1 saved before is reset to V6 once (flag mb-atelier-v6). Their code stays (tests pin them); V1's tools stay in the
     "Tous les outils détaillés" fold of V6 and V5. */
  const uiAt = () => { try { if (!localStorage.getItem('mb-atelier-v5')) { localStorage.setItem('mb-atelier-v5', '1'); localStorage.removeItem('mb-atelier-ui'); }
    if (!localStorage.getItem('mb-atelier-v6')) { localStorage.setItem('mb-atelier-v6', '1'); if (/^v[12]$/.test(localStorage.getItem('mb-atelier-ui') || '')) localStorage.removeItem('mb-atelier-ui'); }
    const v = localStorage.getItem('mb-atelier-ui'); return v === 'v1' || v === 'v2' ? v : 'v6'; } catch { return 'v6'; } };
  /* "remove v5" (owner, 4 Dec 2026, on a screenshot crossing out the V5 button): V6 is the only strategy, the switcher is gone and
     a saved V5 choice opens V6. V5's code is no longer reachable from the page. */
  const choixUi = () => '';
  /* bullet bar: stock (fill), minimum (red line), target after delivery (dark tick) */
  const barre = (q, min, cible, txt) => { const max = Math.max(q || 0, min || 0, cible || 0, 1) * 1.08, p = v => Math.min(100, Math.max(0, v / max * 100)).toFixed(1), ton = q == null ? 'gris' : min && q < min ? 'rouge' : cible && q < cible ? 'orange' : 'vert';
    return `<div class="v2-barre" title="${esc(txt || '')}"><div class="v2-fond"><i class="v2-q ${ton}" style="width:${q == null ? 0 : p(q)}%"></i>${min ? `<i class="v2-min" style="left:${p(min)}%"></i>` : ''}${cible ? `<i class="v2-cib" style="left:${p(cible)}%"></i>` : ''}</div></div>`; };
  /* delivery trips over the next 7 days: each shop on its rhythm; load = need of the first trip, then sales × interval + margin */
  const tournees = () => { const T = reaprov(), J = joursEntre(plus(auj(), 1), plus(auj(), 7)), out = {};
    for (const b of Object.keys(BTQ)) { const p0 = prochLivr(b), moyB = T.reduce((t, x) => t + (x.lieux.find(l => l.b === b) || {}).moy || 0, 0);
      out[b] = J.map(j => { const va = estJourLivr(b, j), premier = j === p0 && p0 === plus(auj(), 1);
        return { j, va, q: !va ? 0 : premier ? T.reduce((t, x) => t + (x.lieux.find(l => l.b === b) || {}).besoin || 0, 0) : Math.round(moyB * couvLivr(b, j) * (1 + margePl())) }; }); }
    return { J, out }; };
  const pageV2 = v1 => { const T = reaprov(), A2 = stockAtelierMin(), aF = T.filter(x => x.aFaire), P = G.d.commandes.filter(c => c.statut === 'panier'), R = G.d.commandes.filter(c => c.statut === 'envoyee'), adm = estAdmin();
    const sousB = Object.keys(BTQ).map(b => T.filter(x => { const l = x.lieux.find(y => y.b === b); return l.min && l.s.q != null && l.s.q < l.min; }).length), sousA = A2.filter(x => x.st < x.M), sousC = T.filter(x => x.minC && x.pret < x.minC), valA = G.d.ingredients.reduce((t, i) => t + centrale(i) * prixU(i), 0);
    const { J, out } = tournees(), trajets = Object.values(out).reduce((t, l) => t + l.filter(x => x.va).length, 0), quotidien = Object.keys(BTQ).length * 7, cpt = G.d.comptesPlats.some(c => c.jour === auj());
    const sem = A2.filter(x => x.q > 0), coutSem = sem.reduce((t, x) => t + x.q * prixU(x.i), 0), nomJ = j => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
    const etape = (n, titre, etat, fait, bouton) => `<li class="v2-etape${fait ? ' fait' : ''}"><span class="v2-n" aria-hidden="true">${fait ? '✓' : n}</span><div><b>${titre}</b><small>${etat}</small></div>${bouton || ''}</li>`;
    const ligneB = x => `<tr><td><button type="button" class="lien" data-v2-fiche="${x.r.id}">${esc(x.r.nom)}</button> ${badgeAbc(x.r)}<small>se garde ${nb(x.garde, 0)} j</small>${txtPlafond(x)}</td>
      ${x.lieux.map(l => `<td>${barre(l.s.q, l.min, l.max, `${BTQ[l.b]} : ${l.s.q ?? '?'} en rayon, mini ${l.min}, maxi ${l.max}`)}<small><button type="button" class="lien" data-livrer="${x.r.id}:${l.b}" title="Livrer depuis le stock central jusqu’au maxi">🚚 livrer</button> <b>${l.s.q == null ? '?' : nb(l.s.q, 0)}</b> · mini ${nb(l.min, 0)} · maxi ${nb(l.max, 0)} · ${l.jours == null ? '–' : nb(l.jours, 1) + ' j'}<span class="v2-src">${esc(l.s.src)}</span>${l.besoin ? ` · <b>+${nb(l.besoin, 0)}</b> ${l.urgence ? 'sous la zone de sécurité' : l.jourLivr ? 'demain' : ''}` : l.jourLivr ? '' : ` · livré ${nomJ(l.pl)}`}</small></td>`).join('')}
      <td class="v2-act">${x.aFaire ? `<button type="button" class="btn" data-v2-cmd="${x.r.id}">Produire ${nb(x.produire - x.planifie, 0)}</button>` : x.planifie > 0 ? `<span class="pl-st ok"><span aria-hidden="true">✓</span> ${nb(x.planifie, 0)} demain</span> <button type="button" class="lien" data-v2-voir="${x.r.id}">voir</button>` : '<span class="pl-st ok"><span aria-hidden="true">✓</span> couvert</span>'}</td></tr>`;
    return `<h1>Atelier</h1>${blocWorkflow()}${bandeau()}${choixUi()}
    <section class="carte v2" id="v2">
      <div class="v2-kpi">
        <div class="${sousB.some(n => n) ? 'mal' : 'bon'}"><b>${sousB.map((n, k) => `${n}`).join(' · ')}</b><span>plats sous le minimum</span><small>${Object.values(BTQ).map(n => n.split(' ')[0]).join(' · ')}</small></div>
        <div class="${sousC.length ? 'mal' : 'bon'}"><b>${sousC.length}</b><span>plats prêts sous le minimum</span><small>cuisine centrale · ${joursCentral()} j des deux boutiques</small></div>
        <div><b>${eur(valA).replace(/,\d+/, '')}</b><span>stock de la cuisine centrale</span><small>valeur des ingrédients</small></div>
        <div class="bon"><b>${trajets}</b><span>livraisons prévues sur 7 jours</span><small>jours fixes · au lieu de ${quotidien} en livrant chaque jour</small></div></div>
      <h2>Aujourd’hui en 4 étapes</h2>
      <ol class="v2-etapes">
        ${(() => { const der = b => (G.ventes || []).filter(l => (l.b === 'antibes' ? 'antibes' : 'sophia') === b).map(l => l.j).sort().pop() || '', ok = Object.keys(BTQ).every(b => der(b) >= plus(auj(), -1));
          return etape(1, 'Ventes de caisse', `${Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} : ${der(b) ? 'jusqu’au ' + fr(der(b)) : 'aucune vente importée'}`).join(' · ')} · en rayon = livré − ventes de caisse − commandes en ligne`, ok, `<button type="button" class="btn" data-v2-ventes>Importer les ventes</button>`); })()}
        ${etape(2, 'Produire et livrer', aF.length ? `${aF.length} plat(s) · ${nb(aF.reduce((t, x) => t + x.produire - x.planifie, 0), 0)} portions pour demain` : 'tout est planifié ou couvert', !aF.length, aF.length ? `<button type="button" class="btn vert" data-v2-tout>Tout produire</button>` : '')}
        ${etape(3, 'Confirmer les commandes fournisseurs', P.length ? `${P.length} au panier · ${eur(P.reduce((t, c) => t + totalCmd(c), 0))} HT${adm ? '' : ' · attend l’administrateur'}` : sem.length ? `commande de la semaine prête : ${eur(coutSem)} HT` : 'panier vide', !P.length && !sem.length, P.length ? `<button type="button" class="btn" data-v2-aller="g-panier">Voir le panier</button>` : sem.length ? `<button type="button" class="btn" data-v2-sem>Préparer la commande de la semaine</button>` : '')}
        ${etape(4, 'Recevoir les livraisons', R.length ? `${R.length} commande(s) en route` : 'rien en route', !R.length, R.length ? `<button type="button" data-v2-aller="at-cmd">Recevoir</button>` : '')}
      </ol>
      ${blocRuptures()}
      ${blocCaisseAuto()}
      ${P.length ? `<div class="v2-panier"><h3>🧺 Liste de courses à valider</h3><ul>${P.map(c => `<li><b>${esc(c.fournisseur || 'Sans fournisseur')}</b> · ${c.lignes.length} ingrédient(s) · ${eur(totalCmd(c))} HT ${adm ? `<select data-pa-mode="${c.id}" aria-label="Paiement">${Object.entries(PAIE).map(([k, v]) => `<option value="${k}"${modePaie(c) === k ? ' selected' : ''}>${v}</option>`).join('')}</select><button type="button" class="btn vert" data-pa-ok="${c.id}">Confirmer</button>` : '<small>attend l’administrateur</small>'}</li>`).join('')}</ul></div>` : ''}
      <div class="v2-voies">
        <div class="v2-voie"><h3>Boutiques · plats en rayon</h3><p class="aide">Barre = portions en rayon (livré par la cuisine centrale − vendu en caisse) ; trait rouge = mini, la zone de sécurité (${seuilTxt()} de ventes) ; trait foncé = maxi, le niveau après livraison. Livraison : ${Object.keys(BTQ).map(b => `${BTQ[b].split(' ')[0]} ${joursLivrTxt(b)}`).join(', ')}. A, B, C = part du chiffre (A = 80 %).</p>
          <div class="v-defile"><table class="v-tab v2-t"><thead><tr><th>Plat</th>${Object.keys(BTQ).map(b => `<th>${BTQ[b]}<small>prochaine livraison ${nomJ(prochLivr(b))}</small></th>`).join('')}<th></th></tr></thead><tbody>${T.slice().sort((a, b) => a.cl.localeCompare(b.cl) || a.jmin - b.jmin).map(ligneB).join('') || '<tr><td colspan="4">Aucun plat vendu.</td></tr>'}</tbody></table></div>
          ${blocReceptions()}</div>
        <div class="v2-voie"><h3>Cuisine centrale (Sophia) · plats prêts</h3><p class="aide">Plats prêts à livrer. Trait rouge = stock de sécurité (${joursCentral()} j de ventes des deux boutiques, moins si le plat ne se garde pas aussi longtemps). Sous ce niveau : « Produire » commande les ingrédients selon la fiche du plat × portions.</p>
          ${blocComptageCentral(T)}
          <p class="aide">Ingrédients : ${sousA.length ? `<b class="down">${sousA.length} sous le minimum</b>` : 'tous au-dessus du minimum'} · commande d’ingrédients chaque ${JOURS_SEM[jourCmd() - 1]} (prochaine ${prochCmd() === auj() ? 'aujourd’hui' : frc(prochCmd())}) · détail dans les outils (section 2).</p></div>
        <div class="v2-voie"><h3>Livraisons · 7 prochains jours</h3><p class="aide">Jours de livraison fixes : chaque livraison remonte les plats à leur maxi (jusqu’à la livraison suivante + ${nb(margePl() * 100, 0)} %, dans la limite de leur conservation). Un plat sous sa zone de sécurité est livré dès le lendemain.</p>${choixLivr()}
          <div class="v-defile"><table class="v-tab v2-cal"><thead><tr><th></th>${J.map(j => `<th>${nomJ(j)}</th>`).join('')}</tr></thead><tbody>${Object.keys(BTQ).map(b => `<tr><th>${BTQ[b].split(' ')[0]}</th>${out[b].map(x => `<td class="${x.va ? 'va' : ''}">${x.va ? `🚚<small>${nb(x.q, 0)} portions</small>` : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
      </div>
    </section>
    <details class="v2-outils" id="v2-outils"${G.v2outils ? ' open' : ''}><summary>Tous les outils détaillés : réassort plat par plat, panier et commandes, dates limites, ventes, planning, Production Manager, fiches des plats (interface V1)</summary>${v1.replace(/^<h1>Atelier<\/h1>/, '').replace(bandeau(), '')}</details>`; };
  /* ═════════ ATELIER V5: SIX CASCADED RULES (owner, 4 Dec 2026, choices made with the owner the same evening)
     1 shop stock = delivered − till sales − online orders.
     2 IF a shop has less than 2 days of a dish's sales (today + tomorrow) THEN it is short: delivered at once from the
       central kitchen's ready dishes when there are some, otherwise produced (rule 4).
     3 TWO deliveries a week, Monday and Thursday, both shops: each brings the shop to 2 days + the days until the next
       delivery, so it never falls under 2 days in between; capped by what the dish keeps (flagged "livraison en plus").
     4 the central kitchen produces, the day before each delivery, both shops' deliveries + 1 day of safety stock − what is
       ready, in whole batches; the ingredients missing for it go to the basket.
     5 IF an ingredient's central stock covers less than 7 days of both shops' production (fresh goods: until the next fresh
       order, they are ordered twice a week) THEN it is short.
     6 the weekly order (fresh twice a week) brings every ingredient back to 7 days (fresh: its cycle) + the supplier's delay,
       minus stock and orders on their way, rounded to the pack; one order per supplier; the administrator confirms. */
  const V5 = { minJ: 2, livr: [0, 3], secuC: 1, ingJ: 7 };
  const prochLivr5 = de => { for (let k = 0; k < 8; k++) { const j = plus(de, k); if (V5.livr.includes(jw(j))) return j; } return de; };
  const pointDe = b => { const pts = pointsActifs(); return pts.find(q => q.boutique === b && q.type === 'bistro') || pts.find(q => q.boutique === b); };
  const regles5 = () => memo('v5', () => { const dem = plus(auj(), 1), f0 = resteAujourdhui(), nd = prochLivr5(dem), nd2 = prochLivr5(plus(nd, 1)), gap = ecartJ(nd, nd2), avantJ = f0 + Math.max(0, ecartJ(auj(), nd) - 1), jp = ecartJ(auj(), nd) >= 1 ? plus(nd, -1) : auj();
    const plats = G.d.recettes.map(r => { const N = r.lot > 0 ? r.lot : 10, garde = Math.min(consJ(r), cycleMax());
      const lieux = Object.keys(BTQ).map(b => { const s = stockPlat(r, b), moy = moyJour(r, b), q = s.q, jMin = Math.min(V5.minJ, garde), capMin = moy > 0 && garde < V5.minJ, min = moy > 0 ? Math.ceil(moy * jMin - 1e-9) : 0;
        const jC = Math.min(V5.minJ + gap, garde), cap = moy > 0 && V5.minJ + gap > garde, cible = moy > 0 ? Math.ceil(moy * jC - 1e-9) : 0;
        const attendu = q == null ? 0 : Math.max(0, q - moy * avantJ), livraison = moy > 0 ? Math.max(0, Math.ceil(cible - attendu - 1e-9)) : 0;
        /* until the next delivery, from today: used by "Livrer maintenant" (rule 2) and, on a delivery day, by the day's round (rule 3) */
        const jU = Math.min(V5.minJ + ecartJ(auj(), nd), garde), jusqua = moy > 0 ? Math.max(0, Math.ceil(moy * jU - (q || 0) - 1e-9)) : 0;
        const sous = moy > 0 && q != null && q < min, urgent = sous ? jusqua : 0;
        return { b, s, q, moy, jMin, capMin, min, cible, jC, cap, attendu, livraison, sous, urgent, jusqua, jours: moy > 0 && q != null ? q / moy : null }; });
      const moyT = lieux.reduce((t, l) => t + l.moy, 0), pret = pretDe(r), secu = moyT > 0 ? Math.ceil(moyT * V5.secuC - 1e-9) : 0, tot = lieux.reduce((t, l) => t + l.livraison, 0);
      const brut = Math.max(0, tot + secu - pret), produire = brut > 0 ? Math.ceil(brut / N - 1e-9) * N : 0;
      const planifie = G.d.besoins.filter(x => x.jour === jp).reduce((t, x) => t + ((x.lignes.find(l => l[0] === r.id) || [0, 0])[1]), 0);
      return { r, N, garde, lieux, moyT, pret, secu, tot, produire, planifie, aFaire: produire > 0 && planifie < produire, cap: lieux.some(l => l.cap) }; }).filter(x => x.moyT > 0);
    const ings = stockAtelierMin().map(x => { const T = x.fr ? Math.min(V5.ingJ, cycleFrais()) : V5.ingJ, brut = x.uj * (T + x.d) - x.st - x.rt;
      return { ...x, T, couvre: x.st / x.uj, court: x.st < x.uj * T, couvert: x.st + x.rt >= x.uj * T, cmd: brut > 1e-9 ? arrondiLot(brut, x.i) : 0 }; });
    return { nd, nd2, gap, jp, plats, ings, aujLivr: V5.livr.includes(jw(auj())) }; });
  /* rule 3 on a delivery day (Monday, Thursday): ship every dish to both shops from the central kitchen's ready dishes,
     up to 2 days + the days until the next delivery (capped by what the dish keeps) */
  const tournee5 = async () => { const R = regles5(), L = [];
    for (const x of R.plats) { let pret = x.pret; for (const l of x.lieux) { const n = Math.min(pret, l.jusqua), p = pointDe(l.b); if (n > 0 && p) { L.push([x, l.b, p, n]); pret -= n; } } }
    if (!L.length) return A().dire('Rien à livrer : les boutiques sont au niveau, ou rien n’est prêt à la cuisine centrale.');
    if (!confirm(`Livrer aujourd’hui ${nb(L.reduce((t, y) => t + y[3], 0), 0)} portions (${L.length} ligne(s)) depuis la cuisine centrale ?`)) return;
    for (const [x, , p, n] of L) transferer(x.r, p.id, n, auj()); await sauver('lots'); rendre();
    A().dire(`Livraison du jour faite : ${Object.keys(BTQ).map(b => `${BTQ[b]} ${nb(L.filter(y => y[1] === b).reduce((t, y) => t + y[3], 0), 0)}`).join(' · ')} portions.`); };
  /* rule 2: deliver a short dish now, from the central kitchen's ready dishes, up to 2 days + the days until the next delivery */
  const livrer5 = async (rid, b) => { const x = regles5().plats.find(y => y.r.id === rid), l = x && x.lieux.find(y => y.b === b), p = pointDe(b); if (!l) return;
    if (!p) return A().dire(`Aucun point actif pour ${BTQ[b]} (outils › points de distribution).`, false);
    if (!(x.pret > 0)) return A().dire(`Pas de ${x.r.nom} prêt à la cuisine centrale : il sera produit (règle 4).`, false);
    const n = Math.min(x.pret, l.urgent || l.livraison); if (!n) return A().dire(`${BTQ[b]} a assez de ${x.r.nom}.`);
    if (!confirm(`Livrer ${n} portion(s) de ${x.r.nom} à ${BTQ[b]} maintenant ?`)) return;
    const fait = transferer(x.r, p.id, n, auj()); await sauver('lots'); rendre(); A().dire(`${fait} portion(s) de ${x.r.nom} livrée(s) à ${BTQ[b]}.`); };
  /* rules 3 + 4: plan the production of the day before the next delivery (per shop + central safety), missing ingredients to the basket */
  const produire5 = async () => { const R = regles5(), L = R.plats.filter(x => x.aFaire); if (!L.length) return A().dire('Rien à produire : la prochaine livraison est couverte.');
    if (!confirm(`Planifier la production du ${frc(R.jp)} (${L.length} plat(s), ${nb(L.reduce((t, x) => t + x.produire, 0), 0)} portions) et mettre les ingrédients qui manquent au panier ?`)) return;
    const ligneB = (dest, rid, n) => { let B = G.d.besoins.find(y => y.jour === R.jp && y.dest === dest); if (!B) { B = { id: ('b' + R.jp.replace(/-/g, '') + '-' + dest).slice(0, 40), jour: R.jp, dest, lignes: [] }; G.d.besoins.push(B); }
      B.lignes = B.lignes.filter(([k]) => k !== rid); if (n > 0) B.lignes.push([rid, n]); };
    /* the batch goes to the central kitchen's ready dishes; the delivery day's round (rule 3) ships the shops from there */
    for (const x of L) ligneB('central', x.r.id, x.produire);
    const rows = lignesCmd(Object.fromEntries(L.map(x => [x.r.id, x.produire])), L.map(x => x.r.id)), parF = {};
    for (const y of rows) if (y.cmd > 0) (parF[y.i.fournisseur || ''] = parF[y.i.fournisseur || ''] || []).push([y.id, y.cmd]);
    const n = Object.entries(parF).map(([f, lignes]) => ({ id: uid('cmd'), jour: auj(), fournisseur: f, lignes, statut: 'panier', recue: '', source: `Production du ${frc(R.jp)} pour la livraison du ${frc(R.nd)}`.slice(0, 200) }));
    G.d.commandes.push(...n); await sauver('lots', 'besoins', 'commandes'); rendre();
    A().dire(`Production du ${frc(R.jp)} planifiée : ${L.map(x => `${x.r.nom} ${x.produire}`).join(' · ')}.${n.length ? ` ${n.length} commande(s) d’ingrédients au panier.` : ' Tous les ingrédients sont en stock.'}`); };
  /* rule 6: weekly order (fresh: twice a week) back to 7 days + the supplier's delay, one basket order per supplier */
  const commander5 = async () => { const L = regles5().ings.filter(x => x.cmd > 0); if (!L.length) return A().dire('Rien à commander : chaque ingrédient couvre ses 7 jours.');
    const parF = {}; for (const x of L) (parF[x.i.fournisseur || ''] = parF[x.i.fournisseur || ''] || []).push([x.id, x.cmd]);
    const n = Object.entries(parF).map(([f, lignes]) => ({ id: uid('cmd'), jour: auj(), fournisseur: f, lignes, statut: 'panier', recue: '', source: 'Commande V5 : 7 jours d’ingrédients (frais : jusqu’à la prochaine commande de frais)' }));
    if (!confirm(`Mettre ${n.length} commande(s) fournisseur au panier (${eur(n.reduce((t, c) => t + totalCmd(c), 0))} HT) ?`)) return;
    G.d.commandes.push(...n); await sauver('commandes'); rendre(); A().dire(`${n.length} commande(s) au panier, à confirmer par l’administrateur.`); };
  const pageV5 = v1 => { const R = regles5(), adm = estAdmin(), nomJ = j => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    const sous = R.plats.flatMap(x => x.lieux.filter(l => l.sous).map(l => [x, l])), aF = R.plats.filter(x => x.produire > 0), court = R.ings.filter(x => x.court), aC = R.ings.filter(x => x.cmd > 0);
    const P = G.d.commandes.filter(c => c.statut === 'panier'), E = G.d.commandes.filter(c => c.statut === 'envoyee');
    const der = b => (G.ventes || []).filter(l => (l.b === 'antibes' ? 'antibes' : 'sophia') === b).map(l => l.j).sort().pop() || '';
    const st = (ok, t) => `<span class="pl-st ${ok ? 'ok' : 'rouge'}"><span aria-hidden="true">${ok ? '✓' : '!'}</span> ${t}</span>`;
    const regle = (n, titre, si, etat, corps, act) => `<li class="v5-r" id="v5-r${n}"><div class="v5-t"><span class="v5-n" aria-hidden="true">${n}</span><div><h3>${titre}</h3><p class="v5-si">${si}</p></div>${etat}</div>${corps}${act ? `<div class="rang">${act}</div>` : ''}</li>`;
    const B = Object.keys(BTQ), court1 = n => BTQ[n].split(' ')[0];
    return `<h1>Atelier</h1>${blocWorkflow()}${bandeau()}${choixUi()}
    <section class="carte v5" id="v5"><div class="v5-tete"><h2>Le cycle en 6 règles</h2><p class="aide">Chaque règle découle de la précédente : ventes › stock des boutiques › livraisons › production › ingrédients › commande. Prochaine livraison : <b>${nomJ(R.nd)}</b> (puis ${nomJ(R.nd2)}) · production la veille, ${frc(R.jp)}.</p></div>
    <ol class="v5-l">
      ${regle(1, 'Ventes et commandes › stock des boutiques', 'Stock en rayon = livré par la cuisine centrale − ventes de caisse − commandes en ligne.', st(B.every(b => der(b) >= plus(auj(), -1)), B.map(b => `${court1(b)} : ${der(b) ? 'ventes du ' + fr(der(b)) : 'aucune vente importée'}`).join(' · ')),
        `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Plat</th>${B.map(b => `<th>${BTQ[b]}</th>`).join('')}</tr></thead><tbody>${R.plats.map(x => `<tr><td>${esc(x.r.nom)}</td>${x.lieux.map(l => `<td><b>${l.q == null ? '?' : nb(l.q, 0)}</b> en rayon<small>${nb(l.moy, 1)} / jour · ${esc(l.s.src)}</small></td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
        '<button type="button" class="btn" data-v5-ventes>Importer les ventes</button>')}
      ${regle(2, 'Chaque boutique garde au moins 2 jours de ventes', 'SI un plat a moins de 2 jours de ventes en rayon (aujourd’hui + demain) ALORS il est en rupture : livré tout de suite s’il y en a de prêt à la cuisine centrale, sinon produit (règle 4). Un plat qui se garde moins de 2 jours a pour minimum ce qu’il se garde (⏱).', st(!sous.length, sous.length ? `${sous.length} plat(s) sous 2 jours` : 'tous au-dessus de 2 jours'),
        sous.length ? `<ul class="v5-liste">${sous.map(([x, l]) => `<li><b>${esc(x.r.nom)}</b> · ${BTQ[l.b]} : <b>${nb(l.q, 0)}</b> en rayon pour un minimum de ${nb(l.min, 0)} (${nb(l.jMin, 0)} × ${nb(l.moy, 1)} / jour${l.capMin ? ` · ⏱ se garde ${nb(x.garde, 0)} j` : ''})${x.pret > 0 ? ` <button type="button" class="btn vert" data-v5-livrer="${x.r.id}:${l.b}">🚚 Livrer ${nb(Math.min(x.pret, l.urgent), 0)} maintenant</button>` : ' <small>rien de prêt : produit pour la prochaine livraison (règle 4)</small>'}</li>`).join('')}</ul>` : '', '')}
      ${regle(3, 'Deux livraisons par semaine : lundi et jeudi', `Chaque livraison remonte la boutique à 2 jours + les jours jusqu’à la livraison suivante (${R.gap} j), pour ne jamais passer sous 2 jours ; jamais plus que ce que le plat se garde (⏱).`, st(true, R.aujLivr ? `aujourd’hui, puis ${nomJ(R.nd)}` : `prochaine : ${nomJ(R.nd)}`),
        `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Plat · livraison du ${frc(R.nd)}</th>${B.map(b => `<th>${BTQ[b]}<small>stock attendu › objectif › à livrer</small></th>`).join('')}</tr></thead><tbody>${R.plats.map(x => `<tr><td>${esc(x.r.nom)}<small>se garde ${nb(x.garde, 0)} j</small></td>${x.lieux.map(l => `<td>${nb(l.attendu, 0)} › ${nb(l.cible, 0)} (${nb(l.jC, 0)} j) › <b>${nb(l.livraison, 0)}</b>${l.cap ? '<small class="down">⏱ se garde moins de 2 + ' + R.gap + ' j : livraison en plus nécessaire</small>' : ''}</td>`).join('')}</tr>`).join('')}
          <tr class="v5-tot"><td>Total</td>${B.map(b => `<td><b>${nb(R.plats.reduce((t, x) => t + x.lieux.find(l => l.b === b).livraison, 0), 0)}</b> portions</td>`).join('')}</tr></tbody></table></div>${blocReceptions()}`, R.aujLivr ? `<button type="button" class="btn vert" data-v5-tournee>🚚 Faire la livraison du jour (${nb(R.plats.reduce((t, x) => t + Math.min(x.pret, x.lieux.reduce((s, l) => s + l.jusqua, 0)), 0), 0)} portions)</button>` : '')}
      ${regle(4, 'La cuisine centrale produit pour ces livraisons', `Production du ${frc(R.jp)} = livraisons des deux boutiques + 1 jour de sécurité à la cuisine centrale − plats déjà prêts, en fournées entières.`, st(!R.plats.some(x => x.aFaire), aF.length ? (R.plats.some(x => x.aFaire) ? `${nb(aF.reduce((t, x) => t + x.produire, 0), 0)} portions à planifier` : 'production planifiée') : 'rien à produire'),
        `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Plat</th><th>Livraisons</th><th>+ sécurité</th><th>− prêt</th><th>À produire</th></tr></thead><tbody>${R.plats.map(x => `<tr><td>${esc(x.r.nom)}<small>fournée de ${nb(x.N, 0)}</small></td><td>${nb(x.tot, 0)}</td><td>${nb(x.secu, 0)}</td><td>${nb(x.pret, 0)}</td><td>${x.produire ? `<b>${nb(x.produire, 0)}</b>${x.planifie >= x.produire ? ' <span class="pl-st ok"><span aria-hidden="true">✓</span> planifié</span>' : ''}` : '<span class="ok">✓ couvert</span>'}</td></tr>`).join('')}</tbody></table></div>`,
        R.plats.some(x => x.aFaire) ? `<button type="button" class="btn vert" data-v5-prod>Produire pour la livraison du ${frc(R.nd)}</button>` : '')}
      ${regle(5, 'Les ingrédients couvrent 7 jours de production', `SI le stock d’un ingrédient couvre moins de 7 jours de production des deux boutiques (produits frais : jusqu’à la prochaine commande de frais, ${cycleFrais()} j) ALORS il manque.`, st(!court.length, court.length ? `${court.length} ingrédient(s) sous l’objectif` : 'tous couverts'),
        R.ings.length ? `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Ingrédient</th><th>Par jour</th><th>Objectif</th><th>Stock</th><th>En route</th><th>Couvre</th></tr></thead><tbody>${R.ings.slice().sort((a, b) => b.court - a.court || a.couvre - b.couvre).map(x => `<tr class="${x.court && !x.couvert ? 'g-manque' : ''}"><td>${esc(x.i.nom)}<small>${x.fr ? 'frais' : 'sec, surgelé'} · ${esc(x.i.fournisseur || 'sans fournisseur')}</small></td><td>${qte(x.uj, x.i.unite)}</td><td>${nb(x.T, 0)} j · ${qte(x.uj * x.T, x.i.unite)}</td><td>${qte(x.st, x.i.unite)}</td><td>${x.rt ? qte(x.rt, x.i.unite) : '–'}</td><td><span class="pl-st ${!x.court ? 'ok' : x.couvert ? 'orange' : 'rouge'}"><span aria-hidden="true">${x.court ? '!' : '✓'}</span> ${nb(x.couvre, 1)} j</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="aide">Pas encore de ventes ni de fiches ingrédients.</p>', '')}
      ${regle(6, 'La commande d’ingrédients remet 7 jours de stock', `Chaque ${JOURS_SEM[jourCmd() - 1]} (prochaine ${prochCmd() === auj() ? 'aujourd’hui' : frc(prochCmd())}) pour le sec et le surgelé, ${joursFrais().map(k => JOURS_SEM[k]).join(' et ')} pour le frais : quantité = objectif + délai du fournisseur − stock − en route, arrondie au colis ; une commande par fournisseur, confirmée par l’administrateur.`, st(!aC.length && !P.length, aC.length ? `${aC.length} ingrédient(s) à commander` : P.length ? `${P.length} commande(s) au panier` : 'rien à commander'),
        `${aC.length ? `<ul class="v5-liste">${Object.entries(aC.reduce((o, x) => { (o[x.i.fournisseur || ''] = o[x.i.fournisseur || ''] || []).push(x); return o; }, {})).map(([f, l]) => `<li><b>${esc(f || 'Sans fournisseur')}</b> · ${l.map(x => `${esc(x.i.nom)} ${qte(x.cmd, x.i.unite)}`).join(', ')} · ${eur(l.reduce((t, x) => t + x.cmd * prixU(x.i), 0))} HT</li>`).join('')}</ul>` : ''}
        ${P.length ? `<div class="v2-panier"><h3>🧺 Liste de courses à valider</h3><ul>${P.map(c => `<li><b>${esc(c.fournisseur || 'Sans fournisseur')}</b> · ${c.lignes.length} ingrédient(s) · ${eur(totalCmd(c))} HT ${adm ? `<select data-pa-mode="${c.id}" aria-label="Paiement">${Object.entries(PAIE).map(([k, v]) => `<option value="${k}"${modePaie(c) === k ? ' selected' : ''}>${v}</option>`).join('')}</select><button type="button" class="btn vert" data-pa-ok="${c.id}">Confirmer</button>` : '<small>attend l’administrateur</small>'}</li>`).join('')}</ul></div>` : ''}
        ${E.length ? `<p class="aide">${E.length} commande(s) en route : à la livraison, « Reçue » ajoute le stock et la facture. <button type="button" class="lien" data-v2-aller="at-cmd">Recevoir</button></p>` : ''}`,
        aC.length ? `<button type="button" class="btn vert" data-v5-cmd>Mettre la commande au panier (${eur(aC.reduce((t, x) => t + x.cmd * prixU(x.i), 0))} HT)</button>` : '')}
    </ol></section>
    <details class="v2-outils" id="v2-outils"${G.v2outils ? ' open' : ''}><summary>Tous les outils détaillés : réassort plat par plat, panier et commandes, dates limites, ventes, planning, Production Manager, fiches des plats (interface V1)</summary>${v1.replace(/^<h1>Atelier<\/h1>/, '').replace(bandeau(), '')}</details>`; };
  const brancherV5 = () => { if (!$('#v5')) return;
    const o = $('#v2-outils'); if (o) o.ontoggle = () => { G.v2outils = o.open; };
    $$('[data-v5-livrer]').forEach(b => { b.onclick = A().action(() => { const [rid, bq] = b.dataset.v5Livrer.split(':'); return livrer5(rid, bq); }); });
    $$('[data-v5-prod]').forEach(b => { b.onclick = A().action(produire5); });
    $$('[data-v5-tournee]').forEach(b => { b.onclick = A().action(tournee5); });
    $$('[data-v5-cmd]').forEach(b => { b.onclick = A().action(commander5); });
    $$('[data-v5-ventes]').forEach(b => { b.onclick = () => { const n = document.querySelector('[data-o="ventes"]'); if (n) n.click(); }; });
    $$('#v5 [data-v2-aller]').forEach(b => { b.onclick = () => { const e = document.getElementById(b.dataset.v2Aller); if (!e) return; ouvrirParents(e); G.v2outils = true; e.scrollIntoView({ block: 'start', behavior: 'instant' }); }; });
  };
  /* ═════════ ATELIER V6 · RECOMMENDED STRATEGY (owner, 4 Dec 2026: "build V6, add them as V5 and V6 strategies, the user can
     choose", "most realistic, taking the calendars of both locations", "rename V6 recommended strategy, put it first").
     From the owner's "Mode d'emploi Atelier" (PDF), the six Boon OS steps:
     1 sales of every till and channel → shelf stock per shop; A, B, C = share of revenue (A = 80 %).
     2 forecast per shop and weekday (same weekday, last 4 weeks), only on opening days: Sophia Mon-Fri 9:00-17:00, Antibes
       Tue-Sat 11:30-15:30 and 17:30-21:00 (closed on Monday), as on the site.
     3 need until the next supply: Antibes is delivered on Tuesday and Friday (one chef, one trip, kitchen days); Sophia, next
       to the kitchen, gets small batches every kitchen day (internal transfer). A batch is ready at 08:00 and is counted in
       HOURS up to the closing time of each day it covers (Tuesday 08:00 → Thursday 21:00 = 61 h), against what the dish keeps
       (capped by the Atelier's own cap); the days it cannot reach are flagged with the options before adding a trip.
     4 production = Sophia's batch + Antibes' delivery (tour days) + one service of safety on the A dishes only − ready dishes;
       a whole batch only when its surplus sells before its use-by date, else the exact quantity; shared bases made once.
     5 basket: gross = net ÷ measured yield; until the next receipt (dry, frozen: 7 days; fresh: next fresh receipt) + delay
       − stock − on the way, rounded to the pack; a fresh pack more than 25 % over the need is flagged.
     6 the shop confirms receipts; weekly figures and the two-week pilot decide on trips. */
  /* kitchen days and Antibes trip days: Tuesday and Friday trips, kitchen Monday to Friday, unless the owner applied another
     calendar (step 2, calendar optimiser) */
  /* kitchen and trip days: the calendar the owner saved, else the OPTIMISED one (owner, 5 Dec 2026: "optimize production: maintain
     sales with minimum refill days and minimum central production days"): fewest trips, then fewest kitchen days, every service covered */
  const V6 = { get tour() { const b = G.v6b, x = b ? (b.auto ? [] : b.T) : ((G.d && G.d.reglages) || {}).v6Tour || []; return x.length || (b && !b.auto) ? x : G.d ? optBest6().T : [1, 4]; }, get cuisine() { const b = G.v6b, x = b ? (b.auto ? [] : b.K) : ((G.d && G.d.reglages) || {}).v6Cuisine || []; return x.length || (b && !b.auto) ? x : G.d ? optBest6().K : [0, 1, 2, 3, 4]; },
    get pret() { const b = G.v6b, v = b ? b.pret : ((G.d && G.d.reglages) || {}).v6Pret; return v >= 5 ? v : 8; }, get trajet() { const b = G.v6b, v = b ? b.trajet : ((G.d && G.d.reglages) || {}).v6Trajet; return v > 0 ? v : 60; }, get marge() { const b = G.v6b; return Math.max(0, Math.min(24, (b ? b.marge : ((G.d && G.d.reglages) || {}).v6MargeH) || 0)); }, ingJ: 7,
    hor: { sophia: { j: [0, 1, 2, 3, 4], txt: '9:00-17:00', fin: 17, serv: 1 }, antibes: { j: [1, 2, 3, 4, 5], txt: '11:30-15:30 · 17:30-21:00', fin: 21, serv: 2 } } };
  const ouvert6 = (b, j) => ((V6.hor[b] || {}).j || []).includes(jw(j));
  const prochDe6 = (jours, de) => { for (let k = 0; k < 8; k++) { const j = plus(de, k); if (jours.includes(jw(j))) return j; } return de; };
  const prev6 = (r, b, j) => ouvert6(b, j) ? ventesPrevues(r, b, j, 1) : 0;
  const nomJ6 = j => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const jc6 = j => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
  /* services of each shop (owner's site hours): Antibes lunch ends 15:30 and dinner 21:00, half of the day's sales each (an
     assumption, shown as such); Sophia one service until 17:00 */
  const SERV6 = { sophia: [['journée', 17, 1]], antibes: [['midi', 15.5, 0.5], ['soir', 21, 0.5]] };
  /* SHOP INVENTORY (owner, 4 Dec 2026, "Implement shop inventory, reconciliation and a one-day stock buffer"):
     expected = last confirmed count + refills RECEIVED (confirmed by the shop) − till and online sales − logged removals.
     Sales and removals count only AFTER the count: by time when both carry one, else by day; a late or retried till import
     of sales made before the count is never taken off twice, and identical lines are counted once. Refills sent but not yet
     confirmed are "on the way" (they count for the coverage, not on the shelf); unconfirmed sends older than 7 days are taken
     as received (older records). A shortfall at receipt is the confirmed quantity, so its "Manquant à la réception" loss is
     not a removal here. Demo: the example stock is a count made yesterday evening. */
  const ventesB6 = b => memo('vb6:' + b, () => { const vu = new Set();
    return (G.ventes || []).filter(l => (l.b || 'sophia') === b).filter(l => { const k = [l.d || l.j, l.p, l.q, l.m, l.c].join('|'); if (vu.has(k)) return false; vu.add(k); return true; }).map(l => ({ l, n: norm(l.p) })); });
  const apres6 = (C, j, h) => !C ? true : h && C.h ? Date.parse(h) > Date.parse(C.h) : j > C.jour;
  const stock6 = (r, b) => memo('s6:' + r.id + ':' + b, () => {
    let C = dernierCompte(r, b);
    if (!C && G.demo) { const k = G.d.recettes.indexOf(r); C = { jour: plus(auj(), -1), h: '', qte: Math.round(moyJour(r, b) * DEMO_J[(k + (b === 'antibes' ? 3 : 0)) % DEMO_J.length]), demo: true }; }
    const recu = [], tr = [];
    for (const l of G.d.lots) { const jl = l.jourEnvoi || l.jour; if (l.recette !== r.id || l.statut === 'perdu' || (C && !(jl > C.jour))) continue;
      for (const [d, q] of l.envois || []) { if (destBoutique(d) !== b || !(q > 0)) continue; const rc = (l.recus || []).find(x => x[0] === d);
        if (rc) recu.push({ j: jl, q: rc[1] }); else if (jl >= plus(auj(), -7)) tr.push({ j: jl, q }); else recu.push({ j: jl, q }); } }
    if (!C && !recu.length && !tr.length) return { q: null, att: null, transit: 0, src: 'à compter' };
    if (!C) C = { jour: plus([...recu, ...tr].map(x => x.j).sort()[0], -1), h: '', qte: 0, aucun: true };
    const m = motsVente(r), V = { caisse: 0, ligne: 0 };
    for (const { l, n } of ventesB6(b)) if (m.some(w => n.includes(w)) && apres6(C, l.j, /T\d/.test(l.d || '') ? l.d : '')) V[l.c === 'site' ? 'ligne' : 'caisse'] += l.q;
    const rets = G.d.ecarts.filter(e => e.type === 'perte' && e.boutique === b && e.motif !== 'Manquant à la réception' && retraitDe(e, r) && apres6(C, e.jour, e.h));
    const base = C.qte || 0, R = recu.reduce((t, x) => t + x.q, 0), T = tr.reduce((t, x) => t + x.q, 0), S = V.caisse + V.ligne, X = rets.reduce((t, e) => t + e.qte, 0), att = base + R - S - X;
    return { q: Math.max(0, Math.round(att)), att, base, C, recu: R, transit: T, ventes: S, V, ret: X, rets,
      src: `${C.demo ? `exemple ${nb(base, 0)} (démo)` : C.aucun ? 'jamais compté : 0' : `compté ${nb(base, 0)} le ${fr(C.jour)}`} + reçu ${nb(R, 0)} − vendu ${nb(S, 0)}${X ? ` − retraits ${nb(X, 0)}` : ''}${T ? ` · ${nb(T, 0)} en route` : ''}` }; });
  /* usable on day X: the shelf + what is on its way, but never more than the portions sent to the shop that still keep on X
     (a lot whose use-by date is X or before does not count); no lot ever sent there (counted by hand, demo): all of it */
  const bon6 = (r, b, X) => { const s = stock6(r, b); if (s.q == null) return null; let lim = s.C && s.C.demo ? s.C.qte : 0, vu = false;
    for (const l of G.d.lots) if (l.recette === r.id && l.statut !== 'perdu') for (const [d, q] of l.envois || []) if (destBoutique(d) === b) { vu = true; if (!l.dlc || l.dlc > X) lim += q; }
    return Math.min(s.q + s.transit, vu ? lim : Infinity); };
  /* ready at the kitchen and still good on day j (earliest use-by first when sent) */
  const pret6 = (r, j) => G.d.lots.filter(l => l.recette === r.id && l.statut === 'produit' && (!l.dlc || l.dlc > j)).reduce((t, l) => t + Math.max(0, (l.qte || 0) - (l.envois || []).reduce((s, e) => s + e[1], 0)), 0);
  /* services a batch leaving on day P covers until the next supply S (excluded), within its life in hours from 08:00 */
  const couv6 = (r, b, P, S, garde) => { const H = garde * 24, jours = [], hors = [], servs = []; let need = 0, hMax = 0, manque = 0;
    for (let j = P; j < S; j = plus(j, 1)) { if (!ouvert6(b, j)) continue; const p = prev6(r, b, j); let ok = true;
      for (const [nom, fin, part] of SERV6[b]) { const h = ecartJ(P, j) * 24 + fin - V6.pret, s = { j, nom, h, q: p * part, ok: h <= H }; hMax = Math.max(hMax, h); servs.push(s); if (s.ok) need += s.q; else { ok = false; manque += s.q; } }
      (ok ? jours : hors).push(j); }
    return { jours, hors, need, hMax, H, servs, manque }; };
  /* ONE SELLING DAY OF BACKUP for the A dishes: the first open day hit if the next refill S were missed (closed days skipped:
     after Friday's tour, Sunday and Monday are closed, so it is Tuesday). Produced only when this batch still keeps then;
     nothing is stored at Antibes, so otherwise it is an alert with the latest time to act (that day, 08:00). */
  const secours6 = (r, b, P, S, garde, cl) => { if (cl !== 'A') return null; let j = S; for (let k = 0; k < 8 && !ouvert6(b, j); k++) j = plus(j, 1);
    const s = couv6(r, b, P, plus(j, 1), garde).servs.filter(x => x.j === j); if (!s.length) return null;
    return { j, q: s.reduce((t, x) => t + x.q, 0), ok: s.every(x => x.ok), h: (s.find(x => !x.ok) || s[s.length - 1]).h, H: garde * 24 }; };
  /* CAN THE STORE WAIT FOR ITS NEXT REFILL? stock now (shelf + on its way, still good today) against the forecast, service by
     service, from now until the next planned refill (Antibes: next tour; Sophia: next kitchen day). If it runs out first, the
     refill is re-planned: deliver before that day 08:00 (the button sends now from the kitchen's ready dishes). */
  const tient6 = (r, b) => { const S = b === 'antibes' ? prochDe6(V6.tour, plus(auj(), 1)) : prochDe6(V6.cuisine, plus(auj(), 1)), q = bon6(r, b, auj()); if (q == null) return null;
    let cum = 0; const hNow = (+new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).slice(0, 2));
    for (let j = auj(); j < S; j = plus(j, 1)) { if (!ouvert6(b, j)) continue; const p = prev6(r, b, j);
      for (const [nom, fin, part] of SERV6[b]) { if (j === auj() && fin <= hNow) continue; cum += p * part; if (cum > q + 1e-9) return { S, q, cum, ok: false, j, nom, avant: j === auj() ? auj() : j }; } }
    return { S, q, cum, ok: true }; };
  /* CALENDAR OPTIMISER: every set of kitchen days (Monday to Friday) and of Antibes trips (on a kitchen day when Antibes is open)
     is tried over a week; a service is covered when the latest supply before it is still within the shortest life of the A dishes
     (hours from 08:00 to the end of the service). Kept: everything covered, then the fewest trips, then the fewest kitchen days. */
  /* SMART CALENDAR (owner, 5 Dec 2026): one line per day from 5 h to 22 h - production (ready at the departure time), trip to
     Antibes (departure → arrival), and each shop's services coloured by freshness: green when the latest supply is still within
     the shelf life used by the calendar, red when the shop is open with nothing fresh (same rule as the optimiser). Auto-sync =
     the optimiser chooses the days; chips and sliders make a preview (nothing saved) until "Enregistrer". The freshness margin
     can only shorten the shelf life of the dish sheets, never extend it. */
  const nomB6 = b => String(BTQ[b] || b).split(' ')[0];
  const hm6 = s => { const [h, m] = String(s).trim().split(':'); return (+h || 0) + (+m || 0) / 60; };
  const servH6 = b => String(V6.hor[b].txt).split('·').map(x => x.split('-').map(hm6));
  const hTxt6 = h => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
  const reg6 = () => (G.d && G.d.reglages) || {};
  const auto6 = () => G.v6b ? G.v6b.auto : !((reg6().v6Tour || []).length || (reg6().v6Cuisine || []).length);
  const recul6 = (D, d) => { let e = 0; while (e < 7 && !D.includes((d - e + 7) % 7)) e++; return e; };
  const age6 = (b, d, K, T) => { if (b === 'sophia') return recul6(K, d); const e1 = recul6(T, d); if (e1 > 6) return 99; const e2 = recul6(K, (d - e1 + 7) % 7); return e2 > 6 ? 99 : e1 + e2; };
  const manque6 = (K, T) => { const H = optCalc6().H, pret = V6.pret, o = []; for (const b of ['sophia', 'antibes']) for (let d = 0; d < 7; d++) { if (!V6.hor[b].j.includes(d)) continue; const e = age6(b, d, K, T);
    for (const [nom, fin] of SERV6[b]) if (e > 6 || e * 24 + fin - pret > H) o.push([b, d, nom]); } return o; };
  const smart6 = R => { const O = optCalc6(), K = V6.cuisine, T = V6.tour, pret = V6.pret, traj = V6.trajet, arr = pret + traj / 60, H = O.H, M = manque6(K, T), b6 = G.v6b, adm = estAdmin(), auto = auto6();
    const h0 = 5, h1 = 22, X = h => ((Math.max(h0, Math.min(h1, h)) - h0) / (h1 - h0) * 100).toFixed(2) + '%', W = (a, z) => ((Math.min(h1, z) - Math.max(h0, a)) / (h1 - h0) * 100).toFixed(2) + '%';
    const bar = (a, z, cls, lib, tip) => z <= h0 || a >= h1 || z <= a ? '' : `<span class="tl-b ${cls}" style="left:${X(a)};width:${W(a, z)}" title="${esc(tip || lib)}">${lib}</span>`;
    const depuis = (D, j) => { let e = 0; while (e < 7 && !D.includes((jw(j) - e + 7) % 7)) e++; return e; };
    const ouvA = servH6('antibes')[0][0], tard = V6.tour.length && arr > ouvA;
    let ko = 0, okN = 0, perdu = 0;
    const lane = (lib, cls, html) => `<div class="tl-lane"><span class="tl-lib ${cls}">${lib.replace(/^(\S+) /, '<span class="tl-ic" aria-hidden="true">$1</span> ')}</span><div class="tl-piste">${html}</div></div>`;
    const jour = j => { const w = jw(j), cu = K.includes(w), tr = T.includes(w);
      const shop = b => { if (!ouvert6(b, j)) return `<span class="tl-ferme">fermée</span>`; const e = age6(b, jw(j), K, T), fin = e > 6 ? -1 : pret + H - e * 24, deb = (b === 'sophia' ? K : T).includes(jw(j)) ? (b === 'sophia' ? pret : arr) : h0;
        const band = e <= 6 && fin > h0 ? bar(deb, fin, 'tl-frais-' + b, '', `plats frais jusqu’à ${fin >= 24 ? 'demain' : hTxt6(fin)}`) : '';
        return band + servH6(b).map(([a, z], si) => { const ok = e <= 6 && e * 24 + z - pret <= H; if (j < auj()) { /* past: shown, not counted */ } else if (ok) okN++; else { ko++; perdu += prevB6(b, j) * (((SERV6[b] || [])[si] || [])[2] || 1); } return bar(a, z, ok ? 'tl-ok' : 'tl-ko', ok ? '✓' : '✗ rien de frais', `${BTQ[b]} ${hTxt6(a)}-${hTxt6(z)} : ${ok ? 'plats frais' : 'aucun plat frais'}`); }).join(''); };
      return `<div class="tl-jour${j === auj() ? ' tl-auj' : ''}${j < auj() ? ' tl-passe' : ''}" data-tl-j="${j}"><div class="tl-d">${jc6(j)}</div><div class="tl-lanes">
        ${lane('🍳 Production', 'c-prod', cu ? bar(Math.max(h0, pret - 3), pret, 'tl-prod', `lots prêts ${hTxt6(pret)}`) : '')}
        ${lane('🚚 Livraisons', 'c-liv', tr ? bar(pret, arr, 'tl-liv' + (tard ? ' tl-tard' : ''), `${hTxt6(pret)} → ${hTxt6(arr)}`, `départ ${hTxt6(pret)}, arrivée à Antibes ${hTxt6(arr)}`) : '')}
        ${lane('🏪 Sophia', 'c-so', shop('sophia'))}${lane('🏪 Antibes', 'c-an', shop('antibes'))}</div></div>`; };
    const ax = [6, 8, 10, 12, 14, 16, 18, 20, 22].map(h => `<span style="left:${X(h)}">${h} h</span>`).join('');
    const tlns = periode6().jours.map(jour).join('');
    const ruptures = Object.keys(BTQ).map(b => { const L = G.d.recettes.filter(r => moyJour(r, b) > 0).map(r => ({ r, t: tient6(r, b) })).filter(x => x.t && !x.t.ok).sort((x, y) => (x.t.j || '').localeCompare(y.t.j || '')); return { b, L, n: L.length }; });
    const P6 = periode6(), nProd = P6.jours.filter(j => K.includes(jw(j))).length, nLiv = P6.jours.filter(j => T.includes(jw(j))).length;
    const stats6 = `<div class="sm6-stats" id="sm6-stats"><small>${P6.titre}</small><span><b>${nProd}</b> jour(s) de production 🍳</span><span><b>${nLiv}</b> livraison(s) à Antibes 🚚</span></div>`;
    const chip = (attr, d, on, off, tip) => `<button type="button" class="sm6-chip${on ? ' on' : ''}${on && tip && !off ? ' warn' : ''}" ${attr}="${d}" aria-pressed="${on}"${off ? ' disabled' : ''}${tip ? ` title="${tip}"` : ''}>${NOMS_J[d]}</button>`;
    const ctl = adm ? `<div class="sm6-ctl">
        <div class="sm6-mode">Mode : <b class="${auto ? 'ok' : ''}">${auto ? '🔄 Auto Optimize' : '✋ Manuel'}</b> <button type="button" class="btn${auto ? ' vert' : ''}" data-sm6-auto aria-pressed="${auto}">🔄 Auto Optimize</button> <button type="button" class="btn${auto ? '' : ' vert'}" data-sm6-man aria-pressed="${!auto}">✋ Mode manuel</button><small>${auto ? 'Auto : l’optimiseur choisit le moins de jours de cuisine et de livraisons sans jamais laisser un service sans plats frais. Passez en mode manuel pour choisir vous-même les jours et voir l’effet sur les ventes des boutiques.' : 'Manuel : cochez les jours de production et de livraison, week-end compris. La frise se met à jour tout de suite : en rouge, les services des boutiques sans plats frais, et les ventes perdues.'}</small></div>
        <div class="sm6-jours"><div class="sm6-rows"><div class="sm6-l"><b>Jours de production</b> ${[0, 1, 2, 3, 4, 5, 6].map(d => chip('data-sm6-k', d, K.includes(d), auto, auto ? 'Passez en mode manuel pour changer' : !V6.hor.sophia.j.includes(d) ? 'Boutique de Sophia fermée : cuisine ce jour = heures en plus' : '')).join('')}</div>
        <div class="sm6-l"><b>Livraisons Antibes</b> ${[0, 1, 2, 3, 4, 5, 6].map(d => chip('data-sm6-t', d, T.includes(d), auto, auto ? 'Passez en mode manuel pour changer' : !V6.hor.antibes.j.includes(d) ? 'Antibes fermée ce jour' : !K.includes(d) ? 'Pas de cuisine ce jour : la livraison apporte les plats du dernier jour de cuisine' : '')).join('')}</div></div>${stats6}</div>
        <div class="sm6-sl"><label>Lots prêts et départ <input type="range" min="5" max="11" step="0.5" value="${pret}" data-sm6-r="pret"><output>${hTxt6(pret)}</output></label>
          <label>Temps de trajet vers Antibes <input type="range" min="15" max="180" step="15" value="${traj}" data-sm6-r="trajet"><output>${traj} min</output></label>
          <label>Marge de fraîcheur <input type="range" min="0" max="24" step="2" value="${V6.marge}" data-sm6-r="marge"><output>${V6.marge} h</output></label></div>
        <p class="aide">Durée de vie retenue par le calendrier : <b>${nb(H, 0)} h</b> (plat A le plus court${V6.marge ? ` moins ${V6.marge} h de marge` : ''}). La marge ne peut que raccourcir la durée des fiches, jamais l’allonger.</p>
        ${b6 ? `<p class="sm6-apercu">Aperçu non enregistré : toute la page (alertes, production, livraisons) est calculée avec ces réglages. <button type="button" class="btn vert" data-sm6-ok>Enregistrer</button> <button type="button" class="btn" data-sm6-non>Annuler</button></p>` : ''}</div>` : '';
    return `<div class="sm6" id="v6-smart">${barre6()}
      <p class="sm6-res">📅 <b>Calendrier</b> : ${ko ? `<span class="down">✗ ${ko} service(s) sans plats frais à venir sur la période affichée (en rouge) · ≈ ${nb(perdu, 0)} portions de ventes perdues</span>` : '<span class="ok">✓ La production et les livraisons couvrent tous les services des deux boutiques</span>'}${tard ? ` · <span class="down">🚚 arrivée à Antibes ${hTxt6(arr)}, après l’ouverture (${hTxt6(ouvA)})</span>` : V6.tour.length ? ` · <span class="ok">🚚 arrivée à Antibes ${hTxt6(arr)}, avant l’ouverture</span>` : ''}
        </p><p class="sm6-stock">📦 <b>Stock d’aujourd’hui</b> <small>(à part du calendrier)</small> : ${ruptures.map(x => x.n ? `<span class="down">${nomB6(x.b)} : ✗ ${x.n} plat(s) ne tiennent pas jusqu’à la prochaine livraison (${jc6(x.L[0].t.S)}) : ${x.L.slice(0, 3).map(y => esc(y.r.nom)).join(', ')}${x.n > 3 ? '…' : ''}, rupture ${jc6(x.L[0].t.j)} ${x.L[0].t.nom}</span>` : `<span class="ok">${nomB6(x.b)} : ✓ tient jusqu’à la prochaine livraison</span>`).join(' · ')}${ruptures.some(x => x.n) ? ' <button type="button" class="lien" data-v6-aller="v6-att">Voir et livrer maintenant</button><small class="sm6-note">Auto Optimize choisit les jours de la semaine ; un manque de stock aujourd’hui se règle par une livraison en plus.</small>' : ''}</p>${adm ? '' : stats6}
      ${ctl}
      <div class="v-defile"><div class="tl"><div class="tl-axe"><span class="tl-d"></span><div class="tl-lanes"><div class="tl-lane"><span class="tl-lib"></span><div class="tl-piste tl-ticks">${ax}</div></div></div></div>${tlns}</div></div>
      <p class="tl-leg"><span class="tl-b tl-prod">production</span> <span class="tl-b tl-liv">livraison</span> <span class="tl-b tl-frais-sophia">fraîcheur Sophia</span> <span class="tl-b tl-frais-antibes">fraîcheur Antibes</span> <span class="tl-b tl-ok">✓ service avec plats frais</span> <span class="tl-b tl-ko">✗ service sans plats frais</span></p></div>`; };
  const brancherSmart6 = () => { if (!$('#v6-smart')) return;
    const brouillon = () => G.v6b || (G.v6b = { auto: auto6(), K: [...V6.cuisine], T: [...V6.tour], pret: V6.pret, trajet: V6.trajet, marge: V6.marge });
    const maj = () => { G.memo = null; G.ancre6 = '#v6-smart'; rendre(); };
    $$('[data-sm6-k]').forEach(b => { b.onclick = () => { const B = brouillon(), d = +b.dataset.sm6K; B.auto = false; B.K = B.K.includes(d) ? B.K.filter(x => x !== d) : [...B.K, d].sort(); maj(); }; });
    $$('[data-sm6-t]').forEach(b => { b.onclick = () => { const B = brouillon(), d = +b.dataset.sm6T; B.auto = false; B.T = B.T.includes(d) ? B.T.filter(x => x !== d) : [...B.T, d].sort(); maj(); }; });
    $$('[data-sm6-r]').forEach(i => { const o = i.parentElement.querySelector('output'), k = i.dataset.sm6R, f = v => k === 'pret' ? hTxt6(v) : k === 'trajet' ? v + ' min' : v + ' h';
      i.oninput = () => { o.textContent = f(+i.value); }; i.onchange = () => { brouillon()[k] = +i.value; maj(); }; });
    const enr = async (auto) => { const B = G.v6b || brouillon(), rg = G.d.reglages || (G.d.reglages = {});
      if (!auto && (!B.K.length || !B.T.length)) return A().dire('Choisir au moins un jour de production et une tournée.', false);
      rg.v6Cuisine = auto ? [] : B.K; rg.v6Tour = auto ? [] : B.T; rg.v6Pret = B.pret; rg.v6Trajet = B.trajet; rg.v6MargeH = B.marge;
      G.v6b = null; G.memo = null; await sauver('reglages'); G.ancre6 = '#v6-smart'; rendre(); A().dire(auto ? 'Calendrier synchronisé automatiquement : l’optimiseur choisit les jours.' : 'Calendrier enregistré : production, tournées et alertes sont recalculées.'); };
    const a = $('[data-sm6-auto]'); if (a) a.onclick = A().action(() => enr(true));
    const mn = $('[data-sm6-man]'); if (mn) mn.onclick = () => { brouillon().auto = false; maj(); };
    const ok = $('[data-sm6-ok]'); if (ok) ok.onclick = A().action(() => enr(auto6()));
    const non = $('[data-sm6-non]'); if (non) non.onclick = () => { G.v6b = null; maj(); }; };
  const optCalc6 = () => memo('optc6', () => { const A_ = G.d.recettes.filter(r => classe(r) === 'A'), H = Math.max(12, 24 * Math.min(...(A_.length ? A_ : [{}]).map(r => Math.min(consJ(r), cycleMax()))) - V6.marge);
    const manque = (K, T) => { const o = []; for (const [b, D] of [['sophia', K], ['antibes', T]]) for (let d = 0; d < 7; d++) { if (!V6.hor[b].j.includes(d)) continue;
        let e = 0; while (e < 7 && !D.includes((d - e + 7) % 7)) e++; for (const [nom, fin] of SERV6[b]) if (e > 6 || e * 24 + fin - V6.pret > H) o.push([b, d, nom]); } return o; };
    const L = []; for (let m = 1; m < 32; m++) { const K = [0, 1, 2, 3, 4].filter(d => m >> d & 1), TT = K.filter(d => V6.hor.antibes.j.includes(d));
      for (let n = 1; n < 1 << TT.length; n++) { const T = TT.filter((d, i) => n >> i & 1); L.push({ K, T, M: manque(K, T) }); } }
    L.sort((a, b) => a.M.length - b.M.length || a.T.length - b.T.length || a.K.length - b.K.length);
    return { H, best: L[0], manque, ancien: { K: [0, 1, 2, 3, 4], T: [1, 4], M: manque([0, 1, 2, 3, 4], [1, 4]) } }; });
  const optBest6 = () => optCalc6().best;
  const opt6 = () => { const o = optCalc6(), sauve = !!(((G.d.reglages || {}).v6Tour || []).length || ((G.d.reglages || {}).v6Cuisine || []).length); return { ...o, sauve, actuel: { K: V6.cuisine, T: V6.tour, M: manque6(V6.cuisine, V6.tour) } }; };
  const utile6 = (r, b, q, P) => { if (q == null) return 0; let v = P > auj() && ouvert6(b, auj()) ? prev6(r, b, auj()) * resteAujourdhui() : 0;
    for (let j = plus(auj(), 1); j < P; j = plus(j, 1)) v += prev6(r, b, j); return Math.max(0, q - v); };
  const regles6 = () => memo('v6', () => { const P = prochDe6(V6.cuisine, plus(auj(), 1)), Pn = prochDe6(V6.cuisine, plus(P, 1)), T = prochDe6(V6.tour, plus(auj(), 1)), T2 = prochDe6(V6.tour, plus(T, 1)), tour = T === P;
    const plats = G.d.recettes.map(r => { const N = r.lot > 0 ? r.lot : 10, garde = Math.min(consJ(r), cycleMax()), cl = classe(r), s = {};
      for (const b of Object.keys(BTQ)) s[b] = stock6(r, b);
      const So = couv6(r, 'sophia', P, Pn, garde), An = couv6(r, 'antibes', T, T2, garde), uS = utile6(r, 'sophia', bon6(r, 'sophia', P), P), uA = utile6(r, 'antibes', bon6(r, 'antibes', T), T);
      const bkS = secours6(r, 'sophia', P, Pn, garde, cl), bkA = secours6(r, 'antibes', T, T2, garde, cl);
      const besS = Math.max(0, Math.ceil(So.need - uS - 1e-9)), besA = Math.max(0, Math.ceil(An.need - uA - 1e-9));
      /* the backup day only adds what the usable stock does not already cover, and only when the batch still keeps then */
      const avec = (C, u, bk) => Math.max(0, Math.ceil(C.need + (bk && bk.ok ? bk.q : 0) - u - 1e-9));
      const secu = (avec(So, uS, bkS) - besS) + (tour ? avec(An, uA, bkA) - besA : 0);
      const pret = pret6(r, P), brut = Math.max(0, besS + (tour ? besA : 0) + secu - pret);
      let debouche = 0; for (let k = 1; k < garde; k++) { const j = plus(P, k); if (!So.jours.includes(j)) debouche += prev6(r, 'sophia', j); }
      const entier = brut > 0 ? Math.ceil(brut / N - 1e-9) * N : 0, arrondi = brut > 0 && entier - brut <= debouche + 1e-9, produire = brut > 0 ? (arrondi ? entier : Math.ceil(brut - 1e-9)) : 0;
      const planifie = G.d.besoins.filter(x => x.jour === P).reduce((t, x) => t + ((x.lignes.find(l => l[0] === r.id) || [0, 0])[1]), 0), moyT = Object.keys(BTQ).reduce((t, b) => t + moyJour(r, b), 0);
      return { r, N, garde, cl, s, So, An, uS, uA, bkS, bkA, besS, besA, secu, pret, brut, entier, debouche, arrondi, produire, planifie, aFaire: produire > 0 && planifie < produire, moyT }; })
      .filter(x => x.moyT > 0).sort((a, b) => a.cl.localeCompare(b.cl) || b.moyT - a.moyT);
    const prod = Object.fromEntries(plats.filter(x => x.produire > 0).map(x => [x.r.id, x.produire])), aFaireB = prepasDe(prod);
    const bases = G.d.preparations.map(p => ({ p, plats: plats.filter(x => prepas(x.r.lignes)[p.id]).map(x => x.r), q: aFaireB[p.id] || 0 })).filter(x => x.plats.length).sort((a, b) => b.plats.length - a.plats.length || b.q - a.q);
    const ings = stockAtelierMin().map(x => { const J = V6.ingJ, /* 7 days of production of every dish for both shops, fresh included (owner: "buffer stock of 7 days of supply") */ besoin = x.uj * (J + x.d) - x.st - x.rt, cmd = besoin > 1e-9 ? arrondiLot(besoin, x.i) : 0, sur = cmd > 0 ? (cmd - besoin) / besoin : 0;
      return { ...x, T: J, besoin, couvre: x.st / x.uj, court: x.st < x.uj * J, couvert: x.st + x.rt >= x.uj * J, cmd, colis: x.fr && cmd > 0 && sur > 0.25 ? sur : 0 }; });
    /* alerts of step 3, grouped by shop, day and kind; each with its latest time to act */
    const al = {};
    const ajout = (cle, o, x) => { const a = al[cle] || (al[cle] = { ...o, plats: [] }); if (!a.plats.includes(x.r.nom)) a.plats.push(x.r.nom); a.A = a.A || x.cl === 'A'; };
    for (const x of plats) for (const [b, C, de, bk] of [['antibes', x.An, T, x.bkA], ['sophia', x.So, P, x.bkS]]) { if (!(moyJour(x.r, b) > 0)) continue;
      for (const s of C.servs.filter(y => !y.ok)) ajout(`h:${b}:${s.j}`, { type: 'hors', b, j: s.j, de, h: s.h, H: C.H, avant: s.j }, x);
      if (bk && !bk.ok) ajout(`s:${b}:${bk.j}`, { type: 'secours', b, j: bk.j, de, h: bk.h, H: bk.H, avant: bk.j }, x); }
    const alertes = Object.values(al).sort((a, b) => a.avant.localeCompare(b.avant) || (a.b === 'antibes' ? -1 : 1));
    return { P, Pn, T, T2, tour, plats, bases, ings, alertes, J: joursEntre(P, plus(P, 6)), aujTour: V6.tour.includes(jw(auj())), aujSophia: V6.cuisine.includes(jw(auj())) && ouvert6('sophia', auj()) }; });
  /* 7-DAY SOPHIA PRODUCTION PLAN: for each kitchen day, both shops' needs (Sophia's day + Antibes' tour + the backup day when it
     keeps), A dishes first; every ingredient (bases included) is taken from one running stock, so a shared ingredient is
     allocated once; supplier orders confirmed count from their expected arrival (confirmation + supplier delay) when it is
     before the prep; the chef's hands-on minutes are compared with the hours scheduled at the kitchen that day. */
  const plan7 = () => memo('p7', () => { const R = regles6(), jours = R.J.filter(j => V6.cuisine.includes(jw(j))), st = {}, arr = {}, parP = {}, manques = [];
    for (const i of G.d.ingredients) st[i.id] = centrale(i);
    for (const c of G.d.commandes.filter(c => c.statut === 'envoyee')) for (const [id, q] of c.lignes) { const i = ing(id); if (!i) continue; let j = plus(c.confirme || c.jour, delaiIng(i)); if (j < R.P) j = R.P; (arr[j] = arr[j] || []).push([id, q]); }
    const per = r => parP[r.id] || (parP[r.id] = besoins({ [r.id]: 1 }));
    let report = {};
    const J = jours.map(k => { for (const [id, q] of arr[k] || []) st[id] = (st[id] || 0) + q;
      const nk = prochDe6(V6.cuisine, plus(k, 1)), tour = V6.tour.includes(jw(k)), nT = prochDe6(V6.tour, plus(k, 1)), lignes = [], suite = {};
      for (const x of R.plats) { let s, a;
        const bkS = secours6(x.r, 'sophia', k, nk, x.garde, x.cl);
        if (k === R.P) { const tot = Math.max(0, x.produire); a = R.tour ? Math.min(tot, x.besA) : 0; s = tot - a; }
        else { const So = couv6(x.r, 'sophia', k, nk, x.garde); s = Math.max(0, Math.ceil(So.need + (bkS && bkS.ok ? bkS.q : 0) - (report[x.r.id] || 0) - 1e-9));
          a = 0; if (tour) { const An = couv6(x.r, 'antibes', k, nT, x.garde), bkA = secours6(x.r, 'antibes', k, nT, x.garde, x.cl); a = Math.max(0, Math.ceil(An.need + (bkA && bkA.ok ? bkA.q : 0) - 1e-9)); } }
        suite[x.r.id] = bkS && bkS.ok ? bkS.q : 0;
        const q = s + a; if (!(q > 0)) continue;
        const u = per(x.r); let m = q, cause = null;
        for (const [id, n] of Object.entries(u)) { if (!(n > 0)) continue; const pos = Math.floor(Math.max(0, st[id] || 0) / n + 1e-9); if (pos < m) { m = pos; cause = id; } }
        for (const [id, n] of Object.entries(u)) st[id] = (st[id] || 0) - n * m;
        lignes.push({ x, q, s, a, m });
        if (m < q) { const i = ing(cause), d = i ? delaiIng(i) : 1, avant = plus(k, -d), cS = Math.min(q - m, s), cA = q - m - cS;
          if (cS > 0) manques.push({ k, x, ou: 'sophia', n: cS, serv: `${jc6(k)} journée`, cause: i ? i.nom : cause, ing: i, avant });
          if (cA > 0) { const An = couv6(x.r, 'antibes', k, nT, x.garde), sv = An.servs.filter(y => y.ok).pop(); manques.push({ k, x, ou: 'antibes', n: cA, serv: sv ? `${jc6(sv.j)} ${sv.nom}` : jc6(k), cause: i ? i.nom : cause, ing: i, avant }); } } }
      report = suite;
      const aF = Object.fromEntries(lignes.filter(y => y.m > 0).map(y => [y.x.r.id, y.m])), equipe = equipeDu(k), K = Math.max(1, equipe.length);
      const charge = Math.round(Object.values(tachesProd(aF, false, K).T).reduce((t, y) => t + y.a, 0));
      const ids = new Set(equipe.map(e => e.id)), dispo = G.d.heures.filter(h => h.jour === k && ids.has(h.emp)).reduce((t, h) => t + Math.max(0, minutesH(h.fin) - minutesH(h.debut)), 0);
      if (charge > 0 && equipe.length && charge > dispo) manques.push({ k, ou: 'cuisine', n: charge - dispo, serv: `${jc6(k)} préparation`, cause: 'heures du chef', avant: plus(k, -1), heures: true });
      return { k, tour, lignes, charge, dispo, equipe, tot: lignes.reduce((t, y) => t + y.q, 0), court: lignes.reduce((t, y) => t + y.q - y.m, 0) }; });
    return { J, manques: manques.sort((a, b) => a.avant.localeCompare(b.avant) || a.k.localeCompare(b.k)) }; });
  /* today's sends: Antibes on a tour day (until the next tour, within the dish's life, + the backup day when it keeps), Sophia's
     day; what is already usable or on its way is taken off */
  const auj6 = () => { const a = auj(), T2 = prochDe6(V6.tour, plus(a, 1));
    return regles6().plats.map(x => { const An = couv6(x.r, 'antibes', a, T2, x.garde), bk = secours6(x.r, 'antibes', a, T2, x.garde, x.cl), uA = bon6(x.r, 'antibes', a) || 0, uS = bon6(x.r, 'sophia', a) || 0;
      return { x, antibes: Math.max(0, Math.ceil(An.need + (bk && bk.ok ? bk.q : 0) - uA - 1e-9)), sophia: ouvert6('sophia', a) ? Math.max(0, Math.ceil(prev6(x.r, 'sophia', a) - uS - 1e-9)) : 0 }; }); };
  const envoyer6 = async (b, titre) => { const p = pointDe(b); if (!p) return A().dire(`Aucun point actif pour ${BTQ[b]} (outils › points de distribution).`, false);
    const L = auj6().map(y => [y.x.r, Math.min(pretDe(y.x.r), y[b])]).filter(y => y[1] > 0);
    if (!L.length) return A().dire(`Rien à envoyer à ${BTQ[b]} : la boutique est couverte, ou rien n’est prêt à la cuisine centrale.`);
    if (!confirm(`${titre} : ${nb(L.reduce((t, y) => t + y[1], 0), 0)} portions (${L.length} plat(s)) depuis la cuisine centrale ?`)) return;
    for (const [r, n] of L) transferer(r, p.id, n, auj()); await sauver('lots'); rendre(); A().dire(`${titre} partie : ${L.map(([r, n]) => `${r.nom} ${nb(n, 0)}`).join(' · ')}. ${BTQ[b]} confirme la réception à l’arrivée.`); };
  const produire6 = async () => { const R = regles6(), L = R.plats.filter(x => x.aFaire); if (!L.length) return A().dire('Rien à produire : Sophia et la prochaine tournée sont couvertes.');
    if (!confirm(`Planifier la production du ${frc(R.P)} (${L.length} plat(s), ${nb(L.reduce((t, x) => t + x.produire, 0), 0)} portions, plats A d’abord) et mettre les ingrédients qui manquent au panier ?`)) return;
    let B = G.d.besoins.find(y => y.jour === R.P && y.dest === 'central'); if (!B) { B = { id: ('b' + R.P.replace(/-/g, '') + '-central').slice(0, 40), jour: R.P, dest: 'central', lignes: [] }; G.d.besoins.push(B); }
    for (const x of L) { B.lignes = B.lignes.filter(([k]) => k !== x.r.id); B.lignes.push([x.r.id, x.produire]); }
    const rows = lignesCmd(Object.fromEntries(L.map(x => [x.r.id, x.produire])), L.map(x => x.r.id)), parF = {};
    for (const y of rows) if (y.cmd > 0) (parF[y.i.fournisseur || ''] = parF[y.i.fournisseur || ''] || []).push([y.id, y.cmd]);
    const n = Object.entries(parF).map(([f, lignes]) => ({ id: uid('cmd'), jour: auj(), fournisseur: f, lignes, statut: 'panier', recue: '', source: `Production V6 du ${frc(R.P)}${R.tour ? ' (tournée Antibes)' : ''}`.slice(0, 200) }));
    G.d.commandes.push(...n); await sauver('besoins', 'commandes'); rendre();
    A().dire(`Production du ${frc(R.P)} planifiée : ${L.map(x => `${x.r.nom} ${x.produire}`).join(' · ')}.${n.length ? ` ${n.length} commande(s) d’ingrédients au panier, à confirmer par l’administrateur.` : ' Tous les ingrédients sont en stock.'}`); };
  const commander6 = async () => { const L = regles6().ings.filter(x => x.cmd > 0); if (!L.length) return A().dire('Rien à acheter : chaque ingrédient tient jusqu’à sa prochaine réception.');
    const parF = {}; for (const x of L) (parF[x.i.fournisseur || ''] = parF[x.i.fournisseur || ''] || []).push([x.id, x.cmd]);
    const n = Object.entries(parF).map(([f, lignes]) => ({ id: uid('cmd'), jour: auj(), fournisseur: f, lignes, statut: 'panier', recue: '', source: 'Panier V6 : jusqu’à la prochaine réception (sec, surgelé 7 j ; frais : réception suivante) + délai' }));
    if (!confirm(`Mettre ${n.length} commande(s) fournisseur au panier (${eur(n.reduce((t, c) => t + totalCmd(c), 0))} HT) ?`)) return;
    G.d.commandes.push(...n); await sauver('commandes'); rendre(); A().dire(`${n.length} commande(s) au panier, à confirmer par l’administrateur.`); };
  /* CLOSING COUNT (reconciliation): counted vs expected per dish; total gap = explained (removals logged since the last count:
     waste, staff meals, other) + unexplained. An unexplained gap is kept OPEN for review (an "inventaire" gap); the count is
     kept (history) and becomes the next start. */
  const MOTIFS6 = ['Produit périmé', 'Produit perdu', 'Perte (casse, erreur)', 'Repas du personnel', 'Autre'];
  const compter6 = async b => { const h = new Date().toISOString(), j = auj(); let n = 0, tot = 0, expl = 0, inex = 0;
    for (const i of $$(`[data-c6^="${b}:"]`)) { if (i.value === '') continue; const r = rec(i.dataset.c6.split(':')[1]); if (!r) continue; const s = stock6(r, b);
      const q = Math.max(0, Math.round(+i.value) || 0), att = Math.round(s.att ?? 0), ret = Math.round(s.ret || 0), ec = att - q; n++;
      G.d.comptesPlats.push({ id: uid('cp'), jour: j, h, boutique: b, recette: r.id, qte: q, att, ret });
      tot += ec + ret; expl += ret; inex += ec;
      if (ec) G.d.ecarts.push({ id: uid('e'), jour: j, h, type: 'inventaire', boutique: b, ref: r.id, qte: ec, valeur: Math.round(cout1(r) * ec * 100) / 100, motif: 'Écart de comptage non expliqué', etat: 'ouvert' }); }
    G.cpt6 = null; await sauver('comptesPlats', 'ecarts'); rendre();
    A().dire(`Comptage de ${BTQ[b]} enregistré (${n} plat(s)) : écart total ${nb(tot, 0)} = ${nb(expl, 0)} expliqué(s) + ${nb(inex, 0)} non expliqué(s)${inex ? ', à revoir' : ''}. Demain, le stock repart de ce comptage.`, !inex); };
  const dernierComptage6 = b => { const L = G.d.comptesPlats.filter(c => c.boutique === b && c.h).sort((x, y) => y.h.localeCompare(x.h)); if (!L.length) return null; const h = L[0].h, S = L.filter(c => c.h === h);
    return { h, jour: L[0].jour, n: S.length, tot: S.reduce((t, c) => t + (c.att || 0) + (c.ret || 0) - c.qte, 0), expl: S.reduce((t, c) => t + (c.ret || 0), 0), inex: S.reduce((t, c) => t + (c.att || 0) - c.qte, 0) }; };
  const pageV6 = v1 => { const R = regles6(), adm = estAdmin(), B = Object.keys(BTQ), c1 = b => BTQ[b].split(' ')[0], nomJ = nomJ6, jc = jc6, P7 = plan7();
    const st = (ok, t) => `<span class="pl-st ${ok ? 'ok' : 'rouge'}"><span aria-hidden="true">${ok ? '✓' : '!'}</span> ${t}</span>`;
    const plus6 = (titre, corps) => `<details class="v6-plus"><summary>${titre}</summary>${corps}</details>`;
    const garde6 = (id, titre, corps) => corps ? `<details class="v6-plus v6-outil" data-v6-garde="${id}"${(G.v6ouv || new Set()).has(id) ? ' open' : ''}><summary>${titre}</summary>${corps}</details>` : '';
    const X6 = { 1: garde6('pertes', '🗑️ Pertes et gaspillage : produits périmés, produits perdus, écarts', pertesCarte()), 2: garde6('points', '🏪 Points de vente', ptsCarte('Points de vente')), 5: garde6('cmd', '🚚 Commandes fournisseurs en route : recevoir', secCommandes(true)), 6: garde6('lots', '📦 Historique des livraisons : lots, envois et vers quelle boutique', lotsCarte(G.atJour || plus(auj(), 1), 'Historique des livraisons')) };
    const regle = (n, titre, si, etat, corps, act) => `<li class="v5-r" id="v6-r${n}"><div class="v5-t"><span class="v5-n" aria-hidden="true">${n}</span><div><h3>${titre}</h3><p class="v5-si">${si}</p></div>${etat}</div>${act ? `<div class="rang">${act}</div>` : ''}${corps}${X6[n] || ''}</li>`;
    const der = b => (G.ventes || []).filter(l => (l.b === 'antibes' ? 'antibes' : 'sophia') === b).map(l => l.j).sort().pop() || '';
    const aF = R.plats.filter(x => x.produire > 0), aC = R.ings.filter(x => x.cmd > 0), P = G.d.commandes.filter(c => c.statut === 'panier'), E = G.d.commandes.filter(c => c.statut === 'envoyee');
    const A6 = auj6(), nA = A6.reduce((t, y) => t + Math.min(y.x.pret, y.antibes), 0), nS = A6.reduce((t, y) => t + Math.min(y.x.pret, y.sophia), 0);
    const k = kpiStock(), aujO = B.filter(b => ouvert6(b, auj())), Ad = R.plats.filter(x => x.cl === 'A'), dispo = Ad.flatMap(x => aujO.filter(b => moyJour(x.r, b) > 0).map(b => (x.s[b] || {}).q > 0)), pDispo = dispo.length ? dispo.filter(Boolean).length / dispo.length : NaN;
    const servA = Ad.map(x => { const j = prochDe6(V6.hor.antibes.j, auj()), d = prev6(x.r, 'antibes', j) / V6.hor.antibes.serv; return d > 0 ? ((x.s.antibes || {}).q || 0) / d : null; }).filter(v => v != null), servMin = servA.length ? Math.min(...servA) : NaN;
    const cal = (lib, f) => `<tr><th>${lib}</th>${R.J.map(j => `<td${f(j)[1] ? ` class="${f(j)[1]}"` : ''}>${f(j)[0]}</td>`).join('')}</tr>`;
    const prevJ = (b, j) => R.plats.reduce((t, x) => t + prev6(x.r, b, j), 0);
    const revue = G.d.ecarts.filter(e => e.etat === 'ouvert').sort((a, b) => (b.h || b.jour).localeCompare(a.h || a.jour));
    const cpt = G.cpt6, compteAuj = b => G.d.comptesPlats.some(c => c.boutique === b && c.jour === auj() && c.h);
    const txtAl = a => a.type === 'hors' ? `<b>${c1(a.b)} · ${jc(a.j)} pas couvert</b> pour ${a.plats.length} plat(s) : le lot du ${jc(a.de)} aurait ${nb(a.h, 1)} h, il tient ${nb(a.H, 0)} h.`
      : `<b>${c1(a.b)} · jour de secours ${jc(a.j)}</b> : si la ${a.b === 'antibes' ? 'tournée' : 'production'} prévue ne se fait pas, ${a.plats.length} plat(s) A ne sont pas couverts (le lot du ${jc(a.de)} aurait ${nb(a.h, 1)} h, il tient ${nb(a.H, 0)} h).`;
    const avantTxt = j => `${j < auj() ? 'trop tard depuis le' : j === auj() ? 'aujourd’hui avant' : 'au plus tard'} ${jc(j)} 8 h`;
    /* "À faire aujourd'hui" (owner: "make this usable, easy to understand and to use"): action, who, deadline, button; problems first */
    const todo = [];
    const T_ = (urg, fait, qui, quoi, quand, btn) => todo.push({ urg, fait, qui, quoi, quand, btn });
    for (const d of (G.d.demandes || []).filter(x => x.etat === 'ouverte' || x.etat === 'acceptee')) T_(4, false, 'Chef', `Demande urgente de ${BTQ[d.boutique]} : ${lignesDem(d)}${d.note ? ` (${esc(d.note)})` : ''}${d.etat === 'acceptee' ? ' · acceptée' : ''}.`, `pour ${fmtAvant(d.avant)}`, d.etat === 'ouverte' ? `<button type="button" class="btn vert" data-dem-et="${d.id}:acceptee">Accepter</button><button type="button" class="lien" data-dem-et="${d.id}:refusee">Refuser</button>` : `<button type="button" class="btn vert" data-dem-et="${d.id}:livree">Livré</button>`);
    const ruptA0 = b => R.plats.filter(x => moyJour(x.r, b) > 0).map(x => ({ x, t: tient6(x.r, b) })).filter(y => y.t && !y.t.ok).sort((u, v) => u.t.avant.localeCompare(v.t.avant));
    /* no out-of-date dish on a shelf (owner: "avoid product in store to become out of date"): portions on the shelf that no
       longer keep today are to be removed (logged as a loss); those whose last day is today are sold first */
    for (const b of B) { const per = [], fin = []; for (const x of R.plats) { const s = x.s[b] || {}; if (s.q == null) continue; const tot = s.q, ok0 = bon6(x.r, b, auj()), ok1 = bon6(x.r, b, plus(auj(), 1)); const n0 = Math.max(0, Math.round(tot - Math.min(tot, ok0 ?? tot))), n1 = Math.max(0, Math.round(Math.min(tot, ok0 ?? tot) - Math.min(tot, ok1 ?? tot))); if (n0) per.push(`${x.r.nom} ${n0}`); if (n1) fin.push(`${x.r.nom} ${n1}`); }
      if (per.length) T_(3, false, 'Boutique', `${BTQ[b]} : portions périmées à retirer du rayon (${esc(per.join(', '))}). Les noter en retrait « Perte ».`, 'tout de suite', '<button type="button" class="lien" data-v6-aller="v6-r1">Noter le retrait</button>');
      if (fin.length) T_(2, false, 'Boutique', `${BTQ[b]} : à vendre en premier aujourd’hui, dernier jour (${esc(fin.join(', '))}).`, 'aujourd’hui', ''); }
    for (const b of B) { const KO = ruptA0(b); if (KO.length) T_(KO.some(y => y.t.avant <= auj()) ? 3 : 2, false, 'Chef', `${BTQ[b]} ne tient pas jusqu’à la prochaine livraison (${jc(KO[0].t.S)}) : ${KO.length} plat(s), d’abord ${esc(KO[0].x.r.nom)} (rupture ${jc(KO[0].t.j)} ${KO[0].t.nom}). Replanifier la livraison.`, avantTxt(KO.map(y => y.t.avant).sort()[0]), `<button type="button" class="btn vert" data-v6-urg="${b}">Livrer maintenant</button>`); }
    { const O = opt6(); if (O.actuel.M.length && O.best.M.length < O.actuel.M.length) T_(2, false, 'Administrateur', `Le calendrier actuel laisse ${O.actuel.M.length} service(s) sans plats frais. Le calendrier conseillé : cuisine ${O.best.K.map(d => NOMS_J[d]).join(', ')}, tournées ${O.best.T.map(d => NOMS_J[d]).join(', ')}.`, 'cette semaine', '<button type="button" class="lien" data-v6-aller="v6-opt">Voir et appliquer</button>'); }
    if (aConfirmer().length) T_(2, false, 'Boutique', `Confirmer ${aConfirmer().length} livraison(s) reçue(s) : compter ce qui est arrivé.`, 'à l’arrivée', '<button type="button" class="btn" data-v6-aller="v6-recep">Confirmer</button>');
    for (const a of R.alertes.filter(a => a.A && a.avant <= plus(auj(), 3)).slice(0, 4)) T_(a.avant <= plus(auj(), 1) ? 3 : 2, false, 'Administrateur + chef', `${txtAl(a)} ${a.b === 'antibes' ? 'Rien n’est stocké à Antibes.' : ''}`, avantTxt(a.avant), '<button type="button" class="lien" data-v6-aller="v6-r3">Voir les solutions</button>');
    for (const m of P7.manques.filter(m => m.avant <= plus(auj(), 2)).slice(0, 4)) T_(m.avant <= auj() ? 3 : 2, false, m.heures ? 'Administrateur' : 'Administrateur', m.heures ? `Cuisine du ${jc(m.k)} : il manque ${nb(m.n, 0)} min de chef pour la production prévue.` : `${esc(m.x.r.nom)} : ${nb(m.n, 0)} portion(s) manquent à ${c1(m.ou)} (${m.serv}) à cause de ${esc(m.cause)}.`, m.heures ? `planning ${avantTxt(m.avant).replace(' 8 h', '')}` : `commander ${avantTxt(m.avant)}`, '<button type="button" class="lien" data-v6-aller="v6-plan">Voir le plan</button>');
    if (R.aujTour) T_(1, nA === 0, 'Chef', nA ? `Charger la tournée d’Antibes : ${nb(nA, 0)} portions prêtes à partir.` : 'Tournée d’Antibes : rien d’autre à charger.', 'départ après 8 h', nA ? `<button type="button" class="btn vert" data-v6-tournee>🚚 Envoyer (${nb(nA, 0)})</button>` : '');
    if (R.aujSophia) T_(1, nS === 0, 'Chef', nS ? `Passer ${nb(nS, 0)} portions à la boutique de Sophia.` : 'Boutique de Sophia : couverte pour aujourd’hui.', 'avant 9 h', nS ? `<button type="button" class="btn" data-v6-sophia>Transférer (${nb(nS, 0)})</button>` : '');
    if (R.plats.some(x => x.aFaire)) T_(1, false, 'Chef', `Planifier la production du ${nomJ(R.P)} : ${nb(aF.reduce((t, x) => t + x.produire, 0), 0)} portions, plats A d’abord.`, 'aujourd’hui', `<button type="button" class="btn vert" data-v6-prod>Produire le ${frc(R.P)}</button>`);
    if (!G.d.heures.some(h => h.jour === R.P) && R.plats.some(x => x.produire > 0)) T_(1, false, 'Administrateur', `Saisir le planning de la cuisine du ${nomJ(R.P)} : personne n’est prévu.`, 'aujourd’hui', '<button type="button" class="lien" data-aller="equipe">Planning (Équipe)</button>');
    if (aC.length) T_(1, false, 'Chef', `Mettre au panier les ingrédients qui manquent (${aC.length}).`, 'aujourd’hui', `<button type="button" class="btn" data-v6-cmd>Panier (${eur(aC.reduce((t, x) => t + x.cmd * prixU(x.i), 0))} HT)</button>`);
    if (P.length) T_(1, false, 'Administrateur', `Vérifier les ${P.length} commande(s) du panier, puis « Commander » chacune.`, 'aujourd’hui', '<button type="button" class="btn" data-v6-aller="v6-panier">Voir le panier</button>');
    congesProches(30).filter(x => x.dernier <= plus(auj(), 3)).forEach(x => T_(1, false, 'Administrateur', `Stocker avant les congés de ${esc(x.f.nom)} (fermé du ${fr(x.a)} au ${fr(x.z)}) : ${x.dernier < auj() ? 'dernière commande dépassée, voir le secours' : 'dernière commande le ' + fr(x.dernier)}.`, x.dernier < auj() ? 'aujourd’hui' : 'avant le ' + fr(x.dernier), '<button type="button" class="btn" data-v6-aller="v6-conges">Voir les congés</button>'));
    if (revue.length) T_(2, false, 'Administrateur', `Revoir ${revue.length} écart(s) de comptage non expliqué(s).`, 'cette semaine', '<button type="button" class="lien" data-v6-aller="v6-revue">Revoir</button>');
    for (const b of aujO) T_(1, compteAuj(b), 'Boutique', compteAuj(b) ? `${BTQ[b]} : comptage du soir fait.` : `${BTQ[b]} : compter les plats à la fermeture.`, `à ${V6.hor[b].fin} h`, compteAuj(b) ? '' : `<button type="button" class="btn" data-v6-cpt="${b}">Compter ${c1(b)}</button>`);
    todo.sort((a, b) => a.fait - b.fait || b.urg - a.urg);
    const nbProb = todo.filter(t => !t.fait && t.urg >= 2).length;
    const blocTodo = `<div class="v6-todo" id="v6-todo"><h3>À faire aujourd’hui${nbProb ? ` <span class="pl-st rouge"><span aria-hidden="true">!</span> ${nbProb} problème(s)</span>` : ''}</h3>
      ${todo.length ? `<ol>${todo.map(t => `<li class="${t.fait ? 'fait' : t.urg >= 3 ? 'urg' : t.urg === 2 ? 'prob' : ''}"><span class="v6-ic" aria-hidden="true">${t.fait ? '✓' : t.urg >= 2 ? '!' : '•'}</span><span class="v6-quoi"><span class="v6-qui">${t.qui}</span> ${t.quoi}<small>${t.quand}</small></span>${t.btn ? `<span class="v6-btn">${t.btn}</span>` : ''}</li>`).join('')}</ol>` : '<p class="ok">✓ Rien à faire pour l’instant.</p>'}</div>`;
    /* step 1: expected stock, evening count, removals, open reviews */
    const cellS = (x, b) => { const s = x.s[b] || {}; if (cpt === b) return `<td><label class="v6-cpt">compté <input type="number" min="0" max="100000" step="1" data-c6="${b}:${x.r.id}" value="${s.att == null ? '' : Math.max(0, Math.round(s.att))}" aria-label="${esc(x.r.nom)} : portions comptées à ${BTQ[b]}"></label><small>attendu ${s.att == null ? '?' : nb(Math.round(s.att), 0)}</small></td>`;
      return `<td><b>${s.q == null ? '?' : nb(s.q, 0)}</b> attendu(s)${s.q == null ? '<small>à compter</small>' : `<small>${s.C && s.C.demo ? 'exemple' : s.C && s.C.aucun ? 'départ 0' : 'départ'} ${nb(s.base, 0)} + reçu ${nb(s.recu, 0)} − vendu ${nb(s.ventes, 0)}${s.ret ? ` − retraits ${nb(s.ret, 0)}` : ''}${s.transit ? ` · <span class="up">${nb(s.transit, 0)} en route</span>` : ''}</small>`}</td>`; };
    const DC = B.map(b => [b, dernierComptage6(b)]).filter(([, d]) => d);
    const corps1 = `${cpt ? `<p class="v-demo">Comptage du soir à <b>${BTQ[cpt]}</b> : tapez ce qu’il y a vraiment en rayon (la case montre l’attendu), puis « Enregistrer ».</p>` : ''}
      <div class="v-defile"><table class="v-tab v5-tab v6-stock"><thead><tr><th>Plat</th>${B.map(b => `<th>${BTQ[b]}<small>${der(b) ? 'ventes du ' + fr(der(b)) : 'aucune vente importée'}</small></th>`).join('')}</tr></thead><tbody>${R.plats.map(x => `<tr><td>${esc(x.r.nom)} ${badgeAbc(x.r)}</td>${B.map(b => cellS(x, b)).join('')}</tr>`).join('') || `<tr><td colspan="${B.length + 1}">Aucun plat vendu.</td></tr>`}</tbody></table></div>
      ${DC.length ? `<ul class="v5-liste v6-bilan">${DC.map(([b, d]) => `<li><b>Dernier comptage ${c1(b)}</b> (${fr(d.jour)}, ${d.n} plat(s)) : écart total <b>${nb(d.tot, 0)}</b> = ${nb(d.expl, 0)} expliqué(s) par les retraits + <b class="${d.inex ? 'down' : ''}">${nb(d.inex, 0)} non expliqué(s)</b>. Il sert de départ pour la suite.</li>`).join('')}</ul>` : ''}
      <form class="v6-ret rang" data-v6-retf><b>Noter un retrait</b><label>Boutique <select name="b">${B.map(b => `<option value="${b}">${c1(b)}</option>`).join('')}</select></label><label>Plat <select name="r">${R.plats.map(x => `<option value="${x.r.id}">${esc(x.r.nom)}</option>`).join('')}</select></label><label>Portions <input name="q" type="number" min="1" max="1000" step="1" value="1"></label><label>Raison <select name="m">${MOTIFS6.map(m => `<option>${m}</option>`).join('')}</select></label><button type="submit" class="btn" data-v6-ret>Enregistrer le retrait</button></form>
      <div id="v6-revue">${revue.length ? `<h4>Écarts à revoir (${revue.length})</h4><ul class="v5-liste v6-revue">${revue.slice(0, 20).map(e => `<li><b>${esc((rec(e.ref) || {}).nom || e.ref)}</b> · ${esc(BTQ[e.boutique] || e.boutique)} · ${fr(e.jour)} : ${e.qte > 0 ? `${nb(e.qte, 0)} manquant(s)` : `${nb(-e.qte, 0)} en trop`} (${eur(Math.abs(e.valeur || 0))})<span class="rang"><input type="text" maxlength="200" data-v6-note="${e.id}" placeholder="Cause trouvée (facultatif)" aria-label="Note de clôture"><button type="button" class="btn" data-v6-clore="${e.id}">Clôturer</button></span></li>`).join('')}</ul>` : ''}</div>
      ${plus6('Comment c’est calculé', `<p class="aide"><b>Attendu</b> = dernier comptage confirmé + livraisons reçues (confirmées par la boutique) − ventes de caisse et en ligne − retraits notés (perte, repas du personnel, autre). Ventes et retraits ne comptent qu’après le comptage (à l’heure près) : un import de caisse en retard ou renvoyé ne retire jamais deux fois, les lignes identiques comptent une fois. Une livraison pas encore confirmée est « en route ». <b>Comptage du soir</b> : écart total = expliqué (retraits notés) + non expliqué ; le non expliqué reste ouvert jusqu’à sa revue, l’historique est gardé et le comptage devient le départ suivant. A, B, C = part du chiffre (A = 80 %). Remboursements : pas encore pris en compte.</p>`)}`;
    const act1 = cpt ? `<button type="button" class="btn vert" data-v6-cpt-ok="${cpt}">Enregistrer le comptage de ${c1(cpt)}</button><button type="button" class="lien" data-v6-cpt="">Annuler</button>` : `${B.map(b => `<button type="button" class="btn" data-v6-cpt="${b}">Compter ${c1(b)} ce soir</button>`).join('')}<button type="button" class="lien" data-v6-ventes>Importer les ventes</button>`;
    /* step 3 */
    const alertes = R.alertes, alA = alertes.filter(a => a.A || a.type === 'secours');
    const ATT = B.map(b => ({ b, L: R.plats.filter(x => moyJour(x.r, b) > 0).map(x => ({ x, t: tient6(x.r, b) })).filter(y => y.t) })), ruptA = b => (ATT.find(y => y.b === b) || { L: [] }).L.filter(y => !y.t.ok);
    const blocAtt = `<div class="v6-att" id="v6-att"><h4>Avant de livrer : le stock tient-il jusqu’à la prochaine livraison ?</h4>${ATT.map(({ b, L }) => { const KO = L.filter(y => !y.t.ok), S = L[0] ? L[0].t.S : null;
      return `<p class="${KO.length ? 'down' : 'ok'}"><b>${BTQ[b]}</b> · prochaine livraison ${S ? jc(S) : '–'} : ${KO.length ? `<b>${KO.length} plat(s) ne tiennent pas</b>, à replanifier (livrer au plus tard ${avantTxt(KO.map(y => y.t.avant).sort()[0]).replace(/^(aujourd’hui avant|au plus tard) /, '')})` : '✓ tout tient, la livraison peut attendre'}${KO.length && (b === 'sophia' || pretDe(KO[0].x.r) > 0) ? ` <button type="button" class="btn vert" data-v6-urg="${b}">Livrer maintenant</button>` : ''}</p>`; }).join('')}
      ${plus6('Stock de chaque plat maintenant et jusqu’à quand il tient', `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Plat</th>${B.map(b => `<th>${BTQ[b]}<small>stock maintenant › ventes prévues jusqu’à la livraison</small></th>`).join('')}</tr></thead><tbody>${R.plats.map(x => `<tr><td>${esc(x.r.nom)} ${badgeAbc(x.r)}</td>${B.map(b => { const y = ((ATT.find(z => z.b === b) || { L: [] }).L.find(z => z.x === x) || {}).t; return `<td>${y ? `<b>${nb(y.q, 0)}</b> › ${nb(y.cum, 0)}${y.ok ? ` <span class="ok">✓ tient jusqu’au ${jc(y.S)}</span>` : ` <span class="down">✗ rupture ${jc(y.j)} ${y.nom}</span>`}` : '–'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`)}</div>`;
    const O = opt6(), jl = D => D.map(d => NOMS_J[d]).join(', '), mq = M => M.map(([b, d, n]) => `${c1(b)} ${NOMS_J[d]} ${n}`).join(', '), memeCal = O.best.K.join() === O.actuel.K.join() && O.best.T.join() === O.actuel.T.join();
    const ligneO = (t, x) => `<tr><th>${t}</th><td>${jl(x.K)} <small>${x.K.length} jour(s) de cuisine</small></td><td>${jl(x.T)} <small>${x.T.length} tournée(s)</small></td><td>${x.M.length ? `<span class="down">✗ ${x.M.length} service(s) sans plats frais : ${mq(x.M)}</span>` : '<span class="ok">✓ tous les services ont des plats frais</span>'}</td></tr>`;
    const blocOpt = `<div class="v6-opt" id="v6-opt"><h4>Calendrier : ventes jamais arrêtées, le moins de tournées et de jours de cuisine</h4><p class="aide">Calculé avec la durée de vie la plus courte des plats A : <b>${nb(O.H, 0)} h</b> (réglable par le chef sur chaque fiche).</p>
      <div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th></th><th>Cuisine</th><th>Tournées Antibes</th><th>Résultat</th></tr></thead><tbody>${ligneO(O.sauve ? 'Choisi' : 'Utilisé (optimisé)', O.actuel)}${memeCal ? '' : ligneO('Conseillé', O.best)}${O.ancien.K.join() === O.actuel.K.join() && O.ancien.T.join() === O.actuel.T.join() ? '' : ligneO('Avant (mar + ven)', O.ancien)}</tbody></table></div>
      <p class="v6-gain"><b>Ce que vous gagnez :</b> ${O.actuel.K.length} jour(s) de cuisine au lieu de 5 et ${O.actuel.T.length} tournée(s) par semaine au lieu d’une livraison chaque jour d’ouverture d’Antibes (5)${O.actuel.M.length ? '' : ', sans rupture'}.</p>
      ${memeCal ? `<p class="ok">✓ ${O.sauve ? 'Le calendrier choisi est déjà le meilleur.' : 'Calendrier optimisé automatiquement : le moins de tournées et de jours de cuisine, sans jamais manquer.'}</p>` : adm ? `<button type="button" class="btn vert" data-v6-appli="${O.best.K.join('')}|${O.best.T.join('')}">Appliquer le calendrier conseillé</button>` : '<p class="aide">L’administrateur peut appliquer ce calendrier.</p>'}${O.best.M.length ? '<p class="down">Même le meilleur calendrier laisse des services sans plats frais : allonger la durée de vie (procédé validé, base surgelée) ou ajouter une livraison.</p>' : ''}</div>`;
    const corps3 = `${blocAtt}${alertes.length ? `<ul class="v6-al">${alertes.slice(0, 12).map(a => `<li class="${a.avant <= plus(auj(), 1) ? 'urg' : ''}">${txtAl(a)}${a.b === 'antibes' ? ' Rien n’est stocké à Antibes.' : ''} <b>Dernier moment pour agir : ${avantTxt(a.avant)}.</b><small>${esc(a.plats.slice(0, 6).join(', '))}${a.plats.length > 6 ? '…' : ''}</small></li>`).join('')}</ul>
        <p class="aide"><b>Solutions, dans l’ordre :</b> finition sur place selon un procédé validé, base surgelée, ingrédient livré directement par le fournisseur, plat proposé seulement certains services ; si ça ne suffit pas pour un plat A, un autre créneau ou un trajet de plus.</p>` : '<p class="ok">✓ Chaque service est couvert jusqu’à la prochaine livraison, jour de secours compris.</p>'}
      ${plus6('Détail par plat : couverture normale et jour de secours', `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Plat</th><th>Antibes<small>tournée ${jc(R.T)} › ${jc(R.T2)}</small></th><th>Sophia<small>lot du ${jc(R.P)} › ${jc(R.Pn)}</small></th></tr></thead><tbody>${R.plats.map(x => `<tr><td>${esc(x.r.nom)} ${badgeAbc(x.r)}<small>se garde ${nb(x.garde * 24, 0)} h</small></td>${[['antibes', x.An, x.uA, x.besA, x.bkA], ['sophia', x.So, x.uS, x.besS, x.bkS]].map(([b, C, u, n, bk]) => `<td>${C.jours.length ? C.jours.map(jc).join(', ') : '–'} › <b>${nb(n, 0)}</b><small>couverture normale : ${nb(C.need, 0)} prévues − ${nb(u, 0)} utiles${C.hors.length ? ` · <span class="down">⏱ ${nb(C.hMax, 1)} h pour ${C.hors.map(jc).join(', ')}, le lot tient ${C.H} h</span>` : ''}</small>${bk ? `<small>secours ${jc(bk.j)} : ${bk.ok ? `<span class="up">+ ${nb(bk.q, 0)}</span>` : `<span class="down">${nb(bk.q, 0)} non couvrables (${nb(bk.h, 1)} h)</span>`}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="aide">Un lot est prêt à 8 h et compté en heures jusqu’à la fin de chaque service (Antibes : midi 15 h 30, soir 21 h, moitié des ventes du jour chacun, hypothèse ; Sophia : 17 h), dans sa durée de vie (${'2'} jours par défaut, réglable par le chef sur la fiche de chaque plat, plafond Atelier ${cycleMax()} j). Seul le stock encore bon à l’arrivée compte, avec ce qui est en route. Jour de secours (plats A) : le premier jour d’ouverture touché si la livraison suivante manquait, jours fermés sautés.</p>`)}`;
    /* step 4: tomorrow + 7-day plan */
    const M = P7.manques;
    const corps4 = `<div id="v6-plan">${M.length ? `<h4>Ce qui manque sur 7 jours (${M.length})</h4><div class="v-defile"><table class="v-tab v5-tab v6-manques"><thead><tr><th>Jour</th><th>Plat</th><th>Où · service</th><th>Manque</th><th>Cause</th><th>Agir avant</th></tr></thead><tbody>${M.slice(0, 30).map(m => `<tr class="${m.avant <= auj() ? 'g-manque' : ''}"><td>${jc(m.k)}</td><td>${m.x ? esc(m.x.r.nom) + ' ' + badgeAbc(m.x.r) : 'Cuisine'}</td><td>${m.ou === 'cuisine' ? 'Sophia (cuisine)' : c1(m.ou)} · ${m.serv}</td><td><b>${nb(m.n, 0)}</b> ${m.heures ? 'min' : 'portion(s)'}</td><td>${esc(m.cause)}</td><td>${m.heures ? 'planning ' : 'commande '}${avantTxt(m.avant)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="ok">✓ Sur 7 jours, les ingrédients en stock et attendus et les heures du chef suffisent.</p>'}
      ${plus6('Plan des 7 jours de cuisine', `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Jour</th><th>À produire</th><th>Couvert par les ingrédients</th><th>Chef</th></tr></thead><tbody>${P7.J.map(d => `<tr><td>${jc(d.k)}${d.tour ? ' 🚚' : ''}</td><td><b>${nb(d.tot, 0)}</b><small>${d.lignes.slice(0, 5).map(y => `${esc(y.x.r.nom)} ${nb(y.q, 0)}`).join(', ')}${d.lignes.length > 5 ? '…' : ''}</small></td><td>${d.court ? `<span class="down">${nb(d.tot - d.court, 0)} couverts, ${nb(d.court, 0)} manquent</span>` : '<span class="ok">✓ tout</span>'}</td><td>${d.equipe.length ? `${nb(d.charge / 60, 1)} h de travail / ${nb(d.dispo / 60, 1)} h prévues${d.charge > d.dispo ? ' <span class="down">!</span>' : ' ✓'}` : d.tot ? '<span class="down">planning à saisir</span>' : '–'}</td></tr>`).join('')}</tbody></table></div>
        <p class="aide">Chaque jour de cuisine : besoins des deux boutiques (Sophia + tournée d’Antibes + jour de secours quand il tient) › ingrédients par les fiches (bases comprises) › plats A d’abord, chaque ingrédient partagé n’est compté qu’une fois › commandes confirmées qui arrivent avant la préparation (date de confirmation + délai du fournisseur) › heures de préparation (Production Manager) comparées au planning de la cuisine. Le panier reste à confirmer par l’administrateur.</p>`)}</div>
      ${plus6(`Production du ${frc(R.P)} plat par plat${R.bases.length ? ' et bases communes' : ''}`, `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Plat</th><th>Sophia</th><th>Antibes</th><th>+ secours A</th><th>− prêt</th><th>À produire</th></tr></thead><tbody>${R.plats.map(x => `<tr><td>${esc(x.r.nom)} ${badgeAbc(x.r)}<small>fournée de ${nb(x.N, 0)}</small></td><td>${nb(x.besS, 0)}</td><td>${R.tour ? nb(x.besA, 0) : `<small>tournée ${jc(R.T)}</small>`}</td><td>${nb(x.secu, 0)}</td><td>${nb(x.pret, 0)}</td><td>${x.produire ? `<b>${nb(x.produire, 0)}</b><small>${x.arrondi ? (x.produire > x.brut ? 'fournée entière' : '') : `quantité exacte : ${nb(x.entier - x.brut, 0)} en trop ne se vendraient pas avant la date limite`}</small>${x.planifie >= x.produire ? ' <span class="pl-st ok"><span aria-hidden="true">✓</span> planifié</span>' : ''}` : '<span class="ok">✓ couvert</span>'}</td></tr>`).join('')}</tbody></table></div>
        ${R.bases.length ? `<h4>Bases communes</h4><ul class="v5-liste v6-bases">${R.bases.map(x => `<li><b>${esc(x.p.nom)}</b> · ${x.plats.length > 1 ? `<span class="pl-st ok">partagée par ${x.plats.length} plats</span> ` : ''}${x.plats.map(r => esc(r.nom)).join(', ')}${x.q > 0 ? ` · <b>${qte(x.q, x.p.unite)}</b> pour cette production, en une fois` : ''}</li>`).join('')}</ul>` : ''}`)}`;
    return `<h1>Atelier</h1>${blocWorkflow()}${bandeau()}${choixUi()}
    <section class="carte v5 v6" id="v6"><div class="v5-tete"><h2>📅 Calendrier intelligent : production et livraisons</h2><p class="aide">Sophia cuisine, sert sa boutique chaque jour de cuisine et livre Antibes le ${V6.tour.map(k => `<b>${JOURS_SEM[k]}</b>`).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Rien n’est stocké à Antibes. Prochaine production : <b>${nomJ(R.P)}</b>${R.tour ? ' (jour de tournée)' : ''} · prochaine tournée : <b>${nomJ(R.T)}</b>.</p></div>${smart6(R)}${cal6(R)}<h2 class="v6-urg-t" id="v6-urg">Urgences · problèmes à régler tout de suite</h2>
    ${blocMenus6()}
    ${blocTodo}
    <ol class="v5-l">
      ${regle(1, 'Compter : le stock des boutiques', 'Chaque soir, la boutique compte ses plats : l’app compare au stock attendu et garde les écarts à revoir.', st(!revue.length && B.every(b => der(b) >= plus(auj(), -1)), revue.length ? `${revue.length} écart(s) à revoir` : B.map(b => `${c1(b)} : ${der(b) ? 'ventes du ' + fr(der(b)) : 'aucune vente'}`).join(' · ')), corps1, act1)}
      ${regle(2, 'Calendrier livraison et production', 'On prévoit les ventes de chaque boutique avec les 4 derniers mêmes jours de semaine, seulement les jours d’ouverture.', st(true, `<button type="button" class="lien" data-v6-aller="v6-cal" title="Voir le calendrier par semaine ou par mois">production ${jc(R.P)} · tournée ${jc(R.T)} · 📅 calendrier</button>`),
        `<div class="v-defile"><table class="v-tab v6-cal"><thead><tr><th></th>${R.J.map(j => `<th>${jc(j)}</th>`).join('')}</tr></thead><tbody>
          ${B.map(b => cal(BTQ[b], j => ouvert6(b, j) ? [`${V6.hor[b].txt}<small>${nb(prevJ(b, j), 0)} portions prévues</small>`, 'ouv'] : ['fermée', 'ferme'])).join('')}
          ${cal('Cuisine (Sophia)', j => V6.cuisine.includes(jw(j)) ? [`🍳 lots de Sophia${V6.tour.includes(jw(j)) ? ' + tournée' : ''}`, 'ouv'] : ['–', 'ferme'])}
          ${cal('Tournée Antibes', j => V6.tour.includes(jw(j)) ? ['🚚 départ après 8 h', 'va'] : ['–', ''])}
          ${cal('Fournisseurs', j => [[joursFrais().includes(jw(j)) ? '🥬 frais' : '', jw(j) === jourCmd() - 1 ? '📦 sec, surgelé' : ''].filter(Boolean).join(' · ') || '–', ''])}</tbody></table></div>${blocOpt}`, '')}
      ${regle(3, 'Assez jusqu’à la livraison suivante ?', 'Chaque livraison doit tenir jusqu’à la suivante, plus un jour de secours pour les plats A ; ce qui ne tient pas est signalé avec l’heure limite.', st(!alA.length, alA.length ? `${alA.length} alerte(s)` : 'tout est couvert'), corps3,
        [R.aujTour ? `<button type="button" class="btn vert" data-v6-tournee>🚚 Tournée Antibes du jour (${nb(nA, 0)} portions)</button>` : '', R.aujSophia ? `<button type="button" class="btn" data-v6-sophia>Transfert interne Sophia du jour (${nb(nS, 0)} portions)</button>` : ''].join(''))}
      ${regle(4, 'Cuisiner : production de Sophia et plan 7 jours', 'Sophia produit ce qui manque, plats A d’abord ; le plan 7 jours vérifie les ingrédients et les heures du chef.', st(!R.plats.some(x => x.aFaire) && !M.length, M.length ? `${M.length} manque(s) sur 7 jours` : aF.length ? (R.plats.some(x => x.aFaire) ? `${nb(aF.reduce((t, x) => t + x.produire, 0), 0)} portions à planifier` : 'production planifiée') : 'rien à produire'), corps4,
        R.plats.some(x => x.aFaire) ? `<button type="button" class="btn vert" data-v6-prod>Produire le ${frc(R.P)}</button>` : '')}
      ${regle(5, 'Acheter : la liste de courses (panier)', 'On garde 7 jours d’ingrédients pour produire tous les plats des deux boutiques. Le panier, c’est la liste de courses pour les fournisseurs : le chef la prépare, l’administrateur la valide, puis la commande part.', st(!aC.length && !P.length, aC.length ? `${aC.length} ingrédient(s) sous 7 jours` : P.length ? `${P.length} commande(s) au panier` : 'rien à acheter'),
        `<div id="v6-panier">${P.length ? `<div class="v2-panier"><h3>🧺 Panier · commandes à vérifier avant de commander</h3><p class="aide">Vérifiez chaque commande (ingrédients, quantités, prix, paiement), puis « Commander » : elle part chez le fournisseur et passe dans l’historique ci-dessous.</p>${(() => { const nomI = id => { const i = ing(id); return i ? i.nom : id; }; const PS = [...P].sort((x, y) => (x.fournisseur || '').localeCompare(y.fournisseur || '', 'fr') || String(x.id).localeCompare(String(y.id))); return `<ol class="v6-cmds">${PS.map((c, n) => `<li class="v6-cmd"><div class="v6-cmd-t"><span class="v6-cmd-n">Commande ${n + 1}</span> <b>${esc(c.fournisseur || 'Sans fournisseur')}</b> · ${c.lignes.length} ingrédient(s) · <b>${eur(totalCmd(c))} HT</b> ${adm ? `<select data-pa-mode="${c.id}" aria-label="Paiement">${Object.entries(PAIE).map(([kk, v]) => `<option value="${kk}"${modePaie(c) === kk ? ' selected' : ''}>${v}</option>`).join('')}</select><button type="button" class="btn vert" data-pa-ok="${c.id}" title="Envoyer cette commande au fournisseur">Commander</button>` : '<small>attend l’administrateur</small>'}</div><div class="v-defile"><table class="v-tab v6-pl"><thead><tr><th>N°</th><th>Ingrédient</th><th>Quantité</th><th>Prix unitaire HT</th><th>Total HT</th></tr></thead><tbody>${[...c.lignes].sort((x, y) => nomI(x[0]).localeCompare(nomI(y[0]), 'fr')).map(([id, q], k) => { const i = ing(id); return `<tr><td>${k + 1}</td><td>${esc(nomI(id))}</td><td><b>${i ? qte(q, i.unite) : nb(q, 0)}</b></td><td>${i ? eur(prixU(i)) + ' / ' + esc(i.unite || 'u') : '-'}</td><td>${i ? eur(q * prixU(i)) : '-'}</td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="4">Total ${esc(c.fournisseur || '')}</td><td><b>${eur(totalCmd(c))}</b></td></tr></tfoot></table></div></li>`).join('')}</ol>${PS.length > 1 ? `<p class="v6-cmd-tot">Total du panier : <b>${eur(PS.reduce((t, c) => t + totalCmd(c), 0))} HT</b> · ${PS.length} commandes</p>` : ''}`; })()}</div>` : aC.length ? `<div class="v2-panier"><h3>🧺 Panier · liste de courses</h3><p class="aide">À mettre dans le panier pour garder ${V6.ingJ} jours d’ingrédients :</p><ul>${aC.slice().sort((a, b) => a.couvre - b.couvre).slice(0, 8).map(x => `<li><b>${esc(x.i.nom)}</b> · ${qte(x.cmd, x.i.unite)} <small>${esc(x.i.fournisseur || 'sans fournisseur')}</small></li>`).join('')}${aC.length > 8 ? `<li><small>+ ${aC.length - 8} autre(s), voir le détail</small></li>` : ''}</ul><p class="aide">Le bouton ci-dessous met ces achats dans le panier ; l’administrateur valide, puis la commande part chez le fournisseur.</p></div>` : `<div class="v2-panier"><h3>🧺 Panier · liste de courses</h3><p class="aide">Vide : chaque ingrédient tient ${V6.ingJ} jours, jusqu’à sa prochaine réception. Rien à acheter.</p></div>`}</div>
        ${E.length ? `<p class="aide">${E.length} commande(s) en route : à la livraison, « Reçue » ajoute le stock et la facture. <button type="button" class="lien" data-v2-aller="at-cmd">Recevoir</button></p>` : ''}${histo6()}
        ${plus6('Détail par ingrédient et calcul', `${R.ings.length ? `<div class="v-defile"><table class="v-tab v5-tab"><thead><tr><th>Ingrédient</th><th>Rendement</th><th>Brut / jour</th><th>Jusqu’à</th><th>Stock</th><th>En route</th><th>À acheter</th></tr></thead><tbody>${R.ings.slice().sort((a, b) => (b.cmd > 0) - (a.cmd > 0) || a.couvre - b.couvre).map(x => `<tr class="${x.court && !x.couvert ? 'g-manque' : ''}"><td>${esc(x.i.nom)}<small>${x.fr ? 'frais' : 'sec, surgelé'} · ${esc(x.i.fournisseur || 'sans fournisseur')}</small></td><td>${nb(x.i.rendement || 100, 0)} %</td><td>${qte(x.uj, x.i.unite)}</td><td>${nb(x.T, 0)} j + ${nb(x.d, 0)} j${x.fr ? '<small class="down">frais : vérifier qu’il tient 7 j</small>' : ''}</td><td>${qte(x.st, x.i.unite)}</td><td>${x.rt ? qte(x.rt, x.i.unite) : '–'}</td><td>${x.cmd ? `<b>${qte(x.cmd, x.i.unite)}</b>${x.colis ? `<small class="down">⚠ colis +${nb(x.colis * 100, 0)} % du besoin</small>` : ''}` : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="aide">Pas encore de ventes ni de fiches ingrédients.</p>'}
          <p class="aide"><b>Stock tampon : ${V6.ingJ} jours</b> d’ingrédients pour produire tous les plats des deux boutiques. Brut = net ÷ rendement mesuré. Achat = ${V6.ingJ} jours d’utilisation + délai du fournisseur − stock − en route, arrondi au colis (sec et surgelé commandés le ${JOURS_SEM[jourCmd() - 1]} ; frais : ${joursFrais().map(kk => JOURS_SEM[kk]).join(' et ')}). Pour un produit frais, vérifier qu’il tient ${V6.ingJ} jours. ⚠ un colis de frais qui dépasse le besoin de plus de 25 % : réduire le conditionnement ou changer de créneau.</p>`)}`,
        aC.length ? `<button type="button" class="btn vert" data-v6-cmd>Mettre le panier à confirmer (${eur(aC.reduce((t, x) => t + x.cmd * prixU(x.i), 0))} HT)</button>` : '')}
      ${regle(6, 'Vérifier : réceptions et chiffres', 'Chaque boutique confirme ce qu’elle reçoit ; chaque lundi, on revoit les 4 chiffres.', st(!aConfirmer().length, aConfirmer().length ? `${aConfirmer().length} réception(s) à confirmer` : 'réceptions confirmées'),
        `<div id="v6-recep">${blocReceptions()}</div>
        ${kpi([['Plats A disponibles', Number.isFinite(pDispo) ? pc(pDispo) : '–', 'boutiques ouvertes aujourd’hui · cible du pilote ≥ 98 %', pDispo < 0.98 ? 'g-neg' : ''],
          ['Pertes 7 j', Number.isFinite(k.perte) ? pc(k.perte) : '–', k.coutProd > 0 ? `${eur(k.pertes)} sur ${eur(k.coutProd)} produits` : 'aucune production cette semaine', k.perte > 0.03 ? 'g-neg' : ''],
          ['Tournées Antibes 7 j', String(k.traj.antibes || 0), `prévu : ${V6.tour.length} par semaine`, (k.traj.antibes || 0) > V6.tour.length ? 'g-neg' : ''],
          ['Stock utile à Antibes', Number.isFinite(servMin) ? `${nb(servMin, 1)} service(s)` : '–', 'plat A le moins couvert, en services de vente']])}
        ${plus6('Décision après 2 semaines', '<p class="aide">Garder deux tournées si les plats A restent disponibles et les pertes au niveau attendu. En cas de rupture qui revient : trouver la base, le service et la cause, puis comparer la marge des ventes récupérées et les pertes évitées au coût complet d’un trajet en plus. Seuils, capacités et équipements restent à valider sur le terrain.</p>')}`, '')}
    </ol></section>`; };
  const brancherV6 = () => { if (!$('#v6')) return; brancherDem();
    G.v6ouv = G.v6ouv || new Set(); $$('[data-v6-garde]').forEach(d => { d.ontoggle = () => { G.v6ouv[d.open ? 'add' : 'delete'](d.dataset.v6Garde); }; });
    const dm = $('#v6-menus'); if (dm) dm.ontoggle = () => { G.v6menus = dm.open; };
    const o = $('#v2-outils'); if (o) o.ontoggle = () => { G.v2outils = o.open; };
    $$('[data-v6-tournee]').forEach(b => { b.onclick = A().action(() => envoyer6('antibes', 'Tournée Antibes')); });
    $$('[data-v6-sophia]').forEach(b => { b.onclick = A().action(() => envoyer6('sophia', 'Transfert interne Sophia')); });
    $$('[data-v6-appli]').forEach(b => { b.onclick = A().action(async () => { const [K, T] = b.dataset.v6Appli.split('|').map(x => x.split('').map(Number)); if (!confirm(`Appliquer : cuisine ${K.map(d => NOMS_J[d]).join(', ')} et tournées d’Antibes ${T.map(d => NOMS_J[d]).join(', ')} ?`)) return;
      G.d.reglages.v6Cuisine = K; G.d.reglages.v6Tour = T; await sauver('reglages'); rendre(); A().dire('Calendrier appliqué : production, tournées et alertes sont recalculées.'); }); });
    brancherCal6(); brancherConges(); brancherSmart6();
    $$('[data-v6-urg]').forEach(b => { b.onclick = A().action(() => envoyer6(b.dataset.v6Urg, b.dataset.v6Urg === 'antibes' ? 'Livraison replanifiée à Antibes' : 'Transfert interne Sophia')); });
    $$('[data-v6-prod]').forEach(b => { b.onclick = A().action(produire6); });
    $$('[data-v6-cmd]').forEach(b => { b.onclick = A().action(commander6); });
    $$('[data-v6-ventes]').forEach(b => { b.onclick = () => { const n = document.querySelector('[data-o="ventes"]'); if (n) n.click(); }; });
    $$('[data-v6-cpt]').forEach(b => { b.onclick = () => { G.cpt6 = b.dataset.v6Cpt || null; rendre(); const e = $('#v6-r1'); if (e && G.cpt6) e.scrollIntoView({ block: 'start', behavior: 'instant' }); }; });
    $$('[data-v6-cpt-ok]').forEach(b => { b.onclick = A().action(() => compter6(b.dataset.v6CptOk)); });
    $$('[data-v6-retf]').forEach(f => { const go = A().action(async () => { const E = f.elements, b = E.b.value, r = rec(E.r.value), q = Math.max(1, Math.round(+E.q.value) || 0), m = E.m.value; if (!r) return;
      G.d.ecarts.push({ id: uid('e'), jour: auj(), h: new Date().toISOString(), type: 'perte', boutique: b, ref: r.id, qte: q, valeur: Math.round(cout1(r) * q * 100) / 100, motif: m });
      await sauver('ecarts'); rendre(); A().dire(`Retrait noté : ${q} ${r.nom} à ${BTQ[b]} (${m}). Il sera « expliqué » au prochain comptage.`); });
      f.onsubmit = ev => { ev.preventDefault(); go(); }; });
    $$('[data-v6-clore]').forEach(b => { b.onclick = A().action(async () => { const e = G.d.ecarts.find(x => x.id === b.dataset.v6Clore); if (!e) return; const n = $(`[data-v6-note="${e.id}"]`);
      e.etat = 'resolu'; e.note = ((n && n.value.trim()) || 'Revu').slice(0, 200); await sauver('ecarts'); rendre(); A().dire('Écart clôturé, gardé dans l’historique.'); }); });
    const aller = id => { const e = document.getElementById(id); if (!e) return; ouvrirParents(e); e.querySelectorAll('details.v6-plus').forEach(d => { d.open = true; }); e.scrollIntoView({ block: 'start', behavior: 'instant' }); };
    $$('[data-v6-aller]').forEach(b => { b.onclick = () => aller(b.dataset.v6Aller); });
    $$('#v6 [data-v2-aller]').forEach(b => { b.onclick = () => { const e = document.getElementById(b.dataset.v2Aller); if (!e) return; ouvrirParents(e); G.v2outils = true; const d = $('#v2-outils'); if (d) d.open = true; e.scrollIntoView({ block: 'start', behavior: 'instant' }); }; });
  };
  const brancherV2 = () => {
    $$('[data-ui]').forEach(b => { b.onclick = () => { try { localStorage.setItem('mb-atelier-ui', b.dataset.ui); } catch { /* private mode: the choice lasts this visit */ } rendre(); scrollTo(0, 0); }; });
    if (!$('#v2')) return;
    const o = $('#v2-outils'); if (o) o.ontoggle = () => { G.v2outils = o.open; };
    const ouvrir = id => { const e = document.getElementById(id); if (!e) return; let d = e.closest('details'); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); } G.v2outils = true; e.scrollIntoView({ block: 'start', behavior: 'instant' }); };
    $$('[data-v2-aller]').forEach(b => { b.onclick = () => ouvrir(b.dataset.v2Aller); });
    $$('[data-v2-cmd]').forEach(b => { b.onclick = A().action(() => commander([b.dataset.v2Cmd])); });
    $$('[data-v2-voir]').forEach(b => { b.onclick = () => voirCmd(b.dataset.v2Voir); });
    $$('[data-v2-fiche]').forEach(b => { b.onclick = () => { G.v2outils = true; G.platsMenu = 'tous'; G.platsOuvrir = b.dataset.v2Fiche; rendre(); }; });
    $$('[data-v2-tout]').forEach(b => { b.onclick = A().action(async () => { const ids = reaprov().filter(x => x.aFaire).map(x => x.r.id); if (!ids.length || !confirm(`Produire ${ids.length} plat(s) demain et mettre leurs ingrédients manquants au panier ?`)) return; await commander(ids); }); });
    $$('[data-v2-ventes]').forEach(b => { b.onclick = () => { const n = document.querySelector('[data-o="ventes"]'); if (n) n.click(); }; });
    $$('[data-v2-sem]').forEach(b => { b.onclick = A().action(commandeSemaine); });
  };
  const commandeSemaine = async type => { const parF = {}, T = typeof type === 'string' ? type : ''; for (const x of stockAtelierMin()) if (x.q > 0 && (!T || (T === 'frais') === x.fr)) (parF[x.i.fournisseur || ''] = parF[x.i.fournisseur || ''] || []).push([x.id, x.q]);
    const nom = T === 'frais' ? `Commande produits frais (couvre ${cycleFrais()} j + minimum ${joursAt()} j)` : T === 'sec' ? `Commande sec et surgelé de la semaine (minimum atelier ${joursAt()} j)` : `Commande de la semaine (minimum atelier ${joursAt()} j)`;
    const n = Object.entries(parF).map(([f, lignes]) => ({ id: uid('cmd'), jour: auj(), fournisseur: f, lignes, statut: 'panier', recue: '', source: nom }));
    if (!n.length) return A().dire('Rien à commander pour ce cycle.'); if (!confirm(`Mettre ${n.length} commande(s) fournisseur (${T === 'frais' ? 'produits frais' : T === 'sec' ? 'sec et surgelé' : 'tous les ingrédients'}) dans le panier ?`)) return; G.d.commandes.push(...n); await sauver('commandes'); rendre();
    A().dire(`${n.length} commande(s) de la semaine dans le panier : ${n.map(c => `${c.fournisseur || 'sans fournisseur'} ${eur(totalCmd(c))}`).join(', ')}. À confirmer par l’administrateur.`); };
  const brancherAtelier = () => {
    if ($('#at-cmd-page')) return brancherCmdPage();
    brancherWf(); brancherV5(); brancherV6(); brancherV2(); brancherJours(); brancherStockPlus();
    const j = G.atJour; brancherPlats(); brancherReaprov(); brancherProd(j);
    const o = $('.at-outils'); if (o) o.ontoggle = () => { G.outils = o.open; };
    const bp = $('#at-besoins'); if (bp) bp.ontoggle = () => { G.besoinsOuvert = bp.open; };
    if ($('#at-v-b')) ($('#at-v-b') || {}).onchange = e => { G.ventesLieu = e.target.value; rendre(); };
    $$('[data-at-va]').forEach(a => { a.onclick = e => { e.preventDefault(); const c = $('#' + a.dataset.atVa); if (!c) return; if (c.tagName === 'DETAILS') { c.open = true; G.outils = true; } let d = c.parentElement && c.parentElement.closest('details'); while (d) { d.open = true; if (d.id === 'v2-outils') G.v2outils = true; d = d.parentElement && d.parentElement.closest('details'); } c.scrollIntoView({ block: 'start', behavior: 'instant' }); }; });
    const lireDest = () => $$('#a-dest tbody tr').map(tr => { const v = n => tr.querySelector(`[name=${n}]`); return { id: tr.dataset.id, nom: v('nom').value.trim() || 'Point', type: v('type').value, boutique: v('boutique').value, actif: v('actif').checked }; });
    $$('#a-dest input, #a-dest select').forEach(i => { i.onchange = A().action(async () => { G.d.destinations = lireDest(); await sauver('destinations'); rendre(); }); });
    ($('#a-dest-plus') || {}).onclick = A().action(async () => { G.d.destinations = [...lireDest(), { id: uid('pt'), nom: 'Nouveau point', type: 'express', boutique: AT(), actif: true }]; await sauver('destinations'); rendre(); });
    $$('[data-dest-x]').forEach(b => { b.onclick = A().action(async () => { const id = b.dataset.destX; if (G.d.lots.some(l => l.envois.some(e => e[0] === id))) { G.d.destinations = lireDest().map(d => d.id === id ? { ...d, actif: false } : d); await sauver('destinations'); rendre(); return A().dire('Ce point a reçu des lots : il est désactivé (gardé pour la traçabilité).'); } if (!confirm('Retirer ce point ?')) return; G.d.destinations = lireDest().filter(d => d.id !== id); G.d.besoins = G.d.besoins.filter(x => x.dest !== id); await sauver('destinations', 'besoins'); rendre(); }); });
    ($('#a-site') || {}).onchange = A().action(async e => { G.d.reglages.atelier = e.target.value; await sauver('reglages'); rendre(); });
    ($('#a-jour') || {}).onchange = e => { if (e.target.value) { G.atJour = e.target.value; rendre(); } };
    $$('[data-aj]').forEach(b => { b.onclick = () => { G.atJour = plus(j, +b.dataset.aj); rendre(); }; });
    const ecrireBesoins = () => { const par = {}; $$('[data-ar]').forEach(i => { const q = Math.max(0, Math.round(Number(i.value) || 0)); if (q > 0) (par[i.dataset.ad] = par[i.dataset.ad] || []).push([i.dataset.ar, q]); });
      G.d.besoins = [...G.d.besoins.filter(b => b.jour !== j), ...Object.entries(par).map(([d, l]) => ({ id: ('b' + j.replace(/-/g, '') + '-' + d).slice(0, 40), jour: j, dest: d, lignes: l }))]; };
    $$('[data-ar]').forEach(i => { i.onchange = A().action(async () => { ecrireBesoins(); await sauver('besoins', 'destinations'); rendre(); $(`[data-ar="${i.dataset.ar}"][data-ad="${i.dataset.ad}"]`)?.focus(); }); });
    ($('#a-remplir') || {}).onclick = A().action(async () => { let n = 0; for (const p of pointsActifs()) { if (p.type !== 'bistro' || p.boutique === 'deux') continue; const R = avecShop(p.boutique, rythme);
        for (const r of G.d.recettes) { const q = Math.round(prevoir(R, r, j, p.boutique)); const i = $(`[data-ar="${r.id}"][data-ad="${p.id}"]`); if (i && q > 0) { i.value = q; n++; } } }
      if (!n) return A().dire('Pas de ventes ni d’estimation pour remplir ce jour. Saisissez les portions à la main.', false); ecrireBesoins(); await sauver('besoins', 'destinations'); rendre(); A().dire('Besoins remplis depuis les ventes des 4 dernières semaines (restaurants). Ajustez si besoin.'); });
    ($('#a-vider') || {}).onclick = A().action(async () => { if (!confirm('Effacer tous les besoins de ce jour ?')) return; G.d.besoins = G.d.besoins.filter(b => b.jour !== j); await sauver('besoins'); rendre(); });
    const fl = $('#a-lancer-f'); if (fl) fl.onsubmit = A().action(async e => { e.preventDefault(); const tot = totauxJour(j), fait = new Set(G.d.lots.filter(l => l.jour === j && l.statut !== 'perdu').map(l => l.recette)), aFaire = Object.fromEntries(Object.entries(tot).filter(([rid, n]) => n > 0 && !fait.has(rid) && rec(rid)));
      const bes = besoins(aFaire), courts = Object.entries(bes).filter(([id, q]) => ing(id) && q > centrale(ing(id)) + 1e-9).map(([id]) => ing(id).nom);
      if (courts.length && !confirm(`Stock de l’atelier insuffisant pour : ${courts.slice(0, 6).join(', ')}${courts.length > 6 ? '…' : ''}.\nLancer quand même ? (le stock de ces ingrédients passera à 0, pensez à commander)`)) return;
      const at = AT(); for (const [id, q] of Object.entries(bes)) { const i = ing(id); if (!i) continue; i.stocks = i.stocks || { sophia: 0, antibes: 0 }; let reste = q; for (const b of [at, ...Object.keys(BTQ).filter(x => x !== at)]) { const pris = Math.min(reste, i.stocks[b] || 0); i.stocks[b] = Math.round(((i.stocks[b] || 0) - pris) * 1000) / 1000; reste -= pris; } somme(i); }
      const op = fl.op.value.trim(), nouveaux = Object.entries(aFaire).map(([rid, n]) => ({ id: nouvelId('l' + j.slice(2).replace(/-/g, '') + '-' + rid), recette: rid, qte: n, jour: j, dlc: plus(j, consJ(rec(rid))), operateur: op, envois: pointsActifs().map(p => [p.id, besoinDe(j, p.id)[rid] || 0]).filter(x => x[1] > 0), statut: 'produit', note: '' }));
      G.d.lots = [...G.d.lots, ...nouveaux]; await sauver('lots', 'ingredients'); rendre(); A().dire(`${nouveaux.length} lot(s) créé(s), ingrédients retirés du stock de l’atelier. Imprimez les étiquettes et les bons de livraison.`); });
    $$('[data-lot-st]').forEach(s => { s.onchange = A().action(async () => { const l = G.d.lots.find(x => x.id === s.closest('tr').dataset.lot); if (!l) return;
      if (s.value === 'perdu' && l.statut !== 'perdu') { if (!confirm(`Déclarer le lot ${l.id.toUpperCase()} perdu ? Sa valeur (${eur(coutLot(l))}) sera comptée en pertes.`)) { s.value = l.statut; return; } G.d.ecarts.push({ id: uid('e'), jour: auj(), type: 'perte', boutique: AT(), ref: l.id, qte: l.qte, valeur: Math.round(coutLot(l) * 100) / 100, motif: 'Lot entier' }); }
      l.statut = s.value; await sauver('lots', 'ecarts'); rendre(); }); });
    const lotsJour = () => G.d.lots.filter(l => l.jour === j && l.statut !== 'perdu');
    ($('#a-bl') || {}).onclick = () => { const L = lotsJour(); if (!L.length) return A().dire('Aucun lot produit ce jour-là.', false);
      imprimer('Bons de livraison ' + fr(j), pointsActifs().map(p => { const lignes = L.flatMap(l => l.envois.filter(e => e[0] === p.id).map(e => [l, e[1]])); return lignes.length ? `<h2>Bon de livraison · ${esc(p.nom)}</h2><p>Depuis l’atelier de ${SHOPS[AT()]} · ${fr(j)}</p><table><tr><th>Lot</th><th>Plat</th><th>Quantité</th><th>DLC</th><th>Reçu (signature)</th></tr>${lignes.map(([l, q]) => `<tr><td>${l.id.toUpperCase()}</td><td>${esc(rec(l.recette)?.nom || '')}</td><td>${nb(q, 0)}</td><td>${fr(l.dlc)}</td><td></td></tr>`).join('')}</table>` : ''; }).join('') || '<p>Aucun envoi.</p>'); };
    ($('#a-etiq') || {}).onclick = () => { const L = lotsJour(); if (!L.length) return A().dire('Aucun lot produit ce jour-là.', false);
      imprimer('Étiquettes ' + fr(j), L.map(l => `<div class="etq"><b>${esc(rec(l.recette)?.nom || '')}</b><br>Lot ${l.id.toUpperCase()}<br>Produit le ${fr(l.jour)}${l.operateur ? ' par ' + esc(l.operateur) : ''}<br><b>DLC ${fr(l.dlc)}</b><br>MamaBoon · atelier ${SHOPS[AT()]}</div>`).join('')); };
    ($('#a-trace') || {}).oninput = e => { const q = norm(e.target.value).trim(), z = $('#a-trace-r'); if (q.length < 2) { z.innerHTML = ''; return; }
      const L = G.d.lots.filter(l => l.id.includes(q) || norm(rec(l.recette)?.nom || '').includes(q)).slice(-8).reverse();
      z.innerHTML = L.length ? `<ul>${L.map(l => `<li><b>${l.id.toUpperCase()}</b> · ${esc(rec(l.recette)?.nom || '')} · ${nb(l.qte, 0)} portions produites le ${fr(l.jour)}${l.operateur ? ' par ' + esc(l.operateur) : ''} · DLC ${fr(l.dlc)} → ${l.envois.map(([d, x]) => esc((G.d.destinations.find(p => p.id === d) || {}).nom || d) + ' (' + nb(x, 0) + ')').join(', ') || 'non envoyé'} · ${{ produit: 'produit', envoye: 'envoyé', perdu: 'perdu' }[l.statut]}</li>`).join('')}</ul>` : '<p class="aide">Aucun lot trouvé.</p>'; };
    ($('#a-perte-f') || {}).onsubmit = A().action(async e => { e.preventDefault(); const f = e.target, [t, id] = f.ref.value.split(':'), q = Number(f.q.value) || 0, b = f.b.value; if (!(q > 0)) return;
      if (t === 'ing') { const i = ing(id); i.stocks[b] = Math.max(0, Math.round((i.stocks[b] - q) * 1000) / 1000); somme(i); G.d.ecarts.push({ id: uid('e'), jour: auj(), type: 'perte', boutique: b, ref: id, qte: q, valeur: Math.round(q * prixU(i) * 100) / 100, motif: f.motif.value }); await sauver('ingredients', 'ecarts'); }
      else { const l = G.d.lots.find(x => x.id === id), r = l && rec(l.recette); if (!l) return; G.d.ecarts.push({ id: uid('e'), jour: auj(), type: 'perte', boutique: b, ref: id, qte: q, valeur: Math.round((r ? cout1(r) : 0) * q * 100) / 100, motif: f.motif.value }); if (q >= l.qte) l.statut = 'perdu'; await sauver('lots', 'ecarts'); }
      rendre(); A().dire('Perte enregistrée.'); });
    $$('[data-cons]').forEach(i => { i.onchange = A().action(async () => { const r = rec(i.dataset.cons); r.conservation = Math.min(60, Math.max(1, Math.round(Number(i.value) || 2))); await sauver('recettes'); }); });
  };

  /* ── render ── */
  let vueC = 'pilotage';
  const rendre = () => { G.memo = new Map(); if (vueC !== 'atelier') G.vueCmd = null;
    const [titre, html, apres] = vueC === 'stock' ? (() => { const [h, P, pr] = stock(); return ['Stock', h, () => brancherStock(P, pr)]; })() : vueC === 'atelier' ? ['Atelier', atelier(), brancherAtelier] : vueC === 'equipe' ? ['Équipe', equipe(), brancherEquipe] : vueC === 'compta' ? ['Comptabilité', compta(), brancherCompta] : vueC === 'boutique' ? ['Ma boutique', pageBoutique(), brancherBoutique] : ['Boon OS', pilotage(), () => { $$('[data-db-b]').forEach(b => { b.onclick = () => { G.dbB = b.dataset.dbB; rendre(); }; }); $$('[data-db-p]').forEach(b => { b.onclick = () => { G.dbP = b.dataset.dbP; rendre(); }; }); $$('[data-cl-b],[data-cl-p]').forEach(b => { b.onclick = () => { if (b.dataset.clB) G.clB = b.dataset.clB; else G.clP = b.dataset.clP; const c = $('#b-classement'); if (!c) return; rendre(); }; }); brancherPilotage(); brancherChantiers(); brancherCalendrier(); const b = $('#b-tout'); if (b) b.onclick = () => { G.toutVoir = true; rendre(); }; }];
    const y = scrollY, anc = G.ancre6 && $(G.ancre6), ancY = anc ? anc.getBoundingClientRect().top : 0, dfl = $('.sm6 .v-defile'), dflY = dfl ? dfl.scrollTop : 0; { const g0 = $('#g-corps .guide-tab'); if (g0) $('#g-corps').before(g0); } $('#g-corps').innerHTML = html;
    { const gt = $('main .guide-tab'), h1 = $('#g-corps h1'); if (gt && h1) h1.after(gt); } /* Mode d'emploi right under the tab title */ document.title = titre + ' | Admin MamaBoon';
    if ($('#g-vider')) $('#g-vider').onclick = A().action(viderDemo);
    $$('[data-aller]').forEach(b => { b.onclick = () => { const o = b.dataset.aller; const nav = $(`[data-o="${o}"]`); if (nav) nav.click(); }; });
    apres(); scrollTo({ top: y, left: 0, behavior: 'instant' }); /* the site CSS scrolls smoothly: an animated restore made the page roll */
    if (anc) { const a2 = $(G.ancre6); if (a2) scrollBy({ top: a2.getBoundingClientRect().top - ancY, left: 0, behavior: 'instant' }); const d2 = $('.sm6 .v-defile'); if (d2) d2.scrollTop = dflY; } G.ancre6 = null;
    $$('[data-nouveau]').forEach(c => { c.onchange = A().action(async () => { G.d.reglages.modulesOff = !c.checked; await sauver('reglages'); rendre(); A().dire(c.checked ? 'Fournisseurs, pointage et comptage de caisse visibles pour tous.' : 'Modules masqués (aperçu avec ?apercu=nouveau).'); }); });
  };
  window.mbGestion = vue => A().action(async () => {
    vueC = vue; A().cadre('<div id="g-corps"><p>Chargement…</p></div>'); $('main').classList.add('large');
    if (!G.d || !G.ventes) await charger();
    rendre();
  })();
  window.mbAlertes = (g, v) => { poser(g, v); G.memo = new Map(); return syntheseJour().actions.map(([titre, detail, section, urgence, moteur]) => ({ titre, detail, section, urgence, moteur })); };
  window.mbGestionRecharger = () => { G.d = null; };
  /* acceptance tests of V6 only (address with ?mbtest=1): the same functions the page uses, on the data already loaded in this browser */
  if (/[?&]mbtest=1\b/.test(location.search)) window.mbV6t = { G, opt6, tient6, stock6, bon6, couv6, secours6, regles6, plan7, dernierComptage6, compter6, consJ, rendre, auj, plus, jw, pctRemise, finVie6, don6, reset: () => { G.memo = null; } };
})();
