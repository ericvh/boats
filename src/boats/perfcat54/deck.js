// Deck gear: hatches, cleats, rails and gates, trampoline lacing, lockers, davits, swim ladder, what stands on deck.
// Seen on the builder's and brokers' photos; see NOTES.md for which. Positions without a plan are read from photos (+/-15 cm).

import { Y, Do, Di, sheer, tOut, roofEdge } from './lines.js';
import { range } from './util.js';
import { NOSE, BULWARK } from './hull.js';
import { tint, stub, lathe, tube, rope, soft, slab, block, cleat, deckHatch, lid, hank, loft, oval, rrect, ring, slice, pad } from './bits.js';

export const HATCHES = [[3.3, 4.1, 0.5], [3.35, 5.6, 0.34], [3.3, 9.9, 0.5], [2.95, 11.95, 0.5], [2.85, 13.3, 0.6]]; // |t|, s, size: over the rooms below
export const RAFT = [2.04, 2.62, 10.78, 11.5];   // life-raft on the starboard foredeck: t0, t1, s0, s1

export function buildDeck(K, M, W) {
  for (const sd of [-1, 1]) {
    for (const [t, s, w] of HATCHES) deckHatch(K, M, W, sd * t, sheer(s) + 0.004, s, w, w);
    edge(K, M, W, sd);
    bow(K, M, W, sd);
    // daggerboard case: white collar, dark slot, the lifting line led to a block on the cabin side
    K.prism(rrect(sd * 2.95 - 0.12, sd * 2.95 + 0.12, 7.42, 8.44, 0.1), sheer(7.9) - 0.02, sheer(7.9) + 0.05, M.gel); K.prism(rrect(sd * 2.95 - 0.075, sd * 2.95 + 0.075, 7.5, 8.36, 0.07), sheer(7.9), sheer(7.9) + 0.056, M.black);
    block(K, M, sd * 2.82, sheer(7.3) + 0.05, 7.3, 0.035); rope(K, W, 'ropeGreen', [[sd * 2.9, sheer(7.9) + 0.06, 7.56], [sd * 2.86, sheer(7.4) + 0.09, 7.42], [sd * 2.82, sheer(7.3) + 0.075, 7.3], [sd * 2.8, sheer(6.9) + 0.02, 6.95]], 0.006, { n: 9 });
    for (const [t, s] of [[3.5, 3.32], [3.36, 3.32]]) { stub(K, M.steel, [sd * t, sheer(s) + 0.003, s], 'up', 0.042, 0.005, { seg: 16 }); K.box(sd * t - 0.022, sd * t + 0.022, s - 0.005, s + 0.005, sheer(s) + 0.008, sheer(s) + 0.0095, M.black); } // fillers
    for (const [t, s] of [[3.45, 8.75], [3.2, 12.75]]) lathe(K, M.black, [sd * t, sheer(s) + 0.003, s], [[0.06, 0], [0.058, 0.008], [0.03, 0.014], [0.03, 0.03], [0.055, 0.036], [0.045, 0.052], [0, 0.056]], 14); // vents
  }
  foredeck(K, M, W);
  stern(K, M, W);
  windGenerator(K, M, W);
}

/** Stanchion feet, gates by the shrouds, cleats and rail pieces along the edge. */
function edge(K, M, W, sd) {
  const T = (s) => sd * (Do(s) - 0.08);
  for (const s of [3.15, 4.55, 6.1, 7.6, 8.7, 10.7, 12.65, 14.5]) { K.rod([T(s), sheer(s), s], [T(s), sheer(s) + 0.1, s], 0.019, M.black, { seg: 8 }); K.box(T(s) - 0.035, T(s) + 0.035, s - 0.045, s + 0.045, sheer(s), sheer(s) + 0.012, M.black); }
  for (const [s, d] of [[4.55, 0.34], [6.1, -0.34]]) { // double hoops either side of the gate
    const a = [T(s), sheer(s) + 0.62, s], b = [T(s + d), sheer(s + d) + 0.62, s + d], low = ([t, y, q], k) => [t, y - k, q];
    tube(K, M.black, [low(a, 0.06), [a[0], a[1] + 0.005, s + d * 0.12], [b[0], b[1] + 0.005, s + d * 0.88], low(b, 0.06)], 0.013, { n: 10 }); K.rod(low(b, 0.06), low(b, 0.62), 0.013, M.black); K.rod(low(a, 0.3), low(b, 0.3), 0.01, M.black); K.box(b[0] - 0.035, b[0] + 0.035, b[2] - 0.045, b[2] + 0.045, sheer(b[2]), sheer(b[2]) + 0.012, M.black);
    for (const k of [0.0, 0.3]) K.rod(low(b, k), [T(s + d * 1.45), b[1] - k, s + d * 1.45], 0.0075, M.steel, { seg: 6 }); // pelican hooks on the gate wires
  }
  for (const [a, b] of [[3.4, 4.3], [6.95, 7.45], [7.8, 8.5], [8.95, 9.9], [11.0, 12.3], [12.95, 14.2]]) { // black rail pieces along the toe rail
    const p = range(a, b, 0.5).map((s) => [sd * (Do(s) - 0.03), sheer(s) + 0.056, s]); K.pipe(p, 0.012, M.black, { seg: 6 });
    for (const q of p) K.box(q[0] - 0.012, q[0] + 0.012, q[2] - 0.03, q[2] + 0.03, sheer(q[2]) + 0.03, q[1], M.black);
  }
  for (const s of [9.3, 14.05]) cleat(K, M.alu, sd * (Do(s) - 0.2), sheer(s) + 0.004, s);
  for (const s of [1.62]) cleat(K, M.alu, sd * (Do(s) - 0.125), sheer(s), s, 0.24);
  // thin dark line under the sheer, from the cockpit to the last window
  const ss = range(2.95, 12.6, 0.3), y = (s) => sheer(s) - 0.1; K.band(ss.map((s) => [sd * (tOut(s, y(s)) + 0.005), y(s) - 0.011, s]), ss.map((s) => [sd * (tOut(s, y(s) + 0.022) + 0.005), y(s) + 0.011, s]), W.trim, { face: [sd, 0, 0] });
}

function bow(K, M, W, sd) {
  const y = sheer(15) + 0.62, a = [Do(14.5) - 0.08, 14.5], b = [2.95, 15.5], c = [Di(14.9) + 0.1, 14.9], mix = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  K.prism([mix(a, b, 0.08), mix(a, b, 0.86), mix(c, b, 0.7), mix(c, b, 0.05), mix(a, c, 0.8)].map(([t, s]) => [sd * t, s]), y - 0.005, y + 0.03, M.gel); // seat in the pulpit
  const n = [sd * 2.97, y - 0.16, 15.49]; K.box(n[0] - 0.03, n[0] + 0.03, 15.47, 15.54, n[1] - 0.035, n[1] + 0.045, M.black); tint(K.rod([n[0], n[1] - 0.02, 15.53], [n[0], n[1] + 0.03, 15.53], 0.027, W.print, { seg: 10 }), sd < 0 ? 'port' : 'starboard');
  K.rod([sd * 2.95, y - 0.62, 15.5], [sd * 2.95, y - 0.52, 15.5], 0.019, M.black); K.rod([sd * c[0], y - 0.64, c[1]], [sd * c[0], y - 0.52, c[1]], 0.019, M.black);
  // trampoline: webbing edge, and the lacing that stretches it to the hull and to the central beam
  const ns = range(10.72, 15.04, 0.11), yN = (s) => sheer(s) - 0.066;
  for (const [on, dir] of [[(s) => 0.335, -1], [(s) => Di(s) - 0.095, 1]]) {
    const q = range(10.66, 15.06, 0.4); K.band(q.map((s) => [sd * on(s), yN(s), s]), q.map((s) => [sd * (on(s) - dir * 0.045), yN(s), s]), W.trim, { face: [0, 1, 0] });
    ns.slice(0, -1).forEach((s, i) => { const p = (z, k) => [sd * (on(z) + dir * (k ? 0.085 : -0.015)), yN(z) + (k ? 0.016 : 0.005), z]; K.rod(p(s, i % 2), p(ns[i + 1], 1 - (i % 2)), 0.0042, M.black, { seg: 3, open: true }); });
  }
  for (const s of [10.69, 15.05]) K.box(sd * 0.3, sd * (Di(s) - 0.06), s - 0.024, s + 0.024, yN(s) - 0.004, yN(s) + 0.003, W.trim);
}

function foredeck(K, M, W) {
  for (const sd of [-1, 1]) lid(K, M, Math.min(sd * 0.13, sd * 1.34), Math.max(sd * 0.13, sd * 1.34), 9.79, 10.41, sheer(10) + 0.018, { flip: true });
  // self-tacking track: car with its block, stops at the ends
  const yP = sheer(9.3) + 0.07; K.as('car_self', () => { soft(K, 0.42, 0.56, 9.49, 9.6, yP + 0.02, yP + 0.065, M.black, 0.012); block(K, M, 0.49, yP + 0.1, 9.545, 0.038); K.rod([0.49, yP + 0.06, 9.545], [0.49, yP + 0.09, 9.545], 0.008, M.steel, { seg: 6 }); }, { at: [0.49, yP + 0.1, 9.545] });
  rope(K, W, 'ropeRed', [[0.49, yP + 0.12, 9.53], [0.4, yP + 0.03, 9.42], [0.28, yP + 0.018, 9.25], [0.2, yP + 0.016, 9.04]], 0.0065, { n: 8 });
  // life-raft in its canister, strapped to its cradle
  const [a, b, c, d] = RAFT, y = sheer(11.1), m = (a + b) / 2;
  for (const s of [c + 0.16, d - 0.16]) K.box(a + 0.03, b - 0.03, s - 0.025, s + 0.025, y, y + 0.05, M.black);
  loft(K, M.gel, [c, c + 0.03, (c + d) / 2 - 0.012, (c + d) / 2, (c + d) / 2 + 0.012, d - 0.03, d].map((s, i) => oval([m, y + 0.2, s], [0.23, 0.285, 0.29, 0.28, 0.29, 0.285, 0.23][i], [0.11, 0.15, 0.155, 0.147, 0.155, 0.15, 0.11][i], 16, 0.45)), { ends: true });
  for (const s of [c + 0.16, d - 0.16]) { const r = (k) => oval([m, y + 0.2, s + k], 0.295, 0.16, 16, 0.45); tint(loft(K, W.print, [r(-0.018), r(0.018)]), 'orange'); }
  // sunbathing cushions on the port trampoline, with a rolled backrest
  const yS = sheer(11.4) - 0.06;
  for (const t of [-0.62, -1.26]) for (const [s0, s1] of [[10.86, 11.5], [11.52, 12.16]]) soft(K, t - 0.31, t + 0.31, s0, s1, yS, yS + 0.085, W.denim, 0.03);
  for (const t of [-0.62, -1.26]) { K.rod([t - 0.29, yS + 0.17, 10.96], [t + 0.29, yS + 0.17, 10.96], 0.095, W.denim, { seg: 14 }); for (const k of [-0.2, 0.2]) tint(K.rod([t + k - 0.018, yS + 0.17, 10.96], [t + k + 0.018, yS + 0.17, 10.96], 0.0975, W.print, { seg: 14 }), 'yellow'); }
}

function stern(K, M, W) {
  // lids in the cockpit floor and the folding after platform
  for (const [a, b] of [[-2.95, -1.28], [-1.22, -0.03], [0.03, 1.22], [1.28, 2.95]]) lid(K, M, a, b, 1.98, 2.47, Y.sole);
  for (const sd of [-1, 1]) { lid(K, M, Math.min(sd * 0.04, sd * 1.92), Math.max(sd * 0.04, sd * 1.92), 1.12, 1.84, Y.sole); for (const t of [0.55, 1.5]) K.box(sd * t - 0.07, sd * t + 0.07, 1.885, 1.945, Y.sole, Y.sole + 0.008, M.black); }
  // lifting arms under the platform: tapered webs, cross tube with a winch, tackles up to the edge of the roof
  const top = Y.sole - 0.125;
  for (const t of [-0.72, 0.7]) {
    slice(K, M.gel, [[0, top], [1.95, top], [1.95, top - 0.2], [1.3, top - 0.19], [0.06, top - 0.075], [0, top - 0.05]], t - 0.04, t + 0.04); stub(K, M.steel, [t, top - 0.04, 0.02], t > 0 ? '+t' : '-t', 0.016, 0.07, { seg: 8 });
    block(K, M, t, top + 0.055, 0.06, 0.04); block(K, M, t, roofEdge(1.4) - 0.1, 1.42, 0.04); K.rod([t, roofEdge(1.4) - 0.07, 1.42], [t, 3.2, 1.42], 0.007, M.steel, { seg: 6 });
    for (const k of [-0.018, 0.018]) rope(K, W, 'ropeBlue', [[t + k, top + 0.06, 0.06], [t, 2.1, 0.72], [t - k, roofEdge(1.4) - 0.1, 1.42]], 0.006, { n: 6, pitch: 0.2 });
  }
  K.rod([-0.72, top - 0.07, 0.62], [0.7, top - 0.07, 0.62], 0.035, M.gel, { seg: 10 }); K.rod([-0.16, top - 0.07, 0.62], [0.16, top - 0.07, 0.62], 0.055, M.black, { seg: 14 });
  // swim ladder folded on the port step
  for (const t of [-2.46, -2.78]) K.pipe([[t, 0.5, 0.56], [t, 0.5, 0.08], [t, 0.42, 0.035]], 0.014, M.steel, { seg: 8 });
  for (const s of [0.14, 0.27, 0.4, 0.53]) { soft(K, -2.76, -2.48, s - 0.032, s + 0.032, 0.492, 0.514, M.black, 0.008); }
  for (const t of [-2.4, -2.84]) K.pipe([[t, 0.47, 0.5], [t, 0.64, 0.46], [t, 0.64, 0.24], [t, 0.47, 0.2]], 0.012, M.steel, { seg: 8 });
  for (const sd of [-1, 1]) {
    for (const t of [2.2, 2.62, 3.04, 3.46]) soft(K, sd * t - 0.09, sd * t + 0.09, 0.02, 0.085, 0.345, 0.465, M.black, 0.02); // rubber pads along the transom
    lid(K, M, Math.min(sd * 2.25, sd * 3.3), Math.max(sd * 2.25, sd * 3.3), 1.06, 1.8, Y.sole);
    K.rod([sd * 2.95, Y.sole, 2.54], [sd * 2.95, Y.sole + 0.012, 2.54], 0.05, M.steel, { seg: 12 });
  }
  hank(K, W, 'ropeBlue', [-2.66, 2.2, 2.8], 0.46, 3); hank(K, W, 'ropeGrey', [2.66, 2.14, 2.8], 0.4, 2); for (const t of [-2.66, 2.66]) K.rod([t, 2.2, 2.8], [t, 2.21, 2.74], 0.007, M.steel, { seg: 6 });
  tint(K.box(-0.03, 0.03, 1.315, 1.35, 3.3, 3.36, W.print), 'lens'); // stern light on the roof edge
}

/** Wind generator on a black pole on the port quarter. */
function windGenerator(K, M, W) {
  const t = -3.74, s = 2.42, y = sheer(s), h = 3.72;
  K.rod([t, y, s], [t, h, s], 0.024, M.black, { seg: 10 }); K.rod([t, y, s], [t, y + 0.02, s], 0.06, M.black, { seg: 12 }); K.rod([t, 2.75, s], [-3.7, sheer(2.95) + 0.02, 2.95], 0.013, M.black);
  const body = [[0.0, -0.17], [0.05, -0.15], [0.085, -0.08], [0.09, 0.04], [0.07, 0.12], [0.06, 0.13]], R = body.map(([r, z]) => oval([t, h + 0.05, s + z], Math.max(r, 0.002), Math.max(r, 0.002), 12));
  loft(K, M.gel, R, { ends: true }); loft(K, M.black, [oval([t, h + 0.05, s + 0.135], 0.055, 0.055, 12), oval([t, h + 0.05, s + 0.19], 0.02, 0.02, 12)], { ends: true });
  for (let i = 0; i < 3; i++) {
    const a = 0.4 + i * 2.0944, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], at = (r, w, z) => [t + d[0] * r + n[0] * w, h + 0.05 + d[1] * r + n[1] * w, s + 0.16 + z];
    loft(K, M.black, [[0.04, 0.02], [0.14, 0.04], [0.3, 0.028], [0.44, 0.014]].map(([r, w]) => [at(r, -w, 0.016), at(r, -w * 0.2, 0.02), at(r, w, -0.012), at(r, -w * 0.1, -0.002)]), { ends: true });
  }
}
