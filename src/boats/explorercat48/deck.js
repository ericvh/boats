// The roof ("turtle shell") with its solar panels, cockpit and helm well; the balcony cockpit at the stern; saloon glazing; rails.

import * as THREE from 'three';
import { C, Y, Do, Di, sheer, topY, GLASS, ROOM, pl } from './lines.js';
import { range, uniq, panel, roundPoly } from '../cruisingcat50/util.js';
import { tube, bar, slab, winch, lathe, disc, block, cushionCut, ring, bottle } from '../cruisingcat51/fittings.js';
import { pillow } from '../cruisingcat51/soft.js';

const V = ([t, y, s]) => new THREE.Vector3(t, y, -s), both = (fn) => [-1, 1].forEach(fn);

// ------------------------------------------------------------------ roof
/** Three folds run fore and aft: the crown's edge (|t| 1.5), the knuckle (2.6) and the rim; heights along each. */
const CR = 1.5, KN = 2.6, RIM = 3.55, NOSE = [1.35, 2.66, 10.44];
export const crown = pl([[0.02, 3.05], [4.72, 3.19], [7.92, 3.28], [9.73, 3.06], [10.44, 2.66]]);
const knuckle = pl([[0.02, 2.87], [4.72, 2.985], [7.7, 3.08]]), rimY = pl([[0.02, 2.7], [8.2, 2.74], [10.44, 2.66]]);
const half = pl([[0.02, 2.75], [0.2, 3.3], [0.6, RIM], [8.2, RIM], [10.44, 1.35]]);
export const under = (t, s) => { const u = Math.abs(t), k = s > 9.6 ? (s - 9.6) / 0.84 : 0, y = u < 1.9 ? Y.ceil : Y.ceil - ((u - 1.9) * 0.25) / 1.65; return y - Math.max(0, y - 2.59) * k; };
export const roofY = (t, s) => { const u = Math.abs(t); return u < CR ? crown(s) : u < KN ? crown(s) + ((knuckle(s) - crown(s)) * (u - CR)) / (KN - CR) : knuckle(s) + ((rimY(s) - knuckle(s)) * (u - KN)) / (RIM - KN); };
/** Openings in it: the cockpit in the middle, the helm to starboard. t0, t1, s0, s1. */
export const PIT = [-1.12, 1.12, 1.52, 4.55], HELM = [1.62, 2.56, 2.95, 4.26];
const rect = ([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]];

function roof(K, M) {
  const at = (t, s) => [t, roofY(t, s), s], up = [0, 1, 0], o = { walk: true };
  const flat = (poly, holes = []) => panel(K, poly, holes, at, M.white, up, o);
  flat(rect([-CR, CR, 0.02, 4.72]), [rect(PIT)]); flat(rect([-CR, CR, 4.72, 7.92]));
  flat([[-CR, 7.92], [CR, 7.92], [0.95, 9.73], [-0.95, 9.73]]);
  K.quad([[-0.95, 3.06, 9.73], [0.95, 3.06, 9.73], NOSE, [-NOSE[0], NOSE[1], NOSE[2]]], M.white, { face: [0, 1, -0.5], walk: true });
  both((sd) => {
    const q = (pts, face = up) => K.quad(pts.map(([t, y, s]) => [sd * t, y, s]), M.white, { face, walk: true });
    flat(rect([sd * CR, sd * KN, 0.02, 4.72]), sd > 0 ? [rect(HELM)] : []); q([[CR, crown(4.72), 4.72], [KN, knuckle(4.72), 4.72], [KN, 3.08, 7.7], [CR, 3.28, 7.92]]);
    K.band([0.02, 0.2, 0.6, 4.72, 7.7].map((s) => [sd * KN, knuckle(s), s]), [0.02, 0.2, 0.6, 4.72, 7.7].map((s) => [sd * half(s), rimY(s), s]), M.white, { walk: true, face: up });
    q([[KN, 3.08, 7.7], [RIM, rimY(7.7), 7.7], [RIM, rimY(8.2), 8.2], [CR, 3.28, 7.92]]);
    q([[CR, 3.28, 7.92], [0.95, 3.06, 9.73], NOSE, [RIM, rimY(8.2), 8.2]]);
    // rim, and the after edge
    const rs = [0.02, 0.2, 0.6, 8.2, 10.44]; K.band(rs.map((s) => [sd * half(s), rimY(s), s]), rs.map((s) => [sd * half(s), under(half(s), s), s]), M.white, { face: [sd, 0, 0] });
  });
  const ae = [-2.75, -KN, -CR, 0, CR, KN, 2.75]; K.band(ae.map((t) => [t, Math.abs(t) > KN ? rimY(0) : roofY(t, 0.02), 0.02]), ae.map((t) => [t, under(t, 0.02), 0.02]), M.white, { face: [0, 0, 1] });
  K.band([[-1.35, 2.66, 10.44], [1.35, 2.66, 10.44]], [[-1.35, under(0, 10.44), 10.44], [1.35, under(0, 10.44), 10.44]], M.white, { face: [0, 0, -1] });
  // underside, which is also the ceiling of the saloon: white panels with fine joints
  const T = [-RIM, -KN, -1.9, -0.95, 0, 0.95, HELM[0], 1.9, HELM[1], KN, RIM], S = uniq([0.02, 0.2, 0.6, 2, HELM[2], HELM[3], ROOM, 5.6, 7, 8.2, 9.2, 9.6, 10, 10.44]);
  const cl = (t, s) => Math.sign(t) * Math.min(Math.abs(t), half(s));
  K.grid(S.map((s) => T.map((t) => V([cl(t, s), under(cl(t, s), s), s]))), M.white, { face: [0, -1, 0], only: (i, j) => !(T[j] >= HELM[0] && T[j + 1] <= HELM[1] && S[i] >= HELM[2] && S[i + 1] <= HELM[3]) });

  // solar panels lie on nearly every facet
  const pv = (t0, t1, s0, s1) => { const L = (t, s) => [t, roofY(t, s) + 0.014, s]; K.quad([L(t0, s0), L(t1, s0), L(t1, s1), L(t0, s1)], M.solar, { face: up }); };
  both((sd) => {
    for (const [a, b] of [[0.75, 1.98], [2.06, 3.29], [3.37, 4.6], [4.8, 6.03], [6.11, 7.34]]) pv(sd * 2.68, sd * 3.44, a, b);
    for (const [a, b] of [[0.14, 1.44], [1.52, 2.82], ...(sd < 0 ? [[2.9, 4.2]] : []), [4.86, 6.16], [6.26, 7.5]]) pv(sd * 1.58, sd * 2.5, a, b);
    pv(sd * 0.03, sd * 1.42, 0.14, 1.4);
    // on the slanting facets either side of the nose
    const A = [1.5, 3.28, 7.92], B = [0.95, 3.06, 9.73], D = [RIM, 2.739, 8.2], mix = (p, q, f) => p.map((v, i) => v + (q[i] - v) * f), P = (u, v) => { const x = mix(mix(A, B, u), mix(D, NOSE, u), v); return [sd * x[0], x[1] + 0.016, x[2]]; };
    for (const [u0, u1] of [[0.12, 0.42], [0.46, 0.76]]) for (const [v0, v1] of [[0.1, 0.47], [0.5, 0.87]]) K.quad([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], M.solar, { face: up });
    const N = (t, f) => [t, 3.06 - 0.4 * f + 0.014, 9.73 + 0.71 * f]; K.quad([N(sd * 0.03, 0.1), N(sd * 0.92, 0.1), N(sd * 1.1, 0.85), N(sd * 0.03, 0.85)], M.solar, { face: up });
  });
  // wooden sun deck from the traveller to the mast, in two halves that narrow forward
  const sun = (pts) => both((sd) => panel(K, pts.map(([t, s]) => [sd * t, s]), [], (t, s) => [t, crown(s) + 0.02, s], M.deck, up));
  sun([[0.02, 5.0], [1.36, 5.0], [1.36, 7.8], [1.32, 7.92], [0.02, 7.92]]); sun([[0.02, 7.92], [1.32, 7.92], [1.0, 8.9], [0.24, 8.9], [0.02, 8.6]]);
  // grab rails along the underside over the side decks
  both((sd) => tube(K, [[sd * 3.2, 2.66, 4.6], [sd * 3.2, 2.6, 4.7], [sd * 3.2, 2.6, 8.0], [sd * 3.2, 2.66, 8.1]], 0.014, M.white));
}

function roofCockpit(K, M) {
  const [a, b, c, d] = PIT, y = Y.roofSole, wall = (p, q, f) => K.quad([[p[0], y, p[1]], [q[0], y, q[1]], [q[0], crown(q[1]), q[1]], [p[0], crown(p[1]), p[1]]], M.white, { face: f });
  K.box(a, b, c, d, y - 0.05, y, M.white); K.box(a + 0.03, b - 0.03, c + 0.03, 3.35, y, y + 0.006, M.deck, { walk: true }); K.quad([[a, y + 0.002, 3.35], [b, y + 0.002, 3.35], [b, y + 0.002, d], [a, y + 0.002, d]], M.white, { face: [0, 1, 0], walk: true });
  wall([a, c], [b, c], [0, 0, -1]); wall([a, d], [b, d], [0, 0, 1]); wall([a, c], [a, d], [1, 0, 0]); wall([b, c], [b, d], [-1, 0, 0]);
  both((sd) => {                                                                                    // two benches facing each other across the table
    const H = K.side(sd);
    H.box(0.68, 1.1, 1.62, 3.1, y, y + 0.36, M.white, { walk: true }); H.rbox(0.66, 1.05, 1.64, 3.08, y + 0.36, y + 0.44, M.cushionLight, 0.03);
    K.quad([[sd * 1.06, y + 0.36, 1.6], [sd * 1.06, y + 0.36, 3.12], [sd * 1.17, y + 0.92, 3.12], [sd * 1.17, y + 0.92, 1.6]], M.wood);
    bar(K, [sd * 1.17, y + 0.92, 1.58], [sd * 1.17, y + 0.92, 3.14], 0.03, 0.05, M.white);
    for (const s of [1.62, 3.16]) K.box(sd * 1.1, sd * 1.17, s - 0.035, s + 0.035, y, 4.72, M.white);        // posts of the pergola
  });
  pillow(K, M.orange, -0.95, y + 0.44, 2.75, 90, 0.4); pillow(K, M.orange, 0.95, y + 0.44, 2.0, 270, 0.4);
  slab(K, [[-0.42, 1.72], [0.42, 1.72], [0.42, 2.98], [-0.42, 2.98]], y + 0.68, y + 0.72, M.wood, 0.01); K.rod([0, y, 2.35], [0, y + 0.68, 2.35], 0.035, M.steel, { seg: 12 }); disc(K, [0, y, 2.35], 0.13, 0.015, M.steel);
  // pergola: solar panels in a white frame
  K.box(-1.32, 1.32, 1.4, 3.4, 4.72, 4.78, M.white); for (const t of [-1.27, -0.42, 0.44]) K.box(t, t + 0.83, 1.45, 3.35, 4.78, 4.79, M.solar);
  // winches and clutches forward of the table, coming from the traveller and through the roof from the mast
  for (const [t, s] of [[-0.62, 3.75], [0, 3.62], [0.62, 3.75]]) winch(K, M, [t, y + 0.002, s], 0.95, t ? M.ropeOrange : undefined);
  for (const t of [-0.72, -0.5, 0.5, 0.72]) K.box(t - 0.07, t + 0.07, 4.18, 4.42, y, y + 0.08, M.black);
  for (const [t, m] of [[-0.76, M.rope], [-0.68, M.lilac], [-0.5, M.ropeOrange], [0.5, M.rope], [0.68, M.lilac], [0.76, M.ropeOrange]]) K.pipe([[t, 3.24, 4.8], [t, y + 0.1, 4.42], [t * 0.95, y + 0.05, 3.95], [t * 0.9, y + 0.14, 3.75]], 0.007, m, { seg: 4 });
  // main traveller along its forward edge, with lilac control lines
  const yT = crown(4.72); K.box(-1.35, 1.35, 4.68, 4.76, yT, yT + 0.05, M.black);
  both((sd) => { K.box(sd * 1.24, sd * 1.36, 4.64, 4.8, yT, yT + 0.09, M.black); K.rod([sd * 1.2, yT + 0.07, 4.76], [sd * 0.14, yT + 0.08, 4.74], 0.006, M.lilac, { seg: 4 }); K.rod([sd * 1.2, yT + 0.05, 4.8], [sd * 0.7, y + 0.09, 4.4], 0.006, M.lilac, { seg: 4 }); });
  K.as('car_main', () => { K.box(-0.1, 0.1, 4.65, 4.79, yT + 0.045, yT + 0.09, M.steel); K.rod([0, yT + 0.09, 4.72], [0, yT + 0.17, 4.72], 0.035, M.black, { seg: 10 }); });
}

function helm(K, M) {
  const [a, b, c, d] = HELM, y = Y.helm, top = (t, s) => roofY(t, s);
  K.box(a, b, c, d, y - 0.02, y + 0.012, M.nonskid, { walk: true });
  // sides of the well: white above, open lattice of smoked glass below on the side towards the sea
  for (const [p, q, n] of [[[a, c], [a, d], 1], [[b, c], [b, d], 1], [[a, c], [b, c], 1], [[a, d], [b, d], 1]]) {
    const L = (h) => [[...p], [...q]].map(([t, s]) => [t, h === 1 ? top(t, s) + 0.02 : h, s]), lo = L(y), m0 = L(y + 0.12), m1 = L(2.62), hi = L(1);
    for (const [u, v, mat] of [[lo, m0, M.white], [m0, m1, M.smoke], [m1, hi, M.white]]) K.quad([u[0], u[1], v[1], v[0]], mat);
  }
  // wooden shelf across the front with the compass, engine levers and small displays
  K.box(a + 0.02, b - 0.02, d - 0.24, d - 0.01, 2.94, 2.98, M.wood);
  K.box(a + 0.02, b - 0.02, d - 0.09, d - 0.01, 2.72, 2.94, M.white);
  lathe(K, [2.06, 2.98, d - 0.12], [[0.085, 0], [0.09, 0.02], [0.07, 0.05], [0.045, 0.075], [0, 0.085]], M.black, 16); ring(K, [2.06, 3.0, d - 0.12], 0.088, 0.008, M.steel);
  for (const t of [1.74, 1.82]) { K.box(t - 0.03, t + 0.03, d - 0.19, d - 0.07, 2.98, 3.05, M.steel); K.rod([t, 3.04, d - 0.13], [t, 3.16, d - 0.1], 0.012, M.black, { seg: 6 }); K.rod([t - 0.022, 3.16, d - 0.1], [t + 0.022, 3.16, d - 0.1], 0.016, M.black, { seg: 8 }); }
  for (const [t, kind] of [[2.28, 'wind'], [2.44, 'num']]) {
    block(K, [t, 2.98, d - 0.08], 0.13, 0.13, 0.03, M.black, { lean: -0.35 });
    const cs = [[t - 0.055, 2.995, d - 0.1], [t + 0.055, 2.995, d - 0.1], [t + 0.055, 3.095, d - 0.06], [t - 0.055, 3.095, d - 0.06]]; K.pic(M[kind], [t, 3.045, d - 0.082], [0, 0.35, 0.94], 0.11, 0.105); K.screen(kind, cs, [0, 0.35, 0.94]);
  }
  // six-sided wheel of white tube on a pedestal
  const w = [2.1, 2.95, d - 0.42], r = 0.4;
  K.box(2.02, 2.18, d - 0.36, d - 0.14, y, 2.9, M.white);
  K.as('wheel', () => {
    const p = Array.from({ length: 6 }, (_, i) => { const q = (i * Math.PI) / 3; return [w[0] + r * Math.sin(q), w[1] + r * Math.cos(q), w[2]]; });
    tube(K, p, 0.021, M.gloss, { closed: true, bend: 0.12, seg: 8 }); for (const i of [0, 2, 4]) K.rod(w, p[i], 0.014, M.gloss, { seg: 6 });
    K.rod([w[0], w[1], w[2] - 0.02], [w[0], w[1], w[2] + 0.08], 0.045, M.black, { seg: 12 });
  }, { at: w, r, tilt: 0 });
  // seat box and step on the inboard side
  K.box(a + 0.02, a + 0.4, c + 0.02, c + 0.55, y, y + 0.48, M.white, { walk: true }); K.rbox(a + 0.03, a + 0.39, c + 0.03, c + 0.54, y + 0.48, y + 0.55, M.cushionLight, 0.03);
  K.box(a + 0.02, a + 0.3, c + 0.55, c + 0.85, y, y + 0.26, M.white, { walk: true });
  K.box(a - 0.36, a - 0.02, c + 0.1, c + 0.7, 3.12, 3.15, M.white, { walk: true });
}

// ------------------------------------------------------------------ glazing
/** Lattice of wooden struts behind a strip of smoked glass. rail0 and rail1: foot and head, functions of u in metres; n: struts. */
export function lattice(K, M, L, p0, p1, face, seed = 0) {
  const at = (u, v, d = 0) => { const a = p0(u), b = p1(u); return a.map((x, i) => x + (b[i] - x) * v + face[i] * d); }, n = Math.max(1, Math.round(L / 0.62)), x = (i) => (L * i) / n + (i && i < n ? ((((i * 7 + seed) % 5) - 2) * L) / n / 16 : 0);
  const N = Math.max(2, Math.ceil(L / 1.2)), us = Array.from({ length: N + 1 }, (_, i) => (L * i) / N);
  K.window(() => K.band(us.map((u) => at(u, 0)), us.map((u) => at(u, 1)), M.smoke));
  const strut = (a, b) => bar(K, at(...a, 0.04), at(...b, 0.04), 0.055, 0.05, M.wood);
  for (let i = 0; i < N; i++) for (const v of [0.03, 0.97]) strut([us[i], v], [us[i + 1], v]);
  strut([0.02, 0], [0.02, 1]); strut([L - 0.02, 0], [L - 0.02, 1]);
  for (let i = 0; i < n; i++) {                                                                      // zigzag, with short ties that cut its corners into hexagons
    const a = [x(i), i % 2 ? 1 : 0], b = [x(i + 1), i % 2 ? 0 : 1], m = (p, q, f) => p.map((v, k) => v + (q[k] - v) * f); strut(a, b);
    if (i + 1 < n && (i + seed) % 3 !== 2) { const c = [x(i + 2), i % 2 ? 1 : 0]; strut(m(b, a, 0.42), m(b, c, 0.42)); }
  }
}

function glazing(K, M) {
  both((sd) => {
    const run = (A, B, y0, seed, face) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), p = (u) => A.map((v, i) => v + ((B[i] - v) * u) / L); lattice(K, M, L, (u) => { const [t, s] = p(u); return [sd * t, y0(s), s]; }, (u) => { const [t, s] = p(u); return [sd * t, under(t, s), s]; }, face, seed); };
    const f = GLASS;
    run(f[4], [2.95, ROOM], topY, 0, [-sd, 0, 0]); run([2.95, ROOM], f[3], topY, 1, [-sd, 0, 0]); run(f[3], f[2], topY, 2, [-sd * 0.65, 0, -0.76].map((v, i) => (i === 2 ? v : v)));
    run(f[2], f[1], () => Y.fore, 1, [-sd * 0.62, 0, -0.78]);
    // the after bulkhead: glass either side of the sliding door, and over the deckhouse
    run([1.75, ROOM], [2.95, ROOM], () => Y.house, 1, [0, 0, 1]); run([1.0, ROOM], [1.75, ROOM], () => Y.step, 0, [0, 0, 1]);
  });
  const front = (a, b, seed) => lattice(K, M, b - a, (u) => [a + u, Y.fore, 9.83], (u) => [a + u, under(0, 9.83), 9.83], [0, 0, -1], seed);
  front(-1.15, 0.42, 0); front(1.02, 1.15, 1);
  // opening window to the foredeck, a rounded wooden frame hinged outwards
  const fr = [[0.45, 1.36], [0.99, 1.36], [0.99, 2.6], [0.45, 2.6]]; tube(K, fr.map(([t, y]) => [t, y, 9.81]), 0.035, M.wood, { closed: true, bend: 0.14, seg: 5 });
  const lf = (u, y) => [1.0 + u * 0.35, y, 9.86 + u * 0.42]; tube(K, [[0, 1.38], [1, 1.38], [1, 2.58], [0, 2.58]].map(([u, y]) => lf(u, y)), 0.025, M.black, { closed: true, bend: 0.12, seg: 5 }); K.quad([[0, 1.4], [1, 1.4], [1, 2.56], [0, 2.56]].map(([u, y]) => lf(u, y)), M.smoke);
  K.box(0.42, 1.02, 9.8, 9.86, 2.62, under(0, 9.83), M.white);
  // sliding door aft: two leaves on each side when open, drawn across when she is shut up
  for (const y of [Y.step, 2.82]) K.box(-1.75, 1.75, ROOM - 0.06, ROOM + 0.05, y - 0.02, y + 0.03, M.white);
  K.ajar(() => both((sd) => { K.quad([[sd * 1.02, 1.06, ROOM - 0.05], [sd * 1.72, 1.06, ROOM - 0.05], [sd * 1.72, 2.78, ROOM - 0.05], [sd * 1.02, 2.78, ROOM - 0.05]], M.smoke); K.box(sd * 1.0, sd * 1.05, ROOM - 0.07, ROOM - 0.03, 1.03, 2.82, M.white); }));
  K.shut(() => K.leaves(ROOM - 0.05, -1.02, 1.02, 1.03, 2.82, 3, M.white), [0, Y.step, ROOM - 0.05]);
}

// ------------------------------------------------------------------ balcony cockpit
/** Light plastic chair or bar stool; heading in degrees clockwise from the bow is the way the sitter looks. */
export function chair(K, M, [t, y, s], heading, h = 0.44) {
  const a = (heading * Math.PI) / 180, P = (x, z, u) => [t + x * Math.cos(a) + z * Math.sin(a), y + u, s - x * Math.sin(a) + z * Math.cos(a)], r = 0.013;
  for (const x of [-0.2, 0.2]) { K.rod(P(x, 0.2, 0), P(x * 0.85, 0.17, h), r, M.gloss, { seg: 6 }); K.pipe([P(x, -0.22, 0), P(x * 0.9, -0.18, h), P(x * 0.95, -0.25, h + 0.38)], r, M.gloss, { seg: 6 }); }
  block(K, [t, y + h - 0.01, s], 0.42, 0.03, 0.4, M.gloss, { heading, r: 0.012 });
  for (let i = 0; i < 4; i++) K.pipe([P(-0.18, -0.2 - i * 0.017, h + 0.12 + i * 0.09), P(0, -0.24 - i * 0.017, h + 0.12 + i * 0.09), P(0.18, -0.2 - i * 0.017, h + 0.12 + i * 0.09)], 0.016, M.gloss, { seg: 5 });
  if (h > 0.55) for (const z of [0.19, -0.2]) K.rod(P(-0.19, z, 0.22), P(0.19, z, 0.22), 0.01, M.gloss, { seg: 5 });
}

function balcony(K, M) {
  const y = Y.step, full = (h) => [...h.slice().reverse().map(([t, s]) => [-t, s]), ...h];
  const rim = full([[0.62, 0.65], [1.6, 1.5], [1.78, 2.6]]), mid = full([[0.62, 0.66], [1.58, 1.5], [1.77, 2.6]]), low = full([[0.5, 0.98], [1.32, 1.65], [1.62, 2.6]]), inn = full([[0.59, 0.71], [1.53, 1.53], [1.72, 2.6]]), sole = full([[0.53, 0.87], [1.4, 1.63], [1.65, 2.6]]);
  const R = (p, h) => p.map(([t, s]) => [t, h, s]), wall = (p, a, q, b, face) => { const A = R(p, a), B = R(q, b); for (let i = 0; i + 1 < p.length; i++) K.quad([A[i], A[i + 1], B[i + 1], B[i]], M.white, face ? { face: face(i) } : {}); };
  wall(rim, 1.74, mid, 1.29); wall(mid, 1.29, low, 0.74); wall(sole, y, inn, 1.3); wall(inn, 1.3, inn, 1.74); wall(rim, 1.74, inn, 1.74, () => [0, 1, 0]);
  K.prism(low, 0.72, 0.74, M.white);
  both((sd) => {
    const H = K.side(sd);
    H.quad([[1.72, y, 2.6], [1.78, y, 2.6], [1.78, 1.74, 2.6], [1.72, 1.74, 2.6]], M.white, { face: [0, 0, -1] }); K.sheet(2.6, [[1.55, 0.74], [1.62, 0.74], [1.77, 1.29], [1.72, 1.3], [1.55, 1]].map(([t, h]) => [sd * t, h]), M.white);
    H.quad([[1.55, 0.5, 2.6], [1.55, 0.5, 3.46], [1.55, y, 3.46], [1.55, y, 2.6]], M.grey, { face: [1, 0, 0] });
    H.box(1.55, 1.82, 2.62, 3.4, 0.76, 0.8, M.grey, { walk: true });                              // step down to the aft deck
    H.quad([[1.55, Y.aft, 3.46], [1.75, Y.aft, 3.46], [1.75, y, 3.46], [1.55, y, 3.46]], M.white, { face: [0, 0, 1] });
  });
  K.prism([...sole.slice(1, -1), [1.65, 2.6], [1.55, 2.6], [1.55, 3.46], [1.76, 3.46], [1.76, ROOM], [-1.76, ROOM], [-1.76, 3.46], [-1.55, 3.46], [-1.55, 2.6], [-1.65, 2.6]], y - 0.05, y, M.deck, { walk: true });
  // sofa round the port side and the stern
  const seat = [[-1.7, 2.58], [-1.51, 1.55], [-0.58, 0.73], [0.6, 0.73], [0.86, 0.96], [0.86, 1.24], [-0.42, 1.24], [-1.12, 1.82], [-1.22, 2.58]];
  K.prism(seat.map(([t, s]) => [t * 0.99, s + 0.005]), y + 0.29, y + 0.32, M.wood); const fr = seat.slice(5).map(([t, s]) => [t, s - 0.01]); K.band(fr.map(([t, s]) => [t, y, s]), fr.map(([t, s]) => [t, y + 0.3, s]), M.wood);
  for (const p of [[[-1.68, 2.56], [-1.5, 1.58], [-1.13, 1.84], [-1.22, 2.56]], [[-1.49, 1.56], [-0.58, 0.76], [-0.41, 1.24], [-1.12, 1.82]], [[-0.56, 0.75], [0.58, 0.75], [0.84, 0.98], [0.84, 1.24], [-0.4, 1.24]]]) cushionCut(K, p, y + 0.32, y + 0.46, M.sofa, null, 0.03);
  const back = (a, b) => { const g = [(a[0] + b[0]) / 2, y + 0.42, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]); block(K, g, L, 0.4, 0.1, M.sofa, { heading: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, r: 0.03 }); };
  back([-1.65, 2.55], [-1.47, 1.58]); back([-1.46, 1.55], [-0.58, 0.79]); back([-0.56, 0.78], [0.58, 0.78]);
  pillow(K, M.yellow, -1.42, y + 0.46, 2.2, 90, 0.4); pillow(K, M.orange, -1.15, y + 0.46, 1.42, 45, 0.4); pillow(K, M.yellow, 0.3, y + 0.46, 0.92, 0, 0.4); pillow(K, M.orange, -0.1, y + 0.46, 0.92, 0, 0.36);
  // table on crossed wooden legs
  slab(K, roundPoly([[-1.13, 2.74], [-1.0, 1.86], [-0.42, 1.34], [0.02, 1.34], [0.02, 2.74]], 0.05), y + 0.7, y + 0.74, M.counter, 0.01);
  for (const [p, q] of [[[-0.75, 1.75], [-0.35, 2.45]], [[-0.25, 1.65], [-0.85, 2.4]], [[-0.3, 2.5], [-0.7, 1.95]]]) bar(K, [p[0], y, p[1]], [q[0], y + 0.7, q[1]], 0.06, 0.06, M.wood);
  bar(K, [-0.85, y + 0.3, 2.1], [-0.2, y + 0.3, 2.1], 0.05, 0.05, M.wood);
  for (const [t, s, m] of [[-0.35, 1.75, M.ceramic], [-0.75, 2.2, M.ceramic], [-0.25, 2.4, M.ceramic]]) disc(K, [t, y + 0.74, s], 0.12, 0.012, m, undefined, 18); bottle(K, [-0.55, y + 0.74, 1.95], M.glassDark);
  chair(K, M, [0.42, y, 1.75], 275); chair(K, M, [0.42, y, 2.35], 262);
  // counter with the plancha to starboard
  const pl0 = [[1.0, 1.13], [1.5, 1.56], [1.69, 2.52], [1.16, 2.46]]; K.prism([[1.01, 1.36], [1.36, 1.66], [1.6, 2.5], [1.17, 2.44]], y, y + 0.84, M.wood); slab(K, pl0, y + 0.84, y + 0.88, M.counter, 0.01);
  K.prism([[1.2, 1.75], [1.48, 1.8], [1.56, 2.3], [1.28, 2.28]], y + 0.88, y + 0.9, M.black); K.rbox(1.18, 1.3, 1.45, 1.57, y + 0.88, y + 1.0, M.ceramic, 0.02); K.rod([1.24, y + 1, 1.51], [1.24, y + 1.02, 1.51], 0.05, M.leaf, { seg: 8 });
  // name board, left blank
  K.box(-0.45, 0.45, 0.615, 0.645, 1.42, 1.62, M.wood);
}

// ------------------------------------------------------------------ rails and ladders
function rails(K, M) {
  both((sd) => {
    const p = (s, h, d = 0.07) => [sd * (Do(s) - d), sheer(s) + h, s], posts = [3.03, 4.96, 6.9, 8.95, 10.95, 12.94], top = range(2.95, 13.9, 0.9);
    const wrap = (h) => [[sd * 3.12, 1.55 + h, 14.3], [sd * 2.96, 1.55 + h, 14.25], [sd * 2.78, 1.55 + h, 14.02]];
    tube(K, [p(1.85, 0.02), p(2.7, 0.55), ...top.map((s) => p(s, 0.6)), ...wrap(0.6), [sd * 2.72, 1.56, 13.95]], 0.021, M.grey, { seg: 7 });
    tube(K, [p(2.25, 0.27), ...top.map((s) => p(s, 0.31)), ...wrap(0.31), [sd * 2.75, 1.86, 13.98]], 0.014, M.grey, { seg: 6 });
    for (const s of posts) K.rod(p(s, 0), p(s, 0.6), 0.019, M.grey, { seg: 7 });
    K.rod([sd * 3.1, 1.55, 14.28], [sd * 3.12, 2.15, 14.3], 0.019, M.grey, { seg: 7 });
    K.box(...(sd < 0 ? [p(8, 0)[0] - 0.02, p(8, 0)[0] + 0.02] : [p(8, 0)[0] - 0.02, p(8, 0)[0] + 0.02]), 8.0, 8.12, 2.05, 2.13, sd < 0 ? M.navRed : M.navGreen);
    // ladder from the swim platform to the roof, white, which also holds the roof's after corners up
    const a = [[sd * 3.3, Y.swim, 1.1], [sd * 3.25, 2.68, 0.86]], b = [[sd * 3.3, Y.swim, 1.42], [sd * 3.25, 2.68, 1.52]], at = (l, f) => l[0].map((v, i) => v + (l[1][i] - v) * f);
    for (const l of [a, b]) K.rod(l[0], l[1], 0.021, M.gloss, { seg: 7 }); for (const f of [0.14, 0.3, 0.46, 0.62, 0.78]) K.rod(at(a, f), at(b, f), 0.016, M.gloss, { seg: 6 });
    // slanting posts from the balcony's rim to the roof
    K.rod([sd * 1.7, 1.74, 2.3], [sd * 1.95, 2.86, 1.9], 0.022, M.gloss, { seg: 7 });
    // hoop and steps from the deckhouse up to the roof by the mast
    tube(K, [[sd * 3.12, 1.56, 9.1], [sd * 3.0, 2.7, 8.93], [sd * 2.95, 3.42, 8.8], [sd * 2.62, 3.44, 8.62], [sd * 2.6, 2.98, 8.6]], 0.021, M.gloss, { seg: 7, bend: 0.14 });
    K.rod([sd * 2.55, topY(9.45), 9.45], [sd * 2.33, 2.66, 9.4], 0.018, M.gloss, { seg: 7 });
    for (const [y, u] of [[2.12, 0], [2.42, 1]]) { bar(K, [sd * (3.05 - u * 0.03), y, 9.0], [sd * (2.52 - u * 0.08), y, 9.44], 0.16, 0.03, M.gloss); }
    // ensign staff and lifebuoy to port, courtesy flag line to starboard
    if (sd < 0) { ring(K, [sd * 3.42, 1.0, 1.25], 0.24, 0.05, M.orange, [1, 0, 0], 20, 8); }
  });
}

export function buildDeck(K, M) { roof(K, M); roofCockpit(K, M); helm(K, M); glazing(K, M); balcony(K, M); rails(K, M); }
