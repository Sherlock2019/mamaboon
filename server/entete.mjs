/* The menu row at the top of the site (owner, 1 Jan 2027, red box: « manage header section here »): order, names, colours, shown or not, and links of the owner's own.
   Edited in Admin › Site web › Menu du haut (gourmet/js/admin-entete.js), applied by gourmet/js/v2.js (ENT) to the row on computers and to the drawer on phones.
   Setting: s.entete = [{ id, nom, en, couleur, masque, url? }], in the order of the row; nothing saved = the row of js/v2.js, untouched.
   nom, en: '' = the usual name. id: one of FIXES, a menu of the owner (m-…), or a link added here (l-…), the only ones with a url.
   Whether a page exists at all stays where it was: Boon Market, Franchise and the menus have their own switch; masque only takes the link out of the row. */
export const FIXES = [['accueil', 'Accueil', 'Home'], ['plats', 'Tous nos plats', 'All our dishes'], ['business', 'Menu Business', 'Business menu'], ['croisiere', 'Menu Croisière', 'Cruise menu'], ['market', 'Boon Market', 'Boon Market'],
  ['boutiques', 'Où nous trouver', 'Find us'], ['rejoindre', 'MamaBoon recrute', 'Jobs'], ['franchise', 'Opportunité Franchise', 'Franchise'], ['culture', 'Notre histoire', 'Our story'], ['contact', 'Nous contacter', 'Contact us']];
export const COULEURS = ['', 'sans', 'jaune', 'orange', 'bleu'], MAX_LIENS = 6;
const OU = { croisiere: 'À Antibes seulement', market: 'À Sophia Antipolis seulement', boutiques: 'Sauf sur la page d’accueil' };
const URL_OK = /^(https:\/\/[^\s"'<>\\]{3,300}|[a-z0-9-]{1,60}\.html([?#][^\s"'<>\\]{0,200})?)$/;

/* the usual order: the owner's menus stand before Boon Market */
const base = s => FIXES.flatMap(([id]) => id === 'market' ? [...(s.menus || []).map(m => m.id), id] : [id]);
/** Every entry once, in the saved order; one that came since (a new menu) goes after its usual neighbour. */
export function complet(s) {
  const B = base(s), L = (Array.isArray(s.entete) ? s.entete : []).filter(x => x.url || B.includes(x.id)).map(x => ({ ...x }));
  B.forEach((id, i) => { if (L.some(x => x.id === id)) return; const n = { id, nom: '', en: '', couleur: '', masque: false }, k = L.findIndex(x => x.id === B[i - 1]); L.splice(k + 1, 0, n); });
  return L; }

const allume = (s, id) => { const F = s.franchise || {}; if (id === 'market') return (s.market || {}).visible !== false; if (id === 'franchise') return F.actif !== false && ['ant', 'soph'].some(k => (F[k] || {}).visible !== false); const m = (s.menus || []).find(x => x.id === id); return m ? m.publie : true; };
/** What the admin page shows. */
export const etat = s => ({ max: MAX_LIENS, origine: !(s.entete || []).length, liste: complet(s).map(x => { const f = FIXES.find(([id]) => id === x.id), m = (s.menus || []).find(y => y.id === x.id); return { ...x, defaut: f ? f[1] : m ? m.titre : '', defautEn: f ? f[2] : m ? m.titre : '', ou: OU[x.id] || (m && m.boutique !== 'deux' ? 'Dans une seule boutique' : ''), allume: allume(s, x.id) }; }) });
/** What the site receives: nothing at all as long as the owner changed nothing. */
export const pub = s => (s.entete || []).length ? complet(s).filter(x => !/^m-/.test(x.id) || allume(s, x.id)).map(({ id, nom, en, couleur, masque, url }) => ({ id, ...(nom ? { nom } : {}), ...(en ? { en } : {}), ...(couleur ? { couleur } : {}), ...(masque ? { masque: true } : {}), ...(url ? { url } : {}) })) : [];

export function lire(b, s, Err) {
  const non = t => { throw new Err(400, t); }, mot = (v, n) => { if (v !== undefined && typeof v !== 'string') non(n + 'nom invalide.'); const t = (v || '').replace(/\s+/g, ' ').trim(); if (t.length > 40) non(n + 'nom de 40 caractères au maximum.'); if (/[<>\u0000-\u001f]/.test(t)) non(n + 'les caractères < et > ne sont pas acceptés.'); return t; };
  if (!b || !Array.isArray(b.liste) || b.liste.length > 60) non('Liste invalide.'); const B = base(s), vus = new Set(); let liens = 0;
  return b.liste.map((x, i) => { const n = `Ligne ${i + 1} : `; if (!x || typeof x !== 'object' || typeof x.id !== 'string' || vus.has(x.id)) non(n + 'invalide.'); vus.add(x.id);
    const lien = /^l-[a-z0-9]{4,20}$/.test(x.id); if (!lien && !B.includes(x.id)) return /^m-/.test(x.id) ? null /* a menu deleted meanwhile */ : non(n + 'inconnue.');
    if (!COULEURS.includes(x.couleur || '')) non(n + 'couleur inconnue.'); const r = { id: x.id, nom: mot(x.nom, n), en: mot(x.en, n), couleur: x.couleur || '', masque: x.masque === true };
    if (!lien) return r; if (++liens > MAX_LIENS) non(`${MAX_LIENS} liens ajoutés au maximum.`); if (!r.nom) non(n + 'donnez un nom à votre lien.'); const url = String(x.url || '').trim(); if (!URL_OK.test(url)) non(n + 'l’adresse commence par https:// ou est une page du site (ex. recettes.html).'); return { ...r, url }; }).filter(Boolean);
}
