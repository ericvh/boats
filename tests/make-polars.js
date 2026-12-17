// Writes src/sail/polars.js:   tests/run.sh make-polars.js > src/sail/polars.js
import { SAILING } from '../src/sail/specs.js';
import { settle } from '../src/sail/polar.js';
import { KINDS } from '../src/sail/aero.js';
const log = globalThis.print || console.log;
const TWS = [6, 8, 10, 12, 16, 20, 25], TWA = [40, 45, 52, 60, 75, 90, 105, 120, 135, 150, 165];
log('// Made by tests/make-polars.js from the simulator\'s own physics; do not edit by hand.\n// Boat speed in knots, best headsail for each wind, flat water. speed[wind][angle], sail[wind][angle] = index of the headsail.');
log(`export const TWS = ${JSON.stringify(TWS)}, TWA = ${JSON.stringify(TWA)};\nexport const POLARS = {`);
for (const [id, spec] of Object.entries(SAILING)) {
  const speed = [], pick = [];
  for (const tws of TWS) {
    const a = [], b = [];
    for (const angle of TWA) {
      let best = 0, which = 0;
      spec.headsails.forEach((h, i) => {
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
