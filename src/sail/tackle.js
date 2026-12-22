// What you see of moor.js and drag.js: the chain or line from the bow, a catamaran's bridle, the anchor on its way up or down,
// the mooring balls, and the black ball hoisted by day. Under water nothing is drawn: the sea hides it.

import * as THREE from 'three';
import { bowOf } from './specs.js';

const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const LINKS = 260, SEG = 18, SIDES = 6;

/** A line through points that move every frame. */
class Cord {
  constructor(mat) {
    const g = new THREE.BufferGeometry(), idx = []; this.p = new Float32Array((SEG + 1) * SIDES * 3); this.n = new Float32Array(this.p.length);
    for (let i = 0; i < SEG; i++) for (let k = 0; k < SIDES; k++) { const a = i * SIDES + k, b = i * SIDES + ((k + 1) % SIDES); idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false;
  }
  /** From a to b, hanging `sag` metres below the straight line in the middle. */
  span(a, b, sag, r) { this.along((f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 4 * sag * f * (1 - f), a[2] + (b[2] - a[2]) * f], r); }
  along(at, r) {
    let last = at(0); for (let i = 0; i <= SEG; i++) {
      const c = at(i / SEG), d = i < SEG ? at((i + 1) / SEG) : c, e = i < SEG ? c : last; _a.set(d[0] - e[0], d[1] - e[1], d[2] - e[2]); if (_a.lengthSq() < 1e-10) _a.set(0, -1, 0); _q.setFromUnitVectors(UP, _a.normalize());
      for (let k = 0; k < SIDES; k++) { const t = (k / SIDES) * 2 * Math.PI, o = (i * SIDES + k) * 3; _b.set(Math.cos(t), 0, Math.sin(t)).applyQuaternion(_q); this.n.set([_b.x, _b.y, _b.z], o); this.p.set([c[0] + _b.x * r, c[1] + _b.y * r, c[2] + _b.z * r], o); } last = c;
    }
    const A = this.mesh.geometry.attributes; A.position.needsUpdate = A.normal.needsUpdate = true; this.mesh.visible = true;
  }
}

/** A plain scoop anchor hanging by its shank, a metre long, its ring at 0, 0, 0. */
function anchor(mat) {
  const g = new THREE.Group(), add = (geo) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  add(new THREE.BoxGeometry(0.035, 0.92, 0.09)).position.set(0, -0.46, 0);
  const fluke = new THREE.BufferGeometry(); fluke.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0.62, -0.24, -0.86, 0.1, 0, -0.98, 0.06, 0, -0.5, 0.62, 0, -0.98, 0.06, 0.24, -0.86, 0.1, -0.24, -0.86, 0.1, 0, -0.94, -0.12, 0, -0.98, 0.06, 0.24, -0.86, 0.1, 0, -0.98, 0.06, 0, -0.94, -0.12], 3)); fluke.computeVertexNormals(); add(fluke);
  add(new THREE.TorusGeometry(0.24, 0.014, 6, 20, Math.PI)).position.set(0, -0.86, 0.06); return g;
}

/** What you see of drag.js: the bridle and the line until it goes under, the first few cones of a drogue, and the float that marks a sea anchor. */
export class DragView {
  constructor(app) {
    this.app = app; this.group = new THREE.Group(); this.group.name = 'drag'; app.scene.add(this.group); this._w = { h: 0, hd: 0, u: 0, w: 0 };
    const nylon = new THREE.MeshStandardMaterial({ color: 0xf0ede2, roughness: 0.85 }), cloth = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.9, side: THREE.DoubleSide }), orange = new THREE.MeshStandardMaterial({ color: 0xf26a1b, roughness: 0.5 });
    this.legs = [new Cord(nylon), new Cord(nylon)]; this.rope = new Cord(nylon); this.trip = new Cord(nylon);
    this.cones = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.075, 0.16, 12, 1, true), cloth); m.castShadow = true; return m; });
    this.float = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), orange); this.float.castShadow = true; this.group.add(this.float, ...this.cones, ...[...this.legs, this.rope, this.trip].map((c) => c.mesh));
  }
  update() {
    const { app } = this, b = app.boat, D = b.drag; this.group.visible = !D.stowed; if (D.stowed) return;
    const wx = app.wx, ox = b.p[0], oz = b.p[2], rel = (p) => [p[0] - ox, p[1], p[2] - oz], sea = (x, z) => wx.water(ox + x, oz + z, this._w).h, r = b.spec.displacement > 10000 ? 0.011 : b.spec.displacement > 4000 ? 0.008 : 0.006;
    const ends = D.at[D.kind].map((q) => rel(D.point(...q))), m = rel(D.mid()), to = [D.p[0] - ox, D.p[1] - oz], dx = to[0] - m[0], dz = to[1] - m[2], far = Math.hypot(dx, dz) || 1, ux = dx / far, uz = dz / far;
    // the legs of the bridle meet a few metres off, and from there one line runs into the water: far off when it is taut, close by when it hangs
    const wide = ends.length > 1 ? Math.hypot(ends[0][0] - ends[1][0], ends[0][2] - ends[1][2]) : 0, arm = Math.min(1.15 * wide, far * 0.5), run = Math.min(far * 0.95, arm + 4 + 26 * D.taut), ex = m[0] + ux * run, ez = m[2] + uz * run, under = [ex, sea(ex, ez) - 0.35, ez];
    const join = [m[0] + ux * arm, Math.max(m[1] + (under[1] - m[1]) * (arm / run), sea(m[0] + ux * arm, m[2] + uz * arm) - 0.3), m[2] + uz * arm], sag = 0.5 * (1 - D.taut);
    this.legs.forEach((l, i) => { if (wide) l.span(ends[i], join, sag * 0.4, r); else l.mesh.visible = false; }); this.rope.span(wide ? join : ends[0], under, sag, r);
    const drogue = D.kind === 'drogue'; this.cones.forEach((c, i) => { c.visible = drogue && D.hauling; if (!c.visible) return; const f = ((i + (D.out / 0.5) % 1) / 5) * 0.95, p = (wide ? join : ends[0]).map((v, k) => v + (under[k] - v) * f); c.position.set(...p); c.quaternion.setFromUnitVectors(UP, _a.set(p[0] - under[0], p[1] - under[1], p[2] - under[2]).normalize()); });      // coming aboard
    this.float.visible = this.trip.mesh.visible = !drogue; if (!drogue) { const x = to[0] + ux * 3, z = to[1] + uz * 3, h = sea(x, z); this.float.position.set(x, h + 0.12, z); this.trip.span([x, h, z], [to[0], sea(...to) - 0.6, to[1]], 0, r * 0.6); }
  }
}

export class TackleView {
  constructor(app, small) {
    this.app = app; this.group = new THREE.Group(); this.group.name = 'ground-tackle'; app.scene.add(this.group); this.drag = new DragView(app);
    const zinc = (this.zinc = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.55, roughness: 0.5, side: THREE.DoubleSide })), nylon = new THREE.MeshStandardMaterial({ color: 0xe8e6dc, roughness: 0.85 });
    const link = new THREE.TorusGeometry(0.5, 0.21, 5, small ? 8 : 12); link.scale(0.95, 1.3, 1);                         // one link, about a unit wide
    this.links = new THREE.InstancedMesh(link, zinc, LINKS); this.links.frustumCulled = false; this.links.castShadow = true; this.links.count = 0;
    this.core = new Cord(zinc); this.rope = new Cord(nylon); this.legs = [new Cord(nylon), new Cord(nylon)]; this.loop = new Cord(zinc); this.halyard = new Cord(nylon); this.anchor = anchor(zinc);
    this.shape = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.9 })); this.shape.castShadow = true;
    this.group.add(this.links, this.anchor, this.shape, ...[this.core, this.rope, this.loop, this.halyard, ...this.legs].map((c) => c.mesh));
    this.balls = new THREE.Group(); this.balls.name = 'moorings'; app.chart.group.add(this.balls); this._w = { h: 0, hd: 0, u: 0, w: 0 };
    const white = new THREE.MeshStandardMaterial({ color: 0xf3f2ee, roughness: 0.45 }), blue = new THREE.MeshStandardMaterial({ color: 0x1f5fae, roughness: 0.5 }), R = 0.38;
    this.float = { ball: new THREE.SphereGeometry(R, 24, 16), band: new THREE.CylinderGeometry(R * 1.005, R * 1.005, 0.13, 28, 1, true), eye: new THREE.TorusGeometry(0.07, 0.016, 6, 14).translate(0, R + 0.05, 0), white, blue };
  }

  /** Put out the balls of a place. */
  lay(moorings) {
    this.balls.clear(); this.moorings = moorings;
    for (const b of moorings.list) { const F = this.float, g = new THREE.Group(); for (const [geo, mat] of [[F.ball, F.white], [F.band, F.blue], [F.eye, this.zinc]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); } b.mesh = g; this.balls.add(g); }
  }

  /** The chain from a point down into the water, bending as it hangs. */
  _chain(top, dx, dz, T, up, w, size, water, most) {
    const step = size * 2.1, big = _s.set(size * 1.15, size * 1.15, size * 1.15).clone(); let [x, y, z] = top, s = 0, n = 0; const path = [[x, y, z]];
    while (n < LINKS && s < most && y > water - 0.7) {
      const V = Math.max(0.02 * w, up - w * s), h = Math.hypot(T, V), cx = (dx * T) / h, cy = -V / h, cz = (dz * T) / h; _a.set(cx, cy, cz); _q.setFromUnitVectors(UP, _a); if (n % 2) _q.multiply(_r.setFromAxisAngle(UP, Math.PI / 2));
      _b.set(x + cx * step * 0.5, y + cy * step * 0.5, z + cz * step * 0.5); this.links.setMatrixAt(n++, _m.compose(_b, _q, big)); x += cx * step; y += cy * step; z += cz * step; s += step; path.push([x, y, z]);
    }
    this.links.count = n; this.links.instanceMatrix.needsUpdate = true;
    this.core.along((f) => path[Math.round(f * (path.length - 1))], size * 0.35);       // keeps it from breaking up in the distance
  }

  update() {
    this.drag.update(); const { app } = this, b = app.boat, k = b.tackle, wx = app.wx, ox = b.p[0], oz = b.p[2], rel = (p) => [p[0] - ox, p[1], p[2] - oz], sea = (x, z) => wx.water(x, z, this._w).h, S = b.spec, M = app.model.parts.anchor, small = S.displacement < 4000;
    for (const m of [this.core, this.rope, this.loop, this.halyard, ...this.legs]) m.mesh.visible = false; this.links.count = 0; this.anchor.visible = false;
    if (M) M.group.visible = k.stowed;
    if (this.moorings) for (const q of this.moorings.list) { const far = Math.hypot(q.at[0] - ox, q.at[1] - oz); q.mesh.visible = far < 2500; if (!q.mesh.visible) continue; const tug = q.boat ? k.end.taut : 0, w = wx.water(q.at[0], q.at[1], this._w); q.mesh.position.set(q.at[0], w.h + app.tide.level + 0.1 - 0.12 * tug, q.at[1]); q.mesh.rotation.set(w.u * 0.15, 0, -w.w * 0.15); }

    // the black ball, hoisted forward by day at anchor (not asked of boats under 7 m)
    this.shape.visible = k.anchored && S.lwl > 6.5 && app.sky.sunHeight > -1; if (this.shape.visible) { const s = (bowOf(S)[1] + S.main.neck[1]) / 2, p = rel(k.point(0, S.hull.deck + 0.3 * (S.main.head[0] - S.hull.deck), s)); this.shape.position.set(...p); this.shape.scale.setScalar(small ? 0.6 : 1);
      const up = S.hull.deck + 0.5 * (S.main.head[0] - S.hull.deck), top = rel(k.point(0, up, S.main.neck[1] + 0.2)), foot = rel(k.point(0, S.hull.deck + 0.1, bowOf(S)[1] - 0.4)); this.halyard.along((f) => (f < 0.5 ? top.map((v, i) => v + (p[i] - v) * 2 * f) : p.map((v, i) => v + (foot[i] - v) * (2 * f - 1))), 0.005); }
    if (k.stowed) return;

    const size = S.displacement > 10000 ? 0.034 : 0.026, cord = S.displacement > 10000 ? 0.011 : S.displacement > 600 ? 0.007 : 0.005, e = k.end, bow = rel(k.bow);
    if (k.state === 'falling') { // straight down from the roller
      const water = sea(ox + bow[0], oz + bow[2]); if (k.gear.rope) this.rope.span(bow, [bow[0], Math.max(bow[1] - k.out, water - 0.7), bow[2]], 0, cord); else this._chain(bow, 1, 0, 0, 1e6, 1, size, water, k.out);
      const long = 0.28 * Math.cbrt(k.gear.kg); this.anchor.visible = bow[1] - k.out > water - long; this.anchor.position.set(bow[0], bow[1] - k.out, bow[2]); this.anchor.scale.setScalar(long); this.anchor.rotation.set(0, (-b.heading * Math.PI) / 180, 0); return;
    }
    const j = rel(e.p);
    if (k.bows) { // the legs of the bridle; the one that is not drawing hangs in a bight
      for (const i of [0, 1]) { const a = rel(k.point((i ? 1 : -1) * k.bows[0], k.bows[1], k.bows[2])), d = Math.hypot(a[0] - j[0], a[1] - j[1], a[2] - j[2]); this.legs[i].span(a, j, Math.sqrt(Math.max(0, (3 / 8) * d * (k.leg - d))), cord); }
      if (k.anchored) { const d = Math.hypot(bow[0] - j[0], bow[1] - j[1], bow[2] - j[2]); this.loop.span(bow, j, 0.25 * d, size * 0.4); }                   // and the slack chain back to the windlass
    }
    if (k.state === 'ball') { const q = k.ball, at = [q.at[0] - ox, sea(...q.at) + 0.35, q.at[1] - oz]; this.rope.span(j, at, 0.12 * (1 - e.taut), cord * 1.3); return; }
    const water = sea(e.p[0], e.p[2]);
    if (k.gear.rope) { const V = k._p.up, T = k._p.T, h = Math.hypot(V, T) || 1, run = Math.min(k.out, (j[1] - water + 0.7) / Math.max(0.08, V / h)); this.rope.span(j, [j[0] - e.d[0] * run * (T / h), j[1] - run * Math.max(0.08, V / h), j[2] - e.d[1] * run * (T / h)], 0, cord); }
    else this._chain(j, -e.d[0], -e.d[1], k._p.T, k._p.up, k.gear.chain, size, water, k.out);
  }
}
