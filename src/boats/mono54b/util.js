// Small geometry helpers on top of src/kit.js.

import * as THREE from 'three';

export const V = (t, y, s) => new THREE.Vector3(t, y, -s);

/** Flat plate lying fore and aft, from an outline of [s, y] points, between two t values. */
export function plate(K, poly, t0, t1, mat, o) {
  const sh = new THREE.Shape(poly.map(([s, y]) => new THREE.Vector2(s, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.abs(t1 - t0), bevelEnabled: false, curveSegments: 6 });
  g.rotateY(Math.PI / 2);                 // (s, y, d) -> (d, y, -s)
  g.translate(Math.min(t0, t1), 0, 0);
  return K.add(g, mat, o);
}

/** As plate, then leaned over by `lean` radians about the fore-and-aft line through [t, y]: + swings its foot to starboard. */
export function leaning(K, poly, t0, t1, mat, lean, [t, y]) {
  const sh = new THREE.Shape(poly.map(([s, yy]) => new THREE.Vector2(s, yy)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.abs(t1 - t0), bevelEnabled: false, curveSegments: 6 });
  g.rotateY(Math.PI / 2); g.translate(Math.min(t0, t1) - t, -y, 0); g.rotateZ(lean); g.translate(t, y, 0);
  return K.add(g, mat);
}

/** Flat panel in the plane s = const from an outline [[t, y], ...]; dir +1 faces forward, -1 aft. */
export function sheet(K, s, outline, mat, dir = -1, o = {}) {
  if (outline.length < 3) return null;
  const k = dir > 0 ? -1 : 1, mk = (pts) => pts.map(([t, y]) => new THREE.Vector2(k * t, y));
  const sh = new THREE.Shape(mk(outline));
  for (const h of o.holes || []) sh.holes.push(new THREE.Path(mk(h)));
  const g = new THREE.ShapeGeometry(sh);
  if (k < 0) { g.scale(-1, 1, 1); g.computeVertexNormals(); }   // mirrored back: the winding now faces forward
  g.translate(0, 0, -s);
  return K.add(g, mat, o);
}

/** Smooth tube through [t, y, s] points; r may be a function of 0..1. */
export function sweep(K, pts, r, mat, o = {}) {
  const C = pts.map((p) => V(...p)), seg = o.seg || 8, N = C.length, rad = typeof r === 'function' ? r : () => r;
  const T = C.map((c, i) => C[Math.min(N - 1, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize());
  let n = new THREE.Vector3(0, 1, 0); if (Math.abs(T[0].y) > 0.9) n.set(1, 0, 0);
  const rows = C.map((c, i) => {
    n = n.clone().addScaledVector(T[i], -n.dot(T[i])).normalize();
    const b = T[i].clone().cross(n), k = rad(i / (N - 1));
    return Array.from({ length: seg + 1 }, (_, j) => { const a = (j / seg) * Math.PI * 2; return c.clone().addScaledVector(n, k * Math.cos(a)).addScaledVector(b, k * Math.sin(a)); });
  });
  return K.grid(rows, mat, { flip: true });
}

/** Turned part: profile [[radius, height], ...] standing on p and pointing along dir ([dt, dy, ds]). */
export function turned(K, p, profile, mat, { dir = [0, 1, 0], seg = 12 } = {}) {
  const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(Math.max(1e-4, r), h)), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(...dir).normalize()));
  g.translate(p[0], p[1], -p[2]);
  return K.add(g, mat);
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

/** Ellipsoid centred at c [t, y, s] with semi-axes [at, ay, as]. */
export function blob(K, c, ax, mat, seg = 16) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg >> 1));
  g.scale(ax[0], ax[1], ax[2]);
  g.translate(c[0], c[1], -c[2]);
  return K.add(g, mat);
}

/** Disc lying flat (burners, lids, lamps). */
export function disc(K, t, y, s, r, h, mat, seg = 18) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.translate(t, y + h / 2, -s);
  return K.add(g, mat);
}

/** Ring in the plane s = const (a wheel rim): centre c [t, y, s], radius R, tube r. */
export function ring(K, c, R, r, mat, seg = 32) {
  const g = new THREE.TorusGeometry(R, r, 8, seg);
  g.translate(c[0], c[1], -c[2]);
  return K.add(g, mat);
}
