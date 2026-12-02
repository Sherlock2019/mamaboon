/* MamaBoon Gourmet — back office (owner, 2 Dec 2026): Pilotage, Stock, Équipe, Comptabilité.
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
  const G = { d: null, demo: false, ventes: null, prod: {}, sem: lundi(auj()), moisC: moisDefaut() };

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
      const add = (j, cat, libelle, fournisseur, ht, tva, ech) => { const date = `${m}-${String(j).padStart(2, '0')}`; if (date > ajd && !ech) return; depenses.push({ id: uid('d' + depenses.length), date: date > ajd ? ajd : date, cat, libelle, fournisseur, ht: Math.round(ht * 100) / 100, tva, paye: !courant || !ech, echeance: ech ? plus(ajd, ech) : '' }); };
      add(1, 'loyer', 'Loyer Sophia Antipolis', 'Bailleur (démo)', 2400, 20, courant ? 3 : 0); add(1, 'loyer', 'Loyer Antibes', 'Bailleur (démo)', 1800, 20, courant ? 3 : 0);
      add(8, 'energie', 'Électricité et gaz', 'Énergie (démo)', 610 + rnd() * 120, 20); add(10, 'assurance', 'Assurance multirisque', 'Assureur (démo)', 118, 0); add(12, 'banque', 'Frais bancaires et TPE', 'Banque (démo)', 46, 0);
      add(15, 'emballages', 'Emballages et boîtes', 'Emballages (démo)', 340 + rnd() * 90, 20, courant ? 9 : 0); add(18, 'marketing', 'Publicité Instagram', 'Meta (démo)', 220, 20);
      for (const j of [2, 9, 16, 23]) { add(j, 'achats', 'Viandes', F.b, 1100 + rnd() * 250, 5.5); add(j + 1, 'achats', 'Produits asiatiques', F.a, 750 + rnd() * 200, 5.5); add(j + 2, 'achats', 'Fruits et légumes', F.p, 420 + rnd() * 120, 5.5); add(j + 3, 'achats', 'Poissons et crustacés', F.m, 280 + rnd() * 90, 5.5); }
      if (courant) add(28, 'achats', 'Crevettes (facture à régler)', F.m, 410, 5.5, 12); }
    return { v: 1, demo: true, ingredients: ING, preparations, recettes, employes, heures, candidatures, depenses, reglages: { marge: 10, charges: 42, demo: true } };
  };

  /* demo stock = a few days of real use, so only some items are urgent */
  const stockDemo = () => { const c = consoJour(rythme()), J = [9, 6, 12, 4, 8, 15, 7, 10, 5, 11, 1.2, 9, 6, 13, 3.5, 8, 2, 10, 7, 14, 6, 9, 4.5, 11];
    G.d.ingredients.forEach((i, k) => { const u = c[i.id] || 0; if (!u) return; const q = u * ((i.delai || 0) + J[k % J.length]); i.stock = i.unite === 'piece' ? Math.ceil(q) : Math.round(q / 50) * 50; }); };
  /* ── load, save ── */
  const charger = async () => {
    const [g, v] = await Promise.all([A().api('gestion'), A().api(`ventes?de=${plus(auj(), -400)}&a=${auj()}`).catch(() => ({ lignes: [] }))]);
    G.demo = !!g.vide || !!g.reglages?.demo; G.d = g.vide ? DEMO() : { ingredients: [], preparations: [], recettes: [], employes: [], heures: [], candidatures: [], depenses: [], reglages: { marge: 10, charges: 42 }, ...g };
    G.ventes = (v.lignes || []).map(l => ({ ...l, j: fJ.format(new Date(l.d)) }));
    if (g.vide) stockDemo();
  };
  /* demo mode: the first save keeps the whole demo set (so nothing disappears), still marked as demo */
  const sauver = async (...secs) => {
    const d = G.d, corps = {}; for (const k of (G.demo && !d.v2 ? ['ingredients', 'preparations', 'recettes', 'employes', 'heures', 'candidatures', 'depenses', 'reglages'] : secs)) corps[k] = d[k];
    if (corps.reglages) corps.reglages = { marge: d.reglages.marge || 0, charges: d.reglages.charges || 0, demo: !!G.demo };
    const r = await A().api('gestion/tout', corps); Object.assign(G.d, r); G.d.v2 = true; A().dire('Enregistré.');
  };
  const viderDemo = async () => { if (!confirm('Effacer toutes les données de démonstration et commencer avec les vôtres ?')) return;
    G.d = { ingredients: [], preparations: [], recettes: [], employes: [], heures: [], candidatures: [], depenses: [], reglages: { marge: 10, charges: 42 } }; G.demo = false; G.d.v2 = true;
    await A().api('gestion/tout', { ...G.d, reglages: { marge: 10, charges: 42, demo: false } }); A().dire('Données de démonstration effacées. Ajoutez vos ingrédients, recettes et salariés.'); rendre(); };
  const bandeau = () => G.demo ? `<p class="v-demo">Données de démonstration : ingrédients, recettes, prix, salariés et dépenses sont des exemples. Remplacez-les par les vôtres. <button type="button" class="lien" id="g-vider">Effacer la démo et commencer</button></p>` : '';

  /* ── stock engine ── */
  const ing = id => G.d.ingredients.find(i => i.id === id), prepa = id => G.d.preparations.find(p => p.id === id), rec = id => G.d.recettes.find(r => r.id === id);
  const marge = () => (G.d.reglages.marge || 0) / 100;
  /* raw quantity of each ingredient for 1 portion: shared preparations expanded, usable weight applied */
  const besoin1 = (lignes, k = 1, acc = {}, prof = 0) => { if (prof > 6) return acc;
    for (const [ref, q] of lignes || []) { const i = ing(ref); if (i) { acc[ref] = (acc[ref] || 0) + q * k / ((i.rendement || 100) / 100); continue; } const p = prepa(ref); if (p && p.qte) besoin1(p.lignes, k * q / p.qte, acc, prof + 1); }
    return acc; };
  const cout1 = r => Object.entries(besoin1(r.lignes)).reduce((t, [id, q]) => t + q * prixU(ing(id)), 0);
  const besoins = prod => { const t = {}; for (const [rid, n] of Object.entries(prod)) { const r = rec(rid); if (!r || !(n > 0)) continue; for (const [id, q] of Object.entries(besoin1(r.lignes))) t[id] = (t[id] || 0) + q * n; } return t; };
  const possible = r => { const b = besoin1(r.lignes); let max = Infinity, lim = null; for (const [id, q] of Object.entries(b)) { const n = Math.floor(ing(id).stock * (1 - marge()) / q + 1e-9); if (n < max) { max = n; lim = id; } } return { max: Number.isFinite(max) ? max : 0, lim }; };
  const arrondiLot = (q, i) => i.lot > 0 ? Math.ceil(q / i.lot - 1e-9) * i.lot : Math.ceil(q);
  /* portions per day for each recipe: from the last 28 days of sales when they match its keywords, else the owner's estimate */
  const rythme = () => {
    const de = plus(auj(), -28), L = (G.ventes || []).filter(l => l.j >= de), o = {};
    for (const r of G.d.recettes) { const mots = (r.mots || '').split(',').map(norm).map(s => s.trim()).filter(Boolean); let n = 0; const jour = [0, 0, 0, 0, 0, 0, 0];
      if (mots.length) for (const l of L) if (mots.some(m => norm(l.p).includes(m))) { n += l.q; jour[jw(l.j)] += l.q; }
      o[r.id] = n > 0 ? { parJour: n / 28, jour: jour.map(x => x / 4), source: 'ventes' } : { parJour: r.parJour || 0, jour: [1, 1, 1, 1, 1.2, 1.3, 0].map(x => (r.parJour || 0) * x), source: 'estimation' }; }
    return o; };
  const consoJour = R => { const c = {}; for (const r of G.d.recettes) for (const [id, q] of Object.entries(besoin1(r.lignes))) c[id] = (c[id] || 0) + q * R[r.id].parJour; return c; };
  const quandAcheter = () => { const R = rythme(), c = consoJour(R);
    return G.d.ingredients.map(i => { const u = c[i.id] || 0, cover = u > 0 ? i.stock * (1 - marge()) / u : Infinity, d = i.delai || 0, cmd = Number.isFinite(cover) ? Math.floor(cover - d - 1) : null;
      const statut = !Number.isFinite(cover) ? 'ok' : cover <= d ? 'rouge' : cover <= d + 3 ? 'orange' : 'ok', dlcProche = i.dlc && i.dlc <= plus(auj(), 2);
      return { i, u, cover, cmd: cmd == null ? null : plus(auj(), Math.max(0, cmd)), statut: dlcProche && statut === 'ok' ? 'orange' : statut, dlcProche }; }).sort((a, b) => a.cover - b.cover); };
  /* next 7 days: batches per recipe, then purchase orders per supplier */
  const plan = () => { const R = rythme(), jours = [...Array(7)].map((_, k) => plus(auj(), k + 1)), lots = [], tot = {};
    for (const j of jours) for (const r of G.d.recettes) { const n = Math.round(R[r.id].jour[jw(j)]); if (n <= 0) continue; tot[r.id] = (tot[r.id] || 0) + n; lots.push({ j, r, n, lots: r.lot > 0 ? Math.ceil(n / r.lot) : 1 }); }
    const b = besoins(tot), cmds = {};
    for (const [id, q] of Object.entries(b)) { const i = ing(id), manque = q * (1 + marge()) - i.stock; if (manque <= 0) continue; const a = arrondiLot(manque, i), f = i.fournisseur || 'Sans fournisseur';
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
  const pilotage = () => {
    const debutMois = +auj().slice(8) < 10, m = debutMois ? mois(plus(auj().slice(0, 8) + '01', -1)) : mois(auj()), B = bilanMois(m), Q = quandAcheter(), rouge = Q.filter(x => x.statut === 'rouge'), orange = Q.filter(x => x.statut === 'orange'), P = plan();
    const aPayer = G.d.depenses.filter(d => !d.paye).sort((a, b) => (a.echeance || a.date).localeCompare(b.echeance || b.date)), retard = aPayer.filter(d => (d.echeance || d.date) < auj());
    const nouv = G.d.candidatures.filter(c => c.etape === 'recue'), vieux = nouv.filter(c => c.date && c.date <= plus(auj(), -3));
    const sem = G.d.heures.filter(h => h.jour >= lundi(auj()) && h.jour < plus(lundi(auj()), 7)), hSem = sem.reduce((t, h) => t + heuresSeg(h), 0);
    const actions = [
      ...rouge.map(x => [`Commander ${esc(x.i.nom)}`, `${nb(x.cover, 1)} jour(s) de stock, livraison en ${x.i.delai} j (${esc(x.i.fournisseur || 'fournisseur ?')})`, 'stock', 'rouge']),
      ...retard.map(d => [`Payer ${esc(d.libelle)}`, `${eur(d.ht * (1 + d.tva / 100))} TTC, échéance dépassée (${fr(d.echeance || d.date)})`, 'compta', 'rouge']),
      ...vieux.map(c => [`Répondre à ${esc(c.nom)}`, `Candidature ${esc(c.poste)} reçue le ${fr(c.date)}`, 'equipe', 'orange']),
      ...orange.slice(0, 4).map(x => [`Prévoir ${esc(x.i.nom)}`, x.dlcProche ? `Date limite le ${fr(x.i.dlc)} : à utiliser en premier` : `Commander avant le ${fr(x.cmd)}`, 'stock', 'orange']),
      ...aPayer.filter(d => !retard.includes(d)).slice(0, 3).map(d => [`À payer : ${esc(d.libelle)}`, `${eur(d.ht * (1 + d.tva / 100))} TTC le ${fr(d.echeance || d.date)}`, 'compta', 'jaune'])];
    return `<h1>Pilotage</h1>${bandeau()}<p class="aide">Ce qu’il faut faire aujourd’hui, ${frc(auj())}, à partir des ventes, du stock, de l’équipe et des dépenses. Chiffres de ${nomMois(m)}${debutMois ? ' (dernier mois complet : le mois en cours commence)' : ', mois en cours'}.</p>
      ${kpi([['CA HT · ' + nomMois(m), eur(B.v.ht), B.v.demo ? 'estimation de démonstration' : 'ventes importées'], ['Résultat estimé', eur(B.resultat), 'CA HT − achats − salaires − charges', B.resultat >= 0 ? '' : 'g-neg'],
        ['Food cost', pc(B.v.ht ? B.achats / B.v.ht : NaN), 'achats ÷ CA HT, objectif ≤ 30 %', B.v.ht && B.achats / B.v.ht > 0.33 ? 'g-neg' : ''], ['Masse salariale', pc(B.v.ht ? B.salaires / B.v.ht : NaN), 'objectif ≤ 35 %', B.v.ht && B.salaires / B.v.ht > 0.38 ? 'g-neg' : '']])}
      <section class="carte"><h2>À faire (${actions.length})</h2>${actions.length ? `<ul class="g-actions">${actions.slice(0, 8).map(([t, d, o, c]) => `<li class="g-a-${c}"><div><b>${t}</b><small>${d}</small></div><button type="button" data-aller="${o}">Ouvrir</button></li>`).join('')}</ul>${actions.length > 8 ? `<p><button type="button" class="g-btn" data-aller="stock">Voir les ${actions.length - 8} autres</button></p>` : ''}` : '<p>Rien d’urgent. Bonne journée !</p>'}</section>
      <div class="v-grille"><section class="carte"><h2>Stock</h2><p><b>${rouge.length}</b> ingrédient(s) à commander, <b>${orange.length}</b> à surveiller. Valeur du stock : <b>${eur(G.d.ingredients.reduce((t, i) => t + i.stock * prixU(i), 0))}</b>.</p><p>Cette semaine : ${P.lots.length} fournée(s) prévue(s), ${P.cmds.length} bon(s) de commande pour ${eur(P.cmds.reduce((t, c) => t + c.total, 0))} HT.</p><button type="button" class="g-btn" data-aller="stock">Voir le stock</button></section>
      <section class="carte"><h2>Équipe</h2><p><b>${G.d.employes.filter(e => e.actif).length}</b> salarié(s) actif(s), <b>${nb(hSem, 1)} h</b> planifiées cette semaine.</p><p><b>${nouv.length}</b> candidature(s) à traiter, ${G.d.candidatures.filter(c => ['entretien', 'essai', 'offre'].includes(c.etape)).length} en cours.</p><button type="button" class="g-btn" data-aller="equipe">Voir l’équipe</button></section>
      <section class="carte"><h2>Comptabilité</h2><p>TVA estimée du mois : <b>${eur(B.tvaCol - B.tvaDed)}</b> (collectée ${eur(B.tvaCol)} − déductible ${eur(B.tvaDed)}).</p><p><b>${aPayer.length}</b> facture(s) à payer pour ${eur(aPayer.reduce((t, d) => t + d.ht * (1 + d.tva / 100), 0))} TTC.</p><button type="button" class="g-btn" data-aller="compta">Voir la comptabilité</button></section>
      <section class="carte"><h2>Ventes</h2><p>${(G.ventes || []).length ? `${nb((G.ventes || []).filter(l => l.j >= plus(auj(), -6)).reduce((t, l) => t + l.q, 0), 0)} article(s) vendus ces 7 derniers jours.` : 'Aucune vente importée : le stock et la comptabilité utilisent vos estimations.'}</p><button type="button" class="g-btn" data-aller="ventes">Voir les ventes</button></section></div>`; };

  /* ═════════ STOCK ═════════ */
  const stock = () => {
    const P = plan(), Q = quandAcheter(), R = P.R, valeur = G.d.ingredients.reduce((t, i) => t + i.stock * prixU(i), 0);
    const prodRes = () => { const b = besoins(G.prod); const l = Object.entries(b).map(([id, q]) => { const i = ing(id), avec = q * (1 + marge()), manque = Math.max(0, avec - i.stock), a = manque > 0 ? arrondiLot(manque, i) : 0; return { i, q, avec, manque, a, cout: a * prixU(i) }; }).sort((x, y) => y.manque - x.manque);
      return l.length ? `<div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Besoin</th><th>+ ${nb(marge() * 100, 0)} % sécurité</th><th>En stock</th><th>Manque</th><th>À acheter (par lot)</th><th>Coût HT</th></tr></thead><tbody>${l.map(x => `<tr${x.manque > 0 ? ' class="g-manque"' : ''}><td>${esc(x.i.nom)}</td><td>${qte(x.q, x.i.unite)}</td><td>${qte(x.avec, x.i.unite)}</td><td>${qte(x.i.stock, x.i.unite)}</td><td>${x.manque > 0 ? qte(x.manque, x.i.unite) : 'OK'}</td><td>${x.a ? qte(x.a, x.i.unite) : '–'}</td><td>${x.a ? eur(x.cout) : '–'}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="6">Total à acheter</th><th>${eur(l.reduce((t, x) => t + x.cout, 0))}</th></tr></tfoot></table></div>`
        : '<p class="aide">Indiquez des quantités ci-dessus.</p>'; };
    const h = `<h1>Stock</h1>${bandeau()}
      <div class="g-reg"><label>Marge de sécurité <input type="number" id="g-marge" min="0" max="50" step="1" value="${G.d.reglages.marge || 0}"> %</label><span class="aide">Gardée en réserve dans tous les calculs : ce que vous pouvez produire, quand acheter, combien commander.</span></div>
      ${kpi([['Valeur du stock', eur(valeur), G.d.ingredients.length + ' ingrédients'], ['À commander', String(Q.filter(x => x.statut === 'rouge').length), 'stock ≤ délai de livraison', Q.some(x => x.statut === 'rouge') ? 'g-neg' : ''], ['À surveiller', String(Q.filter(x => x.statut === 'orange').length), 'dans les 3 jours suivants'], ['Commandes de la semaine', eur(P.cmds.reduce((t, c) => t + c.total, 0)), P.cmds.length + ' fournisseur(s), HT']])}
      <section class="carte" id="g-prod"><h2>Je veux produire…</h2><p class="aide">Indiquez le nombre de portions : la liste d’achats se calcule avec la marge de sécurité et les lots du fournisseur.</p>
        <div class="g-prod-in">${G.d.recettes.map(r => `<label>${esc(r.nom)}<input type="number" min="0" max="100000" step="1" data-prod="${r.id}" value="${G.prod[r.id] || ''}" placeholder="0"></label>`).join('')}<button type="button" class="g-btn" id="g-semaine">Remplir avec la semaine prévue</button><button type="button" class="lien" id="g-zero">Remettre à zéro</button></div>
        <div id="g-prod-res">${prodRes()}</div></section>
      <section class="carte" id="g-peux"><h2>Ce que je peux produire maintenant</h2><p class="aide">Avec le stock actuel, en gardant ${nb(marge() * 100, 0)} % de réserve. Le coût matière tient compte des préparations et des pertes (rendement).</p>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Plat</th><th>Portions possibles</th><th>Ingrédient limitant</th><th>Coût matière</th><th>Prix TTC</th><th>Food cost</th><th>Marge brute / portion</th></tr></thead><tbody>${G.d.recettes.map(r => { const p = possible(r), c = cout1(r), ht = (r.prix || 0) / 1.1, fc = ht ? c / ht : NaN;
          return `<tr><td>${esc(r.nom)}</td><td><b>${nb(p.max, 0)}</b></td><td>${p.lim ? esc(ing(p.lim).nom) : '–'}</td><td>${eur(c)}</td><td>${eur(r.prix)}</td><td class="${fc > 0.33 ? 'down' : 'up'}">${pc(fc)}</td><td>${eur(ht - c)}</td></tr>`; }).join('')}</tbody></table></div></section>
      <section class="carte" id="g-quand"><h2>Quand acheter quoi</h2><p class="aide">Consommation par jour calculée sur les 28 derniers jours de ventes (onglet Ventes) quand le plat est reconnu par ses mots-clés, sinon sur votre estimation par jour. Commandez au plus tard à la date indiquée pour être livré à temps.</p>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Stock</th><th>Conso / jour</th><th>Jours de stock</th><th>Livraison</th><th>Commander avant le</th><th>État</th></tr></thead><tbody>${Q.map(x => `<tr><td>${esc(x.i.nom)}${x.dlcProche ? ` <small class="down">DLC ${fr(x.i.dlc)}</small>` : ''}</td><td>${qte(x.i.stock, x.i.unite)}</td><td>${x.u ? qte(x.u, x.i.unite) : '–'}</td><td>${Number.isFinite(x.cover) ? nb(x.cover, 1) : '∞'}</td><td>${x.i.delai || 0} j</td><td>${x.cmd ? fr(x.cmd) : '–'}</td><td>${pastille(x.statut)}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="carte"><h2>Plan de la semaine</h2><p class="aide">Du ${fr(P.jours[0])} au ${fr(P.jours[6])}. Portions prévues par plat et par jour (${Object.values(R).some(x => x.source === 'ventes') ? 'd’après vos ventes' : 'd’après vos estimations'}), découpées en fournées de la taille indiquée dans la recette.</p>
        <div class="v-defile"><table class="v-tab g-plan"><thead><tr><th>Plat</th>${P.jours.map(j => `<th>${frc(j)}</th>`).join('')}<th>Total</th></tr></thead><tbody>${G.d.recettes.map(r => `<tr><td>${esc(r.nom)}<small>${R[r.id].source === 'ventes' ? 'ventes' : 'estimation'} · fournée ${r.lot || '–'}</small></td>${P.jours.map(j => { const x = P.lots.find(l => l.j === j && l.r === r); return `<td>${x ? `<b>${x.n}</b><small>${x.lots} fournée${x.lots > 1 ? 's' : ''}</small>` : '–'}</td>`; }).join('')}<td><b>${P.tot[r.id] || 0}</b></td></tr>`).join('')}</tbody></table></div>
        <h3>Bons de commande</h3>${P.cmds.length ? P.cmds.map((c, k) => `<details class="g-cmd"><summary><b>${esc(c.f)}</b><span>${eur(c.total)} HT · commander avant le ${fr(c.avant)}</span></summary><table class="v-tab"><thead><tr><th>Ingrédient</th><th>Besoin semaine</th><th>À commander</th><th>Coût HT</th></tr></thead><tbody>${c.lignes.map(l => `<tr><td>${esc(l.i.nom)}</td><td>${qte(l.besoin, l.i.unite)}</td><td><b>${qte(l.a, l.i.unite)}</b></td><td>${eur(l.cout)}</td></tr>`).join('')}</tbody></table>
          <div class="rang"><button type="button" data-bc-csv="${k}">Exporter (CSV)</button><button type="button" data-bc-print="${k}">Imprimer</button><button type="button" class="btn" data-bc-recu="${k}">Commande reçue : ajouter au stock</button></div></details>`).join('') : '<p>Le stock couvre la semaine prévue : rien à commander.</p>'}</section>
      <section class="carte"><h2>Ingrédients</h2><p class="aide">Prix d’achat HT par kg, par litre ou par pièce. Rendement : la part utilisable après épluchage, parage ou cuisson (ex. 85 % pour les carottes). Lot : la quantité minimale vendue par le fournisseur.</p>
        <div class="v-defile"><table class="v-tab g-edit" id="g-ing"><thead><tr><th>Nom</th><th>Unité</th><th>Stock</th><th>Prix HT</th><th>Fournisseur</th><th>Délai (j)</th><th>Lot</th><th>Rendement %</th><th>DLC</th><th></th></tr></thead><tbody>${G.d.ingredients.map(i => `<tr data-id="${i.id}"><td><input name="nom" value="${esc(i.nom)}" maxlength="80" aria-label="Nom"></td><td><select name="unite">${Object.entries(UN).map(([k, v]) => `<option value="${k}"${i.unite === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td><input name="stock" type="number" min="0" step="any" value="${i.stock}" aria-label="Stock"></td><td><input name="prix" type="number" min="0" step="any" value="${i.prix}" aria-label="Prix"><small>${UNP[i.unite]}</small></td><td><input name="fournisseur" value="${esc(i.fournisseur)}" maxlength="80" aria-label="Fournisseur"></td><td><input name="delai" type="number" min="0" max="60" value="${i.delai}" aria-label="Délai"></td><td><input name="lot" type="number" min="0" step="any" value="${i.lot}" aria-label="Lot"></td><td><input name="rendement" type="number" min="1" max="100" value="${i.rendement || 100}" aria-label="Rendement"></td><td><input name="dlc" type="date" value="${i.dlc || ''}" aria-label="Date limite"></td><td><button type="button" class="lien" data-suppr-ing="${i.id}" aria-label="Supprimer ${esc(i.nom)}">×</button></td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" id="g-ing-plus">Ajouter un ingrédient</button><button type="button" class="btn" id="g-ing-ok">Enregistrer les ingrédients</button><button type="button" id="g-inventaire">Mode inventaire (téléphone)</button></div></section>
      <section class="carte"><h2>Préparations et recettes</h2><p class="aide">Une préparation (farce, sauce, marinade) se fait en une fois et sert à plusieurs plats : ses ingrédients sont comptés une seule fois. Une recette indique les quantités pour <b>une portion</b>. Mots-clés : les mots qui reconnaissent le plat dans vos ventes (ex. « nem »).</p>
        ${[...G.d.preparations.map(p => ['prep', p]), ...G.d.recettes.map(r => ['rec', r])].map(([t, x]) => `<details class="g-rec" data-t="${t}" data-id="${x.id}"><summary>${t === 'prep' ? 'Préparation' : 'Recette'} · <b>${esc(x.nom)}</b> <small>${t === 'rec' ? `coût ${eur(cout1(x))} · prix ${eur(x.prix)}` : `pour ${qte(x.qte, x.unite)}`}</small></summary>
          <div class="g-rec-tete"><label>Nom<input name="nom" value="${esc(x.nom)}" maxlength="80"></label>${t === 'prep' ? `<label>Quantité obtenue<input name="qte" type="number" min="0.001" step="any" value="${x.qte}"></label><label>Unité<select name="unite">${Object.entries(UN).map(([k, v]) => `<option value="${k}"${x.unite === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`
            : `<label>Prix TTC (€)<input name="prix" type="number" min="0" step="0.01" value="${x.prix}"></label><label>Fournée (portions)<input name="lot" type="number" min="0" step="1" value="${x.lot}"></label><label>Estimation / jour<input name="parJour" type="number" min="0" step="1" value="${x.parJour}"></label><label class="g-large">Mots-clés dans les ventes<input name="mots" value="${esc(x.mots)}" maxlength="120"></label>`}</div>
          <table class="v-tab g-lignes"><tbody>${(x.lignes || []).map(([ref, q]) => `<tr><td><select name="ref">${refOpts(ref, t === 'rec')}</select></td><td><input name="q" type="number" min="0" step="any" value="${q}"> <small>${uniteRef(ref)}</small></td><td><button type="button" class="lien" data-moins aria-label="Retirer">×</button></td></tr>`).join('')}</tbody></table>
          <div class="rang"><button type="button" data-ligne-plus>Ajouter un ingrédient</button><button type="button" class="btn" data-rec-ok>Enregistrer</button><button type="button" class="lien" data-rec-suppr>Supprimer</button></div></details>`).join('')}
        <div class="rang"><button type="button" id="g-prep-plus">Nouvelle préparation</button><button type="button" id="g-rec-plus">Nouvelle recette</button></div></section>`;
    return [h, P, prodRes]; };

  const brancherStock = (P, prodRes) => {
    $('#g-marge').onchange = A().action(async e => { G.d.reglages.marge = Math.min(50, Math.max(0, Number(e.target.value) || 0)); await sauver('reglages'); rendre(); });
    const majProd = () => { $$('[data-prod]').forEach(i => { G.prod[i.dataset.prod] = Number(i.value) || 0; }); $('#g-prod-res').innerHTML = prodRes(); };
    $$('[data-prod]').forEach(i => { i.oninput = majProd; });
    $('#g-semaine').onclick = () => { $$('[data-prod]').forEach(i => { i.value = P.tot[i.dataset.prod] || 0; }); majProd(); };
    $('#g-zero').onclick = () => { $$('[data-prod]').forEach(i => { i.value = ''; }); majProd(); };
    const lireIng = () => $$('#g-ing tbody tr').map(tr => { const v = n => tr.querySelector(`[name=${n}]`).value; return { ...(ing(tr.dataset.id) || { boutique: 'sophia' }), id: tr.dataset.id, nom: v('nom').trim() || 'Sans nom', unite: v('unite'), stock: Math.max(0, Number(v('stock')) || 0), prix: Math.max(0, Number(v('prix')) || 0), fournisseur: v('fournisseur').trim(), delai: Math.min(60, Math.max(0, Number(v('delai')) || 0)), lot: Math.max(0, Number(v('lot')) || 0), rendement: Math.min(100, Math.max(1, Number(v('rendement')) || 100)), dlc: v('dlc') }; });
    $('#g-ing-ok').onclick = A().action(async () => { G.d.ingredients = lireIng(); await sauver('ingredients'); rendre(); });
    $('#g-ing-plus').onclick = A().action(async () => { G.d.ingredients = lireIng(); G.d.ingredients.push({ id: uid('ing'), nom: 'Nouvel ingrédient', unite: 'g', stock: 0, prix: 0, fournisseur: '', delai: 2, lot: 0, rendement: 100, dlc: '', boutique: 'sophia' }); rendre(); const l = $$('#g-ing tbody tr'); l[l.length - 1].querySelector('input').select(); });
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
    $$('[data-bc-print]').forEach(b => { b.onclick = () => { const c = bc(b.dataset.bcPrint), w = open('', '_blank'); if (!w) return A().dire('Autorisez les fenêtres pour imprimer.', false); w.document.write(`<meta charset="utf-8"><title>Bon de commande ${esc(c.f)}</title><style>body{font:15px sans-serif;margin:30px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:6px;text-align:left}</style><h1>Bon de commande</h1><p><b>MamaBoon</b> → ${esc(c.f)}<br>Date : ${fr(auj())} · livraison souhaitée avant le ${fr(plus(auj(), Math.max(1, c.delai)))}</p><table><tr><th>Article</th><th>Quantité</th></tr>${c.lignes.map(l => `<tr><td>${esc(l.i.nom)}</td><td>${qte(l.a, l.i.unite)}</td></tr>`).join('')}</table><p>Total estimé : ${eur(c.total)} HT</p>`); w.document.close(); w.print(); }; });
    $$('[data-bc-recu]').forEach(b => { b.onclick = A().action(async () => { const c = bc(b.dataset.bcRecu); if (!confirm(`Ajouter cette commande au stock et enregistrer la dépense de ${eur(c.total)} HT ?`)) return;
      for (const l of c.lignes) l.i.stock = Math.round((l.i.stock + l.a) * 1000) / 1000;
      G.d.depenses.push({ id: uid('dep'), date: auj(), cat: 'achats', libelle: 'Commande ' + c.f, fournisseur: c.f, ht: Math.round(c.total * 100) / 100, tva: 5.5, paye: false, echeance: plus(auj(), 30) });
      await sauver('ingredients', 'depenses'); rendre(); A().dire('Stock mis à jour. La facture est ajoutée à la comptabilité, à payer sous 30 jours (modifiable).'); }); });
  };
  const brancherLignes = d => { d.querySelectorAll('[data-moins]').forEach(b => { b.onclick = () => b.closest('tr').remove(); }); d.querySelectorAll('[name=ref]').forEach(s => { s.onchange = () => { s.closest('tr').querySelector('small').textContent = uniteRef(s.value); }; }); };
  /* stock count on a phone: one big field per ingredient */
  const inventaire = () => {
    A().cadre(`<button class="lien" id="g-retour">Retour au stock</button><h1>Inventaire</h1><p class="aide">Comptez et saisissez la quantité réelle. Les champs modifiés sont surlignés.</p><input type="search" id="g-inv-q" class="g-inv-q" placeholder="Chercher un ingrédient" aria-label="Chercher un ingrédient">
      <div class="g-inv">${G.d.ingredients.map(i => `<label data-n="${esc(norm(i.nom))}"><span>${esc(i.nom)}<small>${esc(i.fournisseur)}</small></span><input type="number" inputmode="decimal" min="0" step="any" data-inv="${i.id}" value="${i.stock}"><em>${UN[i.unite]}</em></label>`).join('')}</div><div class="rang g-inv-ok"><button type="button" class="btn" id="g-inv-ok">Enregistrer l’inventaire</button></div>`);
    $('#g-retour').onclick = () => window.mbGestion('stock');
    $('#g-inv-q').oninput = e => { const q = norm(e.target.value); $$('.g-inv label').forEach(l => { l.hidden = q && !l.dataset.n.includes(q); }); };
    $$('[data-inv]').forEach(i => { i.oninput = () => i.closest('label').classList.toggle('g-modif', Number(i.value) !== ing(i.dataset.inv).stock); });
    $('#g-inv-ok').onclick = A().action(async () => { $$('[data-inv]').forEach(i => { ing(i.dataset.inv).stock = Math.max(0, Number(i.value) || 0); }); await sauver('ingredients'); await window.mbGestion('stock'); A().dire('Inventaire enregistré.'); });
  };

  /* ═════════ ÉQUIPE ═════════ */
  const equipe = () => {
    const s0 = G.sem, jours = [...Array(7)].map((_, k) => plus(s0, k)), ch = (G.d.reglages.charges || 0) / 100, actifs = G.d.employes.filter(e => e.actif);
    const cell = (e, j) => G.d.heures.filter(h => h.emp === e.id && h.jour === j).sort((a, b) => a.debut.localeCompare(b.debut)).map(h => `${h.debut}-${h.fin}`).join('\n');
    const lignes = actifs.map(e => { const hs = G.d.heures.filter(h => h.emp === e.id && h.jour >= s0 && h.jour < plus(s0, 7)), tot = hs.reduce((t, h) => t + heuresSeg(h), 0), sup = Math.max(0, tot - 35), cout = (Math.min(tot, 35) * e.taux + sup * e.taux * 1.25) * (1 + ch); return { e, tot, sup, cout }; });
    const P = paieMois(G.moisC), cand = G.d.candidatures;
    return `<h1>Équipe</h1>${bandeau()}
      ${kpi([['Salariés actifs', String(actifs.length), G.d.employes.length - actifs.length + ' inactif(s)'], ['Heures cette semaine', nb(lignes.reduce((t, x) => t + x.tot, 0), 1) + ' h', 'planning ci-dessous'], ['Coût de la semaine', eur(lignes.reduce((t, x) => t + x.cout, 0)), `brut + ${nb(ch * 100, 0)} % de charges (estimation)`], ['Candidatures à traiter', String(cand.filter(c => c.etape === 'recue').length), cand.filter(c => ['entretien', 'essai', 'offre'].includes(c.etape)).length + ' en cours']])}
      <section class="carte"><div class="g-tete"><h2>Planning et heures</h2><div class="rang"><button type="button" data-sem="-7" aria-label="Semaine précédente">‹</button><b>Semaine du ${fr(s0)}</b><button type="button" data-sem="7" aria-label="Semaine suivante">›</button><button type="button" id="g-copie">Copier la semaine précédente</button></div></div>
        <p class="aide">Écrivez les horaires de chaque jour, un service par ligne ou séparés par une virgule, par exemple <code>11:00-15:00, 17:30-21:00</code> ou <code>9h-14h30</code>. Au-delà de 35 h, les heures sont comptées majorées de 25 % (à adapter à votre convention collective).</p>
        <div class="v-defile"><table class="v-tab g-planning"><thead><tr><th>Salarié</th>${jours.map(j => `<th>${frc(j)}</th>`).join('')}<th>Total</th><th>Contrat</th><th>Coût estimé</th></tr></thead><tbody>${lignes.map(({ e, tot, sup, cout }) => `<tr data-emp="${e.id}"><td><b>${esc(e.nom)}</b><small>${esc(e.poste)} · ${BOUT[e.boutique]}</small></td>${jours.map(j => `<td><textarea data-j="${j}" rows="2" placeholder="–" aria-label="${esc(e.nom)} ${frc(j)}">${cell(e, j)}</textarea></td>`).join('')}<td><b>${nb(tot, 1)} h</b>${sup ? `<small class="down">dont ${nb(sup, 1)} h sup.</small>` : ''}</td><td>${nb(e.heures, 0)} h${Math.abs(tot - e.heures) > 2 ? `<small class="${tot > e.heures ? 'down' : ''}">${tot > e.heures ? '+' : ''}${nb(tot - e.heures, 1)} h</small>` : ''}</td><td>${eur(cout)}</td></tr>`).join('')}</tbody></table></div>
        <p class="erreur" id="g-pl-err" role="alert"></p><div class="rang"><button type="button" class="btn" id="g-pl-ok">Enregistrer le planning</button></div></section>
      <section class="carte"><div class="g-tete"><h2>Masse salariale</h2><label>Mois <select id="g-mois">${[...Array(12)].map((_, k) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - k); const m = d.toISOString().slice(0, 7); return `<option value="${m}"${m === G.moisC ? ' selected' : ''}>${nomMois(m)}</option>`; }).join('')}</select></label></div>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Salarié</th><th>Heures</th><th>Taux brut</th><th>Brut</th><th>Charges patronales</th><th>Coût total</th></tr></thead><tbody>${P.l.map(x => `<tr><td>${esc(x.e.nom)}</td><td>${nb(x.h, 1)} h</td><td>${eur(x.e.taux)}/h</td><td>${eur(x.brut)}</td><td>${eur(x.charges)}</td><td><b>${eur(x.brut + x.charges)}</b></td></tr>`).join('') || '<tr><td colspan="6">Aucune heure ce mois-ci.</td></tr>'}</tbody><tfoot><tr><th>Total</th><th>${nb(P.l.reduce((t, x) => t + x.h, 0), 1)} h</th><th></th><th>${eur(P.brut)}</th><th>${eur(P.charges)}</th><th>${eur(P.brut + P.charges)}</th></tr></tfoot></table></div>
        <div class="rang"><label>Taux de charges patronales <input type="number" id="g-charges" min="0" max="100" step="1" value="${G.d.reglages.charges || 0}"> %</label><button type="button" id="g-paie-csv">Exporter pour le cabinet de paie (CSV)</button></div><p class="aide">Estimation à partir des heures saisies. Le bulletin de paie officiel reste fait par votre cabinet ou logiciel de paie.</p></section>
      <section class="carte"><h2>Recrutement</h2><p class="aide">Les candidatures de la page <a href="rejoindre.html" target="_blank" rel="noopener">Rejoindre MamaBoon</a> arrivent par e-mail : ajoutez-les ici pour suivre chaque étape.</p>
        <div class="g-kanban">${ETAPES.map(([k, v]) => `<div class="g-col"><h3>${v} <small>${cand.filter(c => c.etape === k).length}</small></h3>${cand.filter(c => c.etape === k).map(c => `<article class="g-cand${k === 'recue' && c.date <= plus(auj(), -3) ? ' g-vieux' : ''}" data-cand="${c.id}"><b>${esc(c.nom)}</b><small>${esc(c.poste)}</small><small>${fr(c.date)}${c.source ? ' · ' + esc(c.source) : ''}</small>${c.email || c.tel ? `<small>${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a> ` : ''}${c.tel ? `<a href="tel:${esc(c.tel)}">${esc(c.tel)}</a>` : ''}</small>` : ''}${c.note ? `<p>${esc(c.note)}</p>` : ''}<select data-etape aria-label="Étape de ${esc(c.nom)}">${ETAPES.map(([a, b]) => `<option value="${a}"${a === c.etape ? ' selected' : ''}>${b}</option>`).join('')}</select>${k === 'embauche' && !G.d.employes.some(e => e.nom === c.nom) ? '<button type="button" data-cand-emp>Créer le salarié</button>' : ''}<button type="button" class="lien" data-cand-suppr>Retirer</button></article>`).join('')}</div>`).join('')}</div>
        <form class="g-form" id="g-cand-f"><h3>Ajouter une candidature</h3><label>Nom<input name="nom" required maxlength="80"></label><label>Poste<input name="poste" maxlength="80" list="g-postes"></label><datalist id="g-postes">${(typeof RECRUTEMENT !== 'undefined' ? RECRUTEMENT : []).map(x => `<option value="${esc(x[1])}">`).join('')}</datalist><label>E-mail<input name="email" type="email" maxlength="120"></label><label>Téléphone<input name="tel" maxlength="30"></label><label>Source<input name="source" maxlength="40" placeholder="Rejoindre MamaBoon, Indeed…"></label><label class="g-large">Note<input name="note" maxlength="600"></label><button class="btn">Ajouter</button></form></section>
      <section class="carte"><h2>Salariés</h2><div class="v-defile"><table class="v-tab g-edit" id="g-emp"><thead><tr><th>Nom</th><th>Poste</th><th>Boutique</th><th>Contrat</th><th>Taux brut €/h</th><th>Heures / semaine</th><th>Entrée</th><th>Actif</th><th></th></tr></thead><tbody>${G.d.employes.map(e => `<tr data-id="${e.id}"><td><input name="nom" value="${esc(e.nom)}" maxlength="80" aria-label="Nom"></td><td><input name="poste" value="${esc(e.poste)}" maxlength="60" aria-label="Poste"></td><td><select name="boutique">${Object.entries(BOUT).map(([k, v]) => `<option value="${k}"${e.boutique === k ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td><select name="contrat">${['CDI', 'CDD', 'Extra', 'Apprenti', 'Stage'].map(c => `<option${e.contrat === c ? ' selected' : ''}>${c}</option>`).join('')}</select></td><td><input name="taux" type="number" min="0" step="0.01" value="${e.taux}" aria-label="Taux"></td><td><input name="heures" type="number" min="0" max="60" step="0.5" value="${e.heures}" aria-label="Heures"></td><td><input name="debut" type="date" value="${e.debut || ''}" aria-label="Entrée"></td><td><input name="actif" type="checkbox"${e.actif ? ' checked' : ''} aria-label="Actif"></td><td><button type="button" class="lien" data-suppr-emp="${e.id}" aria-label="Supprimer">×</button></td></tr>`).join('')}</tbody></table></div>
        <div class="rang"><button type="button" id="g-emp-plus">Ajouter un salarié</button><button type="button" class="btn" id="g-emp-ok">Enregistrer les salariés</button></div></section>`; };

  const brancherEquipe = () => {
    $$('[data-sem]').forEach(b => { b.onclick = () => { G.sem = plus(G.sem, +b.dataset.sem); rendre(); }; });
    const lirePlanning = () => { const err = [], nouv = [];
      $$('.g-planning tbody tr').forEach(tr => tr.querySelectorAll('[data-j]').forEach(i => { const v = i.value.trim(); i.classList.remove('g-faux'); if (!v || v === '–') return;
        for (const seg of v.split(/[,;\n]/).map(s => s.trim()).filter(Boolean)) { const m = seg.replace(/\s/g, '').replace(/h(\d{2})/gi, ':$1').replace(/h/gi, '').match(/^(\d{1,2})(?::(\d{2}))?-(\d{1,2})(?::(\d{2}))?$/), f = (h, mn) => String(h).padStart(2, '0') + ':' + (mn || '00');
          if (!m || +m[1] > 23 || +m[3] > 23) { err.push(`${frc(i.dataset.j)} : « ${seg} »`); i.classList.add('g-faux'); continue; } nouv.push({ id: uid('h'), emp: tr.dataset.emp, jour: i.dataset.j, debut: f(m[1], m[2]), fin: f(m[3], m[4]) }); } }));
      return { err, nouv }; };
    $('#g-pl-ok').onclick = A().action(async () => { const { err, nouv } = lirePlanning(); if (err.length) { $('#g-pl-err').textContent = 'Horaires illisibles : ' + err.join(', ') + '. Format : 11:00-15:00'; return; }
      const s0 = G.sem, emps = new Set($$('.g-planning tbody tr').map(tr => tr.dataset.emp)); G.d.heures = [...G.d.heures.filter(h => !(emps.has(h.emp) && h.jour >= s0 && h.jour < plus(s0, 7))), ...nouv]; await sauver('heures'); rendre(); });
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
    const lireEmp = () => $$('#g-emp tbody tr').map(tr => { const v = n => tr.querySelector(`[name=${n}]`); const x = G.d.employes.find(e => e.id === tr.dataset.id) || {}; return { ...x, id: tr.dataset.id, nom: v('nom').value.trim() || 'Sans nom', poste: v('poste').value.trim(), boutique: v('boutique').value, contrat: v('contrat').value, taux: Math.max(0, Number(v('taux').value) || 0), heures: Math.min(60, Math.max(0, Number(v('heures').value) || 0)), debut: v('debut').value, fin: x.fin || '', tel: x.tel || '', email: x.email || '', actif: v('actif').checked }; });
    $('#g-emp-ok').onclick = A().action(async () => { G.d.employes = lireEmp(); await sauver('employes'); rendre(); });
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
    if (B.v.demo) conseils.push(['jaune', 'Chiffre d’affaires de démonstration : importez vos ventes Zelty et Uber Eats dans l’onglet Ventes pour des chiffres réels.']);
    if (partiel) conseils.push(['jaune', `Mois en cours (${+auj().slice(8)} jour(s)) : le loyer et les factures du mois sont déjà comptés alors que les ventes ne le sont qu’en partie. Les ratios seront fiables en fin de mois ; choisissez le mois dernier pour une vue complète.`]);
    else if (fc > 0.33) conseils.push(['rouge', `Food cost à ${pc(fc)} (objectif 28 à 32 %) : vérifiez les plats au food cost le plus élevé dans Stock, les pertes et les prix fournisseurs.`]);
    else if (B.v.ht) conseils.push(['vert', `Food cost à ${pc(fc)} : dans la cible.`]);
    if (!partiel && ms > 0.38) conseils.push(['rouge', `Masse salariale à ${pc(ms)} du CA (objectif ≤ 35 %) : comparez le planning aux heures les plus calmes (onglet Ventes, par heure).`]);
    if (!partiel && loy > 0.1) conseils.push(['orange', `Loyers à ${pc(loy)} du CA : au-delà de 8 à 10 %, augmenter le chiffre d’affaires (traiteur, croisière, entreprises) devient prioritaire.`]);
    const retard = aPayer.filter(d => (d.echeance || d.date) < auj()), bientot = aPayer.filter(d => !retard.includes(d) && (d.echeance || d.date) <= plus(auj(), 7));
    if (retard.length) conseils.push(['rouge', `${retard.length} facture(s) en retard pour ${eur(retard.reduce((t, d) => t + ttc(d), 0))} TTC.`]);
    if (bientot.length) conseils.push(['orange', `${bientot.length} facture(s) à payer dans les 7 jours : ${eur(bientot.reduce((t, d) => t + ttc(d), 0))} TTC.`]);
    { const tv = B.tvaCol - B.tvaDed; conseils.push(['jaune', tv > 0 ? `TVA estimée du mois : ${eur(tv)}. Mettez-la de côté chaque semaine (environ ${eur(tv / 4)}) pour ne pas être surpris à l’échéance.` : `Crédit de TVA estimé de ${eur(-tv)} ce mois-ci (plus de TVA payée sur les achats que collectée) : il se déduit de la prochaine déclaration ou se rembourse, voyez-le avec votre expert-comptable.`]); }
    if (B.salEstime && B.salaires) conseils.push(['jaune', 'Salaires estimés à partir des heures du planning : ajoutez les montants réels (salaires nets et charges) dans les dépenses quand vous recevez les bulletins.']);
    conseils.push(['jaune', 'Chaque début de mois, envoyez l’export comptable (bouton ci-dessous) et les factures à votre expert-comptable.']);
    return `<h1>Comptabilité</h1>${bandeau()}
      <div class="g-tete"><label>Mois <select id="g-mois">${douze.slice().reverse().map(b => `<option value="${b.m}"${b.m === m ? ' selected' : ''}>${nomMois(b.m)}</option>`).join('')}</select></label><div class="rang"><button type="button" id="g-export">Export comptable du mois (CSV)</button><button type="button" id="g-print">Imprimer le récapitulatif</button></div></div>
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
        <form class="g-form" id="g-dep-f"><label>Date<input name="date" type="date" required value="${m === mois(auj()) ? auj() : m + '-01'}"></label><label>Catégorie<select name="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label class="g-large">Libellé<input name="libelle" required maxlength="120" placeholder="Facture électricité, Metro…"></label><label>Fournisseur<input name="fournisseur" maxlength="80"></label><label>Montant HT (€)<input name="ht" type="number" min="0" step="0.01" required></label><label>TVA<select name="tva">${[[20, '20 %'], [10, '10 %'], [5.5, '5,5 %'], [2.1, '2,1 %'], [0, 'Sans TVA']].map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Échéance<input name="echeance" type="date"></label><label class="bascule"><input name="paye" type="checkbox" checked> Déjà payée</label><button class="btn">Ajouter la dépense</button></form>
        <div class="v-defile"><table class="v-tab"><thead><tr><th>Date</th><th>Catégorie</th><th>Libellé</th><th>HT</th><th>TVA</th><th>TTC</th><th>Payée</th><th></th></tr></thead><tbody>${B.dep.slice().sort((a, b) => b.date.localeCompare(a.date)).map(d => `<tr><td>${fr(d.date)}</td><td>${CATS[d.cat]}</td><td>${esc(d.libelle)}<small>${esc(d.fournisseur)}</small></td><td>${eur(d.ht)}</td><td>${nb(d.tva, 1)} %</td><td>${eur(ttc(d))}</td><td><input type="checkbox" data-paye="${d.id}"${d.paye ? ' checked' : ''} aria-label="Payée"></td><td><button type="button" class="lien" data-suppr-dep="${d.id}" aria-label="Supprimer">×</button></td></tr>`).join('') || '<tr><td colspan="8">Aucune dépense ce mois-ci.</td></tr>'}</tbody><tfoot><tr><th colspan="3">Total</th><th>${eur(B.dep.reduce((t, d) => t + d.ht, 0))}</th><th></th><th>${eur(B.dep.reduce((t, d) => t + ttc(d), 0))}</th><th colspan="2"></th></tr></tfoot></table></div></section>`; };

  const brancherCompta = () => {
    $('#g-mois').onchange = e => { G.moisC = e.target.value; rendre(); };
    const dep = id => G.d.depenses.find(d => d.id === id);
    $$('[data-payer]').forEach(b => { b.onclick = A().action(async () => { dep(b.dataset.payer).paye = true; await sauver('depenses'); rendre(); }); });
    $$('[data-paye]').forEach(c => { c.onchange = A().action(async () => { dep(c.dataset.paye).paye = c.checked; await sauver('depenses'); rendre(); }); });
    $$('[data-suppr-dep]').forEach(b => { b.onclick = A().action(async () => { if (!confirm('Supprimer cette dépense ?')) return; G.d.depenses = G.d.depenses.filter(d => d.id !== b.dataset.supprDep); await sauver('depenses'); rendre(); }); });
    $('#g-dep-f').onsubmit = A().action(async e => { e.preventDefault(); const f = e.target; G.d.depenses.push({ id: uid('dep'), date: f.date.value, cat: f.cat.value, libelle: f.libelle.value.trim(), fournisseur: f.fournisseur.value.trim(), ht: Math.round(Number(f.ht.value) * 100) / 100, tva: Number(f.tva.value), paye: f.paye.checked, echeance: f.echeance.value }); await sauver('depenses'); rendre(); });
    $('#g-export').onclick = () => { const B = bilanMois(G.moisC), n = x => x.toFixed(2).replace('.', ',');
      csv(`compta-${G.moisC}.csv`, [['Date', 'Journal', 'Catégorie', 'Libellé', 'Tiers', 'HT', 'TVA', 'TTC', 'Payé'],
        ['', 'Ventes', 'Chiffre d’affaires', `Ventes ${nomMois(G.moisC)}${B.v.demo ? ' (démonstration)' : ''}`, '', n(B.v.ht), n(B.v.tva), n(B.v.ttc), ''],
        ...B.dep.map(d => [fr(d.date), 'Achats', CATS[d.cat], d.libelle, d.fournisseur, n(d.ht), n(d.ht * d.tva / 100), n(d.ht * (1 + d.tva / 100)), d.paye ? 'oui' : 'non']),
        ...(B.salEstime ? B.paie.l.map(x => ['', 'Paie (estimation)', 'Salaires', `${x.e.nom}, ${nb(x.h, 1)} h`, '', n(x.brut + x.charges), '0', n(x.brut + x.charges), '']) : [])]); };
    $('#g-print').onclick = () => print();
  };

  /* ── render ── */
  let vueC = 'pilotage';
  const rendre = () => {
    const [titre, html, apres] = vueC === 'stock' ? (() => { const [h, P, pr] = stock(); return ['Stock', h, () => brancherStock(P, pr)]; })() : vueC === 'equipe' ? ['Équipe', equipe(), brancherEquipe] : vueC === 'compta' ? ['Comptabilité', compta(), brancherCompta] : ['Pilotage', pilotage(), () => {}];
    const y = scrollY; $('#g-corps').innerHTML = html; document.title = titre + ' | Admin MamaBoon';
    if ($('#g-vider')) $('#g-vider').onclick = A().action(viderDemo);
    $$('[data-aller]').forEach(b => { b.onclick = () => { const o = b.dataset.aller; const nav = $(`[data-o="${o}"]`); if (nav) nav.click(); }; });
    apres(); scrollTo(0, y);
  };
  window.mbGestion = vue => A().action(async () => {
    vueC = vue; A().cadre('<div id="g-corps"><p>Chargement…</p></div>'); $('main').classList.add('large');
    if (!G.d || !G.ventes) await charger();
    rendre();
  })();
  window.mbGestionRecharger = () => { G.d = null; };
})();
