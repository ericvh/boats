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

// ------------------------------------------------------------------ joinery and hardware

const tri = (K, pos, mat, o) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return K.add(g, mat, o);
};

/** Polyline with its corners rounded to about radius R. */
export function fillet(pts, R, n = 4) {
  const P = pts.map((p) => new THREE.Vector3(...p)), out = [pts[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1].clone().sub(P[i]), b = P[i + 1].clone().sub(P[i]), d = Math.min(R, a.length() * 0.48, b.length() * 0.48);
    a.setLength(d).add(P[i]); b.setLength(d).add(P[i]);
    for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; out.push([0, 1, 2].map((j) => v * v * a.getComponent(j) + 2 * u * v * P[i].getComponent(j) + u * u * b.getComponent(j))); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Smooth bent tube or rope through [t, y, s] points. o.R rounds the corners; o.seg = sides; r may be a function of 0..1. */
export function sweep(K, pts, r, mat, o = {}) {
  const C = (o.R ? fillet(pts, o.R, o.n) : pts).map((p) => V(...p)), seg = o.seg || 8, N = C.length, rad = typeof r === 'function' ? r : () => r;
  const T = C.map((c, i) => C[Math.min(N - 1, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize());
  let n = new THREE.Vector3(0, 1, 0); if (Math.abs(T[0].y) > 0.9) n.set(1, 0, 0);
  const rows = C.map((c, i) => {
    n = n.clone().addScaledVector(T[i], -n.dot(T[i])).normalize();
    const b = T[i].clone().cross(n), k = rad(i / (N - 1));
    return Array.from({ length: seg + 1 }, (_, j) => { const a = (j / seg) * Math.PI * 2; return c.clone().addScaledVector(n, k * Math.cos(a)).addScaledVector(b, k * Math.sin(a)); });
  });
  K.grid(rows, mat, { flip: true });
  if (o.caps) for (const [i, f] of [[0, -1], [N - 1, 1]]) tri(K, rows[i].slice(0, -1).flatMap((p, j) => (f > 0 ? [C[i], p, rows[i][j + 1]] : [C[i], rows[i][j + 1], p]).flatMap((q) => q.toArray())), mat);
}

/** Turned part: profile [[radius, height], ...] going up, standing on p and pointing along dir ([dt, dy, ds]). */
export function turned(K, p, profile, mat, { dir = [0, 1, 0], seg = 10 } = {}) {
  const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(Math.max(1e-4, r), h)), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(...dir).normalize()));
  g.translate(p[0], p[1], -p[2]);
  return K.add(g, mat);
}

/** Low six-sided screw heads or cap nuts, all facing the same way (n = [dt, dy, ds]). */
export function studs(K, pts, n, r, h, mat) {
  const N = V(...n).normalize(), A = new THREE.Vector3(0, 1, 0); if (Math.abs(N.y) > 0.9) A.set(1, 0, 0);
  const u = A.clone().cross(N).normalize(), v = N.clone().cross(u), pos = [];
  for (const p of pts) {
    const c = V(...p), top = c.clone().addScaledVector(N, h), ring = (k) => c.clone().addScaledVector(u, r * Math.cos(k * 1.0472)).addScaledVector(v, r * Math.sin(k * 1.0472));
    for (let k = 0; k < 6; k++) pos.push(...top.toArray(), ...ring(k).toArray(), ...ring(k + 1).toArray());
  }
  return tri(K, pos, mat);
}

/** Triangles from one corner out to a run of points. face = wanted world normal. */
export function fan(K, apex, pts, mat, face) {
  const a = V(...apex), p = pts.map((q) => V(...q)), pos = [], f = new THREE.Vector3(...face);
  for (let i = 0; i < p.length - 1; i++) {
    const ok = p[i].clone().sub(a).cross(p[i + 1].clone().sub(a)).dot(f) > 0;
    pos.push(...a.toArray(), ...(ok ? p[i] : p[i + 1]).toArray(), ...(ok ? p[i + 1] : p[i]).toArray());
  }
  return tri(K, pos, mat);
}

/** Picture from the fittings sheet (mats.js) on a four-cornered panel: corners bottom left, bottom right, top right, top left as seen. */
export function decal(K, C, cell, q, face) {
  const g = K.quad(q, C.sheet, { face }), p = g.attributes.position, uv = g.attributes.uv, [u0, v0, u1, v1] = C.cells[cell], w = q.map((c) => V(...c)), v = new THREE.Vector3();
  const at = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = w.reduce((m, c, j) => (c.distanceToSquared(v) < w[m].distanceToSquared(v) ? j : m), 0); uv.setXY(i, ...at[k]); }
}

/** Round dial from the fittings sheet. n = the way it faces, [dt, dy, ds]; its top points up. */
export function dial(K, C, cell, c, n, r, seg = 20) {
  const N = V(...n).normalize(), right = new THREE.Vector3(0, 1, 0).cross(N).normalize(), up = N.clone().cross(right), o = V(...c), pos = [], map = [], [u0, v0, u1, v1] = C.cells[cell];
  const pt = (a) => { pos.push(...o.clone().addScaledVector(right, r * Math.cos(a)).addScaledVector(up, r * Math.sin(a)).toArray()); map.push((u0 + u1) / 2 + ((u1 - u0) / 2) * Math.cos(a), (v0 + v1) / 2 + ((v1 - v0) / 2) * Math.sin(a)); };
  for (let k = 0; k < seg; k++) { pos.push(...o.toArray()); map.push((u0 + u1) / 2, (v0 + v1) / 2); pt((k / seg) * Math.PI * 2); pt(((k + 1) / seg) * Math.PI * 2); }
  tri(K, pos, C.sheet).setAttribute('uv', new THREE.Float32BufferAttribute(map, 2));
}

/** Cord sewn round the edge of a cushion: closed loop through [t, y, s] points. */
export const piping = (K, pts, mat, r = 0.0035) => sweep(K, [...pts, pts[0]], r, mat, { seg: 4 });

/** Plan offset of a closed polygon [[t, s], ...] inwards by d. */
export function inset(poly, d) {
  const n = poly.length, area = poly.reduce((a, p, i) => a + p[0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * p[1], 0), k = area > 0 ? 1 : -1;
  return poly.map((p, i) => {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = Math.hypot(...e) || 1, lf = Math.hypot(...f) || 1;
    const m = [-(e[1] / le + f[1] / lf) * k, (e[0] / le + f[0] / lf) * k], c = Math.max(0.6, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [p[0] + (m[0] * d) / c, p[1] + (m[1] * d) / c];
  });
}

/** Lofted body from horizontal rounded-rectangle sections [y, half width, s aft, s forward, roundness 2..6]. */
export function body(K, t, secs, mat, seg = 20, n = 1) {
  const ring = ([y, w, a, b, e]) => Array.from({ length: seg + 1 }, (_, j) => {
    const q = (j / seg) * Math.PI * 2, c = Math.cos(q), d = Math.sin(q), f = (x) => Math.sign(x) * Math.abs(x) ** (2 / e);
    return V(t + w * f(c), y, (a + b) / 2 + ((b - a) / 2) * f(d));
  });
  const P = secs.map(ring), cap = (s) => { const [y, , a, b] = s; return Array.from({ length: seg + 1 }, () => V(t, y, (a + b) / 2)); };
  K.grid([cap(secs[0]), ...P, cap(secs[secs.length - 1])], mat, { flip: n > 0 });
}

/** Paints a part made of C.sheet in one flat colour from the sheet. */
export const swatch = (C, g, cell) => { const [u0, v0, u1, v1] = C.cells[cell], uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + u1) / 2, (v0 + v1) / 2); return g; };

/**
 * Panel with rounded corners laid on a curved surface: rows run from s0 to s1 between the bounds L(s) and R(s) (t values),
 * y(s, t) is its height. r = corner radius.
 */
export function patch(K, s0, s1, L, R, y, r, mat, o = {}) {
  const rr = Math.min(r, (s1 - s0) / 2.2), ends = [0, 0.08, 0.3, 0.6, 1], ss = [...ends.map((k) => s0 + k * rr)];
  for (let s = s0 + rr + (o.step || 0.2); s < s1 - rr - 0.03; s += o.step || 0.2) ss.push(s);
  ss.push(...ends.slice().reverse().map((k) => s1 - k * rr));
  const cols = o.cols || [0, 0.5, 1];
  return K.grid(ss.map((s) => { const d = Math.min(s - s0, s1 - s), c = d < rr ? rr - Math.sqrt(Math.max(0, rr * rr - (rr - d) ** 2)) : 0, a = L(s) + c, b = R(s) - c; return cols.map((f) => { const t = a + (b - a) * f; return V(t, y(s, t), s); }); }), mat, { face: o.face || [0, 1, 0], walk: o.walk });
}

/** Box with bevelled edges: 44 triangles, for the many small fittings that do not need K.rbox (588). */
export function bar(K, t0, t1, s0, s1, y0, y1, mat, r = 0.004) {
  const c = [(t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2], H = [Math.abs(t1 - t0) / 2, Math.abs(y1 - y0) / 2, Math.abs(s1 - s0) / 2], q = Math.min(r, ...H.map((h) => h * 0.9)), pos = [];
  const P = (sg, a) => sg.map((s, i) => s * (H[i] - (i === a ? 0 : q))), S = [-1, 1];
  const face = (p) => { const a = new THREE.Vector3(...p[0]), n = new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a)), o = n.dot(a) > 0 ? p : p.slice().reverse(); for (let i = 1; i + 1 < o.length; i++) for (const v of [o[0], o[i], o[i + 1]]) pos.push(v[0] + c[0], v[1] + c[1], v[2] + c[2]); };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, d = (a + 2) % 3, sg = (x, y, z) => { const o = []; o[a] = x; o[b] = y; o[d] = z; return o; };
    for (const x of S) {
      face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => P(sg(x, y, z), a)));
      for (const y of S) face([P(sg(x, y, -1), a), P(sg(x, y, 1), a), P(sg(x, y, 1), b), P(sg(x, y, -1), b)]);
    }
  }
  for (const x of S) for (const y of S) for (const z of S) face([0, 1, 2].map((a) => P([x, y, z], a)));
  return tri(K, pos, mat);
}

/**
 * Teak door or drawer front: frame, raised panel, finger slot and corner screws (113942, 106895).
 * o = bottom corner [t, y, s], u = direction of its width in plan [dt, ds], n = the way it faces in plan.
 */
export function raised(K, M, C, o, u, n, w, h, { slot = true, screws = true, th = 0.014 } = {}) {
  const at = (a, b, d) => [o[0] + u[0] * a + n[0] * d, o[1] + b, o[2] + u[1] * a + n[1] * d], N = [n[0], 0, -n[1]], U = [u[0], 0, -u[1]];
  const R = [[0, 0], [0, th], [0.034, th], [0.036, th - 0.008], [0.06, th - 0.001]].map(([i, d]) => [at(i, i, d), at(w - i, i, d), at(w - i, h - i, d), at(i, h - i, d)]);
  const E = [[0, -1, 0], U, [0, 1, 0], U.map((v) => -v)];
  for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) {
    const e = E[j], f = k === 0 ? e : k === 1 ? N : k === 2 ? e.map((v) => -v) : N.map((v, i) => v + 0.3 * e[i]);
    K.quad([R[k][j], R[k][(j + 1) % 4], R[k + 1][(j + 1) % 4], R[k + 1][j]], C.teak, { face: f });
  }
  K.quad(R[4], C.teak, { face: N });
  if (slot) { const c = [w / 2, h - 0.017]; fan(K, at(...c, th + 0.0008), Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return at(c[0] + 0.026 * Math.cos(a) + 0.014 * Math.sign(Math.cos(a) + 1e-9), c[1] + 0.009 * Math.sin(a), th + 0.0008); }), M.black, N); }
  if (screws) studs(K, [[0.017, 0.017], [w - 0.017, 0.017], [0.017, h - 0.017], [w - 0.017, h - 0.017]].map(([a, b]) => at(a, b, th)), [n[0], 0, n[1]], 0.0045, 0.0015, M.steel);
}

/** Turns the weave on faces that look sideways, so the stripes climb the seat backs as they do in the photos. */
export function weave(g) {
  const n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getX(i)) > Math.max(Math.abs(n.getY(i)), Math.abs(n.getZ(i)))) uv.setXY(i, uv.getY(i), uv.getX(i));
  return g;
}
