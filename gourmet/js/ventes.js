/* MamaBoon — admin "Ventes": what sells, what does not, by channel, shop, hour, day and origin.
   Data: the site's own orders + CSV files exported from the till or delivery platforms, or clearly labelled demo data.
   The AI analyst receives only the totals shown here (never a customer's name, e-mail or phone). */
(() => {
  const A = () => window.MB_ADMIN;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const eur = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const nbf = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const fJ = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
  const fH = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' });
  const auj = () => fJ.format(new Date());
  const plus = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const ecart = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
  const norm = s => String(s).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const prep = x => { if (x.j) return x; x.j = fJ.format(new Date(x.d)); x.h = Number(fH.format(new Date(x.d))) % 24; x.w = (new Date(x.j + 'T12:00:00Z').getUTCDay() + 6) % 7; return x; };
  /* channels, neutral for any client (owner, 3 Dec 2026): any till or delivery platform; old 'zelty' imports keep their name */
  const CANAUX = { site: 'Site web', pos: 'Caisse MamaBoon', zelty: 'Zelty', lightspeed: 'Lightspeed', sumup: 'SumUp / Tiller', square: 'Square', innovorder: 'Innovorder', caisse: 'Autre caisse', uber: 'Uber Eats', deliveroo: 'Deliveroo', autre: 'Autre' };
  const BOUT = window.MB_BTQ ||= { antibes: 'Antibes', sophia: 'Sophia Antipolis' }; /* filled by admin.js with the shops of the back office */
  const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const PERIODES = [['1', 'Aujourd’hui'], ['hier', 'Hier'], ['semaine', 'Cette semaine'], ['mois', 'Ce mois'], ['trimestre', 'Ce trimestre'], ['annee', 'Cette année'], ['debut', 'Depuis le début'], ['3', '3 jours'], ['7', '7 jours'], ['30', '30 jours'], ['perso', 'Dates']];
  /* the shop summary table: these periods side by side */
  const RESUME = [['1', 'Aujourd’hui'], ['semaine', 'Cette semaine'], ['mois', 'Ce mois'], ['trimestre', 'Ce trimestre'], ['annee', 'Cette année'], ['debut', 'Depuis le début']];
  const DEBUT_DEMO = '2025-06-01';
  /* formulas sold on the site as separate lines: a dish + a water in the same order (estimate) */
  const FORM = [['Midi Bánh mì', ['banhmi-0', 'banhmi-1', 'banhmi-2']], ['Midi Cơm', ['coms-0', 'coms-2']], ['Midi Boon Saïgon', ['boons-1']]];
  const SUGG = ['Quels plats marchent le mieux, et lesquels retirer ?', 'Quelle formule fonctionne, laquelle non ?', 'Quel canal de vente développer ?', 'Quels créneaux sont faibles et que tester ?', 'Comparez Antibes et Sophia Antipolis.'];
  const V = { per: '7', de: '', a: '', bout: '', canal: '', demo: false, reel: null, imports: [], ia: {}, chat: [], modeles: [], csv: null };

  /* ── data ── */
  const charger = async () => { const r = await A().api(`ventes?de=2015-01-01&a=${auj()}`); V.reel = r.lignes.map(prep); V.imports = r.imports; V.ia = r.ia; };
  let demoL = null;
  const demo = () => {
    if (demoL) return demoL;
    let g = 20261202; const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647;
    const pick = l => { let r = rnd() * l.reduce((a, x) => a + x.w, 0); for (const x of l) if ((r -= x.w) <= 0) return x; return l[0]; };
    const POIDS = { 'boons-1': 9, 'boons-2': 7, 'banhmi-2': 8, 'banhmi-1': 7, 'banhmi-0': 5, 'coms-0': 6, 'boons-3': 5, 'boons-0': 4, 'coms-2': 3, 'coms-3': 1.5, 'coms-1': 1.2, 'banhmi-3': 3.5, 'entrees-1': 4, 'entrees-0': 1.5, 'desserts-1': 2.5, 'desserts-0': 0.8, 'jour-0': 2.5, 'menu-banhbao': 3, 'aussi-1': 0.6 };
    const P = (A().etat().produits || []).filter(p => p.rayon === 'trattoria' && p.prix && !p.masque && !/^(e[qbed]-|menu-mango|t-)/.test(p.id));
    const plats = P.filter(p => p.sous !== 'boissons' && p.sous !== 'aussi' || p.id === 'aussi-1').map(p => ({ ...p, w: POIDS[p.id] ?? 0.4 }));
    const boissons = P.filter(p => p.sous === 'boissons').map(p => ({ ...p, w: p.id === 'boissons-0' ? 6 : /bacho/i.test(p.nom) ? 0.5 : 1 }));
    const SRC = [['google', 40], ['direct', 25], ['instagram', 18], ['qr-hotels', 9], ['facebook', 5], ['mamaboon.fr', 3]].map(([v, w]) => ({ v, w }));
    const L = [], j0 = auj(), jours = ecart(DEBUT_DEMO, j0);
    if (!plats.length) return (demoL = L);
    for (let i = 0; i <= jours; i++) {
      const j = plus(j0, -i), w = (new Date(j + 'T12:00:00Z').getUTCDay() + 6) % 7, [y, mo, dd] = j.split('-').map(Number);
      for (const b of ['antibes', 'sophia']) {
        if (b === 'antibes' ? w < 1 || w > 5 : w > 4) continue;
        const n = Math.round((b === 'antibes' ? 34 : 26) * (0.75 + rnd() * 0.5) * (w >= 4 ? 1.15 : 1) * (0.7 + 0.3 * (1 - i / jours)) * ([6, 7].includes(Number(j.slice(5, 7))) && b === 'antibes' ? 1.25 : 1));
        for (let k = 0; k < n; k++) {
          const c = rnd() < 0.14 ? 'site' : b === 'antibes' && rnd() < 0.3 ? 'uber' : 'zelty', soir = b === 'antibes' && rnd() < 0.28;
          const H = soir ? 18 + Math.floor(rnd() * 3) : 11 + Math.floor(rnd() * 2.2 + rnd() * 1.3), d = new Date(Date.UTC(y, mo - 1, dd, H - 1, Math.floor(rnd() * 4) * 15)).toISOString();
          const cmd = `DEMO-${b}-${i}-${k}`, lot = new Map(), add = (p, q = 1) => { const x = lot.get(p.id) || { p, q: 0 }; x.q += q; lot.set(p.id, x); };
          const nb = 1 + (rnd() < 0.25 ? 1 : 0) + (rnd() < 0.07 ? 2 : 0);
          for (let t = 0; t < nb; t++) { add(pick(plats)); if (rnd() < 0.55) add(pick(boissons)); }
          if (c === 'site' && rnd() < 0.03) { const e = P.find(p => p.id === 'banhmi-1'); if (e) lot.set('eq', { p: { id: 'eq-banhmi-1', nom: 'Midi Bánh mì Hoï An poulet, menu équipe', prix: 12.06 }, q: 4 + 2 * Math.floor(rnd() * 3) }); }
          const src = c === 'site' ? pick(SRC).v : '', lg = c === 'site' && b === 'antibes' && rnd() < 0.2 ? 'en' : 'fr';
          for (const { p, q } of lot.values()) L.push(prep({ d, b, c, id: p.id, p: p.nom, q, m: Math.round(p.prix * 100) * q, cmd, src, lg }));
        }
      }
    }
    return (demoL = L);
  };
  const periode = (per = V.per, l = null) => {
    const t = auj(), [y, mo] = t.split('-').map(Number);
    if (per === 'semaine') { const w = (new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7; return [plus(t, -w), t]; }
    if (per === 'mois') return [t.slice(0, 8) + '01', t];
    if (per === 'trimestre') return [`${y}-${String(Math.floor((mo - 1) / 3) * 3 + 1).padStart(2, '0')}-01`, t];
    if (per === 'annee') return [y + '-01-01', t];
    if (per === 'debut') { const d = l || (V.demo ? demo() : V.reel); let m = t; for (const x of d) if (x.j < m) m = x.j; return [m, t]; }
    if (per !== V.per) return [t, t];
    if (V.per === 'perso' && /^\d{4}-\d{2}-\d{2}$/.test(V.de) && /^\d{4}-\d{2}-\d{2}$/.test(V.a)) return V.de <= V.a ? [V.de, V.a] : [V.a, V.de];
    if (per === 'hier') return [plus(t, -1), plus(t, -1)];
    const n = Number(V.per) || 7; return [plus(t, -(n - 1)), t];
  };
  const filtrer = (l, de, a) => l.filter(x => x.j >= de && x.j <= a && (!V.bout || x.b === V.bout) && (!V.canal || x.c === V.canal));
  const cleCmd = x => x.c + '|' + (x.cmd || x.d);
  const agg = l => {
    const r = { ca: 0, art: 0, cmds: new Set(), plats: new Map(), canaux: {}, bout: {}, h: Array(24).fill(0), w: Array(7).fill(0), src: {}, lg: {}, jours: {} };
    for (const x of l) {
      const c = cleCmd(x); r.ca += x.m; r.art += x.q; r.cmds.add(c);
      const k = norm(x.p), p = r.plats.get(k) || { nom: x.p, q: 0, m: 0 }; p.q += x.q; p.m += x.m; r.plats.set(k, p);
      for (const [o, v] of [[r.canaux, x.c], [r.bout, x.b]]) { const e = (o[v] ||= { m: 0, cmds: new Set() }); e.m += x.m; e.cmds.add(c); }
      r.h[x.h] += x.m; r.w[x.w] += x.m; r.jours[x.j] = (r.jours[x.j] || 0) + x.m;
      if (x.c === 'site') { (r.src[x.src || 'direct'] ||= new Set()).add(c); (r.lg[x.lg || 'fr'] ||= new Set()).add(c); }
    }
    r.n = r.cmds.size; r.panier = r.n ? Math.round(r.ca / r.n) : 0; return r;
  };
  const menus = l => {
    const t = { 'Petit midi': 0, 'Midi Bánh mì': 0, 'Midi Cơm': 0, 'Midi Boon Saïgon': 0, 'Menus Équipe (repas)': 0 }, groupes = new Map(); let mango = 0;
    for (const x of l) {
      const n = norm(x.p);
      if (x.id === 'menu-banhbao' || /^(petit midi|menu banh bao)/.test(n)) t['Petit midi'] += x.q;
      else if (/^eq-/.test(x.id || '') || /menu equipe/.test(n)) t['Menus Équipe (repas)'] += x.q;
      else if (x.id === 'menu-mango') mango += x.q;
      else if (!x.id && /^midi banh mi/.test(n)) t['Midi Bánh mì'] += x.q;
      else if (!x.id && /^midi com/.test(n)) t['Midi Cơm'] += x.q;
      else if (!x.id && /^midi boon/.test(n)) t['Midi Boon Saïgon'] += x.q;
      if (x.c === 'site' || x.c === 'pos') { const k = cleCmd(x); (groupes.get(k) || groupes.set(k, []).get(k)).push(x); }
    }
    for (const g of groupes.values()) { const q = ids => g.filter(x => ids.includes(x.id)).reduce((a, x) => a + x.q, 0); let eau = q(['boissons-0']); for (const [nom, ids] of FORM) { const m = Math.min(q(ids), eau); t[nom] += m; eau -= m; } }
    const formules = t['Petit midi'] + t['Midi Bánh mì'] + t['Midi Cơm'] + t['Midi Boon Saïgon'];
    return { t, mango, formules };
  };

  /* ── charts: one hue, value printed on every bar, hover gives the same text ── */
  /* colours: magnitude = one-hue ramp (green for best sellers, orange for least sold, warm for time);
     identity = fixed validated palette (channels, origins). Every bar keeps its printed label and value. */
  const mix = (a, b, t) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - t) + parseInt(b.slice(1 + i, 3 + i), 16) * t).toString(16).padStart(2, '0')).join('');
  const RANG = t => t < 0.5 ? mix('#1e8e3e', '#1f5fc4', t * 2) : mix('#1f5fc4', '#c62828', (t - 0.5) * 2), CHAUD = t => t < 0.5 ? mix('#fed27a', '#f47230', t * 2) : mix('#f47230', '#9b1c1c', (t - 0.5) * 2);
  const COUL_CANAL = { site: '#f47230', zelty: '#257de0', uber: '#00b894', deliveroo: '#ee7fac', lightspeed: '#008a17', sumup: '#6a4ce2', square: '#8c8c8c', innovorder: '#8c8c8c', caisse: '#8c8c8c', autre: '#f2a600' };
  const coulSrc = k => ({ google: '#257de0', direct: '#8c8c8c', instagram: '#ee7fac', facebook: '#6a4ce2', 'mamaboon.fr': '#f47230' })[k] || (/^qr/.test(k) ? '#f2a600' : '#00b894');
  const barres = (rows, val, lib, coul = () => 'var(--vert2)') => { const max = Math.max(1, ...rows.map(val)); return rows.length ? `<ul class="vb-l">${rows.map(r => `<li title="${esc(r.nom + ' : ' + lib(r))}"><span class="vb-nom">${esc(r.nom)}</span><span class="vb-barre"><i style="width:${(val(r) / max * 100).toFixed(1)}%;background:${coul(r, val(r) / max)}"></i></span><span class="vb-val">${esc(lib(r))}</span></li>`).join('')}</ul>` : '<p class="aide">Aucune vente sur la période.</p>'; };
  const colonnes = (vals, noms, fmt, etiquettes = true) => { const max = Math.max(1, ...vals), pas = Math.ceil(vals.length / 16); return `<div class="vb-cols" style="--n:${vals.length}" role="img" aria-label="${esc(noms.map((x, i) => x + ' ' + fmt(vals[i])).join(', '))}">${vals.map((v, i) => `<div class="vb-col" title="${esc(noms[i] + ' : ' + fmt(v))}"><span class="vb-v">${etiquettes && v ? esc(fmt(v)) : ''}</span><i style="height:${(v / max * 100).toFixed(1)}%;background:${CHAUD(v / max)}"></i><span class="vb-x">${i % pas ? '' : esc(noms[i])}</span></div>`).join('')}</div>`; };
  const court = c => c >= 100000 ? Math.round(c / 100000) + ' k€' : Math.round(c / 100) + ' €';
  const delta = (a, b) => !b ? '<small>Pas de période précédente à comparer</small>' : `<small class="${a >= b ? 'up' : 'down'}">${a >= b ? '+' : ''}${Math.round((a - b) / b * 100)} % vs période précédente</small>`;

  /* ── page ── */
  function vue() {
    A().cadre(`<div class="ia-barre" id="ia-barre"></div><h1>Ventes</h1>
      <div class="v-filtres" role="group" aria-label="Filtres"><div class="v-per">${PERIODES.map(([k, t]) => `<button type="button" data-per="${k}" aria-pressed="${V.per === k}">${t}</button>`).join('')}</div>
        <span class="v-dates"${V.per === 'perso' ? '' : ' hidden'}><label>Du <input type="date" id="v-de" value="${V.de}"></label><label>au <input type="date" id="v-a" value="${V.a}"></label></span>
        <label>Boutique <select id="v-b"><option value="">Toutes</option>${Object.entries(BOUT).map(([k, v]) => `<option value="${k}"${V.bout === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Canal <select id="v-c"><option value="">Tous</option>${Object.entries(CANAUX).map(([k, v]) => `<option value="${k}"${V.canal === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="bascule"><input type="checkbox" id="v-demo"${V.demo ? ' checked' : ''}> Données de démonstration</label>
        <span class="v-export"><button type="button" id="x-import">Importer un CSV</button><button type="button" id="x-csv">Exporter en CSV</button><button type="button" id="x-compta" title="Taux de TVA par défaut à valider par votre expert-comptable : 10 % plats et boissons sans alcool, 20 % alcool, 5,5 % épicerie">Export comptable</button></span></div>
      <div id="v-corps"><p class="aide">Chargement…</p></div><div id="v-import"></div><div id="v-ia"></div>`);
    $('main').classList.add('large');
    $$('[data-per]').forEach(b => { b.onclick = () => { V.per = b.dataset.per; $$('[data-per]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.v-dates').hidden = V.per !== 'perso'; if (V.per === 'perso' && !V.de) { V.a = auj(); V.de = plus(V.a, -13); $('#v-de').value = V.de; $('#v-a').value = V.a; } dessiner(); }; });
    $('#v-de').onchange = e => { V.de = e.target.value; dessiner(); }; $('#v-a').onchange = e => { V.a = e.target.value; dessiner(); };
    $('#v-b').onchange = e => { V.bout = e.target.value; dessiner(); }; $('#v-c').onchange = e => { V.canal = e.target.value; dessiner(); };
    $('#v-demo').onchange = e => { V.demo = e.target.checked; dessiner(); majIA(); };
    $('#x-csv').onclick = () => exporter(false); $('#x-compta').onclick = () => exporter(true);
    $('#x-import').onclick = () => { const d = $('.v-imp-bloc'); if (!d) return; d.open = true; d.scrollIntoView({ block: 'start' }); setTimeout(() => $('#i-f') && $('#i-f').focus(), 300); };
    /* the admin bar and the AI bar stay at the top: the AI bar sits right under the admin bar */
    const ent = $('#app>header'), haut = () => document.documentElement.style.setProperty('--haut-entete', ent.offsetHeight + 'px'); haut(); if (!window.__mbHaut) { window.__mbHaut = new ResizeObserver(haut); } window.__mbHaut.disconnect(); window.__mbHaut.observe(ent);
    A().action(async () => { if (!V.reel) await charger(); dessiner(); majImport(); majIA(); })();
  }

  function dessiner() {
    if (!V.reel) return;
    const tout = V.demo ? demo() : V.reel, [de, a] = periode(V.per, tout), L = ecart(de, a) + 1, [pde, pa] = V.per === 'debut' ? ['0000-00-00', '0000-00-00'] : [plus(de, -L), plus(de, -1)];
    const cur = filtrer(tout, de, a), prev = filtrer(tout, pde, pa), r = agg(cur), p = agg(prev), mn = menus(cur);
    const carteP = (A().etat().produits || []).filter(x => x.rayon === 'trattoria' && x.prix && !x.masque && !/^(e[qbed]-|menu-mango|t-)/.test(x.id) && (V.demo || x.vendable));
    const vendus = [...r.plats.values()].sort((x, y) => y.q - x.q || y.m - x.m);
    const zero = carteP.filter(x => !r.plats.has(norm(x.nom))).map(x => ({ nom: x.nom, q: 0, m: 0 }));
    const flop = [...zero, ...[...vendus].reverse()].slice(0, 10).sort((x, y) => y.q - x.q || y.m - x.m);
    const jours = Array.from({ length: L }, (_, i) => plus(de, i)), parMois = L > 62;
    const evo = parMois ? (() => { const m = new Map(); for (const j of jours) m.set(j.slice(0, 7), (m.get(j.slice(0, 7)) || 0) + (r.jours[j] || 0)); return [[...m.values()], [...m.keys()].map(k => k.slice(5) + '/' + k.slice(2, 4))]; })() : [jours.map(j => r.jours[j] || 0), jours.map(j => j.slice(8) + '/' + j.slice(5, 7))];
    /* shop summary: every shop and all shops, for the fixed periods (the channel filter applies, not the shop filter) */
    const parBout = [...Object.entries(BOUT), ['', 'Toutes les boutiques']].map(([k, nom]) => ({ nom, k, v: RESUME.map(([per]) => { const [d1, d2] = periode(per, tout), l = tout.filter(x => x.j >= d1 && x.j <= d2 && (!k || x.b === k) && (!V.canal || x.c === V.canal)); return { ca: l.reduce((t, x) => t + x.m, 0), n: new Set(l.map(cleCmd)).size }; }) }));
    V.parBout = parBout;
    const pc = (x, t) => t ? Math.round(x / t * 100) + ' %' : '';
    V.dernier = { de, a, r, p, mn, vendus, zero, cur };
    setTimeout(() => { if ($('#x-compta2')) { $('#x-compta2').onclick = () => exporter(true); $('#x-csv2').onclick = () => exporter(false); } });
    const vide = !cur.length;
    if (!$('#v-corps')) return; /* tab left before the sales came */
    $('#v-corps').innerHTML = `${V.demo ? '<p class="v-demo">Données de démonstration : ventes inventées pour essayer la page. Rien de réel. Décochez la case pour voir vos vraies ventes.</p>' : ''}
      <p class="aide">Du ${new Date(de + 'T12:00:00Z').toLocaleDateString('fr-FR')} au ${new Date(a + 'T12:00:00Z').toLocaleDateString('fr-FR')}${V.bout ? ', ' + BOUT[V.bout] : ''}${V.canal ? ', ' + CANAUX[V.canal] : ''}. Montants TTC.</p>
      ${vide ? `<section class="carte"><h2>Aucune vente sur cette période</h2><p>${V.demo ? 'Essayez une autre période.' : 'Le site n’a pas encore de commande payée ou à payer en boutique sur cette période. Importez les ventes de votre caisse et des plateformes (Uber Eats, Deliveroo…) ci-dessous, ou cochez « Données de démonstration » pour voir la page remplie.'}</p></section>` : `
      <div class="v-kpi"><div><span>Chiffre d’affaires</span><b>${eur(r.ca)}</b>${delta(r.ca, p.ca)}</div><div><span>Commandes</span><b>${nbf(r.n)}</b>${delta(r.n, p.n)}</div><div><span>Panier moyen</span><b>${eur(r.panier)}</b>${delta(r.panier, p.panier)}</div><div><span>Articles vendus</span><b>${nbf(r.art)}</b>${delta(r.art, p.art)}</div></div>
      <section class="carte v-resume"><h2>Ventes par boutique</h2><div class="v-defile"><table class="v-tab"><thead><tr><th>Boutique</th>${RESUME.map(([, t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${parBout.map(b => `<tr${b.k ? '' : ' class="v-tot"'}><td>${esc(b.nom)}</td>${b.v.map((x, i) => `<td data-l="${RESUME[i][1]}"><b>${eur(x.ca)}</b><small>${x.n} cmd</small></td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="aide">${V.canal ? CANAUX[V.canal] + ' seulement. ' : 'Tous les canaux. '}Semaine du lundi à aujourd’hui ; « Depuis le début » = depuis la première vente enregistrée.</p></section>
      ${(() => { const t = { 5.5: 0, 10: 0, 20: 0 }; for (const x of cur) t[TAUX(x)] += x.m; const lig = [5.5, 10, 20].map(k => { const ht = Math.round(t[k] / (1 + k / 100)); return { k, ttc: t[k], ht, tva: t[k] - ht }; }), T = lig.reduce((a, x) => ({ ttc: a.ttc + x.ttc, ht: a.ht + x.ht, tva: a.tva + x.tva }), { ttc: 0, ht: 0, tva: 0 });
        return `<section class="carte v-compta" id="v-compta"><h2>Comptabilité</h2><div class="v-defile"><table class="v-tab"><thead><tr><th>Taux de TVA</th><th>CA TTC</th><th>Base HT</th><th>TVA</th></tr></thead><tbody>${lig.map(x => `<tr><td>${String(x.k).replace('.', ',')} %</td><td>${eur(x.ttc)}</td><td>${eur(x.ht)}</td><td>${eur(x.tva)}</td></tr>`).join('')}<tr class="v-tot"><td>Total</td><td>${eur(T.ttc)}</td><td>${eur(T.ht)}</td><td>${eur(T.tva)}</td></tr></tbody></table></div>
          <p class="aide">Période, boutique et canal choisis au-dessus. Taux par défaut à valider par votre expert-comptable : 10 % plats et boissons sans alcool, 20 % alcool, 5,5 % épicerie. Le journal arrondit au centime jour par jour.</p>
          <div class="rang"><button type="button" class="btn vert" id="x-compta2">Télécharger le journal des ventes (CSV)</button><button type="button" id="x-csv2">Toutes les lignes (CSV)</button></div></section>`; })()}
      <div class="v-grille">
        <section class="carte"><h2>Ce qui se vend le plus</h2>${barres(vendus.slice(0, 10).map((x, i) => ({ ...x, col: RANG(i / 19) })), x => x.q, x => `${nbf(x.q)} · ${eur(x.m)}`, x => x.col)}</section>
        <section class="carte"><h2>Ce qui se vend le moins</h2>${barres(flop.map((x, i) => ({ ...x, col: RANG((10 + i) / 19) })), x => x.q, x => x.q ? `${nbf(x.q)} · ${eur(x.m)}` : 'aucune vente', x => x.col)}<p class="aide">Du plus vendu au moins vendu ; en bas, les plats de la carte sans aucune vente.</p></section>
        <section class="carte"><h2>Menus et formules</h2><table class="v-tab"><thead><tr><th>Menu</th><th>Vendus</th><th>Période précédente</th></tr></thead><tbody>${Object.entries(mn.t).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${nbf(v)}</td><td>${nbf(menus(prev).t[k])}</td></tr>`).join('')}<tr><td>Mama Mango Coco à 3,50 € avec une formule</td><td>${nbf(mn.mango)}${mn.formules ? ` (${pc(mn.mango, mn.formules)} des formules)` : ''}</td><td>${nbf(menus(prev).mango)}</td></tr></tbody></table><p class="aide">Formules du site estimées : un plat de la formule et une eau dans la même commande. Pour les ventes importées (caisse, plateformes), comptées si le fichier importé porte le nom du menu.</p></section>
        <section class="carte"><h2>Canaux de vente</h2>${barres(Object.entries(r.canaux).map(([k, v]) => ({ k, nom: CANAUX[k] || k, m: v.m, n: v.cmds.size })).sort((x, y) => y.m - x.m), x => x.m, x => `${eur(x.m)} · ${pc(x.m, r.ca)} · ${x.n} cmd`, x => COUL_CANAL[x.k] || '#8c8c8c')}<p class="aide">${Object.keys(r.canaux).length < 2 && !V.demo ? 'Importez les fichiers de votre caisse et des plateformes pour comparer les canaux.' : 'Part du chiffre d’affaires et nombre de commandes.'}</p></section>
        <section class="carte"><h2>D’où viennent les clients du site</h2>${barres(Object.entries(r.src).map(([k, v]) => ({ k, nom: k === 'direct' ? 'Accès direct ou inconnu' : k, n: v.size })).sort((x, y) => y.n - x.n), x => x.n, x => `${x.n} cmd`, x => coulSrc(x.k))}<p class="aide">Commandes du site seulement : les caisses et les plateformes ne donnent pas la provenance. Pour un QR code partenaire, utilisez un lien comme <code>${esc(location.origin)}/?src=qr-hotel-nom</code>.${Object.keys(r.lg).length ? ` Langue des commandes : ${Object.entries(r.lg).map(([k, v]) => `${k.toUpperCase()} ${v.size}`).join(', ')}.` : ''}</p></section>
        <section class="carte"><h2>Boutiques</h2><table class="v-tab"><thead><tr><th>Boutique</th><th>CA</th><th>Commandes</th><th>Panier moyen</th></tr></thead><tbody>${Object.entries(r.bout).map(([k, v]) => `<tr><td>${esc(BOUT[k] || k)}</td><td>${eur(v.m)}</td><td>${v.cmds.size}</td><td>${eur(Math.round(v.m / v.cmds.size))}</td></tr>`).join('')}</tbody></table></section>
        <section class="carte"><h2>Chiffre d’affaires par heure</h2>${colonnes(r.h.slice(9, 23), Array.from({ length: 14 }, (_, i) => i + 9 + 'h'), court)}</section>
        <section class="carte"><h2>Chiffre d’affaires par jour de la semaine</h2>${colonnes(r.w, JOURS, court)}</section>
        <section class="carte v-large"><h2>Chiffre d’affaires ${parMois ? 'mois par mois' : 'jour par jour'}</h2>${colonnes(evo[0], evo[1], court, evo[0].length <= 14)}</section>
      </div>`}`;
  }

  /* ── exports: every line, or an accounting journal (day × shop × channel, VAT split). French Excel format. ── */
  const cel = v => { const t = String(v ?? ''); return /[;"\n\r]/.test(t) || /^[=+\-@\t]/.test(t) ? '"' + t.replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""') + '"' : t; };
  const virg = c => (c / 100).toFixed(2).replace('.', ',');
  /* default French rates, to be confirmed by the accountant */
  const TAUX = x => /bi[eè]re|bacho|spritz|cocktail|ap[eé]rol|\bvin\b/i.test(x.p) ? 20 : (x.c === 'site' || x.c === 'pos') && x.id && !/^(e[qbed]-|menu-|t-)/.test(x.id) && !/^[a-z]+-\d+$/.test(x.id) ? 5.5 : 10;
  const telecharger = (nom, lignes) => { const b = new Blob(['﻿' + lignes.map(l => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
  function exporter(compta) {
    const d = V.dernier; if (!d || !d.cur.length) return A().dire('Aucune vente à exporter sur cette période.', false);
    const nom = `${V.demo ? 'DEMO-' : ''}${compta ? 'journal-ventes' : 'ventes'}_${d.de}_${d.a}${V.bout ? '_' + V.bout : ''}${V.canal ? '_' + V.canal : ''}.csv`;
    const l = [...d.cur].sort((x, y) => x.d < y.d ? -1 : 1), heure = x => new Date(x.d).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }), date = j => j.split('-').reverse().join('/');
    if (!compta) return telecharger(nom, [['Date', 'Heure', 'Boutique', 'Canal', 'Article', 'Quantité', 'Montant TTC', 'Taux TVA', 'N° commande', 'Origine (site)'], ...l.map(x => [date(x.j), heure(x), BOUT[x.b] || x.b, CANAUX[x.c] || x.c, x.p, String(x.q).replace('.', ','), virg(x.m), String(TAUX(x)).replace('.', ',') + ' %', x.cmd || '', x.c === 'site' ? x.src || 'direct' : ''])]);
    const g = new Map();
    for (const x of l) { const k = x.j + '|' + x.b + '|' + x.c, e = g.get(k) || g.set(k, { j: x.j, b: x.b, c: x.c, cmds: new Set(), t: { 5.5: 0, 10: 0, 20: 0 } }).get(k); e.cmds.add(cleCmd(x)); e.t[TAUX(x)] += x.m; }
    const T = { cmds: 0, ttc: 0, ht: { 5.5: 0, 10: 0, 20: 0 }, tva: { 5.5: 0, 10: 0, 20: 0 } }, rangs = [];
    for (const e of g.values()) {
      const r = [5.5, 10, 20].map(t => { const ttc = e.t[t], ht = Math.round(ttc / (1 + t / 100)); T.ht[t] += ht; T.tva[t] += ttc - ht; return [ht, ttc - ht]; }), ttc = e.t[5.5] + e.t[10] + e.t[20];
      T.cmds += e.cmds.size; T.ttc += ttc;
      rangs.push([date(e.j), BOUT[e.b] || e.b, CANAUX[e.c] || e.c, e.cmds.size, virg(ttc), ...r.flatMap(([h, v]) => [virg(h), virg(v)]), virg(r.reduce((a, x) => a + x[0], 0)), virg(r.reduce((a, x) => a + x[1], 0))]);
    }
    telecharger(nom, [['Date', 'Boutique', 'Canal', 'Commandes', 'CA TTC', 'Base HT 5,5 %', 'TVA 5,5 %', 'Base HT 10 %', 'TVA 10 %', 'Base HT 20 %', 'TVA 20 %', 'Total HT', 'Total TVA'], ...rangs,
      ['Total', '', '', T.cmds, virg(T.ttc), ...[5.5, 10, 20].flatMap(t => [virg(T.ht[t]), virg(T.tva[t])]), virg(T.ht[5.5] + T.ht[10] + T.ht[20]), virg(T.tva[5.5] + T.tva[10] + T.tva[20])]]);
    A().dire('Export comptable téléchargé. Taux de TVA par défaut (10 % plats et boissons sans alcool, 20 % alcool, 5,5 % épicerie) : à valider par votre expert-comptable.');
  }

  /* ── import of any till or platform CSV, with column matching and a saved preset per channel ── */
  const lireCsv = t => {
    t = t.replace(/^﻿/, ''); const l1 = t.split(/\r?\n/)[0] || '', sep = [';', ',', '\t'].map(s => [s, l1.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
      else f += c;
    }
    row.push(f); if (row.some(x => x.trim())) rows.push(row); return rows;
  };
  const CHAMPS = [['date', 'Date', /date|jour|created|cr[ée]+[ée]? le|placed|horodat/i], ['heure', 'Heure (si à part)', /^heure|hour|^time$/i], ['produit', 'Article', /produit|article|item|libell|d[ée]signation|^nom|name|product|plat/i], ['qte', 'Quantité', /quantit|qty|qt[ée]|nombre|count/i], ['montant', 'Montant TTC', /montant|total|prix|price|amount|ttc|chiffre|sales|revenue/i], ['cmd', 'N° de commande', /commande|order|ticket|n°|^id$|num[ée]ro/i]];
  const nombre = v => { let s = String(v ?? '').replace(/[^\d,.-]/g, ''); if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); else s = s.replace(',', '.'); const n = parseFloat(s); return Number.isFinite(n) ? n : NaN; };
  /* a local Paris date and time to an ISO date */
  const versIso = (y, mo, d, H, Mi) => {
    const t = Date.UTC(+y, +mo - 1, +d, +H, +Mi); if (!Number.isFinite(t) || +mo > 12 || +d > 31 || +H > 23 || +Mi > 59) return null;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map(x => [x.type, x.value]));
    return new Date(t - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - t)).toISOString();
  };
  const lireDate = (d, h) => {
    d = String(d ?? '').trim(); const hm = String(h ?? '').match(/(\d{1,2})[:h](\d{2})/) || ['', '12', '00']; let m;
    if ((m = d.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/))) return versIso(m[1], m[2], m[3], m[4] ?? hm[1], m[5] ?? hm[2]);
    if ((m = d.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:[ T,]+(\d{1,2})[:h](\d{2}))?/))) return versIso(m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1], m[4] ?? hm[1], m[5] ?? hm[2]);
    return null;
  };
  const convertir = () => {
    const c = V.csv; if (!c) return { ok: [], ko: 0 };
    const col = k => c.map[k] === '' || c.map[k] === undefined ? -1 : Number(c.map[k]), ok = []; let ko = 0;
    for (const row of c.rows.slice(1)) {
      const d = lireDate(row[col('date')], col('heure') >= 0 ? row[col('heure')] : ''), p = String(row[col('produit')] ?? '').trim(), q = col('qte') >= 0 ? nombre(row[col('qte')]) : 1, mt = nombre(row[col('montant')]);
      if (!d || !p || !(q > 0) || !(mt >= 0)) { ko++; continue; }
      ok.push({ d, p: p.slice(0, 120), q, m: Math.round((c.unitaire ? mt * q : mt) * 100), cmd: col('cmd') >= 0 ? String(row[col('cmd')] ?? '').trim().slice(0, 60) : '' });
    }
    return { ok, ko };
  };
  /* saved column preset of the chosen channel, matched by header name */
  const modele = () => { const c = V.csv; if (!c) return; V.presets = V.presets || ((A().etat && A().etat()) || {}).presetsImport || {}; const P = V.presets[c.canal]; c.modele = false; if (!P) return;
    let n = 0; for (const [k, h] of Object.entries(P)) { const i = c.rows[0].findIndex(x => String(x).trim() === h); if (i >= 0) { c.map[k] = i; n++; } } c.modele = n > 0; };
  function majImport() {
    const z = $('#v-import'); if (!z) return;
    const c = V.csv, res = convertir();
    z.innerHTML = `<details class="carte v-imp-bloc"${V.imports.length && !c ? '' : ' open'}><summary><h2>Importer des ventes (caisse ou plateforme)</h2></summary>
      <p class="aide">Exportez les ventes en fichier CSV depuis le back-office de votre caisse (Zelty, Lightspeed, SumUp…) ou d’une plateforme (Uber Eats, Deliveroo), puis choisissez-le ici. Associez les colonnes une fois : le modèle est gardé pour ce canal. Une ligne par article vendu donne le meilleur résultat (date, article, quantité, montant). Nous n’avons pas encore vu vos fichiers : vérifiez l’aperçu avant d’importer. Les doublons sont ignorés.</p>
      <div class="v-imp"><label>Canal <select id="i-c">${Object.keys(CANAUX).filter(k => k !== 'site' && k !== 'pos').map(k => `<option value="${k}"${c?.canal === k ? ' selected' : ''}>${CANAUX[k]}</option>`).join('')}</select></label>
        <label>Boutique <select id="i-b">${Object.entries(BOUT).map(([k, v]) => `<option value="${k}"${c?.boutique === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Fichier CSV <input type="file" id="i-f" accept=".csv,.txt,text/csv,text/plain"></label></div>
      ${c ? `<h3>${esc(c.nom)} : ${c.rows.length - 1} lignes</h3>${c.modele ? `<p class="ok">Modèle enregistré pour ${esc(CANAUX[c.canal] || c.canal)} appliqué : vérifiez l’aperçu.</p>` : ''}<div class="v-map">${CHAMPS.map(([k, t]) => `<label>${t}<select data-map="${k}"><option value="">${k === 'heure' || k === 'cmd' || k === 'qte' ? 'Aucune' : 'Choisir'}</option>${c.rows[0].map((h, i) => `<option value="${i}"${String(c.map[k]) === String(i) ? ' selected' : ''}>${esc(h || 'Colonne ' + (i + 1))}</option>`).join('')}</select></label>`).join('')}
        <label>Le montant est<select id="i-u"><option value="0">le total de la ligne</option><option value="1"${c.unitaire ? ' selected' : ''}>le prix d’un article</option></select></label></div>
        <div class="v-apercu"><table class="v-tab"><thead><tr><th>Date</th><th>Article</th><th>Qté</th><th>Montant</th><th>Commande</th></tr></thead><tbody>${res.ok.slice(0, 6).map(x => `<tr><td>${new Date(x.d).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(x.p)}</td><td>${nbf(x.q)}</td><td>${eur(x.m)}</td><td>${esc(x.cmd)}</td></tr>`).join('')}</tbody></table></div>
        <p class="${res.ko ? 'ko' : 'ok'}">${res.ok.length} ligne(s) lisible(s)${res.ko ? `, ${res.ko} illisible(s) ignorée(s) : vérifiez les colonnes` : ''}.</p>
        <div class="rang"><button type="button" class="btn vert" id="i-go"${res.ok.length ? '' : ' disabled'}>Importer ${res.ok.length} ligne(s)</button><button type="button" id="i-annule">Annuler</button></div>` : ''}
      ${V.imports.length ? `<h3>Fichiers importés</h3><ul class="v-imports">${V.imports.map(i => `<li><span><b>${esc(i.fichier)}</b> · ${esc(CANAUX[i.canal] || i.canal)} · ${esc(BOUT[i.boutique] || i.boutique)} · ${i.nb} lignes · ${new Date(i.le).toLocaleDateString('fr-FR')}</span><button type="button" data-sup="${esc(i.id)}">Retirer</button></li>`).join('')}</ul>` : ''}</details>`;
    const garder = () => { if (V.csv) { V.csv.canal = $('#i-c').value; V.csv.boutique = $('#i-b').value; } };
    $('#i-c').onchange = () => { garder(); if (V.csv) { modele(); majImport(); } }; $('#i-b').onchange = garder;
    $('#i-f').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 8e6) return A().dire('Fichier trop grand (8 Mo maximum) : découpez-le.', false);
      const rows = lireCsv(await f.text()); if (rows.length < 2) return A().dire('Fichier vide ou illisible.', false);
      const map = {}, pris = new Set(); for (const [k, , re] of [CHAMPS[1], CHAMPS[0], ...CHAMPS.slice(2)]) { const i = rows[0].findIndex((h, n) => !pris.has(n) && re.test(h.trim())); map[k] = i >= 0 ? i : ''; if (i >= 0) pris.add(i); }
      V.csv = { nom: f.name, rows, map, unitaire: false, canal: $('#i-c').value, boutique: $('#i-b').value }; modele(); majImport();
    };
    $$('[data-map]').forEach(s => { s.onchange = () => { garder(); V.csv.map[s.dataset.map] = s.value; majImport(); }; });
    if ($('#i-u')) $('#i-u').onchange = e => { garder(); V.csv.unitaire = e.target.value === '1'; majImport(); };
    if ($('#i-annule')) $('#i-annule').onclick = () => { V.csv = null; majImport(); };
    if ($('#i-go')) $('#i-go').onclick = A().action(async () => {
      garder(); const l = convertir().ok; if (l.length > 20000) return A().dire('Plus de 20 000 lignes : découpez le fichier.', false);
      $('#i-go').disabled = true; const r = await A().api('ventes/import', { canal: V.csv.canal, boutique: V.csv.boutique, fichier: V.csv.nom, lignes: l });
      /* keep this column choice as the channel's preset for the next file */
      { const pr = Object.fromEntries(Object.entries(V.csv.map).filter(([, i]) => i !== '' && i !== undefined).map(([k, i]) => [k, String(V.csv.rows[0][Number(i)] || '').trim().slice(0, 80)]).filter(([, h]) => h)); try { const e = await A().api('settings', { presetsImport: { [V.csv.canal]: pr } }); V.presets = e.presetsImport || V.presets; } catch { /* preset not saved: the import itself worked */ } }
      V.csv = null; await charger(); dessiner(); majImport(); A().dire(`${r.ajoutees} ligne(s) importée(s)${r.doublons ? `, ${r.doublons} déjà présente(s)` : ''}${r.ignorees ? `, ${r.ignorees} refusée(s)` : ''}.`);
    });
    $$('[data-sup]').forEach(b => { b.onclick = A().action(async () => { if (!confirm('Retirer ce fichier et ses ventes ?')) return; await A().api('ventes/retirer', { id: b.dataset.sup }); await charger(); dessiner(); majImport(); A().dire('Fichier retiré.'); }); });
  }

  /* ── AI analyst ── */
  const resume = () => {
    const d = V.dernier; if (!d) return '';
    const { r, p, mn, vendus, zero } = d, prevQ = new Map([...p.plats].map(([k, x]) => [k, x.q]));
    const l = [`MamaBoon, ventes du ${d.de} au ${d.a}${V.demo ? ' : DONNÉES DE DÉMONSTRATION FICTIVES' : ''}. Boutique : ${V.bout ? BOUT[V.bout] : 'toutes'}. Canal : ${V.canal ? CANAUX[V.canal] : 'tous'}.`,
      `Chiffre d’affaires ${eur(r.ca)} (période précédente ${eur(p.ca)}), commandes ${r.n} (${p.n}), panier moyen ${eur(r.panier)} (${eur(p.panier)}), articles ${nbf(r.art)} (${nbf(p.art)}).`,
      'Articles vendus (quantité ; CA ; quantité période précédente) :', ...vendus.slice(0, 60).map(x => `- ${x.nom} : ${nbf(x.q)} ; ${eur(x.m)} ; ${nbf(prevQ.get(norm(x.nom)) || 0)}`),
      zero.length ? 'Plats de la carte sans vente : ' + zero.map(x => x.nom).join(', ') : 'Tous les plats de la carte ont été vendus.',
      'Menus : ' + Object.entries(mn.t).map(([k, v]) => `${k} ${nbf(v)}`).join(', ') + `, Mama Mango Coco ajouté ${nbf(mn.mango)} (formules du site estimées).`,
      'Canaux : ' + Object.entries(r.canaux).map(([k, v]) => `${CANAUX[k] || k} ${eur(v.m)} / ${v.cmds.size} cmd`).join(' ; '),
      'Ventes par boutique (CA / commandes) : ' + (V.parBout || []).map(b => `${b.nom} : ` + b.v.map((x, i) => `${RESUME[i][1]} ${eur(x.ca)} / ${x.n}`).join(', ')).join(' ; '),
      'Boutiques sur la période : ' + Object.entries(r.bout).map(([k, v]) => `${BOUT[k] || k} ${eur(v.m)} / ${v.cmds.size} cmd`).join(' ; '),
      'CA par heure : ' + r.h.map((v, i) => v ? `${i}h ${eur(v)}` : '').filter(Boolean).join(', '),
      'CA par jour de semaine : ' + r.w.map((v, i) => `${JOURS[i]} ${eur(v)}`).join(', '),
      'Origine des commandes du site : ' + (Object.entries(r.src).map(([k, v]) => `${k} ${v.size}`).join(', ') || 'aucune'),
      'Fichiers importés : ' + (V.demo ? 'démonstration' : V.imports.map(i => `${i.canal} ${i.boutique} ${i.nb} lignes`).join(', ') || 'aucun (seulement le site, la borne et la caisse MamaBoon)'),
      'Horaires : Antibes du mardi au samedi 11h30-15h30 et 17h30-21h ; Sophia Antipolis du lundi au vendredi 9h-17h.'];
    return l.join('\n').slice(0, 19000);
  };
  const texteIA = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const majChat = () => { const z = $('#ia-log'); if (!z) return; z.innerHTML = V.chat.length ? V.chat.map(m => `<div class="msg ${m.role}${m.erreur ? ' erreur' : ''}">${texteIA(m.texte)}</div>`).join('') + (V.envoi ? '<div class="msg assistant attente">L’analyste réfléchit…</div>' : '') : '<p class="aide">Posez une question sur les ventes affichées : période, boutique et canal choisis au-dessus.</p>'; z.scrollTop = z.scrollHeight; };
  function majIA() {
    const z = $('#v-ia'); if (!z) return;
    const pret = V.ia.fournisseur && V.ia.modele && V.ia.cles?.[V.ia.fournisseur]?.defini, f = V.fChoix || V.ia.fournisseur || 'openai', cl = V.ia.cles?.[f] || {};
    const nbRep = V.chat.filter(m => m.role === 'assistant').length;
    if (!$('#ia-barre')) return;
    $('#ia-barre').innerHTML = pret ? `<form id="ia-q" class="ia-ligne"><b class="ia-titre">Analyste IA</b><label class="hors-ecran" for="ia-txt">Votre question</label><input id="ia-txt" type="text" maxlength="1000" autocomplete="off" placeholder="Une question sur ces ventes…" required><button class="btn lime"${V.envoi ? ' disabled' : ''}>Envoyer</button><button type="button" class="ia-ouvre" id="ia-ouvre" aria-expanded="${!!V.ouvert}" aria-controls="ia-panneau">${V.ouvert ? 'Fermer' : 'Conversation' + (nbRep ? ` (${nbRep})` : '')}</button></form>
      <div class="ia-panneau" id="ia-panneau"${V.ouvert ? '' : ' hidden'}><div class="v-chat" id="ia-log" role="log" aria-live="polite"></div><div class="v-sugg">${SUGG.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <p class="aide">${esc(V.ia.fournisseur === 'openai' ? 'OpenAI' : 'Anthropic')}, modèle ${esc(V.ia.modele)}. Des pistes à vérifier, pas des certitudes.${V.demo ? ' Attention : les données affichées sont fictives.' : ''} <button type="button" class="lien" id="ia-regl">Réglages</button>${V.chat.length ? ' · <button type="button" class="lien" id="ia-efface">Effacer la conversation</button>' : ''}</p></div>`
      : `<div class="ia-ligne"><b class="ia-titre">Analyste IA</b><span class="ia-info">Réglez une clé d’IA pour poser des questions sur vos ventes.</span><button type="button" class="btn vert" id="ia-regl">Régler</button></div>`;
    z.innerHTML = `<section class="carte v-ia"><h2>Analyste IA</h2>
      <details class="v-ia-reglages"${pret ? '' : ' open'}><summary>Réglages de l’IA</summary>
        <p class="aide">Collez une clé API OpenAI (platform.openai.com) ou Anthropic (console.anthropic.com). Elle est chiffrée sur le serveur et jamais réaffichée. L’IA reçoit seulement les totaux de cette page (articles, canaux, heures, jours, boutiques), jamais les noms, e-mails ou téléphones des clients. Chaque question est facturée par le fournisseur choisi ; 80 questions par jour au maximum.</p>
        <form id="ia-cle" class="v-imp"><label>Fournisseur<select id="ia-f"><option value="openai"${f === 'openai' ? ' selected' : ''}>OpenAI (ChatGPT)</option><option value="anthropic"${f === 'anthropic' ? ' selected' : ''}>Anthropic (Claude)</option></select></label>
          <label>Clé API${cl.defini ? ` <small>enregistrée, finit par …${esc(cl.fin)}</small>` : ''}<input type="password" id="ia-k" autocomplete="off" placeholder="${cl.defini ? 'Laisser vide pour garder' : f === 'openai' ? 'sk-…' : 'sk-ant-…'}"></label>
          <button class="btn vert">Enregistrer la clé</button><button type="button" id="ia-test"${cl.defini ? '' : ' disabled'}>Tester la clé et lister les modèles</button></form>
        ${V.modeles.length ? `<div class="v-imp"><label>Modèle<select id="ia-m">${V.modeles.map(m => `<option${m === V.ia.modele ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></label><button type="button" class="btn vert" id="ia-ok">Utiliser ce modèle</button></div>` : ''}</details></section>`;
    majChat();
    $('#ia-regl').onclick = () => { const d = $('.v-ia-reglages'); d.open = true; d.scrollIntoView({ block: 'start' }); };
    const ouvrir = v => { V.ouvert = v; const p = $('#ia-panneau'), b = $('#ia-ouvre'); if (!p) return; p.hidden = !v; b.setAttribute('aria-expanded', v); const n = V.chat.filter(m => m.role === 'assistant').length; b.textContent = v ? 'Fermer' : 'Conversation' + (n ? ` (${n})` : ''); if (v) majChat(); };
    if ($('#ia-ouvre')) $('#ia-ouvre').onclick = () => ouvrir(!V.ouvert);
    $('#ia-f').onchange = e => { V.fChoix = e.target.value; V.modeles = []; majIA(); };
    const fChoisi = () => $('#ia-f').value;
    $('#ia-cle').onsubmit = A().action(async e => { e.preventDefault(); const v = $('#ia-k').value.trim(); if (!v) return; V.fChoix = fChoisi(); await A().api('keys/' + V.fChoix, { apiKey: v }); await charger(); V.modeles = (await A().api('ia/modeles', { fournisseur: V.fChoix })).modeles; majIA(); A().dire('Clé enregistrée et acceptée. Choisissez un modèle.'); });
    $('#ia-test').onclick = A().action(async () => { V.fChoix = fChoisi(); V.modeles = (await A().api('ia/modeles', { fournisseur: V.fChoix })).modeles; majIA(); A().dire(V.modeles.length ? `Clé valable : ${V.modeles.length} modèle(s).` : 'Clé valable, mais aucun modèle de conversation trouvé.', !!V.modeles.length); });
    if ($('#ia-ok')) $('#ia-ok').onclick = A().action(async () => { await A().api('ia/reglage', { fournisseur: fChoisi(), modele: $('#ia-m').value }); V.ia.fournisseur = fChoisi(); V.fChoix = ''; V.ia.modele = $('#ia-m').value; majIA(); A().dire('Modèle choisi : posez votre question.'); });
    if ($('#ia-efface')) $('#ia-efface').onclick = () => { V.chat = []; majIA(); };
    const poser = async q => {
      if (V.envoi || !q.trim()) return; V.envoi = true; V.chat.push({ role: 'user', texte: q.trim() }); ouvrir(true); majChat(); $('#ia-q button').disabled = true;
      try { const r = await A().api('ia', { question: q.trim(), resume: resume(), historique: V.chat.slice(0, -1).filter(m => !m.erreur).slice(-8) }); V.chat.push({ role: 'assistant', texte: r.texte }); }
      catch (x) { if (x.code === 401) { V.envoi = false; return A().action(() => { throw x; })(); } V.chat.push({ role: 'assistant', texte: x.message, erreur: true }); }
      V.envoi = false; majChat(); if ($('#ia-q button')) $('#ia-q button').disabled = false;
    };
    if ($('#ia-q')) { $('#ia-q').onsubmit = e => { e.preventDefault(); const t = $('#ia-txt'); poser(t.value); t.value = ''; }; $$('[data-q]').forEach(b => { b.onclick = () => poser(b.dataset.q); }); }
  }

  window.mbVentes = vue;
})();
