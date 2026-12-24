// Superstructure and deck gear: coachroof running aft into the bimini, glazing, cockpit and foredeck.
// The helm is in helm.js, the mast and sails in rig.js. Arrangement from written descriptions (NOTES.md); positions estimated.

import * as THREE from 'three';
import { BF, Y, Do, Dr, sheer, hb, roofTop, roofLow } from './lines.js';
import { range, uniq } from './hull.js';
import { CLOTH } from '../perfcat50/mats.js';
import { cushion } from '../perfcat50/soft.js';
import { buildHelm } from './helm.js';
import { buildRig } from './rig.js';
import { V, cbox, beam, lathe, tube, round, rect, slab, paint, cleat, winch, hatch, downlight, pad, strip, coil, line, seam, block } from '../perfcat50/parts.js';

/** Full outline, port side round the bow end to starboard, from a starboard half given aft to centreline. */
const mirror = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];

// Starboard half of the saloon glazing, aft to centreline: side pane, quarter pane, and two nearly upright panes in front.
export const GLASS_FOOT = [[2.8, 5.7], [2.76, 7.2], [2.12, 8.5], [1.0, 8.98], [0, 9.02]];
const GLASS_HEAD = [[2.7, 5.7], [2.62, 7.0], [2.02, 8.22], [0.97, 8.7], [0, 8.74]];
export const BH = 5.38;                                     // cockpit bulkhead
export const DOOR = [-0.8, 0.8], SIDE = [-1.7, 1.7];        // the way through it, and the glazing either side that slides away with the doors
export const ROOF_HATCH = { t0: -0.65, t1: 0.65, s0: 7.1, s1: 7.6 };

const inside = (b, t, s) => t > b.t0 && t < b.t1 && s > b.s0 && s < b.s1;

export function buildExterior(K, M, X) {
  roof(K, M, X);
  cabin(K, M, X);
  cockpit(K, M, X);
  buildHelm(K, M, X);
  foredeck(K, M, X);
  buildRig(K, M, X);
}

// --------------------------------------------------------- coachroof and bimini

function roof(K, M, X) {
  const R = ROOF_HATCH;
  const ss = uniq([...range(2.15, 8.86, 0.2), 2.18, 2.28, 2.42, 2.65, 4.85, 5.3, BH, 5.75, R.s0, R.s1, 7.8, 8.3, 8.6, 8.82]);
  const ts = uniq([...range(-2.8, 2.8, 0.28), R.t0, R.t1]);
  const surf = (f) => ss.map((s) => ts.map((t) => { const u = Math.max(-hb(s), Math.min(hb(s), t)); return new THREE.Vector3(u, f(u, s), -s); }));
  const solid = (i, j) => {
    const w = Math.max(hb(ss[i]), hb(ss[i + 1]));
    if (Math.min(Math.abs(ts[j]), Math.abs(ts[j + 1])) >= w - 1e-6) return false;
    return !inside(R, (ts[j] + ts[j + 1]) / 2, (ss[i] + ss[i + 1]) / 2);
  };
  const aft = (i) => ss[i + 1] <= BH + 1e-6;
  K.grid(surf(roofTop), M.gel, { face: [0, 1, 0], only: solid, walk: true });
  K.grid(surf(roofLow), M.gel, { face: [0, -1, 0], only: (i, j) => solid(i, j) && aft(i) });
  K.grid(surf(roofLow), M.liner, { face: [0, -1, 0], only: (i, j) => solid(i, j) && !aft(i) });

  // edges: outline and hatch, with a moulded lip so that they catch the light instead of ending square
  const edge = (pts) => K.band(pts.map(([t, s]) => [t, roofTop(t, s), s]), pts.map(([t, s]) => [t, roofLow(t, s), s]), M.gel2);
  for (const sd of [-1, 1]) edge(ss.map((s) => [sd * hb(s), s]));
  for (const s of [2.15, 8.86]) edge([[-0.3, s], [0, s], [0.3, s]]);
  const hr = uniq([R.t0, ...ts.filter((t) => t > R.t0 && t < R.t1), R.t1]);
  for (const s of [R.s0, R.s1]) edge(hr.map((t) => [t, s]));
  for (const t of [R.t0, R.t1]) edge(ss.filter((s) => s >= R.s0 - 1e-6 && s <= R.s1 + 1e-6).map((s) => [t, s]));
  const lip = ss.filter((s, i) => i % 2 === 0 || s < 3 || s > 7.7).map((s) => [hb(s) + 0.004, roofTop(hb(s), s) - 0.026, s]);
  tube(K, [...lip, ...lip.map(([t, y, s]) => [-t, y, s]).reverse()], 0.031, M.gel, { n: 120, closed: true });

  // centre hatch: black frame and smoked lid, following the fall of the roof
  const slope = Math.atan2(roofTop(0.65, R.s0) - roofTop(0.65, R.s1), R.s1 - R.s0), sm = (R.s0 + R.s1) / 2, ym = roofTop(0.65, sm), tilt = (g) => g.translate(0, -ym, sm).rotateX(-slope).translate(0, ym, -sm);
  const rim = (d, r) => round(rect(R.t0 - d, R.t1 + d, R.s0 - d, R.s1 + d), r);
  tilt(slab(K, 'ts', rim(0.06, 0.08), ym - 0.02, ym + 0.02, M.gel, { holes: [rim(0.01, 0.05)], bevel: 0.008, steps: 1 }));
  tilt(slab(K, 'ts', rim(0.035, 0.07), ym + 0.018, ym + 0.046, M.black, { holes: [rim(-0.01, 0.04)], bevel: 0.006, steps: 1 }));
  K.window(() => tilt(slab(K, 'ts', rim(-0.005, 0.045), ym + 0.03, ym + 0.04, M.glass)));
  for (const t of [-0.38, 0.38]) tilt(K.rod([t, ym - 0.004, R.s1 - 0.09], [t, ym + 0.05, R.s1 - 0.09], 0.026, M.black, { seg: 10 }));

  // solar: six panels let into the bimini (published: 1.2 kW there and 0.8 kW on the davits)
  const panel = (t0, t1, s0, s1, top) => {
    const a = range(s0, s1, 0.4), n = 4, tt = Array.from({ length: n + 1 }, (_, k) => t0 + ((t1 - t0) * k) / n);
    K.grid(a.map((s) => tt.map((t) => new THREE.Vector3(t, top(t, s) + 0.012, -s))), M.solar, { face: [0, 1, 0] });
    for (const s of [s0 - 0.011, s1 + 0.011]) strip(K, tt.map((t) => [t, top(t, s) + 0.008, s]), 0.022, 0.022, [0, 1, 0], M.gel);
    for (const t of [t0 - 0.011, t1 + 0.011]) beam(K, [t, top(t, s0) + 0.008, s0 - 0.02], [t, top(t, s1) + 0.008, s1 + 0.02], 0.022, 0.022, [0, 1, 0], M.gel);
  };
  for (const c of [-1.18, 0, 1.18]) for (const s of [2.72, 4.0]) panel(c - 0.56, c + 0.56, s, s + 1.2, roofTop);
  for (const c of [-0.78, 0.78]) { panel(c - 0.72, c + 0.72, 0.12, 1.28, () => 2.17); K.box(c - 0.74, c + 0.74, 0.1, 1.3, 2.145, 2.176, M.gel2); }
  for (const s of [0.35, 1.05]) K.rod([-1.45, 2.125, s], [1.45, 2.125, s], 0.022, M.alu, { seg: 8 });

  // posts carrying the after end of the bimini
  for (const sd of [-1, 1]) {
    const yr = roofLow(1.66, 2.5) + 0.01;
    tube(K, [[sd * 1.66, Y.sole, 2.28], [sd * 1.66, 1.7, 2.28], [sd * 1.66, yr - 0.35, 2.29], [sd * 1.66, yr - 0.1, 2.36], [sd * 1.66, yr, 2.5]], 0.032, X.carbon, { n: 14, seg: 10 });
    lathe(K, [sd * 1.66, Y.sole, 2.28], [[0.07, 0], [0.068, 0.012], [0.04, 0.02], [0.036, 0.06]], M.black, 14); lathe(K, [sd * 1.66, yr, 2.5], [[0.07, 0], [0.066, 0.014], [0.035, 0.02]], M.black, 12, [0, -1, 0]);
  }

  // cockpit ceiling: panel joints and round lights
  const under = (t, s) => [t, roofLow(t, s) - 0.0012, s];
  for (const t of [-1.2, 1.2]) paint(K.quad([under(t - 0.003, 2.6), under(t + 0.003, 2.6), under(t + 0.003, BH), under(t - 0.003, BH)], X.deco, { face: [0, -1, 0] }), 'shadow');
  for (const t of [-1.5, 0, 1.5]) for (const s of [2.95, 4.5]) downlight(K, M, t, s, roofLow(t, s));
  for (const t of [-0.75, 0.75]) lathe(K, [t, roofLow(t, 4.9), 4.9], [[0.085, 0], [0.082, 0.008], [0.07, 0.01], [0, 0.005]], M.gel, 18, [0, -1, 0]);   // speakers
}

// ---------------------------------------------- cabin sides, windows, bulkhead

function cabin(K, M, X) {
  const foot = mirror(GLASS_FOOT), head = mirror(GLASS_HEAD), out = { face: [0, 0, -1] };
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(t, s) : y, s]);
  K.band(rail(foot, Y.fore - 0.03), rail(foot, Y.sill), M.gel2, out);
  K.window(() => K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out));
  K.band(rail(head, Y.winTop), rail(head, (t, s) => roofLow(t, s) + 0.02), M.gel2, out);
  // black pillars (photos); from outside the panes read as one dark band with fine joints
  const nrm = foot.map((p, i) => { const a = foot[Math.max(0, i - 1)], b = foot[Math.min(foot.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // outward, in plan
  const off = (pts, d) => pts.map(([t, s], i) => [t + nrm[i][0] * d, s + nrm[i][1] * d]);
  const fi = off(foot, -0.055), hi = off(head, -0.055);
  foot.forEach(([t], i) => K.rod([fi[i][0], Y.sill - 0.02, fi[i][1]], [hi[i][0], Y.winTop + 0.03, hi[i][1]], t ? 0.042 : 0.028, M.black, { seg: 10 }));
  K.band(rail(off(foot, 0.008), Y.sill), rail(off(head, 0.008), Y.winTop), X.tint, out);
  K.band(rail(off(foot, 0.012), Y.sill - 0.02), rail(off(foot, 0.0105), Y.sill + 0.035), M.black, out);
  K.band(rail(off(head, 0.011), Y.winTop - 0.04), rail(off(head, 0.012), Y.winTop + 0.02), M.black, out);

  // each pane on its own: u runs along it, v up it
  const pane = (i, d) => (u, v) => { const F = off(foot, d), H = off(head, d), m = (a, b, f) => a + (b - a) * f, lo = [m(F[i][0], F[i + 1][0], u), m(F[i][1], F[i + 1][1], u)], up = [m(H[i][0], H[i + 1][0], u), m(H[i][1], H[i + 1][1], u)]; return [m(lo[0], up[0], v), m(Y.sill, Y.winTop, v), m(lo[1], up[1], v)]; };
  for (let i = 0; i < foot.length - 1; i++) { // joints: a dark line at each corner, which hides the pillars from outside
    const P = pane(i, 0.0095), k = 0.06 / Math.hypot(foot[i + 1][0] - foot[i][0], foot[i + 1][1] - foot[i][1]), mid = [(nrm[i][0] + nrm[i + 1][0]) / 2, 0, -(nrm[i][1] + nrm[i + 1][1]) / 2];
    for (const [a, b] of [[0, k], [1 - k, 1]]) K.quad([P(a, 0), P(b, 0), P(b, 1), P(a, 1)], M.black, { face: mid });
  }
  // four opening ports in the forward panes (published), in black frames
  const port = (P) => {
    const c = [P(0.33, 0.1), P(0.67, 0.1), P(0.67, 0.9), P(0.33, 0.9)], o = [P(0.5, 0.5), P(0.6, 0.5), P(0.5, 0.6)].map((p) => V(p)), n = o[1].sub(o[0]).cross(o[2].sub(o[0])).normalize(), dir = [n.x, n.y, -n.z];
    c.forEach((p, i) => beam(K, p, c[(i + 1) % 4], 0.026, 0.03, dir, M.black, 0.006));
  };
  for (const i of [2, 3, 4, 5]) port(pane(i, 0));

  // a white moulding sweeps down from the roof between the long side window and the wrap-round windscreen (photos), and the
  // side window has rounded after corners; on both faces of the glass
  const low = [[0, 0.93], [0.25, 0.87], [0.5, 0.67], [0.72, 0.37], [0.88, 0]], high = [[0.1, 1], [0.42, 0.98], [0.66, 0.78], [0.84, 0.47], [1, 0.05]];
  for (const [i, j, aft] of [[1, 0, false], [6, 7, true]]) for (const [d, f] of [[0.016, 1], [-0.06, -1]]) {   // panes: quarter, side; on the starboard side u runs aft
    const Q = pane(i, d), W = pane(j, d), at = (F) => ([u, v]) => F(aft ? 1 - u : u, v), m = (k) => [f * (nrm[k][0] + nrm[k + 1][0]), 0, -f * (nrm[k][1] + nrm[k + 1][1])];
    K.band(low.map(at(Q)), high.map(at(Q)), M.gel2, { face: m(i) });
    K.quad([[0, 0.93], [0, 1.0], [0.1, 1], [0.1, 1]].map(at(Q)), M.gel2, { face: m(i) }); K.quad([[0.55, 1], [1, 1], [1, 0.93], [1, 0.93]].map(at(W)), M.gel2, { face: m(j) });
    for (const c of [[[0, 0], [0.13, 0], [0.04, 0.14], [0, 0.42]], [[0, 1], [0.13, 1], [0.04, 0.86], [0, 0.6]]]) K.quad(c.map(at(W)), M.gel2, { face: m(j) });
  }

  // solid cabin side abaft the windows
  for (const sd of [-1, 1]) {
    const t = (y) => sd * (2.8 - 0.1 * Math.max(0, (y - 2.07) / 0.71)), lo = [[5.34, 1.78], [5.34, 2.07], [5.36, 2.5], [5.36, 2.97]];
    for (let i = 0; i < 3; i++) {
      const [sa, ya] = lo[i], [sb, yb] = lo[i + 1];
      for (const [d, f] of [[0, sd], [-sd * 0.06, -sd]]) K.quad([[t(ya) + d, ya, sa], [t(yb) + d, yb, sb], [t(yb) + d, yb, 5.71], [t(ya) + d, ya, 5.71]], M.gel2, { face: [f, 0, 0] });
    }
    tube(K, lo.map(([s, y]) => [t(y) - sd * 0.03, y, s]), 0.031, M.gel, { n: 8, seg: 8 });
  }

  // cockpit bulkhead: nearly all glass, on tracks, so that cockpit, galley and saloon open into one
  const top = [2.72, 2.4, 1.6, 0.8, 0, -0.8, -1.6, -2.4, -2.72].map((t) => [t, roofLow(t, BH) + 0.015]), yT = 2.86, yW = 1.93;
  const [d0, d1] = DOOR, [w0, w1] = SIDE, hole = [[d0, 1.015], [d1, 1.015], [d1, yW], [w1, yW], [w1, yT], [w0, yT], [w0, yW], [d0, yW]];
  K.sheet(BH, [[-1.9, Y.sole - 0.03], [1.85, Y.sole - 0.03], [1.85, 1.78], [2.78, 1.78], ...top, [-2.78, 1.78], [-1.9, 1.78]], M.gel2, { holes: [hole] });
  const bar = (a, b, w, d, s, mat = M.black, r = 0.008) => beam(K, [a[0], a[1], s], [b[0], b[1], s], w, d, [0, 0, -1], mat, r);
  hole.forEach((p, i) => { if (i) bar(p, hole[(i + 1) % 8], 0.052, 0.075, BH); });
  K.box(d0, d1, BH - 0.06, BH + 0.1, Y.sole, Y.sole + 0.012, M.black);
  for (const s of [BH - 0.03, BH + 0.015, BH + 0.06]) K.box(d0 + 0.02, d1 - 0.02, s - 0.005, s + 0.005, Y.sole + 0.012, Y.sole + 0.017, M.steel);
  K.shut(() => { K.leaves(BH, d0, d1, Y.sole + 0.012, yT, 2, M.black); K.leaves(BH, w0, d0, yW, yT, 1, M.black); K.leaves(BH, d1, w1, yW, yT, 1, M.black); }, [0, Y.sole, BH]);
  K.ajar(() => {
    for (const [a, b] of [[w0 + 0.03, d0 - 0.03], [d1 + 0.03, w1 - 0.03]]) for (const s of [BH + 0.055, BH + 0.1]) {   // the leaves, parked either side
      const c = [[a, yW + 0.035], [b, yW + 0.035], [b, yT - 0.035], [a, yT - 0.035]];
      K.quad(c.map(([t, y]) => [t, y, s]), M.glass); c.forEach((p, i) => bar(p, c[(i + 1) % 4], 0.042, 0.03, s, M.black, 0.006));
    }
  });
}

// ----------------------------------------------------------------- cockpit

function cockpit(K, M, X) {
  const y = Y.sole, seat = 1.42, P = (...a) => pad(K, X, ...a), back = (t0, t1, s0, s1, y0, y1, way) => pad(K, X, t0, t1, s0, s1, y0, y1, X.pewter, { upright: way });
  const e = (a, b) => range(a, b, 0.3).map((s) => [Do(s) - 0.2, s]);
  for (const sd of [-1, 1]) K.prism([[1.5, 1.95], [1.5, 1.86], [1.85, 1.6], [1.95, 1.53], ...e(1.53, 3.0), [1.5, 3.0]].map(([u, s]) => [sd * u, s]), y - 0.05, y, M.nonskid, { walk: true });
  K.box(-1.5, 1.5, 1.9, 3.0, y - 0.05, y, M.nonskid, { walk: true });
  K.box(-1.9, 1.85, 3.0, BH, y - 0.05, y, M.nonskid, { walk: true });

  // coamings, level with the side decks: the after cabins lie under them, and the helm stands on the starboard one
  for (const [sd, u] of [[-1, 1.9], [1, 1.85]]) {
    const pts = range(3.0, BH, 0.3);
    K.band(pts.map((s) => [sd * u, Y.coam, s]), pts.map((s) => [sd * Dr(s), Y.coam, s]), M.nonskid, { walk: true, face: [0, 1, 0] });
    K.quad([[sd * u, y, 3.0], [sd * u, y, BH], [sd * u, Y.coam, BH], [sd * u, Y.coam, 3.0]], M.gel2, { face: [-sd, 0, 0] });
    tube(K, [[sd * (u + 0.01), Y.coam - 0.013, 3.0], [sd * (u + 0.01), Y.coam - 0.013, 4.2], [sd * (u + 0.01), Y.coam - 0.013, BH]], 0.015, M.gel, { n: 2 });
  }

  // L-shaped seat, across the transom and up the starboard side
  const base = (pts) => { K.prism(pts(0.05), y, y + 0.07, M.black); slab(K, 'ts', pts(0), y + 0.07, seat, M.gel, { bevel: 0.015 }); };
  base((d) => round([[-1.2 + d, 1.95], [1.45, 1.95], [1.45, 2.45], [1.84, 3.02], [1.84, 4.7 - d], [1.3 + d, 4.7 - d], [1.3 + d, 2.63 - d], [-1.2 + d, 2.63 - d]], 0.05));
  K.box(-1.19, 1.42, 1.96, 2.12, seat - 0.01, seat + 0.04, M.gel);
  for (const [a, b] of [[-1.18, -0.36], [-0.35, 0.47], [0.48, 1.3]]) { P(a, b, 2.09, 2.65, seat, seat + 0.12); back(a, b, 1.95, 2.085, seat + 0.06, 1.92, '-s'); seam(K, X, (u, v) => [u, v, 2.6325], a + 0.03, b - 0.03, y + 0.13, seat - 0.06, [0, 0, -1]); }
  for (const [a, b] of [[2.68, 3.34], [3.35, 4.01], [4.02, 4.68]]) { P(1.28, 1.72, a, b, seat, seat + 0.12); if (a > 3) back(1.71, 1.84, a, b, seat + 0.06, 1.95, -1); seam(K, X, (u, v) => [1.2975, v, u], a + 0.03, b - 0.03, y + 0.13, seat - 0.06, [-1, 0, 0]); }

  // light table on two carbon legs, laid for lunch, with two basket stools: the rest of the seating is loose furniture
  slab(K, 'ts', round(rect(0.28, 1.12, 2.95, 4.45), 0.12, 5), y + 0.71, y + 0.745, X.walnut, { bevel: 0.012 });
  for (const s of [3.3, 4.1]) { lathe(K, [0.7, y, s], [[0.17, 0], [0.168, 0.01], [0.05, 0.022], [0.04, 0.04], [0.036, 0.7]], X.carbon, 18); cbox(K, 0.5, 0.9, s - 0.05, s + 0.05, y + 0.69, y + 0.712, X.carbon, 0.006); }
  for (const s of [3.15, 3.85]) {
    lathe(K, [-0.1, y, s + 0.2], [[0.17, 0], [0.175, 0.03], [0.14, 0.2], [0.135, 0.24], [0.175, 0.42], [0.17, 0.45], [0, 0.45]], X.walnut, 20); for (const h of [0.03, 0.42]) K.add(new THREE.TorusGeometry(0.172, 0.012, 6, 20).rotateX(Math.PI / 2).translate(-0.1, y + h, -s - 0.2), X.walnut);
  }
  const ty = y + 0.745;
  for (const [t, s] of [[0.98, 3.2], [0.98, 3.75], [0.42, 3.35], [0.42, 4.05]]) {
    paint(lathe(K, [t, ty, s], [[0.07, 0], [0.125, 0.012], [0.128, 0.016], [0.08, 0.009], [0, 0.008]], X.deco, 20), 'plate');
    lathe(K, [t + (t > 0.7 ? -0.12 : 0.12), ty, s + 0.15], [[0.03, 0], [0.034, 0.1]], M.glass, 10);
  }
  paint(lathe(K, [0.7, ty, 3.62], [[0.05, 0], [0.11, 0.045], [0.125, 0.075], [0.118, 0.075], [0.1, 0.045], [0, 0.02]], X.deco, 18), 'fog');
  for (const [t, s, c] of [[0.66, 3.62, 'citrus'], [0.73, 3.65, 'apple'], [0.71, 3.57, 'citrus']]) paint(K.add(new THREE.SphereGeometry(0.038, 9, 7).translate(t, ty + 0.07, -s), X.deco), c);

  // port: sunbathing bench along the coaming, a locker under it
  base((d) => round([[-1.89, 3.1 + d], [-1.2 - d, 3.1 + d], [-1.2 - d, 4.75 - d], [-1.89, 4.75 - d]], 0.05));
  for (const [a, b] of [[3.12, 3.92], [3.93, 4.73]]) { P(-1.8, -1.18, a, b, seat, seat + 0.12); back(-1.9, -1.79, a, b, seat + 0.06, 1.95, 1); seam(K, X, (u, v) => [-1.1975, v, u], a + 0.03, b - 0.03, y + 0.13, seat - 0.06, [1, 0, 0]); cbox(K, -1.2, -1.187, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, seat - 0.1, seat - 0.075, M.black, 0.005); }

  // the cockpit's own winches, on the coamings: daggerboards and the light sails' sheets
  for (const sd of [-1, 1]) {
    lathe(K, [sd * 2.22, Y.coam - 0.01, 3.2], [[0.15, 0], [0.14, 0.055], [0.12, 0.07], [0, 0.07]], M.gel, 16); winch(K, M, X, [sd * 2.22, Y.coam + 0.058, 3.2], 1.15, sd < 0 ? 'white' : 'red');
    for (const d of [0, 0.07]) { cbox(K, sd * (2.18 + d) - 0.02, sd * (2.18 + d) + 0.02, 3.42, 3.56, Y.coam, Y.coam + 0.05, M.black, 0.01); beam(K, [sd * (2.18 + d), Y.coam + 0.055, 3.44], [sd * (2.18 + d), Y.coam + 0.07, 3.55], 0.026, 0.014, [0, 1, 0], M.black); }
  }
  coil(K, X, [-2.45, Y.coam + 0.002, 3.2], 0.11, 'white', 3);

  cushion(K, X, CLOTH.navy, [-1.62, 1.765, 3.4], 0.48, 0.48, 0.16, 90, 0.3); cushion(K, X, CLOTH.sand, [-1.62, 1.765, 4.45], 0.46, 0.46, 0.16, 90, 0.3);
  cushion(K, X, CLOTH.navy, [1.6, 1.765, 4.4], 0.46, 0.46, 0.16, 270, 0.3); cushion(K, X, CLOTH.sand, [-0.95, 1.77, 2.22], 0.46, 0.46, 0.16, 0, 0.3);
}

// ---------------------------------------------------------------- foredeck

/** Hatches: [middle |t|, s0, s1, half-width], on the side deck over the cabins. They open upwards: you look up through the first two. */
export const HATCHES = { [-1]: [[3.12, 4.0, 4.5, 0.26], [2.98, 9.75, 10.25, 0.26]], [1]: [[3.35, 4.25, 4.5, 0.12], [2.98, 9.5, 10.0, 0.26]] };

function foredeck(K, M, X) {
  const edge = [...range(BH, 10.35, 0.4), 10.52, BF, BF + 0.05].map((s) => [s > BF ? 2.13 : Dr(s), s]), y = Y.fore;
  const foot = [[2.79, BH], ...GLASS_FOOT.slice(0, 4)].map(([t, s]) => [Math.min(t, Dr(s) - 0.02), s]);
  K.prism([...edge, ...edge.slice().reverse().map(([t, s]) => [-t, s]), ...foot.map(([t, s]) => [-t, s]), ...foot.slice().reverse()], y - 0.03, y, M.nonskid, { walk: true });
  for (const sd of [-1, 1]) tube(K, edge.filter(([, s]) => s < 10.56).map(([t, s]) => [sd * (t - 0.022), y - 0.026, s]), 0.0285, M.gel, { n: 26, seg: 8 });   // soft edge, down to the side decks
  tube(K, [[-2.1, y - 0.026, BF + 0.03], [0, y - 0.026, BF + 0.03], [2.1, y - 0.026, BF + 0.03]], 0.0285, M.gel, { n: 2, seg: 8 });

  // three slim treads up on to the coachroof (published: three steps), on a post before a window pillar, so that they hide no glass
  K.rod([1.0, y, 9.1], [1.0, y + 0.8, 9.06], 0.024, X.carbon, { seg: 10 });
  for (let k = 0; k < 3; k++) slab(K, 'ts', round(rect(0.8, 1.2, 9.02, 9.26), 0.04), y + 0.24 * (k + 1) - 0.028, y + 0.24 * (k + 1), X.carbon, { bevel: 0.008 });

  for (const sd of [-1, 1]) {
    const lid = (u, s0, s1, h) => hatch(K, M, Math.min(sd * (u - h), sd * (u + h)), Math.max(sd * (u - h), sd * (u + h)), s0, s1, s0 < 5 ? Math.max(Y.coam, sheer(s0)) : sheer(s1));
    for (const [u, s0, s1, h] of HATCHES[sd]) lid(u, s0, s1, h);
    lid(2.92, 12.0, 12.56, 0.26); lid(2.98, 13.0, 13.4, 0.2);                                   // bow lockers
    for (const s of [5.0, 9.45, 13.65]) cleat(K, M, [sd * (Do(s) - 0.12), sheer(s), s], 0.34);
    // grab rails along the coachroof
    tube(K, [[2.72, roofTop(2.72, 5.9) + 0.0, 5.9], [2.68, roofTop(2.68, 6) + 0.07, 6.0], [2.62, roofTop(2.62, 6.6) + 0.07, 6.7], [2.45, roofTop(2.45, 7.4) + 0.07, 7.4], [2.44, roofTop(2.44, 7.5), 7.5]].map(([t, h, s]) => [sd * t, h, s]), 0.012, M.steel, { n: 20 });
    for (const s of [6.35, 8.35]) tube(K, [[sd * 2.99, sheer(s), s - 0.2], [sd * 2.99, sheer(s) + 0.34, s - 0.19], [sd * 2.99, sheer(s) + 0.42, s - 0.12], [sd * 2.99, sheer(s) + 0.42, s + 0.12], [sd * 2.99, sheer(s) + 0.34, s + 0.19], [sd * 2.99, sheer(s), s + 0.2]], 0.014, M.black, { n: 18, seg: 8 });
  }
  // windlass at the after end of the longeron, its chain running forward over the net; two flush lockers either side
  cbox(K, -0.13, 0.13, 10.2, 10.46, y, y + 0.1, M.gel, 0.02); lathe(K, [0, y + 0.1, 10.33], [[0.085, 0], [0.085, 0.03], [0.05, 0.05], [0.05, 0.1], [0.075, 0.12], [0.07, 0.14], [0, 0.145]], M.steel, 16);
  line(K, X, [[0.08, y + 0.14, 10.34], [0.06, 1.86, 10.7], [0.05, 1.855, 12.0], [0.03, 1.855, 14.4], [0, 1.6, 15.1]], 'steel', 0.011);
  for (const t of [-1.0, 0.95]) hatch(K, M, t - 0.3, t + 0.3, 9.95, 10.4, y);

  // track of the self-tacking jib, across the foredeck close before the mast, with the car on it
  const at = (t) => [t, y + 0.034, 9.78 - 0.05 * t * t], track = Array.from({ length: 13 }, (_, k) => at(-1.5 + (3.0 * k) / 12));
  strip(K, track, 0.03, 0.026, [0, 1, 0], M.black); for (let k = 0; k <= 12; k += 2) K.rod([track[k][0], y, track[k][2]], track[k], 0.016, M.black, { seg: 6 });
  K.as('car_self', () => { cbox(K, -0.06, 0.06, 9.745, 9.815, y + 0.03, y + 0.07, M.black, 0.012); block(K, M, [0, y + 0.11, 9.78], 0.04, [0, 0, 1]); }, { at: [0, y + 0.11, 9.78] });
  // furling lines led aft along the starboard side deck through fairleads
  for (const [d, c] of [[0.0, 'blue'], [0.028, 'red']]) line(K, X, [[2.75 + d, sheer(9) + 0.028, 9.4], [2.93 + d, sheer(7.5) + 0.028, 7.2], [3.03 + d, sheer(5.6) + 0.028, 5.5]], c, 0.005, 4);
  for (const [t, s] of [[2.75, 9.3], [2.92, 7.2], [3.02, 5.55]]) cbox(K, t - 0.005, t + 0.06, s - 0.015, s + 0.015, sheer(s), sheer(s) + 0.045, M.black, 0.008);
}
