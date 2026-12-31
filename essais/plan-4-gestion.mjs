// node essais/plan-4-gestion.mjs <sophia|antibes> <result.json>: closing, finance, business orders, partner connection, several shops, long journeys
import http from 'node:http';
import { fs, path, B, AUTRE, JOUR, D, ecrire, cas, req, cmd, toutes, regler, attendre, vente, agir, etape, liste, ecran, web, idDe, especes, jour, T, CR, finir } from './banc.mjs';
import { creerEntreprises } from '../server/entreprises.mjs'; import { creerCanaux } from '../server/canaux.mjs'; import { ventiler } from '../server/tarifs.mjs';
class Err extends Error { constructor(s, m) { super(m); this.status = s; } }
const copie = x => structuredClone(x), DEMAIN = new Date(Date.now() + 864e5).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
const clore = (b, compte, plus = {}) => req('/api/admin/cloture', { boutique: b, date: JOUR, fond: 0, compte, note: '', ...plus }, 'admin'), VENDEUR = { raison: 'SAS Essai', adresse: '1 rue du Port', siret: '12345678900011', tva: 'FR00123456789', iban: 'FR7612345678901234567890123', delai: 30 };
const enEssai = () => { for (const o of toutes()) { o.test = true; ecrire(`${D}/orders/${o.id}.json`, o); } };

await cas('T28A', async v => {
  const x = await vente({ 'boons-1': 5, 'boissons-0': 4, 'desserts-1': 1 }, { remise: 10, total: 9000, paiement: 'mixte', paiements: [{ moyen: 'carte', cents: 5500 }, { moyen: 'especes', cents: 2000 }, { moyen: 'ticket', cents: 1500 }] });
  v('100 euros less 10 %: 90 paid three ways', x.s === 201 && cmd(x.b.id).total === 9000 && cmd(x.b.id).paiements.length === 3, [x.s, x.b.erreur]);
  const r = await agir(x.b.id, { action: 'rembourser', cents: 500, moyen: 'carte', motif: 'Plat froid', cle: 'plan-t28-0001' }, 'chef'), j = await jour();
  v('net sales 85.00, discounts 10.00, refunds 5.00', r.s === 200 && j.total - j.rembourse === 8500 && j.rembourse === 500 && Object.values(j.remises).reduce((t, x) => t + x, 0) === 1000, [r.s, j.total, j.rembourse, j.remises]);
  const a = await clore(B, { especes: 2000, carte: 5000, ticket: 1500 }), c = a.b; v('expected by way of paying: card 50, cash 20, vouchers 15 = 85', a.s === 201 && c.attendu.carte === 5000 && c.attendu.especes === 2000 && c.attendu.ticket === 1500 && Object.values(c.ecart).every(e => e === 0), [a.s, c.erreur, c.attendu, c.ecart]);
  const b = await clore(B, { especes: 2000, carte: 5000, ticket: 1500 }); v('closed again: refused, one closing', b.s === 409 && JSON.parse(fs.readFileSync(D + '/clotures.json')).length === 1, b.b.erreur);
});

await cas('T28B', async v => {
  const x = await vente({ 'boissons-0': 4, 'desserts-1': 1 }, especes(2000), 'ailleurs', AUTRE), a = await clore(AUTRE, { especes: 1900, carte: 0, ticket: 0 });
  v('19 counted, 20 expected: 1 euro missing', x.s === 201 && a.s === 201 && a.b.attendu.especes === 2000 && a.b.ecart.especes === -100, [x.s, x.b.erreur, a.b.attendu, a.b.ecart]);
  const av = (await jour(AUTRE)).total, y = await vente({ 'coms-0': 1 }, especes(1690), 'ailleurs', AUTRE), f = `${D}/orders/${y.b.id}.json`, o = JSON.parse(fs.readFileSync(f));
  o.creeLe = o.payeLe = new Date(DEMAIN + 'T00:05:00+01:00').toISOString(); o.date = DEMAIN; ecrire(f, o);
  v('a sale at 00:05 is on the next day only', (await jour(AUTRE)).total === av && (await jour(AUTRE, DEMAIN)).total === 1690, [av, (await jour(AUTRE)).total, (await jour(AUTRE, DEMAIN)).total]);
  const C = (await req(`/api/admin/cloture?b=${AUTRE}&mois=${JOUR.slice(0, 7)}`, null, 'admin')).b; v('the closing has not moved', C.intact === true && C.clotures.length === 1 && C.clotures[0].ventes.total === 2000, C.clotures?.[0]?.ventes); fs.unlinkSync(f);
});

{ /* 15 net before a 1 euro discount, 4 of ingredients, 1 of packaging, 2 of delivery: the module of the live server, with this shop */
  const L = [], P = { bol: 400 }, S = {}, T0 = Date.now(), C = creerCanaux({ Err, reglages: () => S, sauver: f => f(S), toutes: () => L, importees: () => ({ lignes: [] }), coutPlat: (s, id) => P[id] ?? null, composants: id => [id], produits: () => [{ id: 'bol', nom: 'Bol' }], maintenant: () => T0 });
  const nul = Object.fromEntries(['retrait', 'livraison', 'borne', 'partenaire', 'comptoir', 'uber', 'deliveroo', 'caisse'].map(k => [k, 0])), un = Object.fromEntries(Object.keys(nul).map(k => [k, 1])); C.regler({ emballage: un, commission: nul });
  const c = plus => { const o = { id: 'o' + L.length, boutique: B, creeLe: new Date(T0 - 36e5).toISOString(), payeLe: new Date(T0 - 36e5).toISOString(), statut: 'payee', mode: 'retrait', suivi: { cuisine: 'prete' }, lignes: [{ id: 'bol', nom: 'Bol', q: 1, cents: 1500 }], total: 1540, tva: [{ taux: 10, ttc: 1540, ht: 1400, tva: 140 }], ...plus }; L.push(o); C.poser(o); return o; };
  const liv = c({ mode: 'livraison', livraison: { cout: 200 } }), ret = c({}), canal = k => C.tableau({}).canaux.find(y => y.id === k);
  await cas('T24A', async v => { const x = C.tableau({}); v('delivery leaves 7.00, pickup 9.00', canal('livraison').marge === 700 && canal('retrait').marge === 900, x.canaux.map(y => [y.id, y.marge])); v('by shop and by dish: 16.00 too', x.total.marge === 1600 && x.boutiques[0].marge === 1600 && x.plats[0].marge === 1600, x.total.marge); });
  await cas('T24B', async v => { liv.rembourseLe = new Date(T0).toISOString(); P.bol = 999; C.poser(liv); C.poser(ret); v('sale taken back after cooking: minus 7.00', canal('livraison').marge === -700 && canal('livraison').net === 0, canal('livraison')); v('new ingredient price: past costs keep theirs', canal('retrait').marge === 900 && ret.couts.ingredients === 400, ret.couts); });
}

/* the regular orders with their own clock. Antibes is closed on Mondays: two Tuesdays there */
const J1 = B === 'antibes' ? 5 : 4, dt = n => `2027-01-${String(n).padStart(2, '0')}`;
const banque = () => {
  let T2 = Date.parse('2027-01-01T09:00:00Z'); const DE = fs.mkdtempSync(path.join(D, 'ent-')), O = [], S = {};
  const E = creerEntreprises({ Err, DATA: DE, ecrire, BOUTIQUES: { sophia: { nom: 'Sophia' }, antibes: { nom: 'Antibes' } }, comptes: () => [{ nom: 'Acme', code: 'ACME-01' }], reglages: () => S, sauver: f => f(S), toutes: () => O.map(copie), lireCmd: id => copie(O.find(o => o.id === id)), ecrireCmd: o => { O[O.findIndex(x => x.id === o.id)] = copie(o); }, journal: () => {}, ouvert: () => true, produits: () => [{ id: 'bol', nom: 'Bol', prix: 16.9, vente: true }],
    texte: (x, n, nom, oblige = true) => { const t = String(x ?? '').trim(); if (oblige && !t) throw new Err(400, nom); return t.slice(0, n); }, maintenant: () => T2,
    commander: p => { const lignes = Object.entries(p.items).map(([id, q]) => ({ id, nom: 'Bol', q, cents: p.prix[id] ?? 1690, tva: 10 })), o = { id: 'MB-' + (O.length + 1), boutique: p.boutique, date: p.date, heure: p.heure, methode: p.methode, statut: 'a_payer', client: p.client, lignes, frais: p.frais, total: lignes.reduce((x, l) => x + l.q * l.cents, 0) + p.frais, ...p.plus }; o.tva = ventiler(o); O.push(copie(o)); return o; } });
  E.agir({ action: 'contrat', contrat: { code: 'ACME-01', boutique: B, jours: [J1 === 5 ? 2 : 1], heure: '12:00', debut: dt(J1), fin: dt(J1 + 7), limiteH: 24, lignes: [{ id: 'bol', q: 10, prix: 14 }], contact: { nom: 'Lou', email: 'lou@acme.example', tel: '0400000000' } } }); E.agir({ action: 'vendeur', vendeur: VENDEUR });
  return { E, O, a: d => { T2 = Date.parse(d); } };
};
await cas('T23A', async (v, note) => {
  const { E, O, a } = banque(); for (const d of [J1, J1 + 7]) { a(dt(d) + 'T10:59:00Z'); E.tournee(); E.tournee(); } a('2027-01-20T09:00:00Z'); E.tournee();
  v('exactly two orders of 140.00', O.length === 2 && O.every(o => o.total === 14000 && o.boutique === B) && O.map(o => o.date).join() === dt(J1) + ',' + dt(J1 + 7), O.map(o => [o.date, o.total])); O.forEach(o => { o.statut = 'retiree'; });
  const f = E.emettre('ACME-01', '2027-01', '2 rue Haute'); v('one invoice of 280.00 with two dated lines', f.total === 28000 && f.lignes.map(l => l.date).join() === dt(J1) + ',' + dt(J1 + 7) && E.etat('2027-01').factures.length === 1, [f.total, f.lignes]);
  const p = E.payer(f.num, 'virement', 'admin'), q = E.payer(f.num, 'virement', 'admin'); v('transfer confirmed twice: closed once', p.payee.le === q.payee.le && q.deja === true && O.every(o => o.payeLe === p.payee.le)); if (B === 'antibes') note('Two Tuesdays instead of two Mondays: Antibes is closed on Mondays.');
});
await cas('T23B', async v => {
  const { E, O, a } = banque(); E.agir({ action: 'date', id: E.etat().contrats[0].id, date: dt(J1 + 7), annuler: true }); for (const d of [J1, J1 + 7]) { a(dt(d) + 'T10:59:00Z'); E.tournee(); E.tournee(); }
  v('second date cancelled in time: one order', O.length === 1, O.map(o => o.date)); O[0].statut = 'retiree'; const x = E.brouillon('ACME-01', '2027-01'), y = E.brouillon('ACME-01', '2027-01'); v('140.00 to invoice, the same draft every time', x.total === 14000 && x.lignes.length === 1 && JSON.stringify(x) === JSON.stringify(y) && E.etat('2027-01').factures.length === 0, x);
});

/* a delivery platform played by this script */
const recus = []; let panne = 0; const W = http.createServer((q, r) => { let x = ''; q.on('data', c => { x += c; }); q.on('end', () => { if (panne > 0) { panne--; r.statusCode = 503; return r.end(); } recus.push(JSON.parse(x)); r.end('ok'); }); }); await new Promise(r => W.listen(0, '127.0.0.1', r));
const cle = (await req('/api/admin/partenaires', { action: 'creer', nom: 'Connecteur Essai', boutiques: [B], webhook: `http://127.0.0.1:${W.address().port}/maj`, plats: { 'EXT-77': 'coms-0', 'EXT-78': 'boissons-0' }, options: { 'NO-CILANTRO': 'sans coriandre' } }, 'admin')).b.nouvelle?.cle, pa = (p, b) => req('/api/partenaire/v1/' + p, b, null, { authorization: 'Bearer ' + cle });
const pcmd = id => ({ idExterne: id, boutique: B, ...CR, lignes: [{ ref: 'EXT-77', quantite: 1, options: ['NO-CILANTRO'] }, { ref: 'EXT-78', quantite: 1, options: [] }], total: 2040, client: { nom: 'Alex' } }), journalP = async () => (await req('/api/admin/partenaires', null, 'admin')).b;
await cas('T26A', async v => {
  const r = await pa('commandes', pcmd('PLAN-26')), o = cmd(r.b.commande); v('one linked order: dishes, option, total, shop', r.s === 201 && o.partenaire.ref === 'PLAN-26' && o.boutique === B && o.total === 2040 && /sans coriandre/.test(o.note), [r.s, r.b, o.note]);
  await etape(o.id, 'preparation', 'cuisine'); v('the partner receives « preparation »', await attendre(() => recus.some(x => x.idExterne === 'PLAN-26' && x.statut === 'preparation')), recus);
});
await cas('T26B', async v => {
  regler(s => { s.stock = { [B]: { 'coms-0': 9 } }; }); const st = () => JSON.parse(fs.readFileSync(D + '/settings.json')).stock[B]['coms-0'], n = toutes().length, a = await pa('commandes', pcmd('PLAN-27')), b = await pa('commandes', pcmd('PLAN-27')), c = await pa('commandes', pcmd('PLAN-27'));
  v('sent three times: one sale, one reservation, one kitchen ticket', a.s === 201 && b.b.deja && c.b.deja && toutes().length === n + 1 && st() === 8 && (await liste('cuisine')).filter(o => o.id === a.b.commande).length === 1, [a.s, b.s, c.s, st()]);
  panne = 1; await etape(a.b.commande, 'prete', 'cuisine'); await attendre(async () => (await journalP()).journal.some(x => /nouvel essai/.test(x.quoi))); const J = await journalP(); v('the partner is down: kept, tried again later, written in the log', J.attente?.length >= 1 && J.journal.some(x => /nouvel essai/.test(x.quoi)), J.journal.slice(0, 4));
  const s = await pa('commandes/PLAN-27/statut', { statut: 'preparation' }); v('late status after « ready »: ignored', s.b.ignore && cmd(a.b.commande).suivi.cuisine === 'prete', s.b); regler(x => { x.stock = {}; });
});
await cas('E06', async v => {
  const a = await pa('commandes', pcmd('PLAN-E06')), b = await pa('commandes', pcmd('PLAN-E06')), id = a.b.commande; for (const e of ['preparation', 'prete']) await etape(id, e, 'cuisine');
  const r = await pa('commandes/PLAN-E06/statut', { statut: 'remise' }), n = cmd(id).journal.length, r2 = await pa('commandes/PLAN-E06/statut', { statut: 'remise' }), o = cmd(id); v('one identifier, one sale', a.s === 201 && b.b.deja && toutes().filter(x => x.partenaire?.ref === 'PLAN-E06').length === 1); v('courier handover once', r.b.statut === 'remise' && o.statut === 'retiree' && o.journal.length === n, [r.b, r2.b, o.journal.map(x => x.texte)]);
  const x = (await req('/api/admin/canaux?b=' + B, null, 'admin')).b, p = x.canaux.find(y => y.id === 'partenaire'), P = toutes().filter(y => y.partenaire && y.boutique === B && y.statut !== 'annulee'); v('« Marge par canal » counts each partner order once', p?.commandes === P.length, [p, P.length]);
}, 'No real platform is connected: the statement of Uber Eats or Deliveroo could not be compared.');

await cas('T27A', async v => {
  const g = { ingredients: [{ id: 'poulet', nom: 'Poulet', unite: 'g', prix: 8, rendement: 100, boutique: 'sophia', stocks: { sophia: 1000, antibes: 1000 }, stock: 2000 }], recettes: [{ id: 'rec-1', nom: 'Recette Réseau', prix: 16.9, lot: 10, parJour: 0, mots: 'réseau', conservation: 2, lignes: [['poulet', 100]] }], preparations: [], commandes: [] };
  await req('/api/admin/v2/tarifs', { boutique: AUTRE, plats: { 'coms-0': T(1799) } }, 'admin'); const r = await req('/api/admin/gestion/tout', g, 'admin'); v('one recipe, read by both shops', r.s === 200 && r.b.recettes.length === 1, r.b.erreur);
  const c = await vente({ 'coms-0': 1 }, { total: 1799, paiement: 'carte' }, 'ailleurs', AUTRE); v('the local price stays', c.s === 201 && cmd(c.b.id).total === 1799, c.b.erreur); await req('/api/admin/v2/tarifs', { boutique: AUTRE, plats: { 'coms-0': T(1690) } }, 'admin');
  enEssai(); const a = await vente({ 'boons-1': 5, 'boissons-0': 4, 'desserts-1': 1 }, { paiement: 'carte' }), b = await vente({ 'boons-1': 5, 'boissons-0': 8, 'desserts-1': 7 }, { paiement: 'carte' }, 'ailleurs', AUTRE), x = (await req('/api/admin/reseau', null, 'admin')).b;
  v('100 and 150: 250 together, each shop apart', a.s === 201 && b.s === 201 && x.total.ca === 25000 && [10000, 15000].every(q => x.boutiques.some(y => y.ca === q)), [a.b.erreur, b.b.erreur, x.total, x.boutiques?.map(y => y.ca)]);
});
await cas('T27B', async v => {
  await req('/api/admin/login', { nom: 'ailleurs', motdepasse: 'motdepasse1' }, 'local'); const R4 = [await req('/api/admin/v2/offres', { boutique: B }, 'local'), await req('/api/admin/v2/tarifs', { boutique: B, plats: { 'coms-0': T(100) } }, 'local'), await req('/api/admin/canaux?b=' + B, null, 'local'), await req('/api/admin/reseau', null, 'local')]; v('prices and figures of the other shop: refused', R4.every(x => x.s === 403), R4.map(x => x.s));
  const o = await req('/api/cuisine/commandes?app=caisse&b=' + B, null, 'ailleurs'); v('no order of the other shop', !(o.b.commandes || []).some(x => x.boutique === B), [o.s, (o.b.commandes || []).length]); const l = JSON.stringify((await req('/api/admin/activite?jour=' + JOUR, null, 'admin')).b); v('the attempt is in the activity log', /Accès refusé/.test(l), l.slice(0, 200));
});

await cas('E02', async v => {
  const k = await web({ 'coms-0': 1, 'boissons-0': 1 }, { source: 'kiosque', nom: '', email: '', tel: '' }), id = idDe(k), o = cmd(id); v('kiosk order without details, pay later, in the kitchen', k.s === 201 && !o.payeLe && (await liste('cuisine')).some(x => x.id === id), [k.s, k.b.erreur]);
  await etape(id, 'prete', 'cuisine'); v('ready and still unpaid', !cmd(id).payeLe && (await ecran()).pretes.some(x => x.num === o.num)); const s = await req('/api/cuisine/scan', { id, k: o.jeton }, 'caisse'), e = await agir(id, { action: 'encaisser', moyen: 'especes', recu: 2500 });
  v('scanned at the till: 20.40 to pay, 4.60 change on 25', s.b.total === 2040 && s.b.encaisser === true && /4,60/.test(e.b.paiement?.texte || ''), [s.b.total, e.b.paiement?.texte]); const r = await etape(id, 'remise', 'caisse'), r2 = await etape(id, 'remise', 'caisse'); v('one handover, gone from the pickup screen', r.s === 200 && r2.s >= 400 && !(await ecran()).pretes.some(x => x.num === o.num), [r.s, r2.s]);
}, 'The clearing of the kiosk tablet (basket, selfie) needs the real tablet.');
await cas('E03', async v => {
  const d = await vente({ 'coms-0': 1, 'boons-1': 1 }, { nom: 'Sam Essai', tel: '0655555555' }), id = d.b.id, f = await req('/api/cuisine/tickets/search', { boutique: B, tel: '+33 6 55 55 55 55', date: JOUR }, 'caisse'); v('found again by phone and day, same identifier', f.b.liste?.length === 1 && f.b.liste[0].id === id, f.b.liste?.map(x => x.id));
  const p = await agir(id, { action: 'encaisser', moyen: 'mixte', paiements: [{ moyen: 'ticket', cents: 2500 }, { moyen: 'carte', cents: 790 }] }), code = JSON.stringify((await liste('caisse', 'caisse')).find(y => y.id === id) || {}).match(/[A-Z]+-RET-[A-Z]+-\d+/)?.[0] || ''; v('25 voucher + 7.90 card: one paid sale', p.s === 200 && cmd(id).paiements.length === 2 && !!cmd(id).payeLe, p.b.erreur); v('the staff code says pickup and mixed payment', /-RET-MIX-\d+$/.test(code), code);
  await agir(id, { action: 'imprimer', type: 'addition', ici: true }); const i = await agir(id, { action: 'imprimer', type: 'addition', ici: true }); v('second copy marked', i.b.impression === 'duplicata', i.b.impression); await etape(id, 'prete', 'cuisine'); const r = await etape(id, 'remise', 'caisse'), r2 = await etape(id, 'remise', 'caisse'); v('one handover', r.s === 200 && r2.s >= 400, [r.s, r2.s]);
}, 'The 7.90 by card was typed by hand: no card terminal is connected.');

await cas('E05', async (v, note) => {
  const z = await req('/api/admin/remise', { action: 'zero', motdepasse: 'dzien', confirme: 'Redémarrer' }, 'admin'), pl = (await req('/api/cuisine/carte', null, 'cuisine')).b.groupes.flatMap(g => g.plats), n = id => pl.find(p => p.id === id).nom;
  await req('/api/admin/gestion/tout', { ingredients: [{ id: 'poulet', nom: 'Poulet', unite: 'g', prix: 8, rendement: 100, boutique: 'sophia', stocks: { [B]: 2000, [AUTRE]: 0 }, stock: 2000 }], recettes: ['coms-0', 'coms-2'].map((k, i) => ({ id: 'rec-' + i, nom: n(k), prix: 16.9, lot: 10, parJour: 0, mots: '', conservation: 2, lignes: [['poulet', 100]] })), preparations: [], commandes: [], mouvements: [] }, 'admin');
  const S = []; for (const q of [{ 'coms-0': 12 }, { 'coms-2': 9 }, { 'coms-2': 8 }, { 'coms-0': 1 }]) S.push(await vente(q)); v('2 kg make 20 portions in all, not 20 per recipe', z.s === 200 && S.map(x => x.s).join() === '201,409,201,409', S.map(x => [x.s, x.b.erreur])); note('The transfer of 5 portions and the weekly plan are screens of the Atelier: see T13.');
}, 'NOT ONE RUN: the transfer (T13) and the purchase (T15) were seen on the Atelier screen in their own runs, not inside this one journey.');

await cas('E08', async v => {
  enEssai(); if (fs.existsSync(D + '/clotures.json')) fs.unlinkSync(D + '/clotures.json'); await req('/api/admin/gestion/tout', { ingredients: [], recettes: [] }, 'admin');
  const r = await req('/api/admin/entreprises', { action: 'contrat', contrat: { code: 'ACME-01', boutique: B, jours: [new Date(CR.date + 'T12:00:00Z').getUTCDay()], heure: CR.heure, debut: CR.date, fin: CR.date, limiteH: 168, lignes: [{ id: 'coms-0', q: 10, prix: 14 }], contact: { nom: 'Lou', email: 'lou@example.com', tel: '0400000000' }, adresse: '', frais: 0 } }, 'admin'); await attendre(() => toutes().some(o => o.recurrent)); const f = toutes().find(o => o.recurrent); v('the regular order is made', f?.total === 14000 && f.boutique === B, [r.s, r.b.erreur, r.b.contrats?.[0]?.prochaines?.[0]]);
  const s = await vente({ 'coms-0': 1 }, { paiement: 'carte' }); await vente({ 'boons-1': 1 }, especes(1600), 'ailleurs', AUTRE); const q = { action: 'rembourser', cents: 190, moyen: 'carte', motif: 'Geste' }, c = await agir(s.b.id, q), ch = await agir(s.b.id, q, 'chef'); v('the adjustment needs the manager', c.s === 403 && ch.s === 200, [c.s, ch.s]);
  const j1 = await jour(B), j2 = await jour(AUTRE), a = await clore(B, { especes: 0, carte: 1500, ticket: 0 }), b = await clore(AUTRE, { especes: 1600, carte: 0, ticket: 0 }); v('both shops close without a gap: the unpaid invoice is not in the till', a.s === 201 && b.s === 201 && [a, b].every(x => Object.values(x.b.ecart).every(e => e === 0)), [a.b.ecart, b.b.ecart, a.b.erreur, b.b.erreur]);
  const nets = [j1, j2].map(x => x.total - x.rembourse), tous = (await req('/api/admin/reseau', null, 'admin')).b, par = tous.boutiques.map(x => x.ca); v('head office = the two shops; the 140.00 on invoice is counted as a sale, apart from the money received', tous.total.ca === par.reduce((t, x) => t + x, 0) && tous.total.ca - 14000 === nets[0] + nets[1], [nets, tous.total, par]);
  if (f) for (const e of ['preparation', 'prete', 'remise']) await etape(f.id, e, 'cuisine'); await req('/api/admin/entreprises', { action: 'vendeur', vendeur: VENDEUR }, 'admin'); const i = await req('/api/admin/entreprises', { action: 'emettre', code: 'ACME-01', mois: CR.date.slice(0, 7), adresse: '3 rue du Lac' }, 'admin'); v('one invoice of 140.00', i.b.factures?.length === 1 && i.b.factures[0].total === 14000, [i.s, i.b.erreur]);
  const l = await req('/api/admin/entreprises', null, 'ailleurs'); v('the other shop does not see it', [401, 403].includes(l.s), l.s);
});
W.close(); finir();
