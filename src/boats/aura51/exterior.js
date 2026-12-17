// Superstructure and deck gear: coachroof and glazing, cockpit, hardtop,
// lounge deck, helm station, foredeck lounge, rig.
// Plan positions are traced from the builder's deck and saloon/cockpit plans;
// the arrangement of the helm, lounge deck and cockpit was then corrected
// against the builder's 360-degree photo tour. The saloon door, aft-cabin
// hatches, daybed, transom bench and plancha were corrected again from the
// saloon/cockpit plan and press photographs of the boat. The bench and plancha
// follow the photographs: the plan shows a gap between them that the boat has not.

import * as THREE from 'three';
import { Y, sheer } from './lines.js';
import { ENTRY } from './hull.js';
import { pillow, mattress, backrest } from './soft.js';

const mirror = (half) => [...half.slice().reverse().map(([t, s]) => [-t, s]), ...half.filter(([t]) => t !== 0)];
/** The same two halves as an open ribbon: port side aft, round the front, to starboard side aft (nothing across the back). */
const around = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];

// Starboard half of the saloon glazing, aft to centreline: foot (at the sill) and head.
const GLASS_FOOT = [[2.76, 5.74], [2.76, 7.0], [2.76, 8.4], [2.76, 9.75], [2.6, 9.9], [0.9, 10.5], [0, 10.5]];
const GLASS_HEAD = [[2.7, 5.74], [2.7, 7.0], [2.7, 8.4], [2.68, 9.25], [2.5, 9.42], [0.85, 9.9], [0, 9.9]];
// Coachroof outline (starboard half), with the eyebrow overhang.
const ROOF = [[3.0, 5.74], [3.0, 7.0], [2.97, 8.0], [2.9, 9.0], [2.8, 9.5], [2.62, 9.75], [0.95, 10.22], [0, 10.22]];

export const DOOR = [-1.47, 1.05];        // saloon door opening at the floor (t range): from the galley counter to the helm stairs
export const HATCH = [-2.32, DOOR[0]];    // ... and where it carries on over the end of the galley counter
const BEAM = 0.46;                        // height of the moulded aft beam above the cockpit sole
export const SKYLIGHTS = [[-0.75, -0.12], [0.12, 0.75]].map(([a, b]) => [[a, 7.62], [b, 7.62], [b, 9.35], [a, 9.35]]);

export function buildExterior(K, M) {
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.cushionOut) => K.rbox(t0, t1, s0, s1, y0, y1, mat, 0.045);

  // ------------------------------------------------------------- coachroof
  {
    const foot = around(GLASS_FOOT), head = around(GLASS_HEAD);
    const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(s) : y, s]);
    const out = { face: [0, 0, -1] }; // mid-point of these ribbons is the windscreen, facing forward
    K.band(rail(foot, (s) => sheer(s) - 0.03), rail(foot, Y.sill), M.gel2, out);
    K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out);
    K.band(rail(head, Y.winTop), rail(head, Y.ceil), M.gel2, out);
    foot.forEach(([t, s], i) => {
      const [ht, hs] = head[i];
      K.rod([t, Y.sill, s], [ht, Y.winTop, hs], 0.03, M.black);                 // dark mullions
      if (s > 5.8 && s < 10.4) {                                               // curtains gathered at each mullion
        const d = Math.hypot(ht, hs - 7.6), ct = ht - (ht / d) * 0.09, cs = hs - ((hs - 7.6) / d) * 0.09;
        K.rbox(ct - 0.08, ct + 0.08, cs - 0.05, cs + 0.05, Y.sill + 0.02, Y.winTop + 0.06, M.curtain, 0.04);
      }
    });

    // roof slab with the two long skylights either side of the centre spine
    K.prism(mirror(ROOF), Y.ceil, Y.roof, M.gel, { walk: true, holes: SKYLIGHTS });
    for (const sk of SKYLIGHTS) {
      const [a, b] = [sk[0][0], sk[1][0]];
      K.quad([[a, Y.roof - 0.02, 7.62], [b, Y.roof - 0.02, 7.62], [b, Y.roof - 0.02, 9.35], [a, Y.roof - 0.02, 9.35]], M.glass);
      for (const s of [8.2, 8.78]) K.box(a, b, s - 0.02, s + 0.02, Y.ceil + 0.02, Y.roof - 0.01, M.black);
    }

    // aft bulkhead: one wide opening to the cockpit, down to the sole between the galley counter and the
    // helm stairs and down to counter height over the galley; a fixed pane outboard of it to port
    const bar = Y.sole + 0.93, lintel = 3.05, pane = [-2.67, HATCH[0] - 0.05], [d0, d1] = DOOR;
    K.sheet(5.78, [[-2.76, Y.sole], [2.76, Y.sole], [2.76, Y.roof], [-2.76, Y.roof]], M.gel2, {
      holes: [
        [[d0, Y.sole + 0.012], [d1, Y.sole + 0.012], [d1, lintel], [HATCH[0], lintel], [HATCH[0], bar], [d0, bar]],
        [[pane[0], bar], [pane[1], bar], [pane[1], lintel], [pane[0], lintel]],
      ],
    });
    K.quad([[pane[0], bar, 5.78], [pane[1], bar, 5.78], [pane[1], lintel, 5.78], [pane[0], lintel, 5.78]], M.glass);
    K.box(pane[0] - 0.04, pane[0], 5.74, 5.82, bar, lintel, M.black);       // black frame: pane, mullion, jambs, head and sill
    K.box(pane[1], HATCH[0], 5.74, 5.82, bar, lintel, M.black);
    K.box(d0 - 0.03, d0, 5.74, 5.82, Y.sole, bar, M.black);
    K.box(d1, d1 + 0.03, 5.74, 5.82, Y.sole, lintel, M.black);
    K.box(pane[0] - 0.04, d1 + 0.39, 5.56, 5.82, lintel, lintel + 0.05, M.black);
    K.box(d0, d1 + 0.39, 5.56, 5.79, Y.sole, Y.sole + 0.012, M.black);
    // the three sliding panels, pushed right back into their pocket behind the helm stairs
    for (const s of [5.6, 5.65, 5.7]) {
      const a = d1 + 0.03, b = d1 + 0.39, y0 = Y.sole + 0.012;
      K.quad([[a, y0, s], [b, y0, s], [b, lintel, s], [a, lintel, s]], M.hullGlass);
      K.box(a - 0.02, a + 0.02, s - 0.015, s + 0.015, y0, lintel, M.black);
    }
    K.rod([d1 + 0.02, Y.sole + 0.85, 5.57], [d1 + 0.02, Y.sole + 1.25, 5.57], 0.012, M.steel);

    // solar panels (flush) on the coachroof
    K.prism([[-2.78, 6.3], [-1.4, 6.3], [-1.4, 9.3], [-2.6, 9.3]], Y.roof, Y.roof + 0.012, M.solar);
    K.prism([[1.35, 7.2], [2.78, 7.2], [2.6, 9.2], [1.35, 9.2]], Y.roof, Y.roof + 0.012, M.solar);

    // port: glazed fin carrying the roof line aft over the cockpit
    K.quad([[-2.82, 2.3, 5.74], [-2.82, Y.roof, 5.74], [-2.82, Y.roof, 4.3], [-2.82, 3.0, 4.3]], M.glass);
  }

  // ---------------------------------------- cockpit hardtop and lounge deck
  {
    const W = Y.well, R = Y.top;
    const port = [[0, 0.95], [-2.5, 1.0], [-2.78, 1.4], [-2.85, 2.0], [-2.9, 3.0], [-2.95, 4.0], [-2.95, 5.74]];
    // starboard side stops short: the helm station is open to the sky
    const stbd = [[0.8, 5.74], [0.8, 4.1], [2.93, 4.1], [2.9, 3.0], [2.85, 2.0], [2.78, 1.4], [2.5, 1.0]];
    K.prism([...port, ...stbd], Y.hardUnder, W, M.gel, { walk: true });
    // raised rim around the lounge well (the well itself is white non-skid, as on the real boat)
    K.prism([[-1.97, 5.74], [-2.95, 5.74], [-2.95, 4.0], [-2.9, 3.0], [-2.85, 2.0], [-2.78, 1.4], [-2.5, 1.0], [-1.97, 0.98]], W, R, M.gel, { walk: true });
    K.prism([[-1.97, 0.98], [0, 0.95], [1.82, 0.98], [1.82, 1.84], [-1.97, 1.84]], W, R, M.gel, { walk: true });
    K.prism([[1.82, 0.98], [2.5, 1.0], [2.78, 1.4], [2.85, 2.0], [2.9, 3.0], [2.93, 4.1], [1.82, 4.1]], W, R, M.gel, { walk: true });
    K.prism([[-2.85, 2.2], [-2.07, 2.2], [-2.07, 5.6], [-2.88, 5.6]], R, R + 0.012, M.solar);
    K.box(-1.6, 1.5, 1.5, 1.62, R, R + 0.05, M.black);                    // mainsheet traveller
    K.box(-0.12, 0.12, 1.48, 1.64, R + 0.05, R + 0.1, M.steel);
    for (const sd of [-1, 1]) K.rod([sd * 2.0, Y.sole + BEAM, 1.46], [sd * 2.0, Y.hardUnder, 1.46], 0.032, M.steel, { seg: 12 }); // stainless posts, standing on the aft beam
    for (const [t, s] of [[-0.9, 4.6], [0, 4.6], [-0.9, 3.2], [0, 3.2], [-1.3, 2.0], [1.3, 2.0]]) { // cockpit downlights
      K.box(t - 0.07, t + 0.07, s - 0.07, s + 0.07, Y.hardUnder - 0.006, Y.hardUnder + 0.001, M.lamp);
    }

    // U-shaped sofa set into the well, open forward
    const seat = W + 0.24, back = W + 0.72;
    K.box(-1.95, -1.3, 1.86, 4.7, W, seat, M.gel); cush(-1.93, -1.32, 1.88, 4.68, seat, seat + 0.12);
    K.box(-1.3, 1.15, 1.86, 2.75, W, seat, M.gel); cush(-1.3, 1.15, 1.88, 2.73, seat, seat + 0.12);
    K.box(1.15, 1.8, 1.86, 4.05, W, seat, M.gel); cush(1.17, 1.78, 1.88, 4.03, seat, seat + 0.12);
    cush(-1.97, -1.8, 2.05, 4.68, seat + 0.08, back); cush(-1.8, 1.65, 1.84, 2.02, seat + 0.08, back); cush(1.65, 1.82, 2.05, 4.03, seat + 0.08, back);
    // double sunpad on the coachroof just ahead of the well
    for (const sd of [-1, 1]) {
      cush(sd * 0.03, sd * 0.74, 5.78, 7.56, Y.roof, Y.roof + 0.12);
      cush(sd * 0.1, sd * 0.66, 7.2, 7.52, Y.roof + 0.1, Y.roof + 0.2);
    }
  }

  // ------------------------------------------------------------ helm station
  {
    const f = Y.helm, W = Y.well;
    K.faces(1.45, 2.05, 4.2, 5.74, Y.sole, f - 0.06, M.gel, ['-t', 'aft']); // moulded base seen from the cockpit
    K.box(0.8, 1.45, 4.2, 4.93, Y.sole, f, M.gel);                        // ... which also carries the steps to the lounge deck
    K.box(1.45, 2.95, 4.2, 5.74, f - 0.06, f - 0.012, M.gel);             // helm floor, level with the side deck
    K.box(1.45, 2.93, 4.72, 5.74, f - 0.012, f, M.teak, { walk: true });
    for (let i = 0; i < 3; i++) {                                         // stairs up from the cockpit (athwartships, by the saloon door)
      K.box(0.78 + 0.223 * i, 1.45, 4.95, 5.55, Y.sole, Y.sole + 0.2875 * (i + 1) - 0.02, M.gel);
      K.box(0.78 + 0.223 * i, 1.45, 4.95, 5.55, Y.sole + 0.2875 * (i + 1) - 0.02, Y.sole + 0.2875 * (i + 1), M.teak, { walk: true });
    }
    const rise = (W - f) / 3;                                             // two moulded steps on up to the lounge deck
    K.box(1.13, 1.45, 4.25, 4.9, f, f + rise, M.gel, { walk: true });
    K.box(0.8, 1.13, 4.25, 4.9, f, f + 2 * rise, M.gel, { walk: true });
    K.pipe([[1.47, f, 4.94], [1.47, f + 0.9, 4.94], [0.84, W + 0.9, 4.94], [0.84, W, 4.94]], 0.016, M.steel);

    // bench across the aft end with a stainless back rail, wheel pedestal, console against the forward wall
    K.box(1.5, 2.85, 4.2, 4.72, f, f + 0.42, M.gel);
    cush(1.52, 2.83, 4.24, 4.72, f + 0.42, f + 0.54);
    pillow(K, M.pillowCream, 1.85, f + 0.54, 4.36, 0, 0.38); pillow(K, M.pillowCream, 2.5, f + 0.54, 4.36, 0, 0.38);
    K.pipe([[1.55, f + 0.42, 4.22], [1.55, f + 0.98, 4.22], [2.8, f + 0.98, 4.22], [2.8, f + 0.42, 4.22]], 0.018, M.steel);
    K.box(1.55, 2.9, 5.42, 5.74, f, f + 0.88, M.gel);                     // console
    K.box(2.05, 2.45, 5.2, 5.42, f, f + 0.8, M.gel);                      // wheel pedestal
    K.as('wheel', () => {
      K.add(new THREE.TorusGeometry(0.42, 0.02, 8, 40).translate(2.25, f + 0.92, -5.12), M.black);
      K.rod([2.25, f + 0.92, 5.12], [2.25, f + 0.88, 5.22], 0.03, M.steel);
      for (const a of [0, 2.094, 4.189]) K.rod([2.25, f + 0.92, 5.12], [2.25 + 0.42 * Math.sin(a), f + 0.92 + 0.42 * Math.cos(a), 5.12], 0.012, M.steel);
    }, { at: [2.25, f + 0.92, 5.12], r: 0.42 });
    K.box(1.6, 1.98, 5.36, 5.42, f + 0.9, f + 1.16, M.appliance);         // chart plotter, inboard of the wheel
    K.screen('chart', [[1.61, f + 0.91, 5.36], [1.97, f + 0.91, 5.36], [1.97, f + 1.15, 5.36], [1.61, f + 1.15, 5.36]], [0, 0, 1]);
    K.box(2.62, 2.78, 5.3, 5.42, f + 0.8, f + 0.98, M.black);             // engine controls
    K.box(1.45, 2.95, 5.74, 5.82, f, Y.roof + 0.06, M.gel);               // forward wall of the helm well
    for (const t of [1.6, 2.1, 2.6]) K.rod([t, Y.roof, 6.19], [t, Y.roof + 0.17, 6.19], 0.085, M.black, { seg: 16, r2: 0.065 });
    K.box(1.5, 2.7, 6.45, 6.7, Y.roof, Y.roof + 0.05, M.black);           // rope clutches
    K.pipe([[2.95, f, 4.25], [2.95, f + 0.85, 4.25], [2.95, f + 0.85, 5.7], [2.95, f, 5.7]], 0.016, M.steel);
  }

  // ----------------------------------------------------------------- cockpit
  {
    const y = Y.sole, seat = y + 0.42;
    K.box(-1.45, 1.45, 2.45, 5.74, y - 0.06, y, M.teak, { walk: true });
    // port: L-shaped settee around the dining table, bar/fridge unit forward of it
    K.faces(-2.05, -1.45, 2.45, 4.9, y, seat, M.gel, ['+t', 'aft', 'top']); cush(-2.03, -1.47, 2.47, 4.88, seat, seat + 0.12);
    K.box(-1.45, -0.4, 4.35, 4.9, y, seat, M.gel); cush(-1.47, -0.42, 4.37, 4.88, seat, seat + 0.12);
    cush(-2.05, -1.9, 2.47, 4.88, seat + 0.1, seat + 0.62);
    K.box(-1.45, -0.4, 4.9, 4.96, y, seat + 0.62, M.gel); K.box(-2.05, -1.45, 4.9, 4.96, seat, seat + 0.62, M.gel);
    cush(-1.9, -0.42, 4.78, 4.9, seat + 0.1, seat + 0.6);
    K.faces(-2.05, -1.45, 4.96, 5.74, y, y + 0.9, M.gel, ['+t']); K.box(-2.07, -1.43, 4.94, 5.74, y + 0.9, y + 0.93, M.counter);
    K.box(-1.38, -0.37, 2.68, 4.35, y + 0.7, y + 0.755, M.tableTop);
    K.box(-0.95, -0.8, 3.4, 3.6, y, y + 0.7, M.steel);
    K.box(-0.33, 0.2, 2.75, 4.07, y, seat, M.gel); cush(-0.33, 0.2, 2.75, 4.07, seat, seat + 0.12);
    // starboard: raised daybed, lying fore and aft along the coaming, with one backrest leaning on the helm module
    const edge = [[1.17, 2.45], [1.1, 2.85], [1.07, 3.3], [1.1, 3.75], [1.17, 4.19]], bed = y + 0.44;   // bowed inboard side
    K.prism([...edge, [2.05, 4.19], [2.05, 2.45]], y, bed, M.gel);
    mattress(K, M.cushionOut, [[1.16, 2.44], ...edge.slice(1, 4).map(([t, s]) => [t - 0.015, s]), [1.16, 4.18], [2.03, 4.18], [2.03, 2.44]], bed, bed + 0.14);
    backrest(K, M.cushionOut, 1.14, 2.02, bed + 0.1, 3.86, 0.72, 0.3);
    // scatter cushions, as dressed in the builder's photographs
    pillow(K, M.pillowCream, -1.78, seat + 0.12, 4.55, 90); pillow(K, M.pillowCream, -1.78, seat + 0.12, 4.1, 90, 0.38);
    pillow(K, M.pillowCream, -1.78, seat + 0.12, 2.8, 90); pillow(K, M.pillowCream, -0.95, seat + 0.12, 4.68, 180, 0.38);
    pillow(K, M.pillowCream, 1.8, bed + 0.14, 3.7, 180); pillow(K, M.pillowOchre, 1.45, bed + 0.14, 3.66, 180, 0.36);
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
    for (const sd of [-1, 1]) {
      // aft cabins: a smoked one-piece hatch, door-high in the aft face of the coaming, turning over a chamfer into a lid on deck
      const { u0, u1, s0, s1, sill } = ENTRY, a = sd * (u0 - 0.03), b = sd * (u1 + 0.03), f = s0 - 0.015;
      const path = [[y + sill, f], [sheer(s0) - 0.17, f], [sheer(s0 + 0.16) + 0.022, s0 + 0.16], [sheer(s1) + 0.022, s1 + 0.03]];   // [y, s] up and over
      for (let i = 0; i < 3; i++) {
        const [ya, sa] = path[i], [yb, sb] = path[i + 1];
        K.quad([[a, ya, sa], [b, ya, sa], [b, yb, sb], [a, yb, sb]], M.hullGlass);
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
      K.rod([sd * 3.02, sheer(2.8), 2.8], [sd * 3.02, sheer(2.8) + 0.18, 2.8], 0.09, M.black, { seg: 16, r2: 0.07 }); // sheet winch
    }
    // tender platform between the hulls (slatted teak, shown raised)
    K.box(-2.15, 2.15, -0.3, 0.8, y - 0.1, y - 0.04, M.teak, { walk: true });
    K.pipe([[-2.15, y - 0.07, 0.8], [-2.15, y - 0.07, -0.3], [2.15, y - 0.07, -0.3], [2.15, y - 0.07, 0.8]], 0.022, M.steel);
  }

  // ---------------------------------------------------------- foredeck lounge
  {
    const y = sheer(11.7) - 0.04, seat = y + 0.3;
    K.box(-1.75, 1.75, 10.72, 11.8, y, seat, M.gel);
    for (let i = 0; i < 4; i++) {                                         // four mattresses side by side, backs against the windscreen
      const a = -1.73 + i * 0.868;
      cush(a, a + 0.85, 10.92, 11.78, seat, seat + 0.11);
      cush(a, a + 0.85, 10.72, 10.92, seat + 0.05, seat + 0.5);
    }
    for (const sd of [-1, 1]) {
      K.box(sd * 1.25, sd * 2.0, 11.8, 12.7, y, seat, M.gel);
      cush(sd * 1.27, sd * 1.98, 11.8, 12.68, seat, seat + 0.11);
    }
    K.box(-0.42, 0.42, 11.85, 12.72, y, y + 0.34, M.gel);                  // anchor-locker lid doubles as a table
    K.box(-0.44, 0.44, 11.83, 12.74, y + 0.34, y + 0.37, M.teak);
  }

  // ------------------------------------------------------------- deck hatches
  for (const sd of [-1, 1]) {
    for (const [t, s, w] of [[3.25, 13.45, 0.5], [3.15, 12.67, 0.3], [3.25, 10.6, 0.5], [3.4, 8.2, 0.33], [3.4, 6.85, 0.5], [3.4, 5.1, 0.5], [3.4, 4.0, 0.33]]) {
      K.box(sd * (t - w / 2), sd * (t + w / 2), s - w / 2, s + w / 2, sheer(s) - 0.02, sheer(s) + 0.022, M.darkGlass);
    }
    K.box(sd * 3.9, sd * 3.98, 7.26, 7.42, sheer(7.34), sheer(7.34) + 0.06, M.steel); // chainplate
  }

  // --------------------------------------------------------------------- rig
  {
    const foot = [0, Y.roof, 9.55], head = [0, 23.25, 9.05];
    const at = (h) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, foot[2] + (head[2] - foot[2]) * f]; };
    K.rod(foot, head, 0.15, M.alu, { seg: 18, r2: 0.11 });
    K.box(-0.22, 0.22, 9.33, 9.77, Y.roof, Y.roof + 0.05, M.alu);
    const neck = [0, 4.4, 9.38], clew = [0, 5.3, 1.85];
    K.as('boom', () => {
      K.rod(neck, clew, 0.13, M.gel, { seg: 14 });                          // white boom
    });
    K.as('mainStow', () => {
      K.rod([0, 4.7, 9.2], [0, 5.56, 2.3], 0.21, M.canvas, { seg: 14 });   // mainsail stowed in its lazy bag
    });
    for (const sd of [-1, 1]) {
      const chain = [sd * 3.94, sheer(7.34) + 0.06, 7.34];
      for (const h of [10.2, 15.6]) {                                     // swept spreaders
        const root = at(h), tip = [sd * 1.25, h + 0.05, root[2] - 0.75];
        K.rod(root, tip, 0.035, M.alu);
      }
      K.rod(chain, at(21.2), 0.006, M.steel);                             // cap shroud
      K.rod(chain, at(10.2), 0.006, M.steel);                             // lower shroud
      K.as('mainStow', () => {
        K.rod([sd * 0.4, 5.6, 2.6], at(13.5), 0.004, M.rope);               // lazy jacks
        K.rod([sd * 0.4, 5.25, 5.6], at(13.5), 0.004, M.rope);
      });
    }
    const tack = [0, sheer(15.1) + 0.05, 15.1], hound = at(21.4);
    K.rod(tack, hound, 0.006, M.steel);
    const along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
    K.as('jibStow', () => {
      K.rod(along(0.05), along(0.94), 0.075, M.sail, { seg: 12 });          // genoa rolled on the forestay
    });
    K.rod(along(0.035), along(0.05), 0.1, M.black, { seg: 12 });
    K.as('mainStow', () => {
      K.rod([0.04, 5.2, 2.0], [0.04, Y.top + 0.1, 1.56], 0.008, M.rope);    // mainsheet
      K.rod([-0.04, 5.2, 2.0], [-0.04, Y.top + 0.1, 1.56], 0.008, M.rope);
    });
  }
}
