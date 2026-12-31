/* The whole admin in French or in English (owner, 30 Dec 2026: « whole admin in French and English with a switch button »).
   The admin keeps drawing in French; this file rewrites the text on the screen as it appears, before it is painted, and puts the French back when « FR » is pressed.
   Words: js/admin-en-mots.js ([French, English], {0} {1} = the parts that change), loaded only for English. Dish and grocery names: the website's own English (catalogue.js + en.js).
   What people type (fields, free text) is never touched, and nothing is sent to an outside service. A new French sentence without its English simply stays French:
   add it to admin-en-mots.js. MBLangue.fr(element) = its French text, for the few places where the code reads the screen. */
window.MBLangue = (() => {
  const ATTR = ['placeholder', 'aria-label', 'title', 'alt', 'label'], SAUF = 'script,style,textarea,code,iframe,[data-brut],[contenteditable]';
  const J = { lundi: 'Monday', mardi: 'Tuesday', mercredi: 'Wednesday', jeudi: 'Thursday', vendredi: 'Friday', samedi: 'Saturday', dimanche: 'Sunday', 'lun.': 'Mon', 'mar.': 'Tue', 'mer.': 'Wed', 'jeu.': 'Thu', 'ven.': 'Fri', 'sam.': 'Sat', 'dim.': 'Sun' };
  const M = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December', 'janv.': 'Jan', 'févr.': 'Feb', 'avr.': 'Apr', 'juil.': 'Jul', 'sept.': 'Sept', 'oct.': 'Oct', 'nov.': 'Nov', 'déc.': 'Dec' };
  const ou = o => Object.keys(o).map(k => k.replace('.', '\\.')).join('|'), DATE = new RegExp(`^(?:(${ou(J)}),? ?)?(?:(\\d{1,2}|1er) )?(${ou(M)})?( \\d{4})?((?:,| à)? ?\\d{1,2}[:h]\\d{2})?$`, 'i');
  let mots = null, plats = {}, seaux = null, langue = 'fr', obs = null, cache = new Map(), titre = '';
  const vus = new WeakMap(); /* node -> { fr, en } (text) or { attribute: [fr, en] } */
  const date = s => { const m = DATE.exec(s); if (!m || !(m[1] || m[3])) return null; return [m[1] && J[m[1].toLowerCase()], m[2]?.replace('1er', '1'), m[3] && M[m[3].toLowerCase()], m[4]?.trim(), m[5]?.replace(/^,? ?à? ?/, '')].filter(Boolean).join(' '); };
  const lettres = s => (s.match(/\p{L}/gu) || []).length, NOMBRE = /^[\d\s.,:/%€×x+−–-]*(?: ?(?:kg|g|L|ml|pc|h|j))?$/, LIEUX = /^(?:Sophia(?: Antipolis)?|Antibes)$/;
  function preparer(L) {
    mots = new Map(); seaux = new Map();
    for (const [fr, en] of L) {
      if (!/\{\d+\}/.test(fr)) { mots.set(fr, en); continue; }
      const bouts = fr.split(/\{\d+\}/), ordre = [...fr.matchAll(/\{(\d+)\}/g)].map(x => +x[1]), fixe = bouts.join('');
      const r = { re: new RegExp('^' + bouts.map(b => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([^]*?)') + '$'), en, ordre, fin: bouts.at(-1), n: lettres(fixe) }, k = bouts[0].length >= 3 ? bouts[0].slice(0, 3) : '';
      (seaux.get(k) || seaux.set(k, []).get(k)).push(r); }
    for (const l of seaux.values()) l.sort((a, b) => b.n - a.n); }
  /* countries, in the browser's own words: French name -> English name */
  const pays = s => { if (!pays.l) { pays.l = {}; try { const f = new Intl.DisplayNames('fr', { type: 'region' }), e = new Intl.DisplayNames('en', { type: 'region' }); for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b), n = f.of(c); if (n !== c) pays.l[n] = e.of(c); } } catch { /* old browser: country names stay French */ } } return Object.hasOwn(pays.l, s) ? pays.l[s] : null; };
  /* a list « a, b 12, c »: only when every part is known */
  const liste = (s, prof) => { const p = s.split(/, (?![^(]*\))/); /* not the commas between brackets */ if (p.length < 2 || p.length > 40) return null; const t = p.map(x => { if (NOMBRE.test(x) || LIEUX.test(x)) return x; const m = /^(.*?)( \d+(?: j)?)$/.exec(x), c = tr(x, prof + 1); return c ?? (m ? (e => e == null ? null : e + m[2].replace(' j', ' d'))(tr(m[1], prof + 1)) : null); }); return t.every(x => x != null) ? t.join(', ') : null; };
  /** English of a French text, or null when it has none */
  function tr(s, prof = 0) {
    if (cache.has(s)) return cache.get(s); let e = mots.get(s) ?? plats[s] ?? date(s) ?? pays(s);
    if (e == null && s.length < 1500) for (const l of [seaux.get(s.slice(0, 3)), seaux.get('')]) { for (const r of l || []) { if (!s.endsWith(r.fin)) continue; const m = r.re.exec(s); if (!m) continue; const trous = m.slice(1);
      const libres = trous.filter(x => !NOMBRE.test(x) && !LIEUX.test(x) && (prof > 2 || tr(x, prof + 1) == null)); if (r.n < 5 ? libres.length : lettres(libres.join('')) > 3 * r.n + 10) continue; /* « {0} et {1} »: only between numbers or known words, never inside someone's text; « {0}fournée{1} »: not a whole sentence with one word changed */
      const val = {}; r.ordre.forEach((n, i) => { val[n] = prof < 3 && trous[i] ? tr(trous[i], prof + 1) ?? trous[i] : trous[i]; }); e = r.en.replace(/\{(\d+)\}/g, (x, n) => val[n] ?? ''); break; } if (e != null) break; }
    if (e == null && prof < 3 && s.length < 1500) e = liste(s, prof);
    if (e == null && prof < 3) { const sep = s.includes(' · ') ? ' · ' : ' → ', p = s.split(sep); if (p.length > 1) { const t = p.map(x => tr(x, prof + 1)); if (t.some(x => x != null)) e = t.map((x, i) => x ?? p[i]).join(sep); }
      else { const m = /^([^\p{L}]*)([^]*?)([^\p{L}.]*)$/u.exec(s); if (m && m[2] && m[2] !== s) { const c = tr(m[2], prof + 1); if (c != null) e = m[1] + c + m[3].replace(/^ (?=[:!?;])/, ''); } } }
    if (!prof) { if (cache.size > 20000) cache.clear(); cache.set(s, e ?? null); } return e ?? null; } /* only whole sentences are remembered: deep inside another one the search stops early */
  const rendre = v => { const t = v.replace(/\s+/g, ' ').trim(); if (!t || !/\p{L}/u.test(t)) return null; const e = tr(t); return e == null || e === t ? null : (/^\s/.test(v) ? ' ' : '') + e + (/\s$/.test(v) ? ' ' : ''); };
  function noeud(n) {
    if (n.nodeType === 3) { const v = n.nodeValue, k = vus.get(n); if (k && k.en === v) return; const e = rendre(v); if (e == null) { vus.delete(n); return; }
      const o = n.parentNode; if (o?.nodeName === 'OPTION' && !o.hasAttribute('value')) o.setAttribute('value', o.value); /* its text is its value: keep the French one */
      vus.set(n, { fr: v, en: e }); n.nodeValue = e; return; }
    if (n.nodeType !== 1) return; if (n.matches(SAUF)) { if (n.nodeName !== 'TEXTAREA') return; }
    for (const a of ATTR) if (n.hasAttribute(a)) attribut(n, a);
    if (n.nodeName !== 'TEXTAREA') for (let c = n.firstChild; c;) { const s = c.nextSibling; noeud(c); c = s; } }
  function attribut(n, a) { const v = n.getAttribute(a), k = vus.get(n) || {}; if (v == null || k[a]?.[1] === v) return; const e = rendre(v); if (e == null) return; k[a] = [v, e]; vus.set(n, k); n.setAttribute(a, e); }
  const libre = n => !(n.nodeType === 1 ? n : n.parentElement)?.closest(SAUF);
  const suivre = l => { for (const x of l) { if (x.type === 'childList') x.addedNodes.forEach(n => n.isConnected && libre(n) ? noeud(n) : n.nodeName === 'TEXTAREA' && noeud(n)); else if (x.type === 'characterData') { if (libre(x.target)) noeud(x.target); } else if (x.target.nodeName === 'TEXTAREA' || libre(x.target)) attribut(x.target, x.attributeName); } };
  function remettre(n) { if (n.nodeType === 3) { const k = vus.get(n); if (k && k.en === n.nodeValue) n.nodeValue = k.fr; vus.delete(n); return; } if (n.nodeType !== 1) return;
    const k = vus.get(n); if (k) { for (const a in k) if (n.getAttribute(a) === k[a][1]) n.setAttribute(a, k[a][0]); vus.delete(n); } n.childNodes.forEach(remettre); }
  const charger = src => new Promise((ok, non) => { const deja = document.querySelector(`script[src$="${src}"]`); if (deja) return ok(); const s = document.createElement('script'); s.src = '/' + src; s.onload = ok; s.onerror = () => { s.remove(); non(new Error('Anglais non chargé. Réessayez.')); }; document.head.append(s); });
  async function dictionnaire() {
    if (mots) return; await Promise.all([charger('js/admin-en-mots.js'), charger('js/en.js')]);
    try { const n = EN.noms(), un = p => { const e = n[p.id]; if (e) { if (e[0]) plats[p.nom] = e[0]; if (e[1] && p.desc) plats[p.desc] = e[1]; } }; if (typeof CARTE !== 'undefined') CARTE.forEach(s => s.plats.forEach(un)); if (typeof PRODUITS !== 'undefined') PRODUITS.forEach(un); } catch { /* dish names stay French */ }
    preparer([...(window.MB_SOLUTION_MOTS || []), ...window.MB_ADMIN_MOTS]); /* same French sentence twice: the general list wins */ }
  /* the questions of the browser */
  const NATIF = Object.fromEntries(['confirm', 'prompt', 'alert'].map(k => [k, window[k].bind(window)])), dit = t => String(t).split('\n').map(x => { const v = x.trim(); return v && langue === 'en' ? tr(v) ?? x : x; }).join('\n');
  for (const k in NATIF) window[k] = (t, ...x) => NATIF[k](langue === 'en' && mots ? dit(t) : t, ...x);
  const marquer = () => document.querySelectorAll('[data-lg]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lg === langue)));
  /** 'fr' or 'en'; kept on this device too, for the sign-in page */
  async function poser(l) {
    l = l === 'en' ? 'en' : 'fr'; try { localStorage.setItem('mb-admin-langue', l); } catch { /* private mode */ }
    if (l !== langue) { if (l === 'en') { await dictionnaire(); langue = 'en'; titre = document.title; obs ||= new MutationObserver(suivre); noeud(document.body); document.title = rendre(titre) || titre; obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); }
      else { langue = 'fr'; suivre(obs.takeRecords()); obs.disconnect(); remettre(document.body); if (titre) document.title = titre; } document.documentElement.lang = langue; }
    marquer(); }
  const bouton = () => `<span class="lg-choix" role="group" aria-label="Langue" data-brut>${[['fr', 'Français'], ['en', 'English']].map(([k, n]) => `<button type="button" data-lg="${k}" lang="${k}" title="${n}" aria-label="${n}" aria-pressed="${k === langue}">${k.toUpperCase()}</button>`).join('')}</span>`;
  /** the French text of an element, whatever the language on the screen */
  const fr = e => { let t = ''; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const k = vus.get(w.currentNode); t += k && k.en === w.currentNode.nodeValue ? k.fr : w.currentNode.nodeValue; } return t; };
  const gardee = () => { try { return localStorage.getItem('mb-admin-langue') === 'en' ? 'en' : 'fr'; } catch { return 'fr'; } };
  /** a page opened in its own window (printing): in the language of the admin */
  const page = w => { try { if (langue === 'en' && w.document.body) { noeud(w.document.body); w.document.title = rendre(w.document.title) || w.document.title; } } catch { /* stays French */ } };
  return { poser, bouton, page, fr, gardee, tr: s => mots ? tr(s) : null, get langue() { return langue; } };
})();
