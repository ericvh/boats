// Superstructure and deck gear: coachroof and glazing, cockpit, hardtop,
// lounge deck, helm station, foredeck lounge, rig.
// Plan positions are traced from the builder's deck and saloon/cockpit plans;
// the arrangement of the helm, lounge deck and cockpit was then corrected
// against the builder's 360-degree photo tour.

import * as THREE from 'three';
import { Y, sheer } from './lines.js';
import { pillow } from './soft.js';

const mirror = (half) => [...half.slice().reverse().map(([t, s]) => [-t, s]), ...half.filter(([t]) => t !== 0)];

// Starboard half of the saloon glazing, aft to centreline: foot (at the sill) and head.
const GLASS_FOOT = [[2.76, 5.74], [2.76, 7.0], [2.76, 8.4], [2.76, 9.75], [2.6, 9.9], [0.9, 10.5], [0, 10.5]];
const GLASS_HEAD = [[2.7, 5.74], [2.7, 7.0], [2.7, 8.4], [2.68, 9.25], [2.5, 9.42], [0.85, 9.9], [0, 9.9]];
// Coachroof outline (starboard half), with the eyebrow overhang.
const ROOF = [[3.0, 5.74], [3.0, 7.0], [2.97, 8.0], [2.9, 9.0], [2.8, 9.5], [2.62, 9.75], [0.95, 10.22], [0, 10.22]];

export const DOOR = [-0.18, 1.05];        // saloon door opening (t range)
export const HATCH = [-2.5, -0.25];       // galley serving window (t range)
export const SKYLIGHTS = [[-0.75, -0.12], [0.12, 0.75]].map(([a, b]) => [[a, 7.62], [b, 7.62], [b, 9.35], [a, 9.35]]);

export function buildExterior(K, M) {
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.cushionOut) => K.rbox(t0, t1, s0, s1, y0, y1, mat, 0.045);

  // ------------------------------------------------------------- coachroof
  {
    const foot = mirror(GLASS_FOOT), head = mirror(GLASS_HEAD);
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

    // aft bulkhead: door to the cockpit and the serving window over the galley, both black-framed
    K.sheet(5.78, [[-2.76, Y.sole], [2.76, Y.sole], [2.76, Y.roof], [-2.76, Y.roof]], M.gel2, {
      holes: [
        [[DOOR[0], Y.sole + 0.02], [DOOR[1], Y.sole + 0.02], [DOOR[1], 3.05], [DOOR[0], 3.05]],
        [[HATCH[0], 2.03], [HATCH[1], 2.03], [HATCH[1], 3.05], [HATCH[0], 3.05]],
      ],
    });
    for (const t of [DOOR[0], DOOR[1], HATCH[0]]) K.box(t - 0.025, t + 0.025, 5.75, 5.81, t < -1 ? 2.03 : Y.sole, 3.05, M.black);
    K.box(HATCH[0], DOOR[1], 5.75, 5.81, 3.05, 3.1, M.black);
    K.box(HATCH[0], HATCH[1], 5.75, 5.81, 1.99, 2.03, M.black);
    K.quad([[HATCH[0], 2.03, 5.79], [-1.55, 2.03, 5.79], [-1.55, 3.05, 5.79], [HATCH[0], 3.05, 5.79]], M.glass); // window slid half open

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
    for (const sd of [-1, 1]) K.rod([sd * 2.12, Y.sole, 1.6], [sd * 2.12, Y.hardUnder, 1.6], 0.032, M.steel, { seg: 12 }); // stainless posts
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
    K.add(new THREE.TorusGeometry(0.42, 0.02, 8, 40).translate(2.25, f + 0.92, -5.12), M.black);
    K.rod([2.25, f + 0.92, 5.12], [2.25, f + 0.88, 5.22], 0.03, M.steel);
    for (const a of [0, 2.094, 4.189]) K.rod([2.25, f + 0.92, 5.12], [2.25 + 0.42 * Math.sin(a), f + 0.92 + 0.42 * Math.cos(a), 5.12], 0.012, M.steel);
    K.box(1.6, 1.98, 5.36, 5.42, f + 0.9, f + 1.16, M.appliance);         // chart plotter, inboard of the wheel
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
    // starboard: daybed against the helm module
    K.box(1.1, 2.05, 2.45, 4.2, y, seat, M.gel); cush(1.12, 2.03, 2.47, 4.18, seat, seat + 0.14);
    cush(1.9, 2.05, 2.47, 4.18, seat + 0.1, seat + 0.62); cush(1.12, 1.9, 4.04, 4.18, seat + 0.1, seat + 0.62);
    // scatter cushions, as dressed in the builder's photographs
    pillow(K, M.pillowCream, -1.78, seat + 0.12, 4.55, 90); pillow(K, M.pillowCream, -1.78, seat + 0.12, 4.1, 90, 0.38);
    pillow(K, M.pillowCream, -1.78, seat + 0.12, 2.8, 90); pillow(K, M.pillowCream, -0.95, seat + 0.12, 4.68, 180, 0.38);
    pillow(K, M.pillowCream, 1.78, seat + 0.14, 3.85, 270); pillow(K, M.pillowOchre, 1.78, seat + 0.14, 3.42, 270, 0.36);
    // aft beam: transom sofa to port, plancha under its glass lid to starboard
    K.box(-1.8, 0.5, 0.92, 1.5, y, seat, M.gel); cush(-1.78, 0.48, 1.02, 1.5, seat, seat + 0.12);
    cush(-1.78, 0.48, 0.92, 1.05, seat + 0.1, seat + 0.6);
    K.box(1.2, 2.1, 0.98, 1.46, y, y + 0.88, M.gel); K.box(1.22, 2.08, 1.0, 1.44, y + 0.88, y + 0.9, M.darkGlass);
    for (const sd of [-1, 1]) {
      // smoked sliding hatches over the aft-cabin stairs, and their doors in the aft face of the coaming
      K.box(sd * 2.2, sd * 2.8, 2.5, 3.55, sheer(3.0) - 0.02, sheer(3.0) + 0.025, M.darkGlass);
      K.quad([[sd * 2.2, y + 0.04, 2.44], [sd * 2.8, y + 0.04, 2.44], [sd * 2.8, 1.9, 2.44], [sd * 2.2, 1.9, 2.44]], M.hullGlass);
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
    K.rod(neck, clew, 0.13, M.gel, { seg: 14 });                          // white boom
    K.rod([0, 4.7, 9.2], [0, 5.56, 2.3], 0.21, M.canvas, { seg: 14 });   // mainsail stowed in its lazy bag
    for (const sd of [-1, 1]) {
      const chain = [sd * 3.94, sheer(7.34) + 0.06, 7.34];
      for (const h of [10.2, 15.6]) {                                     // swept spreaders
        const root = at(h), tip = [sd * 1.25, h + 0.05, root[2] - 0.75];
        K.rod(root, tip, 0.035, M.alu);
      }
      K.rod(chain, at(21.2), 0.006, M.steel);                             // cap shroud
      K.rod(chain, at(10.2), 0.006, M.steel);                             // lower shroud
      K.rod([sd * 0.4, 5.6, 2.6], at(13.5), 0.004, M.rope);               // lazy jacks
      K.rod([sd * 0.4, 5.25, 5.6], at(13.5), 0.004, M.rope);
    }
    const tack = [0, sheer(15.1) + 0.05, 15.1], hound = at(21.4);
    K.rod(tack, hound, 0.006, M.steel);
    const along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
    K.rod(along(0.05), along(0.94), 0.075, M.sail, { seg: 12 });          // genoa rolled on the forestay
    K.rod(along(0.035), along(0.05), 0.1, M.black, { seg: 12 });
    K.rod([0.04, 5.2, 2.0], [0.04, Y.top + 0.1, 1.56], 0.008, M.rope);    // mainsheet
    K.rod([-0.04, 5.2, 2.0], [-0.04, Y.top + 0.1, 1.56], 0.008, M.rope);
  }
}
