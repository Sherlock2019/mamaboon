/* Daily closing (owner, 31 Dec 2026: « daily reconciliation »): what MamaBoon recorded that day, against what the person counted, by way of paying. The figures are frozen with the
   name and the time. A day is closed once; a later count is a correction, with its reason, and the first closing stays. Each closing carries the fingerprint of the one before, so a change made later shows.
   This is a management report. It is NOT the legal closing of a certified till: that one still comes from MamaBoon's official till. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
export const COMPTES = { especes: 'Espèces', carte: 'Carte', ticket: 'Ticket Restaurant' };

export function creerClotures({ Err, DATA, ecrire, ventes, maintenant = () => Date.now() }) {
  const F = path.join(DATA, 'clotures.json'), lire = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
  const empreinte = c => { const { empreinte: _, ...x } = c; return crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'); };
  /** Money expected in each place, in cents, from the orders and the refunds of the day. */
  const attendu = v => Object.fromEntries(Object.entries(COMPTES).map(([k, nom]) => [k, (v.moyens.find(m => m.nom === nom)?.total || 0) - v.remboursements.filter(r => r.moyen === k).reduce((t, r) => t + r.total, 0)]));
  function fermer(b, moi) {
    const j = b.date, auj = new Date(maintenant()).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); if (!/^\d{4}-\d\d-\d\d$/.test(j || '') || j > auj) throw new Err(400, 'Jour incorrect.');
    const cts = (x, nom) => { if (!Number.isInteger(x) || x < 0 || x > 5e6) throw new Err(400, `${nom} : montant incorrect.`); return x; }, v = ventes(j, b.boutique), fond = cts(b.fond, 'Fond de caisse'), A = attendu(v), C = Object.fromEntries(Object.entries(COMPTES).map(([k, n]) => [k, cts(b.compte?.[k], n)]));
    const L = lire(), note = String(b.note || '').trim().slice(0, 200), avant = L.at(-1), deja = L.some(x => x.date === j && x.boutique === b.boutique); if (deja && b.correction !== true) throw new Err(409, 'Cette journée est déjà clôturée.'); if (deja && note.length < 3) throw new Err(400, 'Écrivez la raison de la correction.');
    const c = { ...(deja ? { correction: true } : {}), n: L.length + 1, date: j, boutique: b.boutique, le: new Date(maintenant()).toISOString(), par: moi.nom, version: L.filter(x => x.date === j && x.boutique === b.boutique).length + 1, ventes: { nb: v.nb, total: v.total, moyens: v.moyens, canaux: v.canaux, remises: v.remises, rembourse: v.rembourse, annulees: v.annulees, aEncaisser: v.aEncaisser }, fond, attendu: { ...A, especes: A.especes + fond }, compte: C, note, precedente: avant?.empreinte || '' };
    c.ecart = Object.fromEntries(Object.keys(COMPTES).map(k => [k, C[k] - c.attendu[k]])); c.empreinte = empreinte(c); L.push(c); ecrire(F, L); return c;
  }
  /** The closings of a month, and whether the chain is whole. */
  function mois(m, b = '') { const L = lire(); let bon = true; L.forEach((c, i) => { if (empreinte(c) !== c.empreinte || c.precedente !== (i ? L[i - 1].empreinte : '')) bon = false; }); return { intact: bon, clotures: L.filter(c => c.date.startsWith(m) && (!b || c.boutique === b)).reverse() }; }
  return { fermer, mois, attendu };
}
