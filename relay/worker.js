// The relay for sailing together, as a Cloudflare Worker: one Durable Object for each room.
// What one browser in a room sends, the others get, with the sender's number in front. It keeps nothing and knows
// nothing about sailing. serve.py is the same thing for a working copy; src/sail/net.js is the other end.
//
// Text: "hi <you> <now ms> <host> <others,>" on joining, "in <id>", "out <id> <host>", "ping <x>" answered
// "pong <x> <now ms>", "to <id> <text>" passed on to that one alone, "turn" answered "turn <json>" (below), anything else
// passed on to all, as "<from> <text>". Binary: passed on behind one byte, <from>.
//
// Voices do not come this way: they go from browser to browser (src/sail/voice.js), or through the TURN server where a network
// lets nothing straight through (relay/turn). "turn" gets the way to it, with a name and password good for LASTS seconds, made from
// a secret the two share. TURN_HOST is in wrangler.toml; the secret is set with `npx wrangler secret put TURN_SECRET`.
// Its front page (/ or /index.html) sends a browser on to the published site.
//
// To publish it: `npx wrangler deploy` in this folder, then put its address in RELAY in src/sail/net.js.

const MOST = 10, BIG = 16384, BURST = 120, RATE = 60;        // boats in a room; bytes in a message; messages at once, and a second
const LASTS = 12 * 3600, STUN = 'stun:stun.cloudflare.com:3478';
const ROOM = /^\/relay\/([A-Za-z0-9]{4,16})$/;
/** Someone who opens the relay's own address in a browser is sent to the boats. */
const HOME = /^\/(index\.html)?$/, SITE = 'https://ericvh.github.io/boats/';
/** Who may use this relay: the published site, a working copy on this computer or network, and the native app (native/visionos, Together.swift). */
const ALLOWED = [/^https:\/\/ericvh\.github\.io$/, /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/, /^boatwalk:\/\/app$/];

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

/** What a browser needs to reach the others: RTCPeerConnection's iceServers. Without a TURN server of ours, only how to find its own address. */
export async function iceServers({ TURN_HOST: host, TURN_SECRET: secret } = {}, now = Date.now()) {
  const list = [{ urls: [STUN] }]; if (!host || !secret) return list;
  const username = `${Math.floor(now / 1000) + LASTS}:${[...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('')}`, text = (s) => new TextEncoder().encode(s);
  const key = await crypto.subtle.importKey('raw', text(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), credential = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, text(username)))));
  return [...list, { urls: [`turn:${host}:3478?transport=udp`, `turns:${host}:443?transport=tcp`], username, credential }];      // the second looks like any secure web page's traffic, for networks that let nothing else out
}

const tag = (ws) => ws.deserializeAttachment() || {};

export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.spent = new WeakMap(); }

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
    if (data === 'turn') return iceServers(this.env).then((list) => this.tell([ws], `turn ${JSON.stringify({ iceServers: list })}`));
    const one = text && /^to (\d{1,2}) /.exec(data); if (one) return this.tell(this.others(ws).filter((o) => tag(o).id === +one[1]), `${id} ${data.slice(one[0].length)}`);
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
