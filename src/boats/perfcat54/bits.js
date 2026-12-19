// Small parts used all over the boat: lamps, plates, hatches, winches, cleats, lines, taps, pillows.
// Positions are boat coordinates [t, y, s]. A part that sits on a surface takes the side it faces:
// '+t', '-t', 'aft', 'fwd', 'up' or 'down'. `W.print` is the atlas in atlas.js: give a cell or a swatch by name.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { area } from './atlas.js';

/** Right, up and outward directions (t, y, s) of a surface, as seen by someone facing it. */
const AX = {
  '+t': [[0, 0, 1], [0, 1, 0], [1, 0, 0]], '-t': [[0, 0, -1], [0, 1, 0], [-1, 0, 0]],
  aft: [[1, 0, 0], [0, 1, 0], [0, 0, -1]], fwd: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]],
  up: [[1, 0, 0], [0, 0, 1], [0, 1, 0]], down: [[1, 0, 0], [0, 0, -1], [0, -1, 0]],
};
/** The side facing outboard (+1) or inboard (-1) in the hull on side sd. */
export const facing = (sd, dir) => (sd * dir > 0 ? '+t' : '-t');
const off = (c, d, k) => [c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k];
const v3 = ([t, y, s]) => new THREE.Vector3(t, y, -s);

// ---- colouring from the atlas

/** Give all of a part one swatch. */
export function tint(g, name) {
  const [u, v] = area(name), a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, u, v);
  return g;
}
/** Add a geometry that brings its own 0..1 texture coordinates, mapped onto an atlas cell. `rep` repeats the cell along u. */
export function skin(K, W, geom, cell, rep = 1) {
  const g = geom.index ? geom.toNonIndexed() : geom, src = g.attributes.uv.clone(), [u0, v0, u1, v1] = area(cell);
  K.add(g, W.print);
  const a = g.attributes.uv;
  for (let i = 0; i < a.count; i += 3) {
    const base = rep > 1 ? Math.floor(Math.min(src.getX(i), src.getX(i + 1), src.getX(i + 2)) * rep + 1e-4) : 0;
    for (let k = i; k < i + 3; k++) a.setXY(k, u0 + (u1 - u0) * Math.min(1, src.getX(k) * rep - base), v0 + (v1 - v0) * src.getY(k));
  }
  return g;
}
const quadUV = (g, idx) => g.setAttribute('uv', new THREE.Float32BufferAttribute(idx.flatMap((i) => [[0, 0], [1, 0], [1, 1], [0, 1]][i]), 2));
/** Printed panel through four corners: lower left, lower right, upper right, upper left, as seen from its face. */
export function decal(K, W, cell, p) {
  const idx = [0, 1, 2, 0, 2, 3], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => [p[i][0], p[i][1], -p[i][2]]), 3));
  quadUV(g, idx); g.computeVertexNormals();
  return skin(K, W, g, cell);
}
/** Map (right, up, out) as seen by someone facing a surface to boat coordinates, from a corner c. */
export const frame = (c, side) => { const [r, u, n] = AX[side]; return (a, b, k = 0) => off(off(off(c, r, a), u, b), n, k); };
/** Corners of a w by h rectangle centred at c on a surface, lifted by k. */
export function rectOn(c, side, w, h, k = 0) {
  const [r, u, n] = AX[side], o = off(c, n, k);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => off(off(o, r, a * w / 2), u, b * h / 2));
}
/** Box standing d proud of a surface. */
export function slab(K, mat, c, side, w, h, d) {
  const p = [...rectOn(c, side, w, h), ...rectOn(c, side, w, h, d)], m = (i, f) => f(...p.map((q) => q[i]));
  return K.box(m(0, Math.min), m(0, Math.max), m(2, Math.min), m(2, Math.max), m(1, Math.min), m(1, Math.max), mat);
}
/** Switch, socket, screen or vent: a thin plate with a printed face. */
export function plate(K, W, cell, c, side, w, h, d = 0.01, edge = 'white') {
  tint(slab(K, W.print, c, side, w, h, d), edge); decal(K, W, cell, rectOn(c, side, w * 0.96, h * 0.96, d + 0.0008));
}

// ---- shapes

/** Place a geometry made in the (right, up, out) frame of a surface. */
export function put(K, mat, geom, c, side) {
  const [r, u, n] = AX[side].map(([t, y, s]) => new THREE.Vector3(t, y, -s));
  geom.applyMatrix4(new THREE.Matrix4().makeBasis(r, u, n).setPosition(c[0], c[1], -c[2]));
  return K.add(geom, mat);
}
export const disc = (K, mat, c, side, r, seg = 14) => put(K, mat, new THREE.CircleGeometry(r, seg), c, side);
export function face(K, W, cell, c, side, r, seg = 20) { // round printed panel
  const [x, u, n] = AX[side].map(([t, y, s]) => new THREE.Vector3(t, y, -s));
  return skin(K, W, new THREE.CircleGeometry(r, seg).applyMatrix4(new THREE.Matrix4().makeBasis(x, u, n).setPosition(c[0], c[1], -c[2])), cell);
}
export const ring = (K, mat, c, side, R, r, seg = 20, tube = 6) => put(K, mat, new THREE.TorusGeometry(R, r, tube, seg), c, side);
/** Short cylinder standing on a surface. */
export const stub = (K, mat, c, side, r, h, o) => K.rod(c, off(c, AX[side][2], h), r, mat, o);
/** Turned part on a vertical axis: prof is [radius, height] from the bottom up. */
export function lathe(K, mat, c, prof, seg = 16, sx = 1, ss = 1) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
  g.scale(sx, 1, ss); g.translate(c[0], c[1], -c[2]);
  return K.add(g, mat);
}
/** Round bar or line along a smooth curve. `cell` prints it (rope braid), one repeat per `pitch` metres. */
export function tube(K, mat, pts, r, o = {}) {
  const q = new THREE.CatmullRomCurve3(pts.map(v3), !!o.closed, 'centripetal'), n = o.n || (pts.length - 1) * 5;
  const g = new THREE.TubeGeometry(q, n, r, o.seg || 6, !!o.closed);
  return o.cell ? skin(K, o.W, g, o.cell, Math.min(n, Math.max(1, Math.round(q.getLength() / (o.pitch || 0.12))))) : K.add(g, mat);
}
export const rope = (K, W, cell, pts, r = 0.006, o = {}) => tube(K, null, pts, r, { seg: 5, W, cell, ...o });
/** Box with softly rounded edges at a fifth of the triangles of Kit.rbox. */
export function soft(K, t0, t1, s0, s1, a, b, mat, r = 0.02, seg = 1) {
  const w = Math.abs(t1 - t0), h = Math.abs(b - a), d = Math.abs(s1 - s0);
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  g.translate((t0 + t1) / 2, (a + b) / 2, -(s0 + s1) / 2);
  return K.add(g, mat);
}
/** Side profile [[s, y], ...] drawn out between t0 and t1. */
export function slice(K, mat, prof, t0, t1) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(prof.map(([s, y]) => new THREE.Vector2(s, y))), { depth: Math.abs(t1 - t0), bevelEnabled: false, curveSegments: 4 });
  return K.add(g.rotateY(Math.PI / 2).translate(Math.min(t0, t1), 0, 0), mat);
}
/** Outline [[t, y], ...] drawn out between s0 and s1. */
export function rib(K, mat, prof, s0, s1) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(prof.map(([t, y]) => new THREE.Vector2(t, y))), { depth: Math.abs(s1 - s0), bevelEnabled: false, curveSegments: 4 });
  return K.add(g.translate(0, 0, -Math.max(s0, s1)), mat);
}
/** Flat convex panel through any number of points, facing `n`. */
export function facet(K, mat, pts, n) {
  const p = pts.map(v3), a = p[1].clone().sub(p[0]), b = p[2].clone().sub(p[0]);
  const flip = a.cross(b).dot(new THREE.Vector3(n[0], n[1], -n[2])) < 0, pos = [];
  for (let i = 1; i < p.length - 1; i++) for (const q of flip ? [p[0], p[i + 1], p[i]] : [p[0], p[i], p[i + 1]]) pos.push(q.x, q.y, q.z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return K.add(g, mat);
}
/** Outline of a rectangle with rounded corners, [[t, s], ...]. */
export function rrect(t0, t1, s0, s1, r, n = 3) {
  const out = [];
  for (const [t, s, a0] of [[t1 - r, s1 - r, 0], [t0 + r, s1 - r, 1], [t0 + r, s0 + r, 2], [t1 - r, s0 + r, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; out.push([t + r * Math.cos(a), s + r * Math.sin(a)]); }
  return out;
}

// ---- soft goods

/** Stuffed cushion, w wide, h high, d thick, its back resting at c; `lean` tips it back (degrees), `turn` rolls it. */
export function pad(K, W, mat, c, side, w, h, d, o = {}) {
  const n = 7, pos = [], uv = [], at = (i, j, z) => {
    const a = -1 + 2 * i / n, b = -1 + 2 * j / n, f = ((1 - a ** 4) * (1 - b ** 4)) ** 0.55;
    return [a * w / 2 * (1 - 0.07 * (1 - b * b)), b * h / 2 * (1 - 0.07 * (1 - a * a)), z * d / 2 * f];
  };
  for (const z of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    for (const k of z > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...at(...q[k], z)); uv.push(q[k][0] / n, q[k][1] / n); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(smoothNormals(pos), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (o.turn) g.rotateZ(o.turn * Math.PI / 180);
  g.translate(0, 0, d / 2); if (o.lean) g.translate(0, h / 2, 0).rotateX(-o.lean * Math.PI / 180).translate(0, -h / 2, 0);
  const [r, u, f] = AX[side].map(([t, y, s]) => new THREE.Vector3(t, y, -s));
  g.applyMatrix4(new THREE.Matrix4().makeBasis(r, u, f).setPosition(c[0], c[1], -c[2]));
  return o.cell ? skin(K, W, g, o.cell) : K.add(g, mat);
}
function smoothNormals(pos) {
  const sum = new Map(), key = (i) => `${pos[i].toFixed(4)},${pos[i + 1].toFixed(4)},${pos[i + 2].toFixed(4)}`, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 9) {
    a.fromArray(pos, i); b.fromArray(pos, i + 3).sub(a); c.fromArray(pos, i + 6).sub(a); b.cross(c);
    for (let k = 0; k < 9; k += 3) { const q = key(i + k), v = sum.get(q) || [0, 0, 0]; v[0] += b.x; v[1] += b.y; v[2] += b.z; sum.set(q, v); }
  }
  const out = [];
  for (let i = 0; i < pos.length; i += 3) { let v = sum.get(key(i)), l = Math.hypot(...v); if (l < 1e-7) { v = [pos[i], pos[i + 1], pos[i + 2]]; l = Math.hypot(...v) || 1; } out.push(v[0] / l, v[1] / l, v[2] / l); } // at a corner the two faces cancel out
  return out;
}
/** Piping round the top edge of a seat cushion, in an atlas colour. */
export function piping(K, W, col, t0, t1, s0, s1, y, r = 0.0045) { const p = [[t0, y, s0], [t1, y, s0], [t1, y, s1], [t0, y, s1], [t0, y, s0]]; for (let i = 0; i < 4; i++) tint(K.rod(p[i], p[i + 1], r, W.print, { seg: 4, open: true }), col); }
/**
 * Blanket laid over a berth: `path` is its cross-section [[a, y], ...] (a runs across the berth), drawn out from b0 to b1
 * with a few soft creases. `map` turns (a, b) into (t, s).
 */
export function drape(K, mat, path, b0, b1, map, seed = 1) {
  const n = 10, P = path.map(([a, y], i) => Array.from({ length: n + 1 }, (_, j) => {
    const f = j / n, w = 0.005 * Math.sin(seed * 3 + f * 17 + i * 1.3) + 0.004 * Math.sin(seed + f * 31 - i * 0.7), [t, s] = map(a, b0 + (b1 - b0) * f + 0.012 * Math.sin(seed * 2 + i * 0.9) * (j === 0 || j === n ? 1 : 0));
    return new THREE.Vector3(t, y + 0.005 + w, -s);
  }));
  return K.grid(P, mat, { face: [0, 1, 0] });
}

// ---- lamps, plates and fittings indoors

/** Recessed ceiling lamp with a metal ring. */
export function downlight(K, M, t, y, s, r = 0.04) {
  K.rod([t, y, s], [t, y - 0.006, s], r, M.alu, { seg: 14 }); disc(K, M.lamp, [t, y - 0.0066, s], 'down', r * 0.72, 12);
}
/** Round ceiling loudspeaker. */
export function speaker(K, W, c, side, r = 0.1) { tint(stub(K, W.print, c, side, r, 0.006, { seg: 22 }), 'white'); face(K, W, 'speaker', off(c, AX[side][2], 0.0068), side, r * 0.93, 22); }
/** Black reading lamp: base plate on the wall and a thin arm about 30 cm long running along it. */
export function reader(K, M, c, side, dir = 1, len = 0.3) {
  const [r, u, n] = AX[side], at = (a, b, k) => off(off(off(c, r, dir * a), u, b), n, k);
  stub(K, M.black, c, side, 0.026, 0.014, { seg: 12 });
  tube(K, M.black, [at(0, 0, 0.01), at(0.01, 0.012, 0.05), at(0.06, 0.022, 0.065), at(len * 0.6, 0.02, 0.062), at(len * 0.72, 0.015, 0.06)], 0.0065, { n: 9, seg: 5 });
  K.rod(at(len * 0.7, 0.015, 0.06), at(len, 0.004, 0.058), 0.011, M.black, { seg: 8 }); disc(K, M.lamp, off(at(len * 0.9, 0.009, 0.058), [0, -1, 0], 0.0112), 'down', 0.008, 6);
}
/** Deck hatch seen from below: white moulded frame, tinted pane with the sky in it, two black handles. */
export function ceilHatch(K, M, W, t, y, s, w, l) {
  const a = rrect(t - w / 2, t + w / 2, s - l / 2, s + l / 2, 0.05), b = rrect(t - w / 2 + 0.055, t + w / 2 - 0.055, s - l / 2 + 0.055, s + l / 2 - 0.055, 0.03);
  K.prism(a, y - 0.032, y, W.gloss, { holes: [b] }); decal(K, W, 'sky', rectOn([t, y - 0.004, s], 'down', w - 0.11, l - 0.11));
  for (const k of [-1, 1]) { K.box(t + k * (w / 2 - 0.1) - 0.012, t + k * (w / 2 - 0.1) + 0.012, s - l / 2 + 0.05, s - l / 2 + 0.17, y - 0.026, y - 0.008, M.black); stub(K, M.black, [t + k * (w / 2 - 0.1), y - 0.02, s - l / 2 + 0.07], 'down', 0.016, 0.016, { seg: 8 }); }
}
/** Jar with a wooden lid. */
export function jar(K, W, t, y, s, r, h, fill) { tint(K.rod([t, y, s], [t, y + h, s], r, W.print, { seg: 14 }), fill); K.rod([t, y + h, s], [t, y + h + 0.02, s], r * 1.04, W.walnut, { seg: 14 }); }
/** Stove-top coffee pot, as on every galley in the photos. */
export function moka(K, M, t, y, s, k = 1) {
  lathe(K, M.alu, [t, y, s], [[0.048, 0], [0.05, 0.005], [0.04, 0.075], [0.034, 0.085], [0.046, 0.15], [0.044, 0.155], [0.012, 0.168], [0.012, 0.185], [0, 0.187]].map(([r, h]) => [r * k, h * k]), 8);
  tube(K, M.black, [[t + 0.04 * k, y + 0.145 * k, s], [t + 0.085 * k, y + 0.14 * k, s], [t + 0.088 * k, y + 0.07 * k, s]], 0.008 * k, { n: 5, seg: 5 });
}
export function cup(K, W, t, y, s, col = 'white', r = 0.034, h = 0.07) { tint(lathe(K, W.print, [t, y, s], [[r * 0.7, 0], [r, h * 0.5], [r, h], [r * 0.88, h], [r * 0.8, h * 0.3], [0, h * 0.25]], 12), col); }
/** Opening ports in the hull windows and similar: a black frame with two catches, w by h, standing on a surface. */
export function catchFrame(K, M, W, c, side, w, h) {
  const [r, u] = AX[side], b = 0.028;
  for (const k of [-1, 1]) { slab(K, W.trim, off(c, u, k * (h - b) / 2), side, w, b, 0.022); slab(K, W.trim, off(c, r, k * (w - b) / 2), side, b, h, 0.022); slab(K, M.black, off(off(c, u, -h / 2 + 0.05), r, k * w * 0.22), side, 0.05, 0.024, 0.034); }
}

/** Round portlight on a curved skin: u(s, y) is the skin, dir the way it faces. Lit from behind (`cell`) inside, dark glass outside. */
export function portlight(K, M, W, sd, u, s0, y0, R, dir, cell) {
  const n = 20, on = (r, k) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, s = s0 + r * Math.cos(a), y = y0 + r * Math.sin(a); return [sd * (u(s, y) + dir * k), y, s]; });
  tube(K, M.steel, on(R, 0.008), 0.017, { closed: true, n: 24, seg: 7 }); tube(K, M.black, on(R * 0.86, 0.006), 0.008, { closed: true, n: 20, seg: 5 });
  const q = on(R * 0.97, 0.005), c = [sd * (u(s0, y0) + dir * 0.005), y0, s0], pos = [], uv = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = sd * dir > 0 ? [i, j] : [j, i]; for (const p of [c, q[f[0]], q[f[1]]]) { pos.push(p[0], p[1], -p[2]); uv.push(0.5 + (p[2] - s0) / (2 * R), 0.5 + (p[1] - y0) / (2 * R)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return cell ? skin(K, W, g, cell) : K.add(g, M.darkGlass);
}
/** Cabin fan: cage on a short bracket. */
export function fan(K, M, W, c, side) { const n = AX[side][2], f = off(c, n, 0.09); stub(K, M.black, c, side, 0.03, 0.012, { seg: 12 }); K.rod(c, f, 0.008, M.black, { seg: 6 }); ring(K, M.black, f, side, 0.085, 0.006, 20, 5); face(K, W, 'fan', off(f, n, 0.002), side, 0.083); face(K, W, 'fan', off(f, n, -0.002), { '+t': '-t', '-t': '+t', aft: 'fwd', fwd: 'aft' }[side], 0.083); stub(K, M.black, off(f, n, 0.002), side, 0.022, 0.012, { seg: 10 }); }
/** Fire extinguisher in its bracket. */
export function extinguisher(K, M, W, t, y, s) { tint(lathe(K, W.print, [t, y, s], [[0.048, 0], [0.052, 0.01], [0.052, 0.24], [0.03, 0.28], [0.018, 0.285]], 14), 'red'); skin(K, W, new THREE.CylinderGeometry(0.0526, 0.0526, 0.12, 14, 1, true).toNonIndexed().translate(t, y + 0.13, -s), 'ext', 2); K.rod([t, y + 0.28, s], [t, y + 0.315, s], 0.014, M.black, { seg: 8 }); K.box(t - 0.012, t + 0.012, s - 0.05, s + 0.02, y + 0.31, y + 0.33, M.black); K.rod([t, y + 0.295, s], [t + 0.03, y + 0.25, s + 0.045], 0.006, M.black, { seg: 6 }); }
/** Pump bottle or flask. */
export function bottle(K, M, W, t, y, s, col, r = 0.026, h = 0.13) { tint(lathe(K, W.print, [t, y, s], [[r, 0], [r, h * 0.82], [r * 0.45, h * 0.95], [r * 0.4, h]], 12), col); K.rod([t, y + h, s], [t, y + h + 0.018, s], r * 0.5, M.black, { seg: 8 }); }

// ---- bathrooms

/** Square-sided basin standing on a worktop: t0..t1 by s0..s1. */
export function trough(K, M, t0, t1, s0, s1, y, h = 0.12) {
  const a = Math.min(t0, t1), b = Math.max(t0, t1), w = 0.018; K.prism(rrect(a, b, s0, s1, 0.035), y, y + h, M.black, { holes: [rrect(a + w, b - w, s0 + w, s1 - w, 0.025)] }); K.box(a + 0.01, b - 0.01, s0 + 0.01, s1 - 0.01, y, y + 0.02, M.black); stub(K, M.steel, [(a + b) / 2, y + 0.02, (s0 + s1) / 2], 'up', 0.022, 0.004, { seg: 12 });
}
/** Oval black basin standing on a worktop. */
export function basin(K, mat, t, y, s, rt, rs, h = 0.13) {
  lathe(K, mat, [t, y, s], [[0.86, 0], [0.93, h * 0.4], [0.985, h], [0.955, h + 0.003], [0.925, h * 0.96], [0.84, h * 0.35], [0.62, h * 0.16], [0, h * 0.13]].map(([r, q]) => [r, q]), 24, rt, rs);
}
/** Wall mixer: black plate, spout and lever. */
export function wallTap(K, M, c, side, w = 0.2) {
  const [r, u, n] = AX[side], at = (a, b, k) => off(off(off(c, r, a), u, b), n, k);
  slab(K, M.black, c, side, w, 0.085, 0.014); tube(K, M.black, [at(-0.04, 0.005, 0.01), at(-0.04, 0.008, 0.1), at(-0.04, -0.006, 0.15), at(-0.04, -0.035, 0.165)], 0.012, { n: 8, seg: 7 });
  stub(K, M.black, at(0.05, 0, 0.012), side, 0.022, 0.03, { seg: 12 }); K.rod(at(0.05, 0, 0.034), at(0.05, -0.075, 0.034), 0.006, M.black, { seg: 6 });
}
/** Counter-top mixer: upright body, level spout reaching (dt, ds) with the pull-out end, and a lever on top. */
export function tap(K, mat, t, y, s, dt, ds, h = 0.2) {
  const l = Math.hypot(dt, ds) || 1, a = dt / l, b = ds / l, r = Math.min(0.017, h * 0.075);
  K.rod([t, y, s], [t, y + 0.008, s], r * 1.7, mat, { seg: 14 }); K.rod([t, y, s], [t, y + h, s], r, mat, { seg: 12 });
  K.rod([t, y + h - r * 0.9, s], [t + dt, y + h - r * 0.9, s + ds], r * 0.8, mat, { seg: 10 }); K.rod([t + dt - a * r, y + h - r * 0.5, s + ds - b * r], [t + dt - a * r, y + h - 0.045, s + ds - b * r], r * 0.85, mat, { seg: 10 });
  K.rod([t, y + h, s], [t, y + h + 0.014, s], r * 0.9, mat, { seg: 12 }); K.rod([t, y + h + 0.01, s], [t - b * 0.075, y + h + 0.03, s + a * 0.075], 0.0045, mat, { seg: 6 });
}
/** Hand shower on its rail with hose, round mixer and hose outlet, on a wall. */
export function showerSet(K, M, c, side, flip = 1, B = M.black) {
  const [r, u, n] = AX[side], at = (a, b, k) => off(off(off(c, r, flip * a), u, b), n, k);
  K.rod(at(0, 0.35, 0.05), at(0, 1.0, 0.05), 0.011, B, { seg: 8 }); for (const y of [0.37, 0.98]) stub(K, B, at(0, y, 0), side, 0.016, 0.05, { seg: 8 });
  slab(K, B, at(0, 0.88, 0.035), side, 0.045, 0.045, 0.035); K.rod(at(0.0, 0.8, 0.075), at(0.0, 1.0, 0.115), 0.0125, B, { seg: 8 }); K.rod(at(0, 0.995, 0.1), at(0, 0.985, 0.135), 0.034, B, { seg: 14 });
  stub(K, B, at(0, 0.06, 0), side, 0.055, 0.012, { seg: 18 }); stub(K, B, at(0, 0.06, 0.01), side, 0.02, 0.045, { seg: 10 }); K.rod(at(0, 0.06, 0.045), at(0, 0.145, 0.05), 0.0055, B, { seg: 6 });
  stub(K, B, at(0, -0.12, 0), side, 0.024, 0.03, { seg: 12 });
  tube(K, B, [at(0, -0.12, 0.03), at(0.04, -0.18, 0.06), at(0.12, -0.12, 0.075), at(0.14, 0.25, 0.08), at(0.08, 0.62, 0.085), at(0.01, 0.8, 0.08)], 0.0075, { n: 18, seg: 5 });
}
/** Square rain shower head hung from the ceiling. */
export function rainHead(K, M, t, y, s) { K.rod([t, y, s], [t, y - 0.07, s], 0.012, M.black, { seg: 8 }); K.box(t - 0.11, t + 0.11, s - 0.11, s + 0.11, y - 0.084, y - 0.07, M.black); }
/** Marine toilet: pan, oval seat and lid, and its valve; `dir` is the way the bowl points along s. */
export function toilet(K, M, W, t, s, y, dir = 1) {
  lathe(K, M.ceramic, [t, y, s], [[0.135, 0], [0.13, 0.02], [0.095, 0.1], [0.1, 0.2], [0.165, 0.33], [0.178, 0.37], [0.17, 0.385], [0, 0.385]], 18, 1, 1.2);
  lathe(K, M.ceramic, [t, y + 0.388, s], [[0.185, 0], [0.192, 0.008], [0.19, 0.02], [0.17, 0.034], [0, 0.04]], 20, 1, 1.22);
  for (const k of [-0.06, 0.06]) K.box(t + k - 0.02, t + k + 0.02, s - dir * 0.215, s - dir * 0.25, y + 0.36, y + 0.42, M.ceramic);
  soft(K, t - 0.1, t + 0.1, s - dir * 0.2, s - dir * 0.31, y, y + 0.34, M.ceramic, 0.03); plate(K, W, 'flush', [t, y + 0.38, s - dir * 0.31], 'up', 0.09, 0.07, 0.006, 'black');
}
/** Rolled bath towel lying along s. */
export function towel(K, mat, t, y, s, r = 0.085, l = 0.34) { K.rod([t, y + r, s - l / 2], [t, y + r, s + l / 2], r, mat, { seg: 16 }); for (const k of [-1, 1]) for (const q of [0.35, 0.65]) ring(K, mat, [t, y + r, s + k * l / 2], k > 0 ? 'fwd' : 'aft', r * q + 0.012, 0.011, 14, 4); }

// ---- deck hardware

/** Self-tailing winch: black base with a red line, black drum, polished top. R is the base radius. */
export function winch(K, M, W, t, y, s, R = 0.1, turn = 0) {
  const k = R / 0.1;
  lathe(K, M.black, [t, y, s], [[0.1, 0], [0.102, 0.03], [0.097, 0.066], [0.082, 0.078], [0.063, 0.084], [0.056, 0.105], [0.058, 0.135], [0.071, 0.152], [0.074, 0.16]].map(([r, h]) => [r * k, h * k]), 20);
  tint(lathe(K, W.print, [t, y + 0.033 * k, s], [[0.1022, 0], [0.1026, 0.003], [0.1018, 0.006]].map(([r, h]) => [r * k, h * k]), 20), 'red');
  lathe(K, M.steel, [t, y + 0.16 * k, s], [[0.074, 0], [0.079, 0.004], [0.076, 0.014], [0.05, 0.024], [0.03, 0.026]].map(([r, h]) => [r * k, h * k]), 20);
  lathe(K, M.black, [t, y + 0.186 * k, s], [[0.03 * k, 0], [0.012 * k, -0.004], [0, -0.012 * k]], 8);
  const a = turn * Math.PI / 180, c = Math.cos(a), d = Math.sin(a);
  K.rod([t + c * 0.05 * k, y + 0.172 * k, s + d * 0.05 * k], [t + c * 0.105 * k, y + 0.155 * k, s + d * 0.105 * k], 0.009 * k, M.steel, { seg: 6 });
}
/** Bank of rope clutches: n side by side along t, each 18 cm long fore and aft, levers toward the crew (aft). */
export function clutches(K, M, W, t, y, s, n, pitch = 0.05) {
  const body = [[-0.1, 0], [-0.1, 0.03], [-0.06, 0.055], [0.05, 0.062], [0.095, 0.03], [0.095, 0]], lever = [[-0.115, 0.05], [-0.1, 0.064], [0.03, 0.082], [0.05, 0.072], [0.045, 0.058], [-0.06, 0.052]];
  for (let i = 0; i < n; i++) {
    const a = t + (i - (n - 1) / 2) * pitch, at = (p) => p.map(([x, h]) => [s + x, y + h]);
    slice(K, M.black, at(body), a - pitch * 0.44, a + pitch * 0.44); slice(K, M.black, at(lever), a - pitch * 0.3, a + pitch * 0.3);
    tint(slice(K, W.print, at([[-0.085, 0.0675], [-0.085, 0.069], [-0.035, 0.0755], [-0.035, 0.074]]), a - pitch * 0.2, a + pitch * 0.2), 'offwhite');
  }
  K.box(t - n * pitch / 2 - 0.006, t + n * pitch / 2 + 0.006, s - 0.105, s + 0.1, y, y + 0.008, M.alu);
}
/** Mooring cleat along s, 26 cm long. */
export function cleat(K, mat, t, y, s, l = 0.26) {
  soft(K, t - 0.028, t + 0.028, s - l * 0.24, s + l * 0.24, y - 0.002, y + 0.012, mat, 0.006);
  for (const k of [-1, 1]) { K.rod([t, y + 0.01, s + k * l * 0.15], [t, y + 0.046, s + k * l * 0.13], 0.013, mat, { seg: 8 }); K.rod([t, y + 0.05, s], [t, y + 0.058, s + k * l / 2], 0.015, mat, { seg: 8, r2: 0.009 }); }
}
/** Block: two cheeks and a sheave, axis along t. */
export function block(K, M, t, y, s, r = 0.035) { for (const k of [-1, 1]) K.rod([t + k * r * 0.28, y, s], [t + k * r * 0.52, y, s], r, M.black, { seg: 12 }); K.rod([t - r * 0.26, y, s], [t + r * 0.26, y, s], r * 0.78, M.alu, { seg: 10 }); }
/** Flush deck hatch: black frame, smoked pane with light anti-slip strips, two catches. */
export function deckHatch(K, M, W, t, y, s, w, l) {
  K.prism(rrect(t - w / 2, t + w / 2, s - l / 2, s + l / 2, 0.05), y - 0.02, y + 0.016, W.trim, { holes: [rrect(t - w / 2 + 0.035, t + w / 2 - 0.035, s - l / 2 + 0.035, s + l / 2 - 0.035, 0.03)] });
  const g = [[t - w / 2 + 0.03, s - l / 2 + 0.03], [t + w / 2 - 0.03, s - l / 2 + 0.03], [t + w / 2 - 0.03, s + l / 2 - 0.03], [t - w / 2 + 0.03, s + l / 2 - 0.03]];
  K.prism(g, y - 0.01, y + 0.012, M.darkGlass);
  for (let i = 0; i < 4; i++) { const a = t + (i - 1.5) * (w - 0.16) / 3.4; tint(K.quad([[a - 0.011, y + 0.0132, s - l / 2 + 0.08], [a + 0.011, y + 0.0132, s - l / 2 + 0.08], [a + 0.011, y + 0.0132, s + l / 2 - 0.08], [a - 0.011, y + 0.0132, s + l / 2 - 0.08]], W.print, { face: [0, 1, 0] }), 'grey'); }
  for (const k of [-1, 1]) stub(K, M.black, [t + k * w * 0.2, y + 0.012, s - l / 2 + 0.065], 'up', 0.02, 0.008, { seg: 10 });
}
/** Flush ring-pull in a locker lid. */
export function ringPull(K, M, t, y, s) { K.rod([t, y, s], [t, y + 0.004, s], 0.034, M.steel, { seg: 16 }); K.box(t - 0.017, t + 0.017, s - 0.006, s + 0.006, y + 0.004, y + 0.0055, M.black); ring(K, M.black, [t, y + 0.0045, s], 'up', 0.02, 0.0022, 14, 4); }
/** Rigging screw at the foot of a wire: fork, body, and the threaded ends. */
export function turnbuckle(K, M, a, b, r = 0.013) {
  const at = (d) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v); return a.map((x, i) => x + v[i] / l * d); };
  K.rod(a, at(0.09), r * 1.25, M.steel, { seg: 8 }); K.rod(at(0.09), at(0.17), r * 0.65, M.steel, { seg: 6 }); K.rod(at(0.16), at(0.38), r, M.steel, { seg: 8 }); K.rod(at(0.37), at(0.44), r * 0.65, M.steel, { seg: 6 }); K.rod(at(0.43), at(0.6), r * 0.8, M.steel, { seg: 8 });
}
/** Coil of line hanging from a point: n loops of length l, hitched at the top. */
export function hank(K, W, cell, c, l = 0.5, n = 4, side = 'aft') {
  const [r, , f] = AX[side], at = (a, y, k) => off(off([c[0], c[1] + y, c[2]], r, a), f, k);
  for (let i = 0; i < n; i++) { const w = 0.05 + 0.007 * (i % 3), d = l * (1 - 0.035 * i), x = (i % 2 ? 1 : -1) * 0.006, k = 0.012 + 0.008 * i, p = (a, y) => at(a + x, y, k); rope(K, W, cell, [p(0.012, -0.02), p(w * 0.7, -d * 0.25), p(w, -d * 0.7), p(w * 0.6, -d * 0.95), p(-w * 0.6, -d * 0.95), p(-w, -d * 0.7), p(-w * 0.7, -d * 0.25), p(-0.012, -0.02)], 0.0062, { closed: true, n: 16, seg: 5, pitch: 0.1 }); }
  for (const j of [0, 1, 2]) rope(K, W, cell, [at(-0.045, -l * 0.2 - j * 0.012, 0.004), at(-0.03, -l * 0.2 - j * 0.012, 0.045), at(0.03, -l * 0.2 - j * 0.012, 0.045), at(0.045, -l * 0.2 - j * 0.012, 0.004)], 0.0062, { n: 5 });
}

// ---- lofts

/** Smooth body through rings of [t, y, s] points, all with the same count. `o.ends` closes it, `o.cols(j, i)` picks columns. */
export function loft(K, mat, rings, o = {}) {
  let R = rings.map((r) => [...r, r[0]].map(v3));
  if (o.ends) { const mid = (r) => { const c = new THREE.Vector3(); r.slice(0, -1).forEach((p) => c.add(p)); c.multiplyScalar(1 / (r.length - 1)); return r.map(() => c.clone()); }; R = [mid(R[0]), ...R, mid(R[R.length - 1])]; }
  // outward winding: compare the first full face with the direction away from its ring's centre
  const i = o.ends ? 1 : 0, A = R[i], c = A.slice(0, -1).reduce((q, p) => q.add(p), new THREE.Vector3()).multiplyScalar(1 / (A.length - 1));
  let vol = 0; for (let j = 0; j < A.length - 1; j++) { const n = R[i + 1][j].clone().sub(A[j]).cross(R[i + 1][j + 1].clone().sub(A[j])); vol += n.dot(A[j].clone().sub(c)); }
  return K.grid(R, mat, { flip: vol < 0, only: o.cols && ((a, b) => o.cols(b, a)) });
}
/** Ring of points round a centre: half-width a, half-height b, squareness e (1 round, 0.3 boxy); `tilt` leans it in s per metre of height. */
export const oval = ([t, y, s], a, b, n = 10, e = 1, tilt = 0, turn = 0) => Array.from({ length: n }, (_, i) => {
  const q = turn + (i + 0.5) * 2 * Math.PI / n, c = Math.cos(q), d = Math.sin(q), dy = Math.sign(d) * Math.abs(d) ** e * b;
  return [t + Math.sign(c) * Math.abs(c) ** e * a, y + dy, s + dy * tilt];
});
/** Sail rolled on a near-vertical stay from a to b: radius r(f), with a dark edge strip winding round it. */
export function rolledSail(K, mat, strip, a, b, r, turns, width = 2) {
  const n = Math.round(turns * 8), m = 8, rings = Array.from({ length: n + 1 }, (_, i) => {
    const f = i / n, c = a.map((v, k) => v + (b[k] - v) * f), q = r(f), w = i * 2 * Math.PI / 8; // an eighth of a turn per row: the columns wind round, the quads stay flat
    return Array.from({ length: m }, (_, j) => { const x = -w + j * 2 * Math.PI / m; return [c[0] + q * Math.cos(x), c[1], c[2] + q * Math.sin(x)]; });
  });
  loft(K, mat, rings, { cols: (j) => j >= width }); loft(K, strip, rings, { cols: (j) => j < width });
}

/** Lid let into a level surface: dark seam all round, two ring-pulls on the after side and two hinges forward. */
export function lid(K, M, t0, t1, s0, s1, y, o = {}) {
  const k = 0.0035, w = 0.0045, dir = o.flip ? -1 : 1, sa = o.flip ? s1 : s0, sb = o.flip ? s0 : s1, p = rrect(t0, t1, s0, s1, 0.05, 3), q = rrect(t0 + w * 2, t1 - w * 2, s0 + w * 2, s1 - w * 2, 0.045, 3);
  K.prism(p, y, y + k, M.black, { holes: [q] });
  for (const f of t1 - t0 > 0.9 ? [0.22, 0.78] : [0.5]) ringPull(K, M, t0 + (t1 - t0) * f, y, sa + dir * 0.09);
  for (const f of [0.2, 0.8]) { const t = t0 + (t1 - t0) * f, s = sb - dir * 0.02; K.box(t - 0.045, t + 0.045, s - 0.022, s + 0.022, y, y + 0.009, M.black); }
}
