// Hulls, interior hull lining, bridgedeck, decks, sugar scoops, trampolines.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import {
  SPEC, C, Y, Do, Di, wl, yk, sheer, scoopTop, STEPS, stepY, wingU, uOut, tOut, tLin, houseFoot, COAM, PIT,
} from './lines.js';
import { tube, plate, rounded, cleat, block, decal } from './parts.js';
import { fin, RUDDER } from '../cruisingcat50/util.js';

const KI = 9;  // rows on the inboard side above the waterline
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

/** Rows up the topsides: dark band at the waterline, white gap, blue line (exterior photos 4, 6 and 7), then the window band. */
function outLevels(sh) {
  const low = [[0.12, 0.36], [0.195, 0.57], [0.25, 0.73]].map(([y, f]) => Math.min(y, f * sh));
  return sh > 1.6
    ? [...low, 0.56, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + sh) / 2, sh]
    : [...low, ...[0.14, 0.35, 0.6, 0.8, 1].map((f) => lerp(low[2], sh, f))];
}

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(s, f) {
  const w = wl(s), up = smooth(12.2, 12.45, s);
  // Under the bridgedeck the hull flares inboard into a "wing", then up to the bridgedeck;
  // forward of it the same face carries on up to the deck as the side of the foredeck.
  const uW = s > 12.2 ? Math.max(frontT(s), lerp(0.85, 1.2, up)) : wingU(s);
  const A = [[-w, 0], [-(w + 0.06), 0.12], [-(C - uW), Y.wing], [-(C - uW), lerp(Y.under, sheer(s), up)]];
  const brk = [0, 2 / KI, 5 / KI, 1];
  let k = 0;
  while (k < 2 && f > brk[k + 1]) k++;
  const g = (f - brk[k]) / (brk[k + 1] - brk[k]);
  let u = lerp(A[k][0], A[k + 1][0], g), y = lerp(A[k][1], A[k + 1][1], g);
  const bow = smooth(12.65, 13.05, s), stern = 1 - smooth(0.78, 1.02, s);
  if (bow > 0) { // free-standing bows: straight up to the inner deck edge
    const sh = sheer(s), n = Math.min(KI - 1, Math.floor(f * KI + 1e-6)), R = [0, 0.06, 0.12, 0.195, 0.25, ...[0.2, 0.4, 0.6, 0.8, 1].map((q) => lerp(0.25, sh, q))], yb = lerp(R[n], R[n + 1], f * KI - n);
    u = lerp(u, -(w + (C - Di(s) - w) * Math.pow(yb / sh, 0.75)), bow);   // rows fall on the dark band and the blue line
    y = lerp(y, yb, bow);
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
    ...range(0, 14.2, 0.22), 13.2, 0.42, 0.7, 0.8, 0.9, 0.97, 1.02, ...HULL_WINDOWS.flat(), 12.2, 12.32, 12.43, 12.6, 12.8, 13.05, 14.3, 14.38, 14.43,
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
    const stripe = (i, j) => j === jStripe && st[i + 1] <= 13.2001;
    const wet = (j) => j >= KI - 2 && j < jOut, lineIn = (i, j) => j === KI - 4 && st[i] > 13.04;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, M.stripe, { flip, only: (i, j) => stripe(i, j) || lineIn(i, j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !win(i, j) && !stripe(i, j) && !lineIn(i, j) });
    K.grid(P, M.hullGlassOut, { flip, only: win });
    fan(K, P[0], M.gel, 1);
    fin(K, sd * C, { root: [5.9, 9.25], tip: [6.1, 8.65], y0: -0.5, y1: -SPEC.draft, thick: 0.27 }, M.antifoul);
    fin(K, sd * C, { root: [0.68, 1.3], tip: [0.78, 1.28], y0: -0.2, y1: -1.1, thick: 0.075, corners: RUDDER }, M.antifoul);
    topsides(K, M, sd);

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
    for (const [a, b] of panes) windowInside(K, M, sd, a, b);
    // warm light strip along the foot of the hull side (interior photos 32 and 35), and the joints of the lining panels
    for (const [a, b] of sd < 0 ? [[2.84, 5.8]] : [[2.99, 5.5], [9.8, 11.46]]) {
      const ss = range(a, b, 0.45), q = (s, y) => [sd * (tLin(s, y) - 0.006), y, s];
      for (let i = 0; i + 1 < ss.length; i++) decal(K, M, 'glow', [q(ss[i], Y.hullSole), q(ss[i + 1], Y.hullSole), q(ss[i + 1], 0.1), q(ss[i], 0.1)], [-sd, 0, 0]);
    }
    for (const s of sd < 0 ? [3.3, 5.0] : [3.3, 5.05, 10.95]) {
      const q = (d, y) => [sd * (tLin(s, y) - 0.004), y, s + d]; K.quad([q(0, 0.9), q(0.004, 0.9), q(0.004, 1.52), q(0, 1.52)], M.dim, { face: [-sd, 0, 0] });
    }

    // ---- side deck, foredeck and bow decks (one ribbon)
    const ds = uniq([...range(2.8, 14.43, 0.3), 5.75, 5.7501, 9.3, 9.62, 9.97, 9.98, S_LIP, 12.88, 12.96, 13.05, 14.36]);
    K.band(ds.map((s) => [sd * deckInner(s), sheer(s), s]), ds.map((s) => [sd * Do(s), sheer(s), s]),
      M.gel, { walk: true, face: [0, 1, 0] });
    // moulded non-skid in panels, with smooth margins between them (design photo 2)
    const inner = (s) => (s < 5.75 ? (sd < 0 ? 2.74 : 3.08) : s < 9.9 ? houseFoot(Math.min(s, 9.3)) + 0.08 : s < 12.2 ? 2.16 : Math.max(2.16, (s > 12.8 ? Di(Math.max(s, 12.9)) : 2.16) + 0.08));
    for (const [a, b] of [[2.96, 4.16], [4.21, 5.66], [5.71, 7.3], [7.35, 9.15], [9.2, 10.4], [10.45, 11.75], [11.8, 13.3]]) {
      const ps = range(a, b, 0.3);
      K.band(ps.map((s) => [sd * inner(s), sheer(s) + 0.004, s]), ps.map((s) => [sd * (Do(s) - 0.19), sheer(s) + 0.004, s]), M.nonskid, { face: [0, 1, 0] });
    }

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

    // ---- sugar-scoop steps: teak treads let into white mouldings, with a rounded white nose and margin (photo 6)
    STEPS.forEach(([sa, sb, yy], k) => {
      const sm = (sa + sb) / 2;
      H.prism([[2.13, sa], [wall(sa), sa], [wall(sm), sm], [wall(sb), sb], [2.13, sb]], yy - 0.04, yy, M.teak, { walk: true });
      H.wallS(sb, 2.13, wall(sb), yy, k < 2 ? STEPS[k + 1][2] : y, -1, M.gel);
      H.rbox(2.128, wall(sa) - 0.004, sa - 0.003, sa + 0.05, yy - 0.045, yy + 0.004, M.gel, 0.012, { seg: 1 });
      H.box(2.128, 2.172, sa + 0.05, sb, yy - 0.04, yy + 0.004, M.gel);
      if (k === 1) { H.rod([2.62, yy, sm], [2.62, yy + 0.004, sm], 0.04, M.steel, { seg: 10 }); H.rod([2.62, yy + 0.004, sm], [2.62, yy + 0.005, sm], 0.026, M.black, { seg: 8 }); }   // drain
    });
    if (sd < 0) H.rbox(2.72, 3.0, 0.1, 0.36, 0.34, 0.352, M.white, 0.01, { seg: 1 });   // shower locker lid on the bottom port step
    else {                                     // swim ladder, folded up at the inboard edge of the bottom starboard step (photo 6)
      for (const u of [2.2, 2.46]) { H.rod([u, 0.344, 0.07], [u, 0.96, 0.03], 0.013, M.steel, { seg: 6 }); H.box(u - 0.02, u + 0.02, 0.05, 0.11, 0.344, 0.36, M.steel); }
      H.rod([2.2, 0.96, 0.03], [2.46, 0.96, 0.03], 0.013, M.steel, { seg: 6 });
      for (const yy of [0.52, 0.68, 0.84]) H.box(2.21, 2.45, 0.02, 0.1, yy, yy + 0.022, M.dim);
    }
    H.wallS(0, 2.13, wall(0), 0.2, 0.31, -1, M.gel);

    // ---- lifelines: stanchions on their bases, two wires, pulpit with its teak seat
    const posts = [2.95, 4.7, 6.45, 8.2, 9.95, 11.7, 13.1];
    const top = posts.map((s) => [sd * (Do(s) - 0.08), sheer(s) + 0.62, s]);
    const base = (u, s) => { K.rod([u, sheer(s), s], [u, sheer(s) + 0.012, s], 0.034, M.steel, { seg: 8 }); K.rod([u, sheer(s) + 0.012, s], [u, sheer(s) + 0.06, s], 0.02, M.steel, { seg: 8, r2: 0.015 }); };
    posts.forEach((s, i) => { K.rod([top[i][0], sheer(s), s], top[i], 0.0135, M.steel, { seg: 7 }); base(top[i][0], s); });
    const yP = sheer(13.7), bowPt = [sd * 2.9, yP + 0.6, 14.24], inn = [sd * (Di(13.5) + 0.08), yP, 13.5], out = [sd * (Do(13.45) - 0.08), yP, 13.45];
    tube(K, [inn, [inn[0], yP + 0.56, 13.56], [bowPt[0] - sd * 0.06, yP + 0.6, 14.12], [bowPt[0], yP, 14.24]], 0.0135, M.steel, { seg: 7, bend: 0.2 });   // the hoop over the bow seat (exterior photos 17 and 18)
    tube(K, [out, [out[0], yP + 0.56, 13.5], [bowPt[0] + sd * 0.05, yP + 0.58, 14.1]], 0.0135, M.steel, { seg: 7, bend: 0.2 });
    for (const [u, s] of [[inn[0], 13.5], [out[0], 13.45], [bowPt[0], 14.24]]) base(u, s);
    H.prism([[2.64, 13.56], [3.1, 13.56], [2.95, 14.12], [2.83, 14.12]], yP + 0.4, yP + 0.42, M.tableTop);
    for (const dy of [0, 0.31]) K.pipe([...top, [out[0], yP + 0.56, 13.5]].map(([u, yy, s]) => [u, yy - dy, s]), 0.004, M.steel, { seg: 4 });
    // pushpit at the top of the transom steps
    tube(K, [[sd * (Do(2.2) - 0.06), sheer(2.2), 2.2], [sd * (Do(2.0) - 0.06), sheer(2) + 0.6, 1.95], [sd * (Do(1.2) - 0.06), 1.95, 1.15], [sd * (Do(1.1) - 0.06), sheer(1.15), 1.15]], 0.0135, M.steel, { seg: 7, bend: 0.16 });
    K.pipe([top[0], [sd * (Do(2.0) - 0.06), sheer(2) + 0.6, 1.95]], 0.004, M.steel, { seg: 4 });
    // blocks for the gennaker sheet hung on the wires, mooring cleats, deck fillers
    for (const s of [3.0, 4.75]) { const u = sd * (Do(s) - 0.09); K.rod([u, sheer(s) + 0.14, s + 0.05], [u, sheer(s) + 0.62, s + 0.05], 0.003, M.rope, { seg: 4 }); block(K, M, u, sheer(s) + 0.1, s + 0.05, 0.045); K.rod([u, sheer(s), s + 0.05], [u, sheer(s) + 0.06, s + 0.05], 0.008, M.steel, { seg: 6 }); }
    for (const s of [2.55, 8.8, 13.3]) cleat(K, M, sd * (Do(s) - 0.13), sheer(s) + 0.002, s);
    for (const s of sd < 0 ? [8.45] : [7.6, 8.75]) { K.rod([sd * 3.62, sheer(s), s], [sd * 3.62, sheer(s) + 0.008, s], 0.045, M.steel, { seg: 12 }); K.box(sd * 3.595, sd * 3.645, s - 0.005, s + 0.005, sheer(s) + 0.008, sheer(s) + 0.01, M.black); }
    // handrail down the steps, drain and courtesy lights in the risers
    K.rod([sd * 2.9, 0.565, 0.56], [sd * 2.9, 0.57, 0.56], 0.028, M.steel, { seg: 10 }); K.rod([sd * 2.9, 0.57, 0.56], [sd * 2.9, 0.572, 0.56], 0.016, M.black, { seg: 8 });
    STEPS.forEach(([, sb, yy], k) => { if (k < 2) H.quad([[2.95, yy + 0.09, sb - 0.003], [3.05, yy + 0.09, sb - 0.003], [3.05, yy + 0.12, sb - 0.003], [2.95, yy + 0.12, sb - 0.003]], M.lamp, { face: [0, 0, 1] }); });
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
  // raked front, up to the overhanging deck. Between the hulls it starts at the underside, so the tunnel mouth is open
  // (photos 4, 9 and 10), and from there its foot climbs the side of each hull.
  const lipS = pl(LIP), [uF, yF] = inboard(12.32, 1);
  const foot = [[0, Y.under, 12.2], [0.43, Y.under, 12.2], [wingU(12.2), Y.under, 12.2], [C + uF, yF, 12.32], ...FRONT.slice(2).map(([t, s]) => [t, 1.5, s])];
  const head = foot.map(([t]) => [t, lipS(t)]);
  for (const sd of [-1, 1]) for (let i = 0; i < foot.length - 1; i++) {
    const [p, q] = [foot[i], foot[i + 1]], a = head[i], b = head[i + 1];
    K.quad([[sd * p[0], p[1], p[2]], [sd * q[0], q[1], q[2]], [sd * b[0], sheer(b[1]) - 0.1, b[1]], [sd * a[0], sheer(a[1]) - 0.1, a[1]]], M.gel2);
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
    // edge rope and lacing, the sprit's A-frame and its wires out to the bows (exterior photo 18)
    const edge = (s) => (s < 13.05 ? Math.min(lipT(s + 0.04), Di(s) - 0.02) : Di(s) - 0.02);
    K.pipe([[sd * 0.34, yN(12.7), 12.7], [sd * 0.34, yN(13.94), 13.92], ...[13.92, 13.5, 13.1, 12.95].map((s) => [sd * edge(s), yN(s), s])], 0.007, M.rope, { seg: 4 });
    for (let k = 0; k < 11; k++) { const u = sd * (0.42 + k * 0.215); if (Math.abs(u) < 2.68) { K.rod([u, yN(14), 13.91], [u + sd * 0.07, yN(14) + 0.02, 13.99], 0.004, M.rope, { seg: 4 }); K.box(u + sd * 0.055, u + sd * 0.085, 14.02, 14.05, sheer(14.07) + 0.028, sheer(14.07) + 0.036, M.black); } }
    K.rod([sd * 0.25, sheer(14.07) + 0.02, 14.07], [sd * 0.03, sheer(14.07) + 0.42, 14.2], 0.024, M.alu, { seg: 8 });
    K.rod([sd * 2.6, sheer(14.07) + 0.03, 14.07], [sd * 0.03, sheer(14.07) + 0.4, 14.19], 0.006, M.steel, { seg: 5 });
    K.box(sd * 2.52, sd * 2.66, 14.02, 14.12, sheer(14.07) + 0.02, sheer(14.07) + 0.05, M.steel);
  }
  K.box(-0.17, 0.17, 12.6, 14.0, yN(13) - 0.12, yN(13) - 0.02, M.gel, { walk: true });
  K.box(-0.1, 0.1, 13.0, 13.55, yN(13) - 0.02, yN(13) - 0.012, M.alu); K.box(-0.05, 0.05, 12.85, 12.97, yN(13) - 0.02, yN(13) + 0.02, M.black);
  K.rod([-2.75, sheer(14.07) - 0.07, 14.07], [2.75, sheer(14.07) - 0.07, 14.07], 0.1, M.alu, { seg: 14 });                  // forward beam
  K.rod([0, sheer(14) - 0.06, 12.6], [0, sheer(14) + 0.02, 14.9], 0.055, M.black, { seg: 12 });                            // sprit: black, as in YACHT's bow photo
  K.rod([0, sheer(14) + 0.02, 14.9], [0, sheer(14) + 0.02, 14.93], 0.06, M.steel, { seg: 12 }); K.rod([0, sheer(14) - 0.04, 14.86], [0, sheer(14) + 0.1, 14.86], 0.012, M.steel, { seg: 6 });
}

/** Lines and fittings on the topsides: the crease ahead of and behind the windows, the chine, opening ports, outlets. */
function topsides(K, M, sd) {
  const q = (s, y, d = 0.004) => [sd * (tOut(s, y) + d), y, s], strip = (ss, y, h, mat) => K.band(ss.map((s) => q(s, y(s) - h(s))), ss.map((s) => q(s, y(s) + h(s))), mat, { face: [sd, 0, 0] });
  const line = M.satin(0xb7bcc1);
  strip(range(11.36, 13.7, 0.3), (s) => 1.3 - (s - 11.36) * 0.02, (s) => 0.012 * (1 - (s - 11.36) / 2.34), line);         // photos 7 and 10
  strip(range(1.85, 2.62, 0.2), () => 1.3, (s) => 0.009 * ((s - 1.84) / 0.78), line);
  // chine: a small step that grows towards the bow and dies out amidships (photos 7 and 10; size estimated)
  const cs = range(6.4, 13.7, 0.3), w = (s) => 0.032 * smooth(6.4, 10.5, s) * (1 - smooth(12.9, 13.7, s)), yc = (s) => 0.36 + 0.016 * (s - 6.4);
  K.band(cs.map((s) => q(s, yc(s) + 0.07, 0.001)), cs.map((s) => q(s, yc(s), 0.001 + w(s))), M.gel, { face: [sd, 0.2, 0] });
  K.band(cs.map((s) => q(s, yc(s), 0.001 + w(s))), cs.map((s) => q(s, yc(s) - 0.012, 0.001)), M.gel, { face: [0, -1, 0] });
  // opening ports within the dark band, where the cabins have theirs
  for (const [a, b] of LINING[sd].panes) {
    const m = (a + b) / 2, n = Math.min(0.31, (b - a) / 2 - 0.04), y0 = WIN_Y[0] + 0.09, A = q(m - n, y0, 0.002), B = q(m + n, y0, 0.002), D = q(m - n, y0 + 0.27, 0.002);
    plate(K, A, B.map((v, i) => v - A[i]), D.map((v, i) => v - A[i]), rounded(0, 2 * n, 0, 0.27, 0.06), sd * -0.006, M.satin(0x2b3136), [rounded(0.02, 2 * n - 0.02, 0.02, 0.25, 0.045)]);
  }
  // the blue line runs out to a point at the bow (photos 7 and 10)
  const ts = [13.2, 13.5, 13.8]; for (const [i, s] of ts.slice(0, 2).entries()) { const e = ts[i + 1], h = (x) => 0.0275 * (1 - (x - 13.2) / 0.6); K.quad([q(s, 0.2225 - h(s), 0.003), q(e, 0.2225 - h(e) - 1e-4, 0.003), q(e, 0.2225 + h(e) + 1e-4, 0.003), q(s, 0.2225 + h(s), 0.003)], M.stripe, { face: [sd, 0, 0] }); }
  for (const s of [1.75, 1.95]) K.rod(q(s, 0.31, -0.004), q(s, 0.31, 0.008), 0.02, M.steel, { seg: 10 });                  // two outlets by the stern (photo 7)
  // blue line and dark band carried round the flat of the stern (photo 6)
  const w0 = wl(0), uIn = (y) => C - (w0 + (C - 2.15 - w0) * Math.pow(Math.min(1, y / scoopTop(0)), 0.75)), z = (a, b, mat) => K.quad([[sd * uIn(a), a, -0.004], [sd * tOut(0, a), a, -0.004], [sd * tOut(0, b), b, -0.004], [sd * uIn(b), b, -0.004]], mat, { face: [0, 0, 1] });
  z(0.002, 0.12, M.antifoul); z(0.195, 0.25, M.stripe);
  // oval hawse in the inboard face of the bow (photo 10)
  const I = (s, y) => new THREE.Vector3(sd * (C - wl(s) - (C - Di(s) - wl(s)) * Math.pow(y / sheer(s), 0.75)), y, -s), c = I(13.72, 1.36), n = I(13.9, 1.36).sub(c).cross(I(13.72, 1.5).sub(c)).normalize(); if (n.x * sd > 0) n.negate();
  const put = (g, d) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(c.x + n.x * d, c.y + n.y * d, c.z + n.z * d);
  K.add(put(new THREE.TorusGeometry(0.06, 0.012, 6, 16).scale(1.5, 0.8, 1), 0.004), M.steel); K.add(put(new THREE.CircleGeometry(0.058, 14).scale(1.5, 0.8, 1), 0.008), M.black);
}

/** Hull window from inside: white moulded reveal round the long pane and a black opening port in it (interior photos 32 and 35). */
function windowInside(K, M, sd, a, b) {
  const q = (s, y, d) => [sd * (tLin(s, y) - d), y, s], [y0, y1] = IN_Y;
  const edge = (s0, s1, ya, yb) => { const D = 0.012; K.quad([q(s0, ya, D), q(s1, ya, D), q(s1, yb, D), q(s0, yb, D)], M.white, { face: [-sd, 0, 0] }); };
  edge(a - 0.05, b + 0.05, y0 - 0.045, y0); edge(a - 0.05, b + 0.05, y1, y1 + 0.045); edge(a - 0.05, a, y0, y1); edge(b, b + 0.05, y0, y1);
  const rim = (p, r, face) => K.quad([q(p[0], p[1], 0.012), q(r[0], r[1], 0.012), q(r[0], r[1], 0), q(p[0], p[1], 0)], M.white, { face });
  rim([a, y0], [b, y0], [0, 1, 0]); rim([a, y1], [b, y1], [0, -1, 0]); rim([a, y0], [a, y1], [0, 0, -1]); rim([b, y0], [b, y1], [0, 0, 1]);
  const n = Math.min(0.29, (b - a) / 2 - 0.06), m = (a + b) / 2, A = q(m - n, y0 + 0.035, 0.002), B = q(m + n, y0 + 0.035, 0.002), E = q(m - n, y1 - 0.035, 0.002), h = y1 - y0 - 0.07;
  const X = B.map((v, i) => v - A[i]), U = E.map((v, i) => v - A[i]);
  plate(K, A, X, U, rounded(0, 2 * n, 0, h, 0.07), sd * -0.016, M.black, [rounded(0.034, 2 * n - 0.034, 0.034, h - 0.034, 0.045)]);
  for (const f of [0.25, 0.75]) { const p = q(m - n + f * 2 * n, y0 + 0.052, 0.018); K.box(p[0], p[0] - sd * 0.014, p[2] - 0.016, p[2] + 0.016, p[1] - 0.02, p[1] + 0.012, M.alu); }
}
