// Coachroof and glazing, targa arches, hardtop, cockpit, helm, foredeck lounge and rig.
// Plan positions are traced from the builder's three-cabin plan and heights from the side profile;
// shapes were then checked against the builder's X5 Plus renders and photos of a 2024 boat.
// ../xquisitex54 uses this file too, replacing the parts listed in X5 below.

import * as THREE from 'three';
import { Y, NOSE, sheer, Do, tBase, tSide, tEdge, tArm, yEdge, yCrown, winLo, winHi, roofY, ceilY, sFront, spline, lerp, clamp } from './lines.js';
import { range, uniq, mirror, roundPoly, rectOutline, panel, skin, fence, stripWall } from './util.js';

const HALF = tEdge(5.87);                        // half-width of the hardtop
const CUT = [-0.95, 4.2, 6.95];                  // helm opening in the roof: inboard t, aft s, forward s
const fCut = +(CUT[0] / HALF).toFixed(4);       // rounded like the grid in roofPlan, so that the two match
const AFT = 2.35;                                // aft edge of the solid hardtop
/** Roof and ceiling grid with openings for the hatches: [f0, f1, s0, s1], f = fraction of the half-width. */
export function roofPlan(HATCHES, fs) {
  const FS = uniq([...fs, fCut]);
  const inHatch = (f0, f1, s0, s1) => HATCHES.some((h) => f0 >= h[0] - 1e-4 && f1 <= h[1] + 1e-4 && s0 >= h[2] - 1e-4 && s1 <= h[3] + 1e-4);
  const roofGrid = (a, b) => uniq([...range(a, b, 0.35), ...[CUT[1], 5.62, 5.87, CUT[2], ...HATCHES.flatMap((h) => [h[2], h[3]])].filter((s) => s > a && s < b)]);
  const roofCells = (ss, o = {}) => ({ only: (i, j) => {
    const [s0, s1, f0, f1] = [ss[i], ss[i + 1], FS[j], FS[j + 1]];
    return !inHatch(f0, f1, s0, s1) && !(o.helm && f1 <= fCut + 1e-6 && s0 >= CUT[1] - 1e-6 && s1 <= CUT[2] + 1e-6);
  } });
  return { HATCHES, FS, roofGrid, roofCells };
}
export const ROOF = roofPlan([[-0.6, -0.32, 8.2, 8.8], [0.32, 0.6, 8.2, 8.8], [0.45, 0.72, 6.3, 6.9]],
  [-1, -0.88, -0.72, -0.6, -0.32, -0.15, 0, 0.15, 0.32, 0.45, 0.6, 0.72, 0.88, 1]);
export const onRoof = (dy) => (s, f) => [f * tEdge(s), roofY(f * tEdge(s), s) + dy, s];
export const onCeil = (s, f) => [f * tEdge(s), ceilY(f * tEdge(s), s), s];

export const DOOR = [0.1, 1.35], DOORTOP = 3.12; // saloon door (traced); height estimated
/** Windscreen panes either side of the mast column: [t, y]. */
export const PANES = [-1, 1].map((sd) => roundPoly([[0.2, 2.2], [1.6, 2.2], [1.5, 2.7], [1.2, 2.78], [0.2, 2.82]].map(([t, y]) => [sd * t, y]), 0.06, 2));
export const GLASS = [6.42, 11.4], SPLIT = 10.05;

/** Thin plate in the fore-and-aft plane whose height varies with s. */
export function plate(K, t0, t1, s0, s1, yF, th, top, mat) {
  const ss = range(s0, s1, 0.3), r = (t, d) => ss.map((s) => [t, yF(s) - d, s]);
  K.band(r(t0, 0), r(t1, 0), top, { face: [0, 1, 0] }); K.band(r(t0, th), r(t1, th), mat, { face: [0, -1, 0] });
  K.band(r(t0, 0), r(t0, th), mat, { face: [Math.sign(t0 - t1), 0, 0] }); K.band(r(t1, 0), r(t1, th), mat, { face: [Math.sign(t1 - t0), 0, 0] });
  for (const [s, f] of [[s0, 1], [s1, -1]]) K.quad([[t0, yF(s), s], [t1, yF(s), s], [t1, yF(s) - th, s], [t0, yF(s) - th, s]], mat, { face: [0, 0, f] });
}

/** The parts of the exterior that another boat may replace. */
const X5 = {
  roof: ROOF, solar, davits, dash, helmTop, rig,
  // saloon bulkhead: half-width below the side decks, outline of its top edge (kept below the sloping helm console to
  // port), and the cheek of the console beside it
  bulkhead: {
    half: 2.05, ts: [-HALF, -1.6, -0.953, ...range(-0.952, HALF, 0.27)], cheek: (s) => roofY(-0.95, s) - 0.004,
    top: (t) => Math.min(roofY(t, 5.87) - 0.06, t < -0.9525 ? 3.2 : 9),
  },
};

export function buildExterior(K, M, F, variant = {}) {
  const V = { ...X5, ...variant };
  coachroof(K, M, V);
  hardtop(K, M, F, V.roof);
  V.solar(K, M, F);
  cockpit(K, M, F);
  V.davits(K, M, F);
  helm(K, M, F, V);
  foredeck(K, M);
  V.rig(K, M, F);
}

function coachroof(K, M, V) {
  const { HATCHES, FS, roofGrid, roofCells } = V.roof;
  for (const sd of [-1, 1]) {
    const side = (d) => (s, y) => [sd * (tSide(s, y) + d), y, s];
    // sides from the deck to the roof edge, with one long fish-shaped opening
    const s0 = sd < 0 ? 5.62 : 5.87;
    stripWall(K, s0, 12, (s) => sheer(s) - 0.03, yEdge, [{ a: GLASS[0], b: GLASS[1], lo: winLo, hi: winHi }], side(0), M.gel, [sd, 0, 0]);
    const pane = (a, b, mat) => skin(K, range(a, b, 0.22), (s) => [0, 0.5, 1].map((f) => lerp(winLo(s), winHi(s), f)), side(-0.015), mat, [sd, 0, 0]);
    pane(GLASS[0], SPLIT, M.glass); pane(SPLIT, GLASS[1], M.darkGlass);
    for (const s of [8.14, SPLIT]) {
      const a = side(-0.005)(s - 0.1, winLo(s)), b = side(-0.005)(s + 0.1, winHi(s));
      K.rod(a, b, 0.022, M.black);
    }
    // arms carrying the roof edge forward beside the lounge
    const as = range(10.0, 12, 0.25);
    K.band(as.map((s) => [sd * tEdge(s), yEdge(s), s]), as.map((s) => [sd * tArm(s), Math.max(1.8, yEdge(s)), s]), M.gel, { face: [0, 1, 0] });
    fence(K, as.map((s) => [sd * tArm(s), s]), 1.78, (s) => Math.max(1.8, yEdge(s)), M.gel2);
    K.quad([[sd * tEdge(12), 1.82, 12], [sd * tArm(12), 1.82, 12], [sd * tArm(12), 1.77, 12], [sd * tBase(12), 1.77, 12]], M.gel2);
    // black backing behind the glass forward of the saloon
    K.band(range(SPLIT, 11.4, 0.27).map((s) => [sd * (tSide(s, 2.4) - 0.07), 2.0, s]), range(SPLIT, 11.4, 0.27).map((s) => [sd * (tSide(s, 2.4) - 0.07), yEdge(s) - 0.03, s]), M.black, { face: [sd, 0, 0] });
    // grab rail along the roof edge
    K.pipe(range(7.2, 9.6, 0.4).map((s) => [sd * (tEdge(s) - 0.12), yEdge(s) + 0.11, s]), 0.014, M.steel);
    for (const s of [7.2, 8.4, 9.6]) K.rod([sd * (tEdge(s) - 0.12), yEdge(s), s], [sd * (tEdge(s) - 0.12), yEdge(s) + 0.11, s], 0.012, M.steel);
  }

  // roof, from the aft edge of the hardtop to the windscreen
  const ss = roofGrid(AFT, 10.2);
  skin(K, ss, FS, onRoof(0), M.gel, [0, 1, 0], { ...roofCells(ss, { helm: true }), walk: true });
  for (const [f0, f1, a, b] of HATCHES) {
    const g = (f, s, d) => { const [t, y] = onRoof(d)(s, f); return [t, y, s]; };
    K.quad([g(f0, a, 0.012), g(f1, a, 0.012), g(f1, b, 0.012), g(f0, b, 0.012)], M.glass);
    const loop = [[f0, a], [f1, a], [f1, b], [f0, b], [f0, a]];
    K.band(loop.map(([f, s]) => onRoof(0.012)(s, f)), loop.map(([f, s]) => onCeil(s, f)), M.gel2);
    K.pipe(loop.map(([f, s]) => onRoof(0.015)(s, f)), 0.018, M.black);
  }

  // front: windscreen in two panes either side of the mast column, under the lip of the roof
  const front = (d) => (t, y) => [t, y, sFront(t) + d], ts = range(-1.74, 1.74, 0.174);
  const top = (t) => roofY(t, 10.15) - 0.01;
  panel(K, rectOutline(ts, 2.05, top), PANES, front(0), M.gel, [0, 0, -1]);
  for (const p of PANES) panel(K, p, [], front(-0.01), M.glass, [0, 0, -1]);
  const rs = FS.filter((f) => Math.abs(f) < 0.8);
  K.band(rs.map((f) => onRoof(0)(10.2, f)), rs.map((f) => onRoof(-0.09)(10.2, f)), M.gel, { face: [0, 0, -1] });
  K.box(-0.12, 0.12, 10.14, 10.3, Y.lounge, 3.0, M.gel);

  // main bulkhead: sliding door to starboard, sliding window over the wet bar to port of it
  const { half: bh, top: yT, ts: bt } = V.bulkhead;
  const hole = [[-0.88, 2.13], [DOOR[0], 2.13], [DOOR[0], Y.sole + 0.02], [DOOR[1], Y.sole + 0.02], [DOOR[1], DOORTOP], [-0.88, DOORTOP]];
  const low = sheer(5.87) - 0.03, out = tSide(5.87, low) - 0.01;    // the outer parts start just below the side decks
  K.sheet(5.87, [[-bh, Y.sole], [bh, Y.sole], [bh, low], [out, low], ...bt.slice().reverse().map((t) => [t * 0.998, yT(t)]), [-out, low], [-bh, low]], M.gel2, { holes: [hole] });
  const bar = (t0, t1, y0, y1) => K.box(t0, t1, 5.84, 5.9, y0, y1, M.black);
  for (const t of [-0.88, DOOR[0], DOOR[1]]) bar(t - 0.03, t + 0.03, t < DOOR[0] ? 2.13 : Y.sole, DOORTOP);
  bar(-0.88, DOOR[1], DOORTOP - 0.03, DOORTOP + 0.03); bar(-0.88, DOOR[0], 2.1, 2.15); bar(-0.42, -0.36, 2.13, DOORTOP);
  K.quad([[-0.88, 2.13, 5.865], [DOOR[0], 2.13, 5.865], [DOOR[0], DOORTOP, 5.865], [-0.88, DOORTOP, 5.865]], M.glass);
}

function hardtop(K, M, F, { FS, roofGrid, roofCells }) {
  const under = (s, f) => onRoof(-0.1)(s, f), ss = roofGrid(AFT, 5.87), cells = roofCells(ss, { helm: true });
  skin(K, ss, FS, under, M.gel, [0, -1, 0], cells);
  const edge = (pts) => K.band(pts.map(([s, f]) => onRoof(0)(s, f)), pts.map(([s, f]) => under(s, f)), M.gel2);
  edge(ss.map((s) => [s, 1])); edge(FS.map((f) => [AFT, f])); edge(ss.filter((s) => s <= CUT[1] + 1e-6).map((s) => [s, -1]));
  edge(FS.filter((f) => f <= fCut + 1e-6).map((f) => [CUT[1], f])); edge(ss.filter((s) => s >= CUT[1] - 1e-6 && s <= 5.63).map((s) => [s, fCut]));
  for (const [t, s] of [[0.1, 3.2], [1.5, 3.2], [-1.4, 3.2], [0.1, 4.7], [1.5, 4.7]]) K.box(t - 0.06, t + 0.06, s - 0.06, s + 0.06, roofY(t, s) - 0.125, roofY(t, s) - 0.105, M.lamp);

  // targa arches: a broad band that leaves the topside, spans the walkway and lands on the edge of the hardtop
  const tA = spline([[1.7, 3.83], [2.1, 3.79], [2.5, 3.62], [2.85, 3.28], [3.1, 2.86], [3.28, 2.45], [3.32, 2.33]]);
  const sF = spline([[1.7, 5.3], [1.85, 4.95], [2.3, 4.3], [2.8, 3.8], [3.2, 3.42], [3.32, 3.3]]), sB = spline([[1.7, 3.42], [1.82, 3.32], [2.1, 3.1], [2.6, 2.75], [3.0, 2.5], [3.32, 2.36]]);
  const ys = [1.8, 1.88, 2.0, 2.2, 2.4, 2.6, 2.8, 2.95, 3.08, 3.18, 3.26, 3.32], vs = [0, 0.25, 0.5, 0.75, 1];
  for (const sd of [-1, 1]) {
    // inner skin: 0.11 m in from the outer one, measured square to the curve
    const map = (d) => (y, v) => {
      const e = 0.01, a = tA(y + e) - tA(y - e), l = Math.hypot(a, 2 * e);
      return [sd * (tA(y) - (d * 2 * e) / l + 0.02), y + (d * a) / l, lerp(sB(y), sF(y), v)];
    };
    skin(K, ys, vs, map(0), M.gel, [sd, 0.4, 0]);
    skin(K, ys, vs, map(0.11), M.gel, [-sd, -0.4, 0]);
    for (const v of [0, 1]) K.band(ys.map((y) => map(0)(y, v)), ys.map((y) => map(0.11)(y, v)), F.archEdge || M.gel2);
  }
}

/** Solar frame carried aft of the hardtop, and panels on the coachroof. */
function solar(K, M, F) {
  const yF = (s) => lerp(3.78, 3.5, clamp((s - 0.95) / 1.55, 0, 1));
  for (const sd of [-1, 1]) plate(K, sd * 2.33, sd * 2.1, 0.95, 2.6, yF, 0.12, M.gel, M.gel);
  for (const [a, b] of [[0.95, 1.1], [1.56, 1.64], [2.08, 2.16], [2.45, 2.6]]) plate(K, -2.1, 2.1, a, b, yF, 0.09, M.gel, M.gel);
  for (const [a, b] of [[1.1, 1.56], [1.64, 2.08], [2.16, 2.45]]) for (const t of [-2.08, -0.69, 0.7]) plate(K, t, t + 1.38, a, b, (s) => yF(s) - 0.03, 0.03, M.solar, M.black);
  // coachroof panels (fitted as on the 2024 boat photographed)
  for (const [t0, t1, a, b] of [[0.05, 0.68, 6.2, 7.9], [-0.64, -0.01, 7.1, 7.9], [0.05, 0.68, 4.2, 5.6], [0.75, 1.38, 4.2, 5.6]]) {
    const q = (t, s) => [t, roofY(t, s) + 0.014, s]; K.quad([q(t0, a), q(t1, a), q(t1, b), q(t0, b)], M.solar, { face: [0, 1, 0] });
  }
}

/** Push a plan curve sideways (left of its direction). */
export const offset = (line, d) => line.map(([t, s], i) => {
  const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [t - ((b[1] - a[1]) * d) / l, s + ((b[0] - a[0]) * d) / l];
});
/** Smooth plan curve through points. */
export const curve = (pts, n = 14) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([t, s]) => new THREE.Vector3(t, 0, s)), false, 'centripetal');
  return c.getPoints(n).map((p) => [p.x, p.z]);
};

function cockpit(K, M, F) {
  const y = Y.sole, seat = y + 0.4, back = y + 0.76;
  const cushion = (poly, y0, th = 0.1) => K.prism(poly, y0, y0 + th, F.seat);
  const inset = (poly, d) => { const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cs = poly.reduce((a, p) => a + p[1], 0) / poly.length; return poly.map(([t, s]) => { const l = Math.hypot(t - cx, s - cs); return [t + ((cx - t) * d) / l, s + ((cs - s) * d) / l]; }); };

  // inboard faces of the side decks
  for (const sd of [-1, 1]) K.side(sd).wallU(2.15, 3.5, 5.87, y, sheer(4.5), -1, M.gel);

  // --- aft sunbed across the beam
  const bed = [[-1.9, 1.3], [-1.5, 1.13], [-1, 1.07], [0, 1.02], [1, 1.07], [1.5, 1.13], [1.9, 1.3], [2.03, 1.6], [1.9, 1.9], [1.6, 2.0], [1, 1.88], [0.5, 1.8], [0, 1.8], [-0.5, 1.8], [-1, 1.88], [-1.6, 2.0], [-1.9, 1.9], [-2.03, 1.6]];
  K.prism(bed, y, y + 0.42, M.gel); cushion(inset(bed, 0.05), y + 0.42, 0.09);
  for (const sd of [-1, 1]) K.pipe([[sd * 1.95, y, 1.2], [sd * 1.95, y + 0.78, 1.2], [sd * 1.55, y + 0.78, 1.0], [sd * 1.2, y + 0.78, 0.95], [sd * 1.2, y, 0.95]], 0.014, M.steel);

  // --- starboard: L-shaped settee with its moulded back, large table
  const inner = curve([[-0.13, 3.2], [0.3, 3.29], [0.7, 3.34], [1.1, 3.46], [1.4, 3.65], [1.58, 3.95], [1.65, 4.3], [1.65, 4.9]]);
  const outer = curve([[-0.13, 2.62], [0.4, 2.62], [1.0, 2.7], [1.6, 2.9], [1.95, 3.2], [2.1, 3.6], [2.14, 4.1], [2.14, 4.9]]);
  K.prism([...inner, ...outer.slice().reverse()], y, seat, M.gel);
  cushion([...inner, ...offset(outer, 0.14).reverse()], seat);
  K.prism([...offset(outer, 0.08), ...outer.slice().reverse()], seat, back, M.gel);               // moulding
  K.prism([...offset(outer, 0.2), ...offset(outer, 0.08).reverse()], seat + 0.08, back + 0.03, F.seat);
  table(K, M, [[0.05, 3.36], [-0.12, 3.52], [0, 3.85], [0.3, 4.3], [0.7, 4.6], [1.2, 4.78], [1.5, 4.78], [1.6, 4.6], [1.6, 4.0], [1.5, 3.75], [1.2, 3.55], [0.6, 3.4]], y + 0.74, [[0.5, 3.8], [1.15, 4.3]]);

  // --- port: curved settee and small table
  const pi = curve([[-0.87, 3.3], [-1.1, 3.37], [-1.35, 3.47], [-1.55, 3.65], [-1.66, 3.9], [-1.67, 4.48]], 10);
  const po = curve([[-0.97, 2.62], [-1.35, 2.7], [-1.7, 2.87], [-2.0, 3.2], [-2.12, 3.55], [-2.14, 3.95], [-2.14, 4.48]], 10);
  K.prism([...pi, ...po.slice().reverse()], y, seat, M.gel);
  cushion([...pi, ...offset(po, -0.14).reverse()], seat);
  K.prism([...offset(po, -0.08), ...po.slice().reverse()], seat, back, M.gel);
  K.prism([...offset(po, -0.2), ...offset(po, -0.08).reverse()], seat + 0.08, back + 0.03, F.seat);
  table(K, M, [[-1.62, 4.46], [-1.2, 4.3], [-1.0, 3.95], [-0.88, 3.45], [-0.95, 3.35], [-1.3, 3.5], [-1.6, 3.8], [-1.67, 4.1]], y + 0.7, [[-1.3, 3.9]]);
  for (const [t, s] of [[1.2, 2.82], [-1.3, 2.76]]) K.rod([t, back, s], [t, roofY(t, s) - 0.09, s], 0.035, M.steel, { seg: 14 });

  // --- starboard wing moulding sweeping up from the side deck to the hardtop
  const wing = [[5.87, 1.2], [4.9, 1.2], [4.9, 1.86], [5.2, 1.95], [5.45, 2.2], [5.6, 2.6], [5.7, 3.0], [5.76, 3.2], [5.87, 3.22]];
  for (const [t, f] of [[2.03, -1], [2.14, 1]]) panel(K, wing, [], (s, yy) => [t, yy, s], M.gel, [f, 0, 0]);
  K.band(wing.slice(1).map(([s, yy]) => [2.03, yy, s]), wing.slice(1).map(([s, yy]) => [2.14, yy, s]), M.gel2);
  K.pipe([[1.99, 2.1, 5.3], [1.99, 2.1, 5.8]], 0.014, M.steel);

  // --- wet bar with fridge under, against the bulkhead
  const barPoly = [[-0.92, 5.84], [0.08, 5.84], [0.08, 5.65], [-0.2, 5.37], [-0.92, 5.37]];
  K.prism(barPoly, y, y + 0.86, M.gel); K.prism(barPoly, y + 0.86, y + 0.9, M.counter);
  K.box(-0.84, -0.3, 5.355, 5.37, y + 0.1, y + 0.78, F.inox); K.box(-0.66, -0.48, 5.345, 5.355, y + 0.68, y + 0.71, M.black);
  // grating at the saloon door
  K.prism(roundPoly([[0.12, 5.22], [1.33, 5.22], [1.33, 5.84], [0.12, 5.84]], 0.12), y, y + 0.012, M.canvas, { walk: true });

}

/** Davits: flat curved arms, as drawn on the side profile. */
export function davits(K, M, F, line = [[1.3, 1.25], [1.14, 1.75], [0.95, 2.2], [0.65, 2.55], [0.25, 2.7], [-0.25, 2.72], [-0.7, 2.64]], t0 = 1.62) {  // [s, y], inner |t|
  for (const sd of [-1, 1]) {
    const mid = curve(line, 16);
    const taper = (i) => lerp(0.15, 0.06, i / 16);
    const edge = (k) => mid.map(([s, yy], i) => { const q = offset(mid, k * taper(i))[i]; return q; });
    const up = edge(1), dn = edge(-1), loop = [...up, ...dn.slice().reverse()];
    for (const [tt, f] of [[t0, -1], [t0 + 0.1, 1]]) panel(K, loop, [], (s, yy) => [sd * tt, yy, s], F.davit, [sd * f, 0, 0]);
    for (const e of [up, dn]) K.band(e.map(([s, yy]) => [sd * t0, yy, s]), e.map(([s, yy]) => [sd * (t0 + 0.1), yy, s]), F.davit);
  }
}

export function table(K, M, poly, y, legs) {
  K.prism(roundPoly(poly, 0.08, 2), y - 0.045, y, M.teak);
  for (const [t, s] of legs) { K.rod([t, Y.sole, s], [t, y - 0.045, s], 0.045, M.steel, { seg: 14 }); K.rod([t, Y.sole, s], [t, Y.sole + 0.02, s], 0.14, M.steel, { seg: 20 }); }
}

function helm(K, M, F, V) {
  const f = Y.helm, dk = sheer(5) - 0.01;
  // moulded base with two crescent steps up from the cockpit
  const nose = new THREE.CatmullRomCurve3([[-0.92, 5.35], [-1.12, 5.18], [-1.28, 4.85], [-1.65, 4.5]].map(([t, s]) => new THREE.Vector3(t, 0, s))).getPoints(10).map((p) => [p.x, p.z]);
  const bow = (d) => nose.map(([t, s], i) => { const k = Math.sin((Math.PI * (0.1 + 0.8 * (i / 10)))) * d; return [t + 0.72 * k, s - 0.69 * k]; });
  const base = (line) => [...line, [-2.13, 4.5], [-2.13, 5.62], [-0.92, 5.62]];
  K.prism(base(nose), Y.sole, f, M.gel, { walk: true });
  K.prism([[-2.12, 4.5], [-2.55, 4.5], [-2.55, 5.62], [-2.12, 5.62]], dk, f, M.gel);
  K.prism([...nose.map(([t, s]) => [t - 0.05, s + 0.05]), [-2.5, 4.55], [-2.5, 5.62], [-0.97, 5.62]], f, f + 0.008, F.deck, { walk: true });
  const rise = (f - Y.sole) / 3;
  [[0.56, 1], [0.28, 2]].forEach(([d, k]) => {
    const prev = k === 1 ? bow(0.28) : nose, poly = [...bow(d), ...prev.slice().reverse()];
    K.prism(poly, Y.sole, Y.sole + rise * k, M.gel, { walk: true });
    K.prism([...bow(d - 0.05).slice(1, -1), ...prev.map(([t, s]) => [t + 0.03, s - 0.03]).slice(1, -1).reverse()], Y.sole + rise * k, Y.sole + rise * k + 0.008, F.deck);
  });

  // console: one moulding rising out of the coachroof, with the dash let into its sloping face
  const prof = [[5.62, f], [5.62, 3.0], [5.72, 3.12], [6.08, 3.48], [6.2, 3.58], [6.7, 3.6], [6.95, 3.52]];
  const cols = [[null, 0], [-2.22, 0.75], [-2.05, 1], [-1.5, 1], [-1.15, 1], [-1.02, 0.8], [-0.95, 0]];
  const P = prof.map(([s, y]) => cols.map(([t, k]) => {
    const tt = t ?? -tSide(5.87, Math.min(y, 3.28)), b = roofY(Math.max(-HALF, tt), s);
    return new THREE.Vector3(tt, y > b ? b + (y - b) * k : y, -s);
  }));
  K.grid(P, M.gel2, { face: [0, 0.5, 1] });
  K.quad([[-0.95, f, 5.62], [-0.95, f, 5.87], [-0.95, V.bulkhead.cheek(5.87), 5.87], [-0.95, V.bulkhead.cheek(5.62), 5.62]], M.gel, { face: [1, 0, 0] });
  // upstand between the console and the edge of the roof opening
  const up = prof.slice(1, 5).map(([s, y]) => [s, y, roofY(CUT[0], s)]);
  K.band(up.map(([s, y, r]) => [CUT[0], Math.min(y, r), s]), up.map(([s, , r]) => [CUT[0], r, s]), M.gel2, { face: [-1, 0, 0] });
  V.dash((t0, t1, v0, v1, d, mat, screen) => { const q = (t, v) => [t, lerp(3.12, 3.48, v) + d * 0.7, lerp(5.72, 6.08, v) - d * 0.7]; K.quad([q(t0, v0), q(t1, v0), q(t1, v1), q(t0, v1)], mat, { face: [0, 0.7, 0.7], screen }); }, M, F);
  // winches on their pods either side of the wheel, rope clutches on the coaming
  for (const t of [-1.14, -2.26]) {
    K.rod([t, f, 5.56], [t, 3.12, 5.56], 0.17, M.gel, { seg: 20, r2: 0.15 });
    K.rod([t, 3.12, 5.56], [t, 3.3, 5.56], 0.11, M.black, { seg: 20, r2: 0.085 }); K.rod([t, 3.3, 5.56], [t, 3.33, 5.56], 0.095, M.steel, { seg: 20 });
  }
  for (const t of [-2.02, -1.2]) K.box(t - 0.13, t + 0.13, 6.2, 6.38, 3.58, 3.67, M.black);
  // wheel (800 mm, published)
  const hub = [-1.68, 3.0, 5.42];
  K.as('wheel', () => {
    K.add(new THREE.TorusGeometry(0.385, 0.016, 8, 44).rotateX(0.25).translate(hub[0], hub[1], -hub[2]), M.black);
    K.rod(hub, [hub[0], hub[1] - 0.05, 5.63], 0.03, M.black);
    for (const a of [0, 2.094, 4.189]) K.rod(hub, [hub[0] + 0.385 * Math.sin(a), hub[1] + 0.385 * Math.cos(a) * 0.97, hub[2] + 0.385 * Math.cos(a) * 0.25], 0.013, M.black);
  }, { at: hub, r: 0.385, tilt: 0.25 });
  // double seat on a steel frame
  for (const t of [-2.2, -1.25]) K.pipe([[t, f, 5.12], [t, f + 0.62, 5.12], [t, f + 0.62, 4.68], [t, f, 4.68]], 0.016, M.steel);
  K.rbox(-2.23, -1.22, 4.66, 5.14, f + 0.63, f + 0.73, F.seat, 0.04);
  K.pipe([[-2.2, f + 0.62, 4.68], [-2.2, f + 1.0, 4.62], [-1.25, f + 1.0, 4.62], [-1.25, f + 0.62, 4.68]], 0.016, M.steel);
  K.box(-2.12, -1.33, 4.72, 5.08, f + 0.02, f + 0.5, M.gel);
  V.helmTop(K, M, F);
  // rail between helm and side deck, leaving the forward end open
  K.pipe([[-2.5, f, 4.55], [-2.5, f + 0.72, 4.55], [-2.5, f + 0.72, 5.0], [-2.5, f, 5.0]], 0.014, M.steel);
}

/** Instruments on the helm console; put(t0, t1, v0, v1, lift, material, screen) lays a panel on its sloping face. */
function dash(put, M, F) {
  put(-2.0, -1.3, 0.04, 0.96, 0.006, F.charcoal); put(-1.9, -1.5, 0.1, 0.62, 0.014, M.appliance, 'chart');
  for (let i = 0; i < 4; i++) put(-1.95 + i * 0.16, -1.82 + i * 0.16, 0.7, 0.92, 0.014, M.appliance, 'num');
}

/** Over the helm: glass windscreen in a steel frame, and the folding bimini drawn on the builder's profile. */
function helmTop(K, M, F) {
  const f = Y.helm;
  const w0 = [[-2.3, 3.42, 6.3], [-2.12, 3.58, 6.75], [-1.65, 3.6, 6.88], [-1.1, 3.6, 6.82], [-0.92, 3.56, 6.35]];
  const w1 = [[-2.22, 4.02, 5.95], [-2.05, 4.06, 6.35], [-1.65, 4.08, 6.45], [-1.15, 4.08, 6.4], [-0.98, 4.04, 5.95]];
  K.band(w0, w1, M.glass); K.pipe(w0, 0.016, M.steel); K.pipe(w1, 0.018, M.steel); K.rod(w0[0], w1[0], 0.018, M.steel); K.rod(w0[4], w1[4], 0.018, M.steel);
  const bs = [4.0, 4.6, 5.2, 5.8, 6.35], bt = [-2.35, -2.1, -1.65, -1.2, -0.95];
  const by = (i, j) => [4.12, 4.2, 4.22, 4.18, 4.1][i] - [0.12, 0.03, 0, 0.03, 0.12][j];
  for (const [d, face] of [[0, 1], [-0.012, -1]]) K.grid(bs.map((s, i) => bt.map((t, j) => new THREE.Vector3(t, by(i, j) + d, -s))), M.canvas, { face: [0, face, 0] });
  for (const [s, i] of [[4.0, 0], [5.2, 2]]) K.pipe([[-2.38, s < 4.1 ? 3.45 : f, s < 4.1 ? 3.95 : 4.55], ...bt.map((t, j) => [t, by(i, j) - 0.02, s]), [-0.93, 3.52, s < 4.1 ? 3.95 : 4.5]], 0.013, M.steel);
}

function foredeck(K, M) {
  // raised lounge recessed between the arms, with flush locker lids
  const y = Y.lounge, base = mirror([[0, 12.02], [0.8, 11.98], [1.35, 11.85], [1.68, 11.6], [1.77, 11.2], [1.77, 10.6], [1.71, 10.02]]);
  const topL = mirror([[0, 11.9], [0.78, 11.86], [1.3, 11.74], [1.62, 11.52], [1.765, 11.18], [1.765, 10.6], [1.705, 10.02]]);
  K.band(base.map(([t, s]) => [t, 1.76, s]), topL.map(([t, s]) => [t, y, s]), M.gel2);
  K.prism(topL, y - 0.05, y, M.gel, { walk: true });
  K.prism(base, 1.72, sheer(12) - 0.008, M.gel, { walk: true });          // deck beneath its sloping edge, so the step up is continuous
  const lid = (t0, t1, s0, s1, yy) => { K.box(t0 - 0.008, t1 + 0.008, s0 - 0.008, s1 + 0.008, yy - 0.02, yy + 0.002, M.alu); K.box(t0, t1, s0, s1, yy, yy + 0.007, M.nonskid); };
  for (const [a, b, c, d] of [[-1.5, -0.8, 10.45, 11.2], [-0.7, -0.05, 10.45, 11.6], [0.05, 0.7, 10.45, 11.6], [0.8, 1.5, 10.45, 11.2]]) lid(a, b, c, d, y);
  for (const [a, b, c, d] of [[-1.6, -0.5, 12.3, 13.3], [0.5, 1.6, 12.3, 13.3], [-0.4, 0.4, 12.6, 13.6]]) lid(a, b, c, d, sheer(12.8));
  K.box(-0.12, 0.12, 13.75, 14.15, sheer(14), sheer(14) + 0.16, M.steel);   // windlass

  for (const sd of [-1, 1]) {
    for (const [t, s, w] of [[3.0, 13.35, 0.46]]) { // wet locker; the cabin hatches are in hull.js
      K.side(sd).prism(roundPoly([[t - w / 2, s - w / 2], [t + w / 2, s - w / 2], [t + w / 2, s + w / 2], [t - w / 2, s + w / 2]], 0.06), sheer(s) - 0.03, sheer(s) + 0.022, M.darkGlass);
    }
    for (const s of [2.95, 8.3, 13.9]) K.box(sd * (Do(s) - 0.12), sd * (Do(s) - 0.07), s - 0.14, s + 0.14, sheer(s), sheer(s) + 0.06, M.steel); // cleats
  }
}

function rig(K, M, F) {
  const foot = [0, roofY(0, 9.95), 9.95], head = [0, 24, 8.6];              // air draft 24 m, published; rake traced
  const at = (h) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, lerp(foot[2], head[2], f)]; };
  K.rod(foot, head, 0.14, M.alu, { seg: 18, r2: 0.1 });
  K.box(-0.2, 0.2, 9.74, 10.14, foot[1] - 0.03, foot[1] + 0.04, M.alu);
  // deep furling boom with the mainsail rolled inside it, on a rigid vang
  const boom = [[0, 4.55, 9.62], [0, 5.1, 2.0]];
  const bm = (f, dy) => [0, lerp(boom[0][1], boom[1][1], f) + dy, lerp(boom[0][2], boom[1][2], f)];
  K.as('boom', () => {
    K.rod(bm(0.02, -0.1), bm(1, -0.1), 0.15, F.boom, { seg: 18 }); K.rod(bm(0.02, 0.08), bm(1, 0.08), 0.17, F.boom, { seg: 18 });
  });
  K.as('mainStow', () => {
    K.quad([[0, 4.85, 9.75], [0, 6.3, 9.7], [0, 5.1, 8.5], [0, 4.85, 8.5]], M.canvas); K.quad([[0.004, 4.85, 9.75], [0.004, 5.1, 8.5], [0.004, 6.3, 9.7], [0.004, 4.85, 8.5]], M.canvas);
  });
  K.as('boom', () => {
    K.rod([0, 3.45, 9.85], bm(0.22, -0.2), 0.04, M.alu);
  });
  for (const sd of [-1, 1]) {
    const plateAt = [sd * (Do(8.35) - 0.06), sheer(8.35) + 0.03, 8.35], root = at(13.4), tip = [sd * 1.35, 13.5, root[2] - 0.55];
    K.rod(root, tip, 0.035, M.alu);
    K.rod(plateAt, tip, 0.006, M.steel); K.rod(tip, at(22.6), 0.006, M.steel); K.rod(plateAt, at(13.2), 0.006, M.steel);
    K.as('mainStow', () => {
      K.rod([sd * 0.1, 5.1, 2.1], [sd * 0.5, roofY(0.5, 2.75) + 0.05, 2.75], 0.007, M.rope);                              // mainsheet
    });
  }
  K.box(-1.2, 1.2, 2.7, 2.8, roofY(0.6, 2.75), roofY(0.6, 2.75) + 0.07, M.black);                                        // traveller
  // three headsails rolled on their stays: jib, genoa, and the light-wind sail on the sprit
  const deck = sheer(14.6);
  for (const [s, y0, h, r] of [[14.35, deck + 0.35, 19.6, 0.055], [14.98, deck + 0.4, 20.9, 0.07], [15.85, 1.95, 22.4, 0.05]]) {
    const tack = [0, y0, s], top = at(h), al = (f) => tack.map((v, i) => lerp(v, top[i], f));
    K.rod([0, s > 15.5 ? 1.75 : deck, s + 0.01], tack, 0.012, M.steel); K.rod(tack, top, 0.005, M.steel);
    K.rod(al(0), al(0.01), r + 0.035, M.black, { seg: 14 }); K.as(s < 14.5 ? 'jibStow_jib' : s < 15.5 ? 'jibStow_genoa' : 'jibStow_code65', () => { K.rod(al(0.015), al(0.95), r, M.canvas, { seg: 12, r2: r * 0.6 }); });
  }
  for (const sd of [-1, 1]) K.rod([sd * 0.42, 1.7, 15.12], [0, 2.75, 15.45], 0.022, M.steel);                             // steel tripod over the bow roller
  K.rod([0, 2.75, 15.45], [0, 1.78, 15.9], 0.016, M.steel);
}
