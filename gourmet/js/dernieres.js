/* « Justin vient de commander Boon Saïgon à Antibes » (owner, 26 Dec 2026, red box): a small card on the home page, on the left of the screen above
   the snow slider on computers (owner, same day, arrow: it was on the right), a slim strip under the radio on phones (owner, same day: small), one order after the other without end,
   every 20 to 30 seconds at random, with its date and time (owner, same day). EXEMPLES are invented, for the test addresses only, before the
   opening (owner, 26 Dec 2026, evening: no « Exemple » label, real orders when the site goes live). On the real domain, or with the switch in Admin › Site web › Site,
   the server sends the real orders (server/dernieres.mjs): « Un client », their real date and time; no real order yet = no card. Never invented orders for real customers (misleading advertising).
   The time of an example is inside the opening hours of its shop (window.MB_ENSEIGNE): now when the shop is open, « vient de commander »; else some time of its last opening, « a commandé ».
   Always live (owner, 27 Dec 2026): today or the last 24 hours, never older, real or example, and it says how long ago. Nothing in the last 24 hours = no card.
   Design (owner, 30 Dec 2026: « add this live order ui as option in back end and use it with animation », « on mobile compact version »): the ticket printer (js/ticket.js) unless
   the owner picked the card in Admin › Site web › Site. */
(() => {
  if (!/^\/(index\.html)?$/.test(location.pathname) || window.MB_MINI || /(^|\.)kiosk\./i.test(location.hostname) || new URLSearchParams(location.search).get('kiosque') === '1') return;
  /* first name, dish or menu (fr, en when it differs), town (Antibes or Sophia only: no shop in Cannes yet; owner, 27 Dec 2026), picture in assets/traiteur */
  const EXEMPLES = [['Justin', 'Boon Saïgon', 'Antibes', 'boon-saigon-photo'], ['Camille', 'Phở bò', 'Sophia Antipolis', 'pho-bo'], ['Karim', ['le menu Midi Bánh mì', 'the Bánh mì lunch menu'], 'Sophia Antipolis', 'banhmi-saigon'], ['Léa', ['des nems de porc', 'pork nems'], 'Antibes', 'nems'],
    ['Thomas', ['le menu Midi Cơm', 'the Cơm lunch menu'], 'Sophia Antipolis', 'com-saigon'], ['Inès', 'Bánh mì Hoï An', 'Antibes', 'banhmi-hoian'], ['Hugo', 'Boon Hanoï', 'Antibes', 'boon-hanoi-photo'], ['Linh', 'Cơm Saïgon', 'Antibes', 'com-saigon'],
    ['Sarah', ['le menu Midi Boon', 'the Boon lunch menu'], 'Sophia Antipolis', 'boon-saigon-photo'], ['Nicolas', 'Bánh mì Saïgon', 'Sophia Antipolis', 'banhmi-saigon'], ['Emma', 'Boon Hanoï', 'Antibes', 'boon-hanoi-photo'], ['Paul', 'Phở bò', 'Antibes', 'pho-bo']];
  const D = document, H = D.documentElement, ATTENTE = () => 20000 + Math.random() * 10000, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches, en = () => /^en/.test(H.lang);
  const bande = D.createElement('div'); bande.className = 'dc-bande'; const carte = D.createElement('aside'); carte.className = 'dc'; carte.hidden = true; const CARTE = '<div class="dc-l"><img alt="" width="72" height="72"><p><span></span> <b></b> <span></span> <time></time></p></div>';
  let img, qui, quoi, ou, heure, T = null /* the ticket printer, null = the card */, no = 41, i = -1, main = false, LISTE = [], M = null, vus = [];
  /* the ticket or the card; the ticket's files are only loaded when they are used */
  const outil = () => window.MBTicket ? Promise.resolve() : new Promise((ok, non) => { const s = D.createElement('script'); s.src = '/js/ticket.js'; s.onload = ok; s.onerror = non; D.head.append(s); });
  async function habiller(ticket) {
    if (habiller.fait === ticket) return; if (ticket) try { await outil(); await MBTicket.pret; } catch { ticket = false; /* files not reached: the card */ if (habiller.fait === false) return; }
    habiller.fait = ticket; T = ticket ? MBTicket : null; carte.classList.toggle('dc-tk', ticket); carte.innerHTML = ticket ? T.html(T.court()) : CARTE;
    [img, qui, quoi, ou, heure] = (ticket ? ['.tk-img', '.tk-q', '.tk-d', '.tk-ville', '.tk-h'] : ['img', 'p span', 'p b', 'p span:last-of-type', 'time']).map(q => carte.querySelector(q)); }
  /* real orders: the dish's own photo, or Mama */
  const photoDe = x => x.photo || (typeof PHOTOS_REELLES !== 'undefined' && PHOTOS_REELLES.includes(x.id) ? `assets/carte-photo/${x.id}.webp` : 'assets/app-mascotte.png'), VERBE = [['Un client a commandé', 'A customer ordered'], ['Un client vient de commander', 'A customer just ordered']];
  const DESSIN = { 'banhmi-hoian': 'assets/ticket/banhmi.webp', 'banhmi-saigon': 'assets/ticket/banhmi.webp', nems: 'assets/ticket/nems.webp' }; /* the photos of the owner's ticket design, for the examples whose own picture is a poster */
  const vue = (x, e) => Array.isArray(x) ? { qui: `${x[0]} ${M?.instant ? e ? 'just ordered' : 'vient de commander' : e ? 'ordered' : 'a commandé'}`, plat: Array.isArray(x[1]) ? x[1][e ? 1 : 0] : x[1], ville: x[2], photo: T && DESSIN[x[3]] || `assets/traiteur/${x[3]}.webp` } : { qui: VERBE[+(x.quand === 'instant')][e ? 1 : 0], plat: x.plat, ville: x.ville, photo: photoDe(x) };
  /* the shops' day and minute, whatever the visitor's own clock says */
  const PARIS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), paris = t => { const p = Object.fromEntries(PARIS.formatToParts(t).map(x => [x.type, x.value])); return { jour: `${p.year}-${p.month}-${p.day}`, min: p.hour * 60 + +p.minute }; };
  const enMin = h => h.slice(0, 2) * 60 + +h.slice(3), deMin = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, CLE = { Antibes: 'antibes', 'Sophia Antipolis': 'sophia' }, FERIE = /-(12-25|01-01|05-01)$/;
  function seance(k) {
    const B = window.MB_ENSEIGNE?.points?.[k], la = paris(Date.now()); if (!B?.jours || !B.heures) return null;
    for (let n = 0; n < 2; n++) { const j = new Date(Date.parse(la.jour + 'T12:00:00Z') - n * 864e5), jour = j.toISOString().slice(0, 10), w = j.getUTCDay(); if (!B.jours.includes(w) || FERIE.test(jour)) continue;
      for (const [a, b] of (B.parJour?.[w] || B.heures).map(h => h.map(enMin)).reverse()) { if (!n && la.min >= a + 5 && la.min <= b) return { instant: true, jour, min: la.min }; if (!n && la.min <= b) continue; const d = Math.max(a + 10, n ? la.min + 1 : 0), f = b - 5; /* yesterday: after this very minute */ if (f > d) return { instant: false, jour, min: d + Math.floor(Math.random() * (f - d)) }; } }
    return null; }
  /* the next order: real ones in their order; examples at random, from the shops open now when there are any, never one of the last two */
  function tirer() {
    no = no % 999 + 1; if (!LISTE.length) return; if (charger.reel) { i = (i + 1) % LISTE.length; const t = Date.parse(LISTE[i].le); M = t ? paris(t) : null; return; }
    const S = LISTE.map(x => seance(CLE[x[2]])), tous = LISTE.map((_, n) => n).filter(n => S[n]), ouverts = tous.filter(n => S[n].instant), l = (ouverts.length > 2 ? ouverts : tous).filter(n => !vus.includes(n)); i = l.length ? l[Math.floor(Math.random() * l.length)] : -1; vus = [i, ...vus].slice(0, 2); M = S[i] || null; }
  /* « il y a 15 h »: from the shops' clock */
  /* the slim ticket is narrow: « Camille a commandé » when « Camille vient de commander » would be cut (30 Dec 2026) */
  function tenir() { if (!T || !LISTE[i]) return; const v = vue(LISTE[i], en()).qui; qui.textContent = v; if (qui.clientWidth && qui.scrollWidth > qui.clientWidth) qui.textContent = v.replace('vient de commander', 'a commandé').replace('just ordered', 'ordered'); }
  const age = () => { const la = paris(Date.now()); return Math.max(0, (Date.parse(la.jour) - Date.parse(M.jour)) / 6e4 + la.min - M.min); }, depuis = (m, e) => m < 2 ? e ? 'just now' : 'à l’instant' : m < 60 ? e ? `${m} min ago` : `il y a ${m} min` : e ? `${Math.floor(m / 60)} h ago` : `il y a ${Math.floor(m / 60)} h`;
  async function charger() { try { const r = await fetch('/api/v2/dernieres'); if (!r.ok) return; const d = await r.json(), l = d.cache ? [] : d.reel ? d.liste : EXEMPLES, avant = habiller.fait; await habiller(d.style !== 'carte'); if (avant !== habiller.fait || d.reel !== charger.reel || JSON.stringify(l) !== JSON.stringify(LISTE)) { charger.reel = d.reel; LISTE = l; i = -1; vus = []; tirer(); ecrire(); placer(); if (T && LISTE[i]) T.imprimer(carte); } else if (LISTE[i]) ecrire(); /* the time goes on */ else if (LISTE.length) { tirer(); ecrire(); placer(); } } catch { /* offline: as it was */ } }
  function ecrire() {
    if (!LISTE[i]) return; const e = en(), { qui: q, plat, ville, photo } = vue(LISTE[i], e); carte.setAttribute('aria-label', e ? 'Recent orders' : 'Commandes récentes'); if (img.getAttribute('src') !== photo) img.src = photo;
    qui.textContent = q; quoi.textContent = plat;
    if (T) { img.style.objectPosition = /carte-photo/.test(photo) ? '50% 72%' : ''; /* below the title printed on the menu pictures */ /* an example has an invented number; a real order never shows its own */ carte.querySelector('.tk-n').textContent = charger.reel ? e ? 'Order' : 'Commande' : `Ticket N° ${String(no).padStart(3, '0')}`; ou.innerHTML = ville === 'Sophia Antipolis' ? 'Sophia<i> Antipolis</i>' : ''; if (!ou.innerHTML) ou.textContent = ville;
      const auj = M && M.jour === paris(Date.now()).jour; heure.textContent = M ? `${auj ? '' : e ? 'Yest. ' : 'Hier '}${deMin(M.min)}` : ''; carte.querySelector('.tk-age').textContent = M ? depuis(age(), e) : ''; const b = carte.querySelector('.tk-son'); if (b) { b.title = e ? 'Printer sound' : 'Son de l’imprimante'; b.setAttribute('aria-label', b.title); } return tenir(); }
    ou.textContent = `${e ? 'in' : 'à'} ${ville}`;
    heure.hidden = !M; if (M) { const auj = M.jour === paris(Date.now()).jour; heure.innerHTML = `${depuis(age(), e)}<i> · ${auj ? e ? 'today' : 'aujourd’hui' : e ? 'yesterday' : 'hier'} ${deMin(M.min)}</i>`; heure.dateTime = `${M.jour}T${deMin(M.min)}`; } }
  async function suivante() {
    setTimeout(suivante, ATTENTE()); if (carte.hidden || main || D.hidden || LISTE.length < 2) return; tirer(); if (!LISTE[i]) return placer(); const p = new Image(); p.src = vue(LISTE[i]).photo; await p.decode().catch(() => { /* shown without waiting */ }); const l = carte.firstChild;
    if (T) return T.imprimer(carte, () => { ecrire(); placer(); }); if (CALME) return ecrire(); l.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-60px)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => { ecrire(); l.animate([{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }; }
  /* computers: bottom left corner, in the margin beside the panel (.dc-coin). Margin too narrow: left of the decorations (of the video when there are none), above the panel.
     Phones, or no room there either: the slim strip above the page. In the corner it makes way for the footer */
  function placer() { caser(); dispatchEvent(new Event('mb-carte')); /* js/bonshommes.js */ }
  function caser() {
    const c = D.getElementById('contenu'); if (!c) return; if (bande.nextElementSibling !== c) c.before(bande); bande.hidden = !LISTE[i]; if (bande.hidden) return;
    const W = H.clientWidth, r = e => { const q = e?.getBoundingClientRect(); return q && q.height > 60 ? q : null; }, film = r(D.querySelector('.ms-haut .ms-place')), haut = r(D.querySelector('.ms-haut')), bijou = r(D.querySelector('.th-cotes:not(.th-coin) img')), bloc = haut || r(D.querySelector('.v2-une:not(.th-hors),.th-diapo:not(.th-hors),#intro-v3')), z = bijou || film;
    const marge = bloc ? bloc.left : 0, coin = W >= 1000 && marge >= 226, libre = z ? z.left : 0, cote = W >= 1000 && !coin && !!haut && libre >= 224, petit = W < 1000 || (!!bloc && !coin && !cote); carte.querySelector('.tk')?.classList.toggle('tk-mini', petit || cote); carte.querySelector('.tk')?.classList.toggle('tk-etroit', cote); /* left of the video there is no room for the tall one and the snowman: he stands on the slim one */ bande.classList.toggle('dc-petit', petit); carte.classList.toggle('dc-coin', coin); carte.hidden = !petit && !coin && !cote; if (petit || carte.hidden) { carte.removeAttribute('style'); return tenir(); }
    const l = Math.round(T && coin ? /* wider (owner, 31 Dec 2026, red box on the receipt) */ Math.min(236, marge - 30, Math.max(190, innerHeight * .31)) : coin ? Math.min(268, marge - 30) : Math.min(300, libre - 28)); carte.classList.toggle('dc-serre', l < 270); carte.style.cssText = `width:${l}px;left:16px`; if (cote) carte.style.top = Math.round(haut.bottom + scrollY - carte.offsetHeight - 24) + 'px'; tenir(); pied(); }
  function pied() { const f = D.querySelector('footer'); carte.classList.toggle('dc-loin', carte.classList.contains('dc-coin') && !!f && f.getBoundingClientRect().top < innerHeight); }
  const partir = () => { bande.append(carte); placer(); charger(); setInterval(() => { if (!D.hidden) charger(); }, 60000); for (const e of ['mb-place', 'resize', 'load']) addEventListener(e, placer); D.addEventListener('mb-vue', placer); addEventListener('scroll', pied, { passive: true }); if (window.ResizeObserver) new ResizeObserver(placer).observe(D.body);
    carte.onpointerenter = () => { main = true; }; carte.onpointerleave = () => { main = false; }; /* a hand on it: it waits */ new MutationObserver(ecrire).observe(H, { attributes: true, attributeFilter: ['lang'] }); setTimeout(suivante, ATTENTE()); };
  D.body ? partir() : D.addEventListener('DOMContentLoaded', partir);
})();
