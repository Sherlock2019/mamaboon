// Customer accounts (owner, 14 Dec 2026): create an account or sign in while checking out, on V1, V2 and V3.
// Optional: ordering without an account still works. An order placed while signed in is kept in the customer's list.
// An address is never proven at sign-up, so past orders are NOT attached by e-mail address. A forgotten password: a reset link by
// e-mail (courriel.mjs, owner 14 Dec 2026), or a temporary password from the shop (admin, « Inscrits »). Passwords are scrypt hashes; the session cookie is HttpOnly.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { envoyerCourriel, courrielActif } from './courriel.mjs';
import { marque } from './enseigne.mjs';

const DUREE = 180 * 86400; // seconds
export const motDePasseOk = m => typeof m === 'string' && m.length >= 6 && m.length <= 200;

export function creerComptes(C) {
  const { Err, DATA, ecrire, texte, limite, memeSite, lireJson, scrypt, egal, signer, EMAIL, SECURE, toutes, BOUTIQUES, BONUS } = C;
  const FC = path.join(DATA, 'clients.json'), COOKIE = SECURE ? '__Host-mbc' : 'mbc', MAX = 50000;
  const lire = () => { try { return JSON.parse(fs.readFileSync(FC, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
  const changer = (id, fn) => { const l = lire(), c = l.find(x => x.id === id); if (!c) throw new Err(401, 'Connectez-vous.'); fn(c); ecrire(FC, l); return c; };
  const hacher = async m => { const sel = crypto.randomBytes(16).toString('base64'); return { sel, hash: await scrypt(m, sel) }; };
  const cookie = (v, age) => ({ 'set-cookie': `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${SECURE ? '; Secure' : ''}` });
  /* signed with its own prefix: a customer session can never be used as an admin session, nor the other way round */
  const ouvrir = c => { const t = Buffer.from(JSON.stringify({ exp: Date.now() + DUREE * 1000, c: c.id, v: c.v })).toString('base64url'); return cookie(`${t}.${signer('client:' + t)}`, DUREE); };
  /** The signed-in customer, or null. */
  function qui(req) {
    const x = (req.headers.cookie || '').split(/;\s*/).find(y => y.startsWith(COOKIE + '=')); if (!x) return null;
    const [t, sig] = x.slice(COOKIE.length + 1).split('.'); if (!t || !sig || !egal(sig, signer('client:' + t))) return null;
    try { const d = JSON.parse(Buffer.from(t, 'base64url')); return d.exp > Date.now() && lire().find(c => c.id === d.c && c.v === d.v) || null; } catch { return null; }
  }
  const exiger = req => { const c = qui(req); if (!c) throw new Err(401, 'Connectez-vous à votre compte.'); return c; };
  /* « Commander à nouveau » (owner, 31 Dec 2026): the dishes of that order, without Last Minute prices; nothing when the shop is hidden. The prices are today's, always the server's */
  const encore = o => { if (!BOUTIQUES[o.boutique] || C.reglages?.().points?.[o.boutique]?.actif === false) return null; const q = {}, px = {}; for (const l of o.lignes) if (!l.promo && l.cents > 0 && /^[\w-]{1,60}$/.test(l.id || '')) { q[l.id] = Math.min(99, (q[l.id] || 0) + l.q); px[l.id] = l.cents; } return Object.keys(q).length ? { b: o.boutique, l: Object.entries(q).map(([id, n]) => `${id}.${n}`).join('~'), p: Object.entries(px).map(([id, n]) => `${id}.${n}`).join('~') } : null; };
  const vue = c => ({ connecte: true, prenom: c.prenom, nom: c.nom, email: c.email, tel: c.tel, naissance: c.naissance || '', codePostal: c.codePostal || '', genre: c.genre || '', provisoire: !!c.provisoire, newsletter: c.newsletter === true, bonus: BONUS.pour(c.id), ...(C.POINTS ? { club: C.POINTS.pour(c.id) } : {}),
    commandes: toutes().filter(o => o.compte === c.id && o.statut !== 'annulee').slice(0, 30).map(o => ({ id: o.id, num: o.num && !o.coursier && (!o.mode || o.mode === 'retrait') ? o.num : '', le: o.creeLe, date: o.date, heure: o.heure, boutique: BOUTIQUES[o.boutique]?.nom || '', encore: encore(o), total: o.total, payee: !!o.payeLe, statut: o.statut, plats: o.lignes.map(l => `${l.q} × ${l.nom}`).join(', ').slice(0, 300), lien: `commande.html?id=${o.id}&k=${o.jeton}` })) });
  const sansBalise = (v, max, nom, oblig) => { const t = texte(v, max, nom, oblig); if (/[<>]/.test(t)) throw new Err(400, `${nom} invalide.`); return t; };
  function fiche(b) {
    const prenom = sansBalise(b.prenom, 60, 'Prénom'), nom = sansBalise(b.nom, 60, 'Nom'), tel = texte(b.tel, 25, 'Téléphone'), naissance = texte(b.naissance, 10, 'Date de naissance', false), codePostal = texte(b.codePostal, 10, 'Code postal', false), genre = ['femme', 'homme', 'autre'].includes(b.genre) ? b.genre : '';
    if (!/^[+\d][\d\s.()-]{7,}$/.test(tel)) throw new Err(400, 'Téléphone invalide.');
    if (codePostal && !/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(codePostal)) throw new Err(400, 'Code postal invalide.');
    if (naissance) { const d = new Date(naissance + 'T12:00:00Z'), a = new Date(); if (!/^\d{4}-\d{2}-\d{2}$/.test(naissance) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== naissance || naissance < '1900-01-01' || d > a) throw new Err(400, 'Date de naissance invalide.');
      a.setUTCFullYear(a.getUTCFullYear() - 15); if (d > a) throw new Err(400, 'Compte à partir de 15 ans. Demandez à un parent de créer le sien.'); }
    return { prenom, nom, tel, naissance, codePostal, genre };
  }
  /* « Recevoir mes offres » (owner, 31 Dec 2026): only a ticked box counts; its date is kept, and a key for the unsubscribe link of the e-mails */
  const accord = (c, oui) => { if (oui && !c.newsletter) { c.newsletterLe = new Date().toISOString(); c.desabo ||= crypto.randomBytes(18).toString('base64url'); } if (oui || c.newsletter !== undefined) c.newsletter = oui; return c; };
  function desabonner(jeton) { const l = lire(), c = l.find(x => x.desabo && egal(x.desabo, jeton)); if (c?.newsletter) { c.newsletter = false; ecrire(FC, l); } }
  const REGLE = 'Mot de passe : au moins 6 caractères.';

  async function route(req, u, ip, envoyer) {
    const p = u.pathname, m = req.method;
    if (m === 'GET' && p === '/api/compte') { limite('cpt' + ip, 300, 6e5); const c = qui(req); return envoyer(c ? vue(c) : { connecte: false }); }
    if (m !== 'POST') throw new Err(404, 'Introuvable');
    memeSite(req); const b = await lireJson(req);
    if (p === '/api/compte/creer') {
      limite('cptc' + ip, 10, 36e5); limite('cptc*', 500, 36e5);
      if (b.site) return envoyer({ ok: true }); // trap field: robots fill it, people never see it
      const f = fiche(b), email = texte(b.email, 120, 'E-mail').toLowerCase(); if (!EMAIL.test(email)) throw new Err(400, 'E-mail invalide.');
      if (!motDePasseOk(b.motdepasse)) throw new Err(400, REGLE); if (b.cgv !== true) throw new Err(400, 'Acceptez les conditions générales.');
      const deja = () => { if (lire().some(c => c.email === email)) throw new Err(409, 'Un compte existe déjà avec cet e-mail. Connectez-vous.'); }; deja();
      const h = await hacher(b.motdepasse); deja(); const l = lire(); if (l.length >= MAX) throw new Err(503, 'Création de compte indisponible pour le moment.');
      const c = { id: crypto.randomBytes(9).toString('base64url'), email, ...f, ...h, v: 1, le: new Date().toISOString(), cgv: new Date().toISOString(), langue: b.langue === 'en' ? 'en' : 'fr' }; accord(c, b.newsletter === true); l.push(c); ecrire(FC, l);
      return envoyer(vue(c), 201, ouvrir(c));
    }
    if (p === '/api/compte/connexion') {
      const email = String(b.email || '').trim().toLowerCase().slice(0, 120); limite('cpti' + ip, 20, 9e5); limite('cpte' + email, 30, 9e5);
      const c = lire().find(x => x.email === email), h = await scrypt(String(b.motdepasse || '').slice(0, 200), c ? c.sel : 'x');
      if (!c || !egal(h, c.hash)) throw new Err(401, 'E-mail ou mot de passe incorrect.');
      return envoyer(vue(c), 200, ouvrir(c));
    }
    if (p === '/api/compte/deconnexion') return envoyer({ connecte: false }, 200, cookie('', 0));
    /* password reset by e-mail: the link holds a one-time token (only its hash is kept), valid 1 hour. The answer never says whether the address has an account. */
    const empreinte = t => crypto.createHash('sha256').update(String(t)).digest('base64url');
    if (p === '/api/compte/oubli') {
      const email = String(b.email || '').trim().toLowerCase().slice(0, 120); limite('cpto' + ip, 6, 36e5); limite('cpto' + email, 3, 36e5); limite('cpto*', 300, 36e5);
      if (!EMAIL.test(email)) throw new Err(400, 'E-mail invalide.'); if (!courrielActif()) throw new Err(503, 'Envoi d’e-mail indisponible : appelez la boutique.');
      const c = lire().find(x => x.email === email);
      if (c) { const jeton = crypto.randomBytes(32).toString('base64url'); changer(c.id, x => { x.reinit = { h: empreinte(jeton), exp: Date.now() + 36e5 }; });
        const lien = `${SECURE ? 'https' : 'http'}://${String(req.headers.host || '').replace(/[^\w.:-]/g, '')}/index.html#reinit=${jeton}`, en = c.langue === 'en';
        const txt = en ? `Hello ${c.prenom},\n\nTo choose a new password for your MamaBoon account, open this link (valid for 1 hour):\n\n${lien}\n\nIf you did not ask for this, ignore this e-mail: your password stays the same.\n\n${marque()}`
          : `Bonjour ${c.prenom},\n\nPour choisir un nouveau mot de passe pour votre compte MamaBoon, ouvrez ce lien (valable 1 heure) :\n\n${lien}\n\nSi vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.\n\n${marque()}`;
        try { await envoyerCourriel(email, en ? 'MamaBoon: reset your password' : 'MamaBoon : réinitialiser votre mot de passe', txt); } catch (e) { console.error('reset e-mail:', e.message); throw new Err(502, 'L’e-mail n’a pas pu partir. Réessayez ou appelez la boutique.'); } }
      return envoyer({ ok: true });
    }
    if (p === '/api/compte/reinit') {
      limite('cptr' + ip, 20, 36e5); const h = empreinte(String(b.jeton || '').slice(0, 100)), c = lire().find(x => x.reinit && x.reinit.h === h && x.reinit.exp > Date.now());
      if (!c) throw new Err(400, 'Lien expiré ou déjà utilisé. Demandez-en un nouveau.'); if (!motDePasseOk(b.motdepasse)) throw new Err(400, REGLE);
      const n = await hacher(b.motdepasse), x = changer(c.id, y => { Object.assign(y, n); y.v++; delete y.provisoire; delete y.reinit; }); return envoyer(vue(x), 200, ouvrir(x));
    }
    const moi = exiger(req);
    if (p === '/api/compte/modifier') { limite('cptm' + ip, 30, 36e5); const f = fiche(b); return envoyer(vue(changer(moi.id, c => { Object.assign(c, f); if (typeof b.newsletter === 'boolean') accord(c, b.newsletter); }))); }
    if (!['/api/compte/motdepasse', '/api/compte/supprimer'].includes(p)) throw new Err(404, 'Introuvable');
    limite('cptp' + ip, 15, 9e5); limite('cptp' + moi.id, 15, 9e5); if (!egal(await scrypt(String(b.ancien || '').slice(0, 200), moi.sel), moi.hash)) throw new Err(403, 'Mot de passe actuel incorrect.');
    if (p === '/api/compte/motdepasse') { if (!motDePasseOk(b.motdepasse)) throw new Err(400, REGLE); const h = await hacher(b.motdepasse), c = changer(moi.id, x => { Object.assign(x, h); x.v++; delete x.provisoire; }); return envoyer(vue(c), 200, ouvrir(c)); }
    ecrire(FC, lire().filter(c => c.id !== moi.id)); return envoyer({ connecte: false }, 200, cookie('', 0)); // orders stay, for the accounts, without a link to a person's account
  }
  /* admin, « Inscrits »: who has an account, and a temporary password for a customer who forgot theirs */
  async function routeAdmin(req, u, envoyer) {
    const p = u.pathname, m = req.method;
    if (m === 'GET' && p === '/api/admin/clients') { const n = {}; for (const o of toutes()) if (o.compte && !o.test) n[o.compte] = (n[o.compte] || 0) + 1; const cu = BONUS.cumuls(), P = BONUS.paliers(); return envoyer(lire().reverse().map(({ sel, hash, v, reinit, desabo, ...c }) => ({ ...c, commandes: n[c.id] || 0, cumul: cu[c.id] || 0, bonus: BONUS.etat(c.id, cu, P)?.pct || 0 }))); }
    /* member bonus tiers (owner, 19 Dec 2026) */
    if (p === '/api/admin/clients/bonus') return envoyer({ paliers: m === 'POST' ? BONUS.regler((await lireJson(req)).paliers) : BONUS.vue() });
    if (m === 'POST' && p === '/api/admin/clients/motdepasse') {
      const b = await lireJson(req), A = 'abcdefghjkmnpqrstuvwxyz23456789', mdp = [...crypto.randomBytes(12)].map(x => A[x % A.length]).join('') + '-7'; if (!lire().some(c => c.id === b.id)) throw new Err(404, 'Compte introuvable.');
      const h = await hacher(mdp); changer(b.id, c => { Object.assign(c, h); c.v++; c.provisoire = true; }); return envoyer({ motdepasse: mdp });
    }
    throw new Err(404, 'Introuvable');
  }
  return { route, routeAdmin, qui, desabonner, lire };
}
