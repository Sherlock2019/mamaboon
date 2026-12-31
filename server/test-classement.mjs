// node server/test-classement.mjs — the sales ranking of the Boon OS page (owner, 31 Dec 2026): js/classement.js on known sales, no browser needed
import fs from 'node:fs'; import vm from 'node:vm';
let ok = 0, ko = 0; const t = (n, c, x = '') => { c ? ok++ : ko++; if (!c) console.log('FAIL', n, JSON.stringify(x)); };
const w = {}; vm.runInNewContext(fs.readFileSync(new URL('../gourmet/js/classement.js', import.meta.url), 'utf8'), { window: w, Intl, Date, Map, Set, Math, Array, Object, String }); const { calcul, carte } = w.MBClassement, plat = x => JSON.parse(JSON.stringify(x));
const A = '2026-12-31'; /* a Thursday */ const L = (j, h, p, q, eur, b) => ({ d: new Date(`${j}T${h}:00+01:00`).toISOString(), j, p, q, m: eur * 100, b });
const V = [L(A, '12:10', 'Phở bò', 2, 29, 'sophia'), L(A, '12:50', 'PHO BO', 1, 14.5, 'antibes'), L(A, '19:30', 'Bánh mì', 1, 9, 'antibes'),
  L('2026-12-28', '12:30', 'Bo bun', 4, 60, 'antibes'), L('2026-12-27', '11:00', 'Nems', 1, 10, 'sophia'), L('2026-12-01', '20:15', 'Nems', 5, 50, 'sophia'), L('2026-11-30', '13:00', 'Curry', 1, 1000, 'sophia'), L('2025-12-31', '13:00', 'Curry', 1, 5000, 'sophia'), L('2027-01-01', '13:00', 'Curry', 1, 5000, 'sophia'), { ...L(A, '00:00', 'Thé', 1, 3), b: undefined }];
const c = (periode, boutique = 'deux', plus = {}) => plat(calcul(V, { auj: A, periode, boutique, ...plus }));
let r = c('jour'); t('today: only today, accents and capitals are one dish, best first', r.de === A && r.total === 5550 && r.top[0].m === 4350 && r.top[0].q === 3 && r.top.map(x => x.p).join() === 'Phở bò,Bánh mì,Thé', r);
t('shops ranked by sales, a line without a shop is Sophia', r.shops.map(s => s.b + s.m).join() === 'sophia3200,antibes2350', r.shops);
r = c('semaine'); t('week: from Monday 28', r.de === '2026-12-28' && r.total === 11550 && r.shops[0].b === 'antibes', r);
r = c('mois'); t('month: from the 1st, not 30 November', r.de === '2026-12-01' && r.total === 17550 && r.top.map(x => x.p).join() === 'Nems,Bo bun,Phở bò,Bánh mì,Thé', r);
r = c('annee'); t('year: from 1 January, no last year, no future', r.de === '2026-01-01' && r.total === 117550 && r.top[0].p === 'Curry', r);
t('one shop: its dishes only, both shops still compared', (x => x.top.every(d => d.p !== 'Bo bun') && x.top.length === 3 && x.shops.length === 2 && x.shops.every(s => s.m > 0))(c('mois', 'sophia')), c('mois', 'sophia'));
r = c('jour'); t('hours in Paris time; a sale without a time is left out', r.heures[12] === 4350 && r.heures[19] === 900 && r.heures.reduce((a, b) => a + b) === 5250 && r.sansHeure === 1, [r.heures, r.sansHeure]);
{ const E = calcul([{ d: '2026-07-14T10:15:00.000Z', j: '2026-07-14', p: 'x', q: 1, m: 100 }], { auj: '2026-07-14' }); t('summer time too', E.heures[12] === 100, E.heures); }
r = c('mois'); t('days: an average per day with sales (Thursday, one day)', r.deJ === '2026-12-01' && r.jours[3] === 5550 && r.jours[0] === 6000 && r.jours[1] === 5000 && r.jours[2] === 0, r.jours);
t('today and week: the days are read on four weeks', c('jour').deJ === '2026-12-04' && c('semaine').deJ === '2026-12-04');
{ const M = Array.from({ length: 25 }, (_, i) => L(A, '12:00', 'Plat ' + (i + 1), 1, i + 1, 'sophia')), x = plat(calcul(M, { auj: A, periode: 'jour', plats: ['plat 3', 'Jamais vu', 'jamais vu', 'Autre'] }));
  t('top 10 and bottom 10', x.top.map(d => d.m / 100).join() === '25,24,23,22,21,20,19,18,17,16' && x.bas.map(d => d.m / 100).join() === '1,2,3,4,5,6,7,8,9,10', [x.top, x.bas]); t('dishes of the menu never sold, each once', x.sans.join() === 'Jamais vu,Autre', x.sans);
  const y = plat(calcul(M.slice(0, 13), { auj: A, periode: 'jour' })); t('13 dishes: the bottom list has the 3 others, no dish in both', y.bas.length === 3 && !y.bas.some(b => y.top.some(z => z.p === b.p)), y.bas); }
const h = carte([L(A, '12:00', '<img src=x onerror=1>', 1, 5, 'sophia')], { auj: A, periode: 'jour', boutique: 'deux', plats: ['<b>x'] }); t('names are written as text', !h.includes('<img') && !h.includes('<b>x') && h.includes('&lt;img'), h.slice(0, 200));
const v = carte([], { auj: A, periode: 'annee', boutique: 'deux', plats: [] }); t('no sales: says so, no broken number', v.includes('Aucune vente sur cette période.') && !/NaN|undefined|Infinity/.test(v + h));
{ const G = Array.from({ length: 150000 }, (_, i) => L('2026-12-' + String(1 + i % 31).padStart(2, '0'), '12:00', 'P' + i % 200, 1, 1, 'sophia')), t0 = Date.now(); carte(G, { auj: A, periode: 'mois', boutique: 'deux', plats: [] }); t('150,000 sales drawn in under 3 s', Date.now() - t0 < 3000, Date.now() - t0); }
console.log(`${ok} ok, ${ko} failed`); process.exit(ko ? 1 : 0);
