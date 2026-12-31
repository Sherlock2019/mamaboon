/* What each sale leaves (owner's spec, 31 Dec 2026: « Finance · Profitability by dish, channel and restaurant »).
   Contribution = net sales without VAT − ingredients − packaging − delivery − commission, before rent and wages.
   The costs are written on the order when it is paid (o.couts) and never move again: a new ingredient price only changes the next sales.
   A refund takes the revenue away and keeps the costs, the food was made. An order cancelled before the kitchen started costs nothing.
   A cost that was unknown at the payment is filled in later with today's figure, once the owner has given it, and counted as an estimate.
   A dish without a known cost is never guessed: its sales are shown apart and the contribution is then a maximum (« au plus »). */
import { rembourseDe } from './bonus.mjs';
export const CANAUX = { retrait: 'Site, retrait', livraison: 'Site, livraison', borne: 'Borne', partenaire: 'Partenaires (API)', comptoir: 'Caisse', uber: 'Uber Eats', deliveroo: 'Deliveroo', caisse: 'Caisse importée' };
const A_REGLER = Object.keys(CANAUX), JOUR = 864e5, CUISINEE = ['preparation', 'prete', 'remise'];
export const canalDe = o => o.partenaire ? 'partenaire' : ['livraison', 'entreprise'].includes(o.mode) ? 'livraison' : o.pos ? 'comptoir' : o.source === 'kiosque' ? 'borne' : 'retrait';
/** One sale, in cents. `couts.ingredients` holds only the known ones; `inconnu` = net sales of the dishes without a cost. */
export const contribution = ({ ht, couts, rembourse = 0, total = 0 }) => { const part = total > 0 ? Math.min(1, rembourse / total) : 0, net = ht * (1 - part); return { net, marge: net - couts.ingredients - couts.emballage - couts.livraison - couts.commission, inconnu: (couts.inconnu || 0) * (1 - part) }; };

export function creerCanaux({ Err, reglages, sauver, toutes, importees, coutPlat, composants, produits, maintenant = () => Date.now() }) {
  const regles = (s = reglages()) => ({ emballage: { ...Object.fromEntries(A_REGLER.map(k => [k, 0])), ...(s.canaux?.emballage || {}) }, commission: { ...Object.fromEntries(A_REGLER.map(k => [k, 0])), ...(s.canaux?.commission || {}) } });
  const htDe = o => o.tva?.length ? o.tva.reduce((t, x) => t + x.ht, 0) : Math.round(o.total / 1.1);
  /** the costs of an order with today's prices */
  function calculer(o, s = reglages()) {
    const R = regles(s), canal = canalDe(o), ht = htDe(o), brut = o.lignes.reduce((t, l) => t + l.cents * l.q, 0) || 1, noms = new Map(produits().map(p => [p.id, p.nom]));
    const lignes = o.lignes.map(l => { const ids = l.promo && l.plat ? [l.plat] : composants(l.id); let c = 0; const sans = []; for (const id of ids) { const nom = id === l.id ? l.nom : noms.get(id) || l.nom, x = coutPlat(s, id, nom); if (x === null) { c = null; sans.push({ id, nom }); } else if (c !== null) c += x; } return { sans, id: l.id, cout: c === null ? null : c * l.q, ht: ht * l.cents * l.q / brut }; });
    return { canal, ht, ingredients: lignes.reduce((t, l) => t + (l.cout || 0), 0), emballage: o.service === 'place' ? 0 : R.emballage[canal], livraison: o.livraison?.cout > 0 ? o.livraison.cout : 0, commission: Math.round(o.total * R.commission[canal] / 100), inconnu: Math.round(lignes.reduce((t, l) => t + (l.cout === null ? l.ht : 0), 0)), plats: lignes.map(l => l.cout), sans: lignes.map(l => l.sans) };
  }
  /** Called at each save of an order: written once, at the payment. */
  const poser = o => { if (o.couts || o.test || !o.lignes?.length || !(o.payeLe || o.statut === 'retiree')) return; const { sans, ...c } = calculer(o); o.couts = { ...c, le: new Date(maintenant()).toISOString() }; };

  function tableau({ jours = 30, b = '' } = {}) {
    if (![7, 30, 90].includes(jours)) throw new Err(400, 'Période inconnue.');
    const t1 = maintenant(), t0 = t1 - jours * JOUR, s = reglages(), G = { canaux: {}, boutiques: {}, plats: {} }, vide = () => ({ commandes: 0, q: 0, net: 0, ingredients: 0, emballage: 0, livraison: 0, commission: 0, marge: 0, inconnu: 0, rembourse: 0 }); let estimees = 0;
    const plus = (o, k, x) => { const y = Object.hasOwn(o, k) ? o[k] : o[k] = vide(); for (const [i, v] of Object.entries(x)) y[i] += v; }, tot = {}, A = new Map(), connus = new Set(produits().map(p => p.id));
    for (const o of toutes()) {
      if (o.test || !o.lignes?.length || b && o.boutique !== b || !(o.payeLe || o.statut === 'retiree')) continue; const d = Date.parse(o.payeLe || o.creeLe); if (d < t0 || d > t1) continue;
      const annulee = o.statut === 'annulee', perdue = annulee && !CUISINEE.includes(o.suivi?.cuisine); /* never cooked: no cost at all */ if (perdue) continue;
      let c = o.couts, neuf = null; if (!c || c.inconnu) neuf = calculer(o, s); if (!c) { c = neuf; estimees++; } else if (neuf) { /* only the dishes that had no cost */ const P = c.plats.map((v, i) => v === null ? neuf.plats[i] : v), brut = o.lignes.reduce((t, l) => t + l.cents * l.q, 0) || 1; if (P.some((v, i) => v !== c.plats[i])) estimees++; c = { ...c, plats: P, ingredients: P.reduce((t, v) => t + (v || 0), 0), inconnu: Math.round(o.lignes.reduce((t, l, i) => t + (P[i] === null ? c.ht * l.cents * l.q / brut : 0), 0)) }; }
      const remb = annulee ? o.total : rembourseDe(o), r = contribution({ ht: c.ht, couts: c, rembourse: remb, total: o.total }), part = c.ht ? r.net / c.ht : 0;
      const x = { commandes: 1, net: r.net, ingredients: c.ingredients, emballage: c.emballage, livraison: c.livraison, commission: c.commission, marge: r.marge, inconnu: r.inconnu, rembourse: c.ht - r.net };
      plus(G.canaux, c.canal, x); plus(G.boutiques, o.boutique, x); plus(tot, 't', x);
      /* the dishes share packaging, delivery and commission in proportion of their price: the three tables have the same total */
      const brut = o.lignes.reduce((t, l) => t + l.cents * l.q, 0) || 1; o.lignes.forEach((l, i) => { const p = l.cents * l.q / brut, ing = c.plats[i], net = c.ht * p * part; plus(G.plats, l.nom, { commandes: 1, q: l.q, net, ingredients: ing || 0, emballage: c.emballage * p, livraison: c.livraison * p, commission: c.commission * p, marge: net - (ing || 0) - (c.emballage + c.livraison + c.commission) * p, inconnu: ing === null ? net : 0, rembourse: c.ht * p - net }); if (ing === null) for (const z of neuf?.sans[i] || []) { const y = A.get(z.id) || A.set(z.id, { ...z, net: 0 }).get(z.id); y.net += net; } });
    }
    /* tickets imported from another till or a platform: VAT is not in the file, 10 % is assumed and said on the page */
    const R = regles(s), T = new Map(); for (const x of importees().lignes || []) { const d = Date.parse(x.d); if (!(d >= t0 && d <= t1) || b && x.b !== b) continue; const canal = /uber/i.test(x.c || '') ? 'uber' : /deliveroo/i.test(x.c || '') ? 'deliveroo' : 'caisse', k = x.imp + '|' + (x.cmd || x.d), v = T.get(k) || T.set(k, { canal, b: x.b, l: [] }).get(k); v.l.push(x); }
    for (const v of T.values()) { const ttc = v.l.reduce((t, x) => t + (x.m || 0), 0) || 1, emb = R.emballage[v.canal], com = ttc * R.commission[v.canal] / 100, x = { commandes: 1, net: 0, ingredients: 0, emballage: emb, livraison: 0, commission: com, marge: -emb - com, inconnu: 0, rembourse: 0 };
      for (const l of v.l) { const net = (l.m || 0) / 1.1, u = coutPlat(s, l.id || '', l.p), ing = u === null ? null : u * (l.q || 1), p = (l.m || 0) / ttc; x.net += net; x.ingredients += ing || 0; x.marge += net - (ing || 0); x.inconnu += ing === null ? net : 0; plus(G.plats, l.p, { commandes: 1, q: l.q || 1, net, ingredients: ing || 0, emballage: emb * p, commission: com * p, marge: net - (ing || 0) - (emb + com) * p, inconnu: ing === null ? net : 0 }); }
      plus(G.canaux, v.canal, x); plus(G.boutiques, v.b, x); plus(tot, 't', x); estimees++; }
    const net = o => Object.entries(o).map(([k, x]) => ({ id: k, ...Object.fromEntries(Object.entries(x).map(([i, v]) => [i, Math.round(v)])), taux: x.net > 0 ? Math.round(1000 * x.marge / x.net) / 10 : null, sur: Math.round(x.inconnu) === 0 })).sort((x, y) => y.marge - x.marge);
    const canaux = net(G.canaux).map(c => ({ ...c, nom: CANAUX[c.id] || c.id })), plats = net(G.plats).map(p => ({ ...p, nom: p.id }));
    return { jours, boutique: b, total: net(tot)[0] || null, canaux, boutiques: net(G.boutiques), plats: plats.slice(0, 80), autresPlats: Math.max(0, plats.length - 80), estimees, importees: T.size, regles: regles(s), noms: CANAUX, sansCout: [...A.values()].filter(x => connus.has(x.id)).sort((x, y) => y.net - x.net).slice(0, 12).map(x => ({ ...x, net: Math.round(x.net) })) };
  }
  /** the owner's own cost of a dish, in euros; null = forget it */
  function noterCouts(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d) || !Object.keys(d).length) throw new Err(400, 'Aucun coût à enregistrer.'); const P = new Map(produits().map(p => [p.id, p.nom]));
    for (const [id, v] of Object.entries(d)) { if (!P.has(id)) throw new Err(400, 'Plat inconnu.'); if (v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 200)) throw new Err(400, `${P.get(id)} : un coût entre 0 et 200 €.`); }
    sauver(x => { const c = { ...(x.couts || {}) }; for (const [id, v] of Object.entries(d)) if (v === null) delete c[id]; else c[id] = Math.round(v * 100); x.couts = c; });
  }
  function regler(d) {
    const N = { emballage: {}, commission: {} }; for (const [g, max] of [['emballage', 20], ['commission', 60]]) { if (!d[g] || typeof d[g] !== 'object' || Array.isArray(d[g])) throw new Err(400, 'Réglages incomplets.');
      for (const k of A_REGLER) { const v = d[g][k]; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) throw new Err(400, `${CANAUX[k]} : ${g === 'emballage' ? 'un emballage entre 0 et 20 €' : 'une commission entre 0 et 60 %'}.`); N[g][k] = g === 'emballage' ? Math.round(v * 100) : Math.round(v * 10) / 10; } }
    sauver(x => { x.canaux = N; }); return regles();
  }
  return { poser, calculer, tableau, regler, noterCouts };
}
