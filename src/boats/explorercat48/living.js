// What the photographs show indoors beyond the furniture: the galley's fittings, instruments, seams and vents of the saloon,
// books and a wooden map of the world in the owner's cabin, locker doors in the guests', and the engine room to port.

import * as THREE from 'three';
import { Y, ROOM, topY } from './lines.js';
import { under, chair } from './deck.js';
import { STBD } from './saloon.js';
import { panel, roundPoly } from '../cruisingcat50/util.js';
import { tube, bar, slab, block, lathe, disc, ring, rr, bottle, roundLight } from '../cruisingcat51/fittings.js';
import { rng } from '../../materials.js';

const y = Y.sole;
/** Herbs or a small plant in a pot: a tuft of thin upright leaves. */
function herbs(K, M, [t, h, s], size = 1, pot = M.wicker, n = 60, seed = 3) {
  const r = rng(seed); lathe(K, [t, h, s], [[0.05, 0], [0.065, 0.09], [0.055, 0.09], [0, 0.08]].map(([a, b]) => [a * size, b * size]), pot, 12);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = 0.02 + 0.09 * r(), l = (0.1 + 0.13 * r()) * size, x = Math.cos(a) * d * size, z = Math.sin(a) * d * size, w = 0.0032 * size; K.quad([[t + x * 0.4 - w, h + 0.08 * size, s + z * 0.4], [t + x * 0.4 + w, h + 0.08 * size, s + z * 0.4 + w], [t + x + w, h + 0.08 * size + l, s + z], [t + x - w, h + 0.08 * size + l, s + z]], M.leaf); }
}
const knob = (K, M, t, h, s) => { K.rod([t, h, s], [t + 0.012, h, s], 0.014, M.steel, { seg: 12 }); K.rod([t + 0.012, h, s], [t + 0.014, h, s], 0.007, M.black, { seg: 8 }); };

function galley(K, M, end) {
  const f = -2.42, w = (end - 0.06 - ROOM) / 5, a = (i) => ROOM + 0.03 + i * w;
  for (let i = 0; i < 5; i++) knob(K, M, f + 0.016, 1.87, a(i) + w / 2);                               // round steel buttons on every door
  for (const [i, h] of [[0, 1.62], [1, 1.32], [2, 1.16], [3, 1.16], [4, 1.62]]) knob(K, M, f + 0.016, h, a(i) + (i % 4 ? w / 2 : i ? 0.06 : w - 0.06));
  // niche: coffee machine, herbs in a basket, jars
  const s0 = a(1); K.rbox(f - 0.2, f - 0.02, s0 + 0.08, s0 + 0.18, 1.4, 1.64, M.black, 0.02); K.rbox(f - 0.1, f - 0.01, s0 + 0.085, s0 + 0.175, 1.56, 1.66, M.gloss, 0.015); disc(K, [f - 0.04, 1.4, s0 + 0.13], 0.045, 0.02, M.steel, undefined, 12);
  herbs(K, M, [f - 0.1, 1.4, s0 + 0.38], 1.15); for (const d of [0, 0.075]) lathe(K, [f - 0.22, 1.4, s0 + 0.25 + d], [[0, 0], [0.03, 0], [0.03, 0.1], [0.032, 0.1], [0.032, 0.12], [0, 0.12]], d ? M.terracotta : M.wicker, 10);
  // spring spout: coils round the hose, and its spray head on a clip
  const p = []; for (let i = 0; i <= 24; i++) { const q = i / 24, u = q < 0.45 ? [0, q / 0.45] : q < 0.8 ? [(1 - Math.cos(((q - 0.45) / 0.35) * Math.PI)) / 2, 1 + 0.32 * Math.sin(((q - 0.45) / 0.35) * Math.PI)] : [1, 1 - ((q - 0.8) / 0.2) * 0.45]; p.push([-1.2 - u[0] * 0.2, 1.82 + u[1] * 0.3, 4.98]); }
  p.forEach((q, i) => { const n = p[Math.min(24, i + 1)], m = p[Math.max(0, i - 1)]; ring(K, q, 0.017, 0.0045, M.steel, [n[0] - m[0], n[1] - m[1], 0], 9, 4); }); tube(K, p.filter((_, i) => i % 2 === 0), 0.009, M.black, { seg: 5 });
  lathe(K, [-1.2, 1.76, 4.98], [[0.028, 0], [0.028, 0.012], [0.017, 0.02], [0.017, 0.07]], M.steel, 12); lathe(K, [-1.4, 1.99, 4.98], [[0.012, 0], [0.022, -0.03], [0.02, -0.12], [0, -0.12]].reverse(), M.steel, 10); K.rod([-1.2, 1.94, 4.98], [-1.39, 1.94, 4.98], 0.007, M.steel, { seg: 6 });
  // let into the top: a pop-up socket and the sink's button; a white pan on the hob; boards and a cloth
  for (const [s, r] of [[5.56, 0.045], [5.24, 0.022]]) { disc(K, [-1.52, 1.76, s], r, 0.005, M.steel, undefined, 18); disc(K, [-1.52, 1.765, s], r * 0.55, 0.002, M.alu, undefined, 14); }
  lathe(K, [-1.23, 1.767, 5.86], [[0, 0], [0.09, 0], [0.1, 0.02], [0.1, 0.085], [0.104, 0.09], [0.07, 0.105], [0, 0.11]], M.ceramic, 20); K.rod([-1.23, 1.835, 5.96], [-1.2, 1.86, 6.12], 0.012, M.gloss, { seg: 7 }); disc(K, [-1.23, 1.877, 5.86], 0.014, 0.02, M.gloss, undefined, 8);
  herbs(K, M, [-0.92, 1.76, 6.55], 0.9, M.wicker, 60, 7); slab(K, rr(-1.6, -1.35, 6.42, 6.7, 0.03), 1.76, 1.778, M.wood, 0.004);
  K.pic(M.socket, [-1.4, 1.4, 6.455], [0, 0, -1], 0.08, 0.08); K.pic(M.socket, [-1.31, 1.4, 6.455], [0, 0, -1], 0.08, 0.08);
  // extractor: slanting white hood with two grease filters and its switch
  const lo = [[-1.76, 5.62], [-0.96, 5.62], [-0.96, 6.4], [-1.76, 6.4]], hi = [[-1.62, 5.74], [-1.08, 5.74], [-1.08, 6.28], [-1.62, 6.28]], Q = (l, h) => l.map(([t, s]) => [t, h, s]);
  const A = Q(lo, 2.5), B = Q(lo, 2.55), D = Q(hi, 2.64); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; K.quad([A[i], A[j], B[j], B[i]], M.white); K.quad([B[i], B[j], D[j], D[i]], M.white); } K.quad(D, M.white, { face: [0, 1, 0] }); K.quad(A, M.white, { face: [0, -1, 0] });
  for (const s of [5.68, 6.02]) { K.pic(M.vent, [-1.36, 2.497, s + 0.16], [0, -1, 0], 0.66, 0.3); K.box(-1.4, -1.32, s + 0.02, s + 0.05, 2.488, 2.497, M.steel); } K.pic(M.wallSwitch, [-0.958, 2.525, 5.8], [1, 0, 0], 0.08, 0.035);
}

function saloon(K, M) {
  // round latches in the step, vents in the sofas, sockets on the wall
  for (const [t, s] of [[0.2, 4.9], [0.2, 5.8], [0.8, 4.6], [0.85, 6.0], [1.3, 7.47]]) disc(K, [t, Y.step, s], 0.022, 0.003, M.steel, undefined, 12);
  for (const s of [5.06, 6.8]) { K.rod([0.999, Y.step + 0.16, s], [0.99, Y.step + 0.16, s], 0.065, M.gloss, { seg: 20 }); for (let i = -2; i < 3; i++) K.box(0.985, 0.991, s + i * 0.02 - 0.005, s + i * 0.02 + 0.005, Y.step + 0.12, Y.step + 0.2, M.rubber); }
  // joints between the ceiling's panels, spreading from the post
  const cy = (t, s) => under(t, s) - 0.004; for (const [a, b] of [[[0, 9.08], [-1.62, 6.6]], [[0, 9.08], [1.62, 6.6]], [[-1.62, 6.6], [1.62, 6.6]], [[-1.62, 6.6], [-1.62, 4.4]], [[-1.62, 6.6], [-2.8, 7.6]], [[1.62, 6.6], [2.8, 7.6]], [[0, 6.6], [0, 4.4]]]) bar(K, [a[0], cy(...a), a[1]], [b[0], cy(...b), b[1]], 0.012, 0.005, M.crease);
  K.box(-0.16, 0.16, 8.92, 9.24, Y.ceil - 0.02, Y.ceil, M.wood);
  // chart table: keyboard, mouse, engine levers, microphone on its curly lead, bent lamp, books
  slab(K, rr(-1.02, -0.6, 8.6, 8.72, 0.015), 1.6, 1.618, M.black, 0.004); for (let i = 0; i < 4; i++) K.box(-1.005, -0.615, 8.613 + i * 0.026, 8.633 + i * 0.026, 1.618, 1.621, M.rubber); K.rbox(-0.55, -0.49, 8.6, 8.7, 1.6, 1.63, M.black, 0.012);
  for (const t of [-1.42, -1.28]) disc(K, [t, 1.67, 8.52], 0.045, 0.02, M.steel, [t < -1.35 ? -1 : 1, 0, 0], 14); K.rbox(-1.42, -1.28, 8.45, 8.58, 1.6, 1.7, M.winch, 0.025); tube(K, [[-1.43, 1.67, 8.52], [-1.44, 1.8, 8.5], [-1.26, 1.8, 8.5], [-1.27, 1.67, 8.52]], 0.013, M.steel, { seg: 7, bend: 0.04 });
  const w = -1.665; K.rbox(w - 0.02, w + 0.02, 8.24, 8.29, 1.76, 1.85, M.black, 0.01);
  for (let i = 0; i < 16; i++) ring(K, [w + 0.012 + 0.015 * Math.sin(i * 0.4), 1.75 - i * 0.0085, 8.265 + 0.0015 * i], 0.011, 0.003, M.black, [0, 1, 0.1], 7, 3);
  tube(K, [[w, 1.98, 8.6], [w + 0.08, 1.97, 8.62], [w + 0.18, 2.1, 8.62], [w + 0.3, 2.16, 8.6]], 0.008, M.black, { seg: 6, bend: 0.08 }); K.rod([w + 0.29, 2.157, 8.602], [w + 0.37, 2.172, 8.59], 0.014, M.steel, { seg: 9 });
  for (let i = 0; i < 3; i++) K.box(-0.4 + i * 0.002, -0.17 - i * 0.01, 8.58 + i * 0.004, 8.7, 1.6 + i * 0.025, 1.623 + i * 0.025, [M.book1, M.paper, M.book2][i]);
  // bunk: a plant on the shelf by its window, lit from the lid
  herbs(K, M, [-2.78, 1.74, 9.32], 0.7, M.ceramic, 40, 5);
}

/** The continents, crudely, [across, up] in metres from the middle of the map. */
const LAND = [
  [[-0.349, 0.126], [-0.328, 0.151], [-0.265, 0.149], [-0.201, 0.154], [-0.174, 0.143], [-0.197, 0.117], [-0.169, 0.097], [-0.163, 0.126], [-0.136, 0.117], [-0.119, 0.097], [-0.140, 0.077], [-0.159, 0.057], [-0.172, 0.037], [-0.169, 0.020], [-0.178, 0.034], [-0.205, 0.026], [-0.205, 0.006], [-0.186, 0.009], [-0.178, -0.020], [-0.167, -0.026], [-0.195, -0.009], [-0.222, 0.006], [-0.239, 0.034], [-0.260, 0.057], [-0.263, 0.086], [-0.286, 0.114], [-0.318, 0.120]],
  [[-0.163, -0.029], [-0.131, -0.023], [-0.106, -0.049], [-0.074, -0.069], [-0.085, -0.109], [-0.102, -0.129], [-0.121, -0.157], [-0.138, -0.171], [-0.146, -0.206], [-0.159, -0.194], [-0.150, -0.109], [-0.172, -0.066]],
  [[-0.036, -0.009], [-0.021, 0.034], [-0.013, 0.049], [0.021, 0.054], [0.042, 0.040], [0.068, 0.037], [0.091, -0.017], [0.108, -0.017], [0.085, -0.063], [0.085, -0.097], [0.070, -0.129], [0.055, -0.149], [0.038, -0.149], [0.025, -0.100], [0.019, -0.046], [-0.015, -0.037]],
  [[-0.019, 0.054], [-0.019, 0.071], [-0.002, 0.074], [-0.008, 0.086], [0.017, 0.106], [0.013, 0.120], [0.038, 0.146], [0.059, 0.151], [0.089, 0.137], [0.144, 0.146], [0.169, 0.157], [0.222, 0.169], [0.296, 0.154], [0.377, 0.143], [0.343, 0.120], [0.330, 0.097], [0.296, 0.103], [0.271, 0.069], [0.269, 0.051], [0.254, 0.057], [0.256, 0.029], [0.229, 0.006], [0.229, -0.020], [0.212, -0.014], [0.218, -0.046], [0.208, -0.023], [0.195, 0.011], [0.169, -0.011], [0.163, -0.029], [0.152, 0.006], [0.127, 0.020], [0.121, 0.000], [0.095, -0.014], [0.074, 0.031], [0.076, 0.051], [0.057, 0.054], [0.049, 0.054], [0.038, 0.066], [0.028, 0.057], [0.017, 0.074], [0.000, 0.057]],
  [[0.241, -0.114], [0.275, -0.086], [0.288, -0.094], [0.301, -0.083], [0.324, -0.129], [0.313, -0.160], [0.292, -0.149], [0.273, -0.143], [0.244, -0.149]],
  [[-0.116, 0.120], [-0.093, 0.120], [-0.047, 0.149], [-0.042, 0.180], [-0.095, 0.183], [-0.144, 0.166], [-0.112, 0.149]],
];

function owner(K, M) {
  // map of the world on the slanting wall outboard, white land with a dark edge on bare wood; drawers and dried flowers under it
  const y0 = 0.3, top = Y.house - 0.05, at = (d) => (s, h) => [3.3 - (0.4 * (h - y0)) / (top - y0) - d, h, s], c = [3.93, 1.52], put = (l, k = 1) => { const m = l.reduce((a, p) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]); return l.map(([a, b]) => [c[0] - (m[0] + (a - m[0]) * k) * 0.86, c[1] + (m[1] + (b - m[1]) * k) * 1.35]); };
  panel(K, [[3.6, 1.14], [4.27, 1.14], [4.27, 1.96], [3.6, 1.96]], [], at(0.012), M.wood, [-1, 0, 0]); for (const l of LAND) { panel(K, put(l, 1.07), [], at(0.016), M.rubber, [-1, 0, 0]); panel(K, put(l), [], at(0.022), M.gloss, [-1, 0, 0]); }
  const r = rng(12); lathe(K, [3.0, 1.04, 4.0], [[0, 0], [0.045, 0], [0.055, 0.06], [0.05, 0.13], [0.022, 0.18], [0.026, 0.2]], M.ceramic, 14); for (let i = 0; i < 46; i++) { const a = r() * 6.283, e = 0.13 * r(), p = [3.0 + Math.min(0.03, e * Math.cos(a)), 1.34 + 0.16 * r(), 4.0 + e * Math.sin(a)]; if (i % 2) K.rod([3.0, 1.23, 4.0], p, 0.0022, M.wicker, { seg: 3 }); K.quad([[p[0], p[1] - 0.02, p[2]], [p[0] - 0.02, p[1], p[2]], [p[0], p[1] + 0.024, p[2]], [p[0], p[1], p[2] + 0.02]], i % 3 ? M.sand : M.paper); }
  for (let i = 0; i < 12; i++) lathe(K, [2.98 + 0.07 * Math.cos(i * 0.52), 1.04, 4.0 + 0.1 * Math.sin(i * 0.52)], [[0, 0], [0.016, 0.004], [0.007, 0.018], [0, 0.022]], M.paper, 6);
  // see-through chair in place of a stool
  chair(K, { ...M, gloss: M.showerGlass }, [2.52, y0, 3.86], 90, 0.45);
  // shelves on the bathroom bulkhead above the landing, one of them slanting, with books, a plant and a stone
  const s = 6.19, W = M.limed, sh = (a, b, h) => K.box(a, b, s - 0.2, s, h, h + 0.018, W); sh(1.86, 2.9, 1.34); sh(1.95, 2.85, 1.62); sh(2.0, 2.8, 1.88); K.quad([[2.32, 1.36, s - 0.19], [2.32, 1.36, s], [2.42, 1.62, s], [2.42, 1.62, s - 0.19]], W); K.quad([[2.55, 1.64, s - 0.19], [2.55, 1.64, s], [2.47, 1.88, s], [2.47, 1.88, s - 0.19]], W);
  let t = 2.6; for (let i = 0; i < 8; i++) { const w = 0.016 + 0.016 * r(), h = 0.15 + 0.05 * r(); K.box(t, t + w, s - 0.16, s - 0.02, 1.638, 1.638 + h, [M.book1, M.book2, M.paper, M.black, M.book3, M.gloss][i % 6]); t += w + 0.002; } t = 2.45; for (let i = 0; i < 7; i++) { const w = 0.018 + 0.014 * r(), h = 0.16 + 0.06 * r(); K.box(t, t + w, s - 0.17, s - 0.02, 1.358, 1.358 + h, [M.paper, M.book3, M.black, M.book1, M.gloss][i % 5]); t += w + 0.002; }
  herbs(K, M, [2.06, 1.358, s - 0.1], 0.75, M.terracotta, 40, 9); lathe(K, [2.25, 1.638, s - 0.1], [[0, 0], [0.04, 0.01], [0.05, 0.035], [0.03, 0.06], [0, 0.065]], M.taupe, 9); bottle(K, [2.12, 1.638, s - 0.1], M.glassDark, 0.16, 0.022);
  // quilted head of the bed against the leaning wall, reading lamps on it
  const hx = (h) => { const [p, q, v] = STBD, u = h < q[1] ? p[0] + ((q[0] - p[0]) * (h - p[1])) / (q[1] - p[1]) : q[0] + ((v[0] - q[0]) * (h - q[1])) / (v[1] - q[1]); return u + 0.05; }, hs = [1.0, 1.35, 1.72], S = [ROOM + 0.06, 5.66];
  K.band(hs.map((h) => [hx(h) + 0.045, h, S[0]]), hs.map((h) => [hx(h) + 0.045, h, S[1]]), M.cushionLight, { face: [1, -0.2, 0] }); K.quad([[hx(1.72), 1.72, S[0]], [hx(1.72), 1.72, S[1]], [hx(1.72) + 0.045, 1.72, S[1]], [hx(1.72) + 0.045, 1.72, S[0]]], M.cushionLight, { face: [0, 1, 0] });
  for (const h of [1.2, 1.46]) K.rod([hx(h) + 0.046, h, S[0]], [hx(h) + 0.046, h, S[1]], 0.003, M.crease, { seg: 4 }); for (let i = 1; i < 6; i++) { const q = S[0] + ((S[1] - S[0]) * i) / 6; K.pipe(hs.map((h) => [hx(h) + 0.046, h, q]), 0.003, M.crease, { seg: 4 }); }
  for (const [q, d] of [[4.5, 0.2], [5.52, -0.2]]) { const h = 1.6, u = hx(h) + 0.045; disc(K, [u, h, q], 0.022, 0.012, M.steel, [1, 0, 0], 12); tube(K, [[u, h, q], [u + 0.08, h - 0.02, q], [u + 0.17, h + 0.12, q + d * 0.5], [u + 0.24, h + 0.08, q + d]], 0.006, M.steel, { seg: 6, bend: 0.06 }); K.rod([u + 0.225, h + 0.095, q + d * 0.9], [u + 0.29, h + 0.04, q + d * 1.25], 0.016, M.steel, { seg: 9 }); }
}

/** Locker door cut flush into a wooden wall: a rounded seam and a steel button. at(a, y) lies in the wall. */
function flush(K, M, a0, a1, y0, y1, at, face) { tube(K, roundPoly([[a0, y0], [a1, y0], [a1, y1], [a0, y1]], 0.05).map((p) => at(...p)), 0.003, M.gap, { closed: true, seg: 3 }); const p = at(a1 - 0.05, (y0 + y1) / 2); K.rod(p, p.map((v, i) => v + face[i] * 0.012), 0.013, M.steel, { seg: 10 }); }

function guests(K, M) {
  for (const [a, b] of [[4.5, 5.02], [5.08, 5.6], [5.66, 6.18]]) flush(K, M, a, b, 0.92, 1.42, (s, h) => [-2.795, h, s], [-1, 0, 0]);       // port cabin, under the galley's cupboards
  for (const [a, b] of [[10.3, 10.9], [10.96, 11.5]]) flush(K, M, a, b, 0.86, 1.2, (s, h) => [1.65 + (0.27 * (s - 9.55)) / 2.75 + 0.056, h, s], [1, 0, 0]);
  // breakfast on the bed in the port cabin
  const t = -3.0, s = 5.1, h = 0.37; lathe(K, [t, h, s], [[0, 0], [0.19, 0], [0.2, 0.025], [0.19, 0.025], [0.185, 0.012], [0, 0.012]], M.wood, 26); lathe(K, [t + 0.08, h + 0.012, s + 0.05], [[0, 0.005], [0.03, 0], [0.036, 0.08], [0.032, 0.08], [0.028, 0.06], [0, 0.06]], M.black, 14);
  lathe(K, [t + 0.06, h + 0.012, s - 0.07], [[0, 0], [0.025, 0.008], [0.033, 0.03], [0.02, 0.058], [0, 0.055]], M.navRed, 10); lathe(K, [t - 0.01, h + 0.012, s - 0.1], [[0, 0], [0.025, 0.01], [0.03, 0.03], [0.02, 0.052], [0, 0.056]], M.orange, 10); K.box(t - 0.13, t - 0.01, s - 0.02, s + 0.1, h + 0.012, h + 0.03, M.book3); K.rbox(t - 0.12, t - 0.02, s, s + 0.06, h + 0.03, h + 0.07, M.peach, 0.02);
}

/** Engine room behind the slatted door to port: diesel under a workbench, inverters above it, air ducts, fire bottle. */
function engineRoom(K, M) {
  const y0 = 0.3, sB = ROOM - 0.04, T = -1;                                                             // T: port side
  K.box(T * 2.32, T * 3.2, 3.82, sB, y0 + 0.86, y0 + 0.9, M.wood); K.box(T * 2.32, T * 3.2, 3.8, 3.82, y0 + 0.8, y0 + 0.9, M.wood);
  // engine: block, belt cover, badge, filter, pipes
  K.rbox(-3.02, -2.55, 3.9, 4.22, y0 + 0.06, y0 + 0.62, M.iron, 0.04); const cv = roundPoly([[-3.0, y0 + 0.2], [-2.86, y0 + 0.08], [-2.7, y0 + 0.08], [-2.57, y0 + 0.24], [-2.6, y0 + 0.5], [-2.74, y0 + 0.62], [-2.92, y0 + 0.56]], 0.05); K.sheet(3.86, cv, M.winch); K.band([...cv, cv[0]].map(([t, h]) => [t, h, 3.86]), [...cv, cv[0]].map(([t, h]) => [t, h, 3.9]), M.rubber);
  disc(K, [-2.78, y0 + 0.44, 3.86], 0.045, 0.006, M.navRed, [0, 0, 1], 18); disc(K, [-2.78, y0 + 0.22, 3.86], 0.05, 0.01, M.iron, [0, 0, 1], 16); lathe(K, [-2.98, y0 + 0.42, 3.92], [[0, 0], [0.035, 0], [0.035, 0.12], [0, 0.13]], M.gloss, 12);
  for (const [a, m] of [[[[-2.6, y0 + 0.55, 3.98], [-2.45, y0 + 0.55, 3.9], [-2.4, y0 + 0.2, 3.86], [-2.4, y0 + 0.05, 4.1]], M.rubber], [[[-2.62, y0 + 0.4, 3.9], [-2.5, y0 + 0.35, 3.84], [-2.46, y0 + 0.04, 3.84]], M.ropeGrey], [[[-3.0, y0 + 0.3, 3.95], [-3.12, y0 + 0.4, 3.9], [-3.14, y0 + 0.8, 3.9]], M.black]]) tube(K, a, 0.022, m, { seg: 7, bend: 0.08 });
  for (const t of [-3.0, -2.6]) K.box(t - 0.05, t + 0.05, 3.88, 4.24, y0, y0 + 0.07, M.white);
  // inverters, distribution box, breaker labels
  for (const t of [-2.78, -2.52]) { K.rbox(t - 0.115, t + 0.115, sB - 0.12, sB - 0.02, 1.34, 1.72, M.blue, 0.015); K.box(t - 0.05, t + 0.05, sB - 0.124, sB - 0.12, 1.4, 1.44, M.black); disc(K, [t, 1.6, sB - 0.121], 0.012, 0.003, M.glow, [0, 0, 1], 8); }
  K.rbox(-3.05, -2.94, sB - 0.12, sB - 0.02, 1.4, 1.64, M.gloss, 0.012); K.pic(M.keys, [-2.995, 1.52, sB - 0.122], [0, 0, 1], 0.05, 0.09);
  // white corrugated ducts, exhaust hose, fire bottle with its red pipe
  const duct = (a, r, m) => { tube(K, a, r, m, { seg: 9, bend: 0.12 }); for (let i = 0; i + 1 < a.length; i++) { const p = a[i], q = a[i + 1], L = Math.hypot(...p.map((v, k) => q[k] - v)), n = Math.floor(L / 0.05); for (let k = 2; k < n - 1; k++) { const f = k / n; ring(K, p.map((v, j) => v + (q[j] - v) * f), r, 0.005, m, [q[0] - p[0], q[1] - p[1], -(q[2] - p[2])], 9, 3); } } };
  duct([[-3.02, 1.72, 4.1], [-2.98, 1.92, 4.06], [-2.6, 1.95, 4.06], [-2.42, 1.84, 4.27]], 0.05, M.ropeGrey); duct([[-2.38, 2.15, 3.96], [-2.38, 1.5, 3.96], [-2.42, 1.18, 3.98]], 0.032, M.rubber);
  lathe(K, [-2.44, 1.2 - 0.62, 3.66], [[0, 0], [0.075, 0.01], [0.08, 0.05], [0.08, 0.62], [0.05, 0.7], [0.025, 0.72], [0.025, 0.76], [0, 0.76]], M.navRed, 18); lathe(K, [-2.44, 1.34, 3.66], [[0.022, 0], [0.03, 0.02], [0.02, 0.05], [0, 0.05]], M.bronze || M.steel, 10); ring(K, [-2.44, 1.0, 3.66], 0.083, 0.012, M.gloss, [0, 1, 0], 18, 6);
  tube(K, [[-2.44, 1.38, 3.66], [-2.44, 1.98, 3.66], [-2.8, 2.02, 3.8]], 0.011, M.navRed, { seg: 6, bend: 0.05 }); lathe(K, [-2.8, 2.03, 3.8], [[0.012, 0], [0.04, -0.07]].reverse(), M.black, 12);
  // toolboxes and what lies on the bench; wooden steps inside the door
  K.rbox(-2.72, -2.42, 3.92, 4.08, 1.2, 1.33, M.black, 0.015); K.box(-2.73, -2.41, 3.91, 4.09, 1.31, 1.35, M.yellow); K.rbox(-3.12, -2.86, 3.9, 4.08, 1.2, 1.3, M.cloth, 0.015); tube(K, [[-3.06, 1.3, 3.99], [-3.05, 1.345, 3.99], [-2.93, 1.345, 3.99], [-2.92, 1.3, 3.99]], 0.008, M.black, { seg: 5 });
  for (const [a, h] of [[3.36, 0.46]]) slab(K, rr(-3.26, -2.9, a, a + 0.2, 0.05), h - 0.03, h, M.wood, 0.01);
  roundLight(K, M, -2.75, 3.75, Y.house - 0.054, 0.045);
}

export function buildLiving(K, M, end) { galley(K, M, end); saloon(K, M); owner(K, M); guests(K, M); engineRoom(K, M); }
