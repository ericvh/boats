// Wind, water, flogging sails and engines, all made from filtered noise. Nothing is downloaded.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Sound {
  constructor() { this.on = true; this.ctx = null; }
  /** Browsers only allow sound after a click or key press. */
  start() {
    if (this.ctx) { if (this.on && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    const A = (this.ctx = new AC()), n = A.sampleRate * 4, buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.12 * w; d[i] = b * 0.9 + w * 0.12; }
    for (let i = 0; i < 4000; i++) d[i] = d[i] * (i / 4000) + d[n - 4000 + i] * (1 - i / 4000);          // no click where it repeats
    this.out = A.createGain(); this.out.gain.value = this.on ? 0.8 : 0; this.out.connect(A.destination);
    const layer = (type, f, q) => { const s = A.createBufferSource(), F = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 3); F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(this.out); return { F, g }; };
    this.wind = layer('bandpass', 380, 0.7); this.howl = layer('bandpass', 720, 9); this.wash = layer('lowpass', 900, 0.3); this.hiss = layer('highpass', 2400, 0.3); this.flog = layer('bandpass', 170, 1.1);
    this.motor = A.createOscillator(); this.motor.type = 'sawtooth'; this.motor.frequency.value = 30; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; this.hum = A.createGain(); this.hum.gain.value = 0; this.motor.connect(f).connect(this.hum).connect(this.out); this.motor.start();
    this.t = 0;
  }
  toggle() { this.on = !this.on; this.start(); if (this.ctx) this.out.gain.setTargetAtTime(this.on ? 0.8 : 0, this.ctx.currentTime, 0.1); }
  /** inside: 0 on deck, 1 down below. */
  update(dt, boat, inside) {
    if (!this.ctx || !this.on) return;
    this.t += dt; const now = this.ctx.currentTime, set = (p, v, k = 0.15) => p.setTargetAtTime(v, now, k), o = boat.out, air = 1 - 0.75 * inside, V = o.aws, U = Math.abs(o.bsp);
    set(this.wind.g.gain, clamp((V / 30) ** 1.7, 0, 1.1) * 0.5 * air); set(this.wind.F.frequency, 240 + V * 15);
    set(this.howl.g.gain, clamp((V - 16) / 30, 0, 0.7) * 0.5 * air); set(this.howl.F.frequency, 480 + V * 17 + 40 * Math.sin(this.t * 0.7));
    const slap = 1 + 0.35 * Math.sin(this.t * 1.1) + clamp(Math.abs(o.rate || 0) / 20, 0, 0.4);
    set(this.wash.g.gain, clamp(U / 9, 0, 1.2) * 0.42 * slap * (1 - 0.35 * inside)); set(this.wash.F.frequency, 380 + U * 90); set(this.hiss.g.gain, clamp((U - 4) / 14, 0, 0.5) * 0.3 * air);
    const luff = Math.max(boat.hoisted > 0.1 ? boat.sails.main.luff : 0, boat.unfurled > 0.1 ? boat.sails.jib.luff : 0);
    set(this.flog.g.gain, luff * clamp(V / 18, 0, 1.3) * 1.3 * air * (0.35 + 0.65 * Math.max(0, Math.sin(this.t * 21) * Math.sin(this.t * 6.3 + 1))), 0.02);
    const th = Math.max(...boat.c.throttle.map(Math.abs)); set(this.hum.gain, th > 0.02 ? 0.05 + 0.1 * th : 0); set(this.motor.frequency, 24 + 46 * th);
  }
}
