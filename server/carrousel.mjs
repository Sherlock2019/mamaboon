/* Home page carousel (Jeff, 26 Dec 2026): the slides shown before the ordering panel, edited in Admin › Site web › Site.
   Setting: s.carrousel = [{ id, type: 'video' | 'photo', src, leger, affiche, titre, quand: 'toujours' | a theme id, duree, actif }]. Nothing saved = the ordering panel alone:
   the Christmas video (DEFAUT) is in the carousel on top since 26 Dec 2026 (chanson.mjs).
   leger = lighter video for phones (built-in video only), affiche = cover picture, duree = seconds a photo stays, son = the video starts with its sound (default).
   Uploaded videos: <data>/videos/<24 hex>.mp4, sent in pieces (nginx accepts 4 MB a request) and read back with byte ranges (Safari needs them).
   A slide taken out of the list leaves its file on the disk. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';

export const MAX = 5, POIDS = 30e6, MORCEAU = 2e6;
const TOTAL = 1.5e9, ID = /^[0-9a-f]{24}$/, VIDEO = /^\/api\/videos\/([0-9a-f]{24})\.mp4$/, PHOTO = /^\/api\/photos\/([0-9a-f]{24}\.(?:webp|jpg|png))$/;
export const DEFAUT = [{ id: 'noel', type: 'video', src: 'assets/themes/noel-1280.mp4', leger: 'assets/themes/noel-854.mp4', affiche: 'assets/themes/noel-video.webp', titre: '', quand: 'noel', duree: 6, son: true, actif: true }];
export const liste = s => Array.isArray(s.carrousel) ? s.carrousel : [];
/** Slides for a theme (null = no theme), in order, without what the page does not need. */
export const diapos = (s, theme) => liste(s).filter(d => d.actif && (d.quand === 'toujours' || (theme && d.quand === theme))).map(({ type, src, leger, affiche, titre, duree, son }) => ({ type, src, leger, affiche, titre, duree, son: son !== false }));

export function lire(b, themes, DATA, Err) {
  const non = t => { throw new Err(400, t); }, la = (d, f) => fs.existsSync(path.join(DATA, d, f));
  if (!b || !Array.isArray(b.liste) || b.liste.length > MAX) non(`Carrousel : ${MAX} diapositives au maximum.`);
  const vus = new Set();
  return b.liste.map((d, i) => {
    const n = `Diapositive ${i + 1} : `; if (!d || typeof d !== 'object') non(n + 'incomplète.');
    if (typeof d.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(d.id) || vus.has(d.id)) non(n + 'identifiant invalide.'); vus.add(d.id);
    if (!['video', 'photo'].includes(d.type)) non(n + 'vidéo ou photo.');
    if (d.quand !== 'toujours' && !themes.includes(d.quand)) non(n + 'choisissez quand elle s’affiche.');
    if (typeof d.actif !== 'boolean') non(n + 'en ligne ou non.');
    if (d.son !== undefined && typeof d.son !== 'boolean') non(n + 'son activé ou non.');
    if (typeof d.titre !== 'string' || d.titre.trim().length > 80) non(n + 'titre de 80 caractères au maximum.');
    const src = String(d.src || ''), origine = d.type === 'video' && src === DEFAUT[0].src, m = src.match(d.type === 'video' ? VIDEO : PHOTO);
    if (!origine && !(m && la(d.type === 'video' ? 'videos' : 'photos', d.type === 'video' ? m[1] + '.mp4' : m[1]))) non(n + (d.type === 'video' ? 'ajoutez une vidéo.' : 'ajoutez une photo.'));
    let affiche = d.type === 'photo' ? src : origine ? DEFAUT[0].affiche : String(d.affiche || ''); const a = affiche.match(PHOTO); if (!origine && affiche && !(a && la('photos', a[1]))) affiche = '';
    const duree = d.duree === undefined ? 6 : d.duree; if (!Number.isInteger(duree) || duree < 3 || duree > 20) non(n + 'durée entre 3 et 20 secondes.');
    return { id: d.id, type: d.type, src, leger: origine ? DEFAUT[0].leger : '', affiche, titre: d.titre.trim(), quand: d.quand, duree, son: d.son !== false, actif: d.actif }; });
}

/* a video every browser plays: an MP4 with H.264 pictures (iPhones often film in HEVC, which Chrome and Android may refuse) */
function refus(f, son) {
  const d = fs.readFileSync(f); let i = 0, moov = null;
  while (i + 8 <= d.length) { let n = d.readUInt32BE(i); const t = d.toString('latin1', i + 4, i + 8); if (n === 1 && i + 16 <= d.length) n = Number(d.readBigUInt64BE(i + 8)); if (n === 0) n = d.length - i; if (n < 8) break; if (t === 'moov') moov = d.subarray(i, i + n); i += n; }
  if (!moov || i !== d.length) return son ? 'Chanson incomplète ou abîmée. Exportez-la de nouveau en MP3.' : 'Vidéo incomplète ou abîmée. Exportez-la de nouveau en MP4.';
  if (son) return moov.includes('mp4a') ? '' : 'Format non reconnu. Exportez la chanson en MP3 ou M4A.';
  if (moov.includes('avc1') || moov.includes('avc3')) return '';
  return moov.includes('hvc1') || moov.includes('hev1') ? 'Vidéo au format HEVC : beaucoup de téléphones ne la lisent pas. Exportez-la en MP4 (H.264).' : 'Format non reconnu. Exportez la vidéo en MP4 (H.264).';
}
const estMp4 = d => d.toString('latin1', 4, 8) === 'ftyp', estMp3 = d => d.toString('latin1', 0, 3) === 'ID3' || (d[0] === 0xff && (d[1] & 0xe6) === 0xe2);
/** One piece of an upload: ?de=<bytes already sent>, &id=<given with the first piece>, &fin=1 on the last. son = a song (MP3 or M4A), with its own weight. */
export async function recevoir(q, corps, DATA, Err, son = 0) {
  const dir = path.join(DATA, 'videos'), de = Number(q.get('de')); let id = q.get('id') || ''; fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!Number.isInteger(de) || de < 0 || (id ? !ID.test(id) : de !== 0)) throw new Err(400, 'Envoi invalide.');
  const d = await corps(MORCEAU + 1000); if (!d.length) throw new Err(400, 'Fichier vide.');
  if (!id) {
    if (son && !estMp4(d) && !estMp3(d)) throw new Err(400, 'Ce fichier n’est pas une chanson MP3 ou M4A.'); if (!son && !estMp4(d)) throw new Err(400, 'Ce fichier n’est pas une vidéo MP4.');
    let total = 0; for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f), st = fs.statSync(p); if (f.endsWith('.part') && Date.now() - st.mtimeMs > 864e5) fs.rmSync(p, { force: true }); /* upload given up yesterday */ else total += st.size; }
    if (total > TOTAL) throw new Err(507, 'L’espace réservé aux vidéos est plein. Prévenez le développeur.');
    id = crypto.randomBytes(12).toString('hex'); fs.writeFileSync(path.join(dir, id + '.part'), d, { mode: 0o600, flag: 'wx' });
  } else {
    const p = path.join(dir, id + '.part'); let n; try { n = fs.statSync(p).size; } catch { throw new Err(404, 'Envoi introuvable : recommencez.'); }
    if (n !== de) throw new Err(409, 'Envoi interrompu : recommencez.');
    if (n + d.length > (son || POIDS)) { fs.rmSync(p, { force: true }); throw new Err(413, son ? 'Chanson trop lourde : 15 Mo au maximum.' : 'Vidéo trop lourde : 30 Mo au maximum.'); }
    fs.appendFileSync(p, d);
  }
  const p = path.join(dir, id + '.part'), recu = fs.statSync(p).size; if (q.get('fin') !== '1') return { id, recu };
  const tete = Buffer.alloc(12), fd = fs.openSync(p, 'r'); fs.readSync(fd, tete, 0, 12, 0); fs.closeSync(fd); const mp3 = !!son && !estMp4(tete);
  const non = mp3 ? '' : refus(p, son); if (non) { fs.rmSync(p, { force: true }); throw new Err(400, non); }
  if (son) { const n = `${id}.${mp3 ? 'mp3' : 'm4a'}`; fs.renameSync(p, path.join(dir, n)); return { id, recu, son: '/api/sons/' + n }; }
  fs.renameSync(p, path.join(dir, id + '.mp4')); return { id, recu, video: `/api/videos/${id}.mp4` };
}
export function servir(req, res, nom, DATA, Err) {
  const f = path.join(DATA, 'videos', nom); let n; try { n = fs.statSync(f).size; } catch { throw new Err(404, 'Introuvable'); }
  const h = { 'content-type': { mp4: 'video/mp4', m4a: 'audio/mp4', mp3: 'audio/mpeg' }[nom.split('.')[1]], 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" };
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); let a = 0, b = n - 1, code = 200;
  if (r && (r[1] || r[2])) { if (r[1]) { a = Number(r[1]); if (r[2]) b = Math.min(b, Number(r[2])); } else a = Math.max(0, n - Number(r[2])); if (a > b) { res.writeHead(416, { 'content-range': `bytes */${n}` }); return res.end(); } code = 206; h['content-range'] = `bytes ${a}-${b}/${n}`; }
  res.writeHead(code, { ...h, 'content-length': b - a + 1 }); const x = fs.createReadStream(f, { start: a, end: b }); x.on('error', () => res.destroy()); res.on('close', () => x.destroy()); x.pipe(res);
}
