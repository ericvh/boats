// Hull accommodation - Cruising cat 50 owner's version:
//   port hull:      guest cabin aft and guest cabin forward, each with its own head, off a corridor
//   starboard hull: all owner's suite - berth aft, dressing room, walk-in wardrobe, bathroom forward
// Plan positions are traced from the builder's three-cabin plan. Furniture heights, joinery and fittings follow the
// builder's photos of the example boat (numbers as in NOTES.md): 19-21 dressing room and wardrobe, 22 owner's bath, 24 port aft
// cabin, 26 port head, 27 port forward cabin. In the hulls u is the distance from the boat centreline (|t|).
// ../cruisingcat54 uses this file too (through interior.js).

import { Y, C, STAIR, DECK_HATCHES, hatchOutline, wl, deckhead, tLin, lerp } from './lines.js';
import { range, roundPoly, rectOutline, panel, fence, pillow } from './util.js';

const SOLE = Y.hullSole, BED = Y.bed, HI = Y.high - 0.02, UP = [0, 1, 0], DN = [0, -1, 0], FWD = [0, 0, -1], AFT = [0, 0, 1];

export function buildCabins(K, M, F, X) {
  portHull(K, M, F, X);
  starboardHull(K, M, F, X);
}

/** Door seams and knobs on a flat front: plane axis 's' (transverse) or 't' (fore-and-aft). */
function seams(K, F, axis, at, a0, a1, y0, y1, dir, n) {
  const d = at + dir * 0.003, w = (a1 - a0) / n;
  for (let i = 0; i <= n; i++) {
    const c = a0 + i * w, lo = Math.max(Math.min(a0, a1), c - 0.002), hi = Math.min(Math.max(a0, a1), c + 0.002);
    if (axis === 's') K.quad([[lo, y0, d], [hi, y0, d], [hi, y1, d], [lo, y1, d]], F.charcoal, { face: [0, 0, -dir] });
    else K.quad([[d, y0, lo], [d, y0, hi], [d, y1, hi], [d, y1, lo]], F.charcoal, { face: [dir, 0, 0] });
    if (i < n) { // knob near the top corner of each door
      const k = c + w * 0.85, e = at + dir * 0.012, q = [Math.min(at, e), Math.max(at, e)], yk = y1 - 0.09;
      if (axis === 's') K.box(k - 0.012, k + 0.012, q[0], q[1], yk - 0.012, yk + 0.012, F.charcoal); else K.box(q[0], q[1], k - 0.012, k + 0.012, yk - 0.012, yk + 0.012, F.charcoal);
    }
  }
}

/** |t| of the inboard wall at sole level: 2.17, further out where the hull narrows forward. */
const uIn = (s) => Math.max(2.17, C - wl(s) + 0.06);

function tools(K, M, F, X, sd) {
  const H = K.side(sd), A = (u, y, s) => [sd * u, y, s];
  const T = {
    H, X, sd, A,
    out: (s0, s1, y) => Math.min(tLin(s0, y), tLin(s1, y)) - 0.02,
    /** Plan outline of a box in u, as [t, s]. */
    rect: (u0, u1, s0, s1) => [[sd * u0, s0], [sd * u1, s0], [sd * u1, s1], [sd * u0, s1]],
    /** Frame on a fore-and-aft face at |t| = u, facing outboard (dir 1) or inboard (-1); x runs along it from 0 to w. */
    uface(u, s0, s1, y, dir = 1) { const k = sd * dir; return X.face([sd * u, k > 0 ? s0 : s1], [sd * u, k > 0 ? s1 : s0], y); },
    /** Frame on a transverse face at s between |t| u0 and u1, facing forward (dir 1) or aft (-1). */
    sface(s, u0, u1, y, dir) { const lo = Math.min(sd * u0, sd * u1), hi = Math.max(sd * u0, sd * u1); return dir > 0 ? X.face([hi, s], [lo, s], y) : X.face([lo, s], [hi, s], y); },
    /** Frame lying on a floor at height y: x to starboard from the inboard or outboard edge, y forward from s0. */
    plan: (u0, u1, s0, y) => X.frame([Math.min(sd * u0, sd * u1), y, s0], UP, FWD),
    floor(u, s0, s1, mat = F.sole, y = SOLE) {
      const ss = range(s0, s1, 0.3), f = typeof u === 'function' ? u : () => u;
      K.band(ss.map((s) => [sd * f(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk: true, face: [0, 1, 0] });
    },
    /** Deckhead under the side deck, from u out to the lining (or to u1): panel joints, and a trim and a pleated blind round each hatch (photo 27). */
    ceil(u, s0, s1, u1) {
      const f = typeof u === 'function' ? u : () => u, e = (s) => u1 ?? tLin(s, deckhead(s)) + 0.03, holes = DECK_HATCHES.filter(([, s]) => s > s0 && s < s1 && !u1).map(hatchOutline);
      panel(K, rectOutline(range(s0, s1, 0.3), f, e), holes, (s, x) => [sd * x, deckhead(s), s], M.liner, [0, -1, 0]);
      for (let s = s0 + 0.62; s < s1 - 0.2; s += 0.62) if (!holes.some((h) => s > h[0][0] - 0.08 && s < h[2][0] + 0.08)) { const y = deckhead(s) - 0.002, a = f(s) + 0.01, b = e(s) - 0.04; X.ink((m) => K.quad([A(a, y, s - 0.0025), A(b, y, s - 0.0025), A(b, y, s + 0.0025), A(a, y, s + 0.0025)], m, { face: DN }), 'joint'); }
      for (const h of holes) {
        const [[a, v0], , [b, v1]] = h, y = deckhead((a + b) / 2), m = lerp(a, b, 0.56), c = A((v0 + v1) / 2, y + 0.035, (a + m) / 2);
        X.tube(h.map(([s, v]) => A(v, deckhead(s) - 0.006, s)), 0.014, 'plastic', { seg: 5, closed: true });
        X.wrap(K.quad([A(v0 + 0.02, y + 0.035, a + 0.03), A(v1 - 0.02, y + 0.035, a + 0.03), A(v1 - 0.02, y + 0.035, m), A(v0 + 0.02, y + 0.035, m)], F.atlas, { face: DN }), 'pleat', c, [sd * (v1 - v0) / 2, 0, 0], [0, 0, (m - a) / 2]);
        X.tube([A(v0 + 0.03, y + 0.03, m), A(v1 - 0.03, y + 0.03, m)], 0.008, 'grey', { seg: 5 });
      }
    },
    /** Raised ceiling beneath the saloon furniture, with the fascia where it meets the deckhead. */
    high(u0, u1, s0, s1) {
      H.ceil(u0, u1, s0, s1, HI, M.liner);
      const ss = range(s0, s1, 0.3);
      K.band(ss.map((s) => [sd * u1, deckhead(s), s]), ss.map((s) => [sd * u1, HI, s]), M.liner, { face: [-sd, 0, 0] });
    },
    /** Fore-and-aft wall at u (number or function of s). y1 null = up to the deckhead. dir +1 faces outboard. */
    wall(u, s0, s1, y0, y1, dir, mat) {
      const ss = range(s0, s1, 0.3), f = typeof u === 'function' ? u : () => u, h = (s) => y1 ?? deckhead(s);
      K.band(ss.map((s) => [sd * f(s), y0, s]), ss.map((s) => [sd * f(s), h(s), s]), mat, { face: [sd * dir, 0, 0] });
    },
    /** Transverse panel from an inboard profile [[u, y] bottom..top] out to the lining. doors are outlines. */
    bulk(s, inn, mat, doors = []) {
      const y0 = inn[0][1], y1 = inn[inn.length - 1][1], pts = inn.slice();
      for (let i = 8; i >= 0; i--) { const yy = y0 + ((y1 - y0) * i) / 8; pts.push([tLin(s, yy) + 0.03, yy]); }
      H.sheet(s, pts, mat, { holes: doors });
    },
    /** Recessed downlight in a ceiling at y (the deckhead if left out). */
    lamp(u, s, y) { X.downlight(A(u, y ?? deckhead(s), s)); },
    /** Rounded doorway outline with a raised oak trim on both sides. */
    portal(s, u0, u1, yT, r = 0.2) {
      const o = roundPoly([[u0, SOLE + 0.025], [u1, SOLE + 0.025], [u1, yT], [u0, yT]], r, 5).map(([u, y]) => [u, y]);
      const square = [[u0, SOLE + 0.025], [u1, SOLE + 0.025], ...o.slice(12)];
      const big = square.map(([u, y]) => [u + (u > (u0 + u1) / 2 ? 0.05 : -0.05), y > 0.5 ? y + 0.05 : y]);
      for (const d of [-0.03, 0.03]) H.sheet(s + d, [...big], M.oak2, { holes: [square.map(([u, y]) => [u, y + 0.001])] });
      const loop = [...square.slice(1), square[0]];
      K.band(loop.map(([u, y]) => [sd * u, y, s - 0.03]), loop.map(([u, y]) => [sd * u, y, s + 0.03]), M.oak2);
      H.floor(u0, u1, s - 0.04, s + 0.04, SOLE + 0.004, F.sole);
      return square;
    },
    /** Marine toilet against a wall at s, facing aft (dir -1) or forward (+1), with its flush plate on the wall. */
    wc(u, s, dir) {
      const n = dir > 0 ? FWD : AFT; X.wc(A(u, SOLE, s), n);
      const L = X.frame(A(u, SOLE + 0.86, s), n); L.box(-0.075, 0.075, -0.045, 0.045, 0, 0.006, M.steel, 0.004); for (const x of [-0.03, 0.03]) L.box(x - 0.026, x + 0.026, -0.03, 0.03, 0.006, 0.009, F.inox, 0.003);
    },
    /** Overhead rain head on its arm. */
    showerHead(u, s, y) { X.lathe(A(u, y - 0.1, s), UP, [[0.001, 0], [0.11, 0], [0.11, 0.012], [0.04, 0.02]], M.steel, 16); H.rod([u, y - 0.08, s], [u, y + 0.01, s], 0.012, M.steel); },
    /** Corridor shelf and plinth along the hull side. */
    shelf(s0, s1, u = 3.6, y = 0.55) {
      const ss = range(s0, s1, 0.3), f = (s) => Math.min(u, tLin(s, SOLE) - 0.03);
      K.band(ss.map((s) => [sd * f(s), SOLE, s]), ss.map((s) => [sd * f(s), y, s]), M.oak, { face: [-sd, 0, 0] });
      K.band(ss.map((s) => [sd * f(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), M.oak, { face: [0, 1, 0] });
      for (const s of [s0, s1]) T.bulk(s, [[f(s), SOLE], [f(s), y]], M.oak2);
    },
    /** Quarter-round oak step in the corner by the foot of a berth (photos 24 and 27): centre (u, s), turning towards du and ds. */
    step(u, s, r, du, ds) { X.soft([[u, s], ...range(0, 1, 1 / 6).map((f) => [u + du * r * Math.cos((f * Math.PI) / 2), s + ds * r * Math.sin((f * Math.PI) / 2)])].map(([a, b]) => [sd * a, b]), SOLE, SOLE + 0.34, M.oak, 0.014, { walk: true, seg: 1 }); },
    /** Double berth lying fore and aft across the hull, head at sHead. steps: radii of the corner steps inboard and outboard. */
    berth(sHead, sFoot, uA, uB, steps = [0.3, 0.3]) {
      const dir = Math.sign(sFoot - sHead), s0 = Math.min(sHead, sFoot), s1 = Math.max(sHead, sFoot), ss = range(s0, s1, 0.25);
      K.band(ss.map((s) => [sd * uA(s), BED, s]), ss.map((s) => [sd * (tLin(s, BED) + 0.02), BED, s]), M.oak, { face: [0, 1, 0] });
      const sf = sFoot, ui = uA(sf), uo = tLin(sf + dir * 0.15, SOLE) - 0.02;
      T.bulk(sf, [[ui, SOLE], [ui, BED]], M.oak2);
      // two wide drawers under a rounded lip, between the corner steps
      const L = T.sface(sf + dir * 0.002, ui + steps[0] + 0.02, uo - steps[1] - 0.02, SOLE, dir);
      X.fronts(L, BED - 0.035 - SOLE, [[1, [1]], [1, [1]]], M.oak, { toe: 0.07 });
      X.tube([A(ui, BED - 0.016, sf + dir * 0.014), A(tLin(sf, BED) - 0.01, BED - 0.016, sf + dir * 0.014)], 0.017, M.oak, { seg: 6 });
      T.step(ui, sf, steps[0], 1, dir); T.step(uo, sf, steps[1], -1, dir);
      // mattress with a rounded foot under a quilt, softened all round, and pillows
      const g = 0.05, m = [];
      const a0 = (s) => Math.max(uA(s) + g, uA(sFoot) + g), b0 = (s) => Math.min(uB, tLin(s, BED) - 0.04);
      const line = range(0, 1, 0.1).map((k) => lerp(sHead + dir * 0.01, sFoot - dir * 0.02, k)), rnd = (k) => (k > 0.8 ? 0.28 * (1 - Math.sqrt(Math.max(0, 1 - ((k - 0.8) / 0.2) ** 2))) : 0);
      line.forEach((s, i) => m.push([a0(s) + rnd(i / 10), s])); line.slice().reverse().forEach((s, i) => m.push([b0(s) - rnd(1 - i / 10), s]));
      X.soft(m.map(([u, s]) => [sd * u, s]), BED, Y.mat, F.quilt, 0.04, { seg: 2 });
      const s2 = sHead + dir * 0.1, s3 = sHead + dir * 0.5, um2 = (a0(s2) + b0(s2)) / 2;
      for (const [a, b] of [[a0(s2) + 0.04, um2 - 0.03], [um2 + 0.03, b0(s2) - 0.04]]) {
        const c = [sd * (a + b) / 2, Y.mat + 0.07, (s2 + s3) / 2], P = [(b - a) / 2, 0, 0], Q = [0, 0.03 * -dir, 0.22];
        const fab = sd < 0 ? F.pillow : F.hide; if (typeof fab === 'string') for (const q of pillow(K, c, P, Q, 0.17, F.atlas)) X.wrap(q, fab, c, P, Q); else pillow(K, c, P, Q, 0.17, fab);
      }
    },
    /** Cabin side: white below, charcoal padding, oak lockers above on a small lip (photo 24). */
    side(u, s0, s1, n, yFloor = BED) {
      T.wall(u, s0, s1, yFloor, 0.74, 1, M.liner); T.wall(u, s0, s1, 0.74, 1.04, 1, F.padding); T.wall(u, s0, s1, 1.04, null, 1, M.oak);
      if (typeof u === 'number') { seams(K, F, 't', sd * u, s0, s1, 1.06, deckhead(s0) - 0.03, sd, n); H.box(u, u + 0.028, s0 + 0.005, s1 - 0.005, 1.03, 1.052, M.oak); }
    },
    headboard(s, u, dir, yT) { // two padded bands with an oak strip between, and oak above, at the head of the berth
      const d = s + dir * 0.02, cap = (y0, y1, m) => T.bulk(d, [[u, y0], [u, y1]], m);
      T.bulk(s + dir * 0.005, [[u, BED], [u, yT]], M.oak2); cap(0.66, 0.9, F.padding); cap(0.925, 1.16, F.padding);
    },
    /** Caged fan on the trim of a doorway at s, turned towards the berth (photos 20, 24 and 27). */
    fan(u, s, dir) { X.fan(X.frame(A(u, 1.42, s), [-sd * 0.35, -0.18, -dir])); },
    /** Socket and a lit switch by the head of a berth. */
    sockets(u, s0, s1) { const L = T.uface(u + 0.002, s0, s1, 0, 1); X.socket(L, 0.1, 0.69, 'socket', 0.1, 0.05); X.socket(L, 0.21, 0.69, 'touch', 0.08, 0.05); },
  };
  return T;
}

/** Aft cabin: the same room in both hulls, berth heads aft under the side-deck step. */
function aftCabin(K, M, F, T, sd, doorway) {
  const H = T.H, u = 2.17, sA = 3.5, sT = 3.97, sF = 5.36, sB = 5.87;
  T.floor(u, sF, sB); T.ceil(u, sT, sB); T.ceil(3.67, sA, sT);
  H.ceil(u, 3.67, sA, sT, Y.tread - 0.1, M.liner); H.wallS(sT, u, 3.67, Y.tread - 0.1, deckhead(sT), 1, M.liner); H.wallU(3.67, sA, sT, Y.tread - 0.1, deckhead(sT), 1, M.liner);
  T.sface(sT + 0.002, 2.45, 3.25, Y.tread - 0.1, 1).print(0.05, 0.75, 0.09, 0.15, 0, 'louvre');                              // air outlet over the pillows
  T.headboard(sA, u, 1, Y.tread - 0.1);
  T.side(u, sA, sF, 5); T.side(u, sF, sB, 1, SOLE);
  T.berth(sA, sF, () => u, 3.68, [0.31, 0.3]);
  T.sockets(u, 3.62, 3.92);
  const door = T.portal(sB, ...doorway);
  T.bulk(sB, [[u - 0.02, SOLE], [u - 0.02, deckhead(sB)]], M.oak2, [door]);
  T.fan(3.69, sB - 0.002, -1);
  T.lamp(2.5, 4.4); T.lamp(2.5, 5.6); T.lamp(3.5, 5.6);
}

function portHull(K, M, F, X) {
  const T = tools(K, M, F, X, -1), H = T.H, [a, b] = STAIR, W = 2.9;
  aftCabin(K, M, F, T, -1, [2.96, 3.56, 1.62]);

  // ---- corridor, s 5.87..10.5, with dividing doorways either side of the stairs
  T.floor(W, 5.87, a); T.floor(W, b, 10.5); T.floor(2.675, a, b);
  T.ceil(2.6, 5.87, 10.5);
  for (const [s0, s1] of [[5.87, 6.72], [7.36, a], [b, 8.98], [9.62, 10.5]]) T.wall(W, s0, s1, SOLE, null, 1, M.oak);
  for (const [s0, s1] of [[6.72, 7.36], [8.98, 9.62]]) {
    T.wall(W, s0, s1, 1.6, null, 1, M.oak); T.wall(W - 0.04, s0, s1, 1.6, null, -1, M.wet);
    for (const s of [s0, s1]) H.wallS(s, W - 0.04, W, SOLE, 1.6, s === s0 ? 1 : -1, M.oak);
    H.ceil(W - 0.04, W, s0, s1, 1.6, M.oak); H.floor(W - 0.045, W + 0.005, s0, s1, SOLE + 0.004, M.oak);
    // casings round the opening, on the corridor side and deeper on the head side
    for (const [u, dir, d] of [[W + 0.001, 1, 0.012], [W - 0.001, -1, 0.052]]) { const L = T.uface(u, s0 - 0.05, s1 + 0.05, SOLE, dir), w = L.w, h = 1.85; L.box(0, 0.05, 0, h + 0.05, 0, d, M.oak); L.box(w - 0.05, w, 0, h + 0.05, 0, d, M.oak); L.box(0.05, w - 0.05, h, h + 0.05, 0, d, M.oak); }
  }
  T.shelf(5.9, a - 0.04); T.shelf(b + 0.04, 10.46);
  for (const s of [a, b]) T.bulk(s, [[W, SOLE], [W, deckhead(s)]], M.oak2, [T.portal(s, 2.96, 3.56, 1.62, 0.12)]);
  T.lamp(3.25, 6.6); T.lamp(3.25, 8.18); T.lamp(3.25, 9.2);

  // ---- heads: inboard half under the galley and the nav station
  head(K, M, F, T, { s0: 5.9, s1: a - 0.02, uHi: 2.6, shower: [5.9, 6.64], van: [6.68, 7.28], wc: 1 });
  head(K, M, F, T, { s0: b + 0.02, s1: 10.47, uHi: 2.42, shower: [9.72, 10.47], van: [9.08, 9.68], wc: -1 });

  // ---- forward cabin, s 10.5..12.98: berth heads forward
  T.bulk(10.5, [[2.02, SOLE + 0.75], [2.02, HI], [2.42, HI], [2.42, deckhead(10.5)]].map(([u, y], i) => (i ? [u, y] : [2.14, SOLE])), M.oak2, [T.portal(10.5, 2.96, 3.5, 1.6)]);
  T.floor(uIn, 10.5, 10.92); T.ceil(uIn, 10.5, 12.98);
  T.side(uIn, 10.92, 12.98, 5); T.side(uIn, 10.5, 10.92, 1, SOLE);
  T.berth(12.98, 10.92, uIn, 3.9, [0.3, 0.22]); T.headboard(12.98, uIn(12.98), -1, deckhead(12.98));
  T.fan(3.62, 10.502, 1);
  T.lamp(2.9, 10.75); T.lamp(2.9, 12.3);
}

/**
 * En-suite head between the hull's inboard side and the corridor wall at u = 2.9 (photo 26): vanity with an open shelf
 * next to the toilet, a white basin on a cream top, mirror cabinet over it, moulded white floor, shower behind a curved screen.
 */
function head(K, M, F, T, o) {
  const { H, X, A } = T, W = 2.885, { s0, s1, uHi } = o, [h0, h1] = o.shower, doorS = s0 < 7 ? [6.72, 7.36] : [8.98, 9.62];
  H.floor(2.15, W + 0.02, s0, s1, SOLE, M.wet); T.ceil(uHi, s0, s1, W + 0.02); T.high(2.02, uHi, s0, s1);
  T.wall(2.15, s0, s1, SOLE, 0.5, 1, M.wet); H.floor(2.02, 2.15, s0, s1, 0.5, M.ceramic, { walk: false }); H.wallU(2.02, s0, s1, 0.5, HI, 1, M.wet);
  for (const [a, b] of [[s0, doorS[0]], [doorS[1], s1]]) T.wall(W, a, b, SOLE, null, -1, M.wet);
  for (const [s, dir] of [[s0, 1], [s1, -1]]) { H.wallS(s, 2.15, W, SOLE, deckhead(s), dir, M.wet); H.wallS(s, 2.02, 2.15, 0.5, deckhead(s), dir, M.wet); H.wallS(s, 2.02, uHi, deckhead(s), HI, dir, M.wet); }
  // shower behind a curved frosted screen, on a ribbed tray, with a rain head and a hand shower
  const sIn = s0 < 7 ? h1 : h0, d = s0 < 7 ? -1 : 1, scr = [[2.15, sIn], [2.32, sIn], [2.5, sIn + d * 0.02], [2.7, sIn + d * 0.1], [2.82, sIn + d * 0.24], [2.86, sIn + d * 0.42]];
  H.box(2.16, W, Math.min(h0, sIn), Math.max(h1, sIn), SOLE, SOLE + 0.02, M.ceramic);
  fence(K, scr.slice(2).map(([u, s]) => [T.sd * u, s]), SOLE + 0.02, 1.6, M.showerGlass); X.tube(scr.map(([u, s]) => A(u, 1.6, s)), 0.011, M.steel, { seg: 6 });
  const fl = (u0, u1, a, b, y) => X.tiles(T.plan(u0, u1, a, y), 0, u1 - u0, 0, b - a, 0, 'ribs', 0.3);
  fl(2.16, W, h0, h1, SOLE + 0.0205); fl(2.15, W, d < 0 ? h1 : s0, d < 0 ? s1 : h0, SOLE + 0.002);
  T.showerHead(2.45, (h0 + h1) / 2, HI);
  const end = d < 0 ? s0 : s1; X.handShower(X.frame(A(2.62, SOLE + 1.0, end - d * 0.001), d < 0 ? FWD : AFT));
  // vanity: two oak doors and an open shelf, cream top, basin, tap behind it
  const [v0, v1] = o.van, top = SOLE + 0.86, nTo = o.wc > 0 ? v1 : v0, n0 = Math.min(nTo, nTo - o.wc * 0.15), n1 = Math.max(nTo, nTo - o.wc * 0.15), c0 = o.wc > 0 ? v0 : n1, c1 = o.wc > 0 ? n0 : v1;
  H.box(2.155, 2.5, c0, c1, SOLE, top - 0.03, M.oak);
  const L = T.uface(2.502, v0, v1, SOLE, 1), xOf = (s) => (T.sd > 0 ? s - v0 : v1 - s), xa = Math.min(xOf(c0), xOf(c1)), xb = Math.max(xOf(c0), xOf(c1));
  X.fronts(L, top - 0.03 - SOLE, [[1, [1]], [1, [1]]], M.oak, { toe: 0.07, x0: xa, w: xb - xa });
  H.box(2.3, 2.5, n0, n1, SOLE, SOLE + 0.07, M.oak); H.box(2.3, 2.5, (n0 + n1) / 2 + 0.06 * o.wc - 0.009, (n0 + n1) / 2 + 0.06 * o.wc + 0.009, SOLE, top - 0.03, M.oak);
  H.wallU(2.3, n0, n1, SOLE + 0.07, top - 0.03, 1, F.charcoal); H.box(2.3, 2.49, n0, n1, SOLE + 0.4, SOLE + 0.42, M.oak);
  for (const y of [SOLE + 0.465, SOLE + 0.555]) X.frame(A(2.4, y, (n0 + n1) / 2 - 0.02 * o.wc), [T.sd, 0, 0]).disc(0, 0, -0.08, 0.08, 0.044, 'cream', { seg: 10 });   // rolled towels
  X.soft(roundPoly(T.rect(2.025, 2.53, v0 - 0.005, v1 + 0.005), 0.02, 2), top - 0.03, top, M.counter, 0.008);
  const [b0, b1] = o.wc > 0 ? [v0 + 0.05, n0 - 0.04] : [n1 + 0.04, v1 - 0.05], bm = (b0 + b1) / 2;
  X.basin([Math.min(T.sd * 2.2, T.sd * 2.51), Math.max(T.sd * 2.2, T.sd * 2.51)], [b0, b1], top, 0.13);
  X.tap(X.frame(A(2.12, top, bm), UP, [T.sd, 0, 0]), 0.27, 0.13);
  // mirror cabinet of three doors, lit from beneath
  H.box(2.025, 2.16, v0, v1, 1.0, 1.62, M.oak); H.box(2.04, 2.15, v0 + 0.03, v1 - 0.03, 0.988, 1.0, M.lamp);
  { const C = T.uface(2.162, v0, v1, 1.0, 1); for (let i = 0; i < 3; i++) C.quad((i * C.w) / 3 + 0.004, ((i + 1) * C.w) / 3 - 0.004, 0.02, 0.6, 0, F.mirror); }
  // toilet against the end wall, towel rail over it, roll on the corridor wall
  const sW = o.wc > 0 ? s1 : s0; T.wc(2.63, sW - o.wc * 0.002, -o.wc);
  X.towelRail(X.frame(A(2.62, SOLE + 1.4, sW - o.wc * 0.001), o.wc > 0 ? AFT : FWD), 0.4, [-0.17, 0.17, 'cream']);
  X.roll(X.frame(A(W - 0.001, SOLE + 0.76, sW - o.wc * 0.5), [-T.sd, 0, 0]));
  { const g = o.wc > 0 ? [sW - 0.4, sW - 0.12] : [sW + 0.12, sW + 0.4]; T.uface(W - 0.002, g[0], g[1], 1.56, -1).print(0, 0.28, 0, 0.09, 0, 'grille'); }   // air vent over the toilet
  T.lamp(2.3, bm, HI); T.lamp(2.75, (s0 + s1) / 2);
}

function starboardHull(K, M, F, X) {
  const T = tools(K, M, F, X, 1), H = T.H, A = T.A, [a, b] = STAIR, uH = 2.6, uF = 2.42;
  aftCabin(K, M, F, T, 1, [2.5, 3.58, 1.64, 0.3]);

  // ---- dressing room, s 5.87..7.83 (photos 19 and 20): wardrobe, dressing table with mirror and shelf, settee under the window
  T.floor(2.43, 5.87, 7.07); T.floor(2.18, 7.07, a); T.ceil(uH, 5.87, a); T.high(2.05, uH, 5.87, a);
  H.wallS(5.875, 2.05, uH, deckhead(5.9), HI, 1, M.liner);
  H.wallU(2.43, 5.87, 6.5, SOLE, HI, 1, M.oak); X.fronts(T.uface(2.432, 5.9, 6.5, SOLE, 1), HI - SOLE - 0.17, [[1, [1]], [1, [1]]], M.oak);
  T.uface(2.432, 5.9, 6.5, HI - 0.13, 1).print(0.08, 0.52, 0.0, 0.07, 0.003, 'louvre');
  H.wallS(6.5, 2.05, 2.43, 0.5, HI, 1, M.oak);
  H.wallU(2.43, 6.5, 7.07, SOLE, 0.47, 1, M.oak); X.fronts(T.uface(2.432, 6.5, 7.07, SOLE, 1), 0.47 - SOLE, [[1, [1, 1, 1], 'knob']], M.oak, { toe: 0.06 });
  H.prism([[2.05, 6.5], [2.45, 6.5], [2.45, 7.07], [2.6, 7.4], [2.94, 7.68], [2.94, a], [2.05, a]], 0.47, 0.5, M.oak);
  H.wallU(2.2, 7.07, a, SOLE, 0.47, 1, M.oak); H.wallS(7.07, 2.2, 2.43, SOLE, 0.47, 1, M.oak); H.box(2.72, 2.92, 7.68, a - 0.01, SOLE, 0.47, M.oak);
  H.wallU(2.05, 6.5, a, 0.5, HI, 1, M.liner); H.wallU(2.056, 6.62, a - 0.06, 0.62, 1.25, 1, F.mirror);
  // shelf with books behind a rail, two baskets on the table
  H.box(2.06, 2.4, 6.5, a, 1.35, 1.39, M.oak); { const B = T.uface(2.3, 6.6, 7.1, 1.39, 1); B.box(0, B.w, 0, 0.22, -0.24, 0, 'dark'); B.print(0.005, B.w - 0.005, 0.0, 0.2, 0.001, 'books'); }
  X.tube([A(2.4, 1.39, 6.52), A(2.4, 1.47, 6.52), A(2.4, 1.47, a - 0.02), A(2.4, 1.39, a - 0.02)], 0.007, M.steel, { bend: 0.02 });
  for (const [s, w] of [[6.75, 0.17], [7.3, 0.14]]) { X.wrap(X.soft(roundPoly(T.rect(2.12, 2.12 + w * 1.4, s - w, s + w), 0.03, 2), 0.5, 0.62, 'tan', 0.01, { seg: 1 }), 'woven', A(2.12 + w * 0.7, 0.62, s), [w, 0, 0], [0, 0, w]); }
  H.box(3.3, T.out(5.95, 6.98, SOLE), 5.95, 6.98, SOLE, SOLE + 0.34, M.oak);
  for (const [s0, s1] of [[5.95, 6.46], [6.47, 6.98]]) {
    X.soft(roundPoly(T.rect(3.28, T.out(5.95, 6.98, 0.2), s0, s1), 0.04, 2), SOLE + 0.34, SOLE + 0.47, F.hide, 0.04);
    X.soft(roundPoly(T.rect(3.6, T.out(5.95, 6.98, 0.45), s0 + 0.005, s1 - 0.005), 0.03, 2), SOLE + 0.44, SOLE + 0.95, F.hide, 0.04);
  }
  T.shelf(7.02, a - 0.04); T.shelf(b + 0.04, 10.46);
  T.lamp(2.9, 6.4); T.lamp(2.9, 7.4); T.lamp(2.3, 7.2, HI);

  // ---- landing at the foot of the stairs, sliding door aft
  T.floor(2.675, a, b); T.ceil(uH, a, b);
  T.bulk(a, [[2.92, SOLE], [2.92, deckhead(a)]], M.oak2, [T.portal(a, 2.98, 3.56, 1.62, 0.12)]);
  T.lamp(3.2, 8.18);

  // ---- walk-in wardrobe, s 8.53..10.5 (photo 21): tall doors, air outlet over them
  T.floor(2.3, 9.07, 9.94); T.floor(2.94, b, 9.08); T.floor(2.94, 9.93, 10.5);
  T.ceil(uF, b, 10.5); T.high(2.3, uF, b, 10.5);
  H.wallU(2.3, 9.07, 9.94, SOLE, HI, 1, M.oak); X.fronts(T.uface(2.302, 9.07, 9.94, SOLE, 1), HI - 0.2 - SOLE, [[1, [1.3, 1]], [1, [1.3, 1]]], M.oak);
  T.uface(2.302, 9.07, 9.94, HI - 0.14, 1).print(0.1, 0.77, 0.0, 0.07, 0.003, 'louvre');
  H.wallU(3.03, b, 9.07, SOLE, deckhead(8.8), 1, M.oak); H.wallU(2.96, 9.94, 10.5, SOLE, deckhead(10), 1, M.oak);
  for (const [s, u, d] of [[9.07, 3.03, 1], [9.94, 2.96, -1]]) {
    H.wallS(s, 2.3, u, SOLE, deckhead(s), d, M.oak); H.wallS(s, 2.3, uF, deckhead(s), HI, d, M.oak);
    X.fronts(T.sface(s + d * 0.002, 2.3, u, SOLE, d), deckhead(s) - 0.04 - SOLE, [[1, [2, 1]], [1, [2, 1]]], M.oak);
  }
  T.lamp(2.7, 9.5); T.lamp(3.25, 9.25);

  // ---- bathroom, s 10.5..12.98 (photo 22): vanity and mirror cabinet inboard, teak-topped seat outboard, glazed shower forward
  const e = 12.96;
  T.bulk(10.5, [[2.14, SOLE], [2.14, 0.5], [2.3, 0.5], [2.3, HI], [uF, HI], [uF, deckhead(10.5)]], M.oak2, [T.portal(10.5, 3.0, 3.54, 1.6, 0.12)]);
  T.bulk(10.535, [[uIn(10.5), SOLE], [uIn(10.5), deckhead(10.5)]], M.liner2, [[[2.95, SOLE + 0.02], [3.59, SOLE + 0.02], [3.59, 1.65], [2.95, 1.65]]]);
  T.floor(uIn, 10.5, 12.25); T.floor(uIn, 12.25, e, M.wet, SOLE + 0.012); T.ceil(uIn, 10.5, e);
  T.wall(uIn, 10.5, e, SOLE, null, 1, M.wet);
  T.wc(2.64, 10.537, 1); X.roll(X.frame(A(2.93, SOLE + 0.72, 10.538), FWD));
  X.trap(2.88, 3.3, 10.72, 11.12, SOLE);                                                                                  // hatch in the sole
  // vanity: oak doors, one wide white basin, a spout from the wall, mirror cabinet of three doors lit from beneath
  const v0 = 11.2, v1 = 12.15, vt = SOLE + 0.84, vm = (v0 + v1) / 2;
  H.box(uIn(v1), 2.8, v0, v1, SOLE, vt - 0.04, M.oak); X.fronts(T.uface(2.802, v0, v1, SOLE, 1), vt - 0.04 - SOLE, [[1, [1]], [1, [1]], [1, [1]]], M.oak, { toe: 0.07 });
  X.soft(roundPoly(T.rect(uIn(v1) - 0.02, 2.83, v0 - 0.02, v1 + 0.02), 0.02, 2), vt - 0.04, vt, M.ceramic, 0.008);
  X.basin([2.42, 2.79], [vm - 0.3, vm + 0.3], vt, 0.12);
  { const L = X.frame(A(uIn(vm) + 0.001, vt + 0.2, vm), [1, 0, 0]); L.disc(0, 0, 0, 0.012, 0.03, F.inox, { seg: 12 }); L.rod([0, 0, 0.005], [0, 0, 0.22], 0.011, F.inox, { seg: 8 }); L.disc(0.1, 0, 0, 0.012, 0.025, F.inox, { seg: 12 }); L.rod([0.1, 0, 0.01], [0.1, 0.05, 0.05], 0.007, F.inox, { seg: 6 }); }
  H.box(uIn(v1), 2.43, v0 - 0.05, v1, 1.0, 1.62, M.oak); H.box(uIn(v1) + 0.02, 2.42, v0 - 0.02, v1 - 0.03, 0.988, 1.0, M.lamp);
  { const C = T.uface(2.432, v0 - 0.05, v1, 1.0, 1); for (let i = 0; i < 3; i++) C.quad((i * C.w) / 3 + 0.004, ((i + 1) * C.w) / 3 - 0.004, 0.02, 0.6, 0, F.mirror); }
  // outboard locker that doubles as a seat, with a teak top and a rail along its front
  const ob = (s) => Math.min(3.42, tLin(s, SOLE) - 0.06), os = range(11.2, 12.25, 0.21);
  K.band(os.map((s) => [ob(s), SOLE, s]), os.map((s) => [ob(s), SOLE + 0.46, s]), M.wet, { face: [-1, 0, 0] });
  K.band(os.map((s) => [ob(s) - 0.02, SOLE + 0.46, s]), os.map((s) => [tLin(s, SOLE + 0.46) + 0.02, SOLE + 0.46, s]), M.teak, { face: [0, 1, 0] });
  X.tube(os.map((s) => [ob(s) - 0.02, SOLE + 0.465, s]), 0.012, M.teak, { seg: 6 });
  X.tube([[ob(11.3), SOLE + 0.26, 11.3], [ob(11.32) - 0.05, SOLE + 0.26, 11.34], ...range(11.5, 11.95, 0.15).map((s) => [ob(s) - 0.05, SOLE + 0.26, s]), [ob(12.13) - 0.05, SOLE + 0.26, 12.11], [ob(12.15), SOLE + 0.26, 12.15]], 0.011, M.steel, { bend: 0.03, seg: 7 });
  T.bulk(11.2, [[ob(11.2), SOLE], [ob(11.2), SOLE + 0.46]], M.liner2);
  // shower screen with an open doorway on hinges and a handle, the laundry cupboard door beyond it
  T.bulk(12.25, [[uIn(12.25), SOLE + 0.02], [uIn(12.25), 1.62]], M.showerGlass, [[[2.72, SOLE + 0.04], [3.24, SOLE + 0.04], [3.24, 1.56], [2.72, 1.56]]]);
  H.box(2.7, 2.72, 12.235, 12.265, SOLE, 1.62, M.steel); H.box(3.24, 3.26, 12.235, 12.265, SOLE, 1.62, M.steel);
  for (const y of [0.0, 1.2]) H.box(3.225, 3.275, 12.225, 12.275, y, y + 0.09, M.steel);
  X.tube([A(2.7, 0.65, 12.25), A(2.68, 0.65, 12.27), A(2.68, 1.0, 12.27), A(2.7, 1.0, 12.25)], 0.009, M.steel, { bend: 0.02, seg: 6 });
  X.tiles(T.plan(uIn(12.6) + 0.01, 3.3, 12.27, SOLE + 0.0135), 0, 3.3 - uIn(12.6) - 0.01, 0, e - 12.28, 0, 'ribs', 0.3);
  T.bulk(e, [[uIn(e), SOLE], [uIn(e), deckhead(e)]], M.liner2);
  H.box(2.66, 3.2, e - 0.02, e, SOLE + 0.1, 1.5, M.wet); H.box(3.1, 3.14, e - 0.035, e - 0.02, 0.6, 0.72, M.steel);
  T.showerHead(2.95, 12.62, deckhead(12.62)); X.handShower(X.frame(A(uIn(12.55) + 0.001, SOLE + 1.0, 12.55), [1, 0, 0]));
  T.lamp(2.9, 10.9); T.lamp(2.6, 11.75); T.lamp(3.2, 12.4);
}
