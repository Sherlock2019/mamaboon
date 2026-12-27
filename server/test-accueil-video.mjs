// node server/test-accueil-video.mjs — in a real browser: the home page video is on top whatever the link, never in the corner (owner, 27 Dec 2026:
// « fix it for good »), the snowman and the children on the sled stand beside it (without the video on top they have no room and hide), and a tab left open follows a release. Run by every deploy: one failure and nothing goes online. Needs a Chrome of
// puppeteer or playwright in ~/.cache, or MB_CHROME=/path/to/chrome.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const ICI = path.dirname(new URL(import.meta.url).pathname), T = fs.mkdtempSync(path.join(os.tmpdir(), 'mbacc-')), PORT = Number(process.env.MB_PORT_ESSAI) || 18987, U = `http://127.0.0.1:${PORT}`, dors = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, ko = 0; const t = (n, c, x = '') => { c ? ok++ : ko++; if (!c) console.log('FAIL', n, JSON.stringify(x)); };
const chrome = process.env.MB_CHROME || ['puppeteer/chrome-headless-shell/*/*/chrome-headless-shell', 'ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell', 'ms-playwright/chromium_headless_shell-*/*/headless_shell', 'puppeteer/chrome/*/*/chrome'].flatMap(g => fs.globSync(path.join(os.homedir(), '.cache', g))).sort().at(-1);
let srv; const servir = async v => { srv = spawn(process.execPath, [path.join(ICI, 'server.mjs')], { stdio: 'ignore', env: { ...process.env, PORT, MB_DATA: path.join(T, 'data'), MB_STATIC: process.env.MB_STATIC || path.join(ICI, '../gourmet'), MB_MAIL_DIR: T, MB_SECRET: 'x'.repeat(40), MB_BASE: U, MB_ZELTY: '0', MB_VERSION: v } });
  for (let i = 0; i < 100; i++) { try { if ((await (await fetch(U + '/api/version')).json()).v === v) return; } catch { /* not yet */ } await dors(100); } throw new Error('server did not start'); };
let nav; try {
  fs.mkdirSync(path.join(T, 'data')); if (!chrome) throw new Error('no Chrome found: npx puppeteer browsers install chrome-headless-shell'); await servir('20260101-000001');
  nav = spawn(chrome, ['--headless', '--no-sandbox', '--disable-gpu', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + path.join(T, 'nav'), '--host-resolver-rules=MAP * 127.0.0.1:9, EXCLUDE 127.0.0.1', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = new WebSocket(await new Promise((r, x) => { let s = ''; nav.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) r(m[0]); }); nav.on('exit', () => x(new Error('Chrome stopped: ' + s.slice(0, 300)))); }));
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; }); let n = 0; const suites = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data), f = suites.get(m.id); if (f) { suites.delete(m.id); f(m.result || { erreur: m.error }); } };
  const dit = (method, params = {}, sessionId) => new Promise(r => { suites.set(++n, r); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  /* one page in its own empty profile */
  const ouvrir = async (url, { w = 1700, h = 860, avant = '' } = {}) => {
    const { browserContextId } = await dit('Target.createBrowserContext'), { targetId } = await dit('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await dit('Target.attachToTarget', { targetId, flatten: true });
    await dit('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }, sessionId); await dit('Page.enable', {}, sessionId); if (avant) await dit('Page.addScriptToEvaluateOnNewDocument', { source: avant }, sessionId); await dit('Page.navigate', { url: U + url }, sessionId);
    const js = async x => (await dit('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, sessionId)).result?.value;
    return { js, jusqua: async (x, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await js(x)) return true; await dors(150); } return false; }, fermer: () => dit('Target.disposeBrowserContext', { browserContextId }) }; };

  /* 1. every kind of link, every version, with and without a season */
  const ETAT = `(() => { const v = document.querySelectorAll('.ms-video'), h = document.querySelector('.ms-haut'), c = h?.querySelector('.ms-cadre')?.getBoundingClientRect(), p = document.querySelector('.v2-une,#intro-v3'), q = p?.getBoundingClientRect(), W = document.documentElement.clientWidth;
    return { videos: v.length, dedans: !!v[0]?.closest('.ms-haut .ms-cadre'), large: Math.round(c?.width || 0), centre: c ? Math.round(Math.abs(c.left + c.width / 2 - W / 2)) : -1, avant: !!h && !!p && !!(h.compareDocumentPosition(p) & 4), coin: !!document.querySelector('.ms-bords') || /Voir la vidéo|Watch the video/.test(document.body.innerText), url: location.href }; })()`;
  const L = ['', 'index.html', '#la-carte', 'index.html?groupe=commander', '?groupe=retrait&gb=sophia', '?promo=1', '?offre=x', '?boutique=antibes', '?annule=1', '?id=x&k=y', '?q=pho', '?rayon=nems', '?apercu=market', '?dans=1', '?caisse=1'].map(x => '/' + x);
  const cas = [...L.map(u => [u, 'v3', '']), ...['v1', 'v4'].flatMap(v => ['/', '/?groupe=commander', '/#la-carte'].map(u => [u, v, ''])), ...['off', 'tet', 'noel'].flatMap(h => ['/', '/?groupe=commander'].map(u => [u, 'v3', h]))];
  const un = async ([u, ui, theme]) => { const nom = `${ui} ${theme || 'theme of the day'} ${u}`, p = await ouvrir(u, { avant: `try{sessionStorage.setItem('mb-ui','${ui}')}catch{}` + (theme ? `;history.replaceState(null,'',location.pathname+(location.search?location.search+'&':'?')+'theme=${theme}'+location.hash)` : '') });
    await p.jusqua(`document.readyState === 'complete' && !!document.querySelector('.ms-haut .ms-video')`); await dors(600); if (theme === 'noel') t(nom + ': snowman and children', await p.jusqua(`[...document.querySelectorAll('.bn')].filter(e => !e.hidden && e.getBoundingClientRect().width > 90 && !e.classList.contains('bn-parti')).length === 2`, 8000)); const e = await p.js(ETAT); t(nom, e && e.videos === 1 && e.dedans && e.large > 350 && e.centre < 60 && e.avant && !e.coin, e); await p.fermer(); };
  /* V2 has its own home page, without this video: only « not in the corner » */
  const v2 = async () => { const p = await ouvrir('/?groupe=commander', { avant: `try{sessionStorage.setItem('mb-ui','v2')}catch{}` }); await p.jusqua(`document.readyState === 'complete' && document.body.classList.contains('v2-pret')`); await dors(1500); const e = await p.js(ETAT); t('v2: nothing in the corner', e && !e.coin, e); await p.fermer(); };
  const file = [...cas]; await Promise.all([v2(), ...Array.from({ length: 4 }, async () => { while (file.length) await un(file.shift()); })]);

  /* 2. tabs left open while a release goes online: they follow it, except when the visitor is busy */
  const VITE = 'window.__MB_MAJ_MS = 1500', pret = `window.MB_VERSION && document.readyState === 'complete' && !!document.querySelector('.ms-haut')`, lire = `window.MB_VERSION`;
  const [a, b, c, d] = await Promise.all([ouvrir('/index.html', { avant: VITE }), ouvrir('/index.html', { avant: VITE }), ouvrir('/index.html', { avant: VITE }), ouvrir('/panier.html', { avant: VITE })]);
  t('tabs open', (await Promise.all([a, b, c].map(p => p.jusqua(pret)))).every(Boolean) && await d.jusqua(lire));
  await a.js(`localStorage.setItem('essai-garde', 'oui')`); await b.js(`(() => { const x = document.createElement('input'); document.body.append(x); x.value = 'Dupont'; x.dispatchEvent(new Event('input', { bubbles: true })); })()`); await c.js(`(() => { const x = document.createElement('dialog'); document.body.append(x); x.showModal(); })()`); await dors(2000);
  t('same release: nobody reloads', (await Promise.all([a, b, c].map(p => p.js(`!sessionStorage.getItem('mb-maj')`)))).every(Boolean));
  srv.kill(); await dors(300); await servir('20260101-000002');
  t('open tab: reloaded by itself, video on top', await a.jusqua(`${lire} === '20260101-000002' && !!document.querySelector('.ms-haut .ms-video')`, 15000), await a.js(lire)); t('what the browser keeps is still there', await a.js(`localStorage.getItem('essai-garde') === 'oui'`));
  await a.js(`window.essai = 1`); await dors(3000); t('reloaded once only', await a.js(`window.essai === 1`));
  t('never while typing', await b.js(lire) === '20260101-000001'); t('never with a panel open', await c.js(lire) === '20260101-000001'); t('never on the basket page', await d.js(lire) === '20260101-000001');
  await c.js(`document.querySelectorAll('dialog[open]').forEach(x => x.close())`); t('panel closed: the tab follows', await c.jusqua(`${lire} === '20260101-000002'`, 10000));
} catch (x) { t('run', false, String(x.stack || x)); } finally { srv?.kill(); nav?.removeAllListeners('exit'); nav?.kill(); await dors(300); fs.rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log(`${ok} ok, ${ko} failed`); process.exit(ko ? 1 : 0);
