// The relay for sailing together, as a Cloudflare Worker: one Durable Object for each room.
// What one browser in a room sends, the others get, with the sender's number in front. It keeps nothing and knows
// nothing about sailing. serve.py is the same thing for a working copy; src/sail/net.js is the other end.
//
// Text: "hi <you> <now ms> <host> <others,>" on joining, "in <id>", "out <id> <host>", "ping <x>" answered
// "pong <x> <now ms>", anything else passed on as "<from> <text>". Binary: passed on behind one byte, <from>.
// Its front page (/ or /index.html) sends a browser on to the published site.
//
// To publish it: `npx wrangler deploy` in this folder, then put its address in RELAY in src/sail/net.js.

const MOST = 10, BIG = 16384, BURST = 120, RATE = 60;        // boats in a room; bytes in a message; messages at once, and a second
const ROOM = /^\/relay\/([A-Za-z0-9]{4,16})$/;
<<<<<<< HEAD
/** Who may use this relay: the published site, a working copy on this computer or network, and the native app (native/visionos, Together.swift). */
const ALLOWED = [/^https:\/\/ericvh\.github\.io$/, /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/, /^boatwalk:\/\/app$/];
=======
/** Someone who opens the relay's own address in a browser is sent to the boats. */
const HOME = /^\/(index\.html)?$/, SITE = 'https://ericvh.github.io/boats/';
/** Pages that may use this relay: the published site, and a working copy on this computer or network. */
const ALLOWED = [/^https:\/\/ericvh\.github\.io$/, /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/];
>>>>>>> origin/main

export default {
  async fetch(request, env) {
    const room = ROOM.exec(new URL(request.url).pathname);
    if (!room) return HOME.test(new URL(request.url).pathname) ? new Response(null, { status: 302, headers: { Location: SITE } }) : new Response('The relay for sailing together.\n', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('A WebSocket is wanted here.\n', { status: 426 });
    const origin = request.headers.get('Origin') || '', also = (env.ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean);
    if (!ALLOWED.some((r) => r.test(origin)) && !also.includes(origin)) return new Response('Not from this page.\n', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(room[1].toLowerCase())).fetch(request);
  },
};

const tag = (ws) => ws.deserializeAttachment() || {};

export class Room {
  constructor(ctx) { this.ctx = ctx; this.spent = new WeakMap(); }

  /** Everyone in the room but one. */
  others(but) { return this.ctx.getWebSockets().filter((ws) => ws !== but && tag(ws).id); }
  /** Whoever has been here longest. */
  host(list) { return list.reduce((a, ws) => (!a || tag(ws).since < tag(a).since ? ws : a), null); }
  tell(list, what) { for (const ws of list) { try { ws.send(what); } catch { /* gone */ } } }

  async fetch() {
    const { 0: theirs, 1: ours } = new WebSocketPair(), others = this.others(null);
    if (others.length >= MOST) { ours.accept(); ours.close(4001, 'full'); return new Response(null, { status: 101, webSocket: theirs }); }
    const taken = new Set(others.map((ws) => tag(ws).id)); let id = 1; while (taken.has(id)) id++;
    this.ctx.acceptWebSocket(ours); ours.serializeAttachment({ id, since: Math.max(Date.now(), ...others.map((ws) => tag(ws).since + 1)) });      // later than everyone here, even within one millisecond
    ours.send(`hi ${id} ${Date.now()} ${tag(this.host([...others, ours])).id} ${others.map((ws) => tag(ws).id).join(',')}`);
    this.tell(others, `in ${id}`);
    return new Response(null, { status: 101, webSocket: theirs });
  }

  webSocketMessage(ws, data) {
    const { id } = tag(ws), now = Date.now(), s = this.spent.get(ws) || { left: BURST, at: now }; if (!id) return;
    s.left = Math.min(BURST, s.left + ((now - s.at) / 1000) * RATE) - 1; s.at = now; this.spent.set(ws, s);
    const text = typeof data === 'string';
    if (s.left < 0 || (text ? data.length : data.byteLength) > BIG) { this.leave(ws); try { ws.close(4002, 'too much'); } catch { /* gone */ } return; }
    if (text && data.startsWith('ping ')) return ws.send(`pong ${data.slice(5)} ${now}`);
    if (text) return this.tell(this.others(ws), `${id} ${data}`);
    const out = new Uint8Array(data.byteLength + 1); out[0] = id; out.set(new Uint8Array(data), 1); this.tell(this.others(ws), out);
  }

  webSocketClose(ws, code) { this.leave(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch { /* gone */ } }
  webSocketError(ws) { this.leave(ws); }

  /** Tell the rest that one has gone, once. */
  leave(ws) {
    const { id, since } = tag(ws); if (!id) return; ws.serializeAttachment({ since });
    const rest = this.others(ws); this.tell(rest, `out ${id} ${tag(this.host(rest) || ws).id || 0}`);
  }
}
