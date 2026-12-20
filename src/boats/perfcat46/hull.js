// Hulls, side decks, raised foredeck edge, bridgedeck, transom platforms and daggerboards.
// Everything bolted on top is in gear.js.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { ROPE, line, rr, tube } from './parts.js';
import { fin, RUDDER } from '../cruisingcat50/util.js';
import { C, S, Y, Do, Di, Si, A, Dr, wl, yk, sheer, ridge, STEP, stepY, flare, uOut, tOut, tLin } from './lines.js';

const KI = 8;             // rows on the inboard side above the waterline
const NB = 5;             // rows per side below the waterline
export const WIN_Y = [1.0, 1.42];
const BAND = [3.4, 11.1]; // full-height part of the dark window band; its slanted ends run to 3.2 and 11.35 (side photo)
/** Where the band is real glazing. The port side was read off a side-on photo; there is none of the starboard side, whose lengths are estimated. */
export const WINDOWS = {
  [-1]: [[3.5, 4.9], [7.95, 8.5], [9.35, 10.75]],
  [1]: [[3.65, 4.2], [5.45, 6.4], [9.35, 10.75]],
};
/** Centres of the opening ports (port side 4.47, 8.65 and 10.21 in the photo; the second is moved aft of the bulkhead at 8.64). */
export const PORTS = { [-1]: [4.47, 8.22, 10.21], [1]: [3.93, 5.8, 10.21] };

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
const within = (list, a, b) => list.some(([w0, w1]) => a >= w0 - 1e-6 && b <= w1 + 1e-6);

// outboard rows: navy antifoul to 0.12 m, then the black boot stripe between 0.22 and 0.31 m
const FIX = [0.12, 0.22, 0.31];
const outLevels = (sh) => {
  if (sh > 1.6) return [...FIX, 0.65, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + sh) / 2, sh];
  const top = Math.max(sh, 0.04), k = Math.min(1, top / 0.4), low = FIX.map((v) => v * k);
  return [...low, ...[0.25, 0.5, 0.7, 0.85, 1].map((f) => low[2] + f * (top - low[2]))];
};

const scoopTop = (s) => (s < STEP[0] - 0.03 ? 0.29 : s < STEP[0] + 0.03 ? lerp(0.29, 0.58, (s - STEP[0] + 0.03) / 0.06) : lerp(0.58, Y.under, smooth(STEP[1] - 0.12, STEP[1] + 0.02, s)));

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top): [t, y]. */
function inboard(s, f) {
  const b = C - wl(s);
  let t = lerp(b, A(s), flare(f)), y = Y.under * f;
  const bow = smooth(S.bow, S.front, s), stern = 1 - smooth(1.66, 1.84, s);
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
  const jWin = jOut + 4;        // cell between the window-bottom and window-top rows

  for (const sd of [-1, 1]) {
    const H = K.side(sd), wins = WINDOWS[sd];
    const st = uniq([
      ...range(0, 13.73, 0.22), 0.1, 0.25, 0.92, 1.27, STEP[0] - 0.03, STEP[0] + 0.03, 1.66, 1.72, 1.78, 1.84, ...BAND, ...wins.flat(),
      S.bow, S.bow + 0.05, S.front, 13.84, 13.95, 14.05, 14.12, 14.17, 14.19,
    ]);

    // ---- outer skin
    const P = st.map((s) => {
      const w = wl(s), kd = yk(s), row = [];
      const f1 = Math.min(0.42, FIX[0] / inboard(s, 1)[1]);                  // first row: the top of the antifoul, level right round
      for (let j = KI; j >= 1; j--) { const [t, y] = inboard(s, lerp(f1, 1, (j - 1) / (KI - 1))); row.push([t - C, y]); }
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
    const wet = (j) => j >= KI - 1 && j < jOut;
    const boot = (j) => j === jOut + 1;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, M.black, { flip, only: (i, j) => boot(j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !boot(j) && !band(i, j) });
    K.grid(P, M.hullGlass, { flip, only: glazed }); K.grid(P, X.film, { flip, only: glazed });
    K.grid(P, M.darkGlass, { flip, only: (i, j) => band(i, j) && !glazed(i, j) });
    fan(K, P[0], M.gel, 1);
    // rudder (depth and place as in the simulator; outline estimated)
    fin(K, sd * C, { root: [0.58, 1.12], tip: [0.66, 1.1], y0: -0.2, y1: -1.14, thick: 0.065, corners: RUDDER }, M.antifoul);
    // slanted ends of the window band
    const skin = (s, y) => [tOut(s, y) + 0.004, y, s];
    for (const [a, b] of [[3.2, BAND[0]], [11.35, BAND[1]]]) {
      const n = 5, lo = [], hi = [];
      for (let i = 0; i <= n; i++) { const s = lerp(a, b, i / n); lo.push(skin(s, WIN_Y[0])); hi.push(skin(s, lerp(WIN_Y[0], WIN_Y[1], i / n))); }
      K.band(lo.map(([t, y, s]) => [sd * t, y, s]), hi.map(([t, y, s]) => [sd * t, y, s]), M.darkGlass, { face: [sd, 0, 0] });
    }

    // ---- interior lining, outboard side
    const ls = uniq([...range(S.aft + 0.04, S.locker, 0.25), ...wins.flat()]);
    const L = ls.map((s) => {
      const top = sheer(s) - 0.05;
      return [-0.25, 0.02, 0.35, 0.7, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + top) / 2, top].map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s));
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
    // opening ports: a black rounded frame on both faces of the pane, with its two latches inside
    for (const m of PORTS[sd]) {
      const ring = rr(m - 0.21, m + 0.21, 1.125, 1.295, 0.06, 3);
      for (const d of [0.006, -0.03]) tube(K, ring.map(([q, y]) => [sd * (tOut(q, y) + d), y, q]), 0.012, M.black, { closed: true, seg: 6 });
      for (const q of [m - 0.1, m + 0.1]) K.box(sd * (tOut(q, 1.14) - 0.065), sd * (tOut(q, 1.14) - 0.03), q - 0.012, q + 0.012, 1.125, 1.18, M.black);
    }
    for (const q of [5.0, 6.9, 8.86]) line(K, X, skin(q, WIN_Y[0] + 0.005).map((v, i) => (i ? v : sd * v)), skin(q, WIN_Y[1] - 0.005).map((v, i) => (i ? v : sd * v)), [sd, 0, 0], 0.014, ROPE.fleck); // joints between the panes

    // ---- side deck and bow deck
    const ds = uniq([...range(S.aft, 13.73, 0.3), S.bow, S.front, 13.84, 13.95, 14.05, 14.12, 14.17, 14.19]);
    const inner = (s) => (s <= S.front - 0.01 ? Dr(s) : Di(s));
    K.band(ds.map((s) => [sd * inner(s), sheer(s), s]), ds.map((s) => [sd * Do(s), sheer(s), s]), M.nonskid, { walk: true, face: [0, 1, 0] });
    // step between the side deck and the raised centre deck
    const rs = uniq([...range(S.aft, S.front, 0.3), 10.4, 10.65, 10.8]);
    K.band(rs.map((s) => [sd * Dr(s), sheer(s) - 0.01, s]), rs.map((s) => [sd * Dr(s), ridge(s), s]), M.gel2, { face: [sd, 0, 0] });

    H.wallS(S.front, 2.1, Dr(S.front), 1.8, Y.fore, 1, M.gel2);                          // front corner of the raised deck

    // ---- transom: platform, step, aft deck, bulwark
    const W = 0.2, [p1, p2] = STEP, ps = (a, b) => range(a, b, 0.3);
    const plat = (a, b, y, edge) => H.prism(
      [...ps(a, b).map((s) => [Si(s), s]), ...ps(a, b).reverse().map((s) => [edge(s), s])], y - 0.05, y, M.nonskid, { walk: true });
    plat(0, 0.2, 0.34, (s) => Do(s) - 0.03);
    plat(0.2, p1, 0.34, (s) => Do(s) - W);
    plat(p1, p2, 0.65, (s) => Do(s) - W);
    H.wallS(p1, Si(p1), Do(p1) - W, 0.28, 0.65, -1, M.gel);
    H.wallS(p2, Si(p2), Do(p2) - W, 0.6, Y.sole, -1, M.gel);
    H.wallS(0.0, Si(0), Do(0), 0.28, 0.34, -1, M.gel);
    const bs = uniq([...range(0.2, S.aft, 0.2), 0.25, 0.92, 1.27, p1 - 0.0002, p1, p2 - 0.0002, p2]);
    K.band(bs.map((s) => [sd * (Do(s) - W), stepY(s) - 0.04, s]), bs.map((s) => [sd * (Do(s) - W), sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
    K.band(bs.map((s) => [sd * (Do(s) - W), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });
    H.wallS(0.2, Do(0.2) - W, Do(0.2), 0.3, sheer(0.2), -1, M.gel);
    // inboard coaming: rises from the platform and curves into the aft beam
    const coam = [[2.12, 1.1, 0.36], [2.1, 1.22, 0.56], [2.06, 1.42, 0.9], [1.99, 1.6, 1.2], [1.87, 1.75, 1.4], [1.7, 1.86, 1.48], [1.46, 1.93, 1.48]];
    const ring = coam.map(([u, s, h], i) => {
      const a = coam[Math.max(0, i - 1)], b = coam[Math.min(coam.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nu = (0.08 * (b[1] - a[1])) / l, ns = (-0.08 * (b[0] - a[0])) / l;
      return [[-1, 0.3], [-1, h - 0.03], [-0.6, h], [0.6, h], [1, h - 0.03], [1, 0.3]].map(([k, y]) => new THREE.Vector3(sd * (u + k * nu), y, -(s + k * ns)));
    });
    K.grid(ring, M.gel2, { face: [0, 1, 0] });

    // aft end of the accommodation, with its aft-looking window
    const yA = sheer(S.aft), w = AFT_WIN;
    H.sheet(S.aft, [[1.8, Y.sole], [Do(S.aft) - 0.02, Y.sole], [Do(S.aft) - 0.02, yA], [Dr(S.aft), yA], [Dr(S.aft), ridge(S.aft)], [1.8, ridge(S.aft)]], M.gel2,
      { holes: [[[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]]] });
    H.quad([[w[0], w[2], S.aft], [w[1], w[2], S.aft], [w[1], w[3], S.aft], [w[0], w[3], S.aft]], M.hullGlass);
    const fr = (y0, y1) => K.pipe([[w[0], y0], [w[1], y0], [w[1], y1], [w[0], y1], [w[0], y0]].map(([u, y]) => [sd * u, y, S.aft + 0.01]), 0.016, M.black, { seg: 6 });
    fr(w[2], 1.13); fr(1.2, w[3]); H.box(w[0], w[1], S.aft, S.aft + 0.02, 1.13, 1.2, M.black); // opening lower pane, fixed upper pane

    // ---- daggerboard, shown fully raised as in the photographs (top about 3.4 m above the water)
    const foil = [[3.47, 7.05], [3.505, 7.15], [3.51, 7.3], [3.49, 7.5], [3.47, 7.64], [3.45, 7.5], [3.43, 7.3], [3.435, 7.15]];
    K.as(sd < 0 ? 'board0' : 'board1', () => H.prism(foil, sheer(7.4) - 0.02, 3.4, M.gel), { at: [sd * 3.47, sheer(7.4) + 0.03, 7.35], top: 3.4 });
    H.prism(rr(3.34, 3.6, 6.93, 7.76, 0.09, 4), sheer(7.4) - 0.005, sheer(7.4) + 0.03, M.gel, { holes: [rr(3.405, 3.535, 7.03, 7.66, 0.05, 3)] }); // collar round the case
    H.prism(rr(3.405, 3.535, 7.03, 7.66, 0.05, 3), sheer(7.4) - 0.004, sheer(7.4) + 0.001, M.black);
  }

  // ---- aft beam
  K.sheet(S.beam, [[-1.8, Y.under], [1.8, Y.under], [1.8, Y.sole], [1.5, 1.48], [-1.5, 1.48], [-1.8, Y.sole]], M.gel2);
  K.box(-1.48, 1.48, S.beam, 2.03, Y.sole - 0.05, 1.5, M.gel);
  // ---- bridgedeck underside and forward face
  const us = range(S.beam, S.front, 0.5);
  K.band(us.map((s) => [-A(s) - 0.01, Y.under, s]), us.map((s) => [A(s) + 0.01, Y.under, s]), M.gel, { face: [0, -1, 0] });
  K.sheet(S.front, [[-2.14, 0.8], [2.14, 0.8], [2.14, Y.fore], [-2.14, Y.fore]], M.gel2);
}

/** Aft-looking window at the end of each hull, behind the side-deck steps: |t| and y range, from the photo of the port aft cabin. */
export const AFT_WIN = [2.4, 3.2, 0.98, 1.55];
