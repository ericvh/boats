// The sky and the light: sun, moon and stars where they really are, dusk and dawn, clouds, fog and lightning.
// One set of uniforms feeds the dome, the sea's reflections and the light on the boat, so they always agree.
// What the light is at any moment is worked out in daylight.js, which draws nothing and which the native app runs too; this draws it.

import * as THREE from 'three';
import { BOX } from './skybox.js';
import { stars } from './heavens.js';
import { Daylight, SKIES, CALM, TILE, BASE, NT, cloudPattern } from './daylight.js';

export { SKIES, CALM };

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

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

function cloudTexture(data) { const n = NT;
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}


export class Sky extends Daylight {
  constructor(renderer, scene, env, light) {
    super(); Object.assign(this, { renderer, scene, env, small: light }); scene.remove(env.sky); this.hemi = scene.children.find((o) => o.isHemisphereLight);
    const V = () => ({ value: new THREE.Vector3() }), N = (v = 0) => ({ value: v });
    this.u = { uSunDir: V(), uSky: V(), uHorizon: V(), uGlow: V(), uFogCol: V(), uFogK: N(), uClouds: { value: cloudTexture(cloudPattern()) }, uDrift: { value: new THREE.Vector4() }, uCover: N(), uHigh: N(), uMoonDir: V(), uSunDisc: V(), uMoonCol: V(), uCloudLit: V(), uCloudShade: V(), uMilky: V(), uCore: V(), uBolt: V(), uStars: N(), uFlash: N(), uTime: N(), uPx: N(1),
      uLight: { value: env.sun }, uLightCol: V(), uLit: V(), uSkySea: V(), uFog: { value: new THREE.Vector2(500, 4600) }, uBox: { value: null }, uBoxOn: N() };
    const dome = (disc, gain, frag = DOME_FRAG) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), new THREE.ShaderMaterial({ vertexShader: DOME_VERT, fragmentShader: frag, uniforms: { ...this.u, uDisc: N(disc), uGain: N(gain) }, side: THREE.BackSide, depthWrite: false, depthTest: disc > 0 })); m.frustumCulled = false; return m; };
    this.dome = dome(1, 1); this.dome.name = 'sky'; this.dome.renderOrder = 1; scene.add(this.dome);               // after the solid things, so that hidden sky costs nothing
    const list = stars(light ? 900 : 1500), g = new THREE.BufferGeometry(), col = (w) => (w > 0 ? [1, 1 - 0.25 * w, 1 - 0.5 * w] : [1 + 0.35 * w, 1 + 0.15 * w, 1]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((s) => s.v), 3)); g.setAttribute('star', new THREE.Float32BufferAttribute(list.flatMap((s, i) => [clamp(1.15 * Math.pow(10, -0.22 * (s.mag - 0.3)), 0.07, 1.9), (i * 0.618) % 1]), 2)); g.setAttribute('tint', new THREE.Float32BufferAttribute(list.flatMap((s) => col(s.warm)), 3));
    this.turn = new THREE.Matrix3(); this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: { ...this.u, uTurn: { value: this.turn } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.stars.frustumCulled = false; this.stars.renderOrder = 1.5; this.stars.name = 'stars'; scene.add(this.stars);
    this.inner = new THREE.Scene(); this.inner.add(dome(0, 2.1)); this.box = null; this.pmrem = new THREE.PMREMGenerator(renderer); this.age = 99; this.seen = null;
  }

  /** Show a picture in place of the drawn sky (skybox.js), its sun standing still, or null for the drawn one again. */
  setBox(box) {
    if (box && !this.boxDome) { const make = (disc, gain) => { const m = this.dome.clone(); m.material = new THREE.ShaderMaterial({ vertexShader: DOME_VERT, fragmentShader: BOX_FRAG, uniforms: { ...this.u, uDisc: { value: disc }, uGain: { value: gain } }, side: THREE.BackSide, depthWrite: false, depthTest: disc > 0 }); m.name = 'skybox'; return m; }; this.scene.add((this.boxDome = make(1, 1))); this.inner.add((this.boxInner = make(0, 2.1))); }
    this.box = box; this.u.uBox.value = box?.tex || null; this.u.uBoxOn.value = box ? 1 : 0; this.dome.visible = this.inner.children[0].visible = !box; if (this.boxDome) this.boxDome.visible = this.boxInner.visible = !!box;
    this.seen = null; this.age = 99; this.shade = 0;
  }

  /** t: unix seconds; from, tws: the wind; moved: how far the boat has gone since the last call (x, z). */
  update(dt, t, lat, lon, from, tws, moved) {
    const u = this.u, B = this.box, N = this.light(dt, t, lat, lon, from, tws, moved, B);
    this.env.sun.set(...N.dir); const L = this.env.light; L.intensity = N.power; L.color.setRGB(...N.col); u.uLightCol.value.set(...N.lightCol);
    u.uHorizon.value.set(...N.horizon); u.uSky.value.set(...N.zenith); u.uGlow.value.set(...N.glow); u.uCloudLit.value.set(...N.cloudLit); u.uCloudShade.value.set(...N.cloudShade); u.uSkySea.value.set(...N.skySea);
    u.uLit.value.set(...N.lit); this.hemi.intensity = N.hemi; this.hemi.color.setRGB(...N.hemiCol);
    u.uSunDir.value.set(...N.sun); u.uMoonDir.value.set(...N.moon); u.uSunDisc.value.set(...N.sunDisc); u.uMoonCol.value.set(...N.moonCol); u.uStars.value = N.stars; u.uCover.value = N.cover; u.uHigh.value = N.high; u.uTime.value = this.clock; u.uDrift.value.set(...this.adrift, ...this.aloft);
    this.turn.set(...N.turn.flat()); u.uMilky.value.set(...N.milky); u.uCore.value.set(...N.core); this.stars.visible = !B && N.stars > 0.01; u.uFlash.value = N.flash; if (N.struck) u.uBolt.value.set(...N.bolt);
    u.uFogK.value = this.fogK; u.uFogCol.value.set(...N.fogCol); u.uFog.value.set(...N.fog); const F = this.scene.fog; F.near = N.fog[0]; F.far = N.fog[1]; F.color.setRGB(...N.fogFar);
    this.renderer.toneMappingExposure = N.exposure;

    // light from all round, redrawn only when it has changed enough to notice
    this.age += dt; const now = N.mark, far = this.seen ? Math.max(...now.map((x, i) => Math.abs(x - this.seen[i]))) : 99;
    if (far > 1 && (this.age > (this.small ? 6 : 2) || !this.seen)) { this.age = 0; this.seen = now; this.relight(); }
  }

  relight() {
    const R = this.renderer, xr = R.xr.enabled, fl = this.u.uFlash.value; R.xr.enabled = false; this.u.uFlash.value = 0; const old = this.map, tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping;
    this.map = this.pmrem.fromScene(this.inner, 0, 0.1, 10); this.scene.environment = this.map.texture; old?.dispose(); R.toneMapping = tm; R.xr.enabled = xr; this.u.uFlash.value = fl;
  }
}
