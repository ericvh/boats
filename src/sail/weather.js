// Wind and waves. Pure functions of position and time, so the physics and the sea
// shader see exactly the same water. World axes: x east, y up, z south. Metres, seconds.

export const G = 9.81, KN = 0.514444;
const DEG = Math.PI / 180;

function rng(seed) { // mulberry32: the same sea every time
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable value noise; the sea shader gets this same table as a texture to draw the gusts. */
export const NOISE_N = 128;
export const NOISE = (() => {
  const r = rng(77), n = NOISE_N, out = new Float32Array(n * n);
  let total = 0;
  for (const [cells, amp] of [[8, 1], [16, 0.6], [32, 0.35]]) {
    const g = Array.from({ length: cells * cells }, () => r() * 2 - 1);
    const at = (i, j) => g[((i + cells) % cells) * cells + ((j + cells) % cells)];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = (i / n) * cells, v = (j / n) * cells, a = Math.floor(u), b = Math.floor(v);
      const f = u - a, h = v - b, fu = f * f * (3 - 2 * f), fv = h * h * (3 - 2 * h);
      out[i * n + j] += amp * ((at(a, b) * (1 - fu) + at(a + 1, b) * fu) * (1 - fv) + (at(a, b + 1) * (1 - fu) + at(a + 1, b + 1) * fu) * fv);
    }
  }
  for (const v of out) total += v * v;
  const k = 1 / Math.sqrt(total / out.length);                 // unit variance
  for (let i = 0; i < out.length; i++) out[i] *= k;
  return out;
})();

function noiseAt(u, v) { // u, v in tiles
  const n = NOISE_N, x = (u - Math.floor(u)) * n, y = (v - Math.floor(v)) * n;
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, i1 = (i + 1) % n, j1 = (j + 1) % n;
  const a = i % n, b = j % n;
  return (NOISE[a * n + b] * (1 - f) + NOISE[i1 * n + b] * f) * (1 - g) + (NOISE[a * n + j1] * (1 - f) + NOISE[i1 * n + j1] * f) * g;
}

export const GUST_TILE = 900;     // metres covered by one noise tile
export const FETCH = { sheltered: 4e3, bay: 25e3, open: 250e3 };

export class Weather {
  /** tws in m/s at 10 m; from = direction the wind blows from, degrees clockwise from north. */
  constructor({ tws = 12 * KN, from = 0, gust = 0.5, sea = 'bay', seed = 5, flat = false } = {}) {
    this.tws = tws; this.from = from; this.gust = gust; this.sea = sea; this.flat = flat;
    this.t = 0; this.drift = [0, 0]; this.shift = 0;
    const r = rng(seed);
    this.waves = [];
    const N = 14;
    for (let i = 0; i < N; i++) {                                // wavelengths 2.6 to 115 m, evenly spread in ratio
      const len = 115 * Math.pow(2.6 / 115, (i + 0.35 * (r() - 0.5)) / (N - 1)), k = (2 * Math.PI) / len;
      this.waves.push({ k, w: Math.sqrt(G * k), off: (r() + r() + r() - 1.5) * 55 * DEG, phase: r() * 2 * Math.PI, a: 0, kx: 0, kz: 0 });
    }
    this.waveFrom = from;
    this._waves(1);
  }

  /** JONSWAP spectrum for the present wind and fetch, sampled at the fixed set of wavelengths. */
  _waves(blend) {
    const U = Math.max(1.5, this.tws), X = (G * FETCH[this.sea]) / (U * U);
    const wp = Math.max(0.86 * (G / U), 22 * (G / U) * Math.pow(X, -1 / 3));
    const alpha = Math.max(0.0081, 0.076 * Math.pow(X, -0.22));
    const ws = this.waves.map((c) => c.w);
    this.waves.forEach((c, i) => {
      const hi = i + 1 < ws.length ? (ws[i] + ws[i + 1]) / 2 : ws[i] * 1.08, lo = i ? (ws[i] + ws[i - 1]) / 2 : ws[i] * 0.93;
      const sg = c.w <= wp ? 0.07 : 0.09, q = Math.exp(-((c.w - wp) ** 2) / (2 * sg * sg * wp * wp));
      const S = (alpha * G * G) / c.w ** 5 * Math.exp(-1.25 * (wp / c.w) ** 4) * Math.pow(2.2, q);
      const want = this.flat ? 0 : Math.min(Math.sqrt(2 * S * (hi - lo)), 0.055 * ((2 * Math.PI) / c.k));
      c.a += (want - c.a) * blend;
      const th = (this.waveFrom + 180) * DEG + c.off;              // direction the wave travels
      c.kx = c.k * Math.sin(th); c.kz = -c.k * Math.cos(th);
    });
    this.hs = 4 * Math.sqrt(this.waves.reduce((s, c) => s + (c.a * c.a) / 2, 0));
  }

  step(dt) {
    this.t += dt;
    // slow swings of the wind direction, and the gust field blowing downwind
    this.shift = this.gust * (6 * Math.sin(this.t / 71) + 4 * Math.sin(this.t / 29 + 1.3));
    const d = (this.from + 180) * DEG;
    this.drift[0] += Math.sin(d) * this.tws * 0.9 * dt; this.drift[1] += -Math.cos(d) * this.tws * 0.9 * dt;
    this._waves(Math.min(1, dt / 25));
  }

  /** Fractional gust at a place: +0.25 means a quarter more wind. */
  gustAt(x, z) {
    const u = (x - this.drift[0]) / GUST_TILE, v = (z - this.drift[1]) / GUST_TILE;
    return this.gust * 0.2 * (noiseAt(u, v) * 0.8 + noiseAt(u * 3.1 + 0.37, v * 3.1 + 0.71) * 0.45);
  }

  /** True wind velocity (direction it blows towards) at a place and height, with the sea-surface boundary layer. */
  wind(x, z, h, out) {
    const prof = Math.log(Math.max(h, 0.3) / 2e-4) / Math.log(10 / 2e-4);
    const g = this.gustAt(x, z), v = this.tws * (1 + g) * prof, d = (this.from + this.shift + 10 * g + 180) * DEG;
    out[0] = v * Math.sin(d); out[1] = 0; out[2] = -v * Math.cos(d);
    return out;
  }

  /** Surface height, its rate of change, and the orbital velocity of the water near the surface. */
  water(x, z, out) {
    let h = 0, hd = 0, u = 0, w = 0;
    for (const c of this.waves) {
      const p = c.kx * x + c.kz * z - c.w * this.t + c.phase, s = Math.sin(p) * c.a, co = Math.cos(p) * c.a;
      h += co; hd += c.w * s; u += (c.w * c.kx / c.k) * co; w += (c.w * c.kz / c.k) * co;
    }
    out.h = h; out.hd = hd; out.u = u; out.w = w;
    return out;
  }
}
