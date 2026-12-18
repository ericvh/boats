// Decks, cockpit with twin wheels, cabin trunk with its windows and hatches, lifelines, bow roller.

import * as THREE from 'three';
import { V, range, uniq } from './shape.js';
import { tube } from '../aura51/fittings.js';
import { rb } from './parts.js';

export function buildDeck(K, M, C, H) {
  const { L, S, Y, Do, sheer, deckY, trunkHalf, roofY, ROOF } = H, end = L.SPEC.hull;
  const CP = L.COCKPIT, walk = { walk: true }, up = { face: [0, 1, 0] };
  const edge = (s) => Do(s) - 0.05, ta = S.trunkAft, tf = S.trunkFwd, [w0, w1] = S.windscreen, HW = 0.42;
  const coam = CP.coaming, coamOut = coam + 0.1;

  // ---------------------------------------------------------------- side decks and foredeck
  const sideS = uniq([...range(S.helmSeat[1], ta, 0.25), ...range(ta, tf, 0.2)]);
  const inner = (s) => (s < ta ? coamOut : trunkHalf(s));
  for (const sd of [-1, 1]) K.band(sideS.map((s) => [sd * inner(s), deckY(s, inner(s)), s]), sideS.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), M.nonskid, { ...walk, ...up });
  const fore = range(tf, end - 0.06, 0.2);
  K.grid(fore.map((s) => range(-1, 1, 0.125).map((f) => { const t = f * edge(s); return V(t, deckY(s, t), s); })), M.nonskid, { ...walk, ...up });
  // anchor locker lid
  K.box(-0.32, 0.32, end - 1.15, end - 0.5, deckY(end - 0.8, 0) - 0.01, deckY(end - 0.8, 0) + 0.006, M.gel);

  // ---------------------------------------------------------------- helm seats across the stern, cockpit sole
  const [h0, h1] = S.helmSeat, g = CP.helmGap;
  for (const sd of [-1, 1]) {
    const ss = range(0.02, h1, 0.15);
    K.band(ss.map((s) => [sd * g, deckY(s, g), s]), ss.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), M.teak, { ...walk, ...up });
    K.quad([[sd * g, Y.cockpit, 0.0], [sd * g, Y.cockpit, h1], [sd * g, deckY(h1, g), h1], [sd * g, deckY(0, g), 0.0]], M.gel2);         // inner end
    K.sheet(h1, [[sd * g, Y.cockpit], [sd * coam, Y.cockpit], [sd * coam, deckY(h1, coam)], [sd * g, deckY(h1, g)]], M.gel2);           // front
  }
  void h0;
  const sole = (t, s0, s1) => K.quad([[-t, Y.cockpit, s0], [t, Y.cockpit, s0], [t, Y.cockpit, s1], [-t, Y.cockpit, s1]], M.teak, { ...walk, ...up });
  sole(g, 0.0, h1); sole(coam, h1, S.seats[0]); sole(CP.seatIn, S.seats[0], ta);

  // benches, backrests (coamings) and their teak caps
  for (const sd of [-1, 1]) {
    const [b0, b1] = S.seats, si = CP.seatIn;
    K.quad([[sd * si, Y.seat, b0], [sd * coam, Y.seat, b0], [sd * coam, Y.seat, b1], [sd * si, Y.seat, b1]], M.teak, { ...walk, ...up });
    K.quad([[sd * si, Y.cockpit, b0], [sd * si, Y.cockpit, b1], [sd * si, Y.seat, b1], [sd * si, Y.seat, b0]], M.gel2);                   // bench front
    K.sheet(b0, [[sd * si, Y.cockpit], [sd * coam, Y.cockpit], [sd * coam, Y.seat], [sd * si, Y.seat]], M.gel2);                         // bench aft end
    K.rbox(sd * (si + 0.03), sd * (coam - 0.03), b0 + 0.06, b1 - 0.04, Y.seat, Y.seat + 0.07, M.cushionOut, 0.03, walk);
    // coaming: inner face (down to the sole in the helm area, to the bench forward of it), outer face, cap
    K.quad([[sd * coam, Y.cockpit, h1], [sd * coam, Y.cockpit, b0], [sd * coam, Y.coaming, b0], [sd * coam, Y.coaming, h1]], M.gel2);
    K.quad([[sd * coam, Y.seat, b0], [sd * coam, Y.seat, ta], [sd * coam, Y.coaming, ta], [sd * coam, Y.coaming, b0]], M.gel2);
    const cs = range(h1, ta, 0.4);
    K.band(cs.map((s) => [sd * coamOut, deckY(s, coamOut), s]), cs.map((s) => [sd * coamOut, Y.coaming, s]), M.gel2, { face: [sd, 0, 0] });
    K.box(sd * (coam - 0.01), sd * (coamOut + 0.01), h1, ta, Y.coaming, Y.coaming + 0.035, M.teak);
    K.sheet(h1, [[sd * (coam - 0.01), deckY(h1, coam)], [sd * (coamOut + 0.01), deckY(h1, coamOut)], [sd * (coamOut + 0.01), Y.coaming + 0.035], [sd * (coam - 0.01), Y.coaming + 0.035]], M.gel2);
    // where the coaming meets the trunk
    K.sheet(ta, [[sd * trunkHalf(ta), deckY(ta, trunkHalf(ta))], [sd * (coamOut + 0.01), deckY(ta, coamOut)], [sd * (coamOut + 0.01), Y.coaming + 0.035], [sd * trunkHalf(ta), Y.coaming + 0.035]], M.gel2);
  }

  // cockpit table: a moulded pedestal holding the cockpit fridge, a teak top with fiddles, two leaves folded down,
  // and a stainless grab rail round its after end
  const [t0, t1] = S.table, tw = S.tableW, yt = Y.cockpit + 0.71;
  K.rbox(-0.2, 0.2, t0 + 0.15, t1 - 0.15, Y.cockpit, yt - 0.05, M.gel, 0.03);
  rb(K, -0.17, 0.17, t0 + 0.18, t1 - 0.18, Y.cockpit, Y.cockpit + 0.06, M.black, 0.01);   // plinth
  K.rbox(-0.22, 0.22, t0, t1, yt - 0.05, yt, M.teak, 0.015);
  for (const sd of [-1, 1]) {
    K.box(sd * 0.225, sd * 0.25, t0 + 0.02, t1 - 0.02, Y.cockpit + 0.33, yt - 0.01, M.teak);   // leaves hanging down
    K.box(sd * 0.25, sd * 0.262, t0 + 0.02, t1 - 0.02, Y.cockpit + 0.33, Y.cockpit + 0.36, M.teak);   // their fiddles
    for (const s of [t0 + 0.25, t1 - 0.25]) K.box(sd * 0.2, sd * 0.235, s - 0.04, s + 0.04, yt - 0.04, yt - 0.02, M.steel);   // hinges
    K.box(sd * 0.2, sd * 0.22, t0 + 0.02, t1 - 0.02, yt, yt + 0.022, M.teak);   // fiddles along the top
  }
  K.box(-0.12, 0.12, t0 + 0.2, t0 + 0.45, yt + 0.001, yt + 0.006, M.steel);    // fridge lid
  K.box(-0.04, 0.04, t0 + 0.41, t0 + 0.44, yt + 0.006, yt + 0.012, M.black);   // its pull
  for (const t of [-0.1, 0.1]) K.rod([t, yt - 0.04, t1 - 0.3], [t, yt + 0.003, t1 - 0.3], 0.04, M.black, { seg: 12 });   // cup holders
  tube(K, [[-0.19, yt - 0.02, t0 + 0.04], [-0.19, yt + 0.25, t0 + 0.04], [0.19, yt + 0.25, t0 + 0.04], [0.19, yt - 0.02, t0 + 0.04]], 0.014, M.steel, { bend: 0.06, seg: 6 });
  void tw;

  // ---------------------------------------------------------------- twin wheels on pedestals, instruments
  for (const [i, sd] of [[0, -1], [1, 1]]) {
    const t = sd * S.wheelT, r = S.wheelR, at = [t, Y.cockpit + r + 0.13, S.wheel], tilt = 0.2;
    K.rod([t, Y.cockpit, S.wheel + 0.22], [t, at[1] + 0.12, S.wheel + 0.2], 0.075, M.gel, { seg: 14 });
    rb(K, t - 0.16, t + 0.16, S.wheel + 0.1, S.wheel + 0.34, at[1] + 0.1, at[1] + 0.3, M.gel, 0.04);
    K.quad([[t - 0.13, at[1] + 0.14, S.wheel + 0.096], [t + 0.13, at[1] + 0.14, S.wheel + 0.096], [t + 0.13, at[1] + 0.28, S.wheel + 0.096], [t - 0.13, at[1] + 0.28, S.wheel + 0.096]], M.black, { face: [0, 0, 1], screen: i ? 'chart' : 'data' });
    K.as(i ? 'wheel2' : 'wheel', () => {
      const rim = new THREE.TorusGeometry(r, 0.022, 8, 48).rotateX(tilt).translate(t, at[1], -at[2]);
      K.add(rim, C.leather);
      const hub = new THREE.CylinderGeometry(0.06, 0.07, 0.12, 14).rotateX(Math.PI / 2).rotateX(tilt).translate(t, at[1], -at[2]);
      K.add(hub, M.steel);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + Math.PI / 2, sp = new THREE.CylinderGeometry(0.012, 0.016, r, 8).translate(0, r / 2, 0).rotateZ(a).rotateX(tilt).translate(t, at[1], -at[2]);
        K.add(sp, M.steel);
      }
    }, { at, r, tilt });
  }

  // ---------------------------------------------------------------- cabin trunk
  const ts = range(ta, tf, 0.2);
  for (const sd of [-1, 1]) K.band(ts.map((s) => [sd * trunkHalf(s), deckY(s, trunkHalf(s)), s]), ts.map((s) => [sd * trunkHalf(s), roofY(s, trunkHalf(s)), s]), M.gel2, { face: [sd, 0, 0] });
  // trunk-side windows, a long dark band
  const [ws0, ws1] = L.TRUNK_WINDOW, wss = range(ws0, ws1, 0.2);
  for (const sd of [-1, 1]) K.band(wss.map((s) => [sd * (trunkHalf(s) + 0.004), deckY(s, trunkHalf(s)) + 0.1, s]), wss.map((s) => [sd * (trunkHalf(s) + 0.004), roofY(s, trunkHalf(s)) - 0.05, s]), M.darkGlass, { face: [sd, 0, 0] });
  // roof: either side of the companionway opening, then full width, then the raked windscreen
  const cols = (a, b) => range(0, 1, 0.25).map((q) => a + (b - a) * q);
  for (const sd of [-1, 1]) K.grid(range(ta, S.hatch, 0.2).map((s) => cols(HW, trunkHalf(s)).map((t) => V(sd * t, roofY(s, t), s))), M.nonskid, { ...walk, ...up });
  const full = (s0, s1, mat, o = {}) => K.grid(range(s0, s1, 0.2).map((s) => range(-1, 1, 0.1).map((q) => V(q * trunkHalf(s), roofY(s, q * trunkHalf(s)), s))), mat, { ...up, ...o });
  full(S.hatch, w0, M.nonskid, walk);
  full(w0, tf, M.darkGlass);
  // the aft face of the trunk, either side of the companionway
  const arc = (s, a, b) => cols(a, b).map((t) => [t, roofY(s, t)]);
  for (const sd of [-1, 1]) {
    const th = trunkHalf(ta);
    K.sheet(ta, [[sd * HW, Y.cockpit - 0.09], [sd * CP.seatIn, Y.cockpit - 0.09], [sd * CP.seatIn, Y.seat - 0.1], [sd * th, Y.seat - 0.1], ...arc(ta, th, HW).map(([t, y]) => [sd * t, y])], M.gel2);
    K.quad([[sd * HW, roofY(ta, HW) - ROOF, ta], [sd * HW, roofY(ta, HW) - ROOF, S.hatch], [sd * HW, roofY(S.hatch, HW), S.hatch], [sd * HW, roofY(ta, HW), ta]], M.gel2);   // sides of the opening
  }
  K.sheet(S.hatch, [[-HW, roofY(S.hatch, HW) - ROOF], [HW, roofY(S.hatch, HW) - ROOF], [HW, roofY(S.hatch, HW)], [-HW, roofY(S.hatch, HW)]], M.gel2);
  // sliding hatch, pushed forward, in its garage
  K.rbox(-HW - 0.06, HW + 0.06, S.hatch - 0.1, S.hatch + 0.85, Y.roofCrown + 0.005, Y.roofCrown + 0.07, M.darkGlass, 0.02);
  // opening deck hatches over the saloon and the owner's cabin
  const hatch = (s, t, w, d) => { const y = (s < w0 ? roofY(s, t) : deckY(s, t)); K.box(t - w - 0.025, t + w + 0.025, s - d - 0.025, s + d + 0.025, y - 0.01, y + 0.03, M.alu); K.box(t - w, t + w, s - d, s + d, y + 0.03, y + 0.045, M.darkGlass); };
  for (const s of L.ROOF_HATCHES) hatch(s, 0, 0.3, 0.3);
  for (const s of L.DECK_HATCHES) hatch(s, 0, 0.27, 0.27);

  // ---------------------------------------------------------------- lifelines, pushpit, pulpit, bow roller
  const stS = L.STANCHIONS;
  for (const sd of [-1, 1]) {
    const at = stS.map((s) => [sd * (edge(s) - 0.04), sheer(s) + 0.04, s]);
    const pp = [sd * (edge(0.35) - 0.05), sheer(0.35) + 0.66, 0.35], bp = [sd * 0.3, sheer(end - 0.45) + 0.66, end - 0.45];
    for (const dy of [0.33, 0.62]) K.pipe([[pp[0], pp[1] - 0.66 + dy + 0.04, pp[2]], ...at.map(([t, y, s]) => [t, y + dy, s]), [bp[0], bp[1] - 0.66 + dy + 0.04, bp[2]]], 0.0035, M.steel);
    K.pipe([[sd * (edge(0.35) - 0.05), sheer(0.35) + 0.04, 0.35], pp, [sd * (edge(1.2) - 0.05), sheer(1.2) + 0.66, 1.2], [sd * (edge(1.2) - 0.05), sheer(1.2) + 0.04, 1.2]], 0.014, M.steel);   // pushpit
    K.pipe([[sd * 0.3, sheer(end - 0.45) + 0.04, end - 0.45], bp, [0, sheer(end - 0.15) + 0.66, end - 0.15]], 0.014, M.steel);   // pulpit
    K.rod([sd * (edge(end - 1.3) - 0.04), sheer(end - 1.3) + 0.04, end - 1.3], [sd * 0.3, sheer(end - 0.45) + 0.6, end - 0.45], 0.014, M.steel);
  }
  // bow roller and short sprit, the anchor in it
  const yb = sheer(end) - 0.02;
  K.box(-0.09, 0.09, end - 0.7, S.sprit - 0.05, yb - 0.08, yb + 0.03, M.steel);
  K.rod([0, yb - 0.02, S.sprit - 0.08], [0, yb - 0.02, S.sprit], 0.06, M.black, { seg: 12 });
  K.box(-0.03, 0.03, S.sprit - 0.55, S.sprit - 0.08, yb - 0.25, yb - 0.08, M.steel);
  K.box(-0.18, 0.18, end - 1.6, end - 1.35, deckY(end - 1.5, 0), deckY(end - 1.5, 0) + 0.12, M.steel);   // windlass
}
