// Down below: companionway steps, saloon with settees and a table, galley and chart table,
// forward bulkhead and V-berth. Inside surfaces face inward; the hull liner and the deckhead
// hide the outside skin, which would otherwise show its back faces as holes to the sea.

import { hb, lin, sheer, keelLine, roofY, trunkHalf, Y, S } from './lines.js';
import { range, V } from './hull.js';

export function buildCabin(K, M) {
  const walk = { walk: true }, up = { face: [0, 1, 0] };
  const aft = S.cockpitFwd + 0.02, fwd = S.trunkFwd - 0.02, bow = 8.45;

  // hull liner, from the sole (or the berth) up to the deck
  const ls = range(aft, bow, 0.15), low = (s) => Math.max(Y.sole, keelLine(s) + 0.05), top = (s) => sheer(s) - 0.03;
  for (const sd of [-1, 1]) K.grid(ls.map((s) => range(0, 1, 0.125).map((f) => { const y = low(s) + (top(s) - low(s)) * f; return V(sd * lin(s, y), y, s); })), M.liner2);
  // deckhead under the side decks and the foredeck
  for (const sd of [-1, 1]) K.band(range(aft, fwd, 0.2).map((s) => [sd * trunkHalf(s), top(s), s]), range(aft, fwd, 0.2).map((s) => [sd * lin(s, top(s)), top(s), s]), M.liner2);
  K.grid(range(fwd, bow, 0.15).map((s) => range(-1, 1, 0.25).map((q) => V(q * lin(s, top(s)), top(s), s))), M.liner2);
  // and under the cabin top
  K.grid(range(S.hatch, fwd, 0.2).map((s) => range(-1, 1, 0.125).map((q) => V(q * trunkHalf(s), roofY(s, q * trunkHalf(s)) - 0.04, s))), M.liner2);

  // sole, the full width of the hull at that height
  const soleS = range(aft, fwd, 0.2);
  K.band(soleS.map((s) => [-lin(s, Y.sole), Y.sole, s]), soleS.map((s) => [lin(s, Y.sole), Y.sole, s]), M.sole, { ...walk, ...up });

  // bulkheads: aft (under the cockpit) and forward, with a doorway
  const section = (s, y0, y1) => { const R = range(y0, y1, 0.08).map((y) => [lin(s, y), y]); return [...R, ...R.slice().reverse().map(([t, y]) => [-t, y])]; };
  K.sheet(aft, section(aft, Y.sole, Y.cockpit), M.oak2);
  const h = trunkHalf(fwd), R = range(Y.sole, top(fwd), 0.08).map((y) => [lin(fwd, y), y]);
  const outline = [...R, [h, top(fwd)], ...range(-1, 1, 0.125).reverse().map((q) => [q * h, roofY(fwd, q * h) - 0.03]), [-h, top(fwd)], ...R.slice().reverse().map(([t, y]) => [-t, y])];
  K.sheet(fwd, outline, M.oak2, { holes: [[[-0.27, Y.sole + 0.05], [0.27, Y.sole + 0.05], [0.27, 1.45], [-0.27, 1.45]]] });

  // companionway steps
  K.box(-0.3, 0.3, aft, aft + 0.2, Y.sole, 0.28, M.oak, walk);
  K.box(-0.3, 0.3, aft + 0.2, aft + 0.4, Y.sole, 0.06, M.oak, walk);

  // galley to port, chart table to starboard
  K.box(-1.1, -0.42, 3.35, 4.0, Y.sole, 0.72, M.oak); K.box(-1.12, -0.4, 3.33, 4.02, 0.72, 0.76, M.counter);
  K.box(-0.95, -0.6, 3.5, 3.85, 0.73, 0.761, M.steel);                       // sink
  K.box(0.42, 1.1, 3.35, 4.0, Y.sole, 0.7, M.oak); K.box(0.4, 1.12, 3.33, 4.02, 0.7, 0.74, M.oak);
  K.quad([[0.75, 0.9, 3.36], [1.05, 0.9, 3.36], [1.05, 1.1, 3.36], [0.75, 1.1, 3.36]], M.black, { screen: 'chart', face: [0, 0, 1] });    // a display over the chart table, facing aft

  // settees, their backs, and the table between them
  for (const sd of [-1, 1]) {
    K.box(sd * 0.42, sd * 1.1, 4.0, 5.9, Y.sole, 0.18, M.oak, walk);
    K.rbox(sd * 0.42, sd * 1.1, 4.02, 5.88, 0.18, 0.3, M.fabric, 0.04, walk);
    K.rbox(sd * 1.1, sd * 1.25, 4.02, 5.88, 0.3, 0.7, M.fabric, 0.04);
  }
  K.box(-0.25, 0.25, 4.4, 5.4, 0.68, 0.71, M.oak); K.rod([0, Y.sole, 4.9], [0, 0.68, 4.9], 0.04, M.steel);

  // V-berth: the hull's own outline at sole height, so its corners stay inside the skin
  const vs = range(fwd + 0.02, 7.6, 0.2), w = (s) => Math.max(0.05, hb(s, Y.sole) - 0.05);
  K.prism([...vs.map((s) => [w(s), s]), ...vs.slice().reverse().map((s) => [-w(s), s])], Y.sole, Y.berth - 0.1, M.oak, walk);
  K.prism([...vs.map((s) => [w(s) - 0.02, s]), ...vs.slice().reverse().map((s) => [-w(s) + 0.02, s])], Y.berth - 0.1, Y.berth, M.fabric, walk);

  // a lamp in the deckhead
  K.box(-0.08, 0.08, 4.85, 4.95, Y.roofCrown - 0.07, Y.roofCrown - 0.05, M.lamp);
}

/** Waterplane just inside the hull, for the sea mask: the cabin sole lies below the waterline. */
export function dryOutline() {
  const ss = range(0.6, 8.2, 0.3), half = ss.map((s) => [Math.max(0.01, hb(s, 0) - 0.02), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}
