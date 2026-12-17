// Hulls, side decks, raised foredeck edge, bridgedeck, transoms, trampoline,
// daggerboards and guard rails.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { C, S, Y, Do, Di, Si, A, Dr, wl, yk, sheer, ridge, STEP, stepY, flare, uOut, tOut, tLin } from './lines.js';

const KI = 8;             // rows on the inboard side above the waterline
const NB = 5;             // rows per side below the waterline
export const WIN_Y = [1.0, 1.42];
const BAND = [3.4, 11.1]; // full-height part of the dark window band; its slanted ends run to 3.2 and 11.35 (side photo)
/** Where the band is real glazing. Opening ports at s 4.05, 5.7, 8.7 and 10.2 show in the side photo; lengths are estimated. */
export const WINDOWS = {
  [-1]: [[3.5, 4.9], [5.45, 6.0], [7.95, 8.5], [9.35, 10.75]],
  [1]: [[3.65, 4.2], [5.45, 6.4], [9.35, 10.75]],
};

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
      for (let j = KI; j >= 1; j--) { const [t, y] = inboard(s, j > 1 ? (j - 1) / (KI - 1) : 0.1); row.push([t - C, y]); }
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
    K.grid(P, M.hullGlass, { flip, only: glazed });
    K.grid(P, M.darkGlass, { flip, only: (i, j) => band(i, j) && !glazed(i, j) });
    fan(K, P[0], M.gel, 1);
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
      // black-framed opening port in each window
      const m = b - a > 1 ? a + 0.35 : (a + b) / 2, w = 0.2, f = (s, y) => [sd * (tOut(s, y) - 0.03), y, s];
      K.pipe([f(m - w, 1.09), f(m + w, 1.09), f(m + w, 1.33), f(m - w, 1.33), f(m - w, 1.09)], 0.012, M.black, { seg: 6 });
    }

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
    K.pipe([[2.5, 1.94], [3.22, 1.94], [3.22, 2.63], [2.5, 2.63], [2.5, 1.94]].map(([u, s]) => [sd * u, Y.sole + 0.001, s]), 0.003, M.black, { seg: 5 }); // engine hatch in the aft deck (442 deck plan)
    H.rod([Do(1.1) - W - 0.03, 0.75, 1.1], [Do(1.1) - W - 0.03, 1.05, 1.1], 0.016, M.steel);               // transom shower
    // inboard coaming: rises from the platform and curves into the aft beam
    const coam = [[2.12, 1.1, 0.36], [2.1, 1.22, 0.56], [2.06, 1.42, 0.9], [1.99, 1.6, 1.2], [1.87, 1.75, 1.4], [1.7, 1.86, 1.48], [1.46, 1.93, 1.48]];
    const ring = coam.map(([u, s, h], i) => {
      const a = coam[Math.max(0, i - 1)], b = coam[Math.min(coam.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nu = (0.08 * (b[1] - a[1])) / l, ns = (-0.08 * (b[0] - a[0])) / l;
      return [[-1, 0.3], [-1, h - 0.03], [-0.6, h], [0.6, h], [1, h - 0.03], [1, 0.3]].map(([k, y]) => new THREE.Vector3(sd * (u + k * nu), y, -(s + k * ns)));
    });
    K.grid(ring, M.gel2, { face: [0, 1, 0] });
    for (const s of [1.4, 2.5]) H.box(Do(s) - 0.14, Do(s) - 0.07, s - 0.13, s + 0.13, sheer(s) - 0.01, sheer(s) + 0.05, M.steel); // cleats

    // steps up to the side deck: two open treads standing in front of the aft window (photos of hull no. 1)
    const uw = (s) => Do(s) - W, rise = (sheer(S.aft) - Y.sole) / 3;
    [[2.67, 1], [2.89, 2]].forEach(([s, k]) => {
      const y = Y.sole + rise * k;
      H.box(2.46, uw(s), s, S.aft - (k === 1 ? 0 : 0.002), y - 0.05, y, M.gel); H.floor(2.46, uw(s), s, S.aft, y + 0.002, M.nonskid);
    });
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
    H.box(3.36, 3.58, 6.95, 7.74, sheer(7.4) - 0.005, sheer(7.4) + 0.03, M.gel);

    // ---- guard rails
    const posts = [3.3, 4.75, 6.6, 8.4, 10.2, 12.0];
    const base = (s) => [sd * (Do(s) - 0.07), sheer(s), s];
    const up = (s, h) => { const b = base(s); return [b[0], b[1] + h, b[2]]; };
    posts.forEach((s) => K.rod(base(s), up(s, 0.64), 0.013, M.black));
    const pO = 13.5, pI = 12.9;
    for (const h of [0.64, 0.34]) K.pipe([...posts.map((s) => up(s, h)), up(pO, h)], 0.004, M.steel);
    const inn = (s, h) => [sd * (Di(s) + 0.06), sheer(s) + h, s];
    K.pipe([base(pI), up(pI, 0.64), up(pO, 0.64), inn(pO, 0.64), inn(pI, 0.64), inn(pI, 0)], 0.014, M.black);
    K.rod(base(pO), up(pO, 0.64), 0.014, M.black); K.rod(inn(pO, 0), inn(pO, 0.64), 0.014, M.black);
    // "mermaid seat" in the pulpit
    H.prism([[Di(pI) + 0.06, pI], [Do(pI) - 0.07, pI], [Do(pI + 0.36) - 0.07, pI + 0.36], [Di(pI + 0.36) + 0.06, pI + 0.36]], sheer(13) + 0.36, sheer(13) + 0.41, M.gel);
  }

  // ---- aft beam
  K.sheet(S.beam, [[-1.8, Y.under], [1.8, Y.under], [1.8, Y.sole], [1.5, 1.48], [-1.5, 1.48], [-1.8, Y.sole]], M.gel2);
  K.box(-1.48, 1.48, S.beam, 2.03, Y.sole - 0.05, 1.5, M.gel);
  for (const sd of [-1, 1]) { // davits
    K.rod([sd * 0.95, 1.4, 1.87], [sd * 0.95, 1.78, 1.1], 0.06, M.gel, { seg: 12 });
    K.rod([sd * 0.95, 1.78, 1.1], [sd * 0.95, 1.88, 0.1], 0.06, M.gel, { seg: 12, r2: 0.045 });
    K.rod([sd * 0.95, 1.84, 0.25], [sd * 0.95, 1.55, 0.25], 0.012, M.rope);
  }

  // ---- bridgedeck underside and forward face
  const us = range(S.beam, S.front, 0.5);
  K.band(us.map((s) => [-A(s) - 0.01, Y.under, s]), us.map((s) => [A(s) + 0.01, Y.under, s]), M.gel, { face: [0, -1, 0] });
  K.sheet(S.front, [[-2.14, 0.8], [2.14, 0.8], [2.14, Y.fore], [-2.14, Y.fore]], M.gel2);

  // ---- one full-width trampoline, the centre beam beneath it and the forward crossbeam
  const yN = 1.83, ts = range(S.front - 0.03, S.cross - 0.1, 0.3); // laced edge tucked just under the decks, so one can walk on and off
  K.band(ts.map((s) => [-(Di(s) + 0.01), yN, s]), ts.map((s) => [Di(s) + 0.01, yN, s]), M.net, { walk: true, face: [0, 1, 0] });
  K.rod([0, 1.66, S.front], [0, 1.66, S.cross], 0.1, M.black, { seg: 12 });
  K.rod([0, 1.66, S.cross], [0, 1.7, 15.09], 0.085, M.black, { seg: 12, r2: 0.05 });
  K.rod([-2.68, 1.62, S.cross], [2.68, 1.62, S.cross], 0.1, M.black, { seg: 14 });
  for (const sd of [-1, 1]) K.rod([0, 1.69, 15.0], [sd * 2.74, 0.95, 13.95], 0.005, M.steel);
}

/** Aft-looking window at the end of each hull, behind the side-deck steps: |t| and y range, from the photo of the port aft cabin. */
export const AFT_WIN = [2.4, 3.2, 0.98, 1.55];
