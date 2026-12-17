// Superstructure and deck gear: hardtop and coachroof, glazing, cockpit, both
// helm positions, foredeck and rig.

import * as THREE from 'three';
import { S, Y, COAM, Do, Di, Dr, sheer, hb, roofTop, roofLow } from './lines.js';
import { range, uniq } from './hull.js';
import { CLOTH } from './finishes.js';
import { cushion, drape } from './soft.js';

/** Full outline, port side round the bow end to starboard, from a starboard half given aft to centreline. */
const mirror = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];

// Starboard half of the saloon glazing, aft to centreline: two side panes, a corner pane and the centre pane.
export const GLASS_FOOT = [[2.86, 5.6], [2.84, 6.69], [2.2, 8.29], [0.95, 8.74], [0, 8.74]];
const GLASS_HEAD = [[2.73, 5.6], [2.66, 6.3], [2.06, 7.78], [0.92, 8.2], [0, 8.2]];
export const BH = S.main;                                                // cockpit bulkhead
export const HELM_CUT = { t0: 1.0, t1: 2.6, s0: 3.54, sm: 4.34, s1: 4.84 }; // opening in the hardtop over the upper helm, open to the side deck aft of sm
export const ROOF_HATCH = { t0: -0.42, t1: 0.42, s0: 6.75, s1: 7.35 };
export const CABIN_HATCH = [1.4, 1.9, 9.5, 10.0];                        // |t| and s range of the hatches over the forward berths
export const HEAD_HATCH = [2.34, 2.6, 8.16, 8.44];                       // over the guest shower (port)
export const BOW_HATCH = [2.5, 2.98, 11.1, 11.6];                       // over each bow locker

const inBox = (b, t, s) => t > b.t0 && t < b.t1 && s > b.s0 && s < b.s1;
const inCut = (t, s) => t > HELM_CUT.t0 && s > HELM_CUT.s0 && s < HELM_CUT.s1 && (t < HELM_CUT.t1 || s < HELM_CUT.sm);

export function buildExterior(K, M, X) {
  const cush = (t0, t1, s0, s1, y0, y1, mat = X.deckCushion, r = 0.045) => K.rbox(t0, t1, s0, s1, y0, y1, mat, r);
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
  const ss = uniq([...range(2.08, 8.47, 0.2), 2.11, 2.2, 2.32, 2.48, 2.68, 2.95, C.s0, C.sm, C.s1, BH, R.s0, R.s1, 7.2, 7.89, 8.17, 8.42]);
  const ts = uniq([...range(-2.87, 2.87, 0.287), C.t0, C.t1, R.t0, R.t1]);
  const clampT = (t, s) => Math.max(-hb(s), Math.min(hb(s), t));
  const surf = (f) => ss.map((s) => ts.map((t) => { const u = clampT(t, s); return new THREE.Vector3(u, f(u, s), -s); }));
  const solid = (i, j) => {
    const t = (ts[j] + ts[j + 1]) / 2, s = (ss[i] + ss[i + 1]) / 2;
    const w = Math.max(hb(ss[i]), hb(ss[i + 1]));
    if (Math.min(Math.abs(ts[j]), Math.abs(ts[j + 1])) >= w - 1e-6) return false;
    return !inCut(t, s) && !inBox(R, t, s);
  };
  const aft = (i) => ss[i + 1] <= BH + 1e-6;
  K.grid(surf(roofTop), M.gel, { face: [0, 1, 0], only: solid, walk: true });
  K.grid(surf(roofLow), M.gel, { face: [0, -1, 0], only: (i, j) => solid(i, j) && aft(i) });
  K.grid(surf(roofLow), M.liner, { face: [0, -1, 0], only: (i, j) => solid(i, j) && !aft(i) });

  // edges: outline, helm opening, hatch
  const edge = (pts) => K.band(pts.map(([t, s]) => [t, roofTop(t, s), s]), pts.map(([t, s]) => [t, roofLow(t, s), s]), M.gel2);
  edge(ss.map((s) => [-hb(s), s]));
  edge(ss.filter((s) => s <= C.s0 + 1e-6).map((s) => [hb(s), s]));
  edge(ss.filter((s) => s >= C.sm - 1e-6).map((s) => [hb(s), s]));
  for (const s of [2.08, 8.47]) edge([[-0.3, s], [0, s], [0.3, s]]);
  edge(range(C.t0, hb(C.s0), 0.3).map((t) => [t, C.s0]));
  edge(range(C.t0, C.t1, 0.3).map((t) => [t, C.s1]));
  edge([[C.t1, C.sm], [hb(C.sm), C.sm]]); edge([[C.t1, C.sm], [C.t1, C.s1]]); edge([[C.t0, C.s0], [C.t0, C.s1]]);
  const hr = uniq([R.t0, ...ts.filter((t) => t > R.t0 && t < R.t1), R.t1]); // follow the camber of the ceiling
  for (const s of [R.s0, R.s1]) edge(hr.map((t) => [t, s]));
  for (const t of [R.t0, R.t1]) edge(ss.filter((s) => s >= R.s0 - 1e-6 && s <= R.s1 + 1e-6).map((s) => [t, s]));
  const lid = (b, mat) => {
    const y = (s) => roofTop(0.2, s) + 0.02, c = [[b.t0, b.s0], [b.t1, b.s0], [b.t1, b.s1], [b.t0, b.s1]];
    K.quad(c.map(([t, s]) => [t, y(s), s]), mat, { face: [0, 1, 0] });
    K.pipe([...c, c[0]].map(([t, s]) => [t, y(s), s]), 0.018, M.black);
  };
  lid(R, M.glass); lid({ t0: -0.3, t1: 0.3, s0: 3.5, s1: 3.95 }, M.darkGlass);      // saloon hatch, cockpit vent hatch
  K.quad([[-0.27, 3.045, 3.53], [0.27, 3.045, 3.53], [0.27, 3.045, 3.92], [-0.27, 3.045, 3.92]], M.darkGlass, { face: [0, -1, 0] });

  // solar panels let into the coachroof (number and size estimated)
  const panel = (t0, t1, s0, s1) => {
    const a = range(s0, s1, 0.4), n = 5;
    K.grid(a.map((s) => Array.from({ length: n + 1 }, (_, k) => { const t = t0 + ((t1 - t0) * k) / n; return new THREE.Vector3(t, roofTop(t, s) + 0.01, -s); })),
      M.solar, { face: [0, 1, 0] });
  };
  for (let i = 0; i < 4; i++) panel(-2.4, -0.7, 2.7 + 1.0 * i, 3.64 + 1.0 * i);
  panel(0.45, 2.3, 5.95, 6.9);
  // aft stanchions carrying the hardtop
  for (const sd of [-1, 1]) K.rod([sd * 1.74, Y.sole, 2.3], [sd * 1.74, roofLow(1.74, 2.3) + 0.01, 2.36], 0.03, M.black, { seg: 12 });
  for (const [t, s] of [[-1.5, 3.2], [-1.5, 4.6], [0, 2.9], [0, 4.6], [0.7, 3.2]]) { // cockpit downlights
    const y = roofLow(t, s); K.box(t - 0.04, t + 0.04, s - 0.04, s + 0.04, y - 0.01, y + 0.003, M.lamp);
  }
}

// ---------------------------------------------- cabin sides, windows, bulkhead

function cabin(K, M) {
  const foot = mirror(GLASS_FOOT), head = mirror(GLASS_HEAD), out = { face: [0, 0, -1] };
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(t, s) : y, s]);
  K.band(rail(foot, Y.fore - 0.03), rail(foot, Y.sill), M.gel2, out);
  K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out);
  K.band(rail(head, Y.winTop), rail(head, (t, s) => roofLow(t, s) + 0.02), M.gel2, out);
  foot.forEach(([t, s], i) => { if (Math.abs(t) > 1e-6) K.rod([t, Y.sill - 0.02, s], [head[i][0], Y.winTop + 0.03, head[i][1]], 0.045, M.gel, { seg: 10 }); });

  // four forward-facing opening portlights: two in the centre pane, one in each corner pane
  const port = (a, b, f0, f1) => { // a, b: pane's foot corners and head corners as [t, s]
    const at = (u, v) => { const y = Y.sill + (Y.winTop - Y.sill) * v, w = (k) => (a[0][k] + (a[1][k] - a[0][k]) * u) * (1 - v) + (b[0][k] + (b[1][k] - b[0][k]) * u) * v; return [w(0), y, w(1)]; };
    K.pipe([at(f0, 0.5), at(f1, 0.5), at(f1, 0.84), at(f0, 0.84), at(f0, 0.5)], 0.015, M.black, { seg: 6 });
  };
  for (const sd of [-1, 1]) {
    const F = GLASS_FOOT.map(([t, s]) => [sd * t, s]), G = GLASS_HEAD.map(([t, s]) => [sd * t, s]);
    port([F[2], F[3]], [G[2], G[3]], 0.28, 0.78); port([F[4], F[3]], [G[4], G[3]], 0.12, 0.8);
  }

  // solid cabin side aft of the windows, curving out past the bulkhead to shelter the cockpit
  for (const sd of [-1, 1]) {
    const lo = [[4.72, Y.fore - 0.12], [4.74, 2.05], [4.84, 2.35], [4.98, 2.6], [5.0, 2.93]];
    for (let i = 0; i < lo.length - 1; i++) {
      const [sa, ya] = lo[i], [sb, yb] = lo[i + 1], t = (y) => sd * (2.86 - 0.13 * Math.max(0, (y - 2.04) / 0.72)), e = 5.61;
      K.quad([[t(ya), ya, sa], [t(yb), yb, sb], [t(yb), yb, e], [t(ya), ya, e]], M.gel2, { face: [sd, 0, 0] });
      K.quad([[t(ya) - sd * 0.06, ya, sa], [t(yb) - sd * 0.06, yb, sb], [t(yb) - sd * 0.06, yb, e], [t(ya) - sd * 0.06, ya, e]], M.gel2, { face: [-sd, 0, 0] });
      K.quad([[t(ya), ya, sa], [t(yb), yb, sb], [t(yb) - sd * 0.06, yb, sb], [t(ya) - sd * 0.06, ya, sa]], M.gel2, { face: [0, 0, 1] });
    }
  }

  // cockpit bulkhead: doorway to the sole, and the opening above the counters either side of it
  const top = [2.78, 2.4, 1.6, 0.8, 0, -0.8, -1.6, -2.4, -2.78].map((t) => [t, roofLow(t, BH) + 0.015]);
  const yT = 2.78, yC = Y.counter + 0.03, hole = [[-0.72, 0.965], [0.3, 0.965], [0.3, yC], [1.47, yC], [1.47, yT], [-1.85, yT], [-1.85, yC], [-0.72, yC]];
  K.sheet(BH, [[-2.05, Y.sole - 0.03], [2.05, Y.sole - 0.03], [2.05, COAM - 0.02], [2.82, Y.fore - 0.12], ...top, [-2.82, Y.fore - 0.12], [-2.05, COAM - 0.02]], M.gel2, { holes: [hole] });
  const fr = [...hole.slice(1), hole[0]];
  fr.slice(0, -1).forEach((p, i) => { const q = fr[i + 1]; K.rod([p[0], p[1], BH], [q[0], q[1], BH], 0.028, M.black, { seg: 6 }); });
  K.box(-0.72, 0.3, BH - 0.04, BH + 0.06, Y.sole, Y.sole + 0.012, M.black);       // track
  for (const s of [BH + 0.05, BH + 0.09, BH + 0.13]) {                            // folding glass doors, parked to starboard
    const c = [[1.02, yC + 0.02, s], [1.45, yC + 0.02, s], [1.45, yT - 0.02, s], [1.02, yT - 0.02, s]];
    K.quad(c, M.glass); K.pipe([...c, c[0]], 0.014, M.black, { seg: 6 });
  }
}

// ----------------------------------------------------------------- cockpit

function cockpit(K, M, X, cush) {
  const y = Y.sole, seat = 1.29, A = S.aft;
  const e = (a, b) => range(a, b, 0.3).map((s) => [Do(s) - 0.2, s]);
  for (const sd of [-1, 1]) { // aft decks over the engine rooms
    K.prism([[1.5, 1.95], [1.5, 1.88], [1.8, 1.79], ...e(S.beam, A), [1.5, A]].map(([u, s]) => [sd * u, s]), y - 0.05, y, X.teak, { walk: true });
  }
  K.box(-1.5, 1.5, 1.9, A, y - 0.05, y, X.teak, { walk: true });
  K.box(-2.0, 2.0, A, BH, y - 0.05, y, X.teak, { walk: true });
  // metal grating at the door, and the striped rug just inside it
  K.box(-0.64, 0.28, 4.52, 5.08, y, y + 0.01, M.alu, { walk: true });
  drape(K, X, CLOTH.grate, [[[-0.62, y + 0.012, 4.54], [-0.62, y + 0.012, 5.06]], [[0.26, y + 0.012, 4.54], [0.26, y + 0.012, 5.06]]]);
  drape(K, X, CLOTH.rug, [[[-0.62, y + 0.012, 5.34], [-0.62, y + 0.012, 5.92]], [[0.22, y + 0.012, 5.34], [0.22, y + 0.012, 5.92]]]);

  // port: L-shaped settee round the table, with a daybed on the coaming behind it
  K.faces(-2.0, -1.5, A + 0.02, 5.17, y, seat, M.gel, ['+t', 'aft', 'top']);
  K.box(-1.5, -0.73, 4.59, 5.17, y, seat, M.gel);
  cush(-1.87, -1.5, A + 0.04, 5.05, seat, seat + 0.12); cush(-1.52, -0.74, 4.58, 5.05, seat, seat + 0.12);
  cush(-2.0, -1.86, A + 0.04, 5.05, seat + 0.06, 1.86);
  cush(-1.95, -1.35, 5.03, 5.17, seat + 0.1, 1.84); cush(-1.33, -0.75, 5.03, 5.17, seat + 0.1, 1.84);
  for (const [sd, s1] of [[-1, BH], [1, 3.72]]) {                                   // coaming sides and tops
    K.quad([[sd * 2.0, seat - 0.4, A], [sd * 2.0, seat - 0.4, s1], [sd * 2.0, COAM, s1], [sd * 2.0, COAM, A]], M.gel2, { face: [-sd, 0, 0] });
    const pts = range(A, s1, 0.3);
    K.band(pts.map((s) => [sd * 2.0, COAM, s]), pts.map((s) => [sd * Dr(s), COAM, s]), M.gel, { face: [0, 1, 0] });
  }
  cush(-2.82, -2.02, 3.3, 4.06, COAM, COAM + 0.1); cush(-2.82, -2.02, 4.08, 4.86, COAM, COAM + 0.1);
  cush(-2.8, -2.04, 4.88, 5.02, COAM + 0.05, COAM + 0.4);
  K.prism([[-1.42, 3.27], [-1.34, 3.19], [-0.81, 3.19], [-0.73, 3.27], [-0.73, 4.5], [-0.81, 4.58], [-1.34, 4.58], [-1.42, 4.5]], y + 0.7, y + 0.745, M.counter);
  for (const s of [3.52, 4.25]) { K.rod([-1.08, y, s], [-1.08, y + 0.7, s], 0.05, M.steel, { seg: 14 }); K.rod([-1.08, y, s], [-1.08, y + 0.018, s], 0.15, M.steel, { seg: 20 }); }

  // aft: raised transom seat and the grill cabinet beside it
  K.box(-1.67, 0.72, 2.02, 2.69, y, seat + 0.08, M.gel);
  cush(-1.65, 0.7, 2.14, 2.71, seat + 0.08, seat + 0.2); cush(-1.65, -0.48, 2.0, 2.16, seat + 0.18, 1.8); cush(-0.46, 0.7, 2.0, 2.16, seat + 0.18, 1.8);
  K.rbox(0.74, 1.72, 2.02, 2.66, y - 0.02, 1.78, M.gel, 0.04); K.rbox(0.74, 1.72, 2.02, 2.66, 1.785, 1.86, M.gel, 0.035); // shown with its lid down
  K.quad([[0.82, y + 0.1, 2.664], [1.64, y + 0.1, 2.664], [1.64, y + 0.72, 2.664], [0.82, y + 0.72, 2.664]], M.nonskid, { face: [0, 0, -1] });

  // starboard: lounge seat facing aft, back to back with the lower helm seat
  K.rbox(0.37, 1.99, A + 0.02, 3.8, y - 0.04, seat, M.gel, 0.04);
  cush(0.38, 1.98, A, 3.68, seat, seat + 0.12); cush(0.38, 1.84, 3.62, 3.8, seat + 0.1, 1.86); cush(1.83, 1.99, A + 0.03, 3.8, seat + 0.1, 1.86);

  K.rod([2.45, COAM, 3.36], [2.45, COAM + 0.19, 3.36], 0.1, M.black, { seg: 16, r2: 0.085 });           // covered winch on the coaming

  // scatter cushions, where the photographs show them
  cushion(K, X, CLOTH.paleBlue, [-2.42, COAM + 0.32, 4.72], 0.46, 0.46, 0.15, 180, 0.35);
  cushion(K, X, CLOTH.mustard, [0.5, 1.72, 2.36], 0.46, 0.46, 0.16, 12, 0.35);
  cushion(K, X, CLOTH.wave, [0.08, 1.72, 2.34], 0.44, 0.44, 0.15, 0, 0.35);
  cushion(K, X, CLOTH.mustard, [-0.42, 1.72, 2.34], 0.44, 0.44, 0.15, -6, 0.35);
  cushion(K, X, CLOTH.wave, [1.58, 1.63, 3.5], 0.44, 0.44, 0.15, 190, 0.35);
}

// ------------------------------------------------ VersaHelm, upper and lower

function helms(K, M, X, cush) {
  const y = Y.sole, f = Y.helm;
  // lower helm: seat, footrest, console beside the doorway
  K.box(0.38, 1.55, 3.82, 4.28, y, 1.5, M.gel); cush(0.39, 1.54, 3.94, 4.32, 1.5, 1.62); cush(0.39, 1.54, 3.8, 3.97, 1.56, 1.94);
  K.pipe([[0.48, 1.22, 4.28], [0.48, 1.22, 4.46], [1.2, 1.22, 4.46], [1.2, 1.22, 4.28]], 0.016, M.black);
  K.box(0.36, 1.48, 4.9, 5.16, y, 1.74, M.gel);
  K.quad([[0.36, 1.68, 4.86], [1.48, 1.68, 4.86], [1.48, 1.86, 5.15], [0.36, 1.86, 5.15]], M.appliance, { face: [0, 1, 0.5] });
  K.quad([[0.42, 1.2, 4.895], [1.42, 1.2, 4.895], [1.42, 1.62, 4.895], [0.42, 1.62, 4.895]], M.appliance, { face: [0, 0, 1] });
  K.quad([[0.36, 1.62, 4.9], [1.48, 1.62, 4.9], [1.48, 1.68, 4.86], [0.36, 1.68, 4.86]], M.gel, { face: [0, 0, 1] });
  for (const [a, b] of [[0.45, 0.85], [0.92, 1.18]]) K.quad([[a, 1.718, 4.9], [b, 1.718, 4.9], [b, 1.83, 5.08], [a, 1.83, 5.08]], X.screen, { face: [0, 1, 0.5], screen: a < 0.9 ? 'chart' : 'wind' });

  // steps up to the upper helm, and its foot well at side-deck height
  const h = (f - y) / 3, tread = (t0, t1, s0, s1, yy) => K.quad([[t0, yy, s0], [t1, yy, s0], [t1, yy, s1], [t0, yy, s1]], M.nonskid, { walk: true, face: [0, 1, 0] });
  K.box(1.5, 1.78, 4.32, 5.17, y, y + h, M.gel); tread(1.5, 1.78, 4.32, 5.17, y + h + 0.002);
  K.box(1.78, 2.0, 3.8, 5.17, y, y + 2 * h, M.gel); tread(1.78, 2.0, 4.2, 5.17, y + 2 * h + 0.002);
  K.quad([[2.0, 1.4, 3.72], [2.0, 1.4, BH], [2.0, f, BH], [2.0, f, 3.72]], M.gel, { face: [-1, 0, 0] });
  K.quad([[2.0, COAM - 0.02, 3.72], [2.93, COAM - 0.02, 3.72], [2.93, f, 3.72], [2.0, f, 3.72]], M.gel, { face: [0, 0, 1] });
  const hs = range(3.72, BH, 0.4);
  K.band(hs.map((s) => [2.0, f, s]), hs.map((s) => [Dr(s), f, s]), M.nonskid, { walk: true, face: [0, 1, 0] });
  K.band(hs.map((s) => [Dr(s), sheer(s), s]), hs.map((s) => [Dr(s), f, s]), M.gel2, { face: [1, 0, 0] });

  // upper seat: a moulded pod on two columns, with a window through its back
  for (const t of [1.64, 2.24]) K.rod([t, 1.5, 3.86], [t, 2.4, 3.86], 0.07, M.gel, { seg: 16 });
  K.rbox(1.42, 2.45, 3.7, 4.2, 2.34, 2.48, M.gel, 0.06); cush(1.46, 2.41, 3.8, 4.2, 2.48, 2.58);
  K.rbox(1.42, 2.45, 3.68, 3.79, 2.42, 2.64, M.gel, 0.04); K.rbox(1.42, 2.45, 3.68, 3.79, 2.9, 3.12, M.gel, 0.04);
  for (const t of [1.42, 2.35]) K.rbox(t, t + 0.1, 3.68, 3.79, 2.52, 3.02, M.gel, 0.03);
  cush(1.48, 2.39, 3.78, 3.85, 2.92, 3.1);

  // the wheel on its swinging arm, shown RAISED; it swings inboard and down to the lower helm
  const hub = [2.0, 2.8], s = 4.69, r = 0.42;
  K.rbox(1.86, 2.14, 4.78, 5.17, f, 2.16, M.gel, 0.05);
  K.rbox(1.93, 2.07, 4.76, 4.88, 2.0, hub[1] + 0.07, M.gel, 0.04);
  K.as('wheel', () => {
    K.add(new THREE.TorusGeometry(r, 0.016, 8, 44).translate(hub[0], hub[1], -s), M.black);
    K.rod([hub[0], hub[1], s], [hub[0], hub[1], 4.77], 0.045, M.black, { seg: 14 });
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; K.rod([hub[0], hub[1], s], [hub[0] + r * Math.sin(a), hub[1] + r * Math.cos(a), s], 0.009, M.black); }
  }, { at: [hub[0], hub[1], s], r });
  K.rbox(1.6, 1.72, 5.04, 5.16, 2.14, 2.4, M.gel, 0.03); K.rod([1.66, 2.4, 5.08], [1.66, 2.54, 5.04], 0.016, M.black); // engine controls on the bulkhead
  K.rod([1.66, 2.54, 5.04], [1.66, 2.56, 5.0], 0.026, M.black);

  // three winches, clutches and display on the coachroof just ahead
  for (const t of [1.8, 2.05, 2.32]) { const z = roofTop(t, 5.24); K.rod([t, z - 0.01, 5.24], [t, z + 0.17, 5.24], 0.08, M.black, { seg: 16, r2: 0.06 }); }
  for (const t of [1.8, 2.05, 2.32]) K.box(t - 0.1, t + 0.1, 5.55, 5.74, roofTop(2.4, 5.64) - 0.02, roofTop(1.7, 5.64) + 0.05, M.black);
  K.rbox(1.18, 1.5, 4.92, 5.0, 3.06, 3.3, M.black, 0.02);
  K.quad([[1.2, 3.09, 4.915], [1.48, 3.09, 4.915], [1.48, 3.28, 4.915], [1.2, 3.28, 4.915]], M.appliance, { face: [0, 0, 1], screen: 'chart' });
}

// ---------------------------------------------------------------- foredeck

function foredeck(K, M) {
  const edge = uniq([...range(BH, 10.4, 0.4), 10.65, 10.8, S.front]).map((s) => [Dr(s), s]);
  const foot = [[2.85, BH], ...GLASS_FOOT.slice(0, 4)].map(([t, s]) => [Math.min(t, Dr(s) - 0.02), s]);
  const hole = (sd, [a, b, c, d]) => [[sd * a, c], [sd * b, c], [sd * b, d], [sd * a, d]];
  K.prism([...edge, ...edge.slice().reverse().map(([t, s]) => [-t, s]), ...foot.map(([t, s]) => [-t, s]), ...foot.slice().reverse()],
    Y.fore - 0.03, Y.fore, M.nonskid, { walk: true, holes: [hole(1, CABIN_HATCH), hole(-1, CABIN_HATCH), hole(-1, HEAD_HATCH)] });
  const y = Y.fore;
  const lid = (sd, b, yy, mat = M.glass) => {
    K.quad(hole(sd, b).map(([t, s]) => [t, yy + 0.02, s]), mat, { walk: true, face: [0, 1, 0] });
    K.pipe([...hole(sd, b), hole(sd, b)[0]].map(([t, s]) => [t, yy + 0.015, s]), 0.02, M.black, { seg: 6 });
  };
  for (const sd of [-1, 1]) {
    lid(sd, CABIN_HATCH, y); lid(sd, BOW_HATCH, sheer(11.5), M.darkGlass);
    for (const s of [5.0, 9.6]) K.box(sd * (Do(s) - 0.15), sd * (Do(s) - 0.08), s - 0.14, s + 0.14, sheer(s) - 0.01, sheer(s) + 0.05, M.steel);
  }
  lid(-1, HEAD_HATCH, y); lid(1, [3.1, 3.4, 3.62, 3.9], sheer(3.76), M.darkGlass);
  for (const s of [9.6, 10.37]) K.box(-0.28, 0.28, s - 0.26, s + 0.26, y - 0.01, y + 0.028, M.darkGlass); // deck lockers between the cabins
  const track = Array.from({ length: 13 }, (_, k) => { const t = -1.5 + (3 * k) / 12; return [t, y + 0.03, 9.24 - 0.08 * t * t]; });
  K.pipe(track, 0.016, M.black); for (const k of [0, 6, 12]) K.rod([track[k][0], y, track[k][2]], track[k], 0.03, M.black);
}

// --------------------------------------------------------------------- rig

function rig(K, M, X) {
  const foot = [0, Y.fore, 8.92], top = 21.2, rake = 0.07;
  const at = (h) => [0, h, foot[2] - (h - foot[1]) * rake];
  K.rod(foot, at(top), 0.13, M.black, { seg: 18, r2: 0.095 });
  K.box(-0.18, 0.18, 8.76, 9.12, Y.fore, Y.fore + 0.05, M.black);
  K.rod(at(top), [0, 21.61, at(top)[2]], 0.01, M.black);
  const neck = [0, 3.46, 8.7], clew = [0, 4.12, 1.67];
  K.as('boom', () => {
    K.rod(neck, clew, 0.11, M.black, { seg: 14, r2: 0.1 });
  });
  K.as('mainStow', () => {
    K.rod([0, 3.84, 8.42], [0, 4.36, 1.95], 0.23, X.canvas, { seg: 14, r2: 0.13 });   // mainsail in its stack bag
  });
  for (const sd of [-1, 1]) {
    const ch = [sd * 3.7, sheer(6.5) + 0.05, 6.5];
    K.box(sd * 3.67, sd * 3.73, 6.43, 6.57, sheer(6.5), sheer(6.5) + 0.07, M.steel);
    const sp = at(10.2), tip = [sd * 1.1, 10.25, sp[2] - 0.55];
    K.rod(sp, tip, 0.035, M.black);
    K.rod(ch, at(10.0), 0.005, M.steel); K.rod(ch, at(18.3), 0.006, M.steel);
    K.pipe([at(18.3), tip, at(2.6)], 0.005, M.steel);                               // diamonds
    K.as('mainStow', () => {
      K.rod([sd * 0.3, 4.4, 3.0], at(11.8), 0.004, M.rope); K.rod([sd * 0.3, 4.1, 5.8], at(11.8), 0.004, M.rope);
    });
  }
  const tack = [0, 1.78, S.cross], hound = at(18.3), along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
  K.rod(tack, hound, 0.005, M.steel);
  K.as('jibStow', () => {
    K.rod(along(0.05), along(0.95), 0.065, M.sail, { seg: 12 });                      // self-tacking jib, furled
  });
  K.rod(along(0.032), along(0.05), 0.085, M.black, { seg: 12 });
  K.as('mainStow', () => {
    for (const sd of [-1, 1]) K.rod([0, 4.0, 1.85], [sd * 0.55, 1.52, 1.95], 0.007, M.rope); // mainsheet
  });
  K.box(-Di(13) - 0.02, Di(13) + 0.02, S.cross - 0.1, S.cross - 0.06, 1.81, 1.84, M.black); // trampoline bolt-rope at the crossbeam
}
