// Lights at night: the boat's navigation lights with their proper arcs, cabin and deck lights, lit marks,
// lighthouses on the made-up islands and towns along real shores.
//
// Arcs are those of the collision regulations: sidelights from dead ahead to 22.5 degrees abaft the beam,
// the sternlight over the 135 degrees astern, the steaming light over the 225 degrees ahead.

import * as THREE from 'three';
import { Kit } from '../kit.js';
import { ISLANDS, groundAt } from './chart.js';
import { LAMPS } from './sea.js';

const DEG = Math.PI / 180, RED = [1, 0.06, 0.03], GREEN = [0.03, 1, 0.32], WHITE = [1, 0.93, 0.78], YELLOW = [1, 0.68, 0.08], ALL = [0, 0, -1];
const arc = (from, to) => { const m = ((from + to) / 2) * DEG; return [Math.sin(m), -Math.cos(m), Math.cos(((to - from) / 2) * DEG)]; };   // degrees clockwise from the bow
const PORT = arc(-112.5, 1), STAR = arc(-1, 112.5), STERN = arc(112.5, 247.5), AHEAD = arc(-112.5, 112.5);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4();

const VERT = /* glsl */ `
  attribute vec3 tint, arc; attribute vec3 lamp;   // lamp: size in metres, least size in pixels, strength
  uniform float uTall, uFogFar, uFogK, uGlare; varying vec3 vCol; varying float vCore;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0); vec3 to = cameraPosition - w.xyz; float d = length(to); w.xyz += to / d * min(0.14, d * 0.3);
    vec3 f = mat3(modelMatrix) * vec3(arc.x, 0.0, arc.y); float on = arc.z < -0.9 ? 1.0 : smoothstep(arc.z - 0.045, arc.z + 0.01, dot(normalize(to.xz), normalize(f.xz)));
    gl_Position = projectionMatrix * viewMatrix * w;
    float size = lamp.x * (1.0 + uFogK * 5.0) * projectionMatrix[1][1] * 0.5 * uTall / d, px = max(size, lamp.y * uTall / 900.0); vCore = smoothstep(6.0, 26.0, px);
    vCol = tint * lamp.z * on * uGlare * exp(-d * 2.6 / uFogFar) * (size < lamp.y ? mix(0.35, 1.0, sqrt(size / lamp.y)) : 1.0); gl_PointSize = min(px, 420.0);
    if (lamp.z * on < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const FRAG = /* glsl */ `
  varying vec3 vCol; varying float vCore;
  void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float k = 1.0 - r, c = mix(exp(-r * r * 3.0), exp(-r * r * 90.0), vCore); gl_FragColor = vec4(vCol * (c + 0.26 * vCore * k * k * k) + vec3(0.8) * max(max(vCol.r, vCol.g), vCol.b) * c * c * 0.5, 1.0); }`;
const shared = { uTall: { value: 900 }, uFogFar: { value: 4e4 }, uFogK: { value: 0 }, uGlare: { value: 1 } };

/** A set of lamps drawn as glowing points. list: [{ at: [x, y, z], col, arc, size, px, on }]. */
export class Lamps {
  constructor(list) {
    this.list = list; const g = new THREE.BufferGeometry(), put = (k, n, f) => g.setAttribute(k, new THREE.Float32BufferAttribute(list.flatMap(f), n));
    put('position', 3, (l) => l.at); put('tint', 3, (l) => l.col); put('arc', 3, (l) => l.arc || ALL); put('lamp', 3, (l) => [l.size ?? 0.8, l.px ?? 2.6, l.on ?? 1]);
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.name = 'lamps';
  }
  /** Set how strongly a lamp shines, 0..1. */
  set(i, on) { const A = this.mesh.geometry.attributes.lamp; if (A.getZ(i) !== on) { A.setZ(i, on); A.needsUpdate = true; } this.list[i].on = on; }
  move(i, x, y, z) { const P = this.mesh.geometry.attributes.position; P.setXYZ(i, x, y, z); P.needsUpdate = true; this.list[i].at = [x, y, z]; }
}

const plastic = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.5 });
/** The navigation lights of one boat, fixed where they touch her model. */
export class NavLights {
  constructor(model, spec, skip) {
    const solid = []; model.group.updateMatrixWorld(true); const back = model.group.matrixWorld.clone().invert(); model.group.traverse((m) => { if (m.isMesh && !skip.has(m) && !m.material.transparent && !m.material.alphaTest) solid.push(m); });
    const ray = new THREE.Raycaster(), hit = (from, dir, far) => { ray.set(_v.set(...from).applyMatrix4(model.group.matrixWorld), _w.set(...dir).transformDirection(model.group.matrixWorld)); ray.far = far; return ray.intersectObjects(solid, false)[0]?.point.clone().applyMatrix4(back) || null; };
    const H = spec.hull, L = spec.lwl, [ny, ns] = spec.main.neck, deck = H.deck, side = (sd) => { // on the outside of each bow, just under the deck
      for (const s of [0.9, 0.86, 0.8]) for (const y of [deck - 0.22, deck - 0.4, deck - 0.6]) { const p = hit([sd * (H.c + 3), y, -L * s], [-sd, 0, 0], 4); if (p && Math.abs(p.x) > (spec.mono ? 0.1 : H.c - 1)) return [p.x + sd * 0.05, p.y, p.z]; } return [sd * (H.c + 0.4), deck, -L * 0.88]; };
    let top = null; for (let ds = -0.5; ds <= 0.5; ds += 0.04) { const p = hit([0, spec.main.head[0] + 6, -(ns + ds)], [0, -1, 0], 9); if (p && (!top || p.y > top.y)) top = p; } const mast = top ? [0, top.y + 0.16, top.z] : [0, spec.main.head[0] + 0.5, -ns];
    const fy = ny + (mast[1] - ny) * 0.56; let steam = null; ray.far = 5; { const p = hit([0, fy, -(ns + 1.2)], [0, 0, 1], 2); steam = p ? [0, fy, p.z - 0.07] : [0, fy, -(ns + 0.25)]; }
    let aft = null; for (const x of spec.mono ? [0.12] : [H.c, H.c - 0.3]) for (const y of [deck + 0.3, deck - 0.05, deck - 0.3, deck - 0.6]) { const p = hit([x, y, 3], [0, 0, -1], spec.mono ? 4 : 6); if (p && (!aft || p.z > aft[2] + 0.3)) aft = [x, p.y, p.z + 0.05]; } aft ||= [H.c, deck, 0];
    const [p, s] = [side(-1), side(1)]; this.at = { port: p, star: s, stern: aft, steam, mast };
    const deckLight = (at, col, a, size) => ({ at, col, arc: a, size, px: 2.8, on: 0 });
    this.lamps = new Lamps([deckLight(p, RED, PORT, 1.1), deckLight(s, GREEN, STAR, 1.1), deckLight(aft, WHITE, STERN, 1), deckLight(steam, WHITE, AHEAD, 1), deckLight(mast, RED, PORT, 1), deckLight(mast, GREEN, STAR, 1), deckLight(mast, WHITE, STERN, 1), deckLight(mast, WHITE, ALL, 1)]);
    this.group = new THREE.Group(); this.group.name = 'nav-lights'; this.group.add(this.lamps.mesh);
    this.lens = [[p, 0xff2a1a], [s, 0x19ff6a], [aft, 0xfff0d0], [steam, 0xfff0d0], [mast, 0xfff0d0]].map(([at, c], i) => { // small housings with coloured lenses
      const r = spec.mono ? 0.03 : 0.045, box = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, r * 0.7, 12), plastic), lens = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 1.5, 12), new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.5), emissive: c, emissiveIntensity: 0, roughness: 0.2 }));
      box.position.set(at[0], at[1] - r * 1.1, at[2]); lens.position.set(...at); this.group.add(box, lens); if (i > 2) (this.aloft ||= []).push(box, lens); return lens; });
    this.group.traverse((m) => { if (m.isMesh) m.castShadow = false; }); this.none = spec.lamps === false; if (this.none) this.group.visible = false;      // a sailing dinghy or a beach cat has none
  }
  /** show: 'deck', 'tricolour', 'anchor' (one white light all round) or null; motoring adds the steaming light (and rules out the tricolour). */
  show(show, motoring) {
    if (this.none) show = null;
    const D = this.down, tri = show === 'tricolour' && !motoring && !D ? 1 : 0, moored = show === 'anchor' ? 1 : 0, low = show && !tri && !moored ? 1 : 0, on = [low, low, low, show && !moored && motoring && !D ? 1 : 0, tri, tri, tri, moored && !D ? 1 : 0];      // down: the mast is, and its lights with it
    this.aloft.forEach((m) => { m.visible = !D; }); on.forEach((k, i) => this.lamps.set(i, k)); this.on = on;
    [on[0], on[1], on[2], on[3], tri || moored].forEach((k, i) => { this.lens[i].material.emissiveIntensity = k * 2.5; });
  }
}

/** Every light the simulator shows, and the real light they throw on the boat. */
export class Lighting {
  constructor(app, small) {
    this.app = app; this.small = small; this.nav = 'auto'; this.cabin = 'auto'; this.flood = false; this.red = false; this.t = 0;
    // a few true lights: in the saloon, in the cabin you are in, and at the bows and stern. Only there when needed.
    const P = (c, far) => { const l = new THREE.PointLight(c, 0, far, 1.6); l.visible = false; app.scene.add(l); return l; };
    this.saloon = P(0xffd9a0, 7); this.below = small ? null : P(0xffd9a0, 5); this.glow = small ? [] : [P(0xff2010, 5), P(0x10ff58, 5), P(0xffe2b8, 6)];
    this.spot = new THREE.SpotLight(0xfff2dc, 0, 22, 0.75, 0.6, 1.2); this.spot.visible = false; app.scene.add(this.spot, this.spot.target);
    // the course marks flash yellow; lighthouses and a village on the islands
    this.marks = new Lamps([0, 1, 2, 3, 4].map((i) => ({ at: [0, 0, 0], col: i < 4 ? YELLOW : WHITE, size: 1.6, px: 3, on: 0 }))); app.chart.group.add(this.marks.mesh);
    const home = (this.home = new THREE.Group()); app.chart.islands.add(home);      // what stands on the islands as they first were: not there on islands of the visitor's own
    const isles = [], body = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.8 }), cap = new THREE.MeshStandardMaterial({ color: 0x8e2a22, roughness: 0.6 }); let r = 7; const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    for (const [i, period, n] of [[0, 10, 2], [1, 5, 1], [4, 15, 3]]) { const o = ISLANDS[i], d = Math.hypot(o.x, o.z), x = o.x - (o.x / d) * o.r * 0.62, z = o.z - (o.z / d) * o.r * 0.62, y = groundAt(x, z), tower = new THREE.Mesh(new THREE.CylinderGeometry(2, 3, 17, 16).translate(0, 7.5, 0), body), top = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 3, 12).translate(0, 17.5, 0), cap); tower.position.set(x, y, z); top.position.copy(tower.position); home.add(tower, top); isles.push({ at: [x, y + 17.6, z], col: WHITE, size: 9, px: 4.5, on: 0, flash: [period, n] }); }
    for (let k = 0; k < 70; k++) { const o = ISLANDS[1], th = 2.5 + rand() * 0.9, f = 0.9 - rand() * 0.22, x = o.x + o.r * f * Math.cos(th), z = o.z + o.r * f * Math.sin(th); const y = groundAt(x, z); if (y > 1) isles.push({ at: [x, y + 3 + rand() * 3, z], col: rand() < 0.75 ? [1, 0.7, 0.35] : WHITE, size: 2.2, px: 2, on: 0, town: 1 + 1.2 * rand() }); }
    this.isles = new Lamps(isles); home.add(this.isles.mesh);
  }

  /** Lights along a real shore, scattered about its towns. Where the towns are is real, where the lamps are is not. */
  place(p) {
    if (!p) { this.town = null; return; }
    let r = 99; const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; }, list = [];
    for (const q of p.names) {
      if (q.water) continue; const [n, wide] = q.rank < 1 ? [900, 2800] : q.rank < 3 ? [300, 1100] : q.rank < 4 ? [30, 900] : q.rank < 6 ? [80, 450] : q.rank < 7 ? [170, 750] : [5, 200];
      for (let k = 0; k < n / (this.small ? 2 : 1) && list.length < 7000; k++) { const a = rand() * 6.283, d = wide * Math.sqrt(-Math.log(1 - rand() * 0.98)) * 0.7, x = q.x + d * Math.cos(a), z = q.z + d * Math.sin(a), y = p.inside(x, z, 60) ? p.ground(x, z) : -9; if (y > p.high + 0.55) list.push({ at: [x, y + 5 + 5 * rand(), z], col: rand() < 0.7 ? [1, 0.72, 0.38] : rand() < 0.9 ? [1, 0.93, 0.82] : [0.75, 0.88, 1], size: 2.4, px: 2, on: 1 + 1.4 * rand() }); }
    }
    if (list.length) { this.town = new Lamps(list); p.group.add(this.town.mesh); }
  }

  get navOn() { const held = this.app.boat?.tackle.held; return this.nav === 'auto' ? (this.app.sky.lampsDue ? (held ? 'anchor' : 'deck') : null) : this.nav === 'off' ? null : this.nav; }
  get cabinOn() { return this.cabin === 'auto' ? this.app.sky.sunHeight < 1 : this.cabin === 'on'; }

  update(dt, tall) {
    const { app } = this, sky = app.sky, b = app.boat, N = app.nav, g = app.model.group, t = (this.t += dt), day = sky.bright, motoring = Math.max(...b.c.throttle.map(Math.abs)) > 0.02;
    shared.uTall.value = tall; shared.uFogFar.value = Math.max(60, sky.is.vis * 1.1); shared.uFogK.value = Math.min(1, (sky.fogK || 0) * 2); shared.uGlare.value = 1 - 0.72 * day; N.down = !!b.damage.mast; N.show(this.navOn, motoring);

    // marks, lighthouses, towns
    const lit = sky.lampsDue, R = app.committee.lamps; R.forEach((l, i) => { if (l.on) this.marks.move(i, l.x, l.y, l.z); this.marks.set(i, !lit || !l.on ? 0 : l.white ? 1 : l.next ? (t % 1 < 0.45 ? 1 : 0) : t % 4 < 0.6 ? 0.8 : 0); });      // the signal boat shows an anchor light
    this.isles.mesh.visible = lit; if (lit) this.isles.list.forEach((l, i) => { if (!l.flash) return this.isles.set(i, l.town); const u = t % l.flash[0], k = Math.floor(u / 1.6), v = u % 1.6; this.isles.set(i, k < l.flash[1] && v < 0.7 ? Math.sin((v / 0.7) * Math.PI) : 0.0); }); if (this.town) this.town.mesh.visible = lit;

    // true lights: having them costs time in every surface, so they are only there when something is switched on
    const cabin = this.cabinOn, dusk = 1 - 0.8 * day, inside = app.player.inside && app.player.mode === 'deck', any = (cabin && day < 0.9) || (this.navOn && day < 0.6), set = (l, at, power) => { l.visible = !!any; l.intensity = power; if (at) l.position.copy(_v.set(...at)).applyMatrix4(g.matrixWorld); };
    const S = app.saloonAt, me = app.player.pos, down = inside && S && Math.hypot(me.x - S[0], me.z + S[2] * -1) > 2.6; this.dim = (this.dim ?? 0) + ((down ? 1 : 0) - (this.dim ?? 0)) * Math.min(1, dt * 4); const here = [me.x, me.y + 1.85, me.z];
    if (this.below) { set(this.saloon, S, cabin ? 5 * dusk : 0); set(this.below, here, cabin ? 3 * dusk * this.dim : 0); } else set(this.saloon, down ? here : S, cabin ? 4.5 * dusk : 0);
    const on = this.navOn ? dusk * (1 - 0.6 * day) : 0, low = N.on[0]; this.glow.forEach((l, i) => { const a = [N.at.port, N.at.star, N.at.stern][i]; set(l, [a[0] + (i < 2 ? Math.sign(a[0]) * 0.16 : 0), a[1] + 0.12, a[2] + (i < 2 ? -0.1 : 0.2)], on * low * 1.1); });
    this.spot.visible = this.flood && !N.down && !N.none; if (this.spot.visible) { const M = N.at.steam; this.spot.intensity = 60; this.spot.position.set(0, M[1] * 0.92, M[2] - 0.25).applyMatrix4(g.matrixWorld); this.spot.target.position.set(0, 0, M[2] - 4.4).applyMatrix4(g.matrixWorld); this.spot.target.updateMatrixWorld(); }
    const lamp = app.materials.lamp; lamp.emissiveIntensity = cabin ? 1.2 + day : day > 0.5 ? 2.2 * day : 0.02;
    const B = Kit.blind; B.emissive.setHex(0xffb066); B.emissiveIntensity = cabin ? 0.3 * dusk : 0;   // the windows of a boat that is shut up, lit from within
    const dl = app.model.daylight; if (dl) dl.emissiveIntensity = 0.75 * Math.min(1, day);   // windows seen from below, where a boat draws the daylight in them

    // things drawn without light of their own have to be dimmed by hand
    const k = 0.2 + 0.8 * Math.min(1, day * 1.5), shade = (m, base) => m.color.setHex(base).multiplyScalar(0.03 + 0.97 * Math.min(1, day * 1.2)), G = app.gear; shade(G.wool.lee, 0x1f9d55); shade(G.wool.wind, 0xd8342b); shade(G.vane.material, 0xff5a36);
    for (const s of [G.main, ...G.heads]) s.mesh.material.emissiveIntensity = 0.1 * Math.min(1, day * 1.1);
    const dark = this.red && day < 0.6; for (const s of app.screens.list) s.mesh.material.color.setRGB(k, dark ? k * 0.16 : k, dark ? k * 0.1 : k); const f = 0.35 + 0.65 * Math.min(1, day * 1.5); app.hud.dials.mesh.material.color.setRGB(f, dark ? f * 0.2 : f, dark ? f * 0.14 : f); app.hud.menu.mesh.material.color.setScalar(0.5 + 0.5 * Math.min(1, day * 1.5));

    // and what shows on the water: the boat's own lamps, then the next mark and the nearest lighthouse
    const u = app.sea.u, P = u.uLampP.value, K = u.uLampC.value, D = u.uLampD.value; let n = 0; const add = (l, M, s) => { if (n >= LAMPS || !(l.on > 0)) return; P[n].set(...[..._v.set(...l.at).applyMatrix4(M)], l.on * s * (1 - 0.95 * day)); K[n].set(...l.col); const a = l.arc || ALL; if (a[2] > -0.9) { _w.set(a[0], 0, a[1]).transformDirection(M); const h = Math.hypot(_w.x, _w.z) || 1; D[n].set(_w.x / h, _w.z / h, a[2]); } else D[n].set(0, 0, -1); n++; };
    for (const l of N.lamps.list) add(l, g.matrixWorld, l.at[1] > 6 ? 0.25 : 0.6); if (lit) { const M = app.chart.group.matrixWorld; for (const l of this.marks.list) add(l, M, 1); if (!app.place && !sky.box) for (const l of this.isles.list) if (l.flash) add(l, M, 2.5); } for (; n < LAMPS; n++) P[n].w = 0;
  }
}
