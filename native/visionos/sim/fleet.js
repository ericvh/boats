// The other boats in the native app, and racing them. On the web page the others are other people's boats, each sailed
// and judged in its own browser; here they are sailed by skipper.js in the same wind and on the same water as yours,
// each a Boat and Crew from src/sail with a Race of her own (race.js) that has taken the course yours laid. Who must keep clear
// and who was in the wrong comes from rules.js, and what a knock does from bump.js, as in sail/meet.js.
// No graphics here: Fleet.swift draws the boats and Marks.swift what the committee has put out, from what view() gives.

import { SAILING, fitted } from '../../../src/sail/specs.js';
import { Boat } from '../../../src/sail/boat.js';
import { KN } from '../../../src/sail/weather.js';
import { Crew, bestAngles } from '../../../src/sail/crew.js';
import { Race, CARD, BEATS, STARTS, PREPS, PREP_MEANS, SIGNAL_BOAT, standings } from '../../../src/sail/race.js';
import { ratingOf } from '../../../src/sail/phrf.js';
import { Meet } from '../../../src/sail/meet.js';
import { STATE } from '../../../src/sail/net.js';
import { Watch, WHY } from '../../../src/sail/rules.js';
import { outlineOf, onWater, overlap, knock, DAMAGE } from '../../../src/sail/bump.js';
import { Skipper, THINK } from './skipper.js';

const DEG = Math.PI / 180, DEEP = 40, NEAR = 250, LOOK = 0.2, APART = 5;      // metres of water; metres and seconds as in sail/meet.js
export const MOST = 5;
const NAMES = ['Kestrel', 'Petrel', 'Avocet', 'Gannet', 'Curlew'];
/** The committee's flags, in the order view() gives how far up each is. */
export const FLAGS = ['orange', 'blue', 'black', 'P', 'I', 'U', 'X', 'N', 'AP', 'class'];

/** The race cards, for the app's pickers: [[key, name], ...] of each. */
export const choices = () => ({
  cards: Object.entries(CARD).map(([k, c]) => [k, c.name]), beats: Object.entries(BEATS).map(([k, [name, nm]]) => [k, `${name}, ${nm} NM`]),
  starts: Object.entries(STARTS).map(([k, s]) => [k, s.name]), preps: Object.entries(PREPS).map(([k, name]) => [k, name, PREP_MEANS[k]]),
});

/** One boat on the water as this file keeps her: hers to sail (yours has no skipper), her race, and how she stands under the rules. */
class Entry {
  constructor(id, name, boat, crew) {
    Object.assign(this, { id, name, boat, crew, race: new Race(() => DEEP), stand: new Meet({}, null), outline: outlineOf(boat.spec, boat.hull), skipper: null });
    this.me = { id, len: boat.spec.lwl * 1.04, shape: [], away: false, x: 0, z: 0, h: 0, vx: 0, vz: 0 }; this.see();
  }
  /** As rules.js sees her now (sail/meet.js _mine). */
  see() {
    const b = this.boat, M = this.me, v = b.toWorld(...b.v), bits = this.stand.stand(b, this.race, this.up ?? 45); for (const k in STATE) M[k] = !!(bits & STATE[k]);
    M.x = b.p[0]; M.z = b.p[2]; M.h = b.heading; M.vx = v[0]; M.vz = v[2]; M.capsized = !!b.capsized; M.fast = !!b.aground; onWater(b, this.outline, M.shape); return M;
  }
}

export class Fleet {
  /** boat, crew: yours; wx: the weather all of them have. random: 0..1. */
  constructor(boat, crew, wx, random = Math.random) {
    Object.assign(this, { wx, random, room: null, mine: new Entry(1, 'You', boat, crew), others: [], pairs: new Map(), events: [], clock: 0, look: 0, now: 0, up: Object.fromEntries(FLAGS.map((f) => [f, 0])), ride: [0, 0, 0], _w: {}, _v: [] });
    this.mine.race.depthAt = (x, z) => (wx.bed ? -wx.bed(x, z) : DEEP);      // sailing together there are islands
  }
  get race() { return this.mine.race; }
  get all() { return [this.mine, ...this.others]; }

  // ------------------------------------------------------------- the boats

  /** Sailing with other people (together.js), or null. */
  get people() { return this.room?.on ? this.room : null; }
  /** Put n other boats in the water near you: boats like yours, or (mixed) those of `ids` nearest her in size, one hull or two as she has. A race that is on is taken away. */
  muster(n, mixed, ids) {
    if (this.people) return; this.stop(); this.pairs.clear(); const me = this.mine.boat, like = ids.filter((id) => SAILING[id] && !!SAILING[id].mono === !!me.spec.mono).sort((a, b) => Math.abs(SAILING[a].lwl - me.spec.lwl) - Math.abs(SAILING[b].lwl - me.spec.lwl));
    const count = Math.max(0, Math.min(MOST, Math.round(n))), hulls = new Map([[me.polar, me.hull]]), f = this.wx.from * DEG;
    this.others = Array.from({ length: count }, (_, i) => {
      const id = mixed && like.length ? like[i % like.length] : me.id, spec = fitted(id, {}), b = new Boat(id, spec, { hull: hulls.get(spec.polar || id) }), crew = new Crew(b), e = new Entry(i + 2, NAMES[i], b, crew); hulls.set(b.polar, b.hull);
      const side = [1, -1, 2, -2, 3][i] * 45, back = 50 + 15 * (i % 2);      // in a line across the wind, a little to leeward of you (sail/app.js apart)
      b.reset({ x: me.p[0] + Math.cos(f) * side - Math.sin(f) * back, z: me.p[2] + Math.sin(f) * side + Math.cos(f) * back, heading: me.heading, speed: 3 }); b._instruments(this.wx.wind(b.p[0], b.p[2], 10, [0, 0, 0]), { u: 0, w: 0 }, 0);
      crew.prepare(this.wx.tws / KN); crew.holdWind(60); e.skipper = new Skipper(b, crew, i, count, this.random); e.due = (THINK * i) / Math.max(1, count); e.see(); return e;
    });
  }

  /** Move the others on by dt, judge the races and keep the hulls apart. Yours has been stepped already. */
  step(dt) {
    const { wx } = this; this.clock += dt; this.mine.up = bestUp(this.mine.boat);
    const bed = wx.bed; if (!this.people) wx.bed = null;      // the skippers know nothing of rocks and shoals, so the ground lets them by
    for (const e of this.others) {
      if ((e.due -= dt) <= 0) { e.due += THINK; e.up = bestUp(e.boat); const o = this.all.filter((q) => q !== e).map((q) => q.me); e.skipper.think(e.me, o, this._posts(e), e.race, [this.mine.boat.p[0], this.mine.boat.p[2]]); }
      e.crew.update(dt); e.boat.step(dt, wx);
    }
    if (bed) wx.bed = bed;
    this._judge(dt); this._meet(dt); this._committee(dt);
  }
  /** What stands in the water that she may not touch: the ends of the line and the marks, each [x, z, radius]. */
  _posts(e) { const C = e.race.on && e.race.course; return C ? [[...C.pin, 1], [...C.boat, 6.5], ...[...new Set(C.legs)].map((m) => [...C.marks[m], 1.2])] : []; }

  // ------------------------------------------------------------- the race

  /** Lay a course to windward of you and begin the sequence. how: { card, beat, start, prep }. Returns why not, or ''. */
  begin(how) {
    if (this.people) return this.people.begin(how);
    const R = this.race, all = this.all.map((e) => e.boat.spec.lwl), b = this.mine.boat; this.stop();
    if (!CARD[how.card] || !BEATS[how.beat] || !STARTS[how.start] || !PREPS[how.prep]) return 'There is no such race.';
    const no = R.begin(b, this.wx.from, Math.max(2, this.wx.tws / KN), { ...how, fleet: all.length > 1 ? all.reduce((a, l) => a + l * 1.35, 0) : 0, longest: Math.max(...all) }); if (no) return no; this.now = R.t;
    for (const e of this.others) { e.race.take(e.boat, R.laid, { ...how }, R.t); e.race.events.length = 0; e.skipper.leg = -2; e.skipper.plan = ''; }
    return '';
  }
  /** What the committee is asked to do: 'skip', 'postpone', 'resume', 'abandon' or 'stop' (take the course away). */
  ask(what) {
    if (this.people) return this.people.ask(what);
    const R = this.race; if (what === 'stop') return this.stop(); if (!R.on || !['skip', 'postpone', 'resume', 'abandon'].includes(what)) return;
    R[what](); if (what !== 'skip') for (const e of this.others) { e.race[what](); e.race.events.length = 0; }
  }
  stop() { for (const e of this.all) e.race.stop(); this.events.length = 0; }

  _judge(dt) {
    const R = this.race; if (!R.on) return; const running = !R.over && !R.postponed; R.step(dt, this.mine.boat, this.people?.at); this.now = running || R.postponed ? R.t : this.now + dt;      // her race's clock stops when she finishes; the others sail on by this one
    this._pass(R.events.splice(0));
    for (const e of this.others) {
      const r = e.race, was = r.over, out = r.code; r.step(dt, e.boat, this.now);
      if (r.over && !was && !r.code) this._pass([{ text: `${e.name} has finished${this._place(e)}.`, secs: 6, level: 0 }]); else if (r.code && !out && r.code !== 'Abandoned') this._pass([{ text: `${e.name} is out: ${r.code}, ${r.why}.`, secs: 6, level: 0 }]);
      for (const x of r.events.splice(0)) if (x.sounds && r.over && !was && r.code !== 'Abandoned') this._pass([x]);      // each boat is given her own finishing sound; the signals are heard once
    }
  }
  _place(e) { const k = this.standings().findIndex((r) => r.id === e.id); return k < 0 ? '' : `, ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][k]} so far`; }
  /** Heard and said: { text, secs, level } and { sounds, far } (metres off, to the signal boat). */
  _pass(list) { const b = this.mine.boat, at = this.race.course?.boat; for (const e of list) this.events.push(e.sounds ? { sounds: e.sounds, far: at ? Math.hypot(at[0] - b.p[0], at[1] - b.p[2]) : 0 } : e); if (this.events.length > 40) this.events.splice(0, this.events.length - 40); }

  /** Everyone in the race in order, as the web page's fleet has it (race.js standings). */
  standings() {
    if (this.people) return this.people.standings();
    const R = this.race; if (!R.on) return [];
    return standings(this.all.filter((e) => e.race.on).map((e) => { const r = e.race; return { id: e.id, name: e.name, boat: e.boat.id, me: e === this.mine, next: r.next, dist: Math.round(r.view?.dist || 0), time: r.over && r.time ? r.time : null, code: r.code || '', owed: r.penalty?.left || 0, of: r.over && r.time && Number.isFinite(r.ofPar) ? r.ofPar : null, ...ratingOf(e.boat.id, e.boat.spec) }; }), R.course.legs);
  }

  // ------------------------------------------------------------- boats that touch

  /** As sail/meet.js: watch each two that are near each other, keep their hulls apart, and say who was in the wrong. */
  _meet(dt) {
    const all = this.all; if (all.length < 2) return; for (const e of all) e.see(); const look = (this.look += dt) >= LOOK; if (look) this.look = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const A = all[i], B = all[j], a = A.me, b = B.me, key = i * 8 + j, far = Math.hypot(a.x - b.x, a.z - b.z); if (far > NEAR) { this.pairs.delete(key); continue; }
      let P = this.pairs.get(key); if (!P) this.pairs.set(key, (P = { watch: new Watch(), touching: false, apart: 99 }));
      if (look) P.watch.see(this.clock, a, b, this._mark(A, B));
      const hit = far < (a.len + b.len) * 0.8 ? overlap(a.shape, b.shape) : null; if (!hit) { P.touching = false; P.apart += dt; continue; }
      const closing = Math.max(knock(A.boat, hit, { mass: B.boat.mass, vx: b.vx, vz: b.vz }), knock(B.boat, { ...hit, nx: -hit.nx, nz: -hit.nz }, { mass: A.boat.mass, vx: a.vx, vz: a.vz }));
      const fresh = !P.touching && P.apart > APART; P.touching = true; P.apart = 0; if (!fresh) continue;
      P.watch.see(this.clock, a, b, this._mark(A, B)); this._call(A, B, P.watch.judge(this.clock, a, b), closing > DAMAGE, closing);
    }
  }
  /** The mark both are sailing for, as rules.js wants it, or null: the same object each time, which is how a Watch knows it for the same mark. */
  _mark(A, B) { const R = A.race, r = B.race, m = R.course?.legs[R.next]; return R.on && r.on && R.started && !R.over && !r.over && m && r.next === R.next ? ((this.race.course.rooms ||= {})[m] ||= { at: this.race.course.marks[m], beat: this.race.course.beats[R.next] }) : null; }
  /** Whoever was in the wrong owes two turns if she is racing, and is out if there was damage (sail/app.js touches). */
  _call(A, B, v, damage, closing) {
    const why = WHY[v.rule] || '', by = /^\d/.test(v.rule) ? ` (rule ${v.rule})` : '', W = v.wrong === A.id ? A : v.wrong === B.id ? B : null, mine = A === this.mine, racing = this.race.on && !this.race.over; if (damage) for (const e of [A, B]) e.boat.damage.leak = Math.max(e.boat.damage.leak || 0, 120);
    const hurt = damage ? ' It was hard enough to do damage: you are taking some water.' : '', say = (text, secs, level) => this._pass([{ text, secs, level }]), counts = !!W && W.race.on && !W.race.over && !W.race.code && (W.race.racing || damage);
    if (mine) this.events.push({ bump: closing });
    if (counts) W.race.foul(W.boat, v.rule, why, (W === A ? B : A).name, damage);
    if (!mine) { if (racing && W) say(`${A.name} and ${B.name} touched: ${W.name} was in the wrong${by}.`, 6, 0); return; }
    if (W === A) { if (!counts) say(`You and ${B.name} touched, and you were in the wrong: ${why}${by}.${hurt}`, 10, 1); else { this._pass(this.race.events.splice(0)); if (hurt) say(hurt.trim(), 8, 1); } }
    else if (W === B) say(`${B.name} touched you and was in the wrong: ${why}${by}.${counts ? (damage ? ` ${B.name} is out of the race.` : ` ${B.name} owes two turns.`) : ''}${hurt}`, 10, 1);
    else say(`You and ${B.name} touched.${hurt}`, 7, 1);
  }

  // ------------------------------------------------------------- what is drawn

  /** The signal boat riding to her anchor, and the flags going up and down (sail/committee.js). */
  _committee(dt) {
    const R = this.race, V = R.view; if (!V) { for (const f of FLAGS) this.up[f] = 0; this.yaw = null; return; }
    for (const f of FLAGS) { const want = R.flags.has(f) && !(R.over && f === 'N' && R.sinceOver > 60) ? 1 : 0; this.up[f] += Math.max(-dt / 1.5, Math.min(dt / 1.5, want - this.up[f])); }
    const [x, z] = V.ends[1], yaw = (this.yaw = this.wx.from + 5 * Math.sin(this.clock * 0.11)), f = [Math.sin(yaw * DEG), -Math.cos(yaw * DEG)], h = (a, r) => this.wx.water(x + f[0] * a - f[1] * r, z + f[1] * a + f[0] * r, this._w).h, k = Math.min(1, dt * 3), bow = h(3.4, 0), aft = h(-4, 0), s = h(0, 1.3), p = h(0, -1.3);
    [(bow + aft + s + p) / 4, Math.atan2(bow - aft, 7.4), Math.atan2(p - s, 2.6) * 0.8].forEach((v, i) => { this.ride[i] += (v - this.ride[i]) * k; });
  }
  /**
   * What the committee has in the water, flat for speed; null when there is no race. Marks 1, 2, 3 and the pin, each: shown (1 or 0), x, y, z
   * and its tilt about x and z (radians); the signal boat: x, y, z, then pitch, yaw and roll (radians, turned in the order yaw, pitch,
   * roll); the beam over the next mark: shown, x, z; the band along the line: shown, x, z, half its length, its turn about y; how far up
   * each of FLAGS is; and the way a flag streams, radians about y.
   */
  view() {
    const R = this.race, V = R.view, out = this._v; if (!V) return null; const C = R.course; out.length = 0;
    const float = ([x, z], on, k) => { const w = this.wx.water(x, z, this._w); out.push(on ? 1 : 0, x, w.h, z, w.u * k, -w.w * k); };
    for (const i of [1, 2, 3]) float(V.marks[i], V.used.includes(i), 0.12); float(V.ends[0], true, 0.1);
    out.push(V.ends[1][0], this.ride[0], V.ends[1][1], this.ride[1], -(this.yaw ?? this.wx.from) * DEG, this.ride[2]);
    const at = V.mark ? V.marks[V.mark] : null, on = !V.done; out.push(on && at ? 1 : 0, ...(at || [0, 0]), on && !at ? 1 : 0, C.mid[0], C.mid[1], C.half, Math.atan2(-C.right[1], C.right[0]));
    for (const f of FLAGS) out.push(this.up[f]); out.push(-this.wx.from * DEG - Math.PI / 2 + 0.12 * Math.sin(this.clock * 0.9)); return out;
  }
  /** What the panel shows of the race, or null. */
  status() {
    const R = this.race; if (!R.on) return null; const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    return {
      text: R.view.text, over: R.over, postponed: R.postponed, before: R.t < 0, canSkip: R.canSkip, runs: !this.people || this.people.office.runs, course: `Course ${R.how.card}, ${R.board}. ${R.rounding}.`, face: R.face, bias: R.started ? '' : `${R.bias(this.mine.boat.out.twd)}.`,
      flags: [...R.flags].join(', '), log: R.log.slice(-4), legs: R.over && !R.code ? `Legs ${R.splits.map((t, i) => time(t - (R.splits[i - 1] || 0))).join(', ')}; her polars allow ${R.course.par.map(time).join(', ')}.` : R.code && R.why ? `${R.why}.` : '',
      order: this.others.length || this.people ? this.standings().map((r) => ({ id: r.id, name: r.name, text: r.text, me: r.me })) : [],
    };
  }
  /** What there is to hear and say since this was last asked. */
  heard() { return this.events.splice(0); }
}

const ups = new Map();
/** Her close-hauled angle in the wind she has, for rule 13. */
function bestUp(b) { const t = Math.max(3, Math.round(b.out.tws)), k = `${b.polar} ${t}`; if (!ups.has(k)) ups.set(k, bestAngles(b.polar, t).up); return ups.get(k); }
