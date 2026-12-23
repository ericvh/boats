// Cruising cat 46, A: the flybridge on the cockpit roof, with the helm at its forward end, and the stairs up to it.
//
// From the reviews: the wheel stands at the forward end, a little to port, straight behind the mast (YACHT, SAIL); behind it a long
// bench for the skipper and up to three others with an angled dash ahead (SAIL); behind that a sunbed for three, 2.25 x 2.10 m, with
// movable backrests (YACHT, SAIL); the mainsheet track runs across behind the sunbed (Yacht Style); the winches stand to port of the
// wheel (Cruising World); the bimini is hard, and its two after supports are ladders (SAIL). One stair comes up from the cockpit to
// port, the other from the side deck to starboard (YACHT). The stairs are where the deck plan has them; other places and heights are estimates: see NOTES.md.

import { S, Y, sheer } from './lines.js';
import { winch, lathe, ring, tube, block, roundLight, slab, rr, loaf, disc } from '../cruisingcat51/fittings.js';
import { pillow, backrest } from '../cruisingcat51/soft.js';

export const FLY = Y.well + 0.02;     // flybridge floor
export const HELM = Y.roof + 0.02;    // helm platform, on the after end of the coachroof
export const HT = 5.3;                // underside of the bimini: 1.96 m over the helm
export const TRACK = { s: 1.4, y: Y.top + 0.05, half: 1.35 };
const HTOP = HT + 0.17;
const WELL = 2.62;                    // |t| of the well's sides
const TW = -0.35;                     // the wheel's centre
const AFT = 1.02;                     // after end of the roof
/** Port stair, from the cockpit behind the settee, rising outboard. */
const PORT = { t0: 1.43, t1: 2.61, s0: 4.07, s1: 4.6, n: 7, first: 1.52 };
/** Starboard stair, from the side deck, rising inboard. */
const STBD = { t0: 3.42, t1: 2.63, s0: 4.25, s1: 4.95, n: 3 };

export const OUT = [[0, AFT - 0.04], [2.45, AFT], [2.74, 1.35], [2.84, 2.0], [2.9, 3.0], [2.94, 4.0], [2.94, S.bulk]];   // edge of the cockpit roof, starboard half

const lerp = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u);

export function flybridge(K, M, cush) {
  const b = S.bulk;
  // cockpit roof, open over the port stair
  K.prism([
    ...OUT.map(([t, s]) => [-t, s]).slice(0, -1), [-2.94, b],
    ...OUT.slice(1).reverse(),
  ], Y.hardUnder, Y.well, M.gel, { holes: [[[-PORT.t1 - 0.005, PORT.s0 - 0.02], [-PORT.t0 + 0.05, PORT.s0 - 0.02], [-PORT.t0 + 0.05, PORT.s1], [-PORT.t1 - 0.005, PORT.s1]]] });
  // coaming round the well: across the after end, carrying the mainsheet track, and down each side, with a gap for the starboard stair
  K.prism([...OUT.slice(0, 4).map(([t, s]) => [-t, s]).reverse(), ...OUT.slice(1, 4)], Y.well, Y.top, M.gel, { walk: true });
  const wall = (sd, s0, s1) => {
    const at = (s) => { const i = Math.max(1, OUT.findIndex((p) => p[1] >= s - 1e-6)), [p, q] = [OUT[i - 1], OUT[i]]; return p[0] + ((q[0] - p[0]) * (s - p[1])) / (q[1] - p[1]); };
    K.prism([[sd * WELL, s0], [sd * at(s0), s0], ...OUT.filter(([, s]) => s > s0 + 0.01 && s < s1 - 0.01).map(([t, s]) => [sd * t, s]), [sd * at(s1), s1], [sd * WELL, s1]], Y.well, Y.top, M.gel);
  };
  wall(-1, 2.0, b); wall(1, 2.0, STBD.s0); wall(1, STBD.s1, b);
  // rounded lip along the outer edge, and the blue-grey line under it
  for (const sd of [-1, 1]) tube(K, OUT.map(([t, s]) => [sd * (t - 0.012), Y.well - 0.05, s]), 0.02, M.gel, { bend: 0.1, seg: 6 });
  // underside over the cockpit: frame, spine, downlights and loudspeakers
  const yS = Y.hardUnder - 0.06, soffit = (t0, t1, s0, s1) => K.faces(t0, t1, s0, s1, yS, Y.hardUnder, M.gel, ['bottom', '+t', '-t', 'aft', 'fwd']);
  soffit(-2.4, 2.4, 1.06, 1.38); soffit(-2.78, -2.36, 1.38, PORT.s0 - 0.04); soffit(-0.16, 0.16, 1.38, b); soffit(2.36, 2.78, 1.38, b);
  for (const [t, s, y] of [[-1.25, 2.2, 0], [-1.25, 3.1, 0], [-1.25, 4.0, 0], [1.25, 2.2, 0], [1.25, 3.1, 0], [1.25, 4.2, 0], [0, 2.0, 1], [0, 3.1, 1], [0, 4.2, 1], [-2.57, 2.6, 1], [2.57, 2.6, 1], [2.57, 4.0, 1]]) roundLight(K, M, t, s, y ? yS : Y.hardUnder, 0.035);
  for (const t of [-1.25, 1.25]) K.pic(M.speaker, [t, Y.hardUnder - 0.004, 1.6], [0, -1, 0], 0.16, 0.16, [0, 0, -1]);
  // moulded posts at the after corners, standing on the bulwarks' inner edge beside the steps
  for (const sd of [-1, 1]) K.rod([sd * 2.12, Y.sole + 0.46, 1.42], [sd * 2.12, Y.hardUnder, 1.3], 0.036, M.steel, { seg: 12 });

  // floors: white non-skid in the well, teak on the helm platform
  K.box(-WELL, WELL, 2.0, PORT.s0 - 0.02, Y.well, FLY, M.nonskid, { walk: true });
  K.box(-PORT.t0 + 0.05, WELL, PORT.s0 - 0.02, b, Y.well, FLY, M.nonskid, { walk: true });
  K.box(-WELL, -PORT.t0 + 0.05, PORT.s1, b, Y.well, FLY, M.nonskid, { walk: true });
  K.box(WELL, 2.92, STBD.s0, STBD.s1, Y.well, FLY, M.teak, { walk: true });
  K.box(-2.4, 2.4, b, 6.05, Y.roof, HELM, M.teak, { walk: true });

  // --- mainsheet track on the after coaming
  const { s: st, half } = TRACK;
  K.rbox(-half - 0.1, half + 0.1, st - 0.04, st + 0.04, Y.top, Y.top + 0.05, M.black, 0.012);
  for (const t of [-half - 0.06, half + 0.06]) K.rbox(t - 0.05, t + 0.05, st - 0.06, st + 0.06, Y.top, Y.top + 0.09, M.black, 0.02);
  K.as('car_main', () => {
    K.rbox(-0.12, 0.12, st - 0.07, st + 0.07, Y.top + 0.05, Y.top + 0.095, M.steel, 0.012);
    lathe(K, [0, Y.top + 0.095, st], [[0, 0], [0.045, 0.01], [0.05, 0.05], [0.04, 0.09], [0, 0.1]], M.black, 10);
  });
  winch(K, M, [-1.95, Y.top, st + 0.05], 0.75, M.ropeDark);                    // electric winch for the sheet and the car (SAIL)

  // --- sunbed for three behind the helm bench, 2.25 x 2.10 m, each place with a backrest that lifts
  const seat = FLY + 0.36, u0 = -1.3, w = 0.75, s0 = 2.2, s1 = 4.3;
  K.rbox(u0 + 0.03, u0 + 3 * w - 0.03, s0 + 0.03, s1, FLY, seat, M.gel, 0.04);
  for (let i = 0; i < 3; i++) {
    cush(u0 + i * w + 0.01, u0 + (i + 1) * w - 0.01, s0, s1 - 0.02, seat, seat + 0.12);
    backrest(K, M.cushionOut, u0 + i * w + 0.03, u0 + (i + 1) * w - 0.03, seat + 0.1, s1 - 0.62, 0.5, 0.45, 0.1);
  }
  pillow(K, M.diamonds, u0 + 0.38, seat + 0.12, 3.52, 180); pillow(K, M.zigzag, u0 + 1.86, seat + 0.12, 3.5, 180, 0.38);
  // a settee along the port side, with a small table on a post
  K.rbox(-WELL + 0.02, -2.02, 2.1, 3.52, FLY, seat, M.gel, 0.03);
  cush(-2.46, -2.03, 2.12, 3.5, seat, seat + 0.12); cush(-WELL + 0.02, -2.46, 2.12, 3.5, seat + 0.06, seat + 0.5);
  lathe(K, [-1.66, FLY, 2.9], [[0.12, 0], [0.12, 0.01], [0.035, 0.03], [0.03, 0.5], [0.08, 0.52], [0, 0.52]], M.steel, 12);
  slab(K, rr(-1.92, -1.42, 2.62, 3.18, 0.06, 3), FLY + 0.52, FLY + 0.55, M.tableTop, 0.008);
  // rails round the open sides and the stair well
  const rail = (sd, a, z) => K.pipe([[sd * 2.76, Y.top, a], [sd * 2.76, FLY + 0.98, a], [sd * 2.76, FLY + 0.98, z], [sd * 2.76, Y.top, z]], 0.016, M.steel);
  rail(-1, 2.05, 4.2); rail(1, 2.05, STBD.s0 - 0.04); tube(K, [[-1.9, Y.top, 1.12], [-1.9, FLY + 0.98, 1.12], [1.9, FLY + 0.98, 1.12], [1.9, Y.top, 1.12]], 0.016, M.steel, { bend: 0.12 });
  for (const t of [-0.7, 0.7]) K.rod([t, Y.top, 1.12], [t, FLY + 0.98, 1.12], 0.014, M.steel);
  K.pipe([[-PORT.t0 + 0.07, FLY, PORT.s0], [-PORT.t0 + 0.07, FLY + 0.92, PORT.s0], [-PORT.t0 + 0.07, FLY + 0.92, PORT.s1 + 0.04], [-PORT.t1 + 0.04, FLY + 0.92, PORT.s1 + 0.04], [-PORT.t1 + 0.04, FLY, PORT.s1 + 0.04]], 0.016, M.steel);
  for (const sd of [-1, 1]) K.pipe([[sd * 2.36, HELM, b + 0.08], [sd * 2.36, HELM + 0.86, b + 0.08], [sd * 2.36, HELM + 0.86, 6.0], [sd * 2.36, HELM, 6.0]], 0.016, M.steel);

  helm(K, M, cush);
  bimini(K, M);
}

/** Dash, wheel, bench, winches and clutches. */
function helm(K, M, cush) {
  const f = HELM, c0 = TW - 0.62, c1 = TW + 0.62, a = 5.62, b = 6.06;
  // angled dash (SAIL): a moulding across the front of the helm, its after face sloping up to a dark panel with the plotter in the middle
  loaf(K, [[a + 0.12, f], [a, f + 0.72], [a + 0.02, f + 0.8], [b - 0.1, f + 1.06], [b, f + 1.02], [b, f]], c0, c1, M.gel, 0.02);
  const p = (t, u) => [t, f + 0.8 + 0.26 * u + 0.004, a + 0.02 + (b - 0.12 - a) * u - 0.002], q = (t0, t1, u0, u1) => [p(t0, u0), p(t1, u0), p(t1, u1), p(t0, u1)], up = [0, 0.8, 0.6];
  const lift = (P, d) => P.map(([t, y, s]) => [t, y + d * 0.8, s - d * 0.6]);
  K.quad(q(c0 + 0.05, c1 - 0.05, 0.06, 0.95), M.appliance, { face: up });
  K.screen('chart', lift(q(TW - 0.22, TW + 0.22, 0.12, 0.9), 0.004), up);
  K.screen('wind', lift(q(TW - 0.43, TW - 0.25, 0.42, 0.9), 0.004), up);
  K.screen('num', lift(q(TW + 0.25, TW + 0.43, 0.42, 0.9), 0.004), up);
  K.quad(lift(q(TW - 0.4, TW - 0.28, 0.12, 0.34), 0.003), M.hatch, { face: up });                       // autopilot head
  for (let i = 0; i < 4; i++) disc(K, lift([p(TW + 0.28 + i * 0.045, 0.22)], 0.002)[0], 0.012, 0.01, M.steel, [0, 0.8, 0.6], 8);   // light switches and windlass control
  lathe(K, [TW, f + 1.055, b - 0.07], [[0.055, 0], [0.055, 0.03], [0.042, 0.065], [0, 0.07]], M.black, 14);        // compass on the crown
  // throttles on the starboard end of the dash
  K.rbox(c1 - 0.01, c1 + 0.17, a + 0.06, a + 0.32, f + 0.72, f + 0.86, M.gel, 0.03);
  K.box(c1 + 0.01, c1 + 0.15, a + 0.09, a + 0.29, f + 0.86, f + 0.868, M.steel);
  for (const t of [c1 + 0.05, c1 + 0.11]) {
    tube(K, [[t, f + 0.87, a + 0.2], [t, f + 0.97, a + 0.15], [t, f + 1.0, a + 0.12]], 0.008, M.steel);
    block(K, [t, f + 0.99, a + 0.11], 0.05, 0.032, 0.032, M.black, { r: 0.012 });
  }
  K.as('wheel', () => {
    const y = f + 0.82, s = a - 0.2, R = 0.4;
    ring(K, [TW, y, s], R, 0.0145, M.steel, [0, 0, 1], 44, 6);
    ring(K, [TW, y, s], R, 0.0185, M.black, [0, 0, 1], 44, 5);                  // stitched leather
    K.rod([TW, y, s], [TW, y, a + 0.06], 0.028, M.steel, { seg: 10 });
    lathe(K, [TW, y, s - 0.04], [[0, 0], [0.03, 0.004], [0.055, 0.03], [0.06, 0.06], [0, 0.06]], M.steel, 12, [0, 0, -1]);
    for (const w of [0, 1.2566, 2.5133, 3.7699, 5.0265]) K.rod([TW + 0.05 * Math.sin(w), y + 0.05 * Math.cos(w), s - 0.01], [TW + (R - 0.01) * Math.sin(w), y + (R - 0.01) * Math.cos(w), s], 0.01, M.steel, { seg: 6 });
  }, { at: [TW, f + 0.82, a - 0.2], r: 0.4 });

  // bench for the skipper and up to three others, on the after edge of the platform, its back to the sunbed
  const b0 = -1.3, b1 = 0.95, y = f + 0.46;
  K.rbox(b0 + 0.02, b1 - 0.02, 4.42, 4.86, FLY, y, M.gel, 0.03);
  for (let i = 0; i < 2; i++) { const t0 = b0 + (i * (b1 - b0)) / 2, t1 = t0 + (b1 - b0) / 2; cush(t0 + 0.01, t1 - 0.01, 4.44, 4.88, y, y + 0.11); cush(t0 + 0.01, t1 - 0.01, 4.34, 4.45, y + 0.12, y + 0.5); }
  tube(K, [[b0 + 0.03, y, 4.33], [b0 + 0.03, y + 0.5, 4.32], [b1 - 0.03, y + 0.5, 4.32], [b1 - 0.03, y, 4.33]], 0.016, M.steel, { bend: 0.1 });

  // to port of the dash: a coaming with two electric winches and the clutches ahead of them; one winch to starboard
  const cy = f + 0.5;
  K.rbox(-2.36, c0 - 0.06, 5.72, 6.08, Y.roof, cy, M.gel, 0.04);
  K.rbox(c1 + 0.42, 2.0, 5.78, 6.08, Y.roof, cy - 0.12, M.gel, 0.04);
  winch(K, M, [-2.1, cy, 5.88], 0.95, M.ropeTan); winch(K, M, [-1.5, cy, 5.88], 0.95, M.ropeGrey); winch(K, M, [1.35, cy - 0.12, 5.93], 0.9, M.ropeDark);
  const lines = [M.ropeDark, M.ropeTan, M.rope, M.ropeGrey, M.ropeDark, M.ropeTan, M.rope];
  const clutches = (t0, n) => { for (let i = 0; i < n; i++) {
    const t = t0 + i * 0.12, r = lines[i % lines.length], h = Y.roof;
    K.rbox(t - 0.028, t + 0.028, 6.14, 6.32, h, h + 0.055, M.black, 0.015);
    K.pic(M.clutch, [t, h + 0.056, 6.23], [0, 1, 0], 0.03, 0.08, [0, 0, -1]);
    tube(K, [[t, h + 0.055, 6.15], [t, h + 0.085, 6.22], [t, h + 0.09, 6.29]], 0.009, M.black, { seg: 5 });
    const e = [Math.sign(t) * (0.24 + 0.035 * i), h + 0.03, 6.72];
    K.pipe([[t, h + 0.03, 6.32], [t * 0.85, h + 0.012, 6.6], e], 0.006, r, { seg: 5 });
  } };
  clutches(-2.2, 7); clutches(1.1, 3);
  for (const t of [-1.2, -0.95]) for (let k = 0; k < 3; k++) ring(K, [t - 0.35, f + 0.012 + k * 0.012, 5.5], 0.1 - k * 0.012, 0.007, t < -1 ? M.ropeTan : M.ropeGrey, [0, 1, 0], 12, 4);   // coiled tails
}

/** The hard bimini. Its two after supports are ladders (SAIL); two raked tubes hold up the front. */
function bimini(K, M) {
  const a = 2.35, b = 6.3, w = 2.15, plan = (d) => rr(-w + d, w - d, a + d, b - d, [0.35, 0.35, 0.6, 0.6].map((r) => Math.max(0.05, r - d)), 6);
  slab(K, plan(0.12), HT, HT + 0.08, M.gel, 0.03, { seg: 3 });
  slab(K, plan(0), HT + 0.05, HT + 0.13, M.gel, 0.035, { seg: 3 });
  slab(K, plan(0.25), HT + 0.12, HTOP, M.gel, 0.02);
  for (const sd of [-1, 1]) {
    K.prism([[0.42, 2.75], [1.8, 2.75], [1.8, 4.9], [0.42, 4.9]].map(([t, s]) => [sd * t, s]), HTOP, HTOP + 0.008, M.solar);
    // ladder: two stiles and five rungs, leaning forward, from the well's coaming
    const foot = (k) => [sd * 2.7, Y.top, 2.55 + k], top = (k) => [sd * 2.02, HT + 0.06, 2.95 + k];
    for (const k of [0, 0.34]) K.rod(foot(k), top(k), 0.024, M.steel, { seg: 10 });
    for (let i = 1; i <= 5; i++) K.rod(lerp(foot(0), top(0), i / 6), lerp(foot(0.34), top(0.34), i / 6), 0.015, M.steel, { seg: 8 });
    K.rod([sd * 2.3, HELM, 5.95], [sd * 1.95, HT + 0.06, 5.75], 0.028, M.steel, { seg: 10 });
    tube(K, [[sd * 1.98, HTOP - 0.02, 3.1], [sd * 1.98, HTOP + 0.07, 3.16], [sd * 1.98, HTOP + 0.07, 4.6], [sd * 1.98, HTOP - 0.02, 4.66]], 0.013, M.steel, { bend: 0.04 });   // grab rails on top
  }
  // smoked hatch over the wheel, to see the mainsail through
  slab(K, rr(TW - 0.36, TW + 0.36, 5.05, 5.65, 0.05, 3), HTOP - 0.01, HTOP + 0.02, M.alu, 0.006, { seg: 1 });
  slab(K, rr(TW - 0.33, TW + 0.33, 5.08, 5.62, 0.04, 3), HTOP + 0.02, HTOP + 0.03, M.hatch, 0.004, { seg: 1 });
  K.faces(TW - 0.33, TW + 0.33, 5.08, 5.62, HT - 0.002, HT, M.hatch, ['bottom']);
  for (const [t, s] of [[-1.3, 3.2], [1.3, 3.2], [-1.3, 4.5], [1.3, 4.5], [1.3, 5.7], [-1.5, 5.7]]) roundLight(K, M, t, s, HT, 0.035);
}

/** The two stairs: to port from the cockpit seat's height, to starboard from the side deck. */
export function stairs(K, M) {
  const P = PORT, go = (P.t1 - P.t0) / P.n, rise = (FLY - P.first) / (P.n - 1), ys = Y.sole;
  for (let i = 0; i < P.n; i++) {                                          // solid, because the after cabin's berth lies beneath
    const a = P.t0 + go * i, b = a + go, y = P.first + rise * i;
    K.box(-b, -a, P.s0, P.s1, b > 2.06 ? 2.17 : ys + 0.39, y - 0.03, M.gel);
    K.box(-b - 0.004, -a + 0.004, P.s0 - 0.01, P.s1, y - 0.03, y, M.teak, { walk: true });
  }
  K.faces(-P.t1, -P.t0, P.s0, P.s1, ys, ys + 0.39, M.gel, ['+t']);
  K.box(-P.t0, -P.t0 + 0.32, P.s0 + 0.02, P.s1 - 0.06, ys, ys + 0.2, M.gel); K.box(-P.t0, -P.t0 + 0.325, P.s0 + 0.01, P.s1 - 0.06, ys + 0.2, ys + 0.225, M.teak, { walk: true });   // first step, from the sole
  K.pipe([[-P.t0 - 0.02, P.first + 0.85, P.s1 - 0.06], [-P.t1 + 0.1, FLY + 0.8, P.s1 - 0.06]], 0.016, M.steel);
  const Q = STBD, g = (Q.t0 - Q.t1) / Q.n, yd = sheer(4.6), up = (FLY - yd) / (Q.n + 1);
  for (let i = 0; i < Q.n; i++) {
    const a = Q.t0 - g * i, b = a - g, y = yd + up * (i + 1);
    K.box(b, a, Q.s0, Q.s1, yd - 0.03, y - 0.03, M.gel);
    K.box(b - 0.004, a + 0.004, Q.s0 - 0.01, Q.s1 + 0.01, y - 0.03, y, M.teak, { walk: true });
  }
  K.box(2.56, Q.t1, Q.s0, Q.s1, yd - 0.03, Y.hardUnder, M.gel);
  tube(K, [[Q.t0 - 0.05, yd + up, Q.s1 - 0.04], [Q.t0 - 0.05, yd + up + 0.85, Q.s1 - 0.04], [2.8, FLY + 0.95, Q.s1 - 0.04], [2.8, FLY, Q.s1 - 0.04]], 0.016, M.steel, { bend: 0.08 });
}
