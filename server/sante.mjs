// Live health of the whole solution (owner, 20 Dec 2026: « a live health alarm on the architecture diagram »).
// Every app already asks this server for news every few seconds: each call is a sign of life. An app that was really in use and goes silent
// while its shop is open is a fault. Never used, or shop closed = grey, not red. The printer is judged on what the tablet reports.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';
import { execFile } from 'node:child_process';
import { ferme, heuresLe } from './enseigne.mjs';

export const APPLIS = { caisse: 'Caisse', cuisine: 'Cuisine', retrait: 'Écran de retrait', borne: 'Borne de commande' };
const SILENCE = 12e4, EN_SERVICE = 15, JOUR = 864e5; // 2 min of silence; « in service » = at least 15 minutes of use in the last 7 days
const RANG = { ok: 0, inactif: 0, attention: 1, panne: 2 };

export function creerSante({ DATA, ecrire, BOUTIQUES, JOURS, HEURES, reglages, IMP, envoyer = null, maintenant = () => Date.now(), psql = null, adresses = [], lireCert = null }) {
  const F = path.join(DATA, 'sante.json'), lire = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
  const V = { vu: {}, minutes: {}, ...lire(F) }; let ecrit = 0;
  const ici = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }; };
  /** A sign of life. k = « caisse:antibes », « equipe »… */
  function battre(k) {
    const t = maintenant(), n = Math.floor(t / 6e4), j = ici(t).date, avant = V.vu[k] || 0; V.vu[k] = t;
    if (Math.floor(avant / 6e4) !== n) { const m = V.minutes[k] ||= {}; m[j] = (m[j] || 0) + 1; for (const d of Object.keys(m)) if (Date.parse(d) < t - 8 * JOUR) delete m[d]; }
    if (t - ecrit > 2e4) { ecrit = t; try { const d = lire(F); for (const [q, x] of Object.entries(d.vu || {})) if (!(V.vu[q] >= x)) V.vu[q] = x; ecrire(F, V); } catch (e) { console.error('santé', e.message); } }
  }
  const enService = k => Object.values(V.minutes[k] || {}).reduce((a, x) => a + x, 0) >= EN_SERVICE;
  function ouverte(b, t = maintenant()) { const { date, heure } = ici(t), R = reglages(); return (JOURS[b] || []).includes(new Date(date + 'T12:00:00Z').getUTCDay()) && !ferme(R, b, date) && (heuresLe(HEURES, b, date) || []).some(([d, a]) => heure >= d && heure < a); }
  const depuis = ms => ms < 9e4 ? 'à l’instant' : ms < 54e5 ? `il y a ${Math.round(ms / 6e4)} min` : ms < 2 * JOUR ? `il y a ${Math.round(ms / 36e5)} h` : `il y a ${Math.round(ms / JOUR)} jours`;

  function appli(a, b) {
    const k = `${a}:${b}`, vu = V.vu[k], t = maintenant(); if (!vu) return ['inactif', 'jamais connecté'];
    const s = t - vu; if (s < SILENCE) return ['ok', 'connecté']; if (!ouverte(b)) return ['inactif', `boutique fermée, vu ${depuis(s)}`];
    return enService(k) ? ['panne', `aucun signe de vie, vu ${depuis(s)}`] : ['inactif', `pas en service, vu ${depuis(s)}`];
  }
  function imprimante(b, s) {
    const e = IMP.etat(b, s); if (!e.actif) return ['inactif', 'pas encore installée'];
    if (e.erreur) return ['panne', `n’imprime pas : ${e.erreur}`]; if (e.enLigne) return e.attente > 3 ? ['attention', `${e.attente} tickets en attente`] : ['ok', e.dernier ? `prête, dernier ticket ${depuis(maintenant() - Date.parse(e.dernier))}` : 'prête, aucun ticket encore'];
    if (!e.vu) return ['inactif', 'aucune tablette reliée']; if (e.attente && ouverte(b)) return ['panne', `${e.attente} ticket(s) en attente, tablette absente`];
    return ouverte(b) ? ['panne', `tablette d’impression absente, vue ${depuis(maintenant() - Date.parse(e.vu))}`] : ['inactif', 'boutique fermée'];
  }
  /* the copy for analysis: asked at most once a minute, never waited for */
  let pg = { le: 0, r: ['inactif', 'pas vérifiée'] };
  const demander = psql || (f => execFile('psql', ['-X', '-d', 'mamaboon', '-Atc', 'select round(extract(epoch from now() - max(at))) from raw.sync_log'], { timeout: 5000, env: { PATH: process.env.PATH, PGHOST: '/var/run/postgresql' } }, (e, o) => f(e, o)));
  function postgres() { if (maintenant() - pg.le > 6e4) { pg.le = maintenant(); demander((e, o) => { const n = parseInt(o, 10); pg.r = e?.code === 'ENOENT' ? ['inactif', 'pas installée ici'] : e || !Number.isFinite(n) ? ['attention', 'ne répond pas'] : n > 1200 ? ['attention', `dernière copie ${depuis(n * 1e3)}`] : ['ok', `copie ${depuis(n * 1e3)}`]; }); } return pg.r; }
  function courriels() {
    let n = 0, t = maintenant(); try { const D = path.join(DATA, 'mails'); for (const f of fs.readdirSync(D)) { if (!f.endsWith('.json') || fs.statSync(path.join(D, f)).mtimeMs < t - JOUR) continue; n += Object.values(lire(path.join(D, f)).erreurs || {}).filter(x => Date.parse(x.le) > t - JOUR).length; } } catch { /* none yet */ }
    return n ? ['attention', `${n} e-mail(s) non envoyé(s) depuis 24 h`] : ['ok', 'aucun échec depuis 24 h'];
  }
  function disque() { try { const x = fs.statfsSync(DATA), libre = x.bavail / x.blocks * 100, mem = os.freemem() / os.totalmem() * 100; const t = `répond, disque libre ${Math.round(libre)} %`; return [libre < 10 ? 'panne' : libre < 20 || mem < 3 ? 'attention' : 'ok', t]; } catch { return ['ok', 'répond']; } }
  const suivi = (k, max, jamais, bon) => { const vu = V.vu[k]; return !vu ? ['inactif', jamais] : maintenant() - vu < max ? ['ok', bon] : ['panne', `aucun signe de vie, vu ${depuis(maintenant() - vu)}`]; };
  function paris() { if (process.env.MB_PRINCIPAL === 'paris') return ['inactif', 'Paris est maintenant le serveur principal']; /* 20 Dec 2026 */ const x = lire(path.join(DATA, 'copie-paris.json')).le; if (!x) return ['inactif', 'aucune copie encore']; const s = maintenant() - Date.parse(x); return [s > 36 * 36e5 ? 'attention' : 'ok', `copie complète ${depuis(s)}`]; }

  /* certificates of every address, read twice a day from our own front door: an expired one closes the site without a word */
  let cert = { le: 0, r: ['inactif', 'pas encore vérifiés'] };
  const fin = lireCert || (h => new Promise((ok, ko) => { const s = tls.connect({ host: '127.0.0.1', port: 443, servername: h, rejectUnauthorized: false, timeout: 5000 }, () => { const c = s.getPeerCertificate(); s.destroy(); c?.valid_to && tls.checkServerIdentity(h, c) === undefined ? ok(Date.parse(c.valid_to)) : ko(new Error('autre certificat')); }); s.on('error', ko); s.on('timeout', () => { s.destroy(); ko(new Error('délai')); }); }));
  async function certificats() { const t = maintenant(); if (!adresses.length || t - cert.le < 432e5) return; cert.le = t; const L = []; for (const h of adresses) { try { L.push([h, await fin(h)]); } catch { /* not served here */ } }
    if (!L.length) { cert.le = t - 432e5 + 36e5; cert.r = ['inactif', 'pas d’adresse sécurisée ici']; return; } L.sort((a, b) => a[1] - b[1]); const j = Math.floor((L[0][1] - t) / JOUR); cert.vu = t; cert.r = [j < 7 ? 'panne' : j < 20 ? 'attention' : 'ok', j < 0 ? `certificat expiré : ${L[0][0]}` : `${L.length} adresses, valables encore ${j} jours${j < 20 ? ` : ${L[0][0]}` : ''}`]; }

  /** { le, niveau, elements: [{ id, nom, niveau, texte, boutiques? }], problemes: [text] } */
  function etat() {
    const s = reglages(), E = [], un = (id, nom, [niveau, texte]) => E.push({ id, nom, niveau, texte });
    const deux = (id, nom, f) => { const l = Object.keys(BOUTIQUES).map(b => { const [niveau, texte] = f(b); return { id: b, nom: BOUTIQUES[b].nom, niveau, texte }; }); E.push({ id, nom, niveau: l.some(x => x.niveau === 'ok') && !l.some(x => RANG[x.niveau]) ? 'ok' : l.reduce((m, x) => RANG[x.niveau] > RANG[m] ? x.niveau : m, 'inactif'), boutiques: l }); };
    for (const [a, nom] of Object.entries(APPLIS)) deux(a, nom, b => appli(a, b));
    deux('imprimante', 'Imprimante à tickets', b => imprimante(b, s));
    un('serveur', 'Serveur de commandes', disque()); un('certificats', 'Adresses sécurisées', cert.r); un('postgres', 'PostgreSQL', postgres()); un('courriels', 'E-mails', courriels());
    un('paiement', 'Paiement en ligne', Object.entries(s.methodes || {}).some(([m, x]) => x && !['boutique', 'facture'].includes(m)) ? ['ok', 'activé'] : ['inactif', 'pas encore activé']);
    un('equipe', 'MamaBoon Team', suivi('equipe', 9e5, 'pas encore connectée', 'lit les chiffres')); un('paris', 'Serveur de secours à Paris', paris());
    const problemes = E.flatMap(e => e.boutiques ? e.boutiques.filter(x => RANG[x.niveau]).map(x => ({ id: e.id, niveau: x.niveau, texte: `${e.nom}, ${x.nom} : ${x.texte}` })) : RANG[e.niveau] ? [{ id: e.id, niveau: e.niveau, texte: `${e.nom} : ${e.texte}` }] : []).sort((a, b) => RANG[b.niveau] - RANG[a.niveau]);
    return { le: new Date(maintenant()).toISOString(), niveau: problemes[0]?.niveau || 'ok', ouvertes: Object.keys(BOUTIQUES).filter(b => ouverte(b)), elements: E, problemes };
  }

  /* ── the diagram inside the e-mail (owner: « for any alert, a diagram showing which device is offline ») : tables only, so every mail app draws it ── */
  const H = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COUL = { panne: ['#c62828', '#fdeaea', 'EN PANNE'], attention: ['#b87400', '#fff4d6', 'À surveiller'], ok: ['#2c8a4b', '#eef8f0', 'Marche'], inactif: ['#9aa39c', '#f5f6f5', 'Au repos'] };
  const case_ = (nom, niveau, texte) => { const [c, f, m] = COUL[niveau] || COUL.inactif, p = niveau === 'panne'; return `<tr><td style="padding:4px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border:${p ? 3 : 1}px solid ${c};background:${f};border-radius:8px;padding:9px 11px;font:14px/1.4 Arial,sans-serif;color:#1c2a20"><b style="font-size:15px">${H(nom)}</b> <span style="color:${c};font-weight:bold">${p ? '&#10006; ' : '&#9679; '}${m}</span><br>${H(texte)}</td></tr></table></td></tr>`; };
  const cadre = (titre, sous, coul, fond, cases) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 4px"><tr><td style="background:${coul};color:#ffffff;padding:10px 14px;font:bold 17px/1.3 Arial,sans-serif;border-radius:10px 10px 0 0">${H(titre)}<br><span style="font:13px/1.3 Arial,sans-serif">${H(sous)}</span></td></tr><tr><td style="border:2px solid ${coul};border-top:0;background:${fond};padding:8px 12px;border-radius:0 0 10px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cases}</table></td></tr></table>`;
  const fleche = t => `<p style="margin:2px 0 6px;text-align:center;font:13px/1.3 Arial,sans-serif;color:#3d4840"><span style="font-size:20px">&#8597;</span> ${t}</p>`;
  /** e = etat(), titre and intro = plain text. */
  function schema(e, titre, intro, shops = Object.keys(BOUTIQUES)) {
    const apps = e.elements.filter(x => x.boutiques), nuage = e.elements.filter(x => !x.boutiques && x.id !== 'paris'), par = e.elements.find(x => x.id === 'paris'), grave = e.problemes.some(x => x.niveau === 'panne');
    return `<!doctype html><html lang="fr"><body style="margin:0;background:#ffffff"><div style="max-width:640px;margin:0 auto;padding:16px"><h1 style="margin:0 0 8px;font:bold 22px/1.3 Arial,sans-serif;color:${grave ? '#a11616' : '#12381f'}">${H(titre)}</h1><p style="margin:0 0 16px;font:15px/1.5 Arial,sans-serif;color:#1c2a20">${H(intro).replace(/\n/g, '<br>')}</p>${
      shops.map(b => cadre(`Boutique ${BOUTIQUES[b].nom}`, e.ouvertes.includes(b) ? 'Ouverte en ce moment' : 'Fermée en ce moment', '#1f5a30', '#f1f8ee', apps.map(a => { const x = a.boutiques.find(y => y.id === b); return case_(a.nom, x.niveau, x.texte); }).join(''))).join('<div style="height:10px;line-height:10px">&nbsp;</div>')}${fleche('par internet')}${cadre('Dans le cloud', 'Serveur Amazon, pour les deux boutiques', '#17406f', '#eff5fc', nuage.map(x => case_(x.nom, x.niveau, x.texte)).join(''))}${par ? fleche('copie chaque jour') + cadre('Serveur de secours', 'Paris, France', '#0f5f66', '#ecf7f7', case_(par.nom, par.niveau, par.texte)) : ''}<p style="font:13px/1.5 Arial,sans-serif;color:#3d4840">État du ${H(new Date(e.le).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' }))}, heure de Paris. « Au repos » : boutique fermée ou appareil pas encore en service. Le schéma en direct est dans le back office, section Architecture.</p></div></body></html>`; }
  /* ── e-mail to the owner (20 Dec 2026): a fault that lasts 3 minutes = one message, back to normal = one message. Called from the requests
     the server receives, so the idle A/B copy, which receives none, never writes. The address is typed in the admin (alerteMail).
     OFF since 25 Dec 2026 (owner: « disable all those mails »): sent only if settings.json has mailPannes: true. Faults are still recorded and shown
     in the back office; daily sales, morning check, weekly report and checklist e-mails are not concerned ── */
  const TENUE = 18e4, MAX = 20; let verif = 0, occupe = false;
  async function surveiller(force = false) {
    const t = maintenant(), a = reglages().alerteMail; if (!envoyer || !a || occupe || !force && t - verif < 6e4) return; verif = t; occupe = true;
    try {
      const E0 = etat(), P = E0.problemes.filter(x => x.niveau === 'panne'), cle = x => x.texte.split(' : ')[0], A = V.alertes ||= {}, j = ici(t).date; if (V.mails?.j !== j) V.mails = { j, n: 0 };
      for (const x of P) (A[cle(x)] ||= { depuis: t }).texte = x.texte;
      const neuves = Object.entries(A).filter(([k, x]) => !x.envoye && t - x.depuis >= TENUE && P.some(p => cle(p) === k)), finies = Object.entries(A).filter(([k]) => !P.some(p => cle(p) === k)), retablies = finies.filter(([, x]) => x.envoye);
      if (reglages().mailPannes === true && (neuves.length || retablies.length) && V.mails.n < MAX) {
        const h = x => new Date(x).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
        const lignes = [...neuves.map(([, x]) => `${x.texte} (depuis ${h(x.depuis)})`), ...retablies.map(([k]) => `${k} : de nouveau en marche`)].join('\n');
        await envoyer(a, neuves.length ? `MamaBoon, panne : ${neuves.map(([k]) => k).join(' ; ')}` : `MamaBoon, rétabli : ${retablies.map(([k]) => k).join(' ; ')}`, [...(neuves.length ? ['EN PANNE', ...neuves.map(([, x]) => `- ${x.texte} (depuis ${h(x.depuis)})`), ''] : []), ...(retablies.length ? ['DE NOUVEAU EN MARCHE', ...retablies.map(([k]) => `- ${k}`), ''] : []), 'Heures de Paris. Le schéma en direct : back office, section Architecture.'].join('\n'), schema(E0, neuves.length ? `Panne : ${neuves.map(([k]) => k).join(' ; ')}` : `Rétabli : ${retablies.map(([k]) => k).join(' ; ')}`, lignes));
        V.mails.n++; for (const [, x] of neuves) x.envoye = t;
      }
      /* kept 60 days for the weekly report; its own list, so a full mailbox never hides a breakdown */
      { const I = (V.incidents ||= []).filter(x => (x.a || t) > t - 60 * JOUR); for (const k of new Set(P.map(cle))) if (!I.some(x => x.k === k && !x.a)) I.push({ k, de: t }); for (const x of I) if (!x.a && !P.some(p => cle(p) === x.k)) x.a = t; V.incidents = I.filter(x => !x.a || x.a - x.de >= TENUE); }
      for (const [k, x] of finies) if (!x.envoye || V.mails.n <= MAX) delete A[k];
      ecrire(F, { ...lire(F), ...V });
    } catch (e) { console.error('alerte e-mail', e.message); } finally { occupe = false; }
  }
  /* ── every opening day, one hour before the shop opens (owner, 20 Dec 2026): everything ready, or what to switch on or check ── */
  async function matin(force = '') {
    const t = maintenant(), a = reglages().alerteMail, { date, heure } = ici(t); if (!envoyer || !a) return; const min = h => +h.slice(0, 2) * 60 + +h.slice(3), R = reglages();
    for (const b of Object.keys(BOUTIQUES)) {
      const o = heuresLe(HEURES, b, date)?.[0]?.[0]; if (!o || force !== b && (!(JOURS[b] || []).includes(new Date(date + 'T12:00:00Z').getUTCDay()) || ferme(R, b, date) || min(heure) < min(o) - 60 || min(heure) >= min(o) || V.matin?.[b] === date)) continue;
      (V.matin ||= {})[b] = date; const nom = BOUTIQUES[b].nom, e = etat();
      /* before opening, « off » is normal: what was really in use and is off now has to be switched on */
      for (const x of e.elements) { const y = x.boutiques?.find(z => z.id === b); if (!y || y.niveau === 'ok') continue;
        if (x.id === 'imprimante' ? y.niveau !== 'panne' && IMP.etat(b, reglages()).actif && IMP.etat(b, reglages()).vu : enService(`${x.id}:${b}`)) Object.assign(y, { niveau: 'attention', texte: 'éteint pour le moment : à allumer avant l’ouverture' }); }
      const P = e.elements.flatMap(x => x.boutiques ? x.boutiques.filter(y => y.id === b && RANG[y.niveau]).map(y => `${x.nom} : ${y.texte}`) : RANG[x.niveau] ? [`${x.nom} : ${x.texte}`] : []), jamais = e.elements.filter(x => x.boutiques?.find(y => y.id === b)?.niveau === 'inactif').map(x => x.nom);
      const sujet = P.length ? `MamaBoon ${nom}, avant l’ouverture : ${P.length} point${P.length > 1 ? 's' : ''} à vérifier` : `MamaBoon ${nom}, avant l’ouverture : tout est prêt`, corps = [`Ouverture à ${o}.`, ...(P.length ? ['À vérifier :', ...P.map(x => `- ${x}`)] : ['Aucun problème détecté.']), ...(jamais.length ? [`Pas encore en service : ${jamais.join(', ')}.`] : [])].join('\n');
      e.problemes = e.problemes.filter(x => x.niveau === 'panne' && (!x.texte.includes(', ') || x.texte.includes(`, ${nom}`)));
      try { await envoyer(a, sujet, corps, schema(e, sujet, corps, [b])); ecrire(F, { ...lire(F), ...V }); } catch (x) { delete V.matin[b]; console.error('bilan du matin', x.message); }
    }
  }
  const passage = async (force = false) => { const t = maintenant(); if (!force && t - verif < 6e4) return; await certificats(); await surveiller(force); await matin(); };
  /** for the weekly report and the list of routines */
  const incidents = de => (V.incidents || []).filter(x => (x.a || maintenant()) > de), suivi2 = () => ({ verif, niveau: etat().niveau, matin: V.matin || {}, certificats: cert.vu ? { le: new Date(cert.vu).toISOString(), ok: cert.r[0] !== 'panne', texte: cert.r[1] } : null, paris: (x => x && process.env.MB_PRINCIPAL !== 'paris' ? { le: x, ok: paris()[0] === 'ok', texte: paris()[1] } : null)(lire(path.join(DATA, 'copie-paris.json')).le) });
  return { incidents, suivi: suivi2, certificats, matin, enService, passage, battre: k => { battre(k); passage(); }, etat, ouverte, surveiller, schema };
}
