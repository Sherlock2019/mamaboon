/* Boon Brain calendar (owner, 20 Dec 2026: « a calendar with holidays and upcoming events for each location … events, sport, cultural,
   business, holidays … live update »). Three sources, each with the date it was last read:
   - French public holidays: calculated (Easter rule), always exact;
   - school holidays, zone B (académie de Nice): the Ministry's open data, read once a day, kept in DATA/calendrier-ecoles.json;
   - events: a list checked on the organisers' or the Palais des Festivals' pages (date of the check and link kept), plus the ones the
     owner adds in Boon Brain. Dates not yet published are marked « à confirmer », never guessed. */
import fs from 'node:fs'; import path from 'node:path';
export const LIEUX = { antibes: 'Antibes', cannes: 'Cannes', sophia: 'Sophia Antipolis' };
export const TYPES = { ferie: 'Jour férié', ecole: 'Vacances scolaires', culture: 'Culture', sport: 'Sport', affaires: 'Affaires et congrès', autre: 'Autre' };
const J = /^\d{4}-\d{2}-\d{2}$/;
const plus = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/* checked 20 Dec 2026 (web search; official sites first) */
const EVENEMENTS = [
  { id: 'mipim-2027', titre: 'MIPIM (immobilier, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-03-16', fin: '2027-03-19', source: 'https://www.mipim.com/practical-information', verifie: '2026-12-20', note: 'Palais des Festivals ; certains agendas indiquent le 15' },
  { id: 'cannes-fdc-2027', titre: 'Festival de Cannes (80e édition)', lieu: 'cannes', type: 'culture', debut: '2027-05-11', fin: '2027-05-22', source: 'https://en.palaisdesfestivals.com/offers/festival-de-cannes-cannes-en-3657207/', verifie: '2026-12-20' },
  { id: 'cannes-lions-2027', titre: 'Cannes Lions (publicité, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-06-21', fin: '2027-06-25', source: 'https://en.palaisdesfestivals.com/offers/cannes-lions-international-festival-of-creativity-cannes-en-3657190/', verifie: '2026-12-20', note: 'en 2027 le festival s’étend hors du Palais' },
  { id: 'jazz-juan-2027', titre: 'Jazz à Juan', lieu: 'antibes', type: 'culture', debut: '2027-07-08', fin: '2027-07-18', source: 'https://jazzajuan.com/', verifie: '2026-12-20', confirme: false, note: 'dates d’une seule source non officielle (2026 : 9–19 juillet)' },
  { id: 'cannes-yachting-2027', titre: 'Cannes Yachting Festival (salon nautique)', lieu: 'cannes', type: 'affaires', debut: '2027-09-07', fin: '2027-09-12', source: 'https://en.palaisdesfestivals.com/offers/cannes-yachting-festival-cannes-en-3657210/', verifie: '2026-12-20' },
  { id: 'sophia-summit-2027', titre: 'SophI.A Summit (intelligence artificielle)', lieu: 'sophia', type: 'affaires', debut: '2027-11-15', fin: '2027-11-30', source: 'https://3ia.univ-cotedazur.eu/about/events', verifie: '2026-12-20', confirme: false, note: 'chaque année fin novembre ; dates 2027 pas encore publiées' }
];
const paques = a => { const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451), mo = Math.floor((i + m - 7 * n + 114) / 31), j = ((i + m - 7 * n + 114) % 31) + 1; return `${a}-${String(mo).padStart(2, '0')}-${String(j).padStart(2, '0')}`; };
export const feries = a => { const p = paques(a); return [[`${a}-01-01`, 'Jour de l’an'], [plus(p, 1), 'Lundi de Pâques'], [`${a}-05-01`, 'Fête du Travail'], [`${a}-05-08`, 'Victoire 1945'], [plus(p, 39), 'Ascension'], [plus(p, 50), 'Lundi de Pentecôte'], [`${a}-07-14`, 'Fête nationale'], [`${a}-08-15`, 'Assomption'], [`${a}-11-01`, 'Toussaint'], [`${a}-11-11`, 'Armistice 1918'], [`${a}-12-25`, 'Noël']]
  .map(([j, t]) => ({ id: 'ferie-' + j, titre: t, lieu: 'tous', type: 'ferie', debut: j, fin: j, source: 'calcul (Code du travail, art. L3133-1)', verifie: '' })); };

export function creerCalendrier({ DATA, reglages, sauver, Err, fetch: f = globalThis.fetch, maintenant = () => Date.now() }) {
  const FE = path.join(DATA, 'calendrier-ecoles.json');
  const ecoles = () => { try { return JSON.parse(fs.readFileSync(FE, 'utf8')); } catch { return { le: '', periodes: [] }; } };
  let erreur = '';
  async function lireEcoles() {
    try { const u = 'https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records?where=' + encodeURIComponent(`location="Nice" and end_date>="${new Date(maintenant() - 30 * 864e5).toISOString().slice(0, 10)}"`) + '&order_by=start_date&limit=40&select=description,start_date,end_date,population';
      const r = await f(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status); const d = await r.json();
      /* dates are the evening before (UTC): a holiday starts the day after start_date, and pupils are back on end_date */
      const vus = new Set(), periodes = (d.results || []).filter(x => x.population !== 'Enseignants').map(x => ({ titre: x.description, debut: plus(x.start_date.slice(0, 10), 1), fin: plus(x.end_date.slice(0, 10), x.start_date === x.end_date ? 1 : 0) })).filter(x => J.test(x.debut) && !vus.has(x.titre + x.debut) && vus.add(x.titre + x.debut));
      if (!periodes.length) throw new Error('aucune période');
      fs.writeFileSync(FE + '.tmp', JSON.stringify({ le: new Date(maintenant()).toISOString(), source: 'https://data.education.gouv.fr (fr-en-calendrier-scolaire, Nice, zone B)', periodes })); fs.renameSync(FE + '.tmp', FE); erreur = '';
    } catch (e) { erreur = String(e.message || e).slice(0, 120); }
  }
  const ajoutes = () => (reglages().calendrier || []).filter(e => e && J.test(e.debut || ''));
  function liste({ de, a, lieu = '', type = '' } = {}) {
    const E = ecoles(), an = +de.slice(0, 4), tout = [...feries(an), ...feries(an + 1), ...(E.periodes || []).map(p => ({ id: 'ecole-' + p.debut, titre: p.titre + ' (zone B)', lieu: 'tous', type: 'ecole', debut: p.debut, fin: p.fin, source: E.source, verifie: (E.le || '').slice(0, 10) })),
      ...EVENEMENTS, ...ajoutes().map(e => ({ ...e, ajoute: true }))];
    return tout.filter(e => (e.fin || e.debut) >= de && e.debut <= a && (!lieu || e.lieu === 'tous' || e.lieu === lieu) && (!type || e.type === type)).sort((x, y) => x.debut.localeCompare(y.debut) || x.titre.localeCompare(y.titre));
  }
  const etat = () => ({ ecoles: { le: ecoles().le, erreur }, lieux: LIEUX, types: TYPES });
  function ajouter(b) {
    const s = (v, n) => String(v ?? '').trim().slice(0, n), e = { id: 'u-' + Date.now().toString(36), titre: s(b.titre, 100), lieu: s(b.lieu, 10), type: s(b.type, 10), debut: s(b.debut, 10), fin: s(b.fin || b.debut, 10), source: s(b.source, 300), note: s(b.note, 200), verifie: new Date(maintenant()).toISOString().slice(0, 10) };
    if (!e.titre || !LIEUX[e.lieu] && e.lieu !== 'tous' || !TYPES[e.type] || !J.test(e.debut) || !J.test(e.fin) || e.fin < e.debut) throw new Err(400, 'Titre, lieu, type et dates (fin après début) sont obligatoires.');
    if (e.source && !/^https?:\/\//.test(e.source)) throw new Err(400, 'La source doit être un lien http(s).');
    sauver(x => { x.calendrier = [...(x.calendrier || []), e].slice(-300); }); return e;
  }
  function retirer(id) { if (!(reglages().calendrier || []).some(e => e.id === id)) throw new Err(404, 'Événement introuvable (seuls les événements ajoutés peuvent être retirés).'); sauver(x => { x.calendrier = (x.calendrier || []).filter(e => e.id !== id); }); }
  return { liste, etat, ajouter, retirer, lireEcoles };
}
