// Sailing together: voice. Each browser sends its sailor's voice straight to the others (WebRTC); the relay (net.js) only
// introduces them, and tells each where the TURN server is, for networks that let nothing straight through (relay/turn).
//
// A voice is heard two ways. Nearby: from where the other boat lies, fading with distance, while the speaker's microphone is
// open. Radio: while the speaker holds the radio's button, the same voice loud and clear to everyone, however far off.
//
// Word between browsers, by way of the relay. To all: { k: 'voice', s, radio }, where s is a new word each time somebody turns
// voice on ('' is off). To one: { k: 'rtc', s, to, n } with offer, answer, ice or again; s and to are whose voices it is
// between and n counts the tries, so that word of an old connection is not taken for the new one's. Of two, the lower number calls.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const REACH = 500;                      // metres a voice carries
const TAIL = 0.25;                             // seconds the radio stays open after its button is let go: the last word is still on its way
const TAP = 400;                               // ms: pressed for less than this it was a tap, not held
const STALE = 6 * 3600e3, WORDS = 32000;       // ms before the way to the TURN server is asked for again (relay/worker.js gives 12 hours); bits a second of voice
const MIC = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
const ASK = { off: 'Voice is off', asking: 'Asking for the microphone…' };

/** How loud a voice is `far` metres off, 0 to 1: full within a boat's length or so, a quarter at 100 m, nothing at REACH. */
export const loudness = (far) => (1 / (1 + Math.max(0, far - 12) / 30)) * clamp((REACH - far) / 150, 0, 1);
/** What is left of its top, Hz. */
export const dullness = (far) => 1200 + 10800 * Math.exp(-Math.max(0, far - 12) / 120);

const isWord = (s) => typeof s === 'string' && /^[a-z0-9]{1,12}$/.test(s);

/** Make a button of a page work the radio. While it is pressed, voice.pressing says not to draw the buttons afresh. */
export function radioButton(b, voice) {
  const show = () => { b.classList.toggle('on', voice.held); b.setAttribute('aria-pressed', String(voice.held)); }; b.classList.add('radio');
  b.onpointerdown = (e) => {
    e.preventDefault(); if (e.button || voice.pressing) return; try { b.setPointerCapture(e.pointerId); } catch { /* it has gone already */ } voice.pressing = true; voice.press(true); show();
    const ends = ['pointerup', 'pointercancel', 'blur'], end = (u) => { if (u.type !== 'blur' && u.pointerId !== e.pointerId) return; for (const t of ends) removeEventListener(t, end); voice.pressing = false; voice.press(false); show(); }; for (const t of ends) addEventListener(t, end);
  };
  b.onclick = (e) => { if (e.detail) voice.tap(); else voice.talk(!voice.held); show(); }; b.oncontextmenu = (e) => e.preventDefault();      // no detail: from the keyboard. A long press is not a menu
}

export class Voice {
  /**
   * sound: sound.js, for its AudioContext and to hush the wind under the radio. The rest is what a browser gives, for the native app
   * (native/visionos/sim/voice.js) and the checks, which have none: connections, a microphone, a timer, n random bytes, and how to allow a microphone.
   */
  constructor(net, sound, { peer = (c) => new RTCPeerConnection(c), mic = () => navigator.mediaDevices.getUserMedia({ audio: MIC }), later = (f, ms) => setTimeout(f, ms), random = (n) => crypto.getRandomValues(new Uint8Array(n)), allow = 'Allow it for this page in the browser' } = {}) {
    Object.assign(this, { net, sound, peer, mic, later, random, allow, state: 'off', s: '', open: true, talking: false, held: false, stream: null, servers: null, askedAt: 0, at: 0, was: false, kept: false, pressing: false, starts: 0, tries: 0, them: new Map(), calls: new Map() });      // them: who has voice on, { s, radio }; calls: the connections
    this.on = { change() {}, say() {} };       // something to show has changed; something to tell the sailor
  }
  _word() { return [...this.random(6)].map((b) => (b % 36).toString(36)).join(''); }
  get track() { return this.stream?.getAudioTracks()[0] || null; }
  /** Whether this browser can do it at all: a page that is not secure has no microphone to offer. */
  static get can() { return !!globalThis.RTCPeerConnection && !!globalThis.navigator?.mediaDevices; }

  // ------------------------------------------------------------ on and off

  /** Turn voice on. Call it from a click or a key: the browser asks for the microphone, and will not make sound before one. */
  async start() {
    if (this.state !== 'off' || !this.net.id) return; const go = ++this.starts; this.state = 'asking'; this.sound.start(); this.on.change();
    const [stream, servers] = await Promise.all([this.mic().catch(() => null), this.net.askTurn()]);
    if (go !== this.starts) return stream?.getTracks().forEach((t) => t.stop());      // turned off, or left the room, while it was asking
    if (!servers) { stream?.getTracks().forEach((t) => t.stop()); this.state = 'off'; this.held = false; this.on.say('The relay does not carry voice yet: it needs publishing again (relay/worker.js).'); return this.on.change(); }
    this.servers = servers; this.askedAt = Date.now(); this.stream = stream; this.state = 'on'; this.talking = this.held && !!stream;
    if (this.track) this.track.onended = () => { this.stream = null; this.held = this.talking = false; this.tell(); this.on.say('The microphone has gone. You can still hear the others.'); this.on.change(); };
    else this.on.say(`No microphone, so you can hear the others but not talk. ${this.allow}, then turn voice off and on.`);
    this._mute(); this.s = this._word(); this.tell(); this._callAll(); this.on.change();
  }
  stop() {
    if (this.state === 'off') return; this.starts++; const was = this.s; this.state = 'off'; this.s = ''; this.held = this.talking = false; if (was) this.tell();
    this._hangUpAll(); this.stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); this.stream = null; this.on.change();
  }
  /** Let boats nearby hear you without a button, or not. The radio works either way. */
  setOpen(open) { this.open = open; this._mute(); this.on.change(); }
  /** The radio's button, down or up. */
  talk(down) {
    if (down === this.held) return; if (down && this.state === 'on' && !this.track) return this.on.say('There is no microphone to talk into.'); this.held = down;
    if (down && this.state === 'off') return void this.start();
    if (this.state !== 'on') return;
    const set = () => { if (this.talking === this.held || this.state !== 'on') return; this.talking = this.held; this._mute(); this.tell(); this.on.change(); };
    if (down) set(); else this.later(set, TAIL * 1000);
  }
  /**
   * The radio's button in a menu, down or up: hold it to talk, or tap it to start and tap again to stop. tap() comes besides, when it was let go where it was pressed;
   * a press that turned out to be something else, such as a scroll, has no tap and leaves nothing on.
   */
  press(down) { if (down) { this.was = this.held; this.at = Date.now(); this.kept = false; this.talk(true); } else if (!this.kept) this.talk(false); }
  tap() { if (Date.now() - this.at < TAP) this.talk((this.kept = !this.was)); }
  _mute() { if (this.track) this.track.enabled = this.open || this.talking; }

  // ------------------------------------------------------ word from the room

  /** Say whether voice is on here, and whether that is on the radio. */
  tell() { this.net.say({ k: 'voice', s: this.s, radio: this.talking }); }
  /** Somebody has come into the room. */
  joined() { if (this.s) this.tell(); }
  left(id) { this.them.delete(id); this._hangUp(id); this._hush(); }
  /** The line to the relay has gone, or is back: everyone may have a new number, so all the calls are made afresh. */
  line(up) { this._hangUpAll(); this.them.clear(); this._hush(); if (this.state !== 'on') { if (!up && this.state === 'asking') { this.starts++; this.state = 'off'; this.held = false; } return; } this.s = up ? this._word() : ''; if (up) this.tell(); }

  /** A message from boat `id`. True if it was about voice. */
  hear(id, m) {
    if (m.k === 'voice') {
      const s = isWord(m.s) ? m.s : '', was = this.them.get(id); if (s) this.them.set(id, { s, radio: !!m.radio }); else this.them.delete(id);
      if (was?.s !== s) { this._hangUp(id); if (s) this._call(id); }
      this._route(id); this._hush(); this.on.change(); return true;
    }
    if (m.k !== 'rtc') return false;
    const them = this.them.get(id); if (this.state !== 'on' || !them || m.to !== this.s || m.s !== them.s || !Number.isFinite(m.n)) return true;
    let c = this.calls.get(id);
    if (m.offer && this.net.id > id) { this._hangUp(id); c = this._make(id, m.n); this._do(c, () => this._answer(c, m.offer)); }
    else if (!c || c.n !== m.n) return true;
    else if (m.answer) this._do(c, () => c.pc.setRemoteDescription({ type: 'answer', sdp: String(m.answer) }));
    else if (Array.isArray(m.ice)) for (const i of m.ice.slice(0, 40)) this._do(c, () => c.pc.addIceCandidate(i).catch(() => {}));      // one it cannot use is no loss
    else if (m.again && this.net.id < id) this._again(c);
    return true;
  }

  // ------------------------------------------------------------- the calls

  _callAll() { for (const id of this.them.keys()) this._call(id); }
  async _call(id) {
    if (this.state !== 'on' || this.calls.has(id) || !(this.net.id < id)) return;
    const c = this._make(id, ++this.tries); this._do(c, async () => {
      if (Date.now() - this.askedAt > STALE) { const s = await this.net.askTurn(); if (s) { this.servers = s; this.askedAt = Date.now(); c.pc.setConfiguration({ iceServers: s }); } }
      if (!this.track) c.pc.addTransceiver('audio', { direction: 'recvonly' });
      await c.pc.setLocalDescription(await c.pc.createOffer()); this._post(c, { offer: c.pc.localDescription.sdp }); c.said = true; this._ice(c);
    });
  }
  async _answer(c, sdp) {
    await c.pc.setRemoteDescription({ type: 'offer', sdp: String(sdp) }); await c.pc.setLocalDescription(await c.pc.createAnswer());
    this._post(c, { answer: c.pc.localDescription.sdp }); c.said = true; this._ice(c);
  }
  _make(id, n) {
    const pc = this.peer({ iceServers: this.servers, bundlePolicy: 'max-bundle' }), c = { id, n, s: this.them.get(id).s, pc, ice: [], said: false, up: false, relayed: false, work: Promise.resolve(), ears: null, over: false }; this.calls.set(id, c);
    if (this.track) { const q = pc.addTrack(this.track, this.stream), p = q.getParameters?.(); if (p?.encodings?.length) { p.encodings[0].maxBitrate = WORDS; q.setParameters(p).catch(() => {}); } }
    pc.onicecandidate = (e) => { if (e.candidate) { c.ice.push(e.candidate.toJSON?.() || e.candidate); if (c.ice.length === 1) this.later(() => this._ice(c), 120); } };      // a few at a time: the relay cuts off a boat that says too much at once
    pc.ontrack = (e) => { if (!c.over) { this._listen(c, e.streams[0] || new MediaStream([e.track])); this._route(id); } };
    pc.onconnectionstatechange = () => {
      if (c.over) return; const st = pc.connectionState, up = st === 'connected'; if (up !== c.up) { c.up = up; this.on.change(); }
      if (up) { this._how(c); this.missed = 0; } else if (st === 'failed') { if (this.net.id < id) this._again(c); else this._post(c, { again: true }); }
    };
    return c;
  }
  /** One thing at a time on each connection, in the order it was asked for. */
  _do(c, f) { c.work = c.work.then(() => (c.over ? null : f())).catch((e) => { if (!c.over) { console.warn('voice:', e); if (this.net.id < c.id) this._again(c); else this._post(c, { again: true }); } }); }
  _post(c, what) { if (!c.over) this.net.tellOne(c.id, { k: 'rtc', s: this.s, to: c.s, n: c.n, ...what }); }
  _ice(c) { if (c.said && c.ice.length) this._post(c, { ice: c.ice.splice(0) }); }
  /** It did not go through, or broke: hang up and call again, waiting longer each time. */
  _again(c) {
    if (c.waiting) return; c.waiting = true; this.missed = Math.min((this.missed || 0) + 1, 6);
    this.later(() => { if (this.calls.get(c.id) === c) { this._hangUp(c.id); if (this.them.has(c.id)) this._call(c.id); this.on.change(); } }, 1000 * 2 ** (this.missed - 1));
  }
  _hangUp(id) {
    const c = this.calls.get(id); if (!c) return; this.calls.delete(id); c.over = true; c.pc.onicecandidate = c.pc.ontrack = c.pc.onconnectionstatechange = null; try { c.pc.close(); } catch { /* already */ }
    const E = c.ears; if (E) { E.el.srcObject = null; for (const n of [E.src, E.near, E.dull, E.pan, E.radio, E.even]) n.disconnect(); }
  }
  _hangUpAll() { for (const id of [...this.calls.keys()]) this._hangUp(id); }
  /** Whether a call goes straight across or by way of the TURN server. */
  async _how(c) {
    try {
      const all = await c.pc.getStats(), by = {}; let pair = null; all.forEach((r) => { by[r.id] = r; }); all.forEach((r) => { if (r.type === 'transport' && r.selectedCandidatePairId) pair = by[r.selectedCandidatePairId]; }); all.forEach((r) => { if (!pair && r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r; });
      c.relayed = !!pair && [by[pair.localCandidateId], by[pair.remoteCandidateId]].some((x) => x?.candidateType === 'relay'); this.on.change();
    } catch { /* it has gone */ }
  }

  // ----------------------------------------------------------- what is heard

  /** One voice, with two ways to the ear: near (by distance and direction) and radio (evened out, in the middle). Only one is open at a time. */
  _listen(c, stream) {
    const A = this.sound.ctx; if (!A || c.ears) return; const el = new Audio(); el.muted = true; el.srcObject = stream; el.play?.()?.catch?.(() => {});      // Chrome gives a far voice to Web Audio only while an element is playing it too
    const src = A.createMediaStreamSource(stream), near = A.createGain(), dull = A.createBiquadFilter(), pan = A.createPanner(), radio = A.createGain(), even = A.createDynamicsCompressor();
    near.gain.value = radio.gain.value = 0; dull.type = 'lowpass'; dull.frequency.value = 12000; pan.panningModel = 'HRTF'; pan.rolloffFactor = 0; even.threshold.value = -30; even.ratio.value = 6; even.attack.value = 0.005; even.release.value = 0.15;
    src.connect(near).connect(dull).connect(pan).connect(A.destination); src.connect(even).connect(radio).connect(A.destination); c.ears = { el, src, near, dull, pan, radio, even, far: null };
  }
  /** Open the radio's way to the ear, or the near one. Done when word comes, not frame by frame: a page out of sight has no frames. */
  _route(id) {
    const c = this.calls.get(id), E = c?.ears; if (!E) return; const A = this.sound.ctx, on = !!this.them.get(id)?.radio, now = A.currentTime;
    E.radio.gain.setTargetAtTime(on ? 1 : 0, now, 0.02); E.near.gain.setTargetAtTime(on || E.far == null ? 0 : loudness(E.far), now, 0.05);
  }
  /** The wind and the water, quieter while anyone is on the radio. */
  _hush() { this.sound.hush(this.state === 'on' && [...this.them.values()].some((t) => t.radio)); }

  /** Each frame, for each boat in the room: where she is from the listener's head (metres to the right, up and behind) and how far from this boat; or null if she is not in sight. */
  place(id, at, far) {
    const E = this.calls.get(id)?.ears; if (!E) return; const A = this.sound.ctx, now = A.currentTime, was = E.far; E.far = at ? far : null;
    if (at) {
      const n = Math.hypot(...at) || 1; ['positionX', 'positionY', 'positionZ'].forEach((k, i) => E.pan[k].setTargetAtTime(at[i] / n, now, 0.03));
      E.dull.frequency.setTargetAtTime(dullness(far), now, 0.1);
    }
    if (at || was != null) this._route(id);
  }

  // -------------------------------------------------------------- to show

  /** Who is on the radio now, boat numbers. */
  radio() { return [...this.them].filter(([, t]) => t.radio).map(([id]) => id); }
  /** How it is with boat `id`: '' (voice is off, there or here), 'calling', 'direct' or 'relayed'. */
  with(id) { const c = this.calls.get(id); return this.state !== 'on' || !this.them.has(id) ? '' : c?.up ? (c.relayed ? 'relayed' : 'direct') : 'calling'; }
  get text() { return ASK[this.state] || (!this.track ? 'Voice is on, but there is no microphone: you can only listen' : this.talking ? 'You are on the radio: everyone hears you' : this.open ? 'Voice is on: boats nearby hear you' : 'Voice is on, your microphone is shut: only the radio is heard'); }
}
