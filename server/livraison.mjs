/* Delivery price engine (owner, 24 Dec 2026): the customer chooses « livraison », MamaBoon chooses the courier and the price.
   Pure functions, integer euro cents, one configuration per shop (settings.livraisonAuto[shop], Admin › Version du site).
   No courier API is connected yet: `cout` is the reference cost typed in the admin, MamaBoon carries the difference with the real invoice. */
export const NOMS_COURSIER = { cyclo: 'CycloSophia', uber: 'Uber Direct', deliveroo: 'Deliveroo Express' };
/** CycloSophia rides in Sophia only: never at Antibes, whatever the settings say. */
export const permis = (coursier, boutique) => coursier !== 'cyclo' || boutique === 'sophia';

export const TARIF = b => ({
  actif: true, plafond: 600,
  /* frais null = the real cost of the courier */
  bandes: [{ min: 0, frais: null }, { min: 1500, frais: 490 }, { min: 2500, frais: 390 }, { min: 3000, frais: 290 }, { min: 4000, frais: 190 }, { min: 6000, frais: 0 }],
  coursiers: { cyclo: { actif: b === 'sophia', cout: 450, km: 5, rang: 1 }, uber: { actif: true, cout: 590, km: 5, rang: 2 }, deliveroo: { actif: false, cout: 590, km: 5, rang: 3 } }
});
export const tarifDe = (s, b) => { const D = TARIF(b), x = (s.livraisonAuto || {})[b] || {};
  return { ...D, ...x, coursiers: Object.fromEntries(Object.keys(D.coursiers).map(k => [k, { ...D.coursiers[k], ...((x.coursiers || {})[k] || {}) }])) }; };

/** Couriers able to deliver at this distance: cheapest first, then the shop's order of preference. */
export const eligibles = (T, b, km) => Object.entries(T.coursiers).filter(([k, c]) => c.actif && permis(k, b) && km <= c.km).sort(([, x], [, y]) => x.cout - y.cout || x.rang - y.rang).map(([id, c]) => ({ id, ...c }));
export const rayon = (T, b) => Math.max(0, ...Object.entries(T.coursiers).filter(([k, c]) => c.actif && permis(k, b)).map(([, c]) => c.km));

/** What the customer pays: the band's fee, never more than the courier costs, and MamaBoon never adds more than the limit. */
export function fraisClient(T, cout, panier) {
  let f = null; for (const z of T.bandes) if (panier >= z.min) f = z.frais;
  return Math.max(f === null ? cout : Math.min(f, cout), cout - T.plafond, 0);
}

/** Price for a basket (products after discounts, without delivery). null = nobody delivers there. */
export function tarifer(T, b, km, panier) {
  const c = eligibles(T, b, km)[0]; if (!c) return null;
  const frais = fraisClient(T, c.cout, panier), suite = T.bandes.filter(z => z.min > panier).map(z => ({ seuil: z.min, manque: z.min - panier, frais: fraisClient(T, c.cout, z.min) }));
  const prochain = suite.find(z => z.frais < frais) || null, offert = suite.find(z => z.frais === 0) || null;
  return { livreur: c.id, cout: c.cout, frais, aide: c.cout - frais, prochain, offert };
}

/** Settings sent by the admin page, checked. `non(message)` throws. */
export function lireTarif(x, b, non) {
  const N = (v, min, max, nom) => { if (!Number.isInteger(v) || v < min || v > max) non(`${nom} : un montant entre ${min / 100} et ${max / 100} €.`); return v; };
  if (!x || !Array.isArray(x.bandes) || !x.coursiers || typeof x.coursiers !== 'object') non('Réglages de livraison incomplets.');
  if (!x.bandes.length || x.bandes.length > 10) non('Entre 1 et 10 paliers.');
  const bandes = x.bandes.map(z => ({ min: N(z?.min, 0, 100000, 'Palier'), frais: z.frais === null ? null : N(z.frais, 0, 20000, 'Prix client') })).sort((p, q) => p.min - q.min);
  if (bandes[0].min !== 0) non('Le premier palier commence à 0 €.');
  if (new Set(bandes.map(z => z.min)).size !== bandes.length) non('Deux paliers ont le même montant.');
  const coursiers = {};
  for (const [k, d] of Object.entries(TARIF(b).coursiers)) { const c = x.coursiers[k] || {}; if (typeof c.km !== 'number' || !(c.km >= .1 && c.km <= 50)) non(`${NOMS_COURSIER[k]} : distance entre 0,1 et 50 km.`);
    if (c.actif === true && !permis(k, b)) non(`${NOMS_COURSIER[k]} ne livre pas à Antibes.`);
    coursiers[k] = { actif: c.actif === true, cout: N(c.cout, 0, 20000, NOMS_COURSIER[k]), km: Math.round(c.km * 10) / 10, rang: d.rang }; }
  return { actif: x.actif === true, plafond: N(x.plafond, 0, 20000, 'Participation maximum'), bandes, coursiers };
}

/** Names and wishes per meal → the « étiquettes » the kitchen screen, the ticket and the e-mail already show. */
export function etiquettesDe(details, lignes, texte) {
  if (!Array.isArray(details)) return [];
  const reste = Object.fromEntries(lignes.map(l => [l.id, l.q])), nom = Object.fromEntries(lignes.map(l => [l.id, l.nom]));
  return details.slice(0, 60).map(d => { if (!d || typeof d.id !== 'string' || !Object.hasOwn(reste, d.id) || reste[d.id]-- <= 0) return '';
    const n = texte(d.nom, 40, 'Prénom', false), c = texte(d.note, 120, 'Consigne', false); return n || c ? `${n ? n + ' : ' : ''}${nom[d.id]}${c ? ' (' + c + ')' : ''}` : ''; }).filter(Boolean);
}
