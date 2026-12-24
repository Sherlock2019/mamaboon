// node server/test-livraison.mjs — automatic delivery price (V3): the engine alone, then real orders against a fake address server and a fake Stripe
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { TARIF, tarifDe, tarifer, fraisClient, lireTarif, eligibles } from './livraison.mjs';
let ok = 0, ko = 0; const t = (n, c, x = '') => { c ? ok++ : ko++; if (!c) console.log('FAIL', n, JSON.stringify(x)); };
const refus = f => { try { f(); return false; } catch { return true; } }, non = m => { throw new Error(m); };

/* ── engine: the owner's table with a €5.90 courier (Antibes, Uber) ── */
const A = TARIF('antibes'), S = TARIF('sophia'), prix = p => tarifer(A, 'antibes', 2, p).frais;
for (const [p, f] of [[1400, 590], [1499, 590], [1500, 490], [2499, 490], [2500, 390], [2999, 390], [3000, 290], [3999, 290], [4000, 190], [5999, 190], [6000, 0], [30000, 0], [4200, 190], [7000, 0]]) t(`basket ${p / 100} € → ${f / 100} €`, prix(p) === f, prix(p));
t('MamaBoon part = cost − fee', [1400, 1500, 2500, 3000, 4000, 6000].map(p => tarifer(A, 'antibes', 2, p).aide).join() === '0,100,200,300,400,590');
t('never more than the courier costs', tarifer(S, 'sophia', 2, 1500).frais === 450 && tarifer(S, 'sophia', 2, 1400).frais === 450);
t('Sophia: CycloSophia, the cheapest', tarifer(S, 'sophia', 2, 1500).livreur === 'cyclo'); t('Antibes: Uber Direct', tarifer(A, 'antibes', 2, 1500).livreur === 'uber');
{ const T = structuredClone(A); T.coursiers.cyclo = { actif: true, cout: 1, km: 50, rang: 1 }; t('CycloSophia never at Antibes, even forced in the settings', tarifer(T, 'antibes', 2, 1500).livreur === 'uber' && refus(() => lireTarif(T, 'antibes', non))); }
{ const T = structuredClone(S); T.coursiers.cyclo.actif = false; t('courier unavailable: next one', tarifer(T, 'sophia', 2, 2500).livreur === 'uber'); T.coursiers.uber.actif = false; t('no courier: no price', tarifer(T, 'sophia', 2, 2500) === null); }
t('outside the area: no price', tarifer(A, 'antibes', 5.1, 9000) === null && tarifer(A, 'antibes', 5, 9000) !== null);
t('limit of €6: a €7.50 courier is never free', fraisClient(A, 750, 9000) === 150 && fraisClient(A, 590, 9000) === 0);
{ const x = tarifer(A, 'antibes', 2, 5600); t('next step and free delivery announced', x.prochain.manque === 400 && x.prochain.frais === 0 && x.offert.seuil === 6000, x); const y = tarifer(S, 'sophia', 2, 1400); t('a step that saves nothing is skipped', y.prochain.seuil === 2500, y); t('nothing left above €60', tarifer(A, 'antibes', 2, 6000).prochain === null); }
t('same cost: order of preference', eligibles({ coursiers: { uber: { actif: true, cout: 500, km: 5, rang: 2 }, cyclo: { actif: true, cout: 500, km: 5, rang: 1 } } }, 'sophia', 1)[0].id === 'cyclo');
for (const [n, f] of [['no first step', x => { x.bandes[0].min = 100; }], ['two equal steps', x => { x.bandes[1].min = 0; }], ['decimals', x => { x.bandes[1].frais = 1.5; }], ['negative', x => { x.plafond = -1; }], ['no steps', x => { x.bandes = []; }], ['distance', x => { x.coursiers.uber.km = 'x'; }], ['text price', x => { x.coursiers.uber.cout = '5'; }]]) { const T = structuredClone(A); f(T); t('settings refused: ' + n, refus(() => lireTarif(T, 'antibes', non))); }
t('settings kept', JSON.stringify(lireTarif(structuredClone(A), 'antibes', non)) === JSON.stringify(A)); t('one shop never changes the other', tarifDe({ livraisonAuto: { sophia: { plafond: 1 } } }, 'antibes').plafond === 600 && tarifDe({ livraisonAuto: { sophia: { plafond: 1 } } }, 'sophia').plafond === 1);

/* ── real orders ── */
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'mbl-')), M = fs.mkdtempSync(path.join(os.tmpdir(), 'mblm-')), GEO = { 'pres sophia': [7.039946, 43.6304], 'pres antibes': [7.125497, 43.588], 'loin sophia': [7.039946, 43.8] }, E = { panne: false, st: {}, n: 0 };
const faux = http.createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; const u = new URL(q.url, 'http://x'), rep = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (u.pathname === '/geo') { if (E.panne) return rep({}, 503); const g = GEO[u.searchParams.get('q')]; return rep({ features: g ? [{ properties: { label: u.searchParams.get('q') + ' ok', score: .9, type: 'housenumber', postcode: '06560', city: 'Valbonne', name: '1 rue Test' }, geometry: { coordinates: g } }] : [] }); }
  if (u.pathname === '/v1/checkout/sessions') { const f = new URLSearchParams(b), id = 'cs_' + ++E.n; let s = 0; for (let i = 0; f.get(`line_items[${i}][quantity]`); i++) s += +f.get(`line_items[${i}][quantity]`) * +f.get(`line_items[${i}][price_data][unit_amount]`); E.st[id] = { id, url: 'http://x/' + id, client_reference_id: f.get('client_reference_id'), amount_total: s, currency: 'eur', payment_status: 'unpaid' }; return rep(E.st[id]); }
  if (u.pathname.startsWith('/v1/checkout/sessions/')) return rep(E.st[u.pathname.split('/').pop()]); rep({}, 404); });
await new Promise(r => faux.listen(0, '127.0.0.1', r)); const F = 'http://127.0.0.1:' + faux.address().port;
const PORT = await new Promise(r => { const x = http.createServer().listen(0, '127.0.0.1', () => { const p = x.address().port; x.close(() => r(p)); }); }), U = 'http://127.0.0.1:' + PORT;
const srv = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], { env: { ...process.env, PORT, MB_DATA: D, MB_MAIL_DIR: M, MB_SECRET: 'x'.repeat(40), MB_BASE: U, MB_GEO_API: F + '/geo', MB_STRIPE_API: F } }); let err = ''; srv.stderr.on('data', x => { err += x; });
let cookie = '', n = 0; const J = { 'content-type': 'application/json', 'x-mb': '1' };
const post = async (p, b, adm) => { const r = await fetch(U + p, { method: 'POST', headers: { ...J, 'x-real-ip': '10.3.0.' + (++n % 250), ...(adm ? { cookie } : {}) }, body: JSON.stringify(b) }); return { s: r.status, b: await r.json().catch(() => ({})), r }; }, get = async (p, adm) => (await fetch(U + p, { headers: adm ? { cookie } : {} })).json();
const reglage = fn => { const f = D + '/settings.json', s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}; fn(s); fs.writeFileSync(f, JSON.stringify(s)); }, cmd = id => JSON.parse(fs.readFileSync(`${D}/orders/${id}.json`));
try {
  for (let i = 0; i < 60; i++) { try { await fetch(U + '/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  reglage(s => { s.vente = true; s.ui = 'v3'; s.methodes = { boutique: true }; s.vendables = ['coms-0', 'boissons-0', 'desserts-1']; });
  const lg = await post('/api/admin/login', { nom: 'admin', motdepasse: 'dzien' }); cookie = (lg.r.headers.get('set-cookie') || '').split(';')[0];
  const c0 = (await get('/api/v2/config')).boutiques; t('public config: steps, no courier cost', c0.sophia.tarif.ouvert && c0.sophia.tarif.bandes.length === 6 && !JSON.stringify(c0.sophia.tarif).includes('cout'), c0.sophia.tarif);
  const L = (o = {}) => post('/api/v2/livraison', { boutique: 'antibes', mode: 'auto', adresse: 'pres antibes', sousTotal: 3100, ...o });
  let x = await L(); t('quote', x.b.ok && x.b.frais === 290 && x.b.cout === 590 && x.b.prochain.frais === 190 && !('livreur' in x.b), x.b); t('quote: too far', (await L({ boutique: 'sophia', adresse: 'loin sophia' })).b.raison === 'zone'); t('quote: unknown address', (await L({ adresse: 'zz' })).b.raison === 'adresse');
  E.panne = true; t('address service down: no invented price', (await L({ adresse: 'autre' })).b.raison === 'panne'); E.panne = false;
  const base = async (o = {}) => { const b = { boutique: 'antibes', mode: 'auto', adresse: 'pres antibes', acces: 'Etage 2', nom: 'Test', email: 'a@example.com', tel: '0600000000', cgv: true, methode: 'coursier', cle: 'cle-livraison-0000' + ++n, items: { 'coms-0': 2 }, total: 3390, ...o }, j = (await get('/api/v2/creneaux?b=' + b.boutique)).jours.find(q => q.libres.length > 3); return { date: j.date, heure: j.libres[2], ...b }; };
  x = await post('/api/v2/orders', await base({ details: [{ id: 'coms-0', nom: 'Julie', note: 'sans coriandre' }, { id: 'coms-0', nom: 'Marc' }, { id: 'coms-0', nom: 'Trop' }, { id: 'zzz', nom: 'X' }] })); let o = x.b.id && cmd(x.b.id);
  t('order at the full price, courier chosen by MamaBoon', x.s === 201 && o.frais === 290 && o.total === 3390 && o.statut === 'a_payer' && o.mode === 'livraison' && o.coursier.livreur === 'uber' && o.coursier.prixFixe && !o.coursier.confirme && o.livraison.cout === 590 && o.livraison.aide === 300, x.b); t('names and wishes per meal', o.etiquettes?.length === 2 && /^Julie : .+ \(sans coriandre\)$/.test(o.etiquettes[0]) && /^Marc : /.test(o.etiquettes[1]), o.etiquettes);
  const adm = b => post('/api/admin/v2/orders/' + o.id, b, true); t('kitchen waits until the payment is arranged', (await adm({ cuisine: 'preparation' })).s === 400);
  const pub = await get(`/api/orders/${o.id}?k=${o.jeton}`); t('customer sees the final price', pub.coursier.prixFixe === true && pub.frais === 290 && !JSON.stringify(pub).includes('"aide"'), pub);
  x = await adm({ frais: 99 }); t('the shop cannot raise an accepted price', x.s === 200 && x.b.frais === 290 && x.b.total === 3390 && x.b.coursier.confirme, x.b); t('then cooked', (await adm({ cuisine: 'preparation' })).s === 200);
  for (const [nom, y] of [['total without delivery', { total: 3100 }], ['fee too low', { total: 3290 }], ['too far', { boutique: 'sophia', adresse: 'loin sophia' }], ['no address', { adresse: '' }], ['voucher', { methode: 'ticket' }], ['pay at the shop', { methode: 'boutique' }], ['card not open', { methode: 'stripe' }]]) { const r = await post('/api/v2/orders', await base(y)); t('refused: ' + nom, r.s === 400 || r.s === 409, r); }
  x = await post('/api/v2/orders', await base({ boutique: 'sophia', adresse: 'pres sophia' })); t('Sophia: CycloSophia', x.s === 201 && cmd(x.b.id).coursier.livreur === 'cyclo', x.b);
  x = await post('/api/v2/orders', await base({ items: { 'coms-0': 4 }, total: 6200 })); t('€62: delivery free', x.s === 201 && cmd(x.b.id).frais === 0 && cmd(x.b.id).livraison.aide === 590, x.b);
  { const b = await base(), r = await Promise.all([1, 2, 3].map(() => post('/api/v2/orders', b))); t('three taps, one order', new Set(r.map(q => q.b.id)).size === 1); }
  t('old courier choice: no CycloSophia at Antibes', (await post('/api/v2/orders', await base({ mode: 'coursier', coursier: 'cyclo', total: 3100 }))).s === 409);
  /* settings */
  const T1 = structuredClone(A); T1.bandes[3].frais = 250; t('settings need the admin', (await post('/api/admin/v2/tarif', { boutique: 'antibes', tarif: T1 })).s === 401); t('simulator saves nothing', (await post('/api/admin/v2/tarif', { boutique: 'antibes', tarif: T1, essai: true, km: 2, panier: 3100 }, true)).b.essai.frais === 250 && (await L()).b.frais === 290);
  t('new price saved', (await post('/api/admin/v2/tarif', { boutique: 'antibes', tarif: T1 }, true)).s === 200 && (await L()).b.frais === 250); t('price changed meanwhile: order refused, not raised', (await post('/api/v2/orders', await base())).s === 409);
  { const R0 = (await get('/api/admin/v2/etat', true)).reglages.boutiques.antibes; await post('/api/admin/v2/reglages', { boutique: 'antibes', reglages: R0 }, true); t('saving the other settings keeps the delivery prices', (await L()).b.frais === 250); }
  await post('/api/admin/v2/tarif', { boutique: 'antibes', tarif: { ...T1, actif: false } }, true); t('switched off by the shop', (await L()).b.raison === 'suspendu' && !(await get('/api/v2/config')).boutiques.antibes.tarif.ouvert && (await get('/api/v2/config')).boutiques.sophia.tarif.ouvert);
  await post('/api/admin/v2/tarif', { boutique: 'antibes', tarif: A }, true);
  /* cards open: paid online, nothing left to arrange */
  await post('/api/admin/keys/stripe', { secretKey: 'sk_live_bon' }, true); reglage(s => { s.methodes.stripe = true; s.v2 = { ...(s.v2 || {}), boutiques: { ...(s.v2?.boutiques || {}), antibes: { ...(s.v2?.boutiques?.antibes || {}), carte: true } } }; });
  t('cards open: no more payment to arrange', (await post('/api/v2/orders', await base())).s === 400); x = await post('/api/v2/orders', await base({ methode: 'stripe' })); o = x.b.id && cmd(x.b.id); t('card: the full price with delivery', x.s === 201 && o.statut === 'attente' && E.st[o.paiement.ref].amount_total === 3390 && o.coursier.confirme, [x.b, E.st]);
  E.st[o.paiement.ref].payment_status = 'paid'; await adm({}); await post('/api/admin/orders/' + o.id, { verifier: true }, true); t('paid: the kitchen can start', cmd(o.id).statut === 'payee' && (await adm({ cuisine: 'preparation' })).s === 200, cmd(o.id));
  t('no server error', !/Error|error:/.test(err.replace(/geocodage.*/g, '')), err.slice(0, 500));
} catch (e) { ko++; console.log(e, err.slice(0, 1200)); }
console.log(ok, 'ok', ko, 'failed'); srv.kill(); faux.close(); fs.rmSync(D, { recursive: true, force: true }); fs.rmSync(M, { recursive: true, force: true }); process.exit(ko ? 1 : 0);
