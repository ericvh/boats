// The visitor's own settings. Kept in this browser (so a headset and a desktop each have their own)
// and the same for every boat. The page's settings box and the headset menu both change them here.

import { clubCourse } from './sail/coursecard.js';
import { cleanPeople, cleanSpots } from './sail/crew-list.js';

const KEY = 'boats.settings';
const DEFAULTS = {
  height: 1.76,        // the visitor's height, metres
  fitHeadset: false,   // in a headset, use that height in place of the one the headset measures
  crew: 0,             // people aboard in the simulator; 0 = what each boat's published figures count
  crewKg: 80,          // their average weight, kg
  crewAt: 'windward',  // where they sit: windward, hike, middle, leeward, below
  crewAlong: null,     // where they sit fore and aft: a share of the waterline from the stern (CREW in sail/boat.js), null = as the crew think best
  showCrew: 'helm',    // who is drawn aboard in the simulator: none, helm (whoever steers), all
  people: [],          // who they are, the one who steers first (sail/crew-list.js); those not named are the usual people
  crewSpots: {},       // where on deck they have been put, per boat (cleanSpots there); the others go where crewAt says
  tales: ['headLuff', 'mainLeech', 'shrouds'],   // which telltales the simulator shows (TALES)
  taleSize: 'normal',  // normal, large (easier to see in a headset), huge
  beamWidth: 'normal', // headset pointer beams: thin, normal, thick
  life: 'some',        // how often sea life turns up in the simulator: off, some, lots
  damage: true,        // sails can tear and the mast can come down in the simulator (sail/damage.js)
  clarity: 'auto',     // how clear its water is: auto (by latitude), or one of CLARITY in sail/sea.js
  landmarks: true,     // famous buildings, bridges and lighthouses at the places that have them (sail/landmarks.js)
  surroundings: 'drawn', // the simulator's sky and shores: drawn, or one of the pictures in SKYBOXES (sail/skybox.js)
  raceCard: 'W1',      // the course, starting sequence and preparatory flag of the next race (sail/race.js)
  raceBeat: 'short',
  raceStart: 'five',
  racePrep: 'P',
  raceAllow: [],       // what the boats may have in a race the host lays for others (ALLOWS in sail/race.js): none unless chosen
  raceDamage: null,    // sails tearing and masts coming down in a race the committee lays: true or false for every boat, null as each has it
  raceStars: false,    // bonus stars out on the course in a race with others: sail through one for a hazard to send to another boat (sail/stars.js)
  raceStartAt: '',    // a club course's start line: '' where the card has it, a buoy's name ('D', '7'), or a spot dropped on the chart ('@x,z', metres)
  raceFinishAt: '',   // and its finish line: '' through the start line, or a line of its own, as raceStartAt
  raceAids: true,      // the beam over the next mark and the band along the starting line
  palmMenu: true,      // turn a hand palm up and look at it to open the headset menu
  developer: false,    // design feedback: mark spots on the boat and file them as issues (feedback.js)
  ghToken: '',         // GitHub token for filing them; kept in this browser only
  saveRepo: '',        // the visitor's own GitHub repository for saving to: owner/repo[/folder] (backup.js)
  saveToken: '',       // a token for that repository alone; kept in this browser only
  christmas: null,     // Christmas lights and snow in the walkthrough, in season: true, 'off', or null = as season.js has it that day
  fireworks: null,     // New Year fireworks there; null = with the lights on New Year's Eve and Day
  layout: 'line',      // how the walkthrough's boats lie: line, circle or marina (berths.js)
  notInHarbor: [],     // boats left out of the visitor's harbor, by id (harbor.js); a boat not named here is in it
  boatOptions: {},     // per boat, the options chosen (options.js): { mono48: { sprayhood: true }, mono25: { keel: 'fin' } }
  takeCrew: true,      // others in the room may come aboard your boat as crew (sail/mates.js)
  sailor: '',          // your name, as other boats see it when sailing together (sail/net.js); empty = your boat's name
};
/** The sets of telltales on offer. */
export const TALES = [['headLuff', 'Headsail luff'], ['headLeech', 'Headsail leech'], ['mainLuff', 'Main luff'], ['mainLeech', 'Main leech'], ['shrouds', 'Shrouds']];

export const HEIGHT = { min: 1.2, max: 2.1 };
const EYES_BELOW_TOP = 0.11;   // eyes to the top of the head, metres

export const eyeLevel = (height) => height - EYES_BELOW_TOP;
export const heightFromEyes = (eye) => eye + EYES_BELOW_TOP;
/** A height in both units: "1.76 m · 5′ 9″". */
export function heightText(height) {
  const inches = Math.round(height / 0.0254);
  return `${height.toFixed(2)} m · ${Math.floor(inches / 12)}′ ${inches % 12}″`;
}

const clean = {
  height: (v) => (Number.isFinite(v) ? Math.round(Math.min(HEIGHT.max, Math.max(HEIGHT.min, v)) * 100) / 100 : DEFAULTS.height),
  fitHeadset: (v) => v === true,
  crew: (v) => (Number.isFinite(v) ? Math.round(Math.min(12, Math.max(0, v))) : DEFAULTS.crew),
  crewKg: (v) => (Number.isFinite(v) ? Math.round(Math.min(150, Math.max(30, v))) : DEFAULTS.crewKg),
  showCrew: (v) => (['none', 'helm', 'all'].includes(v) ? v : DEFAULTS.showCrew),
  people: cleanPeople,
  crewSpots: cleanSpots,
  tales: (v) => (Array.isArray(v) ? TALES.map(([k]) => k).filter((k) => v.includes(k)) : DEFAULTS.tales),
  beamWidth: (v) => (['thin', 'normal', 'thick'].includes(v) ? v : DEFAULTS.beamWidth),
  life: (v) => (['off', 'some', 'lots'].includes(v) ? v : DEFAULTS.life),
  damage: (v) => v !== false,
  clarity: (v) => (['auto', 'gin', 'clear', 'coast', 'murky'].includes(v) ? v : DEFAULTS.clarity),
  landmarks: (v) => v !== false,
  surroundings: (v) => (['drawn', 'hills', 'fjord', 'amalfi'].includes(v) ? v : DEFAULTS.surroundings),
  raceCard: (v) => (['W1', 'W2', 'W3', 'T1', 'O1'].includes(v) || clubCourse(v) ? v : DEFAULTS.raceCard),      // or a club's course, 'ayc:B-1' (sail/coursecard.js)
  raceBeat: (v) => (['short', 'medium', 'long'].includes(v) ? v : DEFAULTS.raceBeat),
  raceStart: (v) => (['five', 'three', 'one'].includes(v) ? v : DEFAULTS.raceStart),
  racePrep: (v) => (['P', 'I', 'U', 'black'].includes(v) ? v : DEFAULTS.racePrep),
  raceStartAt: (v) => (typeof v === 'string' && /^([A-Z]{1,2}|[0-9]{1,2}|@-?\d{1,5}(\.\d+)?,-?\d{1,5}(\.\d+)?)?$/.test(v) ? v : ''),
  raceFinishAt: (v) => (typeof v === 'string' && /^([A-Z]{1,2}|[0-9]{1,2}|@-?\d{1,5}(\.\d+)?,-?\d{1,5}(\.\d+)?)?$/.test(v) ? v : ''),
  raceAids: (v) => v !== false,
  raceStars: (v) => v === true,
  raceAllow: (v) => (Array.isArray(v) ? ['hazards', 'trim', 'steer', 'engine', 'move'].filter((k) => v.includes(k)) : []),
  raceDamage: (v) => (typeof v === 'boolean' ? v : null),
  palmMenu: (v) => v !== false,
  developer: (v) => v === true,
  ghToken: (v) => (typeof v === 'string' ? v.slice(0, 200) : ''),
  saveRepo: (v) => (typeof v === 'string' ? v.slice(0, 200) : ''),
  saveToken: (v) => (typeof v === 'string' ? v.slice(0, 200) : ''),
  taleSize: (v) => (['normal', 'large', 'huge'].includes(v) ? v : DEFAULTS.taleSize),
  crewAt: (v) => (['windward', 'hike', 'middle', 'leeward', 'below'].includes(v) ? v : DEFAULTS.crewAt),
  crewAlong: (v) => (Number.isFinite(v) ? Math.round(Math.min(0.8, Math.max(0.1, v)) * 100) / 100 : null),
  christmas: (v) => (v === true || v === 'off' ? v : null),      // false was once kept for everyone who had not turned them on
  fireworks: (v) => (typeof v === 'boolean' ? v : null),
  layout: (v) => (['line', 'circle', 'marina'].includes(v) ? v : DEFAULTS.layout),
  notInHarbor: (v) => (Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string' && /^[\w-]{1,40}$/.test(id)))].slice(0, 500) : []),
  takeCrew: (v) => v !== false,
  sailor: (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 20) : ''),
  boatOptions: (v) => {   // { boat id: { option id: true | false, or the id of the version chosen } }, ids of letters, digits, - and _ only
    const ok = (k) => /^[\w-]{1,40}$/.test(k), out = {};
    if (v && typeof v === 'object') for (const [b, opts] of Object.entries(v)) {
      if (!ok(b) || !opts || typeof opts !== 'object') continue;
      const o = Object.fromEntries(Object.entries(opts).filter(([k, x]) => ok(k) && (typeof x === 'boolean' || (typeof x === 'string' && ok(x)))));
      if (Object.keys(o).length) out[b] = o;
    }
    return out;
  },
};

function load() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked, or not ours */ }
  const out = { ...DEFAULTS };
  for (const k in DEFAULTS) if (saved && k in saved) out[k] = clean[k](saved[k]);
  return out;
}

export const settings = load();
const listeners = new Set();
export const onSettings = (f) => listeners.add(f);

export function changeSettings(changes) {
  for (const k in changes) settings[k] = clean[k](changes[k]);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* lasts until the page closes */ }
  for (const f of listeners) f(settings);
}

/** Settings that stay in this browser: the tokens, and where to save. */
const HERE_ONLY = ['ghToken', 'saveToken', 'saveRepo'];
/** The settings as they may leave this browser, in a file or a repository: never a token. */
export const settingsToKeep = () => Object.fromEntries(Object.entries(settings).filter(([k]) => !HERE_ONLY.includes(k)));
/** Settings read from a file: those this version knows, each checked, and nothing that stays in the browser. */
export const restoreSettings = (x) => changeSettings(Object.fromEntries(Object.keys(DEFAULTS).filter((k) => !HERE_ONLY.includes(k) && Object.hasOwn(x, k)).map((k) => [k, x[k]])));
