// Hulls, interior hull lining, decks, bridgedeck, cockpit floor, transom steps,
// trampolines, crossbeam, daggerboards and rudders.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import {
  C, Y, Do, Di, wl, yk, sheer, rake, uOut, uIn, tOut, tLin, tLinIn, STEPS, ROW, OPENINGS, WRAP, wrap, SIDE, FRONT,
} from './lines.js';
import { range, uniq, flat, walk, walkRect } from './util.js';
import { catchFrame, loft, oval, rrect, tube, facing } from './bits.js';
import { fin, RUDDER } from '../cruisingcat50/util.js';

const KI = 7;   // rows on the inboard side above the waterline
const NB = 5;   // rows per side below the waterline
const BOW = [10.56, 10.6];      // the hulls part from the bridgedeck here
const STERN = [1.95, 2.3];
export const NOSE = 10.58;     // forward face of the bridgedeck
export const BULWARK = 3.62;   // inner face of the cockpit bulwark
export const CABIN_AFT = 2.84; // aft face of the hull accommodation

function outLevels(sh) {
  return sh > 1.8
    ? [0.12, 0.42, 0.8, ROW[0], ROW[1], (ROW[1] + sh) / 2, sh]
    : [0.14, 0.26, 0.4, 0.55, 0.7, 0.85, 1].map((f) => f * sh);
}

/** Top of the inboard skin beside the transom steps. */
const sternTop = (s) => (s < 0.6 ? STEPS[0][2] : s < 0.93 ? lerp(STEPS[0][2], STEPS[1][2], smooth(0.6, 0.66, s)) : Y.sole) - 0.03;

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(s, f) {
  const w = wl(s);
  const A = [[-w, 0], [-(w + 0.09), 0.42], [-(C - 1.42), Y.wing], [-(C - 1.36), Y.under]];
  const brk = [0, 3 / 7, 5 / 7, 1];
  let k = 0;
  while (k < 2 && f > brk[k + 1]) k++;
  const g = (f - brk[k]) / (brk[k + 1] - brk[k]);
  let u = lerp(A[k][0], A[k + 1][0], g), y = lerp(A[k][1], A[k + 1][1], g);
  const bow = smooth(BOW[0], BOW[1], s), stern = 1 - smooth(STERN[0], STERN[1], s);
  if (bow > 0) { const yb = sheer(s) * f; u = lerp(u, -uIn(s, yb, Di(s)), bow); y = lerp(y, yb, bow); }
  if (stern > 0) { const ys = sternTop(s) * f; u = lerp(u, -uIn(s, ys, 2.07), stern); y = lerp(y, ys, stern); }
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

/** Inner edge of the side deck / foredeck. */
export function deckInner(s) {
  if (s <= FRONT.s0) return SIDE;
  if (s <= FRONT.s1) return lerp(SIDE, FRONT.t1, (s - FRONT.s0) / (FRONT.s1 - FRONT.s0));
  if (s <= NOSE) return 0;
  return Di(s);
}

export function buildHulls(K, M, W) {
  const st = uniq([...range(0.05, 16.0, 0.22), 0.6, 0.66, 0.93, 1.35, 1.95, 2.72, 2.82, 5.05, 9.8, 10.56, 10.6, 12.05, 15.7, 15.85]);
  const jOut = KI + 2 * NB + 1;   // first outboard row above the waterline (top of the boot stripe)
  const jRow = jOut + 3;          // the row that carries windows and the bulwark opening
  const special = (a, b) => (a >= 1.35 - 1e-6 && b <= 12.05 + 1e-6);

  for (const sd of [-1, 1]) {
    const H = K.side(sd), flip = sd < 0;

    // ---- outer skin
    const P = st.map((s) => {
      const w = wl(s), kd = yk(s), row = [];
      for (let j = KI; j >= 1; j--) row.push(inboard(s, j / KI));
      for (let j = 0; j <= 2 * NB; j++) {
        const a = (Math.PI * j) / (2 * NB);
        row.push([-w * Math.cos(a), kd * Math.sin(a)]);
      }
      for (const y of outLevels(sheer(s))) row.push([uOut(s, y), y]);
      return row.map(([u, y]) => new THREE.Vector3(sd * (C + u), y, -(s + rake(s, y))));
    });
    const wet = (j) => j >= KI && j < jOut;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !(j === jRow && special(st[i], st[i + 1])) });
    fan(K, P[0], M.gel, 1);

    // ---- the window row: glass, the dark band between the windows, the bulwark opening
    const strip = (tf, s0, s1, lo, hi, mat, dir) => {
      const ss = uniq([...range(s0, s1, 0.25), ...[1.8, 4.35, 4.85, 10.4].filter((x) => x > s0 && x < s1)]);
      K.band(ss.map((s) => [sd * tf(s, lo(s)), lo(s), s]), ss.map((s) => [sd * tf(s, hi(s)), hi(s), s]), mat, { face: [sd * dir, 0, 0] });
    };
    /** Window pane in the outer skin, or (inside) the edge of the opening between lining and skin. */
    const window = (o, from, outside) => {
      const s0 = Math.max(o.s[0], from), s1 = o.s[1], ss = uniq([...range(s0, s1, 0.25), ...[4.35, 4.85, 10.4].filter((x) => x > s0 && x < s1)]);
      if (outside) {
        strip(tOut, s0, s1, o.lo, o.hi, W.paneOut, 1); strip((s, y) => tOut(s, y) - 0.004, s0, s1, o.lo, o.hi, W.paneIn, -1);
        return;
      }
      for (const [f, up] of [[o.lo, 1], [o.hi, -1]]) K.band(ss.map((s) => [sd * (tLin(s, f(s)) - 0.005), f(s), s]), ss.map((s) => [sd * tOut(s, f(s)), f(s), s]), W.trim, { face: [0, up, 0] });
      const f = (s, y) => tLin(s, y) - 0.004, e0 = s0 === from ? s0 + 0.03 : s0 + 0.006, e1 = s1 - 0.005;                // black frame on the lining
      strip(f, e0, e1, (s) => o.lo(s) - 0.022, o.lo, W.trim, -1); strip(f, e0, e1, o.hi, (s) => o.hi(s) + 0.022, W.trim, -1);
      for (const [a, b] of [[e0 - 0.022, e0], [e1, e1 + 0.022]]) strip(f, a, b, (s) => o.lo(Math.min(e1, Math.max(e0, s))) - 0.022, (s) => o.hi(Math.min(e1, Math.max(e0, s))) + 0.022, W.trim, -1);
      for (const [s, z] of [[s0 + 0.004, -1], [s1, 1]]) {
        const a = o.lo(s), b = o.hi(s);
        if (b - a > 0.01) K.quad([[sd * (tLin(s, a) - 0.005), a, s], [sd * tOut(s, a), a, s], [sd * tOut(s, b), b, s], [sd * (tLin(s, b) - 0.005), b, s]], W.trim, { face: [0, 0, z] });
      }
    };
    const row = (tf, dir, skin, band, from, to) => {
      const lo = () => ROW[0], hi = () => ROW[1], O = OPENINGS;
      const part = (o, mat) => {
        const s0 = Math.max(o.s[0], from), s1 = Math.min(o.s[1], to);
        if (s1 <= s0) return;
        strip(tf, s0, s1, lo, o.lo, skin, dir); strip(tf, s0, s1, o.hi, hi, skin, dir);
        if (mat) strip(tf, s0, s1, o.lo, o.hi, mat, dir);
      };
      part(O.bulwark, null);
      part(O.aft, null);                                                    // its glass: see wrapWindow
      const b = O.band, p = O.port;
      part({ ...b, s: [b.s[0], p.s[0]] }, band); part({ ...b, s: [p.s[1], b.s[1]] }, band);
      part({ ...b, s: p.s }, null);
      strip(tf, p.s[0], p.s[1], b.lo, p.lo, band, dir); strip(tf, p.s[0], p.s[1], p.hi, b.hi, band, dir);
      window(p, from, dir > 0);
      part(O.fwd, null); window(O.fwd, from, dir > 0);
      if (to > O.fwd.s[1]) strip(tf, O.fwd.s[1], to, lo, hi, skin, dir);
    };
    row(tOut, 1, M.gel, M.black, 1.35, 12.05);
    wrapWindow(K, M, W, sd);
    // a small opening port in the after and the forward window: frame on both sides of the pane
    for (const [s, y, w, h] of [[3.85, 1.5, 0.36, 0.2], [11.2, 1.42, 0.5, 0.26]]) for (const dir of [-1, 1]) catchFrame(K, M, W, [sd * (tOut(s, y) + (dir > 0 ? 0.004 : -0.012)), y, s], facing(sd, dir), w, h);
    // narrow strips behind the seams, so no daylight shows where the subdivisions differ
    const seam = (off, dir, mat, s0, s1) => { for (const y of ROW) strip((s, h) => tOut(s, h) - off, s0, s1, () => y - 0.012, () => y + 0.012, mat, dir); };
    seam(0.012, 1, M.gel, 1.36, 12.04); seam(0.038, -1, W.trim, OPENINGS.aft.s[0], 12.53);

    // ---- interior lining, outboard side: woven cloth, a dark joint below the windows and paler ribbed lining above it;
    // walnut up to the mattress beside the berths
    const L0 = CABIN_AFT + 0.03, L1 = 12.53, ls = uniq([...range(L0, L1, 0.25)]);
    const lin = (ys) => ls.map((s) => ys(s).map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s)));
    const low = [0, 0.15, 0.35, 0.6, 0.85, ROW[0] + 0.004], berth = (i, j) => j < 4 && (ls[i + 1] < 5.3 + 1e-6);
    K.grid(lin(() => low), W.cabin, { flip: !flip, only: (i, j) => !berth(i, j) });
    K.grid(lin(() => low), W.walnut, { flip: !flip, only: berth });
    strip((s, y) => tLin(s, y) - 0.004, L0, L1, () => ROW[0] - 0.05, () => ROW[0] - 0.04, W.trim, -1);
    K.grid(lin((s) => [ROW[1] - 0.004, (ROW[1] + sheer(s) - 0.08) / 2, sheer(s) - 0.08]), W.lining, { flip: !flip });
    row(tLin, -1, W.lining, W.lining, L0, L1);
    // inboard lining where the hulls stand free of the bridgedeck (shower to port, berth to starboard)
    const li = sd < 0 ? range(11.36, L1, 0.2) : [10.2, 10.4, 10.568, 10.605, ...range(10.7, 12.26, 0.2)];
    K.grid(li.map((s) => [0, 0.2, 0.42, 0.5, 0.62, 0.8, 1.4, sheer(s) - 0.08].map((y) => new THREE.Vector3(sd * tLinIn(s, y), y, -s))),
      sd < 0 ? W.gloss : W.cabin, { flip });

    // ---- side deck, foredeck and bow decks (one ribbon)
    const ds = uniq([...range(3.05, 16.0, 0.3), FRONT.s0, FRONT.s1, FRONT.s1 + 0.001, NOSE, NOSE + 0.001]);
    const rail = (f) => ds.map((s) => [sd * f(s), sheer(s), s]);
    K.band(rail(deckInner), rail((s) => Math.max(Do(s), deckInner(s) + 0.01)), M.gel, { face: [0, 1, 0] });
    // grey non-skid panels with smooth white margins between them
    const cuts = [3.07, 4.5, 6.0, 7.36, 8.5, 9.72, 10.9, 12.4, 13.9, 15.35];
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i] + 0.025, b = cuts[i + 1] - 0.025, q = uniq([a, ...ds.filter((s) => s > a && s < b), b]);
      const inn = (s) => (s > 9.75 && s < NOSE ? Math.max(1.42, deckInner(s)) : Math.max(deckInner(s), s > 8.5 && s < 9.72 ? 2.12 : 0)) + 0.06;
      K.band(q.map((s) => [sd * inn(s), sheer(s) + 0.004, s]), q.map((s) => [sd * (Do(s) - 0.1), sheer(s) + 0.004, s]), W.deck, { face: [0, 1, 0] });
    }
    // walkable part: clear of the cabin side, the daggerboard, the mast and the edge
    const clear = (s) => (sd > 0 && s > 10.7 && s < 11.58 ? 2.72 : s > 7.42 && s < 8.42 ? 3.14 : s <= FRONT.s0 ? SIDE + 0.22 : s <= FRONT.s1 ? deckInner(s) + 0.3 : s < 9.6 ? 0.3 : deckInner(s));
    const ns = uniq([...ds, 7.42, 8.42, 9.6, 10.7, 11.58]).filter((s) => s <= 15.6);
    for (let i = 0; i < ns.length - 1; i++) {
      const a = ns[i], b = ns[i + 1];
      if (b - a < 0.01) continue;
      const e = (s) => [sheer(s), clear(s + (s === a ? 1e-4 : -1e-4)), Do(s) - 0.14];
      const [ya, ia, oa] = e(a), [yb, ib, ob] = e(b);
      const g = new THREE.BufferGeometry();
      const v = [[ia, ya, a], [oa, ya, a], [ob, yb, b], [ia, ya, a], [ob, yb, b], [ib, yb, b]];
      const o = sd > 0 ? v : [v[0], v[2], v[1], v[3], v[5], v[4]];
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.flatMap(([u, y, s]) => [sd * u, y, -s]), 3));
      K.nav.push(g);
    }
    // toe rail
    const ts = range(3.05, 15.9, 0.6);
    K.pipe(ts.map((s) => [sd * (Do(s) - 0.03), sheer(s) + 0.02, s]), 0.022, M.gel);

    // ---- cockpit bulwark: inner face (with the same opening) and cap
    const bs = uniq([...range(0.05, 3.05, 0.2), 0.6, 0.601, 0.93, 0.931, 1.35, 1.8, 2.72]);
    const floorAt = (s) => (s <= 0.6 ? STEPS[0][2] : s <= 0.93 ? STEPS[1][2] : Y.sole);
    const tb = (s) => Math.min(BULWARK, Do(s) - 0.13);
    const inner = (ss, lo, hi) => K.band(ss.map((s) => [sd * tb(s), lo(s), s]), ss.map((s) => [sd * tb(s), hi(s), s]), M.gel, { face: [-sd, 0, 0] });
    inner(bs.filter((s) => s <= 1.35), (s) => floorAt(s) - 0.04, sheer);
    const mid = bs.filter((s) => s >= 1.35 && s <= 2.72);
    inner(mid, OPENINGS.bulwark.hi, sheer);
    inner([2.72, 2.8, 2.85], OPENINGS.bulwark.hi, sheer); inner([2.85, 3.05], () => 1.8, sheer);
    K.band(bs.map((s) => [sd * tb(s), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });
    // reveals of the opening: sill and head, carried on to the bent pane that closes its forward end
    const across = (f, up) => K.band(mid.map((s) => [sd * tb(s), f(s), s]), mid.map((s) => [sd * tOut(s, f(s)), f(s), s]), M.gel, { face: [0, up, 0] });
    across(() => Y.sole, 1); across(OPENINGS.bulwark.hi, -1);
    const corner = [[BULWARK, 2.72], ...[2.72, 2.85, 3.0, OPENINGS.aft.s[0]].map((s) => [Do(s), s]), ...wrap(0, 0).reverse().slice(1)];
    H.prism(corner, Y.sole - 0.005, Y.sole + 0.005, M.gel); H.prism(corner, 1.65, 1.665, M.gel);

    // ---- transom platform and step
    STEPS.forEach(([sa, sb, y], k) => {
      const sm = (sa + sb) / 2;
      H.prism([[2.08, sa], [tb(sa), sa], [tb(sm), sm], [tb(sb), sb], [2.08, sb]], y - 0.05, y, W.deck);
      walkRect(K, sd * 2.2, sd * (tb(sa) - 0.12), sa + (k ? -0.05 : 0.1), sb, y);
      H.wallS(sb, 2.08, tb(sb), y, k ? Y.sole : STEPS[1][2], -1, M.gel);
    });
    H.box(2.15, 3.5, 0.03, 0.07, 0.36, 0.45, M.black);                    // rubbing strake

    // ---- steps from the cockpit up to the side deck: seat plate, then the moulded step
    H.box(2.84, 3.56, 2.46, 2.8, 1.54, 1.585, M.gel); H.rod([2.95, Y.sole, 2.54], [2.95, 1.54, 2.54], 0.022, M.steel);
    walkRect(K, sd * 2.84, sd * 3.56, 2.42, 2.82, 1.585);
    flat(K, [[sd * 2.76, 2.8], [sd * BULWARK, 2.8], [sd * BULWARK, 3.05], [sd * 2.76, 3.05]], 1.8, W.deck);
    walkRect(K, sd * 2.84, sd * 3.54, 2.8, 3.1, 1.8);
    H.wallS(3.05, SIDE, BULWARK, 1.8, sheer(3.05), -1, M.gel);

    // ---- lifelines, gates and bow rails
    const rs = [3.15, 4.55, 6.1, 7.6, 8.7, 10.7, 12.65, 14.5];
    const top = rs.map((s) => [sd * (Do(s) - 0.08), sheer(s) + 0.62, s]);
    rs.forEach((s, i) => K.rod([top[i][0], sheer(s), s], top[i], 0.013, M.black));
    const bow = [sd * 2.95, sheer(15.5) + 0.62, 15.5], bin = [sd * (Di(14.9) + 0.1), sheer(14.9) + 0.62, 14.9];
    for (const b of [bow, bin]) K.rod([b[0], b[1] - 0.62, b[2]], b, 0.013, M.black);
    K.pipe([top[7], bow, bin], 0.014, M.black); K.pipe([top[7], bow, bin].map(([t, y, s]) => [t, y - 0.3, s]), 0.01, M.black);
    const aft = [sd * (Do(2.3) - 0.12), sheer(2.3), 2.3];
    K.pipe([aft, [aft[0], aft[1] + 0.58, 2.62], top[0]], 0.014, M.black);
    for (const d of [0, 0.3]) K.pipe(top.map(([t, y, s]) => [t, y - d, s]), 0.004, M.steel);

    // ---- daggerboard (part lowered, as in the builder's side view) and rudder
    K.as(sd < 0 ? 'board0' : 'board1', () => K.add(foil(0.75, 0.1, 4.45).translate(sd * 2.95, 0.72, -7.93), M.gel), { at: [sd * 2.95, sheer(7.9) + 0.03, 7.93], top: 2.945, tip: -1.505 });
    fin(K, sd * C, { root: [0.54, 1.05], tip: [0.63, 1.03], y0: -0.05, y1: -1.05, thick: 0.065, corners: RUDDER }, M.antifoul);
  }

  // ---- cockpit floor, one level with the saloon; the aft platform continues it
  flat(K, [[-BULWARK, 0.93], [-2.08, 0.93], [-2.08, 1.92], [2.08, 1.92], [2.08, 0.93], [BULWARK, 0.93], [BULWARK, 2.82], [-BULWARK, 2.82]], Y.sole, W.deck);
  K.prism(rrect(-2.05, 2.05, 1.03, 1.905, 0.14, 4), Y.sole - 0.12, Y.sole, W.deck);
  walk(K, [[-3.48, 0.9], [-2.18, 0.9], [-2.0, 1.12], [2.0, 1.12], [2.18, 0.9], [3.48, 0.9], [3.48, 2.66], [-3.48, 2.66]], Y.sole);

  for (const sd of [-1, 1]) K.quad([[sd * 2.082, Y.sole - 0.08, 0.93], [sd * 2.082, Y.sole - 0.08, 1.95], [sd * 2.082, Y.sole - 0.001, 1.95], [sd * 2.082, Y.sole - 0.001, 0.93]], M.gel, { face: [-sd, 0, 0] }); // closes the slot beside the platform

  // ---- bridgedeck: underside and ends
  K.quad([[-1.36, Y.under, 1.93], [1.36, Y.under, 1.93], [1.36, Y.under, NOSE], [-1.36, Y.under, NOSE]], M.gel, { face: [0, -1, 0] });
  const yF = sheer(NOSE);
  const edge = [0.42, 0.6, 0.8, 1, 1.5, yF].map((y) => [C - uIn(NOSE, y, Di(NOSE)) + 0.01, y]);
  K.sheet(NOSE, [[-1.42, Y.wing], [-1.36, Y.under], [1.36, Y.under], [1.42, Y.wing], ...edge, ...edge.slice().reverse().map(([t, y]) => [-t, y])], M.gel2);
  K.sheet(1.93, [[-2.1, 0.42], [-1.42, Y.wing], [-1.36, Y.under], [1.36, Y.under], [1.42, Y.wing], [2.1, 0.42], [2.1, Y.sole - 0.005], [-2.1, Y.sole - 0.005]], M.gel2);

  // ---- foredeck ahead of the windscreen: plinth for the mast, jib track, anchor lockers
  const PL = [[-1.95, 9.66], [-1.0, 9.6], [0, 9.57], [1.0, 9.6], [1.95, 9.66]], yP = sheer(9.3) + 0.07;
  const foot = [[2.1, 8.5], [FRONT.t1, FRONT.s1], [-FRONT.t1, FRONT.s1], [-2.1, 8.5]];
  K.prism([...PL, ...foot], 2.1, yP, M.gel);
  walk(K, [[-1.8, 9.6], [-0.3, 9.52], [-0.3, 9.1], [-1.15, 9.15], [-1.9, 8.75]], yP);
  walk(K, [[0.3, 9.52], [1.8, 9.6], [1.9, 8.75], [1.15, 9.15], [0.95, 9.0], [0.12, 9.0], [0.3, 9.15]], yP);
  K.pipe(PL.map(([t, s]) => [t * 0.94, yP + 0.02, s - 0.05]), 0.02, M.black);
  for (const t of [-1.02, 1.02]) K.box(t - 0.05, t + 0.05, 9.5, 9.62, yP, yP + 0.07, M.black);
  for (const sd of [-1, 1]) {
    K.wall([[sd * 2.86, 8.0], [sd * 2.02, 9.7]], sheer(8.8) - 0.05, sheer(8.8) + 0.14, 0.07, M.gel);
    K.box(sd * 0.12, sd * 1.35, 9.78, 10.42, sheer(10) - 0.02, sheer(10) + 0.018, M.gel2);
  }

  // ---- trampolines either side of the central beam
  const ns = range(10.6, 15.12, 0.3);
  for (const sd of [-1, 1]) {
    const yN = (s) => sheer(s) - 0.07;
    K.band(ns.map((s) => [sd * 0.33, yN(s), s]), ns.map((s) => [sd * (Di(s) - 0.09), yN(s), s]), W.net, { face: [0, 1, 0] });
  }
  for (let i = 0; i < ns.length - 1; i++) {
    const a = ns[i] - (i ? 0 : 0.08), b = ns[i + 1], ta = Di(a) + 0.1, tb = Di(b) + 0.1; // overlaps the foredeck
    if (b < 14.5) { walk(K, [[-ta, a], [ta, a], [tb, b], [-tb, b]], sheer(a) - 0.03); continue; }
    for (const sd of [-1, 1]) walk(K, [[sd * 0.4, a], [sd * ta, a], [sd * tb, b], [sd * 0.4, b]], sheer(a) - 0.03); // clear of the forestay
  }
  const yB = sheer(15.2) - 0.1;
  const beam = (t, dy) => ns.map((s) => [t, sheer(s) + dy, s]);              // central longitudinal beam, along the sheer
  K.band(beam(-0.27, -0.05), beam(0.27, -0.05), M.gel, { face: [0, 1, 0] });
  K.band(beam(-0.2, -0.3), beam(0.2, -0.3), M.gel, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) K.band(beam(sd * 0.2, -0.3), beam(sd * 0.27, -0.05), M.gel, { face: [sd, 0, 0] });
  K.rod([-2.62, yB, 15.25], [2.62, yB, 15.25], 0.11, M.gel, { seg: 14 });
  loft(K, M.gel, [[15.2, 0.12, 0.1], [16.2, 0.1, 0.085], [17.18, 0.075, 0.055], [17.28, 0.06, 0.04]].map(([s, a, b]) => oval([0, yB + (2.03 - yB) * (s - 15.25) / 2.03, s], a, b, 12, 0.4)), { ends: true }); // bowsprit: a flat-topped box
  K.rod([0, 2.0, 17.13], [0, 2.2, 17.13], 0.014, M.steel);
  K.rod([0, 2.0, 17.2], [0, 0.95, 15.5], 0.006, M.steel);                  // bobstay (to its bridle)
  for (const sd of [-1, 1]) {
    K.rod([0, 0.95, 15.5], [sd * 2.8, 0.75, 16.05], 0.006, M.steel);
  }
  tube(K, M.gel, [[-0.5, yB, 15.25], [-0.36, 2.55, 15.28], [-0.2, 3.0, 15.33], [-0.09, 3.17, 15.35], [0.09, 3.17, 15.35], [0.2, 3.0, 15.33], [0.36, 2.55, 15.28], [0.5, yB, 15.25]], 0.05, { n: 26, seg: 10 }); // striker over the beam
}

/**
 * The after cabins' window, one bent pane without a frame: across the transom wall, round the corner and along the topsides
 * to its pointed end. With the bent wall above and below it, outside and in, and a small opening port beside the berth.
 */
function wrapWindow(K, M, W, sd) {
  const O = OPENINGS.aft, side = uniq([...range(O.s[0], O.s[1], 0.25), 4.35, 4.85]).slice(1);
  const at = (f) => ([u, s]) => [sd * u, f(s), s];
  const bent = (p, lo, hi, mat, dir) => K.grid(p.map((q) => [lo, hi].map((f) => { const [t, y, s] = at(f)(q); return new THREE.Vector3(t, y, -s); })), mat, { flip: (dir < 0) !== (sd < 0) });
  const pane = (a, b) => [[WRAP.u0, WRAP.s + b], [(WRAP.u0 + WRAP.u1) / 2, WRAP.s + b], ...wrap(a, b), ...side.map((s) => [Do(s) - a, s])];
  const skin = pane(0, 0), lining = pane(0.05, 0.06);
  bent(skin, O.lo, O.hi, W.paneOut, 1); bent(pane(0.004, 0.004), O.lo, O.hi, W.paneIn, -1);
  for (const [f, up] of [[O.lo, 1], [O.hi, -1]]) K.band(lining.map(at(f)), skin.map(at(f)), W.lining, { face: [0, up, 0] });
  K.quad([[0, O.lo], [0.06, O.lo], [0.06, O.hi], [0, O.hi]].map(([d, f]) => [sd * WRAP.u0, f(WRAP.s), WRAP.s + d]), W.lining, { face: [sd, 0, 0] });
  // the wall round the corner: gelcoat outside, lining inside, up to the ceiling under the side-deck step
  const out = wrap(0, 0), inn = wrap(0.05, 0.06);
  bent(out, () => Y.sole, O.lo, M.gel, 1); bent(out, O.hi, () => 1.655, M.gel, 1);
  bent(inn, () => 0.68, O.lo, W.cabin, -1); bent(inn, O.hi, () => 1.762, W.cabin, -1);
  for (const [s, way] of [[WRAP.s - 0.004, 'aft'], [WRAP.s + 0.012, 'fwd']]) catchFrame(K, M, W, [sd * 3.15, 1.46, s], way, 0.32, 0.2);
}

/** Vertical foil: chord along s, centred on the origin. */
function foil(chord, thick, h) {
  const sh = new THREE.Shape(), n = 14;
  for (let i = 0; i <= n; i++) {
    const a = (2 * Math.PI * i) / n, x = (chord / 2) * Math.cos(a), z = (thick / 2) * Math.sin(a);
    if (i) sh.lineTo(z, x); else sh.moveTo(z, x);
  }
  return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0);
}
