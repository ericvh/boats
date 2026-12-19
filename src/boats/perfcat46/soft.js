// Soft furnishings that carry a pattern from the textile atlas: scatter cushions, throws,
// headboards and baskets. The kit maps textures by position, so these set their own UVs.

import * as THREE from 'three';
import { CELLS } from './finishes.js';

/** Add a grid of points (P[i][j] = THREE.Vector3) showing one atlas cell, repeated ru x rv times. */
function sheet(K, X, cell, P, uvOf) {
  const ni = P.length, nj = P[0].length, pos = [], uv = [], idx = [];
  const cu = cell % CELLS, cv = Math.floor(cell / CELLS), m = 0.02;
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const p = P[i][j]; pos.push(p.x, p.y, p.z);
    const [u, v] = uvOf ? uvOf(i, j) : [i / (ni - 1), j / (nj - 1)];
    uv.push((cu + m + u * (1 - 2 * m)) / CELLS, 1 - (cv + 1 - m - v * (1 - 2 * m)) / CELLS);
  }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = a + nj; idx.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const flat = g.toNonIndexed(), keep = flat.attributes.uv.clone();
  K.add(flat, X.textile).setAttribute('uv', keep);
}

/**
 * Scatter cushion, w x h x d metres, centred on [t, y, s]. heading = the way its face looks (degrees
 * clockwise from the bow), tilt = lean back, roll = turn in its own plane (radians).
 */
export function cushion(K, X, cell, [t, y, s], w, h, d, heading, tilt = 0.25, roll = 0) {
  const n = 8, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, Math.PI - (heading * Math.PI) / 180, roll, 'YXZ'));
  const c = new THREE.Vector3(t, y, -s);
  for (const f of [1, -1]) {
    sheet(K, X, cell, Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => {
      const u = (2 * i) / n - 1, v = (2 * j) / n - 1, puff = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.5);
      const waist = (a) => 1 - 0.07 * (1 - a * a);           // sides draw in between the corners
      return new THREE.Vector3(f * u * (w / 2) * waist(v), v * (h / 2) * waist(u), f * (d / 2) * puff).applyQuaternion(q).add(c);
    })));
  }
}

/** Cloth through a grid of [t, y, s] points. */
export const drape = (K, X, cell, rows) => sheet(K, X, cell, rows.map((r) => r.map(([t, y, s]) => new THREE.Vector3(t, y, -s))));

/** Flat upholstered panel between two [t, s] points, the pattern repeated n times along it. */
export function panel(K, X, cell, [t0, s0], [t1, s1], y0, y1, n) {
  for (let k = 0; k < n; k++) {
    const at = (f, y) => [t0 + (t1 - t0) * f, y, s0 + (s1 - s0) * f];
    drape(K, X, cell, [[at(k / n, y0), at(k / n, y1)], [at((k + 1) / n, y0), at((k + 1) / n, y1)]]);
  }
}

/** Turned shape (basket, vase) standing at [t, y, s]; profile = [[radius, height], ...]. */
export function turned(K, X, cell, [t, y, s], profile) {
  const n = 16;
  sheet(K, X, cell, Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return profile.map(([r, h]) => new THREE.Vector3(t + r * Math.cos(a), y + h, -s + r * Math.sin(a)));
  }));
}
