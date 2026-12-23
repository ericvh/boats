// Cruising cat 51, B: the flybridge, and the stairs up to it.
//
// Measured from the builder's flybridge plan and the profile drawing: a well let into the roof, with a U of seating round a
// table whose forward leg is the helm seat (its back flips over), a gangway right across the boat behind the wheel, the
// console and winches on the coachroof ahead of it, and a winding stair at each end of the gangway. The port stair comes up from
// the cockpit, the starboard one from the side deck. Heights inside the well are fitted between those that are measured.

import * as THREE from 'three';
import { spline } from '../../kit.js';
import { Y, sheer } from './lines.js';
import { roofY } from './exterior.js';
import { winch, lathe, ring, tube, block, roundLight, slab, rr } from '../cruisingcat51/fittings.js';
import { pillow } from '../cruisingcat51/soft.js';

const F = Y.fly, SEAT = F + 0.36, TOP = Y.coam, U = Y.hardUnder;
const LAND = { u0: 2.0, u1: 2.86, s0: 4.87, s1: 5.52, y: 1.9 };      // landings at side-deck level
const WIND = { u0: 2.13, u1: 2.72, s1: 6.26 };                       // the winding treads forward of them
const GANG = [5.62, 6.26];                                           // the gangway behind the wheel
const WELL = { u: 1.3, s0: 2.9 };                                    // the seating well
const HOLE = [1.39, 1.98, 4.9, 5.55];                                // opening over the cockpit steps, port only
const BIM = { s0: 3.25, s1: 7.2, w: 1.95 };                          // bimini

/** After roof in plan (half-breadth), and the lower edge of its sides, which droop towards the stairs. */
const wide = spline([[1.32, 0.4], [1.4, 1.05], [1.5, 1.6], [1.7, 2.2], [2.17, 2.48], [3.15, 2.65], [4.3, 2.78], [4.87, 2.88]]);
const lower = (s) => 3.26 - 0.43 * Math.max(0, (s - 1.9) / 2.97);

export function flybridge(K, M, cush) {
  // ---- the roof over the cockpit: solid aft of the well, sides sloping out and down to a thin edge, and a smooth ceiling
  const V = (t, y, s) => new THREE.Vector3(t, y, -s), aft = [1.32, 1.4, 1.5, 1.7, 2.17, 2.55, WELL.s0], side = [WELL.s0, 3.3, 3.8, 4.4, 4.87];
  const crest = (s) => TOP - 0.1 * Math.max(0, (1.7 - s) / 0.38), shoulder = (s) => Math.min(1.95, wide(s) * 0.8);
  const edgeUp = (s) => [[wide(s), lower(s)], [wide(s) + 0.01, lower(s) + 0.05], [wide(s) - 0.03, lower(s) + 0.1], [shoulder(s) + 0.05, crest(s) - 0.02], [shoulder(s) - 0.06, crest(s)]];
  const ceil = (s) => U + 0.3 * Math.max(0, (WELL.s0 - s) / 1.58);
  K.grid(aft.map((s) => { const e = edgeUp(s); return [...e.map(([t, y]) => V(-t, y, s)), V(0, crest(s), s), ...e.slice().reverse().map(([t, y]) => V(t, y, s))]; }), M.gel, { face: [0, 1, 0], walk: true });
  { const e = edgeUp(1.32); K.sheet(1.32, [...e.map(([t, y]) => [-t, y]), ...e.slice().reverse()], M.gel2); }
  for (const sd of [-1, 1]) {
    K.grid(side.map((s) => [...edgeUp(s).map(([t, y]) => V(sd * t, y, s)), V(sd * WELL.u, TOP - 0.02, s)]), M.gel, { face: [0, 1, 0], walk: true });
    K.grid([...aft, ...side.slice(1)].map((s) => [V(sd * wide(s), lower(s), s), V(sd * Math.min(1.98, wide(s) * 0.82), ceil(s), s)]), M.gel, { face: [0, -1, 0] });
    // the solar panel let into each sloping side
    const on = (s, f) => { const e = edgeUp(s), [a, b] = [e[2], e[3]]; return V(sd * (a[0] + (b[0] - a[0]) * f), a[1] + (b[1] - a[1]) * f + 0.012, s); };
    for (const ss of [[2.35, 2.9, 3.5], [3.56, 4.1, 4.75]]) K.grid(ss.map((s) => [0.12, 0.88].map((f) => on(s, f))), M.solar, { face: [sd * 0.4, 1, 0] });
    const e = edgeUp(4.87);                                                                     // its forward end, at the stairs
    K.sheet(4.87, [...e, [WELL.u, TOP - 0.02], [WELL.u, U], [1.98, U]].map(([t, y]) => [sd * t, y]), M.gel2);
  }
  K.grid(aft.map((s) => { const w = Math.min(1.98, wide(s) * 0.82); return [-w, 0, w].map((t) => V(t, ceil(s), s)); }), M.gel, { face: [0, -1, 0] });
  const under = [[-1.98, WELL.s0], [1.98, WELL.s0], [2.02, 4.87], [2.02, 5.6], [-2.02, 5.6], [-2.02, 4.87]], hole = [[-HOLE[1], HOLE[2]], [-HOLE[0], HOLE[2]], [-HOLE[0], HOLE[3]], [-HOLE[1], HOLE[3]]];
  K.prism(under, U - 0.02, U, M.gel, { holes: [hole] });
  for (const t of [-0.42, 0, 0.42]) K.rod([t, U - 0.02, 1.9], [t, U - 0.02, 5.5], 0.045, M.gel, { seg: 10 });    // moulded ribs in the ceiling
  for (const s of [2.4, 3.5, 4.6]) for (const t of [-1.1, 1.1]) roundLight(K, M, t, s, ceil(s) - 0.022, 0.035);
  for (const t of [-1.55, 1.55]) K.pic(M.speaker, [t, ceil(3.0) - 0.024, 3.0], [0, -1, 0], 0.17, 0.17, [0, 0, -1]);

  // ---- the well, its lockers either side by the stairs, and the gangway
  const teak = (t0, t1, s0, s1) => K.box(t0, t1, s0, s1, F - 0.035, F, M.teak, { walk: true });
  teak(-WELL.u, WELL.u, WELL.s0, GANG[0]); teak(-WIND.u0, WIND.u0, ...GANG);
  K.box(-WELL.u, WELL.u, WELL.s0, WELL.s0 + 0.02, F, TOP, M.gel);
  for (const sd of [-1, 1]) {
    K.box(sd * (WELL.u - 0.02), sd * WELL.u, WELL.s0, 4.88, F, TOP - 0.021, M.gel);
    K.prism([[WELL.u - 0.02, 4.86], [2.02, 4.86], [2.02, GANG[0]], [WELL.u - 0.02, GANG[0]]].map(([t, s]) => [sd * t, s]), U, TOP - 0.02, M.gel, { walk: true, holes: sd < 0 ? [hole] : [] });
    tube(K, [[sd * 1.36, TOP - 0.02, 3.0], [sd * 1.36, TOP + 0.2, 3.02], [sd * 1.38, TOP + 0.2, 4.6], [sd * 1.38, TOP - 0.02, 4.66]], 0.0145, M.steel, { bend: 0.08 });   // grab rails behind the seats
  }
  tube(K, [[-1.98, TOP - 0.02, 4.9], [-1.98, TOP + 0.45, 4.9], [-1.36, TOP + 0.45, 4.9], [-1.36, TOP + 0.45, 5.56], [-1.36, TOP - 0.02, 5.56]], 0.0145, M.steel, { bend: 0.08 });   // guard round the opening

  // seating: a U open to starboard, its forward leg the helm seat
  const seat = (t0, t1, s0, s1) => K.box(t0, t1, s0, s1, F, SEAT, M.gel), y1 = SEAT + 0.12, yb = SEAT + 0.52;
  seat(-1.28, 1.28, 2.92, 3.74); seat(-1.28, -0.37, 3.74, 5.07); seat(0.7, 1.28, 3.74, 4.38);
  for (const [a, b] of [[-1.26, -0.38], [-0.37, 0.45], [0.46, 1.26]]) { cush(a, b, 3.12, 3.73, SEAT, y1); cush(a, b, 2.92, 3.13, SEAT + 0.08, yb); }
  for (const [a, b] of [[3.75, 4.4], [4.41, 5.05]]) { cush(-1.1, -0.38, a, b, SEAT, y1); cush(-1.28, -1.09, a, b, SEAT + 0.08, yb); }
  cush(0.71, 1.26, 3.75, 4.37, SEAT, y1);
  K.box(1.13, 1.28, 4.38, GANG[0], F, F + 0.16, M.gel, { walk: true });
  seat(-1.19, 0.44, 5.07, 5.62);
  for (const [a, b] of [[-1.18, -0.38], [-0.37, 0.43]]) { cush(a, b, 5.08, 5.61, SEAT, y1); cush(a, b, 5.06, 5.2, y1 + 0.12, y1 + 0.46); }
  for (const t of [-1.2, 0.45]) tube(K, [[t, SEAT + 0.02, 5.4], [t, y1 + 0.3, 5.12]], 0.014, M.steel);   // the arms its back flips over on
  slab(K, rr(-0.26, 0.5, 3.86, 4.98, 0.08, 3), F + 0.56, F + 0.6, M.tableTop, 0.008);
  for (const s of [4.14, 4.7]) lathe(K, [0.12, F, s], [[0.12, 0], [0.12, 0.01], [0.05, 0.02], [0.045, 0.56], [0, 0.56]], M.alu, 14);
  pillow(K, M.diamonds, -0.9, y1, 3.3, 0); pillow(K, M.zigzag, 0.9, y1, 3.3, 0, 0.38); pillow(K, M.sprigs, -0.95, y1, 4.6, 90, 0.4);

  // ---- helm: a white console with a raked black face on the front of the coachroof
  const c0 = -0.3, c1 = 0.32, yB = 3.62, yT = 3.96, sA = 6.24, sB = 6.44, rake = [0, 0.6, 1];
  K.box(c0, c1, sA, 6.74, 3.35, yB, M.gel);
  K.quad([[c0, yB, sA], [c1, yB, sA], [c1, yT, sB], [c0, yT, sB]], M.black, { face: rake });
  K.quad([[c0, yB, 6.74], [c1, yB, 6.74], [c1, yT, sB + 0.04], [c0, yT, sB + 0.04]], M.gel, { face: [0, 0.6, -1] });
  K.box(c0, c1, sB, sB + 0.04, yT - 0.02, yT, M.gel);
  for (const [t, d] of [[c0, -1], [c1, 1]]) K.quad([[t, yB, sA], [t, yT, sB], [t, yT, sB + 0.04], [t, yB, 6.74]], M.gel, { face: [d, 0, 0] });
  const on = (t, v) => [t, yB + (yT - yB) * v + 0.004, sA + (sB - sA) * v - 0.004], pane = (kind, a, b, v0, v1) => K.screen(kind, [on(a, v0), on(b, v0), on(b, v1), on(a, v1)], rake);
  pane('chart', -0.05, 0.3, 0.12, 0.92); pane('wind', -0.28, -0.08, 0.5, 0.94); pane('num', -0.28, -0.08, 0.06, 0.44);
  lathe(K, [0.01, yT, sB + 0.02], [[0.055, 0], [0.055, 0.03], [0.04, 0.065], [0, 0.07]], M.black, 14);   // compass
  const wy = 3.69, ws = 6.12, r = 0.45;
  K.as('wheel', () => {                                                       // 0.90 m, black rimmed
    const w = [0, wy, ws];
    ring(K, w, r, 0.017, M.black, [0, 0, 1], 48, 7);
    K.rod(w, [0, wy, sA + 0.02], 0.03, M.steel, { seg: 10 });
    lathe(K, [0, wy, ws - 0.04], [[0, 0], [0.03, 0.004], [0.055, 0.03], [0.06, 0.06], [0, 0.06]], M.steel, 12, [0, 0, -1]);
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; tube(K, [[0.05 * Math.sin(a), wy + 0.05 * Math.cos(a), ws], [r * Math.sin(a), wy + r * Math.cos(a), ws]], 0.011, M.steel, { seg: 6 }); }
  }, { at: [0, wy, ws], r });
  // engine levers and thruster joystick beside it
  K.rbox(c1 + 0.02, c1 + 0.26, sA + 0.02, 6.56, 3.3, 3.6, M.gel, 0.03);
  K.box(c1 + 0.05, c1 + 0.23, sA + 0.05, 6.52, 3.6, 3.61, M.black);
  for (const t of [c1 + 0.09, c1 + 0.17]) { tube(K, [[t, 3.61, 6.42], [t, 3.71, 6.38], [t, 3.75, 6.34]], 0.008, M.steel); block(K, [t, 3.74, 6.33], 0.05, 0.03, 0.03, M.black, { r: 0.012 }); }
  // winches on the coachroof within reach of the wheel, rope pockets between them, clutches ahead, and the lines from the mast
  for (const [t, rope] of [[-1.34, M.ropeTan], [1.05, M.ropeDark], [1.72, M.ropeGrey]]) { K.rod([t, roofY(t, 6.44) - 0.06, 6.44], [t, roofY(t, 6.44) + 0.02, 6.44], 0.16, M.gel, { seg: 18 }); winch(K, M, [t, roofY(t, 6.44) + 0.02, 6.44], 0.95, rope); }
  for (const [a, b] of [[-1.86, -1.54], [-1.1, -0.78], [0.62, 0.9], [1.24, 1.54]]) K.box(a, b, 6.245, 6.258, 3.12, 3.34, M.black);
  const lines = [M.ropeDark, M.ropeTan, M.rope, M.ropeGrey];
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const t = sd * (0.72 + i * 0.08), y = roofY(t, 6.8), m = [sd * (0.05 + i * 0.04), 7.12];
    K.rbox(t - 0.026, t + 0.026, 6.72, 6.9, y - 0.01, y + 0.055, M.black, 0.014);
    K.pic(M.clutch, [t, y + 0.056, 6.81], [0, 1, 0], 0.03, 0.08, [0, 0, -1]);
    tube(K, [[t, y + 0.03, 6.9], [m[0], roofY(...m) + 0.03, m[1]], [m[0], roofY(m[0], 8.3) + 0.03, 8.3], [m[0], roofY(m[0], 9.55) + 0.04, 9.55]], 0.006, lines[i], { seg: 5 });
  }

  // mainsheet traveller across the after deck of the roof, and its winch by the starboard end of the seats
  K.box(-1.78, 1.68, 2.03, 2.11, TOP, TOP + 0.05, M.black);
  K.as('car_main', () => K.box(-0.12, 0.12, 2.0, 2.14, TOP + 0.05, TOP + 0.1, M.steel));
  winch(K, M, [1.63, TOP - 0.02, 5.36], 0.8, M.ropeGrey);
  K.rod([1.63, TOP + 0.04, 2.1], [1.63, TOP + 0.06, 5.28], 0.007, M.rope, { seg: 5 });

  // ---- bimini: a white hard top on thin steel poles, its underside edged in black, with a window over the helm and solar panels
  const B = Y.bimini, { s0: b0, s1: b1, w } = BIM, wa = 0.5, w0 = 5.6, w1 = 6.35, win = [[-wa, w0], [wa, w0], [wa, w1], [-wa, w1]];
  slab(K, rr(-w, w, b0, b1, 0.6, 6), B, B + 0.1, M.gel, 0.035, { seg: 3, holes: [win] });
  tube(K, rr(-w + 0.03, w - 0.03, b0 + 0.03, b1 - 0.03, 0.58, 6).map(([t, s]) => [t, B + 0.005, s]), 0.028, M.black, { closed: true, seg: 6 });
  K.quad(win.map(([t, s]) => [t, B + 0.09, s]), M.glass, { face: [0, 1, 0] });
  for (const [a, b, p, q] of [[-wa - 0.04, wa + 0.04, w0 - 0.04, w0], [-wa - 0.04, wa + 0.04, w1, w1 + 0.04], [-wa - 0.04, -wa, w0, w1], [wa, wa + 0.04, w0, w1]]) K.box(a, b, p, q, B - 0.01, B + 0.108, M.black);
  for (const [a, b] of [[-1.5, -0.6], [-0.54, 0.54], [0.6, 1.5]]) for (const [p, q] of a < -0.55 || a > 0.55 ? [[3.6, 5.15], [5.21, 6.76]] : [[3.45, 4.45], [4.5, 5.5]]) K.box(a, b, p, q, B + 0.1, B + 0.112, M.solar);
  for (const sd of [-1, 1]) {
    tube(K, [[sd * 1.9, TOP - 0.02, 2.75], [sd * 1.62, B + 0.02, 3.5]], 0.024, M.steel);
    tube(K, [[sd * 1.36, TOP - 0.02, 5.3], [sd * 1.36, B + 0.02, 5.2]], 0.02, M.steel);
    tube(K, [[sd * 1.85, roofY(1.85, 6.7) - 0.02, 6.7], [sd * 1.58, B + 0.02, 6.95]], 0.024, M.steel);
  }
  for (const t of [-1.12, -0.78]) tube(K, [[t, TOP - 0.02, 2.72], [t, B - 0.1, 3.14], [t, B + 0.16, 3.22], [t, B + 0.16, 3.5]], 0.014, M.steel, { bend: 0.08 });   // ladder up to it
  for (let i = 0; i < 4; i++) { const f = 0.18 + i * 0.22; K.rod([-1.12, TOP + (B - 0.1 - TOP) * f, 2.72 + 0.42 * f], [-0.78, TOP + (B - 0.1 - TOP) * f, 2.72 + 0.42 * f], 0.012, M.steel); }
  for (const [t, s] of [[-1.0, 4.1], [1.0, 4.1], [-1.0, 5.6], [1.0, 5.6]]) roundLight(K, M, t, s, B, 0.035);
}

/** The stairs: a landing at side-deck level each side, winding treads from it to the gangway, and to port the steps up from the cockpit. */
export function landings(K, M) {
  const ys = Y.sole, { u0, u1, s0, s1, y } = LAND, n = 4, rise = (F - y) / (n + 1);
  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    H.prism([[u0 - 0.1, s0], [u1, s0], [u1, s1], [u0 - 0.1, s1]], sheer(5) - 0.02, y, M.nonskid, { walk: true });
    // treads fan out from the inner corner: an outline of the well, cut into wedges at equal angles
    const p = [WIND.u0, s1], w = WIND.u1 - WIND.u0, d = WIND.s1 - s1, R = 0.22;
    const rim = (a) => {                                                       // from the corner, `a` degrees round from outboard, out to the rounded outline
      const c = Math.cos((a * Math.PI) / 180), q = Math.sin((a * Math.PI) / 180);
      let k = Math.min(c > 1e-6 ? w / c : 9, q > 1e-6 ? d / q : 9);
      const x = k * c - (w - R), z = k * q - (d - R);
      if (x > 0 && z > 0) { const bx = w - R, bz = d - R, m = c * bx + q * bz; k = m + Math.sqrt(Math.max(0, m * m - (bx * bx + bz * bz - R * R))); }
      return [p[0] + k * c, p[1] + k * q];
    };
    for (let i = 0; i < n; i++) {
      const a0 = (90 * i) / n, h = y + rise * (i + 1), arc = Array.from({ length: 6 }, (_, k) => rim(a0 + (90 / n) * (k / 5)));
      H.prism([p, ...arc], y - 0.02, h, M.gel);
      H.prism([[p[0] + 0.03, p[1] + 0.01], ...arc.map(([a, b]) => [p[0] + (a - p[0]) * 0.96, p[1] + (b - p[1]) * 0.96])], h, h + 0.004, M.nonskid, { walk: true });
      const [e0, e1] = [arc[0], [p[0] + 0.05, p[1]]]; H.rod([e1[0], h, e1[1] + 0.002], [e0[0], h, e0[1] + 0.002], 0.008, M.black, { seg: 5 });
    }
    // the moulding round them, inside and out, open to the sky above: high forward, cut away towards the landing
    const wall = Array.from({ length: 13 }, (_, k) => rim(7.5 * k)), top = (s) => 3.12 + 0.22 * Math.max(0, (s - 5.9) / 0.36);
    K.band(wall.map(([u, s]) => [sd * (u + 0.002), y - 0.05, s]), wall.map(([u, s]) => [sd * (u + 0.002), top(s), s]), M.gel, { face: [-sd, 0, 0.3] });
    const oss = [5.36, s1, 5.8, 6.1, WIND.s1 + 0.02], out = (s) => (s < 5.4 ? 2.8 : 2.95);
    K.band(oss.map((s) => [sd * out(s), s < 5.4 ? 2.6 : 2.74, s]), oss.map((s) => [sd * (out(s) - 0.02), top(s) - (s < 5.4 ? 0.3 : 0), s]), M.gel, { face: [sd, 0, 0] });
    K.band(oss.map((s) => [sd * (out(s) - 0.02), top(s) - (s < 5.4 ? 0.3 : 0), s]), oss.map((s) => [sd * Math.min(2.74, out(s) - 0.06), top(s) - (s < 5.4 ? 0.3 : 0), s]), M.gel, { face: [0, 1, 0] });
    H.box(2.72, 2.95, s1 - 0.02, WIND.s1 + 0.02, 2.7, 2.76, M.gel);
    H.prism([[WIND.u1, WIND.s1 + 0.02], [WIND.u1 - R, WIND.s1 + 0.02], ...wall.filter(([u, s]) => u > WIND.u1 - R && s > WIND.s1 - R).reverse(), [WIND.u1, WIND.s1 - R]], 2.7, 3.3, M.gel);   // filling its corner
    H.box(2.72, 2.8, 5.42, s1 + 0.02, sheer(5.4), 3.0, M.gel);                 // the post at the foot
    H.wallU(WIND.u0, s1, GANG[0] + 0.02, y, F, 1, M.gel); H.wallU(WIND.u0, GANG[0], GANG[1], y, F, 1, M.gel);
    tube(K, [[2.12, F, 5.66], [2.12, F + 0.75, 5.66], [2.3, F + 0.62, 5.6], [2.05, y + 0.95, 5.5], [2.05, y + 0.1, 5.5]].map(([u, h, s]) => [sd * u, h, s]), 0.0145, M.steel, { bend: 0.1 });   // handrail
  }
  // port: four steps from the cockpit up to the landing, going outboard against the bulkhead
  const x = [0.95, 1.17, 1.44, 1.7, 1.94], up = (y - ys) / 5;
  for (let i = 0; i < 4; i++) {
    const h = ys + up * (i + 1), b = x[i] > 1.6 ? 1.28 : ys;                    // (the aft cabin runs under the top one)
    K.faces(-x[i + 1], -x[i], 4.93, 5.6, b, h - 0.004, M.gel, ['+t', 'aft', 'top']);
    K.box(-x[i + 1] + 0.02, -x[i] - 0.02, 4.95, 5.58, h - 0.01, h, M.nonskid, { walk: true });
    K.rod([-x[i], h - 0.004, 4.94], [-x[i], h - 0.004, 5.58], 0.008, M.black, { seg: 5 });
  }
  K.quad([[-1.94, ys + up * 4, 4.93], [-1.94, y, 4.93], [-1.94, y, 5.6], [-1.94, ys + up * 4, 5.6]], M.gel, { face: [1, 0, 0] });
  tube(K, [[-1.3, 2.0, 5.56], [-1.3, 2.05, 5.52], [-1.3, 2.5, 5.52], [-1.3, 2.55, 5.56]], 0.0145, M.steel);
}
