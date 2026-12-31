// node server/test-codes.mjs — names of the orders (owner, 30 Dec 2026): menu, reception, payment, status, prefixes of the shops. No server, no network.
import * as C from './codes.mjs';
let ok = 0, ko = 0; const t = (n, c, x = '') => { c ? ok++ : ko++; if (!c) console.log('FAIL', n, JSON.stringify(x)); };
const l = (id, cents = 1000, x = {}) => ({ id, q: 1, cents, nom: id, ...x }), cmd = x => ({ boutique: 'sophia', date: '2026-12-30', num: 'S003', codes: { interne: 'SOP-20261230-0003' }, mode: 'retrait', methode: 'boutique', client: { nom: 'Caty' }, lignes: [l('boons-1')], journal: [], ...x }), code = x => C.codeDe(cmd(x));

/* the owner's seven examples */
const BT = [l('boons-1', 1390, { menu: 'BT' })], EX = {
  'M-RET-CB-001': { num: 'S001', encaisse: 'carte' }, 'BT-RET-MIX-003': { lignes: BT, encaisse: 'mixte' }, 'BE-ENT-CB-004': { num: 'S004', lignes: [l('eq-com-1')], mode: 'entreprise', encaisse: 'carte' },
  'BR-ENT-FAC-005': { num: 'S005', lignes: [l('boons-1', 2500, { menu: 'BR' })], mode: 'livraison', client: { nom: 'x', societe: 'ABC' }, methode: 'facture' }, 'MC-MER-CB-006': { num: 'A006', codes: { menuChoisi: 'MC' }, mode: 'livraison', methode: 'stancer' },
  'LG-GRP-TR-007': { num: 'S007', coursier: {}, mode: 'livraison', groupe: { type: 'GROUP_DELIVERY', organisateurPaie: true }, titreResto: true }, 'LM-RET-ESP-008': { num: 'A008', lignes: [l('boons-1', 700, { promo: { lot: 'x' } })], encaisse: 'especes' } };
for (const [k, x] of Object.entries(EX)) t('example ' + k, code(x) === k, code(x));
/* a group where each one pays: own menu, own payment */
const G = { type: 'GROUP_DELIVERY' }, gr = x => code({ mode: 'livraison', coursier: {}, groupe: G, ...x });
t('group, each participant', gr({ lignes: BT, titreResto: true }) === 'BT-GRP-TR-003' && gr({ num: 'S004', methode: 'stancer' }) === 'M-GRP-CB-004' && gr({ num: 'S005', lignes: [l('riz', 500, { menu: 'BM' })], mixte: {} }) === 'BM-GRP-MIX-005');
t('group pickup paid by one person', code({ groupe: { type: 'GROUP_PICKUP', organisateurPaie: true } }) === 'CG-RET-ATT-003'); t('bag of a group delivered apart', code({ mode: 'livraison', groupe: { ...G, seul: true } }) === 'M-LIV-ATT-003'); t('eat in', code({ service: 'place' }) === 'M-SUR-ATT-003');
/* payment: the same number, only the payment part moves */
t('payment changes', [{}, { moyenPrevu: 'carte' }, { moyenPrevu: 'carte', encaisse: 'mixte', payeLe: 'x' }].map(x => code({ lignes: BT, ...x })).join() === 'BT-RET-ATT-003,BT-RET-CB-003,BT-RET-MIX-003');
t('more than 999 orders', code({ num: 'S1204' }) === 'M-RET-ATT-1204' && C.interne({}, cmd({ num: 'S1204' }), 'x') === 'SOP-20261230-1204' && C.interne({}, cmd({ num: 'E002', test: true }), 'x') === 'SOP-20261230-E0002');
const st = (x, v) => C.statutDe(cmd(x)) === v; t('status, apart from the method', st({}, 'PAY_ON_PICKUP') && st({ payeLe: 'x' }, 'PAID') && st({ methode: 'facture' }, 'PENDING') && st({ mode: 'livraison' }, 'PENDING') && st({ acompte: { statut: 'paye' } }, 'PARTIAL') && st({ payeLe: 'x', rembourseLe: 'y' }, 'REFUNDED') && st({ methode: 'stancer', journal: [{ texte: 'Échec création paiement : x' }] }, 'FAILED'));
/* several menus in one order */
t('mixed order: heaviest menu, each dish keeps its own', C.menuDe(cmd({ lignes: [l('boons-1', 1000, { menu: 'M' }), l('coms-1', 1390, { menu: 'BT' })] })) === 'BT' && C.menuLigne(l('riz'), () => 'epicerie') === 'BM' && C.menuLigne(l('menu-banhbao')) === 'BT' && C.menuLigne(l('entrees-1'), () => 'trattoria') === 'M' && C.menuLigne(l('boons-1', 1, { menu: 'BT', promo: {} })) === 'LM');
t('hint of the site: BT and BR only', C.indice({ a: 'BT' }, 'a').menu === 'BT' && !C.indice({ a: 'GC' }, 'a').menu && !C.indice({ 'eq-x': 'BT' }, 'eq-x').menu && !C.indice(null, 'a').menu && !C.indice('BT', '0').menu);
t('older orders get no code', C.codeDe(cmd({ codes: undefined })) === '' && !Object.keys(C.vueCodes(cmd({ codes: undefined }))).length);
/* prefixes */
class Err extends Error { constructor(c, m) { super(m); this.code = c; } } const B = { antibes: { nom: 'Antibes' }, sophia: { nom: 'Sophia Antipolis' }, nice: { nom: 'Nice' } }, x = {}, r = d => { try { C.regler(x, d, B, Err); return ''; } catch (e) { return e.message; } };
t('prefixes at the start', C.lettreDe(x, 'sophia') + C.interneDe(x, 'sophia') + C.lettreDe(x, 'antibes') + C.interneDe(x, 'antibes') + C.lettreDe(x, 'nice') + C.interneDe(x, 'nice', 'Nice') === 'SSOPAANTNNIC');
t('prefix changed', r({ boutique: 'nice', lettre: 'v', interne: 'nce' }) === '' && C.lettreDe(x, 'nice') === 'V' && C.interneDe(x, 'nice') === 'NCE');
t('prefixes refused', [{ lettre: 'S', interne: 'NCE' }, { lettre: 'V', interne: 'ANT' }, { lettre: 'E', interne: 'NCE' }, { lettre: 'VV', interne: 'NCE' }, { lettre: 'V', interne: 'N-1' }, { lettre: 'C', interne: 'NCE' }, {}].every(d => r({ boutique: 'nice', ...d })) && !!r({ boutique: 'constructor', lettre: 'V', interne: 'NCE' }) && C.lettreDe(x, 'nice') === 'V');
B.cannes = { nom: 'Cannes Croisette' }; t('Cannes: C and CAN, only for it', C.interneDe(x, 'cannes', 'Cannes Croisette') === 'CAN' && r({ boutique: 'cannes', lettre: 'C', interne: 'CAN' }) === '' && !C.etat(x, B).futures.length);
t('every name of the brief is there', Object.keys(C.MENUS).join() === 'M,BT,BE,BR,MC,GC,CG,LG,LM,BM' && Object.keys(C.RECEPTIONS).join() === 'RET,LIV,GRP,ENT,MER,SUR' && Object.keys(C.PAIEMENTS).join() === 'ESP,CB,TR,MIX,WAL,FAC,PAR,ATT' && Object.keys(C.STATUTS).length === 6);
console.log(`${ok} ok ${ko} failed`); process.exit(ko ? 1 : 0);
