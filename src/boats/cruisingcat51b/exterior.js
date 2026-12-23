// Superstructure and deck gear: coachroof and glazing, cockpit, foredeck lounge, rig. The flybridge is in flybridge.js.
// The arrangement follows the builder's descriptions and published reviews; positions are estimates (NOTES.md). Cockpit
// joinery, deck fittings and rig details are built on the Cruising cat 51's.

import * as THREE from 'three';
import { Y, sheer } from './lines.js';
import { ENTRY } from './hull.js';
import { flybridge, cockpitStairs } from './flybridge.js';
import { pillow, mattress, backrest } from '../cruisingcat51/soft.js';
import { tube, lathe, disc, ring, slab, rr, bar, loft, hatch, cushion, cushionCut, drape } from '../cruisingcat51/fittings.js';

const mirror = (half) => [...half.slice().reverse().map(([t, s]) => [-t, s]), ...half.filter(([t]) => t !== 0)];
/** The same two halves as an open ribbon: port side aft, round the front, to starboard side aft (nothing across the back). */
const around = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];

// Starboard half of the saloon glazing, aft to centreline: foot (at the sill) and head. Tall and all but upright.
const GLASS_FOOT = [[2.8, 5.74], [2.8, 7.1], [2.8, 8.5], [2.8, 9.9], [2.45, 10.6], [1.2, 11.0], [0, 11.0]];
const GLASS_HEAD = [[2.74, 5.74], [2.74, 7.1], [2.74, 8.5], [2.74, 9.82], [2.4, 10.46], [1.17, 10.83], [0, 10.83]];
// Coachroof outline (starboard half), with the eyebrow overhang.
const ROOF = [[2.98, 5.74], [2.98, 8.5], [2.97, 9.95], [2.58, 10.75], [1.27, 11.16], [0, 11.18]];

export const DOOR = [-0.74, 0.74];        // saloon door opening at the floor (t range), between the two galley counters
const BEAM = 0.46;                        // height of the moulded aft beam above the cockpit sole
const SKYLIGHTS = [[-0.95, -0.2], [0.2, 0.95]].map(([a, b]) => [[a, 9.4], [b, 9.4], [b, 10.3], [a, 10.3]]);
const BOOM = { neck: 6.35, clew: 6.6 };   // heights, over the bimini

export function buildExterior(K, M) {
  // outdoor cushions: dark slate with a piped top edge
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.cushionOut) => cushion(K, t0, t1, s0, s1, y0, y1, mat, M.welt, 0.045);

  // ------------------------------------------------------------- coachroof
  {
    const foot = around(GLASS_FOOT), head = around(GLASS_HEAD);
    const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(s) : y, s]);
    const out = { face: [0, 0, -1] }; // mid-point of these ribbons is the windscreen, facing forward
    K.band(rail(foot, (s) => sheer(s) - 0.05), rail(foot, Y.sill), M.gel2, out);
    K.window(() => K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out));
    K.band(rail(head, Y.winTop), rail(head, Y.ceil), M.gel2, out);
    foot.forEach(([t, s], i) => {
      const [ht, hs] = head[i];
      K.rod([t, Y.sill, s], [ht, Y.winTop, hs], 0.035, M.black);                // dark mullions
      if (s > 5.8 && s < 10.9) {                                               // curtains gathered at each mullion
        const d = Math.hypot(ht, hs - 8.0), ct = ht - (ht / d) * 0.1, cs = hs - ((hs - 8.0) / d) * 0.1;
        const [pt, ps] = foot[Math.max(0, i - 1)], [nt, ns] = foot[Math.min(foot.length - 1, i + 1)];
        drape(K, M.curtain, ct, cs, Y.sill - 0.02, Y.winTop + 0.1, 0.24, (Math.atan2(nt - pt, ns - ps) * 180) / Math.PI, 12);
      }
    });
    // the opening port in the middle of the windscreen: its frame and two handles
    tube(K, [[-0.5, Y.sill + 0.12, 10.985], [0.5, Y.sill + 0.12, 10.985], [0.5, Y.winTop - 0.1, 10.865], [-0.5, Y.winTop - 0.1, 10.865]], 0.014, M.black, { closed: true, bend: 0.06 });
    for (const t of [-0.3, 0.3]) K.box(t - 0.05, t + 0.05, 10.93, 10.96, Y.sill + 0.15, Y.sill + 0.18, M.black);

    // roof slab with two skylights ahead of the mast
    K.prism(mirror(ROOF), Y.ceil, Y.roof, M.gel, { walk: true, holes: SKYLIGHTS });
    for (const sk of SKYLIGHTS) {
      const [a, b] = [sk[0][0], sk[1][0]];
      K.window(() => K.quad([[a, Y.roof - 0.02, 9.4], [b, Y.roof - 0.02, 9.4], [b, Y.roof - 0.02, 10.3], [a, Y.roof - 0.02, 10.3]], M.glass));
      K.box(a, b, 9.842, 9.858, Y.roof - 0.035, Y.roof - 0.015, M.alu);
    }

    // aft bulkhead: a sliding door between the galley counters, and a window over each of them
    const bar = Y.sole + 0.95, lintel = 3.27, w0 = 0.86, w1 = 2.0, [d0, d1] = DOOR, yS = sheer(5.78) - 0.12;
    K.sheet(5.78, [[-2.8, yS], [-2.08, yS], [-2.08, Y.sole], [2.08, Y.sole], [2.08, yS], [2.8, yS], [2.8, Y.roof], [-2.8, Y.roof]], M.gel2, {
      holes: [
        [[d0, Y.sole + 0.012], [d1, Y.sole + 0.012], [d1, lintel], [d0, lintel]],
        ...[[-w1, -w0], [w0, w1]].map(([a, b]) => [[a, bar], [b, bar], [b, lintel], [a, lintel]]),
      ],
    });
    for (const [a, b] of [[-w1, -w0], [w0, w1]]) {
      K.window(() => K.quad([[a, bar, 5.78], [b, bar, 5.78], [b, lintel, 5.78], [a, lintel, 5.78]], M.glass));
      for (const t of [a, b]) K.box(t - 0.02, t + 0.02, 5.75, 5.81, bar - 0.02, lintel + 0.02, M.black);
      for (const y of [bar, lintel]) K.box(a, b, 5.75, 5.81, y - 0.02, y + 0.02, M.black);
    }
    for (const t of [d0, d1]) K.box(t - 0.015, t + 0.015, 5.74, 5.82, Y.sole, lintel, M.black);
    K.box(d0, d1 + 0.38, 5.56, 5.82, lintel, lintel + 0.05, M.black);
    K.box(d0, d1 + 0.38, 5.56, 5.79, Y.sole, Y.sole + 0.012, M.black);
    K.ajar(() => { for (const s of [5.6, 5.65, 5.7]) {                        // three leaves, slid back to starboard
      const a = d1 + 0.02, b = d1 + 0.38, y0 = Y.sole + 0.012;
      K.quad([[a, y0, s], [b, y0, s], [b, lintel, s], [a, lintel, s]], M.hullGlass);
      K.box(a - 0.02, a + 0.02, s - 0.015, s + 0.015, y0, lintel, M.black);
    } K.rod([d1 + 0.01, Y.sole + 0.85, 5.57], [d1 + 0.01, Y.sole + 1.25, 5.57], 0.012, M.steel); });
    K.shut(() => K.leaves(5.78, d0, d1, Y.sole + 0.012, lintel, 3, M.black), [0, Y.sole, 5.78]);

    // solar panels on the coachroof ahead of the sun pads
    for (const sd of [-1, 1]) K.prism([[1.1, 9.3], [2.8, 9.3], [2.8, 9.9], [2.45, 10.55], [1.25, 10.9], [1.1, 10.9]].map(([t, s]) => [sd * t, s]), Y.roof, Y.roof + 0.012, M.solar);
  }

  flybridge(K, M, cush);

  // ----------------------------------------------------------------- cockpit
  {
    const y = Y.sole, seat = y + 0.42;
    K.faces(-1.45, 1.45, 2.45, 5.74, y - 0.06, y, M.teak, ['top', 'bottom', 'aft', 'fwd'], { walk: true });   // (no sides: they would lie in the berth alcove walls below the settees)
    // port: L-shaped settee around the dining table, bar/fridge unit forward of it
    K.faces(-2.05, -1.45, 2.45, 4.9, y, seat, M.gel, ['+t', 'aft', 'top']); cush(-2.03, -1.47, 2.47, 4.88, seat, seat + 0.12);
    K.box(-1.45, -0.4, 4.35, 4.9, y, seat, M.gel); cush(-1.47, -0.42, 4.37, 4.88, seat, seat + 0.12);
    cush(-2.05, -1.9, 2.47, 4.88, seat + 0.1, seat + 0.62);
    K.box(-1.45, -0.4, 4.9, 4.96, y, seat + 0.62, M.gel); K.box(-2.05, -1.45, 4.9, 4.96, seat, seat + 0.62, M.gel);
    cush(-1.9, -0.42, 4.78, 4.9, seat + 0.1, seat + 0.6);
    cockpitStairs(K, M);
    // dining table: varnished teak top with rounded corners on two stainless pillars with round feet
    slab(K, rr(-1.38, -0.37, 2.68, 4.35, 0.07, 3), y + 0.715, y + 0.755, M.tableTop, 0.008);
    for (const s of [3.05, 3.98]) {
      lathe(K, [-0.875, y, s], [[0.13, 0], [0.13, 0.008], [0.04, 0.02], [0.03, 0.03], [0.03, 0.69], [0.07, 0.7], [0.07, 0.715], [0, 0.715]], M.steel, 12);
    }
    K.rbox(-0.33, 0.2, 2.75, 4.07, y, seat, M.gel, 0.03); cush(-0.33, 0.2, 2.75, 4.07, seat, seat + 0.12);
    K.box(0.2, 0.215, 3.35, 3.45, seat - 0.09, seat - 0.04, M.steel);                         // latch of the free-standing bench (it is a locker)
    // starboard: sun lounge along the coaming, over the head of the owner's berth (so it has no underside)
    const bed = y + 0.44;
    K.faces(1.1, 2.05, 2.45, 4.19, y, bed, M.gel, ['-t', 'aft', 'top']);
    mattress(K, M.cushionOut, rr(1.08, 2.03, 2.45, 4.18, 0.06, 3), bed, bed + 0.14);
    backrest(K, M.cushionOut, 1.12, 2.02, bed + 0.1, 3.86, 0.72, 0.3);
    // scatter cushions
    pillow(K, M.diamonds, -1.78, seat + 0.12, 4.55, 90); pillow(K, M.diamonds, -1.78, seat + 0.12, 4.1, 90, 0.38);
    pillow(K, M.diamonds, -1.78, seat + 0.12, 2.8, 90); pillow(K, M.diamonds, -0.95, seat + 0.12, 4.68, 180, 0.38);
    pillow(K, M.diamonds, 1.8, bed + 0.14, 3.7, 180); pillow(K, M.zigzag, 1.45, bed + 0.14, 3.66, 180, 0.36);
    // aft beam: one moulding from stair to stair, its ends and after side sloping in towards the top
    const top = y + BEAM, foot = [[-2.2, 0.82], [2.2, 0.82], [2.2, 1.54], [-2.2, 1.54]], rim = [[-2.08, 0.9], [2.08, 0.9], [2.08, 1.54], [-2.08, 1.54]];
    foot.forEach(([t, s], i) => {
      const j = (i + 1) % 4;
      K.quad([[t, y, s], [foot[j][0], y, foot[j][1]], [rim[j][0], top, rim[j][1]], [rim[i][0], top, rim[i][1]]], M.gel, { face: [[0, 0.1, 1], [1, 0.1, 0], [0, 0, -1], [-1, 0.1, 0]][i] });
    });
    K.quad(rim.map(([t, s]) => [t, top, s]), M.gel, { face: [0, 1, 0] });
    // ... carrying the transom bench, which runs right up to the plancha, on a stainless back rail
    const b0 = -1.82, b1 = 0.72, n = 5, w = (b1 - b0) / n;
    cush(b0, b1, 1.06, 1.56, top, top + 0.11);
    for (let i = 0; i < n; i++) cush(b0 + w * i + 0.015, b0 + w * (i + 1) - 0.015, 1.0, 1.11, top + 0.13, top + 0.52);
    for (const h of [0.26, 0.47]) K.pipe([[b0 - 0.05, top + h, 1.4], [b0 - 0.05, top + h, 0.975], [b1 - 0.04, top + h, 0.975]], 0.014, M.steel);
    K.rod([b0 - 0.05, top, 1.4], [b0 - 0.05, top + 0.47, 1.4], 0.014, M.steel);
    for (const t of [b0 - 0.05, b0 + w * 1.5, b0 + w * 3.5, b1 - 0.04]) K.rod([t, top, 0.975], [t, top + 0.47, 0.975], 0.014, M.steel);
    // plancha unit against the starboard end of the bench: teak side shelf, then the hotplate under its smoked lid
    const p0 = 0.78, p1 = 1.86, cook = y + 0.8;
    K.rbox(p0, p1, 0.98, 1.5, top - 0.02, cook, M.gel, 0.035);
    K.box(p0 - 0.02, p0 + 0.29, 0.97, 1.51, cook, cook + 0.02, M.teak);
    K.box(p0 + 0.36, p1 - 0.05, 1.02, 1.46, cook, cook + 0.012, M.steel);
    K.box(p0 + 0.39, p1 - 0.08, 1.05, 1.43, cook + 0.012, cook + 0.03, M.darkGlass);
    K.rod([p0 + 0.5, cook + 0.05, 1.4], [p1 - 0.19, cook + 0.05, 1.4], 0.01, M.steel);
    for (const t of [p0 + 0.5, p1 - 0.19]) K.rod([t, cook + 0.02, 1.4], [t, cook + 0.05, 1.4], 0.008, M.steel);
    for (const t of [p0 + 0.6, p0 + 0.78]) K.rod([t, cook - 0.12, 1.5], [t, cook - 0.12, 1.53], 0.024, M.black, { seg: 14 });   // burner knobs, on the cockpit side
    for (const sd of [-1, 1]) K.rod([sd * 3.02, sheer(2.8), 2.8], [sd * 3.02, sheer(2.8) + 0.18, 2.8], 0.09, M.black, { seg: 16, r2: 0.07 });   // sheet winches
    for (const sd of [-1]) {
      // port aft cabin: a smoked one-piece hatch, door-high in the aft face of the coaming, turning over a chamfer into a lid on deck
      const { u0, u1, s0, s1, sill } = ENTRY, a = sd * (u0 - 0.03), b = sd * (u1 + 0.03), f = s0 - 0.015;
      const path = [[y + sill, f], [sheer(s0) - 0.17, f], [sheer(s0 + 0.16) + 0.022, s0 + 0.16], [sheer(s1) + 0.022, s1 + 0.03]];   // [y, s] up and over
      for (let i = 0; i < 3; i++) {
        const [ya, sa] = path[i], [yb, sb] = path[i + 1];
        K.window(() => K.quad([[a, ya, sa], [b, ya, sa], [b, yb, sb], [a, yb, sb]], M.hullGlass));
        K.rod([a, yb, sb], [b, yb, sb], 0.009, M.black);
        for (const t of [a, b]) K.rod([t, ya, sa], [t, yb, sb], 0.011, M.black);
      }
      K.rod([a, path[0][0], f], [b, path[0][0], f], 0.011, M.black);
      for (const u of [u0 - 0.03, u1 + 0.03]) {                                         // moulded cheeks closing the chamfered corner
        K.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
          [sd * u, path[1][0], -s0, sd * u, sheer(s0), -s0, sd * u, sheer(s0 + 0.16), -(s0 + 0.16)], 3)), M.gel2);
      }
      const um = sd * (u0 + 0.14);                                                      // white pull handle and the latch under it
      K.pipe([[um, y + 0.56, f], [um, y + 0.56, f - 0.04], [um + sd * 0.2, y + 0.56, f - 0.04], [um + sd * 0.2, y + 0.56, f]], 0.013, M.gel);
      K.rod([um, y + 0.42, f], [um, y + 0.42, f - 0.025], 0.024, M.steel, { seg: 14 });
    }
    // tender platform between the hulls (slatted teak, shown raised)
    K.box(-2.15, 2.15, -0.3, 0.8, y - 0.1, y - 0.04, M.teak, { walk: true });
    K.pipe([[-2.15, y - 0.07, 0.8], [-2.15, y - 0.07, -0.3], [2.15, y - 0.07, -0.3], [2.15, y - 0.07, 0.8]], 0.022, M.steel);
  }

  // ---------------------------------------------------------- foredeck lounge
  {
    // One U of cushions on a moulded base: a sunbed across the boat with its backs against
    // the windscreen, and at each end an arm running on forward. The outer edge is one straight line from the windscreen corner out to
    // the arm's tip, and the arm's inboard edge is a diagonal, so each arm tapers from 0.7 m at the sunbed to 0.5 m at its tip.
    const y = sheer(12.0) - 0.04, seat = y + 0.3, s0 = 11.14, s1 = 12.12, s2 = 12.75;
    const out = (s) => 1.75 + (0.33 * (s - s0)) / (s2 - s0), ROOT = 1.23, TIP = 1.57;     // half-breadths: outer edge, and the arm's inboard edge at each end
    const cut = (poly, y0, y1) => cushionCut(K, poly, y0, y1, M.cushionOut, M.welt, 0.045);
    K.prism([[-out(s0), s0], [out(s0), s0], [out(s2), s2], [TIP, s2], [ROOT, s1], [-ROOT, s1], [-TIP, s2], [-out(s2), s2]], y, seat, M.gel);
    for (let i = 0; i < 4; i++) {                                         // four mattresses side by side, backs against the windscreen
      const a = -1.73 + i * 0.868, b = a + 0.85, sd = i === 0 ? -1 : 1, inner = i === 0 ? b : a;
      if (i === 1 || i === 2) cush(a, b, 11.34, 12.1, seat, seat + 0.11);
      else cut([[inner, 11.34], [sd * (out(11.34) - 0.02), 11.34], [sd * (out(12.1) - 0.02), 12.1], [inner, 12.1]], seat, seat + 0.11);   // the end ones widen forward
      cush(a, b, s0, 11.34, seat + 0.05, seat + 0.5);
    }
    for (const sd of [-1, 1]) cut([[sd * (ROOT + 0.025), s1], [sd * (out(s1) - 0.02), s1], [sd * (out(s2) - 0.02), s2 - 0.02], [sd * (TIP + 0.02), s2 - 0.02]], seat, seat + 0.11);   // the arms
    K.box(-0.42, 0.42, 12.2, 12.74, y, y + 0.34, M.gel);                  // anchor-locker lid doubles as a table
    K.box(-0.44, 0.44, 12.18, 12.76, y + 0.34, y + 0.37, M.teak);
  }

  // ------------------------------------------------------------- deck hatches
  for (const sd of [-1, 1]) {
    // (the bow locker hatch sits midway across the narrow deck there, clear of the hull edge)
    for (const [t, s, w] of [[2.88, 13.4, 0.42], [3.15, 12.67, 0.3], [3.3, 10.6, 0.5], [3.4, 8.2, 0.33], [3.4, 6.85, 0.5], [3.4, 5.1, 0.5], [3.4, 4.0, 0.33]]) {
      hatch(K, M, [sd * t, sheer(s), s], w, w, Math.atan2(sheer(s - w / 2) - sheer(s + w / 2), w));   // flush, framed hatches, following the sheer
    }
    K.box(sd * 3.9, sd * 3.98, 7.42, 7.58, sheer(7.5), sheer(7.5) + 0.06, M.steel); // chainplate
  }

  // --------------------------------------------------------------------- rig
  // White mast and boom, the mast well forward and the boom short and high over the bimini, as published; the main in a grey
  // lazy bag. Spreaders, radar, masthead and furler are typical, not measured.
  {
    const foot = [0, Y.roof, 8.95], head = [0, 23.53, 8.5];
    const at = (h) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, foot[2] + (head[2] - foot[2]) * f]; };
    const rM = (h) => 0.15 + (0.11 - 0.15) * (h - foot[1]) / (head[1] - foot[1]);   // mast radius
    K.rod(foot, head, 0.15, M.spar, { seg: 18, r2: 0.11 });
    lathe(K, foot, [[0.24, 0], [0.24, 0.03], [0.17, 0.06], [0.155, 0.16], [0, 0.16]], M.alu, 16);   // mast step casting
    for (const t of [-0.2, 0.2]) lathe(K, [t, Y.roof, 8.65], [[0.04, 0], [0.04, 0.02], [0.03, 0.04], [0.035, 0.07], [0, 0.07]], M.black, 8);   // turning blocks at the mast foot
    // masthead: crane, wind vane, light and VHF aerial
    K.box(-0.05, 0.05, 8.4, 8.9, 23.4, 23.46, M.spar);
    K.rod([0, 23.46, 8.87], [0, 23.6, 8.87], 0.008, M.black); bar(K, [0, 23.6, 8.81], [0, 23.6, 9.01], 0.012, 0.05, M.black);
    disc(K, [0, 23.46, 8.57], 0.035, 0.07, M.black, undefined, 8);
    K.rod([0.04, 23.46, 8.45], [0.04, 23.53, 8.43], 0.006, M.black, { seg: 5 });
    // radar dome on a bracket, and the deck light under the lower spreaders
    const rd = at(8.0);
    K.box(-0.06, 0.06, rd[2] + 0.13, rd[2] + 0.42, 7.85, 7.88, M.spar);
    lathe(K, [0, 7.88, rd[2] + 0.42], [[0, 0], [0.3, 0], [0.3, 0.08], [0.24, 0.2], [0.12, 0.25], [0, 0.26]], M.white, 16);
    { const d = at(9.95); K.box(-0.07, 0.07, d[2] + 0.12, d[2] + 0.2, 9.9, 10.0, M.black); }
    const neck = [0, BOOM.neck, 8.78], clew = [0, BOOM.clew, 1.75], by = (s) => neck[1] + ((clew[1] - neck[1]) * (neck[2] - s)) / (neck[2] - clew[2]);
    K.box(-0.07, 0.07, 8.76, 8.86, neck[1] - 0.12, neck[1] + 0.15, M.alu);  // gooseneck
    K.as('boom', () => {
      K.rod(neck, clew, 0.13, M.gel, { seg: 14 });                          // white boom
      lathe(K, clew, [[0, 0], [0.13, 0], [0.13, 0.05], [0.1, 0.09], [0, 0.1]], M.alu, 12, [0, 0.12, 1]);   // end cap
      K.box(-0.025, 0.025, 1.95, 2.1, by(2.0) - 0.17, by(2.0) - 0.1, M.alu);   // mainsheet block
      lathe(K, [0, by(2.02) - 0.23, 2.02], [[0, 0], [0.045, 0.01], [0.05, 0.06], [0.04, 0.1], [0, 0.11]], M.black, 10);
      for (const s of [3.0, 4.4, 5.8, 7.2]) ring(K, [0, by(s), s], 0.133, 0.008, M.alu, [0, 0.12, 1], 14, 4);   // reef-line fairleads
    });
    K.as('mainStow', () => {                                                // mainsail stowed in its lazy bag: square-sided, zipped along the top
      const ss = [8.55, 8.4, 7.6, 6.5, 5.0, 3.5, 2.5, 2.2], rings = ss.map((s, i) => {
        const end = i === 0 || i === ss.length - 1 ? 0.6 : 1, y0 = by(s) + 0.06, h = (0.5 - 0.06 * (8.55 - s) / 7) * end, w0 = 0.19 * end + 0.02, w1 = 0.16 * end + 0.02;
        return [[-w0, y0, s], [-w0 - 0.015, y0 + h * 0.45, s], [-w1, y0 + h, s], [-w1 * 0.4, y0 + h + 0.02, s], [w1 * 0.4, y0 + h + 0.02, s], [w1, y0 + h, s], [w0 + 0.015, y0 + h * 0.45, s], [w0, y0, s]];
      });
      loft(K, rings, M.canvas);
      K.band(ss.slice(1, -1).map((s, i) => [-0.012, rings[i + 1][3][1] + 0.002, s]), ss.slice(1, -1).map((s, i) => [0.012, rings[i + 1][3][1] + 0.002, s]), M.weltDark, { face: [0, 1, 0] });
    });
    for (const sd of [-1, 1]) {
      const chain = [sd * 3.95, sheer(7.5) + 0.06, 7.5], cap = at(20.7);
      const onCap = (h) => { const f = (h - chain[1]) / (cap[1] - chain[1]); return [chain[0] * (1 - f), h, chain[2] + (cap[2] - chain[2]) * f]; };
      for (const h of [10.2, 15.6]) {                                     // swept spreaders, aerofoil section, out to the cap shroud
        const root = at(h), tip = onCap(h + 0.02);
        bar(K, [sd * rM(h), h, root[2] - 0.02], tip, 0.1, 0.035, M.spar, 0.015);
        K.rod([tip[0] - sd * 0.03, h + 0.02, tip[2] + 0.01], [tip[0] + sd * 0.03, h + 0.02, tip[2] - 0.01], 0.022, M.black, { seg: 8 });
      }
      for (const top of [cap, at(10.2)]) {                                  // cap and lower shrouds on rigging screws
        const d = top.map((v, i) => v - chain[i]), L = Math.hypot(...d), p = (k) => chain.map((v, i) => v + (d[i] * k) / L);
        K.rod(p(0.02), top, 0.006, M.steel);
        K.rod(p(0.04), p(0.3), 0.011, M.steel, { seg: 8 });
        K.rod(chain, p(0.04), 0.006, M.steel, { seg: 6 });
      }
      K.as('mainStow', () => {
        K.rod([sd * 0.16, by(2.6) + 0.5, 2.6], at(13.5), 0.004, M.rope);    // lazy jacks
        K.rod([sd * 0.16, by(5.6) + 0.52, 5.6], at(13.5), 0.004, M.rope);
      });
    }
    const tack = [0, sheer(14.9) + 0.05, 14.9], hound = at(20.7);
    K.rod(tack, hound, 0.006, M.steel);
    const along = (f) => tack.map((v, i) => v + (hound[i] - v) * f), dir = hound.map((v, i) => v - tack[i]);
    K.as('jibStow', () => {
      K.rod(along(0.05), along(0.94), 0.075, M.sail, { seg: 12 });          // genoa rolled on the forestay
      tube(K, [along(0.3), along(0.5), along(0.7), along(0.9)], 0.0765, M.uv, { seg: 12 });   // grey UV strip down the leech
    });
    lathe(K, along(0.012), [[0, 0], [0.06, 0], [0.11, 0.02], [0.11, 0.08], [0.06, 0.1], [0.05, 0.16], [0.04, 0.2], [0, 0.2]], M.black, 14, [dir[0], dir[1], -dir[2]]);   // furler drum
    K.as('mainStow', () => {
      K.rod([0.04, by(2.02) - 0.3, 2.02], [0.04, Y.coam + 0.14, 1.4], 0.008, M.rope);    // mainsheet
      K.rod([-0.04, by(2.02) - 0.3, 2.02], [-0.04, Y.coam + 0.14, 1.4], 0.008, M.rope);
    });
    K.as('car_main', () => lathe(K, [0, Y.coam + 0.1, 1.4], [[0, 0], [0.045, 0.01], [0.05, 0.05], [0.04, 0.09], [0, 0.1]], M.black, 10));   // lower block on the traveller car
  }

  // ------------------------------------------------------------------ anchor at the nose of the longeron
  {
    const s = 15.7, y = sheer(14.9) + 0.06;
    K.box(-0.07, 0.07, 15.45, 15.78, y - 0.05, y + 0.02, M.steel);        // bow roller fitting
    K.rod([-0.06, y - 0.03, 15.75], [0.06, y - 0.03, 15.75], 0.035, M.black, { seg: 10 });
    K.as('anchor', () => {                        // apart, so the simulator can let it go
      bar(K, [0, y + 0.03, 15.25], [0, y - 0.05, s + 0.12], 0.04, 0.025, M.steel, 0.008);   // shank
    const tip = [0, y - 0.48, s + 0.16], c = [0, y - 0.08, s + 0.14];
    for (const sd of [-1, 1]) K.quad([c, [sd * 0.2, y - 0.2, s + 0.24], tip, [0, y - 0.16, s + 0.06]], M.steel, { face: [sd, 0, -0.3] });   // plough fluke
    for (const sd of [-1, 1]) K.quad([c, [0, y - 0.16, s + 0.06], tip, [sd * 0.2, y - 0.2, s + 0.24]], M.steel, { face: [sd, 0, 0.3] });
    });
  }
}
