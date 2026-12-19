// Small helpers for the first two big monohulls' fittings and joinery, on top of the Kit and the Cruising cat 51's fittings.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** A box with softly rounded edges and few triangles (Kit.rbox's are smoother, and cost five times as many). */
export function rb(K, t0, t1, s0, s1, y0, y1, mat, r = 0.01, o) {
  const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0);
  const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2);
  return K.add(g, mat, o);
}
