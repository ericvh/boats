// The hazards, for the native app: the web page's own (src/sail/hazards.js and mild.js say what each does to the water, the wind
// and the hull, in the same sums as everything else), and its own views of them (src/sail/hazards-view.js, pirates-view.js,
// mild-view.js), which run here as they are and are read off for the app to draw (props.js).
//
// What the views do through the page is given them here as far as the app can use it:
//  - the shapes of the water (the great wave, the whirlpool, the rapids, rings of waves) they hand to the sea's shader; here they
//    are kept for Sea.swift's kernel, which has the same shapes (field());
//  - spray and smoke they throw as particles; here those are counted up into bursts for the app (bursts());
//  - sounds are not made yet.

import * as THREE from 'three';
import { HAZARDS, RINGS } from '../../../src/sail/hazards.js';
import { HazardView } from '../../../src/sail/hazards-view.js';
import { Props } from './props.js';

// The one thing the views ask of a web page: a canvas to paint the pirates' flag on (pirates-view.js roger). There is none here, so
// this one keeps only what it was filled with: the black flag is black, without its skull, and the skulls on her sails are left off (props.js).
const paint = () => { const c = { width: 0, height: 0, plain: null, getContext: () => g }, g = new Proxy({}, { get: (t, k) => (k === 'fillRect' ? () => { c.plain ??= t.fillStyle; } : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) }); return c; };
globalThis.document ??= { stub: true, createElement: paint };

const BEDS = ['rapids', 'volcano', 'ice'];       // those that put ground in the water (hazards.js bed)
const u = (value) => ({ value }), quiet = new Proxy(function () {}, { get: (t, k) => (k === 'deep' ? 0 : quiet), set: () => true, apply: () => undefined });

export class Odd {
  /** boat, wx: this sail's. H: the hazards themselves (src/sail/hazards.js), the menu's. say(text, secs, level): the crew's call. wakes: the sea's (src/sail/wake.js). */
  constructor(boat, wx, H, say, wakes) {
    this.H = H; const props = (this.props = new Props()), me = this; wx.odd = H; Object.assign(this, { boat, wx, bursts: [], t: 0 });
    const sky = { uLit: u(new THREE.Vector3(1, 1, 1)), uFog: u(new THREE.Vector2(1e5, 2e5)), uFogCol: u(new THREE.Vector3(0.7, 0.8, 0.9)), uSunDir: u(new THREE.Vector3(0.5, 0.7, 0.3).normalize()), uSky: u(new THREE.Vector3(0.2, 0.4, 0.7)), uHorizon: u(new THREE.Vector3(0.8, 0.86, 0.92)), uGlow: u(new THREE.Vector3(1, 1, 1)), uFogK: u(0), uSkySea: u(new THREE.Vector3(0.1, 0.2, 0.27)) };
    this.sea = { ...sky, uRipple: u(null), uOdd: u(0), uOddT: u(0), uBore: u(new THREE.Vector4()), uWhirl: u(new THREE.Vector4(0, 0, 1, 0)), uRun: u(new THREE.Vector4()), uRunIs: u(new THREE.Vector4(1, 1, 0, 1)), uRing: u(Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, 1))), uRingIs: u(Array.from({ length: RINGS }, () => new THREE.Vector2())) };
    this.model = new THREE.Group();
    this.app = {
      scene: props.root, boat, wx, hazards: H, office: null, player: null, sound: quiet, creatures: { puffs: [] }, sky: { u: sky }, sea: { u: this.sea, wakes: { wakes } }, model: { spec: { name: boat.spec.name || '' }, group: this.model },
      tell: (text, secs, level) => say(text, secs, level), changed() {},
      spray: { _one(x, y, z, vx, vy, vz, size, life, mist) { me._drop(x, y, z, vx, vy, vz, size, life, mist); } },
    };
    this.view = new HazardView(this.app, true);
  }
  get now() { return this.H.now; }

  /** Each step of the physics, before the boat's own (app.js tick). */
  step(dt) { this._ground(); this.H.step(dt, this.boat, this.wx); }

  /** Rocks, ice and a volcano are ground to strike, as on the page (app.js wx.bed): laid over whatever ground there is, the open sea's none included, for as long as they are there. */
  _ground() {
    const wx = this.wx, H = this.H, need = !!H.now && BEDS.includes(H.now.kind), bed = wx.bed;
    if (need && !bed?.odd) { const f = (x, z) => Math.max(bed ? bed(x, z) : -40, H.bed(x, z)); f.odd = true; f.under = bed || null; wx.bed = f; }
    else if (!need && bed?.odd) { if (bed.under) wx.bed = bed.under; else delete wx.bed; }
  }

  /** Each frame: the views move what they have built (app.js place), about the sea's centre (cx, cz), and it is listed for the app. Returns how many things there are to draw (props.items). */
  frame(dt, cx, cz) {
    const b = this.boat, o = b.origin(); this.ox = cx; this.oz = cz; this.t += dt; this.model.position.set(o[0] - cx, o[1] - (b.spec.sink || 0), o[2] - cz); this.model.quaternion.set(...b.q); this.model.updateMatrixWorld(true);
    this.view.update(dt, cx, cz, []); this.app.creatures.puffs.length = 0; this._funnel(); return this.props.list();
  }

  /** The waterspout's funnel is all in a shader on the page (hazards-view.js BUILD.spout): here are the same sums, for a plain grey skin the app can draw. */
  _funnel() {
    const N = this.H.now, U = this.view.funnel, on = N?.kind === 'spout' && U ? U.uOn.value : 0; let F = this.funnel; if (on <= 0.01) { if (F) F.visible = false; return; }
    const n = 46, m = 28;
    if (!F) {
      const idx = []; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * m + i, c = j * m + ((i + 1) % m); idx.push(a, c, a + m, c, c + m, a + m); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * m * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * m * 3), 3)); g.setIndex(idx);
      F = this.funnel = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.28, 0.31), transparent: true, opacity: 0.8, side: THREE.DoubleSide })); this.props.root.add(F);
    }
    const P = F.geometry.attributes.position, A = P.array, T = U.uT.value, R = U.uR.value, sm = (x) => { const t = Math.min(1, Math.max(0, x / 0.35)); return t * t * (3 - 2 * t); }; let k = 0;
    for (let j = 0; j <= n; j++) {
      const h = j / n, lean = sm(h), x0 = (Math.sin(h * 5 + T * 0.35) * 16 + Math.sin(h * 13 - T * 0.6) * 3.5) * lean, z0 = (Math.cos(h * 4 + T * 0.28) * 14 - 14 + 22 * h) * lean, r0 = R * (0.55 + 0.5 * Math.exp(-h * 22) + 1.1 * h + 7.5 * Math.pow(h, 3.2)) * (0.35 + 0.65 * on);
      for (let i = 0; i < m; i++) { const a = (i / m) * 2 * Math.PI, r = r0 * (1 + 0.06 * Math.sin(a * 3 + T * 4 + h * 30)); A[k++] = x0 + Math.sin(a) * r; A[k++] = h * 330; A[k++] = z0 + Math.cos(a) * r; }
    }
    P.needsUpdate = true; F.material.opacity = 0.8 * on; F.visible = true; F.position.set(N.x - this.ox, 0, N.z - this.oz);
  }

  /** The smoke, ash, steam and spindrift the views make, as their own puffs have it (hazards-view.js Smoke): for each, where it is from the sea's centre and how big, and its colour and how solid (none: nothing of it shows). */
  smoke() { const S = this.view.smoke; return S && S.mesh.visible !== false ? { at: S.at.array, tone: S.tone.array } : null; }

  /**
   * The shapes the hazards give the water, as the views have just handed them to the sea (hazards.js FIELD says what each number is), for a
   * sea drawn round (cx, cz): which (0 none, 1 rings only, 2 the great wave, 3 the whirlpool, 4 the rapids), the time, where the views'
   * own origin is from that centre (x, z), then uBore, uWhirl, uRun and uRunIs, four numbers each, each ring's four, and each ring's two and two noughts: thirteen fours.
   */
  field(cx, cz) {
    const S = this.sea, out = [S.uOdd.value, S.uOddT.value, (this.ox || 0) - cx, (this.oz || 0) - cz]; for (const v of [S.uBore, S.uWhirl, S.uRun, S.uRunIs]) out.push(v.value.x, v.value.y, v.value.z, v.value.w);
    for (const r of S.uRing.value) out.push(r.x, r.y, r.z, r.w); for (const r of S.uRingIs.value) out.push(r.x, r.y, 0, 0); return out;
  }

  /** A drop of spray or a wisp of mist the views throw, at a place from their origin. They throw hundreds a second: here they are gathered, a burst for each place in each frame. */
  _drop(x, y, z, vx, vy, vz, size, life, mist) {
    let q = this.bursts.find((p) => !!mist === p.mist && Math.hypot(p.x - x, p.z - z) < p.r + 6); if (!q) { if (this.bursts.length > 11) return; this.bursts.push((q = { mist: !!mist, x, y, z, r: 0, n: 0, v: 0, up: 0, size: 0, life: 0 })); }
    q.r = Math.max(q.r, Math.hypot(q.x - x, q.z - z)); q.n++; q.v += Math.hypot(vx, vz); q.up += vy; q.size += size; q.life += life;
  }
  /** The bursts since this was last asked, eleven numbers each: mist (1) or drops (0), x, y, z from the sea's centre, how far round that, how many drops, how fast out and up (m/s), their size as the page has it, how long they last (s), and 0. */
  spray(cx, cz) { const out = []; for (const q of this.bursts.splice(0)) out.push(q.mist ? 1 : 0, q.x + this.ox - cx, q.y, q.z + this.oz - cz, q.r, q.n, q.v / q.n, q.up / q.n, q.size / q.n, q.life / q.n, 0); return out; }
}
export { HAZARDS };
