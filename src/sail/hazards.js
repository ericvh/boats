// Things to throw at the boat, as city builders have disasters: a waterspout, a volcano, a tidal wave, a whirlpool,
// rapids, a kraken, a megalodon and a giant lizard. One at a time, and only when asked for. What they do to the water,
// the wind and the hull goes through the same sums as everything else, so each boat takes it in her own way: nothing
// decides beforehand who capsizes. No graphics here (hazards-view.js draws them).
//
// The waterspout, the waves and the whirlpool are shaped after real ones and made bigger or nearer than you would ever
// want. The rest are made up. Sizes and strengths are in HAZARDS; all are estimates, set for a good story.
//
// The shapes of the water are written twice, side by side: here for the physics (water()) and in FIELD for the sea's
// shader, so that what you see is what she floats on. Change both.

import { G } from './weather.js';

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/** least: the depth it needs, metres. warn: what the crew say. tip: what helps. */
export const HAZARDS = {
  spout: { name: 'Waterspout', a: 'a waterspout', least: 3, warn: 'Waterspout! It is coming this way.', tip: 'Get the sails down, and keep out of its way if you can.' },
  wave: { name: 'Tidal wave', a: 'a tidal wave', least: 5, warn: 'A wall of water is coming!', tip: 'Meet it bow or stern first, never side on.' },
  whirlpool: { name: 'Whirlpool', a: 'a whirlpool', least: 8, warn: 'Whirlpool!', tip: 'Go round it, or through the edge at speed. The middle holds on longest.' },
  rapids: { name: 'Rapids', a: 'the rapids', least: 5, warn: 'White water, with rocks in it!', tip: 'Keep to the middle and keep steering way on.' },
  volcano: { name: 'Volcano', a: 'a volcano', least: 8, warn: 'The sea is boiling. Something is coming up!', tip: 'Sail away from it, and mind what it throws.' },
  kraken: { name: 'Kraken', a: 'the kraken', least: 15, warn: 'Something has hold of her!', tip: 'Full speed: engines, sails, anything. It tires of a boat that pulls.' },
  megalodon: { name: 'Megalodon', a: 'a megalodon', least: 8, warn: 'A fin. A very big fin.', tip: 'It rams the side. Keep turning your bow or stern to it.' },
  lizard: { name: 'Giant lizard', a: 'a giant lizard', least: 15, warn: 'What is that?!', tip: 'Give it room, and take its waves on the bow.' },
};
export const SIZES = { small: ['Mild', 0.6], big: ['Bad', 1], worst: ['Worst', 1.5] };
export const RINGS = 4, ROCKS = 7;

/** The same water for the sea's shader: field(place from the scene's origin) gives height and slope; froth(place) the white water on it. */
export const FIELD = /* glsl */ `
  uniform int uOdd;                       // which is running: 0 none, 1 rings only, 2 wave, 3 whirlpool, 4 rapids
  uniform vec4 uBore, uWhirl, uRun, uRunIs, uRing[${RINGS}]; uniform vec2 uRingIs[${RINGS}]; uniform float uOddT;
  vec3 field(vec2 p) {
    vec3 o = vec3(0.0);
    if (uOdd == 2) { float d = dot(uBore.xy, p) - uBore.z, w = uBoreW(d), k = 1.0 / cosh(min(20.0, abs(d / w))), h = uRunIs.z * k * k; o = vec3(h, uBore.xy * (-2.0 * h / w * tanh(d / w))); }
    if (uOdd == 3) { vec2 e = p - uWhirl.xy; float q = dot(e, e) / (uWhirl.z * uWhirl.z), s = 1.0 + q; o = vec3(-uWhirl.w / s, e * (2.0 * uWhirl.w / (uWhirl.z * uWhirl.z * s * s))); }
    if (uOdd == 4) { vec2 e = p - uRun.xy, n = vec2(-uRun.w, uRun.z); float a = dot(e, uRun.zw), b = dot(e, n), m = runMask(a, b) * uRunIs.z, f = uRunIs.w, p1 = f * a + 2.0 * sin(b * 0.13), p2 = 1.7 * f * a - 0.35 * b;
      o = vec3(m * (0.6 * cos(p1) + 0.4 * cos(p2)), uRun.zw * (-m * f * (0.6 * sin(p1) + 0.68 * sin(p2))) + n * (m * (-0.156 * cos(b * 0.13) * sin(p1) + 0.14 * sin(p2)))); }
    for (int i = 0; i < ${RINGS}; i++) { if (uRingIs[i].x < 0.01) continue; vec2 e = p - uRing[i].xy; float r = max(0.5, length(e)), x = (r - uRing[i].z) / uRing[i].w; if (abs(x) > 3.0) continue; float g = uRingIs[i].x * exp(-x * x); o += vec3(g * cos(2.2 * x), e / r * (g * (-2.0 * x * cos(2.2 * x) - 2.2 * sin(2.2 * x)) / uRing[i].w)); }
    return o;
  }
  /** How white: lace is the foam's own pattern. */
  float froth(vec2 p, sampler2D tex) {
    if (uOdd == 2) { float d = (dot(uBore.xy, p) - uBore.z) / uBore.w, e = dot(vec2(-uBore.y, uBore.x), p), run = texture2D(tex, vec2(e / 23.0, d * 0.35 + uOddT * 0.12)).z; return clamp(uRunIs.z / 6.0, 0.0, 1.2) * smoothstep(-0.3, -0.02, d) * (smoothstep(0.16 + 0.5 * run * run, 0.02, d) + 0.3 * run * smoothstep(0.9, 0.2, d)); }
    if (uOdd == 3) { vec2 e = p - uWhirl.xy; float r = length(e) / uWhirl.z; if (r > 4.0) return 0.0; float th = atan(e.y, e.x), arm = 0.5 + 0.5 * sin(3.0 * th + 5.0 * log(r + 0.12) - uOddT * 1.6), on = clamp(uWhirl.w, 0.0, 1.0);
      return on * (smoothstep(0.55, 1.0, arm) * smoothstep(3.6, 0.7, r) * 0.75 + smoothstep(0.35, 0.05, r) * 0.8); }
    if (uOdd == 4) { vec2 e = p - uRun.xy; float a = dot(e, uRun.zw), b = dot(e, vec2(-uRun.w, uRun.z)), m = runMask(a, b), c = field(p).x / max(0.05, uRunIs.z); return clamp(uRunIs.z * 1.4, 0.0, 1.0) * m * (0.2 + 0.7 * smoothstep(0.15, 0.8, c) * smoothstep(0.2, 0.6, texture2D(tex, p / 71.0).z + 0.25) + 0.7 * (texture2D(tex, (p - uRun.zw * uOddT * 3.0) / 43.0).z - 0.4)); }
    return 0.0;
  }
  /** The steep face of the great wave stands in its own shadow. */
  float face(vec2 slope) { return uOdd == 2 ? smoothstep(0.04, 0.3, -dot(slope, uBore.xy)) : 0.0; }
  float ringFroth(vec2 p) { float o = 0.0; for (int i = 0; i < ${RINGS}; i++) { if (uRingIs[i].x < 0.8) continue; float x = (length(p - uRing[i].xy) - uRing[i].z) / uRing[i].w; o += clamp(uRingIs[i].x / 5.0, 0.0, 1.0) * exp(-4.0 * (x - 0.25) * (x - 0.25)); } return min(o, 1.0); }`.replace('vec3 field(', `float uBoreW(float d) { return uBore.w * (d > 0.0 ? 0.75 : 1.6); }
  float runMask(float a, float b) { return (1.0 - smoothstep(0.75, 1.0, abs(a) / uRunIs.x)) * (1.0 - smoothstep(0.6, 1.0, abs(b) / uRunIs.y)); }
  vec3 field(`);

export class Hazards {
  /** depthAt: depth of the water at a place now. rnd: for the checks. */
  constructor(depthAt, rnd = Math.random) { this.depthAt = depthAt; this.rnd = rnd; this.events = []; this.past = []; this.size = 'big'; this.reset(); }
  reset() { this.quiet = true; this.now = null; this.t = 0; this.rings = Array.from({ length: RINGS }, () => ({ x: 0, z: 0, r: 0, w: 1, c: 0, a: 0, far: 1, h: 0 })); this.ring = 0; this.kick = []; this.events.length = 0; this.trial = null; this.groups = []; }
  between(a, b) { return a + (b - a) * this.rnd(); }
  get kind() { return this.now?.kind || null; }

  /** Begin one. Returns why it cannot be, or null. */
  start(kind, b, size = this.size) {
    const H = HAZARDS[kind], k = SIZES[size][1], way = b.out?.sog > 1 ? b.out.cog : b.heading;
    const at = (off, r) => { const a = (way + off) * DEG; return [b.p[0] + Math.sin(a) * r, b.p[2] - Math.cos(a) * r]; };
    /** A place about r away, as near to the bearing `off` from her course as the water allows. */
    const spot = (off, r, least = H.least) => { for (const d of [0, 25, -25, 50, -50, 80, -80, 120, -120, 180]) for (const q of [1, 0.7]) { const [x, z] = at(off + d, r * q); if (this.depthAt(x, z) >= least) return { x, z, a: way + off + d }; } return null; };
    if (this.depthAt(b.p[0], b.p[2]) < Math.min(H.least, 8)) return `Not enough water here for ${H.a}. Sail out to sea first.`;
    const side = this.rnd() < 0.5 ? -1 : 1; let s = null;
    if (kind === 'spout') s = spot(side * 35, 320);
    else if (kind === 'wave') s = { ...spot(side * this.between(40, 110), 430, 2) };
    else if (kind === 'whirlpool') s = spot(side * 7, 75);
    else if (kind === 'rapids') s = spot(0, 150);
    else if (kind === 'volcano') s = spot(side * this.between(35, 70), 620);
    else if (kind === 'lizard') s = spot(side * 22, 330);
    else s = { x: b.p[0], z: b.p[2], a: way };
    if (!s || s.x == null) return `No room for ${H.a} here. Sail out to sea first.`;
    this.reset(); this.quiet = false; this.now = { kind, size, k, side, x: s.x, z: s.z, a: s.a, on: 0, t: 0, ...this[`_${kind}0`]?.(b, s, k, side) };
    this.trial = { kind, size, id: b.id, heel: 0, pitch: 0, jolt: 0, hits: 0, below: b.wet.below, broaches: b.broaches, capsized: b.capsized, wasOver: b.capsized, spins: 0, t: 0, _v: null };
    this.say(H.warn, 1); this.events.push({ is: 'begin', kind }); return null;
  }
  /** Send it away: it fades as it came, and how she took half of it is not counted. */
  stop() { if (this.now) { this.now.over = true; this.trial.cut = true; } }
  say(text, level = 0) { this.events.push({ is: 'say', text, level }); }
  /** A ring of waves spreading from a place: a, its height there; w, its width. It runs as fast as deep water lets waves that long run: any faster and they would fall away from under a hull quicker than it can fall. */
  _ring(x, z, a, { w, far, near }) { const q = this.rings[(this.ring = (this.ring + 1) % RINGS)]; Object.assign(q, { x, z, a, w, c: Math.sqrt((G * w) / 2.2), far, near, r: 0, h: 0 }); }
  /** Knock the hull: newton seconds over T seconds, at boat coordinates [t, y, s], in the direction dir (world). */
  _knock(b, J, T, at, dir) { this.kick.push({ f: J / T, left: T, at, dir }); this.trial && this.trial.hits++; }

  step(dt, b, wx) {
    this.quiet = !this.now && !this.rings.some((q) => q.a); if (this.quiet) return;
    for (const q of this.rings) if (q.a) { q.r += q.c * dt; q.h = q.a * Math.sqrt(q.near / (q.near + q.r)) * ease(q.r / q.w) * (1 - ease((q.r / q.far - 0.6) / 0.4)); if (q.r > q.far) q.a = q.h = 0; }
    const N = this.now; if (!N) return; N.t += dt; this.t += dt; this._judge(dt, b);
    const done = this[`_${N.kind}`](dt, N, b, wx, Math.hypot(N.x - b.p[0], N.z - b.p[2])); N.on += clamp((N.over ? 0 : 1) - N.on, -dt / 5, dt / 6);
    if (done) N.over = true; if (N.over && N.on <= 0) this._end(b);
  }

  // ---------------------------------------------------------------- each of them: set up (_kind0) and a step (_kind), true when it is done

  _spout0(b, s, k) { return { v: 0, hd: s.a + 180, top: 38 * k, r: 10 + 2 * k, sway: this.rnd() * 6 }; }
  _spout(dt, N, b, wx, far) {
    if (far < 14) N.met = true; const go = b.toWorld(...b.v), T = clamp(far / 9, 0, 12), to = Math.atan2(b.p[0] + go[0] * T - N.x, -(b.p[2] + go[2] * T - N.z)) / DEG;
    if (!N.met && N.t < 80) N.hd += clamp(wrap(to - N.hd), -14 * dt, 14 * dt); const h = (N.hd + 18 * Math.sin(N.t * 0.4 + N.sway)) * DEG; N.v += (8 - N.v) * Math.min(1, dt / 4);
    const x = N.x + Math.sin(h) * N.v * dt, z = N.z - Math.cos(h) * N.v * dt; N.ashore = (N.ashore || 0) + (this.depthAt(x, z) < 0 ? dt : 0); N.x = x; N.z = z; return N.ashore > 3 || (N.met && far > 200) || N.t > 120;
  }

  _wave0(b, s, k) { const a = (s.a + 180) * DEG; return { dir: [Math.sin(a), -Math.cos(a)], s: -430, w: 30 * Math.sqrt(k), h: 0, top: 8 * k, c: Math.sqrt(G * (12 + 8 * k)), x: b.p[0], z: b.p[2] }; }      // x, z: fixed, the place it is measured from
  _wave(dt, N, b) { N.s += N.c * dt; N.h = N.top * ease(N.on); const d = N.dir[0] * (b.p[0] - N.x) + N.dir[1] * (b.p[2] - N.z) - N.s; if (d < 0 && !N.met) { N.met = true; this.events.push({ is: 'crest' }); } return d < -260; }

  _whirlpool0(b, s, k) { return { r: 20 * Math.sqrt(k), v: 5.5 * Math.sqrt(k), deep: 3.4 * k, way: this.rnd() < 0.5 ? -1 : 1 }; }
  _whirlpool(dt, N, b, wx, far) { if (far < N.r * 1.2) { N.in = (N.in || 0) + dt; this.trial.spins += Math.abs(b.out.rate || 0) * dt / 360; } return (N.in || 0) > 50 || N.t > 130 || (N.in && far > N.r * 7); }

  _rapids0(b, s, k) {
    const a = s.a * DEG, d = [Math.sin(a), -Math.cos(a)], rocks = [];
    for (let i = 0; i < ROCKS; i++) { const u = -120 + 250 * ((i + this.between(0.1, 0.9)) / ROCKS), w = (i % 2 ? 1 : -1) * this.between(7, 30); rocks.push({ x: s.x + d[0] * u - d[1] * w, z: s.z + d[1] * u + d[0] * w, r: this.between(1.8, 3.4), top: this.between(0.5, 1.5), hit: false }); }
    return { dir: d, long: 170, wide: 45, v: 4 * Math.sqrt(k), h: 0.8 * k, f: (2 * Math.PI) / 13, rocks };
  }
  _rapids(dt, N, b) {
    const along = N.dir[0] * (b.p[0] - N.x) + N.dir[1] * (b.p[2] - N.z), across = Math.abs(-N.dir[1] * (b.p[0] - N.x) + N.dir[0] * (b.p[2] - N.z));
    for (const r of N.rocks) if (!r.hit && Math.hypot(r.x - b.p[0], r.z - b.p[2]) < b.spec.lwl * 0.7 && -this.bed(b.p[0], b.p[2], b) < b.draftNow) { r.hit = true; this.trial.hits++; this.events.push({ is: 'hit', x: r.x, z: r.z, size: 0.5 }); this.say('She has struck a rock!', 2); }
    return along > N.long + 20 || across > N.wide * 3 || N.t > 160;
  }

  _volcano0(b, s, k) { return { r: 150, high: 150, up: 0, next: 12, bombs: [], blast: 0, last: 0 }; }
  _volcano(dt, N, b) {
    N.up = ease(N.t / 22) * ease(N.on * 3); N.blast = Math.max(0, N.blast - dt / 3);
    if ((N.next -= dt) <= 0 && !N.over) { N.next = 24; N.blast = 1; this._ring(N.x, N.z, 6 * N.k, { w: 55, far: 1500, near: 260 }); this.events.push({ is: 'blast', x: N.x, z: N.z }); N.last = N.t; N.left = 5 + Math.round(4 * N.k); N.gap = 1.2; }
    if (N.left && (N.gap -= dt) <= 0) { // what it throws: some of it at her
      N.left--; N.gap = this.between(0.6, 2.4); const T = this.between(7, 10), a = this.rnd() * 6.283, r = 3 + (70 / N.k) * Math.pow(this.rnd(), 1.1), go = b.toWorld(...b.v), y0 = N.high * N.up;
      const x1 = b.p[0] + go[0] * T + Math.cos(a) * r, z1 = b.p[2] + go[2] * T + Math.sin(a) * r; N.bombs.push({ x: N.x, y: y0, z: N.z, vx: (x1 - N.x) / T, vz: (z1 - N.z) / T, vy: (G * T) / 2 - y0 / T, size: this.between(0.5, 1.3) * Math.sqrt(N.k), t: 0, T });
    }
    for (const q of N.bombs) {
      q.t += dt; q.x += q.vx * dt; q.z += q.vz * dt; q.vy -= G * dt; q.y += q.vy * dt; if (q.t < q.T) continue; q.done = true;
      const on = b.toBody(q.x - b.p[0], 0, q.z - b.p[2]), s = b.lcg - on[2], half = (b.spec.mono ? b.hull.bMax : b.spec.hull.c + b.hull.bMax) + 0.5, hit = Math.abs(on[0]) < half && s > -0.5 && s < b.spec.lwl + 0.8;
      this.events.push({ is: hit ? 'hit' : 'splash', x: q.x, z: q.z, size: q.size }); if (hit) { this._knock(b, Math.min(5200 * q.size ** 2, 0.9 * b.mass), 0.25, [on[0], b.spec.hull.deck, s], [0.1, -1, 0.1]); this.say('A lava bomb has hit her!', 2); }
    }
    N.bombs = N.bombs.filter((q) => !q.done); return N.t > 135;
  }

  _kraken0(b, s, k) { return { hold: 0, grip: 1, arms: 0, pull: [0, 0], deep: 0, seed: this.rnd() * 6 }; }
  _kraken(dt, N, b) {
    const U = Math.hypot(b.v[0], b.v[2]), push = Math.max(...b.c.throttle.map(Math.abs)); N.arms = ease(N.on * 1.6); if (N.on < 0.6 || N.over) { N.hold = Math.max(0, N.hold - dt); N.x = b.p[0]; N.z = b.p[2]; return N.t > 70; }
    N.hold = Math.min(1, N.hold + dt / 3); N.grip -= dt * (1 / 55 + 0.035 * push * Math.min(1, b.spec.engine.kw / 20) + 0.012 * clamp(U - 1, 0, 4)); if (N.grip <= 0) { this.say('It has let go!', 0); return true; } return N.t > 75;
  }

  _megalodon0(b, s, k) {
    const a = { x: b.p[0] + 60, z: b.p[2] + 60, y: -3, hd: 0, v: 6, pitch: 0, roll: 0, phase: 0, amp: 1.1, arch: 0, size: Math.pow(k, 0.45) }; const A = this.rnd() * 6.283; a.x = b.p[0] + Math.cos(A) * 70; a.z = b.p[2] + Math.sin(A) * 70;
    return { shark: a, do: 'circle', next: 14, left: Math.round(2 + 2 * k), th: A };
  }
  _megalodon(dt, N, b) {
    const a = N.shark, go = b.toWorld(...b.v), half = b.spec.mono ? b.hull.bMax : b.spec.hull.c + b.hull.bMax, dx = b.p[0] - a.x, dz = b.p[2] - a.z, far = Math.hypot(dx, dz), boatV = Math.hypot(go[0], go[2]); let want, v = 5 + boatV, deep = -1.15 * a.size, turn = 45;
    if (N.do === 'circle') { const R = 24 + b.spec.lwl * 0.5, out = Math.atan2(a.z - b.p[2], a.x - b.p[0]) + N.side * 0.55; want = Math.atan2(b.p[0] + go[0] * 1.5 + Math.cos(out) * R - a.x, -(b.p[2] + go[2] * 1.5 + Math.sin(out) * R - a.z)) / DEG; if (far > R * 1.6) v += 4; if ((N.next -= dt) <= 0 && far < R * 1.8) { N.do = 'charge'; N.ct = 0; } }
    else if (N.do === 'charge') {
      N.ct += dt; const T = far / 11; want = Math.atan2(dx + go[0] * T, -(dz + go[2] * T)) / DEG; v = 11 + boatV * 0.4; deep = -1.5 * a.size; turn = 90;
      const nose = [a.x + Math.sin(a.hd * DEG) * 7 * a.size, a.z - Math.cos(a.hd * DEG) * 7 * a.size], on = b.toBody(nose[0] - b.p[0], 0, nose[1] - b.p[2]), s = b.lcg - on[2];
      if (Math.abs(on[0]) < half + 0.4 && s > -1 && s < b.spec.lwl + 1) {
        const h = a.hd * DEG; this._knock(b, Math.min(70000 * N.k * a.size, 3 * b.mass * Math.sqrt(N.k)), 0.35, [clamp(on[0], -half, half), -0.6, clamp(s, 0, b.spec.lwl)], [Math.sin(h), 0.45, -Math.cos(h)]);
        this.events.push({ is: 'ram', x: nose[0], z: nose[1], size: 1 }); this.say('It has rammed her!', 2); N.do = 'away'; N.next = 5; N.left--;
      } else if (N.ct > 14) { N.do = 'circle'; N.next = 5; }
    } else { want = a.hd; deep = -9; v = 7 + boatV; if ((N.next -= dt) <= 0) { if (N.left <= 0 || N.over) N.gone = true; N.do = 'circle'; N.next = this.between(7, 12); } }
    if (N.gone || N.over) { want = Math.atan2(-dx, dz) / DEG; deep = -14; v = 8 + boatV; }
    a.hd += clamp(wrap(want - a.hd), -turn * dt, turn * dt); a.v += clamp(v - a.v, -5 * dt, 5 * dt); a.x += Math.sin(a.hd * DEG) * a.v * dt; a.z -= Math.cos(a.hd * DEG) * a.v * dt; const y = a.y; a.y += clamp(deep - a.y, -3 * dt, 2.5 * dt); a.y = Math.max(a.y, Math.min(-0.5, 2.2 - this.depthAt(a.x, a.z)));
    a.pitch += (clamp((a.y - y) / dt / Math.max(2, a.v), -0.5, 0.5) - a.pitch) * Math.min(1, dt * 3); a.phase += dt * (1.5 + a.v * 0.45); N.x = a.x; N.z = a.z; this.groups = [{ kind: 'megalodon', seen: true, a: [a] }];
    return N.gone && a.y < -9;
  }

  _lizard0(b, s) { return { hd: s.a + 180, step: 0, next: 2, foot: 1, v: 0, do: 'come', wait: 0, sweep: 0, roar: 0, face: 0 }; }
  _lizard(dt, N, b, wx, far) {
    const keep = 62, go = b.toWorld(...b.v), T = clamp(far / 12, 0, 12), tx = b.p[0] + go[0] * T, tz = b.p[2] + go[2] * T; let want = N.hd, v = 8.5, to = Math.atan2(b.p[0] - N.x, -(b.p[2] - N.z)) / DEG;
    if (N.do === 'come') { const a = Math.atan2(tx - N.x, -(tz - N.z)) / DEG, off = Math.asin(clamp(keep / Math.max(keep, Math.hypot(tx - N.x, tz - N.z)), 0, 1)) / DEG; want = a + N.side * off; if (far < keep * 1.45 || N.t > 60) { N.do = 'stand'; N.wait = 11; N.roar = 1; this.events.push({ is: 'roar', x: N.x, z: N.z }); } }
    else if (N.do === 'stand') { v = 0; want = to + N.side * 40; N.wait -= dt; N.sweep = ease((7 - N.wait) / 1.6) * ease((N.wait - 2.6) / 2); if (N.wait < 5.2 && !N.slapped) { N.slapped = true; const a = (N.hd + 180 - N.side * 60) * DEG, x = N.x + Math.sin(a) * 42, z = N.z - Math.cos(a) * 42; this._ring(x, z, 4.4 * N.k, { w: 8 + 24 * N.k, far: 280, near: 60 }); this.events.push({ is: 'slap', x, z, size: 1.5 }); } if (N.wait <= 0) N.do = 'go'; }
    else { want = to + 180 - N.side * 25; if (far > 330) return true; }
    for (const o of [0, 30, -30, 60, -60, 100, -100]) if (this.depthAt(N.x + Math.sin((want + o) * DEG) * 45, N.z - Math.cos((want + o) * DEG) * 45) > 4) { want += o; break; }
    N.roar = Math.max(0, N.roar - dt / 5); N.hd += clamp(wrap(want - N.hd), -16 * dt, 16 * dt); N.v += clamp(v - N.v, -4 * dt, 3 * dt); N.x += Math.sin(N.hd * DEG) * N.v * dt; N.z -= Math.cos(N.hd * DEG) * N.v * dt; N.face += (clamp(wrap(to - N.hd), -70, 70) - N.face) * Math.min(1, dt * 1.2); N.step += (N.v * dt) / 21;
    if (N.v > 2 && (N.next -= dt * (N.v / 8.5)) <= 0) { N.next = 2.5; N.foot = -N.foot; const f = N.hd * DEG; this._ring(N.x + Math.cos(f) * 8 * N.foot, N.z + Math.sin(f) * 8 * N.foot, 1.7 * N.k, { w: 14, far: 150, near: 35 }); this.events.push({ is: 'step', x: N.x, z: N.z, far }); }
    return N.t > 150;
  }

  // ---------------------------------------------------------------- what they do to the water, the wind, the bottom and the hull

  /** Adds to the sea at a place in the world: see water() in weather.js. Each shape is FIELD's. */
  water(x, z, out) {
    if (this.quiet) return;
    const N = this.now, put = (h, sx, sz, hd, u, w) => { out.h += h; out.sx += sx; out.sz += sz; out.hd += hd; out.u += u; out.w += w; };
    if (N?.kind === 'wave' && N.h > 0.01) { const d = N.dir[0] * (x - N.x) + N.dir[1] * (z - N.z) - N.s, w = N.w * (d > 0 ? 0.75 : 1.6); if (Math.abs(d / w) < 9) { const c = 1 / Math.cosh(d / w), h = N.h * c * c, g = ((-2 * h) / w) * Math.tanh(d / w), u = (N.c * h) / (12 + h); put(h, N.dir[0] * g, N.dir[1] * g, -N.c * g, N.dir[0] * u, N.dir[1] * u); } }
    else if (N?.kind === 'whirlpool' && N.on > 0) { const on = ease(N.on), dx = x - N.x, dz = z - N.z, q = (dx * dx + dz * dz) / (N.r * N.r), s = 1 + q, g = (2 * N.deep * on) / (N.r * N.r * s * s), t = ((2 * N.v * on) / (N.r * s)) * N.way, i = ((0.5 * N.v * on) / (N.r * s)) * Math.min(1, 3 * q); put((-N.deep * on) / s, dx * g, dz * g, 0, -dz * t - dx * i, dx * t - dz * i); }
    else if (N?.kind === 'rapids' && N.on > 0) {
      const dx = x - N.x, dz = z - N.z, [p, q] = N.dir, a = dx * p + dz * q, b = -dx * q + dz * p, m = this._mask(a, b) * ease(N.on); if (m > 0) { const h = m * N.h, f = N.f, p1 = f * a + 2 * Math.sin(b * 0.13), p2 = 1.7 * f * a - 0.35 * b, ga = -h * f * (0.6 * Math.sin(p1) + 0.68 * Math.sin(p2)), gb = h * (-0.156 * Math.cos(b * 0.13) * Math.sin(p1) + 0.14 * Math.sin(p2)); put(h * (0.6 * Math.cos(p1) + 0.4 * Math.cos(p2)), p * ga - q * gb, q * ga + p * gb, 0, p * N.v * m, q * N.v * m); }
    }
    for (const q of this.rings) if (q.h > 0.01) { const dx = x - q.x, dz = z - q.z, r = Math.max(0.5, Math.hypot(dx, dz)), e = (r - q.r) / q.w; if (Math.abs(e) > 3) continue; const g = q.h * Math.exp(-e * e), co = Math.cos(2.2 * e), si = Math.sin(2.2 * e), s = (g * (-2 * e * co - 2.2 * si)) / q.w, u = g * co * Math.sqrt((G * 2.2) / q.w); put(g * co, (dx / r) * s, (dz / r) * s, -q.c * s, (dx / r) * u, (dz / r) * u); }
  }
  _mask(a, b) { const N = this.now, st = (e0, e1, x) => ease((x - e0) / (e1 - e0)); return (1 - st(0.75, 1, Math.abs(a) / N.long)) * (1 - st(0.6, 1, Math.abs(b) / N.wide)); }

  /** Adds to the wind at a place. */
  wind(x, z, h, out) {
    const N = this.now; if (N?.kind !== 'spout' || N.on <= 0) return; const dx = x - N.x, dz = z - N.z, r2 = dx * dx + dz * dz; if (r2 > 160 * 160) return;
    const k = (2 * N.top * ease(N.on) * N.r) / (r2 + N.r * N.r) * (1 - ease((Math.sqrt(r2) - 90) / 70)) * clamp(0.7 + h / 40, 0.7, 1.1); out[0] += -dz * k - dx * k * 0.35; out[2] += dx * k - dz * k * 0.35;
  }

  /** Height of rocks and of a new volcano against the sea's surface; far below where there are none. */
  bed(x, z) {
    const N = this.now; let h = -99; if (N?.kind === 'rapids') for (const r of N.rocks) h = Math.max(h, (r.top + 3) * Math.min(1, N.on * 1.5) - 3 - 3.2 * ((x - r.x) ** 2 + (z - r.z) ** 2) / (r.r * r.r) * (r.top / 3.2 + 0.2));
    if (N?.kind === 'volcano') { const d = Math.hypot(x - N.x, z - N.z) / N.r; if (d < 2) h = Math.max(h, N.up * N.high * Math.pow(Math.max(0, 1 - d), 1.35) - 60 * Math.max(0, d - 1) - (1 - N.up) * 15 - 4 * d); } return h;
  }

  /** Adds forces on the hull: boat.js passes its own F and T. */
  push(dt, b, F, T) {
    if (this.quiet) { this._up = null; return; } const N = this.now, kg = b.spec.kg; this._carry(dt, b, F, T); for (const q of this.kick) { const d = b.toBody(q.dir[0], q.dir[1], q.dir[2]), f = q.f; q.left -= dt; b._apply(F, T, f * d[0], f * d[1], f * d[2], q.at[0], q.at[1] - kg, b.lcg - q.at[2]); } if (this.kick.length) this.kick = this.kick.filter((q) => q.left > 0);
    if (N?.kind === 'kraken' && N.hold > 0) { // arms over the rails: they haul down, first one side then the other, and hold her where she is
      const w = b.mass * G, most = Math.min(0.5 * w, 110000) * N.k * N.hold, t = N.t + N.seed, side = Math.tanh(2.5 * Math.sin(t * 0.42)), x = b.spec.mono ? b.hull.bMax * 0.95 : b.spec.hull.c + b.hull.bMax, y = b.spec.hull.deck - kg;
      N.pull = [Math.max(0, side), Math.max(0, -side)]; for (const [i, sd] of [[0, 1], [1, -1]]) for (const [f, ph] of [[0.25, 0], [0.7, 1.7]]) { const P = most * N.pull[i] * 0.5 * (0.75 + 0.35 * Math.sin(t * 2.3 + ph)), d = b.toBody(0, -P, 0); b._apply(F, T, d[0], d[1], d[2], sd * x, y, b.lcg - f * b.spec.lwl); }
      const v = Math.hypot(b.v[0], b.v[2]) || 1, hold = Math.min(0.14 * w, 40000) * N.k * N.hold * Math.min(1, v / 0.6); F[0] -= (hold * b.v[0]) / v; F[2] -= (hold * b.v[2]) / v;
    }
  }

  /**
   * Water that speeds up or slows down takes a floating hull with it: the pressure in it is that much higher or lower.
   * The ordinary waves do without this, being gentle; on these, without it, she would sink into the face and be thrown further out at the top.
   */
  _carry(dt, b, F, T) {
    const o = this._o || (this._o = { h: 0, hd: 0, u: 0, w: 0, sx: 0, sz: 0 }), v = b.toWorld(...b.v), S = b.side; for (const k in o) o[k] = 0; this.water(b.p[0], b.p[2], o); const up = o.hd + o.sx * v[0] + o.sz * v[2]; let vol = 0; for (const k in S) vol += S[k].vol;
    const a = this._up == null ? 0 : clamp((up - this._up) / dt, -0.9 * G, 2 * G); this._up = up; this._acc = (this._acc || 0) + (a - (this._acc || 0)) * Math.min(1, dt / 0.05); const f = Math.min(1025 * vol, 1.3 * b.mass) * this._acc, d = b.toBody(0, f, 0); for (let i = 0; i < 3; i++) F[i] += d[i];
  }

  // ---------------------------------------------------------------- how she took it

  _judge(dt, b) {
    const J = this.trial, o = b.out, v = b.toWorld(...b.v); J.t += dt; J.heel = Math.max(J.heel, Math.abs(Math.atan2(Math.hypot(b.R[3]), b.R[4]) / DEG)); J.pitch = Math.max(J.pitch, Math.abs(o.pitch || 0)); if (J._v) { const a = Math.hypot(v[0] - J._v[0], v[1] - J._v[1], v[2] - J._v[2]) / dt / G; J._a = (J._a || 0) + (a - (J._a || 0)) * Math.min(1, dt / 0.1); J.jolt = Math.max(J.jolt, J._a); } J._v = v;
    if (b.capsized) J.capsized = true; J.most = Math.max(J.most || 0, b.wet.below - J.below);
  }
  _end(b) {
    const J = this.trial, over = J.capsized && !J.wasOver, r = { kind: J.kind, size: J.size, id: J.id, heel: Math.round(J.heel), pitch: Math.round(J.pitch), jolt: J.jolt, hits: J.hits, litres: Math.round((J.most || 0) * 1000), verdict: over ? (b.capsized ? 'capsized' : 'rolled over and came back up') : J.heel > 60 ? 'was knocked flat and came back up' : J.heel > 35 ? 'was laid right over but held' : J.heel > 20 || J.pitch > 14 || J.jolt > 1 ? 'took a tossing and came through' : J.hits ? 'took some knocks and sailed on' : 'hardly noticed' };
    const fair = !J.wasOver && !J.cut; if (fair) this.past = [r, ...this.past].slice(0, 8); this.now = null; this.groups = []; this.trial = null; this.events.push({ is: 'end', kind: J.kind, report: fair ? r : null });
  }
}

/** "Heeled 34°, pitched 12°, 60 L below, struck twice". */
export function details(r) {
  return [`heeled ${r.heel}°`, `pitched ${r.pitch}°`, r.litres >= 5 && `${r.litres} L below`, r.hits && `struck ${r.hits === 1 ? 'once' : r.hits === 2 ? 'twice' : `${r.hits} times`}`].filter(Boolean).join(', ');
}
