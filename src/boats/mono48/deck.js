// Decks, cockpit with twin wheels, cabin trunk with its windows and hatches, lifelines, bow roller.

import * as THREE from 'three';
import { V, range, uniq } from './shape.js';
import { tube, bar } from '../cruisingcat51/fittings.js';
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

  // ---------------------------------------------------------------- the stern: a raised lounge block in the middle,
  // a walk-through each side (under the wheels) down the steps to the platform, the quarters outboard of them
  const [, h1] = S.helmSeat, [gi, go] = CP.walk, st = 0.3;
  const yTop = (s, t) => deckY(s, t);
  const ss = range(0.02, h1, 0.15);
  K.band(ss.map((s) => [-gi, yTop(s, gi), s]), ss.map((s) => [gi, yTop(s, gi), s]), M.teak, { ...walk, ...up });   // lounge block top
  if (CP.galley) {
    // the 48: an outdoor galley on the block (Yachting Monthly's photo from astern): a plancha under a clear lid
    // aft, a mixer tap beside it, the rest a teak worktop
    const yb = yTop(0.5, gi);
    K.box(-0.34, 0.34, 0.12, 0.6, yb, yb + 0.03, M.steel);                          // plancha
    K.box(-0.3, 0.3, 0.16, 0.56, yb + 0.03, yb + 0.035, M.darkGlass);                // its cooking plate
    K.rbox(-0.36, 0.36, 0.1, 0.62, yb + 0.035, yb + 0.3, M.glass, 0.02);            // clear lid, closed
    K.rod([0.5, yb, 0.35], [0.5, yb + 0.2, 0.35], 0.012, M.steel);                  // mixer tap
    K.rod([0.5, yb + 0.2, 0.35], [0.5, yb + 0.2, 0.25], 0.01, M.steel);
  } else K.rbox(-gi + 0.05, gi - 0.05, 0.1, h1 - 0.06, yTop(0.5, gi), yTop(0.5, gi) + 0.08, M.cushionOut, 0.03);
  K.sheet(h1, [[-gi, Y.cockpit], [gi, Y.cockpit], [gi, yTop(h1, gi)], [-gi, yTop(h1, gi)]], M.gel2);   // its front
  for (const sd of [-1, 1]) {
    K.band(ss.map((s) => [sd * go, deckY(s, go), s]), ss.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), M.teak, { ...walk, ...up });   // quarter
    for (const t of [gi, go]) K.quad([[sd * t, Y.cockpit - 0.3, 0.0], [sd * t, Y.cockpit - 0.3, h1], [sd * t, deckY(h1, t), h1], [sd * t, deckY(0, t), 0.0]], M.gel2);   // walk-through walls
    K.sheet(h1, [[sd * go, Y.cockpit], [sd * coam, Y.cockpit], [sd * coam, deckY(h1, coam)], [sd * go, deckY(h1, go)]], M.gel2);       // quarter front
    // the walk-through's sole, and its top step just inside the transom (the lower one is outside it: hull.js)
    const ys = Y.cockpit - (Y.cockpit - Y.platform) / 3;
    K.quad([[sd * gi, Y.cockpit, st], [sd * go, Y.cockpit, st], [sd * go, Y.cockpit, h1], [sd * gi, Y.cockpit, h1]], M.teak, { ...walk, face: [0, 1, 0] });
    K.box(sd * gi, sd * go, 0.0, st, ys - 0.04, ys, M.teak, walk);
    K.sheet(st, [[sd * gi, ys], [sd * go, ys], [sd * go, Y.cockpit], [sd * gi, Y.cockpit]], M.gel2);   // riser
  }
  const sole = (t, s0, s1) => K.quad([[-t, Y.cockpit, s0], [t, Y.cockpit, s0], [t, Y.cockpit, s1], [-t, Y.cockpit, s1]], M.teak, { ...walk, ...up });
  sole(coam, h1, S.seats[0]); sole(CP.seatIn, S.seats[0], ta);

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

  // ---------------------------------------------------------------- twin wheels, each on a raked black pedestal under
  // a moulded console (the builder's photos from astern and the quarter): the console a wide box, its top sloped toward the
  // helmsman with the chartplotter or instruments let into it, the engine controls on its outboard side
  const cons = CP.console === 'white' ? M.gel : M.black;
  for (const [i, sd] of [[0, -1], [1, 1]]) {
    const t = sd * S.wheelT, r = S.wheelR, at = [t, Y.cockpit + r + 0.13, S.wheel], tilt = 0.2, w = S.wheel;
    bar(K, [t, Y.cockpit, w + 0.5], [t, at[1] + 0.1, w + 0.2], 0.2, 0.14, M.black, 0.04, 2);   // pedestal, raked aft
    rb(K, t - 0.2, t + 0.2, w + 0.4, w + 0.62, Y.cockpit, Y.cockpit + 0.03, M.black, 0.01);   // its foot
    rb(K, t - 0.27, t + 0.27, w + 0.14, w + 0.44, at[1] + 0.06, at[1] + 0.26, cons, 0.04);   // console
    const sc = [[t - 0.22, at[1] + 0.27, w + 0.16], [t + 0.22, at[1] + 0.27, w + 0.16], [t + 0.22, at[1] + 0.37, w + 0.39], [t - 0.22, at[1] + 0.37, w + 0.39]];
    rb(K, t - 0.27, t + 0.27, w + 0.4, w + 0.5, at[1] + 0.2, at[1] + 0.42, cons, 0.03);   // the hood over the screen
    K.quad(sc, M.black, { face: [0, 0.9, 0.45], screen: i ? 'chart' : 'data' });
    if (sd > 0) {   // engine controls: a throttle lever on the outboard side of the starboard console
      rb(K, t + 0.27, t + 0.33, w + 0.2, w + 0.36, at[1] + 0.08, at[1] + 0.22, M.black, 0.01);
      K.rod([t + 0.31, at[1] + 0.18, w + 0.28], [t + 0.36, at[1] + 0.3, w + 0.22], 0.012, M.steel, { seg: 6 });
    }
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
  const slide = (s0, s1) => K.rbox(-HW - 0.06, HW + 0.06, s0, s1, Y.roofCrown + 0.005, Y.roofCrown + 0.07, M.darkGlass, 0.02);
  K.ajar(() => slide(S.hatch - 0.1, S.hatch + 0.85));
  K.shut(() => { slide(ta - 0.04, S.hatch + 0.04); K.leaves(ta + 0.012, -HW, HW, Y.cockpit - 0.09, Y.roofCrown + 0.01, 1, M.black, 0.03); }, [0, Y.cockpit, ta]);   // drawn aft, and the drop boards in
  // opening deck hatches over the saloon and the owner's cabin
  // each lies on the deck's own slope: a slim aluminium frame, dark acrylic, hinges forward
  const hatch = (s, w, d, yAt) => {
    const lay = (a, b, c, e, dy, mat) => K.quad([[a, yAt(c) + dy, c], [b, yAt(c) + dy, c], [b, yAt(e) + dy, e], [a, yAt(e) + dy, e]], mat, up);
    const f = 0.03, h = 0.022, a = w + f, c = s - d - f, e = s + d + f;
    lay(-a, a, c, e, h, M.alu); lay(-w, w, s - d, s + d, h + 0.003, M.darkGlass);
    for (const [q, g] of [[c, 1], [e, -1]]) K.quad([[-a, yAt(q) - 0.03, q], [a, yAt(q) - 0.03, q], [a, yAt(q) + h, q], [-a, yAt(q) + h, q]], M.alu, { face: [0, 0, g] });
    for (const sd of [-1, 1]) K.quad([[sd * a, yAt(c) - 0.03, c], [sd * a, yAt(e) - 0.03, e], [sd * a, yAt(e) + h, e], [sd * a, yAt(c) + h, c]], M.alu, { face: [sd, 0, 0] });
    for (const t of [-w * 0.6, w * 0.6]) K.box(t - 0.03, t + 0.03, e - 0.012, e + 0.012, yAt(e) + 0.004, yAt(e) + h + 0.012, M.alu);
  };
  for (const s of L.ROOF_HATCHES) hatch(s, 0.3, 0.3, (q) => roofY(q, 0));
  for (const s of L.DECK_HATCHES) hatch(s, 0.34, 0.26, (q) => deckY(q, 0));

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
  K.as('anchor', () => {                        // apart, so the simulator can let it go
    K.box(-0.03, 0.03, S.sprit - 0.55, S.sprit - 0.08, yb - 0.25, yb - 0.08, M.steel);
  });
  K.rod([-0.1, deckY(end - 0.95, 0) + 0.06, end - 0.95], [0.12, deckY(end - 0.95, 0) + 0.06, end - 0.95], 0.055, M.steel, { seg: 16 });   // windlass, low in the anchor locker's lid, clear of the deck hatch
}
