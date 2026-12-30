// Sailing together, several people on one boat: who is crew on whose boat, and what they do with her controls. No graphics here.
//
// The skipper's browser owns the boat: it alone sails her, and says how she lies as it always did (net.js). Somebody who comes aboard
// has their own boat taken out of the water and is given one like the skipper's, which nobody steps: it wears her poses, and beside
// them her controls (HELD), as the skipper's browser last told them. What a crew member does with those controls, by whatever key,
// button or hand, is seen by comparing them with what was last put there, and only that is sent. It stands here at once, and until the
// skipper's browser has answered or HOLD seconds are up; then whatever the skipper's boat has is right.
//
// Text messages, all to everyone in the room, so that a relay needs to know nothing about them:
//   { k: 'crew', s, open, list, who }     from a skipper: a word for this browser, whether people may come aboard, who has, and how the skipper looks
//   { k: 'aboard', to, s, ask, who }      from the crew, now and then while aboard; ask: this is the first of them
//   { k: 'ashore', to, why }              from the skipper to one of them (why: a key of WHY), or (to: 0) from one who has left the boat
//   { k: 'spot', p }                      where one of the crew stands: [x, y, z, yaw] in the boat's axes, or null
//   { k: 'ctl', to, set }                 what one of the crew does with the controls: some of HELD
//   { k: 'deck', c, helm, at, crew, load, tk, view }   the controls as the skipper's boat has them, who has the wheel, and what else a pose does not say
//   { k: 'heard', text, secs, level }     what the skipper is told about the boat, for the crew to be told too

import { cleanPeople } from './crew-list.js';
import { POSE, wearPose, poseEta, poseWorld } from './net.js';

const HOLD = 1.5, LOST = 15, WAIT = 6, MOST = 7;      // seconds: see above; before a boat whose line broke is given up; for an answer. How many crew one boat takes
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), num = (a, b) => (v) => (Number.isFinite(v) ? clamp(v, a, b) : undefined), bool = (v) => (typeof v === 'boolean' ? v : undefined);
const pair = (a, b) => (v) => (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? v.map((x) => clamp(x, a, b)) : undefined), whole = (a, b) => (v) => (Number.isInteger(v) && v >= a && v <= b ? v : undefined);
/** The controls that are shared, and what each can be: undefined for what makes no sense. `want` and `auto` are the crew's choice of headsail (crew.js), `wheel` the boat's; the rest are boat.c. */
export const HELD = {
  mainSheet: num(0, 120), jibSheet: num(0, 95), flat: num(0.62, 1), outhaul: num(0, 1), backstay: num(0, 1), cunningham: num(0, 1), vang: num(0, 1), car: num(0, 45), lead: num(-1, 1), pole: num(5, 90), poleUp: num(0, 1),
  mainUp: whole(0, 1), reef: whole(0, 3), trysail: bool, whisker: (v) => (v === null ? v : bool(v)), boards: pair(0, 1), throttle: pair(-1, 1), autoTrim: bool,
  helm: (v) => (['hand', 'heading', 'wind'].includes(v) ? v : undefined), target: num(-360, 720), wheel: num(-1, 1), want: whole(-1, 12), auto: bool,
};
/** Those of them that come with every pose, and so more smoothly than by 'deck'. */
const POSED = new Set(['mainSheet', 'jibSheet', 'outhaul', 'backstay', 'cunningham', 'vang', 'car', 'lead', 'poleUp', 'throttle', 'trysail', 'wheel']);
/** Why somebody may not come, or stay, aboard. */
export const WHY = { shut: 'is not taking crew', away: 'has no boat in the water just now', full: 'has a full crew', sent: 'has put you ashore' };

const same = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.every((x, i) => same(x, b[i])) : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-3 : a === b);
const copy = (v) => (Array.isArray(v) ? [...v] : v), isWord = (s) => typeof s === 'string' && /^[a-z0-9]{4,12}$/.test(s), isId = (n) => Number.isInteger(n) && n > 0 && n <= 16;
/** What is worth passing on of some controls that came from somebody else. */
export function cleanHeld(set) { const out = {}; if (set && typeof set === 'object') for (const k in HELD) if (Object.hasOwn(set, k)) { const v = HELD[k](set[k]); if (v !== undefined) out[k] = v; } return out; }
const spot = (p) => (Array.isArray(p) && p.length === 4 && p.every(Number.isFinite) ? p.map((x) => clamp(x, -60, 60)) : null);
const round = (v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : Array.isArray(v) ? v.map(round) : v);

/** The controls of a boat and her crew, as they are. */
export function readHeld({ boat: b, crew }) { const out = {}; for (const k in HELD) out[k] = copy(k === 'wheel' ? b.wheel : k === 'want' ? crew.want : k === 'auto' ? crew.autoSail : b.c[k]); return out; }
function write({ boat: b, crew }, k, v) { if (k === 'wheel') b.wheel = v; else if (k === 'want') crew.want = Math.min(v, b.spec.headsails.length - 1); else if (k === 'auto') crew.autoSail = v; else b.c[k] = copy(v); }

export class Mates {
  /**
   * app: { net, boat, crew, wx, race, player, tell }; acts: { board(id), ashore(why), called(id), open(), away(), who(), spot(), view(), fits(me), failed(why)? }: what app.js does for it.
   * board: put this browser aboard boat `id`, a promise of whether it went; fits(me): why this browser can't, or ''.
   */
  constructor(app, acts, random = () => Math.random().toString(36).slice(2, 10).padEnd(6, 'x')) {
    Object.assign(this, { app, acts, s: random(), boats: new Map(), folk: new Map(), list: [], barred: new Set(), helm: 0, f: new Float32Array(POSE), beat: 0, since: 9, told: '', deckTold: '', deckAt: 0, spotTold: '', spotAt: 0 });
    this._off();
  }
  _off() { Object.assign(this, { aboard: false, ready: false, asking: 0, skipper: 0, word: '', key: '', lost: 0, kept: 9, deck: null, shown: null, pending: new Map(), queue: {}, sent: 0, on: false }); }
  get net() { return this.app.net; }

  // ------------------------------------------------------------ who is where

  /** The boat somebody is crew on: her skipper's number, or 0. */
  crewing(id) { for (const [k, B] of this.boats) if (this.net.peers.has(k) && B.list.includes(id)) return k; return this.list.includes(id) ? this.net.id : 0; }
  /** Whom boat `id` has aboard besides her skipper. */
  crewOf(id) { return id === this.net.id ? this.list : (this.boats.get(id)?.list || []); }
  /** Does the skipper of boat `id` take crew? */
  takes(id) { const B = this.boats.get(id); return !!B?.open && B.list.length < MOST; }
  /** Everyone on the boat this browser shows, her skipper first: [{ id, name, who, at, me }]. Null when there is nobody but the one here. */
  get roster() {
    const { net, acts } = this, me = net.id; if (this.aboard ? !this.on : !this.list.length) return null; const head = this.aboard ? this.skipper : me, ids = [head, ...this.crewOf(head).filter((id) => id !== head)]; if (!ids.includes(me)) ids.push(me);
    return ids.map((id) => ({ id, name: acts.called(id), me: id === me, who: id === me ? acts.who() : id === this.skipper ? this.boats.get(id)?.who : this.folk.get(id)?.who, at: id === me ? acts.spot() : id === this.skipper ? this.deck?.at : this.folk.get(id)?.at }));
  }
  /** Who has the wheel, in words, when it is steered by hand; '' for the one here, or when nobody else is aboard. */
  get helmText() { const h = this.app.boat.c.helm !== 'hand' ? 0 : this.aboard ? this.helm || this.skipper : this.helm; return (this.aboard || this.list.length) && h && h !== this.net.id ? `${this.acts.called(h)} has the helm` : ''; }

  // -------------------------------------------------------- coming and going

  /** Ask to come aboard boat `id`. */
  board(id) {
    const { net, acts, app } = this, p = net.peers.get(id); if (this.aboard || this.asking || !p?.me) return; const no = acts.fits(p.me); if (no) return app.tell(no, 8); if (!this.takes(id)) return app.tell(`${acts.called(id)} ${WHY.shut}.`, 6);
    this.dismiss(); this.asking = WAIT; this.skipper = id; this.word = this.boats.get(id).s; this._say(true);
  }
  /** Look for the boat whose skipper's word this is, and go aboard her: for one who had to leave the room to get her boat, and so lost her number (the Vision Pro app). */
  seek(word) { if (this.aboard || this.asking || !isWord(word)) return; this.asking = 2 * WAIT; this.skipper = 0; this.word = word; this.told = ''; }
  /** Go back to a boat of your own. */
  leave() { if (!this.aboard && !this.asking) return; this.net.say({ k: 'ashore', to: 0 }); this._ashore(''); }
  _ashore(why) { const was = this.aboard; this._off(); this.helm = 0; this.told = ''; if (was) this.acts.ashore(why); }
  /** The skipper sends somebody ashore, or (no id) everybody. */
  dismiss(id, why = 'sent') { for (const k of id ? [id] : [...this.list]) { if (!this.list.includes(k)) continue; const s = this.folk.get(k)?.s; if (s) this.barred.add(s); this._drop(k); this.net.say({ k: 'ashore', to: k, why }); } }
  _drop(id) { if (this.helm === id) this.helm = this.net.id; this.list = this.list.filter((k) => k !== id); this.since = 9; }
  _say(ask) { this.kept = 0; this.net.say({ k: 'aboard', to: this.skipper, s: this.s, ask: !!ask, who: this.acts.who() }); }

  joined() { this.told = this.spotTold = this.deckTold = ''; this.kept = 9; }
  left(id) { this.folk.delete(id); this.boats.delete(id); if (this.list.includes(id)) this._drop(id); if ((this.aboard || this.asking) && id === this.skipper) { this.lost = LOST; this.skipper = 0; if (!this.aboard) this._off(); } }
  /** The line to the relay has gone or is back, or the room has been left: numbers may be new, words are not. */
  line() { const { net } = this; if (!net.room) { if (this.aboard) this._ashore(''); this._off(); this.barred.clear(); } if (!net.id || !net.room) { this.boats.clear(); this.folk.clear(); this.list = []; this.helm = 0; if (this.aboard && this.skipper) { this.skipper = 0; this.lost = LOST; } if (this.asking) this._off(); } this.joined(); }

  // ---------------------------------------------------------------- messages

  /** A message about crew: true if this is what it was. */
  hear(id, m) {
    const { net, acts, app } = this, me = net.id;
    if (m.k === 'crew') {
      if (!isWord(m.s)) return true; const list = Array.isArray(m.list) ? [...new Set(m.list.filter((n) => isId(n) && n !== id))].slice(0, MOST) : [], was = this.boats.get(id); this.boats.set(id, { s: m.s, open: m.open === true, list, who: m.who ? cleanPeople([m.who])[0] : was?.who });
      if (m.s !== this.word || !(this.aboard || this.asking)) return true;
      if (this.skipper !== id) { this.skipper = id; this.lost = 0; this.deck = null; this._settle(); this._say(!this.aboard); return true; }      // her line has mended, and she may have a new number
      if (list.includes(me)) { this.asking = 0; if (!this.aboard) { this.aboard = true; this._say(false); this._come(); } } return true;
    }
    if (m.k === 'aboard') {
      if (!isWord(m.s) || !isId(m.to)) return true; this.folk.set(id, { s: m.s, who: cleanPeople([m.who || {}])[0], at: this.folk.get(id)?.at || null }); if (m.to !== me) return true; if (this.list.includes(id)) { this.deckTold = ''; return true; }      // and is told how she is, in case that was missed
      if (!m.ask && this.barred.has(m.s)) return true; const no = this.aboard || this.asking || acts.away() ? 'away' : !acts.open() ? 'shut' : this.list.length >= MOST ? 'full' : ''; if (no) { net.say({ k: 'ashore', to: id, why: no }); return true; }
      this.barred.delete(m.s); this.list.push(id); this.since = 9; this.deckTold = ''; if (!this.helm && app.boat.c.helm === 'hand') this.helm = me; app.tell(`${acts.called(id)} has come aboard as crew.`, 7); app.changed?.(); return true;
    }
    if (m.k === 'ashore') {
      if (m.to === 0) { if (this.list.includes(id)) { this._drop(id); app.tell(`${acts.called(id)} has gone back to a boat of their own.`, 6); app.changed?.(); } this.folk.delete(id); }
      else if (m.to === me && id === this.skipper && (this.aboard || this.asking)) { const why = `${acts.called(id)} ${WHY[Object.hasOwn(WHY, m.why) ? m.why : 'sent']}.`; if (this.aboard) this._ashore(why); else { this._off(); app.tell(why, 7); acts.failed?.(why); } } return true;
    }
    if (m.k === 'spot') { const F = this.folk.get(id); if (F) F.at = spot(m.p); return true; }
    if (m.k === 'ctl') { if (m.to === me && this.list.includes(id) && !this.aboard) this._obey(id, cleanHeld(m.set)); return true; }
    if (m.k === 'deck') { if (this.aboard && id === this.skipper) this._told(m); return true; }
    if (m.k === 'heard') { if (this.aboard && id === this.skipper && typeof m.text === 'string') app.tell(m.text.replace(/[\u0000-\u001f]/g, '').slice(0, 240), num(1, 15)(m.secs) ?? 6, whole(0, 2)(m.level) ?? 0); return true; }
    return false;
  }

  /** Get this browser aboard: her boat, her paint, her options. Again when the skipper changes boats. */
  async _come() {
    const p = this.net.peers.get(this.skipper), key = this._kind(p); this.key = key; this.ready = false; this._settle(); const word = this.word, ok = await this.acts.board(this.skipper);
    if (!this.aboard || this.word !== word || this.key !== key) return; if (!ok) { this.net.say({ k: 'ashore', to: 0 }); return this._ashore('Her boat could not be loaded.'); } this.ready = this.on = true; this._settle(); this.app.changed?.();
  }
  _kind(p) { const m = p?.me; return m ? JSON.stringify([m.boat, m.dress, m.opts]) : this.key; }
  /** Nothing that is on the controls here now was done by the one here: take them as they come. */
  _settle() { this.shown = null; this.pending.clear(); this.queue = {}; }
  settle() { this._settle(); }

  // ----------------------------------------------------------- the skipper's side

  /** One of the crew has done something with the controls. */
  _obey(id, set) {
    const { app } = this, { boat: b, crew } = app, c = b.c, was = this.helm; if (b.capsized) return;
    if ('helm' in set && !(set.helm !== 'hand' && crew.held)) { if (set.helm === 'hand') { crew.hand(); this.helm = id; } else { crew.job = null; crew.swing = null; c.helm = set.helm; b.auto.i = 0; this.helm = 0; } this.by = c.helm; }
    if ('wheel' in set && c.helm === 'hand') { b.wheel = set.wheel; this.helm = id; } if ('target' in set && c.helm !== 'hand') { c.target = set.target; b.auto.i = 0; }
    if ('reef' in set && set.reef !== c.reef) crew.reef(set.reef);
    for (const k in set) { if (['helm', 'wheel', 'target', 'reef'].includes(k) || (k === 'trysail' && !b.spec.trysail) || (k === 'boards' && !crew.hasBoards) || (k === 'mainUp' && set[k] && b.damage.mast)) continue; write(app, k, k === 'mainSheet' ? Math.min(set[k], b.spec.main.boomMax) : k === 'car' ? Math.min(set[k], b.carMax) : set[k]); }
    if (this.helm === id && was !== id) app.tell(`${this.acts.called(id)} has taken the helm.`, 5); app.changed?.();
  }
  /** Something the skipper has been told about the boat, for the crew too. */
  pass(text, secs = 6, level = 0) { if (this.list.length && !this.aboard) this.net.say({ k: 'heard', text, secs, level }); }

  _deck() {
    const { app } = this, { boat: b } = app, C = b.crew, k = b.tackle, c = readHeld(app); for (const q of POSED) delete c[q]; for (const q in c) c[q] = round(c[q]);
    return { k: 'deck', c, helm: this.helm, at: round(this.acts.spot()), crew: [C.n, C.kg, C.at, C.along], load: Math.round((b.load || 0) * 20) / 20, tk: k.stowed ? null : { state: k.state, out: round(k.out), want: round(k.want), at: k.at.map(round), lay: k.lay.map(round), dig: Math.round(k.dig * 50) / 50, riser: k.ball?.riser || 0 }, view: this.acts.view() };
  }

  // -------------------------------------------------------------- the crew's side

  /** How the skipper's boat has her controls. */
  _told(m) {
    const T = m.tk && typeof m.tk === 'object' ? m.tk : null, xz = pair(-1e6, 1e6), C = Array.isArray(m.crew) ? m.crew : [], V = m.view && typeof m.view === 'object' && typeof m.view.text === 'string' ? m.view : null, first = !this.deck;
    this.deck = { c: cleanHeld(m.c), at: spot(m.at), load: num(0, 2)(m.load) ?? 0, tk: T && ['falling', 'down', 'ball'].includes(T.state) && xz(T.at) && xz(T.lay) ? { state: T.state, out: num(0, 500)(T.out) ?? 0, want: num(0, 500)(T.want) ?? 0, at: xz(T.at), lay: xz(T.lay), dig: num(0, 1)(T.dig) ?? 0, riser: num(0, 200)(T.riser) ?? 0 } : null,
      view: V && { text: V.text.slice(0, 160), bearing: num(0, 360)(V.bearing) ?? null, dist: num(0, 1e6)(V.dist) ?? 0, next: whole(-1, 50)(V.next) ?? -1, done: !!V.done } };
    const was = this.helm; this.helm = isId(m.helm) ? m.helm : 0; if (this.ready && !first && was === this.net.id && this.helm && this.helm !== was) this.app.tell(`${this.acts.called(this.helm)} has taken the helm.`, 5);
    if (this.ready) { const b = this.app.boat, K = b.crew, n = whole(0, 12)(C[0]) ?? K.n, kg = num(30, 150)(C[1]) ?? K.kg, at = ['windward', 'hike', 'middle', 'leeward', 'below'].includes(C[2]) ? C[2] : K.at, along = num(0, 1)(C[3]) ?? null; if (n !== K.n || kg !== K.kg || at !== K.at || along !== K.along) b.setCrew({ n, kg, at, along }); }
  }
  /** The one here takes the wheel, even if it was steered by hand already. */
  claim() { if (this.aboard && this.helm !== this.net.id) this.queue.helm = 'hand'; }

  /** Each step while aboard: see what has been done to the controls here, then put her as she lies. Returns whether there was anything to put. */
  step(dt) {
    const { app, net, f } = this; if (!this.ready) return false; const b = app.boat, now = net.now() / 1000, p = net.peers.get(this.skipper);
    if (this.shown) { const is = readHeld(app); for (const k in HELD) if (!same(is[k], this.shown[k])) { this.pending.set(k, { v: copy(is[k]), t: now }); this.queue[k] = round(copy(is[k])); } }
    if (!p || !this.deck || !net.sample(p, f)) return false; if (this.world && poseWorld(f) !== this.world()) return false;
    wearPose(b, f, dt); b.p[1] += app.wx.water(b.p[0], b.p[2], (this._w ||= {})).h - poseEta(f);      // on the sea as it is raised here
    b.load = this.deck.load; const truth = this.deck.c;
    for (const k in HELD) {
      const real = POSED.has(k) ? (k === 'wheel' ? b.wheel : b.c[k]) : truth[k], P = this.pending.get(k); if (P && ((real !== undefined && same(P.v, real) && !(k in this.queue)) || now - P.t > HOLD)) this.pending.delete(k);
      const v = this.pending.has(k) ? P.v : real; if (v !== undefined) write(app, k, v);
    }
    this.shown = readHeld(app); this._moor(b, dt); return true;
  }
  /** Her anchor or mooring, worked out here from where it lies, for the chain to be drawn. */
  _moor(b, dt) {
    const T = this.deck.tk, k = b.tackle; if (!T) { if (!k.stowed) k.reset(); return; }
    if (T.state === 'ball' && !k.ball) k.ball = { x: T.at[0], z: T.at[1], at: [...T.at], riser: T.riser, boat: true }; if (T.state !== 'ball') k.ball = null;
    Object.assign(k, { state: T.state, out: T.out, want: T.want, at: [...T.at], lay: [...T.lay], dig: T.dig, free: false }); k.step(dt, this.app.wx, [0, 0, 0], [0, 0, 0]);
  }

  // ------------------------------------------------------------------ each frame

  update(dt) {
    const { net, app, acts } = this; if (!net.id) { if (this.aboard && (this.lost -= dt) <= 0) this._ashore('The line to her was lost.'); return; } this.since += dt; this.kept += dt; this.deckAt += dt; this.spotAt += dt; this.sent += dt;
    for (const id of [...this.boats.keys(), ...this.folk.keys()]) if (!net.peers.has(id)) this.left(id);
    const here = [...net.peers.keys()].join(); if (here !== this.here) { this.here = here; this.told = ''; }      // somebody new has not heard
    if (this.asking && !this.skipper) for (const [id, B] of this.boats) if (B.s === this.word && net.peers.has(id)) { this.skipper = id; this._say(true); break; }      // sought by her word (seek), and she has said it already
    if (this.asking && (this.asking -= dt) <= 0) { const who = this.skipper ? acts.called(this.skipper) : 'Her skipper', why = `${who} did not answer.`; this._off(); app.tell(why, 6); acts.failed?.(why); }
    if (this.aboard) {
      if (!this.skipper) { if ((this.lost -= dt) <= 0) this._ashore('Her skipper has gone.'); return; }
      if (this.kept > (this.deck ? 2.5 : 0.5)) this._say(false);
      if (this.ready && this._kind(net.peers.get(this.skipper)) !== this.key) return void this._come();
      if (this.sent > 0.1 && Object.keys(this.queue).length) { this.sent = 0; net.say({ k: 'ctl', to: this.skipper, set: this.queue }); this.queue = {}; }
      this._spot();
    } else {
      if (this.list.length && (acts.away() || !acts.open())) this.dismiss(0, acts.away() ? 'away' : 'shut');
      const h = app.boat.c.helm; if (h !== 'hand') this.helm = 0; else if (app.player?.steering || (this.by !== 'hand' && this.by !== undefined) || !this.helm) this.helm = net.id; this.by = h;      // her own skipper has the wheel, or has just said so
      if (this.list.length && this.deckAt > 0.2) { const d = this._deck(), m = JSON.stringify(d); if (m !== this.deckTold || this.deckAt > 2) { this.deckAt = 0; this.deckTold = m; net.say(d); } }
    }
    const m = { k: 'crew', s: this.s, open: acts.open() && !this.aboard && !this.asking && !acts.away(), list: this.aboard ? [] : this.list, who: this.list.length ? acts.who() : null }, t = JSON.stringify(m);
    if (t !== this.told || (this.list.length && this.since > 3)) { this.told = t; this.since = 0; net.say(m); }
  }
  _spot() { const p = this.acts.spot(), t = JSON.stringify(p && p.map((x) => Math.round(x * 20) / 20)); if (this.spotAt < 0.2 || (t === this.spotTold && this.spotAt < 5)) return; this.spotAt = 0; this.spotTold = t; this.net.say({ k: 'spot', p: round(p) }); }
}
