// node server/test-points.mjs: Club points and card, the owner's own customer group, ingredients reserved across channels (no network, no real e-mail)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net'; import { spawn } from 'node:child_process';
import { creerPoints } from './points.mjs'; import { creerClub } from './club.mjs';
let ok = 0, ko = 0; const t = (nom, c, x = '') => { c ? ok++ : (ko++, console.log('FAIL', nom, (typeof x === 'string' ? x : JSON.stringify(x) || '').slice(0, 600))); };
class Err extends Error { constructor(s, m) { super(m); this.status = s; } }
const ecrire = (f, o) => fs.writeFileSync(f, JSON.stringify(o)), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mbpt-')), dit = f => { try { f(); return 200; } catch (e) { return e.status || 'crash ' + e.message; } };
const JOUR = 864e5, ici = (j = 0) => new Date(Date.now() - j * JOUR).toISOString();

/* ── the ledger alone ── */
{ const S = { club: {} }, L = [], C = [{ id: 'anna', prenom: 'Anna', tel: '06 12 34 56 78' }, { id: 'bob', prenom: 'Bob', tel: '+33612000000' }, { id: 'cha', prenom: 'Cha', tel: '0612000000' }], P = creerPoints({ Err, SECRET: 'x'.repeat(40), toutes: () => L, reglages: () => S, comptes: () => C });
  const o = x => { const y = { id: 'MB-' + L.length, compte: 'anna', total: 2040, statut: 'retiree', creeLe: ici(), payeLe: ici(), ...x }; L.push(y); return y; };
  const a = o({}); t('20.40 gives 20 points', P.solde('anna') === 20, P.livre('anna')); o({ test: true }); o({ payeLe: '', statut: 'attente' }); t('a test order or an unpaid one gives nothing', P.solde('anna') === 20);
  S.club.recompense = { points: 10, cents: 200 }; const code = P.carteDe('anna'); t('the card is a short code, always the same, one per member', /^MBC-[A-Z2-9]{8}$/.test(code) && code === P.carteDe('anna') && code !== P.carteDe('bob'), code);
  t('the counter sees the first name and the points, nothing else', JSON.stringify(Object.keys(P.pourCaisse({ code })).sort()) === '["carte","points","possible","prenom","recompense"]' && P.pourCaisse({ code: code.toLowerCase() }).possible === true, P.pourCaisse({ code }));
  t('a phone number finds the card, only to earn', P.pourCaisse({ tel: '+33 6 12 34 56 78' }).prenom === 'Anna' && P.pourCaisse({ tel: '0612345678' }).possible === false && dit(() => P.prendre({ tel: '0612345678' }, 10, 1500)) === 403);
  t('two accounts with one number, an unknown number, a wrong card', dit(() => P.trouver({ tel: '0612000000' })) === 404 && dit(() => P.trouver({ tel: '0699999999' })) === 404 && dit(() => P.trouver({ code: 'MBC-AAAAAAAA' })) === 404 && dit(() => P.trouver({})) === 404);
  t('only the exact reward, on a larger order', dit(() => P.prendre({ code }, 5, 1500)) === 409 && dit(() => P.prendre({ code }, 10, 200)) === 400 && P.prendre({ code }, 10, 1500).cents === 200);
  const b = o({ total: 1300, remise: { points: 10, cents: 200, caisse: true }, payeLe: ici() }); t('10 points spent, 13 earned: 23 left', P.solde('anna') === 23, P.livre('anna'));
  b.statut = 'annulee'; b.annulation = { le: ici() }; t('that order cancelled: the points come back, what it earned goes', P.solde('anna') === 20, P.livre('anna'));
  a.remboursements = [{ cents: 350, le: ici() }]; t('3.50 refunded: 16 points stay', P.solde('anna') === 16); a.rembourseLe = ici(); t('all refunded: 0', P.solde('anna') === 0, P.livre('anna'));
  const v = o({ total: 1300, remise: { points: 10, cents: 200 }, payeLe: '', statut: 'attente', creeLe: ici(1) }); t('a payment never finished does not keep the points', P.solde('anna') === 0); v.creeLe = ici(); t('while it is open, they are taken', P.solde('anna') === -10);
  S.club.recompense = null; t('reward closed', dit(() => P.prendre({ code }, 10, 1500)) === 409 && P.pourCaisse({ code }).possible === false); }

/* ── the owner's group: at least 3 orders and 50 € in 30 days (T20) ── */
{ const D = tmp(), L = [], C = ['trois', 'deux', 'juste', 'vieux'].map(id => ({ id, prenom: id, email: id + '@example.com', creeLe: ici(90) })), S = {}; ecrire(D + '/clients.json', C);
  const cmd = (compte, total, j = 1) => { const o = { id: 'MB-' + L.length, compte, total, statut: 'retiree', methode: 'boutique', creeLe: ici(j), payeLe: ici(j), boutique: 'sophia', lignes: [{ id: 'coms-0', nom: 'Cơm', q: 1, cents: total }], client: {} }; L.push(o); return o; };
  const club = creerClub({ toutes: () => L, ventesImportees: () => ({ lignes: [] }), reglages: () => S, sauver: f => f(S), Err, DATA: D, CARTE: [], FORMULES: [], MENUS_EQUIPE: [] }), dedans = () => { const x = club.tableau(); return x.clients.filter(c => c.segments.includes(x.regles.groupe.nom)).map(c => c.nom).sort().join(); };
  const dernier = [2000, 2000, 1000].map(c => cmd('trois', c))[2]; cmd('deux', 3000); cmd('deux', 3000); [2000, 2000, 999].forEach(c => cmd('juste', c)); [2000, 2000].forEach(c => cmd('vieux', c)); cmd('vieux', 2000, 31);
  t('3 orders and 50.00 in; 2 and 60, 3 and 49.99, too old: out', dedans() === 'trois', dedans()); dernier.remboursements = [{ cents: 100, le: ici() }]; t('one euro refunded: out', dedans() === '');
  t('the rule and its dates are shown', (g => g.visites === 3 && g.euros === 50 && g.jours === 30 && /^\d{4}-\d\d-\d\d$/.test(g.du) && g.du < g.au)(club.tableau().regles.groupe)); const R = { statuts: [{ nom: 'Discovery', seuil: 0 }, { nom: 'Jade', seuil: 300 }], pointsParEuro: 1 }, G = { nom: 'Mes habitués', jours: 30, visites: 2, euros: 60 };
  club.regler({ ...R, groupe: G }); t('another rule: other people', dedans() === 'deux' && club.tableau().regles.groupe.nom === 'Mes habitués', dedans());
  for (const [k, x] of [['no name', { nom: ' ' }], ['a name already used', { nom: 'VIP' }], ['no order', { visites: 0 }], ['days', { jours: 400 }], ['money', { euros: -1 }]]) t('group refused: ' + k, dit(() => club.regler({ ...R, groupe: { ...G, ...x } })) === 400);
  t('reward refused', dit(() => club.regler({ ...R, recompense: { points: 0, euros: 5 } })) === 400 && dit(() => club.regler({ ...R, recompense: { points: 100, euros: 0 } })) === 400); club.regler({ ...R, recompense: null }); t('reward closed by the owner, the group stays', club.tableau().regles.recompense === null && club.tableau().regles.groupe.nom === 'Mes habitués'); }

/* ── through the server ── */
const D = tmp(), PORT = await new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); }), U = 'http://127.0.0.1:' + PORT;
ecrire(D + '/settings.json', { vente: true, methodes: { boutique: true }, vendables: ['coms-0', 'coms-2', 'boissons-0', 'boons-0'], ui: 'v3', club: { recompense: { points: 10, cents: 200 } } });
let err = ''; const srv = spawn(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'server.mjs')], { env: { ...process.env, MB_ZELTY: '0', PORT, MB_DATA: D, MB_MAIL_DIR: tmp(), MB_SECRET: 'x'.repeat(40), MB_BASE: U } }); srv.stderr.on('data', x => { err += x; });
const ck = {}; let ip = 0; const req = async (p, b, qui) => { const r = await fetch(U + p, { method: b ? 'POST' : 'GET', headers: { ...(b ? { 'content-type': 'application/json', 'x-mb': '1' } : {}), 'x-real-ip': '10.4.0.' + (++ip % 250), ...(qui && ck[qui] ? { cookie: ck[qui] } : {}) }, body: b && JSON.stringify(b) }), c = r.headers.get('set-cookie'); if (c && qui && !c.startsWith('mb_equipe=')) ck[qui] = c.split(';')[0]; return { s: r.status, b: await r.json().catch(() => null) }; };
try {
  for (let i = 0; i < 80; i++) { try { await fetch(U + '/api/health'); break; } catch { await new Promise(r => setTimeout(r, 50)); } }
  await req('/api/admin/login', { nom: 'admin', motdepasse: 'dzien' }, 'admin'); await req('/api/admin/utilisateurs', { action: 'creer', nom: 'linh', motdepasse: 'linh-mdp', role: 'utilisateur', boutique: 'sophia', sections: ['appcaisse', 'appcuisine'] }, 'admin'); await req('/api/cuisine/connexion', { nom: 'linh', motdepasse: 'linh-mdp' }, 'linh');
  await req('/api/compte/creer', { prenom: 'Anna', nom: 'Test', email: 'anna@example.com', tel: '0600000001', motdepasse: 'motdepasse-1A', cgv: true }, 'anna'); const moi = async () => (await req('/api/compte', null, 'anna')).b, m0 = await moi(), code = m0?.club?.carte;
  t('« Mon compte » has the card', /^MBC-/.test(code || '') && m0.club.solde === 0 && m0.club.recompense.points === 10, m0);
  const plats = (await req('/api/cuisine/carte', null, 'linh')).b.groupes.flatMap(g => g.plats), prix = id => plats.find(p => p.id === id)?.cents, somme = i => Object.entries(i).reduce((x, [id, q]) => x + prix(id) * q, 0);
  const vente = (items, plus = {}) => req('/api/cuisine/caisse', { cle: 'k' + Math.random(), boutique: 'sophia', items, total: somme(items), service: 'place', nom: '', tel: '', email: '', note: '', heure: '', paiement: 'especes', paiements: [{ moyen: 'especes', cents: plus.total ?? somme(items) }], ...plus }, 'linh');
  const lireC = () => req('/api/cuisine/carte-club', { code }, 'linh'); t('the card is for the team only', (await req('/api/cuisine/carte-club', { code })).s === 401);
  const v1 = await vente({ 'coms-0': 2 }, { club: { code } }), gagne = Math.floor(somme({ 'coms-0': 2 }) / 100), c1 = await lireC(); t('a counter sale with the card gives its points', v1.s === 201 && c1.b?.points === gagne && c1.b.possible === true, [v1, c1]);
  const I = { 'coms-0': 1 }, T = somme(I); t('a reward without the card, or with a %, is refused', (await vente(I, { points: 10, total: T - 200 })).s === 400 && (await vente(I, { club: { tel: '0600000001' }, points: 10, total: T - 200 })).s === 403 && (await vente(I, { club: { code }, points: 10, remise: 10, total: T - 200 })).s === 400);
  /* paid later, so nothing is earned in between: spend down to one last reward, then ask for it on two tills at the same moment */
  const tard = { club: { code }, points: 10, total: T - 200, paiement: '', paiements: [] }; let n = 0; while ((await lireC()).b.points >= 20 && n++ < 9) await vente(I, tard);
  const avant = (await lireC()).b.points, deux = await Promise.all([1, 2].map(() => vente(I, tard))), oks = deux.filter(r => r.s === 201); t('one reward left, two tills at once: used exactly once', avant >= 10 && avant < 20 && oks.length === 1 && deux.some(r => r.s === 409) && (await lireC()).b.points === avant - 10, [avant, deux.map(r => [r.s, r.b?.erreur])]);
  const o = JSON.parse(fs.readFileSync(`${D}/orders/${oks[0].b.id}.json`)); t('the discount is on the order, with the points', o.total === T - 200 && o.remise.points === 10 && o.remise.cents === 200 && !!o.compte, o.remise); t('the movements are in « Mon compte »', (await moi()).club.livre.some(l => l.type === 'utilise' && l.points === -10));
  const re = (await moi()).commandes.find(c => c.encore)?.encore; t('« Commander à nouveau » carries the old prices', /^coms-0\.\d+/.test(re?.p || '') && Number(re.p.split('.')[1]) === prix('coms-0'), re);

  /* ── ingredients: the last shared 100 g is sold once, whatever the channel (T12, E04) ── */
  const G = {}, noms = Object.fromEntries(plats.map(p => [p.id, p.nom])); G.ingredients = [{ id: 'poulet', nom: 'Poulet', unite: 'kg', stock: 2, stocks: { sophia: 2, antibes: 0 }, prix: 8, fournisseur: '', delai: 1, lot: 0, rendement: 100, dlc: '' }]; G.preparations = []; G.commandes = [];
  G.recettes = ['coms-0', 'coms-2'].map((id, i) => ({ id: 'r' + i, nom: noms[id], platId: id, portions: 1, lignes: [['poulet', 0.1]] })); G.reglages = { ...(G.reglages || {}), cuisine: true, demo: false }; ecrire(D + '/gestion.json', G);
  const res = async () => (await req('/api/admin/ingredients-reserves', null, 'admin')).b, ligne = r => r.boutiques.find(b => b.id === 'sophia').lignes[0]; const r0 = await res(), l0 = ligne(r0);
  t('on hand, promised, free', r0.suivi === true && r0.actif === true && l0 && l0.la === 2 && l0.promis > 0 && Math.abs(l0.libre - (2 - l0.promis)) < 1e-9, r0);
  const reste = Math.round(l0.libre * 10), v3 = await vente({ 'coms-0': reste - 1 }); t('all but one portion sold', v3.s === 201 && Math.abs(ligne(await res()).libre - 0.1) < 1e-9, [v3, await res()]);
  const trois = await Promise.all([vente({ 'coms-0': 1 }), vente({ 'coms-2': 1 }), vente({ 'coms-0': 1 })]); t('the last 100 g: one order in three, two dishes', trois.filter(r => r.s === 201).length === 1 && trois.filter(r => r.s === 409).every(r => /ingrédients/.test(r.b.erreur)), trois.map(r => [r.s, r.b?.erreur]));
  t('a dish without that ingredient still sells', (await vente({ 'boissons-0': 1 })).s === 201); t('the shelf has not moved: the kitchen takes it out', ligne(await res()).la === 2 && Math.abs(ligne(await res()).libre) < 1e-9);
  t('only the owner may open it', (await req('/api/admin/ingredients-reserves', { actif: false })).s === 401 && (await req('/api/admin/ingredients-reserves', { actif: 'non' }, 'admin')).s === 400); await req('/api/admin/ingredients-reserves', { actif: false }, 'admin'); t('switched off: orders pass again', (await vente({ 'coms-2': 1 })).s === 201);
} catch (e) { t('run', false, e.stack); } finally { srv.kill(); }
if (err) console.log(err.slice(0, 900)); console.log(`${ok} ok, ${ko} failed`); process.exit(ko ? 1 : 0);
