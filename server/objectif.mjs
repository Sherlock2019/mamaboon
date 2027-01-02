/* Boon Objectif (owner, 2 Jan 2027: « create a Boon-objectif section that works for goals, KPI, using reverse engineering … keep it simple »).
   From the goal (net profit per year, at a date) back to what to do this week. Rules only, no AI.
   Every figure is the owner's: euros, without VAT, per month. A missing figure is null and is said to be missing; nothing is ever guessed in its place.
   Kept in its own private file (objectif.json), never in the settings nor in this code: debts and wages are nobody else's business. */
const CHARGES = ['loyer', 'salaires', 'matieres', 'energie', 'autres'], CHAMPS = ['ca', 'jours', 'panier', ...CHARGES];
export const NOMS = { ca: 'ventes', jours: 'jours ouverts', panier: 'panier moyen', loyer: 'loyer', salaires: 'salaires', matieres: 'matières premières', energie: 'énergie', autres: 'autres charges' };
const DETTES = ['', 'banque', 'fournisseurs', 'etat', 'proches', 'plusieurs'], ETATS = ['', 'encours', 'fait'];
/* usual marks of the trade, shown as such on the page: [green up to, orange up to], in % of the sales */
export const REPERES = { loyer: [10, 15], matieres: [30, 33], salaires: [35, 40] };
const MODELE = ['boutiques', 'partenaires', 'market'];
const vu = x => x !== null && x !== undefined, r0 = Math.round, r1 = x => Math.round(x * 10) / 10;
const eu = x => r0(x).toLocaleString('fr-FR') + ' €', nb = x => r1(x).toLocaleString('fr-FR'), pc = x => nb(x) + ' %';

const vide = boutiques => ({ but: { net: null, fin: '', taux: 25 }, caisse: null, dette: { total: null, echue: null, parMois: null, type: '', mois: 24 },
  boutiques: Object.fromEntries(boutiques.map(b => [b, Object.fromEntries(CHAMPS.map(c => [c, null]))])), modele: Object.fromEntries(MODELE.map(k => [k, { n: null, net: null }])), quitter: { b: '', remplacement: null, sortie: null }, plan: {}, suivi: {} });

/** one shop: what can be said with the figures given, null for the rest */
export function boutique(x) {
  const ca = x.ca > 0 ? x.ca : null, part = k => ca && vu(x[k]) ? r1(100 * x[k] / ca) : null, manque = CHAMPS.filter(c => !vu(x[c]) || (['ca', 'jours', 'panier'].includes(c) && !(x[c] > 0)));
  const caJour = ca && x.jours > 0 ? ca / x.jours : null, cmdJour = caJour && x.panier > 0 ? caJour / x.panier : null;
  const fixes = ['loyer', 'salaires', 'energie', 'autres'].every(k => vu(x[k])) ? x.loyer + x.salaires + x.energie + x.autres : null;
  const marge = ca && vu(x.matieres) ? 1 - x.matieres / ca : null, resultat = ca && fixes !== null && vu(x.matieres) ? ca - x.matieres - fixes : null;
  const seuilJour = fixes !== null && marge > 0 && x.jours > 0 ? fixes / marge / x.jours : null;
  const plusCmd = seuilJour !== null && cmdJour !== null ? Math.max(0, Math.ceil((seuilJour - caJour) / x.panier - 1e-9)) : null;
  return { manque, caJour, cmdJour, fixes, marge, resultat, seuilJour, plusCmd, loyer: part('loyer'), matieres: part('matieres'), salaires: part('salaires'), caLoyerJour: x.loyer > 0 && x.jours > 0 ? 100 * x.loyer / REPERES.loyer[0] / x.jours : null };
}
const couleur = (k, v) => v === null ? 'vide' : v <= REPERES[k][0] ? 'ok' : v <= REPERES[k][1] ? 'orange' : 'rouge';

/** years between today and the goal: an equal part each year, the last year makes the jump (4 years: 20, 40, 60, 100 %) */
export function jalons(net, fin, auj) {
  if (!(net > 0) || !/^\d{4}-\d{2}$/.test(fin) || fin <= auj.slice(0, 7)) return []; const [a, m] = fin.split('-').map(Number), L = []; const mini = (() => { const d = new Date(auj + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 4, 1); return d.toISOString().slice(0, 7); })();
  for (let y = a; ; y--) { const mois = `${y}-${String(m).padStart(2, '0')}`; if (y < a && mois < mini) break; L.unshift(mois); if (L.length > 15) break; }
  return L.map((mois, i) => ({ mois, net: i === L.length - 1 ? net : r0(net * (i + 1) / (L.length + 1)), dit: i === L.length - 1 ? 'Objectif atteint. L’entreprise tourne sans vous.' : i === 0 ? 'Aucune boutique ne perd d’argent. La dette baisse chaque mois.' : i === 1 ? 'Vos boutiques tournent une semaine entière sans vous.' : 'Le modèle qui gagne est copié : nouvelle boutique ou partenaires.' }));
}

export function calculer(D, { auj, boutiques, nom }) {
  const B = boutiques.map(b => ({ id: b, nom: nom(b), x: D.boutiques[b], ...boutique(D.boutiques[b]) })), net = D.but.net, taux = D.but.taux ?? 25, dt = D.dette;
  const tous = k => B.length && B.every(b => b[k] !== null) ? B.reduce((t, b) => t + b[k], 0) : null, resultat = tous('resultat'), fixes = tous('fixes'), ca = B.every(b => b.x.ca > 0) ? B.reduce((t, b) => t + b.x.ca, 0) : null;
  const avantImpot = net > 0 ? net / (1 - taux / 100) : null, netAn = resultat === null ? null : resultat > 0 ? resultat * 12 * (1 - taux / 100) : resultat * 12;
  const parMois = dt.total === 0 ? 0 : dt.parMois, reste = resultat !== null && vu(parMois) ? resultat - parMois : null;
  const G = { ca, resultat, netAn, avantImpot, avantImpotMois: avantImpot && avantImpot / 12, ecartMois: avantImpot && resultat !== null ? Math.max(0, avantImpot / 12 - resultat) : null, reste, autonomie: reste !== null && reste < 0 && vu(D.caisse) ? D.caisse / -reste : null, reserve: fixes > 0 && vu(D.caisse) ? D.caisse / fixes : null, fixes,
    caBesoin: net > 0 ? [10, 15, 20].map(m => ({ marge: m, an: net * 100 / m, mois: net * 100 / m / 12 })) : [] };

  /* the figures still to give */
  const manque = B.flatMap(b => b.manque.map(c => ({ ou: b.nom, quoi: NOMS[c] }))); if (!vu(D.caisse)) manque.push({ ou: '', quoi: 'argent en caisse' }); if (!vu(dt.total)) manque.push({ ou: '', quoi: 'dette totale' }); else if (dt.total > 0) { if (!vu(dt.echue)) manque.push({ ou: '', quoi: 'dette déjà en retard' }); if (!vu(dt.parMois)) manque.push({ ou: '', quoi: 'mensualités de la dette' }); }
  const total = B.length * CHAMPS.length + 2 + (dt.total > 0 ? 2 : 0);

  /* the plan: most urgent first */
  const P = [], plus = (id, poids, niveau, titre, pourquoi, faire, but, page = '') => P.push({ id, poids, niveau, titre, pourquoi, faire, but, page, etat: D.plan[id] || '' });
  if (dt.echue > 0 && vu(D.caisse) && dt.echue > D.caisse) plus('comptable', 100, 'rouge', 'Appelez votre expert-comptable aujourd’hui', `${eu(dt.echue)} sont déjà en retard et il y a ${eu(D.caisse)} en caisse.`, 'Demandez-lui si vous êtes en cessation des paiements. Si oui, la déclaration se fait sous 45 jours, sauf si une conciliation est demandée avant.', 'Rendez-vous pris cette semaine.');
  if (manque.length) plus('chiffres', 95, 'rouge', 'Complétez vos chiffres', manque.length === 1 ? 'Il manque 1 chiffre. Sans lui, le plan reste incomplet.' : `Il manque ${manque.length} chiffres. Sans eux, le plan reste incomplet.`, 'Ils sont sur vos relevés de banque, vos fiches de paie et vos factures fournisseurs. Votre comptable les a aussi.', 'Plus aucune case jaune.');
  if (reste !== null && reste < 0) plus('caisse', 90, 'rouge', 'Arrêtez la baisse de la caisse', G.autonomie !== null ? `La caisse perd ${eu(-reste)} par mois. À ce rythme, elle est vide dans ${nb(G.autonomie)} mois.` : `La caisse perd ${eu(-reste)} par mois.`, 'Ne signez rien de nouveau (bail, travaux, matériel). Écrivez semaine par semaine ce qui entre et ce qui sort sur 13 semaines.', 'La caisse ne baisse plus d’un mois à l’autre.', 'compta');
  for (const b of B) {
    if (b.resultat !== null && b.resultat < 0) { const ok = b.seuilJour !== null; plus('perte-' + b.id, 85, 'rouge', ok ? `${b.nom} : passer de ${eu(b.caJour)} à ${eu(b.seuilJour)} par jour` : `${b.nom} : arrêter la perte`, `Cette boutique perd ${eu(-b.resultat)} par mois.`, !ok ? 'Les matières premières coûtent plus que les ventes : vendre plus ne suffit pas. Revoyez les prix et les portions.' : b.plusCmd ? `Il faut ${b.plusCmd} commandes de plus par jour. Commencez par les entreprises autour : trois menus, précommande, livraison groupée.` : 'Cherchez des commandes régulières : entreprises autour, trois menus, précommande, livraison groupée.', 'Seuil atteint dans 90 jours. Sinon, choisissez : loyer renégocié, location-gérance ou vente.', 'entreprises'); }
    if (b.loyer !== null && b.loyer > REPERES.loyer[1]) plus('loyer-' + b.id, 75, 'rouge', `${b.nom} : le loyer est trop lourd`, `Il prend ${pc(b.loyer)} des ventes. Repère : ${REPERES.loyer[0]} % au plus.`, `Demandez une baisse écrite au bailleur : ${eu(b.x.ca * REPERES.loyer[0] / 100)} par mois irait avec vos ventes.${b.caLoyerJour ? ` Sinon, il faut ${eu(b.caLoyerJour)} de ventes par jour pour le porter.` : ''}`, 'Réponse écrite du bailleur dans 30 jours.');
    if (b.matieres !== null && b.matieres > REPERES.matieres[1]) plus('matieres-' + b.id, 65, 'orange', `${b.nom} : les matières premières coûtent trop`, `Elles prennent ${pc(b.matieres)} des ventes. Repère : ${REPERES.matieres[0]} %.`, `Calculez le coût de vos dix plats les plus vendus, puis corrigez la portion ou le prix. Au repère, vous gagnez ${eu(b.x.matieres - b.x.ca * REPERES.matieres[0] / 100)} de plus par mois.`, `${REPERES.matieres[0]} % dans 60 jours.`, 'canaux');
    if (b.salaires !== null && b.salaires > REPERES.salaires[1]) plus('salaires-' + b.id, 62, 'orange', `${b.nom} : les salaires pèsent trop`, `Ils prennent ${pc(b.salaires)} des ventes. Repère : ${REPERES.salaires[0]} %.`, 'Comparez le planning aux heures creuses avant d’embaucher. Gardez l’équipe et ajoutez des commandes, ou réduisez les heures en trop.', `${REPERES.salaires[0]} % dans 90 jours.`, 'equipe');
  }
  const F = B.filter(b => b.marge > 0 && b.x.panier > 0 && b.x.jours > 0).sort((a, z) => z.x.ca - a.x.ca)[0]; /* the shop that sells most carries the extra orders */
  if (dt.total > 0 && dt.mois > 0) { const m = dt.total / dt.mois, n = F ? Math.ceil(m / (F.x.panier * F.marge) / F.x.jours - 1e-9) : null; plus('dette', 55, 'orange', `Rembourser ${eu(dt.total)} en ${dt.mois} mois`, `C’est ${eu(m)} par mois, sans les intérêts.`, n ? `À ${F.nom}, cela fait ${n} commandes de plus par jour, une fois les pertes arrêtées. Écrivez à chaque créancier pour fixer un échéancier.` : 'Écrivez à chaque créancier pour fixer un échéancier, une fois les pertes arrêtées.', 'Échéancier signé, puis une mensualité payée chaque mois.'); }
  if (F) plus('panier', 45, 'orange', `${F.nom} : 1 € de plus par commande`, `C’est environ ${eu(F.x.ca / F.x.panier * F.marge)} de plus par mois, sans nouveau client.`, 'Proposez une boisson, un dessert ou la formule à chaque commande, à la caisse et sur le site.', `Panier moyen de ${nb(F.x.panier)} € à ${nb(F.x.panier + 1)} € dans 30 jours.`, 'croisiere');
  const cible = D.modele.boutiques.net; if (cible > 0) { const best = B.filter(b => b.resultat !== null).sort((a, z) => z.resultat - a.resultat)[0], n = best && (best.resultat > 0 ? best.resultat * 12 * (1 - taux / 100) : best.resultat * 12);
    if (best && n >= cible) plus('copier', 35, 'vert', `Copiez ${best.nom}`, `Cette boutique gagne ${eu(n)} nets par an : le modèle est prouvé.`, 'Écrivez ses recettes, son équipe et ses horaires dans un manuel, puis ouvrez la suivante ou signez un partenaire.', 'Une semaine entière sans vous, puis un dossier d’ouverture chiffré.', 'franchise');
    else plus('preuve', 40, 'orange', 'Prouvez le modèle dans une seule boutique', best ? `La meilleure est à ${eu(n)} nets par an. Il en faut ${eu(cible)}.` : `Il faut une boutique qui gagne ${eu(cible)} nets par an. On ne sait pas encore ce que gagnent les vôtres.`, 'N’ouvrez rien de nouveau avant. Mettez tout l’effort sur la boutique la plus proche du but.', `${eu(cible / (1 - taux / 100) / 12)} de résultat par mois, trois mois de suite.`); }
  if (G.reserve !== null && G.reserve < 3 && reste >= 0) plus('reserve', 30, 'orange', 'Mettez trois mois de charges de côté', `Vous avez ${nb(G.reserve)} mois de charges fixes en caisse.`, 'Virez une somme fixe chaque mois sur un compte à part, juste après les ventes.', `${eu(3 * fixes)} sur ce compte.`);
  P.sort((a, z) => z.poids - a.poids);

  /* keep a shop, or leave it */
  const q = D.quitter, Q = B.find(b => b.id === q.b), quitter = { b: q.b, resultat: Q ? Q.resultat : null, gain: null, mois: null }; if (Q && Q.resultat !== null && vu(q.remplacement)) { quitter.gain = -Q.resultat - q.remplacement; if (quitter.gain > 0 && vu(q.sortie)) quitter.mois = q.sortie / quitter.gain; }
  const M = MODELE.map(k => ({ id: k, ...D.modele[k], total: vu(D.modele[k].n) && vu(D.modele[k].net) ? D.modele[k].n * D.modele[k].net : null })), somme = M.reduce((t, m) => t + (m.total || 0), 0);
  return { groupe: G, boutiques: B.map(({ x, ...b }) => ({ ...b, couleurs: { loyer: couleur('loyer', b.loyer), matieres: couleur('matieres', b.matieres), salaires: couleur('salaires', b.salaires), resultat: b.resultat === null ? 'vide' : b.resultat >= 0 ? 'ok' : 'rouge', ca: b.caJour === null || b.seuilJour === null ? 'vide' : b.caJour >= b.seuilJour ? 'ok' : 'rouge' } })),
    manque, donnes: total - manque.length, total, jalons: jalons(net, D.but.fin, auj).map(j => ({ ...j, atteint: netAn !== null && netAn >= j.net })), plan: P, quitter, modele: { lignes: M, total: somme, ecart: net > 0 ? net - somme : null }, reperes: REPERES };
}

export function creerObjectif({ Err, lire, ecrire, boutiques, nom, ventes30, maintenant = () => Date.now() }) {
  const jour = () => new Date(maintenant()).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  /** the saved figures on top of an empty sheet: a shop opened later gets its column by itself */
  const donnees = () => { const s = lire() || {}, D = vide(boutiques()); for (const k of ['but', 'dette', 'quitter']) Object.assign(D[k], s[k]); for (const k of ['boutiques', 'modele']) for (const i of Object.keys(s[k] || {})) D[k][i] = { ...D[k][i], ...s[k][i] }; if (vu(s.caisse)) D.caisse = s.caisse; D.plan = s.plan || {}; D.suivi = s.suivi || {}; return D; };
  const calcul = D => calculer(D, { auj: jour(), boutiques: boutiques(), nom });
  const etat = () => { const D = donnees(), vues = Object.fromEntries(boutiques().map(b => { let v = null; try { v = ventes30(b); } catch { /* the page works without it */ } return [b, v && v.ca > 0 ? v : null]; })); const { suivi, ...d } = D; return { donnees: d, suivi: Object.entries(suivi).sort(([a], [b]) => a < b ? 1 : -1).slice(0, 24).map(([mois, x]) => ({ mois, ...x })), vues, calcul: calcul(D) }; };

  const nombre = (v, max, quoi, min = 0) => { if (v === null || v === '') return null; if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Err(400, `${quoi} : un nombre entre ${min} et ${max.toLocaleString('fr-FR')}.`); return Math.round(v * 100) / 100; };
  const choix = (v, L, quoi) => { if (!L.includes(v)) throw new Err(400, `${quoi} : choix inconnu.`); return v; }, objet = x => { if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Err(400, 'Rien à enregistrer.'); return Object.entries(x); }, inconnu = () => { throw new Err(400, 'Champ inconnu.'); };
  /** only the fields that changed are sent: two open screens do not erase each other */
  function noter(d) {
    const D = donnees(), B = boutiques(); if (!objet(d).length) throw new Err(400, 'Rien à enregistrer.');
    for (const [k, v] of objet(d)) {
      if (k === 'caisse') D.caisse = nombre(v, 1e8, 'Argent en caisse', -1e8);
      else if (k === 'but') for (const [c, x] of objet(v)) { if (c === 'net') D.but.net = nombre(x, 1e8, 'Bénéfice net'); else if (c === 'taux') D.but.taux = nombre(x, 60, 'Impôt') ?? 25; else if (c === 'fin') { if (x !== '' && !/^20\d{2}-(0[1-9]|1[0-2])$/.test(x)) throw new Err(400, 'Date : un mois et une année.'); D.but.fin = x; } else inconnu(); }
      else if (k === 'dette') for (const [c, x] of objet(v)) { if (c === 'type') D.dette.type = choix(x, DETTES, 'Dette'); else if (c === 'mois') D.dette.mois = nombre(x, 240, 'Durée', 1) ?? 24; else if (['total', 'echue', 'parMois'].includes(c)) D.dette[c] = nombre(x, 1e8, 'Dette'); else inconnu(); }
      else if (k === 'boutiques') for (const [b, o] of objet(v)) { if (!B.includes(b)) throw new Err(400, 'Boutique inconnue.'); for (const [c, x] of objet(o)) { if (!CHAMPS.includes(c)) inconnu(); D.boutiques[b][c] = nombre(x, c === 'jours' ? 31 : c === 'panier' ? 1000 : 1e7, `${nom(b)}, ${NOMS[c]}`); } }
      else if (k === 'modele') for (const [m, o] of objet(v)) { if (!MODELE.includes(m)) inconnu(); for (const [c, x] of objet(o)) { if (c !== 'n' && c !== 'net') inconnu(); D.modele[m][c] = nombre(x, c === 'n' ? 500 : 1e7, c === 'n' ? 'Nombre' : 'Bénéfice'); } }
      else if (k === 'quitter') for (const [c, x] of objet(v)) { if (c === 'b') D.quitter.b = choix(x, ['', ...B], 'Boutique'); else if (c === 'remplacement' || c === 'sortie') D.quitter[c] = nombre(x, 1e7, 'Coût'); else inconnu(); }
      else if (k === 'plan') for (const [id, x] of objet(v)) { if (!/^[a-z0-9-]{1,60}$/.test(id) || Object.hasOwn(Object.prototype, id)) inconnu(); if (choix(x, ETATS, 'État')) D.plan[id] = x; else delete D.plan[id]; if (Object.keys(D.plan).length > 200) throw new Err(400, 'Trop d’actions.'); }
      else inconnu();
    }
    /* one line per month, written by itself: the follow-up needs no extra action */
    const g = calcul(D).groupe; if (['but', 'boutiques', 'dette', 'caisse'].some(k => Object.hasOwn(d, k))) D.suivi[jour().slice(0, 7)] = { ca: g.ca, resultat: g.resultat === null ? null : r0(g.resultat), caisse: D.caisse, dette: D.dette.total };
    ecrire(D); return etat();
  }
  return { etat, noter };
}
