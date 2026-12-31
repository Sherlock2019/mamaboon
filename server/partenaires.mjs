/* Partner API (owner's spec, 31 Dec 2026: « Integration · APIs connecting external services »). Public documentation: gourmet/api-partenaires.html.
   A partner has a key made in the admin (only its fingerprint is kept) and sends an order with ITS OWN identifier: the same identifier always gives
   back the same order, so a timeout can be sent again without a second sale, reservation or ticket. The partner's dish and option codes are
   translated with the table of the key; an unknown code is refused, never dropped. The order status goes to the partner's address, signed, again and
   again until it is received. A status that comes late never moves an order back. Everything is written in a log the admin can read. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
export const RANGS = { recue: 1, preparation: 2, prete: 3, remise: 4, annulee: 5 };
const ESSAIS = [0, 10, 30, 120, 600, 1800, 3600, 7200, 21600] /* seconds between two tries */, GARDE = 600;
export const statutDe = o => o.statut === 'annulee' ? 'annulee' : o.statut === 'retiree' ? 'remise' : o.suivi?.cuisine === 'prete' || o.statut === 'prete' ? 'prete' : ['preparation', 'acceptee'].includes(o.suivi?.cuisine) ? 'preparation' : 'recue';
export function creerPartenaires({ Err, DATA, ecrire, BOUTIQUES, toutes, lireCmd, ecrireCmd, journal, commander, menu, jourOuvert, texte, envoyerHttp = fetch, essai = false, maintenant = () => Date.now() }) {
  const F = path.join(DATA, 'partenaires.json'), J = path.join(DATA, 'partenaires-journal.jsonl'), lire = () => { try { return { cles: [], file: [], ...JSON.parse(fs.readFileSync(F, 'utf8')) }; } catch (e) { if (e.code === 'ENOENT') return { cles: [], file: [] }; throw e; } };
  const empreinte = x => crypto.createHash('sha256').update(String(x)).digest('hex'), iso = () => new Date(maintenant()).toISOString();
  const lignesJ = () => { try { return fs.readFileSync(J, 'utf8').split('\n').filter(Boolean).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean); } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
  /** what happened, never a customer's name nor a key */
  const tracer = (cle, quoi, ref = '', ok = true, detail = '') => { try { const n = JSON.stringify({ le: iso(), partenaire: cle?.nom || '', cle: cle?.id || '', quoi, ref, ok, ...(detail ? { detail: String(detail).slice(0, 200) } : {}) }) + '\n'; fs.appendFileSync(J, n, { mode: 0o600 }); if (fs.statSync(J).size > 4e5) fs.writeFileSync(J, lignesJ().slice(-GARDE).map(x => JSON.stringify(x)).join('\n') + '\n', { mode: 0o600 }); } catch (e) { console.error('partenaires', e.message); } };
  const quiEst = auth => { const m = /^Bearer (mbp_[A-Za-z0-9_-]{30,80})$/.exec(auth || ''), h = m && empreinte(m[1]), c = h && lire().cles.find(x => x.actif && x.hash.length === h.length && crypto.timingSafeEqual(Buffer.from(x.hash), Buffer.from(h))); if (!c) throw new Err(401, 'Clé inconnue ou désactivée.'); return c; };
  const celle = (c, ref) => toutes().find(o => o.partenaire?.cle === c.id && o.partenaire.ref === ref);
  const vue = o => ({ idExterne: o.partenaire.ref, commande: o.id, numero: o.num || '', boutique: o.boutique, statut: statutDe(o), date: o.date, heure: o.heure, total: o.total, lignes: o.lignes.map(l => ({ id: l.id, nom: l.nom, quantite: l.q, prix: l.cents })), majLe: o.partenaire.majLe || o.creeLe });

  function creer(c, b) {
    const ref = String(b.idExterne || ''); if (!/^[\w.:-]{1,64}$/.test(ref)) throw new Err(400, 'idExterne : 1 à 64 lettres, chiffres, points ou tirets.'); const L = Array.isArray(b.lignes) ? b.lignes : []; if (!L.length || L.length > 60) throw new Err(400, 'lignes : au moins un plat.');
    const corps = empreinte(JSON.stringify([b.boutique, b.date || '', b.heure || '', b.total ?? null, L.map(l => [l?.ref, l?.quantite, l?.options || []])])), deja = celle(c, ref);
    if (deja) { if (deja.partenaire.corps !== corps) { tracer(c, 'commande', ref, false, 'Même identifiant, contenu différent'); throw new Err(409, 'Cet idExterne existe déjà avec un autre contenu.'); } tracer(c, 'commande renvoyée', ref, true, 'Déjà reçue : aucune nouvelle vente'); return { ...vue(deja), deja: true }; }
    if (!c.boutiques.includes(b.boutique)) throw new Err(403, 'Cette clé n’est pas ouverte pour cette boutique.'); const items = {}, options = [];
    for (const l of L) { const code = String(l?.ref ?? ''), id = Object.hasOwn(c.plats, code) ? c.plats[code] : code; if (!Number.isInteger(l.quantite) || l.quantite < 1 || l.quantite > 99) throw new Err(400, `Quantité incorrecte pour ${code.slice(0, 40)}.`); if (!menu(b.boutique).some(p => p.id === id)) throw new Err(422, `Plat inconnu ou plus en vente : ${code.slice(0, 40)}.`); items[id] = (items[id] || 0) + l.quantite;
      const O = (Array.isArray(l.options) ? l.options : []).map(x => { if (!Object.hasOwn(c.options, String(x))) throw new Err(422, `Option inconnue : ${String(x).slice(0, 40)}. Ajoutez-la à la table de la clé.`); return c.options[String(x)]; }); if (O.length) options.push(`${l.quantite} × ${menu(b.boutique).find(p => p.id === id).nom} : ${O.join(', ')}`); }
    const ici = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(maintenant())).map(x => [x.type, x.value])), auj = `${ici.year}-${ici.month}-${ici.day}`, date = b.date || auj, heure = b.heure || `${ici.hour}:${ici.minute}`;
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(Date.parse(date)) || date < auj || !/^([01]\d|2[0-3]):[0-5]\d$/.test(heure)) throw new Err(400, 'date ou heure incorrecte.'); if (!jourOuvert(b.boutique, date)) throw new Err(409, 'La boutique est fermée ce jour-là.');
    const o = commander({ boutique: b.boutique, items, date, heure, methode: 'partenaire', payeLe: iso(), attendu: b.total, client: { nom: texte(b.client?.nom, 80, 'client.nom', false) || c.nom, tel: texte(b.client?.tel, 25, 'client.tel', false), email: '' }, frais: 0, note: [...options, texte(b.note, 300, 'note', false)].filter(Boolean).join(' · '), source: 'partenaire', plus: { encaisse: 'partenaire', partenaire: { cle: c.id, nom: c.nom, ref, corps, statut: 'recue', majLe: iso() } }, mot: `Commande reçue de ${c.nom}, payée chez lui` });
    tracer(c, 'commande', ref, true, o.id); return vue(o);
  }
  /** The partner tells what happened on its side: cancelled before cooking, or taken by the courier. */
  function statuer(c, ref, b) {
    const o = celle(c, ref); if (!o) throw new Err(404, 'Commande inconnue.'); if (!Object.hasOwn(RANGS, String(b.statut))) throw new Err(400, `statut : ${Object.keys(RANGS).join(', ')}.`); const la = statutDe(o);
    if (RANGS[b.statut] <= RANGS[la] || la === 'remise') { tracer(c, 'statut ignoré', ref, true, `${b.statut} reçu, la commande est déjà « ${la} »`); return { ...vue(o), ignore: true }; }
    if (b.statut === 'annulee') { if (la !== 'recue') { tracer(c, 'annulation refusée', ref, false, `déjà « ${la} »`); throw new Err(409, 'La cuisine a commencé : appelez la boutique.'); } o.statut = 'annulee'; o.annulation = { le: iso(), par: c.nom, raison: 'client', message: '', prevenir: false }; }
    else if (b.statut === 'remise') { if (la !== 'prete') throw new Err(409, 'La commande n’est pas encore prête.'); o.statut = 'retiree'; o.suivi.cuisine = 'remise'; }
    else throw new Err(403, 'Seule la cuisine peut changer ce statut.');
    journal(o, `${c.nom} : ${b.statut === 'annulee' ? 'annulée chez le partenaire' : 'remise au livreur'}`); ecrireCmd(o); tracer(c, 'statut reçu', ref, true, b.statut); return vue(lireCmd(o.id));
  }
  /** Called after each save of an order: a new status goes in the queue, once. */
  function suivre(o) { if (!o.partenaire) return; const st = statutDe(o); if (st === o.partenaire.statut || RANGS[st] < RANGS[o.partenaire.statut]) return; const n = lireCmd(o.id); n.partenaire.statut = st; n.partenaire.majLe = iso(); ecrire(path.join(DATA, 'orders', o.id + '.json'), n); o.partenaire = n.partenaire; const d = lire(), c = d.cles.find(x => x.id === o.partenaire.cle); if (!c?.webhook) return; d.file.push({ id: crypto.randomBytes(8).toString('hex'), cle: c.id, corps: vue(n), rang: RANGS[st], essais: 0, apres: maintenant() }); ecrire(F, d); setTimeout(() => { envoyer().catch(e => console.error('partenaires', e.message)); }, 20).unref?.(); }
  let occupe = false;
  async function envoyer() {
    if (occupe) return; occupe = true; try { for (const x of lire().file.filter(y => y.apres <= maintenant())) { const c = lire().cles.find(y => y.id === x.cle); let ok = false, mot = '';
      if (!c?.actif || !c.webhook) { mot = 'Clé désactivée'; } else { try { const corps = JSON.stringify({ evenement: x.id, ...x.corps }), t = String(Math.floor(maintenant() / 1000)), r = await envoyerHttp(c.webhook, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/json', 'x-mamaboon-evenement': x.id, 'x-mamaboon-signature': `t=${t},v1=${crypto.createHmac('sha256', c.secret).update(t + '.' + corps).digest('hex')}` }, body: corps }); ok = r.status >= 200 && r.status < 300; mot = 'Réponse ' + r.status; } catch (e) { mot = e.name === 'TimeoutError' ? 'Pas de réponse en 8 secondes' : 'Adresse injoignable'; } }
      const d = lire(), y = d.file.find(z => z.id === x.id); if (!y) continue; y.essais++; const fini = ok || !c?.actif || !c?.webhook || y.essais >= ESSAIS.length; if (fini) d.file = d.file.filter(z => z.id !== x.id); else { y.apres = maintenant() + ESSAIS[y.essais] * 1000; y.mot = mot; } ecrire(F, d); tracer(c, ok ? 'statut envoyé' : fini ? 'statut abandonné' : 'nouvel essai prévu', x.corps.idExterne, ok, `${x.corps.statut} · essai ${y.essais} · ${mot}`); } } finally { occupe = false; }
  }

  /* ── admin ── */
  const table = (t, nom, ok) => { const o = {}; for (const [k, v] of Object.entries(t && typeof t === 'object' && !Array.isArray(t) ? t : {})) { const a = String(k).trim(), z = String(v).trim(); if (!a || a.length > 64 || !z || z.length > 80 || ['__proto__', 'constructor', 'prototype'].includes(a)) throw new Err(400, `${nom} : ligne incorrecte.`); if (!ok(z)) throw new Err(400, `${nom} : « ${z} » n’existe pas.`); o[a] = z; } if (Object.keys(o).length > 500) throw new Err(400, `${nom} : 500 lignes au plus.`); return o; };
  function agir(b) {
    const d = lire(); if (b.action === 'creer') { if (d.cles.length >= 50) throw new Err(400, 'Au plus 50 clés.'); const cle = 'mbp_' + crypto.randomBytes(32).toString('base64url'), secret = crypto.randomBytes(24).toString('base64url'), n = { id: 'P' + crypto.randomBytes(5).toString('hex'), hash: empreinte(cle), fin: cle.slice(-4), secret, creeLe: iso(), actif: true, ...lireReglage(b) }; d.cles.push(n); ecrire(F, d); tracer(n, 'clé créée'); return { ...etat(), nouvelle: { id: n.id, cle, secret } }; }
    const c = d.cles.find(x => x.id === b.id); if (!c) throw new Err(404, 'Clé inconnue.'); if (b.action === 'regler') Object.assign(c, lireReglage(b)); else if (b.action === 'actif') { c.actif = b.actif === true; } else throw new Err(400, 'Action inconnue.'); ecrire(F, d); tracer(c, b.action === 'actif' ? c.actif ? 'clé réactivée' : 'clé désactivée' : 'réglages changés'); return etat();
  }
  function lireReglage(b) { const boutiques = [...new Set(Array.isArray(b.boutiques) ? b.boutiques : [])].filter(x => Object.hasOwn(BOUTIQUES, x)); if (!boutiques.length) throw new Err(400, 'Choisissez au moins une boutique.'); const w = String(b.webhook || '').trim(); if (w) { let u; try { u = new URL(w); } catch { throw new Err(400, 'Adresse de retour incorrecte.'); } if (!(u.protocol === 'https:' || essai && u.hostname === '127.0.0.1') || u.username || u.password || w.length > 300) throw new Err(400, 'Adresse de retour : https obligatoire.'); if (!essai && (/^(localhost|.*\.local|.*\.internal|\[.*\])$/i.test(u.hostname) || /^(0|10|127|169\.254|172\.(1[6-9]|2\d|3[01])|192\.168)\./.test(u.hostname))) throw new Err(400, 'Adresse de retour : une adresse publique est obligatoire.'); }
    const P = new Set(boutiques.flatMap(x => menu(x).map(p => p.id))); return { nom: texte(b.nom, 60, 'Nom du partenaire'), boutiques, webhook: w, plats: table(b.plats, 'Codes des plats', x => P.has(x)), options: table(b.options, 'Codes des options', () => true) }; }
  const etat = () => { const d = lire(); return { cles: d.cles.map(({ hash, secret, ...c }) => c), attente: d.file.map(x => ({ cle: x.cle, ref: x.corps.idExterne, statut: x.corps.statut, essais: x.essais, apres: new Date(x.apres).toISOString(), mot: x.mot || '' })), journal: lignesJ().slice(-100).reverse(), boutiques: Object.fromEntries(Object.entries(BOUTIQUES).map(([k, x]) => [k, x.nom])) }; };
  /** null = not one of ours */
  function route(m, p, auth, lireCorps, q) {
    if (!p.startsWith('/api/partenaire/v1/')) return null; const c = quiEst(auth), x = p.slice(19), r = /^commandes\/([\w.:-]{1,64})(\/statut)?$/.exec(x);
    return (async () => { try {
      if (m === 'GET' && x === 'menu') { const b = q.get('boutique') || c.boutiques[0]; if (!c.boutiques.includes(b)) throw new Err(403, 'Cette clé n’est pas ouverte pour cette boutique.'); return [200, { boutique: b, plats: menu(b) }]; }
      if (m === 'POST' && x === 'commandes') { const b = await lireCorps(), o = creer(c, b && typeof b === 'object' ? b : {}); return [o.deja ? 200 : 201, o]; }
      if (r && m === 'GET' && !r[2]) { const o = celle(c, r[1]); if (!o) throw new Err(404, 'Commande inconnue.'); return [200, vue(o)]; }
      if (r && m === 'POST' && r[2]) return [200, statuer(c, r[1], await lireCorps() || {})];
      throw new Err(404, 'Adresse inconnue. Voir la documentation.');
    } catch (e) { if (e instanceof Err && m === 'POST' && ![409].includes(e.status)) tracer(c, 'demande refusée', r?.[1] || '', false, `${e.status} ${e.message}`); throw e; } })();
  }
  return { route, suivre, envoyer, agir, etat, quiEst };
}
