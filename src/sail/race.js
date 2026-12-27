// Racing round the buoys: lays the course, runs the starting sequence and judges the race. No graphics here
// (committee.js draws it). Rule numbers are those of The Racing Rules of Sailing 2025-2028; the sequence made with
// sounds alone is US Sailing's Appendix U. Each boat is judged in her own browser: sailing together, the host lays the
// course and the others take it (take), all on one clock, and what happens between boats comes from rules.js (foul).

import { polarSpeed, bestAngles } from './crew.js';
import { wrap } from './boat.js';
import { clubCourse, courseText, cardName, OWN } from './coursecard.js';
import { corrected, RANGE } from './phrf.js';
import { cleanStars, cleanStar } from './stars.js';

const DEG = Math.PI / 180, KN = 0.514444, NM = 1852;
export const clock = (s) => `${Math.floor(Math.abs(s) / 60)}:${String(Math.floor(Math.abs(s) % 60)).padStart(2, '0')}`;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = (a) => Math.hypot(a[0], a[1]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const starboardOf = (d) => [-d[1], d[0]], portOf = (d) => [d[1], -d[0]];      // the directions to the right and left of d (x east, z south)

/** The race card. Marks are left to port: 1 to windward, 2 the wing mark, 3 to leeward. Every race finishes back at the starting line. The codes are this simulator's own. */
export const CARD = {
  W1: { name: 'Once up and down', legs: [1] }, W2: { name: 'Twice up and down', legs: [1, 3, 1] }, W3: { name: 'Three times', legs: [1, 3, 1, 3, 1] },
  T1: { name: 'Triangle', legs: [1, 2] }, O1: { name: 'Triangle, then up and down', legs: [1, 2, 3, 1] },
};
export const BEATS = { short: ['Short', 0.3], medium: ['Medium', 0.5], long: ['Long', 1] };                // length of the beat, nautical miles
const S = 0.8, L = 2.5, row = (n, l, gap = 0.45, at = 0) => Array.from({ length: n }, (_, i) => [at + i * (l + gap), l]);      // sounds: [when, how long]; short and long as committee boats blow them
/** The sound for each boat as she finishes, hers or another's. */
export const FINISH = row(1, S);
/** Starting sequences: seconds before the start. warn: warning signal; prep: from when she is racing. */
export const STARTS = {
  five: { name: '5 minutes, flags', warn: 300, prep: 240, flags: true }, three: { name: '3 minutes, sounds', warn: 180, prep: 120, flags: false }, one: { name: '1 minute, practice', warn: 70, prep: 60, flags: true },
};
export const PREPS = { P: 'P', I: 'I', U: 'U', black: 'Black' };
export const PREP_MEANS = { P: 'if over at the start, go back', I: 'if over in the last minute, go back round an end (30.1)', U: 'over in the last minute and she is out (30.3)', black: 'over in the last minute and she is out, restart or not (30.4)' };
export const SIGNAL_BOAT = { length: 10.5, beam: 3.6, ahead: 5 };  // ahead: bow to the mast, which is the end of the line
/** What the host of a fleet race may allow the boats in it, as she lays it. Unless she does, none of them: a boat racing with others does without hazards, the crew trimming and the autopilot from the laying of the course, and without engines and moving the boat from her preparatory signal, until she has finished or is out. Racing alone, everything is allowed. */
export const ALLOWS = { hazards: 'Hazards', trim: 'Crew trims', steer: 'Autopilot', engine: 'Engines', move: 'Moving the boat' };
const WITHOUT = { hazards: 'hazards', trim: 'the crew trimming', steer: 'the autopilot', engine: 'engines', move: 'moving the boat' };
export const cleanAllow = (v) => (Array.isArray(v) ? Object.keys(ALLOWS).filter((k) => v.includes(k)) : []);
/** What a fleet race allows, in words. */
export function allowText(allow = []) {
  const no = Object.keys(ALLOWS).filter((k) => !allow.includes(k)), late = no.filter((k) => k === 'engine' || k === 'move'); if (!no.length) return 'Anything is allowed in this race';
  return `Not in this race: ${no.map((k) => WITHOUT[k]).join(', ')}${late.length ? ` (${late.map((k) => WITHOUT[k]).join(' and ')} until the preparatory signal)` : ''}`;
}
const MARK_R = 0.95, PIN_R = 0.6;
const SAME = 15;      // seconds within which two touches are one incident

/** The signals of a sequence, earliest first: { t, sounds, up, down, say }. */
export function signals(start, prep) {
  if (start === 'three') return [
    { t: -190, sounds: row(6, 0.2, 0.2), say: 'Attention. The three minute sequence is about to begin.' }, { t: -180, sounds: row(3, L), say: 'Warning. 3 minutes.' }, { t: -120, sounds: row(2, L), say: 'Preparatory. 2 minutes. You are racing now: engine off.' },
    { t: -90, sounds: [...row(1, L), ...row(3, S, 0.35, L + 0.6)], say: '1 minute 30.' }, { t: -60, sounds: row(1, L), say: 'One minute.' }, { t: -30, sounds: row(3, S), say: '30 seconds.' }, { t: -20, sounds: row(2, S), say: '20 seconds.' }, { t: -10, sounds: row(1, S), say: '10 seconds.' },
    ...[5, 4, 3, 2, 1].map((k) => ({ t: -k, sounds: row(1, 0.3), say: `${k}` })), { t: 0, sounds: row(1, L), start: true },
  ];
  const one = row(1, S), up = `${PREPS[prep]} flag up: ${PREP_MEANS[prep]}`;
  return [...(start === 'one' ? [{ t: -70, sounds: one, up: ['class', prep], say: `Warning and preparatory together, for practice. ${up}.` }] : [{ t: -300, sounds: one, up: ['class'], say: 'Warning signal. 5 minutes.' }, { t: -240, sounds: one, up: [prep], say: `4 minutes, and you are racing: engine off. ${up}.` }]),
    { t: -60, sounds: row(1, L), down: [prep], say: 'One minute: preparatory flag down.' }, { t: 0, sounds: one, down: ['class'], start: true }];
}

/** Seconds a boat needs at best from A to B by her polars: tacking or gybing at her best angles where the course lies too close to the wind. */
export function parLeg(id, A, B, from, tws) {
  const d = sub(B, A), l = len(d), a = Math.abs(wrap(Math.atan2(d[0], -d[1]) / DEG - from)), { up, down } = bestAngles(id, tws), at = a < up ? up : a > down ? down : a;
  const v = polarSpeed(id, tws, at) * KN; return v < 0.05 ? Infinity : at === a ? l / v : (l * Math.cos(a * DEG)) / (v * Math.cos(at * DEG));
}

/** A race as whoever runs it tells it to the others, with nothing taken on trust: { n, t0, w, how, laid, ap, off, rev, gather, recall, stars }, or null. stars: where the bonus stars are, in a race that has them (stars.js); rev: how many times the course has been changed since it was laid; gather: how many times the fleet has been brought to the line; recall: postponed by a general recall. n: its number; t0: when the starting signal is, on the clock the room shares (ms); w: which chart. */
export function cleanShared(m) {
  const h = m?.how, l = m?.laid, num = (...v) => v.every(Number.isFinite), fixed = h?.card === OWN || clubCourse(h?.card) ? cleanFixed(l?.fixed) : null; if (!h || !l || !(CARD[h.card] || fixed) || !BEATS[h.beat] || !STARTS[h.start] || !PREPS[h.prep]) return null;
  if (!num(m.n, m.t0, m.w, l.from, l.tws, l.beat, l.full, l.half) || !Array.isArray(l.mid) || !num(l.mid[0], l.mid[1]) || m.n <= 0 || l.beat < 100 || l.beat > (fixed ? 40 : 3) * NM || l.half < 20 || l.half > 200 || l.tws <= 0) return null;
  return { n: m.n, t0: m.t0, w: m.w, how: { card: h.card, beat: h.beat, start: h.start, prep: h.prep, allow: cleanAllow(h.allow), ...(typeof h.damage === 'boolean' ? { damage: h.damage } : {}), ...(h.stars === true ? { stars: true } : {}) }, ...(h.stars === true ? { stars: cleanStars(m.stars) } : {}), laid: { from: ((l.from % 360) + 360) % 360, ...(num(l.wind) ? { wind: ((l.wind % 360) + 360) % 360 } : {}), tws: Math.min(80, l.tws), mid: [l.mid[0], l.mid[1]], beat: l.beat, full: Math.max(l.beat, Math.min((fixed ? 40 : 3) * NM, l.full)), half: l.half, ...(fixed ? { fixed } : {}), ...(fixed && Array.isArray(l.fin?.mid) && num(l.fin.mid[0], l.fin.mid[1], l.fin.half) && Math.abs(l.fin.mid[0]) < 40000 && Math.abs(l.fin.mid[1]) < 40000 && l.fin.half >= 20 && l.fin.half <= 200 ? { fin: { mid: [l.fin.mid[0], l.fin.mid[1]], half: l.fin.half } } : {}) }, ap: !!m.ap, off: !!m.off, rev: count(m.rev), gather: count(m.gather), recall: !!m.recall };
}
const count = (v) => (Number.isInteger(v) && v > 0 && v < 1e6 ? v : 0);
/** The marks of a club's course, or of the committee's own, as they were laid: { marks: { name: [x, z] }, legs, sides }, or null. */
function cleanFixed(f) {
  const names = Object.keys(f?.marks || {}), ok = (n) => typeof n === 'string' && /^[A-Z0-9]{1,3}$/.test(n) && names.includes(n), at = (q) => Array.isArray(q) && q.length === 2 && q.every((v) => Number.isFinite(v) && Math.abs(v) < 40000);
  if (!names.length || names.length > 24 || !names.every((n) => /^[A-Z0-9]{1,3}$/.test(n) && at(f.marks[n])) || !Array.isArray(f.legs) || !f.legs.length || f.legs.length > 24 || !f.legs.every(ok) || !Array.isArray(f.sides) || f.sides.length !== f.legs.length || !f.sides.every((d) => d === 'p' || d === 's')) return null;
  return { marks: Object.fromEntries(names.map((n) => [n, [f.marks[n][0], f.marks[n][1]]])), legs: [...f.legs], sides: [...f.sides] };
}
/** How a boat is doing in a race, as she tells the others: { n, next, dist, time, code, owed, of, phrf, est, back, late, star, splits }, or null. star: what she has to do with bonus stars (stars.js); phrf: her rating (phrf.js), null from a version that sends none; est: it is an estimate; back: over at the start, and to go back; late: seconds after the signal that she started; splits: when she rounded each mark. */
export function cleanRan(m) {
  const int = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo); if (!Number.isFinite(m?.n)) return null;
  return { n: m.n, next: int(m.next, -1, 24), dist: int(m.dist, 0, 99999), time: Number.isFinite(m.time) && m.time > 0 ? m.time : null, code: typeof m.code === 'string' ? m.code.replace(/[^A-Za-z]/g, '').slice(0, 9) : '', owed: int(m.owed, 0, 9), of: Number.isFinite(m.of) && m.of > 0 ? m.of : null, phrf: Number.isFinite(m.phrf) ? int(m.phrf, ...RANGE) : null, est: !!m.est,
    back: !!m.back, late: Number.isFinite(m.late) && m.late >= 0 ? m.late : null, star: cleanStar(m.star), splits: Array.isArray(m.splits) ? m.splits.filter((v) => Number.isFinite(v) && v > 0).slice(0, 25) : [] };
}
/**
 * A fleet in order: those who have finished, those still sailing (furthest round first), those yet to start, those who are out. Boats of one
 * kind are placed by their times. A mixed fleet is placed by corrected time, from each boat's PHRF rating (phrf.js); if any of them sends no
 * rating (an older version), by how near each came to what her polars allow. Each gets `place`, `text`, `corrected` (seconds, or null) and
 * `scored`: 'time', 'phrf' or 'polar', the same for all.
 */
export function standings(rows, legs) {
  const mixed = new Set(rows.map((r) => r.boat)).size > 1, scored = !mixed ? 'time' : rows.every((r) => Number.isFinite(r.phrf)) ? 'phrf' : 'polar';
  const rank = (r) => (r.code ? 3 : r.time != null ? 0 : r.next >= 0 ? 1 : 2), fix = (r) => (scored === 'phrf' && r.time != null ? corrected(r.time, r.phrf) : null);
  const key = (r) => (rank(r) === 0 ? fix(r) ?? (scored === 'polar' && r.of ? r.of : r.time) : rank(r) === 1 ? -r.next * 1e6 + r.dist : 0), rating = (r) => `PHRF ${r.phrf}${r.est ? ' est.' : ''}`;
  const done = (r) => (scored === 'phrf' ? `${clock(fix(r))} corrected (${clock(r.time)}, ${rating(r)})` : `${clock(r.time)}${scored === 'polar' && r.of ? `, ${Math.round(r.of * 100)}%` : ''}`);
  const sailing = (r) => `${r.next < 0 ? 'yet to start' : `${r.next < legs.length ? `mark ${legs[r.next]}` : 'finish'} ${r.dist} m`}${r.owed ? `, ${r.owed} ${r.owed > 1 ? 'turns' : 'turn'} owed` : ''}${scored === 'phrf' ? `, ${rating(r)}` : ''}`;
  return [...rows].sort((a, b) => rank(a) - rank(b) || key(a) - key(b)).map((r, i) => ({ ...r, place: i + 1, scored, corrected: fix(r), text: r.code ? (r.code === 'Abandoned' ? 'abandoned' : r.code) : r.time != null ? done(r) : sailing(r) }));
}

export class Race {
  /** depthAt(x, z): the water there, 0 or less where no mark may lie. starry: set where bonus stars (stars.js) can be seen, so that a race that has them says so. */
  constructor(depthAt) { this.depthAt = depthAt; this.judges = true; this.starry = false; this.events = []; this.past = []; this.stop(); }
  stop() { this.on = false; this.shared = false; this.n = 0; this.back = false; this.flags = new Set(); this.view = null; this.course = null; this.over = false; this.events.length = 0; }

  /** Run the signals for others, or (true) judge a boat as well. The race committee's own browser has no boat in the race. */
  officiate(judges = false) { this.judges = judges; }
  /** Lay a course already worked out (`laid`, as below) and begin the sequence t seconds from the start: the committee's, office.js. */
  lay(boat, laid, how, t) { this._lay(boat, laid, how, t); this.judge(boat); }
  /** Change the course under a race that is on, without starting it again: marks moved, or before the start anything. Who has rounded what stands. */
  shift(boat, laid, how = this.how) {
    if (!this.on) return; const was = this.course, seq = how.start !== this.how.start || how.prep !== this.how.prep, moved = JSON.stringify(this.laid) !== JSON.stringify(laid) || how.card !== this.how.card, allow = JSON.stringify(cleanAllow(how.allow)) !== JSON.stringify(cleanAllow(this.how.allow));
    this.how = { ...how }; this._course(boat, laid, how); if (was.rooms) this.course.rooms = {};
    if (moved) { this.rel = null; this.was = this.wasF = null; if (this.next > this.course.legs.length) this.next = this.course.legs.length; }
    if (seq) { this.seq = signals(how.start, how.prep); this.prepAt = -STARTS[how.start].prep; this.due = 0; while (this.seq[this.due]?.t < this.t) this.due++; }
    if (moved && this.judges) this._tell(`The committee has changed the course: ${this.board}.${this.started && !this.over ? ` ${this._to()}.` : ''}`, 9, 1);
    if (seq && this.judges) this._tell(`The start is now ${STARTS[how.start].name}${STARTS[how.start].flags ? `, preparatory flag ${PREPS[how.prep]}: ${PREP_MEANS[how.prep]}` : ''}.`, 8);
    if (allow && this.judges && how.allow) this._tell(`${allowText(how.allow)}.`, 9, 1);
    this.judge(boat);
  }
  /** Lay the course to windward of the boat and begin the sequence. how: { card, beat, start, prep }, and for a fleet { fleet: all their waterlines end to end, longest: the longest of them }, metres, which the line is made long enough for. Returns why not, or null. */
  begin(boat, from, tws, how) {
    const C = CARD[how.card], up = [Math.sin(from * DEG), -Math.cos(from * DEG)], right = starboardOf(up), p = [boat.p[0], boat.p[2]], line = Math.min(260, Math.max(60, Math.max(boat.spec.lwl, how.longest || 0) * 7, (how.fleet || 0) * 1.5)), full = BEATS[how.beat][1] * NM, need = Math.max(4, boat.spec.keel.draft + 2), wing = C.legs.includes(2);
    const place = (mid, u, r) => add(add(mid, up, u), right, r), clear = (mid, B) => { const wide = Math.max(line / 2 + 40, B * 0.3), left = wing ? Math.max(wide, B * 0.5 + 50) : wide; for (let u = -130; u <= B + 70; u += 50) for (let r = -left; r <= wide + 1; r += Math.min(60, (left + wide) / 4)) if (this.depthAt(...place(mid, u, r)) < need) return false; return true; };
    let found = null; for (const k of [1, 0.8, 0.62, 0.48, 0.36, 0.26]) { const B = full * k; if (B < 180) break; for (const [u, r] of [[110, 0], [110, 120], [110, -120], [40, 250], [40, -250], [-150, 0]]) { const mid = place(p, u, r); if (clear(mid, B)) { found = { mid, B }; break; } } if (found) break; }
    if (!found) return 'There is not enough open water here to lay a course. Sail further out, or start somewhere else.';
    const { mid, B } = found; this._lay(boat, { from, tws, mid, beat: B, full, half: line / 2 }, how, how.start === 'one' ? -75 : signals(how.start, how.prep)[0].t - 20);
    this._tell(`Course ${how.card}: ${this.board}. ${B < full * 0.99 ? 'Shortened to fit the water. ' : ''}${STARTS[how.start].name}.${how.allow ? ` ${allowText(how.allow)}.` : ''}`, how.allow ? 12 : 9); this.judge(boat); return null;
  }
  /**
   * Begin a race round a club's course (coursecard.js) and its buoys where they lie: at: { marks: { name: [x, z] }, start: [x, z] }, the start
   * being where the signal boat anchors. The line runs from her square to the wind, the pin to port of her looking upwind; boats finish
   * through it, coming from the last mark. how as for begin. Returns why not, or null.
   */
  beginAt(boat, from, tws, how, at) {
    const K = clubCourse(how.card); if (!K) return 'There is no such course on the card.'; const up = [Math.sin(from * DEG), -Math.cos(from * DEG)], right = starboardOf(up), line = Math.min(260, Math.max(60, Math.max(boat.spec.lwl, how.longest || 0) * 7, (how.fleet || 0) * 1.5)), need = Math.max(3, boat.spec.keel.draft + 1);
    let half = line / 2; while (half > 30 && this.depthAt(...add(at.start, right, -2 * half)) < need) half *= 0.8; const mid = add(at.start, right, -half), first = at.marks[K.legs[0]], marks = Object.fromEntries(K.legs.map((m) => [m, at.marks[m]]));
    if (K.legs.some((m) => !marks[m])) return 'Some marks of that course are not here.';
    let fin = null; if (at.finish) { let fh = line / 2; while (fh > 30 && this.depthAt(...add(at.finish, right, -2 * fh)) < need) fh *= 0.8; fin = { mid: add(at.finish, right, -fh), half: fh }; }      // a finish line of its own, laid as the start is: the finish boat's end on the spot, the pin to port
    const total = [mid, ...K.legs.map((m) => marks[m]), fin ? fin.mid : mid].reduce((s, q, i, A) => s + (i ? len(sub(q, A[i - 1])) : 0), 0);
    this._lay(boat, { from, tws, mid, beat: Math.max(100, len(sub(first, mid))), full: Math.max(100, total), half, fixed: { marks, legs: K.legs, sides: K.sides }, ...(fin ? { fin } : {}) }, how, how.start === 'one' ? -75 : signals(how.start, how.prep)[0].t - 20);
    this._tell(`Course ${K.code}: ${this.board}. ${this.rounding}. ${STARTS[how.start].name}.${how.allow ? ` ${allowText(how.allow)}.` : ''}`, how.allow ? 14 : 11); this.judge(boat); return null;
  }
  /** The course in the few numbers it is laid from, for other boats to lay the same one (take). */
  get laid() { const C = this.course; return C ? { from: C.from, ...(C.wind !== C.from ? { wind: C.wind } : {}), tws: C.tws, mid: [...C.mid], beat: C.beat, full: C.full, half: C.half, ...(C.fixed ? { fixed: C.fixed } : {}), ...(C.split ? { fin: { mid: [...C.F.mid], half: C.F.half } } : {}) } : null; }
  /** Sail a course somebody else has laid: `laid` and `how` as they have them, t seconds after the starting signal (before it, less than 0). */
  take(boat, laid, how, t) {
    this._lay(boat, laid, how, t); this.shared = true; const say = STARTS[how.start].flags; for (const g of this.seq) if (say && g.t < t) { for (const f of g.up || []) this.flags.add(f); for (const f of g.down || []) this.flags.delete(f); }
    this._tell(`A race: course ${cardName(how.card)}, ${this.board}. ${t < 0 ? `The start is in ${clock(-t)}` : `It started ${clock(t)} ago`}.${this.starry && how.stars ? ' Bonus stars are out: sail through one for a hazard to send to another boat.' : ''}${how.allow ? ` ${allowText(how.allow)}.` : ''}`, 12); this.judge(boat);
  }
  _lay(boat, laid, how, t) { this.stop(); this.how = { ...how }; this.id = boat.id; this._course(boat, laid, how); this.seq = signals(how.start, how.prep); this.prepAt = -STARTS[how.start].prep; this.on = true; this._sequence(t); }
  /** The course from the numbers it is laid from. from: the way the line faces, which is the wind as the course was laid unless `wind` says otherwise. */
  _course(boat, { from, wind = from, tws, mid, beat: B, full, half, fixed, fin: F0 }, how) {
    const up = [Math.sin(from * DEG), -Math.cos(from * DEG)], right = starboardOf(up), place = (u, r) => add(add(mid, up, u), right, r), lee = Math.max(60, B * 0.14), legs = fixed ? fixed.legs : CARD[how.card].legs;
    const marks = fixed ? fixed.marks : { 1: place(B, 0), 2: place((B + lee) / 2, -(B - lee) / 2), 3: place(lee, 0) }, last = marks[legs[legs.length - 1]];
    // sides: which way each mark is left; beats: whether it is reached on a beat (18.1(a)); fin: 1 to finish coming down to the line, -1 coming up to it
    this.course = { card: how.card, from, wind, tws, up, right, mid, half, beat: B, full, pin: place(0, -half), boat: place(0, half), marks, legs, sides: fixed ? fixed.sides : legs.map(() => 'p'), fixed: fixed || null };
    const fm = F0 ? F0.mid : mid, fh = F0 ? F0.half : half, fp = (u, r) => add(add(fm, up, u), right, r); this.course.split = !!F0; this.course.F = { mid: fm, half: fh, pin: fp(0, -fh), boat: fp(0, fh) }; this.course.fin = dot(sub(last, fm), up) >= 0 ? 1 : -1;      // the finish line: the start's, or one of its own (F0)
    const pts = [mid, ...legs.map((m) => marks[m]), fm]; this.course.path = pts; this.course.par = pts.slice(1).map((q, i) => parLeg(boat.polar, pts[i], q, wind, tws));
    this.course.beats = legs.map((m, i) => (fixed ? dot(unit(sub(pts[i + 1], pts[i])), [Math.sin(wind * DEG), -Math.cos(wind * DEG)]) > Math.cos(60 * DEG) : m === 1));
  }
  /** What the signal boat's course board says. */
  get board() { const C = this.course; if (C.fixed) { const K = clubCourse(C.card); return `${courseText(K || C)}, ${(K?.nm ?? C.full / NM).toFixed(2)} NM${K?.nm ? ' on the card' : ''}`; } return `mark 1 bears ${String(Math.round(C.from) % 360).padStart(3, '0')}°, ${(C.beat / NM).toFixed(2)} NM`; }
  /** What the signal boat's board shows, in two lines. */
  get face() { const C = this.course; if (C.fixed) { const K = clubCourse(C.card); return [K?.code || `${(C.full / NM).toFixed(1)} NM`, courseText(K || C).replace(/-/g, ' ')]; } return [C.card, `${String(Math.round(C.from) % 360).padStart(3, '0')}°  ${(C.beat / NM).toFixed(2)} NM`]; }
  /** Which way round the marks go, in words. */
  get rounding() { const C = this.course, star = [...new Set(C.legs.filter((m, i) => C.sides[i] === 's'))]; return `Round ${C.legs.join(', ')}, ${star.length ? `${star.join(' and ')} to starboard, the others to port` : 'all left to port'}, and finish ${C.split ? 'through the finish line, between its two blue-flagged marks' : C.fixed ? 'through the line you started on' : 'where you started'}`; }
  _sequence(t) { Object.assign(this, { t, due: 0, next: -1, ready: false, round: false, code: null, why: '', penalty: null, touching: null, motor: 0, splits: [], log: [], wound: 0, postponed: false, recalled: false, over: false, crossed: null, was: null, wasF: null, rel: null }); this.flags = new Set(['orange']); while (this.seq[this.due]?.t < t) this.due++; }
  /** Racing, as the rules have it: from her preparatory signal until she has finished, or is out. */
  get racing() { return this.on && !this.over && !this.postponed && !this.code && this.t >= this.prepAt; }
  /** Taking a penalty: she must keep clear of boats that are not (21.2). */
  get turning() { return !!this.penalty && Math.abs(this.penalty.acc) > 20; }
  _tell(text, secs = 6, level = 0) { this.events.push({ text, secs, level }); }
  _sound(sounds) { this.events.push({ sounds }); }
  _note(text) { this.log.push(`${this.t < 0 ? '−' : ''}${clock(this.t)} ${text}`); }
  get started() { return this.next >= 0; }
  /** May she have `what` (one of ALLOWS) now? */
  may(what) { if (!this.on || !this.shared || this.over || this.code || this.how?.allow?.includes(what)) return true; return (what === 'engine' || what === 'move') && (this.t < this.prepAt || this.postponed); }

  // ---------------------------------------------------------- what the committee can be asked to do
  postpone() { if (!this.on || this.t >= 0 || this.over || this.postponed) return; this._sequence(this.t); this.postponed = true; this.flags.add('AP'); this._sound(row(2, S)); this._tell('Postponed: AP up.', 6); }
  /** Everyone back (rule 29.2): too many over at the start to tell who. The next warning is a minute after the flag comes down. Boats out under a black flag stay out (30.4). */
  recall() {
    if (!this.on || this.t < 0 || this.over || this.postponed) return; const out = this.code === 'BFD' ? [this.code, this.why] : null; this._sequence(-1); this.postponed = this.recalled = true; if (out) [this.code, this.why] = out;
    this.flags.add('first'); this._sound(row(2, S)); this._tell('General recall: everyone back behind the line. There will be another start.', 9, 2);
  }
  resume() { if (!this.postponed) return; if (this.recalled) return this._again(); this._sequence(-STARTS[this.how.start].warn - 60); this._sound(row(1, S)); this._tell('AP down. The warning signal comes in one minute.', 6); }
  _again() { const out = this.code === 'BFD' ? [this.code, this.why] : null; this._sequence(-STARTS[this.how.start].warn - 60); if (out) [this.code, this.why] = out; this._sound(row(1, S)); this._tell('First substitute down. The warning signal comes in one minute.', 6); }
  abandon() { if (!this.on || this.over) return; this.postponed = false; this.over = true; this.flags = new Set(['N']); this.code = 'Abandoned'; this._sound(row(3, S)); this._tell('Race abandoned: N up.', 6); }
  /** Go on to the next signal. Not in the last minute, which is the one that matters. */
  get canSkip() { const n = this.seq?.[this.due]; return this.on && !this.over && !this.postponed && !!n && n.t <= -60 && this.t < n.t - 5; }
  skip() { if (this.canSkip) this.t = this.seq[this.due].t - 3; }

  // ---------------------------------------------------------- judging
  /** Points round the outside of the hulls, against the line: u metres past it (to windward), r along it from its middle. */
  outline(b, mid = this.course.mid) {
    const C = this.course, H = b.hull, W = b.spec, out = [];
    for (const sd of H.sides) for (const [x, s] of [[0, W.lwl], [0.95, W.lwl * 0.5], [-0.95, W.lwl * 0.5], [0.75, 0], [-0.75, 0]]) { const w = b.toWorld(sd * W.hull.c + x * H.bMax, -W.kg, b.lcg - s), q = [b.p[0] + w[0], b.p[2] + w[2]], d = sub(q, mid); out.push({ q, u: dot(d, C.up), r: dot(d, C.right) }); }
    return out;
  }
  _inside(q) { const C = this.course, T = [C.pin, C.boat, C.marks[C.legs[0]]], side = (a, b) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), s = [side(T[0], T[1]), side(T[1], T[2]), side(T[2], T[0])]; return s.every((v) => v > 0) || s.every((v) => v < 0); }

  /** now: seconds after the starting signal by a clock the boats share, when they sail together; alone, the race keeps its own. */
  step(dt, b, now) {
    if (!this.on) return; if (this.over) { this.sinceOver = (this.sinceOver || 0) + dt; return this.judge(b); } this.sinceOver = 0;
    if (!this.postponed) this.t = now ?? this.t + dt;
    while (!this.postponed && this.due < this.seq.length && this.seq[this.due].t <= this.t) this._signal(this.seq[this.due++], b);
    if (!this.judges) { if (this.gun) { this.gun = false; this._tell('Start.', 5); } return this.judge(b); }
    const P = this.outline(b), C = this.course, half = C.half, pre = P.every((q) => q.u <= 0), past = P.some((q) => q.u > 0), on = P.some((q) => q.u > 0 && Math.abs(q.r) <= half), was = this.was;
    if (!this.postponed && this.t >= -60 && this.t < 0) this._lastMinute(P, past);
    { const v = b.toWorld(...b.v); this.back = !this.started && !this.over && (this.t >= 0 || this.round) && past && v[0] * C.up[0] + v[2] * C.up[1] < 0; }      // going back to start (21.1)
    if (this.t >= 0 && !this.started) {
      if (this.gun) { this.gun = false; this._gun(on, past); }
      if (pre && !this.round && !this.ready) { this.ready = true; if (this.flags.delete('X')) this._tell('Clear. You may start.', 5); }
      if (this.flags.has('X') && this.t > 240) this.flags.delete('X');
      if (this.ready && was && P.some((q, i) => q.u > 0 && was[i].u <= 0 && Math.abs(q.r) <= half)) this._begin();
    }
    if (this.round && pre && was && !was.every((q) => q.u <= 0)) { if (P.every((q) => Math.abs(q.r) > half)) { this.round = false; this._note('went round an end'); if (this.t < 0) this._tell('Round the end: you are clear.', 5); } else this._tell('That was through the line. Rule 30.1 wants you round an end of it.', 7, 1); }
    if (this.started && this.next < C.legs.length) this._leg(b); else if (this.started && (C.split ? (this.wasF ||= this.outline(b, C.F.mid)) : was)) { const f = C.fin, Q = C.split ? this.outline(b, C.F.mid) : P, W = C.split ? this.wasF : was, fh = C.F.half; this.wasF = Q; if (Q.some((q, i) => f * q.u <= 0 && f * W[i].u > 0 && Math.abs(q.r) <= fh)) this._finish(); else if (Q.every((q) => f * q.u <= 0) && W.some((q) => f * q.u > 0) && Q.every((q) => Math.abs(q.r) > fh)) this._tell(`You passed outside the line. Go back and cross it between ${C.split ? 'the two finish marks' : 'the blue flag and the pin'}.`, 8, 1); }
    if (C.split && this.started && this.next === C.legs.length - 1) this.wasF = this.outline(b, C.F.mid);
    this.was = P; if (!this.over) { this._touch(b, P); this._turn(dt, b); this._engine(dt, b); } this.judge(b);
  }
  _signal(s, b) {
    const flags = STARTS[this.how.start].flags; if (flags) { for (const f of s.up || []) this.flags.add(f); for (const f of s.down || []) this.flags.delete(f); } this._sound(s.sounds); if (s.say) this._tell(s.say, s.t < -60 ? 8 : s.t < -9 ? 4 : 1.2); if (s.start) this.gun = true;
  }
  _lastMinute(P, past) {
    if (this.how.start === 'three') return; const f = this.how.prep;
    if (f === 'I' && past && !this.round) { this.round = true; this._note('over in the last minute'); this._tell('Over the line in the last minute. Sail round either end to get back (30.1).', 8, 1); }
    if ((f === 'U' || f === 'black') && !this.code && P.some((q) => this._inside(q.q))) this._out(f === 'U' ? 'UFD' : 'BFD', `over the line in the last minute (${f === 'U' ? '30.3' : '30.4'})`);
  }
  _gun(on, past) {
    if (this.code) return; const back = this.round || on;
    if (back) { this._note('over at the start'); if (STARTS[this.how.start].flags) { this.flags.add('X'); this._sound(row(1, S, 0.45, 1)); } this._tell(this.round ? 'Start. X flag: you are recalled. Go back round an end of the line.' : `Start. ${STARTS[this.how.start].flags ? 'X flag: you are recalled' : 'You were over early'}. Get right back behind the line.`, 10, 2); }
    else this._tell(past ? 'Start! You are on the wrong side. Come back and cross between the flag and the pin.' : 'Start!', past ? 8 : 4, past ? 1 : 0);
  }
  _begin() { this.next = 0; this.late = this.t; this.flags.delete('orange'); this.flags.delete('X'); this.wound = 0; this.rel = null; this._note('crossed the line'); this._tell(`Started, ${this.t < 9.95 ? this.t.toFixed(1) : Math.round(this.t)} seconds after the signal. ${this._to()}.`, 7); }
  _to() { const C = this.course; return this.next < C.legs.length ? `Leave mark ${C.legs[this.next]} to ${this._side()}` : 'Finish between the blue flag and the pin'; }
  _side(i = this.next) { return this.course.sides[i] === 's' ? 'starboard' : 'port'; }

  /** Rule 28: a string along her track, pulled tight, must lie the right way round each mark. So count her crossings of a ray from the mark, pointing out of the turn. */
  _leg(b) {
    const C = this.course, M = C.path[this.next + 1], d = unit(add(unit(sub(M, C.path[this.next])), unit(sub(M, C.path[this.next + 2])))), R = C.sides[this.next] === 's' ? portOf(d) : starboardOf(d), q = sub([b.p[0], b.p[2]], M), now = { p: dot(q, R), a: dot(q, d) }, w = this.rel; this.rel = now;
    if (!w || w.p * now.p > 0 || (w.p === 0 && now.p === 0)) return; const f = w.p / (w.p - now.p || 1), out = w.a + (now.a - w.a) * f; if (out <= 0) return;
    if (now.p <= 0 && w.p > 0) { if (++this.wound < 1) return this._tell(`Unwound. Now leave it to ${this._side()}.`, 5); } else if (now.p > 0 && w.p <= 0) { this.wound--; this._note(`wrong way round mark ${C.legs[this.next]}`); return this._tell(`Wrong way round. Mark ${C.legs[this.next]} must be left to ${this._side()}: go back round it.`, 8, 1); } else return;
    this.splits.push(this.t); this._note(`rounded mark ${C.legs[this.next]}`); this.next++; this.wound = 0; this.rel = null; if (this.next === C.legs.length) this.flags.add('blue'); this._tell(`Mark ${C.legs[this.next - 1]} rounded at ${clock(this.t)}. ${this._to()}.`, 7);
  }
  _finish() {
    if (this.penalty) { this._tell(`Not finished: take your ${this.penalty.left > 1 ? 'turns' : 'turn'} first, then come back to the course side and finish again (44.2).`, 8, 1); return; }
    this.splits.push(this.t); this.time = this.t; this.over = true; this._note('finished'); this._sound(FINISH); this._tell(`${this.result}.`, 14, this.code ? 1 : 0); this.past.unshift({ card: cardName(this.how.card), beat: this.course.beat, boat: this.id, tws: this.course.tws, time: this.time, code: this.code, of: this.ofPar }); this.past.length = Math.min(this.past.length, 4);
  }
  _out(code, why) { if (this.code) return; this.code = code; this.why = why; this._note(`${code}: ${why}`); this._tell(`${code}: ${why}. Sail on for practice, or begin another race.`, 9, 2); }
  get ofPar() { return this.time / this.course.par.reduce((a, b) => a + b, 0); }
  get result() { return this.code === 'Abandoned' ? 'Race abandoned' : `${this.code ? `${this.code}, disqualified. ` : ''}Finished in ${clock(this.time)}${Number.isFinite(this.ofPar) ? `, ${Math.round(this.ofPar * 100)}% of the time her polars allow` : ''}`; }

  /** Rule 31: she must not touch a starting mark before starting, or a mark of the leg she is on. */
  _touch(b, P) {
    if (this.t < this.prepAt || this.postponed) return; const C = this.course, n = this.next, legs = C.legs, list = []; if (n <= 0 || (n === legs.length && !C.split)) list.push(['the pin', C.pin, PIN_R], ['the signal boat', null]); if (n === legs.length && C.split) list.push(['a finish mark', C.F.pin, PIN_R], ['a finish mark', C.F.boat, PIN_R]); for (const i of [n - 1, n]) if (i >= 0 && i < legs.length) list.push([`mark ${legs[i]}`, C.marks[legs[i]], MARK_R]);
    const W = b.spec, hits = (q, r) => { const o = sub(q, [b.p[0], b.p[2]]); if (len(o) > W.lwl * 1.2 + r) return false; const k = b.toBody(o[0], 0, o[1]), s = (b.lcg - k[2]) / W.lwl; return s > -r / W.lwl && s < 1 + r / W.lwl && Math.abs(k[0]) < W.hull.c * (W.mono ? 0 : 1) + (W.mono ? b.hull.half : b.hull.bMax) * (1 - 0.9 * Math.max(0, s) ** 3) + r; };
    let at = null; for (const [name, q, r] of list) if (q ? hits(q, r) : this._hitsBoat(b, P, hits)) at = name;
    if (at && !this.touching) { const more = this._owe(b, 1, 'mark'); this._note(`touched ${at}`); this._tell(`You touched ${at} (rule 31). ${more ? `Take a turn: one tack and one gybe, the same way round${this.penalty.left > 1 ? `. That makes ${this.penalty.left} turns` : ''}.` : 'The turns you owe for the other boat cover it (44.1(a)).'}`, 10, 2); }
    if (at) this.touching = at; else if (this.touching && (this.clearFor = (this.clearFor || 0) + 1) > 180) { this.touching = null; this.clearFor = 0; } if (at) this.clearFor = 0;
  }
  _hitsBoat(b, P, hits) {
    const C = this.course, B = SIGNAL_BOAT, D = b.p[0] - C.boat[0], E = b.p[2] - C.boat[1]; if (Math.hypot(D, E) > b.spec.lwl * 1.2 + B.length) return false;
    const f = C.up, r = C.right, half = B.beam / 2, aft = B.length - B.ahead; if (P.some((p) => { const o = sub(p.q, C.boat), y = dot(o, f), x = Math.abs(dot(o, r)); return x < half && y < B.ahead && y > -aft; })) return true;
    for (const [x, y] of [[0, B.ahead], [0.8, B.ahead * 0.6], [-0.8, B.ahead * 0.6], [1, 0], [-1, 0], [1, -aft / 2], [-1, -aft / 2], [0.9, -aft], [-0.9, -aft], [0, -aft]]) if (hits(add(add(C.boat, f, y), r, x * half), 0)) return true; return false;
  }
  /** She owes n more turns. A mark and a boat touched in one incident cost the boat's two, not three (44.1(a)). Returns how many were added. */
  _owe(b, n, kind) {
    const K = this.penalty, same = K && K.kind !== kind && this.t - K.t < SAME; if (!K) { this.penalty = { acc: 0, peak: 0, h: b.heading, tack: false, gybe: false, side: Math.sign(b.out.twa) || 1, left: n, all: n, way: 0, kind, t: this.t }; return n; }
    const add = same ? (kind === 'mark' ? 0 : n - 1) : n; K.left += add; K.all += add; K.t = this.t; if (kind === 'boat') K.kind = kind; return add;
  }
  /**
   * She was in the wrong when she and another boat touched (rules.js says who, and by which rule): two turns, or with
   * damage she is out (44.1(b)). Not racing, only damage counts against her (the preamble to Part 2).
   */
  foul(b, rule, why, who, damage) {
    if (!this.on || this.over || this.code) return; const by = /^\d/.test(rule) ? ` (rule ${rule})` : '';
    if (damage) return this._out('DSQ', `in the wrong against ${who}, with damage: ${why}${by}`);
    if (!this.racing) return; this._owe(b, 2, 'boat'); this._note(`in the wrong against ${who}${by}`);
    this._tell(`You were in the wrong: ${why}${by}. Get clear and take ${this.penalty.left === 2 ? 'two turns' : `your ${this.penalty.left} turns`}, each with a tack and a gybe, all the same way round (44).`, 12, 2);
  }
  /** Rule 44.2: each turn has one tack and one gybe in it, and all of them go the same way. */
  _turn(dt, b) {
    const K = this.penalty; if (!K) return; const dh = wrap(b.heading - K.h), side = Math.sign(b.out.twa) || K.side; K.h = b.heading; if (this.touching && this.clearFor === 0) return; K.acc += dh; if (Math.abs(K.acc) > Math.abs(K.peak) && K.acc * K.peak >= 0) K.peak = K.acc;
    if (Math.abs(K.peak - K.acc) > 30) Object.assign(K, { acc: 0, peak: 0, tack: false, gybe: false });      // turned back: begin again
    if (side !== K.side) { K.side = side; if (Math.abs(b.out.twa) < 90) K.tack = true; else K.gybe = true; }
    if (!(K.tack && K.gybe && Math.abs(K.acc) > 180)) return; const way = Math.sign(K.acc), wrong = K.way && way !== K.way; if (wrong) K.left = K.all; K.way = way; this._note('took a turn');
    if (--K.left > 0) { Object.assign(K, { acc: 0, peak: 0, tack: false, gybe: false }); this._tell(`${wrong ? 'That one was the other way round, so it is the first again. ' : ''}One turn done, ${K.left} to go, the same way round.`, 7); }
    else { this.penalty = null; this._tell(K.all > 1 ? 'Penalty turns done. Carry on.' : 'Penalty turn done. Carry on.', 6); }
  }
  /** Rule 42: no engine from the preparatory signal. A few seconds are let pass. */
  _engine(dt, b) {
    if ((this.shared && this.how.allow?.includes('engine')) || this.t < this.prepAt || this.postponed || this.code || Math.max(...b.c.throttle.map(Math.abs)) < 0.03) return; if (!this.motor) this._tell('Engine off! You are racing (rule 42).', 6, 2); this.motor += dt; if (this.motor > 10) this._out('DSQ', 'used the engine while racing (42)');
  }

  /** What the instruments, the plotter and the menu show. */
  judge(b) {
    if (!this.judges) return this._watch();
    const C = this.course, P = this.was || this.outline(b), u = Math.max(...P.map((q) => q.u)), r = dot(sub([b.p[0], b.p[2]], C.mid), C.right), v = b.toWorld(...b.v), close = v[0] * C.up[0] + v[2] * C.up[1], at = this.started ? C.path[Math.min(this.next + 1, C.path.length - 1)] : C.mid, d = sub(at, [b.p[0], b.p[2]]), wide = Math.abs(r) > C.half ? `, ${Math.round(Math.abs(r) - C.half)} m outside the ${r > 0 ? 'boat' : 'pin'}` : '';
    const line = u > 0 ? `${Math.max(1, Math.round(u))} m over` : `Line ${Math.round(-u)} m${close > 0.4 && !wide ? `, ${clock(-u / close)} away` : ''}${wide}`;
    const text = this.over ? this.result : this.postponed ? (this.recalled ? 'General recall: back behind the line' : 'Postponed (AP)') : this.t < 0 ? `Start in ${clock(Math.ceil(-this.t))}. ${line}` : !this.started ? `${this.ready ? 'Cross the line' : this.round ? 'Go back round an end' : 'Go back behind the line'}, ${clock(this.t)}. ${line}` : `${this.penalty ? (this.penalty.left > 1 ? `${this.penalty.left} turns owed. ` : 'Turn owed. ') : ''}${this.next < C.legs.length ? `Mark ${C.legs[this.next]}` : 'Finish'} ${Math.round(len(d))} m, ${clock(this.t)}`;
    this.view = { path: C.path, marks: C.marks, used: [...new Set(C.legs)], ends: [C.pin, C.boat], fends: C.split ? [C.F.pin, C.F.boat] : null, at, mark: this.started && this.next < C.legs.length ? C.legs[this.next] : null, started: this.started, done: this.over, dist: len(d), bearing: (Math.atan2(d[0], -d[1]) / DEG + 360) % 360, text, time: this.over ? this.time : this.t };
  }
  /** The same for a committee, who has no boat in it: the course and the clock. */
  _watch() {
    const C = this.course, text = this.over ? 'Race abandoned' : this.postponed ? (this.recalled ? 'General recall' : 'Postponed (AP)') : this.t < 0 ? `Start in ${clock(Math.ceil(-this.t))}` : `Race time ${clock(this.t)}`;
    this.view = { path: C.path, marks: C.marks, used: [...new Set(C.legs)], ends: [C.pin, C.boat], fends: C.split ? [C.F.pin, C.F.boat] : null, at: C.mid, mark: null, started: false, done: this.over, dist: 0, bearing: null, text, time: this.t };
  }
  /** Which end of the line lies further to windward, with the wind as it is now. */
  bias(twd) { const a = wrap(twd - this.course.from); return Math.abs(a) < 2 ? 'The line is square to the wind' : `Wind ${Math.round(Math.abs(a))}° ${a > 0 ? 'right' : 'left'}: the ${a > 0 ? 'signal boat' : 'pin'} end is favoured`; }
}
