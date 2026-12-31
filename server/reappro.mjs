/* Admin › Stock, dish by dish (owner, 31 Dec 2026: « make the stock ui show stock for each dishes like on pos menu square and allow user to order more dishes x 100 batch = more ingredients »).
   The numbers are the ones the website, the kiosk and the counter sell from (settings.stock). A batch = 100 portions of a dish and the ingredients of its recipe sheet.
   « Commander » only writes the list down: portions and ingredients enter the stock when somebody says it has arrived (or at once with « Ajouter au stock maintenant »). Nothing is sent to a supplier. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { PRIX, NOTES } from './prix-indicatifs.mjs';

export const LOT = 100; const MAX = 9999, arr = n => Math.round(n * 1000) / 1000;
/* the supply list by family, in the owner's order: « meats, noodles, rice, sauces, bread, veggies, etc. » First rule that fits the ingredient's code or name; what the team adds later is recognised by its name */
export const FAMILLES = { viande: 'Viandes et volailles', mer: 'Poisson et fruits de mer', nouilles: 'Nouilles et vermicelles', riz: 'Riz et galettes', sauces: 'Sauces et huiles', pain: 'Pain et pâte', legumes: 'Légumes et herbes', fruits: 'Fruits', tofu: 'Tofu, œufs et produits frais', epices: 'Épices, sucre et épicerie', desserts: 'Glaces et desserts', boissons: 'Boissons' };
const REGLES = [['boissons', /^b-|prosecco|aperol|eau gazeuse|^cafe|^the |biere/], ['desserts', /glaces? |givre|biscuit|tapioca/], ['pain', /baguette|pain|pate feuilletee|farine/], ['nouilles', /nouille|vermicelle/], ['riz', /^riz|galette/], ['epices', /cinq-epices|epices|assaisonnement|sucre$|miel|^sel|poivre|sirop|cacahuete|amande|noix/], ['sauces', /nuoc|sauce|tamari|mayonnaise|huile|vinaigre|lait de coco/], ['fruits', /citron(?!nelle)|mangue|yuzu|litchi|orange|ananas|fruit/],
  ['mer', /crevette|poisson|saumon|calamar/], ['tofu', /tofu|(?<!b)oeuf|fromage|beurre|lait|creme/], ['viande', /porc|boeuf|poulet|pate|canard|agneau|dinde|viande/], ['legumes', /./]];
const famille = i => { const n = String(i.nom).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe'); return REGLES.find(([, r]) => r.test(i.id.startsWith('b-') ? i.id : n))[0]; };

export function creerReappro(C) {
  const { Err, DATA, BOUTIQUES, OFFICIELLES, SOUS, reglages, sauver, ecrire, gestion, ecrireGestion, gBesoin, REMISE, photo, indispo, limite, ventes, composants, gNorm, classement } = C;
  const F = path.join(DATA, 'reappro.json'), lire = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { liste: [] }; throw e; } };
  const fiche = (g, p) => { const r = REMISE.recetteDe(g, p.nom), b = r ? gBesoin(g, r.lignes) : {}; return Object.keys(b).length ? b : null; };

  /* price of an ingredient, HT, per kg, litre or piece: the shop's own, else a published wholesale price clearly marked as indicative (server/prix-indicatifs.mjs), else none: never a guess */
  const indic = id => { const p = PRIX[id]; return p ? { prix: p[0], produit: p[1], source: p[2], le: p[3], url: p[4], notes: (p[5] || []).map(k => NOTES[k]) } : null; };
  const cent = n => Math.round(n * 100) / 100;
  function chiffrer(l, g) { const c = { total: 0, indicatif: 0, sans: [] }; for (const x of l) { const i = g.ingredients.find(y => y.id === x.id), p = i.prix > 0 ? i.prix : PRIX[x.id]?.[0]; if (!p) { c.sans.push(i.nom); continue; } const v = x.q * (i.unite === 'piece' ? p : p / 1000); c.total += v; if (!(i.prix > 0)) c.indicatif += v; } return { total: cent(c.total), indicatif: cent(c.indicatif), sans: c.sans }; }

  /* tops and flops of the Stock page (owner, 31 Dec 2026: « top 10 dishes, menus, business menus: today, last 3 days, week, month, year; flops », ten of them): the last 1, 3, 7, 30 and 365 days, so that nothing is empty on the first of a month. Dishes: counted here, a menu counts for each of its dishes (what leaves the stock).
     Menus and business menus: the lists of AIsight; « avec » = the dishes inside, so that the page can show how many can still be sold. Kept one minute, or until the next order is saved */
  const TILLS = new Set(['zelty', 'lightspeed', 'sumup', 'square', 'innovorder', 'caisse']), PERIODES = { jour: 'r1', trois: 'r3', semaine: 'r7', mois: 'r30', annee: 'r365' }, rangs = new Map(), HJ = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' });
  function topsFlops(L, bm) { const g = rangs.get(bm); const n0 = C.vif(); if (g && g.n === n0 && Date.now() - g.a < 6e4) return g.v; const canaux = { site: 0, borne: 0, caisse: 0, autres: 0 }, lignes = ventes().filter(l => !bm || l.b === bm), par = {}, dernier = {}, T = Object.entries(PERIODES).map(([k, p]) => { const K = classement(p, bm); par[k] = { plats: {}, de: K.de, a: K.a, menus: K.menus, business: K.business }; return [k, K.de]; });
    const ids = new Set(L.map(p => p.id)), noms = new Map(L.map(p => [gNorm(p.nom).trim(), p.id])), avec = id => { const m = /^midi-(.+)$/.exec(id); return m ? [m[1]] : /^(eq-|menu-)/.test(id) ? composants(id).filter(x => ids.has(x)) : []; }, vu = x => ({ nom: x.nom, q: x.q, dernier: x.dernier, avec: avec(x.id) });
    for (const l of lignes) { const t = Date.parse(l.d); if (!t) continue; const j = HJ.format(t), n = noms.get(gNorm(l.p).trim()); for (const id of l.id ? composants(l.id).map(x => ids.has(x) ? x : n) : [n]) { if (!id) continue; if (j >= par.jour.de) canaux[l.c === 'pos' || TILLS.has(l.c) ? 'caisse' : l.c !== 'site' ? 'autres' : l.src === 'kiosque' ? 'borne' : 'site'] += l.q; if (j > (dernier[id] || '')) dernier[id] = j; for (const [k, de] of T) if (j >= de) par[k].plats[id] = (par[k].plats[id] || 0) + l.q; } }
    for (const k in par) for (const x of ['menus', 'business']) par[k][x] = { haut: par[k][x].haut.map(vu), bas: par[k][x].bas.map(vu) };
    const v = { par, dernier, canaux }; rangs.set(bm, { a: Date.now(), n: n0, v }); return v; }
  /* best sellers (owner, 31 Dec 2026: « top 10 sellers »): portions sold in the last 30 days on the site, the kiosk, the POS app and the imported files; a menu counts for each of its dishes. Recounted after each order */
  const JOURS = 30;

  /* live counter (owner, 31 Dec 2026: « make sure the quantity count is dynamic, a live counter updated by sales from website, POS, kiosk »): what the page asks every 3 seconds. Small, and no order file is read; `vif` moved = a sale or a change, the page then asks for everything */
  const comptes = (s, L, bs) => ({ restes: Object.fromEntries(bs.map(b => [b, Object.fromEntries(L.filter(p => Number.isInteger(s.stock?.[b]?.[p.id])).map(p => [p.id, s.stock[b][p.id]]))])), rupture: Object.fromEntries(bs.map(b => [b, indispo(s, b)])) });
  const vif = (bm = '') => { const s = reglages(); return { vif: C.vif(), ...comptes(s, REMISE.plats(s), OFFICIELLES.filter(b => !bm || b === bm)) }; };

  function etat(bm = '') {
    const s = reglages(), g = gestion() || {}, bs = OFFICIELLES.filter(b => !bm || b === bm), f = REMISE.faisable(s), L = REMISE.plats(s), utiles = new Set();
    const TF = topsFlops(L, bm); const plats = L.map(p => { const b = fiche(g, p); for (const id of Object.keys(b || {})) utiles.add(id); return { id: p.id, nom: p.nom, sous: p.sous, prix: p.prix, photo: photo(p, s), besoin: b }; });
    for (const r of g.recettes || []) for (const id of Object.keys(gBesoin(g, r.lignes))) utiles.add(id); /* the price list covers every recipe, on sale or not */
    return { lot: LOT, familles: FAMILLES, jours: JOURS, vendus: TF.par.mois.plats, rangs: TF.par, dernier: TF.dernier, boutiques: Object.fromEntries(bs.map(b => [b, BOUTIQUES[b].nom])), rayons: Object.fromEntries(Object.entries(SOUS).filter(([k]) => plats.some(p => p.sous === k))), plats,
      ingredients: Object.fromEntries((g.ingredients || []).filter(i => utiles.has(i.id)).map(i => [i.id, { nom: i.nom, unite: i.unite, f: famille(i), prix: i.prix > 0 ? i.prix : 0, ind: indic(i.id), st: Object.fromEntries(bs.map(b => [b, i.stocks?.[b] ?? 0])) }])), prixOuvert: !bm,
      vif: C.vif(), canaux: TF.canaux, ...comptes(s, L, bs),
      faisable: Object.fromEntries(bs.map(b => [b, f[b] || {}])), commandes: lire().liste.filter(c => bs.includes(c.boutique)).slice(0, 12) };
  }

  /* what a choice { dish: number of batches } means, in portions and ingredients */
  function lire1(b, bm) {
    const bt = b.boutique; if (!OFFICIELLES.includes(bt) || (bm && bt !== bm)) throw new Err(400, 'Choisissez une boutique.');
    if (!b.plats || typeof b.plats !== 'object' || Array.isArray(b.plats)) throw new Err(400, 'Choisissez au moins un plat.');
    const g = gestion() || {}, L = new Map(REMISE.plats(reglages()).map(p => [p.id, p])), total = {}, plats = [], sansFiche = [];
    for (const [id, n] of Object.entries(b.plats)) { const p = L.get(id); if (!p) throw new Err(400, 'Plat inconnu.'); if (!Number.isInteger(n) || n < 1 || n > 20) throw new Err(400, 'Choisissez entre 1 et 20 lots de 100 par plat.');
      plats.push({ id, nom: p.nom, q: n * LOT }); const f = fiche(g, p); if (!f) { sansFiche.push(p.nom); continue; } for (const [i, q] of Object.entries(f)) total[i] = (total[i] || 0) + q * n * LOT; }
    if (!plats.length) throw new Err(400, 'Choisissez au moins un plat.');
    const ingredients = Object.entries(total).map(([id, q]) => { const i = g.ingredients.find(x => x.id === id); return { id, nom: i.nom, unite: i.unite, f: famille(i), q: i.unite === 'piece' ? Math.ceil(q - 1e-6) : Math.ceil(q / 10 - 1e-6) * 10 }; });
    return { boutique: bt, plats, ingredients, sansFiche, cout: chiffrer(ingredients, g) };
  }
  /* into the stock of the shop: portions on sale on every channel, and the ingredients that make them */
  function entrer(c) {
    const s = reglages(), trop = c.plats.find(p => (s.stock?.[c.boutique]?.[p.id] || 0) + p.q > MAX); if (trop) throw new Err(400, `${trop.nom} : ${MAX} portions au maximum.`);
    if (c.ingredients.length) { const g = gestion(); for (const l of c.ingredients) { const i = g.ingredients.find(x => x.id === l.id); if (!i) continue; /* removed since the order */ i.stocks ||= { sophia: i.stock || 0, antibes: 0 }; i.stocks[c.boutique] = arr((i.stocks[c.boutique] || 0) + l.q); i.stock = arr((i.stocks.sophia || 0) + (i.stocks.antibes || 0)); } ecrireGestion(g); }
    sauver(x => { x.stock ||= {}; x.v2 ||= {}; x.v2.boutiques ||= {}; const S = (x.stock[c.boutique] ||= {}), B = (x.v2.boutiques[c.boutique] ||= {}), ids = c.plats.map(p => p.id); for (const p of c.plats) S[p.id] = (S[p.id] || 0) + p.q;
      B.indispo = indispo(x, c.boutique).filter(k => !ids.includes(k)); if (x.epuises?.[c.boutique]) x.epuises[c.boutique] = x.epuises[c.boutique].filter(k => !ids.includes(k)); });
  }
  /** One synchronous step after the request is read: a double tap (same key) counts once. */
  function agir(b, moi, bm = '') {
    limite('reappro' + moi.id, 120, 36e5); const h = lire(), le = new Date().toISOString(), garder = () => { h.liste = [...h.liste.filter(c => c.etat === 'commandee'), ...h.liste.filter(c => c.etat !== 'commandee').slice(0, 200)].sort((x, y) => y.le.localeCompare(x.le)); ecrire(F, h); };
    if (b.action === 'commander' || b.action === 'ajouter') { const cle = String(b.cle || '').slice(0, 40); if (!/^[\w-]{8,40}$/.test(cle)) throw new Err(400, 'Demande illisible.'); if (h.liste.some(c => c.cle === cle)) return etat(bm);
      const c = { id: crypto.randomBytes(6).toString('hex'), cle, le, par: moi.nom, etat: 'commandee', ...lire1(b, bm) }; if (b.action === 'ajouter') { entrer(c); c.etat = 'recue'; c.recueLe = le; c.recuePar = moi.nom; } h.liste.unshift(c); garder(); return etat(bm); }
    /* the shop's own purchase prices, from the list of the Stock page: same field and same price history as the « Ingrédients » table (a rise of more than 5 % shows in Boon OS) */
    if (b.action === 'prix') { if (bm) throw new Err(403, 'Les prix d’achat se changent avec un compte qui gère les deux boutiques.'); const L = Object.entries(b.prix && typeof b.prix === 'object' && !Array.isArray(b.prix) ? b.prix : {}), g = gestion() || {}, jour = d => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); if (!L.length || L.length > 500) throw new Err(400, 'Aucun prix à enregistrer.');
      for (const [id, p] of L) if (!(g.ingredients || []).some(i => i.id === id) || !Number.isFinite(p) || p < 0 || p > 1e5) throw new Err(400, 'Un prix est illisible.');
      for (const [id, p] of L) { const i = g.ingredients.find(x => x.id === id); if (i.prix > 0 && p > 0 && Math.abs(p - i.prix) > 1e-9) { const H = [...(i.historique || [])]; if (!H.length) H.push([jour(Date.now() - 864e5), i.prix]); H.push([jour(Date.now()), p]); i.historique = H.slice(-24); } i.prix = p; }
      ecrireGestion(g); return etat(bm); }
    const c = h.liste.find(x => x.id === b.id && (!bm || x.boutique === bm)); if (!c) throw new Err(404, 'Commande introuvable.'); if (c.etat !== 'commandee') throw new Err(409, 'Cette commande est déjà traitée.');
    if (b.action === 'recevoir') { entrer(c); c.etat = 'recue'; c.recueLe = le; c.recuePar = moi.nom; } else if (b.action === 'annuler') { c.etat = 'annulee'; c.recueLe = le; c.recuePar = moi.nom; } else throw new Err(400, 'Action inconnue.');
    garder(); return etat(bm);
  }
  return { vif, etat, agir };
}
