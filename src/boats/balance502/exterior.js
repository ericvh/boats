// Superstructure and deck gear: hardtop and coachroof, glazing, cockpit, both
// helm positions, foredeck and rig.

import * as THREE from 'three';
import { Y, Do, Dr, sheer, hb, roofTop, roofLow } from './lines.js';
import { range, uniq } from './hull.js';
import { CLOTH } from './mats.js';
import { cushion } from './soft.js';

/** Full outline, port side round the bow end to starboard, from a starboard half given aft to centreline. */
const mirror = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];

// Starboard half of the saloon glazing, aft to centreline (there is no centre mullion on the 502).
export const GLASS_FOOT = [[2.88, 5.65], [2.9, 7.3], [2.2, 8.55], [0.98, 9.05], [0, 9.05]];
const GLASS_HEAD = [[2.74, 5.65], [2.7, 6.8], [2.06, 8.0], [0.95, 8.46], [0, 8.46]];
export const BH = 5.38;                                    // cockpit bulkhead
export const HELM_CUT = { t0: 1.17, t1: 2.95, s0: 3.78, s1: 4.98 }; // opening in the hardtop over the upper helm
export const ROOF_HATCH = { t0: -0.65, t1: 0.65, s0: 7.1, s1: 7.6 };
export const CABIN_HATCH = [1.375, 1.925, 9.965, 10.515];  // |t| and s range of the hatches over the forward berths

const inside = (b, t, s) => t > b.t0 && t < b.t1 && s > b.s0 && s < b.s1;

export function buildExterior(K, M, X) {
  const cush = (t0, t1, s0, s1, y0, y1, mat = X.pewter, r = 0.045) => K.rbox(t0, t1, s0, s1, y0, y1, mat, r);
  roof(K, M, X);
  cabin(K, M);
  cockpit(K, M, X, cush);
  helms(K, M, X, cush);
  foredeck(K, M);
  rig(K, M, X);
}

// ------------------------------------------------------- hardtop / coachroof

function roof(K, M) {
  const C = HELM_CUT, R = ROOF_HATCH;
  const ss = uniq([...range(2.05, 8.88, 0.2), 2.08, 2.2, 2.32, 2.45, 2.62, 2.85, C.s0, C.s1, BH, R.s0, R.s1, 7.75, 8.3, 8.6, 8.75, 8.85]);
  const ts = uniq([...range(-2.95, 2.95, 0.295), C.t0, R.t0, R.t1]);
  const clampT = (t, s) => Math.max(-hb(s), Math.min(hb(s), t));
  const surf = (f) => ss.map((s) => ts.map((t) => { const u = clampT(t, s); return new THREE.Vector3(u, f(u, s), -s); }));
  const solid = (i, j) => {
    const t = (ts[j] + ts[j + 1]) / 2, s = (ss[i] + ss[i + 1]) / 2;
    const w = Math.max(hb(ss[i]), hb(ss[i + 1]));
    if (Math.min(Math.abs(ts[j]), Math.abs(ts[j + 1])) >= w - 1e-6) return false;
    return !inside(C, t, s) && !inside(R, t, s);
  };
  const aft = (i) => ss[i + 1] <= BH + 1e-6;
  K.grid(surf(roofTop), M.gel, { face: [0, 1, 0], only: solid, walk: true });
  K.grid(surf(roofLow), M.gel, { face: [0, -1, 0], only: (i, j) => solid(i, j) && aft(i) });
  K.grid(surf(roofLow), M.liner, { face: [0, -1, 0], only: (i, j) => solid(i, j) && !aft(i) });

  // edges: outline, helm opening, hatch
  const edge = (pts) => K.band(pts.map(([t, s]) => [t, roofTop(t, s), s]), pts.map(([t, s]) => [t, roofLow(t, s), s]), M.gel2);
  edge(ss.map((s) => [-hb(s), s]));
  edge(ss.filter((s) => s <= C.s0 + 1e-6).map((s) => [hb(s), s]));
  edge(ss.filter((s) => s >= C.s1 - 1e-6).map((s) => [hb(s), s]));
  for (const s of [2.05, 8.88]) edge([[-0.3, s], [0, s], [0.3, s]]);
  for (const s of [C.s0, C.s1]) edge(range(C.t0, hb(s), 0.3).map((t) => [t, s]));
  edge([[C.t0, C.s0], [C.t0, C.s1]]);
  const hr = uniq([R.t0, ...ts.filter((t) => t > R.t0 && t < R.t1), R.t1]); // follow the camber of the ceiling
  for (const s of [R.s0, R.s1]) edge(hr.map((t) => [t, s]));
  for (const t of [R.t0, R.t1]) edge(ss.filter((s) => s >= R.s0 - 1e-6 && s <= R.s1 + 1e-6).map((s) => [t, s]));
  const yh = (t, s) => roofTop(t, s) + 0.015;
  K.quad([[R.t0, yh(R.t0, R.s0), R.s0], [R.t1, yh(R.t1, R.s0), R.s0], [R.t1, yh(R.t1, R.s1), R.s1], [R.t0, yh(R.t0, R.s1), R.s1]], M.glass);
  K.pipe([[R.t0, yh(0.65, R.s0), R.s0], [R.t1, yh(0.65, R.s0), R.s0], [R.t1, yh(0.65, R.s1), R.s1], [R.t0, yh(0.65, R.s1), R.s1], [R.t0, yh(0.65, R.s0), R.s0]], 0.018, M.black);

  // solar: four recessed panels to port, one abaft the helm (positions from aerial photos)
  const panel = (t0, t1, s0, s1) => {
    const a = range(s0, s1, 0.4), n = 5;
    K.grid(a.map((s) => Array.from({ length: n + 1 }, (_, k) => { const t = t0 + ((t1 - t0) * k) / n; return new THREE.Vector3(t, roofTop(t, s) + 0.012, -s); })),
      M.solar, { face: [0, 1, 0] });
  };
  for (let i = 0; i < 4; i++) panel(-2.42, -0.72, 2.6 + 1.02 * i, 3.56 + 1.02 * i);
  panel(0.08, 1.02, 2.6, 4.2);
  // aft stanchions carrying the hardtop
  for (const sd of [-1, 1]) K.rod([sd * 1.74, Y.sole, 2.2], [sd * 1.74, roofLow(1.74, 2.3) + 0.01, 2.2], 0.03, M.black, { seg: 12 });
  // cockpit downlights
  for (const [t, s] of [[-1.5, 3.4], [-1.5, 4.7], [0, 3.1], [0, 4.6], [0.8, 3.1], [0.6, 4.9]]) {
    const y = roofLow(t, s); K.box(t - 0.045, t + 0.045, s - 0.045, s + 0.045, y - 0.012, y + 0.003, M.lamp);
  }
}

// ---------------------------------------------- cabin sides, windows, bulkhead

function cabin(K, M) {
  const foot = mirror(GLASS_FOOT), head = mirror(GLASS_HEAD), out = { face: [0, 0, -1] };
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(t, s) : y, s]);
  K.band(rail(foot, Y.fore - 0.03), rail(foot, Y.sill), M.gel2, out);
  K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out);
  K.band(rail(head, Y.winTop), rail(head, (t, s) => roofLow(t, s) + 0.02), M.gel2, out);
  foot.forEach(([t, s], i) => { if (Math.abs(t) > 1e-6) K.rod([t, Y.sill - 0.02, s], [head[i][0], Y.winTop + 0.03, head[i][1]], 0.05, M.gel, { seg: 10 }); });

  // solid cabin side aft of the windows, curving out past the bulkhead to shelter the cockpit
  for (const sd of [-1, 1]) {
    const lo = [[4.78, 1.9], [4.78, 2.05], [4.86, 2.35], [5.0, 2.6], [5.02, 2.95]];
    for (let i = 0; i < lo.length - 1; i++) {
      const [sa, ya] = lo[i], [sb, yb] = lo[i + 1], t = (y) => sd * (2.88 - 0.14 * Math.max(0, (y - 2.05) / 0.85));
      K.quad([[t(ya), ya, sa], [t(yb), yb, sb], [t(yb), yb, 5.66], [t(ya), ya, 5.66]], M.gel2, { face: [sd, 0, 0] });
      K.quad([[t(ya) - sd * 0.06, ya, sa], [t(yb) - sd * 0.06, yb, sb], [t(yb) - sd * 0.06, yb, 5.66], [t(ya) - sd * 0.06, ya, 5.66]], M.gel2, { face: [-sd, 0, 0] });
      K.quad([[t(ya), ya, sa], [t(yb), yb, sb], [t(yb) - sd * 0.06, yb, sb], [t(ya) - sd * 0.06, ya, sa]], M.gel2, { face: [0, 0, 1] });
    }
  }

  // cockpit bulkhead: door to the sole, and the window above the counters either side of it
  const top = [2.8, 2.4, 1.6, 0.8, 0, -0.8, -1.6, -2.4, -2.8].map((t) => [t, roofLow(t, BH) + 0.015]);
  const yT = 2.95, hole = [[-0.62, 1.015], [0.42, 1.015], [0.42, 1.93], [1.47, 1.93], [1.47, yT], [-1.22, yT], [-1.22, 1.93], [-0.62, 1.93]];
  K.sheet(BH, [[-1.9, Y.sole - 0.03], [1.85, Y.sole - 0.03], [1.85, 1.8], [2.84, 1.9], ...top, [-2.84, 1.9], [-1.9, 1.8]], M.gel2, { holes: [hole] });
  const fr = [...hole.slice(1), hole[0]];
  fr.slice(0, -1).forEach((p, i) => { const q = fr[i + 1]; K.rod([p[0], p[1], BH], [q[0], q[1], BH], 0.028, M.black, { seg: 6 }); });
  K.box(-0.62, 0.42, BH - 0.04, BH + 0.06, Y.sole, Y.sole + 0.012, M.black);      // track
  for (const s of [BH + 0.05, BH + 0.09]) {                                       // folded glass panels, parked to port
    K.quad([[-1.2, 1.95, s], [-0.64, 1.95, s], [-0.64, yT - 0.02, s], [-1.2, yT - 0.02, s]], M.glass);
    K.pipe([[-1.2, 1.95, s], [-0.64, 1.95, s], [-0.64, yT - 0.02, s], [-1.2, yT - 0.02, s], [-1.2, 1.95, s]], 0.014, M.black, { seg: 6 });
  }
}

// ----------------------------------------------------------------- cockpit

function cockpit(K, M, X, cush) {
  const y = Y.sole, seat = 1.42;
  const e = (a, b) => range(a, b, 0.3).map((s) => [Do(s) - 0.2, s]);
  // sole: aft decks over the engine rooms (non-skid) and the cockpit proper (woven covering)
  for (const sd of [-1, 1]) {
    K.prism([[1.5, 1.95], [1.5, 1.86], [1.85, 1.6], [1.93, 1.53], ...e(1.53, 3.0), [1.5, 3.0]].map(([u, s]) => [sd * u, s]), y - 0.05, y, M.nonskid, { walk: true });
  }
  K.box(-1.5, 1.5, 1.9, 3.0, y - 0.05, y, X.weaveOut, { walk: true });
  K.box(-1.9, 1.85, 3.0, BH, y - 0.05, y, X.weaveOut, { walk: true });
  K.box(-0.5, 0.4, 4.78, 5.32, y, y + 0.012, X.pewter, { walk: true });          // door mat

  // port: L-shaped settee round the table, with a raised daybed over the aft cabin behind it
  K.faces(-1.9, -1.45, 2.985, 5.34, y, seat, M.gel, ['+t', 'aft', 'top']);
  K.box(-1.45, -0.62, 4.68, 5.34, y, seat, M.gel);
  cush(-1.8, -1.45, 3.07, 5.2, seat, seat + 0.12); cush(-1.45, -0.64, 4.7, 5.2, seat, seat + 0.12);
  cush(-1.9, -1.78, 3.07, 5.2, seat + 0.04, 1.94); cush(-1.88, -0.64, 5.18, 5.33, seat + 0.08, 1.93);
  K.quad([[-1.9, seat - 0.02, 2.985], [-1.9, seat - 0.02, BH], [-1.9, 1.79, BH], [-1.9, 1.79, 2.985]], M.gel2, { face: [1, 0, 0] }); // closes off the aft cabin
  for (const [sd, u, s1] of [[-1, 1.9, BH], [1, 1.85, HELM_CUT.s0]]) {               // coaming tops
    const pts = range(3.0, s1, 0.3);
    K.band(pts.map((s) => [sd * u, 1.785, s]), pts.map((s) => [sd * Dr(s), 1.785, s]), M.gel, { face: [0, 1, 0] });
  }
  cush(-2.86, -1.92, 3.1, 3.96, 1.785, 1.89); cush(-2.86, -1.92, 3.98, 4.84, 1.785, 1.89);
  cush(-2.84, -1.94, 4.86, 5.0, 1.85, 2.2);
  K.prism([[-1.45, 3.1], [-1.36, 3.05], [-0.68, 3.05], [-0.6, 3.14], [-0.6, 4.55], [-0.68, 4.64], [-1.36, 4.64], [-1.45, 4.55]], y + 0.7, y + 0.745, M.counter);
  for (const s of [3.45, 4.2]) { K.rod([-1.02, y, s], [-1.02, y + 0.7, s], 0.045, M.steel, { seg: 14 }); K.rod([-1.02, y, s], [-1.02, y + 0.015, s], 0.14, M.steel, { seg: 18 }); }
  for (const s of [3.35, 3.95]) { K.rbox(-0.56, -0.18, s, s + 0.4, y, y + 0.36, M.gel, 0.04); cush(-0.56, -0.18, s, s + 0.4, y + 0.36, y + 0.46, M.gel); }

  // aft: transom seat and the grill unit beside it
  K.box(-1.4, 0.73, 1.95, 2.63, y, seat + 0.04, M.gel);
  cush(-1.38, 0.71, 2.06, 2.65, seat + 0.04, seat + 0.16); cush(-1.38, 0.71, 1.95, 2.1, seat + 0.14, 1.92);
  K.prism([[0.75, 1.95], [1.66, 1.95], [1.66, 2.36], [1.4, 2.65], [0.75, 2.65]], y, 1.86, M.gel);
  K.prism([[0.73, 1.94], [1.68, 1.94], [1.68, 2.37], [1.41, 2.67], [0.73, 2.67]], 1.86, 1.89, M.counter);
  K.quad([[0.82, y + 0.12, 2.654], [1.34, y + 0.12, 2.654], [1.34, y + 0.74, 2.654], [0.82, y + 0.74, 2.654]], M.nonskid, { face: [0, 0, -1] });

  // starboard: lounge seat facing aft, back to back with the lower helm seat
  const L = [[0.66, 3.66], [0.68, 3.24], [0.95, 3.14], [1.4, 3.05], [1.85, 3.0], [1.85, 3.66]];
  K.prism(L, y, seat, M.gel);
  K.prism(L.map(([t, s]) => [1.25 + (t - 1.25) * 0.97, 3.36 + (s - 3.36) * 0.97]), seat, seat + 0.12, X.pewter);
  cush(0.68, 1.83, 3.54, 3.7, seat + 0.1, 2.0); cush(1.72, 1.85, 3.06, 3.56, seat + 0.1, 1.92);
  K.quad([[1.85, y, 3.0], [1.85, y, 3.78], [1.85, 1.785, 3.78], [1.85, 1.785, 3.0]], M.gel, { face: [-1, 0, 0] });

  // scatter cushions, where the photographs show them
  cushion(K, X, CLOTH.blue, [-1.61, 1.765, 3.6], 0.48, 0.48, 0.16, 90, 0.3);
  cushion(K, X, CLOTH.orange, [-1.05, 1.675, 5.07], 0.42, 0.28, 0.13, 180, 0.3);
  cushion(K, X, CLOTH.orange, [-2.52, 2.085, 4.71], 0.46, 0.42, 0.15, 180, 0.35, 0.06);
  cushion(K, X, CLOTH.sand, [-2.3, 2.02, 4.5], 0.5, 0.3, 0.13, 184, 0.5);
  cushion(K, X, CLOTH.orange, [1.5, 1.725, 3.41], 0.4, 0.38, 0.14, 188, 0.3);
  cushion(K, X, CLOTH.blue, [0.34, 1.79, 2.23], 0.46, 0.46, 0.16, 0, 0.3);
}

// ------------------------------------------------ VersaHelm, upper and lower

function helms(K, M, X, cush) {
  const y = Y.sole, f = Y.helm;
  // lower helm: seat, footrest, console under the galley window
  K.box(0.66, 1.55, 3.7, 4.36, y, 1.6, M.gel); cush(0.67, 1.54, 3.9, 4.4, 1.6, 1.72); cush(0.67, 1.54, 3.72, 3.92, 1.66, 2.06);
  K.pipe([[0.75, 1.3, 4.36], [0.75, 1.3, 4.57], [1.27, 1.3, 4.57], [1.27, 1.3, 4.36]], 0.018, M.black);
  K.box(0.64, 1.53, 5.12, 5.34, y, 1.84, M.gel);
  K.quad([[0.64, 1.76, 5.08], [1.53, 1.76, 5.08], [1.53, 1.93, 5.33], [0.64, 1.93, 5.33]], M.appliance, { face: [0, 1, 0.5] });
  K.quad([[0.64, 1.4, 5.11], [1.53, 1.4, 5.11], [1.53, 1.76, 5.08], [0.64, 1.76, 5.08]], M.gel, { face: [0, 0, 1] });
  K.quad([[0.72, 1.795, 5.12], [1.1, 1.795, 5.12], [1.1, 1.9, 5.275], [0.72, 1.9, 5.275]], X.screen, { face: [0, 1, 0.5], screen: 'chart' });
  K.screen('wind', [[1.15, 1.794, 5.13], [1.48, 1.794, 5.13], [1.48, 1.896, 5.28], [1.15, 1.896, 5.28]], [0, 1, 0.5]);

  // steps up to the upper helm, and its foot well at side-deck height
  K.box(1.28, 1.55, 4.42, 5.02, y, 1.33, M.gel); K.quad([[1.28, 1.333, 4.42], [1.55, 1.333, 4.42], [1.55, 1.333, 5.02], [1.28, 1.333, 5.02]], M.nonskid, { walk: true, face: [0, 1, 0] });
  K.box(1.55, 1.85, 3.78, BH, y, 1.66, M.gel); K.quad([[1.55, 1.663, 4.4], [1.85, 1.663, 4.4], [1.85, 1.663, BH], [1.55, 1.663, BH]], M.nonskid, { walk: true, face: [0, 1, 0] });
  K.quad([[1.85, 1.6, 3.78], [1.85, 1.6, BH], [1.85, f, BH], [1.85, f, 3.78]], M.gel, { face: [-1, 0, 0] });
  K.quad([[1.85, 1.78, 3.78], [2.97, 1.78, 3.78], [2.97, f, 3.78], [1.85, f, 3.78]], M.gel, { face: [0, 0, 1] });
  const hs = range(3.78, BH, 0.4);
  K.band(hs.map((s) => [1.85, f, s]), hs.map((s) => [Dr(s), f, s]), M.nonskid, { walk: true, face: [0, 1, 0] });
  K.band(hs.map((s) => [Dr(s), sheer(s), s]), hs.map((s) => [Dr(s), f, s]), M.gel2, { face: [1, 0, 0] });

  // upper seat: a moulded pod on two columns, with a window through its back
  for (const t of [1.76, 2.3]) K.rod([t, 1.78, 4.0], [t, 2.46, 4.0], 0.075, M.gel, { seg: 16 });
  K.rbox(1.5, 2.56, 3.84, 4.4, 2.42, 2.56, M.gel, 0.06); cush(1.54, 2.52, 3.95, 4.4, 2.56, 2.66);
  K.rbox(1.5, 2.56, 3.82, 3.93, 2.5, 2.72, M.gel, 0.04); K.rbox(1.5, 2.56, 3.82, 3.93, 2.98, 3.22, M.gel, 0.04);
  for (const t of [1.5, 2.46]) K.rbox(t, t + 0.1, 3.82, 3.93, 2.6, 3.1, M.gel, 0.03);
  cush(1.56, 2.5, 3.92, 3.99, 3.0, 3.2);

  // the wheel on its swinging arm, raised; it swings 90 degrees inboard to the lower helm
  const hub = [2.04, 2.93], s = 4.83, r = 0.43;
  K.rbox(1.92, 2.16, 4.86, 5.02, f, 2.22, M.gel, 0.04);
  K.rbox(1.97, 2.11, 4.88, 4.98, 2.1, hub[1] + 0.07, M.gel, 0.04);
  K.as('wheel', () => {
    K.add(new THREE.TorusGeometry(r, 0.017, 8, 44).translate(hub[0], hub[1], -s), M.black);
    K.rod([hub[0], hub[1], s], [hub[0], hub[1], 4.9], 0.045, M.black, { seg: 14 });
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; K.rod([hub[0], hub[1], s], [hub[0] + r * Math.sin(a), hub[1] + r * Math.cos(a), s], 0.009, M.black); }
  }, { at: [hub[0], hub[1], s], r });

  // winches, clutches and display on the coachroof just ahead
  for (const t of [1.78, 2.08, 2.38]) { const z = roofTop(t, 5.32); K.rod([t, z - 0.01, 5.32], [t, z + 0.18, 5.32], 0.085, M.black, { seg: 16, r2: 0.065 }); }
  for (const t of [1.84, 2.11, 2.42]) K.box(t - 0.11, t + 0.11, 5.62, 5.82, roofTop(2.4, 5.7) - 0.02, roofTop(1.7, 5.7) + 0.05, M.black);
  K.rbox(1.22, 1.56, 5.04, 5.12, 3.12, 3.36, M.black, 0.02);
  K.quad([[1.24, 3.15, 5.035], [1.54, 3.15, 5.035], [1.54, 3.34, 5.035], [1.24, 3.34, 5.035]], M.appliance, { face: [0, 0, 1], screen: 'chart' });
}

// ---------------------------------------------------------------- foredeck

function foredeck(K, M) {
  const edge = [...range(BH, 11.35, 0.4), 11.52, 11.6, 11.65].map((s) => [s > 11.6 ? 2.1 : Dr(s), s]);
  const foot = [[2.87, BH], ...GLASS_FOOT.slice(0, 4)].map(([t, s]) => [Math.min(t, Dr(s) - 0.02), s]);
  const [h0, h1, h2, h3] = CABIN_HATCH;
  const hole = (sd) => [[sd * h0, h2], [sd * h1, h2], [sd * h1, h3], [sd * h0, h3]];
  K.prism([...edge, ...edge.slice().reverse().map(([t, s]) => [-t, s]), ...foot.map(([t, s]) => [-t, s]), ...foot.slice().reverse()],
    Y.fore - 0.03, Y.fore, M.nonskid, { walk: true, holes: [hole(1), hole(-1)] });
  const y = Y.fore;
  for (const sd of [-1, 1]) {
    K.quad([[sd * h0, y + 0.02, h2], [sd * h1, y + 0.02, h2], [sd * h1, y + 0.02, h3], [sd * h0, y + 0.02, h3]], M.glass, { walk: true, face: [0, 1, 0] });
    K.pipe([...hole(sd), hole(sd)[0]].map(([t, s]) => [t, y + 0.015, s]), 0.022, M.black, { seg: 6 });
    K.box(sd * 2.24, sd * 2.54, 8.75, 9.05, y - 0.01, y + 0.025, M.darkGlass);
    K.box(sd * 3.27, sd * 3.57, 6.4, 6.7, sheer(6.5) - 0.01, sheer(6.5) + 0.025, M.darkGlass);
    K.box(sd * 3.2, sd * 3.5, 4.1, 4.4, sheer(4.2) - 0.01, sheer(4.2) + 0.025, M.darkGlass);
    K.box(sd * 2.48, sd * 3.08, 11.95, 12.6, sheer(12.3) - 0.01, sheer(12.3) + 0.03, M.darkGlass);
    for (const s of [5.35, 9.45]) K.box(sd * (Do(s) - 0.15), sd * (Do(s) - 0.08), s - 0.14, s + 0.14, sheer(s), sheer(s) + 0.05, M.steel);
  }
  for (const s of [10.24, 11.22]) K.box(-0.28, 0.28, s - 0.28, s + 0.28, y - 0.01, y + 0.028, M.darkGlass); // deck lockers between the cabins
  const track = Array.from({ length: 13 }, (_, k) => { const t = -1.6 + (3.2 * k) / 12; return [t, y + 0.03, 9.66 - 0.06 * t * t]; });
  K.pipe(track, 0.016, M.black); for (const k of [0, 6, 12]) K.rod([track[k][0], y, track[k][2]], track[k], 0.03, M.black);
}

// --------------------------------------------------------------------- rig

function rig(K, M, X) {
  const foot = [0, Y.fore, 9.3], top = 22.1, rake = 0.07;
  const at = (h) => [0, h, foot[2] - (h - foot[1]) * rake];
  K.rod(foot, at(top), 0.14, M.black, { seg: 18, r2: 0.1 });
  K.box(-0.2, 0.2, 9.08, 9.52, Y.fore, Y.fore + 0.05, M.black);
  K.rod(at(top), [0, 22.4, at(top)[2]], 0.01, M.black);
  const neck = [0, 3.64, 9.05], clew = [0, 4.35, 1.45];
  K.as('boom', () => {
    K.rod(neck, clew, 0.12, M.black, { seg: 14, r2: 0.11 });
  });
  K.as('mainStow', () => {
    K.rod([0, 4.05, 8.75], [0, 4.6, 1.75], 0.24, X.canvas, { seg: 14, r2: 0.14 });   // mainsail in its stack bag
  });
  for (const sd of [-1, 1]) {
    const ch = [sd * 3.84, sheer(6.95) + 0.05, 6.95];
    K.box(sd * 3.81, sd * 3.87, 6.88, 7.02, sheer(6.95), sheer(6.95) + 0.07, M.steel);
    const sp = at(10.9), tip = [sd * 1.15, 10.95, sp[2] - 0.6];
    K.rod(sp, tip, 0.035, M.black);
    K.rod(ch, at(10.6), 0.005, M.steel); K.rod(ch, at(19.9), 0.006, M.steel);
    K.pipe([at(19.9), tip, at(2.6)], 0.005, M.steel);                               // diamonds
    K.as('mainStow', () => {
      K.rod([sd * 0.3, 4.6, 3.0], at(12.5), 0.004, M.rope); K.rod([sd * 0.3, 4.3, 6.0], at(12.5), 0.004, M.rope);
    });
  }
  const tack = [0, 1.82, 14.43], hound = at(19.9), along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
  K.rod(tack, hound, 0.005, M.steel);
  K.as('jibStow', () => {
    K.rod(along(0.05), along(0.95), 0.07, X.canvas, { seg: 12 });                     // self-tacking jib, furled (orange sun strip)
  });
  K.rod(along(0.032), along(0.05), 0.09, M.black, { seg: 12 });
  K.as('mainStow', () => {
    for (const sd of [-1, 1]) K.rod([0, 4.2, 1.6], [sd * 0.55, 1.88, 1.88], 0.007, M.rope); // mainsheet (no traveller)
  });
}
