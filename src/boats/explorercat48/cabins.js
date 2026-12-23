// Rooms in the hulls. Port: workshop aft (behind its slatted door), double cabin, head with shower, small cabin forward.
// Starboard: the owner's study by the after deck, bed across the hull above the bridgedeck, bathroom, passage, forward double cabin.

import * as THREE from 'three';
import { Y, WING, BAND, PANES, SIDE, sheer, foot, topT, topY, armT, lin, linIn, ROOM } from './lines.js';
import { range, uniq, panel } from '../cruisingcat50/util.js';
import { PORTBACK, STBD, DOWN, hexFrame } from './saloon.js';
import { tube, block, fronts, mixer, lathe, ring, roundLight, readingLamp } from '../cruisingcat51/fittings.js';
import { pillow, mattress } from '../cruisingcat51/soft.js';

const V = ([t, y, s]) => new THREE.Vector3(t, y, -s), S0 = Y.hull, G = 0.05;
const ENDS = [ROOM, 12.2];

/** How far inboard the ceiling runs in each hull, |t|; null where the stairs open up to the saloon. */
const inTop = { '-1': (s) => (s < 7.4 ? PORTBACK : s < 8.1 ? null : s < 10.04 ? 2.86 : armT(s) + G), 1: (s) => (s < 7.52 ? 2.15 : s < 8.22 ? null : s < 9.6 ? 1.98 : armT(s) + G) };
const slopeT = (s, y) => { const a = sheer(s) - 0.02, f = Math.max(0, Math.min(1, (y - a) / (topY(s) - a))); return foot(s) + (topT(s) - foot(s)) * f - G; };

/** Finish of the walls: whitewashed in the owner's rooms, wood in the guests', white where it gets wet. */
const FINISH = { '-1': [[8.12, 'wood'], [9.55, 'wood'], [13, 'limed']], 1: [[6.2, 'limed'], [7.52, 'wet'], [9.6, 'limed'], [13, 'wood']] };
const finish = (M, sd, s) => M[FINISH[sd].find(([e]) => s < e - 1e-4)[1]];

function shell(K, M, sd) {
  const H = K.side(sd), ss = uniq([...range(ROOM, 12.2, 0.4), 6.2, 7.4, 7.5, 7.52, 8.1, 8.12, 8.22, 9, 9.55, 9.6, 10, 10.04, BAND.s0, BAND.s1, ...SIDE.flatMap((w) => [w[0][0] - 0.02, w[2][0] + 0.02])]);
  const mats = [...new Set(FINISH[sd].map(([, m]) => m))], mid = (i) => (ss[i] + ss[i + 1]) / 2, P = (t, y, s) => V([sd * t, y, s]);
  const inBand = (i) => ss[i] > BAND.s0 - 1e-4 && ss[i + 1] < BAND.s1 + 1e-4, inSide = (i) => SIDE.some((w) => ss[i] > w[0][0] - 0.021 && ss[i + 1] < w[2][0] + 0.021);
  // outboard: up the plating, under the side deck, up the leaning side of the deckhouse
  const rows = (s) => { const d = sheer(s) - 0.05; return [[lin(s, S0), S0], [lin(s, -0.1), -0.1], [lin(s, 0.3), 0.3], [lin(s, BAND.y0), BAND.y0], [lin(s, BAND.y1), Math.min(BAND.y1, d - 0.02)], [lin(s, d), d], [slopeT(s, d), d], [slopeT(s, topY(s) - G), topY(s) - G]]; };
  const g = ss.map((s) => rows(s).map(([t, y]) => P(t, y, s)));
  for (const m of mats) {
    const own = (i) => finish(M, sd, mid(i)) === M[m];
    K.grid(g, M[m], { face: [-sd, 0, 0], only: (i, j) => own(i) && j !== 5 && !(j === 3 && inBand(i)) && !(j === 6 && inSide(i)) });
    K.grid(g, M.white, { face: [0, -1, 0], only: (i, j) => own(i) && j === 5 });
  }

  const at = (s, y) => [sd * lin(s, y), y, s]; const long = range(BAND.s0, BAND.s1, 0.4), band = [...long.map((s) => [s, BAND.y0]), ...long.slice().reverse().map((s) => [s, BAND.y1])];
  panel(K, band, PANES, at, M.wood, [-sd, 0, 0]);
  for (const w of SIDE) { const a = w[0][0] - 0.02, b = w[2][0] + 0.02, y0 = (s) => sheer(s) - 0.05; panel(K, [[a, y0(a)], [b, y0(b)], [b, topY(b) - G], ...(a < 7.5 && b > 7.5 ? [[7.5, topY(7.5) - G]] : []), [a, topY(a) - G]], [w.map(([s, y]) => [s, Math.min(y, topY(s) - G - 0.02)])], (s, y) => [sd * slopeT(s, y), y, s], finish(M, sd, (a + b) / 2), [-sd, 0, 0]); }
  // ceiling under the top of the deckhouse
  for (const m of mats) K.grid(ss.map((s) => [P(slopeT(s, topY(s) - G), topY(s) - G, s), P(inTop[sd](s) ?? 9, topY(s) - G, s)]), m === 'wood' ? M.wood : M.white, { face: [0, -1, 0], only: (i) => inTop[sd](mid(i)) != null && inTop[sd](ss[i]) != null && inTop[sd](ss[i + 1]) != null && finish(M, sd, mid(i)) === M[m] });
  // inboard side below the saloon, following the hull out to the bridgedeck
  for (const m of mats) K.grid(ss.map((s) => [S0, 0, 0.35, Y.under].map((y) => P(linIn(s, y), y, s))), M[m], { face: [sd, 0, 0], only: (i) => finish(M, sd, mid(i)) === M[m] });
  // sole
  const fl = range(ENDS[0], ENDS[1], 0.4); K.band(fl.map((s) => [sd * linIn(s, S0), S0, s]), fl.map((s) => [sd * lin(s, S0), S0, s]), M.carpet, { walk: true, face: [0, 1, 0] });
  return H;
}

/** Bulkhead across a hull at s, shaped to the plating, from uIn outboard above the bridgedeck; holes in [|t|, y]. */
function bulk(K, M, sd, s, uIn, mat, holes = []) {
  const top = topY(s) - G, d = sheer(s) - 0.05, ys = [0.72, 0.5, 0.25, 0, S0];
  const pts = [[uIn, top], [uIn, 0.8], ...(uIn > linIn(s, 0.72) ? ys.map((y) => [Math.max(uIn, linIn(s, y)), y]) : ys.map((y) => [linIn(s, y), y])), ...[S0, -0.1, 0.3, 0.8].map((y) => [lin(s, y), y]), [lin(s, d), d], [slopeT(s, d), d], [slopeT(s, top), top]];
  const clean = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-3);
  K.sheet(s, clean.map(([t, y]) => [sd * t, y]), mat, { holes: holes.map((h) => h.map(([t, y]) => [sd * t, y])) });
}
/** Low wall across the hull at s, from the inboard plating out to u, up to y. */
function cheek(K, sd, s, u, y, mat) { K.sheet(s, [[u, S0], ...[S0, 0, 0.25, 0.5].filter((h) => h < y).map((h) => [linIn(s, h), h]), [WING + 0.08, 0.7], [WING - 0.04, 0.73], [WING - 0.04, y], [u, y]].map(([t, h]) => [sd * t, h]), mat); }
const door = (a, b, y0 = S0 + 0.04, y1 = 1.55) => [[a, y0 + 0.1], [a + 0.08, y0], [b - 0.08, y0], [b, y0 + 0.1], [b, y1 - 0.36], [b - 0.44, y1], [a + 0.08, y1], [a, y1 - 0.1]];
/** Watertight door: rounded white leaf with a steel rim and dogs, folded back against the wall. */
function dogged(K, M, sd, s, h, side = 1) {
  tube(K, h.map(([t, y]) => [sd * t, y, s]), 0.02, M.steel, { closed: true, seg: 5 });
  const u = h[3][0] + 0.02; K.box(sd * u - 0.012, sd * u + 0.012, s + side * 0.03, s + side * 0.6, h[1][1], 1.28, M.white); for (const y of [0, 0.5, 1]) K.box(sd * (u - 0.03), sd * (u - 0.012), s + side * 0.52, s + side * 0.58, h[1][1] + 0.2 + y * 0.95, h[1][1] + 0.3 + y * 0.95, M.steel);
}

/** Five steps from the saloon down into a hull; the lowest reaches the sole. */
function stairs(K, M, sd) {
  const [s0, s1] = DOWN[sd], n = 6, rise = (Y.sole - S0) / n, u0 = 1.93, w = 0.19, H = K.side(sd), mat = M.carpet;
  H.floor(sd > 0 ? 1.7 : 1.79, u0, s0, s1, Y.sole, mat);
  for (let i = 0; i < n; i++) { const u = u0 + w * i, y = Y.sole - rise * i; H.wallU(u, s0, s1, y - rise, y, 1, M.white); if (i < n - 1) { H.floor(u, u + w, s0, s1, y - rise, mat); H.box(u + w - 0.02, u + w + 0.004, s0, s1, y - rise - 0.02, y - rise + 0.004, M.wood); } }
  // cheeks
  const line = [[1.72, Y.sole], ...Array.from({ length: n - 1 }, (_, i) => [u0 + w * (i + 1), Y.sole - rise * (i + 1)]), [u0 + w * (n - 1), S0], [linIn(8, S0), S0], [linIn(8, 0.2), 0.2], [linIn(8, 0.45), 0.45], [WING + 0.05, 0.74], [1.72, 0.74]];
  for (const s of [s0, s1]) H.sheet(s + (s === s0 ? -0.004 : 0.004), line, M.white);
  tube(K, [[sd * 1.86, 1.25, s0 + 0.05], [sd * 1.95, 1.62, s0 + 0.05], [sd * 2.75, 0.85, s0 + 0.05], [sd * 2.82, 0.5, s0 + 0.05]], 0.016, M.steel, { bend: 0.08 });
}

/** Bed or bench on a plan outline [|t|, s]: top at y, and a front down to the sole along its inboard edge (its first and last points). */
function platform(K, M, sd, pts, y, mat) {
  K.prism(pts.map(([u, s]) => [sd * u, s]), y - 0.04, y, mat); const a = pts[0], b = pts[pts.length - 1], q = (p, h) => [sd * Math.max(p[0], linIn(p[1], h) + 0.01), h, p[1]];
  K.quad([q(a, S0), q(b, S0), q(b, y - 0.04), q(a, y - 0.04)], mat, { face: [sd, 0, 0] });
  for (const [p, n, f] of [[a, pts[1], 1], [b, pts[pts.length - 2], -1]]) K.quad([q(p, S0), [sd * (lin(p[1], S0) - 0.01), S0, n[1]], [sd * n[0], y - 0.04, n[1]], q(p, y - 0.04)], mat, { face: [0, 0, f] });
}

/** Inboard wall at u, up to the sloping ceiling. */
const inward = (K, sd, u, a, b, y, mat) => K.quad([[sd * u, y, a], [sd * u, y, b], [sd * u, topY(b) - G, b], [sd * u, topY(a) - G, a]], mat, { face: [sd, 0, 0] });
/** Inboard wall of the forward cabins, inside the arm beside the foredeck. */
function arm(K, sd, a, b, mat) { const ss = [a, (a + b) / 2, b]; K.band(ss.map((s) => [sd * (armT(s) + G), Y.under, s]), ss.map((s) => [sd * (armT(s) + G), topY(s) - G, s]), mat, { face: [sd, 0, 0] }); K.band(ss.map((s) => [sd * (armT(s) + G), 0.75, s]), ss.map((s) => [sd * 2.2, 0.75, s]), mat, { face: [0, 1, 0] }); }

function toilet(K, M, t, y, s, sd) {
  lathe(K, [t, y, s], [[0.12, 0], [0.13, 0.12], [0.19, 0.32], [0.2, 0.4], [0.15, 0.41], [0.12, 0.3], [0, 0.26]], M.ceramic, 18); ring(K, [t, y + 0.41, s], 0.17, 0.022, M.gloss, [0, 1, 0], 18, 6);
  K.rbox(t - sd * 0.34, t - sd * 0.16, s - 0.2, s + 0.2, y, y + 0.72, M.ceramic, 0.03);
}
const shower = (K, M, t, y, s) => { K.rod([t, y + 0.9, s], [t, y + 1.45, s], 0.011, M.steel, { seg: 6 }); lathe(K, [t, y + 1.45, s], [[0.02, 0], [0.09, -0.02], [0.09, -0.035], [0, -0.035]].reverse(), M.steel, 14); mixer(K, M, [t, y + 0.92, s], [0, 0.6], 0.05, 0.1); };
const lamp = (K, M, sd, u, s) => roundLight(K, M, sd * Math.min(u, topT(s) - 0.12), s, topY(s) - G - 0.012, 0.032);

function portHull(K, M) {
  const sd = -1, H = shell(K, M, sd), T = (u) => -u;
  // --- double cabin aft: the bed runs under the galley cupboards; wood all round
  const uIn = 2.36, yB = 0.12;
  bulk(K, M, sd, ROOM + 0.02, PORTBACK, M.wood);
  H.wallU(PORTBACK, ROOM, 7.4, 0.79, topY(5) - G, 1, M.wood); H.ceil(uIn - 0.2, PORTBACK, ROOM, 7.4, 0.79, M.wood);
  cheek(K, sd, ROOM + 0.03, PORTBACK, 0.79, M.wood);
  const bed = [[uIn, 4.36], [lin(4.4, yB) - 0.03, 4.36], [lin(6.2, yB) - 0.03, 6.24], [uIn, 6.24]];
  platform(K, M, sd, bed, yB, M.wood); mattress(K, M.linen, bed.map(([u, s]) => [T(u), s]), yB, yB + 0.16); mattress(K, M.cloth, [[T(uIn + 0.01), 4.38], [T(3.72), 4.38], [T(3.74), 5.72], [T(uIn + 0.01), 5.72]], yB + 0.12, yB + 0.24, 0.05);
  for (const u of [2.72, 3.36]) pillow(K, M.cloth, T(u), yB + 0.16, 6.05, 180, 0.44, 0.9, 1.35);
  H.box(uIn, 3.72, 6.24, 6.3, S0, 0.75, M.wood); H.box(2.95, 3.7, 4.34, 4.6, 0.95, 0.98, M.wood);
  readingLamp(K, M, [T(3.5), 0.7, 6.22], [0.3, -1]); lamp(K, M, sd, 3.0, 4.9); lamp(K, M, sd, 3.0, 6.9);
  // passage with cupboards inboard under the galley
  fronts(K, M, 't', T(2.42), -1, [[6.34, 6.86, S0 + 0.05, 0.74, M.gloss, 'slot'], [6.86, 7.36, S0 + 0.05, 0.74, M.gloss, 'slot']]);
  stairs(K, M, sd);
  // --- head under the bunk: wash basin, toilet, shower forward
  const d1 = door(2.98, 3.58); bulk(K, M, sd, 8.12, 2.2, M.wood, [d1]); dogged(K, M, sd, 8.12, d1, -1);
  inward(K, sd, 2.86, 8.12, 10.04, 1.15, M.white); H.ceil(1.95, 2.86, 8.12, 10.04, 1.15, M.white);
  H.quad([[2.2, 0.72, 8.13], [1.95, 0.72, 8.13], [1.95, 1.15, 8.13], [2.2, 1.15, 8.13]], M.white, { face: [0, 0, -1] });
  const [c0, c1] = [3.36, 3.7]; H.box(c0, c1, 8.2, 8.9, 0.46, 0.5, M.wood); K.rbox(T(c0 + 0.03), T(c1 - 0.02), 8.34, 8.78, 0.5, 0.62, M.ceramic, 0.04); mixer(K, M, [T(c1 - 0.03), 0.5, 8.56], [1, 0], 0.24, 0.12);
  toilet(K, M, T(2.72), S0, 8.5, -1);
  H.box(2.35, 3.72, 8.97, 9.0, S0, 0.0, M.white); K.box(T(2.42), T(3.66), 9.0, 9.52, S0, S0 + 0.03, M.wood, { walk: true }); K.quad([[T(2.45), S0, 8.985], [T(3.0), S0, 8.985], [T(3.0), 1.1, 8.985], [T(2.45), 1.1, 8.985]], M.showerGlass); shower(K, M, T(3.66), S0 + 0.1, 9.25); lamp(K, M, sd, 3.05, 8.55);
  // --- small cabin forward: single berth outboard, seat and desk inboard
  const d2 = door(2.98, 3.5, S0 + 0.04, 1.4); bulk(K, M, sd, 9.55, 2.2, M.limed, [d2]); dogged(K, M, sd, 9.55, d2, 1);
  bulk(K, M, sd, 10.05, 1.76, M.limed, [[[2.45, S0 + 0.02], [3.55, S0 + 0.02], [3.55, 1.35], [3.2, 1.8], [2.45, 1.8]]]);
  arm(K, sd, 10.05, 12.18, M.limed); H.box(1.98, 2.5, 10.1, 12.16, 0.78, 0.82, M.wood); H.wallU(2.5, 10.1, 12.16, 0.2, 0.8, 1, M.limed);
  const b = [[linIn(10.75, 0.1) + 0.04, 10.75], [lin(10.75, 0) - 0.04, 10.75], [lin(12.15, 0) - 0.04, 12.15], [linIn(12.15, 0.1) + 0.04, 12.15]]; platform(K, M, sd, b, 0.05, M.wood); mattress(K, M.linen, b.map(([u, s]) => [T(u), s]), 0.05, 0.2); pillow(K, M.sprigs, T(3.0), 0.2, 11.92, 180, 0.4, 0.5);
  for (const s of [10.3, 10.65]) K.box(T(2.02), T(2.3), s - 0.12, s + 0.12, 0.82, 0.86, M.gloss);
  bulk(K, M, sd, 12.18, 1.95, M.limed); lamp(K, M, sd, 2.7, 10.9); lamp(K, M, sd, 2.7, 9.75);
}

/** Steps and shelves share this: a room abaft the saloon bulkhead, behind the slatted door. */
function aftRoom(K, M, sd, mat, flr) {
  const H = K.side(sd), y0 = 0.3, sill = 0.6, top = Y.house - G, a = 3.62;
  K.prism([[2.3, 3.32], [3.2, 2.98], [3.3, 3.2], [3.3, ROOM - 0.02], [2.3, ROOM - 0.02]].map(([t, s]) => [sd * t, s]), y0 - 0.03, y0, flr, { walk: true });
  H.wallU(1.8, 3.5, ROOM, sill, top, 1, mat); K.prism([[1.8, 3.5], [2.3, 3.31], [2.3, ROOM - 0.02], [1.8, ROOM - 0.02]].map(([t, s]) => [sd * t, s]), sill - 0.04, sill, mat, { walk: true }); H.wallU(2.3, 3.31, ROOM, y0, sill - 0.04, 1, mat);
  H.quad([[2.3, y0, 3.33], [3.3, y0, 2.95], [3.3, sill, 2.95], [2.3, sill, 3.33]], mat, { face: [0, 0, -1] }); H.quad([[3.3, y0, 2.95], [3.3, y0, ROOM], [2.9, top, ROOM], [2.9, top, 3.5]], mat, { face: [-1, 0, 0] });
  H.quad([[1.8, top, 3.45], [2.92, top, 3.38], [2.92, top, ROOM], [1.8, top, ROOM]], M.white, { face: [0, -1, 0] }); roundLight(K, M, sd * 2.4, a + 0.2, top - 0.003, 0.03);
  return { H, y0, top };
}

function workshop(K, M) {
  const { H, y0 } = aftRoom(K, M, -1, M.white, M.nonskid);
  H.wallS(ROOM - 0.02, 1.8, 3.3, 0.3, Y.house - G, -1, M.white);
  H.box(2.75, 3.2, 3.24, 4.25, y0 + 0.82, y0 + 0.87, M.wood); fronts(K, M, 't', -2.76, 1, [0, 1].map((i) => [3.25 + i * 0.5, 3.73 + i * 0.5, y0 + 0.05, y0 + 0.8, M.gloss, 'slot']));
  K.box(-3.0, -2.85, 3.5, 3.72, y0 + 0.87, y0 + 0.98, M.black); K.rod([-2.9, y0 + 0.98, 3.5], [-2.9, y0 + 0.98, 3.78], 0.03, M.steel, { seg: 8 });      // vice
  for (let i = 0; i < 6; i++) K.box(-2.7 + i * 0.13, -2.66 + i * 0.13, 4.24, 4.27, 1.75 - (i % 3) * 0.08, 1.98, i % 2 ? M.orange : M.steel);                     // tools on the bulkhead
  H.box(1.82, 2.2, 3.75, 4.25, 0.6, 1.1, M.black); H.box(1.84, 2.18, 3.77, 4.23, 1.1, 1.14, M.steel);
}

function ownerHull(K, M) {
  const sd = 1, H = shell(K, M, sd), W = M.limed, yB = 0.78;
  // --- study aft, at the level of the deck outside; one climbs over the bed to it, or comes in by the slatted door
  const { y0 } = aftRoom(K, M, 1, W, M.carpet), hex = [[1.98, 0.95], [1.88, 1.4], [2.05, 2.02], [2.72, 2.02], [2.92, 1.4], [2.8, 0.95]];
  bulk(K, M, sd, ROOM, 1.72, W, [hex]); hexFrame(K, M, hex, (t, y) => [t, y, ROOM], 0.05, 0.05);
  H.box(2.72, 3.24, 3.3, 4.26, y0 + 0.7, y0 + 0.74, W); K.box(2.78, 3.0, 3.55, 3.85, y0 + 0.74, y0 + 0.755, M.appliance); K.quad([[3.02, y0 + 0.755, 3.55], [3.02, y0 + 0.755, 3.85], [3.08, y0 + 0.95, 3.85], [3.08, y0 + 0.95, 3.55]], M.appliance);
  lathe(K, [2.95, y0 + 0.74, 4.12], [[0.06, 0], [0.06, 0.015], [0.01, 0.02], [0.01, 0.26]], M.steel, 12); lathe(K, [2.95, y0 + 0.98, 4.12], [[0.11, 0], [0.09, 0.07], [0, 0.1]], M.glassDark, 14);
  block(K, [2.4, y0, 3.85], 0.4, 0.42, 0.4, M.wood, { r: 0.02 });
  // --- bed across the boat, over the bridgedeck; the leaning wall behind its head backs the saloon's sofa
  const s0 = ROOM + 0.02, s1 = 5.72, wall = (a, b, f0 = 0.72) => { const p = [[STBD[0][0] + 0.05, f0], [STBD[1][0] + 0.05, STBD[1][1]], [STBD[2][0] + 0.05, topY(5) - G]]; for (let i = 0; i < 2; i++) K.quad([[p[i][0], p[i][1], a], [p[i][0], p[i][1], b], [p[i + 1][0], p[i + 1][1], b], [p[i + 1][0], p[i + 1][1], a]], W, { face: [1, -0.2, 0] }); };
  wall(s0, 7.52);
  const bed = [[1.76, s0 + 0.02], [2.93, s0 + 0.02], [2.93, s1 - 0.03], [1.76, s1 - 0.03]];
  K.prism([[1.75, s0], [2.96, s0], [2.96, s1], [1.75, s1]], yB - 0.04, yB, W); H.wallU(2.96, s0, s1, S0, yB, 1, W); cheek(K, sd, s1, 2.96, yB, W);
  mattress(K, M.linen, bed, yB, yB + 0.16); mattress(K, M.ochre, [[2.28, s0 + 0.03], [2.95, s0 + 0.03], [2.95, s1 - 0.02], [2.28, s1 - 0.02]], yB + 0.12, yB + 0.23, 0.05);
  for (const s of [4.68, 5.34]) pillow(K, M.linen, 1.98, yB + 0.16, s, 90, 0.44, 0.6, 1.3);
  // desk outboard, under the windows, reached from the lower sole; shelves and hanging space at its after end
  H.box(3.42, lin(5, 0.42) - 0.02, 4.66, 5.7, 0.38, 0.42, W); H.box(3.0, lin(4.5, S0) - 0.03, 4.34, 4.64, S0, 1.02, W); fronts(K, M, 's', 4.64, 1, [[3.03, 3.62, S0 + 0.06, 0.98, M.gloss, 'slot']]);
  K.box(3.46, 3.66, 5.05, 5.35, 0.42, 0.435, M.appliance); block(K, [3.2, S0, 5.2], 0.36, 0.42, 0.36, M.wood, { r: 0.02 });
  K.rod([2.9, yB, s1 - 0.06], [2.9, topY(5.6) - G, s1 - 0.06], 0.02, M.gloss, { seg: 8 });
  // landing beside the bed and the steps down from it
  const a = s1, b = 6.2, n = 5, w = 0.17; H.floor(1.76, 2.24, a, b, 0.86, M.carpet);
  for (let i = 0; i < n; i++) { const u = 2.24 + w * i, r = (0.86 - S0) / n, y = 0.86 - r * i; H.wallU(u, a, b, y - r, y, 1, W); if (i < n - 1) H.floor(u, u + w, a, b, y - r, M.carpet); }
  cheek(K, sd, b - 0.006, 2.92, 0.86, W); lamp(K, M, sd, 2.55, 5.0); lamp(K, M, sd, 2.6, 5.95);
  // vase with dried flowers on the shelf by the window
  H.box(3.05, 3.3, 5.35, 5.68, 1.46, 1.48, W); lathe(K, [3.15, 1.48, 5.5], [[0.04, 0], [0.06, 0.06], [0.03, 0.14], [0.035, 0.17]], M.ceramic, 12); for (let i = 0; i < 9; i++) K.rod([3.15, 1.62, 5.5], [3.11 + ((i * 5) % 7) * 0.012, 1.88 + (i % 3) * 0.03, 5.4 + i * 0.025], 0.005, M.wicker, { seg: 4 });
  // --- bathroom
  const d1 = door(3.02, 3.56, S0 + 0.04, 1.5); bulk(K, M, sd, b, 1.76, M.white, [d1]); const d2 = door(3.02, 3.56); bulk(K, M, sd, 7.52, 1.76, M.white, [d2]); dogged(K, M, sd, 7.52, d2, -1);
  H.box(1.8, 2.95, 6.22, 7.5, 0.76, 0.8, M.wet); H.wallU(2.95, 6.22, 7.5, S0, 0.8, 1, M.wet); H.box(2.35, 2.94, 6.75, 7.48, 0.8, 0.84, M.wood); K.rbox(2.52, 2.9, 6.9, 7.32, 0.84, 0.97, M.ceramic, 0.05); mixer(K, M, [2.44, 0.84, 7.1], [1, 0], 0.26, 0.13);
  K.quad([[2.19, 1.1, 6.8], [2.19, 1.1, 7.45], [2.19, 2.05, 7.45], [2.19, 2.05, 6.8]], M.mirror, { face: [1, 0, 0] });
  toilet(K, M, 3.32 - 0.12, S0, 6.45, sd); H.box(2.96, 3.7, 6.82, 6.85, S0, 0.0, M.wet); shower(K, M, 3.68, S0 + 0.1, 7.15); lamp(K, M, sd, 3.05, 6.9);
  stairs(K, M, sd);
  // --- passage: washing machine and basin beside it, wooden lockers, then the forward cabin
  inward(K, sd, 1.98, 8.22, 9.6, 0.76, W); H.box(2.2, 2.86, 8.26, 8.92, 0.4, 0.44, M.wood); K.rbox(2.3, 2.78, 8.4, 8.78, 0.44, 0.55, M.ceramic, 0.05); mixer(K, M, [2.27, 0.44, 8.6], [1, 0], 0.22, 0.12);
  H.wallU(2.84, 8.24, 8.92, S0, 0.4, 1, M.gloss); H.wallS(8.24, 2.35, 2.84, S0, 0.4, -1, M.gloss); ring(K, [2.85, 0.03, 8.58], 0.17, 0.025, M.steel, [1, 0, 0], 24, 6); K.quad([[2.846, -0.12, 8.44], [2.846, -0.12, 8.72], [2.846, 0.17, 8.72], [2.846, 0.17, 8.44]], M.ovenGlass, { face: [1, 0, 0] });
  H.box(2.0, 2.8, 8.95, 9.58, 0.74, 0.78, M.wood); fronts(K, M, 't', 2.8, 1, [[8.96, 9.27, S0 + 0.05, 0.73, M.wood, 'slot'], [9.27, 9.57, S0 + 0.05, 0.73, M.wood, 'slot']]); lamp(K, M, sd, 3.0, 8.7);
  for (let i = 0; i < 4; i++) K.rbox(2.1, 2.5, 9.0, 9.5, 0.78 + i * 0.05, 0.825 + i * 0.05, [M.linen, M.cloth, M.linen2, M.ochre][i], 0.015);
  const d3 = door(3.02, 3.52, S0 + 0.04, 1.42); bulk(K, M, sd, 9.6, 1.76, M.wood, [d3]); dogged(K, M, sd, 9.6, d3, 1);
  const f0 = 10.25, f1 = 12.1, yF = 0.3, fb = [[linIn(f0, yF - 0.06) + 0.03, f0], [lin(f0, yF) - 0.03, f0], [lin(f1, yF) - 0.03, f1], [linIn(f1, yF - 0.06) + 0.03, f1]]; platform(K, M, sd, fb, yF, M.wood); mattress(K, M.linen, fb, yF, yF + 0.16); mattress(K, M.cloth, [[2.3, f0 + 0.6], [lin(f0 + 0.6, yF) - 0.02, f0 + 0.6], [lin(f1, yF) - 0.02, f1 - 0.02], [linIn(f1, yF) + 0.03, f1 - 0.02]], yF + 0.12, yF + 0.23, 0.05);
  for (const t of [2.65, 3.25]) pillow(K, M.linen, t, yF + 0.16, f0 + 0.2, 0, 0.42, 0.9, 1.25);
  H.box(1.86, 2.3, 9.64, 11.2, 0.76, 0.8, M.wood); H.box(1.86, 2.28, 9.66, 10.3, 0.8, 0.9, M.sofa); fronts(K, M, 't', 2.3, 1, [[9.66, 10.2, S0 + 0.3, 0.74, M.wood, 'slot']]);
  arm(K, sd, 9.6, 12.18, M.wood); bulk(K, M, sd, 12.18, 1.95, M.wood); lamp(K, M, sd, 2.8, 9.95); lamp(K, M, sd, 2.7, 11.2); readingLamp(K, M, [2.45, 0.95, f0 - 0.4], [0.4, 0.6]);
}

export function buildCabins(K, M) { portHull(K, M); workshop(K, M); ownerHull(K, M); }

/** Waterplane of each hull just inside the plating, so that the sea does not show over the soles. */
export function dryOutlines() {
  const ss = range(4.2, 12.7, 0.4);
  return [-1, 1].map((sd) => [...ss.map((s) => [sd * (linIn(s, 0) - 0.04), s]), ...ss.slice().reverse().map((s) => [sd * (lin(s, 0) + 0.04), s])]);
}
