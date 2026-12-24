// Hulls, interior hull lining, bridgedeck, side decks, sugar scoops, trampolines. Built the way the Cruising cat 51's are
// (../cruisingcat51/hull.js), on this boat's lines: a chine above the water, square windows, and no companionways from the cockpit.

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { SPEC, C, Y, S, CHINE, Do, Di, wl, yk, sheer, scoopTop, stepY, uOut, tOut, tLin, wingIn } from './lines.js';
import { tube, disc, slab, rr, stanchion, cleat, block } from '../cruisingcat51/fittings.js';
import { fin, RUDDER } from '../cruisingcat50/util.js';

const KI = 7;  // rows on the inboard side above the waterline
const NB = 5;  // rows per side below the waterline
export const HULL_WINDOWS = [[2.89, 4.53], [6.42, 7.72], [9.62, 11.25]];   // an oblong pane to each cabin and one amidships
export const WIN_Y = [0.94, 1.34];               // tinted band outside; inside, only the upper part is open
export const WIN_IN = 1.02;
export const PORTLIGHTS = [4.1, 7.35, 10.1];     // centres of the opening lights
/** Foredeck cockpit: its footwell, let into the deck. */
export const PIT = { s0: 10.02, s1: 10.9, half: 0.74, y: 1.4 };
const STRIPE = [0.3, 0.45];                       // boot stripe

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);

const inWindow = (a, b) => HULL_WINDOWS.some(([w0, w1]) => a >= w0 - 1e-6 && b <= w1 + 1e-6);

/** Heights of the rows of the outboard skin: stripe, chine, windows, deck edge. */
function outLevels(s) {
  const sh = sheer(s), hi = [CHINE[0] - 0.02, ...CHINE, CHINE[1] + 0.03, WIN_Y[0] - 0.1, ...WIN_Y, WIN_Y[1] + 0.1, 1.62];   // (rows close to the chine and the windows keep the shading true)
  if (sh > 1.6) return [0.12, ...STRIPE, ...hi.slice(0, 8), (WIN_Y[1] + 0.1 + sh) / 2, sh];
  return [0.12, ...STRIPE, ...hi, 1.78].map((y) => (y * sh) / 1.78);
}

/** Point on the inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(s, f) {
  const w = wl(s);
  // Under the bridgedeck the hull flares inboard into a "wing", then up to the bridgedeck.
  const W = wingIn(s), A = [[-w, 0], [-(w + 0.1), Y.wing - 0.12], [-(C - W - 0.05), Y.wing], [-(C - W), Y.under]];
  const brk = [0, 3 / 7, 5 / 7, 1];
  let k = 0;
  while (k < 2 && f > brk[k + 1]) k++;
  const g = (f - brk[k]) / (brk[k + 1] - brk[k]);
  let u = lerp(A[k][0], A[k + 1][0], g), y = lerp(A[k][1], A[k + 1][1], g);
  const bow = smooth(S.front, S.front + 0.05, s), stern = 1 - smooth(0.8, 1.05, s);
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
  const k = (s) => 1 - 0.85 * smooth(13.7, 13.99, s);             // dying away towards the stem
  K.grid(ss.map((s) => prof.map(([d, y]) => new THREE.Vector3(sd * (u(s) - dir * d * k(s)), sheer(s) + y * k(s), -s))), mat, { face: [0, 1, 0] });
}

/** Foot of the saloon's glazing, starboard half, [t, s]: along the side, round the corner and across the front. */
export const HOUSE = [[2.76, S.bulk], [2.76, 6.4], [2.74, 7.65], [2.58, 8.4], [2.12, 8.9], [1.5, 9.12], [0, 9.2]];
function deckInner(s) {
  if (s <= S.bulk) return 2.05;                               // cockpit coaming
  const i = HOUSE.findIndex((p) => p[1] >= s - 1e-6);
  if (i > 0) return lerp(HOUSE[i - 1][0], HOUSE[i][0], (s - HOUSE[i - 1][1]) / (HOUSE[i][1] - HOUSE[i - 1][1]));
  if (s > PIT.s0 && s <= PIT.s1) return PIT.half;             // beside the footwell
  if (s <= S.nose) return 0;                                  // full-width foredeck
  return Di(s);                                               // bows
}

export function buildHulls(K, M) {
  const st = uniq([
    ...range(0.05, 13.9, 0.22), 0.3, 0.55, 0.8, 1.05, ...HULL_WINDOWS.flat(), S.nose - 0.3, S.nose, S.front, S.front + 0.05, 13.5, 13.72, 13.8, 13.88, 13.95, 13.99,
  ]);
  const jOut = KI + 2 * NB + 1; // first outboard row above the waterline
  const jWin = jOut + 8;        // cell between the window-bottom and window-top rows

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
      return row.map(([u, y]) => new THREE.Vector3(sd * (C + u), y, -s));
    });
    const flip = sd < 0;
    const win = (i, j) => j === jWin && inWindow(st[i], st[i + 1]);
    const wet = (j) => j >= KI - 1 && j < jOut, boot = (j) => j === jOut + 1;
    K.grid(P, M.antifoul, { flip, only: (i, j) => wet(j) });
    K.grid(P, M.gel, { flip, only: (i, j) => !wet(j) && !boot(j) && !win(i, j) });
    K.grid(P, M.stripe, { flip, only: (i, j) => boot(j) });
    K.grid(P, M.winGlass, { flip, only: win });
    fan(K, P[0], M.gel, 1); fan(K, P[P.length - 1], M.gel, -1);
    fin(K, sd * C, { root: [5.3, 8.7], tip: [5.5, 8.15], y0: -0.6, y1: -SPEC.draft, thick: 0.3 }, M.antifoul);
    fin(K, sd * C, { root: [0.95, 1.55], tip: [1.05, 1.53], y0: -0.22, y1: -1.08, thick: 0.075, corners: RUDDER }, M.antifoul);
    // the stripe comes round the inboard side of the bow only
    const bowIn = (s, y) => { const f = (y / sheer(s)) * KI, k = Math.floor(f), a = inboard(s, k / KI), b = inboard(s, (k + 1) / KI); return sd * (C + lerp(a[0], b[0], f - k) - 0.004); };
    const bs0 = st.filter((s) => s >= S.front + 0.05 && s <= 13.95);
    K.grid(bs0.map((s) => [STRIPE[0], sheer(s) * (2 / KI) - 0.002, STRIPE[1] + 0.03].map((y) => new THREE.Vector3(bowIn(s, y), y, -s))), M.stripe, { face: [-sd, 0, 0] });

    // ---- hull windows: dark film on the glass, black rounded borders, and the rims of the opening lights
    for (const [a, b] of HULL_WINDOWS) {
      const ss = st.filter((s) => s >= a - 1e-6 && s <= b + 1e-6), at = (s, y) => [sd * (tOut(s, y) + 0.003), y, s], [lo, hi] = WIN_Y;
      K.band(ss.map((s) => at(s, lo)), ss.map((s) => at(s, hi)), M.tint, { face: [sd, 0, 0] });
      for (const [e, d] of [[a, -1], [b, 1]]) patch(K, sd, [[e - d * 0.02, lo], [e + d * 0.05, lo], [e + d * 0.09, lo + 0.05], [e + d * 0.09, hi - 0.05], [e + d * 0.05, hi], [e - d * 0.02, hi]], M.hatch);
      patch(K, sd, [[(a + b) / 2 - 0.006, lo], [(a + b) / 2 + 0.006, lo], [(a + b) / 2 + 0.006, hi], [(a + b) / 2 - 0.006, hi]], M.crease, 0.006);
    }
    for (const s of PORTLIGHTS) {
      const q = rr(s - 0.27, s + 0.27, 1.04, 1.28, 0.06, 3);
      tube(K, q.map(([a, y]) => [sd * (tOut(a, y) + 0.005), y, a]), 0.008, M.wire, { closed: true, seg: 4 });
    }
    // exhaust and skin fittings, all just under the stripe
    for (const [s, y, r] of [[0.75, 0.2, 0.05], [1.9, 0.22, 0.018], [5.6, 0.23, 0.014], [5.8, 0.23, 0.014], [8.1, 0.23, 0.014], [8.25, 0.23, 0.014], [8.4, 0.23, 0.014]]) {
      disc(K, [sd * (tOut(s, y) - 0.01), y, s], r, 0.02, M.black, [sd, 0.1, 0], 10);
      disc(K, [sd * (tOut(s, y) - 0.01), y, s], r * 1.35, 0.014, M.steel, [sd, 0.1, 0], 10);
    }
    // chainplate: half-round stainless plate bolted to the topside under the deck edge
    const sc = 4.65, yc = sheer(sc) - 0.005;
    patch(K, sd, [[sc + 0.1, yc], ...Array.from({ length: 9 }, (_, k) => [sc + 0.1 * Math.cos((k * Math.PI) / 8), yc - 0.13 - 0.09 * Math.sin((k * Math.PI) / 8)]), [sc - 0.1, yc]], M.steel, 0.008);
    for (const [ds, dy] of [[-0.05, -0.04], [0.05, -0.04], [-0.05, -0.12], [0.05, -0.12], [0, -0.18]]) disc(K, [sd * (tOut(sc + ds, yc + dy) + 0.004), yc + dy, sc + ds], 0.014, 0.012, M.alu, [sd, 0, 0], 6);

    // ---- interior lining (outboard side of the accommodation)
    const ls = uniq([...range(S.coam, 12.2, 0.25), ...HULL_WINDOWS.flat()]);
    const L = ls.map((s) => {
      const top = sheer(s) - 0.1;
      return [Y.hullSole - 0.03, CHINE[0] - 0.01, CHINE[1] + 0.01, WIN_IN, WIN_Y[1], (WIN_Y[1] + top) / 2, top]
        .map((y) => new THREE.Vector3(sd * tLin(s, y), y, -s));
    });
    K.grid(L, M.liner, { flip: !flip, only: (i, j) => !(j === 3 && inWindow(ls[i], ls[i + 1])) });
    // returns closing the gap between lining and skin round the window openings
    for (const [a, b] of HULL_WINDOWS) {
      const ss = ls.filter((s) => s >= a - 1e-6 && s <= b + 1e-6);
      for (const [y, up] of [[WIN_IN, 1], [WIN_Y[1], -1]]) K.band(ss.map((s) => [sd * tLin(s, y), y, s]), ss.map((s) => [sd * (tOut(s, y) - 0.002), y, s]), M.black, { face: [0, up, 0] });
      for (const [s, f] of [[a, 1], [b, -1]]) H.wallS(s, tLin(s, 1.18), tOut(s, 1.18), WIN_IN, WIN_Y[1], f, M.black);
    }

    // ---- side deck, foredeck and bow decks (one ribbon)
    const ds = uniq([...range(S.coam, 13.99, 0.3), ...[S.bulk, PIT.s0, PIT.s1, S.nose].flatMap((s) => [s, s + 0.0001]), ...HOUSE.map((p) => p[1]), 13.7, 13.8, 13.88, 13.95]);
    const deck = (from, to, uIn, uOut, mat = M.nonskid, up = 0) => {
      const ss = ds.filter((s) => s >= from - 1e-6 && s <= to + 1e-6);
      K.band(ss.map((s) => [sd * uIn(s), sheer(s) + up, s]), ss.map((s) => [sd * uOut(s), sheer(s) + up, s]), mat, { walk: !up, face: [0, 1, 0] });
    };
    deck(S.coam, 13.99, deckInner, Do);
    // smooth gelcoat margins round the non-skid panels
    deck(S.coam, 13.8, (s) => Do(s) - 0.15, (s) => Do(s) - 0.08, M.gel, 0.0035);
    deck(S.bulk + 0.0001, HOUSE[2][1], deckInner, (s) => deckInner(s) + 0.07, M.gel, 0.0035);
    deck(S.nose + 0.0001, 13.8, (s) => Di(s) + 0.06, (s) => Math.min(Di(s) + 0.12, Do(s) - 0.15), M.gel, 0.0035);
    for (const s of [3.4, 4.9, 6.3, 7.6, 9.2, 11.3, 12.7]) {
      const a = s < S.bulk ? 2.12 : s < 8 ? 2.83 : s < S.nose ? 2.1 : Di(s) + 0.12, y = (q) => sheer(q) + 0.0035;
      H.quad([[a, y(s), s], [Do(s) - 0.15, y(s), s], [Do(s) - 0.15, y(s + 0.06), s + 0.06], [a, y(s + 0.06), s + 0.06]], M.gel, { face: [0, 1, 0] });
    }
    // rounded gunwale standing 5 cm above the deck, and a softer lip along the inner edge of the bows
    const gs = ds;
    lip(K, sd, gs, Do, [[0, -0.004], [0.002, 0.022], [0.014, 0.041], [0.034, 0.05], [0.055, 0.044], [0.072, 0.024], [0.084, 0]], M.gel);
    lip(K, sd, ds.filter((s) => s >= S.nose + 0.0001), Di, [[0, -0.03], [0.004, -0.004], [0.018, 0.012], [0.036, 0.013], [0.06, 0]], M.gel, -1);

    // cockpit coaming: inboard face
    const cs = range(S.coam, S.bulk, 0.5);
    K.band(cs.map((s) => [sd * 2.05, Y.sole, s]), cs.map((s) => [sd * 2.05, sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
    lip(K, sd, cs, () => 2.05, [[0.001, -0.03], [0.001, 0.002], [-0.012, 0.014], [-0.03, 0.013], [-0.05, 0]], M.gel);

    // aft end of the coaming, with a flush locker door, and one triangular teak step in the corner, on a stainless leg, up to the side deck
    const e0 = S.coam, yA = sheer(e0), uA = Do(e0) - 0.14;
    H.sheet(e0, [[2.05, Y.sole], [uA, Y.sole], [uA, yA], [2.05, yA]], M.gel2);
    H.quad([[2.25, Y.sole + 0.12, e0 - 0.004], [2.8, Y.sole + 0.12, e0 - 0.004], [2.8, yA - 0.12, e0 - 0.004], [2.25, yA - 0.12, e0 - 0.004]], M.crease, { face: [0, 0, 1] });
    H.quad([[2.256, Y.sole + 0.126, e0 - 0.006], [2.794, Y.sole + 0.126, e0 - 0.006], [2.794, yA - 0.126, e0 - 0.006], [2.256, yA - 0.126, e0 - 0.006]], M.gel, { face: [0, 0, 1] });
    H.rod([2.7, Y.sole + 0.45, e0 - 0.006], [2.7, Y.sole + 0.45, e0 - 0.016], 0.024, M.steel, { seg: 12 });
    const e1 = e0 - 0.5, tri = [[2.95, e0], [3.42, e1], [Do(e1) - 0.141, e1], [uA - 0.001, e0]];
    H.prism(tri, Y.sole + 0.4, Y.sole + 0.44, M.gel);
    H.prism([[3.0, e0 - 0.02], [3.44, e1 + 0.025], [Do(e1) - 0.16, e1 + 0.025], [uA - 0.02, e0 - 0.02]], Y.sole + 0.436, Y.sole + 0.446, M.teak, { walk: true });
    H.rod([3.38, Y.sole, e0 - 0.33], [3.38, Y.sole + 0.4, e0 - 0.33], 0.02, M.steel);
    disc(K, [sd * 3.38, Y.sole, e0 - 0.33], 0.05, 0.008, M.steel);

    // bulwark around the aft deck and scoops: inner face + rounded cap
    const bs = uniq([...range(0.05, S.coam, 0.15), 0.55, 0.5501, 0.85, 0.8501, 1.15, 1.1501]);
    K.band(bs.map((s) => [sd * (Do(s) - 0.14), stepY(s) - 0.03, s]), bs.map((s) => [sd * (Do(s) - 0.14), sheer(s), s]),
      M.gel, { face: [-sd, 0, 0] });
    const grow = (s) => 1 + 1.5 * smooth(1.55, S.coam, s);          // the cap swells into the gunwale
    K.grid(bs.map((s) => [[0, -0.002], [0.004, 0.011], [0.018, 0.02], [0.07, 0.02], [0.122, 0.02], [0.136, 0.011], [0.14, -0.002]].map(([d, y]) =>
      new THREE.Vector3(sd * (Do(s) - d), sheer(s) + y * (d < 0.1 ? grow(s) : 1), -s))), M.gel, { face: [0, 1, 0] });

    // sugar-scoop steps: white treads with a teak panel let in, over white risers
    const steps = [[0.05, 0.55, 0.45], [0.55, 0.85, 0.67], [0.85, 1.15, 0.88]];
    steps.forEach(([sa, sb, y], k) => {
      const sm = (sa + sb) / 2, e = (s) => Do(s) - 0.125, i = 0.065;
      const nose = k ? 0.03 : 0;                                 // each tread overhangs the riser below it
      slab(K, [[2.2, sa - nose], [e(sa), sa - nose], [e(sm), sm], [e(sb), sb + 0.02], [2.2, sb + 0.02]].map(([u, s]) => [sd * u, s]), y - 0.06, y - 0.004, M.gel, 0.012, { walk: true });
      H.prism([[2.2 + i, sa - nose + i], [e(sa) - i, sa - nose + i], [e(sm) - i, sm], [e(sb) - i, sb - 0.025], [2.2 + i, sb - 0.025]], y - 0.012, y, M.teak, { walk: true });
      const yUp = k < 2 ? steps[k + 1][2] : Y.sole;
      H.wallS(sb, 2.2, e(sb), y - 0.04, yUp - 0.05, -1, M.gel);
      H.box(2.2, e(sb), sb + 0.002, sb + 0.012, yUp - 0.07, yUp - 0.052, M.crease);
    });
    H.quad([[2.2, 0.36, 0.5], [2.2, 0.36, 1.2], [2.2, 1.06, 1.2], [2.2, 1.06, 0.74]], M.gel2, { face: [1, 0, 0] });   // side of the aft beam beside the steps
    H.box(Do(0.05) - 0.14, Do(0.05) - 0.002, 0.048, 0.09, 0.37, 0.485, M.gel);   // foot of the bulwark
    H.box(2.24, 2.6, 0.03, 0.06, 0.28, 0.39, M.rubber);          // black vent plate in the after face of the hull
    tube(K, [[2.2, 0.49, 0.09], [2.2, 0.49, 0.5]].map(([u, y, s]) => [sd * (u + 0.07), y, s]), 0.011, M.steel);   // grab bar by the water

    // stanchions on their castings, two lifelines, and the pulpit with its teak seat
    const posts = [2.6, 4.35, 6.1, 7.9, 9.7, 11.5], rail = (s) => sd * (Do(s) - 0.115);
    posts.forEach((s) => stanchion(K, M, [rail(s), sheer(s), s], 0.63));
    const p1 = 13.22, p0 = 12.42, iu = (s) => sd * (Di(s) + 0.1), hT = sheer(p1) + 0.66;
    const hoop = (u) => [[u(p1), sheer(p1), p1], [u(p1), hT, p1], [u(12.95), hT + 0.015, 12.95], [u(12.62), hT - 0.12, 12.62], [u(p0), sheer(p0), p0]];
    for (const u of [rail, iu]) tube(K, hoop(u), 0.0145, M.steel, { bend: 0.09, n: 3, seg: 7 });
    const yT = sheer(12.9) + 0.4;
    tube(K, [[rail(p1), yT, p1], [iu(p1), yT, p1]], 0.012, M.steel); tube(K, [[rail(12.58), yT, 12.58], [iu(12.58), yT, 12.58]], 0.012, M.steel);
    slab(K, [[rail(12.6), 12.58], [rail(13.2), 13.2], [iu(13.2), 13.2], [iu(12.6), 12.58]], yT + 0.01, yT + 0.034, M.teak, 0.006, { seg: 1 });
    for (const [h, k] of [[0.62, 1], [0.32, 0.55]]) tube(K, [...posts.map((s) => [rail(s), sheer(s) + h, s]), [rail(p0 + 0.2 * k), sheer(p0) + h * 0.9, p0 + 0.2 * k]], 0.0045, M.steel, { seg: 4 });
    tube(K, [[rail(2.6), sheer(2.6) + 0.62, 2.6], [rail(1.76), sheer(1.76) + 0.27, 1.76]], 0.0045, M.steel, { seg: 4 });
    const hs = (s) => sd * (Do(s) - 0.07);                       // low hoop over the stern quarter
    tube(K, [[hs(1.8), sheer(1.8), 1.8], [hs(1.78), sheer(1.8) + 0.28, 1.78], [hs(1.45), sheer(1.45) + 0.22, 1.45], [hs(1.15), sheer(1.15) + 0.01, 1.15]], 0.0125, M.steel, { bend: 0.1, seg: 7 });
    for (const s of [1.3, 5.3, 12.1]) cleat(K, M, [sd * (Do(s) - (s < S.coam ? 0.07 : 0.035)), sheer(s) + (s < S.coam ? 0.02 : 0.048), s]);
    // oblong mooring port through the inboard side of the bow, in a steel rim
    const fy = 1.36, fs = 12.85, ft = (s, y) => bowIn(s, y) - sd * 0.006, fp = rr(fs - 0.13, fs + 0.13, fy - 0.06, fy + 0.06, 0.055, 4);
    K.quad([[ft(fs - 0.12, fy - 0.05), fy - 0.05, fs - 0.12], [ft(fs + 0.12, fy - 0.05), fy - 0.05, fs + 0.12], [ft(fs + 0.12, fy + 0.05), fy + 0.05, fs + 0.12], [ft(fs - 0.12, fy + 0.05), fy + 0.05, fs - 0.12]], M.rubber, { face: [-sd, 0, 0] });
    tube(K, fp.map(([s, y]) => [ft(s, y), y, s]), 0.016, M.steel, { closed: true, seg: 6 });
  }

  // bathing ladder, folded flat on the starboard platform
  for (const t of [2.3, 2.62]) tube(K, [[t, 0.47, 0.5], [t, 0.47, 0.06], [t, 0.5, 0.04]], 0.013, M.steel, { bend: 0.03 });
  for (const s of [0.12, 0.24, 0.36]) K.box(2.31, 2.61, s - 0.03, s + 0.03, 0.462, 0.484, M.teak);

  // ---- aft deck (one level with the cockpit): white, with teak planks laid athwartships
  const as = [1.15, 1.4, 1.7, 1.9, S.coam], e = S.coam;
  const across = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return g; };
  K.prism([
    [2.2, 1.15], ...as.map((s) => [Do(s) - 0.14, s]), ...as.slice().reverse().map((s) => [-(Do(s) - 0.14), s]),
    [-2.2, 1.15], [-2.2, 1.54], [2.2, 1.54],
  ], Y.sole - 0.06, Y.sole - 0.004, M.gel, { walk: true });
  for (const sd of [-1, 1]) across(K.prism([[2.25, 1.22], ...as.slice(1).map((s) => [Do(s) - 0.18, s]), [2.25, e]].map(([u, s]) => [sd * u, s]), Y.sole - 0.01, Y.sole, M.teak, { walk: true }));
  across(K.prism([[-2.25, 1.58], [2.25, 1.58], [2.25, e], [-2.25, e]], Y.sole - 0.01, Y.sole, M.teak, { walk: true }));

  // engine-room hatches just inboard of the steps (SAIL), flush in the teak, each with two lifting rings
  for (const sd of [-1, 1]) {
    tube(K, rr(...[sd * 2.36, sd * 3.0].sort((a, b) => a - b), 1.28, 1.92, 0.05, 2).map(([t, s]) => [t, Y.sole + 0.001, s]), 0.006, M.rubber, { closed: true, seg: 4 });
    for (const s of [1.4, 1.8]) disc(K, [sd * 2.47, Y.sole, s], 0.032, 0.004, M.steel, undefined, 14);
  }

  // ---- bridgedeck: underside, forward and aft faces, aft beam
  const us = [0.82, S.nose - 0.3, S.nose], yF = sheer(S.nose);
  K.band(us.map((s) => [-wingIn(s), Y.under, s]), us.map((s) => [wingIn(s), Y.under, s]), M.gel, { face: [0, -1, 0] });
  const yW = Y.wing - 0.12;
  const nw = Di(S.nose), ns = range(S.nose, S.front, 0.35), fw = Di(S.front), yT = sheer(S.front);
  K.sheet(S.nose, [[-nw, Y.under], [nw, Y.under], [nw, yF], [-nw, yF]], M.gel2);
  for (const sd of [-1, 1]) {                                    // the cabins in the hulls reach further forward than the bridgedeck
    K.band(ns.map((s) => [sd * wingIn(s), Y.under, s]), ns.map((s) => [sd * Di(s), sheer(s), s]), M.gel2, { face: [-sd, 0, 0] });
    K.side(sd).sheet(S.front, [[2.3, yW], [fw + 0.05, Y.wing], [fw, Y.under], [fw, yT], [2.3, yT]], M.gel2);
  }
  for (const t of [-0.75, 0.75]) {                               // locker vents in the forward face
    disc(K, [t, yF - 0.3, S.nose - 0.01], 0.075, 0.02, M.rubber, [0, 0, -1], 14); disc(K, [t, yF - 0.3, S.nose - 0.01], 0.09, 0.014, M.steel, [0, 0, -1], 14);
  }
  K.sheet(0.82, [[-2.2, yW], [-1.25, Y.wing], [-1.2, Y.under], [1.2, Y.under], [1.25, Y.wing], [2.2, yW], [2.2, Y.sole], [-2.2, Y.sole]], M.gel2);
  K.box(-2.2, 2.2, 0.82, 1.54, Y.sole - 0.06, Y.sole - 0.004, M.gel, { walk: true });
  // moulded surround of the tunnel mouth, its upper corners cut off
  const arch = [[-2.2, yW], [-2.2, Y.sole], [2.2, Y.sole], [2.2, yW], [2.0, yW + 0.03], [1.84, 0.82], [1.6, 1.0], [-1.6, 1.0], [-1.84, 0.82], [-2.0, yW + 0.03]];
  K.sheet(0.74, arch, M.gel2);
  arch.slice(4).forEach((a, i, r) => { const b = r[i + 1]; if (b) K.quad([[a[0], a[1], 0.74], [b[0], b[1], 0.74], [b[0], b[1], 0.82], [a[0], a[1], 0.82]], M.gel2); });
  for (const sd of [-1, 1]) K.quad([[sd * 2.2, yW, 0.74], [sd * 2.2, yW, 0.82], [sd * 2.2, Y.sole, 0.82], [sd * 2.2, Y.sole, 0.74]], M.gel2);

  // ---- trampolines either side of the longeron, laced to white battens
  const ts = range(S.nose + 0.06, S.beam - 0.15, 0.3), yN = (s) => sheer(s) - 0.06;
  for (const sd of [-1, 1]) {
    const a = (s) => sd * 0.21, b = (s) => sd * (Di(s) - 0.05);
    K.band(ts.map((s) => [a(s), yN(s), s]), ts.map((s) => [b(s), yN(s), s]), M.net, { walk: true, face: [0, 1, 0] });
    for (const [u, w] of [[a, 1], [b, -1]]) K.band(ts.map((s) => [u(s), yN(s) + 0.005, s]), ts.map((s) => [u(s) + sd * w * 0.035, yN(s) + 0.005, s]), M.sail, { face: [0, 1, 0] });
    for (const s of [S.nose + 0.08, S.beam - 0.19]) K.box(a(s), b(s), s - 0.02, s + 0.02, yN(s) - 0.004, yN(s) + 0.006, M.sail);
    for (let s = S.nose + 0.18; s < S.beam - 0.2; s += 0.16) {                  // lacing hooks
      const t = sd * (Di(s) - 0.028);
      block(K, [t, yN(s), s], 0.05, 0.016, 0.02, M.ropeGrey); block(K, [sd * 0.195, yN(s), s], 0.05, 0.016, 0.02, M.ropeGrey);
    }
    for (let t = 0.35; t < 2.5; t += 0.18) block(K, [sd * t, yN(S.beam - 0.15) - 0.004, S.beam - 0.14], 0.02, 0.016, 0.08, M.ropeGrey);
  }
  // longeron: white moulding with a keeled underside, tapering up into the nose ahead of the crossbeam
  const lon = [[S.nose, 0.17, -0.04, -0.26], [12.6, 0.17, -0.04, -0.28], [S.beam, 0.165, -0.035, -0.31], [13.6, 0.15, -0.01, -0.28], [14.5, 0.055, 0.12, 0.03]]
    .map(([s, w, a, b]) => [s, w, sheer(Math.min(s, S.beam)) + a, sheer(Math.min(s, S.beam)) + b]);
  K.band(lon.map(([s, w, y]) => [-w, y, s]), lon.map(([s, w, y]) => [w, y, s]), M.gel, { walk: true, face: [0, 1, 0] });
  for (const sd of [-1, 1]) K.band(lon.map(([s, w, y]) => [sd * w, y, s]), lon.map(([s, w, y, b]) => [sd * w * 0.3, b, s]), M.gel, { face: [sd, -0.5, 0] });
  K.band(lon.map(([s, w, , b]) => [-w * 0.3, b, s]), lon.map(([s, w, , b]) => [w * 0.3, b, s]), M.gel, { face: [0, -1, 0] });
  { const [s, w, y, b] = lon[lon.length - 1]; K.quad([[-w, y, s], [w, y, s], [w * 0.3, b, s], [-w * 0.3, b, s]], M.gel, { face: [0, 0, -1] }); }
  // crossbeam: aluminium box section with rounded edges, on brackets inside the bows
  const yB = sheer(S.beam) - 0.05;
  K.rbox(-(Di(S.beam) + 0.02), Di(S.beam) + 0.02, S.beam - 0.1, S.beam + 0.07, yB - 0.085, yB + 0.06, M.spar, 0.04);
  for (const sd of [-1, 1]) K.box(sd * (Di(S.beam) - 0.1), sd * (Di(S.beam) + 0.01), S.beam - 0.12, S.beam + 0.09, yB - 0.1, yB + 0.07, M.alu);
}
