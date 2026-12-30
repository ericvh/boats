// Bonus stars: a race for boats sailing together in which stars float about the course. Sail through one and you hold a
// hazard (hazards.js) to send to another boat. No graphics here: stars-view.js draws the stars, controls.js has the buttons.
//
// Whoever runs the race scatters the stars and tells the room with the race (race.js cleanShared). Each boat finds out in
// her own browser that she has sailed through one, and each browser decides what happens to its own boat: so it is the boat a hazard is sent to
// that says whether she can have it. Text messages, n being the race's number:
//   { k: 'star', n, i }                  I have sailed through star i
//   { k: 'throw', n, to, kind, size }    a hazard for one boat
//   { k: 'threw', n, by, kind, no, end } what became of it, from her: no, why she cannot have it (by keeps it); end, how it came out

import { HAZARDS, SIZES } from './hazards.js';

export const MOST = 24;           // stars on a course
export const AGAIN = 45;          // seconds before a star that was taken is back
export const SAFE = 45;           // seconds after a hazard in which a boat cannot be sent another
export const RIGHT = 20;          // seconds the crew need to right a boat that has capsized
/** The box round a boat, turning with her, in which she has a star: metres beyond her side and beyond her bow and stern, by her length on the water. Wide, so that nobody has to aim. */
export const box = (L) => ({ side: Math.max(12, L), ends: Math.max(8, L * 0.5) });
const CLEAR = 60;                 // metres a boat must be from a star that was taken before she sees it back
const JUMP = 30;                  // metres in one step: she was moved, and did not sail there
const WAIT = 5;                   // seconds for the other boat to answer
const ACROSS = 0.17;              // how far to each side of the straight way the outer two of a row lie, as a share of the leg
const APART = 35;                 // metres between stars, at least
/** What a star can hold: how often ('light' ones mostly; 'some' now and then; 'rare', the big ones that could wreck her, hardly ever), and for how many seconds it goes on at most. The volcano and the rapids are left out: they take the longest to matter. Those this version does not have are passed over. All chosen to make a good race. */
export const GIFTS = Object.fromEntries(Object.entries({
  wakeboats: ['light', 60], boards: ['light', 60], seaweed: ['light', 60], ice: ['light', 60], skiffs: ['light', 60], whirlpool: ['light', 45],
  orcas: ['some', 45], spout: ['some', 60],
  pirates: ['rare', 75], megalodon: ['rare', 45], lizard: ['rare', 60], wave: ['rare', 60], kraken: ['rare', 40],
}).filter(([k]) => Object.hasOwn(HAZARDS, k)));
export const ODDS = { rare: 0.04, some: 0.12 };      // the share of all stars that hold one of these; the rest are light. The same wherever a boat lies in the race

/** Stars for a course: a row of three across each leg, a little before the middle of it, so that the rows of two legs over the same water lie apart. need: metres of water. */
export function scatter(course, depthAt, need = 4) {
  const out = [], P = course.path, fits = (q) => depthAt(q[0], q[1]) >= need && out.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) >= APART);
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az;
    for (const side of [0, -1, 1]) for (const k of [1, 0.6, 0.3]) {      // drawn in towards the straight way where it is shallow
      const q = [ax + dx * 0.42 - dz * side * ACROSS * k, az + dz * 0.42 + dx * side * ACROSS * k].map(Math.round); if (fits(q)) { out.push(q); break; } if (!side) break;
    }
  }
  return out.slice(0, MOST);
}
/** The stars as they came from somebody else, with nothing taken on trust. */
export const cleanStars = (v) => (Array.isArray(v) ? v.filter((q) => Array.isArray(q) && q.length === 2 && q.every((x) => Number.isFinite(x) && Math.abs(x) < 40000)).slice(0, MOST).map((q) => [q[0], q[1]]) : []);
/** What a boat tells of herself with how she is doing (race.js cleanRan): { has, under, safe }: the hazard she holds and the one she is in, '' for none; or null from a version without stars, or in a race without them. */
export const cleanStar = (v) => { const kind = (k) => (typeof k === 'string' && Object.hasOwn(GIFTS, k) ? k : ''); return v && typeof v === 'object' ? { has: kind(v.has), under: kind(v.under), safe: !!v.safe } : null; };
/** What is in a star, for a boat `back` of the way down the fleet (0 the first, 1 the last) in so many metres of water and knots of wind: first how big a one, by ODDS, then any of those with the same chance. The boats behind get theirs stronger, not more of the big ones. */
export function draw(back, depth, wind = 99, rnd = Math.random) {
  const can = (often) => Object.keys(GIFTS).filter((k) => GIFTS[k][0] === often && HAZARDS[k].least <= depth && (HAZARDS[k].wind || -2) + 2 <= wind), r = rnd();      // 2 knots to spare, for a lull where it is sent
  let from = can(r < ODDS.rare ? 'rare' : r < ODDS.rare + ODDS.some ? 'some' : 'light'); if (!from.length) from = can('light'); if (!from.length) from = ['skiffs'];
  return { kind: from[Math.min(from.length - 1, Math.floor(rnd() * from.length))], size: back < 0.5 ? 'small' : 'big' };
}

export class Stars {
  /** app: { net, race, boat, hazards, standings(), depthAt, tell(text, seconds, level) }; acts: { called(id), righted() }: a boat's name; put this one back on her feet where she is. */
  constructor(app, acts, rnd = Math.random) { Object.assign(this, { app, acts, rnd }); this.reset(); }
  reset() { this.n = 0; this.key = ''; this.spots = []; this.taken = []; this.has = null; this.pending = null; this.hit = null; this.safe = 0; this.over = 0; this.near = new Set(); this.pose = null; }
  get on() { return this.spots.length > 0; }
  /** Is this boat in the race now, and so able to take, send and be sent things? */
  get sailing() { const R = this.app.race; return this.on && R.on && R.n === this.n && R.started && !R.over && !R.code && !R.postponed; }

  /** Each frame: the race the room is sailing (its cleanShared), or null. A new one begins with nothing taken; a course that is changed has its stars afresh. */
  follow(shared) {
    if (shared && shared === this.from) return; this.from = shared; const spots = (shared?.how.stars && shared.stars) || []; if (!spots.length) { if (this.on) { this._letGo(); this.reset(); } return; }
    if (shared.n !== this.n) { this._letGo(); this.reset(); this.n = shared.n; } const key = JSON.stringify(spots); if (key !== this.key) { this.key = key; this.spots = spots; this.taken = spots.map(() => 0); this.near.clear(); }
  }
  /** Where star i is now: they drift slowly round, the same for everybody. */
  at(i) { const t = this.app.net.now() / 1000, a = ((t * 0.09) % (2 * Math.PI)) + i * 2.4, q = this.spots[i]; return [q[0] + 7 * Math.cos(a), q[1] + 7 * Math.sin(a)]; }
  /** Is star i there to be taken, for this boat? One that was taken is back after a while, but never right beside her. */
  there(i) { return this.taken[i] <= this.app.net.now() && !this.near.has(i); }
  /** Those there to be taken: [[i, x, z], ...]. */
  get out() { return this.spots.map((_, i) => i).filter((i) => this.there(i)).map((i) => [i, ...this.at(i)]); }

  /** A step of this boat's own. */
  step(dt) {
    if (!this.on) return; const { app } = this, b = app.boat, H = app.hazards; this.safe = Math.max(0, this.safe - dt);
    if (this.pending && (this.pending.left -= dt) <= 0) { const p = this.pending; this.pending = null; this.has = p.gift; app.tell(`${this.acts.called(p.to)} did not answer. You still have ${HAZARDS[p.gift.kind].a}.`, 6); }
    if (this.hit) { const h = this.hit; if (H.now === h.now) { if (h.now.t > GIFTS[h.kind][1]) h.now.over = true; } else this._through(); }
    const met = this._met(); if (!this.sailing) { this.over = 0; return this._pass(met); }
    if (b.capsized) { if ((this.over += dt) >= RIGHT) { this.over = 0; this.safe = SAFE; this._letGo(); this.acts.righted(); app.tell('The crew have righted her. Sail on!', 7); } } else this.over = 0;
    if (this.has || this.pending || b.capsized) return this._pass(met); const i = met[0]; if (i == null) return;
    this._take(i); this.near.add(i); app.net.say({ k: 'star', n: this.n, i }); this.has = draw(this.back, app.depthAt(b.p[0], b.p[2]), b.out.tws, this.rnd); const T = this.next;
    app.tell(`A star! You hold ${HAZARDS[this.has.kind].a}, to send to another boat. ${T ? `${app.player?.inXR ? 'Choose who gets it on the Race page' : `The Enter key sends it to ${T.name}, or choose on the Race page`}.` : this.nobody}`, 9); this.got?.();
  }
  /** The stars that have been in the box round her since the last step, wherever on her way that was: so a fast boat cannot skip over one. */
  _met() {
    const b = this.app.boat, now = this.app.net.now(), L = b.spec.lwl, B = box(L), wide = (b.spec.mono ? b.hull.half : b.spec.hull.c + b.hull.bMax) + B.side, pose = { x: b.p[0], z: b.p[2], h: (b.heading * Math.PI) / 180 }, was = this.pose && Math.hypot(pose.x - this.pose.x, pose.z - this.pose.z) < JUMP ? this.pose : pose; this.pose = pose;
    const from = (P, x, z) => { const dx = x - P.x, dz = z - P.z, s = Math.sin(P.h), c = Math.cos(P.h); return [dx * c + dz * s, dx * s - dz * c + b.lcg]; }, lo = [-wide, -B.ends], hi = [wide, L + B.ends];      // to starboard of her, and ahead of her stern
    return this.spots.map((_, i) => i).filter((i) => {
      const [x, z] = this.at(i); if (this.taken[i] > now) this.near.add(i); else if (this.near.has(i) && Math.hypot(x - pose.x, z - pose.z) > CLEAR) this.near.delete(i); if (!this.there(i)) return false;
      const p = from(was, x, z), q = from(pose, x, z); let a = 0, e = 1; for (const k of [0, 1]) { const d = q[k] - p[k]; if (Math.abs(d) < 1e-9) { if (p[k] < lo[k] || p[k] > hi[k]) return false; continue; } const u = (lo[k] - p[k]) / d, v = (hi[k] - p[k]) / d; a = Math.max(a, Math.min(u, v)); e = Math.min(e, Math.max(u, v)); } return a <= e;
    });
  }
  /** Sailing through stars that she cannot have: they go for her alone, so the others can still take them, and she is told why. */
  _pass(met) {
    const { app } = this, R = app.race; if (!met.length || !R.on || R.n !== this.n || R.over || app.boat.capsized) return; for (const i of met) { this._take(i); this.near.add(i); } const T = this.next;
    app.tell(this.pending ? 'You cannot take a star while your hazard is still on its way.' : this.has ? `You hold ${HAZARDS[this.has.kind].a} already, and can hold only one. ${T ? 'Send it before you take another star.' : this.nobody}` : R.code ? 'You are out of this race, so the stars are not for you.' : R.t < 0 || R.postponed ? 'The stars count only once you have started. This one will be back later.' : 'The stars count only once you have started: cross the line first, between the pin and the signal boat.', 7);
  }
  /** Why there is nobody to send a hazard to, when `next` is null. */
  get nobody() { return this.targets.length ? 'Nobody can be sent one just now. Keep it a moment.' : this.app.standings().some((r) => !r.me) ? 'None of the others is racing just now, so keep it.' : 'You are the only boat in this race, so there is nobody to send it to.'; }
  _take(i) { this.taken[i] = this.app.net.now() + AGAIN * 1000; }
  /** How far down the fleet she is: 0 the first, 1 the last. */
  get back() { const all = this.app.standings().filter((r) => !r.code && r.time == null), i = all.findIndex((r) => r.me); return all.length > 1 && i >= 0 ? i / (all.length - 1) : 0.5; }
  /** The boats a hazard can be meant for, in their order in the race: [{ id, name, place, ok, why }]. */
  get targets() { return this.app.standings().filter((r) => !r.me && r.star && r.next >= 0 && !r.code && r.time == null).map((r) => ({ id: r.id, name: r.name, place: r.place, ok: !r.star.under && !r.star.safe, why: r.star.under ? 'busy' : r.star.safe ? 'safe for now' : '' })); }
  /** Whom to send it to if nobody is chosen: the nearest boat ahead that can have it, else the nearest behind. */
  get next() { const me = this.app.standings().find((r) => r.me)?.place ?? 0, can = this.targets.filter((t) => t.ok); return can.filter((t) => t.place < me).at(-1) || can.find((t) => t.place > me) || null; }

  /** Send what she holds, to boat `id` or, without one, to `next`. */
  send(id = this.next?.id) {
    const { app } = this, g = this.has; if (!this.on || !g) return; if (!this.sailing) return app.tell('Only while you are racing.', 5); if (!id) return app.tell(this.nobody, 7);
    this.has = null; this.pending = { to: id, gift: g, left: WAIT }; app.net.say({ k: 'throw', n: this.n, to: id, kind: g.kind, size: g.size });
  }
  /** Why this boat cannot have what is sent her, or null when it has begun. */
  _meet(by, kind, size) {
    const { app } = this, H = app.hazards; if (!this.sailing) return 'she is not racing'; if (app.boat.capsized) return 'she has capsized already'; if (H.now?.sent) return 'she has one already'; if (this.safe > 0) return 'she is safe for now';
    const no = H.start(kind, app.boat, size); if (no) return `there is not the ${/wind/.test(no) ? 'wind' : 'water'} for it where she is`;
    H.now.sent = true; const warn = H.events.find((e) => e.is === 'say'); if (warn) warn.from = this.acts.called(by); this.hit = { by, kind, now: H.now, was: H.past[0] }; return null;
  }
  /** What she was sent is over: she is safe for a while, and the others hear how it came out. */
  _through() { const h = this.hit, r = this.app.hazards.past[0], end = r && r !== h.was && r.kind === h.kind ? r.verdict : ''; this.hit = null; this.safe = SAFE; if (this.n) this.app.net.say({ k: 'threw', n: this.n, by: h.by, kind: h.kind, no: '', end: end || 'is clear of it' }); }
  _letGo() { const H = this.app.hazards; if (this.hit && H.now === this.hit.now) H.stop(); }

  /** A message about stars: true if this is what it was. */
  hear(id, m) {
    if (m.k !== 'star' && m.k !== 'throw' && m.k !== 'threw') return false; const { app, acts } = this, me = app.net.id; if (!this.on || m.n !== this.n) return true;
    if (m.k === 'star') { if (Number.isInteger(m.i) && m.i >= 0 && m.i < this.spots.length) this._take(m.i); return true; }
    if (!Object.hasOwn(GIFTS, m.kind)) return true; const a = HAZARDS[m.kind].a;
    if (m.k === 'throw') { if (m.to === me) { const no = this._meet(id, m.kind, Object.hasOwn(SIZES, m.size) && m.size !== 'worst' ? m.size : 'small'); app.net.say({ k: 'threw', n: this.n, by: id, kind: m.kind, no: no || '', end: '' }); } return true; }
    if (!Number.isInteger(m.by)) return true; const text = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').slice(0, 90) : ''), no = text(m.no), end = text(m.end), p = this.pending, mine = m.by === me, who = acts.called(id);
    if (end) { app.tell(`${who} ${end}.`, 6); return true; }
    if (mine && p?.to === id && p.gift.kind === m.kind) { this.pending = null; if (no) { this.has = p.gift; app.tell(`${who} cannot have it: ${no}. You still have ${a}.`, 7); } else app.tell(`${who} has met your ${a.replace(/^(an?|the) /, '')}.`, 7); }
    else if (!mine && !no) app.tell(`${acts.called(m.by)} has sent ${who} ${a}!`, 6);
    return true;
  }

  /** For the others, with how she is doing. */
  get report() { return this.on ? { has: this.has?.kind || '', under: this.hit?.kind || '', safe: this.safe > 0 } : null; }
}
