// Saloon, galley and hull accommodation - Full Maestro layout:
//   port hull:      all owner's suite - berth aft, desk and dressing room amidships,
//                   bathroom with a walk-in shower, separate WC in the forepeak
//   starboard hull: aft cabin and forward cabin, with two heads back to back between
//                   them and a third in the forepeak
// Positions are traced from the builder's saloon and hull plans; arrangement and
// finishes were checked against the designer's 360-degree tour and the builder's
// photographs. In the hulls, u is the distance from the boat centreline (|t|).
//
// The hull rooms tuck under the saloon and cockpit furniture, as on the real
// boat: berth heads sit in alcoves below the seating, and the passages run
// beneath the galley counter and the sofa shelf.

import { Y, C, wl, sheer, tLin, houseFoot, COAM } from './lines.js';
import { range } from './hull.js';
import { pillow } from './soft.js';

const SOLE = Y.hullSole;
const BED = Y.bed;
const ALC = 1.34;              // alcove ceiling under the cockpit seats
const LOW = 1.82;              // headroom limit beneath the galley counter and sofa shelf
const DOOR = 1.8;              // top of the hull doorways
const LEDGE = 1.97;             // oak ledge round the saloon, just over the hull deckheads
const ceilY = (s) => Math.min(sheer(s) - 0.1, LEDGE - 0.035);

export function buildInterior(K, M) {
  saloon(K, M);
  ownerHull(K, M, -1);
  guestHull(K, M, 1);
}

// ------------------------------------------------------------------ saloon

const PS = { s0: 7.64, s1: 8.34, us: [1.28, 1.6, 1.83, 2.07, 2.3] };   // port stairs
const SS = { s0: 6.82, s1: 7.52, us: [1.4, 1.6, 1.8, 1.98, 2.15] };    // starboard stairs
const SLOT = [6.82, 8.2];                                              // starboard passage open to the saloon above
const SIDE = 2.55;                                                     // inner face of the saloon sides

function saloon(K, M) {
  const y = Y.sole, top = y + 0.87;
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.fabric, r = 0.05) => K.rbox(t0, t1, s0, s1, y0, y1, mat, r);
  const P = K.side(-1), S = K.side(1);

  K.prism([[-1.38, 5.76], [1.4, 5.76], [1.4, 9.28], [-0.2, 9.28], [-0.2, 8.82], [-1.48, 8.82], [-1.48, PS.s1], [-PS.us[0], PS.s1], [-PS.us[0], PS.s0], [-1.38, PS.s0]], y - 0.06, y, M.sole, { walk: true });

  // dashboard under the windscreen, with the deep oak ledge behind the glass
  const inner = [[-SIDE, 8.55], [-2.28, 8.98], [-1.95, 9.27], [1.95, 9.27], [2.28, 8.98], [SIDE, 8.55]];
  K.wall(inner, top, LEDGE - 0.02, 0.03, M.oak);
  K.wall([[-0.2, 9.27], [1.95, 9.27]], y, top, 0.03, M.oak);
  K.prism([...inner, [2.76, 8.55], [2.59, 9.3], [2.37, 9.6], [1.83, 9.93], [-1.83, 9.93], [-2.37, 9.6], [-2.59, 9.3], [-2.76, 8.55]], LEDGE - 0.025, LEDGE, M.oak);

  // sides below the glazing, and the ledge out to the glass
  for (const [sd, H, a] of [[-1, P, 5.8], [1, S, 6.82]]) {
    H.wallU(SIDE, a, 8.55, sd < 0 ? top : ceilY(7.5), LEDGE, -1, M.oak);
    const ss = range(a, 8.55, 0.45);
    K.band(ss.map((s) => [sd * SIDE, LEDGE, s]), ss.map((s) => [sd * (houseFoot(s) - 0.02), LEDGE, s]), M.oak, { face: [0, 1, 0] });
  }

  const sill = (pts) => K.band(pts.map(([t, s]) => [t, LEDGE - 0.02, s]), pts.map(([t, s]) => [t, Y.sill - 0.005, s]), M.liner2);   // up to the glass
  sill([[-2.76, 8.55], [-2.59, 9.3], [-2.37, 9.6], [-1.83, 9.93], [1.83, 9.93], [2.37, 9.6], [2.59, 9.3], [2.76, 8.55]]);
  for (const [sd, a] of [[-1, 5.8], [1, 6.82]]) sill(range(a, 8.55, 0.45).map((s) => [sd * (houseFoot(s) - 0.025), s]));

  galley(K, M, P, y, top);

  // --- lounge, starboard: U-shaped sofa round a low table
  K.box(1.24, 1.93, SS.s1, 9.2, y, y + 0.3, M.oak); K.box(0.0, 1.24, 8.46, 9.2, y, y + 0.3, M.oak); K.box(-0.6, -0.05, 7.68, 8.86, y, y + 0.3, M.oak);
  cush(1.2, 1.78, 7.56, 9.1, y + 0.3, y + 0.45); cush(0.0, 1.24, 8.4, 9.1, y + 0.3, y + 0.45); cush(-0.65, -0.02, 7.62, 8.88, y + 0.3, y + 0.45);
  cush(1.76, 1.94, 7.56, 9.2, y + 0.42, y + 0.86); cush(0.18, 1.8, 9.0, 9.22, y + 0.42, y + 0.86); cush(-0.65, -0.17, 8.82, 8.98, y + 0.42, y + 0.8);
  pillow(K, M.pillowSage, 1.6, y + 0.45, 7.85, 270); pillow(K, M.pillowCream, 1.6, y + 0.45, 8.3, 270, 0.4);
  pillow(K, M.pillowRust, 1.5, y + 0.45, 8.82, 225, 0.4); pillow(K, M.pillowCream, 0.95, y + 0.45, 8.87, 180); pillow(K, M.pillowSage, 0.5, y + 0.45, 8.87, 180, 0.4);
  K.rbox(0.1, 0.72, 7.25, 8.0, y + 0.36, y + 0.42, M.oak, 0.02); K.box(0.13, 0.69, 7.28, 7.97, y + 0.42, y + 0.428, M.counter);
  K.box(0.3, 0.52, 7.5, 7.75, y, y + 0.36, M.black);
  K.rbox(-0.74, -0.57, 7.9, 8.4, y, y + 0.58, M.fabric, 0.05); K.rbox(-0.76, -0.55, 7.88, 8.42, y + 0.58, y + 0.61, M.oak, 0.012);   // arm with an oak cap
  // shelf behind the sofa; outboard of it the passage below is open to the saloon
  K.box(1.94, 2.12, SS.s1, 8.22, y + 0.84, y + 0.88, M.oak); K.box(1.94, SIDE, 8.22, 8.98, y + 0.84, y + 0.88, M.oak);
  S.wallS(SS.s1, 1.2, 1.94, y, y + 0.42, -1, M.oak); S.wallS(SS.s1, 1.94, 2.13, y, y + 0.84, -1, M.oak);
  S.wallS(8.2, 2.1, SIDE, LOW, y + 0.84, -1, M.oak);
  K.pipe([[2.12, y + 0.88, 7.56], [2.12, y + 1.0, 7.56], [2.12, y + 1.0, 8.18], [2.12, y + 0.88, 8.18]], 0.012, M.steel);

  // --- starboard aft: full-height oak column with the instruments, fridge and freezer
  S.wallU(1.1, 5.8, 6.82, y, Y.ceil, -1, M.oak);
  S.wallS(6.82, 1.1, 2.15, y, Y.ceil, 1, M.oak); S.sheet(6.82, [[2.15, ceilY(6.8)], [2.92, ceilY(6.8)], [2.93, Y.sill], [2.84, Y.winTop], [2.81, Y.ceil], [2.15, Y.ceil]], M.oak2);
  const face = (s0, s1, y0, y1, mat, screen, d = 0.004) => K.quad([[1.1 - d, y0, s0], [1.1 - d, y0, s1], [1.1 - d, y1, s1], [1.1 - d, y1, s0]], mat, { face: [-1, 0, 0], screen });
  const line = (s0, s1, y0, y1) => K.box(1.094, 1.1, s0, s1, y0, y1, M.black);
  line(6.395, 6.401, y + 0.08, y + 1.22); line(5.95, 6.8, y + 1.215, y + 1.221); line(5.95, 6.8, y + 0.84, y + 0.846); line(5.95, 6.8, y + 0.08, y + 0.086);
  for (const s of [6.36, 6.43]) K.box(1.075, 1.1, s - 0.012, s + 0.012, y + 0.95, y + 1.15, M.steel);
  face(6.46, 6.76, y + 1.5, y + 1.7, M.darkGlass, 'chart'); face(6.46, 6.76, y + 1.26, y + 1.42, M.darkGlass, 'wind');
  K.box(1.06, 1.1, 6.3, 6.4, y + 1.36, y + 1.52, M.black); face(6.05, 6.22, y + 1.45, y + 1.6, M.black);
  K.box(1.06, 1.1, 6.12, 6.2, y + 1.28, y + 1.36, M.black);
  K.rbox(1.0, 1.09, 5.8, 5.98, y + 0.03, y + 1.95, M.curtain, 0.03);       // curtain drawn back beside the door

  // mast support
  K.rbox(-0.15, 0.15, 8.92, 9.4, y, Y.ceil, M.liner, 0.04);

  // ceiling: dropped beige panel round the skylight, light coves, beige perimeter with downlights
  const yc = Y.ceil;
  K.prism([[-1.0, 6.2], [1.0, 6.2], [1.0, 8.85], [-1.0, 8.85]], yc - 0.05, yc - 0.004, M.beige, { holes: [[[-0.3, 6.95], [-0.3, 8.45], [0.3, 8.45], [0.3, 6.95]]] });
  for (const sd of [-1, 1]) {
    K.box(sd * 1.02, sd * 1.05, 6.25, 8.8, yc - 0.012, yc + 0.001, M.lamp);
    K.quad([[sd * 1.75, yc - 0.004, 5.85], [sd * 2.6, yc - 0.004, 5.85], [sd * 2.6, yc - 0.004, 8.4], [sd * 1.75, yc - 0.004, 8.9]], M.beige, { face: [0, -1, 0] });
  }
  for (const [t, s] of [[-2.1, 6.3], [-2.1, 7.2], [-2.1, 8.1], [2.1, 7.3], [2.1, 8.1], [-0.65, 6.5], [0.65, 6.5], [-0.65, 8.6], [0.65, 8.6], [0, 5.95]]) {
    const yy = Math.abs(t) < 1 && s > 6.2 ? yc - 0.052 : yc - 0.006;
    K.rod([t, yy - 0.004, s], [t, yy + 0.002, s], 0.035, M.lamp, { seg: 12 });
  }

  companion(K, M, -1, PS); companion(K, M, 1, SS);
}

function galley(K, M, P, y, top) {
  // main block along the port side, open to the cockpit through the door
  P.wallU(1.37, 5.8, PS.s0 - 0.002, y, top - 0.04, -1, M.oak);
  P.wallS(PS.s0 - 0.002, 1.37, 2.32, y - 0.03, top - 0.04, 1, M.oak);
  K.rbox(-SIDE, -1.35, 5.8, PS.s0, top - 0.04, top, M.counter, 0.012);
  // gas hob over the oven, sink aft of it with its drainer
  K.box(-1.93, -1.42, 6.78, 7.38, top, top + 0.006, M.darkGlass);
  for (const [t, s] of [[-1.8, 6.93], [-1.55, 6.93], [-1.8, 7.23], [-1.55, 7.23]]) K.rod([t, top + 0.006, s], [t, top + 0.026, s], 0.06, M.black, { seg: 14 });
  for (const t of [-1.8, -1.55]) K.box(t - 0.006, t + 0.006, 6.82, 7.34, top + 0.026, top + 0.036, M.black);
  P.box(1.36, 1.37, 6.79, 7.37, y + 0.2, y + 0.82, M.steel); P.box(1.357, 1.361, 6.85, 7.31, y + 0.27, y + 0.6, M.darkGlass);
  K.rod([-1.335, y + 0.66, 6.87], [-1.335, y + 0.66, 7.29], 0.009, M.steel);
  K.box(-1.83, -1.45, 6.2, 6.66, top, top + 0.004, M.steel); K.box(-1.8, -1.48, 6.23, 6.63, top + 0.004, top + 0.006, M.darkGlass);
  K.pipe([[-1.9, top, 6.43], [-1.9, top + 0.28, 6.43], [-1.68, top + 0.28, 6.43], [-1.68, top + 0.22, 6.43]], 0.012, M.steel);
  // drawer lines on the inboard face
  for (const [a, b, yy] of [[5.86, 6.74, 0.3], [5.86, 6.74, 0.56], [5.86, 6.74, 0.08], [7.42, 7.6, 0.08]]) P.box(1.366, 1.37, a, b, y + yy, y + yy + 0.005, M.black);
  // tall cabinet on the counter in the aft corner: white-fronted appliance, then a locker
  K.box(-SIDE, -1.98, 5.8, 6.75, top, y + 1.62, M.oak);
  P.quad([[1.974, top + 0.1, 5.9], [1.974, top + 0.1, 6.28], [1.974, y + 1.5, 6.28], [1.974, y + 1.5, 5.9]], M.counter, { face: [-1, 0, 0] });
  P.box(1.972, 1.98, 6.36, 6.365, top + 0.06, y + 1.56, M.black);
  // raised drawer box along the window, carried over the stairs
  K.box(-SIDE, -2.3, 6.75, 8.6, top, top + 0.13, M.oak);
  for (const s of [7.3, 7.9]) K.rod([-2.42, top + 0.13, s], [-2.42, top + 0.3, s], 0.045, s < 7.5 ? M.counter : M.black, { seg: 14 });  // storage jars
  // forward counter, turning inboard under the windscreen
  P.wallS(PS.s1 + 0.005, 1.47, 2.3, y, top - 0.04, -1, M.oak);
  P.wallU(1.47, PS.s1 + 0.005, 8.8, y, top - 0.04, -1, M.oak);
  P.wallS(8.8, 0.18, 1.47, y, top - 0.04, -1, M.oak);
  P.wallU(0.18, 8.8, 9.27, y, top - 0.04, -1, M.oak);
  K.prism([[-2.34, PS.s1 - 0.01], [-1.45, PS.s1 - 0.01], [-1.45, 8.78], [-0.16, 8.78], [-0.16, 9.26], [-1.95, 9.26], [-2.28, 8.97], [-2.34, 8.88]], top - 0.04, top, M.counter);
  K.box(-SIDE, -2.34, PS.s1 - 0.01, 8.6, top - 0.04, top, M.counter);
  for (const t of [-0.9]) K.box(t - 0.003, t + 0.003, 8.794, 8.8, y + 0.08, top - 0.06, M.black);
  K.box(-1.45, -0.2, 8.794, 8.8, y + 0.56, y + 0.565, M.black);
  // island, with its raised L-shaped bar
  K.box(-0.66, -0.02, 5.98, 6.86, y, top - 0.04, M.oak);
  K.rbox(-0.69, 0.01, 5.93, 6.9, top - 0.04, top, M.counter, 0.012);
  K.rbox(-0.5, 0.01, 6.1, 6.9, top, top + 0.05, M.counter, 0.015);
  K.rod([-0.3, top, 6.0], [-0.3, top + 0.004, 6.0], 0.07, M.steel, { seg: 18 });     // waste chute
  K.box(-0.62, -0.06, 6.86, 6.864, y + 0.1, y + 0.4, M.darkGlass); K.box(-0.62, -0.06, 6.86, 6.864, y + 0.46, y + 0.76, M.darkGlass); // open shelves
}

/** Steps from the saloon down into a hull, descending outboard. */
function companion(K, M, sd, { s0, s1, us }) {
  const H = K.side(sd), n = us.length - 1, rise = (Y.sole - SOLE) / (n + 1);
  for (let i = 0; i < n; i++) {
    const yT = Y.sole - rise * (i + 1);
    H.floor(us[i], us[i + 1], s0, s1, yT, M.sole);
    H.wallU(us[i], s0, s1, yT, yT + rise, 1, M.oak);
    H.box(us[i + 1] - 0.012, us[i + 1], s0, s1, yT - 0.004, yT + 0.002, M.steel);
  }
  H.wallU(us[n], s0, s1, SOLE, SOLE + rise, 1, M.oak);
  const u0 = us[0], un = us[n], skirt = [[u0, 0.5], [1.95, 0.24], [2.1, SOLE], [un + 0.02, SOLE], [un + 0.02, Y.sole], [u0, Y.sole]];
  H.sheet(s0, skirt, M.oak2); H.sheet(s1, skirt, M.oak2);
}

// --------------------------------------------------------------- hull rooms

function tools(K, M, sd) {
  const H = K.side(sd);
  const t = {
    H,
    /** Furthest outboard a piece may reach between two stations at height y without touching the lining. */
    out: (s0, s1, y) => Math.min(tLin(s0, y), tLin(s1, y)) - 0.02,
    /** Floor ribbon from u out to the hull lining. */
    floor(uIn, s0, s1, mat = M.sole, y = SOLE) {
      const ss = range(s0, s1, 0.4), u = typeof uIn === 'function' ? uIn : () => uIn;
      K.band(ss.map((s) => [sd * u(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk: true, face: [0, 1, 0] });
    },
    /** Ceiling ribbon under the side deck, from uIn to uOut (or the lining). */
    ceil(uIn, s0, s1, uOut, mat = M.liner) {
      const ss = range(s0, s1, 0.4);
      K.band(ss.map((s) => [sd * uIn, ceilY(s), s]), ss.map((s) => [sd * (uOut ?? tLin(s, ceilY(s)) + 0.03), ceilY(s), s]), mat, { face: [0, -1, 0] });
    },
    /** Fore-and-aft wall at constant u from y0 up to the deckhead (or a fixed y1). dir +1 faces outboard. */
    wall(u, s0, s1, y0, y1, dir, mat) {
      if (typeof y1 === 'number') return H.wallU(u, s0, s1, y0, y1, dir, mat);
      const ss = range(s0, s1, 0.4);
      K.band(ss.map((s) => [sd * u, y0, s]), ss.map((s) => [sd * u, ceilY(s), s]), mat, { face: [sd * dir, 0, 0] });
    },
    /** Straight partition between two plan points [u, s]: matIn faces inboard, matOut outboard. lintel: leave a doorway below this height. */
    screen([ua, sa], [ub, sb], matIn, matOut, lintel) {
      const y0 = lintel ?? SOLE, n = Math.hypot(ub - ua, sb - sa), nu = Math.abs(sb - sa) / n, ns = ((ub - ua) / n) * (sb > sa ? 1 : -1);
      for (const [k, mat] of [[-1, matIn], [1, matOut]]) {           // k = side: -1 inboard face, +1 outboard face
        const du = k * 0.015 * nu, ds = -k * 0.015 * ns;
        H.quad([[ua + du, y0, sa + ds], [ub + du, y0, sb + ds], [ub + du, ceilY(sb), sb + ds], [ua + du, ceilY(sa), sa + ds]], mat, { face: [k * nu, 0, k * ns] });
      }
    },
    /** Transverse bulkhead from an inboard profile [[u, y] bottom..top] out to the lining. doors: [u0, u1, yTop, yBottom?]. */
    bulk(s, inner, mat, doors = []) {
      const y0 = inner[0][1], y1 = inner[inner.length - 1][1], pts = inner.slice();
      for (let i = 8; i >= 0; i--) { const yy = y0 + ((y1 - y0) * i) / 8; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.02]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
      for (const [a, b, yt, yb = y0] of doors) {                     // oak door frame gives the bulkhead its thickness
        for (const u of [a, b]) H.box(u - 0.012, u + 0.012, s - 0.03, s + 0.03, yb, yt, M.oak);
        H.box(a - 0.012, b + 0.012, s - 0.03, s + 0.03, yt, yt + 0.024, M.oak);
      }
    },
    /** Athwartships wall from uIn out to the hull, its edge following the curve of the lining. dir +1 faces forward. */
    endWall(s, uIn, dir, mat) {
      const ys = range(SOLE, ceilY(s), 0.2);
      K.band(ys.map((y) => [sd * uIn, y, s]), ys.map((y) => [sd * (tLin(s, y) + 0.01), y, s]), mat, { face: [0, 0, -dir] });   // world z points aft
    },
    lamp(u, s, y = ceilY(s)) { H.rod([u, y - 0.012, s], [u, y - 0.003, s], 0.035, M.lamp, { seg: 12 }); },
    /** Opening deck hatch seen from below: a framed pane of daylight. */
    hatch(u0, u1, s0, s1) {
      const y = (s) => ceilY(s) - 0.006;
      H.quad([[u0, y(s0), s0], [u1, y(s0), s0], [u1, y(s1), s1], [u0, y(s1), s1]], M.black, { face: [0, -1, 0] });
      const d = 0.03;
      H.quad([[u0 + d, y(s0) - 0.004, s0 + d], [u1 - d, y(s0) - 0.004, s0 + d], [u1 - d, y(s1) - 0.004, s1 - d], [u0 + d, y(s1) - 0.004, s1 - d]], M.daylight, { face: [0, -1, 0] });
    },
    /**
     * Athwartships double berth, head inboard at u0, foot at u1, tapering to the foot
     * (f0..f1). Upholstered sides overhang an oak plinth that stops at uBase.
     */
    berth({ u0, u1, s0, s1, f0, f1, uBase, cloth, cushions = [] }) {
      const shape = (d, uFrom = u0) => {
        const k = u1 - 0.75, a = Math.max(uFrom, u0), at = (u, x, y) => (u <= k ? x : x + ((y - x) * (u - k)) / (u1 - 0.12 - k));
        const L = [[a, at(a, s0, f0) - d]]; if (a < k) L.push([k, s0 - d]);
        L.push([u1 - 0.12, f0 - d], [u1 + d, f0 + 0.14], [u1 + d, f1 - 0.14], [u1 - 0.12, f1 + d]); if (a < k) L.push([k, s1 + d]);
        L.push([a, at(a, s1, f1) + d]);
        return L;
      };
      const yB = BED, yT = BED + 0.2;
      if (uBase < u1) H.box(uBase - 0.02, u1 - 0.42, f0 + 0.05, f1 - 0.05, SOLE, yB, M.oak);
      H.prism(shape(0), yB, yT, M.fabricDark);
      H.prism(shape(-0.02), yT, yT + 0.05, M.linen);
      H.prism(shape(0.012, u1 - 0.72), yB + 0.03, yT + 0.062, cloth);
      H.rbox(u0, u0 + 0.08, s0 + 0.02, s1 - 0.02, yT, yT + 0.46, M.fabricDark, 0.03);
      const w = (s1 - s0) / 2;
      for (const k of [0, 1]) H.rbox(u0 + 0.1, u0 + 0.46, s0 + 0.08 + k * w, s0 + w - 0.08 + k * w, yT + 0.04, yT + 0.18, M.linen, 0.06);
      cushions.forEach((m, i) => pillow(K, m, sd * (u0 + 0.56), yT + 0.05, s0 + 0.28 + (i * (s1 - s0 - 0.56)) / Math.max(1, cushions.length - 1), sd * 90, 0.36, 0.5));
    },
    toilet(u0, s0, facingAft) {
      const sb = facingAft ? s0 + 0.4 : s0 - 0.12;
      H.rbox(u0, u0 + 0.36, s0, s0 + 0.42, SOLE, SOLE + 0.4, M.counter, 0.07);
      H.rbox(u0 - 0.01, u0 + 0.37, sb, sb + 0.14, SOLE, SOLE + 0.74, M.counter, 0.04);
    },
    /** Washbasin unit against the hull side. */
    vanity(u0, s0, s1) {
      H.box(u0, t.out(s0, s1, SOLE), s0, s1, SOLE + 0.08, SOLE + 0.8, M.greige);
      H.box(u0 - 0.02, t.out(s0, s1, 0.8) + 0.01, s0, s1, SOLE + 0.8, SOLE + 0.84, M.counter);
      const sm = (s0 + s1) / 2;
      H.rbox(u0 + 0.03, u0 + 0.29, sm - 0.19, sm + 0.19, SOLE + 0.84, SOLE + 0.93, M.counter, 0.03);
      H.rod([u0 + 0.33, SOLE + 0.84, sm], [u0 + 0.33, SOLE + 1.04, sm], 0.011, M.steel);
      H.rod([u0 + 0.33, SOLE + 1.04, sm], [u0 + 0.2, SOLE + 1.02, sm], 0.011, M.steel);
    },
    showerHead(u, s) {
      H.rod([u, ceilY(s) - 0.1, s], [u, ceilY(s) - 0.085, s], 0.11, M.steel, { seg: 18 });
      H.rod([u, ceilY(s) - 0.085, s], [u, ceilY(s), s], 0.012, M.steel);
    },
    /** Oak rail along the hull side at height y (the ledge over the wainscot, the batten over the windows). */
    rail(s0, s1, y, deep, high = 0.03) {
      const ss = range(s0, s1, 0.35);
      const P = (d, yy) => ss.map((s) => [sd * (tLin(s, yy) - d), yy, s]);
      K.band(P(0, y), P(deep, y), M.oak, { face: [0, 1, 0] }); K.band(P(deep, y - high), P(deep, y), M.oak, { face: [-sd, 0, 0] }); K.band(P(0, y - high), P(deep, y - high), M.oak, { face: [0, -1, 0] });
    },
    /** Curtain gathered beside a hull window. */
    drape(s) { H.rbox(tLin(s, 1.2) - 0.09, tLin(s, 1.2) - 0.02, s - 0.09, s + 0.09, 0.9, 1.5, M.curtain, 0.03); },
  };
  return t;
}

/** Owner's hull (Full Maestro): the whole port hull is one suite. */
function ownerHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, a0 = 2.46, a1 = 5.42, aft = 5.82, mid = 9.25;

  // --- sleeping cabin aft, s 2.46..5.82, its berth head in an alcove beneath the cockpit settee
  T.floor(2.07, a0, aft);
  T.ceil(COAM, a0, aft);
  H.floor(1.15, 2.07, a0, a1, BED, M.oak, { walk: false });
  H.ceil(1.15, COAM, a0, a1, ALC, M.liner);
  H.wallU(1.15, a0, a1, BED, ALC, 1, M.liner);
  T.wall(COAM, a0, a1, ALC, null, 1, M.liner);
  H.box(COAM - 0.02, COAM + 0.03, a0, a1, ALC - 0.01, ALC + 0.07, M.oak);                  // oak pelmet with its light
  H.box(COAM - 0.06, COAM - 0.03, 3.6, 5.3, ALC - 0.012, ALC, M.lamp);
  T.wall(2.07, a0, a1, SOLE, BED, 1, M.oak);
  H.wallS(a1, 1.15, 2.07, BED, ALC, -1, M.oak); H.wallS(a1, COAM, 2.07, ALC, ceilY(a1), -1, M.oak);
  T.wall(2.07, a1, aft, SOLE, null, 1, M.oak);
  for (const [a, b] of [[a0, 3.7], [5.4, a1]]) H.box(1.15, 2.06, a, b, BED, BED + 0.14, M.oak);  // bedside shelves
  T.berth({ u0: 1.18, u1: 3.28, s0: 3.73, s1: 5.38, f0: 4.1, f1: 5.0, uBase: 2.07, cloth: M.throw, cushions: [M.pillowCream, M.pillowTan, M.pillowCream] });
  H.rod([1.45, BED + 0.14, 3.5], [1.45, BED + 0.34, 3.5], 0.05, M.black, { seg: 12 }); H.rod([1.45, BED + 0.34, 3.5], [1.45, BED + 0.52, 3.5], 0.1, M.linen, { seg: 16 });
  // open treads on a central stringer, up to the smoked door and hatch (shown, but there is no headroom to walk them with the hatch shut)
  for (let i = 0; i < 4; i++) {
    const yT = SOLE + 0.21 * (i + 1), s1 = 3.37 - 0.2 * i;
    H.rbox(2.1, 2.6, s1 - 0.23, s1, yT - 0.04, yT, M.sole, 0.012);
  }
  H.rod([2.35, SOLE, 3.35], [2.35, 0.82, 2.55], 0.035, M.alu);
  H.quad([[1.98, ceilY(2.6) - 0.004, 2.6], [2.61, ceilY(2.6) - 0.004, 2.6], [2.61, ceilY(3.55) - 0.004, 3.55], [1.98, ceilY(3.55) - 0.004, 3.55]], M.daylight, { face: [0, -1, 0] });
  const yS = 1.48;                                                                        // soffit under the deck steps
  H.sheet(a0, [[1.15, BED], [2.07, BED], [2.07, SOLE], [T.out(a0, a0, SOLE) + 0.03, SOLE], [T.out(a0, a0, 0.9) + 0.03, 0.9], [T.out(a0, a0, 1.75) + 0.03, ceilY(a0)], [COAM, ceilY(a0)], [COAM, ALC], [1.15, ALC]],
    M.liner2, { holes: [[[2.05, 1.06], [2.56, 1.06], [2.56, 1.74], [2.05, 1.74]]] });
  const uS = T.out(a0, 2.86, yS) + 0.04;                                                   // panels only: the second deck step (y 1.6) is just above
  H.ceil(2.63, uS, a0, 2.86, yS, M.liner); H.wallS(2.86, 2.63, uS, yS, 1.84, 1, M.liner); H.wallU(2.63, a0, 2.86, yS, 1.84, -1, M.liner);
  H.box(2.64, T.out(a0, 2.82, SOLE), a0, 2.82, SOLE, SOLE + 0.84, M.oak);                // drawers with the television above
  H.box(2.63, T.out(a0, 2.84, 0.79) + 0.04, 2.43, 2.84, SOLE + 0.815, SOLE + 0.842, M.oak);
  for (const yy of [0.28, 0.56]) H.box(2.66, T.out(a0, 2.82, SOLE) - 0.02, 2.82, 2.824, SOLE + yy, SOLE + yy + 0.005, M.black);
  H.box(2.78, 3.5, a0, 2.5, 0.98, 1.41, M.darkGlass);
  H.rod([3.0, SOLE + 0.84, 2.66], [3.0, SOLE + 0.98, 2.66], 0.05, M.counter, { seg: 14, r2: 0.03 });
  T.rail(2.83, aft, 0.86, 0.06); T.rail(2.87, aft, 1.56, 0.05, 0.05); T.drape(4.08); T.drape(5.5);
  for (const [u, s] of [[2.4, 4.3], [3.2, 4.3], [2.9, 5.5], [3.2, 3.2]]) T.lamp(u, s);
  T.hatch(3.02, 3.53, 4.3, 4.82);
  T.bulk(aft, [[2.07, SOLE], [2.07, ceilY(aft)]], M.oak2, [[2.35, 3.4, DOOR]]);

  // --- dressing room and desk amidships, s 5.82..9.25 (under the galley)
  const s7 = PS.s0, s8 = PS.s1;
  T.floor(2.12, aft, mid);
  T.ceil(SIDE, aft, mid);
  for (const [a, b] of [[aft, s7 - 0.01], [s8 + 0.01, mid]]) {
    H.ceil(1.88, SIDE + 0.012, a, b, LOW, M.liner); T.wall(SIDE + 0.008, a, b, LOW, null, 1, M.liner);   // 8 mm off the cabinet backs
  }
  H.quad([[SIDE, ceilY(s7), s7 - 0.01], [SIDE, ceilY(s8), s8 + 0.01], [SIDE, Y.sole + 0.87, s8 + 0.01], [SIDE, Y.sole + 0.87, s7 - 0.01]], M.liner, { face: [-1, 0, 0] });
  for (const [s, d] of [[s7 - 0.01, 1], [s8 + 0.01, -1]]) H.wallS(s, 2.3, SIDE, LOW, Y.sole + 0.83, d, M.oak);
  // sideboard inboard: oak fronts, white splashback, panels above
  const sE = s7 - 0.035;                                                                   // just short of the stair well
  T.wall(2.2, aft, sE, SOLE, 0.78, 1, M.oak);
  H.box(1.9, 2.22, aft, sE, 0.78, 0.81, M.oak);
  H.wallU(1.9, aft, sE, 0.81, 1.16, 1, M.liner);
  H.box(1.89, 1.96, aft, sE, 1.16, LOW, M.oak);
  H.box(1.955, 1.965, aft + 0.05, s7 - 0.06, 1.14, 1.155, M.lamp);
  for (const s of [6.42, 7.03]) { H.box(2.2, 2.204, s - 0.003, s + 0.003, SOLE + 0.08, 0.76, M.black); H.box(1.96, 1.964, s - 0.003, s + 0.003, 1.18, LOW, M.black); }
  H.sheet(s7 - 0.034, [[1.88, 0.27], [1.95, 0.24], [2.1, SOLE], [2.32, SOLE], [2.32, LOW], [1.88, LOW]], M.oak2); H.wallS(s7 - 0.008, 2.2, 2.32, SOLE, LOW, 1, M.oak); T.wall(2.32, s7 - 0.034, s7 - 0.007, SOLE, LOW, 1, M.oak);
  H.wallS(aft + 0.004, 1.9, 2.2, 0.81, LOW, 1, M.oak);
  // locker forward of the stairs
  T.wall(2.15, s8 + 0.02, mid, SOLE, LOW, 1, M.oak); H.wallS(s8 + 0.012, 2.15, 2.3, SOLE, LOW, -1, M.oak);
  H.box(2.15, 2.154, 8.79, 8.796, SOLE + 0.08, LOW - 0.04, M.black);
  // outboard: shelf, desk with its mirror and tub chair, hanging lockers; cream overhead lockers
  H.box(3.45, T.out(5.86, 6.85, 0.6), 5.86, 6.85, 0.64, 0.68, M.oak); H.box(3.5, T.out(5.86, 6.85, SOLE), 5.86, 6.85, SOLE, 0.64, M.oak);
  H.box(3.18, T.out(6.85, 7.78, 0.6), 6.85, 7.78, 0.64, 0.68, M.oak); H.box(3.3, T.out(6.85, 7.78, 0.5), 6.87, 7.76, 0.52, 0.64, M.liner);
  H.box(3.45, T.out(6.85, 6.9, SOLE), 6.85, 6.88, SOLE, 0.64, M.oak);
  H.box(T.out(6.95, 7.7, 0.75) - 0.03, T.out(6.95, 7.7, 0.75), 6.93, 7.72, 0.72, 1.4, M.lamp);
  H.quad([[T.out(6.95, 7.7, 0.75) - 0.035, 0.75, 6.96], [T.out(6.95, 7.7, 0.75) - 0.035, 0.75, 7.69], [T.out(6.95, 7.7, 0.75) - 0.035, 1.37, 7.69], [T.out(6.95, 7.7, 0.75) - 0.035, 1.37, 6.96]], M.mirror, { face: [-1, 0, 0] });
  H.box(3.5, T.out(5.86, 7.78, 1.45) + 0.02, 5.84, 7.78, 1.45, ceilY(7) - 0.005, M.liner);
  H.box(3.49, 3.52, 5.84, 7.78, 1.43, 1.47, M.oak);
  for (const s of [6.48, 7.12]) H.box(3.496, 3.5, s - 0.003, s + 0.003, 1.49, ceilY(7) - 0.02, M.black);
  H.rbox(2.78, 3.2, 7.06, 7.5, SOLE + 0.12, SOLE + 0.44, M.fabricDark, 0.1); H.rbox(2.72, 2.84, 7.04, 7.52, SOLE + 0.3, SOLE + 0.74, M.fabricDark, 0.05);
  H.rod([2.99, SOLE, 7.28], [2.99, SOLE + 0.12, 7.28], 0.14, M.black, { seg: 16 });
  const loc = T.out(7.8, 9.22, SOLE);
  H.wallU(3.17, 7.78, mid, SOLE, ceilY(8.5), -1, M.oak); T.endWall(7.78, 3.17, -1, M.oak);
  for (const s of [8.27, 8.76]) H.box(3.166, 3.17, s - 0.003, s + 0.003, SOLE + 0.08, 1.84, M.black);
  if (loc < 3.2) throw new Error('fp48: lockers outside the hull');
  T.drape(6.86);
  for (const [u, s] of [[2.85, 6.4], [2.85, 7.4], [2.85, 8.6]]) T.lamp(u, s);
  T.hatch(3.02, 3.48, 6.25, 6.77);
  T.bulk(mid, [[2.15, SOLE], [2.15, LOW], [SIDE, LOW], [SIDE, ceilY(mid)]], M.oak2, [[2.27, 2.83, DOOR]]);

  // --- bathroom, s 9.25..11.27: long vanity inboard, walk-in shower outboard
  const b0 = mid + 0.02, b1 = 11.27, yV = 0.8;
  T.floor(2.2, b0 - 0.02, b1, M.sole);
  T.ceil(1.6, mid, b1);
  H.wallS(b0, 1.6, SIDE, yV, ceilY(b0), 1, M.wet); H.wallS(b0, 2.15, 2.28, SOLE, yV + 0.04, 1, M.wet);
  T.wall(2.2, b0, b1, SOLE, yV, 1, M.greige);
  H.box(1.6, 2.22, b0, b1, yV, yV + 0.04, M.counter);
  for (const s of [9.78, 10.27, 10.76]) H.box(2.2, 2.204, s - 0.003, s + 0.003, SOLE + 0.08, yV - 0.02, M.black);
  T.wall(1.6, b0, b1, yV + 0.04, null, 1, M.wet);
  H.box(1.6, 1.66, 9.4, 11.15, 1.12, 1.82, M.greige);                                      // mirror-fronted cupboards
  H.quad([[1.664, 1.14, 9.42], [1.664, 1.14, 11.13], [1.664, 1.8, 11.13], [1.664, 1.8, 9.42]], M.mirror, { face: [1, 0, 0] });
  H.box(1.62, 1.65, 9.4, 11.15, 1.095, 1.115, M.lamp);
  H.wallS(b1 - 0.012, 1.6, 2.5, yV, ceilY(b1), -1, M.wet);
  H.rbox(1.76, 2.12, 9.92, 10.64, yV + 0.04, yV + 0.14, M.counter, 0.03); H.box(1.8, 2.08, 9.96, 10.6, yV + 0.137, yV + 0.142, M.greige);
  H.rod([1.71, yV + 0.04, 10.28], [1.71, yV + 0.28, 10.28], 0.012, M.steel); H.rod([1.71, yV + 0.28, 10.28], [1.88, yV + 0.26, 10.28], 0.012, M.steel);
  T.floor((s) => (s < 10.6 ? 2.88 : 2.88 + ((s - 10.6) * 0.22) / 0.65), b0, b1 - 0.02, M.greige, SOLE + 0.01);
  for (const [p, q] of [[[2.87, b0 + 0.6], [2.87, 10.6]], [[2.87, 10.6], [3.1, 11.25]]]) H.quad([[p[0], SOLE, p[1]], [q[0], SOLE, q[1]], [q[0], 1.84, q[1]], [p[0], 1.84, p[1]]], M.showerGlass);
  H.rod([2.87, 1.84, b0], [2.87, 1.84, 10.6], 0.012, M.black);
  T.showerHead(3.25, 10.1); H.box(3.18, T.out(10.75, 11.2, 0.35), 10.75, 11.24, SOLE, 0.35, M.oak);   // shower bench
  T.lamp(2.5, 9.7); T.lamp(2.5, 10.8); T.lamp(1.95, 9.8); T.lamp(1.95, 10.8); T.hatch(2.75, 3.2, 10.52, 11.1);
  T.bulk(b1, [[2.2, SOLE], [2.2, ceilY(b1)]], M.oak2, [[2.5, 2.97, DOOR]]);

  // --- separate WC, s 11.27..12.17
  forepeak(K, M, T, sd, b1, 2.36);
  T.toilet(2.7, 11.72, true);
  for (const [u0, u1] of [[2.38, 2.62], [3.16, T.out(11.9, 12.15, 0.5)]]) H.box(u0, u1, 11.8, 12.15, SOLE, 0.72, M.oak);
  T.lamp(2.9, 11.6);
}

/** Small compartment ahead of the last bulkhead: floor, ceiling, inboard wall and forward bulkhead. */
function forepeak(K, M, T, sd, s0, u) {
  const s1 = 12.17, H = T.H;
  T.floor(u, s0, s1); T.ceil(u, s0, s1);
  T.wall(u, s0, s1, SOLE, null, 1, M.wet);
  H.wallS(s0 + 0.012, u, 2.5, SOLE, ceilY(s0), 1, M.wet);
  T.bulk(s1, [[u, SOLE], [u, ceilY(s1)]], M.liner2);
}

/** Starboard hull: aft cabin, two heads back to back, forward cabin with a third head in the forepeak. */
function guestHull(K, M, sd) {
  const T = tools(K, M, sd), H = T.H, a0 = 2.46, aft = 5.53, mid = 9.25, q = 2.13;

  // --- aft cabin, s 2.46..5.53, berth head in an alcove beneath the cockpit settee and helm
  T.floor(2.07, a0, aft);
  T.ceil(COAM, 2.86, aft);
  H.floor(1.2, 2.07, a0, aft, BED, M.oak, { walk: false });
  H.ceil(1.2, COAM, 2.86, aft, ALC, M.liner);
  H.wallU(1.215, a0, aft, BED, ALC, 1, M.liner);
  T.wall(COAM, 2.86, aft, ALC, null, 1, M.liner);
  H.box(COAM - 0.02, COAM + 0.03, 2.86, aft, ALC - 0.01, ALC + 0.07, M.oak);
  H.box(COAM - 0.06, COAM - 0.03, 3.5, 5.1, ALC - 0.012, ALC, M.lamp);
  T.wall(2.07, 2.97, aft, SOLE, BED, 1, M.oak);
  for (const [a, b] of [[2.97, 3.48], [5.15, aft]]) H.box(1.2, 2.06, a, b, BED, BED + 0.14, M.oak);
  T.berth({ u0: 1.22, u1: 3.28, s0: 3.5, s1: 5.13, f0: 3.86, f1: 4.78, uBase: 2.07, cloth: M.throwNavy, cushions: [M.pillowSage, M.pillowCream, M.pillowTan] });
  // lockers across the aft end, and the little window that looks out under the cockpit seat
  const uo = T.out(a0, 2.97, SOLE);
  H.box(2.12, uo, a0, 2.97, SOLE, SOLE + 0.84, M.oak); H.wallS(2.969, 2.065, 2.14, SOLE, SOLE + 0.84, 1, M.oak); H.box(1.2, 2.07, a0, 2.97, BED, SOLE + 0.84, M.oak);
  H.box(2.04, T.out(a0, 2.99, 0.79) + 0.04, 2.43, 2.99, SOLE + 0.815, SOLE + 0.844, M.oak);
  for (const u of [2.5, 2.95, 3.38]) H.box(u - 0.003, u + 0.003, 2.97, 2.974, SOLE + 0.08, SOLE + 0.8, M.black);
  H.sheet(a0, [[1.2, 0.79], [T.out(a0, a0, 0.79) + 0.05, 0.79], [T.out(a0, a0, ALC) + 0.05, ALC], [1.2, ALC]], M.liner2, { holes: [[[2.05, 1.09], [2.58, 1.09], [2.58, 1.29], [2.05, 1.29]]] });
  for (const [a, b, c, d] of [[2.03, 2.6, 1.07, 1.09], [2.03, 2.6, 1.29, 1.31], [2.03, 2.05, 1.07, 1.31], [2.58, 2.6, 1.07, 1.31]]) H.box(a, b, a0, a0 + 0.012, c, d, M.black);
  H.box(1.2, T.out(a0, 2.86, ALC) + 0.03, a0 - 0.01, 2.86, ALC, ALC + 0.02, M.liner);       // soffit under the seat and deck steps
  H.sheet(2.86, [[COAM, ALC], [T.out(2.86, 2.86, ALC) + 0.04, ALC], [T.out(2.86, 2.86, 1.75) + 0.04, ceilY(2.86)], [COAM, ceilY(2.86)]], M.liner2);
  H.rbox(2.64, 2.8, a0 + 0.02, a0 + 0.07, 0.82, 1.32, M.curtain, 0.02);
  H.rod([3.1, SOLE + 0.84, 2.7], [3.1, SOLE + 0.97, 2.7], 0.06, M.tableTop, { seg: 14, r2: 0.04 });
  T.rail(2.98, aft, 0.86, 0.06); T.rail(2.87, aft, 1.56, 0.05, 0.05); T.drape(3.4); T.drape(4.9);
  for (const [u, s] of [[2.4, 4.0], [3.2, 3.6], [2.8, 5.3]]) T.lamp(u, s);
  T.hatch(3.02, 3.52, 4.3, 4.8);
  T.bulk(aft, [[2.07, SOLE], [2.07, BED], [1.2, BED], [1.2, ALC], [COAM, ALC], [COAM, ceilY(aft)]], M.oak2, [[2.32, 3.17, DOOR]]);

  // --- passage, s 5.53..9.25, with a lobby at each end for the cabin it serves
  T.floor(q, aft, mid);
  T.ceil(q, aft, SLOT[0], 2.8); T.ceil(SIDE, SLOT[0], mid, 2.8);
  T.ceil(2.8, aft, mid);
  H.ceil(q, SIDE, SLOT[1], mid, LOW, M.liner); T.wall(SIDE, SLOT[1], mid, LOW, null, 1, M.liner);
  T.wall(q, aft, SS.s0, SOLE, null, 1, M.oak);
  T.wall(q, SS.s1, SLOT[1], SOLE, Y.sole + 0.86, 1, M.oak); T.wall(q, SLOT[1], mid, SOLE, LOW, 1, M.oak);
  H.wallS(SLOT[0], q, SIDE, ceilY(SLOT[0]) - 0.02, ceilY(SLOT[0]) + 0.02, 1, M.oak);
  for (const s of [6.42, 6.44, 8.42]) H.box(q, q + 0.004, s - 0.003, s + 0.003, SOLE + 0.08, 1.78, M.black);
  H.box(q, q + 0.012, 7.68, 8.28, SOLE + 0.12, SOLE + 0.97, M.darkGlass); H.rod([q + 0.012, SOLE + 0.55, 7.98], [q + 0.02, SOLE + 0.55, 7.98], 0.19, M.alu, { seg: 24 });  // washer-dryer
  for (const [s, yt] of [[6.42, 1.76], [8.4, 1.76]]) {                                     // lobby doors across the passage
    const top = s < 7 ? ceilY(s) : LOW;
    H.sheet(s, [[q, SOLE], [2.8, SOLE], [2.8, ceilY(s)], [SIDE, ceilY(s)], [SIDE, top], [q, top]], M.oak2, { holes: [[[2.26, SOLE + 0.02], [2.76, SOLE + 0.02], [2.76, yt], [2.26, yt]]] });
  }
  T.lamp(2.5, 5.95); T.lamp(2.68, 7.4); T.lamp(2.68, 8.9);

  // two heads back to back outboard of it, each entered across a cut corner
  T.screen([2.8, 6.07], [2.8, 8.7], M.oak, M.wet);
  T.screen([3.27, aft], [2.8, 6.07], M.oak, M.wet, DOOR); T.screen([2.8, 8.7], [3.27, mid], M.oak, M.wet, DOOR);
  for (const [p, r] of [[3.27, aft + 0.03], [2.8, 6.07], [2.8, 8.7], [3.27, mid - 0.03]].entries()) H.box(r[0] - 0.02, r[0] + 0.02, r[1] - 0.02, r[1] + 0.02, SOLE, ceilY(7), p % 3 ? M.oak : M.oak);
  T.bulk(7.38, [[2.8, SOLE], [2.8, ceilY(7.38)]], M.liner2);
  T.endWall(aft + 0.012, 3.27, 1, M.wet); T.endWall(mid - 0.012, 3.27, -1, M.wet);
  T.toilet(3.27, 5.78, false); T.vanity(3.4, 6.22, 6.66);
  T.toilet(3.27, 8.56, true); T.vanity(3.4, 8.06, 8.5);
  for (const [a, b, g] of [[6.74, 7.36, 6.74], [7.4, 8.0, 8.0]]) {
    T.floor(2.82, a, b, M.greige, SOLE + 0.01);
    H.sheet(g, [[2.82, SOLE + 0.01], [2.82, 1.84], [3.3, 1.84], [3.3, SOLE + 0.01]], M.showerGlass);
    T.showerHead(3.3, (a + b) / 2);
  }
  for (const [a, b] of [[6.2, 6.66], [8.06, 8.52]]) {                                      // mirror over each basin
    const u = T.out(a, b, 0.98) - 0.02; H.quad([[u, 1.0, a], [u, 1.0, b], [u, 1.6, b], [u, 1.6, a]], M.mirror, { face: [-1, 0, 0] });
  }
  T.lamp(3.3, 6.3); T.lamp(3.3, 8.4); T.hatch(3.2, 3.48, 6.4, 6.68); T.hatch(3.2, 3.48, 8.1, 8.4);
  T.bulk(mid, [[q, SOLE], [q, LOW], [SIDE, LOW], [SIDE, ceilY(mid)]], M.oak2, [[2.4, 3.2, 1.76]]);

  // --- forward cabin, s 9.25..11.48
  const b0 = mid + 0.02, b1 = 11.48, uW = 0.93;
  T.floor(2.2, b0 - 0.02, b1);
  T.ceil(uW, mid, b1);
  H.floor(uW, 2.22, b0, b1, BED, M.oak, { walk: false });
  T.wall(2.22, b0, b1, SOLE, BED, 1, M.oak);
  T.wall(uW, b0, b1, BED, null, 1, M.liner);
  H.wallS(b0, uW, SIDE, BED, ceilY(b0), 1, M.oak); H.wallS(b0, 2.13, 2.4, SOLE, ceilY(b0), 1, M.oak);
  H.wallS(b1 - 0.012, uW, 2.22, BED, ceilY(b1), -1, M.oak);
  for (const [a, b] of [[b0, 9.6], [11.15, b1]]) H.box(uW, 2.2, a, b, BED, BED + 0.14, M.oak);
  T.berth({ u0: 1.0, u1: 3.0, s0: 9.62, s1: 11.13, f0: 9.95, f1: 10.75, uBase: 2.22, cloth: M.throwNavy, cushions: [M.pillowSage, M.pillowCream, M.pillowSage] });
  H.box(3.3, T.out(9.3, 9.78, SOLE), b0, 9.78, SOLE, ceilY(9.6) - 0.005, M.oak);           // hanging locker
  T.rail(9.79, b1, 0.86, 0.14); T.rail(9.79, b1, 1.56, 0.05, 0.05); T.drape(9.9); T.drape(11.0);
  H.box(uW + 0.01, uW + 0.04, 9.6, 11.15, 1.52, 1.56, M.oak); H.box(uW + 0.04, uW + 0.06, 9.65, 11.1, 1.53, 1.545, M.lamp);
  for (const [u, s] of [[1.7, 9.9], [1.7, 10.9], [2.7, 9.6], [2.7, 11.2]]) T.lamp(u, s);
  T.hatch(2.7, 3.2, 10.52, 11.1);
  T.bulk(b1, [[2.2, SOLE], [2.2, ceilY(b1)]], M.oak2, [[2.53, 3.0, DOOR]]);

  // --- its head in the forepeak, s 11.48..12.17
  forepeak(K, M, T, sd, b1, 2.38);
  H.box(2.39, 2.6, 11.75, 12.15, SOLE + 0.1, SOLE + 0.78, M.greige); H.box(2.38, 2.62, 11.73, 12.16, SOLE + 0.78, SOLE + 0.82, M.counter);
  H.rbox(2.41, 2.6, 11.8, 12.1, SOLE + 0.82, SOLE + 0.9, M.counter, 0.03);
  T.toilet(3.02, 11.72, true);
  T.showerHead(2.8, 11.9);
  T.lamp(2.9, 11.65);
}

/** Waterplane outlines just inside each hull: keeps the viewer's sea out of the cabins, whose soles are below the waterline. */
export function dryOutlines() {
  const ss = range(2.3, 12.4, 0.4);
  return [-1, 1].map((sd) => [...ss.map((s) => [sd * (C - wl(s) - 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C + wl(s) - 0.01), s])]);
}
