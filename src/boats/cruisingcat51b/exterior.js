// Superstructure and deck gear: coachroof and glazing, cockpit, forward cockpit, rig. The flybridge is in flybridge.js.
// Positions are measured from the builder's saloon and flybridge plans and the profile drawing, details follow the brochure's
// photographs (NOTES.md). Cockpit joinery, deck fittings and rig details are built on the Cruising cat 51's.

import * as THREE from 'three';
import { spline, lerp, clamp } from '../../kit.js';
import { Y, sheer, tOut } from './lines.js';
import { WELL } from './hull.js';
import { flybridge, landings } from './flybridge.js';
import { pillow, mattress, backrest } from '../cruisingcat51/soft.js';
import { tube, lathe, disc, ring, slab, rr, bar, loft, hatch, cushion, mixer } from '../cruisingcat51/fittings.js';

const mirror = (half) => [...half.slice().reverse().map(([t, s]) => [-t, s]), ...half.filter(([t]) => t !== 0)];
/** The same two halves as an open ribbon: port side aft, round the front, to starboard side aft (nothing across the back). */
const around = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];

// Starboard half of the saloon glazing in plan, aft to centreline: upright, its corners curved.
export const GLASS = [[2.78, 5.5], [2.78, 5.9], [2.78, 6.3], [2.78, 6.72], [2.78, 7.32], [2.78, 8.4], [2.67, 8.95], [2.43, 9.4], [2.05, 9.78], [1.5, 10.03], [0.75, 10.12], [0, 10.14]];
/** Bottom of the glazing: it sweeps up at its after end over the white moulding round the stairs. */
export const sill = (s) => (s >= 7.32 ? Y.sill : s >= 6.72 ? lerp(2.36, Y.sill, (s - 6.72) / 0.6) : s >= 6.3 ? lerp(2.51, 2.36, (s - 6.3) / 0.42) : lerp(2.58, 2.51, clamp((s - 5.5) / 0.8, 0, 1)));

// Coachroof: a dome with an eyebrow all round. Half-breadth and the height of its ridge along the boat.
const ROOF0 = 6.26, wide = spline([[5.5, 2.97], [7, 2.95], [8, 2.9], [8.9, 2.78], [9.4, 2.62], [9.8, 2.36], [10.1, 1.95], [10.25, 1.55], [10.35, 1.05], [10.4, 0.5]]);
const ridge = spline([[6.2, 3.5], [7.1, 3.55], [8.2, 3.48], [9.3, 3.33], [9.9, 3.17], [10.4, 2.92]]);
/** Height of the coachroof at a point. */
export const roofY = (t, s) => Y.roof + (ridge(s) - Y.roof) * Math.pow(Math.max(0, 1 - Math.min(1, Math.abs(t) / wide(s)) ** 2.6), 0.8);
/** A panel laid on the coachroof: corners [t, s] in order, standing `h` above it. */
export function lay(K, [a, b, c, d], h, mat, side = mat) {
  const n = 7, V = (u, v, y) => { const t = lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), v), s = lerp(lerp(a[1], b[1], u), lerp(d[1], c[1], u), v); return new THREE.Vector3(t, roofY(t, s) + y, -s); };
  const f = Array.from({ length: n + 1 }, (_, k) => k / n);
  K.grid(f.map((u) => f.map((v) => V(u, v, h))), mat, { face: [0, 1, 0], walk: true });
  for (const e of [(k, y) => V(k, 0, y), (k, y) => V(1, k, y), (k, y) => V(1 - k, 1, y), (k, y) => V(0, 1 - k, y)]) {
    const m = e(0.5, 0), o = m.clone().sub(V(0.5, 0.5, 0));
    K.grid(f.map((k) => [e(k, h), e(k, -0.01)]), side, { face: [o.x, 0.01, o.z] });
  }
}

export const DOOR = [-0.5, 0.5];          // saloon door opening (t range), between fixed glass
const GLAZED = 1.28, LINTEL = 2.8;
const BOOM = { neck: 5.17, clew: 5.4 };   // heights, over the bimini

export function buildExterior(K, M) {
  // outdoor cushions: dark slate with a piped top edge
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.cushionOut) => cushion(K, t0, t1, s0, s1, y0, y1, mat, M.welt, 0.045);

  // ------------------------------------------------------------- coachroof
  {
    const path = around(GLASS), rail = (y) => path.map(([t, s]) => [t, typeof y === 'function' ? y(s) : y, s]);
    const out = { face: [0, 0, -1] }; // mid-point of these ribbons is the windscreen, facing forward
    K.band(rail((s) => sheer(s) - 0.05), rail(sill), M.gel2, out);
    K.window(() => K.band(rail(sill), rail(Y.winTop), M.glass, out));
    K.band(rail(Y.winTop), rail(Y.ceil), M.gel2, out);
    for (const [t, s] of path) if (s > 7.2 && Math.abs(t) !== 0.75) K.box(t - 0.03, t + 0.03, s - 0.03, s + 0.03, Y.sill, Y.winTop, M.black);     // dark mullions
    K.pipe(rail(sill).filter(([, , s]) => s >= 6.3), 0.016, M.black, { seg: 6 });
    // the opening port in the middle of the windscreen
    tube(K, [[-0.55, Y.sill + 0.1, 10.13], [0.55, Y.sill + 0.1, 10.13], [0.55, Y.winTop - 0.08, 10.13], [-0.55, Y.winTop - 0.08, 10.13]], 0.014, M.black, { closed: true, bend: 0.06 });

    // roof: the dome from the helm forward, turned down into the eyebrow and in under it to the head of the glass
    const F = [0.985, 0.95, 0.88, 0.76, 0.6, 0.4, 0.2, 0], rows = [ROOF0, 6.7, 7.1, 7.6, 8.1, 8.6, 9.0, 9.4, 9.7, 9.95, 10.12, 10.25, 10.33, 10.38, 10.4];
    const half = (s) => { const w = wide(s); return [[s > 10.1 ? 0 : w - 0.28, 2.715], [w - 0.03, 2.72], [w, 2.76], [w, 2.83], ...F.map((f) => [w * f, roofY(w * f, s)])]; };
    const row = (s) => { const h = half(s); return [...h.map(([t, y]) => [-t, y]), ...h.slice(0, -1).reverse()].map(([t, y]) => new THREE.Vector3(t, y, -s)); };
    K.grid(rows.map(row), M.gel, { face: [0, 1, 0], walk: true });
    const face = (s, y0) => { const h = half(s).slice(2); return [[-h[0][0], y0], ...h.map(([t, y]) => [-t, y]), ...h.slice(0, -1).reverse(), [h[0][0], y0]]; };
    K.sheet(10.4, [[-0.5, 2.72], [0.5, 2.72], [0.5, 2.9], [-0.5, 2.9]], M.gel2);
    K.sheet(ROOF0, face(ROOF0, 2.75), M.gel2);                                 // the after face, along the helm's gangway

    // solar panels let into its sides and nose, two sun pads on it, and the channel between them for the lines to the mast
    for (const sd of [-1, 1]) {
      const m = (q) => q.map(([t, s]) => [sd * t, s]);
      lay(K, m([[1.72, 7.15], [2.55, 7.15], [2.46, 8.3], [1.6, 8.3]]), 0.012, M.solar, M.black); lay(K, m([[1.58, 8.36], [2.44, 8.36], [2.12, 9.35], [1.3, 9.35]]), 0.012, M.solar, M.black);
      lay(K, m([[0.22, 7.1], [1.46, 7.1], [1.12, 9.2], [0.22, 9.2]]), 0.11, M.cushionOut, M.welt);
      tube(K, [[2.62, 7.7], [2.6, 7.8], [2.48, 9.0], [2.44, 9.1]].map(([t, s], i) => [sd * t, roofY(t, s) + (i % 3 ? 0.09 : 0), s]), 0.0125, M.steel, { bend: 0.04 });
      // genoa track and its car
      const tr = [[1.58, 7.06], [1.5, 8.04]].map(([t, s]) => [sd * (t + 0.07), roofY(t, s) + 0.03, s]);
      bar(K, tr[0], tr[1], 0.04, 0.03, M.black);
      K.as(sd > 0 ? 'car_s' : 'car_p', () => block(K, tr[0].map((v, i) => (v + tr[1][i]) / 2), M));
    }

    // aft bulkhead: glass right across between the white sides, with the door in the middle
    const b = 5.6, [d0, d1] = DOOR, y0 = Y.sole + 0.012;
    K.sheet(b, [[-1.95, Y.sole], [1.95, Y.sole], [1.95, 1.89], [2.14, 1.89], [2.14, Y.ceil], [-2.14, Y.ceil], [-2.14, 1.89], [-1.95, 1.89]], M.gel2, { holes: [[[-GLAZED, y0], [GLAZED, y0], [GLAZED, LINTEL], [-GLAZED, LINTEL]]] });
    for (const sd of [-1, 1]) {
      K.window(() => K.quad([[sd * d1, y0, b], [sd * GLAZED, y0, b], [sd * GLAZED, LINTEL, b], [sd * d1, LINTEL, b]], M.hullGlass));
      for (const t of [d1, GLAZED]) K.box(sd * t - 0.025, sd * t + 0.025, b - 0.03, b + 0.03, Y.sole, LINTEL, M.black);
    }
    K.box(-GLAZED, GLAZED, b - 0.06, b + 0.03, LINTEL, LINTEL + 0.05, M.black); K.box(-GLAZED, GLAZED, b - 0.06, b + 0.03, Y.sole, y0, M.black);
    K.ajar(() => {                                                             // two leaves, slid apart in front of the fixed glass
      for (const sd of [-1, 1]) {
        const a = sd * (d1 + 0.02), c = sd * (d1 + 0.54);
        K.quad([[a, y0, b - 0.045], [c, y0, b - 0.045], [c, LINTEL, b - 0.045], [a, LINTEL, b - 0.045]], M.hullGlass);
        for (const t of [a, c]) K.box(t - 0.02, t + 0.02, b - 0.06, b - 0.03, y0, LINTEL, M.black);
        K.rod([a, Y.sole + 0.9, b - 0.075], [a, Y.sole + 1.2, b - 0.075], 0.012, M.steel);
      }
    });
    K.shut(() => K.leaves(b, d0, d1, y0, LINTEL, 2, M.black), [0, Y.sole, b]);
    K.pic(M.grate, [0, Y.sole + 0.004, 5.33], [0, 1, 0], 1.54, 0.38, [0, 0, -1]);   // teak grating at the door
  }

  flybridge(K, M, cush);
  landings(K, M);

  // ----------------------------------------------------------------- cockpit
  {
    const y = Y.sole, seat = y + 0.33, sh = seat + 0.12, back = seat + 0.62;
    const deck = [[-1.88, 2.84], [1.1, 2.84], [1.06, 5.6], [-0.95, 5.6], [-0.95, 4.93], [-1.22, 4.93], [-1.22, 2.84]];
    K.prism([...deck.slice(1, -1), [-1.22, 2.84]], y - 0.05, y - 0.012, M.gel);
    K.quad([[-1.22, y, 2.84], [1.1, y, 2.84], [1.1, y, 5.6], [-1.22, y, 5.6]], M.teak, { face: [0, 1, 0], walk: true });
    // port: a straight settee along the coaming, its after corner rounded (no underside: the aft cabin's berth passes below)
    K.faces(-1.88, -1.22, 2.92, 4.93, y, seat, M.gel, ['+t', 'aft', 'top']);
    slab(K, rr(-1.86, -1.19, 2.88, 4.92, [0.04, 0.22, 0.03, 0.03], 4), seat, sh, M.cushionOut, 0.035);
    for (const [a, b] of [[2.9, 3.9], [3.92, 4.92]]) cush(-1.88, -1.72, a, b, sh - 0.02, back);
    // folding table: two varnished leaves with a joint, rounded corners, on two steel legs with round feet
    for (const [a, b] of [[-1.13, -0.67], [-0.66, -0.2]]) slab(K, rr(a, b, 3.0, 4.24, a < -1 ? [0.05, 0, 0, 0.05] : [0, 0.05, 0.05, 0], 3), y + 0.7, y + 0.74, M.tableTop, 0.008);
    for (const s of [3.3, 3.94]) {
      lathe(K, [-0.665, y, s], [[0.15, 0], [0.15, 0.008], [0.045, 0.02], [0.034, 0.03], [0.034, 0.67], [0.08, 0.69], [0.08, 0.7], [0, 0.7]], M.steel, 14);
      K.box(-0.72, -0.61, s - 0.02, s + 0.02, y + 0.741, y + 0.744, M.steel);
    }
    // three folding chairs on the open side
    for (const s of [3.22, 3.68]) {
      const a = -0.3, b = 0.16, f = [[a, s - 0.21], [b, s - 0.21], [a, s + 0.21], [b, s + 0.21]];
      for (const ds of [-0.21, 0.21]) { K.rod([a, y, s + ds], [b, y + 0.44, s + ds], 0.011, M.wire, { seg: 6 }); K.rod([b, y, s + ds], [a, y + 0.44, s + ds], 0.011, M.wire, { seg: 6 }); K.rod([b, y + 0.44, s + ds], [b + 0.07, y + 0.88, s + ds], 0.011, M.wire, { seg: 6 }); K.rod([a, y + 0.64, s + ds], [b + 0.04, y + 0.64, s + ds], 0.012, M.wire, { seg: 6 }); K.rod([a, y + 0.44, s + ds], [a, y + 0.64, s + ds], 0.011, M.wire, { seg: 6 }); }
      K.box(f[0][0], f[1][0], s - 0.2, s + 0.2, y + 0.43, y + 0.445, M.taupe);
      K.quad([[b + 0.03, y + 0.62, s - 0.2], [b + 0.03, y + 0.62, s + 0.2], [b + 0.07, y + 0.88, s + 0.2], [b + 0.07, y + 0.88, s - 0.2]], M.taupe, { face: [-1, 0.1, 0] });
      K.quad([[b + 0.032, y + 0.62, s - 0.2], [b + 0.032, y + 0.62, s + 0.2], [b + 0.072, y + 0.88, s + 0.2], [b + 0.072, y + 0.88, s - 0.2]], M.taupe, { face: [1, -0.1, 0] });
    }
    // starboard: a deeper settee, then the wet bar with a sink and an ice maker against the bulkhead
    K.faces(0.9, 1.88, 2.92, 4.43, y, seat, M.gel, ['-t', 'aft', 'top']);
    slab(K, rr(0.85, 1.8, 2.88, 4.42, [0.24, 0.04, 0.03, 0.12], 4), seat, sh, M.cushionOut, 0.035);
    for (const [a, b] of [[2.9, 3.65], [3.67, 4.42]]) cush(1.68, 1.88, a, b, sh - 0.02, back);
    K.box(1.8, 1.88, 2.92, 4.43, seat, sh, M.gel);
    const top = y + 0.92;
    K.faces(1.07, 1.89, 4.44, 5.57, y, top - 0.035, M.gel, ['-t', 'aft', 'fwd']);
    slab(K, rr(1.05, 1.89, 4.42, 5.57, [0.03, 0, 0, 0.03], 2), top - 0.035, top, M.taupe, 0.01);
    for (const [a, b] of [[4.48, 5.0], [5.02, 5.54]]) { K.faces(1.066, 1.07, a, b, y + 0.08, top - 0.07, M.gap, ['-t']); K.faces(1.058, 1.066, a + 0.006, b - 0.006, y + 0.086, top - 0.076, M.gel, ['-t', 'aft', 'fwd', 'top']); K.box(1.045, 1.058, b - 0.07, b - 0.03, y + 0.6, y + 0.72, M.steel); }
    slab(K, rr(1.15, 1.53, 5.04, 5.42, 0.05, 3), top, top + 0.003, M.steel, 0.001); mixer(K, M, [1.6, top, 5.3], [-1, 0], 0.24, 0.18);
    // scatter cushions
    pillow(K, M.diamonds, -1.66, sh, 3.2, 90); pillow(K, M.zigzag, -1.66, sh, 4.6, 90, 0.38);
    pillow(K, M.diamonds, 1.62, sh, 4.15, 270); pillow(K, M.zigzag, 1.62, sh, 3.4, 270, 0.4);
    // after beam: a white moulding bowed aft, from side to side, with the couch in its middle
    const cap = y + 0.42, plan = (d) => [[-2.2 + d, 2.28], [-2.24 + d, 1.45 + d], [-1.9, 1.24 + d], [-0.9, 1.17 + d], [0, 1.155 + d], [0.9, 1.17 + d], [1.9, 1.24 + d], [2.24 - d, 1.45 + d], [2.2 - d, 2.28]];
    slab(K, plan(0), Y.sole - 0.06, cap, M.gel, 0.05, { seg: 3 });
    const bk = [[-2.1, 1.62], [-2.05, 1.42], [-1.4, 1.3], [0, 1.24], [1.4, 1.3], [2.05, 1.42], [2.1, 1.62], [1.4, 1.53], [0, 1.5], [-1.4, 1.53]];
    slab(K, bk, cap - 0.06, cap + 0.36, M.gel, 0.04, { seg: 3 });              // its back
    for (let i = 0; i < 3; i++) { const a = -1.35 + i * 0.907, b = a + 0.89; cush(a, b, 1.56, 2.26, cap, cap + 0.12); cush(a, b, 1.47, 1.64, cap + 0.1, cap + 0.52); }
    pillow(K, M.diamonds, -0.9, cap + 0.12, 1.74, 0); pillow(K, M.sprigs, 0.55, cap + 0.12, 1.74, 0, 0.4); pillow(K, M.zigzag, 0.95, cap + 0.12, 1.78, 0, 0.36);
    for (const sd of [-1, 1]) K.rod([sd * 1.95, cap, 1.85], [sd * 1.95, 3.24, 1.85], 0.045, M.spar, { seg: 14 });   // roof posts
    // bathing platform between the hulls, slatted teak, on two steel arms (it goes down into the water)
    const py = 0.56;
    for (const [a, b] of [[-1.68, -1.13], [-1.09, 1.09], [1.13, 1.68]]) {
      for (let s = a; s < b - 0.03; s += 0.105) K.box(s, Math.min(b, s + 0.075), 0.02, 1.12, py - 0.03, py, M.teak);
      for (const s of [0.14, 0.92]) K.box(a, b, s, s + 0.07, py - 0.07, py - 0.03, M.gel);
    }
    K.box(-1.7, 1.7, 1.12, 1.24, py - 0.07, py, M.gel, { walk: true });
    K.quad([[-1.68, py + 0.002, 0.02], [1.68, py + 0.002, 0.02], [1.68, py + 0.002, 0.03], [-1.68, py + 0.002, 0.03]], M.teak, { face: [0, 1, 0], walk: true });
    for (const sd of [-1, 1]) bar(K, [sd * 1.0, py - 0.05, 0.9], [sd * 1.0, 0.66, 1.34], 0.08, 0.05, M.steel);
  }

  // ---------------------------------------------------------- forward cockpit
  {
    // Let into the foredeck: seats across the front of the saloon and down both sides, a teak well, and the windlass locker as a table.
    const y = WELL.y, seat = 1.8, u = WELL.u, [a, b] = [WELL.s0, WELL.s1], yD = sheer(11);
    K.prism([[-1.95, 9.8], [1.95, 9.8], [u, a], [-u, a]], sheer(10) - 0.05, sheer(10) + 0.001, M.gel, { walk: true });   // the strip under the glass
    K.box(-u, u, a, b, y - 0.05, y - 0.01, M.gel);
    K.box(-0.8, 0.8, 11.1, b, y - 0.01, y, M.teak, { walk: true });
    for (const sd of [-1, 1]) K.quad([[sd * u, y, a], [sd * u, y, b], [sd * u, yD, b], [sd * u, yD, a]], M.gel, { face: [-sd, 0, 0] });
    K.quad([[-u, y, a], [u, y, a], [u, yD, a], [-u, yD, a]], M.gel, { face: [0, 0, -1] });
    K.box(-u, u, b - 0.1, b, y, sheer(b), M.gel, { walk: true });
    K.prism([[-1.78, a], [1.78, a], [1.78, 12.0], [0.81, 12.0], [0.81, 11.16], [-0.81, 11.16], [-0.81, 12.0], [-1.78, 12.0]], y, seat, M.gel, { walk: true });
    for (let i = 0; i < 4; i++) { const p = -1.76 + i * 0.882, q = p + 0.868; cush(p, q, 10.55, 11.14, seat, seat + 0.12); cush(p, q, 10.38, 10.56, seat + 0.06, seat + 0.5); }
    for (const sd of [-1, 1]) cush(sd * 0.83, sd * 1.76, 11.16, 11.98, seat, seat + 0.12);
    K.box(-0.3, 0.3, 11.56, b - 0.02, y, y + 0.4, M.gel); K.box(-0.33, 0.33, 11.53, b, y + 0.4, y + 0.43, M.teak);
    pillow(K, M.diamonds, -1.2, seat + 0.12, 10.68, 0); pillow(K, M.sprigs, 1.1, seat + 0.12, 10.68, 0, 0.4);
  }

  // ------------------------------------------------------------- deck hatches
  for (const sd of [-1, 1]) for (const [t, s, w] of [[2.72, 13.14, 0.5], [2.66, 12.0, 0.5], [3.2, 9.28, 0.36], [3.2, 7.97, 0.36], [3.2, 6.63, 0.36], [3.2, 4.3, 0.53]]) {
    hatch(K, M, [sd * t, sheer(s), s], w, w, Math.atan2(sheer(s - w / 2) - sheer(s + w / 2), w));   // flush, framed hatches, following the sheer
  }

  // --------------------------------------------------------------------- rig
  // Mast, boom, stays, shrouds and sails from the profile drawing: the mast stands on the coachroof ahead of the saloon and
  // rakes aft, and the shrouds run a long way aft to plates on the topsides, so there are no spreaders to them. One pair of
  // straight spreaders under the radar carries the wires that stiffen the mast (brochure; their height is by eye). The masthead
  // and furler are typical, not measured.
  {
    const foot = [0, roofY(0, 9.85), 9.85], head = [0, 23.53, 8.22];
    const at = (h) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, foot[2] + (head[2] - foot[2]) * f]; };
    const rM = (h) => 0.15 + (0.11 - 0.15) * (h - foot[1]) / (head[1] - foot[1]);   // mast radius
    K.rod(foot, head, 0.15, M.spar, { seg: 18, r2: 0.11 });
    lathe(K, foot, [[0.24, 0], [0.24, 0.03], [0.17, 0.06], [0.155, 0.16], [0, 0.16]], M.alu, 16);   // mast step casting
    for (const t of [-0.2, 0.2]) lathe(K, [t, roofY(t, 9.6) - 0.01, 9.6], [[0.04, 0], [0.04, 0.02], [0.03, 0.04], [0.035, 0.07], [0, 0.07]], M.black, 8);   // turning blocks at the mast foot
    // masthead: crane, wind vane, light and VHF aerial
    K.box(-0.05, 0.05, 8.12, 8.62, 23.4, 23.46, M.spar);
    K.rod([0, 23.46, 8.59], [0, 23.6, 8.59], 0.008, M.black); bar(K, [0, 23.6, 8.53], [0, 23.6, 8.73], 0.012, 0.05, M.black);
    disc(K, [0, 23.46, 8.29], 0.035, 0.07, M.black, undefined, 8);
    K.rod([0.04, 23.46, 8.17], [0.04, 23.53, 8.15], 0.006, M.black, { seg: 5 });
    // radar dome on a bracket, and the deck light under the lower spreaders
    const rd = at(11.4);
    K.box(-0.06, 0.06, rd[2] + 0.13, rd[2] + 0.42, 11.25, 11.28, M.spar);
    lathe(K, [0, 11.28, rd[2] + 0.42], [[0, 0], [0.3, 0], [0.3, 0.08], [0.24, 0.2], [0.12, 0.25], [0, 0.26]], M.white, 16);
    { const d = at(9.6); K.box(-0.07, 0.07, d[2] + 0.12, d[2] + 0.2, 9.55, 9.65, M.black); }
    const neck = [0, BOOM.neck, 9.5], clew = [0, BOOM.clew, 1.65], by = (s) => neck[1] + ((clew[1] - neck[1]) * (neck[2] - s)) / (neck[2] - clew[2]);
    K.box(-0.07, 0.07, 9.48, 9.6, neck[1] - 0.12, neck[1] + 0.15, M.alu);  // gooseneck
    K.as('boom', () => {
      K.rod(neck, clew, 0.13, M.gel, { seg: 14 });                          // white boom
      lathe(K, clew, [[0, 0], [0.13, 0], [0.13, 0.05], [0.1, 0.09], [0, 0.1]], M.alu, 12, [0, 0.12, 1]);   // end cap
      K.box(-0.025, 0.025, 2.0, 2.15, by(2.07) - 0.17, by(2.07) - 0.1, M.alu);   // mainsheet block
      lathe(K, [0, by(2.07) - 0.23, 2.07], [[0, 0], [0.045, 0.01], [0.05, 0.06], [0.04, 0.1], [0, 0.11]], M.black, 10);
      for (const s of [3.0, 4.6, 6.2, 7.8]) ring(K, [0, by(s), s], 0.133, 0.008, M.alu, [0, 0.12, 1], 14, 4);   // reef-line fairleads
    });
    K.as('mainStow', () => {                                                // mainsail stowed in its lazy bag: square-sided, zipped along the top
      const ss = [9.3, 9.1, 8.2, 7.0, 5.4, 3.7, 2.5, 2.1], rings = ss.map((s, i) => {
        const end = i === 0 || i === ss.length - 1 ? 0.6 : 1, y0 = by(s) + 0.06, h = (0.5 - 0.06 * (9.3 - s) / 7.2) * end, w0 = 0.19 * end + 0.02, w1 = 0.16 * end + 0.02;
        return [[-w0, y0, s], [-w0 - 0.015, y0 + h * 0.45, s], [-w1, y0 + h, s], [-w1 * 0.4, y0 + h + 0.02, s], [w1 * 0.4, y0 + h + 0.02, s], [w1, y0 + h, s], [w0 + 0.015, y0 + h * 0.45, s], [w0, y0, s]];
      });
      loft(K, rings, M.bag);
      K.band(ss.slice(1, -1).map((s, i) => [-0.012, rings[i + 1][3][1] + 0.002, s]), ss.slice(1, -1).map((s, i) => [0.012, rings[i + 1][3][1] + 0.002, s]), M.weltDark, { face: [0, 1, 0] });
    });
    for (const sd of [-1, 1]) {
      const chain = [sd * (tOut(5.2, 1.76) + 0.01), 1.76, 5.2], in3 = [sd * rM(12), 0, 0];
      const shroud = (from, top, r = 0.006) => {                            // on its rigging screw
        const d = top.map((v, i) => v - from[i]), L = Math.hypot(...d), p = (k) => from.map((v, i) => v + (d[i] * k) / L);
        K.rod(p(0.02), top, r, M.steel); K.rod(p(0.08), p(0.42), 0.012, M.steel, { seg: 8 }); K.rod(from, p(0.08), 0.007, M.steel, { seg: 6 });
      };
      for (const h of [19.0, 14.9]) { const m = at(h); shroud([chain[0], chain[1], chain[2] + (h > 15 ? -0.05 : 0.05)], [m[0] + in3[0], m[1], m[2]]); }
      // diamonds: one pair of straight spreaders, their wires from the hounds down to the gooseneck
      const root = at(10.9), tip = [sd * 1.05, 10.93, root[2] + 0.04];
      bar(K, [sd * rM(10.9), 10.9, root[2] + 0.04], tip, 0.1, 0.035, M.spar, 0.015);
      K.rod([tip[0] - sd * 0.03, 10.93, tip[2]], [tip[0] + sd * 0.03, 10.93, tip[2]], 0.022, M.black, { seg: 8 });
      for (const h of [18.6, 5.9]) { const m = at(h); K.rod(tip, [sd * rM(h), h, m[2] + 0.04], 0.005, M.steel, { seg: 6 }); }
      K.as('mainStow', () => {
        K.rod([sd * 0.16, by(2.6) + 0.5, 2.6], at(13.5), 0.004, M.rope);    // lazy jacks
        K.rod([sd * 0.16, by(5.6) + 0.52, 5.6], at(13.5), 0.004, M.rope);
      });
    }
    const tack = [0, 1.86, 14.62], hound = [0, 19.9, at(19.9)[2] + rM(19.9)];
    K.rod(tack, hound, 0.006, M.steel);
    const along = (f) => tack.map((v, i) => v + (hound[i] - v) * f), dir = hound.map((v, i) => v - tack[i]);
    K.as('jibStow', () => {
      K.rod(along(0.05), along(0.94), 0.075, M.sail, { seg: 12 });          // genoa rolled on the forestay
      tube(K, [along(0.3), along(0.5), along(0.7), along(0.9)], 0.0765, M.uv, { seg: 12 });   // grey UV strip down the leech
    });
    lathe(K, along(0.012), [[0, 0], [0.06, 0], [0.11, 0.02], [0.11, 0.08], [0.06, 0.1], [0.05, 0.16], [0.04, 0.2], [0, 0.2]], M.black, 14, [dir[0], dir[1], -dir[2]]);   // furler drum
    K.as('mainStow', () => {
      K.rod([0.04, by(2.07) - 0.3, 2.07], [0.04, Y.coam + 0.14, 2.07], 0.008, M.rope);    // mainsheet
      K.rod([-0.04, by(2.07) - 0.3, 2.07], [-0.04, Y.coam + 0.14, 2.07], 0.008, M.rope);
    });
    K.as('car_main', () => lathe(K, [0, Y.coam + 0.1, 2.07], [[0, 0], [0.045, 0.01], [0.05, 0.05], [0.04, 0.09], [0, 0.1]], M.black, 10));   // lower block on the traveller car
  }

  // ------------------------------------------------------------------ bowsprit fitting and anchor
  {
    const s = 14.95, y = sheer(14.6) - 0.36;      // it stows under the beam, below the longeron
    lathe(K, [0, 1.71, 15.5], [[0, 0], [0.05, 0], [0.09, 0.02], [0.09, 0.07], [0.05, 0.09], [0.04, 0.16], [0, 0.16]], M.black, 14);   // furler for the light sail
    K.box(-0.07, 0.07, 14.62, 15.02, y - 0.05, y + 0.14, M.steel);        // bow roller fitting
    K.rod([-0.06, y - 0.03, 15.0], [0.06, y - 0.03, 15.0], 0.035, M.black, { seg: 10 });
    K.as('anchor', () => {                        // apart, so the simulator can let it go
      bar(K, [0, y + 0.03, 14.4], [0, y - 0.05, s + 0.12], 0.04, 0.025, M.steel, 0.008);   // shank
    const tip = [0, y - 0.48, s + 0.16], c = [0, y - 0.08, s + 0.14];
    for (const sd of [-1, 1]) K.quad([c, [sd * 0.2, y - 0.2, s + 0.24], tip, [0, y - 0.16, s + 0.06]], M.steel, { face: [sd, 0, -0.3] });   // plough fluke
    for (const sd of [-1, 1]) K.quad([c, [0, y - 0.16, s + 0.06], tip, [sd * 0.2, y - 0.2, s + 0.24]], M.steel, { face: [sd, 0, 0.3] });
    });
  }
}

/** A sheet block on its car. */
function block(K, [t, y, s], M) {
  K.box(t - 0.035, t + 0.035, s - 0.07, s + 0.07, y + 0.01, y + 0.05, M.alu);
  K.rod([t - 0.02, y + 0.09, s], [t + 0.02, y + 0.09, s], 0.04, M.black, { seg: 12 });
}
