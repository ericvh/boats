// Side decks, foredeck, cockpit, coamings, deck hardware, outboard.

import { Do, sheer, aftFace, trunkFoot, trunkEdge, topY, TRUNK_END, Y } from './lines.js';
import { spline } from '../../kit.js';
import { V, bar, pl, mix, range, uniq, ground, plate, patch, sweep, turned, studs, decal, swatch, body, cushion, piping, inset } from './util.js';

const EDGE = 0.056;                                // inboard side of the toe rail
export const footW = (s) => mix(0.22, 0.3, (s - 0.18) / 1.8);          // cockpit footwell half-width
export const seatOut = spline([[0.15, 0.57], [0.8, 0.64], [1.8, 0.72], [2.0, 0.735]]);
export const coamY = spline([[0.15, 1.03], [0.3, 1.1], [0.65, 1.12], [1.2, 1.15], [1.55, 1.17], [2.26, 1.21]]);
const coamOut = spline([[0.15, 0.645], [0.3, 0.7], [0.65, 0.8], [1.5, 0.92], [1.62, 0.92], [1.8, 0.875], [2.26, 0.885]]);
const coamIn = (s) => seatOut(s) + 0.07;
const camber = pl([[0, 0], [6.1, 0.006], [6.7, 0.03], [7.3, 0.015], [7.6, 0.002]]);
export const deckY = (s, t) => sheer(s) - 0.002 + camber(s) * Math.max(0, 1 - (t / Math.max(0.02, Do(s) - EDGE)) ** 2);

export function buildDeck(K, M, C) {
  for (const sd of [-1, 1]) {
    // side deck: coaming or trunk on the inside, toe rail on the outside
    const ss = [0.15, 0.3, 0.5, 0.8, 1.1, 1.4, 1.7, 1.9, 2.114, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 5.8, TRUNK_END];
    const inn = (s) => (s < 2.11 ? Math.min(coamOut(s) + 0.04, Do(s) - EDGE - 0.004) : trunkFoot(s)), out = (s) => Do(s) - EDGE;
    K.band(ss.map((s) => [sd * inn(s), deckY(s, inn(s)), s]), ss.map((s) => [sd * out(s), deckY(s, out(s)), s]), M.gel, { face: [0, 1, 0], walk: true });
    // aft deck
    K.quad([[sd * 0.16, 1.003, 0], [sd * (Do(0) - EDGE), 1.003, 0], [sd * (Do(0.15) - EDGE), 1.0, 0.15], [sd * 0.16, 1.0, 0.15]], M.gel, { face: [0, 1, 0], walk: true });
    K.quad([[sd * 0.16, 0.9, 0], [sd * 0.16, 0.9, 0.165], [sd * 0.16, 1.003, 0.165], [sd * 0.16, 1.003, 0]], M.gel, { face: [-sd, 0, 0] });
    K.quad([[sd * (Do(0) - EDGE), 1.0, 0], [sd * (Do(0) - 0.016), 1.0, 0], [sd * (Do(0) - 0.016), 1.033, 0], [sd * (Do(0) - 0.05), 1.033, 0]], M.gel, { face: [0, 0, 1] });

    // cockpit: footwell side, seat, sloping seat back, coaming
    const cs = [0.165, 0.4, 0.8, 1.2, 1.6, 2.0];
    K.band(cs.map((s) => [sd * footW(s), Y.cockpit, s]), cs.map((s) => [sd * footW(s), Y.seat, s]), M.gel, { face: [-sd, 0, 0] });
    K.band(cs.map((s) => [sd * footW(s), Y.seat, s]), cs.map((s) => [sd * seatOut(s), Y.seat, s]), M.gel, { face: [0, 1, 0], walk: true });
    K.band(cs.map((s) => [sd * (footW(s) - 0.012), Y.seat - 0.03, s]), cs.map((s) => [sd * (footW(s) - 0.012), Y.seat + 0.003, s]), M.gel, { face: [-sd, 0, 0] });
    K.band(cs.map((s) => [sd * (footW(s) - 0.012), Y.seat + 0.003, s]), cs.map((s) => [sd * (footW(s) + 0.025), Y.seat + 0.003, s]), M.gel, { face: [0, 1, 0] });
    const H0 = 1.0, H1 = 1.52, bs = [0.15, 0.3, 0.5, 0.65, 0.85, H0, H1, 1.62, 1.8, 2.0];   // H0 to H1: the part with the locker opening
    const A = bs.map((s) => [sd * seatOut(s), Y.seat, s]), B = bs.map((s) => [sd * coamIn(s), coamY(s), s]);
    const D = bs.map((s) => [sd * Math.max(coamIn(s) + 0.004, coamOut(s)), coamY(s) - 0.004, s]), E = bs.map((s) => [sd * Math.min(coamOut(s) + 0.044, Do(s) - EDGE), deckY(s, 0.9) - 0.004, s]);
    // the forward ends die into the sloping face of the trunk
    A.push([sd * seatOut(2), Y.seat, 2.001]); B.push([sd * coamIn(2), 1.21, aftFace(1.21) + 0.01]);
    D.push([sd * coamOut(2.26), 1.206, aftFace(1.206) + 0.01]); E.push([sd * 0.925, 1.0, aftFace(1.0) + 0.01]);
    for (const [i, j] of [[0, 6], [6, A.length]]) K.band(A.slice(i, j), B.slice(i, j), M.gel, { face: [-sd, 0, 0] });
    coamingLocker(K, M, C, sd, [A[5], A[6], B[6], B[5]]);
    K.band(B, D, M.gel, { face: [0, 1, 0], walk: true });
    K.band(D, E, M.gel, { face: [sd, 0, 0] });
    K.quad([[sd * 0.16, Y.seat, 0.15], [sd * 0.72, Y.seat, 0.15], [sd * 0.645, 1.032, 0.15], [sd * 0.16, 1.0, 0.15]], M.gel, { face: [0, 0, -1] });
    K.quad([[sd * 0.63, 0.99, 0.15], [sd * 0.69, 0.99, 0.15], [sd * 0.645, 1.03, 0.15], [sd * 0.635, 1.03, 0.15]], M.gel, { face: [0, 0, 1] });
    K.quad([[sd * 0.2, Y.seat, 0.146], [sd * 0.58, Y.seat, 0.146], [sd * seatOut(0.165), Y.seat, 0.167], [sd * footW(0.165), Y.seat, 0.167]], M.gel, { face: [0, 1, 0] });
    // ground under the sloping faces, so there is no hole in the way from seat to side deck
    for (let i = 0; i < 4; i++) {
      const a = 0.2 + i * 0.5, b = a + 0.5;
      ground(K, [[sd * (seatOut(a) - 0.01), Y.seat, a], [sd * (seatOut(b) - 0.01), Y.seat, b], [sd * (coamIn(b) + 0.01), Y.seat, b], [sd * (coamIn(a) + 0.01), Y.seat, a]]);
      ground(K, [[sd * (coamOut(a) - 0.01), sheer(a), a], [sd * (coamOut(b) - 0.01), sheer(b), b], [sd * (Do(b) - EDGE), sheer(b), b], [sd * (Do(a) - EDGE), sheer(a), a]]);
    }

    cockpitSide(K, M, C, sd);
    deckSide(K, M, C, sd);
  }

  // cockpit sole, ends of the footwell
  K.quad([[-footW(0.165), Y.cockpit, 0.165], [footW(0.165), Y.cockpit, 0.165], [footW(2), Y.cockpit, 2], [-footW(2), Y.cockpit, 2]], M.gel, { face: [0, 1, 0], walk: true });
  K.quad([[-0.22, Y.cockpit, 0.165], [0.22, Y.cockpit, 0.165], [0.22, 0.9, 0.165], [-0.22, 0.9, 0.165]], M.gel, { face: [0, 0, -1] });
  for (const sd of [-1, 1]) K.quad([[sd * 0.16, 0.9, 0.165], [sd * 0.225, 0.84, 0.165], [sd * 0.225, 1.0, 0.165], [sd * 0.16, 1.0, 0.165]], M.gel, { face: [0, 0, -1] });
  K.quad([[-0.16, 0.9, 0], [0.16, 0.9, 0], [0.16, 0.9, 0.165], [-0.16, 0.9, 0.165]], M.gel, { face: [0, 1, 0] });
  K.quad([[-0.31, Y.cockpit, 1.998], [0.31, Y.cockpit, 1.998], [0.31, Y.sill, 1.998], [-0.31, Y.sill, 1.998]], M.gel, { face: [0, 0, 1] });
  K.box(-0.3, 0.3, 1.965, 2.075, Y.sill - 0.025, Y.sill, C.weathered, { walk: true });                         // sill
  ground(K, [[-0.22, Y.sill, 1.95], [0.22, Y.sill, 1.95], [0.22, Y.sill, 2.1], [-0.22, Y.sill, 2.1]]);

  patch(K, 0.2, 1.96, (s) => -footW(s) + 0.035, (s) => footW(s) - 0.035, () => Y.cockpit + 0.003, 0.03, C.skid, { step: 0.5 });   // textured tan sole (105854)
  for (const t of [-0.17, 0.17]) { turned(K, [t, 0.5, 0.166], [[0.026, 0], [0.026, 0.004], [0.018, 0.006]], M.steel, { dir: [0, 0, 1], seg: 12 }); turned(K, [t, 0.5, 0.166], [[0.018, 0.005], [0.0005, 0.005]], M.black, { dir: [0, 0, 1], seg: 12 }); }
  decal(K, C, 'label', [[0.055, 0.8, 0.167], [-0.055, 0.8, 0.167], [-0.055, 0.84, 0.167], [0.055, 0.84, 0.167]], [0, 0, -1]);

  // foredeck
  const fs = uniq([...range(TRUNK_END - 0.02, 7.4, 0.16), 7.5, 7.6]);
  K.grid(fs.map((s) => [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((f) => { const t = f * Math.max(0.006, Do(s) - EDGE); return V(t, deckY(s, t), s); })), M.gel, { face: [0, 1, 0], walk: true });
  foredeckFittings(K, M, C);
  traveller(K, M);
  outboard(K, M, C, 0.42);
  ladder(K, M);
}

/** Locker in the seat back: oval hole with a teak trim ring and a moulded bin behind (106895, 113942). q = [aft low, fwd low, fwd high, aft high]. */
function coamingLocker(K, M, C, sd, q) {
  const at = (u, v) => [0, 1, 2].map((k) => (1 - v) * mix(q[0][k], q[1][k], u) + v * mix(q[3][k], q[2][k], u)), N = 32;
  const a = 0.345, b = 0.17, uc = 0.5, vc = 0.46;                                   // half sizes and centre of the hole, as fractions of the panel
  const hole = (k, g = 0) => { const w = (k / N) * Math.PI * 2, c = Math.cos(w), d = Math.sin(w), f = (x, e) => Math.sign(x) * Math.abs(x) ** e; return [uc + (a + g * 0.33) * f(c, 0.5), vc + (b + g) * f(d, 0.75)]; };
  const rim = (k) => { const [u, v] = hole(k), du = u - uc, dv = v - vc, m = Math.min(du > 0 ? (1 - uc) / du : du < 0 ? -uc / du : 1e9, dv > 0 ? (1 - vc) / dv : dv < 0 ? -vc / dv : 1e9); return [uc + du * m, vc + dv * m]; };
  const ks = Array.from({ length: N + 1 }, (_, k) => k), off = (p, d, dy = 0) => [p[0] + sd * d, p[1] + dy, p[2]];
  const ring = (f, d) => ks.map((k) => off(at(...f(k)), d));
  K.band(ring((k) => hole(k), 0), ring(rim, 0), M.gel, { face: [-sd, 0, 0] });
  for (const c of [[0, 0], [1, 0], [1, 1], [0, 1]]) {                                // square corners that the rays miss
    const [i, j] = ks.slice(0, -1).map((k) => [k, rim(k), rim(k + 1)]).filter(([, p, r]) => (Math.abs(p[0] - c[0]) < 1e-6 && Math.abs(r[1] - c[1]) < 1e-6) || (Math.abs(p[1] - c[1]) < 1e-6 && Math.abs(r[0] - c[0]) < 1e-6)).map(([, p, r]) => [p, r])[0] || [];
    if (i) K.quad([at(...i), at(...c), at(...j), at(...j)], M.gel, { face: [-sd, 0, 0] });
  }
  K.grid([[0.005, 0], [0.004, -0.009], [0.075, -0.009], [0.08, 0]].map(([g, d]) => ring((k) => hole(k, g), d).map((p) => V(...p))), C.weathered, { flip: sd > 0 });
  K.band(ring((k) => hole(k, 0.005), 0), ring((k) => hole(k, 0.005), 0.1), C.liner, { face: [0, 1, 0] });
  const mid = at(uc, vc); K.band(ring((k) => hole(k, 0.01), 0.1), ks.map(() => off(mid, 0.1)), C.liner, { face: [-sd, 0, 0] });
}

/** Seat lockers, cushion, winch and cam cleat on one side of the cockpit. Port has two lids, starboard one (deck drawing, 113942). */
function cockpitSide(K, M, C, sd) {
  const lids = sd < 0 ? [[0.2, 0.74], [0.8, 1.36]] : [[0.2, 0.84]];
  for (const [a, b] of lids) {
    const f = (s, d, y) => [sd * (footW(s) - d), y, s], y0 = 0.782, y1 = Y.seat + 0.006;
    K.quad([f(a, 0.026, y0), f(b, 0.026, y0), f(b, 0.026, y1), f(a, 0.026, y1)], M.gel, { face: [-sd, 0, 0] });
    K.quad([f(a, 0.026, y1), f(b, 0.026, y1), f(b, -0.02, y1), f(a, -0.02, y1)], M.gel, { face: [0, 1, 0] });
    K.quad([f(a, 0.026, y0), f(b, 0.026, y0), f(b, 0, y0), f(a, 0, y0)], M.gel, { face: [0, -1, 0] });
    for (const [s, n] of [[a, 1], [b, -1]]) K.quad([f(s, 0.026, y0), f(s, 0, y0), f(s, 0, y1), f(s, 0.026, y1)], M.gel, { face: [0, 0, n] });
    for (const s of [a - 0.004, b + 0.001]) K.box(sd * (footW(s) + 0.02), sd * (seatOut(s) - 0.005), s, s + 0.003, Y.seat, Y.seat + 0.002, M.black);
    const h = (a + b) / 2, t = footW(h) - 0.028;
    K.box(sd * t, sd * (t + 0.004), h - 0.014, h + 0.014, 0.73, 0.825, M.steel); sweep(K, [[sd * (t - 0.004), 0.76, h], [sd * (t - 0.016), 0.765, h], [sd * (t - 0.016), 0.745, h]], 0.003, M.steel, { seg: 5 });
    if (sd < 0 && a > 0.5) { swatch(C, bar(K, sd * (t - 0.027), sd * (t - 0.008), h - 0.02, h + 0.02, 0.695, 0.735, C.sheet, 0.005), 'c4'); sweep(K, [[sd * (t - 0.017), 0.733, h - 0.012], [sd * (t - 0.017), 0.765, h - 0.012], [sd * (t - 0.017), 0.765, h + 0.012], [sd * (t - 0.017), 0.733, h + 0.012]], 0.0028, M.steel, { seg: 5, R: 0.012 }); }
  }
  if (sd < 0) {                                                                       // socket of the bilge pump in the footwell side (105854, 106895)
    const s0 = 1.5, s1 = 1.6, f = (s, y) => [sd * (footW(s) - 0.006), y, s]; decal(K, C, 'pump', [f(s0, 0.6), f(s1, 0.6), f(s1, 0.725), f(s0, 0.725)], [1, 0, 0]);
    for (const [p, q] of [[f(s0, 0.6), f(s1, 0.6)], [f(s0, 0.725), f(s1, 0.725)]]) K.quad([p, q, [q[0] - 0.008, q[1], q[2]], [p[0] - 0.008, p[1], p[2]]], M.alu, { face: [0, p[1] > 0.7 ? 1 : -1, 0] });
  }
  // cockpit cushion in the same blue as the sail cover, with piping (106895)
  const cs = [0.22, 0.7, 1.2, 1.6, 1.9], poly = [...cs.map((s) => [sd * (footW(s) + 0.012), s]), ...cs.slice().reverse().map((s) => [sd * (seatOut(s) - 0.012), s])];
  cushion(K, poly, Y.seat + 0.007, Y.seat + 0.055, C.cover, 0.014);
  for (const y of [0.018, 0.044]) piping(K, inset(poly, 0.003).map(([t, s]) => [t, Y.seat + y, s]), C.navy, 0.004);
  K.box(sd * (footW(1.06) + 0.018), sd * (seatOut(1.06) - 0.018), 1.058, 1.062, Y.seat + 0.054, Y.seat + 0.0565, C.navy);

  // sheet winch on its moulded pad, and the cam cleat behind it (113942, 113948)
  const s = 1.44, t = sd * (coamOut(s) - 0.066), y = coamY(s) - 0.004;
  winch(K, M, [t, y, s], 1);
  const c = [sd * (coamOut(1.2) - 0.08), coamY(1.2) - 0.004, 1.2];
  K.box(c[0] - 0.017, c[0] + 0.017, c[2] - 0.035, c[2] + 0.035, c[1], c[1] + 0.01, M.black);
  for (const d of [-1, 1]) turned(K, [c[0] + d * 0.013, c[1] + 0.008, c[2] - 0.006], [[0.013, 0], [0.011, 0.01], [0.013, 0.02], [0.006, 0.022]], M.black, { seg: 8 });
  sweep(K, [[c[0] - 0.02, c[1], c[2] + 0.03], [c[0] - 0.02, c[1] + 0.028, c[2] + 0.028], [c[0] + 0.02, c[1] + 0.028, c[2] + 0.028], [c[0] + 0.02, c[1], c[2] + 0.03]], 0.0028, M.steel, { seg: 5, R: 0.01 });
}

/** Two-speed winch: base, waisted drum, top with handle socket. k = size. */
export function winch(K, M, p, k, dir = [0, 1, 0]) {
  turned(K, p, [[0.058, 0], [0.058, 0.006], [0.046, 0.014], [0.037, 0.022], [0.0325, 0.036], [0.033, 0.06], [0.039, 0.074], [0.043, 0.078], [0.043, 0.088], [0.036, 0.094], [0.018, 0.095], [0.012, 0.09], [0.0005, 0.09]].map(([r, h]) => [r * k, h * k]), M.steel, { seg: 16, dir });
  turned(K, p, [[0.0585 * k, 0.0005], [0.0585 * k, 0.003]], M.black, { seg: 16, dir });
}

/** Non-skid panels, cleats, stern details and deck plates along one side. */
function deckSide(K, M, C, sd) {
  const flip = (L, R) => (sd > 0 ? [L, R] : [(s) => -R(s), (s) => -L(s)]), lift = (s, t) => deckY(s, Math.abs(t)) + 0.003;
  const panel = (s0, s1, L, R, y, o) => patch(K, s0, s1, ...flip(L, R), y, 0.045, C.skid, o);
  // tan panels with white margins and a white strip down the middle (106895, 92013, 105854)
  panel(2.28, 5.78, (s) => trunkFoot(s) + 0.035, (s) => Do(s) - EDGE - 0.03, lift);
  panel(5.84, 6.43, (s) => Math.max(0.065, trunkFoot(Math.min(s, TRUNK_END)) + 0.035 - Math.max(0, s - TRUNK_END) * 3), (s) => Do(s) - EDGE - 0.03, lift, { step: 0.06, cols: [0, 0.25, 0.5, 0.75, 1] });
  panel(4.17, 5.3, () => 0.065, (s) => trunkEdge(s) - 0.095, (s, t) => topY(s, t) + 0.003, { cols: [0, 0.25, 0.5, 0.75, 1], step: 0.12 });
  // mooring cleats: across the aft corners, and on the toe rail forward (deck drawing, 106895)
  cleat(K, M, [sd * 0.575, 1.001, 0.085], [1, -0.12], 0.15);
  const b = 6.98, e = 0.02; cleat(K, M, [sd * (Do(b) - 0.034), sheer(b) + 0.027, b], [sd * (Do(b + e) - Do(b - e)), 2 * e], 0.16);
  // genoa sheet block on its car
  const s = 2.78, t = sd * (Do(s) - 0.034), y = sheer(s) + 0.034;
  K.as(sd < 0 ? 'car_p' : 'car_s', () => {
    bar(K, t - 0.02, t + 0.02, s - 0.045, s + 0.045, y, y + 0.016, M.alu, 0.005); K.rod([t, y + 0.016, s - 0.03], [t, y + 0.03, s - 0.03], 0.005, M.steel, { seg: 6 });
    block(K, M, [t, y + 0.055, s + 0.005], 0.026);
  });
  // deck plates: water to starboard, waste to port (deck drawing; 113948 shows the starboard one)
  turned(K, [sd * 1.0, deckY(4.6, 1.0) + 0.003, 4.6], [[0.036, 0], [0.034, 0.005], [0.024, 0.006], [0.023, 0.004], [0.0005, 0.004]], M.steel, { seg: 16 });
  K.box(sd * 1.0 - 0.012, sd * 1.0 + 0.012, 4.598, 4.602, deckY(4.6, 1.0) + 0.006, deckY(4.6, 1.0) + 0.0085, M.black);
}

/** Small block seen side on: two black cheeks, a sheave and a steel strap. */
export function block(K, M, [t, y, s], r, face = [1, 0, 0]) {
  const n = Math.hypot(...face), d = face.map((v) => v / n), at = (h) => [t + d[0] * h, y + d[1] * h, s + d[2] * h];
  for (const k of [-1, 1]) turned(K, at(k * r * 0.22), [[r, 0], [r * 0.95, r * 0.12], [r * 0.5, r * 0.2], [0.0005, r * 0.2]], M.black, { dir: d.map((v) => v * k), seg: 12 });
  turned(K, at(-r * 0.22), [[r * 0.78, 0], [r * 0.6, r * 0.22], [r * 0.78, r * 0.44]], M.alu, { dir: d, seg: 12 });
  turned(K, at(-r * 0.44), [[r * 0.2, 0], [r * 0.2, r * 0.88]], M.steel, { dir: d, seg: 6 });
}

/** Anchor well lid, its hinges and hasp, deck lights and stemhead. */
function foredeckFittings(K, M, C) {
  // white lid nearly the full width of the foredeck, hinged to port, hasp to starboard (106895, 92013, deck drawing)
  const w = pl([[6.5, 0.375], [7.2, 0.12]]), y = (h) => (s, t) => deckY(s, t) + h, c5 = { cols: [0, 0.25, 0.5, 0.75, 1], step: 0.1 };
  patch(K, 6.492, 7.208, (s) => -w(s) - 0.007, (s) => w(s) + 0.007, y(0.002), 0.06, M.black, c5);
  patch(K, 6.5, 7.2, (s) => -w(s), w, y(0.007), 0.055, M.gel, c5);
  for (const s of [6.62, 7.06]) { const t = -w(s) + 0.004, h = deckY(s, t) + 0.007; K.box(t - 0.028, t + 0.028, s - 0.02, s + 0.02, h, h + 0.004, M.steel); K.rod([t - 0.006, h + 0.006, s - 0.022], [t - 0.001, h + 0.006, s + 0.022], 0.005, M.steel); }
  { const s = 6.64, t = w(s) - 0.004, h = deckY(s, t) + 0.007; K.box(t - 0.035, t + 0.03, s - 0.013, s + 0.013, h, h + 0.005, M.steel); K.box(t - 0.004, t + 0.018, s - 0.005, s + 0.005, h + 0.005, h + 0.02, M.steel); }
  // side lights on the foredeck (the green one shows in 106895; the drawing puts one each side)
  for (const sd of [-1, 1]) {
    const s = 7.12, t = sd * 0.215, h = deckY(s, t);
    turned(K, [t, h, s], [[0.027, 0], [0.027, 0.006], [0.021, 0.012], [0.021, 0.014]], M.steel, { seg: 12 });
    swatch(C, turned(K, [t, h + 0.014, s], [[0.02, 0], [0.019, 0.014], [0.012, 0.024], [0.0005, 0.027]], C.sheet, { seg: 12 }), sd > 0 ? 'c1' : 'c0');
  }
  // stemhead fitting: plate wrapped over the stem, two cheeks, the furler's toggle
  K.box(-0.042, 0.042, 7.4, 7.645, 1.2, 1.209, M.steel); K.box(-0.028, 0.028, 7.63, 7.645, 1.09, 1.206, M.steel);
  for (const t of [-0.026, 0.026]) plate(K, [[7.46, 1.205], [7.6, 1.205], [7.565, 1.272], [7.55, 1.28], [7.51, 1.28], [7.495, 1.272]], t - 0.003, t + 0.003, M.steel);
  K.rod([-0.034, 1.258, 7.53], [0.034, 1.258, 7.53], 0.007, M.steel);
  studs(K, [[-0.028, 7.43], [0.028, 7.43], [-0.028, 7.62], [0.028, 7.62]].map(([t, s]) => [t, 1.209, s]), [0, 1, 0], 0.007, 0.004, M.steel);
}

/** Bent stainless bar across the tiller cut-out, with the mainsheet block riding on it (94826, 113942). */
function traveller(K, M) {
  K.stock(() => {
    sweep(K, [[-0.27, 1.02, 0.075], [-0.27, 1.085, 0.07], [0.27, 1.085, 0.07], [0.27, 1.02, 0.075]], 0.009, M.steel, { R: 0.05, seg: 8 });
    for (const t of [-0.27, 0.27]) turned(K, [t, 1.002, 0.075], [[0.026, 0], [0.026, 0.005], [0.012, 0.01], [0.011, 0.03]], M.steel, { seg: 12 });
  });
  K.as('car_main', () => K.stock(() => sweep(K, Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return [0, 1.096 + 0.021 * Math.cos(a), 0.07 + 0.021 * Math.sin(a)]; }), 0.004, M.steel, { seg: 5 })));
  K.as('car_main', () => K.stock(() => { block(K, M, [0, 1.146, 0.07], 0.03); K.box(-0.02, 0.02, 0.085, 0.125, 1.13, 1.142, M.black); }));
}

/** Boarding ladder folded up on the port side of the transom (94826, 91064, 113942). */
function ladder(K, M) {
  const a = -0.63, b = -0.36, top = 1.69, r = 0.0127;
  sweep(K, [[a, 0.6, -0.085], [a, 1.0, -0.1], [a, top, -0.19], [b, top, -0.19], [b, 1.0, -0.1], [b, 0.6, -0.085]], r, M.steel, { R: 0.07, seg: 8 });
  for (const [y, s] of [[0.62, -0.086], [0.92, -0.097], [1.2, -0.126], [1.47, -0.161]]) K.rod([a, y, s], [b, y, s], r, M.steel);
  for (const t of [a, b]) { K.rod([t, 0.66, -0.087], [t, 0.66, 0], 0.011, M.steel); turned(K, [t, 0.66, 0], [[0.04, 0], [0.04, 0.005], [0.014, 0.01]], M.steel, { dir: [0, 0, -1], seg: 14 }); turned(K, [t, 0.88, -0.094], [[0.014, 0], [0.016, 0.02], [0.016, 0.045], [0.006, 0.05]], M.ceramic, { dir: [0, 0, 1], seg: 8 }); }
}

/** Horned cleat at p, lying along dir = [dt, ds]. */
function cleat(K, M, [t, y, s], dir, len) {
  const l = Math.hypot(...dir), [u, v] = dir.map((d) => d / l), at = (k, h) => [t + u * k * len, y + h, s + v * k * len];
  for (const k of [-0.16, 0.16]) turned(K, at(k, 0), [[0.017, 0], [0.016, 0.005], [0.009, 0.012], [0.009, 0.034]], M.alu, { seg: 8 });
  K.rod(at(-0.22, 0.003), at(0.22, 0.003), 0.012, M.alu, { seg: 6 });
  sweep(K, [at(-0.5, 0.045), at(-0.3, 0.04), at(0, 0.037), at(0.3, 0.04), at(0.5, 0.045)], (f) => 0.0065 + 0.0055 * Math.sin(f * Math.PI), M.alu, { seg: 8, caps: true });
}

/** A typical 8-10 hp long-shaft outboard on a spring bracket. Not part of the boat as built: shape from 93667, size estimated. */
function outboard(K, M, C, t) {
  // bracket: transom plate, parallel arms, springs and a wooden pad (94826, 93667)
  K.box(t - 0.12, t + 0.12, -0.01, 0.002, 0.34, 0.66, M.alu); studs(K, [[-0.1, 0.37], [0.1, 0.37], [-0.1, 0.63], [0.1, 0.63]].map(([d, y]) => [t + d, y, -0.01]), [0, 0, -1], 0.009, 0.006, M.steel);
  for (const dt of [-0.095, 0.095]) {
    for (const dy of [0.39, 0.54]) K.box(t + dt - 0.004, t + dt + 0.004, -0.035, -0.005, dy - 0.02, dy + 0.02, M.steel);
    for (const dy of [0.39, 0.54]) sweep(K, [[t + dt, dy, -0.02], [t + dt, dy + 0.075, -0.2]], 0.011, M.steel, { seg: 6 });
    sweep(K, [[t + dt * 0.8, 0.4, -0.03], [t + dt * 0.8, 0.6, -0.19]], 0.016, M.black, { seg: 8 });
  }
  bar(K, t - 0.13, t + 0.13, -0.245, -0.205, 0.42, 0.7, C.weathered, 0.006);
  // clamp and swivel
  for (const d of [-0.08, 0.08]) { K.box(t + d - 0.012, t + d + 0.012, -0.3, -0.19, 0.55, 0.735, M.black); K.rod([t + d, 0.62, -0.2], [t + d, 0.62, -0.15], 0.008, M.steel); K.rod([t + d - 0.03, 0.62, -0.148], [t + d + 0.03, 0.62, -0.148], 0.006, M.steel); }
  K.box(t - 0.07, t + 0.07, -0.33, -0.24, 0.6, 0.735, M.black);
  // cowl: faceted hood with a silver band and the pull cord
  body(K, t, [[0.735, 0.1, -0.5, -0.2, 3], [0.75, 0.135, -0.56, -0.17, 3.4], [0.79, 0.142, -0.575, -0.16, 3.6], [0.8, 0.142, -0.577, -0.158, 3.6]], M.black, 24);
  body(K, t, [[0.8, 0.1425, -0.578, -0.157, 3.6], [0.815, 0.1425, -0.578, -0.157, 3.6]], M.alu, 24);
  body(K, t, [[0.815, 0.14, -0.575, -0.158, 3.6], [0.9, 0.142, -0.585, -0.165, 3.6], [1.0, 0.136, -0.582, -0.18, 3.2], [1.07, 0.116, -0.56, -0.21, 2.8], [1.105, 0.075, -0.5, -0.27, 2.4]], M.black, 24);
  turned(K, [t, 0.9, -0.162], [[0.02, 0], [0.014, 0.012], [0.008, 0.02]], M.alu, { dir: [0, 0, 1], seg: 8 }); K.rod([t - 0.04, 0.9, -0.14], [t + 0.04, 0.9, -0.14], 0.009, M.black);
  for (const sd of [-1, 1]) swatch(C, K.quad([[t + sd * 0.1445, 0.86, -0.5], [t + sd * 0.1445, 0.86, -0.25], [t + sd * 0.1445, 0.872, -0.25], [t + sd * 0.1445, 0.872, -0.5]], C.sheet, { face: [sd, 0, 0] }), 'c8');
  // leg, plates, gearcase, skeg and propeller
  body(K, t, [[-0.22, 0.034, -0.47, -0.29, 2.4], [0.1, 0.038, -0.46, -0.28, 2.6], [0.45, 0.05, -0.46, -0.25, 3], [0.66, 0.075, -0.48, -0.23, 3], [0.74, 0.1, -0.5, -0.2, 3]], M.black, 16);
  body(K, t, [[-0.236, 0.07, -0.585, -0.27, 2.4], [-0.226, 0.078, -0.6, -0.265, 2.4]], M.black, 16); body(K, t, [[-0.13, 0.05, -0.49, -0.275, 2.4], [-0.124, 0.054, -0.5, -0.27, 2.4]], M.black, 16);
  body(K, t, [[-0.4, 0.024, -0.47, -0.3, 2.4], [-0.22, 0.034, -0.47, -0.29, 2.4]], M.black, 14);
  turned(K, [t, -0.4, -0.5], [[0.028, 0], [0.04, 0.05], [0.042, 0.12], [0.036, 0.2], [0.018, 0.25], [0.0005, 0.265]], M.black, { dir: [0, 0, 1], seg: 12 });
  plate(K, [[-0.45, -0.42], [-0.31, -0.42], [-0.35, -0.59], [-0.42, -0.6]], t - 0.007, t + 0.007, M.black);
  turned(K, [t, -0.4, -0.5], [[0.026, 0], [0.024, 0.045], [0.0005, 0.06]], M.black, { dir: [0, 0, -1], seg: 10 });
  for (let k = 0; k < 3; k++) {
    const a = k * 2.0944 + 0.3, P = [0.02, 0.06, 0.095, 0.115].map((r, i) => [-1, -0.5, 0, 0.5, 1].map((f) => { const w = [0.035, 0.6 * 0.09, 0.055, 0.02][i] * f, q = a + w / r * 0.8; return V(t + r * Math.sin(q), -0.4 + r * Math.cos(q), -0.52 + w * 0.55); }));
    K.grid(P, M.alu); K.grid(P, M.alu, { flip: true });
  }
  // tiller handle and fuel line
  sweep(K, [[t - 0.02, 0.79, -0.2], [t - 0.035, 0.86, -0.1], [t - 0.05, 0.9, 0.02]], 0.02, M.black, { seg: 8 }); sweep(K, [[t - 0.05, 0.9, 0.02], [t - 0.06, 0.918, 0.14]], 0.0165, M.black, { seg: 10, caps: true });
  sweep(K, [[t + 0.06, 0.77, -0.17], [t + 0.085, 0.72, -0.08], [t + 0.1, 0.8, -0.04], [t + 0.12, 0.99, -0.036], [t + 0.12, 1.045, 0.02], [t + 0.1, 1.01, 0.1]], 0.006, M.black, { seg: 6, R: 0.05 });
}
