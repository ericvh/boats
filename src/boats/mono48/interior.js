// Down below, three-cabin owner's version: aft cabins under the cockpit, second head to starboard,
// longitudinal galley to port, saloon with the table to starboard, owner's suite forward with its
// shower and WC either side of the way in. Every room has its own floor, liner and deckhead.

import { V, range, uniq } from './shape.js';
import { furnish } from './furnish.js';

export function buildInterior(K, M, C, H) {
  const { L, S, Y, hb, lin, sheer, keelLine, deckY, trunkHalf, roofY, ROOF } = H;
  const walk = { walk: true }, up = { face: [0, 1, 0] }, down = { face: [0, -1, 0] };
  const ta = S.trunkAft, CP = L.COCKPIT, w0 = S.windscreen[0];
  const A0 = S.aftCabin[0], A1 = S.aftCabin[1], CW = S.cabinWall, FB = S.fwdBulk, MB = S.mainBulk, I = L.IN, door = Y.sole + 1.9, LB = L.LOBBY, FW = L.FORWARD;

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
  for (const sd of [-1, 1]) K.grid(ls.map((s) => range(0, 1, 0.1).map((f) => { const y = low(s) + (sideTop(s) + 0.01 - low(s)) * f; return V(sd * lin(s, y), y, s); })), C.hullLiner);
  // aft cabins: under the cockpit sole, then the benches and side decks (with the step between them)
  for (const sd of [-1, 1]) {
    K.quad([[sd * CW, Y.cockpit - 0.07, A0], [sd * CP.seatIn, Y.cockpit - 0.07, A0], [sd * CP.seatIn, Y.cockpit - 0.07, ta], [sd * CW, Y.cockpit - 0.07, ta]], C.head, down);
    const ss = range(A0, ta, 0.25);
    K.band(ss.map((s) => [sd * CP.seatIn, Y.seat - 0.08, s]), ss.map((s) => [sd * lin(s, Y.seat), Y.seat - 0.08, s]), C.head, down);
    K.quad([[sd * CP.seatIn, Y.cockpit - 0.07, A0], [sd * CP.seatIn, Y.cockpit - 0.07, ta], [sd * CP.seatIn, Y.seat - 0.08, ta], [sd * CP.seatIn, Y.seat - 0.08, A0]], C.head, { face: [sd, 0, 0] });
  }
  // the aft cabins' forward ends look aft at the trunk's after face, between the cockpit sole and the deckhead: line it
  for (const sd of [-1, 1]) {
    const us = range(CW, trunkHalf(ta) - 0.03, 0.1);
    K.band(us.map((u) => [sd * u, Y.cockpit - 0.07, ta + 0.01]), us.map((u) => [sd * u, roofY(ta, u) - ROOF, ta + 0.01]), C.head, { face: [0, 0, -1] });
  }
  // under the side decks, the cabin top, and the foredeck
  const ds = range(ta, S.trunkFwd, 0.2);
  for (const sd of [-1, 1]) {
    K.band(ds.map((s) => [sd * (trunkHalf(s) - 0.03), sideTop(s), s]), ds.map((s) => [sd * lin(s, sideTop(s)), sideTop(s), s]), C.head, down);
    // inside of the trunk sides, dark where the windows are
    K.band(ds.map((s) => [sd * (trunkHalf(s) - 0.03), sideTop(s), s]), ds.map((s) => [sd * (trunkHalf(s) - 0.03), Math.max(sideTop(s), roofY(s, trunkHalf(s)) - ROOF), s]), C.head, { face: [-sd, 0, 0] });
    const [a, b] = L.TRUNK_WINDOW, ws = range(a, b, 0.2);
    K.band(ws.map((s) => [sd * (trunkHalf(s) - 0.035), deckY(s, trunkHalf(s)) + 0.1, s]), ws.map((s) => [sd * (trunkHalf(s) - 0.035), roofY(s, trunkHalf(s)) - 0.06, s]), C.day, { face: [-sd, 0, 0] });
  }
  const HW = 0.42, cols = (a, b, n = 4) => range(0, 1, 1 / n).map((q) => a + (b - a) * q);
  for (const sd of [-1, 1]) K.grid(range(ta, S.hatch, 0.2).map((s) => cols(HW, trunkHalf(s) - 0.03).map((t) => V(sd * t, roofY(s, t) - ROOF, s))), C.head, down);
  K.grid(range(S.hatch, S.trunkFwd, 0.2).map((s) => range(-1, 1, 0.1).map((q) => { const t = q * (trunkHalf(s) - 0.03); return V(t, roofY(s, t) - ROOF, s); })), C.head, down);
  K.grid(range(S.trunkFwd, FB, 0.2).map((s) => range(-1, 1, 0.125).map((q) => { const t = q * lin(s, sideTop(s)); return V(t, deckY(s, t) - 0.05, s); })), C.head, down);

  // ---------------------------------------------------------------- bulkheads, shaped to the hull and the deckhead
  /** Outline at s from |t| = u0 outwards on side sd, floor y0 up to the deckhead, as [t, y]. */
  const part = (s, sd, u0, y0) => {
    const hull = range(y0, sideTop(s), 0.08).map((y) => [sd * (lin(s, y) + 0.005), y]);
    const us = uniq([...cols(u0, lin(s, sideTop(s)), 8), CP.seatIn - 0.001, CP.seatIn + 0.001, trunkHalf(s) - 0.031, trunkHalf(s) - 0.029].filter((u) => u >= u0 && u <= lin(s, sideTop(s))));
    const top = us.reverse().map((u) => [sd * u, ceil(s, sd * u)]);
    return [[sd * u0, y0], ...hull, ...top];
  };
  const sheet = (s, pts, o) => K.sheet(s, pts, C.oak, o);
  /** Where a wall at |t| = CW meets the hull or the aft sole at s: the canoe body rises towards the transom. */
  const foot = (s) => { let y = Y.aftSole; while (y < Y.berth && lin(s, y) < CW + 0.03) y += 0.01; return y; };
  // aft wall of the aft cabins, their forward walls, the forward wall of the second head
  for (const sd of [-1, 1]) { sheet(A0, part(A0, sd, CW, Math.max(Y.aftSole, foot(A0)))); if (!LB) sheet(A1, part(A1, sd, CW, Y.sole)); }
  if (!LB) sheet(S.head2[1], part(S.head2[1], 1, CW, Y.sole));
  // main bulkhead, with its doorway
  const mbOutline = (s, y0) => { const R = part(s, 1, 0, y0), Lp = part(s, -1, 0, y0); return [...R.slice(1), ...Lp.slice(1).reverse()]; };
  if (!FW) sheet(MB, mbOutline(MB, Y.sole), { holes: [[[-0.33, Y.sole + 0.02], [0.33, Y.sole + 0.02], [0.33, door], [-0.33, door]]] });
  sheet(FB, mbOutline(FB, Math.max(Y.fwdSole, keelLine(FB) + 0.03)));
  // inboard walls of the aft cabins: low under the cockpit, full height under the trunk, with a doorway
  for (const sd of [-1, 1]) {
    const ws = range(A0, ta, 0.1);
    for (const [u, g] of [[CW - 0.015, -1], [CW + 0.015, 1]]) K.band(ws.map((s) => [sd * u, foot(s), s]), ws.map((s) => [sd * u, Y.cockpit - 0.07, s]), C.oak, { face: [sd * g, 0, 0] });
    if (LB) continue;
    const top = (s) => roofY(s, CW) - ROOF;
    K.box(sd * (CW - 0.015), sd * (CW + 0.015), ta, ta + 0.4, Y.sole, top(ta + 0.2), C.oak);
    K.box(sd * (CW - 0.015), sd * (CW + 0.015), ta + 1.05, A1, Y.sole, top(A1), C.oak);
    K.box(sd * (CW - 0.015), sd * (CW + 0.015), ta + 0.4, ta + 1.05, door, top(ta + 0.7), C.oak);
    K.quad([[sd * CW, Y.sole, ta + 0.4], [sd * CW, Y.sole, ta + 1.05], [sd * CW, Y.aftSole, ta + 1.05], [sd * CW, Y.aftSole, ta + 0.4]], C.oak);
  }
  // L.LOBBY (the 54, the builder's plan and photo 01): either side of the stairs an open portal from the saloon into a small lobby,
  // the aft cabin's door at its after end and, outboard, the door of the second head (starboard) or the port room
  if (LB) for (const sd of [-1, 1]) {
    const [l0, l1] = LB.s, w = LB.wall, [a, b] = sd > 0 ? S.head2 : LB.port, d0 = l0 + 0.06, top = (s, u) => roofY(s, u) - ROOF;
    const across = (s, y0, o) => sheet(s, [[sd * CW, y0], [sd * w, y0], ...cols(w, CW).map((u) => [sd * u, ceil(s, u)])], o);
    const wall = (u, s0, s1, y0) => K.box(sd * (u - 0.015), sd * (u + 0.015), s0, s1, y0, Math.min(top(s0, u), top(s1, u)), C.oak);
    wall(CW, ta, l1, Y.sole);                                                   // beside the stairs
    wall(w, a, d0, Y.sole); wall(w, l1, b, Y.sole); wall(w, d0, l1, door);       // the head's or port room's inboard wall
    sheet(a, part(a, sd, w, Y.aftSole)); sheet(b, part(b, sd, w, Y.sole));       // its after and forward walls
    for (const s of [l0 - 0.012, l0 + 0.012]) across(s, Y.sole, { holes: [[CW + 0.06, w - 0.05].flatMap((u, i) => (i ? [[sd * u, door], [sd * u, Y.sole + 0.02]] : [[sd * u, Y.sole + 0.02], [sd * u, door]]))] });
    for (const s of [l1 - 0.012, l1 + 0.012]) across(s, door);                  // header over the portal
    K.quad([[sd * CW, door, l1 - 0.012], [sd * w, door, l1 - 0.012], [sd * w, door, l1 + 0.012], [sd * CW, door, l1 + 0.012]], C.oak, down);
    K.quad([[sd * CW, Y.sole, l0 + 0.013], [sd * w, Y.sole, l0 + 0.013], [sd * w, Y.aftSole, l0 + 0.013], [sd * CW, Y.aftSole, l0 + 0.013]], C.oak, { face: [0, 0, -1] });   // steps up
    K.quad([[sd * (w - 0.016), Y.sole, d0], [sd * (w - 0.016), Y.sole, l1], [sd * (w - 0.016), Y.aftSole, l1], [sd * (w - 0.016), Y.aftSole, d0]], C.oak, { face: [-sd, 0, 0] });
  }
  // second head: inboard wall with its doorway
  if (!LB) {
    const [a, b] = S.head2, top = (s) => roofY(s, CW) - ROOF;
    K.box(CW - 0.015, CW + 0.015, a, a + 0.45, Y.sole, top(a), C.oak);
    K.box(CW - 0.015, CW + 0.015, a + 1.05, b, Y.sole, top(b), C.oak);
    K.box(CW - 0.015, CW + 0.015, a + 0.45, a + 1.05, door, top(a + 0.7), C.oak);
    K.quad([[CW, Y.sole, a + 0.45], [CW, Y.sole, a + 1.05], [CW, Y.aftSole, a + 1.05], [CW, Y.aftSole, a + 0.45]], C.oak);
  }

  // the 54's port room (storage or office) opposite the second head: the same walls, mirrored
  if (!LB && L.SALOON && L.SALOON.portRoom) {
    const [a, b] = S.head2, top = (s) => roofY(s, CW) - ROOF;
    sheet(b, part(b, -1, CW, Y.sole));
    K.box(-(CW + 0.015), -(CW - 0.015), a, a + 0.45, Y.sole, top(a), C.oak);
    K.box(-(CW + 0.015), -(CW - 0.015), a + 1.05, b, Y.sole, top(b), C.oak);
    K.box(-(CW + 0.015), -(CW - 0.015), a + 0.45, a + 1.05, door, top(a + 0.7), C.oak);
  }

  // ---------------------------------------------------------------- soles
  const solBand = (s0, s1, y, uIn, sd, mat = C.floor) => { const ss = range(s0, s1, 0.2); K.band(ss.map((s) => [sd * uIn, y, s]), ss.map((s) => [sd * Math.max(uIn + 0.01, lin(s, y)), y, s]), mat, { ...walk, ...up }); };
  K.quad([[-CW, Y.sole, ta], [CW, Y.sole, ta], [CW, Y.sole, A1], [-CW, Y.sole, A1]], C.floor, { ...walk, ...up });   // foot of the stairs
  for (const sd of [-1, 1]) solBand(A1, FW && sd < 0 ? FW.wc[0] : MB, Y.sole, 0, sd);
  let as = A0 + 0.02; while (lin(as, Y.aftSole) < CW + 0.03) as += 0.05;   // under the berths the sole starts where the hull is deep enough for it
  for (const sd of [-1, 1]) solBand(as, LB ? S.head2[0] : A1, Y.aftSole, CW, sd);
  if (LB) {   // the cabins' standing room beside the head and port room, and those rooms' own soles
    for (const sd of [-1, 1]) K.quad([[sd * CW, Y.aftSole, S.head2[0]], [sd * LB.wall, Y.aftSole, S.head2[0]], [sd * LB.wall, Y.aftSole, A1], [sd * CW, Y.aftSole, A1]], C.floor, { ...walk, ...up });
    solBand(LB.port[0], LB.port[1], Y.aftSole, LB.wall, -1);
  }
  solBand(S.head2[0], S.head2[1], Y.aftSole, LB ? LB.wall : CW, 1, M.wet);
  // the owner's sole stops where the canoe body comes up to it (under the bed's forward end)
  let fe = MB; while (fe < FB && keelLine(fe + 0.1) < Y.fwdSole - 0.04) fe += 0.1;
  const floor = (t0, t1, s0, s1, y) => K.quad([[t0, y, s0], [t1, y, s0], [t1, y, s1], [t0, y, s1]], C.floor, { ...walk, ...up });
  if (FW) {   // the saloon's sole beside the WC and under the galley's forward end; the owner's sole between them, and the WC's
    floor(-FW.wcIn, 0, FW.wc[0], MB, Y.sole); solBand(MB, FW.shower[0], Y.sole, FW.galleyIn, 1);
    floor(-FW.wcIn, 0, MB, FW.wc[1], Y.fwdSole); floor(0, FW.galleyIn, MB, FW.shower[0], Y.fwdSole);
    solBand(FW.wc[0], FW.wc[1], Y.fwdSole, FW.wcIn, -1, M.wet);
    solBand(FW.wc[1], fe, Y.fwdSole, 0, -1); solBand(FW.shower[0], fe, Y.fwdSole, 0, 1);
  } else for (const sd of [-1, 1]) solBand(MB, fe, Y.fwdSole, 0, sd);
  const [m0, m1] = FW ? FW.door : [-0.33, 0.33];
  K.quad([[m0, Y.sole, MB - 0.02], [m1, Y.sole, MB - 0.02], [m1, Y.fwdSole, MB - 0.02], [m0, Y.fwdSole, MB - 0.02]], C.oak, { face: [0, 0, 1] });

  // L.FORWARD (the 54, the builder's plan): the main bulkhead's middle part with the door, stepped aft round the WC to port and
  // forward round the galley to starboard, where the shower stands against the galley's forward end
  if (FW) {
    const { wc: [a, b], wcIn: w, shower: [c, d], showerIn: u, galleyIn: g } = FW, dh = Y.fwdSole + 1.85;
    const wall = (t, s0, s1, y0, y1) => K.box(t - 0.015, t + 0.015, s0, s1, y0, y1 ?? Math.max(ceil(s0 + 1e-3, t), ceil(s1, t)), C.oak);
    for (const s of [MB - 0.012, MB + 0.012]) sheet(s, [[-w, Y.sole], [g, Y.sole], ...cols(g, -w, 8).map((t) => [t, ceil(s, t)])], { holes: [[[m0, Y.sole + 0.02], [m1, Y.sole + 0.02], [m1, door], [m0, door]]] });
    wall(-w, a, MB + 0.1, Y.sole); wall(-w, b - 0.08, b, Y.fwdSole); wall(-w, MB + 0.1, b - 0.08, dh);
    wall(g, MB, c, Y.sole);
    wall(u, c, c + 0.12, Y.fwdSole); wall(u, d - 0.2, d, Y.fwdSole); wall(u, c + 0.12, d - 0.2, dh);
    sheet(a, part(a, -1, w, Y.sole)); sheet(b, part(b, -1, w, Y.fwdSole));
    sheet(c, part(c, 1, u, Y.sole)); sheet(d, part(d, 1, u, Y.fwdSole));
  }

  // the 48's ensuite: forward wall and the inboard walls either side of the way in, with their doorways
  if (!FW) {
    const [a, b] = S.ensuite, gw = L.IN.ensuiteWall, top = (s, u) => ceil(s, u);
    for (const sd of [-1, 1]) {
      sheet(b, part(b, sd, gw, Y.fwdSole));
      K.box(sd * (gw - 0.015), sd * (gw + 0.015), a, a + 0.25, Y.fwdSole, top(a, gw), C.oak);
      K.box(sd * (gw - 0.015), sd * (gw + 0.015), a + 0.85, b, Y.fwdSole, top(b, gw), C.oak);
      K.box(sd * (gw - 0.015), sd * (gw + 0.015), a + 0.25, a + 0.85, Y.fwdSole + 1.85, top(a + 0.5, gw), C.oak);
    }
  }

  furnish(K, M, C, H, { ceil, sideTop, door, part });
  void hb;
}

/** Waterplane just inside the hull, for the sea mask: the soles lie below the waterline. */
export function dryOutline(H) {
  const [a, b] = H.L.WATERLINE, ss = range(a + 0.05, b - 0.05, 0.3), half = ss.map((s) => [Math.max(0.01, H.hb(s, 0) - 0.03), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}
