// Saloon, galley and hull accommodation - X5 Plus owner's version:
//   port hull:      guest cabin aft and guest cabin forward, each with its own head, off a corridor
//   starboard hull: all owner's suite - berth aft, dressing room, walk-in wardrobe, bathroom forward
// Plan positions are traced from the builder's three-cabin plan. Furniture heights are estimated from
// the builder's photos. In the hulls u is the distance from the boat centreline (|t|).
//
// The heads and wardrobes tuck under the galley and nav counters, as on the real boat, so saloon
// furniture above them is drawn as open faces and the hull rooms carry their own lower ceiling.
// ../xquisitex54 uses this file too, replacing the parts listed in X5 below.

import * as THREE from 'three';
import { Y, C, STAIR, DECK_HATCHES, hatchOutline, wl, deckhead, tLin, tSide, winLo, winHi, yEdge, ceilY, sFront, lerp } from './lines.js';
import { range, uniq, roundPoly, rectOutline, panel, skin, fence, stripWall, pillow } from './util.js';
import { ROOF, PANES, onCeil } from './exterior.js';

const SOLE = Y.hullSole, BED = Y.bed, HI = Y.high - 0.02, top = Y.counter, desk = 1.97;

/** The parts of the interior that another boat may replace. */
const X5 = {
  roof: ROOF,
  escapeHatch: true,                                                         // glass escape hatch in the saloon sole
  coffeeTable: [0.4, 1.24, 8.53, 8.92],                                      // t0, t1, s0, s1
  navPanels: Array.from({ length: 6 }, (_, i) => [-2.12 + i * 0.24, -1.94 + i * 0.24, 0.15, 0.85]), // t0, t1, v0, v1 on the dash
};

export function buildInterior(K, M, F, variant = {}) {
  saloon(K, M, F, { ...X5, ...variant });
  portHull(K, M, F);
  starboardHull(K, M, F);
}

// ------------------------------------------------------------------ saloon

const inner = (sd, d = 0) => (s, y) => [sd * (tSide(s, y) - 0.1 - d), y, s];

function saloon(K, M, F, V) {
  const { FS, roofGrid, roofCells } = V.roof, y = Y.sole, P = K.side(-1), S = K.side(1), [a, b] = STAIR;
  const cush = (t0, t1, s0, s1, y0, y1, r = 0.05) => K.rbox(t0, t1, s0, s1, y0, y1, F.hide, r);

  K.prism([[-1.86, 5.87], [2.02, 5.87], [2.02, a], [1.5, a], [1.5, b], [1.9, b], [1.9, 10.05], [-1.86, 10.05], [-1.86, b], [-1.5, b], [-1.5, a], [-1.86, a]], y - 0.08, y, F.sole, { walk: true });

  // ---- ceiling with the three opening hatches
  const cs = roofGrid(5.88, 10.12);
  skin(K, cs, FS, onCeil, M.liner, [0, -1, 0], roofCells(cs));
  for (const [f, s] of [[-0.45, 6.6], [0.15, 6.6], [-0.45, 7.7], [0.45, 7.6], [0, 8.5], [-0.75, 9.3], [0.75, 9.3], [0, 9.5]]) {
    const [t, yy] = onCeil(s, f); K.rod([t, yy - 0.012, s], [t, yy + 0.01, s], 0.045, M.lamp, { seg: 14 });
  }

  // ---- sides: two windows with a white mullion between them, charcoal band above
  for (const sd of [-1, 1]) {
    const H = K.side(sd), hi = (s) => ceilY(tSide(s, yEdge(s)), s) + 0.03;
    const bay = (s0, s1) => { const r = range(s0, s1, 0.2); return rectOutline(r, (s) => winLo(s) + 0.02, (s) => winHi(s) - 0.01); };
    const BAYS = [[6.62, 8.04], [8.24, 9.96]], holes = BAYS.map((b) => bay(...b));
    stripWall(K, 5.88, 10.1, () => Y.ledge, hi, BAYS.map(([a, b]) => ({ a, b, lo: (s) => winLo(s) + 0.02, hi: (s) => winHi(s) - 0.01 })), inner(sd), M.liner, [-sd, 0, 0]);
    for (const h of holes) { const loop = [...h, h[0]]; K.band(loop.map(([s, yy]) => inner(sd)(s, yy)), loop.map(([s, yy]) => inner(sd, -0.085)(s, yy)), M.liner2); }
    const bs = range(sd < 0 ? 6 : 5.88, 10.1, 0.25);           // to port it starts clear of the helm console
    K.band(bs.map((s) => inner(sd, 0.006)(s, Math.min(hi(s) - 0.1, winHi(Math.max(6.6, s)) + 0.04))), bs.map((s) => inner(sd, 0.006)(s, hi(s))), F.charcoal, { face: [-sd, 0, 0] });
    // ledge at the foot of the windows; over the stairs it ends in a short fascia down to the hull deckhead
    H.floor(1.9, 2.56, 5.88, a, Y.ledge, M.oak, { walk: false }); H.floor(1.9, 2.56, b, 10.1, Y.ledge - (sd < 0 ? 0.1 : 0), M.oak, { walk: false });
    H.wallU(2.47, a, b, HI, Y.ledge + 0.01, -1, M.liner);
    if (sd < 0) K.band(range(b, 10.1, 0.25).map((s) => inner(sd)(s, 1.94)), range(b, 10.1, 0.25).map((s) => inner(sd)(s, Y.ledge + 0.01)), M.liner, { face: [1, 0, 0] }); // upstand behind the nav counter
    stairs(K, M, F, sd);
  }

  // ---- front: windscreen panes either side of the charcoal mast column, shelf below
  const ts = range(-2.4, 2.4, 0.2), front = (d) => (t, yy) => [t, yy, sFront(t) - 0.075 - d], hiF = (t) => ceilY(t, 10.08) + 0.02;
  panel(K, rectOutline(ts, 1.3, hiF), PANES, front(0), M.liner, [0, 0, 1]);
  for (const p of PANES) { const loop = [...p, p[0]]; K.band(loop.map(([t, yy]) => front(0)(t, yy)), loop.map(([t, yy]) => front(-0.08)(t, yy)), M.liner2); }
  const bt = range(-2.2, 2.2, 0.2);
  K.band(bt.map((t) => front(0.006)(t, Math.min(hiF(t) - 0.06, 2.86 - 0.03 * t * t))), bt.map((t) => front(0.006)(t, hiF(t))), F.charcoal, { face: [0, 0, 1] });
  K.box(-0.15, 0.15, 9.88, 10.1, Y.ledge - 0.02, 3.0, F.charcoal);
  K.prism([[-0.58, 9.87], [2.28, 9.87], [2.45, 9.87], [2.42, 10.08], [0, 10.13], [-0.58, 10.12]], Y.ledge - 0.03, Y.ledge + 0.004, M.oak);

  // ---- galley, port aft
  const slab = (poly, yy, th = 0.04, mat = M.counter) => K.prism(poly, yy - th, yy, mat);
  slab([[-2.45, 5.9], [0.08, 5.9], [0.08, 6.47], [-1.83, 6.47], [-1.83, a], [-2.45, a]], top);
  front2(K, M, F, 's', 6.47, -1.83, 0.08, y, top - 0.04, 1, 5, M.oak);                                   // cupboard fronts below the aft counter
  front2(K, M, F, 't', -1.83, 6.47, a, y, top - 0.04, 1, 3, M.oak);
  K.quad([[0.08, y, 5.9], [0.08, y, 6.47], [0.08, top - 0.04, 6.47], [0.08, top - 0.04, 5.9]], M.oak, { face: [1, 0, 0] });
  K.box(-1.53, -0.97, 6.465, 6.482, y + 0.2, y + 0.76, F.inox); K.box(-1.49, -1.01, 6.482, 6.486, y + 0.25, y + 0.56, M.appliance);
  K.box(-1.53, -0.97, 5.97, 6.42, top, top + 0.006, M.appliance);
  K.quad([[-1.62, top, 5.915], [-0.91, top, 5.915], [-0.91, 2.98, 5.915], [-1.62, 2.98, 5.915]], F.inox, { face: [0, 0, -1] });
  K.box(-1.62, -0.91, 5.9, 6.16, 2.78, 3.22, M.oak);                                                        // cupboards over the hob
  K.prism([[-2.35, 5.9], [-1.62, 5.9], [-1.62, 6.16], [-1.83, 6.42], [-2.3, 6.56]], top + 0.42, 3.18, M.oak); // corner unit, set at an angle
  K.prism([[-2.36, 5.91], [-1.62, 5.91], [-1.62, 6.0], [-2.1, 6.4], [-2.36, 6.5]], top, top + 0.42, M.oak);
  K.quad([[-1.66, top + 0.04, 6.045], [-2.06, top + 0.04, 6.378], [-2.06, top + 0.38, 6.378], [-1.66, top + 0.38, 6.045]], M.appliance, { face: [0.64, 0, -0.77] });
  for (const [s0, s1] of [[7.05, 7.36], [7.41, 7.72]]) { K.box(-2.2, -1.9, s0, s1, top, top + 0.004, M.steel); K.box(-2.17, -1.93, s0 + 0.03, s1 - 0.03, top + 0.004, top + 0.006, M.appliance); }
  K.pipe([[-2.27, top, 7.385], [-2.27, top + 0.3, 7.385], [-2.06, top + 0.3, 7.385], [-2.06, top + 0.22, 7.385]], 0.012, M.steel);
  // island
  K.box(-1.06, 0.18, 7.09, 7.74, y, top - 0.04, M.oak); K.prism(roundPoly([[-1.09, 7.06], [0.21, 7.06], [0.21, 7.77], [-1.09, 7.77]], 0.07), top - 0.04, top + 0.012, M.counter);
  seams(K, F, 's', 7.085, -1.06, 0.18, y + 0.05, top - 0.08, -1, 4); seams(K, F, 's', 7.745, -1.06, 0.18, y + 0.05, top - 0.08, 1, 4);

  // glass escape hatch in the sole
  if (V.escapeHatch) { K.rod([0, y, 8.13], [0, y + 0.004, 8.13], 0.24, M.steel, { seg: 32 }); K.rod([0, y, 8.13], [0, y + 0.007, 8.13], 0.215, M.darkGlass, { seg: 32 }); }

  // ---- nav station, port forward
  slab([[-2.47, b], [-1.83, b], [-1.83, 9.27], [-0.58, 9.27], [-0.58, 10.1], [-2.4, 10.02]], desk, 0.04, M.oak);
  front2(K, M, F, 't', -1.83, b, 9.27, y, desk - 0.04, 1, 2, M.oak);
  K.box(-0.64, -0.58, 9.3, 10.0, y, desk - 0.04, M.oak); K.quad([[-1.83, y, 9.95], [-0.6, y, 9.95], [-0.6, desk, 9.95], [-1.83, desk, 9.95]], M.oak, { face: [0, 0, 1] });
  K.quad([[-1.83, y, 9.27], [-1.83, y, 9.95], [-1.83, desk, 9.95], [-1.83, desk, 9.27]], M.oak, { face: [1, 0, 0] });
  const dash = (t0, t1, v0, v1, d, mat, screen) => { const q = (t, v) => [t, lerp(desk, desk + 0.22, v) + d, lerp(9.74, 9.86, v) - d]; K.quad([q(t0, v0), q(t1, v0), q(t1, v1), q(t0, v1)], mat, { face: [0, 0.5, 0.9], screen }); };
  dash(-2.2, -0.66, 0, 1, 0, F.inox); V.navPanels.forEach((p, i) => dash(...p, 0.005, M.appliance, i === 2 ? 'chart' : 'num'));
  K.quad([[-2.2, desk + 0.22, 9.86], [-0.66, desk + 0.22, 9.86], [-0.66, desk + 0.18, 10.05], [-2.2, desk + 0.18, 10.05]], M.black, { face: [0, 1, 0] });
  K.rod([-1.23, y, 8.87], [-1.23, y + 0.05, 8.87], 0.28, M.black, { seg: 18 }); K.rod([-1.23, y, 8.87], [-1.23, y + 0.42, 8.87], 0.03, M.steel);
  K.rbox(-1.47, -0.99, 8.63, 9.1, y + 0.42, y + 0.5, M.black, 0.04); K.rbox(-1.45, -1.01, 8.58, 8.65, y + 0.55, y + 1.0, M.black, 0.03);

  // ---- U-shaped settee, starboard forward, with a low table
  const sb = y + 0.34, sc = y + 0.46;
  K.prism([[-0.58, 8.55], [0.08, 8.55], [0.08, 9.16], [1.53, 9.16], [1.53, 8.55], [1.9, 8.55], [1.9, 9.87], [-0.58, 9.87]], y, sb, M.oak);
  S.floor(1.9, 2.28, 8.55, 9.87, sb, M.oak, { walk: false }); S.wallS(8.55, 1.5, 2.3, y, sb, -1, M.oak);
  cush(-0.57, 0.08, 8.56, 9.72, sb, sc); cush(0.08, 0.8, 9.15, 9.72, sb, sc); cush(0.8, 1.53, 9.15, 9.72, sb, sc); cush(1.53, 2.1, 8.56, 9.72, sb, sc);
  for (const [t0, t1] of [[-0.57, 0.15], [0.16, 0.88], [0.89, 1.61], [1.62, 2.26]]) cush(t0, t1, 9.7, 9.86, sc - 0.04, y + 0.86);
  cush(2.1, 2.25, 8.56, 9.72, sc - 0.04, y + 0.86);
  S.wallU(2.28, 8.53, 9.87, y, Y.ledge, -1, M.oak); S.wallS(8.55, 2.1, 2.28, sb, y + 0.8, -1, M.oak);
  // scatter cushions leaning on the backs, as on Aurelia: dark and pale blue in the corners, two printed ones between
  for (const [t, s, turn, w, h, c] of [[-0.4, 9.56, 0.35, 0.2, 0.2, F.cushDark], [-0.12, 9.5, 0.1, 0.22, 0.21, F.cushPale], [0.42, 9.6, 0, 0.23, 0.13, F.cushLeaf], [1.1, 9.6, 0, 0.23, 0.13, F.cushLeaf], [1.66, 9.52, -0.25, 0.23, 0.22, F.cushPale], [1.98, 9.4, -0.95, 0.21, 0.2, F.cushDark]]) {
    const lean = 0.3, n = [Math.sin(turn), Math.cos(turn)];         // n: which way the back of the cushion faces
    pillow(K, [t, sc + h * Math.cos(lean) + 0.015, s], [w * n[1], 0, -w * n[0]], [h * Math.sin(lean) * n[0], h * Math.cos(lean), h * Math.sin(lean) * n[1]], 0.15, c);
  }
  const [c0, c1, c2, c3] = V.coffeeTable;
  K.box(c0 + 0.04, c1 - 0.04, c2 + 0.04, c3 - 0.04, y, y + 0.4, M.oak); K.prism(roundPoly([[c0, c2], [c1, c2], [c1, c3], [c0, c3]], 0.05), y + 0.4, y + 0.44, M.oak);

  // ---- starboard aft: television counter, drawers under the window, tall fridge/freezer
  slab([[1.35, 7.4], [2.02, 7.4], [2.02, 6.62], [2.45, 6.62], [2.45, a], [1.35, a]], top, 0.04, M.oak);
  front2(K, M, F, 's', 7.42, 1.37, 2.02, y, top - 0.04, -1, 2, M.oak); front2(K, M, F, 't', 2.02, 6.62, 7.42, y, top - 0.04, -1, 2, M.oak);
  K.quad([[1.37, y, 7.42], [1.37, y, a], [1.37, top - 0.04, a], [1.37, top - 0.04, 7.42]], M.oak, { face: [-1, 0, 0] });
  K.quad([[1.37, y, a], [1.5, y, a], [1.5, top, a], [1.37, top, a]], M.oak, { face: [0, 0, -1] });
  K.box(1.37, 2.02, 5.9, 6.6, y, 3.24, M.oak); K.quad([[2.02, top - 0.04, 6.6], [2.45, top - 0.04, 6.6], [2.3, 3.2, 6.6], [2.02, 3.2, 6.6]], M.oak, { face: [0, 0, -1] });
  K.box(1.43, 1.96, 6.6, 6.625, y + 0.62, y + 1.82, F.inox); K.box(1.43, 1.96, 6.6, 6.625, y + 0.08, y + 0.6, F.inox);
  K.rod([1.5, y + 0.8, 6.65], [1.5, y + 1.15, 6.65], 0.012, M.steel); K.rod([1.6, y + 0.52, 6.65], [1.8, y + 0.52, 6.65], 0.01, M.steel);
}

/** Cupboard front: plane axis 's' (transverse) or 't' (fore-and-aft), with door seams and knobs. */
export function front2(K, M, F, axis, at, a0, a1, y0, y1, dir, n, mat) {
  if (axis === 's') K.quad([[a0, y0, at], [a1, y0, at], [a1, y1, at], [a0, y1, at]], mat, { face: [0, 0, -dir] });
  else K.quad([[at, y0, a0], [at, y0, a1], [at, y1, a1], [at, y1, a0]], mat, { face: [dir, 0, 0] });
  seams(K, F, axis, at, a0, a1, y0 + 0.05, y1 - 0.02, dir, n);
}
export function seams(K, F, axis, at, a0, a1, y0, y1, dir, n) {
  const d = at + dir * 0.003, w = (a1 - a0) / n;
  for (let i = 0; i <= n; i++) {
    const c = a0 + i * w, lo = Math.max(Math.min(a0, a1), c - 0.002), hi = Math.min(Math.max(a0, a1), c + 0.002);
    if (axis === 's') K.quad([[lo, y0, d], [hi, y0, d], [hi, y1, d], [lo, y1, d]], F.charcoal, { face: [0, 0, -dir] });
    else K.quad([[d, y0, lo], [d, y0, hi], [d, y1, hi], [d, y1, lo]], F.charcoal, { face: [dir, 0, 0] });
    if (i < n) { // knob near the top corner of each door
      const k = c + w * 0.85, e = at + dir * 0.012, q = [Math.min(at, e), Math.max(at, e)], yk = y1 - 0.09;
      if (axis === 's') K.box(k - 0.012, k + 0.012, q[0], q[1], yk - 0.012, yk + 0.012, F.charcoal); else K.box(q[0], q[1], k - 0.012, k + 0.012, yk - 0.012, yk + 0.012, F.charcoal);
    }
  }
}

/** Six risers from the saloon down into a hull, descending outboard between s = 7.83 and 8.53. */
function stairs(K, M, F, sd) {
  const H = K.side(sd), [a, b] = STAIR, rise = (Y.sole - SOLE) / 6, go = 0.235, u0 = 1.5;
  for (let i = 1; i <= 6; i++) {
    const u = u0 + go * (i - 1), yT = Y.sole - rise * i;
    H.wallU(u, a, b, yT, yT + rise, 1, M.oak);
    if (i < 6) {
      H.floor(u, u + go, a, b, yT, F.sole);
      H.box(u + go - 0.025, u + go + 0.002, a, b, yT - 0.012, yT + 0.003, M.steel);
    }
  }
  H.box(u0 - 0.04, u0 + 0.002, a, b, Y.sole - 0.01, Y.sole + 0.004, M.teak);                  // wood nosing on the top step
  // side walls of the stairwell
  const low = [[u0, 0.86], [1.72, 0.64], [1.98, 0.46], [2.11, 0.0], [2.13, SOLE]];
  const cheek = (s, uT, yT, uEnd) => H.sheet(s, [...low, [uEnd, SOLE], [uEnd, deckhead(s)], [2.6, deckhead(s)], [2.6, HI], [2.47, HI], [2.47, yT], [uT, yT], [uT, Y.sole], [u0, Y.sole]], M.oak2);
  if (sd < 0) { cheek(a, 1.83, top, 2.9); cheek(b, 1.83, desk, 2.9); } else { cheek(a, 1.5, top, 2.92); cheek(b, 1.5, Y.sole + 0.33, 3.03); H.wallS(b, 2.28, 2.5, Y.sole + 0.3, Y.ledge, -1, M.oak); }
  H.rod([1.62, Y.sole + 0.86, a + 0.05], [2.5, Y.sole + 0.1, a + 0.05], 0.016, M.steel);
  H.rod([2.5, Y.sole + 0.1, a + 0.05], [2.5, Y.sole + 0.1, a], 0.012, M.steel); H.rod([1.62, Y.sole + 0.86, a + 0.05], [1.62, Y.sole + 0.86, a], 0.012, M.steel);
  // deckhead over the stairs
  H.ceil(2.47, 2.6, a, b, HI, M.liner); H.quad([[2.6, deckhead(a), a], [2.6, deckhead(b), b], [2.6, HI, b], [2.6, HI, a]], M.liner, { face: [-1, 0, 0] });
}

// --------------------------------------------------------------- hull rooms

/** |t| of the inboard wall at sole level: 2.17, further out where the hull narrows forward. */
const uIn = (s) => Math.max(2.17, C - wl(s) + 0.06);

function tools(K, M, F, sd) {
  const H = K.side(sd);
  const T = {
    H,
    out: (s0, s1, y) => Math.min(tLin(s0, y), tLin(s1, y)) - 0.02,
    floor(u, s0, s1, mat = F.sole, y = SOLE) {
      const ss = range(s0, s1, 0.3), f = typeof u === 'function' ? u : () => u;
      K.band(ss.map((s) => [sd * f(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk: true, face: [0, 1, 0] });
    },
    /** Deckhead under the side deck, from u out to the lining (or to u1). */
    ceil(u, s0, s1, u1) {
      const f = typeof u === 'function' ? u : () => u, holes = DECK_HATCHES.filter(([, s]) => s > s0 && s < s1 && !u1).map(hatchOutline);
      panel(K, rectOutline(range(s0, s1, 0.3), f, (s) => u1 ?? tLin(s, deckhead(s)) + 0.03), holes, (s, x) => [sd * x, deckhead(s), s], M.liner, [0, -1, 0]);
    },
    /** Raised ceiling beneath the saloon furniture, with the fascia where it meets the deckhead. */
    high(u0, u1, s0, s1) {
      H.ceil(u0, u1, s0, s1, HI, M.liner);
      const ss = range(s0, s1, 0.3);
      K.band(ss.map((s) => [sd * u1, deckhead(s), s]), ss.map((s) => [sd * u1, HI, s]), M.liner, { face: [-sd, 0, 0] });
    },
    /** Fore-and-aft wall at u (number or function of s). y1 null = up to the deckhead. dir +1 faces outboard. */
    wall(u, s0, s1, y0, y1, dir, mat) {
      const ss = range(s0, s1, 0.3), f = typeof u === 'function' ? u : () => u, h = (s) => y1 ?? deckhead(s);
      K.band(ss.map((s) => [sd * f(s), y0, s]), ss.map((s) => [sd * f(s), h(s), s]), mat, { face: [sd * dir, 0, 0] });
    },
    /** Transverse panel from an inboard profile [[u, y] bottom..top] out to the lining. doors are outlines. */
    bulk(s, inn, mat, doors = []) {
      const y0 = inn[0][1], y1 = inn[inn.length - 1][1], pts = inn.slice();
      for (let i = 8; i >= 0; i--) { const yy = y0 + ((y1 - y0) * i) / 8; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors });
    },
    lamp(u, s, y) { const yy = y ?? deckhead(s); H.rod([u, yy - 0.012, s], [u, yy + 0.01, s], 0.04, M.lamp, { seg: 14 }); },
    /** Rounded doorway outline with a raised oak trim on both sides. */
    portal(s, u0, u1, yT, r = 0.2) {
      const o = roundPoly([[u0, SOLE + 0.025], [u1, SOLE + 0.025], [u1, yT], [u0, yT]], r, 5).map(([u, y]) => [u, y]);
      const square = [[u0, SOLE + 0.025], [u1, SOLE + 0.025], ...o.slice(12)];
      const big = square.map(([u, y]) => [u + (u > (u0 + u1) / 2 ? 0.05 : -0.05), y > 0.5 ? y + 0.05 : y]);
      for (const d of [-0.03, 0.03]) H.sheet(s + d, [...big], M.oak2, { holes: [square.map(([u, y]) => [u, y + 0.001])] });
      const loop = [...square.slice(1), square[0]];
      K.band(loop.map(([u, y]) => [sd * u, y, s - 0.03]), loop.map(([u, y]) => [sd * u, y, s + 0.03]), M.oak2);
      H.floor(u0, u1, s - 0.04, s + 0.04, SOLE + 0.004, F.sole);
      return square;
    },
    toilet(u0, s0, dir) { // dir +1: cistern at the forward end
      const c = dir > 0 ? s0 + 0.4 : s0 - 0.02;
      H.rbox(u0, u0 + 0.37, dir > 0 ? s0 : s0 + 0.04, s0 + 0.42, SOLE, SOLE + 0.4, M.ceramic, 0.1);
      H.rbox(u0 + 0.01, u0 + 0.36, dir > 0 ? s0 - 0.01 : s0 + 0.03, s0 + 0.43, SOLE + 0.4, SOLE + 0.44, M.ceramic, 0.02);
      H.box(u0 - 0.06, u0 + 0.43, Math.min(c, c + 0.04 * dir) - 0.02, Math.max(c, c + 0.04 * dir) + 0.02, SOLE, SOLE + 0.92, M.wet);
      H.box(u0 + 0.13, u0 + 0.24, c - 0.027, c + 0.027, SOLE + 0.72, SOLE + 0.79, M.steel);
    },
    basin(u0, u1, s0, s1) {
      const y = SOLE + 0.84;
      H.box(u0, u1 - 0.03, s0, s1, SOLE, y - 0.04, M.oak); H.box(u0, u1, s0 - 0.02, s1 + 0.02, y - 0.04, y, M.counter);
      const m = (s0 + s1) / 2;
      H.rbox(u1 - 0.3, u1 + 0.03, m - 0.22, m + 0.22, y - 0.1, y + 0.03, M.ceramic, 0.03); H.box(u1 - 0.26, u1 - 0.01, m - 0.18, m + 0.18, y + 0.03, y + 0.032, M.wet);
      H.rod([u0 + 0.06, y, m], [u0 + 0.06, y + 0.2, m], 0.012, M.steel); H.rod([u0 + 0.06, y + 0.2, m], [u0 + 0.18, y + 0.17, m], 0.012, M.steel);
    },
    showerHead(u, s, y) { H.rod([u, y - 0.1, s], [u, y - 0.085, s], 0.11, M.steel, { seg: 18 }); H.rod([u, y - 0.085, s], [u, y + 0.01, s], 0.012, M.steel); },
    /** Corridor shelf and plinth along the hull side. */
    shelf(s0, s1, u = 3.6, y = 0.55) {
      const ss = range(s0, s1, 0.3), f = (s) => Math.min(u, tLin(s, SOLE) - 0.03);
      K.band(ss.map((s) => [sd * f(s), SOLE, s]), ss.map((s) => [sd * f(s), y, s]), M.oak, { face: [-sd, 0, 0] });
      K.band(ss.map((s) => [sd * f(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), M.oak, { face: [0, 1, 0] });
      for (const s of [s0, s1]) T.bulk(s, [[f(s), SOLE], [f(s), y]], M.oak2);
    },
    /** Double berth lying fore and aft across the hull. head = +1 forward, -1 aft. */
    berth(sHead, sFoot, uA, uB) {
      const dir = Math.sign(sFoot - sHead), s0 = Math.min(sHead, sFoot), s1 = Math.max(sHead, sFoot), ss = range(s0, s1, 0.25);
      K.band(ss.map((s) => [sd * uA(s), BED, s]), ss.map((s) => [sd * (tLin(s, BED) + 0.02), BED, s]), M.oak, { face: [0, 1, 0] });
      const sf = sFoot + dir * 0.0, f = [[uA(sf), SOLE], [uA(sf), BED]];
      T.bulk(sf, f, M.oak2);
      // drawers let into the front of the base
      const u0 = uA(sf) + 0.2, u1 = T.out(sf, sf, SOLE) - 0.22, um = (u0 + u1) / 2;
      for (const [a, b] of [[u0, um - 0.01], [um + 0.01, u1]]) for (const [y0, y1] of [[SOLE + 0.1, SOLE + 0.37], [SOLE + 0.39, SOLE + 0.66]]) {
        H.box(a, b, Math.min(sf, sf + dir * 0.012), Math.max(sf, sf + dir * 0.012), y0, y1, M.oak); H.box((a + b) / 2 - 0.03, (a + b) / 2 + 0.03, Math.min(sf + dir * 0.012, sf + dir * 0.022), Math.max(sf + dir * 0.012, sf + dir * 0.022), y1 - 0.07, y1 - 0.055, F.charcoal);
      }
      // mattress with a rounded foot, under a quilt, and pillows
      const g = 0.05, w = uB - uA(sFoot), m = [];
      const a0 = (s) => Math.max(uA(s) + g, uA(sFoot) + g), b0 = (s) => Math.min(uB, tLin(s, BED) - 0.04);
      const line = range(0, 1, 0.1).map((k) => lerp(sHead + dir * 0.01, sFoot - dir * 0.02, k)), rnd = (k) => (k > 0.8 ? 0.28 * (1 - Math.sqrt(Math.max(0, 1 - ((k - 0.8) / 0.2) ** 2))) : 0);
      line.forEach((s, i) => m.push([a0(s) + rnd(i / 10), s])); line.slice().reverse().forEach((s, i) => m.push([b0(s) - rnd(1 - i / 10), s]));
      H.prism(m, BED, Y.mat, F.quilt);
      const s2 = sHead + dir * 0.1, s3 = sHead + dir * 0.5, um2 = (a0(s2) + b0(s2)) / 2;
      for (const [a, b] of [[a0(s2) + 0.04, um2 - 0.03], [um2 + 0.03, b0(s2) - 0.04]]) pillow(K, [sd * (a + b) / 2, Y.mat + 0.07, (s2 + s3) / 2], [(b - a) / 2, 0, 0], [0, 0.03 * -dir, 0.22], 0.17, sd < 0 ? F.pillow : F.hide);
    },
    /** Cabin side: white below, charcoal padding, oak cupboards above. */
    side(u, s0, s1, n, yFloor = BED) {
      T.wall(u, s0, s1, yFloor, 0.74, 1, M.liner); T.wall(u, s0, s1, 0.74, 1.04, 1, F.padding); T.wall(u, s0, s1, 1.04, null, 1, M.oak);
      if (typeof u === 'number') seams(K, F, 't', sd * u, s0, s1, 1.06, deckhead(s0) - 0.03, sd, n);
    },
    headboard(s, u, dir, yT) { // two padded bands with an oak strip between, and oak above, at the head of the berth
      const d = s + dir * 0.02, cap = (y0, y1, m) => T.bulk(d, [[u, y0], [u, y1]], m);
      T.bulk(s + dir * 0.005, [[u, BED], [u, yT]], M.oak2); cap(0.66, 0.9, F.padding); cap(0.925, 1.16, F.padding);
    },
  };
  return T;
}

/** Aft cabin: the same room in both hulls, berth heads aft under the side-deck step. */
function aftCabin(K, M, F, T, sd, doorway) {
  const H = T.H, u = 2.17, sA = 3.5, sT = 3.97, sF = 5.36, sB = 5.87;
  T.floor(u, sF, sB); T.ceil(u, sT, sB); T.ceil(3.67, sA, sT);
  H.ceil(u, 3.67, sA, sT, Y.tread - 0.1, M.liner); H.wallS(sT, u, 3.67, Y.tread - 0.1, deckhead(sT), 1, M.liner); H.wallU(3.67, sA, sT, Y.tread - 0.1, deckhead(sT), 1, M.liner);
  T.headboard(sA, u, 1, Y.tread - 0.1);
  T.side(u, sA, sF, 5); T.side(u, sF, sB, 1, SOLE);
  T.berth(sA, sF, () => u, 3.68);
  H.box(u, u + 0.3, sF, sF + 0.26, SOLE, SOLE + 0.36, M.oak, { walk: true });          // step up to the berth
  const door = T.portal(sB, ...doorway);
  T.bulk(sB, [[u - 0.02, SOLE], [u - 0.02, deckhead(sB)]], M.oak2, [door]);
  T.lamp(2.5, 4.4); T.lamp(2.5, 5.6); T.lamp(3.5, 5.6);
}

function portHull(K, M, F) {
  const T = tools(K, M, F, -1), H = T.H, [a, b] = STAIR, W = 2.9;
  aftCabin(K, M, F, T, -1, [2.96, 3.56, 1.62]);

  // ---- corridor, s 5.87..10.5, with dividing doorways either side of the stairs
  T.floor(W, 5.87, a); T.floor(W, b, 10.5); T.floor(2.675, a, b);
  T.ceil(2.6, 5.87, 10.5);
  for (const [s0, s1] of [[5.87, 6.72], [7.36, a], [b, 8.98], [9.62, 10.5]]) T.wall(W, s0, s1, SOLE, null, 1, M.oak);
  for (const [s0, s1] of [[6.72, 7.36], [8.98, 9.62]]) {
    T.wall(W, s0, s1, 1.6, null, 1, M.oak); T.wall(W - 0.04, s0, s1, 1.6, null, -1, M.wet);
    for (const s of [s0, s1]) H.wallS(s, W - 0.04, W, SOLE, 1.6, s === s0 ? 1 : -1, M.oak);
    H.ceil(W - 0.04, W, s0, s1, 1.6, M.oak); H.floor(W - 0.045, W + 0.005, s0, s1, SOLE + 0.004, M.oak);
  }
  T.shelf(5.9, a - 0.04); T.shelf(b + 0.04, 10.46);
  for (const s of [a, b]) T.bulk(s, [[W, SOLE], [W, deckhead(s)]], M.oak2, [T.portal(s, 2.96, 3.56, 1.62, 0.12)]);
  T.lamp(3.25, 6.6); T.lamp(3.25, 8.18); T.lamp(3.25, 9.6);

  // ---- heads: inboard half under the galley and the nav station
  head(K, M, F, T, { s0: 5.9, s1: a - 0.02, uHi: 2.6, shower: [5.9, 6.64], basin: [6.78, 7.26], wc: [7.38, 1] });
  head(K, M, F, T, { s0: b + 0.02, s1: 10.47, uHi: 2.42, shower: [9.72, 10.47], basin: [9.12, 9.6], wc: [b + 0.04, -1] });

  // ---- forward cabin, s 10.5..12.98: berth heads forward
  T.bulk(10.5, [[2.02, SOLE + 0.75], [2.02, HI], [2.42, HI], [2.42, deckhead(10.5)]].map(([u, y], i) => (i ? [u, y] : [2.14, SOLE])), M.oak2, [T.portal(10.5, 2.96, 3.5, 1.6)]);
  T.floor(uIn, 10.5, 10.92); T.ceil(uIn, 10.5, 12.98);
  T.side(uIn, 10.92, 12.98, 5); T.side(uIn, 10.5, 10.92, 1, SOLE);
  T.berth(12.98, 10.92, uIn, 3.9); T.headboard(12.98, uIn(12.98), -1, deckhead(12.98));
  H.box(uIn(10.9) + 0.01, uIn(10.9) + 0.3, 10.66, 10.92, SOLE, SOLE + 0.36, M.oak, { walk: true });
  T.lamp(2.9, 10.75); T.lamp(2.9, 12.3);
}

/** En-suite head between the hull's inboard side and the corridor wall at u = 2.9. */
function head(K, M, F, T, o) {
  const H = T.H, W = 2.885, { s0, s1, uHi } = o, [h0, h1] = o.shower, doorS = s0 < 7 ? [6.72, 7.36] : [8.98, 9.62];
  H.floor(2.15, W + 0.02, s0, s1, SOLE, M.wet); T.ceil(uHi, s0, s1, W + 0.02); T.high(2.02, uHi, s0, s1);
  T.wall(2.15, s0, s1, SOLE, 0.5, 1, M.wet); H.floor(2.02, 2.15, s0, s1, 0.5, M.ceramic, { walk: false }); H.wallU(2.02, s0, s1, 0.5, HI, 1, M.wet);
  for (const [a, b] of [[s0, doorS[0]], [doorS[1], s1]]) T.wall(W, a, b, SOLE, null, -1, M.wet);
  for (const [s, dir] of [[s0, 1], [s1, -1]]) { H.wallS(s, 2.15, W, SOLE, deckhead(s), dir, M.wet); H.wallS(s, 2.02, 2.15, 0.5, deckhead(s), dir, M.wet); H.wallS(s, 2.02, uHi, deckhead(s), HI, dir, M.wet); }
  // shower behind a curved frosted screen
  const sIn = s0 < 7 ? h1 : h0, d = s0 < 7 ? -1 : 1, scr = [[2.15, sIn], [2.32, sIn], [2.5, sIn + d * 0.02], [2.7, sIn + d * 0.1], [2.82, sIn + d * 0.24], [2.86, sIn + d * 0.42]];
  H.box(2.16, W, Math.min(h0, sIn), Math.max(h1, sIn), SOLE, SOLE + 0.02, M.ceramic);
  fence(K, scr.slice(2).map(([u, s]) => [T.H.sd * u, s]), SOLE + 0.02, 1.6, M.showerGlass); K.pipe(scr.map(([u, s]) => [T.H.sd * u, 1.6, s]), 0.012, M.steel);
  T.showerHead(2.45, (h0 + h1) / 2, HI);
  T.basin(2.15, 2.48, ...o.basin);
  H.wallU(2.026, o.basin[0] - 0.1, o.basin[1] + 0.1, 1.0, 1.75, 1, F.mirror);
  T.toilet(2.44, o.wc[0], o.wc[1]);
  T.lamp(2.35, (o.basin[0] + o.basin[1]) / 2, HI); T.lamp(2.75, (s0 + s1) / 2);
}

function starboardHull(K, M, F) {
  const T = tools(K, M, F, 1), H = T.H, [a, b] = STAIR, uH = 2.6, uF = 2.42;
  aftCabin(K, M, F, T, 1, [2.5, 3.58, 1.64, 0.3]);

  // ---- dressing room, s 5.87..7.83: wardrobe, dressing table with mirror, settee under the window
  T.floor(2.43, 5.87, 7.07); T.floor(2.18, 7.07, a); T.ceil(uH, 5.87, a); T.high(2.05, uH, 5.87, a);
  H.wallS(5.875, 2.05, uH, deckhead(5.9), HI, 1, M.liner);
  H.wallU(2.43, 5.87, 6.5, SOLE, HI, 1, M.oak); seams(K, F, 't', 2.43, 5.9, 6.5, SOLE + 0.04, HI - 0.04, 1, 2);
  H.wallS(6.5, 2.05, 2.43, 0.5, HI, 1, M.oak);
  H.wallU(2.43, 6.5, 7.07, SOLE, 0.47, 1, M.oak); seams(K, F, 't', 2.43, 6.5, 7.07, SOLE + 0.04, 0.45, 1, 1);
  for (const yy of [-0.02, 0.2]) H.wallU(2.433, 6.52, 7.05, yy, yy + 0.004, 1, F.charcoal);
  H.prism([[2.05, 6.5], [2.45, 6.5], [2.45, 7.07], [2.6, 7.4], [2.94, 7.68], [2.94, a], [2.05, a]], 0.47, 0.5, M.oak);
  H.wallU(2.2, 7.07, a, SOLE, 0.47, 1, M.oak); H.wallS(7.07, 2.2, 2.43, SOLE, 0.47, 1, M.oak); H.box(2.72, 2.92, 7.68, a - 0.01, SOLE, 0.47, M.oak);
  H.wallU(2.05, 6.5, a, 0.5, HI, 1, M.liner); H.wallU(2.056, 6.62, a - 0.06, 0.62, 1.25, 1, F.mirror);
  H.box(2.06, 2.4, 6.5, a, 1.35, 1.39, M.oak); H.box(2.1, 2.3, 6.7, 7.0, 1.39, 1.62, F.charcoal);
  H.box(3.3, T.out(5.95, 6.98, SOLE), 5.95, 6.98, SOLE, SOLE + 0.34, M.oak);
  H.rbox(3.28, T.out(5.95, 6.98, 0.2), 5.95, 6.46, SOLE + 0.34, SOLE + 0.46, F.hide); H.rbox(3.28, T.out(5.95, 6.98, 0.2), 6.47, 6.98, SOLE + 0.34, SOLE + 0.46, F.hide);
  for (const s of [5.95, 6.47]) H.rbox(3.62, T.out(5.95, 6.98, 0.4), s, s + 0.51, SOLE + 0.42, SOLE + 0.95, F.hide, 0.05);
  T.shelf(7.02, a - 0.04); T.shelf(b + 0.04, 10.46);
  T.lamp(2.9, 6.4); T.lamp(2.9, 7.4); T.lamp(2.3, 7.2, HI);

  // ---- landing at the foot of the stairs, sliding door aft
  T.floor(2.675, a, b); T.ceil(uH, a, b);
  T.bulk(a, [[2.92, SOLE], [2.92, deckhead(a)]], M.oak2, [T.portal(a, 2.98, 3.56, 1.62, 0.12)]);
  T.lamp(3.2, 8.18);

  // ---- walk-in wardrobe, s 8.53..10.5
  T.floor(2.3, 9.07, 9.94); T.floor(2.94, b, 9.08); T.floor(2.94, 9.93, 10.5);
  T.ceil(uF, b, 10.5); T.high(2.3, uF, b, 10.5);
  H.wallU(2.3, 9.07, 9.94, SOLE, HI, 1, M.oak); seams(K, F, 't', 2.3, 9.07, 9.94, SOLE + 0.04, HI - 0.04, 1, 2);
  H.wallU(3.03, b, 9.07, SOLE, deckhead(8.8), 1, M.oak); H.wallU(2.96, 9.94, 10.5, SOLE, deckhead(10), 1, M.oak);
  for (const [s, u, d] of [[9.07, 3.03, 1], [9.94, 2.96, -1]]) {
    H.wallS(s, 2.3, u, SOLE, deckhead(s), d, M.oak); H.wallS(s, 2.3, uF, deckhead(s), HI, d, M.oak); seams(K, F, 's', s, 2.3, u, SOLE + 0.04, deckhead(s) - 0.04, d, 2);
  }
  T.lamp(2.7, 9.5); T.lamp(3.25, 9.5);

  // ---- bathroom, s 10.5..12.98: double vanity inboard, seat outboard, walk-in shower forward
  const e = 12.96, uV = (s) => Math.max(2.43, uIn(s));
  T.bulk(10.5, [[2.14, SOLE], [2.14, 0.5], [2.3, 0.5], [2.3, HI], [uF, HI], [uF, deckhead(10.5)]], M.oak2, [T.portal(10.5, 3.0, 3.54, 1.6, 0.12)]);
  T.bulk(10.535, [[uIn(10.5), SOLE], [uIn(10.5), deckhead(10.5)]], M.liner2, [[[2.95, SOLE + 0.02], [3.59, SOLE + 0.02], [3.59, 1.65], [2.95, 1.65]]]);
  T.floor(uIn, 10.5, 12.25); T.floor(uIn, 12.25, e, M.wet, SOLE + 0.012); T.ceil(uIn, 10.5, e);
  T.wall(uIn, 10.5, e, SOLE, null, 1, M.wet);
  T.toilet(2.46, 10.68, -1);
  const v0 = 11.2, v1 = 12.15;
  H.box(uIn(v1), 2.8, v0, v1, SOLE, SOLE + 0.8, M.oak); seams(K, F, 't', 2.8, v0, v1, SOLE + 0.05, SOLE + 0.78, 1, 4); H.box(uIn(v1), 2.83, v0 - 0.02, v1 + 0.02, SOLE + 0.8, SOLE + 0.84, M.ceramic);
  for (const s of [11.44, 11.91]) { H.rbox(2.5, 2.85, s - 0.19, s + 0.19, SOLE + 0.74, SOLE + 0.87, M.ceramic, 0.03); H.rod([2.43, SOLE + 0.84, s], [2.43, SOLE + 1.03, s], 0.012, M.steel); H.rod([2.43, SOLE + 1.03, s], [2.56, SOLE + 1.0, s], 0.012, M.steel); }
  H.box(uIn(v1), 2.43, 10.62, v1, 1.0, 1.62, M.oak); H.wallU(2.434, 10.64, v1 - 0.02, 1.02, 1.6, 1, F.mirror); seams(K, F, 't', 2.436, 10.64, v1 - 0.02, 1.02, 1.6, 1, 5);
  // outboard locker that doubles as a seat, with a teak top
  const ob = (s) => Math.min(3.42, tLin(s, SOLE) - 0.06), os = range(11.2, 12.25, 0.21);
  K.band(os.map((s) => [ob(s), SOLE, s]), os.map((s) => [ob(s), SOLE + 0.46, s]), M.wet, { face: [-1, 0, 0] });
  K.band(os.map((s) => [ob(s) - 0.02, SOLE + 0.46, s]), os.map((s) => [tLin(s, SOLE + 0.46) + 0.02, SOLE + 0.46, s]), M.teak, { face: [0, 1, 0] });
  T.bulk(11.2, [[ob(11.2), SOLE], [ob(11.2), SOLE + 0.46]], M.liner2);
  // shower screen with an open doorway, and the laundry cupboard door beyond it
  T.bulk(12.25, [[uIn(12.25), SOLE + 0.02], [uIn(12.25), 1.62]], M.showerGlass, [[[2.72, SOLE + 0.04], [3.24, SOLE + 0.04], [3.24, 1.56], [2.72, 1.56]]]);
  H.box(2.7, 2.72, 12.235, 12.265, SOLE, 1.62, M.steel); H.box(3.24, 3.26, 12.235, 12.265, SOLE, 1.62, M.steel);
  T.bulk(e, [[uIn(e), SOLE], [uIn(e), deckhead(e)]], M.liner2);
  H.box(2.66, 3.2, e - 0.02, e, SOLE + 0.1, 1.5, M.wet); H.box(3.1, 3.14, e - 0.035, e - 0.02, 0.6, 0.72, M.steel);
  T.showerHead(2.95, 12.62, deckhead(12.62));
  T.lamp(2.9, 10.9); T.lamp(2.9, 11.8); T.lamp(3.2, 12.4);
}
