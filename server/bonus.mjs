// Member bonus (owner, 19 Dec 2026): once a member's own orders add up to an amount set in the admin, the next orders get a % off.
// Settings: s.membres.paliers = [{ seuil: cents, pct }], edited in « Inscrits ». No tier = no bonus.
// What counts: orders placed while signed in, paid (or collected), not cancelled, not test, without the delivery fee.
// The server works out the bonus; the browser only shows it.

/** The one formula for an order's total: dishes, less the member bonus, plus delivery. */
export const totalDe = o => o.lignes.reduce((t, l) => t + l.cents * l.q, 0) - (o.remise?.cents || 0) - (o.remiseGroupe?.cents || 0) + (o.frais || 0);
/** What was given back on an order, in cents: all of it, or the partial refunds noted at the counter. */
export const rembourseDe = o => o.rembourseLe ? o.total : (o.remboursements || []).reduce((t, r) => t + r.cents, 0);
export const pctTxt = p => String(p).replace('.', ',') + ' %';

export function creerBonus({ Err, toutes, reglages, sauver, offre = () => null }) {
  const paliers = (s = reglages()) => [...(s.membres?.paliers || [])].sort((a, b) => a.seuil - b.seuil);
  const compte = o => !o.test && !o.rembourseLe && o.statut !== 'annulee' && (o.payeLe || o.statut === 'retiree');
  const cumuls = () => { const n = {}; for (const o of toutes()) if (o.compte && compte(o)) n[o.compte] = (n[o.compte] || 0) + o.total - (o.frais || 0) - rembourseDe(o); return n; };
  /** Where a member stands: { pct, cumul, suivant: { pct, reste } | null }, or null when no bonus is set. */
  function etat(id, n = cumuls(), P = paliers()) {
    if (!P.length) return null; const cumul = n[id] || 0, la = P.filter(p => cumul >= p.seuil).pop(), s = P.find(p => cumul < p.seuil);
    return { pct: la ? la.pct : 0, cumul, suivant: s ? { pct: s.pct, reste: s.seuil - cumul } : null };
  }
  /** What a member sees: the bonus, or a personal offer (birthday, win-back: campagnes.mjs) when it is worth more. */
  function pour(id) { const e = etat(id), f = offre(id); return f && f.pct > (e?.pct || 0) ? { cumul: cumuls()[id] || 0, suivant: null, ...(e || {}), pct: f.pct, offre: { nom: f.nom, nomEn: f.nomEn, fin: f.fin } } : e; }
  /** The bonus on a basket (cents, without delivery): { pct, cents } or null. offre = the personal offer it uses up; a group basket (groupe) never takes one, it can stay open for days. */
  function remise(client, sousTotal, groupe = false) { if (!client) return null; const n = etat(client.id)?.pct || 0, f = groupe ? null : offre(client.id), o = f && f.pct > n ? f : null, pct = o ? o.pct : n, c = pct ? Math.floor(sousTotal * pct / 100 + 1e-9) : 0; return c ? { pct, cents: c, ...(o ? { offre: o.id } : {}) } : null; }
  const vue = () => paliers().map(p => ({ seuil: p.seuil / 100, pct: p.pct }));
  function regler(l) {
    if (!Array.isArray(l) || l.length > 6) throw new Err(400, 'Bonus membre : 6 paliers au maximum.');
    const nb = (v, min, max, nom) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new Err(400, `${nom} : un nombre entre ${min} et ${max}.`); return v; };
    const P = l.map(p => ({ seuil: Math.round(nb(p?.seuil, 0, 100000, 'Total commandé, en €') * 100), pct: Math.round(nb(p?.pct, 0.5, 50, 'Bonus, en %') * 10) / 10 })).sort((a, b) => a.seuil - b.seuil);
    P.forEach((p, i) => { if (i && p.seuil === P[i - 1].seuil) throw new Err(400, 'Deux paliers ont le même total commandé.'); if (i && p.pct <= P[i - 1].pct) throw new Err(400, 'Un palier plus haut doit donner un bonus plus grand.'); });
    sauver(x => { x.membres = { ...(x.membres || {}), paliers: P }; }); return vue();
  }
  return { etat, pour, remise, cumuls, paliers, vue, regler };
}
