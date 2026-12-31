// Sailing together through a public NATS server (src/sail/nats.js), without a browser: node tests/backup.check.js [--server ws://localhost:4223]
// Sailors whose clocks disagree open and join rooms as the page would, through a NATS server kept in memory here, or with
// --server through a real one (nats-server with a websocket listener and no TLS). It runs in real time, about a minute,
// and needs Node 22 for its WebSocket and its crypto, so not tests/run.sh on a Mac without Node.
import { Net, cleanRoom, MOST, POSE } from '../src/sail/net.js';
import { keysFor, unframe, backupFor, backupRoom, BACKUP } from '../src/sail/nats.js';

const log = console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), te = new TextEncoder(), td = new TextDecoder();
const until = async (f, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await wait(25); } return false; };
const arg = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? or : process.argv[i + 1]; };
const server = arg('server', ''), URL_ = server || 'ws://nats.test:4223', DEAD = 'ws://relay.test';

// ---- a NATS server in memory: INFO, CONNECT, SUB (with a ">" at the end), PUB, PING. What it sends comes in two pieces, as a network might deliver it.
const clients = new Set();
function memory(url) {
  const ws = { readyState: 0, url, subs: [], onmessage: null, onclose: null }, give = (bytes) => setTimeout(() => ws.readyState === 1 && ws.onmessage?.({ data: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }), 2);
  if (!url.startsWith(URL_)) { setTimeout(() => { ws.readyState = 3; ws.onclose?.({ code: 1006 }); }, 30); return ws; }      // anything else (the relay) does not answer
  setTimeout(() => { if (ws.readyState) return; ws.readyState = 1; clients.add(ws); give(te.encode('INFO {"server_id":"memory","max_payload":1048576}\r\n')); }, 5);
  ws.send = (data) => {
    if (ws.readyState !== 1) return; const b = new Uint8Array(data), end = b.indexOf(13), line = td.decode(b.subarray(0, end));
    if (line.startsWith('PUB ')) {
      const [, subject, n] = line.split(' '), body = b.subarray(end + 2, end + 2 + +n);
      for (const c of clients) for (const [pat, sid] of c.subs) if (c !== ws && (pat === subject || (pat.endsWith('>') && subject.startsWith(pat.slice(0, -1))))) { const out = new Uint8Array([...te.encode(`MSG ${subject} ${sid} ${n}\r\n`), ...body, 13, 10]), cut = Math.floor(out.length / 2); c.give(out.subarray(0, cut)); c.give(out.subarray(cut)); }
      return;
    }
    for (const l of td.decode(b).split('\r\n')) { if (l.startsWith('SUB ')) ws.subs.push(l.split(' ').slice(1)); else if (l === 'PING') give(te.encode('PONG\r\n')); }
  };
  ws.give = give; ws.close = () => { if (ws.readyState === 3) return; ws.readyState = 3; clients.delete(ws); setTimeout(() => ws.onclose?.({ code: 1000 }), 1); };
  return ws;
}
const socket = server ? (url) => (url.startsWith(server) ? new WebSocket(url) : memory(url)) : memory;

/** Someone who is not in any room, listening to all of them and able to publish: what the server's other users could do. */
function stranger() {
  const ws = socket(URL_), heard = []; let buf = new Uint8Array(0); ws.binaryType = 'arraybuffer';
  ws.onmessage = (e) => { const more = new Uint8Array(e.data), all = new Uint8Array(buf.length + more.length); all.set(buf); all.set(more, buf.length); const { ops, rest } = unframe(all); buf = rest;
    for (const o of ops) { if (o.op === 'INFO') ws.send(te.encode('CONNECT {"verbose":false,"echo":false}\r\nSUB boats.> 9\r\n')); else if (o.op === 'PING') ws.send(te.encode('PONG\r\n')); else if (o.op === 'MSG') heard.push({ subject: o.args.split(' ')[0], data: o.data }); } };
  return { heard, publish: (subject, data) => ws.send(new Uint8Array([...te.encode(`PUB ${subject} ${data.length}\r\n`), ...data, 13, 10])), close: () => ws.close() };
}

const nets = new Set(), sailor = (wrong = 0) => { const n = new Net({ socket, clock: () => Date.now() + wrong }); n.heard = []; n.poses = 0; n.on.text = (id, m) => n.heard.push([id, m]); nets.add(n); return n; };
const pump = setInterval(() => { for (const n of nets) if (n.beat(0.02)) { const d = new DataView(new ArrayBuffer(8 + 4 * POSE)); d.setFloat64(0, n.now()); d.setFloat32(8 + 4 * 7, 1); n.pose(d.buffer); } }, 20);      // pings, and something every tenth of a second where the page would send a pose
const on = (...all) => until(() => all.every((n) => n.state === 'on'));
/** Her line is cut with nothing said, as when a computer is shut. */
const cut = (n) => { const line = n.ws; n.ws = null; nets.delete(n); line.readyState = 3; line.ws.onclose = null; line.ws.close(); };

// ---- codes, subjects and keys
const k1 = await keysFor('b-abcdefgh23456789'), k2 = await keysFor('b-abcdefgh23456789'), k3 = await keysFor('b-abcdefgh2345678a');
ok('a subject from the code, which is not in it', /^boats\.[0-9a-f]{32}$/.test(k1.subject) && k1.subject === k2.subject && k1.subject !== k3.subject && !k1.subject.includes('abcdefgh'));
ok('codes of both shapes', cleanRoom('B-ABCDefgh23456789') === 'b-abcdefgh23456789' && backupRoom('b-abcdefgh23456789') && !backupRoom('abcd2345') && cleanRoom('b-../x') === null && cleanRoom('c-abcdefgh') === null);
ok('the public server for a page', backupFor({}, '', false) === BACKUP && backupFor({}, '', true) === null && backupFor({}, 'ws://localhost:4223', true) === 'ws://localhost:4223' && backupFor({}, 'http://x', false) === BACKUP);
{ const m = te.encode('MSG boats.x 1 5\r\nhe\r\no\r\nPING\r\nMSG a 1 2\r\nab'), a = unframe(m.subarray(0, 20)), b = unframe(m);
  ok('what the server sends, however it is cut up', a.ops.length === 0 && a.rest.length === 20 && b.ops.length === 2 && td.decode(b.ops[0].data) === 'he\r\no' && b.ops[1].op === 'PING' && td.decode(b.rest) === 'MSG a 1 2\r\nab' && unframe(te.encode('MSG a 1 x\r\n')).bad); }

// ---- the relay does not answer whoever opens a room, so it goes to the public server
const spy = stranger(); await wait(300);
const A = sailor(-4200), B = sailor(73000), C = sailor(650);
A.join(DEAD, 'abcd2345', { backup: URL_, mine: true }); await on(A);
ok('a room opened when the relay is down is on the public server', A.state === 'on' && A.via === 'backup' && A.moved && /^b-[a-z2-9]{16}$/.test(A.room) && A.id === 1 && A.isHost, `${A.state} ${A.room}`);
const room = A.room; B.join(DEAD, room, { backup: URL_ }); await on(B); C.join(DEAD, room, { backup: URL_ }); await on(C); await until(() => [A, B, C].every((n) => n.peers.size === 2));
ok('three in it', [A, B, C].every((n) => n.state === 'on' && n.peers.size === 2) && B.id === 2 && C.id === 3, [A, B, C].map((n) => `${n.id}:${n.peers.size}`).join(' '));
ok('the first in is host', A.isHost && B.guest && C.guest && B.host === 1 && C.host === 1);
await wait(3500);
ok('one clock, the host\'s', [B, C].every((n) => Math.abs(n.now() - A.now()) < 40) && Math.abs(A.now() - (Date.now() - 4200)) < 5, [B, C].map((n) => (n.now() - A.now()).toFixed(1)).join(' ') + ' ms out');
A.say({ k: 'me', name: 'Ann Onymous', boat: 'mono26', mono: true, lwl: 7.5 }); A.say({ k: 'world', secret: 'Ann Onymous' }); A.tellOne(3, { k: 'rtc', only: 'C' });
await until(() => C.heard.length >= 2 && B.heard.length >= 1); await wait(200);
ok('said to all, and to one alone', B.peers.get(1).me?.name === 'Ann Onymous' && B.heard.length === 1 && B.heard[0][0] === 1 && B.heard[0][1].k === 'world' && C.heard.length === 2 && C.heard[1][1].only === 'C', `${B.heard.length} ${C.heard.length}`);
ok('poses pass, each from the boat that sent it', [A, B, C].every((n) => [...n.peers.values()].every((p) => p.poses.length > 8 && Math.abs(p.poses.at(-1).t - n.now()) < 400)));
ok('the way to a voice is a public STUN server only', JSON.stringify(await B.askTurn()) === '[{"urls":["stun:stun.cloudflare.com:3478"]}]');

// ---- what anyone else on the server sees, and can do
const { subject } = await keysFor(room), seen = spy.heard.filter((m) => m.subject === subject), flat = spy.heard.map((m) => m.subject + ' ' + td.decode(m.data)).join('\n');      // a real server may have other rooms on it
ok('a stranger sees only sealed messages on a subject that is not the code', seen.length > 20 && !flat.includes(room) && !flat.includes(room.slice(2)) && !flat.includes('Ann') && !flat.includes('world') && !flat.includes('here'), `${seen.length} messages`);
{ const before = B.heard.length, told = seen.filter((m) => m.data.length > 60 && m.data.length < 120); for (const m of seen.slice(0, 80)) spy.publish(subject, m.data); for (const m of told) spy.publish(subject, m.data);
  spy.publish(subject, te.encode('1 {"k":"world"}')); spy.publish(subject, crypto.getRandomValues(new Uint8Array(90)));
  const other = await keysFor('b-zzzzzzzzzzzzzzzz'), iv = new Uint8Array(12), forged = new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, other.key, new Uint8Array([1, 0, 0, 0, 9, 9, 1, 2, 3, 4, 5, 6, 7, 8, ...te.encode('{"k":"world"}')])))]); spy.publish(subject, forged);
  await wait(600); ok('what a stranger sends, or sends again, is thrown away', B.heard.length === before && [A, B, C].every((n) => n.state === 'on' && n.peers.size === 2), `${B.heard.length - before} got through`); }

// ---- a line that breaks and mends
{ let left = 0; A.on.left = (id) => { left = id; }; const t = Date.now(); B.ws.ws.close(); await wait(50); const broke = B.state; await on(B); await until(() => B.peers.size === 2); await wait(600); A.say({ k: 'world', again: 1 }); await until(() => B.heard.some((h) => h[1].again));
  ok('a broken line mends: she comes in again under the same number', broke === 'joining' && B.id === 2 && B.host === 1 && left === 2 && A.peers.size === 2 && C.peers.size === 2 && B.heard.some((h) => h[1].again) && A.peers.get(2).poses.at(-1).t > A.now() - 500, `${broke}, ${B.id}, ${Date.now() - t} ms`); A.on.left = () => {}; }

// ---- leaving, and going without a word
{ let left = 0; A.on.left = (id) => { left = id; }; const t = Date.now(); B.leave(); nets.delete(B); await until(() => left === 2, 3000);
  ok('one who leaves is gone at once', left === 2 && A.peers.size === 1 && C.peers.size === 1 && Date.now() - t < 1500, `${Date.now() - t} ms`); }
{ const was = C.now() - Date.now(), t = Date.now(); cut(A); await until(() => C.isHost, 12000); const took = Date.now() - t; await wait(1500);
  ok('the host goes without a word: the next is host, and the clock runs on', C.isHost && C.peers.size === 0 && took > 4000 && took < 10000 && Math.abs(C.now() - Date.now() - was) < 30, `${(took / 1000).toFixed(1)} s`); }
{ const D = sailor(-90000); D.join(DEAD, room, { backup: URL_ }); await on(D); await until(() => C.peers.size === 1); await wait(3500);
  ok('a late joiner takes a free number and the room\'s clock', D.id === 1 && D.guest && D.host === 3 && C.isHost && Math.abs(D.now() - C.now()) < 40, `${D.id} host ${D.host}, ${(D.now() - C.now()).toFixed(1)} ms`); C.leave(); D.leave(); nets.delete(C); nets.delete(D); }

// ---- two rooms, two who come at the same moment, and a full room
{ const E = sailor(100), F = sailor(-100), G = sailor(0), r = 'b-' + 'sametime'.repeat(2); E.join('', r, { backup: URL_ }); F.join('', r, { backup: URL_ }); G.join('', 'b-' + 'elsewher'.repeat(2), { backup: URL_ }); await on(E, F, G); await until(() => E.peers.size === 1 && F.peers.size === 1); await wait(2600);
  ok('two who open a room at once agree who is who', E.id !== F.id && E.id + F.id === 3 && E.host === F.host && E.peers.has(F.id) && F.peers.has(E.id) && E.isHost !== F.isHost, `${E.id} ${F.id}, host ${E.host} ${F.host}`);
  ok('another room hears none of it', G.id === 1 && G.peers.size === 0);
  const more = []; for (let i = 0; i < MOST - 2; i++) { const n = sailor(i * 1000); n.join('', r, { backup: URL_ }); more.push(n); await wait(i % 2 ? 150 : 0); }
  const all = [E, F, ...more]; await on(...all); await until(() => all.every((n) => n.peers.size === MOST - 1), 15000); await wait(2600);
  ok('ten come in a rush: each has a number of her own, and one host', new Set(all.map((n) => n.id)).size === MOST && all.every((n) => n.peers.size === MOST - 1 && n.host === all[0].host && n.id >= 1 && n.id <= MOST), all.map((n) => n.id).join(' '));
  const H = sailor(); H.join('', r, { backup: URL_ }); await until(() => H.state === 'full', 5000); ok('the eleventh finds the room full', H.state === 'full');
  for (const n of [...all, G, H]) { n.leave(); nets.delete(n); } }

// ---- a room stays on the server its code says
{ const J = sailor(), K = sailor(), L = sailor(); J.join(DEAD, 'abcd2345', { backup: URL_ }); K.join(DEAD, room, {}); await until(() => K.state === 'lost', 2000); await wait(5000);
  ok('someone invited to a room on the relay stays with the relay, though it is down', J.room === 'abcd2345' && J.via === 'main' && !J.moved && J.state === 'joining');
  ok('a room on the public server cannot be joined without it', K.state === 'lost');
  L.join(DEAD, room, { backup: 'ws://nowhere.test:1' }); await until(() => L.state === 'lost', 40000); ok('the public server does not answer: the line is lost, as with the relay', L.state === 'lost'); J.leave(); }

clearInterval(pump); spy.close();
log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
