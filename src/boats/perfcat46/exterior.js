// Superstructure: hardtop and coachroof, glazing, cockpit, both helm positions, the
// foredeck moulding and the rig. Smaller deck fittings are in gear.js.

import * as THREE from 'three';
import { S, Y, COAM, Do, Di, Dr, sheer, ridge, hb, roofTop, roofLow } from './lines.js';
import { range, uniq } from './hull.js';
import { CLOTH } from './finishes.js';
import { cushion, drape } from './soft.js';
import { buildGear } from './gear.js';
import { FIT, ROPE, across, along, bevel, block, card, cardS, cardT, coil, coveredWinch, hatch, loft, piped, rope, rr, seam, spot, tube, turned } from './parts.js';

/** Full outline, port side round the bow end to starboard, from a starboard half given aft to centreline. */
const mirror = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];

// Starboard half of the saloon glazing, aft to centreline: two side panes, a corner pane and the centre pane.
export const GLASS_FOOT = [[2.86, 5.6], [2.84, 6.69], [2.2, 8.29], [0.95, 8.74], [0, 8.74]];
const GLASS_HEAD = [[2.73, 5.6], [2.66, 6.3], [2.06, 7.78], [0.92, 8.2], [0, 8.2]];
export const BH = S.main;                                                // cockpit bulkhead
export const HELM_CUT = { t0: 1.0, t1: 2.6, s0: 3.54, sm: 4.34, s1: 5.02 }; // opening in the hardtop over the upper helm, open to the side deck aft of sm
export const ROOF_HATCH = { t0: -0.42, t1: 0.42, s0: 6.75, s1: 7.35 };
export const CABIN_HATCH = [1.4, 1.9, 9.5, 10.0];                        // |t| and s range of the hatches over the forward berths
export const HEAD_HATCH = [2.34, 2.6, 8.16, 8.44];                       // over the guest shower (port)
export const BOW_HATCH = [2.5, 2.98, 11.1, 11.6];                       // over each bow locker

const inBox = (b, t, s) => t > b.t0 && t < b.t1 && s > b.s0 && s < b.s1;
const inCut = (t, s) => t > HELM_CUT.t0 && s > HELM_CUT.s0 && s < HELM_CUT.s1 && (t < HELM_CUT.t1 || s < HELM_CUT.sm);

export function buildExterior(K, M, X) {
  const cush = (t0, t1, s0, s1, y0, y1, r = 0.035) => piped(K, X, t0, t1, s0, s1, y0, y1, X.deckCushion, r);
  roof(K, M, X);
  cabin(K, M, X);
  cockpit(K, M, X, cush);
  helms(K, M, X, cush);
  foredeck(K, M);
  rig(K, M, X);
  buildGear(K, M, X);
}

// ------------------------------------------------------- hardtop / coachroof

function roof(K, M, X) {
  const C = HELM_CUT, R = ROOF_HATCH, V = { t0: -0.27, t1: 0.27, s0: 3.53, s1: 3.92 }; // V: opening for the hatch over the cockpit table
  const ss = uniq([...range(2.08, 8.47, 0.2), 2.11, 2.2, 2.32, 2.48, 2.68, 2.95, 4.84, C.s0, C.sm, C.s1, BH, R.s0, R.s1, V.s0, V.s1, 7.2, 7.89, 8.17, 8.42]);
  const ts = uniq([...range(-2.87, 2.87, 0.287), C.t0, C.t1, R.t0, R.t1, V.t0, V.t1]);
  const clampT = (t, s) => Math.max(-hb(s), Math.min(hb(s), t));
  const surf = (f) => ss.map((s) => ts.map((t) => { const u = clampT(t, s); return new THREE.Vector3(u, f(u, s), -s); }));
  const solid = (i, j) => {
    const t = (ts[j] + ts[j + 1]) / 2, s = (ss[i] + ss[i + 1]) / 2;
    const w = Math.max(hb(ss[i]), hb(ss[i + 1]));
    if (Math.min(Math.abs(ts[j]), Math.abs(ts[j + 1])) >= w - 1e-6) return false;
    return !inCut(t, s) && !inBox(R, t, s) && !inBox(V, t, s);
  };
  K.grid(surf(roofTop), M.gel, { face: [0, 1, 0], only: solid, walk: true });
  K.grid(surf(roofLow), M.liner, { face: [0, -1, 0], only: solid });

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
  for (const s of [V.s0, V.s1]) edge(uniq([V.t0, ...ts.filter((t) => t > V.t0 && t < V.t1), V.t1]).map((t) => [t, s]));
  for (const t of [V.t0, V.t1]) edge(ss.filter((s) => s >= V.s0 - 1e-6 && s <= V.s1 + 1e-6).map((s) => [t, s]));
  // rounded edge all round the moulding, broken at the helm opening
  const rim = (t, s) => [t, (roofTop(t, s) + roofLow(t, s)) / 2, s], fw = [4.34, 4.9, 5.6, 6.15, 6.5, 6.85, 7.2, 7.55, 7.89, 8.03, 8.17, 8.3, 8.42, 8.47], af = [2.08, 2.11, 2.2, 2.32, 2.48, 2.68, 2.95, 3.5];
  tube(K, [...fw.map((s) => rim(hb(s), s)), ...fw.slice(1).reverse().map((s) => rim(-hb(s), s)), rim(-hb(4), 4), ...af.slice().reverse().map((s) => rim(-hb(s), s)), ...af.map((s) => rim(hb(s), s))], 0.034, M.gel, { seg: 8 });

  K.window(() => { hatch(K, M, R.t0 + 0.03, -0.035, R.s0 + 0.03, R.s1 - 0.03, roofTop(0.2, 7.05) - 0.004, M.glass); hatch(K, M, 0.035, R.t1 - 0.03, R.s0 + 0.03, R.s1 - 0.03, roofTop(0.2, 7.05) - 0.004, M.glass); }); // the pair over the saloon
  hatch(K, M, -0.3, 0.3, 3.5, 3.95, roofTop(0.1, 3.7) - 0.004, M.darkGlass);                                    // cockpit vent hatch
  K.prism(rr(-0.3, 0.3, 3.5, 3.95, 0.06, 3), 3.034, 3.05, M.gel, { holes: [rr(-0.26, 0.26, 3.54, 3.91, 0.04, 3)] });
  K.quad([[-0.27, roofTop(0, 3.7) - 0.006, 3.53], [0.27, roofTop(0, 3.7) - 0.006, 3.53], [0.27, roofTop(0, 3.7) - 0.006, 3.92], [-0.27, roofTop(0, 3.7) - 0.006, 3.92]], M.glass, { face: [0, -1, 0] }); // tinted lens: sky shows through

  // solar panels: thin black slabs with pale cell lines, a pair to port and one to starboard (number and size estimated from the video)
  const panel = (t0, t1, s0, s1) => {
    const a = range(s0, s1, 0.48), n = 5, at = (t, s, h) => new THREE.Vector3(t, roofTop(t, s) + h, -s), us = Array.from({ length: n + 1 }, (_, k) => t0 + ((t1 - t0) * k) / n);
    K.grid(a.map((s) => us.map((t) => at(t, s, 0.034))), X.solar, { face: [0, 1, 0] });
    const round = [...us.map((t) => [t, s0]), ...a.slice(1).map((s) => [t1, s]), ...us.slice(0, -1).reverse().map((t) => [t, s1]), ...a.slice(0, -1).reverse().map((s) => [t0, s])];
    K.grid(round.map(([t, s]) => [at(t, s, -0.01), at(t, s, 0.036)]), M.black, { flip: false }); K.grid(round.map(([t, s]) => [at(t, s, -0.01), at(t, s, 0.036)]), M.black, { flip: true });
    tube(K, round.slice(0, -1).map(([t, s]) => [t, roofTop(t, s) + 0.035, s]), 0.007, M.alu, { closed: true, seg: 4 });
  };
  panel(-2.42, -0.68, 2.72, 4.64); panel(-2.42, -0.68, 4.69, 6.6); panel(0.56, 1.58, 5.42, 7.2);

  // helm opening: black gutter, and its folding lid laid open on two stainless struts
  const g = (t, s) => [t, roofTop(t, s) + 0.004, s];
  tube(K, [g(hb(3.54) - 0.03, C.s0 - 0.02), g(1.8, C.s0 - 0.02), g(C.t0 - 0.02, C.s0 - 0.02), g(C.t0 - 0.02, C.s1 + 0.02), g(1.8, C.s1 + 0.02), g(C.t1 + 0.02, C.s1 + 0.02), g(C.t1 + 0.02, C.sm + 0.02)], 0.012, M.black, { seg: 6 });
  for (const [a, b, h] of [[0.34, 0.94, 0.02], [0.36, 0.95, 0.065]]) bevel(K, a, b, C.s0 + 0.06, 4.86, roofTop(0.6, 4) + h, roofTop(0.6, 4) + h + 0.035, M.gel, 0.012);
  for (const s of [3.8, 4.66]) tube(K, [[0.42, roofTop(0.6, 4) + 0.11, s], [0.93, roofTop(0.6, 4) + 0.11, s], [1.0, roofTop(1, s) + 0.01, s]], 0.007, M.steel, { seg: 6 });

  // aft posts, leaning forward as they rise
  for (const sd of [-1, 1]) { K.rod([sd * 1.8, Y.sole, 2.3], [sd * 1.8, roofLow(1.8, 2.66) + 0.01, 2.66], 0.028, M.black, { seg: 12 }); turned(K, [sd * 1.8, Y.sole, 2.3], [[0.06, 0], [0.055, 0.012], [0.034, 0.02]], M.black, 12); }
  // soffit: panel joints, downlights and the clear side curtains rolled up under its edge
  const low = (t, s, d = 0.003) => [t, roofLow(t, s) - d, s];
  for (const s of [2.95, 4.15]) seam(K, X, (f) => low(-2.8 + 3.8 * f, s), 6, [0, -1, 0], 0.005);
  for (const t of [-1.55, 0.36]) seam(K, X, (f) => low(t, 2.2 + (BH - 2.2) * f), 2, [0, -1, 0], 0.005);
  for (const [t, s] of [[-1.9, 3.4], [-1.9, 4.7], [-0.7, 2.6], [-0.75, 4.75], [0.65, 2.7], [0.7, 4.75]]) spot(K, M, low(t, s, 0), 0.035);
  const inset = (s) => hb(s) - 0.1, roll = [...[4.5, 4, 3.5, 3].map((s) => [-inset(s), s]), [-2.6, 2.76], [-2.3, 2.5], [-1.9, 2.36], [-1.2, 2.27], [0, 2.24], [1.2, 2.27], [1.9, 2.36], [2.3, 2.5], [2.6, 2.76], [inset(3), 3], [inset(3.4), 3.4]].map(([t, s]) => low(t, s, 0.05));
  rope(K, X, ROPE.clearRoll, roll, 0.044, { seg: 8 });
  roll.forEach((p, i) => { if (!i) return; const q = roll[i - 1], m = p.map((v, k) => (v + q[k]) / 2), l = Math.hypot(...p.map((v, k) => v - q[k])), e = p.map((v, k) => ((v - q[k]) / l) * 0.016); K.rod(m.map((v, k) => v - e[k]), m.map((v, k) => v + e[k]), 0.05, M.black, { seg: 8 }); K.box(m[0] - 0.012, m[0] + 0.012, m[2] - 0.012, m[2] + 0.012, m[1], m[1] + 0.052, M.black); });
  for (const t of [-1.2, -0.9]) tube(K, [low(t, 3.2, 0), low(t + 0.02, 3.5, 0.05), low(t, 3.8, 0)], 0.008, M.rope, { seg: 5 });                                 // webbing for the fishing rods
}

// ---------------------------------------------- cabin sides, windows, bulkhead

function cabin(K, M, X) {
  const foot = mirror(GLASS_FOOT), head = mirror(GLASS_HEAD), out = { face: [0, 0, -1] };
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(t, s) : y, s]);
  K.band(rail(foot, Y.fore - 0.03), rail(foot, Y.sill), M.gel2, out);
  K.window(() => K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out));
  foot.slice(0, -1).forEach(([t, s], i) => K.quad([[t, Y.sill, s], [foot[i + 1][0], Y.sill, foot[i + 1][1]], [head[i + 1][0], Y.winTop, head[i + 1][1]], [head[i][0], Y.winTop, head[i][1]]], X.film, { face: [t + foot[i + 1][0], 0.3, -2 * (s + foot[i + 1][1] - 14)] }));
  for (const [pts, y] of [[foot, Y.sill], [head, Y.winTop]]) tube(K, pts.filter(([t]) => Math.abs(t) > 1e-6).map(([t, s]) => [t, y, s]), 0.014, M.black, { seg: 5 });      // black seal round the panes
  K.band(rail(head, Y.winTop), rail(head, (t, s) => roofLow(t, s) + 0.02), M.gel2, out);
  foot.forEach(([t, s], i) => { if (Math.abs(t) > 1e-6) K.rod([t, Y.sill - 0.02, s], [head[i][0], Y.winTop + 0.03, head[i][1]], 0.045, M.gel, { seg: 10 }); });

  // four forward-facing opening portlights: two in the centre pane, one in each corner pane
  const port = (a, b, f0, f1) => { // a, b: pane's foot corners and head corners as [t, s]
    const at = (u, v) => { const y = Y.sill + (Y.winTop - Y.sill) * v, w = (k) => (a[0][k] + (a[1][k] - a[0][k]) * u) * (1 - v) + (b[0][k] + (b[1][k] - b[0][k]) * u) * v; return [w(0), y, w(1)]; };
    tube(K, [at(f0, 0.5), at(f1, 0.5), at(f1, 0.84), at(f0, 0.84)], 0.02, M.black, { closed: true, bend: 0.06, n: 3, seg: 6 });
    for (const f of [0.3, 0.7]) { const p = at(f0 + (f1 - f0) * f, 0.53), q = at(f0 + (f1 - f0) * f, 0.62); K.rod([p[0], p[1], p[2] - 0.03], [q[0], q[1], q[2] - 0.045], 0.009, M.black, { seg: 6 }); } // latches
  };
  for (const sd of [-1, 1]) {
    const F = GLASS_FOOT.map(([t, s]) => [sd * t, s]), G = GLASS_HEAD.map(([t, s]) => [sd * t, s]);
    port([F[2], F[3]], [G[2], G[3]], 0.28, 0.78); port([F[4], F[3]], [G[4], G[3]], 0.12, 0.8);
  }

  for (const sd of [-1, 1]) { const ws = [4.4, 4.7, 5.0, 5.25]; K.band(ws.map((s) => [sd * 2.76, ridge(s), s]), ws.map((s) => [sd * Dr(s), ridge(s), s]), M.gel2, { face: [0, 1, 0] }); } // shoulder below it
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
  K.ajar(() => { for (const s of [BH + 0.05, BH + 0.09, BH + 0.13]) {                            // folding glass doors, parked to starboard
    const c = [[1.02, yC + 0.02, s], [1.45, yC + 0.02, s], [1.45, yT - 0.02, s], [1.02, yT - 0.02, s]];
    K.quad(c, M.glass); tube(K, c, 0.015, M.black, { closed: true, seg: 4 });
    for (const t of [1.04, 1.43]) for (const y of [yC + 0.12, yT - 0.12]) K.box(t - 0.014, t + 0.014, s - 0.012, s + 0.018, y - 0.04, y + 0.04, M.black); // hinges
  } });
  K.shut(() => { K.leaves(BH, -0.72, 0.3, Y.sole + 0.012, yT, 2, M.black); K.leaves(BH, -1.85, -0.72, yC, yT, 2, M.black); K.leaves(BH, 0.3, 1.47, yC, yT, 2, M.black); }, [-0.2, Y.sole, BH]);
  K.box(0.985, 1.0, BH + 0.03, BH + 0.15, 2.2, 2.36, M.steel);                    // lock plate on the leading edge
  // dome light over the door, speakers and the switch beside it
  turned(K, [-0.2, 2.85, BH], [[0.05, 0], [0.048, 0.014], [0.03, 0.026], [0, 0.03]], M.gel, 12, [0, 0, -1]);
  for (const t of [-2.2, 1.72]) { turned(K, [t, 2.62, BH], [[0.075, 0], [0.073, 0.01], [0.064, 0.013], [0.06, 0.007], [0, 0.005]], M.gel, 16, [0, 0, -1]); }
}

// ----------------------------------------------------------------- cockpit

function cockpit(K, M, X, cush) {
  const y = Y.sole, seat = 1.29, A = S.aft;
  const e = (a, b) => range(a, b, 0.3).map((s) => [Do(s) - 0.2, s]);
  for (const sd of [-1, 1]) { // aft decks over the engine rooms: teak inboard, white moulding outboard
    K.prism([[1.5, 1.95], [1.5, 1.88], [1.8, 1.79], [1.8, A], [1.5, A]].map(([u, s]) => [sd * u, s]), y - 0.05, y, X.teak, { walk: true });
    K.prism([[1.8, S.beam], ...e(S.beam, A), [1.8, A]].map(([u, s]) => [sd * u, s]), y - 0.05, y, M.nonskid, { walk: true });
  }
  K.box(-1.5, 1.5, 1.9, A, y - 0.05, y, X.teak, { walk: true });
  K.box(-2.0, 2.0, A, BH, y - 0.05, y, X.teak, { walk: true });
  const border = (a, b, c, d) => drape(K, X, CLOTH.margin, [[[a, y + 0.003, c], [a, y + 0.003, d]], [[b, y + 0.003, c], [b, y + 0.003, d]]]);        // margin boards round the teak
  border(-1.5, 0.36, 2.69, 2.75); border(-1.5, -1.44, 2.75, 4.59); border(0.31, 0.37, 2.75, 4.28); border(-0.73, -0.67, 4.59, 5.1); border(1.74, 1.8, 2.0, A); border(-1.8, -1.74, 2.0, A);
  // metal grating at the door, and the striped rug just inside it
  K.box(-0.64, 0.28, 4.52, 5.08, y, y + 0.01, M.alu, { walk: true });
  drape(K, X, CLOTH.grate, [[[-0.62, y + 0.012, 4.54], [-0.62, y + 0.012, 5.06]], [[0.26, y + 0.012, 4.54], [0.26, y + 0.012, 5.06]]]);
  drape(K, X, CLOTH.rug, [[[-0.6, y + 0.008, 5.34], [-0.6, y + 0.008, 5.92]], [[0.2, y + 0.008, 5.34], [0.2, y + 0.008, 5.92]]]);
  drape(K, X, CLOTH.portFringe, [[[-0.63, y + 0.004, 5.34], [-0.63, y + 0.004, 5.92]], [[-0.6, y + 0.008, 5.34], [-0.6, y + 0.008, 5.92]]]); drape(K, X, CLOTH.portFringe, [[[0.2, y + 0.008, 5.34], [0.2, y + 0.008, 5.92]], [[0.23, y + 0.004, 5.34], [0.23, y + 0.004, 5.92]]]);

  // port: L-shaped settee round the table, with a daybed on the coaming behind it
  K.faces(-2.0, -1.5, A + 0.02, 5.17, y, seat, M.gel, ['+t', 'aft', 'top']);
  bevel(K, -1.5, -0.73, 4.59, 5.17, y - 0.03, seat, M.gel, 0.025);                                            // moulded bases have softened edges (photo cockpit-1-12)
  // seats in three pieces, backs in four, with one seat and back across the forward end (video, 1:30)
  for (const [a, b] of [[A + 0.03, 3.78], [3.79, 4.44], [4.45, 5.05]]) cush(-1.87, -1.49, a, b, seat, seat + 0.12);
  cush(-1.48, -0.74, 4.57, 5.05, seat, seat + 0.12);
  for (let i = 0; i < 4; i++) { const a = A + 0.03 + i * 0.475; cush(-2.0, -1.86, a, a + 0.465, seat + 0.06, 1.7); cush(-2.03, -1.85, a, a + 0.465, 1.7, 1.86, 0.05); }
  cush(-1.83, -1.3, 5.03, 5.17, seat + 0.1, 1.84); cush(-1.28, -0.75, 5.03, 5.17, seat + 0.1, 1.84);
  for (const s of [3.5, 4.2]) turned(K, [-1.5, y + 0.14, s], [[0.026, 0], [0.024, 0.006], [0.012, 0.007], [0, 0.003]], M.steel, 10, [1, 0, 0]);     // drains and locker latches
  for (const s of [3.78, 4.44]) K.box(-1.502, -1.497, s - 0.003, s + 0.003, y + 0.2, seat - 0.02, M.black);
  K.box(-1.499, -0.728, 4.588, 4.592, seat - 0.05, seat - 0.044, M.black); K.box(-1.502, -1.497, A + 0.04, 4.58, seat - 0.05, seat - 0.044, M.black);
  for (const [sd, s1] of [[-1, BH], [1, 3.72]]) {                                   // coaming sides and tops
    K.quad([[sd * 2.0, seat - 0.4, A], [sd * 2.0, seat - 0.4, s1], [sd * 2.0, COAM, s1], [sd * 2.0, COAM, A]], M.gel2, { face: [-sd, 0, 0] });
    const pts = range(A, s1, 0.3);
    K.band(pts.map((s) => [sd * 2.0, COAM, s]), pts.map((s) => [sd * Dr(s), COAM, s]), M.gel, { face: [0, 1, 0] });
  }
  for (const [a, b] of [[3.3, 3.82], [3.83, 4.35], [4.36, 4.86]]) cush(-2.82, -2.05, a, b, COAM, COAM + 0.1);
  cush(-2.8, -2.06, 4.88, 5.02, COAM + 0.05, COAM + 0.4);
  drape(K, X, CLOTH.rug, [-2.6, -2.4, -2.2, -2.035, -2.03].map((t, i) => [3.36, 3.52, 3.7].map((s) => [t, COAM + [0.108, 0.112, 0.11, 0.104, 0.03][i] + 0.004 * Math.sin(s * 40 + i), s])));                  // towel on the daybed
  const tb = rr(-1.42, -0.73, 3.17, 4.58, 0.11, 3);                                                              // table: thick gloss top with a softened edge
  K.prism(tb, y + 0.705, y + 0.738, M.counter); K.prism(tb.map(([t, s]) => [-1.075 + (t + 1.075) * 0.985, 3.875 + (s - 3.875) * 0.992]), y + 0.698, y + 0.745, M.counter);
  for (const s of [3.5, 4.25]) { // telescopic pedestals on bolted plates
    turned(K, [-1.08, y, s], [[0.15, 0], [0.15, 0.008], [0.13, 0.016], [0.062, 0.022], [0.06, 0.34], [0.066, 0.345], [0.066, 0.375], [0.047, 0.38], [0.047, 0.69], [0.12, 0.692], [0.12, 0.7]], M.steel, 18);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; K.rod([-1.08 + 0.115 * Math.cos(a), y + 0.015, s + 0.115 * Math.sin(a)], [-1.08 + 0.115 * Math.cos(a), y + 0.024, s + 0.115 * Math.sin(a)], 0.01, M.alu, { seg: 6 }); }
    K.box(-1.02, -0.97, s - 0.012, s + 0.012, y + 0.35, y + 0.37, M.black);
  }
  // aft: raised transom seat over two lockers, and the grill cabinet beside it
  bevel(K, -1.67, 0.72, 2.02, 2.69, y - 0.03, seat + 0.08, M.gel, 0.025);
  for (const [a, b] of [[-1.65, -0.48], [-0.47, 0.7]]) { cush(a, b, 2.14, 2.71, seat + 0.08, seat + 0.2); cush(a, b, 2.0, 2.16, seat + 0.18, 1.8, 0.045); bevel(K, a + 0.02, b - 0.02, 2.68, 2.695, seat + 0.02, seat + 0.075, M.gel, 0.006); K.box((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, 2.694, 2.702, seat + 0.03, seat + 0.06, M.black); }
  K.box(-0.477, -0.473, 2.69, 2.693, y + 0.04, seat + 0.02, M.black); K.box(-1.6, 0.66, 2.69, 2.693, seat + 0.008, seat + 0.013, M.black);
  bevel(K, 0.74, 1.72, 2.02, 2.66, y - 0.02, 1.775, M.gel, 0.03); bevel(K, 0.735, 1.725, 2.015, 2.665, 1.785, 1.86, M.gel, 0.03); // grill, shown with its lid down
  K.box(0.75, 1.71, 2.03, 2.65, 1.77, 1.79, M.black);
  tube(K, [[1.02, 1.82, 2.665], [1.02, 1.82, 2.7], [1.44, 1.82, 2.7], [1.44, 1.82, 2.665]], 0.009, M.steel, { bend: 0.02, n: 2, seg: 6 });
  bevel(K, 0.82, 1.64, 2.655, 2.672, y + 0.1, y + 0.72, M.gel, 0.01); tube(K, rr(0.81, 1.65, y + 0.09, y + 0.73, 0.02, 2).map(([t, q]) => [t, q, 2.662]), 0.004, M.black, { closed: true, seg: 4 });
  turned(K, [1.56, y + 0.42, 2.672], [[0.03, 0], [0.028, 0.006], [0.014, 0.008], [0, 0.004]], M.black, 10, [0, 0, 1]); for (const q of [y + 0.2, y + 0.62]) K.box(0.8, 0.85, 2.668, 2.682, q - 0.025, q + 0.025, M.black);

  // starboard: lounge seat facing aft, back to back with the lower helm seat
  bevel(K, 0.37, 1.99, A + 0.02, 3.8, y - 0.04, seat, M.gel, 0.025);
  for (const [a, b] of [[0.38, 1.17], [1.18, 1.98]]) { cush(a, b, A, 3.66, seat, seat + 0.12); K.box(a + 0.04, b - 0.04, A + 0.014, A + 0.018, y + 0.08, seat - 0.03, M.black); bevel(K, a + 0.046, b - 0.046, A + 0.008, A + 0.02, y + 0.086, seat - 0.036, M.gel, 0.004); K.box((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, A + 0.002, A + 0.01, seat - 0.1, seat - 0.07, M.black); }
  for (const [a, b] of [[0.38, 1.1], [1.11, 1.84]]) cush(a, b, 3.62, 3.8, seat + 0.1, 1.86, 0.05);
  cush(1.83, 1.99, A + 0.03, 3.8, seat + 0.1, 1.86, 0.05);

  // aft corner of the starboard side deck: covered winch, its clutches and button (video, 39:30)
  coveredWinch(K, M, [2.45, COAM, 3.36], 0.1, 0.25); turned(K, [2.5, COAM, 3.2], [[0.034, 0], [0.032, 0.008], [0.012, 0.012], [0, 0.01]], M.black, 10);
  clutches(K, M, X, [2.74, COAM, 3.5], 3, 0.8, [ROPE.red, ROPE.fleck, ROPE.blue]);
  for (const t of [-1.715, 1.76]) if (t < 0) coil(K, X, ROPE.fleck, [t, 1.46, 2.36], 0.42, 0.18, 0, 4);        // sheet tail hung on the end of the seat

  // scatter cushions, where the photographs show them
  cushion(K, X, CLOTH.paleBlue, [-2.42, COAM + 0.32, 4.72], 0.46, 0.46, 0.15, 180, 0.35);
  cushion(K, X, CLOTH.mustard, [0.5, 1.72, 2.36], 0.46, 0.46, 0.16, 12, 0.35);
  cushion(K, X, CLOTH.wave, [0.08, 1.72, 2.34], 0.44, 0.44, 0.15, 0, 0.35);
  cushion(K, X, CLOTH.mustard, [-0.42, 1.72, 2.34], 0.44, 0.44, 0.15, -6, 0.35);
  cushion(K, X, CLOTH.wave, [1.58, 1.63, 3.5], 0.44, 0.44, 0.15, 190, 0.35);
}

/** Bank of n rope clutches standing at [t, y, s], levers aft; size 1 = 0.2 m long. */
function clutches(K, M, X, [t, y, s], n, z = 1, colours) {
  const w = 0.04 * z;
  K.box(t - (n * w) / 2 - 0.008, t + (n * w) / 2 + 0.008, s - 0.1 * z, s + 0.1 * z, y - 0.004, y + 0.012, M.black);
  for (let i = 0; i < n; i++) {
    const u = t + (i - (n - 1) / 2) * w;
    across(K, [[s - 0.1 * z, y], [s + 0.1 * z, y], [s + 0.1 * z, y + 0.05 * z], [s + 0.04 * z, y + 0.085 * z], [s - 0.07 * z, y + 0.075 * z], [s - 0.1 * z, y + 0.045 * z]], u - w * 0.42, u + w * 0.42, M.black);
    across(K, [[s - 0.125 * z, y + 0.08 * z], [s + 0.05 * z, y + 0.088 * z], [s + 0.06 * z, y + 0.1 * z], [s - 0.12 * z, y + 0.094 * z]], u - w * 0.36, u + w * 0.36, M.appliance);
    if (colours) rope(K, X, colours[i % colours.length], [[u, y + 0.03 * z, s + 0.1 * z], [u, y + 0.025 * z, s + 0.17 * z]], 0.005);
  }
}

// ------------------------------------------------ swinging helm, upper and lower

function helms(K, M, X, cush) {
  const y = Y.sole, f = Y.helm;
  // lower helm: seat, footrest, console beside the doorway
  bevel(K, 0.38, 1.55, 3.82, 4.28, y, 1.5, M.gel, 0.02);
  cush(0.39, 1.4, 3.94, 4.32, 1.5, 1.62); cush(0.39, 1.4, 3.8, 3.97, 1.56, 1.86); cush(0.37, 1.42, 3.76, 3.98, 1.85, 1.99, 0.06); cush(1.41, 1.55, 3.8, 4.32, 1.5, 1.78, 0.05); // roll along the back, bolster at the end
  K.box(0.45, 1.48, 4.279, 4.284, 1.05, 1.055, M.black); K.box(0.45, 1.48, 4.279, 4.284, 1.43, 1.435, M.black); for (const t of [0.66, 1.26]) K.box(t - 0.045, t + 0.045, 4.28, 4.29, 1.36, 1.39, M.black);
  tube(K, [[0.48, 1.22, 4.28], [0.48, 1.22, 4.46], [1.2, 1.22, 4.46], [1.2, 1.22, 4.28]], 0.016, M.black, { bend: 0.06 });
  K.box(0.36, 1.48, 4.9, 5.16, y, 1.74, M.gel);
  const top = (t, f, d = 0) => [t, 1.68 + 0.18 * f + d, 4.86 + 0.29 * f - d * 0.6], pane = (a, b, f0, f1, mat, o = {}, d = 0.004) => K.quad([top(a, f0, d), top(b, f0, d), top(b, f1, d), top(a, f1, d)], mat, { face: [0, 1, 0.5], ...o });
  const face = (cell, a, b, f0, f1) => card(K, X, cell, [top(a, f0, 0.005), top(b, f0, 0.005), top(b, f1, 0.005), top(a, f1, 0.005)]);
  pane(0.36, 1.48, 0, 1, M.gel, {}, 0); pane(0.4, 1.44, 0.06, 0.94, M.appliance, {}, 0.003);                  // white moulding, black glass
  pane(0.45, 0.85, 0.18, 0.84, X.screen, { screen: 'chart' }, 0.006); pane(0.92, 1.16, 0.3, 0.84, X.screen, { screen: 'wind' }, 0.006);
  face(FIT.charger, 1.2, 1.3, 0.3, 0.84); face(FIT.charger, 1.315, 1.415, 0.3, 0.84); face(FIT.keys, 0.94, 1.0, 0.08, 0.26); face(FIT.gauge, 1.03, 1.09, 0.08, 0.26); face(FIT.engine, 1.2, 1.3, 0.08, 0.24);
  K.quad([[0.36, 1.62, 4.9], [1.48, 1.62, 4.9], [1.48, 1.68, 4.86], [0.36, 1.68, 4.86]], M.gel, { face: [0, 0, 1] });
  K.quad([[0.4, y + 0.08, 4.896], [1.44, y + 0.08, 4.896], [1.44, 1.6, 4.896], [0.4, 1.6, 4.896]], M.appliance, { face: [0, 0, 1] });                             // black glass doors below: fridge and shelf
  for (const t of [0.4, 0.92, 1.44]) K.box(t - 0.004, t + 0.004, 4.888, 4.897, y + 0.08, 1.6, M.alu); K.box(0.4, 1.44, 4.888, 4.897, 1.325, 1.333, M.alu); for (const t of [0.86, 0.98]) K.box(t - 0.008, t + 0.008, 4.875, 4.895, 1.12, 1.26, M.steel);

  // steps up to the upper helm, and its foot well at side-deck height
  const h = (f - y) / 3, tread = (t0, t1, s0, s1, yy) => K.quad([[t0, yy, s0], [t1, yy, s0], [t1, yy, s1], [t0, yy, s1]], M.nonskid, { walk: true, face: [0, 1, 0] });
  K.box(1.5, 1.78, 4.32, 5.17, y, y + h, M.gel); tread(1.5, 1.78, 4.32, 5.17, y + h + 0.002);
  K.box(1.78, 2.0, 3.8, 5.17, y, y + 2 * h, M.gel); tread(1.78, 2.0, 4.2, 5.17, y + 2 * h + 0.002);
  K.quad([[2.0, 1.4, 3.72], [2.0, 1.4, BH], [2.0, f, BH], [2.0, f, 3.72]], M.gel, { face: [-1, 0, 0] });
  K.quad([[2.0, COAM - 0.02, 3.72], [2.93, COAM - 0.02, 3.72], [2.93, f, 3.72], [2.0, f, 3.72]], M.gel, { face: [0, 0, 1] });
  const hs = range(3.72, 4.8, 0.4);                                               // the dash moulding stands forward of this
  K.band(hs.map((s) => [2.0, f, s]), hs.map((s) => [Dr(s), f, s]), M.nonskid, { walk: true, face: [0, 1, 0] });
  K.band(hs.map((s) => [Dr(s), sheer(s), s]), hs.map((s) => [Dr(s), f, s]), M.gel2, { face: [1, 0, 0] });

  // upper seat: a moulded pod on two columns, with a window through its back
  for (const t of [1.64, 2.24]) turned(K, [t, t < 2 ? 1.5 : COAM, 3.86], [[0.12, 0], [0.12, 0.012], [0.085, 0.02], [0.072, 0.05], [0.068, 2.36 - (t < 2 ? 1.5 : COAM)]], M.gel, 16);
  across(K, [[3.68, 2.4], [3.74, 2.33], [4.1, 2.35], [4.2, 2.43], [4.2, 2.48], [3.68, 2.48]], 1.42, 2.45, M.gel, { bevel: 0.015 });
  along(K, rr(1.41, 2.46, 2.4, 3.14, 0.13, 4), 3.69, 3.79, M.gel, { bevel: 0.018, holes: [rr(1.56, 2.31, 2.7, 2.9, 0.07, 4)] });
  cush(1.46, 1.93, 3.8, 4.2, 2.48, 2.58); cush(1.94, 2.41, 3.8, 4.2, 2.48, 2.58); cush(1.46, 2.41, 3.78, 3.87, 2.92, 3.12);
  tube(K, [[2.46, 2.55, 3.76], [2.52, 2.55, 3.76], [2.52, 2.95, 3.76], [2.46, 2.95, 3.76]], 0.011, M.steel, { bend: 0.04, n: 2, seg: 6 }); // grab handle

  // dash: a moulded desk under the forward edge of the opening, standing on the deck outboard of the steps
  const [d0, d1, sA, sB, yA, yB] = [1.72, 2.6, 4.79, HELM_CUT.s1, 2.72, roofLow(2.2, 5) + 0.01];
  K.quad([[d0, yA, sA], [d1, yA, sA], [d1, yB, sB], [d0, yB, sB]], M.gel, { face: [0, 1, 1] });
  K.quad([[d0, 2.42, sA + 0.02], [d1, 2.42, sA + 0.02], [d1, yA, sA], [d0, yA, sA]], M.gel, { face: [0, 0, 1] });
  K.quad([[2.0, f - 0.02, 4.79], [2.93, f - 0.02, 4.79], [2.93, 2.42, sA + 0.02], [2.0, 2.42, sA + 0.02]], M.gel, { face: [0, 0, 1] });
  K.quad([[d1, 2.42, sA + 0.02], [2.85, 2.42, sA + 0.02], [2.78, 2.93, sA + 0.02], [d1, 2.95, sA + 0.02]], M.gel, { face: [0, 0, 1] });
  K.quad([[d0, 2.42, sA + 0.02], [d0, 2.42, BH], [2.0, 2.42, BH], [2.0, 2.42, sA + 0.02]], M.gel, { face: [0, -1, 0] }); K.quad([[2.0, f - 0.02, 4.79], [2.0, f - 0.02, BH], [2.0, 2.42, BH], [2.0, 2.42, sA + 0.02]], M.gel, { face: [-1, 0, 0] });
  for (const t of [d0, d1]) K.add(new THREE.BufferGeometry().setFromPoints([[t, 2.42, sA + 0.02], [t, yA, sA], [t, yB, sB], [t, 2.42, sA + 0.02], [t, yB, sB], [t, yB, BH], [t, 2.42, sA + 0.02], [t, yB, BH], [t, 2.42, BH]].flatMap(([a, b, c], i, l) => [new THREE.Vector3(a, b, -c)])), M.gel2);
  const dash = (t, f2, d = 0) => [t, yA + (yB - yA) * f2 + d, sA + (sB - sA) * f2 - d], on = (cell, a, b, f0, f1, d = 0.003) => card(K, X, cell, [dash(a, f0, d), dash(b, f0, d), dash(b, f1, d), dash(a, f1, d)]);
  on(FIT.glossBlack, 2.12, 2.42, 0.14, 0.86); K.quad([dash(2.14, 0.2, 0.006), dash(2.4, 0.2, 0.006), dash(2.4, 0.8, 0.006), dash(2.14, 0.8, 0.006)], X.screen, { face: [0, 1, 1], screen: 'wind' });
  on(FIT.engine, 1.97, 2.09, 0.5, 0.84); on(FIT.keys, 2.01, 2.07, 0.12, 0.44); on(FIT.pilot, 2.45, 2.53, 0.2, 0.8); on(FIT.sticker, 1.78, 1.9, 0.2, 0.8); on(FIT.gauge, 1.925, 1.96, 0.55, 0.78);
  bevel(K, 2.16, 2.56, 4.78, 4.82, 1.98, 2.36, M.gel, 0.006); tube(K, rr(2.15, 2.57, 1.97, 2.37, 0.03, 2).map(([t, q]) => [t, q, 4.789 + (q - 1.88) * 0.037]), 0.004, M.black, { closed: true, seg: 4 }); // locker door with two pulls
  for (const t of [2.26, 2.46]) turned(K, [t, 2.28, 4.78], [[0.024, 0], [0.022, 0.004], [0.016, 0.002], [0, 0]], M.black, 10, [0, 0, -1]);
  for (const s of [4.5, 4.68]) turned(K, [2.735, roofTop(2.73, s) + 0.001, s], [[0.052, 0], [0.05, 0.005], [0.04, 0.005], [0.036, 0.001], [0, 0.001]], M.black, 14);      // cup holders on the shelf to starboard
  tube(K, [[1.72, roofTop(1.72, 5) + 0.01, 5.03], [1.72, roofTop(1.72, 5) + 0.05, 5.04], [2.55, roofTop(2.55, 5) + 0.06, 5.04], [2.55, roofTop(2.55, 5) + 0.01, 5.03]], 0.014, M.appliance, { bend: 0.04, n: 2 });

  // the wheel on its swinging arm, shown RAISED; it swings inboard and down to the lower helm
  const hub = [2.0, 2.8], s = 4.65, r = 0.42;
  turned(K, [2.0, 2.0, 4.82], [[0.13, 0], [0.13, 0.05], [0.1, 0.075], [0.045, 0.085], [0, 0.085]], M.gel, 18, [0, 0, -1]);                                             // pivot
  loft(K, [[1.99, 0.06, 0.05], [2.4, 0.055, 0.045], [2.72, 0.07, 0.05], [2.8, 0.085, 0.055], [2.88, 0.07, 0.045], [2.92, 0.035, 0.03]].map(([q, a, b]) => rr(-a, a, -b, b, 0.035, 2).map(([u, v]) => [2.0 + u, q, 4.745 + v])), M.gel);       // arm, swelling round the gearbox
  K.as('wheel', () => {
    K.add(new THREE.TorusGeometry(r, 0.016, 8, 44).translate(hub[0], hub[1], -s), M.appliance);
    turned(K, [hub[0], hub[1], 4.71], [[0.05, 0], [0.05, 0.03], [0.062, 0.05], [0.055, 0.075], [0.022, 0.085], [0.018, 0.1], [0, 0.1]], M.steel, 14, [0, 0, -1]);
    const on2 = (a, q) => [hub[0] + q * Math.sin(a), hub[1] + q * Math.cos(a), s];
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; K.rod(on2(a, 0.04), on2(a, r * 0.58), 0.013, M.appliance); for (const d of [-0.26, 0.26]) K.rod(on2(a, r * 0.56), on2(a + d, r), 0.011, M.appliance); } // three spokes, each forking to the rim
  }, { at: [hub[0], hub[1], s], r });

  // engine controls beside the steps: white pedestal, two chrome levers, VHF handset and sockets
  bevel(K, 1.54, 1.72, 5.0, 5.17, 2.02, 2.36, M.gel, 0.02); turned(K, [1.63, 2.26, 5.0], [[0.055, 0], [0.052, 0.02], [0.03, 0.035], [0, 0.036]], M.steel, 14, [0, 0, -1]);
  for (const d of [-0.025, 0.025]) { tube(K, [[1.63 + d, 2.26, 4.97], [1.63 + d, 2.33, 4.95], [1.63 + d, 2.42, 4.9]], 0.009, M.steel, { seg: 6 }); K.rod([1.63 + d, 2.41, 4.91], [1.63 + d, 2.46, 4.885], 0.016, M.black); }
  cardS(K, X, FIT.outUS, 4.996, 1.56, 1.625, 2.06, 2.13, -1); cardS(K, X, FIT.keys, 4.996, 1.64, 1.7, 2.06, 2.15, -1);
  bevel(K, 1.585, 1.65, 5.14, 5.185, 2.5, 2.66, M.black, 0.01); cardS(K, X, FIT.vhf, 5.138, 1.59, 1.645, 2.51, 2.65, -1);
  tube(K, Array.from({ length: 46 }, (_, k) => { const q = k / 45, a = k * 1.3; return [1.6 - 0.05 * Math.sin(q * Math.PI) + 0.012 * Math.cos(a), 2.5 - 0.12 * q + 0.004 * Math.sin(a), 5.155 - 0.012 * Math.sin(a) * 0.8]; }), 0.004, M.black, { seg: 3 });

  // on the roof ahead: rope bins, winches under covers, organiser and clutches, plotter pod and a vent
  for (const t of [1.82, 2.08, 2.34]) {
    const z = roofTop(t, 5.15), w = 0.11; K.prism(rr(t - w, t + w, 5.07, 5.19, 0.025, 2), z - 0.002, z + 0.012, M.gel, { holes: [rr(t - w + 0.014, t + w - 0.014, 5.084, 5.176, 0.018, 2)] });
    K.box(t - w + 0.014, t + w - 0.014, 5.084, 5.176, z - 0.001, z + 0.002, M.black);                          // mouth of the rope bin
    coveredWinch(K, M, [t, roofTop(t, 5.33) - 0.004, 5.33], 0.085, 0.21);
    K.box(t - 0.1, t + 0.1, 5.5, 5.54, roofTop(t, 5.5) - 0.01, roofTop(t, 5.5) + 0.035, M.black);
    clutches(K, M, X, [t, roofTop(t, 5.8) - 0.004, 5.8], 3, 1.25);
    for (const d of [-0.05, 0, 0.05]) rope(K, X, [ROPE.yellow, ROPE.blue, ROPE.green][Math.round(d * 20) + 1], [[t + d, roofTop(t, 5.66) + 0.03, 5.68], [t + d * 0.8, roofTop(t, 5.52) + 0.02, 5.52], [t + d * 0.5 + 0.05, roofTop(t, 5.4) + 0.06, 5.39]], 0.0055);
  }
  across(K, [[5.1, roofTop(1.3, 5.2) - 0.01], [5.34, roofTop(1.3, 5.2) - 0.01], [5.2, 3.33], [5.13, 3.33]], 1.14, 1.5, M.gel, { bevel: 0.012 });                             // plotter pod
  const pod = (t, q) => [t, 3.085 + 0.235 * q, 5.09 + 0.028 * q]; K.quad([pod(1.16, 0), pod(1.48, 0), pod(1.48, 1), pod(1.16, 1)], M.black, { face: [0, 0, 1] });
  K.quad([pod(1.18, 0.08), pod(1.46, 0.08), pod(1.46, 0.92), pod(1.18, 0.92)].map(([a, b, c]) => [a, b, c - 0.004]), M.appliance, { face: [0, 0, 1], screen: 'chart' });
  turned(K, [2.3, roofTop(2.3, 6.5) - 0.01, 6.45], [[0.12, 0], [0.118, 0.02], [0.09, 0.055], [0.04, 0.075], [0, 0.08]], M.gel, 16);                                          // dome vent
}

// ---------------------------------------------------------------- foredeck

function foredeck(K, M) {
  const edge = uniq([...range(BH, 10.4, 0.4), 10.65, 10.8, S.front]).map((s) => [Dr(s), s]);
  const foot = [[2.85, BH], ...GLASS_FOOT.slice(0, 4)].map(([t, s]) => [Math.min(t, Dr(s) - 0.02), s]);
  const hole = (sd, [a, b, c, d]) => [[sd * a, c], [sd * b, c], [sd * b, d], [sd * a, d]];
  K.prism([...edge, ...edge.slice().reverse().map(([t, s]) => [-t, s]), ...foot.map(([t, s]) => [-t, s]), ...foot.slice().reverse()],
    Y.fore - 0.03, Y.fore, M.nonskid, { walk: true, holes: [hole(1, CABIN_HATCH), hole(-1, CABIN_HATCH), hole(-1, HEAD_HATCH)] });
}

// --------------------------------------------------------------------- rig

function rig(K, M, X) {
  const foot = [0, Y.fore, 8.92], top = 21.2, rake = 0.07;
  const at = (h, t = 0, d = 0) => [t, h, foot[2] - (h - foot[1]) * rake + d];
  K.rod(foot, at(top), 0.13, M.appliance, { seg: 18, r2: 0.095 });
  K.prism(rr(-0.2, 0.2, 8.72, 9.12, 0.05, 2), Y.fore, Y.fore + 0.035, M.black); turned(K, [0, Y.fore + 0.03, 8.92], [[0.17, 0], [0.165, 0.05], [0.14, 0.07]], M.black, 18);
  // halyards down both sides, with their tails made up at the foot (video, 46:30)
  const cs = [ROPE.orange, ROPE.white, ROPE.green, ROPE.fleck, ROPE.yellow, ROPE.red];
  cs.forEach((c, i) => {
    const a = (i < 3 ? 1.75 : -1.75) + (i % 3 - 1) * 0.3, t = 0.142 * Math.sin(a), d = 0.142 * Math.cos(a);
    rope(K, X, c, [[t * 1.4, Y.fore + 0.06, foot[2] - d * 1.2], at(2.6, t, -d), at(19.5 - i * 0.7, t * 0.74, -d * 0.74)], 0.006, { seg: 4 });
    if (i % 3 !== 1) coil(K, X, c, [t * 1.5, 3.0 - i * 0.06, at(2.9)[2] - d * 1.4], 0.5, 0.09, i, 2);
  });
  for (const sd of [-1, 1]) { // rope clutches and a step on each side of the mast
    bevel(K, sd * 0.12, sd * 0.17, at(2.75)[2] - 0.03, at(2.75)[2] + 0.04, 2.62, 2.84, M.black, 0.01); bevel(K, sd * 0.12, sd * 0.16, at(3.3)[2] - 0.04, at(3.3)[2] + 0.03, 3.2, 3.36, M.black, 0.01);
    tube(K, [at(2.42, sd * 0.11), at(2.4, sd * 0.25), at(2.4, sd * 0.25, 0.1), at(2.42, sd * 0.11, 0.1)], 0.01, M.steel, { bend: 0.03, n: 2, seg: 6 });
  }
  // masthead: aerial, wind vane and light
  K.rod(at(top), [0, 21.61, at(top)[2]], 0.008, M.black); K.box(-0.1, 0.1, at(top)[2] - 0.2, at(top)[2] + 0.12, top - 0.02, top + 0.015, M.black);
  K.rod([0.06, top, at(top)[2] + 0.1], [0.06, top + 0.2, at(top)[2] + 0.45], 0.006, M.black, { seg: 5 }); turned(K, [-0.06, top + 0.01, at(top)[2]], [[0.03, 0], [0.03, 0.07], [0, 0.08]], M.lamp, 8);

  const neck = [0, 3.46, 8.7], clew = [0, 4.12, 1.67], up = (s, h = 0, t = 0) => [t, neck[1] + ((neck[2] - s) / (neck[2] - clew[2])) * (clew[1] - neck[1]) + h, s];
  K.as('boom', () => {
    loft(K, [8.62, 1.67].map((s) => rr(-0.085, 0.085, -0.12, 0.12, 0.045, 2).map(([t, h]) => up(s, h, t))), M.appliance);
    bevel(K, -0.05, 0.05, 8.58, 8.82, 3.38, 3.54, M.black, 0.015);                                                // gooseneck
    for (const [s, c] of [[2.1, ROPE.red], [2.6, ROPE.green], [3.3, ROPE.yellow]]) { block(K, M, up(s, -0.155), 0.03); rope(K, X, c, [up(s, -0.16), up((s + 8.4) / 2, -0.145, 0.02), up(8.35, -0.15)], 0.005, { seg: 3 }); } // reefing lines
    for (const t of [-0.04, 0.04]) block(K, M, up(1.82, -0.165, t), 0.036);
  });
  K.as('mainStow', () => { // mainsail in its stack bag: deep at the mast, shallow at the clew
    const bag = [[8.45, 1.12, 0.2], [8.2, 1.2, 0.24], [7.0, 1.0, 0.25], [5.4, 0.78, 0.24], [3.8, 0.58, 0.21], [2.4, 0.42, 0.17], [1.95, 0.34, 0.13]];
    loft(K, bag.map(([s, h, w]) => [[-0.075, 0.1], [0.075, 0.1], [w * 0.8, 0.24], [w, h * 0.45], [w * 0.86, h * 0.78], [w * 0.36, h * 0.97], [0, h], [-w * 0.36, h * 0.97], [-w * 0.86, h * 0.78], [-w, h * 0.45], [-w * 0.8, 0.24]].map(([t, q]) => up(s, q + 0.02, t))), X.canvas, { smooth: true });
    tube(K, bag.map(([s, h]) => up(s, h + 0.03)), 0.014, M.black, { seg: 5 });                                  // zip along the top
    for (const s of [7.6, 6.2, 4.6, 3.1]) { let i = 0; while (s < bag[i + 1][0]) i++; const q = (bag[i][0] - s) / (bag[i][0] - bag[i + 1][0]), h = bag[i][1] + (bag[i + 1][1] - bag[i][1]) * q, w = bag[i][2] + (bag[i + 1][2] - bag[i][2]) * q;
      for (const sd of [-1, 1]) { const p = [[0.8, 0.24 / h], [1.02, 0.45], [0.88, 0.79], [0.37, 0.985]].map(([a, b]) => [sd * (w * a + 0.004), b * h + 0.022]); K.band(p.map(([t, e]) => up(s - 0.02, e, t)), p.map(([t, e]) => up(s + 0.02, e, t)), M.black, { face: [sd, 0.2, 0] }); } }
  });
  for (const sd of [-1, 1]) {
    const ch = [sd * 3.6, sheer(6.5) + 0.38, 6.52];
    const sp = at(10.2), tip = [sd * 1.1, 10.25, sp[2] - 0.55];
    loft(K, [[sp, 0.05], [tip, 0.03]].map(([p, w]) => rr(-w * 0.4, w * 0.4, -w, w, 0.02, 1).map(([h, d]) => [p[0], p[1] + h, p[2] + d])), M.appliance);
    K.rod(ch, at(10.0), 0.007, M.black, { seg: 6 }); K.rod(ch, at(18.3), 0.008, M.black, { seg: 6 });
    K.pipe([at(18.3), tip, at(2.9)], 0.005, M.steel, { seg: 5 });                               // diamonds
    K.as('mainStow', () => {
      for (const s of [3.0, 5.8]) K.rod(up(s, 0.5, sd * 0.2), at(11.8), 0.004, M.rope, { seg: 4 });
    });
  }
  const tack = [0, 1.78, S.cross - 0.1], hound = at(18.3), stay = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
  K.rod(tack, hound, 0.005, M.steel);
  K.as('jibStow', () => {
    K.rod(stay(0.05), stay(0.95), 0.065, M.sail, { seg: 12 });                      // self-tacking jib, furled
    const tw = Array.from({ length: 40 }, (_, k) => { const p = stay(0.06 + k * 0.0225), a = k * 2.2; return [p[0] + 0.062 * Math.cos(a), p[1], p[2] + 0.062 * Math.sin(a)]; });
    tube(K, tw, 0.007, M.sail, { seg: 3 });                                          // leech showing as a spiral
  });
  const dir = [hound[0] - tack[0], hound[1] - tack[1], hound[2] - tack[2]];
  turned(K, stay(0.02), [[0.05, 0], [0.11, 0.005], [0.11, 0.02], [0.06, 0.03], [0.06, 0.1], [0.11, 0.11], [0.11, 0.125], [0.04, 0.14], [0.035, 0.45]], M.black, 14, dir); // furler drum
  turned(K, stay(0.028), [[0.062, 0], [0.085, 0.03], [0.085, 0.05], [0.062, 0.07]], M.rope, 10, dir);
  K.as('mainStow', () => { // mainsheet: a purchase to each side of the aft beam, green to port and red to starboard (video, 2:30)
    for (const sd of [-1, 1]) for (const d of [-0.05, 0, 0.05]) rope(K, X, sd < 0 ? ROPE.green : ROPE.red, [up(1.82, -0.17, sd * 0.04 + d * 0.4), [sd * 0.55 + d, 1.57, 1.95]], 0.0065, { seg: 4 });
  });
}
