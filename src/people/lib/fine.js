// The finest level, for a headset, where a face is life-size and half a metre away. Every triangle becomes four, and the new points
// are lifted onto the curve that the normals of their two neighbours describe, so cheeks, lips and fingers are round at the edge too.
// The points the mesh had keep their numbers and places; the new ones come after them.
import { BufferAttribute, BufferGeometry } from 'three';

export class Fine {
  /** still: points to leave where they are. hair: the normals of hair are bent for the light, so its shape is worked out afresh. */
  constructor(src, index, { still, hair } = {}) {
    this.hair = hair;
    this.still = still;
    const n = this.n = src.getAttribute('position').count, I = index.array, ids = new Map(), A = [], B = [], out = new Uint32Array(I.length * 5);
    const mid = (a, b) => { const k = a < b ? a * n + b : b * n + a; let i = ids.get(k); if (i === undefined) { i = n + A.length; ids.set(k, i); A.push(a); B.push(b); } return i; };
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); out.set([a, x, z, x, b, y, z, y, c, x, y, z], i * 4); }
    // after them the triangles as they were, which are enough for a shadow
    out.set(I, I.length * 4); this.count = I.length * 4;
    this.index = index; this.A = Uint32Array.from(A); this.B = Uint32Array.from(B); const g = this.geo = new BufferGeometry(), m = A.length;
    const grown = (at) => { const k = at.itemSize, o = new Float32Array((n + m) * k), s = at.array; o.set(s); for (let i = 0; i < m; i++) for (let c = 0; c < k; c++) o[(n + i) * k + c] = (s[A[i] * k + c] + s[B[i] * k + c]) / 2; return new BufferAttribute(o, k); };
    for (const name of ['position', 'normal', 'uv', 'color', 'strand', 'rest']) if (src.getAttribute(name)) g.setAttribute(name, grown(src.getAttribute(name)));
    // a new point hangs on the bones of both its neighbours, the four that pull hardest
    const J = src.getAttribute('skinIndex').array, W = src.getAttribute('skinWeight').array, j = new Uint16Array((n + m) * 4), w = new Float32Array((n + m) * 4); j.set(J); w.set(W);
    for (let i = 0; i < m; i++) {
      const pull = new Map(); for (const v of [A[i], B[i]]) for (let c = 0; c < 4; c++) if (W[v * 4 + c]) pull.set(J[v * 4 + c], (pull.get(J[v * 4 + c]) || 0) + W[v * 4 + c]);
      const top = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, q) => s + q[1], 0) || 1; top.forEach(([bone, k], c) => { j[(n + i) * 4 + c] = bone; w[(n + i) * 4 + c] = k / sum; });
    }
    g.setAttribute('skinIndex', new BufferAttribute(j, 4)); g.setAttribute('skinWeight', new BufferAttribute(w, 4));
    if (src.morphAttributes.position) { g.morphAttributes.position = src.morphAttributes.position.map(grown); g.morphTargetsRelative = true; }
    g.setIndex(new BufferAttribute(out, 1)); g.setDrawRange(0, this.count);
    // which points are in one place (a seam in the picture splits them), and which lie on an open edge
    const at = new Map(), P = src.getAttribute('position').array, weld = this.weld = new Uint32Array(n), open = this.open = new Uint8Array(n), sides = new Map();
    for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`; if (!at.has(k)) at.set(k, i); weld[i] = at.get(k); }
    for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = weld[I[i + e]], b = weld[I[i + (e + 1) % 3]], k = a < b ? a * n + b : b * n + a; sides.set(k, (sides.get(k) || 0) + 1); }
    for (const [k, c] of sides) if (c !== 2) open[Math.floor(k / n)] = open[k % n] = 1; this.sides = Float64Array.from(sides.keys());
    this.#edges(sides);
    this.follow(src);
  }
  #edges(sides) {
    const { n, weld, A, B } = this, next = new Map(), rows = []; for (const [k, c] of sides) if (c === 1) for (const [a, b] of [[Math.floor(k / n), k % n], [k % n, Math.floor(k / n)]]) next.set(a, [...(next.get(a) || []), b]);
    for (let i = 0; i < A.length; i++) {
      const a = weld[A[i]], b = weld[B[i]]; if (sides.get(a < b ? a * n + b : b * n + a) !== 1) continue; const p = next.get(a), q = next.get(b);
      rows.push(n + i, a, b, p.length === 2 ? p[0] === b ? p[1] : p[0] : a, q.length === 2 ? q[0] === a ? q[1] : q[0] : b);
    } this.rows = Uint32Array.from(rows);
  }
  /** Which way the surface itself faces at each point. */
  #facing(P) {
    const I = this.index.array, w = this.weld, N = new Float32Array(this.n * 3);
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [I[i], I[i + 1], I[i + 2]]) for (let k = 0; k < 3; k++) N[w[q] * 3 + k] += f[k]; }
    for (let i = 0; i < this.n; i++) if (w[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; } for (let i = 0; i < this.n; i++) if (w[i] !== i) for (let k = 0; k < 3; k++) N[i * 3 + k] = N[w[i] * 3 + k];
    return N;
  }
  /** The corners seen along a cheek or a finger are points that stand out from their neighbours: ease them in, by less than a millimetre. Points in `still` stay. */
  even(P, N) {
    const { n, weld, open, sides, still } = this, sum = new Float32Array(n * 3), count = new Uint16Array(n), Q = P.slice();
    for (const k of sides) { const a = Math.floor(k / n), b = k % n; for (let c = 0; c < 3; c++) { sum[a * 3 + c] += P[b * 3 + c]; sum[b * 3 + c] += P[a * 3 + c]; } count[a]++; count[b]++; }
    for (let i = 0; i < n; i++) {
      const w = weld[i]; if (!count[w] || open[w] || still?.[w]) continue; let d = 0; for (let c = 0; c < 3; c++) d += (sum[w * 3 + c] / count[w] - P[w * 3 + c]) * N[w * 3 + c];
      d = Math.max(-0.0009, Math.min(0.0009, d * 0.4)); for (let c = 0; c < 3; c++) Q[i * 3 + c] += N[w * 3 + c] * d;
    }
    return Q;
  }
  /** Take the shape again after the person has been reshaped. */
  follow(src) {
    const { n, A, B, geo } = this; let P = src.getAttribute('position').array; const N = src.getAttribute('normal').array, p = geo.getAttribute('position'), q = geo.getAttribute('normal'), x = p.array, y = q.array; y.set(N); const S = this.hair ? this.#facing(P) : N; if (!this.hair) P = this.even(P, N); x.set(P);
    for (let i = 0; i < A.length; i++) {
      const a = A[i] * 3, b = B[i] * 3, o = (n + i) * 3, d0 = P[b] - P[a], d1 = P[b + 1] - P[a + 1], d2 = P[b + 2] - P[a + 2];
      const same = S[a] * S[b] + S[a + 1] * S[b + 1] + S[a + 2] * S[b + 2], long = Math.hypot(d0, d1, d2) * 0.12, k = same < 0.2 ? 0 : 0.125;
      const da = (d0 * S[a] + d1 * S[a + 1] + d2 * S[a + 2]) * k, db = (d0 * S[b] + d1 * S[b + 1] + d2 * S[b + 2]) * k; let l = 0;
      for (let c = 0; c < 3; c++) { y[o + c] = N[a + c] + N[b + c]; l += y[o + c] ** 2; x[o + c] = S[b + c] * db - S[a + c] * da; }
      const far = Math.hypot(x[o], x[o + 1], x[o + 2]), s = far > long ? long / far : 1; l = Math.sqrt(l) || 1;
      for (let c = 0; c < 3; c++) { x[o + c] = (P[a + c] + P[b + c]) / 2 + x[o + c] * s; y[o + c] /= l; }
    }
    // along a hem, a collar or the side of a lock of hair, the curve through four points in a row
    for (let i = 0; i < this.rows.length; i += 5) { const [o, a, b, u, v] = this.rows.subarray(i, i + 5); for (let c = 0; c < 3; c++) x[o * 3 + c] = (9 * (P[a * 3 + c] + P[b * 3 + c]) - P[u * 3 + c] - P[v * 3 + c]) / 16; }
    const s0 = src.getAttribute('strand')?.array, s1 = geo.getAttribute('strand'); if (s1) { s1.array.set(s0); for (let i = 0; i < A.length; i++) for (let c = 0; c < 3; c++) s1.array[(n + i) * 3 + c] = (s0[A[i] * 3 + c] + s0[B[i] * 3 + c]) / 2; s1.needsUpdate = true; }
    p.needsUpdate = q.needsUpdate = true; geo.computeBoundingSphere();
  }
  /** Have a mesh draw this, and throw the shadow of the plain mesh; or, with null, go back to what it had. */
  static show(mesh, fine, plain) {
    mesh.geometry = fine ? fine.geo : plain; if (!fine) { delete mesh.onBeforeShadow; delete mesh.onAfterShadow; return; }
    const { geo, count } = fine; mesh.onBeforeShadow = () => geo.setDrawRange(count, count / 4); mesh.onAfterShadow = () => geo.setDrawRange(0, count);
  }
  dispose() { this.geo.dispose(); }
}

/** Metres of cloth to one turn of its picture, so that threads are the right size on every garment. */
export function clothScale(geo, index) {
  const P = geo.getAttribute('position').array, U = geo.getAttribute('uv').array, I = index.array, r = [];
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i], I[i + 1], I[i + 2]], u = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]);
    const s = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]), t = Math.abs((U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1])); if (t > 1e-9) r.push(Math.sqrt(s / t));
  }
  return r.sort((a, b) => a - b)[r.length >> 1] || 1;
}
