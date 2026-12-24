// Saloon: galley island, ovens along the port side, the bunk behind its six-sided opening, chart table, sofas to starboard.

import * as THREE from 'three';
import { panel } from '../cruisingcat50/util.js';
import { Y, ROOM, HEX, topY, topT } from './lines.js';
import { chair, under } from './deck.js';
import { tube, bar, slab, rr, block, fronts, oven, cushionCut, lathe, disc, roundLight, bottle } from '../cruisingcat51/fittings.js';
import { pillow } from '../cruisingcat51/soft.js';
import { rng } from '../../materials.js';

const y = Y.sole;
/** Side walls of the saloon, |t|: over the port cabin the cupboards, over the owner's cabin a wall that leans outboard. */
export const PORT = 2.42, PORTBACK = 2.8, STBD = [[1.7, Y.sole], [1.78, 1.35], [2.12, 2.19]];
/** Stairs down into the hulls, s. */
export const DOWN = { '-1': [7.4, 8.1], 1: [7.55, 8.2] };

export function buildSaloon(K, M) {
  const [p0, p1] = DOWN[-1], [q0, q1] = DOWN[1];
  // sole: grey carpet, with the window down to the water, and the wooden step along the sofas
  K.prism([[-PORT - 0.4, ROOM], [1.72, ROOM], [1.72, 9.0], [-1.72, 9.0], [-1.72, p1], [-1.8, p1], [-1.8, p0], [-PORT - 0.4, p0]], y - 0.05, y, M.carpet, { walk: true, holes: [HEX] });
  const hx = [...HEX, HEX[0]], c = [-0.15, 7.6], inn = hx.map(([t, s]) => [c[0] + (t - c[0]) * 0.46, c[1] + (s - c[1]) * 0.46]);
  K.band(hx.map(([t, s]) => [t, y, s]), hx.map(([t, s]) => [t, Y.under, s]), M.gel2);
  K.prism(HEX.map(([t, s]) => [c[0] + (t - c[0]) * 0.995, c[1] + (s - c[1]) * 0.995]), y - 0.03, y - 0.015, M.glass, { walk: true });
  tube(K, HEX.map(([t, s]) => [t, y - 0.005, s]), 0.028, M.winch, { closed: true, seg: 6 }); tube(K, inn.slice(0, 6).map(([t, s]) => [t, y - 0.012, s]), 0.02, M.winch, { closed: true, seg: 4 });
  for (let i = 0; i < 6; i++) K.rod([inn[i][0], y - 0.012, inn[i][1]], [HEX[i][0], y - 0.012, HEX[i][1]], 0.02, M.winch, { seg: 4 });
  K.prism([[0.0, ROOM], [1.72, ROOM], [1.72, 7.5], [0.95, 7.5], [0.38, 6.4], [0.0, 6.4]], y, Y.step, M.deck, { walk: true });

  galley(K, M, p0);
  bunk(K, M, p1);
  chart(K, M);

  // --- starboard: two sofas on grey bases, a wooden end panel between them, sloping white backs
  for (const [a, b] of [[4.38, 5.74], [6.18, 7.44]]) {
    K.box(1.0, 1.72, a, b, Y.step, Y.step + 0.3, M.carpet);
    cushionCut(K, [[0.96, a + 0.01], [1.7, a + 0.01], [1.7, b - 0.01], [0.96, b - 0.01]], Y.step + 0.3, Y.step + 0.44, M.sofa, null, 0.035);
    K.quad([[1.705, 1.44, a], [1.705, 1.44, b], [1.9, 1.86, b], [1.9, 1.86, a]], M.sofa, { face: [-1, 0.4, 0] }); K.quad([[1.705, 1.44, a], [1.9, 1.86, a], [1.985, 1.86, a], [1.815, 1.44, a]], M.sofa); K.quad([[1.705, 1.44, b], [1.9, 1.86, b], [1.985, 1.86, b], [1.815, 1.44, b]], M.sofa);
    K.quad([[1.9, 1.86, a], [1.9, 1.86, b], [2.0, 1.86, b], [2.0, 1.86, a]], M.sofa, { face: [0, 1, 0] });
  }
  for (const [p, q] of [[[1.7, Y.step], [1.755, 1.35]], [[1.755, 1.35], [2.095, 2.2]]]) K.quad([[p[0], p[1], 5.76], [p[0], p[1], 6.16], [q[0], q[1], 6.16], [q[0], q[1], 5.76]], M.wood, { face: [-1, 0.2, 0] }); K.box(0.98, 1.74, 5.74, 6.18, Y.step, Y.step + 0.33, M.wood, { walk: true });
  K.band([ROOM, 7.52].map((s) => [STBD[0][0], y, s]), [ROOM, 7.52].map((s) => [STBD[1][0], STBD[1][1], s]), M.white, { face: [-1, 0, 0] });
  K.band([ROOM, 7.52].map((s) => [STBD[1][0], STBD[1][1], s]), [ROOM, 7.52].map((s) => [STBD[2][0], STBD[2][1], s]), M.white, { face: [-1, 0.3, 0] });
  K.quad([[2.12, 2.19, ROOM], [2.93, 2.215, ROOM], [2.93, 2.215, 7.52], [2.12, 2.19, 7.52]], M.white, { face: [0, 1, 0] });
  pillow(K, M.yellow, 1.44, Y.step + 0.44, 4.75, 270, 0.45); pillow(K, M.ochre, 1.4, Y.step + 0.44, 5.2, 262, 0.42); pillow(K, M.orange, 1.42, Y.step + 0.44, 6.6, 275, 0.44); pillow(K, M.diamonds, 1.42, Y.step + 0.44, 7.1, 265, 0.42);
  // stairwell: low wall with a rail round it
  K.box(1.72, 1.78, q0 - 0.03, q0 + 0.02, y, 1.7, M.white);
  tube(K, [[1.74, 1.72, q1 + 0.02], [1.74, 2.0, q1 + 0.02], [2.7, 2.0, q1 + 0.02], [2.7, 1.72, q1 + 0.02]], 0.014, M.steel, { bend: 0.06 });
  // plant box and the plant, forward of the stairs
  K.box(1.0, 1.95, 8.24, 8.94, y, y + 0.42, M.wood, { walk: true }); plant(K, M, [1.55, y + 0.42, 8.55]);
  K.quad([[1.95, y, 8.22], [1.95, y, 9.0], [1.95, topY(9) - 0.03, 9.0], [1.95, topY(8.22), 8.22]], M.white, { face: [-1, 0, 0] });

  // --- forward: bench across under the front windows, with a shelf behind it
  K.box(-1.62, 1.62, 8.96, 9.52, y, y + 0.36, M.carpet); for (const [a, b] of [[-1.6, 0.0], [0.02, 1.6]]) cushionCut(K, [[a, 8.95], [b, 8.95], [b, 9.5], [a, 9.5]], y + 0.36, y + 0.48, M.sofa, null, 0.03);
  K.prism([[-1.62, 9.52], [-1.44, 9.6], [-1.15, 9.8], [1.15, 9.8], [1.44, 9.6], [1.62, 9.52]], Y.fore - 0.02, Y.fore + 0.03, M.wood); K.quad([[-1.62, y, 9.525], [1.62, y, 9.525], [1.62, Y.fore, 9.525], [-1.62, Y.fore, 9.525]], M.white, { face: [0, 0, 1] });
  // sides either side of the bench, up to the foot of the slanting glass
  for (const sd of [-1, 1]) K.quad([[sd * 1.63, y, 8.94], [sd * 1.63, y, 9.55], [sd * 1.63, topY(9.55), 9.55], [sd * 1.63, topY(8.94), 8.94]], M.white, { face: [-sd, 0, 0] });
  K.quad([[1.63, topY(9) - 0.02, 8.94], [2.35, topY(9) - 0.02, 8.94], [1.63, topY(9.5) - 0.02, 9.52], [1.63, topY(9.5) - 0.02, 9.52]], M.white, { face: [0, 1, 0] });

  // --- ceiling: light strips let into the joints between its panels, and downlights
  const cy = (s) => under(0, s) - 0.006;
  for (const [a, b] of [[[-1.6, 4.5], [-1.6, 8.0]], [[1.6, 4.5], [1.6, 8.0]], [[-1.6, 8.0], [0, 9.3]], [[1.6, 8.0], [0, 9.3]]]) bar(K, [a[0], cy(5), a[1]], [b[0], cy(5), b[1]], 0.022, 0.006, M.lamp);
  for (const [t, s] of [[-0.6, 5.2], [0.6, 5.2], [0.6, 6.8], [-0.6, 7.4], [0.6, 8.2]]) roundLight(K, M, t, s, Y.ceil, 0.032);
  // post under the mast
  K.rod([0, y + 0.48, 9.08], [0, Y.ceil, 9.08], 0.05, M.white, { seg: 14 });
}

function galley(K, M, end) {
  // island: wooden base, white top with a sink of two bowls and an induction hob; bar stools on the inboard side
  K.box(-1.68, -0.95, 4.42, 6.45, y, 1.71, M.wood); slab(K, rr(-1.8, -0.78, 4.36, 6.76, [0.02, 0.02, 0.12, 0.12]), 1.71, 1.76, M.counter, 0.012);
  fronts(K, M, 't', -1.685, -1, [0, 1, 2, 3].map((i) => [4.46 + i * 0.5, 4.94 + i * 0.5, y + 0.08, 1.68, M.gloss]));
  for (const [a, b] of [[4.5, 4.78], [4.84, 5.16]]) { K.box(-1.66, -1.3, a, b, 1.76, 1.763, M.steel); K.box(-1.635, -1.325, a + 0.025, b - 0.025, 1.763, 1.765, M.appliance); }
  K.box(-1.62, -1.1, 5.72, 6.3, 1.76, 1.766, M.appliance); for (const [t, s] of [[-1.49, 5.86], [-1.23, 5.86], [-1.49, 6.15], [-1.23, 6.15]]) disc(K, [t, 1.766, s], 0.085, 0.0008, M.ovenGlass, undefined, 20);
  lathe(K, [-1.0, 1.76, 5.45], [[0, 0.004], [0.13, 0.01], [0.19, 0.08], [0.185, 0.08], [0.12, 0.02]], M.ceramic, 18); for (const [t, s, m] of [[-1.03, 5.42, M.orange], [-0.96, 5.5, M.yellow], [-1.0, 5.36, M.leaf]]) lathe(K, [t, 1.775, s], [[0, 0], [0.03, 0.012], [0.04, 0.04], [0.03, 0.068], [0, 0.08]], m, 10);
  bottle(K, [-1.55, 1.76, 5.4], M.glassDark); chair(K, M, [-0.5, y, 5.2], 270, 0.62); chair(K, M, [-0.5, y, 5.95], 266, 0.62);
  // extractor hung from the ceiling in a wooden trunk
  K.box(-1.56, -1.16, 5.88, 6.14, 2.62, Y.ceil, M.wood);
  // port side: tall white cupboards with two ovens and an open wooden niche, a row of lockers above
  const W = M.gloss, f = -PORT, lo = y + 0.09, mid = 1.83, hi = 2.19;
  K.quad([[f + 0.03, y, ROOM], [f + 0.03, y, end], [f + 0.03, lo, end], [f + 0.03, lo, ROOM]], M.black, { face: [1, 0, 0] });
  { const w = (end - 0.06 - ROOM) / 5, a1 = ROOM + 0.03 + w; K.quad([[f, lo, ROOM], [f, lo, end], [f, 1.38, end], [f, 1.38, ROOM]], M.gap, { face: [1, 0, 0] }); for (const [p, q, u, v] of [[ROOM, a1, 1.38, 2.21], [a1 + w, end, 1.38, 2.21], [a1, a1 + w, 1.83, 2.21]]) K.quad([[f, u, p], [f, u, q], [f, v, q], [f, v, p]], M.gap, { face: [1, 0, 0] }); }
  const n = 5, w = (end - 0.03 - ROOM - 0.03) / n, a = (i) => ROOM + 0.03 + i * w;
  const low = []; for (let i = 0; i < n; i++) { if (i === 2 || i === 3) low.push([a(i), a(i + 1), lo, 1.22, W]); else if (i === 1) low.push([a(i), a(i + 1), lo, 1.38, W]); else low.push([a(i), a(i + 1), lo, mid, W]); low.push([a(i), a(i + 1), mid, hi, W]); }
  fronts(K, M, 't', f, 1, low, { bare: true });
  for (const i of [2, 3]) oven(K, M, f, 1, a(i) + 0.01, a(i + 1) - 0.01, 1.23, mid - 0.01);
  { const s0 = a(1), s1 = a(2), b = f - 0.3; K.faces(b, f + 0.012, s0, s1, 1.38, mid, M.wood, []); K.quad([[b, 1.39, s0], [b, 1.39, s1], [b, mid, s1], [b, mid, s0]], M.wood, { face: [1, 0, 0] }); K.box(f + 0.004, f + 0.02, s0 + 0.01, s1 - 0.01, 1.38, 1.4, M.wood);
    K.quad([[b, 1.395, s0], [f, 1.395, s0], [f, 1.395, s1], [b, 1.395, s1]], M.wood, { face: [0, 1, 0] }); K.quad([[b, mid - 0.004, s0], [f, mid - 0.004, s0], [f, mid - 0.004, s1], [b, mid - 0.004, s1]], M.wood, { face: [0, -1, 0] }); for (const [q, d] of [[s0 + 0.004, -1], [s1 - 0.004, 1]]) K.quad([[b, 1.39, q], [f + 0.012, 1.39, q], [f + 0.012, mid, q], [b, mid, q]], M.wood, { face: [0, 0, d] }); }
  K.quad([[f, 2.21, ROOM], [-2.93, 2.21, ROOM], [-2.93, 2.21, end], [f, 2.21, end]], M.white, { face: [0, 1, 0] });
  K.quad([[f, y, end], [-PORTBACK, y, end], [-PORTBACK, 2.21, end], [f, 2.21, end]], M.white, { face: [0, 0, -1] });
}

/** Six-sided wooden frame round an opening, corners [across, y] in a plane given by at(a, y, d). */
export function hexFrame(K, M, pts, at, w = 0.07, d = 0.07) { pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; bar(K, at(...p), at(...q), d, w, M.wood, 0.012); }); }

/** The bunk ("hut") above the port head: a white front leaning over the stairs, its opening framed in wood. */
function bunk(K, M, s0) {
  const s1 = 10.02, tO = -2.88, tI = -1.72, yB = 1.2, top = 2.24, front = [[tI, y], [tI, top], [tO, top], [tO, y]], hole = [[-1.98, 1.24], [-1.8, 1.62], [-2.0, 2.06], [-2.52, 2.06], [-2.78, 1.62], [-2.58, 1.24]];
  K.sheet(s0, front, M.white, { holes: [hole] }); hexFrame(K, M, hole, (t, h) => [t, h, s0 - 0.01], 0.075, 0.09);
  const ss = [s0, 8.3, 9.0, 9.55, s1], ceil = (s) => Math.min(top, topY(s) - 0.03), tIn = (s) => (s < 9.55 ? tI : -1.75), tOut = (s) => -Math.min(2.88, topT(s) - 0.07);
  K.band(ss.map((s) => [tIn(s), yB, s]), ss.map((s) => [tIn(s), ceil(s), s]), M.wood, { face: [-1, 0, 0] }); K.band(ss.map((s) => [tOut(s), yB, s]), ss.map((s) => [tOut(s), ceil(s), s]), M.wood, { face: [1, 0, 0] });
  K.band(ss.map((s) => [tOut(s), ceil(s), s]), ss.map((s) => [tIn(s), ceil(s), s]), M.wood, { face: [0, -1, 0] });
  K.quad([[tOut(s1), yB, s1], [tIn(s1), yB, s1], [tIn(s1), ceil(s1), s1], [tOut(s1), ceil(s1), s1]], M.wood, { face: [0, 0, 1] });
  K.quad([[tO, yB - 0.02, s0], [tI, yB - 0.02, s0], [tI, yB - 0.02, s1], [tO, yB - 0.02, s1]], M.wood, { face: [0, 1, 0] });
  slab(K, [[tO + 0.03, s0 + 0.04], [tI - 0.03, s0 + 0.04], [-1.79, s1 - 0.03], [tO + 0.03, s1 - 0.03]], yB, yB + 0.12, M.sofa, 0.03, { walk: true });
  pillow(K, M.orange, -2.1, yB + 0.12, 8.4, 200, 0.42); pillow(K, M.linen, -2.4, yB + 0.12, 8.36, 180, 0.4); pillow(K, M.orange, -2.62, yB + 0.12, 8.6, 130, 0.4);
  K.box(tO + 0.01, tO + 0.16, 8.9, 9.6, 1.72, 1.74, M.wood); K.box(tO + 0.03, tO + 0.05, 9.0, 9.14, 1.74, 1.9, M.appliance);
  // its side and lid as seen from the chart table
  K.quad([[tI + 0.002, y, s0], [tI + 0.002, y, 8.95], [tI + 0.002, top, 8.95], [tI + 0.002, top, s0]], M.white, { face: [1, 0, 0] });
  const lid = [[tI, s0], [tO, s0], [tO, 8.3], [-2.19, 8.9], [tI, 8.95]]; K.prism(lid, top - 0.01, top, M.white); K.band(lid.slice(2).map(([t, s]) => [t, topY(s) - 0.04, s]), lid.slice(2).map(([t, s]) => [t, top, s]), M.white);
  roundLight(K, M, -2.3, 8.9, ceil(8.9) - 0.002, 0.03);
}

/** Chart table with two screens, the instrument panel beside it, and the white chair hung from the ceiling. */
function chart(K, M) {
  slab(K, [[-1.7, 8.14], [-1.35, 8.14], [-0.98, 8.62], [-0.1, 8.7], [-0.1, 8.94], [-1.7, 8.94]], 1.55, 1.6, M.counter, 0.01);
  K.quad([[-1.7, y, 8.93], [-0.12, y, 8.93], [-0.12, 1.55, 8.93], [-1.7, 1.55, 8.93]], M.carpet, { face: [0, 0, 1] }); K.box(-0.16, -0.1, 8.72, 8.94, y, 1.55, M.white);
  for (const [t, h, m] of [[-1.08, -8, 'chart'], [-0.45, 6, 'data']]) {                              // monitors
    const a = (h * Math.PI) / 180, q = (x, u) => [t + x * Math.cos(a), 1.7 + u, 8.84 - x * Math.sin(a) - 0.016], cs = [q(-0.27, 0.02), q(0.27, 0.02), q(0.27, 0.33), q(-0.27, 0.33)];
    block(K, [t, 1.69, 8.86], 0.58, 0.35, 0.03, M.black, { heading: h }); K.pic(M.chart, [(cs[0][0] + cs[1][0]) / 2, 1.875, 8.838], [Math.sin(a) * -1, 0, Math.cos(a)], 0.54, 0.31); K.screen(m, cs, [-Math.sin(a), 0, Math.cos(a)]);
    K.box(t - 0.02, t + 0.02, 8.86, 8.89, 1.6, 1.72, M.black); K.box(t - 0.1, t + 0.1, 8.8, 8.92, 1.6, 1.61, M.black);
  }
  // panel with the instruments, a wooden plate on the slanting end of the bunk: display, radio beside a second one, autopilot, switches
  slabOn(K, M); const pic = (k, h, s, w, v) => K.pic(M[k], [-1.678, h, s], [1, 0, 0], w, v), scr = (k, h, s, w, v) => { pic(k === 'data' ? 'chart' : k, h, s, w, v); K.screen(k, [[-1.677, h - v / 2, s + w / 2], [-1.677, h - v / 2, s - w / 2], [-1.677, h + v / 2, s - w / 2], [-1.677, h + v / 2, s + w / 2]], [1, 0, 0]); };
  K.box(-1.69, -1.68, 8.24, 8.56, 1.995, 2.165, M.black); scr('data', 2.08, 8.4, 0.28, 0.15); pic('radio', 1.935, 8.32, 0.16, 0.08); scr('wind', 1.935, 8.5, 0.11, 0.09); scr('num', 1.8, 8.42, 0.1, 0.1); for (const s of [8.52, 8.57]) pic('keys', 1.84, s, 0.035, 0.06); pic('wallSwitch', 1.75, 8.545, 0.07, 0.05);
  // chair: mesh back and seat on a flat white arm that bends down from the ceiling beside it and under the seat
  const t = -0.75, s = 8.22, side = t + 0.33, P = [[side - 0.17, Y.ceil - 0.25, s - 0.3], [side, Y.ceil - 0.33, s - 0.3], [side, y + 0.62, s - 0.24], [side - 0.05, y + 0.3, s - 0.2], [t, y + 0.3, s - 0.02]];
  P.slice(1).forEach((q, i) => bar(K, P[i], q, 0.075, 0.045, M.gloss, 0.012)); K.rod([P[0][0], Y.ceil, s - 0.3], P[0], 0.006, M.rope, { seg: 5 }); K.box(P[0][0] - 0.03, P[0][0] + 0.03, s - 0.33, s - 0.27, Y.ceil - 0.012, Y.ceil, M.steel); K.rod([t, y + 0.3, s], [t, y + 0.42, s], 0.03, M.gloss, { seg: 10 });
  K.rbox(t - 0.24, t + 0.24, s - 0.22, s + 0.26, y + 0.42, y + 0.5, M.cushionLight, 0.035);
  const bk = (x, u) => [t + x, y + 0.54 + u, s - 0.23 - 0.1 * u - 0.05 * Math.sin(u * 4) + 0.35 * x * x], X = [-0.21, -0.1, 0, 0.1, 0.21]; for (const d of [1, -1]) K.grid([0, 0.15, 0.3, 0.45, 0.6].map((u) => X.map((x) => { const [a, b, c] = bk(x * (1 - 0.35 * Math.max(0, u - 0.35)), u); return new THREE.Vector3(a, b, -c); })), M.cushionLight, { face: [0, 0, d] });
  tube(K, [bk(-0.21, 0), bk(-0.2, 0.35), bk(-0.17, 0.6), bk(0, 0.63), bk(0.17, 0.6), bk(0.2, 0.35), bk(0.21, 0), bk(0, -0.03)], 0.016, M.gloss, { closed: true, seg: 7, bend: 0.06 });
  for (const x of [-1, 1]) tube(K, [bk(0.02 * x, -0.02), bk(0.05 * x, 0.2), bk(0.17 * x, 0.42)], 0.012, M.gloss, { seg: 6, bend: 0.08 });
  tube(K, [bk(0, 0.6), bk(0, 0.76)], 0.014, M.gloss, { seg: 6 }); block(K, [t, y + 1.24, s - 0.33], 0.29, 0.15, 0.06, M.cushionLight, { r: 0.025 });
  for (const x of [-0.27, 0.27]) { K.rbox(t + x - 0.04, t + x + 0.04, s - 0.16, s + 0.12, y + 0.67, y + 0.7, M.gloss, 0.012); K.rod([t + x * 0.8, y + 0.45, s - 0.06], [t + x, y + 0.67, s - 0.05], 0.015, M.gloss, { seg: 6 }); }
}
/** Rounded wooden plate under the instruments. */
const slabOn = (K, M) => { const o = rr(8.2, 8.62, 1.7, 2.2, 0.04); panel(K, o, [], (s, h) => [-1.685, h, s], M.wood, [1, 0, 0]); K.band([...o, o[0]].map(([s, h]) => [-1.72, h, s]), [...o, o[0]].map(([s, h]) => [-1.685, h, s]), M.wood); };

function plant(K, M, [t, h, s]) {
  lathe(K, [t, h, s], [[0.13, 0], [0.17, 0.26], [0.15, 0.26], [0.14, 0.22], [0, 0.22]], M.wicker, 14); const r = rng(6);
  for (let i = 0; i < 4; i++) tube(K, [[t + (i - 1.5) * 0.03, h + 0.2, s], [t + (r() - 0.5) * 0.12, h + 0.5, s + (r() - 0.5) * 0.12], [t + (r() - 0.5) * 0.4, h + 0.9, s + (r() - 0.5) * 0.4]], 0.012, M.wood, { r2: 0.005, seg: 5 });
  for (let i = 0; i < 230; i++) {
    const a = r() * 6.283, e = Math.acos(1 - 1.5 * r()), R = 0.24 + 0.2 * r(), p = [t + R * Math.sin(e) * Math.cos(a) * 1.1, h + 0.78 + R * Math.cos(e) * 0.95, s + R * Math.sin(e) * Math.sin(a) * 1.05], d = r() * 6.283, l = 0.055 + r() * 0.03, w = 0.022, k = (r() - 0.7) * 0.06;
    const u = [Math.cos(d) * l, k, Math.sin(d) * l], v = [-Math.sin(d) * w, 0.004, Math.cos(d) * w];
    K.quad([p.map((x, j) => x - u[j]), p.map((x, j) => x + v[j]), p.map((x, j) => x + u[j]), p.map((x, j) => x - v[j])], M.leaf);
  }
}
