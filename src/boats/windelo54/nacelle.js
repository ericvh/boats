// The nacelle: saloon, L-shaped galley, pilot berth and chart table, and the forward
// cockpit with its two wheels, all on one level inside the coachroof.
// Plan positions traced from the builder's nacelle plan "L-shaped galley, 3".

import * as THREE from 'three';
import { Y, sheer, ceilS, inW, SKYLIGHTS, FRONT } from './lines.js';
import { range, uniq, flat, walk, walkRect, rect, plank } from './util.js';

const y0 = Y.sole, TOP = y0 + 0.92;           // counter height
/** Companionways: after and forward side of each stairwell, and where the treads start (|t|). */
export const STAIR = { port: [6.25, 6.97], stbd: [5.29, 5.97], u: [1.65, 1.92, 2.17] };
const BH = 7.02;                              // glazed bulkhead between saloon and forward cockpit

export function buildNacelle(K, M, W) {
  const cush = (t0, t1, s0, s1, a, b, mat = W.cream) => K.rbox(t0, t1, s0, s1, a, b, mat, 0.05);

  // ------------------------------------------------------------------ floors
  const [P1, P2] = STAIR.port, [, A2] = STAIR.stbd;
  flat(K, [
    [-1.5, 2.8], [1.65, 2.8], [1.65, A2 - 0.02], [1.75, A2 - 0.02], [1.75, BH], [-2.3, BH], [-2.3, P2 - 0.02],
    [-1.65, P2 - 0.02], [-1.65, P1 + 0.03], [-2.02, P1 + 0.03], [-2.02, 5.32], [-1.5, 5.32],
  ], y0, W.floor);
  flat(K, rect(1.65, 2.66, 2.8, 2.865), y0, W.floor); flat(K, rect(-2.66, -1.5, 2.8, 2.865), y0, W.floor); // sill of the after doors
  flat(K, [[-1.66, BH], [1.66, BH], [1.66, 8.04], [2.22, 8.04], [2.22, 8.5], [-2.22, 8.5], [-2.22, 8.04], [-1.66, 8.04]], y0, W.deck);
  K.box(-1.12, 1.12, 7.08, 7.22, y0, y0 + 0.004, M.alu);

  // where a visitor can stand
  walk(K, [ // in from the cockpit, forward along the bench; round the table to the stairs and the galley
    [-0.68, 2.6], [-0.02, 2.6], [-0.02, 3.66], [-0.28, 3.7], [-0.28, 4.32], [0.02, 4.4], [0.02, 4.9], [1.3, 4.9], [1.3, 5.4], [1.62, 5.4], [1.62, 5.84],
    [1.57, 5.9], [1.57, 6.2], [0.82, 6.2], [0.82, 5.25], [-0.1, 5.25], [-0.1, 6.88], [-1.6, 6.88], [-1.6, 6.38], [-0.95, 6.38], [-0.68, 6.15],
  ], y0);
  walkRect(K, -0.96, -0.12, 6.8, 7.3, y0);                                         // through the sliding door
  walk(K, [[-1.05, 7.28], [1.05, 7.28], [1.05, 7.65], [1.55, 7.65], [1.55, 8.02], [0.94, 8.05], [0.5, 8.1], [-0.5, 8.1], [-0.94, 8.05], [-1.55, 8.02], [-1.55, 7.65], [-1.05, 7.65]], y0);

  // ----------------------------------------------------------------- ceiling
  {
    const ss = uniq([2.87, 3.6, 4.3, 4.9, 5.6, 6.3, BH, 7.4, FRONT.s0, 8.15, 8.2, 9.0, 9.02]);
    const base = [0, 0.08, 0.75, 0.95, 1.2, 2.0, 2.64];
    const cols = (s) => { const c = base.map((x) => Math.min(x, inW(s))); c[6] = inW(s); return [...c.slice(1).reverse().map((x) => -x), ...c]; };
    const C = ss.map(cols);
    K.grid(ss.map((s, i) => C[i].map((t) => new THREE.Vector3(t, ceilS(s), -s))), W.ceiling, {
      face: [0, -1, 0],
      only: (i, j) => {
        const s = (ss[i] + ss[i + 1]) / 2, t = (C[i][j] + C[i][j + 1]) / 2;
        return !SKYLIGHTS.some(([a, b, c, d]) => t > a && t < b && s > c && s < d);
      },
    });
    // band from the head of the glazing up to the ceiling
    for (const sd of [-1, 1]) {
      const es = ss.filter((s) => s <= FRONT.s0);
      K.band(es.map((s) => [sd * 2.64, Y.head - 0.02, s]), es.map((s) => [sd * 2.64, ceilS(s), s]), W.lining, { face: [-sd, 0, 0] });
      K.band(es.map((s) => [sd * 2.638, Y.head - 0.019, s]), es.map((s) => [sd * 2.675, Y.head - 0.019, s]), W.trim, { face: [0, -1, 0] }); // closes the joint with the window frame
      K.quad([[sd * 2.64, Y.head - 0.02, FRONT.s0], [sd * 1.12, Y.head - 0.02, 9.02], [sd * 1.12, ceilS(9.02), 9.02], [sd * 2.64, ceilS(FRONT.s0), FRONT.s0]], W.lining, { face: [-sd, 0, 1] });
    }
    K.quad([[-1.12, Y.head - 0.02, 9.02], [1.12, Y.head - 0.02, 9.02], [1.12, ceilS(9.02), 9.02], [-1.12, ceilS(9.02), 9.02]], W.lining, { face: [0, 0, 1] });
    // dark ceiling panel around the big skylight
    const brk = [4.4, 4.88, 4.9, 5.6, 6.3, 6.32, 6.8], yc = (s) => { // follow the ceiling's own facets, so no seams show
      const i = Math.max(0, ss.findIndex((x) => x >= s) - 1), f = (s - ss[i]) / (ss[i + 1] - ss[i]);
      return ceilS(ss[i]) * (1 - f) + ceilS(ss[i + 1]) * f - 0.006;
    };
    const dk = (a, b, c, d) => { const q = brk.filter((s) => s >= c && s <= d); K.band(q.map((s) => [a, yc(s), s]), q.map((s) => [b, yc(s), s]), W.walnut, { face: [0, -1, 0] }); };
    for (const s of [3.3, 7.3]) K.box(-inW(s) + 0.1, inW(s) - 0.1, s - 0.004, s + 0.004, ceilS(s) - 0.006, ceilS(s) + 0.01, W.trim); // joints between the ceiling panels
    for (const t of [-1.75, 1.75]) { const q = ss.filter((s) => s > 3.2 && s < 7.2); K.band(q.map((s) => [t - 0.004, ceilS(s) - 0.004, s]), q.map((s) => [t + 0.004, ceilS(s) - 0.004, s]), W.trim, { face: [0, -1, 0] }); }
    dk(-1.3, -0.77, 4.4, 6.8); dk(0.77, 1.3, 4.4, 6.8); dk(-0.77, 0.77, 4.4, 4.88); dk(-0.77, 0.77, 6.32, 6.8);
    for (const [t, s] of [[-1.9, 3.6], [0, 3.6], [1.9, 3.6], [-1.9, 5.4], [1.9, 5.4], [-1.9, 6.6], [1.9, 6.6], [0, 7.5], [-1, 7.8], [1, 7.8]]) {
      K.box(t - 0.045, t + 0.045, s - 0.045, s + 0.045, ceilS(s) - 0.008, ceilS(s) - 0.002, M.lamp);
    }
  }

  // --------------------------------- sides below the glazing, and the sill shelf
  for (const sd of [-1, 1]) {
    const ss = [2.87, 4, 5.5, BH, FRONT.s0];
    K.band(ss.map((s) => [sd * 2.64, Math.max(sheer(s) - 0.16, Y.mid + 0.02), s]), ss.map((s) => [sd * 2.64, Y.sill, s]), W.lining, { face: [-sd, 0, 0] });
    K.band(ss.map((s) => [sd * 2.6, Y.sill, s]), ss.map((s) => [sd * 2.76, Y.sill, s]), W.lining, { face: [0, 1, 0] });
  }

  port(K, M, W, cush);
  dining(K, M, W, cush);
  bulkhead(K, M, W);
  galley(K, M, W);
  forwardCockpit(K, M, W);
}

// ---------------------------------------------------------------------- port side

const SEAT = y0 + 0.32, PAD = SEAT + 0.14;    // settee base and top of its cushions

function port(K, M, W, cush) {
  // straight bench along the pilot berth
  K.box(-1.36, -0.84, 3.06, 5.78, y0, y0 + 0.07, W.trim); K.rbox(-1.38, -0.79, 3.0, 5.81, y0 + 0.07, SEAT + 0.01, W.cream, 0.02);
  for (const s of [3.0, 3.94, 4.88]) cush(-1.36, -0.78, s, s + 0.94, SEAT, PAD);
  for (const s of [3.0, 4.06]) cush(-1.49, -1.35, s, s + 1.06, PAD - 0.04, y0 + 0.93);
  for (const s of [3.3, 4.82]) K.rbox(-1.36, -1.24, s - 0.2, s + 0.2, PAD - 0.01, PAD + 0.36, W.throw, 0.055); // loose cushions
  // pilot berth outboard, above the owner's berth head (open underneath: see the hull)
  K.faces(-2.62, -1.5, 2.88, 5.13, y0, y0 + 0.8, W.cream, ['+t']);
  K.faces(-2.62, -1.5, 2.88, 5.13, y0 + 0.78, y0 + 0.8, W.lining, ['top', 'fwd']);
  cush(-2.6, -1.47, 2.98, 5.12, y0 + 0.8, y0 + 0.95); cush(-2.55, -1.55, 2.98, 3.3, y0 + 0.93, y0 + 1.08);
  K.rbox(-2.5, -1.56, 4.0, 4.6, y0 + 0.945, y0 + 0.965, W.denim, 0.008);                  // folded blanket
  K.faces(-2.66, -1.26, 2.862, 2.99, y0, y0 + 0.82, W.walnut, ['aft', '+t', 'top']);     // end panel by the cockpit doors
  K.quad([[-1.5, y0, 2.99], [-1.26, y0, 2.99], [-1.26, y0 + 0.82, 2.99], [-1.5, y0 + 0.82, 2.99]], W.walnut, { face: [0, 0, -1] });
  // cabinets and chart table
  K.faces(-2.64, -2.02, 5.13, 6.26, y0, TOP, W.walnut, ['+t']);
  plank(K, W, rect(-2.64, -2.0, 5.13, 6.26), TOP - 0.04, TOP);
  K.faces(-2.03, -1.5, 5.13, 5.32, y0, TOP - 0.04, W.walnut, ['fwd', 'top', '+t']);
  K.sheet(6.266, [[-2.02, y0], [-2.3, y0], [-2.3, 1.98], [-2.66, 1.98], [-2.66, TOP], [-2.02, TOP]], W.lining);
  const desk = [[-2.02, 5.6], [-1.42, 5.6], [-1.28, 5.68], [-1.22, 5.92], [-1.28, 6.16], [-1.42, 6.24], [-2.02, 6.24]];
  plank(K, W, desk, y0 + 0.67, y0 + 0.74); K.box(-1.88, -1.5, 5.7, 6.14, y0 + 0.74, y0 + 0.744, M.black); // writing pad
  K.prism([[-1.75, 5.82], [-1.5, 5.82], [-1.5, 6.04], [-1.75, 6.04]], y0, y0 + 0.67, W.walnut);
  // instrument panel on the cabinet, leaning back against the window
  K.quad([[-2.2, TOP, 5.3], [-2.2, TOP, 6.2], [-2.4, TOP + 0.3, 6.2], [-2.4, TOP + 0.3, 5.3]], M.appliance, { face: [1, 0.5, 0] });
  for (const s of [5.3, 6.2]) K.quad([[-2.2, TOP, s], [-2.4, TOP + 0.3, s], [-2.62, TOP + 0.3, s], [-2.62, TOP, s]], W.trim2);
  K.quad([[-2.4, TOP + 0.3, 5.3], [-2.4, TOP + 0.3, 6.2], [-2.62, TOP + 0.3, 6.2], [-2.62, TOP + 0.3, 5.3]], W.trim, { face: [0, 1, 0] });
}

// ------------------------------------------------------------ starboard side: dining

/** L-shaped settee: across the after doors and up the starboard side, over the guest berth's head. */
function dining(K, M, W, cush) {
  K.box(0.14, 1.52, 2.862, 3.54, y0, SEAT, W.walnut);
  K.faces(1.5, 2.2, 2.862, 4.75, y0, SEAT, W.walnut, ['-t', 'top', 'aft']);               // open underneath: see the hull
  for (const [a, b, c, d] of [[0.14, 0.81, 3.06, 3.58], [0.81, 1.48, 3.06, 3.58], [1.48, 2.12, 3.06, 3.84], [1.48, 2.12, 3.84, 4.62]]) cush(a, b, c, d, SEAT, PAD);
  for (const t of [0.14, 1.13]) cush(t, t + 0.99, 2.88, 3.08, PAD - 0.04, y0 + 0.9);
  for (const s of [3.04, 3.83]) cush(2.07, 2.185, s, s + 0.79, PAD - 0.04, y0 + 0.93);
  cush(1.49, 2.1, 4.6, 4.74, SEAT, y0 + 0.9);
  K.rbox(1.95, 2.08, 4.12, 4.52, PAD - 0.01, PAD + 0.36, W.throw, 0.055); K.rbox(0.3, 0.7, 3.07, 3.2, PAD - 0.01, PAD + 0.36, W.throw, 0.055);
  // ledge between the settee and the window
  K.quad([[2.195, SEAT, 2.862], [2.195, SEAT, 4.75], [2.195, TOP - 0.04, 4.75], [2.195, TOP - 0.04, 2.862]], W.walnut, { face: [-1, 0, 0] });
  K.quad([[2.1, y0, 2.862], [2.66, y0, 2.862], [2.66, TOP - 0.04, 2.862], [2.1, TOP - 0.04, 2.862]], W.walnut, { face: [0, 0, 1] });
  plank(K, W, rect(2.17, 2.645, 2.862, 4.74), TOP - 0.04, TOP);
  // table, and three loose stools
  K.prism([[0.2, 3.61], [1.48, 3.61], [1.54, 3.67], [1.54, 4.36], [1.48, 4.42], [0.2, 4.42], [0.14, 4.36], [0.14, 3.67]], y0 + 0.7, y0 + 0.74, W.walnut);
  for (const t of [0.5, 1.18]) { K.rod([t, y0, 4.0], [t, y0 + 0.7, 4.0], 0.04, M.black); K.rod([t, y0, 4.0], [t, y0 + 0.02, 4.0], 0.17, M.black, { seg: 20 }); }
  for (const [t, s] of [[0.475, 4.55], [1.075, 4.55], [0.065, 4.005]]) {
    K.rbox(t - 0.215, t + 0.215, s - 0.215, s + 0.215, y0 + 0.01, y0 + 0.385, W.cream, 0.03); cush(t - 0.225, t + 0.225, s - 0.225, s + 0.225, y0 + 0.38, y0 + 0.46);
  }
}

// ---------------------------------------------------------------- glazed bulkhead

/** Between the saloon and the forward cockpit: solid either side, door slid open to port of centre. */
function bulkhead(K, M, W) {
  const c = ceilS(BH), H = 1.14;
  for (const sd of [-1, 1]) {
    const pts = [[sd * H, y0], [sd * 2.3, y0], [sd * 2.3, 1.98], [sd * 2.66, 1.98], [sd * 2.66, c], [sd * H, c]];
    K.sheet(BH - 0.02, pts, W.lining); K.sheet(BH + 0.02, pts, W.lining);
    K.box(sd * (H - 0.06), sd * (H + 0.02), BH - 0.035, BH + 0.035, y0, c, W.trim);
  }
  const yd = 3.1;
  K.box(-H, H, BH - 0.035, BH + 0.035, yd, c, W.trim); K.box(-H, H, BH - 0.03, BH + 0.03, y0 - 0.01, y0 + 0.012, W.trim);
  for (const d of [0.018, -0.018]) { // two leaves, one parked behind the other to starboard
    K.quad([[0, y0, BH + d], [1.08, y0, BH + d], [1.08, yd, BH + d], [0, yd, BH + d]], M.glass);
    K.box(0.0, 0.07, BH + d - 0.015, BH + d + 0.015, y0, yd, W.trim);
  }
  K.box(0, 1.08, BH - 0.03, BH + 0.03, y0 + 0.75, y0 + 0.81, W.trim);
  K.box(-2.3, -1.4, BH - 0.07, BH - 0.025, 2.3, 2.86, M.appliance);                                   // television
}

// ------------------------------------------------------------ starboard side: galley

/**
 * L-shaped galley: one leg runs aft beside the gangway with the sinks and a raised bar, the
 * other crosses the forward bulkhead with the hob and oven and turns aft again as a short
 * block with the fridge, over the stairs. A cabinet stands on the after side of the stairs.
 * Plan positions from the builder; the raised bar, wall cupboards, shelves and fridge door
 * as in photos of a real boat with this galley. Colours carried over from Blue Wave.
 */
function galley(K, M, W) {
  const c = TOP - 0.04, toe = y0 + 0.07, BK = BH - 0.035, WIN = 2.645;
  const [A1, A2] = STAIR.stbd, FA = A2 - 0.012, CF = A1 + 0.012;                     // faces either side of the stairwell
  const T_ = [-1, 0, 0], T = [1, 0, 0], AFT = [0, 0, 1], FWD = [0, 0, -1];
  const up = (a, b, y1, y2, mat, face) => K.quad([[a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y2, b[1]], [a[0], y2, a[1]]], mat, { face });
  const unit = (a, b, mat, face) => { up(a, b, toe, c, mat, face); up(a, b, y0, toe, W.trim, face); }; // cupboard fronts over a black toe-kick
  const line = (t0, t1, s0, s1, a, b) => K.box(t0, t1, s0, s1, a, b, W.trim);                          // shadow gap between doors
  // worktop
  K.prism([[0, 5.41], [0.06, 5.35], [0.66, 5.35], [0.72, 5.41], [0.72, 6.3], [1.66, 6.3], [1.66, FA - 0.02], [WIN, FA - 0.02], [WIN, BH - 0.02], [1.16, BH - 0.02], [1.16, BK], [0, BK]], c, TOP, W.quartz);
  // inboard leg: walnut to the saloon, white end, petrol blue to the cook
  K.box(0.02, 0.7, 5.37, 5.39, y0, c, W.quartz);
  unit([0.02, 5.39], [0.02, BK], W.walnut, T_); unit([0.7, 5.39], [0.7, 6.32], W.petrol, T);
  line(0.016, 0.02, 5.39, BK, c - 0.03, c - 0.012); for (const s of [5.92, 6.45]) line(0.016, 0.02, s - 0.003, s + 0.003, toe, c - 0.03);
  line(0.7, 0.704, 5.39, 6.32, c - 0.03, c - 0.012); line(0.7, 0.704, 5.852, 5.858, toe, c - 0.03);
  // forward counter with hob and oven, and the block beside the window
  unit([0.7, 6.32], [1.68, 6.32], W.petrol, AFT); unit([1.68, FA], [1.68, 6.32], W.petrol, T_);
  line(1.676, 1.68, FA, 6.32, c - 0.03, c - 0.012); line(0.7, 1.08, 6.316, 6.32, c - 0.03, c - 0.012);
  K.box(1.09, 1.66, 6.306, 6.319, y0 + 0.2, y0 + 0.8, M.appliance); K.rod([1.15, y0 + 0.66, 6.285], [1.6, y0 + 0.66, 6.285], 0.009, M.steel); K.rod([1.375, y0 + 0.74, 6.307], [1.375, y0 + 0.74, 6.295], 0.022, M.steel, { seg: 16 });
  K.box(1.1, 1.65, 6.36, 6.8, TOP, TOP + 0.006, M.appliance);
  for (const [t, s] of [[1.23, 6.47], [1.52, 6.47], [1.23, 6.69], [1.52, 6.69]]) K.rod([t, TOP + 0.006, s], [t, TOP + 0.008, s], 0.085, M.black, { seg: 20 });
  // fridge door, reached from the top of the stairs
  up([1.68, FA], [2.5, FA], y0, c, W.walnut, AFT); up([2.5, FA], [2.66, FA], 1.98, c, W.walnut, AFT);
  K.box(1.76, 2.33, FA - 0.008, FA - 0.001, y0 + 0.05, c - 0.05, M.appliance);
  // sinks and mixer
  for (const [a, b] of [[5.98, 6.22], [6.29, 6.53]]) K.box(0.36, 0.65, a, b, TOP, TOP + 0.004, M.black);
  K.pipe([[0.31, TOP, 6.255], [0.31, TOP + 0.3, 6.255], [0.52, TOP + 0.31, 6.255]], 0.016, M.black);
  // raised bar on thin posts, level with the window sill; it carries on in front of the glass
  K.prism([[0.02, 5.45], [0.08, 5.38], [0.21, 5.38], [0.27, 5.45], [0.27, 6.68], [0.82, 6.68], [0.93, 6.8], [1.07, 6.8], [1.07, BK - 0.005], [0.02, BK - 0.005]], TOP + 0.19, TOP + 0.22, W.quartz);
  for (const [t, s] of [[0.145, 5.62], [0.145, 6.15], [0.145, 6.78], [0.62, 6.84], [1.0, 6.89]]) { K.rod([t, TOP, s], [t, TOP + 0.19, s], 0.008, M.black); K.box(t - 0.03, t + 0.03, s - 0.03, s + 0.03, TOP, TOP + 0.005, M.black); }
  // splashback, two shelves and wall cupboards on the solid part of the bulkhead
  up([1.16, BH - 0.024], [2.645, BH - 0.024], TOP, 2.87, W.petrol, AFT);
  K.box(1.3, 2.5, 6.86, 6.99, 2.5, 2.525, W.trim); K.box(1.85, 2.5, 6.86, 6.99, 2.26, 2.285, W.trim);
  [[1.45, 2.525, W.cream, 0.1], [1.58, 2.525, W.rust, 0.13], [1.71, 2.525, W.throw, 0.09], [2.2, 2.525, W.rust, 0.11], [2.33, 2.525, W.sheet, 0.13], [1.95, 2.285, W.throw, 0.08], [2.07, 2.285, W.cream, 0.08], [2.19, 2.285, W.throw, 0.08]].forEach(([t, y, m, h]) => {
    K.rod([t, y, 6.925], [t, y + h, 6.925], 0.042, m, { seg: 16 }); K.rod([t, y + h, 6.925], [t, y + h + 0.018, 6.925], 0.043, W.walnut, { seg: 16 });
  });
  K.box(1.17, 2.645, 6.66, 6.99, 2.86, 3.36, W.walnut); line(1.17, 2.645, 6.655, 6.66, 2.86, 2.872);
  for (const t of [1.66, 2.15]) line(t - 0.003, t + 0.003, 6.656, 6.66, 2.872, 3.34);
  // cabinet on the after side of the stairs: drawers to the gangway
  K.prism([[1.41, 4.79], [1.46, 4.74], [WIN, 4.74], [WIN, CF + 0.01], [1.46, CF + 0.01], [1.41, CF - 0.04]], c, TOP, W.quartz);
  unit([1.43, 4.75], [1.43, CF], W.walnut, T_); up([1.43, 4.75], [2.2, 4.75], y0, c, W.walnut, AFT);
  up([1.43, CF], [2.34, CF], y0, c, W.walnut, FWD); up([2.34, CF], [2.66, CF], 1.98, c, W.walnut, FWD);
  for (const y of [c - 0.03, c - 0.29, c - 0.55]) line(1.425, 1.43, 4.76, CF, y, y + 0.016);
  // upstands against the window
  K.box(2.6, 2.655, FA - 0.015, BH - 0.02, TOP, Y.sill, W.quartz); K.box(2.6, 2.655, 4.74, CF + 0.005, TOP, Y.sill, W.quartz);
}

// ------------------------------------------------------------------ forward cockpit

function forwardCockpit(K, M, W) {
  const cush = (t0, t1, s0, s1, a, b) => K.rbox(t0, t1, s0, s1, a, b, W.denim, 0.05);
  const seat = y0 + 0.42, D = 2.02, S0 = Y.sill - 0.03;
  for (const sd of [-1, 1]) {
    const f = (t0, t1, s0, s1, a, b, mat, sides) => K.faces(sd * t0, sd * t1, s0, s1, a, b, mat, sides.map((k) => (k === 'in' ? (sd > 0 ? '-t' : '+t') : k)));
    // L-shaped seat (the hull's separate WC / lockers are underneath)
    f(1.14, 2.2, 7.06, 7.55, y0, seat, M.gel, ['in', 'top', 'fwd']); f(1.66, 2.2, 7.55, 8.1, y0, seat, M.gel, ['in', 'top', 'fwd']);
    cush(sd * 1.15, sd * 2.1, 7.14, 7.55, seat, seat + 0.1); cush(sd * 1.65, sd * 2.1, 7.55, 8.08, seat, seat + 0.1);
    cush(sd * 1.15, sd * 2.2, 7.05, 7.15, seat + 0.08, seat + 0.55); cush(sd * 2.09, sd * 2.2, 7.15, 8.06, seat + 0.08, seat + 0.55);
    // coaming outboard of the seat, up to the window sill
    K.quad([[sd * 2.21, seat, 7.04], [sd * 2.21, seat, 8.05], [sd * 2.21, S0, 8.05], [sd * 2.21, S0, 7.04]], M.gel, { face: [-sd, 0, 0] });
    K.quad([[sd * 2.21, S0, 7.04], [sd * 2.7, S0, 7.04], [sd * 2.7, S0, 8.05], [sd * 2.21, S0, 8.05]], M.gel, { face: [0, 1, 0] });
    // dash behind each wheel
    const A = [2.21, 8.05], B = [1.86, 8.42], E = [0.95, 8.42];
    const v = (p, q, face) => K.quad([[sd * p[0], y0, p[1]], [sd * q[0], y0, q[1]], [sd * q[0], S0, q[1]], [sd * p[0], S0, p[1]]], M.gel, { face });
    v(A, B, [-sd, 0, 1]); v(B, E, [0, 0, 1]);
    flat(K, [[2.72, 8.04], A, B, E, [0.95, 9.04], [1.15, 9.04]].map(([t, s]) => [sd * t, s]), S0, M.gel);
    K.quad([[sd * 0.95, D, 8.42], [sd * 0.95, D, 9.04], [sd * 0.95, S0, 9.04], [sd * 0.95, S0, 8.42]], M.gel, { face: [-sd, 0, 0] });
    K.box(sd * 1.02, sd * 1.78, 8.405, 8.42, S0 - 0.2, S0 - 0.05, M.black);                 // pocket
    // wheel
    const c = [sd * 1.42, y0 + 0.8, 8.28];
    K.add(new THREE.TorusGeometry(0.46, 0.016, 8, 48).translate(c[0], c[1], -c[2]), M.black);
    K.rod([c[0], c[1], 8.42], [c[0], c[1], 8.24], 0.045, M.steel, { seg: 14 });
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 + 0.3; K.rod(c, [c[0] + 0.45 * Math.sin(a), c[1] + 0.45 * Math.cos(a), 8.28], 0.011, M.steel); }
    // chart plotter on its arm
    K.rod([sd * 2.28, S0, 7.95], [sd * 2.2, S0 + 0.16, 7.95], 0.015, M.black);
    K.box(sd * 1.98, sd * 2.34, 7.93, 7.97, S0 + 0.12, S0 + 0.36, M.appliance);
  }
  // centre console with the winches, and the steps through it to the foredeck
  K.prism([[-0.95, 8.42], [-0.5, 8.2], [0.22, 8.2], [0.22, 9.04], [-0.95, 9.04]], y0, D, M.gel);
  K.prism([[0.65, 8.2], [0.95, 8.42], [0.95, 9.04], [0.65, 9.04]], y0, D, M.gel);
  K.box(0.22, 0.65, 8.7, 9.04, y0, D, M.gel);
  const r = (D - y0) / 3;
  K.box(0.22, 0.65, 8.22, 8.46, y0, y0 + r, M.gel); K.box(0.22, 0.65, 8.46, 8.7, y0, y0 + 2 * r, M.gel);
  K.box(0.24, 0.63, 8.24, 8.44, y0 + r, y0 + r + 0.004, W.deck); K.box(0.24, 0.63, 8.48, 8.69, y0 + 2 * r, y0 + 2 * r + 0.004, W.deck);
  K.box(0.12, 0.93, 8.71, 9.0, D, D + 0.004, W.deck);
  walkRect(K, 0.26, 0.61, 8.0, 8.46, y0 + r); walkRect(K, 0.26, 0.61, 8.44, 8.72, y0 + 2 * r); walkRect(K, 0.16, 0.9, 8.7, 9.06, D);
  const sill = [[-0.95, D], [0.95, D], [0.95, Y.sill], [-0.95, Y.sill]];
  K.quad(sill.map(([t, y]) => [t, y, 9.035]), M.gel, { face: [0, 0, 1] });
  for (const [t, s, rad] of [[-0.58, 8.82, 0.09], [-0.68, 8.5, 0.1], [0, 8.36, 0.085], [0.8, 8.56, 0.1]]) {
    K.rod([t, D, s], [t, D + 0.07, s], rad, M.black, { seg: 20 }); K.rod([t, D + 0.07, s], [t, D + 0.17, s], rad * 0.72, M.steel, { seg: 20, r2: rad * 0.8 });
  }
  for (const [t, s] of [[-0.28, 8.62], [-0.16, 8.62], [-0.04, 8.62], [0.08, 8.62], [-0.3, 8.9], [-0.18, 8.9]]) K.box(t - 0.045, t + 0.045, s - 0.11, s + 0.11, D, D + 0.07, M.black);
  K.box(-0.86, -0.62, 8.2, 8.3, y0 + 0.1, y0 + 0.6, M.black);                              // rope bags
}
