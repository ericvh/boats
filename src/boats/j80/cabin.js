// J/80 cuddy cabin: a racer's sail locker more than a saloon. Sitting headroom only, two
// settee berths, a V-berth forward, the keel-stepped mast and its compression post, and the
// bulkhead of the sealed bow buoyancy compartment. Inside surfaces face inward.

import { hb, lin, sheer, keelLine, roofY, trunkHalf, deckY, Y, S } from './lines.js';
import { range, V } from './hull.js';

export function buildCabin(K, M, C) {
  const walk = { walk: true }, up = { face: [0, 1, 0] };
  const aft = S.cockpitFwd - 0.85, fwd = S.bulk;            // the settees run aft under the cockpit benches as quarter berths
  const top = (s) => sheer(s) - 0.03, low = (s) => Math.max(Y.sole, keelLine(s) + 0.04);

  // hull liner from the sole up to the deck
  const ls = range(aft, fwd, 0.15);
  for (const sd of [-1, 1]) K.grid(ls.map((s) => range(0, 1, 0.125).map((q) => { const y = low(s) + (top(s) - low(s)) * q; return V(sd * lin(s, y), y, s); })), M.liner2);
  // deckhead under the side decks and the foredeck, and under the cabin top
  const ds = range(S.cockpitFwd, S.trunkFwd, 0.15);
  for (const sd of [-1, 1]) K.band(ds.map((s) => [sd * trunkHalf(s), top(s), s]), ds.map((s) => [sd * lin(s, top(s)), top(s), s]), M.liner2);
  K.grid(range(S.trunkFwd, fwd, 0.15).map((s) => range(-1, 1, 0.25).map((q) => V(q * lin(s, top(s)), deckY(s, q * lin(s, top(s))) - 0.03, s))), M.liner2);
  K.grid(range(S.hatch, S.trunkFwd, 0.15).map((s) => range(-1, 1, 0.125).map((q) => V(q * trunkHalf(s), roofY(s, q * trunkHalf(s)) - 0.035, s))), M.liner2);
  for (const sd of [-1, 1]) K.grid(range(S.cockpitFwd, S.hatch, 0.15).map((s) => range(0, 1, 0.25).map((q) => { const t = sd * (0.3 + (trunkHalf(s) - 0.3) * q); return V(t, roofY(s, t) - 0.035, s); })), M.liner2);
  // inside of the trunk sides
  for (const sd of [-1, 1]) K.band(ds.map((s) => [sd * (trunkHalf(s) - 0.02), top(s), s]), ds.map((s) => [sd * (trunkHalf(s) - 0.02), roofY(s, trunkHalf(s)) - 0.035, s]), M.liner2);
  // under the quarter-berth part: the underside of the cockpit benches and sole
  for (const sd of [-1, 1]) K.quad([[sd * 0.5, Y.bench - 0.03, aft], [sd * lin(aft, Y.bench), Y.bench - 0.03, aft], [sd * lin(S.cockpitFwd, Y.bench), Y.bench - 0.03, S.cockpitFwd], [sd * 0.5, Y.bench - 0.03, S.cockpitFwd]], M.liner2, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) K.quad([[sd * 0.5, Y.cockpit - 0.04, aft], [sd * 0.5, Y.cockpit - 0.04, S.cockpitFwd], [sd * 0.5, Y.bench - 0.03, S.cockpitFwd], [sd * 0.5, Y.bench - 0.03, aft]], M.liner2, { face: [-sd, 0, 0] });

  // sole: a narrow walkway over the keel sump
  const ss = range(S.cockpitFwd - 0.1, 5.85, 0.15), sw = (s) => Math.min(0.32, lin(s, Y.sole) - 0.02);
  K.band(ss.map((s) => [-sw(s), Y.sole, s]), ss.map((s) => [sw(s), Y.sole, s]), C.ply, { ...walk, ...up });
  // aft bulkhead, under the cockpit sole, and the companionway step
  const section = (s, y0, y1) => { const R = range(y0, y1, 0.06).map((y) => [lin(s, y), y]); return [...R, ...R.slice().reverse().map(([t, y]) => [-t, y])]; };
  K.sheet(aft, section(aft, low(aft), Y.bench - 0.03), M.liner2);
  K.box(-0.25, 0.25, S.cockpitFwd - 0.08, S.cockpitFwd + 0.12, Y.sole, 0.12, C.ply, walk);

  // settee berths each side, running aft as quarter berths
  for (const sd of [-1, 1]) {
    const bs = range(aft + 0.02, 5.85, 0.25), w = (s) => Math.max(0.36, lin(s, Y.berth) - 0.01);
    K.prism([...bs.map((s) => [sd * 0.34, s]), ...bs.slice().reverse().map((s) => [sd * w(s), s])], Y.sole, Y.berth, M.liner, walk);
    K.prism([...bs.map((s) => [sd * 0.36, s]), ...bs.slice().reverse().map((s) => [sd * (w(s) - 0.02), s])], Y.berth, Y.cushion, C.cushion, walk);
    // racing gear stowed on the berths: sail bags
    K.rbox(sd * 0.42, sd * 0.78, 4.4, 5.3, Y.cushion, Y.cushion + 0.28, sd < 0 ? C.bagRed : C.bagBlue, 0.12);
  }
  // V-berth: the hull's own outline at berth height
  const vs = range(5.85, fwd - 0.02, 0.15), vw = (s) => Math.max(0.05, lin(s, Y.berth + 0.05) - 0.02);
  K.prism([...vs.map((s) => [vw(s), s]), ...vs.slice().reverse().map((s) => [-vw(s), s])], low(6.2), Y.berth + 0.05, M.liner, walk);
  K.prism([...vs.map((s) => [vw(s) - 0.02, s]), ...vs.slice().reverse().map((s) => [-vw(s) + 0.02, s])], Y.berth + 0.05, Y.cushion + 0.05, C.cushion, walk);
  K.quad([[-sw(5.85), Y.sole, 5.85], [sw(5.85), Y.sole, 5.85], [sw(5.85), Y.berth + 0.05, 5.85], [-sw(5.85), Y.berth + 0.05, 5.85]], M.liner, { face: [0, 0, 1] });
  // forward bulkhead: the sealed bow buoyancy compartment lies beyond it, with an inspection port
  K.sheet(fwd, section(fwd, low(fwd), top(fwd)), M.liner2);
  K.rod([0, 0.6, fwd - 0.005], [0, 0.6, fwd - 0.02], 0.09, M.black, { seg: 18 });

  // keel-stepped mast through the cabin top, on the keel
  K.rod([0, Y.sole, S.mast], [0, roofY(S.mast, 0), S.mast], 0.055, M.alu, { seg: 12 });
  // keel bolts and the sump
  for (const s of [4.3, 4.6]) for (const sd of [-1, 1]) K.rod([sd * 0.07, Y.sole, s], [sd * 0.07, Y.sole + 0.03, s], 0.018, M.steel, { seg: 6 });
  // a small dome light
  K.rod([0.3, roofY(4.6, 0.3) - 0.035, 4.6], [0.3, roofY(4.6, 0.3) - 0.05, 4.6], 0.04, M.lamp, { seg: 14 });
}

/** Waterplane just inside the hull: the cabin sole is below the waterline. */
export function dryOutline() {
  const ss = range(0.35, 7.0, 0.3), half = ss.map((s) => [Math.max(0.01, hb(s, 0) - 0.02), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}
