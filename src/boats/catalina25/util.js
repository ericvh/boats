// Small helpers on top of src/kit.js.

import * as THREE from 'three';
import { aftFace } from './lines.js';

export const range = (a, b, step) => { const o = []; for (let x = a; x < b - 1e-6; x += step) o.push(+x.toFixed(4)); o.push(b); return o; };
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
export const V = (t, y, s) => new THREE.Vector3(t, y, -s);
export const mix = (a, b, f) => a + (b - a) * f;

/** Flat plate lying fore and aft, from an outline of [s, y] points, between two t values. */
export function plate(K, poly, t0, t1, mat, o) {
  const sh = new THREE.Shape(poly.map(([s, y]) => new THREE.Vector2(s, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.abs(t1 - t0), bevelEnabled: false, curveSegments: 6 });
  g.rotateY(Math.PI / 2);                 // (s, y, d) -> (d, y, -s)
  g.translate(Math.min(t0, t1), 0, 0);
  return K.add(g, mat, o);
}

/** Flat plate facing fore and aft, from an outline of [t, y] points, between two s values. */
export function panel(K, poly, s0, s1, mat, o) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([t, y]) => new THREE.Vector2(t, y))), { depth: Math.abs(s1 - s0), bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -Math.max(s0, s1));
  return K.add(g, mat, o);
}

/** Square throw pillow, plump in the middle, standing on edge and leaning. p = centre [t, y, s]. */
export function pillow(K, [t, y, s], size, thick, { lean = 0, yaw = 0 }, mat) {
  const n = 10, g = new THREE.BoxGeometry(size, size, 1, n, n, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (2 * p.getX(i)) / size, v = (2 * p.getY(i)) / size, f = Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4)));
    p.setXYZ(i, p.getX(i) * (1 - 0.07 * (1 - v * v)), p.getY(i) * (1 - 0.07 * (1 - u * u)), p.getZ(i) * thick * f);
  }
  g.computeVertexNormals();
  g.rotateX(lean); g.rotateY(yaw); g.translate(t, y, -s);
  return K.add(g, mat);
}

/** Panel lying in the sloping plane of the trunk's aft face, from an outline of [t, y]. off = metres forward. */
export function slope(K, outline, off, mat) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([t, y]) => new THREE.Vector2(t, y))));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -(aftFace(p.getY(i)) + off));
  g.computeVertexNormals();
  return K.add(g, mat);
}

export const flipT = (pts) => pts.map(([t, ...r]) => [-t, ...r]);

/** Piecewise linear function through [x, y] knots. */
export const pl = (k) => (x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return mix(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};

/** Walkable ground with nothing drawn: fills the plan gaps under sloping faces. pts are [t, y, s], anticlockwise or not. */
export function ground(K, pts) {
  const v = pts.map((p) => V(p[0], p[1], p[2]));
  const up = new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).y > 0;
  const pos = [];
  for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) pos.push(v[i].x, v[i].y, v[i].z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  K.nav.push(g);
}

/** Oval spar between two [t, y, s] points: rt = half-width athwartships, rs = half-depth fore and aft. */
export function spar(K, a, b, rt, rs, mat, seg = 16) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(1, 1, len, seg);
  g.scale(rt, 1, rs);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return K.add(g, mat);
}

/** Upholstered cushion: a plan polygon [[t, s], ...] with softened edges. */
export function cushion(K, poly, y0, y1, mat, r = 0.018) {
  const sh = new THREE.Shape(poly.map(([t, s]) => new THREE.Vector2(t, s)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0 - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelOffset: -r, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + r, 0);
  return K.add(g, mat);
}

/** Disc or ring lying flat (burners, winch tops, lids). */
export function disc(K, t, y, s, r, h, mat, seg = 20) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.translate(t, y + h / 2, -s);
  return K.add(g, mat);
}
