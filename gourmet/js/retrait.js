/* Pickup screen (Boon OS spec 3.1, owner 20 Dec 2026), fast-food order board (owner, 20 Dec 2026: « like a fast-food pickup screen,
   connected to the kitchen apps: when an order is ready it goes to the pickup screen with the customer's name and order number »).
   The kitchen app's « Prête » moves an order to the right column; « Remise au client » takes it off. The server sends the number and a
   short name only (first name + initial): no phone, amount or allergy ever comes to this page.
   A new ready order: a big call-out for a few seconds, a chime and a spoken announcement (after one touch: browsers block sound until then).
   A red band when the connection is lost; it catches up by itself when it is back. */
(() => {
  const $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const q = new URLSearchParams(location.search), essai = q.get('essai') === '1';
  let b = q.get('b') || localStorage.getItem('mb-retrait-b') || '', vus = null, neufs = new Map(), dernierOk = 0, ctx = null, D = null, minuteur = 0, appel = null, appels = [], finAppel = 0;
  let voix = localStorage.getItem('mb-retrait-voix') !== '0';
  const BTQ = { antibes: 'Antibes', sophia: 'Sophia Antipolis' };

  if (!BTQ[b]) { $('#ecran').innerHTML = `<div class="choix"><h1>Écran de retrait : quelle boutique ?</h1>${Object.entries(BTQ).map(([k, n]) => `<a href="?b=${k}">${n}</a>`).join('')}</div>`; return; }
  localStorage.setItem('mb-retrait-b', b);

  const sonner = () => { if (!ctx || ctx.state !== 'running') return; [[784, 0], [1047, .18], [1319, .36]].forEach(([f, t]) => { const o = ctx.createOscillator(), g = ctx.createGain(), d = ctx.currentTime + t; o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.0001, d); g.gain.exponentialRampToValueAtTime(.45, d + .03); g.gain.exponentialRampToValueAtTime(.0001, d + .8); o.start(d); o.stop(d + .85); }); };
  /* « A042 » is read « A, zéro, quatre, deux » so it is understood across a noisy shop */
  const lire = o => { if (!voix || !window.speechSynthesis || !ctx || ctx.state !== 'running') return; const ch = { 0: 'zéro', 1: 'un', 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit', 9: 'neuf' };
    const n = o.num.charAt(0) + ', ' + [...o.num.slice(1)].map(c => ch[c] ?? c).join(', '), u = new SpeechSynthesisUtterance(`Commande ${n}${o.nom ? ', ' + o.nom.replace(/ (\p{L})\.$/u, ' $1') : ''}. Votre commande est prête.`);
    u.lang = 'fr-FR'; u.rate = .95; const v = speechSynthesis.getVoices().filter(x => /^fr[-_]FR/i.test(x.lang)); u.voice = v.find(x => /female|femme|denise|amélie|amelie|google/i.test(x.name)) || v[0] || null; speechSynthesis.speak(u); };
  const activer = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch {} document.documentElement.requestFullscreen?.().catch(() => {}); garderAllume(); setTimeout(dessiner, 200); };
  const garderAllume = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
  document.addEventListener('pointerdown', e => { if (e.target.closest('#voix')) { voix = !voix; localStorage.setItem('mb-retrait-voix', voix ? '1' : '0'); speechSynthesis?.cancel(); } activer(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { garderAllume(); charger(); } });

  const horloge = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  const tuile = (o, cls = '') => `<li class="${cls}"><b>${esc(o.num)}</b>${o.nom ? `<span>${esc(o.nom)}</span>` : ''}</li>`;
  /* one call-out after the other, 7 seconds each */
  const suivant = () => { if (appel && Date.now() < finAppel) return; appel = appels.shift() || null; if (appel) { finAppel = Date.now() + 7000; sonner(); lire(appel); setTimeout(() => { suivant(); dessiner(); }, 7100); } };
  function dessiner() {
    const hors = Date.now() - dernierOk > 15000, maint = Date.now();
    for (const [n, t] of neufs) if (maint - t > 20000) neufs.delete(n);
    const prep = D?.prep || [], pret = D?.pretes || [], enAppel = appel && pret.some(o => o.num === appel.num) ? appel : null;
    if (!$('#zone')) $('#ecran').innerHTML = `<header class="tete"><img src="/assets/logo-fr.webp" alt="MamaBoon" width="200" height="64"><label class="resto"><span>Retrait</span><select id="resto" aria-label="Restaurant">${Object.entries(BTQ).map(([k, n]) => `<option value="${k}"${k === b ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><span class="esp"></span><time>${horloge()}</time></header><div id="zone"></div>`;
    $('#zone').innerHTML = `${essai ? '<p class="bandeau essai">Mode essai : seules les commandes d’essai s’affichent.</p>' : ''}${hors ? '<p class="bandeau ko" role="alert">Connexion perdue : les numéros ne sont plus à jour. Vérifiez le Wi-Fi.</p>' : ''}
      <main class="cols"><section class="col prep"><h2>En préparation<small>Preparing</small></h2>${prep.length ? `<ul>${prep.map(o => tuile(o)).join('')}</ul>` : '<p class="vide">Aucune commande en préparation</p>'}</section>
      <section class="col pret${pret.length > 6 ? ' serre' : ''}${pret.length > 12 ? ' tres' : ''}"><h2>Prêt · à retirer<small>Ready · please collect</small></h2>${pret.length ? `<ul>${pret.map(o => tuile(o, neufs.has(o.num) ? 'neuf' : '')).join('')}</ul>` : '<p class="vide">Votre numéro s’affichera ici</p>'}</section></main>
      <footer class="pied"><span>Montrez votre numéro au comptoir · Show your number at the counter</span>${ctx && ctx.state === 'running' ? `<button id="voix" type="button" aria-pressed="${voix}">${voix ? 'Annonce vocale : oui' : 'Annonce vocale : non'}</button>` : ''}</footer>
      ${enAppel ? `<div class="appel" role="status" aria-live="assertive"><p>Votre commande est prête !<small>Your order is ready</small></p><b>${esc(enAppel.num)}</b>${enAppel.nom ? `<span>${esc(enAppel.nom)}</span>` : ''}</div>` : ''}
      ${ctx && ctx.state === 'running' ? '' : '<button id="son" type="button">Touchez l’écran pour activer le son</button>'}`;
  }
  async function charger() {
    clearTimeout(minuteur);
    try {
      const r = await fetch(`/api/cuisine/retrait?b=${encodeURIComponent(b)}${essai ? '&essai=1' : ''}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
      D = await r.json(); dernierOk = Date.now();
      const nouveaux = vus ? D.pretes.filter(o => !vus.has(o.num)) : []; vus = new Set(D.pretes.map(o => o.num));
      appels = appels.filter(o => vus.has(o.num));
      if (nouveaux.length) { nouveaux.forEach(o => { neufs.set(o.num, Date.now()); appels.push(o); }); suivant(); }
    } catch {}
    dessiner(); minuteur = setTimeout(charger, 3000);
  }
  /* owner, 20 Dec 2026 (screenshot, red box): choose the restaurant here; each screen shows what that shop's kitchen app marks ready */
  document.addEventListener('change', e => { if (e.target.id !== 'resto' || !BTQ[e.target.value]) return; b = e.target.value; localStorage.setItem('mb-retrait-b', b); const u = new URL(location.href); u.searchParams.set('b', b); history.replaceState(null, '', u); vus = null; neufs.clear(); appels = []; appel = null; D = null; speechSynthesis?.cancel(); charger(); });
  setInterval(() => { const t = $('.tete time'); if (t) t.textContent = horloge(); }, 15000);
  speechSynthesis?.getVoices();
  charger();
})();
