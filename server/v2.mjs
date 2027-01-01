// MamaBoon V2 (owner, 13 Dec 2026): the version switch, two-step checkout, delivery zones, time slots, tracking, funnel.
// Everything that decides money or delivery is computed here; the browser only shows it.
// V1 keeps its own routes in server.mjs, untouched.
import { exigerMajeur } from './legal.mjs';
import { totalDe } from './bonus.mjs';
import { tarifDe, tarifer, rayon, permis, lireTarif, etiquettesDe } from './livraison.mjs';
import { groupeDe, offreDe, TYPES } from './groupes.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CIBLES, adresse, etatBascule, ipPublique, ligne, script, verifierBascule } from './bascule.mjs';
import { ferme, publique, refus, visible, heuresLe, AVANT_FERMETURE, DEPART, COORD } from './enseigne.mjs';
/* the folder of the release (20261227-144014); empty on a computer: no self-update there */
const VERSION = (process.env.MB_VERSION || path.basename(fs.realpathSync(path.dirname(new URL(import.meta.url).pathname)))).match(/^\d{8}-\d{6}$/)?.[0] || '';
import * as THEMES from './themes.mjs'; import * as PAGEB from './page-business.mjs'; import * as CHANSON from './chanson.mjs'; import * as DERNIERES from './dernieres.mjs'; import * as BANDE from './bande.mjs';

const GEO = process.env.MB_GEO_API || 'https://data.geopf.fr/geocodage/search';
const JOUR_MS = 864e5;

/* Example delivery prices from the owner's V2 brief. They stay "example" (delivery closed to customers) until approved in the admin. */
const ZONES_EX = [{ nom: 'Zone 1', km: 2, min: 15, frais: 2.9 }, { nom: 'Zone 2', km: 5, min: 25, frais: 4.9 }, { nom: 'Zone 3', km: 8, min: 40, frais: 7.9 }];
export const LIVREURS = { maison: 'Équipe MamaBoon', uber: 'Uber Direct', deliveroo: 'Deliveroo Express', cyclo: 'CycloSophia' };
/* couriers a customer may choose (owner, 14 Dec 2026): the order is placed once, on our site; the shop confirms the delivery price with the customer */
export const COURSIERS = ['uber', 'deliveroo', 'cyclo'];
const KM_COURSIER = 30; // further than this is a typing mistake, not a delivery
/* real Google reviews given by the owner (screenshots, 13 Dec 2026), word for word; « … » = the screenshot was cut there. The list saved in the admin
   replaces them. The one naming Antibes is shown at Antibes only. */
/* real 5-star reviews, the nine WITH PHOTOS first, of the Antibes Google page (owner's screenshots, 14 Dec 2026), word for word; … = cut on the screenshot.
   mois = the month of the visit. Photos: the reviewers' own dishes; pictures where a customer's face shows are left out. */
const CITATIONS = [
  { texte: 'My first Pho but definitely not my last!! Truly delicious and the owner is really kind and welcoming. Great value for your money, recommend!', nom: 'Linnea Rosén', note: 5, mois: '2026-12' },
  { texte: 'Best Vietnamese food of my life! Also incredible gluten free menu across the board. We tried the beef bahn mi sandwich, pork boom and tofu curry boom. The booms come with Nem (spring rolls) which were delicious and also gluten free. Highly recommend. Restaurant is on a nice quiet street in Old Town Antibes.', nom: 'Will Tyldesley', note: 5, mois: '2026-05' },
  { texte: 'Super fresh and delicious Vietnamese cuisine. We had the beef pho and crispy pork boon. Both were great! Highly recommended.', nom: 'Stephen Hwang', note: 5, mois: '2026-11' },
  { texte: 'Really great food and such a friendly stuff. We chose the place for the vegan option, the Vegan Boon, which was so delicious. The spring rolls were the best I had ever eaten. Thank you!', nom: 'Eliza Clotea', note: 5, mois: '2026-09' },
  { texte: 'Adorable alley with surprisingly SUPER fresh and flavorful Vietnamese food. Was not expecting to love Asian food in Antibes but this was an awesome meal that felt super healthy and interesting. Meat was cooked well and the rice bowl was …', nom: 'Ava Johns', note: 5, mois: '2026-05' },
  { texte: 'Tucked inside an alley in city center of antibes, this place is worth having a meal. Firstly, no nonsense way to order and then the food comes in less than 5 mins. The food itself was delcious, we left no crumbs. We had vegetarian and pork boon. Owner himself was so friendly and nice. Loved the experience', nom: 'Hasini garikapati', note: 5, mois: '2025-10' },
  { texte: 'Simply Incredible food and very authentic. The owner is fantastic, so welcoming and his passion for what he does is reflected in the food, service and atmosphere. I lived in Vietnam for 8 months and this took me straight back there. The …', nom: 'C J', note: 5, mois: '2024-05' },
  { texte: 'Fabulous place in a quiet, beautiful alleyway. They were able to accommodate nut and gluten allergies. Perfection— delicious food and the staff was so kind. We will be coming back. MERCI BEAUCOUP! …', nom: 'Evelyn Freja', note: 5, mois: '2026-09' },
  { texte: 'Good Vietnamese food. Easy but excellent quality and very nice story behind the name of the place.', nom: 'Francesco -NL-', note: 5, mois: '2026-08' },
  /* then the reviews without photo (owner, 14 Dec 2026: "photo first, then other reviews") */
  { texte: 'Had a delicious gluten-free meal here. The restaurant owner was very knowledgeable about allergens and adapted a dish for my food allergies. Not only was the meal super but the owner was so kind and welcoming…', nom: 'Anna', note: 5, mois: '2026-12' },
  { texte: 'The pho was really good. Good quality ingredients. Loved it!', nom: 'Mihai Leonte', note: 5, mois: '2026-12' },
  { texte: 'Amazing food and passionate owner, I recommend !!', nom: 'Mael CORMIER', note: 5, mois: '' },
  { texte: '…Food was vibrant, fresh and delicious and my kids loved it. Pork was amazingly crispy on the outside and succulent inside. Also the spring rolls inside the noodle bowls were outstanding…', nom: 'Darren Grieves', note: 5, mois: '2026-07' },
  { texte: 'Top..simple bon et Qualitatif.', nom: 'Didier BERGERON', note: 5, mois: '' }
];
const AVIS_ANTIBES = new Set(CITATIONS.map(c => c.texte));
const PHOTOS_NOM = { 'Linnea Rosén': ['assets/avis-linnea.webp'], 'Will Tyldesley': ['assets/avis/will-1.webp', 'assets/avis/will-2.webp'], 'Stephen Hwang': ['assets/avis/stephen-1.webp'], 'Eliza Clotea': ['assets/avis/eliza-1.webp'], 'Ava Johns': ['assets/avis/ava-1.webp', 'assets/avis/ava-2.webp'], 'Hasini garikapati': ['assets/avis/hasini-1.webp', 'assets/avis/hasini-2.webp'], 'C J': ['assets/avis/cj-1.webp', 'assets/avis/cj-2.webp'], 'Evelyn Freja': ['assets/avis/evelyn-1.webp'], 'Francesco -NL-': ['assets/avis/francesco-1.webp'] };
const PHOTO_AVIS = Object.fromEntries(CITATIONS.filter(c => PHOTOS_NOM[c.nom]).map(c => [c.texte, PHOTOS_NOM[c.nom]]));
/* translations shown to visitors in their language (owner, 14 Dec 2026), always marked as translated; the original stays on Google */
const TRAD_NOM = {
  'Linnea Rosén': { de: 'en', fr: 'Mon premier phở, mais certainement pas le dernier !! Vraiment délicieux, et le patron est très gentil et accueillant. Excellent rapport qualité-prix, je recommande !' },
  'Will Tyldesley': { de: 'en', fr: 'La meilleure cuisine vietnamienne de ma vie ! Et un choix sans gluten incroyable sur toute la carte. Nous avons pris le bánh mì au bœuf, le boon au porc et le boon au curry de tofu. Les boons sont servis avec des nems, délicieux et eux aussi sans gluten. Je recommande vivement. Le restaurant est dans une jolie rue calme du vieil Antibes.' },
  'Stephen Hwang': { de: 'en', fr: 'Cuisine vietnamienne très fraîche et délicieuse. Nous avons pris le phở au bœuf et le boon au porc croustillant. Les deux étaient excellents ! Je recommande vivement.' },
  'Eliza Clotea': { de: 'en', fr: 'Très bonne cuisine et personnel vraiment sympathique. Nous avons choisi l’adresse pour son option végane, le Boon végan, qui était délicieux. Les nems étaient les meilleurs que j’aie jamais mangés. Merci !' },
  'Ava Johns': { de: 'en', fr: 'Une ruelle adorable et une cuisine vietnamienne étonnamment SUPER fraîche et pleine de saveurs. Je ne m’attendais pas à adorer un repas asiatique à Antibes, mais c’était un repas génial, qui m’a semblé très sain et intéressant. La viande était bien cuite et le bol de riz était …' },
  'Hasini garikapati': { de: 'en', fr: 'Niché dans une ruelle du centre d’Antibes, cet endroit mérite qu’on y mange. D’abord, on commande simplement, puis les plats arrivent en moins de 5 minutes. La cuisine était délicieuse, nous n’en avons pas laissé une miette. Nous avons pris un boon végétarien et un boon au porc. Le patron lui-même était si sympathique et gentil. Nous avons adoré l’expérience' },
  'C J': { de: 'en', fr: 'Une cuisine tout simplement incroyable et très authentique. Le patron est fantastique, très accueillant, et sa passion pour ce qu’il fait se retrouve dans la cuisine, le service et l’ambiance. J’ai vécu 8 mois au Vietnam et je m’y suis retrouvé d’un coup. Le …' },
  'Evelyn Freja': { de: 'en', fr: 'Un endroit fabuleux dans une belle ruelle calme. Ils ont su s’adapter à des allergies aux fruits à coque et au gluten. La perfection : une cuisine délicieuse et un personnel si gentil. Nous reviendrons. MERCI BEAUCOUP ! …' },
  'Francesco -NL-': { de: 'en', fr: 'Bonne cuisine vietnamienne. Simple, mais d’excellente qualité, et une très belle histoire derrière le nom du lieu.' },
  'Anna': { de: 'en', fr: 'J’ai pris un délicieux repas sans gluten ici. Le patron connaissait très bien les allergènes et a adapté un plat à mes allergies alimentaires. Non seulement le repas était super, mais le patron était si gentil et accueillant…' },
  'Mihai Leonte': { de: 'en', fr: 'Le phở était vraiment bon. Des ingrédients de bonne qualité. J’ai adoré !' },
  'Mael CORMIER': { de: 'en', fr: 'Une cuisine incroyable et un patron passionné, je recommande !!' },
  'Darren Grieves': { de: 'en', fr: '…La cuisine était colorée, fraîche et délicieuse, et mes enfants ont adoré. Le porc était incroyablement croustillant à l’extérieur et fondant à l’intérieur. Et les nems dans les bols de nouilles étaient exceptionnels…' },
  'Didier BERGERON': { de: 'fr', en: 'Top.. simple, good and high quality.' }
};
const TRAD = Object.fromEntries(CITATIONS.filter(c => TRAD_NOM[c.nom]).map(c => [c.texte, TRAD_NOM[c.nom]]));
/* exact Google address of a review (owner, 14 Dec 2026); a link typed in the admin wins; the others open the shop's Google page */
const ID_AVIS = {
  'Will Tyldesley': 'Ci9DQUlRQUNvZENodHljRjlvT21sbk0yOWtTMWx4VWxOWlowUkhNa1Z0YkRWdmMzYxAB',
  'Eliza Clotea': 'Ci9DQUlRQUNvZENodHljRjlvT213MVUwNHRNbWRTY0ZVNVExUnZVRmRqUmpSS1lWRRAB',
  'Ava Johns': 'Ci9DQUlRQUNvZENodHljRjlvT2poTlpEZDNVMjFNWDJWR2JESlFSbEZGUmxKQ05uYxAB',
  'Hasini garikapati': 'Ci9DQUlRQUNvZENodHljRjlvT2xRM1psWnBNRFpzZW1remRETnpXa2RRY0VkWU5sRRAB',
  'Darren Grieves': 'Ci9DQUlRQUNvZENodHljRjlvT25kTVZHbG1hVTVEY1hSdWNuUkhXRkpsTjNGNVRHYxAB'
};
const LIEN_AVIS = Object.fromEntries(CITATIONS.filter(c => ID_AVIS[c.nom]).map(c => [c.texte, `https://www.google.com/maps/reviews/data=!4m8!14m7!1m6!2m5!1s${ID_AVIS[c.nom]}!2m1!1s0x12cdd5a7fdd295ef:0xc86a3caa83b3a35c!3m1!1s2`]));
const BTQ = b => ({
  retrait: true, payRetrait: true, carte: false, prep: 30, cmdMax: 6, repasMax: 40, fermetures: [], indispo: [], note: null, avis: null, citations: process.env.MB_NOM ? [] : CITATIONS /* these customers wrote about MamaBoon: never shown for another restaurant (resto.mjs) */,
  livraison: { approuve: false, suspendu: false, prep: 60, gratuitDes: null, codes: [], jours: b === 'antibes' ? [2, 3, 4, 5, 6] : [1, 2, 3, 4, 5], de: '11:30', a: '14:00', zones: structuredClone(ZONES_EX), livreurs: { maison: true, uber: false, deliveroo: false, cyclo: false }, entreprise: { actif: true, min: 100, frais: 0, km: 8, delaiH: 24 } }
});
const DEF = () => ({ vedettes: ['boons-1', 'coms-0', 'banhmi-2', 'entrees-1'], entreprises: [], boutiques: Object.fromEntries(Object.keys(DEPART).map(b => [b, BTQ(b)])) });
export const reglagesV2 = s => {
  const d = DEF(), v = s.v2 || {};
  const boutiques = Object.fromEntries(Object.keys(d.boutiques).map(b => { const x = (v.boutiques || {})[b] || {}, D = d.boutiques[b], l = x.livraison || {};
    return [b, { ...D, ...x, livraison: { ...D.livraison, ...l, livreurs: { ...D.livraison.livreurs, ...(l.livreurs || {}) }, entreprise: { ...D.livraison.entreprise, ...(l.entreprise || {}) } } }]; }));
  return { ...d, ...v, boutiques };
};
/* V3 (owner, 13 Dec 2026): the V2 site with the big best-seller carousel and the reviews carousel under it; same orders and settings as V2 */
export const uiActive = s => ['v2', 'v3', 'v4', 'v5'].includes(s.ui) ? 'v2' : 'v1'; /* V5 = the site of today, the one that goes on changing (owner, 1 Jan 2027: « name new ui as v5 »); V3 = the same. V4 = « a backup of the current web ui », 1 Jan 2027, before the big top carousel: see sauvegardeV4; its files: git tag v4-2027-01-01. The V4 of before 29 Dec 2026 stays as a preview, ?ui=v4-avant */
const uiSauve = (req, s) => s.ui === 'v4' && !HOTE_V3.test(req.headers.host || '') && !HOTE_V2.test(req.headers.host || '');
/* V4, in the page: no picture and no full-section video on top, the greeting video in the lower carousel as on that day */
const sauvegardeV4 = `;if(window.MB_UI4)(function(){var S=window.MB_SONS,T=window.MB_THEME;if(!S)return;var g=S.videos.filter(function(v){return v.grand&&(!v.quand||(T&&T.id===v.quand))});S.videos=S.videos.filter(function(v){return !v.image&&!v.grand});if(T)T.diapos=g.map(function(v){return{type:'video',src:v.src,leger:v.leger||'',affiche:v.affiche,titre:'',duree:6,son:true}}).concat(T.diapos||[])})();`;
/* phones: the V3 site on every address and version, orders included (owner, 26 Dec 2026: « update all version on mobile to have the same UI »). Computers and tablets keep each version's own look */
const telephone = req => /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(req.headers['user-agent'] || '');
/* V3 has its own address too (owner, 13 Dec 2026: "creat link for v3"): always V3 there, with real orders like the V2 address */
const uiV3 = (req, s) => telephone(req) || HOTE_V3.test(req.headers.host || '') || (!HOTE_V2.test(req.headers.host || '') && ['v3', 'v4', 'v5'].includes(s.ui));
/* V4 (owner, 18 Dec 2026): the V1 site, with the Google reviews moving inside the green banner instead of the Antibes photo; V1 orders and settings */
const uiV4 = () => false; /* the earlier V4: only asked for by its preview address */
/* V2 also has its own address (owner, 13 Dec 2026: "have both version live"): always V2 there, with real orders. The admin switch rules the main address. */
/* the buttons next to « À la carte », one list per shop, in order (owner, 24 Dec 2026: « make those menus list customizable for each location »). Same defaults as BARRE in js/site.js */
/** Ticket Restaurant + cash or card, both handed over at pickup (owner, 24 Dec 2026). The customer gives the voucher amount; the rest always comes from the server's total. */
export const lireMixte = (x, total, Err) => { const ko = t => { throw new Err(400, t); }; if (!x || typeof x !== 'object' || !Number.isInteger(x.ticket) || x.ticket <= 0) ko('Indiquez le montant payé en Ticket Restaurant.'); if (!['especes', 'carte'].includes(x.reste)) ko('Choisissez comment payer le reste : espèces ou carte.'); if (x.ticket >= total) ko('Le montant en Ticket Restaurant doit être inférieur au total.'); return { ticket: x.ticket, reste: x.reste }; };
/** what is due now, even if the total changed since (group discount) */
export const partsMixte = o => { const k = Math.min(o.mixte.ticket, o.total); return [{ moyen: 'ticket', cents: k }, ...(o.total > k ? [{ moyen: o.mixte.reste, cents: o.total - k }] : [])]; };
const RADIOS = ['bois', 'cassette', 'bleu'], radioDe = s => RADIOS.includes(s.radioDesign) ? s.radioDesign : 'bois';
export const BOUTONS = ['croisiere', 'entreprise', 'tickets', 'equipe', 'groupe', 'livraison', 'devis', 'promo'];
/* entreprise = one button that opens Menu Ticket Resto and Menu d'équipe (owner, same day) */
const BARRE = { sophia: ['entreprise', 'groupe', 'livraison', 'devis', 'promo'], antibes: ['croisiere', 'tickets', 'groupe', 'devis', 'promo'] };
export const barreDe = (s, b) => Array.isArray(s.barre?.[b]) ? s.barre[b].filter(k => BOUTONS.includes(k)) : BARRE[b] || BARRE.sophia; /* a shop added in the admin starts with Sophia's buttons */
/** The list sent by the admin, or null when it is not valid. The cruise menu is only made at Antibes. */
export const lireBarre = (b, l) => Object.hasOwn(DEPART, b || '') && Array.isArray(l) && new Set(l).size === l.length && l.every(k => BOUTONS.includes(k) && (k !== 'croisiere' || b === 'antibes')) ? [...l] : null;
/* the group baskets live on V3: the other versions send people there (owner, 24 Dec 2026) */
export const SITE_V3 = (l =>l.find(x => /^https:\/\/website-v3\./.test(x)) || l.find(x => /^https:\/\/new-mamaboon-v3\.fr\.com\./.test(x)) || '')(String(process.env.MB_ORIGINS || '').split(/[\s,]+/).map(x => x.replace(/\/$/, '')).filter(x => /^https:\/\/[a-z0-9.-]+$/i.test(x)));
const HOTE_V2 = /^(new-mamaboon-v2|website-v2)\./, HOTE_V3 = /^(new-mamaboon-v3|website-v3|kiosk|mini|simplemobile)\./, uiDe = (req, s) => telephone(req) || HOTE_V2.test(req.headers.host || '') || HOTE_V3.test(req.headers.host || '') ? 'v2' : uiActive(s);

const km = ([a, b], [c, d]) => { const r = x => x * Math.PI / 180, h = Math.sin(r(d - b) / 2) ** 2 + Math.cos(r(b)) * Math.cos(r(d)) * Math.sin(r(c - a) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const paris = (t = Date.now()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const enMin = h => +h.slice(0, 2) * 60 + +h.slice(3), enH = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const plusJours = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * JOUR_MS).toISOString().slice(0, 10), jourSem = d => new Date(d + 'T12:00:00Z').getUTCDay();
const REPAS = /^(eq-|ef-|boons-|banhmi-|coms-|menu-banhbao|aussi-1|t-)/;
export const nbRepas = l => l.reduce((t, x) => t + (REPAS.test(x.id) ? x.q : 0), 0);

export function creerV2(C) {
  const { Err, reglages, sauver, ecrire, DATA, toutes, lireCmd, ecrireCmd, journal, verifier, FOURNISSEURS, methodesActives, fournisseurAcompte, lancerAcompte, paieAcompte, ACOMPTE_PART, modeTest, texte, validerPanier, retour, limite, memeSite, lireJson, corps, exigerAdmin, HEURES, JOURS, BOUTIQUES, BASE, EMAIL, envoyerZelty } = C;
  const existe = b => { if (!Object.hasOwn(JOURS, b || '')) throw new Err(400, 'Choisissez une boutique.'); return b; };
  const admin = (req, s) => { try { return exigerAdmin(req, s); } catch { return null; } };

  /* ── funnel: daily counters only, no personal data ── */
  const FS = path.join(DATA, 'v2-stats.json'), EV = ['visite', 'produit', 'ajout', 'caisse', 'etape_liv', 'etape_pay', 'plus', 'paiement', 'zone_ko', 'creneau_ko', 'groupe_panneau', 'groupe_cree', 'groupe_whatsapp', 'groupe_copie', 'groupe_qr', 'groupe_mail', 'groupe_partage', 'groupe_rejoint', 'groupe_valide', 'groupe_paye', 'groupe_livre'];
  const lireStats = () => { try { return JSON.parse(fs.readFileSync(FS, 'utf8')); } catch { return {}; } };
  let tampon = {}, minuterie = null;
  const viderStats = () => { clearTimeout(minuterie); minuterie = null; if (!Object.keys(tampon).length) return; const o = lireStats(); for (const [c, n] of Object.entries(tampon)) o[c] = (o[c] || 0) + n; tampon = {};
    const lim = plusJours(paris().date, -400); for (const c of Object.keys(o)) if (c.slice(0, 10) < lim) delete o[c]; ecrire(FS, o); };
  const compter = (ev, b, dev) => { const c = `${paris().date}|${b}|${dev}|${ev}`; tampon[c] = (tampon[c] || 0) + 1; minuterie ||= setTimeout(() => { try { viderStats(); } catch (e) { console.error('v2 stats', e.message); } }, 5000); };

  /* ── time slots: opening hours, closed days, preparation time, capacity ── */
  const JOURS_MAX = 3, JOURS_LOIN = 30; /* every day closed up to J+3 (public holiday, long weekend): pickup on the next open day (owner, 1 Jan 2027), looked for up to J+30 */
  /* the counter's check (owner, 20 Dec 2026: « opening hours synchronised »): the day is open and the time inside opening hours; '' = fine */
  const ouvert = (b, date, h, s) => { const ici = paris().date;
    if (date < ici || (date > plusJours(ici, JOURS_MAX) && !creneaux(b, 'retrait', s).some(j => j.date === date))) return `Retrait possible d’aujourd’hui à J+${JOURS_MAX}.`;
    if (!JOURS[b].includes(jourSem(date)) || ferme(s, b, date)) return 'La boutique est fermée ce jour-là.';
    const H = heuresLe(HEURES, b, date); if (h && !H.some(([de, a]) => enMin(h) >= enMin(de) && enMin(h) <= enMin(a) - AVANT_FERMETURE)) return `Hors des horaires de commande (${H.map(([de, a]) => de + '–' + enH(enMin(a) - AVANT_FERMETURE)).join(', ')}). Les commandes s’arrêtent ${AVANT_FERMETURE} minutes avant la fermeture.`;
    return ''; };
  /* stock per shop (owner, 20 Dec 2026: « ruptures de stock synchronisées »). Out of stock = v2.boutiques[b].indispo (site, counter, kiosk);
     portions left = s.stock[b][id], kept apart from the V2 settings so saving them never resets a count. Taken in the same synchronous step
     as the check, when the order is created (site or counter): two buyers cannot both get the last portion. At 0 the dish goes out of stock. */
  const restes = (s, b) => (s.stock || {})[b] || {};
  function prendre(b, lignes, s, essai = false, quand = null) {
    /* promotion portions were put aside when the offer was published: they have their own count */
    if (lignes.some(l => l.promo)) { if (!quand) throw new Err(409, 'Les plats Last Minute Promotion ne se commandent pas ici. Retirez-les du panier.'); C.PROMO().prendre(lignes, { boutique: b, essai, ...quand }); lignes = lignes.filter(l => !l.promo); }
    const V = reglagesV2(s).boutiques[b], R = restes(s, b), hors = lignes.filter(l => V.indispo.some(id => id === l.id || C.composants(l.id).includes(id)));
    if (hors.length) throw new Err(409, `Indisponible à ${BOUTIQUES[b].nom} : ${hors.map(l => l.nom).join(', ')}. Retirez-le du panier.`);
    const besoin = {}; for (const l of lignes) for (const id of new Set([l.id, ...C.composants(l.id)])) if (Number.isInteger(R[id])) besoin[id] = (besoin[id] || 0) + l.q;
    const manque = Object.entries(besoin).filter(([id, n]) => n > R[id]);
    if (manque.length) throw new Err(409, manque.map(([id, n]) => { const l = lignes.find(x => x.id === id || C.composants(x.id).includes(id)); return `${l ? l.nom : id} : plus que ${R[id]} portion${R[id] > 1 ? 's' : ''}`; }).join(', ') + '. Corrigez le panier.');
    if (!essai) C.INGREDIENTS?.(b, lignes, s); /* the shared ingredients, across the site, the kiosk and the counter */
    const fini = []; if (!essai && Object.keys(besoin).length) sauver(x => { x.stock ||= {}; const S = (x.stock[b] ||= {});
      for (const [id, n] of Object.entries(besoin)) { S[id] = Math.max(0, S[id] - n); if (!S[id]) { delete S[id]; fini.push(id); } }
      if (fini.length) { x.epuises ||= {}; x.epuises[b] = [...new Set([...(x.epuises[b] || []), ...fini])]; } /* sold out by sales, not by hand: a cancelled order may put them back */
      if (fini.length) { x.v2 ||= {}; x.v2.boutiques ||= {}; const B = (x.v2.boutiques[b] ||= {}); B.indispo = [...new Set([...(B.indispo || reglagesV2(x).boutiques[b].indispo), ...fini])]; } });
    return { besoin, fini, suivi: 1 };
  }
  /* portions given back when a group order is left out before cooking: exactly what `prendre` took, once */
  const rendre = (b, pris) => { if (!pris || !Object.keys(pris.besoin || {}).length) return; sauver(x => { x.stock ||= {}; const S = (x.stock[b] ||= {}), B = x.v2?.boutiques?.[b]; for (const [id, n] of Object.entries(pris.besoin)) { const E = x.epuises?.[b] || []; if (E.includes(id) || (!pris.suivi && pris.fini.includes(id))) { S[id] = n; if (B?.indispo) B.indispo = B.indispo.filter(y => y !== id); if (x.epuises?.[b]) x.epuises[b] = E.filter(y => y !== id); } else if (Number.isInteger(S[id])) S[id] += n; } }); };
  /* « Réserver avant de confirmer » (owner, 30 Dec 2026): the basket's portions are kept with the order (o.stockPris). Cancelled before cooking = back on sale, once.
     A payment left open 30 minutes gives them back too; if it is paid after all, they are taken again (never below zero). */
  const garderPris = (o, pris) => { if (pris && Object.keys(pris.besoin).length) o.stockPris = pris; };
  function suivreStock(o) {
    const P = o.stockPris; if (!P) return;
    if (o.statut === 'annulee') { if (!P.rendu && ['recue', 'acceptee', undefined].includes(o.suivi?.cuisine) && o.date >= paris().date) { rendre(o.boutique, P); journal(o, 'Portions remises en vente'); } delete o.stockPris; return; }
    if (P.rendu && o.statut !== 'attente') { const fini = []; sauver(x => { x.stock ||= {}; const S = (x.stock[o.boutique] ||= {}); for (const [id, n] of Object.entries(P.besoin)) if (Number.isInteger(S[id])) { S[id] = Math.max(0, S[id] - n); if (!S[id]) { delete S[id]; fini.push(id); } }
        if (fini.length) { x.epuises ||= {}; x.epuises[o.boutique] = [...new Set([...(x.epuises[o.boutique] || []), ...fini])]; x.v2 ||= {}; x.v2.boutiques ||= {}; const B = (x.v2.boutiques[o.boutique] ||= {}); B.indispo = [...new Set([...(B.indispo || reglagesV2(x).boutiques[o.boutique].indispo), ...fini])]; } }); o.stockPris = { ...P, fini, rendu: undefined }; }
  }
  const ABANDON = Number(process.env.MB_STOCK_ABANDON) || 18e5; let balai = false;
  async function rendreAbandons() { if (balai) return; balai = true; try { for (const x of toutes()) { if (!x.stockPris || x.stockPris.rendu || x.statut !== 'attente' || x.payeLe || x.groupe || x.qr || Date.now() - Date.parse(x.creeLe) < ABANDON) continue;
        /* the provider is asked first: a payment just made must not lose its dishes */
        try { await verifier(x.id, true); const o = lireCmd(x.id); if (o.statut !== 'attente' || o.payeLe || !o.stockPris || o.stockPris.rendu) continue; rendre(o.boutique, o.stockPris); o.stockPris.rendu = true; journal(o, 'Paiement non terminé : portions remises en vente'); ecrireCmd(o); } catch (e) { console.error('stock', x.id, e.message); } } } finally { balai = false; } }
  setInterval(() => rendreAbandons().catch(e => console.error('stock', e.message)), Number(process.env.MB_STOCK_TOUR) || 6e4).unref();
  let groupesOuverts = () => [];
  /* kitchen and counter: « rupture » / back on sale / portions left (1 = last portion) */
  function regleStock(b, id, etat, s) {
    if (!IDP.test(id || '')) throw new Err(400, 'Plat inconnu.');
    if (!(etat === 'dispo' || etat === 'rupture' || (Number.isInteger(etat) && etat >= 1 && etat <= 9999))) throw new Err(400, 'Choisissez rupture, disponible ou un nombre de portions (1 à 9999).');
    sauver(x => { x.v2 ||= {}; x.v2.boutiques ||= {}; const B = (x.v2.boutiques[b] ||= {}), l = new Set(B.indispo || reglagesV2(x).boutiques[b].indispo); x.stock ||= {}; const S = (x.stock[b] ||= {}); if (x.epuises?.[b]) x.epuises[b] = x.epuises[b].filter(y => y !== id);
      if (etat === 'rupture') { l.add(id); delete S[id]; } else { l.delete(id); if (etat === 'dispo') delete S[id]; else S[id] = etat; } B.indispo = [...l]; });
    return { indispo: reglagesV2(reglages()).boutiques[b].indispo, restes: restes(reglages(), b) };
  }
  const occupees = b => toutes().filter(o => o.boutique === b && !o.test && !o.archive && o.statut !== 'annulee' && !(o.statut === 'attente' && Date.now() - Date.parse(o.creeLe) > 18e5));
  function creneaux(b, mode, s, { repas = 0, cmds = occupees(b) } = {}) {
    const V = reglagesV2(s).boutiques[b], L = V.livraison, la = paris(), liv = mode !== 'retrait', out = [];
    const delai = mode === 'entreprise' ? L.entreprise.delaiH * 60 : liv ? L.prep : V.prep;
    /* the orders of one group leave together: one place in the slot, all their meals */
    const pris = new Map(), vusG = new Set(); for (const o of [...cmds, ...groupesOuverts().filter(g => g.boutique === b)]) { const c = o.date + ' ' + o.heure, x = pris.get(c) || [0, 0]; if (!o.groupe || !vusG.has(o.groupe.id)) x[0]++; if (o.groupe) vusG.add(o.groupe.id); x[1] += nbRepas(o.lignes); pris.set(c, x); }
    /* Boon OS spec 3: pickup from today to today + 3 (owner, 20 Dec 2026), was 21 days */
    for (let n = 0; n <= JOURS_MAX || (mode === 'retrait' && !out.length && n <= JOURS_LOIN); n++) {
      const date = plusJours(la.date, n), js = jourSem(date); if (!JOURS[b].includes(js) || ferme(s, b, date) || (liv && !L.jours.includes(js))) continue;
      const libres = [], pleins = [];
      for (const [de, a] of liv ? [[L.de, L.a]] : heuresLe(HEURES, b, date).map(([x, y]) => [x, enH(enMin(y) - AVANT_FERMETURE)])) for (let m = Math.ceil(enMin(de) / 15) * 15; m <= enMin(a); m += 15) {
        if (n * 1440 + m < la.min + delai) continue;
        const h = enH(m), x = pris.get(date + ' ' + h) || [0, 0];
        /* one big order may take an empty slot; otherwise both limits hold */
        (x[0] >= V.cmdMax || (x[0] > 0 && x[1] + repas > V.repasMax) ? pleins : libres).push(h);
      }
      if (libres.length || pleins.length) out.push({ date, libres, pleins });
    }
    return out;
  }

  /* ── back office: address search while typing (Jeff, 25 Dec 2026) ── streets and known places of the French national service.
     A place has no street number there: the nearest address is looked up. The shop's name is tried as the town first. */
  const lieux = new Map();
  async function chercherLieux(q, ville = '') {
    const net = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 100), a = net(q), v = net(ville).slice(0, 40), c = (a + '|' + v).toLowerCase(); if (a.length < 3) return []; if (lieux.has(c)) return lieux.get(c);
    const [lon, lat] = COORD.sophia, ask = async (u, o) => { const r = await fetch(u + '?' + new URLSearchParams(o), { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).features || []; };
    const adr = f => { const p = f?.properties; return p?.postcode && p.city && p.name && ['housenumber', 'street', 'locality'].includes(p.type) ? `${p.name}, ${p.postcode} ${p.city}` : ''; }, out = [], met = (adresse, lieu = '') => { if (adresse && out.length < 6 && !out.some(x => x.adresse === adresse && x.lieu === lieu)) out.push({ adresse, lieu }); };
    const Q = [...new Set([v && !a.toLowerCase().includes(v.toLowerCase()) ? `${a} ${v}` : a, a])], num = /^\d/.test(a), sur = p => p.then(x => x, e => { console.error('recherche adresse', e.message); return null; });
    const R = await Promise.all(Q.map(async x => { const [A, P] = await Promise.all([sur(ask(GEO, { q: x, index: 'address', limit: '4', lon, lat })), num ? [] : sur(ask(GEO, { q: x, index: 'poi', limit: '3', lon, lat }))]); if (!A && !P) return null;
      const L = await Promise.all((P || []).filter(f => f.properties?.toponym && f.properties.score >= .5).map(async f => { const [x1, y1] = f.geometry.coordinates; return [adr((await sur(ask(GEO.replace(/search$/, 'reverse'), { lon: x1, lat: y1, index: 'address', limit: '1' })))?.[0]), String(f.properties.toponym)]; })); return { A: (A || []).filter(f => f.properties?.score >= .5), L }; }));
    if (R.every(x => !x)) throw new Err(502, 'La recherche d’adresses ne répond pas. Tapez l’adresse complète à la main.');
    for (const x of R) if (x && !out.length) { /* without the town only when the town gave nothing */ for (const l of x.L) met(...l); for (const f of x.A) met(adr(f)); }
    if (lieux.size > 500) lieux.clear(); lieux.set(c, out); return out; }

  /* ── address → distance → zone ── */
  const geo = new Map();
  async function localiser(adresse, b) {
    const c = adresse.toLowerCase().replace(/\s+/g, ' ').trim(); if (geo.has(c)) return geo.get(c);
    const [lon, lat] = COORD[b] || COORD.sophia; let f = null;
    try { const r = await fetch(GEO + '?' + new URLSearchParams({ q: adresse, limit: '1', lon, lat }), { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('HTTP ' + r.status); f = ((await r.json()).features || [])[0] || null; } catch (e) { console.error('geocodage', e.message); return { panne: true }; }
    const p = f && f.properties, x = p && p.score >= .5 && ['housenumber', 'street', 'locality'].includes(p.type) ? { label: p.label, code: p.postcode, ville: p.city, rue: p.name, point: f.geometry.coordinates } : { inconnue: true };
    if (geo.size > 3000) geo.clear(); geo.set(c, x); return x;
  }
  /** Can this address be delivered, at what price? Never throws for "outside the zone": the caller offers pickup. */
  async function devisLivraison(b, mode, adresse, sousTotal, s) {
    const V = reglagesV2(s).boutiques[b], L = V.livraison, non = (raison, message) => ({ ok: false, raison, message });
    if (L.suspendu) return non('suspendu', 'La livraison est suspendue pour le moment. Le retrait en boutique reste possible.');
    if (!COORD[b]) return non('suspendu', 'La livraison est suspendue pour le moment. Le retrait en boutique reste possible.');
    const g = await localiser(adresse, b);
    if (g.inconnue) return non('adresse', 'Adresse introuvable. Indiquez le numéro, la rue et la ville.');
    const code = g.code || (adresse.match(/\b\d{5}\b/) || [])[0] || '';
    if (g.panne) return non('panne', 'Nous ne pouvons pas vérifier cette adresse pour le moment. Réessayez, ou choisissez le retrait.');
    const d = Math.round(km(COORD[b], g.point) * 10) / 10;
    const E = L.entreprise, z = mode === 'entreprise' ? (E.actif && d <= E.km ? { nom: 'Livraison entreprise', min: E.min, frais: E.frais } : null) : [...L.zones].sort((x, y) => x.km - y.km).find(x => d <= x.km);
    if (!z || (L.codes.length && !L.codes.includes(code))) return { ...non('zone', `Cette adresse est hors de notre zone de livraison (${String(d).replace('.', ',')} km). Choisissez le retrait en boutique.`), km: d };
    const min = Math.round(z.min * 100), gratuit = L.gratuitDes && sousTotal >= L.gratuitDes * 100;
    return { ok: true, adresse: g.label, ville: g.ville, code, rue: g.rue, km: d, zone: z.nom, min, frais: gratuit ? 0 : Math.round(z.frais * 100), manque: Math.max(0, min - sousTotal) };
  }

  /* ── courier chosen by the customer: the address is checked, the price comes from the courier and is confirmed by the shop ── */
  const coursiersOuverts = (s, b) => { const V = reglagesV2(s).boutiques[b]; return COORD[b] && V.payRetrait && s.methodes.boutique && !V.livraison.suspendu && visible(s, b) ? COURSIERS.filter(c => permis(c, b)) : []; }; /* CycloSophia: Sophia only (owner, 24 Dec 2026) */
  async function adresseCoursier(b, adresse) {
    const g = await localiser(adresse, b), code = g.code || (adresse.match(/\b\d{5}\b/) || [])[0] || '';
    if (g.inconnue) return { ok: false, raison: 'adresse', message: 'Adresse introuvable. Indiquez le numéro, la rue et la ville.' };
    if (g.panne) return { ok: true, coursier: true, adresse, rue: adresse, code, ville: '', km: null }; /* address service down: the shop checks it on the phone */
    const d = Math.round(km(COORD[b], g.point) * 10) / 10;
    if (d > KM_COURSIER) return { ok: false, raison: 'zone', message: `Cette adresse est trop loin de la boutique (${String(d).replace('.', ',')} km). Choisissez le retrait en boutique.`, km: d };
    return { ok: true, coursier: true, adresse: g.label, rue: g.rue, code, ville: g.ville, km: d };
  }
  async function coursierDe(b, s) {
    const bt = existe(b.boutique); if (!COURSIERS.includes(b.coursier)) throw new Err(400, 'Choisissez le service de livraison.');
    if (!coursiersOuverts(s, bt).length) throw new Err(409, 'La livraison est fermée pour le moment. Choisissez le retrait en boutique.');
    if (!permis(b.coursier, bt)) throw new Err(409, 'CycloSophia ne livre pas à Antibes. Choisissez un autre service.');
    const d = await adresseCoursier(bt, texte(b.adresse, 200, 'Adresse de livraison')); if (!d.ok) throw new Err(409, d.message);
    return { ...d, livreur: b.coursier, zone: 'Prix à confirmer', frais: 0, manque: 0 };
  }
  /* what an order with a courier carries, the same from V1, V2 and V3 */
  const champsCoursier = (d, acces) => ({ v2: true, mode: 'livraison', frais: 0, coursier: { livreur: d.livreur, confirme: false }, livraison: { zone: d.zone, km: d.km, rue: d.rue, code: d.code, ville: d.ville, acces }, suivi: { cuisine: 'recue', livraison: 'a_prevoir', livreur: d.livreur, lien: '' } });

  /* ── V3 (owner, 24 Dec 2026): the customer chooses « livraison », the engine in livraison.mjs gives the price and the courier ── */
  const autoOuvert = (s, b) => tarifDe(s, b).actif && coursiersOuverts(s, b).length > 0;
  async function devisAuto(b, adresse, panier, s, promoSeul = false) {
    if (!autoOuvert(s, b)) return { ok: false, raison: 'suspendu', message: 'La livraison est suspendue pour le moment. Le retrait en boutique reste possible.' };
    const g = await localiser(adresse, b);
    if (g.inconnue) return { ok: false, raison: 'adresse', message: 'Adresse introuvable. Indiquez le numéro, la rue et la ville.' };
    if (g.panne) return { ok: false, raison: 'panne', message: 'Nous ne pouvons pas vérifier cette adresse pour le moment. Réessayez, ou choisissez le retrait.' };
    const d = Math.round(km(COORD[b], g.point) * 10) / 10, t = tarifer(tarifDe(s, b), b, d, panier);
    if (!t) return { ok: false, raison: 'zone', message: `Cette adresse est hors de notre zone de livraison (${String(d).replace('.', ',')} km). Choisissez le retrait en boutique.`, km: d };
    /* only promotions: the customer pays the whole trip, no step and no free delivery (owner, 24 Dec 2026) */
    if (promoSeul && C.PROMO().portClient(b)) Object.assign(t, { frais: t.cout, aide: 0, prochain: null, offert: null });
    return { ok: true, auto: true, adresse: g.label, ville: g.ville, code: g.code || (adresse.match(/\b\d{5}\b/) || [])[0] || '', rue: g.rue, km: d, zone: 'Prix fixé en ligne', manque: 0, ...t };
  }

  /* ── what a visitor may choose ── */
  const enLigne = (s, V, essai) => [...(V.carte || essai ? methodesActives(s).filter(m => m !== 'boutique' && (!essai || modeTest(m, s))) : []), ...(essai ? ['simu'] : [])];
  const livOuverte = (s, V, essai) => essai && !V.livraison.suspendu || (V.livraison.approuve && !V.livraison.suspendu && enLigne(s, V, false).length > 0);
  const vuePub = (s, essai, ui) => { const R = reglagesV2(s); return { ui, essai, v1Haut: s.v1Haut === 'carte' ? 'carte' : 'etapes', ouvert: essai || (s.vente && ui === 'v2'), vedettes: R.vedettes, bande: BANDE.pub(s, R.vedettes) /* « Nos best sellers » */, facture: R.entreprises.length > 0,
    boutiques: Object.fromEntries(Object.entries(R.boutiques).map(([b, V]) => { const L = V.livraison; return [b, { retrait: !refus(s, b, 'retrait'), mangerSurPlace: !refus(s, b, 'place'), payRetrait: V.payRetrait && !!s.methodes.boutique, surPlace: V.payRetrait && C.surPlace(s), acompte: essai || fournisseurAcompte(s) ? ACOMPTE_PART * 100 : 0 /* Ticket Restaurant deposit (owner, 18 Dec 2026) */, carte: enLigne(s, V, essai), coursiers: coursiersOuverts(s, b), tarif: (T => ({ ouvert: autoOuvert(s, b), km: rayon(T, b), bandes: T.bandes }))(tarifDe(s, b)), prep: V.prep, indispo: V.indispo, conseils: C.MARGES.classement(s, b) /* sides to suggest first, best margin first: an order, never a figure */, restes: restes(s, b) /* same number on the site, the kiosk and the counter */, note: V.note, avis: V.avis, citations: V.citations.map(c => ({ ...(LIEN_AVIS[c.texte] ? { lien: LIEN_AVIS[c.texte] } : {}), ...c, ...(b !== 'antibes' && AVIS_ANTIBES.has(c.texte) ? { lieu: 'Antibes' } : {}), ...(PHOTO_AVIS[c.texte] ? { photo: PHOTO_AVIS[c.texte][0], photos: PHOTO_AVIS[c.texte] } : {}), ...(TRAD[c.texte] ? { trad: TRAD[c.texte] } : {}) })),
      livraison: { ouverte: visible(s, b) && livOuverte(s, V, essai), exemple: !L.approuve, zones: L.zones, gratuitDes: L.gratuitDes, entreprise: L.entreprise } }]; })) }; };

  /* ── orders ── */
  const enCreation = new Map();
  async function commander(b, s, req) {
    const actif = uiDe(req, s) === 'v2', moi = admin(req, s), essai = !actif || b.essai === true;
    if (essai && !moi) throw new Err(403, actif ? 'Connectez-vous à l’administration pour passer une commande d’essai.' : 'Aperçu de la V2 : connectez-vous à l’administration pour passer une commande d’essai.');
    if (!essai && !s.vente) throw new Err(403, 'La vente en ligne n’est pas encore ouverte.');
    const bt = existe(b.boutique), V = reglagesV2(s).boutiques[bt], place = b.mode === 'retrait' && b.service === 'place';
    if (!visible(s, bt)) throw new Err(409, refus(s, bt, 'retrait'));
    if (b.cgv !== true) throw new Err(400, 'Acceptez les conditions de vente.');
    const cou = b.mode === 'coursier', auto = b.mode === 'auto', mode = cou || auto ? 'livraison' : b.mode; if (!['retrait', 'livraison', 'entreprise'].includes(mode)) throw new Err(400, 'Choisissez retrait ou livraison.');
    const lignes = validerPanier(b, s, true); exigerMajeur(lignes, b, Err); const std = lignes.filter(l => !l.promo), hors = std.filter(l => V.indispo.some(id => id === l.id || C.composants(l.id).includes(id)));
    if (hors.length) throw new Err(409, `Indisponible à ${BOUTIQUES[bt].nom} : ${hors.map(l => l.nom).join(', ')}. Retirez-le du panier.`);
    const sousTotal = lignes.reduce((t, l) => t + l.cents * l.q, 0), sousStd = std.reduce((t, l) => t + l.cents * l.q, 0) /* promotions count for no discount and no delivery step */;
    if (std.length < lignes.length && !(mode === 'retrait' || auto)) throw new Err(409, 'Les plats Last Minute Promotion se commandent en retrait ou avec la livraison de la V3.');
    /* at the kiosk the customer may order without a name, a phone or an e-mail: the ticket's number is enough (owner's test plan, 31 Dec 2026) */ const invite = b.source === 'kiosque' && b.mode === 'retrait'; const nom = texte(b.nom, 80, 'Nom', !invite) || (b.langue === 'en' ? 'Kiosk guest' : 'Client borne'), email = texte(b.email, 120, 'E-mail', !invite).toLowerCase(), tel = texte(b.tel, 25, 'Téléphone', !invite), note = texte(b.note, 300, 'Message', false), societe = texte(b.societe, 100, 'Entreprise', false), facture = texte(b.facture, 300, 'Facturation', false), acces = texte(b.acces, 300, 'Accès', false);
    if (!(invite && !email) && !EMAIL.test(email)) throw new Err(400, 'E-mail invalide.');
    if (!(invite && !tel) && !/^[+\d][\d\s.()-]{7,}$/.test(tel)) throw new Err(400, 'Téléphone invalide.');
    const etiquettes = (Array.isArray(b.etiquettes) ? b.etiquettes : []).slice(0, 60).map(x => texte(x, 40, 'Prénom', false)).filter(Boolean).concat(etiquettesDe(b.details, lignes, texte));
    const client = C.clientDe(req), bonus = sousStd ? C.BONUS.remise(client, sousStd) : null;
    /* delivery */
    let liv = null;
    if (cou) {
      if (!['coursier', 'facture'].includes(b.methode)) throw new Err(400, 'Ce paiement n’est pas possible pour une livraison par coursier.');
      liv = await coursierDe(b, s);
    } else if (auto) {
      /* the server prices the delivery again, on the basket after discounts: a different total is refused below, never raised in silence */
      liv = await devisAuto(bt, texte(b.adresse, 200, 'Adresse de livraison'), sousStd - (bonus?.cents || 0), s, !std.length); if (!liv.ok) throw new Err(409, liv.message);
    } else if (mode !== 'retrait') {
      if (!livOuverte(s, V, essai)) throw new Err(409, 'La livraison n’est pas ouverte pour cette boutique. Choisissez le retrait.');
      if (mode === 'entreprise' && !societe) throw new Err(400, 'Entreprise : à remplir');
      liv = await devisLivraison(bt, mode, texte(b.adresse, 200, 'Adresse de livraison'), sousTotal, s);
      if (!liv.ok) throw new Err(409, liv.message);
      if (liv.manque) throw new Err(409, `Minimum de commande pour ${liv.zone} : ${C.euros(liv.min)}. Il manque ${C.euros(liv.manque)}.`);
    } else { const x = refus(s, bt, place ? 'place' : 'retrait'); if (x) throw new Err(409, x); }
    const frais = liv ? liv.frais : 0, total = sousTotal - (bonus?.cents || 0) + frais;
    if (b.total !== total) throw new Err(409, 'Le total a changé. Vérifiez votre commande avant de payer.');
    if (total < 50 || total > 300000) throw new Err(400, 'Montant de commande non accepté en ligne. Demandez un devis.');
    /* payment method */
    const titreResto = b.methode === 'ticket', mix = b.methode === 'mixte', arranger = auto && b.methode === 'coursier' && !enLigne(s, V, false).length /* until cards are open the shop arranges the payment, at the price shown */, m = titreResto || mix || (cou && b.methode === 'coursier') || arranger ? 'boutique' : b.methode, R = reglagesV2(s); let compte = null;
    if (m === 'facture') { const c = String(b.codeEntreprise || '').trim().toUpperCase(); compte = R.entreprises.find(e => c && e.code === c); if (!compte) throw new Err(403, 'Code entreprise inconnu. Demandez votre code à la boutique.'); }
    else if (m === 'boutique') { if (cou || arranger) { /* checked above */ } else if (!titreResto && !C.surPlace(s)) throw new Err(400, 'Le paiement en espèces au retrait n’est plus proposé : payez par carte ou en Ticket Restaurant.'); else if (mode !== 'retrait' || !V.payRetrait || !s.methodes.boutique) throw new Err(400, 'Ce paiement n’est pas possible pour cette commande.'); else if (titreResto && !essai && !fournisseurAcompte(s) && !C.surPlace(s)) /* no card provider yet: open without a deposit, with « Paiement en boutique » (owner, 24 Dec 2026) */ throw new Err(400, 'Le Ticket Restaurant papier au retrait ouvre bientôt, avec le paiement par carte (acompte de 50 %).'); }
    else if (!enLigne(s, V, essai).includes(m)) throw new Err(400, 'Choisissez un moyen de paiement.');
    const mixte = mix ? lireMixte(b.mixte, total, Err) : null;
    /* slot: last, with no await afterwards, so two customers cannot take the same last place */
    const L = creneaux(bt, cou || auto ? 'retrait' : mode, s, { repas: nbRepas(lignes) }); let { date, heure } = b;
    if (heure === 'asap') { const j = L.find(x => x.libres.length); if (!j) throw new Err(409, 'Aucun créneau libre. Appelez la boutique.'); if (j.date !== date) throw new Err(409, 'Ce jour est complet. Choisissez un autre créneau.'); heure = j.libres[0]; }
    const j = L.find(x => x.date === date); if (!j || !j.libres.includes(heure)) { const p = j && j.libres[0]; throw new Err(409, (j && j.pleins.includes(heure) ? 'Ce créneau est complet.' : 'Ce créneau n’est plus disponible.') + (p ? ` Prochain créneau : ${p}.` : ' Choisissez un autre jour.')); }
    const stk = prendre(bt, lignes, reglages(), !!essai, { date, heure, mode });
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = [...crypto.randomBytes(6)].map(x => A[x % 32]).join('');
    const o = { ...(client ? { compte: client.id } : {}), id: `MB-${paris().date.replace(/-/g, '').slice(2)}-${code}`, v2: true, cle: b.cle, jeton: crypto.randomBytes(18).toString('base64url'), creeLe: new Date().toISOString(), statut: m === 'boutique' || m === 'facture' ? 'a_payer' : 'attente', methode: m, ...(titreResto ? { titreResto } : {}), ...(mixte ? { mixte } : {}), test: essai || (m !== 'boutique' && m !== 'facture' && modeTest(m, s)), langue: b.langue === 'en' ? 'en' : 'fr', source: typeof b.source === 'string' && /^[a-z0-9._-]{1,40}$/.test(b.source) ? b.source : 'direct',
      ...((HOTE_V2.test(req.headers.host || '') || HOTE_V3.test(req.headers.host || '')) && C.origineOk('https://' + req.headers.host) ? { site: 'https://' + req.headers.host } : {}), boutique: bt, date, heure, mode, ...(place ? { service: 'place' } : {}), ...(compte ? { compteEntreprise: compte.code } : {}), client: { nom, email, tel, ...(societe || compte ? { societe: societe || compte.nom } : {}), ...(liv ? { adresse: liv.adresse } : {}) }, note, lignes, frais, ...(bonus ? { remise: bonus } : {}), total, ...(facture ? { facture } : {}), ...(etiquettes.length ? { etiquettes } : {}),
      ...(liv ? { livraison: { zone: liv.zone, km: liv.km, rue: liv.rue, code: liv.code, ville: liv.ville, acces } } : {}), suivi: { cuisine: 'recue', ...(liv ? { livraison: 'a_prevoir', livreur: '', lien: '' } : {}) }, ...(cou ? champsCoursier(liv, acces) : {}), journal: [] };
    /* confirme = nothing left to arrange with the customer; prixFixe = the price was accepted online and can no longer change */
    if (auto) { o.coursier = { livreur: liv.livreur, confirme: !arranger, prixFixe: true }; o.suivi.livreur = liv.livreur; Object.assign(o.livraison, { cout: liv.cout, aide: liv.aide }); }
    if (!essai) garderPris(o, stk); ecrireCmd(o);
    /* Ticket Restaurant at pickup: 50 % card deposit first (owner, 18 Dec 2026); test orders use the simulator */
    { const fa = titreResto && !cou && (essai ? 'simu' : fournisseurAcompte(s)); if (fa) { journal(o, 'Commande à payer en boutique, en Ticket Restaurant'); return lancerAcompte(o, s, fa); } }
    if (o.statut === 'a_payer') { journal(o, m === 'facture' ? 'Commande sur facture : ' + compte.nom : (cou ? 'Livraison demandée : ' + LIVREURS[b.coursier] + ', prix à confirmer au client' : arranger ? `Livraison à ${C.euros(frais)}, prix accepté en ligne, coursier proposé : ${LIVREURS[liv.livreur]}. Paiement à organiser avec le client` : 'Commande à payer en boutique') + (titreResto ? ', en Ticket Restaurant' : mixte ? ` : ${C.euros(mixte.ticket)} en Ticket Restaurant, le reste en ${mixte.reste === 'carte' ? 'carte' : 'espèces'}` : '')); ecrireCmd(o); return o; }
    try { o.paiement = await FOURNISSEURS[m].creer(o, s); journal(o, 'Page de paiement créée : ' + m); ecrireCmd(o); return o; }
    catch (e) { console.error(o.id, m, e.detail || e.message); o.statut = 'annulee'; journal(o, 'Échec création paiement : ' + (e.detail || e.message)); ecrireCmd(o); throw e; }
  }
  const versPaiement = o => o.statut === 'attente' && o.paiement?.url ? o.paiement.url : retour(o);

  /* ── settings check ── */
  const N = (v, min, max, nom) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Err(400, `${nom} : un nombre entre ${min} et ${max}.`); return Math.round(v * 100) / 100; };
  const DATE = /^\d{4}-\d{2}-\d{2}$/, H = /^([01]\d|2[0-3]):(00|15|30|45)$/, IDP = /^[a-z0-9][a-z0-9-]{0,39}$/;
  const ids = l => { if (!Array.isArray(l) || l.length > 80 || l.some(x => typeof x !== 'string' || !IDP.test(x))) throw new Err(400, 'Liste de plats invalide.'); return [...new Set(l)]; };
  /* Google reviews copied by the owner: text, name, stars. Shown on the V2 home card; nothing is shown that was not typed in. */
  const citations = l => { if (!Array.isArray(l) || l.length > 20) throw new Err(400, 'Avis : 20 au maximum.'); return l.map(c => ({ texte: texte(c?.texte, 400, 'Texte de l’avis'), nom: texte(c?.nom, 60, 'Nom de l’avis'), note: Math.round(N(c?.note, 1, 5, 'Étoiles de l’avis')), mois: /^20\d\d-(0[1-9]|1[0-2])$/.test(c?.mois || '') ? c.mois : '', ...(/^https:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co|(www\.)?google\.(com|fr)|maps\.google\.com)\/[^\s"'<>]{1,600}$/.test(c?.lien || '') ? { lien: c.lien } : {}) })); };
  function lireBoutique(x) {
    const L = x?.livraison, E = L?.entreprise; if (!L || !E || !Array.isArray(L.zones)) throw new Err(400, 'Réglages incomplets.');
    if (!L.zones.length || L.zones.length > 8) throw new Err(400, 'Entre 1 et 8 zones.');
    if (!H.test(L.de || '') || !H.test(L.a || '') || L.de >= L.a) throw new Err(400, 'Heures de livraison invalides.');
    const dates = (x.fermetures || []).filter(Boolean); if (dates.length > 60 || dates.some(d => !DATE.test(d))) throw new Err(400, 'Jours de fermeture : dates au format 2026-12-25.');
    const codes = (L.codes || []).filter(Boolean); if (codes.some(c => !/^\d{5}$/.test(c))) throw new Err(400, 'Codes postaux : 5 chiffres.');
    const jours = [...new Set(L.jours || [])]; if (jours.some(j => !Number.isInteger(j) || j < 0 || j > 6)) throw new Err(400, 'Jours de livraison invalides.');
    return { retrait: x.retrait === true, payRetrait: x.payRetrait === true, carte: x.carte === true, prep: N(x.prep, 0, 2880, 'Préparation'), cmdMax: N(x.cmdMax, 1, 500, 'Commandes par créneau'), repasMax: N(x.repasMax, 1, 2000, 'Repas par créneau'), fermetures: dates, indispo: ids(x.indispo || []),
      note: x.note === null || x.note === undefined ? null : N(x.note, 1, 5, 'Note Google'), avis: x.avis === null || x.avis === undefined ? null : Math.round(N(x.avis, 0, 1e6, 'Nombre d’avis')), citations: citations(x.citations || []),
      livraison: { approuve: L.approuve === true, suspendu: L.suspendu === true, prep: N(L.prep, 0, 2880, 'Préparation livraison'), gratuitDes: L.gratuitDes ? N(L.gratuitDes, 1, 10000, 'Livraison offerte') : null, codes, jours, de: L.de, a: L.a,
        zones: L.zones.map(z => ({ nom: texte(z.nom, 40, 'Nom de zone'), km: N(z.km, .1, 100, 'Distance'), min: N(z.min, 0, 5000, 'Minimum'), frais: N(z.frais, 0, 200, 'Frais') })),
        livreurs: Object.fromEntries(Object.keys(LIVREURS).map(k => [k, L.livreurs?.[k] === true])), entreprise: { actif: E.actif === true, min: N(E.min, 0, 5000, 'Minimum entreprise'), frais: N(E.frais, 0, 500, 'Frais entreprise'), km: N(E.km, .1, 200, 'Distance entreprise'), delaiH: N(E.delaiH, 0, 336, 'Délai entreprise') } } };
  }
  const FD = path.join(DATA, 'devis.json'), devisL = () => { try { return JSON.parse(fs.readFileSync(FD, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };

  /** V2 routes. Returns true when the request was handled. */
  async function route(req, res, u, s, ip, envoyer) {
    const p = u.pathname, m = req.method; let r;
    /* which release is live: the shop pages left open compare it with theirs and reload (js/a-jour.js). Silent for 90 s after a start: the files are switched just after the server */
    if (m === 'GET' && p === '/api/version') { envoyer({ v: process.env.MB_VERSION || process.uptime() > 90 ? VERSION : '' }); return true; }
    /* one small blocking script on every public page: which version, how to load it, and which app it installs (MamaBoon_V1, _V2, _V3, owner 14 Dec 2026). Preview: ?ui=v2, back: ?ui=v1 or ?ui=off */
    if (m === 'GET' && p === '/api/ui.js') {
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      /* click map in the admin (js/frequentation.js): the page is a still picture, no video, no music, no sound (owner, 30 Dec 2026); the site's own « reduced motion » look keeps every block in place */
      const FIGE = `if(window.name==='mb-carte-clics'&&window.parent!==window){var mm=window.matchMedia.bind(window);window.matchMedia=function(q){if(!/prefers-reduced-motion *: *reduce/.test(q))return mm(q);var r=function(){};return{matches:true,media:q,onchange:null,addEventListener:r,removeEventListener:r,addListener:r,removeListener:r}};HTMLMediaElement.prototype.play=function(){this.muted=true;return Promise.reject(new DOMException('click map','NotAllowedError'))};document.addEventListener('play',function(e){e.target.muted=true;e.target.pause()},true)}`;
      res.end(`window.MB_ENSEIGNE=${JSON.stringify(publique(s)).replace(/</g, '\\u003c')};(function(){window.MB_RADIO=${JSON.stringify(radioDe(s))};${FIGE}var A=${JSON.stringify(uiDe(req, s))},U=A,V3=${uiV3(req, s)},V4=${uiV4(req, s)},SAUVE=${uiSauve(req, s)},TEL=${telephone(req)};try{var q=new URLSearchParams(location.search).get('ui');if(q==='off'){sessionStorage.removeItem('mb-ui');sessionStorage.removeItem('mb-secours')}else if(q==='v1'||q==='v2'||q==='v3'||q==='v4'||q==='v5'||q==='v4-avant'){sessionStorage.setItem('mb-ui',q);sessionStorage.setItem('mb-ui-choix','1');sessionStorage.removeItem('mb-secours')}var S=sessionStorage.getItem('mb-ui');if(S==='v1'&&!sessionStorage.getItem('mb-ui-choix')){sessionStorage.removeItem('mb-ui');S=null}if(S)SAUVE=S==='v4';if(S&&!TEL){U=S==='v3'||S==='v4'||S==='v5'?'v2':S==='v4-avant'?'v1':S;V3=S==='v3'||S==='v4'||S==='v5';V4=S==='v4-avant'}if(Date.now()-Number(sessionStorage.getItem('mb-secours')||0)<60000){U='v1';V3=V4=false}}catch(e){}window.MB_UI=U;window.MB_UI_ACTIVE=A;window.MB_V3=U==='v2'&&V3;window.MB_V4=U==='v1'&&V4;window.MB_UI4=U==='v2'&&SAUVE;window.MB_SITE_V3=${JSON.stringify(SITE_V3)};var K=/(^|\\.)kiosk\\./i.test(location.hostname)||new URLSearchParams(location.search).get('kiosque')==='1';/* the customers' mobile app has its own address (owner, 31 Dec 2026): the website's addresses always show the website and send ?mini=1 there; ?mini=0 comes back */var IPA=(/^(?:website(?:-v[23])?|new-mamaboon(?:-v[23])?|simplemobile)\\.(?:mamaboon|fr\\.com)\\.([\\d-]+\\.sslip\\.io)$/i.exec(location.hostname)||[])[1],MO=/^simplemobile\\./i.test(location.hostname),MQ=new URLSearchParams(location.search).get('mini');if(IPA&&!K&&MQ===(MO?'0':'1')){var RQ=new URLSearchParams(location.search);if(MO)RQ.delete('mini');RQ=RQ.toString();location.replace('https://'+(MO?'website-v3':'simplemobile')+'.mamaboon.'+IPA+location.pathname+(RQ?'?'+RQ:''))}var MI=window.MB_MINI=!K&&(MO||/(^|\\.)mini\\./i.test(location.hostname)||!IPA&&/* anywhere else: remembered in this tab or app */(function(){var m=new URLSearchParams(location.search).get('mini');try{if(m==='1')sessionStorage.setItem('mb-mini','1');else if(m==='0')sessionStorage.removeItem('mb-mini');return sessionStorage.getItem('mb-mini')==='1'}catch(e){return m==='1'}})()),M=K?'manifest-kiosque.json':MI?'manifest-mini.json':'manifest-'+(window.MB_V3?'v3':U)+'.json',sm=function(){var l=document.querySelector('link[rel=manifest]');if(l&&l.getAttribute('href')!==M)l.setAttribute('href',M)};sm();document.addEventListener('DOMContentLoaded',sm);if(U!=='v2')return;var h=document.documentElement;h.dataset.ui='v2';if(window.MB_V3)h.dataset.v3='1';var l=document.createElement('link');l.rel='stylesheet';l.href='css/v2.css';document.head.appendChild(l);var t=document.createElement('style');t.textContent='html[data-ui=v2] body:not(.v2-pret)>*{visibility:hidden}';document.head.appendChild(t);window.MB_V2=new Promise(function(ok){var c=document.createElement('script');c.src='js/v2.js';c.onload=function(){ok(window.MBV2||null)};c.onerror=function(){ok(null)};document.head.appendChild(c);setTimeout(function(){ok(window.MBV2||null)},8000)});window.MB_V2.then(function(V){if(!V){delete h.dataset.ui;window.MB_UI='v1'}})})();${CHANSON.script(s)}${THEMES.script(s, paris().date)}${sauvegardeV4}${C.STUDIO ? C.STUDIO.script(s) : ''}${VERSION ? `;window.MB_VERSION='${VERSION}';(function(){var c=document.createElement('script');c.src='js/a-jour.js';document.head.appendChild(c)})();` : ''}`); return true;
    }
    /* Website Switch: the line pasted in the current WordPress site asks here on every page */
    if (m === 'GET' && p === '/api/bascule.js') { res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'cross-origin' }); res.end(script(C.BASE, s)); return true; }
    if (m === 'GET' && p === '/api/v2/page-business') { envoyer(PAGEB.publique(s)); return true; }
    if (m === 'GET' && p === '/api/v2/dernieres') { envoyer(DERNIERES.pub(toutes, s, b => BOUTIQUES[b]?.nom, req.headers.host)); return true; }
    if (m === 'GET' && p === '/api/v2/config') { const moi = admin(req, s); envoyer({ ...vuePub(s, uiDe(req, s) !== 'v2' && !!moi, uiDe(req, s)), admin: !!moi, reglages: !!moi && (moi.role === 'admin' || (moi.sections || []).includes('paiements')) }); return true; }
    if (m === 'GET' && p === '/api/v2/creneaux') {
      limite('cr' + ip, 300, 6e5); const b = existe(u.searchParams.get('b')), mode = ['livraison', 'entreprise'].includes(u.searchParams.get('mode')) ? u.searchParams.get('mode') : 'retrait';
      const repas = Math.min(500, Math.max(0, parseInt(u.searchParams.get('repas'), 10) || 0)), la = paris(); envoyer({ aujourdhui: la.date, demain: plusJours(la.date, 1), jours: (j => { const l = (u.searchParams.get('promo') || '').split(',').filter(x => /^lm-[a-z2-9]{8}$/.test(x)).slice(0, 40); return l.length ? C.PROMO().filtrer(j, l, u.searchParams.get('liv') === '1' ? 'livraison' : 'retrait') : j; })(creneaux(b, mode, s, { repas })) }); return true;
    }
    if (m === 'POST' && p === '/api/v2/livraison') {
      memeSite(req); limite('liv' + ip, 60, 6e5); const b = await lireJson(req), bt = existe(b.boutique);
      if (b.mode === 'coursier') { envoyer(coursiersOuverts(s, bt).length ? await adresseCoursier(bt, texte(b.adresse, 200, 'Adresse')) : { ok: false, raison: 'suspendu', message: 'La livraison est fermée pour le moment. Choisissez le retrait en boutique.' }); return true; }
      if (b.mode === 'auto') { const d = await devisAuto(bt, texte(b.adresse, 200, 'Adresse'), Number.isInteger(b.sousTotal) && b.sousTotal > 0 ? b.sousTotal : 0, s, b.promoSeul === true), { livreur, aide, ...pub } = d; if (d.raison === 'zone') compter('zone_ko', bt, b.mobile ? 'mobile' : 'ordinateur'); envoyer(pub); return true; }
      const essai = uiDe(req, s) !== 'v2' && !!admin(req, s); if (!livOuverte(s, reglagesV2(s).boutiques[bt], essai)) { envoyer({ ok: false, raison: 'fermee', message: 'La livraison par MamaBoon n’est pas encore ouverte pour cette boutique.' }); return true; }
      const d = await devisLivraison(bt, b.mode === 'entreprise' ? 'entreprise' : 'livraison', texte(b.adresse, 200, 'Adresse'), Number.isInteger(b.sousTotal) && b.sousTotal > 0 ? b.sousTotal : 0, s);
      if (d.raison === 'zone') compter('zone_ko', bt, b.mobile ? 'mobile' : 'ordinateur'); envoyer(d); return true;
    }
    if (m === 'POST' && p === '/api/v2/orders') {
      memeSite(req); limite('cmd' + ip, 30, 6e5); const b = await lireJson(req), cle = b.cle;
      if (typeof cle !== 'string' || !/^[A-Za-z0-9-]{16,48}$/.test(cle)) throw new Err(400, 'Rechargez la page et recommencez.');
      /* the same basket sent twice (double tap, lost connection) gives the same order, never a second one */
      const deja = toutes().find(o => o.cle === cle && o.statut !== 'annulee'); if (deja) { const o = await verifier(deja.id).catch(() => deja); envoyer({ id: o.id, k: o.jeton, url: versPaiement(o), deja: true }); return true; }
      let x = enCreation.get(cle); if (!x) { x = commander(b, s, req).finally(() => enCreation.delete(cle)); enCreation.set(cle, x); }
      const o = await x; if (!o.test) compter('paiement', o.boutique, b.mobile ? 'mobile' : 'ordinateur'); envoyer({ id: o.id, k: o.jeton, url: versPaiement(o) }, 201); return true;
    }
    if (m === 'POST' && (r = p.match(/^\/api\/v2\/orders\/([^/]+)\/payer$/))) {
      memeSite(req); limite('pay' + ip, 30, 6e5); const b = await lireJson(req); let o = lireCmd(r[1]); if (!C.egal(String(b.k || ''), o.jeton)) throw new Err(404, 'Commande introuvable'); if (o.groupe && !o.paiement) throw new Err(409, 'Payez votre part depuis votre groupe.');
      /* ask the provider first: a paid order is never sent to a payment page again */
      o = await verifier(o.id, true); if (o.payeLe || o.statut !== 'attente') { envoyer({ url: retour(o) }); return true; }
      if (Date.now() - Date.parse(o.creeLe) > 20 * 36e5) throw new Err(409, 'Cette demande de paiement a expiré. Refaites la commande depuis votre panier.');
      /* same payment page as before, so there can be only one charge; a provider that closes it gives a new one once the old one is dead */
      const f = FOURNISSEURS[o.acompte ? o.acompte.fournisseur : o.methode]; if (f.relancer) { const n = await f.relancer(o.acompte ? paieAcompte(o) : o, s); if (n) { o = lireCmd(o.id); o.paiement = n; o.essais = (o.essais || 0) + 1; journal(o, 'Nouvel essai de paiement'); ecrireCmd(o); } }
      envoyer({ url: o.paiement.url }); return true;
    }
    if (m === 'POST' && p === '/api/v2/devis') {
      memeSite(req); limite('dev' + ip, 6, 36e5); limite('dev*', 300, 36e5); const b = await lireJson(req); if (b.site) { envoyer({ ok: true }); return true; }
      const d = { id: crypto.randomBytes(8).toString('hex'), le: new Date().toISOString(), boutique: existe(b.boutique), nom: texte(b.nom, 80, 'Nom'), societe: texte(b.societe, 100, 'Entreprise', false), email: texte(b.email, 120, 'E-mail').toLowerCase(), tel: texte(b.tel, 25, 'Téléphone', false), personnes: Number.isInteger(b.personnes) && b.personnes > 0 && b.personnes <= 2000 ? b.personnes : null, date: DATE.test(b.date || '') ? b.date : '', message: texte(b.message, 1500, 'Message', false), fait: false };
      if (!EMAIL.test(d.email)) throw new Err(400, 'E-mail invalide.'); if (!d.personnes) throw new Err(400, 'Nombre de personnes : à remplir');
      ecrire(FD, [...devisL(), d].slice(-2000)); envoyer({ ok: true }); return true;
    }
    if (m === 'POST' && p === '/api/v2/ev') {
      if (req.headers.origin && !C.origineOk(req.headers.origin)) throw new Err(403, 'Origine refusée'); limite('ev' + ip, 300, 6e5);
      let b; try { b = JSON.parse((await corps(req, 2000)).toString('utf8')); } catch { throw new Err(400, 'Illisible'); }
      if (EV.includes(b?.e) && b.e !== 'paiement' && Object.hasOwn(JOURS, b.b || '') && uiDe(req, s) === 'v2' && !admin(req, s)) compter(b.e, b.b, b.m ? 'mobile' : 'ordinateur');
      res.writeHead(204, { 'cache-control': 'no-store' }); res.end(); return true;
    }
    /* built-in payment simulator: test orders of a signed-in admin only, never real money */
    if (m === 'GET' && p === '/api/pay/simu/start') {
      const o = lireCmd(u.searchParams.get('id')); if ((o.methode !== 'simu' && o.acompte?.fournisseur !== 'simu') || !o.test || !C.egal(u.searchParams.get('k') || '', o.jeton)) throw new Err(404, 'Commande introuvable');
      if (o.payeLe || (o.acompte && o.acompte.statut !== 'attente')) { res.writeHead(302, { location: retour(o) }); res.end(); return true; }
      const ch = `<input type="hidden" name="id" value="${o.id}"><input type="hidden" name="k" value="${o.jeton}">`, bt = 'style="display:block;width:100%;min-height:52px;margin:12px 0;font:700 17px system-ui;border-radius:12px;border:2px solid #033217;cursor:pointer;';
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(`<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Simulateur de paiement</title><body style="font:17px/1.5 system-ui;max-width:420px;margin:40px auto;padding:0 20px;color:#14231a"><h1 style="font-size:24px">Simulateur de paiement</h1><p>Commande ${o.id}, <b>${C.euros(o.acompte ? o.acompte.cents : o.total)}</b>${o.acompte ? ' (acompte 50 %)' : ''}. Aucun argent réel.</p><form method="post" action="/api/pay/simu/fin">${ch}<button name="r" value="ok" ${bt}background:#bad709">Accepter le paiement</button><button name="r" value="non" ${bt}background:#fff">Refuser la carte</button></form></body></html>`); return true;
    }
    if (m === 'POST' && p === '/api/pay/simu/fin') {
      const b = new URLSearchParams((await corps(req, 2000)).toString('utf8')), o = lireCmd(b.get('id')); if ((o.methode !== 'simu' && o.acompte?.fournisseur !== 'simu') || !o.test || !C.egal(b.get('k') || '', o.jeton)) throw new Err(404, 'Commande introuvable');
      if (!o.payeLe) { o.simu = b.get('r') === 'ok' ? 'ok' : 'non'; journal(o, 'Simulateur : ' + (o.simu === 'ok' ? 'accepté' : 'refusé')); ecrireCmd(o); await verifier(o.id, true); }
      res.writeHead(303, { location: retour(o) }); res.end(); return true;
    }
    return false;
  }

  /** Admin routes, called after sign-in and tab rights were checked by server.mjs. */
  async function routeAdmin(req, res, u, s, envoyer) {
    const p = u.pathname, m = req.method; let r;
    if (m === 'GET' && p === '/api/admin/v2/etat') {
      viderStats(); const st = lireStats(), jours = Math.min(400, Math.max(1, parseInt(u.searchParams.get('jours'), 10) || 28)), de = plusJours(paris().date, 1 - jours), ent = {};
      for (const [c, n] of Object.entries(st)) { const [d, b, dev, e] = c.split('|'); if (d < de) continue; const x = ((ent[b] ||= {})[e] ||= { mobile: 0, ordinateur: 0 }); x[dev] = (x[dev] || 0) + n; }
      const val = toutes().filter(o => !o.test && !o.pos && o.statut !== 'annulee' && (o.payeLe || o.statut !== 'attente') && o.creeLe.slice(0, 10) >= de), K = {}, cl = new Map(); for (const o of toutes()) if (!o.test && !o.pos && o.client?.email && o.statut !== 'annulee' && o.statut !== 'attente') cl.set(o.client.email, (cl.get(o.client.email) || 0) + 1);
      for (const o of val) { const x = ((K[o.boutique] ||= {})[o.mode || 'retrait'] ||= { n: 0, ca: 0, repas: 0, paye: 0, equipe: 0 }); x.n++; x.ca += o.total; x.repas += nbRepas(o.lignes); if (o.payeLe) x.paye++; if (o.lignes.some(l => l.id.startsWith('eq-'))) x.equipe++; }
      envoyer({ ui: ['v3', 'v4', 'v5'].includes(s.ui) ? s.ui : uiActive(s), uiLe: s.uiLe || null, v1Haut: s.v1Haut === 'carte' ? 'carte' : 'etapes', barre: Object.fromEntries(Object.keys(JOURS).map(b => [b, barreDe(s, b)])), reglages: reglagesV2(s), tarifs: Object.fromEntries(Object.keys(JOURS).map(b => [b, tarifDe(s, b)])), groupes: Object.fromEntries(Object.keys(JOURS).map(b => [b, groupeDe(s, b)])), offres: Object.fromEntries(Object.keys(JOURS).map(b => [b, Object.fromEntries(TYPES.map(t => [t, { publiee: offreDe(s, b, t), brouillon: s.offres?.[b]?.[t]?.brouillon || null, historique: s.offres?.[b]?.[t]?.historique || [] }]))])), livreurs: LIVREURS, simulateur: true, enLigne: methodesActives(s).filter(x => x !== 'boutique'), vente: s.vente, boutiqueActive: !!s.methodes.boutique, entonnoir: ent, ventes: K, fideles: [...cl.values()].filter(n => n > 1).length, clients: cl.size, devis: devisL().reverse().slice(0, 100) }); return true;
    }
    if (p === '/api/admin/v2/bascule') {
      if (m === 'POST') { const b = await lireJson(req);
        if (b.ipAncienne !== undefined) { const ip = String(b.ipAncienne).trim(); if (!ipPublique(ip)) throw new Err(400, 'Adresse IP non valide. Exemple : 109.234.165.111'); s = sauver(x => { x.bascule = { ...x.bascule, ipAncienne: ip }; }); }
        else { if (typeof b.actif !== 'boolean' || !CIBLES.includes(b.cible)) throw new Err(400, 'Choix inconnu.'); s = sauver(x => { x.bascule = { ...x.bascule, actif: b.actif, cible: b.cible, le: new Date().toISOString() }; }); } }
      envoyer({ ...etatBascule(s), ligne: ligne(C.BASE), adresses: Object.fromEntries(CIBLES.map(c => [c, adresse(C.BASE, c)])), carte: methodesActives(s).some(x => x !== 'boutique') }); return true;
    }
    if (m === 'GET' && p === '/api/admin/v2/bascule/verifier') { envoyer(await verifierBascule(C.BASE)); return true; }
    /* V1 top section (owner, 15 Dec 2026): 'etapes' = « Régalez-vous » on the right, no review card (default); 'carte' = with the review card */
    if (m === 'POST' && p === '/api/admin/v2/v1haut') { const b = await lireJson(req); if (!['etapes', 'carte'].includes(b.v)) throw new Err(400, 'Choix inconnu.'); sauver(x => { x.v1Haut = b.v; }); envoyer({ v1Haut: b.v }); return true; }
    /* last orders card (owner, 26 Dec 2026): mockup or real orders, Admin › Site web › Site */
    if (p === '/api/admin/v2/dernieres') { if (m === 'POST') { const n = DERNIERES.lire(await lireJson(req), Err); s = sauver(x => { x.dernieres = { ...x.dernieres, ...n }; }); } envoyer(DERNIERES.etat(toutes, s, b => BOUTIQUES[b]?.nom)); return true; }
    /* look of the radio on the site (owner, 30 Dec 2026): Admin › Site web › Site */
    if (p === '/api/admin/v2/radio') { if (m === 'POST') { const b = await lireJson(req); if (!RADIOS.includes(b.design)) throw new Err(400, 'Modèle de radio inconnu.'); s = sauver(x => { x.radioDesign = b.design; }); } envoyer({ design: radioDe(s) }); return true; }
    /* text of the Menu Business page (owner, 30 Dec 2026): Admin › Menus › Menu Ticket Restaurant et Business; { texte: null } = the original text */
    if (p === '/api/admin/v2/page-business') { if (m === 'POST') { const n = PAGEB.lire((await lireJson(req)).texte, Err); s = sauver(x => { if (n) x.pageBusiness = n; else delete x.pageBusiness; }); } envoyer(PAGEB.etat(s)); return true; }
    /* seasonal themes (Jeff, 26 Dec 2026): Admin › Thèmes et fêtes */
    if (p === '/api/admin/v2/theme') { if (m === 'POST') { const n = THEMES.lire(await lireJson(req), Err); s = sauver(x => { x.theme = { ...x.theme, ...n }; }); } envoyer(THEMES.etat(s, paris().date)); return true; }
    if (m === 'POST' && p === '/api/admin/v2/ui') { const b = await lireJson(req); if (!['v1', 'v2', 'v3', 'v4', 'v5'].includes(b.ui)) throw new Err(400, 'Version inconnue.'); sauver(x => { x.ui = b.ui; x.uiLe = new Date().toISOString(); }); envoyer({ ui: b.ui }); return true; }
    if (m === 'POST' && p === '/api/admin/v2/reglages') {
      const b = await lireJson(req), n = {};
      if (b.boutique !== undefined) { const bt = existe(b.boutique); n.boutiques = { [bt]: lireBoutique(b.reglages) }; }
      if (b.vedettes !== undefined) { n.vedettes = ids(b.vedettes); if (n.vedettes.length > 12) throw new Err(400, '12 meilleures ventes au maximum.'); }
      if (b.entreprises !== undefined) { if (!Array.isArray(b.entreprises) || b.entreprises.length > 300) throw new Err(400, 'Liste d’entreprises invalide.'); n.entreprises = b.entreprises.map(e => { const code = String(e?.code || '').trim().toUpperCase(); if (!/^[A-Z0-9-]{6,24}$/.test(code)) throw new Err(400, 'Code entreprise : 6 à 24 lettres ou chiffres.'); return { nom: texte(e.nom, 100, 'Entreprise'), code }; }); if (new Set(n.entreprises.map(e => e.code)).size !== n.entreprises.length) throw new Err(400, 'Deux entreprises ont le même code.'); }
      sauver(x => { x.v2 = { ...(x.v2 || {}), ...n, boutiques: { ...((x.v2 || {}).boutiques || {}), ...(n.boutiques || {}) } }; }); envoyer({ ok: true, reglages: reglagesV2(reglages()) }); return true;
    }
    /* automatic delivery prices, one configuration per shop; kept apart from the other V2 settings so saving those never resets them */
    if (m === 'POST' && p === '/api/admin/v2/tarif') { const b = await lireJson(req), bt = existe(b.boutique), T = lireTarif(b.tarif, bt, t => { throw new Err(400, t); }); if (b.essai === true) { if (typeof b.km !== 'number' || !(b.km >= 0) || !Number.isInteger(b.panier) || b.panier < 0) throw new Err(400, 'Indiquez un panier et une distance.'); envoyer({ essai: tarifer(T, bt, b.km, b.panier) }); return true; } sauver(x => { x.livraisonAuto = { ...(x.livraisonAuto || {}), [bt]: T }; }); envoyer({ ok: true, tarif: tarifDe(reglages(), bt) }); return true; }
    if (m === 'POST' && p === '/api/admin/v2/devis') { const b = await lireJson(req); ecrire(FD, devisL().map(d => d.id === b.id ? { ...d, fait: b.fait === true } : d)); envoyer({ ok: true }); return true; }
    if (m === 'POST' && (r = p.match(/^\/api\/admin\/v2\/orders\/([^/]+)$/))) {
      const b = await lireJson(req), o = lireCmd(r[1]); if (!o.v2) throw new Err(400, 'Commande de la V1 : utilisez les boutons habituels.');
      const du = !o.payeLe && !['boutique', 'facture'].includes(o.methode), S = o.suivi ||= { cuisine: 'recue' };
      if (b.rembourse === true) { if (!o.payeLe || o.statut !== 'annulee') throw new Err(400, 'Annulez d’abord la commande payée.'); o.rembourseLe = new Date().toISOString(); journal(o, 'Marquée remboursée'); }
      /* courier order: the shop tells the customer the price, then confirms it here; nothing is cooked or sent before */
      if (b.frais !== undefined) { if (!o.coursier) throw new Err(400, 'Cette commande n’a pas de coursier à confirmer.'); if (o.payeLe || ['annulee', 'retiree'].includes(o.statut)) throw new Err(400, 'Commande déjà payée ou terminée : le prix ne change plus.');
        if (o.coursier.prixFixe) { o.coursier.confirme = true; journal(o, 'Paiement organisé avec le client, livraison à ' + C.euros(o.frais)); }
        else { o.frais = Math.round(N(b.frais, 0, 200, 'Prix de la livraison') * 100); o.total = totalDe(o); o.coursier.confirme = true; o.livraison.zone = 'Prix confirmé'; journal(o, 'Livraison confirmée au client : ' + C.euros(o.frais)); } }
      if (o.coursier && !o.coursier.confirme && (['preparation', 'prete', 'remise'].includes(b.cuisine) || ['reservee', 'en_route', 'livree'].includes(b.livraison))) throw new Err(400, 'Confirmez d’abord le prix de la livraison avec le client.');
      if (b.cuisine !== undefined) { if (!['recue', 'acceptee', 'preparation', 'prete', 'remise'].includes(b.cuisine)) throw new Err(400, 'Étape inconnue'); if (du) throw new Err(400, 'Cette commande n’est pas payée.'); if (o.statut === 'annulee') throw new Err(400, 'Cette commande est annulée.');
        S.cuisine = b.cuisine; if (b.cuisine === 'prete') o.statut = 'prete'; if (b.cuisine === 'remise') { o.statut = 'retiree'; if (S.livraison) S.livraison = 'livree'; } journal(o, 'Cuisine : ' + b.cuisine); }
      if (b.livraison !== undefined || b.livreur !== undefined || b.lien !== undefined) { if (!S.livraison) throw new Err(400, 'Cette commande est un retrait.'); if (du) throw new Err(400, 'Cette commande n’est pas payée.');
        if (b.livreur !== undefined) { if (b.livreur !== '' && !Object.hasOwn(LIVREURS, b.livreur)) throw new Err(400, 'Livreur inconnu'); S.livreur = b.livreur; }
        if (b.lien !== undefined) { if (b.lien !== '' && !/^https:\/\/[^\s<>"']{4,400}$/.test(b.lien)) throw new Err(400, 'Lien de suivi en https://…'); S.lien = b.lien; }
        if (b.livraison !== undefined) { if (!['a_prevoir', 'reservee', 'echec', 'en_route', 'livree'].includes(b.livraison)) throw new Err(400, 'Étape inconnue'); if (['reservee', 'en_route'].includes(b.livraison) && !S.livreur) throw new Err(400, 'Choisissez d’abord le livreur.'); S.livraison = b.livraison; if (b.livraison === 'livree') { o.statut = 'retiree'; S.cuisine = 'remise'; } journal(o, 'Livraison : ' + b.livraison + (S.livreur ? ' (' + LIVREURS[S.livreur] + ')' : '')); } }
      ecrireCmd(o); const { jeton, cle, ...x } = o; envoyer(x); return true;
    }
    return false;
  }
  process.on('SIGTERM', () => { try { viderStats(); } catch { /* counters only */ } });
  return { livraisonOuverte: autoOuvert, creneaux, localiser, chercherLieux, devisAuto, kmDe: (b, pt) => Math.round(km(COORD[b], pt) * 10) / 10, rendre, enLigne: (s, b, essai) => enLigne(s, reglagesV2(s).boutiques[b], essai), brancherGroupes: f => { groupesOuverts = f; }, compter: (ev, g) => { if (!g.test) compter(ev, g.boutique, 'mobile'); }, route, routeAdmin, coursierDe, champsCoursier, coursiersOuverts, ouvert, prendre, garderPris, suivreStock, regleStock, restes, JOURS_MAX };
}

/* the simulator behaves like a real provider: it is asked, it never tells */
export const SIMU = BASE => ({ async creer(o) { return { ref: 'simu-' + o.id, url: `${o.site || BASE}/api/pay/simu/start?id=${o.id}&k=${o.jeton}` }; }, async paye(o) { return o.test === true && o.simu === 'ok'; } });
