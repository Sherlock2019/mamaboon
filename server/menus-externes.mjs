/* « Importer un menu » (Jeff, 25 Dec 2026): the text of a menu page copied from Zelty, Uber Eats, Deliveroo or any site, read into the price-list
   format that the preview of « Catalogue par boutique » already knows. Nothing is fetched here: these platforms close their menus to robots,
   and a page the owner copies always works. Nothing is written either: the owner ticks the lines, then publishes. */
import { plat, cle } from './tarifs.mjs';

const PRIX = /^(?:€\s?(\d{1,3}(?:[.,]\d{1,2})?)|(\d{1,3}(?:[.,]\d{1,2})?)\s?€)\s*(?:[•·(|+].*)?$/u;
const RUPTURE = /^(unavailable|sold out|indisponible|[ée]puis[ée]e?|en rupture|rupture|rupture de stock|actuellement indisponible)$/i;
const BRUIT = /^(item|image|photo|new|nouveau|populaire|popular|ajouter|add|ajout rapide|quick add|\+|•|·|n[°o] ?\d+ .*|#\d+ .*|\d{1,3} ?% ?(\(\d+\))?|\d+ ?kcal|total|sous-total|subtotal|empty cart|panier vide|cart|validate cart|see more|voir plus)$/i;
const RAYON = [[/^(boons?|bo ?buns?|bò bún)$/i, 'Boons'], [/^(coms?|c[ơo]ms?)$/i, 'Coms'], [/^(banh mis?|b[áa]nh m[ìi]s?|sandwichs?)$/i, 'Banh mi'], [/^(encas|entr[ée]es?|snacking|starters?|nems?)$/i, 'Entrees'], [/^(desserts?|douceurs)$/i, 'Desserts'], [/^(boissons?|drinks?|bi[èe]res?|softs?|jus|alcools?)$/i, 'Boissons'], [/^(ph[ởo]s?|soupes?|plats?.{0,30}|formules?.{0,30}|menus?)$/i, 'Formules']];
const rayon = l => l.length <= 40 && (RAYON.find(([re]) => re.test(l)) || [])[1], ALCOOL = /\b(bi[èe]re|vin|ros[ée]|cocktail|punch|rhum|sake|sak[ée]|champagne|prosecco)\b/i, SANS = /sans alcool/i;

/** Text of a menu page → [{ nom, cat, prix, dispo, desc, allergenes }]. A price sits right under a name, or under a name and its description. */
export function lireMenu(texte) {
  const L = String(texte || '').replace(/\r/g, '').split('\n').map(l => l.replace(/[\u00a0\u202f\t ]+/g, ' ').trim()).filter(Boolean), R = [], vus = new Set(); let cat = '', debut = 0;
  const prix = l => { const m = PRIX.exec(l); return m ? +(m[1] || m[2]).replace(',', '.') : null; }, long = l => l.length > 60 || /[.!…]$/.test(l);
  for (let i = 0; i < L.length; i++) { const p = prix(L[i]); if (p === null) continue;
    let k = i - 1, dessus = '', dispo = true; const utile = () => { while (k >= debut && (BRUIT.test(L[k]) || RUPTURE.test(L[k]))) { if (RUPTURE.test(L[k])) dispo = false; k--; } }; utile();
    if (k > debut && long(L[k])) { dessus = L[k--]; utile(); } /* name, description, price */
    if (k < debut) { debut = i + 1; continue; } const nom = L[k];
    let j = k - 1; while (j >= debut && (BRUIT.test(L[j]) || RUPTURE.test(L[j]))) { if (RUPTURE.test(L[j])) dispo = false; j--; }
    if (R.length && R.at(-1).fin === debut) { const d = L.slice(debut, j + 1).filter(l => !rayon(l) && !BRUIT.test(l) && !RUPTURE.test(l)); if (!R.at(-1).desc && d.length) R.at(-1).desc = d.join(' '); }
    for (let c = debut; c <= j; c++) { const y = rayon(L[c]); if (y) cat = y; }
    R.push({ nom, cat, prix: p, dispo, desc: dessus, fin: i + 1 }); debut = i + 1; }
  if (R.length && !R.at(-1).desc && L[debut] && !BRUIT.test(L[debut])) R.at(-1).desc = L[debut];
  return R.filter(x => { const c = plat(x.nom) + '|' + x.prix; if (x.prix < .1 || !/\p{L}{2}/u.test(x.nom) || x.nom.length > 120 || vus.has(c)) return false; vus.add(c); return true; })
    .map(({ fin, ...x }) => ({ ...x, desc: x.desc === x.nom ? '' : x.desc.slice(0, 700), allergenes: (/allerg[èe]nes?\s*:\s*([^)]*)/i.exec(x.desc) || [])[1]?.trim() || '' })); }

const VIDES = new Set('bacho a au aux avec bio canette d de du en et l la le les maison non notre rk un une artisanale bouteille'.split(' '));
const mots = n => plat(String(n).replace(/\([^)]*\)/g, ' ').replace(/\d+\s?cl\b/gi, ' ')).split(' ').filter(m => m && !VIDES.has(m)), dans = (a, b) => a.every(m => b.includes(m));
/** Finds the dish of the site: same words first, then all the words of one name inside the other, only when one single dish fits. */
export function relier(lignes, plats) {
  const P = plats.map(p => ({ id: p.id, c: cle(p.nom), m: mots(p.nom) })), pris = new Set(), out = lignes.map(() => ''), prendre = (i, l) => { const x = l.filter(p => !pris.has(p.id)); if (!out[i] && x.length === 1) { out[i] = x[0].id; pris.add(x[0].id); } }, M = lignes.map(l => mots(l.nom));
  lignes.forEach((l, i) => prendre(i, P.filter(p => p.c === cle(l.nom)))); lignes.forEach((l, i) => prendre(i, P.filter(p => p.m.length === M[i].length && dans(p.m, M[i])))); lignes.forEach((l, i) => { const x = P.filter(p => p.m.length > 1 && dans(p.m, M[i])), n = Math.max(0, ...x.map(p => p.m.length)); prendre(i, x.filter(p => p.m.length === n)); });
  /* a shorter name on the page (« Lipton » for « Lipton Ice Tea »), when one single dish has all its words */ lignes.forEach((l, i) => { if (M[i].length > 1 || M[i][0]?.length > 4) prendre(i, P.filter(p => dans(M[i], p.m))); }); return out; }

const cel = v => /[;"\n]/.test(v = String(v ?? '')) ? `"${v.replace(/"/g, '""')}"` : v, nb = v => v === null ? 'non vendu' : v.toFixed(2).replace('.', ',');
/** The price list to preview. On site: a dish already sold keeps its price; only click & collect takes the price of the page. */
export function enCsv(lignes, plats) {
  const id = relier(lignes, plats), P = new Map(plats.map(p => [p.id, p]));
  return [['id', 'categorie', 'produit', 'prix_sur_place_ttc_eur', 'prix_click_collect_ttc_eur', 'tva_sur_place_pct', 'tva_retrait_pct', 'statut', 'description', 'allergenes', 'note'], ...lignes.map((l, i) => { const p = P.get(id[i]), t = ALCOOL.test(l.nom) && !SANS.test(l.nom) ? 20 : 10, formule = /^(menu|formule)\b/i.test(l.nom);
    return [id[i], l.cat, l.nom.replace(/[<>]/g, ''), nb(p ? p.place : l.prix), nb(l.dispo ? l.prix : null), String(p ? p.tvaPlace : t).replace('.', ','), String(p ? p.tvaRetrait : t).replace('.', ','), formule ? 'Menu avec choix : le site ne sait pas encore demander les choix' : '', l.desc.replace(/[<>]/g, ''), l.allergenes, l.dispo ? '' : 'Indisponible sur la page copiée : ne sera plus vendu en click & collect']; })].map(r => r.map(cel).join(';')).join('\r\n'); }

/* ── each shop's own pages on the platforms (Jeff, 25 Dec 2026) ── the server does not read them: checked that day with a plain request, Uber Eats and
   Deliveroo answer 403 and Zelty's page holds no dish (its data asks for an official key). The admin opens the page, copies it, and the site compares. */
export const PLATEFORMES = { zelty: ['Zelty', /(^|\.)zelty-order\.fr$/], uber: ['Uber Eats', /(^|\.)ubereats\.com$/], deliveroo: ['Deliveroo', /(^|\.)deliveroo\.(fr|com)$/] };
export const liens = (s, b, defaut = {}) => Object.entries(PLATEFORMES).map(([k, [nom]]) => { const x = s.menusEnLigne?.[b]?.[k] || {}; return { k, nom, url: x.url ?? defaut[k] ?? '', le: x.le || '' }; });
export function ecrireLiens(x, b, L, Err) {
  if (!L || typeof L !== 'object' || Array.isArray(L)) throw new Err(400, 'Adresses invalides.'); const out = { ...(x.menusEnLigne?.[b] || {}) };
  for (const [k, [nom, hote]] of Object.entries(PLATEFORMES)) { if (!Object.hasOwn(L, k)) continue; const v = typeof L[k] === 'string' ? L[k].trim() : null; if (v === null || v.length > 400) throw new Err(400, `${nom} : adresse invalide.`);
    if (v) { let u; try { u = new URL(v); } catch { /* below */ } if (!u || u.protocol !== 'https:' || u.username || u.port || !hote.test(u.hostname)) throw new Err(400, `${nom} : collez l’adresse complète de la page du menu, qui commence par https:// et contient ${nom === 'Zelty' ? 'zelty-order.fr' : nom === 'Uber Eats' ? 'ubereats.com' : 'deliveroo.fr'}.`); out[k] = { ...(out[k] || {}), url: u.href }; } else out[k] = { ...(out[k] || {}), url: '' }; }
  x.menusEnLigne = { ...(x.menusEnLigne || {}), [b]: out }; }
export const noter = (x, b, k) => { if (Object.hasOwn(PLATEFORMES, k || '')) x.menusEnLigne = { ...(x.menusEnLigne || {}), [b]: { ...(x.menusEnLigne?.[b] || {}), [k]: { ...(x.menusEnLigne?.[b]?.[k] || {}), le: new Date().toISOString() } } }; };
/** A line already as on the site: nothing to publish. */
export const pareil = (l, p) => !!p && p.propre && p.vendu && (p.menus ? l.retrait === null /* sold only inside the menus here: missing there changes nothing */ : p.retrait === l.retrait);
