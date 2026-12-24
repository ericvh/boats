// Hulls, interior hull lining, bridgedeck, side decks, sugar scoops, trampolines.
// Built on the Cruising cat 51's hull module, with this boat's lines, windows, sterns and stub keels. Windows, decks and
// sterns are measured from the builder's drawings (NOTES.md).

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { SPEC, C, Y, Do, Di, wl, yk, sheer, base, scoopTop, stepY, STEPS, uOut, tOut, tLin } from './lines.js';
import { tube, disc, slab, rr, stanchion, cleat, block } from '../cruisingcat51/fittings.js';
import { fin, RUDDER } from '../cruisingcat50/util.js';

const KI = 7;  // rows on the inboard side above the waterline
const NB = 5;  // rows per side below the waterline
export const HULL_WINDOWS = [[3.43, 5.06], [6.38, 9.1], [10.36, 11.99]];   // square-ended panes in a black surround (measured)
export const WIN_Y = [1.11, 1.5];   // tinted band outside; inside, only the upper part is open
export const WIN_IN = 1.14;
export const PORTLIGHTS = [4.6, 8.55, 11.5];      // centres of the opening lights
export const PANES = [4.27, 7.3, 8.2, 11.17];     // joints between the panes
export const AFT = 3.25;                          // after end of the side decks, and the bulkhead under it
const RECESS = [3.3, 12.14, 1.04, 1.76];          // the shallow recess the windows lie in: ends, bottom, and the crease that carries on fore and aft
const STRIPE = [0.42, 0.5];                       // the thin dark line low on the topsides
const TAFT = 2.05;                                // inboard side of the platforms

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);

const inWindow = (a, b) => HULL_WINDOWS.some(([w0, w1]) => a >= w0 - 1e-6 && b <= w1 + 1e-6);

/** Lower edge of the window band. */
const winLow = () => WIN_Y[0];
function outLevels(s) {
  const sh = sheer(s), lv = [winLow(s), WIN_Y[1], 1.68];
  return [0.12, ...STRIPE, ...(sh > 1.72 ? [lv[0], lv[1], (lv[1] + sh) / 2] : lv.map((y) => lerp(STRIPE[1], sh, (y - STRIPE[1]) / (1.8 - STRIPE[1])))), sh];
}

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(s, f) {
  const w = wl(s);
  // Under the bridgedeck the hull flares inboard into a "wing", then up to the bridgedeck.
  const A = [[-w, 0], [-(w + 0.1), Y.wing - 0.1], [-(C - 1.62), Y.wing], [-(C - 1.56), Y.under]];
  const brk = [0, 3 / 7, 5 / 7, 1];
  let k = 0;
  while (k < 2 && f > brk[k + 1]) k++;
  const g = (f - brk[k]) / (brk[k + 1] - brk[k]);
  let u = lerp(A[k][0], A[k + 1][0], g), y = lerp(A[k][1], A[k + 1][1], g);
  const bow = smooth(11.8, 12.1, s), stern = 1 - smooth(1.2, 1.5, s);
  if (bow > 0) { // free-standing bows: straight up to the inner deck edge
    u = lerp(u, -(w + (C - Di(s) - w) * Math.pow(f, 0.75)), bow);
    y = lerp(y, sheer(s) * f, bow);
  }
  if (stern > 0) { // sugar scoops: up to just under the transom steps
    u = lerp(u, -(w + (C - TAFT - w) * Math.pow(f, 0.75)), stern);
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

/** Flat shape laid on the outboard topside, from an outline of [s, y] points, standing `off` proud of it. */
function patch(K, sd, outline, mat, off = 0.004) {
  const P = outline.map(([s, y]) => new THREE.Vector3(sd * (tOut(s, y) + off), y, -s)), pos = [];
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline.map(([s, y]) => new THREE.Vector2(s, y)), [])) {
    const n = ab.subVectors(P[b], P[a]).cross(ac.subVectors(P[c], P[a]));
    for (const k of n.x * sd > 0 ? [a, b, c] : [a, c, b]) pos.push(P[k].x, P[k].y, P[k].z);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.add(g, mat);
}

/** Moulding swept along a deck edge: prof = [[inwards, up], ...] measured from the edge u(s) at deck height. */
function lip(K, sd, ss, u, prof, mat, dir = 1) {
  const k = (s) => 1 - 0.85 * smooth(15.1, 15.35, s);             // dying away towards the stem
  K.grid(ss.map((s) => prof.map(([d, y]) => new THREE.Vector3(sd * (u(s) - dir * d * k(s)), sheer(s) + y * k(s), -s))), mat, { face: [0, 1, 0] });
}

function deckInner(s) {
  if (s < 5.5) return 2.0;                                    // cockpit coaming
  if (s <= 8.6) return 2.74;                                  // foot of the saloon sides
  if (s <= 9.8) return lerp(2.74, 1.95, (s - 8.6) / 1.2);    // the curved corner of its front
  if (s <= 10.35) return lerp(1.95, WELL.u, (s - 9.8) / 0.55);
  if (s <= 12.1) return WELL.u;                               // the forward cockpit
  return Di(s);                                               // bows
}
/** The forward cockpit, let into the foredeck: half-breadth, ends, sole. */
export const WELL = { u: 1.8, s0: 10.35, s1: 12.1, y: 1.5 };

export function buildHulls(K, M) {
  const st = uniq([
    ...range(0.05, 15.3, 0.22), 0.12, 0.53, 0.87, 0.96, 1.0, 1.03, 1.2, 1.4, 1.5, 1.78, 1.92, 2.06, ...HULL_WINDOWS.flat(), 11.8, 11.95, 12.1, 15.0, 15.1, 15.15, 15.2, 15.28, 15.33, 15.35,
  ]);
  const jOut = KI + 2 * NB + 1; // first outboard row above the waterline
  const jWin = jOut + 3;        // cell between the window-bottom and window-top rows

  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    // ---- outer skin
    const P = st.map((s) => {
      const w = wl(s), kd = yk(s), row = [];
      for (let j = KI; j >= 1; j--) row.push(inboard(s, j / KI));
      for (let j = 0; j <= 2 * NB; j++) {
        const a = (Math.PI * j) / (2 * NB);
        row.push([-w * Math.cos(a), kd * Math.sin(a)]);
      }
      for (const y of outLevels(s)) row.push([uOut(s, y), y]);
      const y0 = base(s);
      return row.map(([u, y]) => new THREE.Vector3(sd * (C + u), Math.max(y, y0), -s));
    });
    const flip = sd < 0;
    const win = (i, j) => j === jWin && inWindow(st[i], st[i + 1]);
    const wet = (j) => j >= KI - 1 && j < jOut, boot = (j) => j === jOut + 1;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !boot(j) && !win(i, j) });
    K.grid(P, M.stripe, { flip, only: (i, j) => boot(j) });
    K.grid(P, M.winGlass, { flip, only: win });
    fan(K, P[0], M.gel, 1); fan(K, P[P.length - 1], M.gel, -1);
    fin(K, sd * C, { root: [5.7, 9.3], tip: [5.95, 8.75], y0: -0.6, y1: -SPEC.draft, thick: 0.32 }, M.antifoul);
    fin(K, sd * C, { root: [1.5, 2.17], tip: [1.61, 2.14], y0: -0.18, y1: -1.12, thick: 0.08, corners: RUDDER }, M.antifoul);
    // the stripe comes round the inboard side of the bow only
    const bowIn = (s, y) => { const f = (y / sheer(s)) * KI, k = Math.floor(f), a = inboard(s, k / KI), b = inboard(s, (k + 1) / KI); return sd * (C + lerp(a[0], b[0], f - k) - 0.004); };
    const bs0 = st.filter((s) => s >= 12.1 && s <= 15.28);
    K.grid(bs0.map((s) => [STRIPE[0], sheer(s) * (2 / KI) > STRIPE[0] ? Math.min(sheer(s) * (2 / KI), STRIPE[1]) : (STRIPE[0] + STRIPE[1]) / 2, STRIPE[1]].map((y) => new THREE.Vector3(bowIn(s, y), y, -s))), M.stripe, { face: [-sd, 0, 0] });

    // ---- hull windows: dark film on the glass, pointed black ends, joints, and the rims of the opening lights
    for (const [a, b] of HULL_WINDOWS) {
      const ss = st.filter((s) => s >= a - 1e-6 && s <= b + 1e-6), at = (s, y) => [sd * (tOut(s, y) + 0.003), y, s];
      K.band(ss.map((s) => at(s, winLow(s))), ss.map((s) => at(s, WIN_Y[1])), M.tint, { face: [sd, 0, 0] });
    }
    const lo = WIN_Y[0], hi = WIN_Y[1], e = 0.05;
    for (const [a, b] of HULL_WINDOWS) for (const q of [[a - e, a + 0.02, lo, hi], [b - 0.02, b + e, lo, hi], [a - e, b + e, lo - e, lo + 0.005], [a - e, b + e, hi - 0.005, hi + e]])
      patch(K, sd, range(q[0], q[1], 0.4).map((s) => [s, q[2]]).concat(range(q[0], q[1], 0.4).reverse().map((s) => [s, q[3]])), M.hatch);
    for (const s of PANES) patch(K, sd, [[s - 0.005, winLow(s)], [s + 0.005, winLow(s)], [s + 0.005, hi], [s - 0.005, hi]], M.crease, 0.006);
    for (const s of PORTLIGHTS) {
      const q = rr(s - 0.24, s + 0.24, 1.17, 1.44, 0.04, 3);
      tube(K, q.map(([a, y]) => [sd * (tOut(a, y) + 0.005), y, a]), 0.008, M.wire, { closed: true, seg: 4 });
    }
    // the crease of the recess round the windows: along under them, up at both ends, and on along the topsides fore and aft
    const [ra, rb, rl, rh] = RECESS, cr = (pts) => tube(K, pts.map(([s, y]) => [sd * (tOut(s, y) + 0.001), y, s]), 0.006, M.crease, { seg: 4 });
    cr([[2.05, 1.52], [2.6, 1.525], [ra - 0.06, 1.53], [ra + 0.02, rl + 0.03], ...range(ra + 0.1, rb - 0.1, 0.7).map((s) => [s, rl]), [rb - 0.02, rl + 0.03], [rb + 0.03, rh - 0.24], ...range(12.3, 14.4, 0.5).map((s) => [s, 1.5])]);
    // exhaust and skin fittings, all just under the stripe
    for (const [s, y, r] of [[1.7, 0.2, 0.05], [2.3, 0.22, 0.018], [3.7, 0.23, 0.014], [3.95, 0.23, 0.014], [8.6, 0.23, 0.014], [8.75, 0.23, 0.014], [8.9, 0.23, 0.014]]) {
      disc(K, [sd * (tOut(s, y) - 0.01), y, s], r, 0.02, M.black, [sd, 0.1, 0], 10);
      disc(K, [sd * (tOut(s, y) - 0.01), y, s], r * 1.35, 0.014, M.steel, [sd, 0.1, 0], 10);
    }
    // chainplate: half-round stainless plate bolted to the topside under the deck edge
    const sc = 5.2, yc = sheer(sc) - 0.005;
    patch(K, sd, [[sc + 0.1, yc], ...Array.from({ length: 9 }, (_, k) => [sc + 0.1 * Math.cos((k * Math.PI) / 8), yc - 0.13 - 0.09 * Math.sin((k * Math.PI) / 8)]), [sc - 0.1, yc]], M.steel, 0.008);
    for (const [ds, dy] of [[-0.05, -0.04], [0.05, -0.04], [-0.05, -0.12], [0.05, -0.12], [0, -0.18]]) disc(K, [sd * (tOut(sc + ds, yc + dy) + 0.004), yc + dy, sc + ds], 0.014, 0.012, M.alu, [sd, 0, 0], 6);

    // ---- interior lining (outboard side of the accommodation)
    const ls = uniq([...range(AFT, 12.8, 0.25), ...HULL_WINDOWS.flat()]);
    const L = ls.map((s) => {
      const top = sheer(s) - 0.1;
      return [Y.hullSole - 0.02, 0.15, 0.7, WIN_IN, WIN_Y[1], (WIN_Y[1] + top) / 2, top]
        .map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s));
    });
    K.grid(L, M.liner, { flip: !flip, only: (i, j) => !(j === 3 && inWindow(ls[i], ls[i + 1])) });
    // returns closing the gap between lining and skin round the window openings
    for (const [a, b] of HULL_WINDOWS) {
      const ss = ls.filter((s) => s >= a - 1e-6 && s <= b + 1e-6);
      for (const [y, up] of [[WIN_IN, 1], [WIN_Y[1], -1]]) K.band(ss.map((s) => [sd * tLin(s, y), y, s]), ss.map((s) => [sd * (tOut(s, y) - 0.002), y, s]), M.black, { face: [0, up, 0] });
      for (const [s, f] of [[a, 1], [b, -1]]) H.wallS(s, tLin(s, 1.3), tOut(s, 1.3), WIN_IN, WIN_Y[1], f, M.black);
    }

    // ---- side deck, foredeck and bow decks (one ribbon)
    const ds = uniq([...range(AFT, 15.35, 0.3), 5.5, 5.5001, 8.6, 9.2, 9.6, 9.8, 10.35, 12.1, 12.1001, 15.1, 15.18, 15.28, 15.33]);
    const deck = (from, to, uIn, uOut, mat = M.nonskid, up = 0) => {
      const ss = ds.filter((s) => s >= from - 1e-6 && s <= to + 1e-6);
      K.band(ss.map((s) => [sd * uIn(s), sheer(s) + up, s]), ss.map((s) => [sd * uOut(s), sheer(s) + up, s]), mat, { walk: !up, face: [0, 1, 0] });
    };
    deck(AFT, 15.35, deckInner, Do);
    // smooth gelcoat margins round the non-skid panels
    deck(AFT, 15.1, (s) => Do(s) - 0.15, (s) => Do(s) - 0.08, M.gel, 0.0035);
    deck(5.5001, 8.6, deckInner, (s) => deckInner(s) + 0.07, M.gel, 0.0035);
    deck(12.1001, 15.1, (s) => Di(s) + 0.06, (s) => Math.min(Di(s) + 0.12, Do(s) - 0.15), M.gel, 0.0035);
    for (const s of [3.8, 5.6, 7.35, 8.65, 10.1, 11.2, 12.4, 13.6]) {
      const a = s < 5.5 ? 2.2 : s < 9 ? 2.87 : s < 12.1 ? 2.1 : Di(s) + 0.12, y = (q) => sheer(q) + 0.0035;
      H.quad([[a, y(s), s], [Do(s) - 0.15, y(s), s], [Do(s) - 0.15, y(s + 0.06), s + 0.06], [a, y(s + 0.06), s + 0.06]], M.gel, { face: [0, 1, 0] });
    }
    // rounded gunwale standing 5 cm above the deck, and a softer lip along the inner edge of the bows
    const gs = ds;
    lip(K, sd, gs, Do, [[0, -0.004], [0.002, 0.022], [0.014, 0.041], [0.034, 0.05], [0.055, 0.044], [0.072, 0.024], [0.084, 0]], M.gel);
    lip(K, sd, ds.filter((s) => s >= 12.1001), Di, [[0, -0.03], [0.004, -0.004], [0.018, 0.012], [0.036, 0.013], [0.06, 0]], M.gel, -1);

    // cockpit coaming: inboard face, and the raised moulding along it that the settees lean on
    const cs = [2.84, AFT, 3.8, 4.4, 4.93, 5.6];
    K.band(cs.map((s) => [sd * 1.9, Y.sole, s]), cs.map((s) => [sd * 1.9, sheer(s) + 0.002, s]), M.gel, { face: [-sd, 0, 0] });
    slab(K, rr(...[sd * 1.88, sd * 2.2].sort((a, b) => a - b), 2.84, 4.86, 0.05, 3), 1.78, 2.02, M.gel, 0.03, { seg: 3 });
    H.quad([[1.9, sheer(4.86), 4.86], [2.01, sheer(4.86), 4.86], [2.01, sheer(5.6), 5.6], [1.9, sheer(5.6), 5.6]], M.nonskid, { face: [0, 1, 0], walk: true });

    // the after ends of the coaming and the side deck, with the aft cabin's window in it under a teak step up to the deck
    const uA = Do(AFT) - 0.14, yA = sheer(AFT), W = [2.2, 3.0, 1.06, 1.42];
    H.wallS(2.84, 1.9, 2.1, Y.sole, 1.9, -1, M.gel);
    H.wallU(2.1, 2.84, AFT, Y.sole, 1.9, 1, M.gel);
    H.sheet(AFT, [[2.1, Y.sole], [uA, Y.sole], [uA, yA], [2.1, yA]], M.gel2, { holes: [[[W[0], W[2]], [W[1], W[2]], [W[1], W[3]], [W[0], W[3]]]] });
    H.quad([[W[0], W[2], AFT], [W[1], W[2], AFT], [W[1], W[3], AFT], [W[0], W[3], AFT]], M.hullGlass);
    for (const [a, b, c, d] of [[W[0], W[1], W[2], W[2] + 0.03], [W[0], W[1], W[3] - 0.03, W[3]], [W[0], W[0] + 0.03, W[2], W[3]], [W[1] - 0.03, W[1], W[2], W[3]]]) H.box(a, b, AFT - 0.015, AFT + 0.01, c, d, M.black);
    for (const [a, b, s0, s1, y] of [[2.1, uA + 0.02, 3.0, AFT + 0.02, 1.54], [3.06, uA, 2.76, 3.02, 1.25]]) {
      H.box(a, b, s0, s1, y - 0.06, y - 0.02, M.gel);
      H.box(a + 0.02, b - 0.02, s0 + 0.02, s1 - 0.01, y - 0.025, y, M.teak, { walk: true });
    }
    H.wallS(2.78, 3.08, uA, Y.sole, 1.2, -1, M.gel); H.wallU(3.08, 2.78, AFT, Y.sole, 1.2, -1, M.gel);

    // bulwark around the aft deck and scoops: inner face + rounded cap
    const bs = uniq([...range(0.05, 3.4, 0.15), 1.0, 1.03, 1.1, 1.4, 1.78, 1.92, 2.06, ...STEPS.flatMap(([, b]) => [b, b + 0.0001])]);
    K.band(bs.map((s) => [sd * (Do(s) - 0.14), stepY(s) - 0.03, s]), bs.map((s) => [sd * (Do(s) - 0.14), sheer(s), s]),
      M.gel, { face: [-sd, 0, 0] });
    const grow = (s) => 1 + 1.5 * smooth(2.4, 3.2, s);           // the cap swells into the gunwale
    const bc = bs.filter((s) => s >= 0.96 - 1e-6);
    K.grid(bc.map((s) => [[0, -0.002], [0.004, 0.011], [0.018, 0.02], [0.07, 0.02], [0.122, 0.02], [0.136, 0.011], [0.14, -0.002]].map(([d, y]) =>
      new THREE.Vector3(sd * (Do(s) - d), sheer(s) + y * (d < 0.1 ? grow(s) : 1), -s))), M.gel, { face: [0, 1, 0] });

    // sugar scoops: a long platform by the water, then one more step; teak let into white mouldings
    STEPS.forEach(([sa, sb, y], k) => {
      const ss = range(sa, sb, 0.31), nose = k ? 0.03 : 0, e = (s) => Do(s) - (k ? 0.13 : 0.004), i = 0.05;
      const line = (d) => [[TAFT + d, sa - nose + d], ...ss.map((s) => [e(s) - (k ? d : d + 0.05), Math.min(Math.max(s, sa - nose + d), sb)]), [TAFT + d, sb]].map(([u, s]) => [sd * u, s]);
      slab(K, line(0), y - 0.07, y - 0.004, M.gel, 0.014, { walk: true });
      K.prism(line(i), y - 0.012, y, M.teak, { walk: true });
      const yUp = STEPS[k + 1]?.[2] ?? Y.sole;
      H.wallS(sb, TAFT, e(sb), y - 0.04, yUp - 0.05, -1, M.gel);
      H.box(TAFT, e(sb), sb + 0.002, sb + 0.012, yUp - 0.07, yUp - 0.052, M.crease);
    });
    H.quad([[TAFT, 0.3, 0.9], [TAFT, 0.3, 1.5], [TAFT, Y.sole - 0.04, 1.5], [TAFT, Y.sole - 0.04, 1.33]], M.gel2, { face: [-1, 0, 0] });
    tube(K, [[TAFT + 0.12, 0.56, 0.12], [TAFT + 0.12, 0.62, 0.12], [TAFT + 0.12, 0.62, 0.4], [TAFT + 0.12, 0.56, 0.4]].map(([u, y, s]) => [sd * u, y, s]), 0.011, M.steel, { bend: 0.03 });   // grab bar by the water

    // stanchions on their castings, two lifelines, and the pulpit with its teak seat
    const posts = [3.45, 5.7, 7.6, 9.5, 11.4, 13.0], rail = (s) => sd * (Do(s) - 0.115);
    posts.forEach((s) => stanchion(K, M, [rail(s), sheer(s), s], 0.63));
    const p1 = 14.5, p0 = 13.7, iu = (s) => sd * (Di(s) + 0.1), hT = sheer(p1) + 0.66;
    const hoop = (u) => [[u(p1), sheer(p1), p1], [u(p1), hT, p1], [u(14.23), hT + 0.015, 14.23], [u(13.9), hT - 0.12, 13.9], [u(p0), sheer(p0), p0]];
    for (const u of [rail, iu]) tube(K, hoop(u), 0.0145, M.steel, { bend: 0.09, n: 3, seg: 7 });
    const yT = sheer(14.2) + 0.4;
    tube(K, [[rail(p1), yT, p1], [iu(p1), yT, p1]], 0.012, M.steel); tube(K, [[rail(13.86), yT, 13.86], [iu(13.86), yT, 13.86]], 0.012, M.steel);
    slab(K, [[rail(13.88), 13.86], [rail(14.48), 14.48], [iu(14.48), 14.48], [iu(13.88), 13.86]], yT + 0.01, yT + 0.034, M.teak, 0.006, { seg: 1 });
    for (const [h, k] of [[0.62, 1], [0.32, 0.55]]) tube(K, [...posts.map((s) => [rail(s), sheer(s) + h, s]), [rail(p0 + 0.2 * k), sheer(p0) + h * 0.9, p0 + 0.2 * k]], 0.0045, M.steel, { seg: 4 });
    tube(K, [[rail(3.45), sheer(3.45) + 0.62, 3.45], [rail(2.4), sheer(2.4) + 0.27, 2.4]], 0.0045, M.steel, { seg: 4 });
    const hs = (s) => sd * (Do(s) - 0.07);                       // low hoop over the stern quarter
    tube(K, [[hs(2.45), sheer(2.45), 2.45], [hs(2.42), sheer(2.45) + 0.28, 2.42], [hs(2.05), sheer(2.05) + 0.24, 2.05], [hs(1.75), sheer(1.75) + 0.01, 1.75]], 0.0125, M.steel, { bend: 0.1, seg: 7 });
    for (const s of [1.95, 2.8, 6.45, 13.2]) cleat(K, M, [sd * (Do(s) - (s < 3 ? 0.07 : 0.035)), sheer(s) + (s < 3 ? 0.02 : 0.048), s]);
    // oblong mooring port through the inboard side of the bow, in a steel rim
    const fy = 1.42, fs = 14.0, ft = (s, y) => bowIn(s, y) - sd * 0.006, fp = rr(fs - 0.13, fs + 0.13, fy - 0.06, fy + 0.06, 0.055, 4);
    K.quad([[ft(fs - 0.12, fy - 0.05), fy - 0.05, fs - 0.12], [ft(fs + 0.12, fy - 0.05), fy - 0.05, fs + 0.12], [ft(fs + 0.12, fy + 0.05), fy + 0.05, fs + 0.12], [ft(fs - 0.12, fy + 0.05), fy + 0.05, fs - 0.12]], M.rubber, { face: [-sd, 0, 0] });
    tube(K, fp.map(([s, y]) => [ft(s, y), y, s]), 0.016, M.steel, { closed: true, seg: 6 });
  }

  // bathing ladder, folded flat on the starboard platform
  for (const t of [2.5, 2.82]) tube(K, [[t, 0.58, 0.55], [t, 0.58, 0.1], [t, 0.61, 0.06]], 0.013, M.steel, { bend: 0.03 });
  for (const s of [0.16, 0.29, 0.42]) K.box(2.51, 2.81, s - 0.03, s + 0.03, 0.572, 0.594, M.teak);

  // ---- aft deck (one level with the cockpit): white, with teak planks laid athwartships
  const as = [1.33, 1.6, 1.9, 2.2, 2.5, 2.84, AFT];
  const across = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return g; };
  for (const sd of [-1, 1]) {                                     // either side of the after beam
    const line = (d) => [[1.88, 2.84], [1.88, 2.25], [TAFT, 2.25], [TAFT, 1.33 + d], ...as.map((s, i) => [Do(s) - 0.14 - d, i ? s : s + d]), [2.1, AFT], [2.1, 2.84]].map(([u, s]) => [sd * u, s]);
    K.prism(line(0), Y.sole - 0.06, Y.sole - 0.004, M.gel, { walk: true });
    across(K.prism(line(0.04), Y.sole - 0.01, Y.sole, M.teak, { walk: true }));
  }
  across(K.prism([[-1.88, 2.25], [1.88, 2.25], [1.88, 2.84], [-1.88, 2.84]], Y.sole - 0.012, Y.sole, M.teak, { walk: true }));

  // ---- bridgedeck: underside, forward and aft faces
  const s0 = 1.3, s1 = 12.1, uu = C - 1.56, uw = C - 1.62;
  K.quad([[-uu, Y.under, s0], [uu, Y.under, s0], [uu, Y.under, s1], [-uu, Y.under, s1]], M.gel, { face: [0, -1, 0] });
  const yF = sheer(s1), yW = Y.wing - 0.1, end = (s, u, top) => K.sheet(s, [[-u, yW], [-uw, Y.wing], [-uu, Y.under], [uu, Y.under], [uw, Y.wing], [u, yW], [u, top], [-u, top]], M.gel2);
  end(s1, Di(s1) + 0.35, yF); end(s0, TAFT + 0.02, Y.sole);
  for (const t of [-0.75, 0.75]) {                               // locker vents in the forward face
    disc(K, [t, yF - 0.3, s1 - 0.01], 0.075, 0.02, M.rubber, [0, 0, -1], 14); disc(K, [t, yF - 0.3, s1 - 0.01], 0.09, 0.014, M.steel, [0, 0, -1], 14);
  }

  // ---- trampolines either side of the longeron, laced to white battens
  const ts = range(12.16, 14.45, 0.3), yN = (s) => sheer(s) - 0.06;
  for (const sd of [-1, 1]) {
    const a = (s) => sd * 0.21, b = (s) => sd * (Di(s) - 0.05);
    K.band(ts.map((s) => [a(s), yN(s), s]), ts.map((s) => [b(s), yN(s), s]), M.net, { walk: true, face: [0, 1, 0] });
    for (const [u, w] of [[a, 1], [b, -1]]) K.band(ts.map((s) => [u(s), yN(s) + 0.005, s]), ts.map((s) => [u(s) + sd * w * 0.035, yN(s) + 0.005, s]), M.sail, { face: [0, 1, 0] });
    for (const s of [12.18, 14.41]) K.box(a(s), b(s), s - 0.02, s + 0.02, yN(s) - 0.004, yN(s) + 0.006, M.sail);
    for (let s = 12.28; s < 14.4; s += 0.16) {                  // lacing hooks
      const t = sd * (Di(s) - 0.028);
      block(K, [t, yN(s), s], 0.05, 0.016, 0.02, M.ropeGrey); block(K, [sd * 0.195, yN(s), s], 0.05, 0.016, 0.02, M.ropeGrey);
    }
    for (let t = 0.35; t < 2.15; t += 0.18) block(K, [sd * t, yN(14.45) - 0.004, 14.46], 0.02, 0.016, 0.08, M.ropeGrey);
  }
  // longeron: white moulding with a keeled underside, tapering up into the nose ahead of the crossbeam
  const lon = [[12.1, 0.17, -0.04, -0.26], [13.6, 0.17, -0.04, -0.28], [14.6, 0.165, -0.035, -0.31], [14.9, 0.15, -0.07, -0.27], [15.6, 0.055, -0.09, -0.17]]
    .map(([s, w, a, b]) => [s, w, sheer(Math.min(s, 14.6)) + a, sheer(Math.min(s, 14.6)) + b]);
  K.band(lon.map(([s, w, y]) => [-w, y, s]), lon.map(([s, w, y]) => [w, y, s]), M.gel, { walk: true, face: [0, 1, 0] });
  for (const sd of [-1, 1]) K.band(lon.map(([s, w, y]) => [sd * w, y, s]), lon.map(([s, w, y, b]) => [sd * w * 0.3, b, s]), M.gel, { face: [sd, -0.5, 0] });
  K.band(lon.map(([s, w, , b]) => [-w * 0.3, b, s]), lon.map(([s, w, , b]) => [w * 0.3, b, s]), M.gel, { face: [0, -1, 0] });
  { const [s, w, y, b] = lon[lon.length - 1]; K.quad([[-w, y, s], [w, y, s], [w * 0.3, b, s], [-w * 0.3, b, s]], M.gel, { face: [0, 0, -1] }); }
  // crossbeam: aluminium box section with rounded edges, on brackets inside the bows
  const yB = sheer(14.68) - 0.05;
  K.rbox(-(Di(14.68) + 0.02), Di(14.68) + 0.02, 14.58, 14.78, yB - 0.085, yB + 0.06, M.spar, 0.04);
  for (const sd of [-1, 1]) K.box(sd * (Di(14.68) - 0.1), sd * (Di(14.68) + 0.01), 14.56, 14.8, yB - 0.1, yB + 0.07, M.alu);
}
