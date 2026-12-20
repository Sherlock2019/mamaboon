/* Pickup screen (Boon OS spec 3.1, owner 20 Dec 2026): the numbers being prepared and ready, live, for one shop.
   Numbers only: no name, phone, amount or allergy ever comes to this page. A chime when a number turns ready (after one touch:
   browsers block sound until then); a red band when the connection is lost; it catches up by itself when it is back. */
(() => {
  const $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const q = new URLSearchParams(location.search), essai = q.get('essai') === '1';
  let b = q.get('b') || localStorage.getItem('mb-retrait-b') || '', vus = null, neufs = new Map(), dernierOk = 0, ctx = null, D = null, minuteur = 0;
  const BTQ = { antibes: 'Antibes', sophia: 'Sophia Antipolis' };

  if (!BTQ[b]) { $('#ecran').innerHTML = `<div class="choix"><h1>Écran de retrait : quelle boutique ?</h1>${Object.entries(BTQ).map(([k, n]) => `<a href="?b=${k}">${n}</a>`).join('')}</div>`; return; }
  localStorage.setItem('mb-retrait-b', b);

  const sonner = () => { if (!ctx || ctx.state !== 'running') return; [[660, 0], [990, .22]].forEach(([f, t]) => { const o = ctx.createOscillator(), g = ctx.createGain(), d = ctx.currentTime + t; o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.0001, d); g.gain.exponentialRampToValueAtTime(.45, d + .03); g.gain.exponentialRampToValueAtTime(.0001, d + .7); o.start(d); o.stop(d + .75); }); };
  const activer = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch {} document.documentElement.requestFullscreen?.().catch(() => {}); garderAllume(); setTimeout(dessiner, 200); };
  const garderAllume = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
  document.addEventListener('pointerdown', activer); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { garderAllume(); charger(); } });

  const horloge = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  function dessiner() {
    const hors = Date.now() - dernierOk > 15000, maint = Date.now();
    for (const [n, t] of neufs) if (maint - t > 20000) neufs.delete(n);
    const prep = D?.prep || [], pret = D?.pretes || [];
    $('#ecran').innerHTML = `<header class="tete"><img src="/assets/logo-fr.webp" alt="MamaBoon" width="200" height="64"><h1>Retrait · ${esc(D?.boutique || BTQ[b])}</h1><span class="esp"></span><time>${horloge()}</time></header>
      ${essai ? '<p class="bandeau essai">Mode essai : seules les commandes d’essai s’affichent.</p>' : ''}${hors ? '<p class="bandeau ko" role="alert">Connexion perdue : les numéros ne sont plus à jour. Vérifiez le Wi-Fi.</p>' : ''}
      <main class="cols"><section class="col prep"><h2>En préparation<small>Preparing</small></h2>${prep.length ? `<ul>${prep.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p class="vide">Aucune commande en préparation</p>'}</section>
      <section class="col pret${pret.length > 8 ? ' serre' : ''}"><h2>Prêtes, venez les chercher<small>Ready, please come to the counter</small></h2>${pret.length ? `<ul>${pret.map(n => `<li class="${neufs.has(n) ? 'neuf' : ''}">${esc(n)}</li>`).join('')}</ul>` : '<p class="vide">Votre numéro s’affichera ici</p>'}</section></main>
      ${ctx && ctx.state === 'running' ? '' : '<button id="son" type="button">Touchez l’écran pour activer le son</button>'}`;
  }
  async function charger() {
    clearTimeout(minuteur);
    try {
      const r = await fetch(`/api/cuisine/retrait?b=${encodeURIComponent(b)}${essai ? '&essai=1' : ''}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
      D = await r.json(); dernierOk = Date.now();
      const nouveaux = vus ? D.pretes.filter(n => !vus.has(n)) : []; vus = new Set(D.pretes);
      if (nouveaux.length) { nouveaux.forEach(n => neufs.set(n, Date.now())); sonner(); }
    } catch {}
    dessiner(); minuteur = setTimeout(charger, 3000);
  }
  setInterval(() => { const t = $('.tete time'); if (t) t.textContent = horloge(); }, 15000);
  charger();
})();
