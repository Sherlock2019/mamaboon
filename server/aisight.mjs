/* AIsight (owner, 31 Dec 2026: « add a AISIGHT section with all marketing and customer insights, all the marketing kpi and AI recommendation »).
   Everything is worked out from what the shop already has: orders (site, kiosk, counter, imported tickets), member accounts, reviews, e-mails sent, visits of the site.
   - a figure is always shown with the figure of the period before, never invented: null = not enough data, and the page says what is missing
   - each recommendation gives the figures behind it, what to do, how to check that it worked, and the tab to open
   - the AI, when a key is saved in « Ventes », receives these totals only: never a name, an e-mail or a phone number
   Money spent on advertising is typed by the owner per month (s.aisight.depenses), it is not known otherwise. */
const JOUR = 864e5, MIN = 20;
export const CANAUX_PUB = ['google', 'instagram', 'facebook', 'tiktok', 'papier', 'autre'];
const NJ = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], eur = c => (Math.round(c) / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const pc = (a, b) => b ? Math.round(1000 * a / b) / 10 : null, plusJ = (j, n) => new Date(Date.parse(j + 'T12:00:00Z') + n * JOUR).toISOString().slice(0, 10);

export function creerAisight({ Err, CLUB, visites, avis, membres, campagnes, enquetes, reglages, sauver, carte = () => [], FORMULES = [], maintenant = () => Date.now() }) {
  const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
  const quand = d => { const p = Object.fromEntries(FMT.formatToParts(new Date(d)).map(x => [x.type, x.value])); return { j: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour) }; };
  const depenses = () => reglages().aisight?.depenses || {};

  function tableau({ jours = 30, b = '' } = {}) {
    if (![7, 30, 90].includes(jours)) throw new Err(400, 'Période : 7, 30 ou 90 jours.');
    const t0 = maintenant(), auj = quand(t0).j, de = plusJ(auj, 1 - jours), avantA = plusJ(de, -1), avantDe = plusJ(de, -jours), cle = CLUB.cleClient();
    const V = CLUB.ventes().filter(v => !b || v.b === b).map(v => ({ ...v, ...quand(v.d), k: v.o ? cle(v.o) : '' })).filter(v => v.j <= auj), P = V.filter(v => v.j >= de), Q = V.filter(v => v.j >= avantDe && v.j <= avantA);
    /* customers: each one's orders, oldest first */
    const K = new Map(); for (const v of [...V].sort((x, y) => String(x.d).localeCompare(String(y.d)))) if (v.k) (K.get(v.k) || K.set(v.k, []).get(v.k)).push(v);
    const a = (v, r) => v.lignes.some(l => String(l.id || '').startsWith(r + '-')), repas = L => L.filter(v => v.repas > 0);
    const mesurer = (L, d0) => { const ca = L.reduce((t, v) => t + v.cents, 0), n = L.length, ks = [...new Set(L.map(v => v.k).filter(Boolean))], nouveaux = ks.filter(k => K.get(k)[0].j >= d0), R = repas(L);
      return { ca, commandes: n, panier: n ? Math.round(ca / n) : null, clients: ks.length, nouveaux: nouveaux.length, revenus: ks.length - nouveaux.length, partRevenus: pc(ks.length - nouveaux.length, ks.length), identifiees: pc(L.filter(v => v.k).length, n), repas: R.length, boisson: pc(R.filter(v => a(v, 'boissons')).length, R.length), dessert: pc(R.filter(v => a(v, 'desserts')).length, R.length) }; };
    const M = mesurer(P, de), A = mesurer(Q, avantDe);

    /* came back within 30 days of the first order; only people who have had these 30 days */
    const age = v => Math.floor((t0 - Date.parse(v.d)) / JOUR), cohorte = [...K.values()].filter(l => age(l[0]) >= 30 && age(l[0]) <= 180), revenus30 = cohorte.filter(l => l[1] && Date.parse(l[1].d) - Date.parse(l[0].d) <= 30 * JOUR).length;
    const an = [...K.values()].map(l => l.filter(v => age(v) <= 365)).filter(l => l.length), valeur = an.length ? Math.round(an.reduce((t, l) => t + l.reduce((s, v) => s + v.cents, 0), 0) / an.length) : null, frequence = an.length ? Math.round(10 * an.reduce((t, l) => t + l.length, 0) / an.length) / 10 : null;

    /* every known customer is in one group, and only one */
    const G = { champions: [], fideles: [], nouveaux: [], reveiller: [], unefois: [], perdus: [] };
    for (const l of K.values()) { const d = age(l.at(-1)), n90 = l.filter(v => age(v) <= 90).length; G[d > 90 ? 'perdus' : d > 30 ? l.length > 1 ? 'reveiller' : 'unefois' : n90 >= 5 ? 'champions' : l.length > 1 ? 'fideles' : 'nouveaux'].push(l); }
    const groupes = Object.entries(G).map(([id, L]) => ({ id, n: L.length, ca: L.reduce((t, l) => t + l.reduce((s, v) => s + v.cents, 0), 0) }));

    /* when they order: average per weekday, over the days of the last 8 weeks that had sales */
    const d8 = plusJ(auj, -56), H = V.filter(v => v.j >= d8 && v.j < auj), grille = Array.from({ length: 7 }, () => Array(24).fill(0)), dates = Array.from({ length: 7 }, () => new Set()), jw = j => (new Date(j + 'T12:00:00Z').getUTCDay() + 6) % 7;
    for (const v of H) { const w = jw(v.j); grille[w][v.h]++; dates[w].add(v.j); } const parJour = grille.map((g, i) => dates[i].size ? Math.round(10 * g.reduce((x, y) => x + y, 0) / dates[i].size) / 10 : null);

    /* dishes: rising, falling, bought together */
    const plats = L => { const o = {}; for (const v of L) for (const l of v.lignes) { const x = (o[l.nom || l.id] ||= { nom: l.nom || l.id, q: 0, ca: 0 }); x.q += l.q; x.ca += l.cents; } return o; }, D1 = plats(P), D0 = plats(Q);
    const mouvements = Object.keys({ ...D1, ...D0 }).map(n => ({ nom: n, q: D1[n]?.q || 0, avant: D0[n]?.q || 0 })).filter(x => Math.max(x.q, x.avant) >= 10).map(x => ({ ...x, ecart: x.q - x.avant })).sort((x, y) => y.ecart - x.ecart);
    const D90 = V.filter(v => v.j >= plusJ(auj, -90) && v.lignes.length && v.lignes.length < 20), seul = {}, paire = {}; for (const v of D90) { const s = [...new Set(v.lignes.map(l => l.nom || l.id))].sort(); s.forEach((x, i) => { seul[x] = (seul[x] || 0) + 1; for (const y of s.slice(i + 1)) { const c = JSON.stringify([x, y]); paire[c] = (paire[c] || 0) + 1; } }); }
    const paires = Object.entries(paire).filter(([, n]) => n >= 5).map(([c, n]) => { const [x, y] = JSON.parse(c); return { a: x, b: y, n, force: Math.round(10 * n * D90.length / (seul[x] * seul[y])) / 10 }; }).filter(x => x.force >= 1.2).sort((x, y) => y.n - x.n || y.force - x.force).slice(0, 6);

    /* the site: visits belong to the site, not to a shop, so these figures never follow the shop filter */
    const S = visites(jours), S2 = visites(jours * 2), vAvant = Math.max(0, S2.visites - S.visites), enLigne = (d0, d1) => CLUB.ventes().filter(v => v.canal === 'site').filter(v => { const j = quand(v.d).j; return j >= d0 && j <= d1; }).length, e1 = enLigne(de, auj), e0 = enLigne(avantDe, avantA);
    const site = { visites: S.visites, visitesAvant: vAvant, commandes: e1, conversion: pc(e1, S.visites), conversionAvant: pc(e0, vAvant), rebond: S.visites ? Math.round(S.rebond * 100) : null, duree: Math.round((S.dureeMoy || 0)), sources: S.sources.slice(0, 8), appareils: S.appareils };

    const N = avis().filter(x => (!b || x.boutique === b) && x.note), n1 = N.filter(x => quand(x.le).j >= de), n0 = N.filter(x => { const j = quand(x.le).j; return j >= avantDe && j <= avantA; }), moy = l => l.length ? Math.round(10 * l.reduce((t, x) => t + x.note, 0) / l.length) / 10 : null;
    const notes = { n: n1.length, moyenne: moy(n1), avant: moy(n0), rappeler: N.filter(x => x.rappel2 === 'a_faire').length, enquetes: enquetes() }, C = membres(), club = { membres: C.length, nouveaux: C.filter(c => c.creeLe && quand(c.creeLe).j >= de).length, accord: C.filter(c => c.newsletter === true).length }, camp = campagnes();

    /* advertising, by calendar month */
    const mois = [auj.slice(0, 7), plusJ(auj.slice(0, 7) + '-01', -1).slice(0, 7)].map(m => { const d = depenses()[m] || {}, total = CANAUX_PUB.reduce((t, k) => t + (d[k] || 0), 0), nv = [...K.values()].filter(l => l[0].j.startsWith(m)); const ca = nv.reduce((t, l) => t + l.filter(v => v.j.startsWith(m)).reduce((s, v) => s + v.cents, 0), 0); return { mois: m, depenses: d, total, nouveaux: nv.length, parClient: total && nv.length ? Math.round(total / nv.length) : null, ca, parEuro: total ? Math.round(100 * ca / total) / 100 : null }; });

    const T = { periode: { de, a: auj, jours, b, avantDe, avantA }, kpi: M, avant: A, retour30: { n: cohorte.length, revenus: revenus30, taux: cohorte.length >= 10 ? pc(revenus30, cohorte.length) : null }, valeur, frequence, groupes, quand: { grille, parJour, semaines: 8, commandes: H.length }, canaux: Object.entries(P.reduce((o, v) => { const x = (o[v.canal] ||= { n: 0, ca: 0 }); x.n++; x.ca += v.cents; return o; }, {})).map(([id, x]) => ({ id, ...x })).sort((x, y) => y.ca - x.ca), hausse: mouvements.filter(x => x.ecart > 0).slice(0, 5), baisse: mouvements.filter(x => x.ecart < 0).slice(-5).reverse(), paires, site, avis: notes, club, campagnes: camp, pub: mois };
    return { ...T, conseils: conseils(T, { P, G }), manque: manque(T) };
  }

  /** What the data says to do, the most useful first. No rule speaks on fewer than 20 orders, or on fewer than the number written in it. */
  function conseils(T, { P, G }) {
    const L = [], M = T.kpi, A = T.avant, dire = (id, poids, titre, constat, faire, mesure, aller) => L.push({ id, poids, titre, constat, faire, mesure, aller });
    if (T.avis.rappeler) dire('rappeler', 100, `Rappeler ${T.avis.rappeler} client(s) mécontent(s)`, `${T.avis.rappeler} note(s) de 1 ou 2 attendent encore un appel.`, 'Appelez aujourd’hui, puis notez « Client rappelé » dans Avis clients.', 'Le client recommande dans les 30 jours.', 'avis');
    const rev = G.reveiller; if (rev.length >= 3) { const ca = rev.reduce((t, l) => t + l.reduce((s, v) => s + v.cents, 0), 0), on = T.campagnes?.regles?.relance?.actif; dire('reveiller', 90, `Faire revenir ${rev.length} habitués`, `${rev.length} clients venus au moins deux fois n’ont rien commandé depuis plus de 30 jours. Ils ont déjà dépensé ${eur(ca)} chez vous.`, on ? 'L’e-mail « Offre de retour » part tout seul à ceux qui l’acceptent. Appelez les meilleurs des autres.' : 'Activez l’e-mail « Offre de retour » dans MamaBoon Club.', 'Combien recommandent dans les 14 jours après l’e-mail.', 'club'); }
    if (T.retour30.n >= MIN && T.retour30.taux < 25) dire('deuxieme', 85, 'Donner une raison de venir une deuxième fois', `${T.retour30.revenus} nouveaux clients sur ${T.retour30.n} sont revenus dans les 30 jours (${T.retour30.taux} %).`, 'À la première commande, proposez la carte MamaBoon Club : les points donnent une récompense à la visite suivante.', 'La part de clients revenus en 30 jours doit monter le mois suivant.', 'club');
    if (M.commandes >= MIN && A.commandes >= MIN && M.panier < A.panier * 0.9) dire('panier', 80, 'Le panier moyen baisse', `${eur(M.panier)} contre ${eur(A.panier)} sur la période d’avant.`, 'Vérifiez l’ordre des suggestions et mettez un menu complet en premier.', 'Le panier moyen de la prochaine période.', 'tarifs');
    for (const [k, nom, cible, p] of [['boisson', 'boisson', 40, 75], ['dessert', 'dessert', 20, 60]]) if (M.repas >= MIN && M[k] < cible) { const L2 = P.flatMap(v => v.lignes.filter(l => String(l.id || '').startsWith(k === 'boisson' ? 'boissons-' : 'desserts-'))), q = L2.reduce((t, l) => t + l.q, 0), px = q ? L2.reduce((t, l) => t + l.cents, 0) / q : 0, plus = Math.round((cible - M[k]) / 100 * M.repas); dire(k, p, `Proposer plus souvent un${k === 'boisson' ? 'e' : ''} ${nom}`, `${String(M[k]).replace('.', ',')} % des repas partent avec un${k === 'boisson' ? 'e' : ''} ${nom}.${px ? ` Arriver à ${cible} % ferait environ ${eur(plus * px)} de plus sur la même période (estimation : ${plus} ventes à ${eur(px)}).` : ''}`, `La caisse demande « Un${k === 'boisson' ? 'e' : ''} ${nom} avec ? » à chaque repas, et le site suggère les plus rentables.`, `La part de repas avec ${nom}, la semaine prochaine.`, 'tarifs'); }
    const S = T.site; if (S.visites >= 200 && S.conversion !== null && S.conversion < 2) dire('conversion', 78, 'Beaucoup de visites, peu de commandes', `${S.commandes} commandes pour ${S.visites} visites, soit ${String(S.conversion).replace('.', ',')} %.`, 'Ouvrez les Statistiques du site et regardez à quelle page les visiteurs partent. Vérifiez les horaires et les plats épuisés.', 'La part de visites qui commandent, sur 7 jours.', 'site');
    if (S.visites >= 100 && S.rebond > 65) dire('rebond', 50, 'Les visiteurs partent dès la première page', `${S.rebond} % des visites s’arrêtent à une seule page.`, 'Mettez les meilleurs plats et le bouton de commande tout en haut, puis comparez dans Boon OS Factory.', 'La part de visites d’une seule page.', 'usine');
    { const p = T.quand.parJour.map((n, i) => ({ n, i })).filter(x => x.n !== null), moy = p.reduce((t, x) => t + x.n, 0) / (p.length || 1), bas = [...p].sort((x, y) => x.n - y.n)[0]; if (T.quand.commandes >= 60 && p.length >= 3 && bas.n < moy * 0.7) dire('creux', 65, `Remplir le ${NJ[bas.i]}`, `Le ${NJ[bas.i]} fait ${String(bas.n).replace('.', ',')} commandes, contre ${String(Math.round(moy * 10) / 10).replace('.', ',')} pour un jour moyen (8 dernières semaines).`, `Placez une offre ou un plat du jour réservé au ${NJ[bas.i]}, et annoncez-le la veille.`, `Le nombre de commandes des quatre prochains ${NJ[bas.i]}s.`, 'v2'); }
    if (M.commandes >= MIN && M.identifiees < 50) dire('identifier', 70, 'Savoir qui sont vos clients', `${String(M.identifiees).replace('.', ',')} % des commandes ont un client reconnu. Les autres ne peuvent pas être relancés.`, 'À la caisse, demandez la carte MamaBoon Club ou le téléphone avant d’encaisser.', 'La part de commandes avec un client reconnu.', 'club');
    if (T.club.membres >= 10 && T.club.accord / T.club.membres < 0.5) dire('accord', 45, 'Avoir l’accord de plus de membres pour écrire', `${T.club.accord} membres sur ${T.club.membres} acceptent vos e-mails.`, 'Expliquez le cadeau d’anniversaire à l’inscription. N’écrivez jamais à ceux qui n’ont pas dit oui.', 'La part de membres qui acceptent.', 'inscrits');
    if (T.avis.n >= 5 && T.avis.moyenne < 4) dire('note', 88, 'La note des clients est basse', `${String(T.avis.moyenne).replace('.', ',')} sur 5, pour ${T.avis.n} avis.`, 'Lisez les messages des notes de 1 à 3 et corrigez la cause qui revient le plus.', 'La note moyenne du mois prochain.', 'avis');
    if (T.paires[0]) { const x = T.paires[0]; dire('ensemble', 55, `Vendre ensemble ${x.a} et ${x.b}`, `Ils partent dans la même commande ${x.n} fois en 90 jours, ${String(x.force).replace('.', ',')} fois plus que par hasard.`, 'Faites-en un menu, ou placez-les côte à côte sur la carte.', 'Le nombre de commandes avec les deux.', 'croisiere'); }
    { const x = T.baisse[0]; if (x && x.avant >= 15 && x.q <= x.avant * 0.7) dire('plat', 58, `${x.nom} se vend moins`, `${x.q} vendus, contre ${x.avant} sur la période d’avant.`, 'Vérifiez s’il a été épuisé, si son prix a changé, puis sa photo et sa place sur la carte.', 'Ses ventes de la prochaine période.', 'fiches'); }
    { const x = T.pub[0]; if (x.total && x.nouveaux >= 5 && x.parEuro < 1) dire('pub', 72, 'La publicité coûte plus qu’elle ne rapporte ce mois-ci', `${eur(x.total)} dépensés, ${eur(x.ca)} de ventes aux nouveaux clients du mois.`, 'Arrêtez le canal le plus cher une semaine et comparez le nombre de nouveaux clients.', 'Le coût par nouveau client.', 'aisight'); }
    return L.sort((x, y) => y.poids - x.poids); }

  const manque = T => [T.kpi.commandes < MIN && `Il faut au moins ${MIN} commandes sur la période pour des conseils sûrs. Il y en a ${T.kpi.commandes}.`, !T.site.visites && 'Aucune visite du site sur la période.', T.retour30.taux === null && 'Le taux de retour demande 10 clients dont la première commande a plus de 30 jours.', !T.avis.n && 'Aucune note client sur la période.', !T.pub[0].total && 'Dépenses de publicité du mois non saisies : le coût par nouveau client reste vide.', T.quand.commandes < 60 && 'Les jours creux demandent 60 commandes sur 8 semaines.'].filter(Boolean);

  /** Best and worst sellers of one day, one week (Monday to Sunday) or one calendar month (owner, 31 Dec 2026: « top 10 products, top 10 menus, top 5 business menus, same for bottom 5 »).
     - a running week or month is compared with the same number of days of the one before
     - a menu = Petit midi, or a dish and a water in the same order (same rule as « Ventes »); a business menu = team menus and the lunch formulas of the Menu Business page
     - a team menu counts once, as a menu: its dishes are not added to the dishes
     - the bottom list starts from what is ON SALE, so a dish that sold nothing is in it; what is in the top list is never in the bottom one */
  const PAR = ['jour', 'semaine', 'mois', 'r1', 'r3', 'r7', 'r30', 'r365'] /* r = the last n days, for the Stock page */, sansAccent = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  function meilleures({ par = 'mois', recul = 0, b = '' } = {}) {
    if (!PAR.includes(par)) throw new Err(400, 'Choisissez jour, semaine ou mois.'); if (!Number.isInteger(recul) || recul < 0 || recul > 60) throw new Err(400, 'Période trop ancienne.');
    const auj = quand(maintenant()).j, sem = j => (new Date(j + 'T12:00:00Z').getUTCDay() + 6) % 7, min = (x, y) => x < y ? x : y, long = (d, a) => Math.round((Date.parse(a) - Date.parse(d)) / JOUR) + 1;
    const mois = n => { const [y, m] = auj.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 - n, 1)), f = new Date(Date.UTC(y, m - n, 0)); return [d.toISOString().slice(0, 10), f.toISOString().slice(0, 10)]; };
    const bornes = n => par[0] === 'r' ? (t => [plusJ(auj, 1 - t * (n + 1)), plusJ(auj, -t * n)])(+par.slice(1)) : par === 'jour' ? [plusJ(auj, -n), plusJ(auj, -n)] : par === 'semaine' ? (l => [l, plusJ(l, 6)])(plusJ(auj, -sem(auj) - 7 * n)) : mois(n);
    const [de, fin] = bornes(recul), a = min(fin, auj), [avantDe, avantFin] = bornes(recul + 1), avantA = fin > auj ? min(avantFin, plusJ(avantDe, long(de, a) - 1)) : avantFin;
    const V = CLUB.ventes().filter(v => !b || v.b === b).map(v => ({ ...v, ...quand(v.d) })).filter(v => v.j <= auj), P = V.filter(v => v.j >= de && v.j <= a), Q = V.filter(v => v.j >= avantDe && v.j <= avantA);

    const C = carte(b), parId = new Map(C.map(p => [p.id, p])), parNom = new Map(C.map(p => [sansAccent(p.nom), p])), F = FORMULES.filter(f => !f.id).flatMap(f => f.choix.map(c => ({ id: 'midi-' + c.ids[0], nom: `${f.nom} ${c.court}`, plat: c.ids[0], eau: c.ids[1] })));
    const famille = p => ['boons', 'banhmi', 'coms', 'boissons'].includes(p?.sous) ? p.sous : ['entrees', 'desserts'].includes(p?.sous) ? 'ed' : 'autre', court = n => String(n).replace(/, menu équipe$/, '');
    /* one line of an order: which list, under which key and name */
    const ranger = l => { let id = String(l.id || ''); const n = sansAccent(l.nom); if (!id && parNom.has(n)) id = parNom.get(n).id;
      if (/^e[bed]-/.test(id)) id = id.slice(3); if (id === 'menu-mango') id = 'desserts-1';
      if (/^ef-/.test(id)) { const nom = String(l.nom).split(' : ')[0]; return { type: 'business', id: 'ef-' + sansAccent(nom), nom, photo: '' }; }
      if (/^eq-/.test(id) || (!id && /menu equipe/.test(n))) return { type: 'business', id: id || n, nom: court(l.nom || id), photo: parId.get(id)?.photo };
      if (/^menu-/.test(id) || (!id && /^(petit midi|menu banh bao|midi |formule)/.test(n))) return { type: 'menus', id: id || n, nom: l.nom || id, photo: parId.get(id)?.photo };
      const p = parId.get(id); return { type: 'produits', id: id || n, nom: p?.nom || l.nom || id, photo: p?.photo, fam: famille(p || { sous: id.split('-')[0] }) }; };
    const compter = L => { const T = { produits: new Map(), menus: new Map(), business: new Map() }, fam = {}; let portions = 0;
      const plus = (r, q, cents, d) => { const m = T[r.type], x = m.get(r.id) || m.set(r.id, { id: r.id, nom: r.nom, photo: r.photo || '', q: 0, ca: 0, dernier: '' }).get(r.id); x.q += q; x.ca += cents; if (d > x.dernier) x.dernier = d; };
      for (const v of L) { for (const l of v.lignes) { const r = ranger(l), q = l.q || 0; plus(r, q, l.cents || 0, v.j); portions += q; const f = r.type === 'business' ? 'business' : r.type === 'menus' ? 'autre' : r.fam, y = (fam[f] ||= { q: 0, ca: 0 }); y.q += q; y.ca += l.cents || 0; }
        const lot = id => v.lignes.filter(l => l.id === id), nb = id => lot(id).reduce((t, l) => t + l.q, 0), px = id => { const l = lot(id)[0]; return l?.q ? l.cents / l.q : 0; }; const eau = {};
        for (const f of F) { eau[f.eau] ??= nb(f.eau); const n = Math.min(nb(f.plat), eau[f.eau]); if (n > 0) { eau[f.eau] -= n; plus({ type: 'menus', id: f.id, nom: f.nom, photo: parId.get(f.plat)?.photo }, n, Math.round(n * (px(f.plat) + px(f.eau))), v.j); } } }
      return { ...T, fam, portions, ca: L.reduce((t, v) => t + v.cents, 0), commandes: L.length }; };
    const M = compter(P), A = compter(Q), H = compter(V);

    /* on sale today, list by list */
    const vente = { produits: C.filter(p => !/^(e[a-z]|menu)-/.test(p.id)), menus: [...C.filter(p => p.id === 'menu-banhbao'), ...F.filter(f => parId.has(f.plat) && parId.has(f.eau)).map(f => ({ ...f, photo: parId.get(f.plat).photo }))], business: [...C.filter(p => /^eq-/.test(p.id)).map(p => ({ ...p, nom: court(p.nom) })), ...new Map(C.filter(p => /^ef-/.test(p.id)).map(p => { const r = ranger(p); return [r.id, r]; })).values()] };
    const liste = (k, h) => { const tri = (x, y) => y.q - x.q || y.ca - x.ca || x.nom.localeCompare(y.nom, 'fr'), vu = x => ({ id: x.id, nom: x.nom, photo: x.photo || '', q: x.q, ca: x.ca, avant: A[k].get(x.id)?.q || 0, dernier: H[k].get(x.id)?.dernier || '' }), L = [...M[k].values()].filter(x => x.q > 0).sort(tri), haut = L.slice(0, h), pris = new Set(haut.map(x => x.id));
      const reste = vente[k].filter(p => !pris.has(p.id)).map(p => M[k].get(p.id) || { id: p.id, nom: p.nom, photo: p.photo, q: 0, ca: 0 }).sort((x, y) => x.q - y.q || (H[k].get(x.id)?.dernier || '').localeCompare(H[k].get(y.id)?.dernier || '') || x.nom.localeCompare(y.nom, 'fr'));
      return { haut: haut.map(vu), bas: reste.slice(0, par[0] === 'r' ? 10 : 5).map(vu), vendus: L.length, enVente: vente[k].length, sans: vente[k].filter(p => !(M[k].get(p.id)?.q > 0)).map(p => p.nom).sort((x, y) => x.localeCompare(y, 'fr')) }; };
    /* the curve: by hour for a day, by day otherwise; a day still to come is null, not zero */
    const pt = L => ({ ca: L.reduce((t, v) => t + v.cents, 0), n: L.length }), courbe = par === 'jour' ? Array.from({ length: 24 }, (_, h) => ({ h, ...pt(P.filter(v => v.h === h)) })) : Array.from({ length: long(de, fin) }, (_, i) => { const j = plusJ(de, i); return j > auj ? { j, ca: null, n: null } : { j, ...pt(P.filter(v => v.j === j)) }; });
    const canaux = Object.entries(P.reduce((o, v) => { const x = (o[v.canal] ||= { q: 0, ca: 0 }); x.q++; x.ca += v.cents; return o; }, {})).map(([id, x]) => ({ id, ...x })).sort((x, y) => y.ca - x.ca);
    const chiffres = x => ({ ca: x.ca, commandes: x.commandes, portions: x.portions, panier: x.commandes ? Math.round(x.ca / x.commandes) : null });
    return { par, recul, b, de, a, fin, avantDe, avantA, encours: fin > auj || (par === 'jour' && recul === 0), total: chiffres(M), avant: chiffres(A), courbe, familles: Object.entries(M.fam).map(([id, x]) => ({ id, ...x })), canaux, produits: liste('produits', 10), menus: liste('menus', 10), business: liste('business', par[0] === 'r' ? 10 : 5) };
  }

  function reglerPub(b) {
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(b?.mois || '')) throw new Err(400, 'Mois invalide.'); const d = {};
    for (const k of CANAUX_PUB) { const v = b.depenses?.[k]; if (v === undefined || v === null) continue; if (typeof v !== 'number' || !(v >= 0 && v <= 100000)) throw new Err(400, 'Dépense : un montant entre 0 et 100 000 €.'); if (v) d[k] = Math.round(v * 100); }
    sauver(x => { x.aisight ||= {}; x.aisight.depenses = { ...(x.aisight.depenses || {}), [b.mois]: d }; for (const m of Object.keys(x.aisight.depenses).sort().slice(0, -24)) delete x.aisight.depenses[m]; }); return d; }

  /** For the AI: totals only. Nobody can be recognised in it. */
  const resume = T => JSON.stringify({ periode: T.periode, indicateurs: T.kpi, periodePrecedente: T.avant, unite: 'montants en centimes d’euro', retourEn30Jours: T.retour30, valeurClientSur12Mois: T.valeur, groupesDeClients: T.groupes, commandesParJourDeSemaine: T.quand.parJour, canaux: T.canaux, platsEnHausse: T.hausse, platsEnBaisse: T.baisse, achetesEnsemble: T.paires, site: T.site, avis: { nombre: T.avis.n, moyenne: T.avis.moyenne }, club: T.club, publicite: T.pub, conseilsDesRegles: T.conseils.map(c => c.titre), donneesManquantes: T.manque });
  return { tableau, meilleures, reglerPub, resume };
}
export const AISIGHT_SYS = 'Tu es le conseiller marketing de MamaBoon, traiteur vietnamien avec deux boutiques, Sophia Antipolis et Antibes. Réponds en français simple, phrases courtes. Utilise uniquement les chiffres fournis et cite-les. Donne au plus 5 actions, la plus rentable d’abord ; pour chacune : le constat chiffré, l’action concrète, la mesure du résultat. Si les données sont trop faibles, dis-le et dis quoi collecter, n’invente aucun chiffre. Ne propose jamais de remise d’équipe ni d’écrire à des clients qui n’ont pas donné leur accord. Pas de tableau, pas de titre.';
