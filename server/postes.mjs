/* Kitchen stations (owner, 31 Dec 2026: « Kitchen display organized by preparation station »). A tablet shows one station or all of them; each station says « ready » for its own dishes,
   and the order becomes ready only when every station it needs has finished. Which part of the menu goes where: s.postes = { boons: 'froid', … }, a manager changes it in the kitchen app. */
export const POSTES = { chaud: 'Chaud', froid: 'Froid', boissons: 'Boissons et desserts' };
export const RUBRIQUES = { boons: 'Boons', banhmi: 'Bánh mì', coms: 'Cơm', entrees: 'Nems', aussi: 'Phở et plus', desserts: 'Desserts', boissons: 'Boissons' };
const DEFAUT = { boons: 'froid', banhmi: 'froid', coms: 'chaud', entrees: 'chaud', aussi: 'chaud', desserts: 'boissons', boissons: 'boissons' };

export function creerPostes({ Err, reglages, sauver, composants }) {
  const carte = () => ({ ...DEFAUT, ...(reglages().postes || {}) });
  /** the stations of one line: a menu goes to each station that cooks a part of it; an unknown dish goes to « chaud », never nowhere */
  const deLigne = (id, m = carte()) => [...new Set(composants(id).map(x => m[String(x).replace(/-[^-]*$/, '')] || 'chaud'))];
  const besoin = (o, m = carte()) => Object.keys(POSTES).filter(k => o.lignes.some(l => deLigne(l.id, m).includes(k)));
  const vue = o => { const m = carte(), f = o.suivi?.postes || {}; return Object.fromEntries(besoin(o, m).map(k => [k, !!f[k]])); };
  function regler(b) { const n = {}; for (const k of Object.keys(RUBRIQUES)) { if (!Object.hasOwn(POSTES, String(b[k]))) throw new Err(400, `${RUBRIQUES[k]} : choisissez un poste.`); n[k] = b[k]; } sauver(x => { x.postes = n; }); return etat(); }
  const etat = () => ({ noms: POSTES, rubriques: RUBRIQUES, carte: Object.fromEntries(Object.keys(RUBRIQUES).map(k => [k, carte()[k]])) });
  return { deLigne, besoin, vue, regler, etat };
}
