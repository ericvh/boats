// Checks of the sums that find where a 360-degree photo was taken. Run with   tests/run.sh photopose.test.js
//
// Cameras are put at known places in a made-up boat, points are picked with the errors a person and an imperfect
// model would make, and the answer is compared with the truth.

import { solve, axes, toPhoto, toBoat, toUV, fromUV, dot } from '../src/photopose.js';

const log = globalThis.print || console.log;
let bad = 0, n = 0;
const check = (what, ok, detail = '') => { n++; if (!ok) bad++; log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `  (${detail})` : ''}`); };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const near = (a, b, tol) => a.every((x, i) => Math.abs(x - b[i]) < tol);

{ const ax = axes({ heading: 40, pitch: 10, roll: -5 }), d = [0.3, -0.5, 0.81];
  check('turning to the photo and back changes nothing', near(toBoat(ax, toPhoto(ax, d)), d, 1e-12) && Math.abs(dot(ax[0], ax[1])) < 1e-12);
  check('spots on the photo and directions agree', near(toUV(fromUV([0.2, 0.7])), [0.2, 0.7], 1e-12));
  const level = axes({ heading: 90 }); check('heading 90 looks to starboard, with the stern on the right', near(level[0], [1, 0, 0], 1e-12) && near(level[2], [0, 0, 1], 1e-12) && near(level[1], [0, 1, 0], 1e-12)); }

// The starts are 14 places spread about the boat, none of them where the camera really was.
const starts = Array.from({ length: 14 }, (_, i) => [((i * 5) % 7) - 3, 1.7 + (i % 3), -1 - i]);

/** One camera in a room 4 x 2.1 x 5 m, with `count` points on its walls, floor and ceiling. */
function trial(count, { click = 0.2, model = 0.05, wrong = 0, tilt = 2, arc = 360 } = {}) {
  const mid = [rnd() * 4 - 2, 2, -3 - rnd() * 8], at = [mid[0] + rnd() * 2 - 1, mid[1] + 0.5 + rnd() * 0.3, mid[2] + rnd() * 3 - 1.5];
  const truth = { at, heading: rnd() * 360, pitch: gauss() * tilt, roll: gauss() * tilt }, ax = axes(truth), pts = [], toward = rnd() * 360;
  while (pts.length < count) {
    const p = [rnd() * 4 - 2, rnd() * 2.1 - 1, rnd() * 5 - 2.5], f = Math.floor(rnd() * 6), k = f >> 1; p[k] = (f & 1 ? 1 : -1) * [2, 1.05, 2.5][k];
    const real = p.map((x, i) => x + mid[i]), d = real.map((x, i) => x - at[i]), way = (Math.atan2(d[0], -d[2]) * 180) / Math.PI;
    if (Math.abs(((way - toward + 540) % 360) - 180) > arc / 2) continue;
    const q = toPhoto(ax, d), r = Math.hypot(...q), uv = toUV(q.map((x) => x + (gauss() * click * Math.PI * r) / 180));
    pts.push({ uv, at: real.map((x) => x + (gauss() * model) / Math.sqrt(3)) });
  }
  for (let i = 0; i < wrong; i++) pts[i].at = pts[i].at.map((x) => x + (rnd() < 0.5 ? -1 : 1) * (0.4 + rnd() * 0.6));
  const s = solve(pts, starts);
  return { off: Math.hypot(...s.at.map((x, i) => x - at[i])), turn: Math.abs(((s.heading - truth.heading + 540) % 360) - 180), s };
}
const many = (count, o, times = 60) => {
  const t = Array.from({ length: times }, () => trial(count, o)), at = (a, f) => [...a].sort((x, y) => x - y)[Math.floor(f * (times - 1))];
  const off = t.map((x) => x.off), turn = t.map((x) => x.turn);
  return { mid: at(off, 0.5) * 100, worst: at(off, 0.9) * 100, turn: at(turn, 0.9), lost: off.filter((x) => x > 0.3).length, owned: t.filter((x) => x.off > 0.3 && (x.s.unsure || x.s.give.metres > 0.1)).length,
    honest: t.filter((x) => x.off < 2 * x.s.give.metres).length / times, t };
};

// Cameras are taken to be roughly level, so a tilted one is found a little less well, even with perfect points.
{ const r = many(6, { click: 0, model: 0, tilt: 0 }), q = many(6, { click: 0, model: 0, tilt: 2 });
  check('with perfect points a level camera is found exactly', r.lost === 0 && r.worst < 0.5, `nine in ten within ${r.worst.toFixed(2)} cm`);
  check('and one tilted 2 degrees to within a few centimetres', q.lost === 0 && q.worst < 4, `nine in ten within ${q.worst.toFixed(2)} cm`); }

log('\nclicks 0.2 degrees out      points   half within   nine in ten within   heading    lost   said so');
const table = (name, count, o) => { const r = many(count, o); log(`${name.padEnd(28)}${String(count).padStart(4)}${`${r.mid.toFixed(1)} cm`.padStart(14)}${`${r.worst.toFixed(1)} cm`.padStart(18)}${`${r.turn.toFixed(1)} deg`.padStart(13)}${String(r.lost).padStart(8)}${String(r.owned).padStart(8)}`); return r; };
for (const c of [4, 5, 6]) table('model 5 cm out', c, {});
const eight = table('model 5 cm out', 8, {}), twelve = table('model 5 cm out', 12, {}), tenth = table('model 10 cm out', 8, { model: 0.1 }), slip = table('5 cm, one point mistaken', 8, { wrong: 1 }), narrow = table('5 cm, all in a 60 deg arc', 8, { arc: 60 });
log('');
check('eight points all round: half the cameras within 4 cm, nine in ten within 8', eight.mid < 4 && eight.worst < 8 && eight.lost === 0);
check('twelve: half within 3 cm, nine in ten within 5', twelve.mid < 3 && twelve.worst < 5 && twelve.lost === 0);
check('one mistaken point among eight does little harm', slip.worst < 8 && slip.lost === 0);
check('the mistaken point is usually the one pointed out', slip.t.filter((x) => x.s.suspect[0]).length > 50, `${slip.t.filter((x) => x.s.suspect[0]).length} of 60`);
check('good points are seldom called mistaken', eight.t.reduce((s, x) => s + x.s.suspect.filter(Boolean).length, 0) < 10, `${eight.t.reduce((s, x) => s + x.s.suspect.filter(Boolean).length, 0)} of 480`);
check('the stated give is honest', eight.honest > 0.85 && tenth.honest > 0.75, `off by less than twice the give: ${(eight.honest * 100).toFixed(0)}%, and ${(tenth.honest * 100).toFixed(0)}% with a worse model`);
check('points bunched together give a larger give', narrow.t.reduce((s, x) => s + x.s.give.metres, 0) > 1.5 * eight.t.reduce((s, x) => s + x.s.give.metres, 0));
log(bad ? `\n${bad} of ${n} checks FAILED` : `\nall ${n} checks passed`);
