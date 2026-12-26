// Where people can be on deck: the floors they can walk on and the seats they can sit on, found in the boat's own model,
// so that any boat has them, imported ones too. Boat coordinates in metres: x to starboard, y up, s forward of the stern (z = -s).

const TOP = 0.05, WALK = 0.1, SOLID = 0.1, UPRIGHT = 0.95;
/** Places (each boat's index.js) that are out on deck, or up on a flybridge or roof. The others are below or in the saloon. */
const OUT = /^(cockpit|wheel|fly|lounge|sundeck|foredeck|sidedeck|swim|transom|platform|cabintop|trimmer|crew|hiking|bow|trampoline|tiller|pit|porthelm|lowerhelm)$/;

/** A grid over the boat seen from above, with a list of heights in each cell. */
class Layers {
  constructor(box, size) { Object.assign(this, { x0: box.x0, s0: box.s0, size, nx: Math.ceil((box.x1 - box.x0) / size), ns: Math.ceil((box.s1 - box.s0) / size) }); this.at = new Array(this.nx * this.ns); }
  key(x, s) { const i = Math.floor((x - this.x0) / this.size), j = Math.floor((s - this.s0) / this.size); return i < 0 || j < 0 || i >= this.nx || j >= this.ns ? -1 : j * this.nx + i; }
  put(k, y) { const a = (this.at[k] ||= []); for (const q of a) if (Math.abs(q - y) < 0.015) return; a.push(y); }
  /** The height in this cell nearest to y, within a tolerance, or null. */
  near(x, s, y, tol) { const a = this.at[this.key(x, s)]; let best = null; if (a) for (const q of a) if (Math.abs(q - y) <= tol && (best === null || Math.abs(q - y) < Math.abs(best - y))) best = q; return best; }
  /** Fill in a triangle: the cells whose middle lies under it. */
  triangle(a, b, c) {
    const g = this.size, d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d) < 1e-9) return;
    const lo = (k, o) => Math.max(0, Math.ceil((Math.min(a[k], b[k], c[k]) - o) / g - 0.5)), hi = (k, o, n) => Math.min(n - 1, Math.floor((Math.max(a[k], b[k], c[k]) - o) / g - 0.5));
    for (let j = lo(2, this.s0), J = hi(2, this.s0, this.ns), I = hi(0, this.x0, this.nx), i0 = lo(0, this.x0); j <= J; j++) for (let i = i0; i <= I; i++) {
      const x = this.x0 + (i + 0.5) * g - a[0], s = this.s0 + (j + 0.5) * g - a[2], u = (x * (c[2] - a[2]) - (c[0] - a[0]) * s) / d, v = ((b[0] - a[0]) * s - x * (b[2] - a[2])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) this.put(j * this.nx + i, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
    }
  }
}
/** Each triangle of a mesh, as three points [x, y, s] in the axes of `into` (a matrix from the world). */
function triangles(mesh, m, each) {
  const e = m.elements, P = mesh.geometry.attributes.position, I = mesh.geometry.index, n = I ? I.count : P.count, p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) { const v = I ? I.getX(i + k) : i + k, x = P.getX(v), y = P.getY(v), z = P.getZ(v), o = p[k]; o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = -(e[2] * x + e[6] * y + e[10] * z + e[14]); }
    each(p[0], p[1], p[2]);
  }
}

/**
 * model: a built boat; meshes: [{ mesh, matrix }] of what stands still on her, matrix taking the mesh to boat axes; steer: { t, s, y, inside } where she is steered.
 * Gives .seats [{ x, y, s, face, back, floor }]: the middle of the hips on the cushion, which way they face (radians from the bow, + to starboard),
 * whether there is a back to lean on and the floor under the feet; .floorAt(x, s, y), .path(from, to) and .rail(side, s).
 */
export class Deck {
  constructor(model, meshes, steer) {
    const outs = model.places.filter((p) => OUT.test(p.id)), ins = model.places.filter((p) => !OUT.test(p.id) && p.id !== 'helm'), ys = [...outs.map((p) => p.y ?? 1), steer.y], y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 2.2;
    const loa = model.spec.loa ?? 14, half = (model.spec.beam ?? 8) / 2 + 0.3, box = { x0: -half, x1: half, s0: -1.2, s1: loa + 0.5 }; this.half = half; this.loa = loa;
    const tops = (this.tops = new Layers(box, TOP)), floor = (this.floor = new Layers(box, WALK)), nx = Math.ceil((2 * half) / SOLID), ns = Math.ceil((box.s1 - box.s0) / SOLID), ny = Math.ceil((y1 - y0) / SOLID), solid = new Uint8Array(nx * ns * ny);
    const mark = (x, y, s) => { const i = Math.floor((x + half) / SOLID), j = Math.floor((s - box.s0) / SOLID), k = Math.floor((y - y0) / SOLID); if (i >= 0 && j >= 0 && k >= 0 && i < nx && j < ns && k < ny) solid[(k * ns + j) * nx + i] = 1; };
    this.solid = (x, y, s) => { const i = Math.floor((x + half) / SOLID), j = Math.floor((s - box.s0) / SOLID), k = Math.floor((y - y0) / SOLID); return i >= 0 && j >= 0 && k >= 0 && i < nx && j < ns && k < ny && solid[(k * ns + j) * nx + i] === 1; };
    for (const { mesh, matrix } of meshes) triangles(mesh, matrix, (a, b, c) => {
      const lo = Math.min(a[1], b[1], c[1]), hi = Math.max(a[1], b[1], c[1]); if (hi < y0 || lo > y1) return;
      const ux = b[0] - a[0], uy = b[1] - a[1], us = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vs = c[2] - a[2], Ny = us * vx - ux * vs, Nx = uy * vs - us * vy, Ns = ux * vy - uy * vx, len = Math.hypot(Nx, Ny, Ns); if (len < 1e-9) return;
      if (Math.abs(Ny) / len > 0.86) tops.triangle(a, b, c);
      const m = Math.min(90, Math.ceil(Math.hypot(ux, uy, us) / 0.08)), n = Math.min(90, Math.ceil(Math.hypot(vx, vy, vs) / 0.08));
      for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const u = i / m, v = j / n; if (u + v <= 1.0001) mark(a[0] + ux * u + vx * v, a[1] + uy * u + vy * v, a[2] + us * u + vs * v); }
    });
    const unit = { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }; triangles(model.navMesh, unit, (a, b, c) => floor.triangle(a, b, c));
    this._label(outs, ins, steer); this.seats = this._seats();
  }

  /** Every bit of floor belongs to the place it is the shortest walk from: that tells the deck from the saloon. */
  _label(outs, ins, steer) {
    const F = this.floor, tag = (this.tag = new Map()), todo = [], start = (x, s, y, v) => { for (const r of [0, 0.15, 0.3, 0.45]) for (let a = 0; a < 8; a++) { const px = x + r * Math.cos(a * 0.785), ps = s + r * Math.sin(a * 0.785), q = F.near(px, ps, y, 0.35); if (q !== null) { const k = F.key(px, ps); if (!tag.has(this._id(k, q))) { tag.set(this._id(k, q), v); todo.push([k, q, v]); } return; } } };
    start(steer.t, steer.s, steer.y, steer.inside ? 2 : 1); for (const p of outs) start(p.t, p.s, p.y ?? 1, 1); for (const p of ins) start(p.t, p.s, p.y ?? 0, 2);
    for (let n = 0; n < todo.length; n++) { const [k, y, v] = todo[n]; this._next(k, y, (q, h) => { const id = this._id(q, h); if (!tag.has(id)) { tag.set(id, v); todo.push([q, h, v]); } }); }
  }
  _id(k, y) { return k * 1000 + Math.round((y + 2) * 20); }
  /** The bits of floor one step from this one. Steps of up to 45 cm are climbed. */
  _next(k, y, each) {
    const F = this.floor, i = k % F.nx, j = (k / F.nx) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= F.nx || q >= F.ns) continue; const at = F.at[q * F.nx + p]; if (at) for (const h of at) if (Math.abs(h - y) < 0.45) each(q * F.nx + p, h); }
  }
  /** The floor at a spot, nearest to a height. */
  floorAt(x, s, y, tol = 0.5) { return this.floor.near(x, s, y, tol); }
  outdoors(x, s, y) { return this.tag.get(this._id(this.floor.key(x, s), y)) === 1; }

  _seats() {
    const T = this.tops, F = this.floor, found = [], free = (x, s, y, h0, h1) => { for (let h = h0; h <= h1; h += SOLID) if (this.solid(x, y + h, s)) return false; return true; };
    for (let j = 0; j < T.ns; j += 3) for (let i = 0; i < T.nx; i += 3) {
      const at = T.at[j * T.nx + i]; if (!at) continue; const x = T.x0 + (i + 0.5) * TOP, s = T.s0 + (j + 0.5) * TOP;
      for (const y of at) {
        if (!free(x, s, y, 0.15, UPRIGHT)) continue; const deck = F.near(x, s, y, 0.12) !== null;       // a cushion, or the edge of a deck that is walked on
        for (let a = 0; a < 8; a++) {
          const f = (a * Math.PI) / 4, dx = Math.sin(f), ds = Math.cos(f), on = (d, w) => T.near(x + dx * d + ds * w, s + ds * d - dx * w, y, 0.05) !== null;
          if (!on(0, 0.17) || !on(0, -0.17) || !on(0.14, 0.12) || !on(0.14, -0.12)) continue;
          let edge = 0.14; while (edge < 0.75 && on(edge + TOP, 0)) edge += TOP; if (edge > 0.7 || edge < 0.2) continue;            // where the cushion ends in front
          const down = F.near(x + dx * (edge + 0.2), s + ds * (edge + 0.2), y - 0.44, 0.18); if (down === null || !this.outdoors(x + dx * (edge + 0.2), s + ds * (edge + 0.2), down)) continue;
          // knees and shins, chest and head
          if (![-0.1, 0.1].every((w) => free(x + dx * (edge + 0.12) + ds * w, s + ds * (edge + 0.12) - dx * w, y, 0.1, 0.3) && free(x + dx * 0.12 + ds * w * 1.8, s + ds * 0.12 - dx * w * 1.8, y, 0.25, 0.8))) continue;
          if (!free(x + dx * (edge + 0.2), s + ds * (edge + 0.2), down, 0.2, y - down)) continue; let gap = 0; while (gap < 0.6 && !this.solid(x - dx * gap, y + 0.3, s - ds * gap) && !this.solid(x - dx * gap, y + 0.2, s - ds * gap)) gap += TOP;                       // how far behind is the back?
          let go = Math.min(edge - 0.36, gap - 0.2); if (edge - go > 0.47) go = edge - 0.42;      // too deep to lean back in: forward, for the knees to clear the edge
          const back = gap - 0.2 - go < 0.08; if (go < -0.45 || edge - go < 0.28) continue;
          if (!back && T.near(x + dx * (go - 0.05), s + ds * (go - 0.05), y, 0.06) === null) continue;
          found.push({ x: x + dx * go, y, s: s + ds * go, face: f, back, floor: down, edge: edge - go, worth: (back ? 1 : 0) + (a % 2 ? 0 : 0.25) - Math.abs(y - down - 0.43) - (deck ? 0.6 : 0) });
        }
      }
    }
    const out = []; for (const q of found.sort((a, b) => b.worth - a.worth)) if (out.every((p) => Math.hypot(p.x - q.x, p.s - q.s) > 0.3 || Math.abs(p.y - q.y) > 0.5)) out.push(q);
    return out;
  }

  /** Room for somebody in a part of the deck round a place { t, s, y }: a seat if there is one, or else to sit on the deck itself. ok(q): is that spot still free? */
  within(p, ok) {
    const y = p.y ?? 1; let best = null, least = 1e9; for (const q of this.seats) { const d = Math.hypot(q.x - p.t, q.s - p.s); if (d < 3 && Math.abs(q.floor - y) < 0.4 && ok(q, 0.62)) { const cost = d * 0.5 - q.worth; if (cost < least) { least = cost; best = { ...q, kind: 'seat' }; } } } if (best) return best;
    const F = this.floor, flat = (x, s, h) => { const f = F.near(x, s, h, 0.07); return f !== null && this.outdoors(x, s, f); };
    for (let r = 0; r < 3.6; r += 0.45) for (let i = 0, n = r ? Math.ceil(r * 9) : 1; i < n; i++) {
      const a = (i / n) * 2 * Math.PI, x = p.t + r * Math.sin(a), s = p.s + r * Math.cos(a), h = F.near(x, s, y, 0.35); if (h === null || !ok({ x, s, y: h }, 0.85)) continue;
      for (const face of [0, 0.6, -0.6, 1.57, -1.57, 2.4, -2.4, 3.14]) {
        const dx = Math.sin(face), ds = Math.cos(face); if (![[-0.2, 0], [0, 0.25], [0, -0.25], [0.35, 0.15], [0.35, -0.15], [0.7, 0]].every(([u, w]) => { const px = x + dx * u + ds * w, ps = s + ds * u - dx * w; return flat(px, ps, h) && ![0.25, 0.5, 0.75].some((k) => this.solid(px, h + k, ps)); })) continue;
        return { kind: 'deck', x, s, y: h, floor: h, face };
      }
    }
    return null;
  }

  /** A spot on the edge of the deck to sit on, legs over the side: side 1 starboard, -1 port. */
  rail(side, s) {
    const F = this.floor; for (let x = this.half; x > 0.3; x -= 0.05) { const a = F.at[F.key(x * side, s)]; if (!a) continue; const y = a.filter((h) => this.outdoors(x * side, s, h)).sort((p, q) => q - p)[0]; if (y !== undefined) return { x: (x - 0.1) * side, y, s, face: side * Math.PI / 2, rail: true, floor: y }; } return null;
  }

  /** A way on foot from one spot to another: [[x, y, s], ...], or null. */
  path(a, b) {
    const F = this.floor, near = (p) => { for (const r of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.65]) for (let i = 0; i < (r ? 12 : 1); i++) { const x = p.x + r * Math.cos(i * 0.5236), s = p.s + r * Math.sin(i * 0.5236), y = F.near(x, s, p.floor ?? p.y, 0.3); if (y !== null) return [F.key(x, s), y]; } return null; };
    const from = near(b), to = near(a); if (!from || !to) return null; const seen = new Map([[this._id(...from), null]]), todo = [from], end = this._id(...to); let hit = null;
    for (let n = 0; n < todo.length && n < 40000 && !hit; n++) { const q = todo[n]; if (this._id(...q) === end) { hit = q; break; } this._next(q[0], q[1], (k, h) => { const id = this._id(k, h); if (!seen.has(id)) { seen.set(id, q); todo.push([k, h]); } }); }
    if (!hit) return null; const out = []; for (let q = hit; q; q = seen.get(this._id(...q))) out.push([F.x0 + ((q[0] % F.nx) + 0.5) * F.size, q[1], F.s0 + (((q[0] / F.nx) | 0) + 0.5) * F.size]);
    for (let k = 0; k < 5; k++) for (let i = 1; i < out.length - 1; i++) for (const c of [0, 2]) out[i][c] = (out[i - 1][c] + out[i][c] * 2 + out[i + 1][c]) / 4;      // round the corners off
    return out;
  }
}
