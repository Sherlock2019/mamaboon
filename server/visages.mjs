/* The customer's selfie on the pickup screen (owner, 31 Dec 2026: « add selfie image taken on kiosk on pickup item », red boxes beside each number).
   Rules kept here, not on the page: only the kiosk's own order, with its private key, and only when the customer has chosen to be shown (the screen is seen by everyone).
   A small copy (480 px at most) under a name nobody can guess; erased within a minute once the order is handed over or cancelled, the next day at the latest, or as soon as the customer or the team removes it. */
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { tailleJpeg } from './instagram.mjs';

const NOM = /^[0-9a-f]{48}\.jpg$/, MAX = 160, POIDS = 150000;
export function creerVisages({ Err, DATA, lireCmd, ecrireCmd, toutes, journal, egal, corps, limite, memeSite, PAUSE = 60000 }) {
  const DIR = path.join(DATA, 'visages'), finie = o => ['annulee', 'retiree'].includes(o.statut), oter = n => { if (NOM.test(n || '')) try { fs.unlinkSync(path.join(DIR, n)); } catch { /* already gone */ } };
  const liste = () => { try { return fs.readdirSync(DIR).filter(f => NOM.test(f)); } catch { return []; } };
  const url = o => o.visage && !finie(o) ? '/api/visages/' + o.visage : '';
  function menage() { const l = liste(); if (!l.length) return 0; const garder = new Set(toutes().filter(o => o.visage && !finie(o)).map(o => o.visage)); let n = 0;
    for (const f of l) { let vieux = true; try { vieux = Date.now() - fs.statSync(path.join(DIR, f)).mtimeMs > 20 * 36e5; } catch { /* gone meanwhile */ } if (vieux || !garder.has(f)) { oter(f); n++; } } return n; }
  setInterval(() => { try { menage(); } catch (e) { console.error('visages', e.message); } }, PAUSE).unref(); setTimeout(() => { try { menage(); } catch (e) { console.error('visages', e.message); } }, 5000).unref();
  /* o: order just read. Also used by the counter: « Retirer la photo de l'écran » */
  function retirer(o, par) { if (!o.visage) return o; const n = o.visage; delete o.visage; journal(o, 'Photo retirée de l’écran de retrait' + (par ? ' par ' + par : ' par le client')); ecrireCmd(o); oter(n); return o; }
  async function route(req, u, ip, envoyer, res) {
    const p = u.pathname, m = req.method; let r;
    if (m === 'GET' && (r = p.match(/^\/api\/visages\/([^/]+)$/))) { let d; try { if (!NOM.test(r[1])) throw 0; d = fs.readFileSync(path.join(DIR, r[1])); } catch { throw new Err(404, 'Introuvable'); } res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=600', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }); return res.end(d); }
    if ((r = p.match(/^\/api\/orders\/([^/]+)\/visage$/)) && (m === 'POST' || m === 'DELETE')) {
      memeSite(req); limite('visage' + ip, 60, 6e5); const cle = String(req.headers['x-k'] || ''); let o = lireCmd(r[1]); if (!egal(cle, o.jeton)) throw new Err(404, 'Commande introuvable');
      if (m === 'DELETE') { retirer(o); return envoyer({ ok: true }); }
      if (req.headers['x-accord'] !== '1') throw new Err(400, 'Il faut l’accord du client.'); if (o.source !== 'kiosque') throw new Err(403, 'Photo prise à la borne seulement.');
      const d = await corps(req, POIDS), t = tailleJpeg(d); if (!t || t.l < 120 || t.l > 480 || t.h < 120 || t.h > 480) throw new Err(400, 'Photo illisible.');
      /* read again: the kitchen may have moved the order while the photo was coming in */ o = lireCmd(r[1]); if (finie(o)) throw new Err(409, 'Commande terminée.'); if (!o.visage && liste().length >= MAX) throw new Err(429, 'Trop de photos pour le moment.');
      const avant = o.visage, n = crypto.randomBytes(24).toString('hex') + '.jpg'; fs.mkdirSync(DIR, { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(DIR, n), d, { mode: 0o600 });
      try { o.visage = n; if (!avant) journal(o, 'Photo montrée à l’écran de retrait, avec l’accord du client'); ecrireCmd(o); } catch (e) { oter(n); throw e; } oter(avant); return envoyer({ ok: true }, 201);
    }
    throw new Err(404, 'Introuvable');
  }
  return { route, url, retirer, menage, concerne: p => /^\/api\/(visages\/|orders\/[^/]+\/visage$)/.test(p) };
}
