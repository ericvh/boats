// Small-part helpers: bent tubes, ropes, chamfered boxes, profiles, turned parts and the
// cards that carry printed detail (sockets, switch panels, vents) from the fittings atlas.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { CELLS, CLOTH, FIT, ROPE } from './finishes.js';

const V = ([t, y, s]) => new THREE.Vector3(t, y, -s);

/** Path with its corners rounded off to radius r, in n steps. Points are Vector3. */
export function fillet(pts, r, n = 4, closed = false) {
  const out = [], N = pts.length;
  pts.forEach((p, i) => {
    if (!closed && (i === 0 || i === N - 1)) return out.push(p.clone());
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    const A = p.clone().lerp(a, Math.min(0.5, r / p.distanceTo(a))), B = p.clone().lerp(b, Math.min(0.5, r / p.distanceTo(b)));
    for (let k = 0; k <= n; k++) { const f = k / n; out.push(A.clone().multiplyScalar((1 - f) ** 2).addScaledVector(p, 2 * f * (1 - f)).addScaledVector(B, f * f)); }
  });
  return out;
}

/** Sweep a circle of radius r (a number, or one per point) along Vector3 points. */
function sweep(path, r, seg, closed, caps) {
  const N = path.length, pos = [], nor = [], idx = [], dir = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3();
  const at = (i) => path[closed ? (i + N) % N : Math.max(0, Math.min(N - 1, i))];
  for (let i = 0; i < N; i++) {
    dir.subVectors(at(i + 1), at(i - 1)).normalize();
    if (!i) u.set(0, 1, 0).addScaledVector(dir, -dir.y);
    if (!i && u.lengthSq() < 0.02) u.set(1, 0, 0).addScaledVector(dir, -dir.x);
    u.addScaledVector(dir, -u.dot(dir)).normalize(); w.crossVectors(dir, u);
    const rr = Array.isArray(r) ? r[i] : r;
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2; q.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      pos.push(path[i].x + q.x * rr, path[i].y + q.y * rr, path[i].z + q.z * rr); nor.push(q.x, q.y, q.z);
    }
  }
  for (let i = 0; i < (closed ? N : N - 1); i++) for (let k = 0; k < seg; k++) {
    const a = i * seg + k, b = i * seg + ((k + 1) % seg), j = ((i + 1) % N) * seg, c = j + ((k + 1) % seg), d = j + k;
    idx.push(a, b, c, a, c, d);
  }
  if (caps && !closed) for (let k = 1; k < seg - 1; k++) { idx.push(0, k + 1, k); const e = (N - 1) * seg; idx.push(e, e + k, e + k + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

/** Bent bar through [t, y, s] points, corners rounded to o.bend. */
export function tube(K, pts, r, mat, o = {}) {
  const p = pts.map(V), path = o.bend ? fillet(p, o.bend, o.n ?? 4, o.closed) : p;
  return K.add(sweep(path, r, o.seg ?? 8, o.closed, o.caps ?? true), mat);
}

/** Cord coloured from the palette in the textile atlas; its fleck repeats along the line. */
export function rope(K, X, colour, pts, r = 0.005, o = {}) {
  const p = pts.map(V), path = o.bend ? fillet(p, o.bend, o.n ?? 3, o.closed) : p, seg = o.seg ?? 4;
  const g = sweep(path, r, seg, o.closed, false), n = path.length, uv = [];
  const [cu, cv] = patch(colour);
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) uv.push(cu + (k / seg - 0.5) * 0.02, cv + (i % 2 ? 0.013 : -0.013));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const flat = g.toNonIndexed(), keep = flat.attributes.uv.clone();
  K.add(flat, X.textile).setAttribute('uv', keep);
}

/** Sagging line between two points. */
export const sag = (a, b, drop, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - drop * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f]; });

/** Coil of rope hanging at [t, y, s] in the plane at `turn` radians from fore-and-aft. */
export function coil(K, X, colour, [t, y, s], h = 0.42, w = 0.16, turn = 0, loops = 3) {
  const pts = [];
  for (let i = 0; i <= loops * 10; i++) {
    const a = (i / 10) * Math.PI * 2, d = 0.012 * Math.sin(i * 1.7), x = Math.sin(a) * (w / 2 + d);
    pts.push([t + x * Math.sin(turn) + (i / (loops * 10) - 0.5) * 0.06 * Math.cos(turn), y - h / 2 + Math.cos(a) * (h / 2 + d), s + x * Math.cos(turn) + (i / (loops * 10) - 0.5) * 0.06 * Math.sin(turn)]);
  }
  rope(K, X, colour, pts, 0.007);
}

/** Centre of one colour of the palette, in atlas coordinates. */
function patch(i) {
  const c = CLOTH.palette, n = 6;
  return [((c % CELLS) + ((i % n) + 0.5) / n) / CELLS, 1 - (Math.floor(c / CELLS) + (Math.floor(i / n) + 0.5) / n) / CELLS];
}
/** Add a geometry (world coordinates) in one palette colour. */
export function tinted(K, X, colour, geom) {
  const g = geom.index ? geom.toNonIndexed() : geom, p = patch(colour), uv = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < uv.length; i += 2) { uv[i] = p[0]; uv[i + 1] = p[1]; }
  K.add(g, X.textile).setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
/** Small rounded thing: fruit, knob, bag. */
export function blob(K, X, colour, [t, y, s], [a, b, c], seg = 8) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)).scale(a, b, c).translate(t, y, -s);
  if (typeof colour === 'number') tinted(K, X, colour, g); else K.add(g, colour);
}

/** Box with one small chamfer all round. */
export function bevel(K, t0, t1, s0, s1, y0, y1, mat, r = 0.008, o) {
  const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0);
  return K.add(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)).translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2), mat, o);
}
/** The same for cushions: softer edge, two steps. */
export function cushion2(K, t0, t1, s0, s1, y0, y1, mat, r = 0.045) {
  const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0);
  return K.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)).translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2), mat);
}

/** Profile [[s, y], ...] extruded across the boat from t0 to t1. */
export function across(K, pts, t0, t1, mat, o = {}) {
  const a = Math.min(t0, t1), g = new THREE.ExtrudeGeometry(shape(pts, o.holes), { depth: Math.abs(t1 - t0), bevelEnabled: !!o.bevel, bevelThickness: o.bevel, bevelSize: o.bevel, bevelOffset: o.bevel ? -o.bevel : 0, bevelSegments: 1 });
  return K.add(g.rotateY(Math.PI / 2).translate(a, 0, 0), mat, o);
}
/** Profile [[t, y], ...] extruded fore and aft from s0 to s1. */
export function along(K, pts, s0, s1, mat, o = {}) {
  const g = new THREE.ExtrudeGeometry(shape(pts, o.holes), { depth: Math.abs(s1 - s0), bevelEnabled: !!o.bevel, bevelThickness: o.bevel, bevelSize: o.bevel, bevelOffset: o.bevel ? -o.bevel : 0, bevelSegments: 1 });
  return K.add(g.translate(0, 0, -Math.max(s0, s1)), mat, o);
}
const shape = (pts, holes = []) => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))); return sh; };

/** Rounded rectangle as a list of [a, b] points. */
export function rr(a0, a1, b0, b1, r, n = 3) {
  const out = [], q = Math.min(r, (a1 - a0) / 2 - 1e-4, (b1 - b0) / 2 - 1e-4);
  for (const [a, b, st] of [[a1 - q, b1 - q, 0], [a0 + q, b1 - q, 1], [a0 + q, b0 + q, 2], [a1 - q, b0 + q, 3]]) for (let k = 0; k <= n; k++) { const x = (st + k / n) * (Math.PI / 2); out.push([a + q * Math.cos(x), b + q * Math.sin(x)]); }
  return out;
}

/** Turned part standing at [t, y, s]: profile [[radius, height], ...]; dir = world direction of its axis. */
export function turned(K, [t, y, s], profile, mat, seg = 12, dir) {
  const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(Math.max(r, 1e-4), h)), seg);
  if (dir) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dir[0], dir[1], -dir[2]).normalize()));
  g.translate(t, y, -s);
  return typeof mat === 'number' ? g : K.add(g, mat);
}

/** Printed card: corners [bottom left, bottom right, top right, top left] as the viewer sees them, [t, y, s] each. */
export function card(K, X, cell, pts, ru = 1, rv = 1) {
  const N = FIT.n, cu = cell % N, cv = Math.floor(cell / N), m = 0.015, pos = [], uv = [], P = pts.map(V), q = new THREE.Vector3();
  const at = (u, v) => q.copy(P[0]).multiplyScalar((1 - u) * (1 - v)).addScaledVector(P[1], u * (1 - v)).addScaledVector(P[2], u * v).addScaledVector(P[3], (1 - u) * v);
  const put = (u, v, fu, fv) => { at(u, v); pos.push(q.x, q.y, q.z); uv.push((cu + m + fu * (1 - 2 * m)) / N, 1 - (cv + 1 - m - fv * (1 - 2 * m)) / N); };
  for (let i = 0; i < ru; i++) for (let j = 0; j < rv; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) put((i + a) / ru, (j + b) / rv, a, b);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  K.add(g, X.fit).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}
/** Card on a fore-and-aft face at t, seen from the side `dir` (+1: from starboard). a, b = its s range. */
export const cardT = (K, X, cell, t, a, b, y0, y1, dir, ...n) => { const [l, r] = dir > 0 ? [a, b] : [b, a]; card(K, X, cell, [[t, y0, l], [t, y0, r], [t, y1, r], [t, y1, l]], ...n); };
/** Card on a transverse face at s, seen from ahead (dir +1) or from astern (-1). a, b = its t range. */
export const cardS = (K, X, cell, s, a, b, y0, y1, dir, ...n) => { const [l, r] = dir > 0 ? [b, a] : [a, b]; card(K, X, cell, [[l, y0, s], [r, y0, s], [r, y1, s], [l, y1, s]], ...n); };

/** Flat thin line of w metres between two points, lying on a surface whose normal is n: panel joints. */
export function line(K, X, a, b, n, w = 0.004, colour = ROPE.seam) {
  const A = V(a), B = V(b), N = new THREE.Vector3(n[0], n[1], -n[2]).normalize(), e = new THREE.Vector3().subVectors(B, A).cross(N).normalize().multiplyScalar(w / 2);
  const p = [A.clone().add(e), B.clone().add(e), B.clone().sub(e), A.clone().sub(e)], g = new THREE.BufferGeometry();
  const i = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0])).dot(N) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  g.setAttribute('position', new THREE.Float32BufferAttribute(i.flatMap((k) => p[k].toArray()), 3)); g.computeVertexNormals();
  tinted(K, X, colour, g);
}

/** Panel joint that follows a curved ceiling or deck: at(f) gives [t, y, s] for f = 0..1. */
export function seam(K, X, at, n, normal, w, colour) { for (let i = 0; i < n; i++) line(K, X, at(i / n), at((i + 1) / n), normal, w, colour); }

/** Surface through rings of [t, y, s] points, closed round each ring, with flat ends. */
export function loft(K, rings, mat, o = {}) {
  const P = rings.map((r) => r.map(V)), n = P[0].length, pos = [];
  const c = P.map((r) => r.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / n)), N = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3(), m = new THREE.Vector3();
  const tri = (a, b, d, out) => { N.crossVectors(ab.subVectors(b, a), ac.subVectors(d, a)); for (const p of N.dot(out) >= 0 ? [a, b, d] : [a, d, b]) pos.push(p.x, p.y, p.z); };
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) {
    const a = P[i][k], b = P[i][(k + 1) % n], d = P[i + 1][(k + 1) % n], e = P[i + 1][k];
    const out = m.copy(a).add(b).add(d).add(e).multiplyScalar(0.25).clone().sub(c[i].clone().add(c[i + 1]).multiplyScalar(0.5));
    tri(a, b, d, out); tri(a, d, e, out);
  }
  if (o.caps ?? true) for (const [i, j] of [[0, 1], [P.length - 1, P.length - 2]]) for (let k = 1; k + 1 < n; k++) tri(P[i][0], P[i][k], P[i][k + 1], c[i].clone().sub(c[j]));
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (o.smooth) g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return K.add(g, mat);
}

/** Adds what fn builds to the floor the visitor stands on, without drawing it. */
export function walkOnly(K, fn) { const b = K.bins; K.bins = new Map(); try { fn(); } finally { K.bins = b; } }

/** Cushion with a piped seam round its top and bottom edges. */
export function piped(K, X, t0, t1, s0, s1, y0, y1, mat, r = 0.04, colour = ROPE.stone) {
  cushion2(K, t0, t1, s0, s1, y0, y1, mat, r);
  const a = Math.min(t0, t1), b = Math.max(t0, t1), flat = y1 - y0 <= Math.min(b - a, s1 - s0), d = r * 0.3;
  if (flat) rope(K, X, colour, rr(a + d, b - d, s0 + d, s1 - d, r, 2).map(([t, s]) => [t, y1 - d, s]), 0.004, { closed: true, seg: 3 });
  else if (b - a < s1 - s0) for (const t of [a + d, b - d]) rope(K, X, colour, rr(s0 + d, s1 - d, y0 + d, y1 - d, r, 2).map(([s, y]) => [t, y, s]), 0.004, { closed: true, seg: 3 });
  else for (const s of [s0 + d, s1 - d]) rope(K, X, colour, rr(a + d, b - d, y0 + d, y1 - d, r, 2).map(([t, y]) => [t, y, s]), 0.004, { closed: true, seg: 3 });
}

/** Small round ceiling light: white rim and a lit disc, looking down (or along `dir`). */
export function spot(K, M, [t, y, s], r = 0.04, dir = [0, -1, 0]) {
  turned(K, [t, y, s], [[r * 1.25, -0.004], [r * 1.25, 0.004], [r, 0.009]], M.gel, 12, dir);
  turned(K, [t, y, s], [[r, 0.007], [0, 0.007]], M.lamp, 12, dir);
}

/** Opening deck hatch: rounded alloy frame, tinted lid, two hinges and two handles. y = deck height, hinges at s1. */
export function hatch(K, M, t0, t1, s0, s1, y, lid, o = {}) {
  const a = Math.min(t0, t1), b = Math.max(t0, t1), w = 0.035, r = 0.07;
  K.prism(rr(a - w, b + w, s0 - w, s1 + w, r + w, 3), y - 0.005, y + 0.022, M.alu, { holes: [rr(a, b, s0, s1, r, 3)] });
  K.prism(rr(a - w + 0.012, b + w - 0.012, s0 - w + 0.012, s1 + w - 0.012, r + w - 0.01, 3), y + 0.022, y + 0.032, M.black, { holes: [rr(a + 0.004, b - 0.004, s0 + 0.004, s1 - 0.004, r, 3)] });
  K.add(new THREE.ShapeGeometry(new THREE.Shape(rr(a, b, s0, s1, r, 3).map(([t, s]) => new THREE.Vector2(t, s)))).rotateX(-Math.PI / 2).translate(0, y + 0.029, 0), lid, o);
  const m = (a + b) / 2, d = (b - a) * 0.28;
  for (const t of [m - d, m + d]) { K.box(t - 0.03, t + 0.03, s1 - 0.01, s1 + w + 0.015, y + 0.02, y + 0.042, M.black); turned(K, [t, y + 0.028, s0 + 0.07], [[0.026, 0], [0.026, 0.012], [0.012, 0.016], [0, 0.016]], M.black, 8); }
}

/** The same hatch seen from the room below: white rim, black latches. */
export function hatchUnder(K, M, t0, t1, s0, s1, y) {
  const a = Math.min(t0, t1), b = Math.max(t0, t1), w = 0.045;
  K.prism(rr(a - w, b + w, s0 - w, s1 + w, 0.05, 3), y - 0.014, y, M.gel, { holes: [rr(a + 0.004, b - 0.004, s0 + 0.004, s1 - 0.004, 0.02, 2)] });
}

/** Sheet block: two cheeks and a sheave, centred at [t, y, s]. */
export function block(K, M, [t, y, s], r = 0.032) {
  K.rod([t - 0.014, y, s], [t + 0.014, y, s], r, M.black, { seg: 10 }); K.rod([t - 0.016, y, s], [t + 0.016, y, s], r * 0.35, M.steel, { seg: 6 });
}

/** Two-horn mooring cleat lying fore and aft. */
export function cleat(K, M, t, y, s, len = 0.26, mat = M.steel) {
  for (const d of [-0.035, 0.035]) K.rod([t, y, s + d], [t, y + 0.045, s + d], 0.014, mat, { seg: 6 });
  tube(K, [-0.5, -0.3, 0, 0.3, 0.5].map((f) => [t, y + 0.05 + 0.05 * f * f, s + f * len]), [0.006, 0.011, 0.015, 0.011, 0.006], mat, { seg: 6 });
}

/** Winch under its pleated fabric cover. */
export function coveredWinch(K, M, [t, y, s], r = 0.085, h = 0.2) {
  turned(K, [t, y, s], [[r * 1.15, 0], [r * 1.15, 0.012], [r * 0.95, 0.02]], M.alu, 14);
  turned(K, [t, y, s], [[r * 1.05, 0.015], [r * 0.92, h * 0.3], [r * 0.78, h * 0.42], [r * 0.95, h * 0.6], [r * 0.98, h * 0.85], [r * 0.7, h * 0.98], [0, h]], M.black, 14);
}

// ------------------------------------------------------------- inside

/** Open bowl let into (or standing on) a worktop: rim at y, floor at y - depth. Faces are turned inward. */
export function bowl(K, t0, t1, s0, s1, y, depth, mat, r = 0.05, waste = mat) {
  const ring = (d, yy) => rr(t0 + d, t1 - d, s0 + d, s1 - d, Math.max(0.01, r - d * 0.3), 3).map(([t, s]) => [t, yy, s]);
  const R = [ring(0, y), ring(0.006, y - 0.01), ring(0.02, y - depth * 0.75), ring(0.05, y - depth)].map((q) => q.map(V)), pos = [], n = R[0].length;
  for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const a = R[i][k], b = R[i][(k + 1) % n], c = R[i + 1][(k + 1) % n], d = R[i + 1][k]; for (const p of [a, b, c, a, c, d]) pos.push(p.x, p.y, p.z); }
  for (let k = 1; k + 1 < n; k++) for (const p of [R[3][0], R[3][k], R[3][k + 1]]) pos.push(p.x, p.y, p.z);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  K.add(g, mat); turned(K, [(t0 + t1) / 2, y - depth + 0.001, (s0 + s1) / 2], [[0.026, 0], [0.02, 0.003], [0, 0.002]], waste, 10);
}

/** Marine WC: moulded pan, seat and lid. Its front looks along `heading` (degrees clockwise from the bow). */
export function toilet(K, M, [t, y, s], heading) {
  const h = (heading * Math.PI) / 180, n = 16;
  const ring = (yy, w, back, front) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, u = w * Math.sin(a), v = Math.cos(a) * (Math.cos(a) > 0 ? front : back); return [t + u * Math.cos(h) + v * Math.sin(h), y + yy, s - u * Math.sin(h) + v * Math.cos(h)]; });
  loft(K, [ring(0, 0.1, 0.15, 0.15), ring(0.14, 0.1, 0.16, 0.17), ring(0.28, 0.155, 0.18, 0.25), ring(0.36, 0.175, 0.19, 0.28), ring(0.385, 0.17, 0.19, 0.275)], M.ceramic, { smooth: true });
  loft(K, [ring(0.39, 0.178, 0.195, 0.285), ring(0.408, 0.18, 0.197, 0.287)], M.ceramic); loft(K, [ring(0.412, 0.18, 0.197, 0.287), ring(0.43, 0.178, 0.195, 0.284), ring(0.436, 0.15, 0.17, 0.25)], M.ceramic);
  for (const d of [-0.06, 0.06]) K.rod([t + d * Math.cos(h) - 0.18 * Math.sin(h), y + 0.4, s - d * Math.sin(h) - 0.18 * Math.cos(h)], [t + d * Math.cos(h) - 0.18 * Math.sin(h), y + 0.44, s - d * Math.sin(h) - 0.18 * Math.cos(h)], 0.014, M.steel);
}

/** Small folding cabin fan on a wall; dir = the way it blows, [t, y, s]. */
export function fan(K, M, [t, y, s], dir) {
  const l = Math.hypot(...dir), d = dir.map((v) => v / l), at = (f) => [t + d[0] * f, y + d[1] * f, s + d[2] * f], flat = Math.abs(d[0]) > Math.abs(d[2]);
  turned(K, at(0), [[0.035, 0], [0.033, 0.012], [0.012, 0.02], [0.01, 0.06]], M.gel, 10, d); turned(K, at(0.05), [[0.02, 0], [0.034, 0.012], [0.034, 0.045], [0, 0.055]], M.gel, 10, d);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.4, c = [at(0.08), at(0.092)], q = (r, b, f) => { const x = r * Math.cos(b), z = r * Math.sin(b); return flat ? [c[f][0], c[f][1] + x, c[f][2] + z] : [c[f][0] + z, c[f][1] + x, c[f][2]]; };
    K.quad([q(0.03, a - 0.4, 0), q(0.1, a - 0.35, 0), q(0.1, a + 0.35, 1), q(0.03, a + 0.4, 1)], M.gel2);
  }
}

/** Round stanchion-type foot. */
export const foot = (K, M, [t, y, s], r = 0.032) => K.rod([t, y - 0.002, s], [t, y + 0.022, s], r, M.black, { seg: 8, r2: r * 0.7 });

export { ROPE, FIT };
