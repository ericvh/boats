// Small helpers on top of the shared kit: ranges, rounded outlines, curved skins, soft pillows.

import * as THREE from 'three';

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);

/** Piecewise-linear interpolation through [x, y] knots (clamped). */
export const poly = (knots) => (x) => {
  if (x <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) {
    const [x1, y1] = knots[i], [x0, y0] = knots[i - 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return knots[knots.length - 1][1];
};

/** Round the corners of a closed outline. r may be a number or one radius per corner. */
export function roundPoly(pts, r, n = 4) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const p = pts[i], a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], R = Array.isArray(r) ? r[i] : r;
    if (!R) { out.push(p); continue; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(R, la * 0.48), rb = Math.min(R, lb * 0.48);
    const A = [p[0] + ((a[0] - p[0]) * ra) / la, p[1] + ((a[1] - p[1]) * ra) / la];
    const B = [p[0] + ((b[0] - p[0]) * rb) / lb, p[1] + ((b[1] - p[1]) * rb) / lb];
    for (let k = 0; k <= n; k++) {
      const f = k / n, g = 1 - f;
      out.push([g * g * A[0] + 2 * g * f * p[0] + f * f * B[0], g * g * A[1] + 2 * g * f * p[1] + f * f * B[1]]);
    }
  }
  return out;
}

/**
 * Curved skin from a grid of [t, y, s] points, painted cell by cell: pick(i, j) returns the cell's
 * material, or null to leave it open. The normals come from the whole grid, so neighbouring
 * materials shade as one continuous surface. face is the world normal wanted at the middle.
 */
export function shell(K, rows, face, pick, o = {}) {
  const P = rows.map((r) => r.map(([t, y, s]) => new THREE.Vector3(t, y, -s)));
  const ni = P.length, nj = P[0].length, N = P.map((r) => r.map(() => new THREE.Vector3()));
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3();
  const quadN = (i, j) => n.crossVectors(ab.subVectors(P[i + 1][j + 1], P[i][j]), ac.subVectors(P[i][j + 1], P[i + 1][j]));
  let sum = 0;
  const F = new THREE.Vector3(...face);
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    quadN(i, j); sum += n.dot(F);
    for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) N[a][b].add(n);
  }
  const flip = sum < 0;
  for (const r of N) for (const v of r) { if (flip) v.negate(); if (v.lengthSq() < 1e-14) v.copy(F); v.normalize(); }
  const bins = new Map();
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const m = pick(i, j);
    if (!m) continue;
    let b = bins.get(m);
    if (!b) bins.set(m, (b = { p: [], n: [] }));
    const A = [i, j], B = [i + 1, j], C = [i + 1, j + 1], D = [i, j + 1];
    for (const [x, y] of flip ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) {
      b.p.push(P[x][y].x, P[x][y].y, P[x][y].z); b.n.push(N[x][y].x, N[x][y].y, N[x][y].z);
    }
  }
  for (const [m, b] of bins) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    K.add(g, m, o);
  }
}

/** Flat fan closing a ring of [t, y, s] points. */
export function fan(K, ring, mat, face) {
  const V = ring.map(([t, y, s]) => new THREE.Vector3(t, y, -s)), c = new THREE.Vector3(), F = new THREE.Vector3(...face);
  for (const p of V) c.add(p);
  c.multiplyScalar(1 / V.length);
  const pos = [];
  for (let j = 0; j < V.length; j++) {
    const a = V[j], b = V[(j + 1) % V.length];
    const n = a.clone().sub(c).cross(b.clone().sub(c));
    for (const p of n.dot(F) >= 0 ? [c, a, b] : [c, b, a]) pos.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.add(g, mat);
}

/** Vertical single-skin wall along a plan polyline [[t, s], ...]; y0 and y1 may be functions of s. */
export function fence(K, pts, y0, y1, mat, face) {
  const f = (y, s) => (typeof y === 'function' ? y(s) : y);
  K.band(pts.map(([t, s]) => [t, f(y0, s), s]), pts.map(([t, s]) => [t, f(y1, s), s]), mat, face ? { face } : {});
}

/**
 * Soft pillow: centre c and half-axes a, b as [t, y, s], thickness th. It is fullest in the middle and
 * comes to an edge all round, with the sides drawn in slightly between the corners.
 */
export function pillow(K, c, a, b, th, mat) {
  const v = ([t, y, s]) => new THREE.Vector3(t, y, -s), C = v(c), A = v(a), B = v(b), N = A.clone().cross(B).normalize();
  const k = range(-1, 1, 0.25), at = (i, j, d) => {
    const x = i * (1 - 0.07 * (1 - j * j)), y = j * (1 - 0.07 * (1 - i * i)), h = (th / 2) * ((1 - i ** 4) * (1 - j ** 4)) ** 0.5;
    return C.clone().addScaledVector(A, x).addScaledVector(B, y).addScaledVector(N, d * h);
  };
  for (const d of [1, -1]) K.grid(k.map((i) => k.map((j) => at(i, j, d))), mat, { face: [N.x * d, N.y * d, N.z * d] });
}

/**
 * Scatter pillow standing on a seat at (t, y, s), leaning back; heading is the way its face looks,
 * in degrees clockwise from the bow.
 */
export function scatter(K, mat, t, y, s, heading, size = 0.42, lean = 0.35, tall = size) {
  const h = (heading * Math.PI) / 180, f = [Math.sin(h), Math.cos(h)], r = [Math.cos(h), -Math.sin(h)];
  const w = size / 2, u = tall / 2, sn = Math.sin(lean), cs = Math.cos(lean);
  pillow(K, [t, y + u * cs + 0.01, s], [r[0] * w, 0, r[1] * w], [-f[0] * sn * u, cs * u, -f[1] * sn * u], 0.17, mat);
}

/** Solid with one constant profile [[s, y], ...] between t0 and t1 (dashboards, sloped panels). */
export function slab(K, prof, t0, t1, mat, capMat = mat) {
  const a = Math.min(t0, t1), b = Math.max(t0, t1), n = prof.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const p = prof[i], q = prof[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
  for (let i = 0; i < n; i++) {
    const p = prof[i], q = prof[(i + 1) % n], k = Math.sign(area), ns = k * (q[1] - p[1]), ny = -k * (q[0] - p[0]);
    K.quad([[a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]]], mat, { face: [0, ny, -ns] });
  }
  for (const [t, f] of [[a, -1], [b, 1]]) {
    const sh = new THREE.Shape(prof.map(([s, y]) => new THREE.Vector2(s, y))), g = new THREE.ShapeGeometry(sh), p = g.attributes.position, ix = g.index.array;
    // plan (s, y) -> world (t, y, -s)
    for (let i = 0; i < p.count; i++) p.setXYZ(i, t, p.getY(i), -p.getX(i));
    const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, ix[k]));
    if (v[1].sub(v[0]).cross(v[2].sub(v[0])).x * f < 0) for (let i = 0; i < ix.length; i += 3) { const x = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = x; }
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    K.add(g, capMat);
  }
}
