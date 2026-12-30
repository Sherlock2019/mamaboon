/* Clock in the header, left of the menu button (owner, 26 Dec 2026, red circle): computers, every page and version, when there is room for it.
   It shows the visitor's own time; when the shops' time is another one, pointing at it gives that time too. */
(() => {
  const D = document, H = D.documentElement; if (/(^|\.)kiosk\./i.test(location.hostname) || new URLSearchParams(location.search).get('kiosque') === '1') return;
  const h = D.createElement('div'); h.className = 'hl'; h.hidden = true; h.setAttribute('role', 'img');
  h.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="hl-o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".4" stop-color="#f7c934"/><stop offset="1" stop-color="#a8730f"/></linearGradient><radialGradient id="hl-f" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#fffdf4"/><stop offset=".7" stop-color="#fceed0"/><stop offset="1" stop-color="#e6cf9c"/></radialGradient></defs>
    <circle cx="50" cy="50" r="49" fill="url(#hl-o)"/><circle cx="50" cy="50" r="43.500" fill="#032F17"/><circle cx="50" cy="50" r="41.500" fill="url(#hl-f)"/>${Array.from({ length: 12 }, (_, i) => `<path d="M50 ${i % 3 ? '12.500V16.500' : '12V19.500'}" transform="rotate(${i * 30} 50 50)" stroke="${i % 3 ? '#8a9a86' : '#075e45'}" stroke-width="${i % 3 ? 2 : 4}" stroke-linecap="round"/>`).join('')}
    <text x="50" y="74" text-anchor="middle"></text><g stroke-linecap="round"><path class="hl-h" d="M50 55V29" stroke="#032F17" stroke-width="5.500"/><path class="hl-m" d="M50 57V18" stroke="#075e45" stroke-width="3.600"/><path class="hl-s" d="M50 60V15" stroke="#d9202a" stroke-width="1.500"/></g><circle cx="50" cy="50" r="4" fill="#d9202a"/><circle cx="50" cy="50" r="1.500" fill="#fff0b8"/></svg>`;
  const [ah, am, as, txt] = ['.hl-h', '.hl-m', '.hl-s', 'text'].map(q => h.querySelector(q)), heure = (d, z) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', ...(z ? { timeZone: z } : {}) }).format(d); let dit = '';
  function battre() {
    if (D.hidden) return; if (!h.isConnected) placer(); if (h.hidden) return; const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, t = (e, a) => e.setAttribute('transform', `rotate(${a.toFixed(1)} 50 50)`); t(as, s * 6); t(am, m * 6); t(ah, (d.getHours() % 12 + m / 60) * 30);
    const ici = heure(d), la = heure(d, 'Europe/Paris'), en = /^en/.test(H.lang), x = (en ? `Local time: ${ici}` : `Heure locale : ${ici}`) + (ici === la ? '' : en ? ` · in our shops: ${la}` : ` · dans nos boutiques : ${la}`); if (x !== dit) { dit = x; txt.textContent = ici; h.title = x; h.setAttribute('aria-label', x); } }
  /* between the edge of the screen and the first thing of the header */
  function placer() {
    /* a page may keep a place for it: the counter app's header (owner, 30 Dec 2026) */ const z = D.querySelector('[data-horloge]'); if (z) { h.hidden = false; h.style.cssText = ''; if (h.parentNode !== z) z.append(h); return; }
    const b = D.querySelector('.v2-tete .v2-barre,.tete'), tete = b?.closest('.v2-tete') || b, premier = b && [...b.children].find(e => e !== h && e.getClientRects().length); h.hidden = !premier || H.clientWidth < 1000; if (h.hidden) return; if (h.parentNode !== tete) tete.append(h);
    const t = b.getBoundingClientRect(), q = premier.getBoundingClientRect(), libre = q.left, c = Math.min(78, t.height - 14, libre - 8); h.hidden = c < 44; h.style.cssText = `width:${Math.round(c)}px;height:${Math.round(c)}px;left:${Math.round(Math.max(6, libre - c - 22))}px;top:${Math.round(t.top - tete.getBoundingClientRect().top + (t.height - c) / 2)}px`; }
  const partir = () => { const f = () => { placer(); battre(); }; f(); for (const e of ['resize', 'load', 'mb-place']) addEventListener(e, f); D.addEventListener('visibilitychange', battre); setInterval(battre, 1000); };
  D.readyState === 'loading' ? D.addEventListener('DOMContentLoaded', partir) : partir();
})();
