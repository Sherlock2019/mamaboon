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
      <div class="rt-a"><button class="b plein" id="rt-ok">Terminé${sem ? '' : `, ${o ? 'ouvrir' : 'fermer'} ${NOM}`}</button>${sem ? '' : `<button type="button" class="b contour" id="rt-fo">${o ? 'Ouvrir' : 'Fermer'} quand même</button>`}${o && !essai ? '' : `<button type="button" class="b contour" id="rt-pl">${essai ? 'Quitter l’essai' : !sem && etat?.plein ? 'Encore des clients, rappeler dans 15 min' : 'Retour à l’appli'}</button>`}</div></form></main>`;
    const garde = () => essai || garder(cle(), JSON.stringify(R)), re = id => { const l = Z.querySelector(`[data-id="${id}"]`), p = L.points.find(x => x.id === id); l.outerHTML = ligne(p); garde(); compte(); };
    Z.onclick = e => { const l = e.target.closest('.rt-l'), b = e.target.closest('button'); if (!l || !b) return; const id = l.dataset.id, r = R[id] ||= {};
      if ('ok' in b.dataset) r.ok = r.ok === true ? undefined : true; else if ('pb' in b.dataset) r.ok = r.ok === false ? (nb(r.v) !== null ? true : undefined) : false; else if ('signe' in b.dataset) { const v = String(r.v || '').trim(); r.v = /^[-−]/.test(v) ? v.slice(1) : '-' + v; if (nb(r.v) !== null) r.ok = true; }
      re(id); const n = Z.querySelector(`[data-id="${id}"]`); if ('signe' in b.dataset) { const i = n.querySelector('[data-v]'); i.focus(); i.setSelectionRange(9, 9); } else if (r.ok === false) n.querySelector('[data-n]').focus(); else n.querySelector('ok' in b.dataset ? '[data-ok]' : '[data-pb]')?.focus(); };
    Z.oninput = e => { const l = e.target.closest('.rt-l'); if (!l) return; const r = R[l.dataset.id] ||= {}, p = L.points.find(x => x.id === l.dataset.id); if ('n' in e.target.dataset) r.note = e.target.value;
      else { r.v = e.target.value; if (r.ok !== false) r.ok = nb(r.v) === null ? undefined : true; const pb = r.ok === false || hors(p); l.className = `rt-l${r.ok === undefined ? '' : pb ? ' pb' : ' bon'}`; l.querySelector('.rt-n').hidden = !pb; } garde(); compte(); };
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
    if (e.moment === 'ouverture') return ouvrir('ouverture');
    if (e.moment === 'fermeture' && e.plein && Date.now() > rap && !$('#dlg')?.open && !(window.mbOccupe && window.mbOccupe())) return ouvrir('fermeture'); /* never over an order being typed */
    B.hidden = e.moment !== 'fermeture' && !e.semaine; if (e.semaine && !B.hidden) { B.innerHTML = '<span>Stock de la semaine à vérifier</span><button type="button" class="b plein">Commencer</button>'; B.querySelector('button').onclick = () => ouvrir('semaine'); } else if (!B.hidden) { B.innerHTML = `<span>${e.reste ? `Fermeture dans ${e.reste} min` : 'Liste de fermeture à terminer'}</span><button type="button" class="b plein">Commencer la liste</button>`; B.querySelector('button').onclick = () => ouvrir('fermeture'); }
  }
  /** Called at every refresh of the app. D = the server's answer, b = the shop on screen ('' = both: no list), maj = refresh now */
  const voir = (D, b, maj) => { btq = b || ''; etat = b ? D.routine || null : null; nouvelles = D.commandes.filter(o => o.etape === 'recue').length; relire = maj || relire; suivre(); };
  /* from the settings: close early */
  const bouton = () => !btq || !etat?.date ? '' : `<h3>Ouverture et fermeture</h3><p>${etat.ferme ? '' : `<button type="button" class="b contour" data-rt-fermer>Fermer ${NOM}</button> `}<button type="button" class="b contour" data-rt-essai="ouverture">Essayer la liste d’ouverture</button> <button type="button" class="b contour" data-rt-essai="fermeture">Essayer la liste de fermeture</button>${APP === 'cuisine' ? ' <button type="button" class="b contour" data-rt-essai="semaine">Essayer le stock de la semaine</button>' : ''}</p><p class="aide">Un essai n’enregistre rien et n’envoie rien.</p>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-rt-fermer]')) { window.MB.fermer(); ouvrir('fermeture'); } const t = e.target.closest('[data-rt-essai]'); if (t) { window.MB.fermer(); ouvrir(t.dataset.rtEssai, true); } });
  const partir = () => { L = null; etat = null; bloquer(false); B.hidden = true; };
  return { voir, bouton, partir };
})();
