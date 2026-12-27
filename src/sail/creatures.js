// What the sea life of life.js looks like. Each kind is one mesh drawn many times over, in two goes: what is out of
// the water like anything else, and what is under it seen through the surface, dimmer and bluer the deeper it is.
// The sea itself is opaque. So the second go draws only what lies behind the sea's surface, and blends it over the water.

import * as THREE from 'three';
import { AIR } from './sky.js';
import { KINDS } from './life.js';

const MOST = { fish: 140, dolphins: 8, orcas: 5, whales: 2, sperm: 3, mantas: 4, sharks: 1, birds: 10, jellies: 40, turtles: 3, octopus: 1, squid: 1, megalodon: 1 }, LONG = { ...Object.fromEntries(Object.entries(KINDS).map(([k, K]) => [k, K.long])), megalodon: 14 };      // the last is one of the hazards of hazards.js
const SWAY = { fish: 1, megalodon: 1, sharks: 1, squid: 2, mantas: 3, birds: 3, jellies: 4, octopus: 5, turtles: 6 }, SPAN = { mantas: 2.35, birds: 0.7, turtles: 0.98 };      // how each moves in the shader (0: the tail goes up and down), and half the span of what has wings
const DEEP = new Set(['fish', 'jellies', 'octopus']), CALM = new Set(['fish', 'turtles', 'jellies', 'octopus', 'birds', 'megalodon']), HERD = new Set(['fish', 'jellies']);      // never out of the water; stir up no foam; many, close together, so the sea's height is asked once
const lerp = (a, b, t) => a + (b - a) * t, mixc = (a, b, t) => a.map((x, i) => lerp(x, b[i], Math.min(1, Math.max(0, t)))), step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Collects lofts: rows of points joined by quads. x starboard, y up, nose towards -z. */
export class Shape {
  constructor() { this.p = []; this.c = []; this.i = []; }
  loft(rows, colour, close = true) {
    const n = rows[0].length, at = this.p.length / 3, from = this.i.length; rows.forEach((r, j) => r.forEach((q, k) => { this.p.push(...q); this.c.push(...colour(q, j / (rows.length - 1), k / n)); }));
    for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < (close ? n : n - 1); k++) { const a = at + j * n + k, b = at + j * n + ((k + 1) % n); this.i.push(a, b, a + n, b, b + n, a + n); }
    // turn it right side out: what it holds, measured from its own middle, must not be negative
    const P = this.p, m = [0, 1, 2].map((c) => { let t = 0; for (let i = at * 3 + c; i < P.length; i += 3) t += P[i]; return t / (P.length / 3 - at); }); let vol = 0;
    for (let i = from; i < this.i.length; i += 3) { const [A, B, C] = [0, 1, 2].map((q) => [0, 1, 2].map((c) => P[this.i[i + q] * 3 + c] - m[c])); vol += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
    if (vol < 0) for (let i = from; i < this.i.length; i += 3) [this.i[i], this.i[i + 1]] = [this.i[i + 1], this.i[i]];
    return this;
  }
  /** A body through stations [s, half width, half height, middle height]; s from the nose aft, smoothed between them. */
  body(L, st, colour, around = 18, rings = 34) {
    const at = (s) => { let i = 1; while (i < st.length - 1 && st[i][0] < s) i++; const p0 = st[Math.max(0, i - 2)], a = st[i - 1], b = st[i], p3 = st[Math.min(st.length - 1, i + 1)], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0] || 1))); return [1, 2, 3].map((k) => { const m0 = ((b[k] - p0[k]) / (b[0] - p0[0] || 1)) * (b[0] - a[0]), m1 = ((p3[k] - a[k]) / (p3[0] - a[0] || 1)) * (b[0] - a[0]), u = t * t, w = u * t; return (2 * w - 3 * u + 1) * a[k] + (w - 2 * u + t) * m0 + (3 * u - 2 * w) * b[k] + (w - u) * m1; }); };
    const rows = []; for (let j = 0; j <= rings; j++) { const s = st.at(-1)[0] * (j / rings) ** 1.15, [w, h, y] = at(s), row = []; for (let k = 0; k < around; k++) { const a = (k / around) * 2 * Math.PI; row.push([Math.sin(a) * Math.max(0.0005, w), y + Math.cos(a) * Math.max(0.0005, h), s - L / 2]); } rows.push(row); }
    return this.loft(rows, colour);
  }
  /** A fin through sections [x, y, z of its leading edge, chord, thickness], flat across `flat` (the way its thickness goes). */
  fin(sec, flat, colour) {
    const rows = sec.map(([x, y, z, c, t]) => [[0, 0], [0.3, 1], [0.7, 0.6], [1, 0], [0.7, -0.6], [0.3, -1]].map(([f, u]) => [x + flat[0] * u * t, y + flat[1] * u * t, z + f * c]));
    return this.loft(rows, (q, j) => colour(j));
  }
  pair(sec, flat, colour) { this.fin(sec, flat, colour); const r = sec.map(([x, ...o]) => [-x, ...o]); return this.fin(r, [-flat[0], flat[1]], colour); }
  /** Wings from tip to tip in one piece. at(u, side) for u from 0 in the middle to 1 at the tip: [x, y, z of the leading edge, chord, thickness]. colour(u, top, f): f from the leading edge aft. */
  wings(at, colour, n = 14, m = 6) {
    const rows = [], cols = []; for (let j = -n; j <= n; j++) { const u = Math.abs(j) / n, [x, y, z, c, t] = at(u), row = [], col = []; for (let k = 0; k < 2 * m; k++) { const top = k <= m, f = top ? k / m : (2 * m - k) / m, h = t * Math.sin(Math.PI * Math.sqrt(f)) * (top ? 1 : -0.55); row.push([Math.sign(j) * x, y + h, z + c * f]); col.push(colour(u, k > 0 && k < m, f)); } rows.push(row); cols.push(col); }
    return this.loft(rows, (q, j, k) => cols[Math.round(j * 2 * n)][Math.round(k * 2 * m)]);
  }
  make() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}

const BUILD = {
  fish() {
    const L = 0.34, s = new Shape(), c = (q) => mixc([0.62, 0.7, 0.72], [0.16, 0.3, 0.38], step(-0.01, 0.035, q[1]));
    s.body(L, [[0, 0.002, 0.004, 0], [0.04, 0.018, 0.032, 0], [0.12, 0.028, 0.056, 0], [0.2, 0.019, 0.042, 0], [0.27, 0.007, 0.014, 0], [0.29, 0.003, 0.012, 0]], c, 8, 9);
    const f = () => [0.3, 0.4, 0.42]; s.fin([[0, 0, 0.105, 0.03, 0.002], [0, 0.065, 0.14, 0.035, 0.001]], [1, 0], f); s.fin([[0, 0, 0.105, 0.03, 0.002], [0, -0.065, 0.14, 0.035, 0.001]], [1, 0], f);
    return s.fin([[0, 0.045, -0.06, 0.12, 0.002], [0, 0.08, -0.02, 0.06, 0.001]], [1, 0], f).make();
  },
  dolphins() {
    const L = 2.6, s = new Shape(), dark = [0.13, 0.16, 0.2], mid = [0.34, 0.38, 0.42], pale = [0.78, 0.78, 0.76];
    s.body(L, [[0, 0.012, 0.012, -0.08], [0.1, 0.036, 0.028, -0.08], [0.2, 0.055, 0.045, -0.07], [0.27, 0.115, 0.12, -0.02], [0.42, 0.17, 0.18, 0], [0.8, 0.235, 0.25, 0], [1.2, 0.235, 0.26, 0], [1.6, 0.17, 0.19, 0.01], [2.0, 0.075, 0.11, 0.02], [2.3, 0.03, 0.055, 0.02], [2.42, 0.02, 0.03, 0.02]], (q) => { const y = q[1], k = step(-1.1, 0.3, q[2]) * 0.05; return y > 0.1 - k ? mixc(mid, dark, (y - 0.1 + k) / 0.05) : mixc(pale, mid, (y + 0.12) / 0.1); });
    s.fin([[0, 0.2, -0.16, 0.42, 0.03], [0, 0.36, 0.04, 0.26, 0.018], [0, 0.47, 0.24, 0.09, 0.004]], [1, 0], () => dark);
    s.pair([[0.18, -0.1, -0.62, 0.22, 0.02], [0.33, -0.2, -0.46, 0.16, 0.012], [0.43, -0.27, -0.28, 0.05, 0.003]], [0, 1], () => dark);
    return s.pair([[0, 0.02, 1.06, 0.2, 0.018], [0.16, 0.02, 1.12, 0.17, 0.012], [0.32, 0.02, 1.26, 0.04, 0.003]], [0, 1], () => dark).make();
  },
  orcas() {
    const L = 6.6, s = new Shape(), black = [0.022, 0.024, 0.028], white = [0.86, 0.87, 0.85], grey = [0.2, 0.21, 0.22];
    s.body(L, [[0, 0.05, 0.05, -0.12], [0.14, 0.24, 0.2, -0.1], [0.5, 0.46, 0.44, -0.02], [1.2, 0.68, 0.7, 0], [2.2, 0.78, 0.82, 0], [3.2, 0.72, 0.76, 0], [4.3, 0.46, 0.5, 0.02], [5.3, 0.17, 0.26, 0.04], [5.9, 0.07, 0.13, 0.04], [6.15, 0.05, 0.07, 0.04]], (q) => {
      const st = q[2] + L / 2, y = q[1], x = Math.abs(q[0]), eye = Math.hypot((st - 1.02) / 0.42, (y - 0.2) / 0.16) < 1 && x > 0.3, belly = y < -0.28 - 0.1 * step(1.6, 2.4, st) + 0.14 * step(0.9, 0.2, st), flank = st > 3.3 && st < 4.8 && y < -0.28 + 0.5 * step(3.2, 4.3, st) && y > -0.6 && x > 0.1, saddle = st > 2.95 && st < 3.7 && y > 0.36 && x > 0.1;
      return eye || (belly && st < 5.2) || flank ? white : saddle ? grey : black; }, 44, 110);
    s.fin([[0, 0.68, -0.75, 0.95, 0.07], [0, 1.15, -0.45, 0.66, 0.045], [0, 1.65, -0.02, 0.32, 0.02], [0, 1.9, 0.24, 0.1, 0.006]], [1, 0], () => black);
    s.pair([[0.58, -0.3, -1.75, 0.6, 0.06], [1.0, -0.6, -1.55, 0.72, 0.045], [1.35, -0.85, -1.2, 0.5, 0.025], [1.5, -0.95, -0.95, 0.2, 0.008]], [0.3, 0.95], () => black);
    return s.pair([[0, 0.04, 2.6, 0.6, 0.05], [0.5, 0.04, 2.8, 0.5, 0.03], [1.0, 0.04, 3.2, 0.12, 0.008]], [0, 1], () => black).make();
  },
  whales() { // a humpback
    const L = 13.5, s = new Shape(), dark = [0.07, 0.08, 0.095], pale = [0.6, 0.62, 0.62], knob = [0.16, 0.17, 0.18];
    s.body(L, [[0, 0.16, 0.14, -0.25], [0.5, 0.62, 0.42, -0.22], [1.6, 1.1, 0.82, -0.2], [3.2, 1.45, 1.35, -0.18], [5.2, 1.5, 1.5, -0.08], [7.4, 1.25, 1.28, 0.04], [9.4, 0.72, 0.85, 0.16], [11.2, 0.3, 0.46, 0.2], [12.3, 0.15, 0.25, 0.2], [12.8, 0.1, 0.14, 0.2]], (q) => { const st = q[2] + L / 2, groove = 0.72 + 0.28 * Math.cos(Math.atan2(q[0], -q[1]) * 26); return q[1] < -0.55 && st < 7.4 ? mixc(dark, pale.map((c) => c * groove), step(-0.55, -0.95, q[1])) : mixc(dark, knob, 0.22 + 0.12 * Math.sin(q[0] * 5 + st * 3.1) * Math.sin(st * 1.3 + q[1] * 4)); }, 30, 46);
    for (const [x, st, y] of [[0, 0.7, 0.22], [0, 1.15, 0.44], [0, 1.6, 0.6], [0.36, 0.9, 0.12], [0.5, 1.5, 0.38], [0.7, 2.1, 0.5]]) for (const sd of x ? [-1, 1] : [1]) { const r = 0.09, row = (h, k) => Array.from({ length: 6 }, (_, i) => [sd * x + Math.sin((i / 6) * 6.283) * r * k, y + h, st - L / 2 + Math.cos((i / 6) * 6.283) * r * k * 1.3]); s.loft([row(-0.06, 1.1), row(0.03, 0.9), row(0.08, 0.02)], () => knob); }
    s.fin([[0, 1.05, 1.25, 1.5, 0.14], [0, 1.32, 1.85, 0.85, 0.08], [0, 1.5, 2.35, 0.25, 0.02]], [1, 0], () => dark);
    const flip = (j) => mixc(dark, pale, j * 1.6); s.pair([[1.2, -0.55, -3.4, 0.95, 0.15], [2.2, -0.95, -2.9, 1.05, 0.12], [3.3, -1.3, -2.1, 0.85, 0.08], [4.3, -1.5, -1.1, 0.5, 0.05], [4.75, -1.55, -0.55, 0.15, 0.015]], [0.25, 0.96], flip);
    return s.pair([[0, 0.2, 5.5, 1.1, 0.1], [0.8, 0.2, 5.75, 1.05, 0.07], [1.6, 0.2, 6.15, 0.75, 0.04], [2.15, 0.2, 6.65, 0.16, 0.01]], [0, 1], () => dark).make();
  },
  sperm() { // a third of it head, square in front, the back wrinkled, a low hump for a fin
    const L = 15, s = new Shape(), dark = [0.115, 0.115, 0.12], light = [0.2, 0.2, 0.2], scar = [0.36, 0.36, 0.35];
    s.body(L, [[0, 0.01, 0.02, 0.25], [0.03, 0.5, 0.75, 0.24], [0.12, 0.78, 1.04, 0.22], [0.5, 0.98, 1.22, 0.2], [2, 1.12, 1.36, 0.14], [4.2, 1.25, 1.42, 0.02], [6, 1.45, 1.5, -0.04], [8.2, 1.3, 1.38, 0], [10.4, 0.82, 1.0, 0.08], [12.4, 0.36, 0.56, 0.14], [13.6, 0.17, 0.28, 0.16], [14.1, 0.1, 0.15, 0.16]], (q) => { const st = q[2] + L / 2, jaw = st > 0.9 && st < 4.2 && q[1] < -0.95 && Math.abs(q[0]) < 0.5, fold = st > 5 ? 0.5 + 0.5 * Math.sin(st * 13 + 2 * Math.sin(q[1] * 5)) : 0.2 + 0.2 * Math.sin(st * 3 + q[0] * 4), mark = Math.sin(st * 7.3 + q[1] * 9) * Math.sin(q[1] * 6.1 - st * 2.2) > 0.93 && st < 4; return jaw ? [0.42, 0.41, 0.4] : mark ? scar : mixc(dark, light, fold); }, 36, 120);
    s.body(5, [[0, 0.05, 0.05, -1.28], [0.4, 0.16, 0.12, -1.28], [2.4, 0.24, 0.14, -1.25], [3.6, 0.3, 0.12, -1.1]], () => [0.3, 0.3, 0.3], 10, 10); // the narrow lower jaw, shifted forward below
    const from = s.p.length / 3 - 110; for (let i = from; i < s.p.length / 3; i++) s.p[i * 3 + 2] -= 3.9;
    s.fin([[0, 1.05, 1.9, 1.7, 0.22], [0, 1.5, 2.5, 0.8, 0.12], [0, 1.64, 2.85, 0.25, 0.03]], [1, 0], () => dark); for (const [z, h] of [[4, 0.95], [4.7, 0.85], [5.3, 0.72]]) s.fin([[0, h - 0.2, z, 0.55, 0.12], [0, h + 0.14, z + 0.2, 0.2, 0.03]], [1, 0], () => dark);
    s.pair([[1.1, -0.75, -2.6, 0.85, 0.13], [1.8, -1.15, -2.25, 0.85, 0.09], [2.3, -1.4, -1.8, 0.5, 0.04], [2.45, -1.45, -1.5, 0.15, 0.012]], [0.3, 0.95], () => dark);
    return s.pair([[0, 0.16, 5.9, 1.2, 0.11], [0.9, 0.16, 6.1, 1.15, 0.08], [1.8, 0.16, 6.55, 0.8, 0.04], [2.3, 0.16, 7.15, 0.14, 0.01]], [0, 1], () => dark).make();
  },
  mantas() { // the whole fish is a wing, 4.7 m across
    const s = new Shape(), black = [0.035, 0.04, 0.05], white = [0.82, 0.83, 0.82], L = 3.7;
    s.wings((u) => [2.35 * u, 0.05 * u * u, -1.45 + 0.25 * u + 1.05 * u ** 2.2, Math.max(0.03, 2.1 * (1 - u) ** 0.62 * (1 - 0.35 * u) + 0.05), 0.24 * (1 - u) ** 1.3 + 0.012], (u, top, f) => (top ? (u > 0.14 && u < 0.5 && Math.abs(f - 0.22 - 0.3 * (u - 0.14)) < 0.09 ? white : black) : u > 0.86 || (f > 0.82 && u > 0.3) ? [0.25, 0.26, 0.28] : white), 22, 12);
    s.pair([[0.36, -0.02, -1.4, 0.34, 0.04], [0.4, -0.06, -1.68, 0.24, 0.035], [0.34, -0.1, -1.86, 0.08, 0.012]], [0.8, 0.5], () => black);      // the horns, which steer food into the mouth
    s.fin([[0, 0.12, 0.4, 0.3, 0.02], [0, 0.32, 0.6, 0.08, 0.005]], [1, 0], () => black);
    const tail = []; for (let j = 0; j <= 8; j++) { const t = j / 8, r = 0.05 * (1 - 0.85 * t); tail.push(Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * 6.283) * r, 0.03 + Math.cos((i / 6) * 6.283) * r, 0.5 + 1.35 * t])); } return s.loft(tail, () => black).make();
  },
  sharks() { // a whale shark: a wide flat head, pale spots in rows between pale bars
    const L = 10, s = new Shape(), back = [0.13, 0.19, 0.23], pale = [0.68, 0.7, 0.68], spot = [0.66, 0.72, 0.7];
    s.body(L, [[0, 0.01, 0.01, 0.02], [0.03, 0.55, 0.12, 0.02], [0.12, 0.82, 0.26, 0.02], [0.7, 0.98, 0.5, 0], [2, 1.04, 0.8, 0], [3.6, 1.0, 0.92, 0], [5.4, 0.72, 0.74, 0.06], [7.2, 0.36, 0.42, 0.14], [8.5, 0.15, 0.2, 0.2], [9, 0.09, 0.15, 0.22]], (q) => { const st = q[2] + L / 2, a = Math.atan2(q[0], q[1] + 0.25), mouth = st < 0.1 && Math.abs(q[1] - 0.02) < 0.09, gill = st > 2 && st < 2.9 && Math.abs(q[1]) < 0.4 && Math.sin(st * 32) > 0.6; if (mouth || gill) return [0.04, 0.05, 0.06]; if (q[1] < -0.3) return pale; const k = 6.283 / (st < 1.8 ? 0.27 : 0.46), dot = Math.cos(st * k) * Math.cos(a * (st < 1.8 ? 13 : 9)), bar = st > 1.8 && Math.cos(st * k) < -0.93; return dot > 0.5 ? spot : bar ? mixc(back, spot, 0.45) : back; }, 72, 190);
    s.fin([[0, 0.75, 0.3, 1.15, 0.1], [0, 1.2, 0.75, 0.75, 0.06], [0, 1.6, 1.2, 0.3, 0.02]], [1, 0], () => back); s.fin([[0, 0.45, 2.2, 0.5, 0.05], [0, 0.75, 2.6, 0.18, 0.012]], [1, 0], () => back);
    s.pair([[0.85, -0.35, -2.0, 1.15, 0.12], [1.6, -0.6, -1.5, 0.9, 0.08], [2.25, -0.8, -0.8, 0.5, 0.04], [2.55, -0.88, -0.35, 0.12, 0.01]], [0.3, 0.95], (j) => mixc(back, [0.2, 0.27, 0.3], j));
    s.fin([[0, 0.2, 3.7, 0.8, 0.09], [0, 1.2, 4.35, 0.6, 0.06], [0, 2.1, 5.0, 0.16, 0.012]], [1, 0], () => back); return s.fin([[0, 0.2, 3.7, 0.8, 0.09], [0, -0.45, 4.1, 0.5, 0.05], [0, -1.0, 4.45, 0.12, 0.012]], [1, 0], () => back).make();
  },
  birds() { // a herring gull, 1.4 m across
    const s = new Shape(), L = 0.62, white = [0.86, 0.86, 0.84], grey = [0.46, 0.5, 0.54], black = [0.03, 0.03, 0.035], bill = [0.85, 0.55, 0.08];
    s.body(L, [[0, 0.004, 0.006, -0.006], [0.055, 0.011, 0.014, 0], [0.075, 0.03, 0.034, 0.008], [0.12, 0.04, 0.043, 0.012], [0.17, 0.042, 0.044, 0.005], [0.27, 0.068, 0.068, 0], [0.38, 0.055, 0.052, 0.004], [0.5, 0.022, 0.022, 0.012], [0.54, 0.014, 0.012, 0.014]], (q) => { const st = q[2] + L / 2; return st < 0.066 ? bill : Math.abs(st - 0.105) < 0.012 && Math.abs(q[0]) > 0.028 && q[1] > 0.012 && q[1] < 0.035 ? black : white; }, 14, 40);
    s.wings((u) => [0.7 * u, 0.03 + 0.09 * Math.sin(Math.min(1, u * 1.15) * 1.9), u < 0.42 ? -0.07 - 0.13 * u : -0.1246 + 0.42 * (u - 0.42) ** 1.35, 0.175 * (1 - u ** 3.2) + 0.012, 0.014 * (1 - u) + 0.002], (u, top, f) => (u > 0.86 ? black : top ? (f > 0.88 ? white : grey) : white), 14, 5);
    const tail = [-1, 0, 1].map((x) => [[x * 0.02, 0.016, 0.17], [x * 0.075, 0.016, 0.31], [x * 0.075, 0.01, 0.31], [x * 0.02, 0.008, 0.17]]); return s.loft(tail, () => white).make();
  },
  jellies() { // a bell, hollow below, with four frilled arms and a fringe
    const s = new Shape(), pale = [0.72, 0.74, 0.86], rim = [0.8, 0.62, 0.78], n = 14, ring = (r, y) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * 6.283) * r, y, Math.cos((i / n) * 6.283) * r]);
    s.loft([ring(0.004, 0.12), ring(0.07, 0.112), ring(0.13, 0.085), ring(0.18, 0.035), ring(0.205, -0.03), ring(0.19, -0.045), ring(0.14, 0.005), ring(0.07, 0.05), ring(0.004, 0.06)], (q) => mixc(pale, rim, step(0.12, 0.2, Math.hypot(q[0], q[2]))));
    const trail = (r, a, len, t, c) => { const rows = []; for (let j = 0; j <= 7; j++) { const f = j / 7, w = t * (1 - 0.8 * f), x = Math.sin(a) * r, z = Math.cos(a) * r; rows.push(Array.from({ length: 4 }, (_, i) => [x + Math.sin((i / 4) * 6.283) * w, -len * f, z + Math.cos((i / 4) * 6.283) * w])); } s.loft(rows, () => c); };
    for (let i = 0; i < 4; i++) trail(0.035, i * 1.571, 0.5, 0.022, rim); for (let i = 0; i < 10; i++) trail(0.19, i * 0.628 + 0.2, 0.36 + 0.1 * (i % 3), 0.005, pale); return s.make();
  },
  turtles() { // a green turtle: a shell of plates, long front flippers to row with, short hind ones to steer
    const s = new Shape(), L = 1.25, horn = [0.27, 0.2, 0.1], seam = [0.5, 0.42, 0.24], pale = [0.74, 0.69, 0.5], skin = [0.2, 0.2, 0.14], line = [0.55, 0.52, 0.38];
    const plate = (q) => { const z = q[2] / 0.19, x = Math.abs(q[0]), row = z - Math.floor(z), mid = x < 0.13 ? Math.abs(row - 0.5) : Math.abs(((z + 0.5) % 1 + 1) % 1 - 0.5); return mid > 0.42 || Math.abs(x - 0.13) < 0.014 || Math.abs(x - 0.33) < 0.014; };
    s.body(0.96, [[0, 0.01, 0.01, 0.03], [0.04, 0.17, 0.07, 0.03], [0.16, 0.33, 0.13, 0.03], [0.36, 0.41, 0.18, 0.04], [0.58, 0.37, 0.16, 0.03], [0.8, 0.2, 0.09, 0.01], [0.94, 0.02, 0.015, 0]], (q) => (q[1] < -0.02 ? pale : plate(q) ? seam : horn), 56, 64);
    const scales = (q) => (q[1] < -0.03 ? pale : Math.sin(q[0] * 75) * Math.sin(q[2] * 62) > 0.45 ? line : skin), from = s.p.length; s.body(0.36, [[0, 0.01, 0.01, 0.02], [0.02, 0.045, 0.04, 0.02], [0.1, 0.075, 0.07, 0.035], [0.18, 0.07, 0.065, 0.03], [0.34, 0.08, 0.06, 0.01], [0.36, 0.07, 0.05, 0.01]], scales, 18, 18); for (let i = from + 2; i < s.p.length; i += 3) s.p[i] -= 0.58;      // head and neck
    const limb = (j) => mixc(skin, line, 0.15 + 0.2 * j);
    s.pair([[0.27, 0.0, -0.36, 0.2, 0.035], [0.5, -0.02, -0.42, 0.2, 0.028], [0.72, -0.05, -0.3, 0.17, 0.018], [0.9, -0.08, -0.1, 0.11, 0.01], [0.97, -0.1, 0.04, 0.03, 0.004]], [0, 1], limb);
    return s.pair([[0.18, -0.02, 0.3, 0.14, 0.025], [0.3, -0.03, 0.4, 0.14, 0.016], [0.38, -0.04, 0.52, 0.08, 0.006]], [0, 1], limb).make();
  },
  octopus() { // sitting on the bottom, arms spread. The shader folds them behind when it jets
    const s = new Shape(), skin = [0.5, 0.36, 0.24], dark = [0.36, 0.23, 0.15], col = (q) => mixc(skin, dark, 0.5 + 0.5 * Math.sin(q[0] * 31 + q[2] * 17) * Math.sin(q[2] * 29 + q[1] * 23)), n = 14;
    const ball = (x, y, z, a, b, c, colour) => { const rows = []; for (let j = 0; j <= 9; j++) { const t = (j / 9) * Math.PI; rows.push(Array.from({ length: n }, (_, i) => [x + Math.sin((i / n) * 6.283) * Math.max(0.01, Math.sin(t)) * a, y + Math.cos((i / n) * 6.283) * Math.max(0.01, Math.sin(t)) * b, z - Math.cos(t) * c])); } s.loft(rows, colour); };
    ball(0, 0.27, -0.27, 0.17, 0.14, 0.28, col); ball(0, 0.2, 0, 0.13, 0.11, 0.14, col); for (const sd of [-1, 1]) ball(sd * 0.09, 0.3, 0, 0.035, 0.035, 0.04, () => [0.75, 0.6, 0.25]);
    for (let k = 0; k < 8; k++) { const a0 = ((k + 0.5) / 8) * 6.283, rows = []; for (let j = 0; j <= 20; j++) { const t = j / 20, r = 0.05 + 1.05 * t, a = a0 + 0.75 * t * t * (k % 2 ? 1 : -1), w = 0.052 * (1 - 0.88 * t) + 0.003, cy = 0.09 * (1 - t) ** 3 - 0.03 + 0.01 * Math.sin(t * 14 + k); rows.push(Array.from({ length: 6 }, (_, i) => { const e = (i / 6) * 6.283; return [Math.sin(a) * r + Math.cos(a) * Math.sin(e) * w, Math.min(0.095, cy + Math.cos(e) * w), Math.cos(a) * r - Math.sin(a) * Math.sin(e) * w]; })); } s.loft(rows, col); }
    return s.make();
  },
  megalodon() { // a great white's shape, at the size the biggest are now thought to have reached or near it
    const L = 14, s = new Shape(), grey = [0.2, 0.22, 0.235], pale = [0.74, 0.74, 0.7];
    s.body(L, [[0, 0.05, 0.05, 0.1], [0.5, 0.5, 0.42, 0.08], [1.6, 1.0, 0.95, 0], [3.4, 1.42, 1.5, -0.02], [5.6, 1.5, 1.62, 0], [8, 1.12, 1.25, 0.06], [10.4, 0.55, 0.66, 0.14], [12, 0.26, 0.3, 0.2], [12.8, 0.14, 0.2, 0.22]], (q) => { const st = q[2] + L / 2, gill = st > 3 && st < 4.2 && Math.abs(q[1]) < 0.65 && Math.sin(st * 26) > 0.55, mouth = st > 0.9 && st < 2.1 && Math.abs(q[1] + 0.34 + 0.1 * (st - 1)) < 0.09; return mouth || gill ? [0.05, 0.05, 0.055] : q[1] < -0.3 + 0.12 * Math.sin(st * 2.2) ? pale : grey; }, 36, 80);
    for (const sd of [-1, 1]) { const e = (r, o) => Array.from({ length: 10 }, (_, i) => [sd * (0.72 + o), 0.28 + Math.cos((i / 10) * 6.283) * r, -5.75 - sd * Math.sin((i / 10) * 6.283) * r]); s.loft([e(0.13, 0), e(0.1, 0.07), e(0.01, 0.1)], () => [0.008, 0.008, 0.01]); }
    s.fin([[0, 1.45, -1.9, 2.1, 0.16], [0, 2.3, -1.0, 1.45, 0.1], [0, 3.1, 0.0, 0.8, 0.05], [0, 3.5, 0.75, 0.25, 0.015]], [1, 0], () => grey); s.fin([[0, 0.66, 3.2, 0.5, 0.05], [0, 1.0, 3.6, 0.2, 0.01]], [1, 0], () => grey); s.fin([[0, -0.6, 3.3, 0.5, 0.05], [0, -0.95, 3.7, 0.2, 0.01]], [1, 0], () => grey);
    s.pair([[1.25, -0.55, -3.1, 1.5, 0.14], [2.4, -1.0, -2.3, 1.15, 0.1], [3.5, -1.45, -1.2, 0.65, 0.05], [4.1, -1.7, -0.3, 0.15, 0.012]], [0.3, 0.95], (j) => mixc(grey, [0.12, 0.13, 0.14], j)); s.pair([[0.7, -0.75, 1.5, 0.8, 0.07], [1.25, -1.0, 2.0, 0.2, 0.012]], [0.3, 0.95], () => grey);
    s.fin([[0, 0.2, 5.2, 1.0, 0.12], [0, 1.4, 5.9, 0.85, 0.08], [0, 2.8, 6.8, 0.2, 0.015]], [1, 0], () => grey); return s.fin([[0, 0.2, 5.2, 1.0, 0.12], [0, -0.9, 5.8, 0.75, 0.07], [0, -1.95, 6.5, 0.18, 0.015]], [1, 0], () => grey).make();
  },
  squid() { // swims tail first, arms trailing
    const L = 10, s = new Shape(), red = [0.42, 0.11, 0.08], pale = [0.66, 0.36, 0.3], col = (q) => mixc(pale, red, step(-0.35, 0.25, q[1]) * (0.8 + 0.2 * Math.sin(q[2] * 9 + q[0] * 13)));
    s.body(L, [[0, 0.02, 0.02, 0], [0.5, 0.2, 0.2, 0], [1.3, 0.4, 0.4, 0], [2.3, 0.46, 0.46, 0], [2.75, 0.42, 0.42, 0], [2.95, 0.27, 0.27, 0], [3.3, 0.32, 0.3, 0], [3.7, 0.26, 0.24, 0], [3.9, 0.05, 0.05, 0]], col, 18, 30);
    s.pair([[0, 0, -4.95, 1.3, 0.04], [0.45, 0, -4.7, 1.0, 0.03], [0.85, 0, -4.35, 0.35, 0.01]], [0, 1], () => red);
    for (const sd of [-1, 1]) { const row = (r, o) => Array.from({ length: 12 }, (_, i) => [sd * (0.27 + o), 0.04 + Math.cos((i / 12) * 6.283) * r, -1.65 - sd * Math.sin((i / 12) * 6.283) * r]); s.loft([row(0.17, 0), row(0.15, 0.06), row(0.002, 0.085)], (q, j) => (j < 0.4 ? [0.75, 0.72, 0.6] : [0.01, 0.01, 0.012])); }
    const arm = (a, len, thick, club) => { const rows = []; for (let j = 0; j <= 16; j++) { const t = j / 16, r = thick * (1 - 0.86 * t) * (club && t > 0.84 ? 4.5 : 1), o = 0.2 + 0.5 * Math.sin(t * 2.4) * (club ? 0.7 : 1), cx = Math.cos(a) * o, cy = Math.sin(a) * o; rows.push(Array.from({ length: 6 }, (_, i) => { const w = (-i / 6) * 6.283; return [cx + Math.cos(w) * r, cy + Math.sin(w) * r, -1.35 + t * len]; })); } s.loft(rows, (q, j) => mixc(red, pale, j * 0.6)); };
    for (let i = 0; i < 8; i++) arm(((i + 0.5) / 8) * 6.283, 2.9 + (i % 3) * 0.25, 0.085, false); arm(0.15, 6.2, 0.05, true); arm(Math.PI - 0.15, 6, 0.05, true); return s.make();
  },
};
const FISH = [[1, 1, 1], [1.5, 1.25, 0.35], [0.5, 0.85, 1.5], [1.35, 0.75, 0.6]];                     // silver, yellow, blue, pinkish
const BLOOM = [[1, 1, 1], [1.25, 0.8, 0.95], [1.35, 0.95, 0.5]], PLAIN = [1, 1, 1];                                      // moon jellies, pink ones, amber ones

const VERT = /* glsl */ `
  attribute vec3 tint, hue; attribute vec4 swim; attribute float surf;
  uniform float uLong, uSide, uTime, uSpan;
  varying vec3 vPos, vN, vTint; varying float vDeep;
  void main() {
    vec3 p = position; float f = p.z / uLong + 0.5, k = f * f, d = swim.y * k * sin(swim.x - f * 3.2);
    if (uSide > 5.5) { // a turtle: only what sticks out past the shell rows
      float s = smoothstep(0.38, 1.0, abs(p.x) / uSpan) * (1.0 - smoothstep(0.15, 0.3, p.z)); p.y += swim.y * 1.7 * s * sin(swim.x - s); p.z += swim.y * 0.9 * s * cos(swim.x - s);
    } else if (uSide > 4.5) { // an octopus. swim.w: how far its arms are folded behind it
      float r = length(p.xz), arm = (1.0 - smoothstep(0.095, 0.11, p.y)), out_ = arm * smoothstep(0.1, 0.9, r); p.xz += out_ * swim.y * 1.6 * vec2(sin(swim.x + r * 5.0 + p.z * 3.0), cos(swim.x * 0.8 + r * 5.0 + p.x * 3.0));
      p = mix(p, vec3(p.x * 0.2, 0.2 + p.y + 0.1 * p.x, 0.05 + r), arm * swim.w); if (arm < 0.5) p.y -= 0.08 * swim.w;
    } else if (uSide > 3.5) { // a jellyfish: the bell squeezes, and what hangs from it follows
      float hang = max(-p.y - 0.05, 0.0); p.xz *= 1.0 + swim.y * sin(swim.x + p.y * 5.0); p.xz += hang * 0.22 * vec2(sin(swim.x * 0.7 + p.y * 9.0), cos(swim.x * 0.6 + p.y * 8.0));
    } else if (uSide > 2.5) { // wings
      float s = abs(p.x) / uSpan; p.y += swim.y * (0.45 * s + 0.55 * s * s) * sin(swim.x - s * 1.3); p.x *= 1.0 - 0.1 * s * abs(sin(swim.x - s)) * min(1.0, swim.y * 3.0);
    } else if (uSide > 1.5) { float g = smoothstep(0.36, 1.0, f); p.x += swim.y * g * sin(swim.x * 0.6 - f * 6.0 + position.y * 5.0); p.y += swim.y * g * cos(swim.x * 0.47 - f * 5.0 + position.x * 5.0); }
    else if (uSide > 0.5) p.x += d; else p.y += d;
    p.y -= swim.z * (f - 0.45) * (f - 0.45) * 4.0 * uLong;
    vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vN = mat3(instanceMatrix) * normal; vTint = tint * hue; vDeep = surf - w.y;
    #ifdef UNDER
      if (vDeep > 0.0) { float a = min(vDeep, 3.0) * 0.03; w.xz += a * vec2(sin(uTime * 2.1 + w.x * 1.7 + w.z), cos(uTime * 1.8 + w.z * 1.9 - w.x)); w.y = surf - vDeep * 0.75; }      // water bends the light: things look shallower, and waver
    #endif
    vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FRAG = /* glsl */ `
  precision highp float;
  ${AIR}
  uniform vec3 uLight, uLightCol, uLit, uSkySea, uDeep, uMurk, uK; uniform vec2 uFog; uniform float uRough, uTime, uClear; uniform sampler2D uRipple;
  varying vec3 vPos, vN, vTint; varying float vDeep;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vPos); float dist = length(cameraPosition - vPos), a = 1.0; vec3 col;
    #ifdef UNDER
      if (vDeep < 0.0) discard;
      float c = max(v.y, 0.03), s = uRough * (0.4 + smoothstep(20.0, 400.0, dist)), fres = 0.02 + 0.98 * pow(1.0 - c, 5.0 * exp(-2.69 * s)) / (1.0 + 22.7 * pow(s, 1.5));
      vec3 T = exp(-uK * vDeep * (1.0 + 1.0 / sqrt(1.0 - (1.0 - c * c) / 1.77)));
      float net = pow(texture2D(uRipple, vPos.xz / 2.6 + uTime * 0.03).z, 3.0) * exp(-vDeep * 0.2) * max(n.y, 0.0);      // light dancing on the back
      col = mix(uLit * uDeep * uMurk, vTint * (uLit * (0.62 + 0.38 * n.y) + uLightCol * net * 0.5), T);
      a = uClear * (1.0 - fres) * smoothstep(0.02, 0.3, max(T.g, T.b)) * (1.0 - smoothstep(250.0, 500.0, dist));
    #elif defined(DRY)
      col = vTint * (uLit * (0.7 + 0.3 * n.y) + uLightCol * (max(dot(n, uLight), 0.0) * 0.45 + 0.12 * max(-n.y, 0.0)));      // feathers, with light from the water below
      col = mix(col, air(normalize(vec3(-v.x, 0.0, -v.z)), uSkySea), smoothstep(uFog.x, uFog.y, dist));
    #else
      vec3 h = normalize(uLight + v), r = reflect(-v, n); float shine = pow(1.0 - max(dot(n, v), 0.0), 4.0);
      col = vTint * (uLit * (0.6 + 0.4 * n.y) + uLightCol * max(dot(n, uLight), 0.0) * 0.4) + uLightCol * pow(max(dot(n, h), 0.0), 60.0) * 0.5 + air(vec3(r.x, abs(r.y), r.z), uSkySea) * (0.04 + 0.4 * shine);      // wet skin
      col = mix(col, air(normalize(vec3(-v.x, 0.0, -v.z)), uSkySea), smoothstep(uFog.x, uFog.y, dist));
    #endif
    gl_FragColor = vec4(col, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #ifdef UNDER
      gl_FragColor.rgb *= a;
    #endif
  }`;

export class Creatures {
  constructor(app, small) {
    this.app = app; this.small = small; this.group = new THREE.Group(); this.group.name = 'sea-life'; app.scene.add(this.group); this.kinds = {}; this.time = { value: 0 }; this._w = { h: 0, hd: 0, u: 0, w: 0 }; this.puffs = [];
  }
  /** Made the first time one turns up. */
  _kind(kind) {
    if (this.kinds[kind]) return this.kinds[kind]; const n = MOST[kind], g = BUILD[kind](), at = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    const q = { g, swim: at('swim', 4), hue: at('hue', 3), surf: at('surf', 1) }, S = this.app.sea.u, u = { ...S, uLong: { value: LONG[kind] }, uSide: { value: SWAY[kind] || 0 }, uSpan: { value: SPAN[kind] || 1 }, uClear: { value: kind === 'jellies' ? 0.62 : 1 }, uTime: this.time }, mat = (o) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide, ...o });
    const add = (m, order) => { const k = new THREE.InstancedMesh(g, m, n); k.frustumCulled = false; k.renderOrder = order; k.name = kind; k.raycast = () => {}; k.count = 0; this.group.add(k); return k; };
    if (!DEEP.has(kind)) q.over = add(mat(kind === 'birds' ? { defines: { DRY: '' } } : {}), 0);
    if (kind !== 'birds') q.under = add(mat({ side: THREE.FrontSide, defines: { UNDER: '' }, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), -2);      // straight after the sea and before all else
    q.at = (q.over || q.under).instanceMatrix; if (q.under) q.under.instanceMatrix = q.at; return (this.kinds[kind] = q);
  }

  /** stamps: foam to add to the sea, as app.js collects it. */
  update(dt, life, wx, ox, oz, stamps) {
    this.time.value = (this.time.value + dt) % 1000; const count = {}; let any = false;
    for (const g of [...life.groups, ...(this.app.hazards?.groups || [])]) { const q = this._kind(g.kind), M = q.at, herd = HERD.has(g.kind), hue = g.kind === 'fish' ? FISH[g.look] : g.kind === 'jellies' ? BLOOM[g.look] : null; let i = count[g.kind] || 0; const most = this.small && herd ? Math.min(MOST[g.kind], i + 20) : MOST[g.kind];
      const still = herd ? wx.water(g.x, g.z, this._w).h : 0;
      for (const a of g.a) { if (i >= most) break; const h = herd ? still : wx.water(a.x, a.z, this._w).h, lift = h * Math.max(0, Math.min(1, a.y > 0 && g.kind === 'birds' ? 1 - a.y / 4 : 1 + a.y / 6)); _e.set(a.pitch, (g.kind === 'squid' ? 180 - a.hd : -a.hd) * (Math.PI / 180), a.roll, 'YXZ'); _m.compose(_p.set(a.x - ox, a.y + lift, a.z - oz), _q.setFromEuler(_e), _s.setScalar(a.size)); _m.toArray(M.array, i * 16);
        q.swim.array.set([a.phase % 6283.185, a.amp / a.size, a.arch, a.fold || 0], i * 4); q.hue.array.set(hue || a.hue || PLAIN, i * 3); q.surf.array[i] = h; i++; if (!CALM.has(g.kind) && a.y > -0.5 * LONG[g.kind] * 0.13 && a.y < 0.4) stamps.push([a.x - wx.carried[0], a.z - wx.carried[1], LONG[g.kind] * 0.3, Math.min(1, a.v / 6) * 0.07 * dt * 60]); }
      count[g.kind] = i; if (i && q.under) any = true; }
    for (const k in this.kinds) { const q = this.kinds[k], n = count[k] || 0; if (q.under) q.under.count = n; if (q.over) q.over.count = n; if (n) q.at.needsUpdate = q.swim.needsUpdate = q.hue.needsUpdate = q.surf.needsUpdate = true; }
    this.app.sea.mesh.renderOrder = any || this.app.hazardView?.under ? -3 : 0; this._events(dt, life, wx, ox, oz, stamps);
  }

  /** Blows, splashes, their sound, and the crew's call. */
  _events(dt, life, wx, ox, oz, stamps) {
    const { app } = this, P = app.spray, b = app.boat, rnd = (a) => (Math.random() - 0.5) * 2 * a, wind = wx.wind(b.p[0], b.p[2], 3, _wind);
    for (const e of life.events) { const x = e.x - ox, z = e.z - oz, y = wx.water(e.x, e.z, this._w).h, f = (e.hd * Math.PI) / 180, far = Math.hypot(x, z); if (e.first) app.sighted?.(e);
      if (e.is === 'blow') { // a sperm whale's goes forward and to its left
        const sperm = e.kind === 'sperm', nose = (sperm ? 0.47 : 0.3) * KINDS[e.kind].long, on = sperm ? 3.4 : 0, left = sperm ? 2.2 : 0; this.puffs.push({ x: e.x + Math.sin(f) * nose, z: e.z - Math.cos(f) * nose, vx: Math.sin(f) * on - Math.cos(f) * left, vz: -Math.cos(f) * on - Math.sin(f) * left, up: sperm ? 0.7 : 1, top: sperm ? 0.7 : 0, t: 0, T: 0.35 + e.size * 0.7, size: e.size }); app.sound.burst?.('blow', far, e.size); }
      else if (e.is === 'cry') app.sound.cry?.(far);
      else if (e.is === 'splash') { const n = Math.round((this.small ? 50 : 130) * Math.min(1.6, 0.3 + e.size * 1.5)), R = 0.5 + e.size * 3; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = R * Math.sqrt(Math.random()), up = (1.5 + e.size * 6) * Math.random(); P._one(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r, Math.cos(a) * (1 + e.size * 3) * Math.random(), up, Math.sin(a) * (1 + e.size * 3) * Math.random(), 0.3 + e.size * Math.random() * 1.2, 1 + e.size * 1.4, Math.random() < 0.4, -0.5); } stamps.push([e.x - wx.carried[0], e.z - wx.carried[1], 2 + e.size * 9, 0.8]); app.sound.burst?.('splash', far, e.size); }
    }
    life.events.length = 0;
    for (const q of this.puffs) { q.t += dt; const x = q.x - ox, z = q.z - oz, y = wx.water(q.x, q.z, this._w).h, n = Math.ceil((this.small ? 50 : 110) * dt * (0.4 + q.size)); for (let i = 0; i < n; i++) P._one(x + rnd(0.1 + 0.2 * q.size), y + 0.3 + 0.5 * q.size + q.top, z + rnd(0.1 + 0.2 * q.size), wind[0] * 0.3 + q.vx + rnd(0.3 + 0.7 * q.size), q.up * (2.2 + 6 * q.size) * (0.6 + 0.4 * Math.random()), wind[2] * 0.3 + q.vz + rnd(0.3 + 0.7 * q.size), 0.25 + 1.5 * q.size * Math.random(), 0.7 + 1.8 * q.size, true, -0.5); }
    this.puffs = this.puffs.filter((q) => q.t < q.T);
  }
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _wind = [0, 0, 0];
