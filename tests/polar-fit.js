// Fits a boat's coefficients until the physics matches a polar known from elsewhere, and reports how far off it is before and after:
//   tests/run.sh polar-fit.js mono48                                          the published sailing tests of her (TRIALS in specs.js)
//   tests/run.sh polar-fit.js path/to/boat table.json [name in the table]     a table: { "tws": [6, 8], "speed": { "52": [4.6, 5.4], "90": [5.1, 5.8] } },
//                                                                             or several of those by name; null where there is no figure
// Fitted: sails (the lift of her sails), rough (skin friction) and wave (wave drag), each a share of what the physics gives her (`tune`), and for a
// catamaran rig.upwind, what her rig keeps close-hauled. They are held towards where they start, a 15% change counting as much as a point 5% out,
// so a few rough figures cannot push them anywhere silly. A test published as a wide range counts for less, so the plain average miss may not fall. Nothing is written: it prints what to put in her entry in specs.js (or sailing.js), after
// which her polars have to be made again (make-polars.js). A fit takes about four runs over the points a round, for up to five rounds.
import { TRIALS } from '../src/sail/specs.js';
import { TUNE } from '../src/sail/boat.js';
import { settle } from '../src/sail/polar.js';
import { best, find, text } from './polar-grid.js';

const TOLD = 0.15, SURE = 0.05, FAR = Math.log(1.6), STEP = 0.04, ROUNDS = 5;

/** The points of a table, each with the headsail that is fastest there as she is now, spinnakers too, since such tables are for a full racing wardrobe. */
export function pointsOf(table, id, spec) {
  const out = [];
  for (const [angle, row] of Object.entries(table.speed)) row.forEach((want, i) => {
    if (want == null) return;
    const { r } = best(id, spec, table.tws[i], +angle, { kite: true }); out.push({ tws: table.tws[i], angle: +angle, set: r?.set ?? spec.headsails[0]?.id, want, sure: SURE });
  });
  return out;
}
/** The published tests of a boat as points; one given as a wide range counts for less. */
export const trialsOf = (id) => TRIALS.filter((t) => t.boat === id).map((t) => { const want = (t.low + t.high) / 2; return { ...t, want, sure: Math.max(SURE, (t.high - t.low) / 2 / want) }; });

const start = (spec) => ({ sails: 1, rough: TUNE.rough, wave: TUNE.wave, ...spec.tune, ...(spec.mono ? {} : { upwind: spec.rig?.upwind ?? TUNE.catUpwind }) });
/** Her specification with those coefficients. */
export function tuned(spec, { upwind, ...tune }) { return { ...spec, tune: { ...spec.tune, ...tune }, ...(upwind == null ? {} : { rig: { ...spec.rig, upwind } }) }; }

/** Least squares, held towards the start (Gauss-Newton with a shorter step whenever a whole one makes it worse). */
export function fit(id, spec, points, say = () => {}, model) {
  const from = start(spec), keys = Object.keys(from), of = (x) => Object.fromEntries(keys.map((k, i) => [k, from[k] * Math.exp(x[i])]));
  const run = (x) => { const S = tuned(spec, of(x)); return points.map((p) => settle(id, S, { ...p, seconds: 70 }, model).bsp); };
  const miss = (v) => v.map((s, i) => (s / points[i].want - 1) / points[i].sure), cost = (e, x) => e.reduce((a, q) => a + q * q, 0) + x.reduce((a, q) => a + (q / TOLD) ** 2, 0);
  let x = keys.map(() => 0), now = run(x), e = miss(now), c = cost(e, x); const before = now;
  for (let round = 0; round < ROUNDS; round++) {
    say(`round ${round + 1}: ${keys.map((k, i) => `${k} ${of(x)[k].toFixed(3)}`).join(', ')}; average miss ${pc(mean(now, points))}`);
    const J = keys.map((_, i) => { const y = [...x]; y[i] += STEP; return miss(run(y)).map((q, n) => (q - e[n]) / STEP); });
    const A = keys.map((_, i) => keys.map((_, j) => J[i].reduce((a, q, n) => a + q * J[j][n], 0) + (i === j ? 1 / TOLD ** 2 : 0))), g = keys.map((_, i) => -J[i].reduce((a, q, n) => a + q * e[n], 0) - x[i] / TOLD ** 2);
    const d = solve(A, g), was = c; let moved = false;
    for (let s = 1; s > 0.1 && !moved; s /= 2) {
      const y = x.map((q, i) => Math.min(FAR, Math.max(-FAR, q + s * d[i]))), v = run(y), f = miss(v), k = cost(f, y);
      if (k < c) { x = y; now = v; e = f; c = k; moved = true; }
    }
    if (!moved || was - c < 0.01 * was) break;
  }
  return { from, to: of(x), before, after: now };
}
const mean = (v, points) => v.reduce((a, s, i) => a + Math.abs(s / points[i].want - 1), 0) / v.length;
const pc = (x) => `${(x * 100).toFixed(1)}%`;
function solve(A, b) {      // small and positive definite: plain elimination will do
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; }
  const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) x[i] = (M[i][n] - M[i].slice(i + 1, n).reduce((a, q, k) => a + q * x[i + 1 + k], 0)) / M[i][i];
  return x;
}

const log = globalThis.print || console.log, args = globalThis.arguments || globalThis.process?.argv.slice(2) || [];
if (args[0] && !globalThis.polarCheck) {
  const { name, id, spec } = await find(args[0]); let points;
  if (args[1]) { const all = JSON.parse(await text(args[1])), T = all.speed ? all : all[args[2] || name]; if (!T) throw new Error(`no table for ${args[2] || name} in ${args[1]}`); points = pointsOf(T, id, spec); } else points = trialsOf(name);
  if (!points.length) throw new Error(`no published sailing tests of ${name} in specs.js: give a table`);
  const F = fit(id, spec, points, log), keys = Object.keys(F.from);
  log(`\n${name}: ${points.length} points${points.length <= keys.length ? ` for ${keys.length} coefficients: too few to tell them apart, so take these as a hint` : ''}`);
  log('  wind  angle  sail          known   before          after');
  points.forEach((p, i) => { const col = (v) => `${v.toFixed(2).padStart(6)} ${((v / p.want - 1) * 100).toFixed(0).padStart(4)}%`; log(`  ${String(p.tws).padStart(4)}  ${String(p.angle).padStart(3)}${p.awa ? 'a' : ' '}  ${(p.set || 'main').padEnd(12)} ${p.want.toFixed(2).padStart(6)}  ${col(F.before[i])}    ${col(F.after[i])}`); });
  const worst = (v) => Math.max(...v.map((s, i) => Math.abs(s / points[i].want - 1)));
  log(`average miss ${pc(mean(F.before, points))} before, ${pc(mean(F.after, points))} after; furthest ${pc(worst(F.before))} before, ${pc(worst(F.after))} after`);
  const stuck = keys.filter((k) => Math.abs(Math.log(F.to[k] / F.from[k])) > FAR - 0.01);
  if (stuck.length) log(`DO NOT USE: ${stuck.join(' and ')} went as far as it may. Something else is amiss: her specification, or a sail the figures were made with that she has not got`);
  const { upwind, ...tune } = F.to, n3 = (v) => +v.toFixed(3);
  log(`to use it: tune: { ${Object.entries(tune).map(([k, v]) => `${k}: ${n3(v)}`).join(', ')} }${upwind == null ? '' : `, rig: { upwind: ${n3(upwind)} }`}`);
}
