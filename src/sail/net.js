// Sailing together: the line to the relay, the clock everyone shares, and where the other boats are.
// No graphics here: others.js draws them, and world.js shares the wind and the place. The relay is serve.py for a
// working copy and relay/worker.js for the published site; what it passes on is described at the top of each.
//
// Every browser sails its own boat and tells the rest how she lies ten times a second (a "pose": binary, below).
// Each draws the others a moment late, between two poses, so they move smoothly. Slower news goes as text (JSON).
//
// When the relay does not answer someone opening a room, the room is opened on a public server instead (nats.js), under a
// code of another shape. A room is on one or the other for as long as it lasts, and its code says which.

import { Line, backupRoom, backupCode } from './nats.js';

/** The published relay: relay/worker.js at its own name (it also answers at wss://boats-relay.ericvh.workers.dev, which some networks block). Empty: only a working copy (serve.py) can sail together. */
export const RELAY = 'wss://vyc.ageddon.com';
export const MOST = 10;                       // boats in a room
export const LATE = 0.15;                     // seconds behind that the others are drawn, so there is a pose either side to draw between
const JUMP = 40;                              // metres between two poses that no boat sails
const EVERY = 0.1, COAST = 0.5;               // seconds: between poses; how long a boat runs on with no news
export const AWAY = 3;                        // seconds without a pose before a boat is shown as away
const WAIT = 4000;                            // ms the relay has to answer someone opening a room, before the room goes to the public server
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';      // none that are mistaken for another
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** A working copy, served by serve.py on this computer or network. */
export const isLocal = (loc) => /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(loc.hostname);
/** Where the relay is for a page: its own server if that is serve.py, else the published one. `asked` is the page's ?relay=, a developer's aid. */
export function relayFor(loc, asked) {
  if (asked && /^wss?:\/\/[\w.:-]+$/.test(asked)) return asked;
  return isLocal(loc) ? `${loc.protocol === 'https:' ? 'wss' : 'ws'}://${loc.host}` : RELAY || null;
}
/** A name for a new room: eight letters and figures nobody could guess. */
export function roomCode(random = (a) => crypto.getRandomValues(a)) { return [...random(new Uint8Array(8))].map((b) => LETTERS[b % LETTERS.length]).join(''); }
export const cleanRoom = (text) => (/^(b-)?[a-z0-9]{4,16}$/i.test(text || '') ? text.toLowerCase() : null);      // "b-": a room on the public server (nats.js)

// ---------------------------------------------------------------------- pose
// A boat as the others need her to draw her: a time (shared clock, ms, 8 bytes) and POSE numbers (4 bytes each).

export const POSE = 54;
const BYTES = 8 + 4 * POSE, P = 1, Q = 4, V = 8, ETA = 11, MAST = 51, FLAGS = 52, LIGHTS = 53;
const STEPS = new Set([0, 36, MAST, FLAGS, LIGHTS]);      // numbers that change at once, not by degrees
export const LAMPS = [null, 'deck', 'tricolour', 'anchor'];
/** How a boat stands under the racing rules (rules.js), as her own browser sees it: bits of her pose's flags, which poseState reads back. */
export const STATE = { capsized: 4, fast: 8, port: 16, tacking: 32, turning: 64, back: 128, astern: 256, racing: 512 };
const WING = [1024, 2048];      // more of the same flags: a whisker pole holds her headsail out to port, or to starboard

/** world: which chart she is on (world.js). eta: how high the water stands under her, on the sender's sea. lights: one of LAMPS. state: bits of STATE from `port` on. */
export function packPose(b, t, { world = 0, eta = 0, lights = null, state = 0 } = {}) {
  const c = b.c, m = b.sails.main, j = b.sails.jib, o = b.out, D = b.damage, M = D.mast, buf = new ArrayBuffer(BYTES), d = new DataView(buf);
  const f = [world, ...b.p, ...b.q, ...b.toWorld(...b.v), eta,      // her speed over the ground, not through her own axes: others run her on with it
    b.boom, b.jib, b.tryAng, b.tryUp, b.hoisted, b.unfurled, b.reefNow, b.rudder, b.wheel, b.pole, b.poleSide, b.boards[0], b.boards[1],
    m.side, m.luff, m.stall, m.aws ?? NaN, j.side, j.luff, j.stall, j.aws ?? NaN, o.aws || 0, o.awa || 0, o.bsp || 0,
    c.headsail, c.car, c.lead, c.poleUp, c.mainSheet, c.jibSheet, c.vang, c.outhaul, c.backstay, c.cunningham, c.throttle[0], c.throttle[1],
    D.main.torn, D.trysail.torn, D.heads[c.headsail]?.torn || 0, M ? (M.side < 0 ? -1 : 1) * (1 + clamp(M.cut, 0, 1)) : 0,
    (M?.sail ? 1 : 0) + (c.trysail ? 2 : 0) + (b.capsized ? 4 : 0) + (b.aground || b.tackle?.held ? 8 : 0) + (state & 0x3f0) + (b.wing ? WING[b.wing < 0 ? 0 : 1] : 0), Math.max(0, LAMPS.indexOf(lights))];
  d.setFloat64(0, t); for (let i = 0; i < POSE; i++) d.setFloat32(8 + 4 * i, f[i]);
  return buf;
}
/** { t, f } from what arrived (`skip` bytes in), or null if it is not a pose or makes no sense. */
export function readPose(buf, skip = 0) {
  if (buf.byteLength !== skip + BYTES) return null;
  const d = new DataView(buf, skip), f = new Float32Array(POSE), t = d.getFloat64(0);
  for (let i = 0; i < POSE; i++) f[i] = d.getFloat32(8 + 4 * i);
  for (let i = 0; i < ETA + 1; i++) if (!Number.isFinite(f[i])) return null;
  const n = Math.hypot(f[Q], f[Q + 1], f[Q + 2], f[Q + 3]); if (!Number.isFinite(t) || n < 0.5 || n > 2) return null;
  return { t, f };
}
/** Part of the way (k: 0..1) from one pose to the next. */
export function blendPose(a, b, k, out) {
  for (let i = 0; i < POSE; i++) out[i] = STEPS.has(i) || !Number.isFinite(a[i] + b[i]) ? (k < 0.5 ? a[i] : b[i]) : a[i] + (b[i] - a[i]) * k;
  const s = a[Q] * b[Q] + a[Q + 1] * b[Q + 1] + a[Q + 2] * b[Q + 2] + a[Q + 3] * b[Q + 3] < 0 ? -1 : 1; let n = 0;      // the short way round
  for (let i = Q; i < Q + 4; i++) { out[i] = a[i] + (s * b[i] - a[i]) * k; n += out[i] * out[i]; }
  n = Math.sqrt(n) || 1; for (let i = Q; i < Q + 4; i++) out[i] /= n;
  return out;
}
/** Put a pose on a boat that is only drawn (a Boat nobody steps): everything rig.js reads. dt: seconds since the last, for a fallen mast. */
export function wearPose(b, f, dt = 0) {
  const c = b.c, m = b.sails.main, j = b.sails.jib, D = b.damage, n = (v) => (Number.isFinite(v) ? v : undefined);
  b.p[0] = f[P]; b.p[1] = f[P + 1]; b.p[2] = f[P + 2]; b.q[0] = f[Q]; b.q[1] = f[Q + 1]; b.q[2] = f[Q + 2]; b.q[3] = f[Q + 3]; b._rot(); [b.v[0], b.v[1], b.v[2]] = b.toBody(f[V], f[V + 1], f[V + 2]);
  [b.boom, b.jib, b.tryAng, b.tryUp, b.hoisted, b.unfurled, b.reefNow, b.rudder, b.wheel, b.pole, b.poleSide, b.boards[0], b.boards[1]] = f.subarray(12, 25);
  m.side = f[25]; m.luff = f[26]; m.stall = f[27]; m.aws = n(f[28]); j.side = f[29]; j.luff = f[30]; j.stall = f[31]; j.aws = n(f[32]); b.out.aws = f[33]; b.out.awa = f[34]; b.out.bsp = f[35];
  c.headsail = clamp(Math.round(f[36]), -1, b.spec.headsails.length - 1); [c.car, c.lead, c.poleUp, c.mainSheet, c.jibSheet, c.vang, c.outhaul, c.backstay, c.cunningham, c.throttle[0], c.throttle[1]] = f.subarray(37, 48);
  D.main.torn = f[48]; D.trysail.torn = f[49]; D.heads.forEach((h, i) => { h.torn = i === c.headsail ? f[50] : 0; });
  const flags = f[FLAGS] | 0, down = f[MAST]; c.trysail = !!(flags & 2); b.capsized = !!(flags & 4); b.fast = !!(flags & 8);      // fast: aground, anchored or on a mooring
  b.wing = !b.takesPole(b.spec.headsails[c.headsail]) ? 0 : flags & WING[0] ? -1 : flags & WING[1] ? 1 : 0; b.whisker.out = Math.abs(b.wing); b.whisker.side = b.wing;
  if (!down) D.mast = null; else { D.mast ||= { side: Math.sign(down), t: 0, cutting: false, cut: 0, gone: 0, sail: !!(flags & 1) }; D.mast.cut = Math.abs(down) - 1; D.mast.t += dt; if (D.mast.cut >= 1) D.mast.gone += dt; }
  return b;
}
export const poseState = (f) => f[FLAGS] | 0, poseAt = (f) => f.subarray(P, P + 3), poseTurn = (f) => f.subarray(Q, Q + 4), poseSpeed = (f) => f.subarray(V, V + 3);
export const poseWorld = (f) => f[0], poseEta = (f) => f[ETA], poseLights = (f) => LAMPS[f[LIGHTS] | 0] || null;

// ----------------------------------------------------------------------- net

export class Net {
  /** socket: makes a WebSocket; clock: this computer's time, ms; later: setTimeout. Given so the checks can run without a browser. */
  constructor({ socket = (url) => new WebSocket(url), clock = () => Date.now(), later = (f, ms) => setTimeout(f, ms) } = {}) {
    Object.assign(this, { socket, clock, later, ws: null, url: '', room: '', backup: null, mine: false, met: false, moved: false, id: 0, host: 0, state: 'off', peers: new Map(), skew: 0, lag: Infinity, tries: 0, owed: 0, pinged: 0, pings: 0, wanted: [] });
    this.on = { change() {}, joined() {}, left() {}, text() {} };      // the roster or the state changed; a boat came; one went; text(id, message)
  }
  /** The time on the clock everyone in the room shares, ms. */
  now() { return this.clock() + this.skew; }
  get isHost() { return this.id > 0 && this.id === this.host; }
  /** Following someone else's wind and place. */
  get guest() { return this.id > 0 && this.id !== this.host; }
  /** Which server the room is on: 'backup' is the public one (nats.js), where voices have no TURN server to fall back on. */
  get via() { return backupRoom(this.room) ? 'backup' : 'main'; }

  /** backup: the public server's address, if it may be used. mine: this room is being opened, not joined, so nobody else has its code yet and it can
   *  still go to the public server if the relay does not answer; it then has another code, and `moved` is set. */
  join(relay, room, { backup = null, mine = false } = {}) {
    this.leave(); Object.assign(this, { relay, room, backup, mine: mine && !!backup, met: false, moved: false, tries: 0, who: {} });
    if (!relay && this.mine) this._move(); else this._open();
  }
  _move() { const old = this.ws; this.ws = null; try { old?.close(); } catch { /* never opened */ } this.room = backupCode(roomCode() + roomCode()); this.mine = false; this.moved = true; this.tries = 0; this.who = {}; this._open(); }
  leave() { const ws = this.ws; this.ws = null; this.room = ''; this._gone('off'); try { ws?.close(1000); } catch { /* never opened */ } }
  _gone(state) { const had = this.id; this.id = this.host = 0; this.peers.clear(); this.state = state; if (had || state !== 'off') this.on.change(); }

  _open() {
    const far = backupRoom(this.room); if (far ? !this.backup : !this.relay) return this._gone('lost');
    const ws = (this.ws = far ? new Line(this.backup, this.room, { socket: this.socket, clock: this.clock, later: this.later, skew: () => this.skew, most: MOST, who: this.who }) : this.socket(`${this.relay}/relay/${this.room}`));
    ws.binaryType = 'arraybuffer'; this.state = 'joining'; this.lag = Infinity; this.pings = 0; this.on.change();
    if (this.mine) this.later(() => { if (ws === this.ws && this.mine && !this.met) this._move(); }, WAIT);
    ws.onmessage = (e) => { if (ws === this.ws) this._hear(e.data); };
    ws.onclose = (e) => {
      if (ws !== this.ws) return; this.ws = null;
      if (this.mine && !this.met && e.code !== 4001 && e.code !== 4002) return this._move();
      if (e.code === 4001) return this._gone('full');
      if (e.code === 4002 || ++this.tries > 5) return this._gone('lost');
      this._gone('joining'); this.later(() => { if (!this.ws && this.room && this.state === 'joining') this._open(); }, 1500 * this.tries);
    };
    ws.onerror = () => {};
  }
  _peer(id) { let p = this.peers.get(id); if (!p && id > 0 && id <= MOST && id !== this.id) this.peers.set(id, (p = { id, me: null, poses: [], age: Infinity })); return p; }

  _hear(data) {
    if (typeof data !== 'string') {
      const p = this.id && this._peer(new Uint8Array(data, 0, 1)[0]), pose = p && readPose(data, 1), last = p?.poses[p.poses.length - 1];
      if (pose && (!last || pose.t > last.t)) { p.poses.push(pose); if (p.poses.length > 12) p.poses.shift(); }
      return;
    }
    const gap = data.indexOf(' '), word = gap < 0 ? data : data.slice(0, gap), rest = gap < 0 ? '' : data.slice(gap + 1);
    if (word === 'hi') {
      const [id, now, host, others] = rest.split(' '); this.id = +id; this.host = +host; this.skew = +now - this.clock(); this.tries = 0; this.met = true; this.peers.clear(); this.state = 'on';
      for (const o of (others || '').split(',')) if (o) this._peer(+o);
      this._ping(); this.on.change(); for (const p of this.peers.values()) this.on.joined(p.id);
    } else if (word === 'in') { if (this._peer(+rest)) { this.on.joined(+rest); this.on.change(); } }
    else if (word === 'out') { const [id, host] = rest.split(' '); const p = this.peers.get(+id); this.host = +host || this.host; if (this.peers.delete(+id)) this.on.left(+id, p); this.on.change(); }
    else if (word === 'host') { if (+rest > 0) { this.host = +rest; this.on.change(); } }      // only from a room on the public server: who leads has changed and nobody has left
    else if (word === 'pong') {
      const [sent, theirs] = rest.split(' ').map(Number), lag = this.clock() - sent; if (!(lag >= 0)) return;
      if (lag <= this.lag) { this.lag = lag; this.skew = theirs - (sent + lag / 2); } else this.lag *= 1.05;      // the quickest answer is the truest; let an old one age, for clocks drift
    } else if (word === 'turn') { let m = null; try { m = JSON.parse(rest); } catch { return; } const list = Array.isArray(m?.iceServers) ? m.iceServers : []; for (const done of this.wanted.splice(0)) done(list); }
    else {
      const p = this.id && this._peer(+word); let m = null; if (!p) return; try { m = JSON.parse(rest); } catch { return; } if (!m || typeof m !== 'object') return;
      if (m.k === 'me') { p.me = cleanMe(m); this.on.change(); } else this.on.text(p.id, m);
    }
  }
  _ping() { this.pings++; this.pinged = 0; this._send(`ping ${this.clock()}`); }
  _send(what) { try { if (this.ws?.readyState === 1) this.ws.send(what); } catch { /* closing */ } }

  /** Tell one boat something, and nobody else. */
  tellOne(id, message) { if (this.id) this._send(`to ${id} ${JSON.stringify(message)}`); }
  /** The servers that help two browsers find a way to each other (voice.js), from the relay; null if it does not answer, being an older one. */
  askTurn() { return new Promise((done) => { if (!this.id) return done(null); this.wanted.push(done); this._send('turn'); this.later(() => { if (this.wanted.includes(done)) { this.wanted = this.wanted.filter((f) => f !== done); done(null); } }, 5000); }); }
  /** Tell everyone something slow: who you are ({ k: 'me', ... }), or the world (world.js). */
  say(message) { if (this.id) this._send(JSON.stringify(message)); }
  /** Each frame. True when a pose is due; send it with pose(). */
  beat(dt) {
    if (!this.id) return false;
    if ((this.pinged += dt) > (this.pings < 6 ? 0.4 : 10)) this._ping();
    if ((this.owed += dt) < EVERY) return false; this.owed = Math.min(this.owed - EVERY, EVERY); return true;
  }
  pose(buf) { this._send(buf); }

  /** Where a boat is now, as POSE numbers in `out`: between her last poses, or running on a little from the last. Null before the first. */
  sample(p, out) {
    const L = p.poses, n = L.length; if (!n) return null;
    const now = this.now(), at = now - LATE * 1000; let i = n - 1; while (i > 0 && L[i].t > at) i--;
    const a = L[i], b = L[i + 1]; p.age = (now - L[n - 1].t) / 1000;
    if (b && a.t <= at && Math.hypot(b.f[P] - a.f[P], b.f[P + 2] - a.f[P + 2]) > JUMP) { out.set(b.f); return out; }      // she has started again somewhere else: she did not sail there
    if (b && a.t <= at) return blendPose(a.f, b.f, (at - a.t) / (b.t - a.t), out);
    out.set(a.f); const run = clamp((at - a.t) / 1000, 0, COAST); for (let k = 0; k < 3; k++) out[P + k] += a.f[V + k] * run * (k === 1 ? 0 : 1);
    return out;
  }
}

/** Who a sailor says they are, with nothing taken on trust: { name, boat, mono, lwl, hull, opts, look, dress }. The look, and what she has been dressed in (boats/custom.js), are checked where they are used. */
function cleanMe(m) {
  const text = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, n) : '');
  const num = (v, lo, hi, or) => (Number.isFinite(v) ? clamp(v, lo, hi) : or), lwl = num(m.lwl, 2, 60, 12), mono = !!m.mono, h = m.hull && typeof m.hull === 'object' ? m.hull : {};
  const hull = { c: mono ? 0 : num(h.c, 0, 15, lwl * 0.22), b: num(h.b, 0.1, 10, mono ? lwl * 0.15 : lwl * 0.05), lcg: num(h.lcg, 0, lwl, lwl * 0.45), kg: num(h.kg, -5, 10, 0), mass: num(h.mass, 50, 2e6, 4000) };      // hull: half the gap between a catamaran's hulls, half a hull's beam, where she is measured from, her weight
  const word = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), opts = Object.fromEntries(Object.entries(m.opts && typeof m.opts === 'object' ? m.opts : {}).filter(([k, v]) => word(k) && (typeof v === 'boolean' || word(v))).slice(0, 16));      // her options as she has them (options.js): which keel, a windscreen or none
  return { name: text(m.name, 20), boat: word(m.boat) ? m.boat : '', mono, lwl, hull, opts, look: m.look && typeof m.look === 'object' ? m.look : null, dress: m.dress && typeof m.dress === 'object' ? m.dress : null };
}
