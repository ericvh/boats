// Cruising cat 51, flybridge: the flybridge that takes the place of the Cruising cat 51's lounge deck, and the cockpit stairs up to it.
//
// Placed from the builder's renders of the Cruising cat 51, flybridge (the builder's site, Cruising cat 51 page, flybridge slides;
// yacht.de, 27.10.2026), scaled on the Cruising cat 51 model it shares everything else with. No plan of the flybridge
// was published, so positions are estimates good to perhaps +/-15 cm; see NOTES.md.
//
//   * The flybridge floor is let into the cockpit roof, as the Cruising cat 51's lounge deck is (on the starboard profile
//     render the hardtop's top is level with the underside of the boom, about 5.25 m above the water, which leaves
//     standing room only over a recessed floor); the helm stands a step up, on the after end of the coachroof.
//   * At its forward end: a central helm (console, wheel, two-seat bench), and the winches on a coaming ahead of it.
//   * Behind it a sofa across the after end with a return to port round a table, and a second sofa opposite,
//     along the starboard side.
//   * Steep open-tread stairs from the cockpit on both sides, against the saloon bulkhead.
//   * The hardtop on black posts is an option on the real boat; it is shown, as in every render.

import { Y } from '../cruisingcat51/lines.js';
import { winch, lathe, ring, tube, block, roundLight, slab, rr } from '../cruisingcat51/fittings.js';
import { pillow } from '../cruisingcat51/soft.js';

export const FLY = Y.well + 0.02;     // flybridge floor: teak in a well let into the cockpit roof
export const HELM = Y.roof + 0.02;    // helm platform: teak on the after end of the coachroof
const HT = 5.15;                      // underside of the hardtop: the starboard profile render puts its top level with the
                                      // underside of the boom, which reads about 5.25 m; kept a little higher for 1.93 m of headroom
const HTS0 = 2.85, HTS1 = 7.05;       // hardtop's after and forward ends (starboard profile, Slider-4: 4.2 m long)
const htW = (s) => s < 4.3 ? 2.55 : 2.55 * Math.sqrt(Math.max(0, 1 - ((s - 4.3) / (HTS1 - 4.3)) ** 2)) ** 0.8;   // half-width: square aft, tapering to the nose
const WELL = 2.72;                    // |t| of the well's sides
const SEAT = FLY + 0.42;
// stair wells: [inboard |t| at the cockpit, outboard |t| at the top, s0, s1]
const PORT = { t0: 1.45, t1: 2.71, s0: 4.96, s1: 5.74, n: 8, first: 1.52 };   // rises outboard from the settee's height
const STBD = { t0: 1.05, t1: 2.595, s0: 4.9, s1: 5.5, n: 9, first: null };   // ... and from the cockpit sole

export function flybridge(K, M, cush) {
  // cockpit roof, open over the two stairs; its top is the flybridge floor (and solar panels outside the seating)
  const outline = [
    [0, 0.95], [-2.5, 1.0], [-2.78, 1.4], [-2.85, 2.0], [-2.9, 3.0], [-2.95, 4.0], [-2.95, 5.74],
    [-PORT.t1 - 0.005, 5.74], [-PORT.t1 - 0.005, PORT.s0], [-1.4, PORT.s0], [-1.4, 5.74],
    [1.0, 5.74], [1.0, STBD.s0], [STBD.t1 + 0.005, STBD.s0], [STBD.t1 + 0.005, 5.74],
    [2.95, 5.74], [2.95, 4.0], [2.9, 3.0], [2.85, 2.0], [2.78, 1.4], [2.5, 1.0],
  ];
  K.prism(outline, Y.hardUnder, Y.well, M.gel);
  // rim round the well: across the after overhang and a narrow upstand down each side
  K.prism([[0, 0.95], [-2.5, 1.0], [-2.78, 1.4], [-2.85, 2.0], [-2.87, 2.3], [2.87, 2.3], [2.85, 2.0], [2.78, 1.4], [2.5, 1.0]], Y.well, Y.top, M.gel, { walk: true });
  for (const sd of [-1, 1]) K.prism([[sd * WELL, 2.3], [sd * 2.87, 2.3], [sd * 2.9, 3.0], [sd * 2.95, 4.0], [sd * 2.95, 5.74], [sd * WELL, 5.74]], Y.well, Y.top, M.gel);
  K.box(-1.6, 1.5, 1.5, 1.62, Y.top, Y.top + 0.05, M.black);                // mainsheet traveller, as on the Cruising cat 51
  K.as('car_main', () => K.box(-0.12, 0.12, 1.48, 1.64, Y.top + 0.05, Y.top + 0.1, M.steel));
  for (const sd of [-1, 1]) K.rod([sd * 2.0, Y.sole + 0.46, 1.46], [sd * 2.0, Y.hardUnder, 1.46], 0.032, M.steel, { seg: 12 });
  // solar panels across the after overhang (renders)
  K.prism([[-2.6, 1.68], [2.6, 1.68], [2.6, 2.2], [-2.6, 2.2]], Y.top, Y.top + 0.012, M.solar);
  // underside over the cockpit: edge frame and spine, downlights (as on the Cruising cat 51)
  const yS = Y.hardUnder - 0.06, soffit = (t0, t1, s0, s1) => K.faces(t0, t1, s0, s1, yS, Y.hardUnder, M.gel, ['bottom', '+t', '-t', 'aft', 'fwd']);
  soffit(-2.5, 2.5, 1.02, 1.36); soffit(-2.84, -2.42, 1.36, PORT.s0 - 0.02); soffit(-0.16, 0.16, 1.36, 5.74); soffit(2.42, 2.84, 1.36, STBD.s0 - 0.02);
  for (const [t, s, y] of [[-1.3, 2.3, 0], [-1.3, 3.5, 0], [-1.3, 4.7, 0], [1.3, 2.3, 0], [1.3, 3.5, 0], [1.3, 4.5, 0], [0, 2.0, 1], [0, 3.2, 1], [0, 4.4, 1], [-2.63, 2.6, 1], [-2.63, 4.4, 1], [2.63, 2.6, 1], [2.63, 4.4, 1]]) roundLight(K, M, t, s, y ? yS : Y.hardUnder, 0.035);
  for (const t of [-1.3, 1.3]) K.pic(M.speaker, [t, Y.hardUnder - 0.004, 1.62], [0, -1, 0], 0.16, 0.16, [0, 0, -1]);

  // teak floor: the seating area, the strip between the stair wells, and the helm platform a step up on the coachroof
  K.box(-WELL, WELL, 2.3, STBD.s0, Y.well, FLY, M.teak, { walk: true });
  K.box(-1.4, 1.0, STBD.s0, 5.74, Y.well, FLY, M.teak, { walk: true });
  K.box(-WELL, -PORT.t1 - 0.005, STBD.s0, PORT.s0, Y.well, FLY, M.teak, { walk: true });
  K.box(-2.42, 2.42, 5.74, 6.75, Y.roof, HELM, M.teak, { walk: true });

  // --- seating: sofa across the after end with a return to port, a table, and a second sofa along the starboard side
  K.box(-2.4, 1.35, 2.36, 2.98, FLY, SEAT, M.gel); cush(-2.38, 1.33, 2.52, 2.96, SEAT, SEAT + 0.12);
  cush(-2.38, 1.33, 2.36, 2.52, SEAT + 0.08, SEAT + 0.58);
  K.box(-2.4, -1.78, 2.98, 4.45, FLY, SEAT, M.gel); cush(-2.24, -1.8, 2.98, 4.43, SEAT, SEAT + 0.12);
  cush(-2.4, -2.24, 2.98, 4.43, SEAT + 0.08, SEAT + 0.58);
  K.box(1.78, 2.4, 3.15, 4.82, FLY, SEAT, M.gel); cush(1.8, 2.24, 3.17, 4.8, SEAT, SEAT + 0.12);
  cush(2.24, 2.4, 3.17, 4.8, SEAT + 0.08, SEAT + 0.58);
  pillow(K, M.diamonds, -1.95, SEAT + 0.12, 2.75, 45); pillow(K, M.zigzag, -0.6, SEAT + 0.12, 2.68, 0, 0.38);
  pillow(K, M.diamonds, 2.08, SEAT + 0.12, 3.5, 270); pillow(K, M.zigzag, -2.05, SEAT + 0.12, 4.1, 90, 0.38);
  // table: pale wood top on a white pedestal (renders)
  K.rbox(-1.2, -0.2, 3.35, 4.15, FLY, FLY + 0.68, M.gel, 0.04);
  slab(K, rr(-1.45, 0.05, 3.15, 4.35, 0.08, 3), FLY + 0.68, FLY + 0.72, M.tableTop, 0.008);
  // stainless rail round the open sides
  for (const sd of [-1, 1]) {
    K.pipe([[sd * 2.8, Y.top, 2.35], [sd * 2.8, FLY + 1.0, 2.35], [sd * 2.8, FLY + 1.0, 5.7], [sd * 2.8, Y.top, 5.7]], 0.016, M.steel);
    K.pipe([[sd * 2.4, HELM, 5.8], [sd * 2.4, HELM + 0.9, 5.8], [sd * 2.4, HELM + 0.9, 6.7]], 0.016, M.steel);
  }
  // ... and along the inboard edge of each stair well
  K.pipe([[-1.4, FLY, PORT.s0 + 0.03], [-1.4, FLY + 0.92, PORT.s0 + 0.03], [-1.4, FLY + 0.92, 5.7], [-1.4, FLY, 5.7]], 0.016, M.steel);
  K.pipe([[1.0, FLY, STBD.s0 + 0.03], [1.0, FLY + 0.92, STBD.s0 + 0.03], [1.0, FLY + 0.92, 5.7], [1.0, FLY, 5.7]], 0.016, M.steel);

  // --- helm at the forward end, a little to port of the centreline (renders): console, wheel, two-seat bench
  const f = HELM, tw = -0.3;
  K.box(-2.42, 2.42, 6.75, 6.95, Y.roof, f + 0.42, M.gel);                     // coaming carrying the winches
  // console (Slider-11/-12): not a wide dash but a slim white pedestal, about 0.5 m wide and chest high, its top
  // cut back at a steep rake and faced in black glass carrying one large plotter; the wheel on its after face,
  // the throttles and thruster joystick in a small pod on its starboard flank, a compass on the crown.
  const c0 = tw - 0.25, c1 = tw + 0.25, cs0 = 6.3, cs1 = 6.62, yTop = f + 1.12, yBrk = f + 0.9;
  K.prism([[c0, cs0], [c1, cs0], [c1, cs1], [c0, cs1]], f, yBrk, M.gel);
  // raked head: a wedge from yBrk aft to yTop forward, built as a prism across t
  const head = [[cs0, yBrk], [cs1, yBrk], [cs1, yTop], [cs1 - 0.06, yTop]];
  for (const [t, n] of [[c0, -1], [c1, 1]]) K.quad(head.map(([s, y]) => [t, y, s]), M.gel, { face: [n, 0, 0] });
  K.quad([[c0, yBrk, cs1], [c1, yBrk, cs1], [c1, yTop, cs1], [c0, yTop, cs1]], M.gel, { face: [0, 0, -1] });
  K.quad([[c0, yTop, cs1 - 0.06], [c1, yTop, cs1 - 0.06], [c1, yTop, cs1], [c0, yTop, cs1]], M.gel, { face: [0, 1, 0] });
  const glass = [[c0 + 0.02, yBrk + 0.01, cs0 + 0.01], [c1 - 0.02, yBrk + 0.01, cs0 + 0.01], [c1 - 0.02, yTop - 0.005, cs1 - 0.065], [c0 + 0.02, yTop - 0.005, cs1 - 0.065]];
  K.quad([[c0, yBrk, cs0], [c1, yBrk, cs0], [c1, yTop, cs1 - 0.06], [c0, yTop, cs1 - 0.06]], M.black, { face: [0, 0.8, 1] });
  const lerp = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u), off = (p) => [p[0], p[1] + 0.004, p[2] + 0.003];
  const L = (u) => lerp(glass[0], glass[3], u), R = (u) => lerp(glass[1], glass[2], u);
  K.screen('chart', [L(0.32), R(0.32), R(0.98), L(0.98)].map(off), [0, 0.8, 1]);       // 16" plotter, upper glass
  const mid = (u, v) => lerp(L(u), R(u), v);
  K.screen('num', [mid(0.05, 0.08), mid(0.05, 0.46), mid(0.27, 0.46), mid(0.27, 0.08)].map(off), [0, 0.8, 1]);
  K.screen('wind', [mid(0.05, 0.54), mid(0.05, 0.92), mid(0.27, 0.92), mid(0.27, 0.54)].map(off), [0, 0.8, 1]);
  lathe(K, [tw, yTop, cs1 - 0.03], [[0.05, 0], [0.05, 0.03], [0.04, 0.06], [0, 0.065]], M.black, 12);   // compass
  // engine pod on the starboard flank: two throttles and the bow-thruster joystick
  K.rbox(c1, c1 + 0.16, 6.32, 6.56, f + 0.78, f + 0.9, M.gel, 0.03);
  K.box(c1 + 0.01, c1 + 0.15, 6.34, 6.54, f + 0.9, f + 0.91, M.black);
  for (const t of [c1 + 0.045, c1 + 0.105]) {
    tube(K, [[t, f + 0.91, 6.46], [t, f + 1.0, 6.42], [t, f + 1.04, 6.38]], 0.008, M.steel);
    block(K, [t, f + 1.04, 6.37], 0.05, 0.03, 0.03, M.black, { r: 0.012 });
  }
  K.rod([c1 + 0.075, f + 0.91, 6.37], [c1 + 0.075, f + 0.97, 6.37], 0.012, M.black, { seg: 8 });
  K.as('wheel', () => {
    const c = [tw, f + 0.86, 6.12];
    ring(K, c, 0.38, 0.0145, M.steel, [0, 0, 1], 44, 6);
    K.rod(c, [tw, f + 0.86, cs0], 0.028, M.steel, { seg: 10 });
    lathe(K, [tw, f + 0.86, 6.08], [[0, 0], [0.03, 0.004], [0.055, 0.03], [0.06, 0.06], [0, 0.06]], M.steel, 12, [0, 0, -1]);
    for (const a of [0, 2.094, 4.189]) tube(K, [[tw + 0.05 * Math.sin(a), f + 0.86 + 0.05 * Math.cos(a), 6.11], [tw + 0.23 * Math.sin(a + 0.05), f + 0.86 + 0.23 * Math.cos(a + 0.05), 6.115], [tw + 0.375 * Math.sin(a), f + 0.86 + 0.375 * Math.cos(a), 6.12]], 0.011, M.steel, { seg: 6 });
  }, { at: [tw, f + 0.86, 6.12], r: 0.38 });
  // helm bench for two with a stainless back rail
  K.box(-0.95, 0.35, 5.5, 5.92, f, f + 0.6, M.gel);
  cush(-0.93, 0.33, 5.52, 5.9, f + 0.6, f + 0.72);
  K.pipe([[-0.9, f + 0.6, 5.52], [-0.9, f + 1.05, 5.52], [0.3, f + 1.05, 5.52], [0.3, f + 0.6, 5.52]], 0.018, M.steel);
  // winches on the coaming: three to port of the helm, two to starboard; a bank of clutches ahead of each group
  const wy = f + 0.42;
  [[-2.1, M.ropeTan], [-1.6, M.ropeDark], [-1.1, M.ropeGrey], [0.75, M.ropeDark], [1.3, M.ropeTan]].forEach(([t, rope]) => winch(K, M, [t, wy, 6.84], 0.9, rope));
  for (const [t0, n] of [[-2.25, 5], [0.6, 3]]) {
    const lines = [M.ropeDark, M.ropeTan, M.rope, M.ropeGrey, M.ropeDark];
    for (let i = 0; i < n; i++) {
      const t = t0 + i * 0.2, rope = lines[i];
      K.rbox(t - 0.028, t + 0.028, 6.97, 7.15, Y.roof, Y.roof + 0.055, M.black, 0.015);
      K.pic(M.clutch, [t, Y.roof + 0.056, 7.06], [0, 1, 0], 0.03, 0.08, [0, 0, -1]);
      K.rod([t, Y.roof + 0.03, 7.15], [t, Y.roof + 0.012, 7.5], 0.006, rope, { seg: 5 });
    }
  }

  // --- the hardtop (renders, Slider-4/-7/-11/-12): a teardrop in plan, square across the after end over the lounge and
  // tapering forward to a rounded nose over the helm; in section a wing, thick in the middle and thinning to a fine
  // edge, its underside bellied. It stands on raked black tubes: a pair aft leaning forward, a pair forward on the
  // coaming leaning aft, and on each side amidships a pylon of two tubes converging upwards (rungs on the starboard
  // one, the ladder to the roof). Solar panels in two strips along the top, a hatch between them.
  const plan = (d, n = 32) => {
    const w = (u) => Math.max(0.04, htW(u) * Math.sqrt(Math.min(1, (u - HTS0 + 0.02) / 0.35)) - d), S = (i) => HTS0 + d + ((HTS1 - HTS0 - 2 * d) * i) / n, out = [];
    for (let i = 0; i <= n; i++) out.push([w(S(i)), S(i)]);
    for (let i = n; i >= 0; i--) out.push([-w(S(i)), S(i)]);
    return out;
  };
  const safe = plan;
  slab(K, safe(0.3), HT, HT + 0.14, M.gel, 0.05, { seg: 3 });               // the bellied underside
  slab(K, safe(0), HT + 0.1, HT + 0.17, M.gel, 0.03, { seg: 3 });            // the thin outer edge
  slab(K, safe(0.22), HT + 0.16, HT + 0.22, M.gel, 0.025);                     // the crown
  for (const sd of [-1, 1]) K.prism(sd < 0 ? [[-2.15, 3.2], [-0.35, 3.2], [-0.35, 6.2], [-1.2, 6.2]] : [[0.35, 3.2], [2.15, 3.2], [1.2, 6.2], [0.35, 6.2]], HT + 0.22, HT + 0.228, M.solar);
  K.box(-0.28, 0.28, 5.3, 5.85, HT + 0.22, HT + 0.24, M.black);             // hatch between the panels
  const post = (a, b, r = 0.035) => K.rod(a, b, r, M.black, { seg: 10 });
  for (const sd of [-1, 1]) {
    post([sd * 2.62, Y.top, 2.3], [sd * 2.42, HT + 0.1, 3.25]);                // aft, raked forward
    post([sd * 1.62, HELM + 0.42, 6.86], [sd * 1.42, HT + 0.1, 6.38]);        // forward, on the coaming, raked aft
    // pylon amidships: two tubes off the rim converging upwards
    post([sd * 2.84, Y.top, 4.28], [sd * 2.42, HT + 0.1, 4.47], 0.03);
    post([sd * 2.84, Y.top, 4.76], [sd * 2.42, HT + 0.1, 4.57], 0.03);
  }
  for (let y = FLY + 0.55; y < HT - 0.1; y += 0.3) {                         // rungs on the starboard pylon: the ladder to the roof
    const f = (y - Y.top) / (HT + 0.1 - Y.top), t = 2.84 - 0.42 * f;
    K.rod([t, y, 4.28 + 0.19 * f], [t, y, 4.76 - 0.19 * f], 0.014, M.black, { seg: 6 });
  }
  for (const [t, s] of [[-1.2, 3.5], [1.2, 3.5], [-1.2, 4.8], [1.2, 4.8], [0, 4.2], [-0.3, 6.1]]) roundLight(K, M, t, s, HT, 0.035);
}

/** Cockpit: a stair up to the flybridge on each side against the saloon bulkhead, rising outboard (open treads in the renders; solid here, because the berth alcoves of the aft cabins run beneath). */
export function cockpitStairs(K, M) {
  const ys = Y.sole, deck = 2.2;               // the side deck outboard of the coaming (|t| 2.08)
  for (const [sd, S] of [[-1, PORT], [1, STBD]]) {
    // the top tread is level with the flybridge floor, which runs on aft of it
    const go = (S.t1 - S.t0) / S.n, y0 = S.first ?? ys + (FLY - ys) / S.n, rise = (FLY - y0) / (S.n - 1);
    for (let i = 0; i < S.n; i++) {
      const a = S.t0 + go * i, b = a + go, y = y0 + rise * i, base = b > 2.085 ? deck : ys;
      const [t0, t1] = [sd * a, sd * b].sort((p, q) => p - q);
      K.box(t0, t1, S.s0, S.s1, base, y - 0.03, M.gel);
      K.box(t0 - 0.004, t1 + 0.004, S.s0 - 0.01, S.s1, y - 0.03, y, M.teak, { walk: true });
    }
    // hand rail up the forward side of each stair
    K.pipe([[sd * S.t0, y0 + 0.9, S.s1 - 0.05], [sd * (S.t1 - go), FLY + 0.9, S.s1 - 0.05], [sd * (S.t1 + 0.1), FLY + 0.9, S.s1 - 0.05]], 0.016, M.steel);
  }
  // starboard: a moulded block between the daybed and the stair (a locker), and a cheek forward of the stair,
  // closing the aft cabin's berth alcove under them; the sliding doors' pocket stays clear forward of it
  K.box(1.17, 2.08, 4.19, STBD.s0, ys, 2.2, M.gel);
  K.box(1.44, 2.08, STBD.s1, 5.78, ys, Y.hardUnder, M.gel);
  K.box(2.08, STBD.t1, STBD.s1, 5.78, deck, Y.hardUnder, M.gel);
  K.box(STBD.t1, 2.95, 5.74, 5.82, deck, Y.roof + 0.06, M.gel);
}
