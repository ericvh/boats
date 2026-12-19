// Aft cockpit: grill counter on the aft beam, davits, settees, table, consoles, steps, and the tiller seats.
// From the photographs of the example boat (NOTES.md), over the plan on the general-arrangement drawing.

import { lerp } from '../../kit.js';
import { sidePlate, range, roundPoly, fence, scatter, shell, softSlab, trace, frame, plate, stick, pane, decal, strut, tube, turned, flowers, rect } from './util.js';
import { Y, Do, sheer, ceilY, roofU } from './lines.js';
import { bulwark, inBulwark } from './hull.js';
import { winch, handle, rope, padeye, cleat, screws } from './gear.js';

const y = Y.sole, seat = Y.seat, CT = 1.79;       // CT: top of the grill counter

export function cockpit(K, M) {
  const ub = (s) => bulwark(s) + 0.005;
  // sole, carried out to the bulwarks over the engine rooms
  K.prism([[-ub(1.95), 1.74], [-ub(2.5), 2.5], [-ub(3.2), 3.22], [-1.85, 3.22], [-1.85, 5.0], [1.85, 5.0], [1.85, 3.22], [ub(3.2), 3.22], [ub(2.5), 2.5], [ub(1.95), 1.74],
    [2.75, 1.845], [inBulwark - 0.02, 1.74], [inBulwark - 0.02, 2.09], [2.0, 2.42], [-2.0, 2.42], [-inBulwark + 0.02, 2.09], [-inBulwark + 0.02, 1.74], [-2.75, 1.845]], y - 0.05, y, M.teak, { walk: true });
  K.box(-0.98, -0.09, 4.62, 4.86, y, y + 0.006, M.black);              // drain grate at the door
  for (let k = 0; k < 14; k++) K.box(-0.96 + k * 0.063, -0.93 + k * 0.063, 4.63, 4.85, y + 0.006, y + 0.012, M.teak);
  const floorLine = (q) => trace(K, q.map(([t, s]) => [t, y, s]), 0.009, M.ink.dark, [0, 1, 0], { closed: true });
  for (const sd of [-1, 1]) {                       // engine-room hatches in the sole, with flush ring pulls
    floorLine(rect(sd * 2.3, sd * 2.95, 2.28, 2.98));
    for (const t of [2.42, 2.83]) decal(K, M.pic.ring, rect(sd * t - 0.03, sd * t + 0.03, 2.9, 2.96).map(([a, s]) => [a, y + 0.003, s]));
  }

  aftBeam(K, M); settees(K, M); table(K, M);
  for (const sd of [-1, 1]) { quarter(K, M, sd); davit(K, M, sd); tillerChair(K, M, sd); }
}

/** White counter let into the aft beam: grill under a curved steel hood to port, flush lid over the sink to starboard. */
function aftBeam(K, M) {
  for (const sd of [-1, 1]) K.side(sd).prism(roundPoly([[1.27, 2.085], [inBulwark - 0.02, 2.085], [inBulwark - 0.02, 2.3], [2.0, 2.42], [1.27, 2.42]], [0, 0, 0.1, 0.06, 0]), y, Y.beam, M.gel);
  K.box(-1.27, 1.27, 2.085, 2.2, y, Y.beam, M.gel);
  softSlab(K, roundPoly([[-1.25, 2.105], [1.27, 2.105], [1.27, 2.74], [-1.25, 2.74]], [0.04, 0.04, 0.26, 0.22], 6), y + 0.05, CT, M.gel, 0.035);
  fence(K, roundPoly([[-1.22, 2.2], [-1.22, 2.7], [1.24, 2.7], [1.24, 2.2]], [0, 0.22, 0.24, 0], 5), y, y + 0.055, M.black2);            // shadow gap at the foot
  const top = [0, 1, 0], out = (q, w = 0.005) => trace(K, q.map(([t, s]) => [t, CT, s]), w, M.ink.seam, top, { closed: true });
  out(roundPoly(rect(-0.4, 1.02, 2.2, 2.66), 0.03)); trace(K, [[0.34, CT, 2.2], [0.34, CT, 2.66]], 0.004, M.ink.seam, top);
  for (const t of [0.08, 0.62]) { K.rbox(t - 0.035, t + 0.035, 2.185, 2.215, CT, CT + 0.008, M.steel, 0.003); screws(K, M, [[t - 0.02, CT + 0.008, 2.2], [t + 0.02, CT + 0.008, 2.2]], top, 0.005); }
  // grill hood: a low barrel in brushed steel on a dark frame
  const h0 = -1.08, h1 = -0.47; K.rbox(h0 - 0.03, h1 + 0.03, 2.17, 2.69, CT - 0.005, CT + 0.012, M.black, 0.006);
  const arc = range(0, 1, 0.125).map((f) => [lerp(2.2, 2.66, f), CT + 0.012 + 0.1 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + f * 0.94)), 0.75)]);
  shell(K, [h0, h1].map((t) => arc.map(([s, h]) => [t, h, s])), top, () => M.inox);
  for (const t of [h0, h1]) shell(K, [arc.map(([s, h]) => [t, h, s]), arc.map(([s]) => [t, CT + 0.011, s])], [Math.sign(t - (h0 + h1) / 2), 0, 0], () => M.inox);
  handle(K, M, [h0 + 0.12, CT + 0.06, 2.655], [h1 - 0.12, CT + 0.06, 2.655], [0, 0.02, 0.05], 0.009);
  // two cup holders and a switch panel near the port end
  for (const s of [2.3, 2.43]) { turned(K, [-1.175, CT + 0.001, s], top, [[0.046, 0], [0.046, 0.004], [0.036, 0.004]], M.steel, 14); turned(K, [-1.175, CT + 0.0015, s], top, [[0.037, 0], [0, 0.0005]], M.ink.dark, 12); }
  // lockers below, facing the cockpit
  const F = frame([0, 0, 2.74], [0, 0, 1]);
  for (const [a, b] of [[-0.95, -0.36], [-0.32, 0.3], [0.34, 0.94]]) {
    const q = roundPoly(rect(a, b, y + 0.13, CT - 0.1), 0.03);
    trace(K, q.map(([t, h]) => [t, h, 2.74]), 0.006, M.ink.seam, F.dir, { closed: true });
    turned(K, [b - 0.07, CT - 0.16, 2.74], F.dir, [[0.022, 0], [0.022, 0.004], [0.015, 0.006], [0.013, 0.002], [0, 0.002]], M.steel, 12);
  }
  stick(K, M.pic.usb, frame([1.04, CT - 0.2, 2.7], [0.5, 0, 1]), -0.035, 0.035, -0.035, 0.035, 0.004);
}

/** Carbon arm standing out over the water, with a padded rest for the dinghy at its end. */
function davit(K, M, sd) {
  const a = [sd * 1.3, Y.beam + 0.02, 2.2], b = [sd * 1.04, Y.beam + 0.1, 0.36];
  K.rbox(sd * 1.22, sd * 1.4, 2.0, 2.26, Y.beam - 0.02, Y.beam + 0.075, M.black, 0.02);
  K.box(sd * 1.25, sd * 1.37, 2.0, 2.081, 1.3, Y.beam, M.black);                    // knee down the face of the beam
  strut(K, a, b, [0.058, 0.088], [0.04, 0.052], M.carbon, { p: 5 });
  K.rbox(sd * 1.04 - 0.2, sd * 1.04 + 0.2, 0.3, 0.46, Y.beam + 0.145, Y.beam + 0.175, M.gel, 0.012);
  K.rod([sd * 1.04, Y.beam + 0.1, 0.38], [sd * 1.04, Y.beam + 0.15, 0.38], 0.03, M.black, { seg: 8 });
  K.rod([sd * 1.045, Y.beam + 0.06, 0.4], [sd * 1.045, Y.beam - 0.1, 0.4], 0.004, M.ink.rubber, { seg: 5 }); K.rod([sd * 1.045, Y.beam - 0.1, 0.4], [sd * 1.045, Y.beam - 0.27, 0.4], 0.036, M.gel, { seg: 8, r2: 0.028 });
  turned(K, [sd * 1.12 - 0.02, Y.beam + 0.075, 1.0], [1, 0, 0], [[0, 0], [0.03, 0], [0.03, 0.04], [0, 0.04]], M.black, 10);
}

/** Seat cushion from a plan outline, with a piped edge. */
function cushion(K, M, poly, y0 = y + 0.31, y1 = seat) {
  softSlab(K, poly, y0, y1, M.hideOut, 0.036);
  rope(K, [...poly, poly[0]].map(([t, s]) => [t, y1 - 0.037, s]), M.cloth.stitch, 0.0032, { n: poly.length * 2, seg: 4 });
}

function settees(K, M) {
  const hide = M.hideOut;
  // (the seat fronts are open shells: the shelves beside the aft berths run underneath)
  const front = (pts, r) => { const q = roundPoly(pts, r); fence(K, q, y + 0.035, y + 0.315, M.gel2); fence(K, q.map(([t, s]) => [t + (t < -0.5 ? -0.02 : 0.02), s + 0.012]), y, y + 0.04, M.black2); };
  const back = (a, b, s0, s1) => K.rbox(a, b, s0, s1, seat - 0.03, seat + 0.49, hide, 0.045);
  for (const sd of [-1, 1]) K.box(sd * 1.7, sd * 1.852, 3.21, 4.95, y + 0.313, seat - 0.02, M.gel);       // fills in under the back cushions
  // port settee
  front([[-1.85, 3.22], [-1.0, 3.22], [-1.0, 4.97]], [0, 0.35, 0]);
  cushion(K, M, roundPoly([[-1.73, 3.185], [-0.965, 3.185], [-0.965, 3.985], [-1.73, 3.985]], [0.05, 0.36, 0.03, 0.03], 5));
  cushion(K, M, roundPoly([[-1.73, 3.995], [-0.965, 3.995], [-0.965, 4.82], [-1.73, 4.82]], 0.03, 2));
  back(-1.845, -1.7, 3.2, 4.0); back(-1.845, -1.7, 4.01, 4.92); back(-1.69, -0.98, 4.79, 4.94);
  scatter(K, M.weave, -1.53, seat, 4.6, 130, 0.45); scatter(K, M.loops, -1.5, seat, 4.2, 95, 0.4, 0.4, 0.28);
  // starboard L-shaped settee
  front([[1.85, 3.22], [1.1, 3.22], [1.1, 4.28], [-0.05, 4.28], [-0.05, 4.97]], [0, 0.3, 0.02, 0.04, 0]);
  cushion(K, M, roundPoly([[1.065, 3.185], [1.73, 3.185], [1.73, 4.235], [1.065, 4.235]], [0.32, 0.04, 0.02, 0.02], 5));
  cushion(K, M, roundPoly([[-0.07, 4.245], [0.82, 4.245], [0.82, 4.82], [-0.07, 4.82]], 0.03, 2)); cushion(K, M, roundPoly([[0.83, 4.245], [1.73, 4.245], [1.73, 4.82], [0.83, 4.82]], 0.03, 2));
  back(1.7, 1.845, 3.2, 4.0); back(1.7, 1.845, 4.01, 4.92); back(-0.06, 0.82, 4.79, 4.94); back(0.83, 1.69, 4.79, 4.94);
  scatter(K, M.weave, 1.38, seat, 4.6, 215, 0.45); scatter(K, M.loops, 1.5, seat, 4.12, 265, 0.42, 0.4, 0.3);
  // air grilles, a socket and drawer lines in the white fronts
  const A = frame([0, y, 4.28], [0, 0, -1]), P = frame([-1.0, y, 0], [1, 0, 0]);
  stick(K, M.pic.grille, A, 0.02, 0.22, 0.07, 0.17, 0.004); stick(K, M.pic.socket, A, 0.29, 0.4, 0.08, 0.135, 0.004);
  stick(K, M.pic.grille, P, 4.68, 4.88, 0.08, 0.18, 0.004); stick(K, M.pic.grille, P, 4.4, 4.6, 0.08, 0.18, 0.004);
  trace(K, rect(0.46, 1.0, y + 0.06, y + 0.28).map(([t, h]) => [t, h, 4.28]), 0.005, M.ink.seam, [0, 0, -1], { closed: true });
  trace(K, rect(3.62, 4.3, y + 0.06, y + 0.28).map(([s, h]) => [-1.0, h, s]), 0.005, M.ink.seam, [1, 0, 0], { closed: true });
}

/** Varnished folding table on two black pedestals. */
function table(K, M) {
  softSlab(K, roundPoly([[-0.07, 3.5], [1.07, 3.5], [1.07, 4.22], [-0.07, 4.22]], 0.07), y + 0.685, y + 0.725, M.table, 0.01);
  K.prism(roundPoly([[-0.05, 3.52], [1.05, 3.52], [1.05, 4.2], [-0.05, 4.2]], 0.07), y + 0.675, y + 0.687, M.table);
  trace(K, [[-0.068, y + 0.725, 3.86], [1.068, y + 0.725, 3.86]], 0.004, M.ink.dark, [0, 1, 0]);
  for (const t of [0.2, 0.8]) turned(K, [t, y, 3.86], [0, 1, 0], [[0.155, 0], [0.155, 0.012], [0.13, 0.026], [0.06, 0.04], [0.05, 0.06], [0.05, 0.22], [0.075, 0.23], [0.075, 0.27], [0.05, 0.28], [0.05, 0.42], [0.075, 0.43], [0.075, 0.47], [0.046, 0.48], [0.046, 0.64], [0.1, 0.655], [0.1, 0.68]], M.black, 16);
  flowers(K, M, 0.42, y + 0.725, 3.9, 1.05);
}

/** One side of the cockpit: console over the aft berth, window, steps to the side deck, winch, roof post, quarter glass. */
function quarter(K, M, sd) {
  const H = K.side(sd), ue = bulwark(3.2) + 0.02, yt = sheer(3.2);
  K.band([[sd * 1.85, y, 3.2], [sd * 1.85, y, 4.97]], [[sd * 1.85, sheer(3.2), 3.2], [sd * 1.85, sheer(4.97), 4.97]], M.gel, { face: [-sd, 0, 0] });
  H.sheet(3.2, [[1.85, y], [ue, y], [ue, yt], [1.85, yt]], M.gel2, { holes: [roundPoly([[2.32, 1.03], [3.16, 1.03], [3.16, 1.62], [2.32, 1.62]], 0.06)] });
  const pane0 = roundPoly([[2.28, 0.99], [3.2, 0.99], [3.2, 1.66], [2.28, 1.66]], 0.08);
  K.window(() => H.sheet(3.185, pane0, M.glass));
  tube(K, pane0.map(([u, h]) => [sd * u, h, 3.186]), 0.013, M.black, { closed: true, n: 32, seg: 5 });
  turned(K, [sd * 2.08, 1.62, 3.2], [0, 0, -1], [[0.03, 0], [0.03, 0.004], [0.022, 0.006], [0, 0.006]], M.steel, 14);
  // softened edge along the top of the console
  K.rod([sd * 1.852, yt - 0.004, 3.19], [sd * 1.852, sheer(4.9) - 0.004, 4.94], 0.014, M.gel, { seg: 8 }); K.rod([sd * 1.85, yt - 0.004, 3.2], [sd * ue, yt - 0.004, 3.2], 0.014, M.gel, { seg: 8 });
  // three cantilevered treads up to the side deck: teak in a black frame
  [[2.25, 2.62, 1.175], [2.62, 2.89, 1.395], [2.89, 3.16, 1.615]].forEach(([a, b, yT], i) => {
    const u0 = 2.63 + 0.02 * (2 - i);
    H.prism(roundPoly([[u0, a], [bulwark(a) + 0.01, a], [bulwark(b) + 0.01, b], [u0, b]], [0.04, 0, 0, 0.04]), yT - 0.04, yT - 0.005, M.black);
    H.prism(roundPoly([[u0 + 0.02, a + 0.018], [bulwark(a) + 0.005, a + 0.018], [bulwark(b) + 0.005, b - 0.012], [u0 + 0.02, b - 0.012]], [0.03, 0, 0, 0.03]), yT - 0.01, yT, M.teak, { walk: true });
  });
  winch(K, M, [sd * 2.08, sheer(3.55), 3.55], 0.14, 0.31);
  // the sheet led aft to it, and a clutch
  K.rbox(sd * 2.04, sd * 2.12, 4.3, 4.46, sheer(4.4), sheer(4.4) + 0.07, M.black, 0.015); K.rbox(sd * 2.055, sd * 2.105, 4.32, 4.42, sheer(4.4) + 0.06, sheer(4.4) + 0.1, M.ink.rubber, 0.01);
  rope(K, [[sd * 2.08, sheer(4.4) + 0.035, 4.3], [sd * 2.1, sheer(4) + 0.1, 3.95], [sd * 2.17, sheer(3.6) + 0.19, 3.62], [sd * 2.13, sheer(3.5) + 0.19, 3.48], [sd * 2.03, sheer(3.5) + 0.2, 3.49], [sd * 1.995, sheer(3.5) + 0.2, 3.58], [sd * 2.06, sheer(3.5) + 0.21, 3.636]], M.cloth.grey, 0.007, { n: 18 });
  rope(K, [[sd * 2.08, sheer(4.4) + 0.035, 4.46], [sd * 2.14, sheer(4.7) + 0.02, 4.75], [sd * 2.3, sheer(4.9) + 0.012, 4.9]], M.cloth.grey, 0.007, { n: 6 });

  // raked black post carrying the aft corner of the hardtop
  strut(K, [sd * 1.98, Y.beam - 0.02, 2.25], [sd * 1.72, ceilY(1.7, 1.95) + 0.02, 1.98], [0.072, 0.045], [0.085, 0.05], M.black, { p: 3.4, up: [0, 0, 1] });
  plate(K, frame([sd * 1.98, Y.beam, 2.25], [0, 1, 0], [0, 0, 1]), -0.12, 0.12, -0.08, 0.08, 0, 0.012, M.black);
  // curved quarter glass between the hardtop and the side deck
  const f = range(0, 1, 0.125), curve = f.map((k) => { const s = lerp(4.9, 2.95, k), g = Math.pow(1 - k, 0.42); return [s, g]; });
  const hi = curve.map(([s]) => [sd * (roofU(s) - 0.05), ceilY(roofU(s) - 0.05, s) + 0.01, s]);
  const lo = curve.map(([s, g], i) => { const yb = lerp(hi[i][1] - 0.02, 2.0, Math.max(0, 1 - Math.pow(1 - g, 0.9)) * (1 - Math.pow(f[i], 1.6))); const q = (hi[i][1] - yb) / (hi[i][1] - 2.0); return [hi[i][0] + sd * 0.26 * q, yb, s]; });
  K.band(hi, lo, M.glass);
  tube(K, lo, 0.014, M.black, { n: 14, seg: 6 });
  K.rod([sd * 2.79, 1.95, 4.93], [sd * 2.5, ceilY(2.5, 4.93), 4.93], 0.045, M.black, { seg: 8 });
}

/** Aft steering seat, its control pod and the tiller. */
function tillerChair(K, M, sd) {
  const d = sheer(3.2), T = (u) => sd * u, w = M.gel, t0 = T(3.5);
  // bucket moulded in one piece: pan, tall flat back with rounded corners
  const prof = [[0, 3.43, 2.235, 0.19], [0.06, 3.46, 2.262, 0.222], [0.16, 3.42, 2.262, 0.238], [0.4, 3.24, 2.225, 0.245], [0.56, 3.08, 2.215, 0.25], [0.68, 2.99, 2.26, 0.25], [0.78, 2.94, 2.38, 0.243], [1.05, 2.88, 2.64, 0.222], [1.22, 2.845, 2.8, 0.205], [1.27, 2.836, 2.838, 0.188], [1.285, 2.833, 2.85, 0.15]];
  const X = [-1, -0.86, -0.5, 0, 0.5, 0.86, 1], row = (off) => prof.map(([f, s, h, hw]) => X.map((e) => [t0 + e * hw, h + 0.03 * Math.pow(Math.abs(e), 4) * (f < 0.75 ? Math.min(1, Math.max(0, (f - 0.06) / 0.34)) : 0) - off * (f < 0.6 ? 0.03 : 0.012), s + (f >= 0.75 ? 0.5 * (e * hw) ** 2 : 0) - off * (f < 0.6 ? 0 : 0.028)]));
  const a = row(0), b = row(1), n = prof.length, edge = (r) => [...r.map((q) => q[0]), ...r[n - 1].slice(1), ...r.slice(0, -1).reverse().map((q) => q[6]), ...r[0].slice(0, 6).reverse()];
  shell(K, a, [0, 1, -0.6], () => w); shell(K, b, [0, -1, 0.6], () => w); K.band(edge(a), edge(b), w);
  for (const e of [-1, 1]) {
    tube(K, [[t0 + e * 0.235, 2.45, 2.93], [t0 + e * 0.285, 2.47, 3.02], [t0 + e * 0.315, 2.475, 3.2], [t0 + e * 0.31, 2.45, 3.4], [t0 + e * 0.27, 2.34, 3.48], [t0 + e * 0.2, 2.262, 3.4]], 0.025, w, { n: 16, seg: 7 });      // arm rest
    const q = t0 + e * 0.135;                        // pierced foot
    sidePlate(K, roundPoly([[2.97, d], [3.08, d], [3.14, d + 0.04], [3.28, d + 0.04], [3.34, d], [3.45, d], [3.4, 2.2], [3.04, 2.2]], [0, 0.02, 0.04, 0.04, 0.02, 0, 0.04, 0.04], 2), [roundPoly([[3.12, d + 0.11], [3.31, d + 0.11], [3.31, 2.13], [3.12, 2.13]], 0.05, 3)], q - 0.034, q + 0.034, w);
    K.rbox(q - 0.055, q + 0.055, 2.94, 3.48, d, d + 0.014, w, 0.006);
  }
  K.rod([t0 - 0.14, 2.19, 3.3], [t0 + 0.14, 2.19, 3.3], 0.018, M.steel);
  // pod on its post: display above, knobs and lit buttons below
  const c = [T(3.28), 2.56, 3.78], F = frame(c, [0, 0.45, -1]);
  strut(K, [T(3.3), sheer(3.9), 3.94], [T(3.285), 2.46, 3.9], [0.05, 0.075], [0.04, 0.06], w, { p: 3, up: [0, 0, 1] });
  K.rbox(T(3.3) - 0.09, T(3.3) + 0.09, 3.84, 4.04, sheer(3.9), sheer(3.9) + 0.014, w, 0.006);
  plate(K, F, -0.185, 0.185, -0.15, 0.16, -0.15, 0.014, w, { r: 0.03, n: 3, k: 0.62, bevel: 0.01, back: true });
  plate(K, F, -0.155, 0.155, -0.035, 0.145, 0.012, 0.02, M.darkGlass, { r: 0.012 }); pane(K, M.screen, F, -0.135, 0.115, -0.018, 0.128, 0.0215, { screen: 'chart' });
  stick(K, M.pic.pod, F, -0.14, 0.14, -0.135, -0.048, 0.0165);
  for (const h of [0.1, 0.055, 0.01]) turned(K, F(0.136, h, 0.02), F.dir, [[0.008, 0], [0.007, 0.008], [0, 0.008]], M.steel, 8);
  K.rod(F(0, -0.09, 0.016), F(0, -0.088, 0.045), 0.006, M.black, { seg: 6 });
  // the curved white tiller, which doubles as the grab bar beside the steps
  tube(K, [[T(3.22), 1.0, 1.62], [T(3.2), 1.35, 1.7], [T(3.17), 1.85, 1.84], [T(3.13), 2.28, 2.0], [T(3.11), 2.47, 2.18], [T(3.11), 2.52, 2.5], [T(3.12), 2.52, 2.9]], 0.04, w, { n: 22, seg: 10 });
  K.rod([T(3.12), 2.52, 2.88], [T(3.122), 2.52, 3.05], 0.026, M.black, { seg: 10 });
  turned(K, [T(3.22), 0.955, 1.61], [0, 0.97, 0.24], [[0.085, 0], [0.085, 0.012], [0.058, 0.02], [0.056, 0.11], [0.046, 0.118]], M.black, 14);
  // spare line coiled on the lifeline beside the pod
  const lx = T(Do(4.3) - 0.07); for (const [r, o] of [[0.1, 0], [0.085, 0.018], [0.095, -0.016]]) tube(K, range(0, 1, 0.125).slice(0, 8).map((k) => [lx - sd * (0.02 + Math.abs(o)), sheer(4.3) + 0.5 - 0.02 + r * 1.35 * Math.cos(6.283 * k), 4.3 + o + r * 0.55 * Math.sin(6.283 * k)]), 0.006, M.cloth.cord, { closed: true, n: 14, seg: 5 });
  rope(K, [[lx, sheer(4.3) + 0.96, 4.3], [lx - sd * 0.02, sheer(4.3) + 0.78, 4.3], [lx - sd * 0.02, sheer(4.3) + 0.6, 4.3]], M.cloth.cord, 0.006, { n: 4 });
}
