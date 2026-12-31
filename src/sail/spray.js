// What you see of the water in wet.js: spray thrown up by the bows, seas washing over the decks, the cockpit
// filling, and water over the cabin sole. Nothing here changes how the boat sails.

import * as THREE from 'three';
import { MAP } from './sea.js';
import { BINS } from './wet.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), N = BINS * 2, rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const AT = `vec2((b.x - ${MAP.t0.toFixed(1)}) / ${MAP.w.toFixed(1)}, (-b.z - ${MAP.s0.toFixed(1)}) / ${MAP.h.toFixed(1)})`;
const END = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`;

/** Four sprites in one picture: three scatters of drops, and a soft puff of mist. */
function sprites(n = 128) {
  const d = new Uint8Array(n * n * 4), h = n / 2, put = (cx, cy, r, a, ox, oy) => { for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(h - 1, cx + r); x++) { const q = 1 - Math.hypot(x - cx, y - cy) / r; if (q > 0) { const i = ((y + oy) * n + x + ox) * 4; d[i + 3] = Math.min(255, d[i + 3] + 255 * a * Math.min(1, q * 1.6)); } } };
  for (let i = 0; i < n * n; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255;
  for (const [ox, oy] of [[0, 0], [h, 0], [0, h]]) for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, r = Math.pow(Math.random(), 0.8) * h * 0.42; put(h / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1.1 + 3.4 * Math.random() ** 3, 0.45 + 0.5 * Math.random(), ox, oy); }
  for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const q = clamp(1 - Math.hypot(x - h / 2, y - h / 2) / (h * 0.48), 0, 1); d[((y + h) * n + x + h) * 4 + 3] = 150 * q * q; }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export class Spray {
  constructor(scene, sea, small) {
    const n = (this.n = small ? 1200 : 4200), g = new THREE.BufferGeometry(); this.small = small; this.next = 0; this.live = 0;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.age = new Float32Array(n).fill(9); this.life = new Float32Array(n).fill(1); this.big = new Float32Array(n); this.kind = new Float32Array(n); this.low = new Float32Array(n); this.look = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('look', new THREE.BufferAttribute(this.look, 3).setUsage(THREE.DynamicDrawUsage));      // look: size in metres, how solid, which sprite
    this.u = { uLit: sea.u.uLit, uToBoat: { value: new THREE.Matrix4() }, uRoof: { value: null }, uTall: { value: 900 }, uMap: { value: sprites() }, uRipple: sea.u.uRipple };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `attribute vec3 look; uniform mat4 uToBoat; uniform sampler2D uRoof; uniform float uTall; varying float vA, vK;
        void main() { vec4 b = uToBoat * vec4(position, 1.0); vec2 m = ${AT}; vA = look.y; vK = look.z;
          vec4 e = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * e; float d = max(0.05, -e.z); vA *= smoothstep(0.25, 1.1, d);      // nothing right in the eyes
          gl_PointSize = min(0.5 * uTall, look.x * projectionMatrix[1][1] * 0.5 * uTall / d);
          if (look.y <= 0.0 || (m.x > 0.0 && m.x < 1.0 && m.y > 0.0 && m.y < 1.0 && b.y < texture2D(uRoof, m).r)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,      // gone once it meets the deck or a roof
      fragmentShader: /* glsl */ `uniform sampler2D uMap; uniform vec3 uLit; varying float vA, vK;
        void main() { vec2 c = gl_PointCoord; if (mod(vK, 8.0) >= 4.0) c.x = 1.0 - c.x; float k = mod(vK, 4.0); float a = texture2D(uMap, (c + vec2(mod(k, 2.0), floor(k / 2.0))) * 0.5).a * vA; if (a < 0.01) discard;
          gl_FragColor = vec4(uLit * vec3(0.9, 0.94, 0.96), a);${END} }` }));
    this.points.name = 'spray'; this.points.frustumCulled = false; this.points.renderOrder = 6; scene.add(this.points);
    this.was = null; this.owed = new Float32Array(N); this.time = 0;
  }

  /** A new boat: her decks are measured the first time they get wet. */
  board(model, boat, roof) { this.model = model; this.boat = boat; this.roof = roof; this.was = null; this.age.fill(9); }

  _one(x, y, z, vx, vy, vz, size, life, mist, low) {
    const i = this.next; this.next = (i + 1) % this.n; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3);
    this.age[i] = 0; this.life[i] = life; this.big[i] = size; this.kind[i] = mist ? 3 : Math.floor(Math.random() * 3) + (Math.random() < 0.5 ? 4 : 0); this.low[i] = low;
  }

  _throw(dt, wind) {
    const b = this.boat, S = b.spec, kg = S.kg, go = b.toWorld(...b.v), scale = clamp(S.lwl / 13, 0.4, 1.1), much = this.small ? 0.4 : 1;
    b.wet.edge.forEach((e, i) => {
      const p = e.spray, g = clamp(e.green / 0.5, 0, 1); if (p < 0.03 && g < 0.03) { this.owed[i] = 0; return; }
      this.owed[i] += dt * much * (p * 900 + g * 420) * (0.5 + 0.5 * scale); let n = Math.min(90, Math.floor(this.owed[i])); this.owed[i] -= n;
      const sea = e.over + e.y, cat = !S.mono, half = cat ? e.area / b.wet.ds / 2 : 0;
      while (n-- > 0) {
        const out = cat ? (Math.random() < 0.5 ? -1 : 1) : e.sd, wash = Math.random() * (p + g) > p, s = e.s + rnd(0.5) * b.wet.ds, mist = Math.random() < 0.3;
        const at = b.toWorld(e.x + out * (half + (wash ? -0.2 : 0.08) + rnd(0.1)), Math.min(e.y + 0.1, sea) - kg, b.lcg - s), side = b.toWorld(out, 0, 0), k = wash ? 0.45 * g : p, up = scale * (wash ? 1 + 2.2 * Math.random() : 1.8 + 6.2 * k * Math.pow(Math.random(), 0.7)), off = scale * (wash ? -0.5 + rnd(1) : 0.6 + 3.4 * k * Math.random());
        this._one(at[0], b.p[1] + at[1], at[2], go[0] * 0.75 + side[0] * off + rnd(0.5), up + go[1] * 0.4, go[2] * 0.75 + side[2] * off + rnd(0.5), (mist ? 0.7 + 0.9 * Math.random() : 0.3 + 0.6 * Math.random()) * (0.5 + 0.5 * scale), mist ? 0.9 + Math.random() : 1 + 1.2 * Math.random(), mist, b.p[1] + at[1] - 0.5);
      }
    });
  }

  /** Crests breaking near the boat throw up spray of their own, and the wind takes it. thr: how steep a crest breaks (sea.js breaksAt); the same sum as the sea's foam is laid by. */
  crests(dt, wx, thr) {
    const b = this.boat; if (!b || wx.flat || wx.hs < 0.3 || dt <= 0) return; const W = wx.waves, [rx, rz] = wx.runTo, far = this.small ? 38 : 60, fast = 0.7 * Math.sqrt((9.81 * wx.seas[0].len) / 6.283), big = Math.min(1.5, 0.5 + wx.hs / 3);
    this.tries = (this.tries || 0) + Math.min(0.1, dt) * (this.small ? 500 : 2000); let n = Math.floor(this.tries); this.tries -= n;
    while (n-- > 0) {
      const r = far * Math.sqrt(Math.random()), a = Math.random() * 6.283, dx = r * Math.cos(a), dz = r * Math.sin(a), x = b.p[0] + dx - wx.carried[0], z = b.p[2] + dz - wx.carried[1]; let steep = 0, h = 0;
      for (let i = 0; i < W.length; i++) { const c = W[i]; if (c.a < 1e-4) continue; const co = Math.cos(c.kx * x + c.kz * z - c.w * wx.t + c.phase) * c.a; h += co; steep += co * c.k; }
      if (steep < thr + 0.05 || Math.random() > (steep - thr) * 6) continue;
      for (let k = 0; k < 3; k++) { const mist = k > 0, v = fast * (0.5 + 0.5 * Math.random());
        this._one(dx + rnd(0.7), h + 0.1, dz + rnd(0.7), rx * v + rnd(0.8), big * (mist ? 0.6 + 1.4 * Math.random() : 1.2 + 2.6 * Math.random()), rz * v + rnd(0.8), big * (mist ? 0.9 + 1.3 * Math.random() : 0.35 + 0.5 * Math.random()), mist ? 0.9 + 0.9 * Math.random() : 0.6 + 0.6 * Math.random(), mist, h - 1.2); }
    }
  }

  /** wind: over the ground where the boat is; tall: pixels from top to bottom. */
  update(dt, wind, toBoat, tall) {
    const b = this.boat; if (!b || dt <= 0) return; this.time += dt;
    const W = b.wet, wet = W.slam > 0.02 || W.deck > 0.001 || W.well.v > 0.002; if (wet && !this.u.uRoof.value) this.u.uRoof.value = this.roof();
    if (this.was) { const dx = b.p[0] - this.was[0], dz = b.p[2] - this.was[2]; if (Math.hypot(dx, dz) > 30) this.age.fill(9); for (let i = 0; i < this.n; i++) { this.p[i * 3] -= dx; this.p[i * 3 + 2] -= dz; } } this.was = [...b.p];      // the scene travels with the boat
    if (this.u.uRoof.value) this._throw(dt, wind);
    let live = 0; const { p, v, age, life, look } = this;
    for (let i = 0; i < this.n; i++) {
      const a = (age[i] += dt) / life[i], j = i * 3; if (a >= 1 || (p[j + 1] < this.low[i] && v[j + 1] < 0)) { age[i] = 99; look[j + 1] = 0; continue; } live++;
      const mist = this.kind[i] === 3, drag = Math.min(1, dt * (mist ? 2.2 : 0.55)); v[j] += (wind[0] - v[j]) * drag; v[j + 2] += (wind[2] - v[j + 2]) * drag; v[j + 1] -= (mist ? 4.5 : 9.6) * dt + v[j + 1] * drag * 0.5;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      look[j] = this.big[i] * (1 + (mist ? 1.8 : 0.8) * a); look[j + 1] = (mist ? 0.4 : 0.85) * Math.min(1, a * 10) * (1 - a) ** (mist ? 1.3 : 0.7); look[j + 2] = this.kind[i];
    }
    this.points.visible = live > 0; if (live || this.live) { this.points.geometry.attributes.position.needsUpdate = this.points.geometry.attributes.look.needsUpdate = true; } this.live = live;
    this.u.uToBoat.value.copy(toBoat); this.u.uTall.value = tall;
    this._decks(wet); this._cabin();
  }

  /** A sheet laid over the decks and cockpit, as high as the water stands there. */
  _decks(wet) {
    const b = this.boat, W = b.wet, M = this.model; if (wet && !M.film) M.film = this._film(); const f = M.film; if (!f) return;
    const u = f.material.uniforms; f.visible = wet; if (!wet) return;
    W.edge.forEach((e, i) => { const d = u.uDepth.value; d[i] += (clamp(e.v / e.area, 0, 0.22) - d[i]) * 0.35; u.uFoam.value[i] += (clamp(e.green * 2 + e.spray * 0.7, 0, 1) - u.uFoam.value[i]) * (e.green > 0 ? 0.4 : 0.02); });
    const R = b.R; u.uUp.value.set(R[3], Math.max(0.3, R[4]), R[5]); u.uPool.value = W.well.v > 0.004 ? f.sole + W.well.v / W.well.area : -9; u.uTime.value = this.time;
  }

  _film() {
    const b = this.boat, S = b.spec, tex = this.u.uRoof.value, D = tex.image.data, { t0, s0, w, h, nx, ny } = MAP, H = (t, s) => { const x = Math.round(((t - t0) / w) * nx - 0.5), y = Math.round(((s - s0) / h) * ny - 0.5); return x < 0 || y < 0 || x >= nx || y >= ny ? -9 : THREE.DataUtils.fromHalfFloat(D[y * nx + x]); };
    const W = b.wet, wide = S.mono ? W.beam + 0.15 : S.hull.c + 1.4, step = this.small ? 0.17 : 0.1, a = Math.ceil((2 * wide) / step), c = Math.ceil((W.s1 - W.s0 + 0.6) / step), pos = [], idx = [];
    for (let j = 0; j <= c; j++) for (let i = 0; i <= a; i++) { const t = -wide + i * step, s = W.s0 - 0.3 + j * step; pos.push(t, H(t, s), -s); }
    const mid = (list, f) => list.sort((x, y) => x - y)[Math.floor(list.length * f)], cp = this.model.places.find((p) => p.id === 'cockpit');
    const L = []; const well = { x: 0.45 * W.beam, s0: 0.04 * S.lwl, s1: (S.mono ? 0.4 : 0.28) * S.lwl }; for (let s = well.s0; s < well.s1; s += 0.06) for (let t = -well.x; t <= well.x; t += 0.06) { const y = H(t, s); if (y > 0 && y < S.hull.deck - 0.1) L.push(y); }
    const sole = cp && cp.y < S.hull.deck - 0.1 ? cp.y : L.length > 20 ? mid(L, 0.3) : S.hull.deck * 0.45;
    for (let j = 0; j < c; j++) for (let i = 0; i < a; i++) { const k = j * (a + 1) + i, q = [k, k + 1, k + a + 1, k + a + 2], ys = q.map((m) => pos[m * 3 + 1]), lo = Math.min(...ys), hi = Math.max(...ys); if (lo < sole - 0.15 || hi > S.hull.deck + 1 || hi - lo > 0.6) continue; idx.push(q[0], q[1], q[2], q[1], q[3], q[2]); }      // not down an open hatch or the topsides
    const deck = W.edge.map((e) => { const L = []; for (let j = 0; j < 12; j++) for (const k of S.mono ? [0.1, 0.18, 0.26, 0.34] : [-0.3, -0.15, 0, 0.15, 0.3]) { const y = H(e.x - (S.mono ? e.sd * k : k), e.s + ((j + 0.5) / 12 - 0.5) * W.ds); if (y > 0.2 * S.hull.deck && y < S.hull.deck + 0.7) L.push(y); } return L.length ? mid(L, 0.35) : S.hull.deck; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uLit: this.u.uLit, uRipple: this.u.uRipple, uDepth: { value: new Array(N).fill(0) }, uFoam: { value: new Array(N).fill(0) }, uDeckY: { value: deck }, uPool: { value: -9 }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uWell: { value: new THREE.Vector3(well.x * 1.25, well.s0 - 0.4, well.s1) } },
      vertexShader: /* glsl */ `uniform float uDepth[${N}], uFoam[${N}], uDeckY[${N}], uPool; uniform vec3 uUp, uWell; varying vec3 vP, vW; varying float vDeep, vFoam, vOver, vPool;
        void main() { float s = -position.z, k = clamp((s - ${W.s0.toFixed(3)}) / ${W.ds.toFixed(3)} - 0.5, 0.0, ${(BINS - 1).toFixed(1)}), f = fract(k), st = smoothstep(${S.mono ? '-0.4, 0.4' : '-0.1, 0.1'}, position.x), d = 0.0, o = 0.0, y = 0.0;
          for (int i = 0; i < ${BINS}; i++) { float w = max(0.0, 1.0 - abs(float(i) - k)); d += w * mix(uDepth[i], uDepth[i + ${BINS}], st); o += w * mix(uFoam[i], uFoam[i + ${BINS}], st); y += w * mix(uDeckY[i], uDeckY[i + ${BINS}], st); }
          vec3 q = position; float level = y + d, h = q.y; vDeep = d; vFoam = o; vOver = h - level; q.y = max(h + 0.012, min(level, h + d + 0.03)); vPool = 0.0;
          if (uPool > -5.0 && abs(q.x) < uWell.x && s > uWell.y && s < uWell.z) { float pool = uPool - (uUp.x * q.x + uUp.z * (q.z + 0.5 * (uWell.y + uWell.z))) / uUp.y; if (pool > h && h < y - 0.08) { q.y = pool; vPool = min(1.0, (pool - h) * 14.0); } }
          vP = q; vec4 w4 = modelMatrix * vec4(q, 1.0); vW = w4.xyz; gl_Position = projectionMatrix * viewMatrix * w4; }`,
      fragmentShader: /* glsl */ `uniform sampler2D uRipple; uniform vec3 uLit, uUp; uniform float uTime; varying vec3 vP, vW; varying float vDeep, vFoam, vOver, vPool;
        void main() { vec2 run = vec2(-uUp.x * 1.6, 1.1) * uTime, p = vec2(vP.x, vP.z);       // it streams aft and to the low side
          vec4 a = texture2D(uRipple, (p - run) / 1.3), b = texture2D(uRipple, (p.yx - run.yx * 0.7) / 2.9);
          float wet = smoothstep(0.0015, 0.03, vDeep) * smoothstep(0.32, 0.02, vOver), lace = a.z * 0.6 + b.z * 0.4, cover = clamp(vFoam * 0.8 + vDeep * 4.0, 0.0, 1.0) * wet;
          float foam = cover * smoothstep(0.75 - cover * 0.7, 1.05 - cover * 0.6, lace + cover * 0.1); foam = max(foam, vPool * 0.35 * smoothstep(0.62, 0.95, a.z) );
          vec3 v = normalize(cameraPosition - vW); float shine = pow(1.0 - max(0.0, v.y), 4.0) * 0.5, clear = max(wet * (0.16 + min(0.4, vDeep * 4.0)), vPool * 0.62);
          vec3 water = uLit * mix(vec3(0.16, 0.3, 0.31), vec3(0.7, 0.78, 0.84), clamp(shine + (a.x - 0.5) * 0.35, 0.0, 1.0)); float al = clamp(clear + foam * 0.9, 0.0, 0.95); if (al < 0.01) discard;
          gl_FragColor = vec4(mix(water, uLit * vec3(0.88, 0.92, 0.94), clamp(foam * 1.2, 0.0, 1.0)), al);${END} }` }));
    m.name = 'deck water'; m.renderOrder = 4; m.frustumCulled = false; m.raycast = () => {}; m.sole = sole; this.model.group.add(m); return m;
  }

  /** Water over the cabin sole, once there is more than the bilge holds. It lies level while she heels. */
  _cabin() {
    const b = this.boat, W = b.wet, M = this.model, vol = W.below - 0.04 * W.most; if (vol <= 0 && !M.bilge) return; M.bilge ||= this._sole();
    const R = b.R, tilt = clamp(-R[3] / Math.max(0.3, R[4]), -1.2, 1.2), slope = Math.abs(tilt) + 1e-4, trim = clamp(-R[5] / Math.max(0.3, R[4]), -0.4, 0.4);
    for (const m of M.bilge) { m.visible = vol > 0; if (!m.visible) continue; const A = vol / M.bilge.length / m.long, w = m.wide, low = A < (slope * w * w) / 2 ? Math.sqrt(2 * A * slope) : A / w + (slope * w) / 2;
      m.position.y = m.sole + low - (slope * w) / 2 + 0.004 * Math.sin(this.time * 2.3 + m.position.x); m.rotation.set(-Math.atan(trim) * 0.15, 0, Math.atan(tilt)); }
  }

  _sole() {
    const b = this.boat, S = b.spec, M = this.model, G = M.group, ray = new THREE.Raycaster(), place = M.places.filter((p) => p.y != null && p.y < 0.2 && !/cockpit|helm|foredeck|bathing|swim/.test(p.id)).sort((x, y) => x.y - y.y)[0], mat = new THREE.MeshStandardMaterial({ color: 0x3c5a58, transparent: true, opacity: 0.62, roughness: 0.06, metalness: 0, depthWrite: false, side: THREE.DoubleSide }); let sole = place ? place.y : -0.1;
    if (place) { const was = G.matrixWorld.clone(); ray.set(new THREE.Vector3(place.t, place.y + 1.1, -place.s).applyMatrix4(was), new THREE.Vector3(0, -1, 0).transformDirection(was)); const h = ray.intersectObject(G, true).find((q) => q.object.visible && !q.object.material.transparent); if (h) { const y = G.worldToLocal(h.point.clone()).y; if (Math.abs(y - sole) < 0.5) sole = y; } }
    return b.hull.sides.map((sd) => {
      const rows = b.hull.stations.filter((q) => q.side === sd && !q.ama && q.s > 0.08 * S.lwl && q.s < 0.93 * S.lwl).map((q) => { const P = q.poly.slice(0, Math.ceil(q.poly.length / 2)); let x = 0; for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i]; if (y0 <= sole && y1 > sole) x = x0 + ((x1 - x0) * (sole - y0)) / (y1 - y0) - q.x; } return [q.s, Math.max(0, x - 0.07)]; }).filter((r) => r[1] > 0.05);
      const pos = [], idx = []; rows.forEach(([s, x], i) => { pos.push(-x, 0, -s, x, 0, -s); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const z = rows.length ? -(rows[0][0] + rows.at(-1)[0]) / 2 : 0; g.translate(0, 0, -z);
      const m = new THREE.Mesh(g, mat); m.position.set(sd * S.hull.c, sole, z); m.sole = sole; m.long = Math.max(1, rows.length * b.hull.ds); m.wide = Math.max(0.2, (2 * rows.reduce((t, r) => t + r[1], 0)) / Math.max(1, rows.length)); m.name = 'bilge water'; m.renderOrder = 3; m.raycast = () => {}; G.add(m); return m;
    });
  }
}
