// The sailing area: islands to steer by (and run aground on).
// World coordinates: x east, z south, metres, with the boat starting at 0, 0.

import * as THREE from 'three';
import { ISLANDS, shore, rough, rise, groundAt } from './isles.js';
export { ISLANDS, contour, groundAt, setIslands } from './isles.js';

let real = null, level = 0, unseen = 0;
/** Tell the chart how high the tide stands, metres above mean sea level. */
export const setLevel = (m) => { level = m; };
/** Use the sea bed of a real place (place.js), or null for the islands here. */
export const setPlace = (p) => { real = p; };

/** Land that is not drawn cannot be run into: with least > 0 there is that much water everywhere, for the boat and what swims round her (skybox.js). */
export const setUnseen = (least) => { unseen = least; };

/** Water depth on the chart with the tide as it is (no bottom to speak of away from the islands). Courses and moorings are laid by this one, so that they suit every boat. */
export const charted = (x, z) => level - (real ? real.ground(x, z) : groundAt(x, z));
/** Water depth for the boat: the chart's, unless its land is out of sight. */
export const depthAt = (x, z) => (unseen ? Math.max(unseen, charted(x, z)) : charted(x, z));

export class Chart {
  constructor() {
    this.group = new THREE.Group(); this.group.name = 'chart'; this.islands = new THREE.Group(); this.group.add(this.islands);
    this.land = new THREE.Group(); this.islands.add(this.land); this.lay();
  }

  /** Draw the islands there are now (isles.js): again, when a place of the visitor's own has others. */
  lay() {
    for (const m of [...this.land.children]) { this.land.remove(m); m.traverse((o) => { if (o.geometry && !o.isInstancedMesh) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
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
      const m = new THREE.Mesh(g, mat); m.position.set(o.x, 0, o.z); this.land.add(m);
    }
    // the trees, island by island so that those out of sight are not drawn, and simpler ones from afar
    const M = new THREE.Matrix4(), crown = [1, 0].map((k) => new THREE.IcosahedronGeometry(0.5, k)); crown[1].attributes.normal.array.set(crown[1].attributes.position.array.map((v) => v * 2));      // round, not faceted
    for (const o of ISLANDS) {
      const mine = trees.filter((t) => t[4] === o), wood = new THREE.LOD(); wood.position.set(o.x, 0, o.z);
      crown.forEach((g, k) => { const w = new THREE.InstancedMesh(g, leaf, mine.length); mine.forEach(([x, y, z, s], i) => w.setMatrixAt(i, M.makeScale(s * 1.3, s, s * 1.3).setPosition(x - o.x, y + s * 0.35, z - o.z))); wood.addLevel(w, k ? o.r + 450 : 0, 0.05); });
      this.land.add(wood);
    }
  }
}
