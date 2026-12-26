/* Video of the week (YouTube) and MamaBoon song, beside the logo in the ordering panel of the home page (Jeff, 26 Dec 2026).
   Edited in Admin › Site web › Site. Setting: s.sons = { video, lien, titre, chanson, auto, src, nom }; nothing saved = DEFAUT.
   src = the built-in song or /api/sons/<24 hex>.(m4a|mp3), stored in <data>/videos (upload and byte ranges: carrousel.mjs).
   The live security policy (nginx, $mb_csp) must allow frame-src https://www.youtube-nocookie.com and img-src https://i.ytimg.com. */
import fs from 'node:fs'; import path from 'node:path';

export const POIDS = 15e6, SON = /^\/api\/sons\/([0-9a-f]{24}\.(?:m4a|mp3))$/;
export const DEFAUT = { video: true, lien: 'https://www.youtube.com/watch?v=bkOJ0FdgdEY', titre: 'MamaBoon . faisons chanter Le meilleur de nos Saveurs', chanson: true, auto: true, src: 'assets/chanson/mamaboon.m4a', nom: 'Chanson MamaBoon' };
const VIGNETTE = { bkOJ0FdgdEY: 'assets/chanson/semaine.webp', OpwhrOUI84U: 'assets/chanson/video.webp' }, YT = process.env.MB_YOUTUBE || 'https://www.youtube.com';
export const reglage = s => ({ ...DEFAUT, ...(s.sons || {}) });

/** The 11-character id in any YouTube address (watch, youtu.be, shorts, live, embed), or ''. */
export function idDe(lien) {
  let u; try { u = new URL(/^https?:\/\//i.test(lien) ? lien : 'https://' + lien); } catch { return ''; }
  const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname.split('/');
  const id = h === 'youtu.be' ? p[1] : /^youtube(-nocookie)?\.com$/.test(h) ? (p[1] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(p[1]) ? p[2] : '') : '';
  return /^[\w-]{11}$/.test(id || '') ? id : ''; }
/** What the home page receives, or null when both are off. */
export function pub(s) {
  const r = reglage(s), id = r.video ? idDe(r.lien) : ''; if (!id && !r.chanson) return null;
  return { video: id, titre: r.titre, vignette: id ? VIGNETTE[id] || `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '', chanson: r.chanson ? r.src : '', auto: r.chanson && r.auto }; }
/** Added to /api/ui.js: home page only, never on the kiosk. */
export function script(s) {
  const m = pub(s); if (!m) return '';
  return `;(function(){if(!/^\\/(index\\.html)?$/.test(location.pathname)||/(^|\\.)kiosk\\./i.test(location.hostname)||new URLSearchParams(location.search).get('kiosque')==='1')return;window.MB_SONS=${JSON.stringify(m).replace(/</g, '\\u003c')};var l=document.createElement('link');l.rel='stylesheet';l.href='css/chanson.css';document.head.appendChild(l);var c=document.createElement('script');c.src='js/chanson.js';document.head.appendChild(c)})();`; }

/* the title, and whether YouTube lets other sites show the video. YouTube out of reach: accepted without a title */
async function verifier(id, Err) {
  let r; try { r = await fetch(`${YT}/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`, { signal: AbortSignal.timeout(5000) }); } catch { return ''; }
  if (r.status === 401 || r.status === 403) throw new Err(400, 'Cette vidéo est privée ou son propriétaire interdit de la montrer sur un autre site.');
  if (r.status === 400 || r.status === 404) throw new Err(400, 'YouTube ne trouve pas cette vidéo. Vérifiez le lien.');
  try { return r.ok ? String((await r.json()).title || '').slice(0, 120) : ''; } catch { return ''; } }
export async function lire(b, s, DATA, Err) {
  const non = t => { throw new Err(400, t); }, avant = reglage(s); if (!b || typeof b !== 'object' || ['video', 'chanson', 'auto'].some(k => typeof b[k] !== 'boolean')) non('Réglages incomplets.');
  if (typeof b.lien !== 'string' || b.lien.length > 300) non('Lien YouTube invalide.');
  const id = idDe(b.lien.trim()); if (!id && (b.video || b.lien.trim())) non('Collez le lien d’une vidéo YouTube, par exemple https://www.youtube.com/watch?v=…');
  const src = String(b.src || ''), m = src.match(SON); if (src !== DEFAUT.src && !(m && fs.existsSync(path.join(DATA, 'videos', m[1])))) non('Ajoutez une chanson.');
  const nom = src === DEFAUT.src ? DEFAUT.nom : typeof b.nom === 'string' ? b.nom.trim().slice(0, 80) : '';
  return { video: b.video, lien: id ? `https://www.youtube.com/watch?v=${id}` : '', titre: !id ? '' : id === idDe(avant.lien) && avant.titre ? avant.titre : await verifier(id, Err), chanson: b.chanson, auto: b.auto, src, nom }; }
