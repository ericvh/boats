// When boats meet: who must keep clear, and who was in the wrong when two of them touched. No graphics here.
// The rules are Part 2 of The Racing Rules of Sailing 2025-2028 as US Sailing publishes them, by their numbers.
// A protest committee finds facts and then applies the rules; this does the same with what it can see of two boats
// over the last few seconds, so rules that turn on what a boat could reasonably have done are judged by rule of thumb
// (see ROOM and SHARP), and some are left out: 14 against a right-of-way boat, 17, 19 and 20.
//
// A boat, as this sees her: { id, x, z, h: heading (degrees), port: on port tack, tacking: past head to wind and not
// yet close-hauled, turning: taking a penalty, back: going back to start, astern: making sternway, racing, fast:
// anchored, moored or aground, capsized, away: nobody at her helm, len: hull length, shape: [[x, z], ...] her outline }.

import { wrap } from './boat.js';

const DEG = Math.PI / 180;
export const ROOM = 3;       // seconds a boat that has just gained right of way must leave the other to keep clear (15)
const SHARP = 10;            // degrees in two seconds: a change of course there is no answering (16.1)
const ZONE = 3;              // hull lengths (the zone round a mark)
const KEEP = 8;              // seconds of the past kept

const right = (h) => [Math.cos(h * DEG), Math.sin(h * DEG)], ahead = (h) => [Math.sin(h * DEG), -Math.cos(h * DEG)];      // x east, z south
const span = (S, f) => { let lo = Infinity, hi = -Infinity; for (const p of S.shape) { const d = p[0] * f[0] + p[1] * f[1]; if (d < lo) lo = d; if (d > hi) hi = d; } return [lo, hi]; };
const near = (S, at) => { let d = Infinity; for (const p of S.shape) d = Math.min(d, Math.hypot(p[0] - at[0], p[1] - at[1])); return d; };

/** A is clear astern of B: all of her is behind a line abeam of B's aftermost point. */
export function clearAstern(A, B) { const f = ahead(B.h); return span(A, f)[1] < span(B, f)[0]; }
/** They overlap: neither is clear astern of the other. */
export const overlapped = (A, B) => !clearAstern(A, B) && !clearAstern(B, A);
/** Of two boats on the same tack, A is the one to leeward: she lies on the other's leeward side. */
export function toLeeward(A, B) { const a = right(A.h), b = right(B.h); return ((A.x - B.x) * (a[0] + b[0]) + (A.z - B.z) * (a[1] + b[1])) * (B.port ? 1 : -1) > 0; }
/** Which side of S the other lies: 1 to starboard, -1 to port, 0 close ahead or astern. */
function side(S, O) { const r = wrap(Math.atan2(O.x - S.x, -(O.z - S.z)) / DEG - S.h); return Math.abs(r) < 20 || Math.abs(r) > 160 ? 0 : Math.sign(r); }

/** Each rule in a few words, to follow "in the wrong:". */
export const WHY = {
  10: 'a boat on port tack keeps clear of one on starboard',
  11: 'the boat to windward keeps clear of the one to leeward',
  12: 'a boat clear astern keeps clear of the one ahead',
  13: 'a boat that is tacking keeps clear until she is close-hauled',
  15: 'a boat that has just gained right of way must leave the other room to keep clear',
  16.1: 'a right-of-way boat that changes course must leave the other room to keep clear',
  18.2: 'the other boat was owed room at the mark',
  21.1: 'a boat going back to start keeps clear',
  21.2: 'a boat taking a penalty keeps clear',
  21.3: 'a boat making sternway keeps clear',
  22: 'a boat that is capsized, anchored or aground is to be avoided',
  23.1: 'a boat that is not racing must not get in the way of one that is',
  helm: 'there was nobody at the other boat\'s helm',
};

/**
 * Who has to keep clear, by Sections A and D: { keep: her id (0 if neither), rule }. Section D comes first: where
 * rule 21 or 22 applies between two boats, Section A does not.
 */
export function keepClear(A, B) {
  const give = (K, rule) => ({ keep: K.id, rule: String(rule) }), none = { keep: 0, rule: '' }, stuck = (S) => !!(S.capsized || S.fast);
  if (stuck(A) || stuck(B)) return stuck(A) && stuck(B) ? none : give(stuck(A) ? B : A, 22);
  if (A.away || B.away) return A.away && B.away ? none : give(A.away ? B : A, 'helm');      // this simulator's own: she cannot answer
  if (!A.racing !== !B.racing) return give(A.racing ? B : A, 23.1);
  for (const [k, rule] of [['turning', 21.2], ['back', 21.1], ['astern', 21.3]]) if (!A[k] !== !B[k]) return give(A[k] ? A : B, rule);
  if (A.tacking || B.tacking) {
    if (!A.tacking !== !B.tacking) return give(A.tacking ? A : B, 13);
    if (clearAstern(A, B)) return give(A, 13); if (clearAstern(B, A)) return give(B, 13);      // both: the one astern, or the one on the other's port side
    const r = right(B.h); return give((A.x - B.x) * r[0] + (A.z - B.z) * r[1] < 0 ? A : B, 13);
  }
  if (!A.port !== !B.port) return give(A.port ? A : B, 10);
  if (clearAstern(A, B)) return give(A, 12); if (clearAstern(B, A)) return give(B, 12);
  return give(toLeeward(A, B) ? B : A, 11);
}

const bits = (S) => (S.port ? 1 : 0) + (S.tacking ? 2 : 0) + (S.turning ? 4 : 0) + (S.back ? 8 : 0) + (S.astern ? 16 : 0) + (S.racing ? 32 : 0) + (S.fast ? 64 : 0) + (S.capsized ? 128 : 0) + (S.away ? 256 : 0);

/** Two boats, watched for what the last few seconds say about a touch between them. */
export class Watch {
  constructor() { this.past = []; this.got = null; this.at = null; this.room = null; }

  /**
   * Now and then (a few times a second) while they are near each other. t: seconds; mark: the mark both are sailing
   * for and must leave on the same side, as { at: [x, z], beat: it is at the end of a beat }, or null.
   */
  see(t, A, B, mark) {
    const k = keepClear(A, B), was = this.past[this.past.length - 1], now = { t, keep: k.keep, rule: k.rule, h: { [A.id]: A.h, [B.id]: B.h }, bits: { [A.id]: bits(A), [B.id]: bits(B) } };
    if (was && k.keep && was.keep !== k.keep) {      // right of way has changed hands: by whose doing? (15)
      const hers = was.bits[k.keep] !== now.bits[k.keep], other = k.keep === A.id ? B.id : A.id, mine = was.bits[other] !== now.bits[other];
      this.got = { t, own: !(hers && !mine) };
    }
    this.past.push(now); while (this.past[0].t < t - KEEP) this.past.shift();
    this._mark(A, B, mark);
  }

  /** Rule 18: who is owed mark-room. Settled when the first of them reaches the zone, and lost by tacking or leaving it. */
  _mark(A, B, mark) {
    if (!mark) { this.at = this.room = null; return; }
    if (this.at !== mark.at) { this.at = mark.at; this.room = null; }
    const dA = near(A, mark.at), dB = near(B, mark.at), zone = ZONE * (dA < dB ? A : B).len, inA = dA < zone, inB = dB < zone, inside = dA < dB ? A : B;
    if (!inA && !inB) { this.room = null; return; }
    const R = (this.room ||= { to: 0, set: false, first: true, tacked: {} }), applies = !(mark.beat && !A.port !== !B.port);      // 18.1(a): not between boats on opposite tacks on a beat
    for (const S of [A, B]) if (S.tacking && (S === A ? inA : inB)) R.tacked[S.id] = true;      // 18.3
    if (R.first) {
      R.first = false;
      if (applies) { R.set = true; R.to = overlapped(A, B) ? inside.id : (inA ? A : B).id; }      // 18.2(a): the inside boat if they overlap, else the one that got there
    } else if (R.set) {
      const E = R.to === A.id ? A : B; if (E.tacking || !(E === A ? inA : inB)) { R.set = false; R.to = 0; }
    }
    if (!R.set) R.to = applies && overlapped(A, B) && !R.tacked[inside.id] ? inside.id : 0;
  }

  /**
   * They have touched: { wrong: her id (0 if nobody can be blamed), rule, why }. Call see() first, so that the
   * last thing seen is how they lay when they touched.
   */
  judge(t, A, B) {
    const k = keepClear(A, B), call = (S, rule) => ({ wrong: S.id, right: S === A ? B.id : A.id, rule: String(rule), why: WHY[rule] });
    if (!k.keep) return { wrong: 0, right: 0, rule: '', why: '' };
    const K = k.keep === A.id ? A : B, W = K === A ? B : A;      // K must keep clear of W
    if (k.rule === '22' || k.rule === 'helm' || k.rule === '23.1') return call(K, k.rule);
    if (this.room?.to === K.id && near(K, this.at) < ZONE * Math.max(A.len, B.len)) return call(W, 18.2);      // she was within the room she was owed (43.1(b))
    if (this.got?.own && t - this.got.t < ROOM) return call(W, 15);
    const then = (ago) => { let s = this.past[0]; for (const q of this.past) if (q.t <= t - ago) s = q; return s; }, at = side(W, K);
    if (at) for (const [ago, most, tried] of [[2, SHARP, false], [4, 15, true]]) {
      const s = then(ago); if (!s || s.h[W.id] == null || t - s.t < ago * 0.6) continue;
      const turned = wrap(W.h - s.h[W.id]), hers = wrap(K.h - s.h[K.id]), from = side(K, W);
      if (Math.abs(turned) < most || Math.sign(turned) !== at) continue;      // she did not turn towards the other
      if (!tried ? !(from && Math.sign(hers) === from && Math.abs(hers) >= SHARP) : !!from && Math.sign(hers) === -from && Math.abs(hers) >= 5) return call(W, 16.1);
    }
    return call(K, k.rule);
  }
}
