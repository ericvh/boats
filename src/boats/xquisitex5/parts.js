// Fittings for the two Xquisite boats: bent tube, softened mouldings, small hardware, and a local frame for setting
// them on any surface. A finish is a material, or the name of a colour in the atlas (atlas.js).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const V = ([t, y, s]) => new THREE.Vector3(t, y, -s);
const UP = [0, 1, 0], DOWN = [0, -1, 0];

/** Round the bends of a polyline of [a, b, c] points. */
export function bend(pts, r, n = 3) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], leg = (q) => { const d = p.map((v, k) => q[k] - v), l = Math.hypot(...d), f = Math.min(r, l * 0.48) / l; return p.map((v, k) => v + d[k] * f); };
    const a = leg(pts[i - 1]), b = leg(pts[i + 1]), u = p.map((v, k) => v - a[k]), w = b.map((v, k) => v - p[k]);
    if (u.reduce((x, v, k) => x + v * w[k], 0) > 0.97 * Math.hypot(...u) * Math.hypot(...w)) { out.push(p); continue; }    // nearly straight
    for (let k = 0; k <= n; k++) { const f = k / n, g = 1 - f; out.push(p.map((v, j) => g * g * a[j] + 2 * g * f * v + f * f * b[j])); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Tube swept along world points, with smooth joints and closed ends. */
function sweep(P, r, seg, closed) {
  const n = P.length, pos = [], nrm = [], idx = [], T = P.map((p, i) => P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)].clone().sub(P[closed ? (i + n - 1) % n : Math.max(0, i - 1)]).normalize());
  let N = new THREE.Vector3(Math.abs(T[0].x) < 0.9 ? 1 : 0, Math.abs(T[0].x) < 0.9 ? 0 : 1, 0);
  const rad = typeof r === 'function' ? r : () => r;
  for (let i = 0; i < n; i++) {
    N = N.clone().addScaledVector(T[i], -N.dot(T[i])).normalize();
    const B = T[i].clone().cross(N), k = rad(i / Math.max(1, n - 1));
    for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)), q = P[i].clone().addScaledVector(d, k); pos.push(q.x, q.y, q.z); nrm.push(d.x, d.y, d.z); }
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = ((i + 1) % n) * seg + j, d = ((i + 1) % n) * seg + ((j + 1) % seg); idx.push(a, b, d, a, d, c); }
  if (!closed) for (const [i, f] of [[0, -1], [n - 1, 1]]) {
    const b = pos.length / 3; for (let j = 0; j < seg; j++) { const k = 3 * (i * seg + j); pos.push(pos[k], pos[k + 1], pos[k + 2]); nrm.push(T[i].x * f, T[i].y * f, T[i].z * f); }
    for (let j = 1; j < seg - 1; j++) idx.push(b, b + (f > 0 ? j : j + 1), b + (f > 0 ? j + 1 : j));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setIndex(idx);
  return g;
}

export function fittings(K, M, F) {
  const tint = (g, name) => { if (!g) return g; const [a, b, c, d] = F.uv(name), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + c) / 2, (b + d) / 2); return g; };
  const add = (g, m, o) => (typeof m === 'string' ? tint(K.add(g, F.atlas, o), m) : K.add(g, m, o));
  /** Use a kit call with a colour name: ink((m) => K.box(..., m), 'ropeRed'). */
  const ink = (fn, m) => (typeof m === 'string' ? tint(fn(F.atlas), m) : fn(m));

  const X = {
    tint, add, ink,
    tube: (pts, r, m, o = {}) => add(sweep((o.bend ? bend(pts, o.bend, o.n ?? 3) : pts).map(V), r, o.seg || 6, o.closed), m),
    /** Printed cell on four corners, in the order bottom left, bottom right, top right, top left as the viewer sees them. */
    print(pts, cell, face) {
      const g = K.quad(pts, F.atlas, { face }), p = g.attributes.position, uv = g.attributes.uv, [a, b, c, d] = F.uv(cell), Q = pts.map(V), C = [[a, b], [c, b], [c, d], [a, d]], v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let k = 0; Q.forEach((q, j) => { if (q.distanceToSquared(v) < Q[k].distanceToSquared(v)) k = j; }); uv.setXY(i, ...C[k]); }
      return g;
    },
    /** Spread a cell over a geometry already added, along two axes a and b (half-lengths) from the centre c. */
    wrap(g, cell, c, a, b) {
      const p = g.attributes.position, uv = g.attributes.uv, [u0, v0, u1, v1] = F.uv(cell), q = new THREE.Vector3(), A = V(a), B = V(b), C = V(c), f = (D) => Math.min(1, Math.max(0, 0.5 + q.dot(D) / D.lengthSq() / 2));
      for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).sub(C); uv.setXY(i, u0 + (u1 - u0) * f(A), v0 + (v1 - v0) * f(B)); }
      return g;
    },
    /** Bar of rectangular section between two points: w across, h in the plane of the bar and the vertical. */
    beam(a, b, w, h, m) {
      const A = V(a), B = V(b), z = B.clone().sub(A), l = z.length(); z.normalize();
      const x = new THREE.Vector3(0, 1, 0).cross(z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
      const g = new THREE.BoxGeometry(w, h, l); g.applyMatrix4(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(A.add(B).multiplyScalar(0.5)));
      return add(g, m);
    },
    /** Block: two cheeks, a sheave and a strap, hanging from o towards the direction d. */
    block(o, d, r = 0.035) {
      const L = X.frame(o, [1, 0, 0], d.map((v, i) => (i === 2 ? v : -v))); // local y runs back up to the fixing
      for (const z of [-0.016, 0.01]) L.disc(0, -r, z, z + 0.006, r, 'black', { seg: 12 });
      L.disc(0, -r, -0.01, 0.01, r * 0.78, 'grey', { seg: 10 }); L.disc(0, -r, 0.016, 0.019, r * 0.4, M.steel, { seg: 8 }); L.disc(0, -r, -0.019, -0.016, r * 0.4, M.steel, { seg: 8 });
      L.ring(0, 0.008, 0, 0.012, 0.004, M.steel, { seg: 8, rs: 4 });
    },
    /** Slab with softened edges from a plan outline [[t, s], ...]: cushions, mouldings, table tops. */
    soft(poly, y0, y1, m, r = 0.02, o = {}) {
      const sh = new THREE.Shape(poly.map(([t, s]) => new THREE.Vector2(t, s))), h = y1 - y0, b = Math.min(r, h / 2 - 1e-3);
      for (const q of o.holes || []) sh.holes.push(new THREE.Path(q.map(([t, s]) => new THREE.Vector2(t, s))));
      let g = new THREE.ExtrudeGeometry(sh, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: o.seg || 2, curveSegments: 4 });
      g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0); g.deleteAttribute('uv');
      g = toCreasedNormals(g, 0.75);
      return add(g, m, o);
    },
    /** Turned part: profile is [[radius, height], ...] from bottom to top; null starts a new edge. */
    lathe(o, n, profile, m, seg = 14) {
      let run = []; const runs = [run];
      for (const p of profile) { if (p) run.push(new THREE.Vector2(p[0], p[1])); else { const last = run[run.length - 1]; runs.push((run = [last.clone()])); } }
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize()), c = V(o);
      for (const r of runs) { const g = new THREE.LatheGeometry(r, seg); g.applyQuaternion(q); g.translate(c.x, c.y, c.z); add(g, m); }
    },
    /** Skin through closed rings of [t, y, s] points, capped at the last one (and the first with o.foot). */
    loft(rings, m, o = {}) {
      const P = rings.map((r) => [...r, r[0]].map(V)), c = P.flat().reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / P.flat().length);
      const i = P.length >> 1, j = P[0].length >> 2, a = P[Math.max(0, i - 1)][j], b = P[i][j], d = P[i][j + 1], flip = b.clone().sub(a).cross(d.clone().sub(b)).dot(b.clone().sub(c)) < 0;
      const g = K.grid(P, typeof m === 'string' ? F.atlas : m, { flip }); if (typeof m === 'string') tint(g, m);
      for (const [k, dy] of o.foot ? [[0, -1], [P.length - 1, 1]] : [[P.length - 1, 1]]) {
        const r = P[k].slice(0, -1), mid = r.reduce((v, p) => v.add(p), new THREE.Vector3()).multiplyScalar(1 / r.length), pos = [];
        r.forEach((p, q) => { const e = r[(q + 1) % r.length], up = p.clone().sub(mid).cross(e.clone().sub(mid)).y * dy > 0; for (const v of up ? [mid, p, e] : [mid, e, p]) pos.push(v.x, v.y, v.z); });
        const cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cap.computeVertexNormals(); add(cap, m);
      }
    },

    /**
     * Local frame on a surface: o = origin [t, y, s], n = the way the surface faces (world normal, as in kit.js), up = which
     * way is up on it. Then x runs to the viewer's right, y up and z out of the surface.
     */
    frame(o, n, up = UP) {
      const z = new THREE.Vector3(...n).normalize(), x = new THREE.Vector3(...up).cross(z).normalize(), y = z.clone().cross(x), c = V(o);
      const m4 = new THREE.Matrix4().makeBasis(x, y, z).setPosition(c), nn = [z.x, z.y, z.z];
      const p = (a, b, d = 0) => { const q = new THREE.Vector3(a, b, d).applyMatrix4(m4); return [q.x, q.y, -q.z]; };
      const L = {
        p, n: nn,
        geo: (g, m) => add(g.applyMatrix4(m4), m),
        box(x0, x1, y0, y1, z0, z1, m, r = 0, seg = 1) {
          const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0), k = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
          const g = r ? new RoundedBoxGeometry(w, h, d, seg, k) : new THREE.BoxGeometry(w, h, d);
          return L.geo(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m);
        },
        disc(a, b, z0, z1, r, m, o2 = {}) {
          const g = new THREE.CylinderGeometry(o2.r2 ?? r, r, Math.abs(z1 - z0), o2.seg || 12); g.rotateX(Math.PI / 2); g.scale(o2.sx || 1, o2.sy || 1, 1);
          return L.geo(g.translate(a, b, (z0 + z1) / 2), m);
        },
        ring(a, b, d, R, r, m, o2 = {}) { const g = new THREE.TorusGeometry(R, r, o2.rs || 6, o2.seg || 18); g.scale(o2.sx || 1, o2.sy || 1, 1); return L.geo(g.translate(a, b, d), m); },
        ball(a, b, d, r, m, o2 = {}) { const g = new THREE.SphereGeometry(r, o2.seg || 10, o2.rows || 6); g.scale(o2.sx || 1, o2.sy || 1, o2.sz || 1); return L.geo(g.translate(a, b, d), m); },
        rod: (a, b, r, m, o2) => ink((q) => K.rod(p(...a), p(...b), r, q, o2), m),
        tube: (pts, r, m, o2) => X.tube(pts.map((q) => p(...q)), r, m, o2),
        quad: (x0, x1, y0, y1, d, m, o2 = {}) => ink((q) => K.quad([p(x0, y0, d), p(x1, y0, d), p(x1, y1, d), p(x0, y1, d)], q, { ...o2, face: nn }), m),
        print: (x0, x1, y0, y1, d, cell) => X.print([p(x0, y0, d), p(x1, y0, d), p(x1, y1, d), p(x0, y1, d)], cell, nn),
        /** Flat outline [[x, y], ...], with holes, at height d. */
        sheet(pts, d, m, holes = []) { const sh = new THREE.Shape(pts.map((q) => new THREE.Vector2(...q))); for (const h of holes) sh.holes.push(new THREE.Path(h.map((q) => new THREE.Vector2(...q)))); return L.geo(new THREE.ShapeGeometry(sh).translate(0, 0, d), m); },
        lathe: (a, b, d, prof, m, seg) => X.lathe(p(a, b, d), nn, prof, m, seg),
        sub: (a, b, d, n2 = n, up2 = up) => X.frame(p(a, b, d), n2, up2),
      };
      return L;
    },

    /** Frame on an upright face between two plan points [t, s]: a on the viewer's left, b on the right. x runs from 0 to w. */
    face(a, b, y, dy = 0) { const L = X.frame([a[0], y, a[1]], [b[1] - a[1], dy, b[0] - a[0]]); L.w = Math.hypot(b[0] - a[0], b[1] - a[1]); return L; },
    /**
     * Joinery front w wide and h high: doors and drawers standing off a dark ground, so that the gaps between them are real.
     * cols: [[share of the width, [share of the height, bottom to top], latch], ...]; latch 'knob' (square, near the top
     * opening corner), 'pull' (ring in the middle), or '' for none. o.toe: height of the recess at the floor.
     */
    fronts(L, h, cols, m, o = {}) {
      const { toe = 0, gap = 0.0025, d = 0.016, w = L.w, x0 = 0, y0 = 0 } = o, W = cols.reduce((v, c) => v + c[0], 0);
      L.quad(x0, x0 + w, y0, y0 + h, 0.0005, F.charcoal);
      let x = x0;
      cols.forEach(([cw, rows, latch = 'knob'], i) => {
        const x1 = x + (w * cw) / W, H = rows.reduce((v, r) => v + r, 0); let y = y0 + toe;
        rows.forEach((r) => {
          const y1 = y + ((h - toe) * r) / H, a = x + gap, b = x1 - gap, lo = y + gap, hi = y1 - gap, Q = L.sub(0, 0, d);
          L.box(a, b, lo, hi, 0, d, m);
          if (latch === 'knob') X.knob(Q, rows.length > 1 && cw / W > 0.3 ? (a + b) / 2 : i % 2 ? a + 0.045 : b - 0.045, hi - Math.min(0.055, (hi - lo) / 2)); else if (latch === 'pull') X.pull(Q, (a + b) / 2, (lo + hi) / 2);
          y = y1;
        });
        x = x1;
      });
    },
    /** White basin standing on a counter: plan corners, counter height, depth. */
    basin([t0, t1], [s0, s1], y, h = 0.11, wall = 0.018) {
      const a = [[t0, s0], [t1, s0], [t1, s1], [t0, s1]], k = [[t0 + wall, s0 + wall], [t1 - wall, s0 + wall], [t1 - wall, s1 - wall], [t0 + wall, s1 - wall]], b = y + 0.012;
      X.soft(a, y - 0.002, y + h, M.ceramic, 0.008, { holes: [k], seg: 1 });
      K.quad(k.map(([t, s]) => [t, b, s]), M.ceramic, { face: [0, 1, 0] }); for (let i = 0; i < 4; i++) { const p = k[i], q = k[(i + 1) % 4]; K.quad([[p[0], b, p[1]], [q[0], b, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]]], M.ceramic, { face: [q[1] - p[1] ? (p[0] > (t0 + t1) / 2 ? -1 : 1) : 0, 0, q[0] - p[0] ? (p[1] > (s0 + s1) / 2 ? 1 : -1) : 0] }); }
      X.lathe([(t0 + t1) / 2, b, (s0 + s1) / 2], UP, [[0.026, 0], [0.024, 0.005], [0.001, 0.007]], M.steel, 12);
    },
    /** Floor laid with a printed cell, n by m tiles on the frame's plane. */
    tiles(L, x0, x1, y0, y1, z, cell, step = 0.32) { const n = Math.max(1, Math.round((x1 - x0) / step)), m = Math.max(1, Math.round((y1 - y0) / step)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) L.print(x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, y0 + ((y1 - y0) * j) / m, y0 + ((y1 - y0) * (j + 1)) / m, z, cell); },
    /** Lever handle on its plate. */
    lever(L, x, y, dir = 1) { L.box(x - 0.02, x + 0.02, y - 0.08, y + 0.08, 0, 0.007, M.steel, 0.006); L.tube([[x, y + 0.02, 0.005], [x, y + 0.02, 0.05], [x + dir * 0.11, y + 0.02, 0.05]], 0.009, M.steel, { bend: 0.025, seg: 7 }); },
    /** Floor hatch: a joint in the sole with a ring pull. */
    trap(t0, t1, s0, s1, y) { const L = X.frame([t0, y, s0], UP, [0, 0, -1]); X.gaps(L, [0, t1 - t0], [0, s1 - s0], 0.005, 0.002); X.pull(L, (t1 - t0) / 2, (s1 - s0) * 0.86); },

    // ------------------------------------------------------------ small hardware

    /** Recessed lamp with a steel ring. */
    downlight(o, n = DOWN) { X.lathe(o, n, [[0.044, -0.002], [0.044, 0.004], [0.037, 0.009], [0.031, 0.009]], M.steel, 12); X.lathe(o, n, [[0.031, 0.007], [0.0005, 0.007]], M.lamp, 12); },
    /** Round loudspeaker in a raised ring. */
    speaker(L, x, y, r = 0.095) { L.lathe(x, y, 0, [[r, 0], [r - 0.002, 0.009], [r - 0.01, 0.013]], 'plastic', 18); const g = L.disc(x, y, 0.004, 0.0095, r - 0.01, 'joint', { seg: 18 }), o = L.p(0, 0), k = (r - 0.01) * 1.12, d = (q) => q.map((v, i) => v - o[i]); X.wrap(g, 'speaker', L.p(x, y), d(L.p(k, 0)), d(L.p(0, k))); },
    /** Square steel push knob, as on every door and drawer aboard. */
    knob(L, x, y) { L.box(x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0, 0.01, 'dark'); L.box(x - 0.011, x + 0.011, y - 0.011, y + 0.011, 0.01, 0.013, M.steel); },
    /** Round flush pull with a steel ring. */
    pull(L, x, y) { L.disc(x, y, 0, 0.004, 0.024, 'dark', { seg: 12 }); L.ring(x, y, 0.005, 0.023, 0.005, M.steel, { seg: 14, rs: 4 }); L.box(x - 0.004, x + 0.004, y - 0.013, y + 0.013, 0.003, 0.009, M.steel); },
    /** Dark gaps around a row of fronts: xs and ys are the lines between them. */
    gaps(L, xs, ys, w = 0.004, d = 0.0025, m = F.charcoal) {
      for (const x of xs) L.quad(x - w / 2, x + w / 2, ys[0], ys[ys.length - 1], d, m);
      for (const y of ys) L.quad(xs[0], xs[xs.length - 1], y - w / 2, y + w / 2, d, m);
    },
    socket(L, x, y, cell = 'socket', w = 0.12, h = 0.07) { L.box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, 0, 0.006, 'dark'); L.print(x - w / 2 + 0.004, x + w / 2 - 0.004, y - h / 2 + 0.004, y + h / 2 - 0.004, 0.0075, cell); },
    /** Swivelling reading light. */
    reader(L, x, y, turn = 0) { L.disc(x, y, 0, 0.012, 0.022, M.steel, { seg: 10 }); L.rod([x, y, 0.01], [x, y, 0.05], 0.006, M.steel, { seg: 6 }); L.rod([x - 0.012, y + 0.018, 0.045], [x + 0.03 * turn + 0.02, y - 0.03, 0.085], 0.017, M.steel, { seg: 10, r2: 0.013 }); },
    /** Caged fan on its ring bracket, turned a little to the room. */
    fan(L) {
      L.ring(0, 0, 0.1, 0.1, 0.006, 'plastic', { seg: 16, rs: 5 }); L.ring(0, 0, 0.075, 0.085, 0.004, 'plastic', { seg: 14, rs: 4 });
      L.lathe(0, 0, 0.05, [[0.03, 0], [0.034, 0.03], [0.02, 0.055], [0.001, 0.06]], 'plastic', 10);
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; L.rod([Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.09], [Math.cos(a + 0.5) * 0.1, Math.sin(a + 0.5) * 0.1, 0.1], 0.0035, 'plastic', { seg: 4 }); }
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3, c = (r, b, z) => [Math.cos(a + b) * r, Math.sin(a + b) * r, z]; const q = [c(0.02, -0.3, 0.075), c(0.08, -0.32, 0.085), c(0.084, 0.36, 0.07), c(0.02, 0.5, 0.065)]; ink((m) => K.quad(q.map((v) => L.p(...v)), m), 'plastic'); }
      L.tube([[0, -0.1, 0.1], [0, -0.125, 0.06], [0, -0.1, 0.0]], 0.006, 'plastic', { bend: 0.03 }); L.disc(0, -0.1, 0, 0.01, 0.03, 'plastic');
    },
    /** Oval flush latch on a locker lid, z up. */
    latch(L, x = 0, y = 0) { L.disc(x, y, 0, 0.004, 0.05, M.steel, { seg: 12, sy: 0.55 }); L.box(x - 0.02, x + 0.02, y - 0.012, y + 0.012, 0.003, 0.006, 'mid'); },
    /** Deck filler cap. */
    filler(L) { L.lathe(0, 0, 0, [[0.05, 0], [0.047, 0.007], [0.032, 0.009], null, [0.032, 0.009], [0.001, 0.009]], M.steel, 14); L.box(-0.018, 0.018, -0.004, 0.004, 0.009, 0.011, 'mid'); },
    /** Horn cleat standing on two posts: x along the cleat. */
    cleat(L, l = 0.15) { for (const x of [-0.035, 0.035]) L.disc(x, 0, 0, 0.035, 0.016, M.steel, { seg: 8, r2: 0.011 }); L.tube([[-l, 0, 0.052], [-l * 0.5, 0, 0.044], [0, 0, 0.042], [l * 0.5, 0, 0.044], [l, 0, 0.052]], (f) => 0.007 + 0.007 * Math.sin(Math.PI * f), M.steel, { seg: 7 }); },
    /** Electric self-tailing winch, size 60: black drum, red line, polished top with its stripper arm. */
    winch(o, n = UP, turn = 0) {
      X.lathe(o, n, [[0.13, 0], [0.132, 0.03], [0.118, 0.045], null, [0.118, 0.045], [0.09, 0.06], [0.077, 0.1], [0.078, 0.15], [0.1, 0.17]], M.black, 20);
      X.lathe(o, n, [[0.1325, 0.031], [0.1225, 0.0415]], 'red', 20);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, L = X.frame(o, n, Math.abs(n[1]) > 0.5 ? [0, 0, -1] : UP); L.rod([Math.cos(a) * 0.084, Math.sin(a) * 0.084, 0.066], [Math.cos(a + 0.22) * 0.08, Math.sin(a + 0.22) * 0.08, 0.155], 0.005, M.black, { seg: 4 }); }
      X.lathe(o, n, [[0.1, 0.17], [0.117, 0.176], [0.117, 0.19], [0.104, 0.194], [0.104, 0.2], [0.12, 0.206], [0.12, 0.216]], M.black, 20);
      X.lathe(o, n, [[0.12, 0.216], [0.117, 0.23], [0.1, 0.24], [0.07, 0.244]], M.steel, 20);
      X.lathe(o, n, [[0.07, 0.244], [0.066, 0.25], [0.02, 0.25], null, [0.02, 0.25], [0.018, 0.242], [0.001, 0.242]], 'black', 14);
      const L = X.frame(o, n, Math.abs(n[1]) > 0.5 ? [Math.sin(turn), 0, -Math.cos(turn)] : UP); L.box(-0.02, 0.02, 0.09, 0.15, 0.205, 0.238, M.steel, 0.01); L.box(-0.014, 0.014, 0.128, 0.148, 0.14, 0.22, M.steel, 0.008);
    },
    /** Bank of rope clutches. x is across the bank; the lines leave towards -y. */
    clutches(L, colours, w = 0.034) {
      const n = colours.length, x0 = (-n * w) / 2;
      L.box(x0 - 0.008, -x0 + 0.008, -0.075, 0.1, 0, 0.012, 'black');
      colours.forEach((c, i) => {
        const a = x0 + i * w + 0.003, b = a + w - 0.006, m = (a + b) / 2;
        L.box(a, b, -0.07, 0.095, 0.01, 0.05, 'dark'); L.box(a + 0.003, b - 0.003, -0.085, 0.05, 0.05, 0.066, i % 2 ? 'mid' : 'black');
        L.box(a + 0.004, b - 0.004, 0.01, 0.07, 0.066, 0.072, M.steel);
        if (c) L.rod([m, -0.1, 0.028], [m, 0.12, 0.028], 0.0065, c, { seg: 6 });
      });
      for (const s of [-1, 1]) L.box(s * (-x0 + 0.002), s * (-x0 + 0.006), -0.06, 0.09, 0.005, 0.055, M.steel);
    },
    /** Basin tap with an arched spout: z up from the counter, spout towards +y. */
    tap(L, h = 0.17, reach = 0.12) { L.disc(0, 0, 0, 0.012, 0.026, F.inox, { seg: 12 }); L.disc(0, 0, 0.01, h * 0.72, 0.018, F.inox, { seg: 12 }); L.tube([[0, 0, h * 0.5], [0, 0.01, h], [0, reach, h - 0.005], [0, reach + 0.01, h - 0.045]], 0.011, F.inox, { bend: 0.05, n: 4, seg: 8 }); L.disc(0, 0, h * 0.72, h * 0.95, 0.019, F.inox, { seg: 12 }); L.rod([0, -0.015, h * 0.85], [0, -0.075, h * 0.98], 0.005, F.inox, { seg: 6 }); },
    /** Shower set on a wall: mixer, hose and hand piece on a bracket. */
    handShower(L, h = 0.75) {
      L.box(-0.045, 0.045, -0.02, 0.02, 0, 0.03, F.inox, 0.008); for (const x of [-0.055, 0.055]) L.disc(x, 0, 0, 0.05, 0.02, F.inox, { seg: 12 }); L.rod([0.055, 0.0, 0.045], [0.055, 0.05, 0.05], 0.006, F.inox);
      L.tube([[0, -0.02, 0.03], [-0.01, -0.16, 0.05], [0.07, -0.2, 0.05], [0.1, 0.1, 0.045], [0.05, h * 0.7, 0.05], [0.02, h - 0.05, 0.06]], 0.007, M.steel, { bend: 0.1, n: 4, seg: 6 });
      L.box(0, 0.04, h - 0.03, h + 0.02, 0, 0.045, F.inox, 0.008); L.rod([0.02, h - 0.06, 0.055], [0.02, h + 0.09, 0.085], 0.011, M.steel, { seg: 8 }); L.lathe(0.02, h + 0.1, 0.075, [[0.018, 0], [0.04, 0.018], [0.04, 0.026], null, [0.04, 0.026], [0.001, 0.026]], M.steel, 12);
    },
    /** Roll on its holder, and a towel rail. */
    roll(L) { L.disc(0, 0, 0.002, 0.012, 0.018, F.inox); L.rod([0, 0, 0.01], [0, 0, 0.05], 0.006, F.inox); L.rod([-0.06, 0, 0.05], [0.07, 0, 0.05], 0.006, F.inox); L.rod([-0.05, 0, 0.05], [0.05, 0, 0.05], 0.046, 'plastic', { seg: 14 }); },
    towelRail(L, w, towel) { for (const x of [-w / 2, w / 2]) { L.box(x - 0.016, x + 0.016, -0.016, 0.016, 0, 0.01, F.inox); L.rod([x, 0, 0], [x, 0, 0.06], 0.008, F.inox); } L.rod([-w / 2 - 0.02, 0, 0.06], [w / 2 + 0.02, 0, 0.06], 0.011, F.inox, { seg: 8 }); if (towel) { const [a, b, c] = towel; L.box(a, b, -0.42, 0.012, 0.072, 0.082, c, 0.004); L.box(a, b, -0.3, 0.012, 0.038, 0.048, c, 0.004); L.box(a, b, 0.004, 0.016, 0.04, 0.08, c, 0.004); } },
    /** Marine toilet, round seat with the lid down: origin on the floor at the wall, z out into the room. */
    wc(o, n) {
      const L = X.frame(o, n), k = Array.from({ length: 22 }, (_, i) => (i / 22) * Math.PI * 2), c = 0.27;
      // ring of the bowl at height y: half-width w, front reach f, back reach b (squarer towards the wall)
      const ring = (y, w, f, b, e = 0.8) => k.map((a) => { const s = Math.sin(a), q = Math.cos(a); return L.p(w * Math.sign(q) * Math.abs(q) ** (s < 0 ? e * 0.72 : 1), y, c + (s > 0 ? f * s : -b * Math.abs(s) ** (e * 0.72))); });
      X.loft([ring(0, 0.12, 0.13, 0.24), ring(0.06, 0.118, 0.125, 0.24), ring(0.17, 0.125, 0.14, 0.245), ring(0.27, 0.165, 0.2, 0.255), ring(0.35, 0.188, 0.235, 0.262), ring(0.385, 0.19, 0.24, 0.265)], M.ceramic);
      X.loft([ring(0.392, 0.193, 0.245, 0.16), ring(0.4, 0.2, 0.252, 0.165), ring(0.415, 0.2, 0.252, 0.165), ring(0.43, 0.192, 0.244, 0.16), ring(0.438, 0.16, 0.21, 0.13)], M.ceramic);
      L.box(-0.17, 0.17, 0.386, 0.432, 0.005, 0.095, M.ceramic, 0.018, 2); for (const x of [-0.09, 0.09]) L.rod([x - 0.03, 0.428, 0.1], [x + 0.03, 0.428, 0.1], 0.009, M.steel);
    },
  };
  return X;
}
