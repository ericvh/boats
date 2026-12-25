// Writes src/sail/polars.js:   tests/run.sh make-polars.js > src/sail/polars.js
// or, for a boat in a folder of its own (see boat-template/AGENTS.md):
//   tests/run.sh make-polars.js path/to/boat > path/to/boat/polars.js       (path relative to this repository)
// or, for some of this site's boats alone, their lines to put in place of the old ones in src/sail/polars.js:
//   tests/run.sh make-polars.js mono25_fin mono25_wing
// A boat sold in versions that sail differently (specs.js, `variants`) has a set for each, under the version's `polar`.
import { SAILING as OURS, versions } from '../src/sail/specs.js';
import { settle } from '../src/sail/polar.js';
import { KINDS } from '../src/sail/aero.js';
const TWS = [6, 8, 10, 12, 16, 20, 25], TWA = [40, 45, 52, 60, 75, 90, 105, 120, 135, 150, 165];
const args = globalThis.arguments || globalThis.process?.argv.slice(2) || [], ALL = { ...Object.fromEntries(Object.entries(OURS).map(([id, S]) => [id, [id, S]])), ...versions() };      // name: [the boat, as she is fitted]
const some = args.filter((a) => ALL[a]), dir = some.length ? null : args[0]?.replace(/\/+$/, '');
const SAILING = dir ? { boat: ['boat', (await import(`../${dir}/sailing.js`)).SAILING] } : some.length ? Object.fromEntries(some.map((a) => [a, ALL[a]])) : ALL;
const log = dir ? collect : some.length ? (line) => line.startsWith('  ') && (globalThis.print || console.log)(line) : globalThis.print || console.log, out = [];
function collect(line) { out.push(line); }
log('// Made by tests/make-polars.js from the simulator\'s own physics; do not edit by hand.\n// Boat speed in knots, best headsail for each wind, flat water. speed[wind][angle], sail[wind][angle] = index of the headsail.\n// kite[wind][angle] = speed with the symmetric spinnaker, which she sets only when asked; 0 where it is not for use.');
log(`export const TWS = ${JSON.stringify(TWS)}, TWA = ${JSON.stringify(TWA)};\nexport const POLARS = {`);
for (const [name, [id, spec]] of Object.entries(SAILING)) {
  const speed = [], pick = [], kite = [], K = spec.headsails.find((h) => h.kind === 'symmetric');
  for (const tws of TWS) {
    const a = [], b = [], k = [];
    for (const angle of TWA) {
      let best = 0, which = 0;
      const trial = (reefed) => (spec.headsails.length ? spec.headsails : [{ id: 'main', kind: 'jib' }]).forEach((h, i) => {      // a boat with a mainsail alone is tried with that
        if (h.kind === 'storm') return;                            // the crew sets that by the wind alone
        if (h.kind === 'symmetric') return;                       // set only when asked for
        if (angle < 52 && !['jib', 'genoa'].includes(h.kind)) return;
        const r = settle(id, spec, { tws, angle, set: h.id, seconds: 70, reefed });
        if (i && r.aws > KINDS[h.kind].strong) return;
        if (Math.abs(Math.abs(r.twa) - angle) < 6 && r.bsp > best + 0.03) { best = r.bsp; which = i; }
      });
      trial(false); if (!best) trial(true);                        // she set out with everything up and never got going at that angle: she would, with the reefs in
      a.push(+best.toFixed(2)); b.push(which);
      if (K) { const r = angle < 75 ? null : settle(id, spec, { tws, angle, set: K.id, seconds: 70 }); k.push(r && !r.capsized && r.aws <= KINDS.symmetric.strong && Math.abs(Math.abs(r.twa) - angle) < 6 ? +r.bsp.toFixed(2) : 0); }
    }
    speed.push(a); pick.push(b); if (K) kite.push(k);
  }
  log(`  ${name}: { speed: ${JSON.stringify(speed)}, sail: ${JSON.stringify(pick)}${K ? `, kite: ${JSON.stringify(kite)}` : ''} },`);
}
log('};');
if (dir) {   // one boat: its own file, exporting POLARS = { speed, sail }
  const line = out.find((l) => l.startsWith('  boat: ')), print = globalThis.print || console.log;
  print(`// Made by tests/make-polars.js from the simulator's own physics; do not edit by hand.\n// Boat speed in knots, best headsail for each wind, flat water, at the winds and angles of src/sail/polars.js.\nexport const POLARS = ${line.slice(8, -1)};`);
}
