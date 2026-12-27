// What the hazards of hazards.js look and sound like. The shapes of the water itself are drawn by the sea's own shader
// (FIELD); here are the funnel, the volcano and what it throws, rocks, smoke and spray, the kraken and the lizard.
// The pirates are in pirates-view.js, the lower-risk ones in mild-view.js. The megalodon and the orcas swim with the other animals, in creatures.js. Each is built the first time it is called up.

import * as THREE from 'three';
import { AIR } from './sky.js';
import { Shape } from './creatures.js';
import { HAZARDS, RINGS, ROCKS, details } from './hazards.js';
import { whereabouts } from './life.js';
import { PIRATES, muzzle, runSkiffs, sailPirates } from './pirates-view.js';
import { MILD_BUILD, driftIce, floatWeed, runBoards, runTowboats, trailWeed } from './mild-view.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const END = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`;
const mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1)));

/** Big soft puffs that face you: smoke, ash, steam, spindrift. */
class Smoke {
  constructor(scene, sky, small) {
    const n = (this.n = small ? 160 : 420), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.at = at('at', 4); this.tone = at('tone', 4); this.list = Array.from({ length: n }, () => ({ age: 9, life: 1 })); this.next = 0; this.small = small;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uLit: sky.uLit, uFog: sky.uFog, uFogCol: sky.uFogCol, uSunDir: sky.uSunDir, uSky: sky.uSky, uHorizon: sky.uHorizon, uGlow: sky.uGlow, uFogK: sky.uFogK, uSkySea: sky.uSkySea }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 at, tone; varying vec2 vC; varying vec4 vT; varying vec3 vP; void main() { vC = position.xy; vT = tone; vP = at.xyz; vec4 e = viewMatrix * vec4(at.xyz, 1.0); float a = at.x * 0.13 + at.w; e.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * at.w; vT.a *= smoothstep(0.5, 6.0, -e.z); gl_Position = tone.a > 0.0 ? projectionMatrix * e : vec4(2.0, 2.0, 2.0, 1.0); }',
      fragmentShader: /* glsl */ `${AIR} uniform vec3 uLit, uSkySea; uniform vec2 uFog; varying vec2 vC; varying vec4 vT; varying vec3 vP;
        void main() { float r = length(vC), lump = 0.5 + 0.25 * sin(vC.x * 5.0 + vP.x) * sin(vC.y * 6.0 + vP.y * 0.7) + 0.25 * sin(vC.x * 9.0 - vC.y * 7.0 + vP.z), a = smoothstep(1.0, 0.25, r + lump * 0.28) * vT.a; if (a < 0.004) discard;
          vec3 v = cameraPosition - vP; vec3 c = vT.rgb * uLit * (0.8 + 0.3 * lump); c = mix(c, air(normalize(vec3(-v.x, 0.0, -v.z)), uSkySea), smoothstep(uFog.x, uFog.y, length(v)) * 0.9); gl_FragColor = vec4(c, a);${END} }` }));
    m.frustumCulled = false; m.renderOrder = 5; m.raycast = () => {}; m.name = 'smoke'; scene.add(m); this.mesh = m;
  }
  /** x, y, z in the world; size from and to, metres; tone: colour and how solid. */
  puff(x, y, z, vx, vy, vz, s0, s1, life, tone, drag = 0.3) { const q = this.list[this.next]; this.next = (this.next + 1) % this.n; Object.assign(q, { x, y, z, vx, vy, vz, s0, s1, life, tone, drag, age: 0 }); }
  update(dt, wind, ox, oz) {
    let live = 0; this.list.forEach((q, i) => {
      q.age += dt; const t = q.age / q.life; if (t >= 1) { this.tone.array[i * 4 + 3] = 0; return; } live++;
      const k = Math.min(1, q.drag * dt); q.vx += (wind[0] - q.vx) * k; q.vz += (wind[2] - q.vz) * k; q.vy *= 1 - k * 0.6; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      this.at.array.set([q.x - ox, q.y, q.z - oz, lerp(q.s0, q.s1, Math.sqrt(t))], i * 4); this.tone.array.set([q.tone[0], q.tone[1], q.tone[2], q.tone[3] * Math.min(1, t * 8) * (1 - t)], i * 4);
    });
    this.mesh.visible = live > 0; if (live || this.was) this.at.needsUpdate = this.tone.needsUpdate = true; this.was = live;
  }
  clear() { for (const q of this.list) q.age = 99; }
}

export const skin = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, ...o });
/** Scales or warts: the sea's own net pattern laid over a skin from three sides. size: metres a tile; deep: how far it stands out, metres. */
function rough(mat, tex, size, deep) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNet = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO, vON; uniform sampler2D uNet; float net(vec3 p) { vec3 w = pow(abs(normalize(vON)), vec3(3.0)); w /= w.x + w.y + w.z; return texture2D(uNet, p.zy).z * w.x + texture2D(uNet, p.xz).z * w.y + texture2D(uNet, p.xy).z * w.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat nA = 1.0 - net(vO / ${size.toFixed(2)}), nB = 1.0 - net(vO.yzx / ${(size * 3.7).toFixed(2)}); diffuseColor.rgb *= 0.5 + 0.55 * nA + 0.35 * nB;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ float hh = (nA + 1.6 * nB) * ${deep.toFixed(3)}; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float k = dot(sx, a); normal = normalize(abs(k) * normal - sign(k) * (dFdx(hh) * a + dFdy(hh) * b)); }`);
  }; return mat;
}
/** A Shape as a mesh in three's own materials, which take the sun and the fog. */
export function solid(shape, mat) { const g = shape.make(); g.setAttribute('color', g.attributes.tint); g.deleteAttribute('tint'); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.raycast = () => {}; return m; }
/** Rings along a line in the plane of x = x0: rows [y, z, half width, half depth]. */
function along(s, rows, colour, around = 22, x0 = 0) {
  return s.loft(rows.map(([y, z, w, d], i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; return Array.from({ length: around }, (_, k) => { const q = (k / around) * TAU, o = Math.cos(q) * d; return [x0 + Math.sin(q) * w, y + ny * o, z + nz * o]; }); }), colour);
}
/** More rows between the given ones, rounded. */
function smooth(rows, per = 5) { const out = []; for (let i = 0; i < rows.length - 1; i++) { const p = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]]; for (let k = 0; k < per; k++) { const t = k / per; out.push(p[1].map((_, c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t))); } } out.push(rows.at(-1)); return out; }

const BUILD = {
  spout(V) {
    const n = 46, m = 28, pos = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i < m; i++) pos.push((i / m) * TAU, j / n, 0); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + ((i + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const S = V.app.sea.u;
    const u = (V.funnel = { uLit: S.uLit, uFog: S.uFog, uFogCol: S.uFogCol, uSunDir: S.uSunDir, uSky: S.uSky, uHorizon: S.uHorizon, uGlow: S.uGlow, uFogK: S.uFogK, uSkySea: S.uSkySea, uRipple: S.uRipple, uT: { value: 0 }, uOn: { value: 0 }, uR: { value: 5 } });
    const at = (wide) => new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...u, uWide: { value: wide } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'uniform float uT, uOn, uR, uWide; varying vec3 vP, vN; varying vec2 vQ; void main() { float h = position.y, y = h * 330.0, r = uR * (0.55 + 0.5 * exp(-h * 22.0) + 1.1 * h + 7.5 * pow(h, 3.2)) * uWide * (0.35 + 0.65 * uOn) * (1.0 + 0.06 * sin(position.x * 3.0 + uT * 4.0 + h * 30.0)); vec2 c = vec2(sin(h * 5.0 + uT * 0.35) * 16.0 + sin(h * 13.0 - uT * 0.6) * 3.5, cos(h * 4.0 + uT * 0.28) * 14.0 - 14.0 + 22.0 * h) * smoothstep(0.0, 0.35, h); vec3 p = vec3(c.x + sin(position.x) * r, y, c.y + cos(position.x) * r); vN = vec3(sin(position.x), 0.0, cos(position.x)); vQ = vec2(position.x / 6.28318, h); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `${AIR} uniform vec3 uLit, uSkySea; uniform vec2 uFog; uniform sampler2D uRipple; uniform float uT, uOn, uWide; varying vec3 vP, vN; varying vec2 vQ;
        void main() { vec3 v = cameraPosition - vP; float far = length(v), rim = abs(dot(normalize(vec3(v.x, 0.0, v.z)), vN)), streak = texture2D(uRipple, vec2(vQ.x * 2.0 + vQ.y * 3.0 - uT * 0.35, vQ.y * 2.0 - uT * 0.22)).z * 0.6 + texture2D(uRipple, vec2(vQ.x * 4.0 + vQ.y * 5.0 - uT * 0.6, vQ.y * 5.0)).x * 0.4;
          float reach = smoothstep(uOn * 1.15, uOn * 1.15 - 0.25, 1.0 - vQ.y), a = uOn * reach * (uWide > 1.5 ? 0.22 : 0.95) * mix(0.35, 1.0, smoothstep(0.0, 0.75, rim)) * (0.55 + 0.6 * streak) * smoothstep(1.0, 0.72, vQ.y); if (a < 0.004) discard;
          vec3 c = uLit * mix(vec3(0.11, 0.13, 0.155), vec3(0.46, 0.51, 0.55), streak * 0.7 + 0.4 * smoothstep(0.12, 0.0, vQ.y) + 0.25 * (1.0 - rim)); c = mix(c, air(normalize(vec3(-v.x, 0.0, -v.z)), uSkySea), smoothstep(uFog.x, uFog.y, far) * 0.8); gl_FragColor = vec4(c, clamp(a, 0.0, 0.95));${END} }` }));
    const o = new THREE.Group(); for (const w of [1, 2.2]) { const k = at(w); k.frustumCulled = false; k.renderOrder = 5; k.raycast = () => {}; o.add(k); } return o;
  },
  rapids() {
    const s = new Shape(), n = 22, rows = []; for (let j = 0; j <= 16; j++) { const r = (j / 16) * 2.3; rows.push(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, b = r * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7 + j)); return [Math.sin(a) * b, -r * r + 0.12 * Math.sin(a * 5 + j * 1.7) * r + 0.08 * Math.sin(j * 2.3 + a * 2), Math.cos(a) * b]; })); }
    s.loft(rows, (q) => { const k = 0.5 + 0.5 * Math.sin(q[0] * 9 + q[2] * 7 + q[1] * 5); return mix3([0.1, 0.095, 0.085], [0.24, 0.22, 0.19], k * (q[1] > -0.5 ? 1 : 0.4)); }); const one = solid(s, skin({ roughness: 0.45, flatShading: true })), g = new THREE.Group();
    for (let i = 0; i < ROCKS; i++) { const m = one.clone(); m.rotation.y = i * 2.1; m.castShadow = false; g.add(m); } return g;
  },
  volcano() {
    const s = new Shape(), n = 72, rows = [], R = 150; for (let j = 0; j <= 34; j++) { const d = 0.09 + 1.25 * (j / 34) ** 1.2; rows.push(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, gully = 1 + (0.035 * Math.sin(a * 9 + 1) + 0.03 * Math.sin(a * 17 + d * 4) + 0.02 * Math.sin(a * 31)) * ease(d * 4) * ease((1.1 - d) * 5); return [Math.sin(a) * d * R, gully * 150 * Math.pow(Math.max(0, 1 - d), 1.35) - 60 * Math.max(0, d - 1) - 4 * d, Math.cos(a) * d * R]; })); }
    rows.unshift(rows[0].map(([x, y, z], i) => [x * 0.5, y - 13 + Math.sin(i), z * 0.5])); s.loft(rows, (q) => { const k = 0.5 + 0.5 * Math.sin(q[0] * 0.21 + q[1] * 0.4) * Math.sin(q[2] * 0.17 + q[1] * 0.3); return mix3([0.045, 0.04, 0.04], [0.15, 0.12, 0.105], k * 0.8); }); const g = new THREE.Group(), cone = solid(s, skin({ roughness: 1, flatShading: true })); g.add(cone);
    // lava: the crater's floor and streams down the flanks
    const pos = [], col = [], idx = []; const hot = (t) => [4.5 - 2.4 * t, 1.3 - 1.05 * t, 0.2 - 0.18 * t];
    for (let k = 0; k < 6; k++) { let a = (k / 6) * TAU + 0.4 * Math.sin(k * 7), at = pos.length / 3; const len = 0.45 + 0.42 * Math.abs(Math.sin(k * 3.3)), m = 26; for (let j = 0; j <= m; j++) { const d = 0.075 + len * (j / m), w = (0.016 + 0.018 * (j / m)) * (1 - 0.7 * (j / m) ** 4) / d; a += 0.035 * Math.sin(j * 0.9 + k * 2); for (const e of [-1, 1]) { const b = a + e * w; pos.push(Math.sin(b) * d * R, 152 * Math.pow(Math.max(0, 1 - d), 1.35) - 4 * d + 4.2, Math.cos(b) * d * R); col.push(...hot(j / m)); } if (j) { const q = at + j * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } } }
    const L = new THREE.BufferGeometry(); L.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); L.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); L.setIndex(idx); const lava = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); g.add(new THREE.Mesh(L, lava));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(15, 24).rotateX(-Math.PI / 2).translate(0, 122, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.6, 0.3) })); g.add(pool); for (const m of g.children) { m.frustumCulled = false; m.raycast = () => {}; } return g;
  },
  bombs() { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.75, 0.18) }), 16); m.frustumCulled = false; m.raycast = () => {}; return m; },
  kraken(V) {
    const A = 8, J = 34, K = 10, n = A * (J + 1) * K, g = new THREE.BufferGeometry(), idx = [], col = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    for (let a = 0; a < A; a++) for (let j = 0; j <= J; j++) for (let k = 0; k < K; k++) { const i = (a * (J + 1) + j) * K + k, under = Math.cos((k / K) * TAU) < -0.55, sucker = under && j % 2; col.set(sucker ? [0.78, 0.62, 0.5] : under ? [0.5, 0.26, 0.2] : mix3([0.3, 0.075, 0.06], [0.17, 0.05, 0.06], 0.5 + 0.5 * Math.sin(j * 1.9 + k * 2.3 + a)), i * 3); if (j < J) { const b = i - k + ((k + 1) % K); idx.push(i, b, i + K, b, b + K, i + K); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); const arms = new THREE.Mesh(g, rough(skin({ roughness: 0.34 }), V.app.sea.u.uRipple.value, 2.2, 0.05)); arms.frustumCulled = false; arms.raycast = () => {}; arms.matrixAutoUpdate = false; arms.castShadow = true;
    const s = new Shape(); s.body(15, [[0, 0.1, 0.1, 0], [1, 1.9, 1.6, 0.2], [3, 2.9, 2.5, 0.5], [6, 3.3, 2.9, 0.7], [9, 3.1, 2.6, 0.4], [12, 2.1, 1.7, -0.3], [15, 0.2, 0.2, -1]], (q) => mix3([0.2, 0.055, 0.06], [0.36, 0.1, 0.075], 0.5 + 0.5 * Math.sin(q[0] * 3 + q[2] * 2.2) * Math.sin(q[2] * 1.7 - q[1] * 3)), 28, 40);
    for (const sd of [-1, 1]) { const ring = (r, o) => Array.from({ length: 16 }, (_, i) => [sd * (2.45 + o), 1.55 + Math.cos((i / 16) * TAU) * r, -4.6 - sd * Math.sin((i / 16) * TAU) * r]); s.loft([ring(1.3, -0.5), ring(1.2, 0.35), ring(0.8, 0.72), ring(0.01, 0.82)], (q, j) => (j < 0.4 ? [0.95, 0.68, 0.12] : [0.01, 0.01, 0.01])); }
    const head = solid(s, rough(skin({ roughness: 0.3 }), V.app.sea.u.uRipple.value, 5, 0.12)); V.arms = arms; V.head = head; const o = new THREE.Group(); o.add(arms, head); return o;
  },
  lizard(V) {
    const dark = [0.055, 0.065, 0.06], mid = [0.13, 0.145, 0.12], pale = [0.24, 0.23, 0.18], hide = (belly) => (q) => { const k = 0.5 + 0.5 * Math.sin(q[0] * 1.9 + q[1] * 1.3) * Math.sin(q[2] * 2.1 + q[1] * 1.7); return mix3(mix3(dark, mid, k), pale, belly(q)); }, mat = rough(skin({ roughness: 0.75 }), V.app.sea.u.uRipple.value, 13, 0.55), bone = skin({ roughness: 0.6, flatShading: true });
    const g = new THREE.Group(), T = smooth([[-26, 5, 12, 11], [-8, 5, 13.5, 13], [4, 3.5, 12, 11.5], [13, 1, 9.6, 9], [21, -1.5, 10.4, 8.8], [28, -3.2, 10.2, 7.8], [33.5, -5, 7, 5.8], [38, -7, 4.6, 4.6], [43, -9.5, 3.7, 4], [48, -13, 3.5, 3.7]]), b = new Shape(); along(b, T, hide((q) => ease((-q[2] - 2 + q[1] * -0.12) / 6) * 0.8), 34); g.add(solid(b, mat));
    const plate = (s, y, z, h, lean, w = 0.5) => { const r = (k, o) => [[0, -0.5], [1, -0.28], [0.45, 0], [1, 0.28], [0, 0.5], [-1, 0.28], [-0.45, 0], [-1, -0.28]].map(([x, u]) => [o + x * w * (1 - k), y + h * k + u * h * 0.9 * (1 - k * 0.95) * Math.cos(lean), z + h * k * Math.sin(lean) * 0.9 - u * h * 0.9 * (1 - k * 0.95) * Math.sin(lean)]); s.loft([r(0, 0), r(0.35, 0), r(0.7, 0), r(1, 0)], (q, j) => mix3(dark, [0.55, 0.53, 0.45], j * 1.1)); };
    const p = new Shape(); [[43, -4.5, 2.6], [37, 0.6, 4.4], [31, 4.4, 6.6], [24, 7.6, 8.4], [16.5, 10.4, 9.2], [8.5, 14, 8.2], [1, 17, 6.6]].forEach(([y, z, h], i) => { plate(p, y, z - 1.5, h, 0.95); for (const sd of [-1, 1]) { const m = new Shape(); plate(m, y - 1.5, z - 2.2, h * 0.45, 0.95, 0.35); for (let k = 0; k < m.p.length; k += 3) m.p[k] += sd * (1.9 + (i % 3) * 0.3); const at = p.p.length / 3; p.p.push(...m.p); p.c.push(...m.c); p.i.push(...m.i.map((x) => x + at)); } }); g.add(solid(p, bone));
    // arms: upper arm down, forearm forward, three claws
    for (const sd of [-1, 1]) { const a = new Shape(), path = smooth([[sd * 7, 31, -2, 4], [sd * 11, 26, -4, 3.5], [sd * 12.5, 19, -7, 2.7], [sd * 11, 16.5, -13, 2.3], [sd * 9.5, 17, -17, 2.2], [sd * 9, 16.5, -19.5, 1.2]], 4); a.loft(path.map(([x, y, z, r], i) => { const c = path[Math.max(0, i - 1)], d = path[Math.min(path.length - 1, i + 1)], t = new THREE.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2]).normalize(), u = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize(), w = t.clone().cross(u); return Array.from({ length: 12 }, (_, k) => { const q = (k / 12) * TAU, e = Math.cos(q) * r, f = Math.sin(q) * r; return [x + u.x * e + w.x * f, y + u.y * e + w.y * f, z + u.z * e + w.z * f]; }); }), hide(() => 0.1)); for (const o of [-1.3, 0, 1.3]) { const cl = (r, y, z) => Array.from({ length: 6 }, (_, k) => [sd * 9.1 + o + Math.sin((k / 6) * TAU) * r, y + Math.cos((k / 6) * TAU) * r, z]); a.loft([cl(0.8, 16.6, -19), cl(0.6, 16.2, -21.5), cl(0.05, 14.2, -23.6)], (q, j) => mix3(mid, [0.6, 0.57, 0.48], j * 1.4)); } g.add(solid(a, mat)); }
    // the head, which turns to look at you, and its jaw
    const H = new THREE.Group(); H.position.set(0, 47.5, -12.5); const h = new Shape(); along(h, smooth([[0, 2.5, 3.3, 3.3], [1.6, -1.5, 3.9, 3.5], [2.2, -5, 3.9, 2.9], [1.7, -8.5, 3.1, 2.1], [1.2, -11.5, 2.5, 1.6], [0.9, -13, 1.6, 1]]), hide(() => 0), 22); for (const sd of [-1, 1]) { const e = (r, o) => Array.from({ length: 10 }, (_, i) => [sd * (2.9 + o), 3.6 + Math.cos((i / 10) * TAU) * r * 0.7, -6 - sd * Math.sin((i / 10) * TAU) * r]); h.loft([e(0.95, -0.3), e(0.75, 0.35), e(0.05, 0.5)], (q, j) => (j < 0.6 ? [1.3, 0.8, 0.14] : [0.02, 0.02, 0.02])); h.fin([[sd * 2.2, 4.3, -8, 4.5, 0.6], [sd * 2.8, 5.3, -5.5, 3, 0.3]], [1, 0], () => dark); }
    const teeth = (s, y0, dir, y) => { for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) { const z = -5 - i * 0.92, w = lerp(3.1, 1.7, i / 8), t = (r, v) => Array.from({ length: 5 }, (_, k) => [sd * w + Math.sin((k / 5) * TAU) * r, y0 + v * dir + y * i, z + Math.cos((k / 5) * TAU) * r]); s.loft([t(0.36, 0), t(0.22, 0.6), t(0.02, 1.25)], () => [0.75, 0.72, 0.6]); } }; teeth(h, 0.15, -1, -0.02); H.add(solid(h, mat));
    const jaw = new THREE.Group(); jaw.position.set(0, -0.7, -2); const j = new Shape(); along(j, smooth([[-0.6, 1.5, 2.9, 1.5], [-0.9, -2, 3, 1.3], [-0.7, -6, 2.5, 0.95], [-0.4, -9.5, 1.8, 0.7], [-0.2, -10.6, 1, 0.4]]), (q) => (q[1] > 0.1 ? [0.3, 0.08, 0.07] : mix3(mid, pale, 0.5)), 18); const jt = new Shape(); teeth(jt, 0.1, 1, 0.02); for (let k = 2; k < jt.p.length; k += 3) jt.p[k] += 2.6; jaw.add(solid(j, mat), solid(jt, bone)); H.add(jaw); g.add(H);
    // the tail, in links that bend
    let at = g, links = []; const N = 11, r = (i) => 8.2 * Math.pow(1 - i / N, 1.15) + 0.25; for (let i = 0; i < N; i++) { const L = new THREE.Group(); L.position.set(0, i ? 0 : -5, i ? 5.4 : 11); at.add(L); const s = new Shape(); along(s, [[0, -1.2, r(i) * 1.02, r(i)], [0, 2.4, r(i + 0.4), r(i + 0.4)], [0, 5.6, r(i + 1), r(i + 1)]], hide((q) => (q[1] < -r(i) * 0.45 ? 0.6 : 0)), 18); L.add(solid(s, mat)); if (i < N - 2) { const q = new Shape(); plate(q, r(i) * 0.85, 1.5, 4.6 * (1 - i / N) + 0.8, 0.5); L.add(solid(q, bone)); } links.push(L); at = L; }
    V.lizard = { H, jaw, links }; return g;
  },
};

export class HazardView {
  constructor(app, small) { this.app = app; this.small = small; this.group = new THREE.Group(); this.group.name = 'hazards'; app.scene.add(this.group); this.made = {}; this.time = 0; this.owed = 0; this._w = { h: 0, hd: 0, u: 0, w: 0 }; }
  _get(k) { const m = (this.made[k] ||= (BUILD[k] || PIRATES[k] || MILD_BUILD[k])(this)); if (!m.parent) this.group.add(m); return m; }
  water(x, z) { return this.app.wx.water(x, z, this._w).h; }

  /** Set out: turn to look at it, unless you are wearing the headset. */
  look() {
    const { app } = this, H = app.hazards.now, P = app.player; if (!H || !P || P.inXR) return; const dx = H.x - app.boat.p[0], dz = H.z - app.boat.p[2]; let x = dx, z = dz; if (H.kind === 'wave') { x = -H.dir[0]; z = -H.dir[1]; } if (Math.hypot(x, z) < 0.5) return;
    const a = Math.atan2(-x, -z) + app.boat.heading * DEG; if (P.mode === 'chase') { P.orbit.az = a + 0.22; P.orbit.el = H.kind === 'wave' ? -0.02 : clamp(P.orbit.el, 0.08, 0.3); } else { P.yaw = a; P.pitch = H.kind === 'spout' || H.kind === 'lizard' ? 0.1 : 0; }
  }

  update(dt, ox, oz, stamps) {
    const { app } = this, H = app.hazards, N = H.now, b = app.boat, wx = app.wx; this.time += dt; this._events(H, b, ox, oz); if (!app.office?.me) trailWeed(this, b, ox, oz); if (!N && !this.busy) return;
    const u = app.sea.u, on = N ? ease(N.on) : 0, shown = N?.kind; for (const k in this.made) this.made[k].visible = k === shown || k === 'caught' || (k === 'bombs' && shown === 'volcano');
    u.uOddT.value = this.time % 1000; u.uOdd.value = { wave: 2, whirlpool: 3, rapids: 4 }[N?.kind] || (H.quiet ? 0 : 1);
    H.rings.forEach((q, i) => { u.uRing.value[i].set(q.x - ox, q.z - oz, q.r, q.w); u.uRingIs.value[i].set(q.h, q.c); });
    const wind = (this.wind = wx.wind(b.p[0], b.p[2], 12, this.wind || [0, 0, 0])); if (N && !this.smoke) this.smoke = new Smoke(this.group, app.sky.u, this.small);
    if (N) this[`_${N.kind}`]?.(N, on, dt, ox, oz, stamps, b); this.smoke?.update(dt, wind, ox, oz); this.busy = !!N || !H.quiet || this.smoke?.mesh.visible; app.sound.deep = this._din(N, on, b);
  }
  /** How loud it is, 0 to 1, by what it is and how far. */
  _din(N, on, b) { if (!N) return 0; const far = Math.hypot(N.x - b.p[0], N.z - b.p[2]), by = (r) => on * r / (r + far); return { spout: 1.1 * by(60), wave: on * clamp(1 - Math.abs(N.dir ? N.dir[0] * (b.p[0] - N.x) + N.dir[1] * (b.p[2] - N.z) - N.s : 0) / 420, 0, 1) ** 2, whirlpool: 0.8 * by(40), rapids: 0.75 * by(130), volcano: 0.5 * by(300) + 0.5 * (N.blast || 0), lizard: 0.35 * by(60), kraken: 0.25 * on, skiffs: 0.5 * by(18), wakeboats: 0.45 * by(16), ice: 0.12 * on }[N.kind] || 0; }

  _spray(x, z, y, n, R, up, size, ox, oz, out = 1) { const P = this.app.spray; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = R * Math.sqrt(Math.random()); P._one(x - ox + Math.cos(a) * r, y + 0.2, z - oz + Math.sin(a) * r, Math.cos(a) * out * up * 0.5 * Math.random(), up * (0.3 + 0.7 * Math.random()), Math.sin(a) * out * up * 0.5 * Math.random(), size * (0.4 + Math.random()), 1.2 + 1.6 * Math.random(), Math.random() < 0.4, y - 1); } }

  _spout(N, on, dt, ox, oz, stamps) {
    const m = this._get('spout'), y = this.water(N.x, N.z); m.position.set(N.x - ox, y, N.z - oz); const u = this.funnel; u.uT.value = this.time; u.uOn.value = on; u.uR.value = N.r * 0.45; this.owed += dt * on * (this.small ? 130 : 420);
    const P = this.app.spray; while (this.owed > 1) { this.owed--; const a = Math.random() * TAU, r = N.r * (0.4 + 0.75 * Math.random()), v = 12 + 10 * Math.random(); P._one(N.x - ox + Math.cos(a) * r, y, N.z - oz + Math.sin(a) * r, -Math.sin(a) * v, 4 + 9 * Math.random(), Math.cos(a) * v, 0.8 + 1.8 * Math.random(), 0.8 + 1.2 * Math.random(), Math.random() < 0.6, y - 1); }
    if (Math.random() < dt * 14 * on) { const a = Math.random() * TAU, r = N.r * 0.9; this.smoke.puff(N.x + Math.cos(a) * r, y + 1.5, N.z + Math.sin(a) * r, -Math.sin(a) * 9, 3.5, Math.cos(a) * 9, 3, 10, 2.2, [0.85, 0.9, 0.92, 0.35], 0.2); } if (Math.random() < dt * 5 * on) { const a = Math.random() * TAU, r = 45 * Math.sqrt(Math.random()); this.smoke.puff(N.x + Math.cos(a) * r, 305 + rnd(16), N.z + Math.sin(a) * r, -Math.sin(a) * 5, 0, Math.cos(a) * 5, 30, 62, 9, [0.3, 0.32, 0.35, 0.5], 0.02); }
    for (let i = 0; i < 5; i++) { const a = Math.random() * TAU; stamps.push([N.x + Math.cos(a) * N.r * 0.7 - this.app.wx.carried[0], N.z + Math.sin(a) * N.r * 0.7 - this.app.wx.carried[1], 7, 0.16 * on]); }
  }
  _wave(N, on, dt, ox, oz, stamps, b) {
    const u = this.app.sea.u, d = N.dir[0] * (b.p[0] - N.x) + N.dir[1] * (b.p[2] - N.z) - N.s; u.uBore.value.set(N.dir[0], N.dir[1], -d, N.w); u.uRunIs.value.set(N.front, 0, N.h, N.broke * on); if (Math.abs(d) > 500) return; if (N.broke > 0.05) this._breaker(N, d, on * N.broke, dt, b);
    this.owed += dt * on * (this.small ? 10 : 26); while (this.owed > 1) { this.owed--; const e = rnd(240), x = b.p[0] - N.dir[0] * (d - 4) - N.dir[1] * e, z = b.p[2] - N.dir[1] * (d - 4) + N.dir[0] * e; this.smoke.puff(x, N.h * 0.95 + 0.5, z, N.dir[0] * N.c * 0.8, 1.5 + Math.random() * 2, N.dir[1] * N.c * 0.8, 2, 7, 1.8, [0.95, 0.97, 1, 0.32], 0.5); }
    const near = Math.abs(d) < 70 ? Math.round(dt * on * (this.small ? 60 : 240)) : 0, P = this.app.spray; for (let i = 0; i < near; i++) { const e = rnd(60), x = -N.dir[0] * (d - 3) - N.dir[1] * e, z = -N.dir[1] * (d - 3) + N.dir[0] * e; P._one(x, N.h * 0.97, z, N.dir[0] * (N.c + 2) + rnd(2), 1 + 3 * Math.random(), N.dir[1] * (N.c + 2) + rnd(2), 0.8 + Math.random(), 1.2 + Math.random(), Math.random() < 0.5, N.h * 0.2); }
  }
  /** White water tumbling down the front of it, and the spindrift it throws ahead. */
  _breaker(N, d, on, dt, b) {
    const wall = N.w * N.front; this.owe2 = (this.owe2 || 0) + dt * on * (this.small ? 34 : 95); while (this.owe2 > 1) { this.owe2--; const e = rnd(Math.random() < 0.6 ? 70 : 200), f = Math.random() ** 1.6 * 0.95 * wall, k = 1 / Math.cosh(f / wall), x = b.p[0] - N.dir[0] * (d - f) - N.dir[1] * e, z = b.p[2] - N.dir[1] * (d - f) + N.dir[0] * e; this.smoke.puff(x, N.h * k * k + 0.6, z, N.dir[0] * N.c * 1.05, 2.5 - 3 * Math.random(), N.dir[1] * N.c * 1.05, 1.4, 4.5, 1.3, [0.97, 0.985, 1, 0.7], 0.25); }
    const P = this.app.spray, n = Math.abs(d) < 120 ? Math.round(dt * on * (this.small ? 120 : 700)) : 0; for (let i = 0; i < n; i++) { const e = rnd(70), f = Math.random() * wall * 0.5, k = 1 / Math.cosh(f / wall), x = -N.dir[0] * (d - f) - N.dir[1] * e, z = -N.dir[1] * (d - f) + N.dir[0] * e; P._one(x, N.h * k * k + 0.4, z, N.dir[0] * (N.c * 1.15) + rnd(3), 2 + 5 * Math.random(), N.dir[1] * (N.c * 1.15) + rnd(3), 0.8 + 1.6 * Math.random(), 1.2 + Math.random(), Math.random() < 0.4, 0); }
  }
  _whirlpool(N, on, dt, ox, oz) { this.app.sea.u.uWhirl.value.set(N.x - ox, N.z - oz, N.r, N.deep * on); if (Math.random() < dt * 8 * on) { const a = Math.random() * TAU; this.smoke.puff(N.x + Math.cos(a) * 3, -N.deep * on + 1, N.z + Math.sin(a) * 3, 0, 1.2, 0, 1.5, 6, 3, [0.9, 0.95, 0.97, 0.16]); } }
  _rapids(N, on, dt, ox, oz, stamps) {
    const u = this.app.sea.u, m = this._get('rapids'); u.uRun.value.set(N.x - ox, N.z - oz, N.dir[0], N.dir[1]); u.uRunIs.value.set(N.long, N.wide, N.h * on, N.f);
    N.rocks.forEach((r, i) => { const o = m.children[i], k = r.top + 0.64, up = (r.top + 3) * Math.min(1, N.on * 1.5) - 3; o.position.set(r.x - ox, up, r.z - oz); o.scale.set(r.r, k, r.r); if (on > 0.5) { const C = this.app.wx.carried; for (const e of [-1, 0, 1]) stamps.push([r.x - N.dir[0] * (r.r * (e ? 0.2 : 0.9)) - N.dir[1] * e * r.r - C[0], r.z - N.dir[1] * (r.r * (e ? 0.2 : 0.9)) + N.dir[0] * e * r.r - C[1], r.r * 1.1, 0.004 * dt * 60]); if (Math.random() < dt * 16) this._spray(r.x - N.dir[0] * r.r, r.z - N.dir[1] * r.r, 0.2, this.small ? 5 : 12, 1.3, 3.6, 0.6, ox, oz); } });
  }
  _volcano(N, on, dt, ox, oz) {
    const m = this._get('volcano'); m.position.set(N.x - ox, -(1 - N.up) * 15, N.z - oz); m.scale.y = Math.max(0.02, N.up); const S = this.smoke, top = N.high * N.up * 0.85, k = this.small ? 0.5 : 1;
    if (N.up < 0.95 || N.t < 40) { if (Math.random() < dt * 26 * k * on) { const a = Math.random() * TAU, r = 60 + 80 * Math.random(); S.puff(N.x + Math.cos(a) * r, 2, N.z + Math.sin(a) * r, rnd(3), 7 + 6 * Math.random(), rnd(3), 8, 34, 7, [0.95, 0.97, 1, 0.4], 0.15); } }      // steam, where hot rock meets the sea
    if (Math.random() < dt * (9 + 26 * N.blast) * k * on) { const v = 22 + 40 * N.blast; S.puff(N.x + rnd(9), top, N.z + rnd(9), rnd(5 + 8 * N.blast), v * (0.7 + 0.5 * Math.random()), rnd(5 + 8 * N.blast), 14, 75 + 50 * Math.random(), 15, N.blast > 0.6 && Math.random() < 0.3 ? [0.75, 0.3, 0.12, 0.8] : [0.17, 0.155, 0.15, 0.85], 0.12); }
    const B = this._get('bombs'); B.count = N.bombs.length; N.bombs.slice(0, 16).forEach((q, i) => { B.setMatrixAt(i, _m.makeScale(q.size, q.size, q.size).setPosition(q.x - ox, q.y, q.z - oz)); if (Math.random() < dt * 30 * k) S.puff(q.x, q.y, q.z, 0, 0, 0, q.size * 1.2, q.size * 4, 2.2, [0.28, 0.25, 0.24, 0.6], 0.5); }); B.instanceMatrix.needsUpdate = true;
  }
  _kraken(N, on, dt, ox, oz, stamps, b) {
    this._get('kraken'); const g = this.arms.geometry, P = g.attributes.position, Q = g.attributes.normal, S = b.spec, half = S.mono ? b.hull.half : S.hull.c + b.hull.bMax, deck = S.hull.deck, L = S.lwl, big = clamp(L / 13, 0.42, 1.15), up = N.arms, t = N.t + N.seed, J = 34, K = 10; this.arms.matrix.copy(this.app.model.group.matrixWorld);
    const c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
    for (let a = 0; a < 8; a++) { // four over the rails and four waving about outside them
      const sd = a % 2 ? -1 : 1, hold = a < 4, s = hold ? L * (a < 2 ? 0.25 : 0.7) : L * (a < 6 ? -0.02 : 0.98) + (sd > 0 ? 0.6 : -0.6), w = (k, f) => Math.sin(t * f + a * 1.9 + k), pull = hold ? N.pull[sd > 0 ? 0 : 1] : 0, low = -7 * big - (1 - up) * 9 * big;
      const free = (x, y, s0, w, big) => { const o = [[x, y, s0]], n = 13, ds = (17.5 * big) / n; for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, lean = 0.18 + 0.3 * w(0, 0.7) * f + (3.9 + 0.9 * w(1, 0.5)) * f ** 3.2, yaw = 0.5 * f * w(2 - 2.5 * f, 0.9); x += Math.sin(lean) * ds; y += Math.cos(lean) * ds * Math.cos(yaw); s0 += Math.sin(yaw) * ds; o.push([x, y, s0]); } return o; };
      const pts = hold ? [[half + 3.4 * big, low, s + 1], [half + 2.3 * big, 0.2 * deck + (low + 7 * big), s + 0.5], [half + (1.3 + 0.25 * w(0, 1.1)) * big, deck + (2.2 - 1.1 * pull) * big - (1 - up) * 9 * big, s], [half * 0.9, deck + (1.5 - 0.9 * pull) * big - (1 - up) * 9 * big, s - 0.5 * big], [half - 0.55 * big, deck + 0.32 * big - (1 - up) * 9 * big, s - 1.3 * big], [half - 0.45 * big, deck + (0.3 + 0.12 * w(1, 2.2)) * big - (1 - up) * 9 * big, s - 2.9 * big], [half - (0.8 + 0.3 * w(2, 1.7)) * big, deck + 0.3 * big - (1 - up) * 9 * big, s - 4 * big]]
        : free(half + 2.6 * big, low, s, w, big);
      const at = (u, o) => { const q = clamp(u, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(q)), f = q - i, p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], k = [0, 1, 2].map((m) => 0.5 * (2 * p[1][m] + (p[2][m] - p[0][m]) * f + (2 * p[0][m] - 5 * p[1][m] + 4 * p[2][m] - p[3][m]) * f * f + (3 * p[1][m] - p[0][m] - 3 * p[2][m] + p[3][m]) * f * f * f)); return o.set(sd * k[0], k[1], -k[2]); };
      for (let j = 0; j <= J; j++) { const u = j / J, r = (0.62 * (1 - u) ** 0.8 + 0.05) * big; at(u, c); at(u + 0.02, d); at(u - 0.02, n); d.sub(n).normalize(); n.set(0, 0, 1).addScaledVector(d, -d.z).normalize(); e.copy(d).cross(n); if (e.x * sd < 0) e.negate(); for (let k = 0; k < K; k++) { const q = (k / K) * TAU, x = Math.cos(q), y = Math.sin(q), i = (a * (J + 1) + j) * K + k, nx = e.x * x + n.x * y, ny = e.y * x + n.y * y, nz = e.z * x + n.z * y; P.setXYZ(i, c.x + nx * r, c.y + ny * r, c.z + nz * r); Q.setXYZ(i, nx, ny, nz); } }
    }
    P.needsUpdate = Q.needsUpdate = true; const sd = 1, f = b.toWorld(sd * (half + 12 * big + 3), 0, b.lcg - L * 0.45), x = b.p[0] + f[0], z = b.p[2] + f[2], y = this.water(x, z), h = this.head; h.position.set(x - ox, y - 0.9 + 0.35 * Math.sin(t * 0.8) - (1 - up) * 7, z - oz); h.scale.setScalar(0.45 + 0.55 * big); h.rotation.set(-0.18, -b.heading * DEG + 1.15, 0.08 * Math.sin(t * 0.6), 'YXZ');
    const C = this.app.wx.carried; if (Math.random() < dt * 10 * on) { const a = Math.floor(Math.random() * 8), q = b.toWorld((a % 2 ? -1 : 1) * (half + 3 * big), 0, b.lcg - L * [0.25, 0.7, 0, 1][a >> 1]), X = b.p[0] + q[0], Z = b.p[2] + q[2]; this._spray(X, Z, this.water(X, Z), this.small ? 8 : 22, 0.8 * big, 4 * big, 0.6, ox, oz); stamps.push([X + rnd(1.5) * big - C[0], Z + rnd(1.5) * big - C[1], 3 * big, 0.3]); } stamps.push([x - C[0], z - C[1], 7 * big, 0.05 * on * dt * 60]);
  }
  _megalodon(N, on, dt, ox, oz, stamps) { const a = N.shark; if (a.y > -2.4) { const f = a.hd * DEG, C = this.app.wx.carried; stamps.push([a.x - Math.sin(f) * 1.5 - C[0], a.z + Math.cos(f) * 1.5 - C[1], 1.6, 0.16 * dt * 60]); if (Math.random() < dt * 25) this._spray(a.x, a.z, this.water(a.x, a.z), 3, 0.3, 1.2 + a.v * 0.2, 0.35, ox, oz, 0.4); } }
  _lizard(N, on, dt, ox, oz, stamps, b) {
    const m = this._get('lizard'), L = this.lizard, k = 0.85 + 0.15 * N.k, st = Math.sin(N.step * Math.PI); m.position.set(N.x - ox, -(1 - on) * 62 * k + 0.5 * Math.abs(st), N.z - oz); m.scale.setScalar(k); m.rotation.set(0.04 + 0.03 * Math.sin(this.time * 0.7), -N.hd * DEG + 0.05 * st, 0.045 * st, 'YXZ');
    const roar = ease(N.roar * 3) * ease((1 - N.roar) * 6 + 0.1); L.H.rotation.set(0.5 * roar - 0.12, -N.face * DEG * 0.75, 0, 'YXZ'); L.jaw.rotation.x = -0.06 - 0.6 * roar; const sw = N.sweep * N.side; L.links.forEach((q, i) => { q.rotation.set(i < 3 ? -0.21 : 0.055 - 0.05 * Math.sin(this.time * 0.5 + i), 0.07 * Math.sin(this.time * 0.9 - i * 0.55) + (N.do === 'stand' ? sw * 0.17 : 0), 0, 'YXZ'); });
    if (on > 0.2 && Math.random() < dt * (4 + N.v) * on) { const f = N.hd * DEG, a = rnd(1.7); this.smoke.puff(N.x + Math.sin(f + a) * 12 * k, 0.8, N.z - Math.cos(f + a) * 12 * k, Math.sin(f + a) * (2 + N.v * 0.5), 2.5, -Math.cos(f + a) * (2 + N.v * 0.5), 2.5, 8, 2.4, [0.92, 0.95, 0.97, 0.38], 0.3); }
  }

  _pirates(N, on, dt, ox, oz, stamps) { sailPirates(this, N, on, dt, ox, oz, stamps); }
  _skiffs(N, on, dt, ox, oz, stamps, b) { runSkiffs(this, N, on, dt, ox, oz, stamps, b); }

  _wakeboats(N, on, dt, ox, oz, stamps) { runTowboats(this, N, on, dt, ox, oz, stamps); }
  _boards(N, on, dt, ox, oz, stamps) { runBoards(this, N, on, dt, ox, oz, stamps); }
  _seaweed(N, on, dt, ox, oz, stamps, b) { floatWeed(this, N, on, dt, ox, oz, b); }
  _ice(N, on, dt, ox, oz, stamps) { driftIce(this, N, on, dt, ox, oz, stamps); }
  /** Something of it lies under the water and is seen through it, so the sea must be drawn first. */
  get under() { return !!this.made.ice?.visible; }

  /** What it does to your ears, and what the crew say. */
  _events(H, b, ox, oz) {
    const { app } = this, S = app.sound; for (const e of H.events.splice(0)) {
      const far = e.x == null ? 0 : Math.hypot(e.x - b.p[0], e.z - b.p[2]); if (e.is === 'say') { const N = H.now, k = N?.kind, where = e.text === HAZARDS[k]?.warn && !['kraken', 'megalodon', 'boards'].includes(k) ? ` ${cap(k === 'wave' ? whereabouts(b, b.p[0] - N.dir[0] * 400, b.p[2] - N.dir[1] * 400) : whereabouts(b, N.x, N.z))}. ${HAZARDS[k].tip}` : e.text === HAZARDS[k]?.warn ? ` ${HAZARDS[k].tip}` : ''; app.tell(`${e.from ? `${e.from} has sent you ${HAZARDS[k].a}! ` : ''}${e.text}${where}`, where ? 10 : 5, e.level); }
      else if (e.is === 'begin') { this.smoke?.clear(); this.look(); }
      else if (e.is === 'blast') S.thunder(Math.max(250, far * 0.6)); else if (e.is === 'calve') S.thunder(280); else if (e.is === 'bump') { S.thump(20); this._spray(e.x, e.z, this.water(e.x, e.z), this.small ? 12 : 34, 0.7, 3, 0.45, ox, oz); } else if (e.is === 'roar') S.roar(far); else if (e.is === 'step') S.thump(far); else if (e.is === 'crest') S.burst('splash', 10, 1.5); else if (e.is === 'curl') S.thunder(260);
      else if (e.is === 'ram' || e.is === 'hit') { S.thump(5); S.burst('splash', 8, 0.8); this._spray(e.x, e.z, this.water(e.x, e.z), 90, 1.5, 6, 0.8, ox, oz); if (app.hazards.kind === 'volcano' || e.ball) for (let i = 0; i < 8; i++) this.smoke?.puff(e.x, 2, e.z, rnd(2), 3, rnd(2), 1, 6, 3, [0.8, 0.8, 0.82, 0.5]); }
      else if (e.is === 'splash' || e.is === 'slap') { const q = e.size || 1; S.burst('splash', far, Math.min(1.5, q)); this._spray(e.x, e.z, this.water(e.x, e.z), Math.round((this.small ? 60 : 170) * Math.min(1.6, q)), 1.2 + 3 * q, 7 + 5 * q, 1 + q, ox, oz); for (let i = 0; i < 6; i++) this.smoke?.puff(e.x + rnd(2), 1, e.z + rnd(2), rnd(3), 5 + 4 * q, rnd(3), 2, 7 + 4 * q, 2.6, [0.93, 0.96, 1, 0.5], 0.4); }
      else if (e.is === 'gun') { S.gun(far, 1); muzzle(this, e, true); } else if (e.is === 'shot') { S.gun(far, 0.25); muzzle(this, e, false); } else if (e.is === 'ping') S.ping(); else if (e.is === 'plip') this._spray(e.x, e.z, this.water(e.x, e.z), this.small ? 4 : 10, 0.1, 2.4, 0.25, ox, oz, 0.2); else if (e.is === 'hook') S.thump(4);
      else if (e.is === 'blow') { app.creatures.puffs.push({ x: e.x, z: e.z, t: 0, T: 0.35 + e.size * 0.7, size: e.size }); S.burst('blow', far, e.size); }
      else if (e.is === 'end') { if (e.report) app.tell(`${app.model.spec.name} ${e.report.verdict}: ${details(e.report)}.`, 12, /capsized|flat|over$|boarded|lost her/.test(e.report.verdict) ? 1 : 0); app.changed(); }
    }
  }
}
const cap = (t) => t[0].toUpperCase() + t.slice(1), _m = new THREE.Matrix4();
