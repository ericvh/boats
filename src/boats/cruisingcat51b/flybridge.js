// Cruising cat 51, B: the flybridge, and the cockpit stairs up to it.
//
// As published: a single wheel (0.90 m) at the middle of the forward end with a wide helm seat, three winches within reach
// of it, U-shaped seating round a table aft, sun pads on the coachroof ahead of the helm, a fixed bimini of about 4 x 4 m
// with a window for watching the mainsail, solar panels on it, and stairs from the cockpit on both sides. No plan has been
// traced: positions and heights are estimates (NOTES.md).

import { Y } from './lines.js';
import { winch, lathe, ring, tube, block, roundLight, slab, rr } from '../cruisingcat51/fittings.js';
import { pillow } from '../cruisingcat51/soft.js';

const F = Y.fly, SEAT = F + 0.4, R = Y.roof, TOP = Y.coam;
const IN = 2.72, OUT = 2.93;                  // the coaming's inner and outer sides
const A0 = 1.24, A1 = 1.52, F0 = 7.72, F1 = 8.02;   // its after and forward runs
const STAIR = { t0: 1.15, t1: 2.7, s0: 4.96, s1: 5.74, n: 10 };   // stair wells, rising outboard
const BIM = { s0: 3.1, s1: 7.2, w: 2.05 };    // bimini

export function flybridge(K, M, cush) {
  // cockpit roof, cut away over the two stairs; it runs on level from the coachroof
  const half = [[2.55, A0], [2.8, 1.6], [2.9, 2.4], [OUT, 3.6], [2.95, 5.74], [STAIR.t1 + 0.01, 5.74], [STAIR.t1 + 0.01, STAIR.s0], [STAIR.t0 - 0.02, STAIR.s0], [STAIR.t0 - 0.02, 5.74]];
  K.prism([...half, ...half.slice().reverse().map(([t, s]) => [-t, s])], Y.hardUnder, R, M.gel);
  for (const sd of [-1, 1]) K.rod([sd * 2.0, Y.sole + 0.46, 1.46], [sd * 2.0, Y.hardUnder, 1.46], 0.04, M.gel, { seg: 12 });
  const yS = Y.hardUnder - 0.06, soffit = (t0, t1, s0, s1) => K.faces(t0, t1, s0, s1, yS, Y.hardUnder, M.gel, ['bottom', '+t', '-t', 'aft', 'fwd']);
  soffit(-2.5, 2.5, 1.3, 1.62); soffit(-0.16, 0.16, 1.62, 5.7); for (const sd of [-1, 1]) soffit(sd * 2.42, sd * 2.78, 1.62, STAIR.s0 - 0.02);
  for (const s of [2.3, 3.4, 4.5]) for (const t of [-2.6, -1.3, 0, 1.3, 2.6]) roundLight(K, M, t, s, t === -1.3 || t === 1.3 ? Y.hardUnder : yS, 0.035);
  for (const t of [-1.3, 1.3]) K.pic(M.speaker, [t, Y.hardUnder - 0.004, 1.9], [0, -1, 0], 0.16, 0.16, [0, 0, -1]);

  // sole: teak on the roof, round the stair wells
  K.box(-IN, IN, A1, STAIR.s0, R, F, M.teak, { walk: true });
  K.box(-STAIR.t0 + 0.02, STAIR.t0 - 0.02, STAIR.s0, STAIR.s1, R, F, M.teak, { walk: true });
  K.box(-IN, IN, STAIR.s1, F0, R, F, M.teak, { walk: true });

  // moulded coaming all round, with a rounded cap
  const cap = (t0, t1, s0, s1) => K.rbox(t0, t1, s0, s1, TOP - 0.02, TOP + 0.03, M.gel, 0.024);
  for (const sd of [-1, 1]) {
    K.prism([[IN, 2.0], [2.86, 2.0], [OUT, 3.6], [OUT, F1], [IN, F1]].map(([t, s]) => [sd * t, s]), R, TOP, M.gel);
    K.prism([[2.45, A0], [2.8, 1.6], [2.86, 2.0], [IN, 2.0], [2.45, A1]].map(([t, s]) => [sd * t, s]), R, TOP, M.gel);
    cap(sd * (IN - 0.01), sd * (OUT + 0.01), 3.4, F1 + 0.01);
    // rail on the coaming
    tube(K, [[sd * 2.6, TOP, 1.62], [sd * 2.62, TOP + 0.42, 1.64], [sd * 2.8, TOP + 0.42, 2.6], [sd * 2.83, TOP + 0.42, 7.3], [sd * 2.83, TOP, 7.45]], 0.0145, M.steel, { bend: 0.1 });
    for (const s of [3.0, 4.6, 6.1]) K.rod([sd * 2.82, TOP, s], [sd * 2.82, TOP + 0.42, s], 0.0125, M.steel);
  }
  K.box(-2.45, 2.45, A0, A1, R, TOP, M.gel);
  K.box(-IN, IN, F0, F1, R, TOP, M.gel); cap(-IN, IN, F0 - 0.01, F1 + 0.01);
  K.box(-1.55, 1.55, 1.34, 1.46, TOP, TOP + 0.05, M.black);                    // mainsheet traveller on the after coaming
  K.as('car_main', () => K.box(-0.12, 0.12, 1.32, 1.48, TOP + 0.05, TOP + 0.1, M.steel));
  winch(K, M, [2.1, TOP, 1.4], 0.7, M.ropeGrey);                              // ... and its winch

  // --- U-shaped seating aft, open forward, round a table
  const y0 = F;
  K.box(-2.7, 2.7, 1.54, 2.2, y0, SEAT, M.gel);
  for (let i = 0; i < 4; i++) { const a = -2.5 + i * 1.25; cush(a + 0.01, a + 1.24, 1.68, 2.2, SEAT, SEAT + 0.12); cush(a + 0.01, a + 1.24, 1.54, 1.7, SEAT + 0.08, SEAT + 0.5); }
  for (const sd of [-1, 1]) {
    const e = sd < 0 ? 4.3 : 3.7;                                             // the port arm is the longer; the starboard one leaves the stair head clear
    K.box(sd * 2.05, sd * 2.7, 2.2, e, y0, SEAT, M.gel);
    cush(sd * 2.05, sd * 2.55, 2.22, e - 0.02, SEAT, SEAT + 0.12); cush(sd * 2.54, sd * 2.7, 2.22, e - 0.02, SEAT + 0.08, SEAT + 0.5);
    pillow(K, M.diamonds, sd * 2.36, SEAT + 0.12, 2.6, sd < 0 ? 90 : 270); pillow(K, M.zigzag, sd * 1.3, SEAT + 0.12, 1.84, 0, 0.38);
  }
  K.rbox(-0.55, 0.25, 2.95, 3.35, y0, y0 + 0.6, M.gel, 0.04);
  slab(K, rr(-0.95, 0.65, 2.72, 3.58, 0.1, 3), y0 + 0.6, y0 + 0.64, M.tableTop, 0.008);

  // rails round the stair wells
  for (const sd of [-1, 1]) {
    const u = sd * (STAIR.t0 - 0.06);
    K.pipe([[u, F, STAIR.s0 + 0.03], [u, F + 0.92, STAIR.s0 + 0.03], [u, F + 0.92, 5.7], [u, F, 5.7]], 0.016, M.steel);
    K.pipe([[u, F + 0.92, 5.77], [sd * 2.66, F + 0.92, 5.77], [sd * 2.66, F, 5.77]], 0.016, M.steel);
  }

  // --- helm
  K.box(-0.95, 0.95, 6.02, 6.5, F, F + 0.5, M.gel);                            // seat, with a locker in it
  for (const t of [-0.94, 0.01]) { cush(t, t + 0.93, 6.05, 6.5, F + 0.5, F + 0.62); cush(t, t + 0.93, 5.98, 6.1, F + 0.62, F + 1.02); }
  K.pipe([[-0.92, F + 0.5, 6.0], [-0.92, F + 1.05, 5.98], [0.92, F + 1.05, 5.98], [0.92, F + 0.5, 6.0]], 0.018, M.steel);
  // console against the forward coaming: a moulded box with a raked black face
  const c = 0.55, s0 = 7.34, yB = F + 0.82, yT = F + 1.14, rake = [0, 0.75, 1];
  K.rbox(-c, c, s0, F0 + 0.02, F, yB, M.gel, 0.04);
  for (const sd of [-1, 1]) K.prism([[sd * c, s0], [sd * (c - 0.03), s0], [sd * (c - 0.03), F0 + 0.1], [sd * c, F0 + 0.1]], yB - 0.02, yB + 0.02, M.gel);
  K.quad([[-c, yB, s0 + 0.02], [c, yB, s0 + 0.02], [c, yT, 7.6], [-c, yT, 7.6]], M.black, { face: rake });
  K.quad([[-c, yB, F1 - 0.12], [c, yB, F1 - 0.12], [c, yT, 7.64], [-c, yT, 7.64]], M.gel, { face: [0, 0.5, -1] });
  K.box(-c, c, 7.6, 7.64, yT - 0.02, yT, M.gel);
  for (const sd of [-1, 1]) K.quad([[sd * c, yB, s0 + 0.02], [sd * c, yT, 7.6], [sd * c, yT, 7.64], [sd * c, yB, F1 - 0.12]], M.gel, { face: [sd, 0, 0] });
  const on = (t, v) => [t, yB + (yT - yB) * v + 0.005, s0 + 0.02 + (7.6 - s0 - 0.02) * v - 0.003], pane = (kind, a, b, v0, v1) => K.screen(kind, [on(a, v0), on(b, v0), on(b, v1), on(a, v1)], rake);
  pane('chart', -0.24, 0.24, 0.1, 0.92); pane('wind', -0.5, -0.28, 0.25, 0.85); pane('num', 0.28, 0.5, 0.25, 0.85);
  lathe(K, [0, yT, 7.62], [[0.055, 0], [0.055, 0.03], [0.04, 0.065], [0, 0.07]], M.black, 14);   // compass
  const wy = F + 0.72, ws = 7.18, r = 0.45;
  K.as('wheel', () => {                                                       // 0.90 m, covered in leather
    const w = [0, wy, ws];
    ring(K, w, r, 0.017, M.leather, [0, 0, 1], 48, 7);
    K.rod(w, [0, wy, s0 + 0.02], 0.03, M.steel, { seg: 10 });
    lathe(K, [0, wy, ws - 0.04], [[0, 0], [0.03, 0.004], [0.055, 0.03], [0.06, 0.06], [0, 0.06]], M.steel, 12, [0, 0, -1]);
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; tube(K, [[0.05 * Math.sin(a), wy + 0.05 * Math.cos(a), ws], [r * Math.sin(a), wy + r * Math.cos(a), ws]], 0.011, M.steel, { seg: 6 }); }
  }, { at: [0, wy, ws], r });
  // engine levers and thruster joystick on a pod to starboard
  K.rbox(c, c + 0.22, 7.38, 7.72, F + 0.5, F + 0.86, M.gel, 0.03);
  K.box(c + 0.03, c + 0.19, 7.42, 7.66, F + 0.86, F + 0.87, M.black);
  for (const t of [c + 0.07, c + 0.15]) { tube(K, [[t, F + 0.87, 7.56], [t, F + 0.97, 7.52], [t, F + 1.01, 7.48]], 0.008, M.steel); block(K, [t, F + 1.0, 7.47], 0.05, 0.03, 0.03, M.black, { r: 0.012 }); }
  K.rod([c + 0.11, F + 0.87, 7.44], [c + 0.11, F + 0.93, 7.44], 0.012, M.black, { seg: 8 });
  // three winches on the forward coaming, each with clutches ahead of it, and the lines from the mast foot
  const wt = [[-1.05, M.ropeTan], [1.05, M.ropeDark], [1.6, M.ropeGrey]];
  for (const [t, rope] of wt) winch(K, M, [t, TOP + 0.03, 7.85], 0.95, rope);
  const lines = [M.ropeDark, M.ropeTan, M.rope, M.ropeGrey];
  for (const t0 of [-1.4, 0.95]) for (let i = 0; i < 4; i++) {
    const t = t0 + i * 0.17;
    K.rbox(t - 0.026, t + 0.026, F1 + 0.02, F1 + 0.18, R, R + 0.055, M.black, 0.014);
    K.pic(M.clutch, [t, R + 0.056, F1 + 0.1], [0, 1, 0], 0.03, 0.08, [0, 0, -1]);
    K.rod([t, R + 0.03, F1 + 0.18], [Math.sign(t) * (0.2 + i * 0.02), R + 0.02, 8.62], 0.006, lines[i], { seg: 5 });
  }

  // sun pads on the coachroof ahead of the helm, either side of the mast
  for (const sd of [-1, 1]) {
    cush(sd * 1.62, sd * 2.72, 8.24, 9.24, R, R + 0.1);
    cush(sd * 0.5, sd * 1.6, 8.62, 9.24, R, R + 0.1);
    K.rbox(sd * 1.7, sd * 2.6, 8.26, 8.46, R + 0.09, R + 0.22, M.cushionOut, 0.06);
  }

  // --- bimini: a flat hard top with rounded corners on four posts
  const B = Y.bimini, { s0: b0, s1: b1, w } = BIM, wa = 0.55, w0 = 6.05, w1 = 6.85, hole = [[-wa, w0], [wa, w0], [wa, w1], [-wa, w1]];
  slab(K, rr(-w, w, b0, b1, 0.35, 5), B + 0.06, B + 0.14, M.gel, 0.035, { seg: 3, holes: [hole] });
  slab(K, rr(-w + 0.18, w - 0.18, b0 + 0.18, b1 - 0.18, 0.3, 5), B, B + 0.07, M.gel, 0.03, { seg: 2, holes: [hole] });
  K.quad(hole.map(([t, s]) => [t, B + 0.12, s]), M.glass, { face: [0, 1, 0] });
  for (const [a, b, p, q] of [[-wa - 0.03, wa + 0.03, w0 - 0.03, w0], [-wa - 0.03, wa + 0.03, w1, w1 + 0.03], [-wa - 0.03, -wa, w0, w1], [wa, wa + 0.03, w0, w1]]) K.box(a, b, p, q, B - 0.005, B + 0.15, M.black);
  for (const [a, b] of [[-1.75, -0.63], [-0.56, 0.56], [0.63, 1.75]]) for (const [p, q] of a < -0.6 || a > 0.6 ? [[3.4, 5.1], [5.17, 6.87]] : [[3.4, 4.65], [4.72, 5.95]]) K.box(a, b, p, q, B + 0.14, B + 0.152, M.solar);
  for (const sd of [-1, 1]) {
    tube(K, [[sd * 2.83, TOP, 3.0], [sd * 2.6, B - 0.35, 3.2], [sd * 1.85, B + 0.06, 3.5]], 0.045, M.gel, { bend: 0.5, n: 6, seg: 10 });
    tube(K, [[sd * 2.83, TOP, 7.62], [sd * 2.6, B - 0.35, 7.25], [sd * 1.85, B + 0.06, 6.95]], 0.045, M.gel, { bend: 0.5, n: 6, seg: 10 });
  }
  for (const [t, s] of [[-1.2, 3.8], [1.2, 3.8], [-1.2, 5.4], [1.2, 5.4], [0, 4.6]]) roundLight(K, M, t, s, B, 0.035);
}

/** Cockpit: a stair up to the flybridge on each side against the saloon bulkhead, rising outboard. The berth alcoves of the cabins below run under them, so what stands over those has no underside. */
export function cockpitStairs(K, M) {
  const ys = Y.sole, deck = 2.25, S = STAIR, go = (S.t1 - S.t0) / S.n, rise = (F - ys) / S.n;
  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    for (let i = 0; i < S.n; i++) {
      const a = S.t0 + go * i, b = a + go, y = ys + rise * (i + 1), base = b > 2.09 ? deck : ys, [t0, t1] = [sd * a, sd * b].sort((p, q) => p - q);
      K.faces(t0, t1, S.s0, S.s1, base, y - 0.03, M.gel, [sd > 0 ? '-t' : '+t', 'aft', 'fwd']);
      K.box(t0 - 0.004, t1 + 0.004, S.s0 - 0.01, S.s1, y - 0.03, y, M.teak, { walk: true });
    }
    H.wallU(S.t1, S.s0, S.s1, deck, F, 1, M.gel);                              // outboard side of the stair
    K.pipe([[sd * S.t0, ys + rise + 0.9, S.s1 - 0.05], [sd * (S.t1 - go), F + 0.9, S.s1 - 0.05]], 0.016, M.steel);
  }
  // starboard: the wet bar between the sun lounge and the stair, with a sink, a fridge and an ice maker
  const top = ys + 0.92;
  K.faces(1.14, 2.05, 4.19, S.s0, ys, top - 0.035, M.gel, ['-t', 'aft', 'fwd']);
  slab(K, rr(1.12, 2.05, 4.19, S.s0 - 0.01, [0.03, 0, 0, 0.03], 2), top - 0.035, top, M.counter, 0.01);
  for (const [a, b] of [[4.23, 4.57], [4.59, 4.93]]) { K.faces(1.136, 1.14, a, b, ys + 0.08, top - 0.07, M.gap, ['-t']); K.faces(1.128, 1.136, a + 0.006, b - 0.006, ys + 0.086, top - 0.076, M.gel, ['-t', 'aft', 'fwd', 'top']); K.box(1.115, 1.128, b - 0.07, b - 0.03, ys + 0.6, ys + 0.72, M.steel); }
  slab(K, rr(1.35, 1.75, 4.36, 4.76, 0.05, 3), top, top + 0.003, M.steel, 0.001);
  tube(K, [[1.85, top, 4.56], [1.85, top + 0.22, 4.56], [1.62, top + 0.22, 4.56], [1.62, top + 0.16, 4.56]], 0.01, M.steel, { bend: 0.04 });
}
