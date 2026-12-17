// Scatter cushions, as dressed in the builder's photographs, and shaped outdoor cushions.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * A cushion resting on a seat at (t, y, s), its face turned to `heading`
 * (degrees clockwise from the bow) and leaning back against whatever is behind it.
 */
export function pillow(K, mat, t, y, s, heading, size = 0.42, lean = 0.32) {
  const g = new RoundedBoxGeometry(size, size, 0.13, 3, 0.055);
  g.rotateX(-lean);
  g.rotateY(Math.PI - (heading * Math.PI) / 180);
  g.translate(t, y + (size / 2) * Math.cos(lean) + 0.02, -s);
  K.add(g, mat);
}

/** A mattress cut to a plan outline [[t, s], ...], with rolled edges. */
export function mattress(K, mat, poly, y0, y1, r = 0.035) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([t, s]) => new THREE.Vector2(t, s))), {
    depth: y1 - y0 - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 3,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + r, 0);
  K.add(g, mat);
}

/** A backrest across the boat from t0 to t1, its foot at (y, s), `h` tall and leaning forward by `lean` radians. */
export function backrest(K, mat, t0, t1, y, s, h, lean, thick = 0.12) {
  const g = new RoundedBoxGeometry(t1 - t0, h, thick, 3, 0.045);
  g.translate(0, h / 2, 0);
  g.rotateX(-lean);
  g.translate((t0 + t1) / 2, y, -s);
  K.add(g, mat);
}
