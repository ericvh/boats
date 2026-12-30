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
    this.fleet = new Fleet(this.boat, this.crew, this.wx); this.room = this.fleet.room = new Together(this.fleet, ['mono25', 'cruisingcat51'], () => time + wrong); this.room.name = name; this.said = []; this.socks = new Map(); this.inbox = []; this.mic = { there: true, shut: true }; this.pcs = new Map(); this.did = [];
  }
  /** The part Voice.swift plays, with connections that only pass their names about. */
  voices() {
    const v = this.room.voice; for (const [n, what, arg, ask] of v.out() || []) {
      this.did.push(what); const done = (x) => v.news(n, 'done', [ask, x]), pc = this.pcs.get(n), up = () => { if (pc.local && pc.remote) v.news(n, 'state', 'connected'); };
      if (what === 'mic') { this.mic.shut = !this.mic.there; done(this.mic.there); } else if (what === 'mute') this.mic.mute = arg; else if (what === 'shut') this.mic.shut = true;
      else if (what === 'open') this.pcs.set(n, { n }); else if (what === 'talk' || what === 'listen') pc.way = what; else if (what === 'close') this.pcs.delete(n);
      else if (what === 'offer' || what === 'answer') done(`${what} of ${this.room.name}`); else if (what === 'local') { pc.local = arg.sdp; done(null); v.news(n, 'found', { candidate: `by ${this.room.name}`, sdpMid: '0', sdpMLineIndex: 0 }); up(); }
      else if (what === 'remote') { pc.remote = arg.sdp; done(null); up(); } else if (what === 'ice') { pc.found = arg.candidate; done(null); }
      else if (what === 'stats') done([{ id: 'T', type: 'transport', selectedCandidatePairId: 'P' }, { id: 'P', type: 'candidate-pair', localCandidateId: 'L', remoteCandidateId: 'R' }, { id: 'L', type: 'local-candidate', candidateType: 'relay' }, { id: 'R', type: 'remote-candidate', candidateType: 'host' }]);
    }
  }
  async step(h) {
    for (const [n, kind, what] of this.inbox.splice(0)) this.room.hear(n, kind, what);
    if (this.room.on && this.room.mates.aboard) { this.wx.step(h); this.room.ride(h); } else { if (this.room.on) this.room.step(h); this.wx.step(h); this.crew.update(h); this.boat.step(h, this.wx); this.fleet.step(h); }      // as sim.js step has it
    this.room.frame(h); this.said.push(...this.fleet.heard()); this.voices();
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

// ---- voice: the page's own calls, with the connections made elsewhere
{
  const va = A.room.voice, vb = B.room.voice, a = A.room.net.id < B.room.net.id ? A : B, b = a === A ? B : A; A.said.length = B.said.length = 0;
  va.start(); await sail([A, B], 2); ok('voice on, and the other told', va.state === 'on' && !A.mic.shut && !A.mic.mute && va.status().mic && B.said.some((e) => /^Ann has voice on/.test(e.text || '')) && A.pcs.size === 0, va.text);
  vb.start(); await sail([A, B], 4); const [pa] = a.pcs.values(), [pb] = b.pcs.values();
  ok('one call between them', A.pcs.size === 1 && B.pcs.size === 1 && pa.local === `offer of ${a.room.name}` && pb.remote === pa.local && pa.remote === `answer of ${b.room.name}` && pa.found === `by ${b.room.name}` && pb.found === `by ${a.room.name}` && pa.way === 'talk', JSON.stringify([pa, pb]));
  ok('and how it goes', va.status().boats.length === 1 && va.status().boats[0].how === 'relayed', JSON.stringify(va.status()));
  A.boat.reset({ x: B.boat.p[0] - 100, z: B.boat.p[2], heading: 0, speed: 3 }); await sail([A, B], 1); let e = va.ears(); const o = A.room.seen[0].boat.p;
  ok('heard from where she is', e.length === 7 && e[0] === [...A.pcs.keys()][0] && e[1] === 0 && e[2] > 0.15 && e[2] < 0.4 && e[3] < 12000 && Math.abs(e[4] - o[0]) < 0.01 && Math.abs(e[6] - o[2]) < 0.01, e.map((x) => x.toFixed(2)).join(' '));
  vb.setOpen(false); await sail([A, B], 0.5); ok('the microphone shut', B.mic.mute === true); vb.talk(true); await sail([A, B], 0.5); e = va.ears();
  ok('but not to the radio', B.mic.mute === false && e[1] === 1 && va.status().quiet && va.status().air === 'Ben on the radio' && vb.status().air === 'You are on the radio'); vb.talk(false); await sail([A, B], 1); ok('which is let go', B.mic.mute === true && va.ears()[1] === 0 && !va.status().quiet);
  { const on = async (ms, tap) => { vb.press(true); await sail([A, B], ms / 1000); vb.press(false); if (tap) vb.tap(); await sail([A, B], 0.6); return va.ears()[1] === 1; }; ok('held it is on till let go, tapped till tapped again, scrolled over not at all', !await on(800, true) && !await on(100, false) && await on(100, true) && !await on(100, true) && await on(100, true) && !await on(800, true)); }
  vb.stop(); await sail([A, B], 1); ok('voice off, and hung up', B.mic.shut && A.pcs.size === 0 && B.pcs.size === 0 && va.ears().length === 0 && !vb.status().boats.length);
  B.mic.there = false; vb.start(); await sail([A, B], 4); ok('no microphone: listens only', B.pcs.size === 1 && vb.state === 'on' && !vb.status().mic && B.said.some((x) => /^No microphone.*Settings/.test(x.text || '')) && [...B.pcs.values()][0].way !== 'talk'); vb.stop(); await sail([A, B], 1); vb.start(); await sail([A, B], 3); ok('and on again', A.pcs.size === 1 && B.pcs.size === 1);
}

// ---- the islands
const L = islands(); ok('the islands to draw', L.length === 5 && L.every((o) => o.points.length === o.rings * (o.round + 1) * 3 && o.points.every(Number.isFinite)));
B.boat.reset({ x: L[0].x + 520, z: L[0].z, heading: 270, speed: 3 }); await sail([A, B], 90, () => B.said.some((e) => /Aground/.test(e.text || ''))); ok('and to run aground on', B.boat.aground && B.said.some((e) => /Aground/.test(e.text || '')), `${(-groundAt(B.boat.p[0], B.boat.p[2])).toFixed(1)} m of water`);

// ---- going
A.room.leave(); await sail([A, B], 2); ok('the host leaves, and the other is host', B.room.net.isHost && B.room.seen.length === 0 && !A.room.on && A.room.status() === null && !A.wx.bed && A.wx.gust === 0.35);
A.room.join(B.room.net.room, null); await sail([A, B], 5); ok('and may come back as a guest', A.room.net.guest && A.room.seen.length === 1); ok('leaving hung up, and voice is off until it is asked for', A.mic.shut && A.room.voice.state === 'off' && A.pcs.size === 0 && B.pcs.size === 0);

// ---- crew on one boat (src/sail/mates.js): to go aboard, the app starts again in her boat, as AppModel.swift does
{
  const far = (x, y) => Math.hypot(x.boat.p[0] - y.boat.p[0], x.boat.p[2] - y.boat.p[2]), go = A.room.aboard(B.room.net.id); ok('a boat in the room takes crew, and says what to start again in', go?.boat === B.boat.id && typeof go.word === 'string' && A.room.status().boats[0].takes, JSON.stringify(go));
  const code = B.room.net.room; A.room.leave(); await sail([A, B], 1); const C = new Headset(go.boat, 12, 900, 'Ann'); C.room.opts = JSON.parse(go.opts); C.room.join(code, null); C.room.mates.seek(go.word);
  await sail([C, B], 8, () => C.room.mates.ready && B.room.mates.list.length === 1); await sail([C, B], 1.5); const S = C.room.status(), T = B.room.status();
  ok('she starts again in her friend\'s boat and is aboard', C.room.mates.ready && S.crew.aboard && S.crew.skipper === 'Ben' && T.crew.list[0]?.name === 'Ann' && T.boats[0].text === 'aboard with you' && S.boats[0].text === 'your skipper', JSON.stringify([S.crew, T.crew, T.boats, S.boats]));
  await sail([C, B], 3); ok('and is where the boat is, which is drawn once', far(C, B) < 2 && C.room.seen.length === 0 && B.room.seen.length === 0, `${far(C, B).toFixed(2)} m`); ok('her instruments are her skipper\'s', Math.abs(C.boat.out.bsp - B.boat.out.bsp) < 0.5 && Math.abs(C.boat.out.heading - B.boat.out.heading) < 3);
  C.crew.reef(2); await sail([C, B], 1); ok('the crew reefs her', B.boat.c.reef === 2 && C.boat.c.reef === 2);
  C.crew.hand(); await sail([C, B], 1); C.boat.wheel = 0.5; await sail([C, B], 0.3); ok('and takes the wheel', B.boat.c.helm === 'hand' && B.room.mates.helm === C.room.net.id && Math.abs(B.boat.wheel - 0.5) < 0.05 && /Ann has the helm/.test(T.crew.helm + B.room.status().crew.helm), B.room.status().crew.helm);
  ok('voices come from the boat they are both on', C.room.whereIs(B.room.net.id) === C.boat.p && B.room.whereIs(C.room.net.id) === B.boat.p);
  B.room.mates.dismiss(C.room.net.id); await sail([C, B], 1); ok('put ashore, she is to start again in her own boat', !C.room.mates.aboard && /put you ashore/.test(C.room.status().crew.back?.why) && B.room.mates.list.length === 0);
  C.room.back = null; C.room.mates.seek(go.word); await sail([C, B], 4); ok('she may ask again', C.room.mates.ready); C.room.mates.leave(); await sail([C, B], 1); ok('and leave of her own accord', !C.room.mates.aboard && C.room.status().crew.back && B.room.mates.list.length === 0);
  C.room.back = null; C.room.mates.seek('nosuchword'); await sail([C, B], 13); ok('a skipper who is not there does not answer', !C.room.mates.asking && /did not answer/.test(C.room.status().crew.back?.why));
}
log(bad ? `${bad} FAILED` : 'All well.'); if (bad) globalThis.process?.exit(1);
