/* Admin › Stock, dish by dish (owner, 31 Dec 2026: « make the stock ui show stock for each dishes like on pos menu square and allow user to order more dishes x 100 batch = more ingredients »).
   The numbers are the ones the website, the kiosk and the counter sell from (settings.stock). A batch = 100 portions of a dish and the ingredients of its recipe sheet.
   « Commander » only writes the list down: portions and ingredients enter the stock when somebody says it has arrived (or at once with « Ajouter au stock maintenant »). Nothing is sent to a supplier. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';

export const LOT = 100; const MAX = 9999, arr = n => Math.round(n * 1000) / 1000;
/* the supply list by family, in the owner's order: « meats, noodles, rice, sauces, bread, veggies, etc. » First rule that fits the ingredient's code or name; what the team adds later is recognised by its name */
export const FAMILLES = { viande: 'Viandes et volailles', mer: 'Poisson et fruits de mer', nouilles: 'Nouilles et vermicelles', riz: 'Riz et galettes', sauces: 'Sauces et huiles', pain: 'Pain et pâte', legumes: 'Légumes et herbes', fruits: 'Fruits', tofu: 'Tofu, œufs et produits frais', epices: 'Épices, sucre et épicerie', desserts: 'Glaces et desserts', boissons: 'Boissons' };
const REGLES = [['boissons', /^b-|prosecco|aperol|eau gazeuse|^cafe|^the |biere/], ['desserts', /glaces? |givre|biscuit|tapioca/], ['pain', /baguette|pain|pate feuilletee|farine/], ['nouilles', /nouille|vermicelle/], ['riz', /^riz|galette/], ['epices', /cinq-epices|epices|assaisonnement|sucre$|miel|^sel|poivre|sirop|cacahuete|amande|noix/], ['sauces', /nuoc|sauce|tamari|mayonnaise|huile|vinaigre|lait de coco/], ['fruits', /citron(?!nelle)|mangue|yuzu|litchi|orange|ananas|fruit/],
  ['mer', /crevette|poisson|saumon|calamar/], ['tofu', /tofu|(?<!b)oeuf|fromage|beurre|lait|creme/], ['viande', /porc|boeuf|poulet|pate|canard|agneau|dinde|viande/], ['legumes', /./]];
const famille = i => { const n = String(i.nom).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe'); return REGLES.find(([, r]) => r.test(i.id.startsWith('b-') ? i.id : n))[0]; };

export function creerReappro(C) {
  const { Err, DATA, BOUTIQUES, OFFICIELLES, SOUS, reglages, sauver, ecrire, gestion, ecrireGestion, gBesoin, REMISE, photo, indispo, limite } = C;
  const F = path.join(DATA, 'reappro.json'), lire = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { liste: [] }; throw e; } };
  const fiche = (g, p) => { const r = REMISE.recetteDe(g, p.nom), b = r ? gBesoin(g, r.lignes) : {}; return Object.keys(b).length ? b : null; };

  function etat(bm = '') {
    const s = reglages(), g = gestion() || {}, bs = OFFICIELLES.filter(b => !bm || b === bm), f = REMISE.faisable(s), L = REMISE.plats(s), utiles = new Set();
    const plats = L.map(p => { const b = fiche(g, p); for (const id of Object.keys(b || {})) utiles.add(id); return { id: p.id, nom: p.nom, sous: p.sous, prix: p.prix, photo: photo(p, s), besoin: b }; });
    return { lot: LOT, familles: FAMILLES, boutiques: Object.fromEntries(bs.map(b => [b, BOUTIQUES[b].nom])), rayons: Object.fromEntries(Object.entries(SOUS).filter(([k]) => plats.some(p => p.sous === k))), plats,
      ingredients: Object.fromEntries((g.ingredients || []).filter(i => utiles.has(i.id)).map(i => [i.id, { nom: i.nom, unite: i.unite, f: famille(i) }])),
      restes: Object.fromEntries(bs.map(b => [b, Object.fromEntries(L.filter(p => Number.isInteger(s.stock?.[b]?.[p.id])).map(p => [p.id, s.stock[b][p.id]]))])), rupture: Object.fromEntries(bs.map(b => [b, indispo(s, b)])),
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
    return { boutique: bt, plats, ingredients, sansFiche };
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
    const c = h.liste.find(x => x.id === b.id && (!bm || x.boutique === bm)); if (!c) throw new Err(404, 'Commande introuvable.'); if (c.etat !== 'commandee') throw new Err(409, 'Cette commande est déjà traitée.');
    if (b.action === 'recevoir') { entrer(c); c.etat = 'recue'; c.recueLe = le; c.recuePar = moi.nom; } else if (b.action === 'annuler') { c.etat = 'annulee'; c.recueLe = le; c.recuePar = moi.nom; } else throw new Err(400, 'Action inconnue.');
    garder(); return etat(bm);
  }
  return { etat, agir };
}
