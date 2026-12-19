// Joinery and soft furnishing used in the saloon, the galleys and the cabins of both versions.

import * as THREE from 'three';
import { tint, decal, skin, drape, slab, stub, frame, facet, lathe, disc, rrect, soft, piping, face, plate } from './bits.js';

const N3 = { '+t': [1, 0, 0], '-t': [-1, 0, 0], aft: [0, 0, -1], fwd: [0, 0, 1], up: [0, 1, 0], down: [0, -1, 0] };

/**
 * Cabinet front: dark gaps between raised panels, each with the slanted finger slot of the real doors.
 * c is the lower left corner as seen from the front; cells are [x0, x1, y0, y1, slot] from that corner, in metres.
 * slot: 'u' / 'd' along the top / bottom edge, 'l' / 'r' upright at the left / right edge, or none.
 */
export function fronts(K, W, mat, c, side, w, h, cells, o = {}) {
  const at = frame(c, side), g = 0.004, d = o.d || 0.009, n = N3[side];
  K.quad([at(0, 0), at(w, 0), at(w, h), at(0, h)], W.trim, { face: [n[0], n[1], -n[2]] });
  for (const [x0, x1, y0, y1, slot] of cells) {
    slab(K, o.mats?.[slot] || mat, at((x0 + x1) / 2, (y0 + y1) / 2), side, x1 - x0 - 2 * g, y1 - y0 - 2 * g, d);
    const m = (x0 + x1) / 2, k = d + 0.0008, sl = Math.min(0.17, (x1 - x0) * 0.4), v = Math.min(0.17, (y1 - y0) * 0.4), q = (y0 + y1) / 2;
    if (slot === 'u') facet(K, W.trim, [at(m - sl / 2, y1 - g, k), at(m + sl / 2, y1 - g, k), at(m + sl / 2 - 0.025, y1 - 0.034, k), at(m - sl / 2 + 0.025, y1 - 0.034, k)], n);
    if (slot === 'd') facet(K, W.trim, [at(m - sl / 2, y0 + g, k), at(m + sl / 2, y0 + g, k), at(m + sl / 2 - 0.025, y0 + 0.034, k), at(m - sl / 2 + 0.025, y0 + 0.034, k)], n);
    if (slot === 'l' || slot === 'r') { const e = slot === 'l' ? x0 + g : x1 - g, i = slot === 'l' ? 0.034 : -0.034; facet(K, W.trim, [at(e, q - v / 2, k), at(e, q + v / 2, k), at(e + i, q + v / 2 - 0.025, k), at(e + i, q - v / 2 + 0.025, k)], n); }
  }
}

/** Seat or back cushion: rounded, seamed round its upper edge (or, standing, round its face). */
export function cushioned(K, W, mat, t0, t1, s0, s1, a, b, seam = 'cream', way = 'up') {
  const [x0, x1] = [Math.min(t0, t1), Math.max(t0, t1)]; soft(K, x0, x1, s0, s1, a, b, mat, 0.045, 2);
  const r = 0.004, e = 0.014;
  if (way === 'up') { piping(K, W, seam, x0 + e, x1 - e, s0 + e, s1 - e, b - 0.013, r); return; }
  const loop = { '+t': [[x1 - 0.012, a + e, s0 + e], [x1 - 0.012, a + e, s1 - e], [x1 - 0.012, b - e, s1 - e], [x1 - 0.012, b - e, s0 + e]], '-t': [[x0 + 0.012, a + e, s0 + e], [x0 + 0.012, a + e, s1 - e], [x0 + 0.012, b - e, s1 - e], [x0 + 0.012, b - e, s0 + e]], fwd: [[x0 + e, a + e, s1 - 0.012], [x1 - e, a + e, s1 - 0.012], [x1 - e, b - e, s1 - 0.012], [x0 + e, b - e, s1 - 0.012]] }[way];
  loop.forEach((p, i) => tint(K.rod(p, loop[(i + 1) % 4], r, W.print, { seg: 4, open: true }), seam));
}

/** Table leg: collar, tube and dished round foot. */
export function pedestal(K, M, t, s, y, h) {
  lathe(K, M.black, [t, y, s], [[0.185, 0], [0.185, 0.008], [0.17, 0.016], [0.075, 0.03], [0.05, 0.045], [0.05, 0.1], [0.038, 0.105], [0.038, h - 0.12], [0.05, h - 0.115], [0.05, h - 0.03], [0.11, h - 0.02], [0.11, h]], 20);
}

/** Sink let into a worktop whose hole is [t0, t1, s0, s1]: steel or black bowl with a strainer. */
export function bowl(K, M, mat, [t0, t1, s0, s1], y, d = 0.16) {
  const q = (p, f) => K.quad(p, mat, { face: f }), b = y - d, i = 0.012; t0 -= 0.003; t1 += 0.003; s0 -= 0.003; s1 += 0.003;
  q([[t0, b, s0], [t0, b, s1], [t0, y - 0.002, s1], [t0, y - 0.002, s0]], [1, 0, 0]); q([[t1, b, s0], [t1, b, s1], [t1, y - 0.002, s1], [t1, y - 0.002, s0]], [-1, 0, 0]);
  q([[t0, b, s0], [t1, b, s0], [t1, y - 0.002, s0], [t0, y - 0.002, s0]], [0, 0, -1]); q([[t0, b, s1], [t1, b, s1], [t1, y - 0.002, s1], [t0, y - 0.002, s1]], [0, 0, 1]); q([[t0, b, s0], [t1, b, s0], [t1, b, s1], [t0, b, s1]], [0, 1, 0]);
  const j = 0.004; for (const [a, e, c, f] of [[t0 - i, t1 + i, s0 - i, s0 + j], [t0 - i, t1 + i, s1 - j, s1 + i], [t0 - i, t0 + j, s0 + j, s1 - j], [t1 - j, t1 + i, s0 + j, s1 - j]]) K.box(a, e, c, f, y - 0.003, y + 0.0015, mat);
  const c = [(t0 + t1) / 2, b, (s0 + s1) / 2]; stub(K, M.steel, c, 'up', 0.038, 0.004, { seg: 16 }); disc(K, M.black, [c[0], b + 0.0045, c[2]], 'up', 0.024, 12);
}
/** Grooves cut in a worktop beside the sinks. */
export const grooves = (K, W, t0, t1, ss, y) => { for (const s of ss) tint(K.box(t0, t1, s - 0.003, s + 0.003, y - 0.001, y + 0.0006, W.print), 'grey'); };

/** Round woven place mat, with a cup on it if wanted. */
export function mat(K, W, t, y, s, r = 0.18) { tint(K.rod([t, y, s], [t, y + 0.006, s], r, W.print, { seg: 24 }), 'straw'); face(K, W, 'mat', [t, y + 0.0066, s], 'up', r * 0.99, 24); }
/** Wooden board: round (r) or rounded rectangle, lying or leaning. */
export function board(K, W, t, y, s, w, l) { K.prism(rrect(t - w / 2, t + w / 2, s - l / 2, s + l / 2, Math.min(w, l) * 0.18, 4), y, y + 0.016, W.walnutF); }
/** Two square plates side by side. */
export function sockets(K, W, c, side, kinds = ['twin', 'socket'], size = 0.07) { const at = frame(c, side); kinds.forEach((k, i) => plate(K, W, k, at((i - (kinds.length - 1) / 2) * (size + 0.008), 0), side, size, size, 0.007)); }
/** Open book lying flat, or a closed one. */
export function book(K, W, t, y, s, w = 0.21, l = 0.28, turn = 0) {
  const c = Math.cos(turn), d = Math.sin(turn), q = (a, b, h) => [t + a * c - b * d, y + h, s + a * d + b * c];
  K.prism([[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]].map(([a, b]) => { const p = q(a, b, 0); return [p[0], p[2]]; }), y, y + 0.014, W.sheet); decal(K, W, 'cover', [q(-w / 2, -l / 2, 0.0148), q(w / 2, -l / 2, 0.0148), q(w / 2, l / 2, 0.0148), q(-w / 2, l / 2, 0.0148)]);
}
/** Folded blanket: three soft layers. */
export function folded(K, mat, t0, t1, s0, s1, y, n = 3, h = 0.024) { for (let i = 0; i < n; i++) soft(K, t0 + 0.006 * (i % 2), t1 - 0.005 * ((i + 1) % 2), s0 + 0.008 * ((i * 2) % 3), s1 - 0.006 * (i % 3), y + i * h, y + (i + 1) * h + 0.002, mat, 0.011); }
/** Four-burner gas hob on a steel tray, with its pan supports. */
export function gasHob(K, M, t0, t1, s0, s1, y) {
  K.prism(rrect(t0, t1, s0, s1, 0.03), y, y + 0.008, M.alu); const tm = (t0 + t1) / 2, sm = (s0 + s1) / 2, w = (t1 - t0) / 4, l = (s1 - s0) / 4;
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const t = tm + a * w, s = sm + b * l, r = a * b > 0 ? 0.045 : 0.034; lathe(K, M.black, [t, y + 0.008, s], [[r, 0], [r, 0.008], [r * 0.8, 0.012], [r * 0.78, 0.018], [0, 0.019]], 14); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.785, c = Math.cos(q), d = Math.sin(q); K.rod([t + c * 0.025, y + 0.036, s + d * 0.025], [t + c * 0.11, y + 0.036, s + d * 0.11], 0.0045, M.black, { seg: 4 }); } }
  for (const a of [-1, 1]) { const x0 = tm + a * w - w * 0.92, x1 = tm + a * w + w * 0.92, p = [[x0, s0 + 0.03], [x1, s0 + 0.03], [x1, s1 - 0.03], [x0, s1 - 0.03], [x0, s0 + 0.03]]; K.pipe(p.map(([t, s]) => [t, y + 0.036, s]), 0.0045, M.black, { seg: 4 }); for (const [t, s] of p.slice(0, 4)) K.rod([t, y + 0.006, s], [t, y + 0.036, s], 0.0045, M.black, { seg: 4 }); K.rod([x0, y + 0.036, sm], [x1, y + 0.036, sm], 0.0045, M.black, { seg: 4 }); }
}
/** Built-in oven: printed front, steel bar handle. c is the centre of the front. */
export function oven(K, M, W, c, side, w, h) {
  slab(K, M.appliance, c, side, w, h, 0.016); const at = frame(c, side), p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * w * 0.49, b * h * 0.49, 0.0165)); decal(K, W, 'oven', p);
  K.rod(at(-w * 0.36, h * 0.24, 0.05), at(w * 0.36, h * 0.24, 0.05), 0.008, M.steel, { seg: 8 }); for (const a of [-0.33, 0.33]) K.rod(at(a * w, h * 0.24, 0.014), at(a * w, h * 0.24, 0.05), 0.006, M.steel, { seg: 6 });
}
/** Fridge door: metal front in a dark frame, with a corner latch. */
export function fridge(K, M, W, c, side, w, h, matl) {
  slab(K, W.trim, c, side, w + 0.03, h + 0.03, 0.008); slab(K, matl || M.alu, c, side, w, h, 0.02); const at = frame(c, side);
  slab(K, M.black, at(w / 2 - 0.045, h / 2 - 0.07, 0.02), side, 0.05, 0.09, 0.016); slab(K, M.steel, at(w / 2 - 0.045, h / 2 - 0.06, 0.036), side, 0.022, 0.05, 0.005);
}
/** Striped backrest that curves back toward its top, facing forward; s is its foot. The stripes run upward. */
export function curvedBack(K, W, t0, t1, y, h, s, th = 0.085) {
  const n = 8, rep = Math.round((t1 - t0) / 0.13), bend = (f) => -0.1 * f * f + 0.03 * Math.sin(Math.PI * f), shell = (off, back) => {
    const g = new THREE.PlaneGeometry(t1 - t0, h, rep, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = p.getY(i) / h + 0.5, e = Math.min(1, Math.min(f, 1 - f) / 0.12); p.setXYZ(i, (t0 + t1) / 2 + p.getX(i), y + f * h, -(s + bend(f) + off * Math.sqrt(1 - (1 - e) ** 2))); }
    if (!back) g.index.array.reverse(); g.computeVertexNormals(); return g;
  };
  skin(K, W, shell(th / 2, false), 'stripe', rep); K.add(shell(-th / 2, true), W.cream);
  for (const t of [t0, t1]) { const q = Array.from({ length: n + 1 }, (_, i) => { const f = i / n, e = Math.min(1, Math.min(f, 1 - f) / 0.12), w = th / 2 * Math.sqrt(1 - (1 - e) ** 2); return [[t, y + f * h, s + bend(f) - w], [t, y + f * h, s + bend(f) + w]]; }); K.band(q.map((p) => p[0]), q.map((p) => p[1]), W.cream, { face: [t === t0 ? -1 : 1, 0, 0] }); }
}

// ---- berths

/** Mattress with a seam round its side. */
export function mattress(K, W, t0, t1, s0, s1, y) {
  const a = Math.min(t0, t1), b = Math.max(t0, t1), h = 0.19; soft(K, a, b, s0, s1, y, y + h, W.sheet, 0.05, 2);
  for (const f of [0.22, 0.78]) K.pipe([[a, y + h * f, s0 + 0.03], [a, y + h * f, s1 - 0.03]], 0.0035, W.sheet, { seg: 4 }), K.pipe([[b, y + h * f, s0 + 0.03], [b, y + h * f, s1 - 0.03]], 0.0035, W.sheet, { seg: 4 }), K.rod([a + 0.03, y + h * f, s1], [b - 0.03, y + h * f, s1], 0.0035, W.sheet, { seg: 4 }), K.rod([a + 0.03, y + h * f, s0], [b - 0.03, y + h * f, s0], 0.0035, W.sheet, { seg: 4 });
}
/**
 * Cover over a mattress: lies on top (height y) between a0 and a1 and hangs `drop` over the open sides (`open` = [low side, high side]).
 * b0..b1 is its extent the other way; map(a, b) gives (t, s).
 */
export function cover(K, mat, a0, a1, b0, b1, y, map, o = {}) {
  const [lo, hi] = o.open || [1, 1], d = o.drop ?? 0.12, k = o.lift ?? 0, e = 0.012 + k, p = [];
  if (lo) p.push([a0 - e, y - d], [a0 - e, y - 0.045], [a0 - e * 0.3, y - 0.012], [a0 + 0.04, y + k]); else p.push([a0 + 0.02, y + k]);
  for (let i = 1; i < 6; i++) p.push([a0 + (a1 - a0) * i / 6, y + k + 0.004 * Math.sin(i * 2.3)]);
  if (hi) p.push([a1 - 0.04, y + k], [a1 + e * 0.3, y - 0.012], [a1 + e, y - 0.045], [a1 + e, y - d]); else p.push([a1 - 0.02, y + k]);
  drape(K, mat, p, b0, b1, map, o.seed || 1);
}
