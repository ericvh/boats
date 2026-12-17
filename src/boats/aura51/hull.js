// Hulls, interior hull lining, bridgedeck, side decks, sugar scoops, trampolines.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { C, Y, Do, Di, wl, yk, sheer, scoopTop, stepY, uOut, tLin } from './lines.js';

const KI = 7;  // rows on the inboard side above the waterline
const NB = 5;  // rows per side below the waterline
export const HULL_WINDOWS = [[3.3, 7.9], [8.15, 12.0]];
/** Companionway from the aft deck down to each aft cabin: |t| range, forward end, and its sill above the cockpit sole. */
export const ENTRY = { u0: 2.26, u1: 2.8, s0: 2.45, s1: 3.53, sill: 0.1 };
export const WIN_Y = [1.0, 1.5];   // tinted band outside; inside, only the upper part is open
const WIN_IN = 1.22;

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);

const inWindow = (a, b) => HULL_WINDOWS.some(([w0, w1]) => a >= w0 - 1e-6 && b <= w1 + 1e-6);

function outLevels(sh) {
  return sh > 1.75
    ? [0.06, 0.3, 0.58, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + sh) / 2, sh]
    : [0.035, 0.17, 0.33, 0.49, 0.72, 0.86, 1].map((f) => f * sh);
}

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(s, f) {
  const w = wl(s);
  // Under the bridgedeck the hull flares inboard into a "wing", then up to the bridgedeck.
  const A = [[-w, 0], [-(w + 0.1), Y.wing - 0.12], [-(C - 1.25), Y.wing], [-(C - 1.2), Y.under]];
  const brk = [0, 3 / 7, 5 / 7, 1];
  let k = 0;
  while (k < 2 && f > brk[k + 1]) k++;
  const g = (f - brk[k]) / (brk[k + 1] - brk[k]);
  let u = lerp(A[k][0], A[k + 1][0], g), y = lerp(A[k][1], A[k + 1][1], g);
  const bow = smooth(12.45, 12.85, s), stern = 1 - smooth(0.8, 1.05, s);
  if (bow > 0) { // free-standing bows: straight up to the inner deck edge
    u = lerp(u, -(w + (C - Di(s) - w) * Math.pow(f, 0.75)), bow);
    y = lerp(y, sheer(s) * f, bow);
  }
  if (stern > 0) { // sugar scoops: up to just under the transom steps
    u = lerp(u, -(w + (C - 2.2 - w) * Math.pow(f, 0.75)), stern);
    y = lerp(y, scoopTop(s) * f, stern);
  }
  return [u, y];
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

function deckInner(s) {
  if (s < 5.74) return 2.05;                                  // cockpit coaming
  if (s <= 9.75) return 2.76;                                 // foot of the saloon sides
  if (s <= 9.9) return lerp(2.76, 2.6, (s - 9.75) / 0.15);    // windscreen corner
  if (s <= 10.5) return lerp(2.6, 0.9, (s - 9.9) / 0.6);      // windscreen
  if (s <= 12.8) return 0;                                    // full-width foredeck
  return Di(s);                                               // bows
}

export function buildHulls(K, M) {
  const st = uniq([
    ...range(0.05, 15.45, 0.22), 0.3, 0.55, 0.8, 1.05, ...HULL_WINDOWS.flat(), 12.45, 12.85, 15.2, 15.35, 15.5,
  ]);
  const jOut = KI + 2 * NB + 1; // first outboard row above the waterline
  const jWin = jOut + 3;        // cell between the window-bottom and window-top rows

  for (const sd of [-1, 1]) {
    // ---- outer skin
    const P = st.map((s) => {
      const w = wl(s), kd = yk(s), row = [];
      for (let j = KI; j >= 1; j--) row.push(inboard(s, j / KI));
      for (let j = 0; j <= 2 * NB; j++) {
        const a = (Math.PI * j) / (2 * NB);
        row.push([-w * Math.cos(a), kd * Math.sin(a)]);
      }
      for (const y of outLevels(sheer(s))) row.push([uOut(s, y), y]);
      return row.map(([u, y]) => new THREE.Vector3(sd * (C + u), y, -s));
    });
    const flip = sd < 0;
    const win = (i, j) => j === jWin && inWindow(st[i], st[i + 1]);
    const wet = (j) => j >= KI - 1 && j < jOut;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !win(i, j) });
    K.grid(P, M.hullGlass, { flip, only: win });
    fan(K, P[0], M.gel, 1);

    // ---- interior lining (outboard side of the accommodation)
    const ls = uniq([...range(2.45, 13.05, 0.25), ...HULL_WINDOWS.flat()]);
    const L = ls.map((s) => {
      const top = sheer(s) - 0.1;
      return [0.02, 0.35, 0.7, WIN_IN, WIN_Y[1], (WIN_Y[1] + top) / 2, top]
        .map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s));
    });
    K.grid(L, M.liner, { flip: !flip, only: (i, j) => !(j === 3 && inWindow(ls[i], ls[i + 1])) });
    // oak trim rails above and below the window line, as in the cabins
    for (const [y0, y1] of [[1.08, 1.16], [1.56, 1.64]]) {
      K.band(ls.map((s) => [sd * (tLin(s, y0) - 0.012), y0, s]), ls.map((s) => [sd * (tLin(s, y1) - 0.012), y1, s]), M.oak, { face: [-sd, 0, 0] });
    }

    // ---- side deck, foredeck and bow decks (one ribbon)
    const ds = uniq([...range(2.45, 15.5, 0.3), ENTRY.s1, 5.74, 5.7401, 9.75, 9.9, 10.5, 10.5001, 12.8, 12.8001]);
    const deck = (from, to, uIn, uOut) => {
      const ss = ds.filter((s) => s >= from - 1e-6 && s <= to + 1e-6);
      K.band(ss.map((s) => [sd * uIn(s), sheer(s), s]), ss.map((s) => [sd * uOut(s), sheer(s), s]), M.nonskid, { walk: true, face: [0, 1, 0] });
    };
    deck(ENTRY.s0, ENTRY.s1, deckInner, () => ENTRY.u0);        // either side of the aft-cabin companionway
    deck(ENTRY.s0, ENTRY.s1, () => ENTRY.u1, Do);
    deck(ENTRY.s1, 15.5, deckInner, Do);

    // cockpit coaming: inboard face
    const cs = range(2.45, 5.74, 0.47);
    K.band(cs.map((s) => [sd * 2.05, Y.sole, s]), cs.map((s) => [sd * 2.05, sheer(s), s]), M.gel, { face: [-sd, 0, 0] });

    // aft end of the coaming, open from the sill to the deck where the companionway to the aft cabin cuts through its edge
    const yA = sheer(2.45), uA = Do(2.45) - 0.14, yS = Y.sole + ENTRY.sill, H = K.side(sd);
    H.sheet(2.45, [[2.05, Y.sole], [uA, Y.sole], [uA, yA], [ENTRY.u1, yA], [ENTRY.u1, yS], [ENTRY.u0, yS], [ENTRY.u0, yA], [2.05, yA]], M.gel2);

    // one triangular teak step in the corner, on a stainless leg, up to the side deck
    H.prism([[3.0, 2.44], [3.45, 1.95], [Do(1.95) - 0.15, 1.95], [Do(2.44) - 0.15, 2.44]], Y.sole + 0.4, Y.sole + 0.43, M.teak, { walk: true });
    H.rod([3.4, Y.sole, 2.12], [3.4, Y.sole + 0.4, 2.12], 0.022, M.steel);

    // bulwark around the aft deck and scoops: inner face + cap
    const bs = uniq([...range(0.05, 2.45, 0.15), 0.55, 0.5501, 0.85, 0.8501, 1.15, 1.1501]);
    K.band(bs.map((s) => [sd * (Do(s) - 0.14), stepY(s) - 0.03, s]), bs.map((s) => [sd * (Do(s) - 0.14), sheer(s), s]),
      M.gel, { face: [-sd, 0, 0] });
    K.band(bs.map((s) => [sd * (Do(s) - 0.14), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]),
      M.gel, { face: [0, 1, 0] });

    // sugar-scoop steps
    const steps = [[0.05, 0.55, 0.45], [0.55, 0.85, 0.67], [0.85, 1.15, 0.88]];
    steps.forEach(([sa, sb, y], k) => {
      const sm = (sa + sb) / 2;
      H.prism([[2.2, sa], [Do(sa) - 0.14, sa], [Do(sm) - 0.14, sm], [Do(sb) - 0.14, sb], [2.2, sb]],
        y - 0.05, y, M.teak, { walk: true });
      const yUp = k < 2 ? steps[k + 1][2] : Y.sole;
      H.wallS(sb, 2.2, Do(sb) - 0.14, y, yUp, -1, M.gel);
    });

    // lifelines
    const posts = [2.6, 4.4, 6.2, 8.0, 9.8, 11.6, 13.2, 14.6];
    const top = posts.map((s) => [sd * (Do(s) - 0.07), sheer(s) + 0.62, s]);
    posts.forEach((s, i) => K.rod([top[i][0], sheer(s), s], top[i], 0.014, M.steel));
    const bowPt = [sd * 2.92, sheer(15.42) + 0.62, 15.42];
    K.rod([bowPt[0], sheer(15.42), 15.42], bowPt, 0.014, M.steel);
    const inner = [sd * (Di(14.6) + 0.07), sheer(14.6) + 0.62, 14.6];
    K.rod([inner[0], sheer(14.6), 14.6], inner, 0.014, M.steel);
    K.pipe([...top.slice(-1), bowPt, inner], 0.014, M.steel);
    K.pipe([...top, bowPt], 0.005, M.steel);
    K.pipe([...top, bowPt].map(([t, y, s]) => [t, y - 0.3, s]), 0.005, M.steel);
  }

  // ---- aft deck (teak, one level with the cockpit)
  const as = [1.15, 1.4, 1.7, 2.0, 2.2, 2.45];
  K.prism([
    [2.2, 1.15], ...as.map((s) => [Do(s) - 0.14, s]), ...as.slice().reverse().map((s) => [-(Do(s) - 0.14), s]),
    [-2.2, 1.15], [-2.2, 1.54], [2.2, 1.54],
  ], Y.sole - 0.06, Y.sole, M.teak, { walk: true });

  // ---- bridgedeck: underside, forward and aft faces, aft beam
  K.quad([[-1.2, Y.under, 0.82], [1.2, Y.under, 0.82], [1.2, Y.under, 12.8], [-1.2, Y.under, 12.8]], M.gel, { face: [0, -1, 0] });
  const yF = sheer(12.8);
  const yW = Y.wing - 0.12;
  K.sheet(12.8, [[-2.1, yW], [-1.25, Y.wing], [-1.2, Y.under], [1.2, Y.under], [1.25, Y.wing], [2.1, yW], [2.1, yF], [-2.1, yF]], M.gel2);
  K.sheet(0.82, [[-2.2, yW], [-1.25, Y.wing], [-1.2, Y.under], [1.2, Y.under], [1.25, Y.wing], [2.2, yW], [2.2, Y.sole], [-2.2, Y.sole]], M.gel2);
  K.box(-2.2, 2.2, 0.82, 1.54, Y.sole - 0.06, Y.sole, M.gel, { walk: true });

  // ---- trampoline, longeron, crossbeam, bowsprit
  const ts = range(12.86, 14.95, 0.3);
  K.band(ts.map((s) => [-(Di(s) - 0.03), sheer(s) - 0.06, s]), ts.map((s) => [Di(s) - 0.03, sheer(s) - 0.06, s]),
    M.net, { walk: true, face: [0, 1, 0] });
  K.rod([0, sheer(12.8) - 0.05, 12.8], [0, sheer(15.2) - 0.05, 15.2], 0.1, M.gel, { seg: 12 });
  K.rod([-2.8, sheer(15.1) - 0.05, 15.1], [2.8, sheer(15.1) - 0.05, 15.1], 0.09, M.alu, { seg: 12 });
  K.rod([0, sheer(15.1), 15.1], [0, sheer(15.1) + 0.22, 16.0], 0.05, M.alu);
}
