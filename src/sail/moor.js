// What holds a boat to the bottom: her anchor and its chain, or the line to a mooring ball. Part of the physics:
// no graphics library.
//
// The chain hangs in a catenary from the bow to the sea bed, with some of it lying on the bottom while the pull is
// light. How hard it pulls follows from how far the boat has fallen back. The anchor digs itself in as it is dragged,
// holds about as much as it has been made to hold, holds less the more the chain lifts it, and drags past that.
// A catamaran rides to a bridle from both bows, a monohull to her bow roller.

import { G } from './weather.js';
import { bowOf } from './specs.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/**
 * The sea bed, all est. hold: the most an anchor holds there, in times its own weight; bite: how far it buries for each
 * metre dragged. Modern anchors in published pull tests hold very roughly 50 to 150 times their weight in sand, far less elsewhere.
 */
export const BOTTOMS = {
  sand: { name: 'Sand', hold: 80, bite: 0.8 }, mud: { name: 'Mud', hold: 45, bite: 0.5 },
  weed: { name: 'Weed', hold: 22, bite: 0.1 }, rock: { name: 'Rock', hold: 30, bite: 0.12 },
};
export const CHAIN = { run: 0.8, pay: 0.5, heave: 0.35 };          // metres a second: run out freely, let out, hauled in (est)

/** A boat's ground tackle, est from her weight unless spec.tackle gives it: { kg, chain (N a metre in water), length, roller: [y, s] }. */
export function tackleOf(S) {
  const m = S.displacement, J = bowOf(S), given = S.tackle || {};
  return { kg: Math.max(2.5, 0.0132 * m ** 0.83), chain: m > 10000 ? 19 : m > 4000 ? 12 : m > 600 ? 4 : 2, length: m > 10000 ? 70 : m > 4000 ? 50 : m > 600 ? 45 : 25,
    roller: [J[0], J[1] + 0.1], rope: m <= 4000, ...given };
}

/** How far off (horizontally) the top of a line of length L and weight w a metre lies from its foot, H below, when pulled sideways with a force T. */
export function reach(T, H, L, w) {
  const a = Math.max(1e-6, T / w), s = Math.sqrt(H * H + 2 * H * a);
  if (s <= L) return L - s + a * Math.acosh(1 + H / a);            // some of it lies on the bottom
  if (L <= H) return 0;
  return 2 * a * Math.asinh(Math.sqrt(L * L - H * H) / (2 * a));
}

/** The pull in a line whose ends are X apart along and H apart in height: { T: sideways, up: downward pull at the top, lift: upward pull at the foot, lying: metres on the bottom }. k: stretch, N a metre. */
export function pull(X, H, L, w, k, out = {}) {
  const far = Math.hypot(X, H); out.lying = 0;
  if (L <= H * 1.001) { // not enough out to reach the bottom slack: a straight bar-taut line, or one hanging from the bow
    const t = Math.max(0, k * (far - L)); out.T = (t * X) / Math.max(far, 1e-3); out.lift = (t * H) / Math.max(far, 1e-3); out.up = out.lift + w * L; return out;
  }
  if (X <= L - H) { out.T = 0; out.up = w * H; out.lift = 0; out.lying = L - H; return out; }
  const steep = far / Math.max(X, 0.05), at = (T) => reach(T, H, L + (T * steep) / k, w);
  let lo = 0, hi = w * L + k * Math.max(0.5, far - L + 1); while (at(hi) < X && hi < 1e9) hi *= 2;
  for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; if (at(m) < X) lo = m; else hi = m; }
  const T = (out.T = (lo + hi) / 2), LL = L + (T * steep) / k, a = T / w, s = Math.sqrt(H * H + 2 * H * a);
  if (s <= LL) { out.up = w * s; out.lift = 0; out.lying = LL - s; } else {
    const u = clamp(X / (2 * a), 1e-6, 40); out.up = (w / 2) * (H / Math.tanh(u) + LL); out.lift = Math.max(0, out.up - w * LL);
  }
  return out;
}

export class Tackle {
  constructor(boat) {
    this.boat = boat; const S = boat.spec, g = (this.gear = tackleOf(S)); this.k = 1.5 * S.displacement;   // stretch: chain with a nylon snubber or bridle, or a nylon rope (est)
    this.roller = [0, g.roller[0], g.roller[1]];
    // a catamaran's bridle: a leg from each bow, meeting ahead of her
    if (!S.mono) { const end = S.hull.wl.at(-1)[0]; this.bows = [S.hull.c, S.hull.deck - 0.1, end - 0.45]; this.leg = 2.3 * S.hull.c; this.ahead = Math.sqrt(this.leg ** 2 - S.hull.c ** 2); }
    this.bottom = 'sand'; this.reset();
  }

  reset() {
    this.state = 'stowed';                                        // stowed | falling (on its way down or up) | down (on the bottom) | ball
    this.out = 0; this.want = 0; this.free = false;               // metres of chain let out, and wanted; free: the windlass brake is off
    this.at = [0, 0]; this.lay = [0, 0]; this.dig = 0;            // where the anchor is, the way it was set (a unit vector towards the boat), how well it has dug in, 0..1
    this.dragged = 0; this.drift = 0; this.slip = 0; this.age = 0; this.rise = this.rise || 0;       // metres dragged in all, speed now, and its average; rise: how much the tide has still to come up
    this.T = 0; this.load = 0; this.peak = 0; this.depth = 0; this.dip = 0.6; this.ball = null; this.angle = 0; this.stalled = false; this._p = {};
    this.F = [0, 0, 0]; this.end = { p: [0, 0, 0], d: [0, 0], far: 0, taut: 0 };
  }

  get held() { return this.state === 'down' || this.state === 'ball'; }
  get anchored() { return this.state === 'down'; }
  get stowed() { return this.state === 'stowed'; }
  /** Dragging: the anchor has been on the move for a while, other than while it is being dug in. */
  get dragging() { return this.state === 'down' && this.slip > 0.06 && this.age > 4; }
  /** Chain out against the height of the bow over the sea bed. */
  get scope() { return this.state === 'down' ? this.out / Math.max(0.5, this.high) : 0; }
  /** How much chain makes that scope here at high water. */
  forScope(n) { return Math.min(this.gear.length, n * (this.high + Math.max(0, this.rise))); }
  /** The most the anchor will hold as it lies, newtons. */
  get most() { const g = this.gear; return g.kg * G * (0.6 + BOTTOMS[this.bottom].hold * this.dig * this._flat() * this._true()); }
  _flat() { return clamp(1 - (this.angle / 32) ** 1.1, 0, 1); }                                             // a chain that lifts at 32 degrees breaks it out
  _true() { return 0.35 + 0.65 * Math.max(0, this.lay[0] * this.end.d[0] + this.lay[1] * this.end.d[1]); }  // pulled from another side than it was set

  /** Let it go, and keep n metres of chain from running out beyond that. */
  drop(n) { if (this.state === 'ball') return; if (this.state === 'stowed') { this.state = 'falling'; this.out = 0.3; this.dig = 0; this.dragged = 0; this.free = true; } this.want = clamp(n, 0, this.gear.length); }
  haul() { if (this.state !== 'ball') { this.want = 0; this.free = false; } }
  veer(d) { if (this.state !== 'ball' && this.state !== 'stowed') { this.free = false; this.want = clamp(this.want + d, 0, this.gear.length); } }

  /** Make fast to a mooring: { x, z, riser: length of its chain }. */
  hook(ball) { Object.assign(this, { state: 'ball', ball, at: [ball.x, ball.z], out: ball.riser + (this.bows ? 1.5 : 3), dragged: 0, free: false }); this.want = this.out; ball.boat = true; }
  slipBall() { const b = this.ball; this.reset(); if (b) b.boat = false; }

  /** A point of the boat, as [x, height over the mean sea, z] in the world. t to starboard, y over the waterline, s from the stern. */
  point(t, y, s) { const b = this.boat, o = b.toWorld(t, y - b.spec.kg, b.lcg - s); return [b.p[0] + o[0], b.p[1] + o[1], b.p[2] + o[2]]; }
  get bow() { return this.point(...this.roller); }

  step(dt, wx, F, T) {
    const b = this.boat, g = this.gear, e = this.end, bow = this.bow, bed = (x, z) => (wx.bed ? wx.bed(x, z) : -40);
    this.depth = -bed(bow[0], bow[2]); this.high = Math.max(0.5, bow[1] + this.depth); this.F = [0, 0, 0]; this.peak *= Math.exp(-dt / 8);
    if (this.state === 'stowed') return;

    // ---------------------------------------------------------------- the windlass
    const was = this.out, most = 0.06 * b.mass * G + 60; this.stalled = false;
    if (this.state !== 'ball') {
      if (this.want > this.out) this.out = Math.min(this.want, this.out + (this.free ? CHAIN.run : CHAIN.pay) * dt);
      else if (this.want < this.out) { const ease = clamp(1 - this.load / most, 0, 1); this.stalled = ease < 0.05; this.out = Math.max(this.want, this.out - CHAIN.heave * ease * dt); }
    }
    this.running = (this.out - was) / dt;

    if (this.state === 'falling') { // hanging from the roller
      this.at = [bow[0], bow[2]]; this.load = g.chain * this.out + g.kg * G; this.T = 0; this.angle = 90; e.p = bow; e.far = 0; e.taut = 0;
      if (this.out <= 0.05 && this.want <= 0) { const { rise, bottom } = this; this.reset(); Object.assign(this, { rise, bottom }); return; }
      if (this.out >= bow[1] - bed(bow[0], bow[2])) { this.state = 'down'; this.dig = 0; this.lay = [0, 0]; this.age = 0; this.slip = 0; }
      return;
    }

    // ---------------------------------------------------------------- where the line leaves the boat
    const foot = bed(this.at[0], this.at[1]), mid = this.bows ? this.point(0, this.bows[1], this.bows[2]) : bow; let dx = this.at[0] - mid[0], dz = this.at[1] - mid[2], far = Math.hypot(dx, dz) || 1e-3;
    let from = this.bows ? [0, this.bows[1], this.bows[2]] : this.roller, lead = 0, j = mid; 
    if (this.bows) { // the legs meet as near the anchor as both will let them: both draw while the pull is between them, only one from further round
      const c = this.bows[0], flat = Math.max(Math.cos(this.dip), (1.1 * c) / this.leg), r = this.leg * flat, sink = this.leg * Math.sqrt(1 - flat * flat), h = (b.heading * Math.PI) / 180, fx = Math.sin(h), fz = -Math.cos(h);
      const on = dx * fx + dz * fz, over = dz * fx - dx * fz;     // the anchor, forward of her bows and to starboard
      let q = [0, Math.sqrt(r * r - c * c) * (on < 0 ? -1 : 1)]; this.one = 0;
      for (const sd of [-1, 1]) { const ex = over - sd * c, l = Math.hypot(ex, on), k = Math.min(1, r / Math.max(l, 1e-3)), p = [sd * c + ex * k, on * k]; if (Math.hypot(p[0] + sd * c, p[1]) <= r + 1e-9) { q = p; this.one = sd; from = [sd * c, from[1], from[2]]; break; } }
      if (!this.one) lead = q[1]; j = [mid[0] + fx * q[1] - fz * q[0], mid[1] - sink, mid[2] + fz * q[1] + fx * q[0]]; dx = this.at[0] - j[0]; dz = this.at[1] - j[2]; far = Math.hypot(dx, dz);
      if (far < 0.05) { const l = Math.hypot(on, over) || 1; far = 0.05; dx = ((fx * on - fz * over) / l) * far; dz = ((fz * on + fx * over) / l) * far; }
    }
    const ux = dx / far, uz = dz / far, H = Math.max(0.3, j[1] - foot), p = pull(far, H, this.out, this.state === 'ball' ? g.chain * 0.6 : g.chain, this.k, this._p);
    if (this.state === 'ball') { p.up = p.T * 0.3; const n = Math.min(far, this.bows ? 1.5 : 3); this.ball.at = [j[0] + ux * n, j[2] + uz * n]; }      // the ball floats the rest of its chain
    this.angle = p.T > 1 || p.lift > 1 ? (Math.atan2(p.lift, Math.max(1e-3, p.T)) * 180) / Math.PI : 0;
    const want = p.T > 5 || p.up > 5 ? Math.atan2(p.up, p.T + 1) : 1.4; this.dip += (clamp(want, 0.03, 1.45) - this.dip) * Math.min(1, dt / 0.6);
    e.p = j; e.d = [-ux, -uz]; e.far = far; e.lying = p.lying; e.from = from; e.high = H;

    // ---------------------------------------------------------------- the pull on the boat
    const z = b.lcg - from[2], y = from[1] - b.spec.kg, v = b.toWorld(b.v[0] + b.w[1] * z - b.w[2] * y, 0, b.v[2] - b.w[1] * from[0]), fl = wx.flow || [0, 0], away = -((v[0] + fl[0]) * ux + (v[2] + fl[1]) * uz);
    const grip = clamp(p.T / (0.01 * b.mass * G), 0, 1), drawn = Math.max(0, p.T + 0.16 * Math.sqrt(this.k * b.mass) * away * grip);             // nylon and chain dragged through the water take the spring out of it
    this.T = p.T; this.load = Math.hypot(drawn, p.up); this.peak = Math.max(this.peak, this.load); e.taut = clamp(p.T / (0.02 * b.mass * G), 0, 1);
    const f = b.toBody(ux * drawn, -p.up, uz * drawn); this.F = f; b._apply(F, T, f[0], f[1], f[2], from[0], y, z); T[1] -= lead * f[0];                 // the legs of a bridle act where they meet, ahead of her

    if (this.state === 'ball') return;

    // ---------------------------------------------------------------- the anchor in the bottom
    this.age += dt; const B = BOTTOMS[this.bottom], at = Math.max(0, p.T - 0.6 * g.chain * p.lying); let speed = 0;                                 // chain on the bottom rubs
    if (this.lay[0] === 0 && this.lay[1] === 0) this.lay = [-ux, -uz];
    const hold = this.most;
    if (at > hold) { // it moves until the pull and what it holds agree
      speed = Math.min(2.5, (at - hold) / (0.5 * b.mass)); const d = speed * dt, turn = Math.min(1, d / 1.5), slow = 1 / (1 + (speed / 0.5) ** 2), lx = this.lay[0] + (-ux - this.lay[0]) * turn, lz = this.lay[1] + (-uz - this.lay[1]) * turn, l = Math.hypot(lx, lz) || 1;
      const turned = 1 - Math.max(0, this.lay[0] * -ux + this.lay[1] * -uz);
      this.at[0] -= ux * d; this.at[1] -= uz * d; this.dragged += d; this.lay = l < 0.2 ? [-ux, -uz] : [lx / l, lz / l];
      this.dig = clamp(this.dig + ((1 - this.dig) * B.bite * slow * clamp(1 - this.angle / 22, 0, 1) - (speed > 0.5 ? 0.6 * this.dig : 0) - 0.5 * turned * this.dig) * d, 0, 1);
    }
    if (this.angle > 35 && p.lift > g.kg * G * 1.5) this.dig = Math.max(0, this.dig - dt * 0.25 * clamp(p.lift / (g.kg * G * 12), 0.05, 1));              // worked out by a steep pull
    this.drift = speed; this.slip += (speed - this.slip) * Math.min(1, dt / 5);
    if (this.out <= H + 0.2 && this.want < this.out && this.dig < 0.06) { this.state = 'falling'; this.out = Math.min(this.out, bow[1] - bed(bow[0], bow[2]) - 0.02); }                // broken out
  }
}

/**
 * Where the mooring balls of a place lie: a few in one field, in water from `least` to `deepest` metres, with room to swing and
 * as near as can be to [x, z]. depth(x, z) gives the water there. Nothing here knows of real moorings: they are made up.
 */
export function findField(depth, near, { least = 6, deepest = 13, n = 6, far = 6000, step = 90, apart = 75, room = 45 } = {}) {
  const good = (x, z) => { const d = depth(x, z); if (!(d >= least && d <= deepest)) return false; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; if (!(depth(x + room * Math.cos(a), z + room * Math.sin(a)) > least * 0.62)) return false; } return true; };
  for (let r = 0; r < far; r += step) {
    const m = Math.max(1, Math.round((2 * Math.PI * r) / step));
    for (let i = 0; i < m; i++) {
      const a = (i / m) * 2 * Math.PI, x = near[0] + r * Math.sin(a), z = near[1] - r * Math.cos(a); if (!good(x, z)) continue;
      const list = [[x, z]]; for (let q = 25; q < 420 && list.length < n; q += 25) for (let k = 0; k < 24 && list.length < n; k++) { const c = (k / 24) * 2 * Math.PI, u = x + q * Math.cos(c), w = z + q * Math.sin(c); if (list.every(([g, h]) => Math.hypot(g - u, h - w) > apart) && good(u, w)) list.push([u, w]); }
      if (list.length >= Math.min(3, n)) return list;
    }
  }
  return [];
}

const FLOAT = { r: 0.38, kg: 30, chain: 2.5, ease: 0.5, bounce: 0.15 };      // the ball as tackle.js draws it; what it and each metre of the riser it drags weigh (est); share of an overlap undone each step; how much of the closing speed comes back
const RINGS = new WeakMap();

/** A boat's hulls where they cut the water, each a ring of [t, s]: t metres to starboard, s from the stern. A ball passes between a catamaran's two. */
export function waterlines(b) {
  const H = b.hull; if (RINGS.has(H)) return RINGS.get(H);
  const rings = H.sides.map((sd) => { const st = H.stations.filter((q) => q.side === sd && !q.ama && q.b > 0.01), c = sd ? st[0].x : 0, aft = st[0], s0 = aft.s - aft.ds / 2, s1 = st.at(-1).s + aft.ds / 2;
    return [[c - 0.8 * aft.b, s0], [c + 0.8 * aft.b, s0], ...st.map((q) => [c + q.b, q.s]), [c, s1], ...st.map((q) => [c - q.b, q.s]).reverse()]; });
  RINGS.set(H, rings); return rings;
}

/** How a float of radius r at [t, s] lies against such a ring: null if clear of it, else { t, s: the way out of it, a unit vector; depth: how far that is }. */
export function against(ring, t, s, r) {
  let best = 1e9, bt = 0, bs = 0, inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [at, as] = ring[j], [ct, cs] = ring[i], et = ct - at, es = cs - as, k = clamp(((t - at) * et + (s - as) * es) / (et * et + es * es || 1), 0, 1), qt = at + et * k - t, qs = as + es * k - s, d = qt * qt + qs * qs;
    if (d < best) { best = d; bt = qt; bs = qs; }
    if (as > s !== cs > s && t < at + ((s - as) / (cs - as)) * et) inside = !inside;
  }
  const d = Math.sqrt(best); if (!inside && d >= r) return null;
  if (d < 1e-6) return { t: t < (ring[0][0] + ring[1][0]) / 2 ? -1 : 1, s: 0, depth: r };
  return inside ? { t: bt / d, s: bs / d, depth: d + r } : { t: -bt / d, s: -bs / d, depth: r - d };
}

/**
 * The knock a boat takes from something of `kg` (Infinity: it will not give) that she has run into at [cx, cz] in the world, which
 * pushes her the way of [nx, nz]. Her turning comes into it, and the stream. Returns how fast they were closing, m/s.
 */
function knock(b, nx, nz, cx, cz, flow, kg) {
  const n = b.toBody(nx, 0, nz), r = b.toBody(cx - b.p[0], 0, cz - b.p[2]), f = b.toBody(flow[0], 0, flow[1]), arm = r[2] * n[0] - r[0] * n[2];
  const closing = -((b.v[0] + b.w[1] * r[2] + f[0]) * n[0] + (b.v[2] - b.w[1] * r[0] + f[2]) * n[2]); if (closing <= 0) return 0;
  const j = ((1 + FLOAT.bounce) * closing) / ((n[0] * n[0]) / b.M[0] + (n[2] * n[2]) / b.M[2] + (arm * arm) / b.I[1] + 1 / kg);
  b.v[0] += (j * n[0]) / b.M[0]; b.v[2] += (j * n[2]) / b.M[2]; b.w[1] += (j * arm) / b.I[1];
  return closing;
}

/** The balls themselves: where each floats, downwind or down tide of the block that holds it. */
export class Moorings {
  constructor(list = [], depth = () => 10, rise = 0) { this.list = list.map(([x, z]) => ({ x, z, riser: Math.max(4, 1.25 * (depth(x, z) + rise)), depth: depth(x, z), at: [x, z], boat: false })); this._w = [0, 0, 0]; }
  step(dt, wx) {
    for (const b of this.list) { if (b.boat) continue;
      const w = wx.wind(b.x, b.z, 2, this._w), f = wx.flow || [0, 0], px = w[0] * 0.03 + f[0], pz = w[2] * 0.03 + f[1], l = Math.hypot(px, pz) || 1, d = wx.bed ? Math.max(0.5, -wx.bed(b.x, b.z)) : b.depth, r = 0.75 * Math.sqrt(Math.max(0, b.riser ** 2 - d ** 2)) * Math.min(1, l / 0.25), k = Math.min(1, dt / 12);
      b.at[0] += (b.x + (px / l) * r - b.at[0]) * k; b.at[1] += (b.z + (pz / l) * r - b.at[1]) * k; }
  }
  /**
   * Keep the balls out of a boat's hulls. A ball is light and is shoved aside, as far as its chain lets it go: she hardly feels it
   * until the chain comes taut, and then it is she who is turned away. Call it after she has been stepped. Returns the hardest she
   * struck one, m/s.
   */
  bump(b, wx) {
    const rings = waterlines(b), o = b.origin(), R = b.R, l = Math.hypot(R[2], R[8]) || 1, fx = -R[2] / l, fz = -R[8] / l, near = b.spec.lwl + 2, flow = wx.flow || [0, 0]; let hardest = 0;
    const meet = (q, ring) => { const dx = q.at[0] - o[0], dz = q.at[1] - o[2], h = against(ring, dz * fx - dx * fz, dx * fx + dz * fz, FLOAT.r); if (h) { h.x = h.s * fx - h.t * fz; h.z = h.s * fz + h.t * fx; } return h; };      // x, z: the way out, in the world
    for (const q of this.list) {
      if (Math.abs(q.at[0] - o[0]) > near || Math.abs(q.at[1] - o[2]) > near) continue;
      for (const ring of rings) {
        let h = meet(q, ring); if (!h) continue;
        const cx = q.at[0] - h.x * (FLOAT.r - h.depth), cz = q.at[1] - h.z * (FLOAT.r - h.depth); q.at[0] += h.x * h.depth; q.at[1] += h.z * h.depth;
        if (q.boat) continue;                                     // the one she lies to: her own line holds her off it
        const d = wx.bed ? Math.max(0.5, -wx.bed(q.x, q.z)) : q.depth, most = Math.sqrt(Math.max(0, q.riser ** 2 - d ** 2)), ax = q.at[0] - q.x, az = q.at[1] - q.z, far = Math.hypot(ax, az); let kg = FLOAT.kg + FLOAT.chain * q.riser;
        if (far > most) { // the chain is taut: the ball stays, and she gives way
          q.at[0] = q.x + (ax / far) * most; q.at[1] = q.z + (az / far) * most; const again = meet(q, ring);
          if (again) { h = again; kg = Infinity; b.p[0] -= h.x * h.depth * FLOAT.ease; b.p[2] -= h.z * h.depth * FLOAT.ease; o[0] -= h.x * h.depth * FLOAT.ease; o[2] -= h.z * h.depth * FLOAT.ease; }
        }
        hardest = Math.max(hardest, knock(b, -h.x, -h.z, cx, cz, flow, kg));
      }
    }
    return hardest;
  }
  /** The nearest free ball to a place: { ball, far }. */
  nearest(x, z) { let best = null, far = 1e9; for (const b of this.list) { const d = Math.hypot(b.at[0] - x, b.at[1] - z); if (!b.boat && d < far) { far = d; best = b; } } return best && { ball: best, far }; }
}
