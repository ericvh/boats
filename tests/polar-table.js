// A boat's polar as a table, from the physics, with no page:
//   tests/run.sh polar-table.js mono25 [--best] [--fail] > mono25.csv         (or a boat in a folder: path/to/boat)
//   tests/polar-tables.sh out [--fail] [boat ...]                             (every boat, a file each, several at once)
// For each true wind speed and angle on the grid: speed, VMG, heel and leeway once she has settled on flat water in a steady wind, the crew trimming.
// swing: how far her speed still moved over the ten seconds averaged. stored, off: her polar in polars.js and how far this is from it.
// A boat with a polar is sailed with the headsail it names, which is quick; --best tries them all again, as for a boat without one.
// The last line, a comment, sums it up. --fail exits with an error if a point is more than 0.15 kn from the stored polar.
import { settle } from '../src/sail/polar.js';
import { best, find, TWS, TWA } from './polar-grid.js';
const log = globalThis.print || console.log, args = globalThis.arguments || globalThis.process?.argv.slice(2) || [], OFF = 0.15;
const { name, id, spec, polar } = await find(args.find((a) => !a.startsWith('--')) || 'mono25'), search = args.includes('--best') || !polar;
const f = (x, n = 2) => (x == null ? '' : x.toFixed(n).replace(/^-(0\.?0*)$/, '$1')), rows = [];
log('tws_kn,twa_deg,speed_kn,vmg_kn,heel_deg,leeway_deg,sail,reef,swing_kn,stored_kn,off_kn');
for (const [j, tws] of TWS.entries()) for (const [k, angle] of TWA.entries()) {
  const r = search ? best(id, spec, tws, angle).r : settle(id, spec, { tws, angle, set: spec.headsails[polar.sail[j][k]]?.id, seconds: 70 });
  const stored = polar?.speed[j][k], off = polar ? (r?.bsp ?? 0) - stored : null; rows.push({ off, swing: r?.swing ?? 0, tws, angle });
  log([tws, angle, f(r?.bsp ?? 0), f(r && Math.abs(r.vmg)), f(r && Math.abs(r.heel), 1), f(r && Math.abs(r.leeway), 1), r?.set ?? '', r?.reef ?? '', f(r?.swing), f(stored), f(off)].join(','));
}
const worst = polar && rows.reduce((a, b) => (Math.abs(b.off) > Math.abs(a.off) ? b : a)), bad = polar ? rows.filter((r) => Math.abs(r.off) > OFF).length : 0, loose = rows.filter((r) => r.swing > 0.2).length;
log(`# ${name}: ${rows.length} points; ${polar ? `average ${f(rows.reduce((a, r) => a + Math.abs(r.off), 0) / rows.length)} kn from the stored polar, furthest ${f(worst.off)} kn at ${worst.tws} kn and ${worst.angle} deg; ${bad} beyond ${OFF} kn` : 'no stored polar'}; ${loose} not settled to 0.2 kn`);
if (bad && args.includes('--fail')) throw new Error(`${name}: ${bad} points beyond ${OFF} kn`);
