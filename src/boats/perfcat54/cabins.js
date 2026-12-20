// Hull accommodation, from the builder's hull plans:
//   port:      owner's cabin, landing with the companionway, office and dressing, bathroom forward
//   starboard: guest cabin aft and landing with the laundry (these depend on the galley above them: see
//              aftcabin.js here and in ../perfcat54l/), separate WC, shower room, guest cabin forward
// u is |t|, the distance from the boat's centreline, so one description serves either side.
//
// The hulls run under the nacelle furniture, as on the real boat: the owner's berth head is
// below the pilot berth, the guest berth runs under the galley or the settee, and the separate WC's
// basin is in a niche below the forward cockpit seat.

import { Y, OPENINGS, WRAP, tLin, tLinIn, tWing } from './lines.js';
import { CABIN_AFT } from './hull.js';
import { range, uniq, flat, walkRect, walk, plank, rect } from './util.js';
import { tint, decal, rectOn, rrect, facing, frame, slab, plate, stub, tube, soft, pad, downlight, ceilHatch, reader, fan, portlight, extinguisher, bottle, cup, basin, trough, wallTap, tap, showerSet, rainHead, toilet, towel, skin, ring, disc } from './bits.js';
import { fronts, mattress, cover, folded, cushioned, book, sockets, bowl } from './furniture.js';

export const F = Y.hull, BED = Y.bed, LOW = Y.low, MID = Y.mid, FWD = 2.1;
export const A0 = CABIN_AFT + 0.03;   // after end of the cabins
export const S1 = 6.25, S2 = 6.97;    // bulkheads either side of the port companionway (S2 to starboard too)
const S3 = 9.35;                      // bulkhead forward of the hull passage
const CASE = [2.893, 3.007];          // daggerboard cases, inner and outer face (|t|): the passage walls are flush with them
const TREADS = [1.65, 1.92, 2.17];    // where the companionway treads start (|t|)

/** `V` describes the version: see assemble.js. */
export function buildCabins(K, M, W, V) {
  port(K, M, W, tools(K, M, W, -1, V.stairs.port));
  starboard(K, M, W, tools(K, M, W, 1, V.stairs.stbd), V);
}

function tools(K, M, W, sd, stair) {
  const H = K.side(sd), [S1, S2] = stair.s, sa = S1 + 0.11, sb = S2 - 0.09;
  const t = {
    K, H, sd,
    /** Visible floor from u out to the hull lining. */
    floor(u, s0, s1, mat = W.floor, y = F) {
      const ss = range(s0, s1, 0.4);
      K.band(ss.map((s) => [sd * Math.max(u, tWing(s, y) + 0.02), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { face: [0, 1, 0] });
    },
    walk: (u0, u1, s0, s1, y = F) => walkRect(K, sd * u0, sd * u1, s0, s1, y),
    ceil(u, s0, s1, y) {
      const ss = uniq([...range(s0, s1, 0.4), ...[10.56, 10.58].filter((s) => s > s0 && s < s1)]); // the hull parts from the bridgedeck here
      K.band(ss.map((s) => [sd * (s < 10.57 ? u : Math.max(u, tLinIn(s, y) - 0.03)), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.03), y, s]), W.ceiling, { face: [0, -1, 0] });
    },
    /**
     * Transverse bulkhead from an inboard profile [[u, y] bottom..top] out to the lining,
     * with framed doorways [u0, u1, height].
     */
    bulk(s, inner, mat = W.cabin, doors = []) {
      const a = inner[0][1], b = inner[inner.length - 1][1], pts = inner.slice();
      for (let i = 8; i >= 0; i--) { const y = a + ((b - a) * i) / 8; pts.push([tLin(s, y) + 0.03, y]); }
      H.sheet(s, pts, mat, { holes: doors.map(([p, q, h]) => [[p, a + 0.01], [q, a + 0.01], [q, h], [p, h]]) });
      for (const [p, q, h] of doors) {
        for (const u of [p, q]) H.box(u - 0.025, u + 0.025, s - 0.035, s + 0.035, a, h, W.trim);
        H.box(p - 0.025, q + 0.025, s - 0.035, s + 0.035, h, h + 0.05, W.trim);
      }
    },
    lamp: (u, s, y) => downlight(K, M, sd * u, y - 0.002, s),
    /** Panel facing outboard at constant u. */
    face: (u, s0, s1, y0, y1, mat, o) => H.wallU(u, s0, s1, y0, y1, 1, mat, o),
    /** Open shelves with charcoal edges, facing outboard (dir 1) or inboard (-1). */
    shelves(u, s0, s1, ys, dir) {
      for (const y of ys) H.box(u, u + dir * 0.03, s0, s1, y - 0.045, y, W.trim);
    },
    /** Cabinet front on a wall at constant u, or at constant s: cells count from the lower left corner as you face it (see fronts). */
    frontU: (mat, u, s0, s1, y0, h, dir, cells, o) => { const side = facing(sd, dir); fronts(K, W, mat, [sd * u, y0, side === '+t' ? s0 : s1], side, s1 - s0, h, cells, o); },
    frontS: (mat, s, u0, u1, y0, h, dir, cells, o) => { const ts = [sd * u0, sd * u1]; fronts(K, W, mat, [dir > 0 ? Math.max(...ts) : Math.min(...ts), y0, s], dir > 0 ? 'fwd' : 'aft', u1 - u0, h, cells, o); },
    /** The side of a surface that faces outboard (1) or inboard (-1). */
    side: (dir) => facing(sd, dir),
    at: (u, y, s) => [sd * u, y, s],
    /** Joint in a ceiling, fore and aft at u or across at s: mid grey, so that close overhead it reads as a shadow gap, not a black line. */
    seamU: (u, s0, s1, y) => H.box(u - 0.003, u + 0.003, s0, s1, y - 0.0025, y + 0.004, W.joint),
    seamS: (s, u0, u1, y) => H.box(u0, u1, s - 0.003, s + 0.003, y - 0.0025, y + 0.004, W.joint),
    hatch: (u, s, y, w) => ceilHatch(K, M, W, sd * u, y, s, w, w),
    /** Pillow lying flat (middle u, s) and cushion leaning against what is inboard, aft or forward of it. */
    pillow: (u, s, w, l, turn = 0) => pad(K, W, W.sheet, [sd * u, BED + 0.192, s], 'up', w, l, 0.16, { turn }),
    prop: (mat, u, s, w, h, way, o = {}) => pad(K, W, mat, [sd * u, BED + 0.2 + h * 0.46, s], way === 'out' ? facing(sd, 1) : way, w, h, o.d || 0.15, { lean: o.lean ?? 18, turn: o.turn, cell: o.cell }),
    /** Rolled blind along the top of the hull window, and small round lamps on the lining above it. */
    blind(s0, s1) { const y = 1.748; tube(K, W.sheet, range(s0, s1, 0.5).map((s) => [sd * (tLin(s, y) - 0.022), y, s]), 0.017, { n: 10, seg: 7 }); for (const s of [s0, s1]) K.rod([sd * (tLin(s, y) - 0.022), y, s - 0.006], [sd * (tLin(s, y) - 0.022), y, s + 0.006], 0.023, W.trim, { seg: 10 }); },
    spots(ss, y = 1.815) { for (const s of ss) { const t = sd * (tLin(s, y) - 0.001); stub(K, M.alu, [t, y, s], facing(sd, -1), 0.032, 0.008, { seg: 14 }); stub(K, M.lamp, [t - sd * 0.008, y, s], facing(sd, -1), 0.02, 0.0015, { seg: 10 }); } },
    /** Square floor drain with its slotted cover. */
    drain(u, s) { const y = F + 0.013; H.box(u - 0.15, u + 0.15, s - 0.15, s + 0.15, y - 0.005, y + 0.002, M.alu); H.box(u - 0.138, u + 0.138, s - 0.138, s + 0.138, y, y + 0.004, M.black); },
    /** Daggerboard case, through from sole to deck, with strips on its corners except those [u, s] where a wall runs on flush. */
    trunk(u0, u1, top, flush) { H.box(u0, u1, 7.55, 8.35, F, top, W.cabin); for (const u of [u0, u1]) for (const s of [7.55, 8.35]) if (!flush.some(([a, b]) => a === u && b === s)) H.box(u - 0.006, u + 0.006, s - 0.006, s + 0.006, F, top, W.joint); },
  };

  // ---- companionway: three treads between the saloon sole and the hull sole
  const rise = (Y.sole - F) / 4, e = [...TREADS, 2.42], [a, b] = [S1 + 0.01, S2 - 0.01];
  for (let i = 0; i < 3; i++) {
    const y = Y.sole - rise * (i + 1);
    H.box(e[i] - 0.005, e[i + 1] + 0.02, a, b, y - 0.04, y, W.floor); H.box(e[i + 1] + 0.004, e[i + 1] + 0.023, a, b, y - 0.042, y + 0.003, W.trim); // dark nosing
    H.wallU(e[i] - 0.004, a, b, y, y + rise - (i ? 0.04 : 0), 1, W.cabin);
    t.walk(e[i] - 0.06, e[i + 1] + 0.02, sa, sb, y);
  }
  H.wallU(e[3], a, b, F, F + rise - 0.04, 1, W.cabin);
  H.box(1.6, 1.66, S1 + 0.02, S2 - 0.02, Y.sole - 0.05, Y.sole + 0.004, W.trim);
  // cheeks, up to the saloon sole
  const cheek = [[1.6, 0.64], [2.1, 0.46], [2.26, F], [2.5, F], [2.5, Y.sole], [1.6, Y.sole]];
  for (const s of [S1 + 0.012, S2 - 0.012]) H.sheet(s, cheek, W.cabin);
  // landing between the two bulkheads
  t.floor(2.3, S1, S2);
  t.ceil(2.6, S1, S2, MID);
  H.wallU(2.6, S1, S2, MID, Y.sill, -1, W.cabin);
  t.lamp(2.9, (S1 + S2) / 2, MID);
  t.walk(2.44, stair.landing, sa, sb);
  H.rod([2.46, 0.95, stair.rail], [1.7, 1.95, stair.rail], 0.018, W.trim, { seg: 10 }); { const k = stair.rail > (S1 + S2) / 2 ? S2 : S1; for (const [u, y] of [[2.35, 1.095], [1.81, 1.805]]) H.rod([u, y, stair.rail], [u, y - 0.03, k], 0.009, W.trim); } // handrail
  for (const y of [0.42, 0.72]) stub(K, M.lamp, [sd * 2.1, y + 0.2, S1 + 0.013], 'fwd', 0.018, 0.004, { seg: 10 }); // step lights
  return t;
}

const joint = (K, W, sd, u, s0, s1, y) => K.box(sd * u, sd * (u + 0.012), s0, s1, y, y + 0.012, W.trim);

// ------------------------------------------------------------------ owner's hull

function port(K, M, W, T) {
  const { H, sd, at } = T;

  // --- cabin, s 2.87 .. 6.25
  T.floor(2.3, A0, S1);
  T.ceil(1.5, A0 + 0.2, 5.3, LOW); T.ceil(2.3, 5.3, S1, LOW); T.seamU(2.3, A0 + 0.2, S1, LOW); T.seamS(4.95, 1.52, 3.85, LOW); T.seamU(3.0, A0 + 0.2, S1, LOW);
  H.ceil(1.5, 2.7, A0, A0 + 0.2, LOW, W.ceiling); T.ceil(2.7, A0, A0 + 0.2, 1.76);
  H.wallS(A0 + 0.2, 2.7, 3.9, 1.76, LOW, 1, W.cabin); H.wallU(2.7, A0, A0 + 0.2, 1.76, LOW, -1, W.cabin);
  aftWall(T, M, W, [[1.5, BED - 0.1], [1.5, LOW]]);
  // berth head: alcove under the pilot berth, walnut with a lit ledge, paler lining above
  T.face(1.515, A0, 5.3, BED - 0.1, 1.2, W.walnut); T.face(1.515, A0, 5.3, 1.2, LOW, W.lining); joint(K, W, sd, 1.515, A0, 5.28, 1.232);
  H.box(1.515, 1.57, A0, 5.28, 1.17, 1.2, W.walnut); H.box(1.52, 1.535, A0 + 0.04, 5.24, 1.2, 1.208, M.lamp); for (const s of [3.55, 4.28]) H.box(1.514, 1.518, s - 0.002, s + 0.002, BED, 1.17, W.trim);
  for (const [s, d] of [[3.3, -1], [4.75, 1]]) reader(K, M, at(1.515, 1.46, s), T.side(1), d, 0.26);
  sockets(K, W, at(1.515, 1.36, 3.06), T.side(1)); sockets(K, W, at(1.515, 1.36, 4.98), T.side(1)); H.wallS(5.3, 1.5, 2.3, BED - 0.1, LOW, -1, W.cabin); fan(K, M, W, at(1.75, 1.62, 5.3), 'aft');
  // berth, athwartships: 1.60 x 2.00 m
  H.box(1.5, 2.3, 3.14, 4.82, BED - 0.08, BED, W.walnut); H.box(2.3, 3.5, 3.17, 4.75, F, BED - 0.14, W.walnut); H.box(2.28, 2.5, 4.74, 4.83, F, BED - 0.14, W.walnut); H.box(2.28, 2.308, 4.74, 4.82, F, BED - 0.02, W.walnut); H.rbox(1.6, 3.56, 3.13, 4.8, BED - 0.15, BED + 0.02, W.walnut, 0.03);
  T.frontS(W.walnut, 4.752, 2.52, 3.48, 0.07, 0.53, 1, [[0, 0.48, 0, 0.53, 'u'], [0.48, 0.96, 0, 0.53, 'u']]); H.box(2.52, 3.48, 4.745, 4.753, F, 0.07, W.trim);
  mattress(K, W, sd * 1.58, sd * 3.54, 3.17, 4.77, BED + 0.01); const lay = (a, b) => [sd * b, a];
  cover(K, W.sheet, 3.17, 4.77, 2.2, 3.545, BED + 0.2, lay, { drop: 0.1, lift: 0.014, seed: 3 }); cover(K, W.sheet, 3.17, 4.77, 2.1, 2.42, BED + 0.2, lay, { drop: 0.1, lift: 0.028, seed: 5 }); // sheet, its edge turned back
  cover(K, W.throw, 3.17, 4.77, 2.78, 3.34, BED + 0.2, lay, { drop: 0.24, lift: 0.038, seed: 2 }); // quilted: stands clear of the sheet's creases
  T.pillow(1.85, 3.58, 0.42, 0.66, 2); T.pillow(1.85, 4.36, 0.42, 0.66, -2);
  T.prop(W.rust, 2.0, 3.56, 0.52, 0.4, 'out', { turn: 3 }); T.prop(W.rust, 2.0, 4.38, 0.52, 0.4, 'out', { turn: -3 }); T.prop(null, 2.15, 3.97, 0.46, 0.3, 'out', { cell: 'stripe', d: 0.13 });
  H.box(2.3, 3.5, A0, 3.15, F, BED + 0.06, W.walnut); H.box(1.5, 2.3, A0, 3.15, BED - 0.08, BED + 0.06, W.walnut); book(K, W, sd * 1.8, BED + 0.06, 3.01, 0.2, 0.15, 0.1); cup(K, W, sd * 2.05, BED + 0.06, 3.0, 'white');
  plank(H, W, rect(3.52, tLin(3.3, 0.55) - 0.01, A0, 4.77), 0.5, 0.55);                 // ledge at the berth foot
  H.wallS(A0, 3.48, tLin(A0, 0.6) + 0.02, 0.5, BED - 0.1, 1, W.cabin);                   // wall behind it, below the berth line
  H.box(1.52, 2.3, 4.81, 5.28, BED - 0.08, BED + 0.28, W.walnut); H.box(2.28, 2.31, 4.81, 5.28, F, BED + 0.3, W.walnut);
  T.frontU(W.walnut, 2.31, 4.83, 5.27, 0.05, BED + 0.23, 1, [[0, 0.44, 0.52, BED + 0.23, 'u'], [0, 0.44, 0, 0.52, 'u']], { d: 0.008 }); H.prism(rrect(1.52, 2.32, 4.8, 5.285, 0.015), BED + 0.28, BED + 0.3, W.walnutF);
  bottle(K, M, W, sd * 1.7, BED + 0.3, 5.1, 'glass', 0.03, 0.19); cup(K, W, sd * 1.82, BED + 0.3, 5.14, 'glass');
  // lockers inboard, with mirror doors over; seat outboard
  H.box(2.29, 2.31, 5.28, S1, F, LOW, W.trim);
  T.frontU(W.walnut, 2.312, 5.29, S1 - 0.01, 0.05, 0.79, 1, [[0, 0.475, 0, 0.79, 'u'], [0.475, 0.95, 0, 0.79, 'u']]); T.frontU(W.mirror, 2.312, 5.29, S1 - 0.01, 0.86, LOW - 0.875, 1, [[0, 0.475, 0, LOW - 0.875, ''], [0.475, 0.95, 0, LOW - 0.875, '']]);
  H.box(3.34, tLin(5.4, 0.1) - 0.02, 5.3, 6.2, 0.06, 0.38, W.walnut); H.box(3.36, tLin(5.4, 0.1) - 0.02, 5.3, 6.2, F, 0.06, W.trim); T.frontU(W.walnut, 3.34, 5.3, 6.2, 0.06, 0.31, -1, [[0, 0.45, 0, 0.31, 'u'], [0.45, 0.9, 0, 0.31, 'u']], { d: 0.008 });
  cushioned(K, W, W.cream, sd * 3.32, sd * (tLin(5.4, 0.45) - 0.01), 5.3, 6.2, 0.385, 0.49); folded(K, W.throw, sd * 3.66 - 0.11, sd * 3.66 + 0.11, 5.36, 5.68, 0.492);
  T.hatch(3.28, 4.1, LOW, 0.56); T.hatch(3.33, 5.6, LOW, 0.42); T.blind(3.15, 4.9); T.spots([3.35, 4.75, 5.95]);
  T.lamp(2.65, 5.6, LOW); T.lamp(2.0, 3.6, LOW); T.lamp(2.0, 4.5, LOW); T.lamp(2.65, 3.35, LOW);
  T.bulk(S1, [[2.2, F], [2.2, MID]], W.cabin, [[2.64, 3.32, 1.82]]); plate(K, W, 'twin', at(3.44, 1.12, S1), 'aft', 0.075, 0.075, 0.008); plate(K, W, 'thermo', at(3.44, 1.22, S1), 'aft', 0.075, 0.075, 0.008, 'black'); plate(K, W, 'louvre', at(3.52, 1.72, S1), 'aft', 0.2, 0.13, 0.008);
  T.walk(2.45, 3.22, 4.95, 6.17); T.walk(2.76, 3.2, 6.1, 6.45);

  // --- landing: tall locker outboard, shelves with dark edges over it
  H.box(3.6, tLin(6.6, 0) - 0.01, S1 + 0.02, S2 - 0.02, F, 1.12, W.walnut); H.box(3.58, tLin(6.6, 1.12) - 0.01, S1 + 0.02, S2 - 0.02, 1.12, 1.16, W.trim);
  T.frontU(W.walnut, 3.6, S1 + 0.03, S2 - 0.03, 0.06, 1.06, -1, [[0, 0.33, 0, 1.06, 'r'], [0.33, 0.66, 0, 1.06, 'l']]); H.box(3.592, 3.6, S1 + 0.03, S2 - 0.03, F, 0.06, W.trim);
  for (const y of [1.46, 1.74]) { H.box(3.68, tLin(6.6, y) - 0.005, S1 + 0.02, S2 - 0.02, y - 0.025, y, W.cabin); H.box(3.665, 3.682, S1 + 0.02, S2 - 0.02, y - 0.03, y + 0.02, W.trim); }
  books(K, W, sd, 3.72, 6.31, 6.6, 1.16, 0.21); books(K, W, sd, 3.73, 6.55, 6.9, 1.46, 0.2); bottle(K, M, W, sd * 3.76, 1.16, 6.74, 'straw', 0.04, 0.12); folded(K, W.denim, sd * 3.78 - 0.07, sd * 3.78 + 0.07, 6.32, 6.5, 1.46, 3, 0.03);
  extinguisher(K, M, W, sd * 3.52, 0.28, S2 - 0.07);
  T.bulk(S2, [[2.27, F], [2.27, MID]], W.cabin, [[2.64, 3.36, 1.86]]);
  T.walk(2.76, 3.24, 6.75, 7.2);

  // --- office and dressing, s 6.97 .. 9.35
  T.floor(2.3, S2, S3); T.ceil(2.3, S2, S3, MID); T.seamS(8.32, 2.36, 3.8, MID); T.seamU(3.03, 8.36, S3, MID);
  // lockers inboard: walnut drawers below, plain and mirrored doors above, dark uprights between
  H.box(2.34, 2.36, S2, S3, F, MID, W.trim); const cs = [[7.0, 7.99], [8.01, 8.66], [8.68, 9.32]];
  for (const [a, b] of cs) { const w = b - a; T.frontU(W.walnut, 2.362, a, b, 0.05, 0.79, 1, [[0, w, 0.54, 0.79, 'u'], [0, w, 0.28, 0.54, 'u'], [0, w, 0, 0.28, 'u']]); }
  T.frontU(W.walnut, 2.362, 7.0, 7.99, 0.9, MID - 0.905, 1, [[0, 0.495, 0, MID - 0.905, 'd'], [0.495, 0.99, 0, MID - 0.905, 'd']]); for (const [a, b] of cs.slice(1)) T.frontU(W.mirror, 2.362, a, b, 0.9, MID - 0.905, 1, [[0, b - a, 0, MID - 0.905, '']]);
  plank(H, W, rect(2.34, 2.41, S2, S3), 0.85, 0.89);
  // L-shaped desk around the daggerboard case, its dark upstand along the hull, stool
  const desk = [[3.42, 6.99], [3.42, 7.52], [3.36, 7.6], [3.04, 7.64], [3.04, 8.3], [tLin(8.3, 0.74) - 0.01, 8.3], [tLin(7.6, 0.74) - 0.01, 7.6], [tLin(6.99, 0.74) - 0.01, 6.99]];
  plank(H, W, desk, 0.7, 0.74); { const e = [7.0, 7.4, 7.85, 8.3]; K.band(e.map((s) => [sd * (tLin(s, 0.74) - 0.02), 0.735, s]), e.map((s) => [sd * (tLin(s, 0.8) - 0.018), 0.81, s]), W.trim, { face: [-sd, 0, 0] }); K.band(e.map((s) => [sd * (tLin(s, 0.8) - 0.018), 0.81, s]), e.map((s) => [sd * tLin(s, 0.8), 0.81, s]), W.trim, { face: [0, 1, 0] }); }
  H.rod([3.18, 0.03, 7.3], [3.18, 0.41, 7.3], 0.185, W.cream, { seg: 24 }); H.rod([3.18, F, 7.3], [3.18, 0.03, 7.3], 0.16, W.trim, { seg: 20 }); H.rod([3.18, 0.415, 7.3], [3.18, 0.49, 7.3], 0.2, W.cream, { seg: 24 }); for (const y of [0.42, 0.485]) tint(ring(K, W.print, at(3.18, y, 7.3), 'up', 0.199, 0.0045, 28, 4), 'cream');
  decal(K, W, 'page', [[-0.14, -0.1], [0.14, -0.1], [0.14, 0.1], [-0.14, 0.1]].map(([a, b]) => at(3.56 + a * sd, 0.7415, 7.28 + b))); cup(K, W, sd * 3.62, 0.74, 7.54, 'orange'); books(K, W, sd, 3.5, 7.98, 8.28, 0.74, 0.22, 'aft');
  reader(K, M, at(3.45, 1.28, S2 + 0.03), 'fwd', sd, 0.28); sockets(K, W, at(3.55, 0.9, S2 + 0.005), 'fwd');
  T.trunk(...CASE, MID, [[CASE[0], 8.35]]);
  // wardrobe outboard, its after side fitted with framed shelves over the desk
  // (its front runs on from the face of the daggerboard case, slanting out to the bathroom door, so that the case does not stand out into the passage)
  const wa = [CASE[0], 8.35], wl = Math.hypot(3.16 - wa[0], S3 - wa[1]), turn = sd * Math.atan2(3.16 - wa[0], S3 - wa[1]), add = K.add;
  K.add = (g, mat, o) => add.call(K, g.translate(-sd * wa[0], 0, wa[1]).rotateY(-turn).translate(sd * wa[0], 0, -wa[1]), mat, o);
  H.wallU(wa[0] + 0.002, wa[1], wa[1] + wl, F, MID, -1, W.trim); T.frontU(W.walnut, wa[0], wa[1] + 0.01, wa[1] + wl - 0.03, 0.05, MID - 0.07, -1, [[0, wl / 2 - 0.02, 0, MID - 0.07, 'r'], [wl / 2 - 0.02, wl - 0.04, 0, MID - 0.07, 'l']]);
  delete K.add;
  T.bulk(8.32, [[CASE[1] - 0.01, F], [CASE[1] - 0.01, MID]]);
  for (const y of [1.15, 1.45, 1.75]) { H.box(3.2, 3.8, 8.16, 8.32, y - 0.03, y, W.walnut); H.box(3.2, 3.8, 8.15, 8.162, y - 0.034, y + 0.006, W.trim); }
  for (const u of [3.195, 3.81]) H.box(u - 0.01, u + 0.01, 8.15, 8.32, 1.1, MID, W.trim);
  books(K, W, sd, 3.24, 3.52, 8.2, 1.15, 0.22, 'aft', 1); books(K, W, sd, 3.45, 3.78, 8.2, 1.45, 0.2, 'aft', 1); bottle(K, M, W, sd * 3.3, 1.45, 8.24, 'teal', 0.04, 0.13); folded(K, W.throw, sd * 3.42 - 0.12, sd * 3.42 + 0.12, 8.18, 8.31, 1.75, 3, 0.03);
  T.lamp(2.65, 7.4, MID); T.lamp(2.75, 8.8, MID); T.lamp(3.4, 7.6, MID); T.spots([7.2, 8.1]);
  T.bulk(S3, [[2.27, F], [2.27, MID]], W.cabin, [[2.58, 3.12, 1.86]]);
  T.walk(2.47, 3.3, 7.06, 7.1); T.walk(2.47, 2.82, 7.06, 9.28); T.walk(2.47, 3.08, 8.45, 9.28); T.walk(2.7, 3.0, 9.2, 9.55);

  bathroom(K, M, W, T);
}

/** A run of books: along s at depth u, or ('aft') along u facing aft at s. */
function books(K, W, sd, a, b, c, y, h, way, across) {
  if (across) { const p = [sd * a, sd * b].sort((x, z) => x - z); tint(K.box(p[0], p[1], c, c + 0.1, y, y + h * 0.8, W.print), 'offwhite'); decal(K, W, 'books', [[p[0], y, c - 0.001], [p[1], y, c - 0.001], [p[1], y + h, c - 0.001], [p[0], y + h, c - 0.001]]); return; }
  const side = facing(sd, -1), at = frame([sd * a, y, side === '+t' ? b : c], side); // backs toward the room
  tint(K.box(sd * a, sd * (a + 0.1), b, c, y, y + h * 0.8, W.print), 'offwhite'); decal(K, W, 'books', [at(0, 0, 0.001), at(c - b, 0, 0.001), at(c - b, h, 0.001), at(0, h, 0.001)]);
}

/** Owner's bathroom, s 9.35 .. 12.53: heads and vanity, and the shower in the bow of the hull. */
function bathroom(K, M, W, T) {
  const { H, sd, at } = T, OUT = T.side(1);
  T.floor(2.2, S3, 12.53); T.ceil(2.0, S3, 12.53, FWD); T.seamU(2.75, S3, 11.36, FWD);
  H.wallS(S3 + 0.004, 2.0, 3.82, MID - 0.03, FWD, 1, W.cabin);
  toilet(K, M, W, sd * 3.37, 9.74, F, 1); K.rod(at(3.6, 0.62, S3 + 0.02), at(3.6, 0.62, S3 + 0.1), 0.008, M.black, { seg: 6 }); tint(K.rod(at(3.54, 0.62, S3 + 0.085), at(3.66, 0.62, S3 + 0.085), 0.05, W.print, { seg: 14 }), 'white');
  // tall cupboard (laundry), with the toilet's control beside its upper door
  H.box(2.47, 2.49, S3, 10.18, F, FWD, W.trim); T.frontU(W.walnut, 2.492, S3 + 0.02, 10.18, 0.04, FWD - 0.05, 1, [[0, 0.81, 0, 0.9, 'u'], [0, 0.81, 0.915, 1.5, 'd'], [0, 0.81, 1.515, FWD - 0.05, 'd']]);
  plate(K, W, 'thermo', at(2.502, 1.3, 10.06), OUT, 0.07, 0.07, 0.008, 'black');
  H.wallS(10.18, 2.3, 2.5, F, FWD, 1, W.walnut); H.wallS(10.18, 2.0, 2.3, 0.86, FWD, 1, W.walnut);
  // vanity: two wide drawers with dark gaps, quartz top with a rounded edge, black bowl and wall mixer
  H.wallS(10.18, 2.49, 2.66, F, 0.82, -1, W.walnut); T.frontU(W.walnut, 2.652, 10.19, 11.365, 0.08, 0.735, 1, [[0, 1.175, 0.385, 0.725, 'u'], [0, 1.175, 0, 0.375, 'u']]); T.face(2.63, 10.18, 11.375, F, 0.08, W.trim); H.ceil(2.6, 2.66, 10.18, 11.375, 0.08, W.trim);
  H.sheet(11.37, [[2.66, F], [2.66, 0.84], [2.37, 0.86], [2.37, FWD], ...[FWD, 1.4, 1, 0.8, 0.6, 0.45, 0.3, 0.15, F].map((y) => [tLinIn(11.38, y) - 0.03, y])], W.cabin);
  H.box(2.28, 2.68, 10.18, 11.36, 0.82, 0.86, W.quartz); H.rod([2.678, 0.84, 10.18], [2.678, 0.84, 11.36], 0.0202, W.quartz, { seg: 8 });
  T.face(2.3, 10.18, 11.36, 0.86, 1.2, W.quartz); H.box(2.1, 2.34, 10.18, 11.36, 1.2, FWD, W.cabin); H.box(2.31, 2.36, 10.2, 11.34, 1.2, 1.212, M.lamp);
  T.frontU(W.mirror, 2.341, 10.2, 11.34, 1.22, 0.74, 1, [0, 1, 2].map((i) => [i * 0.38, (i + 1) * 0.38, 0, 0.74, '']), { d: 0.016 });
  basin(K, M.black, sd * 2.485, 0.86, 10.62, 0.165, 0.24); stub(K, M.steel, at(2.485, 0.877, 10.62), 'up', 0.02, 0.004, { seg: 12 }); wallTap(K, M, at(2.301, 1.08, 10.6), OUT); plate(K, W, 'thermo', at(2.301, 1.1, 10.84), OUT, 0.06, 0.06, 0.008, 'black');
  towel(K, W.denim, sd * 2.5, 0.86, 11.16, 0.06, 0.3); bottle(K, M, W, sd * 2.36, 0.86, 10.98, 'offwhite'); bottle(K, M, W, sd * 2.36, 0.86, 10.26, 'bronze', 0.024, 0.15); sockets(K, W, at(2.301, 1.08, 11.12), OUT);
  // shower: glass in a black frame, the door folded back inside, white tray, seat, rain head and hand shower
  T.bulk(11.38, [[2.44, F], [2.36, 0.4], [2.36, 1.98]], M.showerGlass, [[2.72, 3.3, 1.9]]); H.box(2.37, 2.72, 11.365, 11.395, 1.965, 1.99, W.trim); H.box(2.4, 2.7, 11.37, 11.39, 0.86, 0.885, W.trim);
  H.quad([[3.31, 0.05, 11.42], [3.31, 0.05, 11.98], [3.31, 1.86, 11.98], [3.31, 1.86, 11.42]], M.showerGlass); for (const y of [0.35, 1.5]) H.box(3.295, 3.325, 11.4, 11.47, y - 0.035, y + 0.035, M.black); H.box(3.275, 3.345, 11.9, 11.925, 0.92, 1.14, M.black);
  for (const k of [-1, 1]) disc(K, W.mirror, at(3.31 + k * 0.006, 1.32, 11.7), T.side(k), 0.165, 24); ring(K, M.black, at(3.31, 1.32, 11.7), OUT, 0.17, 0.008, 24, 4); // round mirror on the door, as in the photo
  T.floor(2.3, 11.4, 12.5, W.gloss, F + 0.012); H.box(2.4, 3.6, 11.4, 11.44, F, 0.035, W.gloss); T.drain(2.98, 11.82); rainHead(K, M, sd * 2.98, FWD, 12.0);
  showerSet(K, M, at(2.9, 0.93, 12.525), 'aft', sd); { const ss = [12.29, 12.4, 12.53], g = (s, y) => [tLinIn(s, y) - 0.02, tLin(s, y) + 0.02]; K.band(ss.map((s) => at(g(s, 0.43)[0], 0.43, s)), ss.map((s) => at(g(s, 0.43)[1], 0.43, s)), W.gloss, { face: [0, 1, 0] }); H.sheet(12.29, [[g(12.29, 0)[0], F], [g(12.29, 0)[1], F], [g(12.29, 0.2)[1], 0.2], [g(12.29, 0.43)[1], 0.43], [g(12.29, 0.43)[0], 0.43], [g(12.29, 0.2)[0], 0.2]], W.gloss); K.rod(at(g(12.3, 0.42)[0], 0.418, 12.297), at(g(12.3, 0.42)[1], 0.418, 12.297), 0.013, W.gloss, { seg: 8 }); } // moulded seat
  portlight(K, M, W, sd, (s, y) => tLinIn(s, y) , 11.86, 1.42, 0.19, 1, 'sky'); portlight(K, M, W, sd, (s, y) => tLinIn(s, y) - 0.05, 11.86, 1.42, 0.2, -1);
  K.box(sd * 3.2 - 0.14, sd * 3.2 + 0.14, 12.43, 12.528, 1.16, 1.175, M.black); bottle(K, M, W, sd * 3.14, 1.175, 12.48, 'offwhite', 0.024, 0.15); bottle(K, M, W, sd * 3.21, 1.175, 12.48, 'teal', 0.024, 0.13); bottle(K, M, W, sd * 3.28, 1.175, 12.48, 'bronze', 0.022, 0.12);
  bulkFree(T, 12.53, FWD, W.gloss);
  T.hatch(3.28, 9.9, FWD, 0.56); T.hatch(3.0, 11.9, FWD, 0.5); T.blind(9.95, 11.25);
  T.lamp(2.85, 9.75, FWD); T.lamp(3.0, 10.8, FWD); T.lamp(2.6, 11.2, FWD); T.lamp(2.6, 11.6, FWD);
  T.walk(2.66, 3.1, 9.45, 10.3); T.walk(2.82, 3.4, 10.0, 11.3); T.walk(2.8, 3.2, 11.2, 11.5); T.walk(2.65, 3.26, 11.45, 12.2);
}

// ------------------------------------------------------------------- guest hull

function starboard(K, M, W, T, V) {
  const { H, sd, at } = T, OUT = T.side(1), IN = T.side(-1);

  V.afterCabin(K, M, W, T);                                              // and the landing, forward to S2
  T.bulk(S2, [[2.27, F], [2.27, MID]], W.cabin, [[2.64, 3.34, 1.86]]);

  // --- passage outboard of the daggerboard case, its inner wall one flush face from the WC's corner to the forward cabin, s 6.97 .. 9.35
  T.floor(2.2, S2, S3); T.ceil(2.2, S2, S3, MID); T.seamU(3.36, S2, S3, MID);
  K.band([S2, 8.2, S3].map((s) => [sd * 3.65, 0.88, s]), [S2, 8.2, S3].map((s) => [sd * (tLin(s, 0.88) + 0.01), 0.88, s]), W.walnutF, { face: [0, 1, 0] }); plank(H, W, rect(3.64, 3.67, S2 + 0.02, S3 - 0.02), 0.78, 0.9);
  for (const s of [7.3, 7.6, 7.9]) { stub(K, M.black, at(2.915 + 0.095, 1.62, s), OUT, 0.016, 0.006, { seg: 10 }); K.rod(at(3.015, 1.62, s), at(3.05, 1.605, s), 0.006, M.black, { seg: 6 }); K.rod(at(3.05, 1.605, s), at(3.052, 1.635, s), 0.007, M.black, { seg: 6 }); } // coat hooks on the case
  extinguisher(K, M, W, sd * 3.57, 0.18, 9.2); plate(K, W, 'twin', at(3.43, 1.15, S2 + 0.004), 'fwd', 0.075, 0.075, 0.008); folded(K, W.throw, sd * 3.73 - 0.06, sd * 3.73 + 0.06, 8.6, 8.95, 0.9);
  T.trunk(...CASE, MID, [[CASE[1], 7.55], [CASE[1], 8.35]]); T.spots([7.2, 8.2, 9.1]);
  T.lamp(3.2, 7.4, MID); T.lamp(3.2, 8.8, MID);
  walk(K, [[2.72, 7.04], [3.5, 7.04], [3.5, 9.2], [3.12, 9.2], [3.12, 7.5], [2.98, 7.42], [2.72, 7.1]], F);

  // --- separate WC, s 6.97 .. 8.1, entered through the angled corner
  const [p, q] = [[2.5, S2 + 0.02], [CASE[1], 7.56]], on = (f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  const panel = (f0, f1, y0, y1, mat = W.cabin) => { const [a, b] = [on(f0), on(f1)]; H.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], mat); };
  panel(0, 0.06, F, MID); panel(0.94, 1, F, MID); panel(0.06, 0.94, 1.86, MID);
  for (const f of [0.06, 0.94]) { const a = on(f); H.rod([a[0], F, a[1]], [a[0], 1.88, a[1]], 0.026, W.trim); }
  H.rod([...mix(on(0.06), 1.88)], [...mix(on(0.94), 1.88)], 0.026, W.trim);
  T.H.wallS(8.1, 2.22, 2.9, F, MID, -1, W.cabin); T.H.wallS(8.04, 1.66, 2.23, 0.6, 1.5, -1, W.trim); T.face(2.235, 8.02, 8.1, F, MID, W.cabin);
  T.H.wallS(S2 + 0.02, 2.2, 2.5, F, MID, 1, W.cabin); T.H.wallS(S2 + 0.02, 1.66, 2.2, 0.6, 1.5, 1, W.trim);
  // basin in a dark niche under the cockpit seat, with a mirror above and a shelf of bottles
  T.face(2.235, S2, 8.1, 1.5, MID, W.cabin); H.ceil(1.66, 2.235, S2, 8.04, 1.5, W.trim); T.face(1.67, S2, 8.1, 0.6, 1.5, W.trim); H.box(1.68, 2.2, S2 + 0.04, 8.0, 1.492, 1.499, W.trim); H.box(2.19, 2.2, S2 + 0.06, 7.98, 1.485, 1.493, M.lamp);
  H.box(1.672, 1.69, 7.08, 7.66, 0.98, 1.46, W.mirror); for (const y of [1.06, 1.28]) H.box(1.67, 1.82, 7.72, 8.03, y, y + 0.018, W.trim);
  for (const [s, y, c] of [[7.79, 1.078, 'offwhite'], [7.87, 1.078, 'teal'], [7.95, 1.078, 'bronze'], [7.82, 1.298, 'straw'], [7.92, 1.298, 'offwhite']]) bottle(K, M, W, sd * 1.75, y, s, c, 0.026, 0.11);
  T.frontU(W.walnut, 2.222, S2 + 0.03, 8.09, 0.05, 0.7, 1, [[0, 0.54, 0, 0.7, 'u'], [0.54, 1.09, 0, 0.7, 'u']]); T.face(2.2, S2, 8.1, F, 0.06, W.trim); H.box(1.67, 2.25, S2 + 0.02, 8.035, 0.76, 0.8, W.quartz);
  basin(K, M.ceramic, sd * 1.96, 0.8, 7.36, 0.17, 0.23, 0.12); tap(K, M.black, sd * 1.75, 0.8, 7.36, sd * 0.15, 0, 0.21);
  toilet(K, M, W, sd * 2.44, 7.77, F, -1); K.rod(at(2.66, 0.5, 8.08), at(2.66, 0.28, 8.06), 0.012, M.steel, { seg: 8 }); tube(K, M.steel, [at(2.66, 0.5, 8.085), at(2.69, 0.4, 8.05), at(2.72, 0.16, 8.06), at(2.68, 0.1, 8.09)], 0.007, { n: 10, seg: 5 });
  plate(K, W, 'flush', at(2.72, 0.78, 8.1), 'aft', 0.09, 0.07, 0.008, 'black');
  T.lamp(2.5, 7.5, MID);
  walk(K, [[2.3, 7.08], [2.5, 7.08], [2.78, 7.5], [2.3, 7.5]], F);
  walk(K, [[2.42, 7.08], [2.95, 7.08], [3.2, 7.4], [2.68, 7.4]], F);

  // --- shower room, s 8.1 .. 9.35
  flat(K, [[2.26, 8.11], [2.885, 8.11], [2.885, S3 - 0.01], [2.26, S3 - 0.01]], F + 0.006, W.gloss);
  T.H.wallS(8.11, 2.22, 2.9, F, MID, 1, W.gloss); T.H.wallS(S3 - 0.01, 2.265, 2.9, F, MID, -1, W.gloss);
  T.face(2.27, 8.1, S3, F, MID, W.gloss);
  const dr = [8.52, 9.2];
  for (const [u, dir, mat] of [[2.885, -1, W.gloss], [CASE[1], 1, W.cabin]]) {
    H.wallU(u, dir > 0 ? 8.35 : 8.34, dr[0], F, MID, dir, mat); H.wallU(u, dr[1], S3, F, MID, dir, mat); H.wallU(u, dr[0], dr[1], 1.86, MID, dir, mat);
  }
  for (const s of dr) H.box(2.87, CASE[1] + 0.015, s - 0.025, s + 0.025, F, 1.86, W.trim); H.box(2.87, CASE[1] + 0.015, dr[0] - 0.025, dr[1] + 0.025, 1.86, 1.91, W.trim); H.box(2.86, CASE[1] + 0.02, dr[0], dr[1], F, 0.03, W.gloss);
  H.box(2.2, 2.86, 8.12, 8.46, 0.72, 0.76, W.quartz); H.box(2.24, 2.84, 8.12, 8.42, 0.06, 0.72, W.walnut); H.box(2.24, 2.82, 8.12, 8.4, F, 0.06, W.trim); T.frontS(W.walnut, 8.421, 2.28, 2.84, 0.06, 0.65, 1, [[0, 0.56, 0.42, 0.65, 'u'], [0, 0.56, 0, 0.42, 'u']]);
  trough(K, M, sd * 2.36, sd * 2.8, 8.17, 8.43, 0.76, 0.1); tap(K, M.black, sd * 2.3, 0.76, 8.22, sd * 0.13, 0.06, 0.2); bottle(K, M, W, sd * 2.31, 0.76, 8.4, 'offwhite');
  T.frontS(W.mirror, 8.112, 2.28, 2.86, 1.08, 0.76, 1, [[0, 0.29, 0, 0.76, ''], [0.29, 0.58, 0, 0.76, '']], { d: 0.014 }); H.box(2.28, 2.86, 8.115, 8.13, 1.062, 1.07, M.lamp);
  H.box(2.2, 2.37, 8.5, 9.33, 1.25, 1.95, W.gloss); T.frontU(W.gloss, 2.371, 8.5, 9.33, 1.25, 0.7, 1, [[0, 0.415, 0, 0.7, 'd'], [0.415, 0.83, 0, 0.7, 'd']], { d: 0.01 }); H.box(2.26, 2.36, 8.5, 9.33, 1.02, 1.045, W.gloss); bottle(K, M, W, sd * 2.31, 1.045, 8.7, 'teal'); bottle(K, M, W, sd * 2.31, 1.045, 8.78, 'bronze', 0.024, 0.1); // wall cupboards, a ledge under them
  T.drain(2.6, 8.86); showerSet(K, M, at(2.66, 0.92, S3 - 0.012), 'aft', -sd, M.steel);
  for (const y of [1.3, 1.36]) K.rod(at(2.885, y, 8.36), at(2.885, y, 8.49), 0.004, M.black);
  T.lamp(2.6, 8.7, MID);
  T.walk(2.42, 2.82, 8.5, 9.25); T.walk(2.75, 3.2, 8.64, 9.08);

  forwardCabin(K, M, W, T);
}

/** Guest cabin in the starboard bow, s 9.35 .. 12.25: berth fore-and-aft, head forward. */
function forwardCabin(K, M, W, T) {
  const { H, sd, at } = T, OUT = T.side(1);
  T.bulk(S3, [[2.27, F], [2.27, MID]], W.cabin, [[2.98, 3.5, 1.86]]);
  T.floor(2.2, S3, 10.25); T.ceil(1.9, S3, 12.25, FWD); T.seamU(2.82, S3, 12.24, FWD); H.wallS(S3 + 0.004, 2.0, 3.82, MID - 0.03, FWD, 1, W.cabin); H.wallS(S3 + 0.004, 2.05, 2.3, 0.45, FWD, 1, W.cabin);
  H.box(2.1, 2.13, S3, 10.2, 0.45, FWD, W.trim); T.frontU(W.mirror, 2.132, S3 + 0.03, 10.18, 0.5, FWD - 0.51, 1, [[0, 0.4, 0, FWD - 0.51, ''], [0.4, 0.8, 0, FWD - 0.51, '']]);
  T.face(2.34, S3, 10.22, F, 0.46, W.trim); T.frontU(W.walnut, 2.342, S3 + 0.03, 10.2, 0.05, 0.4, 1, [[0, 0.41, 0, 0.4, 'u'], [0.41, 0.82, 0, 0.4, 'u']]); plank(H, W, rect(2.13, 2.37, S3 + 0.01, 10.2), 0.45, 0.49);
  H.wallS(10.2, 2.05, 2.16, 0.49, FWD, -1, W.walnut); folded(K, W.denim, sd * 2.25 - 0.09, sd * 2.25 + 0.09, 9.5, 9.8, 0.49);
  const g = (s, y) => [tLinIn(s, y) + 0.01, tLin(s, y) - 0.01], ss = [10.22, 10.8, 11.4, 12.0, 12.24];
  K.band(ss.map((s) => [g(s, BED)[0], BED, s]), ss.map((s) => [g(s, BED)[1], BED, s]), W.cabin, { face: [0, 1, 0] });
  // berth front: step and drawers in walnut, a louvred vent, the board round the mattress
  H.sheet(10.22, [[g(10.22, 0)[0], F], [g(10.22, 0)[1], F], [g(10.22, 0.4)[1], 0.4], [g(10.22, BED)[1], BED], [g(10.22, BED)[0], BED], [g(10.22, 0.4)[0], 0.4]], W.walnut);
  T.frontS(W.walnut, 10.218, 2.4, 3.48, 0.06, 0.6, -1, [[0, 0.42, 0, 0.6, 'u'], [0.42, 1.08, 0.3, 0.6, 'u'], [0.42, 1.08, 0, 0.3, '']]); decal(K, W, 'louvre', rectOn(at(3.15, 0.21, 10.208), 'aft', 0.34, 0.15)); H.box(2.3, 3.5, 10.206, 10.222, F, 0.055, W.trim);
  H.box(2.1, 3.62, 10.195, 10.225, BED - 0.1, BED + 0.05, W.walnut); H.rod([2.1, BED + 0.05, 10.21], [3.62, BED + 0.05, 10.21], 0.0152, W.walnut, { seg: 8 });
  H.prism([[2.05, 10.24], [3.6, 10.24], [3.55, 11.4], [tLin(12.2, BED + 0.1) - 0.03, 12.22], [tLinIn(12.2, BED + 0.1) + 0.03, 12.22], [2.05, 11.4]], BED + 0.01, BED + 0.18, W.sheet);
  const lay = (a, b) => [sd * a, b]; cover(K, W.sheet, 2.06, 3.58, 10.3, 11.5, BED + 0.185, lay, { open: [0, 0], lift: 0.012, seed: 3 }); cover(K, W.sheet, 2.08, 3.56, 11.3, 11.6, BED + 0.185, lay, { open: [0, 0], lift: 0.026, seed: 6 });
  cover(K, W.throw, 2.07, 3.57, 10.45, 11.02, BED + 0.185, lay, { open: [0, 0], lift: 0.036, seed: 4 });
  for (const [u, t] of [[2.48, 2], [3.18, -2]]) T.pillow(u, 11.98, 0.62, 0.42, t);
  T.prop(W.rust, 2.48, 11.78, 0.5, 0.38, 'aft', { turn: 3 }); T.prop(W.rust, 3.16, 11.78, 0.5, 0.38, 'aft', { turn: -3 }); T.prop(null, 2.82, 11.6, 0.46, 0.3, 'aft', { cell: 'stripe', d: 0.13 });
  // headboard: the lower lining steps up at the side, with a dark line along its edge; paler lining above
  bulkFree(T, 12.25, FWD, W.lining);
  { const a = tLinIn(12.24, 1.2) + 0.0, b = tLin(12.24, 1.3), top = [[a, 1.24], [2.62, 1.24], [2.7, 1.27], [2.79, 1.4], [2.87, 1.43], [b - 0.005, 1.43]], z = 12.243; H.sheet(z, [...top, [b - 0.03, 1.1], [b - 0.05, 0.9], [a + 0.05, 0.9]], W.cabin); tube(K, W.trim, top.map(([u, y]) => at(u, y, z - 0.003)), 0.0075, { n: 24, seg: 5 }); }
  for (const [u, d] of [[2.36, sd], [3.28, -sd]]) reader(K, M, at(u, 1.56, 12.246), 'aft', d, 0.25); sockets(K, W, at(2.5, 1.33, 12.246), 'aft');
  // overhead lockers inboard, with a blue strip and a line of light below; round portlight beneath them
  const ui = tLinIn(12.2, 1.9) - 0.02; // past the lining
  H.box(ui, 2.18, 10.22, 12.24, 1.66, 1.98, W.trim); T.frontU(W.walnut, 2.18, 10.22, 12.24, 1.66, 0.32, 1, [0, 1, 2].map((i) => [i * 0.6733, (i + 1) * 0.6733, 0, 0.32, 'd'])); H.box(ui, 2.17, 10.22, 12.24, 1.6, 1.66, W.petrol); H.box(2.14, 2.16, 10.26, 12.2, 1.593, 1.6, M.lamp); H.box(ui, 2.19, 10.22, 12.24, 1.98, 2.0, W.trim);
  H.box(ui, 2.16, 10.22, 12.24, 2.0, FWD, W.lining);
  portlight(K, M, W, sd, (s, y) => tLinIn(s, y), 11.5, 1.3, 0.17, 1, 'sky'); portlight(K, M, W, sd, (s, y) => tLinIn(s, y) - 0.05, 11.5, 1.3, 0.18, -1);
  T.hatch(3.28, 9.9, FWD, 0.56); T.hatch(2.92, 11.95, FWD, 0.5); T.blind(9.95, 11.95); T.spots([10.0, 11.2, 12.05], 1.86);
  T.lamp(2.6, 9.7, FWD); T.lamp(2.5, 10.9, FWD); T.lamp(3.35, 11.0, FWD);
  plate(K, W, 'twin', at(3.6, 1.12, S3 + 0.004), 'fwd', 0.075, 0.075, 0.008); fan(K, M, W, at(2.75, 1.72, 12.245), 'aft');
  T.walk(2.48, 3.48, 9.48, 10.1); T.walk(3.1, 3.4, 9.15, 9.55);
}

const mix = ([u, s], y) => [u, y, s];

/** After bulkhead of either hull, as far as the corner: the window in it and the bent wall beyond are in hull.js (wrapWindow). */
export function aftWall(T, M, W, inner) {
  const { H } = T, top = LOW, lo = OPENINGS.aft.lo(WRAP.s), hi = OPENINGS.aft.hi(WRAP.s), { u0, u1 } = WRAP;
  const pts = [...inner];
  const edge = (y) => [tLin(A0, y) + 0.03, y], y0 = inner[0][1];
  pts.push(edge(top), edge(1.66), [u1, 1.66], [u1, hi], [u0, hi], [u0, lo], [u1, lo], [u1, Y.sole - 0.005], ...[1.165, 1.0, 0.85, y0].map(edge));
  T.K.outside(() => {
  H.sheet(A0, pts, W.cabin);   // shows above the outside face
  // outside face, seen from the cockpit under the side-deck step
  H.sheet(WRAP.s, [[2.7, Y.sole], [u1, Y.sole], [u1, lo], [u0, lo], [u0, hi], [u1, hi], [u1, 1.65], [3.64, 1.65], [3.64, 1.8], [2.7, 1.8]], M.gel2);
  });
}

/** Bulkhead across a free-standing hull, between its two linings. */
function bulkFree(T, s, top, mat) {
  const ys = [0, 0.15, 0.35, 0.6, 0.9, 1.5, top];
  T.H.sheet(s, [...ys.map((y) => [tLinIn(s, y) - 0.03, y]), ...ys.slice().reverse().map((y) => [tLin(s, y) + 0.03, y])], mat);
}
