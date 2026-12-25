// Voice in the native app: who calls whom, the radio and what is said of it are the web page's own (src/sail/voice.js), so the
// two can talk to each other. The connections, the microphone and what is heard are Swift's (Voice.swift), which has WebRTC of
// its own: out() is what it must do and news() what has come of it.

import { Voice, loudness, dullness } from '../../../src/sail/voice.js';

const UP = 1.5;                                // metres over the water a voice comes from
let made = 0;                                  // connections, numbered through every room, so that news of an old one is not taken for a new one's

/** As much of a browser's RTCPeerConnection as voice.js uses. */
class Peer {
  constructor(voice, config) { Object.assign(this, { voice, n: ++made, connectionState: 'new', localDescription: null, onicecandidate: null, ontrack: null, onconnectionstatechange: null }); voice._tell(this.n, 'open', config.iceServers); }
  setConfiguration(config) { this.voice._tell(this.n, 'servers', config.iceServers); }
  addTrack() { this.voice._tell(this.n, 'talk'); return {}; }
  addTransceiver() { this.voice._tell(this.n, 'listen'); }
  async createOffer() { return { type: 'offer', sdp: await this.voice._ask(this.n, 'offer') }; }
  async createAnswer() { return { type: 'answer', sdp: await this.voice._ask(this.n, 'answer') }; }
  async setLocalDescription(d) { await this.voice._ask(this.n, 'local', d); this.localDescription = d; }
  setRemoteDescription(d) { return this.voice._ask(this.n, 'remote', d); }
  addIceCandidate(c) { return this.voice._ask(this.n, 'ice', { candidate: String(c?.candidate ?? ''), sdpMid: c?.sdpMid == null ? '' : String(c.sdpMid), sdpMLineIndex: Number(c?.sdpMLineIndex) || 0 }); }
  getStats() { return this.voice._ask(this.n, 'stats'); }
  close() { this.connectionState = 'closed'; this.voice._tell(this.n, 'close'); }
}

export class AppVoice extends Voice {
  constructor(room) {
    const sound = { ctx: null, quiet: false, start() {}, hush(on) { this.quiet = on; } };
    super(room.net, sound, {
      peer: (config) => new Peer(this, config), mic: async () => this._microphone(await this._ask(0, 'mic')), later: (f, ms) => room.timers.push({ at: room.time + ms / 1000, f }),
      random: (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 256)),      // only to tell one time of asking from the next; JavaScriptCore has no crypto
      allow: 'Allow it in Settings, Apps, Boat Walk',
    });
    Object.assign(this, { room, todo: [], asks: 0, asked: new Map(), number: 0, invited: '' }); this.on = { change: () => this._invite(), say: (text) => room.say(text, 8) };
  }
  _tell(n, what, arg = null, ask = 0) { this.todo.push([n, what, arg, ask]); }
  _ask(n, what, arg) { return new Promise((done, failed) => { const ask = ++this.asks; this.asked.set(ask, { done, failed }); this._tell(n, what, arg, ask); }); }
  /** What voice.js takes for a stream with a microphone in it. */
  _microphone(on) {
    if (!on) return null; const voice = this;
    const track = { onended: null, get enabled() { return this._on; }, set enabled(on) { if (on !== this._on) voice._tell(0, 'mute', !on); this._on = on; }, _on: null, stop() { voice._tell(0, 'shut'); } };
    return { getAudioTracks: () => [track], getTracks: () => [track] };
  }

  /** What there is for Swift to do since this was last asked, [[which connection (0: the microphone), what, with what, the number to answer to or 0], ...], or null. */
  out() { return this.todo.length ? this.todo.splice(0) : null; }
  /** News of connection n: 'done' or 'failed' ([the number it answers to, what]), 'state' (as a browser names them), or 'found' (a way to it, for the other end). */
  news(n, kind, what) {
    if (kind === 'done' || kind === 'failed') { const a = this.asked.get(what[0]); this.asked.delete(what[0]); if (kind === 'done') a?.done(what[1]); else a?.failed(new Error(what[1])); return; }
    const pc = [...this.calls.values()].map((c) => c.pc).find((p) => p.n === n); if (!pc) return;
    if (kind === 'state') { pc.connectionState = what; pc.onconnectionstatechange?.(); } else if (kind === 'found') pc.onicecandidate?.({ candidate: what });
  }

  /** The room has changed: a new number, none, or no room at all (app.js does the same for the page). */
  follow() { const { net } = this; if (net.id !== this.number) { this.number = net.id; this.line(!!net.id); } if (!net.room) this.stop(); }
  /** Voice is on over there and not here: said once in each room. */
  _invite() { const { net, them } = this; if (this.state === 'off' && them.size && this.invited !== net.room) { this.invited = net.room; this.room.say(`${this.room.called([...them.keys()][0])} has voice on. To hear and be heard, turn yours on on the menu's Together page.`, 9); } }

  /**
   * How each voice is to be heard now, seven numbers for each: its connection, 1 if it is on the radio (loud and clear) or 0, how loud it is by its distance (0 to 1), what is
   * left of its top (Hz), and where it comes from (x, y, z in the world).
   */
  ears() {
    const out = [], b = this.room.boat; if (this.state !== 'on') return out;
    for (const [id, c] of this.calls) { const o = this.room.list.get(id), p = o?.seen ? o.boat.p : null, far = p ? Math.hypot(p[0] - b.p[0], p[2] - b.p[2]) : Infinity; out.push(c.pc.n, this.them.get(id)?.radio ? 1 : 0, p ? loudness(far) : 0, dullness(far), ...(p ? [p[0], p[1] + UP, p[2]] : [0, 0, 0])); }
    return out;
  }
  /** air: who is on the radio, to show; boats: [{ id, how }], how it is with each that has voice on ('calling', 'direct' or 'relayed'). */
  status() {
    const heard = this.state === 'on' ? this.radio().map((id) => this.room.called(id)) : [];
    return { state: this.state, text: this.text, mic: !!this.track, talking: this.talking, open: this.open, quiet: this.sound.quiet, air: this.talking ? 'You are on the radio' : heard.length ? `${heard.join(', ')} on the radio` : '', boats: [...this.calls.keys()].map((id) => ({ id, how: this.with(id) })) };
  }
}
