// Filling shapes into a square of cells without a canvas, as a canvas would: the Vision Pro app paints the water of a real
// place with it (native/visionos/sim/place.js), where JavaScriptCore has no canvas. The web page uses its canvases (place.js).
// Each cell keeps how much of it is covered, 0..1, and how light what covers it is; an edge that crosses a cell covers part of it.

const SUB = 4;                                            // lines sampled down each cell; across, the cover is exact

export class Raster {
  constructor(n) { this.n = n; this.a = new Float32Array(n * n); this.r = new Float32Array(n * n); this.any = false; }

  /**
   * Fill rings ([x, y, x, y...], each 0..1 across tile t: { u, v, s }, its left, top and size as fractions of the square) with a
   * shade (1 white, 0 black) over what is there, cut off at the tile's edge. A point is inside if the rings wind round it (the
   * canvas's own "nonzero" rule), so a hole is a ring that runs the other way.
   */
  fill(t, rings, shade = 1) {
    const n = this.n, x0 = t.u * n, y0 = t.v * n, s = t.s * n, left = Math.max(0, Math.floor(x0)), top = Math.max(0, Math.floor(y0)), right = Math.min(n, Math.ceil(x0 + s)), bottom = Math.min(n, Math.ceil(y0 + s)), W = right - left;
    if (W <= 0 || bottom <= top) return; this.any = true;
    const E = [];                                         // each edge, going down: where it starts and ends, its x there, how x grows with y, and which way it ran
    for (const r of rings) for (let m = r.length >> 1, i = 0; i < m; i++) {
      const j = (i + 1) % m; let ax = x0 + r[2 * i] * s, ay = y0 + r[2 * i + 1] * s, bx = x0 + r[2 * j] * s, by = y0 + r[2 * j + 1] * s; if (ay === by) continue;
      const dir = ay < by ? 1 : -1; if (dir < 0) { [ax, bx] = [bx, ax]; [ay, by] = [by, ay]; } if (by <= top || ay >= bottom) continue; E.push([ay, by, ax, (bx - ax) / (by - ay), dir]);
    }
    if (!E.length) return; E.sort((p, q) => p[0] - q[0]);
    const cov = new Float32Array(W), X = [], D = [], live = [], { a, r } = this; let next = 0;
    const span = (from, to) => {
      from = Math.max(from, left) - left; to = Math.min(to, right) - left; if (to <= from) return; const i = Math.floor(from), j = Math.min(W - 1, Math.floor(to));
      if (i === j) { cov[i] += (to - from) / SUB; return; } cov[i] += (i + 1 - from) / SUB; for (let k = i + 1; k < j; k++) cov[k] += 1 / SUB; cov[j] += (to - j) / SUB;
    };
    for (let py = top; py < bottom; py++) {
      let some = false;
      for (let sub = 0; sub < SUB; sub++) {
        const y = py + (sub + 0.5) / SUB; while (next < E.length && E[next][0] <= y) live.push(E[next++]);
        let m = 0; for (const e of live) if (e[1] > y) live[m++] = e; live.length = m; if (!m) continue;
        for (let k = 0; k < m; k++) { const e = live[k], x = e[2] + (y - e[0]) * e[3]; let q = k; while (q > 0 && X[q - 1] > x) { X[q] = X[q - 1]; D[q] = D[q - 1]; q--; } X[q] = x; D[q] = e[4]; }      // sorted by x as they go in
        let wind = 0, from = 0; for (let k = 0; k < m; k++) { if (!wind) from = X[k]; wind += D[k]; if (!wind) { span(from, X[k]); some = true; } }
      }
      if (!some) continue;
      for (let i = 0, o = py * n + left; i < W; i++, o++) { const c = Math.min(1, cov[i]); if (c > 0) { const under = a[o] * (1 - c), all = c + under; r[o] = (shade * c + r[o] * under) / all; a[o] = all; } cov[i] = 0; }
    }
  }

  /** As a canvas gives its pixels: four bytes a cell, the first three its shade and the fourth its cover. */
  bytes() { const { n, a, r } = this, out = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { const v = r[i] * 255; out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v; out[i * 4 + 3] = a[i] * 255; } return out; }
}
