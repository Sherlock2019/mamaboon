/* Top carousel of the home page (videos: YouTube links or uploaded MP4; pictures since 1 Jan 2027) and MamaBoon song (Jeff, 26 Dec 2026).
   Edited in Admin › Site web › Site. Setting: s.sons = { videos, chanson, auto, src, nom }; nothing saved = DEFAUT.
   videos = [{ id, type: 'youtube' | 'video' | 'image', lien | src, affiche, nom (shown on the page), titre (YouTube's), quand: 'toujours' | a theme id, duree (seconds before the next one, sooner if it ends), actif, grand (MP4: over the whole top section, like a picture) }].
   Two pictures come with the site (ROULEAUX: the owner's New Year scrolls, 1 Jan 2027). They are added in front of the saved list, which itself is not touched, until the owner saves it from a page that
   shows them (rouleaux: true); from then on the list says everything, removed ones included.
   Nothing saved = the Christmas video while its theme lasts, then the MamaBoon clip, whole.
   video, lien, titre = the first YouTube video, the only one before 26 Dec 2026 (kept for a rollback).
   src = the built-in song or /api/sons/<24 hex>.(m4a|mp3), stored in <data>/videos (upload and byte ranges: carrousel.mjs).
   The live security policy (nginx, $mb_csp) must allow frame-src https://www.youtube-nocookie.com and img-src https://i.ytimg.com. */
import fs from 'node:fs'; import path from 'node:path';
import { DEFAUT as INTEGREE } from './carrousel.mjs'; import { THEMES } from './themes.mjs';

export const MAX = 10, SEMAINE = 'Notre Histoire', ANCIEN = 'Notre histoire en chanson' /* renamed by the owner, 26 Dec 2026: the old name, even saved, reads as the new one */, POIDS = 15e6, FILM = /^\/api\/videos\/([0-9a-f]{24})\.mp4$/, PHOTO = /^\/api\/photos\/([0-9a-f]{24}\.(?:webp|jpg|png))$/, SON = /^\/api\/sons\/([0-9a-f]{24}\.(?:m4a|mp3))$/;
export const DEFAUT = { video: true, lien: 'https://www.youtube.com/watch?v=bkOJ0FdgdEY', titre: 'MamaBoon . faisons chanter Le meilleur de nos Saveurs', chanson: true, auto: true, src: 'assets/chanson/mamaboon.m4a', nom: 'Chanson MamaBoon' };
/* our own copy of the MamaBoon clip, with one lyric line in a thin band, for the frame (owner, 26 Dec 2026); YouTube opens in full screen */
const COPIE = { bkOJ0FdgdEY: { film: 'assets/chanson/histoire3-1280.mp4', leger: 'assets/chanson/histoire3-854.mp4' } };
const VIGNETTE = { bkOJ0FdgdEY: 'assets/chanson/histoire3.webp', OpwhrOUI84U: 'assets/chanson/video.webp' }, YT = process.env.MB_YOUTUBE || 'https://www.youtube.com';
const [NOEL] = INTEGREE, LONGUE = 270; /* the clip lasts 4 min 14 */
const ROULEAUX = [{ id: 'rouleau-2027', src: 'assets/themes/nouvelan-rouleau.webp', nom: 'Bonne et savoureuse année 2027' }, { id: 'chevres-2027', src: 'assets/themes/nouvelan-chevres.webp', nom: '2027, année de la Chèvre' }].map(x => ({ id: x.id, type: 'image', src: x.src, titre: '', affiche: '', nom: x.nom, quand: 'nouvelan', duree: 5, actif: true })), FIN = Date.UTC(2027, 10, 30); /* they say 2027: gone before the next New Year theme */
export function videos(s) { const r = s.sons || {}, L = listeDe(s); return r.rouleaux ? L : [...ROULEAUX.filter(x => !L.some(y => y.id === x.id)).map(x => ({ ...x, actif: Array.isArray(r.videos) || { ...DEFAUT, ...r }.video })), ...L].slice(0, Math.max(MAX, L.length)); }
function listeDe(s) { const r = s.sons || {}; if (Array.isArray(r.videos)) return r.videos.map(x => x.nom === ANCIEN ? { ...x, nom: SEMAINE } : x); const d = { ...DEFAUT, ...r }; return d.lien ? [{ id: 'noel', type: 'video', src: NOEL.src, titre: '', affiche: NOEL.affiche, nom: 'Joyeux Noël', quand: 'noel', duree: 30, actif: d.video }, { id: 'semaine', type: 'youtube', lien: d.lien, titre: d.titre, affiche: '', nom: SEMAINE, quand: 'toujours', duree: LONGUE, actif: d.video }] : []; }
export const reglage = s => ({ ...DEFAUT, ...(s.sons || {}), videos: videos(s), maxi: MAX });

/** The 11-character id in any YouTube address (watch, youtu.be, shorts, live, embed), or ''. */
export function idDe(lien) {
  let u; try { u = new URL(/^https?:\/\//i.test(lien) ? lien : 'https://' + lien); } catch { return ''; }
  const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname.split('/');
  const id = h === 'youtu.be' ? p[1] : /^youtube(-nocookie)?\.com$/.test(h) ? (p[1] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(p[1]) ? p[2] : '') : '';
  return /^[\w-]{11}$/.test(id || '') ? id : ''; }
/** What the home page receives, or null when both are off. */
export function pub(s) {
  const r = reglage(s), v = r.videos.filter(x => x.actif && !(ROULEAUX.some(y => y.src === x.src) && Date.now() > FIN)).map(x => { if (x.type === 'image') return { image: x.src, ...(x.quand && x.quand !== 'toujours' ? { quand: x.quand } : {}), nom: x.nom, titre: '', affiche: '', duree: x.duree }; const yt = x.type === 'youtube' ? idDe(x.lien) : ''; return { ...(yt ? { yt, ...COPIE[yt] } : { src: x.src, ...(x.grand ? { grand: true } : {}), ...(x.src === NOEL.src ? { leger: NOEL.leger } : {}) }), ...(x.quand && x.quand !== 'toujours' ? { quand: x.quand } : {}), nom: x.nom, titre: x.titre, affiche: yt ? VIGNETTE[yt] || `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : x.affiche, duree: x.duree }; });
  if (!v.length && !r.chanson) return null; return { videos: v, chanson: r.chanson ? r.src : '', auto: r.auto }; } /* auto = the video on top too: it keeps its sound when the song card is off (owner, 26 Dec 2026) */
/** The same video on the page « Notre histoire » (owner, 27 Dec 2026): the one with that name, else the first one shown all year. */
export function histoire(s) { const L = pub(s)?.videos.filter(x => !x.quand && !x.image) || []; return L.find(x => x.nom === SEMAINE) || L[0] || null; }
/** Added to /api/ui.js: home page and story page only, never on the kiosk. */
export function script(s) {
  const m = pub(s); if (!m) return ''; const h = histoire(s), sur = x => JSON.stringify(x).replace(/</g, '\\u003c');
  return `${h ? `;(function(){if(/\\/culture(\\.html)?$/.test(location.pathname))window.MB_HISTOIRE=${sur(h)}})();` : ''};(function(){if(!/^\\/(index\\.html)?$/.test(location.pathname)||/(^|\\.)kiosk\\./i.test(location.hostname)||new URLSearchParams(location.search).get('kiosque')==='1'||window.MB_MINI)return;window.MB_SONS=${JSON.stringify(m).replace(/</g, '\\u003c')};var l=document.createElement('link');l.rel='stylesheet';l.href='css/chanson.css';document.head.appendChild(l);var c=document.createElement('script');c.src='js/chanson.js';document.head.appendChild(c)})();`; }

/* the title, and whether YouTube lets other sites show the video. YouTube out of reach: accepted without a title */
async function verifier(id, Err) {
  let r; try { r = await fetch(`${YT}/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`, { signal: AbortSignal.timeout(5000) }); } catch { return ''; }
  if (r.status === 401 || r.status === 403) throw new Err(400, 'Cette vidéo est privée ou son propriétaire interdit de la montrer sur un autre site.');
  if (r.status === 400 || r.status === 404) throw new Err(400, 'YouTube ne trouve pas cette vidéo. Vérifiez le lien.');
  try { return r.ok ? String((await r.json()).title || '').slice(0, 120) : ''; } catch { return ''; } }
export async function lire(b, s, DATA, Err) {
  const non = t => { throw new Err(400, t); }, avant = reglage(s), la = (d, n) => fs.existsSync(path.join(DATA, d, n)); if (!b || typeof b !== 'object' || ['chanson', 'auto'].some(k => typeof b[k] !== 'boolean') || (!Array.isArray(b.videos) && typeof b.video !== 'boolean')) non('Réglages incomplets.');
  const titreDe = async id => avant.videos.find(x => x.type === 'youtube' && idDe(x.lien) === id)?.titre || verifier(id, Err), adresse = id => `https://www.youtube.com/watch?v=${id}`; let L;
  if (Array.isArray(b.videos)) {
    if (b.videos.length > MAX) non(`Carrousel du haut : ${MAX} vidéos et images au maximum.`); const vus = new Set();
    L = b.videos.map((x, i) => {
      const n = `Vidéo ${i + 1} du haut : `; if (!x || typeof x !== 'object') non(n + 'incomplète.');
      if (typeof x.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(x.id) || vus.has(x.id)) non(n + 'identifiant invalide.'); vus.add(x.id);
      if (typeof x.actif !== 'boolean') non(n + 'en ligne ou non.'); if (typeof x.nom !== 'string' || x.nom.trim().length > 60) non(n + 'titre de 60 caractères au maximum.');
      if (!Number.isInteger(x.duree) || x.duree < 5 || x.duree > 600) non(n + 'durée entre 5 et 600 secondes.'); const quand = x.quand === undefined ? avant.videos.find(v => v.id === x.id)?.quand || 'toujours' : x.quand; if (quand !== 'toujours' && !Object.hasOwn(THEMES, quand)) non(n + 'choisissez quand elle s’affiche.');
      const y = { id: x.id, type: x.type, nom: x.nom.trim(), titre: '', affiche: '', quand, duree: x.duree, actif: x.actif, ...(x.type === 'video' && x.grand === true ? { grand: true } : {}) };
      if (x.type === 'image') { const src = String(x.src || ''), m = src.match(PHOTO); if (!ROULEAUX.some(r => r.src === src) && !(m && la('photos', m[1]))) non(n + 'ajoutez une image.'); return { ...y, src }; }
      if (x.type === 'video' && x.src === NOEL.src) return { ...y, src: NOEL.src, affiche: NOEL.affiche }; if (x.type === 'video') { const src = String(x.src || ''), m = src.match(FILM), a = String(x.affiche || '').match(PHOTO); if (!m || !la('videos', m[1] + '.mp4')) non(n + 'ajoutez une vidéo.'); return { ...y, src, affiche: a && la('photos', a[1]) ? x.affiche : '' }; }
      const id = x.type === 'youtube' && typeof x.lien === 'string' && x.lien.length <= 300 ? idDe(x.lien.trim()) : ''; if (!id) non(n + 'collez le lien d’une vidéo YouTube, par exemple https://www.youtube.com/watch?v=…'); return { ...y, lien: adresse(id) }; });
    await Promise.all(L.map(async x => { if (x.lien) x.titre = await titreDe(idDe(x.lien)); }));
  } else { /* an admin page opened before the list existed: its only link is the first YouTube video */
    if (typeof b.lien !== 'string' || b.lien.length > 300) non('Lien YouTube invalide.');
    const id = idDe(b.lien.trim()), k = avant.videos.findIndex(x => x.type === 'youtube'); if (!id && (b.video || b.lien.trim())) non('Collez le lien d’une vidéo YouTube, par exemple https://www.youtube.com/watch?v=…');
    L = structuredClone(avant.videos); if (id) { const x = { ...(L[k] || { id: 'semaine-yt', type: 'youtube', affiche: '', nom: SEMAINE, quand: 'toujours', duree: LONGUE }), lien: adresse(id), titre: await titreDe(id), actif: b.video }; if (k < 0) L.unshift(x); else L[k] = x; } else if (k >= 0) L[k].actif = false; }
  const une = L.find(x => x.type === 'youtube');
  const src = String(b.src || ''), m = src.match(SON); if (src !== DEFAUT.src && !(m && fs.existsSync(path.join(DATA, 'videos', m[1])))) non('Ajoutez une chanson.');
  const nom = src === DEFAUT.src ? DEFAUT.nom : typeof b.nom === 'string' ? b.nom.trim().slice(0, 80) : '';
  return { videos: L, ...(b.rouleaux === true || avant.rouleaux ? { rouleaux: true } : {}), video: !!une?.actif, lien: une?.lien || '', titre: une?.titre || '', chanson: b.chanson, auto: b.auto, src, nom }; }
