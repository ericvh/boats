// Hulls, side decks, raised foredeck edge, bridgedeck, transom platforms,
// trampolines, daggerboards and guard rails.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { C, Y, Do, Di, Si, A, Dr, wl, yk, sheer, ridge, stepY, flare, uOut, tOut, tLin, tIn } from './lines.js';
import { cbox, beam, lathe, tube, round, rect, slab, paint, cleat, line, winch, hatch, seam } from './parts.js';
import { fin, RUDDER } from '../cruisingcat50/util.js';

const KI = 8;             // rows on the inboard side above the waterline
const NB = 4;             // rows per side below the waterline
export const WIN_Y = [1.15, 1.5];
const BAND = [3.5, 12.1]; // the dark window band along the topsides (side profile)
/** Where the band is real glazing, from the opening ports on the plan and the interior photos. */
export const WINDOWS = {
  [-1]: [[3.7, 5.1], [6.0, 6.45], [8.55, 9.0], [9.95, 11.35]],
  [1]: [[3.75, 4.2], [5.5, 6.55], [7.85, 8.35], [9.95, 11.35]],
};

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
const within = (list, a, b) => list.some(([w0, w1]) => a >= w0 - 1e-6 && b <= w1 + 1e-6);

const outLevels = (sh) => (sh > 1.7
  ? [0.06, 0.2, 0.65, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + sh) / 2, sh]
  : [0.06, 0.2, ...[0.26, 0.52, 0.72, 0.86, 1].map((f) => 0.2 + f * (sh - 0.2))]);

const scoopTop = (s) => (s < 1.18 ? 0.35 : s < 1.25 ? lerp(0.35, 0.62, (s - 1.18) / 0.07) : s < 1.5 ? 0.64 : lerp(0.64, 0.88, smooth(1.5, 1.58, s)));

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top): [t, y]. */
function inboard(s, f) {
  const b = C - wl(s);
  let t = lerp(b, A(s), flare(f)), y = Y.under * f;
  const bow = smooth(11.45, 11.65, s), stern = 1 - smooth(1.6, 1.78, s);
  if (bow > 0) { t = lerp(t, lerp(b, Di(s), Math.pow(f, 0.6)), bow); y = lerp(y, sheer(s) * f, bow); }
  if (stern > 0) { t = lerp(t, lerp(b, Si(s), Math.pow(f, 0.7)), stern); y = lerp(y, scoopTop(s) * f, stern); }
  return [t, y];
}

function fan(K, ring, mat, faceZ) {
  const c = new THREE.Vector3();
  for (const p of ring) c.add(p);
  c.multiplyScalar(1 / ring.length);
  const pos = [], ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (let j = 0; j < ring.length; j++) {
    const a = ring[j], b = ring[(j + 1) % ring.length];
    const n = ab.subVectors(a, c).cross(ac.subVectors(b, c));
    for (const p of n.z * faceZ >= 0 ? [c, a, b] : [c, b, a]) pos.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.add(g, mat);
}

/**
 * P: what a sister boat has otherwise (../perfcat48/). door: the hinged stern door; apart(name, fn): called round the
 * pieces that keep their shape and size when the stern they are on is another length ('rudder', 'davits').
 */
export function buildHulls(K, M, X, { door: sternDoor = true, apart = (name, fn) => fn() } = {}) {
  const jOut = KI + 2 * NB + 1; // first outboard row above the waterline
  const jWin = jOut + 3;        // cell between the window-bottom and window-top rows

  for (const sd of [-1, 1]) {
    const H = K.side(sd), wins = WINDOWS[sd];
    const st = uniq([
      ...range(0, 15.25, 0.3), 0.1, 0.35, 1.18, 1.25, 1.5, 1.58, 1.7, 1.78, ...BAND, ...wins.flat(),
      11.45, 11.55, 11.65, 14.5, 14.72, 14.97, 15.1, 15.2,
    ]);

    // ---- outer skin
    const P = st.map((s) => {
      const w = wl(s), kd = yk(s), row = [];
      for (let j = KI; j >= 1; j--) { const [t, y] = inboard(s, j > 1 ? (j - 1) / (KI - 1) : 0.068); row.push([t - C, y]); } // lowest strip = the stripe
      for (let j = 0; j <= 2 * NB; j++) {
        const a = (Math.PI * j) / (2 * NB);
        row.push([-w * Math.cos(a), kd * Math.sin(a)]);
      }
      for (const y of outLevels(sheer(s))) row.push([uOut(s, y), y]);
      return row.map(([u, y]) => new THREE.Vector3(sd * (C + u), y, -s));
    });
    const flip = sd < 0;
    const band = (i, j) => j === jWin && st[i] >= BAND[0] - 1e-6 && st[i + 1] <= BAND[1] + 1e-6;
    const glazed = (i, j) => band(i, j) && within(wins, st[i], st[i + 1]);
    const wet = (j) => j >= KI && j < jOut;
    const boot = (j) => j === jOut || j === KI - 1;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, X.boot, { flip, only: (i, j) => boot(j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !boot(j) && !band(i, j) });
    K.grid(P, M.hullGlass, { flip, only: glazed });
    K.grid(P, M.darkGlass, { flip, only: (i, j) => band(i, j) && !glazed(i, j) });
    fan(K, P[0], M.gel, 1);
    // rudder (depth and place as in the simulator; outline estimated)
    apart('rudder', () => fin(K, sd * C, { root: [0.61, 1.18], tip: [0.7, 1.16], y0: -0.2, y1: -1.16, thick: 0.07, corners: RUDDER }, M.antifoul));
    // smoked film over the whole band, so that glass and filler read as one dark strip; its slanted ends, and the
    // shallow recess that runs on forward of it to a point (launch photo). All a few millimetres proud of the skin.
    const on = (s, y, d) => [sd * (tOut(s, y) + d), y, s], [w0, w1] = WIN_Y, [b0, b1] = BAND, side = { face: [sd, 0, 0] }, bs0 = range(b0, b1, 0.5);
    K.band(bs0.map((s) => on(s, w0, 0.005)), bs0.map((s) => on(s, w1, 0.005)), X.tint, side);
    K.quad([on(b1, w0, 0.005), on(b1 + 0.28, w0, 0.005), on(b1, w1, 0.005), on(b1, w1, 0.005)], M.darkGlass, side);
    paint(K.quad([on(b1 + 0.28, w0, 0.005), on(b1 + 0.95, w0, 0.005), on(b1 + 0.16, w1, 0.005), on(b1, w1, 0.005)], X.deco, side), 'fog');
    K.quad([on(b0 - 0.01, w0 - 0.01, 0.007), on(b0 + 0.28, w0 - 0.01, 0.007), on(b0 - 0.01, w1 + 0.01, 0.007), on(b0 - 0.01, w1 + 0.01, 0.007)], M.gel, side);
    // an opening port in each window, with its black frame
    for (const [a, b] of wins) {
      const m = b - a > 1.2 ? a + 0.42 : (a + b) / 2, h = Math.min(0.24, (b - a) / 2 - 0.04);
      for (const d of [0.003, -0.022]) tube(K, round(rect(m - h, m + h, w0 + 0.05, w1 - 0.06), 0.05, 2).map(([s, y]) => on(s, y, d)), 0.013, M.black, { n: 12, seg: 4, closed: true });
    }
    // second, thinner waterline stripe, the chainplate strap below the shrouds, a softened deck edge
    const sts = range(0.05, 15.2, 0.5); for (const f of [tOut, tIn]) K.band(sts.map((s) => [sd * (f(s, 0.095) + (f === tOut ? 0.004 : -0.012)), 0.092, s]), sts.map((s) => [sd * (f(s, 0.115) + (f === tOut ? 0.004 : -0.012)), 0.116, s]), X.boot, { face: [f === tOut ? sd : -sd, 0, 0] });
    beam(K, [sd * (tOut(6.95, 1.56) + 0.006), 1.56, 6.95], [sd * (tOut(6.95, 1.87) + 0.012), 1.87, 6.95], 0.1, 0.02, [sd, 0.1, 0], M.black, 0.006); beam(K, [sd * 3.93, 1.865, 6.95], [sd * 3.835, 1.98, 6.95], 0.16, 0.016, [sd, 1, 0], M.black, 0.005);
    tube(K, range(0.3, 15.1, 0.62).map((s) => [sd * (Do(s) - 0.014), sheer(s) - 0.014, s]), 0.0185, M.gel, { n: 34, seg: 6 });

    // ---- interior lining, outboard side (and inboard side of the bow locker)
    const ls = uniq([...range(3.05, 13.6, 0.25), ...wins.flat()]);
    const L = ls.map((s) => {
      const top = sheer(s) - 0.05;
      return [-0.22, 0.02, 0.35, 0.75, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + top) / 2, top]
        .map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s));
    });
    K.grid(L, M.liner, { flip: !flip, only: (i, j) => !(j === 4 && within(wins, ls[i], ls[i + 1])) });

    // window reveals, closing the space between the lining and the skin
    for (const [a, b] of wins) {
      const ws = ls.filter((s) => s >= a - 1e-6 && s <= b + 1e-6), rim = (y, f) => K.band(
        ws.map((s) => [sd * (tLin(s, y) - 0.004), y, s]), ws.map((s) => [sd * tOut(s, y), y, s]), M.gel2, { face: [0, f, 0] });
      rim(WIN_Y[0], 1); rim(WIN_Y[1], -1);
      for (const [s, f] of [[a, -1], [b, 1]]) H.quad([[tLin(s, WIN_Y[0]) - 0.004, WIN_Y[0], s], [tOut(s, WIN_Y[0]), WIN_Y[0], s],
        [tOut(s, WIN_Y[1]), WIN_Y[1], s], [tLin(s, WIN_Y[1]) - 0.004, WIN_Y[1], s]], M.gel2, { face: [0, 0, f] });
    }

    // ---- side deck and bow deck
    const ds = uniq([...range(3, 15.25, 0.3), 11.3, 11.5, 11.6, 14.5, 14.72, 14.97, 15.2]);
    const inner = (s) => (s <= 11.6 ? Dr(s) : Di(s));
    K.band(ds.map((s) => [sd * inner(s), sheer(s), s]), ds.map((s) => [sd * Do(s), sheer(s), s]),
      M.nonskid, { walk: true, face: [0, 1, 0] });
    // step between the side deck and the raised centre deck
    const rs = uniq([...range(3, 11.6, 0.3), 11.3, 11.5]);
    K.band(rs.map((s) => [sd * Dr(s), sheer(s) - 0.01, s]), rs.map((s) => [sd * Dr(s), ridge(s), s]), M.gel2, { face: [sd, 0, 0] });

    // ---- transom: platform, step, aft deck, bulwark
    const ps = (a, b) => range(a, b, 0.3);
    const plat = (a, b, y, edge) => H.prism(
      [...ps(a, b).map((s) => [Si(s), s]), ...ps(a, b).reverse().map((s) => [edge(s), s])], y - 0.05, y, M.nonskid, { walk: true });
    plat(0, 0.2, 0.4, (s) => Do(s) - 0.02);
    plat(0.2, 1.2, 0.4, (s) => Do(s) - 0.2);
    plat(1.2, 1.53, 0.7, (s) => Do(s) - 0.2);
    H.wallS(1.2, Si(1.2), Do(1.2) - 0.2, 0.35, 0.7, -1, M.gel);
    H.wallS(1.53, Si(1.53), Do(1.53) - 0.2, 0.65, 1.0, -1, M.gel);
    H.wallS(0.0, Si(0), Do(0), 0.33, 0.4, -1, M.gel);
    const bs = uniq([...range(0.2, 3.0, 0.2), 1.1998, 1.2, 1.5298, 1.53]);
    K.band(bs.map((s) => [sd * (Do(s) - 0.2), stepY(s) - 0.04, s]), bs.map((s) => [sd * (Do(s) - 0.2), sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
    K.band(bs.map((s) => [sd * (Do(s) - 0.2), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });
    H.wallS(0.2, Do(0.2) - 0.2, Do(0.2), 0.38, sheer(0.2), -1, M.gel);
    // stern door, folded down on to the aft deck (walkthrough page, "VersaStern" down): clipped corner, hinges along its
    // after edge, two flush rings. Raised, it closes the way to the platform.
    if (sternDoor) {
    const door = round([[2.0, 1.58], [3.36, 1.58], [3.36, 2.16], [3.1, 2.42], [2.0, 2.42]], 0.03, 2).map(([u, s]) => [sd * u, s]);
    slab(K, 'ts', door, Y.sole - 0.004, Y.sole + 0.02, M.gel, { bevel: 0.006, steps: 1, walk: true });
    for (const [u, s] of [[2.36, 2.28], [3.18, 2.06]]) { lathe(K, [sd * u, Y.sole + 0.02, s], [[0.034, 0], [0.032, 0.005], [0.022, 0.006], [0.018, 0.002], [0, 0.002]], M.steel, 12); }
    for (const u of [2.2, 2.7, 3.2]) cbox(K, sd * u - 0.035, sd * u + 0.035, 1.55, 1.61, Y.sole + 0.005, Y.sole + 0.028, M.steel, 0.006);
    }
    // inside of the bulwark: oval fairlead, the groove the door shuts into, a black grab rail down its slope
    const bi = (s, d) => sd * (Do(s) - 0.2 - d);
    slab(K, 'sy', round(rect(2.02, 2.42, 1.33, 1.42), 0.045, 4), bi(2.2, 0.004), bi(2.2, -0.02), M.black, { bevel: 0.006, steps: 1 });
    if (sternDoor) paint(K.quad([[bi(1.64, 0.002), 1.02, 1.63], [bi(1.65, 0.002), 1.02, 1.65], [bi(1.65, 0.002), 1.52, 1.65], [bi(1.64, 0.002), 1.5, 1.63]], X.deco, { face: [-sd, 0, 0] }), 'shadow');
    tube(K, [[bi(0.42, 0), 0.8, 0.42], [bi(0.42, 0.05), 0.83, 0.42], [bi(0.5, 0.055), 0.91, 0.49], [bi(1.0, 0.055), 1.24, 1.0], [bi(1.08, 0.05), 1.3, 1.07], [bi(1.08, 0), 1.28, 1.08]], 0.013, M.black, { n: 16 });
    lathe(K, [bi(1.95, 0), 1.12, 1.95], [[0.026, 0], [0.024, 0.006], [0, 0.008]], M.steel, 10, [-sd, 0, 0]);
    for (const u of [2.5, 3.2]) lathe(K, [sd * u, 0.4, 0.3], [[0.03, 0], [0.028, 0.004], [0, 0.002]], M.steel, 10);
    // inboard coaming: rises from the platform and curves into the aft beam (aerial photos)
    const coam = [[2.09, 0.9, 0.42], [2.07, 1.05, 0.62], [2.04, 1.25, 0.98], [1.98, 1.45, 1.28], [1.87, 1.65, 1.47], [1.7, 1.79, 1.55], [1.46, 1.87, 1.55]];
    const ring = coam.map(([u, s, h], i) => {
      const a = coam[Math.max(0, i - 1)], b = coam[Math.min(coam.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nu = (0.08 * (b[1] - a[1])) / l, ns = (-0.08 * (b[0] - a[0])) / l;
      return [[-1, 0.38], [-1, h - 0.03], [-0.6, h], [0.6, h], [1, h - 0.03], [1, 0.38]].map(([k, y]) => new THREE.Vector3(sd * (u + k * nu), y, -(s + k * ns)));
    });
    K.grid(ring, M.gel2, { face: [0, 1, 0] });
    tube(K, coam.map(([u, s, h]) => [sd * u, h - 0.012, s]), 0.052, M.gel, { n: 14, seg: 8 });                              // rolled top
    cleat(K, M, [sd * (Do(2.75) - 0.1), sheer(2.75), 2.75], 0.32); cleat(K, M, [sd * (Do(1.75) - 0.1), sheer(1.75) - 0.01, 1.75], 0.26);

    // steps up to the side deck: cantilevered shelves with round corners
    const shelf = (pts, y0, y1) => { const q = round(pts, 0.06, 3).map(([u, s]) => [sd * u, s]); slab(K, 'ts', q, y0, y1, M.gel, { bevel: 0.012 }); const c = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length], [0, 0]); K.prism(q.map(([u, s]) => [sd * c[0] + (u - sd * c[0]) * 0.94, c[1] + (s - c[1]) * 0.94]), y1 - 0.004, y1 + 0.002, M.nonskid, { walk: true }); };
    const x = Do(2.6) - 0.2;
    H.box(3.18, x, 2.5, 3.0, Y.sole, 1.2, M.gel); shelf([[2.2, 2.71], [3.06, 2.71], [3.12, 2.45], [x, 2.45], [x, 3.02], [2.2, 3.02]], 1.2, 1.25);
    H.box(3.24, x, 2.78, 3.0, 1.25, 1.45, M.gel); shelf([[3.2, 2.73], [x, 2.73], [x, 3.02], [3.2, 3.02]], 1.45, 1.5);
    // aft end of the accommodation, with its aft-looking window
    const yA = sheer(3), w = [2.45, 3.05];
    H.sheet(3.0, [[1.87, Y.sole], ...[0, 0.25, 0.5, 0.75, 1].map((f) => Y.sole + (yA - Y.sole) * f).map((y) => [tOut(3, y) - 0.02, y]), [Dr(3), yA], [Dr(3), 1.792], [1.87, 1.792]], M.gel2,
      { holes: [[[w[0], 1.3], [w[1], 1.3], [w[1], 1.6], [w[0], 1.6]]] });
    H.quad([[w[0], 1.3, 3.0], [w[1], 1.3, 3.0], [w[1], 1.6, 3.0], [w[0], 1.6, 3.0]], M.hullGlass);
    tube(K, round(rect(w[0], w[1], 1.3, 1.6), 0.035, 2).map(([u, y]) => [sd * u, y, 2.994]), 0.021, M.black, { n: 12, seg: 6, closed: true });
    lathe(K, [sd * 3.06, sheer(3.3) - 0.01, 3.32], [[0.15, 0], [0.14, 0.055], [0.12, 0.07], [0, 0.07]], M.gel, 16); winch(K, M, X, [sd * 3.06, sheer(3.3) + 0.058, 3.32], 1.15, sd < 0 ? 'white' : 'red');   // primaries on the coamings

    // ---- daggerboard, shown raised (as at anchor), standing proud of the side deck
    const foil = [[3.6, 7.45], [3.565, 7.3], [3.6, 7.16], [3.635, 7.3], [3.625, 7.55], [3.6, 7.75], [3.575, 7.55]];
    K.as(sd < 0 ? 'board0' : 'board1', () => H.prism([foil[2], foil[3], foil[4], foil[5], foil[6], foil[1]], sheer(7.4) - 0.02, 2.95, X.canvas), { at: [sd * 3.6, sheer(7.4) + 0.03, 7.45], top: 2.95 }); // in its orange cover
    slab(K, 'ts', round(rect(3.49, 3.71, 7.06, 7.85), 0.06).map(([u, s]) => [sd * u, s]), sheer(7.4) - 0.005, sheer(7.4) + 0.03, M.gel, { bevel: 0.01 });
    tube(K, round(rect(3.545, 3.655, 7.1, 7.81), 0.05, 2).map(([u, s]) => [sd * u, sheer(7.4) + 0.032, s]), 0.011, M.black, { n: 12, seg: 5, closed: true });

    // ---- guard rails: three wires, as on hull no. 1
    const posts = [3.4, 5.75, 7.55, 9.35, 11.1, 12.9];
    const base = (s) => [sd * (Do(s) - 0.07), sheer(s), s];
    const up = (s, h) => { const b = base(s); return [b[0], b[1] + h, b[2]]; };
    posts.forEach((s) => { K.rod(base(s), up(s, 0.64), 0.013, M.black, { seg: 8 }); lathe(K, base(s), [[0.034, 0], [0.032, 0.014], [0.02, 0.02], [0.018, 0.08]], M.black, 8); });
    const pul = [sd * (Do(14.35) - 0.05), sheer(14.35) + 0.64, 14.35], pulI = [sd * (Di(13.7) + 0.06), sheer(13.7) + 0.64, 13.7];
    for (const h of [0.64, 0.43, 0.22]) K.pipe([...posts.map((s) => up(s, h)), [pul[0], sheer(14.35) + h, pul[2]]], 0.004, M.steel, { seg: 5, open: true });
    line(K, X, [up(3.4, 0.6), [sd * (Do(2.75) - 0.1), sheer(2.75) + 0.05, 2.62]], 'dark', 0.005); line(K, X, [up(3.4, 0.4), [sd * (Do(2.75) - 0.1), sheer(2.75) + 0.05, 2.66]], 'dark', 0.005);   // after ends of the wires, lashed to the cleat
    K.rod([pul[0], sheer(14.35), 14.35], pul, 0.014, M.black); K.rod([pulI[0], sheer(13.7), 13.7], pulI, 0.014, M.black);
    K.pipe([up(13.3, 0.64), pul, [sd * (Di(14.35) + 0.04), sheer(14.35) + 0.64, 14.35], pulI], 0.014, M.black);
    K.rod(base(13.3), up(13.3, 0.64), 0.014, M.black);
    slab(K, 'ts', round([[2.62, 13.62], [Do(13.62) - 0.12, 13.62], [Do(14.02) - 0.12, 14.02], [2.7, 14.02]], 0.06, 3).map(([u, s]) => [sd * u, s]), sheer(13.8) + 0.36, sheer(13.8) + 0.4, M.gel, { bevel: 0.012 }); // pulpit seat
    for (const [u, s] of [[Do(14.35) - 0.05, 14.35], [Di(13.7) + 0.06, 13.7], [Do(13.3) - 0.07, 13.3]]) lathe(K, [sd * u, sheer(s), s], [[0.036, 0], [0.034, 0.012], [0.018, 0.018]], M.black, 10);
  }

  // ---- aft beam
  K.sheet(1.79, [[-1.8, Y.under], [1.8, Y.under], [1.8, Y.sole], [1.5, 1.55], [-1.5, 1.55], [-1.8, Y.sole]], M.gel2);
  K.box(-1.48, 1.48, 1.79, 1.95, Y.sole - 0.05, 1.86, M.gel);
  K.rod([-1.48, 1.852, 1.8], [1.48, 1.852, 1.8], 0.016, M.gel, { seg: 8 });
  apart('davits', () => { for (const sd of [-1, 1]) { // davits: tapering square arms with a sheave at the end
    const d = [[sd * 0.9, 1.72, 1.9], [sd * 0.9, 1.985, 1.1], [sd * 0.9, 2.06, 0.1]];
    beam(K, d[0], d[1], 0.13, 0.17, [0, 1, 0], M.gel, 0.035); beam(K, [sd * 0.9, 1.97, 1.16], d[2], 0.11, 0.13, [0, 1, 0], M.gel, 0.035);
    K.rod([sd * 0.9 - 0.04, 2.02, 0.1], [sd * 0.9 + 0.04, 2.02, 0.1], 0.05, M.black, { seg: 12 });
    slab(K, 'ty', round(rect(sd * 1.22 - 0.16, sd * 1.22 + 0.16, 1.6, 1.68), 0.04, 4), 1.782, 1.8, M.black, { bevel: 0.005, steps: 1 });       // fairleads through the beam
  }
  dinghy(K, M, X); });

  // ---- bridgedeck underside and forward face
  const us = range(1.79, 11.65, 0.5);
  K.band(us.map((s) => [-A(s), Y.under, s]), us.map((s) => [A(s), Y.under, s]), M.gel, { face: [0, -1, 0] });
  K.sheet(11.65, [[-2.1, 0.8], [2.1, 0.8], [2.1, Y.fore], [-2.1, Y.fore]], M.gel2);

  // ---- trampolines, longeron / bowsprit, forward crossbeam
  const yN = 1.8, ts = range(11.62, 14.32, 0.3); // laced edge tucked just under the decks, so one can walk on and off
  K.band(ts.map((s) => [-(Di(s) + 0.01), yN, s]), ts.map((s) => [Di(s) + 0.01, yN, s]), M.net, { walk: true, face: [0, 1, 0] });
  // laced all round: black line looped from the net to the deck edge, over a dark webbing border
  const lace = (a, b, out) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.12), p = (k, o) => [a[0] + ((b[0] - a[0]) * k) / n + out[0] * o, 1.8 + (o > 0 ? out[2] : 0.006), a[1] + ((b[1] - a[1]) * k) / n + out[1] * o]; const pts = []; for (let k = 0; k <= n; k++) pts.push(p(k, -0.05), p(k + 0.5 > n ? n : k + 0.5, 0.045)); line(K, X, pts, 'dark', 0.0048, 3);
    paint(K.quad([p(0, -0.075), p(n, -0.075), p(n, -0.035), p(0, -0.035)].map(([t, y, s]) => [t, 1.804, s]), X.deco, { face: [0, 1, 0] }), 'dark'); };
  lace([-2.08, 11.66], [2.08, 11.66], [0, -1, Y.fore - 1.795]);
  for (const sd of [-1, 1]) { lace([sd * Di(11.75), 11.75], [sd * Di(13.0), 13.0], [sd, 0, sheer(12.5) - 1.793]); lace([sd * Di(13.0), 13.0], [sd * Di(14.25), 14.25], [sd, 0, sheer(13.6) - 1.793]); lace([sd * 0.2, 14.3], [sd * 2.6, 14.3], [0, 1, -0.02]); }

  K.rod([0, 1.69, 11.65], [0, 1.69, 14.43], 0.1, M.black, { seg: 12 });
  K.rod([0, 1.69, 14.43], [0, 1.69, 16.1], 0.085, M.black, { seg: 12, r2: 0.05 });
  K.rod([-2.72, 1.64, 14.43], [2.72, 1.64, 14.43], 0.11, M.black, { seg: 14 });
  for (const sd of [-1, 1]) K.rod([0, 1.69, 16.0], [sd * 2.74, 1.0, 14.95], 0.005, M.steel);
  // fittings on the longeron: end plates with lashing holes, foot plate, tack eyes, anchor stowed on its roller (aerials, gallery no. 19)
  for (const s of [11.72, 13.0, 14.43]) cbox(K, -0.13, 0.13, s - 0.07, s + 0.07, 1.58, 1.8, M.black, 0.02);
  K.box(-0.12, 0.12, 13.2, 14.0, 1.806, 1.822, M.gel); for (let k = 0; k < 7; k++) paint(K.box(-0.09, 0.09, 13.26 + k * 0.1, 13.31 + k * 0.1, 1.8225, 1.8235, X.deco), 'mat');
  for (const s of [14.43, 15.95]) { cbox(K, -0.035, 0.035, s - 0.05, s + 0.05, 1.74, 1.8, M.steel, 0.008); K.add(new THREE.TorusGeometry(0.022, 0.007, 6, 10).translate(0, 1.812, -s), M.steel); }
  lathe(K, [0, 1.69, 16.1], [[0.052, 0], [0.05, 0.01], [0, 0.02]], M.steel, 12, [0, 0, 1]);
  for (const sd of [-1, 1]) { cbox(K, sd * 2.62, sd * 2.8, 14.33, 14.53, 1.5, 1.79, M.black, 0.03); lathe(K, [sd * 2.74, 1.0, 14.95], [[0.04, 0], [0.036, 0.012], [0, 0.016]], M.steel, 10, [-sd, 0, 0]); }
  K.rod([-0.06, 1.5, 14.74], [0.06, 1.5, 14.74], 0.045, M.black, { seg: 10 }); for (const t of [-0.06, 0.06]) beam(K, [t, 1.66, 14.6], [t, 1.49, 14.76], 0.012, 0.07, [1, 0, 0], M.steel);
  K.as('anchor', () => {                        // apart, so the simulator can let it go
    beam(K, [0, 1.55, 13.95], [0, 1.53, 14.86], 0.022, 0.06, [0, 1, 0], M.steel, 0.004);                                     // shank
  for (const sd of [-1, 1]) K.quad([[0, 1.5, 15.02], [0, 1.33, 14.62], [sd * 0.17, 1.42, 14.56], [0, 1.5, 15.02]], M.steel, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) K.quad([[0, 1.5, 15.02], [0, 1.33, 14.62], [sd * 0.17, 1.42, 14.56], [0, 1.5, 15.02]], M.steel, { face: [0, 1, 0] });
  tube(K, [[-0.2, 1.43, 14.56], [-0.14, 1.64, 14.5], [0, 1.72, 14.47], [0.14, 1.64, 14.5], [0.2, 1.43, 14.56]], 0.011, M.steel, { n: 10 });
  });
}

/** Inflatable tender slung across the davits, bow to port, outboard to starboard (gallery nos. 10 and 11; aerial of Twin Fin). */
function dinghy(K, M, X) {
  const y = 1.63, sc = 0.62, r = 0.2, half = [[1.42, 0.53, -0.02], [0.4, 0.54, 0], [-0.5, 0.52, 0], [-1.05, 0.36, 0.05], [-1.36, 0.14, 0.1]];
  const path = [...half, ...half.slice().reverse().map(([t, w, h]) => [t, -w, h])].map(([t, w, h]) => [t, y + h, sc + w]);
  paint(tube(K, path, r, X.deco, { n: 30, seg: 10 }), 'hypalon');
  for (const w of [-1, 1]) { paint(lathe(K, [1.42, y - 0.02, sc + w * 0.53], [[r, 0], [r * 0.8, 0.07], [0.06, 0.2], [0, 0.21]], X.deco, 10, [1, 0, 0]), 'hypalon'); paint(lathe(K, [0.95, y, sc + w * 0.535], [[r + 0.003, -0.03], [r + 0.003, 0.03]], X.deco, 10, [1, 0, 0]), 'dark'); }
  const strake = path.map(([t, a, s], i) => { const p = path[Math.max(0, i - 1)], q = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = [(q[2] - p[2]) / l, -(q[0] - p[0]) / l]; return [t + n[0] * r, a, s + n[1] * r]; });
  paint(tube(K, strake, 0.022, X.deco, { n: 26, seg: 5 }), 'dark');                                                       // rubbing strake
  const V2 = (t, w, h) => new THREE.Vector3(t, y + h, -(sc + w));   // V-bottom
  K.grid([[1.15, 0.42, -0.3], [0, 0.42, -0.33], [-0.8, 0.34, -0.26], [-1.25, 0.1, -0.06]].map(([t, w, k]) => [V2(t, -w, -0.08), V2(t, 0, k), V2(t, w, -0.08)]), M.gel2, { face: [0, -1, 0] });
  paint(K.quad([[1.15, y - 0.09, sc - 0.42], [1.15, y - 0.09, sc + 0.42], [-0.95, y - 0.09, sc + 0.3], [-0.95, y - 0.09, sc - 0.3]], X.deco, { face: [0, 1, 0] }), 'mat');
  K.box(1.12, 1.17, sc - 0.42, sc + 0.42, y - 0.24, y + 0.2, M.gel); cbox(K, 0.25, 0.5, sc - 0.46, sc + 0.46, y + 0.08, y + 0.12, M.gel, 0.015);
  // outboard
  slab(K, 'ty', round([[1.2, y + 0.24], [1.22, y + 0.52], [1.34, y + 0.57], [1.56, y + 0.5], [1.58, y + 0.3], [1.5, y + 0.22]], 0.05, 3), sc - 0.11, sc + 0.11, M.black, { bevel: 0.045 });
  cbox(K, 1.28, 1.48, sc - 0.07, sc + 0.07, y + 0.0, y + 0.26, M.black, 0.03); beam(K, [1.4, y + 0.05, sc], [1.47, y - 0.42, sc], 0.05, 0.11, [1, 0, 0], M.black, 0.02); K.rod([1.38, y - 0.42, sc], [1.6, y - 0.4, sc], 0.035, M.black, { seg: 8, r2: 0.025 });
  cbox(K, 1.15, 1.3, sc - 0.1, sc + 0.1, y + 0.08, y + 0.24, M.black, 0.015); K.rod([1.24, y + 0.36, sc], [0.86, y + 0.42, sc + 0.06], 0.017, M.black, { seg: 6 });
  // falls and bridles
  for (const sd of [-1, 1]) { const t = sd * 0.9, u = sd > 0 ? 0.86 : -0.82; line(K, X, [[t, 2.0, 0.1], [u, 1.9, 0.3], [u, y + 0.1, sc - 0.38]], 'white', 0.007); line(K, X, [[u, 1.9, 0.3], [u, y + 0.1, sc + 0.34]], 'white', 0.007); }
}
