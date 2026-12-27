// The waves a boat makes, for whatever draws the sea: sea.js on the web page and Sea.swift in the native app. No graphics here.
//
// How it works. A hull moving at U sends out waves at every angle th to her course, up to 90 degrees. Those that keep up with her
// have the speed c = U cos th, so the wave number k = g / c^2, and their energy goes half as fast as their crests. So what she
// made tau seconds ago lies on a circle through the place where she was: at n(th) c tau / 2 from it, its phase g tau / (2 c). Drawn
// for every place she has been and every angle, that is Kelvin's wake: transverse waves across her track, diverging ones out along
// the arms, 19.5 degrees either side, whatever her speed. As it starts from where she has been, it bends when she turns,
// and runs on ahead of her when she stops. How high the waves are at each angle comes from her own lines by Michell's thin-ship
// theory, as her wave drag does (hydro.js), scaled so that they carry off as much energy as that drag takes. Her bow and her stern
// are each a source of their own and so is each hull of a catamaran: how their waves help or cancel comes out of adding them up.
//
// Each boat has a track, a ring of the last places she was. The renderers lay a mesh over it, tau one way and th the other.

import { G } from './weather.js';
import { RHO, lookup } from './hydro.js';

export const SLOTS = 10, PAST = 96, STRIDE = 8;      // boats with a wake at once; places kept of each; numbers for each place
export const ANGLES = 22, WIDEST = 1.3;              // angles in the table, from 0 to this many radians
export const SPEEDS = 96, SPEED = 0.125;             // rows in the table for one hull, metres a second between them
export const CUSP = Math.asin(1 / Math.sqrt(3));     // the angle whose waves lie on the arms
const RUN = 1.6, DEEP = 5;                           // the water closes behind a transom over this many metres (as in hydro.js); depths summed over
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Where what was made tau seconds ago at an angle th lies from where she was then, at speed U: [ahead, to the side], metres, and its phase. */
export function ray(U, tau, th) { const c = U * Math.cos(th), d = (c * tau) / 2; return { ahead: d * Math.cos(th), aside: d * Math.sin(th), phase: (G * tau) / (2 * c), k: G / (c * c) }; }

/** The waves of one of her hulls: for each angle, those of the bow and of the stern as complex heights (metres a radian). */
export class Shape {
  /** hull, wave: buildHull's and waveDrag's (hydro.js), as a Boat has them. hull.wash, if any: how many times higher her waves are than that makes them;
   * hull.sharp: how much more again the short steep ones are, those that run out widest from her track. */
  constructor(hull, wave) {
    this.wave = wave; this.sides = hull.sides; this.more = hull.wash || 1; this.sharp = hull.sharp || 0; this.half = hull.bMax; this.done = new Uint8Array(SPEEDS);
    const Q = hull.stations.filter((q) => q.side === hull.sides[0]), first = Q[0], last = Q.at(-1), at = [[hull.s0 - RUN, 0, first.T], [hull.s0, first.b, first.T], ...Q.map((q) => [q.s, q.b, q.T]), [hull.s1, 0, last.T * 0.7]];
    const bow = [], stern = [], dz = hull.tMax / DEEP, half = (b, T, z) => (z >= T ? 0 : b * Math.sqrt(1 - (z / T) ** 2));
    for (let i = 1; i < at.length; i++) for (let part = 0; part < 3; part++) for (let j = 0; j < DEEP; j++) { // the sources: how much narrower she gets going forward, a bit of her side at a time
      const [a, b] = [at[i - 1], at[i]], f = (u) => half(a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, z), z = (j + 0.5) * dz, g = (f(part / 3) - f((part + 1) / 3)) * dz;
      if (Math.abs(g) > 1e-7) (g > 0 ? bow : stern).push([a[0] + ((b[0] - a[0]) * (part + 0.5)) / 3, j, g]);
    }
    this.dz = dz;
    const mid = (l) => { let m = 0, w = 0; for (const [s, , g] of l) { m += s * g; w += g; } return w ? m / w : hull.s0; };
    this.x = hull.stations.at(-1).x; this.parts = [bow, stern]; this.at = [mid(bow), mid(stern)];      // at: where each is taken to come from, forward of the stern
  }
  /** One row of the table, for a speed, put into out from o on: bow (re, im), stern (re, im) for each angle. */
  row(i, out, o) {
    const U = i * SPEED, k0 = G / (U * U), dth = WIDEST / (ANGLES - 1), x = this.x, deep = []; if (U < 0.6) return void out.fill(0, o, o + ANGLES * 4); let sum = 0;
    for (let a = 0; a < ANGLES; a++) {
      const th = a * dth, sec = 1 / Math.cos(th), kx = k0 * sec, k = kx * sec, size = (2 / Math.PI) * k0 * sec ** 3; for (let j = 0; j < DEEP; j++) deep[j] = Math.exp(-k * (j + 0.5) * this.dz); let re = 0, im = 0;
      this.parts.forEach((part, p) => {
        let P = 0, Q = 0; const s0 = this.at[p]; let at = NaN, c0 = 0, q0 = 0; for (const [s, j, g] of part) { if (s !== at) { at = s; c0 = Math.cos(kx * (s0 - s)); q0 = Math.sin(kx * (s0 - s)); } P += g * deep[j] * c0; Q += g * deep[j] * q0; }
        P *= size; Q *= size; out[o + a * 4 + p * 2] = P; out[o + a * 4 + p * 2 + 1] = Q; const t = -kx * s0, c = Math.cos(t), s = Math.sin(t); re += P * c - Q * s; im += P * s + Q * c;
      });
      const pair = this.sides.length > 1 ? 2 * Math.cos(k * Math.sin(th) * x) : 1; sum += (re * re + im * im) * pair * pair * Math.cos(th) ** 3 * dth * (a ? 2 : 1);
    }
    // what they carry off, against her drag: thin-ship theory makes too much of a beamy monohull
    const drag = (Math.PI / 2) * RHO * U * U * sum, fit = drag > 1e-6 ? clamp(Math.sqrt(lookup(this.wave, U) / drag), 0.35, 1.25) * this.more : 0; for (let j = 0; j < ANGLES * 4; j++) out[o + j] *= fit * (1 + this.sharp * smooth(0.75, 1.1, (j >> 2) * dth));
    this.fit = fit;
  }
}

const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FELT = 250, LOOK = 0.1;                        // metres: wakes from further off are too low to feel; seconds between working out what is under a boat

/** Every wake on the water. Give it each boat each frame, then draw what `sources` and `trails` list. */
export class Wakes {
  /** most: how many boats at once, up to SLOTS */
  constructor(most = SLOTS) {
    this.most = Math.min(SLOTS, most); this.now = 0; this.slots = []; this.shapes = [];
    this.past = new Float32Array(SLOTS * PAST * STRIDE);            // a place: x, z on the drifting water, speed, when; the way she headed (x, z), then how hard her port (or only) and starboard hulls press on the water
    this.table = new Float32Array(SLOTS * SPEEDS * ANGLES * 4);     // [shape][speed][angle]: bow (re, im), stern (re, im)
    this.fresh = 0;                                                 // goes up when the table changes
    this.sources = new Float32Array(SLOTS * 4 * 8); this.trails = new Float32Array(SLOTS * 4 * 8); this.nSources = this.nTrails = 0;
  }
  /** Time goes on. Wakes whose boats have gone fade where they are. */
  step(dt) { this.now += dt; for (let i = 0; i < this.slots.length; i++) { const T = this.slots[i]; if (T && T.seen < this.now - 60) this.slots[i] = null; } }
  clear() { this.slots.length = 0; }

  _shape(hull, wave) {
    let i = this.shapes.findIndex((s) => s?.hull === hull); if (i >= 0) return i;
    for (i = 0; i < SLOTS; i++) if (!this.shapes[i] || !this.slots.some((T) => T?.shape === i)) break; if (i === SLOTS) return -1;
    this.shapes[i] = Object.assign(new Shape(hull, wave), { hull }); return i;
  }
  /** Have the table's rows either side of a speed. */
  _rows(i, U) { const S = this.shapes[i], a = Math.floor(U / SPEED); for (const r of [a, a + 1]) if (r < SPEEDS && !S.done[r]) { S.row(r, this.table, (i * SPEEDS + r) * ANGLES * 4); S.done[r] = 1; this.fresh++; } }

  /** A boat, where she is now. carried: how far the current has carried the water. */
  add(boat, dt, carried) {
    const x = boat.p[0] - carried[0], z = boat.p[2] - carried[1], P = this.past; let i = this.slots.findIndex((T) => T?.boat === boat), T = this.slots[i];
    if (T && (Math.hypot(x - T.x, z - T.z) > 15 + 40 * dt || T.hull !== boat.hull)) { this.slots[i] = T = null; }      // put somewhere else: nothing joins the two
    const U0 = boat.out.bsp * 0.514444;
    if (!T) {
      if (i < 0) { i = 0; while (this.slots[i]) i++; if (i >= this.most) { i = this.slots.reduce((b, q, j) => (q.seen < this.slots[b].seen ? j : b), 0); if (this.slots[i].seen >= this.now - 1) return; } }
      this.slots[i] = null; const shape = this._shape(boat.hull, boat.wave); if (shape < 0) return; T = this.slots[i] = { boat, hull: boat.hull, shape, head: 0, n: 1, laid: this.now, U: Math.max(0, U0), x, z, seen: this.now };
    }
    T.U += (Math.min(Math.max(0, U0), (SPEEDS - 2) * SPEED) - T.U) * Math.min(1, dt / 1.5); T.x = x; T.z = z; T.seen = this.now;      // a boat surging over the seas does not start her wake afresh each time
    if (this.now - T.laid >= clamp(T.U / 7, 0.2, 0.6)) { T.laid = this.now; T.head = (T.head + 1) % PAST; T.n = Math.min(PAST, T.n + 1); }      // the place at the head goes with her until the next is begun
    this._rows(T.shape, T.U); const o = (i * PAST + T.head) * STRIDE, h = (boat.heading * Math.PI) / 180, V = boat.hull.hullVol, press = (sd) => (boat.capsized ? 0.2 : boat.side?.[sd]?.vol != null ? clamp(boat.side[sd].vol / V, 0, 1.6) : 1), two = boat.hull.sides.length > 1;
    P[o] = x; P[o + 1] = z; P[o + 2] = T.U; P[o + 3] = this.now; P[o + 4] = Math.sin(h); P[o + 5] = -Math.cos(h); P[o + 6] = two ? press(-1) : 1; P[o + 7] = two ? press(1) : 1;
  }
  /**
   * Work out the waves that the other boats' wakes send under this one, for her physics: boat.wash, a list like Weather's own waves.
   * Near her each train is as good as a straight one, so it is enough to find which waves arrive where she is (from where on the
   * track, at what angle) ten times a second; in between they run on by themselves. Call it each frame, after add.
   * boat.quick: for somebody close behind the boat that makes them, crossing them, it is worked out every time.
   */
  rock(boat, wx, dt) {
    const W = (boat.wash ||= []); for (const c of W) c.a += (c.want - c.a) * Math.min(1, dt / (boat.quick ? 0.08 : 0.5));      // nothing starts or stops at a stroke, as at the edge of an arm
    boat.washDue ??= LOOK * ((this.turns = ((this.turns || 0) + 0.37) % 1)); if ((boat.washDue -= dt) > 0 && !boat.quick) return; boat.washDue = LOOK;      // not all the boats in one frame
    for (const c of W) c.want = 0;
    const x = boat.p[0] - wx.carried[0], z = boat.p[2] - wx.carried[1]; this.slots.forEach((T, i) => { if (T && T.boat !== boat && T.n >= 3 && Math.hypot(T.x - x, T.z - z) < FELT) this._arriving(T, i, x, z, wx, W); });
    for (let i = W.length - 1; i >= 0; i--) if (!W[i].want && W[i].a < 5e-4) W.splice(i, 1);
  }
  /** How high the wakes lift something that `rock` is called for, metres. */
  lift(boat, wx) { const x = boat.p[0] - wx.carried[0], z = boat.p[2] - wx.carried[1]; let h = 0; for (const c of boat.wash || []) h += c.a * Math.cos(c.kx * x + c.kz * z - c.w * wx.t + c.phase); return h; }
  /** The waves of one boat's wake that arrive at (x, z) now. For each of her sources, go back along her track to where a place's circle (see the top) passes through the spot. */
  _arriving(T, slot, x, z, wx, W) {
    const S = this.shapes[T.shape], P = this.past, widest = Math.cos(WIDEST), old = this.now - P[(slot * PAST + ((T.head - T.n + 1 + PAST) % PAST)) * STRIDE + 3];
    S.sides.forEach((sd, j) => S.at.forEach((at, part) => {
      const off = sd * Math.abs(S.x), fwd = at - T.boat.lcg; let was = 0, U0 = 0, t0 = 0, a0 = 0, b0 = 0, s0 = 0;
      for (let i = 0; i < T.n; i++) {
        const o = (slot * PAST + ((T.head - i + PAST) % PAST)) * STRIDE, hx = P[o + 4], hz = P[o + 5], dx = x - P[o] + hz * off - hx * fwd, dz = z - P[o + 1] - hx * off - hz * fwd, ahead = dx * hx + dz * hz, aside = dz * hx - dx * hz, U = P[o + 2], tau = this.now - P[o + 3], far = Math.hypot(ahead, aside), short = far * far - (U * tau * ahead) / 2;      // below 0: she is inside the circle
        if (i && was < 0 !== short < 0) {
          const f = was / (was - short), mix = (a, b) => a + (b - a) * f, a = mix(a0, ahead), b = mix(b0, aside), u = Math.max(0.6, mix(U0, U)), c = a / Math.max(1e-6, Math.hypot(a, b));
          if (c > widest) this._train(W, (slot * 8 + j * 4 + part * 2 + (was < 0 ? 1 : 0)), T.shape, part, u, Math.max(0.01, mix(t0, tau)), Math.sign(b) * Math.acos(Math.min(1, c)), mix(s0, P[o + 6 + j]), hx, hz, x, z, wx, old);
        }
        was = short; U0 = U; t0 = tau; a0 = ahead; b0 = aside; s0 = P[o + 6 + j];
      }
    }));
  }
  /** One of them, as high as wake-view.js draws it. */
  _train(W, key, shape, part, U, tau, th, press, hx, hz, x, z, wx, old) {
    const c = U * Math.cos(th), k = G / (c * c), X = (G * tau) / U, sec = 1 / Math.cos(th), s3 = sec ** 3, a = Math.abs(th), v = Math.min(U / SPEED, SPEEDS - 2), r = Math.floor(v), i = Math.min((a / WIDEST) * (ANGLES - 1), ANGLES - 1.001), q = Math.floor(i), t = this.table;
    const get = (n) => { const at = (s, g) => t[((shape * SPEEDS + s) * ANGLES + g) * 4 + part * 2 + n], row = (s) => at(s, q) + (at(s, q + 1) - at(s, q)) * (i - q); return row(r) + (row(r + 1) - row(r)) * (v - r); }, re = get(0), im = get(1);
    const bend = X * s3 * (1 - 1.5 * Math.cos(th) ** 2), cusp = 1.4 * Math.pow(X * s3 * 3 * Math.cos(th) * Math.sin(a) + 1e-5, 0.6667), most = Math.max(Math.abs(bend), cusp, 3);
    let size = Math.hypot(re, im) * Math.sqrt((2 * Math.PI) / most) * press * (1 - smooth(0.65, 0.97, tau / Math.max(0.1, old))) * Math.exp(-tau * k * 0.012) * (1 - smooth(WIDEST - 0.3, WIDEST, a)) * smooth(0.7, 1.3, U); size = Math.min(size, 0.42 / k) * smooth(1.5, 3, (2 * Math.PI) / k); if (size < 5e-4) return;      // waves shorter than 3 m or so do not move a boat
    let w = W.find((e) => e.key === key); if (!w) W.push((w = { key, a: 0, want: 0 })); if (w.want > size) return;
    const nx = hx * Math.cos(th) - hz * Math.sin(th), nz = hz * Math.cos(th) + hx * Math.sin(th), ph = X / (2 * Math.cos(th)) - Math.atan2(im, re) - (Math.PI / 4) * clamp(bend / cusp, -1, 1);
    w.want = size; w.k = k; w.kx = nx * k; w.kz = nz * k; w.w = Math.sqrt(G * k); w.felt = Math.exp(-0.4 * k); w.phase = (-ph - w.kx * x - w.kz * z + w.w * wx.t) % (2 * Math.PI);
  }
  /** List what there is to draw within `reach` metres of (x, z). Eight numbers each: slot, its newest place, how many places, off her centreline (m); then
   * forward of her middle (m), the table's first row for her, 0 bow or 1 stern and 0 port or 1 starboard.
   * A trail has in place of the row 0 for the stern's or, for the bow's, how long she is, and then half her beam. */
  list(x = 0, z = 0, reach = Infinity) {
    const { sources: A, trails: B } = this; let a = 0, b = 0;
    this.slots.forEach((T, i) => {
      if (!T || T.n < 3 || Math.hypot(T.x - x, T.z - z) > reach + 0.8 * PAST * clamp(T.U / 7, 0.2, 0.6) * Math.max(3, T.U)) return; const S = this.shapes[T.shape], g = T.boat.lcg;
      S.sides.forEach((sd, j) => { const x = sd * Math.abs(S.x);
        for (let p = 0; p < 2; p++) { A.set([i, T.head, T.n, x, S.at[p] - g, T.shape * SPEEDS, p, j], a); a += 8; }
        for (const long of [0, T.hull.s1 - T.hull.s0]) { B.set([i, T.head, T.n, x, (long ? T.hull.s1 : T.hull.s0) - g, long, S.half, j], b); b += 8; } });
    });
    this.nSources = a / 8; this.nTrails = b / 8;
  }
}
