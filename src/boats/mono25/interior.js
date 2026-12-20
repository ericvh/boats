// Cabin: liner, sole, bulkheads, galley, settees and folding table (or dinette), quarter berth, head, V-berth.
// Every panel is clipped to the hull liner, so nothing can reach the outer skin.

import {
  Y, lin, BULK, DOOR, soleY, trunkEdge, trunkFoot, SIDE, keelLine,
} from './lines.js';
import {
  V, pl, mix, range, uniq, plate, panel, pillow, spar, cushion, ground, bar, raised, weave, piping, inset, sweep, turned, studs, decal, dial, swatch,
} from './util.js';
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
  partition(K, M, C, dine ? 0.29 : 0.57);
  if (dine) dinette(K, M, C); else { settee(K, M, C, -1); foldedTable(K, M, C); }
  post(K, M, C);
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
  K.band(fl.map((s) => [-full(s), soleY(s), s]), fl.map((s) => [full(s), soleY(s), s]), C.sole, { face: [0, 1, 0] });
  // two teak strips let into it
  for (const [t0, t1, a, b] of [[-0.05, 0.05, 2.95, 3.9], [0.07, 0.17, 4.02, 4.35]]) {
    const m = (t0 + t1) / 2, r = (t1 - t0) / 2, end = (s, a0) => range(0, 6, 1).map((i) => [m + r * Math.cos(a0 + (i * Math.PI) / 6), s + r * Math.sin(a0 + (i * Math.PI) / 6)]);
    K.prism([...end(b - r, 0), ...end(a + r, Math.PI)], Y.sole - 0.01, Y.sole + 0.006, C.strip);             // rounded ends, screwed down (113948)
    studs(K, [a + 0.04, a + 0.07, b - 0.04, b - 0.07].map((s, i) => [m + (i % 2 ? 0.018 : -0.018), Y.sole + 0.006, s]), [0, 1, 0], 0.005, 0.001, M.steel);
  }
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
  cross(K, 1, S0 + 0.02, -0.3, Y.seatBase - 0.01, UC, C.liner, 1); cross(K, 1, S0 + 0.02, fw(S0), UC, 0.83, C.liner, 1);   // clear of the footwell

  // berth flat and cushion: 0.26 to 2.56, stepping out round the ladder
  const side = range(0.3, 2.55, 0.15), hull = side.map((s) => [lin(s, Y.seatBase) - (s < 0.8 ? 0.035 : 0.015), s]);
  const poly = [[-0.21, 0.3], ...hull, [0.52, 2.55], [0.52, 2.35], [0.28, 2.35], [0.28, 2.06], [-0.21, 2.06]];
  K.prism(poly, Y.seatBase - 0.02, Y.seatBase, C.liner);
  seat(K, C, poly.map(([t, s]) => [t, s]), Y.seatBase + 0.001, Y.cushion);
  const f = (a, b, face) => K.quad([[a[0], soleY(2) - 0.01, a[1]], [b[0], soleY(2) - 0.01, b[1]], [b[0], Y.seatBase, b[1]], [a[0], Y.seatBase, a[1]]], C.liner, { face });
  f([-0.22, 2.06], [0.28, 2.06], [0, 0, -1]); f([0.28, 2.06], [0.28, 2.35], [-1, 0, 0]); f([0.28, 2.35], [0.52, 2.35], [0, 0, -1]); f([0.52, 2.35], [0.52, 2.56], [-1, 0, 0]);
  // teak fiddle along the berth front
  K.box(0.268, 0.28, 2.06, 2.35, 0.03, 0.1, C.teak); K.box(0.28, 0.52, 2.348, 2.36, 0.03, 0.1, C.teak);
}

/** Companionway steps: two raked teak sides and three treads with ribbed pads (106895, 91064, 96060). The keel winch behind them is keelWinch. */
function ladder(K, M, C) {
  const a = -0.17, b = 0.25, f = soleY(2);
  for (const [s0, s1, y, t] of [[2.08, 2.35, 0.66, -0.21], [2.33, 2.52, 0.365, a], [2.5, 2.67, 0.07, a]]) {
    K.box(t, b, s0, s1, y - 0.028, y, C.trim, { walk: true });
    const q = [[b - 0.04, y + 0.003, s0 + 0.03], [t + 0.04, y + 0.003, s0 + 0.03], [t + 0.04, y + 0.003, s1 - 0.018], [b - 0.04, y + 0.003, s1 - 0.018]];
    decal(K, C, 'tread', q, [0, 1, 0]);
    studs(K, [s0 + 0.05, s1 - 0.05].flatMap((s) => [t, b].map((u) => [u, y - 0.014, s])).filter(([u]) => u === b), [1, 0, 0], 0.005, 0.0015, M.steel);
  }
  const side = [[2.085, 0.632], [2.3, 0.632], [2.645, f], [2.46, f]], up = [[2.085, 0.632], [2.045, 0.7], [2.045, 0.78], [2.075, 0.8], [2.12, 0.77], [2.3, 0.632], [2.645, f], [2.46, f]];
  plate(K, side, a, a + 0.02, C.trim); plate(K, up, b, b + 0.02, C.trim);                       // the outboard side runs up to the bulkhead
  for (const [t, d] of [[a - 0.002, -1], [b + 0.022, 1]]) { K.box(t - 0.002, t + 0.002, 2.5, 2.56, f, f + 0.09, M.steel); K.box(t, t + d * 0.04, 2.5, 2.56, f, f + 0.004, M.steel); studs(K, [[t + d * 0.002, f + 0.035, 2.53], [t + d * 0.002, f + 0.07, 2.525]], [d, 0, 0], 0.006, 0.003, M.steel); }
  ground(K, [[a, 0.66, 2.06], [b, 0.66, 2.06], [b, 0.66, 2.1], [a, 0.66, 2.1]]);
}

/**
 * Keel winch high under the top step: bracket on the bulkhead, toothed wheel, drum, cable down a standpipe to the keel
 * (106895, 91064, 96060). Only a swing-keel boat has it, so hull.js builds it with that keel.
 */
export function keelWinch(K, M) {
  const y = 0.485, w = 2.17, t = 0.05, f = soleY(2);
  K.box(-0.08, 0.13, 2.035, 2.043, 0.4, 0.6, M.steel); for (const u of [-0.055, 0.1]) plate(K, [[2.04, 0.42], [2.04, 0.58], [2.16, 0.53], [2.21, 0.5], [2.21, 0.46], [2.15, 0.43]], u - 0.003, u + 0.003, M.steel);
  K.rod([-0.075, y, w], [0.2, y, w], 0.009, M.steel); turned(K, [-0.045, y, w], [[0.034, 0], [0.02, 0.006], [0.02, 0.06], [0.034, 0.066]], M.alu, { dir: [1, 0, 0], seg: 12 });
  const wheel = Array.from({ length: 80 }, (_, i) => { const q = (i / 80) * Math.PI * 2, r = [0.086, 0.094, 0.094, 0.086][i % 4]; return [w + r * Math.cos(q), y + r * Math.sin(q)]; });
  plate(K, wheel, t - 0.004, t + 0.004, M.alu); turned(K, [t + 0.004, y, w], [[0.03, 0], [0.026, 0.012], [0.012, 0.014]], M.steel, { dir: [1, 0, 0], seg: 10 });
  bar(K, 0.185, 0.197, w - 0.012, w + 0.012, y - 0.12, y + 0.012, M.steel); K.rod([0.19, y - 0.11, w], [0.235, y - 0.11, w], 0.011, M.black);
  K.rod([-0.012, y - 0.01, w + 0.021], [-0.012, 0.06, 2.19], 0.0035, M.steel, { seg: 5 }); turned(K, [-0.012, f, 2.19], [[0.05, 0], [0.05, 0.006], [0.026, 0.012], [0.026, 0.3], [0.031, 0.302], [0.031, 0.315], [0.012, 0.315]], M.black, { seg: 12 });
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

/** Cushion in the cabin cloth: the stripes turn up the sides, and a dark cord follows the edges (106895, 113948). */
function seat(K, C, poly, y0, y1, r = 0.018, cords = 2) {
  weave(cushion(K, poly, y0, y1, C.plaid, r));
  for (const y of cords > 1 ? [y0 + r, y1 - r * 0.6] : [y1 - r * 0.6]) piping(K, inset(poly, y === y0 + r ? -0.001 : 0.002).map(([t, s]) => [t, y, s]), C.navy);
}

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
  turned(K, [-0.42, d + 0.0005, 2.175], [[0.03, 0], [0.028, 0.003], [0.02, 0.003], [0.018, 0.001], [0.001, 0.001]], M.black, { seg: 12 });
  // hand pump tap (113942)
  turned(K, [-0.42, c, 1.99], [[0.026, 0], [0.026, 0.008], [0.013, 0.014], [0.013, 0.07], [0.018, 0.074], [0.018, 0.09], [0.008, 0.1]], M.steel, { seg: 12 });
  sweep(K, [[-0.42, c + 0.06, 1.99], [-0.42, c + 0.1, 2.03], [-0.42, c + 0.095, 2.1], [-0.42, c + 0.06, 2.12]], 0.008, M.steel, { R: 0.03, seg: 8 });
  sweep(K, [[-0.42, c + 0.095, 1.99], [-0.455, c + 0.115, 1.985], [-0.5, c + 0.118, 1.98]], 0.005, M.steel, { seg: 6, caps: true });
  // icebox lid let into the counter, with its lifting ring
  K.box(-0.9, -0.655, 1.9, 2.32, c, c + 0.003, M.black); bar(K, -0.896, -0.659, 1.904, 2.316, c + 0.002, c + 0.016, C.counter, 0.006);
  turned(K, [-0.775, c + 0.016, 2.11], [[0.024, 0], [0.024, 0.002], [0.018, 0.003], [0.016, 0.001], [0.001, 0.001]], M.steel, { seg: 12 });
  // deep teak fiddles round the counter
  bar(K, -0.234, -0.212, 2.04, 2.348, c - 0.012, c + 0.036, C.trim, 0.007);
  bar(K, -0.6, -0.234, 2.326, 2.348, c - 0.012, c + 0.036, C.trim, 0.007);
  // two raised-panel fronts under the sink (106895, 113942)
  raised(K, M, C, [-0.262, 0.35, 2.34], [-1, 0], [0, 1], 0.31, 0.24); raised(K, M, C, [-0.262, 0.08, 2.34], [-1, 0], [0, 1], 0.31, 0.24);

  // switch panel, battery switch and shore-power outlet on the teak behind the counter (97344, 113942, 91064)
  const z = 1.8455, face = [0, 0, -1];
  decal(K, C, 'breakers', [[-0.4, 0.672, z + 0.003], [-0.492, 0.672, z + 0.003], [-0.492, 0.818, z + 0.003], [-0.4, 0.818, z + 0.003]], face);
  for (let i = 0; i < 7; i++) { const y = 0.672 + 0.146 * (1 - (56 + i * 28) / 256); turned(K, [-0.4 - 0.092 * 0.78, y, z + 0.003], [[0.0062, 0], [0.0062, 0.003], [0.0035, 0.004], [0.0035, 0.011]], M.black, { dir: [0, 0.25, 1], seg: 6 }); }
  turned(K, [-0.615, 0.742, z], [[0.056, 0], [0.056, 0.012], [0.05, 0.018]], M.black, { dir: [0, 0, 1], seg: 18 }); dial(K, C, 'battery', [-0.615, 0.742, z + 0.0182], [0, 0, 1], 0.054);
  bar(K, -0.644, -0.586, z + 0.018, z + 0.036, 0.734, 0.75, M.black, 0.004);
  decal(K, C, 'outlet', [[-0.72, 0.69, z + 0.003], [-0.772, 0.69, z + 0.003], [-0.772, 0.775, z + 0.003], [-0.72, 0.775, z + 0.003]], face);

  // stove and the locker under it
  const t = 0.6;
  front(K, P, t, 2.34, 2.94, soleY(2), c, C.liner, -1);
  top(K, P, 2.345, 2.94, t, c - 0.001, C.counter);
  bar(K, -0.614, -0.592, 2.35, 2.935, c - 0.012, c + 0.036, C.trim, 0.007);
  // black stove front with chrome edges and knobs (94826, 106895), two raised-panel fronts below it
  K.box(-0.604, -0.588, 2.38, 2.9, 0.46, 0.635, M.black);
  decal(K, C, 'stove', [[-0.5872, 0.465, 2.385], [-0.5872, 0.465, 2.895], [-0.5872, 0.63, 2.895], [-0.5872, 0.63, 2.385]], [1, 0, 0]);
  for (const y of [0.462, 0.636]) K.rod([-0.588, y, 2.378], [-0.588, y, 2.902], 0.005, M.steel, { seg: 6 });
  for (const s of [2.48, 2.64, 2.8]) turned(K, [-0.5868, 0.555, s], [[0.024, 0], [0.024, 0.004], [0.017, 0.007], [0.0155, 0.024], [0.001, 0.026]], M.steel, { dir: [1, 0, 0], seg: 14 });
  raised(K, M, C, [-0.6, 0.2, 2.41], [0, 1], [1, 0], 0.46, 0.23); raised(K, M, C, [-0.6, -0.06, 2.41], [0, 1], [1, 0], 0.46, 0.23);
  bar(K, -0.93, -0.64, 2.4, 2.86, c - 0.001, c + 0.035, M.steel, 0.006);
  K.box(-0.915, -0.655, 2.415, 2.845, c + 0.034, c + 0.038, M.black);
  for (const s of [2.52, 2.74]) {
    turned(K, [-0.785, c + 0.038, s], [[0.05, 0], [0.046, 0.006], [0.03, 0.008], [0.028, 0.016], [0.001, 0.018]], M.alu, { seg: 14 });
    sweep(K, range(0, 12, 1).map((i) => [-0.785 + 0.092 * Math.cos((i / 12) * 6.2832), c + 0.062, s + 0.092 * Math.sin((i / 12) * 6.2832)]), 0.004, M.black, { seg: 4 });
    for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + 0.78, cs = Math.cos(q), sn = Math.sin(q); sweep(K, [[-0.785 + 0.03 * cs, c + 0.062, s + 0.03 * sn], [-0.785 + 0.092 * cs, c + 0.062, s + 0.092 * sn], [-0.785 + 0.098 * cs, c + 0.038, s + 0.098 * sn]], 0.004, M.black, { seg: 4 }); }
  }
  // fiddle rail round the stove top
  sweep(K, [[-0.645, c + 0.072, 2.405], [-0.645, c + 0.072, 2.855], [-0.925, c + 0.072, 2.855], [-0.925, c + 0.072, 2.405], [-0.645, c + 0.072, 2.405]], 0.004, M.steel, { seg: 6, R: 0.02 });
  for (const q of [-0.645, -0.925]) for (const s of [2.43, 2.83]) K.rod([q, c + 0.03, s], [q, c + 0.072, s], 0.0035, M.steel, { seg: 5 });
  // spindle rail along the hull side, from the after bulkhead to the partition
  pinrail(K, C, P, 1.87, 2.92, (s) => lin(s, c) - 0.075, c);
}

/** Low teak rail with turned spindles, along a shelf at height y; t(s) is its distance from the centreline (106895). */
function pinrail(K, C, sd, s0, s1, t, y) {
  const n = Math.max(2, Math.round((s1 - s0) / 0.1)), at = (i) => mix(s0 + 0.01, s1 - 0.01, i / n), S = range(0, n, 1).map(at);
  for (const s of S) turned(K, [sd * t(s), y, s], [[0.0075, 0], [0.0045, 0.01], [0.0095, 0.028], [0.0045, 0.046], [0.0075, 0.056]], C.trim, { seg: 6 });
  const e = (a, b) => S.map((s) => [sd * (t(s) + a), y + b, s]), L = [[-0.011, 0.055], [-0.011, 0.068], [-0.006, 0.074], [0.006, 0.074], [0.011, 0.068], [0.011, 0.055], [-0.011, 0.055]];
  K.grid(L.map(([a, b]) => e(a, b).map((p) => V(...p))), C.trim, { flip: sd > 0 });
}

// ------------------------------------------------ teak partition between stove and seat

/** e = distance of its inboard edge from the centreline. */
function partition(K, M, C, e) {
  const edge = (s) => [[e, rise(s, e, soleY(2) - 0.01)], [e, 0.68], [e + 0.015, 0.74], [e + 0.055, 0.785], [e + 0.11, 0.8], [lin(s, 0.8) + 0.01, 0.8]];
  for (const s of [2.929, 2.953]) {
    const hull = range(soleY(2) - 0.01, 0.74, 0.06).filter((y) => lin(s, y) > e).reverse().map((y) => [lin(s, y) + 0.01, y]);
    K.sheet(s, [...edge(s), ...hull].map(([t, y]) => [-t, y]), C.teak2);
  }
  const at = (s) => edge(s).map(([t, y]) => [-t, y, s]);
  K.band(at(2.929), at(2.953), C.teak2);
  // rounded teak cap over its free edge (106895)
  const cap = edge(2.941).map(([t, y], i, l) => [-(t + (i === l.length - 1 ? -0.012 : 0)), y, 2.941]);
  sweep(K, cap, 0.0165, C.trim, { seg: 8, caps: true });
  studs(K, [0.2, 0.45].map((y) => [-(e + 0.03), y, 2.929]), [0, 0, -1], 0.0055, 0.0015, M.steel);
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
  seat(K, C, [[-0.16, 3.03], ...range(3.03, 3.385, 0.11).map((s) => [-(lin(s, B) - 0.014), s]), [0.03, 3.385], [0.03, 3.15], [-0.07, 3.05]], B + 0.001, Cu);
  seat(K, C, [[-0.97, 2.955], [-0.3, 2.955], [-0.3, 3.035], [-0.97, 3.035]], Cu - 0.005, 0.64);
  bar(K, 0.034, 0.05, 3.14, 3.392, B - 0.04, B + 0.016, C.trim, 0.006);

  front(K, P, edge, 4.01, 4.41, soleY(4), B, C.liner, -1);
  front(K, P, 0.045, 4.41, 4.535, soleY(4), B, C.liner, -1);
  K.quad([[0.04, soleY(4), 4.41], [-0.045, soleY(4), 4.41], [-0.045, B, 4.41], [0.04, B, 4.41]], C.liner, { face: [0, 0, -1] });
  cross(K, P, 4.01, edge, soleY(4), B, C.liner, -1);
  K.prism([[0.04, 4.01], ...range(4.01, 4.535, 0.1).map((s) => [-(lin(s, B) - 0.004), s]), [-0.045, 4.535], [-0.045, 4.41], [0.04, 4.41]], B - 0.02, B, C.liner);
  seat(K, C, [[0.03, 4.015], ...range(4.015, 4.45, 0.11).map((s) => [-(lin(s, B) - 0.014), s]), [-0.055, 4.45], [-0.055, 4.4], [0.03, 4.4]], B + 0.001, Cu);
  seat(K, C, [[-0.88, 4.45], [-0.06, 4.45], [-0.06, 4.53], [-0.88, 4.53]], Cu - 0.005, 0.64);
  bar(K, 0.034, 0.05, 4.008, 4.41, B - 0.04, B + 0.016, C.trim, 0.006);

  // table: woodgrain laminate, teak fiddle, one leg
  const tt = 0.475, ts = range(3.395, 4.005, 0.12);
  K.prism([[0.05, 3.44], [0.043, 3.412], [0.015, 3.395], ...ts.map((s) => [-(lin(s, tt) - 0.02), s]), [0.015, 4.005], [0.043, 3.988], [0.05, 3.96]], tt - 0.028, tt, C.laminate);
  bar(K, 0.034, 0.052, 3.5, 3.9, tt - 0.03, tt + 0.016, C.trim, 0.006);
  for (const s of [3.39, 4.004]) K.box(-0.8, 0.0, s - 0.004, s + 0.008, tt - 0.03, tt + 0.003, C.trim);
  turned(K, [-0.06, soleY(3.7), 3.7], [[0.075, 0], [0.075, 0.006], [0.04, 0.014], [0.0285, 0.03], [0.0285, 0.06], [0.025, 0.062], [0.025, tt - 0.028 - soleY(3.7) - 0.05], [0.032, tt - 0.028 - soleY(3.7) - 0.045], [0.07, tt - 0.028 - soleY(3.7) - 0.006], [0.07, tt - 0.0285 - soleY(3.7)]], M.alu, { seg: 14 });

  // shelf along the hull above the table, with a pinrail
  const y = 0.68, ss = range(2.955, 4.53, 0.18);
  K.band(ss.map((s) => [-(lin(s, y) - 0.115), y, s]), ss.map((s) => [-(lin(s, y) + 0.01), y, s]), C.teak, { face: [0, 1, 0] });
  K.band(ss.map((s) => [-(lin(s, y) - 0.115), y - 0.02, s]), ss.map((s) => [-(lin(s, y) + 0.01), y - 0.02, s]), C.teak, { face: [0, -1, 0] });
  K.band(ss.map((s) => [-(lin(s, y) - 0.115), y - 0.02, s]), ss.map((s) => [-(lin(s, y) - 0.115), y + 0.045, s]), C.teak2);
}

/** Compression post under the mast, standing in a moulded plinth (106895, 113948). */
function post(K, M, C) {
  bar(K, -0.04, 0.04, 4.43, 4.53, soleY(4.45), roofIn(4.48, 0) + 0.01, C.trim, 0.008);
  bar(K, -0.056, 0.052, 4.405, 4.532, soleY(4.45) - 0.01, soleY(4.45) + 0.075, C.mould, 0.014);
  K.box(-0.05, 0.05, 4.42, 4.532, roofIn(4.48, 0) - 0.006, roofIn(4.48, 0) + 0.004, M.steel);
  studs(K, [0.02, 0.8, 1.2].map((y) => [0, y, 4.43]), [0, 0, -1], 0.007, 0.002, M.steel);
}

// ------------------------------------------------- folding table, stowed on the bulkhead

/** Two leaves folded together and swung up flat, 0.355 x 0.94 m, with the leg folded on top. Scaled from photo 91064 by the door width. */
function foldedTable(K, M, C) {
  const b = BULK.main - T, r = 0.07;
  const round = (t, y, a0, q) => range(0, 5, 1).map((i) => { const a = a0 + (i / 5) * Math.PI / 2; return [t + q * Math.cos(a), y + q * Math.sin(a)]; });
  const leaf = (g) => [[-0.4 + g, 0.27 + g], [-0.046 - g, 0.27 + g], ...round(-0.046 - r, 1.21 - r, 0, r - g), ...round(-0.4 + r, 1.21 - r, Math.PI / 2, r - g)];
  panel(K, leaf(0), b - 0.038, b - 0.002, C.trim); panel(K, leaf(0.009), b - 0.041, b - 0.037, C.laminate);          // darker edge band round the laminate
  // the leg: a scrolled teak plank on hinges
  const leg = [[-0.062, 1.03], [-0.255, 1.03], [-0.262, 1.012], [-0.25, 0.992], [-0.222, 0.985], [-0.2, 0.968], [-0.19, 0.94], [-0.168, 0.915], [-0.146, 0.885], [-0.135, 0.84], [-0.135, 0.62], [-0.148, 0.6], [-0.148, 0.56], [-0.135, 0.54], [-0.135, 0.43], [-0.062, 0.43]];
  panel(K, leg, b - 0.066, b - 0.041, C.trim); for (const y of [0.5, 0.96]) { K.box(-0.066, -0.052, b - 0.068, b - 0.041, y - 0.03, y + 0.03, M.steel); studs(K, [y - 0.018, y + 0.018].map((q) => [-0.08, q, b - 0.066]), [0, 0, -1], 0.005, 0.0015, M.steel); }
  // hook that holds it up
  K.box(-0.245, -0.2, b - 0.012, b, 1.215, 1.24, M.steel); sweep(K, [[-0.222, 1.225, b - 0.012], [-0.222, 1.225, b - 0.055], [-0.222, 1.185, b - 0.058]], 0.004, M.steel, { seg: 6, R: 0.02 });
  // rail it hinges on, and the teak board below, down to the sole
  bar(K, -0.412, -0.044, b - 0.085, b - 0.001, 0.2, 0.25, C.trim, 0.008);
  raised(K, M, C, [-0.4, soleY(b) + 0.03, b - 0.001], [1, 0], [0, -1], 0.34, 0.385, { slot: false });
  for (const t of [-0.35, -0.1]) { K.box(t - 0.02, t + 0.02, b - 0.049, b - 0.04, 0.24, 0.31, M.steel); studs(K, [0.275, 0.297].map((y) => [t, y, b - 0.049]), [0, 0, -1], 0.005, 0.0015, M.steel); }
}

// --------------------------------------------------------------------- settees

/** Starboard runs aft into the quarter berth; port (its mirror image) stops at the galley partition. */
function settee(K, M, C, sd) {
  const B = Y.seatBase, s0 = sd > 0 ? 2.56 : 2.954, s1 = 4.533, m = (p) => p.map(([t, s]) => [sd * t, s]);
  front(K, sd, 0.52, s0, s1, soleY(3), B, C.mould, -1);
  top(K, sd, s0, s1, 0.52, B, C.mould);
  if (sd < 0) cross(K, sd, s0, 0.52, soleY(3), Y.cushion, C.mould, -1);
  bar(K, sd * 0.504, sd * 0.523, s0 + 0.004, s1 - 0.006, B - 0.045, B + 0.018, C.trim, 0.008);           // teak lip along the seat front
  studs(K, range(s0 + 0.12, s1 - 0.12, 0.43).map((s) => [sd * 0.504, B - 0.014, s]), [-sd, 0, 0], 0.005, 0.0015, M.steel);
  if (sd < 0) for (const s of [3.3, 4.02]) decal(K, C, 'grille', [[-0.518, -0.12, s], [-0.518, -0.12, s + 0.25], [-0.518, -0.01, s + 0.25], [-0.518, -0.01, s]], [1, 0, 0]);   // vents of the locker (113948)
  seat(K, C, m([[0.525, s0 + 0.005], [0.835, s0 + 0.005], [0.835, 4.0], [0.8, 4.3], [0.755, 4.528], [0.525, 4.528]]), B + 0.001, Y.cushion);
  // seat back, following the hull as it narrows forward, and the shelf behind it
  const back = pl([[2.56, 0.885], [3.6, 0.885], [4.0, 0.865], [4.53, 0.775]]);
  const yb = 0.6, cs = uniq([...range(s0 + 0.012, 4.522, 0.3), 3.6, 4.0]);      // one long back cushion each side (106895, 113948)
  const ss = uniq([...range(s0, s1, 0.16)]);
  const line = (f, y) => ss.map((s) => [sd * f(s), y, s]);
  K.band(line((s) => back(s) + 0.022, B), line((s) => back(s) + 0.022, yb), C.mould, { face: [-sd, 0, 0] });
  seat(K, C, m([...cs.map((s) => [back(s) - 0.065, s]), ...cs.slice().reverse().map((s) => [back(s) + 0.018, s])]), Y.cushion - 0.012, 0.584, 0.02);   // piped top and bottom (113948, 91064)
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
    // cap nuts that bolt the bulkhead to the hull, up each side, and screws in the door lining (106895, 113948)
    for (const [q, n] of [[s - T, -1], [s + T, 1]]) studs(K, [-1, 1].flatMap((sd) => [0.28, 0.46, 0.64, 0.82, 0.96].map((y) => [sd * (lin(q, y) - 0.05), y, q])), [0, 0, n], 0.0075, 0.005, M.steel);
    studs(K, [0.1, 0.5, 0.9].map((y) => [a + 0.009, y, s]), [1, 0, 0], 0.005, 0.0015, M.steel); studs(K, [0.5, 0.9].map((y) => [b - 0.009, y, s]), [-1, 0, 0], 0.005, 0.0015, M.steel);
  }
  // brass clock and barometer on the starboard side of the main bulkhead (93667)
  for (const y of [1.0, 0.84]) { const q = BULK.main - T; turned(K, [0.6, y, q], [[0.062, 0], [0.062, 0.01], [0.054, 0.022], [0.05, 0.024]], C.trim, { dir: [0, 0, -1], seg: 18 }); dial(K, C, y > 0.9 ? 'clock' : 'baro', [0.6, y, q - 0.0243], [0, 0, -1], 0.052); }
  // forepeak bulkhead with its little hatch, and the moulded underside of the anchor well
  const q = FORE - 0.02, y0 = Y.vberth - 0.02, yd = deckUnder(q), ys = range(y0, yd + 0.02, 0.09);
  K.sheet(q, [...ys.map((y) => [lin(q, y) + 0.012, y]), ...ys.slice().reverse().map((y) => [-(lin(q, y) + 0.012), y])], C.teak2);
  // tapered hatch to the forepeak with its black fluke catch (106895)
  const hatch = (g, y0, y1) => [[-0.15 + g, y0 + g], [0.15 - g, y0 + g], [0.19 - g, y1 - g], [-0.19 + g, y1 - g]];
  panel(K, hatch(0, 0.5, 0.735), q - 0.013, q, C.trim); panel(K, hatch(0.018, 0.5, 0.735), q - 0.018, q - 0.012, C.teak);
  turned(K, [0, 0.69, q - 0.018], [[0.014, 0], [0.011, 0.01], [0.016, 0.016], [0.001, 0.022]], M.black, { dir: [0, 0, -1], seg: 8 }); bar(K, -0.032, 0.032, q - 0.034, q - 0.026, 0.683, 0.697, M.black, 0.003);
  const w = 0.33, yb = 0.8;
  K.quad([[-w, yb, WELL], [w, yb, WELL], [w, yb, FORE], [-w, yb, FORE]].map(([t, y, s]) => [Math.sign(t) * Math.min(w, lin(s, y) + 0.01), y, s]), C.liner, { face: [0, -1, 0] });
  K.quad([[-w, yb, WELL], [w, yb, WELL], [w, 1.15, WELL], [-w, 1.15, WELL]], C.liner, { face: [0, 0, 1] });
  bar(K, -w, w, WELL - 0.012, WELL + 0.004, yb - 0.01, yb + 0.03, C.trim, 0.005);
  for (const sd of [-1, 1]) K.quad([[sd * w, yb, WELL], [sd * w, yb, FORE], [sd * w, 1.15, FORE], [sd * w, 1.15, WELL]], C.liner, { face: [sd, 0, 0] });
}

// ------------------------------------------------------------------ head compartment

function head(K, M, C) {
  const a = BULK.main + T, b = BULK.fwd - T, P = -1;
  // port: platform, portable toilet, teak panel and hanging locker
  const yp = 0.0;
  front(K, P, 0.13, a, b, soleY(4.6), yp, C.liner, -1);
  top(K, P, a, b, 0.13, yp, C.liner);
  // portable toilet: waste tank, flush tank, seat and lid, filler cap, pump and latch
  bar(K, -0.55, -0.16, 4.63, 5.07, yp, yp + 0.035, C.mould, 0.012);
  bar(K, -0.535, -0.175, 4.645, 5.055, yp + 0.03, yp + 0.185, C.liner, 0.02); K.box(-0.53, -0.18, 4.65, 5.05, yp + 0.184, yp + 0.194, M.black);
  bar(K, -0.54, -0.17, 4.64, 5.06, yp + 0.193, yp + 0.325, M.ceramic, 0.026);
  const ring = (f, y) => range(0, 18, 1).map((i) => { const q = (i / 18) * 6.2832; return V(-0.315 + 0.135 * f * Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.7, y, 4.85 + 0.17 * f * Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.7); });
  K.grid([ring(1, yp + 0.324), ring(1.02, yp + 0.34), ring(0.97, yp + 0.347), ring(0.97, yp + 0.349), ring(1.0, yp + 0.353), ring(0.95, yp + 0.368), ring(0.5, yp + 0.376), ring(0.01, yp + 0.377)], M.ceramic, { flip: true });
  K.box(-0.185, -0.162, 4.82, 4.88, yp + 0.15, yp + 0.225, M.black); turned(K, [-0.48, yp + 0.325, 4.7], [[0.03, 0], [0.03, 0.016], [0.022, 0.02], [0.001, 0.02]], M.black, { seg: 10 }); turned(K, [-0.48, yp + 0.325, 5.0], [[0.02, 0], [0.02, 0.012], [0.008, 0.014], [0.008, 0.03], [0.022, 0.034], [0.018, 0.046], [0.001, 0.048]], M.ceramic, { seg: 10 });
  // teak panel behind it with a locker door, and an open bin above (91064)
  const ss = range(a, b, 0.1), ypan = 0.78;
  K.band(ss.map((s) => [-0.6, Math.max(yp, rise(s, 0.6, yp)), s]), ss.map((s) => [-0.6, ypan, s]), C.teak, { face: [1, 0, 0] });
  top(K, P, a, b, 0.6, ypan, C.teak); bar(K, -0.612, -0.588, a, b, ypan - 0.012, ypan + 0.075, C.trim, 0.006);
  for (const s of [a + 0.012, b - 0.012]) bar(K, -0.612, -0.588, s - 0.011, s + 0.011, ypan + 0.06, ypan + 0.24, C.trim, 0.005);
  raised(K, M, C, [-0.6, 0.42, 4.66], [0, 1], [1, 0], 0.38, 0.32);
  for (const s of [4.7, 4.83]) turned(K, [-0.68, ypan + 0.001, s], [[0.018, 0], [0.052, 0], [0.052, 0.1], [0.018, 0.1], [0.018, 0.02]], M.linen, { seg: 14 });
  // starboard: vanity with an oval basin
  const yv = 0.62, t = 0.52;
  front(K, 1, t, a, b, soleY(4.6), yv - 0.025, C.teak, -1);
  const poly = [[t - 0.012, a], ...range(a, b, 0.1).map((s) => [lin(s, yv) - 0.003, s]), [t - 0.012, b]];
  const oval = (rt, rs, n = 24) => range(0, n - 1, 1).map((i) => [0.665 + rt * Math.cos((i / n) * 6.2832), 4.84 + rs * Math.sin((i / n) * 6.2832)]);
  K.prism(poly, yv - 0.025, yv, M.counter, { holes: [oval(0.105, 0.15)] });
  const rings = [[0.12, 0.165, 0.004], [0.105, 0.15, 0.004], [0.095, 0.138, -0.05], [0.06, 0.09, -0.1], [0.001, 0.001, -0.105]];
  K.grid(rings.map(([rt, rs, d]) => [...range(0, 24, 1)].map((i) => V(0.665 + rt * Math.cos((i / 24) * 6.2832), yv + d, 4.84 + rs * Math.sin((i / 24) * 6.2832)))), M.steel, { face: [0, 1, 0], flip: false });
  turned(K, [0.665, yv - 0.1, 4.84], [[0.02, 0], [0.018, 0.003], [0.001, 0.003]], M.black, { seg: 10 });
  // white pump tap, spindle rail along the hull side, and the raised-panel door below (97344)
  turned(K, [0.81, yv, 4.84], [[0.026, 0], [0.026, 0.01], [0.014, 0.016], [0.014, 0.075], [0.02, 0.08], [0.018, 0.1], [0.001, 0.106]], M.ceramic, { seg: 12 }); sweep(K, [[0.81, yv + 0.07, 4.84], [0.77, yv + 0.09, 4.84], [0.725, yv + 0.075, 4.84]], 0.008, M.ceramic, { seg: 8, caps: true });
  pinrail(K, C, 1, a, b, (s) => lin(s, yv) - 0.03, yv); bar(K, t - 0.02, t - 0.006, a, b, yv - 0.03, yv + 0.004, M.counter, 0.005);
  raised(K, M, C, [0.52, 0.1, 4.65], [0, 1], [-1, 0], 0.4, 0.44);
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
  seat(K, C, [...part(1, a + 0.01, cut), [0.15, cut], [0.185, 5.57], [0.352, a + 0.01]], c0, c1);
  seat(K, C, [...part(-1, a + 0.01, cut), [-0.2, cut], [-0.2, a + 0.01]], c0, c1);
  seat(K, C, [...part(1, cut + 0.006, z - 0.01), ...part(-1, cut + 0.006, z - 0.01).reverse()], c0, c1);
  // walls of the standing well
  for (let i = 0; i < well.length - 1; i++) {
    const p = well[i], q = well[i + 1], n = 4, A = [], B = [];
    for (let k = 0; k <= n; k++) { const t = mix(p[0], q[0], k / n), s = mix(p[1], q[1], k / n); A.push([t, rise(s, Math.abs(t), soleY(s) - 0.006), s]); B.push([t, F, s]); }
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], c = [0.03, 5.35];
    K.band(A, B, C.liner, { face: [c[0] - m[0], 0, -(c[1] - m[1])] });
  }
  const trim = well.map(([t, s]) => [t + (t > 0 ? 0.004 : -0.004), s]);
  K.wall(trim, F - 0.022, F + 0.03, 0.016, C.trim);
  decal(K, C, 'grille', [[-0.15, 0.06, 5.6065], [0.1, 0.06, 5.6065], [0.1, 0.17, 5.6065], [-0.15, 0.17, 5.6065]], [0, 0, 1]);      // vent of the locker under the berth
  // shelf along each side
  for (const sd of [-1, 1]) {
    const y = 0.74, r = range(a, 6.45, 0.18), d = pl([[a, 0.13], [6.45, 0.09]]);
    const L = (f, dy) => r.map((s) => [sd * (lin(s, y) + f(s)), y + dy, s]);
    K.band(L((s) => -d(s), 0), L(() => 0.01, 0), C.teak, { face: [0, 1, 0] });
    K.band(L((s) => -d(s), -0.02), L(() => 0.01, -0.02), C.teak, { face: [0, -1, 0] });
    K.band(L((s) => -d(s), -0.02), L((s) => -d(s), 0.045), C.teak2);
    cross(K, sd, 6.45, lin(6.45, y) - 0.09, y - 0.02, y + 0.045, C.teak, 1);
    // teak batten over the hull-deck joint (106895)
    const bs = range(a + 0.01, 6.48, 0.22), p = (d, dy) => bs.map((s) => [sd * (lin(s, deckUnder(s)) + d), deckUnder(s) + dy, s]);
    K.band(p(-0.014, -0.045), p(-0.014, -0.004), C.teak, { face: [-sd, 0, 0] }); K.band(p(-0.014, -0.045), p(0.02, -0.045), C.teak, { face: [0, -1, 0] });
    studs(K, bs.slice(1, -1).map((s) => [sd * (lin(s, deckUnder(s)) - 0.014), deckUnder(s) - 0.025, s]), [-sd, 0, 0], 0.005, 0.0015, M.steel);
  }
}

// ------------------------------------------------------------------ small things

function details(K, M, C) {
  // dome lights on the bulkheads and deckhead
  for (const [t, s] of [[-0.3, 4.3], [0.3, 4.85], [0, 5.28]]) { const y = roofIn(s, t); turned(K, [t, y + 0.002, s], [[0.056, 0], [0.056, 0.006], [0.044, 0.016]], M.steel, { dir: [0, -1, 0], seg: 18 }); turned(K, [t, y - 0.012, s], [[0.044, 0], [0.04, 0.012], [0.026, 0.02], [0.001, 0.023]], M.lamp, { dir: [0, -1, 0], seg: 18 }); }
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
  // screws along the batten, and a white lamp tucked under it each side (113948)
  for (const sd of [-1, 1]) {
    studs(K, range(2.3, 4.5, 0.275).map((s) => [sd * (lin(s, deckUnder(s)) - 0.014), deckUnder(s) - 0.025, s]), [-sd, 0, 0], 0.005, 0.0015, M.steel);
    const s = 3.75, y = deckUnder(s) - 0.05, t = sd * (lin(s, y) - 0.012); bar(K, t, t - sd * 0.035, s - 0.11, s + 0.11, y - 0.06, y, M.ceramic, 0.008); bar(K, t - sd * 0.03, t - sd * 0.042, s - 0.085, s + 0.085, y - 0.052, y - 0.012, M.lamp, 0.006);
  }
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
  turned(K, [0.468, 0.2, 4.625], [[0.03, 0], [0.04, 0.008], [0.04, 0.29], [0.034, 0.315], [0.017, 0.335], [0.014, 0.345], [0.014, 0.372]], M.ceramic, { seg: 16 });
  K.box(0.425, 0.49, 4.612, 4.638, 0.57, 0.584, M.black); K.box(0.425, 0.495, 4.614, 4.636, 0.59, 0.602, M.black); K.box(0.425, 0.512, 4.61, 4.64, 0.36, 0.378, M.black);
  turned(K, [0.468, 0.578, 4.606], [[0.013, 0], [0.013, 0.008], [0.001, 0.009]], M.steel, { dir: [0, 0, -1], seg: 10 });
  decal(K, C, 'label', [[0.4275, 0.28, 4.645], [0.4275, 0.28, 4.605], [0.4275, 0.34, 4.605], [0.4275, 0.34, 4.645]], [-1, 0, 0]);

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

  // books on the starboard shelf, and a rolled chart beside them
  let sb = 3.0;
  for (const [w2, hb2, c] of [[0.03, 0.17, 'c12'], [0.022, 0.19, 'c13'], [0.035, 0.16, 'c10'], [0.02, 0.18, 'c9'], [0.03, 0.175, 'c11'], [0.026, 0.165, 'c14'], [0.04, 0.185, 'c3'], [0.018, 0.17, 'c15']]) {
    swatch(C, bar(K, 0.925, 1.04, sb, sb + w2, 0.6, 0.6 + hb2, C.sheet, 0.003), c); swatch(C, K.quad([[0.9245, 0.6 + hb2 * 0.72, sb + 0.004], [0.9245, 0.6 + hb2 * 0.72, sb + w2 - 0.004], [0.9245, 0.6 + hb2 * 0.86, sb + w2 - 0.004], [0.9245, 0.6 + hb2 * 0.86, sb + 0.004]], C.sheet, { face: [-1, 0, 0] }), 'c2'); sb += w2 + 0.002;
  }
  sweep(K, [[0.965, 0.622, 3.45], [0.955, 0.622, 3.95]], 0.021, M.linen, { seg: 10, caps: true });
}
