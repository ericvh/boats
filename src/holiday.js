// Christmas lights up the mast and rigging, snow, and New Year fireworks for the walkthrough, on a winter's night.
// Loaded only when the visitor turns one of them on (season.js says when they are offered).

import * as THREE from 'three';
import { BOATS } from './boats/registry.js';
import { SAILING } from './sail/specs.js';
import { roofMap } from './sail/sea.js';
import { Rain } from './sail/rain.js';

const BULBS = [[1, 0.16, 0.1], [1, 0.62, 0.12], [0.15, 0.95, 0.3], [0.2, 0.45, 1], [1, 0.3, 0.75]], WARM = [1, 0.72, 0.36];
const GAP = 0.3;                                  // metres between bulbs along a string
const mix = (a, b, f) => a + (b - a) * f;

const GLOW = /* glsl */ `
  varying vec3 vCol;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
    float core = exp(-r * r * 14.0), k = 1.0 - r;
    gl_FragColor = vec4(vCol * (core + 0.35 * k * k) + vec3(0.7) * max(max(vCol.r, vCol.g), vCol.b) * core * core * core, 1.0);
  }`;
const BULB = /* glsl */ `
  attribute vec3 tint; attribute vec2 bulb;       // bulb: size in metres, where in its twinkle it is
  uniform float uTime, uTall; varying vec3 vCol;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0); float d = distance(cameraPosition, w.xyz), big = length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
    float size = bulb.x * big * projectionMatrix[1][1] * 0.5 * uTall / d, least = 5.0 * uTall / 900.0;
    gl_PointSize = clamp(size, least, 90.0);
    vCol = tint * (0.72 + 0.28 * sin(uTime * (1.1 + fract(bulb.y * 7.3)) + bulb.y * 6.283)) * 1.9 * clamp(sqrt(size / least), 0.45, 1.0);
  }`;
const SHELLS = 9, SPARKS = 260;
const SPARK = /* glsl */ `
  attribute vec4 spark;                           // which way it flies (a unit vector or shorter), and a number of its own
  attribute float shell;
  uniform float uTime, uTall; uniform vec4 uAt[${SHELLS}], uHow[${SHELLS}]; uniform vec3 uCol[${SHELLS}]; varying vec3 vCol;
  void main() {
    int i = int(shell + 0.5); vec4 at = uAt[i], how = uHow[i];   // at: where it bursts, and when; how: radius, seconds it lasts, droop, gold
    float t = uTime - at.w, n = spark.w; vec3 p = at.xyz; float on = 0.0, size = 1.6; vCol = uCol[i];
    if (t < 0.0) {                                // climbing, with a short tail of embers
      float u = 1.0 + (t - n * 0.35) / ${'1.9'}; on = n < 0.14 && u > 0.0 ? 2.0 * (1.0 - n * 6.0) : 0.0;
      p.y = at.y * (1.0 - (1.0 - u) * (1.0 - u)); p.x += 1.5 * sin(u * 5.0 + at.w); vCol = vec3(1.0, 0.7, 0.35);
    } else if (t < how.y) {
      float f = t / how.y, far = 1.0 - exp(-t * 2.4); p += spark.xyz * how.x * far; p.y -= how.z * t * t;
      on = pow(1.0 - f, 1.4) * (f > 0.45 ? 0.55 + 0.45 * sin(uTime * 26.0 + n * 90.0) : 1.0) * 3.2;
      vCol = mix(vCol, vec3(1.0, 0.62, 0.22), how.w * smoothstep(0.1, 0.5, f)); vCol = mix(vec3(1.0), vCol, smoothstep(0.0, 0.16, t)); size = 5.0;
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); float d = distance(cameraPosition, p);
    gl_PointSize = max(4.5 * uTall / 900.0, size * projectionMatrix[1][1] * 0.5 * uTall / d); vCol *= on;
    if (on < 0.01 || p.y < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const DOME = /* glsl */ `
  varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * vec4(position * 2400.0 + cameraPosition, 1.0); }`;
const NIGHT = /* glsl */ `
  uniform vec3 uTop, uLow, uFlash; uniform float uStars; varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  void main() {
    vec3 d = normalize(vDir); float h = max(d.y, 0.0); vec3 c = mix(uLow, uTop, pow(h, 0.45)) + uFlash * (0.25 + 0.5 * exp(-h * 3.0));
    vec3 g = d * 160.0, k = floor(g); float n = hash(k);
    if (n > 0.9965) c += uStars * smoothstep(0.02, 0.25, h) * smoothstep(0.42, 0.0, length(fract(g) - 0.5)) * (0.3 + 0.7 * hash(k + 3.0));
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/**
 * Where the strings go on a boat: [{ path: [[t, y, s], ...], warm }]. From the spars the simulator sails her with
 * (specs.js): round the mast, up the forestay, down the shrouds and to the stern, and along her rails [[s, half breadth], ...]. A boat with no such spec gets none.
 */
export function strings(S, rail = []) {
  if (!S?.main) return [];
  const [ny, ns] = S.main.neck, [hy, hs] = S.main.head, jib = S.headsails?.[0], F = S.fit || {}, top = hy + 0.25, out = [], sAt = (y) => mix(ns, hs, (y - ny) / (hy - ny)) + 0.1;
  /** Wound round a spar or a furled sail, from a to b ([y, s]), in turns `every` metres apart. */
  const wind = (a, b, r, every) => { const n = Math.max(2, Math.round((b[0] - a[0]) / every)) * 10; return Array.from({ length: n + 1 }, (_, i) => { const w = (i / 10) * 2 * Math.PI; return [r * Math.cos(w), mix(a[0], b[0], i / n), mix(a[1], b[1], i / n) + 1.25 * r * Math.sin(w)]; }); };
  out.push({ path: wind([ny, sAt(ny)], [top, sAt(top)], 0.07 + hy * 0.01, 0.9), warm: true });
  if (jib) out.push({ path: wind([jib.tack[0] + 0.3, jib.tack[1]], jib.head, 0.05 + hy * 0.006, 1.4) });
  // the shrouds leave the mast well up it and land on the chainplates
  const c = F.shroud || (S.mono ? [0.93, 1.5, 4.4] : [S.hull.c * 1.12, S.hull.deck + 0.6, ns - 1.7]), sy = mix(ny, hy, 0.86);
  for (const sd of [-1, 1]) out.push({ path: [[sd * 0.1, sy, sAt(sy) - 0.1], [sd * c[0], c[1], c[2]]] });
  // and from the masthead aft to the stern: one to each hull of a catamaran, one to each quarter of a monohull
  const q = S.mono ? Math.min(1.5, c[0] * 0.8) : S.hull.c, deck = S.hull.deck ?? 1;
  for (const sd of [-1, 1]) out.push({ path: [[0, top, hs - 0.15], [sd * q, deck + 0.5, 0.15]], sag: 0.5 });
  for (const sd of [-1, 1]) if (rail.length > 1) out.push({ path: rail.map(([s, w]) => [sd * w, deck + (S.lwl > 6 ? 0.6 : 0.04), s]) });   // along the lifelines, or a dinghy's gunwale
  return out;
}

/** The bulbs of a boat's strings, about GAP apart, and a star at the masthead: { at, col, size }. */
export function bulbs(S, rail) {
  const list = []; let k = 0;
  for (const { path, warm, sag = 0 } of strings(S, rail)) {
    const lens = path.slice(1).map((p, i) => Math.hypot(...p.map((x, j) => x - path[i][j]))), all = lens.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(all / GAP));
    for (let i = 0, seg = 0, done = 0; i <= n; i++) {
      const d = (all * i) / n; while (seg < lens.length - 1 && d > done + lens[seg]) done += lens[seg++];
      const f = lens[seg] ? Math.min(1, (d - done) / lens[seg]) : 0, [t, y, s] = path[seg].map((a, j) => mix(a, path[seg + 1][j], f)), u = i / n;
      list.push({ at: [t, y - sag * 4 * u * (1 - u), -s], col: warm ? WARM : BULBS[k++ % BULBS.length], size: warm ? 0.22 : 0.26 });
    }
  }
  if (list.length) list.push({ at: [0, S.main.head[0] + 0.75, -S.main.head[1]], col: [1, 0.86, 0.45], size: 1.3 });
  return list;
}

/** What a boat sails on: a boat of this repository's from specs.js, one of another fleet's or from git with her entry in the list. */
const specOf = (b) => SAILING[b.id] || b.sailing || BOATS.find((e) => e.id === b.id)?.sailing;

/** The edge of a boat's deck, read off her model: [[s, half breadth], ...] every half metre. */
function railOf(group, S) {
  const n = Math.floor((S.lwl - 0.6) / 0.5), out = new Float32Array(n + 1), y0 = S.hull.deck ?? 1;
  for (const m of group.children) {
    const p = m.geometry?.attributes.position; if (!p || !m.material || m.name === 'nav') continue;
    for (let i = 0; i < p.count; i++) { const k = Math.round((-p.getZ(i) - 0.5) / 0.5), y = p.getY(i); if (k >= 0 && k <= n && y > y0 - 0.5 && y < y0 + 0.15) out[k] = Math.max(out[k], Math.abs(p.getX(i))); }
  }
  return [...out].map((w, k) => [0.5 + k * 0.5, w - 0.08]).filter(([, w]) => w > 0.15);
}

export class Holiday {
  constructor(app, small) {
    const { scene, env } = app, u = (this.u = { uTime: { value: 0 }, uTall: { value: 900 } });
    this.app = app; this.small = small; this.on = { christmas: false, fireworks: false }; this.t = 0; this.strung = new Map(); this.roofs = new Map();
    this.bulb = new THREE.ShaderMaterial({ vertexShader: BULB, fragmentShader: GLOW, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.lights = new THREE.Group(); this.lights.name = 'christmas-lights'; app.fleet.group.add(this.lights);   // slides along, and shrinks, with the boats

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ vertexShader: DOME, fragmentShader: NIGHT, side: THREE.BackSide, depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color(0x0a1530) }, uLow: { value: new THREE.Color(0x30466c) }, uFlash: { value: new THREE.Color(0) }, uStars: { value: 1 } } }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -5; this.dome.visible = false; scene.add(this.dome);

    this.snow = new Rain(scene, small); this.toBoat = new THREE.Matrix4(); this.sky = { is: { rain: 0, snow: 0 }, u: { uLit: { value: new THREE.Vector3(0.5, 0.54, 0.62) } } };

    // the fireworks: a few shells, used over and over
    const sparks = new Float32Array(SHELLS * SPARKS * 4), shell = new Float32Array(SHELLS * SPARKS);
    for (let i = 0; i < SHELLS * SPARKS; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z), k = 0.82 + 0.18 * Math.random(); sparks.set([r * Math.cos(a) * k, z * k, r * Math.sin(a) * k, Math.random()], i * 4); shell[i] = Math.floor(i / SPARKS); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SHELLS * SPARKS * 3), 3)); g.setAttribute('spark', new THREE.BufferAttribute(sparks, 4)); g.setAttribute('shell', new THREE.BufferAttribute(shell, 1));
    const V = (C) => ({ value: Array.from({ length: SHELLS }, () => new C()) }); this.shells = { uAt: V(THREE.Vector4), uHow: V(THREE.Vector4), uCol: V(THREE.Vector3) };
    this.burst = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SPARK, fragmentShader: GLOW, uniforms: { ...u, ...this.shells }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.burst.frustumCulled = false; this.burst.renderOrder = 6; this.burst.visible = false; this.burst.name = 'fireworks'; scene.add(this.burst);

    // a warm light that goes round with a visitor who is aboard, so that the cabins are not left dark
    this.lamp = new THREE.PointLight(0xffd9a0, 0, 7, 1.5); this.lamp.visible = false; scene.add(this.lamp);

    const o = env.ocean.material.uniforms; this.day = { light: env.light.intensity, tint: env.light.color.clone(), hemi: env.hemi.intensity, hemiTint: env.hemi.color.clone(), amb: scene.environmentIntensity, deep: o.uDeep.value.clone(), sky: o.uSky.value.clone(), low: o.uHorizon.value.clone() };
    this.glass = new Map();                       // windows painted with daylight, and how bright they were
  }

  /** Show what is asked for: { christmas, fireworks }. With neither it is afternoon again. */
  set({ christmas, fireworks }) {
    if (fireworks && !this.on.fireworks) { this.next = this.t + 0.4; for (const a of this.shells.uAt.value) a.w = -1e3; }
    this.on = { christmas, fireworks }; const night = christmas || fireworks;
    this.dome.visible = night; this.app.env.sky.visible = !night; this.lights.visible = christmas; this.burst.visible = fireworks; this.lamp.visible = night; this.night = night;
    if (!christmas) this.snow.flakes.visible = false;
    this._dusk(0, null);
    if (!night) { for (const [m, k] of this.glass) m.emissiveIntensity = k; this.glass.clear(); }
    this.app.renderer.shadowMap.needsUpdate = true;
  }

  /** The light of the hour; a burst lights the sky, the sea and the boat for a moment. */
  _dusk(flash, col) {
    const { env, scene } = this.app, D = this.day, n = this.night, o = env.ocean.material.uniforms, F = this.dome.material.uniforms;
    env.light.intensity = n ? 0.8 : D.light; env.hemi.intensity = n ? 0.42 + flash * 0.9 : D.hemi; scene.environmentIntensity = n ? 0.09 : D.amb; o.uGlint.value = n ? 0.12 : 1;
    if (n) { env.light.color.setHex(0xa9c2ff); env.hemi.color.setHex(0xb4c8f0); o.uDeep.value.setHex(0x020812); o.uSky.value.copy(F.uTop.value); o.uHorizon.value.copy(F.uLow.value); }
    else { env.light.color.copy(D.tint); env.hemi.color.copy(D.hemiTint); o.uDeep.value.copy(D.deep); o.uSky.value.copy(D.sky); o.uHorizon.value.copy(D.low); }
    F.uFlash.value.setRGB(0, 0, 0);
    if (n && col && flash > 0.002) { F.uFlash.value.setRGB(col.x * flash * 0.2, col.y * flash * 0.2, col.z * flash * 0.2); o.uSky.value.add(F.uFlash.value).add(F.uFlash.value); env.hemi.color.lerp(_c.setRGB(col.x, col.y, col.z), flash * 0.6); }
  }

  /** String up every boat that has been built, and dim her painted daylight. */
  _rig() {
    for (const [b, m] of this.strung) if (!this.app.fleet.boats.includes(b)) { this.lights.remove(m); m.geometry.dispose(); this.strung.delete(b); }      // taken out of her berth, or rebuilt in the customizer
    for (const b of this.app.fleet.boats) {
      if (!this.strung.has(b)) {
        const S = specOf(b), list = bulbs(S, S && railOf(b.group, S)), g = new THREE.BufferGeometry(), put = (k, n, f) => g.setAttribute(k, new THREE.Float32BufferAttribute(list.flatMap(f), n));
        put('position', 3, (l) => l.at); put('tint', 3, (l) => l.col); put('bulb', 2, (l) => [l.size, Math.random()]);
        const m = new THREE.Points(g, this.bulb); m.frustumCulled = false; m.renderOrder = 6; this.lights.add(m); this.strung.set(b, m);
      }
      const s = this.strung.get(b); s.visible = b.group.visible; s.position.copy(b.group.position); s.quaternion.copy(b.group.quaternion);
      if (!b.dusk) { b.dusk = []; b.group.traverse((m) => { if (/daylight/.test(m.material?.name)) b.dusk.push(m.material); }); }
      for (const m of b.dusk) if (!this.glass.has(m)) { this.glass.set(m, m.emissiveIntensity); m.emissiveIntensity = 0.02; }
    }
  }

  /** Send up the next shell, somewhere off in the direction the visitor is facing. */
  _launch() {
    const { camera } = this.app, A = this.shells.uAt.value, i = A.findIndex((a, k) => this.t - a.w > this.shells.uHow.value[k].y + 0.1); this.next = this.t + (Math.random() < 0.25 ? 0.2 : 0.5 + Math.random() * 1.2);
    if (i < 0) return;
    camera.getWorldPosition(_p); camera.getWorldDirection(_d); const a = Math.atan2(_d.x, -_d.z) + (Math.random() - 0.5) * 1.5, far = 260 + Math.random() * 190, willow = Math.random() < 0.28, col = BULBS[Math.floor(Math.random() * BULBS.length)];
    A[i].set(_p.x + far * Math.sin(a), 75 + Math.random() * 95, _p.z - far * Math.cos(a), this.t + 1.9);
    this.shells.uHow.value[i].set(willow ? 52 : 30 + Math.random() * 26, willow ? 4.2 : 2.6, willow ? 2.6 : 1.5, willow ? 1 : 0); this.shells.uCol.value[i].set(...(willow ? [1, 0.75, 0.35] : col));
  }

  update(dt, walking) {
    if (!this.night) return;
    const { app, u } = this, XR = app.renderer.xr, layer = XR.isPresenting && XR.getBaseLayer?.(), tall = layer ? layer.textureHeight || layer.framebufferHeight || 1800 : app.renderer.domElement.height;
    this.t += dt; u.uTime.value = this.t; u.uTall.value = tall; this._rig();
    this.lamp.intensity = walking ? 2.6 : 0; if (walking) { app.camera.getWorldPosition(this.lamp.position); this.lamp.position.y += 0.25; }
    if (this.on.christmas) {
      const b = app.boat; this.sky.is.snow = this.on.fireworks ? 0.7 : 1.6; this.toBoat.copy(b.group.matrixWorld).invert();
      this.snow.update(dt, this.sky, WIND, STILL, this.toBoat, () => { if (!this.roofs.has(b)) this.roofs.set(b, roofMap(b.group, new Set([b.navMesh]))); return this.roofs.get(b); }, tall);
    }
    if (this.on.fireworks) {
      if (this.t > this.next) this._launch();
      let flash = 0, col = null; this.shells.uAt.value.forEach((a, i) => { const s = this.t - a.w, k = s < 0 ? 0 : Math.exp(-s * 2.2); if (k > flash) { flash = k; col = this.shells.uCol.value[i]; } });
      this._dusk(flash, col);
    }
  }
}
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Color(), WIND = [0.9, 0, -0.5], STILL = [0, 0, 0];
