/* Opening and closing checklists of the kitchen app and the counter app (owner, 20 Dec 2026): a screen before the app. The list and its rules are on
   the server (routines.mjs). Answers typed so far stay on the tablet until « Terminé ». New orders keep ringing and are counted on top of the screen. */
window.MBR = (() => {
  const { $, esc, api, dire, lire, garder } = window.MB, APP = document.body.dataset.app, NOM = { cuisine: 'la cuisine', caisse: 'la caisse' }[APP];
  let L = null, R = {}, essai = false, rap = 0, etat = null, btq = '', nouvelles = 0, relire = () => {}, charge = false;
  const Z = document.createElement('section'); Z.id = 'rt'; Z.hidden = true; Z.setAttribute('role', 'dialog'); Z.setAttribute('aria-modal', 'true'); Z.setAttribute('data-brut', ''); document.body.append(Z);
  const B = document.createElement('div'); B.id = 'rt-b'; B.hidden = true; B.setAttribute('data-brut', ''); document.body.append(B);
  const cle = () => `rt-${L.boutique}-${L.date}-${L.moment}`, nb = v => { const s = String(v ?? '').trim().replace(',', '.').replace('−', '-'); return s && Number.isFinite(+s) ? +s : null; };
  const hors = p => p.temp && R[p.id]?.ok && nb(R[p.id].v) !== null && (nb(R[p.id].v) < p.temp[0] || nb(R[p.id].v) > p.temp[1]);
  const manque = p => { const r = R[p.id]; if (!r || r.ok === undefined) return 'réponse'; if (p.temp && r.ok && nb(r.v) === null) return 'température'; return (r.ok === false || hors(p)) && !(r.note || '').trim() ? 'note' : ''; };
  const bloquer = x => { Z.hidden = !x; const a = $('#app'); if (a) a.inert = x; document.body.style.overflow = x ? 'hidden' : ''; if (x) B.hidden = true; };
  const limites = ([a, b]) => a <= -30 ? `${String(b).replace('-', '−')} °C ou moins` : `entre ${a} et ${b} °C`;
  const ligne = p => { const r = R[p.id] || {}, pb = r.ok === false || hors(p); return `<li class="rt-l${r.ok === undefined ? '' : pb ? ' pb' : ' bon'}" data-id="${p.id}"><div class="rt-q"><span><b>${esc(p.t)}</b>${p.temp ? `<small>${limites(p.temp)}</small>` : ''}${p.info ? `<small>${esc(p.info)}</small>` : ''}${p.direct ? `<small class="d-${p.direct.niveau}">En direct : ${esc(p.direct.texte)}</small>` : ''}</span>
      ${p.temp ? `<span class="rt-t">${p.temp[0] <= -30 ? '<button type="button" class="b contour" data-signe aria-label="Changer le signe">+/−</button>' : ''}<input inputmode="decimal" data-v value="${esc(r.v ?? '')}" maxlength="6" aria-label="Température, ${esc(p.t)}" placeholder="°C"></span>` : `<button type="button" class="rt-c" data-ok aria-pressed="${r.ok === true}" aria-label="Fait : ${esc(p.t)}"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500 10 17.500 19.500 7"/></svg></button>`}
      <button type="button" class="b contour rt-p" data-pb aria-pressed="${r.ok === false}">Problème</button></div><label class="rt-n" ${pb ? '' : 'hidden'}>Qu’avez-vous fait ?<input data-n maxlength="300" value="${esc(r.note || '')}"></label></li>`; };
  function compte() { const n = L.points.filter(p => !manque(p)).length, t = L.points.length; $('#rt-n').textContent = `${n} sur ${t}`; $('#rt-j').style.width = n / t * 100 + '%'; $('#rt-ok').disabled = n < t; const c = $('#rt-cmd'); c.hidden = !nouvelles; c.textContent = nouvelles > 1 ? `${nouvelles} nouvelles commandes attendent` : 'Une nouvelle commande attend'; }
  function dessiner() {
    const sem = L.moment === 'semaine', o = L.moment === 'ouverture', G = [...new Set(L.points.map(p => p.groupe))];
    Z.setAttribute('aria-label', sem ? 'Stock de la semaine' : o ? 'Liste d’ouverture' : 'Liste de fermeture');
    Z.innerHTML = `<header><div><h1>${essai ? 'Essai : ' : ''}${sem ? 'Stock de la semaine' : `${o ? 'Ouverture' : 'Fermeture'} de ${NOM}`}</h1><p>${esc(L.nom)}, ${new Date(L.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><b id="rt-n"></b><i><u id="rt-j"></u></i></header>
      <main><p class="rt-cmd" id="rt-cmd" role="status" hidden></p>${L.hier ? `<p class="rt-h">La liste de fermeture du ${L.hier.split('-').reverse().join('/')} n’a pas été terminée. Regardez bien le gaz, les frigos et les portes.</p>` : ''}
      ${G.map(g => `<h2>${esc(g)}</h2><ul>${L.points.filter(p => p.groupe === g).map(ligne).join('')}</ul>`).join('')}
      <form id="rt-f"><h2>${sem ? 'Qui a vérifié ?' : o ? 'Qui ouvre ?' : 'Qui ferme ?'}</h2><div class="rt-2"><label>Votre nom<input name="nom" list="rt-e" autocomplete="off" maxlength="40" required value="${L.facile ? esc(L.moi) : ''}"></label><datalist id="rt-e">${L.equipe.map(n => `<option value="${esc(n)}">`).join('')}</datalist><label>Mot de passe de l’appli<input name="mdp" type="password" autocomplete="off" required value="${L.facile ? esc(L.moi) : ''}"></label></div>
      <label id="rt-r" hidden>Raison<input name="raison" maxlength="300"></label><p id="rt-m" class="ko" role="alert"></p>
      <div class="rt-a"><button class="b plein" id="rt-ok">Terminé${sem ? '' : `, ${o ? 'ouvrir' : 'fermer'} ${NOM}`}</button>${sem ? '' : `<button type="button" class="b contour" id="rt-fo">${o ? 'Ouvrir' : 'Fermer'} quand même</button>`}${o && !essai && APP !== 'caisse' ? '' : `<button type="button" class="b contour" id="rt-pl">${essai ? 'Quitter l’essai' : !sem && !o && etat?.plein ? 'Encore des clients, rappeler dans 15 min' : 'Retour à l’appli'}</button>`}</div></form></main>`;
    const garde = () => essai || garder(cle(), JSON.stringify(R)), re = id => { const l = Z.querySelector(`[data-id="${id}"]`), p = L.points.find(x => x.id === id); l.outerHTML = ligne(p); garde(); compte(); };
    Z.onclick = e => { const l = e.target.closest('.rt-l'), b = e.target.closest('button'); if (!l || !b) return; const id = l.dataset.id, r = R[id] ||= {};
      if ('ok' in b.dataset) r.ok = r.ok === true ? undefined : true; else if ('pb' in b.dataset) r.ok = r.ok === false ? (nb(r.v) !== null ? true : undefined) : false; else if ('signe' in b.dataset) { const v = String(r.v || '').trim(); r.v = /^[-−]/.test(v) ? v.slice(1) : '-' + v; if (nb(r.v) !== null) r.ok = true; }
      if (r.ok === undefined) delete r.h; else if (!('signe' in b.dataset)) r.h = heureMaint(); re(id); const n =Z.querySelector(`[data-id="${id}"]`); if ('signe' in b.dataset) { const i = n.querySelector('[data-v]'); i.focus(); i.setSelectionRange(9, 9); } else if (r.ok === false) n.querySelector('[data-n]').focus(); else n.querySelector('ok' in b.dataset ? '[data-ok]' : '[data-pb]')?.focus(); };
    Z.oninput = e => { const l = e.target.closest('.rt-l'); if (!l) return; const r = R[l.dataset.id] ||= {}, p = L.points.find(x => x.id === l.dataset.id); if ('n' in e.target.dataset) r.note = e.target.value;
      else { r.v = e.target.value; if (r.ok !== false) r.ok = nb(r.v) === null ? undefined : true; if (r.ok === undefined) delete r.h; else r.h ||= heureMaint(); const pb = r.ok === false || hors(p); l.className = `rt-l${r.ok === undefined ? '' : pb ? ' pb' : ' bon'}`; l.querySelector('.rt-n').hidden = !pb; } garde(); compte(); };
    let force = false; const f = $('#rt-f');
    if ($('#rt-fo')) $('#rt-fo').onclick = () => { force = true; $('#rt-r').hidden = false; f.raison.required = true; const b = $('#rt-ok'); b.disabled = false; b.textContent = `${o ? 'Ouvrir' : 'Fermer'} sans finir la liste`; $('#rt-fo').remove(); f.raison.focus(); };
    if ($('#rt-pl')) $('#rt-pl').onclick = () => { if (!essai) rap = Date.now() + 9e5; L = null; bloquer(false); suivre(); };
    f.onsubmit = async e => { e.preventDefault(); const b = $('#rt-ok'); b.disabled = true; $('#rt-m').textContent = '';
      try { await api('routine', { app: APP, boutique: L.boutique, moment: L.moment, nom: f.nom.value, motdepasse: f.mdp.value, points: R, essai, force, raison: f.raison.value }); if (essai) { dire('Essai terminé : rien n’a été enregistré.'); L = null; bloquer(false); return suivre(); } garder(cle(), ''); dire(sem ? 'Contrôle du stock enregistré.' : o ? 'Liste d’ouverture enregistrée. Bon service !' : 'Liste de fermeture enregistrée.'); etat = sem ? { ...etat, semaine: false } : { ...etat, moment: '', ferme: !o }; L = null; bloquer(false); suivre(); relire(); }
      catch (x) { $('#rt-m').textContent = x.message; b.disabled = false; } };
    const c0 = compte; compte = () => { c0(); if (force) $('#rt-ok').disabled = false; }; compte(); Z.scrollTop = 0;
  }
  const compte0 = compte;
  async function ouvrir(moment, test = false) { if (charge || !btq) return; charge = true; essai = test;
    try { L = await api(`routine?app=${APP}&b=${btq}&moment=${moment}`); try { R = essai ? {} : JSON.parse(lire(cle()) || '{}'); } catch { R = {}; } compte = compte0; bloquer(true); dessiner(); } catch (e) { if (e.code !== 401) dire(e.message, false); } finally { charge = false; } }
  function ferme() { bloquer(true); Z.onclick = Z.oninput = null; Z.setAttribute('aria-label', 'Appli fermée'); Z.innerHTML = `<main class="rt-fin"><h1>${NOM === 'la caisse' ? 'La caisse est fermée' : 'La cuisine est fermée'}</h1><p>La liste de fermeture est enregistrée. Laissez la tablette en charge. Bonne soirée !</p>${nouvelles ? `<p class="rt-cmd">${nouvelles} commande(s) en attente</p>` : ''}<button type="button" class="b contour" id="rt-re">Rouvrir l’appli</button></main>`; $('#rt-re').onclick = () => { garder('rt-rouvert', btq + etat.date); bloquer(false); }; }
  function suivre() {
    if (L) { if (L.boutique !== btq || etat?.date && L.date !== etat.date) { L = null; bloquer(false); } else return compte(); } /* a list being filled is never redrawn */
    const e = etat; if (!e) { bloquer(false); B.hidden = true; return; }
    if (e.ferme) { B.hidden = true; if (lire('rt-rouvert') === btq + e.date) return bloquer(false); return ferme(); }
    if (!Z.hidden) bloquer(false);
    /* at the counter the opening list never blocks the app any more: « Routines salle » opens it (owner, 30 Dec 2026: « do not force ouverture caisse, just on demand ») */
    if (e.moment === 'ouverture' && APP !== 'caisse') return ouvrir('ouverture');
    if (e.moment === 'fermeture' && e.plein && Date.now() > rap && !$('#dlg')?.open && !(window.mbOccupe && window.mbOccupe())) return ouvrir('fermeture'); /* never over an order being typed */
    B.hidden = e.moment !== 'fermeture' && !e.semaine; if (e.semaine && !B.hidden) { B.innerHTML = '<span>Stock de la semaine à vérifier</span><button type="button" class="b plein">Commencer</button>'; B.querySelector('button').onclick = () => ouvrir('semaine'); } else if (!B.hidden) { B.innerHTML = `<span>${e.reste ? `Fermeture dans ${e.reste} min` : 'Liste de fermeture à terminer'}</span><button type="button" class="b plein">Commencer la liste</button>`; B.querySelector('button').onclick = () => ouvrir('fermeture'); }
  }
  /** Called at every refresh of the app. D = the server's answer, b = the shop on screen ('' = both: no list), maj = refresh now */
  const voir = (D, b, maj) => { btq = b || ''; etat = b ? D.routine || null : null; nouvelles = D.commandes.filter(o => o.etape === 'recue').length; relire = maj || relire; suivre(); pastille(); };

  /* ── always-visible routines button, history, read-only lists, admin corrections (owner, 21 Dec 2026: « a button always visible: they press it
     and see the opening and closing routine, the dining room on the counter app, the kitchen on the kitchen app; keep a record of every day;
     once done the chef or the cashier cannot change it, only the admin ») ── */
  function heureMaint() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  const SUJET = APP === 'caisse' ? 'salle' : 'cuisine', DE = APP === 'caisse' ? 'de la salle' : 'de la cuisine', MOM = { ouverture: 'Ouverture', fermeture: 'Fermeture', semaine: 'Stock de la semaine' };
  const P = document.createElement('button'); P.type = 'button'; P.id = 'rt-btn'; P.hidden = true; P.setAttribute('data-brut', ''); document.body.append(P);
  const enCours = m => { try { return Object.values(JSON.parse(lire(`rt-${btq}-${etat?.date}-${m}`) || '{}')).filter(r => r && (r.ok === true || r.ok === false)).length; } catch { return 0; } };
  const actuel = () => !etat?.faits?.ouverture ? 'ouverture' : 'fermeture';
  function pastille() {
    const e = etat; P.hidden = !btq || !e?.date || !e.total; if (P.hidden) return; const m = actuel(), fait = !!e.faits[m], n = fait ? e.total[m] : Math.min(enCours(m), e.total[m]);
    P.innerHTML = `<span>Routines ${SUJET}</span><b class="${fait ? 'ok' : ''}">${MOM[m]} ${fait ? '✓' : `${n}/${e.total[m]}`}</b>`;
    P.setAttribute('aria-label', `Routines ${DE} : ${MOM[m].toLowerCase()} ${fait ? 'faite' : `${n} sur ${e.total[m]} cochés`}. Voir les listes et l’historique`); place();
  }
  /* never over the counter's bottom basket bar (phones and small tablets): sit just above it */
  function place() { const x = document.getElementById('barre'), r = x && x.offsetParent !== null ? x.getBoundingClientRect() : null; P.style.bottom = r && r.height && r.top < innerHeight ? `${Math.round(innerHeight - r.top + 10)}px` : ''; }
  addEventListener('resize', () => { if (!P.hidden) place(); });
  const jourTxt = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const etatTxt = r => r.force ? `<span class="ko">Passée sans finir</span>` : r.problemes ? `<span class="ko">${r.problemes} problème${r.problemes > 1 ? 's' : ''}</span>` : `<span class="ok">✓ ${r.faits}/${r.total}</span>`;
  let H = null;
  async function panneau() {
    window.MB.dialogue(`<h2>Routines ${DE}</h2><p class="aide">Chargement…</p>`, true);
    try { H = await api(`routine/historique?app=${APP}&b=${btq}`); } catch (e) { window.MB.fermer(); return dire(e.message, false); }
    const auj = etat?.date, jour = m => { const r = H.liste.find(x => x.date === auj && x.moment === m), n = enCours(m);
      return `<li><b>${MOM[m]}</b>${r ? `${etatTxt(r)}<span>${esc(r.nom)} à ${esc(r.heure)}</span><button type="button" class="b contour" data-rt-voir="${r.date}|${m}">Voir</button>`
        : `<span>${n}/${etat?.total?.[m] ?? '?'} cochés</span><button type="button" class="b plein" data-rt-faire="${m}">${n ? 'Continuer' : 'Commencer'}</button>`}</li>`; };
    const passe = H.liste.filter(r => r.date !== auj);
    window.MB.dialogue(`<h2>Routines ${DE}</h2>${etat?.total ? `<h3>Aujourd’hui</h3><ul class="rt-hl">${jour('ouverture')}${jour('fermeture')}</ul>${etat.faits?.ouverture || etat.moment === 'fermeture' ? '' : '<p class="aide">La liste de fermeture ferme l’appli quand elle est terminée.</p>'}` : '<p class="aide">Boutique fermée aujourd’hui.</p>'}
      <h3>Historique, 31 derniers jours</h3>${passe.length ? `<ul class="rt-hl">${passe.map(r => `<li><b>${jourTxt(r.date)}</b><span>${MOM[r.moment]}</span>${etatTxt(r)}<span>${esc(r.nom)} à ${esc(r.heure)}</span>${r.corrections.length ? '<i>corrigée</i>' : ''}<button type="button" class="b contour" data-rt-voir="${r.date}|${r.moment}">Voir</button></li>`).join('')}</ul>` : '<p class="aide">Aucune autre liste enregistrée.</p>'}
      <p class="aide">Une liste terminée ne peut plus être changée par l’équipe. Seul un administrateur peut la corriger, et la correction reste visible.</p><div class="fin"><button type="button" class="b contour" data-fermer>Fermer</button></div>`, true);
  }
  function lecture(r, edit = false) {
    const G = [...new Set(r.points.map(p => p.groupe))], marque = p => p.ok === true ? '✓' : p.ok === false ? '✗' : '–';
    const pt = p => `<li data-p="${esc(p.id)}" class="${p.ok === false ? 'pb' : p.ok === true ? 'bon' : ''}"><b class="rt-e" aria-label="${p.ok === true ? 'Fait' : p.ok === false ? 'Problème' : 'Sans réponse'}">${marque(p)}</b><span><b>${esc(p.t)}</b>${Number.isFinite(p.v) ? ` · ${String(p.v).replace('.', ',').replace('-', '−')} °C` : ''}${p.note ? `<small>${esc(p.note)}</small>` : ''}</span><small>${p.h ? esc(p.h) : ''}</small>
      ${edit ? `<span class="rt-x"><select data-c-ok aria-label="Réponse"><option value="">${p.ok === null || p.ok === undefined ? 'Sans réponse' : 'Inchangé'}</option><option value="1"${p.ok === true ? ' selected' : ''}>✓ Fait</option><option value="0"${p.ok === false ? ' selected' : ''}>✗ Problème</option></select>${p.temp ? `<input data-c-v inputmode="decimal" value="${esc(p.v ?? '')}" placeholder="°C" maxlength="6" aria-label="Température">` : ''}<input data-c-n value="${esc(p.note || '')}" placeholder="Note" maxlength="300" aria-label="Note"></span>` : ''}</li>`;
    const corr = r.corrections.length ? `<h3>Corrections</h3><ul class="rt-hl">${r.corrections.map(c => `<li><span>${esc(c.le)} par <b>${esc(c.par)}</b> : ${esc(c.raison)}</span><small>${c.changes.map(x => esc(r.points.find(p => p.id === x.id)?.t || x.id)).join(', ')}</small></li>`).join('')}</ul>` : '';
    window.MB.dialogue(`<h2>${MOM[r.moment]} ${DE}, ${jourTxt(r.date)}</h2><p>Signée par <b>${esc(r.nom)}</b> à ${esc(r.heure)}${r.compte ? ` (compte ${esc(r.compte)})` : ''}. ${etatTxt(r)}</p>${r.force ? `<p class="ko">Passée sans finir : ${esc(r.raison)}</p>` : ''}
      <form id="rt-cf">${G.map(g => `<h3>${esc(g)}</h3><ul class="rt-hl rt-v">${r.points.filter(p => p.groupe === g).map(pt).join('')}</ul>`).join('')}${corr}
      ${edit ? `<h3>Correction par un administrateur</h3><label>Raison<input name="raison" required minlength="5" maxlength="300"></label><label>Votre mot de passe<input name="mdp" type="password" required autocomplete="current-password"></label><p class="ko" id="rt-cm" role="alert"></p>` : ''}
      <div class="fin"><button type="button" class="b contour" data-rt-retour>Retour</button>${edit ? '<button class="b plein">Enregistrer la correction</button>' : H?.admin ? `<button type="button" class="b plein" data-rt-corriger="${r.date}|${r.moment}">Corriger (administrateur)</button>` : ''}</div></form>`, true);
    const f = document.getElementById('rt-cf'); if (!edit) { f.onsubmit = e => e.preventDefault(); return; }
    f.onsubmit = async e => { e.preventDefault(); const pts = {}; f.querySelectorAll('[data-p]').forEach(li => { const x = {}, ok = li.querySelector('[data-c-ok]').value, v = li.querySelector('[data-c-v]'); if (ok) x.ok = ok === '1'; if (v) x.v = v.value.trim(); x.note = li.querySelector('[data-c-n]').value; pts[li.dataset.p] = x; });
      const b = f.querySelector('button.plein'); b.disabled = true;
      try { const n = await api('routine/corriger', { app: APP, boutique: btq, date: r.date, moment: r.moment, points: pts, raison: f.raison.value, motdepasse: f.mdp.value }); H.liste = H.liste.map(x => x.date === n.date && x.moment === n.moment ? n : x); dire('Correction enregistrée.'); lecture(n); }
      catch (x) { document.getElementById('rt-cm').textContent = x.message; b.disabled = false; } };
  }
  const trouve = v => { const [d, m] = v.split('|'); return H?.liste.find(x => x.date === d && x.moment === m); };
  P.onclick = () => panneau();
  document.addEventListener('click', e => { const t = e.target.closest('[data-rt-voir],[data-rt-corriger],[data-rt-faire],[data-rt-retour]'); if (!t) return;
    if (t.dataset.rtFaire) { window.MB.fermer(); return ouvrir(t.dataset.rtFaire); } if ('rtRetour' in t.dataset) return panneau();
    const r = trouve(t.dataset.rtVoir || t.dataset.rtCorriger); if (r) lecture(r, !!t.dataset.rtCorriger); });
  /* from the settings: close early */
  const bouton = () => !btq || !etat?.date ? '' : `<h3>Ouverture et fermeture</h3><p>${etat.ferme ? '' : `<button type="button" class="b contour" data-rt-fermer>Fermer ${NOM}</button> `}<button type="button" class="b contour" data-rt-essai="ouverture">Essayer la liste d’ouverture</button> <button type="button" class="b contour" data-rt-essai="fermeture">Essayer la liste de fermeture</button>${APP === 'cuisine' ? ' <button type="button" class="b contour" data-rt-essai="semaine">Essayer le stock de la semaine</button>' : ''}</p><p class="aide">Un essai n’enregistre rien et n’envoie rien.</p>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-rt-fermer]')) { window.MB.fermer(); ouvrir('fermeture'); } const t = e.target.closest('[data-rt-essai]'); if (t) { window.MB.fermer(); ouvrir(t.dataset.rtEssai, true); } });
  const partir = () => { L = null; etat = null; bloquer(false); B.hidden = true; P.hidden = true; };
  return { voir, bouton, partir };
})();
