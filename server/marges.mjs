/* Suggestions that earn the most (owner, 31 Dec 2026: « Margin-aware upselling »). Starters, desserts and drinks on sale, sorted by what is left after the
   ingredients, without VAT. The cost of a dish = the owner's own figure (s.couts[id], cents), else its recipe when every ingredient has a price.
   No known cost = the dish keeps the usual order of the site: nothing is guessed. The public page only receives an order of dishes, never a cost or a margin. */
import { alcool } from './legal.mjs';
const SOUS = ['entrees', 'desserts', 'boissons'], GARDE = 3e4;

export function creerMarges({ Err, reglages, sauver, gestion, gNorm, gBesoin, produits, venteOk, tva }) {
  const unitaire = i => i.unite === 'piece' ? i.prix : i.prix / 1000;
  /** ingredients of one portion, in cents; null when the recipe or one of its prices is missing, or when the back office still holds the demo data */
  function recette(g, nom) {
    if (!g || g.reglages?.demo) return null; const n = gNorm(nom); let r = null, len = 0;
    for (const x of g.recettes || []) { if (!(x.lignes || []).length) continue; if (gNorm(x.nom).trim() === n.trim()) { r = x; break; } for (const m of String(x.mots || '').split(',').map(y => gNorm(y).trim()).filter(Boolean)) if (n.includes(m) && m.length > len) { r = x; len = m.length; } }
    if (!r) return null; let t = 0; const L = Object.entries(gBesoin(g, r.lignes)); if (!L.length) return null;
    for (const [id, q] of L) { const i = g.ingredients.find(x => x.id === id); if (!(i?.prix > 0)) return null; t += q * unitaire(i); }
    return Math.round(t * 100);
  }
  /** cost of one portion in cents, for any dish: the owner's figure, else the recipe, else null */
  const cout = (s, id, nom) => { const own = s.couts || {}; return Object.hasOwn(own, id) ? own[id] : recette(gestion(), nom); };
  const cotes = (s, b) => produits(s, b).filter(p => p.rayon === 'trattoria' && SOUS.includes(p.sous) && !p.masque && p.prix > 0 && venteOk(p.id, s) && !alcool(s, p.id, p.nom));
  function table(s, b) { const g = gestion(), own = s.couts || {};
    return cotes(s, b).map(p => { const r = recette(g, p.nom), cout = Object.hasOwn(own, p.id) ? own[p.id] : r, ht = Math.round(p.prix * 100 / (1 + tva(s, b, p) / 100)); return { id: p.id, nom: p.nom, sous: p.sous, prix: Math.round(p.prix * 100), ht, cout, source: Object.hasOwn(own, p.id) ? 'saisi' : r !== null ? 'recette' : '', marge: cout === null ? null : ht - cout }; }); }
  const garde = new Map(), actif = s => s.margesConseil !== false;
  /** Ids of the sides, best margin first; empty while no cost is known. */
  function classement(s, b) { if (!actif(s)) return []; const c = garde.get(b); if (c && Date.now() - c.t < GARDE) return c.l; let l = []; try { l = table(s, b).filter(x => x.marge > 0).sort((x, y) => y.marge - x.marge).map(x => x.id).slice(0, 40); } catch (e) { console.error('marges', e.message); } garde.set(b, { t: Date.now(), l }); return l; }
  const etat = (s, b) => ({ actif: actif(s), plats: table(s, b) });
  function regler(d, b) {
    if (typeof d.actif !== 'boolean' || !d.couts || typeof d.couts !== 'object' || Array.isArray(d.couts)) throw new Err(400, 'Réglages incomplets.');
    const ok = new Map(produits(reglages(), b).map(p => [p.id, p])), N = {}; for (const [id, v] of Object.entries(d.couts)) { if (!ok.has(id)) throw new Err(400, 'Plat inconnu.'); if (v === null) { N[id] = null; continue; } if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 200) throw new Err(400, `${ok.get(id).nom} : un coût entre 0 et 200 €.`); N[id] = Math.round(v * 100); }
    const s = sauver(x => { const c = { ...(x.couts || {}) }; for (const [id, v] of Object.entries(N)) if (v === null) delete c[id]; else c[id] = v; x.couts = c; x.margesConseil = d.actif; }); garde.clear(); return etat(s, b);
  }
  return { classement, etat, regler, cout };
}
