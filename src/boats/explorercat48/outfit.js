// What the photographs show on deck beyond the structure: the bow beam's plates and ladder, anchor, lids and lockers,
// buoys, flags and lines, and what stands on the foredeck at anchor. Positions by eye from the photographs, +/-10 cm.

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { Y, Do, sheer, topY, topT, foot } from './lines.js';
import { under, roofY, crown, PIT, HELM } from './deck.js';
import { panel, roundPoly } from '../cruisingcat50/util.js';
import { tube, bar, slab, lathe, disc, ring, rr, bottle, cushionCut } from '../cruisingcat51/fittings.js';
import { pillow } from '../cruisingcat51/soft.js';

const both = (fn) => [-1, 1].forEach(fn), up = [0, 1, 0];
/** Flat plate in a plane across the boat, th thick, its rim closed. */
function plate(K, s, pts, mat, th = 0.022, holes = []) {
  for (const k of [-1, 1]) panel(K, pts, holes, (t, y) => [t, y, s + (k * th) / 2], mat, [0, 0, -k]);
  for (const l of [pts, ...holes]) { const q = [...l, l[0]]; K.band(q.map(([t, y]) => [t, y, s - th / 2]), q.map(([t, y]) => [t, y, s + th / 2]), mat); }
}

/** Bow beam: gussets of the A-frame, a cut-out plate with a sheave at each bow, the anchor under the starboard one. */
function beam(K, M) {
  const sB = 14.36, yB = 1.4, sh = [2.36, 0.93];
  plate(K, 14.5, roundPoly([[-0.05, 1.93], [0.05, 1.93], [0.3, 1.8], [0.09, 1.7], [0.05, yB], [-0.05, yB], [-0.09, 1.7], [-0.3, 1.8]], 0.05), M.grey);
  K.rod([0, yB, sB], [0, 1.92, 14.53], 0.045, M.grey, { seg: 10 });
  for (const k of [-0.035, 0.035]) K.box(k - 0.006, k + 0.006, 14.3, 14.44, yB - 0.02, yB + 0.24, M.grey);             // tang the forestay is pinned to
  K.rod([-0.07, yB + 0.17, 14.38], [0.07, yB + 0.17, 14.38], 0.016, M.steel, { seg: 8 });
  both((sd) => {
    const T = (l) => l.map(([t, y]) => [sd * t, y]);
    plate(K, sB - 0.02, T(roundPoly([[2.86, 1.36], [2.44, 1.36], [2.5, 1.18], [2.4, 1.02], [2.24, 0.96], [2.28, 0.86], [2.44, 0.86], [2.56, 0.98], [2.84, 1.12]], 0.05)), M.grey, 0.022, [T(roundPoly([[2.8, 1.2], [2.8, 1.3], [2.6, 1.3]], 0.02)), T(roundPoly([[2.77, 1.16], [2.62, 1.1], [2.59, 1.24]], 0.02))]);
    disc(K, [sd * sh[0], sh[1], sB - 0.05], 0.055, 0.06, M.steel, [0, 0, -1], 16); disc(K, [sd * sh[0], sh[1], sB - 0.06], 0.02, 0.08, M.black, [0, 0, -1], 8);
    plate(K, sB, T([[1.32, yB], [1.02, yB], [1.24, 1.27], [1.62, 1.22]]), M.grey);                                        // foot of each leg
    plate(K, sB + 0.02, T([[1.9, 1.23], [1.86, 1.31], [1.92, 1.33]]), M.grey, 0.03);                                     // little hook for a line
    // fairlead in the bow, a stub post beside it, and a spring of black mooring line led through
    ring(K, [sd * 2.99, 1.47, 14.17], 0.06, 0.018, M.black, [sd * 0.3, 0.2, -1], 14, 6); lathe(K, [sd * 3.0, 1.555, 13.95], [[0.05, 0], [0.042, 0.02], [0.042, 0.11], [0.055, 0.13], [0, 0.135]], M.grey, 12);
    tube(K, [[sd * 3.0, 1.62, 13.95], [sd * 2.97, 1.6, 14.1], [sd * 2.9, 1.5, 14.28], [sd * 2.7, 1.47, 14.38]], 0.013, M.ropeDark, { seg: 5, bend: 0.06 });
  });
  K.as('anchor', () => {                                                                                                  // stowed: shank up along the plate, flukes hanging in the crook of the brace
    tube(K, [[2.36, 1.0, 14.3], [2.24, 0.98, 14.3], [2.16, 0.84, 14.31], [2.12, 0.56, 14.32]], 0.028, M.steel, { seg: 6, bend: 0.1 });
    tube(K, [[2.2, 0.9, 14.3], [2.15, 0.76, 14.31], [2.13, 0.64, 14.32]], 0.031, M.yellow, { seg: 6 });
    for (const k of [-1, 1]) { K.quad([[2.12, 0.62, 14.32], [2.12, 0.5, 14.62], [2.12 + k * 0.24, 0.6, 14.24], [2.12, 0.52, 14.16]], M.winch, { face: [0, 1, 0] }); K.quad([[2.12, 0.6, 14.32], [2.12, 0.48, 14.62], [2.12 + k * 0.24, 0.58, 14.24], [2.12, 0.5, 14.16]], M.winch, { face: [0, -1, 0] }); }
  });
  for (let i = 0; i < 12; i++) { const f = i / 11; ring(K, [2.4 + f * 0.42, 0.99 + f * 0.33, 14.33], 0.02, 0.006, M.steel, i % 2 ? [0, 0, 1] : [0.6, -0.8, 0], 8, 4); }           // chain going up into the bow
  // ladder down through the gangway: only when she lies still
  if (!Kit.split) { K.rod([-0.34, 1.32, 13.35], [-0.34, -0.12, 13.42], 0.022, M.grey, { seg: 8 }); for (const y of [0.92, 0.5, 0.08]) bar(K, [-0.56, y, 13.38], [-0.12, y, 13.38], 0.06, 0.02, M.grey); }
}

/** Lids in the boards of the foredeck, white cushions on the bow lockers, small things let into the topsides and roof. */
function decks(K, M) {
  const y = Y.fore + 0.002;
  const lid = (t0, t1, s0, s1) => { for (const [a, b, c, d] of [[t0, t1, s0, s0 + 0.012], [t0, t1, s1 - 0.012, s1], [t0, t0 + 0.012, s0, s1], [t1 - 0.012, t1, s0, s1]]) K.box(a, b, c, d, y - 0.004, y, M.rubber); for (const t of [t0 + 0.18, t1 - 0.18]) { disc(K, [t, y, s0 + 0.09], 0.035, 0.003, M.steel, undefined, 14); K.box(t - 0.015, t + 0.015, s0 + 0.085, s0 + 0.095, y + 0.003, y + 0.005, M.black); } };
  lid(0.5, 1.45, 10.15, 11.0); lid(0.55, 1.5, 11.12, 11.75); lid(-1.5, -0.55, 11.3, 12.1);
  for (const [t, s] of [[0, 10.4], [-1.2, 10.05], [0.2, 11.9]]) disc(K, [t, y, s], 0.03, 0.003, M.steel, undefined, 12);
  both((sd) => {
    const top = sheer(13) + 0.16, a = [[2.45, 12.84], [Do(12.84) - 0.22, 12.84], [Do(13.8) - 0.2, 13.8], [2.66, 13.8]];
    cushionCut(K, a.map(([t, s]) => [sd * t, s]), top, top + 0.09, M.cushionLight, M.welt, 0.035);
    // pairs of cleats folded flat into the edge of the deck
    for (const s0 of [3.95, 8.62]) for (const s of [s0, s0 + 0.13]) K.box(sd * (Do(s) - 0.012), sd * (Do(s) + 0.006), s, s + 0.07, sheer(s) - 0.12, sheer(s) - 0.055, M.gloss);
    // roof: rounded dark hollows and small lights along the underside of the overhang
    for (const s of [2.0, 5.4, 7.2]) { const e = Array.from({ length: 16 }, (_, i) => { const q = (i / 16) * Math.PI * 2, x = Math.cos(q); return [3.2 + 0.055 * Math.sin(q) * (1 - x * x * 0.5), s + 0.34 * x]; }); panel(K, e, [], (t, u) => [sd * t, under(t, u) - 0.004, u], M.wood, [0, -1, 0]); }
    for (const s of [2.9, 6.3, 8.0]) disc(K, [sd * 3.1, under(3.1, s) - 0.004, s], 0.035, 0.006, M.lamp, [0, -1, 0], 12);
    // a strip of wood on each side of the roof cockpit, and round padeyes on the crown
    K.box(sd * (PIT[1] + 0.02), sd * (PIT[1] + 0.13), 3.3, 4.5, crown(3.9) - 0.03, crown(3.9) + 0.035, M.wood);
    for (const [t, s] of [[0.5, 6.4], [1.1, 7.6], [0.55, 8.7]]) disc(K, [sd * t, crown(s) + 0.02, s], 0.028, 0.006, M.steel, undefined, 12);
    for (const s of [1.48, 4.65, 7.6]) disc(K, [sd * 2.6, roofY(2.6, s) + 0.002, s], 0.03, 0.02, M.black, undefined, 10);     // glands where the panels' cables go below
  });
  // small port in the port side of the deckhouse
  const s0 = 7.68, f = (s, h) => { const a = sheer(s), k = (h - a) / (topY(s) - a); return [-(foot(s) + (topT(s) - foot(s)) * k) - 0.006, h, s]; }, q = roundPoly([[s0, 1.78], [s0 + 0.24, 1.78], [s0 + 0.2, 1.92], [s0 + 0.02, 1.92]], 0.03);
  panel(K, q, [], f, M.hatch, [-1, 0, 0]); tube(K, q.map(([s, h]) => f(s, h)), 0.01, M.black, { closed: true, seg: 4 });
}

/** Sterns: folding ladder, buoys, coiled line, lifelines across the gaps, ensign and a plain pennant. */
function sterns(K, M) {
  // boarding ladder folded flat on the starboard platform
  for (const t of [2.72, 3.02]) K.rod([t, Y.swim + 0.03, 0.12], [t, Y.swim + 0.03, 0.95], 0.014, M.steel, { seg: 7 }); for (let i = 0; i < 4; i++) K.rod([2.72, Y.swim + 0.03, 0.2 + i * 0.22], [3.02, Y.swim + 0.03, 0.2 + i * 0.22], 0.013, M.steel, { seg: 7 });
  // white horseshoe buoy to starboard, reflecting bands on the orange one to port
  const h = Array.from({ length: 9 }, (_, i) => { const q = -0.6 + (i / 8) * 4.34; return [3.42, 1.0 + 0.22 * Math.sin(q), 1.26 + 0.18 * Math.cos(q)]; }); tube(K, h, 0.05, M.gloss, { seg: 8 });
  for (let i = 0; i < 4; i++) { const q = 0.78 + i * 1.571; block45(K, [-3.42, 1.0 + 0.24 * Math.sin(q), 1.25 + 0.24 * Math.cos(q)], M.gloss); }
  for (let i = 0; i < 4; i++) ring(K, [3.36, 0.62 - i * 0.012, 1.12], 0.1 - i * 0.004, 0.009, M.rope, [1, 0, 0.1 * i], 16, 4);                                          // coil on the ladder
  both((sd) => { for (const y of [0.95, 1.35]) tube(K, [[sd * 1.7, y + 0.15, 2.5], [sd * 2.4, y + 0.06, 1.85], [sd * 3.27, y, 1.24]], 0.006, M.rope, { seg: 4 }); });
  // flags hanging: ensign from the port ladder, a pennant on each backstay
  const flag = (at, w, hgt, cols, out) => cols.forEach((m, k) => {
    const n = 6, row = (u) => Array.from({ length: n + 1 }, (_, i) => { const v = i / n, d = u * w * (0.5 + 0.2 * v); return new THREE.Vector3(at[0] + out[0] * d + 0.035 * Math.sin(u * 7 + v * 3), at[1] - v * hgt - u * w * 0.6, -(at[2] + out[1] * d + 0.03 * Math.cos(u * 8 + v * 2))); });
    const P = [0, 1, 2, 3].map((i) => row((k + i / 3) / cols.length)); K.grid(P, m, {}); K.grid(P, m, { flip: true });
  });
  K.rod([-3.32, 1.7, 1.02], [-3.62, 2.55, 0.62], 0.012, M.wood, { seg: 6 }); flag([-3.61, 2.52, 0.63], 0.55, 0.42, [M.book1, M.gloss, M.navRed], [-0.25, -0.75]);
  both((sd) => flag([sd * 3.3, 3.95, 1.05], 0.4, 0.62, [M.gloss, M.cloth, M.gloss], [sd * 0.3, -0.8]));
}
const block45 = (K, [t, y, s], m) => K.rbox(t - 0.055, t + 0.055, s - 0.045, s + 0.045, y - 0.045, y + 0.045, m, 0.02);

/** At anchor: the low white table with its hand holes, big cushions, and what is on it. */
function picnic(K, M) {
  const y = Y.fore, t0 = -1.35, t1 = -0.45, s0 = 10.35, s1 = 10.95, h = 0.33;
  slab(K, rr(t0, t1, s0, s1, 0.03), y + h, y + h + 0.018, M.gloss, 0.006);
  for (const [t, d] of [[t0 + 0.02, -0.1], [t1 - 0.02, 0.1]]) { const at = (o) => (s, u) => [t + d * (1 - u / h) + o, y + u, s]; for (const o of [-0.009, 0.009]) panel(K, [[s0, 0], [s1, 0], [s1, h], [s0, h]], [roundPoly([[s0 + 0.22, h - 0.1], [s1 - 0.22, h - 0.1], [s1 - 0.22, h - 0.05], [s0 + 0.22, h - 0.05]], 0.02)], at(o), M.white, [Math.sign(o), 0, 0]); K.band([[t + d - 0.009, y, s0], [t - 0.009, y + h, s0]], [[t + d + 0.009, y, s0], [t + 0.009, y + h, s0]], M.white); K.band([[t + d - 0.009, y, s1], [t - 0.009, y + h, s1]], [[t + d + 0.009, y, s1], [t + 0.009, y + h, s1]], M.white); }
  const top = y + h + 0.018; for (const [t, s, r] of [[-1.15, 10.55, 0.12], [-0.7, 10.78, 0.1]]) { lathe(K, [t, top, s], [[0, 0.004], [r * 0.7, 0.005], [r, 0.03], [r * 0.95, 0.03], [r * 0.7, 0.012], [0, 0.012]], M.ceramic, 18); for (let i = 0; i < 5; i++) lathe(K, [t + 0.05 * Math.cos(i * 1.3), top + 0.012, s + 0.05 * Math.sin(i * 1.3)], [[0, 0], [0.02, 0.01], [0, 0.034]], i % 2 ? M.orange : M.leaf, 7); }
  bottle(K, [-0.92, top, 10.62], M.peach, 0.29); for (const [t, s] of [[-0.86, 10.8], [-1.0, 10.75], [-0.78, 10.5]]) lathe(K, [t, top, s], [[0.03, 0], [0.004, 0.006], [0.004, 0.07], [0.032, 0.11], [0.028, 0.16]], M.showerGlass, 10);
  for (const [t, s, a, m] of [[-1.62, 11.25, 30, M.ochre], [-0.95, 11.4, 170, M.orange], [-0.1, 10.6, 95, M.ochre], [-1.0, 9.98, 10, M.yellow]]) pillow(K, m, t, y, s, a, 0.58, 1.42);
}

/** On the roof: pads under the clutches, a winch handle, switches, the strut of the pergola, lights under it; and round the helm. */
function roofGear(K, M) {
  const y = Y.roofSole + 0.002, top = Y.roofSole;
  for (const t of [-0.72, -0.5, 0.5, 0.72]) { K.box(t - 0.09, t + 0.09, 4.14, 4.46, y, y + 0.022, M.wood); for (const k of [-0.045, 0, 0.045]) { K.rbox(t + k - 0.018, t + k + 0.018, 4.2, 4.38, y + 0.08, y + 0.105, M.winch, 0.008); K.box(t + k - 0.012, t + k + 0.012, 4.3, 4.46, y + 0.1, y + 0.112, M.black); } }
  K.rod([0.62, y + 0.17, 3.75], [0.62, y + 0.22, 3.75], 0.02, M.steel, { seg: 8 }); bar(K, [0.62, y + 0.225, 3.75], [0.86, y + 0.225, 3.68], 0.03, 0.018, M.black); K.rod([0.85, y + 0.225, 3.68], [0.85, y + 0.33, 3.68], 0.019, M.black, { seg: 9 });
  for (const [t, s] of [[-0.3, 3.78], [-0.2, 3.8], [0.3, 3.78], [0.2, 3.8]]) { disc(K, [t, y, s], 0.034, 0.012, M.black, undefined, 14); disc(K, [t, y + 0.012, s], 0.018, 0.006, M.rubber, undefined, 10); }
  for (const [t, m] of [[-0.95, M.rope], [0.92, M.ropeFleck]]) for (let i = 0; i < 4; i++) ring(K, [t, y + 0.012 + i * 0.016, 4.02], 0.1 - i * 0.008, 0.009, m, [0.05 * i, 1, 0], 16, 4);
  K.rod([1.13, top + 0.75, 3.12], [1.02, 4.7, 2.75], 0.012, M.steel, { seg: 7 }); K.rod([1.13, top + 0.55, 3.13], [1.09, top + 1.2, 2.98], 0.02, M.alu, { seg: 8 });
  for (const t of [-0.8, 0.8]) disc(K, [t, 4.718, 2.4], 0.04, 0.008, M.lamp, [0, -1, 0], 12); for (const s of [1.42, 3.38]) K.box(-1.31, 1.31, s - 0.02, s + 0.02, 4.66, 4.72, M.white);
  // helm: cup holders, a round speaker and engine panel under the shelf, a bracket lamp over the compass
  const [a, b, , d] = HELM; for (const t of [a + 0.2, b - 0.16]) { K.rod([t, 2.83, d - 0.092], [t, 2.83, d - 0.1], 0.05, M.black, { seg: 16 }); K.rod([t, 2.83, d - 0.1], [t, 2.83, d - 0.102], 0.036, M.rubber, { seg: 14 }); }
  K.pic(M.keys, [a + 0.46, 2.83, d - 0.093], [0, 0, 1], 0.07, 0.1); K.pic(M.radio, [b - 0.42, 2.83, d - 0.093], [0, 0, 1], 0.17, 0.065);
}

export function buildOutfit(K, M) { beam(K, M); decks(K, M); sterns(K, M); roofGear(K, M); if (!Kit.split) picnic(K, M); }
