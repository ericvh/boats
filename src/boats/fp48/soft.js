// Scatter cushions and curtains, as dressed in the builder's photographs.

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * A cushion resting on a seat at (t, y, s), its face turned to `heading`
 * (degrees clockwise from the bow) and leaning back against whatever is behind it.
 */
export function pillow(K, mat, t, y, s, heading, size = 0.42, lean = 0.32) {
  const g = new RoundedBoxGeometry(size, size, 0.13, 2, 0.055);
  g.rotateX(-lean);
  g.rotateY(Math.PI - (heading * Math.PI) / 180);
  g.translate(t, y + (size / 2) * Math.cos(lean) + 0.02, -s);
  K.add(g, mat);
}

/** A gathered curtain between two plan points [t, s], as a thin pleated panel. */
export function curtain(K, mat, [t0, s0], [t1, s1], y0, y1) {
  K.wall([[t0, s0], [t1, s1]], y0, y1, 0.05, mat);
}
