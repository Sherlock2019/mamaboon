// Fixed daily routines (owner, 20 Dec 2026: « deterministic, like a daily routine or cron job »): end-of-day sales e-mail per shop, weekly breakdown
// report, and the list of every routine with its last result. Rules only, no AI. Runs when the server receives a request; a cron job on the
// server asks for one every minute, so it also runs with no app open.
import fs from 'node:fs';
import path from 'node:path';
import { ferme, heuresLe } from './enseigne.mjs';

const MOY = { carte: 'Carte', especes: 'Espèces', ticket: 'Ticket Restaurant', ligne: 'Carte en ligne', qr: 'Paiement QR', facture: 'Sur facture', autre: 'Autre' }, CANAL = { site: 'Site', borne: 'Borne', caisse: 'Comptoir' }, APRES = 60;
const min = h => +h.slice(0, 2) * 60 + +h.slice(3), H = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const euro = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export function creerQuotidien({ DATA, ecrire, BOUTIQUES, JOURS, HEURES, reglages, toutes, SANTE, ROUTINES, envoyer, maintenant = () => Date.now() }) {
  const F = path.join(DATA, 'quotidien.json'), lire = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return {}; throw e; } };
  const ici = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` }; };
  const jourSem = d => new Date(d + 'T12:00:00Z').getUTCDay(), fr = d => d.split('-').reverse().join('/'), ouvert = (b, d) => (JOURS[b] || []).includes(jourSem(d)) && !ferme(reglages(), b, d);
  const noter = (id, ok, texte) => { const d = lire(); (d.routines ||= {})[id] = { le: new Date(maintenant()).toISOString(), ok, texte }; ecrire(F, d); };

  /** Sales of one day and shop, from the orders themselves: money received that day, by channel, means of payment and dish */
  function ventes(date, b, L = toutes()) {
    const r = { date, boutique: b, nom: BOUTIQUES[b].nom, nb: 0, total: 0, rembourse: 0, canaux: {}, moyens: {}, plats: {}, commandes: [], aEncaisser: { nb: 0, total: 0 }, annulees: 0, remises: { membre: 0, caisse: 0, groupe: 0, promo: 0 }, remboursements: [] }, partsDe = o => Array.isArray(o.paiements) && o.paiements.length ? o.paiements : [{ moyen: o.encaisse || (o.methode === 'facture' ? 'facture' : o.methode === 'boutique' ? 'autre' : 'ligne'), cents: o.total }], le = x => x ? ici(Date.parse(x)).date : '';
    for (const o of L) { if (o.test || o.boutique !== b) continue;
      if (o.statut === 'annulee' && le(o.annulation?.le || o.creeLe) === date) r.annulees++;
      const parts0 = partsDe(o); for (const x of o.remboursements?.length ? o.remboursements : o.rembourseLe ? [{ le: o.rembourseLe, cents: o.total, moyen: o.rembourseMoyen || (parts0.length === 1 ? parts0[0].moyen : ''), par: o.remboursePar || '' }] : []) if (le(x.le) === date) { r.rembourse += x.cents; r.remboursements.push({ num: o.num || o.id, total: x.cents, moyen: x.moyen, par: x.par, ...(x.motif ? { motif: x.motif, valide: x.valide } : {}) }); }
      const canal = o.pos ? 'caisse' : o.source === 'kiosque' ? 'borne' : 'site';
      if (!o.payeLe) { if (o.statut !== 'annulee' && o.statut !== 'attente' && le(o.creeLe) === date) { r.aEncaisser.nb++; r.aEncaisser.total += o.total; } continue; }
      if (le(o.payeLe) !== date || o.statut === 'annulee' && !o.rembourseLe && o.methode === 'boutique' && o.encaisse !== 'qr' /* that money is still at PayGreen until it is refunded */) continue;
      r.nb++; r.total += o.total; const c = r.canaux[canal] ||= { nb: 0, total: 0 }; c.nb++; c.total += o.total;
      const parts = partsDe(o); r.remises[o.remise?.points ? 'membre' : o.remise?.caisse ? 'caisse' : 'membre'] += o.remise?.cents || 0; r.remises.groupe += o.remiseGroupe?.cents || 0; for (const l of o.lignes || []) if (l.promo?.ref > l.cents) r.remises.promo += (l.promo.ref - l.cents) * l.q;
      for (const p of parts) { const k = MOY[p.moyen] ? p.moyen : 'autre'; r.moyens[k] = (r.moyens[k] || 0) + p.cents; }
      for (const l of o.lignes || []) { const p = r.plats[l.nom] ||= { q: 0, total: 0 }; p.q += l.q; p.total += Math.round(l.cents * l.q * (1 - (l.promo ? 0 : o.remise?.pct || 0) / 100) * (o.remiseGroupe ? 1 - o.remiseGroupe.cents / (o.total - (o.frais || 0) + o.remiseGroupe.cents) : 1)); }
      r.commandes.push({ heure: ici(Date.parse(o.payeLe)).heure, num: o.num || o.id, canal: CANAL[canal], total: o.total, moyen: parts.map(p => MOY[p.moyen] || MOY.autre).join(' + ') }); }
    r.plats = Object.entries(r.plats).map(([nom, x]) => ({ nom, ...x })).sort((x, y) => y.q - x.q || y.total - x.total); r.canaux = Object.entries(r.canaux).map(([k, x]) => ({ nom: CANAL[k], ...x })); r.moyens = Object.entries(r.moyens).map(([k, total]) => ({ nom: MOY[k], total })); r.commandes.sort((x, y) => x.heure.localeCompare(y.heure)); return r;
  }
  /** One line per day and shop for a month: the accounting page */
  const mois = m => { const L = toutes(), J = ici(maintenant()).date, out = []; for (let j = 1; j <= 31; j++) { const d = `${m}-${String(j).padStart(2, '0')}`; if (d > J || Number.isNaN(Date.parse(d)) || new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) !== d) continue; for (const b of Object.keys(BOUTIQUES)) { const { commandes, plats, ...v } = ventes(d, b, L); if (v.nb || v.aEncaisser.nb || v.rembourse) out.push(v); } } return out.reverse(); };

  const tab = (titre, tetes, lignes) => !lignes.length ? '' : `<h2 style="font:bold 17px Arial,sans-serif;color:#12381f;margin:20px 0 6px">${titre}</h2><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font:14px/1.4 Arial,sans-serif;color:#1c2a20"><tr>${tetes.map((t, i) => `<th style="text-align:${i ? 'right' : 'left'};padding:7px 8px;background:#eef5ea;border-bottom:2px solid #1f5a30">${t}</th>`).join('')}</tr>${lignes.map(l => `<tr>${l.map((x, i) => `<td style="text-align:${i ? 'right' : 'left'};padding:7px 8px;border-bottom:1px solid #d9dfc9">${H(x)}</td>`).join('')}</tr>`).join('')}</table>`;
  const page = (titre, corps) => `<!doctype html><html lang="fr"><body style="margin:0;background:#ffffff"><div style="max-width:640px;margin:0 auto;padding:16px;font:15px/1.5 Arial,sans-serif;color:#1c2a20"><h1 style="font:bold 22px/1.3 Arial,sans-serif;color:#12381f;margin:0 0 8px">${H(titre)}</h1>${corps}</div></body></html>`;
  function mailVentes(v, essai = false) {
    const sujet = `${essai ? '[ESSAI] ' : ''}MamaBoon ${v.nom}, ventes du ${fr(v.date)} : ${euro(v.total)}`, moy = v.nb ? euro(Math.round(v.total / v.nb)) : euro(0);
    const infos = [`${v.nb} commande${v.nb > 1 ? 's' : ''} payée${v.nb > 1 ? 's' : ''}, ticket moyen ${moy}.`, ...(v.aEncaisser.nb ? [`Pas encore payées : ${v.aEncaisser.nb}, pour ${euro(v.aEncaisser.total)}.`] : []), ...(v.annulees ? [`Annulées : ${v.annulees}.`] : []), ...(v.rembourse ? [`Remboursé : ${euro(v.rembourse)}.`] : [])];
    const corps = [`Total encaissé : ${euro(v.total)}`, ...infos, '', ...(v.canaux.length ? ['PAR CANAL', ...v.canaux.map(x => `- ${x.nom} : ${x.nb}, ${euro(x.total)}`), '', 'PAR PAIEMENT', ...v.moyens.map(x => `- ${x.nom} : ${euro(x.total)}`), '', 'PLATS VENDUS', ...v.plats.map(x => `- ${x.q} × ${x.nom} : ${euro(x.total)}`), '', 'COMMANDES', ...v.commandes.map(x => `- ${x.heure} ${x.num}, ${x.canal}, ${x.moyen} : ${euro(x.total)}`)] : ['Aucune vente enregistrée.']), '', 'Ces chiffres viennent des commandes de MamaBoon (site, borne, comptoir). Le détail est dans le back office, Comptabilité.'].join('\n');
    const html = page(`${v.nom}, ventes du ${fr(v.date)}`, `<p style="font:bold 30px Arial,sans-serif;color:#1f5a30;margin:0">${euro(v.total)}</p><p style="margin:4px 0 0">${infos.map(H).join('<br>')}</p>${tab('Par canal', ['Canal', 'Commandes', 'Total'], v.canaux.map(x => [x.nom, x.nb, euro(x.total)]))}${tab('Par paiement', ['Paiement', 'Total'], v.moyens.map(x => [x.nom, euro(x.total)]))}${tab('Plats vendus', ['Plat', 'Quantité', 'Total'], v.plats.map(x => [x.nom, x.q, euro(x.total)]))}${tab('Commandes', ['Heure', 'Numéro', 'Canal', 'Paiement', 'Total'], v.commandes.map(x => [x.heure, x.num, x.canal, x.moyen, euro(x.total)]))}<p style="font-size:13px;color:#3d4840">Ces chiffres viennent des commandes de MamaBoon (site, borne, comptoir). Le détail est dans le back office, Comptabilité.</p>`);
    return { sujet, corps, html };
  }
  /** Breakdowns of the last 7 days, kept by the health watch */
  function mailSemaine(date) {
    const t = maintenant(), I = SANTE.incidents(t - 7 * 864e5), G = {}; for (const x of I) { const g = G[x.k] ||= { n: 0, ms: 0 }; g.n++; g.ms += (x.a || t) - x.de; } const L = Object.entries(G).sort((x, y) => y[1].ms - x[1].ms), d = ms => ms < 36e5 ? `${Math.max(1, Math.round(ms / 6e4))} min` : `${Math.floor(ms / 36e5)} h ${String(Math.round(ms % 36e5 / 6e4)).padStart(2, '0')}`;
    const sujet = `MamaBoon, semaine au ${fr(date)} : ${L.length ? `${I.length} panne${I.length > 1 ? 's' : ''}` : 'aucune panne'}`, note = 'Comptées pendant l’ouverture seulement, pour les appareils en service. Un arrêt du serveur entier ne peut pas être compté par lui-même.';
    return { sujet, corps: [L.length ? 'Pannes des 7 derniers jours :' : 'Aucune panne sur les 7 derniers jours.', ...L.map(([k, g]) => `- ${k} : ${g.n} fois, ${d(g.ms)} au total`), '', note].join('\n'), html: page(sujet, `${L.length ? tab('Pannes des 7 derniers jours', ['Appareil', 'Pannes', 'Durée totale'], L.map(([k, g]) => [k, g.n, d(g.ms)])) : '<p>Aucune panne sur les 7 derniers jours.</p>'}<p style="font-size:13px;color:#3d4840">${note}</p>`) };
  }
  let verif = 0, occupe = false;
  async function passage(force = false) {
    const t = maintenant(), a = reglages().alerteMail; if (!a || occupe || !force && t - verif < 6e4) return; verif = t; occupe = true;
    try { const { date, heure } = ici(t), h = min(heure);
      for (const b of Object.keys(BOUTIQUES)) { const fin = min(heuresLe(HEURES, b, date).at(-1)[1]) + APRES, d = lire(); if (h < fin || d.ventes?.[b] === date) continue; const v = ventes(date, b); if (!ouvert(b, date) && !v.nb) continue;
        try { const m = mailVentes(v); await envoyer(a, m.sujet, m.corps, m.html); const n = lire(); (n.ventes ||= {})[b] = date; ecrire(F, n); noter('ventes:' + b, true, `${euro(v.total)}, ${v.nb} commande(s)`); } catch (e) { console.error('ventes du jour', e.message); noter('ventes:' + b, false, 'E-mail non parti, nouvel essai dans une minute'); } }
      if (jourSem(date) === 1 && h >= 450 && lire().semaine !== date) { try { const m = mailSemaine(date); await envoyer(a, m.sujet, m.corps, m.html); const n = lire(); n.semaine = date; ecrire(F, n); noter('semaine', true, m.sujet.split(' : ')[1]); } catch (e) { console.error('bilan de la semaine', e.message); noter('semaine', false, 'E-mail non parti, nouvel essai dans une minute'); } }
    } catch (e) { console.error('quotidien', e.message); } finally { occupe = false; }
  }
  /** Every automatic routine, with its schedule and last result: back office and team page */
  function routines() {
    const d = lire().routines || {}, S = SANTE.suivi(), hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, L = [], un = (nom, quand, x) => L.push({ nom, quand, le: x?.le || null, ok: x ? x.ok !== false : null, texte: x?.texte || 'pas encore passée' });
    un('Surveillance des pannes', 'chaque minute', S.verif ? { le: new Date(S.verif).toISOString(), texte: S.niveau === 'panne' ? 'panne en cours' : 'contrôle fait' } : null);
    for (const b of Object.keys(BOUTIQUES)) { const n = BOUTIQUES[b].nom, H = heuresLe(HEURES, b, ici(maintenant()).date), o = min(H[0][0]), f = min(H.at(-1)[1]); un(`Contrôle avant ouverture, ${n}`, `${hm(o - 60)}, jours d’ouverture`, S.matin[b] ? { le: S.matin[b], texte: 'e-mail envoyé' } : null); un(`Ventes du jour, ${n}`, `${hm(f + APRES)}, jours d’ouverture`, d['ventes:' + b]); }
    un('Pannes de la semaine', 'lundi à 07:30', d.semaine); un('Certificats des adresses', 'deux fois par jour', S.certificats); un('Copie complète à Paris', 'chaque jour', S.paris); return L;
  }
  return { ventes, mois, mailVentes, mailSemaine, passage, routines };
}
