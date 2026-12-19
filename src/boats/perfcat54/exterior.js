// Superstructure: glazing, coachroof with its solar film and openings, and the doors between cockpit and saloon.

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import {
  Y, SIDE, FRONT, sheer, roofY, roofW, roofEdge, ceilS, SKYLIGHTS,
} from './lines.js';
import { range, uniq, mirror } from './util.js';
import { tint, decal, rectOn, slab, stub, tube, soft, downlight, speaker } from './bits.js';
import { TRAVELLER } from './rig.js';

export const DOORS_S = 2.83;             // sliding doors between cockpit and saloon

// Starboard half of the glazing, aft to centreline: foot (at the sill) and head.
const FOOT = [[SIDE, 3.05], [SIDE, 5.4], [SIDE, 7.02], [SIDE, FRONT.s0], [FRONT.t1, FRONT.s1], [0, FRONT.s1]];
const HEAD = [[2.68, 3.05], [2.68, 5.4], [2.68, 7.02], [2.68, FRONT.s0 - 0.01], [FRONT.t1 - 0.02, FRONT.s1 - 0.03], [0, FRONT.s1 - 0.03]];

const inSky = (s, t) => SKYLIGHTS.some(([a, b, c, d]) => t > a && t < b && s > c && s < d);

/** `V` describes the version: see assemble.js. */
export function buildExterior(K, M, W, V) {
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(s) : y, s]);

  // ---------------------------------------------------------------- glazing
  {
    const out = { face: [0, 0, -1] };                 // the middle of these ribbons faces forward
    const foot = mirror(FOOT.slice().reverse()), head = mirror(HEAD.slice().reverse()); // round the front
    K.band(rail(foot, (s) => sheer(s) - 0.04), rail(foot, Y.sill), M.gel2, out);
    // glass in separate panes: the pane to starboard of the mast is open (way out to the foredeck)
    const pane = (a, b, mat) => K.window(() => K.quad([[...put(a, 0)], [...put(b, 0)], [...put(b, 1)], [...put(a, 1)]], mat));
    const put = ([i, sd], top) => { const [t, s] = (top ? HEAD : FOOT)[i]; return [sd * t, top ? Y.head : Y.sill, s]; };
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 4; i++) pane([i, sd], [i + 1, sd], M.glass);
      if (sd < 0) pane([4, sd], [5, sd], M.glass); else K.shut(() => pane([4, sd], [5, sd], Kit.blind));
      [0.07, 0.035, 0.05, 0.075, 0.06].forEach((r, i) => K.rod(put([i, sd], 0), put([i, sd], 1), r, W.trim, { seg: 8 }));
      for (const top of [0, 1]) K.pipe(range(0, 5, 1).map((i) => put([i, sd], top)), 0.022, W.trim);
    }
    K.rod(put([5, 1], 0), put([5, 1], 1), 0.05, W.trim);
    // raked corner posts by the cockpit
    for (const sd of [-1, 1]) {
      K.box(sd * 2.56, sd * 2.76, 2.8, 2.86, Y.sole, 1.95, W.trim); K.box(sd * 2.56, sd * 2.76, 2.8, 3.08, 1.94, 3.2, W.trim);
    }
  }

  // ------------------------------------------------------------------- roof
  {
    const ss = uniq([1.35, 1.6, 1.9, 2.2, 2.8, 3.6, 4.3, 4.9, 5.6, 6.3, 7.0, 7.4, 8.1, 8.15, 8.2, 9.0, 9.17]);
    const cols = (s, k) => {
      const w = k(s), c = [0, 0.08, 0.75, 0.95, 1.2, 2.0, w - 0.26, w].map((x) => Math.min(x, w));
      c[6] = Math.max(c[5], Math.min(c[6], w));
      return [...c.slice(1).reverse().map((x) => -x), ...c];
    };
    const top = (s, t) => {
      const w = roofW(s), e = w - Math.abs(t);
      if (e < 1e-6) return roofEdge(s);
      return roofY(s) - 0.05 * (Math.abs(t) / w) ** 2 - (e < 0.27 && Math.abs(t) > 2 ? 0.03 : 0);
    };
    const C = ss.map((s) => cols(s, roofW));
    const P = ss.map((s, i) => C[i].map((t) => new THREE.Vector3(t, top(s, t), -s)));
    const open = (i, j) => {
      const s = (ss[i] + ss[i + 1]) / 2, t = (C[i][j] + C[i][j + 1]) / 2;
      return inSky(s, t);
    };
    K.grid(P, M.gel, { only: (i, j) => !open(i, j), face: [0, 1, 0] });
    // eaves, from the roof edge in to the head of the glazing
    for (const sd of [-1, 1]) {
      const es = ss.filter((s) => s >= 2.8 && s <= 8.1);
      K.band(es.map((s) => [sd * roofW(s), roofEdge(s), s]), es.map((s) => [sd * 2.66, Y.head, s]), M.gel, { face: [0, -1, 0] });
      K.quad([[sd * roofW(8.1), roofEdge(8.1), 8.1], [sd * 1.27, roofEdge(9.17), 9.17], [sd * 1.12, Y.head, 9.02], [sd * 2.66, Y.head, 8.02]], M.gel, { face: [0, -1, 0] });
    }
    K.quad([[-1.27, roofEdge(9.17), 9.17], [1.27, roofEdge(9.17), 9.17], [1.12, Y.head, 9.02], [-1.12, Y.head, 9.02]], M.gel, { face: [0, -1, 0] });
    { const q = C[C.length - 1]; K.band(q.map((t) => [t, Math.min(roofEdge(9.17), top(9.17, t)), 9.17]), q.map((t) => [t, top(9.17, t), 9.17]), M.gel, { face: [0, 0, -1] }); }
    // overhang over the cockpit: flat soffit with dark glass panels, and the after edge
    const os = [1.35, 1.6, 1.9, 2.2, 2.8, 2.86], soff = (s) => Math.min(3.2, roofEdge(s) + 0.02);
    K.band(os.map((s) => [-roofW(s), soff(s), s]), os.map((s) => [roofW(s), soff(s), s]), M.gel, { face: [0, -1, 0] });
    K.band(C[0].map((t) => [t, Math.min(roofEdge(1.35), top(1.35, t)), 1.35]), C[0].map((t) => [t, top(1.35, t), 1.35]), M.gel, { face: [0, 0, 1] });
    for (const t of [-1.62, -0.54, 0.54, 1.62]) {
      K.quad([[t - 0.44, 3.185, 1.5], [t + 0.44, 3.185, 1.5], [t + 0.4, 3.185, 2.0], [t - 0.4, 3.185, 2.0]], M.darkGlass, { face: [0, -1, 0] });
    }

    // skylights: glass, frames and the reveals down to the ceiling
    SKYLIGHTS.forEach(([a, b, c, d], k) => {
      const yt = (s) => roofY(s) - 0.012, isOpen = k === SKYLIGHTS.length - 1;
      const lid = (mat) => K.quad([[a, yt(c), c], [b, yt(c), c], [b, yt(d), d], [a, yt(d), d]], mat); if (!isOpen) K.window(() => lid(M.glass)); else K.shut(() => lid(Kit.blind));
      const q = (p, r, face) => K.quad([[p[0], ceilS(p[1]), p[1]], [r[0], ceilS(r[1]), r[1]], [r[0], roofY(r[1]), r[1]], [p[0], roofY(p[1]), p[1]]], W.lining, { face });
      q([a, c], [a, d], [1, 0, 0]); q([b, c], [b, d], [-1, 0, 0]); q([a, c], [b, c], [0, 0, -1]); q([a, d], [b, d], [0, 0, 1]);
      K.pipe([[a, yt(c), c], [b, yt(c), c], [b, yt(d), d], [a, yt(d), d], [a, yt(c), c]], 0.018, W.trim);
      // white frame at the ceiling, with a lit edge inside it; a bar with two catches across the closed ones
      const yc = (s) => ceilS(s) - 0.008, strip = (t0, t1, s0, s1) => { K.quad([[t0, yc(s0), s0], [t1, yc(s0), s0], [t1, yc(s1), s1], [t0, yc(s1), s1]], W.gloss, { face: [0, -1, 0] }); };
      strip(a - 0.045, a + 0.02, c - 0.045, d + 0.045); strip(b - 0.02, b + 0.045, c - 0.045, d + 0.045); strip(a, b, c - 0.045, c + 0.02); strip(a, b, d - 0.02, d + 0.045);
      const sm = k ? d - 0.1 : (c + d) / 2, ym = roofY(sm) - 0.05;
      if (!isOpen) { K.box(a, b, sm - 0.02, sm + 0.02, ym, ym + 0.025, W.gloss); for (const t of [a + (b - a) * 0.25, a + (b - a) * 0.75]) K.box(t - 0.035, t + 0.035, sm - 0.016, sm + 0.016, ym - 0.022, ym, M.black); }
      if (!k) for (const t of [a + 0.012, b - 0.012]) K.box(t - 0.005, t + 0.005, c + 0.03, d - 0.03, ceilS(c) + 0.012, ceilS(c) + 0.022, M.lamp);
    });
    // the open panel, slid aft on its two rails
    K.ajar(() => { K.box(0.08, 0.95, 7.38, 8.18, roofY(7.4) + 0.012, roofY(7.4) + 0.042, M.darkGlass); K.pipe([[0.08, roofY(7.4) + 0.028, 7.38], [0.95, roofY(7.4) + 0.028, 7.38], [0.95, roofY(7.4) + 0.028, 8.18], [0.08, roofY(7.4) + 0.028, 8.18], [0.08, roofY(7.4) + 0.028, 7.38]], 0.018, W.trim, { seg: 6 }); });
    for (const t of [0.05, 0.98]) K.rod([t, roofY(7.35) + 0.008, 7.35], [t, roofY(9.0) + 0.008, 9.02], 0.013, W.trim, { seg: 6 });

    // ---- solar film over nearly the whole roof, with white margins between the panels
    const brk = (w) => [0, 0.08, 0.75, 0.95, 1.2, 2.0, w - 0.26, w];
    const skin = (s, t) => { // height of the roof's own facets, so the film lies flat on them
      const w = roofW(s), x = Math.abs(t), c = brk(w), i = Math.max(0, Math.min(c.length - 2, c.findIndex((q) => q >= x - 1e-9) - 1)), f = (x - c[i]) / (c[i + 1] - c[i]);
      return top(s, c[i]) * (1 - f) + top(s, c[i + 1]) * f;
    };
    const film = (a, b, c, d) => { // a, b: inner and outer edge, as numbers or functions of s
      const A = typeof a === 'function' ? a : () => a, B = typeof b === 'function' ? b : () => b, q = uniq([c, ...ss.filter((s) => s > c + 0.02 && s < d - 0.02), d]);
      for (const sd of [-1, 1]) K.grid(q.map((s) => {
        const u0 = A(s), u1 = B(s), cs = [u0, ...[0.08, 0.75, 0.95, 1.2, 2.0].filter((x) => x > A(c) + 0.02 && x < B(c) - 0.02), u1];
        return cs.map((t) => new THREE.Vector3(sd * t, skin(s, t) + 0.006, -s));
      }), W.film, { face: [0, 1, 0] });
    };
    const rim = (s) => roofW(s) - 0.31;
    film(0.03, 1.14, 1.45, 2.8); film(1.2, rim, 1.45, 2.8);
    film(0.03, 0.85, 3.14, 4.74); film(0.91, 1.85, 3.14, 5.12); film(1.91, rim, 3.14, 4.66);
    film(0.91, 1.85, 5.18, 7.22); film(1.91, rim, 4.72, 7.22);
    for (const sd of [-1, 1]) for (const s of [3.3, 5.0, 5.35, 7.05]) K.box(sd * 1.86, sd * 1.9, s - 0.05, s + 0.05, skin(s, 1.88), skin(s, 1.88) + 0.016, M.black); // cable glands

    // ---- mainsheet track on its beam, grab rails, rounded rim of the roof
    soft(K, -1.42, 1.42, TRAVELLER - 0.085, TRAVELLER + 0.085, skin(2.96, 1.4) - 0.02, roofY(2.96) + 0.045, M.gel, 0.03);
    K.box(-1.34, 1.34, TRAVELLER - 0.02, TRAVELLER + 0.02, roofY(2.96) + 0.044, roofY(2.96) + 0.066, M.black);
    for (const t of [-1.36, 1.36]) soft(K, t - 0.05, t + 0.05, TRAVELLER - 0.045, TRAVELLER + 0.045, roofY(2.96) + 0.05, roofY(2.96) + 0.1, M.black, 0.012);
    K.as('car_main', () => { for (const t of [-0.5, 0.5]) soft(K, t - 0.05, t + 0.05, TRAVELLER - 0.045, TRAVELLER + 0.045, roofY(2.96) + 0.05, roofY(2.96) + 0.1, M.black, 0.012); });
    for (const sd of [-1, 1]) {
      const g = range(3.5, 7.1, 0.9), y = (s) => skin(s, roofW(s) - 0.28) + 0.085;
      K.pipe(g.map((s) => [sd * (roofW(s) - 0.28), y(s), s]), 0.015, M.black, { seg: 8 });
      for (const s of g) K.rod([sd * (roofW(s) - 0.28), y(s) - 0.09, s], [sd * (roofW(s) - 0.28), y(s), s], 0.015, M.black, { seg: 8, r2: 0.012 });
    }
    const rimPts = [...[1.4, 1.62, 1.9, 2.4, 2.8, 4.3, 5.6, 6.6, 7.4, 8.02].map((s) => [roofW(s) - 0.012, roofEdge(s) - 0.012, s]), [2.2, roofEdge(8.6) - 0.012, 8.5], [1.27, roofEdge(9.17) - 0.012, 9.15]];
    tube(K, M.gel, [...rimPts.slice().reverse().map(([t, y, s]) => [-t, y, s]), ...[-2.2, -1, 0, 1, 2.2].map((t) => [t, roofEdge(1.35) - 0.006, 1.372]), ...rimPts], 0.032, { n: 76, seg: 6 });

    // ---- under the overhang: framed dark panels, round lamps, loudspeakers, floodlights on the after edge
    for (const t of [-1.62, -0.54, 0.54, 1.62]) tint(K.prism([[t - 0.47, 1.48], [t + 0.47, 1.48], [t + 0.5, 1.54], [t + 0.43, 1.99], [t + 0.37, 2.04], [t - 0.37, 2.04], [t - 0.43, 1.99], [t - 0.5, 1.54]], 3.163, 3.2, W.print, { holes: [[[t - 0.43, 1.53], [t - 0.37, 1.98], [t + 0.37, 1.98], [t + 0.43, 1.53]]] }), 'grey');
    for (const t of [-2.2, -1.1, 0, 1.1, 2.2]) downlight(K, M, t, 3.199, 2.36, 0.045);
    for (const t of [-1.65, 1.65]) speaker(K, W, [t, 3.199, 2.36], 'down', 0.095);
    for (const t of [-1.35, 1.35]) { slab(K, M.black, [t, roofEdge(1.35) + 0.08, 1.35], 'aft', 0.17, 0.065, 0.035); tint(slab(K, W.print, [t, roofEdge(1.35) + 0.08, 1.315], 'aft', 0.145, 0.045, 0.002), 'lens'); }
  }

  // ------------------------------------------- doors between cockpit and saloon
  {
    const s = DOORS_S, y0 = Y.sole, y1 = 3.02, e = V.doors.frames;
    e.forEach((t) => K.box(t - 0.03, t + 0.03, s - 0.03, s + 0.03, y0, y1, W.trim));
    for (let i = 0; i < 6; i++) {
      if (i === V.doors.open) { K.shut(() => K.leaves(s, e[i], e[i + 1], y0 + 0.006, y1, 1, W.trim), [(e[i] + e[i + 1]) / 2, y0, s]); continue; }                                              // open leaf
      K.window(() => K.quad([[e[i], y0, s], [e[i + 1], y0, s], [e[i + 1], y1, s], [e[i], y1, s]], M.glass));
      K.box(e[i], e[i + 1], s - 0.02, s + 0.02, y0 + 0.72, y0 + 0.77, W.trim);
    }
    K.box(-2.56, 2.56, s - 0.05, s + 0.05, y1, 3.2, W.trim);
    K.box(-2.56, 2.56, s - 0.04, s + 0.03, y0 - 0.02, y0 + 0.006, W.trim);
    for (let i = 0; i < 6; i++) if (i !== V.doors.open) { K.box(e[i], e[i + 1], s - 0.022, s + 0.022, y0 + 0.006, y0 + 0.075, W.trim); K.box(e[i], e[i + 1], s - 0.022, s + 0.022, y1 - 0.06, y1, W.trim); }
    for (const d of [-0.035, 0, 0.035]) K.box(-2.5, 2.5, s + d - 0.003, s + d + 0.003, y0 + 0.006, y0 + 0.011, M.alu);                   // floor tracks
    for (const [k, side] of [[-1, 'aft'], [1, 'fwd']]) {                                                                          // pull handle and lock on the leaf beside the opening
      const t = e[V.doors.open + 1] + 0.012, z = s + k * 0.032; slab(K, M.black, [t, y0 + 1.02, z], side, 0.034, 0.2, 0.01); stub(K, M.steel, [t, y0 + 0.97, z + k * 0.01], side, 0.011, 0.006, { seg: 10 });
      K.rod([t, y0 + 1.18, z + k * 0.045], [t, y0 + 1.62, z + k * 0.045], 0.011, M.steel, { seg: 10 }); for (const y of [1.22, 1.58]) K.rod([t, y0 + y, z], [t, y0 + y, z + k * 0.045], 0.008, M.steel, { seg: 8 });
    }
    // slotted drain ahead of the doors
    for (let i = 0; i < 14; i++) { const t = -2.5 + (i + 0.5) * 5 / 14; decal(K, W, 'grate', rectOn([t, y0 + 0.0042, 2.61], 'up', 5 / 14, 0.18)); }
    for (const z of [2.515, 2.705]) K.box(-2.51, 2.51, z - 0.006, z + 0.006, y0 - 0.01, y0 + 0.007, M.gel);
    K.quad([[-2.66, 3.19, s + 0.04], [2.66, 3.19, s + 0.04], [2.66, 3.37, s + 0.04], [-2.66, 3.37, s + 0.04]], W.lining, { face: [0, 0, -1] });
  }
}
