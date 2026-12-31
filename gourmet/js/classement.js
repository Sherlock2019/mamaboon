/* Sales ranking on the Boon OS page (owner, 31 Dec 2026: « top boutiques sales, top 10 sales per day week month year, top hours and days,
   bottom 10 »). calcul() is plain arithmetic on the sales lines { d: ISO time, j: Paris day, p: dish, q, m: cents incl. VAT, b: shop }; carte() draws it. */
(() => {
  const PER = { jour: 'Aujourd’hui', semaine: 'Cette semaine', mois: 'Ce mois', annee: 'Cette année' }, BTQ = { sophia: ['Sophia Antipolis', '#257de0'], antibes: ['Antibes', '#f47230'] };
  const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], COURT = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  const plus = (j, n) => new Date(Date.parse(j + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), jw = j => (new Date(j + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const debut = (p, a) => p === 'jour' ? a : p === 'semaine' ? plus(a, -jw(a)) : p === 'mois' ? a.slice(0, 8) + '01' : a.slice(0, 5) + '01-01';
  const cle = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const HP = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' });
  const btq = l => l.b === 'antibes' ? 'antibes' : 'sophia';
  const calcul = (ventes, { auj, periode = 'mois', boutique = 'deux', plats = [] }) => {
    const de = debut(periode, auj), dans = (l, d) => l.j >= d && l.j <= auj, vue = l => boutique === 'deux' || btq(l) === boutique;
    const P = ventes.filter(l => dans(l, de)), S = Object.keys(BTQ).map(b => ({ b, m: 0, q: 0 })), D = new Map();
    for (const l of P) { const s = S.find(x => x.b === btq(l)); s.m += l.m; s.q += l.q; if (!vue(l)) continue; const k = cle(l.p), x = D.get(k) || { p: l.p, m: 0, q: 0 }; x.m += l.m; x.q += l.q; D.set(k, x); }
    const R = [...D.values()].sort((a, b) => b.m - a.m || b.q - a.q || a.p.localeCompare(b.p)), top = R.slice(0, 10), bas = R.slice(10).slice(-10).reverse(); /* never the same dish in both lists */
    /* best hours: the chosen period; lines without a time of day (some till files) are left out. Best days: an average per day with sales, on four weeks at least */
    const H = Array(24).fill(0); let sansHeure = 0; for (const l of P) if (vue(l)) { const h = HP.format(new Date(l.d)); if (h === '00:00:00' || /T00:00:00(\.000)?Z$/.test(l.d)) sansHeure++; else H[+h.slice(0, 2)] += l.m; }
    const de4 = plus(auj, -27), deJ = de < de4 ? de : de4, T = Array(7).fill(0), N = T.map(() => new Set()); for (const l of ventes) if (dans(l, deJ) && vue(l)) { T[jw(l.j)] += l.m; N[jw(l.j)].add(l.j); }
    return { de, fin: auj, shops: S.sort((a, b) => b.m - a.m), total: S.reduce((t, x) => t + x.m, 0), top, bas, vendus: R.length, sans: plats.filter((n, i) => !D.has(cle(n)) && plats.findIndex(x => cle(x) === cle(n)) === i), heures: H, sansHeure, jours: T.map((x, i) => N[i].size ? x / N[i].size : 0), deJ }; };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), eur = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }), fr = j => j.split('-').reverse().join('/'), nb = q => (Math.round(q * 100) / 100).toLocaleString('fr-FR');
  const liste = (L, max, cl = '') => `<ol class="cl-l ${cl}">${L.map(x => `<li title="${esc(x.p)} : ${eur(x.m)}, ${nb(x.q)} vendus"><span class="cl-n">${esc(x.p)}</span><span class="cl-q">× ${nb(x.q)}</span><b>${eur(x.m)}</b><i><em style="width:${Math.max(1, x.m / max * 100).toFixed(1)}%${x.c ? `;background:${x.c}` : ''}"></em></i></li>`).join('')}</ol>`;
  /* columns: only the best one carries its amount, the others show it on hover; the table underneath gives them all */
  const colonnes = (noms, v, titre, longs) => { const max = Math.max(1, ...v), iM = v.indexOf(Math.max(...v)), W = 640, H = 180, l = W / v.length, bw = Math.min(24, l - 6);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${titre}"><line x1="0" y1="${H - 22}" x2="${W}" y2="${H - 22}" class="base"/>${v.map((x, i) => { const h = x > 0 ? Math.max(2, x / max * (H - 48)) : 0, cx = i * l + l / 2; return `<g><title>${longs[i]} : ${eur(x)}</title><rect x="${(i * l).toFixed(1)}" y="0" width="${l.toFixed(1)}" height="${H - 22}" fill="transparent"/>${h ? `<path d="M${(cx - bw / 2).toFixed(1)} ${H - 22}v${(-h + Math.min(4, h)).toFixed(1)}q0 ${-Math.min(4, h)} 4 ${-Math.min(4, h)}h${(bw - 8).toFixed(1)}q4 0 4 ${Math.min(4, h)}v${(h - Math.min(4, h)).toFixed(1)}z" fill="${i === iM ? '#12693b' : '#8dbb9b'}"/>` : ''}${i === iM && x > 0 ? `<text x="${Math.min(W - 40, Math.max(40, cx)).toFixed(1)}" y="${(H - 30 - h).toFixed(1)}" text-anchor="middle" class="cl-max">${eur(x)}</text>` : ''}<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" class="ax">${noms[i]}</text></g>`; }).join('')}</svg>`; };
  const podium = (v, noms) => v.map((x, i) => [x, i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([x, i]) => `<li><span>${noms[i]}</span> <b>${eur(x)}</b></li>`).join('');
  const carte = (ventes, { auj, periode, boutique, plats }) => { const c = calcul(ventes, { auj, periode, boutique, plats }), bt = (at, o, v) => Object.entries(o).map(([k, n]) => `<button type="button" data-${at}="${k}" aria-pressed="${v === k}">${n}</button>`).join('');
    /* the hours shown: 7 h to 22 h, wider when something was sold outside them */
    const vus = c.heures.map((x, h) => x > 0 ? h : -1).filter(h => h >= 0), h0 = Math.min(7, ...vus), h1 = Math.max(22, ...vus), hs = Array.from({ length: h1 - h0 + 1 }, (_, i) => h0 + i), hv = hs.map(h => c.heures[h]), maxD = Math.max(1, c.top[0]?.m || 0), maxB = Math.max(1, ...c.bas.map(x => x.m));
    const vide = '<p class="aide">Aucune vente sur cette période.</p>';
    return `<section class="carte db cl" id="b-classement"><div class="g-tete"><h2>Classement des ventes</h2><div class="rang"><span class="v-per" role="group" aria-label="Boutique">${bt('cl-b', { deux: 'Toutes', sophia: 'Sophia', antibes: 'Antibes' }, boutique)}</span><span class="v-per" role="group" aria-label="Période">${bt('cl-p', PER, periode)}</span></div></div>
      <p class="aide"><span>Du ${fr(c.de)} au ${fr(c.fin)}, montants TTC.</span> <span>Ventes du site, de la borne et des fichiers de caisse importés dans l’onglet Ventes.</span></p>
      <div class="cl-g">
        <article class="cl-c cl-large"><h3>Boutiques qui vendent le plus</h3>${c.total ? liste(c.shops.map(x => ({ p: BTQ[x.b][0], q: x.q, m: x.m, c: BTQ[x.b][1] })), Math.max(1, c.shops[0].m), 'cl-s') : vide}</article>
        <article class="cl-c" id="cl-top"><h3>Top 10 des plats</h3>${c.top.length ? liste(c.top, maxD) : vide}</article>
        <article class="cl-c" id="cl-bas"><h3>Les 10 plats les moins vendus</h3>${c.bas.length ? liste(c.bas, maxB, 'cl-m') : c.top.length ? '<p class="aide">Pas plus de 10 plats vendus sur cette période : ils sont tous dans le top 10.</p>' : vide}${c.sans.length ? `<details class="cl-z"><summary><span>Jamais vendus sur la période :</span> <b>${c.sans.length}</b></summary><p>${c.sans.map(esc).join(' · ')}</p></details>` : ''}</article>
        <article class="cl-c db-fig" id="cl-h"><h3>Meilleures heures</h3>${hv.some(Boolean) ? `<ol class="cl-p">${podium(hv, hs.map(h => `${h} h – ${h + 1} h`))}</ol>${colonnes(hs, hv, 'Ventes par heure', hs.map(h => `${h} h – ${h + 1} h`))}` : vide}${c.sansHeure ? '<p class="aide">Les ventes importées sans heure ne sont pas comptées ici.</p>' : ''}</article>
        <article class="cl-c db-fig" id="cl-j"><h3>Meilleurs jours</h3>${c.jours.some(Boolean) ? `<ol class="cl-p">${podium(c.jours, JOURS)}</ol>${colonnes(COURT, c.jours, 'Ventes moyennes par jour', JOURS)}<p class="aide"><span>Moyenne par jour avec des ventes, depuis le ${fr(c.deJ)}.</span></p>` : vide}</article>
      </div></section>`; };
  window.MBClassement = { calcul, carte };
})();
