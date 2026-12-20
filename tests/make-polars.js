// Writes src/sail/polars.js:   tests/run.sh make-polars.js > src/sail/polars.js
// or, for a boat in a folder of its own (see boat-template/AGENTS.md):
//   tests/run.sh make-polars.js path/to/boat > path/to/boat/polars.js       (path relative to this repository)
import { SAILING as OURS } from '../src/sail/specs.js';
import { settle } from '../src/sail/polar.js';
import { KINDS } from '../src/sail/aero.js';
const TWS = [6, 8, 10, 12, 16, 20, 25], TWA = [40, 45, 52, 60, 75, 90, 105, 120, 135, 150, 165];
const args = globalThis.arguments || globalThis.process?.argv.slice(2) || [], dir = args[0]?.replace(/\/+$/, '');
const SAILING = dir ? { boat: (await import(`../${dir}/sailing.js`)).SAILING } : OURS;
const log = dir ? collect : globalThis.print || console.log, out = [];
function collect(line) { out.push(line); }
log('// Made by tests/make-polars.js from the simulator\'s own physics; do not edit by hand.\n// Boat speed in knots, best headsail for each wind, flat water. speed[wind][angle], sail[wind][angle] = index of the headsail.');
log(`export const TWS = ${JSON.stringify(TWS)}, TWA = ${JSON.stringify(TWA)};\nexport const POLARS = {`);
for (const [id, spec] of Object.entries(SAILING)) {
  const speed = [], pick = [];
  for (const tws of TWS) {
    const a = [], b = [];
    for (const angle of TWA) {
      let best = 0, which = 0;
      spec.headsails.forEach((h, i) => {
        if (h.kind === 'storm') return;                            // the crew sets that by the wind alone
        if (h.kind === 'symmetric') return;                       // set only when asked for
        if (angle < 52 && !['jib', 'genoa'].includes(h.kind)) return;
        const r = settle(id, spec, { tws, angle, set: h.id, seconds: 70 });
        if (i && r.aws > KINDS[h.kind].strong) return;
        if (Math.abs(Math.abs(r.twa) - angle) < 6 && r.bsp > best + 0.03) { best = r.bsp; which = i; }
      });
      a.push(+best.toFixed(2)); b.push(which);
    }
    speed.push(a); pick.push(b);
  }
  log(`  ${id}: { speed: ${JSON.stringify(speed)}, sail: ${JSON.stringify(pick)} },`);
}
log('};');
if (dir) {   // one boat: its own file, exporting POLARS = { speed, sail }
  const line = out.find((l) => l.startsWith('  boat: ')), print = globalThis.print || console.log;
  print(`// Made by tests/make-polars.js from the simulator's own physics; do not edit by hand.\n// Boat speed in knots, best headsail for each wind, flat water, at the winds and angles of src/sail/polars.js.\nexport const POLARS = ${line.slice(8, -1)};`);
}
