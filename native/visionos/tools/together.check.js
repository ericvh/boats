// Sailing with other people in the native app, without a headset: node native/visionos/tools/together.check.js
// Two boats sailed as the app sails them (sim/together.js), joined through relay/worker.js itself with stand-ins for what
// Cloudflare gives it, on clocks that disagree.
import { SAILING } from '../../../src/sail/specs.js';
import { Boat } from '../../../src/sail/boat.js';
import { Crew } from '../../../src/sail/crew.js';
import { Weather, KN } from '../../../src/sail/weather.js';
import { groundAt } from '../../../src/sail/isles.js';
import { Room } from '../../../relay/worker.js';
import { Fleet } from '../sim/fleet.js';
import { Together, islands } from '../sim/together.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };

// ---- the relay, kept in memory; its clock is `time`
let time = Date.now(); Date.now = () => time;
const rooms = new Map(); let made = null;
class Sock { constructor() { this.open = true; } send(x) { if (!this.open) throw new Error('closed'); this.to?.(typeof x === 'string' ? 'text' : 'data', x); } close(code) { if (this.open) { this.open = false; this.to?.('close', code); } } accept() {} serializeAttachment(t) { this.tag = t; } deserializeAttachment() { return this.tag; } }
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = made = new Sock(); } };
globalThis.Response = class {};
const roomAt = (name) => { if (!rooms.has(name)) { const all = []; rooms.set(name, new Room({ getWebSockets: () => all.filter((s) => s.open), acceptWebSocket: (s) => all.push(s) })); } return rooms.get(name); };

/** One headset: her boat, and the part Together.swift plays. */
class Headset {
  constructor(id, tws, wrong, name) {
    this.wx = new Weather({ tws: tws * KN, from: 0, gust: 0.35, sea: 'bay' }); this.boat = new Boat(id, SAILING[id]); this.crew = new Crew(this.boat); this.boat.reset({ heading: 300, speed: 3 }); this.boat._instruments(this.wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); this.crew.prepare(tws); this.crew.holdWind(60);
    this.fleet = new Fleet(this.boat, this.crew, this.wx); this.room = this.fleet.room = new Together(this.fleet, ['mono25', 'cruisingcat51'], () => time + wrong); this.room.name = name; this.said = []; this.socks = new Map(); this.inbox = [];
  }
  async step(h) {
    for (const [n, kind, what] of this.inbox.splice(0)) this.room.hear(n, kind, what);
    if (this.room.on) this.room.step(h); this.wx.step(h); this.crew.update(h); this.boat.step(h, this.wx); this.fleet.step(h); this.room.frame(h); this.said.push(...this.fleet.heard());
    for (const [n, kind, what] of this.room.out() || []) {
      if (kind === 'open') { const R = roomAt(what.split('/').pop()); made = null; const p = R.fetch(); const s = made; s.room = R; this.socks.set(n, s); const back = (k, x) => this.inbox.push([n, k, k === 'data' ? [...new Uint8Array(x)] : x]); s.to = back; await p; this.inbox.unshift([n, 'open', '']); if (s.first) back('text', s.first); }
      else { const s = this.socks.get(n); if (!s?.open) continue; if (kind === 'close') { s.room.webSocketClose(s, 1000); } else s.room.webSocketMessage(s, kind === 'text' ? what : new Uint8Array(what).buffer); }
    }
  }
}
Sock.prototype.send = (function (send) { return function (x) { if (!this.to) { this.first = x; return; } return send.call(this, x); }; })(Sock.prototype.send);
const sail = async (all, secs, each) => { for (let t = 0; t < secs; t += 1 / 60) { time += 1000 / 60; for (const a of all) await a.step(1 / 60); if (each?.() === true) return; } };
const away = (a, b) => Math.hypot(a.boat.p[0] - b.boat.p[0], a.boat.p[2] - b.boat.p[2]);

const A = new Headset('mono25', 14, -4200, 'Ann'), B = new Headset('cruisingcat51', 9, 73000, 'Ben');
ok('not a room', A.room.join('../x', null) !== '' && !A.room.on);
ok('a new room', A.room.join('', [0, 37, 74, 111, 148, 185, 222, 3]) === '' && /^[a-z2-9]{8}$/.test(A.room.net.room)); await sail([A], 20);
ok('hosts it', A.room.net.isHost && A.room.status().state === 'on');
ok('by the link to it', B.room.join(`https://example.org/sail.html?boat=mono25&with=${A.room.net.room}`, null) === ''); await sail([A, B], 8);
ok('in each other\'s sight', A.room.seen.length === 1 && B.room.seen.length === 1 && A.room.seen[0].name === 'Ben' && A.room.seen[0].boat.id === 'cruisingcat51', JSON.stringify(A.room.status().boats));
ok('put in the water by the host', away(A, B) < 150, `${away(A, B).toFixed(0)} m`);
ok('one wind', Math.abs(B.wx.tws / KN - 14) < 0.01 && Math.abs(A.wx.t - B.wx.t) < 0.2, `${(B.wx.tws / KN).toFixed(1)} kn`);
{ const g = A.room.seen[0].boat, d = Math.hypot(g.p[0] - B.boat.p[0], g.p[2] - B.boat.p[2]); ok('drawn where she is', d < 2.5 && g.origin().every(Number.isFinite) && g.shape.main.depth > 0, `${d.toFixed(2)} m, a moment late`); }
ok('told of', A.said.some((e) => e.text === 'Ben is sailing with you.') && B.said.some((e) => e.text === 'Ann is sailing with you.'));

// ---- a race: the host's, for both
ok('only the host lays a course', /^Ann runs/.test(B.fleet.begin({ card: 'W1', beat: 'short', start: 'one', prep: 'P' })));
A.room.allow = ['trim', 'steer']; const no = A.fleet.begin({ card: 'W1', beat: 'short', start: 'one', prep: 'P' }); await sail([A, B], 3);
ok('the same course for both', no === '' && B.fleet.race.on && Math.hypot(A.fleet.race.course.marks[1][0] - B.fleet.race.course.marks[1][0], A.fleet.race.course.marks[1][1] - B.fleet.race.course.marks[1][1]) < 1e-6, no);
ok('on one clock', Math.abs(A.fleet.race.t - B.fleet.race.t) < 0.05, `${A.fleet.race.t.toFixed(2)} and ${B.fleet.race.t.toFixed(2)} s`);
ok('the crew and the pilot as allowed', A.boat.c.autoTrim && B.boat.c.helm === 'wind');
ok('the committee is there for both', A.fleet.view().length === 49 && B.fleet.view().every(Number.isFinite) && B.fleet.status().runs === false && A.fleet.status().runs);
ok('both in the standings', A.fleet.status().order.length === 2 && B.fleet.status().order.some((r) => r.name === 'Ann'), JSON.stringify(B.fleet.status().order));
A.fleet.ask('postpone'); await sail([A, B], 2); ok('postponed for both', B.fleet.race.postponed); A.fleet.ask('resume'); await sail([A, B], 2); ok('and on again', !B.fleet.race.postponed && Math.abs(A.fleet.race.t - B.fleet.race.t) < 0.05);
B.fleet.ask('stop'); await sail([A, B], 2); ok('a guest may leave it', !B.fleet.race.on && A.fleet.race.on && B.room.status().declined); B.fleet.ask('join'); await sail([A, B], 2); ok('and come back', B.fleet.race.on);
A.fleet.ask('stop'); await sail([A, B], 2); ok('taken away for both', !B.fleet.race.on && B.said.some((e) => /taken away/.test(e.text || '')));
A.room.allow = []; A.fleet.begin({ card: 'W1', beat: 'short', start: 'one', prep: 'P' }); await sail([A, B], 3);
ok('nothing allowed: you steer and trim', !A.boat.c.autoTrim && B.boat.c.helm === 'hand' && B.room.status().hand && !B.room.status().trims); A.fleet.ask('stop'); await sail([A, B], 1);

// ---- a touch: one call, the same for both
A.said.length = B.said.length = 0; const [x, z] = [A.boat.p[0], A.boat.p[2]]; for (const [h, x1, z1, hd] of [[A, x, z, 315], [B, x - 28, z - 6, 45]]) { h.boat.reset({ x: x1, z: z1, heading: hd, speed: 3 }); h.boat._instruments(h.wx.wind(x1, z1, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); h.crew.holdWind(45); h.boat.c.autoTrim = true; }
await sail([A, B], 25, () => A.said.some((e) => /touched/.test(e.text || '')) && B.said.some((e) => /touched/.test(e.text || '')));
{ const a = A.said.find((e) => /touched/.test(e.text || ''))?.text || '', b = B.said.find((e) => /touched/.test(e.text || ''))?.text || ''; ok('a touch is called once for both', /in the wrong/.test(a) && /in the wrong/.test(b) && /you were/.test(a) !== /you were/.test(b), `${a} | ${b}`); }

// ---- the islands
const L = islands(); ok('the islands to draw', L.length === 5 && L.every((o) => o.points.length === o.rings * (o.round + 1) * 3 && o.points.every(Number.isFinite)));
B.boat.reset({ x: L[0].x + 520, z: L[0].z, heading: 270, speed: 3 }); await sail([A, B], 90, () => B.said.some((e) => /Aground/.test(e.text || ''))); ok('and to run aground on', B.boat.aground && B.said.some((e) => /Aground/.test(e.text || '')), `${(-groundAt(B.boat.p[0], B.boat.p[2])).toFixed(1)} m of water`);

// ---- going
A.room.leave(); await sail([A, B], 2); ok('the host leaves, and the other is host', B.room.net.isHost && B.room.seen.length === 0 && !A.room.on && A.room.status() === null && !A.wx.bed && A.wx.gust === 0.35);
A.room.join(B.room.net.room, null); await sail([A, B], 5); ok('and may come back as a guest', A.room.net.guest && A.room.seen.length === 1);
log(bad ? `${bad} FAILED` : 'All well.'); if (bad) globalThis.process?.exit(1);
