/* Catalogue per shop (founder's request, 25 Dec 2026): for each shop, a dish is sold or not, with its own price and VAT rate on site and for
   click & collect. s.tarifs[shop][id] = { vendu, place, retrait, tva: { place, retrait } }; a price of null = not sold that way; no entry = the
   common price of the site. Changing one shop never touches another. A price list comes in as a CSV file: it is only read and compared;
   the shop's catalogue changes when someone publishes the lines they ticked.
   VAT is written on each order when it is taken and frozen once it is paid: a later rate never rewrites a past sale. Rates that nobody has
   confirmed in the back office are marked as proposals (tvaP) for the accountant. MamaBoon's official till stays the fiscal record. */
import { ALLERGENES, alcool } from './legal.mjs';
export const TAUX = [5.5, 10, 20], MODES = ['place', 'retrait'];
export const modeDe = b => b?.service === 'place' && (!b.mode || b.mode === 'retrait') ? 'place' : 'retrait';
const lu = (o, k) => o && Object.hasOwn(o, k) ? o[k] : undefined, tarif = (s, b, id) => lu(lu(s.tarifs, b), id);
/** Puts one shop's prices on a product list, in place, before the team menus are worked out. */
export function appliquer(liste, s, b, mode) { if (!lu(s.tarifs, b)) return liste;
  for (const p of liste) { const t = tarif(s, b, p.id); if (!t) continue; if (t.vendu === false || t[mode] === null) p.masque = true; else if (Number.isFinite(t[mode])) p.prix = t[mode]; } return liste; }
const defaut = (s, p, mode) => alcool(s, p.id, p.nom) ? 20 : p.rayon !== 'trattoria' ? 5.5 : p.sous === 'boissons' ? 5.5 : 10; /* bottles and cans: 5.5 % on site too (service-public F22399); glass or cup: 10 % */
export const tva = (s, b, p, mode) => { const v = tarif(s, b, p.id)?.tva?.[mode]; return TAUX.includes(v) ? { taux: v, sur: true } : { taux: defaut(s, p, mode), sur: false }; };
/** One basket line: a menu made of several dishes takes the highest rate of its parts. */
export const tvaLigne = (s, b, parts, mode) => { const l = parts.map(p => tva(s, b, p, mode)); return { tva: Math.max(...l.map(x => x.taux)), ...(l.every(x => x.sur) ? {} : { tvaP: 1 }) }; };
/** Net and VAT per rate, in cents. Discounts and delivery are shared between the rates in proportion of the goods; the sum is always the total. */
export function ventiler(o) {
  if (!o.lignes?.length || o.lignes.some(l => !TAUX.includes(l.tva))) return null;
  const par = {}; for (const l of o.lignes) par[l.tva] = (par[l.tva] || 0) + l.cents * l.q; const K = Object.keys(par).map(Number).sort((a, b) => a - b), brut = K.reduce((t, k) => t + par[k], 0); if (!(brut > 0) || !Number.isInteger(o.total)) return null;
  let reste = o.total; const parts = K.map(k => { const x = par[k] * o.total / brut, c = Math.floor(x); reste -= c; return { k, c, r: x - c }; }); [...parts].sort((a, b) => b.r - a.r).slice(0, reste).forEach(x => x.c++);
  return parts.map(({ k, c }) => { const ht = Math.round(c / (1 + k / 100)); return { taux: k, ttc: c, ht, tva: c - ht }; }); }
/** Called at each save of an order: follows the total until the payment, then never moves. */
export const poserTva = o => { if (o.payeLe && o.tva) return; const v = ventiler(o); if (v) { o.tva = v; if (o.lignes.some(l => l.tvaP)) o.tvaProposee = true; else delete o.tvaProposee; } };
/** For the public pages: prices only. [on site, click & collect]; null = not sold that way, undefined (left out) = common price. */
export const publique = s => Object.fromEntries(Object.entries(s.tarifs || {}).map(([b, T]) => [b, Object.fromEntries(Object.entries(T).map(([id, t]) => [id, t.vendu === false ? { place: null, retrait: null } : { ...(t.place !== undefined ? { place: t.place } : {}), ...(t.retrait !== undefined ? { retrait: t.retrait } : {}), ...(t.menus ? { menus: true } : {}) }]))]));

const NOM_MODE = { place: 'sur place', retrait: 'click & collect' };
export function etat(s, b, C) {
  const base = C.produits(s).filter(p => p.rayon === 'trattoria' && !/^e[a-z]-/.test(p.id) && !p.masque);
  return { boutique: b, taux: TAUX, formules: lu(s.formulesMidi, b) || [], budgets: lu(s.menusBudget, b) || null, plats: base.map(p => { const t = tarif(s, b, p.id) || {}, V = m => tva(s, b, p, m); return { id: p.id, nom: p.nom, sous: p.sous, alcool: alcool(s, p.id, p.nom), groupe: C.sous[p.sous] || p.sous, commun: p.prix, propre: !!tarif(s, b, p.id), menus: !!t.menus, vendu: t.vendu !== false, enVente: C.venteOk(p.id, s), place: t.place === undefined ? p.prix : t.place, retrait: t.retrait === undefined ? p.prix : t.retrait, tvaPlace: V('place').taux, tvaRetrait: V('retrait').taux, tvaSure: V('place').sur && V('retrait').sur }; }) }; }
const prix = (v, nom, Err) => { if (v === null) return null; if (typeof v !== 'number' || !Number.isFinite(v) || v < .1 || v > 999) throw new Err(400, `${nom} : prix manquant ou invalide (entre 0,10 et 999 €).`); return Math.round(v * 100) / 100; };
function lireTarif(f, nom, Err) {
  if (!f || typeof f !== 'object' || typeof f.vendu !== 'boolean') throw new Err(400, `${nom} : réglage incomplet.`);
  const place = prix(f.place, nom, Err), retrait = prix(f.retrait, nom, Err); if (f.vendu && place === null && retrait === null) throw new Err(400, `${nom} : donnez au moins un prix, ou décochez « Vendu ici ».`);
  if (!TAUX.includes(f.tvaPlace) || !TAUX.includes(f.tvaRetrait)) throw new Err(400, `${nom} : choisissez la TVA (5,5, 10 ou 20 %).`);
  return { vendu: f.vendu, place, retrait, tva: { place: f.tvaPlace, retrait: f.tvaRetrait }, ...(f.menus === true && f.vendu && retrait !== null ? { menus: true } : {}) }; } /* menus: online, sold only inside a menu (Ticket Restaurant, team), not à la carte */
/** Admin: the changed dishes of one shop. */
export function ecrire(x, b, L, C, Err) {
  if (!L || typeof L !== 'object' || Array.isArray(L) || Object.keys(L).length > 300) throw new Err(400, 'Liste invalide.');
  const P = new Map(C.produits(x).map(p => [p.id, p])), out = {}; for (const [id, f] of Object.entries(L)) { const p = P.get(id); if (!p || p.rayon !== 'trattoria' || /^e[a-z]-/.test(id)) throw new Err(400, 'Plat inconnu.'); out[id] = lireTarif(f, p.nom, Err); }
  x.tarifs = { ...(x.tarifs || {}), [b]: { ...(x.tarifs?.[b] || {}), ...out } }; }

/* ── lunch formulas of a shop: a main, then a starter, a dessert, a drink to choose; one price, or the sum of the dishes ── */
const PARTS = ['Plat', 'Entrée', 'Dessert', 'Boisson'], RANG = { entrees: 'Entrée', desserts: 'Dessert', boissons: 'Boisson' };
export const formulesPubliques = s => Object.fromEntries(Object.entries(s.formulesMidi || {}).map(([b, l]) => [b, l.filter(f => f.actif)]));
export function ecrireFormules(x, b, L, C, Err) {
  if (!Array.isArray(L) || L.length > 12) throw new Err(400, 'Douze formules au maximum.'); const P = new Map(C.produits(x).map(p => [p.id, p])), cles = new Set(); let total = 0;
  const out = L.map(f => { const nom = typeof f?.nom === 'string' ? f.nom.replace(/\s+/g, ' ').trim() : ''; if (nom.length < 2 || nom.length > 50 || /[<>&"]/.test(nom)) throw new Err(400, 'Donnez un nom à chaque formule (2 à 50 caractères).');
    if (f.prix !== null && !(typeof f.prix === 'number' && f.prix >= 1 && f.prix <= 25)) throw new Err(400, `${nom} : le prix doit être entre 1 et 25 €, ou vide pour la somme des plats.`); if (typeof f.actif !== 'boolean') throw new Err(400, `${nom} : réglage incomplet.`);
    const parts = PARTS.map(n => ({ nom: n, ids: [...new Set((Array.isArray(f.parts) ? f.parts : []).find(p => p?.nom === n)?.ids || [])] })).filter(p => p.ids.length); if (parts[0]?.nom !== 'Plat' || parts.length < 2) throw new Err(400, `${nom} : choisissez au moins un plat, et une entrée, un dessert ou une boisson.`);
    for (const p of parts) for (const id of p.ids) { const q = typeof id === 'string' && P.get(id); if (!q || q.rayon !== 'trattoria' || /^(e[a-z]|menu)-/.test(id) || (RANG[q.sous] || 'Plat') !== p.nom) throw new Err(400, `${nom} : plat inconnu.`); if (alcool(x, id, q.nom)) throw new Err(400, `${nom} : pas d’alcool dans une formule (${q.nom}).`); }
    const n = parts.reduce((t, p) => t * p.ids.length, 1); total += n; if (total > 600) throw new Err(400, 'Trop de choix : 600 combinaisons au maximum par boutique.');
    let cle = /^[a-z0-9][a-z0-9-]{0,29}$/.test(f.cle || '') ? f.cle : plat(nom).replace(/ /g, '-').slice(0, 26).replace(/-$/, '') || 'formule'; for (let i = 2, c = cle; cles.has(cle); i++) cle = `${c}-${i}`; cles.add(cle); return { cle, nom, prix: f.prix === null ? null : Math.round(f.prix * 100) / 100, actif: f.actif, parts }; });
  x.formulesMidi = { ...(x.formulesMidi || {}), [b]: out }; }

/* ── ready menus per voucher budget (owner, 29 Dec 2026): the shop's own list, or none = the site's own menus. They only choose what is
   shown first: the price stays the sum of the dishes (or a lunch formula), checked with the order as for any basket ── */
const REGLES = ['banhbao', 'banhmi', 'banhmi-b', 'com-b', 'boon-b', 'plat-d-b', 'complet', 'entree-plat', 'plat-dessert', 'trois-plats'], BAO = 'menu-banhbao', COURS_B = { p: ['Plat', p => p.id === BAO || /^(banhmi|coms|boons|jour)-/.test(p.id)], e: ['Entrée', p => p.sous === 'entrees'], d: ['Dessert', p => p.sous === 'desserts'], b: ['Boisson', p => p.sous === 'boissons'] };
/* onglets = the formulas of the Business page that offer the menu (owner, 30 Dec 2026); none = all three. A meal voucher day stops at 25 €, the two others go up to 60 € */
const ONGLETS = [['ticket', 'Menu Ticket Restaurant'], ['equipe', 'Déjeuner d’équipe'], ['plateau', 'Plateau réunion']];
export const budgetsPublics = s => Object.fromEntries(Object.entries(s.menusBudget || {}).map(([b, l]) => [b, l.filter(m => m.actif).map(({ actif, ...m }) => m)]));
export function ecrireBudgets(x, b, L, C, Err) {
  if (L === null) { const r = { ...(x.menusBudget || {}) }; delete r[b]; x.menusBudget = r; return; } /* back to the site's menus */
  if (!Array.isArray(L) || !L.length || L.length > 40) throw new Err(400, 'Gardez entre 1 et 40 menus.'); const P = new Map(C.produits(x).map(p => [p.id, p])), vus = new Set();
  const out = L.map(m => { const nom = typeof m?.nom === 'string' ? m.nom.replace(/\s+/g, ' ').trim() : ''; if (nom.length < 2 || nom.length > 50 || /[<>&"]/.test(nom)) throw new Err(400, 'Donnez un nom à chaque menu (2 à 50 caractères).');
    if (m.onglets !== undefined && (!Array.isArray(m.onglets) || !m.onglets.length || m.onglets.some(o => !ONGLETS.some(([k]) => k === o)))) throw new Err(400, `${nom} : cochez au moins une formule où proposer ce menu.`);
    const ou = ONGLETS.map(([k]) => k).filter(k => !m.onglets || m.onglets.includes(k)), seuls = ou.length < 3 ? { onglets: ou } : {}, max = ou.includes('ticket') ? 25 : 60;
    if (!Number.isInteger(m.budget) || m.budget < 5 || m.budget > max) throw new Err(400, `${nom} : le budget doit être un nombre entier entre 5 et ${max} €${max === 25 ? ' (maximum par jour en titres-restaurant)' : ''}.`); const cle = m.budget + '|' + nom.toLowerCase(); if (vus.has(cle)) throw new Err(400, `Deux menus à ${m.budget} € s’appellent « ${nom} ». Donnez-leur des noms différents.`); vus.add(cle);
    if (typeof m.actif !== 'boolean') throw new Err(400, `${nom} : réglage incomplet.`); if (m.regle) { if (!REGLES.includes(m.regle)) throw new Err(400, `${nom} : contenu inconnu.`); return { budget: m.budget, nom, actif: m.actif, regle: m.regle, plats: null, ...seuls }; }
    const plats = {}; for (const [k, [n, bon]] of Object.entries(COURS_B)) { const id = m.plats && Object.hasOwn(m.plats, k) ? m.plats[k] : ''; if (!id) { plats[k] = ''; continue; } const q = typeof id === 'string' && P.get(id); if (!q || q.rayon !== 'trattoria' || !bon(q)) throw new Err(400, `${nom} : ${n.toLowerCase()} inconnu.`); if (alcool(x, id, q.nom)) throw new Err(400, `${nom} : pas d’alcool dans un menu (${q.nom}).`); plats[k] = id; }
    if (!Object.values(plats).some(Boolean)) throw new Err(400, `${nom} : choisissez au moins une entrée, un plat, un dessert ou une boisson.`); if (plats.p === BAO) plats.b = ''; /* its tea is included */ return { budget: m.budget, nom, actif: m.actif, regle: null, plats, ...seuls }; }).sort((a, c) => a.budget - c.budget);
  if (!out.some(m => m.actif)) throw new Err(400, 'Laissez au moins un menu en ligne.'); for (const [k, n] of ONGLETS) if (!out.some(m => m.actif && (!m.onglets || m.onglets.includes(k)))) throw new Err(400, `Laissez au moins un menu en ligne dans « ${n} ».`); x.menusBudget = { ...(x.menusBudget || {}), [b]: out }; }

/* ── price list, CSV ── */
export const plat = t => String(t || '').toLowerCase().replace(/đ/g, 'd').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\bda lat\b/g, 'dalat').replace(/\bsai gon\b/g, 'saigon').replace(/\bha noi\b/g, 'hanoi').replace(/\bhoi an\b/g, 'hoian');
export const cle = nom => { const n = plat(nom), f = /\bbanh mi\b/.test(n) ? 'banhmi' : (n.match(/^(boon|com)s?\b/) || [])[1], v = (n.match(/\b(dalat|saigon|hanoi|hoian)\b/) || [])[1]; return f && v ? f + ' ' + v : n; };
/** ; or , separated, quotes allowed. */
export function lireCsv(t) {
  t = t.replace(/^\uFEFF/, ''); const sep = (t.split('\n', 1)[0].match(/;/g) || []).length ? ';' : ',', R = []; let l = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { l.push(c); c = ''; } else if (x === '\n') { l.push(c.replace(/\r$/, '')); R.push(l); l = []; c = ''; } else c += x; }
  if (c || l.length) { l.push(c.replace(/\r$/, '')); R.push(l); } return R.filter(r => r.some(x => x.trim())).map(r => r.map(x => x.trim())); }
const SOUS = { boons: 'boons', coms: 'coms', 'banh mi': 'banhmi', entrees: 'entrees', snacking: 'entrees', supplements: 'entrees', desserts: 'desserts', boissons: 'boissons', alcool: 'boissons', pho: 'aussi', formules: 'aussi' };
const euros = v => { if (/^non vendu$/i.test(v)) return null; const n = /^\d{1,3}([.,]\d{1,2})?$/.test(v.replace(/\s|€/g, '')) ? +v.replace(/\s|€/g, '').replace(',', '.') : NaN; return n >= .1 ? n : undefined; }, taux = v => { const m = /^(5[.,]5|10|20)(?:[.,]0+)?\s*%?$/.exec(v); return m ? +m[1].replace(',', '.') : null; };
/** Reads and compares; writes nothing. */
export function apercu(s, b, texte, C, Err) {
  if (typeof texte !== 'string' || texte.length > 300000) throw new Err(400, 'Fichier CSV illisible ou trop grand.'); const [T, ...L] = lireCsv(texte), col = n => (T || []).indexOf(n), N = { nom: col('produit'), cat: col('categorie'), p: col('prix_sur_place_ttc_eur'), r: col('prix_click_collect_ttc_eur'), id: col('id'), st: col('statut'), note: col('note') }, un = re => (T || []).findIndex(x => re.test(x)); N.tp = un(/^tva_sur_place/); N.tr = un(/^tva_retrait/); N.desc = un(/^description/); N.al = un(/^allergenes/);
  if (N.nom < 0 || N.p < 0 || N.r < 0 || N.tp < 0 || N.tr < 0) throw new Err(400, 'Colonnes attendues : categorie, produit, prix_sur_place_ttc_eur, prix_click_collect_ttc_eur, tva_sur_place_pct, tva_retrait_pct.'); if (!L.length || L.length > 300) throw new Err(400, 'Entre 1 et 300 produits.');
  const E = etat(s, b, C).plats, par = new Map(E.map(p => [cle(p.nom), p])), ids = new Map(E.map(p => [p.id, p])), vus = {}, g = (r, k) => N[k] < 0 ? '' : r[N[k]] || '';
  const lignes = L.map((r, i) => { const nom = g(r, 'nom'), st = g(r, 'st'), bloque = /bloqu/i.test(st), a = ids.get(g(r, 'id')) || par.get(cle(nom)), place = euros(g(r, 'p')), ret = euros(g(r, 'r')), tp = taux(g(r, 'tp')), tr = taux(g(r, 'tr')), alF = plat(g(r, 'al')), al = ALLERGENES.filter(x => new RegExp('\\b' + plat(x) + '\\b').test(alF)), refus = [], avis = [];
    if (!nom) refus.push('nom manquant'); if (place === undefined) refus.push('prix sur place manquant ou illisible'); if (ret === undefined) refus.push('prix click & collect manquant ou illisible'); const k = a ? a.id : cle(nom); (vus[k] ||= []).push(i);
    if (tp === null) avis.push(`TVA sur place à choisir${g(r, 'tp') ? ` (fichier : « ${g(r, 'tp')} »)` : ''}`); if (tr === null) avis.push(`TVA retrait à choisir${g(r, 'tr') ? ` (fichier : « ${g(r, 'tr')} »)` : ''}`); if (bloque) avis.push('Retrait bloqué dans le fichier : vendu sur place seulement'); else if (st && !/^(à|a) int(é|e)grer/i.test(st)) avis.push(st); if (g(r, 'note')) avis.push(g(r, 'note'));
    if (a) { const f = (s.fiches?.[a.id]?.allergenes) || C.allergenes(a.id), m = al.filter(x => !f.includes(x)); if (m.length) avis.push(`Allergènes en plus dans le fichier : ${m.join(', ')}. À vérifier dans « Allergènes et viandes »`); }
    return { n: i, nom, cat: g(r, 'cat'), id: a?.id || '', trouve: a?.nom || '', avant: a ? { vendu: a.vendu, place: a.place, retrait: a.retrait } : null, vendu: !(place === null && ret === null), place: place ?? null, retrait: bloque ? null : ret ?? null, tvaPlace: tp, tvaRetrait: tr, desc: g(r, 'desc').slice(0, 400), allergenes: al, avis, refus, pret: false, sur: !st || /^(à|a) int(é|e)grer/i.test(st) }; });
  for (const l of Object.values(vus)) if (l.length > 1) l.forEach(i => lignes[i].refus.push('doublon dans le fichier')); lignes.forEach(l => { l.pret = !l.refus.length && l.tvaPlace !== null && l.tvaRetrait !== null; l.coche = l.pret && l.sur; });
  const pris = new Set(lignes.map(l => l.id).filter(Boolean)); return { boutique: b, lignes, plats: E.map(p => ({ id: p.id, nom: p.nom })), absents: E.filter(p => p.vendu && !pris.has(p.id)).map(p => ({ id: p.id, nom: p.nom })) }; }
/** Publishes the ticked lines, for this shop only. A new dish is created hidden from every other shop. */
export function publier(x, b, L, C, Err) {
  if (!Array.isArray(L) || !L.length || L.length > 300) throw new Err(400, 'Cochez au moins une ligne.'); const P = C.produits(x), T = {}, neufs = [], vus = new Set(P.map(p => p.id)), deja = new Set();
  for (const l of L) { const nom = typeof l?.nom === 'string' ? l.nom.replace(/\s+/g, ' ').trim() : ''; if (!nom || nom.length > 80 || /[<>]/.test(nom)) throw new Err(400, 'Nom de plat manquant, trop long ou invalide.'); const t = lireTarif({ ...l, vendu: l.vendu !== false, menus: typeof l.menus === 'boolean' ? l.menus : !!tarif(x, b, l.id || '')?.menus }, nom, Err); let id = l.id || '';
    if (id) { const p = P.find(y => y.id === id); if (!p || p.rayon !== 'trattoria' || /^e[a-z]-/.test(id)) throw new Err(400, `${nom} : plat inconnu.`); }
    else { const desc = String(l.desc || '').replace(/\s+/g, ' ').trim().slice(0, 400), sl = plat(nom).replace(/ /g, '-').slice(0, 40).replace(/-$/, '') || 'plat'; if (/[<>]/.test(desc)) throw new Err(400, `${nom} : description invalide.`); if (P.some(p => !p.masque && cle(p.nom) === cle(nom)) || neufs.some(n => cle(n.q.nom) === cle(nom))) throw new Err(409, `${nom} : ce plat existe déjà. Reliez la ligne au plat existant.`);
      id = 'p-' + sl; for (let i = 2; vus.has(id); i++) id = `p-${sl}-${i}`; vus.add(id); neufs.push({ id, al: ALLERGENES.filter(a => (l.allergenes || []).includes(a)), q: { nom, vn: '', desc, nomEn: '', descEn: '', format: '1 part', prix: t.retrait ?? t.place ?? 1, rayon: 'trattoria', sous: SOUS[plat(l.cat)] || 'aussi', vegetal: /\bv[ée]g/i.test(nom), masque: false, photo: '', nouveau: true } }); }
    if (deja.has(id)) throw new Err(400, `${nom} : deux lignes pour le même plat.`); deja.add(id); T[id] = t; }
  x.tarifs = { ...(x.tarifs || {}) }; for (const o of C.boutiques) if (o !== b && neufs.length) x.tarifs[o] = { ...(x.tarifs[o] || {}), ...Object.fromEntries(neufs.map(n => [n.id, { vendu: false, place: null, retrait: null, tva: T[n.id].tva }])) };
  x.tarifs[b] = { ...(x.tarifs[b] || {}), ...T }; for (const n of neufs) { x.produits[n.id] = n.q; x.fiches = { ...(x.fiches || {}), [n.id]: { allergenes: n.al, verifie: false, origine: '', alcool: alcool({}, n.id, n.q.nom) || T[n.id].tva.retrait === 20 } }; }
  x.vendables = [...new Set([...x.vendables, ...neufs.map(n => n.id)])]; }
/** A dish's own page: sold or not and at what price, shop by shop (owner, 1 Jan 2027: a dish at 32 € on its page was still 2,50 € in the shop's list). Same price as the dish and no line yet = no line; VAT and « menus only » of an existing line are kept. */
export function parBoutique(x, p, D, boutiques, Err) {
  if (!D || typeof D !== 'object' || Array.isArray(D) || Object.keys(D).some(b => !boutiques.includes(b))) throw new Err(400, 'Boutique inconnue.');
  for (const [b, f] of Object.entries(D)) { if (!f || typeof f !== 'object') throw new Err(400, `${p.nom} : réglage incomplet.`); const a = tarif(x, b, p.id), vendu = f.vendu === true, place = vendu ? prix(f.place, p.nom, Err) : null, retrait = vendu ? prix(f.retrait, p.nom, Err) : null;
    if (vendu && place === null && retrait === null) throw new Err(400, `${p.nom} : donnez au moins un prix, ou décochez la boutique.`); if (!a && place === p.prix && retrait === p.prix) continue;
    x.tarifs = { ...(x.tarifs || {}), [b]: { ...(x.tarifs?.[b] || {}), [p.id]: { vendu, place, retrait, tva: a?.tva || { place: defaut(x, p, 'place'), retrait: defaut(x, p, 'retrait') }, ...(a?.menus && retrait !== null ? { menus: true } : {}) } } }; } }
/** One new dish from Admin › Menus › Menu Gourmet (owner, 1 Jan 2027, red boxes). In the ticked shops it has no price line of its own: the dish's price is the price, and changing it there is enough. The other shops do not show it. */
export function creer(x, d, photoOk, C, Err) {
  const non = t => { throw new Err(400, t); }, nom = typeof d?.nom === 'string' ? d.nom.replace(/\s+/g, ' ').trim() : '', B = Array.isArray(d?.boutiques) ? [...new Set(d.boutiques)] : [];
  if (!nom) non('Donnez un nom au plat.'); if (!B.length || B.some(b => !C.boutiques.includes(b))) non('Cochez au moins une boutique.'); if (!Object.hasOwn(C.sous, d.sous || '') || ['traiteur', 'menus'].includes(d.sous)) non('Choisissez une rubrique.');
  if (!Number.isFinite(d.prix) || d.prix < .1 || d.prix > 999) non('Prix : entre 0,10 et 999 €.'); if (!Array.isArray(d.allergenes) || d.allergenes.some(a => !ALLERGENES.includes(a))) non('Allergènes invalides.'); if (d.photo && !photoOk(d.photo)) non('Photo invalide.');
  if (C.produits(x).some(p => p.rayon === 'trattoria' && !p.masque && cle(p.nom) === cle(nom))) throw new Err(409, `« ${nom} » est déjà sur la carte.`);
  const taux = defaut({}, { id: '', nom, rayon: 'trattoria', sous: d.sous }), avant = new Set(Object.keys(x.produits)); publier(x, B[0], [{ nom, desc: d.desc, cat: '', vendu: true, place: d.prix, retrait: d.prix, tvaPlace: taux, tvaRetrait: taux, allergenes: d.allergenes }], C, Err);
  const id = Object.keys(x.produits).find(k => !avant.has(k)); Object.assign(x.produits[id], { sous: d.sous, vegetal: d.vegetal === true, photo: d.photo || '' }); x.fiches[id].verifie = d.verifie === true;
  for (const b of B) { const { [id]: _, ...T } = x.tarifs[b] || {}; if (Object.keys(T).length) x.tarifs[b] = T; else delete x.tarifs[b]; }
  return id; }
/** The shop's catalogue as a file that can be read back here. */
const cel = v => /[;"\n]/.test(v = String(v ?? '')) ? `"${v.replace(/"/g, '""')}"` : /^[=+@-]/.test(v) ? "'" + v : v, nb = v => v === null ? 'non vendu' : v.toFixed(2).replace('.', ',');
export const exporter = (s, b, C) => '\uFEFF' + [['id', 'categorie', 'produit', 'prix_sur_place_ttc_eur', 'prix_click_collect_ttc_eur', 'tva_sur_place_pct', 'tva_retrait_pct'], ...etat(s, b, C).plats.map(p => [p.id, p.groupe, p.nom, nb(p.vendu ? p.place : null), nb(p.vendu ? p.retrait : null), String(p.tvaPlace).replace('.', ','), String(p.tvaRetrait).replace('.', ',')])].map(l => l.map(cel).join(';')).join('\r\n');
/** VAT per day, shop, mode and rate: paid orders of the site and the counter, tests left out. */
export function journalTva(ordres, de, a, jourDe) { const R = {}; for (const o of ordres) { if (o.test || !o.payeLe || o.rembourseLe || o.statut === 'annulee' || !o.tva) continue; const j = jourDe(o.payeLe); if (j < de || j > a) continue; const m = o.service === 'place' ? 'sur place' : o.mode === 'livraison' ? 'livraison' : 'à emporter';
    const f = 1 - (o.remboursements || []).reduce((x, r) => x + r.cents, 0) / (o.total || 1); /* a partial refund lowers each rate in proportion */ for (const t of o.tva) { const k = [j, o.boutique, m, t.taux].join('|'), r = R[k] ||= { jour: j, boutique: o.boutique, mode: m, taux: t.taux, n: 0, ttc: 0, ht: 0, tva: 0, proposee: false }; r.n++; r.ttc += Math.round(t.ttc * f); r.ht += Math.round(t.ht * f); r.tva += Math.round(t.ttc * f) - Math.round(t.ht * f); r.proposee ||= !!o.tvaProposee; } } return Object.keys(R).sort().map(k => R[k]); }
export const csvTva = L => '\uFEFF' + [['jour', 'boutique', 'mode', 'tva_pct', 'commandes', 'ttc_eur', 'ht_eur', 'tva_eur', 'taux'], ...L.map(r => [r.jour, r.boutique, r.mode, String(r.taux).replace('.', ','), r.n, ...[r.ttc, r.ht, r.tva].map(c => (c / 100).toFixed(2).replace('.', ',')), r.proposee ? 'proposé, à valider' : 'validé'])].map(l => l.map(cel).join(';')).join('\r\n');
