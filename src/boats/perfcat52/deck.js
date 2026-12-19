// Deck gear: toe bulwarks, lifelines, cleats, hatches, the self-tacking track, longeron, sprit, bow struts, anchor.
// From the photographs of the example boat (NOTES.md); positions along the hull are from the deck plan.

import { lerp } from '../../kit.js';
import { range, roundPoly, shell, trace, tube, turned, decal, strut, fan, rect } from './util.js';
import { Do, Di, sheer, SF } from './lines.js';
import { cleat, padeye, sheave, ring, rope, screws } from './gear.js';

const POSTS = [3.95, 5.1, 7.2, 9.25, 11.26, 13.47];

/** Smoked flush hatch in a white rim: the picture carries the inner frame and the handles. flip puts the handles forward. */
function hatch(K, M, t0, t1, s0, s1, y, flip = false) {
  const a = Math.min(t0, t1), b = Math.max(t0, t1), z = y + 0.026;
  K.prism(roundPoly(rect(a, b, s0, s1), 0.035, 3), y - 0.01, y + 0.02, M.gel);
  K.prism(roundPoly(rect(a + 0.022, b - 0.022, s0 + 0.022, s1 - 0.022), 0.025, 3), y + 0.01, z, M.darkGlass);
  const q = rect(a + 0.03, b - 0.03, s0 + 0.03, s1 - 0.03).map(([t, s]) => [t, z + 0.0012, s]);
  decal(K, M.pic.hatch, flip ? [q[2], q[3], q[0], q[1]] : q);
}

/** One side: toe bulwark, stanchions and wires, cleats, hatches, track, deck fillers. */
export function deckGear(K, M, sd) {
  const u = (s) => Do(s) - 0.07, top = (s) => sheer(s) + (s < 4 ? 1.0 : 0.96), up = [0, 1, 0];
  // white toe bulwark in lengths, open where the stanchions stand
  const cuts = [4.02, ...POSTS.slice(1), 14.72];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i] + (i ? 0.1 : 0), b = cuts[i + 1] - (i + 2 < cuts.length ? 0.1 : 0), ss = [a, a + 0.1, ...range(a + 0.45, b - 0.45, 0.45), b - 0.1, b];
    shell(K, ss.map((s, j) => { const e = j === 0 || j === ss.length - 1, h = e ? 0.012 : 0.085, y = sheer(s) - 0.004; return [[0.135, 0], [0.12, 0.7], [0.105, 1], [0.05, 1], [0.028, 0.75], [0.018, 0]].map(([d, f]) => [sd * (Do(s) - d), y + h * f, s]); }), [0, 1, 0], () => M.gel);
  }
  POSTS.forEach((s, i) => {
    K.rod([sd * u(s), sheer(s), s], [sd * u(s), top(s), s], i ? 0.0135 : 0.022, i ? M.black : M.gel, { seg: 8 });
    turned(K, [sd * u(s), sheer(s), s], up, [[0.042, 0], [0.042, 0.01], [0.022, 0.022], [0.02, 0.09], [0.014, 0.095]], i ? M.black : M.gel, 10);
    for (const h of [0.33, 0.63]) turned(K, [sd * u(s), sheer(s) + h - 0.012, s], up, [[0.0135, 0], [0.018, 0.006], [0.018, 0.018], [0.0135, 0.024]], M.black, 8);
  });
  // three wires, brought down to an eye at the bow: she has no bow pulpit
  const bow = [sd * (Do(14.86) - 0.06), sheer(14.86) + 0.03, 14.86];
  for (const h of [0.33, 0.63, 0.94]) K.pipe([...POSTS.map((s) => [sd * u(s), sheer(s) + h, s]), bow], 0.004, h > 0.9 ? M.black : M.steel, { seg: 5 });
  padeye(K, M, [bow[0], bow[1] - 0.025, bow[2]], up, 0.02);
  for (const h of [0.33, 0.63, 0.94]) { const p = POSTS[5], q = [sd * u(p), sheer(p) + h, p], at = (f) => q.map((v, i) => lerp(v, bow[i], f)); K.rod(at(0.8), at(0.9), 0.008, M.steel, { seg: 6 }); }

  hatch(K, M, sd * 2.83, sd * 3.33, 4.0, 4.5, sheer(4.2)); hatch(K, M, sd * 3.06, sd * 3.38, 6.96, 7.28, sheer(7.1));
  if (sd > 0) { hatch(K, M, 3.07, 3.39, 6.2, 6.53, sheer(6.4)); hatch(K, M, 2.55, 3.06, 10.7, 11.2, sheer(11)); } else { hatch(K, M, -3.04, -2.53, 9.73, 10.25, sheer(10)); hatch(K, M, -2.95, -2.62, 10.87, 11.2, sheer(11)); }
  // bow locker lid, flush, with two latches
  const lid = roundPoly([[2.62, 12.35], [3.12, 12.35], [2.98, 13.15], [2.68, 13.15]], 0.06, 3).map(([a, s]) => [sd * a, sheer(s), s]);
  trace(K, lid, 0.008, M.ink.seam, up, { closed: true });
  for (const a of [2.74, 2.96]) decal(K, M.pic.flush, rect(sd * a - 0.04, sd * a + 0.04, 12.4, 12.48).map(([t, s]) => [t, sheer(s) + 0.003, s]));
  // gennaker track with its car, chainplate, long black cleats, fillers
  const tr = [4.6, 5.6, 6.6];
  shell(K, tr.map((s) => [[0.2, 0], [0.195, 0.022], [0.17, 0.022], [0.165, 0]].map(([d, h]) => [sd * (Do(s) - d), sheer(s) + h, s])), up, () => M.black);
  K.rbox(sd * (Do(5.6) - 0.21), sd * (Do(5.6) - 0.155), 5.5, 5.64, sheer(5.6) + 0.02, sheer(5.6) + 0.05, M.black, 0.01); ring(K, M, [sd * (Do(5.6) - 0.18), sheer(5.6) + 0.05, 5.57], [sd * (Do(5.6) - 0.18), sheer(5.6) + 0.13, 5.57], [1, 0, 0], 0.026);
  K.rbox(sd * 3.5, sd * 3.62, 7.36, 7.66, 1.9, 1.945, M.black, 0.015); strut(K, [sd * 3.565, 1.92, 7.5], [sd * 3.555, 2.06, 7.5], [0.007, 0.05], [0.006, 0.03], M.steel, { p: 4, up: [0, 0, 1] });
  for (const [s, d] of [[8.6, 0.24], [14.15, 0.26]]) cleat(K, M, sd * (Do(s) - d), sheer(s), s, 0.17);
  for (const [s, d] of [[5.05, 0.42], [5.2, 0.42], [8.1, 0.3], [11.9, 0.42]]) turned(K, [sd * (Do(s) - d), sheer(s), s], up, [[0.034, 0], [0.034, 0.003], [0.027, 0.005], [0.024, 0.003], [0, 0.003]], M.steel, 12);
  for (const s of [10.55, 12.0]) padeye(K, M, [sd * (Do(s) - 0.2), sheer(s), s], up);
}

export function foredeck(K, M) {
  const up = [0, 1, 0], Y0 = 1.932;
  for (const sd of [-1, 1]) {                       // two big gloss hatches, with steel latches along the after edge
    hatch(K, M, sd * 0.07, sd * 0.69, 9.86, 10.36, Y0);
    for (const t of [0.2, 0.38, 0.56]) turned(K, [sd * t, Y0 + 0.028, 9.91], up, [[0.016, 0], [0.014, 0.004], [0, 0.005]], M.steel, 8);
  }
  // curved track of the self-tacking headsail on its white moulding, toothed along both edges
  const f = range(-1, 1, 0.1), P = (e, y, d) => [1.95 * e, y, 9.62 + 0.36 * e * e + d];
  shell(K, f.map((e) => [[-0.085, 0], [-0.06, 0.028], [0.06, 0.028], [0.085, 0]].map(([d, h]) => P(e, Y0 - 0.002 + h, d))), up, () => M.gel);
  shell(K, f.map((e) => [[-0.02, 0], [-0.016, 0.03], [0.016, 0.03], [0.02, 0]].map(([d, h]) => P(e, Y0 + 0.024 + h, d))), up, () => M.black);
  for (let e = -0.97; e < 0.98; e += 0.0385) { const [t, , s] = P(e, 0, 0); K.box(t - 0.019, t + 0.019, s - 0.034, s + 0.034, Y0 + 0.03, Y0 + 0.044, M.ink.rubber); }
  for (const e of [-1, 1]) { const [t, , s] = P(e, 0, 0); K.rbox(t - 0.035, t + 0.035, s - 0.04, s + 0.04, Y0 + 0.02, Y0 + 0.075, M.black, 0.012); }
  const [ct, , cs] = P(0.06, 0, 0); K.rbox(ct - 0.09, ct + 0.09, cs - 0.042, cs + 0.042, Y0 + 0.045, Y0 + 0.085, M.black, 0.014); turned(K, [ct, Y0 + 0.085, cs], up, [[0.03, 0], [0.036, 0.01], [0.026, 0.02], [0.026, 0.03], [0.036, 0.04], [0.03, 0.05], [0, 0.05]], M.black, 12);
  // moulding joint round the forward edge, and a pair of lead sheaves
  trace(K, [[-1.96, Y0, 10.3], [-0.78, Y0, 10.3], [-0.78, Y0, 9.8]], 0.007, M.ink.seam, up); trace(K, [[1.96, Y0, 10.3], [0.78, Y0, 10.3], [0.78, Y0, 9.8]], 0.007, M.ink.seam, up);
  for (const t of [-0.06, 0.06]) sheave(K, M, [t * 5, Y0, 9.45], 0.04, 0.05);
}

/** Crossbeam, longeron with its tracks and lines, sprit, the V of struts under the forestay, anchor, trampoline lacing. */
export function bowGear(K, M) {
  const yB = 1.72, sB = 14.96, up = [0, 1, 0], cl = M.cloth;
  K.rod([-2.72, yB, sB], [2.72, yB, sB], 0.085, M.spar, { seg: 14 });
  strut(K, [0, 1.835, SF - 0.06], [0, 1.835, sB], [0.07, 0.07], [0.07, 0.07], M.spar, { p: 5 });
  K.prism([[-0.09, SF], [0.09, SF], [0.09, sB - 0.08], [-0.09, sB - 0.08]], 1.9, 1.914, M.gel);
  strut(K, [0, 1.835, sB - 0.1], [0, 1.9, 17.05], [0.105, 0.085], [0.05, 0.04], M.carbon, { p: 4, n: 16 });
  K.quad([[-2.25, 1.74, 15.05], [2.25, 1.74, 15.05], [0, 1.86, 16.5], [0, 1.86, 16.5]], M.net, { face: up, walk: true });
  for (const sd of [-1, 1]) {
    K.rod([sd * 2.6, 1.745, 15.0], [0, 1.872, 16.62], 0.014, M.black, { seg: 6 });
    turned(K, [sd * 2.66, yB, sB], [-sd, 0, 0], [[0.13, 0], [0.13, 0.02], [0.1, 0.035], [0.085, 0.05]], M.black, 14);
    // faired strut, gusset at its foot, stay out to the bow and another to the sprit
    const a = [sd * 0.14, 1.76, 14.95], b = [sd * 0.62, 2.94, 14.72];
    strut(K, a, b, [0.034, 0.062], [0.026, 0.048], M.carbon, { up: [0, 0, 1], n: 14 });
    K.prism([[sd * 0.1, 14.83], [sd * 0.27, 14.83], [sd * 0.27, 15.07], [sd * 0.1, 15.07]], 1.79, 1.815, M.black);
    for (const s of [14.87, 15.03]) K.quad([[sd * 0.1, 1.81, s], [sd * 0.3, 1.81, s], [sd * 0.262, 2.0, s], [sd * 0.2, 2.0, s]], M.black2);
    turned(K, [sd * 0.22, 1.88, 14.866], [0, 0, -1], [[0.014, 0], [0.012, 0.006], [0, 0.007]], M.steel, 8);
    K.rod(b, [sd * 2.56, 1.79, 14.98], 0.021, M.black, { seg: 8 }); K.rod(b, [sd * 0.05, 1.96, 16.0], 0.007, M.black, { seg: 5 });
    turned(K, [sd * 0.62, 2.9, 14.72], up, [[0.03, 0], [0.034, 0.02], [0.034, 0.07], [0.02, 0.085], [0, 0.085]], M.black, 10);
    // headsail furlers' twin tracks on the longeron
    K.box(sd * 0.032, sd * 0.062, 13.1, 14.7, 1.912, 1.934, M.black); for (let s = 13.15; s < 14.7; s += 0.1) K.box(sd * 0.04, sd * 0.054, s, s + 0.05, 1.934, 1.9365, M.ink.grey);
    K.rbox(sd * 0.022, sd * 0.074, 13.55, 13.75, 1.93, 1.968, M.black, 0.012); turned(K, [sd * 0.048, 1.95, 13.78], [0, 0, 1], [[0, 0], [0.013, 0], [0.013, 0.02], [0.006, 0.026], [0.006, 0.07], [0, 0.07]], M.steel, 8);
    K.rbox(sd * 0.022, sd * 0.074, 13.08, 13.14, 1.91, 1.955, M.black, 0.01);
    // edge of the trampoline: bolt rope and lacing down to the hull
    const e = range(SF + 0.1, 14.8, 0.1); trace(K, e.map((s, i) => [sd * (Di(s) - (i % 2 ? 0.085 : -0.012)), sheer(s) - 0.036 + (i % 2 ? 0 : 0.03), s]), 0.009, M.ink.rubber, up);
    K.pipe(range(SF, 14.86, 0.9).map((s) => [sd * (Di(s) - 0.09), sheer(s) - 0.048, s]), 0.011, M.black, { seg: 6 });
    const f = range(0.1, 1.95, 0.055); trace(K, f.map((t, i) => [sd * t, i % 2 ? 1.888 : 1.934, SF + (i % 2 ? 0.055 : -0.012)]), 0.007, M.ink.rubber, up);
    // anchor bridle
    rope(K, [[sd * 2.6, 1.66, 14.98], [sd * 1.9, 1.4, 15.08], [sd * 1.0, 1.35, 15.2], [sd * 0.2, 1.58, 15.3], [sd * 0.02, 1.66, 15.32]], cl.cord, 0.009, { n: 12 });
  }
  K.rod([-0.62, 2.955, 14.72], [0.62, 2.955, 14.72], 0.019, M.black, { seg: 8 });
  // furling lines and car controls, led aft along the longeron and between the hatches to the mast foot
  for (const [x, c, x2, fwd] of [[-0.018, 'lime', -0.022, [[-0.12, 2.24, 15.13], [-0.035, 1.985, 14.75]]], [0.016, 'blue2', 0.018, [[0.062, 2.045, 16.94], [0.12, 2.0, 15.9], [0.1, 1.99, 15.0]]], [-0.076, 'orange', -0.05, [[-0.05, 1.965, 13.86]]], [0.077, 'grey', 0.05, [[0.05, 1.965, 13.86]]]]) {
    rope(K, [...fwd, [x, 1.946, fwd.length > 1 ? 14.3 : 13.6], [x, 1.94, 12.4], [x, 1.94, 10.45], [x2, 1.956, 9.75], [x2 * 3.4, 2.03, 9.42]], cl[c], 0.006, { n: 14 });
  }
  for (const t of [-0.018, 0.016]) ring(K, M, [t, 1.93, 14.72], [t, 1.965, 14.7], [0, 0.2, 1], 0.02);
  // anchor stowed under the sprit: steel shank, two flukes and a roll bar
  K.as('anchor', () => {                        // apart, so the simulator can let it go
    strut(K, [0, 1.71, 15.02], [0, 1.52, 15.5], [0.011, 0.034], [0.011, 0.045], M.steel, { p: 6 });
  for (const sd of [-1, 1]) for (const k of [1, -1]) K.quad([[0, 1.47, 15.1], [sd * 0.19, 1.6, 15.16], [0, 1.45, 15.58], [0, 1.45, 15.58]], M.steel, { face: [sd * -0.4 * k, k, 0] });
  tube(K, [[-0.185, 1.6, 15.17], [-0.15, 1.74, 15.13], [0, 1.79, 15.12], [0.15, 1.74, 15.13], [0.185, 1.6, 15.17]], 0.01, M.steel, { n: 10, seg: 6 });
  });
  for (const t of [-0.04, 0.04]) K.prism([[t - 0.005, 14.98], [t + 0.005, 14.98], [t + 0.005, 15.12], [t - 0.005, 15.12]], 1.6, 1.76, M.steel);
}
