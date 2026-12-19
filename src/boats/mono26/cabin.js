// Monohull 26, sport cuddy cabin: a racer's sail locker more than a saloon. Sitting headroom only. Two settee
// berths running aft under the cockpit as quarter berths, the main bulkhead with its doorway, a
// V-berth forward of it around a narrow sole well, the keel-stepped mast, and the bulkhead of the
// sealed bow buoyancy compartment (Monohull 26, sport class building specification). Inside surfaces face inward.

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

  // sole: a narrow walkway over the keel sump, removable panels; aft of the companionway step it runs on
  // under the cockpit as stowage (pub: room for the outboard or a cooler)
  const ss = range(S.cockpitFwd - 0.1, 5.85, 0.15), sw = (s) => Math.min(0.32, lin(s, Y.sole) - 0.02);
  K.band(ss.map((s) => [-sw(s), Y.sole, s]), ss.map((s) => [sw(s), Y.sole, s]), C.ply, { ...walk, ...up });
  K.quad([[-0.32, Y.sole, aft + 0.01], [0.32, Y.sole, aft + 0.01], [0.32, Y.sole, S.cockpitFwd - 0.1], [-0.32, Y.sole, S.cockpitFwd - 0.1]], C.ply, up);
  for (const s of [4.3, 5.0]) K.box(-sw(s), sw(s), s - 0.003, s + 0.003, Y.sole, Y.sole + 0.0015, C.trim);
  // aft bulkhead under the cockpit (with an inspection port), and the companionway step
  const section = (s, y0, y1) => { const R = range(y0, y1, 0.06).map((y) => [lin(s, y), y]); return [...R, ...R.slice().reverse().map(([t, y]) => [-t, y])]; };
  K.sheet(aft, section(aft, low(aft), Y.bench - 0.03), M.liner2);
  K.rod([0, 0.12, aft], [0, 0.12, aft + 0.012], 0.08, M.black, { seg: 18 });
  K.box(-0.25, 0.25, S.cockpitFwd - 0.08, S.cockpitFwd + 0.12, Y.sole, 0.12, C.ply, walk);
  // GRP compression post under the cockpit sole, the battery box beside it, the drop board stowed on a berth
  K.rod([0, Y.sole, 3.25], [0, Y.cockpit - 0.04, 3.25], 0.045, M.liner, { seg: 12 });
  K.rbox(-0.31, -0.09, 3.0, 3.28, Y.sole, Y.sole + 0.2, M.black, 0.015);
  K.box(-0.315, -0.085, 3.12, 3.16, Y.sole, Y.sole + 0.205, C.trim);
  K.box(0.42, 0.9, 3.05, 3.42, Y.cushion, Y.cushion + 0.012, M.darkGlass);

  // settee berths each side, running aft under the cockpit benches as quarter berths, to the main bulkhead.
  // Top, front and ends only: below the berth the hull closes the space (nothing pokes through the skin).
  const MB = 4.97;
  const end = (sd, s, t0, y1) => { const R = range(low(s), y1, (y1 - low(s)) / 4).map((y) => [sd * Math.max(t0, lin(s, y)), y]); K.sheet(s, [[sd * t0, low(s)], ...R, [sd * t0, y1]], M.liner2); };
  for (const sd of [-1, 1]) {
    const bs = range(aft + 0.02, MB - 0.03, 0.2), w = (s) => Math.max(0.36, lin(s, Y.berth) - 0.01);
    K.band(bs.map((s) => [sd * 0.34, Y.berth, s]), bs.map((s) => [sd * w(s), Y.berth, s]), M.liner, { ...walk, ...up });
    K.band(bs.map((s) => [sd * 0.34, Y.sole, s]), bs.map((s) => [sd * 0.34, Y.berth, s]), M.liner, { face: [-sd, 0, 0] });
    end(sd, bs[bs.length - 1], 0.34, Y.berth);
    K.prism([...bs.map((s) => [sd * 0.36, s]), ...bs.slice().reverse().map((s) => [sd * (w(s) - 0.02), s])], Y.berth, Y.cushion, C.cushion, walk);
    // an access panel in each berth front
    const ft = sd * 0.337;
    for (const [s0, s1, y0, y1] of [[4.1, 4.7, -0.11, -0.1], [4.1, 4.7, 0.13, 0.14], [4.1, 4.11, -0.11, 0.14], [4.69, 4.7, -0.11, 0.14]]) K.box(ft, ft - sd * 0.004, s0, s1, y0, y1, C.trim);
    K.rod([ft, 0.1, 4.4], [ft - sd * 0.004, 0.1, 4.4], 0.016, M.black, { seg: 10 });
    // racing gear stowed on the berths: sail bags
    K.rbox(sd * 0.42, sd * 0.78, 4.0, 4.85, Y.cushion, Y.cushion + 0.28, sd < 0 ? C.bagRed : C.bagBlue, 0.12);
  }

  // main bulkhead (pub: the structural heart of the boat: it takes the shroud chainplates and the mast
  // bearing beam), with a wide arched doorway through to the V-berth
  const top0 = top(MB), th = trunkHalf(MB) - 0.02, dw = 0.36, dTop = 0.78;
  const hullSide = (sd) => range(Y.sole, top0, (top0 - Y.sole) / 8).map((y) => [sd * lin(MB, y), y]);
  const archB = range(-1, 1, 0.125).map((q) => [q * th, roofY(MB, q * th) - 0.035]);
  const door = range(0, Math.PI, Math.PI / 10).map((a) => [dw * Math.cos(a), dTop + 0.16 * Math.sin(a)]);
  K.sheet(MB, [[dw, Y.sole], ...door, [-dw, Y.sole], ...hullSide(-1), [-th, top0], ...archB, [th, top0], ...hullSide(1).reverse()], M.liner2);
  K.pipe([[dw, Y.sole, MB], ...door.map(([t, y]) => [t, y, MB]), [-dw, Y.sole, MB]], 0.014, M.liner, { seg: 8 });
  for (const sd of [-1, 1]) K.box(sd * (lin(MB, 0.6) - 0.1), sd * (lin(MB, 0.6) - 0.06), MB - 0.015, MB + 0.015, 0.42, top0, M.steel);   // chainplates
  K.box(-0.5, 0.5, MB - 0.045, MB - 0.004, roofY(MB, 0.5) - 0.095, roofY(MB, 0.5) - 0.035, M.alu);                     // mast bearing beam
  // electrical panel and a reading light on its after face
  K.quad([[0.55, 0.5, MB - 0.004], [0.76, 0.5, MB - 0.004], [0.76, 0.65, MB - 0.004], [0.55, 0.65, MB - 0.004]], M.black, { face: [0, 0, 1] });
  for (let i = 0; i < 4; i++) K.box(0.58 + i * 0.045, 0.6 + i * 0.045, MB - 0.012, MB - 0.004, 0.56, 0.6, M.alu);
  K.rod([-0.62, 0.72, MB - 0.004], [-0.62, 0.72, MB - 0.04], 0.022, M.alu, { seg: 10 });
  K.rod([-0.62, 0.72, MB - 0.04], [-0.62, 0.7, MB - 0.07], 0.024, M.lamp, { seg: 10, r2: 0.016 });

  // V-berth: wings either side of the sole well from the main bulkhead forward, then the full platform
  // to the forepeak bulkhead; cushions in two halves. Its top is level.
  const vy = Y.berth + 0.05, vs0 = range(MB + 0.02, 5.85, 0.17), vs1 = range(5.85, fwd - 0.02, 0.18);
  const ti = (s) => sw(s) + 0.01, to = (s) => Math.max(0.05, lin(s, vy) - 0.02);
  for (const sd of [-1, 1]) {
    K.band(vs0.map((s) => [sd * ti(s), vy, s]), vs0.map((s) => [sd * to(s), vy, s]), M.liner, { ...walk, ...up });
    K.band(vs1.map((s) => [0, vy, s]), vs1.map((s) => [sd * to(s), vy, s]), M.liner, { ...walk, ...up });
    K.band(vs0.map((s) => [sd * ti(s), Y.sole, s]), vs0.map((s) => [sd * ti(s), vy, s]), M.liner, { face: [-sd, 0, 0] });
    end(sd, vs0[0], ti(vs0[0]), vy);
    const c0 = vs0.map((s) => [sd * (ti(s) + 0.01), s]), c1 = vs1.slice(1).map((s) => [sd * 0.004, s]);
    const out = [...vs0, ...vs1.slice(1)].reverse().map((s) => [sd * (lin(s, vy + 0.05) - 0.04), s]);
    K.prism([...c0, [sd * 0.004, 5.86], ...c1, ...out], vy, Y.cushion + 0.05, C.cushion, walk);
  }
  K.quad([[-ti(5.85), Y.sole, 5.85], [ti(5.85), Y.sole, 5.85], [ti(5.85), vy, 5.85], [-ti(5.85), vy, 5.85]], M.liner, { face: [0, 0, 1] });
  // forward bulkhead: the sealed bow buoyancy compartment lies beyond it, with an inspection port
  K.sheet(fwd, section(fwd, low(fwd), top(fwd)), M.liner2);
  K.rod([0, 0.52, fwd - 0.005], [0, 0.52, fwd - 0.02], 0.09, M.black, { seg: 18 });

  // keel-stepped mast through the cabin top, on its step on the keel; keel bolts and the lifting bar
  K.rod([0, Y.sole, S.mast], [0, roofY(S.mast, 0), S.mast], 0.055, M.alu, { seg: 12 });
  K.box(-0.075, 0.075, S.mast - 0.09, S.mast + 0.09, Y.sole, Y.sole + 0.05, M.alu);
  for (const s of [4.3, 4.6]) for (const sd of [-1, 1]) K.rod([sd * 0.07, Y.sole, s], [sd * 0.07, Y.sole + 0.03, s], 0.018, M.steel, { seg: 6 });
  K.pipe([[-0.07, Y.sole + 0.03, 4.3], [-0.07, Y.sole + 0.1, 4.3], [0.07, Y.sole + 0.1, 4.3], [0.07, Y.sole + 0.03, 4.3]], 0.012, M.steel, { seg: 8 });
  // a small dome light
  K.rod([0.3, roofY(4.6, 0.3) - 0.035, 4.6], [0.3, roofY(4.6, 0.3) - 0.05, 4.6], 0.04, M.lamp, { seg: 14 });
}

/** Waterplane just inside the hull: the cabin sole is below the waterline. */
export function dryOutline() {
  const ss = range(0.35, 7.0, 0.3), half = ss.map((s) => [Math.max(0.01, hb(s, 0) - 0.02), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}
