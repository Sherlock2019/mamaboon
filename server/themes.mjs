/* Seasonal themes (Jeff, 26 Dec 2026): Christmas, New Year and Tet decorations on the public site, chosen in Admin › Thèmes et fêtes.
   Setting: s.theme = { choix: 'auto' | 'aucun' | a theme id, vol, taille (the flying cart, 50 to 200 %), tailleBonhomme and tailleLuge (the snowman, the children on the sled, 50 to 160 %), video, musique, neige, force, curseur, bonshommes, ciel, projecteur }. Without a saved setting: automatic, everything on, light snow.
   The snowman and the children come with every theme (owner, 1 Jan 2027: « save it in all themes »); luge = Mamaboon tows the children's sledge (js/luge.js). Winter themes (hiver) carry the snow: neige = strength at the start (0 none, 1 light, 2 strong, 3 storm), curseur = the visitor's slider, Christmas theme only (js/neige.js, js/bonshommes.js).
   The active theme is sent with /api/ui.js; the drawing is in gourmet/js/theme.js, gourmet/css/theme.css and gourmet/assets/themes/<id>-*.
   To add an event: one line in THEMES, its dates in periodes(), and its pictures (gauche, droite, entete, vol). */
import { diapos } from './carrousel.mjs';

export const THEMES = {
  noel: { nom: 'Noël', video: true, musique: true, hiver: true },
  nouvelan: { nom: 'Nouvel An', video: false, musique: false, hiver: true },
  tet: { nom: 'Nouvel An chinois et Têt', video: false, musique: false }
};
const jour = d => d.toISOString().slice(0, 10), plus = (d, n) => jour(new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5));
const LUNE = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric' });
/* published dates; the computer's own lunar calendar is a day late in 2027 (new moon minutes before midnight), so it is only used after 2040 */
const MEMO = { 2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13', 2030: '2030-02-03', 2031: '2031-01-23', 2032: '2032-02-11', 2033: '2033-01-31', 2034: '2034-02-19', 2035: '2035-02-08', 2036: '2036-01-28', 2037: '2037-02-15', 2038: '2038-02-04', 2039: '2039-01-24', 2040: '2040-02-12' };
/** First day of the lunar year (always between 21 January and 21 February). */
export function tetDe(an) {
  for (let i = 0; !MEMO[an] && i < 32; i++) { const d = plus(`${an}-01-21`, i), p = LUNE.formatToParts(new Date(d + 'T04:00:00Z')), v = t => p.find(x => x.type === t)?.value; if (v('month') === '1' && v('day') === '1') MEMO[an] = d; }
  return MEMO[an]; }
/** Periods that can touch a year, in order of priority: [theme, first day, last day]. */
const periodes = an => [['noel', `${an}-12-01`, `${an}-12-28`], ['nouvelan', `${an - 1}-12-29`, `${an}-01-10`], ['nouvelan', `${an}-12-29`, `${an + 1}-01-10`], ['tet', plus(tetDe(an), -14), plus(tetDe(an), 7)]];
export const auCalendrier = date => (periodes(+date.slice(0, 4)).find(([, de, a]) => date >= de && date <= a) || [null])[0];
/** Current or next period of a theme. */
export const prochaine = (id, date) => { const an = +date.slice(0, 4), [, du, au] = [...periodes(an), ...periodes(an + 1)].filter(([k, , a]) => k === id && a >= date).sort((x, y) => x[1] < y[1] ? -1 : 1)[0]; return { du, au }; };
const reglage = s => ({ choix: 'auto', vol: true, taille: 100, tailleBonhomme: 100, tailleLuge: 100, video: true, musique: true, neige: true, force: 1, curseur: true, bonshommes: true, luge: true, ciel: true, projecteur: true, ...(s.theme || {}) });
/* id null = no theme: the carousel alone. diapos = its slides (carrousel.mjs); the ♪ button sits on the carousel */
const vue = (id, r, s) => { const l = r.video ? diapos(s, id) : []; return { id, vol: !!id && r.vol, video: l.length > 0, musique: !!id && r.musique && l.length > 0 && THEMES[id].musique, diapos: l, ...(id && r.taille !== 100 ? { taille: r.taille } : {}), ...(id && THEMES[id].hiver ? { neige: r.neige ? r.force : 0, curseur: id === 'noel' && r.neige && r.curseur } : {}), ...(id ? { bonshommes: r.bonshommes, ...(r.luge ? {} : { luge: false }), ...Object.fromEntries(['tailleBonhomme', 'tailleLuge'].filter(k => r[k] !== 100).map(k => [k, r[k]])) } : {}) }; };
/** The theme shown today, or null. */
export function actif(s, date) { const r = reglage(s), id = r.choix === 'auto' ? auCalendrier(date) : r.choix; return Object.hasOwn(THEMES, id || '') ? vue(id, r, s) : null; }
const seul = s => { const v = vue(null, reglage(s), s); return v.video ? v : null; };
const js = o => JSON.stringify(o).replace(/</g, '\\u003c');
/** Added to /api/ui.js: loads the theme on the public pages. Preview for one browser: ?theme=tet, back: ?theme=off. Never on the kiosk. */
export function script(s, date) {
  const r = reglage(s), tous = Object.fromEntries(Object.keys(THEMES).map(id => [id, vue(id, r, s)]));
  /* projecteur: the small projector beaming the top video (js/projecteur.js), with or without a theme */
  /* ciel: background after the visitor's clock (js/ciel.js), with or without a theme */
  return `${r.ciel ? '' : ';window.MB_CIEL=false'}${r.projecteur ? '' : ';window.MB_PROJ=false'};(function(){var T=${js(actif(s, date) || seul(s))},L=${js(tous)};try{var u=new URLSearchParams(location.search),q=u.get('theme');if(q==='off')sessionStorage.removeItem('mb-theme');else if(L[q])sessionStorage.setItem('mb-theme',q);T=L[sessionStorage.getItem('mb-theme')]||T;if(u.get('kiosque')==='1')T=null}catch(e){}if(!T||window.MB_MINI||/(^|\\.)kiosk\\./i.test(location.hostname))return;window.MB_THEME=T;if(T.id)document.documentElement.dataset.theme=T.id;var l=document.createElement('link');l.rel='stylesheet';l.href='css/theme.css';document.head.appendChild(l);var c=document.createElement('script');c.src='js/theme.js';document.head.appendChild(c)})();`; }
export const etat = (s, date) => ({ ...reglage(s), actif: actif(s, date)?.id || null, calendrier: auCalendrier(date), liste: Object.entries(THEMES).map(([id, t]) => ({ id, ...t, ...prochaine(id, date) })) });
export function lire(b, Err) {
  if (!b || typeof b !== 'object' || !(['auto', 'aucun'].includes(b.choix) || (typeof b.choix === 'string' && Object.hasOwn(THEMES, b.choix)))) throw new Err(400, 'Thème inconnu.');
  if (['vol', 'video', 'musique'].some(k => typeof b[k] !== 'boolean')) throw new Err(400, 'Réglages incomplets.');
  /* the winter options may be missing (a page opened before them): the saved ones stay (route in v2.mjs) */
  const hiver = ['neige', 'curseur', 'bonshommes', 'luge', 'ciel', 'projecteur'].filter(k => b[k] !== undefined); if (hiver.some(k => typeof b[k] !== 'boolean') || (b.force !== undefined && ![1, 2, 3].includes(b.force))) throw new Err(400, 'Réglages de la neige inconnus.');
  /* sizes of the flying cart, the snowman and the children, in % (owner, 30 Dec 2026); missing: the saved one stays */
  const tailles = ['taille', 'tailleBonhomme', 'tailleLuge'].filter(k => b[k] !== undefined); if (tailles.some(k => !Number.isInteger(b[k]) || b[k] < 50 || b[k] > (k === 'taille' ? 200 : 160))) throw new Err(400, 'Tailles : carriole de 50 à 200 %, bonhomme et enfants de 50 à 160 %.');
  return { choix: b.choix, vol: b.vol, ...Object.fromEntries(tailles.map(k => [k, b[k]])), video: b.video, musique: b.musique, ...Object.fromEntries(hiver.map(k => [k, b[k]])), ...(b.force !== undefined ? { force: b.force } : {}) }; }
