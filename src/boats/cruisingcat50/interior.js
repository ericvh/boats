// Saloon, galley and nav station - Cruising cat 50 owner's version. The rooms in the hulls are in cabins.js.
// Plan positions are traced from the builder's three-cabin plan. Furniture heights are estimated from the builder's photos,
// and so is the joinery: door and drawer fronts, handles, lamps and equipment follow the photos listed in NOTES.md.
//
// The heads and wardrobes tuck under the galley and nav counters, as on the real boat, so saloon
// furniture above them is drawn as open faces and the hull rooms carry their own lower ceiling.
// ../cruisingcat54 uses this file too, replacing the parts listed in Cruising cat 50 below.

import * as THREE from 'three';
import { Y, STAIR, deckhead, tSide, tEdge, winLo, winHi, yEdge, ceilY, sFront, lerp, smooth } from './lines.js';
import { range, roundPoly, rectOutline, panel, skin, stripWall, pillow } from './util.js';
import { ROOF, PANES, onCeil, leaning, sink } from './exterior.js';
import { display } from './helm.js';
import { fittings } from './parts.js';
import { buildCabins } from './cabins.js';

const SOLE = Y.hullSole, HI = Y.high - 0.02, top = Y.counter, desk = 1.97, y = Y.sole, UP = [0, 1, 0], DN = [0, -1, 0], FWD = [0, 0, -1];

/** The parts of the interior that another boat may replace. */
const CAT50 = {
  roof: ROOF,
  escapeHatch: true,                                                         // glass escape hatch in the saloon sole
  coffeeTable: [0.4, 1.24, 8.53, 8.92],                                      // t0, t1, s0, s1
  navPanels: [0, 1, 2, 3, 4, 5].map((i) => [-2.15 + i * 0.185, -2.0 + i * 0.185, 0.2, 0.8]), // t0, t1, v0, v1 on the dash
  navFace: 'boom',                                                           // finish of the dash
  displays: ['thermo', 'touch'],                                             // on the side of the fridge, by the door
  blinds: false, sprayer: false,
};

export function buildInterior(K, M, F, variant = {}) {
  const V = { ...CAT50, ...variant }, X = fittings(K, M, F), kit = [K, M, F, X, V];
  shell(...kit); galley(...kit); nav(...kit); lounge(...kit); media(...kit);
  buildCabins(K, M, F, X);
}

const inner = (sd, d = 0) => (s, yy) => [sd * (tSide(s, yy) - 0.1 - d), yy, s];
const rect = (t0, t1, s0, s1) => [[t0, s0], [t1, s0], [t1, s1], [t0, s1]];

// ------------------------------------------------------------------ sole, ceiling, sides and front

function shell(K, M, F, X, V) {
  const { FS, HATCHES, roofGrid, roofCells } = V.roof, [a, b] = STAIR;
  K.prism([[-1.86, 5.87], [2.02, 5.87], [2.02, a], [1.5, a], [1.5, b], [1.9, b], [1.9, 10.05], [-1.86, 10.05], [-1.86, b], [-1.5, b], [-1.5, a], [-1.86, a]], y - 0.08, y, F.sole, { walk: true });

  // ---- ceiling: battened panels, opening hatches with their blinds, lamps, speakers and air outlets
  const cs = roofGrid(5.88, 10.12);
  skin(K, cs, FS, onCeil, M.liner, DN, roofCells(cs));
  const cY = (t, s) => { const f = t / tEdge(s); let i = 0; while (i < FS.length - 2 && f > FS[i + 1]) i++; return lerp(onCeil(s, FS[i])[1], onCeil(s, FS[i + 1])[1], (f - FS[i]) / (FS[i + 1] - FS[i])); }; // as drawn, between the grid lines
  const at = (t, s, d = 0.004) => [t, cY(t, s) - d, s], clear = (t, s) => !HATCHES.some(([f0, f1, s0, s1]) => t / tEdge(s) > f0 - 0.03 && t / tEdge(s) < f1 + 0.03 && s > s0 - 0.06 && s < s1 + 0.06);
  const joint = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) { const [p, q] = [pts[i], pts[i + 1]]; if (clear(...p) && clear(...q)) X.ink((m) => K.quad([at(p[0] - w[0], p[1] - w[1]), at(p[0] + w[0], p[1] + w[1]), at(q[0] + w[0], q[1] + w[1]), at(q[0] - w[0], q[1] - w[1])], m, { face: DN }), 'joint'); } };
  for (const t of [-1.75, -1.65, -0.2, -0.1, 1.78, 1.88]) joint(range(5.95, 9.85, 0.3).map((s) => [t, s]), [0.0025, 0]);
  for (const s of [7.1, 8.95]) joint(range(-2.1, 2.1, 0.2).map((t) => [t, s]), [0, 0.0025]);
  for (const [t, s] of [[-1.0, 6.55], [0.35, 6.55], [-1.0, 7.5], [1.05, 7.45], [0, 8.4], [-1.55, 9.2], [1.6, 9.15], [0.3, 9.55], [-0.4, 9.55]]) X.downlight(at(t, s, 0));
  for (const t of [-1.95, 1.98]) X.speaker(X.frame(at(t, 6.9, 0.001), DN, FWD), 0, 0, 0.085);
  for (const t of [0.75, -0.65]) { const L = X.frame(at(t, 6.1, 0.001), DN, FWD); L.box(-0.2, 0.2, -0.045, 0.045, 0, 0.01, 'plastic', 0.004); L.print(-0.185, 0.185, -0.032, 0.032, 0.0115, 'louvre'); }
  for (const [f0, f1, s0, s1] of HATCHES) {
    X.tube([[f0, s0], [f1, s0], [f1, s1], [f0, s1]].map(([f, s]) => { const p = onCeil(s, f); return [p[0], p[1] - 0.002, p[2]]; }), 0.017, 'plastic', { seg: 6, closed: true });
    const p = (s, f, d) => { const q = onCeil(s, f); return [q[0], q[1] - d, q[2]]; }; X.beam(p(s0 - 0.035, f0, 0.02), p(s0 - 0.035, f1, 0.02), 0.06, 0.036, 'plastic');   // blind cassette
  }

  // ---- sides: three windows with leaning uprights between them, charcoal band above (the example boat 14, 17 and 20)
  const lean = (s) => smooth(6.6, 7.3, s) * (1 - smooth(9.4, 9.95, s)), BAYS = [[6.7, 7.5], [7.7, 8.85], [9.05, 9.96]];
  for (const sd of [-1, 1]) {
    const H = K.side(sd), hi = (s) => ceilY(tSide(s, yEdge(s)), s) + 0.03, on = (d) => leaning(inner(sd, d), lean), lo = (s) => winLo(s) + 0.02, up = (s) => winHi(s) - 0.01;
    stripWall(K, 5.88, 10.1, () => Y.ledge, hi, BAYS.map(([s0, s1]) => ({ a: s0, b: s1, lo, hi: up })), on(0), F.lining, [-sd, 0, 0]);
    for (const [s0, s1] of BAYS) {
      const h = rectOutline(range(s0, s1, 0.2), lo, up), loop = [...h, h[0]]; K.band(loop.map(([s, yy]) => on(0)(s, yy)), loop.map(([s, yy]) => on(-0.085)(s, yy)), M.gel2);
      X.tube(h.map(([s, yy]) => on(0.002)(s, yy)), 0.012, 'boom', { seg: 5, closed: true });
      if (V.blinds) { // pleated blind drawn down a hand's breadth
        const r = range(s0 + 0.03, s1 - 0.03, 0.22), m = (s0 + s1) / 2, g = K.band(r.map((s) => on(-0.012)(s, up(s) - 0.005)), r.map((s) => on(-0.012)(s, Math.max(lo(s) + 0.03, up(s) - 0.15))), F.atlas, { face: [-sd, 0, 0] });
        X.wrap(g, 'pleat', on(0)(m, up(m) - 0.08), [0, 0, (s1 - s0) / 2], [0, 0.09, 0]); X.tube(r.map((s) => on(-0.01)(s, Math.max(lo(s) + 0.03, up(s) - 0.15))), 0.009, 'plastic', { seg: 5 });
      }
    }
    const bs = range(sd < 0 ? 6 : 5.88, 10.1, 0.25), edge = (s) => Math.min(hi(s) - 0.1, winHi(Math.max(6.6, s)) + 0.04);           // to port it starts clear of the helm console
    K.band(bs.map((s) => inner(sd, 0.006)(s, edge(s))), bs.map((s) => inner(sd, 0.006)(s, hi(s))), F.charcoal, { face: [-sd, 0, 0] }); X.tube(bs.map((s) => inner(sd, 0.004)(s, edge(s))), 0.008, 'dark', { seg: 5 });
    // ledge at the foot of the windows; over the stairs it ends in a short fascia down to the hull deckhead
    for (const [s0, s1, d] of [[5.88, a, 0], [b, 10.1, sd < 0 ? 0.1 : 0]]) { const r = range(s0, s1, 0.3); K.band(r.map((s) => [sd * 1.9, Y.ledge - d, s]), r.map((s) => [sd * (tSide(s, Y.ledge) - 0.085), Y.ledge - d, s]), M.oak, { face: UP }); }
    H.wallU(2.47, a, b, HI, Y.ledge + 0.01, -1, F.lining);
    if (sd < 0) K.band(range(b, 10.1, 0.25).map((s) => inner(sd)(s, 1.94)), range(b, 10.1, 0.25).map((s) => inner(sd)(s, Y.ledge + 0.01)), F.lining, { face: [1, 0, 0] }); // upstand behind the nav counter
    stairs(K, M, F, X, sd);
  }

  // ---- front: windscreen panes either side of the charcoal mast column with its moulded head, shelf and rail below
  const ts = [-2.4, -2.2, -2.02, ...range(-2, 2, 0.2), 2.02, 2.2, 2.4], front = (d) => (t, yy) => [t, yy, sFront(t) - 0.075 - d], hiF = (t) => ceilY(t, 10.08) + 0.02;
  panel(K, rectOutline(ts, (t) => (Math.abs(t) > 2.01 ? Y.high : 1.3), hiF), PANES, front(0), F.lining, [0, 0, 1]);   // outboard of |t| 2 it stops at the hull-room ceilings, so it can't be seen from the heads
  for (const p of PANES) { const loop = [...p, p[0]]; K.band(loop.map(([t, yy]) => front(0)(t, yy)), loop.map(([t, yy]) => front(-0.08)(t, yy)), M.gel2); X.tube(p.map(([t, yy]) => front(0.002)(t, yy)), 0.012, 'boom', { seg: 5, closed: true }); }
  const bt = range(-2.2, 2.2, 0.2);
  K.band(bt.map((t) => front(0.006)(t, Math.min(hiF(t) - 0.06, 2.86 - 0.03 * t * t))), bt.map((t) => front(0.006)(t, hiF(t))), F.charcoal, { face: [0, 0, 1] });
  X.soft(rect(-0.14, 0.14, 9.86, 10.1), Y.ledge - 0.02, 2.95, F.charcoal, 0.03);
  for (const [w, y0, y1] of [[0.17, 2.82, 2.86], [0.21, 2.86, 2.9], [0.26, 2.9, 3.0]]) X.soft(rect(-w, w, 10.0 - w, 10.12), y0, y1, M.liner, 0.016);
  for (const sd of [-1, 1]) X.soft(rect(sd * 0.15, sd * 0.2, 9.95, 10.12), Y.ledge, 2.86, M.liner, 0.012);
  X.soft([[-0.58, 9.87], [2.45, 9.87], [2.42, 10.08], [0, 10.13], [-0.58, 10.12]], Y.ledge - 0.03, Y.ledge + 0.006, M.oak, 0.01);
  X.tube([[0.3, Y.ledge, 9.97], [0.3, Y.ledge + 0.07, 9.97], [1.75, Y.ledge + 0.07, 9.94], [1.75, Y.ledge, 9.94]], 0.009, 'dark', { bend: 0.03 }); for (const t of [0.8, 1.28]) K.rod([t, Y.ledge, 9.955], [t, Y.ledge + 0.07, 9.955], 0.006, M.black, { seg: 6 });

  if (V.escapeHatch) { // glass escape hatch in the sole, in an oak ring
    const o = [0, y, 8.13]; X.lathe(o, UP, [[0.27, 0], [0.265, 0.005], [0.235, 0.006]], M.oak, 32); X.lathe(o, UP, [[0.235, 0.0075], [0.215, 0.0085], null, [0.215, 0.0085], [0.21, 0.007]], M.steel, 32); X.lathe(o, UP, [[0.212, 0.0072], [0.001, 0.0072]], M.darkGlass, 32);
    for (const q of [0.6, 3.74]) X.latch(X.frame([0.16 * Math.cos(q), y + 0.0075, 8.13 + 0.16 * Math.sin(q)], UP, FWD));
  }
  for (const [t, s] of [[-0.95, 8.35], [0.55, 6.1]]) X.trap(t, t + 0.55, s, s + 0.55, y);
}

/** Six risers from the saloon down into a hull, descending outboard between s = 7.83 and 8.53. */
function stairs(K, M, F, X, sd) {
  const H = K.side(sd), [a, b] = STAIR, rise = (Y.sole - SOLE) / 6, go = 0.235, u0 = 1.5;
  for (let i = 1; i <= 6; i++) {
    const u = u0 + go * (i - 1), yT = Y.sole - rise * i;
    H.wallU(u, a, b, yT, yT + rise, 1, M.oak);
    if (i < 6) {
      H.floor(u, u + go, a, b, yT, F.sole);
      H.box(u + go - 0.025, u + go + 0.002, a, b, yT - 0.012, yT + 0.003, M.steel);
      if (i % 2) X.frame([sd * (u + 0.15), yT + 0.13, a + 0.001], FWD).disc(0, 0, 0, 0.006, 0.02, M.lamp, { seg: 10 });                                                                       // step light in the cheek
    }
  }
  H.box(u0 - 0.04, u0 + 0.002, a, b, Y.sole - 0.01, Y.sole + 0.004, M.teak);                  // wood nosing on the top step
  // side walls of the stairwell
  const low = [[u0, 0.86], [1.72, 0.64], [1.98, 0.46], [2.11, 0.0], [2.13, SOLE]];
  const cheek = (s, uT, yT, uEnd) => H.sheet(s, [...low, [uEnd, SOLE], [uEnd, deckhead(s)], [2.6, deckhead(s)], [2.6, HI], [2.47, HI], [2.47, yT], [uT, yT], [uT, Y.sole], [u0, Y.sole]], M.oak2);
  if (sd < 0) { cheek(a, 1.83, top, 2.9); cheek(b, 1.83, desk, 2.9); } else { cheek(a, 1.5, top, 2.92); cheek(b, 1.5, Y.sole + 0.33, 3.03); H.wallS(b, 2.28, 2.5, Y.sole + 0.3, Y.ledge, -1, M.oak); }
  // hand rails: steel on the aft side, a shaped oak one on the other (photo 14 of the example boat)
  X.tube([[sd * 1.56, Y.sole + 0.86, a], [sd * 1.56, Y.sole + 0.86, a + 0.055], [sd * 2.5, Y.sole + 0.1, a + 0.055], [sd * 2.5, Y.sole + 0.1, a]], 0.016, M.steel, { bend: 0.06, n: 3, seg: 8 });
  X.tube([[sd * 1.9, Y.sole + 0.2, b - 0.004], [sd * 1.96, Y.sole + 0.18, b - 0.05], [sd * 2.5, Y.sole - 0.28, b - 0.05], [sd * 2.56, Y.sole - 0.34, b - 0.004]], 0.021, M.oak, { bend: 0.06, n: 3, seg: 8 });
  // deckhead over the stairs
  H.ceil(2.47, 2.6, a, b, HI, M.liner); H.quad([[2.6, deckhead(a), a], [2.6, deckhead(b), b], [2.6, HI, b], [2.6, HI, a]], M.liner, { face: [-1, 0, 0] });
}

// ------------------------------------------------------------------ galley, port aft

function galley(K, M, F, X, V) {
  const a = STAIR[0], h = top - 0.04 - y, bowls = [rect(-2.2, -1.9, 7.05, 7.36), rect(-2.2, -1.9, 7.42, 7.73)];
  X.soft([[-2.45, 5.9], [0.085, 5.9], [0.085, 6.49], [-1.81, 6.49], [-1.81, a], [-2.45, a]], top - 0.04, top, M.counter, 0.012, { holes: bowls });
  for (const q of bowls) sink(K, M, F, X, q, top, 0.155);
  if (V.sprayer) { // tall black tap with a coiled hose, and a small one beside it (a second example boat)
    const L = X.frame([-2.29, top, 7.39], UP, [1, 0, 0]); L.disc(0, 0, 0, 0.02, 0.028, 'black'); L.disc(0, 0, 0.02, 0.3, 0.012, 'black', { seg: 8 });
    L.tube(Array.from({ length: 85 }, (_, i) => { const f = i / 84, q = Math.PI * Math.min(1, Math.max(0, (f - 0.3) / 0.5)), c = [0, f < 0.3 ? 0 : 0.08 - 0.08 * Math.cos(q), f < 0.3 ? 0.3 + f * 0.5 : 0.45 + 0.08 * Math.sin(q) - Math.max(0, f - 0.8) * 0.6], k = i * 1.57; return [0.013 * Math.cos(k), c[1] + 0.013 * Math.sin(k), c[2]]; }), 0.0045, 'black', { seg: 4 });
    L.rod([0, 0.16, 0.34], [0, 0.16, 0.22], 0.013, M.black, { r2: 0.018 }); L.rod([0, 0, 0.28], [0, 0.15, 0.28], 0.005, M.black); X.tap(X.frame([-2.29, top, 7.6], UP, [1, 0, 0]), 0.15, 0.11);
  } else X.tap(X.frame([-2.29, top, 7.39], UP, [1, 0, 0]), 0.3, 0.17);

  // cupboards below the aft counter, with the oven let into them
  const A = X.face([0.08, 6.47], [-1.83, 6.47], y), B = X.face([-1.83, 6.47], [-1.83, a], y);
  X.fronts(A, h, [[0.5, [1]], [0.55, [0.2, 0.2, 0.2, 0.24], 'pull'], [0.56, [1], ''], [0.3, [1]]], M.oak, { toe: 0.07 }); X.fronts(B, h, [[0.45, [1]], [0.45, [1]], [0.46, [0.3, 0.3, 0.24], 'pull']], M.oak, { toe: 0.07 });
  const O = A.sub(1.05, 0, 0); O.box(0.01, 0.55, 0.2, 0.82, 0, 0.03, F.inox, 0.006); O.box(0.045, 0.515, 0.235, 0.6, 0.028, 0.034, M.appliance, 0.004); O.print(0.02, 0.54, 0.7, 0.805, 0.0312, 'oven');
  for (const x of [0.08, 0.16, 0.4, 0.48]) O.lathe(x, 0.752, 0.03, [[0.021, 0], [0.018, 0.022], [0.001, 0.024]], M.steel, 12);
  O.tube([[0.07, 0.645, 0.03], [0.07, 0.645, 0.065], [0.49, 0.645, 0.065], [0.49, 0.645, 0.03]], 0.0085, M.steel, { bend: 0.02, seg: 7 });
  { const L = X.face([0.085, 5.9], [0.085, 6.47], y); L.quad(0, 0.57, 0, h, 0, M.oak); X.gaps(L, [0.02, 0.55], [0.07, h - 0.02]); X.socket(L, 0.2, 0.74, 'touch'); X.socket(L, 0.37, 0.74); }
  // hob, steel splashback, hood with its cream lip, cupboards over it
  K.box(-1.54, -0.96, 5.96, 6.43, top, top + 0.005, M.steel); X.print([[-0.97, top + 0.0065, 6.42], [-1.53, top + 0.0065, 6.42], [-1.53, top + 0.0065, 5.97], [-0.97, top + 0.0065, 5.97]], 'hob', UP);
  K.quad([[-1.62, top, 5.915], [-0.91, top, 5.915], [-0.91, 2.8, 5.915], [-1.62, 2.8, 5.915]], F.inox, { face: FWD });
  K.box(-1.62, -0.91, 5.9, 6.16, 2.84, 3.22, M.oak); X.soft(rect(-1.625, -0.905, 5.91, 6.2), 2.76, 2.845, 'cream', 0.012);
  const U = X.face([-0.91, 6.16], [-1.62, 6.16], 2.85); X.fronts(U, 0.36, [[1, [1]], [1, [1]]], M.oak); for (const x of [0.06, 0.355, 0.65]) U.sub(0, 0, 0.04).disc(x, -0.045, 0, 0.004, 0.009, M.steel, { seg: 8 }); for (const t of [-1.45, -1.08]) X.downlight([t, 2.762, 6.05]);
  // corner unit set at an angle: cupboards above, microwave oven on the counter
  K.prism([[-2.35, 5.9], [-1.62, 5.9], [-1.62, 6.16], [-1.83, 6.42], [-2.3, 6.56]], top + 0.42, 3.18, M.oak); K.prism([[-2.36, 5.91], [-1.62, 5.91], [-1.62, 6.0], [-2.1, 6.4], [-2.36, 6.5]], top, top + 0.42, M.oak);
  for (const [p, q] of [[[-1.62, 6.16], [-1.83, 6.42]], [[-1.83, 6.42], [-2.3, 6.56]]]) X.fronts(X.face(p, q, top + 0.43), 0.63, [[1, [1]]], M.oak);
  { const L = X.face([-1.62, 6.0], [-2.1, 6.4], top); L.box(0.05, 0.575, 0.04, 0.37, 0, 0.02, F.inox, 0.006); L.box(0.07, 0.43, 0.06, 0.35, 0.018, 0.026, M.appliance, 0.005); L.print(0.45, 0.56, 0.12, 0.3, 0.0215, 'keys'); L.tube([[0.415, 0.09, 0.02], [0.415, 0.09, 0.05], [0.415, 0.32, 0.05], [0.415, 0.32, 0.02]], 0.007, M.steel, { bend: 0.02 }); }
  // sockets behind the counter, kettle, chopping board and a jar of utensils
  for (const s of [6.75, 7.25]) X.socket(X.frame(inner(-1, 0.002)(s, Y.ledge + 0.16), [1, 0.2, 0]), 0, 0);
  X.lathe([-0.35, top, 6.12], UP, [[0.075, 0], [0.078, 0.02], [0.07, 0.15], [0.05, 0.19], [0.02, 0.2], [0.012, 0.22], [0.001, 0.222]], F.inox, 16); X.tube([[-0.28, top + 0.16, 6.12], [-0.22, top + 0.15, 6.12], [-0.22, top + 0.05, 6.12], [-0.275, top + 0.04, 6.12]], 0.008, 'black', { bend: 0.03 });
  X.soft(rect(-0.72, -0.5, 5.94, 6.0), top, top + 0.2, F.inox, 0.02); for (const s of [5.957, 5.983]) K.box(-0.69, -0.53, s - 0.006, s + 0.006, top + 0.199, top + 0.202, M.black);

  // ---- island: drawers on the galley side, cupboards on the other, sockets in its end
  const i0 = -1.06, i1 = 0.18, s0 = 7.09, s1 = 7.74; K.box(i0, i1, s0 + 0.004, s1 - 0.004, y + 0.06, top - 0.04, M.oak); K.box(i0 + 0.04, i1 - 0.04, s0 + 0.05, s1 - 0.05, y, y + 0.07, F.charcoal);
  X.fronts(X.face([i0, s0], [i1, s0], y + 0.06), h - 0.06, [[1, [0.3, 0.3, 0.2], 'pull'], [1, [0.3, 0.3, 0.2], 'pull']], M.oak); X.fronts(X.face([i1, s1], [i0, s1], y + 0.06), h - 0.06, [[1, [1]], [1, [1]], [1, [1]], [1, [1]]], M.oak);
  X.soft(roundPoly(rect(-1.1, 0.22, 7.05, 7.78), 0.08), top - 0.04, top + 0.012, M.counter, 0.016);
  { const L = X.face([i1, s0], [i1, s1], y); X.socket(L, 0.2, 0.7); X.socket(L, 0.36, 0.7, 'touch'); X.gaps(L, [0.02, 0.63], [0.08, h - 0.03]); }
  X.tube([[i1 + 0.045, top - 0.09, 7.16], [i1 + 0.045, top - 0.09, 7.67]], 0.011, M.steel, { seg: 8 }); for (const s of [7.2, 7.63]) K.rod([i1, top - 0.09, s], [i1 + 0.045, top - 0.09, s], 0.008, M.steel);
  for (const t of [-0.78, -0.2]) X.wrap(X.frame([t, top + 0.012, 7.32], UP, FWD).disc(0, 0, 0, 0.006, 0.17, 'tan', { seg: 22 }), 'woven', [t, top + 0.015, 7.32], [0.18, 0, 0], [0, 0, 0.18]);
  bowl(X, [-0.48, top + 0.012, 7.6]);
}

/** Shallow woven basket of fruit. */
function bowl(X, [t, yy, s]) {
  X.lathe([t, yy, s], UP, [[0.07, 0], [0.12, 0.045], [0.135, 0.075], null, [0.135, 0.075], [0.125, 0.07], [0.06, 0.02], [0.001, 0.02]], 'tan', 16);
  for (const [x, z, h, c] of [[-0.05, 0.02, 0.06, 'ropeYellow'], [0.045, 0.035, 0.06, 'ropeGreen'], [0.01, -0.055, 0.06, 'ropeRed'], [0.0, 0.01, 0.1, 'ropeYellow']]) X.frame([t + x, yy + h, s + z], UP, FWD).ball(0, 0, 0, 0.042, c, { seg: 8, rows: 6 });
}

// ------------------------------------------------------------------ nav station, port forward

function nav(K, M, F, X, V) {
  const b = STAIR[1], h = desk - 0.04 - y;
  X.soft([[-2.47, b], [-1.81, b], [-1.81, 9.25], [-0.56, 9.25], [-0.56, 10.1], [-2.4, 10.02]], desk - 0.04, desk, M.oak, 0.012);
  X.fronts(X.face([-1.83, b], [-1.83, 9.27], y), h, [[1, [1]], [1, [0.3, 0.3], 'pull']], M.oak, { toe: 0.07 });
  K.box(-0.64, -0.58, 9.3, 10.0, y, desk - 0.04, M.oak); K.quad([[-1.83, y, 9.95], [-0.6, y, 9.95], [-0.6, desk, 9.95], [-1.83, desk, 9.95]], M.oak, { face: [0, 0, 1] }); K.quad([[-1.83, y, 9.27], [-1.83, y, 9.95], [-1.83, desk, 9.95], [-1.83, desk, 9.27]], M.oak, { face: [1, 0, 0] });
  K.box(-1.81, -0.64, 9.3, 9.9, desk - 0.15, desk - 0.04, M.oak); X.fronts(X.face([-1.81, 9.3], [-0.64, 9.3], desk - 0.15), 0.11, [[1, [1]], [1, [1]]], M.oak);
  // dash: sloping face under a thick black moulding, displays, radio, breakers
  const D = X.frame([-1.43, desk + 0.11, 9.8], [0, 0.12, 0.22]), P = (t) => [[t, desk, 9.74], [t, desk + 0.22, 9.86], [t, desk + 0.18, 10.05], [t, desk, 10.05]];
  D.quad(-0.8, 0.79, -0.125, 0.125, 0, V.navFace); for (const [t, n] of [[-2.23, -1], [-0.64, 1]]) X.ink((m) => K.quad(P(t), m, { face: [n, 0, 0] }), V.navFace);
  K.quad([[-2.23, desk + 0.22, 9.86], [-0.64, desk + 0.22, 9.86], [-0.64, desk + 0.18, 10.05], [-2.23, desk + 0.18, 10.05]], M.black, { face: UP });
  X.tube([[-2.24, desk + 0.215, 9.868], [-0.63, desk + 0.215, 9.868]], 0.032, 'black', { seg: 10 });
  V.navPanels.forEach(([t0, t1, v0, v1], i) => display(D, M, t0 + 1.43, t1 + 1.43, -0.125 + 0.25 * v0, -0.125 + 0.25 * v1, i === 2 ? 'chart' : 'num', 0.009, 0));
  D.print(0.36, 0.5, -0.055, 0.045, 0.002, 'vhf'); D.print(0.525, 0.755, -0.045, 0.05, 0.002, 'breakers'); X.socket(D, 0.58, -0.085, 'socket', 0.09, 0.045); X.socket(D, 0.69, -0.085, 'socket', 0.09, 0.045);
  D.box(0.41, 0.45, -0.115, -0.062, 0, 0.035, 'black', 0.012); D.tube(Array.from({ length: 41 }, (_, i) => [0.43 - 0.0022 * i + 0.008 * Math.cos(i * 1.57), -0.12 - 0.02 * Math.sin((i / 40) * Math.PI), 0.02 + 0.03 * Math.sin((i / 40) * Math.PI) + 0.008 * Math.sin(i * 1.57)]), 0.003, 'black', { seg: 4 });
  // gooseneck lamp, pilot book, fan on the mast column
  const g = [-0.78, desk, 9.5]; X.lathe(g, UP, [[0.045, 0], [0.043, 0.012], [0.012, 0.018]], M.steel, 12); X.tube([g, [g[0], desk + 0.3, 9.55], [g[0] - 0.1, desk + 0.38, 9.5], [g[0] - 0.16, desk + 0.32, 9.46]], 0.006, M.steel, { bend: 0.1, n: 4 }); X.frame([g[0] - 0.16, desk + 0.325, 9.46], [-0.45, -1, 0.3]).lathe(0, 0, -0.01, [[0.012, 0], [0.035, 0.05]], 'black', 12);
  X.soft([[-1.62, 9.4], [-1.36, 9.36], [-1.31, 9.56], [-1.57, 9.6]], desk, desk + 0.025, 'ropeBlue', 0.004, { seg: 1 });
  X.fan(X.frame([-0.145, 2.58, 9.97], [-1, 0, 0.35]));
  // office chair tucked under the desk: five-star base, mesh back, arms
  const c = [-1.23, 9.15];
  for (let i = 0; i < 5; i++) { const q = i * 1.2566 + 0.3, e = [c[0] + 0.25 * Math.cos(q), y + 0.07, c[1] + 0.25 * Math.sin(q)]; X.beam([c[0], y + 0.1, c[1]], e, 0.035, 0.025, M.steel); X.frame([e[0], y + 0.028, e[2]], [1, 0, 0]).disc(0, 0, -0.018, 0.018, 0.028, M.black, { seg: 8 }); }
  K.rod([c[0], y + 0.08, c[1]], [c[0], y + 0.4, c[1]], 0.025, M.steel); X.soft(roundPoly(rect(c[0] - 0.23, c[0] + 0.23, c[1] - 0.22, c[1] + 0.23), 0.07, 2), y + 0.4, y + 0.48, 'dark', 0.03);
  { const L = X.frame([c[0], y + 0.52, c[1] - 0.245], [0, 0.12, -1]); L.box(-0.21, 0.21, 0.02, 0.44, -0.02, 0, 'mid', 0.01); L.tube([[-0.2, 0.02, -0.01], [-0.215, 0.43, -0.01], [0.215, 0.43, -0.01], [0.2, 0.02, -0.01]], 0.014, 'black', { bend: 0.06, closed: true }); L.box(-0.03, 0.03, -0.1, 0.1, -0.045, -0.02, 'black', 0.01); }
  for (const x of [-0.26, 0.26]) { X.tube([[c[0] + x, y + 0.42, c[1]], [c[0] + x, y + 0.6, c[1]]], 0.011, 'black'); X.soft(rect(c[0] + x - 0.025, c[0] + x + 0.025, c[1] - 0.14, c[1] + 0.1), y + 0.595, y + 0.62, 'black', 0.01, { seg: 1 }); }
}

// ------------------------------------------------------------------ settee and low table, starboard forward

function lounge(K, M, F, X, V) {
  const S = K.side(1), sb = y + 0.34, sc = y + 0.46, cush = (t0, t1, s0, s1) => X.soft(roundPoly(rect(t0, t1, s0, s1), 0.04, 2), sb, sc, F.hide, 0.035);
  K.prism([[-0.58, 8.55], [0.08, 8.55], [0.08, 9.16], [1.53, 9.16], [1.53, 8.55], [1.9, 8.55], [1.9, 9.87], [-0.58, 9.87]], y, sb, M.oak);
  for (const [p, q, n] of [[[-0.58, 8.55], [0.08, 8.55], 1], [[0.08, 9.16], [1.53, 9.16], 2], [[0.08, 8.55], [0.08, 9.16], 1], [[1.53, 9.16], [1.53, 8.55], 1], [[1.53, 8.55], [2.2, 8.55], 1]]) X.fronts(X.face(p, q, y), sb - y, Array(n).fill([1, [1]]), M.oak, { toe: 0.06 });
  S.floor(1.9, 2.28, 8.55, 9.87, sb, M.oak, { walk: false }); S.wallS(8.55, 1.5, 2.3, y, sb, -1, M.oak);
  cush(-0.57, 0.075, 8.56, 9.14); cush(-0.57, 0.075, 9.15, 9.74); cush(0.085, 0.8, 9.15, 9.74); cush(0.81, 1.52, 9.15, 9.74); cush(1.53, 2.12, 9.15, 9.74); cush(1.53, 2.12, 8.56, 9.14);
  // five tall back cushions along the windscreen, two more on the side
  const back = (a, b) => { const L = X.face(a, b, sc - 0.03, 0.12); L.box(0.006, L.w - 0.006, 0, 0.45, -0.14, 0, F.hide, 0.04, 2); for (const v of [0.31]) L.box(0.03, L.w - 0.03, v, v + 0.004, -0.02, 0.0015, 'jointDark'); };
  for (let i = 0; i < 5; i++) back([-0.57 + i * 0.535, 9.735], [-0.035 + i * 0.535, 9.735]);
  back([2.11, 9.72], [2.11, 9.15]); back([2.11, 9.14], [2.11, 8.57]);
  S.wallU(2.28, 8.53, 9.87, y, Y.ledge, -1, M.oak); S.wallS(8.55, 2.1, 2.28, sb, y + 0.8, -1, M.oak);
  // scatter cushions leaning on the backs, as on the example boat: dark and pale blue in the corners, two printed ones between
  for (const [t, s, turn, w, h, c] of [[-0.4, 9.55, 0.35, 0.2, 0.2, 'cushDark'], [-0.12, 9.5, 0.1, 0.22, 0.21, 'cushPale'], [0.42, 9.59, 0, 0.23, 0.13, 'leaf'], [1.1, 9.59, 0, 0.23, 0.13, 'leaf'], [1.6, 9.5, -0.25, 0.23, 0.22, 'cushPale'], [1.9, 9.38, -0.95, 0.21, 0.2, 'cushDark']]) {
    const lean = 0.3, n = [Math.sin(turn), Math.cos(turn)], C = [t, sc + h * Math.cos(lean) + 0.015, s], A = [w * n[1], 0, -w * n[0]], B = [h * Math.sin(lean) * n[0], h * Math.cos(lean), h * Math.sin(lean) * n[1]]; // n: which way the back of the cushion faces
    for (const g of pillow(K, C, A, B, 0.15, F.atlas)) X.wrap(g, c, C, A, B);
  }
  // low table: drawers both sides, a dark line let into the top
  const [c0, c1, c2, c3] = V.coffeeTable, e = 0.04, hT = 0.4;
  K.box(c0 + e, c1 - e, c2 + e, c3 - e, y + 0.05, y + hT, M.oak); K.box(c0 + 0.08, c1 - 0.08, c2 + 0.08, c3 - 0.08, y, y + 0.06, F.charcoal); X.soft(roundPoly(rect(c0, c1, c2, c3), 0.05, 2), y + hT, y + hT + 0.04, M.oak, 0.01);
  X.fronts(X.face([c0 + e, c2 + e], [c1 - e, c2 + e], y + 0.05), hT - 0.05, [[1, [1, 1], 'pull'], [1, [1, 1], 'pull']], M.oak); X.fronts(X.face([c1 - e, c3 - e], [c0 + e, c3 - e], y + 0.05), hT - 0.05, [[1, [1, 1], 'pull'], [1, [1, 1], 'pull']], M.oak);
  X.gaps(X.frame([c0, y + hT + 0.04, c2], UP, FWD), [0.07, c1 - c0 - 0.07], [0.07, c3 - c2 - 0.07], 0.005, 0.0015);
  const m = (c0 + c1) / 2, r = (c2 + c3) / 2; X.soft([[m - 0.14, r - 0.1], [m + 0.13, r - 0.07], [m + 0.11, r + 0.12], [m - 0.16, r + 0.09]], y + hT + 0.041, y + hT + 0.066, 'ropeBlue', 0.004, { seg: 1 }); X.soft([[m - 0.1, r - 0.09], [m + 0.1, r - 0.09], [m + 0.1, r + 0.07], [m - 0.1, r + 0.07]], y + hT + 0.066, y + hT + 0.085, 'plastic', 0.004, { seg: 1 });
}

// ------------------------------------------------------------------ television counter, drawers and fridge, starboard aft

function media(K, M, F, X, V) {
  const a = STAIR[0], h = top - 0.04 - y;
  X.soft([[1.35, 7.4], [2.0, 7.4], [2.0, 6.62], [2.45, 6.62], [2.45, a], [1.35, a]], top - 0.04, top, M.oak, 0.01);
  X.gaps(X.frame([1.35, top, 7.4], UP, FWD), [0.05, 0.98], [0.05, 0.37], 0.005, 0.0015);
  X.fronts(X.face([1.37, 7.42], [2.02, 7.42], y), h, [[1, [1]], [1, [1]]], M.oak, { toe: 0.07 }); X.fronts(X.face([2.02, 7.42], [2.02, 6.62], y), h, [[1, [1, 1, 1, 0.8], 'pull']], M.oak, { toe: 0.07 }); X.fronts(X.face([1.37, a], [1.37, 7.42], y), h, [[1, [1]]], M.oak, { toe: 0.07 });
  K.quad([[1.37, y, a], [1.5, y, a], [1.5, top, a], [1.37, top, a]], M.oak, { face: FWD });
  X.tube([[1.36, top - 0.09, a - 0.04], [1.31, top - 0.09, a - 0.04], [1.31, top - 0.09, 7.47], [1.36, top - 0.09, 7.47]], 0.011, M.steel, { bend: 0.03, seg: 8 });                                // long handle
  for (const s of [6.85, 7.15]) X.socket(X.frame(inner(1, 0.002)(s, Y.ledge + 0.16), [-1, 0.2, 0]), 0, 0); X.frame([2.3, top, 6.95], UP, FWD).lathe(0, 0, 0, [[0.05, 0], [0.06, 0.06], [0.05, 0.12], [0.056, 0.13]], 'plastic', 14); for (let i = 0; i < 7; i++) { const q = i * 0.9; X.tube([[2.3, top + 0.1, 6.95], [2.3 + 0.05 * Math.cos(q), top + 0.22, 6.95 + 0.05 * Math.sin(q)], [2.3 + 0.13 * Math.cos(q), top + 0.27 - 0.02 * (i % 3), 6.95 + 0.13 * Math.sin(q)]], (f) => 0.004 + 0.016 * Math.sin(Math.PI * Math.min(1, f * 0.9)), 'ropeGreen', { bend: 0.05, n: 3, seg: 4 }); }
  // tall fridge over a freezer drawer, in an oak case, with cupboards above and beside it
  K.box(1.37, 2.02, 5.9, 6.6, y, 3.24, M.oak); K.quad([[2.02, top - 0.04, 6.6], [2.45, top - 0.04, 6.6], [2.3, 3.2, 6.6], [2.02, 3.2, 6.6]], M.oak, { face: FWD });
  const L = X.face([2.02, 6.6], [1.37, 6.6], y);
  L.box(0.035, 0.615, 0.06, 1.8, 0, 0.018, 'dark', 0.004); L.box(0.045, 0.605, 0.615, 1.7, 0.016, 0.034, F.inox, 0.008); L.box(0.045, 0.605, 0.075, 0.6, 0.016, 0.034, F.inox, 0.008); L.box(0.045, 0.605, 1.71, 1.79, 0.016, 0.03, F.inox, 0.004);
  for (const x of [0.06, 0.34]) L.print(x, x + 0.25, 1.722, 1.778, 0.0312, 'fridge'); L.box(0.54, 0.565, 0.95, 1.4, 0.03, 0.0355, 'dark', 0.004); L.tube([[0.552, 0.98, 0.034], [0.552, 0.98, 0.06], [0.552, 1.37, 0.06], [0.552, 1.37, 0.034]], 0.008, M.steel, { bend: 0.02 }); L.tube([[0.15, 0.52, 0.034], [0.15, 0.52, 0.06], [0.5, 0.52, 0.06], [0.5, 0.52, 0.034]], 0.008, M.steel, { bend: 0.02 });
  X.fronts(L.sub(0, 1.82, 0), 0.2, [[1, [1]], [1, [1]]], M.oak, { w: 0.65 }); X.fronts(X.face([2.29, 6.6], [2.02, 6.6], top + 0.01), 1.05, [[1, [1]]], M.oak);
  const W = X.face([1.37, 6.6], [1.37, 5.9], y); X.gaps(W, [0.02, 0.68], [0.08, 1.95]);                                                                                                           // side by the door
  V.displays.forEach((c, i) => { const v = 1.42 - i * 0.12; W.box(0.43, 0.57, v - 0.045, v + 0.045, 0, 0.012, 'black', 0.006); W.print(0.44, 0.56, v - 0.037, v + 0.037, 0.0135, c); });
}
