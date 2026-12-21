// How well does the physics match what is known of each boat? Headless, no page:
//   tests/run.sh calibrate.js [every nth polar point, default 7] [boat] [--fail]
// For each boat: the published sailing tests (specs.js TRIALS) against the speed the physics settles to, and the stored
// polars (src/sail/polars.js, made by make-polars.js from this physics) against it again, to catch a change that moved them.
// --fail exits with an error (for CI) if a published test is more than 20% off or a stored polar is more than 0.15 kn off.
import { SAILING, TRIALS, versions } from '../src/sail/specs.js';
import { settle } from '../src/sail/polar.js';
import { TWS, TWA, POLARS } from '../src/sail/polars.js';
const log = globalThis.print || console.log, args = globalThis.arguments || globalThis.process?.argv.slice(2) || [];
const fail = args.includes('--fail'), rest = args.filter((a) => a !== '--fail'), nth = +(rest[0] || 7), only = rest[1];
const ALL = { ...Object.fromEntries(Object.entries(SAILING).map(([id, S]) => [id, [id, S]])), ...versions() };
const TRIAL_OFF = 0.2, POLAR_OFF = 0.15, rows = {};
const row = (name) => (rows[name] ||= { trials: [], drift: [] });

for (const t of TRIALS) if (!only || t.boat === only) {
  const r = settle(t.boat, SAILING[t.boat], t), mid = (t.low + t.high) / 2;
  row(t.boat).trials.push({ ...t, bsp: r.bsp, off: r.bsp / mid - 1, inside: r.bsp >= t.low - 0.05 && r.bsp <= t.high + 0.05 });
}
let i = 0;
for (const [name, P] of Object.entries(POLARS)) if (ALL[name] && (!only || name === only || ALL[name][0] === only)) TWS.forEach((tws, j) => TWA.forEach((angle, k) => {
  if (i++ % nth) return;
  const [id, S] = ALL[name], r = settle(id, S, { tws, angle, set: S.headsails[P.sail[j][k]].id, seconds: 70 });
  row(name).drift.push({ tws, angle, table: P.speed[j][k], bsp: r.bsp, off: r.bsp - P.speed[j][k] });
}));

const pc = (x) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(0)}%`, kn = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`;
let bad = 0, trials = 0, inside = 0, points = 0;
log('boat                      published tests        stored polar vs physics');
log('                          in   mean    worst     points  worst');
for (const [name, R] of Object.entries(rows)) {
  const T = R.trials, D = R.drift, worstT = T.reduce((a, t) => (Math.abs(t.off) > Math.abs(a) ? t.off : a), 0), worstD = D.reduce((a, d) => (Math.abs(d.off) > Math.abs(a) ? d.off : a), 0);
  const mean = T.length ? T.reduce((a, t) => a + t.off, 0) / T.length : 0;
  trials += T.length; inside += T.filter((t) => t.inside).length; points += D.length;
  bad += T.filter((t) => Math.abs(t.off) > TRIAL_OFF).length + D.filter((d) => Math.abs(d.off) > POLAR_OFF).length;
  log(`${name.padEnd(24)}  ${T.length ? `${T.filter((t) => t.inside).length}/${T.length}`.padEnd(4) + ' ' + pc(mean).padStart(5) + '   ' + pc(worstT).padStart(5) : '  (none published)  '}     ${String(D.length).padStart(4)}   ${D.length ? kn(worstD) : ''}`);
  for (const t of T) if (!t.inside) log(`    out: ${t.tws} kn @ ${t.angle}${t.awa ? ' app' : ''} on the ${t.set}: ${t.bsp.toFixed(1)} kn, published ${t.low} to ${t.high} (${t.src})`);
  for (const d of D) if (Math.abs(d.off) > POLAR_OFF) log(`    polar moved: ${d.tws} kn @ ${d.angle}: ${d.table} in the table, ${d.bsp.toFixed(2)} now`);
}
log(`\n${inside} of ${trials} published tests inside their range; ${points} polar points checked; ${bad} beyond the limits (${TRIAL_OFF * 100}%, ${POLAR_OFF} kn)`);
if (fail && bad) throw new Error(`${bad} calibration points beyond the limits`);
