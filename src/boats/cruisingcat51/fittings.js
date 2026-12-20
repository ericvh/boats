// Hardware and joinery used all over the boat: bent tube, turned parts, winches, cleats, hatches,
// cabinet fronts, lamps, taps. Positions are [t, y, s] like everything else; `face` is a world normal.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = ([t, y, s]) => new THREE.Vector3(t, y, -s);
const UP = new THREE.Vector3(0, 1, 0);

/** Rounds the corners of a polyline of Vector3: each inner corner becomes a curve starting `R` before it. */
function fillet(p, R, n, closed) {
  if (!R) return p;
  const out = [], m = p.length;
  for (let i = 0; i < m; i++) {
    if (!closed && (i === 0 || i === m - 1)) { out.push(p[i]); continue; }
    const a = p[(i + m - 1) % m], b = p[i], c = p[(i + 1) % m], d = Math.min(R, a.distanceTo(b) * 0.49, c.distanceTo(b) * 0.49);
    const A = b.clone().addScaledVector(a.clone().sub(b).normalize(), d), B = b.clone().addScaledVector(c.clone().sub(b).normalize(), d);
    for (let k = 0; k <= n; k++) { const f = k / n; out.push(A.clone().multiplyScalar((1 - f) ** 2).addScaledVector(b, 2 * f * (1 - f)).addScaledVector(B, f * f)); }
  }
  return out;
}

/** Bent round tube through points. o: seg (facets round), bend (corner radius), n (pieces per bend), closed, r2 (radius at the far end). */
export function tube(K, pts, r, mat, o = {}) {
  const { seg = 6, bend = 0, n = 3, closed = false, r2 = r } = o, P = fillet(pts.map(V), bend, n, closed), m = P.length, pos = [], nor = [], idx = [];
  const N = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), q = new THREE.Quaternion(), last = new THREE.Vector3();
  for (let i = 0; i < m + (closed ? 1 : 0); i++) {
    const k = i % m, a = P[closed ? (k + m - 1) % m : Math.max(0, k - 1)], b = P[closed ? (k + 1) % m : Math.min(m - 1, k + 1)];
    T.subVectors(b, a).normalize();
    if (i === 0) { N.crossVectors(T, Math.abs(T.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize(); } else N.applyQuaternion(q.setFromUnitVectors(last, T));
    last.copy(T); B.crossVectors(T, N);
    const R = r + ((r2 - r) * i) / (m - 1 || 1);
    for (let j = 0; j <= seg; j++) {
      const w = (j / seg) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), x = N.x * c + B.x * s, y = N.y * c + B.y * s, z = N.z * c + B.z * s;
      nor.push(x, y, z); pos.push(P[k].x + x * R, P[k].y + y * R, P[k].z + z * R);
      if (i && j) { const d = i * (seg + 1) + j, e = d - seg - 1; idx.push(e - 1, d, e, e - 1, d - 1, d); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return K.add(g, mat);
}

/** Turned part: profile [[radius, height], ...] standing at `at`, along `dir` (world vector, up by default). */
export function lathe(K, at, prof, mat, seg = 12, dir) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  if (dir) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize()));
  g.translate(at[0], at[1], -at[2]);
  return K.add(g, mat);
}
export const disc = (K, at, r, h, mat, dir, seg = 12) => lathe(K, at, [[0, h], [r, h], [r, 0]].reverse(), mat, seg, dir);
export function ring(K, at, R, r, mat, dir = [0, 1, 0], seg = 20, tubeSeg = 6) {
  const g = new THREE.TorusGeometry(R, r, tubeSeg, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...dir).normalize()));
  g.translate(at[0], at[1], -at[2]);
  return K.add(g, mat);
}

/** Plan outline of a rectangle with rounded corners; R may be one radius or four: aft-port, aft-stbd, fwd-stbd, fwd-port. */
export function rr(t0, t1, s0, s1, R, n = 4) {
  const r = Array.isArray(R) ? R : [R, R, R, R], out = [];
  [[t0, s0, 1, 1, 180], [t1, s0, -1, 1, 270], [t1, s1, -1, -1, 0], [t0, s1, 1, -1, 90]].forEach(([t, s, dt, ds, a0], i) => {
    if (!r[i]) { out.push([t, s]); return; }
    for (let k = 0; k <= n; k++) { const a = ((a0 + (90 * k) / n) * Math.PI) / 180; out.push([t + dt * r[i] + r[i] * Math.cos(a), s + ds * r[i] + r[i] * Math.sin(a)]); }
  });
  return out;
}

/** Flat slab from a plan outline with softened edges (worktops, table tops, mattresses). */
export function slab(K, poly, y0, y1, mat, b = 0.012, o = {}) {
  const sh = new THREE.Shape(poly.map(([t, s]) => new THREE.Vector2(t, s)));
  for (const h of o.holes || []) sh.holes.push(new THREE.Path(h.map(([t, s]) => new THREE.Vector2(t, s))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: o.seg || 2 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0);
  return K.add(g, mat, o);
}

/** Half-round edge moulding along an open plan outline [[t, s], ...], bulging outwards by `b`, between two heights. */
export function edge(K, line, y0, y1, b, mat, side = 1, n = 4) {
  const P = line.map(([t, s], i) => {
    const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], dx = c[0] - a[0], ds = c[1] - a[1], L = Math.hypot(dx, ds) || 1;
    const nt = (side * ds) / L, ns = (-side * dx) / L;
    return Array.from({ length: n + 1 }, (_, k) => { const f = -Math.PI / 2 + (Math.PI * k) / n; return new THREE.Vector3(t + nt * b * Math.cos(f), (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sin(f), -(s + ns * b * Math.cos(f))); });
  });
  const i = P.length >> 1, a = line[Math.max(0, i - 1)], c = line[i];
  return K.grid(P, mat, { face: [side * (c[1] - a[1]), 0, side * (c[0] - a[0])] });
}

/** Box turned about the vertical (heading: degrees clockwise from the bow) and then leaned back about its foot; [t, y, s] is the middle of its foot. */
export function block(K, [t, y, s], w, h, d, mat, { heading = 0, lean = 0, r = 0, seg = 1 } = {}) {
  const g = r ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0); g.rotateX(lean); g.rotateY((-heading * Math.PI) / 180); g.translate(t, y, -s);
  return K.add(g, mat);
}

/** Profile [[s, y], ...] extruded athwartships from t0 to t1, with softened edges (consoles, beams, wedges). */
export function loaf(K, prof, t0, t1, mat, b = 0.012, o = {}) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(prof.map(([s, y]) => new THREE.Vector2(s, y))), { depth: t1 - t0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: o.seg || 2 });
  g.rotateY(Math.PI / 2); g.translate(t0 + b, 0, 0);
  return K.add(g, mat, o);
}

/** Straight bar of rectangular section w x h between two points, its edges rounded by r. */
export function bar(K, a, b, w, h, mat, r = 0, seg = 1) {
  const A = V(a), B = V(b), L = A.distanceTo(B), g = r ? new RoundedBoxGeometry(w, h, L, seg, r) : new THREE.BoxGeometry(w, h, L);
  g.applyMatrix4(new THREE.Matrix4().lookAt(A, B, Math.abs(B.y - A.y) > 0.95 * L ? new THREE.Vector3(0, 0, 1) : UP));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return K.add(g, mat);
}

/** Closed skin through a row of rings (arrays of [t, y, s], same length), with flat ends. */
export function loft(K, rings, mat, ends = true) {
  const R = rings.map((r) => [...r, r[0]].map(V)), c = (r) => r.slice(1).reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / (r.length - 1));
  const a = c(R[0]), n = R[0][1].clone().sub(R[0][0]).cross(R[1][0].clone().sub(R[0][0]));
  const out = n.dot(R[0][0].clone().sub(a)) > 0;
  K.grid(R, mat, { flip: out });
  if (ends) for (const [r, f] of [[R[0], out], [R[R.length - 1], !out]]) K.grid([r, r.map(() => c(r))], mat, { flip: !f });
}

// ------------------------------------------------------------------ deck hardware

/** Self-tailing winch: black skirt and drum, chrome top with the stripper arm. */
export function winch(K, P, [t, y, s], k = 1, turns) {
  lathe(K, [t, y, s], [[0.125, 0], [0.125, 0.02], [0.115, 0.075], [0.085, 0.1], [0.078, 0.14], [0.086, 0.185], [0.1, 0.192]].map(([r, h]) => [r * k, h * k]), P.winch, 16);
  lathe(K, [t, y, s], [[0.1, 0.192], [0.1, 0.2], [0.07, 0.208], [0.1, 0.216], [0.1, 0.226], [0.05, 0.236], [0.022, 0.236], [0.02, 0.228], [0, 0.228]].map(([r, h]) => [r * k, h * k]), P.steel, 16);
  K.box(t - 0.012 * k, t + 0.012 * k, s + 0.07 * k, s + 0.11 * k, y + 0.17 * k, y + 0.225 * k, P.steel);
  if (turns) for (let i = 0; i < 3; i++) ring(K, [t, y + (0.118 + i * 0.019) * k, s], 0.088 * k, 0.009, turns, [0, 1, 0], 14, 4);
}

/** Folding T-shaped mooring cleat, lying along the rail. */
export function cleat(K, P, [t, y, s], L = 0.26) {
  for (const d of [-0.045, 0.045]) K.rod([t, y - 0.01, s + d], [t, y + 0.05, s + d], 0.013, P.steel, { seg: 6 });
  tube(K, [[t, y + 0.052, s - L / 2], [t, y + 0.056, s - 0.05], [t, y + 0.056, s + 0.05], [t, y + 0.052, s + L / 2]], 0.013, P.steel);
}

/** Stanchion with its foot casting and cap. */
export function stanchion(K, P, [t, y, s], h = 0.62) {
  lathe(K, [t, y, s], [[0.034, 0], [0.034, 0.008], [0.019, 0.016], [0.018, 0.075]], P.steel, 8);
  K.rod([t, y, s], [t, y + h, s], 0.0125, P.steel, { seg: 6 });
}

/** Closed frame of round bar in the plane of a window: centre, half sizes, along and up directions [t, y, s]. */
export function frameRing(K, c, a, b, along, up, r, mat, R = 0.05) {
  const at = (x, y) => c.map((v, i) => v + along[i] * x + up[i] * y);
  return tube(K, [at(-a, -b), at(a, -b), at(a, b), at(-a, b)], r, mat, { closed: true, bend: R, n: 2, seg: 4 });
}

/** Square downlight: steel bezel and lit centre, set in a ceiling at height y. */
export function downlight(K, M, t, s, y, w = 0.045) {
  K.faces(t - w, t + w, s - w, s + w, y - 0.006, y, M.steel, ['bottom', '+t', '-t', 'aft', 'fwd']);
  K.quad([[t - w * 0.55, y - 0.0085, s - w * 0.55], [t + w * 0.55, y - 0.0085, s - w * 0.55], [t + w * 0.55, y - 0.0085, s + w * 0.55], [t - w * 0.55, y - 0.0085, s + w * 0.55]], M.lamp, { face: [0, -1, 0] });
}

// ------------------------------------------------------------------------ joinery

/**
 * Doors and drawer fronts standing 16 mm proud of a dark carcass, so that real shadow gaps show between them.
 * axis 't': the fronts lie in a plane of constant t = at and run along s; axis 's': the other way about.
 * dir: which way they look (+1 = towards larger t or s). items: [a0, a1, y0, y1, material, handle];
 * handle: 'slot' (black plate let into the top edge), 'slotB' (bottom edge), 'side' (upright bar at the a1 edge), 'sideA', 'knob'.
 */
export function fronts(K, M, axis, at, dir, items, o = {}) {
  const d = o.d ?? 0.016, g = 0.003, flat = axis === 't';
  const F = flat ? (a0, a1, y0, y1, p0, p1, mat, sides) => K.faces(p0, p1, a0, a1, y0, y1, mat, sides) : (a0, a1, y0, y1, p0, p1, mat, sides) => K.faces(a0, a1, Math.min(p0, p1), Math.max(p0, p1), y0, y1, mat, sides);
  const face = flat ? (dir > 0 ? '+t' : '-t') : dir > 0 ? 'fwd' : 'aft', ends = flat ? ['aft', 'fwd'] : ['-t', '+t'];
  const A0 = Math.min(...items.map((i) => i[0])), A1 = Math.max(...items.map((i) => i[1])), Y0 = Math.min(...items.map((i) => i[2])), Y1 = Math.max(...items.map((i) => i[3]));
  if (!o.bare) F(A0, A1, Y0, Y1, at, at + dir * 0.002, M.gap, [face]);
  for (const [a0, a1, y0, y1, mat, handle] of items) {
    F(a0 + g, a1 - g, y0 + g, y1 - g, at, at + dir * d, mat, [face, 'top', 'bottom', ...ends]);
    if (!handle) continue;
    const am = (a0 + a1) / 2, h = handle === 'knob' ? [am - 0.016, am + 0.016, y1 - 0.06, y1 - 0.028] : handle === 'slot' ? [am - 0.055, am + 0.055, y1 - 0.034, y1 - 0.002] : handle === 'slotB' ? [am - 0.055, am + 0.055, y0 + 0.002, y0 + 0.03]
      : handle === 'slotL' ? [a0 + 0.01, a0 + 0.11, y1 - 0.034, y1 - 0.002] : handle === 'slotR' ? [a1 - 0.11, a1 - 0.01, y1 - 0.034, y1 - 0.002] : handle === 'sideA' ? [a0 + 0.02, a0 + 0.034, (y0 + y1) / 2 - 0.11, (y0 + y1) / 2 + 0.11] : [a1 - 0.034, a1 - 0.02, (y0 + y1) / 2 - 0.11, (y0 + y1) / 2 + 0.11];
    F(...h, at + dir * d, at + dir * (d + 0.007), M.black, [face, 'top', 'bottom', ...ends]);
  }
}

/** Hinged door standing open: hinge at [t, s], leaf running along `heading` (degrees clockwise from the bow). */
export function leaf(K, M, [t, s], y0, y1, w, heading, mat, knobSide = 1) {
  const a = (heading * Math.PI) / 180, dt = Math.sin(a), ds = Math.cos(a), c = [t + (dt * w) / 2, s + (ds * w) / 2];
  block(K, [c[0], y0, c[1]], 0.035, y1 - y0, w, mat, { heading });
  const k = [t + dt * (w - 0.07), s + ds * (w - 0.07)], n = [ds * knobSide, -dt * knobSide], y = y0 + 0.95;
  const p = (o, l) => [k[0] + n[0] * o - dt * l, y, k[1] + n[1] * o - ds * l];
  tube(K, [p(0.015, 0), p(0.055, 0), p(0.055, 0.11)], 0.008, M.steel, { bend: 0.015, n: 2 });
  block(K, [k[0] + n[0] * 0.019, y - 0.09, k[1] + n[1] * 0.019], 0.006, 0.12, 0.045, M.steel, { heading });
}

/** Bendy reading lamp growing from a wall at `at`; out = direction it leans, [t, s]. */
export function readingLamp(K, M, at, out, up = 0.2) {
  const [t, y, s] = at, [a, b] = out, e = [t + a * 0.1, y + up - 0.015, s + b * 0.1];
  block(K, [t + a * 0.006, y - 0.03, s + b * 0.006], 0.03, 0.06, 0.03, M.black);
  tube(K, [at, [t + a * 0.03, y + up * 0.55, s + b * 0.03], [t + a * 0.04, y + up, s + b * 0.04], e], 0.004, M.black, { bend: 0.05, seg: 5 });
  lathe(K, [e[0] - a * 0.01, e[1] + 0.006, e[2] - b * 0.01], [[0, 0], [0.011, 0.002], [0.014, 0.045]], M.black, 8, [a, -0.5, -b]);
  const d = new THREE.Vector3(a, -0.5, -b).normalize(), c = [e[0] - a * 0.01 + d.x * 0.0455, e[1] + 0.006 + d.y * 0.0455, e[2] - b * 0.01 - d.z * 0.0455];
  K.pic(M.glow, c, [d.x, d.y, d.z], 0.02, 0.02);
}

/** Curtain gathered and tied, hanging between two heights; wide along `heading`. */
export function drape(K, mat, t, s, y0, y1, w, heading = 0, seg = 16) {
  const a = (heading * Math.PI) / 180, H = y1 - y0, rows = [[0, 0.8], [0.12, 0.74], [0.3, 0.42], [0.36, 0.36], [0.43, 0.44], [0.62, 0.82], [0.85, 0.97], [1, 1]];
  const P = rows.map(([f, k]) => Array.from({ length: seg + 1 }, (_, j) => {
    const q = (j / seg) * Math.PI * 2, fold = j % 2 ? 1 : 0.72, x = (w / 2) * k * Math.cos(q) * fold, z = 0.05 * (0.55 + 0.45 * k) * Math.sin(q) * fold;
    return new THREE.Vector3(t + Math.sin(a) * x + Math.cos(a) * z, y0 + f * H, -(s + Math.cos(a) * x - Math.sin(a) * z));
  }));
  const o = P[1][0].clone().sub(P[1][seg >> 1]);
  return K.grid(P, mat, { flip: new THREE.Vector3().crossVectors(P[5][0].clone().sub(P[4][0]), P[4][1].clone().sub(P[4][0])).dot(o) < 0 });
}

/** Soft contact shadow: a strip from the line a-b, fading out over `w` in direction `into` ([t, y, s]), lifted off the surface by `face`. */
export function shadow(K, mat, a, b, into, face, w = 0.22, k = 1) {
  const L = 0.0035, P = [a, b, b, a].map((p, i) => [p[0] + (i > 1 ? into[0] * w : 0) + face[0] * L, p[1] + (i > 1 ? into[1] * w : 0) + face[1] * L, p[2] + (i > 1 ? into[2] * w : 0) - face[2] * L]);
  const g = K.quad(P, mat, { face }), q = g.attributes.position, A = new THREE.Vector3(a[0] + face[0] * L, a[1] + face[1] * L, -(a[2] - face[2] * L)), D = new THREE.Vector3(into[0], into[1], -into[2]), p = new THREE.Vector3();
  for (let i = 0; i < q.count; i++) g.attributes.uv.setXY(i, k, p.fromBufferAttribute(q, i).sub(A).dot(D) > w / 2 ? 0 : 1);
  return g;
}

/** Monobloc mixer tap: body at `at`, spout reaching along out = [t, s]. */
export function mixer(K, M, [t, y, s], [a, b], h = 0.13, reach = 0.12) {
  lathe(K, [t, y, s], [[0.024, 0], [0.024, 0.006], [0.017, 0.012], [0.017, h]], M.steel, 10);
  block(K, [t + (a * reach) / 2, y + h * 0.68, s + (b * reach) / 2], Math.abs(a) * reach + 0.022, 0.018, Math.abs(b) * reach + 0.022, M.steel);
  block(K, [t - a * 0.005, y + h, s - b * 0.005], Math.abs(a) * 0.07 + 0.02, 0.012, Math.abs(b) * 0.07 + 0.02, M.steel);
}
export const bottle = (K, at, mat, h = 0.28, r = 0.036) => lathe(K, at, [[0, 0], [r, 0.004], [r, h * 0.58], [r * 0.38, h * 0.76], [r * 0.36, h], [0, h]], mat, 8);

// ------------------------------------------------------------------ soft goods and fixtures

/** Seat cushion with a piped welt round its top edge (and its bottom edge when `both`): plan box t0..t1, s0..s1. */
export function cushion(K, t0, t1, s0, s1, y0, y1, mat, pipe, r = 0.04, both = false) {
  K.rbox(t0, t1, s0, s1, y0, y1, mat, r);
  if (!pipe) return;
  const a = Math.min(t0, t1), b = Math.max(t0, t1), e = 0.29 * r - 0.003, q = rr(a + e, b - e, s0 + e, s1 - e, Math.min(r, (b - a) / 2.2, (s1 - s0) / 2.2), 2);
  for (const y of both ? [y1 - 0.3 * r, y0 + 0.3 * r] : [y1 - 0.3 * r]) tube(K, q.map(([t, s]) => [t, y, s]), 0.0055, pipe, { closed: true, seg: 4 });
}

/** The same cushion cut to a convex plan outline [[t, s], ...], for pieces that are not square (the tapered ends of the foredeck lounge). */
export function cushionCut(K, poly, y0, y1, mat, pipe, r = 0.04) {
  const m = poly.length, turn = Math.sign(poly.reduce((a, p, i) => { const q = poly[(i + 1) % m]; return a + p[0] * q[1] - q[0] * p[1]; }, 0));
  const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const inset = (d) => poly.map((b, i) => {                                   // each corner moved in along its bisector
    const u = unit(poly[(i + m - 1) % m], b), v = unit(b, poly[(i + 1) % m]), n = [-(u[1] + v[1]) * turn, (u[0] + v[0]) * turn], l = Math.hypot(n[0], n[1]) || 1, k = d / Math.max(0.3, (l * l) / 2);
    return [b[0] + n[0] * k, b[1] + n[1] * k];
  });
  const round = (P, R, n = 3) => P.flatMap((b, i) => {                        // corners eased like the rounded box's
    const a = P[(i + m - 1) % m], c = P[(i + 1) % m], d = Math.min(R, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.45, Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.45), u = unit(b, a), v = unit(b, c);
    return Array.from({ length: n + 1 }, (_, k) => { const f = k / n, g = 1 - f; return [b[0] + g * g * u[0] * d + f * f * v[0] * d, b[1] + g * g * u[1] * d + f * f * v[1] * d]; });
  });
  slab(K, round(poly, r), y0, y1, mat, r * 0.75, { seg: 3 });
  if (pipe) tube(K, round(inset(0.29 * r - 0.003), r).map(([t, s]) => [t, y1 - 0.3 * r, s]), 0.0055, pipe, { closed: true, seg: 4 });
}

/** Flush deck hatch: thin aluminium frame, smoked acrylic lid and two black catches on its after edge. */
export function hatch(K, P, [t, y, s], w, l, pitch = 0) {
  const gs = [
    slab(K, rr(t - w / 2, t + w / 2, s - l / 2, s + l / 2, 0.035, 2), y - 0.01, y + 0.02, P.alu, 0.006, { seg: 1 }),
    slab(K, rr(t - w / 2 + 0.025, t + w / 2 - 0.025, s - l / 2 + 0.025, s + l / 2 - 0.025, 0.02, 2), y + 0.02, y + 0.03, P.hatch, 0.004, { seg: 1 }),
  ];
  for (const k of [-0.3, 0.3]) gs.push(K.box(t + k * w - 0.03, t + k * w + 0.03, s - l / 2 + 0.03, s - l / 2 + 0.06, y + 0.03, y + 0.042, P.black));
  // pitch: how far the deck falls towards the bow (radians), so the hatch lies on it rather than half in and half above it
  if (pitch) {
    const m = new THREE.Matrix4().makeTranslation(t, y, -s).multiply(new THREE.Matrix4().makeRotationX(-pitch)).multiply(new THREE.Matrix4().makeTranslation(-t, -y, s));
    for (const g of gs) g.applyMatrix4(m);
  }
}

/** Round downlight let into a ceiling at height y: steel ring and lit lens. */
export function roundLight(K, M, t, s, y, r = 0.04) {
  lathe(K, [t, y, s], [[r * 0.72, -0.007], [r, -0.004], [r, 0.001]], M.steel, 10);
  K.add(new THREE.CircleGeometry(r * 0.74, 10).rotateX(Math.PI / 2).translate(t, y - 0.0072, -s), M.lamp);
}

/** Built-in oven front: stainless fascia with knobs, black glass door and a bar handle. Lies in the plane t = at, looking along dir. */
export function oven(K, P, at, dir, s0, s1, y0, y1) {
  const f = (a, b, c, d, mat, o = 0) => K.faces(at + dir * o, at + dir * (o + 0.004), a, b, c, d, mat, [dir > 0 ? '+t' : '-t']);
  f(s0, s1, y0, y1, P.steel, 0);
  f(s0 + 0.02, s1 - 0.02, y0 + 0.03, y1 - 0.11, P.ovenGlass, 0.002);
  for (let i = 0; i < 4; i++) K.rod([at + dir * 0.004, y1 - 0.05, s0 + 0.08 + (i * (s1 - s0 - 0.16)) / 3], [at + dir * 0.022, y1 - 0.05, s0 + 0.08 + (i * (s1 - s0 - 0.16)) / 3], 0.014, P.black, { seg: 8 });
  tube(K, [[at + dir * 0.006, y1 - 0.13, s0 + 0.06], [at + dir * 0.035, y1 - 0.13, s0 + 0.08], [at + dir * 0.035, y1 - 0.13, s1 - 0.08], [at + dir * 0.006, y1 - 0.13, s1 - 0.06]], 0.008, P.steel, { seg: 5 });
}

/** Gas hob burner: black pan support over a steel cap, centred at [t, y, s]. */
export function burner(K, P, [t, y, s], r = 0.075) {
  disc(K, [t, y, s], r * 0.45, 0.012, P.steel, undefined, 10);
  disc(K, [t, y + 0.012, s], r * 0.3, 0.006, P.black, undefined, 8);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; K.box(t + Math.cos(a) * r * 0.55 - 0.006, t + Math.cos(a) * r * 0.55 + 0.006, s + Math.sin(a) * r * 0.55 - 0.006, s + Math.sin(a) * r * 0.55 + 0.006, y, y + 0.025, P.black); }
  ring(K, [t, y + 0.022, s], r, 0.005, P.black, [0, 1, 0], 12, 4);
}
