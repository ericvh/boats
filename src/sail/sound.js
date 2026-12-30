// Wind, water, flogging sails and engines, all made from filtered noise. Nothing is downloaded.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Sound {
  constructor() { this.on = true; this.ctx = null; this.deep = 0; this.low = false; }      // deep: how loud a hazard is, 0 to 1 (hazards-view.js)
  /** Browsers only allow sound after a click or key press. */
  start() {
    if (this.ctx) { if (this.on && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    const A = (this.ctx = new AC()), n = A.sampleRate * 4, buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.12 * w; d[i] = b * 0.9 + w * 0.12; }
    for (let i = 0; i < 4000; i++) d[i] = d[i] * (i / 4000) + d[n - 4000 + i] * (1 - i / 4000);          // no click where it repeats
    this.out = A.createGain(); this.out.gain.value = this.level; this.out.connect(A.destination);
    const layer = (type, f, q) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 3); F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(this.out); return { F, g }; };
    this.wind = layer('bandpass', 380, 0.7); this.howl = layer('bandpass', 720, 9); this.wash = layer('lowpass', 900, 0.3); this.hiss = layer('highpass', 2400, 0.3); this.flog = layer('bandpass', 170, 1.1); this.rain = layer('highpass', 1800, 0.2); this.drum = layer('bandpass', 420, 0.5); this.buf = buf; this.crash = layer('lowpass', 1100, 0.4); this.patter = layer('highpass', 3000, 0.3); this.chain = layer('bandpass', 1500, 2.2); this.rumble = layer('lowpass', 260, 0.6);
    this.motor = A.createOscillator(); this.motor.type = 'sawtooth'; this.motor.frequency.value = 30; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; this.hum = A.createGain(); this.hum.gain.value = 0; this.motor.connect(f).connect(this.hum).connect(this.out); this.motor.start();
    this.t = 0;
  }
  toggle() { this.on = !this.on; this.start(); if (this.ctx) this.out.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.1); }
  get level() { return !this.on ? 0 : this.low ? 0.25 : 0.8; }
  /** Keep it all down, or not, while somebody talks on the radio (voice.js). */
  hush(low) { if (low === this.low) return; this.low = low; if (this.ctx) this.out.gain.setTargetAtTime(this.level, this.ctx.currentTime, low ? 0.05 : 0.4); }
  /** A rumble, as late and as dull as it is far (metres). */
  thunder(far) {
    if (!this.ctx || !this.on) return; const A = this.ctx, at = A.currentTime + far / 340, near = clamp(2500 / far, 0.2, 1), s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.buf; s.playbackRate.value = 0.5; F.type = 'lowpass'; F.frequency.setValueAtTime(120 + 700 * near * near, at); F.frequency.exponentialRampToValueAtTime(70, at + 4);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1.5 * near, at + 0.1); for (let k = 1; k < 7; k++) g.gain.linearRampToValueAtTime(1.5 * near * (0.25 + 0.75 * Math.random()) * Math.exp(-k * 0.35), at + k * 0.7); g.gain.linearRampToValueAtTime(0, at + 6); s.connect(F).connect(g).connect(this.out); s.start(at, Math.random() * 2, 4); s.stop(at + 6.2);
  }
  /** A whale's breath or an animal falling back in: 'blow' or 'splash', metres off, size 0 to 1.5. */
  burst(is, far, size) {
    if (!this.ctx || !this.on || far > 500) return; const A = this.ctx, at = A.currentTime + far / 340, loud = clamp((0.25 + size) * (12 / (12 + far)), 0, 0.9), blow = is === 'blow', T = blow ? 0.4 + size * 1.1 : 0.5 + size, s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.buf; F.type = blow ? 'bandpass' : 'lowpass'; F.Q.value = 0.8; F.frequency.setValueAtTime(blow ? 1500 - size * 700 : 1500, at); F.frequency.linearRampToValueAtTime(blow ? 500 : 300, at + T);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.06); g.gain.exponentialRampToValueAtTime(0.001, at + T); s.connect(F).connect(g).connect(this.out); s.start(at, Math.random() * 2); s.stop(at + T + 0.05);
  }
  /** A gull: a few falling cries. */
  cry(far) {
    if (!this.ctx || !this.on || far > 200) return; const A = this.ctx, t0 = A.currentTime + far / 340, loud = clamp(14 / (14 + far), 0, 0.6) * 0.16, n = 1 + Math.floor(Math.random() * 4), f = 1050 + 250 * Math.random();
    for (let i = 0; i < n; i++) { const at = t0 + i * 0.34, o = A.createOscillator(), F = A.createBiquadFilter(), g = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.8, at); o.frequency.linearRampToValueAtTime(f * 1.25, at + 0.06); o.frequency.exponentialRampToValueAtTime(f * 0.75, at + 0.28); F.type = 'bandpass'; F.frequency.value = 2300; F.Q.value = 1.5; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.3); o.connect(F).connect(g).connect(this.out); o.start(at); o.stop(at + 0.32); }
  }
  /** Something huge putting its foot down, or running into the hull. */
  thump(far) {
    if (!this.ctx || !this.on || far > 900) return; const A = this.ctx, at = A.currentTime + far / 340, loud = clamp(90 / (90 + far), 0.06, 0.9), o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(85, at); o.frequency.exponentialRampToValueAtTime(32, at + 0.35); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.015); g.gain.exponentialRampToValueAtTime(0.001, at + 0.8); o.connect(g).connect(this.out); o.start(at); o.stop(at + 0.85);
  }
  /** A gun: big is 1 for a cannon, 0.25 for a rifle. */
  gun(far, big) {
    if (!this.ctx || !this.on || far > 900) return; const A = this.ctx, at = A.currentTime + far / 340, loud = clamp((60 + 60 * big) / (60 + far), 0.05, 1) * (0.25 + 0.75 * big), s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(), T = 0.12 + 1.1 * big; s.buffer = this.buf; s.playbackRate.value = 1.6 - 0.9 * big; F.type = 'lowpass'; F.frequency.setValueAtTime(clamp(6500 - 4800 * big - far * 8, 350, 6500), at); F.frequency.exponentialRampToValueAtTime(160, at + T);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.004); g.gain.exponentialRampToValueAtTime(0.001, at + T); s.connect(F).connect(g).connect(this.out); s.start(at, Math.random() * 2); s.stop(at + T + 0.05); if (big > 0.5) this.thump(far);
  }
  /** A sail tearing: a rip that climbs in pitch. */
  rip() {
    if (!this.ctx || !this.on) return; const A = this.ctx, at = A.currentTime, s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.buf; F.type = 'bandpass'; F.Q.value = 1.4; F.frequency.setValueAtTime(900, at); F.frequency.exponentialRampToValueAtTime(3600, at + 0.55);
    g.gain.setValueAtTime(0, at); for (let k = 0; k < 14; k++) g.gain.linearRampToValueAtTime(0.5 + 0.5 * Math.random() - (k % 2) * 0.35, at + 0.02 + k * 0.04); g.gain.exponentialRampToValueAtTime(0.001, at + 0.8); s.connect(F).connect(g).connect(this.out); s.start(at, Math.random() * 2); s.stop(at + 0.85);
  }
  /** Something breaking: a crack like a shot, and for a mast (big) the crash of it coming down after. */
  crack(big) { this.gun(0, big ? 0.6 : 0.2); if (!big) return; this.thump(4); setTimeout(() => this.gun(20, 0.3), 260); setTimeout(() => { this.thump(3); this.burst('splash', 6, 1.4); }, 1700); }
  /** A bullet through glass fibre. */
  ping() {
    if (!this.ctx || !this.on) return; const A = this.ctx, at = A.currentTime, s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.buf; F.type = 'bandpass'; F.Q.value = 5; F.frequency.value = 900 + 900 * Math.random(); g.gain.setValueAtTime(0.7, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.09); s.connect(F).connect(g).connect(this.out); s.start(at, Math.random() * 3); s.stop(at + 0.1);
  }
  /** A roar: two rough low voices that rise and sag, with breath over them. */
  roar(far) {
    if (!this.ctx || !this.on) return; const A = this.ctx, at = A.currentTime + far / 340, loud = clamp(160 / (160 + far), 0.1, 1) * 0.55, g = A.createGain(), F = A.createBiquadFilter(); F.type = 'bandpass'; F.Q.value = 0.9; F.frequency.setValueAtTime(260, at); F.frequency.linearRampToValueAtTime(900, at + 0.7); F.frequency.linearRampToValueAtTime(240, at + 3.2);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.25); g.gain.setValueAtTime(loud, at + 1.5); g.gain.exponentialRampToValueAtTime(0.001, at + 3.4); F.connect(g).connect(this.out); const s = A.createBufferSource(); s.buffer = this.buf; s.loop = true; s.connect(F); s.start(at, Math.random() * 2); s.stop(at + 3.5);
    for (const f of [62, 93.5]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * 2.1, at + 0.7); o.frequency.linearRampToValueAtTime(f * 0.8, at + 3.2); o.connect(F); o.start(at); o.stop(at + 3.5); }
  }
  /** The fog signal: one long blast under power, one long and two short under sail. */
  horn(sailing) {
    this.start(); if (!this.ctx) return; const A = this.ctx, g = A.createGain(), F = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = 900; g.gain.value = 0; F.connect(g).connect(this.out); let t = A.currentTime + 0.05; const t0 = t;
    for (const len of sailing ? [4.2, 1, 1] : [4.2]) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.4, t + 0.06); g.gain.setValueAtTime(0.4, t + len - 0.08); g.gain.linearRampToValueAtTime(0, t + len); t += len + 1; }
    for (const f of [311, 370]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(F); o.start(t0); o.stop(t); }
  }
  /**
   * The committee's air horn: sounds as [when, how long] in seconds, metres off. It is meant to carry across the
   * whole course over the wind, so it fades slowly with distance, losing its top rather than its weight. Each blast
   * comes in a little flat as the reeds catch, and sags as the air runs out.
   */
  signal(sounds, far) {
    if (!this.ctx || !this.on || !sounds?.length) return; const A = this.ctx, t0 = A.currentTime + 0.03 + far / 340, loud = clamp(500 / (500 + far), 0.25, 1) * 0.8, end = Math.max(...sounds.map(([a, l]) => a + l));
    const g = A.createGain(), F = A.createBiquadFilter(), P = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = clamp(4200 - far * 2.2, 1100, 4200); P.type = 'peaking'; P.frequency.value = 1150; P.Q.value = 1.2; P.gain.value = 5;      // the bell's brassy ring
    g.gain.setValueAtTime(0, t0); P.connect(F).connect(g).connect(this.out);
    for (const [f, k] of [[440, 0.3], [442.5, 0.17], [554, 0.23]]) {      // two reeds a third apart, one doubled a shade sharp so it beats
      const o = A.createOscillator(), m = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t0); m.gain.value = k; o.connect(m).connect(P); o.start(t0); o.stop(t0 + end + 0.2);
      for (const [a, l] of sounds) { const on = t0 + a, off = on + l; o.frequency.setValueAtTime(f * 0.93, on); o.frequency.exponentialRampToValueAtTime(f, on + 0.09); o.frequency.setValueAtTime(f, off - 0.04); o.frequency.linearRampToValueAtTime(f * 0.96, off + 0.08); }
    }
    for (const [a, l] of sounds) { const on = t0 + a, off = on + l; g.gain.setValueAtTime(0, on); g.gain.linearRampToValueAtTime(loud, on + 0.04); g.gain.setValueAtTime(loud, off - 0.04); g.gain.linearRampToValueAtTime(0, off + 0.08); }
  }
  /** A bonus star taken: three notes going up. */
  chime() {
    if (!this.ctx || !this.on) return; const A = this.ctx, t0 = A.currentTime + 0.02;
    [784, 988, 1319].forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(), t = t0 + i * 0.09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.55); });
  }
  /** inside: 0 on deck, 1 down below. rain: mm an hour. */
  update(dt, boat, inside, rain = 0) {
    if (!this.ctx || !this.on) return;
    this.t += dt; const now = this.ctx.currentTime, set = (p, v, k = 0.15) => p.setTargetAtTime(v, now, k), o = boat.out, air = 1 - 0.75 * inside, V = o.aws, U = Math.abs(o.bsp);
    set(this.wind.g.gain, clamp((V / 30) ** 1.7, 0, 1.1) * 0.5 * air); set(this.wind.F.frequency, 240 + V * 15);
    set(this.howl.g.gain, clamp((V - 16) / 30, 0, 0.7) * 0.5 * air); set(this.howl.F.frequency, 480 + V * 17 + 40 * Math.sin(this.t * 0.7));
    const slap = 1 + 0.35 * Math.sin(this.t * 1.1) + clamp(Math.abs(o.rate || 0) / 20, 0, 0.4);
    set(this.wash.g.gain, clamp(U / 9, 0, 1.2) * 0.42 * slap * (1 - 0.35 * inside)); set(this.wash.F.frequency, 380 + U * 90); set(this.hiss.g.gain, clamp((U - 4) / 14, 0, 0.5) * 0.3 * air);
    const W = boat.wet, sea = W ? clamp(W.slam + W.edge.reduce((t, e) => t + e.green, 0) * 0.4, 0, 1.2) : 0; set(this.crash.g.gain, sea * 0.85 * (1 - 0.3 * inside), 0.05); set(this.crash.F.frequency, 500 + 900 * sea, 0.05); set(this.patter.g.gain, sea * 0.3 * air, 0.25);      // a sea meeting the bow, then the drops coming down
    const K = boat.tackle, run = K && !K.gear.rope ? Math.abs(K.running || 0) : 0; set(this.chain.g.gain, run > 0.03 ? (0.25 + 0.5 * run) * (0.35 + 0.65 * Math.max(0, Math.sin(this.t * 60 * run) * Math.sin(this.t * 23))) * (1 - 0.4 * inside) : 0, 0.015);      // links over the gypsy
    set(this.rumble.g.gain, this.deep * 1.1 * (1 - 0.4 * inside), 0.3); set(this.rumble.F.frequency, 160 + 420 * this.deep, 0.4);
    const wet = Math.sqrt(clamp(rain / 14, 0, 1)); set(this.rain.g.gain, wet * 0.3 * (1 - 0.8 * inside), 0.5); set(this.drum.g.gain, wet * 0.35 * inside, 0.5);
    const luff = Math.max(boat.aftUp > 0.1 ? boat.sails.main.flog ?? boat.sails.main.luff : 0, boat.unfurled > 0.1 ? boat.sails.jib.luff : 0);      // a battened main flogs quieter
    set(this.flog.g.gain, luff * clamp(V / 18, 0, 1.3) * 1.3 * air * (0.35 + 0.65 * Math.max(0, Math.sin(this.t * 21) * Math.sin(this.t * 6.3 + 1))), 0.02);
    const th = Math.max(...boat.c.throttle.map(Math.abs)); set(this.hum.gain, th > 0.02 ? 0.05 + 0.1 * th : 0); set(this.motor.frequency, 24 + 46 * th);
  }
}
