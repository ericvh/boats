// The nacelle: what both Performance cat 54s share inside the coachroof. Ceiling and linings, pilot berth and
// chart table, the glazed bulkhead, and the forward cockpit with its two wheels, all on one level.
// The saloon floor, settee, table and galley depend on the galley chosen: see saloon.js here for the
// U-shaped galley and ../perfcat54l/saloon.js for the L-shaped one.
// Plan positions traced from the builder's nacelle plans.

import * as THREE from 'three';
import { Y, sheer, ceilS, inW, SKYLIGHTS, FRONT } from './lines.js';
import { uniq, flat, walk, walkRect, rect, plank } from './util.js';
import { forwardCockpit } from './cockpit.js';
import { tint, decal, rectOn, rrect, slab, plate, tube, soft, downlight, speaker, pad, slice, rib, facet } from './bits.js';
import { cushioned, fronts, folded, book } from './furniture.js';

const y0 = Y.sole;
export const TOP = y0 + 0.92;                         // counter height
export const SEAT = y0 + 0.32, PAD = SEAT + 0.14;     // settee base and top of its cushions
export const BH = 7.02;                               // glazed bulkhead between saloon and forward cockpit

/** `V` describes the version: see assemble.js. */
export function buildNacelle(K, M, W, V) {
  // forward cockpit floor, and where a visitor can stand there
  flat(K, [[-1.66, BH], [1.66, BH], [1.66, 8.04], [2.22, 8.04], [2.22, 8.5], [-2.22, 8.5], [-2.22, 8.04], [-1.66, 8.04]], y0, W.deck);
  for (let i = 0; i < 6; i++) decal(K, W, 'grate', rectOn([-1.12 + (i + 0.5) * 2.24 / 6, y0 + 0.0045, 7.17], 'up', 2.24 / 6, 0.2)); // slotted drain at the door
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
      return ceilS(ss[i]) * (1 - f) + ceilS(ss[i + 1]) * f - 0.022;
    };
    const dk = (a, b, c, d) => { const q = brk.filter((s) => s >= c && s <= d); K.band(q.map((s) => [a, yc(s), s]), q.map((s) => [b, yc(s), s]), W.walnut, { face: [0, -1, 0] }); };
    for (const s of [3.3, 7.3]) K.box(-inW(s) + 0.1, inW(s) - 0.1, s - 0.004, s + 0.004, ceilS(s) - 0.006, ceilS(s) + 0.01, W.trim); // joints between the ceiling panels
    for (const t of [-1.75, 1.75]) { const q = ss.filter((s) => s > 3.2 && s < 7.2); K.band(q.map((s) => [t - 0.004, ceilS(s) - 0.004, s]), q.map((s) => [t + 0.004, ceilS(s) - 0.004, s]), W.trim, { face: [0, -1, 0] }); }
    dk(-1.3, -0.77, 4.4, 6.8); dk(0.77, 1.3, 4.4, 6.8); dk(-0.77, 0.77, 4.4, 4.88); dk(-0.77, 0.77, 6.32, 6.8);
    for (const [a, c, d] of [[1.3, 4.4, 6.8], [0.77, 4.88, 6.32]]) { // dark edge round the panel
      const q = brk.filter((s) => s >= c && s <= d); for (const sd of [-1, 1]) K.band(q.map((s) => [sd * a, yc(s), s]), q.map((s) => [sd * a, yc(s) + 0.03, s]), W.trim2); for (const s of [c, d]) K.quad([[-a, yc(s), s], [a, yc(s), s], [a, yc(s) + 0.03, s], [-a, yc(s) + 0.03, s]], W.trim2);
    }
    for (const [t, s] of [[-1.9, 3.6], [0, 3.6], [1.9, 3.6], [-1.9, 5.4], [1.9, 5.4], [-1.9, 6.6], [1.9, 6.6], [0, 7.5], [-1, 7.8], [1, 7.8]]) {
      downlight(K, M, t, ceilS(s) - 0.002, s);
    }
    for (const [t, s] of [[-1.5, 3.95], [1.5, 3.95]]) speaker(K, W, [t, ceilS(s) - 0.001, s], 'down', 0.1);
    for (const t of [-1.8, 1.8]) speaker(K, W, [t, ceilS(7.2) - 0.003, 7.2], 'down', 0.09);
    // boxed-in edge above the side windows, with a strip of light along it
    for (const sd of [-1, 1]) {
      K.box(sd * 2.5, sd * 2.645, 2.89, BH - 0.03, 3.17, 3.365, W.lining); K.box(sd * 2.5, sd * 2.512, 2.95, BH - 0.1, 3.166, 3.1705, W.trim); K.box(sd * 2.53, sd * 2.545, 2.95, BH - 0.1, 3.164, 3.1705, M.lamp);
    }
  }

  // --------------------------------- sides below the glazing, and the sill shelf
  for (const sd of [-1, 1]) {
    const ss = [2.87, 4, 5.5, BH, FRONT.s0];
    K.band(ss.map((s) => [sd * 2.64, Math.max(sheer(s) - 0.16, Y.mid + 0.02), s]), ss.map((s) => [sd * 2.64, Y.sill, s]), W.lining, { face: [-sd, 0, 0] });
    K.band(ss.map((s) => [sd * 2.6, Y.sill, s]), ss.map((s) => [sd * 2.76, Y.sill, s]), W.lining, { face: [0, 1, 0] });
  }

  // dark window frames inside, with the thick middle posts of the sliding panes and their catches
  const g = (s, top) => (top ? 2.665 : 2.722), bars = [[3.05, 0.05], [4.2, 0.032], [5.4, 0.04], [6.2, 0.032], [7.02, 0.05], [8.0, 0.05]];
  for (const sd of [-1, 1]) {
    for (const [lo, hi] of [[Y.sill, Y.sill + 0.045], [Y.head - 0.055, Y.head - 0.01]]) { const at = (y) => 2.722 - 0.057 * (y - Y.sill) / (Y.head - Y.sill); K.band([3.05, 8.0].map((s) => [sd * at(lo), lo, s]), [3.05, 8.0].map((s) => [sd * at(hi), hi, s]), W.trim, { face: [-sd, 0, 0] }); }
    for (const [s, w] of bars) K.quad([[sd * (g(s, 0) - 0.003), Y.sill, s - w], [sd * (g(s, 0) - 0.003), Y.sill, s + w], [sd * (g(s, 1) - 0.003), Y.head, s + w], [sd * (g(s, 1) - 0.003), Y.head, s - w]], W.trim, { face: [-sd, 0, 0] });
    for (const s of [4.2, 6.2]) { K.rod([sd * 2.728, Y.sill, s], [sd * 2.672, Y.head, s], 0.03, W.trim, { seg: 4 }); slab(K, M.black, [sd * 2.69, 2.56, s], sd > 0 ? '-t' : '+t', 0.03, 0.13, 0.022); }
  }

  berthAndChart(K, M, W);
  bulkhead(K, M, W, V.bulkheadWindow);
  forwardCockpit(K, M, W);
  V.saloon(K, M, W);
}

// ---------------------------------------------------------------------- port side

function berthAndChart(K, M, W) {
  // pilot berth outboard, above the owner's berth head (open underneath: see the hull)
  K.faces(-2.62, -1.5, 2.88, 5.13, y0, y0 + 0.8, W.cream, ['+t']);
  K.faces(-2.62, -1.5, 2.88, 5.13, y0 + 0.78, y0 + 0.8, W.lining, ['top', 'fwd']);
  for (const [a, b] of [[2.98, 4.05], [4.055, 5.12]]) cushioned(K, W, W.cream, -2.6, -1.47, a, b, y0 + 0.8, y0 + 0.95);
  slice(K, W.cream, [[2.95, y0 + 0.955], [3.62, y0 + 0.955], [3.6, y0 + 0.985], [3.12, y0 + 1.16], [3.0, y0 + 1.175], [2.95, y0 + 1.15]], -2.54, -1.53); // reclining headrest
  for (const t of [-2.54, -1.53]) for (const [a, b] of [[[3.6, 0.985], [3.12, 1.16]], [[3.12, 1.16], [3.0, 1.175]]]) tint(K.rod([t, y0 + a[1], a[0]], [t, y0 + b[1], b[0]], 0.005, W.print, { seg: 4, open: true }), 'cream');
  folded(K, W.denim, -2.42, -1.62, 4.3, 4.78, y0 + 0.952, 3, 0.02); pad(K, W, W.denim, [-2.04, y0 + 0.952, 3.85], 'up', 0.52, 0.36, 0.14, { turn: 6 });
  tint(K.rod([-1.496, y0 + 0.79, 2.9], [-1.496, y0 + 0.79, 5.12], 0.005, W.print, { seg: 4 }), 'cream');

  // cabinets and chart table
  K.faces(-2.64, -2.02, 5.13, 6.26, y0, TOP, W.walnut, ['+t']);
  fronts(K, W, W.walnut, [-2.02, y0 + 0.07, 5.33], '+t', 0.92, 0.6, [[0, 0.46, 0, 0.6, 'u'], [0.46, 0.92, 0, 0.6, 'u']], { d: 0.008 }); K.box(-2.02, -2.0, 5.33, 6.25, y0, y0 + 0.07, W.trim);
  decal(K, W, 'slats', rectOn([-2.011, y0 + 0.17, 5.56], '+t', 0.26, 0.16));
  plank(K, W, rect(-2.64, -2.0, 5.13, 6.26), TOP - 0.04, TOP); K.rod([-2.003, TOP - 0.02, 5.13], [-2.003, TOP - 0.02, 6.26], 0.0195, W.walnut, { seg: 8 });
  K.faces(-2.03, -1.5, 5.13, 5.32, y0, TOP - 0.04, W.walnut, ['fwd', 'top', '+t']);
  K.sheet(6.266, [[-2.02, y0], [-2.3, y0], [-2.3, 1.98], [-2.66, 1.98], [-2.66, TOP], [-2.02, TOP]], W.lining);
  // desk: raised lip round the free edge, leather let into the top, a shaped bracket under it
  const yD = y0 + 0.74, lip = [[-1.5, 5.605], [-1.42, 5.612], [-1.3, 5.69], [-1.235, 5.92], [-1.3, 6.15], [-1.42, 6.228], [-2.0, 6.232]];
  plank(K, W, [[-2.02, 5.6], [-1.42, 5.6], [-1.28, 5.68], [-1.22, 5.92], [-1.28, 6.16], [-1.42, 6.24], [-2.02, 6.24]], yD - 0.07, yD);
  tube(K, W.walnut, lip.map(([t, s]) => [t, yD + 0.008, s]), 0.013, { n: 26, seg: 6 });
  K.prism(rrect(-1.9, -1.46, 5.7, 6.14, 0.03), yD, yD + 0.004, M.black); for (const [a, b] of [[[-1.885, 5.715], [-1.475, 5.715]], [[-1.885, 6.125], [-1.475, 6.125]], [[-1.885, 5.715], [-1.885, 6.125]], [[-1.475, 5.715], [-1.475, 6.125]]]) tint(K.box(Math.min(a[0], b[0]) - 0.0015, Math.max(a[0], b[0]) + 0.0015, Math.min(a[1], b[1]) - 0.0015, Math.max(a[1], b[1]) + 0.0015, yD + 0.004, yD + 0.0046, W.print), 'mid');
  rib(K, W.walnut, [[-2.0, y0 + 0.2], [-2.0, yD - 0.07], [-1.4, yD - 0.07], [-1.42, yD - 0.12], [-1.72, y0 + 0.44], [-1.86, y0 + 0.2]], 5.895, 5.935);
  book(K, W, -1.72, yD + 0.004, 6.0, 0.16, 0.22, -0.2); tint(K.rod([-1.6, yD + 0.009, 5.76], [-1.49, yD + 0.009, 5.86], 0.004, W.print, { seg: 6 }), 'navy');
  for (const [k, s] of [['thermo', 5.72], ['twin', 5.8], ['socket', 5.88]]) plate(K, W, k, [-2.02, yD + 0.068, s], '+t', 0.07, 0.07, 0.007, k === 'thermo' ? 'black' : 'white');

  // instrument panel on the cabinet, leaning back against the window between two white cheeks
  const PA = 5.2, PB = 6.21, on = (s, v, k = 0) => [-2.2 - 0.2 * v + 0.832 * k, TOP + 0.3 * v + 0.555 * k, s], n = [0.832, 0.555, 0];
  const panel = (mat, a, b, c, d, k) => facet(K, mat, [on(a, c, k), on(b, c, k), on(b, d, k), on(a, d, k)], n);
  panel(M.appliance, PA, PB, 0, 1, 0);
  for (const [kind, a, b, c, d] of [['chart', 5.34, 5.82, 0.1, 0.92], ['wind', 5.86, 6.16, 0.5, 0.92], ['num', 5.86, 6.0, 0.1, 0.45], ['num', 6.02, 6.16, 0.1, 0.45]]) {
    K.screen(kind, [on(a, c, 0.003), on(b, c, 0.003), on(b, d, 0.003), on(a, d, 0.003)], [1, 0.5, 0]);
    const m = 0.012, e = 0.03; for (const [x0, x1, z0, z1] of [[a - m, b + m, c - e, c], [a - m, b + m, d, d + e], [a - m, a, c, d], [b, b + m, c, d]]) tint(panel(W.print, x0, x1, z0, z1, 0.004), 'mid'); // bezel
  }
  for (const [cell, c, d] of [['breaker', 0.36, 0.92], ['charger', 0.06, 0.32]]) decal(K, W, cell, [on(5.215, c, 0.002), on(5.32, c, 0.002), on(5.32, d, 0.002), on(5.215, d, 0.002)]);
  for (const s of [PA - 0.016, PB]) slice2(K, W.gloss, s, s + 0.016);
  K.quad([[-2.4, TOP + 0.3, PA], [-2.4, TOP + 0.3, PB], [-2.62, TOP + 0.3, PB], [-2.62, TOP + 0.3, PA]], W.trim, { face: [0, 1, 0] }); K.rod([-2.398, TOP + 0.298, PA], [-2.398, TOP + 0.298, PB], 0.008, W.trim, { seg: 6 });
  // radio handset on its hook at the after cheek
  slab(K, M.black, [-2.33, TOP + 0.13, PA - 0.016], 'aft', 0.05, 0.13, 0.03); plate(K, W, 'phone', [-2.33, TOP + 0.13, PA - 0.046], 'aft', 0.046, 0.115, 0.003, 'black');
  tube(K, M.black, [[-2.33, TOP + 0.06, PA - 0.03], [-2.3, TOP + 0.012, PA - 0.045], [-2.22, TOP + 0.01, PA - 0.04], [-2.16, TOP + 0.02, PA - 0.01], [-2.2, TOP + 0.03, PA + 0.0]], 0.005, { n: 12, seg: 5 });
}
/** White cheek at either end of the chart-table panel: follows the panel and sweeps up to the window. */
const slice2 = (K, mat, s0, s1) => rib(K, mat, [[-2.16, TOP], [-2.2, TOP + 0.05], [-2.36, TOP + 0.3], [-2.43, TOP + 0.345], [-2.62, TOP + 0.36], [-2.62, TOP]], s0, s1);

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
  soft(K, -2.3, -1.4, BH - 0.07, BH - 0.025, 2.3, 2.86, M.appliance, 0.01);                           // television, repeating the plotter
  for (const [cell, t, w, h] of [['epanel', -1.52, 0.11, 0.15], ['monitor', -1.68, 0.11, 0.15], ['start', -1.9, 0.2, 0.1]]) plate(K, W, cell, [t, 2.17, BH - 0.022], 'aft', w, h, 0.014, 'black'); // switch panels below it
  // pull handles on the sliding leaf, its track, and the lock
  for (const [side, z] of [['aft', BH - 0.035], ['fwd', BH + 0.035]]) { const k = side === 'aft' ? -1 : 1; slab(K, M.black, [0.035, y0 + 1.0, z], side, 0.035, 0.2, 0.008); K.rod([0.035, y0 + 1.15, z + k * 0.04], [0.035, y0 + 1.5, z + k * 0.04], 0.01, M.steel, { seg: 8 }); for (const y of [1.18, 1.47]) K.rod([0.035, y0 + y, z], [0.035, y0 + y, z + k * 0.04], 0.007, M.steel, { seg: 6 }); }
  for (const d of [-0.018, 0.018]) K.box(-H + 0.03, H - 0.03, BH + d - 0.003, BH + d + 0.003, y0 + 0.012, y0 + 0.017, M.alu);
  K.screen('chart', [[-2.28, 2.32, BH - 0.07], [-1.42, 2.32, BH - 0.07], [-1.42, 2.84, BH - 0.07], [-2.28, 2.84, BH - 0.07]], [0, 0, 1]);
  if (!win) return;
  K.quad(WIN.map(([t, y]) => [t, y, BH]), M.glass);
  for (const t of [wa, wb]) K.box(t - 0.018, t + 0.018, BH - 0.03, BH + 0.03, wl - 0.018, wh + 0.018, W.trim);
  for (const y of [wl, wh]) K.box(wa, wb, BH - 0.03, BH + 0.03, y - 0.018, y + 0.018, W.trim);
}
