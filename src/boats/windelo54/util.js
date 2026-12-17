// Small helpers shared by this boat's files.

import * as THREE from 'three';

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
export const mirror = (half) => [...half.slice().reverse().map(([t, s]) => [-t, s]), ...half.filter(([t]) => t !== 0)];
export const rect = (t0, t1, s0, s1) => [[t0, s0], [t1, s0], [t1, s1], [t0, s1]];

/** Horizontal sheet facing up, from a plan polygon [[t, s], ...]. */
function flatGeom(poly, y, holes = []) {
  const sh = new THREE.Shape(poly.map(([t, s]) => new THREE.Vector2(t, s)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([t, s]) => new THREE.Vector2(t, s))));
  return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, y, 0);
}
export const flat = (K, poly, y, mat, o = {}) => K.add(flatGeom(poly, y, o.holes), mat, o);

/**
 * Walkable area without any visible geometry. The rooms' visible floors run under the
 * furniture and up to the walls; these polygons stop short of both, so a visitor who is
 * walking cannot pass through a bulkhead or stand inside a cupboard.
 */
export const walk = (K, poly, y) => { K.nav.push(flatGeom(poly, y).toNonIndexed()); };
export const walkRect = (K, t0, t1, s0, s1, y) =>
  walk(K, rect(Math.min(t0, t1), Math.max(t0, t1), s0, s1), y);

/**
 * Walnut top with the grain fore-and-aft above and along the edge at the sides. `g` is the kit
 * (or one of its sides), `pts` the outline, y0 and y1 the underside and the top.
 */
export function plank(g, W, pts, y0, y1) {
  g.prism(pts, y0, y1 - 0.002, W.walnut);
  g.prism(pts, y1 - 0.002, y1, W.walnutF);
}
