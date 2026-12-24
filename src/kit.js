// Modelling toolkit.
//
// Everything is authored in BOAT coordinates, in metres:
//   t = distance to starboard of the centreline (port is negative)
//   y = height above the waterline
//   s = distance forward of the stern
// and converted to three.js world space as (x, y, z) = (t, y, -s), so the bow
// points down -Z and starboard is +X.
//
// Geometry is collected per material and merged at the end, which keeps the
// whole boat to a few dozen draw calls - important for headset frame rates.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _ab = new THREE.Vector3(), _ac = new THREE.Vector3(), _n = new THREE.Vector3();

export const lerp = (a, b, f) => a + (b - a) * f;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0), 0, 1); return u * u * (3 - 2 * u); };

/** 1-D cubic Hermite interpolator through [x, y] knots (clamped at the ends). */
export function spline(knots) {
  const xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]), n = xs.length, m = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(i - 1, 0), b = Math.min(i + 1, n - 1);
    m[i] = (ys[b] - ys[a]) / (xs[b] - xs[a]);
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i]
      + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

/** Strip to position+normal, un-index, and add metre-scale box-projected UVs. */
function finish(geom) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i + 2 < p.count; i += 3) {
    _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2);
    _n.crossVectors(_ab.subVectors(_b, _a), _ac.subVectors(_c, _a));
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k), o = 2 * (i + k);
      if (ay >= ax && ay >= az) { uv[o] = x; uv[o + 1] = z; }
      else if (ax >= az) { uv[o] = z; uv[o + 1] = y; }
      else { uv[o] = x; uv[o + 1] = y; }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const SMALL = 1.5;   // metres corner to corner: pieces below that are smaller are furnishings

/** How much of what is below is drawn: nothing; the large pieces; the furnishings on the saloon's floor as well; everything. */
export const SHUT = 0, LARGE = 1, SALOON = 2, ALL = 3;

/**
 * What is below, kept at the end of each merged mesh in that order so that it can be left out at no cost, and the doors
 * and dark windows that hide its absence (Kit.shut, Kit.ajar, Kit.window).
 */
export class Furnishings {
  constructor() { this.meshes = []; this.at = []; this.tris = [0, 0, 0, 0]; this.stage = ALL; this.shut = this.ajar = this.door = null; this.groups = []; }
  /** Are ten of them within `far` metres of someone standing at x, y, z, and on their level? Fewer is a lamp or a hatch under the deck. */
  near(x, y, z, far) { let n = 0; return this.at.some(([a, b, c]) => b > y + 0.1 && b < y + 1.7 && (a - x) ** 2 + (c - z) ** 2 < far * far && ++n === 10); }
  /** Returns true if that changed anything. */
  show(stage) {
    if (stage === this.stage) return false; this.stage = stage;
    for (const { mesh, ends } of this.meshes) { mesh.geometry.setDrawRange(0, stage === ALL ? Infinity : ends[stage]); mesh.visible = ends[stage] > 0; }
    for (const g of this.groups) g.visible = stage !== SHUT;
    if (this.shut) this.shut.visible = stage === SHUT; if (this.ajar) this.ajar.visible = stage !== SHUT;
    return true;
  }
}

export class Kit {
  constructor() {
    this.bins = new Map(); // material -> geometry[]
    this.nav = [];         // geometry the visitor may stand on
    this.loose = new Map();      // of the pieces, and of each part: those marked by stock()
    this.parts = {};       // moving parts by name, when Kit.split is on
    this.screens = [];     // panels the sailing simulator puts live pages on
  }

  /**
   * Names a piece of the boat that can move: K.as('boom', () => { K.rod(...); }, { at: pivot }).
   * Normally this only runs fn. With Kit.split on (the sailing simulator sets it before building),
   * the pieces stay out of the merged boat and come back from build() as parts[name] = { group, ...data }.
   */
  as(name, fn, data = {}) {
    if (!Kit.split) return fn();
    const part = (this.parts[name] ||= { bins: new Map(), data, below: this.isBelow }), whole = this.bins;
    this.bins = part.bins;
    try { return fn(); } finally { this.bins = whole; }
  }

  /** Pieces that a part of one's own takes the place of (extras.js), such as the mainsheet she came with: meshes of their own, marked userData.stock, that can be hidden. */
  stock(fn) {
    const whole = this.bins; if (!this.loose.has(whole)) this.loose.set(whole, new Map());
    this.bins = this.loose.get(whole); try { return fn(); } finally { this.bins = whole; }
  }

  /**
   * Builds what is below: K.below(() => buildInterior(K), floor). With Kit.split on it can be left out while nobody can
   * see it: all of it when the boat is shut up, otherwise its small pieces (furnishings, not the bulkheads, soles and
   * settees one sees through a window). `floor`, on a catamaran, is the height of the saloon's: smaller things below it
   * are down in the hulls, out of sight from the cockpit. `helm`, [t, s, r], is for a boat steered from inside: of those,
   * the ones within r of it can be seen from there. See Furnishings.
   */
  below(fn, floor = -Infinity, helm = null) { const was = [this.isBelow, this.floor, this.helm]; Object.assign(this, { isBelow: true, floor, helm }); try { return fn(); } finally { [this.isBelow, this.floor, this.helm] = was; } }
  /** Within K.below: pieces that also show from outside, such as a hull's after bulkhead, and so are always there. */
  outside(fn) { const was = this.isBelow; this.isBelow = false; try { return fn(); } finally { this.isBelow = was; } }

  /**
   * Shutting up the boat, for the simulator when one looks at her from outside. K.shut(fn, at): pieces that are only
   * there when she is shut, such as the closed door (`at` is the middle of the doorway's sill, [t, y, s]). K.ajar(fn): those
   * only there when she is not, such as its leaves slid back. K.window(fn): the see-through pieces are windows into
   * the cabin, and go dark. The walkthrough always has her open.
   */
  shut(fn, at) { if (at) this.door = at; if (Kit.split) this.as('shut', fn); }
  ajar(fn) { return this.as('ajar', fn); }
  window(fn) { const was = this.isWindow; this.isWindow = true; try { return fn(); } finally { this.isWindow = was; } }

  /** For K.shut: n framed leaves of dark glass across an opening in the plane s, from t0 to t1 and y0 to y1. */
  leaves(s, t0, t1, y0, y1, n, frame, w = 0.05) {
    const d = 0.016, bar = (a, b, c, e, k = 0) => this.box(a, b, s - d - k, s + d + k, c, e, frame);
    this.quad([[t0, y0, s], [t1, y0, s], [t1, y1, s], [t0, y1, s]], Kit.blind);
    bar(t0, t1, y0, y0 + w); bar(t0, t1, y1 - w, y1);
    for (let i = 0; i <= n; i++) { const t = t0 + w / 2 + ((t1 - t0 - w) * i) / n; bar(t - w / 2, t + w / 2, y0, y1, 0.002); }
  }

  add(geom, mat, o = {}) {
    if (!mat) throw new Error('Kit.add: missing material');
    const g = finish(geom);
    if (Kit.split && this.isBelow) {
      g.computeBoundingBox(); const at = g.boundingBox.getCenter(_c).toArray(), small = !mat.transparent && g.boundingBox.min.distanceTo(g.boundingBox.max) < SMALL;
      g.userData.below = small ? (at[1] < this.floor && !(this.helm && Math.hypot(at[0] - this.helm[0], at[2] + this.helm[1]) < this.helm[2]) ? ALL : SALOON) : LARGE; if (small) g.userData.small = at;
    }
    if (Kit.split && this.isWindow && mat.transparent) { const dark = g.clone(); this.as('shut', () => { const l = this.bins.get(Kit.blind); if (l) l.push(dark); else this.bins.set(Kit.blind, [dark]); }); }
    let bin = this.bins.get(mat);
    if (!bin) this.bins.set(mat, (bin = []));
    bin.push(g);
    if (o.walk && this.bins !== this.parts.shut?.bins) this.nav.push(g);
    return g;
  }

  box(t0, t1, s0, s1, y0, y1, mat, o) {
    const g = new THREE.BoxGeometry(Math.abs(t1 - t0), Math.abs(y1 - y0), Math.abs(s1 - s0));
    g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2);
    return this.add(g, mat, o);
  }

  /** Box with rounded edges (cushions, mattresses, moulded parts). */
  rbox(t0, t1, s0, s1, y0, y1, mat, r = 0.05, o) {
    const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0);
    const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
    g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2);
    return this.add(g, mat, o);
  }

  /** Vertical extrusion of a plan polygon [[t, s], ...] between two heights. */
  prism(poly, y0, y1, mat, o = {}) {
    const sh = new THREE.Shape(poly.map(([t, s]) => new THREE.Vector2(t, s)));
    for (const h of o.holes || []) sh.holes.push(new THREE.Path(h.map(([t, s]) => new THREE.Vector2(t, s))));
    const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); // (t, s, h) -> (t, h, -s)
    g.translate(0, y0, 0);
    return this.add(g, mat, o);
  }

  /**
   * Chosen faces of a box: 'top', 'bottom', '+t', '-t', 'aft', 'fwd'. Used for furniture
   * that hull rooms pass beneath, so its underside and back never show from below.
   */
  faces(t0, t1, s0, s1, y0, y1, mat, sides, o = {}) {
    const a = Math.min(t0, t1), b = Math.max(t0, t1);
    const q = {
      top: [[[a, y1, s0], [b, y1, s0], [b, y1, s1], [a, y1, s1]], [0, 1, 0]],
      bottom: [[[a, y0, s0], [b, y0, s0], [b, y0, s1], [a, y0, s1]], [0, -1, 0]],
      '+t': [[[b, y0, s0], [b, y0, s1], [b, y1, s1], [b, y1, s0]], [1, 0, 0]],
      '-t': [[[a, y0, s0], [a, y0, s1], [a, y1, s1], [a, y1, s0]], [-1, 0, 0]],
      aft: [[[a, y0, s0], [b, y0, s0], [b, y1, s0], [a, y1, s0]], [0, 0, 1]],
      fwd: [[[a, y0, s1], [b, y0, s1], [b, y1, s1], [a, y1, s1]], [0, 0, -1]],
    };
    for (const k of sides) this.quad(q[k][0], mat, { ...o, face: q[k][1] });
  }

  /**
   * Marks four corners [t, y, s] as a display that the sailing simulator lights up. It draws nothing itself.
   * kind: 'chart', 'wind' or 'data' (the page it starts on), 'num' for a small one-number display, or 'compass'
   * for a round card, as wide as the square it is given, that turns with her heading.
   */
  screen(kind, pts, face) { this.screens.push({ kind, pts, face }); }

  /** Four-cornered panel. pts are [t, y, s]; o.face is the wanted world normal; o.screen marks it as a display. */
  quad(pts, mat, o = {}) {
    if (o.screen) this.screen(o.screen, pts, o.face);
    const v = pts.map((p) => new THREE.Vector3(p[0], p[1], -p[2]));
    let order = [0, 1, 2, 0, 2, 3];
    _n.crossVectors(_ab.subVectors(v[1], v[0]), _ac.subVectors(v[2], v[0]));
    if (o.face && _n.dot(_a.set(o.face[0], o.face[1], o.face[2])) < 0) order = [0, 2, 1, 0, 3, 2];
    const pos = [];
    for (const i of order) pos.push(v[i].x, v[i].y, v[i].z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return this.add(g, mat, o);
  }

  /** Flat panel in a transverse plane, from an outline of [t, y] points. */
  sheet(s, outline, mat, o = {}) {
    const sh = new THREE.Shape(outline.map(([t, y]) => new THREE.Vector2(t, y)));
    for (const h of o.holes || []) sh.holes.push(new THREE.Path(h.map(([t, y]) => new THREE.Vector2(t, y))));
    const g = new THREE.ShapeGeometry(sh);
    g.translate(0, 0, -s);
    return this.add(g, mat, o);
  }

  /** Smooth lofted surface from a grid of Vector3 (P[i][j]). */
  grid(P, mat, o = {}) {
    const ni = P.length, nj = P[0].length, pos = [], idx = [];
    if (o.face) { // pick the winding so the surface faces the requested way
      const i = Math.min(ni - 2, ni >> 1), j = Math.min(nj - 2, nj >> 1);
      _n.crossVectors(_ab.subVectors(P[i + 1][j], P[i][j]), _ac.subVectors(P[i + 1][j + 1], P[i][j]));
      o = { ...o, flip: _n.dot(_a.set(o.face[0], o.face[1], o.face[2])) < 0 };
    }
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) pos.push(P[i][j].x, P[i][j].y, P[i][j].z);
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
      if (o.only && !o.only(i, j)) continue;
      const a = i * nj + j, b = (i + 1) * nj + j, c = (i + 1) * nj + j + 1, d = i * nj + j + 1;
      if (o.flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return this.add(g, mat, o);
  }

  /** Ribbon between two rails of [t, y, s] points (decks, glazing, coamings). */
  band(railA, railB, mat, o = {}) {
    const P = railA.map((a, i) => [new THREE.Vector3(a[0], a[1], -a[2]), new THREE.Vector3(railB[i][0], railB[i][1], -railB[i][2])]);
    return this.grid(P, mat, o);
  }

  /** Round bar between two [t, y, s] points. */
  rod(a, b, r, mat, o = {}) {
    const A = new THREE.Vector3(a[0], a[1], -a[2]), B = new THREE.Vector3(b[0], b[1], -b[2]);
    const len = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, len, o.seg || 8, 1, !!o.open);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    return this.add(g, mat, o);
  }

  /** Polyline of rods (rails, rigging). */
  pipe(pts, r, mat, o) { for (let i = 0; i < pts.length - 1; i++) this.rod(pts[i], pts[i + 1], r, mat, o); }

  /** Vertical wall of given thickness following a plan polyline [[t, s], ...]. */
  wall(pts, y0, y1, thick, mat, o) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [t0, s0] = pts[i], [t1, s1] = pts[i + 1];
      const dx = t1 - t0, dz = -(s1 - s0), len = Math.hypot(dx, dz);
      const g = new THREE.BoxGeometry(len + thick, y1 - y0, thick);
      g.rotateY(Math.atan2(-dz, dx));
      g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2);
      this.add(g, mat, o);
    }
  }

  /** A view of the kit mirrored for one hull: u is |t|, sd is -1 (port) or +1 (starboard). */
  side(sd) {
    const K = this, T = (u) => sd * u;
    return {
      sd,
      box: (u0, u1, s0, s1, y0, y1, mat, o) => K.box(T(u0), T(u1), s0, s1, y0, y1, mat, o),
      rbox: (u0, u1, s0, s1, y0, y1, mat, r, o) => K.rbox(T(u0), T(u1), s0, s1, y0, y1, mat, r, o),
      prism: (poly, y0, y1, mat, o = {}) => K.prism(poly.map(([u, s]) => [T(u), s]), y0, y1, mat,
        o.holes ? { ...o, holes: o.holes.map((h) => h.map(([u, s]) => [T(u), s])) } : o),
      quad: (pts, mat, o = {}) => K.quad(pts.map(([u, y, s]) => [T(u), y, s]), mat,
        o.face ? { ...o, face: [sd * o.face[0], o.face[1], o.face[2]] } : o),
      // dir: +1 faces outboard, -1 faces inboard
      wallU: (u, s0, s1, y0, y1, dir, mat, o) => K.quad(
        [[T(u), y0, s0], [T(u), y0, s1], [T(u), y1, s1], [T(u), y1, s0]], mat, { ...o, face: [sd * dir, 0, 0] }),
      // dir: +1 faces forward, -1 faces aft
      wallS: (s, u0, u1, y0, y1, dir, mat, o) => K.quad(
        [[T(u0), y0, s], [T(u1), y0, s], [T(u1), y1, s], [T(u0), y1, s]], mat, { ...o, face: [0, 0, -dir] }),
      ceil: (u0, u1, s0, s1, y, mat, o) => K.quad(
        [[T(u0), y, s0], [T(u1), y, s0], [T(u1), y, s1], [T(u0), y, s1]], mat, { ...o, face: [0, -1, 0] }),
      floor: (u0, u1, s0, s1, y, mat, o) => K.quad(
        [[T(u0), y, s0], [T(u1), y, s0], [T(u1), y, s1], [T(u0), y, s1]], mat, { walk: true, ...o, face: [0, 1, 0] }),
      sheet: (s, outline, mat, o = {}) => K.sheet(s, outline.map(([u, y]) => [T(u), y]), mat,
        { ...o, holes: (o.holes || []).map((h) => h.map(([u, y]) => [T(u), y])) }),
      rod: (a, b, r, mat, o) => K.rod([T(a[0]), a[1], a[2]], [T(b[0]), b[1], b[2]], r, mat, o),
    };
  }

  /** Merge everything into one mesh per material, plus an invisible walk mesh. */
  build() {
    const group = new THREE.Group();
    let tris = 0;
    const small = new Furnishings();
    const meshes = (bins, into, stock) => { if (this.loose.has(bins)) meshes(this.loose.get(bins), into, true); for (const [mat, list] of bins) {
      const kinds = [0, 1, 2, 3].map((k) => list.filter((g) => (g.userData.below || 0) === k)), geoms = kinds.flat();
      const merged = mergeGeometries(geoms, false);
      if (!merged) continue;
      tris += merged.attributes.position.count / 3;
      const mesh = new THREE.Mesh(merged, mat);
      const flat = mat.userData.noShadow;
      mesh.castShadow = !flat;
      mesh.receiveShadow = !mat.userData.noReceive;
      if (mat.transparent) mesh.renderOrder = 2;
      mesh.name = mat.name || 'part';
      if (Kit.split) mesh.userData.runs = geoms.map((g) => g.attributes.position.count);      // how long each piece is: see sail/wreck.js
      if (stock) mesh.userData.stock = true;
      into.add(mesh);
      let n = 0; const ends = kinds.map((l, k) => { const c = l.reduce((a, g) => a + g.attributes.position.count, 0); small.tris[k] += c / 3; return (n += c); });
      if (ends[SHUT] < n) { small.meshes.push({ mesh, ends }); for (const g of geoms) if (g.userData.small) small.at.push(g.userData.small); }
    } };
    meshes(this.bins, group);
    const parts = {};
    for (const [name, part] of Object.entries(this.parts)) {
      const g = new THREE.Group();
      g.name = name;
      meshes(part.bins, g);
      group.add(g);
      parts[name] = { ...part.data, group: g }; if (part.below) small.groups.push(g);
    }

    small.shut = parts.shut?.group || null; small.ajar = parts.ajar?.group || null; small.door = this.door || null; if (small.shut) small.shut.visible = false;

    // Walk mesh: only the upward-facing triangles of walkable parts.
    const pos = [];
    for (const g of this.nav) {
      const p = g.attributes.position;
      for (let i = 0; i + 2 < p.count; i += 3) {
        _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2);
        _n.crossVectors(_ab.subVectors(_b, _a), _ac.subVectors(_c, _a));
        const len = _n.length();
        if (len < 1e-9 || _n.y / len < 0.7) continue;
        pos.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z);
      }
    }
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ng.computeBoundingSphere();
    ng.computeBoundingBox();
    const navMesh = new THREE.Mesh(ng, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
    navMesh.name = 'nav';
    group.add(navMesh);
    return { group, navMesh, tris, draws: this.bins.size, parts, screens: this.screens, furnishings: small };
  }
}

/** On: pieces named with Kit.as stay separate. Only the sailing simulator turns this on. */
Kit.split = false;

/** What windows look like when the boat is shut up; the simulator lights them from within at night. */
Kit.blind = Object.assign(new THREE.MeshStandardMaterial({ color: 0x0a0e11, roughness: 0.06, envMapIntensity: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), { name: 'blind' });

