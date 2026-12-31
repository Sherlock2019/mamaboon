/* Boon Factory (owner, 31 Dec 2026: « web site designer like shopify using current web template and 2 other templates, apps studio with current template (boon os, square) »).
   s.studio = { site, brouillon, historique: [{ le, par, site }], applis: { caisse: { modele, accent, le }, … } }
   - site: what every visitor sees. Nothing saved, or the MamaBoon template left untouched = the site exactly as before, and not one more file is loaded
   - brouillon: the owner's work, seen in the preview of the admin only; « Publier » makes it the site, the one before stays in historique
   - applis: `le` is the time of the last « Publier »: each device takes the template once, then a device may still be changed on its own
   The drawing is in gourmet/css/studio.css, gourmet/js/studio.js and gourmet/css/applis-carre.css. */
export const MODELES = { mamaboon: { fond: '#f3f5e6', principal: '#033217', accent: '#bad709' }, epure: { fond: '#ffffff', principal: '#1f5c3a', accent: '#f2c14e' }, nuit: { fond: '#14110f', principal: '#e8b04a', accent: '#c8452f' } };
export const POLICES = ['modele', 'montserrat', 'nunito', 'classique', 'bebas'], RAYONS = [0, 8, 16, 28], BLOCS = ['une', 'qui', 'carte', 'tickets', 'plus'], FIXES = ['une', 'carte'];
export const APPLIS = { caisse: ['boonos', 'carre'], cuisine: ['boonos', 'carre'], retrait: ['boonos', 'carre'], borne: ['boon', 'trois', 'vert'] }, ACCENTS = { '': '', jaune: '#ffd84d', turquoise: '#7fe0d3', corail: '#ffb09c', rose: '#ffc2dc', ciel: '#a9d8ff' };
const TEXTES = { titre: 70, titreEn: 70, phrase: 160, phraseEn: 160, bouton: 30, boutonEn: 30 }, AJOUT = { titre: 70, titreEn: 70, texte: 600, texteEn: 600, bouton: 30, boutonEn: 30 };
const js = o => JSON.stringify(o).replace(/</g, '\\u003c'), HEX = /^#[0-9a-f]{6}$/i, PHOTO = /^\/api\/photos\/[a-f0-9]{24}\.(webp|jpg|png)$/;
/* own pages, https, a phone or an e-mail: never a script */
const LIEN = v => /^(?!\/\/)[\w./?=&%#-]{1,200}$/.test(v) || /^https:\/\/[^\s<>"'\\]{3,300}$/.test(v) || /^(tel:\+?[\d ]{6,20}|mailto:[^\s<>"'\\]{5,120})$/.test(v);

export function creerStudio({ Err, reglages, sauver, maintenant = () => Date.now() }) {
  const court = (v, n, nom) => { const t = v === undefined || v === null ? '' : v; if (typeof t !== 'string' || t.length > n) throw new Err(400, `${nom} : ${n} caractères au maximum.`); return t.replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ').trim(); };
  const parmi = (v, L, nom) => { if (!L.includes(v)) throw new Err(400, `${nom} inconnu.`); return v; };
  /** One checked design; anything unknown is refused, nothing is guessed. */
  function lire(b) {
    if (!b || typeof b !== 'object') throw new Err(400, 'Site incomplet.');
    const S = { modele: parmi(b.modele, Object.keys(MODELES), 'Modèle'), police: parmi(b.police ?? 'modele', POLICES, 'Police'), rayon: b.rayon === null || b.rayon === undefined ? null : parmi(b.rayon, RAYONS, 'Arrondi') };
    S.couleurs = {}; for (const k of ['fond', 'principal', 'accent']) { const v = b.couleurs?.[k]; if (!v) continue; if (typeof v !== 'string' || !HEX.test(v)) throw new Err(400, 'Couleur invalide.'); S.couleurs[k] = v.toLowerCase(); }
    S.textes = {}; for (const [k, n] of Object.entries(TEXTES)) { const v = court(b.textes?.[k], n, 'Texte'); if (v) S.textes[k] = v; }
    const A = b.ajouts ?? []; if (!Array.isArray(A) || A.length > 6) throw new Err(400, 'Six sections ajoutées au maximum.');
    S.ajouts = A.map(x => { const o = { id: String(x?.id || ''), type: parmi(x?.type, ['texte', 'photo'], 'Section') }; if (!/^x[a-z0-9]{1,12}$/.test(o.id)) throw new Err(400, 'Section invalide.'); for (const [k, n] of Object.entries(AJOUT)) { const v = court(x[k], n, 'Texte'); if (v) o[k] = v; }
      if (!o.titre && !o.texte) throw new Err(400, 'Une section ajoutée a besoin d’un titre ou d’un texte.'); if (x.photo) { if (typeof x.photo !== 'string' || !PHOTO.test(x.photo)) throw new Err(400, 'Photo invalide.'); o.photo = x.photo; } if (o.type === 'photo' && !o.photo) throw new Err(400, 'Choisissez une photo pour cette section.');
      const l = String(x.lien || '').trim(); if (l) { if (!LIEN(l)) throw new Err(400, 'Lien : une page du site ou une adresse en https.'); o.lien = l; } if (o.bouton && !o.lien) throw new Err(400, 'Ce bouton a besoin d’un lien.'); return o; });
    const ids = [...BLOCS, ...S.ajouts.map(x => x.id)], B = Array.isArray(b.blocs) ? b.blocs : ids.map(id => ({ id, visible: true })); if (new Set(ids).size !== ids.length || B.length !== ids.length || !ids.every(id => B.some(x => x?.id === id))) throw new Err(400, 'Liste de sections invalide.');
    S.blocs = B.map(x => ({ id: x.id, visible: FIXES.includes(x.id) || x.visible !== false })); return S; }
  const NEUF = () => ({ modele: 'mamaboon', police: 'modele', rayon: null, couleurs: {}, textes: {}, ajouts: [], blocs: BLOCS.map(id => ({ id, visible: true })) }), origine = S => !S || js(S) === js(lire(NEUF()));
  const st = (s = reglages()) => s.studio || {};
  const etat = () => { const x = st(); return { site: x.site || null, brouillon: x.brouillon || x.site || NEUF(), enCours: !!x.brouillon, historique: (x.historique || []).map(h => ({ le: h.le, par: h.par, modele: h.site?.modele || 'mamaboon', origine: origine(h.site) })), modeles: MODELES, neuf: NEUF(), applis: Object.fromEntries(Object.entries(APPLIS).map(([k, l]) => [k, { modele: l[0], accent: '', le: '', ...(x.applis?.[k] || {}) }])), choix: APPLIS, accents: ACCENTS }; };
  /** action: brouillon | publier (the draft sent with it) | reprendre (one of the history) | jeter (throw the draft away) */
  function agirSite(b, moi) {
    const a = b?.action; if (a === 'brouillon') { const S = lire(b.site); sauver(x => { x.studio = { ...(x.studio || {}), brouillon: S }; }); return etat(); }
    if (a === 'jeter') { sauver(x => { if (x.studio) delete x.studio.brouillon; }); return etat(); }
    let S; if (a === 'publier') S = lire(b.site); else if (a === 'reprendre') { const h = (st().historique || []).find(y => y.le === b.le); if (!h) throw new Err(404, 'Version introuvable.'); S = h.site; } else throw new Err(400, 'Action inconnue.');
    const le = new Date(maintenant()).toISOString(); sauver(x => { const y = (x.studio ||= {}), avant = y.site || null; y.historique = [{ le, par: moi?.nom || '', site: avant }, ...(y.historique || [])].slice(0, 15); if (origine(S)) delete y.site; else y.site = S; delete y.brouillon; }); return etat(); }
  function agirApplis(b, moi) {
    const L = APPLIS[b?.app]; if (!Object.hasOwn(APPLIS, b?.app || '')) throw new Err(400, 'Appli inconnue.'); const modele = parmi(b.modele, L, 'Modèle'), accent = parmi(b.accent ?? '', Object.keys(ACCENTS), 'Couleur');
    sauver(x => { const y = (x.studio ||= {}); y.applis = { ...(y.applis || {}), [b.app]: { modele, accent, le: new Date(maintenant()).toISOString(), par: moi?.nom || '' } }; }); return etat(); }
  /** For every device of the shop: template, colour and time of the last publication. */
  const pourApplis = (s = reglages()) => Object.fromEntries(Object.entries(st(s).applis || {}).filter(([k]) => Object.hasOwn(APPLIS, k)).map(([k, x]) => [k, { modele: x.modele, accent: ACCENTS[x.accent] || '', le: x.le }]));
  /** Added to /api/ui.js. Without a published design and outside the preview, it does nothing at all. */
  function script(s) { const S = st(s).site || null;
    return `;window.MB_APPLIS=${js(pourApplis(s))};(function(){var S=${js(S)},u=new URLSearchParams(location.search),A=u.get('studio')==='apercu'&&window.parent!==window;if((!S&&!A)||!window.MB_V3||window.MB_MINI||u.get('kiosque')==='1'||u.get('caisse')==='1'||/(^|\\.)kiosk\\./i.test(location.hostname))return;window.MB_STUDIO={site:S,apercu:A,modeles:${js(MODELES)}};var l=document.createElement('link');l.rel='stylesheet';l.href='css/studio.css';document.head.appendChild(l);var c=document.createElement('script');c.src='js/studio.js';document.head.appendChild(c)})();`; }
  /** /api/studio.js for the counter, the kitchen and the pickup screen. */
  const scriptApplis = s => `window.MB_APPLIS=${js(pourApplis(s))};`;
  return { etat, agirSite, agirApplis, script, scriptApplis, lire, pourApplis };
}
