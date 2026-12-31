/* Automatic e-mails to members (owner, 31 Dec 2026): a birthday gift, and « vous nous manquez » after a long absence. Each one opens a personal offer, a % off one order.
   Who: only members who ticked « Recevoir mes offres » in their account (c.newsletter), with an unsubscribe link in every message.
   The offer needs no code: it applies by itself when the member orders signed in. Never added to the member bonus, the better of the two counts (bonus.mjs).
   Settings: s.campagnes, edited in MamaBoon Club; nothing saved = DEFAUT. Offers: DATA/offres.json. « Used » is read from the orders themselves, so a cancelled order gives the offer back. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';

export const DEFAUT = { anniversaire: { actif: true, pct: 10, valable: 14 }, relance: { actif: true, jours: 45, pct: 10, valable: 14 } };
export const NOMS = { anniversaire: ['Cadeau d’anniversaire', 'Birthday gift'], relance: ['Offre de retour', 'Welcome back offer'] };
const JOUR = 864e5, PAR_PASSAGE = 30, ESSAIS = 3, HEURES = [10, 19];

export function creerCampagnes({ Err, DATA, BASE, ecrire, reglages, sauver, toutes, envoyer, actif, marque, maintenant = () => Date.now() }) {
  const F = path.join(DATA, 'offres.json'), lu = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
  const offres = () => lu(F), membres = () => lu(path.join(DATA, 'clients.json'));
  const regles = (s = reglages()) => Object.fromEntries(Object.entries(DEFAUT).map(([k, d]) => [k, { ...d, ...(s.campagnes?.[k] || {}) }]));
  const paris = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { jour: `${p.year}-${p.month}-${p.day}`, heure: +p.hour }; };
  const plus = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const vraie = o => !o.test && !o.rembourseLe && !['annulee', 'attente', 'panier'].includes(o.statut);
  /* an order still on the payment page keeps its offer for two hours, then the offer is free again */
  const prises = L => new Map(L.filter(o => o.remise?.offre && !o.test && !o.rembourseLe && o.statut !== 'annulee' && (o.statut !== 'attente' || maintenant() - Date.parse(o.creeLe) < 72e5)).map(o => [o.remise.offre, o]));

  /** The best offer a member can use now, or null. */
  function pour(client) {
    if (!client) return null; const j = paris(maintenant()).jour, l = offres().filter(o => o.client === client && o.envoye && o.fin >= j); if (!l.length) return null;
    const P = prises(toutes()), o = l.filter(x => !P.has(x.id)).sort((a, b) => b.pct - a.pct || a.fin.localeCompare(b.fin))[0];
    return o ? { id: o.id, pct: o.pct, fin: o.fin, nom: NOMS[o.type][0], nomEn: NOMS[o.type][1] } : null;
  }

  /* birthday of the day, or of the two days before if the server was stopped; 29 February = 28 February the other years */
  const fete = (naissance, j) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(naissance || '')) return false; const an = +j.slice(0, 4), bis = new Date(Date.UTC(an, 1, 29)).getUTCMonth() === 1; let m = naissance.slice(5); if (m === '02-29' && !bis) m = '02-28'; return [0, 1, 2].some(n => plus(j, -n).slice(5) === m); };
  /** Who should receive something today: [{ client, type }] ; one message at most per person. */
  function aEnvoyer() {
    const R = regles(), t = maintenant(), j = paris(t).jour, O = offres(), out = [], M = membres().filter(c => c.newsletter === true && c.desabo && c.email); if (!M.length) return out;
    const dernier = new Map(), voir = (k, d) => { if (k && (!dernier.has(k) || dernier.get(k) < d)) dernier.set(k, d); };
    for (const o of toutes().filter(vraie)) { voir(o.compte && 'c:' + o.compte, o.creeLe); voir(o.client?.email && 'e:' + o.client.email.toLowerCase(), o.creeLe); }
    for (const c of M) { const miennes = O.filter(o => o.client === c.id && (o.envoye || o.essais >= ESSAIS)), der = [dernier.get('c:' + c.id), dernier.get('e:' + c.email)].filter(Boolean).sort().pop();
      if (R.anniversaire.actif && fete(c.naissance, j) && !miennes.some(o => o.type === 'anniversaire' && o.debut > plus(j, -300))) { out.push({ client: c, type: 'anniversaire' }); continue; }
      /* one message per absence: nothing more until the member has ordered again; nobody with an offer still open */
      if (R.relance.actif && der && t - Date.parse(der) >= R.relance.jours * JOUR && !miennes.some(o => (o.type === 'relance' && o.cree > der) || o.fin >= j)) out.push({ client: c, type: 'relance' }); }
    return out;
  }

  const fr = j => j.split('-').reverse().join('/'), pc = p => String(p).replace('.', ',') + ' %';
  function message(type, c, o) {
    const en = c.langue === 'en', fin = `${BASE}/inscription.html?d=${c.desabo}`, site = `${BASE}/index.html`, M = marque();
    if (en) { const jour = new Date(o.fin + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      return { sujet: type === 'anniversaire' ? `Happy birthday from ${M}` : `${M}: a little something for your next meal`, corps: [`Hello ${c.prenom},`, '', type === 'anniversaire' ? `Happy birthday! Your gift: ${o.pct}% off your dishes on one order.` : `It has been a while. To welcome you back: ${o.pct}% off your dishes on one order.`, '',
        `How to use it: sign in to your account and order as usual. The discount applies by itself, until ${jour}.`, 'One order only, not on delivery or Last Minute Promotion dishes, not in a group order, and not added to your member bonus: the better of the two counts.', '', site, '', `See you soon,\n${M}`, '', `You receive this because you agreed to it in your account. To stop: ${fin}`].join('\n') }; }
    return { sujet: type === 'anniversaire' ? `Joyeux anniversaire de la part de ${M}` : `${M} : une attention pour votre prochain repas`, corps: [`Bonjour ${c.prenom},`, '', type === 'anniversaire' ? `Joyeux anniversaire ! Votre cadeau : ${pc(o.pct)} sur vos plats, pour une commande.` : `Cela fait un moment que nous ne vous avons pas vu. Pour votre retour : ${pc(o.pct)} sur vos plats, pour une commande.`, '',
      `Comment en profiter : connectez-vous à votre compte et commandez comme d’habitude. La remise s’applique toute seule, jusqu’au ${fr(o.fin)}.`, 'Une seule commande, hors livraison et hors plats Last Minute Promotion. Pas dans une commande groupée. Non cumulable avec votre bonus membre : le plus avantageux des deux compte.', '', site, '', `À bientôt,\n${M}`, '', `Vous recevez ce message car vous l’avez accepté dans votre compte. Pour ne plus en recevoir : ${fin}`].join('\n') };
  }

  let verif = 0, occupe = false;
  /** Called at each request, works once a minute at most, between 10:00 and 19:00 in Paris. */
  async function passage(force = false) {
    const t = maintenant(); if (occupe || (!force && t - verif < 6e4)) return 0; verif = t; const { jour, heure } = paris(t); if (heure < HEURES[0] || heure >= HEURES[1] || !actif()) return 0; occupe = true; let n = 0;
    try { const R = regles();
      for (const { client: c, type } of aEnvoyer().slice(0, PAR_PASSAGE)) {
        /* looked at again just before each message: someone who has ordered or left the list since then receives nothing, and the reason is kept (owner's test plan, T21B) */
        const la = membres().find(x => x.id === c.id), raison = la?.newsletter !== true ? 'desabonne' : !aEnvoyer().some(x => x.client.id === c.id && x.type === type) ? 'commande' : '';
        if (raison) { const l = offres(); l.push({ id: 'of-' + crypto.randomBytes(8).toString('hex'), client: c.id, type, essais: 0, cree: new Date(t).toISOString(), debut: jour, retenu: raison }); ecrire(F, l); continue; }
        /* written before the e-mail leaves: a stop in the middle never sends it twice without a trace; three tries, one hour apart */
        const l = offres(); let o = l.find(x => x.client === c.id && x.type === type && !x.envoye && !x.retenu && x.essais < ESSAIS && x.debut >= plus(jour, -3)); if (o && t - Date.parse(o.dernier) < 36e5) continue;
        if (!o) l.push(o = { id: 'of-' + crypto.randomBytes(8).toString('hex'), client: c.id, type, essais: 0, cree: new Date(t).toISOString() });
        Object.assign(o, { pct: R[type].pct, debut: jour, fin: plus(jour, R[type].valable), essais: o.essais + 1, dernier: new Date(t).toISOString() }); ecrire(F, l);
        try { const m = message(type, c, o); await envoyer(c.email, m.sujet, m.corps); const k = offres(), y = k.find(x => x.id === o.id); y.envoye = new Date(maintenant()).toISOString(); ecrire(F, k); n++; }
        catch (e) { console.error('campagne', type, e.message); } }
    } catch (e) { console.error('campagnes', e.message); } finally { occupe = false; }
    return n;
  }

  /** Back office: the rules, who agreed, and what each message brought. */
  function etat() {
    const O = offres().filter(o => o.envoye), P = prises(toutes()), M = membres();
    return { regles: regles(), courriel: actif(), membres: M.length, accord: M.filter(c => c.newsletter === true).length, bilan: Object.fromEntries(Object.keys(DEFAUT).map(k => { const l = O.filter(o => o.type === k), u = l.map(o => P.get(o.id)).filter(o => o && vraie(o)); return [k, { envoyes: l.length, utilises: u.length, ca: u.reduce((s, o) => s + o.total - (o.frais || 0), 0), remise: u.reduce((s, o) => s + o.remise.cents, 0) }]; })), retenus: offres().reduce((t, o) => { if (o.retenu) t[o.retenu]++; return t; }, { commande: 0, desabonne: 0 }) };
  }
  function regler(b) {
    const nb = (v, min, max, nom, entier = true) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (entier && !Number.isInteger(v))) throw new Err(400, `${nom} : un nombre entre ${min} et ${max}.`); return v; };
    const R = {}; for (const k of Object.keys(DEFAUT)) { const x = b?.[k]; if (!x || typeof x.actif !== 'boolean') throw new Err(400, 'Réglages incomplets.'); R[k] = { actif: x.actif, pct: nb(x.pct, 1, 50, 'Remise, en %'), valable: nb(x.valable, 1, 90, 'Durée de l’offre, en jours'), ...(k === 'relance' ? { jours: nb(x.jours, 14, 365, 'Absence, en jours') } : {}) }; }
    sauver(x => { x.campagnes = R; }); return etat();
  }
  return { pour, aEnvoyer, passage, etat, regler, message };
}
