// Opening and closing checklists (owner, 20 Dec 2026): a screen before the kitchen app and before the counter app. Every box is answered, the person
// signs with a name and the password of the app, then the app opens, or closes. Follows the calendar of each shop. No AI, no guess: fixed rules.
// Kept one file per month in DATA/routines. Temperature limits: usual French food-safety values, to be confirmed with the shop's own hygiene plan.
import fs from 'node:fs';
import path from 'node:path';
import { ferme, heuresLe } from './enseigne.mjs';

const FROID = [0, 4], GEL = [-40, -18];
/* [group, [id, text, { temp, sante }]…] ; sante = id of the health diagram, its live state is shown beside the line */
export const LISTES = {
  cuisine: {
    ouverture: [
      ['Froid', ['frigo', 'Frigo principal', { temp: FROID }], ['frigo2', 'Frigo viandes et poissons', { temp: FROID }], ['congel', 'Congélateur', { temp: GEL }]],
      ['Fraîcheur', ['dlc', 'Dates limites vérifiées, produits dépassés jetés et notés'], ['frais', 'Poisson, viande, herbes et sauces : odeur et aspect normaux'], ['etiquettes', 'Boîtes ouvertes fermées, étiquetées et datées'], ['cru', 'Cru et cuit bien séparés']],
      ['Hygiène', ['mains', 'Lave-mains : eau chaude, savon, essuie-mains'], ['tenue', 'Tenue propre, gants disponibles'], ['plans', 'Plans de travail, planches et couteaux propres'], ['nuisibles', 'Aucune trace de nuisibles']],
      ['Matériel', ['gaz', 'Gaz ouvert, aucune odeur, hotte en marche'], ['riz', 'Cuiseurs à riz, friteuse et plaques fonctionnent'], ['huile', 'Huile de friture propre']],
      ['Service du jour', ['stock', 'Stock suffisant pour les commandes du jour, ruptures notées dans « Stock »'], ['allergenes', 'Fiche allergènes à sa place'], ['emballages', 'Boîtes, couverts et sacs en quantité']]],
    fermeture: [
      ['Gaz et électricité', ['bruleurs', 'Tous les brûleurs éteints'], ['gaz', 'Arrivée de gaz fermée'], ['appareils', 'Friteuse, cuiseurs, plaques et hotte éteints'], ['elec', 'Électricité coupée, SAUF frigos, congélateurs et internet']],
      ['Aliments', ['refroidi', 'Plats chauds refroidis vite (moins de 10 °C en 2 heures), puis au frigo'], ['restes', 'Restes fermés, étiquetés et datés'], ['pertes', 'Produits jetés notés dans les pertes'], ['demain', 'Décongélation et préparation de demain au frigo']],
      ['Froid', ['frigo', 'Frigo principal', { temp: FROID }], ['frigo2', 'Frigo viandes et poissons', { temp: FROID }], ['congel', 'Congélateur', { temp: GEL }], ['portes', 'Portes des frigos et congélateurs bien fermées']],
      ['Nettoyage', ['plans', 'Plans de travail, planches et ustensiles lavés et désinfectés'], ['sol', 'Sol lavé, siphons propres'], ['huile', 'Huile de friture filtrée ou changée'], ['poubelles', 'Poubelles sorties, bacs propres'], ['eau', 'Robinets fermés']]],
  },
  caisse: {
    ouverture: [
      ['Caisse', ['fond', 'Fond de caisse compté'], ['ticket', 'Ticket d’essai imprimé, rouleau de papier suffisant', { sante: 'imprimante' }], ['tpe', 'Terminal de carte allumé et connecté'], ['monnaie', 'Monnaie suffisante']],
      ['Écrans', ['internet', 'Internet fonctionne'], ['borne', 'Borne de commande allumée et propre', { sante: 'borne' }], ['retrait', 'Écran de retrait allumé', { sante: 'retrait' }]],
      ['Salle', ['vitrine', 'Vitrine réfrigérée', { temp: FROID }], ['salle', 'Tables, chaises, comptoir et sol propres'], ['entree', 'Entrée et vitrine propres, lumières allumées'], ['menus', 'Menus, prix et allergènes affichés']],
      ['Toilettes', ['wc', 'Toilettes propres'], ['papier', 'Papier toilette, savon et essuie-mains remplis']],
      ['Service du jour', ['commandes', 'Retraits et commandes de groupe du jour lus'], ['ruptures', 'Plats en rupture retirés de la vente'], ['consommables', 'Serviettes, couverts, sacs et boissons en place']]],
    fermeture: [
      ['Caisse', ['compte', 'Caisse comptée, écart expliqué'], ['tpe', 'Télécollecte du terminal de carte faite'], ['argent', 'Argent mis en sécurité'], ['commandes', 'Commandes non retirées : clients appelés, commandes traitées']],
      ['Salle', ['salle', 'Salle nettoyée : tables, chaises, comptoir'], ['sol', 'Sol balayé et lavé'], ['vitrine', 'Vitrine vidée et nettoyée'], ['poubelles', 'Poubelles de la salle sorties'], ['recharge', 'Boissons, serviettes, couverts et sacs remplis pour demain']],
      ['Toilettes', ['wc', 'Toilettes nettoyées et désinfectées'], ['papier', 'Papier toilette, savon et essuie-mains remplis']],
      ['Avant de partir', ['tablettes', 'Tablettes et terminal en charge'], ['elec', 'Électricité coupée, SAUF frigos, congélateurs, internet et imprimante'], ['portes', 'Fenêtres et portes fermées à clé'], ['alarme', 'Alarme activée']]],
  },
};
const NOM = { cuisine: 'Cuisine', caisse: 'Caisse' }, MOMENT = { ouverture: 'Ouverture', fermeture: 'Fermeture', semaine: 'Stock de la semaine' }, AVANT = 60, BANDEAU = 30, RETARD = 45;
const plate = (a, m) => LISTES[a][m].flatMap(([groupe, ...l]) => l.map(([id, t, x = {}]) => ({ id, groupe, t, ...x })));
const min = h => +h.slice(0, 2) * 60 + +h.slice(3);

export function creerRoutines({ DATA, ecrire, BOUTIQUES, JOURS, HEURES, reglages, SANTE = null, equipe = () => [], ingredients = () => [], envoyer = null, Err, maintenant = () => Date.now() }) {
  const DIR = path.join(DATA, 'routines'), F = m => path.join(DIR, m + '.json'), lire = (f, v) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return v; throw e; } };
  const ici = (t = maintenant()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }; };
  const jourOuvert = (b, d) => (JOURS[b] || []).includes(new Date(d + 'T12:00:00Z').getUTCDay()) && !ferme(reglages(), b, d);
  const memo = new Map(), duMois = m => { let k = 0; try { k = fs.statSync(F(m)).mtimeMs; } catch { return []; } const c = memo.get(m); if (c?.k === k) return c.l; const l = lire(F(m), []); memo.set(m, { k, l }); return l; }; /* read again only when the file changed */
  const trouver = (d, b, a, m) => duMois(d.slice(0, 7)).filter(x => x.date === d && x.boutique === b && x.app === a && x.moment === m).at(-1);
  const recule = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
  /* weekly stock check (owner, 20 Dec 2026): every ingredient the shop holds, kitchen app, from the first opening day of the week until done */
  const debutSemaine = (b, d) => { const l = recule(d, (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7); for (let n = 0; n < 7; n++) { const x = recule(l, -n); if (jourOuvert(b, x)) return x; } return ''; };
  const faitSemaine = (b, d) => { const s = debutSemaine(b, d); if (!s) return null; for (let n = 0; n < 7; n++) { const x = recule(s, -n); if (x > d) break; const r = trouver(x, b, 'cuisine', 'semaine'); if (r) return r; } return null; };
  const points = (a, m, b) => m !== 'semaine' ? plate(a, m) : [{ id: 'froid', groupe: 'Rangement', t: 'Frigos, congélateurs et réserve rangés : le plus ancien devant' }, { id: 'sol', groupe: 'Rangement', t: 'Rien au sol, tout est fermé et étiqueté' }, ...ingredients(b).filter(i => i.stock > 0).map(i => ({ id: 'i-' + i.id, groupe: 'Ingrédients : date et aspect', t: i.nom, info: `En stock : ${String(Math.round(i.stock * 100) / 100).replace('.', ',')} ${i.unite}`.trim() }))];
  const bornes = (b, d) => { const H = heuresLe(HEURES, b, d); return [min(H[0][0]), min(H.at(-1)[1])]; };

  /** What the app must show now: { moment: ouverture|fermeture|'' , plein, ferme, reste, faits, total } ; light, sent with every refresh of the app.
      faits / total feed the always-visible routines button and its badge (owner, 21 Dec 2026) */
  function ou(a, b) { const r = ou0(a, b); if (!r?.date) return r;
    return { ...r, faits: { ouverture: !!trouver(r.date, b, a, 'ouverture'), fermeture: !!trouver(r.date, b, a, 'fermeture') }, total: { ouverture: plate(a, 'ouverture').length, fermeture: plate(a, 'fermeture').length } }; }
  function ou0(a, b) {
    if (!NOM[a] || !Object.hasOwn(BOUTIQUES, b || '')) return null; const { date, heure } = ici(), h = min(heure); if (!jourOuvert(b, date)) return { date, moment: '' };
    const [o, f] = bornes(b, date); if (trouver(date, b, a, 'fermeture')) return { date, moment: '', ferme: true };
    if (h >= o - AVANT && h < f - BANDEAU && !trouver(date, b, a, 'ouverture')) return { date, moment: 'ouverture', plein: true };
    const deb = debutSemaine(b, date); return h >= f - BANDEAU ? { date, moment: 'fermeture', plein: h >= f, reste: Math.max(0, f - h) } : { date, moment: '', ...(a === 'cuisine' && h >= o - AVANT && deb && date >= deb && !faitSemaine(b, date) ? { semaine: true } : {}) };
  }
  function liste(a, b, m) {
    if (!NOM[a] || !MOMENT[m] || m === 'semaine' && a !== 'cuisine') throw new Err(400, 'Liste inconnue.'); const { date } = ici(), E = SANTE?.etat().elements || []; let hier = '';
    if (m === 'ouverture') for (let n = 1; n < 8; n++) { const d = recule(date, n); if (!jourOuvert(b, d)) continue; if (trouver(d, b, a, 'ouverture') && !trouver(d, b, a, 'fermeture')) hier = d; break; }
    return { app: a, boutique: b, nom: BOUTIQUES[b].nom, moment: m, date, hier, equipe: equipe(b), points: points(a, m, b).map(({ sante, ...p }) => { const x = sante && E.find(e => e.id === sante)?.boutiques?.find(y => y.id === b); return x ? { ...p, direct: { niveau: x.niveau, texte: x.texte } } : p; }) };
  }
  const mail = (sujet, lignes) => { const a = reglages().alerteMail; if (a && envoyer) Promise.resolve(envoyer(a, sujet, lignes.join('\n'))).catch(e => console.error('contrôle, e-mail', e.message)); };
  /** q = { app, moment, nom, points: { id: { ok, v, note } }, force, raison } ; compte = the signed-in account, already checked */
  function enregistrer(q, b, compte) {
    const a = q.app, m = q.moment; if (!NOM[a] || !MOMENT[m] || m === 'semaine' && a !== 'cuisine' || !Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Liste inconnue.');
    const net = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n), nom = net(q.nom, 40); if (nom.length < 2) throw new Err(400, 'Indiquez votre nom.');
    const { date, heure } = ici(), deja = q.essai ? null : m === 'semaine' ? faitSemaine(b, date) : trouver(date, b, a, m), PT = points(a, m, b); if (deja) return { ...deja, deja: true };
    const force = q.force === true, raison = net(q.raison, 300); if (force && raison.length < 2) throw new Err(400, 'Indiquez la raison, en 2 lettres au moins.');
    const reponses = {}, ecarts = [];
    for (const p of PT) {
      const x = q.points?.[p.id] || {}, note = net(x.note, 300), h = /^([01]\d|2[0-3]):[0-5]\d$/.test(x.h || '') ? x.h : ''; let v = null, bon = x.ok === true; /* h = when the box was ticked on the tablet (owner, 21 Dec 2026) */
      if (p.temp && bon) { v = typeof x.v === 'number' ? x.v : parseFloat(String(x.v ?? '').replace(',', '.').replace('−', '-')); if (!Number.isFinite(v) || v < -60 || v > 90) { if (!force) throw new Err(400, `Indiquez la température : ${p.t}.`); v = null; } else if (v < p.temp[0] || v > p.temp[1]) bon = false; }
      if (x.ok !== true && x.ok !== false) { if (!force) throw new Err(400, `Il manque une réponse : ${p.t}.`); reponses[p.id] = { ok: null }; continue; }
      if (!bon && !note && !force) throw new Err(400, `Dites ce que vous avez fait : ${p.t}.`);
      reponses[p.id] = { ok: bon, ...(v === null ? {} : { v }), ...(note ? { note } : {}), ...(h ? { h } : {}) }; if (!bon) ecarts.push(`${p.t}${v === null ? '' : ` : ${String(v).replace('.', ',')} °C`}${note ? ` (${note})` : ''}`);
    }
    const r = { date, heure, boutique: b, app: a, moment: m, nom, compte: compte?.nom || '', points: reponses, ...(m === 'semaine' ? { noms: Object.fromEntries(PT.map(p => [p.id, p.t])) } : {}), ...(force ? { force: true, raison } : {}) };
    if (q.essai) return { ...r, essai: true }; /* tried from the settings: nothing kept, nothing sent */
    fs.mkdirSync(DIR, { recursive: true }); ecrire(F(date.slice(0, 7)), [...duMois(date.slice(0, 7)), r]); memo.clear();
    if (force || ecarts.length) { const manque = PT.filter(p => reponses[p.id].ok === null);
      mail(`MamaBoon ${BOUTIQUES[b].nom}, ${MOMENT[m].toLowerCase()} ${NOM[a]} : ${force ? 'liste non terminée' : `${ecarts.length} point${ecarts.length > 1 ? 's' : ''} à voir`}`, [`${MOMENT[m]} ${NOM[a]}, ${BOUTIQUES[b].nom}, ${date.split('-').reverse().join('/')} à ${heure}, par ${nom}.`, '', ...(force ? [`Passé sans finir la liste. Raison : ${raison}`, ...manque.map(p => `- non vérifié : ${p.t}`), ''] : []), ...(ecarts.length ? ['Problèmes signalés :', ...ecarts.map(x => `- ${x}`)] : [])]); }
    return r;
  }
  /* a list not finished in time: one e-mail, only for an app really in use in that shop */
  let verif = 0;
  function passage(force = false) {
    const t = maintenant(); if (!reglages().alerteMail || !force && t - verif < 6e4) return; verif = t; const { date, heure } = ici(t), h = min(heure), f = path.join(DIR, 'rappels.json'); let R = null;
    for (const b of Object.keys(BOUTIQUES)) { if (!jourOuvert(b, date)) continue; const [o, fin] = bornes(b, date);
      if (h >= fin + RETARD && !faitSemaine(b, date) && (!SANTE || SANTE.enService(`cuisine:${b}`))) { R ||= lire(f, {}); const k = b + ':semaine', s = debutSemaine(b, date); if (R[k] !== s) { R[k] = s; fs.mkdirSync(DIR, { recursive: true }); ecrire(f, R); mail(`MamaBoon ${BOUTIQUES[b].nom} : contrôle du stock de la semaine pas fait`, [`Le contrôle des dates et de l’aspect du stock n’a pas été fait à ${BOUTIQUES[b].nom}. Il reste proposé dans l’appli Cuisine.`]); } }
      for (const a of Object.keys(NOM)) { const m = h >= fin + RETARD ? 'fermeture' : h >= o && h < o + 120 ? 'ouverture' : ''; if (!m || SANTE && !SANTE.enService(`${a}:${b}`) || trouver(date, b, a, m)) continue;
        R ||= lire(f, {}); const k = `${b}:${a}:${m}`; if (R[k] === date) continue; R[k] = date; fs.mkdirSync(DIR, { recursive: true }); ecrire(f, R);
        mail(`MamaBoon ${BOUTIQUES[b].nom} : liste ${m === 'ouverture' ? 'd’ouverture' : 'de fermeture'} ${NOM[a]} pas terminée`, [`Il est ${heure} et la liste ${m === 'ouverture' ? 'd’ouverture' : 'de fermeture'} de l’appli ${NOM[a]} n’est pas terminée à ${BOUTIQUES[b].nom}.`]); } }
  }
  /** Last 7 days. court = how a name is shortened for the team feed (first name and initial, no note) ; nothing = the back office, everything */
  function bilan(court = null) { const noms = !court;
    const { date, heure } = ici(), h = min(heure), J = [], T = [recule(date, 31).slice(0, 7), date.slice(0, 7)].flatMap((m, i, l) => l.indexOf(m) === i ? duMois(m) : []), debut = (a, b) => T.find(x => x.app === a && x.boutique === b)?.date || (SANTE?.enService(`${a}:${b}`) ? date : '9999'); for (let n = 0; n < 7; n++) { const d = recule(date, n);
      for (const b of Object.keys(BOUTIQUES)) { if (!jourOuvert(b, d)) continue; const [o, f] = bornes(b, d);
        for (const a of Object.keys(NOM)) for (const m of Object.keys(MOMENT)) { if (m === 'semaine' && (a !== 'cuisine' || d !== debutSemaine(b, d) && !trouver(d, b, a, m))) continue; const r = m === 'semaine' && d === debutSemaine(b, d) ? trouver(d, b, a, m) || (faitSemaine(b, date < recule(d, -6) ? date : recule(d, -6)) ? 'plus tard' : null) : trouver(d, b, a, m); if (r === 'plus tard') continue; const ligne = { date: d, boutique: BOUTIQUES[b].nom, app: NOM[a], moment: MOMENT[m] };
          if (!r) { if (n && d < debut(a, b)) continue; const attendu = n || h >= (m === 'ouverture' ? o : f + RETARD); J.push({ ...ligne, etat: attendu && d >= debut(a, b) ? 'manque' : 'avenir' }); continue; }
          const P = m === 'semaine' ? Object.entries(r.noms || {}).map(([id, t]) => ({ id, t })) : plate(a, m), pb = P.filter(p => r.points[p.id]?.ok === false).map(p => `${p.t}${noms && r.points[p.id].note ? ` : ${r.points[p.id].note}` : ''}`);
          J.push({ ...ligne, etat: r.force ? 'force' : pb.length ? 'probleme' : 'ok', heure: r.heure, problemes: pb, ...(r.force && noms ? { raison: r.raison } : {}), temp: P.filter(p => p.temp && Number.isFinite(r.points[p.id]?.v)).map(p => `${p.t} ${String(r.points[p.id].v).replace('.', ',')} °C`), nom: court ? court(r.nom) : r.nom }); } } }
    return J;
  }
  /* history and corrections (owner, 21 Dec 2026): « keep a record of all the opening and closing for each day, in the POS and kitchen app »;
     « once the list has been done by the chef or the cashier, they cannot change that. Only the admin can change that ». */
  const vueRecord = r => { const P = r.moment === 'semaine' ? Object.entries(r.noms || {}).map(([id, t]) => ({ id, groupe: 'Stock', t })) : plate(r.app, r.moment), connus = new Set(P.map(p => p.id));
    const L = [...P, ...Object.keys(r.points || {}).filter(id => !connus.has(id)).map(id => ({ id, groupe: 'Autres', t: id }))].map(p => ({ id: p.id, groupe: p.groupe, t: p.t, ...(p.temp ? { temp: p.temp } : {}), ...(r.points?.[p.id] || { ok: null }) }));
    return { date: r.date, heure: r.heure, moment: r.moment, nom: r.nom, compte: r.compte || '', ...(r.force ? { force: true, raison: r.raison || '' } : {}), points: L, faits: L.filter(p => p.ok === true).length, problemes: L.filter(p => p.ok === false).length, total: L.length, corrections: r.corrections || [] }; };
  /** Every list kept for this app and shop over the last `jours` days, newest first */
  function historique(a, b, jours = 31) {
    if (!NOM[a] || !Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Liste inconnue.'); const n = Math.max(1, Math.min(400, Math.round(+jours) || 31)), { date } = ici(), debut = recule(date, n - 1), mois = [];
    for (let d = date.slice(0, 7) + '-15'; d.slice(0, 7) >= debut.slice(0, 7); d = recule(d.slice(0, 7) + '-15', 30)) mois.push(d.slice(0, 7));
    const ordre = { ouverture: 0, semaine: 1, fermeture: 2 };
    return mois.flatMap(m => duMois(m)).filter(r => r.app === a && r.boutique === b && r.date >= debut && r.date <= date).sort((x, y) => y.date.localeCompare(x.date) || ordre[y.moment] - ordre[x.moment]).map(vueRecord);
  }
  /** q = { app, date, moment, points: { id: { ok, v, note } }, raison } ; only an admin; every change is kept in r.corrections (who, when, before, after) */
  function corriger(q, b, compte) {
    if (compte?.role !== 'admin') throw new Err(403, 'Seul un administrateur peut corriger une liste terminée.');
    const a = q.app, m = q.moment, d = String(q.date || ''); if (!NOM[a] || !MOMENT[m] || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !Object.hasOwn(BOUTIQUES, b || '')) throw new Err(400, 'Liste inconnue.');
    const net = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n), raison = net(q.raison, 300); if (raison.length < 5) throw new Err(400, 'Indiquez la raison de la correction, en 5 lettres au moins.');
    const toutes = [...duMois(d.slice(0, 7))], i = toutes.findLastIndex(x => x.date === d && x.boutique === b && x.app === a && x.moment === m); if (i < 0) throw new Err(404, 'Aucune liste enregistrée ce jour-là.');
    const r = structuredClone(toutes[i]), changes = [];
    for (const [id, x] of Object.entries(q.points || {})) { if (!Object.hasOwn(r.points || {}, id) || !x || typeof x !== 'object') continue; const avant = r.points[id], apres = { ...avant };
      if (x.ok === true || x.ok === false) apres.ok = x.ok; if ('note' in x) { const n = net(x.note, 300); if (n) apres.note = n; else delete apres.note; }
      if ('v' in x) { const v = typeof x.v === 'number' ? x.v : parseFloat(String(x.v ?? '').replace(',', '.').replace('−', '-')); if (Number.isFinite(v) && v >= -60 && v <= 90) apres.v = v; else if (x.v === '' || x.v === null) delete apres.v; }
      if (JSON.stringify(avant) !== JSON.stringify(apres)) { r.points[id] = apres; changes.push({ id, avant, apres }); } }
    if (!changes.length) throw new Err(400, 'Rien n’a changé.');
    const { date: jour, heure } = ici(); r.corrections = [...(r.corrections || []), { le: `${jour} ${heure}`, par: compte.nom, raison, changes }];
    toutes[i] = r; fs.mkdirSync(DIR, { recursive: true }); ecrire(F(d.slice(0, 7)), toutes); memo.clear();
    return vueRecord(r);
  }
  return { ou, liste, enregistrer, passage, bilan, historique, corriger };
}
