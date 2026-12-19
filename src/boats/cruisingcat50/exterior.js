// Coachroof and glazing, targa arches, hardtop, cockpit, helm, foredeck lounge and rig.
// Plan positions are traced from the builder's three-cabin plan and heights from the side profile;
// shapes were then checked against the builder's Cruising cat 50 renders and photos of a 2024 boat.
// ../cruisingcat54 uses this file too, replacing the parts listed in Cruising cat 50 below.

import * as THREE from 'three';
import { Y, NOSE, sheer, Do, tBase, tSide, tEdge, tArm, yEdge, yCrown, winLo, winHi, roofY, ceilY, sFront, spline, lerp, clamp, smooth } from './lines.js';
import { range, uniq, mirror, roundPoly, rectOutline, panel, skin, fence, stripWall } from './util.js';
import { helm, dash, helmTop } from './helm.js';
import { rigging } from './rigging.js';
import { fittings } from './parts.js';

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
/** Uprights of the side glass [s]; they lean, with the top LEAN further aft than the foot (the example boat, photos 5 and 6). */
export const POSTS = [7.6, 8.95], LEAN = 0.3;
/** Leaning version of a surface map (s, y): k(s) fades the lean out where it has to meet an upright edge. */
export const leaning = (map, k) => (s, y) => map(s + LEAN * k(s) * (0.5 - clamp((y - winLo(s)) / Math.max(0.05, winHi(s) - winLo(s)), -0.2, 1.2)), y);

/** Thin plate in the fore-and-aft plane whose height varies with s. */
export function plate(K, t0, t1, s0, s1, yF, th, top, mat) {
  const ss = range(s0, s1, 0.3), r = (t, d) => ss.map((s) => [t, yF(s) - d, s]);
  K.band(r(t0, 0), r(t1, 0), top, { face: [0, 1, 0] }); K.band(r(t0, th), r(t1, th), mat, { face: [0, -1, 0] });
  K.band(r(t0, 0), r(t0, th), mat, { face: [Math.sign(t0 - t1), 0, 0] }); K.band(r(t1, 0), r(t1, th), mat, { face: [Math.sign(t1 - t0), 0, 0] });
  for (const [s, f] of [[s0, 1], [s1, -1]]) K.quad([[t0, yF(s), s], [t1, yF(s), s], [t1, yF(s) - th, s], [t0, yF(s) - th, s]], mat, { face: [0, 0, f] });
}

/** The parts of the exterior that another boat may replace. */
const CAT50 = {
  roof: ROOF, solar, davits, dash, helmTop,
  rig: (K, M, F, X) => rigging(K, M, F, X, { foot: 9.95, r: 0.14, spar: M.alu, boom: { a: [4.55, 9.62], b: [5.1, 2.0], h: 0.25 }, head: 1.15, vang: [[3.5, 9.74], [4.47, 8.1]], horse: 2.75 }),
  // saloon bulkhead: half-width below the side decks, outline of its top edge (kept below the sloping helm console to
  // port), and the cheek of the console beside it
  bulkhead: {
    half: 2.05, ts: [-HALF, -1.6, -0.953, ...range(-0.952, HALF, 0.27)], cheek: (s) => roofY(-0.95, s) - 0.004,
    top: (t) => Math.min(roofY(t, 5.87) - 0.06, t < -0.9525 ? 3.2 : 9),
  },
};

export function buildExterior(K, M, F, variant = {}) {
  const V = { ...CAT50, ...variant }, X = fittings(K, M, F);
  coachroof(K, M, F, X, V);
  hardtop(K, M, F, X, V.roof);
  V.solar(K, M, F, X);
  cockpit(K, M, F, X);
  V.davits(K, M, F, X);
  helm(K, M, F, X, V);
  foredeck(K, M, F, X);
  V.rig(K, M, F, X);
}

function coachroof(K, M, F, X, V) {
  const { HATCHES, FS, roofGrid, roofCells } = V.roof;
  for (const sd of [-1, 1]) {
    const side = (d) => (s, y) => [sd * (tSide(s, y) + d), y, s];
    // sides from the deck to the roof edge, with one long fish-shaped opening
    const s0 = sd < 0 ? 5.62 : 5.87;
    stripWall(K, s0, 12, (s) => sheer(s) - 0.03, yEdge, [{ a: GLASS[0], b: GLASS[1], lo: winLo, hi: winHi }], side(0), M.gel, [sd, 0, 0]);
    const k = (s) => smooth(6.5, 7.4, s) * (1 - smooth(10.6, 11.3, s)), on = (s, f) => { const s2 = s + LEAN * k(s) * (0.5 - f); return [s2, lerp(winLo(s2), winHi(s2), f)]; };
    const pane = (a, b, mat) => skin(K, range(a, b, 0.22), [-0.04, 0.5, 1.04], (s, f) => side(-0.015)(...on(s, f)), mat, [sd, 0, 0]);
    K.window(() => pane(GLASS[0], SPLIT, M.glass)); pane(SPLIT, GLASS[1], M.darkGlass);
    for (const s of [...POSTS, SPLIT]) X.tube([0, 0.5, 1].map((f) => side(-0.004)(...on(s, f))), s === SPLIT ? 0.02 : 0.016, s === SPLIT ? M.black : M.steel, { seg: 6 });
    const rim = range(GLASS[0] + 0.06, GLASS[1] - 0.1, 0.25); for (const h of [winLo, winHi]) X.tube(rim.map((s) => side(-0.006)(s, h(s))), 0.009, 'black', { seg: 5 });     // seal round the glass
    // arms carrying the roof edge forward beside the lounge
    const as = range(10.0, 12, 0.25);
    K.band(as.map((s) => [sd * tEdge(s), yEdge(s), s]), as.map((s) => [sd * tArm(s), Math.max(1.8, yEdge(s)), s]), M.gel, { face: [0, 1, 0] });
    fence(K, as.map((s) => [sd * tArm(s), s]), 1.78, (s) => Math.max(1.8, yEdge(s)), M.gel2);
    K.quad([[sd * tEdge(12), 1.82, 12], [sd * tArm(12), 1.82, 12], [sd * tArm(12), 1.77, 12], [sd * tBase(12), 1.77, 12]], M.gel2);
    // black backing behind the glass forward of the saloon
    K.band(range(SPLIT, 11.4, 0.27).map((s) => side(-0.07)(s, 2.0)), range(SPLIT, 11.4, 0.27).map((s) => side(-0.07)(s, yEdge(s) - 0.03)), M.black, { face: [sd, 0, 0] });
    // rounded edges, which also close the joints between the skins
    X.tube(range(sd < 0 ? 6.95 : 5.87, 12, 0.35).map((s) => [sd * tEdge(s), yEdge(s), s]), 0.013, M.gel, { seg: 6 }); X.tube(range(sheer(s0), yEdge(s0), 0.5).map((y) => side(0)(s0, y)), 0.014, M.gel, { seg: 6 });
    X.tube(range(9.95, 12, 0.3).map((s) => [sd * tArm(s), Math.max(1.8, yEdge(s)), s]), 0.012, M.gel, { seg: 6 });
    // grab rail along the roof edge
    const gr = (s, h) => [sd * (tEdge(s) - 0.12), roofY(tEdge(s) - 0.12, s) + h, s];
    X.tube([gr(7.15, 0), gr(7.2, 0.1), ...range(7.6, 9.2, 0.4).map((s) => gr(s, 0.1)), gr(9.6, 0.1), gr(9.65, 0)], 0.014, M.steel, { bend: 0.07, n: 2, seg: 8 });
    for (const s of [7.15, 8.4, 9.65]) { K.rod(gr(s, 0), gr(s, 0.1), 0.011, M.steel); X.lathe(gr(s, -0.002), [0, 1, 0], [[0.032, 0], [0.03, 0.007], [0.015, 0.012]], M.steel, 10); }
    // raised line moulded into the roof inside its edge, filler cap on the arm
    X.tube(range(sd < 0 ? 7.1 : 2.7, 10.1, 0.4).map((s) => onRoof(-0.001)(s, sd * 0.955)), 0.012, M.gel, { seg: 6 });
    X.filler(X.frame([sd * 2.0, Math.max(1.8, yEdge(11.1)) + 0.002, 11.1], [sd * 0.12, 1, -0.52]));
  }

  // roof, from the aft edge of the hardtop to the windscreen
  const ss = roofGrid(AFT, 10.2);
  skin(K, ss, FS, onRoof(0), M.gel, [0, 1, 0], { ...roofCells(ss, { helm: true }), walk: true });
  for (const [f0, f1, a, b] of HATCHES) {
    const g = (f, s, d) => { const [t, y] = onRoof(d)(s, f); return [t, y, s]; };
    K.window(() => K.quad([g(f0, a, 0.012), g(f1, a, 0.012), g(f1, b, 0.012), g(f0, b, 0.012)], M.glass));
    const loop = [[f0, a], [f1, a], [f1, b], [f0, b], [f0, a]];
    K.band(loop.map(([f, s]) => onRoof(0.012)(s, f)), loop.map(([f, s]) => onCeil(s, f)), M.gel2);
    X.tube(loop.slice(0, 4).map(([f, s]) => onRoof(0.012)(s, f)), 0.02, F.hatchRim, { seg: 6, closed: true });
    for (const s of [a + 0.14, b - 0.14]) { const [t, y] = onRoof(0.012)(s, lerp(f0, f1, f0 < 0 ? 0.86 : 0.14)); X.lathe([t, y, s], [0, 1, 0], [[0.026, 0], [0.026, 0.008], [0.001, 0.01]], 'black', 10); }
    X.beam(...[0.3, 0.7].map((f) => onRoof(0.018)(b + 0.028, lerp(f0, f1, f))), 0.03, 0.022, F.hatchRim);                          // hinge
  }

  // front: windscreen in two panes either side of the mast column, under the lip of the roof
  const front = (d) => (t, y) => [t, y, sFront(t) + d], ts = range(-1.74, 1.74, 0.174);
  const top = (t) => roofY(t, 10.15) - 0.01;
  panel(K, rectOutline(ts, 2.05, top), PANES, front(0), M.gel, [0, 0, -1]);
  for (const p of PANES) K.window(() => panel(K, p, [], front(-0.01), M.glass, [0, 0, -1]));
  const rs = FS.filter((f) => Math.abs(f) < 0.8);
  K.band(rs.map((f) => onRoof(0)(10.2, f)), rs.map((f) => onRoof(-0.09)(10.2, f)), M.gel, { face: [0, 0, -1] });
  X.soft([[-0.2, 10.12], [0.2, 10.12], [0.15, 10.32], [-0.15, 10.32]], Y.lounge, 3.0, M.gel, 0.03);
  // opening port in each windscreen pane, and the seal round the glass (the example boat, photos 14 and 16)
  for (const p of PANES) X.tube(p.map(([t, y]) => front(0.002)(t, y)), 0.009, 'black', { seg: 5, closed: true });
  for (const sd of [-1, 1]) { const t = sd * 0.6, L = X.frame([t, 2.49, sFront(t) + 0.0], [0, 0, -1]); L.ring(0, 0, 0, 0.155, 0.013, 'black', { sx: 1.65, sy: 1, seg: 30, rs: 6 }); for (const x of [-0.12, 0.12]) L.box(x - 0.02, x + 0.02, -0.155, -0.12, -0.035, -0.008, 'black', 0.005); }

  // main bulkhead: sliding door to starboard, sliding window over the wet bar to port of it
  const { half: bh, top: yT, ts: bt } = V.bulkhead;
  const hole = [[-0.88, 2.13], [DOOR[0], 2.13], [DOOR[0], Y.sole + 0.02], [DOOR[1], Y.sole + 0.02], [DOOR[1], DOORTOP], [-0.88, DOORTOP]];
  const low = sheer(5.87) - 0.03, out = tSide(5.87, low) - 0.01;    // the outer parts start just below the side decks
  K.sheet(5.87, [[-bh, Y.sole], [bh, Y.sole], [bh, low], [out, low], ...bt.slice().reverse().map((t) => [t * 0.998, yT(t)]), [-out, low], [-bh, low]], M.gel2, { holes: [hole] });
  const bar = (t0, t1, y0, y1) => K.box(t0, t1, 5.84, 5.9, y0, y1, M.black);
  for (const t of [-0.88, DOOR[0], DOOR[1]]) bar(t - 0.03, t + 0.03, t < DOOR[0] ? 2.13 : Y.sole, DOORTOP);
  bar(-0.88, DOOR[1], DOORTOP - 0.03, DOORTOP + 0.03); bar(-0.88, DOOR[0], 2.1, 2.15); bar(-0.42, -0.36, 2.13, DOORTOP);
  K.window(() => K.quad([[-0.88, 2.13, 5.865], [DOOR[0], 2.13, 5.865], [DOOR[0], DOORTOP, 5.865], [-0.88, DOORTOP, 5.865]], M.glass));
  // the door's two leaves slid back to starboard, dark glass in black frames, with their track and sill
  K.shut(() => K.leaves(5.85, DOOR[0], DOOR[1], Y.sole + 0.014, DOORTOP, 2, M.black), [(DOOR[0] + DOOR[1]) / 2, Y.sole, 5.87]);
  K.ajar(() => { for (const [s, t0] of [[5.825, 1.39], [5.79, 1.365]]) {
    const L = X.frame([t0, Y.sole + 0.02, s], [0, 0, 1]), w = 0.62, h = DOORTOP - Y.sole - 0.05;
    for (const [x0, x1, y0, y1] of [[0, 0.045, 0, h], [w - 0.045, w, 0, h], [0.045, w - 0.045, 0, 0.07], [0.045, w - 0.045, h - 0.05, h]]) L.box(x0, x1, y0, y1, -0.014, 0.014, 'black');
    L.quad(0.045, w - 0.045, 0.07, h - 0.05, 0, M.darkGlass);
    if (t0 < 1.38) { L.disc(0.023, 0.95, 0.014, 0.02, 0.016, M.steel, { sy: 2.6, seg: 14 }); L.box(0.014, 0.032, 0.92, 0.98, 0.018, 0.026, 'mid', 0.003); }
  } });
  for (const s of [5.79, 5.825]) K.box(DOOR[0], 2.0, s - 0.018, s + 0.018, DOORTOP - 0.02, DOORTOP + 0.02, M.black);
  K.box(DOOR[0] + 0.03, DOOR[1] - 0.03, 5.83, 5.91, Y.sole, Y.sole + 0.014, M.alu, { walk: true });
}

function hardtop(K, M, F, X, { FS, roofGrid, roofCells }) {
  const under = (s, f) => onRoof(-0.1)(s, f), ss = roofGrid(AFT, 5.87), cells = roofCells(ss, { helm: true });
  skin(K, ss, FS, under, M.gel, [0, -1, 0], cells);
  const edge = (pts) => K.band(pts.map(([s, f]) => onRoof(0)(s, f)), pts.map(([s, f]) => under(s, f)), M.gel2);
  edge(ss.map((s) => [s, 1])); edge(FS.map((f) => [AFT, f])); edge(ss.filter((s) => s <= CUT[1] + 1e-6).map((s) => [s, -1]));
  edge(FS.filter((f) => f <= fCut + 1e-6).map((f) => [CUT[1], f])); edge(ss.filter((s) => s >= CUT[1] - 1e-6 && s <= 5.63).map((s) => [s, fCut]));
  const low = (t, s, d = 0.102) => [t, roofY(t, s) - d, s], DN = [0, -1, 0];
  for (const [t, s] of [[0.1, 3.2], [1.5, 3.2], [-1.4, 3.2], [0.1, 4.7], [1.5, 4.7], [0.75, 5.4], [-0.45, 5.4]]) X.downlight(low(t, s, 0.1));
  for (const [t, s] of [[-0.7, 3.9], [2.0, 3.9], [0.75, 2.75]]) { X.speaker(X.frame(low(t, s, 0.1), DN, [0, 0, -1]), 0, 0); }
  // joints between the lining panels
  const line = (pts, w) => X.ink((m) => K.band(pts.map(([t, s]) => low(t - w[0], s - w[1])), pts.map(([t, s]) => low(t + w[0], s + w[1])), m, { face: DN }), 'joint');
  for (const s of [3.45, 4.15, 5.05]) line(range(s > CUT[1] ? CUT[0] + 0.06 : -2.2, 2.2, 0.22).map((t) => [t, s]), [0, 0.003]);
  for (const t of [-0.75, 0.4, 1.75]) line(range(2.6, 5.8, 0.4).map((s) => [t, s]), [0.003, 0]);
  // side curtains rolled up along the aft edge, held by straps
  const roll = range(-2.15, 2.15, 0.215).map((t) => low(t, AFT + 0.16, 0.155)); X.tube(roll, 0.052, F.cover, { seg: 9 });
  for (let i = 1; i < roll.length; i += 3) X.lathe([roll[i][0] - 0.012, roll[i][1], roll[i][2]], [1, 0, 0], [[0.055, 0], [0.055, 0.024]], 'dark', 10);
  X.tube([[0.72, 3.3, 5.8], [0.72, 3.22, 5.8], [1.28, 3.22, 5.8], [1.28, 3.3, 5.8]], 0.013, M.steel, { bend: 0.05 });               // hand rail over the door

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
    for (const v of [0.02, 0.98]) X.tube(ys.map((y) => map(0.002)(y, v)), 0.008, F.archEdge || M.gel, { seg: 5 });                  // softened edge
    { const q = map(0.11)(2.98, 0.72), L = X.frame(q, [-sd * 0.8, -0.6, 0]); L.box(-0.05, 0.05, -0.035, 0.035, -0.002, 0.04, 'black', 0.012); L.quad(-0.04, 0.04, -0.026, 0.026, 0.0405, M.lamp); } // deck light
    X.tube([map(0.11)(2.0, 0.9), [sd * 3.5, 2.06, sF(2.0) - 0.02], [sd * 3.36, 2.6, sF(2.6) - 0.06], map(0.11)(2.66, 0.9)], 0.013, M.steel, { bend: 0.06, seg: 7 });                           // hand rail up the inside of the arch
  }
}

/** Solar frame carried aft of the hardtop, and panels on the coachroof. */
function solar(K, M, F, X) {
  const yF = (s) => lerp(3.78, 3.5, clamp((s - 0.95) / 1.55, 0, 1));
  for (const sd of [-1, 1]) plate(K, sd * 2.33, sd * 2.1, 0.95, 2.6, yF, 0.12, M.gel, M.gel);
  for (const [a, b] of [[0.95, 1.1], [1.56, 1.64], [2.08, 2.16], [2.45, 2.6]]) plate(K, -2.1, 2.1, a, b, yF, 0.09, M.gel, M.gel);
  for (const [a, b] of [[1.1, 1.56], [1.64, 2.08], [2.16, 2.45]]) for (const t of [-2.08, -0.69, 0.7]) plate(K, t, t + 1.38, a, b, (s) => yF(s) - 0.03, 0.03, M.solar, M.black);
  // lining panels let into the underside, with lights (the example boat, photo 13)
  for (const [a, b] of [[1.1, 1.56], [1.64, 2.08]]) for (const t of [-2.08, -0.69, 0.7]) { const L = X.frame([t + 0.69, yF((a + b) / 2) - 0.072, (a + b) / 2], [0, -1, -0.18], [0, 0, -1]); L.box(-0.66, 0.66, -0.19, 0.19, 0, 0.008, 'boom', 0.004); }
  for (const t of [-1.4, 0, 1.4]) X.downlight([t, yF(1.6) - 0.091, 1.6], [0, -1, -0.18]);
  for (const sd of [-1, 1]) X.tube([[sd * 2.36, yF(1.05) - 0.06, 0.98], [sd * 2.36, yF(1.8) - 0.06, 1.8], [sd * 2.36, yF(2.55) - 0.06, 2.55]], 0.014, M.gel, { seg: 6 });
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

/** Part of a plan outline between two values of t. */
const clipT = (poly, t0, t1) => [[t0, 1], [t1, -1]].reduce((P, [c, k]) => P.flatMap((p, i) => {
  const q = P[(i + 1) % P.length], a = (p[0] - c) * k, b = (q[0] - c) * k, x = [c, lerp(p[1], q[1], a / (a - b))];
  return a >= 0 ? (b >= 0 ? [p] : [p, x]) : b >= 0 ? [x] : [];
}).filter((p, i, A) => Math.hypot(p[0] - A[(i + 1) % A.length][0], p[1] - A[(i + 1) % A.length][1]) > 1e-4), poly);
const shrink = (poly, d) => { const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cs = poly.reduce((a, p) => a + p[1], 0) / poly.length; return poly.map(([t, s]) => { const l = Math.hypot(t - cx, s - cs); return [t + ((cx - t) * d) / l, s + ((cs - s) * d) / l]; }); };

function cockpit(K, M, F, X) {
  const y = Y.sole, seat = y + 0.4, back = y + 0.76, UP = [0, 1, 0];

  // inboard faces of the side decks
  for (const sd of [-1, 1]) K.side(sd).wallU(2.15, 3.5, 5.87, y, sheer(4.5), -1, M.gel);

  // --- aft sunbed across the beam, its cushion in four pieces
  const bed = [[-1.9, 1.3], [-1.5, 1.13], [-1, 1.07], [0, 1.02], [1, 1.07], [1.5, 1.13], [1.9, 1.3], [2.03, 1.6], [1.9, 1.9], [1.6, 2.0], [1, 1.88], [0.5, 1.8], [0, 1.8], [-0.5, 1.8], [-1, 1.88], [-1.6, 2.0], [-1.9, 1.9], [-2.03, 1.6]];
  K.prism(shrink(bed, 0.03), y, y + 0.07, F.charcoal); X.soft(bed, y + 0.07, y + 0.42, M.gel, 0.03);
  for (const [a, b] of [[-2.1, -1.005], [-0.995, -0.005], [0.005, 0.995], [1.005, 2.1]]) X.soft(clipT(shrink(bed, 0.05), a, b), y + 0.42, y + 0.53, F.seat, 0.035);
  for (const sd of [-1, 1]) {
    X.tube([[sd * 1.95, y, 1.22], [sd * 1.95, y + 0.78, 1.22], [sd * 1.55, y + 0.78, 1.02], [sd * 1.2, y + 0.78, 0.97], [sd * 1.2, y, 0.97]], 0.014, M.steel, { bend: 0.12, n: 3, seg: 8 });
    X.tube([[sd * 1.95, y + 0.6, 1.22], [sd * 1.55, y + 0.6, 1.02], [sd * 1.2, y + 0.6, 0.97]], 0.01, M.steel);
  }
  // locker doors in its front
  for (const c of [-0.52, 0.52]) { const L = X.frame([c, y + 0.245, 1.815], [c * 0.1, 0, -1]); L.box(-0.42, 0.42, -0.13, 0.13, 0, 0.012, M.gel, 0.008); X.latch(L.sub(0.3, 0.07, 0.012, [c * 0.1, 0, -1])); X.latch(L.sub(-0.3, 0.07, 0.012, [c * 0.1, 0, -1])); }

  // settees: moulded base, seat cushions, padded back against its moulding, all in separate lengths
  const settee = (inn, out, side, cuts) => {
    K.prism([...offset(inn, side * 0.05), ...out.slice().reverse()], y, y + 0.06, F.charcoal); K.prism([...inn, ...out.slice().reverse()], y + 0.06, seat, M.gel);
    K.prism([...offset(out, side * 0.08), ...out.slice().reverse()], seat, back, M.gel); X.tube(offset(out, side * 0.04).map(([t, s]) => [t, back, s]), 0.04, M.gel, { seg: 8 });
    const bk = offset(out, side * 0.14), b0 = offset(out, side * 0.21), b1 = offset(out, side * 0.085), piece = (l, a, b, trim = 0.006) => { const p = l.slice(a, b + 1), e = (u, v) => { const d = Math.hypot(v[0] - u[0], v[1] - u[1]); return [u[0] + ((v[0] - u[0]) * trim) / d, u[1] + ((v[1] - u[1]) * trim) / d]; }; return [e(p[0], p[1]), ...p.slice(1, -1), e(p[p.length - 1], p[p.length - 2])]; };
    for (let i = 0; i < cuts.length - 1; i++) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      X.soft([...piece(inn, a, b), ...piece(bk, a, b).reverse()], seat, seat + 0.12, F.seat, 0.03);
      X.soft([...piece(b0, a, b), ...piece(b1, a, b).reverse()], seat + 0.13, back + 0.05, F.seat, 0.035);
      // a light and a vent in the riser below
      const m = (a + b) >> 1, p = inn[m], q = inn[Math.min(inn.length - 1, m + 1)], o = inn[Math.max(0, m - 1)], n = [-(q[1] - o[1]) * side, 0, -(q[0] - o[0]) * side];              // square to the riser, into the cockpit
      const L = X.frame([p[0], y + 0.24, p[1]], n); if (i % 2) L.disc(0, 0, 0, 0.008, 0.022, M.steel, { seg: 10 }); else { L.box(-0.09, 0.09, -0.028, 0.028, -0.004, 0.005, 'plastic', 0.003); L.print(-0.08, 0.08, -0.021, 0.021, 0.0065, 'louvre'); }
    }
  };
  // --- starboard: L-shaped settee with its moulded back, large table
  const inner = curve([[-0.13, 3.2], [0.3, 3.29], [0.7, 3.34], [1.1, 3.46], [1.4, 3.65], [1.58, 3.95], [1.65, 4.3], [1.65, 4.9]]);
  const outer = curve([[-0.13, 2.62], [0.4, 2.62], [1.0, 2.7], [1.6, 2.9], [1.95, 3.2], [2.1, 3.6], [2.14, 4.1], [2.14, 4.9]]);
  settee(inner, outer, 1, [0, 4, 8, 11, 14]);
  table(K, M, F, X, [[0.05, 3.36], [-0.12, 3.52], [0, 3.85], [0.3, 4.3], [0.7, 4.6], [1.2, 4.78], [1.5, 4.78], [1.6, 4.6], [1.6, 4.0], [1.5, 3.75], [1.2, 3.55], [0.6, 3.4]], y + 0.74, [[0.5, 3.8], [1.15, 4.3]], true);

  // --- port: curved settee and small table
  const pi = curve([[-0.87, 3.3], [-1.1, 3.37], [-1.35, 3.47], [-1.55, 3.65], [-1.66, 3.9], [-1.67, 4.48]], 10);
  const po = curve([[-0.97, 2.62], [-1.35, 2.7], [-1.7, 2.87], [-2.0, 3.2], [-2.12, 3.55], [-2.14, 3.95], [-2.14, 4.48]], 10);
  settee(pi, po, -1, [0, 4, 7, 10]);
  table(K, M, F, X, [[-1.62, 4.46], [-1.2, 4.3], [-1.0, 3.95], [-0.88, 3.45], [-0.95, 3.35], [-1.3, 3.5], [-1.6, 3.8], [-1.67, 4.1]], y + 0.7, [[-1.3, 3.9]]);
  for (const [t, s] of [[1.2, 2.82], [-1.3, 2.76]]) { K.rod([t, back, s], [t, roofY(t, s) - 0.09, s], 0.035, M.steel, { seg: 14 }); for (const [h, d] of [[back, 1], [roofY(t, s) - 0.1, -1]]) X.lathe([t, h, s], [0, d, 0], [[0.07, 0], [0.068, 0.01], [0.04, 0.018]], M.steel, 16); }

  // --- starboard wing moulding sweeping up from the side deck to the hardtop
  const wing = [[5.87, 1.2], [4.9, 1.2], [4.9, 1.86], [5.2, 1.95], [5.45, 2.2], [5.6, 2.6], [5.7, 3.0], [5.76, 3.2], [5.87, 3.22]];
  for (const [t, f] of [[2.03, -1], [2.14, 1]]) panel(K, wing, [], (s, yy) => [t, yy, s], M.gel, [f, 0, 0]);
  K.band(wing.slice(1).map(([s, yy]) => [2.03, yy, s]), wing.slice(1).map(([s, yy]) => [2.14, yy, s]), M.gel2);
  for (const t of [2.035, 2.135]) X.tube(wing.slice(2).map(([s, yy]) => [t, yy - 0.003, s + 0.002]), 0.008, M.gel, { seg: 5 });
  { const L = X.frame([2.03, 1.95, 5.5], [-1, 0, 0]); X.towelRail(L.sub(0, 0.12, 0, [-1, 0, 0]), 0.42); X.speaker(L, 0.02, -0.35, 0.075); X.socket(L, -0.2, -0.3); }

  // --- wet bar against the bulkhead: sink, grill, fridge and a small glazed locker (another example boat, the example boat 12)
  const barPoly = [[-0.92, 5.84], [0.08, 5.84], [0.08, 5.65], [-0.2, 5.37], [-0.92, 5.37]], z = y + 0.9, bowl = [[-0.82, 5.46], [-0.5, 5.46], [-0.5, 5.74], [-0.82, 5.74]];
  K.prism(shrink(barPoly, 0.04), y, y + 0.08, F.charcoal); K.prism(barPoly, y + 0.08, y + 0.68, M.gel); K.prism(barPoly, y + 0.68, z - 0.04, M.gel, { holes: [bowl] });
  K.prism([[-0.94, 5.845], [0.1, 5.845], [0.1, 5.64], [-0.19, 5.35], [-0.94, 5.35]], z - 0.04, z, M.counter, { holes: [bowl] });
  sink(K, M, F, X, bowl, z, 0.18); X.tap(X.frame([-0.66, z, 5.79], UP, [0, 0, 1]), 0.2, 0.15);
  X.soft([[-0.4, 5.44], [-0.02, 5.44], [-0.02, 5.78], [-0.4, 5.78]], z, z + 0.07, 'black', 0.02); X.tube([[-0.34, z + 0.04, 5.44], [-0.34, z + 0.05, 5.4], [-0.08, z + 0.05, 5.4], [-0.08, z + 0.04, 5.44]], 0.009, M.steel, { bend: 0.02 }); for (let i = 0; i < 6; i++) K.box(-0.36, -0.06, 5.5 + i * 0.045, 5.514 + i * 0.045, z + 0.0695, z + 0.0715, F.charcoal);
  { const L = X.frame([-0.57, y + 0.46, 5.37], [0, 0, 1]); // fridge door in a steel frame
    L.box(-0.29, 0.27, -0.35, 0.35, 0, 0.012, F.inox, 0.006); X.gaps(L, [-0.25, 0.23], [-0.31, 0.31], 0.006, 0.0135); L.box(-0.06, 0.04, 0.2, 0.24, 0.012, 0.016, 'dark', 0.002); X.knob(L.sub(0, 0, 0.012, [0, 0, 1]), 0.19, 0.0);
    const A = X.frame([-0.06, y + 0.46, 5.51], [1, 0, 1]); A.box(-0.15, 0.15, -0.3, 0.3, 0, 0.014, M.gel, 0.008); A.box(-0.115, 0.115, -0.24, 0.24, 0.012, 0.017, 'black', 0.004); A.quad(-0.1, 0.1, -0.225, 0.225, 0.018, M.darkGlass); X.knob(A.sub(0, 0, 0.018, [1, 0, 1]), 0.085, 0.0); }
  // mat at the saloon door
  K.prism(roundPoly([[0.12, 5.22], [1.33, 5.22], [1.33, 5.8], [0.12, 5.8]], 0.12), y, y + 0.012, F.cover, { walk: true });
}

/** Steel bowl let into a counter at height y; plan outline runs clockwise from the near left corner. */
export function sink(K, M, F, X, hole, y, depth) {
  const t = hole.map((p) => p[0]), s = hole.map((p) => p[1]), [t0, t1, s0, s1] = [Math.min(...t), Math.max(...t), Math.min(...s), Math.max(...s)], c = (t0 + t1) / 2, m = (s0 + s1) / 2, b = y - depth;
  K.quad([[t0, b, s0], [t1, b, s0], [t1, b, s1], [t0, b, s1]], F.inox, { face: [0, 1, 0] });
  for (const [p, q, n] of [[[t0, s0], [t1, s0], [0, 0, -1]], [[t0, s1], [t1, s1], [0, 0, 1]], [[t0, s0], [t0, s1], [1, 0, 0]], [[t1, s0], [t1, s1], [-1, 0, 0]]]) K.quad([[p[0], b, p[1]], [q[0], b, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]], F.inox, { face: n });
  X.tube([[t0, y + 0.001, s0], [t1, y + 0.001, s0], [t1, y + 0.001, s1], [t0, y + 0.001, s1]], 0.007, M.steel, { seg: 6, closed: true }); X.lathe([c, b, m], [0, 1, 0], [[0.035, 0.001], [0.03, 0.004], [0.02, 0.002], [0.001, 0.002]], 'mid', 12);
}

/** Davits: flat curved arms, as drawn on the side profile, with their falls. */
export function davits(K, M, F, X, line = [[1.3, 1.25], [1.14, 1.75], [0.95, 2.2], [0.65, 2.55], [0.25, 2.7], [-0.25, 2.72], [-0.7, 2.64]], t0 = 1.62) {  // [s, y], inner |t|
  for (const sd of [-1, 1]) {
    const mid = curve(line, 16);
    const taper = (i) => lerp(0.15, 0.06, i / 16);
    const edge = (k) => mid.map(([s, yy], i) => { const q = offset(mid, k * taper(i))[i]; return q; });
    const up = edge(1), dn = edge(-1), loop = [...up, ...dn.slice().reverse()];
    for (const [tt, f] of [[t0, -1], [t0 + 0.1, 1]]) X.ink((m) => panel(K, loop, [], (s, yy) => [sd * tt, yy, s], m, [sd * f, 0, 0]), F.davit);
    for (const e of [up, dn]) X.ink((m) => K.band(e.map(([s, yy]) => [sd * t0, yy, s]), e.map(([s, yy]) => [sd * (t0 + 0.1), yy, s]), m), F.davit);
    // bolted foot, sheave at the tip and the fall led back to a cleat
    const tip = mid[16], c = sd * (t0 + 0.05), foot = mid[0];
    K.box(c - 0.09, c + 0.09, foot[0] - 0.2, foot[0] + 0.12, foot[1] - 0.06, foot[1] - 0.035, M.steel); X.lathe([c - 0.02, tip[1] - 0.02, tip[0] + 0.07], [1, 0, 0], [[0.04, -0.035], [0.028, 0], [0.04, 0.035]], 'black', 12);
    X.block([c, tip[1] - 0.16, tip[0] + 0.1], [0, -1, 0], 0.04); for (const d of [-0.014, 0.014]) K.rod([c + d, tip[1] - 0.02, tip[0] + 0.1], [c + d, tip[1] - 0.19, tip[0] + 0.1], 0.005, M.rope, { seg: 5 });
    X.tube(mid.slice(2, 16).map(([s, yy]) => [sd * (t0 - 0.008), yy, s]), 0.004, 'ropeBlack', { seg: 5 }); const k = mid[3]; X.cleat(X.frame([sd * t0, k[1], k[0]], [-sd, 0, 0], [0, 0, 1]), 0.07);
  }
}

/** Teak table on round pedestals; map: the chart of the world cut into the top of the large one (published). */
export function table(K, M, F, X, poly, y, legs, map) {
  const top = roundPoly(poly, 0.08, 2); X.soft(top, y - 0.045, y, M.teak, 0.014);
  if (map) { const in2 = shrink(top, 0.09), t = in2.map((p) => p[0]), s = in2.map((p) => p[1]), c = [(Math.min(...t) + Math.max(...t)) / 2, y, (Math.min(...s) + Math.max(...s)) / 2]; X.wrap(K.prism(in2, y, y + 0.0012, F.atlas), 'world', c, [(Math.max(...t) - Math.min(...t)) / 2, 0, 0], [0, 0, (Math.max(...s) - Math.min(...s)) / 2]); }
  for (const [t, s] of legs) {
    K.rod([t, Y.sole, s], [t, y - 0.045, s], 0.045, M.steel, { seg: 16 }); X.lathe([t, Y.sole, s], [0, 1, 0], [[0.15, 0], [0.148, 0.01], [0.13, 0.018], [0.06, 0.022], [0.055, 0.04], [0.046, 0.045]], M.steel, 22); X.lathe([t, y - 0.045, s], [0, -1, 0], [[0.1, 0], [0.1, 0.008], [0.05, 0.012]], M.steel, 16);
    for (let i = 0; i < 6; i++) X.frame([t + 0.115 * Math.cos(i * 1.047), Y.sole + 0.018, s + 0.115 * Math.sin(i * 1.047)], [0, 1, 0], [0, 0, -1]).disc(0, 0, 0, 0.007, 0.01, 'grey', { seg: 6 });
  }
}

function foredeck(K, M, F, X) {
  // raised lounge recessed between the arms, with flush locker lids
  const y = Y.lounge, UP = [0, 1, 0], FWD = [0, 0, -1], base = mirror([[0, 12.02], [0.8, 11.98], [1.35, 11.85], [1.68, 11.6], [1.77, 11.2], [1.77, 10.6], [1.71, 10.02]]);
  const topL = mirror([[0, 11.9], [0.78, 11.86], [1.3, 11.74], [1.62, 11.52], [1.765, 11.18], [1.765, 10.6], [1.705, 10.02]]);
  K.band(base.map(([t, s]) => [t, 1.76, s]), topL.map(([t, s]) => [t, y, s]), M.gel2); X.tube(topL.slice(1, -1).map(([t, s]) => [t, y - 0.008, s]), 0.01, M.gel, { seg: 6 });
  K.prism(topL, y - 0.05, y, M.gel, { walk: true });
  K.prism(base, 1.72, sheer(12) - 0.008, M.gel, { walk: true });          // deck beneath its sloping edge, so the step up is continuous
  for (const sd of [-1, 1]) K.side(sd).floor(1.25, 1.95, 11.0, 12.03, sheer(12) - 0.012, M.gel);                                       // deck between the lounge and the arm
  const lid = (t0, t1, s0, s1, yy, latches) => { // dark gutter, lid with softened edge, non-skid inset and oval latches
    const rr = (d) => roundPoly([[t0 - d, s0 - d], [t1 + d, s0 - d], [t1 + d, s1 + d], [t0 - d, s1 + d]], 0.06);
    K.prism(rr(0.007), yy - 0.02, yy + 0.0015, F.charcoal); X.soft(rr(0), yy - 0.01, yy + 0.01, M.gel, 0.006, { seg: 1 }); K.prism(rr(-0.05), yy, yy + 0.0125, M.nonskid);
    for (const [t, s] of latches) X.latch(X.frame([t, yy + 0.0125, s], UP, FWD));
    for (const t of [lerp(t0, t1, 0.2), lerp(t0, t1, 0.8)]) K.box(t - 0.04, t + 0.04, s1 - 0.012, s1 + 0.02, yy + 0.002, yy + 0.014, M.steel);                                                  // hinges
  };
  for (const [a, b, c, d] of [[-1.5, -0.8, 10.5, 11.2], [-0.7, -0.05, 10.5, 11.6], [0.05, 0.7, 10.5, 11.6], [0.8, 1.5, 10.5, 11.2]]) lid(a, b, c, d, y, [[lerp(a, b, 0.25), c + 0.1], [lerp(a, b, 0.75), c + 0.1]]);
  for (const [a, b, c, d] of [[-1.6, -0.5, 12.3, 13.3], [0.5, 1.6, 12.3, 13.3], [-0.4, 0.4, 12.6, 13.55]]) lid(a, b, c, d, sheer(12.8), [[lerp(a, b, 0.2), c + 0.1], [lerp(a, b, 0.8), c + 0.1]]);
  // curved track of the self-tacking jib, with its car, across the lounge ahead of the windscreen (the example boat, photo 16)
  const tr = range(-1.3, 1.3, 0.2).map((t) => [t, y + 0.05, 10.4 - 0.05 * t * t]); for (let i = 0; i < tr.length - 1; i++) { X.beam(tr[i], tr[i + 1], 0.034, 0.022, M.black); X.beam(tr[i].map((v, k) => (k === 1 ? v + 0.014 : v)), tr[i + 1].map((v, k) => (k === 1 ? v + 0.014 : v)), 0.05, 0.008, M.black); }
  for (const i of [0, 3, 6, 10, 13]) { const p = tr[i]; K.box(p[0] - 0.03, p[0] + 0.03, p[2] - 0.035, p[2] + 0.035, y, y + 0.045, M.black); }
  K.as('car_self', () => { const L = X.frame([0.5, y + 0.06, 10.387], UP, FWD); L.box(-0.07, 0.07, -0.038, 0.038, 0, 0.032, 'dark', 0.008); X.block([0.5, y + 0.09, 10.387], [0, 1, 0], 0.036); }, { at: [0.5, y + 0.09, 10.387] });
  // windlass: drum over a chain wheel, its chain running forward to the bow roller
  const w = sheer(14);
  K.prism(roundPoly([[-0.2, 13.74], [0.2, 13.74], [0.2, 14.16], [-0.2, 14.16]], 0.08), w, w + 0.012, M.steel);
  X.lathe([0, w + 0.012, 13.92], UP, [[0.11, 0], [0.11, 0.05], [0.095, 0.06], null, [0.095, 0.06], [0.07, 0.075], [0.09, 0.09], null, [0.09, 0.09], [0.07, 0.11], [0.055, 0.15], [0.075, 0.19], [0.078, 0.2], [0.03, 0.212], [0.001, 0.212]], M.steel, 18);
  for (let i = 0, s = 14.0; s < 15.0; i++, s += 0.042) { const L = X.frame([0.09 - 0.09 * Math.min(1, (s - 14) / 0.9), w + 0.018, s], UP, [0, 0, -1]); L.box(i % 2 ? -0.012 : -0.005, i % 2 ? 0.012 : 0.005, -0.026, 0.026, 0, i % 2 ? 0.008 : 0.022, 'grey'); }
  K.box(-0.27, -0.21, 13.8, 13.86, w, w + 0.03, M.black); K.box(0.21, 0.27, 13.8, 13.86, w, w + 0.03, M.black);   // foot switches

  for (const sd of [-1, 1]) {
    for (const [t, s, d] of [[3.0, 13.35, 0.46]]) { // wet locker; the cabin hatches are in hull.js
      const r = (k) => roundPoly([[t - d * k, s - d * k], [t + d * k, s - d * k], [t + d * k, s + d * k], [t - d * k, s + d * k]], 0.06).map(([u, v]) => [sd * u, v]), yy = sheer(s);
      K.prism(r(0.54), yy - 0.03, yy + 0.014, F.hatchRim); K.prism(r(0.48), yy - 0.03, yy + 0.022, M.darkGlass);
      for (const u of [-0.12, 0.12]) X.lathe([sd * (t + u), yy + 0.022, s - 0.17], UP, [[0.026, 0], [0.026, 0.007], [0.001, 0.009]], 'black', 10);
    }
    for (const s of [2.95, 8.0, 13.9]) X.cleat(X.frame([sd * (Do(s) - 0.17), sheer(s), s], UP, [1, 0, 0]));                                                                                  // cleats
    for (const [s, u] of [[5.95, 3.55], [6.12, 3.55], [12.15, 3.1]]) X.filler(X.frame([sd * u, sheer(s) + 0.001, s], UP, FWD));
    X.lathe([sd * 2.35, sheer(12.5), 12.5], UP, [[0.06, 0], [0.055, 0.03], [0.03, 0.045], [0.001, 0.048]], 'black', 14);                                                                    // anchor-locker vent
  }
}
