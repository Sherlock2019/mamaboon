/* NOT LOADED since 1 Jan 2027, 11:29 (owner: « in v5 we dont have the banner », nor in V4): the greeting video and the two pictures of the top carousel say it. To bring it back: its line in index.html, after js/neige.js. */
/* New Year greeting on the home page (owner, 1 Jan 2027: « 2026, then sliding to the left, Happy Tasty New 2027 in the middle », then « move it here, smaller, to fit between the garlands », red box above the video):
   a small banner between the two garlands, under the menu and above the video. The old year slides out to the left once, the greeting comes in from the right and stays. Phones, or no video: a strip across the page, just above it.
   New Year theme only, from 1 January to the theme's last day (server/themes.mjs); the years follow the calendar. It hides nothing and never takes a click. To see it on another day: ?theme=nouvelan.
   Not on the kiosk nor in the mobile app. Less motion asked for on the device: the greeting alone, without sliding. Look: css/theme.css (.an).
   In the language chosen with the flag (owner, same day: « in each language selected »), all those of LANGUES and AUTRES in js/site.js; written here, not by Google Translate. The year always comes after the words. */
(() => {
  const D = document, H = D.documentElement, d = new Date(), u = new URLSearchParams(location.search);
  if (window.MB_THEME?.id !== 'nouvelan' || window.MB_MINI || !/^\/(index\.html)?$/.test(location.pathname) || H.hasAttribute('data-kiosque')) return;
  if (u.get('theme') !== 'nouvelan' && d.getMonth() !== 0) return;
  const an = d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);
  const MOTS = { fr: 'Bonne et savoureuse année', en: 'Happy Tasty New', es: 'Feliz y sabroso', ru: 'Счастливого и вкусного', de: 'Ein frohes, leckeres', it: 'Felice e gustoso', vi: 'Chúc mừng năm mới ngon miệng', ar: 'عام سعيد ولذيذ', bg: 'Щастлива и вкусна', ca: 'Feliç i saborós',
    'zh-CN': '美味新年快乐', 'zh-TW': '美味新年快樂', hr: 'Sretna i ukusna', cs: 'Šťastný a chutný rok', da: 'Godt og lækkert nytår', nl: 'Gelukkig en smakelijk', et: 'Head ja maitsvat uut aastat', fi: 'Hyvää ja herkullista uutta vuotta', el: 'Ευτυχισμένο και νόστιμο', he: 'שנה טובה וטעימה', hi: 'शुभ और स्वादिष्ट नववर्ष',
    hu: 'Boldog és ízletes új évet', id: 'Selamat tahun baru yang lezat', ja: 'おいしい新年を', km: 'រីករាយឆ្នាំថ្មីដ៏ឆ្ងាញ់', ko: '맛있는 새해 복 많이 받으세요', lo: 'ສະບາຍດີປີໃໝ່ແຊບໆ', lv: 'Laimīgu un garšīgu', lt: 'Laimingų ir skanių', no: 'Godt og smakfullt nytt år', fa: 'سال نو خوشمزه مبارک', pl: 'Szczęśliwego i smacznego',
    pt: 'Feliz e saboroso', ro: 'Un an fericit și gustos', sr: 'Срећна и укусна', sk: 'Šťastný a chutný rok', sl: 'Srečno in okusno', sv: 'Gott och smakrikt nytt år', th: 'สวัสดีปีใหม่แสนอร่อย', tr: 'Mutlu ve lezzetli', uk: 'Щасливого і смачного' };
  /* the visitor's choice, as js/site.js keeps it */
  const langue = () => { try { const g = localStorage.getItem('mbg-gt'); if (g && MOTS[g]) return g; return localStorage.getItem('mbg-langue') === 'en' ? 'en' : 'fr'; } catch { return u.get('lang') === 'en' ? 'en' : 'fr'; } };
  const voit = s => [...D.querySelectorAll(s)].find(x => x.getClientRects().length)?.getBoundingClientRect();
  let e = null;
  /* long sentences get smaller until they are whole on the line */
  const ajuster = () => { const p = e.querySelector('.an-neuf'), [m, b] = p.children, l = e.clientWidth - 22; for (let t = e.clientHeight * .62; t > 11; t *= .96) { p.style.fontSize = t.toFixed(1) + 'px'; if (m.offsetWidth + b.offsetWidth + t * .3 <= l) break; } };
  const placer = () => {
    if (!e) return; const v = H.clientWidth >= 700 ? voit('.ms-haut .ms-cadre') : null, c = v && [...D.querySelectorAll('.th-cotes img')].slice(0, 2).map(x => x.getClientRects().length ? x.getBoundingClientRect() : null);
    /* the free line above the video: under the menu, or under the last orders when they are there */
    const h = v ? Math.max(0, ...['.v2-nav', '#menu', '#v2-tete', '.dc-bande', '.v2-rtop'].map(s => voit(s)).filter(r => r && r.bottom <= v.top + 2).map(r => r.bottom)) : 0, libre = v ? Math.min(v.top - h, 64) - 8 : 0;
    if (v && libre >= 30) { if (e.parentNode !== D.body) D.body.append(e); e.classList.remove('an-bande');
      /* 288/470 and 70/473: where the branches end in their pictures, as in js/theme.js */
      const g = c?.[0] ? Math.max(v.left, c[0].left + c[0].width * 288 / 470 + 6) : v.left, r = c?.[1] ? Math.min(v.right, c[1].left + c[1].width * 70 / 473 - 6) : v.right;
      Object.assign(e.style, { left: Math.round(g + scrollX) + 'px', top: Math.round(v.top + scrollY - libre - 4) + 'px', width: Math.round(r - g) + 'px', height: Math.round(libre) + 'px' });
    } else { const z = D.querySelector('#contenu'); if (!z) return; /* first inside the content: the last orders (js/dernieres.js) keep the place just before it, and two that want the same place push each other for ever */ if (z.firstElementChild !== e) z.prepend(e); e.classList.add('an-bande'); e.removeAttribute('style'); }
    ajuster();
  };
  const partir = () => {
    e?.remove(); const l = langue(), mots = MOTS[l]; e = D.createElement('div'); e.className = 'an notranslate'; e.translate = false; e.lang = l; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${mots} ${an}`);
    /* fireworks behind the words: place in % of the banner, size, colour, start in seconds */
    const feu = ([x, y, t, k, q]) => `<svg class="an-feu" viewBox="-50 -50 100 100" aria-hidden="true" style="left:${x}%;top:${y}%;--t:${t}px;--c:${k};--q:${q}s"><path d="${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r = i % 2 ? 34 : 47, p = z => (Math.cos(a) * z).toFixed(1) + ' ' + (Math.sin(a) * z).toFixed(1); return 'M' + p(r * .4) + 'L' + p(r); }).join('')}"/></svg>`;
    e.innerHTML = [[7, 45, 40, '#f7c934', 3], [93, 50, 44, '#ff6b5e', 3.4], [50, 40, 46, '#8fc7ff', 3.8], [28, 60, 36, '#fff3c0', 4.2], [74, 55, 40, '#f7c934', 4.6]].map(feu).join('')
      + `<b class="an-vieux">${an - 1}</b><p class="an-neuf" dir="${/^(ar|he|fa)$/.test(l) ? 'rtl' : 'ltr'}"><span>${mots}</span> <b>${an}</b></p>`;
    D.body.append(e); placer();
  };
  window.mbAnNeuf = { partir, MOTS }; /* server/test-accueil-video.mjs */
  for (const x of ['mb-place', 'resize', 'load']) addEventListener(x, placer); D.fonts?.ready.then(placer);
  /* the big pictures of the top carousel (js/chanson.js, placerI) hide it: its film starts again when they make way for the video */
  let cache = false; new MutationObserver(() => { const c = H.classList.contains('ms-plein-haut'); if (cache && !c && e && !e.classList.contains('an-bande')) partir(); cache = c; }).observe(H, { attributes: true, attributeFilter: ['class'] });
  /* the page first, and only when somebody is looking */
  const voir = () => { if (D.hidden) D.addEventListener('visibilitychange', voir, { once: true }); else setTimeout(partir, 500); };
  D.readyState === 'complete' ? voir() : addEventListener('load', voir, { once: true });
})();
