// What the sea life of life.js looks like. Each kind is one mesh drawn many times over, in two goes: what is out of
// the water like anything else, and what is under it seen through the surface, dimmer and bluer the deeper it is.
// The sea itself is opaque. So the second go draws only what lies behind the sea's surface, and blends it over the water.

import * as THREE from 'three';
import { AIR } from './sky.js';
import { KINDS } from './life.js';
import { Shape as Lofts, BUILD, MOST, LONG, SWAY, SPAN, DEEP, CALM, HERD, FISH, BLOOM, PLAIN } from './creature-shapes.js';

/** A mesh of a shape (creature-shapes.js). */
const mesh = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(s.c, 3)); g.setIndex(s.i); g.computeVertexNormals(); return g; };
/** Collects lofts, as creature-shapes.js has it, and makes a mesh of them. */
export class Shape extends Lofts { make() { return mesh(this); } }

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
    if (this.kinds[kind]) return this.kinds[kind]; const n = MOST[kind], g = mesh(BUILD[kind]()), at = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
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
