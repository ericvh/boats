// The polar tools themselves: tests/run.sh polar.check.js
// Another force model can be put through settle(), and fitting finds coefficients again that were changed on purpose.
import { settle } from '../src/sail/polar.js';
import { ALL } from './polar-grid.js';
import { fit, tuned } from './polar-fit.js';
const log = globalThis.print || console.log; let bad = 0;
const ok = (name, good, more = '') => { log(`${good ? 'ok  ' : 'FAIL'} ${name}${more && `: ${more}`}`); if (!good) bad++; };

// a stand-in force model with nothing but the interface: she gathers way towards half the wind's speed
const toy = () => { let v, to, frames = 0; return { frames: () => frames, setup(id, spec, run) { v = 0; frames = 0; to = run.tws / 2; }, frame(dt) { v += (to - v) * dt / 5; frames++; }, read: () => ({ bsp: v, vmg: 0, leeway: 3, heel: 10, rudder: 0, awa: 0, aws: 0, twa: 90, load: 0 }) }; };
const m = toy(), t = settle('toy', {}, { tws: 12, angle: 90, seconds: 70 }, m);
ok('another force model runs through the same driver', Math.abs(t.bsp - 6) < 0.01 && Math.abs(t.heel - 10) < 1e-6 && m.frames() === 70 * 60 && t.swing < 0.01, `${t.bsp.toFixed(3)} kn`);
const slow = settle('toy', {}, { tws: 12, angle: 90, seconds: 12 }, toy());
ok('a run that has not settled says so', slow.swing > 1, `${slow.swing.toFixed(1)} kn of swing`);

for (const [name, changed] of [['mono25', { sails: 1.08, rough: 1.3, wave: 0.9 }], ['cruisingcat48', { sails: 0.95, rough: 1.2, wave: 1.1, upwind: 0.68 }]]) {
  const [id, spec] = ALL[name], S = tuned(spec, changed), points = [];
  for (const tws of [6, 10, 16]) for (const angle of [45, 75, 110, 150]) { const run = { tws, angle, set: spec.headsails[0].id }; points.push({ ...run, want: settle(id, S, { ...run, seconds: 70 }).bsp, sure: 0.01 }); }
  const F = fit(id, spec, points), miss = (v) => v.reduce((a, s, i) => a + Math.abs(s / points[i].want - 1), 0) / v.length;
  ok(`${name}: fitting finds the changed coefficients`, miss(F.after) < 0.005 && Object.keys(changed).every((k) => Math.abs(F.to[k] / changed[k] - 1) < 0.06), `${Object.entries(F.to).map(([k, v]) => `${k} ${v.toFixed(3)} (${changed[k]})`).join(', ')}; miss ${(miss(F.before) * 100).toFixed(1)}% to ${(miss(F.after) * 100).toFixed(1)}%`);
}
if (bad) throw new Error(`${bad} failed`);
