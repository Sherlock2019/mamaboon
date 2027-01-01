/* « Nos best sellers », the strip under « Commander maintenant » (owner, 1 Jan 2027: « transform this into a rolling carousel where I can insert image or video », « call it our Best sellers »).
   Edited in Admin › Site web › Site (gourmet/js/admin-bande.js), drawn by gourmet/js/v2.js (caroRoule).
   Setting: s.bande = [{ type: 'plat', id } | { id, type: 'image' | 'video', src, affiche, titre, large, quand: 'toujours' | a theme id, actif }], in the order of the page.
   The dishes themselves stay the best sellers of Admin › Version du site (s.v2.vedettes): here they only have a place; a new one comes last, one that left is forgotten.
   vers = where its « Commander » button leads (owner, 1 Jan 2027, red box): '' no button, 'la-carte' the whole menu, or a section's id; pos = its place at the bottom: droite, centre, gauche.
   large = a picture wider than high: two places on a computer. Uploads: /api/admin/photo and /api/admin/v2/video (carrousel.mjs). A media taken out of the list leaves its file on the disk. */
import fs from 'node:fs'; import path from 'node:path';

export const MAX = 10;
const VIDEO = /^\/api\/videos\/([0-9a-f]{24})\.mp4$/, PHOTO = /^\/api\/photos\/([0-9a-f]{24}\.(?:webp|jpg|png))$/;
/** The strip in order: every best seller once, with the pictures and videos between them. */
export function liste(s, vedettes) {
  const L = (Array.isArray(s.bande) ? s.bande : []).filter(x => x.type !== 'plat' || vedettes.includes(x.id)), la = new Set(L.filter(x => x.type === 'plat').map(x => x.id));
  return [...L, ...vedettes.filter(id => !la.has(id)).map(id => ({ type: 'plat', id }))]; }
/** What the page receives: dishes by id, and the media that are switched on. */
export const pub = (s, vedettes) => liste(s, vedettes).filter(x => x.type === 'plat' || x.actif).map(x => x.type === 'plat' ? { plat: x.id } : { [x.type]: x.src, ...(x.affiche ? { affiche: x.affiche } : {}), titre: x.titre, large: x.large, ...(x.vers ? { vers: x.vers, pos: x.pos || 'droite' } : {}), ...(x.quand === 'toujours' ? {} : { quand: x.quand }) });

export function lire(b, vedettes, themes, DATA, Err, rubriques = []) {
  const non = t => { throw new Err(400, t); }, la = (d, f) => fs.existsSync(path.join(DATA, d, f)); if (!b || !Array.isArray(b.liste) || b.liste.length > MAX + 40) non('Liste invalide.');
  if (b.liste.filter(x => x?.type !== 'plat').length > MAX) non(`Nos best sellers : ${MAX} images et vidéos au maximum.`); const vus = new Set();
  return b.liste.map((x, i) => {
    const n = `Élément ${i + 1} : `; if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(x.id) || vus.has(x.type + x.id)) non(n + 'identifiant invalide.'); vus.add(x.type + x.id);
    if (x.type === 'plat') return vedettes.includes(x.id) ? { type: 'plat', id: x.id } : null; /* no longer a best seller: an admin page opened before */
    if (!['image', 'video'].includes(x.type)) non(n + 'image ou vidéo.'); if (typeof x.actif !== 'boolean' || typeof x.large !== 'boolean') non(n + 'incomplet.');
    if (x.quand !== 'toujours' && !themes.includes(x.quand)) non(n + 'choisissez quand l’afficher.'); if (typeof x.titre !== 'string' || x.titre.trim().length > 60) non(n + 'titre de 60 caractères au maximum.');
    const src = String(x.src || ''), m = src.match(x.type === 'video' ? VIDEO : PHOTO); if (!m || !la(x.type === 'video' ? 'videos' : 'photos', x.type === 'video' ? m[1] + '.mp4' : m[1])) non(n + (x.type === 'video' ? 'ajoutez une vidéo.' : 'ajoutez une image.'));
    const a = x.type === 'video' && String(x.affiche || '').match(PHOTO); return { id: x.id, type: x.type, src, affiche: a && la('photos', a[1]) ? x.affiche : '', titre: x.titre.trim(), large: x.large, quand: x.quand, actif: x.actif,
      ...(typeof x.vers === 'string' && x.vers ? { vers: rubriques.includes(x.vers) ? x.vers : 'la-carte' /* a section deleted meanwhile */, pos: ['droite', 'centre', 'gauche'].includes(x.pos) ? x.pos : 'droite' } : {}) }; }).filter(Boolean);
}
