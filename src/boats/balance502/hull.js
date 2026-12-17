// Hulls, side decks, raised foredeck edge, bridgedeck, transom platforms,
// trampolines, daggerboards and guard rails.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { C, Y, Do, Di, Si, A, Dr, wl, yk, sheer, ridge, stepY, flare, uOut, tOut, tLin } from './lines.js';

const KI = 8;             // rows on the inboard side above the waterline
const NB = 5;             // rows per side below the waterline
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

export function buildHulls(K, M, X) {
  const jOut = KI + 2 * NB + 1; // first outboard row above the waterline
  const jWin = jOut + 3;        // cell between the window-bottom and window-top rows

  for (const sd of [-1, 1]) {
    const H = K.side(sd), wins = WINDOWS[sd];
    const st = uniq([
      ...range(0, 15.25, 0.22), 0.1, 0.35, 1.18, 1.25, 1.5, 1.58, 1.7, 1.78, ...BAND, ...wins.flat(),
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
    // engine hatch / lowered stern door let into the aft deck
    H.prism([[2.4, 1.65], [3.15, 1.65], [3.15, 2.36], [2.4, 2.36]], Y.sole, Y.sole + 0.006, M.gel);
    // inboard coaming: rises from the platform and curves into the aft beam (aerial photos)
    const coam = [[2.09, 0.9, 0.42], [2.07, 1.05, 0.62], [2.04, 1.25, 0.98], [1.98, 1.45, 1.28], [1.87, 1.65, 1.47], [1.7, 1.79, 1.55], [1.46, 1.87, 1.55]];
    const ring = coam.map(([u, s, h], i) => {
      const a = coam[Math.max(0, i - 1)], b = coam[Math.min(coam.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nu = (0.08 * (b[1] - a[1])) / l, ns = (-0.08 * (b[0] - a[0])) / l;
      return [[-1, 0.38], [-1, h - 0.03], [-0.6, h], [0.6, h], [1, h - 0.03], [1, 0.38]].map(([k, y]) => new THREE.Vector3(sd * (u + k * nu), y, -(s + k * ns)));
    });
    K.grid(ring, M.gel2, { face: [0, 1, 0] });
    for (const s of [1.2, 2.75]) H.box(Do(s) - 0.14, Do(s) - 0.07, s - 0.13, s + 0.13, sheer(s), sheer(s) + 0.05, M.steel); // cleats

    // steps up to the side deck
    H.box(3.15, Do(2.6) - 0.2, 2.45, 3.0, Y.sole, 1.25, M.gel); H.floor(3.15, Do(2.6) - 0.2, 2.45, 3.0, 1.252, M.nonskid);
    H.box(3.2, Do(2.8) - 0.2, 2.73, 3.0, 1.25, 1.5, M.gel); H.floor(3.2, Do(2.8) - 0.2, 2.73, 3.0, 1.502, M.nonskid);
    H.box(2.2, 3.15, 2.73, 3.0, Y.sole, 1.25, M.gel); H.floor(2.2, 3.15, 2.73, 3.0, 1.252, M.nonskid);
    // aft end of the accommodation, with its aft-looking window
    const yA = sheer(3), w = [2.45, 3.05];
    H.sheet(3.0, [[1.87, Y.sole], [Do(3) - 0.02, Y.sole], [Do(3) - 0.02, yA], [Dr(3), yA], [Dr(3), 1.792], [1.87, 1.792]], M.gel2,
      { holes: [[[w[0], 1.3], [w[1], 1.3], [w[1], 1.6], [w[0], 1.6]]] });
    H.quad([[w[0], 1.3, 3.0], [w[1], 1.3, 3.0], [w[1], 1.6, 3.0], [w[0], 1.6, 3.0]], M.hullGlass);

    // ---- daggerboard, shown raised (as at anchor), standing proud of the side deck
    const foil = [[3.6, 7.45], [3.565, 7.3], [3.6, 7.16], [3.635, 7.3], [3.625, 7.55], [3.6, 7.75], [3.575, 7.55]];
    K.as(sd < 0 ? 'board0' : 'board1', () => H.prism([foil[2], foil[3], foil[4], foil[5], foil[6], foil[1]], sheer(7.4) - 0.02, 2.95, X.canvas), { at: [sd * 3.6, sheer(7.4) + 0.03, 7.45], top: 2.95 }); // in its orange cover
    H.box(3.5, 3.7, 7.08, 7.83, sheer(7.4), sheer(7.4) + 0.03, M.gel);

    // ---- guard rails: three wires, as on hull no. 1
    const posts = [3.4, 5.75, 7.55, 9.35, 11.1, 12.9];
    const base = (s) => [sd * (Do(s) - 0.07), sheer(s), s];
    const up = (s, h) => { const b = base(s); return [b[0], b[1] + h, b[2]]; };
    posts.forEach((s) => K.rod(base(s), up(s, 0.64), 0.013, M.black));
    const pul = [sd * (Do(14.35) - 0.05), sheer(14.35) + 0.64, 14.35], pulI = [sd * (Di(13.7) + 0.06), sheer(13.7) + 0.64, 13.7];
    for (const h of [0.64, 0.43, 0.22]) K.pipe([...posts.map((s) => up(s, h)), [pul[0], sheer(14.35) + h, pul[2]]], 0.004, M.steel);
    K.rod([pul[0], sheer(14.35), 14.35], pul, 0.014, M.black); K.rod([pulI[0], sheer(13.7), 13.7], pulI, 0.014, M.black);
    K.pipe([up(13.3, 0.64), pul, [sd * (Di(14.35) + 0.04), sheer(14.35) + 0.64, 14.35], pulI], 0.014, M.black);
    K.rod(base(13.3), up(13.3, 0.64), 0.014, M.black);
    H.prism([[2.62, 13.62], [Do(13.62) - 0.12, 13.62], [Do(14.02) - 0.12, 14.02], [2.7, 14.02]], sheer(13.8) + 0.36, sheer(13.8) + 0.4, M.gel); // pulpit seat
  }

  // ---- aft beam
  K.sheet(1.79, [[-1.8, Y.under], [1.8, Y.under], [1.8, Y.sole], [1.5, 1.55], [-1.5, 1.55], [-1.8, Y.sole]], M.gel2);
  K.box(-1.48, 1.48, 1.79, 1.95, Y.sole - 0.05, 1.86, M.gel);
  for (const sd of [-1, 1]) { // davits
    K.rod([sd * 0.9, 1.75, 1.87], [sd * 0.9, 1.98, 1.1], 0.07, M.gel, { seg: 12 });
    K.rod([sd * 0.9, 1.98, 1.1], [sd * 0.9, 2.06, 0.08], 0.07, M.gel, { seg: 12, r2: 0.05 });
    K.rod([sd * 0.9, 2.02, 0.25], [sd * 0.9, 1.75, 0.25], 0.012, M.rope);
  }

  // ---- bridgedeck underside and forward face
  const us = range(1.79, 11.65, 0.5);
  K.band(us.map((s) => [-A(s), Y.under, s]), us.map((s) => [A(s), Y.under, s]), M.gel, { face: [0, -1, 0] });
  K.sheet(11.65, [[-2.1, 0.8], [2.1, 0.8], [2.1, Y.fore], [-2.1, Y.fore]], M.gel2);

  // ---- trampolines, longeron / bowsprit, forward crossbeam
  const yN = 1.8, ts = range(11.62, 14.32, 0.3); // laced edge tucked just under the decks, so one can walk on and off
  K.band(ts.map((s) => [-(Di(s) + 0.01), yN, s]), ts.map((s) => [Di(s) + 0.01, yN, s]), M.net, { walk: true, face: [0, 1, 0] });
  K.rod([0, 1.69, 11.65], [0, 1.69, 14.43], 0.1, M.black, { seg: 12 });
  K.rod([0, 1.69, 14.43], [0, 1.69, 16.1], 0.085, M.black, { seg: 12, r2: 0.05 });
  K.rod([-2.72, 1.64, 14.43], [2.72, 1.64, 14.43], 0.11, M.black, { seg: 14 });
  for (const sd of [-1, 1]) K.rod([0, 1.69, 16.0], [sd * 2.74, 1.0, 14.95], 0.005, M.steel);
}
