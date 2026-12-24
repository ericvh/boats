// The boats' wakes (wake.js) drawn into two maps round the boat, a fine one near her and a coarse one far out, which the sea's
// shaders read: height, slope x, slope z, and foam. The native app does the same in native/visionos/BoatWalk/Wake.swift.

import * as THREE from 'three';
import { SLOTS, PAST, STRIDE, ANGLES, WIDEST, SPEEDS, SPEED, CUSP, Wakes } from './wake.js';
import { G } from './weather.js';

export const SLICK = 0.06;                // see TRAIL
export const NEAR = 128, FAR = 640;       // metres across each map

/** What the sea's shaders need to read them: wakeAt(metres from the scene's origin). */
export const WAKE = /* glsl */ `
  uniform sampler2D uWakeNear, uWakeFar;
  vec4 wakeAt(vec2 p) {
    float r = max(abs(p.x), abs(p.y)), n = 1.0 - smoothstep(${(NEAR * 0.38).toFixed(1)}, ${(NEAR * 0.48).toFixed(1)}, r), f = 1.0 - smoothstep(${(FAR * 0.38).toFixed(1)}, ${(FAR * 0.49).toFixed(1)}, r);
    vec4 w = vec4(0.0); if (n > 0.0) w = texture2D(uWakeNear, p / ${NEAR.toFixed(1)} + 0.5) * n; if (n < 1.0 && f > 0.0) w += texture2D(uWakeFar, p / ${FAR.toFixed(1)} + 0.5) * f * (1.0 - n); return w;
  }`;

const COMMON = /* glsl */ `
  precision highp float; precision highp int; precision highp sampler2D;
  uniform sampler2D uPast, uTable; uniform vec2 uAt; uniform float uNow, uSize, uTexel;
  attribute vec4 boat, part;        // as wake.js list() gives them
  vec4 cell(float i, int k) { int n = int(mod(boat.y - i + ${PAST}.0, ${PAST}.0)); return texelFetch(uPast, ivec2(n * 2 + k, int(boat.x)), 0); }      // the i-th newest place
  vec2 aside(vec2 d) { return vec2(-d.y, d.x); }                       // to starboard of a heading
  /** How strongly a place counts: less at the old end of the track, so that nothing ends all at once. */
  float fade(float age) { return 1.0 - smoothstep(0.65, 0.97, age / max(0.1, uNow - cell(boat.z - 1.0, 0).w)); }`;

const WAVES = /* glsl */ `${COMMON}
  varying float vPhase; varying vec4 vWave;       // height, the wave's direction times its number, and how steep it is
  vec4 row(float a, float r) { float i = min(a / ${(WIDEST / (ANGLES - 1)).toFixed(7)}, ${ANGLES - 1}.0), f = floor(i); return mix(texelFetch(uTable, ivec2(int(f), int(r)), 0), texelFetch(uTable, ivec2(min(int(f) + 1, ${ANGLES - 1}), int(r)), 0), i - f); }
  void main() {
    float i = min(position.x, boat.z - 1.0), th = position.y, a = abs(th); vec4 P = cell(i, 0), Q = cell(i, 1);
    float U = max(P.z, 0.6), age = uNow - P.w, c = U * cos(th), k = ${G.toFixed(5)} / (c * c), X = ${G.toFixed(5)} * age / U, sec = 1.0 / cos(th), s3 = sec * sec * sec;
    vec2 ahead = normalize(Q.xy), side = aside(ahead), n = ahead * cos(th) + side * sin(th), from = P.xy + side * boat.w + ahead * part.x;
    float v = min(P.z / ${SPEED.toFixed(3)}, ${SPEEDS - 2}.0), r = floor(v); vec4 H = mix(row(a, part.y + r), row(a, part.y + r + 1.0), v - r); vec2 h = part.z < 0.5 ? H.xy : H.zw;
    // stationary phase: how many waves of nearly this angle arrive together; near the cusp, as many as Airy's function has it
    float bend = X * s3 * (1.0 - 1.5 * cos(th) * cos(th)), cusp = 1.4 * pow(X * s3 * 3.0 * cos(th) * sin(a) + 1e-5, 0.6667), most = max(max(abs(bend), cusp), 3.0);
    float size = length(h) * sqrt(6.2832 / most) * (part.w < 0.5 ? Q.z : Q.w) * fade(age) * (1.0 - position.z);
    size *= exp(-age * k * 0.012) * (1.0 - smoothstep(${(WIDEST - 0.3).toFixed(2)}, ${WIDEST.toFixed(2)}, a)) * (1.0 - smoothstep(0.17, 0.4, uTexel * k / 6.2832)) * smoothstep(0.7, 1.3, P.z);      // short waves die first; those too short for the map are left out
    size = min(size, 0.42 / k); vPhase = X / (2.0 * cos(th)) - (length(h) > 0.0 ? atan(h.y, h.x) : 0.0) - 0.7854 * clamp(bend / cusp, -1.0, 1.0); vWave = vec4(size, n * k, size * k);
    vec2 at = from + n * c * age * 0.5 + side * sign(th) * position.z * 1.6 * pow(X * 1.3 + 0.2, 0.3333) * U * U / ${G.toFixed(5)};      // position.z: a hem outside the arms, over which they die away
    gl_Position = vec4((at - uAt) / uSize * 2.0, 0.0, 1.0);
  }`;
const WAVES_F = /* glsl */ `
  precision highp float; varying float vPhase; varying vec4 vWave;
  void main() { float c = cos(vPhase), up = max(0.0, c); gl_FragColor = vec4(vWave.x * c, vWave.yz * vWave.x * sin(vPhase), 0.55 * smoothstep(0.13, 0.36, vWave.w) * up * up); }`;

// Where the hull has been: churned white under the stern, spreading and thinning to lace; and the crest her bow turns over down each
// side of her. Under both the water is left smooth for much longer (SLICK: that much of the foam's channel says so, and is no foam).
const TRAIL = /* glsl */ `${COMMON}
  varying vec4 vT;       // across, -1 to 1; how old; how white; how smooth
  void main() {
    float i = min(position.x, boat.z - 1.0); vec4 P = cell(i, 0), Q = cell(i, 1); float age = uNow - P.w, run = P.z * age, bow = step(0.01, part.y);      // part.y: the bow's, how long she is
    float wide = mix(part.z * (0.85 + 0.3 * pow(run / part.z + 0.001, 0.42)), part.z * (0.12 + 1.05 * smoothstep(0.0, 0.42, run / max(part.y, 0.1))) + 0.05 * run + 0.3, bow);
    vec2 ahead = normalize(Q.xy), side = aside(ahead), at = P.xy + side * (boat.w + position.y * max(wide, uTexel)) + ahead * part.x;
    float press = min(1.0, (part.w > 0.5 ? Q.w : Q.z) * 1.4) * fade(age) * min(1.0, wide / uTexel), go = clamp((P.z - 0.6) / 4.2, 0.0, 1.0), curl = clamp((P.z - 1.6) / 3.4, 0.0, 1.0);
    vT = vec4(position.y * (1.0 + 2.0 * bow), age, press * mix(go, curl * curl, bow), press * go * (1.0 - bow)); gl_Position = vec4((at - uAt) / uSize * 2.0, 0.0, 1.0);
  }`;
const TRAIL_F = /* glsl */ `
  precision highp float; varying vec4 vT;
  void main() {
    float x = abs(vT.x), white;
    if (vT.w > 0.0) { float edge = 1.0 - smoothstep(0.55, 1.0, x), rim = smoothstep(0.3, 0.7, x); white = edge * ((0.85 + 0.3 * rim) * exp(-vT.y / 3.6) + (0.26 + 0.12 * rim) * exp(-vT.y / 13.0)); }
    else white = 2.6 * smoothstep(1.5, 2.3, x) * (1.0 - smoothstep(2.6, 3.0, x)) * exp(-vT.y / 1.5);      // only a line along the edge
    gl_FragColor = vec4(0.0, 0.0, 0.0, vT.z * white + ${SLICK.toFixed(2)} * vT.w * (1.0 - smoothstep(0.6, 1.0, x)) * exp(-vT.y / 40.0));
  }`;

/** A grid over a track: i, the places from the newest back, by the columns given as [angle or place across, hem]. */
function grid(cols, skip = 1) {
  const pos = [], idx = [], n = cols.length, rows = Math.ceil((PAST - 1) / skip) + 1;
  for (let i = 0; i < rows; i++) for (const [a, hem] of cols) pos.push(Math.min(i * skip, PAST - 1), a, hem);
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = 0; return g;
}
/** The angles of the mesh, port to starboard: the diverging waves, out to the hem and back, the transverse ones, and so again. */
export function angles(inner, outer) {
  const T = [], D = []; for (let i = 0; i <= inner; i++) T.push(-CUSP + (2 * CUSP * i) / inner); for (let i = 0; i <= outer; i++) D.push(CUSP + (WIDEST - CUSP) * (i / outer));
  return [...D.map((a) => [-a, 0]).reverse(), [-CUSP, 1], ...T.map((a) => [a, 0]), [CUSP, 1], ...D.map((a) => [a, 0])];
}

export class WakeView {
  constructor(light) {
    this.wakes = new Wakes(light ? 4 : SLOTS); const W = this.wakes, F = THREE.FloatType, RGBA = THREE.RGBAFormat, px = light ? [384, 384] : [768, 768];
    this.past = new THREE.DataTexture(W.past, (PAST * STRIDE) / 4, SLOTS, RGBA, F); this.table = new THREE.DataTexture(W.table, ANGLES, SLOTS * SPEEDS, RGBA, F); this.fresh = -1;
    this.maps = [NEAR, FAR].map((size, i) => ({ size, px: px[i], target: new THREE.WebGLRenderTarget(px[i], px[i], { type: THREE.HalfFloatType, format: RGBA, depthBuffer: false }) }));
    this.u = { uWakeNear: { value: this.maps[0].target.texture }, uWakeFar: { value: this.maps[1].target.texture } };
    this.in = { uPast: { value: this.past }, uTable: { value: this.table }, uAt: { value: new THREE.Vector2() }, uNow: { value: 0 }, uSize: { value: 1 }, uTexel: { value: 1 } };
    const make = (geometry, list, vertexShader, fragmentShader) => {
      const b = new THREE.InstancedInterleavedBuffer(list, 8, 1).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute('boat', new THREE.InterleavedBufferAttribute(b, 4, 0)); geometry.setAttribute('part', new THREE.InterleavedBufferAttribute(b, 4, 4));
      const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: this.in, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
      m.frustumCulled = false; m.list = b; return m;
    };
    this.waves = make(light ? grid(angles(8, 10), 2) : grid(angles(12, 20)), W.sources, WAVES, WAVES_F);
    this.trails = make(grid([-1, -0.72, -0.4, 0, 0.4, 0.72, 1].map((x) => [x, 0])), W.trails, TRAIL, TRAIL_F);
    this.scene = new THREE.Scene(); this.scene.add(this.waves, this.trails); this.camera = new THREE.Camera(); this.dry = false;
  }

  /** x, z: where the scene's origin is on the drifting water. */
  draw(renderer, x, z) {
    const W = this.wakes; W.list(x, z, FAR * 0.7); if (!W.nTrails && this.dry) return; this.dry = !W.nTrails; this.past.needsUpdate = true; if (this.fresh !== W.fresh) { this.fresh = W.fresh; this.table.needsUpdate = true; }
    const u = this.in, xr = renderer.xr.enabled, target = renderer.getRenderTarget(), auto = renderer.autoClear, old = renderer.getClearColor(_c), a = renderer.getClearAlpha();
    u.uAt.value.set(x, z); u.uNow.value = W.now; renderer.xr.enabled = false; renderer.autoClear = true; renderer.setClearColor(0, 0);
    for (const m of this.maps) { u.uSize.value = m.size; u.uTexel.value = m.size / m.px; W.list(x, z, m.size * 0.7); this.waves.geometry.instanceCount = W.nSources; this.trails.geometry.instanceCount = W.nTrails; this.waves.visible = this.trails.visible = W.nTrails > 0; this.waves.list.needsUpdate = this.trails.list.needsUpdate = true; renderer.setRenderTarget(m.target); renderer.render(this.scene, this.camera); }
    renderer.setRenderTarget(target); renderer.xr.enabled = xr; renderer.autoClear = auto; renderer.setClearColor(old, a);
  }
}
const _c = new THREE.Color();
