// Hulls and their lining, bridgedeck, side decks, transom steps, swim platform, foredeck and trampoline.
// Everything here is estimated within the published outline (lines.js) and what the reviews say of it in words.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import {
  SPEC, C, Y, Do, Di, wl, yk, sheer, scoopTop, STEPS, stepY, TOPSTEP, wingU, CHINE, uOut, tOut, tLin, houseFoot, COAM, PIT, AFT, FWD, DECKEND,
} from './lines.js';
import { tube, plate, rounded, cleat, block, hatch } from '../cruisingcat48/parts.js';
import { fin, RUDDER, range, uniq } from '../cruisingcat50/util.js';

const KI = 9;                                            // rows on the inboard side above the waterline
const NB = 5;                                            // rows per side below it
const NOSE = 11.1;                                       // where the bridgedeck's raked front starts, at its foot
export const STRIP = [2.3, 11.0], WIN_Y = [1.08, 1.52];  // the one long window strip along each hull
const IN_Y = [1.14, 1.47];                               // the panes seen from inside are shorter
export const PITW = 2.05;                                // outer edge of the sunbeds, where the side deck begins

const within = (list, a, b) => list.some(([w0, w1]) => a >= w0 - 1e-6 && b <= w1 + 1e-6);
/** The ends of the window strip are raked: the sill reaches further aft than the head, and less far forward. */
const rake = (s, k) => (k ? 1 : -1) * (0.13 * smooth(1.6, STRIP[0], s) * (1 - smooth(STRIP[0], 3.2, s)) - 0.2 * smooth(9.6, STRIP[1], s) * (1 - smooth(STRIP[1], 11.9, s)));

/** Rows up the topsides: boot top, stripe, the foot and the top of the step, the window strip, the deck edge. */
function outLevels(sh) {
  const k = Math.min(1, sh / 2), a = CHINE[0] * k, b = CHINE[1] * k;
  return sh > 1.75 ? [0.13, 0.2, 0.26, a, b, WIN_Y[0], WIN_Y[1], (WIN_Y[1] + sh) / 2, sh] : [Math.min(0.13, a * 0.3), Math.min(0.2, a * 0.5), Math.min(0.26, a * 0.7), a, b, ...[0.25, 0.5, 0.75, 1].map((f) => lerp(b, sh, f))];
}

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(s, f, sd) {
  const w = wl(s), uW = wingU(s, sd), n = f * KI, i = Math.min(KI - 1, Math.floor(n + 1e-6)), g = n - i;
  // under the bridgedeck the hull flares in to a "wing", which the berths sit on, then goes up to the bridgedeck
  const A = [[-w, 0], [-(w + 0.05), 0.13], [-(w + 0.06), 0.26], [-lerp(w + 0.06, C - uW, 0.5), 0.4], [-(C - uW), Y.wing], [-(C - uW), 0.6], [-(C - uW), 0.7], [-(C - uW), 0.8], [-(C - uW), 0.92], [-(C - uW), Y.under]];
  let u = lerp(A[i][0], A[i + 1][0], g), y = lerp(A[i][1], A[i + 1][1], g);
  const bow = Math.min(1, Math.max(0, (s - NOSE) / (DECKEND - NOSE))), stern = 1 - smooth(TOPSTEP - 0.2, TOPSTEP + 0.04, s);
  if (bow > 0) {                                         // free-standing bows: straight up to the inner deck edge
    const sh = sheer(s), R = [0, 0.13, 0.26, ...[0.14, 0.29, 0.43, 0.57, 0.71, 0.86, 1].map((q) => lerp(0.26, sh, q))], yb = lerp(R[i], R[i + 1], g);
    u = lerp(u, -(w + (C - Di(s) - w) * (yb / sh) ** 0.7), bow); y = lerp(y, yb, bow);
  }
  if (stern > 0) { u = lerp(u, -(w + (C - 1.9 - w) * f ** 0.75), stern); y = lerp(y, scoopTop(s) * f, stern); }
  return [u, y];
}

/** Flat cap over a ring of points at the stern. */
function fan(K, ring, mat) {
  const c = ring.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / ring.length), pos = [];
  ring.forEach((a, j) => { const b = ring[(j + 1) % ring.length], z = (a.x - c.x) * (b.y - c.y) - (a.y - c.y) * (b.x - c.x); for (const p of z >= 0 ? [c, a, b] : [c, b, a]) pos.push(p.x, p.y, p.z); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); K.add(g, mat);
}

/** Inner edge of the side deck: coaming, foot of the deckhouse, the sunbeds, then the bows. */
const deckInner = (s) => (s <= AFT ? COAM : s <= FWD ? houseFoot(s) : s <= DECKEND ? PITW : Di(s));

/** What the inside of each hull is lined with, and the panes that let one see out. */
const LINING = {
  '-1': { from: 2.25, to: 10.2, wet: [[4.92, 6.2]], panes: [[2.6, 3.9], [5.1, 5.5], [6.6, 7.35], [7.95, 9.3]] },
  1: { from: 2.25, to: 11.05, wet: [[5.72, 7.1], [10.25, 11.05]], panes: [[2.6, 4.0], [4.3, 4.9], [6.05, 6.45], [8.85, 10.0], [10.45, 10.8]] },
};
const WAINSCOT = 0.96;

export function buildHulls(K, M) {
  const st = uniq([...range(0, 13.6, 0.22), 0.32, 0.4, 0.6, 0.68, 0.88, 0.96, TOPSTEP, 1.24, ...STRIP, NOSE, 11.23, 11.36, 11.49, DECKEND, 13.42, 13.7, 13.8, 13.87]);
  const jOut = KI + 2 * NB + 1;
  for (const sd of [-1, 1]) {
    // ---- outer skin
    const P = st.map((s) => {
      const row = [];
      for (let j = KI; j >= 1; j--) row.push([...inboard(s, j / KI, sd), s]);
      for (let j = 0; j <= 2 * NB; j++) { const a = (Math.PI * j) / (2 * NB); row.push([-wl(s) * Math.cos(a), yk(s) * Math.sin(a), s]); }
      outLevels(sheer(s)).forEach((y, k) => { const q = (k === 5 || k === 6) && s > 1.6 && s < 11.9 ? s + rake(s, k === 6) : s; row.push([uOut(q, y), y, q]); });
      return row.map(([u, y, q]) => new THREE.Vector3(sd * (C + u), y, -q));
    });
    const flip = sd < 0, win = (i, j) => j === jOut + 5 && within([STRIP], st[i], st[i + 1]), wet = (j) => j >= KI - 1 && j < jOut, line = (j) => j === jOut + 1;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, M.stripe, { flip, only: (i, j) => line(j) });
    // two sheets of gelcoat, so that the step along the hull keeps a hard edge
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !win(i, j) && !line(j) && j < jOut + 3 });
    K.grid(P, M.gel, { flip, only: (i, j) => j === jOut + 3 });
    K.grid(P, M.gel, { flip, only: (i, j) => j > jOut + 3 && !win(i, j) });
    K.grid(P, M.hullGlassOut, { flip, only: win });
    fan(K, P[0], M.gel);
    fin(K, sd * C, { root: [5.45, 8.6], tip: [5.65, 8.1], y0: -0.55, y1: -SPEC.draft, thick: 0.28 }, M.antifoul);                  // stub keels, made to break away (published)
    fin(K, sd * C, { root: [0.7, 1.32], tip: [0.8, 1.3], y0: -0.22, y1: -1.15, thick: 0.075, corners: RUDDER }, M.antifoul);
    K.rod([sd * C, -0.45, 2.55], [sd * C, -0.86, 2.5], 0.07, M.antifoul, { seg: 10 }); K.rod([sd * C, -0.84, 2.62], [sd * C, -0.84, 2.2], 0.055, M.antifoul, { seg: 10, r2: 0.035 });   // saildrive, folding propeller
    for (const d of [-1, 1]) K.rod([sd * C, -0.84, 2.24], [sd * C, -0.84 + d * 0.05, 1.98], 0.03, M.steel, { seg: 6, r2: 0.012 });
    topsides(K, M, sd);

    // ---- lining of the outboard side: wainscot, panes, liner above
    const { from, to, wet: wetS, panes } = LINING[sd], ls = uniq([...range(from, to, 0.25), ...wetS.flat(), ...panes.flat()]);
    const L = ls.map((s) => { const top = sheer(s) - 0.08; return [Y.hullSole - 0.02, 0.3, WAINSCOT, IN_Y[0], IN_Y[1], (IN_Y[1] + top) / 2, top].map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s)); });
    const tiled = (i) => within(wetS, ls[i], ls[i + 1]), pane = (i, j) => j === 3 && within(panes, ls[i], ls[i + 1]);
    K.below(() => {
      K.grid(L, M.oak, { flip: !flip, only: (i, j) => j < 2 && !tiled(i) });
      K.grid(L, M.liner, { flip: !flip, only: (i, j) => j >= 2 && !tiled(i) && !pane(i, j) });
      K.grid(L, M.wet, { flip: !flip, only: (i, j) => tiled(i) && !pane(i, j) });
    }, Y.sole);
    K.grid(L, M.pane, { flip: !flip, only: pane });
    K.below(() => { for (const [a, b] of panes) windowInside(K, M, sd, a, b); }, Y.sole);

    // ---- side deck and bow deck in one ribbon, with moulded non-skid in panels
    const ds = uniq([...range(2.2, 13.87, 0.3), AFT, AFT + 1e-4, FWD, FWD + 1e-4, DECKEND, DECKEND + 1e-4, 13.7, 13.8]);
    K.band(ds.map((s) => [sd * deckInner(s), sheer(s), s]), ds.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { walk: true, face: [0, 1, 0] });
    const pad = (s) => (s <= AFT ? 2.62 : s <= FWD ? houseFoot(s) + 0.08 : s <= DECKEND ? PITW + 0.1 : Di(s) + 0.07);
    for (const [a, b] of [[2.32, 3.45], [3.5, 4.75], [4.85, 6.2], [6.25, 7.4], [7.45, 8.6], [8.68, 9.75], [9.8, 10.7], [10.75, DECKEND - 0.02], [11.68, 12.9]]) {
      const ps = range(a, b, 0.3); K.band(ps.map((s) => [sd * pad(s), sheer(s) + 0.004, s]), ps.map((s) => [sd * (Do(s) - 0.16), sheer(s) + 0.004, s]), M.nonskid, { face: [0, 1, 0] });
    }
    const tr = range(2.2, 13.7, 0.5), rail = (d, y) => tr.map((s) => [sd * (Do(s) - d), sheer(s) + y, s]);                          // toe rail
    K.band(rail(0.06, 0), rail(0.045, 0.04), M.gel2, { face: [-sd, 0, 0] }); K.band(rail(0.045, 0.04), rail(0, -0.005), M.gel2, { face: [sd, 1, 0] });

    transom(K, M, sd);
    lifelines(K, M, sd);
  }

  // ---- bridgedeck: underside, raked front, after face
  const us = [TOPSTEP - 0.1, 3, 4.6, 5, 7.7, 8.05, NOSE];
  K.band(us.map((s) => [-wingU(s, -1), Y.under, s]), us.map((s) => [wingU(s, 1), Y.under, s]), M.gel, { face: [0, -1, 0] });
  const nose = [NOSE, 11.23, 11.36, 11.49, DECKEND].map((s) => { const [u, y] = inboard(s, 1, 1); return [C + u, y, s]; });
  K.band(nose.map(([t, y, s]) => [-t, y, s]), nose.map(([t, y, s]) => [t, y, s]), M.gel2, { face: [0, 0, -1] });
  K.sheet(TOPSTEP - 0.1, [[-1.9, 0.92], [-1.5, Y.wing], [-1.5, Y.under], [1.5, Y.under], [1.5, Y.wing], [1.9, 0.92], [1.9, Y.sole - 0.02], [-1.9, Y.sole - 0.02]], M.gel2);

  platform(K, M);
  foredeck(K, M);
}

/** Steps up from the water to the cockpit on each quarter, their bulwark, and the two more from there to the side deck. */
function transom(K, M, sd) {
  const H = K.side(sd), wall = (s) => Do(s) - 0.11, y = Y.sole, U = 1.9;
  STEPS.forEach(([sa, sb, yy], k) => {
    const sm = (sa + sb) / 2;
    H.prism([[U, sa], [wall(sa), sa], [wall(sm), sm], [wall(sb), sb], [U, sb]], yy - 0.04, yy, M.gel, { walk: true });
    H.box(U + 0.08, wall(sa) - 0.07, sa + 0.045, sb - 0.012, yy, yy + 0.006, M.teak);
    H.wallS(sb, U, wall(sb), yy, k < 3 ? STEPS[k + 1][2] : y, -1, M.gel);
    H.quad([[2.7, yy + 0.09, sb - 0.003], [2.82, yy + 0.09, sb - 0.003], [2.82, yy + 0.12, sb - 0.003], [2.7, yy + 0.12, sb - 0.003]], M.lamp, { face: [0, 0, 1] });
  });
  H.wallS(0, U, wall(0), 0.2, 0.33, -1, M.gel);
  // bulwark round the steps and the after end of the cockpit: inner face and cap
  const y1 = 1.5, y2 = 1.8, bs = uniq([...range(0, 2.2, 0.12), 1.6, 1.6001, 1.9, 1.9001, ...STEPS.flatMap(([, b]) => [b, b + 1e-4])]);
  const foot = (s) => (s > 1.9 ? y2 : s > 1.6 ? y1 : stepY(s) - 0.02);
  K.band(bs.map((s) => [sd * wall(s), Math.min(foot(s), sheer(s) - 0.005), s]), bs.map((s) => [sd * wall(s), sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
  K.band(bs.map((s) => [sd * wall(s), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });
  // two moulded steps up to the side deck. The cabin's head end is beneath, so they are only a skin
  for (const [a, b, lo, hi] of [[1.6, 1.9, y, y1], [1.9, 2.2, y1, y2]]) {
    H.quad([[2.62, hi, a], [wall(a), hi, a], [wall(b), hi, b], [2.62, hi, b]], M.gel, { walk: true, face: [0, 1, 0] }); H.box(2.68, wall(a) - 0.05, a + 0.04, b - 0.02, hi, hi + 0.006, M.teak);
    H.wallS(a, 2.62, wall(a), lo, hi, -1, M.gel);
  }
  H.wallS(2.2, 2.62, wall(2.2), y2, sheer(2.2), -1, M.gel);
  // after end of the coaming, which carries the lockers beside the steps
  H.wallS(1.6, COAM, 2.62, y, sheer(2.2), -1, M.gel); H.wallU(2.62, 1.6, 2.2, y1, sheer(2.2), 1, M.gel);
  K.band([[sd * COAM, sheer(2.2), 1.6], [sd * COAM, sheer(2.2), 2.2]], [[sd * 2.62, sheer(2.2), 1.6], [sd * 2.62, sheer(2.2), 2.2]], M.gel, { face: [0, 1, 0] });
  const cs = range(1.6, AFT, 0.4); K.band(cs.map((s) => [sd * COAM, y + 0.34, s]), cs.map((s) => [sd * COAM, sheer(Math.max(s, 2.2)), s]), M.gel, { face: [-sd, 0, 0] });
  plate(K, [sd > 0 ? 2.0 : -2.5, y + 0.12, 1.598], [1, 0, 0], [0, 1, 0], rounded(0, 0.5, 0, 0.6, 0.05), 0.008, M.gel); K.box(sd * 2.42, sd * 2.45, 1.58, 1.592, y + 0.38, y + 0.46, M.steel);
  // handrail, deck shower or the folded ladder, cleat on the quarter
  tube(K, [[sd * (U + 0.05), 0.57, 0.45], [sd * (U + 0.05), 1.35, 0.5], [sd * (U + 0.05), 2.0, 1.25], [sd * (U + 0.05), y, 1.32]], 0.014, M.steel, { bend: 0.12 });
  if (sd > 0) { for (const u of [2.1, 2.38]) H.rod([u, 0.36, 0.05], [u, 1.0, 0.02], 0.013, M.steel, { seg: 6 }); for (const yy of [0.5, 0.66, 0.82, 0.98]) H.box(2.1, 2.38, 0, 0.07, yy, yy + 0.022, M.dim); }
  else { plate(K, [sd * 3.1, 0.62, 0.598], [1, 0, 0], [0, 1, 0], rounded(0, 0.16, 0, 0.13, 0.03), 0.006, M.dim); K.rod([sd * 3.02, 0.68, 0.585], [sd * 3.02, 0.68, 0.57], 0.025, M.steel, { seg: 10 }); }
}

function lifelines(K, M, sd) {
  const posts = [2.35, 3.9, 5.5, 7.1, 8.7, 10.3, 11.8, 12.75], top = posts.map((s) => [sd * (Do(s) - 0.07), sheer(s) + 0.64, s]);
  const base = (t, s) => K.rod([t, sheer(s), s], [t, sheer(s) + 0.05, s], 0.026, M.steel, { seg: 8, r2: 0.016 });
  top.forEach((p, i) => { K.rod([p[0], sheer(posts[i]), posts[i]], p, 0.013, M.steel, { seg: 7 }); base(p[0], posts[i]); });
  const yP = sheer(13.2), out = [sd * (Do(12.95) - 0.07), yP, 12.95], inn = [sd * (Di(13.0) + 0.06), yP, 13.0], tip = [sd * 2.63, yP + 0.62, 13.7];
  tube(K, [inn, [inn[0], yP + 0.62, 13.02], tip, [out[0], yP + 0.62, 12.97], out], 0.0135, M.steel, { seg: 7, bend: 0.14 }); K.rod([sd * 2.63, yP, 13.62], [sd * 2.63, yP + 0.6, 13.66], 0.0135, M.steel, { seg: 7 });
  K.side(sd).prism([[2.45, 13.0], [2.86, 13.0], [2.72, 13.52], [2.54, 13.52]], yP + 0.4, yP + 0.425, M.gel);                        // bow seat (Multihulls World)
  for (const dy of [0, 0.31]) K.pipe([...top, [out[0], yP + 0.62 - 0.004, 12.95]].map(([t, y, s]) => [t, y - dy, s]), 0.004, M.steel, { seg: 4 });
  // pushpit round the quarter
  const Q = (s) => sd * (Do(s) - 0.05);
  tube(K, [[Q(2.1), sheer(2.1), 2.1], [Q(2.05), sheer(2.1) + 0.64, 2.05], [Q(1.3), sheer(1.9) + 0.5, 1.3], [Q(1.22), sheer(1.22), 1.22]], 0.0135, M.steel, { seg: 7, bend: 0.16 });
  for (const dy of [0, 0.31]) K.pipe([[top[0][0], top[0][1] - dy, 2.35], [Q(2.07), sheer(2.1) + 0.64 - dy, 2.07]], 0.004, M.steel, { seg: 4 });
  for (const s of [2.42, 7.6, 12.55]) cleat(K, M, sd * (Do(s) - 0.12), sheer(s) + 0.002, s);
  const s = 2.95; K.rod([sd * (Do(s) - 0.12), sheer(s), s], [sd * (Do(s) - 0.12), sheer(s) + 0.05, s], 0.01, M.steel, { seg: 6 }); block(K, M, sd * (Do(s) - 0.12), sheer(s) + 0.09, s, 0.045);      // turning block for the Code 0 and gennaker sheets
  for (const [a, m] of [[7.9, M.steel], [8.2, M.steel]]) { K.rod([sd * 3.45, sheer(a), a], [sd * 3.45, sheer(a) + 0.006, a], 0.04, m, { seg: 12 }); K.box(sd * 3.43, sd * 3.47, a - 0.004, a + 0.004, sheer(a) + 0.006, sheer(a) + 0.008, M.black); }   // fillers
  // deck hatches over the cabins
  const list = sd > 0 ? [[2.92, 3.42, 2.7, 3.2], [3.0, 3.35, 5.05, 5.4], [3.0, 3.35, 6.2, 6.55], [2.6, 3.1, 8.75, 9.25], [2.5, 2.85, 10.38, 10.68]] : [[2.92, 3.42, 2.7, 3.2], [3.0, 3.35, 5.0, 5.35], [2.95, 3.35, 6.9, 7.3], [2.6, 3.1, 8.75, 9.25]];
  for (const [a, b, c, d] of list) hatch(K, M, Math.min(sd * a, sd * b), Math.max(sd * a, sd * b), c, d, (x) => sheer(x) + 0.005);
}

/** The hydraulic platform between the hulls, raised: an option on the real boat, on most of those tested. */
function platform(K, M) {
  const yp = Y.sole - 0.21, a = 0.05, b = TOPSTEP - 0.12, dark = M.satin(0x3a3d40);
  K.rbox(-1.82, 1.82, a, b, yp - 0.09, yp, M.gel, 0.03, { walk: true }); K.box(-1.72, 1.72, a + 0.08, b - 0.06, yp, yp + 0.006, M.teak, { walk: true });
  for (const t of [-1.1, -0.35, 0.4, 1.15]) K.rbox(t - 0.05, t + 0.05, a + 0.12, b - 0.1, yp + 0.006, yp + 0.03, dark, 0.012);          // chocks for the tender
  for (const sd of [-1, 1]) { K.pipe([[sd * 1.3, yp - 0.08, 0.2], [sd * 1.3, 0.66, TOPSTEP - 0.1]], 0.035, M.alu, { seg: 8 }); K.rod([sd * 1.45, yp - 0.08, 0.5], [sd * 1.45, 0.8, TOPSTEP - 0.1], 0.025, M.steel, { seg: 8 }); }
}

/** Solid foredeck with its lockers, the small trampoline, the beam, and the sprit (on the test boats) with the anchor's roller. */
function foredeck(K, M) {
  const yd = (s) => sheer(s), a = PIT.s1, b = DECKEND, yN = (s) => sheer(s) - 0.06;
  K.band([a, 11.2, b].map((s) => [-PITW, yd(s), s]), [a, 11.2, b].map((s) => [PITW, yd(s), s]), M.gel, { walk: true, face: [0, 1, 0] });
  for (const [p, q] of [[-1.95, -1.02], [-0.98, -0.42], [0.42, 0.98], [1.02, 1.95]]) {                                             // locker lids in non-skid
    plate(K, [p, yd(a) + 0.004, a + 0.1], [1, 0, 0], [0, 0, 1], rounded(0, q - p, 0, 0.7, 0.05), -0.012, M.gel); K.box(p + 0.05, q - 0.05, a + 0.15, a + 0.75, yd(a) + 0.004, yd(a) + 0.008, M.nonskid);
    K.box((p + q) / 2 - 0.05, (p + q) / 2 + 0.05, a + 0.11, a + 0.14, yd(a) + 0.004, yd(a) + 0.014, M.steel);
  }
  plate(K, [-0.36, yd(a) + 0.004, a + 0.08], [1, 0, 0], [0, 0, 1], rounded(0, 0.72, 0, 0.76, 0.04), -0.02, M.gel);                       // windlass locker on the centreline
  K.rod([0.14, yd(a) + 0.02, a + 0.45], [0.14, yd(a) + 0.17, a + 0.45], 0.07, M.steel, { seg: 14, r2: 0.055 }); K.rbox(-0.14, 0.08, a + 0.36, a + 0.54, yd(a) + 0.02, yd(a) + 0.13, M.steel, 0.02);
  for (const sd of [-1, 1]) {
    const ts = [DECKEND - 0.06, 11.8, 12.1, 12.5, 12.98];
    K.band(ts.map((s) => [sd * 0.2, yN(s), s]), ts.map((s) => [sd * (Di(s) - 0.03), yN(s), s]), M.net, { walk: true, face: [0, 1, 0] });
    K.pipe([...ts.map((s) => [sd * (Di(s) - 0.05), yN(s), s]), [sd * 0.22, yN(12.98), 12.96], [sd * 0.22, yN(b), b]], 0.007, M.rope, { seg: 4 });
    for (let k = 0; k < 10; k++) { const t = sd * (0.32 + k * 0.215); K.rod([t, yN(13), 12.95], [t + sd * 0.07, yN(13) + 0.02, 13.06], 0.004, M.rope, { seg: 4 }); }
    K.rod([sd * 2.36, yN(13.1), 13.1], [0, yN(13.1) + 0.36, 13.12], 0.007, M.steel, { seg: 5 }); K.rod([sd * 2.5, yN(13.4) - 0.7, 13.45], [0, yN(14.3) - 0.02, 14.38], 0.006, M.steel, { seg: 5 });          // striker wires; sprit's stays
  }
  K.box(-0.2, 0.2, DECKEND - 0.05, 13.1, yN(12.3) - 0.13, yN(12.3) + 0.015, M.gel, { walk: true });                                       // longeron
  K.rod([-2.45, yN(13.1), 13.1], [2.45, yN(13.1), 13.1], 0.095, M.alu, { seg: 14 });                                                       // forward beam
  K.rod([0, yN(13), 12.4], [0, yN(13) + 0.07, 14.42], 0.055, M.black, { seg: 12 }); K.rod([0, yN(13) + 0.07, 14.42], [0, yN(13) + 0.07, 14.46], 0.06, M.steel, { seg: 12 });
  K.rod([0, yN(13) + 0.02, 14.38], [0, yN(13) + 0.17, 14.38], 0.012, M.steel, { seg: 6 });
  for (const t of [-0.07, 0.07]) K.box(t - 0.01, t + 0.01, 12.95, 13.42, yN(13) - 0.34, yN(13) - 0.1, M.steel); K.rod([-0.07, yN(13) - 0.3, 13.36], [0.07, yN(13) - 0.3, 13.36], 0.045, M.black, { seg: 12 });
  K.rod([0, yN(13) - 0.24, 13.3], [0, yN(13) - 0.2, 11.7], 0.012, M.steel, { seg: 6 });
  const zinc = M.satin(0x8d9397), y = yN(13) - 0.22;
  K.as('anchor', () => {                                                                                                                 // apart, so the simulator can let it go
    plate(K, [-0.015, y, 13.5], [0, 0, -1], [0, 1, 0], [[-0.06, -0.16], [0.62, -0.1], [0.62, -0.05], [0.02, -0.02], [-0.08, -0.06]], -0.03, zinc);
    for (const k of [-1, 1]) plate(K, [0, y - 0.11, 13.5], [k * 0.16, -0.1, -0.26], [0, -0.06, 0.1], [[0, -0.02], [0.3, 0], [0.02, 0.12]], 0.012, zinc);
  });
}

/** Lines and fittings on the topsides: the crease under the deck edge, opening ports in the strip, outlets, the name's place left clear aft. */
function topsides(K, M, sd) {
  const q = (s, y, d = 0.004) => [sd * (tOut(s, y) + d), y, s];
  // rubbing strake: a dark line close under the deck edge
  const ss = range(2.3, 13.5, 0.4), dark = M.satin(0x50565b);
  K.band(ss.map((s) => q(s, sheer(s) - 0.13)), ss.map((s) => q(s, sheer(s) - 0.115)), dark, { face: [sd, 0, 0] });
  for (const [a, b] of LINING[sd].panes) {               // opening ports within the dark strip, where the cabins have theirs
    const m = (a + b) / 2, n = Math.min(0.29, (b - a) / 2 - 0.05), y0 = WIN_Y[0] + 0.08, A = q(m - n, y0, 0.002), B = q(m + n, y0, 0.002), D = q(m - n, y0 + 0.28, 0.002);
    plate(K, A, B.map((v, i) => v - A[i]), D.map((v, i) => v - A[i]), rounded(0, 2 * n, 0, 0.28, 0.06), sd * -0.006, M.satin(0x2b3136), [rounded(0.02, 2 * n - 0.02, 0.02, 0.26, 0.045)]);
  }
  for (const s of [1.7, 1.9, 5.1]) K.rod(q(s, 0.36, -0.004), q(s, 0.36, 0.01), 0.022, M.steel, { seg: 10 });
  const at = q(13.0, 1.55, 0.004); K.rod([at[0] - sd * 0.02, at[1], at[2]], at, 0.045, M.steel, { seg: 14 }); K.rod(at, [at[0] + sd * 0.003, at[1], at[2]], 0.03, M.black, { seg: 12 });        // hawse
}

/** Hull window from inside: white reveal round the pane and a black opening port in it. */
function windowInside(K, M, sd, a, b) {
  const q = (s, y, d) => [sd * (tLin(s, y) - d), y, s], [y0, y1] = IN_Y, D = 0.012;
  const edge = (s0, s1, ya, yb) => K.quad([q(s0, ya, D), q(s1, ya, D), q(s1, yb, D), q(s0, yb, D)], M.white, { face: [-sd, 0, 0] });
  edge(a - 0.05, b + 0.05, y0 - 0.045, y0); edge(a - 0.05, b + 0.05, y1, y1 + 0.045); edge(a - 0.05, a, y0, y1); edge(b, b + 0.05, y0, y1);
  const rim = (p, r, face) => K.quad([q(p[0], p[1], D), q(r[0], r[1], D), q(r[0], r[1], 0), q(p[0], p[1], 0)], M.white, { face });
  rim([a, y0], [b, y0], [0, 1, 0]); rim([a, y1], [b, y1], [0, -1, 0]); rim([a, y0], [a, y1], [0, 0, -1]); rim([b, y0], [b, y1], [0, 0, 1]);
  const n = Math.min(0.27, (b - a) / 2 - 0.06), m = (a + b) / 2, A = q(m - n, y0 + 0.03, 0.002), B = q(m + n, y0 + 0.03, 0.002), E = q(m - n, y1 - 0.03, 0.002), h = y1 - y0 - 0.06;
  plate(K, A, B.map((v, i) => v - A[i]), E.map((v, i) => v - A[i]), rounded(0, 2 * n, 0, h, 0.07), sd * -0.016, M.black, [rounded(0.034, 2 * n - 0.034, 0.034, h - 0.034, 0.045)]);
}
