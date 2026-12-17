// Small helpers on top of the shared kit: ranges, rounded outlines, curved skins, soft pillows.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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
 * materials shade as one continuous surface. face is the world normal wanted at the middle; with
 * o.out, for closed rings, the surface faces away from its own centre instead.
 */
export function shell(K, rows, face, pick, o = {}) {
  const P = rows.map((r) => r.map(([t, y, s]) => new THREE.Vector3(t, y, -s)));
  const ni = P.length, nj = P[0].length, N = P.map((r) => r.map(() => new THREE.Vector3()));
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3();
  const quadN = (i, j) => n.crossVectors(ab.subVectors(P[i + 1][j + 1], P[i][j]), ac.subVectors(P[i][j + 1], P[i + 1][j]));
  let sum = 0;
  const F = new THREE.Vector3(...face), mid = new THREE.Vector3(), c = new THREE.Vector3();
  if (o.out) { for (const r of P) for (const v of r) mid.add(v); mid.multiplyScalar(1 / (ni * nj)); }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    quadN(i, j); sum += o.out ? n.dot(c.addVectors(P[i][j], P[i + 1][j + 1]).multiplyScalar(0.5).sub(mid)) : n.dot(F);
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
  const k = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1], at = (i, j, d) => {
    const x = i * (1 - 0.07 * (1 - j * j)), y = j * (1 - 0.07 * (1 - i * i)), h = (th / 2) * ((1 - i ** 4) * (1 - j ** 4)) ** 0.5;
    return C.clone().addScaledVector(A, x).addScaledVector(B, y).addScaledVector(N, d * h);
  };
  const aa = A.lengthSq(), bb = B.lengthSq(), v3 = new THREE.Vector3();
  for (const d of [1, -1]) {
    const g = K.grid(k.map((i) => k.map((j) => at(i, j, d))), mat, { face: [N.x * d, N.y * d, N.z * d] });
    if (!mat.of || mat.solid) continue;
    const p = g.attributes.position, uv = g.attributes.uv, [u0, v0, u1, v1] = mat.uv;                // the print covers the pillow once
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).sub(C); uv.setXY(i, u0 + (u1 - u0) * (v3.dot(A) / aa + 1) / 2, v0 + (v1 - v0) * (v3.dot(B) / bb + 1) / 2); }
  }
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

/**
 * Two changes to the shared kit, for this boat only: materials may be atlas cells (see atlas.js), whose
 * triangles all take the cell's colour; and rounded boxes use fewer facets on small radii.
 */
export function outfit(K) {
  const add = K.add;
  K.add = function (geom, mat, o) {
    if (!mat || !mat.of) return add.call(this, geom, mat, o);
    const g = add.call(this, geom, mat.of, o), uv = g.attributes.uv, [u0, v0, u1, v1] = mat.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + u1) / 2, (v0 + v1) / 2);
    return g;
  };
  K.rbox = function (t0, t1, s0, s1, y0, y1, mat, r = 0.05, o) {
    const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0);
    const g = new RoundedBoxGeometry(w, h, d, r >= 0.04 ? 2 : 1, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
    g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2);
    return this.add(g, mat, o);
  };
  return K;
}

/** Picture from the atlas on a flat panel: corners [t, y, s] as the viewer sees them, bottom left, bottom right, top right, top left. */
export function decal(K, pic, [a, b, c, d]) {
  const pos = [], uv = [], [u0, v0, u1, v1] = pic.uv;
  for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { pos.push(p[0], p[1], -p[2]); uv.push(u, v); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.add(g, pic).attributes.uv.array.set(uv);
}
/** Round picture (dials, caps) facing along dir; up is the picture's top. */
export function dial(K, pic, c, dir, up, r, n = 14) {
  const D = new THREE.Vector3(dir[0], dir[1], -dir[2]).normalize(), V = new THREE.Vector3(up[0], up[1], -up[2]).addScaledVector(D, -D.dot(new THREE.Vector3(up[0], up[1], -up[2]))).normalize(), R = V.clone().cross(D);
  const pos = [], uv = [], [u0, v0, u1, v1] = pic.uv, put = (x, y) => { const p = new THREE.Vector3(c[0], c[1], -c[2]).addScaledVector(R, x * r).addScaledVector(V, y * r); pos.push(p.x, p.y, p.z); uv.push(u0 + (u1 - u0) * (x + 1) / 2, v0 + (v1 - v0) * (y + 1) / 2); };
  for (let i = 0; i < n; i++) { const a = (6.2832 * i) / n, b = (6.2832 * (i + 1)) / n; put(0, 0); put(Math.cos(a), Math.sin(a)); put(Math.cos(b), Math.sin(b)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.add(g, pic).attributes.uv.array.set(uv);
}

/** Smooth round tube through points [t, y, s]: ropes, hoses, bent rails; closed for rings. */
export function tube(K, pts, r, mat, { seg = 6, n, closed = false } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(([t, y, s]) => new THREE.Vector3(t, y, -s)), closed, 'centripetal');
  K.add(new THREE.TubeGeometry(c, n || pts.length * 3, r, seg, closed), mat);
}
/** Upright or tilted ring of tube: centre, axis, radius. */
export function hoop(K, c, dir, R, r, mat, { n = 14, seg = 5 } = {}) {
  const g = new THREE.TorusGeometry(R, r, seg, n), D = new THREE.Vector3(dir[0], dir[1], -dir[2]).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), D));
  g.translate(c[0], c[1], -c[2]);
  K.add(g, mat);
}

/**
 * Turned part: profile [[radius, distance along the axis], ...] from the base up, spun about dir at c.
 * Gentle bends in the profile shade smoothly, sharp ones stay crisp.
 */
export function turned(K, c, dir, prof, mat, seg = 12) {
  const D = new THREE.Vector3(dir[0], dir[1], -dir[2]).normalize(), E = new THREE.Vector3(Math.abs(D.y) > 0.9 ? 1 : 0, Math.abs(D.y) > 0.9 ? 0 : 1, 0).cross(D).normalize(), F = D.clone().cross(E);
  const C0 = new THREE.Vector3(c[0], c[1], -c[2]), pos = [], nor = [], m = prof.length - 1;
  const nrm = prof.slice(0, m).map(([r, h], i) => { const dr = prof[i + 1][0] - r, dh = prof[i + 1][1] - h, l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; });
  const joint = (i, j) => { const a = nrm[i], b = nrm[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.75) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const put = (a, [r, h], [nr, nh]) => { const x = Math.cos(a), y = Math.sin(a); for (const [out, k, d, o] of [[pos, r, h, C0], [nor, nr, nh, null]]) out.push(...[0, 1, 2].map((q) => (o ? o.getComponent(q) : 0) + k * (x * E.getComponent(q) + y * F.getComponent(q)) + d * D.getComponent(q))); };
  for (let i = 0; i < m; i++) {
    const p = prof[i], q = prof[i + 1], np = joint(i, i - 1), nq = joint(i, i + 1);
    for (let k = 0; k < seg; k++) {
      const a = (6.28319 * k) / seg, b = (6.28319 * (k + 1)) / seg;
      if (p[0] > 1e-6) { put(a, p, np); put(b, p, np); put(b, q, nq); }
      if (q[0] > 1e-6) { put(a, p, np); put(b, q, nq); put(a, q, nq); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  K.add(g, mat);
}

/** Cushion or slab from a plan outline [[t, s], ...] with softened upper and lower edges. */
export function softSlab(K, poly, y0, y1, mat, r = 0.03, { under = false } = {}) {
  let area = 0; const N = poly.length;
  for (let i = 0; i < N; i++) { const p = poly[i], q = poly[(i + 1) % N]; area += p[0] * q[1] - q[0] * p[1]; }
  const sg = Math.sign(area), inset = (d) => poly.map((p, i) => {
    const a = poly[(i + N - 1) % N], b = poly[(i + 1) % N], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    let nx = -(p[1] - a[1]) / l1 - (b[1] - p[1]) / l2, ny = (p[0] - a[0]) / l1 + (b[0] - p[0]) / l2; const l = Math.hypot(nx, ny) || 1, k = d / Math.max(0.5, l / 2);
    return [p[0] + sg * (nx / l) * k, p[1] + sg * (ny / l) * k];
  });
  const rings = [...(under ? [[r, y0], [r * 0.3, y0 + r * 0.3]] : [[0, y0]]), ...(under ? [[0, y0 + r]] : []), [0, y1 - r], [r * 0.29, y1 - r * 0.29], [r, y1]];
  const P = rings.map(([d, y]) => { const q = inset(d); return [...q, q[0]].map(([t, s]) => [t, y, s]); });
  // smooth round the plan and over the edge: the faces at the first and last outline point meet with one normal
  const cx = poly.reduce((a, p) => a + p[0], 0) / N, cs = poly.reduce((a, p) => a + p[1], 0) / N, mid = P[0][0];
  shell(K, P, [mid[0] - cx, 0.3, -(mid[2] - cs)], () => mat, { out: true });
  K.prism(inset(r).slice(), y1 - 0.0005, y1, mat, {});
}

/**
 * Padded panels over a surface: at(a, b, d) gives the point [t, y, s] at (a, b) lifted d off it. Each cell of the
 * lattice as x bs becomes a low cushion whose edges sink to the surface, which shows as a stitched seam.
 */
export function quilt(K, at, as, bs, mat, face, lift = 0.014, edge = 0.03) {
  for (let i = 0; i + 1 < as.length; i++) for (let j = 0; j + 1 < bs.length; j++) {
    const [a0, a1] = [as[i] + 0.002, as[i + 1] - 0.002], [b0, b1] = [bs[j] + 0.002, bs[j + 1] - 0.002], sa = Math.sign(a1 - a0), A = [a0, a0 + sa * edge, a1 - sa * edge, a1], B = [b0, b0 + edge, b1 - edge, b1];
    shell(K, A.map((a, p) => B.map((b, q) => at(a, b, p % 3 && q % 3 ? lift : 0.001))), face, () => mat);
  }
}

/** Fine drawn line on a surface: a flat ribbon w wide along pts, lifted off it along the surface's normal n [t, y, s]. */
export function trace(K, pts, w, mat, n, { closed = false, lift = 0.0015 } = {}) {
  const N = new THREE.Vector3(n[0], n[1], -n[2]).normalize(), V = pts.map(([t, y, s]) => new THREE.Vector3(t, y, -s).addScaledVector(N, lift)), pos = [];
  for (let i = 0; i + (closed ? 0 : 1) < V.length; i++) {
    const a = V[i], b = V[(i + 1) % V.length], d = b.clone().sub(a), l = d.length();
    if (l < 1e-5) continue;
    d.multiplyScalar(1 / l); const e = N.clone().cross(d).multiplyScalar(w / 2), x = d.multiplyScalar(w * 0.35);
    const A = a.clone().sub(x), B = b.clone().add(x), q = [A.clone().sub(e), B.clone().sub(e), B.clone().add(e), A.clone().add(e)];
    for (const k of [0, 1, 2, 0, 2, 3]) pos.push(q[k].x, q[k].y, q[k].z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.add(g, mat);
}

/** Local frame on a panel: at(x, y, z) is x to the right and y up as you look at it, z out towards you. n is the way it faces. */
export function frame(c, n, up = [0, 1, 0]) {
  const N = new THREE.Vector3(n[0], n[1], -n[2]).normalize(), U = new THREE.Vector3(up[0], up[1], -up[2]), V = U.addScaledVector(N, -U.dot(N)).normalize(), R = V.clone().cross(N), C = new THREE.Vector3(c[0], c[1], -c[2]), p = new THREE.Vector3();
  const at = (x, y, z = 0) => { p.copy(C).addScaledVector(R, x).addScaledVector(V, y).addScaledVector(N, z); return [p.x, p.y, -p.z]; };
  at.n = [N.x, N.y, N.z]; at.dir = [N.x, N.y, -N.z]; at.up = [V.x, V.y, -V.z];
  return at;
}
export const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Panel with rounded corners in a frame: front at z1, sides back to z0, where it may be smaller by the factor k. */
export function plate(K, at, x0, x1, y0, y1, z0, z1, mat, { r = 0.012, n = 2, k = 1, bevel = 0.003, back = false } = {}) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, o = roundPoly(rect(x0, x1, y0, y1), r, n), ring = (f, z) => { const q = o.map(([x, y]) => at(cx + (x - cx) * f, cy + (y - cy) * f, z)); return [...q, q[0]]; };
  const b = 1 - (2 * bevel) / Math.min(x1 - x0, y1 - y0);
  shell(K, [ring(k, z0), ring(1, z1 - bevel), ring(b, z1)], at.n, () => mat, { out: true });
  fan(K, ring(b, z1).slice(1), mat, at.n);
  if (back) fan(K, ring(k, z0).slice(1), mat, at.n.map((v) => -v));
}
/** Atlas picture, plain quad or display in a frame. */
export const stick = (K, pic, at, x0, x1, y0, y1, z) => decal(K, pic, rect(x0, x1, y0, y1).map(([x, y]) => at(x, y, z)));
export const pane = (K, mat, at, x0, x1, y0, y1, z, o = {}) => K.quad(rect(x0, x1, y0, y1).map(([x, y]) => at(x, y, z)), mat, { ...o, face: at.n });

/** Faired strut between two points, with half-width and half-height at each end; p = 2 is an ellipse, more is squarer. */
export function strut(K, a, b, [w0, h0], [w1, h1], mat, { n = 12, p = 2, up = [0, 1, 0], caps = true } = {}) {
  const at = frame(a, b.map((v, i) => v - a[i]), up), L = Math.hypot(...b.map((v, i) => v - a[i])), e = 2 / p, sg = (v) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const ring = (w, h, z) => range(0, n, 1).map((i) => { const q = (6.28319 * i) / n - 1.5708; return at(w * sg(Math.cos(q)), h * sg(Math.sin(q)), z); });
  const A = ring(w0, h0, 0), B = ring(w1, h1, L);
  shell(K, [A, B], at.n, () => mat, { out: true });
  if (caps) { fan(K, A.slice(1), mat, at.n.map((v) => -v)); fan(K, B.slice(1), mat, at.n); }
}
/** Upright fore-and-aft plate between t0 and t1, from an outline [[s, y], ...] with holes. */
export function sidePlate(K, outline, holes, t0, t1, mat) {
  const sh = new THREE.Shape(outline.map(([s, y]) => new THREE.Vector2(s, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, y]) => new THREE.Vector2(s, y))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: t1 - t0, bevelEnabled: false, curveSegments: 4 });
  g.rotateY(Math.PI / 2); g.translate(t0, 0, 0);
  K.add(g, mat);
}
/** Little faceted ball (flowers, knobs, lamps). */
export function ball(K, c, r, mat, d = 0, [sx, sy, sz] = [1, 1, 1]) { const g = new THREE.IcosahedronGeometry(r, d); g.scale(sx, sy, sz); g.translate(c[0], c[1], -c[2]); K.add(g, mat); }
/** Glass jug with a loose bunch of garden flowers. */
export function flowers(K, M, t, y, s, k = 1) {
  turned(K, [t, y, s], [0, 1, 0], [[0.03, 0], [0.062, 0.03], [0.06, 0.07], [0.026, 0.115], [0.03, 0.15]].map(([a, b]) => [a * k, b * k]), M.glass, 12);
  turned(K, [t, y, s], [0, 1, 0], [[0, 0.003], [0.056, 0.03], [0.054, 0.05], [0, 0.051]].map(([a, b]) => [a * k, b * k]), M.ink.stem, 10);
  const cols = ['petal', 'leaf', 'lemon', 'petal', 'white', 'leaf', 'petal', 'rose', 'leaf', 'white', 'lemon'];
  cols.forEach((c, i) => { const a = i * 2.4, r = (0.025 + 0.012 * (i % 5)) * 1.5 * k, h = (0.2 + 0.028 * ((i * 3) % 5)) * k, p = [t + Math.cos(a) * r, y + h, s + Math.sin(a) * r]; K.rod([t, y + 0.06 * k, s], p, 0.0018, M.ink.leaf, { seg: 4, open: true }); ball(K, p, (c === 'leaf' ? 0.019 : 0.024) * k, M.ink[c], 0, c === 'leaf' ? [1, 0.7, 1] : [1, 0.8, 1]); });
}
