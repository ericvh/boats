// The furniture and fittings down below: joinery with doors, drawers and handles, the galley's sink, hob, oven
// and fridge, the saloon's settees and octagonal table, mattresses and pillows on every berth, the heads' WCs,
// basins, mirrors and showers, cabin doors, downlights, LED strips, oak surrounds on the hull windows.
// interior.js builds the rooms (liner, bulkheads, soles) and calls this with what it measured.

import * as THREE from 'three';
import { range } from './shape.js';
import { fit } from './mats.js';
import { rb } from './parts.js';
import { fronts, leaf, oven, burner, mixer, roundLight, slab, rr, lathe, disc, tube, ring, bottle } from '../aura51/fittings.js';
import { pillow } from '../aura51/soft.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function furnish(K, M, C, H, R) {
  const { L, S, Y, hb, lin, roofY, trunkHalf, ROOF } = H, { ceil, sideTop, door } = R;
  const P = fit(M, C), walk = { walk: true }, up = { face: [0, 1, 0] };
  const ta = S.trunkAft, A0 = S.aftCabin[0], A1 = S.aftCabin[1], CW = S.cabinWall, MB = S.mainBulk, FB = S.fwdBulk, I = L.IN, HW = 0.42;
  const lamp = (t, s, y) => roundLight(K, M, t, s, y - 0.0015, 0.036);
  /** Softer rounded box (cushions, pillows): two segments to an edge. */
  const soft = (t0, t1, s0, s1, y0, y1, mat, r = 0.04, o) => {
    const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0), g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
    g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2);
    return K.add(g, mat, o);
  };
  /** Narrowest the hull gets between s0 and s1, over the heights y0..y1 (|t| of the liner). */
  const hullIn = (s0, s1, y0, y1) => { let m = 9; for (const s of range(s0, s1, 0.1)) for (const y of range(y0, y1, 0.05)) m = Math.min(m, lin(s, y)); return m; };

  /** Block from |t| = uIn out to the hull: front face, top, hull-shaped ends, and its underside if `under`. */
  const block = (sd, uIn, s0, s1, y0, y1, front, topMat, o = {}) => {
    const ss = range(s0, s1, 0.2), out = (s) => Math.max(uIn + 0.01, lin(s, y1) - 0.005);
    if (!o.noTop) K.band(ss.map((s) => [sd * uIn, y1, s]), ss.map((s) => [sd * out(s), y1, s]), topMat, { ...up, ...(o.walk ? walk : {}) });
    const foot = (s) => { let y = y0; while (y < y1 - 0.02 && lin(s, y) < uIn + 0.01) y += 0.02; return y; };
    K.band(ss.map((s) => [sd * uIn, foot(s), s]), ss.map((s) => [sd * uIn, y1, s]), front, { face: [-sd, 0, 0] });
    for (const s of [s0, s1]) {
      const f = foot(s), hull = range(f, y1, 0.06).map((y) => [sd * Math.max(uIn + 0.01, lin(s, y) - 0.005), y]);
      if (y1 - f > 0.03) K.sheet(s, [[sd * uIn, f], ...hull, [sd * uIn, y1]], C.oak);
    }
    if (o.under) K.band(ss.map((s) => [sd * uIn, y0, s]), ss.map((s) => [sd * Math.max(uIn + 0.01, lin(s, y0) - 0.005), y0, s]), C.oak, { face: [0, -1, 0] });
  };
  /** A run of doors or drawers along s on the face |t| = u of side sd, looking inboard. */
  const run = (sd, u, items, o) => fronts(K, P, 't', sd * u, -sd, items, o);
  /** Seat cushions along s on side sd, from uIn to `back` (|t| of the backrest's front), split into pieces about `len` long. */
  const seats = (sd, uIn, s0, s1, y0, y1, back, len = 0.7) => {
    const n = Math.max(1, Math.round((s1 - s0) / len)), l = (s1 - s0) / n;
    for (let i = 0; i < n; i++) {
      const a = s0 + i * l + 0.006, b = a + l - 0.012, u1 = back(a, b);
      soft(sd * uIn, sd * u1, a, b, y0, y1, C.cushion, 0.035, walk);
      K.rod([sd * (uIn + 0.004), y1 - 0.012, a + 0.03], [sd * (uIn + 0.004), y1 - 0.012, b - 0.03], 0.006, C.gap, { seg: 4 });   // piping
    }
  };
  /** Backrests against the hull above a seat, leaning back a little; returns the |t| of their front at the seat. */
  const backs = (sd, s0, s1, y0, h, len = 0.7) => {
    const n = Math.max(1, Math.round((s1 - s0) / len)), l = (s1 - s0) / n, th = 0.14, lean = 0.16;
    for (let i = 0; i < n; i++) {
      const a = s0 + i * l + 0.008, b = a + l - 0.016, wall = hullIn(a, b, y0, y0 + h) - 0.02;
      const u = wall - th / 2 - Math.sin(lean) * h;   // foot centre, so the leaning top stays clear of the hull
      const g = new RoundedBoxGeometry(b - a, h, th, 2, 0.045);
      g.translate(0, h / 2, 0); g.rotateX(-lean); g.rotateY(sd > 0 ? -Math.PI / 2 : Math.PI / 2); g.translate(sd * u, y0, -(a + b) / 2);
      K.add(g, C.cushion);
    }
    return (a, b) => hullIn(a, b, y0, y0 + h) - 0.02 - th - Math.sin(lean) * h + 0.02;
  };

  // ---------------------------------------------------------------- companionway, engine box
  const [st0, st1] = S.stairs, n = 4, rise = (Y.cockpit - Y.sole) / (n + 1), runS = (st1 - st0) / n;
  for (let i = 0; i < n; i++) {
    const y = Y.cockpit - rise * (i + 1), s = st0 + runS * i;
    rb(K, -HW + 0.03, HW - 0.03, s, s + runS + 0.02, y - 0.035, y, C.oak, 0.008, walk);
    for (const k of [0.3, 0.6]) K.box(-HW + 0.06, HW - 0.06, s + runS * k - 0.012, s + runS * k + 0.012, y, y + 0.002, C.gap);   // non-slip strips
    K.box(-HW + 0.04, HW - 0.04, s + 0.01, s + runS, Y.sole, y - 0.035, C.lacquer);
    if (i === n - 1) K.box(-HW + 0.03, HW - 0.03, s + runS - 0.01, s + runS + 0.02, Y.sole + 0.02, Y.sole + 0.05, M.lamp);   // step light
  }
  for (const sd of [-1, 1]) tube(K, [[sd * (HW - 0.02), Y.cockpit + 0.3, st0 - 0.05], [sd * (HW - 0.02), Y.sole + 0.95, st1 + 0.05], [sd * (HW - 0.02), Y.sole + 0.95, st1 + 0.12]], 0.014, M.steel, { bend: 0.05 });
  // engine-room front behind the steps: an oak access panel either side of them
  K.quad([[-CW, Y.sole, ta + 0.02], [CW, Y.sole, ta + 0.02], [CW, Y.cockpit - 0.07, ta + 0.02], [-CW, Y.cockpit - 0.07, ta + 0.02]], C.gap, { face: [0, 0, -1] });
  for (const sd of [-1, 1]) fronts(K, P, 's', ta + 0.02, 1, [[Math.min(sd * HW, sd * (CW - 0.03)), Math.max(sd * HW, sd * (CW - 0.03)), Y.sole + 0.05, Y.cockpit - 0.1, C.oak, 'knob']], { bare: true });

  // ---------------------------------------------------------------- aft cabins
  for (const sd of [-1, 1]) {
    const [b0, b1] = S.aftBerth, y0 = Y.berth - 0.17, uIn = CW + 0.015;
    block(sd, uIn, b0, b1, Y.aftSole, y0, C.oak, C.oak);
    // drawers under the foot of the berth
    const uo = Math.min(hullIn(b1, b1 + 0.01, Y.aftSole + 0.08, y0) - 0.04, CW + 1.4), dw = (uo - CW - 0.05) / 2;
    if (dw > 0.2) fronts(K, P, 's', b1, 1, [0, 1].map((k) => { const a = sd * (CW + 0.04 + k * dw), b = sd * (CW + 0.04 + (k + 1) * dw); return [Math.min(a, b), Math.max(a, b), Y.aftSole + 0.08, y0 - 0.03, C.oak, 'slot']; }));
    const ss = range(b0 + 0.02, b1 - 0.02, 0.2), out = (s) => Math.max(uIn + 0.2, Math.min(lin(s, Y.berth), lin(s, y0)) - 0.04);
    const plan = [...ss.map((s) => [sd * (uIn + 0.02), s]), ...ss.slice().reverse().map((s) => [sd * out(s), s])];
    slab(K, sd > 0 ? plan.reverse() : plan, y0, Y.berth, M.linen, 0.035, walk);
    const mid = (uIn + out(b0 + 0.6)) / 2, w = Math.min(0.62, (out(b0 + 0.5) - uIn) / 2 - 0.04);
    soft(sd * (mid - w - 0.02), sd * (mid - 0.02), b0 + 0.06, b0 + 0.42, Y.berth, Y.berth + 0.14, M.linen, 0.06);
    soft(sd * (mid + 0.02), sd * (mid + w + 0.02), b0 + 0.06, b0 + 0.42, Y.berth, Y.berth + 0.14, M.linen, 0.06);
    pillow(K, sd > 0 ? C.accent : C.accent2, sd * mid, Y.berth + 0.08, b0 + 0.5, 0, 0.36, 0.5);
    const fo = range(b1 - 0.75, b1 - 0.04, 0.2);
    slab(K, (sd > 0 ? (x) => x.reverse() : (x) => x)([...fo.map((s) => [sd * (uIn + 0.05), s]), ...fo.slice().reverse().map((s) => [sd * (out(s) - 0.02), s])]), Y.berth - 0.005, Y.berth + 0.012, M.throw, 0.005);
    // padded headboard on the after wall, reading lights, a shelf along the hull
    soft(sd * (uIn + 0.08), sd * (out(b0) - 0.08), A0 + 0.005, A0 + 0.06, Y.berth + 0.02, Math.min(Y.berth + 0.36, Y.cockpit - 0.12), C.dark, 0.02);
    for (const k of [0.25, 0.75]) { const t = sd * mix2(uIn, out(b0), k); disc(K, [t, Y.cockpit - 0.15, A0 + 0.06], 0.03, 0.04, M.steel, [0, 0, -1], 10); }
    const sh = range(b0 + 0.1, b1 - 0.1, 0.25), ys = Y.berth + 0.33, sw = (s) => lin(s, ys) - 0.005, si = (s) => sw(s) - 0.17;
    K.band(sh.map((s) => [sd * si(s), ys, s]), sh.map((s) => [sd * sw(s), ys, s]), C.oak, up);
    K.band(sh.map((s) => [sd * si(s), ys - 0.025, s]), sh.map((s) => [sd * si(s), ys + 0.035, s]), C.dark, { face: [-sd, 0, 0] });
    // hanging locker with its door, by the cabin door
    block(sd, I.aftLocker, A1 - 0.55, A1 - 0.015, Y.aftSole, Y.seat - 0.1, C.gap, C.oak);
    run(sd, I.aftLocker, [[A1 - 0.54, A1 - 0.03, Y.aftSole + 0.06, Y.seat - 0.14, C.oak, 'sideA']], { bare: true });
    // the cabin door, hung on its forward jamb and open against the hanging locker
    leaf(K, P, [sd * (CW + 0.03), ta + 1.03], Y.aftSole + 0.01, door - 0.01, 0.6, sd > 0 ? 90 : 270, C.oak, -sd);
    lamp(sd * (CW + 0.45), ta + 0.6, roofY(ta + 0.6, CW + 0.45) - ROOF);
    lamp(sd * (CW + 0.5), (b0 + b1) / 2, Y.cockpit - 0.07);
  }

  // ---------------------------------------------------------------- second head (starboard)
  {
    const [a, b] = S.head2, v = I.vanity, sb = Y.aftSole;
    block(1, v, a + 0.05, a + 0.85, sb, Y.counter - 0.03, C.gap, C.oak);
    run(1, v, [[a + 0.06, a + 0.45, sb + 0.08, Y.counter - 0.06, C.oak, 'slot'], [a + 0.45, a + 0.84, sb + 0.08, Y.counter - 0.06, C.oak, 'slot']], { bare: true });
    slab(K, (() => { const ss = range(a + 0.04, a + 0.86, 0.2); return [...ss.map((s) => [lin(s, Y.counter) - 0.005, s]).reverse(), ...ss.map((s) => [v - 0.02, s])]; })().reverse(), Y.counter - 0.03, Y.counter, C.worktop, 0.006);
    basin(v + 0.27, a + 0.45, Y.counter);
    mixer(K, P, [v + 0.53, Y.counter, a + 0.45], [-1, 0], 0.16, 0.12);
    mirror(1, a + 0.12, Math.min(a + 0.82, firstWindow(a) - 0.06), Y.counter + 0.14, Math.min(sideTop(a) - 0.06, Y.counter + 0.62));
    toilet(CW + 0.46, b - 0.02, sb);
    // shower: hand shower on the forward bulkhead, a drain, a towel ring
    const ts = Math.min(lin(b, 1.2) - 0.25, CW + 1.05);
    K.rod([ts, sb + 0.9, b - 0.03], [ts, sb + 1.75, b - 0.03], 0.012, M.steel, { seg: 8 });
    rb(K, ts - 0.05, ts + 0.05, b - 0.05, b - 0.012, sb + 1.0, sb + 1.07, M.steel, 0.01);
    disc(K, [ts, sb + 1.55, b - 0.05], 0.045, 0.03, M.steel, [0, 0, -1], 12);
    K.box(CW + 0.55, CW + 0.75, a + 0.95, a + 1.05, sb + 0.001, sb + 0.004, M.steel);
    ring(K, [CW + 0.03, sb + 1.2, a + 0.2], 0.07, 0.006, M.steel, [1, 0, 0], 16, 4);
    leaf(K, P, [CW - 0.035, a + 0.45], Y.sole + 0.01, door - 0.01, 0.58, 180, C.oak, 1);
    lamp(CW + 0.45, (a + b) / 2, roofY((a + b) / 2, CW + 0.45) - ROOF);
  }

  /** White gloss lockers along the hull over a worktop or settee on side sd, s0..s1, with one open lit oak niche
   *  (Dufour's photos 01, 02, 05) and an LED strip under them. */
  const overhead = (sd, s0, s1, U = I.locker) => {
    const lo = Y.seat - 0.3, hi = Y.seat - 0.05;
    block(sd, U, s0, s1, lo, hi, C.gap, C.lacquer, { under: true });
    const nd = Math.max(2, Math.round((s1 - s0 - 0.05) / 0.5)), dl = (s1 - s0 - 0.05) / nd, nk = Math.floor(nd / 2);
    const items = [];
    for (let k = 0; k < nd; k++) if (k !== nk) items.push([s0 + k * dl, s0 + (k + 1) * dl, lo + 0.01, hi - 0.01, C.lacquer, 'slotB']);
    run(sd, U, items, { bare: true });
    const n0 = s0 + nk * dl, n1 = n0 + dl, nb = (s) => Math.min(lin(s, hi), lin(s, lo)) - 0.02;
    K.box(sd * (U - 0.005), sd * Math.min(nb(n0), nb(n1)), n0 + 0.01, n1 - 0.01, lo + 0.015, hi - 0.015, C.niche);
    K.box(sd * (U + 0.03), sd * (U + 0.06), s0 + 0.05, s1 - 0.05, lo - 0.004, lo, M.lamp);
  };

  // ---------------------------------------------------------------- galley, port (the 48; the 54's SALOON is built below)
  if (!L.SALOON) {
    const [a, b] = S.galley, G = I.galley, top = Y.counter, so = Y.sole;
    block(-1, G, a + 0.05, b, so, top - 0.04, C.gap, C.oak, { noTop: true });   // the worktop closes it
    // worktop with two sink bowls let into it, an oak fiddle along its front
    const sk = [[a + 0.55, a + 0.86], [a + 0.9, a + 1.15]], tA = -(G + 0.1), tB = -(G + 0.42);
    const ss = range(a + 0.03, b + 0.02, 0.2), outline = [...ss.map((s) => [-(G - 0.02), s]), ...ss.slice().reverse().map((s) => [-(lin(s, top) - 0.005), s])];
    K.prism(outline.reverse(), top - 0.04, top, C.worktop, { holes: sk.map(([s0, s1]) => [[tB, s0], [tB, s1], [tA, s1], [tA, s0]]) });
    for (const [s0, s1] of sk) bowl(tB, tA, s0, s1, top, 0.17);
    mixer(K, P, [tB - 0.08, top, (sk[0][1] + sk[1][0]) / 2], [1, 0], 0.27, 0.2);
    K.box(-(G - 0.02), -(G + 0.005), a + 0.03, b + 0.02, top, top + 0.025, C.dark);
    // ceramic hob with three burners and pan rails; the oven under it
    const h0 = a + 1.5, h1 = a + 2.1;
    K.box(tB - 0.05, tA, h0 + 0.03, h1 - 0.03, top, top + 0.006, M.appliance);
    for (const [k, r] of [[0.22, 0.075], [0.5, 0.062], [0.78, 0.075]]) burner(K, P, [(tA + tB) / 2 - 0.02, top + 0.006, h0 + (h1 - h0) * k], r);
    const ry = top + 0.05, rail = [[tA + 0.01, ry, h0 + 0.02], [tB - 0.06, ry, h0 + 0.02], [tB - 0.06, ry, h1 - 0.02], [tA + 0.01, ry, h1 - 0.02]];
    tube(K, rail, 0.006, M.steel, { closed: true, bend: 0.03, seg: 4 });
    for (const p of rail) K.rod([p[0], top, p[2]], p, 0.005, M.steel, { seg: 4 });
    // fronts: drawers aft, the sink cupboard, a pull-out, the oven with a drawer under it, the fridge forward
    const yb = so + 0.09, yt = top - 0.07, third = (yt - yb) / 3, f = [];
    for (let k = 0; k < 3; k++) f.push([a + 0.07, a + 0.5, yb + k * third, yb + (k + 1) * third, C.oak, 'slot']);
    f.push([a + 0.5, a + 0.85, yb, yt, C.oak, 'slotR'], [a + 0.85, a + 1.2, yb, yt, C.oak, 'slotL'], [a + 1.2, h0, yb, yt, C.oak, 'slot'], [h0, h1, yb, yb + 0.15, C.oak, 'slot']);
    const fridge = [h1, b - 0.02];
    if (fridge[1] - fridge[0] > 0.6) { const m = (fridge[0] + fridge[1]) / 2; f.push([fridge[0], m, yb, yt, C.oak, 'sideA'], [m, fridge[1], yb, yt, C.oak, 'side']); } else f.push([fridge[0], fridge[1], yb, yt, C.oak, 'sideA']);
    fronts(K, P, 't', -G, 1, f);
    oven(K, P, -G, 1, h0 + 0.01, h1 - 0.01, yb + 0.17, yt);
    // top-loading fridge lid in the worktop over the fridge
    K.box(tB - 0.03, tA + 0.02, fridge[0] + 0.05, fridge[1] - 0.05, top, top + 0.004, C.grey);
    K.box(tA - 0.02, tA + 0.01, (fridge[0] + fridge[1]) / 2 - 0.06, (fridge[0] + fridge[1]) / 2 + 0.06, top + 0.004, top + 0.01, M.steel);
    // lockers along the hull over the worktop: doors with grooves on their lower edge, a lit underside
    overhead(-1, a + 0.1, b - 0.05);
    // on the worktop: a bottle and a jar
    bottle(K, [tB - 0.12, top, b - 0.25], M.hullGlass, 0.3, 0.035);
    lathe(K, [tB - 0.05, top, a + 0.25], [[0, 0], [0.05, 0], [0.05, 0.12], [0.03, 0.14], [0, 0.14]], C.dark, 10);
    for (const s of [a + 0.6, a + 1.4, a + 2.1]) lamp(-(G - 0.3), s, roofY(s, G - 0.3) - ROOF);
  }

  // ---------------------------------------------------------------- saloon: L settee and table to starboard, short settee to port
  if (!L.SALOON) {
    const [a, b] = S.settee, seat = Y.sole + 0.33, st = I.settee, [x0, x1] = I.tableT, cy = seat + 0.12;
    const pa = S.galley[1] + 0.1;
    // port, forward of the galley: a sideboard at worktop height with smoked-oak drawers (photo 02, Dufour's plan)
    const sbE = b - 0.25;   // stops short of the main bulkhead, where the hull pinches in at the sole
    if (sbE - pa > 0.4) {
      block(-1, I.galley, pa, sbE, Y.sole, Y.counter - 0.03, C.gap, C.oak);
      slab(K, (() => { const ss = range(pa, sbE, 0.2); return [...ss.map((s) => [-(lin(s, Y.counter) - 0.005), s]).reverse(), ...ss.map((s) => [-(I.galley - 0.02), s])]; })(), Y.counter - 0.03, Y.counter, C.worktop, 0.006);
      let y0 = Y.sole + 0.16; while (y0 < Y.counter - 0.3 && hullIn(pa, sbE, y0, y0 + 0.02) < I.galley + 0.04) y0 += 0.02;
      const nd = 3, dh = (Y.counter - 0.1 - y0) / nd;
      run(-1, I.galley, Array.from({ length: nd }, (_, k) => [pa + 0.04, sbE - 0.04, y0 + k * dh, y0 + (k + 1) * dh - 0.01, C.dark, 'slot']), { bare: true });
    }
    overhead(1, a + 0.1, b - 0.1);
    // two upholstered pouffes inboard of the table
    for (const s of [S.table2[0] + 0.3, S.table2[0] + 0.8]) soft(I.tableT[0] - 0.55, I.tableT[0] - 0.12, s - 0.22, s + 0.22, Y.sole, Y.sole + 0.44, C.cushion, 0.06, walk);
    for (const [sd, s0] of [[1, a]]) {
      block(sd, st, s0, b, Y.sole, seat, C.gap, C.oak);
      const n2 = Math.max(1, Math.round((b - s0 - 0.6) / 0.7)), l = (b - s0 - 0.6) / n2;   // drawers, clear of the L's corner
      run(sd, st, Array.from({ length: n2 }, (_, k) => [s0 + 0.04 + k * l, s0 + 0.04 + (k + 1) * l, Y.sole + 0.08, seat - 0.03, C.oak, 'slot']), { bare: true });
      const back = backs(sd, s0 + 0.03, b - 0.04, cy, 0.46);
      seats(sd, st + 0.02, s0 + 0.02, sd > 0 ? b - 0.5 : b - 0.02, seat, cy, back);
    }
    // the L's foot: across the forward end of the starboard settee, its backrest against the main bulkhead
    K.box(x0 + 0.15, Math.min(st, lin(b, Y.sole) - 0.03), b - 0.5, b - 0.02, Y.sole, seat, C.oak);
    fronts(K, P, 's', b - 0.5, -1, [[x0 + 0.17, st - 0.02, Y.sole + 0.08, seat - 0.03, C.oak, 'slot']]);
    const fe = Math.min(st + 0.3, hullIn(b - 0.48, b - 0.04, seat, cy + 0.44) - 0.02);   // stops at the hull
    soft(x0 + 0.17, fe, b - 0.48, b - 0.2, seat, cy, C.cushion, 0.035, walk);
    soft(x0 + 0.17, fe, b - 0.19, b - 0.04, seat + 0.03, cy + 0.44, C.cushion, 0.045);
    // scatter cushions
    const sp = (sd, s, mat, k = 0.42) => pillow(K, mat, sd * (st + 0.38), cy, s, sd > 0 ? 270 : 90, k, 0.34);
    sp(1, a + 0.45, C.accent); sp(1, a + 0.95, C.accent2, 0.38); sp(1, b - 0.75, C.accent);
    pillow(K, C.accent2, (x0 + st) / 2 + 0.1, cy, b - 0.28, 180, 0.4, 0.34);
    // octagonal table (Dufour's recent saloons) on an oak plinth, with a stainless foot rail
    const [t0, t1] = S.table2, c = 0.22, yT = Y.sole + 0.74;
    const oct = [[x0 + c, t0], [x1 - c, t0], [x1, t0 + c], [x1, t1 - c], [x1 - c, t1], [x0 + c, t1], [x0, t1 - c], [x0, t0 + c]];
    slab(K, oct, yT - 0.045, yT, C.oak, 0.01);   // pale oak top (photos 01, 02)
    const xm = (x0 + x1) / 2, sm = (t0 + t1) / 2;
    rb(K, xm - 0.12, xm + 0.12, t0 + 0.35, t1 - 0.35, Y.sole, yT - 0.045, C.oak, 0.02);
    rb(K, xm - 0.2, xm + 0.2, t0 + 0.3, t1 - 0.3, Y.sole, Y.sole + 0.05, C.gap, 0.01);
    tube(K, [[xm - 0.13, Y.sole + 0.16, t0 + 0.45], [xm - 0.3, Y.sole + 0.16, t0 + 0.45], [xm - 0.3, Y.sole + 0.16, t1 - 0.45], [xm - 0.13, Y.sole + 0.16, t1 - 0.45]], 0.012, M.steel, { bend: 0.06 });
    bottle(K, [xm + 0.15, yT, sm + 0.3], M.hullGlass, 0.3, 0.035);
    if (S.mast < MB - 0.2) {   // mast compression post: a square white-lacquered column with grooves (photo 04)
      const yt = roofY(S.mast, 0) - ROOF;
      rb(K, -0.1, 0.1, S.mast - 0.1, S.mast + 0.1, Y.sole, yt, C.lacquer, 0.015);
      for (let y = Y.sole + 0.25; y < yt - 0.1; y += 0.25) K.box(-0.102, 0.102, S.mast - 0.102, S.mast + 0.102, y - 0.004, y, C.gap);
    }
    for (const s of [A1 + 0.5, (A1 + MB) / 2, MB - 1.0]) lamp(0, s, roofY(s, 0) - ROOF);
    for (const s of [t0 + 0.2, t1 - 0.1]) lamp(x1 - 0.1, s, roofY(s, x1 - 0.1) - ROOF);
    for (const s of [S.galley[1] + 0.4, MB - 0.4]) lamp(-1.0, s, roofY(s, 1.0) - ROOF);
    // the owner's door, open into the saloon against the port settee's end
    leaf(K, P, [-0.31, MB - 0.04], Y.sole + 0.01, door - 0.01, 0.62, 180, C.oak, 1);
  }


  // ---------------------------------------------------------------- the 54's saloon (L.SALOON, from Dufour's plan and photos):
  // an L galley forward to starboard (a run along the hull and a peninsula with the sink), a U settee and square table aft
  // of it, a long sofa along the port side with a sideboard forward of it and a chart counter aft, white overhead lockers
  if (L.SALOON) {
    const SL = L.SALOON, top = Y.counter, so = Y.sole, [g0, g1] = SL.galley, pen = SL.peninsula, G = SL.galleyIn;
    // run along the starboard hull, hob in it, oak fronts, worktop
    block(1, G, g0, g1, so, top - 0.04, C.gap, C.oak, { noTop: true });
    const gs = range(g0, g1, 0.2);
    K.prism([...gs.map((s) => [G - 0.02, s]), ...gs.slice().reverse().map((s) => [lin(s, top) - 0.005, s])], top - 0.04, top, C.worktop);
    const hc = Math.min((g0 + 0.7 + g1) / 2, g1 - 0.45), ht = G + 0.27;
    K.box(ht - 0.24, ht + 0.24, hc - 0.3, hc + 0.3, top, top + 0.006, M.appliance);
    for (const [k, r] of [[0.22, 0.07], [0.5, 0.058], [0.78, 0.07]]) burner(K, P, [ht, top + 0.006, hc - 0.3 + 0.6 * k], r);
    // the fronts start where the hull, coming in towards the sole forward, leaves room behind them
    let yb = so + 0.09; while (yb < top - 0.3 && hullIn(g0, g1, yb, yb + 0.02) < G + 0.04) yb += 0.02;
    const yt = top - 0.07;
    fronts(K, P, 't', G, -1, [[g0 + 0.62, hc - 0.31, yb, yt, C.oak, 'slot'], [hc - 0.31, hc + 0.31, yb, yb + 0.15, C.oak, 'slot'], [hc + 0.31, g1 - 0.03, yb, yt, C.oak, 'sideA']]);
    oven(K, P, G, -1, hc - 0.3, hc + 0.3, yb + 0.17, yt);
    // the peninsula: from the hull inboard to t = pen, across s g0..g0+0.6, with a double sink facing forward and a mixer
    const p0 = g0, p1 = g0 + 0.6;
    block(1, pen, p0, p1, so, top - 0.04, C.oak, C.oak, { noTop: true });
    K.sheet(p0 - 0.002, [[pen + 0.03, so + 0.08], [G - 0.05, so + 0.08], [G - 0.05, top - 0.07], [pen + 0.03, top - 0.07]], C.gap);
    fronts(K, P, 's', p1, 1, [[pen + 0.04, (pen + G) / 2, yb, yt, C.oak, 'slotR'], [(pen + G) / 2, G - 0.03, yb, yt, C.oak, 'slotL']]);
    const sk = [[pen + 0.12, pen + 0.42], [pen + 0.46, pen + 0.68]];
    K.prism([[pen - 0.03, p0 - 0.03], [G, p0 - 0.03], [G, p1], [pen - 0.03, p1]], top - 0.04, top, C.worktop, { holes: sk.map(([t0, t1]) => [[t0, p0 + 0.12], [t1, p0 + 0.12], [t1, p0 + 0.45], [t0, p0 + 0.45]]) });
    for (const [t0, t1] of sk) bowl(t0, t1, p0 + 0.12, p0 + 0.45, top, 0.17);
    mixer(K, P, [(sk[0][1] + sk[1][0]) / 2, top, p1 - 0.06], [0, 1], 0.27, 0.2);
    overhead(1, g0 + 0.1, g1 - 0.1, SL.lockerIn);
    for (const s of [g0 + 0.4, g1 - 0.4]) lamp(G - 0.2, s, roofY(s, G - 0.2) - ROOF);

    // starboard U settee aft of the peninsula: along the hull, with returns inboard at both ends (photo 03)
    const [u0, u1] = SL.settee, st = SL.setteeIn, rin = SL.returnIn, seat = so + 0.36, cy = seat + 0.1;
    block(1, st, u0, u1, so, seat, C.gap, C.oak);
    const back = backs(1, u0 + 0.03, u1 - 0.03, cy, 0.42);
    seats(1, st + 0.02, u0 + 0.55, u1 - 0.55, seat, cy, back);
    for (const [a, b, bk] of [[u0, u0 + 0.52, u0], [u1 - 0.52, u1, u1]]) {
      K.box(rin, Math.min(st, hullIn(a, b, so, so + 0.02) - 0.01), a, b, so, seat, C.oak);
      K.box(rin + 0.03, Math.min(st, hullIn(a, b, so, so + 0.05) - 0.03), a - 0.003, b + 0.003, so + 0.02, so + 0.05, M.lamp);   // LED under the plinth's lip
      soft(rin + 0.02, back(a, b) , a + 0.01, b - 0.01, seat, cy, C.cushion, 0.035, walk);
      const sb = bk === u0 ? [u0, u0 + 0.14] : [u1 - 0.14, u1];
      soft(rin + 0.02, st + 0.2, sb[0], sb[1], cy, cy + 0.42, C.cushion, 0.045);
    }
    const [t0, t1] = SL.tableT, [s0, s1] = SL.table, yT = so + 0.74;
    rb(K, t0, t1, s0, s1, yT - 0.04, yT, C.oak, 0.012);   // square pale oak top (folding leaves)
    K.box(t0 + 0.02, t1 - 0.02, (s0 + s1) / 2 - 0.004, (s0 + s1) / 2 + 0.004, yT, yT + 0.001, C.gap);
    K.rod([(t0 + t1) / 2, so, (s0 + s1) / 2], [(t0 + t1) / 2, yT - 0.04, (s0 + s1) / 2], 0.05, M.steel, { seg: 14 });   // chrome pedestal
    rb(K, (t0 + t1) / 2 - 0.22, (t0 + t1) / 2 + 0.22, (s0 + s1) / 2 - 0.22, (s0 + s1) / 2 + 0.22, so, so + 0.02, M.steel, 0.01);
    pillow(K, C.accent2, st + 0.35, cy, u0 + 1.0, 270, 0.4, 0.34); pillow(K, C.accent, st + 0.35, cy, u1 - 1.0, 270, 0.4, 0.34);
    overhead(1, u0 + 0.15, u1 - 0.15, SL.lockerIn);
    soft(rin - 0.5, rin - 0.08, (s0 + s1) / 2 - 0.22, (s0 + s1) / 2 + 0.22, so, so + 0.44, C.cushion, 0.06, walk);   // pouffe

    // port: a long sofa along the hull, a sideboard at worktop height forward of it, a chart counter and panel aft
    const [q0, q1] = SL.sofa, qi = SL.sofaIn;
    block(-1, qi, q0, q1, so, seat, C.gap, C.oak);
    const pb = backs(-1, q0 + 0.03, q1 - 0.03, cy, 0.42);
    seats(-1, qi + 0.02, q0 + 0.02, q1 - 0.02, seat, cy, pb);
    pillow(K, C.accent2, -(qi + 0.35), cy, q0 + 0.6, 90, 0.4, 0.34); pillow(K, C.accent, -(qi + 0.35), cy, q1 - 0.6, 90, 0.38, 0.34);
    overhead(-1, q0 + 0.1, q1 - 0.1, SL.lockerIn);
    const [d0, d1] = SL.sideboard;
    block(-1, qi, d0, d1, so, top - 0.03, C.gap, C.oak);
    const ds = range(d0, d1, 0.2);
    slab(K, [...ds.map((s) => [-(lin(s, top) - 0.005), s]).reverse(), ...ds.map((s) => [-(qi - 0.02), s])], top - 0.03, top, C.oak, 0.006);
    let yd = so + 0.08; while (yd < top - 0.3 && hullIn(d0, d1, yd, yd + 0.02) < qi + 0.04) yd += 0.02;
    run(-1, qi, [[d0 + 0.03, d1 - 0.03, yd, top - 0.06, C.oak, 'slot']], { bare: true });
    const ns = SL.chart;   // chart counter against the port room's forward wall, the switch panel and VHF over it
    block(-1, qi + 0.25, ns, q0 - 0.02, so, top + 0.1, C.oak, C.oak);
    let yc = so + 0.08; while (yc < top - 0.3 && hullIn(ns, q0, yc, yc + 0.02) < qi + 0.29) yc += 0.02;
    run(-1, qi + 0.25, [[ns + 0.03, q0 - 0.05, yc, top + 0.06, C.oak, 'sideA']], { bare: true });
    K.box(-(qi + 0.3), -Math.min(lin(ns + 0.3, top + 0.6) - 0.02, qi + 0.75), ns + 0.002, ns + 0.02, top + 0.35, top + 0.85, C.lacquer);
    K.box(-(qi + 0.4), -(qi + 0.65), ns + 0.02, ns + 0.025, top + 0.55, top + 0.78, M.black);

    // the port room: a desk along the hull with shelves over it and a stool (photo 04), its door
    if (SL.portRoom) {
      const [a, b] = S.head2, dI = Math.max(CW + 0.6, hullIn(a, b, so + 0.7, so + 0.76) - 0.55);
      block(-1, dI, a + 0.5, b - 0.05, so + 0.72, so + 0.76, C.gap, C.oak, { under: true });
      block(-1, Math.max(dI + 0.2, hullIn(a, b, Y.seat - 0.05, Y.seat + 0.2) - 0.3), a + 0.5, b - 0.05, Y.seat, Y.seat + 0.02, C.gap, C.oak, { under: true });
      soft(-(dI - 0.05), -(dI - 0.45), (a + b) / 2, (a + b) / 2 + 0.4, so, so + 0.46, C.cushion, 0.05);
      leaf(K, P, [-(CW - 0.035), a + 0.45], so + 0.01, door - 0.01, 0.58, 180, C.oak, -1);
      lamp(-(CW + 0.45), (a + b) / 2, roofY((a + b) / 2, CW + 0.45) - ROOF);
    }

    // mast compression post, downlights, the owner's door
    if (SL.post !== false && S.mast < MB - 0.2) {
      const yt2 = roofY(S.mast, 0) - ROOF;
      rb(K, -0.1, 0.1, S.mast - 0.1, S.mast + 0.1, so, yt2, C.lacquer, 0.015);
    }
    for (const s of [A1 + 0.5, (A1 + MB) / 2, MB - 1.0]) lamp(0, s, roofY(s, 0) - ROOF);
    for (const s of [q0 + 0.4, q1 - 0.4]) lamp(-1.0, s, roofY(s, 1.0) - ROOF);
    for (const s of [s0, s1]) lamp(1.0, s, roofY(s, 1.0) - ROOF);
    leaf(K, P, [-0.31, MB - 0.04], so + 0.01, door - 0.01, 0.62, 180, C.oak, 1);
  }

  // ---------------------------------------------------------------- deckhead: LED strips under the trunk windows, hatches seen from below
  for (const sd of [-1, 1]) {
    // no grab rails: YACHT's test notes the saloon has none
    const ls = range(L.TRUNK_WINDOW[0], Math.min(L.TRUNK_WINDOW[1], S.windscreen[0]), 0.2);
    K.band(ls.map((s) => [sd * (trunkHalf(s) - 0.036), sideTop(s) + 0.006, s]), ls.map((s) => [sd * (trunkHalf(s) - 0.036), sideTop(s) + 0.022, s]), M.lamp, { face: [-sd, 0, 0] });
  }
  // long recessed LED panels down each side of the saloon deckhead (photos 01, 02, 04)
  for (const sd of [-1, 1]) for (const [s0, s1] of [[A1 + 0.3, S.mast - 0.5], [S.mast + 0.4, MB - 0.3]]) {
    if (s1 - s0 < 0.4) continue;
    const ps = range(s0, s1, 0.2), u0 = 0.9, u1 = 1.12;
    K.band(ps.map((s) => [sd * u0, roofY(s, u0) - ROOF - 0.004, s]), ps.map((s) => [sd * u1, roofY(s, u1) - ROOF - 0.004, s]), M.lamp, { face: [0, -1, 0] });
  }
  for (const s of L.ROOF_HATCHES) {
    const y = roofY(s, 0) - ROOF - 0.003;
    K.quad([[-0.3, y, s - 0.3], [0.3, y, s - 0.3], [0.3, y, s + 0.3], [-0.3, y, s + 0.3]], M.darkGlass, { face: [0, -1, 0] });
    K.quad([[-0.29, y - 0.012, s - 0.29], [0.29, y - 0.012, s - 0.29], [0.29, y - 0.012, s + 0.02], [-0.29, y - 0.012, s + 0.02]], M.throw, { face: [0, -1, 0] });   // pleated blind, half drawn
    K.box(-0.29, 0.29, s + 0.02, s + 0.045, y - 0.022, y - 0.004, C.dark);
    for (const [t0, t1, s0, s1] of [[-0.34, 0.34, s - 0.34, s - 0.3], [-0.34, 0.34, s + 0.3, s + 0.34], [-0.34, -0.3, s - 0.3, s + 0.3], [0.3, 0.34, s - 0.3, s + 0.3]]) K.box(t0, t1, s0, s1, y - 0.03, y, C.oak);
  }

  // ---------------------------------------------------------------- owner's suite: shower to port, WC and basin to starboard (mirrored on the 54), island bed
  {
    const [a, b] = S.ensuite, [b0, b1] = S.bed, gw = I.ensuiteWall, fs = Y.fwdSole;
    // L.ENSUITE.mirror (the 54, Dufour's Classic Master plan): the WC and basin to port, the shower to starboard. The
    // ensuite is built as the 48 has it and then mirrored about the centreline (the hull is symmetric, so it still fits).
    mirrored(L.ENSUITE && L.ENSUITE.mirror, () => {
    // port: a shower in the forward part behind a glass screen, its tray, a rain head and a hand shower
    const sx = a + 0.55, so = (s) => Math.min(lin(s, fs + 0.1), lin(s, fs + 0.005)) - 0.01;   // the tray's foot too stays inside the hull
    K.box(-(gw + 0.5), -so(sx), sx - 0.01, sx + 0.01, fs + 0.1, fs + 1.8, M.showerGlass);   // the way in is inboard of it
    K.box(-(gw + 0.5), -so(sx), sx - 0.012, sx + 0.012, fs + 1.8, fs + 1.83, M.steel);
    K.box(-(gw + 0.02), -so(sx), sx, sx + 0.02, fs, fs + 0.07, M.wet);
    const ts = range(sx + 0.02, b - 0.02, 0.2);
    K.band(ts.map((s) => [-(gw + 0.02), fs + 0.07, s]), ts.map((s) => [-so(s), fs + 0.07, s]), M.wet, up);
    K.box(-(gw + 0.05), -(gw + 0.02), sx, b - 0.02, fs + 0.04, fs + 0.07, M.wet);
    const rx = -Math.min(gw + 0.55, (gw + so(b)) / 2), rh = Math.min(fs + 1.9, ceil(b - 0.25, Math.abs(rx)) - 0.12);
    K.rod([rx, fs + 0.8, b - 0.035], [rx, rh, b - 0.035], 0.012, M.steel, { seg: 8 });
    K.rod([rx, rh, b - 0.035], [rx, rh, b - 0.22], 0.01, M.steel, { seg: 6 });
    disc(K, [rx, rh - 0.02, b - 0.25], 0.1, 0.012, M.steel, [0, -1, 0], 16);
    rb(K, rx - 0.06, rx + 0.06, b - 0.05, b - 0.012, fs + 1.0, fs + 1.08, M.steel, 0.01);
    ring(K, [-(gw + 0.03), fs + 1.2, a + 0.3], 0.07, 0.006, M.steel, [1, 0, 0], 16, 4);
    // starboard: the WC forward, a basin unit hung on the hull aft of it, a mirror over it
    const vu = gw + 0.6;
    block(1, vu, a + 0.1, b - 0.5, Y.counter - 0.35, Y.counter - 0.03, C.gap, C.oak, { under: true });
    run(1, vu, [[a + 0.11, (a + b - 0.5) / 2, Y.counter - 0.33, Y.counter - 0.05, C.oak, 'slotB'], [(a + b - 0.5) / 2, b - 0.51, Y.counter - 0.33, Y.counter - 0.05, C.oak, 'slotB']], { bare: true });
    slab(K, (() => { const ss = range(a + 0.09, b - 0.49, 0.2); return [...ss.map((s) => [lin(s, Y.counter) - 0.005, s]).reverse(), ...ss.map((s) => [vu - 0.02, s])]; })().reverse(), Y.counter - 0.03, Y.counter, C.worktop, 0.006);
    basin(vu + 0.25, (a + b - 0.4) / 2, Y.counter);
    mixer(K, P, [vu + 0.5, Y.counter, (a + b - 0.4) / 2], [-1, 0], 0.16, 0.12);
    mirror(1, a + 0.15, Math.min(b - 0.55, firstWindow(a) - 0.06), Y.counter + 0.12, Math.min(sideTop(a) - 0.06, Y.counter + 0.6));
    {   // the WC as far outboard as the hull lets its cistern go (lower soles bring the hull in)
      const room = Math.min(lin(b - 0.04, fs + 0.01), lin(b - 0.56, fs + 0.2)) - 0.012, tW = Math.max(gw + 0.19, Math.min(gw + 0.24, room - 0.2));
      // where even that pokes through (the 54's lowered sole), the WC stands on a plinth, as on many boats
      let yW = fs; while (yW < fs + 0.25 && Math.min(lin(b - 0.04, yW + 0.01), lin(b - 0.56, yW + 0.01)) - 0.012 < tW + 0.13) yW += 0.01;
      if (yW > fs) K.box(tW - 0.14, Math.max(tW - 0.1, Math.min(tW + 0.14, lin(b - 0.62, fs + 0.005) - 0.01, lin(b - 0.02, fs + 0.005) - 0.01)), b - 0.62, b - 0.02, fs, yW, M.wet);
      toilet(tW, b - 0.02, yW, Math.min(0.2, Math.min(lin(b - 0.04, yW + 0.01), lin(b - 0.04, yW + 0.78)) - 0.012 - tW));
    }
    // doors into each, hung on the after jamb and open inwards
    for (const sd of [-1, 1]) leaf(K, P, [sd * (gw + 0.035), a + 0.27], fs + (sd < 0 ? 0.08 : 0.01), fs + 1.83, sd > 0 ? 0.54 : 0.58, sd > 0 ? 90 : 270, C.oak, sd);
    lamp(-(gw + 0.5), (a + b) / 2, ceil((a + b) / 2, gw + 0.5)); lamp(gw + 0.5, (a + b) / 2, ceil((a + b) / 2, gw + 0.5)); lamp(0, (a + b) / 2, ceil((a + b) / 2, 0));

    });

    // the island bed: oak base, mattress with rolled edges, pillows, a throw, a padded headboard on the forward bulkhead
    const ss = range(b0, b1, 0.15), wBase = (s) => Math.min(0.8, Math.max(0.02, lin(s, fs + 0.05) - 0.06)), wTop = (s) => Math.min(0.82, Math.max(0.15, lin(s, Y.fwdBerth - 0.16) - 0.04)), yM = Y.fwdBerth - 0.18;
    K.prism([...ss.map((s) => [wBase(s), s]), ...ss.slice().reverse().map((s) => [-wBase(s), s])], fs + 0.07, yM, C.oak);
    K.prism([...ss.map((s) => [Math.max(0.01, wBase(s) - 0.05), s]), ...ss.slice().reverse().map((s) => [-Math.max(0.01, wBase(s) - 0.05), s])], fs, fs + 0.07, C.gap);   // plinth, set back
    slab(K, [...ss.map((s) => [wTop(s), s]), ...ss.slice().reverse().map((s) => [-wTop(s), s])], yM, Y.fwdBerth, M.linen, 0.04, walk);
    soft(-0.62, -0.06, b1 - 0.6, b1 - 0.24, Y.fwdBerth, Y.fwdBerth + 0.15, M.linen, 0.07);
    soft(0.06, 0.62, b1 - 0.6, b1 - 0.24, Y.fwdBerth, Y.fwdBerth + 0.15, M.linen, 0.07);
    pillow(K, C.accent, -0.2, Y.fwdBerth + 0.1, b1 - 0.7, 180, 0.38, 0.55); pillow(K, C.accent2, 0.22, Y.fwdBerth + 0.1, b1 - 0.7, 180, 0.34, 0.55);
    const th = range(b0 + 0.04, b0 + 0.75, 0.15);
    slab(K, [...th.map((s) => [wTop(s) + 0.015, s]), ...th.slice().reverse().map((s) => [-wTop(s) - 0.015, s])], Y.fwdBerth - 0.04, Y.fwdBerth + 0.012, M.throw, 0.012);
    const hw = Math.min(0.85, lin(FB, Y.fwdBerth + 0.1) - 0.08);
    for (const [t0, t1] of [[-hw, -0.29], [-0.27, 0.27], [0.29, hw]]) soft(t0, t1, FB - 0.07, FB - 0.005, Y.fwdBerth + 0.02, Y.fwdBerth + 0.5, C.cushion, 0.03);
    for (const sd of [-1, 1]) {   // shelves with fiddles along the hull either side, and reading lights
      const y = Y.fwdBerth + 0.2, so2 = (s) => lin(s, y) - 0.005, si = (s) => Math.max(wTop(s) + 0.12, so2(s) - 0.22), sh = range(b0 + 0.15, b1 - 0.25, 0.2).filter((s) => so2(s) - si(s) > 0.08);
      if (sh.length < 2) continue;
      K.band(sh.map((s) => [sd * si(s), y, s]), sh.map((s) => [sd * so2(s), y, s]), C.oak, up);
      K.band(sh.map((s) => [sd * si(s), y - 0.03, s]), sh.map((s) => [sd * si(s), y + 0.04, s]), C.dark, { face: [-sd, 0, 0] });
      const ls = b1 - 0.35, lt = sd * (lin(ls, Y.fwdBerth + 0.55) - 0.04);
      lathe(K, [lt, Y.fwdBerth + 0.5, ls], [[0.02, 0], [0.035, 0.07], [0, 0.07]], C.dark, 10, [-sd, -0.4, 0]);
    }
    for (const sd of [-1, 1]) {   // white lockers along the hull over the shelves, as in the saloon (photo 08)
      const e = b0 + 1.3, U = hullIn(b0 + 0.1, e, Y.seat - 0.3, Y.seat - 0.05) - 0.34;
      if (U > 0.7) overhead(sd, b0 + 0.1, e, U);
    }
    lamp(0, (b0 + b1) / 2, ceil((b0 + b1) / 2, 0)); lamp(-0.55, b0 + 0.3, ceil(b0 + 0.3, 0.55)); lamp(0.55, b0 + 0.3, ceil(b0 + 0.3, 0.55));
  }

  // ---------------------------------------------------------------- hull windows from inside: a wide oak surround, no blind (photos 08, 10)
  for (const sd of [-1, 1]) for (const [w0, w1, y0, y1] of L.HULL_WINDOWS) {
    const at = (s, y, d) => [sd * (hb(s, y) - 0.043 - d), y, s], f = 0.07, ws = range(w0 - f, w1 + f, 0.2);
    K.band(ws.map((s) => at(s, y1, 0.012)), ws.map((s) => at(s, y1 + f, 0.012)), C.oak, { face: [-sd, 0, 0] });
    K.band(ws.map((s) => at(s, y0 - f, 0.012)), ws.map((s) => at(s, y0, 0.012)), C.oak, { face: [-sd, 0, 0] });
    for (const [s0, s1] of [[w0 - f, w0], [w1, w1 + f]]) K.band([at(s0, y0, 0.012), at(s0, y1, 0.012)], [at(s1, y0, 0.012), at(s1, y1, 0.012)], C.oak, { face: [-sd, 0, 0] });
  }

  // ---------------------------------------------------------------- helpers for the wet rooms
  /** Runs fn; if `on`, mirrors everything it added across the centreline (t -> -t), keeping the faces facing out. */
  function mirrored(on, fn) {
    if (!on) return fn();
    const before = new Map([...K.bins].map(([m, gs]) => [m, gs.length]));
    fn();
    for (const [m, gs] of K.bins) for (const g of gs.slice(before.get(m) || 0)) {
      g.scale(-1, 1, 1);
      if (g.index) { const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } ix.needsUpdate = true; }
      else for (const at of Object.values(g.attributes)) for (let i = 0; i < at.count; i += 3) for (let k = 0; k < at.itemSize; k++) { const t = at.getComponent(i + 1, k); at.setComponent(i + 1, k, at.getComponent(i + 2, k)); at.setComponent(i + 2, k, t); }
    }
  }
  /** A basin standing on a worktop: a white bowl, centre [t, s]. */
  function basin(t, s, y) {
    lathe(K, [t, y, s], [[0, 0.012], [0.13, 0.016], [0.2, 0.06], [0.215, 0.13], [0.2, 0.13], [0.185, 0.07], [0.12, 0.03], [0, 0.026]], M.ceramic, 18);
    disc(K, [t, y + 0.027, s], 0.025, 0.002, M.steel, undefined, 8);
  }
  /** WC against a bulkhead at sBack, facing aft, centred on t, standing on the sole at y. */
  function toilet(t, sBack, y, cw = 0.2) {
    const sw = Math.min(0.18, cw);
    rb(K, t - 0.11, t + 0.11, sBack - 0.42, sBack - 0.1, y, y + 0.27, M.ceramic, 0.04);
    soft(t - sw, t + sw, sBack - 0.56, sBack - 0.08, y + 0.2, y + 0.39, M.ceramic, 0.09);
    soft(t - sw + 0.002, t + sw - 0.002, sBack - 0.555, sBack - 0.085, y + 0.39, y + 0.415, M.ceramic, 0.04);
    rb(K, t - 0.2, t + cw, sBack - 0.08, sBack, y, y + 0.78, C.grey, 0.02);
    disc(K, [t, y + 0.78, sBack - 0.04], 0.03, 0.006, M.steel, undefined, 10);
  }
  /** Mirror on the hull side over a basin, in a smoked-oak frame. */
  function mirror(sd, s0, s1, y0, y1) {
    if (s1 - s0 < 0.2 || y1 - y0 < 0.2) return;
    const u = hullIn(s0, s1, y0, y1) - 0.012;
    K.quad([[sd * (u - 0.004), y0, s0], [sd * (u - 0.004), y0, s1], [sd * (u - 0.004), y1, s1], [sd * (u - 0.004), y1, s0]], M.mirror, { face: [-sd, 0, 0] });
    K.box(sd * (u - 0.001), sd * (u + 0.006), s0 - 0.025, s1 + 0.025, y0 - 0.025, y1 + 0.025, C.dark);
  }
  /** Sink bowl let into a worktop: steel sides and bottom, a drain. */
  function bowl(t0, t1, s0, s1, y, d) {
    const yb = y - 0.04 - d, q = (pts, face) => K.quad(pts, M.steel, { face });
    q([[t0, yb, s0], [t1, yb, s0], [t1, yb, s1], [t0, yb, s1]], [0, 1, 0]);
    q([[t0, yb, s0], [t0, y - 0.04, s0], [t0, y - 0.04, s1], [t0, yb, s1]], [1, 0, 0]);
    q([[t1, yb, s0], [t1, y - 0.04, s0], [t1, y - 0.04, s1], [t1, yb, s1]], [-1, 0, 0]);
    q([[t0, yb, s0], [t1, yb, s0], [t1, y - 0.04, s0], [t0, y - 0.04, s0]], [0, 0, -1]);
    q([[t0, yb, s1], [t1, yb, s1], [t1, y - 0.04, s1], [t0, y - 0.04, s1]], [0, 0, 1]);
    for (const [a, b, c, e] of [[t0 - 0.012, t1 + 0.012, s0 - 0.012, s0], [t0 - 0.012, t1 + 0.012, s1, s1 + 0.012], [t0 - 0.012, t0, s0, s1], [t1, t1 + 0.012, s0, s1]]) K.box(a, b, c, e, y, y + 0.003, M.steel);
    disc(K, [(t0 + t1) / 2, yb + 0.001, (s0 + s1) / 2], 0.03, 0.002, M.black, undefined, 10);
  }
  /** Where the first hull window that reaches past s starts (so mirrors stop short of it). */
  function firstWindow(s) { const w = L.HULL_WINDOWS.filter(([a, b]) => b > s).sort((p, q) => p[0] - q[0])[0]; return w ? Math.max(s + 0.3, w[0]) : 99; }
  function mix2(a, b, f) { return a + (b - a) * f; }
}
