/* Boon Brain calendar (owner, 20 Dec 2026: « a calendar with holidays and upcoming events for each location … events, sport, cultural,
   business, holidays … live update »). Three sources, each with the date it was last read:
   - French public holidays: calculated (Easter rule), always exact;
   - school holidays, zone B (académie de Nice): the Ministry's open data, read once a day, kept in DATA/calendrier-ecoles.json;
   - events: a list checked on the organisers' or the Palais des Festivals' pages (date of the check and link kept), plus the ones the
     owner adds in Boon Brain. Dates not yet published are marked « à confirmer », never guessed. */
import fs from 'node:fs'; import path from 'node:path';
const AUTRE = !!process.env.MB_NOM; /* another restaurant's BoonOS (resto.mjs): its own town, none of MamaBoon's local events; school holidays only where zone Nice applies */
export const LIEUX = AUTRE ? { sophia: process.env.MB_VILLE || process.env.MB_NOM } : { antibes: 'Antibes', cannes: 'Cannes', nice: 'Nice', sophia: 'Sophia Antipolis' };
export const TYPES = { ferie: 'Jour férié', ecole: 'Vacances scolaires', culture: 'Culture', sport: 'Sport', affaires: 'Affaires et congrès', nautisme: 'Yachts et nautisme', autre: 'Autre' };
const J = /^\d{4}-\d{2}-\d{2}$/;
const plus = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/* checked 20 Dec 2026 (web search; official sites first) */
const EVENEMENTS = [
  { id: 'mipim-2027', titre: 'MIPIM (immobilier, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-03-16', fin: '2027-03-19', source: 'https://www.mipim.com/practical-information', verifie: '2026-12-20', note: 'Palais des Festivals ; certains agendas indiquent le 15' },
  { id: 'cannes-fdc-2027', titre: 'Festival de Cannes (80e édition)', lieu: 'cannes', type: 'culture', debut: '2027-05-11', fin: '2027-05-22', source: 'https://en.palaisdesfestivals.com/offers/festival-de-cannes-cannes-en-3657207/', verifie: '2026-12-20' },
  { id: 'cannes-lions-2027', titre: 'Cannes Lions (publicité, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-06-21', fin: '2027-06-25', source: 'https://en.palaisdesfestivals.com/offers/cannes-lions-international-festival-of-creativity-cannes-en-3657190/', verifie: '2026-12-20', note: 'en 2027 le festival s’étend hors du Palais' },
  { id: 'jazz-juan-2027', titre: 'Jazz à Juan', lieu: 'antibes', type: 'culture', debut: '2027-07-08', fin: '2027-07-18', source: 'https://jazzajuan.com/', verifie: '2026-12-20', confirme: false, note: 'dates d’une seule source non officielle (2026 : 9–19 juillet)' },
  { id: 'cannes-yachting-2027', titre: 'Cannes Yachting Festival (salon nautique)', lieu: 'cannes', type: 'nautisme', debut: '2027-09-07', fin: '2027-09-12', source: 'https://en.palaisdesfestivals.com/offers/cannes-yachting-festival-cannes-en-3657210/', verifie: '2026-12-20' },
  { id: 'sophia-summit-2027', titre: 'SophI.A Summit (intelligence artificielle)', lieu: 'sophia', type: 'affaires', debut: '2027-11-15', fin: '2027-11-30', source: 'https://3ia.univ-cotedazur.eu/about/events', verifie: '2026-12-20', confirme: false, note: 'chaque année fin novembre ; dates 2027 pas encore publiées' },
  /* owner, 20 Dec 2026: « you forget yacht events … all events in Antibes, Cannes, Nice and Sophia ». Dates read on the linked page; « confirme: false » = not read there, or sources disagree */
  { id: 'noel-nice-2026', titre: 'Marché de Noël de Nice', lieu: 'nice', type: 'culture', debut: '2026-11-27', fin: '2027-01-03', source: 'https://recreanice.fr/noel-06-animations-marche-festivites-sorties', verifie: '2026-12-20', confirme: false, note: 'ouverture donnée entre le 25 et le 27 novembre selon les sites ; fin le 3 janvier partout' },
  { id: 'noel-cannes-2026', titre: 'Marché de Noël de Cannes', lieu: 'cannes', type: 'culture', debut: '2026-11-27', fin: '2027-01-03', source: 'https://recreanice.fr/noel-06-animations-marche-festivites-sorties', verifie: '2026-12-20', confirme: false, note: 'fin le 3 janvier selon tous les agendas lus' },
  { id: 'noel-antibes-2026', titre: 'Fêtes de fin d’année à Antibes Juan-les-Pins', lieu: 'antibes', type: 'culture', debut: '2026-12-05', fin: '2027-01-03', source: 'https://www.antibesjuanlespins.com/toute-l-offre/fetes-de-fin-d-annee-2032046', verifie: '2026-12-20' },
  { id: 'feu-juan-2027', titre: 'Feu d’artifice du Nouvel An, 18 h, baie de Juan-les-Pins', lieu: 'antibes', type: 'culture', debut: '2027-01-01', fin: '2027-01-01', source: 'https://antibes-info.fr/feux-dartifice-antibes/', verifie: '2026-12-20' },
  { id: 'promclassic-2027', titre: 'Prom’Classic (course de 10 km)', lieu: 'nice', type: 'sport', debut: '2027-01-10', fin: '2027-01-10', source: 'https://www.explorenicecotedazur.com/en/event/promclassic/', verifie: '2026-12-20' },
  { id: 'midem-2027', titre: 'MIDEM (musique)', lieu: 'cannes', type: 'affaires', debut: '2027-01-19', fin: '2027-01-21', source: 'https://en.cannes-france.com/events/all-agenda/professional-events-agenda/', verifie: '2026-12-20', confirme: false, note: 'dates vues dans l’agenda de Cannes par la recherche, page non relue' },
  { id: 'carnaval-nice-2027', titre: 'Carnaval de Nice', lieu: 'nice', type: 'culture', debut: '2027-02-09', fin: '2027-02-28', source: 'https://www.nicecarnaval.com/en/', verifie: '2026-12-20', note: 'batailles de fleurs les 17, 20, 24 et 27 février' },
  { id: 'waicf-2027', titre: 'WAICF (intelligence artificielle)', lieu: 'cannes', type: 'affaires', debut: '2027-02-10', fin: '2027-02-11', source: 'https://waicf.bnetwork.com/en/Home/AboutTheEvent', verifie: '2026-12-20' },
  { id: 'canneseries-2027', titre: 'Canneseries', lieu: 'cannes', type: 'culture', debut: '2027-02-12', fin: '2027-02-17', source: 'https://en.palaisdesfestivals.com/offers/canneseries-cannes-en-3754602/', verifie: '2026-12-20' },
  { id: 'jeux-cannes-2027', titre: 'Festival International des Jeux', lieu: 'cannes', type: 'culture', debut: '2027-02-26', fin: '2027-02-28', source: 'https://www.cannes.com/fr/agenda/evenements/saison-des-spectacles-du-palais-des-festivals-2026-2027/festival-international-des-jeux-2027.html', verifie: '2026-12-20' },
  { id: 'foire-nice-2027', titre: 'Foire de Nice', lieu: 'nice', type: 'autre', debut: '2027-03-06', fin: '2027-03-14', source: 'https://www.jds.fr/nice/foires-et-salons/foires/foire-internationale-de-nice-171824_A', verifie: '2026-12-20', confirme: false, note: 'date d’un agenda, pas encore de l’organisateur' },
  { id: 'paris-nice-2027', titre: 'Paris-Nice, dernière étape (cyclisme)', lieu: 'nice', type: 'sport', debut: '2027-03-14', fin: '2027-03-14', source: 'https://www.uci.org/competition-details/2027/ROA/79676', verifie: '2026-12-20', confirme: false, note: 'course du 7 au 14 mars ; arrivée à Nice comme chaque année, parcours pas encore confirmé' },
  { id: 'aktantis-2027', titre: 'Conférence IoT et 6G d’Aktantis', lieu: 'sophia', type: 'affaires', debut: '2027-03-30', fin: '2027-03-30', source: 'https://www.aktantis.com/2026/12/18/conference-iot-connectivite-6g-aktantis-du-capteur-au-datacenter/', verifie: '2026-12-20', confirme: false, note: 'date vue par la recherche, page non relue' },
  { id: 'amwc-2027', titre: 'AMWC (médecine esthétique, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-04-01', fin: '2027-04-03', source: 'https://en.cannes-france.com/events/all-agenda/professional-events-agenda/', verifie: '2026-12-20', confirme: false, note: 'dates vues dans l’agenda de Cannes par la recherche, page non relue' },
  { id: 'semi-nice-2027', titre: 'Semi-marathon de Nice', lieu: 'nice', type: 'sport', debut: '2027-04-04', fin: '2027-04-04', source: 'https://www.endu.fr/plans/running/semi-marathon-de-nice', verifie: '2026-12-20' },
  { id: 'artfair-antibes-2027', titre: 'Antibes Art Fair (antiquités et art)', lieu: 'antibes', type: 'culture', debut: '2027-04-10', fin: '2027-04-19', source: 'https://www.fleamapket.com/listing/antibes-art-fair/', verifie: '2026-12-20', confirme: false, note: 'un seul agenda donne ces jours' },
  { id: 'playazur-2027', titre: 'Play Azur Festival (jeux vidéo, mangas)', lieu: 'nice', type: 'culture', debut: '2027-04-17', fin: '2027-04-18', source: 'https://lagendageek.com/lieu/nice-06-acropolis/', verifie: '2026-12-20' },
  { id: 'voiles-antibes-2027', titre: 'Les Voiles d’Antibes (yachts classiques)', lieu: 'antibes', type: 'nautisme', debut: '2027-06-02', fin: '2027-06-06', source: 'https://voilesdantibes.com/', verifie: '2026-12-20', note: 'Port Vauban et Bastion Saint-Jaume' },
  { id: 'datacloud-2027', titre: 'Datacloud Global Congress', lieu: 'cannes', type: 'affaires', debut: '2027-06-02', fin: '2027-06-04', source: 'https://www.cannespropertiesevents.com/post/cannes-congress-calendar-2027', verifie: '2026-12-20', confirme: false, note: 'calendrier non officiel' },
  { id: 'acnap-2027', titre: 'ACNAP (congrès de cardiologie)', lieu: 'sophia', type: 'affaires', debut: '2027-06-11', fin: '2027-06-12', source: 'https://meetingspremium.com/fr/congres/ville/sophia-antipolis', verifie: '2026-12-20', confirme: false, note: 'agenda non officiel' },
  { id: 'jazz-nice-2027', titre: 'Nice Jazz Fest', lieu: 'nice', type: 'culture', debut: '2027-07-22', fin: '2027-07-25', source: 'https://www.jds.fr/nice/manifestations/festival/nice-jazz-festival-171711_A', verifie: '2026-12-20', confirme: false, note: 'juillet 2027 annoncé ; jours exacts pas encore publiés' },
  { id: 'ironman-nice-2027', titre: 'Ironman Nice et Ironman 70.3', lieu: 'nice', type: 'sport', debut: '2027-09-12', fin: '2027-09-12', source: 'https://www.ahotu.com/event/ironman-france-nice', verifie: '2026-12-20', confirme: false, note: 'plusieurs agendas d’accord, page de l’organisateur non lue' },
  { id: 'regates-royales-2027', titre: 'Régates Royales (yachts classiques)', lieu: 'cannes', type: 'nautisme', debut: '2027-09-18', fin: '2027-09-25', source: 'https://en.cannes-france.com/offers/royal-regattas-cannes-en-3605713/', verifie: '2026-12-20', confirme: false, note: 'les agendas ne sont pas d’accord : entre le 18 et le 26 septembre' },
  { id: 'tfwa-2027', titre: 'TFWA (duty free, salon)', lieu: 'cannes', type: 'affaires', debut: '2027-10-03', fin: '2027-10-07', source: 'https://en.palaisdesfestivals.com/offers/tfwa-world-exhibition-conference-cannes-en-3657198/', verifie: '2026-12-20' },
  { id: 'mipcom-2027', titre: 'MIPCOM (télévision, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-10-18', fin: '2027-10-21', source: 'https://en.palaisdesfestivals.com/offers/mipcom-cannes-en-3657203/', verifie: '2026-12-20' },
  { id: 'mariage-nice-2027', titre: 'Salon du Mariage', lieu: 'nice', type: 'autre', debut: '2027-10-23', fin: '2027-10-24', source: 'https://www.lesalondumariage.com/nice', verifie: '2026-12-20' },
  { id: 'mapic-2027', titre: 'MAPIC (commerce, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-11-03', fin: '2027-11-04', source: 'https://www.mapic.com/', verifie: '2026-12-20' },
  { id: 'marathon-2027', titre: 'Marathon Nice-Cannes (passe par Antibes)', lieu: 'tous', type: 'sport', debut: '2027-11-07', fin: '2027-11-07', source: 'https://www.nicepremium.fr/actualites/marathon-nice-cannes-2027-les-inscriptions-sont-ouvertes-pour-la-19e-edition/', verifie: '2026-12-20', note: 'routes fermées le long de la mer' },
  { id: 'iltm-2027', titre: 'ILTM (voyage de luxe, congrès)', lieu: 'cannes', type: 'affaires', debut: '2027-11-29', fin: '2027-12-02', source: 'https://www.cannespropertiesevents.com/post/cannes-congress-calendar-2027', verifie: '2026-12-20', confirme: false, note: 'calendrier non officiel' }
];
const paques = a => { const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451), mo = Math.floor((i + m - 7 * n + 114) / 31), j = ((i + m - 7 * n + 114) % 31) + 1; return `${a}-${String(mo).padStart(2, '0')}-${String(j).padStart(2, '0')}`; };
export const feries = a => { const p = paques(a); return [[`${a}-01-01`, 'Jour de l’an'], [plus(p, 1), 'Lundi de Pâques'], [`${a}-05-01`, 'Fête du Travail'], [`${a}-05-08`, 'Victoire 1945'], [plus(p, 39), 'Ascension'], [plus(p, 50), 'Lundi de Pentecôte'], [`${a}-07-14`, 'Fête nationale'], [`${a}-08-15`, 'Assomption'], [`${a}-11-01`, 'Toussaint'], [`${a}-11-11`, 'Armistice 1918'], [`${a}-12-25`, 'Noël']]
  .map(([j, t]) => ({ id: 'ferie-' + j, titre: t, lieu: 'tous', type: 'ferie', debut: j, fin: j, source: 'calcul (Code du travail, art. L3133-1)', verifie: '' })); };

export function creerCalendrier({ DATA, reglages, sauver, Err, fetch: f = globalThis.fetch, maintenant = () => Date.now() }) {
  const FE = path.join(DATA, 'calendrier-ecoles.json');
  const ecoles = () => { try { return JSON.parse(fs.readFileSync(FE, 'utf8')); } catch { return { le: '', periodes: [] }; } };
  let erreur = '';
  async function lireEcoles() { if (AUTRE && process.env.MB_ECOLES !== '1') return;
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
    const E = ecoles(), an = +de.slice(0, 4), tout = [...feries(an), ...feries(an + 1), ...feries(an + 2), ...(E.periodes || []).map(p => ({ id: 'ecole-' + p.debut, titre: p.titre + ' (zone B)', lieu: 'tous', type: 'ecole', debut: p.debut, fin: p.fin, source: E.source, verifie: (E.le || '').slice(0, 10) })),
      ...(AUTRE ? [] : EVENEMENTS), ...ajoutes().map(e => ({ ...e, ajoute: true }))];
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
