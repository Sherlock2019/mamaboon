// Website Switch (owner, 19 Dec 2026): sends the visitors of the current WordPress site (mamaboon.fr) to this site, or leaves them there.
// The owner pastes ONE line in WordPress, once: <script async src="…/api/bascule.js"></script>. This file answers it:
//   OFF: nothing happens. ON: the visitor goes to the matching page here. Our server down: the old site simply stays.
// ?nouveau=1 tries the new site for one browser while OFF; ?ancien=1 keeps the old site for one browser while ON.
import dns from 'node:dns/promises';
import { isIPv4 } from 'node:net';

const ANCIEN = (process.env.MB_ANCIEN || 'https://mamaboon.fr').replace(/\/$/, '');
export const CIBLES = ['v1', 'v2', 'v3'];
/* old page -> new page. The blog article and the two dish articles are not copied (owner: « forget blog »), so they stay readable on the old site. */
const PAGES = { menu: 'menu.html', contact: 'boutiques.html', 'notre-equipe': 'culture.html', 'missions-et-valeurs': 'culture.html', carriere: 'rejoindre.html',
  'conditions-generales-de-vente': 'cgv.html', 'mentions-legales-et-cgu': 'mentions-legales.html', 'charte-de-confidentialite': 'confidentialite.html', 'politique-en-matiere-de-cookies': 'confidentialite.html' };
const RESTENT = ['blog', 'histoire-famille-marque', 'le-banh-mi', 'le-bobun'];

/** Address of a version: new-mamaboon.x -> new-mamaboon-v3.x. Any other main address has one version only, itself. */
export const adresse = (base, cible) => cible === 'v1' ? base : base.replace(/^(https?:\/\/new-mamaboon)\./, `$1-${cible}.`);
/* address of the old site at o2switch, shown in the instructions to move the domain and to go back; editable (Jeff, 26 Dec 2026) */
const IP_ANCIENNE = '109.234.165.111';
export const ipPublique = v => typeof v === 'string' && isIPv4(v) && !/^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|22[4-9]|2[3-5]\d)\./.test(v);
export const etatBascule = s => ({ ipAncienne: ipPublique(s.bascule?.ipAncienne) ? s.bascule.ipAncienne : IP_ANCIENNE, actif: s.bascule?.actif === true, cible: CIBLES.includes(s.bascule?.cible) ? s.bascule.cible : 'v3', le: s.bascule?.le || null });
export const ligne = base => `<script async src="${base}/api/bascule.js"></script>`;

export function script(base, s) {
  const e = etatBascule(s);
  return `/* MamaBoon Website Switch */(function(){try{
var ON=${e.actif},B=${JSON.stringify(adresse(base, e.cible))},P=${JSON.stringify(PAGES)},R=${JSON.stringify(RESTENT)},L=location,q=new URLSearchParams(L.search),S=null;
if(!/(^|\\.)mamaboon\\.(fr|com)$/.test(L.hostname)||window.top!==window)return;
if(/^\\/wp-/.test(L.pathname)||q.has('elementor-preview')||q.has('preview')||q.has('elementor_library'))return;
try{S=sessionStorage}catch(x){}
if(q.get('ancien')==='1'){if(S)S.setItem('mb-ancien','1');return}
var T=q.get('nouveau')==='1';if(T&&S)S.removeItem('mb-ancien');
if(!T&&(!ON||(S&&S.getItem('mb-ancien'))||/(^|; )wp-settings-/.test(document.cookie)))return;
var c=L.pathname.split('/').filter(Boolean),en=c[0]==='en';if(en)c.shift();
if(R.indexOf(c[0])>=0)return;
var u=new URL((Object.prototype.hasOwnProperty.call(P,c[0])?P[c[0]]:''),B+'/');if(en)u.searchParams.set('lang','en');
q.forEach(function(v,k){if(/^(utm_|gclid|fbclid)/.test(k))u.searchParams.set(k,v)});
L.replace(u.href)}catch(x){}})();`;
}

/** Is the line on the current site, and where does the domain point? Fixed addresses only, nothing typed by a person. */
export async function verifierBascule(base) {
  const h = new URL(ANCIEN).hostname, ip = async n => (await dns.resolve4(n).catch(() => [])).sort(), [page, la, ici] = await Promise.all([
    fetch(ANCIEN + '/', { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (MamaBoon Website Switch)' } }).then(async r => r.ok ? { html: await r.text() } : { erreur: 'réponse ' + r.status }).catch(() => ({ erreur: 'ne répond pas' })), ip(h), ip(new URL(base).hostname)]);
  return { erreur: page.erreur || null, ligne: page.erreur ? null : page.html.includes(`${base}/api/bascule.js`), domaineIci: la.length > 0 && la.some(x => ici.includes(x)), ip: la.join(', '), ipIci: ici.join(', ') };
}
