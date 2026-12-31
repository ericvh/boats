// Wind and waves. Pure functions of position and time, so the physics and the sea
// shader see exactly the same water. World axes: x east, y up, z south. Metres, seconds.

import { surf, onshore, FEEL, AHEAD } from './surf.js';

export const G = 9.81, KN = 0.514444;
const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function rng(seed) { // mulberry32: the same sea every time
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable value noise: where coral grows (coral.js), and its grain in the sea's shader. The gusts were once read from it. */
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

export const WAVES = 22;          // the wind's own sea (14 waves) and two older seas crossing it (4 each)
const OWN = 14, OLD = [[1.35, 0.42, 9], [1.1, 0.6, -14], [0.9, 0.58, 17], [0.7, 0.36, -22]];      // each wave of an older sea: length against the main one, share, degrees off
const LEFT = { sheltered: 0.12, bay: 0.4, open: 1.2 };      // an older sea outlives the wind that made it: least height, metres
export const MIXES = {            // older seas: height against the wind's sea, length against height, degrees round from the wind
  regular: { spread: 1, old: [] },
  crossing: { spread: 1, old: [[0.8, 40, 75]] },
  confused: { spread: 1.7, old: [[0.75, 28, 70], [0.65, 24, -115]] },      // about as steep as a young wind sea. Shorter (20 and 17 times their height) no sea left over from another wind is, and it slewed a keelboat round faster than her rudder could answer
};
export const FETCH = { sheltered: 4e3, bay: 25e3, open: 250e3 };
/** Waves the visitor has chosen: the heights (metres) and the times from crest to crest (seconds) on offer, and what any choice is held to. */
export const HEIGHTS = [0.3, 0.6, 1, 1.5, 2.5, 4, 6], PERIODS = [2, 3, 4, 6, 8, 11, 15], HIGHEST = 9, PERIOD = [1.5, 18];
const STEEP = 1 / 20, YOUNG = 4.3, LONGEST = 75;      // no sea stands steeper for long (height to length, about what the steepest storm seas measure: beyond it the crests break and the height is lost); seconds a wind sea takes to pass, by the root of its height; the fixed wavelengths are stretched once the main waves are longer than this
/** How long waves are that pass every `period` seconds, in deep water. */
export const lengthOf = (period) => (G * period * period) / (2 * Math.PI);

/** Where a crest breaks. Each wave bends the surface by its height times its wavenumber squared; summed, that is how hard the water at a
 *  crest is falling away from under itself, as a share of gravity. Real crests spill at about 0.3 to 0.4 of it; wind pushes them over sooner. kn: the wind. */
export const breaksAt = (kn) => Math.min(0.33, Math.max(0.26, 0.33 - 0.002 * (kn - 8)));
/** The share of the sea that is breaking at any moment, taking the surface for a Gaussian one (which a sum of many waves nearly is). */
export function breaking(waves, kn) {
  let v = 0; for (const c of waves) v += (c.a * c.k) ** 2 / 2; if (v < 1e-8) return 0;
  const x = breaksAt(kn) / Math.sqrt(2 * v), t = 1 / (1 + 0.3275911 * x); return 0.5 * t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);      // half of erfc
}

/**
 * Gusts. A gust is a parcel of faster air from higher up that comes down onto the water, lands, and spreads: a puff. Each has a place
 * in the air (which blows downwind: Weather.drift), a moment it lands, and a life over which it fans out and fades. Where it is, the wind is
 * stronger and blows outward from its middle as well: added to the wind that carries it, that makes a fan, strongest along its
 * downwind edge, weak at its back, and turned outward to either side, so a boat on its left edge is headed or lifted otherwise than one on
 * its right. All of it is a pure function of place and time, so the sea can draw exactly the puffs the sails will feel, and
 * boats sailing together (world.js sends t and drift) get the same ones.
 *
 * cell: the air is ruled in squares this many metres across, each with `each` puffs at a time (or fewer). widest: no puff spreads further
 * than this from its middle (less than a square, so only a square and those round it can reach any place). out: how fast the air runs outward, against
 * what the puff adds along the wind. lull: what the wind between puffs is short of the mean, for gusts of 1, so that the mean stays the mean.
 * sink, deep: how fast the air comes down at a height is the rate the surface air spreads times that height, up to `deep` metres, times `sink`.
 */
export const PUFF = { cell: 300, widest: 260, each: 2, out: 2.8, strength: 0.32, lull: 0.056, sink: 0.6, deep: 15, lands: 6, lasts: [70, 130], share: 0.85 };
const fmix = (h) => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return h ^ (h >>> 16); };      // murmur3's last step: integers only, so every engine gets the same puffs
const mix32 = (a, b, c) => fmix(fmix(fmix(a | 0) + Math.imul(b, 0x9e3779b1)) + Math.imul(c, 0x27d4eb2d)) >>> 0;
const part = (h, n) => (mix32(h, n, 0x5bd1e995) >>> 8) / 16777216;      // the nth number from 0 to 1 that goes with h

/** The mth puff of one square of the air at time t, into o: x, z (its middle, in the air), a (how far it has spread), e (its strength now), p (which way its fingers point: an angle). False if the square has none just now. */
function puffOf(i, j, m, t, gust, o) {
  const c = mix32(i, j, 1 + m), life = PUFF.lasts[0] + (PUFF.lasts[1] - PUFF.lasts[0]) * part(c, 0), T = t + life * part(c, 1), n = Math.floor(T / life), age = T - n * life;
  const h = mix32(c, n, 2); if (part(h, 0) > PUFF.share) return false;
  const f = age / life, r = Math.min(1, age / PUFF.lands), rise = r * r * (3 - 2 * r), wide = PUFF.widest * (0.55 + 0.45 * part(h, 3));
  o.x = (i + part(h, 1)) * PUFF.cell; o.z = (j + part(h, 2)) * PUFF.cell;
  o.a = wide * (0.3 + 0.7 * Math.sqrt(f));                        // it spreads fast at first
  o.e = gust * PUFF.strength * (0.55 + 0.45 * part(h, 4)) * rise * (1 - f); o.p = 2 * Math.PI * part(h, 5);
  return o.e > 1e-4;
}

/** A puff does not spread evenly: it runs out in fingers, like a cat's paw. How much more or less of it there is (dx, dz) from its middle, s2 the square of how far out that is of its whole spread; p from puffOf. Nothing at its middle, most at its rim. */
export const fingers = (dx, dz, s2, p) => { const th = Math.atan2(dx, dz); return 1 + Math.sqrt(s2) * (0.45 * Math.sin(5 * th + p) + 0.3 * Math.sin(9 * th + 1.7 * p)); };

/** The air at a place in the world, into o: g, what the puffs add to the wind's speed along its way (a share of the mean; less the lull); x, z: the wind they add blowing outward, east and south (shares of the mean); div: how fast that outward wind is spreading, per metre. */
function air(wx, x, z, o) {
  const qx = x - wx.drift[0], qz = z - wx.drift[1], i0 = Math.floor(qx / PUFF.cell), j0 = Math.floor(qz / PUFF.cell);
  let N = wx._near; if (!N || N.t !== wx.t || N.i !== i0 || N.j !== j0 || N.gust !== wx.gust) {      // the puffs near here just now: a boat asks at every panel of her sails
    if (!N) { N = { t: 0, i: 0, j: 0, gust: 0, n: 0, list: new Float64Array(45 * PUFF.each) }; if (wx instanceof Weather) wx._near = N; }
    N.t = wx.t; N.i = i0; N.j = j0; N.gust = wx.gust; N.n = 0;
    for (let i = i0 - 1; i < i0 + 2; i++) for (let j = j0 - 1; j < j0 + 2; j++) for (let m = 0; m < PUFF.each; m++) {
      if (puffOf(i, j, m, wx.t, wx.gust, _puff)) { const k = 5 * N.n++; N.list[k] = _puff.x; N.list[k + 1] = _puff.z; N.list[k + 2] = _puff.a; N.list[k + 3] = _puff.e; N.list[k + 4] = _puff.p; }
    }
  }
  let g = -wx.gust * PUFF.lull, ox = 0, oz = 0, div = 0; const L = N.list;
  for (let k = 0; k < 5 * N.n; k += 5) {
    const dx = qx - L[k], dz = qz - L[k + 1], a = L[k + 2], s2 = (dx * dx + dz * dz) / (a * a); if (s2 >= 1) continue;
    const e = L[k + 3], f = (1 - s2) * (1 - s2) * e * fingers(dx, dz, s2, L[k + 4]), out = (f * PUFF.out) / a;
    g += f; ox += dx * out; oz += dz * out; div += ((e * PUFF.out) / a) * 2 * (1 - s2) * (1 - 3 * s2);      // the fingers left out of this one
  }
  o.g = g; o.x = ox; o.z = oz; o.div = div;
  return o;
}
const _puff = { x: 0, z: 0, a: 1, e: 0, p: 0 }, _air = { g: 0, x: 0, z: 0, div: 0 };

export class Weather {
  /** tws in m/s at 10 m; from = direction the wind blows from, degrees clockwise from north. */
  constructor({ tws = 12 * KN, from = 0, gust = 0.5, sea = 'bay', mix = 'regular', seed = 5, flat = false } = {}) {
    this.tws = tws; this.from = from; this.gust = gust; this.sea = sea; this.mix = mix; this.flat = flat;
    this.t = 0; this.drift = [0, 0]; this.shift = 0; this._s = { gain: 1, white: 0 };
    this.chosen = { hs: null, period: null };                    // the visitor's own waves: how high (m) and how long from crest to crest (s). Null: as the wind raises them. setWaves
    this.stretch = 1;                                            // the wind's own waves are all this many times their usual length: more than 1 only for a chosen sea longer than they reach
    const r = rng(seed);
    this.waves = [];
    const N = OWN;
    for (let i = 0; i < N; i++) {                                // wavelengths 2.6 to 115 m, evenly spread in ratio
      const len = 115 * Math.pow(2.6 / 115, (i + 0.35 * (r() - 0.5)) / (N - 1)), k = (2 * Math.PI) / len;
      this.waves.push({ k, k0: k, w: Math.sqrt(G * k), off: (r() + r() + r() - 1.5) * 55 * DEG, phase: r() * 2 * Math.PI, a: 0, kx: 0, kz: 0 });
    }
    for (let i = OWN; i < WAVES; i++) { const [len, , off] = OLD[(i - OWN) % 4]; this.waves.push({ k: 1, w: 1, len, off: off * DEG, phase: r() * 2 * Math.PI, a: 0, kx: 0, kz: 0 }); }
    this.waveFrom = this.oldFrom = from;                         // oldFrom: the wind when the older seas were set going; they do not turn with it
    this.at = [0, 0];                                            // where the boat is: waves change length or direction without a jump there
    this.old = [{ hs: 0, len: 30, from: 0 }, { hs: 0, len: 30, from: 0 }];
    this.live = null;                                            // the sea as reported: { own, swell }, each { hs, period, from } or null
    this.lee = null;                                             // shelter from the land: { own, swell, other }, each { open, length }
    this.shore = null;                                           // depth of the water at a place, where waves come in to a beach: surf.js
    this.wash = null;                                            // while a boat is stepped, the waves other boats' wakes send under her: Wakes.rock (wake.js)
    this.odd = null;                                             // what else moves the water and the air: hazards.js
    this.flow = [0, 0]; this.carried = [0, 0];                   // the current, and how far it has carried the water (and its waves) so far
    this.seas = [];                                              // what is running now: { hs, len, from }, the wind's own sea first
    this._waves(1);
  }

  /** JONSWAP spectrum for the present wind and fetch, sampled at the fixed set of wavelengths. */
  _waves(blend) {
    const U = Math.max(1.5, this.tws), lee = this.lee?.own, live = this.flat || this.mix !== 'regular' ? null : this.live, X = (G * (lee && (live?.own || lee.open < 0.5) ? Math.min(lee.length, FETCH[this.sea]) : FETCH[this.sea])) / (U * U);
    const wp = live?.own && (lee?.open ?? 1) > 0.5 ? (2 * Math.PI) / live.own.period : Math.max(0.86 * (G / U), 22 * (G / U) * Math.pow(X, -1 / 3));
    const alpha = Math.max(0.0081, 0.076 * Math.pow(X, -0.22));
    const own = this.waves.slice(0, OWN), mix = MIXES[this.mix], C = this.flat ? null : this.chosen, pick = !!C && (C.hs != null || C.period != null);
    const heights = (wp, f) => {                                 // each wave's height for a sea whose main waves come every 2 pi / wp seconds, the waves f times their usual length
      const ws = own.map((c) => Math.sqrt((G * c.k0) / f));      // not c.w: the waves may be on their way back from another length
      return own.map((c, i) => {
        const w = ws[i], hi = i + 1 < ws.length ? (w + ws[i + 1]) / 2 : w * 1.08, lo = i ? (w + ws[i - 1]) / 2 : w * 0.93;
        const sg = w <= wp ? 0.07 : 0.09, q = Math.exp(-((w - wp) ** 2) / (2 * sg * sg * wp * wp));
        const S = (alpha * G * G) / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * Math.pow(2.2, q);
        return this.flat ? 0 : Math.min(Math.sqrt(2 * S * (hi - lo)), 0.055 * ((2 * Math.PI * f) / c.k0));
      });
    };
    const total = (list) => 4 * Math.sqrt(list.reduce((s, a) => s + (a * a) / 2, 0));
    let want, peak = wp;
    if (pick) {                                                  // the visitor's waves: this high in the open, this long from crest to crest, whatever the wind
      const raised = total(heights(wp, 1)), shared = Math.sqrt(1 + mix.old.reduce((s, m) => s + m[0] * m[0], 0));
      const T = clamp(C.period ?? YOUNG * Math.sqrt(Math.max(0.05, C.hs)), PERIOD[0], PERIOD[1]), len = lengthOf(T), open = lee?.open ?? 1;
      let hs = Math.min(C.hs ?? raised, STEEP * len, HIGHEST); hs = Math.sqrt(open * hs * hs + (1 - open) * Math.min(Math.min(0.21 * U * U / G, 0.0016 * Math.sqrt(X) * U * U / G), hs) ** 2) / shared;      // behind land, what the wind can raise there, as for a reported sea
      const f = Math.max(1, len / LONGEST); this.stretch = blend >= 1 ? f : this.stretch + (f - this.stretch) * Math.min(1, blend * 4);
      peak = (2 * Math.PI) / T; want = heights(peak, this.stretch);
      for (let n = 0; n < 3; n++) { const raw = total(want); if (raw > 1e-4) want = want.map((a, i) => Math.min((a * hs) / raw, (0.07 * 2 * Math.PI * this.stretch) / own[i].k0)); }      // twice more, to make up what the steepest waves could not take
    } else {
      if (this.stretch !== 1) { this.stretch += (1 - this.stretch) * Math.min(1, blend * 4); if (blend >= 1 || Math.abs(this.stretch - 1) < 0.004) this.stretch = 1; }
      want = heights(wp, this.stretch);
    }
    if (live?.own && !pick) {                                    // as high as reported in the open; behind land, what the wind can raise over the water there is
      const open = lee?.open ?? 1, shut = Math.min(0.21 * U * U / G, 0.0016 * Math.sqrt(X) * U * U / G), hs = Math.sqrt(open * live.own.hs ** 2 + (1 - open) * Math.min(shut, live.own.hs) ** 2), raw = 4 * Math.sqrt(want.reduce((s, a) => s + (a * a) / 2, 0));
      if (raw > 1e-4) want.forEach((a, i) => { want[i] = Math.min((a * hs) / raw, 0.07 * ((2 * Math.PI) / own[i].k)); });
    }
    own.forEach((c, i) => { c.a += (want[i] - c.a) * blend; this._aim(c, this.stretch === 1 ? c.k0 : c.k0 / this.stretch, (this.waveFrom + 180) * DEG + c.off * mix.spread); });
    const height = (list) => 4 * Math.sqrt(list.reduce((s, c) => s + (c.a * c.a) / 2, 0)), hs = height(own);
    this.seas = [{ hs, len: (2 * Math.PI * G) / (peak * peak), from: this.waveFrom }];
    this.old.forEach((o, j) => {
      const m = mix.old[j], four = this.waves.slice(OWN + j * 4, OWN + j * 4 + 4);
      if (m) { o.hs = this.flat ? 0 : Math.max(m[0] * hs, pick ? 0 : m[0] * LEFT[this.sea]); o.from = this.oldFrom + m[2]; o.len = Math.max(8, Math.min(160, m[1] * o.hs)); }
      else if (live?.swell && !j) { o.hs = live.swell.hs * Math.sqrt(this.lee?.swell.open ?? 1); o.from = live.swell.from; o.len = Math.max(8, Math.min(450, (G * live.swell.period ** 2) / (2 * Math.PI))); } else o.hs = 0;
      if (m && this.lee) o.hs *= 0.25 + 0.75 * Math.sqrt(this.lee.own.open);
      four.forEach((c, i) => {
        c.a += ((o.hs / 4) * Math.SQRT2 * OLD[i][1] - c.a) * blend;
        this._aim(c, (2 * Math.PI) / (o.len * c.len), (o.from + 180) * DEG + c.off);
      });
      const now = height(four); if (now > 0.01) this.seas.push({ hs: now, len: o.len, from: o.from });
    });
    this.hs = height(this.waves); this.picked = pick; const big = this.seas.reduce((a, b) => (b.hs > a.hs ? b : a)), to = (big.from + 180) * DEG; this.runTo = [Math.sin(to), -Math.cos(to)];      // the way the biggest are going
  }

  /** Give a wave its length and the direction it travels, leaving the water where the boat is as it was. */
  _aim(c, k, th) {
    const kx = k * Math.sin(th), kz = -k * Math.cos(th), w = Math.sqrt(G * k);
    if (c.kx || c.kz) c.phase = (c.phase + (c.kx - kx) * this.at[0] + (c.kz - kz) * this.at[1] - (c.w - w) * this.t) % (2 * Math.PI);
    c.k = k; c.kx = kx; c.kz = kz; c.w = w; c.felt = Math.exp(-0.4 * k);
  }

  /** The visitor's own waves: hs metres high (significant height) and `period` seconds from crest to crest. Either may be null: as the
   *  wind raises them (a height alone brings the period a young wind sea of that height has; a period alone keeps the wind's height).
   *  No sea stands steeper than about one in twenty, so short waves cannot be made high: `hs` and `period` afterwards say what is running. */
  setWaves(hs, period) { const ok = (v, lo, hi) => (Number.isFinite(v) && v > 0 ? clamp(v, lo, hi) : null); this.chosen = { hs: ok(hs, 0.05, HIGHEST), period: ok(period, PERIOD[0], PERIOD[1]) }; if (this.chosen.hs != null || this.chosen.period != null) this.flat = false; }
  /** Seconds from crest to crest of the biggest sea running. */
  get period() { const big = this.seas.reduce((a, b) => (b.hs > a.hs ? b : a)); return Math.sqrt((2 * Math.PI * big.len) / G); }

  /** Set how the seas run: 'regular', 'crossing' or 'confused'. */
  setMix(mix) { this.mix = mix; this.oldFrom = this.from; if (mix !== 'regular') this.flat = false; }

  step(dt) {
    this.t += dt; this.carried[0] += this.flow[0] * dt; this.carried[1] += this.flow[1] * dt;
    // slow swings of the wind direction, and the air the puffs are in blowing downwind
    this.shift = this.gust * (6 * Math.sin(this.t / 71) + 4 * Math.sin(this.t / 29 + 1.3));
    const d = (this.from + 180) * DEG;
    this.drift[0] += Math.sin(d) * this.tws * 0.9 * dt; this.drift[1] += -Math.cos(d) * this.tws * 0.9 * dt;
    this._waves(Math.min(1, dt / 25));
  }

  /** Fractional gust at a place: +0.25 means a quarter more wind than the mean, counting both what a puff brings down and the way it spreads. */
  gustAt(x, z) {
    if (!this.gust) return 0;
    const P = air(this, x, z, _air), d = (this.from + this.shift + 180) * DEG;
    return Math.hypot((1 + P.g) * Math.sin(d) + P.x, -(1 + P.g) * Math.cos(d) + P.z) - 1;
  }

  /**
   * The puffs on the water round (cx, cz), a place in the world, for whatever draws them (sea.js; the Vision Pro app's Gusts.swift, through
   * Sim.puffs): five numbers each in `out`, from `at` on: metres east and south of that place, how far the puff has spread (metres), its
   * strength now, and the angle its fingers are turned by. Only those that reach within `reach` metres. Returns how many. PUFF says how to add them up, as air() does below.
   */
  puffs(cx, cz, reach, out, at = 0, most = 1e9) {
    if (!this.gust) return 0;
    const qx = cx - this.drift[0], qz = cz - this.drift[1], far = reach + PUFF.widest, i0 = Math.floor((qx - far) / PUFF.cell), i1 = Math.floor((qx + far) / PUFF.cell), j0 = Math.floor((qz - far) / PUFF.cell), j1 = Math.floor((qz + far) / PUFF.cell);
    let n = 0;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let m = 0; m < PUFF.each && n < most; m++) {
      if (!puffOf(i, j, m, this.t, this.gust, _puff)) continue;
      const dx = _puff.x - qx, dz = _puff.z - qz; if (Math.hypot(dx, dz) > reach + _puff.a) continue;
      const o = at + 5 * n++; out[o] = dx; out[o + 1] = dz; out[o + 2] = _puff.a; out[o + 3] = _puff.e; out[o + 4] = _puff.p;
    }
    return n;
  }

  /** True wind velocity over the water (direction it blows towards) at a place and height, with the sea-surface boundary layer. Where a puff is landing the air also comes down, and it rises again round the puff's edge. */
  wind(x, z, h, out) {
    const prof = Math.log(Math.max(h, 0.3) / 2e-4) / Math.log(10 / 2e-4);
    if (!this.gust) {                                            // a steady wind, as the polars are sailed in
      const v = this.tws * prof, d = (this.from + this.shift + 180) * DEG;
      out[0] = v * Math.sin(d) - this.flow[0]; out[1] = 0; out[2] = -v * Math.cos(d) - this.flow[1]; this.odd?.wind(x, z, h, out);
      return out;
    }
    const P = air(this, x, z, _air), g = P.g, v = this.tws * (1 + g) * prof, d = (this.from + this.shift + 10 * g + 180) * DEG, s = this.tws * prof;      // the air a puff brings down is from higher up, where the wind is veered
    out[0] = v * Math.sin(d) + s * P.x - this.flow[0]; out[1] = -this.tws * P.div * PUFF.sink * Math.min(h, PUFF.deep); out[2] = -v * Math.cos(d) + s * P.z - this.flow[1]; this.odd?.wind(x, z, h, out);
    return out;
  }

  /** Surface height, its rate of change and slope (sx, sz: felt by a hull, so eased for the short waves that die out above its keel), and the velocity of the water near the surface in the waves (the current not included).
   *  Given the way a boat heads (bx, bz, a unit vector), also px, pz: the slope of the seas that push her, each wave counted
   *  less the more she meets it head on, since what a head sea costs her is counted as drag (boat.js); and qx, qz: the slope of all the waves, before anything else that moves the water. */
  water(x, z, out, bx, bz) {
    const x0 = x, z0 = z, push = bx != null; x -= this.carried[0]; z -= this.carried[1]; let h = 0, hd = 0, u = 0, w = 0, sx = 0, sz = 0, px = 0, pz = 0;
    const E = this.wash, n = this.waves.length, all = n + (E ? E.length : 0);
    for (let i = 0; i < all; i++) {
      const c = i < n ? this.waves[i] : E[i - n]; if (c.a < 1e-5) continue;
      const p = c.kx * x + c.kz * z - c.w * this.t + c.phase, s = Math.sin(p) * c.a, co = Math.cos(p) * c.a;
      h += co; hd += c.w * s; u += (c.w * c.kx / c.k) * co; w += (c.w * c.kz / c.k) * co; const e = s * c.felt; sx -= c.kx * e; sz -= c.kz * e;
      if (push) { const g = (0.35 + (c.kx * bx + c.kz * bz) / c.k) / 0.7; if (g > 0) { const f = g < 1 ? e * g : e; px -= c.kx * f; pz -= c.kz * f; } }
    }
    const d = this.shore && this.hs > 0.1 ? this.shore(x0, z0) : 99;
    if (d < FEEL * this.hs) { // as the sea's shader does it
      const s = surf(d, this.hs, this._s), [rx, rz] = this.runTo, white = s.white * onshore(d, this.shore(x0 + rx * AHEAD, z0 + rz * AHEAD)), sharp = (white * 0.6) / this.hs, up = Math.max(0, h), k = s.gain * (1 + 2 * sharp * up);
      const part = clamp(h / (0.4 * this.hs), -1, 1), roll = white * part * (part > 0 ? 0.7 : 0.35) * Math.sqrt(G * Math.max(0, d));      // the white water of a breaker runs in nearly as fast as it does, and sucks back out before the next
      h = s.gain * (h + sharp * up * up); hd *= k; sx *= k; sz *= k; px *= k; pz *= k; u = u * s.gain + rx * roll; w = w * s.gain + rz * roll;
    }
    out.h = h; out.hd = hd; out.u = u; out.w = w; out.sx = sx; out.sz = sz; out.px = push ? px : undefined; out.pz = pz; out.qx = sx; out.qz = sz; this.odd?.water(x0, z0, out);
    return out;
  }
}
