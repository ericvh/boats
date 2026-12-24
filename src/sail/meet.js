// Sailing together, where boats touch. Each frame this keeps the other boats' hulls out of this one's (bump.js),
// and when two touch, one browser of the two (the lower number, unless nobody is at her helm) says who was in the
// wrong (rules.js) and tells the room, so that both boats hear the same call. No graphics here.

import { outlineOf, onWater, overlap, knock, DAMAGE } from './bump.js';
import { Watch } from './rules.js';
import { POSE, LATE, AWAY, STATE, poseWorld, poseState, poseAt, poseTurn, poseSpeed } from './net.js';

const NEAR = 250;      // metres: boats nearer than this are watched
const LOOK = 0.2;      // seconds between looks at how two boats lie
const APART = 5;       // seconds apart before another touch is another incident
const DEG = Math.PI / 180;

/** As much of a Boat as onWater needs, for one known only by her pose. */
class Seat {
  constructor() { this.p = [0, 0, 0]; this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.lcg = 0; this.spec = { kg: 0 }; }
  set(at, [x, y, z, w], v, lead, hull) {
    this.p[0] = at[0] + v[0] * lead; this.p[1] = at[1]; this.p[2] = at[2] + v[2] * lead; this.lcg = hull.lcg; this.spec.kg = hull.kg;
    this.R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
    return this;
  }
  toWorld(x, y, z) { const R = this.R; return [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z]; }
  get heading() { return ((Math.atan2(-this.R[2], this.R[8]) / DEG) % 360 + 360) % 360; }
}
const flagsOf = (o, s) => { for (const k in STATE) o[k] = !!(s & STATE[k]); return o; };

export class Meet {
  /** app: { boat }; net: the line to the others (net.js). mark(id): the mark this boat and that one are both sailing for, as rules.js wants it, or null. */
  constructor(app, net) { Object.assign(this, { app, net, pairs: new Map(), events: [], f: new Float32Array(POSE), seat: new Seat(), me: { shape: [] }, own: { port: false, tacking: false, id: '' }, clock: 0, since: 0, calls: new Map(), mark: () => null }); }
  clear() { this.pairs.clear(); this.calls.clear(); }

  /** How this boat stands under the rules: bits of STATE for her pose. up: her close-hauled angle in this wind, degrees. */
  stand(b, race, up = 45) {
    const M = this.own, twa = b.out.twa, a = Math.abs(twa); let port = M.port;
    if (a > 150 && Math.abs(b.boom) > 15) port = b.boom > 0; else if (a > 4) port = twa < 0;      // by the lee, the side her mainsail lies; head to wind, as she was
    if (port !== M.port && a < 90) M.tacking = true; if (a >= Math.min(up - 3, 60)) M.tacking = false; M.port = port;      // from head to wind until she is close-hauled (13)
    return (port ? STATE.port : 0) + (M.tacking ? STATE.tacking : 0) + (race?.turning ? STATE.turning : 0) + (race?.back ? STATE.back : 0) + (b.out.bsp < -0.5 ? STATE.astern : 0) + (race?.racing ? STATE.racing : 0);
  }
  /** This boat, as rules.js sees one. */
  _mine(b, state) {
    const M = this.me, v = b.toWorld(...b.v); if (this.own.id !== b.id) { this.own.id = b.id; this.outline = outlineOf(b.spec, b.hull); }
    flagsOf(M, state); Object.assign(M, { id: this.net.id, x: b.p[0], z: b.p[2], h: b.heading, vx: v[0], vz: v[2], len: b.spec.lwl * 1.04, capsized: !!b.capsized, fast: !!(b.aground || b.tackle?.held), away: false }); onWater(b, this.outline, M.shape);
    return M;
  }
  /** Another boat, from her pose: where she is now (a pose is drawn a little late; she is run on to make it up). */
  _other(o, p, f) {
    const H = p.me.hull, away = p.age > AWAY, v = poseSpeed(f), S = this.seat.set(poseAt(f), poseTurn(f), v, away ? 0 : LATE, H);
    if (o.who !== p.me) { o.who = p.me; o.outline = outlineOf({ lwl: p.me.lwl, mono: p.me.mono, hull: { c: H.c } }, { bMax: H.b, half: H.b }); }
    flagsOf(o, poseState(f)); Object.assign(o, { id: p.id, x: S.p[0], z: S.p[2], h: S.heading, vx: away ? 0 : v[0], vz: away ? 0 : v[2], len: p.me.lwl * 1.04, away, mass: away || o.fast ? 1e12 : H.mass }); onWater(S, o.outline, o.shape);
    return o;
  }

  /** Each frame, once this boat has been stepped. tag: the chart she is on, as a pose carries it; state: from stand(). */
  update(dt, tag, state) {
    const { net, app, f, pairs } = this, b = app.boat; if (!net.id) return this.clear();
    const me = this._mine(b, state); this.clock += dt; const look = (this.since += dt) >= LOOK; if (look) this.since = 0;
    for (const id of pairs.keys()) if (!net.peers.has(id)) pairs.delete(id);
    for (const p of net.peers.values()) {
      const near = p.me && net.sample(p, f) && poseWorld(f) === tag && Math.hypot(f[1] - me.x, f[3] - me.z) < NEAR; if (!near) { pairs.delete(p.id); continue; }
      let P = pairs.get(p.id); if (!P) pairs.set(p.id, (P = { watch: new Watch(), o: { shape: [] }, touching: false, apart: 99 }));
      const o = this._other(P.o, p, f), judge = (P.judge = net.id < p.id || o.away), far = Math.hypot(o.x - me.x, o.z - me.z);
      if (judge && look) P.watch.see(this.clock, me, o, this.mark(p.id));
      const hit = far < (me.len + o.len) * 0.8 ? overlap(me.shape, o.shape) : null; if (!hit) { P.touching = false; P.apart += dt; continue; }
      const closing = knock(b, hit, o), fresh = !P.touching && P.apart > APART; P.touching = true; P.apart = 0; if (!fresh) continue;
      this.events.push({ is: 'bump', id: p.id, closing });
      if (!judge) net.say({ k: 'touch', to: p.id, v: Math.round(closing * 100) / 100 }); else { P.watch.see(this.clock, me, o, this.mark(p.id)); this._call(P, me, o, closing); }
    }
  }
  _call(P, me, o, closing) { const last = this.calls.get(Math.min(me.id, o.id) * 16 + Math.max(me.id, o.id)); if (last != null && this.clock - last < APART) return; const v = P.watch.judge(this.clock, me, o), m = { k: 'hit', a: me.id, b: o.id, wrong: v.wrong, rule: v.rule, damage: closing > DAMAGE ? 1 : 0 }; this.net.say(m); this._heard(m); }
  _heard(m) { const key = Math.min(m.a, m.b) * 16 + Math.max(m.a, m.b), last = this.calls.get(key); if (last != null && this.clock - last < APART) return; this.calls.set(key, this.clock); this.events.push({ is: 'hit', a: m.a, b: m.b, wrong: m.wrong, rule: m.rule, damage: !!m.damage }); }

  /** What another boat says: that she has touched this one (which this one may not have seen), or the call on a touch. */
  hear(id, m) {
    const ok = (n) => Number.isInteger(n) && n > 0 && n <= 16;
    if (m.k === 'touch' && m.to === this.net.id) { const P = this.pairs.get(id); if (P?.judge && this.me.id) { P.watch.see(this.clock, this.me, P.o, this.mark(id)); this._call(P, this.me, P.o, Number.isFinite(m.v) ? Math.max(0, m.v) : 0); } }
    else if (m.k === 'hit' && m.a === id && ok(m.b) && m.b !== id && (m.wrong === 0 || m.wrong === m.a || m.wrong === m.b)) this._heard({ a: m.a, b: m.b, wrong: m.wrong, rule: typeof m.rule === 'string' ? m.rule.slice(0, 6) : '', damage: m.damage ? 1 : 0 });
  }
}
