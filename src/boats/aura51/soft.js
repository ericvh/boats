// Soft goods, as dressed in the builder's photographs: scatter cushions, shaped mattresses, seat cushions, beds.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { slab } from './fittings.js';

/**
 * A scatter cushion resting on a seat at (t, y, s), its face turned to `heading`
 * (degrees clockwise from the bow) and leaning back against whatever is behind it.
 * A drawn paint (diamonds, zigzag ...) is laid across its face.
 */
export function pillow(K, mat, t, y, s, heading, size = 0.42, lean = 0.32, wide = 1) {
  const n = 6, w = size * wide, pos = [], uv = [], idx = [], R = mat.rect;
  for (const side of [1, -1]) for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {   // two bulging faces meeting in a seam
    const a = (j / n) * 2 - 1, b = (i / n) * 2 - 1, puff = ((1 - a ** 4) * (1 - b ** 4)) ** 0.5, pinch = 1 - 0.07 * (1 - Math.abs(a * b)) * (a * a + b * b);
    pos.push((a * w * pinch) / 2, (b * size * pinch) / 2, side * puff * 0.075);
    if (R) uv.push(R[0] + ((a + 1) / 2) * (R[2] - R[0]), R[1] + ((b + 1) / 2) * (R[3] - R[1]));
    if (i && j) { const d = (side < 0 ? (n + 1) ** 2 : 0) + i * (n + 1) + j, e = d - n - 1; if (side > 0) idx.push(e - 1, e, d, e - 1, d, d - 1); else idx.push(e - 1, d, e, e - 1, d - 1, d); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  g.rotateX(-lean);
  g.rotateY(Math.PI - (heading * Math.PI) / 180);
  g.translate(t, y + (size / 2) * Math.cos(lean) + 0.01, -s);
  const made = K.add(g, mat);
  if (R) idx.forEach((k, i) => made.attributes.uv.setXY(i, uv[2 * k], uv[2 * k + 1]));
}

/** A mattress cut to a plan outline [[t, s], ...], with rolled edges. */
export const mattress = (K, mat, poly, y0, y1, r = 0.035) => slab(K, poly, y0, y1, mat, r);

/** A backrest across the boat from t0 to t1, its foot at (y, s), `h` tall and leaning forward by `lean` radians. */
export function backrest(K, mat, t0, t1, y, s, h, lean, thick = 0.12) {
  const g = new RoundedBoxGeometry(t1 - t0, h, thick, 2, 0.045);
  g.translate(0, h / 2, 0);
  g.rotateX(-lean);
  g.translate((t0 + t1) / 2, y, -s);
  K.add(g, mat);
}
