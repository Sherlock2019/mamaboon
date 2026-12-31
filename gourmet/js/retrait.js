/* Pickup screen (Boon OS spec 3.1, owner 20 Dec 2026), fast-food order board (owner, 20 Dec 2026: « like a fast-food pickup screen,
   connected to the kitchen apps: when an order is ready it goes to the pickup screen with the customer's name and order number »).
   The kitchen app's « Prête » moves an order to the right column; « Remise au client » takes it off. The server sends the number and a
   short name only (first name + initial): no phone, amount or allergy ever comes to this page.
   A new ready order: a big call-out for a few seconds, a chime and a spoken announcement (after one touch: browsers block sound until then).
   A red band when the connection is lost; it catches up by itself when it is back. */
(async () => {
  /* a small traffic light in both headings (owner, 31 Dec 2026): orange while the kitchen works, green when it can be collected */
  const FEU = n => `<svg class="feu" viewBox="0 0 24 52" aria-hidden="true"><rect x="1" y="1" width="22" height="50" rx="9" fill="#053f2d" stroke="#fff" stroke-width="1.6"/>${['#ff4b3e', '#ffa31a', '#7dff2e'].map((c, i) => `<circle cx="12" cy="${11 + i * 15}" r="5.8" fill="${i === n ? c : '#ffffff2e'}"/>${i === n ? `<circle cx="10.2" cy="${9 + i * 15}" r="1.7" fill="#ffffffd9"/>` : ''}`).join('')}</svg>`;
  const $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const q = new URLSearchParams(location.search), essai = q.get('essai') === '1';
  let b = q.get('b') || localStorage.getItem('mb-retrait-b') || '', vus = null, neufs = new Map(), dernierOk = 0, ctx = null, D = null, minuteur = 0, appel = null, appels = [], finAppel = 0;
  let voix = localStorage.getItem('mb-retrait-voix') !== '0';
  /* the shops come from the back office; the last list is kept for a screen that starts without network */
  let BTQ = { antibes: 'Antibes', sophia: 'Sophia Antipolis' }; try { BTQ = { ...BTQ, ...JSON.parse(localStorage.getItem('mb-retrait-btq') || '{}') }; } catch {}
  try { const r = await fetch('/api/boutiques?b=' + encodeURIComponent(b), { cache: 'no-store', signal: AbortSignal.timeout(4000) }); if (r.ok) { BTQ = await r.json(); localStorage.setItem('mb-retrait-btq', JSON.stringify(BTQ)); } } catch {}

  if (!BTQ[b]) { $('#ecran').innerHTML = `<div class="choix"><h1>Écran de retrait : quelle boutique ?</h1>${Object.entries(BTQ).map(([k, n]) => `<a href="?b=${k}">${esc(n)}</a>`).join('')}${window.MBInstaller?.bouton('r-inst') || ''}</div>`; return; }
  localStorage.setItem('mb-retrait-b', b);

  const sonner = () => { if (!ctx || ctx.state !== 'running') return; [[784, 0], [1047, .18], [1319, .36]].forEach(([f, t]) => { const o = ctx.createOscillator(), g = ctx.createGain(), d = ctx.currentTime + t; o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.0001, d); g.gain.exponentialRampToValueAtTime(.45, d + .03); g.gain.exponentialRampToValueAtTime(.0001, d + .8); o.start(d); o.stop(d + .85); }); };
  /* the announcement (owner, 20 Dec 2026): « customer name, order number is ready, please come pick up your order, have a wonderful day »,
     in French or English with a voice chosen on the screen (owner: « a beautiful French or English voice, chosen in the UI »).
     « A042 » is read « A, zéro, quatre, deux » so it is understood across a noisy shop */
  let langue = localStorage.getItem('mb-retrait-langue') === 'en' ? 'en' : 'fr', nomVoix = localStorage.getItem('mb-retrait-nomvoix') || '';
  const CH = { fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'], en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'] };
  const phrase = (o, g = langue) => { const n = o.num.charAt(0) + ', ' + [...o.num.slice(1)].map(c => CH[g][c] ?? c).join(', ');
    const nom = (o.nom || '').replace(/^Mme\b\.?/, g === 'fr' ? 'Madame' : 'Mrs').replace(/^M\.(?=\s)/, g === 'fr' ? 'Monsieur' : 'Mr').replace(/ (\p{L})\.$/u, ' $1');
    return g === 'en' ? `${nom ? nom + ', ' : ''}order ${n} is ready. Please come and pick up your order. Have a wonderful day!` : `${nom ? nom + ', ' : ''}la commande ${n} est prête. Merci de venir récupérer votre commande. Excellente journée !`; };
  /* the most natural voices first: online neural voices (Edge « Natural », Google) before the old robotic ones */
  /* natural female voice first (owner, 20 Dec 2026: « a realistic female French or English voice »); Edge « Natural » voices sound human, Chrome's are more robotic */
  const FEMME = /female|femme|denise|vivienne|eloise|amélie|amelie|audrey|julie|hortense|brigitte|sonia|libby|maisie|hollie|aria|jenny|ava|emma|serena|samantha|google (uk english female|français)/i, HOMME = /\bmale\b|henri|remy|rémy|thomas|paul|claude|ryan|guy|daniel|george|alfie|oliver|google uk english male/i;
  const note = v => (/natural|neural|online|premium|enhanced/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 25 : 0) + (/denise|vivienne|eloise|henri|remy|amélie|amelie|audrey|thomas|sonia|libby|ryan|aria|jenny|ava|guy|serena|daniel|samantha/i.test(v.name) ? 15 : 0) + (/^(fr-FR|en-GB)$/i.test(v.lang.replace('_', '-')) ? 10 : 0) - (v.localService === false ? 0 : 2) + (FEMME.test(v.name) ? 30 : 0) - (HOMME.test(v.name) ? 30 : 0);
  const voixDe = g => (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => v.lang.toLowerCase().startsWith(g)).sort((a, z) => note(z) - note(a));
  /* each order is announced in its own language (o.lg: site language or chosen at the counter) unless « auto » is off; the chosen voice is used for the screen's language */
  let auto = localStorage.getItem('mb-retrait-auto') !== '0';
  const parler = (t, g = langue) => { const v = voixDe(g), u = new SpeechSynthesisUtterance(t); u.lang = g === 'en' ? 'en-GB' : 'fr-FR'; u.rate = .93; u.voice = (g === langue && v.find(x => x.name === nomVoix)) || v[0] || null; speechSynthesis.cancel(); speechSynthesis.speak(u); };
  /* owner, 20 Dec 2026: « no voice heard ». Browsers keep sound off until the screen is touched (after every reload): an order that became
     ready meanwhile is kept and announced once sound is on (3 minutes at most); a tap on a ready number repeats its announcement */
  let rates = [];
  const rattraper = () => { const t = Date.now(); rates = rates.filter(r => t - r.t < 180000 && D?.pretes.some(o => o.num === r.o.num)); if (!rates.length || !ctx || ctx.state !== 'running') return; const n = new Set(rates.map(r => r.o.num)); appels = appels.filter(o => !n.has(o.num)); appels.unshift(...rates.map(r => r.o)); rates = []; finAppel = 0; suivant(); };
  const lire = o => { if (voix && window.speechSynthesis && (!ctx || ctx.state !== 'running')) { rates.push({ o, t: Date.now() }); return; } if (!voix || !window.speechSynthesis || !ctx || ctx.state !== 'running') return; const g = auto && (o.lg === 'en' || o.lg === 'fr') ? o.lg : langue; parler(phrase(o, g), g); };
  /* the voice panel: drawn once, outside the part redrawn every 3 seconds */
  const panneau = () => { let d = $('#reglage'); if (!d) { d = document.createElement('dialog'); d.id = 'reglage'; document.body.append(d); }
    const v = voixDe(langue); if (nomVoix && !v.some(x => x.name === nomVoix)) nomVoix = '';
    d.innerHTML = `<form method="dialog"><h2>Annonce vocale</h2><label>Langue<select id="r-l"><option value="fr"${langue === 'fr' ? ' selected' : ''}>Français</option><option value="en"${langue === 'en' ? ' selected' : ''}>English</option></select></label>
      <label>Voix<select id="r-v">${v.length ? v.map((x, i) => `<option value="${esc(x.name)}"${(nomVoix ? x.name === nomVoix : i === 0) ? ' selected' : ''}>${esc(x.name.replace(/^Microsoft /, '').replace(/ Online \(Natural\)/, ' (naturelle)'))}${i === 0 ? ' ★' : ''}</option>`).join('') : '<option value="">Aucune voix sur cet appareil</option>'}</select></label>
      <p class="aide">★ = la plus naturelle sur cet appareil. Pour les plus belles voix, ouvrez l’écran dans Microsoft Edge ou Chrome.</p>
      <div class="r-b"><button type="button" id="r-t">Écouter</button><button type="button" id="r-o" aria-pressed="${voix}">${voix ? 'Annonce : oui' : 'Annonce : non'}</button><button type="button" id="r-a" aria-pressed="${auto}">${auto ? 'Langue de chaque commande : oui' : 'Langue de chaque commande : non'}</button>${window.MBInstaller?.bouton() || ''}<button class="p">Fermer</button></div></form>`;
    if (!d.open) d.showModal(); };
  document.addEventListener('change', e => { if (e.target.id === 'r-l') { langue = e.target.value; nomVoix = ''; localStorage.setItem('mb-retrait-langue', langue); localStorage.removeItem('mb-retrait-nomvoix'); panneau(); } else if (e.target.id === 'r-v') { nomVoix = e.target.value; localStorage.setItem('mb-retrait-nomvoix', nomVoix); } });
  document.addEventListener('click', e => { const id = e.target.id; if (id === 'reg') panneau(); else if (id === 'r-t') parler(phrase({ num: 'A042', nom: 'Dzoan T.' })); else if (id === 'r-a') { auto = !auto; localStorage.setItem('mb-retrait-auto', auto ? '1' : '0'); panneau(); } else if (id === 'r-o' || id === 'muet') { voix = !voix; if (id === 'muet') { localStorage.setItem('mb-retrait-voix', voix ? '1' : '0'); speechSynthesis?.cancel(); dessiner(); return; } localStorage.setItem('mb-retrait-voix', voix ? '1' : '0'); speechSynthesis?.cancel(); panneau(); dessiner(); } });
  window.speechSynthesis?.addEventListener?.('voiceschanged', () => { if ($('#reglage')?.open) panneau(); });
  const activer = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch {} document.documentElement.requestFullscreen?.().catch(() => {}); garderAllume(); setTimeout(() => { dessiner(); rattraper(); }, 300); };
  document.addEventListener('click', e => { const li = e.target.closest('.col.pret li'); if (!li || !D) return; const o = D.pretes.find(x => x.num === li.querySelector('b')?.textContent); if (!o) return; setTimeout(() => { appels = appels.filter(x => x.num !== o.num); if (appel?.num === o.num) finAppel = 0; appels.unshift(o); suivant(); dessiner(); }, 350); });
  const garderAllume = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
  /* full screen only from a tap on the board itself, once: going full screen closed the restaurant menu as it opened (owner, 20 Dec 2026: « location is not working ») */
  document.addEventListener('pointerdown', e => { if (e.target.closest('select, button, dialog, label, option')) { if (!ctx || ctx.state !== 'running') { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch {} setTimeout(() => { dessiner(); rattraper(); }, 300); } return; } if (!document.fullscreenElement || !ctx || ctx.state !== 'running') activer(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { garderAllume(); charger(); } });

  const horloge = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  /* the customer's selfie, taken at the kiosk and shown because they chose to (owner, 31 Dec 2026, red boxes) */
  const visage = o => o.photo ? `<img class="visage" src="${esc(o.photo)}" alt="" decoding="sync">` : '';
  const tuile = (o, cls = '') => `<li class="${cls}${o.photo ? ' avec' : ''}">${visage(o)}<b>${esc(o.num)}</b>${o.nom ? `<span>${esc(o.nom)}</span>` : ''}${o.vers ? `<i>${o.vers === 'bientôt' ? 'Bientôt prête' : 'Vers ' + esc(o.vers)}</i>` : ''}${o.plats?.length ? `<div class="plats">${o.plats.map(p => `<small>${esc(/^\+\d+$/.test(p) ? p + (p === '+1' ? ' autre' : ' autres') : p)}</small>`).join('')}</div>` : ''}</li>`;
  /* one call-out after the other, 7 seconds each */
  const suivant = () => { if (appel && Date.now() < finAppel) return; appel = appels.shift() || null; if (appel) { finAppel = Date.now() + 7000; sonner(); lire(appel); setTimeout(() => { suivant(); dessiner(); }, 7100); } };
  function dessiner() {
    const hors = Date.now() - dernierOk > 15000, maint = Date.now();
    for (const [n, t] of neufs) if (maint - t > 20000) neufs.delete(n);
    const prep = D?.prep || [], pret = D?.pretes || [], enAppel = appel && pret.some(o => o.num === appel.num) ? appel : null;
    if (!$('#zone')) $('#ecran').innerHTML = `<header class="tete"><img src="/api/logo" alt="MamaBoon"><label class="resto"><span>Retrait</span><select id="resto" aria-label="Restaurant">${Object.entries(BTQ).map(([k, n]) => `<option value="${k}"${k === b ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><span class="esp">Retirez votre commande ici</span><time>${horloge()}</time></header><div id="zone"></div>`;
    $('#zone').innerHTML = `${essai ? '<p class="bandeau essai">Mode essai : seules les commandes d’essai s’affichent.</p>' : ''}${hors ? '<p class="bandeau ko" role="alert">Connexion perdue : les numéros ne sont plus à jour. Vérifiez le Wi-Fi.</p>' : ''}
      <main class="cols"><section class="col prep"><h2>${FEU(1)}<span>En préparation<small>Preparing</small></span></h2>${prep.length ? `<ul>${prep.map(o => tuile(o)).join('')}</ul>` : `<p class="vide">Aucune commande en préparation${!pret.length && D?.ailleurs && Object.keys(D.ailleurs).length ? `<small class="ailleurs">Commandes en cours à ${Object.entries(D.ailleurs).map(([n, k]) => `${esc(n)} (${k})`).join(', ')} : choisissez ce restaurant en haut à gauche.</small>` : ''}</p>`}</section>
      <section class="col pret${pret.length > 6 ? ' serre' : ''}${pret.length > 12 ? ' tres' : ''}"><h2>${FEU(2)}<span>C’est prêt !<small>Now serving · please collect</small></span></h2>${pret.length ? `<ul>${pret.map(o => tuile(o, neufs.has(o.num) ? 'neuf' : '')).join('')}</ul>` : '<p class="vide">Votre numéro s’affichera ici</p>'}</section>
      <aside class="bonap"><img src="/api/logo" alt=""><p>Bon appétit !<small>Merci et excellente journée · Enjoy your meal</small></p></aside></main>
      <footer class="pied"><span>Montrez votre numéro au comptoir · Show your number at the counter</span><button id="muet" type="button" aria-pressed="${voix}">${voix ? '🔊 Annonce activée' : '🔇 Annonce coupée'}</button><button id="reg" type="button" aria-pressed="${voix}">${voix ? `Voix : ${langue === 'en' ? 'English' : 'Français'}` : 'Voix : non'}</button>${/* owner, 27 Dec 2026: « add an install app button » on the shop's pickup screen too, then « inside the apps »: always there */ window.MBInstaller?.bouton('r-inst-pied') || ''}</footer>
      ${enAppel ? `<div class="appel" role="status" aria-live="assertive"><p>Votre commande est prête !<small>Your order is ready</small></p>${visage(enAppel)}<b>${esc(enAppel.num)}</b>${enAppel.nom ? `<span>${esc(enAppel.nom)}</span>` : ''}</div>` : ''}
      ${ctx && ctx.state === 'running' ? '' : '<button id="son" type="button">Touchez l’écran pour activer le son</button>'}`;
  }
  async function charger() {
    clearTimeout(minuteur);
    try {
      const r = await fetch(`/api/cuisine/retrait?ecran=1&b=${encodeURIComponent(b)}${essai ? '&essai=1' : ''}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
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
  /* owner, 20 Dec 2026: « voice activated by default ». Try to start sound without a touch: allowed when the browser runs as a kiosk
     (--autoplay-policy=no-user-gesture-required) or trusts the site; otherwise the big « touch » button stays as the fallback */
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.onstatechange = () => { dessiner(); if (ctx.state === 'running') rattraper(); }; ctx.resume().catch(() => {}); } catch { ctx = null; }
  charger();
})();
