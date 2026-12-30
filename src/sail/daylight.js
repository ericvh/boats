// What the light is: the sun and the moon where they really are, the colours of the sky from dawn to night, clouds, fog,
// rain and lightning. Numbers only, drawn by sky.js on the web page and by the native app (native/visionos, Heavens.swift),
// which runs this same file, so that both have the same sky at the same moment.

import { sunAt, moonAt, lit, height, turnSky, apply, MILKY, CORE } from './heavens.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, f) => a + (b - a) * f;
export const TILE = 15000, BASE = 1300, NT = 256;          // the cloud pattern repeats after so many metres; height of the clouds; the pattern's size

// Clear-sky colours by the height of the sun in degrees: ambient light, sunlight, then linear colours of horizon, zenith, glow round the sun, sunlight
const TABLE = [
  [-18, 0, 0, [0.0016, 0.0026, 0.0052], [0.0006, 0.0011, 0.0031], [0, 0, 0], [1, 0.4, 0.15]],
  [-12, 0.006, 0, [0.0045, 0.0075, 0.015], [0.0012, 0.0028, 0.0085], [0.012, 0.006, 0.005], [1, 0.4, 0.15]],
  [-7, 0.045, 0, [0.036, 0.042, 0.066], [0.006, 0.014, 0.042], [0.13, 0.045, 0.022], [1, 0.4, 0.15]],
  [-3, 0.16, 0, [0.15, 0.135, 0.17], [0.018, 0.045, 0.125], [0.55, 0.17, 0.05], [1, 0.4, 0.15]],
  [0, 0.34, 0.25, [0.34, 0.27, 0.27], [0.04, 0.1, 0.25], [1.1, 0.36, 0.07], [1, 0.42, 0.15]],
  [4, 0.6, 1.3, [0.5, 0.44, 0.42], [0.065, 0.18, 0.42], [0.8, 0.4, 0.13], [1, 0.6, 0.3]],
  [12, 0.85, 2.7, [0.52, 0.6, 0.67], [0.09, 0.27, 0.58], [0.22, 0.15, 0.08], [1, 0.8, 0.58]],
  [28, 1, 3.4, [0.503, 0.651, 0.761], [0.109, 0.328, 0.672], [0.03, 0.025, 0.015], [1, 0.885, 0.72]],
  [90, 1.05, 3.5, [0.503, 0.651, 0.761], [0.1, 0.31, 0.66], [0, 0, 0], [1, 0.92, 0.8]],
];
function clear(h) { let i = 0; while (i < TABLE.length - 2 && h > TABLE[i + 1][0]) i++; const a = TABLE[i], b = TABLE[i + 1], f = smooth(a[0], b[0], clamp(h, a[0], b[0])), m = (k) => a[k].map((x, j) => mix(x, b[k][j], f)); return { amb: mix(a[1], b[1], f), sun: mix(a[2], b[2], f), horizon: m(3), zenith: m(4), glow: m(5), col: m(6) }; }

/** Kinds of sky to choose from: cover and high cloud 0..1, dark 0..1, rain and snow in mm an hour, visibility in metres. */
export const SKIES = { clear: { cover: 0.08, high: 0.1, dark: 0 }, fair: { cover: 0.38, high: 0.25, dark: 0.1 }, cloudy: { cover: 0.72, high: 0.4, dark: 0.3 }, overcast: { cover: 1, high: 1, dark: 0.45 } };
export const CALM = { ...SKIES.fair, rain: 0, snow: 0, vis: 40000, storm: false };

/** The clouds' pattern, NT by NT and four bytes a place: two fractal patterns (the first two bytes), spread so that a share c of the first lies above 1 - c. */
let PATTERN = null;
export function cloudPattern() { return (PATTERN ||= pattern()); }
function pattern() {
  const r = new Float32Array(64 * 64 * 2); let a = 5; for (let i = 0; i < r.length; i++) { a = (a * 16807) % 2147483647; r[i] = a / 2147483647; }
  const n = NT, f = [0, 1].map((k) => { const d = new Float32Array(n * n); for (let o = 0, amp = 1, p = k ? 8 : 4; p <= 64; o++, amp *= 0.52, p *= 2) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / n) * p, v = (y / n) * p, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, S = s * s * (3 - 2 * s), T = t * t * (3 - 2 * t), at = (q, w) => r[((((w % p) * 64 + (q % p) + o * 977) % 4096) * 2) + k]; d[y * n + x] += amp * mix(mix(at(i, j), at(i + 1, j), S), mix(at(i, j + 1), at(i + 1, j + 1), S), T); } return d; });
  const data = new Uint8Array(n * n * 4); f.forEach((d, k) => { const order = Array.from(d.keys()).sort((p, q) => d[p] - d[q]); order.forEach((i, rank) => { data[i * 4 + k] = Math.round((rank / order.length) * 255); }); }); for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return data;
}

export class Daylight {
  constructor() {
    this.fogK = 0; this.flash = 0; this.bolt = [0, 1, 0.3]; this.now = null;
    this.want = { ...CALM }; this.is = { ...CALM }; this.moonIs = null; this.adrift = [0.31, 0.12]; this.aloft = [0, 0]; this.reach = [500, 4600]; this.strike = { next: 6, t: 9, size: 0 }; this.bright = 1; this.shade = 0; this.clock = 0; this.sun = [0, 1, 0]; this.moon = [0, -1, 0];
  }

  /** Change the weather overhead; it comes over a few seconds, or at once. */
  set(want, now) { Object.assign(this.want, want); if (now) Object.assign(this.is, this.want); }
  get sunHeight() { return height(this.sun); }
  get moonHeight() { return height(this.moon); }
  get dark() { return 1 - this.bright; }
  /** Lights are to be shown from sunset to sunrise, and whenever it is hard to see. */
  get lampsDue() { return this.sunHeight < -0.3 || this.is.vis < 2500 || this.is.rain > 8; }

  /** The cloud pattern in one direction, as the shader has it. */
  _cloud(d) {
    const D = cloudPattern(), at = (x, y, k) => { x = (((x % 1) + 1) % 1) * NT - 0.5; y = (((y % 1) + 1) % 1) * NT - 0.5; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, q = (a, b) => D[((((j + b + NT) % NT) * NT) + ((i + a + NT) % NT)) * 4 + k] / 255; return mix(mix(q(0, 0), q(1, 0), f), mix(q(0, 1), q(1, 1), f), g); };
    const s = BASE / TILE / (Math.max(0, d[1]) + 0.1), x = d[0] * s + this.adrift[0], y = d[2] * s + this.adrift[1], t = mix(1.02, -0.2, this.is.cover); return smooth(t, t + 0.24, at(x, y, 0) * 0.76 + at(x * 4.3, y * 4.3, 1) * 0.24);
  }

  /**
   * Move on by dt seconds and work out the light. t: unix seconds; from, tws: the wind; moved: how far the boat has gone since the
   * last call (x, z); B: a picture all round in place of the drawn sky ({ sun }: where its sun stands), which has its own clouds.
   * Returns, and keeps as `now`, all in linear colour: sun and moon, where they are (unit vectors, x east, y up, z south); dir, where
   * the light comes from (the sun, or the moon by night, never quite on the horizon), its power and colour col; lightCol, its glint on
   * the water; horizon, zenith and glow (round the sun, low down), the clear sky's colours as the clouds grey them; cloudLit and
   * cloudShade, the clouds' own; skySea, what the sea reflects; lit and hemi, hemiCol: the light from all round; sunDisc and moonCol,
   * the brightness of their faces; stars, how well they show (0..1); cover and high, low and high cloud (0..1); turn, milky and core,
   * for the stars: the rows of the turn from the equatorial frame, and the Milky Way's pole and middle; flash, lightning now (0..1),
   * bolt, where it is (struck: a new one this step); fogCol, fog (near, far, metres) and fogFar, the air's colour far off; exposure;
   * mark, six numbers that are a whole one apart when the light has changed enough to notice.
   */
  light(dt, t, lat, lon, from, tws, moved, B = null) {
    const W = this.want, k = 1 - Math.exp(-dt / 3); for (const q of ['cover', 'high', 'dark', 'rain', 'snow']) this.is[q] += (W[q] - this.is[q]) * k; this.is.vis = Math.exp(mix(Math.log(this.is.vis), Math.log(W.vis), k)); this.is.storm = W.storm; const I = B ? { ...this.is, cover: 0, high: 0, dark: 0 } : this.is;      // a picture has its own clouds
    this.clock += dt;
    this.lat = lat; const sun = (this.sun = B ? B.sun : sunAt(t, lat, lon)), real = moonAt(t, lat, lon), moon = (this.moon = B ? [0, -1, 0] : this.moonIs === 'full' ? sun.map((x) => -x) : this.moonIs === 'none' ? [0, -1, 0] : real), h = height(sun), mh = height(moon), C = clear(h), face = this.face = B ? 0 : this.moonIs === 'full' ? 1 : this.moonIs === 'none' ? 0 : lit(sun, moon);
    const down = [Math.sin((from + 180) * DEG), -Math.cos((from + 180) * DEG)], v = tws * 1.5 + 2; for (const i of [0, 1]) { this.adrift[i] = (this.adrift[i] - (down[i] * v * dt - moved[i]) / TILE) % 1; this.aloft[i] = (this.aloft[i] - (down[i] * v * dt) / TILE / 2.5) % 1; }
    const cover = smooth(0, 1, I.cover), thick = cover * (0.45 + 0.55 * I.dark), moonlight = Math.pow(face, 1.6) * smooth(-2, 25, mh) * (1 - smooth(-9, 0, h)), night = 1 - smooth(-14, -2, h);

    // direct light: the sun, or the moon when the sun is down, dimmed as clouds cross it
    const bySun = C.sun > 0.004, dir = bySun ? sun : moon, hid = B ? 0 : clamp(this._cloud(dir) * (0.72 + 0.28 * Math.max(I.dark, smooth(0.8, 1, I.cover))) + I.high * 0.12, 0, 1), fogged = 1 - Math.exp(-(this.fogK || 0) * 2.2 / Math.max(0.12, dir[1])); this.shade += (Math.max(hid, fogged) - this.shade) * (dt > 5 ? 1 : 1 - Math.exp(-dt / 1.2));
    const through = 1 - this.shade * 0.985, power = (bySun ? C.sun : moonlight * 0.2) * through, col = bySun ? C.col : [0.62, 0.76, 1];
    const low = Math.max(dir[1], 0.05), flat = Math.hypot(dir[0], dir[2]) || 1, s = Math.sqrt(1 - low * low), k2 = bySun ? (power / 3.4) * 1.05 : power * 0.55;

    // the sky's own light
    const amb = C.amb * (1 - 0.5 * thick), glim = 0.0035 + moonlight * 0.02; this.bright = clamp(C.amb * (1 - 0.35 * thick) * (1 - 0.25 * smooth(3000, 300, I.vis)), 0, 1);
    const tint = (a, w) => a.map((x, i) => x + moonlight * w * [0.55, 0.75, 1.15][i]), hz = tint(C.horizon, 0.014), zn = tint(C.zenith, 0.009), lum = hz[0] * 0.3 + hz[1] * 0.55 + hz[2] * 0.15, gray = lum * (0.98 - 0.42 * I.dark * cover), g3 = [gray * 0.96, gray, gray * 1.05];
    const H = hz.map((x, i) => mix(x, g3[i], thick * 0.95 + (cover - thick) * 0.4)), glow = C.glow.map((x) => x * (1 - 0.94 * thick) * (1 - 0.3 * cover));
    const litc = col.map((x, i) => x * (bySun ? C.sun / 3.4 : moonlight * 0.05) * 0.85 * (1 - 0.75 * I.dark * cover) + hz[i] * 0.45 + glow[i] * 0.1), shadec = H.map((x, i) => (x * 0.62 + zn[i] * 0.16) * (1 - 0.42 * I.dark));
    const struck = this.strike.t, bolt = this._lightning(dt, I.storm), disc = smooth(-1.2, 1, h) * (0.5 + C.sun / 5), mc = mix(0.5, 1.5, night) * smooth(-1, 2, mh), M = turnSky(t, lat, lon);

    // fog, mist and rain: how far one can see, and how far up it reaches
    this.fogK = Math.max(0, 115 / I.vis - 0.0052); const air = 1 - Math.exp(-this.fogK / 0.015), fc = [lum * 0.93, lum * 0.97, lum].map((x, i) => x * (1 - 0.4 * I.dark * cover) + glow[i] * 0.12);
    this.lums = amb + glim * 2;
    return (this.now = {
      sun, moon, dir: [(dir[0] / flat) * s, low, (dir[2] / flat) * s], power, col, lightCol: col.map((x) => x * k2),
      horizon: H, zenith: zn, glow, cloudLit: litc, cloudShade: shadec, skySea: zn.map((x, i) => mix(x, shadec[i] * 0.8 + litc[i] * 0.2, cover * 0.92)),
      lit: H.map((x, i) => mix(1, x / (lum || 1), 0.35) * (amb * 0.62 + (0.38 * power) / 3.4 * (bySun ? 1 : 6) + glim * 1.2 + bolt * 0.4)),
      hemi: 1.2 * amb + glim * 1.6 + bolt * 0.8, hemiCol: night > 0.5 ? [0.7, 0.82, 1] : [1, 0.955, 0.88].map((x, i) => mix([0.85, 0.9, 1.06][i], x, smooth(2, 20, h))),
      sunDisc: C.col.map((x) => x * disc), moonCol: [1, 0.97, 0.9].map((x) => x * mc), stars: (1 - smooth(-15, -5, h)) * (1 - 0.62 * moonlight), cover: I.cover, high: I.high,
      turn: M, milky: apply(M, MILKY), core: apply(M, CORE), flash: bolt, bolt: this.bolt, struck: this.strike.t < struck,
      fogCol: fc, fog: [Math.min(this.reach[0], I.vis * 0.03), Math.min(this.reach[1], I.vis * 1.05)], fogFar: H.map((x, i) => mix(x + glow[i] * 0.2, fc[i], air)),
      exposure: mix(0.8 * (1 + 0.3 * thick * smooth(-2, 8, h)), 1.75, night),
      mark: [h / 2.2, mh * moonlight / 6, I.cover * 9, I.dark * 7, Math.log(I.vis) * 2, I.high * 3],
    });
  }

  /** A flash now and then: one or two soft pulses, never a strobe. Returns its brightness now. `thunder`, if there is one, is told how far off it struck. */
  _lightning(dt, storm) {
    const S = this.strike; S.t += dt; if (storm && (S.next -= dt) < 0) { const a = Math.random() * 6.283, far = 1500 + 7000 * Math.random(); Object.assign(S, { next: 9 + 16 * Math.random(), t: 0, size: clamp(3200 / far, 0.35, 1), twice: Math.random() < 0.4, far }); this.bolt = [Math.sin(a), Math.cos(a), clamp(900 / far, 0.1, 0.5)]; this.thunder?.(far); }
    const p = (t) => (t < 0 ? 0 : t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) / 0.16)), f = S.size * (p(S.t) + (S.twice ? 0.6 * p(S.t - 0.5) : 0)); return (this.flash = f < 0.003 ? 0 : f * 0.7);
  }
}
