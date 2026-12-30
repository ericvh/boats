// The race committee's side of sailing together: who the committee is, the course as it is being set, the fleet as the
// committee sees it, the log and the results, and the hazards it sends. No graphics here: office-view.js is its screen,
// race.js runs the signals, and app.js tells the room.
//
// The committee is one person in the room, who has no boat in the water while at it. Whoever is host (net.js) says who
// that is, so that everyone agrees; with nobody at it, the host runs the races from their own boat, as before. Text messages:
//   { k: 'rcask', on }            I would like to be the committee, or have had enough of it: to the host
//   { k: 'rc', id }               who the committee is, 0 for nobody: from the host
//   { k: 'hazard', to, kind, size }   a hazard for one boat, or (to: 0) for all; kind '' sends it away: from the committee
//   { k: 'took', kind, no, end }  what became of it: no, why it could not be; end, how it came out

import { Race, CARD, BEATS, STARTS } from './race.js';
import { clubCourse, OWN } from './coursecard.js';
import { HAZARDS, SIZES } from './hazards.js';
import { SAILING } from './specs.js';
import { POSE, AWAY, poseWorld, poseSpeed, poseTurn } from './net.js';

const DEG = Math.PI / 180, NM = 1852, KN = 0.514444, turn = (a) => ((a % 360) + 360) % 360, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), bearing = (a, b) => turn(Math.atan2(b[0] - a[0], -(b[1] - a[1])) / DEG);
const upOf = (from) => [Math.sin(from * DEG), -Math.cos(from * DEG)], rightOf = ([x, z]) => [-z, x], plus = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];
/** The line's half length, metres, as race.js cleanShared will have it. */
const HALF = [20, 200];
/** Deepest draft allowed for when a sailor's boat is not one this browser knows, metres. */
const DRAFT = 2.2;

// ------------------------------------------------------------------ setting a course
// A draft is { card, laid }: a code from the race card, a club's or OWN, and the numbers a course is laid from (race.js).
// Each of these gives a new draft and leaves the one it was given alone.

/** The course a draft makes, as race.js would lay it. */
export function courseOf(draft, boat, depthAt = () => 99) { const R = new Race(depthAt); R.officiate(); R._course(boat, draft.laid, { card: draft.card }); return R.course; }
/** The lengths race.js wants with an explicit course. */
function measured({ card, laid }) {
  const F = laid.fixed; if (!F) return { card, laid }; const first = F.marks[F.legs[0]], pts = [laid.mid, ...F.legs.map((m) => F.marks[m]), laid.fin?.mid || laid.mid], total = pts.reduce((s, q, i) => s + (i ? far(q, pts[i - 1]) : 0), 0);
  return { card, laid: { ...laid, beat: clamp(far(laid.mid, first), 100, 40 * NM), full: clamp(total, 100, 40 * NM) } };
}
/** The same course with each mark where it is, so that any of them can be moved on its own. */
export function toOwn(draft, boat) {
  if (draft.laid.fixed) return { ...draft, card: OWN }; const C = courseOf(draft, boat), legs = C.legs.map(String), used = [...new Set(legs)];
  return measured({ card: OWN, laid: { ...draft.laid, wind: draft.laid.wind ?? draft.laid.from, fixed: { marks: Object.fromEntries(used.map((m) => [m, [...C.marks[m]]])), legs, sides: [...C.sides] } } });
}
/** Turn the start line, and on a laid course everything with it, square to a wind from `from`. */
export const squareTo = (draft, from) => measured({ ...draft, laid: { ...draft.laid, from: turn(from), ...(draft.laid.fixed ? { wind: turn(from) } : {}) } });
export const lineLength = (draft, metres) => ({ ...draft, laid: { ...draft.laid, half: clamp(metres / 2, ...HALF) } });
export const beatLength = (draft, metres) => ({ ...draft, laid: { ...draft.laid, beat: clamp(metres, 180, 3 * NM), full: clamp(metres, 180, 3 * NM) } });
/** Put one thing somewhere else. what: 'line', 'pin', 'boat', 'finish', or a mark's name. */
export function move(draft, what, at, boat) {
  const L = draft.laid, fixed = !!L.fixed;
  if (what === 'line') return measured({ ...draft, laid: { ...L, mid: [...at] } });
  if (what === 'finish') return L.fin ? measured({ ...draft, laid: { ...L, fin: { ...L.fin, mid: [...at] } } }) : draft;
  if (what === 'pin' || what === 'boat') {      // the other end stays, and the line faces square to the two
    const D = toOwn(draft, boat), C = courseOf(D, boat), P = what === 'pin' ? at : C.pin, B = what === 'boat' ? at : C.boat, l = far(P, B); if (l < 1) return draft;
    const r = [(B[0] - P[0]) / l, (B[1] - P[1]) / l], half = clamp(l / 2, ...HALF), mid = what === 'pin' ? plus(B, r, -half) : plus(P, r, half); return measured({ ...D, laid: { ...D.laid, half, mid, from: turn(Math.atan2(r[1], r[0]) / DEG) } });
  }
  if (!fixed && +what === 1) { const l = far(L.mid, at); return beatLength({ ...draft, laid: { ...L, from: bearing(L.mid, at) } }, l); }      // the windward mark of a laid course takes the rest with it
  const D = toOwn(draft, boat), F = D.laid.fixed; if (!F.marks[what]) return draft; return measured({ ...D, laid: { ...D.laid, fixed: { ...F, marks: { ...F.marks, [what]: [...at] } } } });
}
/** Another mark, rounded last. */
export function addMark(draft, at, boat) {
  const D = toOwn(draft, boat), F = D.laid.fixed; let n = 1; while (F.marks[n]) n++; if (F.legs.length >= 24 || n > 24) return draft;
  return measured({ ...D, laid: { ...D.laid, fixed: { marks: { ...F.marks, [n]: [...at] }, legs: [...F.legs, `${n}`], sides: [...F.sides, 'p'] } } });
}
/** Round a mark that is already there once more, at the end. */
export function addLeg(draft, name, boat) { const D = toOwn(draft, boat), F = D.laid.fixed; if (!F.marks[name] || F.legs.length >= 24 || F.legs.at(-1) === `${name}`) return draft; return measured({ ...D, laid: { ...D.laid, fixed: { ...F, legs: [...F.legs, `${name}`], sides: [...F.sides, 'p'] } } }); }
/** Leave out one rounding, and the mark with it when nothing else goes round it. */
export function dropLeg(draft, i, boat) {
  const D = toOwn(draft, boat), F = D.laid.fixed; if (F.legs.length < 2) return draft; let legs = F.legs.filter((_, k) => k !== i), sides = F.sides.filter((_, k) => k !== i); const twice = legs.findIndex((m, k) => k && m === legs[k - 1]); if (twice > 0) { legs = legs.filter((_, k) => k !== twice); sides = sides.filter((_, k) => k !== twice); }      // the same mark twice running is once
  return measured({ ...D, laid: { ...D.laid, fixed: { marks: Object.fromEntries(Object.entries(F.marks).filter(([m]) => legs.includes(m))), legs, sides } } });
}
/** Leave a mark to the other side. */
export function flipSide(draft, i, boat) { const D = toOwn(draft, boat), F = D.laid.fixed; return { ...D, laid: { ...D.laid, fixed: { ...F, sides: F.sides.map((s, k) => (k === i ? (s === 's' ? 'p' : 's') : s)) } } }; }
/** A finish line of its own, begun halfway home from the last mark, or (off) back to the start line. */
export function ownFinish(draft, on, boat) {
  const D = toOwn(draft, boat), { fin: _, ...L } = D.laid, last = L.fixed.marks[L.fixed.legs.at(-1)];
  return measured({ ...D, laid: on ? { ...L, fin: { mid: [(last[0] + L.mid[0]) / 2, (last[1] + L.mid[1]) / 2], half: L.half } } : L });
}
/** What is wrong with a draft: { stop: [why it cannot be laid], mind: [what to look at] }. need: metres of water wanted; depthAt: the water there is, at the lowest tide. */
export function check(draft, boat, depthAt, need, wind) {
  const C = courseOf(draft, boat), stop = [], mind = [], shoal = (q) => depthAt(...q) < need, F = C.F;
  for (const m of new Set(C.legs)) if (shoal(C.marks[m])) stop.push(`Mark ${m} is in too little water`);
  if (shoal(C.pin) || shoal(C.boat)) stop.push('An end of the start line is in too little water'); if (C.split && (shoal(F.pin) || shoal(F.boat))) stop.push('An end of the finish line is in too little water');
  C.path.slice(1).forEach((q, i) => { const p = C.path[i], n = Math.ceil(far(p, q) / 40); for (let k = 1; k < n; k++) if (shoal([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n])) { mind.push(`The straight way ${i < C.legs.length ? `to mark ${C.legs[i]}` : 'to the finish'} crosses land or shoal water`); break; } });
  const first = C.marks[C.legs[0]], ahead = (first[0] - C.mid[0]) * C.up[0] + (first[1] - C.mid[1]) * C.up[1]; if (ahead < 0) mind.push('The first mark is behind the line: boats start away from it');
  if (Number.isFinite(wind)) { const off = turn(wind - C.from + 180) - 180; if (Math.abs(off) >= 5) mind.push(`The wind is ${Math.round(Math.abs(off))}° ${off > 0 ? 'right' : 'left'} of square to the line, which favours the ${off > 0 ? 'signal boat' : 'pin'}`); }
  return { stop, mind };
}

// ------------------------------------------------------------------ the committee

export class Office {
  /**
   * app: { net, race, boat, wx, buoys, standings(), say, tell }; acts: what app.js does for it: { took(on), told(), hazard(kind, size), called(id), tag() }.
   */
  constructor(app, acts) { Object.assign(this, { app, acts, id: 0, me: false, asking: 0, since: 0, draft: null, log: [], results: [], tracks: new Map(), gone: new Map(), haz: new Map(), watch: 0, f: new Float32Array(POSE), beat: 0 }); }
  get net() { return this.app.net; }
  /** Who runs the races: the committee if there is one here, else the host. */
  get runner() { const { net, id } = this; return id && (id === net.id || net.peers.has(id)) ? id : net.host; }
  get runs() { return this.net.id > 0 && this.runner === this.net.id; }
  /** Somebody else is the committee. */
  get other() { const { net, id } = this; return id && id !== net.id && net.peers.has(id) ? id : 0; }

  /** Ask to be the committee. */
  take() { const { net } = this; if (this.me || !net.id) return; if (this.other && !net.isHost) return this.app.tell(`${this.acts.called(this.id)} is the race committee already.`, 7); if (net.isHost) return this._name(net.id); this.asking = 5; net.say({ k: 'rcask', on: 1 }); }
  /** Have done with it. */
  resign() { const { net } = this; if (!this.me) return; this._is(false); this.id = 0; if (net.isHost) this._name(0); else net.say({ k: 'rcask', on: 0 }); }
  /** The host says who it is. The race goes first, so that a new committee has it before it is theirs. */
  _name(id) { this.acts.told(); this.id = id; this.net.say({ k: 'rc', id }); this.since = 0; this._settle(); }
  _settle() {
    const { net } = this, mine = this.id > 0 && this.id === net.id;
    if (mine) this.asking = 0; if (mine !== this.me && !(this.asking && !this.id)) this._is(mine); this.app.changed?.();
  }
  _is(on) { if (on === this.me) return; this.me = on; this.watch = 0; if (!on) this.asking = 0; this.acts.took(on); }

  /** Each change to the room or the line to it. */
  roster() {
    const { net } = this; if (!net.room) { if (this.me) this._is(false); this.id = this.asking = 0; this.draft = null; this.results.length = 0; this.gone.clear(); return; }
    if (!net.id) { this.id = 0; return; }      // the line is broken, or not there yet: hers again when it mends
    if (this.id && this.id !== net.id && !net.peers.has(this.id)) { const was = this.id; this.id = 0; if (!this.me) this.acts.left?.(was); }
    if (this.wish) { this.wish = false; this.take(); }
    if (this.me && this.id !== net.id && !this.asking) { if (net.isHost) this._name(net.id); else { this.asking = 5; net.say({ k: 'rcask', on: 1 }); } }
  }
  joined() { this.since = 9; }

  /** A message for or from the committee: true if this is what it was. */
  hear(id, m) {
    const { net } = this;
    if (m.k === 'rcask') { if (net.isHost) { const held = this.runner !== net.host || this.id === net.id; if (m.on ? !held : this.id === id) this._name(m.on ? id : 0); else this._name(this.id); } return true; }
    if (m.k === 'rc') {
      if (id !== net.host || !Number.isInteger(m.id) || m.id < 0) return true; const asked = this.asking > 0, was = this.id; this.id = m.id;
      if (m.id && m.id !== net.id && (asked || this.me)) { this.asking = 0; this.app.tell(`${this.acts.called(m.id)} is the race committee.`, 7); } else if (m.id && m.id !== was && m.id !== net.id) this.app.tell(`${this.acts.called(m.id)} is the race committee, and has no boat in the water.`, 8);
      this._settle(); return true;
    }
    if (m.k === 'hazard') { if (id === this.id && !this.me && (m.to === 0 || m.to === net.id) && (m.kind === '' || Object.hasOwn(HAZARDS, m.kind))) { const no = this.acts.hazard(m.kind, Object.hasOwn(SIZES, m.size) ? m.size : 'big'); if (m.kind) net.say({ k: 'took', kind: m.kind, no: no || '', end: '' }); } return true; }
    if (m.k === 'took') {
      if (!this.me || !Object.hasOwn(HAZARDS, m.kind)) return true; const text = (v) => (typeof v === 'string' ? v.slice(0, 120) : ''), H = HAZARDS[m.kind], who = this.acts.called(id), no = text(m.no), end = text(m.end);
      if (no) this.note(`${who}: ${no}`); else if (end) { this.haz.delete(id); this.note(`${H.name} over for ${who}: she ${end}`); } else { this.haz.set(id, m.kind); this.note(`${H.name} sent to ${who}`); } return true;
    }
    return false;
  }

  /** Send a hazard to one boat, or (0) to every boat; kind '' calls it off. */
  hazard(kind, to = 0, size = 'big') { if (!this.me) return; this.net.say({ k: 'hazard', to, kind, size }); if (!kind) { this.note(`Hazards called off${to ? ` for ${this.acts.called(to)}` : ''}`); if (to) this.haz.delete(to); else this.haz.clear(); } }

  note(text) { const R = this.app.race, t = R.on && !R.postponed ? R.t : null; this.log.push({ t, text }); if (this.log.length > 200) this.log.shift(); }
  /** How a boat is doing, next to how she was doing: what has happened goes in the log. */
  ran(id, was, r) {
    if (!this.me) return; const who = this.acts.called(id), C = this.app.race.course; if (!C) return; for (const [k, g] of this.gone) if (g.name === who) this.gone.delete(k);      // back again, her line mended
    if (r.back && !was?.back) this.note(`${who} is over early`); if (r.next >= 0 && !(was?.next >= 0)) this.note(`${who} started${r.late != null ? `, ${r.late.toFixed(0)} s after the signal` : ''}`);
    if (was && was.next >= 0 && r.next > was.next && C.legs[r.next - 1] != null) this.note(`${who} rounded mark ${C.legs[r.next - 1]}`);
    if (r.owed > (was?.owed || 0)) this.note(`${who} owes ${r.owed} ${r.owed > 1 ? 'turns' : 'turn'}`);
  }
  /** A boat has left the room: what she had done in the race is kept. */
  left(id, name, boat, r, n) { this.tracks.delete(id); this.haz.delete(id); if (this.me && r && r.n === n) this.gone.set(id, { ...r, id: -id, name, boat, code: r.time == null && !r.code ? 'left' : r.code }); }

  /** A race begun: nothing of the last one stands. */
  begun() { this.gone.clear(); this.tracks.clear(); this.log.length = 0; }
  /** Put the results of the race that was on away among the day's. */
  keep() { const rows = this.app.standings(), R = this.app.race; if (R.on && rows.some((r) => r.time != null || r.code)) this.results.push({ course: R.board, rows: rows.map((r) => ({ place: r.place, name: r.name, boat: r.boat, text: r.time == null && !r.code ? (r.next < 0 ? 'DNS' : 'DNF') : r.text })) }); }

  update(dt) {
    const { net } = this; if (!net.id) return; if (this.other) net.peers.get(this.id).poses.length = 0;      // no boat of theirs in the water, whatever was still on its way
    if (this.asking && (this.asking -= dt) <= 0) { this.asking = 0; if (this.id !== net.id) { if (this.me) this._is(false); this.app.tell(`${this.acts.called(net.host)} did not answer, so there is no race committee. An older version of the simulator cannot hand it over.`, 9); } }
    if (net.isHost && this.id && (this.since += dt) > 2) { this.since = 0; net.say({ k: 'rc', id: this.id }); }
    if (!this.me || (this.beat += dt) < 0.25) return; this.beat = 0;
    for (const o of this.fleet()) { if (o.x == null || o.away) continue; let T = this.tracks.get(o.id); if (!T) this.tracks.set(o.id, (T = [])); const e = T.at(-1), d = e ? Math.hypot(o.x - e[0], o.z - e[1]) : 99; if (d > 250) T.length = 0; if (d > 6) { T.push([o.x, o.z]); if (T.length > 2000) T.splice(0, 200); } }
  }

  /** The boats in the room, as they lie: [{ id, name, boat, x, z, heading, kn, away, line, haz }]; x null while she is on another chart or on her way. line: metres her bow is past the start line, when there is one. */
  fleet() {
    const { net, f } = this, C = this.app.race.course, tag = this.acts.tag(), out = [];
    for (const p of net.peers.values()) {
      if (!p.me || p.id === this.id || this.app.mates?.crewing(p.id)) continue; const o = { id: p.id, name: this.acts.called(p.id), boat: p.me.boat, lwl: p.me.lwl, x: null, z: null, heading: 0, kn: 0, away: false, haz: this.haz.get(p.id) || '' }; out.push(o);
      if (!net.sample(p, f) || poseWorld(f) !== tag) continue; const v = poseSpeed(f), [x, y, z, w] = poseTurn(f), h = Math.atan2(-2 * (x * z + y * w), 1 - 2 * (x * x + y * y));
      Object.assign(o, { x: f[1], z: f[3], heading: turn(h / DEG), kn: Math.hypot(v[0], v[2]) / KN, away: p.age > AWAY }); if (!C) continue;
      const d = [o.x - C.mid[0], o.z - C.mid[1]], bow = (Math.sin(h) * C.up[0] - Math.cos(h) * C.up[1]) * p.me.lwl * 0.55; o.line = d[0] * C.up[0] + d[1] * C.up[1] + Math.abs(bow);
    }
    return out;
  }

  // ---------------------------------------------------------- the course
  /** Water wanted under the marks: enough for the deepest boat here. */
  get need() { const d = [...this.net.peers.values()].filter((p) => p.me && p.id !== this.id).map((p) => SAILING[p.me.boat]?.keel?.draft ?? DRAFT); return Math.max(3, ...d.map((x) => x + 1)); }
  /** How long the start line should be for this fleet (race.js begin). */
  get lineFor() { const all = [...this.net.peers.values()].filter((p) => p.me && p.id !== this.id && !this.app.mates?.crewing(p.id)).map((p) => p.me.lwl); return { fleet: all.reduce((a, l) => a + l, 0), longest: Math.max(0, ...all) }; }
  /** A course from the card, where there is room for it: near the fleet, or as near the last one as may be. Returns why not, or null. */
  plan(card, beat, startAt, finishAt) {
    const { app } = this, wx = app.wx, here = this.fleet().filter((o) => o.x != null), at = this.draft ? this.draft.laid.mid : here.length ? [here.reduce((s, o) => s + o.x, 0) / here.length, here.reduce((s, o) => s + o.z, 0) / here.length] : [app.boat.p[0], app.boat.p[2]];
    const R = new Race(app.race.depthAt); R.officiate(); const how = { card, beat, start: 'five', prep: 'P', ...this.lineFor }, boat = { id: app.boat.id, polar: app.boat.polar, p: [at[0], 0, at[1]], spec: { lwl: how.longest || 8, keel: { draft: this.need - 1 } } }, tws = Math.max(2, wx.tws / KN);
    if (this.draft && !clubCourse(card)) { const up = upOf(wx.from), next = { card, laid: { from: turn(wx.from), tws, mid: [...at], beat: BEATS[beat][1] * NM, full: BEATS[beat][1] * NM, half: this.draft.laid.half } }; if (!check(next, app.boat, app.race.depthAt, this.need).stop.length) { this.draft = next; return null; } boat.p = [at[0] - up[0] * 110, 0, at[1] - up[1] * 110]; }      // the line stays where it was put, if the course fits
    const K = clubCourse(card), buoys = K && app.buoys?.forCourse(card, startAt, finishAt); if (K && !buoys) return 'That course is on a club’s card, and its buoys are not here.';
    const no = K ? R.beginAt(boat, wx.from, tws, how, buoys) : CARD[card] ? R.begin(boat, wx.from, tws, how) : 'There is no such course.'; if (no) return no; this.draft = { card, laid: R.laid }; return null;
  }
  get problems() { return this.draft ? check(this.draft, this.app.boat, this.app.race.depthAt, this.need, this.app.wx.from) : { stop: [], mind: [] }; }
  /** May the course be changed as a whole: before there is one, while it is postponed, and up to the warning signal. */
  get open() { const R = this.app.race; return !R.on || (!R.over && (R.postponed || R.t < -STARTS[R.how.start].warn)); }
  /** Why a mark may not be moved now, or ''. Once boats are racing, only one that none of them is sailing to (rule 33). */
  held(what) {
    const R = this.app.race; if (this.open) return ''; if (R.over) return 'The race is over.'; if (['line', 'pin', 'boat', 'finish'].includes(what)) return 'The lines stay where they are once the warning signal has been made. Postpone, or call everyone back, to move them.';
    if (R.t < 0) return 'Postpone the start to change the course.'; const on = this.app.standings().filter((r) => !r.code && r.time == null && (r.next < 0 ? 0 : r.next) < R.course.legs.length && `${R.course.legs[Math.max(0, r.next)]}` === `${what}`);
    return on.length ? `${on.map((r) => r.name).join(', ')} ${on.length > 1 ? 'are' : 'is'} sailing to mark ${what}. It can be moved when nobody is (rule 33).` : '';
  }
}
