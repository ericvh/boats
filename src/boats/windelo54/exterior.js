// Superstructure: glazing, coachroof and its openings, saloon doors, and the rig.

import * as THREE from 'three';
import {
  Y, SIDE, FRONT, sheer, roofY, roofW, roofEdge, ceilS, inW, SKYLIGHTS,
} from './lines.js';
import { range, uniq, mirror } from './util.js';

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
    const pane = (a, b, mat) => K.quad([[...put(a, 0)], [...put(b, 0)], [...put(b, 1)], [...put(a, 1)]], mat);
    const put = ([i, sd], top) => { const [t, s] = (top ? HEAD : FOOT)[i]; return [sd * t, top ? Y.head : Y.sill, s]; };
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 4; i++) pane([i, sd], [i + 1, sd], M.glass);
      if (sd < 0) pane([4, sd], [5, sd], M.glass);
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
    for (const [a, b] of [[-1.27, 1.27]]) K.quad([[a, roofEdge(9.17), 9.17], [b, roofEdge(9.17), 9.17], [b, roofY(9.17) - 0.05, 9.17], [a, roofY(9.17) - 0.05, 9.17]], M.gel, { face: [0, 0, -1] });
    // overhang over the cockpit: flat soffit with dark glass panels, and the after edge
    const os = [1.35, 1.6, 1.9, 2.2, 2.8, 2.86], soff = (s) => Math.min(3.2, roofEdge(s) + 0.02);
    K.band(os.map((s) => [-roofW(s), soff(s), s]), os.map((s) => [roofW(s), soff(s), s]), M.gel, { face: [0, -1, 0] });
    K.quad([[-2.35, roofEdge(1.35), 1.35], [2.35, roofEdge(1.35), 1.35], [2.35, roofY(1.35) - 0.05, 1.35], [-2.35, roofY(1.35) - 0.05, 1.35]], M.gel, { face: [0, 0, 1] });
    for (const t of [-1.62, -0.54, 0.54, 1.62]) {
      K.quad([[t - 0.48, 3.17, 1.5], [t + 0.48, 3.17, 1.5], [t + 0.48, 3.17, 2.0], [t - 0.48, 3.17, 2.0]], M.darkGlass, { face: [0, -1, 0] });
    }
    for (const t of [-1.6, 0, 1.6]) K.box(t - 0.06, t + 0.06, 2.3, 2.42, 3.185, 3.196, M.lamp);

    // skylights: glass, frames and the reveals down to the ceiling
    SKYLIGHTS.forEach(([a, b, c, d], k) => {
      const yt = (s) => roofY(s) - 0.012, isOpen = k === SKYLIGHTS.length - 1;
      if (!isOpen) K.quad([[a, yt(c), c], [b, yt(c), c], [b, yt(d), d], [a, yt(d), d]], M.glass);
      const q = (p, r, face) => K.quad([[p[0], ceilS(p[1]), p[1]], [r[0], ceilS(r[1]), r[1]], [r[0], roofY(r[1]), r[1]], [p[0], roofY(p[1]), p[1]]], W.lining, { face });
      q([a, c], [a, d], [1, 0, 0]); q([b, c], [b, d], [-1, 0, 0]); q([a, c], [b, c], [0, 0, -1]); q([a, d], [b, d], [0, 0, 1]);
      K.pipe([[a, yt(c), c], [b, yt(c), c], [b, yt(d), d], [a, yt(d), d], [a, yt(c), c]], 0.018, W.trim);
    });
    // the open panel, slid aft on its track
    K.box(0.08, 0.95, 7.38, 8.18, roofY(7.4) - 0.0, roofY(7.4) + 0.03, M.darkGlass);

    // solar panels
    const sol = (a, b, c, d) => K.quad([[a, roofY(c) + 0.012, c], [b, roofY(c) + 0.012, c], [b, roofY(d) + 0.012, d], [a, roofY(d) + 0.012, d]], M.solar, { face: [0, 1, 0] });
    for (const sd of [-1, 1]) { sol(sd * 0.95, sd * 2.45, 3.6, 4.95); sol(sd * 0.95, sd * 2.45, 5.0, 7.0); }
    sol(-2.2, 2.2, 1.6, 2.2); sol(-2.4, 2.4, 2.25, 3.55);
  }

  // ------------------------------------------- doors between cockpit and saloon
  {
    const s = DOORS_S, y0 = Y.sole, y1 = 3.02, e = V.doors.frames;
    e.forEach((t) => K.box(t - 0.03, t + 0.03, s - 0.03, s + 0.03, y0, y1, W.trim));
    for (let i = 0; i < 6; i++) {
      if (i === V.doors.open) continue;                                              // open leaf
      K.quad([[e[i], y0, s], [e[i + 1], y0, s], [e[i + 1], y1, s], [e[i], y1, s]], M.glass);
      K.box(e[i], e[i + 1], s - 0.02, s + 0.02, y0 + 0.72, y0 + 0.77, W.trim);
    }
    K.box(-2.56, 2.56, s - 0.05, s + 0.05, y1, 3.2, W.trim);
    K.box(-2.56, 2.56, s - 0.04, s + 0.03, y0 - 0.02, y0 + 0.006, W.trim);
    K.quad([[-2.66, 3.19, s + 0.04], [2.66, 3.19, s + 0.04], [2.66, 3.37, s + 0.04], [-2.66, 3.37, s + 0.04]], W.lining, { face: [0, 0, -1] });
  }

  // --------------------------------------------------------------------- rig
  {
    const foot = [0, sheer(9.3) + 0.07, 9.32], head = [0, 23.9, 8.62];
    const at = (h) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, foot[2] + (head[2] - foot[2]) * f]; };
    K.rod(foot, head, 0.14, M.gel, { seg: 18, r2: 0.1 });
    K.box(-0.2, 0.2, 9.1, 9.54, foot[1], foot[1] + 0.04, M.alu);
    K.as('boom', () => {
      K.rod([0, 3.82, 9.14], [0, 4.42, 1.65], 0.12, M.gel, { seg: 14 });        // boom
    });
    K.as('mainStow', () => {
      K.rod([0, 4.2, 8.95], [0, 4.74, 2.1], 0.22, W.canvas, { seg: 14 });      // mainsail in its bag
    });
    for (const sd of [-1, 1]) {
      const chain = [sd * 3.9, sheer(6.6) + 0.05, 6.6], root = at(13.1), tip = [sd * 1.45, 13.1, root[2] - 0.75];
      K.box(sd * 3.84, sd * 3.96, 6.5, 6.7, sheer(6.6) - 0.02, sheer(6.6) + 0.1, M.steel);
      K.rod(root, tip, 0.04, M.gel);
      K.pipe([chain, tip, at(21.9)], 0.006, M.steel);                        // cap shroud
      K.rod([sd * 3.9, sheer(7.2) + 0.05, 7.2], at(12.9), 0.006, M.steel);   // lower shroud
      K.as('mainStow', () => {
        for (const [y, s] of [[4.9, 2.7], [4.7, 5.6]]) K.rod([sd * 0.22, y, s], at(12.8), 0.004, M.rope); // lazy jacks
      });
    }
    const tack = [0, 2.25, 15.1], hound = at(21.9);
    K.rod(tack, hound, 0.006, M.steel);
    const along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
    K.as('jibStow', () => {
      K.rod(along(0.045), along(0.93), 0.07, M.sail, { seg: 12 });             // solent rolled on the forestay
    });
    K.rod(along(0.03), along(0.045), 0.1, M.black, { seg: 12 });
    K.as('mainStow', () => {
      for (const sd of [-1, 1]) K.rod([0, 4.28, 2.9], [sd * 0.5, roofY(2.9) + 0.02, 2.9], 0.008, M.rope); // mainsheet to the roof
    });
  }

  // -------------------------------------------------------------- deck hatches
  for (const sd of [-1, 1]) {
    for (const [t, s, w] of [[3.3, 4.1, 0.5], [3.35, 5.6, 0.34], [3.3, 9.9, 0.5], [2.95, 11.95, 0.5], [2.85, 13.3, 0.6]]) {
      K.box(sd * (t - w / 2), sd * (t + w / 2), s - w / 2, s + w / 2, sheer(s) - 0.02, sheer(s) + 0.025, M.darkGlass);
    }
  }
}
