// The lower-risk hazards: wakeboard boats, windsurfers and wing foilers, rafts of
// seaweed, and ice. They are hazards like those of hazards.js, which takes them in: this file has what is theirs alone.
// No graphics here (mild-view.js draws them).
//
// The wakeboard boats have hulls of their own, and their wakes come out of the same sums as every other boat's (wake.js): how
// they rock her is not made up, and how high they are is set by what was measured behind real ones (RIDES). How they, the boards and the ice behave is simplified, and their numbers are estimates.

import { G } from './weather.js';
import { buildHull, waveDrag } from './hydro.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/** As HAZARDS in hazards.js. wind: the least they need, knots. */
export const MILD = {
  wakeboats: { name: 'Wakeboard boats', a: 'the wakeboard boats', many: true, mild: true, least: 2.5, warn: 'Wakeboard boats, coming by close!', tip: 'It is their wakes that hurt. Turn to take them on the bow, not on the side.' },
  boards: { name: 'Windsurfers', a: 'the windsurfers', many: true, mild: true, least: 2, wind: 8, warn: 'Windsurfers and wing foilers, all round us!', tip: 'Hold a steady course so they can judge it, and watch for one that falls in ahead.' },
  seaweed: { name: 'Seaweed', a: 'seaweed', mild: true, least: 2.5, warn: 'Rafts of seaweed ahead!', tip: 'Steer between them. What catches on the keel and rudder stays until it is cleared.' },
  ice: { name: 'Icebergs', a: 'icebergs', many: true, mild: true, least: 12, warn: 'Ice ahead!', tip: 'Slow down and give it room: it reaches out further under the water than above.' },
};

// ---------------------------------------------------------------- wakeboard boats

/** A 7 m inboard wakeboard boat, heavy with ballast: her lines, for the waves she makes (est, after the common ones of 22 to 24 ft). */
const TOWBOAT = { mono: true, lwl: 6.3, keel: { draft: 0.5, chord: 0.2, s: 3 }, hull: { c: 0, deck: 0.8, ends: [0.02, 6.3], keelLine: [[0, -0.42], [2, -0.46], [4, -0.42], [5.2, -0.26], [6, -0.06], [6.4, 0.2], [6.8, 0.7]], deckHalf: [[0, 1.2], [2, 1.27], [4, 1.24], [5.2, 1.02], [6, 0.66], [6.5, 0.3], [6.8, 0.03]], nS: [[0, 3.6], [3, 3], [5, 2], [6.8, 1.3]], mS: [[0, 3], [3, 2.4], [5, 1.5], [6.8, 1]] } };
const towboats = {};
function towboat(kg, wash, sharp) { return (towboats[`${kg} ${wash}`] ||= (() => { const S = { ...TOWBOAT, hull: { ...TOWBOAT.hull }, displacement: kg }, hull = buildHull(S); hull.wash = wash; hull.sharp = sharp; return { hull, wave: waveDrag(S, hull), lcg: hull.lcb }; })()); }
/** What each kind of ride is: speed, m/s; rope, metres; ballast and all, kg; how far off they pass, metres.
 * wash: the sums are for hulls that float, and make too little of one that is ballasted to squat and dig a hole in the water, so
 * her waves are raised to what was measured behind a 23 ft wake boat of these weights: 0.55 m from trough to crest close by and
 * 0.30 m at 34 m wakeboarding, 0.71 m and 0.41 m wakesurfing (Water Sports Industry Association's wave energy study).
 * sharp: planing, she leaves two steep ridges, one either side of the white water, for whoever is behind to jump (wake.js; est).
 * At the largest size they carry more still, for waves 1.3 times that: near the 1 m that is the most anyone measured. */
export const RIDES = { board: { v: 9.6, rope: 19, kg: 4000, off: 26, wash: 0.75, sharp: 2.5 }, surf: { v: 5.4, rope: 4.5, kg: 4600, off: 17, wash: 1.2, sharp: 0 } };

// ---------------------------------------------------------------- ice

/** How far out a berg's edge is at the waterline in the direction a (radians), and how fast it falls away under water. */
export const iceEdge = (q, a) => q.r * (1 + 0.14 * Math.sin(3 * a + q.seed) + 0.07 * Math.sin(7 * a + 2.3 * q.seed));
export const LEDGE = 0.55, SKIRT = 14;      // metres down for each metre out; how far out it goes
const growlerMass = (r) => 3400 * r ** 3;

/** From her middle to the outside of her hull. */
const half_ = (b) => (b.spec.mono ? b.hull.half : b.spec.hull.c + b.hull.bMax);
const count = (n, one, many = `${one}s`) => `${n === 1 ? 'one' : n === 2 ? 'two' : n === 3 ? 'three' : n} ${n === 1 ? one : many}`;

/** Set up (_kind0) and a step (_kind) of each, as methods of Hazards. */
export const mildly = {
  // Up and down past her, each with somebody on a rope behind.
  _wakeboats0(b, s, k, side) {
    const rides = k < 0.8 ? ['board'] : k > 1.2 ? ['surf', 'board', 'surf'] : ['surf', 'board'], F = [Math.sin(s.a * DEG), -Math.cos(s.a * DEG)];
    return { list: rides.map((ride, i) => { const R = RIDES[ride], x = s.x + F[0] * i * 45, z = s.z + F[1] * i * 45, hd = s.a + 180;
      return { ride, x, z, hd, v: R.v, sd: i % 2 ? -side : side, way: 1, off: (R.off + (i > 1 ? 9 : 0)) / Math.sqrt(k), passes: 0, turn: 0, phase: this.rnd() * TAU, rider: [x + F[0] * R.rope, z + F[1] * R.rope], air: 0, up: 0, hop: 4 + 3 * i, boat: { ...towboat(R.kg, R.wash * (k > 1.2 ? 1.3 : 1), R.sharp), p: [x, 0, z], heading: hd, out: { bsp: 0 }, side: null, capsized: false } }; }) };
  },
  _wakeboats(dt, N, b, wx) {
    const go = b.toWorld(...b.v), flow = wx.flow || [0, 0], way = (b.out.sog > 1 ? b.out.cog : b.heading) * DEG, f = [Math.sin(way), -Math.cos(way)], gone = N.over || N.leave;
    for (const q of N.list) {
      const R = RIDES[q.ride], dx = q.x - b.p[0], dz = q.z - b.p[2], far = Math.hypot(dx, dz), along = dx * f[0] + dz * f[1], across = -dx * f[1] + dz * f[0], end = q.way * along > 75;      // way: 1 when she is going the way we are
      if (end && !gone) { q.way = -q.way; q.passes++; }
      // make for a place ahead on the lane beside her; the lane goes along with her
      const lead = clamp(along + q.way * 28, -95, 95), tx = b.p[0] + go[0] * 1.5 + f[0] * lead - f[1] * q.sd * q.off, tz = b.p[2] + go[2] * 1.5 + f[1] * lead + f[0] * q.sd * q.off; let want = Math.atan2(tx - q.x, -(tz - q.z)) / DEG; if (gone) want = Math.atan2(dx, -dz) / DEG;
      const T = clamp(far / R.v, 0, 3), near = Math.hypot(q.x + Math.sin(q.hd * DEG) * q.v * T - b.p[0] - go[0] * T, q.z - Math.cos(q.hd * DEG) * q.v * T - b.p[2] - go[2] * T); if (far < 45 && near < half_(b) + 9 && Math.abs(across) < q.off) want = Math.atan2(dx, -dz) / DEG;      // never at her
      want = this._deep(q.x, q.z, want, 30, 1.6); const turn = clamp(wrap(want - q.hd), -26 * dt, 26 * dt); q.hd += turn; q.turn += (turn / dt - q.turn) * Math.min(1, dt * 3); q.v += clamp(R.v * (Math.abs(q.turn) > 12 ? 0.8 : 1) - q.v, -2.5 * dt, 1.8 * dt);
      const sx = Math.sin(q.hd * DEG), cz = -Math.cos(q.hd * DEG); q.x += (sx * q.v + flow[0]) * dt; q.z += (cz * q.v + flow[1]) * dt; q.boat.p[0] = q.x; q.boat.p[2] = q.z; q.boat.heading = ((q.hd % 360) + 360) % 360; q.boat.out.bsp = q.v / 0.514444;
      // whoever is behind swings from side to side on the rope, and hops the wake
      q.phase += dt * (q.ride === 'surf' ? 0.9 : 0.75); const out = Math.sin(q.phase) * (q.ride === 'surf' ? 0.5 : 4.5), hx = q.x - sx * (3.2 + R.rope) - cz * (out + (q.ride === 'surf' ? 1.3 : 0)), hz = q.z - cz * (3.2 + R.rope) + sx * (out + (q.ride === 'surf' ? 1.3 : 0)), p = Math.min(1, dt * 2.5);
      q.rider[0] += (sx * q.v + flow[0]) * dt; q.rider[1] += (cz * q.v + flow[1]) * dt; q.rider[0] += (hx - q.rider[0]) * p; q.rider[1] += (hz - q.rider[1]) * p; q.lean = Math.cos(q.phase);
      if (q.ride === 'board') { if ((q.hop -= dt) <= 0 && q.air <= 0) { q.hop = this.between(5, 9); q.up = this.between(3.4, 5); q.air = 0.01; } if (q.air > 0) { q.air += q.up * dt; q.up -= G * dt; if (q.air <= 0) { q.air = 0; this.events.push({ is: 'splash', x: q.rider[0], z: q.rider[1], size: 0.12 }); } } }
    }
    this.craft = N.list.map((q) => q.boat); N.x = N.list[0].x; N.z = N.list[0].z;
    if (!gone && (N.t > 85 || N.list.every((q) => q.passes > 5))) { N.leave = true; N.said = N.t; this.say('They are off to find some flatter water.', 0); } return N.leave && N.t > N.said + 9;
  },

  // Windsurfers and wing foilers: to and fro across the wind, and across her.
  _boards0(b, s, k, side) {
    const n = k < 0.8 ? 3 : k > 1.2 ? 9 : 6, list = [], from = b.out.twd ?? 0; for (let i = 0; i < n; i++) { const tack = i % 2 ? -side : side, a = (from - tack * 90) * DEG, r = this.between(55, 130), fwd = this.between(-10, 60), h = s.a * DEG, foil = i % 3 === 1; list.push({ foil, i, tack, x: b.p[0] + Math.sin(a) * r + Math.sin(h) * fwd, z: b.p[2] - Math.cos(a) * r - Math.cos(h) * fwd, hd: from + tack * 90, v: 6, y: 0, lean: 1, down: 0, rest: 0, aim: this._aim(b), blind: false, hue: this.rnd() }); }
    return { list, struck: 0, fall: 12 / k, ahead: k > 1.2 ? 2 : 1 };
  },
  /** Where a board means to cross her course: how far ahead of her middle, or astern of it, metres. */
  _aim(b) { const L = b.spec.lwl / 2; return this.rnd() < 0.65 ? L + this.between(9, 32) : -L - this.between(6, 22); },
  _boards(dt, N, b, wx) {
    const go = b.toWorld(...b.v), flow = wx.flow || [0, 0], way = (b.out.sog > 1 ? b.out.cog : b.heading) * DEG, f = [Math.sin(way), -Math.cos(way)], half = half_(b), L = b.spec.lwl, gone = N.over || N.leave, tws = wx.tws;
    if (!gone && (N.fall -= dt) <= 0) { // one comes off, soonest whoever is in her way
      N.fall = this.between(9, 20) / N.k; const q = N.list.filter((o) => !o.down).map((o) => { const x = o.x - b.p[0], z = o.z - b.p[2], a = x * f[0] + z * f[1], c = Math.abs(-x * f[1] + z * f[0]); return [o, N.ahead > 0 && a > L + 14 && a < 70 ? c : 100 + 200 * this.rnd(), a]; }).sort((p, o) => p[1] - o[1])[0]; if (q && (q[1] < 100 || Math.abs(q[2]) > L + 10)) { q[0].down = this.between(9, 14); this.events.push({ is: 'splash', x: q[0].x, z: q[0].z, size: 0.25 }); if (q[1] < 100) N.ahead--; if (q[1] < 14) this.say('One has come off right ahead of us! Steer clear.', 2); }
    }
    for (const q of N.list) {
      const dx = q.x - b.p[0], dz = q.z - b.p[2], far = Math.hypot(dx, dz), best = clamp((q.foil ? 0.95 : 1.05) * tws, 3.5, q.foil ? 12 : 13.5) * (0.94 + 0.03 * (q.i % 4)); q.rest = Math.max(0, q.rest - dt);
      if (q.down) { q.down = Math.max(0, q.down - dt); q.v *= 1 - Math.min(1, dt * 2.5); q.x += (Math.sin(q.hd * DEG) * q.v + flow[0]) * dt; q.z += (-Math.cos(q.hd * DEG) * q.v + flow[1]) * dt; q.y = Math.max(0, q.y - 2 * dt); }
      else {
        const past = Math.sin((wx.from + q.tack * 90) * DEG) * dx - Math.cos((wx.from + q.tack * 90) * DEG) * dz; if (past > 55 + 5 * (q.i % 5) && !gone) { q.tack = -q.tack; q.aim = this._aim(b); q.blind = this.rnd() < 0.04 * N.k; }      // blind: looking at the sail, not at where they are going
        const T = clamp(far / Math.max(3, q.v), 0, 9), tx = b.p[0] + go[0] * T + f[0] * q.aim, tz = b.p[2] + go[2] * T + f[1] * q.aim; let want = past > 0 || gone ? wx.from + q.tack * 100 : Math.atan2(tx - q.x, -(tz - q.z)) / DEG, off = wrap(want - wx.from); if (Math.sign(off) !== q.tack) off = q.tack * (Math.abs(off) < 90 ? 60 : 150); want = wx.from + q.tack * clamp(Math.abs(off), 58, 148);
        // will they meet in the next few seconds? Then the least turn that takes them clear
        if ((q.look = (q.look || 0) - dt) <= 0) { q.look = 0.2; q.dodge = q.blind || far > 80 ? 0 : this._clear(b, dx, dz, go, want, q.v, half + 3.5, L * 0.5 + 5); } want += q.dodge;
        want = this._deep(q.x, q.z, want, 18, 1); q.hd += clamp(wrap(want - q.hd), -75 * dt, 75 * dt); const a = Math.abs(wrap(q.hd - wx.from)); q.v += clamp(best * ease((a - 30) / 45) * (a > 140 ? 0.8 : 1) - q.v, -3 * dt, 2.2 * dt); q.x += (Math.sin(q.hd * DEG) * q.v + flow[0]) * dt; q.z += (-Math.cos(q.hd * DEG) * q.v + flow[1]) * dt; q.y += clamp((q.foil ? 0.55 * ease((q.v - 3.5) / 2) : 0) - q.y, -dt, 0.6 * dt); q.lean += ((Math.sign(wrap(q.hd - wx.from)) || 1) - q.lean) * Math.min(1, dt * 3);
      }
      for (const o of N.list) { const ax = q.x - o.x, az = q.z - o.z, d = Math.hypot(ax, az); if (o !== q && d < 7 && d > 0.01 && !q.down) { const k = ((7 - d) / d) * Math.min(1, dt * 0.8); q.x += ax * k; q.z += az * k; } }      // they give each other room
      // run into: a board and the person on it are light, and she hardly feels it. They come up shouting
      const on = b.toBody(q.x - b.p[0], 0, q.z - b.p[2]), s = b.lcg - on[2], hulls = b.spec.mono ? [0] : [-1, 1], hit = s > -0.8 && s < L + 0.8 && hulls.some((sd) => Math.abs(on[0] - sd * b.spec.hull.c) < b.hull.bMax + 0.7); if (!hit || q.y > 3) continue;
      const to = Math.sign(on[0]) || 1, out = b.toWorld(to * (half + 0.8 - Math.abs(on[0])), 0, 0), vx = Math.sin(q.hd * DEG) * q.v - go[0], vz = -Math.cos(q.hd * DEG) * q.v - go[2], V = Math.hypot(vx, vz); q.x += out[0] * Math.min(1, dt * 4); q.z += out[2] * Math.min(1, dt * 4); q.v *= 0.3; if (q.rest > 0) continue;
      q.rest = 8; q.down = Math.max(q.down, 10); N.struck++; if (V > 0.5) this._knock(b, 90 * V, 0.2, [clamp(on[0], -half, half), 0.2, clamp(s, 0, L)], [vx / V, 0, vz / V]); else this.trial.hits++; this.events.push({ is: 'bump', x: q.x, z: q.z, size: 0.4 }); this.say('We have run into one! They have come up shouting, and unhurt.', 2);
    }
    N.x = N.list[0].x; N.z = N.list[0].z; if (!gone && N.t > 80) { N.leave = true; N.said = N.t; this.say('They are heading back to the beach.', 0); } N.outcome = N.struck ? `ran into ${count(N.struck, 'windsurfer')}` : 'kept clear of them all'; return N.leave && N.t > N.said + 8;
  },

  /** How far to turn from `want`, degrees, so as not to come within a box round her (half as wide, half as long) in the next 6 s: from (dx, dz) off her, at v. */
  _clear(b, dx, dz, go, want, v, wide, long) {
    let best = 0, room = -1e9; for (const o of [0, 20, -20, 40, -40, 65, -65, 95, -95, 130, -130, 180]) { const h = (want + o) * DEG, vx = Math.sin(h) * Math.max(v, 3) - go[0], vz = -Math.cos(h) * Math.max(v, 3) - go[2]; let least = 1e9;
      for (let t = 0.5; t <= 6; t += 0.5) { const on = b.toBody(dx + vx * t, 0, dz + vz * t); least = Math.min(least, Math.max(Math.abs(on[0]) - wide, Math.abs(on[2]) - long)); } if (least > 0) return o; if (least > room) { room = least; best = o; } }
    return best;
  },

  // Rafts of weed, in lines down the wind as it gathers. They only float there: see weed.js for what they do to her.
  _seaweed0(b, s, k) {
    const a = s.a * DEG, f = [Math.sin(a), -Math.cos(a)], w = (b.out.twd ?? 0) * DEG, rafts = [], n = Math.round(26 * k);
    for (let i = 0; i < n; i++) { const u = -75 + (150 * (i + this.rnd())) / n, c = i % 4 ? this.between(-70, 70) : this.between(-7, 7), r = this.between(1.6, 3.4) * Math.sqrt(k), x = s.x + f[0] * u - f[1] * c, z = s.z + f[1] * u + f[0] * c; if (this.depthAt(x, z) > 1) rafts.push({ x, z, r, long: r * this.between(1.5, 2.8), a: w + this.between(-0.25, 0.25), seed: this.rnd() * 99 }); }
    return { rafts, dir: f, got: new Set() };
  },
  _seaweed(dt, N, b, wx) {
    const flow = wx.flow || [0, 0], W = b.weed, S = b.spec, U = -b.v[2], sides = b.hull.sides, solid = N.on > 0.5; for (const q of N.rafts) { q.x += flow[0] * dt; q.z += flow[1] * dt; } N.x += flow[0] * dt; N.z += flow[1] * dt;
    const take = (part, i, x, s, much) => { if (!solid) return; const o = b.toWorld(x, 0, b.lcg - s); if (!this.raftAt(b.p[0] + o[0], b.p[2] + o[2]) || !W.take(part, i, much)) return; const name = W.where.find((t) => t.endsWith(part === 'prop' ? 'propeller' : part === 'rudder' ? 'rudder' : S.keel.kind === 'board' ? 'daggerboard' : 'keel') || t.startsWith('both')) || part; if (!N.got.has(part)) { N.got.add(part); this.say(`Weed on the ${name.replace(/^both /, '')}! It will drag until it is cleared.`, 1); } };
    if (U > 0.3) for (const sd of sides) { const i = sd > 0 ? 1 : 0; if (!S.keel.draftUp || b.boards[i] > 0.15) take('keel', i, sd * S.hull.c, S.keel.s, U * dt * 0.09); }      // about 11 m of it is as much as a blade will hold
    if (U > 0.3) for (const sd of b.rudderSides) take('rudder', sd > 0 ? 1 : 0, b.rudderX(sd), S.rudder.s, U * dt * 0.07);
    for (let i = 0; i < S.engine.n; i++) if (S.engine.kw > 1 && b.c.throttle[i] > 0.05) take('prop', i, S.engine.n === 1 ? 0 : (i ? 1 : -1) * S.engine.sep, S.mono ? 0 : 1, dt * 0.35 * b.c.throttle[i]);
    const along = N.dir[0] * (b.p[0] - N.x) + N.dir[1] * (b.p[2] - N.z), far = Math.hypot(b.p[0] - N.x, b.p[2] - N.z); if (along <= 88 && far < 260 && N.t < 170) return false;
    N.outcome = !N.got.size ? 'found a way through the weed' : W.any ? `came through with weed on ${W.list}` : 'picked up weed, and cleared it'; if (W.any) this.say(`Clear of the rafts, but there is weed on ${W.list}. The Sail page has ways to clear it.`, 1); return true;
  },
  /** The raft of weed over a place, if there is one. */
  raftAt(x, z) { const N = this.now; if (N?.kind !== 'seaweed') return null; return N.rafts.find((q) => { const dx = x - q.x, dz = z - q.z, s = Math.sin(q.a), c = -Math.cos(q.a); return ((dx * s + dz * c) / q.long) ** 2 + ((-dx * c + dz * s) / q.r) ** 2 < 1; }) || null; },

  // Ice: a few bergs, which are ground to her as rocks are, and growlers, awash and hard to see, which she can shove aside.
  _ice0(b, s, k, side) {
    const a = s.a * DEG, f = [Math.sin(a), -Math.cos(a)], bergs = [], put = (u, c, r, top) => { const x = s.x + f[0] * u - f[1] * c, z = s.z + f[1] * u + f[0] * c; if (this.depthAt(x, z) > 6 && Math.hypot(x - b.p[0], z - b.p[2]) > r + 60) bergs.push({ x, z, r, top, seed: this.rnd() * TAU }); };
    const by = (r) => half_(b) + 1.21 * r + this.between(6, 13); /* near enough to look at; the ledge is nearer */ put(10, side * by(13 * Math.sqrt(k)), 13 * Math.sqrt(k), 9 * k); if (k > 0.8) put(75, -side * by(18 * Math.sqrt(k)), 18 * Math.sqrt(k), 14 * k); if (k > 1.2) { put(150, side * 5, 15, 17); put(60, side * 95, 30, 24); }      // at its worst there is one right in her way
    const small = []; for (let i = 0; i < Math.round(12 * k); i++) { const u = this.between(-65, 170), c = i % 3 ? this.between(-45, 45) : this.between(-6, 6), r = this.between(0.6, 1.3) * Math.sqrt(k); small.push({ x: s.x + f[0] * u - f[1] * c, z: s.z + f[1] * u + f[0] * c, r, vx: 0, vz: 0, turn: this.rnd() * TAU, rest: 0, seed: this.rnd() * TAU }); }
    return { bergs, small, dir: f, struck: 0, rest: 0, long: k > 1.2 ? 215 : k > 0.8 ? 140 : 75 };
  },
  _ice(dt, N, b, wx) {
    const flow = wx.flow || [0, 0], go = b.toWorld(...b.v), half = half_(b), L = b.spec.lwl; for (const q of [N, ...N.bergs]) { q.x += flow[0] * dt; q.z += flow[1] * dt; } N.rest = Math.max(0, N.rest - dt); let near = 1e9, by = null;
    for (const q of N.bergs) { const d = Math.hypot(q.x - b.p[0], q.z - b.p[2]) - q.r; if (d < near) { near = d; by = q; } }
    if (by && b.touch.t > 0.97 && N.rest <= 0 && near < SKIRT + L) { const V = Math.hypot(go[0], go[2]), first = !N.struck; N.rest = 8; N.struck++; if (V > 0.6 || first) this.trial.hits++; const a = Math.atan2(b.p[0] - by.x, b.p[2] - by.z), x = by.x + Math.sin(a) * by.r, z = by.z + Math.cos(a) * by.r; if (V > 0.6) this.events.push({ is: 'hit', x, z, size: 0.4 }); if (V > 1.2) this._hole(0.5 * V * N.k, 25); this.say(V > 1.2 ? 'She has struck the ice, and it has holed her! Plug it!' : 'She is on the ice. Back off, or bear away.', 2); }
    if (by && !N.calved && N.k > 0.8 && N.t > 9 && near < 75 && near > 25 && !N.over) { // a piece comes off it
      N.calved = true; const a = Math.atan2(b.p[0] - by.x, b.p[2] - by.z) + 0.5 * N.side, x = by.x + Math.sin(a) * by.r, z = by.z + Math.cos(a) * by.r; this._ring(x, z, 1.2 * N.k, { w: 10, far: 220, near: 25 }); this.events.push({ is: 'calve', x, z }, { is: 'splash', x, z, size: 1.4 }); for (let i = 0; i < 4; i++) { const o = a + this.between(-0.6, 0.6); N.small.push({ x: x + Math.sin(o) * this.between(3, 8), z: z + Math.cos(o) * this.between(3, 8), r: this.between(0.7, 1.4), vx: Math.sin(o) * 1.5, vz: Math.cos(o) * 1.5, turn: 0, rest: 0, seed: this.rnd() * TAU }); } this.say('It is breaking up! Mind the wave.', 1);
    }
    for (const q of N.small) { // growlers: a ton or more of ice, afloat. Each is a ball to be shouldered aside
      const drag = Math.max(0, 1 - 0.25 * dt); q.vx *= drag; q.vz *= drag; q.x += (q.vx + flow[0]) * dt; q.z += (q.vz + flow[1]) * dt; q.rest = Math.max(0, q.rest - dt); if (N.on < 0.5) continue;
      const on = b.toBody(q.x - b.p[0], 0, q.z - b.p[2]), s = b.lcg - on[2]; if (s < -q.r || s > L + q.r) continue;
      for (const sd of b.hull.sides) {
        const c = sd * b.spec.hull.c, w = b.hull.bMax * ease((L + 0.4 - s) / (0.45 * L)), x = on[0] - c, deep = w + q.r - Math.abs(x); if (deep <= 0) continue;      // w: half her beam there
        const to = Math.sign(x) || 1, bow = clamp((s - 0.55 * L) / (0.45 * L), 0, 1), n = b.toWorld(to * (1 - 0.8 * bow), 0, -0.8 * bow - 0.001), l = Math.hypot(n[0], n[2]) || 1, nx = n[0] / l, nz = n[2] / l, V = (go[0] - q.vx - flow[0]) * nx + (go[2] - q.vz - flow[1]) * nz, m = growlerMass(q.r), out = b.toWorld(to * Math.min(deep, 2.5 * dt), 0, 0); q.x += out[0]; q.z += out[2]; if (V <= 0) continue;
        const J = Math.min(1.2 * V / (1 / m + 1 / b.mass), 0.8 * b.mass); q.vx += (nx * J) / m; q.vz += (nz * J) / m; if (q.rest > 0 || V < 0.3) continue; q.rest = 4; N.bumps = (N.bumps || 0) + 1; this._knock(b, J, 0.25, [clamp(on[0], -half, half), -0.2, clamp(s, 0, L)], [-nx, 0, -nz]); this.events.push({ is: 'bump', x: q.x - nx * q.r, z: q.z - nz * q.r, size: 0.5 }); if (V > 2 && m > 1500) this._hole(0.12 * V * N.k, 20); this.say('A growler! It was awash, and nobody saw it.', 1);
      }
    }
    const along = N.dir[0] * (b.p[0] - N.x) + N.dir[1] * (b.p[2] - N.z), far = Math.hypot(b.p[0] - N.x, b.p[2] - N.z); if (along <= N.long + 25 && far < 420 && N.t < 170) return false;
    N.outcome = N.struck ? 'struck the ice and sailed on' : N.bumps ? 'came through the ice with a few knocks' : 'found a way through the ice'; return true;
  },
  /** Height of the bergs against the sea's surface: a wall above it, and under it a ledge that runs out and down. */
  iceBed(x, z) {
    const N = this.now; let h = -99; if (N?.kind !== 'ice') return h; const sunk = 1 - Math.min(1, N.on * 1.5);
    for (const q of N.bergs) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d > q.r * 1.25 + SKIRT) continue; const e = d - iceEdge(q, Math.atan2(dx, dz)); if (e < SKIRT) h = Math.max(h, (e > 0 ? -LEDGE * e : Math.min(q.top, -2 * e)) - sunk * (q.top + 12)); } return h;
  },
};
