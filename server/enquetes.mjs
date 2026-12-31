/* « Votre repas était comment ? » (owner, 31 Dec 2026: post-order satisfaction survey): one short e-mail the day after a meal ordered on the site, five links, one per star.
   The answer opens the feedback form of the site, already filled with the note and the shop, and lands in Admin › Avis clients with the order. No offer, no advertising.
   One message per person per 30 days at most, a link to stop in each. Setting: s.enquete = { actif }; nothing saved = on. Kept in DATA/enquetes.json for a year. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const JOUR = 864e5, PAR_PASSAGE = 30, HEURES = [10, 19];

export function creerEnquetes({ DATA, BASE, BOUTIQUES, ecrire, reglages, toutes, envoyer, actif, marque, maintenant = () => Date.now() }) {
  const F = path.join(DATA, 'enquetes.json'), FS = path.join(DATA, 'enquetes-stop.json'), lu = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
  const paris = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { jour: `${p.year}-${p.month}-${p.day}`, heure: +p.hour }; };
  const ouverte = () => reglages().enquete?.actif !== false, mail = o => String(o.client?.email || '').toLowerCase();
  /* a short fingerprint is kept, never the address */
  const marqueDe = m => crypto.createHash('sha256').update('stop:' + m).digest('hex').slice(0, 24);
  function aEnvoyer() {
    if (!ouverte()) return []; const t = maintenant(), auj = paris(t).jour, L = lu(F), faits = new Set(L.map(x => x.cmd)), stop = new Set(lu(FS)), recents = new Set(L.filter(x => t - Date.parse(x.le) < 30 * JOUR).map(x => x.qui)), out = [];
    for (const o of toutes()) { const m = mail(o), q = m && marqueDe(m); if (!m || o.test || o.pos || o.source === 'kiosque' || o.archive || o.rembourseLe || o.statut === 'annulee' || !(o.statut === 'retiree' || o.suivi?.cuisine === 'remise')) continue;
      const d = Math.round((Date.parse(auj) - Date.parse(o.date)) / JOUR); if (!(d >= 1 && d <= 2) || faits.has(o.id) || stop.has(q) || recents.has(q)) continue; recents.add(q); out.push(o); }
    return out;
  }
  function message(o, jeton) {
    const en = o.langue === 'en', lien = n => `${BASE}/index.html?avis=${jeton}&etoiles=${n}&boutique=${o.boutique}`, ou = BOUTIQUES[o.boutique]?.nom || '', M = marque(), prenom = String(o.client.nom || '').trim().split(/\s+/)[0] || '', N = en ? ['Very good', 'Good', 'OK', 'Disappointing', 'Bad'] : ['Très bien', 'Bien', 'Moyen', 'Décevant', 'Mauvais'], stop = `${BASE}/inscription.html?d=${jeton}`;
    return { sujet: en ? `${M}: how was your meal?` : `${M} : votre repas était comment ?`, corps: [`${en ? 'Hello' : 'Bonjour'} ${prenom},`, '', en ? `You ordered from ${M} ${ou}. Choose your rating, then send it:` : `Vous avez commandé chez ${M} ${ou}. Choisissez votre note, puis envoyez-la :`, '', ...N.map((n, i) => `${'★'.repeat(5 - i)} ${n}\n${lien(5 - i)}\n`), en ? 'Your answer stays private: only our team reads it.' : 'Votre réponse reste privée : seule notre équipe la lit.', '', en ? `Thank you,\n${M}` : `Merci,\n${M}`, '', en ? `Do not want these questions? ${stop}` : `Vous ne voulez plus de ces questions ? ${stop}`].join('\n') };
  }
  let verif = 0, occupe = false;
  async function passage(force = false) {
    const t = maintenant(); if (occupe || (!force && t - verif < 6e4)) return 0; verif = t; const h = paris(t).heure; if (h < HEURES[0] || h >= HEURES[1] || !actif()) return 0; occupe = true; let n = 0;
    try { for (const o of aEnvoyer().slice(0, PAR_PASSAGE)) { const jeton = crypto.randomBytes(18).toString('base64url'), l = lu(F).filter(x => t - Date.parse(x.le) < 365 * JOUR);
      /* noted before it leaves: a failure costs one answer, never a second message */
      l.push({ cmd: o.id, qui: marqueDe(mail(o)), jeton, boutique: o.boutique, le: new Date(t).toISOString() }); ecrire(F, l);
      try { const m = message(o, jeton); await envoyer(mail(o), m.sujet, m.corps); n++; } catch (e) { console.error('enquête', e.message); } } }
    catch (e) { console.error('enquêtes', e.message); } finally { occupe = false; } return n;
  }
  /** The answer: the order it is about, once; '' when the link is unknown, null when it was answered already. */
  function repondre(jeton, note) { if (typeof jeton !== 'string' || !/^[\w-]{20,60}$/.test(jeton)) return ''; const l = lu(F), x = l.find(y => y.jeton === jeton); if (!x) return ''; if (x.repondu) return null; { x.repondu = new Date(maintenant()).toISOString(); if (note) x.note = note; ecrire(F, l); } return x.cmd; }
  function stop(jeton) { const x = lu(F).find(y => y.jeton === jeton); if (!x) return; const l = lu(FS); if (!l.includes(x.qui)) { l.push(x.qui); ecrire(FS, l); } }
  function etat() { const l = lu(F), r = l.filter(x => x.repondu), n = r.filter(x => x.note); return { actif: ouverte(), envoyes: l.length, reponses: r.length, moyenne: n.length ? Math.round(10 * n.reduce((s, x) => s + x.note, 0) / n.length) / 10 : null }; }
  return { aEnvoyer, passage, repondre, stop, etat };
}
