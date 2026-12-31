// Sailing together when our own relay (relay/worker.js) does not answer: a room on a public NATS server instead.
// NATS only passes on what is published on a subject to whoever has subscribed to it. It keeps no room, so the browsers
// in one keep it between themselves, and Line (below) makes of that what net.js expects of the relay: the same words,
// through something that looks like a WebSocket. Nothing else in the page knows which of the two it is talking through.
//
// The server is not ours and anyone may listen to it, so:
//  - A room here has a code of its own shape ("b-" and sixteen letters, backupCode), which the relay would never take.
//    So a room is on one server or the other and its invitation says which: nobody can sit in half of it.
//  - The code is in nothing that is sent. The subject and the key both come from it (keysFor), neither leads back to it,
//    and everything published is sealed with the key (AES-GCM). Someone without the invitation sees how much is said and
//    when, and nothing more, and what they send is thrown away.
//  - It is used lightly: what the relay would have carried, and a line every two seconds from each boat to say she is there.
//
// What the relay did, and who does it here:
//  - numbers: a boat listens for a moment, then takes the lowest number nobody has. Two who take the same at once: the
//    one who came first keeps it and the other takes another.
//  - host: whoever has been there longest, as on the relay.
//  - the clock: the host's. The others ask the host the time, where they asked the relay.
//  - who has gone: a boat says so as she leaves; one that says nothing for GONE seconds is taken to have gone.
//  - "to <id>": sent to all, sealed, and dropped by those it is not for.
//  - "turn" (voice.js): there is nobody to hand out a way through our TURN server, so only a public STUN server is given.
//    Voices then go straight from browser to browser or not at all.

/** The public server: NATS's own demonstration server, which takes browsers at this address. No promise comes with it. */
export const BACKUP = 'wss://demo.nats.io:8443';
const MARK = 'b-', STUN = 'stun:stun.cloudflare.com:3478';
const GATHER = 1200, BEAT = 2, GONE = 7000, FRESH = 30000;      // ms listening before taking a number; seconds between "here"; ms of silence before a boat has gone; ms a "here" from a stranger may be out by
const CONTROL = 0, TEXT = 1, POSE = 2, HEAD = 14, LAST = 0xffffffff;      // what a sealed message is; bytes before what it carries: kind, to, count (4), sender (8)
const te = { encode: (s) => new TextEncoder().encode(s) }, td = { decode: (b) => new TextDecoder().decode(b) };      // made when wanted: the Vision Pro app loads this file too (native/visionos/sim), where there are none, and never opens a room here
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Is this room one on the public server? */
export const backupRoom = (room) => typeof room === 'string' && room.startsWith(MARK);
/** A room's code from sixteen letters nobody could guess (two of net.js's roomCode). */
export const backupCode = (letters) => MARK + letters;
/** Whether this browser can seal what it sends: only a page served securely can. */
export const canSeal = () => !!globalThis.crypto?.subtle;
/** Where the public server is for a page: none for a working copy, which has serve.py. `asked` is the page's ?backup=, a developer's aid. */
export function backupFor(loc, asked, local) {
  if (asked && /^wss?:\/\/[\w.:-]+$/.test(asked)) return canSeal() ? asked : null;
  return local || !canSeal() ? null : BACKUP;
}

/** The subject a room is published on, and the key that seals it. Slow on purpose, so that a subject seen on the server cannot be tried against every code. */
export function keysFor(room) { return derive(room); }
async function derive(room) {
  const S = crypto.subtle, base = await S.importKey('raw', te.encode(room), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('boats: sailing together, 1'), iterations: 100000 }, base, 384));
  return { subject: `boats.${hex(bits.subarray(0, 16))}`, key: await S.importKey('raw', bits.subarray(16, 48), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}

/** Take the whole lines off the front of what a NATS server has sent: { ops: [{ op, args, data }], rest }. A message's bytes come with its line. */
export function unframe(buf) {
  const ops = []; let at = 0;
  for (;;) {
    let end = -1; for (let i = at; i + 1 < buf.length; i++) if (buf[i] === 13 && buf[i + 1] === 10) { end = i; break; }
    if (end < 0) break;
    const line = td.decode(buf.subarray(at, end)), gap = line.indexOf(' '), op = (gap < 0 ? line : line.slice(0, gap)).toUpperCase(), args = gap < 0 ? '' : line.slice(gap + 1).trim();
    if (op !== 'MSG') { ops.push({ op, args }); at = end + 2; continue; }
    const n = +args.split(' ').pop(); if (!Number.isInteger(n) || n < 0) return { ops, rest: new Uint8Array(0), bad: true };
    if (buf.length < end + 2 + n + 2) break;
    ops.push({ op, args, data: buf.slice(end + 2, end + 2 + n) }); at = end + 2 + n + 2;
  }
  return { ops, rest: buf.subarray(at) };
}

/** A room on a NATS server, as a WebSocket to the relay would be: send(), close(), onmessage, onclose, readyState. */
export class Line {
  /** socket, clock, later: as Net has them. skew(): how far the room's clock is from this computer's, as Net has it once this has said "hi". most: boats in a room.
   *  who: kept by Net for as long as she is in the room, so that a line that breaks and mends is the same boat with the same number. */
  constructor(url, room, { socket, clock, later, skew, most = 10, who = {}, random = (a) => crypto.getRandomValues(a) }) {
    Object.assign(this, { clock, later, skew, most, random, readyState: 0, binaryType: 'arraybuffer', onmessage: null, onclose: null, ws: null, k: null, big: 1 << 20,
      who, id: 0, since: 0, leads: 0, uid: (who.uid ||= hex(random(new Uint8Array(8)))), bye: null, roster: new Map(), seen: new Map(), guess: null, listening: false, ticks: 0, ticked: 0, buf: new Uint8Array(0) });
    this.work = Promise.resolve(); this.sent = Promise.resolve();      // what has arrived is opened, and what is to go is sealed, one at a time, to keep their order
    const keys = keysFor(room).catch(() => null);
    let ws; try { ws = this.ws = socket(url); } catch { later(() => this._end(1006), 0); return; }
    ws.binaryType = 'arraybuffer'; ws.onerror = () => {}; ws.onclose = () => this._end(1006);
    ws.onmessage = (e) => {
      const more = typeof e.data === 'string' ? te.encode(e.data) : new Uint8Array(e.data), all = new Uint8Array(this.buf.length + more.length); all.set(this.buf); all.set(more, this.buf.length);
      const { ops, rest, bad } = unframe(all); this.buf = rest; if (bad || rest.length > this.big + 4096) return this._end(1006);
      for (const o of ops) this._wire(o, keys);
    };
  }

  /** The room's clock. */
  now() { return this.clock() + this.skew(); }

  // ---- the server's side of it
  _raw(what) { try { if (this.ws?.readyState === 1) this.ws.send(typeof what === 'string' ? te.encode(what) : what); } catch { /* closing */ } }
  _wire({ op, args, data }, keys) {
    if (op === 'INFO' && !this.k) {
      let info = null; try { info = JSON.parse(args); } catch { /* not a NATS server */ }
      keys.then((k) => {
        if (!k || !info || this.readyState > 1) return this._end(1006);      // a server that wants a name and password says so with -ERR (the public one says auth_required and lets anyone in)
        this.k = k; if (info.max_payload > 0) this.big = info.max_payload;
        this._raw(`CONNECT ${JSON.stringify({ verbose: false, pedantic: false, echo: false, lang: 'js', version: '1', protocol: 1, name: 'boats' })}\r\nSUB ${k.subject} 1\r\nPING\r\n`);
      });
    } else if (op === 'PING') this._raw('PONG\r\n');
    else if (op === 'PONG') { if (this.k && !this.listening && !this.id) { this.listening = true; this._tell({ c: 'hello' }); this.later(() => this._join(), GATHER + (this.random(new Uint8Array(1))[0] & 255)); } }      // the server has heard everything up to the PING, so we are subscribed
    else if (op === 'MSG') this.work = this.work.then(() => this._opened(data)).catch(() => {});
    else if (op === '-ERR') this._end(1006);
  }
  _publish(frame) { const head = te.encode(`PUB ${this.k.subject} ${frame.length}\r\n`), out = new Uint8Array(head.length + frame.length + 2); out.set(head); out.set(frame, head.length); out.set([13, 10], head.length + frame.length); this._raw(out); }
  async _seal(kind, to, seq, what) {
    const plain = new Uint8Array(HEAD + what.length), d = new DataView(plain.buffer); plain[0] = kind; plain[1] = to; d.setUint32(2, seq); for (let i = 0; i < 8; i++) plain[6 + i] = parseInt(this.uid.substr(i * 2, 2), 16); plain.set(what, HEAD);
    const iv = this.random(new Uint8Array(12)), cut = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.k.key, plain)), out = new Uint8Array(12 + cut.length); out.set(iv); out.set(cut, 12);
    return out;
  }
  /** Seal something and publish it. Too big for the server: it is not sent. */
  _pub(kind, to, what) { if (!this.k || this.readyState > 1) return; const seq = (this.who.seq = (this.who.seq || 0) + 1); this.sent = this.sent.then(() => this._seal(kind, to, seq, what)).then((f) => { if (f.length <= this.big) this._publish(f); }).catch(() => {}); }
  _tell(what, to = 0) { this._pub(CONTROL, to, te.encode(JSON.stringify(what))); }
  _say(data) { if (this.readyState === 1) this.onmessage?.({ data }); }

  // ---- the room, kept between the boats in it
  async _opened(data) {
    if (data.length < 12 + HEAD + 16 || this.readyState > 1) return;
    let plain; try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, this.k.key, data.subarray(12))); } catch { return; }      // not sealed with this room's key
    const kind = plain[0], to = plain[1], seq = new DataView(plain.buffer).getUint32(2), uid = hex(plain.subarray(6, HEAD)), what = plain.subarray(HEAD);
    if (uid === this.uid || this.readyState > 1 || seq <= (this.seen.get(uid) ?? 0)) return;      // the last: something said before, sent again by someone else
    this.seen.delete(uid); this.seen.set(uid, seq); if (this.seen.size > 256) this.seen.delete(this.seen.keys().next().value);
    if (to && to !== this.id) return;
    const m = this.roster.get(uid); if (m) m.heard = this.clock();
    if (kind === TEXT) { if (m && this.id) this._say(`${m.id} ${td.decode(what)}`); }
    else if (kind === POSE) { if (m && this.id) { const out = new Uint8Array(what.length + 1); out[0] = m.id; out.set(what, 1); this._say(out.buffer); } }
    else if (kind === CONTROL) { let c = null; try { c = JSON.parse(td.decode(what)); } catch { return; } if (c && typeof c === 'object') this._control(uid, m, c); }
  }
  _control(uid, m, c) {
    if (c.c === 'hello') { if (m) this._drop(uid); if (this.id) this._here(); }      // someone here already: her line broke and she is coming in again, knowing nothing of the room, so she is told it all as a newcomer is
    else if (c.c === 'here') { if (Number.isInteger(c.id) && c.id > 0 && c.id <= this.most && Number.isFinite(c.since) && Number.isFinite(c.now)) this._claim(uid, c.id, c.since, c.now); }
    else if (c.c === 'bye') this._drop(uid);
    else if (c.c === 'ping') { if (m && this.id && typeof c.x === 'string' && c.x.length < 32) this._tell({ c: 'pong', x: c.x, now: this.now() }, m.id); }
    else if (c.c === 'pong') { if (m && m.id === this.leads && typeof c.x === 'string' && Number.isFinite(c.now)) this._say(`pong ${c.x} ${c.now}`); }
  }
  _first(a, b) { return a.since < b.since || (a.since === b.since && a.uid < b.uid); }
  _host() { let h = this; for (const m of this.roster.values()) if (this._first(m, h)) h = m; return h.id; }
  _free(but = 0) { const taken = new Set([...this.roster.values()].map((m) => m.id)); let id = 1; while (taken.has(id) || id === but) id++; return id <= this.most ? id : 0; }
  _here() { this._tell({ c: 'here', id: this.id, since: this.since, now: Math.round(this.now()) }); }
  _hi(now) { this.leads = this._host(); this._say(`hi ${this.id} ${Math.round(now)} ${this.leads} ${[...this.roster.values()].map((m) => m.id).join(',')}`); this._here(); }

  /** Having listened: take a number and come in. */
  _join() {
    if (this.readyState !== 0 || this.id) return;
    const all = [...this.roster.values()], had = this.who.id, id = all.length >= this.most ? 0 : had && !all.some((m) => m.id === had) ? had : this._free(); if (!id) return this._end(4001);      // the number she had, if her line broke and nobody has taken it
    const now = this.clock() + (this.guess ?? 0); this.id = this.who.id = id; this.since = Math.max(Math.round(now), ...all.map((m) => m.since + 1)); this.readyState = 1; this.ticked = this.clock();      // later than everyone here, as on the relay
    this._seal(CONTROL, 0, LAST, te.encode('{"c":"bye"}')).then((f) => { this.bye = f; }).catch(() => {});      // sealed now, to be said at once on leaving
    this._hi(now); this.later(() => this._tick(), 1000);
  }
  /** A boat says which number she has. */
  _claim(uid, id, since, now) {
    const t = this.clock(), was = this.roster.get(uid), she = { uid, id, since, heard: t };
    if (!this.id) { this.roster.set(uid, she); if (this.guess == null || [...this.roster.values()].every((m) => !this._first(m, she))) this.guess = now - t; return; }      // still listening: the time is whoever has been there longest's
    if (was?.id === id) { was.since = since; return this._leader(); }      // since: later, if her line broke and has mended
    if (!was && Math.abs(now - this.now()) > FRESH) return;      // an old "here", sent again by someone else
    if (was) { this.roster.delete(uid); this._say(`out ${was.id} ${(this.leads = this._host())}`); }      // she has had to take another number
    if (id === this.id) {
      if (this._first(this, she)) return this._here();      // mine first: she will take another
      const mine = this._free(id); this.roster.set(uid, she); if (!mine) return this._end(4001); this.id = this.who.id = mine; return this._hi(this.now());      // hers first: come in again under another
    }
    const holder = [...this.roster.values()].find((m) => m.id === id);
    if (holder) { if (this._first(holder, she)) return; this.roster.delete(holder.uid); this._say(`out ${holder.id} ${(this.leads = this._host())}`); }
    if (this.roster.size + 1 >= this.most) return;
    this.roster.set(uid, she); this._say(`in ${id}`); this._leader();
  }
  _leader() { const h = this._host(); if (h !== this.leads) { this.leads = h; this._say(`host ${h}`); } }
  _drop(uid) { const m = this.roster.get(uid); if (!m || !this.roster.delete(uid) || !this.id) return; this._say(`out ${m.id} ${(this.leads = this._host())}`); }
  _tick() {
    if (this.readyState !== 1) return; const t = this.clock(), slept = t - this.ticked > 5000; this.ticked = t;      // slept: this page was put aside (a hidden tab), so it has not been listening either
    for (const m of [...this.roster.values()]) { if (slept) m.heard = t; else if (t - m.heard > GONE) this._drop(m.uid); }
    if (++this.ticks % BEAT === 0) this._here();
    this.later(() => this._tick(), 1000);
  }

  // ---- as a WebSocket to the relay
  send(data) {
    if (this.readyState !== 1) return;
    if (typeof data !== 'string') return this._pub(POSE, 0, new Uint8Array(data));
    if (data.startsWith('ping ')) { const x = data.slice(5); return this.leads === this.id ? this._say(`pong ${x} ${+x + this.skew()}`) : this._tell({ c: 'ping', x }, this.leads); }
    if (data === 'turn') return this._say(`turn ${JSON.stringify({ iceServers: [{ urls: [STUN] }] })}`);
    const one = /^to (\d{1,2}) /.exec(data); if (one) { if (+one[1] > 0 && +one[1] <= this.most) this._pub(TEXT, +one[1], te.encode(data.slice(one[0].length))); return; }
    this._pub(TEXT, 0, te.encode(data));
  }
  close() { if (this.readyState > 1) return; if (this.bye && this.id) this._publish(this.bye); this.readyState = 3; this.onclose = null; try { this.ws?.close(1000); } catch { /* never opened */ } }
  _end(code) { if (this.readyState === 3) return; this.readyState = 3; const ws = this.ws; if (ws) { ws.onclose = null; try { ws.close(); } catch { /* never opened */ } } this.onclose?.({ code }); }
}
