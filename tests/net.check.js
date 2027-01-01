// Sailing together without a browser: tests/run.sh net.check.js
// Three sailors whose clocks disagree, joined through a relay kept in memory (it speaks as serve.py and relay/worker.js do),
// or through relay/worker.js itself with stand-ins for what Cloudflare gives it.
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Net, packPose, readPose, wearPose, blendPose, relayFor, RELAY, roomCode, cleanRoom, POSE, MOST } from '../src/sail/net.js';
import { worldKey, worldTag, packWorld, cleanWorld, followWorld, signature } from '../src/sail/world.js';
import relay, { Room, iceServers } from '../relay/worker.js';
import { Voice, loudness, REACH } from '../src/sail/voice.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };

// ---- a relay in memory. The server's clock is `time`; each message takes `delay` ms of it to arrive.
let time = 1e12; const queue = [], rooms = new Map();
const post = (at, f) => { queue.push({ at, f }); queue.sort((a, b) => a.at - b.at); };
const run = (ms) => { const end = time + ms; while (queue.length && queue[0].at <= end) { const e = queue.shift(); time = e.at; e.f(); } time = end; };
function socket(delay) {
  return (url) => {
    const name = url.split('/').pop(), room = rooms.get(name) || rooms.set(name, []).get(name), ws = { readyState: 0, url };
    const hear = (data) => post(time + delay, () => ws.readyState === 1 && ws.onmessage?.({ data })), host = () => room.reduce((a, s) => (!a || s.since < a.since ? s : a), null)?.id || 0;
    const me = { ws, hear, id: 0, since: 0 };
    ws.send = (data) => post(time + delay, () => {
      if (!room.includes(me)) return;
      if (typeof data === 'string' && data.startsWith('ping ')) return hear(`pong ${data.slice(5)} ${time}`);
      const one = typeof data === 'string' && /^to (\d+) /.exec(data); if (one) return room.find((s) => s.id === +one[1])?.hear(`${me.id} ${data.slice(one[0].length)}`);
      for (const s of room) if (s !== me) { if (typeof data === 'string') s.hear(`${me.id} ${data}`); else { const out = new Uint8Array(data.byteLength + 1); out[0] = me.id; out.set(new Uint8Array(data), 1); s.hear(out.buffer); } }
    });
    ws.close = () => { if (ws.readyState > 1) return; ws.readyState = 3; const i = room.indexOf(me); if (i >= 0) { room.splice(i, 1); for (const s of room) s.hear(`out ${me.id} ${host()}`); } };
    post(time + delay, () => {
      if (room.length >= MOST) { ws.readyState = 3; return ws.onclose?.({ code: 4001 }); }
      const taken = new Set(room.map((s) => s.id)); me.id = 1; while (taken.has(me.id)) me.id++; me.since = time; const others = room.map((s) => s.id); room.push(me); ws.readyState = 1;
      hear(`hi ${me.id} ${time} ${host()} ${others.join(',')}`); for (const s of room) if (s !== me) s.hear(`in ${me.id}`);
    });
    return ws;
  };
}
const sailor = (wrong, delay) => new Net({ socket: socket(delay), clock: () => time + wrong, later: (f, ms) => post(time + ms, f) });
const beat = (nets, secs, each) => { for (let t = 0; t < secs; t += 0.02) { run(20); nets.forEach((n, i) => { if (n.beat(0.02)) each?.(n, i); }); } };

// ---- rooms, hosts and the shared clock
ok('a room code', /^[a-z2-9]{8}$/.test(roomCode((a) => a.map((_, i) => i * 37))) && cleanRoom('AbCd2345') === 'abcd2345' && cleanRoom('../x') === null);
ok('the relay for a page', relayFor({ hostname: 'localhost', host: 'localhost:8790', protocol: 'http:' }) === 'ws://localhost:8790' && relayFor({ hostname: '192.168.1.20', host: '192.168.1.20:8443', protocol: 'https:' }) === 'wss://192.168.1.20:8443' && relayFor({ hostname: 'ericvh.github.io', host: 'ericvh.github.io', protocol: 'https:' }) === RELAY && /^wss:\/\//.test(RELAY) && relayFor({ hostname: 'x.org', host: 'x.org', protocol: 'https:' }, 'wss://r.example.dev') === 'wss://r.example.dev');
const A = sailor(-4200, 20), B = sailor(73000, 45), C = sailor(650, 5), heard = [];
A.join('ws://r', 'abcd2345'); beat([A], 1); B.join('ws://r', 'abcd2345'); beat([A, B], 0.5); C.join('ws://r', 'abcd2345'); B.on.text = (id, m) => heard.push([id, m]);
beat([A, B, C], 6);
ok('three in a room', [A, B, C].every((n) => n.state === 'on' && n.peers.size === 2) && A.id === 1 && B.id === 2 && C.id === 3);
ok('the first in is host', A.isHost && B.guest && C.guest && B.host === 1);
ok('one clock', [A, B, C].every((n) => Math.abs(n.now() - time) < 3), [A, B, C].map((n) => (n.now() - time).toFixed(1)).join(' ') + ' ms out');
A.say({ k: 'me', name: 'Ann\u0007 with a very long name indeed', boat: 'mono26', mono: true, lwl: 7.5, opts: { keel: 'fin', sprayhood: true, mast: 7, 'no good': 'x', hood: 'a b', deep: { a: 1 } }, look: { hull: '#112233' } }); A.say({ k: 'world', x: 1 }); beat([A, B, C], 0.3);
ok('who she is, cleaned', B.peers.get(1).me?.name === 'Ann with a very long' && B.peers.get(1).me.boat === 'mono26' && JSON.stringify(B.peers.get(1).me.opts) === '{"keel":"fin","sprayhood":true}' && heard.length === 1 && heard[0][0] === 1 && heard[0][1].k === 'world');

// ---- poses: a boat sailed in one browser, drawn in another
const id = 'mono26', a = new Boat(id, SAILING[id]), wx = new Weather({ tws: 12 * KN, from: 20, gust: 0.4, sea: 'bay' }), ghost = new Boat(id, SAILING[id]), tag = worldTag(worldKey(null)); wx.bed = () => -40;
a.reset({ heading: 80, speed: 3 }); ghost.reset({}); a._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0);
const one = readPose(packPose(a, 5, { world: tag, eta: 0.25, lights: 'deck' })), two = wearPose(ghost, one.f);
ok('a pose there and back', one.t === 5 && one.f.length === POSE && Math.abs(two.p[0] - a.p[0]) < 1e-3 && Math.abs(two.heading - a.heading) < 0.01 && two.c.headsail === a.c.headsail && Math.abs(two.boom - a.boom) < 1e-4 && one.f[0] === tag && Math.abs(one.f[11] - 0.25) < 1e-6);
{ const run = new Boat('mono48', SAILING.mono48), seen = new Boat('mono48', SAILING.mono48), air = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true }); run.reset({ heading: 188, speed: 3 }); seen.reset({}); Object.assign(run.c, { helm: 'wind', target: 172, whisker: true }); for (let i = 0; i < 60 * 40; i++) { air.step(1 / 60); run.step(1 / 60, air); }
  const f = readPose(packPose(run, 5, { state: 512 })).f, out = wearPose(seen, f), side = out.wing, flags = f[52]; run.wing = 0; const down = wearPose(seen, readPose(packPose(run, 6)).f);
  ok('a headsail poled out is seen poled out, on her side, and stowed when it is', side !== 0 && side === -Math.sign(run.boom) && Math.sign(run.jib) === side && (flags & 0x3f0) === 512 && down.wing === 0 && down.whisker.out === 0, `side ${side}`);
  const cat = new Boat('cruisingcat48', SAILING.cruisingcat48); cat.reset({}); wearPose(cat, f); ok('a catamaran is never seen with a whisker pole, whatever the pose says', (f[52] & 3072) !== 0 && cat.wing === 0 && cat.whisker.out === 0); }
ok('nonsense is not a pose', readPose(new ArrayBuffer(12)) === null && readPose(new ArrayBuffer(8 + 4 * POSE)) === null);
let worst = 0, n = 0; const f = new Float32Array(POSE), was = [];
beat([A, B, C], 30, (net, i) => {
  if (i) return; net.pose(packPose(a, net.now(), { world: tag }));
});
for (let t = 0; t < 30; t += 1 / 60) {      // A sails; B draws her every frame, a little late, and should never be far from where she was then
  wx.step(1 / 60); a.step(1 / 60, wx); was.push([time, a.p[0], a.p[2], a.heading]); run(1000 / 60);
  if (A.beat(1 / 60)) A.pose(packPose(a, A.now(), { world: tag })); B.beat(1 / 60);
  const s = B.sample(B.peers.get(1), f); if (!s || t < 2) continue;
  const then = time - 150, k = was.findIndex((w) => w[0] >= then), w = was[Math.max(0, k)]; worst = Math.max(worst, Math.hypot(s[1] - w[1], s[3] - w[2])); n++;
}
ok('drawn where she was', n > 1000 && worst < 0.25, `${worst.toFixed(3)} m at worst over ${n} frames, at ${Math.abs(a.out.bsp).toFixed(1)} kn`);
const g = blendPose(one.f, one.f, 0.5, new Float32Array(POSE)); ok('half way between a pose and itself', g.every((v, i) => Object.is(v, one.f[i]) || Math.abs(v - one.f[i]) < 1e-6));
run(2000); B.sample(B.peers.get(1), f); ok('away, when nothing comes', B.peers.get(1).age > 1.9);

// ---- voice: who calls whom, and what is thrown out, with stand-ins for the browser's part
{
  const made = [], pc = () => { const p = { connectionState: 'new', addTransceiver() {}, addTrack: () => ({}), createOffer: async () => ({ sdp: 'offer' }), createAnswer: async () => ({ sdp: 'answer' }), setLocalDescription: async (d) => { p.localDescription = d; }, setRemoteDescription: async (d) => { p.far = d.sdp; }, addIceCandidate: async () => {}, close() { p.shut = true; } }; made.push(p); return p; };
  const hushed = [], voices = [B, C].map((n) => new Voice(n, { start() {}, ctx: null, hush(x) { hushed.push(x); } }, { peer: pc, mic: async () => { throw new Error('none'); }, later: (f, ms) => post(time + ms, f) })), [vb, vc] = voices;
  [B, C].forEach((n, i) => { n.askTurn = async () => []; n.on.text = (id, m) => voices[i].hear(id, m); }); const settle = async () => { for (let i = 0; i < 8; i++) { run(200); await new Promise((r) => (globalThis.setTimeout ? setTimeout(r, 0) : r())); } };
  await vb.start(); await settle(); ok('voice: alone, nobody is called', vb.state === 'on' && made.length === 0 && vc.them.get(2)?.s === vb.s);
  await vc.start(); await settle(); ok('voice: the lower number calls, once', made.length === 2 && made[0].far === 'answer' && made[1].far === 'offer' && vb.calls.size === 1 && vc.calls.size === 1);
  vc.hear(2, { k: 'rtc', s: 'stale', to: vc.s, n: 9, offer: 'x' }); vc.hear(1, { k: 'rtc', s: vb.s, to: vc.s, n: 9, offer: 'x' }); vc.hear(2, { k: 'voice', s: '<b>', radio: true }); ok('voice: nonsense is not a call', made.length === 2 && vc.calls.size === 0 && !vc.them.has(2));
  vb.stop(); await settle(); ok('voice: off, and all is hung up', made.every((p) => p.shut) && vb.calls.size === 0 && vb.state === 'off');
  ok('voice: fainter with distance', loudness(5) === 1 && loudness(100) < 0.3 && loudness(100) > 0.2 && loudness(300) < loudness(100) && loudness(REACH) === 0 && loudness(5000) === 0);
}

// ---- the host goes: the next longest there takes over
let gone = null; C.on.left = (i, p) => { gone = [i, p?.me?.name]; }; A.leave(); beat([B, C], 0.5);
ok('the host leaves', B.isHost && C.guest && C.host === 2 && B.peers.size === 1 && gone?.[0] === 1 && gone[1] === 'Ann with a very long');

// ---- a full room
const crowd = Array.from({ length: 9 }, () => sailor(0, 10)); for (const s of crowd) s.join('ws://r', 'abcd2345'); beat(crowd, 1);
ok('ten is the most', crowd.filter((s) => s.state === 'on').length === 8 && crowd.filter((s) => s.state === 'full').length === 1);

// ---- the world: the host's wind, sky and clock, followed
const fake = (tws, from) => { const w = new Weather({ tws: tws * KN, from, gust: 0.5, sea: 'bay' }); const app = { wx: w, sky: { want: { cover: 0.4, high: 0.25, dark: 0.1, rain: 0, snow: 0, vis: 40000, storm: false }, moonIs: null, set(x) { Object.assign(this.want, x); } }, tide: { time: 1.7e9, rate: 1, range: 0, curve: null }, current: { kn: 0, to: 90, tidal: false }, place: null, live: null,
  setMoon(m) { app.sky.moonIs = m; }, setClock(t) { app.tide.time = t; }, setTide(r) { app.tide.range = r; app.current.tidal = !!r; }, setCurrent(kn, to) { app.current = kn == null ? { kn: 1, to: 60, tidal: true } : { kn, to, tidal: false }; } }; return app; };
const H = fake(18, 250), G = fake(9, 10); for (let i = 0; i < 600; i++) H.wx.step(0.1); H.sky.set({ cover: 1, rain: 4 }); H.tide.time += 5000; H.tide.range = 3; H.current = { kn: 1, to: 60, tidal: true };
const sent = JSON.parse(JSON.stringify(packWorld(H, 1000))), W = cleanWorld(sent); followWorld(G, W, 1500);
ok('the guest takes the host\'s weather', G.wx.tws === H.wx.tws && G.wx.from === 250 && Math.abs(G.wx.t - (H.wx.t + 0.5)) < 1e-6 && G.sky.want.rain === 4 && G.tide.range === 3 && G.current.tidal && Math.abs(G.tide.time - (H.tide.time + 0.5)) < 1e-6 && signature(G) === signature(H));
G.wx.t += 0.2; followWorld(G, W, 1500); ok('a small error is taken up slowly', Math.abs(G.wx.t - (H.wx.t + 0.5) - 0.14) < 1e-6);
const gust = (w) => w.gustAt(300, -200); H.wx.step(0); G.wx.step(0); ok('the same gusts', Math.abs(gust(G.wx) - new Weather({}).gustAt.call({ ...H.wx, t: G.wx.t, shift: G.wx.shift, _near: null, drift: [H.wx.drift[0] + Math.sin(70 * Math.PI / 180) * H.wx.tws * 0.45, H.wx.drift[1] - Math.cos(70 * Math.PI / 180) * H.wx.tws * 0.45] }, 300, -200)) < 1e-9);
ok('a world that is not one', cleanWorld({ k: 'world' }) === null && cleanWorld(null) === null && cleanWorld({ ...sent, wx: { ...sent.wx, tws: 1e9, sea: 'lava' } }).wx.tws === 40 && cleanWorld({ ...sent, wx: { ...sent.wx, sea: 'lava' } }).wx.sea === 'bay');
ok('charts by name', worldKey(null) === 'isles' && worldKey({ lat: 50.1234, lon: -5.5 }) === '50.1234,-5.5000' && worldTag('isles') !== worldTag('50.1234,-5.5000') && worldTag('isles') < 2 ** 24);

// ---- relay/worker.js, with stand-ins for a WebSocket pair and the room's memory
{
  const all = []; let made = null;
  class Sock { constructor() { this.got = []; this.tag = null; this.open = true; } send(x) { if (!this.open) throw new Error('closed'); this.got.push(x); } close(code) { this.open = false; this.code = code; } accept() {} serializeAttachment(x) { this.tag = x; } deserializeAttachment() { return this.tag; } }
  globalThis.WebSocketPair = class { constructor() { this[0] = { theirs: true }; this[1] = made = new Sock(); } };
  globalThis.URL ||= class { constructor(u) { this.pathname = u.replace(/^https?:\/\/[^/]+/, '').split('?')[0]; } };
  globalThis.Response = class { constructor(body, init) { this.body = body; Object.assign(this, init); } };
  const room = new Room({ getWebSockets: () => all.filter((s) => s.open), acceptWebSocket: (s) => all.push(s) }), come = async () => { await room.fetch(); return made; };
  const env = { ROOMS: { idFromName: (x) => x, get: () => ({ fetch: () => 'in' }) } }, ask = (path, origin, up = 'websocket') => relay.fetch({ url: `https://r.example${path}`, headers: { get: (h) => ({ Upgrade: up, Origin: origin })[h] } }, env);
  ok('worker: who may come', (await ask('/relay/abcd2345', 'https://ericvh.github.io')) === 'in' && (await ask('/relay/abcd2345', 'http://localhost:8790')) === 'in' && (await ask('/relay/abcd2345', 'boatwalk://app')) === 'in' && (await ask('/relay/abcd2345', 'https://evil.example')).status === 403 && (await ask('/relay/a/b', 'https://ericvh.github.io')).status === 404 && (await ask('/relay/abcd2345', 'https://ericvh.github.io', null)).status === 426);
  const home = await ask('/', '', null), page = await ask('/index.html', '', null);
  ok('worker: its front page sends a browser to the boats', home.status === 302 && home.headers.Location === 'https://ericvh.github.io/boats/' && page.status === 302 && (await ask('/else', '', null)).status === 404);
  const a1 = await come(), a2 = await come(), a3 = await come();
  ok('worker: hello', /^hi 1 \d+ 1 $/.test(a1.got[0]) && /^hi 3 \d+ 1 1,2$/.test(a3.got[0]) && a1.got.slice(1).join() === 'in 2,in 3');
  room.webSocketMessage(a2, 'ping 42'); room.webSocketMessage(a2, '{"k":"me"}'); room.webSocketMessage(a3, new Uint8Array([9, 8]).buffer);
  ok('worker: passing on', /^pong 42 \d+$/.test(a2.got.at(-2)) && a1.got.at(-2) === '2 {"k":"me"}' && [...a1.got.at(-1)].join() === '3,9,8' && [...a2.got.at(-1)].join() === '3,9,8' && a3.got.at(-1) === '2 {"k":"me"}');
  room.webSocketMessage(a1, 'to 3 {"k":"rtc"}'); ok('worker: a word to one', a3.got.at(-1) === '1 {"k":"rtc"}' && a2.got.at(-1) !== '1 {"k":"rtc"}');
  if (globalThis.crypto?.subtle) {      // not in macOS's jsc
    const none = await iceServers({ TURN_HOST: 't.example' }), some = await iceServers({ TURN_HOST: 't.example', TURN_SECRET: 'north' }, 1e12), T = some[1], { createHmac } = await import('node:crypto');
    ok('worker: the way to the TURN server', none.length === 1 && T.urls.join() === 'turn:t.example:3478?transport=udp,turns:t.example:443?transport=tcp' && /^1000043200:[0-9a-f]{8}$/.test(T.username) && T.credential === createHmac('sha1', 'north').update(T.username).digest('base64'));
  }
  room.webSocketClose(a1, 1001); ok('worker: the host leaves', a2.got.at(-1) === 'out 1 2' && a3.got.at(-1) === 'out 1 2' && !a1.open);
  const a4 = await come(); ok('worker: a number is used again', /^hi 1 \d+ 2 2,3$/.test(a4.got[0]));
  for (let i = 0; i < 200; i++) room.webSocketMessage(a4, 'x'); ok('worker: too much', a4.code === 4002 && a2.got.at(-1) === 'out 1 2');
  for (let i = 0; i < 12; i++) await come(); ok('worker: ten is the most', all.filter((s) => s.open).length === 10 && made.code === 4001);
}

log(bad ? `${bad} FAILED` : 'all ok');
