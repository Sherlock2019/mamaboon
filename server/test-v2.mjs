// node server/test-v2.mjs — V2 checkout against fake Stripe, Mollie, HubRise and address servers (no real money, no network)
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'mb2-')), PORT = 18996, U = `http://127.0.0.1:${PORT}`, F = 'http://127.0.0.1:18997';
let ok = 0, ko = 0; const t = (n, c, x = '') => { c ? ok++ : ko++; if (!c) console.log('FAIL', n, JSON.stringify(x)); };
const E = { stripe: {}, mollie: {}, hub: [], hubPanne: false, geoPanne: false, creations: 0, n: 0 };
/* 1 km north ≈ 0.009° of latitude */
const GEO = { 'pres sophia': [7.039946, 43.6304, '06560'], 'moyen sophia': [7.039946, 43.6574, '06560'], 'loin sophia': [7.039946, 43.8, '06560'], 'pres antibes': [7.125497, 43.588, '06600'] };
const faux = http.createServer(async (q, r) => {
  const c = []; for await (const x of q) c.push(x); const b = Buffer.concat(c).toString(), u = new URL(q.url, 'http://x'), p = u.pathname, rep = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (p === '/geo') { if (E.geoPanne) return rep({}, 503); const g = GEO[u.searchParams.get('q')]; return rep({ features: g ? [{ properties: { label: u.searchParams.get('q') + ' (verifiee)', score: .95, type: 'housenumber', postcode: g[2], city: 'Valbonne', name: '1 rue Test' }, geometry: { coordinates: [g[0], g[1]] } }] : [] }); }
  if (p === '/v1/checkout/sessions') { E.creations++; const f = new URLSearchParams(b), id = 'cs_' + ++E.n; let s = 0; for (let i = 0; f.get(`line_items[${i}][quantity]`); i++) s += +f.get(`line_items[${i}][quantity]`) * +f.get(`line_items[${i}][price_data][unit_amount]`); E.stripe[id] = { id, url: F + '/pay/' + id, client_reference_id: f.get('client_reference_id'), amount_total: s, currency: 'eur', payment_status: 'unpaid' }; return rep(E.stripe[id]); }
  if (p.startsWith('/v1/checkout/sessions/')) return rep(E.stripe[p.split('/').pop()]);
  if (p === '/v2/payments') { E.creations++; const o = JSON.parse(b), id = 'tr_' + ++E.n; E.mollie[id] = { id, ...o, status: 'open', _links: { checkout: { href: F + '/m/' + id } }, idem: q.headers['idempotency-key'] }; return rep(E.mollie[id]); }
  if (p.startsWith('/v2/payments/')) return rep(E.mollie[p.split('/').pop()]);
  if (p === '/auth/token') return rep({ access_token: 'hubtok', location_id: 'l1', location_name: 'Sophia' });
  if (p === '/hub/location/orders') { if (E.hubPanne) return rep({}, 503); if (q.method === 'GET') return rep(E.hub.filter(x => x.private_ref === u.searchParams.get('private_ref'))); E.hub.push({ id: 'h' + E.hub.length, ...JSON.parse(b) }); return rep(E.hub.at(-1)); }
  rep({}, 404);
}).listen(18997);
const srv = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], { env: { ...process.env, PORT, MB_DATA: D, MB_SECRET: 'x'.repeat(40), MB_BASE: U, MB_GEO_API: F + '/geo', MB_STRIPE_API: F, MB_MOLLIE_API: F, MB_HUBRISE_API: F + '/hub', MB_HUBRISE_AUTH: F + '/auth', MB_HUBRISE_ATTENTE: '10' } });
let err = ''; srv.stderr.on('data', x => { err += x; });
let cookie = '', ipn = 0; const J = { 'content-type': 'application/json', 'x-mb': '1' };
const post = async (p, b, adm = false) => { const r = await fetch(U + p, { method: 'POST', headers: { ...J, 'x-real-ip': '10.0.' + (++ipn >> 8) + '.' + (ipn & 255), ...(adm ? { cookie } : {}) }, body: JSON.stringify(b) }); return { s: r.status, b: await r.json().catch(() => ({})), r }; };
const get = async (p, adm = false) => { const r = await fetch(U + p, { headers: adm ? { cookie } : {}, redirect: 'manual' }); return { s: r.status, b: r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text() }; };
const reglage = fn => { const f = D + '/settings.json', s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}; fn(s); fs.writeFileSync(f, JSON.stringify(s)); };
const cmd = id => JSON.parse(fs.readFileSync(`${D}/orders/${id}.json`)); const nbCmd = () => fs.readdirSync(D + '/orders').length; let nc = 0;
const creneau = async (b, m = 'retrait', i = 0) => { const j = (await get(`/api/v2/creneaux?b=${b}&mode=${m}`)).b.jours.find(x => x.libres.length > 3); return { date: j.date, heure: j.libres[i] }; };
const base = async (o = {}) => { const b = { boutique: 'sophia', mode: 'retrait', nom: 'Test Client', email: 'test@example.com', tel: '0600000000', cgv: true, methode: 'boutique', cle: 'cle-de-test-0000' + ++nc, items: { 'coms-0': 2 }, total: 3100, ...o }; return { ...(await creneau(b.boutique, b.mode, 2)), ...b }; };
try {
  for (let i = 0; i < 50; i++) { try { await fetch(U + '/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const tous = ['coms-0', 'coms-2', 'boons-1', 'banhmi-2', 'boissons-0', 'entrees-1', 'desserts-1'];
  reglage(s => { s.vente = true; s.methodes = { boutique: true }; s.vendables = tous; });
  /* version switch */
  t('V1 by default', (await get('/api/ui.js')).b.includes('A="v1"')); t('V1 config unchanged', (await get('/api/config')).b.vente === true);
  t('switch needs the admin', (await post('/api/admin/v2/ui', { ui: 'v2' })).s === 401);
  t('preview visitor cannot order', (await post('/api/v2/orders', await base())).s === 403); t('nothing stored', nbCmd() === 0);
  const lg = await post('/api/admin/login', { nom: 'admin', motdepasse: 'dzien' }); cookie = (lg.r.headers.get('set-cookie') || '').split(';')[0]; t('login', lg.s === 200);
  /* test order in preview, with the simulator: refuse, retry, accept */
  let x = await post('/api/v2/orders', await base({ methode: 'simu' }), true); t('preview test order', x.s === 201 && /pay\/simu\/start/.test(x.b.url) && cmd(x.b.id).test === true, x.b);
  const simu = r => fetch(U + '/api/pay/simu/fin', { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ id: x.b.id, k: x.b.k, r }) });
  t('simulator page', (await get(x.b.url.replace(U, ''))).b.includes('Aucun argent réel')); await simu('non'); t('declined: not paid', cmd(x.b.id).statut === 'attente'); let y = await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); t('declined: retry on the same order', y.b.url === x.b.url, y.b); await simu('ok'); t('accepted after retry', cmd(x.b.id).statut === 'payee' && cmd(x.b.id).test);
  t('test order hidden from sales', Object.keys((await get('/api/admin/v2/etat', true)).b.ventes).length === 0);
  t('V1 still orders', (await post('/api/admin/v2/ui', { ui: 'v9' }, true)).s === 400); t('switch to V2', (await post('/api/admin/v2/ui', { ui: 'v2' }, true)).b.ui === 'v2' && (await get('/api/ui.js')).b.includes('A="v2"'));
  t('simulator refused to customers', (await post('/api/v2/orders', await base({ methode: 'simu' }))).s === 400);
  /* pickup at both shops */
  x = await post('/api/v2/orders', await base()); t('Sophia pickup, pay at shop', x.s === 201 && cmd(x.b.id).statut === 'a_payer' && cmd(x.b.id).boutique === 'sophia' && cmd(x.b.id).total === 3100 && !cmd(x.b.id).payeLe, x.b);
  x = await post('/api/v2/orders', await base({ boutique: 'antibes' })); t('Antibes pickup', x.s === 201 && cmd(x.b.id).boutique === 'antibes', x.b);
  x = await post('/api/v2/orders', { ...(await base()), heure: 'asap', date: (await get('/api/v2/creneaux?b=sophia')).b.jours.find(j => j.libres.length).date }); t('as soon as possible', x.s === 201 && /^\d\d:\d\d$/.test(cmd(x.b.id).heure), x.b);
  /* the server decides the price */
  t('price tampering refused', (await post('/api/v2/orders', await base({ total: 100 }))).s === 409); t('unknown dish refused', (await post('/api/v2/orders', await base({ items: { zzz: 1 } }))).s === 409); t('closed hour refused', (await post('/api/v2/orders', await base({ heure: '03:00' }))).s === 409); t('terms needed', (await post('/api/v2/orders', await base({ cgv: false }))).s === 400);
  t('card closed by default', (await post('/api/v2/orders', await base({ methode: 'stripe' }))).s === 400);
  /* double tap and lost connection */
  const dbl = await base(), av = nbCmd(), [a, b] = await Promise.all([post('/api/v2/orders', dbl), post('/api/v2/orders', dbl)]), c = await post('/api/v2/orders', dbl); t('same basket sent three times = one order', a.b.id === b.b.id && b.b.id === c.b.id && nbCmd() === av + 1, [a.b, b.b, c.b]);
  /* team of 12: 8 com Saigon + 4 com Dalat */
  const P = async () => Object.fromEntries((await get('/api/admin/state', true)).b.produits.map(p => [p.id, p.prix])); const pr = await P(), u12 = Math.round((pr['coms-0'] + pr['boissons-0']) * 90), v12 = Math.round((pr['coms-2'] + pr['boissons-0']) * 90);
  x = await post('/api/v2/orders', await base({ items: { 'eq-com-0': 8, 'eq-com-1': 4 }, total: u12 * 8 + v12 * 4, societe: 'ACME', etiquettes: ['Anna', 'Bao'] })); t('team of 12 with 10% off', x.s === 201 && cmd(x.b.id).total === 19440 && cmd(x.b.id).etiquettes.length === 2, [x.b, u12]);
  t('team of 11 refused', (await post('/api/v2/orders', await base({ items: { 'eq-com-0': 11 }, total: u12 * 11 }))).s === 409);
  /* settings */
  const R0 = (await get('/api/admin/v2/etat', true)).b.reglages.boutiques.sophia, regler = async (o, l = {}) => (await post('/api/admin/v2/reglages', { boutique: 'sophia', reglages: { ...R0, ...o, livraison: { ...R0.livraison, ...l } } }, true));
  t('settings need the admin', (await post('/api/admin/v2/reglages', { boutique: 'sophia', reglages: R0 })).s === 401); t('bad settings refused', (await regler({ cmdMax: 0 })).s === 400 && (await regler({}, { zones: [] })).s === 400);
  { const c = [{ texte: 'Très bon, service rapide.', nom: 'Test A.', note: 5, mois: '2026-12' }]; { const n = (await get('/api/v2/config')).b.boutiques, q = k => n[k].citations.map(x => x.nom).join(); t('review quotes: the owner’s real reviews by default', q('antibes') === 'Linnea Rosén,Eliza Clotea,Ava Johns' && q('sophia') === 'Linnea Rosén,Eliza Clotea', [q('antibes'), q('sophia')]); } t('review quotes can be emptied', (await regler({ citations: [] })).s === 200 && (await get('/api/v2/config')).b.boutiques.sophia.citations.length === 0); t('review quotes saved and public', (await regler({ citations: c })).s === 200 && JSON.stringify((await get('/api/v2/config')).b.boutiques.sophia.citations) === JSON.stringify(c)); t('bad review quotes refused', (await regler({ citations: [{ texte: 'x', nom: '', note: 5 }] })).s === 400 && (await regler({ citations: [{ texte: 'x', nom: 'A', note: 9 }] })).s === 400 && (await regler({ citations: Array(9).fill(c[0]) })).s === 400); await regler({}); }
  await regler({ indispo: ['coms-0'] }); t('dish unavailable at this shop', (await post('/api/v2/orders', await base())).s === 409); t('also inside a team menu', (await post('/api/v2/orders', await base({ items: { 'eq-com-0': 4 }, total: u12 * 4 }))).s === 409); t('still sold at the other shop', (await post('/api/v2/orders', await base({ boutique: 'antibes' }))).s === 201);
  /* full slot */
  await regler({ cmdMax: 1 }); const p1 = await base(), q1 = { ...p1, cle: 'cle-de-test-autre-1', ...(await creneau('sophia', 'retrait', 3)) }; t('last place taken', (await post('/api/v2/orders', q1)).s === 201); x = await post('/api/v2/orders', { ...q1, cle: 'cle-de-test-autre-2' }); t('full slot refused with another time', x.s === 409 && /complet/.test(x.b.erreur) && /Prochain créneau/.test(x.b.erreur), x.b);
  { const z = { ...(await base()), ...(await creneau('sophia', 'retrait', 1)) }, r = await Promise.all([1, 2, 3].map(i => post('/api/v2/orders', { ...z, cle: 'cle-course-00000-' + i }))); t('three at once, one place: one order', r.filter(q => q.s === 201).length === 1, r.map(q => q.s)); }
  const demain = (await creneau('sophia')).date; await regler({ fermetures: [demain] }); t('closing day', !(await get('/api/v2/creneaux?b=sophia')).b.jours.some(j => j.date === demain)); await regler({});
  /* delivery */
  const liv = (adresse, sousTotal = 5000, m = 'livraison') => post('/api/v2/livraison', { boutique: 'sophia', mode: m, adresse, sousTotal }).then(r => r.b);
  t('delivery closed until prices are approved', (await liv('pres sophia')).raison === 'fermee');
  reglage(s => { s.methodes.stripe = s.methodes.mollie = true; }); for (const [f, v] of [['stripe', { secretKey: 'sk_live_bon' }], ['mollie', { apiKey: 'live_bon' }]]) await post('/api/admin/keys/' + f, v, true); reglage(s => { s.methodes.stripe = s.methodes.mollie = true; });
  await regler({ carte: true, cmdMax: 50, repasMax: 900 }, { approuve: true });
  let d = await liv('pres sophia'); t('zone 1', d.ok && d.zone === 'Zone 1' && d.frais === 290 && d.manque === 0, d); d = await liv('moyen sophia', 2000); t('zone 2 and minimum', d.ok && d.frais === 490 && d.manque === 500, d); d = await liv('loin sophia'); t('outside the zone', !d.ok && d.raison === 'zone', d); t('unknown address', (await liv('nulle part')).raison === 'adresse');
  E.geoPanne = true; t('address service down', (await liv('autre rue')).raison === 'panne'); E.geoPanne = false;
  const L = async (o = {}) => base({ mode: 'livraison', adresse: 'pres sophia', methode: 'stripe', total: 3390, ...o });
  t('pay at shop refused for a delivery', (await post('/api/v2/orders', await L({ methode: 'boutique' }))).s === 400); t('fee cannot be skipped', (await post('/api/v2/orders', await L({ total: 3100 }))).s === 409); t('outside the zone refused', (await post('/api/v2/orders', await L({ adresse: 'loin sophia' }))).s === 409); t('below minimum refused', (await post('/api/v2/orders', await L({ items: { 'boissons-0': 1 }, total: 540 }))).s === 409);
  t('office delivery minimum', (await post('/api/v2/orders', await L({ mode: 'entreprise', societe: 'ACME', total: 3100 }))).s === 409);
  /* till link */
  await post('/api/admin/keys/hubrise', { clientId: 'hid', clientSecret: 'sec' }, true); const co = await post('/api/admin/hubrise/connecter', { boutique: 'sophia' }, true); await get('/api/hubrise/retour?code=bon&state=' + new URL(co.b.url).searchParams.get('state')); await post('/api/admin/hubrise/refs', { boutique: 'sophia', refs: { 'coms-0': 'CS' } }, true); await post('/api/admin/hubrise/actif', { actif: true }, true);
  /* card: one charge, one order, one ticket */
  x = await post('/api/v2/orders', await L()); const o1 = cmd(x.b.id), ref = o1.paiement?.ref; t('card order waits for payment', x.s === 201 && o1.statut === 'attente' && E.stripe[ref]?.amount_total === 3390, x.b); t('not in the kitchen before payment', E.hub.length === 0);
  const nC = E.creations; y = await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); t('retry keeps the same payment page', y.b.url === x.b.url && E.creations === nC); t('retry needs the order key', (await post(`/api/v2/orders/${x.b.id}/payer`, { k: 'faux' })).s === 404);
  t('unpaid order cannot be prepared', (await post('/api/admin/v2/orders/' + x.b.id, { cuisine: 'preparation' }, true)).s === 400);
  E.stripe[ref].amount_total = 100; await new Promise(r => setTimeout(r, 3100)); await get(`/api/orders/${x.b.id}?k=${x.b.k}`); E.stripe[ref].payment_status = 'paid'; await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); t('wrong amount is not a payment', !cmd(x.b.id).payeLe); E.stripe[ref].amount_total = 3390;
  await Promise.all([1, 2, 3].map(() => post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }))); await new Promise(r => setTimeout(r, 400)); t('paid once', cmd(x.b.id).statut === 'payee' && cmd(x.b.id).journal.filter(j => /confirmé/.test(j.texte)).length === 1); t('one kitchen ticket, with delivery address and fee', E.hub.length === 1 && E.hub[0].service_type === 'delivery' && E.hub[0].charges[0].price === '2.90 EUR' && E.hub[0].customer.address_1 === '1 rue Test', E.hub[0]);
  y = await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); t('a paid order never goes back to payment', /commande\.html/.test(y.b.url));
  const pub = (await get(`/api/orders/${x.b.id}?k=${x.b.k}`)).b; t('tracking page data', pub.v2 && pub.suivi.cuisine === 'recue' && pub.frais === 290 && !JSON.stringify(pub).includes('test@example.com'), pub);
  /* till down: the paid order stays, then goes through, without a new charge */
  E.hubPanne = true; x = await post('/api/v2/orders', await L()); E.stripe[cmd(x.b.id).paiement.ref].payment_status = 'paid'; await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); await new Promise(r => setTimeout(r, 500)); t('till down: paid order kept and flagged', cmd(x.b.id).statut === 'payee' && cmd(x.b.id).envoi?.etat === 'erreur', cmd(x.b.id).envoi); E.hubPanne = false; const nC2 = E.creations; await post('/api/admin/hubrise/envoyer', { id: x.b.id }, true); await post('/api/admin/hubrise/envoyer', { id: x.b.id }, true); t('sent later, one ticket, no new charge', E.hub.length === 2 && E.creations === nC2);
  /* courier failure */
  const adm = b => post('/api/admin/v2/orders/' + x.b.id, b, true); t('courier needed first', (await adm({ livraison: 'en_route' })).s === 400); await adm({ livreur: 'cyclo' }); await adm({ livraison: 'reservee' }); await adm({ livraison: 'echec' }); await adm({ livreur: 'maison' }); t('courier failure: another courier, no new charge', (await adm({ livraison: 'en_route' })).b.suivi.livreur === 'maison' && E.creations === nC2); t('bad tracking link refused', (await adm({ lien: 'javascript:alert(1)' })).s === 400); t('delivered closes the order', (await adm({ livraison: 'livree' })).b.statut === 'retiree');
  /* Mollie: a new page only once the old one is dead */
  x = await post('/api/v2/orders', await base({ methode: 'mollie' })); const m1 = cmd(x.b.id).paiement.ref; y = await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); t('mollie open: same page', y.b.url === x.b.url); E.mollie[m1].status = 'failed'; y = await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); const m2 = cmd(x.b.id).paiement.ref; t('mollie failed: new page', y.b.url !== x.b.url && m2 !== m1 && E.mollie[m2].idem !== E.mollie[m1].idem); E.mollie[m2].status = 'paid'; await get(`/api/orders/${x.b.id}?k=${x.b.k}`); await post(`/api/v2/orders/${x.b.id}/payer`, { k: x.b.k }); t('mollie paid after retry', cmd(x.b.id).statut === 'payee');
  /* invoice, quotes */
  t('invoice refused without a code', (await post('/api/v2/orders', await base({ methode: 'facture' }))).s === 403); await post('/api/admin/v2/reglages', { entreprises: [{ nom: 'ACME', code: 'ACME-2026' }] }, true); x = await post('/api/v2/orders', await base({ methode: 'facture', codeEntreprise: 'acme-2026' })); t('approved company on invoice', x.s === 201 && cmd(x.b.id).statut === 'a_payer' && cmd(x.b.id).client.societe === 'ACME', x.b); t('codes never public', !JSON.stringify((await get('/api/v2/config')).b).includes('ACME'));
  t('quote request', (await post('/api/v2/devis', { boutique: 'sophia', nom: 'A', email: 'a@example.com', personnes: 120 })).s === 200 && (await get('/api/admin/v2/etat', true)).b.devis[0].personnes === 120);
  await fetch(U + '/api/v2/ev', { method: 'POST', body: JSON.stringify({ e: 'visite', b: 'sophia', m: true }) }); const et = (await get('/api/admin/v2/etat', true)).b; t('funnel counter', et.entonnoir.sophia?.visite?.mobile === 1, et.entonnoir); t('sales by shop and method', et.ventes.sophia.livraison.n === 2 && et.ventes.antibes.retrait.n === 2, et.ventes);
  /* back to V1: orders and settings stay */
  const n1 = nbCmd(); await post('/api/admin/v2/ui', { ui: 'v1' }, true); t('back to V1 keeps everything', nbCmd() === n1 && (await get('/api/ui.js')).b.includes('A="v1"') && (await get('/api/admin/v2/etat', true)).b.reglages.entreprises.length === 1); t('V2 orders closed again', (await post('/api/v2/orders', await base())).s === 403);
  let trop = 0; for (let i = 0; i < 32; i++) trop += (await fetch(U + '/api/v2/orders', { method: 'POST', headers: { ...J, 'x-real-ip': '9.9.9.9' }, body: '{}' })).status === 429; t('order flood limited', trop === 2, trop);
  t('no server error', !/Error|error:/.test(err.replace(/geocodage.*|.*hubrise.*/g, '')), err.slice(0, 600));
} catch (e) { ko++; console.log(e, err.slice(0, 1200)); }
console.log(ok, 'ok', ko, 'failed'); srv.kill(); faux.close(); fs.rmSync(D, { recursive: true, force: true }); process.exit(ko ? 1 : 0);
