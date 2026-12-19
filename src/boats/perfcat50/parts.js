// Small parts shared by the Performance cat 50's modules: solids the kit has no method for, deck hardware,
// and the "deco" atlas (pictures, switch panels and plain paint colours on one texture).
// Everything takes boat coordinates [t, y, s], like the kit.

import * as THREE from 'three';
import { DECO, PAINT } from './mats.js';

export const V = ([t, y, s]) => new THREE.Vector3(t, y, -s);

// ------------------------------------------------------------------- solids

/**
 * Rounded box about the origin, without the cells three's RoundedBoxGeometry spends on its flat faces:
 * n steps round each edge cost 44, 92 or 156 triangles for n = 1, 2, 3 (against 108, 300, 588).
 */
export function rounded(w, h, d, r, n = 1) {
  r = Math.min(r, w / 2.02, h / 2.02, d / 2.02);
  const c = [w / 2 - r, h / 2 - r, d / 2 - r], pos = [], nor = [];
  const put = (S, N) => { const l = Math.hypot(...N); for (let a = 0; a < 3; a++) { nor.push((S[a] * N[a]) / l); pos.push(S[a] * (c[a] + (r * N[a]) / l)); } };
  const tri = (...v) => { // v = [signs, direction] three times; wound to face outwards
    const at = v.map(([S, N]) => { const l = Math.hypot(...N); return [0, 1, 2].map((a) => S[a] * (c[a] + (r * N[a]) / l)); }), u = [0, 1, 2].map((a) => at[1][a] - at[0][a]), q = [0, 1, 2].map((a) => at[2][a] - at[0][a]);
    const out = [0, 1, 2].reduce((m, a) => m + (u[(a + 1) % 3] * q[(a + 2) % 3] - u[(a + 2) % 3] * q[(a + 1) % 3]) * (v[0][0][a] * v[0][1][a] + v[1][0][a] * v[1][1][a] + v[2][0][a] * v[2][1][a]), 0);
    for (const k of out >= 0 ? v : [v[0], v[2], v[1]]) put(...k);
  };
  const quad = (A, B, C, D) => { tri(A, B, C); tri(A, C, D); }, sg = [-1, 1];
  for (const x of sg) for (const y of sg) for (const z of sg) for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { // corners
    const S = [x, y, z], at = (a, b) => [S, [a, b, n - a - b]]; tri(at(i, j), at(i + 1, j), at(i, j + 1)); if (j < n - i - 1) tri(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  }
  for (let a = 0; a < 3; a++) { // edges along axis a, then the two faces across it
    const b = (a + 1) % 3, e = (a + 2) % 3, S = (p, q, m) => { const v = [0, 0, 0]; v[a] = p; v[b] = q; v[e] = m; return v; };
    for (const p of sg) for (const q of sg) for (let i = 0; i < n; i++) quad([S(-1, p, q), S(0, n - i, i)], [S(1, p, q), S(0, n - i, i)], [S(1, p, q), S(0, n - i - 1, i + 1)], [S(-1, p, q), S(0, n - i - 1, i + 1)]);
    for (const p of sg) quad([S(p, -1, -1), S(1, 0, 0)], [S(p, 1, -1), S(1, 0, 0)], [S(p, 1, 1), S(1, 0, 0)], [S(p, -1, 1), S(1, 0, 0)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** Box with softened edges between two corners, for handles, plates and frames. */
export const cbox = (K, t0, t1, s0, s1, y0, y1, mat, r = 0.008, n = 1) =>
  K.add(rounded(Math.abs(t1 - t0), Math.abs(y1 - y0), Math.abs(s1 - s0), r, n).translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2), mat);

/** Straight bar of w x h section from a to b; `out` is the way its h side looks. */
export function beam(K, a, b, w, h, out, mat, r = 0) {
  const A = V(a), B = V(b), y = B.clone().sub(A), L = y.length(); y.normalize();
  const z = V(out); z.addScaledVector(y, -z.dot(y)).normalize();
  const g = r ? rounded(w, L, h, r) : new THREE.BoxGeometry(w, L, h);
  return K.add(g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(A.add(B).multiplyScalar(0.5))), mat);
}

/** Turned part: profile [[radius, height], ...] from the bottom up, standing at `at` along `dir`. */
export function lathe(K, at, profile, mat, seg = 12, dir = null) {
  const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg);
  if (dir) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize()));
  return K.add(g.translate(at[0], at[1], -at[2]), mat);
}

/** Round bar bent smoothly through points. */
export function tube(K, pts, r, mat, { n = pts.length * 4, seg = 6, closed = false } = {}) {
  return K.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), closed, 'catmullrom', 0.5), n, r, seg, closed), mat);
}

/** Polygon with its corners rounded to radius r. */
export function round(pts, r, n = 3) {
  const out = [], m = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + m - 1) % m], b = pts[(i + 1) % m], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, la * 0.49, lb * 0.49);
    const A = [p[0] + ((a[0] - p[0]) * k) / la, p[1] + ((a[1] - p[1]) * k) / la], B = [p[0] + ((b[0] - p[0]) * k) / lb, p[1] + ((b[1] - p[1]) * k) / lb];
    for (let j = 0; j <= n; j++) { const f = j / n, g = 1 - f; out.push([g * g * A[0] + 2 * g * f * p[0] + f * f * B[0], g * g * A[1] + 2 * g * f * p[1] + f * f * B[1]]); }
  });
  return out;
}
export const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];

/**
 * Thick plate of any outline, with bevelled edges. plane 'ts': outline [t, s], thickness from a to b in y;
 * 'ty': outline [t, y], thickness in s; 'sy': outline [s, y], thickness in t.
 */
export function slab(K, plane, outline, a, b, mat, { holes = [], bevel = 0, steps = 2, ...o } = {}) {
  const v2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), sh = new THREE.Shape(v2(outline));
  for (const h of holes) sh.holes.push(new THREE.Path(v2(h)));
  const lo = Math.min(a, b), d = Math.abs(b - a);
  const g = new THREE.ExtrudeGeometry(sh, bevel ? { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: steps, curveSegments: 1 } : { depth: d, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, bevel);
  if (plane === 'ts') g.rotateX(-Math.PI / 2).translate(0, lo, 0);
  else if (plane === 'ty') g.translate(0, 0, -Math.max(a, b));
  else g.rotateY(Math.PI / 2).translate(lo, 0, 0);
  return K.add(g, mat, o);
}

// -------------------------------------------------------------- deco atlas

/** Give a part of X.deco one plain colour from the paint row. */
export function paint(g, name) {
  const i = PAINT.findIndex(([n]) => n === name), uv = g.attributes.uv;
  if (i < 0) throw new Error(`no paint ${name}`);
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (i * 32 + 16) / DECO.size, 1 - 16 / DECO.size);
  return g;
}

/** Picture from the atlas on four corners, given as you see them: bottom left, bottom right, top right, top left. */
export function decal(K, X, name, bl, br, tr, tl) {
  const [x, y, w, h] = DECO[name], n = DECO.size, g = new THREE.BufferGeometry();
  const P = [bl, br, tr, bl, tr, tl].map(V), U = [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3)); g.computeVertexNormals();
  return K.add(g, X.deco).setAttribute('uv', new THREE.Float32BufferAttribute(U.flatMap(([u, v]) => [(x + 1 + u * (w - 2)) / n, 1 - (y + 1 + v * (h - 2)) / n]), 2));
}

// ------------------------------------------------------------ deck hardware

/** Self-tailing winch: black skirt and waisted drum, chrome top, a thin red ring (helm photo). */
export function winch(K, M, X, [t, y, s], k = 1, rope) {
  const at = (h) => [t, y + h * k, s], p = (l) => l.map(([r, h]) => [r * k, h * k]);
  lathe(K, at(0), p([[0.094, 0], [0.096, 0.012], [0.092, 0.062], [0.07, 0.086], [0.054, 0.1], [0.052, 0.15], [0.07, 0.168]]), M.black, 14);
  lathe(K, at(0.168), p([[0.07, 0], [0.078, 0.004], [0.078, 0.02], [0.056, 0.034], [0.02, 0.04], [0, 0.04]]), M.steel, 14);
  paint(lathe(K, at(0.046), p([[0.0945, 0], [0.0942, 0.005]]), X.deco, 14), 'red');
  if (rope) for (const h of [0.108, 0.122, 0.136]) paint(K.add(new THREE.TorusGeometry(0.06 * k, 0.0075 * k, 5, 14).rotateX(Math.PI / 2).translate(...V(at(h)).toArray()), X.deco), rope);
}

/** Low black cleat on two feet, along s. */
export function cleat(K, M, [t, y, s], L = 0.3) {
  cbox(K, t - 0.019, t + 0.019, s - L / 2, s + L / 2, y + 0.036, y + 0.062, M.black, 0.011);
  for (const d of [-0.055, 0.055]) cbox(K, t - 0.022, t + 0.022, s + d - 0.026, s + d + 0.026, y - 0.002, y + 0.045, M.black, 0.01);
}

/** Deck hatch: white plinth, black frame with rounded corners, smoked lid with its two inner handles. */
export function hatch(K, M, t0, t1, s0, s1, y, { walk = false, open = false } = {}) {
  const o = (d, r) => round(rect(t0 - d, t1 + d, s0 - d, s1 + d), r), top = y + 0.03;
  slab(K, 'ts', o(0.055, 0.09), y - 0.01, y + 0.012, M.gel, { holes: open ? [o(0.0, 0.05)] : [], bevel: 0.006, steps: 1 });
  slab(K, 'ts', o(0.034, 0.075), y, top, M.black, { holes: [o(0, 0.05)], bevel: 0.005, steps: 1 });
  slab(K, 'ts', o(0.002, 0.05), y + 0.014, top - 0.007, open ? M.glass : M.darkGlass, { walk });
  const tm = (t0 + t1) / 2, w = (t1 - t0) * 0.27;
  for (const sd of [-1, 1]) K.rod([tm + sd * w, open ? y - 0.02 : top - 0.008, s0 + 0.075], [tm + sd * w, top + 0.004, s0 + 0.075], 0.024, M.black, { seg: 8 });
}

/** Round ceiling light: steel ring and warm lens. */
export function downlight(K, M, t, s, y, r = 0.042) {
  lathe(K, [t, y + 0.002, s], [[r, 0], [r, 0.006], [r * 0.72, 0.01]], M.steel, 12, [0, -1, 0]);
  K.add(new THREE.CircleGeometry(r * 0.74, 12).rotateX(Math.PI / 2).translate(t, y - 0.0075, -s), M.lamp);
}

/** Block: two black cheeks and a steel pin, hanging at a point. */
export function block(K, M, [t, y, s], r = 0.04, dir = [1, 0, 0]) {
  const d = V(dir).normalize().multiplyScalar(0.016), a = [t - d.x, y, s + d.z], b = [t + d.x, y, s - d.z];
  K.rod(a, b, r, M.black, { seg: 10 });
  K.rod([a[0] - d.x * 0.3, y, a[2] + d.z * 0.3], [b[0] + d.x * 0.3, y, b[2] - d.z * 0.3], r * 0.3, M.steel, { seg: 6 });
}

/** Caged cabin fan, as in every cabin and over the galley: at a point, looking along `dir`. */
export function fan(K, M, X, at, dir, r = 0.085) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(dir).normalize()), c = V(at);
  const put = (g, m) => K.add(g.applyQuaternion(q).translate(c.x, c.y, c.z), m);
  for (const [R, z] of [[r, 0], [r * 0.93, 0.022], [r * 0.5, 0.036]]) paint(put(new THREE.TorusGeometry(R, 0.0035, 4, 16).translate(0, 0, z), X.deco), 'white');
  paint(put(new THREE.CylinderGeometry(0.02, 0.026, 0.06, 8).rotateX(Math.PI / 2).translate(0, 0, 0.0), X.deco), 'white');
  for (let k = 0; k < 3; k++) paint(put(new THREE.BoxGeometry(r * 0.8, 0.045, 0.003).rotateX(0.5).translate(r * 0.46, 0, 0.004).rotateZ((k * Math.PI * 2) / 3), X.deco), 'glaze');
  for (let k = 0; k < 6; k++) paint(put(new THREE.BoxGeometry(r, 0.003, 0.003).translate(r * 0.5, 0, 0).rotateY(-0.36).translate(0, 0, 0.0).rotateZ((k * Math.PI) / 3), X.deco), 'white');
  paint(put(new THREE.BoxGeometry(0.03, 0.03, 0.08).translate(0, 0, -0.06), X.deco), 'white');
}

/** Thin shadow lines round a rectangle: lids and doors let flush into a moulding. P(a, b) gives a point; n = its normal. */
export function seam(K, X, P, a0, a1, b0, b1, n, w = 0.005, colour = 'shadow') {
  const L = (p, q, r, s) => paint(K.quad([P(...p), P(...q), P(...r), P(...s)], X.deco, { face: n }), colour);
  L([a0, b0], [a1, b0], [a1, b0 + w], [a0, b0 + w]); L([a0, b1 - w], [a1, b1 - w], [a1, b1], [a0, b1]);
  L([a0, b0], [a0 + w, b0], [a0 + w, b1], [a0, b1]); L([a1 - w, b0], [a1, b0], [a1, b1], [a1 - w, b1]);
}

/** Loose cushion: rounded pad with a piped seam round its upper edge (and the lower one, if `low`). */
export function pad(K, X, t0, t1, s0, s1, y0, y1, mat = X.pewter, { r = 0.04, welt = 'grey', low = false, upright = null } = {}) {
  const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0), q = Math.min(r, w / 2.1, h / 2.1, d / 2.1);
  cbox(K, t0, t1, s0, s1, y0, y1, mat, q, 2);
  if (!welt) return;
  const c = q * 0.3, ring = (f) => round(f, q * 0.9, 2), put = (pts) => { const g = tube(K, pts, 0.0042, welt === 'cream' ? mat : X.deco, { n: pts.length, seg: 4, closed: true }); if (welt !== 'cream') paint(g, welt); };
  if (upright === 's') for (const s of [s0 + c]) put(ring(rect(Math.min(t0, t1) + c, Math.max(t0, t1) - c, y0 + c, y1 - c)).map(([t, y]) => [t, y, s]));       // back cushion seen from aft
  else if (upright === '-s') put(ring(rect(Math.min(t0, t1) + c, Math.max(t0, t1) - c, y0 + c, y1 - c)).map(([t, y]) => [t, y, s1 - c]));
  else if (upright) put(ring(rect(s0 + c, s1 - c, y0 + c, y1 - c)).map(([s, y]) => [upright > 0 ? Math.max(t0, t1) - c : Math.min(t0, t1) + c, y, s]));
  else for (const y of low ? [y1 - c, y0 + c] : [y1 - c]) put(ring(rect(Math.min(t0, t1) + c, Math.max(t0, t1) - c, s0 + c, s1 - c)).map(([t, s]) => [t, y, s]));
}

/** Flat-sided strip of w x h section along a line of points. */
export const strip = (K, pts, w, h, out, mat) => { for (let i = 0; i + 1 < pts.length; i++) beam(K, pts[i], pts[i + 1], w, h, out, mat); };

/** Coil of rope lying flat. */
export function coil(K, X, [t, y, s], r, colour, n = 3) {
  for (let k = 0; k < n; k++) paint(K.add(new THREE.TorusGeometry(r * (1 - 0.1 * k), 0.008, 5, 14).scale(1.25, 1, 1).rotateX(Math.PI / 2).rotateY(k * 1.1).translate(t + 0.01 * k, y + 0.008 + 0.012 * k, -s), X.deco), colour);
}

/** Rope through points, in a colour of the paint row. */
export const line = (K, X, pts, colour, r = 0.006, seg = 5) => { for (let i = 0; i + 1 < pts.length; i++) paint(K.rod(pts[i], pts[i + 1], r, X.deco, { seg, open: true }), colour); };
