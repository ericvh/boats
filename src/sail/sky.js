// The sky and the light: sun, moon and stars where they really are, dusk and dawn, clouds, fog and lightning.
// One set of uniforms feeds the dome, the sea's reflections and the light on the boat, so they always agree.

import * as THREE from 'three';
import { BOX } from './skybox.js';
import { sunAt, moonAt, lit, height, turnSky, apply, stars, MILKY, CORE } from './heavens.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, f) => a + (b - a) * f;
const TILE = 15000, BASE = 1300, NT = 256;                 // the cloud pattern repeats after so many metres; height of the clouds

/** GLSL shared by everything that has to agree on the colour of the air. */
export const AIR = /* glsl */ `
  uniform vec3 uSunDir, uSky, uHorizon, uGlow, uFogCol;
  uniform float uFogK;
  vec3 skyBase(vec3 d, vec3 top) {
    float y = max(d.y, 0.0), a = max(dot(normalize(d.xz + vec2(1e-5)), normalize(uSunDir.xz + vec2(1e-5))), 0.0);
    return mix(uHorizon, top, pow(y, 0.45)) + uGlow * (pow(a, 2.5) * 0.75 + 0.08) * exp(-y * 6.0);
  }
  float murk(float y) { return 1.0 - exp(-uFogK / max(y, 0.015)); }
  vec3 air(vec3 d, vec3 top) { return mix(skyBase(d, top), uFogCol, murk(d.y)); }`;
const CLOUD = /* glsl */ `
  uniform sampler2D uClouds;
  uniform vec4 uDrift;
  uniform float uCover, uHigh;
  vec2 cloudAt(vec3 d) { return d.xz / (d.y + 0.1) * ${(BASE / TILE).toFixed(5)}; }
  float cloud(vec2 p) { float n = texture2D(uClouds, p + uDrift.xy).r * 0.76 + texture2D(uClouds, p * 4.3 + uDrift.xy * 4.3).g * 0.24, t = mix(1.02, -0.2, uCover); return smoothstep(t, t + 0.24, n); }
  float veil(vec2 p) { return uHigh * smoothstep(0.25, 0.95, texture2D(uClouds, vec2(p.x * 0.9 + p.y * 0.25, p.y * 0.16 - p.x * 0.05) + uDrift.zw).g); }`;

const DOME_VERT = `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
  ${AIR} ${CLOUD}
  uniform vec3 uMoonDir, uSunDisc, uMoonCol, uCloudLit, uCloudShade, uMilky, uCore, uBolt;
  uniform float uDisc, uStars, uFlash, uGain;
  varying vec3 vDir;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    vec3 d = normalize(vDir), c = skyBase(d, uSky); float sd = dot(d, uSunDir), md = dot(d, uMoonDir), up = smoothstep(-0.01, 0.01, d.y);
    c += uSunDisc * (pow(max(sd, 0.0), 900.0) * 0.5 + pow(max(sd, 0.0), 40.0) * 0.05) * uDisc;
    if (uDisc > 0.5) {
      c += uSunDisc * smoothstep(0.99996, 0.999975, sd) * 12.0 * up;
      float gal = dot(d, uMilky); c += uStars * vec3(0.0042, 0.0046, 0.0062) * exp(-gal * gal * 34.0) * (0.45 + 0.55 * max(dot(d, uCore), 0.0)) * (0.35 + texture2D(uClouds, d.xz * 1.7 + d.y).g * 1.1);
      if (md > 0.9999) { // the moon's face, lit from where the sun is
        vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir)), q = d - uMoonDir * md; vec2 f = vec2(dot(q, r), dot(q, cross(uMoonDir, r))) / 0.0078; float e = 1.0 - dot(f, f);
        if (e > 0.0) { vec3 n = r * f.x + cross(uMoonDir, r) * f.y - uMoonDir * sqrt(e); float sea = smoothstep(0.35, 0.75, texture2D(uClouds, f * 0.06 + 0.3).r); c = mix(c, c * 0.2 + uMoonCol * (0.012 + smoothstep(-0.02, 0.25, dot(n, uSunDir)) * (1.0 - 0.42 * sea)), smoothstep(0.0, 0.12, e) * up); }
      }
      c += uMoonCol * (pow(max(md, 0.0), 6000.0) * 0.10 + pow(max(md, 0.0), 220.0) * 0.022);
    }
    if (d.y > 0.0) {
      vec2 p = cloudAt(d); float edge = smoothstep(0.0, 0.14, d.y), v = veil(p) * edge; c = mix(c, uCloudLit * 0.92, v * 0.6);
      float k = cloud(p); if (k > 0.003) {
        float deep = cloud(p + normalize(uSunDir.xz + vec2(1e-5)) * 0.012), body = texture2D(uClouds, p * 2.1 + uDrift.xy * 2.1).r, shade = clamp(deep * 0.55 + k * 0.3 + (body - 0.5) * 0.7, 0.0, 1.0);
        vec3 w = mix(uCloudLit, uCloudShade, shade) + uSunDisc * pow(max(sd, 0.0), 12.0) * (1.0 - k) * 0.5 * uDisc; c = mix(c, w, k * edge * 0.97);
      }
    }
    if (uFlash > 0.002) { // lightning: the clouds light up from within, and a jagged line below them
      float a = dot(normalize(d.xz + vec2(1e-5)), uBolt.xy), y = d.y; c += vec3(0.62, 0.68, 1.0) * uFlash * (0.10 + 0.9 * pow(max(a, 0.0), 14.0)) * exp(-abs(y - 0.22) * 3.5) * uCover;
      if (a > 0.9 && y > 0.0 && y < uBolt.z) { float x = asin(clamp(d.x * uBolt.y - d.z * uBolt.x, -1.0, 1.0)), s = y * 60.0, i = floor(s), j = mix(hash(vec2(i, uBolt.x)), hash(vec2(i + 1.0, uBolt.x)), fract(s)) - 0.5; c += vec3(0.9, 0.93, 1.0) * 3.0 * uFlash * smoothstep(0.0022, 0.0004, abs(x - j * 0.022 - sin(y * 17.0 + uBolt.y * 9.0) * 0.012)); }
    }
    c = mix(c, uFogCol * (1.0 + uFlash), murk(max(d.y, 0.0)));
    if (d.y < 0.0) c = mix(c, uGain > 1.0 ? uFogCol * 0.0 + (uHorizon + uGlow * 0.3) * 0.42 : c, smoothstep(0.0, -0.05, d.y));
    gl_FragColor = vec4(c * uGain, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 200.0;
  }`;

// The same dome with a picture on it (skybox.js), and the sun's disc
const BOX_FRAG = /* glsl */ `
  ${AIR} ${BOX}
  uniform vec3 uSunDisc; uniform float uDisc, uFlash, uGain; varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir), c = boxAt(d, 0.0); float sd = max(dot(d, uSunDir), 0.0);
    c += uSunDisc * (pow(sd, 900.0) * 0.5 + pow(sd, 40.0) * 0.05) * uDisc; if (uDisc > 0.5) c += uSunDisc * smoothstep(0.99996, 0.999975, sd) * 12.0;
    c = mix(c + vec3(0.62, 0.68, 1.0) * uFlash * 0.12, uFogCol * (1.0 + uFlash), murk(max(d.y, 0.0)));
    if (d.y < 0.0 && uGain > 1.0) c = mix(c, (uHorizon + uGlow * 0.3) * 0.42, smoothstep(0.0, -0.05, d.y));
    gl_FragColor = vec4(c * uGain, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const STAR_VERT = /* glsl */ `
  ${AIR} ${CLOUD}
  attribute vec2 star; attribute vec3 tint; uniform mat3 uTurn; uniform float uStars, uTime, uPx; varying vec3 vCol;
  void main() {
    vec3 d = uTurn * position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.0); gl_Position = p.xyww;
    vec2 c = cloudAt(vec3(d.x, max(d.y, 0.0), d.z)); float edge = smoothstep(0.0, 0.14, d.y), see = uStars * (1.0 - cloud(c) * edge) * (1.0 - veil(c) * 0.75) * (1.0 - murk(max(d.y, 0.0))) * smoothstep(0.0, 0.22, d.y);
    vCol = tint * star.x * see * (1.0 - (0.12 + 0.3 * (1.0 - d.y)) * (0.5 + 0.5 * sin(uTime * (5.0 + star.y * 6.0) + star.y * 90.0))); gl_PointSize = uPx * (1.3 + star.x * 1.5);
    if (d.y < 0.0 || see < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const STAR_FRAG = `varying vec3 vCol; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol * exp(-r * r * 2.6) * smoothstep(1.0, 0.7, r), 1.0); }`;

// Clear-sky colours by the height of the sun in degrees: ambient light, sunlight, then linear colours of horizon, zenith, glow round the sun, sunlight
const TABLE = [
  [-18, 0, 0, [0.0016, 0.0026, 0.0052], [0.0006, 0.0011, 0.0031], [0, 0, 0], [1, 0.4, 0.15]],
  [-12, 0.006, 0, [0.0045, 0.0075, 0.015], [0.0012, 0.0028, 0.0085], [0.012, 0.006, 0.005], [1, 0.4, 0.15]],
  [-7, 0.045, 0, [0.036, 0.042, 0.066], [0.006, 0.014, 0.042], [0.13, 0.045, 0.022], [1, 0.4, 0.15]],
  [-3, 0.16, 0, [0.15, 0.135, 0.17], [0.018, 0.045, 0.125], [0.55, 0.17, 0.05], [1, 0.4, 0.15]],
  [0, 0.34, 0.25, [0.34, 0.27, 0.27], [0.04, 0.1, 0.25], [1.1, 0.36, 0.07], [1, 0.42, 0.15]],
  [4, 0.6, 1.3, [0.5, 0.44, 0.42], [0.065, 0.18, 0.42], [0.8, 0.4, 0.13], [1, 0.6, 0.3]],
  [12, 0.85, 2.7, [0.52, 0.6, 0.67], [0.09, 0.27, 0.58], [0.22, 0.15, 0.08], [1, 0.8, 0.58]],
  [28, 1, 3.4, [0.503, 0.651, 0.761], [0.109, 0.328, 0.672], [0.03, 0.025, 0.015], [1, 0.885, 0.72]],
  [90, 1.05, 3.5, [0.503, 0.651, 0.761], [0.1, 0.31, 0.66], [0, 0, 0], [1, 0.92, 0.8]],
];
function clear(h) { let i = 0; while (i < TABLE.length - 2 && h > TABLE[i + 1][0]) i++; const a = TABLE[i], b = TABLE[i + 1], f = smooth(a[0], b[0], clamp(h, a[0], b[0])), m = (k) => a[k].map((x, j) => mix(x, b[k][j], f)); return { amb: mix(a[1], b[1], f), sun: mix(a[2], b[2], f), horizon: m(3), zenith: m(4), glow: m(5), col: m(6) }; }

/** Kinds of sky to choose from: cover and high cloud 0..1, dark 0..1, rain and snow in mm an hour, visibility in metres. */
export const SKIES = { clear: { cover: 0.08, high: 0.1, dark: 0 }, fair: { cover: 0.38, high: 0.25, dark: 0.1 }, cloudy: { cover: 0.72, high: 0.4, dark: 0.3 }, overcast: { cover: 1, high: 1, dark: 0.45 } };
export const CALM = { ...SKIES.fair, rain: 0, snow: 0, vis: 40000, storm: false };

function cloudTexture() { // two fractal patterns, spread so that a share c of the first lies above 1 - c
  const r = new Float32Array(64 * 64 * 2); let a = 5; for (let i = 0; i < r.length; i++) { a = (a * 16807) % 2147483647; r[i] = a / 2147483647; }
  const n = NT, f = [0, 1].map((k) => { const d = new Float32Array(n * n); for (let o = 0, amp = 1, p = k ? 8 : 4; p <= 64; o++, amp *= 0.52, p *= 2) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / n) * p, v = (y / n) * p, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, S = s * s * (3 - 2 * s), T = t * t * (3 - 2 * t), at = (q, w) => r[((((w % p) * 64 + (q % p) + o * 977) % 4096) * 2) + k]; d[y * n + x] += amp * mix(mix(at(i, j), at(i + 1, j), S), mix(at(i, j + 1), at(i + 1, j + 1), S), T); } return d; });
  const data = new Uint8Array(n * n * 4); f.forEach((d, k) => { const order = Array.from(d.keys()).sort((p, q) => d[p] - d[q]); order.forEach((i, rank) => { data[i * 4 + k] = Math.round((rank / order.length) * 255); }); }); for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export class Sky {
  constructor(renderer, scene, env, light) {
    Object.assign(this, { renderer, scene, env, small: light }); scene.remove(env.sky); this.hemi = scene.children.find((o) => o.isHemisphereLight);
    const V = () => ({ value: new THREE.Vector3() }), N = (v = 0) => ({ value: v });
    this.u = { uSunDir: V(), uSky: V(), uHorizon: V(), uGlow: V(), uFogCol: V(), uFogK: N(), uClouds: { value: cloudTexture() }, uDrift: { value: new THREE.Vector4() }, uCover: N(), uHigh: N(), uMoonDir: V(), uSunDisc: V(), uMoonCol: V(), uCloudLit: V(), uCloudShade: V(), uMilky: V(), uCore: V(), uBolt: V(), uStars: N(), uFlash: N(), uTime: N(), uPx: N(1),
      uLight: { value: env.sun }, uLightCol: V(), uLit: V(), uSkySea: V(), uFog: { value: new THREE.Vector2(500, 4600) }, uBox: { value: null }, uBoxOn: N() };
    const dome = (disc, gain, frag = DOME_FRAG) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), new THREE.ShaderMaterial({ vertexShader: DOME_VERT, fragmentShader: frag, uniforms: { ...this.u, uDisc: N(disc), uGain: N(gain) }, side: THREE.BackSide, depthWrite: false, depthTest: disc > 0 })); m.frustumCulled = false; return m; };
    this.dome = dome(1, 1); this.dome.name = 'sky'; this.dome.renderOrder = 1; scene.add(this.dome);               // after the solid things, so that hidden sky costs nothing
    const list = stars(light ? 900 : 1500), g = new THREE.BufferGeometry(), col = (w) => (w > 0 ? [1, 1 - 0.25 * w, 1 - 0.5 * w] : [1 + 0.35 * w, 1 + 0.15 * w, 1]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((s) => s.v), 3)); g.setAttribute('star', new THREE.Float32BufferAttribute(list.flatMap((s, i) => [clamp(1.15 * Math.pow(10, -0.22 * (s.mag - 0.3)), 0.07, 1.9), (i * 0.618) % 1]), 2)); g.setAttribute('tint', new THREE.Float32BufferAttribute(list.flatMap((s) => col(s.warm)), 3));
    this.turn = new THREE.Matrix3(); this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: { ...this.u, uTurn: { value: this.turn } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.stars.frustumCulled = false; this.stars.renderOrder = 1.5; this.stars.name = 'stars'; scene.add(this.stars);
    this.inner = new THREE.Scene(); this.inner.add(dome(0, 2.1)); this.box = null; this.pmrem = new THREE.PMREMGenerator(renderer); this.age = 99; this.seen = null;
    this.want = { ...CALM }; this.is = { ...CALM }; this.moonIs = null; this.adrift = [0.31, 0.12]; this.aloft = [0, 0]; this.reach = [500, 4600]; this.strike = { next: 6, t: 9, size: 0 }; this.bright = 1; this.shade = 0; this.clock = 0; this.sun = [0, 1, 0]; this.moon = [0, -1, 0];
  }

  /** Show a picture in place of the drawn sky (skybox.js), its sun standing still, or null for the drawn one again. */
  setBox(box) {
    if (box && !this.boxDome) { const make = (disc, gain) => { const m = this.dome.clone(); m.material = new THREE.ShaderMaterial({ vertexShader: DOME_VERT, fragmentShader: BOX_FRAG, uniforms: { ...this.u, uDisc: { value: disc }, uGain: { value: gain } }, side: THREE.BackSide, depthWrite: false, depthTest: disc > 0 }); m.name = 'skybox'; return m; }; this.scene.add((this.boxDome = make(1, 1))); this.inner.add((this.boxInner = make(0, 2.1))); }
    this.box = box; this.u.uBox.value = box?.tex || null; this.u.uBoxOn.value = box ? 1 : 0; this.dome.visible = this.inner.children[0].visible = !box; if (this.boxDome) this.boxDome.visible = this.boxInner.visible = !!box;
    this.seen = null; this.age = 99; this.shade = 0;
  }

  /** Change the weather overhead; it comes over a few seconds, or at once. */
  set(want, now) { Object.assign(this.want, want); if (now) Object.assign(this.is, this.want); }
  get sunHeight() { return height(this.sun); }
  get moonHeight() { return height(this.moon); }
  get dark() { return 1 - this.bright; }
  /** Lights are to be shown from sunset to sunrise, and whenever it is hard to see. */
  get lampsDue() { return this.sunHeight < -0.3 || this.is.vis < 2500 || this.is.rain > 8; }

  /** The cloud pattern in one direction, as the shader has it. */
  _cloud(d) {
    const D = this.u.uClouds.value.image.data, at = (x, y, k) => { x = (((x % 1) + 1) % 1) * NT - 0.5; y = (((y % 1) + 1) % 1) * NT - 0.5; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, q = (a, b) => D[((((j + b + NT) % NT) * NT) + ((i + a + NT) % NT)) * 4 + k] / 255; return mix(mix(q(0, 0), q(1, 0), f), mix(q(0, 1), q(1, 1), f), g); };
    const s = BASE / TILE / (Math.max(0, d[1]) + 0.1), x = d[0] * s + this.adrift[0], y = d[2] * s + this.adrift[1], t = mix(1.02, -0.2, this.is.cover); return smooth(t, t + 0.24, at(x, y, 0) * 0.76 + at(x * 4.3, y * 4.3, 1) * 0.24);
  }

  /** t: unix seconds; from, tws: the wind; moved: how far the boat has gone since the last call (x, z). */
  update(dt, t, lat, lon, from, tws, moved) {
    const u = this.u, W = this.want, B = this.box, k = 1 - Math.exp(-dt / 3); for (const q of ['cover', 'high', 'dark', 'rain', 'snow']) this.is[q] += (W[q] - this.is[q]) * k; this.is.vis = Math.exp(mix(Math.log(this.is.vis), Math.log(W.vis), k)); this.is.storm = W.storm; const I = B ? { ...this.is, cover: 0, high: 0, dark: 0 } : this.is;      // a picture has its own clouds this.clock += dt;
    this.lat = lat; const sun = (this.sun = B ? B.sun : sunAt(t, lat, lon)), real = moonAt(t, lat, lon), moon = (this.moon = B ? [0, -1, 0] : this.moonIs === 'full' ? sun.map((x) => -x) : this.moonIs === 'none' ? [0, -1, 0] : real), h = height(sun), mh = height(moon), C = clear(h), face = this.face = B ? 0 : this.moonIs === 'full' ? 1 : this.moonIs === 'none' ? 0 : lit(sun, moon);
    const down = [Math.sin((from + 180) * DEG), -Math.cos((from + 180) * DEG)], v = tws * 1.5 + 2; for (const i of [0, 1]) { this.adrift[i] = (this.adrift[i] - (down[i] * v * dt - moved[i]) / TILE) % 1; this.aloft[i] = (this.aloft[i] - (down[i] * v * dt) / TILE / 2.5) % 1; }
    const cover = smooth(0, 1, I.cover), thick = cover * (0.45 + 0.55 * I.dark), moonlight = Math.pow(face, 1.6) * smooth(-2, 25, mh) * (1 - smooth(-9, 0, h)), night = 1 - smooth(-14, -2, h);

    // direct light: the sun, or the moon when the sun is down, dimmed as clouds cross it
    const bySun = C.sun > 0.004, dir = bySun ? sun : moon, hid = B ? 0 : clamp(this._cloud(dir) * (0.72 + 0.28 * Math.max(I.dark, smooth(0.8, 1, I.cover))) + I.high * 0.12, 0, 1) , fogged = 1 - Math.exp(-(this.fogK || 0) * 2.2 / Math.max(0.12, dir[1])); this.shade += (Math.max(hid, fogged) - this.shade) * (dt > 5 ? 1 : 1 - Math.exp(-dt / 1.2));
    const through = 1 - this.shade * 0.985, power = (bySun ? C.sun : moonlight * 0.2) * through, col = bySun ? C.col : [0.62, 0.76, 1];
    const low = Math.max(dir[1], 0.05), flat = Math.hypot(dir[0], dir[2]) || 1, s = Math.sqrt(1 - low * low); this.env.sun.set((dir[0] / flat) * s, low, (dir[2] / flat) * s);
    const L = this.env.light; L.intensity = power; L.color.setRGB(...col);
    u.uLightCol.value.set(...col).multiplyScalar(bySun ? (power / 3.4) * 1.05 : power * 0.55);

    // the sky's own light
    const amb = C.amb * (1 - 0.5 * thick), glim = 0.0035 + moonlight * 0.02; this.bright = clamp(C.amb * (1 - 0.35 * thick) * (1 - 0.25 * smooth(3000, 300, I.vis)), 0, 1);
    const tint = (a, w) => a.map((x, i) => x + moonlight * w * [0.55, 0.75, 1.15][i]), hz = tint(C.horizon, 0.014), zn = tint(C.zenith, 0.009), lum = hz[0] * 0.3 + hz[1] * 0.55 + hz[2] * 0.15, gray = lum * (0.98 - 0.42 * I.dark * cover), g3 = [gray * 0.96, gray, gray * 1.05];
    const H = hz.map((x, i) => mix(x, g3[i], thick * 0.95 + (cover - thick) * 0.4)), glow = C.glow.map((x) => x * (1 - 0.94 * thick) * (1 - 0.3 * cover));
    const litc = col.map((x, i) => x * (bySun ? C.sun / 3.4 : moonlight * 0.05) * 0.85 * (1 - 0.75 * I.dark * cover) + hz[i] * 0.45 + glow[i] * 0.1), shadec = H.map((x, i) => (x * 0.62 + zn[i] * 0.16) * (1 - 0.42 * I.dark));
    u.uHorizon.value.set(...H); u.uSky.value.set(...zn); u.uGlow.value.set(...glow); u.uCloudLit.value.set(...litc); u.uCloudShade.value.set(...shadec); u.uSkySea.value.set(...zn.map((x, i) => mix(x, shadec[i] * 0.8 + litc[i] * 0.2, cover * 0.92)));
    const bolt = this._lightning(dt, I.storm), day = (amb + glim * 2) / 1; u.uLit.value.set(...H.map((x, i) => mix(1, x / (lum || 1), 0.35) * (amb * 0.62 + (0.38 * power) / 3.4 * (bySun ? 1 : 6) + glim * 1.2 + bolt * 0.4)));
    this.hemi.intensity = 1.2 * amb + glim * 1.6 + bolt * 0.8; this.hemi.color.setRGB(...(night > 0.5 ? [0.7, 0.82, 1] : [1, 0.955, 0.88].map((x, i) => mix([0.85, 0.9, 1.06][i], x, smooth(2, 20, h)))));
    u.uSunDir.value.set(...sun); u.uMoonDir.value.set(...moon); u.uSunDisc.value.set(...C.col).multiplyScalar(smooth(-1.2, 1, h) * (0.5 + C.sun / 5)); u.uMoonCol.value.set(1, 0.97, 0.9).multiplyScalar(mix(0.5, 1.5, night) * smooth(-1, 2, mh)); u.uStars.value = (1 - smooth(-15, -5, h)) * (1 - 0.62 * moonlight); u.uCover.value = I.cover; u.uHigh.value = I.high; u.uTime.value = this.clock; u.uDrift.value.set(...this.adrift, ...this.aloft);
    const M = turnSky(t, lat, lon); this.turn.set(...M.flat()); u.uMilky.value.set(...apply(M, MILKY)); u.uCore.value.set(...apply(M, CORE)); this.stars.visible = !B && u.uStars.value > 0.01;

    // fog, mist and rain: how far one can see, and how far up it reaches
    this.fogK = Math.max(0, 115 / I.vis - 0.0052); u.uFogK.value = this.fogK; const air = 1 - Math.exp(-this.fogK / 0.015), fc = [lum * 0.93, lum * 0.97, lum].map((x, i) => x * (1 - 0.4 * I.dark * cover) + glow[i] * 0.12); u.uFogCol.value.set(...fc);
    u.uFog.value.set(Math.min(this.reach[0], I.vis * 0.03), Math.min(this.reach[1], I.vis * 1.05)); const F = this.scene.fog; F.near = u.uFog.value.x; F.far = u.uFog.value.y; F.color.setRGB(...H.map((x, i) => mix(x + glow[i] * 0.2, fc[i], air)));
    this.renderer.toneMappingExposure = mix(0.8 * (1 + 0.3 * thick * smooth(-2, 8, h)), 1.75, night);
    this.lums = day;

    // light from all round, redrawn only when it has changed enough to notice
    this.age += dt; const now = [h / 2.2, mh * moonlight / 6, I.cover * 9, I.dark * 7, Math.log(I.vis) * 2, I.high * 3], far = this.seen ? Math.max(...now.map((x, i) => Math.abs(x - this.seen[i]))) : 99;
    if (far > 1 && (this.age > (this.small ? 6 : 2) || !this.seen)) { this.age = 0; this.seen = now; this.relight(); }
  }

  relight() {
    const R = this.renderer, xr = R.xr.enabled, fl = this.u.uFlash.value; R.xr.enabled = false; this.u.uFlash.value = 0; const old = this.map, tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping;
    this.map = this.pmrem.fromScene(this.inner, 0, 0.1, 10); this.scene.environment = this.map.texture; old?.dispose(); R.toneMapping = tm; R.xr.enabled = xr; this.u.uFlash.value = fl;
  }

  /** A flash now and then: one or two soft pulses, never a strobe. Returns its brightness now. */
  _lightning(dt, storm) {
    const S = this.strike; S.t += dt; if (storm && (S.next -= dt) < 0) { const a = Math.random() * 6.283, far = 1500 + 7000 * Math.random(); Object.assign(S, { next: 9 + 16 * Math.random(), t: 0, size: clamp(3200 / far, 0.35, 1), twice: Math.random() < 0.4, far }); this.u.uBolt.value.set(Math.sin(a), Math.cos(a), clamp(900 / far, 0.1, 0.5)); this.thunder?.(far); }
    const p = (t) => (t < 0 ? 0 : t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) / 0.16)), f = S.size * (p(S.t) + (S.twice ? 0.6 * p(S.t - 0.5) : 0)); return (this.u.uFlash.value = f < 0.003 ? 0 : f * 0.7);
  }
}
