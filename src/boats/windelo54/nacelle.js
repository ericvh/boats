// The nacelle: what both Windelo 54s share inside the coachroof. Ceiling and linings, pilot berth and
// chart table, the glazed bulkhead, and the forward cockpit with its two wheels, all on one level.
// The saloon floor, settee, table and galley depend on the galley chosen: see saloon.js here for the
// U-shaped galley and ../windelo54l/saloon.js for the L-shaped one.
// Plan positions traced from the builder's nacelle plans.

import * as THREE from 'three';
import { Y, sheer, ceilS, inW, SKYLIGHTS, FRONT } from './lines.js';
import { uniq, flat, walk, walkRect, rect, plank } from './util.js';

const y0 = Y.sole;
export const TOP = y0 + 0.92;                         // counter height
export const SEAT = y0 + 0.32, PAD = SEAT + 0.14;     // settee base and top of its cushions
export const BH = 7.02;                               // glazed bulkhead between saloon and forward cockpit
export const cushion = (K, W, t0, t1, s0, s1, a, b) => K.rbox(t0, t1, s0, s1, a, b, W.cream, 0.05);

/** `V` describes the version: see assemble.js. */
export function buildNacelle(K, M, W, V) {
  // forward cockpit floor, and where a visitor can stand there
  flat(K, [[-1.66, BH], [1.66, BH], [1.66, 8.04], [2.22, 8.04], [2.22, 8.5], [-2.22, 8.5], [-2.22, 8.04], [-1.66, 8.04]], y0, W.deck);
  K.box(-1.12, 1.12, 7.08, 7.22, y0, y0 + 0.004, M.alu);
  walkRect(K, -0.96, -0.12, 6.8, 7.3, y0);                                         // through the sliding door
  walk(K, [[-1.05, 7.28], [1.05, 7.28], [1.05, 7.65], [1.55, 7.65], [1.55, 8.02], [0.94, 8.05], [0.5, 8.1], [-0.5, 8.1], [-0.94, 8.05], [-1.55, 8.02], [-1.55, 7.65], [-1.05, 7.65]], y0);

  // ----------------------------------------------------------------- ceiling
  {
    const ss = uniq([2.87, 3.6, 4.3, 4.9, 5.6, 6.3, BH, 7.4, FRONT.s0, 8.15, 8.2, 9.0, 9.02]);
    const base = [0, 0.08, 0.75, 0.95, 1.2, 2.0, 2.64];
    const cols = (s) => { const c = base.map((x) => Math.min(x, inW(s))); c[6] = inW(s); return [...c.slice(1).reverse().map((x) => -x), ...c]; };
    const C = ss.map(cols);
    K.grid(ss.map((s, i) => C[i].map((t) => new THREE.Vector3(t, ceilS(s), -s))), W.ceiling, {
      face: [0, -1, 0],
      only: (i, j) => {
        const s = (ss[i] + ss[i + 1]) / 2, t = (C[i][j] + C[i][j + 1]) / 2;
        return !SKYLIGHTS.some(([a, b, c, d]) => t > a && t < b && s > c && s < d);
      },
    });
    // band from the head of the glazing up to the ceiling
    for (const sd of [-1, 1]) {
      const es = ss.filter((s) => s <= FRONT.s0);
      K.band(es.map((s) => [sd * 2.64, Y.head - 0.02, s]), es.map((s) => [sd * 2.64, ceilS(s), s]), W.lining, { face: [-sd, 0, 0] });
      K.band(es.map((s) => [sd * 2.638, Y.head - 0.019, s]), es.map((s) => [sd * 2.675, Y.head - 0.019, s]), W.trim, { face: [0, -1, 0] }); // closes the joint with the window frame
      K.quad([[sd * 2.64, Y.head - 0.02, FRONT.s0], [sd * 1.12, Y.head - 0.02, 9.02], [sd * 1.12, ceilS(9.02), 9.02], [sd * 2.64, ceilS(FRONT.s0), FRONT.s0]], W.lining, { face: [-sd, 0, 1] });
    }
    K.quad([[-1.12, Y.head - 0.02, 9.02], [1.12, Y.head - 0.02, 9.02], [1.12, ceilS(9.02), 9.02], [-1.12, ceilS(9.02), 9.02]], W.lining, { face: [0, 0, 1] });
    // dark ceiling panel around the big skylight
    const brk = [4.4, 4.88, 4.9, 5.6, 6.3, 6.32, 6.8], yc = (s) => { // follow the ceiling's own facets, so no seams show
      const i = Math.max(0, ss.findIndex((x) => x >= s) - 1), f = (s - ss[i]) / (ss[i + 1] - ss[i]);
      return ceilS(ss[i]) * (1 - f) + ceilS(ss[i + 1]) * f - 0.006;
    };
    const dk = (a, b, c, d) => { const q = brk.filter((s) => s >= c && s <= d); K.band(q.map((s) => [a, yc(s), s]), q.map((s) => [b, yc(s), s]), W.walnut, { face: [0, -1, 0] }); };
    for (const s of [3.3, 7.3]) K.box(-inW(s) + 0.1, inW(s) - 0.1, s - 0.004, s + 0.004, ceilS(s) - 0.006, ceilS(s) + 0.01, W.trim); // joints between the ceiling panels
    for (const t of [-1.75, 1.75]) { const q = ss.filter((s) => s > 3.2 && s < 7.2); K.band(q.map((s) => [t - 0.004, ceilS(s) - 0.004, s]), q.map((s) => [t + 0.004, ceilS(s) - 0.004, s]), W.trim, { face: [0, -1, 0] }); }
    dk(-1.3, -0.77, 4.4, 6.8); dk(0.77, 1.3, 4.4, 6.8); dk(-0.77, 0.77, 4.4, 4.88); dk(-0.77, 0.77, 6.32, 6.8);
    for (const [t, s] of [[-1.9, 3.6], [0, 3.6], [1.9, 3.6], [-1.9, 5.4], [1.9, 5.4], [-1.9, 6.6], [1.9, 6.6], [0, 7.5], [-1, 7.8], [1, 7.8]]) {
      K.box(t - 0.045, t + 0.045, s - 0.045, s + 0.045, ceilS(s) - 0.008, ceilS(s) - 0.002, M.lamp);
    }
  }

  // --------------------------------- sides below the glazing, and the sill shelf
  for (const sd of [-1, 1]) {
    const ss = [2.87, 4, 5.5, BH, FRONT.s0];
    K.band(ss.map((s) => [sd * 2.64, Math.max(sheer(s) - 0.16, Y.mid + 0.02), s]), ss.map((s) => [sd * 2.64, Y.sill, s]), W.lining, { face: [-sd, 0, 0] });
    K.band(ss.map((s) => [sd * 2.6, Y.sill, s]), ss.map((s) => [sd * 2.76, Y.sill, s]), W.lining, { face: [0, 1, 0] });
  }

  berthAndChart(K, M, W);
  bulkhead(K, M, W, V.bulkheadWindow);
  forwardCockpit(K, M, W);
  V.saloon(K, M, W);
}

// ---------------------------------------------------------------------- port side

function berthAndChart(K, M, W) {
  const cush = (...a) => cushion(K, W, ...a);
  // pilot berth outboard, above the owner's berth head (open underneath: see the hull)
  K.faces(-2.62, -1.5, 2.88, 5.13, y0, y0 + 0.8, W.cream, ['+t']);
  K.faces(-2.62, -1.5, 2.88, 5.13, y0 + 0.78, y0 + 0.8, W.lining, ['top', 'fwd']);
  cush(-2.6, -1.47, 2.98, 5.12, y0 + 0.8, y0 + 0.95); cush(-2.55, -1.55, 2.98, 3.3, y0 + 0.93, y0 + 1.08);
  K.rbox(-2.5, -1.56, 4.0, 4.6, y0 + 0.945, y0 + 0.965, W.denim, 0.008);                  // folded blanket
  // cabinets and chart table
  K.faces(-2.64, -2.02, 5.13, 6.26, y0, TOP, W.walnut, ['+t']);
  plank(K, W, rect(-2.64, -2.0, 5.13, 6.26), TOP - 0.04, TOP);
  K.faces(-2.03, -1.5, 5.13, 5.32, y0, TOP - 0.04, W.walnut, ['fwd', 'top', '+t']);
  K.sheet(6.266, [[-2.02, y0], [-2.3, y0], [-2.3, 1.98], [-2.66, 1.98], [-2.66, TOP], [-2.02, TOP]], W.lining);
  const desk = [[-2.02, 5.6], [-1.42, 5.6], [-1.28, 5.68], [-1.22, 5.92], [-1.28, 6.16], [-1.42, 6.24], [-2.02, 6.24]];
  plank(K, W, desk, y0 + 0.67, y0 + 0.74); K.box(-1.88, -1.5, 5.7, 6.14, y0 + 0.74, y0 + 0.744, M.black); // writing pad
  K.prism([[-1.75, 5.82], [-1.5, 5.82], [-1.5, 6.04], [-1.75, 6.04]], y0, y0 + 0.67, W.walnut);
  // instrument panel on the cabinet, leaning back against the window
  K.quad([[-2.2, TOP, 5.3], [-2.2, TOP, 6.2], [-2.4, TOP + 0.3, 6.2], [-2.4, TOP + 0.3, 5.3]], M.appliance, { face: [1, 0.5, 0] });
  const on = (s, v) => [-2.2 - 0.2 * v, TOP + 0.3 * v, s];
  for (const [kind, a, b, c, d] of [['chart', 5.34, 5.82, 0.1, 0.92], ['wind', 5.86, 6.16, 0.5, 0.92], ['num', 5.86, 6.0, 0.1, 0.45], ['num', 6.02, 6.16, 0.1, 0.45]]) K.screen(kind, [on(a, c), on(b, c), on(b, d), on(a, d)], [1, 0.5, 0]);
  for (const s of [5.3, 6.2]) K.quad([[-2.2, TOP, s], [-2.4, TOP + 0.3, s], [-2.62, TOP + 0.3, s], [-2.62, TOP, s]], W.trim2);
  K.quad([[-2.4, TOP + 0.3, 5.3], [-2.4, TOP + 0.3, 6.2], [-2.62, TOP + 0.3, 6.2], [-2.62, TOP + 0.3, 5.3]], W.trim, { face: [0, 1, 0] });
}

// ---------------------------------------------------------------- glazed bulkhead

/** Between the saloon and the forward cockpit: solid either side, door slid open to port of centre.
 * `win` = [t0, t1, y0, y1] adds a window to starboard of the door. */
function bulkhead(K, M, W, win) {
  const c = ceilS(BH), H = 1.14, [wa, wb, wl, wh] = win || [], WIN = [[wa, wl], [wb, wl], [wb, wh], [wa, wh]];
  for (const sd of [-1, 1]) {
    const pts = [[sd * H, y0], [sd * 2.3, y0], [sd * 2.3, 1.98], [sd * 2.66, 1.98], [sd * 2.66, c], [sd * H, c]];
    const holes = win && sd > 0 ? [WIN] : [];
    K.sheet(BH - 0.02, pts, W.lining, { holes }); K.sheet(BH + 0.02, pts, W.lining, { holes });
    K.box(sd * (H - 0.06), sd * (H + 0.02), BH - 0.035, BH + 0.035, y0, c, W.trim);
  }
  const yd = 3.1;
  K.box(-H, H, BH - 0.035, BH + 0.035, yd, c, W.trim); K.box(-H, H, BH - 0.03, BH + 0.03, y0 - 0.01, y0 + 0.012, W.trim);
  for (const d of [0.018, -0.018]) { // two leaves, one parked behind the other to starboard
    K.quad([[0, y0, BH + d], [1.08, y0, BH + d], [1.08, yd, BH + d], [0, yd, BH + d]], M.glass);
    K.box(0.0, 0.07, BH + d - 0.015, BH + d + 0.015, y0, yd, W.trim);
  }
  K.box(0, 1.08, BH - 0.03, BH + 0.03, y0 + 0.75, y0 + 0.81, W.trim);
  K.box(-2.3, -1.4, BH - 0.07, BH - 0.025, 2.3, 2.86, M.appliance);                                   // television, repeating the plotter
  K.screen('chart', [[-2.28, 2.32, BH - 0.07], [-1.42, 2.32, BH - 0.07], [-1.42, 2.84, BH - 0.07], [-2.28, 2.84, BH - 0.07]], [0, 0, 1]);
  if (!win) return;
  K.quad(WIN.map(([t, y]) => [t, y, BH]), M.glass);
  for (const t of [wa, wb]) K.box(t - 0.018, t + 0.018, BH - 0.03, BH + 0.03, wl - 0.018, wh + 0.018, W.trim);
  for (const y of [wl, wh]) K.box(wa, wb, BH - 0.03, BH + 0.03, y - 0.018, y + 0.018, W.trim);
}

// ------------------------------------------------------------------ forward cockpit

function forwardCockpit(K, M, W) {
  const cush = (t0, t1, s0, s1, a, b) => K.rbox(t0, t1, s0, s1, a, b, W.denim, 0.05);
  const seat = y0 + 0.42, D = 2.02, S0 = Y.sill - 0.03;
  for (const sd of [-1, 1]) {
    const f = (t0, t1, s0, s1, a, b, mat, sides) => K.faces(sd * t0, sd * t1, s0, s1, a, b, mat, sides.map((k) => (k === 'in' ? (sd > 0 ? '-t' : '+t') : k)));
    // L-shaped seat (the hull's separate WC / lockers are underneath)
    f(1.14, 2.2, 7.06, 7.55, y0, seat, M.gel, ['in', 'top', 'fwd']); f(1.66, 2.2, 7.55, 8.1, y0, seat, M.gel, ['in', 'top', 'fwd']);
    cush(sd * 1.15, sd * 2.1, 7.14, 7.55, seat, seat + 0.1); cush(sd * 1.65, sd * 2.1, 7.55, 8.08, seat, seat + 0.1);
    cush(sd * 1.15, sd * 2.2, 7.05, 7.15, seat + 0.08, seat + 0.55); cush(sd * 2.09, sd * 2.2, 7.15, 8.06, seat + 0.08, seat + 0.55);
    // coaming outboard of the seat, up to the window sill
    K.quad([[sd * 2.21, seat, 7.04], [sd * 2.21, seat, 8.05], [sd * 2.21, S0, 8.05], [sd * 2.21, S0, 7.04]], M.gel, { face: [-sd, 0, 0] });
    K.quad([[sd * 2.21, S0, 7.04], [sd * 2.7, S0, 7.04], [sd * 2.7, S0, 8.05], [sd * 2.21, S0, 8.05]], M.gel, { face: [0, 1, 0] });
    // dash behind each wheel
    const A = [2.21, 8.05], B = [1.86, 8.42], E = [0.95, 8.42];
    const v = (p, q, face) => K.quad([[sd * p[0], y0, p[1]], [sd * q[0], y0, q[1]], [sd * q[0], S0, q[1]], [sd * p[0], S0, p[1]]], M.gel, { face });
    v(A, B, [-sd, 0, 1]); v(B, E, [0, 0, 1]);
    flat(K, [[2.72, 8.04], A, B, E, [0.95, 9.04], [1.15, 9.04]].map(([t, s]) => [sd * t, s]), S0, M.gel);
    K.quad([[sd * 0.95, D, 8.42], [sd * 0.95, D, 9.04], [sd * 0.95, S0, 9.04], [sd * 0.95, S0, 8.42]], M.gel, { face: [-sd, 0, 0] });
    K.box(sd * 1.02, sd * 1.78, 8.405, 8.42, S0 - 0.2, S0 - 0.05, M.black);                 // pocket
    // wheel
    const c = [sd * 1.42, y0 + 0.8, 8.28];
    K.as(sd < 0 ? 'wheel' : 'wheel2', () => {
      K.add(new THREE.TorusGeometry(0.46, 0.016, 8, 48).translate(c[0], c[1], -c[2]), M.black);
      K.rod([c[0], c[1], 8.42], [c[0], c[1], 8.24], 0.045, M.steel, { seg: 14 });
      for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 + 0.3; K.rod(c, [c[0] + 0.45 * Math.sin(a), c[1] + 0.45 * Math.cos(a), 8.28], 0.011, M.steel); }
    }, { at: c, r: 0.46 });
    // chart plotter on its arm
    K.rod([sd * 2.28, S0, 7.95], [sd * 2.2, S0 + 0.16, 7.95], 0.015, M.black);
    K.box(sd * 1.98, sd * 2.34, 7.93, 7.97, S0 + 0.12, S0 + 0.36, M.appliance);
    K.screen('chart', [[sd * 1.99, S0 + 0.13, 7.93], [sd * 2.33, S0 + 0.13, 7.93], [sd * 2.33, S0 + 0.35, 7.93], [sd * 1.99, S0 + 0.35, 7.93]], [0, 0, 1]);
  }
  // centre console with the winches, and the steps through it to the foredeck
  K.prism([[-0.95, 8.42], [-0.5, 8.2], [0.22, 8.2], [0.22, 9.04], [-0.95, 9.04]], y0, D, M.gel);
  K.prism([[0.65, 8.2], [0.95, 8.42], [0.95, 9.04], [0.65, 9.04]], y0, D, M.gel);
  K.box(0.22, 0.65, 8.7, 9.04, y0, D, M.gel);
  const r = (D - y0) / 3;
  K.box(0.22, 0.65, 8.22, 8.46, y0, y0 + r, M.gel); K.box(0.22, 0.65, 8.46, 8.7, y0, y0 + 2 * r, M.gel);
  K.box(0.24, 0.63, 8.24, 8.44, y0 + r, y0 + r + 0.004, W.deck); K.box(0.24, 0.63, 8.48, 8.69, y0 + 2 * r, y0 + 2 * r + 0.004, W.deck);
  K.box(0.12, 0.93, 8.71, 9.0, D, D + 0.004, W.deck);
  walkRect(K, 0.26, 0.61, 8.0, 8.46, y0 + r); walkRect(K, 0.26, 0.61, 8.44, 8.72, y0 + 2 * r); walkRect(K, 0.16, 0.9, 8.7, 9.06, D);
  const sill = [[-0.95, D], [0.95, D], [0.95, Y.sill], [-0.95, Y.sill]];
  K.quad(sill.map(([t, y]) => [t, y, 9.035]), M.gel, { face: [0, 0, 1] });
  for (const [t, s, rad] of [[-0.58, 8.82, 0.09], [-0.68, 8.5, 0.1], [0, 8.36, 0.085], [0.8, 8.56, 0.1]]) {
    K.rod([t, D, s], [t, D + 0.07, s], rad, M.black, { seg: 20 }); K.rod([t, D + 0.07, s], [t, D + 0.17, s], rad * 0.72, M.steel, { seg: 20, r2: rad * 0.8 });
  }
  for (const [t, s] of [[-0.28, 8.62], [-0.16, 8.62], [-0.04, 8.62], [0.08, 8.62], [-0.3, 8.9], [-0.18, 8.9]]) K.box(t - 0.045, t + 0.045, s - 0.11, s + 0.11, D, D + 0.07, M.black);
  K.box(-0.86, -0.62, 8.2, 8.3, y0 + 0.1, y0 + 0.6, M.black);                              // rope bags
}
