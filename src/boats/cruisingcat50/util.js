// Small helpers on top of the shared kit: curved panels with window openings, rounded outlines.

import * as THREE from 'three';

export const range = (a, b, step) => {
  const out = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(+x.toFixed(4));
  out.push(b);
  return out;
};
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
export const mirror = (half) => [...half.slice().reverse().map(([t, ...r]) => [-t, ...r]), ...half.filter(([t]) => t !== 0)];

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
  return [1, -1].map((d) => K.grid(k.map((i) => k.map((j) => at(i, j, d))), mat, { face: [N.x * d, N.y * d, N.z * d] }));
}

/** How far the lower corners of a rudder are rounded off, after and forward: `corners` of fin(). */
export const RUDDER = [0.06, 0.12];
/**
 * Keel or rudder under one hull, lofted from a root buried in the hull down to a rounded tip.
 * root, tip: [after end, forward end] along s, before the lower corners are rounded off by `corners` (after, forward); thick: greatest thickness.
 */
export function fin(K, t, { root, tip, y0, y1, thick, corners = [0.2, 0.45] }, mat) {
  const N = 12, lerp = THREE.MathUtils.lerp, half = (x) => 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);  // NACA four-digit section
  const round = (f, from) => Math.sqrt(Math.max(0, 1 - (Math.max(0, f - from) / (1 - from)) ** 2));     // 1 down to `from`, then a quarter ellipse to 0 at the tip
  const rows = range(0, 1, 1 / 16).map((g) => {
    const f = Math.min(1, Math.sin((Math.PI * g) / 2)), k = round(f, 0.8), y = lerp(y0, y1, f);          // rows crowd together towards the tip
    const a = lerp(root[0], tip[0], f) + corners[0] * (1 - round(f, 0.6)), b = lerp(root[1], tip[1], f) - corners[1] * (1 - round(f, 0.45));
    return Array.from({ length: 2 * N + 1 }, (_, j) => {      // from the trailing edge round the nose and back
      const x = (1 + Math.cos((Math.PI * j) / N)) / 2;
      return new THREE.Vector3(t + (j <= N ? 1 : -1) * half(x) * k, y, -lerp(b, a, x));
    });
  });
  K.grid(rows, mat, { face: [0, 0, -1] });
}

/** Round the corners of a closed outline. */
export function roundPoly(pts, r, n = 3) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const p = pts[i], a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la * 0.45), rb = Math.min(r, lb * 0.45);
    const A = [p[0] + ((a[0] - p[0]) * ra) / la, p[1] + ((a[1] - p[1]) * ra) / la];
    const B = [p[0] + ((b[0] - p[0]) * rb) / lb, p[1] + ((b[1] - p[1]) * rb) / lb];
    for (let k = 0; k <= n; k++) {
      const f = k / n, g = 1 - f;
      out.push([g * g * A[0] + 2 * g * f * p[0] + f * f * B[0], g * g * A[1] + 2 * g * f * p[1] + f * f * B[1]]);
    }
  }
  return out;
}

/** Rectangle outline in parameter space, with extra points along a (so neighbours share vertices). */
export const rectOutline = (as, b0, b1) => [
  ...as.map((a) => [a, typeof b0 === 'function' ? b0(a) : b0]),
  ...as.slice().reverse().map((a) => [a, typeof b1 === 'function' ? b1(a) : b1]),
];

/**
 * Panel lying on a curved surface. outline and holes are [a, b] pairs in the surface's own
 * parameters and map(a, b) returns the boat position [t, y, s]. face is the world normal wanted.
 */
export function panel(K, outline, holes, map, mat, face, o = {}) {
  const V = (l) => l.map(([a, b]) => new THREE.Vector2(a, b));
  const sh = new THREE.Shape(V(outline));
  for (const h of holes) sh.holes.push(new THREE.Path(V(h)));
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, nrm = new Float32Array(p.count * 3);
  const F = new THREE.Vector3(...face), at = (a, b) => { const [t, y, s] = map(a, b); return new THREE.Vector3(t, y, -s); };
  const e = 0.01;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), q = at(a, b);
    const n = at(a + e, b).sub(at(a - e, b)).cross(at(a, b + e).sub(at(a, b - e))).normalize();
    if (n.dot(F) < 0) n.negate();
    nrm.set([n.x, n.y, n.z], i * 3);
    p.setXYZ(i, q.x, q.y, q.z);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  const ix = g.index.array, v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < ix.length; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix[i + k]);
    if (v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).dot(F) < 0) { const x = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = x; }
  }
  return K.add(g, mat, o);
}

/** Frame around an opening, joining the same outline on two surfaces. Needs a double-sided material. */
export function reveal(K, hole, mapA, mapB, mat) {
  const loop = [...hole, hole[0]];
  K.band(loop.map(([a, b]) => mapA(a, b)), loop.map(([a, b]) => mapB(a, b)), mat);
}

/** Vertical wall along a plan polyline [[t, s], ...] between two heights, single skin. */
export function fence(K, pts, y0, y1, mat, face) {
  const f = (y, s) => (typeof y === 'function' ? y(s) : y);
  K.band(pts.map(([t, s]) => [t, f(y0, s), s]), pts.map(([t, s]) => [t, f(y1, s), s]), mat, face ? { face } : {});
}

/**
 * Curved skin from a parameter grid with exact normals, so it shades continuously with panel().
 * as and bs are the parameter values; bs may be a function of a. only(i, j) picks cells.
 */
export function skin(K, as, bs, map, mat, face, o = {}) {
  const F = new THREE.Vector3(...face), e = 0.01, pos = [], nrm = [], idx = [];
  const at = (a, b) => { const [t, y, s] = map(a, b); return new THREE.Vector3(t, y, -s); };
  const rows = as.map((a) => (typeof bs === 'function' ? bs(a) : bs)), nj = rows[0].length;
  as.forEach((a, i) => rows[i].forEach((b) => {
    const q = at(a, b), n = at(a + e, b).sub(at(a - e, b)).cross(at(a, b + e).sub(at(a, b - e))).normalize();
    if (n.dot(F) < 0) n.negate();
    pos.push(q.x, q.y, q.z); nrm.push(n.x, n.y, n.z);
  }));
  const P = (k) => new THREE.Vector3(pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]);
  for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < nj - 1; j++) {
    if (o.only && !o.only(i, j)) continue;
    const a = i * nj + j, b = a + nj, c = b + 1, d = a + 1;
    const flip = P(b).sub(P(a)).cross(P(c).sub(P(a))).add(P(c).sub(P(a)).cross(P(d).sub(P(a)))).dot(F) < 0;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return K.add(g, mat, o);
}

/**
 * Long curved wall with openings, built from short strips above and below them so it follows the
 * curve everywhere (one big panel() would be triangulated with chords that cut the corner).
 * y0 and y1 are functions of s; gaps are [{ a, b, lo(s), hi(s) }] in order.
 */
export function stripWall(K, s0, s1, y0, y1, gaps, map, mat, face, step = 0.22) {
  const rows = (lo, hi) => (s) => [0, 0.5, 1].map((f) => lo(s) + (hi(s) - lo(s)) * f);
  const piece = (a, b, lo, hi) => b - a > 1e-6 && skin(K, range(a, b, step), rows(lo, hi), map, mat, face);
  let at = s0;
  for (const g of gaps) {
    piece(at, g.a, y0, y1);
    piece(g.a, g.b, y0, g.lo); piece(g.a, g.b, g.hi, y1);
    at = g.b;
  }
  piece(at, s1, y0, y1);
}
