// Superstructure and deck gear: hardtop and coachroof, glazing, cockpit and foredeck.
// The helms are in helm.js, the mast and sails in rig.js.

import * as THREE from 'three';
import { Y, Do, Dr, sheer, hb, roofTop, roofLow } from './lines.js';
import { range, uniq } from './hull.js';
import { CLOTH } from './mats.js';
import { cushion } from './soft.js';
import { buildHelms } from './helm.js';
import { buildRig } from './rig.js';
import { V, cbox, beam, lathe, tube, round, rect, slab, paint, decal, cleat, winch, hatch, downlight, pad, strip, coil, line, seam, block } from './parts.js';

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

/** The saloon door, port and starboard edge. */
export const DOOR = [-0.62, 0.42];

/** P: what a sister boat has otherwise (../perfcat48/). door: its edges; solar: how far the panels stand off the roof, and whether there is one abaft the helm; ports: opening ports in the windscreen. */
export function buildExterior(K, M, X, P = {}) {
  roof(K, M, X, P);
  cabin(K, M, X, P);
  cockpit(K, M, X, P);
  buildHelms(K, M, X, P);
  foredeck(K, M, X);
  buildRig(K, M, X);
}

// ------------------------------------------------------- hardtop / coachroof

function roof(K, M, X, { solar = { up: 0.012, aft: true } }) {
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
  // moulded lip round the whole edge, so it catches the light instead of ending square
  const lip = ss.filter((s, i) => i % 2 === 0 || s < 3 || s > 7.7).map((s) => [hb(s) + 0.004, roofTop(hb(s), s) - 0.026, s]), low = (l) => l.filter(([, , s]) => s <= C.s0), high = (l) => l.filter(([, , s]) => s >= C.s1);
  tube(K, [...lip.map(([t, y, s]) => [-t, y, s]).reverse(), ...low(lip)], 0.031, M.gel, { n: 62 });
  tube(K, [...high(lip), [0, roofTop(0, 8.88) - 0.026, 8.885], [-0.3, roofTop(0.3, 8.88) - 0.026, 8.88]], 0.031, M.gel, { n: 34 });
  for (const s of [C.s0, C.s1]) tube(K, range(C.t0, hb(s), 0.45).map((t) => [t, roofTop(t, s) - 0.012, s]), 0.02, s === C.s1 ? M.black : M.gel, { n: 8 });   // black rubbing strip over the helm (upper-helm-winches photo)
  tube(K, [[C.t0, roofTop(C.t0, 4) - 0.012, C.s0], [C.t0, roofTop(C.t0, 4) - 0.012, 4.4], [C.t0, roofTop(C.t0, 4) - 0.012, C.s1]], 0.02, M.gel, { n: 2 });

  // centre hatch: black frame and smoked lid, following the fall of the roof
  const slope = Math.atan2(roofTop(0.65, R.s0) - roofTop(0.65, R.s1), R.s1 - R.s0), ym = roofTop(0.65, (R.s0 + R.s1) / 2), tilt = (g) => g.translate(0, -ym, (R.s0 + R.s1) / 2).rotateX(-slope).translate(0, ym, -(R.s0 + R.s1) / 2);
  const rim = (d, r) => round(rect(R.t0 - d, R.t1 + d, R.s0 - d, R.s1 + d), r);
  tilt(slab(K, 'ts', rim(0.06, 0.08), ym - 0.02, ym + 0.02, M.gel, { holes: [rim(0.01, 0.05)], bevel: 0.008, steps: 1 }));
  tilt(slab(K, 'ts', rim(0.035, 0.07), ym + 0.018, ym + 0.046, M.black, { holes: [rim(-0.01, 0.04)], bevel: 0.006, steps: 1 }));
  K.window(() => tilt(slab(K, 'ts', rim(-0.005, 0.045), ym + 0.03, ym + 0.04, M.glass)));
  for (const t of [-0.38, 0.38]) tilt(K.rod([t, ym - 0.004, R.s1 - 0.09], [t, ym + 0.05, R.s1 - 0.09], 0.026, M.black, { seg: 10 }));

  // solar: four recessed panels to port, one abaft the helm, each in a narrow white surround (aerial photos)
  const panel = (t0, t1, s0, s1) => {
    const a = range(s0, s1, 0.4), n = 5, ts2 = Array.from({ length: n + 1 }, (_, k) => t0 + ((t1 - t0) * k) / n);
    K.grid(a.map((s) => ts2.map((t) => new THREE.Vector3(t, roofTop(t, s) + solar.up, -s))), M.solar, { face: [0, 1, 0] });
    for (const s of [s0 - 0.011, s1 + 0.011]) strip(K, ts2.map((t) => [t, roofTop(t, s) + solar.up - 0.004, s]), 0.022, 0.022, [0, 1, 0], M.gel);
    for (const t of [t0 - 0.011, t1 + 0.011]) beam(K, [t, roofTop(t, s0) + solar.up - 0.004, s0 - 0.02], [t, roofTop(t, s1) + solar.up - 0.004, s1 + 0.02], 0.022, 0.022, [0, 1, 0], M.gel);
    if (solar.up > 0.03) for (const t of [t0 + 0.1, t1 - 0.1]) for (const s of [s0 + 0.12, s1 - 0.12]) cbox(K, t - 0.025, t + 0.025, s - 0.04, s + 0.04, roofTop(t, s) - 0.01, roofTop(t, s) + solar.up - 0.006, M.alu, 0.006);   // feet
  };
  for (let i = 0; i < 4; i++) panel(-2.42, -0.72, 2.6 + 1.02 * i, 3.56 + 1.02 * i);
  if (solar.aft) panel(0.08, 1.02, 2.6, 4.2);

  // sliding lid that closes the helm opening, run back on its rails: raised white panel with a skylight
  const lid = [1.16, 2.58, 2.64, 3.74], yl = roofTop(1.16, 3) + 0.02, fall = Math.atan2(roofTop(1.16, 3) - roofTop(2.58, 3), 1.42), lean = (g) => g.translate(-1.16, -yl, 0).rotateZ(-fall).translate(1.16, yl, 0);
  lean(slab(K, 'ts', round(rect(...lid), 0.09, 4), yl, yl + 0.06, M.gel, { holes: [round(rect(1.6, 2.1, 2.98, 3.4), 0.05)], bevel: 0.016 }));
  lean(slab(K, 'ts', round(rect(1.585, 2.115, 2.965, 3.415), 0.05), yl + 0.04, yl + 0.056, M.darkGlass));
  lean(cbox(K, 1.6, 2.1, 3.725, 3.75, yl + 0.012, yl + 0.04, M.black, 0.008));

  // after posts carrying the hardtop: black, curved at the head, with feet and a grab loop
  for (const sd of [-1, 1]) {
    const yr = roofLow(1.74, 2.4) + 0.01;
    tube(K, [[sd * 1.74, Y.sole, 2.2], [sd * 1.74, 1.7, 2.2], [sd * 1.74, yr - 0.35, 2.21], [sd * 1.74, yr - 0.1, 2.27], [sd * 1.74, yr, 2.4]], 0.032, M.black, { n: 14, seg: 10 });
    lathe(K, [sd * 1.74, Y.sole, 2.2], [[0.07, 0], [0.068, 0.012], [0.04, 0.02], [0.036, 0.06]], M.black, 14); lathe(K, [sd * 1.74, yr, 2.4], [[0.07, 0], [0.066, 0.014], [0.035, 0.02]], M.black, 12, [0, -1, 0]);
    tube(K, [[sd * 1.74, 1.75, 2.22], [sd * 1.74, 1.75, 2.29], [sd * 1.74, 1.8, 2.31], [sd * 1.74, 2.05, 2.31], [sd * 1.74, 2.1, 2.29], [sd * 1.74, 2.1, 2.22]], 0.011, M.black, { n: 14 });
  }

  // cockpit ceiling: panel joints, round lights, the small eyes and speakers between them
  const under = (t, s, d = 0.0012) => [t, roofLow(t, s) - d, s], joint = (a, b, w) => { const along = Math.abs(a[0] - b[0]) < 1e-6; paint(K.quad(along ? [under(a[0] - w, a[1]), under(a[0] + w, a[1]), under(b[0] + w, b[1]), under(b[0] - w, b[1])] : [under(a[0], a[1] - w), under(a[0], a[1] + w), under(b[0], b[1] + w), under(b[0], b[1] - w)], X.deco, { face: [0, -1, 0] }), 'shadow'); };
  for (const t of [-2.06, -0.295, 0.59]) joint([t, 2.35], [t, BH], 0.003);
  for (const s of [2.75, 4.0]) { const q = ts.filter((t) => Math.abs(t) < hb(s) - 0.1 && (t < C.t0 || s < C.s0)); for (let i = 0; i + 1 < q.length; i++) joint([q[i], s], [q[i + 1], s], 0.003); }
  for (const [t, s] of [[-1.5, 3.4], [-1.5, 4.7], [-1.5, 2.5], [0, 3.1], [0, 4.6], [0.8, 3.1], [0.85, 4.9], [1.6, 2.5]]) downlight(K, M, t, s, roofLow(t, s));
  for (const [t, s] of [[-0.75, 5.05], [0.9, 2.4]]) lathe(K, under(t, s, 0), [[0.028, 0], [0.024, 0.016], [0, 0.02]], M.black, 10, [0, -1, 0]);
  for (const [t, s] of [[-2.4, 3.3], [-2.4, 4.9]]) lathe(K, under(t, s, 0), [[0.085, 0], [0.082, 0.008], [0.07, 0.01], [0, 0.005]], M.gel, 18, [0, -1, 0]);
}

// ---------------------------------------------- cabin sides, windows, bulkhead

function cabin(K, M, X, { door: [d0, d1] = DOOR, ports = true }) {
  const foot = mirror(GLASS_FOOT), head = mirror(GLASS_HEAD), out = { face: [0, 0, -1] };
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(t, s) : y, s]);
  K.band(rail(foot, Y.fore - 0.03), rail(foot, Y.sill), M.gel2, out);
  K.window(() => K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out));
  K.band(rail(head, Y.winTop), rail(head, (t, s) => roofLow(t, s) + 0.02), M.gel2, out);
  // white pillars, inside only: from outside the windows read as one dark band with fine joints (launch photo)
  const nrm = foot.map((p, i) => { const a = foot[Math.max(0, i - 1)], b = foot[Math.min(foot.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // outward, in plan
  const off = (pts, d) => pts.map(([t, s], i) => [t + nrm[i][0] * d, s + nrm[i][1] * d]);
  const fi = off(foot, -0.064), hi = off(head, -0.064);
  foot.forEach(([t], i) => { if (Math.abs(t) > 1e-6) K.rod([fi[i][0], Y.sill - 0.02, fi[i][1]], [hi[i][0], Y.winTop + 0.03, hi[i][1]], 0.05, M.gel, { seg: 10 }); });
  K.band(rail(off(foot, 0.008), Y.sill), rail(off(head, 0.008), Y.winTop), X.tint, out);
  K.band(rail(off(foot, 0.012), Y.sill - 0.02), rail(off(foot, 0.0105), Y.sill + 0.035), M.black, out);
  K.band(rail(off(head, 0.011), Y.winTop - 0.04), rail(off(head, 0.012), Y.winTop + 0.02), M.black, out);

  // each pane on its own: u runs along it, v up it
  const pane = (i, d) => (u, v) => { const F = off(foot, d), H = off(head, d), m = (a, b, f) => a + (b - a) * f, lo = [m(F[i][0], F[i + 1][0], u), m(F[i][1], F[i + 1][1], u)], up = [m(H[i][0], H[i + 1][0], u), m(H[i][1], H[i + 1][1], u)]; return [m(lo[0], up[0], v), m(Y.sill, Y.winTop, v), m(lo[1], up[1], v)]; };
  const n = foot.length - 1;
  for (let i = 0; i < n; i++) { // joints: a dark line at each corner, and a backing that hides the pillars from outside
    const P = pane(i, 0.007), w = Math.hypot(foot[i + 1][0] - foot[i][0], foot[i + 1][1] - foot[i][1]), k = 0.075 / w, mid = [(nrm[i][0] + nrm[i + 1][0]) / 2, 0, -(nrm[i][1] + nrm[i + 1][1]) / 2];
    if (Math.abs(foot[i][0]) > 1e-6) K.quad([P(0, 0), P(k, 0), P(k, 1), P(0, 1)], M.black, { face: mid });
    if (Math.abs(foot[i + 1][0]) > 1e-6) K.quad([P(1 - k, 0), P(1, 0), P(1, 1), P(1 - k, 1)], M.black, { face: mid });
  }
  // opening ports high in the forward panes, in black frames (seen from inside and out: lower-helm photo, gallery no. 22)
  const port = (P, u0, u1, v0, v1) => {
    const c = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], o = [P(0.5, 0.5), P(0.6, 0.5), P(0.5, 0.6)].map((p) => V(p)), nn = o[1].sub(o[0]).cross(o[2].sub(o[0])).normalize(), dir = [nn.x, nn.y, -nn.z];
    c.forEach((p, i) => beam(K, p, c[(i + 1) % 4], 0.026, 0.03, dir, M.black, 0.006));
    for (const u of [u0 + (u1 - u0) * 0.2, u0 + (u1 - u0) * 0.8]) { const h = P(u, v0 + 0.03); cbox(K, h[0] - 0.02, h[0] + 0.02, h[2] - 0.045, h[2] - 0.005, h[1] - 0.012, h[1] + 0.012, M.black, 0.005); }
  };
  const mid = (u, v) => { const a = pane(3, 0)(0, v), b = pane(4, 0)(1, v); return a.map((x, k) => x + (b[k] - x) * u); };
  if (ports) { port(mid, 0.26, 0.74, 0.6, 0.9); port(pane(2, 0), 0.22, 0.78, 0.6, 0.9); port(pane(5, 0), 0.22, 0.78, 0.6, 0.9); }

  // solid cabin side aft of the windows, curving out past the bulkhead to shelter the cockpit
  for (const sd of [-1, 1]) {
    const lo = [[4.78, 1.9], [4.78, 2.05], [4.86, 2.35], [5.0, 2.6], [5.02, 2.95]], t = (y) => sd * (2.88 - 0.14 * Math.max(0, (y - 2.05) / 0.85));
    for (let i = 0; i < lo.length - 1; i++) {
      const [sa, ya] = lo[i], [sb, yb] = lo[i + 1];
      K.quad([[t(ya), ya, sa], [t(yb), yb, sb], [t(yb), yb, 5.66], [t(ya), ya, 5.66]], M.gel2, { face: [sd, 0, 0] });
      K.quad([[t(ya) - sd * 0.06, ya, sa], [t(yb) - sd * 0.06, yb, sb], [t(yb) - sd * 0.06, yb, 5.66], [t(ya) - sd * 0.06, ya, 5.66]], M.gel2, { face: [-sd, 0, 0] });
    }
    tube(K, lo.map(([s, y]) => [t(y) - sd * 0.03, y, s]), 0.031, M.gel, { n: 10, seg: 8 });   // rounded after edge
  }

  // cockpit bulkhead: door to the sole, and the window above the counters either side of it
  const top = [2.8, 2.4, 1.6, 0.8, 0, -0.8, -1.6, -2.4, -2.8].map((t) => [t, roofLow(t, BH) + 0.015]);
  const yT = 2.95, hole = [[d0, 1.015], [d1, 1.015], [d1, 1.93], [1.47, 1.93], [1.47, yT], [-1.22, yT], [-1.22, 1.93], [d0, 1.93]];
  K.sheet(BH, [[-1.9, Y.sole - 0.03], [1.85, Y.sole - 0.03], [1.85, 1.8], [2.84, 1.9], ...top, [-2.84, 1.9], [-1.9, 1.8]], M.gel2, { holes: [hole] });
  const fr = [...hole.slice(1), hole[0]], bar = (a, b, w, d, s, mat = M.black, r = 0.008) => beam(K, [a[0], a[1], s], [b[0], b[1], s], w, d, [0, 0, -1], mat, r);
  fr.slice(0, -1).forEach((p, i) => { const q = fr[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = 0.02 / l, x = (f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; bar(x(-e), x(1 + e), 0.052, 0.075, BH); });
  K.box(d0, d1, BH - 0.06, BH + 0.1, Y.sole, Y.sole + 0.012, M.black);       // sill, with the steel tracks of the three panels
  for (const s of [BH - 0.03, BH + 0.015, BH + 0.06]) K.box(d0 + 0.02, d1 - 0.02, s - 0.005, s + 0.005, Y.sole + 0.012, Y.sole + 0.017, M.steel);
  K.shut(() => { K.leaves(BH, d0, d1, Y.sole + 0.012, yT, 1, M.black); K.leaves(BH, -1.22, d0, 1.93, yT, 1, M.black); K.leaves(BH, d1, 1.47, 1.93, yT, 2, M.black); }, [(d0 + d1) / 2, Y.sole, BH]);
  K.ajar(() => { for (const [k, s] of [BH + 0.055, BH + 0.1].entries()) {                        // sliding panels, parked to port
    const a = -1.19 + 0.02 * k, b = d0 - 0.035 + 0.02 * k, c = [[a, 1.965], [b, 1.965], [b, yT - 0.035], [a, yT - 0.035]];
    K.quad(c.map(([t, y]) => [t, y, s]), M.glass); c.forEach((p, i) => { const q = c[(i + 1) % 4]; bar(p, q, 0.042, 0.03, s, M.black, 0.006); });
  }
  cbox(K, d0 - 0.045, d0 - 0.025, BH + 0.02, BH + 0.04, 2.25, 2.47, M.steel, 0.007); lathe(K, [d0 - 0.035, 2.14, BH + 0.037], [[0.016, 0], [0.014, 0.012], [0, 0.013]], M.steel, 10, [0, 0, -1]);
  for (const [k, s] of [BH + 0.055, BH + 0.1].entries()) bar([1.43 - 0.03 * k, 1.965], [1.43 - 0.03 * k, yT - 0.03], 0.045, 0.034, s);   // the window's own panels, parked to starboard: only their leading frames show
  cbox(K, 1.415, 1.435, BH + 0.02, BH + 0.04, 2.1, 2.26, M.steel, 0.007); });
}

// ----------------------------------------------------------------- cockpit

function cockpit(K, M, X, { door: [d0, d1] = DOOR }) {
  const y = Y.sole, seat = 1.42, P = (...a) => pad(K, X, ...a), back = (t0, t1, s0, s1, y0, y1, way) => pad(K, X, t0, t1, s0, s1, y0, y1, X.pewter, { upright: way });
  const e = (a, b) => range(a, b, 0.3).map((s) => [Do(s) - 0.2, s]);
  // sole: aft decks over the engine rooms (non-skid) and the cockpit proper (woven covering)
  for (const sd of [-1, 1]) {
    K.prism([[1.5, 1.95], [1.5, 1.86], [1.85, 1.6], [1.93, 1.53], ...e(1.53, 3.0), [1.5, 3.0]].map(([u, s]) => [sd * u, s]), y - 0.05, y, M.nonskid, { walk: true });
  }
  K.box(-1.5, 1.5, 1.9, 3.0, y - 0.05, y, X.weaveOut, { walk: true });
  K.box(-1.9, 1.85, 3.0, BH, y - 0.05, y, X.weaveOut, { walk: true });
  K.box((d0 + d1) / 2 - 0.4, (d0 + d1) / 2 + 0.5, 4.78, 5.32, y, y + 0.012, X.pewter, { walk: true });          // door mat

  // port: L-shaped settee round the table, on a recessed plinth, with a raised daybed over the aft cabin behind it
  const base = (pts) => { K.prism(pts(0.05), y, y + 0.07, M.black); slab(K, 'ts', pts(0), y + 0.07, seat, M.gel, { bevel: 0.015 }); };
  base((d) => round([[-1.89, 2.99 + d], [-1.45 - d, 2.99 + d], [-1.45 - d, 4.68 + d], [-0.62 - d, 4.68 + d], [-0.62 - d, 5.335], [-1.89, 5.335]], 0.05));
  for (const [s0, s1] of [[3.05, 3.83], [3.84, 4.62]]) { P(-1.79, -1.45, s0, s1, seat, seat + 0.12); seam(K, X, (a, b) => [-1.4475, b, a], s0 + 0.06, s1 - 0.06, y + 0.12, seat - 0.05, [1, 0, 0]); cbox(K, -1.45, -1.437, (s0 + s1) / 2 - 0.05, (s0 + s1) / 2 + 0.05, seat - 0.1, seat - 0.075, M.black, 0.005); }
  P(-1.79, -1.22, 4.63, 5.19, seat, seat + 0.12); P(-1.21, -0.62, 4.67, 5.19, seat, seat + 0.12); seam(K, X, (a, b) => [a, b, 4.6775], -1.38, -0.68, y + 0.12, seat - 0.05, [0, 0, 1]);
  for (const [s0, s1] of [[3.07, 3.77], [3.78, 4.48], [4.49, 5.19]]) back(-1.9, -1.78, s0, s1, seat + 0.05, 1.94, 1);
  for (const [t0, t1] of [[-1.78, -1.22], [-1.21, -0.64]]) back(t0, t1, 5.19, 5.33, seat + 0.08, 1.93, 's');
  K.quad([[-1.9, seat - 0.02, 2.985], [-1.9, seat - 0.02, BH], [-1.9, 1.79, BH], [-1.9, 1.79, 2.985]], M.gel2, { face: [1, 0, 0] }); // closes off the aft cabin
  for (const [sd, u, s1] of [[-1, 1.9, BH], [1, 1.85, HELM_CUT.s0]]) {               // coaming tops
    const pts = range(3.0, s1, 0.3);
    K.band(pts.map((s) => [sd * u, 1.785, s]), pts.map((s) => [sd * Dr(s), 1.785, s]), M.gel, { face: [0, 1, 0] });
    tube(K, [[sd * (u + 0.01), 1.772, 3.0], [sd * (u + 0.01), 1.772, (3 + s1) / 2], [sd * (u + 0.01), 1.772, s1]], 0.015, M.gel, { n: 2 });
  }
  P(-2.86, -1.92, 3.1, 3.96, 1.785, 1.89); P(-2.86, -1.92, 3.975, 4.84, 1.785, 1.89);
  slab(K, 'sy', round([[4.86, 1.79], [5.12, 1.79], [5.1, 2.16], [5.0, 2.2], [4.96, 2.16]], 0.05, 3), -2.84, -1.94, X.pewter, { bevel: 0.02 });                     // raked bolster
  paint(tube(K, [[-2.83, 2.185, 5.03], [-2.4, 2.19, 5.03], [-1.95, 2.185, 5.03]], 0.0045, X.deco, { n: 2, seg: 4 }), 'grey');

  // table: white, large-radius corners, on two steel columns with clamps and round feet (gallery nos. 10, 14, 16)
  slab(K, 'ts', round(rect(-1.45, -0.6, 3.05, 4.64), 0.14, 5), y + 0.7, y + 0.742, M.counter, { bevel: 0.012 });
  for (const s of [3.45, 4.22]) { lathe(K, [-1.02, y, s], [[0.17, 0], [0.168, 0.01], [0.06, 0.022], [0.046, 0.04], [0.046, 0.38]], M.steel, 20); lathe(K, [-1.02, y + 0.36, s], [[0.046, 0], [0.056, 0.004], [0.056, 0.05], [0.038, 0.056], [0.038, 0.34]], M.steel, 16); K.rod([-0.97, y + 0.385, s], [-0.9, y + 0.385, s], 0.009, M.black, { seg: 6 }); cbox(K, -1.16, -0.88, s - 0.1, s + 0.1, y + 0.69, y + 0.702, M.steel, 0.005); }
  dinner(K, M, X, y + 0.742);
  // stools: hollow white cubes, open at the sides, with a thick cushion
  for (const s of [3.3, 3.95]) {
    slab(K, 'ty', round(rect(-0.57, -0.17, y, y + 0.37), 0.05, 4), s, s + 0.4, M.gel, { holes: [round(rect(-0.53, -0.21, y + 0.045, y + 0.325), 0.035, 3)], bevel: 0.008, steps: 1 });
    P(-0.57, -0.17, s, s + 0.4, y + 0.37, y + 0.47);
  }

  // aft: transom seat and the grill unit beside it
  base((d) => round([[-1.4 + d, 1.95], [0.73, 1.95], [0.73, 2.63 - d], [-1.4 + d, 2.63 - d]], 0.04)); K.box(-1.39, 0.72, 1.96, 2.6, seat - 0.01, seat + 0.04, M.gel);
  for (const [a, b] of [[-1.38, -0.69], [-0.68, 0.02], [0.03, 0.71]]) { P(a, b, 2.1, 2.65, seat + 0.04, seat + 0.16); back(a, b, 1.95, 2.095, seat + 0.1, 1.92, '-s'); seam(K, X, (u, v) => [u, v, 2.6325], a + 0.03, b - 0.03, y + 0.13, seat - 0.06, [0, 0, -1]); cbox(K, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, 2.632, 2.645, seat - 0.11, seat - 0.085, M.black, 0.005); }
  grill(K, M, X, y);

  // starboard: lounge seat facing aft, back to back with the lower helm seat
  const L = [[0.66, 3.66], [0.68, 3.24], [0.95, 3.14], [1.4, 3.05], [1.85, 3.0], [1.85, 3.66]];
  K.prism(L.map(([t, s]) => [Math.max(0.72, t), Math.max(s + 0.04, 3.04)]), y, y + 0.07, M.black); slab(K, 'ts', round(L, 0.05), y + 0.07, seat, M.gel, { bevel: 0.015 });
  const Lc = L.map(([t, s]) => [1.25 + (t - 1.25) * 0.965, 3.35 + (s - 3.35) * 0.965]); slab(K, 'ts', round(Lc, 0.07, 3), seat, seat + 0.12, X.pewter, { bevel: 0.03 });
  paint(tube(K, round(Lc.map(([t, s]) => [1.25 + (t - 1.25) * 0.975, 3.35 + (s - 3.35) * 0.975]), 0.07, 2).map(([t, s]) => [t, seat + 0.108, s]), 0.0042, X.deco, { n: 18, seg: 4, closed: true }), 'grey');
  back(0.68, 1.25, 3.54, 3.7, seat + 0.1, 2.0, 's'); back(1.26, 1.83, 3.54, 3.7, seat + 0.1, 2.0, 's'); back(1.72, 1.85, 3.06, 3.53, seat + 0.1, 1.92, -1);
  for (const t of [0.94, 1.5]) cbox(K, t - 0.05, t + 0.05, 3.16 - (t - 0.94) * 0.17 - 0.02, 3.18 - (t - 0.94) * 0.17, seat - 0.1, seat - 0.075, M.black, 0.005);
  decal(K, X, 'grille', [0.6635, y + 0.16, 3.6], [0.6635, y + 0.16, 3.36], [0.6635, y + 0.28, 3.36], [0.6635, y + 0.28, 3.6]);
  K.quad([[1.85, y, 3.0], [1.85, y, 3.78], [1.85, 1.785, 3.78], [1.85, 1.785, 3.0]], M.gel, { face: [-1, 0, 0] });
  coil(K, X, [2.4, 1.787, 3.4], 0.11, 'pink', 3);                          // tail of the mainsheet on the starboard coaming

  // scatter cushions, where the photographs show them
  cushion(K, X, CLOTH.blue, [-1.61, 1.765, 3.6], 0.48, 0.48, 0.16, 90, 0.3);
  cushion(K, X, CLOTH.orange, [-1.05, 1.675, 5.07], 0.42, 0.28, 0.13, 180, 0.3);
  cushion(K, X, CLOTH.orange, [-2.52, 2.085, 4.71], 0.46, 0.42, 0.15, 180, 0.35, 0.06);
  cushion(K, X, CLOTH.sand, [-2.3, 2.02, 4.5], 0.5, 0.3, 0.13, 184, 0.5);
  cushion(K, X, CLOTH.orange, [1.5, 1.725, 3.41], 0.4, 0.38, 0.14, 188, 0.3);
  cushion(K, X, CLOTH.blue, [0.34, 1.79, 2.23], 0.46, 0.46, 0.16, 0, 0.3);
}

/** The table as laid in gallery nos. 10 and 16: woven mats, plates and glasses, a bottle and a bowl. */
function dinner(K, M, X, y) {
  const set = (t, s, turn) => { // turn: which way the diner faces, as [dt, ds]
    const [a, b] = turn, w = [b, -a], q = (u, v) => [t + w[0] * u + a * v, y + 0.003, s + w[1] * u + b * v];
    decal(K, X, 'placemat', q(-0.19, -0.135), q(0.19, -0.135), q(0.19, 0.135), q(-0.19, 0.135));
    paint(lathe(K, [t, y + 0.004, s], [[0.07, 0], [0.125, 0.012], [0.128, 0.016], [0.08, 0.009], [0, 0.008]], X.deco, 20), 'plate');
    paint(lathe(K, [t, y + 0.014, s], [[0.05, 0], [0.09, 0.011], [0.092, 0.014], [0.055, 0.006], [0, 0.005]], X.deco, 18), 'white');
    for (const [u, l] of [[-0.155, 0.19], [0.155, 0.2], [0.172, 0.2]]) beam(K, q(u, -l / 2).map((v, i) => (i === 1 ? v + 0.004 : v)), q(u, l / 2).map((v, i) => (i === 1 ? v + 0.004 : v)), 0.011, 0.004, [0, 1, 0], M.steel);
    const g = q(0.13, 0.165); lathe(K, [g[0], y, g[2]], [[0.032, 0], [0.032, 0.003], [0.005, 0.007], [0.005, 0.085], [0.036, 0.12], [0.041, 0.16], [0.033, 0.2]], M.glass, 12);
  };
  for (const s of [3.42, 3.95]) { set(-1.25, s, [1, 0]); set(-0.8, s, [-1, 0]); }
  set(-1.02, 4.44, [0, -1]);
  paint(lathe(K, [-1.02, y, 3.84], [[0.037, 0], [0.038, 0.17], [0.034, 0.2], [0.015, 0.235], [0.0145, 0.3], [0, 0.3]], X.deco, 14), 'bottle'); paint(lathe(K, [-1.02, y + 0.06, 3.84], [[0.0385, 0], [0.0385, 0.08]], X.deco, 14), 'label');
  paint(lathe(K, [-1.03, y, 3.6], [[0.05, 0], [0.11, 0.045], [0.125, 0.075], [0.118, 0.075], [0.1, 0.045], [0, 0.02]], X.deco, 18), 'bowl');
  for (const [t, s, c] of [[-1.07, 3.6, 'citrus'], [-1.0, 3.63, 'citrus'], [-1.01, 3.56, 'apple'], [-1.05, 3.65, 'apple']]) paint(K.add(new THREE.SphereGeometry(0.038, 9, 7).translate(t, y + 0.07, -s), X.deco), c);
}

/** Grill and sink unit on the transom (grill-and-sink photo): hinged lid, sink with tap, grill, latched door. */
function grill(K, M, X, y) {
  const o = [[0.75, 1.95], [1.66, 1.95], [1.66, 2.36], [1.4, 2.65], [0.75, 2.65]], c = [0.98, 2.22];
  slab(K, 'ts', round(o, 0.06, 4), y, 1.86, M.gel, { bevel: 0.012 });
  const sink = Array.from({ length: 16 }, (_, k) => [c[0] + 0.15 * Math.cos((k * Math.PI) / 8), c[1] + 0.15 * Math.sin((k * Math.PI) / 8)]);
  slab(K, 'ts', round([[0.735, 1.94], [1.68, 1.94], [1.68, 2.37], [1.41, 2.67], [0.735, 2.67]], 0.07, 4), 1.86, 1.89, M.counter, { holes: [sink], bevel: 0.01 });
  lathe(K, [c[0], 1.775, c[1]], [[0, 0], [0.12, 0.002], [0.145, 0.03], [0.15, 0.113], [0.163, 0.117], [0.163, 0.113]], M.steel, 20); lathe(K, [c[0], 1.778, c[1]], [[0.03, 0], [0.028, 0.004], [0, 0.002]], M.black, 10);
  tube(K, [[0.83, 1.89, 2.08], [0.83, 2.06, 2.08], [0.86, 2.1, 2.11], [0.91, 2.1, 2.15], [0.93, 2.06, 2.17]], 0.011, M.steel, { n: 12, seg: 8 }); lathe(K, [0.83, 1.89, 2.08], [[0.026, 0], [0.024, 0.03], [0.013, 0.035]], M.steel, 12); K.rod([0.83, 1.94, 2.08], [0.79, 1.965, 2.06], 0.006, M.steel, { seg: 6 });
  // grill: black box with a ribbed plate and a steel handle
  cbox(K, 1.2, 1.6, 1.99, 2.31, 1.888, 1.94, M.black, 0.012); for (let k = 0; k < 9; k++) K.rod([1.23 + k * 0.0425, 1.944, 2.01], [1.23 + k * 0.0425, 1.944, 2.29], 0.007, M.steel, { seg: 5 });
  tube(K, [[1.3, 1.915, 2.31], [1.3, 1.915, 2.35], [1.5, 1.915, 2.35], [1.5, 1.915, 2.31]], 0.008, M.steel, { n: 8 }); for (const t of [1.24, 1.56]) lathe(K, [t, 1.915, 2.31], [[0.016, 0], [0.014, 0.016], [0, 0.017]], M.steel, 10, [0, 0, 1]);
  // lid standing open against the transom
  slab(K, 'ty', round(rect(0.76, 1.64, 1.9, 2.24), 0.05, 4), 1.925, 1.95, M.gel, { bevel: 0.01 });
  // door with latch and hinges
  seam(K, X, (a, b) => [a, b, 2.6525], 0.82, 1.34, y + 0.12, y + 0.74, [0, 0, -1], 0.006); cbox(K, 1.24, 1.3, 2.65, 2.664, y + 0.42, y + 0.5, M.steel, 0.005); for (const h of [0.2, 0.62]) cbox(K, 0.815, 0.85, 2.65, 2.66, y + h, y + h + 0.06, M.steel, 0.004);
}

// ---------------------------------------------------------------- foredeck

function foredeck(K, M, X) {
  const edge = [...range(BH, 11.35, 0.4), 11.52, 11.6, 11.65].map((s) => [s > 11.6 ? 2.1 : Dr(s), s]);
  const foot = [[2.87, BH], ...GLASS_FOOT.slice(0, 4)].map(([t, s]) => [Math.min(t, Dr(s) - 0.02), s]);
  const [h0, h1, h2, h3] = CABIN_HATCH;
  const hole = (sd) => [[sd * h0, h2], [sd * h1, h2], [sd * h1, h3], [sd * h0, h3]];
  K.prism([...edge, ...edge.slice().reverse().map(([t, s]) => [-t, s]), ...foot.map(([t, s]) => [-t, s]), ...foot.slice().reverse()],
    Y.fore - 0.03, Y.fore, M.nonskid, { walk: true, holes: [hole(1), hole(-1)] });
  const y = Y.fore;
  // soft edge where the raised deck drops to the side decks
  for (const sd of [-1, 1]) tube(K, edge.filter(([, s]) => s < 11.56).map(([t, s]) => [sd * (t - 0.022), y - 0.026, s]), 0.0285, M.gel, { n: 30, seg: 8 });
  tube(K, [[-2.08, y - 0.026, 11.63], [0, y - 0.026, 11.63], [2.08, y - 0.026, 11.63]], 0.0285, M.gel, { n: 2, seg: 8 });

  for (const sd of [-1, 1]) {
    K.window(() => hatch(K, M, Math.min(sd * h0, sd * h1), Math.max(sd * h0, sd * h1), h2, h3, y, { walk: true, open: true }));    // over the berths: you look up through these
    hatch(K, M, Math.min(sd * 2.5, sd * 3.04), Math.max(sd * 2.5, sd * 3.04), 12.0, 12.56, sheer(12.3));            // bow lockers
    const flush = (u0, u1, s0, s1, h) => { slab(K, 'ts', round(rect(Math.min(sd * u0, sd * u1), Math.max(sd * u0, sd * u1), s0, s1), 0.05), h - 0.005, h + 0.016, M.black, { bevel: 0.005, steps: 1 }); slab(K, 'ts', round(rect(Math.min(sd * u0, sd * u1) + 0.025, Math.max(sd * u0, sd * u1) - 0.025, s0 + 0.025, s1 - 0.025), 0.035), h, h + 0.019, M.darkGlass); };
    flush(2.24, 2.54, 8.75, 9.05, y); flush(3.27, 3.57, 6.4, 6.7, sheer(6.5)); flush(3.2, 3.5, 4.1, 4.4, sheer(4.2));
    for (const s of [5.35, 9.45, 13.2]) cleat(K, M, [sd * (Do(s) - 0.12), sheer(s), s], 0.34);
    // moulded locker lids beside the trampoline, with latches (aerial of Twin Fin)
    const l = round([[0.62, 10.9], [1.95, 10.9], [1.95, 11.45], [0.62, 11.45]], 0.1, 4), ring = [...l, l[0]];
    for (let i = 0; i + 1 < ring.length; i++) { const [a, b] = [ring[i], ring[i + 1]], k = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / k) * 0.004, (-(b[0] - a[0]) / k) * 0.004], p = (c, f) => [sd * (c[0] + n[0] * f), y + 0.0015, c[1] + n[1] * f]; paint(K.quad([p(a, 1), p(b, 1), p(b, -1), p(a, -1)], X.deco, { face: [0, 1, 0] }), 'grey'); }
    for (const u of [0.95, 1.62]) lathe(K, [sd * u, y, 11.0], [[0.028, 0], [0.026, 0.005], [0.016, 0.006], [0, 0.003]], M.steel, 12);
    // a pair of grab hoops beside the shrouds (side-deck photo)
    for (const s of [6.35, 8.35]) tube(K, [[sd * 2.99, sheer(s), s - 0.2], [sd * 2.99, sheer(s) + 0.34, s - 0.19], [sd * 2.99, sheer(s) + 0.42, s - 0.12], [sd * 2.99, sheer(s) + 0.42, s + 0.12], [sd * 2.99, sheer(s) + 0.34, s + 0.19], [sd * 2.99, sheer(s), s + 0.2]], 0.014, M.black, { n: 18, seg: 8 });
  }
  for (const s of [10.24, 11.22]) if (s < 11) hatch(K, M, -0.25, 0.25, s - 0.25, s + 0.25, y);                       // deck lockers between the cabins
  hatch(K, M, -0.25, 0.25, 10.92, 11.42, y);

  // curved track of the self-tacking jib, its ends well forward of the middle (aerial), with the car on it
  const at = (t) => [t, y + 0.034, 9.64 + 0.07 * t * t], track = Array.from({ length: 17 }, (_, k) => at(-2.0 + (4.0 * k) / 16));
  strip(K, track, 0.03, 0.026, [0, 1, 0], M.black); for (let k = 0; k <= 16; k += 2) K.rod([track[k][0], y, track[k][2]], track[k], 0.016, M.black, { seg: 6 });
  for (const t of [-1.99, 1.99]) cbox(K, t - 0.03, t + 0.03, at(t)[2] - 0.03, at(t)[2] + 0.03, y + 0.01, y + 0.065, M.black, 0.01);
  K.as('car_self', () => { cbox(K, -0.06, 0.06, 9.605, 9.675, y + 0.03, y + 0.07, M.black, 0.012); block(K, M, [0, y + 0.11, 9.64], 0.04, [0, 0, 1]); }, { at: [0, y + 0.11, 9.64] });
  // jib sheet and furling line led aft along the starboard side deck through fairleads
  for (const [d, c] of [[0.0, 'blue'], [0.028, 'red'], [0.056, 'lime']]) line(K, X, [[2.78 + d, sheer(9) + 0.028, 9.2], [2.93 + d, sheer(7.5) + 0.028, 7.2], [3.03 + d, sheer(5.6) + 0.028, 5.5], [3.03 + d, sheer(4) + 0.028, 3.9]], c, 0.005, 4);
  for (const s of [9.1, 7.2, 5.5, 4.0]) cbox(K, (s > 8 ? 2.77 : s > 6 ? 2.92 : 3.02) - 0.005, (s > 8 ? 2.77 : s > 6 ? 2.92 : 3.02) + 0.085, s - 0.015, s + 0.015, sheer(s), sheer(s) + 0.045, M.black, 0.008);
}
