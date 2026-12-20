// What the crew does when asked to anchor, weigh, or pick up a mooring. Each job works the same helm, engines, sails
// and windlass a person would, a step at a time, and can be broken off at any moment by taking the helm.

import { wrap } from './boat.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const bearing = (dx, dz) => ((Math.atan2(dx, -dz) / DEG) + 360) % 360;

/** The heading a boat lies to when she is held by the bow: into the wind and the stream together, each as hard as it pushes on her. */
export function liesTo(b, wx) {
  const S = b.spec, w = wx.wind(b.p[0], b.p[2], 5, [0, 0, 0]), f = wx.flow || [0, 0], air = 0.5 * 1.2 * 0.7 * (S.windage.front + b.mast.area) * Math.hypot(w[0] + f[0], w[2] + f[1]), sea = 0.5 * 1025 * 0.012 * b.hull.wetted * Math.hypot(f[0], f[1]);
  return bearing(-((w[0] + f[0]) * air + f[0] * sea), -((w[2] + f[1]) * air + f[1] * sea));
}

class Job {
  constructor(crew, wx) { this.crew = crew; this.b = crew.boat; this.wx = wx; this.t = 0; this.step = 0; this.text = ''; this.b.c.helm = 'heading'; this.b.auto.i = 0; this.motor = this.b.spec.engine.kw >= 2; }
  next(n = this.step + 1) { this.step = n; this.t = 0; }
  /** Velocity over the ground, east and south, metres a second. */
  get go() { const b = this.b, v = b.toWorld(...b.v), f = this.wx.flow || [0, 0]; return [v[0] + f[0], v[2] + f[1]]; }
  /** How fast she goes ahead over the ground. */
  get way() { const h = this.b.heading * DEG, [x, z] = this.go; return x * Math.sin(h) - z * Math.cos(h); }
  /** Engines for a speed over the ground. */
  drive(v, most = 0.8, least = -0.6) { const c = this.b.c; if (!this.motor) return; const want = clamp((v - this.way) * 0.9 + 0.12 * v, least, most), t = (this.mean = (this.mean ?? c.throttle[0]) + clamp(want - (this.mean ?? c.throttle[0]), -0.02, 0.02)); c.throttle[0] = c.throttle[1] = t; }
  /** Turn with the engines when she is slow: one ahead, one astern. Only for two of them. err: degrees to go, + to starboard. */
  twist(err) { const b = this.b, c = b.c; if (b.spec.engine.n < 2) return; const k = clamp(err / 45, -1, 1) * clamp(1.5 - Math.abs(b.out.bsp || 0) / 5, 0, 1) * 0.45, t = this.mean || 0; c.throttle[0] = clamp(t + k, -0.8, 0.9); c.throttle[1] = clamp(t - k, -0.8, 0.9); }
  idle() { this.mean = 0; this.b.c.throttle[0] = this.b.c.throttle[1] = 0; }
  stow() { const { crew, b } = this; crew.autoSail = false; crew.want = -1; b.c.mainUp = 0; b.c.reef = 0; }
  get bare() { return this.b.aftUp < 0.15 && this.b.unfurled < 0.1; }
  /** The job is over: the wheel amidships and nobody at it. */
  end(said, level = 0) { const b = this.b; this.idle(); if (b.tackle.held || b.drag.held) { b.c.helm = 'hand'; b.wheel = 0; } this.done = true; this.crew.job = null; this.crew.said = [said, level]; this.crew.saidT = 12; }
}

/** Sails down, head to wind, let go, fall back on the chain, then dig the anchor in with the engines. */
export class Anchor extends Job {
  constructor(crew, wx, scope = 5) { super(crew, wx); this.scope = scope; this.kind = 'anchor'; }
  update(dt) {
    const { b, wx } = this, k = b.tackle, c = b.c; this.t += dt; c.helm = 'heading';
    if (this.step === 0) {
      this.stow(); c.target = liesTo(b, wx); this.text = 'Sails down, rounding up to anchor'; const off = Math.abs(wrap(c.target - b.heading));
      if (this.motor) { this.drive(off > 25 ? 1.2 : this.way > 0.6 ? 0 : 0.15); if (off > 8) this.twist(wrap(c.target - b.heading)); } if ((this.t > 5 && off < 20 && (this.motor ? Math.abs(this.way) : this.way) < 0.45 && this.bare) || (this.t > 75 && Math.abs(this.way) < 1)) { k.drop(k.high + 1.5); this.idle(); this.next(); }
    } else if (this.step === 1) {
      this.text = 'Letting the anchor go'; c.target = liesTo(b, wx); this.drive(-0.25, 0.3, -0.3); if (k.state === 'down' && this.t > 2) { k.free = false; k.want = k.forScope(this.scope); this.next(); }
    } else if (this.step === 2) {
      this.text = `Falling back, ${Math.round(k.out)} of ${Math.round(k.want)} m of chain out`; c.target = liesTo(b, wx); this.drive(-0.45, 0.2, -0.35);
      if (k.out >= k.want - 0.1 && (k.end.taut > 0.15 || this.t > 100)) { this.was = k.dragged; this.next(); }
    } else if (this.step === 3) {
      this.text = 'Digging the anchor in'; c.target = bearing(k.at[0] - b.p[0], k.at[1] - b.p[2]); const p = -clamp((this.t - 2) / 10, 0, 1) * (this.motor ? 0.7 : 0); c.throttle[0] = c.throttle[1] = p;
      if (this.t > 18 && this.mark == null) this.mark = k.dragged; if (this.t > 26) { k.want = Math.max(k.want, k.forScope(this.scope)); const moved = k.dragged - this.mark; this.end(moved < 0.4 ? `Anchored. ${Math.round(k.out)} m of chain in ${k.depth.toFixed(1)} m, and it holds.` : 'The anchor is dragging. Give it more chain, or weigh and try again.', moved < 0.4 ? 0 : 2); }
    }
  }
}

/** Motor gently up to the anchor as the chain comes in, and break it out. */
export class Weigh extends Job {
  constructor(crew, wx) { super(crew, wx); this.kind = 'weigh'; this.b.tackle.haul(); }
  update(dt) {
    const { b, wx } = this, k = b.tackle, c = b.c; this.t += dt; c.helm = 'heading'; this.stow(); k.haul();
    if (k.state === 'stowed') return this.end('Anchor aboard.');
    if (k.state === 'falling') { this.text = 'The anchor is up and coming aboard'; c.target = liesTo(b, wx); this.drive(0); return; }
    const bow = k.bow, dx = k.at[0] - bow[0], dz = k.at[1] - bow[2], far = Math.hypot(dx, dz); this.text = k.stalled ? 'The windlass is straining. Taking the load off with the engines' : `Weighing, ${Math.round(k.out)} m to come`;
    c.target = far > 4 ? bearing(dx, dz) : liesTo(b, wx); this.drive(far > 3 ? clamp(0.03 * far, 0.2, 0.5) : 0, 0.7);
  }
}

/** Under engine to a mooring ball: to a place well downwind of it, round up there, then slowly up to it and take its line aboard. */
export class PickUp extends Job {
  constructor(crew, wx, ball) { super(crew, wx); this.kind = 'pick'; this.ball = ball; this.tries = 0; this.back = 6; this.lay = 0; }
  update(dt) {
    const { b, wx, ball } = this, k = b.tackle, c = b.c, f = wx.flow || [0, 0]; this.t += dt; c.helm = 'heading'; this.stow();
    const head = liesTo(b, wx), up = [Math.sin(head * DEG), -Math.cos(head * DEG)], bow = k.bow, L = b.spec.lwl, dx = ball.at[0] - bow[0], dz = ball.at[1] - bow[2], far = Math.hypot(dx, dz), below = dx * up[0] + dz * up[1], wide = dz * up[0] - dx * up[1];      // below: how far downwind of the ball she is; wide: how far it lies to starboard
    if (canHook(b, ball)) { k.hook(ball); return this.end('Made fast to the mooring.'); }
    let tx = dx, tz = dz, v = 1.2;
    if (this.step === 0) {
      tx -= up[0] * this.back * L; tz -= up[1] * this.back * L; const d = Math.hypot(tx, tz); this.text = this.tries ? 'Missed it. Going round again' : `Motoring to the mooring, ${Math.round(far)} m`; v = clamp(0.05 * (d - L) + 0.9, 1.3, Math.min(3.2, 0.9 * Math.sqrt(L)));
      if (d < 1.2 * L || (below > 2.5 * L && below < (this.back + 1) * L && Math.abs(wide) < 0.5 * below && this.way < 2.2)) this.next();
    } else if (this.step === 1) { // round up
      this.text = `Rounding up below the ball, ${Math.round(far)} m`; tx = up[0]; tz = up[1]; if (Math.abs(wrap(head - b.heading)) < 25) this.next(); if (this.t > 60 || below < 1.5 * L) this.miss();
    } else { // along the line up to it, pointing at a place on that line not too far ahead
      this.text = `Coming up to the ball, ${Math.round(far)} m`; v = clamp(0.04 * far + 0.35, 0.45, 1.6); const ahead = Math.min(below + 0.7 * L, 3.5 * L); tx = up[0] * ahead - up[1] * wide; tz = up[1] * ahead + up[0] * wide;
      if (below < -0.8 || this.t > 150) { if (++this.tries > 3) return this.end('Missed the mooring. Try it yourself, or wait for less wind.', 1); this.back += 1; this.next(0); }
    }
    // go straight there over the ground: lay off for what the wind and stream do to her
    const d = Math.hypot(tx, tz) || 1, g = this.go, side = (g[0] * tz - g[1] * tx) / d, aim = bearing((tx / d) * v - f[0], (tz / d) * v - f[1]), turn = wrap(aim - b.heading); if (Math.abs(turn) < 25 && this.step !== 1) this.lay = clamp(this.lay + side * dt * 0.6, -15, 15); else if (this.step === 1) this.lay = 0;
    c.target = (aim + this.lay + (Math.abs(turn) < 40 ? clamp(side * 5, -8, 8) : 0) + 360) % 360; const off = wrap(c.target - b.heading); this.drive(Math.abs(off) > 60 ? Math.min(v, 1.2) : v); this.twist(off);
  }
  miss() { this.back += 1; this.next(0); }
}

/** Near enough to a ball, and slow enough over the ground, to catch its line with a boathook at the bow. */
export function canHook(b, ball) {
  if (!b.tackle.stowed) return false; const p = b.tackle.bow, s = b.out.sog ?? 9; return Math.hypot(ball.at[0] - p[0], ball.at[1] - p[2]) < 2.6 + 0.12 * b.spec.lwl && s < 2.2;
}

/** Put out a drogue, running before the wind, or a sea anchor, stopped head to wind. Bare poles for both. */
export class Stream extends Job {
  constructor(crew, wx, kind) { super(crew, wx); this.kind = kind; if (kind === 'drogue') { const b = this.b; b.c.helm = 'wind'; b.c.target = (b.out.twa < 0 ? -1 : 1) * 165; } }
  update(dt) {
    const { b, wx } = this, D = b.drag, c = b.c; this.t += dt; this.stow();
    if (this.kind === 'drogue') {
      if (this.step === 0) { this.text = 'Sails down, running off to stream the drogue'; if ((Math.abs(b.out.twa) > 135 && this.bare) || this.t > 90) { const no = D.stream('drogue'); if (no) return this.end(no, 1); this.next(); } } else {
        if (D.stowed) return this.end('The drogue is aboard.'); this.text = `Streaming the drogue, ${Math.round(D.out)} of ${Math.round(D.want)} m of line out`; if (D.set || (D.out >= D.want - 0.1 && this.t > 120)) this.end(`The drogue has taken hold: ${b.out.bsp.toFixed(1)} kn.`);
      }
      return;
    }
    c.helm = 'heading'; c.target = liesTo(b, wx); const off = Math.abs(wrap(c.target - b.heading));
    if (this.step === 0) {
      this.text = 'Sails down, rounding up to set the sea anchor'; if (this.motor) { this.drive(off > 25 ? 1.4 : this.way > 0.6 ? 0 : 0.2, 1); if (off > 8) this.twist(wrap(c.target - b.heading)); }
      if ((this.t > 5 && off < 30 && this.way < 0.6 && this.bare) || (this.t > 60 && this.bare)) { const no = D.stream('chute'); if (no) return this.end(no, 1); this.idle(); this.next(); }
    } else {
      if (D.stowed) return this.end('The sea anchor is aboard.'); this.text = `Falling back on the sea anchor, ${Math.round(D.out)} of ${Math.round(D.want)} m of line out`; this.drive(D.taut > 0.2 ? 0 : -1.1, 0.4, -0.7);
      if (D.set || this.t > 240) this.end('The sea anchor has filled, and holds her head to the seas.');
    }
  }
}

/** Get it in again: the drogue on the winches, the sea anchor by its trip line, motoring gently up to it. */
export class Recover extends Job {
  constructor(crew, wx) { super(crew, wx); const b = this.b; this.kind = 'recover'; this.bow = b.drag.held; b.drag.recover(); if (!this.bow) { b.c.helm = 'wind'; b.c.target = (b.out.twa < 0 ? -1 : 1) * 165; } }
  update(dt) {
    const { b, wx } = this, D = b.drag; this.t += dt; if (D.stowed) return this.end(`The ${this.bow ? 'sea anchor' : 'drogue'} is aboard.`); D.recover();
    this.text = D.stalled ? 'It is pulling too hard to winch in. Waiting for a lull' : `Getting the ${this.bow ? 'sea anchor' : 'drogue'} in, ${Math.round(D.out)} m to come`;
    if (this.bow) { b.c.helm = 'heading'; b.c.target = liesTo(b, wx); this.drive(0.5, 0.6); }
  }
}
