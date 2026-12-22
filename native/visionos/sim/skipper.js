// Who sails the other boats in the native app: a helmsman for a Boat and Crew from src/sail. The physics, the sails and
// the trim are the boat's own; this only says where to steer. Twice a second it picks a course for where she wants to
// go (round the race, or about on the water near you), then alters it for the boats she must keep clear of.

import { wrap } from '../../../src/sail/boat.js';
import { KN } from '../../../src/sail/weather.js';
import { bestAngles, polarSpeed } from '../../../src/sail/crew.js';
import { keepClear } from '../../../src/sail/rules.js';

const DEG = Math.PI / 180;
export const THINK = 0.5;      // seconds between looks round
const AHEAD = 25;              // seconds ahead that she looks for a boat in her way
const TURN = 9;                // degrees a second that she turns, about
const LATE = 12;               // seconds from a collision at which even the boat with right of way does something about it (14)
const SWERVE = [0, 8, -8, 16, -16, 25, -25, 35, -35, 48, -48, 62, -62, 80, -80, 100, -100];      // degrees off her course she will think of
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const bearing = (p, q) => Math.atan2(q[0] - p[0], -(q[1] - p[1])) / DEG, dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

/** Something at (x, z) from her, moving at (vx, vz) as she sees it: how near it comes in the next `most` seconds, and when. */
function closest(x, z, vx, vz, most) { const vv = vx * vx + vz * vz, t = vv > 1e-3 ? clamp(-(x * vx + z * vz) / vv, 0, most) : 0; return { t, gap: Math.hypot(x + vx * t, z + vz * t) }; }

const angles = new Map();
/** bestAngles for the nearest knot of wind, kept: it searches the polars, which takes a while without a JIT. */
function best(id, tws) { const k = `${id} ${Math.round(tws)}`; let a = angles.get(k); if (!a) angles.set(k, (a = bestAngles(id, Math.max(3, Math.round(tws))))); return a; }

export class Skipper {
  /** i: which of the other boats she is, from 0; n: how many there are; random: 0..1, for the ways skippers differ. */
  constructor(boat, crew, i, n, random) {
    Object.assign(this, { boat, crew, i, n, random, about: 0, held: null, to: null, leg: -2, via: [], calm: 0, plan: '', turnFor: 0, spin: 0 });
    this.lay = 6 + 22 * random();       // degrees short of the layline at which she tacks for a mark: some go right out to it, some tack up the middle
    this.late = 1 + 5 * random();       // seconds she means to be behind the starting signal
  }
  /** Without the speed to carry her through a tack: she would stop head to wind. */
  get slow() { const o = this.boat.out; return o.bsp < 0.55 * polarSpeed(this.boat.polar, Math.max(3, o.tws), Math.max(this.angles.up, Math.abs(o.twa))); }
  /** Her best angles to windward and downwind in the wind she has. */
  get angles() { return best(this.boat.polar, this.boat.out.tws); }

  /**
   * Look round and steer. me: this boat as rules.js sees one, with vx, vz (m/s), which is told in `to` the course she is turning on to; others: the rest of them; posts: what lies still
   * in the water, [[x, z, radius], ...]; race: her own Race, or null; home: [x, z], where to stay near when not racing.
   */
  think(me, others, posts, race, home) {
    const b = this.boat; if (b.capsized) return; this.calm -= THINK;
    if (race?.penalty && !race.code && race.t >= 0) { if (this._turns(race, me, others)) return; } else this.turnFor = this.spin = 0;
    if (this.about) {      // once begun, a tack is finished
      const a = wrap(b.out.twd - this.held), t = b.out.twa; if ((this.about -= THINK) > 0 && !(Math.sign(t) === Math.sign(a) && Math.abs(t) > this.angles.up - 8)) return this._steer(this.held); this.about = 0;
    }
    const H = race?.on ? (race.over || race.code ? this._wait(race.course) : this._race(race)) : this._cruise(home);
    this.held = this._clear(H, me, others, posts); const a = wrap(b.out.twd - this.held), t = b.out.twa; if (Math.sign(a) !== Math.sign(t) && Math.abs(a) < 100 && Math.abs(t) < 100) this.about = 16;
    me.to = this.held; this._steer(this.held);
  }

  // ------------------------------------------------------------- where she wants to go

  /** The course to steer for a point: straight there, or on her best angle where it lies too close to the wind or too far off it. */
  _toward(q) {
    const b = this.boat, twd = b.out.twd, w = wrap(twd - bearing([b.p[0], b.p[2]], q)), tack = Math.sign(b.out.twa) || 1, { up, down } = this.angles, a = Math.abs(w);
    const on = (ang, round) => { let side = tack; if (this.calm <= 0 && !(ang < 90 && this.slow) && Math.sign(w) !== tack && round) { side = -tack; this.calm = 14; } else if (this.calm > 0 && this.side) side = this.side; this.side = side; return twd - side * ang; };
    if (a < up) return on(up, a > up - this.lay); if (a > down) return on(down, a < down + this.lay * 0.8);
    this.side = Math.sign(w); return twd - w;
  }

  /** Not racing: from one place to another in the water round you. */
  _cruise(home) {
    const b = this.boat, p = [b.p[0], b.p[2]];
    if (!this.to || dist(p, this.to) < 30 || dist(home, this.to) > 420) { const a = this.random() * 2 * Math.PI, r = 110 + 170 * this.random(); this.to = [home[0] + Math.cos(a) * r, home[1] + Math.sin(a) * r]; }
    return this._toward(this.to);
  }

  /** Finished, or out of the race: to and fro well to the right of the line, in a row of her own, away from the boats still racing. */
  _wait(C) {
    const b = this.boat, u = -110 - 55 * this.i, near = C.half + 140, o = [b.p[0] - C.mid[0], b.p[2] - C.mid[1]], r = o[0] * C.right[0] + o[1] * C.right[1]; if (this.out ? r > near + 130 : r < near) this.out = !this.out;
    const e = this.out ? near + 160 : near - 30; return this._toward([C.mid[0] + C.up[0] * u + C.right[0] * e, C.mid[1] + C.up[1] * u + C.right[1] * e]);
  }

  /** Racing: up to the line, round the marks and home, as tests/race.check.js sails it. */
  _race(R) {
    const b = this.boat, C = R.course, L = b.spec.lwl, p = [b.p[0], b.p[2]], at = (u, r) => [C.mid[0] + C.up[0] * u + C.right[0] * r, C.mid[1] + C.up[1] * u + C.right[1] * r];
    const o = [p[0] - C.mid[0], p[1] - C.mid[1]], u = o[0] * C.up[0] + o[1] * C.up[1], r = o[0] * C.right[0] + o[1] * C.right[1], sd = Math.sign(r) || 1, away = C.half + 40 + L * 2;
    if (R.next !== this.leg) { this.leg = R.next; this.plan = ''; this.via = this._leg(R, at, L); }
    if (!R.started) return this._start(R, u, r, at, sd, away);
    const near = Math.max(14, L); while (this.via.length > 1 && dist(this.via[0], p) < near) this.via.shift();
    if (this.leg < C.legs.length && this.via.length === 1 && dist(this.via[0], p) < near) this.via = this._leg(R, at, L);      // past the mark, but not round it: round again
    if (this.leg === C.legs.length && this.via.length === 1 && C.fin * u < -L) this.via = [at(u - 5, sd * away), at(60, sd * away), at(60, 0), at(-60, 0)];      // missed the line: round again
    return this._toward(this.via[0]);
  }
  /** The points she sails by on this leg: round the next mark, or across the line. */
  _leg(R, at, L) {
    const C = R.course, k = R.next; if (k < 0) return []; const lane = this._lane(C); if (k >= C.legs.length) return [at(45 + L, lane * 0.6), at(-60 - 2 * L, lane * 0.6)];
    const M = C.path[k + 1], unit = (q) => { const l = dist(q, M) || 1; return [(q[0] - M[0]) / l, (q[1] - M[1]) / l]; }, x = unit(C.path[k]), y = unit(C.path[k + 2]), l = Math.hypot(x[0] + y[0], x[1] + y[1]) || 1, d = [-(x[0] + y[0]) / l, -(x[1] + y[1]) / l];
    const s = C.sides[k] === 's' ? -1 : 1, r = [-d[1] * s, d[0] * s], off = Math.max(20, L * 1.7), q = (f, g) => [M[0] + d[0] * f * off + r[0] * g * off, M[1] + d[1] * f * off + r[1] * g * off]; return [q(0.1, 1), q(1, 0.3), q(0.6, -1)];
  }
  /** Where along the line she means to start, metres right of its middle: each has a place of her own. */
  _lane(C) { return (C.half - Math.min(C.half * 0.4, this.boat.spec.lwl * 1.2)) * (this.n > 1 ? (2 * this.i) / (this.n - 1) - 1 : 0) * 0.92; }

  /** Before the start she reaches to and fro behind the line, in a row of her own, then goes for it on starboard tack when the time that is left is the time it takes. */
  _start(R, u, r, at, sd, away) {
    const C = R.course, b = this.boat, { up } = this.angles, tws = Math.max(3, b.out.tws), v = Math.max(0.6, polarSpeed(b.polar, tws, up) * KN * 0.88), vmg = v * Math.cos(up * DEG), L = b.spec.lwl, clearOf = u + L * 0.6;
    if (R.t > 0 && u > -L * 0.6 && (!R.ready || u > L)) this.plan = 'back';
    if (this.plan === 'back') {      // over early, or on the wrong side: round the nearer end, and start again
      if (u < -L * 2.5) this.plan = 'go'; else return this._toward(Math.abs(r) < C.half + L ? at(u + 4, sd * away) : at(-L * 4, sd * away));
    }
    const row = -(55 + L * 2 + (this.i % 3) * (12 + L)), lane = this._lane(C), side = Math.abs(row) * Math.tan(up * DEG), tack = Math.sign(b.out.twa) || 1, wait = lane + side, need = Math.max(0, -clearOf) / vmg + 5;
    if (this.plan !== 'go' && -R.t < need - this.late && u < -L && (Math.abs(r - (lane - u * Math.tan(up * DEG))) < 45 || R.t > 0)) this.plan = 'go';
    if (this.plan === 'go') {
      if (R.t < 0 && u > -L * 2.2 && -clearOf / vmg < -R.t - 1) return b.out.twd - 95;      // too soon: along the line till the signal
      const meet = r + u * Math.tan(up * DEG);      // metres right of the middle: where starboard tack from here crosses it
      if (meet > -C.half + 8 && meet < C.half - 8) { this.side = 1; return b.out.twd - (tack < 0 && this.slow ? -up : up); }
      return this._toward(at(-50, lane + 50 * Math.tan(up * DEG)));
    }
    const end = this.out ? wait + 30 : wait - 25; if (Math.abs(r - end) < 14 || (this.out ? r > end : r < end)) this.out = !this.out;
    return this._toward(at(row, this.out ? wait + 30 : wait - 25));
  }

  // ------------------------------------------------------------- the others

  /** Her course altered, no more than she need, to pass clear of the boats and marks in her way. */
  _clear(H, me, others, posts) {
    const b = this.boat, tws = Math.max(3, b.out.tws), twd = b.out.twd, { up } = this.angles, near = [];
    for (const o of others) {
      const d = Math.hypot(o.x - me.x, o.z - me.z), L = me.len + o.len; if (d > 60 + 6 * L) continue;
      const over = Math.min(1, Math.abs(wrap(o.h - me.h)) / 60); let vx = o.vx, vz = o.vz;
      if (o.to != null && Math.abs(wrap(o.to - o.h)) > 12) { const v = 0.6 * Math.hypot(vx, vz); vx = Math.sin(o.to * DEG) * v; vz = -Math.cos(o.to * DEG) * v; }      // the other skippers call out where they are turning to; you are only watched
      near.push({ x: o.x - me.x, z: o.z - me.z, vx, vz, need: (0.36 + 0.34 * over) * L + 3 + 2 * over, mine: keepClear(me, o).keep !== o.id || o.turning || o.tacking || Math.hypot(o.vx, o.vz) < 0.8 });      // two on the same course can lie closer than two that cross
    }
    for (const [x, z, r] of posts) if (Math.hypot(x - me.x, z - me.z) < 90) near.push({ x: x - me.x, z: z - me.z, vx: 0, vz: 0, need: r + me.len * 0.3 + 1.5, mine: true });
    if (!near.length) return H;
    let pick = H, least = Infinity; const slow = this.slow, now = Math.hypot(me.vx, me.vz), tack = Math.sign(b.out.twa) || 1;
    for (const d of [...SWERVE, null]) {
      const h = d == null ? twd + tack * up : H + d, a = wrap(twd - h); if (d !== 0 && Math.abs(a) < up - 3) continue;
      const v = 0.5 * now + 0.5 * polarSpeed(b.polar, tws, Math.max(up - 3, Math.abs(a))) * KN, vx = Math.sin(h * DEG) * v, vz = -Math.cos(h * DEG) * v; let cost = d == null ? 20 : Math.abs(d); if (d !== 0 && Math.sign(a) !== tack) cost += 25;
      const round = Math.sign(a) !== Math.sign(wrap(twd - me.h)), through = round && Math.abs(a) < 100 && Math.abs(wrap(twd - me.h)) < 100, carry = through ? 11 : Math.min(9, (Math.abs(wrap(h - me.h)) / TURN) * 0.5), k = through ? 0.45 : 1, on = through ? 0.5 : 1;      // seconds she carries on much as she was while she turns; a tack takes longer, and costs her speed
      if (through && slow) cost += 90;
      for (const o of near) {
        const early = closest(o.x, o.z, o.vx - me.vx * on, o.vz - me.vz * on, carry), late = closest(o.x + (o.vx - me.vx * on) * carry, o.z + (o.vz - me.vz * on) * carry, o.vx - vx * k, o.vz - vz * k, AHEAD), first = early.gap < late.gap, gap = first ? early.gap : late.gap, t = first ? early.t : carry + late.t;
        const mine = o.mine || through, need = through ? o.need * 1.35 : o.need; if (gap >= need || (!mine && t > LATE)) continue; cost += ((need - gap) / need) * (mine ? 320 : 160) / (1 + t / 14);
      }
      if (cost < least - 1e-6) { least = cost; pick = h; }
    }
    return pick;
  }

  /** Two turns, or one: once there is room, helm hard over and round until the race says they are done. True while she is at it; until then she sails on. */
  _turns(R, me, others) {
    const b = this.boat, t = b.out.twa; this.turnFor += THINK;
    if (!this.spin) {
      const room = this.turnFor > 90 || others.every((o) => { const L = (me.len + o.len) / 2; return closest(o.x - me.x, o.z - me.z, o.vx - me.vx * 0.3, o.vz - me.vz * 0.3, 15).gap > 1.7 * L; }); if (!room || this.slow) return false;
      this.spin = R.penalty.way || (t > 0 ? -1 : 1);      // the gybe first, so that she comes up to the tack with speed on
    }
    me.to = null; if (this.spin * t > 0 && Math.abs(t) > 45 && Math.abs(t) < 110 && this.slow) this._steer(b.out.twd - Math.sign(t) * 68); else this._swing(this.spin);      // coming up to the wind: some way on her first
    return true;
  }

  // ------------------------------------------------------------- the helm

  /** Helm hard over, to turn right (1) or left (-1). Going astern, the rudder works the other way. */
  _swing(way) { const b = this.boat; if (b.c.helm !== 'hand') this.crew.hand(); b.wheel = b.out.bsp < -0.1 ? -way : way; }

  /** Steer a course: on the wind by the wind, so that she follows its shifts; otherwise by the compass. */
  _steer(H) {
    const b = this.boat, c = b.c; if (Math.abs(b.out.twa) < 32 && b.out.bsp < 0.4) return this._swing(Math.sign(wrap(H - b.heading)) || 1);      // stopped head to wind
    const w = wrap(b.out.twd - H), a = Math.abs(w), { up, down } = this.angles, by = Math.abs(a - up) < 3 ? up : Math.abs(a - down) < 3 ? down : 0;
    if (by) { const t = Math.sign(w) * by; if (c.helm !== 'wind' || Math.abs(c.target - t) > 1.5) { if (c.helm !== 'wind' || Math.sign(c.target) !== Math.sign(t)) b.auto.i = 0; c.helm = 'wind'; c.target = t; } }
    else { if (c.helm !== 'heading') b.auto.i = 0; c.helm = 'heading'; c.target = ((H % 360) + 360) % 360; }
  }
}
