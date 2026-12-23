// The hulls. Starboard: the owner's cabin aft with its own stairs and a bathroom ahead of it, and a double forward with a narrow head
// in the bow. Port: a double aft, its head beside the passage, and the utility room forward. The order and the kind of rooms are
// published (NOTES.md); where each bulkhead stands is estimated.

import * as THREE from 'three';
import { Y, C, wl, tLin, COAM, SOLE, BED, ALC, LOW, DOOR, SIDE, PS, SA, SF, FWD, ceilY } from './lines.js';
import { PITW } from './hull.js';
import { tools } from './tools.js';
import { filletAll, lathe, plate, rounded, pic, soft, fronts, lamp, books, bowl } from '../cruisingcat48/parts.js';
import { range } from '../cruisingcat50/util.js';

const W = 1.88, FINE = 2.0, A0 = 2.25, BEDS = 1.52, ENDBED = 4.25, BEDTOP = Y.lounge - 0.06;     // inboard wall of the hull rooms, and where the hulls grow fine forward; after bulkhead; the sleeping alcoves' inboard end; ceiling under the sunbeds

export function buildCabins(K, M) { starboard(K, M); port(K, M); }

/** An after cabin, alike in both hulls as far as s 4.25: the berth lies fore and aft, reaching in under the cockpit's seats. */
function sleeping(K, M, T, sd, cloth, cushions) {
  const H = T.H;
  H.floor(BEDS, W, A0, ENDBED, BED, M.oak, { walk: false }); H.ceil(BEDS, COAM, A0, ENDBED, ALC, M.liner); H.wallU(BEDS, A0, ENDBED, BED, ALC, 1, M.liner); T.wall(COAM, A0, ENDBED, ALC, null, 1, M.liner);
  H.box(COAM - 0.02, COAM + 0.03, A0, ENDBED, ALC - 0.01, ALC + 0.06, M.oak); H.box(COAM - 0.06, COAM - 0.03, 2.6, 4.0, ALC - 0.012, ALC, M.lamp); T.wash(BEDS, 2.5, 4.1, BED + 0.6, ALC);
  H.wallS(ENDBED, BEDS, W, BED, ALC, -1, M.oak); H.wallS(ENDBED, COAM, W, ALC, ceilY(ENDBED), -1, M.oak); T.wall(W, A0, ENDBED, SOLE, BED, 1, M.oak);
  T.bulk(A0, [[W, SOLE], [W, BED], [BEDS, BED], [BEDS, ALC], [COAM, ALC], [COAM, ceilY(A0)]], M.liner2);
  T.bed({ u0: 1.6, u1: 3.22, s0: A0 + 0.02, s1: 4.18, uBase: W + 0.02, cloth, cushions });
  // shelf along the hull side with a fiddle, reading lights, books
  const uo = T.out(A0, 4.2, SOLE); H.box(3.25, uo, A0, 4.1, SOLE, 0.82, M.oak); H.box(3.23, T.out(A0, 4.2, 0.8), A0, 4.12, 0.82, 0.845, M.oak); H.box(3.235, 3.25, A0 + 0.04, 4.1, 0.845, 0.875, M.oak);
  T.rail(A0 + 0.02, 4.85, 0.98, 0.05); T.cornice(A0 + 0.02, 4.85); T.drape(2.5); T.drape(3.98);
  lamp(K, M, sd * 3.34, 0.845, 2.42, 0.7); books(K, M, sd * 3.42, 0.845, 3.4, sd, 5); T.reader(1.75, 1.18, A0 + 0.1, 1); T.socket('u', BEDS + 0.002, 1, 2.42, 0.95);
  for (const [u, s] of [[2.3, 2.6], [3.0, 3.6], [2.3, 4.05]]) T.lamp(u, s); T.hatch(2.92, 3.42, 2.7, 3.2);
}

function starboard(K, M) {
  const sd = 1, T = tools(K, M, sd), H = T.H, b1 = 5.72, b2 = 7.1, b3 = 10.22, b4 = 11.02;

  // ---- owner's cabin, to s 5.72, with the stairs at its forward end
  sleeping(K, M, T, sd, M.throwNavy, [M.pillowSea, M.pillowCream, M.pillowSea]);
  T.floor(W, A0, b1); T.ceil(COAM, A0, SA.s0); T.ceil(SIDE, SA.s0, b1); over(K, M, T, SA.s1 + 0.01, b1);
  T.wall(W, ENDBED, SA.s0 - 0.004, SOLE, null, 1, M.oak); T.kick(W, ENDBED, SA.s0, 1); H.wallS(SA.s0 - 0.006, W, 2.14, SOLE, Y.sole, 1, M.oak); T.wall(W + 0.24, SA.s1 + 0.004, b1, SOLE, LOW, 1, M.oak);
  T.mirror(W + 0.004, 4.4, 4.82, 0.5, 1.75, 1);
  // vanity with its mirror and stool, then a hanging locker opposite the stairs
  const vo = T.out(4.2, 4.98, SOLE); H.box(3.02, T.out(4.2, 4.98, 0.6), 4.24, 4.96, 0.6, 0.64, M.oak); H.box(3.1, vo, 4.26, 4.94, 0.46, 0.6, M.oak); fronts(H, M, 'u', 3.1, -1, [4.28, 4.92], [0.465, 0.595], M.oak, () => 'knob'); H.box(3.05, vo, 4.24, 4.27, SOLE, 0.6, M.oak);
  const cube = (d, y0, y1, m, r) => soft(K, filletAll([[2.6 + d, 4.42 + d], [2.98 - d, 4.42 + d], [2.98 - d, 4.8 - d], [2.6 + d, 4.8 - d]], 0.06), y0, y1, m, r); cube(0.03, SOLE, SOLE + 0.05, M.black, 0.01); cube(0, SOLE + 0.05, SOLE + 0.43, M.fabricDark, 0.04);
  lathe(K, 3.3, 0.64, 4.36, [[0.03, 0], [0.034, 0.09], [0.026, 0.1]], M.counter, 10); K.rbox(3.12, 3.34, 4.55, 4.85, 0.64, 0.652, M.satin(0x9ea3a8), 0.004); T.socket('u', T.out(4.3, 4.9, 0.8) - 0.003, -1, 4.42, 0.74);
  locker(K, M, T, 2.98, 5.0, b1 - 0.02);
  T.lamp(2.75, 4.7); T.lamp(2.7, 5.35); T.hatch(3.0, 3.35, 5.05, 5.4);
  T.bulk(b1, [[W, SOLE], [W, LOW], [SIDE, LOW], [SIDE, ceilY(b1)]], M.oak2, [[2.34, 2.92, DOOR]]);
  H.rbox(1.95, 2.3, b1 - 0.03, b1 - 0.004, 1.15, 1.6, M.black, 0.008); pic(K, M, 'tv', 's', b1 - 0.0315, -1, 1.96, 2.29, 1.16, 1.59);

  // ---- owner's bathroom: toilet inboard, basin outboard, the shower right across its forward end
  const a = b1 + 0.015; T.floor(W, a, b2, M.greige); T.ceil(SIDE, b1, b2); over(K, M, T, b1, b2, M.wet);
  T.wall(W, b1, b2, SOLE, LOW, 1, M.wet); H.wallS(a, W, 2.33, SOLE, LOW, 1, M.wet); H.wallS(a, SIDE, 2.94, DOOR + 0.026, ceilY(a), 1, M.wet); T.endWall(a, 2.94, 1, M.wet); T.endWall(b2 - 0.012, W, -1, M.wet); H.wallS(b2 - 0.013, W, SIDE, LOW - 0.01, LOW, -1, M.wet);
  T.toilet(1.96, 5.98, false); T.roll(W + 0.06, 0.6, 6.42, 1); T.vanity(3.0, 5.84, 6.48); { const u = T.out(5.9, 6.45, 1.55) - 0.03; H.box(u - 0.1, u, 5.86, 6.46, 1.6, 1.615, M.oak); T.mirror(u - 0.02, 5.9, 6.42, 1.02, 1.55); }
  T.duckboard(1.98, 3.36, 6.6, b2 - 0.05); T.showerHead(2.5, 6.84, [2.2, b2 - 0.012, -1]); T.glass(6.54, W, 2.42); T.glass(6.54, 2.98); T.towel(W + 0.004, 6.36, 1.25, 1, M.towel, 0.26);
  T.lamp(2.7, 6.1); T.lamp(2.7, 6.85); T.hatch(3.0, 3.35, 6.2, 6.55);
  T.bulk(b2, [[W, SOLE], [W, LOW], [SIDE, LOW], [SIDE, ceilY(b2)]], M.oak2);

  // ---- forward double: its own stairs, a locker, the berth set high and athwartships beneath the sunbed, and past its foot the head
  const c0 = b2 + 0.012, h0 = 8.72, h1 = 10.18, U0 = 1.06;
  T.floor(W, b2, h0); T.floor(FINE, h0, b3); T.ceil(SIDE, c0, SF.s1); T.ceil(SIDE, SF.s1, FWD); T.ceil(PITW, FWD, b3); over(K, M, T, SF.s1 + 0.01, FWD); H.wallS(FWD, W, PITW, BEDTOP, LOW, -1, M.oak); H.wallS(FWD, PITW, SIDE, LOW, ceilY(FWD), 1, M.liner);
  T.wall(W, SF.s1 + 0.004, h0 - 0.02, SOLE, BEDTOP, 1, M.oak); T.wall(W, FWD - 0.65, h0 - 0.02, BEDTOP, LOW, 1, M.oak); T.kick(W, SF.s1, h0, 1); H.wallS(SF.s1 + 0.006, W, 2.14, SOLE, LOW, -1, M.oak);
  fronts(H, M, 'u', W, 1, [SF.s1 + 0.03, 8.26, h0 - 0.05], [SOLE + 0.1, 0.9, 1.78], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true });
  H.floor(U0 - 0.02, FINE, h0 - 0.02, b3, BED, M.oak, { walk: false }); H.ceil(U0 - 0.02, PITW, FWD, b3, BEDTOP, M.liner); T.wall(PITW, FWD, b3, BEDTOP, null, 1, M.liner); H.wallU(U0 - 0.02, h0 - 0.02, b3, BED, BEDTOP, 1, M.liner); H.wallS(h0 - 0.02, U0 - 0.02, W, BED, BEDTOP, 1, M.oak); T.wall(FINE, h0 - 0.02, b3, SOLE, BED, 1, M.oak); H.wallS(h0 - 0.02, W, FINE, SOLE, BED, -1, M.oak);
  T.berth({ u0: U0, u1: 2.86, s0: h0, s1: h1, f0: 8.95, f1: 9.95, uBase: FINE, cloth: M.throw, cushions: [M.pillowTan, M.pillowCream, M.pillowTan] });
  T.wash(U0 - 0.018, 8.8, 10.1, BED + 0.7, BEDTOP - 0.04); T.reader(U0 + 0.1, 1.2, 8.9, 1); T.reader(U0 + 0.1, 1.2, 10.0, -1); T.socket('u', U0 - 0.017, 1, 9.45, 1.35); fronts(H, M, 'u', FINE, 1, [8.75, 9.45, 10.15], [SOLE + 0.09, BED - 0.03], M.oak, () => 'bar');
  locker(K, M, T, 2.98, c0, 7.95); H.box(3.05, T.out(7.95, 8.6, SOLE), 7.95, 8.6, SOLE, 0.78, M.oak); H.wallS(7.95, 3.05, T.out(7.95, 8.6, 0.3), 0.2, 0.78, 1, M.oak); H.box(3.03, T.out(7.95, 8.6, 0.8), 7.94, 8.62, 0.78, 0.805, M.oak); fronts(H, M, 'u', 3.05, -1, [7.97, 8.58], [SOLE + 0.1, 0.33, 0.77], M.oak, () => 'bar');
  lamp(K, M, 3.24, 0.805, 8.1, 0.8); bowl(K, M.wicker, 3.24, 0.805, 8.42, 0.09, 0.08); T.rail(8.62, b3, 0.98, 0.05); T.cornice(7.96, b3); T.drape(8.74); T.drape(10.1);
  for (const [u, s] of [[2.7, 7.5], [2.75, 8.3], [2.7, 9.9]]) T.lamp(u, s); T.hatch(2.6, 3.1, 8.75, 9.25);
  T.bulk(b3, [[FINE, SOLE], [FINE, BED], [U0 - 0.02, BED], [U0 - 0.02, BEDTOP], [PITW, BEDTOP], [PITW, ceilY(b3)]], M.oak2, [[2.5, 3.0, DOOR - 0.04]]);
  // the head in the bow: narrow, wet all over (the reviews call it cramped)
  const d0 = b3 + 0.014; T.floor(2.12, d0, b4, M.greige); T.ceil(2.06, d0, b4); T.wall(2.12, d0, b4, SOLE, null, 1, M.wet); T.endWall(d0, 3.02, 1, M.wet); H.wallS(d0, 2.1, 2.49, SOLE, ceilY(d0), 1, M.wet); T.bulk(b4, [[2.1, SOLE], [2.1, ceilY(b4)]], M.liner2);
  T.toilet(2.42, 10.5, true); H.box(2.13, 2.36, 10.42, 10.84, SOLE + 0.72, SOLE + 0.78, M.counter); T.basin(2.13, 2.35, 10.45, 10.8, SOLE + 0.78, 0.1); T.mirror(2.124, 10.46, 10.8, 1.05, 1.6, 1); K.rod([2.14, 0.92, 10.62], [2.24, 0.9, 10.62], 0.011, M.steel, { seg: 8 }); T.showerHead(2.75, 10.4); T.lamp(2.5, 10.75); T.hatch(2.5, 2.85, 10.38, 10.68);
}

/** The strip beneath the saloon's shelf and worktops, where the ceiling is lower. */
function over(K, M, T, a, b, mat = M.liner) { T.H.ceil(W, SIDE + 0.012, a, b, LOW, M.liner); T.wall(SIDE + 0.008, a, b, LOW, null, 1, mat); }

/** Hanging locker against the hull side. */
function locker(K, M, T, u, a, b) {
  const H = T.H; H.wallU(u, a, b, SOLE, ceilY((a + b) / 2) - 0.004, -1, M.oak); T.endWall(a, u, -1, M.oak); T.endWall(b, u, 1, M.oak); T.kick(u, a, b, -1);
  fronts(H, M, 'u', u, -1, [a + 0.015, (a + b) / 2, b - 0.015], [SOLE + 0.1, 0.92, ceilY((a + b) / 2) - 0.03], M.oak, (i, j) => (j ? (i ? 'barL' : 'barR') : null), { vert: true });
}

function port(K, M) {
  const sd = -1, T = tools(K, M, sd), H = T.H, b1 = 4.9, b2 = 6.2, b3 = 7.5, b4 = 10.2, uP = 2.56;

  // ---- after double
  sleeping(K, M, T, sd, M.throw, [M.pillowSage, M.pillowCream, M.pillowSage]);
  T.floor(W, A0, b1); T.ceil(COAM, A0, b1); T.wall(W, ENDBED, b1, SOLE, null, 1, M.oak); T.kick(W, ENDBED, b1, 1); locker(K, M, T, 2.98, 4.26, b1 - 0.015); T.lamp(2.5, 4.55);
  T.bulk(b1, [[W, SOLE], [W, LOW], [SIDE, LOW], [SIDE, ceilY(b1)]], M.oak2, [[1.94, 2.5, DOOR]]); T.mirror(W + 0.004, 4.4, 4.8, 0.5, 1.75, 1);

  // ---- passage under the settee's shelf, with the washing machine let into its inboard side; the head outboard of it
  T.floor(W, b1, b3); over(K, M, T, b1, PS.s0 - 0.01); T.ceil(SIDE, b1, b3); over(K, M, T, PS.s1 + 0.01, b3);
  T.wall(W, b1, PS.s0 - 0.004, SOLE, LOW, 1, M.oak); T.kick(W, b1, PS.s0, 1); H.wallS(PS.s0 - 0.006, W, 2.14, SOLE, Y.sole, 1, M.oak); T.wall(2.14, PS.s1 + 0.004, b3, SOLE, LOW, 1, M.oak);
  fronts(H, M, 'u', W, 1, [5.68, 6.18, 6.68], [SOLE + 0.1, 0.92, 1.8], M.oak, (i) => (i ? 'barL' : 'barR'), { vert: true });
  washer(K, M, T, W, 5.32);
  H.sheet(6.3, [[W, 1.86], [uP, 1.86], [uP, ceilY(6.3)], [SIDE, ceilY(6.3)], [SIDE, LOW], [W, LOW]], M.oak2);       // beam across the passage
  T.screen([uP, b1], [uP, 5.02], M.oak, M.wet); T.screen([uP, 5.02], [uP, 5.54], M.oak, M.wet, DOOR); T.screen([uP, 5.54], [uP, b2], M.oak, M.wet); for (const s of [5.02, 5.54]) H.box(uP - 0.025, uP + 0.025, s - 0.014, s + 0.014, SOLE, DOOR, M.oak);
  T.endWall(b1 + 0.014, uP, 1, M.wet); T.endWall(b2 - 0.012, uP, -1, M.wet); T.endWall(b2, uP, 1, M.oak);
  T.floor(uP + 0.015, b1 + 0.014, b2 - 0.012, M.greige, SOLE + 0.008);
  T.vanity(3.04, 4.98, 5.36); { const u = T.out(5.0, 5.36, 1.55) - 0.03; T.mirror(u - 0.02, 5.0, 5.34, 1.02, 1.55); } T.toilet(3.0, 5.52, false); T.roll(uP + 0.08, 0.6, 5.68, 1);
  T.duckboard(uP + 0.06, 3.36, 5.92, b2 - 0.05); T.showerHead(2.95, 6.05, [2.95, b2 - 0.012, -1]); T.glass(5.88, 2.6, 2.98); T.towel(uP + 0.016, 5.72, 1.25, 1, M.towel, 0.2);
  T.lamp(3.0, 5.35); T.hatch(3.0, 3.35, 5.0, 5.35); T.lamp(2.15, 5.3, LOW); T.lamp(2.15, 6.45, LOW);
  locker(K, M, T, 3.0, b2 + 0.02, b3 - 0.02); T.lamp(2.7, 6.9);
  T.bulk(b3, [[W, SOLE], [W, LOW], [SIDE, LOW], [SIDE, ceilY(b3)]], M.oak2, [[2.24, 2.84, DOOR]]);

  // ---- utility room: an L of worktop, washing machine and dryer, lockers, a workbench with its tools
  const m = 1.44, top = SOLE + 0.92; T.floor(W, b3, 9.1); T.floor(FINE, 9.1, b4); T.ceil(SIDE, b3, FWD); T.ceil(PITW, FWD, b4); over(K, M, T, b3, FWD); H.ceil(W, PITW, FWD, b4, BEDTOP, M.liner); T.wall(PITW, FWD, b4, BEDTOP, null, 1, M.liner); H.wallS(FWD, W, PITW, BEDTOP, LOW, -1, M.liner); H.wallS(FWD, PITW, SIDE, LOW, ceilY(FWD), 1, M.liner);
  T.wall(W, b3, 9.1, SOLE, BEDTOP, 1, M.liner); T.wall(FINE, 9.1, b4, SOLE, BEDTOP, 1, M.liner); H.wallS(9.1, W, FINE, SOLE, BEDTOP, -1, M.liner); T.wall(W, b3, FWD, BEDTOP, LOW, 1, M.liner); T.kick(W, b3, 9.1, 1);
  const uw = 2.92, run = (s) => Math.min(tLin(s, top) - 0.015, 3.6), ss = range(7.6, b4 - 0.02, 0.4);
  H.wallU(uw, 7.6, 9.42, SOLE, top - 0.035, -1, M.white); H.wallS(7.6, uw, T.out(7.6, 7.7, SOLE), SOLE, top - 0.035, -1, M.white);
  K.band(ss.map((s) => [sd * (uw - 0.025), top, s]), ss.map((s) => [sd * run(s), top, s]), M.counter, { face: [0, 1, 0] }); H.box(uw - 0.027, uw - 0.0, 7.59, 9.42, top - 0.036, top - 0.0005, M.counter); H.wallS(7.6, uw - 0.02, run(7.6), top - 0.036, top, -1, M.counter);
  H.box(FINE + 0.01, uw - 0.02, 9.42, b4 - 0.012, SOLE, top - 0.036, M.white); H.box(FINE + 0.005, uw - 0.024, 9.4, b4 - 0.012, top - 0.036, top, M.counter);
  fronts(H, M, 'u', uw, -1, [8.88, 9.4], [SOLE + 0.1, 0.3, 0.55, top - 0.045], M.oak, () => 'bar'); fronts(H, M, 's', 9.42, -1, [FINE + 0.03, 2.45, uw - 0.03], [SOLE + 0.1, top - 0.045], M.oak, (i) => (i ? 'barL' : 'barR')); 
  for (const s of [7.92, 8.54]) washer(K, M, T, uw, s, -1);
  // on the bench: vice, tool roll, folded linen; over it an open shelf with bins, and tools on the inboard wall
  const vt = sd * 2.35; K.rbox(vt - 0.09, vt + 0.09, 9.5, 9.62, top, top + 0.1, M.satin(0x37506b), 0.015); K.box(vt - 0.09, vt + 0.09, 9.44, 9.48, top + 0.02, top + 0.11, M.steel); K.rod([vt, top + 0.05, 9.36], [vt, top + 0.05, 9.5], 0.012, M.steel, { seg: 8 }); K.rod([vt - 0.07, top + 0.05, 9.37], [vt + 0.07, top + 0.05, 9.37], 0.006, M.steel, { seg: 6 });
  for (let i = 0; i < 3; i++) K.rbox(sd * 3.08, sd * 3.36, 8.95, 9.3, top + i * 0.05, top + 0.048 + i * 0.05, [M.towel, M.linen, M.throw][i], 0.018);
  for (const yS of [1.62]) { H.box(3.18, T.out(7.7, 9.2, yS) + 0.02, 7.62, 9.3, yS, yS + 0.022, M.oak); for (const [i, s] of [7.72, 8.12, 8.52, 8.92].entries()) K.rbox(sd * 3.2, sd * 3.46, s, s + 0.32, yS + 0.022, yS + 0.2, i % 2 ? M.wicker : M.satin(0x9ea8ae), 0.02); }
  H.box(W + 0.002, W + 0.014, 7.75, 9.05, 0.95, m, M.oak); [0.28, 0.22, 0.3, 0.18, 0.25, 0.2].forEach((h, i) => { const s = 7.9 + i * 0.19; K.rod([sd * (W + 0.03), m - 0.06, s], [sd * (W + 0.03), m - 0.06 - h * 0.45, s], 0.014, M.satin([0xa5281f, 0xb58a2a, 0x24343f][i % 3]), { seg: 8 }); K.rod([sd * (W + 0.03), m - 0.06 - h * 0.45, s], [sd * (W + 0.03), m - 0.06 - h, s], 0.007, M.steel, { seg: 6 }); });
  for (const [u, s] of [[2.65, 7.9], [2.65, 8.5], [2.65, 9.9]]) T.lamp(u, s); T.hatch(2.6, 3.1, 8.75, 9.25); T.cornice(7.6, b4);
  // forward bulkhead, with the watertight hatch to the locker in the bow
  T.bulk(b4, [[FINE, SOLE], [FINE, BEDTOP], [PITW, BEDTOP], [PITW, ceilY(b4)]], M.liner2); plate(K, [-2.86, 0.98, b4 - 0.014], [1, 0, 0], [0, 1, 0], rounded(0, 0.5, 0, 0.62, 0.08), 0.02, M.gel); for (const yy of [1.12, 1.42]) K.rod([-2.42, yy, b4 - 0.04], [-2.42, yy + 0.08, b4 - 0.04], 0.01, M.steel, { seg: 6 });
}

/** Front-loading machine let into a wall at u, showing towards dir. */
function washer(K, M, T, u, s, dir = 1) {
  const sd = T.H.sd, H = T.H; H.box(u - 0.01, u + dir * 0.014, s - 0.27, s + 0.27, SOLE + 0.08, SOLE + 0.86, M.white);
  K.add(new THREE.TorusGeometry(0.17, 0.018, 6, 24).rotateY(Math.PI / 2).translate(sd * (u + dir * 0.018), SOLE + 0.44, -s), M.steel); H.rod([u + dir * 0.012, SOLE + 0.44, s], [u + dir * 0.022, SOLE + 0.44, s], 0.16, M.darkGlass, { seg: 20 }); pic(K, M, 'audio', 't', sd * (u + dir * 0.0155), sd * dir, s - 0.04, s + 0.22, SOLE + 0.74, SOLE + 0.82);
}

/** Waterplane outlines just inside each hull: keeps the viewer's sea out of the cabins, whose soles are below the waterline. */
export function dryOutlines() {
  const ss = range(1.9, 11.2, 0.4);
  return [-1, 1].map((sd) => [...ss.map((s) => [sd * (C - wl(s) - 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C + wl(s) - 0.01), s])]);
}
