// The sailing area: islands to steer by (and run aground on) and a race course laid to suit the wind.
// World coordinates: x east, z south, metres, with the boat starting at 0, 0.

import * as THREE from 'three';

const DEG = Math.PI / 180;
const SHELVE = 1 / 11;                                    // slope of the bottom off the beaches
export const ISLANDS = [
  { x: -1250, z: -1500, r: 330, h: 74, a: 0.7 }, { x: 1750, z: -700, r: 420, h: 96, a: 2.1 },
  { x: 1050, z: 1500, r: 210, h: 38, a: 4.4 }, { x: -1700, z: 900, r: 260, h: 52, a: 5.2 }, { x: 250, z: -2500, r: 520, h: 120, a: 3.3 },
];
const STRAND = 1.4;                                       // height of the top of the beach
const shore = (o, th) => o.r * (1 + 0.2 * Math.sin(2 * th + o.a) + 0.1 * Math.sin(3 * th + 2 * o.a) + 0.05 * Math.sin(7 * th + o.a * 3));
const rough = (x, z) => Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) * 0.5 + Math.sin(x * 0.053 + z * 0.041) * 0.3 + Math.cos(x * 0.11 - z * 0.093) * 0.16;

/** Outline [x, z] of an island where the water is d metres deep (0 = the shore). */
export const contour = (o, d, n = 120) => Array.from({ length: n }, (_, i) => { const th = (i / n) * Math.PI * 2, r = shore(o, th) + d / SHELVE; return [o.x + r * Math.cos(th), o.z + r * Math.sin(th)]; });

/** Height of an island's ground above mean sea level; f: 0 at its middle, 1 at the shore. Below, the sea bed. */
const rise = (o, f, edge, x, z) => (f >= 1 ? -(f - 1) * edge * SHELVE : STRAND * Math.min(1, (1 - f) * 12) + o.h * Math.pow(1 - f * f, 1.5) * (1 + 0.55 * rough(x, z)));

let real = null, level = 0;
/** Tell the chart how high the tide stands, metres above mean sea level. */
export const setLevel = (m) => { level = m; };
/** Use the sea bed of a real place (place.js), or null for the islands here. */
export const setPlace = (p) => { real = p; };

/** Water depth at a place with the tide as it is (no bottom to speak of away from the islands). */
export function depthAt(x, z) {
  if (real) return level - real.ground(x, z);
  let d = 40;
  for (const o of ISLANDS) { const dx = x - o.x, dz = z - o.z, r = Math.hypot(dx, dz); if (r < o.r * 2.6) { const edge = shore(o, Math.atan2(dz, dx)); d = Math.min(d, -rise(o, r / edge, edge, x, z)); } }
  return d + level;
}

/** Height of the made-up islands' ground above mean sea level. */
export function groundAt(x, z) { let h = -40; for (const o of ISLANDS) { const dx = x - o.x, dz = z - o.z, r = Math.hypot(dx, dz); if (r < o.r * 2.6) { const edge = shore(o, Math.atan2(dz, dx)); h = Math.max(h, rise(o, r / edge, edge, x, z)); } } return h; }

export class Chart {
  constructor() {
    this.group = new THREE.Group(); this.group.name = 'chart'; this.islands = new THREE.Group(); this.group.add(this.islands);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: 0x3d5a36, roughness: 1 });
    const sand = new THREE.Color(0xd8c79f), rock = new THREE.Color(0x8d8576), grass = new THREE.Color(0x6f8250), c = new THREE.Color(), trees = [];
    for (const o of ISLANDS) {
      const nA = 72, fr = [0, 0.12, 0.25, 0.38, 0.5, 0.6, 0.7, 0.78, 0.85, 0.91, 0.96, 1, 1.06, 1.15, 1.45], pos = [], col = [], idx = [];
      fr.forEach((f) => { for (let i = 0; i < nA; i++) {
        const th = (i / nA) * Math.PI * 2, edge = shore(o, th), r = edge * f, x = r * Math.cos(th), z = r * Math.sin(th), y = rise(o, f, edge, o.x + x, o.z + z); pos.push(x, y, z);
        c.copy(sand).lerp(grass, THREE.MathUtils.smoothstep(y, 2.2, 6)).lerp(rock, THREE.MathUtils.smoothstep(rough(o.x + x * 2, o.z + z * 2), 0.25, 0.6) * (y > 3 ? 0.8 : 0)); col.push(c.r, c.g, c.b);
        if (f > 0.1 && f < 0.93 && y > 4) for (let k = 0; k < 2; k++) { const q = Math.sin(i * 12.9 + f * 78 + k * 37.7) * 43758.5, p = q - Math.floor(q); if (p < 0.4) trees.push([o.x + x * (0.97 + 0.1 * p), y - 1, o.z + z * (0.95 + 0.12 * p), 5 + 9 * p, o]); }
      } });
      for (let k = 0; k < fr.length - 1; k++) for (let i = 0; i < nA; i++) { const a = k * nA + i, b = k * nA + ((i + 1) % nA); idx.push(a, b, a + nA, b, b + nA, a + nA); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.position.set(o.x, 0, o.z); this.islands.add(m);
    }
    // the trees, island by island so that those out of sight are not drawn, and simpler ones from afar
    const M = new THREE.Matrix4(), crown = [1, 0].map((k) => new THREE.IcosahedronGeometry(0.5, k)); crown[1].attributes.normal.array.set(crown[1].attributes.position.array.map((v) => v * 2));      // round, not faceted
    for (const o of ISLANDS) {
      const mine = trees.filter((t) => t[4] === o), wood = new THREE.LOD(); wood.position.set(o.x, 0, o.z);
      crown.forEach((g, k) => { const w = new THREE.InstancedMesh(g, leaf, mine.length); mine.forEach(([x, y, z, s], i) => w.setMatrixAt(i, M.makeScale(s * 1.3, s, s * 1.3).setPosition(x - o.x, y + s * 0.35, z - o.z))); wood.addLevel(w, k ? o.r + 450 : 0, 0.05); });
      this.islands.add(wood);
    }

    const orange = new THREE.MeshStandardMaterial({ color: 0xff6a1f, roughness: 0.6 }), shape = new THREE.LatheGeometry([[0, -0.5], [0.75, -0.45], [0.95, 0], [0.85, 1.5], [0.6, 2.3], [0, 2.4]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 70, 12, 1, true).translate(0, 37, 0), new THREE.MeshBasicMaterial({ color: 0xffa04d, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.beam.visible = false; this.group.add(this.beam);
    this.marks = [0, 1, 2].map(() => { const m = new THREE.Mesh(shape, orange); m.visible = false; this.group.add(m); return m; });
    this.course = null; this._w = { h: 0, hd: 0, u: 0, w: 0 };
  }

  /** Lay a triangle: a beat of 600 m, a reach to a wing mark, a run or broad reach back. Shorter or turned over where land is in the way. */
  lay(boat, wx) {
    const up = [Math.sin(wx.from * DEG), -Math.cos(wx.from * DEG)], left = [up[1], -up[0]], [x, , z] = boat.p, at = (u, l) => [x + up[0] * u + left[0] * l, z + up[1] * u + left[1] * l];
    let marks = null; for (const [k, side] of [[1, 1], [1, -1], [0.7, 1], [0.7, -1], [0.45, 1], [0.45, -1], [0.3, 1], [0.3, -1]]) { const m = [at(600 * k, 0), at(330 * k, 260 * k * side), at(40, 0)]; marks ||= m; if (m.every(([a, b]) => depthAt(a, b) > 3)) { marks = m; break; } }
    this.course = { marks, names: ['Windward mark', 'Wing mark', 'Finish'], next: 0, time: 0, done: false };
    this.marks.forEach((m, i) => { [m.position.x, m.position.z] = this.course.marks[i]; m.visible = true; });
  }
  stop() { this.course = null; this.beam.visible = false; for (const m of this.marks) m.visible = false; }

  /** Bearing (true) and distance of the next mark. Returns an event name when one is rounded. */
  update(dt, boat, wx) {
    const C = this.course; if (!C) return null;
    this.marks.forEach((m) => { const w = wx.water(m.position.x, m.position.z, this._w); m.position.y = w.h + level; m.rotation.set(w.u * 0.12, 0, -w.w * 0.12); });
    if (C.done) return null;
    C.time += dt;
    const [mx, mz] = C.marks[C.next], dx = mx - boat.p[0], dz = mz - boat.p[2]; C.dist = Math.hypot(dx, dz); C.bearing = (Math.atan2(dx, -dz) / DEG + 360) % 360;
    this.beam.position.set(mx, level, mz); this.beam.visible = true;
    if (C.dist > 35) return null;
    if (++C.next < C.marks.length) return 'mark';
    C.done = true; C.next = C.marks.length - 1; this.beam.visible = false; return 'finish';
  }
}
