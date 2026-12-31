/* Boon OS Factory: a whole BoonOS for another restaurant (owner, 31 Dec 2026: « have boon os factory use all mamaboon website template and boon apps, boon os backend as baseline
   for a whole solution »). One restaurant = the same program as MamaBoon (server.mjs, website, counter, kitchen, kiosk, pickup, Boon OS), started a second time with
   its own menu file (MB_CATALOGUE), its own data folder (MB_DATA), its own address (MB_BASE) and its own secret. Nothing is shared: no customer, order, stock or account.
   catalogueDe(): MamaBoon's menu file with MamaBoon's dishes, shops and offers taken out and the restaurant's put in. reglagesDe(): its first settings.
   The first shop has the inner name « sophia » (a key, never shown): for Boon OS that is the shop with the kitchen, so production and stock work for one address. A second
   shop is added in the back office like any other. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import zlib from 'node:zlib'; import { lireMenu, MODELES, contraste, fondDe } from './solution.mjs'; import { BLOCS } from './studio.mjs';
const DEUX = 'Deuxième boutique';
/* MamaBoon's own designs, the base of every restaurant (owner, 31 Dec 2026: « add all template from our current mamaboon template is a good baseline for build all other website ») */
export const BASES = ['v3', 'v2', 'v1', 'epure', 'nuit'], VUES = { vueCaisse: ['boonos', 'carre'], vueCuisine: ['boonos', 'carre'], vueRetrait: ['boonos', 'carre'], vueBorne: ['boon', 'trois', 'vert'] };
const JN = [/dimanche|sunday/, /lundi|monday/, /mardi|tuesday/, /mercredi|wednesday/, /jeudi|thursday/, /vendredi|friday/, /samedi|saturday/], TOUS = 'dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi|sunday|monday|tuesday|wednesday|thursday|friday|saturday';
/** « Lundi à vendredi 11h30-14h30, 18h-22h » → { jours, heures }; null when it cannot be read for sure (the back office then keeps the hours to correct) */
export function semaineDe(texte) {
  let jours = null, heures = null; for (const l of plat(texte || '').split(/[\n;]+/)) { const h = [...l.matchAll(/(\d{1,2})\s*(?:h|:)\s*(\d{2})?/g)].map(m => [+m[1], +(m[2] || 0)]); if (!h.length) continue; if (heures) return null; /* two different days: by hand */
    if (h.length % 2 || h.length > 4 || h.some(([a, b]) => a > 23 || b % 15)) return null; const s = h.map(([a, b]) => String(a).padStart(2, '0') + ':' + String(b).padStart(2, '0')); if (s.some((x, i) => i && x <= s[i - 1])) return null; heures = s.length === 4 ? [[s[0], s[1]], [s[2], s[3]]] : [[s[0], s[1]]];
    const n = x => JN.findIndex(r => r.test(x)), J = new Set(); if (/tous les jours|7 ?j|every day/.test(l)) for (let i = 0; i < 7; i++) J.add(i);
    for (const m of l.matchAll(new RegExp(`(${TOUS})(?:\\s*(?:au|a|-|–|to)\\s*(${TOUS}))?`, 'g'))) { let a = n(m[1]); const b = m[2] ? n(m[2]) : a; J.add(a); while (a !== b) { a = (a + 1) % 7; J.add(a); } } if (!J.size) return null; jours = [...J].sort((a, b) => a - b); }
  return heures ? { jours, heures } : null; }
/** The administrator of the new restaurant. The password is shown once and never kept. */
export function compteDe(mdp) { const sel = crypto.randomBytes(16).toString('base64'); return { id: 'admin', nom: 'admin', sel, hash: crypto.scryptSync(mdp, sel, 64, { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 }).toString('base64'), role: 'admin', actif: true, v: 1 }; }
const js = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const plat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/œ/g, 'oe');
/* sections the program knows by name: team extras, kitchen stations, drinks without a kitchen ticket */
const CONNUES = [['entrees', /entree|starter|antipast|khai vi|tapas|partager/], ['desserts', /dessert|dolci|sucre|trang mieng/], ['boissons', /boisson|drink|bevande|vins?\b|bieres?\b|cafe|the\b|do uong/]];

/** The menu, with a stable name for each dish: section + place. */
export function carteDe(r) {
  const pris = new Set(), photos = new Map((r.photos || []).filter(x => x[1]).map(([u, n]) => [n, u]));
  return lireMenu(r.menu).rubriques.map((x, i) => { const t = plat(x.nom), c = CONNUES.find(([k, re]) => !pris.has(k) && re.test(t)); let id = c ? c[0] : 'r' + (i + 1); pris.add(id);
    return { id, nom: x.nom || 'La carte', vn: '', dessin: ['bol', '#88c013'], note: '', plats: x.plats.map((p, j) => ({ id: id + '-' + j, nom: p.nom, prix: p.cents / 100, desc: p.desc, allergenes: '', vegetal: false, indispo: false, horsZelty: false, nouveau: true, photo: photos.get(p.nom) || '' })) }; });
}

/** base = the text of js/catalogue.js. A statement starts at the beginning of a line and stops before the next one. */
export function catalogueDe(base, r) {
  let t = '\n' + base; const mettre = (nom, valeur) => { const i = t.search(new RegExp(`\\n(?:const|let) ${nom} = `)); if (i < 0) throw new Error('catalogue: ' + nom); const m = /\n(?=const |let |function |\/\*|\[|if )/.exec(t.slice(i + 1)); t = t.slice(0, i + 1) + `const ${nom} = ${valeur};` + (m ? t.slice(i + 1 + m.index) : ''); }, changer = (a, b) => { if (!t.includes(a)) throw new Error('catalogue: ' + a.slice(0, 60)); t = t.replace(a, () => b); };
  const lieu = [r.adresse, [r.cp, r.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  mettre('BOUTIQUES', js({ sophia: { nom: r.ville || r.nom, adresse: lieu, tel: r.tel || '', horaires: '', zelty: '', uber: '' } }));
  mettre('CARTE', js(carteDe(r))); mettre('CARTE_VUE', "{ tete: [], hors: [], notes: {} }"); mettre('PHOTOS_REELLES', '[]');
  for (const n of ['PRODUITS', 'TRAITEUR', 'FORMULES', 'IDEES', 'BANNIERE', 'RECRUTEMENT']) mettre(n, '[]'); mettre('TRAITEUR_ACTIF', 'false'); mettre('CONTENU_COFFRET', '{}'); mettre('ENGAGEMENTS', "''");
  mettre('CONTACT', js({ email: r.email || '', emploi: '', whatsapp: '' })); mettre('PARTENAIRES_BIO', '{ b: [], v: [], p: [], c: [] }');
  /* the « Petit midi » menu and the mango dessert at a formula price are MamaBoon's */
  t = t.replace(/\n {2}\{ id: (?:MENU_BANH_BAO|AJOUT)\.id, nom: [^\n]*\n/g, '\n').replace(/\n {2}\{ id: (?:MENU_BANH_BAO|AJOUT)\.id, nom: [^\n]*\n/g, '\n');
  changer('CARTE.find(x => x.id === sec)', '(CARTE.find(x => x.id === sec) || { plats: [] })');
  return t.slice(1);
}

/** First settings: name, address, hours to complete, every dish on sale, the current website. */
export function reglagesDe(r, compte, vente = true) {
  const m = MODELES[r.modele], base = BASES.includes(r.base) ? r.base : 'v3', le = new Date().toISOString(), sem = semaineDe(r.horaires) || { jours: [1, 2, 3, 4, 5, 6], heures: [['11:30', '14:30'], ['18:30', '21:30']] };
  /* the colours of the restaurant on MamaBoon's design; « Nuit » keeps its own dark colours unless the restaurant chose some */
  const lit = (c, f) => contraste(c, f) >= 4.5; /* a colour nobody can read on this background is left out: the design keeps its own */
  const couleurs = base === 'nuit' ? { ...(r.principal && lit(r.principal, '#14110f') ? { principal: r.principal } : {}), ...(r.accent ? { accent: r.accent } : {}) } : { ...(lit(r.principal || m.principal, '#ffffff') ? { principal: r.principal || m.principal } : {}), accent: r.accent || m.accent, ...(base === 'v3' && lit('#033217', m.fond) ? { fond: m.fond } : {}) };
  const applis = Object.fromEntries(Object.entries(VUES).filter(([k, l]) => l.includes(r[k])).map(([k]) => [k.slice(3).toLowerCase(), { modele: r[k], accent: '', le }]));
  const ids = carteDe(r).flatMap(x => x.plats.map(p => p.id)), lieu = [r.adresse, [r.cp, r.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), S = r.service || ['retrait'];
  return { vente, vendables: ids, ui: base === 'v1' || base === 'v2' ? base : 'v3', studio: { site: { modele: base === 'epure' || base === 'nuit' ? base : 'mamaboon', police: 'modele', rayon: null, couleurs, textes: {}, ajouts: [], blocs: BLOCS.map(id => ({ id, visible: true })) }, applis }, methodes: { boutique: true }, utilisateurs: [compte], enseigne: { nom: r.nom, ...(r.logo ? { logo: r.logo } : {}) }, points: { sophia: { actif: true, ...sem } }, ...(lieu ? { boutiques: { sophia: { nom: r.ville || r.nom, adresse: lieu, tel: r.tel || '', point: null } } } : {}), franchise: { actif: false },
    dernieres: { reel: true, montre: true } /* real orders only, never the mock-up */, sons: { video: false, chanson: false, videos: [] }, carrousel: [], ...(r.email ? { cuisine: { mails: { sophia: r.email } } } : {}),
    v2: { vedettes: ids.filter(id => !/^(boissons|desserts)-/.test(id)).slice(0, 6), boutiques: { sophia: { retrait: S.includes('retrait'), livraison: { suspendu: !S.includes('livraison') } } } } };
}

const html = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/** The name, drawn, until the restaurant sends its logo. */
export function logoDe(r) {
  const m = MODELES[r.modele], p = r.principal || m.principal, mots = r.nom.split(/\s+/), L = []; for (const w of mots) { if (L.length && (L.at(-1) + ' ' + w).length <= 12) L[L.length - 1] += ' ' + w; else L.push(w); }
  const l = Math.max(...L.map(x => x.length), 4), c = Math.min(64, 300 / l / .62), h = 40 + L.length * c * 1.1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="${Math.round(h)}" viewBox="0 0 340 ${Math.round(h)}"><rect width="340" height="${Math.round(h)}" rx="18" fill="#fff"/><g font-family="${html(m.police)}" font-size="${c.toFixed(1)}" font-weight="700" fill="${p}" text-anchor="middle">${L.map((x, i) => `<text x="170" y="${(20 + c * (.86 + i * 1.1)).toFixed(1)}">${html(x)}</text>`).join('')}</g></svg>`;
}
/* App icons until the restaurant sends its own in the back office: its initial on its colour, never MamaBoon's hat. Drawn here point by point (5 x 7), as PNG. */
const LETTRES = { A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hhha444', Z: 'v1248gv', 0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c' };
export function icone(cote, lettre, fond) {
  const L = [...(LETTRES[lettre] || LETTRES.R)].map(c => parseInt(c, 32)), F = fond.match(/[0-9a-f]{2}/gi).map(x => parseInt(x, 16)), u = cote * .085, x0 = (cote - 5 * u) / 2, y0 = (cote - 7 * u) / 2, brut = Buffer.alloc(cote * (cote * 3 + 1));
  for (let y = 0; y < cote; y++) for (let x = 0; x < cote; x++) { const c = Math.floor((x - x0) / u), l = Math.floor((y - y0) / u), plein = c >= 0 && c < 5 && l >= 0 && l < 7 && L[l] >> (4 - c) & 1; for (let k = 0; k < 3; k++) brut[y * (cote * 3 + 1) + 1 + x * 3 + k] = plein ? 255 : F[k]; }
  const bloc = (t, d) => { const n = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); n.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([n, td, c]); }, tete = Buffer.alloc(13); tete.writeUInt32BE(cote, 0); tete.writeUInt32BE(cote, 4); tete[8] = 8; tete[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', tete), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
}
function icones(dossier, r, base) {
  const i = (plat(r.nom).match(/[a-z0-9]/) || ['r'])[0].toUpperCase(), p = r.principal || MODELES[r.modele].principal, A = { app: p, caisse: '#1f5fbf', cuisine: '#c2571a', borne: '#7a3fa0', retrait: '#13693b', tickets: '#4a4f57' };
  for (const [n, c] of Object.entries(A)) for (const t of [180, 192, 512]) if (fs.existsSync(path.join(base, 'assets', `${n}-${t}.png`))) fs.writeFileSync(path.join(dossier, `${n}-${t}.png`), icone(t, i, c));
  fs.writeFileSync(path.join(dossier, 'app-masque-512.png'), icone(512, i, p)); fs.writeFileSync(path.join(dossier, 'app-mascotte.png'), icone(128, i, p));
}
/* MamaBoon's own pages: they send the visitor to the home page */
const SIENNES = ['croisiere', 'culture', 'franchise', 'market', 'epicerie', 'recettes', 'rejoindre', 'inscription', 'credits-photos', 'produit', 'business', 'tickets', 'api-partenaires', 'applis', 'trattoria'];
/* the back office scripts that name MamaBoon's two shops: a copy with this restaurant's town */
const BUREAU = ['admin.js', 'admin-en-mots.js', 'admin-guide.js', 'admin-v2.js', 'admin-flux.js', 'admin-remise.js', 'admin-points.js', 'admin-langue.js', 'admin-dernieres.js', 'admin-entreprises.js', 'gestion.js', 'ventes.js', 'frequentation.js', 'classement.js'];
/** Legal notice: only what the restaurant gave; the rest is marked « à compléter », never MamaBoon's company. */
const mentions = r => { const e = html, l = [r.adresse, [r.cp, r.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), v = x => x ? e(x) : '<b>à compléter par le restaurant</b>';
  return `<article class="legal"><h1>Mentions légales</h1><h2>Éditeur du site</h2><p>${e(r.nom)}<br>Raison sociale et forme : ${v(r.societe)}<br>SIRET : ${v(r.siret)}<br>Adresse : ${v(l)}<br>Téléphone : ${v(r.tel)}<br>E-mail : ${v(r.email)}<br>Directeur de la publication : ${v(r.directeur)}</p><h2>Hébergement</h2><p>Amazon Web Services EMEA SARL, 38 avenue John F. Kennedy, L-1855 Luxembourg.</p></article>`; };
/** The pages that differ from MamaBoon's: every .html, the menu file, the name, the logo. The rest of the website is shared, so an update reaches every restaurant. */
export function siteDe(base, sortie, r) {
  fs.mkdirSync(path.join(sortie, 'js'), { recursive: true }); fs.mkdirSync(path.join(sortie, 'assets'), { recursive: true });
  const ecrire = (n, x) => fs.writeFileSync(path.join(sortie, n), x), nom = html(r.nom), phrase = html(r.phrase || MODELES[r.modele].phrase);
  for (const f of fs.readdirSync(base).filter(x => x.endsWith('.html'))) { let t = fs.readFileSync(path.join(base, f), 'utf8');
    t = t.replace(/\n<link rel="(?:canonical|alternate)"[^\n]*/g, '').replace(/<meta property="og:[^>]*>/g, '').replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + nom + '. ' + phrase)
      .replace(/<title>[^<]*<\/title>/, x => x.replace(/MamaBoon Traiteur \| MamaBoon|Mama ?Boon/g, () => nom)).replace(/(apple-mobile-web-app-title" content=")[^"]*/, (_, a) => a + nom);
    if (SIENNES.includes(f.slice(0, -5))) { ecrire(f, `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>${nom}</title><meta http-equiv="refresh" content="0;url=index.html"><a href="index.html">${nom}</a></html>`); continue; }
    if (f === 'mentions-legales.html') t = t.replace(/<article class="legal">[\s\S]*?<\/article>/, () => mentions(r));
    t = t.replace(/<a href="mailto:contact@mamaboon\.fr">contact@mamaboon\.fr<\/a>|contact@mamaboon\.fr/g, () => html(r.email || r.tel || 'le restaurant')).replace(/(?:la )?SAS MamaBoon/g, () => nom);
    const s = '<script src="js/resto-ici.js"></script><script src="js/marque.js"></script>'; t = /<script/.test(t) ? t.replace(/<script/, () => s + '<script') : t.replace('</head>', () => s + '</head>'); ecrire(f, t); }
  ecrire('js/catalogue.js', catalogueDe(fs.readFileSync(path.join(base, 'js/catalogue.js'), 'utf8'), r));
  const ville = (r.ville || r.nom).replace(/'/g, '’').replace(/[`$\\"<>{}]/g, '');
  for (const f of BUREAU) ecrire('js/' + f, fs.readFileSync(path.join(base, 'js', f), 'utf8').replace(/\bSophia(?: Antipolis)?\b/g, () => ville).replace(/\bAntibes\b/g, () => DEUX));
  icones(path.join(sortie, 'assets'), r, base);
  if (fs.existsSync(path.join(base, 'mini/index.html'))) { fs.mkdirSync(path.join(sortie, 'mini'), { recursive: true }); ecrire('mini/index.html', fs.readFileSync(path.join(base, 'mini/index.html'), 'utf8').replace(/Mini MamaBoon/g, () => nom)); }
  const fd = fondDe(r), image = fd && '/assets/fond-resto' + path.extname(fd); if (fd.startsWith('/assets/fonds/')) fs.copyFileSync(path.join(base, fd), path.join(sortie, image));
  ecrire('js/resto-ici.js', `window.MB_RESTO = ${js({ nom: r.nom, fond: image, phrase: r.phrase || MODELES[r.modele].phrase, ville: r.ville || '' })};\n`); ecrire('assets/logo-resto.svg', logoDe(r));
}
/** Everything the server needs to start this restaurant, in one folder: site/, data/, fiche.json. The root script (deploy/boonos-resto.sh) copies it and opens the address. */
export function deposer(dossier, base, photos, r, mdp) {
  fs.rmSync(dossier, { recursive: true, force: true }); fs.mkdirSync(path.join(dossier, 'data/photos'), { recursive: true }); siteDe(base, path.join(dossier, 'site'), r);
  { const u = fondDe(r); if (u.startsWith('/api/photos/')) try { fs.copyFileSync(path.join(photos, path.basename(u)), path.join(dossier, 'site/assets/fond-resto' + path.extname(u))); } catch { /* the banner keeps its colour */ } }
  fs.writeFileSync(path.join(dossier, 'data/settings.json'), JSON.stringify(reglagesDe(r, compteDe(mdp), false))); fs.writeFileSync(path.join(dossier, 'data/gestion.json'), JSON.stringify(GESTION));
  for (const [u] of (r.photos || []).filter(x => x[1])) { const n = path.basename(u); try { fs.copyFileSync(path.join(photos, n), path.join(dossier, 'data/photos', n)); } catch { /* this dish keeps the drawing */ } }
  fs.writeFileSync(path.join(dossier, 'fiche.json'), JSON.stringify({ nom: r.nom, ville: r.ville || '', email: r.email || '', ecoles: /^(06|83)/.test(r.cp || '') }));
}
/** An empty back office (stock, recipes, team, accounts): without this file the page shows MamaBoon's sample. */
export const GESTION = { ingredients: [], preparations: [], recettes: [], employes: [], heures: [], candidatures: [], depenses: [], reglages: { marge: 10, charges: 42 } };
