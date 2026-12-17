// Cabin: liner, sole, bulkheads, galley, settees and folding table (or dinette), quarter berth, head, V-berth.
// Every panel is clipped to the hull liner, so nothing can reach the outer skin.

import {
  Y, lin, sheer, aftFace, BULK, DOOR, soleY, trunkEdge, trunkFoot, SIDE, popHalf, keelLine,
} from './lines.js';
import { V, pl, mix, range, uniq, plate, panel, pillow, spar, disc, cushion, ground, slope } from './util.js';
import { deckUnder, sideIn, roofIn } from './trunk.js';
import { footW } from './deck.js';

const S0 = 0.22, FORE = BULK.fore, WELL = 6.5;     // aft end of the quarter berth, forepeak bulkhead, anchor-well box
const T = 0.012;                                   // half thickness of a bulkhead

/** Lowest height at which the liner is at least t from the centreline (or y0 if it already is there). */
function rise(s, t, y0) {
  if (lin(s, y0) >= t) return y0;
  let a = y0, b = deckUnder(s);
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (lin(s, m) < t) a = m; else b = m; }
  return b;
}
/** Outline of one side of the cabin section at s: up the hull, under the side deck, up the trunk, along the deckhead to t. */
function section(s, tTo, pad = 0.014) {
  const y0 = soleY(s) - 0.01, yd = deckUnder(s), P = [];
  for (let i = 0; i <= 9; i++) { const y = mix(y0, yd, i / 9); P.push([lin(s, y) + pad, y]); }
  const ft = trunkFoot(s) - SIDE, e = trunkEdge(s) - SIDE, ye = roofIn(s, e);
  P.push([ft + pad, yd + 0.006], [e + pad, ye]);
  for (const f of [0.75, 0.5, 0.25]) { const t = mix(tTo, e, f); if (t > tTo) P.push([t, roofIn(s, t) + 0.012]); }
  P.push([tTo, roofIn(s, tTo) + 0.012]);
  return P;
}

/** layout: 'settees' (two facing settees, folding table) or 'dinette' (port dinette). */
export function buildInterior(K, M, C, layout) {
  const dine = layout === 'dinette';
  shell(K, M, C, dine);
  underCockpit(K, M, C);
  ladder(K, M, C);
  galley(K, M, C);
  partition(K, C, dine ? 0.29 : 0.57);
  if (dine) dinette(K, M, C); else { settee(K, M, C, -1); foldedTable(K, M, C); }
  post(K, C);
  settee(K, M, C, 1);
  bulkheads(K, M, C);
  head(K, M, C);
  vberth(K, M, C);
  details(K, M, C);
  furnishings(K, M, C, dine);
}

// ---------------------------------------------------------------- liner, sole

function shell(K, M, C, dine) {
  const ss = uniq([...range(S0, 6.8, 0.25), FORE, 2.05, WELL]);
  for (const sd of [-1, 1]) {
    const R = [0, 0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.72, 0.88, 1];
    K.grid(ss.map((s) => { const lo = Math.max(soleY(s) - 0.02, keelLine(s) + 0.03); return R.map((f) => { const y = mix(lo, deckUnder(s) + 0.012, f); return V(sd * lin(s, y), y, s); }); }), C.liner, { flip: sd > 0 });
    // underside of the side deck, then of the foredeck
    const ds = uniq([...range(2.05, 6.05, 0.25), 6.12]);
    K.band(ds.map((s) => [sd * (lin(s, deckUnder(s)) + 0.028), deckUnder(s), s]), ds.map((s) => [sd * (trunkFoot(Math.max(2.2, s)) - SIDE - 0.012), deckUnder(s) - 0.001, s]), C.liner, { face: [0, -1, 0] });
    const fs = [6.1, 6.3, WELL, 6.66, FORE];
    K.band(fs.map((s) => [sd * (lin(s, deckUnder(s)) + 0.028), deckUnder(s) - 0.002, s]), fs.map((s) => [0, deckUnder(s) - 0.002, s]), C.liner, { face: [0, -1, 0] });
  }
  // bare moulded sole: a ribbon the width of the hull; only the open part can be walked on
  const fl = uniq([...range(2.0, 5.5, 0.1), 2.56, 2.95, 3.14, 4.545, 5.155, 5.61]);
  const full = (s) => lin(s, soleY(s)) + 0.01;
  K.band(fl.map((s) => [-full(s), soleY(s), s]), fl.map((s) => [full(s), soleY(s), s]), C.mould, { face: [0, 1, 0] });
  // two teak strips let into it
  for (const [t0, t1, a, b] of [[-0.05, 0.05, 2.95, 3.9], [0.07, 0.17, 4.02, 4.35]]) K.box(t0, t1, a, b, Y.sole - 0.01, Y.sole + 0.006, C.strip);
  // port and starboard limits of the open sole
  const port = pl(!dine ? [[2.0, -0.12], [2.36, -0.12], [2.37, -0.48], [4.4, -0.48], [4.46, 0.07], [4.54, 0.07], [4.6, -0.1], [5.1, -0.1], [5.14, 0.05], [5.2, -0.15], [5.6, -0.15]]
    : [[2.0, -0.12], [2.36, -0.12], [2.37, -0.5], [2.9, -0.5], [2.96, -0.1], [3.16, 0.07], [4.4, 0.07], [4.5, 0.07], [4.54, 0.07], [4.6, -0.1], [5.1, -0.1], [5.14, 0.05], [5.2, -0.15], [5.6, -0.15]]);
  const star = pl([[2.0, 0.22], [2.6, 0.5], [4.5, 0.46], [5.1, 0.4], [5.2, 0.3], [5.6, 0.12]]);
  for (let i = 0; i < fl.length - 1; i++) {
    const a = fl[i], b = fl[i + 1];
    ground(K, [[port(a), soleY(a), a], [port(b), soleY(b), b], [star(b), soleY(b), b], [star(a), soleY(a), a]]);
  }
}

// ------------------------------------------------- under the cockpit: quarter berth

function underCockpit(K, M, C) {
  const ss = [S0, 0.7, 1.2, 1.7, 2.034], UC = 0.43, US = 0.8;
  const fw = (s) => footW(Math.min(2, s)) + 0.03;
  K.band(ss.map((s) => [-0.32, UC, s]), ss.map((s) => [fw(s), UC, s]), C.liner, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) {
    K.band(ss.map((s) => [sd * fw(s), UC, s]), ss.map((s) => [sd * fw(s), US, s]), C.liner, { face: [sd, 0, 0] });
    K.band(ss.map((s) => [sd * fw(s), US, s]), ss.map((s) => [sd * (lin(s, US) + 0.02), US, s]), C.liner, { face: [0, -1, 0] });
  }
  K.quad([[-0.335, UC, 2.034], [0.335, UC, 2.034], [0.335, 0.83, 2.034], [-0.335, 0.83, 2.034]], C.liner, { face: [0, 0, -1] });
  // port side of the berth, and its aft end
  const ps = range(S0, 2.06, 0.2);
  K.band(ps.map((s) => [-0.22, rise(s, 0.22, Math.max(Y.sole - 0.01, keelLine(s) + 0.03)), s]), ps.map((s) => [-0.22, UC, s]), C.teak, { face: [1, 0, 0] });
  cross(K, 1, S0 + 0.02, -0.3, Y.seatBase - 0.01, 0.83, C.liner, 1);

  // berth flat and cushion: 0.26 to 2.56, stepping out round the ladder
  const side = range(0.3, 2.55, 0.15), hull = side.map((s) => [lin(s, Y.seatBase) - (s < 0.8 ? 0.035 : 0.015), s]);
  const poly = [[-0.21, 0.3], ...hull, [0.52, 2.55], [0.52, 2.35], [0.28, 2.35], [0.28, 2.06], [-0.21, 2.06]];
  K.prism(poly, Y.seatBase - 0.02, Y.seatBase, C.liner);
  cushion(K, poly.map(([t, s]) => [t, s]), Y.seatBase + 0.001, Y.cushion, C.plaid);
  const f = (a, b, face) => K.quad([[a[0], soleY(2) - 0.01, a[1]], [b[0], soleY(2) - 0.01, b[1]], [b[0], Y.seatBase, b[1]], [a[0], Y.seatBase, a[1]]], C.liner, { face });
  f([-0.22, 2.06], [0.28, 2.06], [0, 0, -1]); f([0.28, 2.06], [0.28, 2.35], [-1, 0, 0]); f([0.28, 2.35], [0.52, 2.35], [0, 0, -1]); f([0.52, 2.35], [0.52, 2.56], [-1, 0, 0]);
  // teak fiddle along the berth front
  K.box(0.268, 0.28, 2.06, 2.35, 0.03, 0.1, C.teak); K.box(0.28, 0.52, 2.348, 2.36, 0.03, 0.1, C.teak);
}

function ladder(K, M, C) {
  const a = -0.17, b = 0.25;
  const treads = [[2.08, 2.35, 0.66, -0.21], [2.33, 2.52, 0.365, a], [2.5, 2.67, 0.07, a]];
  for (const [s0, s1, y, t] of treads) K.box(t, b, s0, s1, y - 0.028, y, C.weathered, { walk: true });
  const st = [[2.1, 0.632], [2.34, 0.632], [2.34, 0.337], [2.51, 0.337], [2.51, 0.042], [2.66, 0.042], [2.66, soleY(2)], [2.5, soleY(2)], [2.1, 0.4]];
  plate(K, st, a, a + 0.02, C.weathered); plate(K, st, b - 0.02, b, C.weathered);
  ground(K, [[a, 0.66, 2.06], [b, 0.66, 2.06], [b, 0.66, 2.1], [a, 0.66, 2.1]]);
  // keel winch under the ladder
  K.box(-0.1, 0.1, 2.14, 2.3, soleY(2), 0.0, M.alu);
  K.rod([-0.06, -0.07, 2.32], [0.06, -0.07, 2.32], 0.06, M.steel, { seg: 16 });
  K.rod([0.1, -0.07, 2.32], [0.14, -0.07, 2.32], 0.015, M.steel); K.rod([0.14, -0.07, 2.32], [0.14, 0.02, 2.36], 0.01, M.steel);
  K.rod([0, -0.1, 2.37], [0, -0.215, 2.5], 0.004, M.steel);
}

// ------------------------------------------------------------------ helpers

/** Horizontal top between tIn and the liner (sd side), clipped to the hull. */
function top(K, sd, s0, s1, tIn, y, mat, face = 1) {
  const ss = uniq([...range(s0, s1, 0.16)]);
  K.band(ss.map((s) => [sd * tIn, y, s]), ss.map((s) => [sd * (lin(s, y) + 0.012), y, s]), mat, { face: [0, face, 0] });
}
/** Fore-and-aft vertical panel at sd*t whose foot follows the hull where the hull is narrower. */
function front(K, sd, t, s0, s1, y0, y1, mat, dir = -1) {
  const ss = uniq([...range(s0, s1, 0.12)]);
  K.band(ss.map((s) => [sd * t, Math.min(y1, rise(s, t, Math.max(y0, soleY(s) - 0.005))), s]), ss.map((s) => [sd * t, y1, s]), mat, { face: [sd * dir, 0, 0] });
}
/** Transverse panel from tIn out to the hull, y0 to y1; n = +1 faces forward, -1 aft. */
function cross(K, sd, s, tIn, y0, y1, mat, n) {
  const ys = range(y0, y1, 0.07);
  K.band(ys.map((y) => [sd * Math.min(tIn, lin(s, y) + 0.01), y, s]), ys.map((y) => [sd * (lin(s, y) + 0.01), y, s]), mat, { face: [0, 0, -n] });
}
/** Plan polygon between tIn(s) and the liner at height y, for cushions. */
const berthPoly = (sd, s0, s1, tIn, y, gap = 0.012) => {
  const ss = uniq([...range(s0, s1, 0.18)]);
  return [[sd * tIn, s0], ...ss.map((s) => [sd * (lin(s, y) - gap), s]), [sd * tIn, s1]];
};
/** Seat back leaning on the hull side or a bulkhead. */
const slab = (K, t0, t1, s0, s1, y0, y1, mat) => K.rbox(t0, t1, s0, s1, y0, y1, mat, 0.022);

// ------------------------------------------------------------------- galley, port

function galley(K, M, C) {
  const P = -1, c = Y.counter;
  // teak panel behind the galley, under the cockpit seat
  const FW = 0.336;                              // clear of the cockpit footwell, which comes forward to s = 2.03
  cross(K, P, 1.845, FW - 0.02, soleY(2) - 0.01, 0.83, C.teak, 1);
  front(K, P, 0.22, 2.036, 2.34, soleY(2), c - 0.03, C.liner, -1);
  cross(K, P, 2.34, 0.22, soleY(2), c - 0.03, C.liner, 1);
  // counter with the sink let in
  const ss = range(1.846, 2.345, 0.1);
  const sink = [[-0.56, 2.05], [-0.28, 2.05], [-0.28, 2.3], [-0.56, 2.3]];
  K.prism([[-0.215, 2.036], [-FW, 2.036], [-FW, 1.846], ...ss.map((s) => [-(lin(s, c) - 0.004), s]), [-0.215, 2.345]], c - 0.03, c, C.counter, { holes: [sink] });
  const [a, b, s0, s1, d] = [-0.557, -0.283, 2.053, 2.297, c - 0.15];
  K.quad([[a, d, s0], [b, d, s0], [b, d, s1], [a, d, s1]], M.steel, { face: [0, 1, 0] });
  for (const [t, n] of [[a, 1], [b, -1]]) K.quad([[t, d, s0], [t, d, s1], [t, c, s1], [t, c, s0]], M.steel, { face: [n, 0, 0] });
  for (const [s, n] of [[s0, -1], [s1, 1]]) K.quad([[a, d, s], [b, d, s], [b, c, s], [a, c, s]], M.steel, { face: [0, 0, n] });
  for (const [q0, q1, r0, r1] of [[a - 0.018, b + 0.018, s0 - 0.018, s0], [a - 0.018, b + 0.018, s1, s1 + 0.018], [a - 0.018, a, s0, s1], [b, b + 0.018, s0, s1]]) K.box(q0, q1, r0, r1, c, c + 0.004, M.steel);
  K.pipe([[-0.42, c, 1.99], [-0.42, c + 0.12, 1.99], [-0.42, c + 0.125, 2.1]], 0.009, M.steel);
  // icebox lid
  K.box(-0.9, -0.655, 1.9, 2.32, c, c + 0.003, M.black); K.box(-0.897, -0.658, 1.903, 2.317, c + 0.002, c + 0.014, C.counter);
  K.box(-0.79, -0.76, 2.09, 2.13, c + 0.014, c + 0.018, M.steel);
  // teak fiddles, drawers and locker door in the front
  K.box(-0.232, -0.212, 2.04, 2.345, c, c + 0.022, C.trim);
  K.box(-0.6, -0.232, 2.327, 2.347, c, c + 0.022, C.trim);
  for (const [y0, y1] of [[0.44, 0.57], [0.28, 0.42]]) { K.box(-0.57, -0.26, 2.34, 2.352, y0, y1, C.teak); K.rod([-0.45, (y0 + y1) / 2, 2.362], [-0.38, (y0 + y1) / 2, 2.362], 0.007, M.steel); }
  K.box(-0.57, -0.26, 2.34, 2.352, -0.14, 0.25, C.teak); disc(K, -0.3, 0.1, 2.358, 0.012, 0.02, M.steel, 10);

  // stove and the locker under it
  const t = 0.6;
  front(K, P, t, 2.34, 2.94, soleY(2), c, C.liner, -1);
  top(K, P, 2.345, 2.94, t, c - 0.001, C.counter);
  K.box(-0.612, -0.594, 2.35, 2.935, c - 0.001, c + 0.022, C.trim);
  // black stove front with its knobs, and two drawers below it
  K.box(-0.604, -0.588, 2.38, 2.9, 0.46, 0.635, M.black); K.box(-0.59, -0.584, 2.38, 2.9, 0.46, 0.472, M.steel);
  for (const [y0, y1] of [[0.2, 0.42], [-0.05, 0.17]]) { K.box(-0.6, -0.588, 2.42, 2.86, y0, y1, C.teak); K.box(-0.588, -0.581, 2.45, 2.83, y0 + 0.03, y1 - 0.03, C.teak); K.rod([-0.572, (y0 + y1) / 2, 2.6], [-0.572, (y0 + y1) / 2, 2.68], 0.007, M.steel); }
  K.box(-0.93, -0.64, 2.4, 2.86, c - 0.001, c + 0.035, M.steel);
  K.box(-0.915, -0.655, 2.415, 2.845, c + 0.034, c + 0.038, M.black);
  for (const s of [2.52, 2.74]) {
    disc(K, -0.785, c + 0.038, s, 0.05, 0.012, M.steel);
    for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + 0.78; K.rod([-0.785 + 0.03 * Math.cos(q), c + 0.058, s + 0.03 * Math.sin(q)], [-0.785 + 0.09 * Math.cos(q), c + 0.058, s + 0.09 * Math.sin(q)], 0.004, M.black, { seg: 5 }); }
    K.rod([-0.588, 0.58, s], [-0.57, 0.58, s], 0.019, M.steel, { seg: 14 });
  }
  pinrail(K, C, P, 2.36, 2.92, () => 0.955, c);
}

/** Low teak rail with pins, along a shelf at height y; t(s) is its distance from the centreline. */
function pinrail(K, C, sd, s0, s1, t, y) {
  const n = Math.max(2, Math.round((s1 - s0) / 0.1)), at = (i) => mix(s0 + 0.01, s1 - 0.01, i / n);
  for (let i = 0; i <= n; i++) {
    const s = at(i), u = sd * t(s);
    K.rod([u, y, s], [u, y + 0.058, s], 0.006, C.trim, { seg: 6 });
    if (i) K.rod([sd * t(at(i - 1)), y + 0.062, at(i - 1)], [u, y + 0.062, s], 0.0085, C.trim, { seg: 8 });
  }
}

// ------------------------------------------------ teak partition between stove and seat

/** e = distance of its inboard edge from the centreline. */
function partition(K, C, e) {
  const edge = (s) => [[e, rise(s, e, soleY(2) - 0.01)], [e, 0.68], [e + 0.015, 0.74], [e + 0.055, 0.785], [e + 0.11, 0.8], [lin(s, 0.8) + 0.01, 0.8]];
  for (const s of [2.929, 2.953]) {
    const hull = range(soleY(2) - 0.01, 0.74, 0.06).filter((y) => lin(s, y) > e).reverse().map((y) => [lin(s, y) + 0.01, y]);
    K.sheet(s, [...edge(s), ...hull].map(([t, y]) => [-t, y]), C.teak2);
  }
  const at = (s) => edge(s).map(([t, y]) => [-t, y, s]);
  K.band(at(2.929), at(2.953), C.teak2);
}

// ------------------------------------------------------------------ dinette, port

function dinette(K, M, C) {
  const P = -1, B = Y.seatBase, Cu = Y.cushion;
  // moulded seats
  const edge = -0.04;                                                  // u = -t; the seats reach just past the centreline
  front(K, P, 0.15, 2.953, 2.955, soleY(2), B, C.liner, -1);
  K.quad([[0.15 * P, soleY(3), 2.953], [0.04, soleY(3), 3.14], [0.04, B, 3.14], [0.15 * P, B, 2.953]], C.liner, { face: [1, 0, 0.6] });
  front(K, P, edge, 3.14, 3.39, soleY(3), B, C.liner, -1);
  cross(K, P, 3.39, edge, soleY(3), B, C.liner, 1);
  const s3 = range(2.953, 3.39, 0.11);
  K.prism([[-0.15, 2.953], ...s3.map((s) => [-(lin(s, B) - 0.004), s]), [0.04, 3.39], [0.04, 3.14]], B - 0.02, B, C.liner);
  cushion(K, [[-0.16, 3.03], ...range(3.03, 3.385, 0.11).map((s) => [-(lin(s, B) - 0.014), s]), [0.03, 3.385], [0.03, 3.15], [-0.07, 3.05]], B + 0.001, Cu, C.plaid);
  slab(K, -0.97, -0.3, 2.955, 3.035, Cu - 0.005, 0.64, C.plaid);

  front(K, P, edge, 4.01, 4.41, soleY(4), B, C.liner, -1);
  front(K, P, 0.045, 4.41, 4.535, soleY(4), B, C.liner, -1);
  K.quad([[0.04, soleY(4), 4.41], [-0.045, soleY(4), 4.41], [-0.045, B, 4.41], [0.04, B, 4.41]], C.liner, { face: [0, 0, -1] });
  cross(K, P, 4.01, edge, soleY(4), B, C.liner, -1);
  K.prism([[0.04, 4.01], ...range(4.01, 4.535, 0.1).map((s) => [-(lin(s, B) - 0.004), s]), [-0.045, 4.535], [-0.045, 4.41], [0.04, 4.41]], B - 0.02, B, C.liner);
  cushion(K, [[0.03, 4.015], ...range(4.015, 4.45, 0.11).map((s) => [-(lin(s, B) - 0.014), s]), [-0.055, 4.45], [-0.055, 4.4], [0.03, 4.4]], B + 0.001, Cu, C.plaid);
  slab(K, -0.88, -0.06, 4.45, 4.53, Cu - 0.005, 0.64, C.plaid);

  // table: woodgrain laminate, teak fiddle, one leg
  const tt = 0.475, ts = range(3.395, 4.005, 0.12);
  K.prism([[0.05, 3.43], [0.015, 3.395], ...ts.map((s) => [-(lin(s, tt) - 0.02), s]), [0.015, 4.005], [0.05, 3.97]], tt - 0.028, tt, C.laminate);
  K.box(0.036, 0.05, 3.5, 3.9, tt, tt + 0.016, C.trim);
  spar(K, [-0.06, soleY(3.7), 3.7], [-0.06, tt - 0.028, 3.7], 0.025, 0.025, M.alu);
  disc(K, -0.06, soleY(3.7), 3.7, 0.06, 0.008, M.alu);

  // shelf along the hull above the table, with a pinrail
  const y = 0.68, ss = range(2.955, 4.53, 0.18);
  K.band(ss.map((s) => [-(lin(s, y) - 0.115), y, s]), ss.map((s) => [-(lin(s, y) + 0.01), y, s]), C.teak, { face: [0, 1, 0] });
  K.band(ss.map((s) => [-(lin(s, y) - 0.115), y - 0.02, s]), ss.map((s) => [-(lin(s, y) + 0.01), y - 0.02, s]), C.teak, { face: [0, -1, 0] });
  K.band(ss.map((s) => [-(lin(s, y) - 0.115), y - 0.02, s]), ss.map((s) => [-(lin(s, y) - 0.115), y + 0.045, s]), C.teak2);
}

/** Compression post under the mast. */
function post(K, C) { K.box(-0.04, 0.04, 4.43, 4.53, soleY(4.45), roofIn(4.48, 0) + 0.01, C.trim); }

// ------------------------------------------------- folding table, stowed on the bulkhead

/** Two leaves folded together and swung up flat, 0.355 x 0.94 m, with the leg folded on top. Scaled from photo 91064 by the door width. */
function foldedTable(K, M, C) {
  const b = BULK.main - T, r = 0.07;
  const round = (t, y, a0) => range(0, 4, 1).map((i) => { const a = a0 + (i / 4) * Math.PI / 2; return [t + r * Math.cos(a), y + r * Math.sin(a)]; });
  panel(K, [[-0.4, 0.27], [-0.046, 0.27], ...round(-0.046 - r, 1.21 - r, 0), ...round(-0.4 + r, 1.21 - r, Math.PI / 2)], b - 0.04, b - 0.002, C.laminate);
  panel(K, [[-0.062, 1.03], [-0.255, 1.03], [-0.25, 0.995], [-0.2, 0.965], [-0.16, 0.92], [-0.135, 0.85], [-0.135, 0.43], [-0.062, 0.43]], b - 0.07, b - 0.041, C.trim);
  K.box(-0.41, -0.042, b - 0.085, b - 0.001, 0.14, 0.25, C.trim);                       // trough it hinges in
  for (const t of [-0.35, -0.1]) K.box(t - 0.014, t + 0.014, b - 0.047, b - 0.039, 0.24, 0.3, M.steel);
}

// --------------------------------------------------------------------- settees

/** Starboard runs aft into the quarter berth; port (its mirror image) stops at the galley partition. */
function settee(K, M, C, sd) {
  const B = Y.seatBase, s0 = sd > 0 ? 2.56 : 2.954, s1 = 4.533, m = (p) => p.map(([t, s]) => [sd * t, s]);
  front(K, sd, 0.52, s0, s1, soleY(3), B, C.mould, -1);
  top(K, sd, s0, s1, 0.52, B, C.mould);
  if (sd < 0) cross(K, sd, s0, 0.52, soleY(3), Y.cushion, C.mould, -1);
  K.box(sd * 0.506, sd * 0.522, s0, s1, B - 0.045, B + 0.014, C.trim);                  // teak along the seat front
  cushion(K, m([[0.525, s0 + 0.005], [0.835, s0 + 0.005], [0.835, 4.0], [0.8, 4.3], [0.755, 4.528], [0.525, 4.528]]), B + 0.001, Y.cushion, C.plaid);
  // seat back, following the hull as it narrows forward, and the shelf behind it
  const back = pl([[2.56, 0.885], [3.6, 0.885], [4.0, 0.865], [4.53, 0.775]]);
  const cut = sd > 0 ? [2.57, 3.22, 3.88, 4.525] : [2.964, 3.75, 4.525], yb = 0.6;
  const ss = uniq([...range(s0, s1, 0.16)]);
  const line = (f, y) => ss.map((s) => [sd * f(s), y, s]);
  K.band(line((s) => back(s) + 0.022, B), line((s) => back(s) + 0.022, yb), C.mould, { face: [-sd, 0, 0] });
  for (let i = 0; i + 1 < cut.length; i++) {
    const a = cut[i] + 0.004, b = cut[i + 1] - 0.004, c = (a + b) / 2;
    cushion(K, m([[back(a) - 0.065, a], [back(c) - 0.065, c], [back(b) - 0.065, b], [back(b) + 0.018, b], [back(c) + 0.018, c], [back(a) + 0.018, a]]), Y.cushion - 0.004, 0.584, C.plaid, 0.02);
  }
  K.band(line((s) => back(s) - 0.004, yb), line((s) => lin(s, yb) + 0.012, yb), C.teak, { face: [0, 1, 0] });
  K.band(line((s) => back(s) - 0.004, yb - 0.02), line((s) => back(s) - 0.004, yb + 0.003), C.trim, { face: [-sd, 0, 0] });
  K.band(line((s) => back(s) - 0.004, yb - 0.02), line((s) => back(s) + 0.03, yb - 0.02), C.teak, { face: [0, -1, 0] });
  pinrail(K, C, sd, s0, s1, (s) => back(s) + 0.006, yb);
  if (sd > 0) cross(K, 1, s0 + 0.002, 0.87, Y.cushion, yb, C.teak, -1);                // its end, seen from the quarter berth
}

// ------------------------------------------------------------------ bulkheads

function bulkheads(K, M, C) {
  for (const [s, [a, b, h]] of [[BULK.main, DOOR.main], [BULK.fwd, DOOR.fwd]]) {
    const y0 = soleY(s) - 0.01;
    for (const q of [s - T, s + T]) {
      const st = section(q, 0).filter(([t, y]) => t > b || y > h || y > 1), cut = rise(q, b, y0);
      const hull = section(q, 0).filter(([t, y]) => !(y < cut - 1e-3 && t < b + 0.014));
      const star = [[b, h], [b, cut], ...hull.filter(([t, y]) => y > cut + 1e-3 || t > b)];
      const port = section(q, 0).map(([t, y]) => [-t, y]).reverse();     // deckhead centre, round to the sole on the port side
      K.sheet(q, [...star, ...port.slice(1), [a, y0], [a, h]], C.teak2);
    }
    // door lining
    const jamb = (t, y) => K.box(t - 0.009, t + 0.009, s - 0.024, s + 0.024, y, h + 0.009, C.trim);
    jamb(a, y0); jamb(b, rise(s, b + 0.012, y0));
    K.box(a - 0.009, b + 0.009, s - 0.024, s + 0.024, h - 0.009, h + 0.009, C.trim);
  }
  // forepeak bulkhead with its little hatch, and the moulded underside of the anchor well
  const q = FORE - 0.02, y0 = Y.vberth - 0.02, yd = deckUnder(q), ys = range(y0, yd + 0.02, 0.09);
  K.sheet(q, [...ys.map((y) => [lin(q, y) + 0.012, y]), ...ys.slice().reverse().map((y) => [-(lin(q, y) + 0.012), y])], C.teak2);
  K.box(-0.13, 0.13, q - 0.012, q, 0.5, 0.72, C.teak); disc(K, 0.09, 0.6, q - 0.016, 0.01, 0.02, M.steel, 10);
  const w = 0.33, yb = 0.8;
  K.quad([[-w, yb, WELL], [w, yb, WELL], [w, yb, FORE], [-w, yb, FORE]].map(([t, y, s]) => [Math.sign(t) * Math.min(w, lin(s, y) + 0.01), y, s]), C.liner, { face: [0, -1, 0] });
  K.quad([[-w, yb, WELL], [w, yb, WELL], [w, 1.15, WELL], [-w, 1.15, WELL]], C.liner, { face: [0, 0, 1] });
  for (const sd of [-1, 1]) K.quad([[sd * w, yb, WELL], [sd * w, yb, FORE], [sd * w, 1.15, FORE], [sd * w, 1.15, WELL]], C.liner, { face: [sd, 0, 0] });
}

// ------------------------------------------------------------------ head compartment

function head(K, M, C) {
  const a = BULK.main + T, b = BULK.fwd - T, P = -1;
  // port: platform, portable toilet, teak panel and hanging locker
  const yp = 0.0;
  front(K, P, 0.13, a, b, soleY(4.6), yp, C.liner, -1);
  top(K, P, a, b, 0.13, yp, C.liner);
  K.rbox(-0.54, -0.17, 4.64, 5.06, yp, yp + 0.2, C.liner, 0.02);
  K.rbox(-0.54, -0.17, 4.64, 5.06, yp + 0.205, yp + 0.33, M.ceramic, 0.025);
  K.rbox(-0.52, -0.18, 4.68, 5.02, yp + 0.332, yp + 0.36, M.ceramic, 0.012);
  const ss = range(a, b, 0.1), ypan = 1.02;
  K.band(ss.map((s) => [-0.6, Math.max(yp, rise(s, 0.6, yp)), s]), ss.map((s) => [-0.6, ypan, s]), C.teak, { face: [1, 0, 0] });
  K.box(-0.612, -0.588, a, b, ypan - 0.01, ypan + 0.012, C.teak);
  K.box(-0.592, -0.584, 4.66, 5.04, 0.5, 0.96, C.teak); disc(K, -0.578, 0.73, 4.69, 0.01, 0.025, M.steel, 10);
  // starboard: vanity with an oval basin
  const yv = 0.62, t = 0.52;
  front(K, 1, t, a, b, soleY(4.6), yv - 0.025, C.teak, -1);
  const poly = [[t - 0.012, a], ...range(a, b, 0.1).map((s) => [lin(s, yv) - 0.003, s]), [t - 0.012, b]];
  const oval = (rt, rs, n = 24) => range(0, n - 1, 1).map((i) => [0.665 + rt * Math.cos((i / n) * 6.2832), 4.84 + rs * Math.sin((i / n) * 6.2832)]);
  K.prism(poly, yv - 0.025, yv, M.counter, { holes: [oval(0.105, 0.15)] });
  const rings = [[0.12, 0.165, 0.004], [0.105, 0.15, 0.004], [0.095, 0.138, -0.05], [0.06, 0.09, -0.1], [0.001, 0.001, -0.105]];
  K.grid(rings.map(([rt, rs, d]) => [...range(0, 24, 1)].map((i) => V(0.665 + rt * Math.cos((i / 24) * 6.2832), yv + d, 4.84 + rs * Math.sin((i / 24) * 6.2832)))), M.steel, { face: [0, 1, 0], flip: false });
  K.pipe([[0.8, yv, 4.84], [0.8, yv + 0.1, 4.84], [0.72, yv + 0.1, 4.84]], 0.008, M.steel);
  K.box(0.51, 0.52, 4.63, 5.07, 0.1, 0.54, C.trim); K.box(0.505, 0.512, 4.65, 5.05, 0.12, 0.52, C.teak); disc(K, 0.502, 0.32, 4.67, 0.01, 0.025, M.steel, 10);
  // mirror on the forward bulkhead
  K.box(0.46, 0.72, b - 0.012, b, 0.78, 1.06, C.teak); K.box(0.475, 0.705, b - 0.016, b - 0.011, 0.795, 1.045, M.mirror);
}

// ------------------------------------------------------------------ V-berth

function vberth(K, M, C) {
  const a = BULK.fwd + T, F = Y.vberth, z = FORE - 0.02;
  const ss = uniq([...range(a, z, 0.15)]);
  const hull = (y, g) => ss.map((s) => [lin(s, y) - g, s]);
  const well = [[0.34, a], [0.17, 5.57], [0.14, 5.61], [-0.19, 5.61], [-0.19, a]];
  K.prism([...hull(F, 0.003), ...hull(F, 0.003).reverse().map(([t, s]) => [-t, s]), ...well.slice().reverse()], F - 0.02, F, C.liner);
  // cushions: port, starboard and the forward piece
  const c0 = F + 0.001, c1 = F + 0.1, cut = 5.63, g = 0.014;
  const part = (sd, s0, s1) => uniq([...range(s0, s1, 0.15)]).map((s) => [sd * (lin(s, F) - g), s]);
  cushion(K, [...part(1, a + 0.01, cut), [0.15, cut], [0.185, 5.57], [0.352, a + 0.01]], c0, c1, C.plaid);
  cushion(K, [...part(-1, a + 0.01, cut), [-0.2, cut], [-0.2, a + 0.01]], c0, c1, C.plaid);
  cushion(K, [...part(1, cut + 0.006, z - 0.01), ...part(-1, cut + 0.006, z - 0.01).reverse()], c0, c1, C.plaid);
  // walls of the standing well
  for (let i = 0; i < well.length - 1; i++) {
    const p = well[i], q = well[i + 1], n = 4, A = [], B = [];
    for (let k = 0; k <= n; k++) { const t = mix(p[0], q[0], k / n), s = mix(p[1], q[1], k / n); A.push([t, rise(s, Math.abs(t), soleY(s) - 0.006), s]); B.push([t, F, s]); }
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], c = [0.03, 5.35];
    K.band(A, B, C.liner, { face: [c[0] - m[0], 0, -(c[1] - m[1])] });
  }
  const trim = well.map(([t, s]) => [t + (t > 0 ? 0.004 : -0.004), s]);
  K.wall(trim, F - 0.022, F + 0.03, 0.016, C.trim);
  // shelf along each side
  for (const sd of [-1, 1]) {
    const y = 0.74, r = range(a, 6.45, 0.18), d = pl([[a, 0.13], [6.45, 0.09]]);
    const L = (f, dy) => r.map((s) => [sd * (lin(s, y) + f(s)), y + dy, s]);
    K.band(L((s) => -d(s), 0), L(() => 0.01, 0), C.teak, { face: [0, 1, 0] });
    K.band(L((s) => -d(s), -0.02), L(() => 0.01, -0.02), C.teak, { face: [0, -1, 0] });
    K.band(L((s) => -d(s), -0.02), L((s) => -d(s), 0.045), C.teak2);
    cross(K, sd, 6.45, lin(6.45, y) - 0.09, y - 0.02, y + 0.045, C.teak, 1);
  }
}

// ------------------------------------------------------------------ small things

function details(K, M, C) {
  // dome lights on the bulkheads and deckhead
  for (const [t, s] of [[-0.3, 4.3], [0.3, 4.85], [0, 5.28]]) { const y = roofIn(s, t); disc(K, t, y - 0.012, s, 0.05, 0.014, M.steel); disc(K, t, y - 0.03, s, 0.04, 0.02, M.lamp); }
  // curtains drawn back at the ends of the cabin windows
  for (const sd of [-1, 1]) for (const [a, b] of [[2.5, 2.66], [3.24, 3.42], [3.57, 3.68], [4.18, 4.29], [4.66, 4.73], [4.97, 5.05]]) {
    const n = 12, ss = Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
    const p = (s, i, y) => [sd * (sideIn(s, y) - 0.02 - 0.009 * (i % 2)), y, s];
    K.band(ss.map((s, i) => p(s, i, 1.05)), ss.map((s, i) => p(s, i, roofIn(s, trunkEdge(s) - SIDE) - 0.012)), C.curtain, { face: [-sd, 0, 0] });
  }
  for (const sd of [-1, 1]) for (const [a, b] of [[2.48, 3.44], [3.54, 4.32], [4.62, 5.08]]) {
    const y = (s) => roofIn(s, trunkEdge(s) - SIDE) - 0.018, m = (a + b) / 2, p = (s) => [sd * (sideIn(s, y(s)) - 0.026), y(s), s];
    K.pipe([p(a), p(m), p(b)], 0.004, M.alu, { seg: 6 });
  }
  // teak batten along the top of the hull side
  for (const sd of [-1, 1]) {
    const ss = range(2.12, 4.53, 0.2), p = (d, dy) => ss.map((s) => [sd * (lin(s, deckUnder(s)) + d), deckUnder(s) + dy, s]);
    K.band(p(-0.014, -0.045), p(-0.014, -0.004), C.teak, { face: [-sd, 0, 0] });
    K.band(p(-0.014, -0.045), p(0.02, -0.045), C.teak, { face: [0, -1, 0] });
    K.band(p(-0.014, -0.004), p(0.02, -0.004), C.teak, { face: [0, 1, 0] });
  }
  // electrical panel by the companionway
  const sq = (t0, t1, y0, y1, off, mat) => slope(K, [[t0, y0], [t0, y1], [t1, y1], [t1, y0]], off, mat);
  sq(-0.66, -0.42, 0.95, 1.13, 0.044, C.teak2);
  for (const [a, b, y0, y1] of [[-0.66, -0.42, 0.95, 0.952], [-0.66, -0.42, 1.128, 1.13]]) K.quad([[a, y0, aftFace(y0) + 0.035], [b, y0, aftFace(y0) + 0.035], [b, y1, aftFace(y1) + 0.045], [a, y1, aftFace(y1) + 0.045]], C.teak2);
  for (let i = 0; i < 6; i++) { const t = -0.625 + i * 0.034, y = 1.04, f = aftFace(y) + 0.045; K.box(t - 0.008, t + 0.008, f - 0.004, f + 0.012, y - 0.016, y + 0.016, M.black); }
}

// -------------------------------------------- soft furnishings and loose gear seen in the photos

function furnishings(K, M, C, dine) {
  // gathered curtain at the port side of the head doorway, tied back, on a brass-coloured rail
  const [a, , h] = DOOR.main, s = BULK.main - 0.034, n = 16;
  const w = pl([[-0.2, 0.1], [0.5, 0.085], [0.56, 0.06], [0.62, 0.085], [1.22, 0.1]]), ys = [-0.17, 0.1, 0.4, 0.52, 0.56, 0.6, 0.8, 1.05, h - 0.025];
  K.grid(ys.map((y) => range(0, n, 1).map((i) => V(a + 0.012 + w(y) * (i / n), y, s - 0.011 * (i % 2)))), C.doorCurtain);
  K.box(a + 0.006, a + 0.08, s - 0.018, s + 0.006, 0.545, 0.575, M.alu);
  K.rod([a, h - 0.022, s], [DOOR.main[1], h - 0.022, s], 0.005, M.alu, { seg: 8 });

  // white fire extinguisher on the vanity front, just inside the door
  K.rod([0.468, 0.2, 4.625], [0.468, 0.5, 4.625], 0.04, M.ceramic, { seg: 18 });
  K.rod([0.468, 0.5, 4.625], [0.468, 0.535, 4.625], 0.04, M.ceramic, { r2: 0.016, seg: 18 });
  K.rod([0.468, 0.535, 4.625], [0.468, 0.575, 4.625], 0.013, M.black, { seg: 10 });
  K.box(0.425, 0.49, 4.612, 4.638, 0.57, 0.584, M.black); K.box(0.425, 0.512, 4.61, 4.64, 0.36, 0.378, M.black);

  // navy pillows at the forward ends of the settees
  pillow(K, [0.655, 0.335, 4.43], 0.36, 0.11, { lean: -0.32, yaw: 0.1 }, C.pillow);
  if (!dine) pillow(K, [-0.655, 0.335, 4.43], 0.36, 0.11, { lean: -0.32, yaw: -0.1 }, C.pillow);

  // folded bedding on the V-berth
  const y = Y.vberth + 0.1;
  for (const [t0, t1, s0, s1, dy, hh, m] of [[-0.42, 0.04, 5.78, 6.1, 0, 0.085, M.linen], [-0.4, 0.02, 5.79, 6.08, 0.08, 0.08, M.linen], [-0.38, 0, 5.8, 6.06, 0.155, 0.05, C.bagBlue]]) K.rbox(t0, t1, s0, s1, y + dy, y + dy + hh, m, 0.035);

  // sail bag and lifejackets stowed in the quarter berth
  const q = Y.cushion;
  spar(K, [0.6, q + 0.13, 1.2], [0.64, q + 0.13, 1.7], 0.16, 0.13, C.bagBlue, 18);
  K.rbox(0.46, 0.8, 1.72, 1.98, q, q + 0.1, C.bagRed, 0.04); K.rbox(0.48, 0.82, 1.73, 1.97, q + 0.095, q + 0.185, C.bagRed, 0.04);

  // books on the starboard shelf
  let sb = 3.0;
  for (const [w2, hb2, m] of [[0.03, 0.17, C.navy], [0.022, 0.19, C.trim], [0.035, 0.16, C.bagRed], [0.02, 0.18, C.curtain], [0.03, 0.175, C.boot], [0.026, 0.165, C.teak]]) { K.box(0.925, 1.04, sb, sb + w2, 0.6, 0.6 + hb2, m); sb += w2 + 0.002; }
}
