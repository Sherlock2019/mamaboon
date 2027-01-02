/* My Boon Plan, one action plan per goal (owner, 2 Jan 2027: « there should be 1 action plan per goal, so have goals be in dropdown, 1 action plan steps specific to each goal, help prioritize goal, create 20/80 goal that take 20 % of work and leverage 80 % results »;
   then « 1 - increase sales in Sophia > get more customers > move to new website > email campaign to enterprises; 2 - reduce debts > action plan »).
   goal > way > steps. Rules only, no AI. Each step says how its euros are counted; a figure that is missing gives no estimate, never a guess. Hours are rough, and said so on the page.
   Short, mid and long term (owner, same day: « we should have long term objective and mid terms, short terms objective to get there »): within 6 months, within 2 years, later; the steps between today and the big goal are calculated backwards.
   Called by objectif.mjs, which reads and saves the figures. */
const vu = x => x !== null && x !== undefined, r0 = Math.round, r1 = x => Math.round(x * 10) / 10, cent = x => vu(x) ? Math.round(x / 100) * 100 : null, eu = x => r0(x).toLocaleString('fr-FR') + ' €';
export const MOYENS = { dabord: 'D’abord', clients: 'Attirer plus de clients', retour: 'Faire revenir les clients', panier: 'Vendre plus à chaque commande', loyer: 'Baisser le loyer', matieres: 'Payer moins de matières', salaires: 'Ajuster les heures', charges: 'Baisser les autres charges', ranger: 'Mettre les dettes en ordre', avance: 'Garder de l’argent d’avance', suivre: 'Avancer chaque semaine', argent: 'Trouver l’argent chaque mois' };
/* when the cost of the ingredients is not filled in, extra sales are counted at the usual mark of the trade, and the page says so */
const COURT = 6, MOYEN = 24, MATIERES = .30, PART = .20;

/** everything that can be done in one shop: k = its name in the saved states (k-shop), h = hours of work, f = what it changes per month */
const LEVIERS = [
  { k: 'site', g: 'clients', h: 6, page: 'bascule', titre: 'Passer au nouveau site', faire: 'Mettez la nouvelle adresse partout : Google, Instagram, vitrine, tickets. Puis renvoyez l’ancien site vers le nouveau.', compte: 'Compté : 1 commande de plus par jour.', f: x => commandes(x, 1) },
  { k: 'mail', g: 'clients', h: 8, page: 'entreprises', titre: 'E-mails aux entreprises autour', faire: 'Listez 50 entreprises à moins de 10 minutes. Proposez trois menus, la précommande et une seule livraison groupée. Relancez une semaine après. Mettez un lien pour ne plus recevoir vos e-mails.', compte: 'Compté : 2 entreprises, 10 repas par semaine chacune.', f: x => repas(x, 20) },
  { k: 'avis', g: 'clients', h: 2, page: 'avis', titre: 'Plus d’avis Google', faire: 'Demandez un avis à chaque client, avec un QR code à la caisse et sur le ticket. Répondez à tous les avis.', compte: 'Compté : 1 commande de plus par jour.', f: x => commandes(x, 1) },
  { k: 'retour', g: 'retour', h: 4, page: 'club', titre: 'Inviter au Club, puis relancer', faire: 'Proposez le Club à chaque client à la caisse. Chaque mois, écrivez aux inscrits qui ne sont pas revenus.', compte: 'Compté : 2 commandes de plus par jour.', f: x => commandes(x, 2) },
  { k: 'panier', g: 'panier', h: 3, page: 'croisiere', titre: '1 € de plus par commande', faire: 'Proposez une boisson, un dessert ou la formule à chaque commande, à la caisse et sur le site.', compte: 'Compté : 1 € de plus en moyenne, avec autant de commandes.', f: x => x.panier > 0 ? { ca: x.ca / x.panier } : null },
  { k: 'prix', g: 'panier', h: 2, page: 'tarifs', titre: 'Revoir les prix', faire: 'Relevez un peu les dix plats les plus vendus : en boutique, sur le site et sur les plateformes.', compte: 'Compté : 2 % de ventes en plus, sans perdre de client.', f: x => ({ ca: x.ca * .02, net: true }) },
  { k: 'loyer', g: 'loyer', h: 6, titre: 'Demander un loyer plus bas', faire: 'Relisez le bail : date de révision et charges. Puis demandez une baisse par écrit au bailleur, avec vos ventes comme preuve.', compte: 'Compté : 10 % de loyer en moins.', f: x => vu(x.loyer) ? { loyer: -x.loyer * .1 } : null },
  { k: 'achats', g: 'matieres', h: 4, page: 'stock', titre: 'Comparer les fournisseurs', faire: 'Demandez trois prix pour les dix ingrédients qui coûtent le plus.', compte: 'Compté : 3 % d’achats en moins.', f: x => vu(x.matieres) ? { matieres: -x.matieres * .03 } : null },
  { k: 'matieres', g: 'matieres', h: 8, page: 'fiches', titre: 'Peser les dix plats les plus vendus', faire: 'Pesez chaque portion, comparez à la fiche, et notez ce qui est jeté.', compte: 'Compté : 3 % d’achats en moins.', f: x => vu(x.matieres) ? { matieres: -x.matieres * .03 } : null },
  { k: 'salaires', g: 'salaires', h: 5, page: 'equipe', titre: 'Caler le planning sur les ventes', faire: 'Regardez les ventes par heure. Déplacez les heures creuses vers le service.', compte: 'Compté : 3 % de salaires en moins.', f: x => vu(x.salaires) ? { salaires: -x.salaires * .03 } : null },
  { k: 'contrats', g: 'charges', h: 3, page: 'compta', titre: 'Renégocier les contrats', faire: 'Électricité, assurance, banque, logiciels : demandez un autre devis pour chacun.', compte: 'Compté : 5 % de moins sur l’énergie et les autres charges.', f: x => vu(x.energie) && vu(x.autres) ? { charges: -(x.energie + x.autres) * .05 } : null }];
function commandes(x, n) { return x.panier > 0 && x.jours > 0 ? { ca: n * x.panier * x.jours, cmd: n } : null; }
function repas(x, parSemaine) { return x.panier > 0 && x.jours > 0 ? { ca: parSemaine * x.panier * 52 / 12, cmd: parSemaine * 52 / 12 / x.jours } : null; }

const VENTES = ['site', 'mail', 'avis', 'retour', 'panier', 'prix'];
const POUR = { net: LEVIERS.map(l => l.k), cajour: VENTES, ca: VENTES, commandes: ['site', 'mail', 'avis', 'retour'], panier: ['panier', 'prix'], loyer: ['loyer', 'site', 'mail', 'retour', 'panier'], matieres: ['achats', 'matieres', 'prix'], salaires: ['salaires', 'site', 'mail', 'retour'] };
/* the figures each goal needs, then those its estimates need */
const BESOIN = { net: ['ca', 'jours', 'panier', 'loyer', 'salaires', 'matieres', 'energie', 'autres'], cajour: ['ca', 'jours', 'panier'], ca: ['ca', 'jours', 'panier'], commandes: ['ca', 'jours', 'panier'], panier: ['ca', 'jours', 'panier'], loyer: ['ca', 'jours', 'panier', 'loyer'], matieres: ['ca', 'matieres'], salaires: ['ca', 'jours', 'panier', 'salaires'] };

/** the figures of a goal, for one shop or several, once the changes are made; null when one is missing */
const SOMMES = ['loyer', 'matieres', 'salaires'];
function mesure(quoi, X) {
  if (!X.length || X.some(x => !(x.ca > 0))) return null; const ca = X.reduce((t, x) => t + x.ca, 0), tous = f => X.every(x => vu(f(x))) ? X.reduce((t, x) => t + f(x), 0) : null;
  if (quoi === 'ca') return ca; if (quoi === 'cajour') return tous(x => x.jours > 0 ? x.ca / x.jours : null); if (quoi === 'commandes') return tous(x => x.cmd); if (SOMMES.includes(quoi)) { const s = tous(x => x[quoi]); return s === null ? null : 100 * s / ca; }
  if (quoi === 'panier') { const n = tous(x => vu(x.cmd) ? x.cmd * x.jours : null); return n ? ca / n : null; } return null; }
const brut = x => ({ ca: x.ca, jours: x.jours, cmd: x.ca > 0 && x.jours > 0 && x.panier > 0 ? x.ca / x.jours / x.panier : null, loyer: x.loyer, matieres: x.matieres, salaires: x.salaires });
const change = (X, L) => X.map(({ id, ...x }) => { const y = { ...x, id }; for (const l of L) if (l.ou === id && l.d) { const d = l.d; if (d.ca) y.ca += d.ca; if (d.cmd && vu(y.cmd)) y.cmd += d.cmd; if (d.loyer && vu(y.loyer)) y.loyer += d.loyer; if (d.salaires && vu(y.salaires)) y.salaires += d.salaires; if (vu(y.matieres)) y.matieres += (d.matieres || 0) + (d.ca && !d.net ? d.ca * x.matieres / x.ca : 0); } return y; });

/** within how many months a date falls, as a term */
export const terme = (auj, fin) => { if (!fin) return ''; const n = (fin.slice(0, 4) - auj.slice(0, 4)) * 12 + (fin.slice(5, 7) - auj.slice(5, 7)); return n <= COURT ? 'court' : n <= MOYEN ? 'moyen' : 'long'; };
const plusTard = (auj, n) => { const d = new Date(auj.slice(0, 7) + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };

/** the plans of the page, in the order to follow, and the way from the short term to the long one. B = shops ({ id, nom, x, marge }), buts = goals already measured, P = the general plan (ids as saved), etats = saved states */
export function plansParBut({ B, buts, P, dette: dt, caisse, fixes, etats, noms, auj, jalons = [], ventes = () => null }) {
  const etat = id => etats[id] || '', F = B.filter(b => b.x.ca > 0), X = F.map(b => ({ id: b.id, ...brut(b.x) }));
  /* every lever of every shop that sells, once: the same step in two goals has one state */
  const tous = F.flatMap(b => { const mg = b.marge !== null && b.marge > 0 ? b.marge : 1 - MATIERES, repere = b.marge === null; return LEVIERS.map(l => { const d = l.f(b.x), gain = d ? (d.ca || 0) * (d.net ? 1 : mg) - (d.loyer || 0) - (d.matieres || 0) - (d.salaires || 0) - (d.charges || 0) : null, id = `${l.k}-${b.id}`;
    return { id, k: l.k, ou: b.id, ouNom: b.nom, groupe: l.g, titre: l.titre, faire: l.faire, compte: gain === null ? '' : l.compte, repere: !!(gain !== null && d.ca && !d.net && repere), but: '', heures: l.h, gain: gain === null ? null : gain, page: l.page || '', d, etat: etat(id) }; }); });
  const parHeure = e => e.gain > 0 ? e.gain / e.heures : -1, meilleurs = L => [...L].sort((a, z) => parHeure(z) - parHeure(a));
  /* 20/80: the best euros per hour first, until a fifth of all the hours */
  const mesures = tous.filter(e => e.gain > 0), H = mesures.reduce((t, e) => t + e.heures, 0), S = mesures.reduce((t, e) => t + e.gain, 0), choisis = []; let h = 0;
  for (const e of meilleurs(mesures)) if (h + e.heures <= H * PART + 1e-9 || !choisis.length) { choisis.push(e); h += e.heures; }
  let n80 = 0, h80 = 0, s80 = 0; for (const e of meilleurs(mesures)) { if (s80 >= S * .8 - 1e-9) break; n80++; h80 += e.heures; s80 += e.gain; } /* the true price of 80 % of the result: said on the page, never forced */
  const forts = new Set(choisis.map(e => e.id));
  const simple = (id, groupe, titre, faire, heures, { compte = '', page = '', but = '' } = {}) => ({ id, ou: '', ouNom: '', groupe, titre, faire, compte, repere: false, but, heures, gain: null, page, etat: etat(id) });
  const duPlan = p => ({ ...simple(p.id, 'dabord', p.titre, p.faire, null, { compte: p.pourquoi, page: p.page, but: p.but }) }), general = ids => P.filter(p => ids.some(i => p.id === i || i.endsWith('-') && p.id.startsWith(i))).map(duPlan);
  const argent = n => meilleurs(mesures.filter(e => e.etat !== 'fait')).slice(0, n).map(e => ({ ...e, groupe: 'argent' }));

  const pourDette = () => { const m = dt.total > 0 && dt.mois > 0 ? dt.total / dt.mois : null; return [
    simple('dette-liste', 'ranger', 'Lister tous les créanciers', 'Pour chacun : le montant, la date, et ce qui est en retard. Mettez en haut l’URSSAF, les impôts et le bailleur.', 1),
    ...(dt.echue === 0 ? [] : [simple('dette-retard', 'ranger', 'Demander un délai pour ce qui est en retard', 'Écrivez avant la relance. Si vous devez à la fois aux impôts et à l’URSSAF, demandez à votre comptable un dossier CCSF : un seul échéancier pour tout.', 2)]),
    simple('dette', 'ranger', 'Signer un échéancier avec chacun', m ? `Proposez un total de ${eu(m)} par mois. Ne promettez pas plus que ce que la caisse peut payer.` : 'Ne promettez pas plus que ce que la caisse peut payer.', 4, { compte: m ? `${eu(dt.total)} en ${dt.mois} mois, sans les intérêts.` : '' }),
    simple('dette-virement', 'ranger', 'Mettre l’argent de côté chaque semaine', m ? `Virez ${eu(m * 12 / 52)} par semaine sur un compte à part, avant de payer le reste.` : 'Virez une somme fixe par semaine sur un compte à part, avant de payer le reste.', 1, { page: 'compta' }), ...argent(4)]; };
  const pourCaisse = () => [simple('caisse-semaines', 'avance', 'Écrire les 13 semaines à venir', 'Semaine par semaine : ce qui entre, ce qui sort, ce qui reste. Mettez-le à jour chaque lundi.', 2, { page: 'compta' }), simple('caisse-delais', 'avance', 'Encaisser plus tôt, payer à la date', 'Demandez le paiement à la commande aux entreprises. Payez vos fournisseurs à l’échéance, ni avant ni en retard.', 2), simple('reserve', 'avance', 'Mettre une somme fixe de côté', 'Virez une somme fixe chaque mois sur un compte à part, juste après les ventes.', 1, { compte: fixes > 0 ? `Trois mois de charges fixes, c’est ${eu(3 * fixes)}.` : '' }), ...argent(4)];
  const pourAutre = g => [...(/avis|google/i.test(g.nom) ? tous.filter(e => e.k === 'avis' && (!g.ou || e.ou === g.ou)) : []), simple(g.id + '-premiere', 'suivre', 'Choisir la première petite action', 'Une action que l’on peut finir cette semaine, avec un nom et un jour.', 1), simple(g.id + '-chiffre', 'suivre', 'Noter le chiffre chaque lundi', 'Écrivez-le dans la case « Aujourd’hui » de cet objectif.', 1), simple(g.id + '-point', 'suivre', 'Faire le point au bout de quatre semaines', 'Le chiffre bouge : continuez. Il ne bouge pas : changez d’action.', 1)];

  const un = (g, etapes) => {
    const ici = g.quoi && BESOIN[g.quoi] ? F.filter(b => !g.ou || b.id === g.ou) : [], Z = X.filter(x => ici.some(b => b.id === x.id)), reste = etapes.filter(e => e.etat !== 'fait'), avant = mesure(g.quoi, Z), unite = ['cajour', 'ca', 'panier'].includes(g.quoi) ? '€' : g.quoi === 'commandes' ? 'cmd' : SOMMES.includes(g.quoi) ? 'pt' : '';
    const effet = L => { if (avant === null || !unite) return null; const a = mesure(g.quoi, change(Z, L)); return a === null ? null : SOMMES.includes(g.quoi) ? avant - a : a - avant; };
    const L = etapes.map(({ d, k, ...e }) => { const x = d ? effet([{ ...e, d }]) : null; return { ...e, moyen: MOYENS[e.groupe], fort: forts.has(e.id), effet: x !== null && Math.abs(x) >= .05 ? r1(x) : null, unite }; }), gain = reste.reduce((t, e) => t + (e.gain > 0 ? e.gain : 0), 0), heures = reste.reduce((t, e) => t + (e.heures || 0), 0), total = effet(reste);
    /* how much of the gap these steps close: said plainly when they are not enough */
    const mois = g.quoi === 'net' && g.ecart > 0 ? gain * (1 - g.taux) * 12 : g.quoi === 'dette' || g.quoi === 'caisse' ? null : total, couvre = g.ecart > 0 && mois > 0 ? Math.min(100, r0(100 * mois / g.ecart)) : null;
    const M = (g.quoi && BESOIN[g.quoi] ? B.filter(b => !g.ou || b.id === g.ou).flatMap(b => BESOIN[g.quoi].filter(c => !vu(b.x[c]) || ['ca', 'jours', 'panier'].includes(c) && !(b.x[c] > 0)).map(c => ({ ou: b.nom, quoi: noms[c] }))) : []); if (g.quoi === 'dette') { if (!vu(dt.total)) M.push({ ou: '', quoi: 'dette totale' }); if (!vu(dt.echue)) M.push({ ou: '', quoi: 'dette déjà en retard' }); } if (g.quoi === 'caisse' && !vu(caisse)) M.push({ ou: '', quoi: 'argent en caisse' });
    /* what the target means, in the words of the shop */
    let sens = ''; const b = ici.length === 1 ? ici[0] : null; if (!g.atteint && b && g.quoi === 'loyer' && g.cible > 0 && vu(b.x.loyer) && b.x.jours > 0) sens = `Il faut un loyer de ${eu(b.x.ca * g.cible / 100)} par mois, ou ${eu(100 * b.x.loyer / g.cible / b.x.jours)} de ventes par jour. Ou un peu des deux.`;
    if (!g.atteint && b && b.x.panier > 0 && g.ecart > 0 && g.quoi === 'cajour') { const n = Math.ceil(g.ecart / b.x.panier - 1e-9); sens = `C’est ${n} commande${n > 1 ? 's' : ''} de plus par jour, au panier d’aujourd’hui.`; }
    return { id: g.id, but: g.but ?? null, terme: g.terme ?? terme(auj, g.fin), fin: g.fin || '', cible: g.cible ?? null, u: g.u || '', nom: g.nom, ouNom: g.ouNom || '', etapes: L, gain: gain > 0 ? gain : null, heures, couvre, manque: M, sens, faites: etapes.length - reste.length }; };

  const plans = buts.map(g => { const ou = e => !g.ou || e.ou === g.ou, leviers = K => K.flatMap(k => tous.filter(e => e.k === k && ou(e))); let E;
    if (g.quoi === 'dette') E = pourDette(); else if (g.quoi === 'caisse') E = pourCaisse(); else if (g.quoi === 'autre') E = pourAutre(g);
    else if (g.quoi === 'net') { const L = meilleurs(leviers(POUR.net)); E = [...general(g.ou ? ['perte-' + g.ou] : ['perte-', 'copier', 'preuve']), ...L]; } else E = leviers(POUR[g.quoi]);
    const p = un({ ...g, but: g.id, ...(g.quoi === 'dette' && dt.echue > 0 ? { terme: 'court' } : {}) }, E), ranger = p.gain && p.heures ? p.gain / p.heures : 0;
    /* the order: what cannot wait, then the most euros per hour of work, then the debt and the cash, then the big goal the others lead to */
    let rang, raison; if (g.atteint) { rang = 6; raison = 'Objectif atteint. Gardez-le à l’œil.'; } else if (g.quoi === 'net' && !g.ou) { rang = 5; raison = 'Le grand but : les autres objectifs y mènent. Commencez par eux.'; }
    else if (g.quoi === 'dette') { rang = dt.echue > 0 ? 0 : 2; raison = dt.echue > 0 ? `${eu(dt.echue)} sont en retard : cela ne peut pas attendre.` : dt.echue === null ? 'Dites si une partie est en retard : elle passerait en premier.' : 'Rien n’est en retard : gardez un échéancier que la caisse peut payer.'; }
    else if (g.quoi === 'caisse') { rang = 3; raison = 'Vient avec les ventes et un échéancier pour les dettes.'; } else if (!ranger) { rang = 4; raison = g.quoi === 'autre' ? 'Pas d’euros à compter : à vous de juger sa place.' : 'Il manque des chiffres pour le classer.'; }
    else { rang = 1; raison = `Ses étapes rapportent environ ${eu(p.gain)} par mois pour ${p.heures} h de travail.`; }
    return { ...p, rang, ranger, raison }; });
  /* the debts always have their plan, even before the owner makes them a goal */
  if (dt.total !== 0 && !buts.some(g => g.quoi === 'dette')) { const p = un({ id: 'dette', quoi: 'dette', ou: '', nom: 'Réduire les dettes', ecart: null, cible: 0, u: '€', fin: dt.total > 0 && dt.mois > 0 ? plusTard(auj, dt.mois) : '', ...(dt.echue > 0 ? { terme: 'court' } : {}) }, pourDette()); plans.push({ ...p, rang: dt.echue > 0 ? 0 : 2, ranger: 0, raison: dt.echue > 0 ? `${eu(dt.echue)} sont en retard : cela ne peut pas attendre.` : vu(dt.total) ? dt.echue === null ? 'Dites si une partie est en retard : elle passerait en premier.' : 'Rien n’est en retard : gardez un échéancier que la caisse peut payer.' : 'Écrivez d’abord la dette totale.' }); }
  if (!buts.some(g => g.quoi === 'net' && !g.ou)) { const E = general(['perte-', 'copier', 'preuve']); if (E.length) plans.push({ ...un({ id: 'general', nom: 'Toute l’entreprise', ecart: null }, E), rang: 5, ranger: 0, raison: 'Ce qui compte quel que soit l’objectif.' }); }
  /* the near goals first: they lead to the far one; what is overdue comes before everything */
  const loin = p => p.rang === 6 ? 9 : p.rang === 0 ? -1 : { court: 0, moyen: 1, '': 1.5, long: 2 }[p.terme]; plans.sort((a, z) => loin(a) - loin(z) || a.rang - z.rang || z.ranger - a.ranger);
  /* the steps towards the big goal, each said in sales per month too; the nearest one is half a year away at most */
  const ca = B.length && B.every(b => b.x.ca > 0) ? B.reduce((t, b) => t + b.x.ca, 0) : null, pas = jalons.map(j => { const v = cent(ventes(j.net)); return { mois: j.mois, net: j.net, ventes: ca && v <= ca ? null /* already sold today: what is missing is the margin, not the sales */ : v }; }), un1 = pas[0]; let proche = [];
  if (un1 && ca && un1.ventes > ca && terme(auj, un1.mois) !== 'court') { const n = (un1.mois.slice(0, 4) - auj.slice(0, 4)) * 12 + (un1.mois.slice(5, 7) - auj.slice(5, 7)); proche = [{ mois: plusTard(auj, COURT), net: null, ventes: cent(ca + (un1.ventes - ca) * COURT / n) }]; }
  const chemin = ['court', 'moyen', 'long'].map(id => ({ id, plans: plans.filter(p => p.rang !== 6 && p.terme === id).map(p => p.id), pas: [...proche, ...pas.slice(0, -1)].filter(x => terme(auj, x.mois) === id) }));
  const g = choisis.reduce((t, e) => t + e.gain, 0), haut = choisis.length ? [{ ...un({ id: '2080', nom: '20/80 : peu de travail, beaucoup de résultat', ecart: null }, choisis), rang: -1, ranger: 0, raison: '', deux: { actions: choisis.length, sur: mesures.length, travail: r0(100 * h / H), resultat: r0(100 * g / S), gain: g, heures: h, actions80: n80, travail80: r0(100 * h80 / H), sansChiffre: tous.length - mesures.length } }] : [];
  return { plans: [...haut, ...plans].map(({ rang, ranger, ...p }) => p), chemin };
}
