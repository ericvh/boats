// Sailing together in the native app: other people's boats in the same water, whether they sail in a browser or in this app.
// The line to them, the shared clock, the poses, the shared weather and the calls when boats touch are the web page's own modules
// (src/sail/net.js, world.js, meet.js); this does for the app what the "sailing together" part of src/sail/app.js does for the page.
// The app has no chart but the made-up islands, so a room is sailed there; a host at a real place is not in sight.
// No network here: out() is what Swift must send and hear() what it has received (Together.swift).

import { SAILING, fitted } from '../../../src/sail/specs.js';
import { Boat } from '../../../src/sail/boat.js';
import { KN } from '../../../src/sail/weather.js';
import { shapeOf } from '../../../src/sail/aero.js';
import { bestAngles } from '../../../src/sail/crew.js';
import { FINISH, STARTS, cleanShared, cleanRan, cleanAllow, standings } from '../../../src/sail/race.js';
import { ratingOf } from '../../../src/sail/phrf.js';
import { WHY } from '../../../src/sail/rules.js';
import { Net, RELAY, POSE, cleanRoom, roomCode, packPose, wearPose, poseWorld, poseEta } from '../../../src/sail/net.js';
import { Office } from '../../../src/sail/office.js';
import { Meet } from '../../../src/sail/meet.js';
import { Tide } from '../../../src/sail/tide.js';
import { Daylight } from '../../../src/sail/daylight.js';
import { stream } from '../../../src/sail/live.js';
import { worldKey, worldTag, signature, packWorld, cleanWorld, followWorld } from '../../../src/sail/world.js';
import { AppVoice } from './voice.js';
import { Mates } from '../../../src/sail/mates.js';
import { everyone } from '../../../src/sail/crew-list.js';
import { settings } from '../../../src/settings.js';
import { unseen } from './around.js';
import { ISLANDS, groundAt, shore, rough, rise } from '../../../src/sail/isles.js';

const DEG = Math.PI / 180, TAG = worldTag(worldKey(null)), CLEAR = 3;      // metres of water to spare where a boat is put
/** This app's word to the others in a room (sail/mates.js): the same after she changes boats, which here is leaving the room and coming back. */
const WORD = Math.random().toString(36).slice(2, 10).padEnd(6, 'x');
const wrap = (a) => ((a + 540) % 360) - 180;
/** Mid afternoon at the islands, unix seconds, as the web page starts there. */
const afternoon = (now) => { const zone = -4 * 3600; return Math.floor((now / 1000 + zone) / 86400) * 86400 - zone + 14.6 * 3600; };

export class Together {
  /** fleet: yours (fleet.js), whose race and boat these are; models: ids of the boats the app can draw. clock: this device's time, ms. */
  constructor(fleet, models, clock = () => Date.now()) {
    const { wx } = fleet, boat = fleet.mine.boat;
    Object.assign(this, { fleet, models: models.filter((id) => SAILING[id]), boat, crew: fleet.mine.crew, wx, name: '', allow: [], opts: {}, line: [], calls: 0, ws: null, timers: [], time: 0, list: new Map(), ran: new Map(), shared: null, declined: 0, f: new Float32Array(POSE), _w: {} });
    Object.assign(this, { slow: 0, told: '', sentWorld: '', sinceWorld: 9, sentRace: '', sinceRace: 9, sentRan: '', sinceRan: 9, up: 45, lead: 0, fresh: false, ruled: 0, where: '', key: '' });
    this.was = { from: wx.from, waveFrom: wx.waveFrom, gust: wx.gust, flow: wx.flow, mix: wx.mix };
    const app = (this.app = {      // as much of the web page's app as world.js and meet.js use
      wx, boat, place: null, live: null, tide: new Tide(afternoon(clock())), current: { kn: 0, to: 0, tidal: false },
      sky: new Daylight(), setMoon(m) { this.sky.moonIs = m; }, setClock(t) { this.tide.time = t; }, setTide(m) { this.tide.setRange(m); this.setCurrent(m ? null : 0); },
      setCurrent(kn, to = this.current.to) { this.current = kn == null ? { ...this.tide.stream(), tidal: true } : { kn, to, tidal: false }; wx.flow = stream(this.current.kn, this.current.to); },
    });
    const net = (this.net = new Net({ clock, later: (f, ms) => this.timers.push({ at: this.time + ms / 1000, f }), socket: (url) => this._socket(url) })); this.meet = new Meet(app, net);
    this.meet.mark = (id) => { const R = this.race, r = this.ran.get(id), m = R.course?.legs[R.next], n = this.shared?.n; return n && R.started && !R.over && m && r?.n === n && R.n === n && r.next === R.next ? ((R.course.rooms ||= {})[m] ||= { at: R.course.marks[m], beat: R.course.beats[R.next] }) : null; };
    // Somebody in a browser may be the race committee (sail/office.js). Nobody can be from here yet, but a host here says who is, and the boats here sail that committee's races.
    this.office = new Office({ net, boat, wx, race: this.race, standings: () => this.standings(), tell: (t, s) => this.say(t, s) }, { tag: () => TAG, called: (id) => this.called(id), told: () => { if (this.office.runs) net.say(this._raceNews()); }, took() {}, left: () => this.say(`The race committee has left. ${this.called(net.host)} runs the races now.`, 8), hazard: (kind) => (kind ? 'the Vision Pro app has no hazards.' : null) }); this.gathered = '';
    this.voice = new AppVoice(this);
    // Friends as crew on one boat (sail/mates.js). Here, to go aboard is to start again in her boat (Swift does it: `move`), and to come ashore to start again in your own (`back`).
    this.hands = { steering: false }; this.move = null; this.back = null; this.lined = 0;
    this.mates = new Mates({ net, boat, crew: this.crew, wx, player: this.hands, tell: (t, s, l) => this.say(t, s, l), changed() {} }, {
      called: (id) => this.called(id), open: () => settings.takeCrew, away: () => false, who: () => everyone(settings.people)[0], spot: () => null, view: () => null,
      fits: (me) => this._fits(me), board: (id) => this._board(id), ashore: (why) => { this.back = { why }; }, failed: (why) => { this.back = { why }; },
    }, () => WORD); this.mates.world = () => TAG;
    net.on.change = () => this._changed(); net.on.joined = () => { this.office.joined(); this.voice.joined(); this.mates.joined(); this.told = ''; this.sinceWorld = 9; this.sentRace = this.sentRan = ''; }; net.on.left = (id, p) => { this.voice.left(id); this.mates.left(id); this.say(`${p?.me?.name || `Boat ${id}`} has left.`, 5); };
    net.on.text = (id, m) => this._text(id, m);
  }
  get race() { return this.fleet.race; }
  get on() { return !!this.net.room; }
  say(text, secs = 6, level = 0) { this.fleet._pass([{ text, secs, level }]); }
  called(id) { return this.net.peers.get(id)?.me?.name || `Boat ${id}`; }

  // ------------------------------------------------------------- the line

  /** What net.js takes for a WebSocket; Swift has the real one. Each is numbered, so that news of an old one is not taken for the new one's. */
  _socket(url) {
    const n = ++this.calls, line = this.line, ws = { n, readyState: 0, send: (d) => { line.push(typeof d === 'string' ? [n, 'text', d] : [n, 'data', [...new Uint8Array(d)]]); }, close: () => { if (ws.readyState < 2) { ws.readyState = 3; line.push([n, 'close', '']); } } };
    line.push([n, 'open', url]); return (this.ws = ws);
  }
  /** What there is to send since this was last asked, [[which socket, 'open' | 'text' | 'data' | 'close', what], ...], or null. */
  out() { return this.line.length ? this.line.splice(0) : null; }
  /** What socket n has received: 'open', 'text' (a string), 'data' (its bytes) or 'close' (its code). */
  hear(n, kind, what) {
    const ws = this.ws; if (!ws || ws.n !== n || ws.readyState > 1) return;
    if (kind === 'open') ws.readyState = 1; else if (kind === 'close') { ws.readyState = 3; ws.onclose?.({ code: what }); } else ws.onmessage?.({ data: kind === 'text' ? what : new Uint8Array(what).buffer });
  }

  /** Join a room, by its code or a link to it; or, given 8 random bytes instead, open a new one. Returns why not, or ''. relay: another relay, for trying things out. */
  join(room, bytes, relay) {
    const code = room ? cleanRoom((/[?&]with=([A-Za-z0-9]+)/.exec(room)?.[1] || room).trim()) : roomCode((a) => a.map((_, i) => bytes[i])); if (!code) return 'That is not a room: it is eight letters and figures, or the link you were sent.';
    const at = /^wss?:\/\/[\w.:-]+$/.test(relay || '') ? relay : RELAY; if (!at) return 'There is no relay to sail together over.';
    this.fleet.muster(0, false, []); this.wx.bed = (x, z) => unseen(groundAt(x, z) - this.app.tide.level); this.fresh = true; if (!this._deep(this.boat.p[0], this.boat.p[2])) this._put({ x: 0, z: 0, heading: this.boat.heading });
    this.net.join(at, code); return '';
  }
  /** Sail alone again: the islands are gone, and the wind is as it was. */
  leave() {
    if (!this.on) return; this.voice.stop(); this.net.leave(); this.timers.length = 0; if (this.race.shared) this.race.stop(); const b = this.boat; delete this.wx.bed; Object.assign(this.wx, this.was, { live: null }); b.aground = false; b.depth = undefined;
  }

  _changed() {
    const { net } = this; if (net.state === 'full' || net.state === 'lost') { const why = net.state === 'full' ? 'That room is full: ten boats is the most.' : 'The line to the other boats is down. Join again to go on.'; this.leave(); this.say(why, 9); }
    this.voice.follow(); if (net.id !== this.lined || !net.room) { this.lined = net.id; this.mates.line(); } if (net.isHost) this.fresh = false; if (net.id && this.lead !== net.host) { if (this.lead && net.isHost) this.say('You now set the wind for everyone.', 7); this.lead = net.host; } if (!net.id) this.lead = 0;
    if (!net.room) { this.list.clear(); this.meet.clear(); this.ran.clear(); this.shared = null; this.declined = 0; this.where = ''; }
    this.office.roster(); for (const id of this.ran.keys()) if (!net.peers.has(id)) this.ran.delete(id);
  }
  _text(id, m) {
    const { net, office } = this, host = id === net.host && net.guest; if (office.hear(id, m) || this.voice.hear(id, m) || this.mates.hear(id, m)) return;
    if (m.k === 'world') { const w = host && cleanWorld(m); if (w) this._follow(w); }
    else if (m.k === 'race') { if (id === office.runner && !office.runs) this._raceFrom(m); }
    else if (m.k === 'ran') this._ranFrom(id, m);
    else this.meet.hear(id, m);
  }

  // ------------------------------------------------------------- each frame

  /** Before each step of the physics: the clocks, and what a race with others does not allow. */
  step(dt) {
    const { app, wx, boat: b } = this; app.tide.step(dt); if (app.current.tidal) app.setCurrent(null); wx.at[0] = b.p[0] - wx.carried[0]; wx.at[1] = b.p[2] - wx.carried[1];
    b.depth = -wx.bed(b.p[0], b.p[2]); b.aground = b.depth < b.draftNow || b.touch.t > 0; b.tideRising = app.tide.on && app.tide.rising; if (b.touch.hit) { this.say(`Aground: her ${b.touch.hit.what} has touched the bottom.`, 6, 1); b.touch.hit = null; } this._keepRules(dt);
  }
  /** A step for one who is crew on a friend's boat: nothing is sailed here, she lies as her skipper's app or browser says (sail/app.js ride). */
  ride(dt) {
    const { app, wx, boat: b, crew } = this; app.tide.step(dt); if (app.current.tidal) app.setCurrent(null); wx.at[0] = b.p[0] - wx.carried[0]; wx.at[1] = b.p[2] - wx.carried[1];
    if (this.mates.step(dt)) { b._instruments(wx.wind(b.p[0], b.p[2], 10, [0, 0, 0]), { u: 0, w: 0 }, b.v[0], -b.v[2], wx.flow); const o = b.out; crew.tws = o.tws; crew.twa = o.twa; crew.aws = o.aws; b.shape = shapeOf(b.c); b.sails.main.fill = b.sails.main.side; }
    b.depth = -wx.bed(b.p[0], b.p[2]); b.aground = b.depth < b.draftNow;
  }
  /** Can this app go aboard the boat of the one who says `me` of herself? Why not, or ''. */
  _fits(me) { return this.models.includes(me.boat) ? '' : `This app has not got ${SAILING[me.boat]?.name || 'that boat'}, so you cannot go aboard her.`; }
  /** Is the boat sailed here the skipper's, as she has her now? If not, Swift is asked to start again in her (status().crew.move), which ends this room and all in it. */
  _board(id) {
    const me = this.net.peers.get(id)?.me, opts = JSON.stringify(me?.opts || {}); if (!me) return new Promise((done) => { this.waits = { id, done }; });      // she has not said what she sails yet: frame() asks again
    if (this._fits(me)) return Promise.resolve(false); if (me.boat === this.boat.id && opts === JSON.stringify(this.opts || {})) return Promise.resolve(true);
    this.move = { boat: me.boat, opts, word: this.mates.word }; return new Promise(() => {});
  }
  /** Ask to go aboard boat `id`: what Swift must start again with, { boat, opts, word }, or why not (a string). */
  aboard(id) {
    const { mates: M, net } = this, me = net.peers.get(id)?.me; if (!me) return 'She is not in the room.'; if (!this.race.may('move')) return 'Not while you are racing. Leave the race first, on the Race page.'; const no = this._fits(me); if (no) return no;
    if (!M.takes(id)) return `${this.called(id)} is not taking crew.`; return { boat: me.boat, opts: JSON.stringify(me.opts || {}), word: M.boats.get(id).s };
  }
  /** Where somebody's voice comes from: their own boat, or the boat they are crew on; yours when they are aboard with you. Null when out of sight. */
  whereIs(id) {
    const M = this.mates, on = M.crewing(id), mine = M.aboard ? id === M.skipper || on === M.skipper : on === this.net.id; if (mine) return this.boat.p;
    const o = this.list.get(on || id); return o?.seen ? o.boat.p : null;
  }
  /** Once a frame, after the steps: how this boat lies to the others, where they are, and now and then who this is and (the host) the weather and the race. */
  frame(dt) {
    this.time += dt; for (const t of this.timers.filter((q) => q.at <= this.time)) { this.timers.splice(this.timers.indexOf(t), 1); t.f(); }
    const { net, boat: b, wx, app } = this; if (!net.room) return; const M = this.mates, state = this.meet.stand(b, this.race, this.up); this.office.update(dt); M.update(dt); if (this.waits && (net.peers.get(this.waits.id)?.me || !net.peers.has(this.waits.id))) { const { id, done } = this.waits; this.waits = null; if (net.peers.has(id)) this._board(id).then(done); else done(false); }
    if (net.beat(dt) && !M.aboard) net.pose(packPose(b, net.now(), { world: TAG, eta: wx.water(b.p[0], b.p[2], this._w).h, state }));
    this._see(dt); if (M.aboard) this.meet.clock += dt; else this.meet.update(dt, TAG, state); if (this.meet.events.length) this._touches(); if (!M.aboard) this._keepRace();
    if ((this.slow += dt) < 0.5 || !net.id) return; this.slow = 0; this.up = bestAngles(b.polar, Math.max(3, wx.tws / KN)).up;
    const me = this._me(), m = JSON.stringify(me); if (m !== this.told) { this.told = m; net.say(me); }
    for (const p of net.peers.values()) if (p.me && !p.met) { p.met = true; this.say(`${this.called(p.id)} is sailing with you.`, 6); }
    if (net.isHost) {
      const s = signature(app); if (s !== this.sentWorld || (this.sinceWorld += 0.5) >= 2) { this.sentWorld = s; this.sinceWorld = 0; net.say(packWorld(app, net.now())); }
    }
    if (this.office.runs) {
      const r = JSON.stringify(this._raceNews()); if (r !== this.sentRace || (this.shared && (this.sinceRace += 0.5) >= 2)) { this.sentRace = r; this.sinceRace = 0; net.say(JSON.parse(r)); }
    }
    const run = this._myRun(), r = run ? JSON.stringify(run) : ''; if (r && (r !== this.sentRan || (this.sinceRan += 0.5) >= 2)) { this.sinceRan = 0; net.say(run); } this.sentRan = r;
  }
  _raceNews() { return this.shared ? { k: 'race', ...this.shared } : { k: 'race', n: 0 }; }
  _me() { const b = this.boat, S = b.spec; return { k: 'me', name: this.name, boat: b.id, mono: !!S.mono, lwl: S.lwl, hull: { c: S.mono ? 0 : S.hull.c, b: b.hull.bMax, lcg: b.lcg, kg: S.kg, mass: Math.round(b.mass / 50) * 50 }, opts: this.opts, look: null }; }

  /** The other boats as they are to be drawn: each a Boat nobody steps, wearing the pose her own sailor sends (sail/others.js). */
  _see(dt) {
    const { net, list, f, wx } = this; for (const [id, o] of list) { const p = net.peers.get(id); if (!p?.me || p.me.boat !== o.asked || JSON.stringify(p.me.opts) !== o.opts) list.delete(id); }
    for (const p of net.peers.values()) {
      if (!p.me) continue; let o = list.get(p.id); if (this.mates.crewing(p.id) || (this.mates.aboard && p.id === this.mates.skipper)) { if (o) o.seen = false; p.poses.length = this.mates.crewing(p.id) ? 0 : p.poses.length; continue; }      // crew have no boat in the water, and your skipper's is the one you are on
      if (!o) { const id = this._standIn(p.me), b = id && new Boat(id, fitted(id, id === p.me.boat ? p.me.opts || {} : {})); if (!b) continue; b.reset({}); list.set(p.id, (o = { id: p.id, asked: p.me.boat, opts: JSON.stringify(p.me.opts), boat: b, seen: false })); }
      o.name = p.me.name || SAILING[p.me.boat]?.name || `Boat ${p.id}`; o.seen = !!net.sample(p, f) && poseWorld(f) === TAG; if (!o.seen) continue;
      const b = wearPose(o.boat, f, dt); b.p[1] += wx.water(b.p[0], b.p[2], this._w).h - poseEta(f); b.shape = shapeOf(b.c); b.sails.main.fill = b.sails.main.side;      // her own sea's height out, this one's in
    }
  }
  /** Hers if the app has her, else the most like her of those it has. */
  _standIn(me) { if (this.models.includes(me.boat)) return me.boat; const kind = this.models.filter((id) => !!SAILING[id].mono === me.mono); return (kind.length ? kind : [...this.models]).sort((a, b) => Math.abs(SAILING[a].lwl - me.lwl) - Math.abs(SAILING[b].lwl - me.lwl))[0]; }
  /** Those in sight: [{ id, name, boat }]. */
  get seen() { return [...this.list.values()].filter((o) => o.seen); }

  // ------------------------------------------------------------- the weather and the place

  _follow(w) {
    followWorld(this.app, w, this.net.now()); const place = w.place ? w.place.name : '';
    if (place) { if (this.where !== place) this.say(`${this.called(this.net.host)} is sailing at ${place}. This app has only the islands to sail among, so you are not in sight of each other.`, 12, 1); this.where = place; return; }
    this.where = ''; const at = this.fresh && this._hostAt(); if (at) { this.fresh = false; this._put(this._apart(at)); }
  }
  _deep(x, z) { return -groundAt(x, z) - this.app.tide.range / 2 > this.boat.spec.keel.draft + CLEAR; }
  _hostAt() { const f = this.net.peers.get(this.mates.crewing(this.net.host) || this.net.host)?.poses.at(-1)?.f; if (!f || poseWorld(f) !== TAG) return null; const [x, y, z, w] = f.subarray(4, 8); return { x: f[1], z: f[3], heading: ((Math.atan2(-2 * (x * z + y * w), 1 - 2 * (x * x + y * y)) / DEG) % 360 + 360) % 360 }; }
  /** A place in a line across the wind by the host, as every boat in the room has (sail/app.js). */
  _apart(at) {
    const f = this.wx.from * DEG, k = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5][this.net.id - 1] ?? 0;
    for (const back of [1, 2, 3]) for (const side of k ? [k, -k] : [0]) { const x = at.x + Math.cos(f) * side * 45 - Math.sin(f) * back * 50, z = at.z + Math.sin(f) * side * 45 + Math.cos(f) * back * 50; if (this._deep(x, z)) return { x, z, heading: at.heading }; }
    return { x: 0, z: 0, heading: at.heading };
  }
  /** Her place to leeward of the start line, as in sail/app.js, or null. */
  _atLine(laid) {
    const u = laid.from * DEG, k = this.net.id - 1, wide = Math.max(45, this.boat.spec.lwl * 3);
    for (const back of [150, 220, 290, 110, 360]) for (const side of [0, 1, -1, 2, -2]) { const a = back + Math.floor(k / 5) * 70, r = ([0, 1, -1, 2, -2][k % 5] + side * 5) * wide, x = laid.mid[0] - Math.sin(u) * a + Math.cos(u) * r, z = laid.mid[1] + Math.cos(u) * a + Math.sin(u) * r; if (this._deep(x, z)) return { x, z, heading: (this.wx.from + 290) % 360 }; }
    return null;
  }
  /** Put her in the water somewhere else, sailing, with whoever had the helm and the sheets still at them. */
  _put({ x, z, heading }) {
    const { boat: b, crew, wx } = this, hand = b.c.helm === 'hand', trims = b.c.autoTrim; b.reset({ x, z, heading, speed: 3 }); b._instruments(wx.wind(x, z, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.prepare(wx.tws / KN); if (hand) crew.hand(); else crew.holdWind(Math.max(40, Math.min(170, Math.abs(b.out.twa)))); b.c.autoTrim = trims;
  }

  // ------------------------------------------------------------- the race everyone sails

  /** The host lays the course, for all of them. Returns why not, or ''. */
  begin(how) {
    const { net, race: R, boat: b, wx } = this; if (!net.id) return 'You are not in the room yet.'; if (!this.office.runs) return `${this.called(this.office.runner)} runs the races while you sail together.`;
    const all = [b.spec.lwl, ...this.seen.filter((o) => o.id !== this.office.id).map((o) => net.peers.get(o.id)?.me?.lwl || 0)], no = R.begin(b, wx.from, Math.max(2, wx.tws / KN), { ...how, fleet: all.reduce((a, l) => a + l, 0), longest: Math.max(...all), allow: cleanAllow(this.allow) }); if (no) return no;
    const { fleet: _, longest: __, ...rest } = R.how; this.shared = { n: Math.floor(net.now() / 100) % 1e9 || 1, t0: net.now() - R.t * 1000, w: TAG, how: rest, laid: R.laid, ap: false, off: false, rev: 0, gather: 0, recall: false }; R.shared = true; R.rev = 0; R.n = this.shared.n; this.ran.clear(); this.sentRace = ''; return '';
  }
  /** 'skip', 'postpone', 'resume', 'abandon', 'stop' or 'join'. The host is the committee; anyone may leave the race, and come back to it. */
  ask(what) {
    const { race: R, net, shared: S } = this, ours = !!S && R.n === S.n;
    if (what === 'join') this.declined = 0; else if (what === 'stop') { if (ours && this.office.runs) this.shared = null; else if (ours) this.declined = S.n; R.stop(); }
    else if (!R.on || !['skip', 'postpone', 'resume', 'abandon'].includes(what)) return; else if (ours && !this.office.runs) this.say(`${this.called(this.office.runner)} runs this race.`, 6);
    else { R[what](); if (ours) Object.assign(S, { ap: R.postponed, recall: !!R.recalled, off: R.code === 'Abandoned', t0: net.now() - R.t * 1000 }); }
    this.sentRace = '';
  }
  /** Seconds after the starting signal on the clock the room shares; undefined for a race that is not theirs. */
  get at() { const S = this.shared; return S && this.race.n === S.n && this.net.id ? (this.net.now() - S.t0) / 1000 : undefined; }
  _raceFrom(m) {
    const R = this.race; if (!m.n) { if (this.shared && R.on && R.n === this.shared.n) { R.stop(); this.say('The race has been taken away.', 6); } this.shared = null; return; }
    const r = cleanShared(m); if (!r) return; if (r.laid.fixed) { if (this.unable !== r.n) this.say(`${this.called(this.office.runner)} has laid a course with marks of its own, which this app cannot show yet. You are not in this race.`, 12, 1); this.unable = r.n; if (this.shared) { if (this.race.on && this.race.n === this.shared.n) this.race.stop(); this.shared = null; } return; } if (this.shared?.n !== r.n) { this.declined = 0; this.ran.clear(); } this.shared = r;
  }
  _keepRace() {
    const { race: R, shared: S, net } = this; if (!S || S.w !== TAG || this.declined === S.n || !net.id) return;
    const key = `${S.n}.${S.gather}`; if (this.gathered !== key) { this.gathered = key; const go = S.gather && !this.office.runs && (S.ap || net.now() < S.t0 - STARTS[S.how.start].prep * 1000) && this._atLine(S.laid); if (go) { this._put(go); this.say('The race committee has brought you to the start line.', 7); } }
    if (!R.on || R.n !== S.n) { R.take(this.boat, S.laid, S.how, S.ap ? -STARTS[S.how.start].warn - 61 : (net.now() - S.t0) / 1000); R.n = S.n; R.rev = S.rev; }
    if (!R.over && !this.office.runs) { if (R.rev !== S.rev) { R.rev = S.rev; R.shift(this.boat, S.laid, S.how); } if (S.ap && !R.postponed) { if (S.recall) { R.t = Math.max(R.t, 0); R.recall(); } else { R.t = Math.min(R.t, -1); R.postpone(); } } else if (!S.ap && R.postponed) R.resume(); if (S.off) R.abandon(); }
    if (R.events.length) this.fleet._pass(R.events.splice(0));
  }
  _ranFrom(id, m) {
    const r = cleanRan(m), was = this.ran.get(id); if (!r) return; this.ran.set(id, r); if (!this.shared || r.n !== this.shared.n || was?.n !== r.n) return;
    if (r.time != null && was.time == null) this.fleet._pass([{ sounds: FINISH }]); if (r.time != null && was.time == null && !r.code) this.say(`${this.called(id)} has finished.`, 6); else if (r.code && !was.code && r.code !== 'Abandoned') this.say(`${this.called(id)} is out of the race (${r.code}).`, 6);
  }
  _myRun() { const R = this.race, n = this.shared?.n; return n && R.on && R.n === n && !this.mates.aboard ? { k: 'ran', n, next: R.next, dist: Math.round(R.view?.dist || 0), time: R.over && R.time ? Math.round(R.time * 10) / 10 : null, code: R.code || '', owed: R.penalty?.left || 0, of: R.over && R.time && Number.isFinite(R.ofPar) ? Math.round(R.ofPar * 1000) / 1000 : null, ...ratingOf(this.boat.id, this.boat.spec), back: !R.started && !R.over && R.t >= 0 && (R.round || R.flags.has('X')), late: R.started && R.late != null ? Math.round(R.late * 10) / 10 : null, splits: R.splits.slice(0, 25).map((t) => Math.round(t)) } : null; }
  standings() {
    const n = this.shared?.n, me = this._myRun(), rows = me ? [{ ...me, id: this.net.id, name: 'You', boat: this.boat.id, me: true }] : []; if (!n) return [];
    for (const [id, r] of this.ran) if (r.n === n && id !== this.office.id && this.net.peers.get(id)?.me) rows.push({ ...r, id, name: this.called(id), boat: this.net.peers.get(id).me.boat }); return standings(rows, this.race.course?.legs || []);
  }
  /** What a race with others does not allow, kept to every step (sail/app.js keepRules). A tack begun with you at the helm is let through. */
  _keepRules(dt) {
    const R = this.race, b = this.boat, c = b.c, crew = this.crew, off = []; if (!R.on || !R.shared) { this.ruled = 0; return; }
    if (!R.may('trim') && c.autoTrim) { c.autoTrim = false; off.push('The crew does not trim in this race: you do.'); }
    if (!R.may('steer') && c.helm !== 'hand') { const s = crew.swing, round = s > 2 && Math.abs(wrap(b.out.twa - c.target)) < 8 && Math.abs(b.out.rate) < 3; if (s != null && c.helm === 'wind' && s < 15 && !round) crew.swing = s + dt; else { if (s == null) off.push('There is no autopilot in this race: you have the helm.'); crew.hand(); } }
    if (!R.may('engine') && c.throttle.some((t) => t !== 0)) { c.throttle[0] = c.throttle[1] = 0; if (R.t - R.prepAt > 2) off.push('The engines stay off: you are racing.'); }
    if (off.length && this.ruled === R.n) this.say(off[0], 5, 1); this.ruled = R.n;
  }

  /** What has come of boats touching (meet.js): whoever was in the wrong owes two turns if she is racing, and is out if there was damage (sail/app.js touches). */
  _touches() {
    const R = this.race, me = this.net.id;
    for (const e of this.meet.events.splice(0)) {
      if (e.is === 'bump') { this.fleet.events.push({ bump: e.closing }); continue; }
      const by = /^\d/.test(e.rule) ? ` (rule ${e.rule})` : '', why = WHY[e.rule] || '', racing = R.on && !R.over && !!this.shared;
      if (e.a !== me && e.b !== me) { if (racing && e.wrong) this.say(`${this.called(e.a)} and ${this.called(e.b)} touched: ${this.called(e.wrong)} was in the wrong${by}.`, 6); continue; }
      const id = e.a === me ? e.b : e.a, other = this.called(id), hurt = e.damage ? ' It was hard enough to do damage: you are taking some water.' : ''; if (e.damage) this.boat.damage.leak = Math.max(this.boat.damage.leak || 0, 120);
      if (e.wrong === me) { if (R.on && !R.over && !R.code && (R.racing || e.damage)) { R.foul(this.boat, e.rule, why, other, e.damage); this.fleet._pass(R.events.splice(0)); if (hurt) this.say(hurt.trim(), 8, 1); } else this.say(`You and ${other} touched, and you were in the wrong: ${why}${by}.${hurt}`, 10, 1); }
      else if (e.wrong) this.say(`${other} touched you and was in the wrong: ${why}${by}.${racing && this.ran.get(id)?.n === this.shared.n ? (e.damage ? ` ${other} is out of the race.` : ` ${other} owes two turns.`) : ''}${hurt}`, 10, 1);
      else this.say(`You and ${other} touched.${hurt}`, 7, 1);
    }
  }

  // ------------------------------------------------------------- what the app shows

  /** For the panel, or null when you sail alone. key: changes when the boats to draw do. */
  status() {
    const { net, shared: S, boat: b, mates: M } = this; if (!net.room) return null;
    return {
      state: net.state, room: net.room, host: net.isHost, leader: net.guest ? this.called(net.host) : '', where: this.where, key: this.seen.map((o) => `${o.id} ${o.name} ${o.boat.id}`).join(), hand: b.c.helm === 'hand', trims: !!b.c.autoTrim, declined: !!S && this.declined === S.n, knots: Math.round(this.wx.tws / KN),
      crew: { aboard: M.aboard, asking: !!M.asking && !M.aboard, skipper: M.aboard && M.skipper ? this.called(M.skipper) : '', helm: M.helmText, open: !!settings.takeCrew, list: M.aboard ? [] : M.list.map((id) => ({ id, name: this.called(id) })), move: this.move, back: this.back },
      boats: [...net.peers.values()].filter((p) => p.me).map((p) => ({ id: p.id, name: this.called(p.id), takes: !M.aboard && !M.asking && !M.list.length && M.takes(p.id), text: M.crewing(p.id) ? (M.crewing(p.id) === net.id ? 'aboard with you' : `aboard ${this.called(M.crewing(p.id))}’s boat`) : M.aboard && p.id === M.skipper ? 'your skipper' : p.poses.length && poseWorld(p.poses.at(-1).f) !== TAG ? 'somewhere else' : p.age > 3 ? 'away' : `${Math.round(Math.hypot(p.poses.at(-1).f[1] - b.p[0], p.poses.at(-1).f[3] - b.p[2]) / 10) * 10} m off` })),
    };
  }
}

const RINGS = [0, 0.12, 0.25, 0.38, 0.5, 0.6, 0.7, 0.78, 0.85, 0.91, 0.96, 1, 1.01], ROUND = 72;
const SAND = [0xd8, 0xc7, 0x9f], ROCK = [0x8d, 0x85, 0x76], GRASS = [0x6f, 0x82, 0x50], ease = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/**
 * The islands, to draw, as chart.js builds them: for each { x, z, reach (m, of its furthest shore), rings, round, points } where points are rings * (round + 1) of x, y, z from
 * its middle, ring by ring from the top, each ring closed on itself, and colours the red, green and blue (0..255) at each of them.
 */
export function islands() {
  return ISLANDS.map((o) => {
    const points = [], colours = []; let reach = 0;
    for (const f of RINGS) for (let i = 0; i <= ROUND; i++) { const th = ((i % ROUND) / ROUND) * Math.PI * 2, edge = shore(o, th), r = edge * f, x = r * Math.cos(th), z = r * Math.sin(th), y = rise(o, f, edge, o.x + x, o.z + z); points.push(x, y, z); colours.push(...mix(mix(SAND, GRASS, ease(y, 2.2, 6)), ROCK, ease(rough(o.x + x * 2, o.z + z * 2), 0.25, 0.6) * (y > 3 ? 0.8 : 0)).map(Math.round)); reach = Math.max(reach, r); }
    return { x: o.x, z: o.z, reach, rings: RINGS.length, round: ROUND, points, colours };
  });
}
