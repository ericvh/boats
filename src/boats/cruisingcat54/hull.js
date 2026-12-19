// The Cruising cat 54's own hull parts: square stern with a swim platform, steps, ladder, vents and guard rails.
// Everything else comes from ../cruisingcat50/hull.js.

import { Y, Do, Ei, sheer, uOut, tOut, tLin, STEPS, TRANSOM, BULWARK, lerp } from './lines.js';
import { range, uniq, roundPoly, panel, fence } from '../cruisingcat50/util.js';
import { WALL, stepRails, guardRails } from '../cruisingcat50/hull.js';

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

function transom(K, M, F, H, V, X) {
  const sd = H.sd, side = (pts) => pts.map(([u, s]) => [sd * u, s]);
  const shrink = (poly, y) => { // teak set just inside the moulded edge
    const cu = poly.reduce((v, p) => v + p[0], 0) / poly.length, cs = poly.reduce((v, p) => v + p[1], 0) / poly.length;
    const a = Math.max(...poly.map((p) => Math.abs(p[0] - cu))), b = Math.max(...poly.map((p) => Math.abs(p[1] - cs)));
    H.prism(roundPoly(poly.map(([u, s]) => [cu + (u - cu) * (1 - 0.08 / a), cs + (s - cs) * (1 - 0.06 / b)]), 0.05, 2), y, y + 0.008, F.deck);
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
  H.floor(inBul(BULWARK) - 0.03, Do(BULWARK - 0.06) - 0.004, BULWARK - 0.08, BULWARK + 0.03, STEPS[0] - 0.003, M.gel);
  const cs = range(BULWARK + 0.001, 1.28, 0.13);
  K.band(cs.map((s) => [sd * uI(s), STEPS[0] - 0.05, s]), cs.map((s) => [sd * uI(s), inTop(s), s]), M.gel, { face: [sd, 0, 0] });
  K.band(cs.map((s) => [sd * (Ei(s) - 0.005), inTop(s), s]), cs.map((s) => [sd * uI(s), inTop(s), s]), M.gel, { face: [0, 1, 0] });
  H.wallS(BULWARK, Ei(BULWARK) - 0.005, uI(BULWARK), STEPS[0], inTop(BULWARK + 0.001), -1, M.gel);
  H.wallU(2.2, 1.28, 1.9, STEPS[0] - 0.03, Y.sole, 1, M.gel);

  // stainless handrails along both edges of the steps, and a light in each riser
  stepRails(M, X, sd, (s) => [Do(s) - 0.06, Math.max(sheer(Math.max(s, BULWARK)), 0.7)], [0.55, 0.85, 1.25, 1.75, 2.3]); stepRails(M, X, sd, (s) => [uI(s) - 0.05, inTop(Math.max(s, 0.51))], [0.55, 0.85, 1.2]);
  RISERS.forEach((r, k) => { const [u, s] = r[4]; X.frame([sd * u, STEPS[k] + 0.1, s - 0.001], [0, 0, 1]).disc(0, 0, 0, 0.006, 0.02, M.steel, { seg: 10 }); });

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

/** Guard rails running from the arch forward, with a boarding gate each side. */
const rails = (K, M, F, H, V, X) => guardRails(K, M, F, X, H.sd, sheer, { posts: [5.25, 6.1, 7.8, 8.75, 9.74, 10.7, 11.7, 12.65, 13.5, 14.4], start: [[H.sd * 3.63, sheer(4) + 0.7, 3.98], ...[4.3, 4.8].map((s) => [H.sd * (Do(s) - 0.07), sheer(s) + 0.72, s])], gate: [6.79, 7.37] });

export const HULL = {
  sheer, Ei, uOut, tOut, tLin, levels, inTop, transom, rails,
  stations: [TRANSOM, ...range(0.1, 15.44, 0.24), 0.2, BULWARK - 0.03, BULWARK, 0.6],
  vent: [[1.62, 0.955], [3.62, 0.945], [3.74, 1.02], [3.56, 1.17], [3.2, 1.178], [2.6, 1.15], [2.05, 1.08]],
  ribs: [],                                                      // the vent is glazed over here
  hatchUp: 0.006,                                                // "semi-flush" hatches (published)
  slabAft: () => [[2.2, 1.28], ...RISERS[2]],
};
