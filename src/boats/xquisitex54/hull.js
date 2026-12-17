// The X54's own hull parts: square stern with a swim platform, steps, ladder, vents and guard rails.
// Everything else comes from ../xquisitex5/hull.js.

import { Y, Do, Ei, sheer, uOut, tOut, tLin, STEPS, TRANSOM, BULWARK, lerp } from './lines.js';
import { range, uniq, roundPoly, panel, fence } from '../xquisitex5/util.js';
import { WALL } from '../xquisitex5/hull.js';

const inBul = (s) => Do(s) - WALL;                               // inner face of the bulwark
const uI = (s) => Math.max(2.2, Ei(s) + 0.1);                    // inner edge of the steps
/** Top of the coaming inboard of the steps. It starts where the bulwark does, leaving the platform open. */
const inTop = (s) => (s <= BULWARK ? STEPS[0] : lerp(0.68, 1.22, Math.min(1, (s - BULWARK) / 0.75)));

/** Riser line across the steps, bowed forward as on the boat's own plan. */
const riser = (mid, bulge) => range(0, 1, 1 / 8).map((f) => {
  const s = mid - bulge * (2 * f - 1) ** 2;
  return [lerp(uI(s), inBul(s), f), s];
});
const RISERS = [riser(1.1, 0.17), riser(1.6, 0.19), riser(2.07, 0.2)];

/** Outboard rows above the waterline, with a level antifouling line right to the stern. */
function levels(s) {
  const h = sheer(s);
  return h > 1.45 ? [0.18, 0.42, 0.7, lerp(0.7, h, 1 / 3), lerp(0.7, h, 2 / 3), h] : [0, 0.19, 0.41, 0.61, 0.8, 1].map((f) => lerp(0.18, h, f));
}

function transom(K, M, F, H) {
  const sd = H.sd, side = (pts) => pts.map(([u, s]) => [sd * u, s]);
  const shrink = (poly, y) => { // teak set just inside the moulded edge
    const cu = poly.reduce((v, p) => v + p[0], 0) / poly.length, cs = poly.reduce((v, p) => v + p[1], 0) / poly.length;
    const a = Math.max(...poly.map((p) => Math.abs(p[0] - cu))), b = Math.max(...poly.map((p) => Math.abs(p[1] - cs)));
    H.prism(poly.map(([u, s]) => [cu + (u - cu) * (1 - 0.06 / a), cs + (s - cs) * (1 - 0.05 / b)]), y, y + 0.008, F.deck);
  };
  // platform: full width of the stern aft of the bulwark
  const aft = range(TRANSOM, BULWARK - 0.03, 0.1), mid = range(BULWARK, 0.9, 0.2);
  const platform = [...aft.map((s) => [Ei(s), s]), ...mid.map((s) => [uI(s), s]), ...RISERS[0], ...mid.slice().reverse().map((s) => [inBul(s), s]), ...aft.slice().reverse().map((s) => [Do(s) - 0.002, s])];
  H.prism(platform, STEPS[0] - 0.04, STEPS[0], M.gel, { walk: true });
  shrink(platform, STEPS[0]);
  [1, 2].forEach((k) => {
    const poly = [...RISERS[k - 1], ...RISERS[k].slice().reverse()];
    H.prism(poly, STEPS[k] - 0.04, STEPS[k], M.gel, { walk: true });
    shrink(poly, STEPS[k]);
  });
  RISERS.forEach((r, k) => fence(K, side(r), STEPS[k], k < 2 ? STEPS[k + 1] : Y.sole, M.gel, [0, 0, 1]));

  // bulwark outboard and low coaming inboard, each with a closed aft end
  const ws = range(BULWARK, 3.95, 0.16), ends = [RISERS[0][8][1], RISERS[1][8][1], RISERS[2][8][1], 3.478]; // the last one just aft of the berth's head panel
  const stepAt = (s) => [...STEPS, Y.sole, Y.tread][ends.filter((e) => s >= e + 0.02).length] - 0.05;
  const wss = uniq([...ws, ...ends.flatMap((e) => [e + 0.02, e + 0.0199])]);
  K.band(wss.map((s) => [sd * inBul(s), Math.min(stepAt(s), sheer(s) - 0.01), s]), wss.map((s) => [sd * inBul(s), sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
  K.band(ws.map((s) => [sd * inBul(s), sheer(s), s]), ws.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });
  H.wallS(BULWARK, inBul(BULWARK), Do(BULWARK) - 0.005, STEPS[0], sheer(BULWARK), -1, M.gel);
  const cs = range(BULWARK + 0.001, 1.28, 0.13);
  K.band(cs.map((s) => [sd * uI(s), STEPS[0] - 0.05, s]), cs.map((s) => [sd * uI(s), inTop(s), s]), M.gel, { face: [sd, 0, 0] });
  K.band(cs.map((s) => [sd * (Ei(s) - 0.005), inTop(s), s]), cs.map((s) => [sd * uI(s), inTop(s), s]), M.gel, { face: [0, 1, 0] });
  H.wallS(BULWARK, Ei(BULWARK) - 0.005, uI(BULWARK), STEPS[0], inTop(BULWARK + 0.001), -1, M.gel);
  H.wallU(2.2, 1.28, 1.9, STEPS[0] - 0.03, Y.sole, 1, M.gel);

  // stainless handrails along both edges of the steps, with their feet on the platform
  const rail = (u, top, ss) => { K.pipe([[sd * u(ss[0]), STEPS[0], ss[0] - 0.03], ...ss.map((s) => [sd * u(s), top(s) + 0.07, s])], 0.014, M.steel); };
  rail((s) => Do(s) - 0.06, (s) => Math.max(sheer(Math.max(s, BULWARK)), 0.7), [0.5, 0.75, 1.1, 1.5, 1.95, 2.4]);
  rail((s) => uI(s) - 0.05, (s) => inTop(Math.max(s, 0.51)), [0.52, 0.85, 1.22]);

  // aft window strip in the topside, in four lights
  const strip = (s, y) => [sd * (tOut(s, y) + 0.009), y, s];
  for (const s of [2.2, 2.72, 3.2]) panel(K, [[s + 0.05, 0.94], [s + 0.09, 0.94], [s - 0.01, 1.18], [s - 0.05, 1.18]].map(([a, b]) => [a, Math.min(b, 1.14 - 0.09 * Math.max(0, 2.6 - a))]), [], strip, M.gel2, [sd, 0, 0]);

  // slot in the port transom for the retractable swim ladder, stowed (photo 04)
  if (sd < 0) {
    const z = TRANSOM - 0.004;
    K.quad([[-3.2, 0.36, z], [-2.6, 0.36, z], [-2.6, 0.5, z], [-3.2, 0.5, z]], F.black, { face: [0, 0, 1] });
    for (const y of [0.4, 0.46]) K.rod([-3.17, y, z - 0.006], [-2.63, y, z - 0.006], 0.012, M.steel);
  }
}

/** Guard rails 720 mm high (published), running from the arch forward, with a boarding gate each side. */
function rails(K, M, F, H) {
  const sd = H.sd, at = (s, h) => [sd * (Do(s) - 0.07), sheer(s) + h, s];
  for (const s of [5.25, 7.8, 8.75, 9.74, 10.7, 11.7, 12.65, 13.5, 14.4]) K.rod(at(s, 0), at(s, 0.72), 0.014, M.steel);
  const bowO = [sd * 3.03, sheer(15.0) + 0.72, 15.0], bowI = [sd * 2.76, sheer(15.0) + 0.72, 15.0], inAft = [sd * 2.5, sheer(14.1) + 0.72, 14.1];
  for (const p of [bowO, bowI, inAft]) K.rod([p[0], sheer(15), p[2]], p, 0.014, M.steel);
  const aft = [[sd * 3.63, sheer(4) + 0.7, 3.98], ...[4.3, 5.25, 6.0, 6.72].map((s) => at(s, 0.72)), at(6.79, 0.62), at(6.79, 0)];
  const fwd = [at(7.37, 0), at(7.37, 0.62), ...[7.44, ...range(7.8, 14.4, 0.75)].map((s) => at(s, 0.72)), bowO];
  K.pipe(aft, 0.013, M.steel); K.pipe(fwd, 0.013, M.steel); K.pipe([bowO, bowI, inAft], 0.014, M.steel);
  const gate = [at(6.84, 0.06), at(6.84, 0.72), at(7.32, 0.72), at(7.32, 0.06)];
  K.pipe([...gate, gate[0]], 0.012, M.steel);
  for (const h of [0.28, 0.5]) K.rod(at(6.84, h), at(7.32, h), 0.01, M.steel);
  for (const l of [aft.slice(1, 5), fwd.slice(2)]) K.pipe(l.map(([t, y, s]) => [t, y - 0.36, s]), 0.005, M.steel);
  H.box(2.72, 3.06, 14.72, 14.98, sheer(15) + 0.42, sheer(15) + 0.45, F.deck);      // seat in the bow rail
}

export const HULL = {
  sheer, Ei, uOut, tOut, tLin, levels, inTop, transom, rails,
  stations: [TRANSOM, ...range(0.1, 15.44, 0.24), 0.2, BULWARK - 0.03, BULWARK, 0.6],
  vent: [[1.62, 0.955], [3.62, 0.945], [3.74, 1.02], [3.56, 1.17], [3.2, 1.178], [2.6, 1.15], [2.05, 1.08]],
  hatchUp: 0.006,                                                // "semi-flush" hatches (published)
  slabAft: () => [[2.2, 1.28], ...RISERS[2]],
};
