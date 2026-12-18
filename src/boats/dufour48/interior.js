// Down below, three-cabin owner's version: aft cabins under the cockpit, second head to starboard,
// longitudinal galley to port, saloon with the table to starboard, owner's suite forward with its
// shower and WC either side of the way in. Every room has its own floor, liner and deckhead.

import { V, range, uniq } from './shape.js';

export function buildInterior(K, M, C, H) {
  const { L, S, Y, hb, lin, sheer, keelLine, deckY, trunkHalf, roofY, ROOF } = H;
  const walk = { walk: true }, up = { face: [0, 1, 0] }, down = { face: [0, -1, 0] };
  const ta = S.trunkAft, CP = L.COCKPIT, w0 = S.windscreen[0];
  const A0 = S.aftCabin[0], A1 = S.aftCabin[1], CW = S.cabinWall, FB = S.fwdBulk, MB = S.mainBulk, I = L.IN, door = Y.sole + 1.9;

  /** Underside of whatever is overhead at (s, t). */
  const ceil = (s, t) => {
    const u = Math.abs(t);
    if (s < ta) return u < CP.seatIn ? Y.cockpit - 0.07 : Y.seat - 0.08;
    if (s <= S.trunkFwd && u < trunkHalf(s) - 0.03) return roofY(s, u) - ROOF;
    return deckY(s, u) - 0.05;
  };
  const sideTop = (s) => sheer(s) - 0.05;

  // ---------------------------------------------------------------- hull liner and deckheads
  const ls = range(A0, FB, 0.2), low = (s) => Math.max(Y.sole - 0.02, keelLine(s) + 0.05);
  for (const sd of [-1, 1]) K.grid(ls.map((s) => range(0, 1, 0.1).map((f) => { const y = low(s) + (sideTop(s) + 0.01 - low(s)) * f; return V(sd * lin(s, y), y, s); })), M.liner2);
  // aft cabins: under the cockpit sole, then the benches and side decks (with the step between them)
  for (const sd of [-1, 1]) {
    K.quad([[sd * CW, Y.cockpit - 0.07, A0], [sd * CP.seatIn, Y.cockpit - 0.07, A0], [sd * CP.seatIn, Y.cockpit - 0.07, ta], [sd * CW, Y.cockpit - 0.07, ta]], M.liner, down);
    const ss = range(A0, ta, 0.25);
    K.band(ss.map((s) => [sd * CP.seatIn, Y.seat - 0.08, s]), ss.map((s) => [sd * lin(s, Y.seat), Y.seat - 0.08, s]), M.liner, down);
    K.quad([[sd * CP.seatIn, Y.cockpit - 0.07, A0], [sd * CP.seatIn, Y.cockpit - 0.07, ta], [sd * CP.seatIn, Y.seat - 0.08, ta], [sd * CP.seatIn, Y.seat - 0.08, A0]], M.liner, { face: [sd, 0, 0] });
  }
  // under the side decks, the cabin top, and the foredeck
  const ds = range(ta, S.trunkFwd, 0.2);
  for (const sd of [-1, 1]) {
    K.band(ds.map((s) => [sd * (trunkHalf(s) - 0.03), sideTop(s), s]), ds.map((s) => [sd * lin(s, sideTop(s)), sideTop(s), s]), M.liner, down);
    // inside of the trunk sides, dark where the windows are
    K.band(ds.map((s) => [sd * (trunkHalf(s) - 0.03), sideTop(s), s]), ds.map((s) => [sd * (trunkHalf(s) - 0.03), Math.max(sideTop(s), roofY(s, trunkHalf(s)) - ROOF), s]), M.liner, { face: [-sd, 0, 0] });
    const [a, b] = L.TRUNK_WINDOW, ws = range(a, b, 0.2);
    K.band(ws.map((s) => [sd * (trunkHalf(s) - 0.035), deckY(s, trunkHalf(s)) + 0.1, s]), ws.map((s) => [sd * (trunkHalf(s) - 0.035), roofY(s, trunkHalf(s)) - 0.06, s]), M.darkGlass, { face: [-sd, 0, 0] });
  }
  const HW = 0.42, cols = (a, b, n = 4) => range(0, 1, 1 / n).map((q) => a + (b - a) * q);
  for (const sd of [-1, 1]) K.grid(range(ta, S.hatch, 0.2).map((s) => cols(HW, trunkHalf(s) - 0.03).map((t) => V(sd * t, roofY(s, t) - ROOF, s))), M.liner, down);
  K.grid(range(S.hatch, S.trunkFwd, 0.2).map((s) => range(-1, 1, 0.1).map((q) => { const t = q * (trunkHalf(s) - 0.03); return V(t, roofY(s, t) - ROOF, s); })), M.liner, down);
  K.grid(range(S.trunkFwd, FB, 0.2).map((s) => range(-1, 1, 0.125).map((q) => { const t = q * lin(s, sideTop(s)); return V(t, deckY(s, t) - 0.05, s); })), M.liner, down);

  // ---------------------------------------------------------------- bulkheads, shaped to the hull and the deckhead
  /** Outline at s from |t| = u0 outwards on side sd, floor y0 up to the deckhead, as [t, y]. */
  const part = (s, sd, u0, y0) => {
    const hull = range(y0, sideTop(s), 0.08).map((y) => [sd * (lin(s, y) + 0.005), y]);
    const us = uniq([...cols(u0, lin(s, sideTop(s)), 8), CP.seatIn - 0.001, CP.seatIn + 0.001, trunkHalf(s) - 0.031, trunkHalf(s) - 0.029].filter((u) => u >= u0 && u <= lin(s, sideTop(s))));
    const top = us.reverse().map((u) => [sd * u, ceil(s, sd * u)]);
    return [[sd * u0, y0], ...hull, ...top];
  };
  const sheet = (s, pts, o) => K.sheet(s, pts, C.oak, o);
  // aft wall of the aft cabins, their forward walls, the forward wall of the second head
  for (const sd of [-1, 1]) { sheet(A0, part(A0, sd, CW, Y.aftSole)); sheet(A1, part(A1, sd, CW, Y.sole)); }
  sheet(S.head2[1], part(S.head2[1], 1, CW, Y.sole));
  // main bulkhead, with its doorway
  const mbOutline = (s, y0) => { const R = part(s, 1, 0, y0), Lp = part(s, -1, 0, y0); return [...R.slice(1), ...Lp.slice(1).reverse()]; };
  sheet(MB, mbOutline(MB, Y.sole), { holes: [[[-0.33, Y.sole + 0.02], [0.33, Y.sole + 0.02], [0.33, door], [-0.33, door]]] });
  sheet(FB, mbOutline(FB, Y.fwdSole));
  // inboard walls of the aft cabins: low under the cockpit, full height under the trunk, with a doorway
  for (const sd of [-1, 1]) {
    K.box(sd * (CW - 0.015), sd * (CW + 0.015), A0, ta, Y.aftSole, Y.cockpit - 0.07, C.oak);
    const top = (s) => roofY(s, CW) - ROOF;
    K.box(sd * (CW - 0.015), sd * (CW + 0.015), ta, ta + 0.4, Y.sole, top(ta + 0.2), C.oak);
    K.box(sd * (CW - 0.015), sd * (CW + 0.015), ta + 1.05, A1, Y.sole, top(A1), C.oak);
    K.box(sd * (CW - 0.015), sd * (CW + 0.015), ta + 0.4, ta + 1.05, door, top(ta + 0.7), C.oak);
    K.quad([[sd * CW, Y.sole, ta + 0.4], [sd * CW, Y.sole, ta + 1.05], [sd * CW, Y.aftSole, ta + 1.05], [sd * CW, Y.aftSole, ta + 0.4]], C.oak);
  }
  // second head: inboard wall with its doorway
  {
    const [a, b] = S.head2, top = (s) => roofY(s, CW) - ROOF;
    K.box(CW - 0.015, CW + 0.015, a, a + 0.45, Y.sole, top(a), C.oak);
    K.box(CW - 0.015, CW + 0.015, a + 1.05, b, Y.sole, top(b), C.oak);
    K.box(CW - 0.015, CW + 0.015, a + 0.45, a + 1.05, door, top(a + 0.7), C.oak);
    K.quad([[CW, Y.sole, a + 0.45], [CW, Y.sole, a + 1.05], [CW, Y.aftSole, a + 1.05], [CW, Y.aftSole, a + 0.45]], C.oak);
  }

  // ---------------------------------------------------------------- soles
  const solBand = (s0, s1, y, uIn, sd, mat = C.floor) => { const ss = range(s0, s1, 0.2); K.band(ss.map((s) => [sd * uIn, y, s]), ss.map((s) => [sd * Math.max(uIn + 0.01, lin(s, y)), y, s]), mat, { ...walk, ...up }); };
  K.quad([[-CW, Y.sole, ta], [CW, Y.sole, ta], [CW, Y.sole, A1], [-CW, Y.sole, A1]], C.floor, { ...walk, ...up });   // foot of the stairs
  for (const sd of [-1, 1]) solBand(A1, MB, Y.sole, 0, sd);
  for (const sd of [-1, 1]) solBand(A0 + 0.02, A1, Y.aftSole, CW, sd);
  solBand(S.head2[0], S.head2[1], Y.aftSole, CW, 1, M.wet);
  for (const sd of [-1, 1]) solBand(MB, FB, Y.fwdSole, 0, sd);
  K.quad([[-0.33, Y.sole, MB - 0.02], [0.33, Y.sole, MB - 0.02], [0.33, Y.fwdSole, MB - 0.02], [-0.33, Y.fwdSole, MB - 0.02]], C.oak, { face: [0, 0, 1] });

  // ---------------------------------------------------------------- furniture that follows the hull
  /** Block from |t| = uIn out to the hull: front face, top, and hull-shaped ends. */
  const block = (sd, uIn, s0, s1, y0, y1, front, topMat, o = {}) => {
    const ss = range(s0, s1, 0.2), out = (s) => Math.max(uIn + 0.01, lin(s, y1) - 0.005);
    K.band(ss.map((s) => [sd * uIn, y1, s]), ss.map((s) => [sd * out(s), y1, s]), topMat, { ...up, ...o });
    // where the hull is narrower than the front low down, the front starts higher up
    const foot = (s) => { let y = y0; while (y < y1 - 0.02 && lin(s, y) < uIn + 0.01) y += 0.02; return y; };
    K.band(ss.map((s) => [sd * uIn, foot(s), s]), ss.map((s) => [sd * uIn, y1, s]), front, { face: [-sd, 0, 0] });
    for (const s of [s0, s1]) {
      const f = foot(s), hull = range(f, y1, 0.06).map((y) => [sd * Math.max(uIn + 0.01, lin(s, y) - 0.005), y]);
      if (y1 - f > 0.03) K.sheet(s, [[sd * uIn, f], ...hull, [sd * uIn, y1]], C.oak);
    }
  };
  /** Cushion or mattress lying on a block: outline follows the hull at height y0. */
  const pad = (sd, uIn, s0, s1, y0, y1, mat, cap = 9) => {
    const ss = range(s0, s1, 0.2), out = (s) => Math.min(cap, Math.max(uIn + 0.05, lin(s, y0) - 0.03));
    const poly = [...ss.map((s) => [sd * uIn, s]), ...ss.slice().reverse().map((s) => [sd * out(s), s])];
    K.prism(sd > 0 ? poly.reverse() : poly, y0, y1, mat, walk);
  };
  const lamp = (t, s, y) => K.box(t - 0.06, t + 0.06, s - 0.06, s + 0.06, y - 0.012, y, M.lamp);

  // engine-room front, behind the steps
  K.quad([[-CW, Y.sole, ta + 0.02], [CW, Y.sole, ta + 0.02], [CW, Y.cockpit - 0.07, ta + 0.02], [-CW, Y.cockpit - 0.07, ta + 0.02]], C.grey, { face: [0, 0, -1] });
  // companionway steps
  const [st0, st1] = S.stairs, n = 4, rise = (Y.cockpit - Y.sole) / (n + 1), run = (st1 - st0) / n;
  for (let i = 0; i < n; i++) {
    const y = Y.cockpit - rise * (i + 1), s = st0 + run * i;
    K.box(-HW + 0.03, HW - 0.03, s, s + run + 0.02, y - 0.035, y, C.oak, walk);
    K.box(-HW + 0.04, HW - 0.04, s + 0.01, s + run, Y.sole, y - 0.035, C.grey);
  }
  for (const sd of [-1, 1]) K.pipe([[sd * (HW - 0.02), Y.cockpit + 0.3, st0 - 0.05], [sd * (HW - 0.02), Y.sole + 0.95, st1 + 0.05]], 0.014, M.steel);

  // aft cabins: double berth under the cockpit, hanging locker, a lamp
  for (const sd of [-1, 1]) {
    const [b0, b1] = S.aftBerth;
    block(sd, CW + 0.015, b0, b1, Y.aftSole, Y.berth - 0.14, C.oak, C.oak);
    pad(sd, CW + 0.03, b0 + 0.02, b1 - 0.02, Y.berth - 0.14, Y.berth, M.linen);
    K.rbox(sd * (CW + 0.1), sd * (CW + 0.7), b0 + 0.05, b0 + 0.4, Y.berth, Y.berth + 0.13, M.fabric, 0.05);
    K.rbox(sd * (CW + 0.8), sd * (CW + 1.25), b0 + 0.05, b0 + 0.4, Y.berth, Y.berth + 0.13, M.fabric, 0.05);
    block(sd, I.aftLocker, A1 - 0.55, A1 - 0.015, Y.aftSole, Y.seat - 0.1, C.grey, C.oak);
    lamp(sd * (CW + 0.4), ta + 0.6, roofY(ta + 0.6, CW + 0.4) - ROOF);
    lamp(sd * (CW + 0.15), b1 - 0.3, Y.cockpit - 0.07);
  }

  // second head (starboard): vanity along the hull, basin, WC, shower
  {
    const [a, b] = S.head2;
    const v = I.vanity;
    block(1, v, a + 0.05, a + 0.85, Y.aftSole, Y.counter, C.grey, M.counter);
    K.box(v + 0.1, v + 0.4, a + 0.25, a + 0.65, Y.counter, Y.counter + 0.12, M.ceramic);
    K.rbox(CW + 0.27, CW + 0.63, b - 0.5, b - 0.1, Y.aftSole, Y.aftSole + 0.42, M.ceramic, 0.08);
    K.box(v + 0.33, v + 0.36, a + 0.1, a + 0.8, Y.counter + 0.25, Y.counter + 0.85, M.mirror);
    lamp(CW + 0.4, (a + b) / 2, roofY((a + b) / 2, CW + 0.4) - ROOF);
  }

  // galley along the port side: base units, worktop, sink, hob, oven, fridge, lockers above
  {
    const [a, b] = S.galley;
    const G = I.galley;
    block(-1, G, a + 0.05, b, Y.sole, Y.counter - 0.04, C.grey, C.oak);
    block(-1, G - 0.02, a + 0.03, b + 0.02, Y.counter - 0.04, Y.counter, C.oak, M.counter);
    K.box(-(G + 0.45), -(G + 0.1), a + 0.5, a + 1.15, Y.counter - 0.002, Y.counter + 0.002, M.steel);           // double sink
    K.box(-(G + 0.45), -(G + 0.1), a + 1.55, a + 2.1, Y.counter - 0.002, Y.counter + 0.004, M.appliance);         // hob
    K.quad([[-G + 0.005, Y.sole + 0.15, a + 1.55], [-G + 0.005, Y.sole + 0.15, a + 2.1], [-G + 0.005, Y.sole + 0.6, a + 2.1], [-G + 0.005, Y.sole + 0.6, a + 1.55]], M.appliance, { face: [1, 0, 0] });   // oven
    K.quad([[-G + 0.005, Y.sole + 0.1, a + 0.1], [-G + 0.005, Y.sole + 0.1, a + 0.45], [-G + 0.005, Y.sole + 0.8, a + 0.45], [-G + 0.005, Y.sole + 0.8, a + 0.1]], M.steel, { face: [1, 0, 0] });   // fridge
    block(-1, I.locker, a + 0.1, b - 0.05, Y.seat - 0.3, Y.seat - 0.05, C.grey, C.oak);
    for (const s of [a + 0.6, a + 1.4, a + 2.1]) lamp(-(G - 0.3), s, roofY(s, G - 0.3) - ROOF);
  }

  // saloon: settee and table to starboard, a short settee to port
  {
    const [a, b] = S.settee, seat = Y.sole + 0.33, st = I.settee, [x0, x1] = I.tableT;
    block(1, st, a, b, Y.sole, seat, C.oak, C.oak);
    pad(1, st + 0.02, a + 0.02, b - 0.02, seat, seat + 0.12, C.cushion);
    const back = (sd, s0, s1) => { const ss = range(s0, s1, 0.2); const poly = [...ss.map((s) => [sd * (lin(s, seat + 0.12) - 0.18), s]), ...ss.slice().reverse().map((s) => [sd * (lin(s, seat + 0.12) - 0.03), s])]; K.prism(sd > 0 ? poly.reverse() : poly, seat + 0.12, seat + 0.55, C.cushion); };
    back(1, a + 0.05, b - 0.05);
    K.box(x0 + 0.15, Math.min(st, lin(b, Y.sole) - 0.03), b - 0.5, b - 0.02, Y.sole, seat, C.oak);
    K.rbox(x0 + 0.17, st + 0.01, b - 0.48, b - 0.04, seat, seat + 0.12, C.cushion, 0.03, walk);
    K.rbox(x0 + 0.17, st + 0.01, b - 0.18, b - 0.04, seat + 0.12, seat + 0.55, C.cushion, 0.04);
    const [t0, t1] = S.table2;
    K.rbox(x0, x1, t0, t1, Y.sole + 0.7, Y.sole + 0.74, C.oak, 0.02);
    K.rod([(x0 + x1) / 2, Y.sole, (t0 + t1) / 2], [(x0 + x1) / 2, Y.sole + 0.7, (t0 + t1) / 2], 0.05, M.steel);
    const pa = S.galley[1] + 0.1;
    block(-1, st, pa, b, Y.sole, seat, C.oak, C.oak);
    pad(-1, st + 0.02, pa + 0.02, b - 0.02, seat, seat + 0.12, C.cushion);
    back(-1, pa + 0.05, b - 0.05);
    if (S.mast < MB - 0.2) K.rod([0, Y.sole, S.mast], [0, roofY(S.mast, 0) - ROOF, S.mast], 0.06, M.steel, { seg: 14 });   // mast pillar
    for (const s of [A1 + 0.5, (A1 + MB) / 2, MB - 1.0]) lamp(0, s, roofY(s, 0) - ROOF);
    for (const s of [t0 + 0.2, t1 - 0.1]) lamp(x1 - 0.1, s, roofY(s, x1 - 0.1) - ROOF);
  }

  // owner's suite: shower to port, WC and basin to starboard, island bed
  {
    const [a, b] = S.ensuite, [b0, b1] = S.bed, gw = I.ensuiteWall, top = (s, u) => ceil(s, u);
    for (const sd of [-1, 1]) {
      sheet(b, part(b, sd, gw, Y.fwdSole));
      K.box(sd * (gw - 0.015), sd * (gw + 0.015), a, a + 0.25, Y.fwdSole, top(a, gw), C.oak);
      K.box(sd * (gw - 0.015), sd * (gw + 0.015), a + 0.85, b, Y.fwdSole, top(b, gw), C.oak);
      K.box(sd * (gw - 0.015), sd * (gw + 0.015), a + 0.25, a + 0.85, Y.fwdSole + 1.85, top(a + 0.5, gw), C.oak);
    }
    solBand(a + 0.15, b - 0.05, Y.fwdSole + 0.04, gw + 0.05, -1, M.wet);
    K.box(-gw - 0.05, -gw - 0.03, a + 0.9, b - 0.05, Y.fwdSole + 0.05, Y.fwdSole + 1.75, M.showerGlass);
    K.rod([-(gw + lin((a + b) / 2, 1)) / 2, Y.fwdSole + 1.9, (a + b) / 2], [-(gw + lin((a + b) / 2, 1)) / 2, Y.fwdSole + 1.7, (a + b) / 2], 0.05, M.steel, { r2: 0.07 });
    block(1, gw + 0.6, a + 0.1, b - 0.05, Y.counter - 0.35, Y.counter, C.grey, M.counter);   // hung from the hull
    K.box(gw + 0.75, gw + 1.05, a + 0.35, a + 0.75, Y.counter, Y.counter + 0.12, M.ceramic);
    K.rbox(gw + 0.05, gw + 0.38, b - 0.45, b - 0.08, Y.fwdSole, Y.fwdSole + 0.42, M.ceramic, 0.08);
    // the bed
    const ss = range(b0, b1, 0.15), wBase = (s) => Math.min(0.8, Math.max(0.02, lin(s, Y.fwdSole + 0.05) - 0.06)), wTop = (s) => Math.min(0.82, Math.max(0.15, lin(s, Y.fwdBerth - 0.16) - 0.04));
    K.prism([...ss.map((s) => [wBase(s), s]), ...ss.slice().reverse().map((s) => [-wBase(s), s])], Y.fwdSole, Y.fwdBerth - 0.16, C.oak, walk);
    K.prism([...ss.map((s) => [wTop(s), s]), ...ss.slice().reverse().map((s) => [-wTop(s), s])], Y.fwdBerth - 0.16, Y.fwdBerth, M.linen, walk);
    K.rbox(-0.5, -0.06, b1 - 0.6, b1 - 0.25, Y.fwdBerth, Y.fwdBerth + 0.13, M.fabric, 0.05);
    K.rbox(0.06, 0.5, b1 - 0.6, b1 - 0.25, Y.fwdBerth, Y.fwdBerth + 0.13, M.fabric, 0.05);
    K.rbox(-0.7, 0.7, b0 + 0.05, b0 + 0.55, Y.fwdBerth, Y.fwdBerth + 0.03, M.throw, 0.01);
    lamp(0, (a + b) / 2, ceil((a + b) / 2, 0)); lamp(-0.9, (a + b) / 2, ceil((a + b) / 2, 0.9)); lamp(0.9, (a + b) / 2, ceil((a + b) / 2, 0.9));
    lamp(0, (b0 + b1) / 2, ceil((b0 + b1) / 2, 0));
  }
  void hb;
}

/** Waterplane just inside the hull, for the sea mask: the soles lie below the waterline. */
export function dryOutline(H) {
  const [a, b] = H.L.WATERLINE, ss = range(a + 0.05, b - 0.05, 0.3), half = ss.map((s) => [Math.max(0.01, H.hb(s, 0) - 0.03), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}
