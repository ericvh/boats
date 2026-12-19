// Shapes and fittings used all over the Cruising cat 48. Everything is in boat coordinates [t, y, s] (see src/kit.js).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lerp, clamp } from '../../kit.js';
import { CELLS } from './finishes.js';

const V = ([t, y, s]) => new THREE.Vector3(t, y, -s);

/** Teaches a Kit two things: materials of the form { base, tint } (the colour goes into the geometry), and lighter rounded boxes. */
export function tune(K) {
  const add = K.add.bind(K);
  K.add = (geom, mat, o) => {
    if (!mat || !mat.base) return add(geom, mat, o);
    const g = add(geom, mat.base, o), n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) mat.tint.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  K.rbox = (t0, t1, s0, s1, y0, y1, mat, r = 0.05, o = {}) => {
    const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0);
    const g = new RoundedBoxGeometry(w, h, d, o.seg ?? (r > 0.045 ? 2 : 1), Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
    return K.add(g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2), mat, o);
  };
  return K;
}

// ------------------------------------------------------------------ outlines

/** Outline [[t, s], ...] with its corners eased to radius r (n points each); the two ends stay put. */
export function fillet(pts, r, n = 4) {
  const out = [pts[0]], at = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], d = Math.min(Array.isArray(r) ? r[i] : r, len(a, b) * 0.48, len(b, c) * 0.48);
    if (d < 1e-3) { out.push(b); continue; }
    const p = at(b, a, d / len(a, b)), q = at(b, c, d / len(b, c));
    for (let k = 0; k <= n; k++) { const f = k / n; out.push(at(at(p, b, f), at(b, q, f), f)); }
  }
  return [...out, pts[pts.length - 1]];
}
/** The same for a closed outline. */
export const filletAll = (pts, r, n = 4) => { const L = pts.length, m = [(pts[L - 1][0] + pts[0][0]) / 2, (pts[L - 1][1] + pts[0][1]) / 2]; return fillet([m, ...pts, m], r, n).slice(0, -1); };

/** Open outline moved to its right by d (a number, or a function of the point); its ends stay at the same s. */
export function inset(pts, d) {
  const nrm = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; };
  return pts.map((p, i) => {
    const e = typeof d === 'function' ? d(p) : d, a = nrm(pts[Math.max(i - 1, 0)], pts[Math.max(i, 1)]), b = nrm(pts[Math.min(i, pts.length - 2)], pts[Math.min(i + 1, pts.length - 1)]);
    let x = a[0] + b[0], y = a[1] + b[1]; const l = Math.hypot(x, y) || 1, k = 1 / Math.max(0.45, (x * a[0] + y * a[1]) / l); x /= l; y /= l;
    return i === 0 || i === pts.length - 1 ? [p[0] + x * k * e, p[1]] : [p[0] + x * k * e, p[1] + y * k * e];
  });
}

// ------------------------------------------------------------------ surfaces

/** Level panel from an outline [[t, s], ...], seen from above (or from below with up = false). */
export function lid(K, poly, y, mat, up = true, o = {}) {
  const f = up ? 1 : -1, path = (P) => P.map(([t, s]) => new THREE.Vector2(t, f * s)), sh = new THREE.Shape(path(poly));
  for (const h of o.holes || []) sh.holes.push(new THREE.Path(path(h)));
  return K.add(new THREE.ShapeGeometry(sh).rotateX((-f * Math.PI) / 2).translate(0, y, 0), mat, o);
}

/** Smooth skin through a row of closed rings of [t, y, s] points; caps: which ends to close. */
export function loft(K, rings, mat, caps = [1, 1], o) {
  const R = rings.map((r) => r.map(V)), nj = R[0].length, pos = [], idx = [], mid = R.map((r) => r.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / nj));
  for (const r of R) for (const p of r) pos.push(p.x, p.y, p.z);
  const i0 = Math.min(R.length - 2, R.length >> 1), a = R[i0][0], n = new THREE.Vector3().crossVectors(R[i0][1].clone().sub(a), R[i0 + 1][0].clone().sub(a));
  const flip = n.dot(a.clone().sub(mid[i0])) < 0;
  const tri = (a1, b1, c1) => (flip ? idx.push(a1, c1, b1) : idx.push(a1, b1, c1));
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < nj; j++) {
    const p = i * nj + j, q = i * nj + ((j + 1) % nj); tri(p, q, q + nj); tri(p, q + nj, p + nj);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  K.add(g, mat, o);
  [0, R.length - 1].forEach((i, e) => {
    if (!caps[e]) return;
    const q = [], out = e ? mid[i].clone().sub(mid[i - 1]) : mid[0].clone().sub(mid[1]);
    for (let j = 0; j < nj; j++) { const b = R[i][j], c = R[i][(j + 1) % nj], m = mid[i]; const w = b.clone().sub(m).cross(c.clone().sub(m)).dot(out) > 0 ? [m, b, c] : [m, c, b]; for (const p of w) q.push(p.x, p.y, p.z); }
    const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); c.computeVertexNormals(); K.add(c, mat, o);
  });
}

/** Round tube along a polyline whose corners are eased. Smooth-shaded, so six sides are enough for rails. */
export function tube(K, pts, r, mat, { seg = 6, bend = 0.07 } = {}) {
  const P = pts.map(V), path = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const [a, b, c] = [P[i - 1], P[i], P[i + 1]], la = a.distanceTo(b), lc = b.distanceTo(c), d = Math.min(bend, la * 0.48, lc * 0.48);
    const p = b.clone().lerp(a, d / la), q = b.clone().lerp(c, d / lc);
    path.push(p, p.clone().add(q).multiplyScalar(0.25).addScaledVector(b, 0.5), q);
  }
  path.push(P[P.length - 1]);
  const pos = [], nor = [], idx = [], T = path.map((p, i) => path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize());
  let n = new THREE.Vector3(0, 1, 0); if (Math.abs(T[0].y) > 0.9) n.set(1, 0, 0);
  path.forEach((p, i) => {
    n.addScaledVector(T[i], -n.dot(T[i])).normalize(); const b = new THREE.Vector3().crossVectors(T[i], n);
    for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2, d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)); nor.push(d.x, d.y, d.z); pos.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); }
    if (i) for (let j = 0; j < seg; j++) { const q = (i - 1) * seg + j, w = (i - 1) * seg + ((j + 1) % seg); idx.push(q, w, w + seg, q, w + seg, q + seg); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return K.add(g, mat);
}

/** Turned part standing at (t, y, s): profile is [[radius, height], ...] from the bottom up. */
export const lathe = (K, t, y, s, profile, mat, seg = 12) => K.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(Math.max(r, 1e-4), h)), seg).translate(t, y, -s), mat);

/** Flat shape of some thickness in any plane: poly is [[x, y], ...] along the axes ax and ay ([t, y, s] directions) from o, growing by depth towards ax x ay. */
export function plate(K, o, ax, ay, poly, depth, mat, holes = []) {
  const X = V(ax).normalize(), Yy = V(ay).normalize(), Z = X.clone().cross(Yy), path = (P) => P.map(([x, y]) => new THREE.Vector2(x, y)), sh = new THREE.Shape(path(poly));
  for (const h of holes) sh.holes.push(new THREE.Path(path(h)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.abs(depth), bevelEnabled: false, curveSegments: 4 });
  if (depth < 0) g.translate(0, 0, depth);
  return K.add(g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Yy, Z).setPosition(V(o))), mat);
}
export const rounded = (x0, x1, y0, y1, r, n = 3) => filletAll([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);

/** A picture from the decal sheet on four corners: bottom left, bottom right, top right, top left as the viewer sees them. */
export function decal(K, M, name, pts, face, o = {}) {
  const g = K.quad(pts, M.decal, { face, ...o }), [u0, v0, u1, v1] = CELLS[name], P = g.attributes.position, c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], W = pts.map(V), p = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const k = W.reduce((b, q, j) => (q.distanceToSquared(p) < W[b].distanceToSquared(p) ? j : b), 0); g.attributes.uv.setXY(i, ...c[k]); }
}

// --------------------------------------------------------------- soft goods

/** Scatter cushion resting on a seat at (t, y, s), facing `heading` (degrees clockwise from the bow) and leaning back. */
export function pillow(K, M, mat, t, y, s, heading, size = 0.42, lean = 0.32, wide = 1) {
  const n = 5, at = (i) => (2 * i) / n - 1, cell = mat.cell && CELLS[mat.cell];
  for (const f of [1, -1]) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const x = at(i), v = at(j), puff = 0.085 * Math.pow((1 - x ** 4) * (1 - v ** 4), 0.55);
      pos.push(x * (1 - 0.06 * (1 - v * v)) * size * wide * 0.5, v * (1 - 0.06 * (1 - x * x)) * size * 0.5, f * puff); uv.push((x + 1) / 2, (v + 1) / 2);
      if (i < n && j < n) { const a = i * (n + 1) + j, b = a + n + 1; if (f > 0) idx.push(a, b, b + 1, a, b + 1, a + 1); else idx.push(a, b + 1, b, a, a + 1, b + 1); }
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    g = g.toNonIndexed(); const keep = g.attributes.uv.clone();
    g.rotateX(-lean); g.rotateY(Math.PI - (heading * Math.PI) / 180); g.translate(t, y + (size / 2) * Math.cos(lean) + 0.01, -s);
    const out = K.add(g, cell ? M.decal : mat);
    if (cell) for (let i = 0; i < keep.count; i++) out.attributes.uv.setXY(i, lerp(cell[0], cell[2], keep.getX(i)), lerp(cell[1], cell[3], keep.getY(i)));
  }
}

/** Curtain gathered between two plan points and drawn in at the height `tie` by its band. */
export function drape(K, M, [t0, s0], [t1, s1], y0, y1, { tie = null, deep = 0.045, pleats = 4 } = {}) {
  const L = Math.hypot(t1 - t0, s1 - s0), ux = (t1 - t0) / L, us = (s1 - s0) / L, cx = (t0 + t1) / 2, cs = (s0 + s1) / 2, n = pleats * 2;
  const ring = (y, w) => {
    const r = []; for (const f of [1, -1]) for (let i = 0; i <= n; i++) { const x = (f > 0 ? i / n : 1 - i / n) - 0.5, d = f * (0.4 + (i % 2 ? 0.6 : 0.1)) * deep * 0.5; r.push([cx + ux * x * L * w - us * d, y, cs + us * x * L * w + ux * d]); }
    return r;
  };
  const rings = tie == null ? [ring(y0, 1), ring(lerp(y0, y1, 0.5), 0.94), ring(y1, 1)] : [ring(y0, 0.86), ring(tie - 0.07, 0.62), ring(tie, 0.42), ring(tie + 0.09, 0.6), ring(y1, 1)];
  loft(K, rings, M.curtain, [1, 0]);
  if (tie != null) loft(K, [tie - 0.018, tie + 0.018].map((y) => ring(y, 0.46).filter((_, i) => i % 2 === 0)), M.curtain, [1, 1]);
}

/** A run of box cushions: breaks along t or s leave a thin shadow gap between neighbours. A welt in a darker shade runs round the top of each (interior photos 24 and 25). */
export function pads(K, mat, [t0, t1], [s0, s1], [y0, y1], { nt = 1, ns = 1, r = 0.045 } = {}) {
  const g = 0.004, pip = mat.base ? { base: mat.base, tint: mat.tint.clone().multiplyScalar(0.78) } : mat, d = r * 0.29, y = y1 - d;
  for (let i = 0; i < nt; i++) for (let j = 0; j < ns; j++) {
    const a = lerp(t0, t1, i / nt) + g, b = lerp(t0, t1, (i + 1) / nt) - g, c = lerp(s0, s1, j / ns) + g, e = lerp(s0, s1, (j + 1) / ns) - g;
    K.rbox(a, b, c, e, y0, y1, mat, r, { seg: 2 });
    const m = (c + e) / 2; tube(K, [[a + d, y, m], [a + d, y, e - d], [b - d, y, e - d], [b - d, y, c + d], [a + d, y, c + d], [a + d, y, m]], 0.0055, pip, { seg: 4, bend: r * 0.7 });
  }
}

// ------------------------------------------------------------ deck hardware

/** Self-tailing winch: flared black base with a red line, drum with its turns of rope, bright top. */
export function winch(K, M, t, y, s, k = 1, rope = M.dim) {
  const P = (a) => a.map(([r, h]) => [r * k, h * k]);
  lathe(K, t, y, s, P([[0.148, 0], [0.15, 0.035], [0.14, 0.05]]), M.black, 14); lathe(K, t, y, s, P([[0.142, 0.05], [0.142, 0.056]]), M.satin(0xa5281f), 14);
  lathe(K, t, y, s, P([[0.14, 0.056], [0.125, 0.085], [0.09, 0.105], [0.088, 0.115]]), M.black, 14);
  if (rope) lathe(K, t, y, s, P([[0.088, 0.112], [0.104, 0.12], [0.1, 0.135], [0.104, 0.15], [0.1, 0.165], [0.09, 0.172]]), rope, 12);
  lathe(K, t, y, s, P([[0.085, 0.112], [0.085, 0.185], [0.112, 0.19], [0.115, 0.2], [0.1, 0.206], [0.11, 0.212], [0.108, 0.225], [0.06, 0.238], [0.03, 0.238], [0.028, 0.225], [0, 0.225]]), M.steel, 14);
}

/** Mooring cleat along the side of the deck. */
export function cleat(K, M, t, y, s, len = 0.27) {
  for (const d of [-0.055, 0.055]) K.rod([t, y, s + d], [t, y + 0.05, s + d], 0.013, M.steel, { seg: 6, r2: 0.01 });
  for (const f of [-1, 1]) K.rod([t, y + 0.052, s], [t, y + 0.06, s + (f * len) / 2], 0.014, M.steel, { seg: 6, r2: 0.008 });
  K.box(t - 0.03, t + 0.03, s - 0.1, s + 0.1, y, y + 0.006, M.steel);
}

/** Bank of rope clutches: black bodies with their levers, ropes running fore and aft. */
export function clutches(K, M, t, y, s, n, colours = []) {
  for (let i = 0; i < n; i++) {
    const x = t + (i - (n - 1) / 2) * 0.042;
    plate(K, [x - 0.018, y, s - 0.085], [0, 0, 1], [0, 1, 0], [[0, 0], [0.17, 0], [0.17, 0.035], [0.12, 0.062], [0.03, 0.07], [0, 0.045]], 0.036, M.black);
    K.box(x - 0.012, x + 0.012, s - 0.12, s + 0.03, y + 0.07, y + 0.08, M.black);
    if (colours[i]) K.rod([x, y + 0.03, s + 0.08], [x, y + 0.03, s - 0.16], 0.006, colours[i], { seg: 5 });
  }
}

/** Single block with a steel shackle, hung or stood at a point. */
export function block(K, M, t, y, s, r = 0.04) {
  K.rod([t - r * 0.45, y, s], [t + r * 0.45, y, s], r, M.black, { seg: 10 });
  K.rod([t - r * 0.5, y, s], [t + r * 0.5, y, s], r * 0.35, M.steel, { seg: 6 });
}

/** Flush deck hatch: dark pane in a slim frame, two handles and the hinges. */
export function hatch(K, M, t0, t1, s0, s1, y) {
  const d = 0.028, h = y((s0 + s1) / 2), w = y(s0) - y(s1);
  plate(K, [t0, y(s0), s0], [1, 0, 0], [0, -w, s1 - s0], rounded(0, t1 - t0, 0, s1 - s0, 0.04), 0.016, M.alu);
  plate(K, [t0 + d, y(s0) + 0.016, s0 + d], [1, 0, 0], [0, -w, s1 - s0], rounded(0, t1 - t0 - 2 * d, 0, s1 - s0 - 2 * d, 0.03), 0.006, M.darkGlass);
  for (const f of [0.22, 0.78]) {
    const s = s0 + 0.06, t = lerp(t0, t1, f); K.box(t - 0.012, t + 0.012, s - 0.035, s + 0.035, y(s) + 0.022, y(s) + 0.03, M.black);
    K.box(t - 0.025, t + 0.025, s1 - 0.016, s1 + 0.012, y(s1) + 0.004, y(s1) + 0.022, M.alu);
  }
  return h;
}

// --------------------------------------------------------- joinery and fittings

/**
 * Door and drawer fronts standing 12 mm off a carcass, with dark gaps between them. The carcass face lies at `at` on
 * the axis 'u' (fore-and-aft face, at = |t|) or 's' (athwartships face); dir is the side they show. xs and ys are the
 * breaks along and up it; vert turns the grain upright. grip(i, j) names the handle: 'knob', 'bar', 'barL', 'barR', 'edge' or nothing.
 */
export function fronts(H, M, axis, at, dir, xs, ys, mat, grip = () => null, { proud = 0.012, vert = false } = {}) {
  const g = 0.0035, a = at, b = at + dir * proud, box = (x0, x1, y0, y1, d0, d1, m) => (axis === 'u' ? H.box(d0, d1, x0, x1, y0, y1, m) : H.box(x0, x1, d0, d1, y0, y1, m));
  const face = axis === 'u' ? [dir, 0, 0] : [0, 0, -dir], P = (x, y, d) => (axis === 'u' ? [d, y, x] : [x, y, d]), X0 = xs[0], X1 = xs[xs.length - 1], Y0 = ys[0], Y1 = ys[ys.length - 1];
  H.quad([P(X0, Y0, a + dir * 0.002), P(X1, Y0, a + dir * 0.002), P(X1, Y1, a + dir * 0.002), P(X0, Y1, a + dir * 0.002)], M.gap, { face });
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const [x0, x1, y0, y1] = [xs[i] + g, xs[i + 1] - g, ys[j] + g, ys[j + 1] - g], k = grip(i, j), leaf = box(x0, x1, y0, y1, a, b, mat);
    if (vert) upright(leaf);
    const c = (x, y, w, h, o0 = 0.018, o1 = 0.026) => box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, b + dir * o0, b + dir * o1, M.steel);
    const post = (x, y) => box(x - 0.005, x + 0.005, y - 0.005, y + 0.005, b, b + dir * 0.02, M.steel);
    if (k === 'knob') { const x = (x0 + x1) / 2, y = y1 - Math.min(0.06, (y1 - y0) / 2); H.rod(P(x, y, b), P(x, y, b + dir * 0.012), 0.016, M.steel, { seg: 10 }); H.rod(P(x, y, b + dir * 0.012), P(x, y, b + dir * 0.0135), 0.009, M.black, { seg: 8 }); }
    if (k === 'bar') { const x = (x0 + x1) / 2, y = y1 - 0.045; c(x, y, 0.16, 0.011); post(x - 0.07, y); post(x + 0.07, y); }
    if (k === 'edge') box(x0 + 0.06, x1 - 0.06, y1 - 0.008, y1 + 0.003, b - dir * 0.004, b + dir * 0.016, M.steel);
    if (k === 'barL' || k === 'barR') { const x = k === 'barL' ? x0 + 0.04 : x1 - 0.04, y = clamp(y1 - 0.2, y0 + 0.14, y1); c(x, y, 0.014, 0.22); post(x, y - 0.1); post(x, y + 0.1); }
  }
}

/** A picture on an upright panel: axis 't' (a fore-and-aft face at that t) or 's'; dir +1 shows to starboard or forward. */
export function pic(K, M, name, axis, at, dir, a, b, y0, y1, o) {
  const P = (x, y) => (axis === 't' ? [at, y, x] : [x, y, at]), [l, r] = (axis === 't' ? dir < 0 : dir > 0) ? [b, a] : [a, b];
  decal(K, M, name, [P(l, y0), P(r, y0), P(r, y1), P(l, y1)], axis === 't' ? [dir, 0, 0] : [0, 0, -dir], o);
}

/** Light strip along the foot of the joinery; the room is to the right of the path [[t, s], ...]. */
export function kick(K, M, pts, y, h = 0.085) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], q = (p, yy) => [p[0] + n[0] * 0.003, yy, p[1] + n[1] * 0.003];
    decal(K, M, 'glow', [q(a, y), q(b, y), q(b, y + h), q(a, y + h)], [n[0], 0, -n[1]]);
  }
}

/** A few books standing (or lying, with flat) along s from a corner, spines towards +-t (face). */
export function books(K, M, t, y, s, face, n = 5, flat = false) {
  const C = [0x31506b, 0xd9d2c4, 0x7c2f28, 0xc9a15c, 0x3d4a3f, 0xe9e6df, 0x24343f]; let x = 0;
  for (let i = 0; i < n; i++) {
    const w = 0.02 + 0.013 * ((i * 7) % 4) * 0.6, h = 0.19 + 0.02 * ((i * 5) % 3), d = 0.14, m = M.satin(C[(i * 3 + n) % 7]);
    if (flat) K.box(t - 0.1 + i * 0.008, t + 0.1 - i * 0.006, s - 0.07, s + 0.07 - i * 0.004, y + x, y + x + w, m); else K.box(t, t - face * d, s + x, s + x + w, y, y + h, m);
    x += w + 0.001;
  }
}

/** Turns the wood grain of a part upright. */
export function upright(g) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getY(i), a.getX(i)); return g; }

/** Square recessed downlight in a ceiling at height y. */
export function spot(K, M, t, y, s, w = 0.032) {
  const q = (d, h, mat) => K.quad([[t - d, h, s - d], [t + d, h, s - d], [t + d, h, s + d], [t - d, h, s + d]], mat, { face: [0, -1, 0] });
  q(w, y - 0.002, M.steel); q(w * 0.62, y - 0.0035, M.lamp);
}

/** Bedside lamp: turned dark wooden foot and a cloth shade. */
export function lamp(K, M, t, y, s, k = 1) {
  lathe(K, t, y, s, [[0.052 * k, 0], [0.052 * k, 0.16 * k], [0.02 * k, 0.165 * k], [0.012 * k, 0.2 * k]], M.satin(0x3a2a20), 10);
  lathe(K, t, y, s, [[0.105 * k, 0.17 * k], [0.1 * k, 0.36 * k]], M.cloth(0xe4d7c2), 14); lathe(K, t, y, s, [[0.1 * k, 0.355 * k], [0.0, 0.356 * k]], M.linen, 14);
}

/** Round woven basket or wooden bowl. */
export const bowl = (K, mat, t, y, s, r, h) => { lathe(K, t, y, s, [[r * 0.7, 0], [r, h * 0.6], [r * 0.97, h]], mat, 12); lathe(K, t, y, s, [[r * 0.97, h], [r * 0.6, h * 0.35], [0, h * 0.3]], mat, 12); };

/** Leafy plant or a bunch of dried grasses: a few thin blades. */
export function sprig(K, mat, t, y, s, r, h, n = 16) {
  for (let i = 0; i < n; i++) { const a = i * 2.4, k = 0.35 + 0.65 * ((i * 0.618) % 1); K.rod([t + Math.cos(a) * r * 0.15, y, s + Math.sin(a) * r * 0.15], [t + Math.cos(a) * r * k, y + h * (0.65 + 0.35 * ((i * 0.37) % 1)), s + Math.sin(a) * r * k], r * 0.022, mat, { seg: 4, r2: r * 0.04 }); }
}

/** Basin or sink mixer: upright, spout towards [dt, ds], lever on top. */
export function tap(K, M, t, y, s, [dt, ds], h = 0.16, reach = 0.13) {
  K.rod([t, y, s], [t, y + h, s], 0.017, M.steel, { seg: 8 }); K.rod([t, y + h * 0.72, s], [t + dt * reach, y + h * 0.66, s + ds * reach], 0.012, M.steel, { seg: 8 });
  K.rod([t, y + h, s], [t + dt * reach * 0.75, y + h + 0.018, s + ds * reach * 0.75], 0.007, M.steel, { seg: 6 });
}

/** Closed outline drawn in by d all round. */
export function shrink(poly, d) {
  const area = poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), P = area > 0 ? poly.slice().reverse() : poly;
  return inset([P[P.length - 1], ...P, P[0]], d).slice(1, -1);
}

/** Solid of any plan shape with softened top and bottom edges: seat pads, table tops, mouldings. levels: [[inset, y], ...] from the bottom. */
export function solid(K, poly, levels, mat, caps = [1, 1], o) { loft(K, levels.map(([d, y]) => shrink(poly, d).map(([t, s]) => [t, y, s])), mat, caps, o); }
export const soft = (K, poly, y0, y1, mat, r = 0.04, o) => solid(K, poly, [[r * 0.6, y0], [0, y0 + r * 0.6], [0, y1 - r], [r * 0.3, y1 - r * 0.28], [r, y1]], mat, [1, 1], o);

/** Rounded box turned about the athwartships axis (and then about the vertical), for leaning backs. */
export function leaning(K, t, y, s, w, h, d, lean, mat, { turn = 0, r = 0.045, seg = 2 } = {}) {
  return K.add(new RoundedBoxGeometry(w, h, d, seg, r).rotateX(lean).rotateY((-turn * Math.PI) / 180).translate(t, y, -s), mat);
}
