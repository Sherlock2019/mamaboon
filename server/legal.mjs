/* What French law asks to show on each dish (founder's request, 25 Dec 2026): the 14 declared allergens, the origin of the meat, and the
   rule on alcohol (18 or over). Typed in the back office (s.fiches[id]); until a dish is checked there, the site says what is known and what
   must be asked in the shop: nothing is invented. An order with alcohol is refused unless the customer confirms their age. */
export const ALLERGENES = ['gluten', 'crustacés', 'œuf', 'poisson', 'arachide', 'soja', 'lait', 'fruits à coque', 'céleri', 'moutarde', 'sésame', 'sulfites', 'lupin', 'mollusques'];
const VIANDE = /(porc|poulet|b(œ|oe)uf|canard|agneau|veau|dinde|volaille|jambon)/i, ALCOOL = /\bbi[eè]res?\b|cocktail|\bvins?\b|champagne|spritz/i, SANS = /virgin|sans alcool|mocktail|vinaigre/i;
/* fill in one answer per meat for all the dishes (Jeff, 25 Dec 2026) */
const VIANDES = { bœuf: /b(œ|oe)uf/i, veau: /\bveau/i, porc: /\bporc|jambon/i, agneau: /agneau/i, poulet: /poulet/i, volaille: /volaille|dinde/i, canard: /canard/i };
const fiche = (s, id) => Object.hasOwn(s.fiches || {}, id) ? s.fiches[id] : {};
/** Is this line alcohol? The owner's answer for the dish wins, otherwise its name decides. */
export const alcool = (s, id, nom) => typeof fiche(s, id).alcool === 'boolean' ? fiche(s, id).alcool : ALCOOL.test(nom) && !SANS.test(nom);
export function exigerMajeur(lignes, b, Err) { if (lignes.some(l => l.alcool) && b.majeur !== true) throw new Err(400, 'Votre panier contient de l’alcool : confirmez que vous avez 18 ans ou plus.'); }
const une = (s, p) => { const f = fiche(s, p.id), base = (p.allergenes || '').split(',').map(x => x.trim()).filter(Boolean);
  return { allergenes: f.allergenes || base, verifie: !!f.verifie, origine: f.origine || '', viande: !p.vegetal && VIANDE.test(p.nom + ' ' + (p.desc || '')), viandes: p.vegetal ? [] : Object.keys(VIANDES).filter(k => VIANDES[k].test(p.nom + ' ' + (p.desc || ''))), alcool: alcool(s, p.id, p.nom) }; };
const plats = (s, CARTE, PLATS) => { const l = CARTE.flatMap(x => [...x.plats, ...Object.entries(s.produits || {}).filter(([, p]) => p.nouveau && p.rayon === 'trattoria' && p.sous === x.id).map(([id, p]) => ({ ...p, id }))].filter(p => !s.produits?.[p.id]?.supprime).map(p => ({ ...p, groupe: (CARTE.find(y => y.id === s.produits?.[p.id]?.sous) || x).nom }))), vus = new Set(l.map(p => p.id)); return [...l, ...PLATS.filter(p => !vus.has(p.id) && p.sous === 'traiteur').map(p => ({ ...p, groupe: 'Traiteur' }))]; };
/** For the public pages: a = allergens, v = checked by the shop, o = origin of the meat, vi = has meat, al = alcohol. */
export const publique = (s, CARTE, PLATS) => Object.fromEntries(plats(s, CARTE, PLATS).map(p => { const f = une(s, p); return [p.id, { a: f.allergenes, ...(f.verifie ? { v: 1 } : {}), ...(f.origine ? { o: f.origine } : {}), ...(f.viande ? { vi: 1 } : {}), ...(f.alcool ? { al: 1 } : {}) }]; }));
export const etat = (s, CARTE, PLATS) => ({ liste: ALLERGENES, plats: plats(s, CARTE, PLATS).map(p => ({ id: p.id, nom: p.nom, groupe: p.groupe, ...une(s, p) })) });
/** Admin: every changed dish in one go. Everything is checked before anything is written. */
export function ecrire(x, d, CARTE, PLATS, Err) {
  const L = d?.fiches; if (!L || typeof L !== 'object' || Array.isArray(L) || Object.keys(L).length > 200) throw new Err(400, 'Liste invalide.');
  const ids = new Set(plats(x, CARTE, PLATS).map(p => p.id)), out = {};
  for (const [id, f] of Object.entries(L)) {
    if (!ids.has(id) || !f || !Array.isArray(f.allergenes) || f.allergenes.some(a => !ALLERGENES.includes(a)) || typeof f.verifie !== 'boolean' || typeof f.alcool !== 'boolean') throw new Err(400, 'Fiche invalide.');
    const o = typeof f.origine === 'string' ? f.origine.replace(/\s+/g, ' ').trim() : ''; if (o.length > 120 || /[<>"`]/.test(o)) throw new Err(400, 'Origine de la viande : 120 signes au plus, sans guillemets.');
    out[id] = { allergenes: ALLERGENES.filter(a => f.allergenes.includes(a)), verifie: f.verifie, origine: o, alcool: f.alcool };
  }
  x.fiches = { ...(x.fiches || {}), ...out }; }
