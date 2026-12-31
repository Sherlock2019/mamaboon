/* Sales forecast by dish, hour and shop (owner's spec, 31 Dec 2026: « Predict sales by dish, hour and restaurant »). Arithmetic only, no AI:
   the average of the same weekday over the last weeks, the latest weeks counting more, from complete days BEFORE the cutoff only.
   Always measured against the simplest guess (« same as last week ») on the last 7 complete open days, each forecast from the days before it.
   A new dish has no history: it gets the average of the dishes of its family, with a label. A closed day or hour plans zero.
   No sale in the period = no accuracy figure. */
export const VERSION = 'v1 · même jour de semaine, 4 semaines pondérées 4-3-2-1';
const POIDS = [4, 3, 2, 1], NEUF = 7;
export function creerPrevisions({ Err, toutes, BOUTIQUES, JOURS, heures, ferme, plats, composants, maintenant = () => Date.now() }) {
  const paris = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, h: +p.hour }; };
  const plus = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), sem = d => new Date(d + 'T12:00:00Z').getUTCDay(), somme = l => l.reduce((t, x) => t + x, 0);
  const ouvert = (b, d) => (JOURS[b] || []).includes(sem(d)) && !ferme(b, d);
  /** the open hours of a day: [11, 12, 13…]; a slot that ends on the hour does not open the next one */
  const heuresDe = (b, d) => { if (!ouvert(b, d)) return []; const H = new Set(); for (const [de, a] of heures(b, d) || []) for (let h = +de.slice(0, 2); h * 60 < +a.slice(0, 2) * 60 + +a.slice(3); h++) H.add(h); return [...H].sort((x, y) => x - y); };
  /** portions sold: date → dish → hour, at the time the customer wanted the food */
  function lire(b) {
    const M = new Map(), vus = new Map(); let premier = null;
    for (const o of toutes()) { if (o.test || o.boutique !== b || !o.lignes?.length || ['annulee', 'attente'].includes(o.statut)) continue;
      const c = paris(o.creeLe), d = o.date || c.date, h = /^\d\d:/.test(o.heure || '') ? +o.heure.slice(0, 2) : c.h; if (!premier || d < premier) premier = d; const J = M.get(d) || M.set(d, new Map()).get(d);
      for (const l of o.lignes) for (const id of l.promo && l.plat ? [l.plat] : composants(l.id)) { const P = J.get(id) || J.set(id, {}).get(id); P[h] = (P[h] || 0) + l.q; if (!vus.has(id) || d < vus.get(id)) vus.set(id, d); } }
    return { M, vus, premier };
  }
  /** the open days of the same weekday before the cutoff, latest first; the shop's own life only */
  function memes(b, d, coupure, premier) { const l = []; for (let x = plus(d, -7), n = 0; n < 10 && l.length < POIDS.length; x = plus(x, -7), n++) if (x < coupure && premier && x >= premier && ouvert(b, x)) l.push(x); return l; }
  /** quantity of one dish at one hour; days before the dish existed are left out */
  function estimer(X, id, h, jours) { const L = jours.filter(x => X.vus.has(id) && x >= X.vus.get(id)); if (!L.length) return null; const p = L.map((_, i) => POIDS[i]), t = somme(p); return L.reduce((q, x, i) => q + (X.M.get(x)?.get(id)?.[h] || 0) * p[i] / t, 0); }
  /** Everything after `coupure` (a day, excluded) is ignored: `X` is cut before any sum. */
  const couper = (X, coupure) => ({ M: new Map([...X.M].filter(([d]) => d < coupure)), vus: new Map([...X.vus].filter(([, d]) => d < coupure)), premier: X.premier && X.premier < coupure ? X.premier : null });
  function prevoir(b, d, X0 = lire(b), coupure = null) {
    if (!Object.hasOwn(BOUTIQUES, b)) throw new Err(400, 'Choisissez une boutique.'); if (!/^\d{4}-\d\d-\d\d$/.test(d || '') || Number.isNaN(Date.parse(d + 'T12:00:00Z'))) throw new Err(400, 'Jour incorrect.');
    const auj = paris(maintenant()).date, C = coupure || (d < auj ? d : auj), X = couper(X0, C), H = heuresDe(b, d), J = memes(b, d, C, X.premier), L = plats(b), out = [];
    const F = {}; for (const p of L) { if (!X.vus.has(p.id)) continue; const e = H.map(h => estimer(X, p.id, h, J) || 0); (F[p.sous] ||= []).push(e); }
    for (const p of L) { const jeune = !X.vus.has(p.id) || !J.some(x => x >= X.vus.get(p.id)), fam = F[p.sous] || [], v = H.map((h, i) => jeune ? fam.length ? somme(fam.map(e => e[i])) / fam.length : 0 : estimer(X, p.id, h, J));
      out.push({ id: p.id, nom: p.nom, sous: p.sous, base: jeune ? fam.length ? 'famille' : 'rien' : 'historique', heures: Object.fromEntries(H.map((h, i) => [h, Math.round(v[i] * 10) / 10])), total: Math.round(somme(v) * 10) / 10, preparer: H.length ? Math.ceil(somme(v) - 0.05) : 0 }); }
    return { boutique: b, date: d, ferme: !H.length, version: VERSION, coupure: C, jours: J, heures: H, plats: out.sort((x, y) => y.total - x.total || x.nom.localeCompare(y.nom)) };
  }
  /** The last 7 complete open days, each forecast with the days before the whole period only. */
  function verifier(b, X = lire(b)) {
    const auj = paris(maintenant()).date, D = []; for (let x = plus(auj, -1), n = 0; n < 60 && D.length < NEUF; x = plus(x, -1), n++) if (ouvert(b, x)) D.unshift(x); if (!D.length) return { jours: [], unites: 0, precision: null, reference: null, plats: [], heures: [] };
    const C = D[0], Y = couper(X, C), ids = new Set(); for (const d of D) for (const id of X.M.get(d)?.keys() || []) ids.add(id); for (const id of Y.vus.keys()) ids.add(id); const noms = new Map(plats(b).map(p => [p.id, p.nom]));
    let u = 0, e = 0, r = 0; const P = {}, HH = {}; for (const d of D) { const J = memes(b, d, C, Y.premier); /* same weekday last week, never a day of the period under test */ let sd = plus(d, -7); while (sd >= C) sd = plus(sd, -7);
      const S = new Set(heuresDe(b, d)); for (const id of ids) for (const h of Object.keys(X.M.get(d)?.get(id) || {})) S.add(+h);
      for (const id of ids) for (const h of S) { const v = X.M.get(d)?.get(id)?.[h] || 0, f = estimer(Y, id, h, J) || 0, w = Y.M.get(sd)?.get(id)?.[h] || 0, a = Math.abs(v - f), z = Math.abs(v - w); u += v; e += a; r += z; const p = P[id] ||= { u: 0, e: 0, r: 0 }, q = HH[h] ||= { u: 0, e: 0, r: 0 }; p.u += v; p.e += a; p.r += z; q.u += v; q.e += a; q.r += z; } }
    const taux = (x, n) => n > 0 ? Math.round(1000 * x / n) / 10 : null, tri = o => Object.entries(o).filter(([, x]) => x.u > 0).map(([k, x]) => ({ id: k, nom: noms.get(k) || k, unites: x.u, erreur: taux(x.e, x.u), reference: taux(x.r, x.u) }));
    return { version: VERSION, coupure: C, jours: D, unites: u, erreur: taux(e, u), reference: taux(r, u), mieux: u > 0 ? e <= r : null, plats: tri(P).sort((x, y) => y.unites - x.unites).slice(0, 25), heures: tri(HH).sort((x, y) => x.id - y.id).map(h => ({ ...h, nom: h.id + ' h' })) };
  }
  function etat(b, d) { const X = lire(b), auj = paris(maintenant()).date; let j = d; if (!j) { j = auj; for (let n = 0; n < 14 && !ouvert(b, j); n++) j = plus(j, 1); } const p = prevoir(b, j, X); if (j > plus(auj, 28)) throw new Err(400, 'Au plus 28 jours à l’avance.'); return { ...p, aujourdhui: auj, controle: verifier(b, X) }; }
  return { prevoir, verifier, etat };
}
