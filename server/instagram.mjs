/* Kiosk selfies on MamaBoon's Instagram (owner, 30 Dec 2026: « add in kiosk admin an instagram account so all kiosk selfies are pushed directly »).
   Meta's « Instagram API with Instagram login »: a professional account, a 60-day token renewed here, one JPEG fetched by Meta from a public address.
   Rules kept here, not on the page: only a kiosk the team has approved may publish (never an address found on the internet), the customer agrees for each photo,
   and the picture leaves this server as soon as Instagram has answered. */
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';

const LEGENDE = 'Merci de votre visite chez MamaBoon ! #MamaBoon', JOUR = 864e5, MAX_JOUR = 90; /* Meta: 100 posts in 24 h */
export const tailleJpeg = d => { if (d[0] !== 0xff || d[1] !== 0xd8) return null; let i = 2; while (i + 9 < d.length) { if (d[i] !== 0xff) return null; const m = d[i + 1]; if (m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: d.readUInt16BE(i + 5), l: d.readUInt16BE(i + 7) }; i += 2 + d.readUInt16BE(i + 2); } return null; };

export function creerInstagram({ Err, DATA, BASE, SECURE, reglages, sauver, chiffrer, dechiffrer, signer, egal, limite, memeSite, corps, lireJson, equipe, API = 'https://graph.instagram.com', PAUSE = 1500 }) {
  const V = API + '/v27.0', DIR = path.join(DATA, 'selfies'), COOKIE = SECURE ? '__Host-mbborne' : 'mbborne', travaux = new Map(), vues = new Map(), FICHIER = /^[0-9a-f]{48}\.jpg$/;
  const lire = s => s.instagram || {}, jeton = s => lire(s).jeton ? dechiffrer(lire(s).jeton) : '', pret = s => !!(lire(s).actif && lire(s).id && lire(s).jeton);
  const poser = o => sauver(x => { x.instagram = { ...(x.instagram || {}), ...o }; });
  async function demander(url, opt = {}) {
    let r; try { r = await fetch(url, { ...opt, signal: AbortSignal.timeout(15000), redirect: 'error' }); } catch { throw new Err(502, 'Instagram ne répond pas. Réessayez dans un instant.'); }
    const b = await r.json().catch(() => ({})); if (r.ok && !b.error) return b;
    const e = new Err(502, b.error?.code === 190 ? 'La connexion à Instagram a expiré. Collez un nouveau jeton.' : 'Instagram a refusé la demande.'); e.detail = b.error?.code === 190 ? e.message : `Instagram : ${String(b.error?.error_user_msg || b.error?.message || 'HTTP ' + r.status).slice(0, 300)}`; e.expire = b.error?.code === 190; throw e;
  }
  const avec = (t, o) => ({ method: o ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + t, ...(o ? { 'content-type': 'application/json' } : {}) }, body: o ? JSON.stringify(o) : undefined });
  const compte = async t => { const b = await demander(`${V}/me?` + new URLSearchParams({ fields: 'user_id,username', access_token: t })), c = Array.isArray(b.data) ? b.data[0] : b; if (!/^\d{3,30}$/.test(String(c?.user_id || ''))) throw new Err(502, 'Compte Instagram introuvable avec ce jeton.'); return { id: String(c.user_id), nom: String(c.username || '').slice(0, 60) }; };

  /* the token lives 60 days; renewed once a week, so it never runs out while the server is on */
  async function renouveler() { const s = reglages(), i = lire(s); if (!i.jeton || Date.now() - Date.parse(i.le || 0) < 7 * JOUR) return false; const avant = i.jeton;
    try { const b = await demander(`${API}/refresh_access_token?` + new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: jeton(s) })); if (!b.access_token) return false; if (lire(reglages()).jeton !== avant) return false; /* the owner has just pasted another one */ poser({ jeton: chiffrer(b.access_token), le: new Date().toISOString(), erreur: '' }); return true; }
    catch (e) { if (e.expire && lire(reglages()).jeton === avant) poser({ erreur: e.message }); return false; } }
  const h = setInterval(() => { renouveler().catch(() => {}); }, 12 * 36e5); h.unref(); setTimeout(() => { renouveler().catch(() => {}); }, 60000).unref();
  try { for (const f of fs.readdirSync(DIR)) if (Date.now() - fs.statSync(path.join(DIR, f)).mtimeMs > 36e5) fs.unlinkSync(path.join(DIR, f)); } catch { /* no folder yet */ }

  /* the kiosks the team has approved */
  const borne = (req, s) => { const c = (req.headers.cookie || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '=')), [id, sig] = (c ? c.slice(COOKIE.length + 1) : '').split('.'); return id && sig && egal(sig, signer('borne-ig:' + id)) && (lire(s).bornes || []).some(b => b.id === id) ? id : ''; };
  const cookieDe = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${SECURE ? '; Secure' : ''}`;

  async function publier(d) {
    const s = reglages(), i = lire(s), t = jeton(s), n = crypto.randomBytes(24).toString('hex') + '.jpg', f = path.join(DIR, n); fs.mkdirSync(DIR, { recursive: true, mode: 0o700 }); fs.writeFileSync(f, d, { mode: 0o600 });
    try {
      const c = await demander(`${V}/${i.id}/media`, avec(t, { image_url: `${BASE}/api/selfies/${n}`, caption: i.legende || LEGENDE })); if (!/^\d+$/.test(String(c.id || ''))) throw new Err(502, 'Instagram a refusé la photo.');
      for (let k = 0; ; k++) { const e = (await demander(`${V}/${c.id}?fields=status_code`, avec(t))).status_code; if (e === 'FINISHED') break; if (e === 'ERROR' || e === 'EXPIRED' || k >= 20) throw new Err(502, 'Instagram n’a pas pu lire la photo.'); await new Promise(r => setTimeout(r, PAUSE)); }
      /* sent once only: an answer lost here is never sent again */ const p = await demander(`${V}/${i.id}/media_publish`, avec(t, { creation_id: c.id })); let lien = ''; try { lien = String((await demander(`${V}/${p.id}?fields=permalink`, avec(t))).permalink || ''); } catch { /* published all the same */ }
      sauver(x => { const g = x.instagram ||= {}; g.publies = [{ le: new Date().toISOString(), lien: /^https:\/\/www\.instagram\.com\//.test(lien) ? lien : '' }, ...(g.publies || [])].slice(0, 200); g.erreur = ''; });
    } catch (e) { poser({ erreur: e.detail || e.message }); throw e; } finally { try { fs.unlinkSync(f); } catch { /* already gone */ } }
  }

  const vue = s => { const i = lire(s); return { nom: i.nom || '', relie: !!(i.id && i.jeton), actif: !!i.actif, legende: i.legende || LEGENDE, erreur: i.erreur || '', jusquau: i.le ? new Date(Date.parse(i.le) + 60 * JOUR).toISOString() : '', bornes: (i.bornes || []).map(({ boutique, le }) => ({ boutique, le })), publies: (i.publies || []).slice(0, 5), total: (i.publies || []).length }; };
  async function admin(req, m, envoyer) {
    if (m === 'GET') return envoyer(vue(reglages())); return envoyer(await faire(await lireJson(req, 6000)));
  }
  /* also from the admin page of the kiosk (server/cuisine.mjs), where an administrator gives the password again */
  async function faire(b) {
    if (b.action === 'relier') { const t = String(b.jeton || '').trim(); if (!/^[\w.-]{40,900}$/.test(t)) throw new Err(400, 'Jeton illisible : recopiez-le en entier, sans espace.'); let c; try { c = await compte(t); } catch (e) { throw new Err(400, e.detail || e.message); } poser({ ...c, jeton: chiffrer(t), le: new Date().toISOString(), erreur: '' }); }
    else if (b.action === 'essai') { const s = reglages(); if (!jeton(s)) throw new Err(400, 'Reliez d’abord le compte.'); try { await compte(jeton(s)); poser({ erreur: '' }); } catch (e) { poser({ erreur: e.detail || e.message }); } }
    else if (b.action === 'regler') { const o = {}; if (typeof b.actif === 'boolean') { if (b.actif && !lire(reglages()).id) throw new Err(400, 'Reliez d’abord le compte.'); o.actif = b.actif; } if (b.legende !== undefined) { const l = String(b.legende).trim(); if (!l || l.length > 1000) throw new Err(400, 'Texte de 1 à 1000 caractères.'); o.legende = l; } poser(o); }
    else if (b.action === 'delier') poser({ id: '', nom: '', jeton: '', le: '', actif: false, erreur: '' }); else if (b.action === 'bornes') poser({ bornes: [] }); else throw new Err(400, 'Action inconnue.');
    return vue(reglages());
  }

  async function route(req, u, s, ip, envoyer, res) {
    const p = u.pathname, m = req.method; let r;
    if (m === 'GET' && (r = p.match(/^\/api\/selfies\/([^/]+)$/))) { let d; try { if (!FICHIER.test(r[1])) throw 0; d = fs.readFileSync(path.join(DIR, r[1])); } catch { throw new Err(404, 'Introuvable'); } res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }); return res.end(d); }
    if (p === '/api/borne/instagram' && m === 'GET') { const i = lire(s), oui = !!borne(req, s); return envoyer({ pret: pret(s) && oui, nom: pret(s) ? i.nom : '', borne: oui }); }
    if (p === '/api/borne/instagram' && m === 'POST') { memeSite(req); limite('ig-b' + ip, 30, 36e5); const b = await lireJson(req, 500), q = equipe(req, s); if (!q) throw new Err(401, 'Connectez-vous.'); const deja = borne(req, s);
      if (b.actif !== true) { if (deja) sauver(x => { x.instagram.bornes = x.instagram.bornes.filter(k => k.id !== deja); }); return envoyer({ borne: false }, 200, { 'set-cookie': cookieDe('', 0) }); }
      const id = deja || crypto.randomBytes(12).toString('hex'); if (!deja) sauver(x => { const g = x.instagram ||= {}; g.bornes = [...(g.bornes || []), { id, boutique: String(b.boutique || '').slice(0, 20), le: new Date().toISOString() }].slice(-20); }); return envoyer({ borne: true }, 200, { 'set-cookie': cookieDe(`${id}.${signer('borne-ig:' + id)}`, 31536000) }); }
    if (p === '/api/borne/selfie' && m === 'POST') { memeSite(req); const id = borne(req, s); if (!id) throw new Err(403, 'Cette borne ne publie pas sur Instagram.'); if (!pret(s)) throw new Err(409, 'Instagram n’est pas ouvert.'); if (req.headers['x-accord'] !== '1') throw new Err(400, 'Il faut l’accord du client.');
      limite('ig' + id, 20, 6e5); const d = await corps(req, 1.5e6), t = tailleJpeg(d); if (!t || t.l < 320 || t.l > 1440 || t.l / t.h < .79 || t.l / t.h > 1.92) throw new Err(400, 'Photo illisible.');
      const e = crypto.createHash('sha256').update(d).digest('hex'), n = vues.get(e); if (n && travaux.get(n)?.etat !== 'erreur') return envoyer({ id: n }, 202); if ((lire(s).publies || []).filter(x => Date.now() - Date.parse(x.le) < JOUR).length + [...travaux.values()].filter(x => x.etat === 'encours').length >= MAX_JOUR) throw new Err(429, 'Trop de photos aujourd’hui.');
      const j = crypto.randomBytes(12).toString('hex'); if (travaux.size > 500) { travaux.clear(); vues.clear(); } travaux.set(j, { etat: 'encours' }); vues.set(e, j); publier(d).then(() => travaux.set(j, { etat: 'ok' }), x => { console.error('instagram', x.detail || x.message); travaux.set(j, { etat: 'erreur' }); }); return envoyer({ id: j }, 202); }
    if (m === 'GET' && (r = p.match(/^\/api\/borne\/selfie\/([0-9a-f]{24})$/))) { const t = travaux.get(r[1]); if (!t) throw new Err(404, 'Introuvable'); return envoyer(t); }
    throw new Err(404, 'Introuvable');
  }
  return { route, admin, faire, vue: () => vue(reglages()), renouveler, concerne: p => /^\/api\/(selfies\/|borne\/(instagram|selfie))/.test(p) };
}