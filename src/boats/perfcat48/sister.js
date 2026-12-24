// A kit that builds this boat out of the Performance cat 50's modules. They go on working in that boat's stations; when all is built, every
// piece is moved to where it lies on this one (lines.js), and the pieces of the saloon are turned from side to side.

import { Kit } from '../../kit.js';
import { SHORTER, station, alongAt, height, upAt } from './lines.js';

/** How far aft the pieces go that are only moved, not drawn in with the platforms. */
const MOVED = { rudder: 0.35, davits: SHORTER };

export class SisterKit extends Kit {
  constructor() {
    super();
    /** Pieces that keep their size though they are over the shortened platforms. */
    this.apart = (name, fn) => this._mark('aft', MOVED[name], fn);
    /** Pieces built the other way round: port for starboard. */
    this.mirrored = (fn) => { this.turned = true; try { this._mark('turned', true, fn); } finally { this.turned = false; } };
  }

  _mark(key, value, fn) { const was = this.mark; this.mark = { ...was, [key]: value }; try { return fn(); } finally { this.mark = was; } }

  add(geom, mat, o) { const g = super.add(geom, mat, o); if (this.mark) Object.assign(g.userData, this.mark); return g; }

  /** Corners go from left to right as one looks at the display, so a turned one starts from its other side. */
  screen(kind, pts, face) {
    const at = ([t, y, s]) => [t, height(y), station(s)];
    if (!this.turned) return super.screen(kind, pts.map(at), face);
    const [a, b, c, d] = pts.map(([t, y, s]) => at([-t, y, s]));
    super.screen(kind, [b, a, d, c], [-face[0], face[1], face[2]]);
  }

  build() {
    const done = new Set();
    for (const bins of [this.bins, ...Object.values(this.parts).map((p) => p.bins)]) for (const list of bins.values()) for (const g of list) if (!done.has(g)) { done.add(g); place(g); }
    for (const { data } of Object.values(this.parts)) if (data.at) data.at = [data.at[0], height(data.at[1]), station(data.at[2])];
    if (this.door) this.door = [this.door[0], this.door[1], station(this.door[2])];
    return super.build();
  }
}

/** Move one piece from the longer boat to this one. */
function place(g) {
  const { position: P, normal: N, uv } = g.attributes, { aft, turned, small } = g.userData;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), s = -P.getZ(i), side = turned ? -1 : 1, ky = upAt(y), ks = aft == null ? alongAt(s) : 1;
    P.setXYZ(i, side * P.getX(i), height(y), -(aft == null ? station(s) : s - aft));
    const n = [side * N.getX(i), N.getY(i) / ky, N.getZ(i) / ks], l = Math.hypot(...n) || 1;       // a surface drawn in along s leans the other way
    N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l);
  }
  if (small) g.userData.small = [turned ? -small[0] : small[0], height(small[1]), -(aft == null ? station(-small[2]) : -small[2] - aft)];
  if (!turned) return;
  if (P.count === 6) {                             // a picture from the atlas (parts.js, decal) would read backwards
    const u = Array.from({ length: 6 }, (_, i) => uv.getX(i)), a = Math.min(...u), b = Math.max(...u);
    for (let i = 0; i < 6; i++) uv.setX(i, a + b - u[i]);
  }
  for (const A of [P, N, uv]) for (let i = 0; i + 2 < A.count; i += 3) for (let k = 0; k < A.itemSize; k++) {      // and keep each triangle's outside out
    const v = A.getComponent(i + 1, k); A.setComponent(i + 1, k, A.getComponent(i + 2, k)); A.setComponent(i + 2, k, v);
  }
}
