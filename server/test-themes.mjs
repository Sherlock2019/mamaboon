// node server/test-themes.mjs — seasonal themes: dates, setting, what the pages receive (own data, no network)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { tetDe, auCalendrier, prochaine, actif, script, THEMES } from './themes.mjs';
const ICI = path.dirname(new URL(import.meta.url).pathname), D = fs.mkdtempSync(path.join(os.tmpdir(), 'mbth-')), PORT = 18979, U = `http://127.0.0.1:${PORT}`;
let ok = 0, ko = 0; const t = (n, c, x = '') => { c ? ok++ : ko++; if (!c) console.log('FAIL', n, JSON.stringify(x)); };
t('lunar new year', tetDe(2027) === '2027-02-06' && tetDe(2028) === '2028-01-26' && tetDe(2029) === '2029-02-13', [2027, 2028, 2029].map(tetDe));
{ const f = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric' }), premier = d => [-1, 0, 1].some(n => f.format(new Date(Date.parse(d + 'T04:00:00Z') + n * 864e5)).startsWith('1/1')); t('table within a day of the lunar calendar', Array.from({ length: 15 }, (_, i) => tetDe(2026 + i)).every(premier), Array.from({ length: 15 }, (_, i) => tetDe(2026 + i)).filter(d => !premier(d))); }
t('lunar new year found every year', Array.from({ length: 40 }, (_, i) => tetDe(2026 + i)).every(Boolean));
for (const [d, v] of [['2026-11-30', null], ['2026-12-01', 'noel'], ['2026-12-28', 'noel'], ['2026-12-29', 'nouvelan'], ['2027-01-01', 'nouvelan'], ['2027-01-10', 'nouvelan'], ['2027-01-11', null], ['2027-01-22', null], ['2027-01-23', 'tet'], ['2027-02-13', 'tet'], ['2027-02-14', null], ['2027-07-14', null]]) t('calendar ' + d, auCalendrier(d) === v, auCalendrier(d));
t('next periods', prochaine('noel', '2026-12-29').du === '2027-12-01' && prochaine('nouvelan', '2027-01-05').du === '2026-12-29' && prochaine('tet', '2027-03-01').du === '2028-01-12', prochaine('tet', '2027-03-01'));
t('automatic by default, all on', JSON.stringify(actif({}, '2026-12-26')).startsWith('{"id":"noel","vol":true,"video":true,"musique":true,"diapos":[{')); t('no video without a file', actif({}, '2027-01-01').video === false);
t('forced and off', actif({ theme: { choix: 'tet' } }, '2027-07-14').id === 'tet' && actif({ theme: { choix: 'aucun' } }, '2026-12-26') === null && actif({ theme: { choix: 'constructor' } }, '2026-12-26') === null);
t('script is valid', (() => { try { new Function(script({}, '2026-12-26')); return true; } catch { return false; } })());
const img = f => fs.existsSync(path.join(ICI, '../gourmet/assets/themes', f)); if (fs.existsSync(path.join(ICI, '../gourmet'))) t('every picture is there', Object.entries(THEMES).every(([id, x]) => ['gauche', 'droite', 'entete', 'vol', 'vol-g'].every(k => img(`${id}-${k}.webp`)) && (!x.video || ['video.webp', '1280.mp4', '854.mp4', 'musique.mp3'].every(k => img(`${id}-${k}`)))));
const srv = spawn(process.execPath, [path.join(ICI, 'server.mjs')], { env: { ...process.env, PORT, MB_DATA: D, MB_MAIL_DIR: D, MB_SECRET: 'x'.repeat(40), MB_BASE: U, MB_ZELTY: '0' } }); let err = ''; srv.stderr.on('data', x => { err += x; });
let cookie = '', ip = 0; const req = async (p, b, c = cookie) => { const r = await fetch(U + p, { method: b ? 'POST' : 'GET', redirect: 'manual', headers: { 'content-type': 'application/json', 'x-mb': '1', 'x-real-ip': '10.2.0.' + (++ip % 250), ...(c ? { cookie: c } : {}) }, ...(b ? { body: JSON.stringify(b) } : {}) }), x = await r.text(); let j = x; try { j = JSON.parse(x); } catch { /* text */ } return { s: r.status, b: j, h: r.headers }; };
try {
  for (let i = 0; i < 60; i++) { try { await fetch(U + '/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  t('refused without sign-in', (await req('/api/admin/v2/theme')).s === 401);
  { const c = 'Mot-de-passe-1234'; let r = await req('/api/admin/setup', { nom: 'test', motdepasse: c, mdp: c, password: c, code: '' }); if (r.s !== 200 || !r.h.get('set-cookie')) r = await req('/api/admin/login', { nom: 'admin', motdepasse: 'dzien', mdp: 'dzien' }); cookie = (r.h.get('set-cookie') || '').split(';')[0]; t('signed in', !!cookie, r); }
  const e = await req('/api/admin/v2/theme'); t('state', e.s === 200 && e.b.choix === 'auto' && e.b.liste.length === 3 && e.b.vol && e.b.video, e.b);
  for (const b of [{}, { choix: 'paques', vol: true, video: true, musique: true }, { choix: '__proto__', vol: true, video: true, musique: true }, { choix: ['noel'], vol: true, video: true, musique: true }, { choix: 'noel' }, { choix: 'noel', vol: 1, video: true, musique: true }, { choix: 'noel', vol: true, video: true }]) t('refused ' + JSON.stringify(b), (await req('/api/admin/v2/theme', b)).s === 400);
  const p = await req('/api/admin/v2/theme', { choix: 'tet', vol: false, video: true, musique: true }); t('saved', p.s === 200 && p.b.actif === 'tet' && p.b.vol === false, p.b);
  const ui = (await req('/api/ui.js')).b; t('sent to the pages', ui.includes('var T={"id":"tet","vol":false,"video":false,"musique":false,"diapos":[]}') && ui.startsWith('window.MB_ENSEIGNE='), ui.slice(-900)); t('whole script valid', (() => { try { new Function(ui); return true; } catch { return false; } })());
  await req('/api/admin/v2/theme', { choix: 'aucun', vol: true, video: true, musique: true }); t('none', (await req('/api/ui.js')).b.includes('var T=null'));
  t('no server error', !err, err.slice(0, 300));
} catch (x) { t('run', false, String(x.stack)); } finally { srv.kill(); fs.rmSync(D, { recursive: true, force: true }); }
console.log(`${ok} ok, ${ko} failed`); process.exit(ko ? 1 : 0);
