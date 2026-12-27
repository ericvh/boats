// What the sea life of life.js looks like. Each kind is one mesh drawn many times over, in two goes: what is out of
// the water like anything else, and what is under it seen through the surface, dimmer and bluer the deeper it is.
// The sea itself is opaque. So the second go draws only what lies behind the sea's surface, and blends it over the water.

import * as THREE from 'three';
import { AIR } from './sky.js';
import { KINDS } from './life.js';

const MOST = { fish: 140, dolphins: 8, orcas: 5, whales: 2, squid: 1, megalodon: 1 }, LONG = { ...Object.fromEntries(Object.entries(KINDS).map(([k, K]) => [k, K.long])), megalodon: 14 };      // the last is one of the hazards of hazards.js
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

const VERT = /* glsl */ `
  attribute vec3 tint, hue; attribute vec4 swim; attribute float surf;
  uniform float uLong, uSide, uTime;
  varying vec3 vPos, vN, vTint; varying float vDeep;
  void main() {
    vec3 p = position; float f = p.z / uLong + 0.5, k = f * f, d = swim.y * k * sin(swim.x - f * 3.2);
    if (uSide > 1.5) { float g = smoothstep(0.36, 1.0, f); p.x += swim.y * g * sin(swim.x * 0.6 - f * 6.0 + position.y * 5.0); p.y += swim.y * g * cos(swim.x * 0.47 - f * 5.0 + position.x * 5.0); }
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
  uniform vec3 uLight, uLightCol, uLit, uSkySea, uDeep, uMurk, uK; uniform vec2 uFog; uniform float uRough, uTime; uniform sampler2D uRipple;
  varying vec3 vPos, vN, vTint; varying float vDeep;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vPos); float dist = length(cameraPosition - vPos), a = 1.0; vec3 col;
    #ifdef UNDER
      if (vDeep < 0.0) discard;
      float c = max(v.y, 0.03), s = uRough * (0.4 + smoothstep(20.0, 400.0, dist)), fres = 0.02 + 0.98 * pow(1.0 - c, 5.0 * exp(-2.69 * s)) / (1.0 + 22.7 * pow(s, 1.5));
      vec3 T = exp(-uK * vDeep * (1.0 + 1.0 / sqrt(1.0 - (1.0 - c * c) / 1.77)));
      float net = pow(texture2D(uRipple, vPos.xz / 2.6 + uTime * 0.03).z, 3.0) * exp(-vDeep * 0.2) * max(n.y, 0.0);      // light dancing on the back
      col = mix(uLit * uDeep * uMurk, vTint * (uLit * (0.62 + 0.38 * n.y) + uLightCol * net * 0.5), T);
      a = (1.0 - fres) * smoothstep(0.02, 0.3, max(T.g, T.b)) * (1.0 - smoothstep(250.0, 500.0, dist));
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
    const q = { g, swim: at('swim', 4), hue: at('hue', 3), surf: at('surf', 1) }, S = this.app.sea.u, u = { ...S, uLong: { value: LONG[kind] }, uSide: { value: kind === 'fish' || kind === 'megalodon' ? 1 : kind === 'squid' ? 2 : 0 }, uTime: this.time }, mat = (o) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide, ...o });
    const add = (m, order) => { const k = new THREE.InstancedMesh(g, m, n); k.frustumCulled = false; k.renderOrder = order; k.name = kind; k.raycast = () => {}; k.count = 0; this.group.add(k); return k; };
    if (kind !== 'fish') q.over = add(mat({}), 0);
    q.under = add(mat({ side: THREE.FrontSide, defines: { UNDER: '' }, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), -2);      // straight after the sea and before all else
    if (q.over) q.under.instanceMatrix = q.over.instanceMatrix; return (this.kinds[kind] = q);
  }

  /** stamps: foam to add to the sea, as app.js collects it. */
  update(dt, life, wx, ox, oz, stamps) {
    this.time.value = (this.time.value + dt) % 1000; const count = {}; let any = false;
    for (const g of [...life.groups, ...(this.app.hazards?.groups || [])]) { const q = this._kind(g.kind), M = q.under.instanceMatrix; let i = count[g.kind] || 0; const most = this.small && g.kind === 'fish' ? Math.min(MOST.fish, i + 20) : MOST[g.kind];
      const still = g.kind === 'fish' ? wx.water(g.x, g.z, this._w).h : 0;
      for (const a of g.a) { if (i >= most) break; const h = g.kind === 'fish' ? still : wx.water(a.x, a.z, this._w).h, lift = h * Math.max(0, Math.min(1, 1 + a.y / 6)); _e.set(a.pitch, (g.kind === 'squid' ? 180 - a.hd : -a.hd) * (Math.PI / 180), a.roll, 'YXZ'); _m.compose(_p.set(a.x - ox, a.y + lift, a.z - oz), _q.setFromEuler(_e), _s.setScalar(a.size)); _m.toArray(M.array, i * 16);
        q.swim.array.set([a.phase % 6283.185, a.amp / a.size, a.arch, 0], i * 4); q.hue.array.set(g.kind === 'fish' ? FISH[g.look] : [1, 1, 1], i * 3); q.surf.array[i] = h; i++; if (g.kind !== 'fish' && g.kind !== 'megalodon' && a.y > -0.5 * LONG[g.kind] * 0.13 && a.y < 0.4) stamps.push([a.x - wx.carried[0], a.z - wx.carried[1], LONG[g.kind] * 0.3, Math.min(1, a.v / 6) * 0.07 * dt * 60]); }
      count[g.kind] = i; if (i) any = true; }
    for (const k in this.kinds) { const q = this.kinds[k], n = count[k] || 0; q.under.count = n; if (q.over) q.over.count = n; if (n) q.under.instanceMatrix.needsUpdate = q.swim.needsUpdate = q.hue.needsUpdate = q.surf.needsUpdate = true; }
    this.app.sea.mesh.renderOrder = any || this.app.hazardView?.under ? -3 : 0; this._events(dt, life, wx, ox, oz, stamps);
  }

  /** Blows, splashes, their sound, and the crew's call. */
  _events(dt, life, wx, ox, oz, stamps) {
    const { app } = this, P = app.spray, b = app.boat, rnd = (a) => (Math.random() - 0.5) * 2 * a, wind = wx.wind(b.p[0], b.p[2], 3, _wind);
    for (const e of life.events) { const x = e.x - ox, z = e.z - oz, y = wx.water(e.x, e.z, this._w).h, f = (e.hd * Math.PI) / 180, far = Math.hypot(x, z); if (e.first) app.sighted?.(e);
      if (e.is === 'blow') { const nose = 0.3 * KINDS[e.kind].long; this.puffs.push({ x: e.x + Math.sin(f) * nose, z: e.z - Math.cos(f) * nose, t: 0, T: 0.35 + e.size * 0.7, size: e.size }); app.sound.burst?.('blow', far, e.size); }
      else if (e.is === 'splash') { const n = Math.round((this.small ? 50 : 130) * Math.min(1.6, 0.3 + e.size * 1.5)), R = 0.5 + e.size * 3; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = R * Math.sqrt(Math.random()), up = (1.5 + e.size * 6) * Math.random(); P._one(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r, Math.cos(a) * (1 + e.size * 3) * Math.random(), up, Math.sin(a) * (1 + e.size * 3) * Math.random(), 0.3 + e.size * Math.random() * 1.2, 1 + e.size * 1.4, Math.random() < 0.4, -0.5); } stamps.push([e.x - wx.carried[0], e.z - wx.carried[1], 2 + e.size * 9, 0.8]); app.sound.burst?.('splash', far, e.size); }
    }
    life.events.length = 0;
    for (const q of this.puffs) { q.t += dt; const x = q.x - ox, z = q.z - oz, y = wx.water(q.x, q.z, this._w).h, n = Math.ceil((this.small ? 50 : 110) * dt * (0.4 + q.size)); for (let i = 0; i < n; i++) P._one(x + rnd(0.1 + 0.2 * q.size), y + 0.3 + 0.5 * q.size, z + rnd(0.1 + 0.2 * q.size), wind[0] * 0.3 + rnd(0.3 + 0.7 * q.size), (2.2 + 6 * q.size) * (0.6 + 0.4 * Math.random()), wind[2] * 0.3 + rnd(0.3 + 0.7 * q.size), 0.25 + 1.5 * q.size * Math.random(), 0.7 + 1.8 * q.size, true, -0.5); }
    this.puffs = this.puffs.filter((q) => q.t < q.T);
  }
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _wind = [0, 0, 0];
