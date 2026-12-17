// Hulls, interior hull lining, bridgedeck, decks, sugar scoops, trampolines.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import {
  C, Y, Do, Di, wl, yk, sheer, scoopTop, STEPS, stepY, wingU, uOut, tLin, houseFoot, COAM, PIT,
} from './lines.js';

const KI = 7;  // rows on the inboard side above the waterline
const NB = 5;  // rows per side below the waterline
export const HULL_WINDOWS = [[2.8, 8.2], [8.5, 11.3]];   // one dark band outside, in two lengths
export const WIN_Y = [0.88, 1.33];
const IN_Y = [0.98, 1.31];                               // the panes seen from inside are shorter

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
/** Piecewise-linear interpolation through [x, y] knots. */
export const pl = (knots) => (x) => {
  if (x <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) if (x <= knots[i][0]) {
    const [a, b] = [knots[i - 1], knots[i]];
    return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1));
  }
  return knots[knots.length - 1][1];
};

const within = (list, a, b) => list.some(([w0, w1]) => a >= w0 - 1e-6 && b <= w1 + 1e-6);

/** Front edge of the bridgedeck structure (hull plan), and of the deck overhanging it (deck plan): [|t|, s]. */
export const FRONT = [[0, 12.2], [0.43, 12.2], [1.2, 12.43], [1.45, 12.47], [2.0, 12.6], [2.3, 12.8], [2.42, 13.0]];
const LIP = [[0, 12.7], [0.43, 12.7], [1.2, 12.78], [1.45, 12.8], [2.0, 12.88], [2.3, 12.96], [2.42, 13.05]];
const inverse = (line) => pl(line.slice(1).map(([t, s]) => [s, t]));
const frontT = inverse(FRONT), lipT = inverse(LIP);
const S_LIP = 12.84;                                     // where the lip crosses the edge of the foredeck footwell

/** The window ends are raked: the sill is shifted along the hull relative to the head. */
const rake = pl([[2.3, 0], [2.8, 0.17], [8.5, 0.17], [10.6, 0], [11.3, -0.2], [11.8, 0]]);

function outLevels(sh) {
  return sh > 1.6
    ? [0.07, 0.2, 0.25, 0.56, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + sh) / 2, sh]
    : [0.04, 0.11, 0.14, 0.32, 0.5, 0.76, 0.88, 1].map((f) => f * sh);
}

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(s, f) {
  const w = wl(s), up = smooth(12.2, 12.45, s);
  // Under the bridgedeck the hull flares inboard into a "wing", then up to the bridgedeck;
  // forward of it the same face carries on up to the deck as the side of the foredeck.
  const uW = s > 12.2 ? Math.max(frontT(s), lerp(0.85, 1.2, up)) : wingU(s);
  const A = [[-w, 0], [-(w + 0.06), 0.12], [-(C - uW), Y.wing], [-(C - uW), lerp(Y.under, sheer(s), up)]];
  const brk = [0, 2 / 7, 5 / 7, 1];
  let k = 0;
  while (k < 2 && f > brk[k + 1]) k++;
  const g = (f - brk[k]) / (brk[k + 1] - brk[k]);
  let u = lerp(A[k][0], A[k + 1][0], g), y = lerp(A[k][1], A[k + 1][1], g);
  const bow = smooth(12.65, 13.05, s), stern = 1 - smooth(0.78, 1.02, s);
  if (bow > 0) { // free-standing bows: straight up to the inner deck edge
    u = lerp(u, -(w + (C - Di(s) - w) * Math.pow(f, 0.75)), bow);
    y = lerp(y, sheer(s) * f, bow);
  }
  if (stern > 0) { // sugar scoops: up to just under the transom steps
    u = lerp(u, -(w + (C - 2.15 - w) * Math.pow(f, 0.75)), stern);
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

/** Inner edge of the side deck: coaming, coachroof foot, windscreen corner, foredeck pads, bridgedeck front, bows. */
const corner = pl([[9.3, 2.62], [9.62, 2.4], [9.97, 1.85], [9.98, PIT.half]]);
function deckInner(s) {
  if (s <= 5.75) return COAM;
  if (s <= 9.3) return houseFoot(s);
  if (s <= S_LIP) return corner(s);
  if (s <= 13.05) return Math.max(PIT.half, lipT(s));
  return Di(s);
}

/** What the inside of each hull is lined with: wainscot below the windows, and the panes that open the view out. */
const LINING = {
  '-1': { wet: [[9.25, 12.2]], panes: [[4.2, 5.4], [6.0, 6.75], [9.7, 10.5]] },
  1: { wet: [[5.53, 9.25], [11.48, 12.2]], panes: [[3.5, 4.8], [5.72, 6.14], [8.65, 9.05], [9.9, 10.9]] },
};
const WAINSCOT = 0.84;

export function buildHulls(K, M) {
  const st = uniq([
    ...range(0, 14.2, 0.22), 0.42, 0.7, 0.8, 0.9, 0.97, 1.02, ...HULL_WINDOWS.flat(), 12.2, 12.32, 12.43, 12.6, 12.8, 13.05, 14.3, 14.38, 14.43,
  ]);
  const jOut = KI + 2 * NB + 1; // first outboard row above the waterline
  const jStripe = jOut + 1;     // cell between the two boot-stripe rows
  const jWin = jOut + 4;        // cell between the window-bottom and window-top rows

  for (const sd of [-1, 1]) {
    // ---- outer skin
    const P = st.map((s) => {
      const w = wl(s), kd = yk(s), row = [];
      for (let j = KI; j >= 1; j--) row.push([...inboard(s, j / KI), s]);
      for (let j = 0; j <= 2 * NB; j++) {
        const a = (Math.PI * j) / (2 * NB);
        row.push([-w * Math.cos(a), kd * Math.sin(a), s]);
      }
      outLevels(sheer(s)).forEach((y, k) => { const q = k === 4 && s > 2.3 ? s + rake(s) : s; row.push([uOut(q, y), y, q]); });
      return row.map(([u, y, q]) => new THREE.Vector3(sd * (C + u), y, -q));
    });
    const flip = sd < 0;
    const win = (i, j) => j === jWin && within(HULL_WINDOWS, st[i], st[i + 1]);
    const stripe = (i, j) => j === jStripe && st[i] > 0.9 && st[i + 1] < 12.6;
    const wet = (j) => j >= KI - 1 && j < jOut;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) || stripe(i, j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !win(i, j) && !stripe(i, j) });
    K.grid(P, M.hullGlassOut, { flip, only: win });
    fan(K, P[0], M.gel, 1);

    // ---- interior lining (outboard side of the accommodation): wainscot, panes, liner above
    const { wet: wetS, panes } = LINING[sd];
    const ls = uniq([...range(2.44, 12.2, 0.25), ...wetS.flat(), ...panes.flat()]);
    const L = ls.map((s) => {
      const top = sheer(s) - 0.08;
      return [Y.hullSole - 0.02, 0.3, WAINSCOT, IN_Y[0], IN_Y[1], (IN_Y[1] + top) / 2, top]
        .map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s));
    });
    const tiled = (i) => within(wetS, ls[i], ls[i + 1]), pane = (i, j) => j === 3 && within(panes, ls[i], ls[i + 1]);
    K.grid(L, M.oak, { flip: !flip, only: (i, j) => j < 2 && !tiled(i) });
    K.grid(L, M.liner, { flip: !flip, only: (i, j) => j >= 2 && !tiled(i) && !pane(i, j) });
    K.grid(L, M.wet, { flip: !flip, only: (i, j) => tiled(i) && !pane(i, j) });
    K.grid(L, M.pane, { flip: !flip, only: pane });
    for (const [a, b] of panes) {                          // dark frame round each pane, as on the boat
      const f = (s0, s1, y0, y1) => K.quad([[s0, y0], [s1, y0], [s1, y1], [s0, y1]].map(([s, y]) => [sd * (tLin(s, y) - 0.008), y, s]), M.black, { face: [-sd, 0, 0] });
      f(a, b, IN_Y[0] - 0.005, IN_Y[0] + 0.02); f(a, b, IN_Y[1] - 0.02, IN_Y[1] + 0.005);
      f(a, a + 0.025, IN_Y[0], IN_Y[1]); f(b - 0.025, b, IN_Y[0], IN_Y[1]);
    }

    // ---- side deck, foredeck and bow decks (one ribbon)
    const ds = uniq([...range(2.8, 14.43, 0.3), 5.75, 5.7501, 9.3, 9.62, 9.97, 9.98, S_LIP, 12.88, 12.96, 13.05, 14.36]);
    K.band(ds.map((s) => [sd * deckInner(s), sheer(s), s]), ds.map((s) => [sd * Do(s), sheer(s), s]),
      M.nonskid, { walk: true, face: [0, 1, 0] });

    // toe rail
    const tr = range(2.8, 14.3, 0.6);
    K.band(tr.map((s) => [sd * (Do(s) - 0.06), sheer(s), s]), tr.map((s) => [sd * (Do(s) - 0.045), sheer(s) + 0.035, s]), M.gel2, { face: [-sd, 0, 0] });
    K.band(tr.map((s) => [sd * (Do(s) - 0.045), sheer(s) + 0.035, s]), tr.map((s) => [sd * Do(s), sheer(s) - 0.005, s]), M.gel2, { face: [sd, 1, 0] });

    const H = K.side(sd), yA = sheer(2.8), y = Y.sole, wall = (s) => Do(s) - 0.12;

    // ---- cockpit coaming: inboard face, and its aft end
    const sA = sd < 0 ? 5.42 : 5.53;                                 // beside the berths it starts above the seat, as the alcoves run in beneath
    for (const [cs, yB] of [[range(sd < 0 ? 2.45 : 2.8, sA, 0.41), y + 0.365], [range(sA, 5.75, 0.41), y]]) {
      K.band(cs.map((s) => [sd * COAM, yB, s]), cs.map((s) => [sd * COAM, sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
    }
    if (sd < 0) { // port: smoked glass door to the owner's steps in the aft face
      const yB = sheer(2.45);
      H.sheet(2.45, [[COAM, y], [2.65, y], [2.65, yB], [COAM, yB]], M.gel2, { holes: [[[2.03, y + 0.05], [2.58, y + 0.05], [2.58, 1.8], [2.03, 1.8]]] });
      H.quad([[2.03, y + 0.05, 2.445], [2.58, y + 0.05, 2.445], [2.58, 1.8, 2.445], [2.03, 1.8, 2.445]], M.glass, { face: [0, 0, 1] });
      H.quad([[COAM, yB, 2.45], [2.65, yB, 2.45], [2.65, yA, 2.8], [COAM, yA, 2.8]], M.gel, { face: [0, 1, 0] });
      H.quad([[2.65, 1.56, 2.45], [2.65, 1.56, 2.8], [2.65, yA, 2.8], [2.65, yB, 2.45]], M.gel, { face: [1, 0, 0] });   // above the step only: the cabin is below
    } else {      // starboard: the settee's aft leg runs in front of it
      H.wallS(2.8, COAM, 2.65, y, yA, -1, M.gel);
      const yM = 1.5 + (yA - 1.5) * 0.3;                              // above the steps only: the cabin is below
      H.quad([[2.65, y, 2.3], [2.65, y, 2.45], [2.65, yM, 2.45], [2.65, 1.5, 2.3]], M.gel, { face: [1, 0, 0] });
      H.quad([[2.65, 1.56, 2.45], [2.65, 1.56, 2.8], [2.65, yA, 2.8], [2.65, yM, 2.45]], M.gel, { face: [1, 0, 0] });
    }

    // ---- teak steps from the aft deck up to the side deck; the block beside them is seat back / locker
    const y1 = 1.3, y2 = 1.6, uS = 3.22;
    H.box(2.67, uS, 2.1, 2.452, y1 - 0.05, y1, M.teak, { walk: true });
    H.wallS(2.45, 2.65, wall(2.45), y, y2, -1, M.gel);
    H.quad([[2.65, y2, 2.45], [wall(2.45), y2, 2.45], [wall(2.8), y2, 2.8], [2.65, y2, 2.8]], M.gel, { face: [0, 1, 0] });
    H.box(2.67, uS, 2.45, 2.79, y2, y2 + 0.015, M.teak, { walk: true });
    H.wallS(2.8, 2.65, wall(2.8), y2, yA, -1, M.gel);

    // ---- bulwark around the aft deck and scoops: inner face + cap
    const bs = uniq([...range(0, 2.8, 0.15), 2.45, 2.4501, ...STEPS.flatMap(([, b]) => [b, b + 1e-4])]);
    const foot = (s) => (s > 2.45 ? y2 : stepY(s) - 0.02);
    K.band(bs.map((s) => [sd * wall(s), Math.min(foot(s), sheer(s) - 0.005), s]), bs.map((s) => [sd * wall(s), sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
    K.band(bs.map((s) => [sd * wall(s), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });

    // ---- sugar-scoop steps: teak treads, white risers, steel nosing
    STEPS.forEach(([sa, sb, yy], k) => {
      const sm = (sa + sb) / 2;
      H.prism([[2.13, sa], [wall(sa), sa], [wall(sm), sm], [wall(sb), sb], [2.13, sb]], yy - 0.04, yy, M.teak, { walk: true });
      H.wallS(sb, 2.13, wall(sb), yy, k < 2 ? STEPS[k + 1][2] : y, -1, M.gel);
      if (k) H.rod([2.2, yy - 0.012, sa], [wall(sa) - 0.02, yy - 0.012, sa], 0.012, M.steel);
    });
    H.wallS(0, 2.13, wall(0), 0.2, 0.31, -1, M.gel);

    // ---- lifelines: stanchions, two wires, pulpit with its teak seat
    const posts = [2.95, 4.7, 6.45, 8.2, 9.95, 11.7, 13.1];
    const top = posts.map((s) => [sd * (Do(s) - 0.08), sheer(s) + 0.62, s]);
    posts.forEach((s, i) => K.rod([top[i][0], sheer(s), s], top[i], 0.0135, M.steel));
    const bowPt = [sd * 2.9, sheer(14.3) + 0.62, 14.26], inner = [sd * (Di(13.5) + 0.08), sheer(13.5) + 0.62, 13.5];
    const outer = [sd * (Do(13.5) - 0.08), sheer(13.5) + 0.62, 13.5];
    for (const p of [bowPt, inner, outer]) K.rod([p[0], sheer(p[2]), p[2]], p, 0.0135, M.steel);
    K.pipe([outer, bowPt, inner], 0.0135, M.steel);
    H.prism([[2.66, 13.52], [3.12, 13.52], [2.94, 14.15], [2.84, 14.15]], sheer(13.8) + 0.4, sheer(13.8) + 0.425, M.tableTop);
    for (const dy of [0, 0.31]) K.pipe([...top, outer].map(([t, yy, s]) => [t, yy - dy, s]), 0.004, M.steel);
    // pushpit at the top of the transom steps
    K.pipe([[sd * (Do(2.2) - 0.06), sheer(2.2), 2.2], [sd * (Do(2.0) - 0.06), sheer(2) + 0.62, 1.95], [sd * (Do(1.2) - 0.06), 1.95, 1.15], [sd * (Do(1.1) - 0.06), sheer(1.15), 1.15]], 0.0135, M.steel);
    K.pipe([top[0], [sd * (Do(2.0) - 0.06), sheer(2) + 0.62, 1.95]], 0.004, M.steel);
  }

  // ---- aft deck and cockpit (teak, one level)
  const as = [0.965, 1.2, 1.5, 1.8, 2.1, 2.45];
  K.prism([
    [2.13, 0.965], ...as.map((s) => [Do(s) - 0.12, s]), [2.65, 2.45], [2.65, 2.33], [1.2, 2.33], [1.2, 5.75],           // the berth heads pass beneath the seats either side
    [-COAM, 5.75], [-COAM, 5.44], [-1.14, 5.44], [-1.14, 2.45], [-2.65, 2.45],
    ...as.slice().reverse().map((s) => [-(Do(s) - 0.12), s]), [-2.13, 0.965],
  ], Y.sole - 0.05, Y.sole, M.teak, { walk: true });

  // ---- bridgedeck: underside, forward face, aft face
  const us = [0.8, 4, 8.8, 9.25, 12.2];
  K.band(us.map((s) => [-wingU(s), Y.under, s]), us.map((s) => [wingU(s), Y.under, s]), M.gel, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) for (let i = 0; i < FRONT.length - 1; i++) {   // raked front, from the structure up to the overhanging deck
    const [[t0, s0], [t1, s1]] = [FRONT[i], FRONT[i + 1]], a = LIP[i], b = LIP[i + 1];
    const y0 = i < 2 ? Y.wing : 1.5;
    K.quad([[sd * t0, y0, s0], [sd * t1, y0, s1], [sd * b[0], sheer(b[1]) - 0.1, b[1]], [sd * a[0], sheer(a[1]) - 0.1, a[1]]], M.gel2);
    K.quad([[sd * a[0], sheer(a[1]) - 0.1, a[1]], [sd * b[0], sheer(b[1]) - 0.1, b[1]], [sd * b[0], sheer(b[1]), b[1]], [sd * a[0], sheer(a[1]), a[1]]], M.gel2);
  }
  K.sheet(0.8, [[-2.15, 0.3], [-1.1, Y.wing], [-1.1, Y.under], [1.1, Y.under], [1.1, Y.wing], [2.15, 0.3], [2.15, Y.sole - 0.02], [-2.15, Y.sole - 0.02]], M.gel2);

  // ---- foredeck forward of the footwell
  const FT = [-1.72, -1.45, -1.2, -0.43, 0.43, 1.2, 1.45, 1.72];
  const fs = pl(LIP);
  K.band(FT.map((t) => [t, sheer(PIT.s1), PIT.s1]), FT.map((t) => [t, sheer(fs(Math.abs(t))), fs(Math.abs(t))]), M.nonskid, { walk: true, face: [0, 1, 0] });

  // ---- trampolines, longeron, crossbeam, bowsprit
  const yN = (s) => sheer(s) - 0.07;
  for (const sd of [-1, 1]) {
    const ts = [12.66, 12.7, 12.75, 12.8, 12.88, 12.96, 13.05, 13.3, 13.6, 13.94];     // laced 4 cm in under the deck edge
    K.band(ts.map((s) => [sd * 0.3, yN(s), s]), ts.map((s) => [sd * (s < 13.05 ? Math.min(lipT(s + 0.04), Di(s) - 0.02) : Di(s) - 0.02), yN(s), s]), M.net, { walk: true, face: [0, 1, 0] });
    K.box(sd * 0.17, sd * 0.33, 12.6, 14.0, yN(13) - 0.14, yN(13) + 0.02, M.gel, { walk: true });           // longeron rails
    K.rod([sd * 0.25, sheer(14.07) + 0.02, 14.07], [0, sheer(14.07) + 0.42, 14.2], 0.02, M.steel);           // forestay dolphin striker
  }
  K.box(-0.17, 0.17, 12.6, 14.0, yN(13) - 0.12, yN(13) - 0.02, M.gel, { walk: true });
  K.rod([-2.75, sheer(14.07) - 0.07, 14.07], [2.75, sheer(14.07) - 0.07, 14.07], 0.1, M.gel, { seg: 14 });
  K.rod([0, sheer(14) - 0.06, 12.6], [0, sheer(14) + 0.02, 14.93], 0.055, M.alu, { seg: 12 });
}
