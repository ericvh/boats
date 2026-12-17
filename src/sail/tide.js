// The clock, and the tide: how high the water stands above mean sea level, and the stream it sets going.
// At a real place it follows the predicted level and current there, hour by hour; elsewhere a smooth made-up tide.

const DEG = Math.PI / 180, M2 = 44714, DAY = 2 * M2;       // seconds from one high water to the next; about the same tide comes again two later
const SETS = 60;                                           // the made-up flood runs towards this bearing, the ebb back

export class Tide {
  constructor(now = Date.now() / 1000) { this.t = now; this.rate = 1; this.range = 0; this.curve = null; this.zone = 0; this.level = 0; this.turn = null; this.back = 0; }

  /** Follow predictions: { t0 (unix seconds of the first hour), zone (seconds), level: [m], kn: [knots], to: [degrees] } or null. */
  follow(curve, now = Date.now() / 1000, zone = 0) { this.curve = curve; this.zone = curve?.zone ?? zone; this.t = now; this.back = 0; this.rate = 1; this.range = 0; this.settle(); }
  /** A made-up tide of so many metres from low to high water. */
  setRange(m) { this.curve = null; this.range = m; this.turn = null; }
  settle() { this._wrap(); this.turn = null; this.level = this.at(this.t); }
  get on() { return !!this.curve || this.range > 0; }
  /** Highest the water comes. */
  get high() { return this.curve ? Math.max(...this.curve.level) : this.range / 2; }

  /** The time of day and date, unix seconds. (t is the same moment within the predictions: past their end the tide steps back a day, and `back` is how far.) */
  get time() { return this.t + this.back; }
  set time(T) { this.t = T; this.back = 0; this._wrap(); this.turn = null; }
  _wrap() {
    const C = this.curve; if (!C) return; const end = C.t0 + (C.level.length - 1) * 3600 - 14 * 3600, go = (d) => { this.t += d; this.back -= d; this.turn = null; };
    while (this.t > end && this.t - DAY > C.t0) go(-DAY); while (this.t < C.t0) go(DAY);
  }

  /** Level in metres at a time. */
  at(t) {
    const C = this.curve; if (!C) return (this.range / 2) * Math.sin((2 * Math.PI * t) / M2);
    const L = C.level, n = L.length - 1, x = Math.min(n, Math.max(0, (t - C.t0) / 3600)), i = Math.min(n - 1, Math.floor(x)), f = x - i, b = L[i], c = L[i + 1], a = L[Math.max(0, i - 1)], d = L[Math.min(n, i + 2)];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  /** The stream now: { kn, to }. */
  stream() {
    const C = this.curve;
    if (!C) { const s = 0.4 * this.range * Math.cos((2 * Math.PI * this.t) / M2); return { kn: Math.abs(s), to: s < 0 ? SETS + 180 : SETS }; }
    if (!C.kn) return { kn: 0, to: 0 };
    const n = C.kn.length - 1, x = Math.min(n, Math.max(0, (this.t - C.t0) / 3600)), i = Math.min(n - 1, Math.floor(x)), f = x - i, v = (g) => (1 - f) * C.kn[i] * g(C.to[i] * DEG) + f * C.kn[i + 1] * g(C.to[i + 1] * DEG), e = v(Math.sin), k = v(Math.cos);
    return { kn: Math.hypot(e, k), to: (Math.atan2(e, k) / DEG + 360) % 360 };
  }
  /** The next high or low water after a time: { high, t, level }. */
  after(t) {
    const step = 300; let up = this.at(t + step) > this.at(t);
    for (let s = t + step; s < t + 16 * 3600; s += step) { const now = this.at(s + step) > this.at(s); if (now !== up) return { high: up, t: s, level: this.at(s) }; }
    return null;
  }
  next() { if (this.on && (!this.turn || this.turn.t <= this.t)) this.turn = this.after(this.t); return this.on ? this.turn : null; }
  get rising() { return this.at(this.t + 120) > this.at(this.t); }
  clock(t = this.t) { const d = new Date((t + this.back + this.zone) * 1000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; }

  /** Go on to the next 'high' or 'low' water. */
  jump(what) { let e = this.after(this.t + 600); for (let k = 0; e && k < 3 && e.high !== (what === 'high'); k++) e = this.after(e.t + 600); if (e) { this.t = e.t; this._wrap(); this.turn = null; } }
  /** Back to the present (the made-up tide has no present, only its normal pace). */
  real(now = Date.now() / 1000) { this.rate = 1; if (this.curve) this.time = now; }

  step(dt) {
    this.t += dt * this.rate; this._wrap(); if (!this.on && Math.abs(this.level) < 1e-4) { this.level = 0; return; }
    const d = this.at(this.t) - this.level, most = 0.35 * dt; this.level += Math.min(most, Math.max(-most, d));   // after a jump the water pours in or out, rather than leaping
  }
}
