// Names of the orders (owner, 30 Dec 2026), one set of rules for every app. Each order has three identifiers:
//   S003               customer number: ticket and pickup screen. One count per shop and pickup day (numeroter in cuisine.mjs)
//   BT-RET-MIX-003     operational code for the staff: {MENU}-{RECEPTION}-{PAYMENT}-{NUMBER}. The payment part follows the payment, the number never changes
//   SOP-20261230-0003  internal identifier, never changes
// Orders saved before this rule keep what they had: no code is ever added to them. How it is paid (o.encaisse…) and whether it is paid (statutDe) are two things.
export const MENUS = { M: 'Menu classique / À la carte', BT: 'Business Ticket Restaurant', BE: 'Business Déjeuner d’équipe', BR: 'Business Plateau réunion', MC: 'Menu Croisière', GC: 'Grande commande', CG: 'Commande groupée', LG: 'Livraison groupée', LM: 'Last Minute Promotion', BM: 'Boon Market' };
export const RECEPTIONS = { RET: 'Retrait en boutique', LIV: 'Livraison individuelle', GRP: 'Livraison groupée', ENT: 'Livraison entreprise', MER: 'Livraison à bord', SUR: 'Consommation sur place' };
export const PAIEMENTS = { ESP: 'Espèces', CB: 'Carte bancaire', TR: 'Titres-restaurant électroniques', MIX: 'Paiement mixte', WAL: 'Apple Pay / Google Pay', FAC: 'Facturation entreprise', PAR: 'Payé chez le partenaire', ATT: 'Moyen de paiement à déterminer' };
export const STATUTS = { PAID: ['🟢', 'Payé'], PAY_ON_PICKUP: ['🟠', 'À payer au retrait'], PENDING: ['🟡', 'Paiement en attente'], PARTIAL: ['🟠', 'Partiellement payé'], FAILED: ['🔴', 'Paiement refusé'], REFUNDED: ['⚪', 'Remboursé'] };
export const FUTURES = [{ nom: 'Cannes', lettre: 'C', interne: 'CAN' }]; /* future franchise: its prefixes are kept for it */
const INTERNES = { sophia: 'SOP', antibes: 'ANT' }, LETTRES = { sophia: 'S', antibes: 'A' }, MOYEN = { especes: 'ESP', carte: 'CB', ticket: 'TR', mixte: 'MIX', facture: 'FAC', partenaire: 'PAR' };
const net = t => String(t || '').normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

/* ── prefixes of a shop: settings s.codes[shop] = { lettre, interne } ── */
export const lettreDe = (s, b) => s.codes?.[b]?.lettre || LETTRES[b] || s.boutiques?.[b]?.lettre || net(b)[0];
export const interneDe = (s, b, nom = '') => s.codes?.[b]?.interne || INTERNES[b] || net(nom || b).slice(0, 3);
export function regler(x, d, BOUTIQUES, Err) {
  const b = d?.boutique; if (typeof b !== 'string' || !Object.hasOwn(BOUTIQUES, b)) throw new Err(400, 'Boutique inconnue.');
  const lettre = String(d.lettre ?? '').trim().toUpperCase(), interne = String(d.interne ?? '').trim().toUpperCase(), autres = Object.keys(BOUTIQUES).filter(k => k !== b), nom = BOUTIQUES[b].nom;
  if (!/^[A-Z]$/.test(lettre)) throw new Err(400, 'Préfixe client : une seule lettre.'); if (lettre === 'E') throw new Err(400, 'La lettre E est réservée aux commandes d’essai.');
  if (!/^[A-Z0-9]{2,4}$/.test(interne)) throw new Err(400, 'Code interne : de 2 à 4 lettres ou chiffres.');
  for (const f of FUTURES) if (!net(nom).startsWith(net(f.nom)) && !autres.some(k => net(BOUTIQUES[k].nom).startsWith(net(f.nom))) && (f.lettre === lettre || f.interne === interne)) throw new Err(409, `Ce préfixe est réservé à la future boutique ${f.nom}.`);
  const l = autres.find(k => lettreDe(x, k) === lettre), i = autres.find(k => interneDe(x, k, BOUTIQUES[k].nom) === interne); if (l || i) throw new Err(409, `Déjà utilisé par ${BOUTIQUES[l || i].nom}.`);
  x.codes = { ...(x.codes || {}), [b]: { lettre, interne } }; }
export const etat = (s, BOUTIQUES) => ({ menus: MENUS, receptions: RECEPTIONS, paiements: PAIEMENTS, statuts: STATUTS, boutiques: Object.entries(BOUTIQUES).map(([id, x]) => ({ id, nom: x.nom, lettre: lettreDe(s, id), interne: interneDe(s, id, x.nom) })), futures: FUTURES.filter(f => !Object.values(BOUTIQUES).some(x => net(x.nom).startsWith(net(f.nom)))) });

/* ── one order ── */
/** What the site says about a dish added from a business menu: only these two, the rest is known from the dish itself. */
export const indice = (menus, id) => menus && typeof menus === 'object' && Object.hasOwn(menus, id) && ['BT', 'BR'].includes(menus[id]) && !/^e[a-z]-/.test(id) ? { menu: menus[id] } : {};
/** The kind of menu of one line, kept on the line when an order mixes several. rayon(id) = the shelf of the product. */
export const menuLigne = (l, rayon) => l.promo ? 'LM' : Object.hasOwn(MENUS, l.menu || '') ? l.menu : /^e[a-z]-/.test(l.id) ? 'BE' : /^menu-(banhbao|mango)$/.test(l.id) /* the lunch formula and its dessert */ ? 'BT' : (r => r && r !== 'trattoria')(rayon?.(l.id)) ? 'BM' : 'M';
/** The kind of the whole order: chosen by the staff, or one person paying for a whole group, or the kind that weighs most in the total. */
export function menuDe(o) { if (o.codes?.menuChoisi) return o.codes.menuChoisi; if (o.groupe?.organisateurPaie) return o.groupe.type === 'GROUP_PICKUP' ? 'CG' : 'LG';
  const t = {}; for (const l of o.lignes || []) { const k = menuLigne(l); t[k] = (t[k] || 0) + l.cents * l.q; } return Object.entries(t).sort((a, b) => b[1] - a[1])[0]?.[0] || 'M'; }
const livree = o => !!o.mode && o.mode !== 'retrait' || !!o.coursier;
export const receptionDe = o => o.service === 'place' ? 'SUR' : !livree(o) ? 'RET' : o.groupe && !o.groupe.seul ? 'GRP' : menuDe(o) === 'MC' ? 'MER' : o.mode === 'entreprise' || o.client?.societe ? 'ENT' : 'LIV';
/** How it is paid, or will be: the customer's choice, or the cashier's. */
/* paid with the QR code: what PayGreen says was used; a card when it does not say */
const PLATEFORMES = { apple_pay: 'WAL', google_pay: 'WAL', conecs: 'TR', swile: 'TR', edenred: 'TR', restoflash: 'TR' };
const moyenQR = o => { const l = [...new Set((o.qr?.par || []).map(p => PLATEFORMES[p] || 'CB'))]; return l.length > 1 ? 'MIX' : l[0] || 'CB'; };
export const moyenDe = o => o.encaisse === 'qr' ? moyenQR(o) : o.encaisse ? MOYEN[o.encaisse] || 'ATT' : o.methode === 'facture' ? 'FAC' : o.moyenPrevu ? MOYEN[o.moyenPrevu] : o.mixte ? 'MIX' : o.titreResto ? 'TR' : ['boutique', 'coursier', '', undefined].includes(o.methode) ? 'ATT' : 'CB';
export const statutDe = o => o.rembourseLe ? 'REFUNDED' : o.payeLe ? 'PAID' : (o.journal || []).some(j => /^Échec création paiement|^Paiement refusé/.test(j.texte || '')) ? 'FAILED' : o.acompte?.statut === 'paye' ? 'PARTIAL' : o.methode === 'boutique' && !livree(o) ? 'PAY_ON_PICKUP' : 'PENDING';
export const codeDe = o => o.codes && o.num ? `${menuDe(o)}-${receptionDe(o)}-${moyenDe(o)}-${o.num.replace(/^\D+/, '')}` : '';
export const interne = (s, o, nom) => `${interneDe(s, o.boutique, nom)}-${o.date.replace(/-/g, '')}-${o.test ? 'E' : ''}${o.num.replace(/^\D+/, '').padStart(4, '0')}`;
/** What every app shows. */
export const vueCodes = o => o.codes ? { code: codeDe(o), interne: o.codes.interne, menu: menuDe(o), reception: receptionDe(o), moyenCode: moyenDe(o), statutPaiement: statutDe(o) } : {};
