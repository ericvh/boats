// Water where it should not be: seas that break over the bow and rails, the spray they throw up, and what
// stays aboard afterwards, on deck, in the cockpit and below. Part of the physics: no graphics library.
//
// The edge of the deck is cut into lengths. Where the sea stands higher than one of them, water pours over it as
// over a weir. It slows the boat, weighs her down, runs aft and to the low side, and leaves over the rail, or
// through the cockpit drains and the bilge pump. It never sinks her: what can get below is limited.

import { G } from './weather.js';
import { RHO, spline } from './hydro.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const BINS = 6;                                            // lengths of deck on each side, from the stern

// Estimates, shared by every boat
export const SOAK = {
  weir: 1.7,            // broad-crested weir, SI units: flow per metre of rail = weir x depth^1.5
  pile: 0.2,            // share of U^2/2g that the bow wave adds to the height of the sea at the bow
  clear: 1.5,           // seconds for a deck to shed two thirds of its water
  seep: 0.004,          // share of the water crossing the deck that finds a way in through hatches and vents
  shut: 0.04,           // share that still gets past the companionway with the washboards in
  most: 0.12,           // the most water there can be below, as a share of the boat's weight
};

export class Wet {
  constructor(boat) {
    const S = boat.spec, H = S.hull, w = S.wet || {}; this.boat = boat;
    const s0 = boat.hull.s0, half = S.mono ? spline(H.deckHalf) : spline(H.wl), s1 = (S.mono ? H.deckHalf : H.wl).at(-1)[0], ds = (s1 - s0) / BINS, B = S.mono ? Math.max(...H.deckHalf.map((k) => k[1])) : H.c;
    this.s0 = s0; this.s1 = s1; this.ds = ds; this.beam = B; this.floor = S.mono ? -0.25 : -0.1;
    this.edge = [];                                              // the lengths of rail, port side first, each from the stern
    for (const sd of [-1, 1]) for (let k = 0; k < BINS; k++) {
      const s = s0 + (k + 0.5) * ds, f = (k + 0.5) / BINS, b = Math.max(0.05, half(s)), wide = S.mono ? b : 2 * (b * 1.16 + 0.06);
      this.edge.push({ sd, k, s, x: S.mono ? sd * b : sd * H.c, mid: S.mono ? sd * b * 0.5 : sd * H.c, y: H.deck * (S.mono ? 0.96 + 0.22 * clamp(f - 0.45, 0, 1) : 1), area: wide * ds * (S.mono ? 0.7 : 1), f,
        v: 0, over: -H.deck, rise: 0, spray: 0, green: 0 });       // v: water on this piece of deck, m3; over: the sea's height above it, m; spray and green: see below
    }
    // the cockpit: how much it holds, its floor area, the height of the sill into the cabin and how fast it drains
    const area = S.mono ? 0.3 * S.lwl * 0.8 * B : 0.25 * S.lwl * 1.1 * B, deep = S.mono ? (S.lwl < 8 ? Math.min(0.42, H.deck * 0.45) : 0.25) : 0.12;
    this.well = { area, deep, most: area * deep, sill: (w.sill ?? (S.mono ? 0.7 : 0.6)) * deep, drain: w.drain ?? (S.mono ? (S.lwl < 8 ? 25 : 12) : 6), s: S.mono ? 0.2 * S.lwl : 0.16 * S.lwl, v: 0 };
    this.cabin = w.cabin ?? !S.unballasted;                       // false: an open boat with nothing to flood
    this.most = this.cabin ? (SOAK.most * S.displacement) / RHO : 0;
    this.pumps = (w.pump ?? (S.mono ? (S.lwl < 8 ? 0.35 : 1.3) : 2)) / 1000;   // m3/s, about half of what the pumps usually fitted claim
    this.way = [0, H.deck + (S.mono ? 0.3 : 0.5), S.mono ? 0.42 * S.lwl : 0.3 * S.lwl];      // the companionway
    this.hatch = 'crew'; this.pump = true;                       // hatch: 'crew' shuts it when it gets rough, or 'open' or 'shut'
    this._w = { h: 0, hd: 0, u: 0, w: 0 }; this.reset();
  }

  reset() { this.below = 0; this.well.v = 0; this.shut = false; this.rough = 0; this.x = [0, 0]; this.t = 0; this.kg = 0; this.slam = 0; this.came = 0; this.first = true; for (const e of this.edge) Object.assign(e, { v: 0, over: -e.y, rise: 0, spray: 0, green: 0 }); this.F = [0, 0, 0, 0, 0, 0]; }

  get deck() { return this.edge.reduce((t, e) => t + e.v, 0); }

  /** Three physics steps to one of these: it is the dearest part of the sum, and water moves slower than that. */
  step(dt, wx) {
    const b = this.boat; this.t += dt; if (this.t < 0.045) return; dt = this.t; this.t = 0;
    const S = b.spec, v = b.v, w = b.w, R = b.R, kg = S.kg, W = this.well, F = (this.F = [0, 0, 0, 0, 0, 0]), U = Math.max(0, -v[2]), tilt = clamp(-R[3] / Math.max(0.3, R[4]), -2, 2), trim = clamp(-R[5] / Math.max(0.3, R[4]), -1, 1);   // tilt: + low to starboard; trim: + bow up
    const flat = clamp(R[4] * 2 - 0.6, 0, 1), most = (0.1 * b.mass) / dt / this.edge.length; let seep = 0, aboard = 0; this.slam = 0;   // flat: nothing stays on a deck that stands on edge
    for (const e of this.edge) {
      const z = b.lcg - e.s, o = b.toWorld(e.x, e.y - kg, z), wt = wx.water(b.p[0] + o[0], b.p[2] + o[2], this._w), fore = clamp((e.f - 0.55) / 0.35, 0, 1);
      const pile = fore * Math.min(0.35, 0.25 * e.y, (SOAK.pile * U * U) / (2 * G)), over = wt.h + pile - b.p[1] - o[1], rise = this.first ? 0 : (over - e.over) / dt; e.rise += (rise - e.rise) * 0.6; e.over = over;
      // a sea coming aboard
      const deep = clamp(over, 0, 1), room = e.area * (0.05 + Math.min(deep, 0.2)) * flat - e.v, q = deep > 0 ? Math.min(SOAK.weir * Math.pow(deep, 1.5) * this.ds, Math.max(0, room) / dt) : 0;
      e.v += q * dt; aboard += q * dt; seep += q * dt * SOAK.seep; e.green = q;
      if (q > 0) { // it has to be brought up to the boat's speed
        const wb = b.toBody(wt.u, 0, wt.w), k = -Math.min(RHO * q, most), vx = v[0] + w[1] * z - wb[0], vz = v[2] - w[1] * e.x - wb[2]; this._push(F, k * vx, 0, k * vz, e.x, e.y - kg, z);
      }
      // spray: a bow or a side driven fast into rising water, near enough to the rail to be thrown up over it
      const near = clamp(1 - Math.max(0, -over - 0.25 * e.y) / (0.75 * e.y), 0, 1), hit = e.rise > 0.15 ? e.rise * (0.45 + 0.55 * fore) + 0.2 * U * fore : 0, p = Math.pow(clamp((hit - 1) / 2.6, 0, 1), 1.4) * Math.min(1, near * 2.2);
      e.spray += (p - e.spray) * Math.min(1, dt * (p > e.spray ? 20 : 5)); this.slam = Math.max(this.slam, e.spray * (0.4 + 0.6 * fore));
      e.v += e.spray * 0.004 * this.ds * dt;
    }
    this.first = false;
    // where it runs: over the rail, across to the low side, aft or forward, and into the cockpit
    const go = this.edge.map(() => 0), mono = S.mono;
    this.edge.forEach((e, i) => {
      if (e.v <= 1e-7) { e.v = 0; return; }
      const low = e.sd * tilt, off = e.over > 0 ? 1 - Math.exp((-dt / SOAK.clear) * 2 * (1 - flat)) : 1 - Math.exp((-dt / SOAK.clear) * clamp(1 + 2 * low, mono ? 0.35 : 1, 3)); go[i] -= e.v * off;
      if (mono && low < 0) { const a = e.v * clamp(-low * 2.5 * dt, 0, 0.3); go[i] -= a; go[i + (e.sd < 0 ? BINS : -BINS)] += a; }
      const aft = clamp((0.6 + 5 * trim) * dt * 0.8, -0.25, 0.25) * e.v, j = e.k + (aft > 0 ? -1 : 1); go[i] -= Math.abs(aft); if (j >= 0 && j < BINS) go[i + (aft > 0 ? -1 : 1)] += Math.abs(aft);
      if (e.f < 0.42) { const a = Math.min(e.v * 0.25 * dt, Math.max(0, this._holds(tilt) - W.v)); go[i] -= a; W.v += a; }
    });
    this.edge.forEach((e, i) => { e.v = Math.max(0, e.v + go[i]); });

    // the cockpit drains, spills when she heels, and if it is deep enough runs down into the cabin
    W.v = Math.min(W.v, this._holds(tilt)); W.v *= Math.exp(-dt / W.drain); if (W.v < 1e-5) W.v = 0;
    this.rough = Math.max(0, this.rough - dt / 60); if (aboard > 0.004 || W.v > 0.15 * W.most) this.rough = 1;
    this.shut = this.hatch === 'shut' || (this.hatch === 'crew' && this.rough > 0);
    if (this.cabin) {
      const gate = this.shut ? SOAK.shut : 1, lip = W.v / W.area - W.sill; let run = lip > 0 ? SOAK.weir * 0.6 * Math.pow(lip, 1.5) * dt * gate : 0; run = Math.min(run, W.v); W.v -= run;
      const c = this.way, o = b.toWorld(c[0], c[1] - kg, b.lcg - c[2]), under = clamp(wx.water(b.p[0] + o[0], b.p[2] + o[2], this._w).h - b.p[1] - o[1], 0, 0.5), sea = SOAK.weir * 0.6 * Math.pow(under, 1.5) * dt * gate;   // knocked down so far that the sea reaches it
      const before = this.below; this.below = Math.min(this.most, this.below + run + sea + seep * (this.shut ? 1 : 1.5)); this.came = (this.below - before) / dt;
      if (this.pump) this.below = Math.max(0, this.below - this.pumps * dt);
    }
    // its weight. Loose water runs to the low side, the further the shallower it lies
    const slide = (vol, wide, area, was) => { const d = vol / area; return was + (clamp((tilt * wide * wide) / (12 * Math.max(d, 0.01)), -wide * 0.35, wide * 0.35) - was) * Math.min(1, dt / 0.7); };
    const down = (vol, x, y, s) => { const f = -RHO * G * vol; if (vol > 0) this._push(F, f * R[3], f * R[4], f * R[5], x, y - kg, b.lcg - s); };
    const wide = mono ? 0.8 * this.beam : 2 * this.beam * 0.4, cabin = mono ? 1.3 * this.beam : 1.6 * this.beam;
    this.x[0] = slide(W.v, wide, W.area, this.x[0]); this.x[1] = slide(this.below, cabin, cabin * 0.5 * S.lwl, this.x[1]);
    let held = 0; for (const e of this.edge) if (e.over <= 0) { down(e.v, e.mid, e.y, e.s); held += e.v; }      // under the sea's surface it is part of the sea: the hull's buoyancy has counted it
    down(W.v, this.x[0], S.hull.deck - 0.5 * W.deep, W.s); down(this.below, this.x[1], this.floor, b.lcg); this.kg = RHO * (held + W.v + this.below);
  }

  /** The cockpit holds less the more she heels. */
  _holds(tilt) { return this.well.most * clamp(1 - Math.abs(tilt) * 0.9, 0.08, 1) * (this.boat.R[4] > 0 ? 1 : 0); }

  _push(F, fx, fy, fz, x, y, z) { F[0] += fx; F[1] += fy; F[2] += fz; F[3] += y * fz - z * fy; F[4] += z * fx - x * fz; F[5] += x * fy - y * fx; }

  /** Litres in each place, for the menu. */
  get litres() { return { deck: 1000 * this.deck, well: 1000 * this.well.v, below: 1000 * this.below }; }
}
