// The hulls. Starboard: the owner's cabin aft with its own stairs and a bathroom ahead of it, and a double forward with a narrow head
// in the bow. Port: a double aft, its head beside the passage, and the utility room forward. Traced from the builder's plan (NOTES.md);
// heights are estimated.

import * as THREE from 'three';
import { Y, C, wl, tLin, COAM, SOLE, BED, VIP, ALC, LOW, DOOR, SIDE, PS, SA, SF, FWD, ceilY } from './lines.js';
import { lerp } from '../../kit.js';
import { tools, inner } from './tools.js';
import { filletAll, lathe, plate, rounded, pic, soft, fronts, lamp, spot, books } from '../cruisingcat48/parts.js';
import { range } from '../cruisingcat50/util.js';

const W = 1.88, A0 = 2.2, BEDS = 1.52, ENDBED = 4.22, BOW = 0.2;     // inboard wall of the hull rooms, after bulkhead, the sleeping alcoves' inboard end and forward end, floor of the head in the bow

export function buildCabins(K, M) { starboard(K, M); port(K, M); }

/** An after cabin, alike in both hulls as far as s 4.2: the berth lies fore and aft, reaching in under the cockpit's seats. */
function sleeping(K, M, T, sd, cloth, cushions) {
  const H = T.H;
  H.floor(BEDS, W, A0, ENDBED, BED, M.oak, { walk: false }); H.ceil(BEDS, COAM, A0, ENDBED, ALC, M.liner); H.wallU(BEDS, A0, ENDBED, BED, ALC, 1, M.liner); T.wall(COAM, A0, ENDBED, ALC, null, 1, M.liner);
  H.box(COAM - 0.02, COAM + 0.03, A0, ENDBED, ALC - 0.01, ALC + 0.06, M.oak); H.box(COAM - 0.06, COAM - 0.03, 2.6, 4.0, ALC - 0.012, ALC, M.lamp); T.wash(BEDS, 2.5, 4.1, BED + 0.6, ALC);
  H.wallS(ENDBED, BEDS, W, BED, ALC, -1, M.oak); H.wallS(ENDBED, COAM, W, ALC, ceilY(ENDBED), -1, M.oak); T.wall(W, A0, ENDBED, SOLE, BED, 1, M.oak);
  T.bulk(A0, [[W, SOLE], [W, BED], [BEDS, BED], [BEDS, ALC], [COAM, ALC], [COAM, ceilY(A0)]], M.liner2);
  T.bed({ u0: 1.6, u1: 3.22, s0: A0 + 0.02, s1: 4.18, uBase: W + 0.02, cloth, cushions });
  // shelf along the hull side with a fiddle, reading lights, books
  const uo = T.out(A0, 4.2, SOLE); H.box(3.25, uo, A0, 4.1, SOLE, 0.82, M.oak); H.box(3.23, T.out(A0, 4.2, 0.8), A0, 4.12, 0.82, 0.845, M.oak); H.box(3.235, 3.25, A0 + 0.04, 4.1, 0.845, 0.875, M.oak);
  T.rail(A0 + 0.02, sd > 0 ? 4.78 : 4.22, 0.98, 0.05); T.cornice(A0 + 0.02, sd > 0 ? 5.76 : 4.22); T.drape(2.5); T.drape(3.98);
  lamp(K, M, sd * 3.34, 0.845, 2.42, 0.7); books(K, M, sd * 3.42, 0.845, 3.4, sd, 5); T.reader(1.75, 1.18, A0 + 0.1, 1); T.socket('u', BEDS + 0.002, 1, 2.42, 0.95);
  for (const [u, s] of [[2.3, 2.6], [3.0, 3.6], [2.3, 4.05]]) T.lamp(u, s); T.hatch(2.92, 3.42, 2.7, 3.2);
}

function starboard(K, M) {
  const sd = 1, T = tools(K, M, sd), H = T.H, b1 = 6.6, b2 = 7.72, b3 = 11.12, b4 = 12.4;

  // ---- owner's cabin, to s 6.6, with the stairs in the middle of it
  sleeping(K, M, T, sd, M.throwNavy, [M.pillowSea, M.pillowCream, M.pillowSea]);
  T.floor(W, A0, b1); T.ceil(COAM, A0, SA.s0); T.ceil(SIDE, SA.s0, b1); over(K, M, T, SA.s1 + 0.01, b1);
  T.wall(W, ENDBED, SA.s0 - 0.004, SOLE, null, 1, M.oak); T.kick(W, ENDBED, SA.s0, 1); H.wallS(SA.s0 - 0.006, W, 2.2, SOLE, Y.sole, 1, M.oak); T.wall(W, SA.s1 + 0.004, b1, SOLE, LOW, 1, M.oak); H.wallS(SA.s1 + 0.006, W, 2.2, SOLE, LOW, -1, M.oak);
  T.mirror(W + 0.004, 4.35, 4.68, 0.5, 1.75, 1);
  // desk against the hull with a lid over its mirror, open for a stool; drawers at its after end
  const d0 = 4.8, d1 = 5.72, vo = T.out(d0, d1, SOLE), h = 0.66; H.box(3.06, T.out(d0, d1, h), d0, d1, h, h + 0.035, M.oak); H.box(3.1, vo, d0 + 0.01, d1 - 0.01, h - 0.15, h, M.oak); fronts(H, M, 'u', 3.1, -1, [d0 + 0.34, d1 - 0.02], [h - 0.145, h - 0.005], M.oak, () => 'knob');
  H.box(3.1, vo, d0, d0 + 0.34, SOLE, h - 0.15, M.oak); fronts(H, M, 'u', 3.1, -1, [d0, d0 + 0.34], [SOLE + 0.09, 0.16, h - 0.155], M.oak, () => 'knob');
  const cube = (d, y0, y1, m, r) => soft(K, filletAll([[2.92 + d, 5.24 + d], [3.28 - d, 5.24 + d], [3.28 - d, 5.62 - d], [2.92 + d, 5.62 - d]], 0.06), y0, y1, m, r); cube(0.03, SOLE, SOLE + 0.05, M.black, 0.01); cube(0, SOLE + 0.05, SOLE + 0.43, M.fabricDark, 0.04);
  lathe(K, 3.36, h + 0.035, 4.92, [[0.03, 0], [0.034, 0.09], [0.026, 0.1]], M.counter, 10); K.rbox(3.14, 3.36, 5.2, 5.52, h + 0.035, h + 0.047, M.satin(0x9ea3a8), 0.004); T.socket('u', T.out(d0, d1, 0.8) - 0.003, -1, 5.0, 0.8);
  // hanging locker ahead of it, and a chest of drawers across from that
  locker(K, M, T, 3.0, 5.78, b1 - 0.02);
  H.box(W + 0.01, 2.36, 5.62, b1 - 0.02, SOLE, 0.82, M.oak); H.box(W + 0.01, 2.38, 5.6, b1 - 0.02, 0.82, 0.85, M.oak); fronts(H, M, 'u', 2.36, 1, [5.64, 6.1, b1 - 0.04], [SOLE + 0.09, 0.2, 0.5, 0.81], M.oak, () => 'knob'); lamp(K, M, 2.1, 0.85, 5.82, 0.8); books(K, M, 2.02, 0.85, 6.35, -1, 4);
  T.lamp(2.7, 5.1); T.lamp(2.7, 6.1); T.hatch(3.0, 3.35, 5.05, 5.4);
  T.bulk(b1, [[W, SOLE], [W, LOW], [SIDE, LOW], [SIDE, ceilY(b1)]], M.oak2, [[2.44, 2.94, DOOR]]);
  H.rbox(1.95, 2.34, b1 - 0.03, b1 - 0.004, 1.15, 1.6, M.black, 0.008); pic(K, M, 'tv', 's', b1 - 0.0315, -1, 1.96, 2.33, 1.16, 1.59);

  // ---- owner's bathroom: toilet inboard, basin outboard, and the shower ahead of that, beyond the bulkhead
  const a = b1 + 0.015, c1 = 8.6, uS = 2.64; T.floor(W, a, b2, M.greige); T.ceil(SIDE, b1, b2); over(K, M, T, b1, b2, M.wet);
  T.wall(W, b1, b2, SOLE, LOW, 1, M.wet); H.wallS(a, W, 2.43, SOLE, LOW, 1, M.wet); H.wallS(a, SIDE, 2.95, DOOR + 0.026, ceilY(a), 1, M.wet); T.endWall(a, 2.95, 1, M.wet); H.wallS(b2 - 0.012, W, uS + 0.016, SOLE, LOW, -1, M.wet); H.wallS(b2 - 0.012, SIDE, uS + 0.016, LOW - 0.01, ceilY(b2), -1, M.wet);
  T.toilet(W + 0.02, 7.0, 'out'); T.roll(W + 0.06, 0.6, 7.3, 1); H.box(W + 0.01, 2.2, 7.38, b2 - 0.014, SOLE, LOW - 0.02, M.greige); fronts(H, M, 'u', 2.2, 1, [7.39, b2 - 0.02], [SOLE + 0.09, 0.9, LOW - 0.03], M.greige, () => 'barL', { vert: true });
  T.vanity(3.02, 6.68, 7.42); { const u = T.out(6.7, 7.4, 1.55) - 0.03; H.box(u - 0.1, u, 6.7, 7.4, 1.6, 1.615, M.oak); T.mirror(u - 0.02, 6.76, 7.34, 1.02, 1.55); } T.towel(W + 0.004, 6.72, 1.25, 1, M.towel, 0.2);
  T.lamp(2.7, 6.85); T.lamp(2.7, 7.4); T.hatch(3.0, 3.35, 6.95, 7.3);
  T.floor(uS, b2, c1, M.greige, SOLE + 0.006); T.duckboard(uS + 0.05, 3.32, b2 + 0.08, c1 - 0.1); T.glass(b2 + 0.02, 3.02); T.showerHead(3.02, 8.2, [3.05, c1 - 0.012, -1]);
  T.screen([uS, b2], [uS, 8.32], M.oak, M.wet); T.screen([uS, 8.32], [2.97, c1], M.oak, M.wet); T.endWall(c1 - 0.012, 2.97, -1, M.wet); T.endWall(c1 + 0.004, 2.97, 1, M.oak); T.ceil(uS, b2, c1); T.lamp(3.05, 7.95);
  H.sheet(b2, [[W, SOLE], [uS + 0.016, SOLE], [uS + 0.016, ceilY(b2)], [SIDE, ceilY(b2)], [SIDE, LOW], [W, LOW]], M.oak2);

  // ---- forward double: its own stairs, a locker, and the berth set high and athwartships beneath the foredeck, with shelves either side
  const c0 = b2 + 0.012, h0 = 9.38, h1 = 10.86, U0 = 0.6, wallU = U0 - 0.03, top = VIP + 0.3;
  T.floor(inner, c0, b3); T.ceil(SIDE, c0, FWD); T.ceil(wallU, FWD, b3); over(K, M, T, SF.s1 + 0.01, FWD); H.wallS(FWD, W, SIDE, LOW, ceilY(FWD), 1, M.liner);
  T.wall(inner, SF.s1 + 0.004, 9.1, SOLE, LOW, 1, M.oak); T.kick(W, SF.s1, 9.05, 1); H.wallS(SF.s1 + 0.006, W, 2.2, SOLE, LOW, -1, M.oak); T.wall(inner, 9.1, b3, SOLE, VIP, 1, M.oak);
  fronts(H, M, 'u', W, 1, [SF.s1 + 0.03, 8.74, 9.05], [SOLE + 0.1, 0.9, 1.78], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true });
  H.wallS(FWD + 0.02, wallU, W, VIP, ceilY(FWD), 1, M.oak); H.floor(wallU, 2.1, FWD + 0.02, b3, VIP, M.oak, { walk: false }); H.wallU(wallU, FWD + 0.02, b3, VIP, 1.42, 1, M.oak); T.wall(wallU, FWD + 0.02, b3, 1.42, null, 1, M.liner);
  for (const [p, q] of [[FWD + 0.02, h0 - 0.03], [h1 + 0.03, b3]]) { H.box(wallU, 2.0, p, q, VIP, top, M.oak); H.box(wallU, 2.02, p, q, top, top + 0.025, M.oak); }      // shelves beside the bed
  T.berth({ u0: U0, u1: 2.5, s0: h0, s1: h1, f0: 9.6, f1: 10.64, uBase: 2.08, cloth: M.throw, cushions: [M.pillowTan, M.pillowCream, M.pillowTan], y: VIP });
  T.wash(wallU + 0.002, 9.3, 10.95, VIP + 0.72, 1.62); T.reader(U0 + 0.02, 1.4, 9.3, 1); T.reader(U0 + 0.02, 1.4, 10.94, -1); T.socket('u', wallU + 0.002, 1, 9.2, 1.2); fronts(H, M, 'u', 2.085, 1, [9.62, 10.12, 10.62], [SOLE + 0.09, VIP - 0.04], M.oak, () => 'bar');
  H.box(1.55, 1.6, FWD + 0.1, b3 - 0.05, ceilY(10) - 0.05, ceilY(10) - 0.012, M.liner); H.box(1.6, 1.612, FWD + 0.15, b3 - 0.1, ceilY(10) - 0.036, ceilY(10) - 0.02, M.lamp);
  locker(K, M, T, 2.98, c1 + 0.02, 9.06); T.rail(9.08, b3, 0.98, 0.05); T.cornice(9.08, b3); T.drape(9.22); T.drape(10.92);
  for (const [u, s] of [[2.5, 8.75], [2.75, 9.4], [2.75, 10.7]]) T.lamp(u, s); T.lamp(2.3, 8.15, ceilY(8.15)); T.hatch(2.6, 3.1, 9.85, 10.35);
  T.bulk(b3, [[2.0, SOLE], [2.0, VIP], [wallU, VIP], [wallU, ceilY(b3)]], M.oak2, [[2.46, 2.98, 1.86, BOW + 0.01]]);
  // the head in the bow, wet all over and narrow: toilet, basin, shower, on a floor a step up
  const e0 = b3 + 0.014; T.floor(inner, e0, b4, M.greige, BOW); T.ceil(inner, e0, b4); T.wall(inner, e0, b4, SOLE, null, 1, M.wet); T.endWall(e0, 3.0, 1, M.wet); H.wallS(e0, inner(e0), 2.45, SOLE, ceilY(e0), 1, M.wet); T.bulk(b4, [[inner(b4), SOLE], [inner(b4), ceilY(b4)]], M.liner2);
  T.toilet(inner(11.4) + 0.03, 11.38, 'out', BOW); H.box(inner(11.95) + 0.01, 2.58, 11.66, 12.02, BOW + 0.72, BOW + 0.76, M.counter); T.basin(inner(11.95) + 0.02, 2.57, 11.68, 12.0, BOW + 0.76, 0.1); T.mirror(inner(12.0) + 0.012, 11.7, 11.96, 1.2, 1.7, 1); K.rod([inner(11.84) + 0.02, 1.12, 11.84], [2.45, 1.1, 11.84], 0.011, M.steel, { seg: 8 });
  T.showerHead(2.66, 12.2); T.glass(12.06, inner(12.06) + 0.02, 2.6, BOW); T.lamp(2.6, 11.55); T.hatch(2.45, 2.75, 11.35, 11.65);
}

/** The strip beneath the saloon's shelf and worktops, where the ceiling is lower. */
function over(K, M, T, a, b, mat = M.liner) { T.H.ceil(W, SIDE + 0.012, a, b, LOW, M.liner); T.wall(SIDE + 0.008, a, b, LOW, null, 1, mat); }

/** Hanging locker against the hull side. */
function locker(K, M, T, u, a, b) {
  const H = T.H; H.wallU(u, a, b, SOLE, ceilY((a + b) / 2) - 0.004, -1, M.oak); T.endWall(a, u, -1, M.oak); T.endWall(b, u, 1, M.oak); T.kick(u, a, b, -1);
  fronts(H, M, 'u', u, -1, [a + 0.015, (a + b) / 2, b - 0.015], [SOLE + 0.1, 0.92, ceilY((a + b) / 2) - 0.03], M.oak, (i, j) => (j ? (i ? 'barL' : 'barR') : null), { vert: true });
}

function port(K, M) {
  const sd = -1, T = tools(K, M, sd), H = T.H, b1 = 4.7, b2 = 6.47, b3 = 7.62, b4 = 11.6, uP = 2.54;

  // ---- after double
  sleeping(K, M, T, sd, M.throw, [M.pillowSage, M.pillowCream, M.pillowSage]);
  T.floor(W, A0, b1); T.ceil(COAM, A0, b1); T.wall(W, ENDBED, b1, SOLE, null, 1, M.oak); T.kick(W, ENDBED, b1, 1); locker(K, M, T, 3.0, 4.24, b1 - 0.015); T.lamp(2.5, 4.45);
  T.bulk(b1, [[W, SOLE], [W, LOW], [SIDE, LOW], [SIDE, ceilY(b1)]], M.oak2, [[1.94, 2.48, DOOR]]);

  // ---- passage under the settee's shelf, with lockers inboard; the head outboard of it, its shower aft
  T.floor(W, b1, b3); over(K, M, T, b1, PS.s0 - 0.01); T.ceil(SIDE, b1, b3); over(K, M, T, PS.s1 + 0.01, b3);
  T.wall(W, b1, PS.s0 - 0.004, SOLE, LOW, 1, M.oak); T.kick(W, b1, PS.s0, 1); H.wallS(PS.s0 - 0.006, W, 2.18, SOLE, Y.sole, 1, M.oak); T.wall(2.16, PS.s1 + 0.004, b3, SOLE, LOW, 1, M.oak); H.wallS(PS.s1 + 0.006, W, 2.18, SOLE, LOW, -1, M.oak);
  fronts(H, M, 'u', W, 1, [5.86, 6.28, 6.7], [SOLE + 0.1, 0.92, 1.8], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true }); T.mirror(W + 0.004, 5.0, 5.4, 0.5, 1.75, 1);
  H.sheet(6.6, [[W, 1.86], [uP, 1.86], [uP, ceilY(6.6)], [SIDE, ceilY(6.6)], [SIDE, LOW], [W, LOW]], M.oak2);       // beam across the passage
  const g0 = 5.36, g1 = 5.9; T.screen([uP, b1], [uP, g0], M.oak, M.wet); T.screen([uP, g0], [uP, g1], M.oak, M.wet, DOOR); T.screen([uP, g1], [uP, b2], M.oak, M.wet); for (const s of [g0, g1]) H.box(uP - 0.025, uP + 0.025, s - 0.014, s + 0.014, SOLE, DOOR, M.oak);
  T.endWall(b1 + 0.014, uP, 1, M.wet); T.endWall(b2 - 0.012, uP, -1, M.wet); T.endWall(b2, uP, 1, M.oak);
  T.floor(uP + 0.015, b1 + 0.014, b2 - 0.012, M.greige, SOLE + 0.008);
  T.duckboard(uP + 0.05, 3.32, b1 + 0.08, 5.28); T.showerHead(2.95, 4.98, [2.95, b1 + 0.014, 1]); T.glass(5.32, 2.98);
  T.vanity(3.06, 5.46, 6.1); { const u = T.out(5.5, 6.1, 1.55) - 0.03; T.mirror(u - 0.02, 5.54, 6.04, 1.02, 1.55); } T.toilet(uP + 0.09, 5.93, true); T.roll(uP + 0.08, 0.6, 6.0, 1); T.towel(uP + 0.016, 5.14, 1.25, 1, M.towel, 0.2);
  T.lamp(3.0, 5.7); T.hatch(3.0, 3.35, 5.6, 5.95); T.lamp(2.15, 5.2, LOW); T.lamp(2.15, 6.45, LOW);
  // washing machine, and a hanging locker ahead of it
  locker(K, M, T, 2.8, 7.1, b3 - 0.02); H.wallU(2.8, b2 + 0.01, 7.1, SOLE, ceilY(6.8), -1, M.oak); T.kick(2.8, b2, 7.1, -1); washer(K, M, T, 2.8, 6.79, -1); fronts(H, M, 'u', 2.8, -1, [b2 + 0.03, 7.09], [0.8, 1.35, ceilY(6.8) - 0.03], M.oak, () => 'bar'); T.lamp(2.6, 7.2);
  T.bulk(b3, [[W, SOLE], [W, LOW], [SIDE, LOW], [SIDE, ceilY(b3)]], M.oak2, [[2.2, 2.74, DOOR]]);

  // ---- utility room: lockers either hand, then a worktop along the hull and across the bow, with a workbench's tools
  const top = SOLE + 0.92, w0 = 9.16, w1 = 11.12, face = (s) => lerp(3.06, 2.74, (s - w0) / (w1 - w0)); T.floor(inner, b3, b4); T.ceil(SIDE, b3, FWD); T.ceil(inner, FWD, b4); over(K, M, T, b3, FWD); H.wallS(FWD, W, SIDE, LOW, ceilY(FWD), 1, M.oak);
  T.wall(inner, b3, FWD, SOLE, LOW, 1, M.oak); T.wall(inner, FWD, b4, SOLE, null, 1, M.oak); T.kick(W, b3, 9.05, 1);
  for (const [p, q] of [[7.66, 8.4], [8.4, 9.14]]) locker(K, M, T, 2.84, p, q);
  const run = (s) => Math.min(tLin(s, top) - 0.015, 3.6), ss = range(w0, b4 - 0.012, 0.3), sf = range(w0, w1, 0.3);
  K.band(ss.map((s) => [sd * (s < w1 ? face(s) - 0.02 : inner(s) + 0.005), top, s]).flatMap((p, i, A) => (i && A[i - 1][2] < w1 && p[2] >= w1 ? [[sd * (face(w1) - 0.02), top, w1], [sd * (inner(w1) + 0.005), top, w1], p] : [p])), ss.map((s) => [sd * run(s), top, s]).flatMap((p, i, A) => (i && A[i - 1][2] < w1 && p[2] >= w1 ? [[sd * run(w1), top, w1], [sd * run(w1), top, w1], p] : [p])), M.oak, { face: [0, 1, 0] });
  for (const [d, y0, y1] of [[0.02, top - 0.035, top], [0, top - 0.2, top - 0.035]]) K.band(sf.map((s) => [sd * (face(s) - d), y0, s]), sf.map((s) => [sd * (face(s) - d), y1, s]), M.oak, { face: [-sd, 0, 0] });      // drawers under it, and room for the knees
  K.band(sf.map((s) => [sd * face(s), top - 0.2, s]), sf.map((s) => [sd * (run(s) + 0.01), top - 0.2, s]), M.oak, { face: [0, -1, 0] }); for (const f of [0.12, 0.38, 0.63, 0.88]) { const s = lerp(w0, w1, f); H.box(face(s) - 0.008, face(s), s - 0.035, s + 0.035, top - 0.14, top - 0.075, M.steel); }
  H.box(inner(b4) + 0.005, face(w1), w1, b4 - 0.012, SOLE, top - 0.001, M.oak); fronts(H, M, 's', w1, -1, [inner(b4) + 0.02, face(w1) - 0.02], [SOLE + 0.1, top - 0.18, top - 0.01], M.oak, (i, j) => (j ? 'knob' : 'barR'));
  // on the bench: toolbox, a mat with spanners, storage boxes; hand tools on the inboard wall, and a shelf over the window
  const at = (u, s) => [sd * u, s], bx = (u, s, w, d, y0, h, m) => K.rbox(sd * u - w / 2, sd * u + w / 2, s - d / 2, s + d / 2, y0, y0 + h, m, 0.015), dark = M.satin(0x24282b);
  bx(3.24, 9.5, 0.26, 0.5, top, 0.2, dark); bx(3.24, 9.5, 0.27, 0.51, top + 0.2, 0.06, dark); K.box(sd * 3.24 - 0.02, sd * 3.24 + 0.02, 9.36, 9.64, top + 0.26, top + 0.275, M.satin(0xd9691e)); K.rbox(sd * 3.02 - 0.14, sd * 3.02 + 0.14, 10.1, 10.6, top, top + 0.004, M.fabricDark, 0.001); for (let i = 0; i < 6; i++) { const [t, s] = at(3.12 - i * 0.02, 10.16 + i * 0.07); K.rod([t, top + 0.01, s], [t + 0.14, top + 0.01, s + 0.02], 0.006, M.steel, { seg: 6 }); }
  bx(2.62, 11.36, 0.32, 0.26, top, 0.13, dark); bx(2.6, 11.36, 0.24, 0.22, top + 0.13, 0.1, dark); lathe(K, sd * 2.92, top, 11.3, [[0.035, 0], [0.036, 0.13], [0.012, 0.16], [0.012, 0.2]], M.satin(0x6b3f1e), 10);
  const m = 1.5; H.box(W + 0.002, W + 0.014, 7.8, 8.9, 0.95, m, M.liner2); [0.28, 0.22, 0.3, 0.18, 0.25, 0.2].forEach((h, i) => { const s = 7.9 + i * 0.17; K.rod([sd * (W + 0.03), m - 0.06, s], [sd * (W + 0.03), m - 0.06 - h * 0.45, s], 0.014, M.satin([0xa5281f, 0xb58a2a, 0x24343f][i % 3]), { seg: 8 }); K.rod([sd * (W + 0.03), m - 0.06 - h * 0.45, s], [sd * (W + 0.03), m - 0.06 - h, s], 0.007, M.steel, { seg: 6 }); });
  T.rail(w0, b4 - 0.02, 1.78, 0.24, 0.05); for (const s of [9.7, 10.4, 11.1]) spot(K, M, sd * (tLin(s, 1.73) - 0.12), 1.729, s, 0.03);
  for (const [u, s] of [[2.5, 8.1], [2.45, 9.4], [2.5, 10.9]]) T.lamp(u, s); T.hatch(2.6, 3.1, 9.85, 10.35);
  // forward bulkhead, with the hatch to the locker in the bow
  T.bulk(b4, [[inner(b4), SOLE], [inner(b4), ceilY(b4)]], M.oak2); plate(K, [-2.92, 1.12, b4 - 0.014], [1, 0, 0], [0, 1, 0], rounded(0, 0.46, 0, 0.6, 0.02), 0.016, M.oak); K.rod([-2.52, 1.4, b4 - 0.034], [-2.52, 1.48, b4 - 0.034], 0.01, M.steel, { seg: 6 });
}

/** Front-loading machine let into a wall at u, showing towards dir. */
function washer(K, M, T, u, s, dir = 1) {
  const sd = T.H.sd, H = T.H; H.box(u - 0.01, u + dir * 0.014, s - 0.27, s + 0.27, SOLE + 0.08, SOLE + 0.86, M.white);
  K.add(new THREE.TorusGeometry(0.17, 0.018, 6, 24).rotateY(Math.PI / 2).translate(sd * (u + dir * 0.018), SOLE + 0.44, -s), M.steel); H.rod([u + dir * 0.012, SOLE + 0.44, s], [u + dir * 0.022, SOLE + 0.44, s], 0.16, M.darkGlass, { seg: 20 }); pic(K, M, 'audio', 't', sd * (u + dir * 0.0155), sd * dir, s - 0.04, s + 0.22, SOLE + 0.74, SOLE + 0.82);
}

/** Waterplane outlines just inside each hull: keeps the viewer's sea out of the cabins, whose soles are below the waterline. */
export function dryOutlines() {
  const ss = range(1.9, 12.4, 0.4);
  return [-1, 1].map((sd) => [...ss.map((s) => [sd * (C - wl(s) - 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C + wl(s) - 0.01), s])]);
}
