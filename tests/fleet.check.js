// Boats that come from other repositories: a fleet of them behind one link (src/boats/imported.js), how the simulator takes them in
// (src/sail/adopt.js), and the kinds of boat that this site has none of its own of: a trimaran, a beach cat with her crew on the
// trapeze, and a dinghy with one sail.   tests/run.sh fleet.check.js
import { SAILING, LIKE, fitted, bowOf } from '../src/sail/specs.js';
import { POLARS, TWS, TWA } from '../src/sail/polars.js';
import { adopt, outside } from '../src/sail/adopt.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Crew } from '../src/sail/crew.js';
import { settle } from '../src/sail/polar.js';
import { figures } from '../src/sail/particulars.js';
import { checkSailing, fetchBoats } from '../src/boats/imported.js';
import { SAILING as TEMPLATE } from '../boat-template/sailing.js';
import { POLARS as TEMPLATE_POLARS } from '../boat-template/polars.js';

const log = globalThis.print || console.log; let bad = 0, n = 0;
function check(what, ok, more = '') { n++; if (!ok) bad++; log(`${ok ? ' ok ' : 'FAIL'} ${what}${more !== '' ? `   ${more}` : ''}`); }

/** A trimaran of 24 feet. */
const TRIMARAN = {
  loa: 7.4,
  displacement: 1056,
  weighed: 'as published, with a crew of 3 (240 kg)',
  crewIn: { n: 3, kg: 80 },
  mono: true,
  lwl: 7.2,
  hull: { c: 0, keelLine: [[0, 0.02], [0.1, 0], [0.676, -0.17], [1.396, -0.336], [2.26, -0.479], [3.124, -0.547], [3.988, -0.537], [4.852, -0.457], [5.716, -0.321], [6.436, -0.179], [6.94, -0.073], [7.3, 0], [7.4, 0.95]], deckHalf: [[0, 0.612], [0.74, 0.703], [1.48, 0.777], [2.22, 0.828], [2.96, 0.849], [3.7, 0.841], [4.44, 0.792], [5.18, 0.691], [5.92, 0.529], [6.66, 0.3], [7.03, 0.159], [7.252, 0.066], [7.4, 0.03]], nS: [[0, 1.6], [2.22, 1.55], [5.18, 1.5], [7.4, 1.15]], mS: [[0, 1.15], [2.22, 1.1], [5.18, 1.05], [7.4, 1]], deck: 0.834, ends: [0.1, 7.3], amas: { x: 2.52, half: [[0.75, 0.125], [1.38, 0.173], [2.01, 0.213], [2.64, 0.24], [3.27, 0.25], [3.9, 0.245], [4.53, 0.228], [5.16, 0.196], [5.79, 0.148], [6.42, 0.083], [7.05, 0.007]], keelLine: [[0.75, 0.15], [2.1, 0.03], [4, -0.03], [5.7, 0.05], [6.6, 0.18], [7.05, 0.4]], deck: 0.68 } },
  unballasted: true,
  kg: 0.45,
  keel: { kind: 'board', draft: 1.65, draftUp: 0.3, chord: 0.5, s: 3.57 },
  rudder: { draft: 1.05, chord: 0.36, s: -0.17, tiller: true },
  main: { area: 24, neck: [1.5, 3.89], clew: [1.5, 0.55], head: [10.2, 3.54], boomMax: 70, battens: { n: 6, full: 6 } },
  headsails: [{ id: 'jib', name: 'Jib', kind: 'jib', area: 15, tack: [1.17, 7.1], head: [8.75, 4.19], clew: [1.47, 3.47] }, { id: 'screecher', name: 'Screecher', kind: 'code0', area: 29, tack: [1.12, 8.5], head: [9.1, 4.03], clew: [1.62, 2.14] }],
  windage: { front: 3.3, side: 6.8, y: 0.7 },
  engine: { n: 1, kw: 4.5, sep: 0 },
  rail: 2.42,
  heel: 12,
  residuary: { fn: [0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.8, 1, 1.5, 2], rr: [0, 0.00054, 0.00144, 0.00324, 0.00648, 0.01152, 0.0207, 0.0324, 0.0414, 0.0468, 0.0486, 0.0486, 0.0468, 0.0432, 0.0414] },
  fit: { traveller: [0, 0.9, 0.24], track: 0.55, lead: 0.73, leadAft: 2.55, shroud: [0.73, 2.23, 3.8], roll: 0.68, below: [0.1, 2.75], tiller: [0.96, 1.15], dials: [0.55, 0.97, 2.73] },
};
/** A beach cat of 20 feet. */
const BEACH = {
  loa: 6.1,
  displacement: 340,
  weighed: 'as published, with a crew of 2 (150 kg)',
  crewIn: { n: 2, kg: 75 },
  lwl: 5.9,
  hull: { c: 1.08, wl: [[0, 0.122], [0.59, 0.142], [1.18, 0.158], [1.77, 0.17], [2.36, 0.175], [2.95, 0.172], [3.54, 0.16], [4.13, 0.137], [4.72, 0.103], [5.31, 0.057], [5.9, 0.004]], yk: [[0, -0.04], [0.59, -0.091], [1.18, -0.124], [1.77, -0.147], [2.36, -0.158], [2.95, -0.16], [3.54, -0.157], [4.13, -0.15], [4.72, -0.138], [5.31, -0.12], [5.9, -0.096]], deck: 0.42 },
  kg: 0.45,
  keel: { kind: 'board', draft: 0.97, draftUp: 0.2, chord: 0.25, s: 2.75 },
  rudder: { draft: 0.75, chord: 0.2, s: -0.14, tiller: true },
  main: { area: 18.9, neck: [0.97, 3.29], clew: [1.02, 0.91], head: [9.52, 2.94], boomMax: 65, battens: { n: 8, full: 8 } },
  headsails: [{ id: 'jib', name: 'Jib', kind: 'jib', area: 5.6, tack: [0.82, 5.4], head: [6.7, 3.56], clew: [1.17, 3.43] }, { id: 'spinnaker', name: 'Asymmetric spinnaker', kind: 'spinnaker', area: 24, tack: [0.77, 6.85], head: [7.05, 3.43], clew: [1.27, 3.25] }],
  windage: { front: 1.1, side: 2.2, y: 0.6 },
  engine: { n: 1, kw: 0, sep: 0 },
  trapeze: 2.33,
  lamps: false,
  rig: { upwind: 0.95, seal: 0.95 },
};
/** A singlehander with a mainsail alone. */
const DINGHY = {
  loa: 4.2,
  displacement: 155,
  weighed: 'as published, with a crew of 1 (80 kg)',
  crewIn: { n: 1, kg: 80 },
  mono: true,
  lwl: 3.81,
  hull: { c: 0, keelLine: [[0, 0.03], [0.1, 0], [0.405, -0.03], [0.786, -0.059], [1.243, -0.083], [1.7, -0.095], [2.157, -0.093], [2.615, -0.08], [3.072, -0.056], [3.453, -0.031], [3.72, -0.013], [3.91, 0], [4.011, 0.091], [4.113, 0.196], [4.2, 0.29]], deckHalf: [[0, 0.514], [0.42, 0.587], [0.84, 0.644], [1.26, 0.682], [1.68, 0.695], [2.1, 0.682], [2.52, 0.633], [2.94, 0.544], [3.36, 0.41], [3.78, 0.23], [3.99, 0.121], [4.116, 0.05], [4.2, 0.03]], nS: [[0, 2.6], [1.386, 2.6], [2.52, 2.3], [3.36, 1.8], [3.906, 1.4], [4.2, 1.2]], mS: [[0, 3], [1.386, 2.8], [2.52, 2.1], [3.36, 1.5], [3.906, 1.1], [4.2, 1]], deck: 0.251, ends: [0.1, 3.91] },
  unballasted: true,
  kg: -0.55,
  keel: { kind: 'board', draft: 0.84, draftUp: 0.12, chord: 0.36, s: 2.2 },
  rudder: { draft: 0.62, chord: 0.22, s: -0.12, tiller: true },
  main: { area: 7.06, neck: [0.86, 3.24], clew: [0.91, 0.56], head: [5.99, 2.94], boomMax: 90, battens: { n: 3, full: 0 } },
  headsails: [],
  windage: { front: 0.45, side: 1.1, y: 0.45 },
  engine: { n: 1, kw: 0, sep: 0 },
  mastArea: 0.35,
  wet: { drain: 3 },
  lamps: false,
  residuary: { fn: [0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.8, 1, 1.5], rr: [0, 0.0003, 0.0009, 0.0022, 0.0048, 0.0095, 0.019, 0.034, 0.048, 0.056, 0.06, 0.064, 0.066, 0.075] },
  fit: { traveller: [0, 0.36, 1.98], track: 0, lead: 0.52, leadAft: 1.75, shroud: [0.33, 1.65, 3.15], roll: 0.45, below: [-1, 0], tiller: [0.36, 0.98], dials: [0, 0.51, 3.2] },
};
/** A lateen rig: the sail's tack is ahead of the mast its boom swings about. */
const LATEEN = {
  loa: 4.22,
  displacement: 146,
  weighed: 'as published, with a crew of 1 (78 kg)',
  crewIn: { n: 1, kg: 78 },
  mono: true,
  lwl: 3.96,
  hull: { c: 0, keelLine: [[0, 0.03], [0.08, 0], [0.397, -0.019], [0.793, -0.038], [1.268, -0.054], [1.743, -0.061], [2.218, -0.06], [2.694, -0.054], [3.169, -0.041], [3.565, -0.026], [3.842, -0.013], [4.04, 0], [4.103, 0.091], [4.166, 0.196], [4.22, 0.29]], deckHalf: [[0, 0.434], [0.422, 0.501], [0.844, 0.556], [1.266, 0.596], [1.688, 0.617], [2.11, 0.618], [2.532, 0.596], [2.954, 0.534], [3.376, 0.42], [3.798, 0.245], [4.009, 0.131], [4.136, 0.055], [4.22, 0.03]], nS: [[0, 6], [1.688, 6], [3.165, 5], [4.22, 4]], mS: [[0, 7], [1.688, 7], [3.165, 5], [4.22, 4]], deck: 0.245, ends: [0.08, 4.04] },
  unballasted: true,
  kg: -0.4,
  keel: { kind: 'board', draft: 0.81, draftUp: 0.14, chord: 0.36, s: 2.32 },
  rudder: { draft: 0.5, chord: 0.26, s: -0.11, tiller: true },
  main: { area: 6.97, neck: [0.85, 3.7], clew: [1, -0.3], head: [4.6, 2.03], boomMax: 88, battens: { n: 0 }, pivot: 2.95, mast: [3.1, 2.95] },
  headsails: [],
  windage: { front: 0.4, side: 1, y: 0.42 },
  engine: { n: 1, kw: 0, sep: 0 },
  mastArea: 0.2,
  wet: { drain: 5 },
  lamps: false,
  residuary: { fn: [0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.8, 1, 1.5], rr: [0, 0.0003, 0.0009, 0.0022, 0.0048, 0.0095, 0.019, 0.034, 0.048, 0.056, 0.06, 0.064, 0.066, 0.075] },
  fit: { traveller: [0, 0.32, 1.9], track: 0, lead: 0.5, leadAft: 1.65, shroud: [0.4, 1.65, 2.8], roll: 0.42, below: [-1, 0], tiller: [0.38, 0.9], dials: [0, 0.5, 2.85] },
};

const NEW = { trimaran: TRIMARAN, beach: BEACH, dinghy: DINGHY, lateen: LATEEN };
for (const [id, S] of Object.entries(NEW)) {
  check(`${id}: her specification is taken`, checkSailing(S) === null, checkSailing(S) || '');
  adopt(id, S, null); const b = new Boat(id, S), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 0, speed: 0 }); b.c.mainUp = 0; const deep = -b.p[1];
  for (let i = 0; i < 60 * 20; i++) b.step(1 / 60, new Weather({ tws: 0.1, from: 90, gust: 0, flat: true }));
  check('   she floats level on her marks', Math.abs(b.out.heel) < 2 && Math.abs(-b.p[1] - deep) < 0.12, `${b.out.heel.toFixed(1)} degrees`);
  const at = [45, 60, 90, 135].map((angle) => settle(id, S, { tws: 12, angle, set: S.headsails[0]?.id, seconds: 60 }));
  check('   and sails on every point in 12 knots', at.every((r, i) => r.bsp > 2.5 && !r.capsized && Math.abs(r.twa - [45, 60, 90, 135][i]) < 5), at.map((r) => r.bsp.toFixed(1)).join(', '));
  check('   the crew sail her', (() => { const c = new Crew(b); b.reset({ heading: 300, speed: 2 }); c.prepare(12); c.holdWind(60); for (let i = 0; i < 60 * 60; i++) { c.update(1 / 60); b.step(1 / 60, wx); } return b.out.bsp > 2.5 && !b.capsized; })(), `${b.out.bsp.toFixed(1)} kn`);
  check('   her figures can be read', figures(S, { loa: 5, beam: 2 }).length >= 6 && bowOf(S).every(Number.isFinite));
}
{ // a trimaran stands on her lee float, and does not lie head to wind when a squall catches her with too much sail up
  const r = settle('trimaran', TRIMARAN, { tws: 16, angle: 60, set: TRIMARAN.headsails[0].id, seconds: 60 }), g = settle('trimaran', TRIMARAN, { tws: 20, angle: 45, set: TRIMARAN.headsails[0].id, seconds: 60 });
  check('a trimaran heels on to her float and stays there', Math.abs(r.heel) > 5 && Math.abs(r.heel) < 16, `${r.heel.toFixed(1)} degrees`);
  check('   and holds her course in 20 knots', g.bsp > 6 && Math.abs(g.twa - 45) < 5, `${g.bsp.toFixed(1)} kn at ${g.twa.toFixed(0)}`);
  const bare = settle('trimaran-', { ...TRIMARAN, hull: { ...TRIMARAN.hull, amas: undefined } }, { tws: 16, angle: 60, set: TRIMARAN.headsails[0].id, seconds: 60 }); check('   without her floats she would not', bare.capsized || Math.abs(bare.heel) > 25);
}
{ // the trapeze
  const on = settle('beach', BEACH, { tws: 14, angle: 60, set: BEACH.headsails[0].id, seconds: 60 }), off = settle('beach-', { ...BEACH, trapeze: undefined }, { tws: 14, angle: 60, set: BEACH.headsails[0].id, seconds: 60 });
  check('a beach cat is faster with her crew on the trapeze', on.bsp > off.bsp + 0.5 && !on.capsized, `${on.bsp.toFixed(1)} and ${off.bsp.toFixed(1)} kn`);
}
for (const [what, S] of [['a trimaran without room for her floats', { ...TRIMARAN, hull: { ...TRIMARAN.hull, amas: { x: 'wide' } } }], ['a trapeze a mile long', { ...BEACH, trapeze: 1600 }], ['a mast that is nowhere', { ...LATEEN, main: { ...LATEEN.main, pivot: 'here' } }]]) check(`${what} is refused`, checkSailing(S) !== null);

{ // taken in by the simulator
  const versions = { shoal: TEMPLATE_POLARS }, S = { ...TEMPLATE, variants: { keel: { shoal: { displacement: TEMPLATE.displacement + 100, polar: 'shoal' }, odd: { displacement: TEMPLATE.displacement + 50, polar: 'mono25' } } } };
  adopt('guest', S, { ...TEMPLATE_POLARS, versions });
  check('a boat brought in has storm sails and her own polars', SAILING.guest.headsails.at(-1).kind === 'storm' && POLARS.guest.speed === TEMPLATE_POLARS.speed && !LIKE.guest);
  check('   and so do her versions', POLARS[fitted('guest', { keel: 'shoal' }).polar] === TEMPLATE_POLARS && fitted('guest', { keel: 'shoal' }).polar !== 'shoal');
  check('   a version cannot take another boat\'s', fitted('guest', { keel: 'odd' }).polar === undefined);
  adopt('stray', { ...BEACH }, null); adopt('stray2', { ...TEMPLATE }, null); check('one without polars goes by those of the boat most like her', !SAILING[LIKE.stray].mono && SAILING[LIKE.stray2].mono && POLARS[LIKE.stray] && POLARS[LIKE.stray2], `${LIKE.stray} and ${LIKE.stray2}`);
  const o = outside(S, { ...TEMPLATE_POLARS, versions }, { keel: 'shoal' }); check('the walkthrough shows the figures of the version chosen', o.spec.displacement === TEMPLATE.displacement + 100 && o.polars === TEMPLATE_POLARS && outside(null, null).spec === null);
}

{ // a fleet behind a link
  const files = { 'fleet.json': JSON.stringify({ name: 'Fleet', shared: ['lib/a.js'], boats: [{ id: 'one', name: 'One', dir: 'boats/one', files: ['x.js'] }, { id: 'two', name: 'Two', dir: 'boats/two' }] }), 'lib/a.js': 'a', 'boats/one/index.js': '1', 'boats/one/x.js': 'x', 'boats/two/index.js': '2' };
  const was = globalThis.fetch, wasURL = globalThis.URL; if (!wasURL) globalThis.URL = class { constructor(p, b) { this.href = b + p; } toString() { return this.href; } };
  const serve = (over = {}) => { globalThis.fetch = async (u) => { const p = String(u).split('/HEAD/')[1], t = { ...files, ...over }[p]; return t === undefined ? { ok: false, status: 404, statusText: '' } : { ok: true, status: 200, text: async () => t }; }; };
  const says = async (link) => { try { return await fetchBoats(link); } catch (e) { return e.message; } }; serve();
  const all = await says('github.com/a/b'), one = await says('github.com/a/b#two');
  check('a fleet comes in as its boats, with what they share', all.length === 2 && all[0].main === 'boats/one/index.js' && all[0].files['boats/one/x.js'] === 'x' && all[0].common === all[1].common && all[1].common['lib/a.js'] === 'a');
  check('   or one of them alone', one.length === 1 && one[0].id === 'two' && one[0].url === 'github.com/a/b#two');
  check('   or not one it does not have', /no boat called "three"/.test(await says('github.com/a/b#three')));
  serve({ 'fleet.json': JSON.stringify({ boats: [{ id: 'one', name: 'One', dir: '../..' }] }) }); check('   a folder outside the repository is refused', typeof await says('github.com/a/b') === 'string');
  serve({ 'fleet.json': JSON.stringify({ boats: [{ id: 'one', name: 'One', dir: 'boats/one' }, { id: 'one', name: 'Two', dir: 'boats/two' }] }) }); check('   and two boats with one id', /same id/.test(await says('github.com/a/b')));
  globalThis.fetch = was; if (!wasURL) delete globalThis.URL;
}
check('polars are for the winds and angles the simulator uses', TWS.length === 7 && TWA.length === 11);

log(bad ? `\n${bad} of ${n} checks FAILED` : `\nall ${n} checks passed`);
if (bad) { if (globalThis.process) process.exitCode = 1; else throw new Error('failed'); }
