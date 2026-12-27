// Who lives in the sea and what they do: fish, turtles, an octopus and jellyfish in the shallows, gulls over the wake, dolphins
// that ride the bow, manta rays, whale sharks, orcas, whales, and once in a blue moon a giant squid. No graphics (creatures.js draws them) and no effect on the boat.
// Sizes and manners follow the real animals roughly; how often you meet them is made up, and the squid is for fun:
// live ones stay hundreds of metres down.

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/** least: the depth they need, metres. long: their length. keep: how near the boat they come. fast: top speed, m/s. odds: how likely each is when something turns up.
 *  from: how far off they turn up. down: how deep they swim. turn: degrees a second. most: the deepest water they are found in. warm: only seen in warm seas, unless called.
 *  small: does not take turns with the big ones, so gulls may wheel over a whale. */
export const KINDS = {
  fish: { name: 'Fish', least: 1.6, long: 0.34 },
  dolphins: { name: 'Dolphins', least: 4, long: 2.6, n: [4, 8], fast: 11, keep: 1.2, stay: [90, 200], odds: 5, from: 60, down: 1.4, turn: 50 },
  orcas: { name: 'Orcas', least: 12, long: 6.6, n: [3, 5], fast: 7, keep: 16, stay: [90, 170], odds: 1.3, from: 90, down: 2.6, turn: 22 },
  whales: { name: 'A humpback', least: 22, long: 13.5, n: [1, 2], fast: 3.2, keep: 45, stay: [150, 260], odds: 2, from: 130, down: 6, turn: 9 },
  sperm: { name: 'A sperm whale', least: 30, long: 15, n: [1, 3], fast: 2.8, keep: 45, stay: [150, 260], odds: 1.2, from: 130, down: 6, turn: 8 },
  mantas: { name: 'Manta rays', least: 7, long: 3.7, n: [1, 3], fast: 5, keep: 3, stay: [80, 160], odds: 2, from: 35, down: 1.7, turn: 30, warm: true },
  sharks: { name: 'A whale shark', least: 12, long: 10, n: [1, 1], fast: 2.6, keep: 6, stay: [100, 200], odds: 1, from: 40, down: 2.2, turn: 12, warm: true },
  birds: { name: 'Sea birds', least: 1.6, long: 0.62, n: [4, 9], stay: [120, 300], odds: 4, from: 60, small: true },
  jellies: { name: 'Jellyfish', least: 2.5, long: 0.42, n: [24, 40], stay: [150, 300], odds: 2, from: 32, small: true },
  turtles: { name: 'Sea turtles', least: 2.5, long: 1.25, n: [1, 3], stay: [150, 300], odds: 2.5, from: 28, small: true, warm: true },
  octopus: { name: 'An octopus', least: 1.8, most: 10, long: 1.7, n: [1, 1], stay: [120, 240], odds: 2, from: 17, small: true },
  squid: { name: 'A giant squid', least: 30, long: 10, n: [1, 1], fast: 7, keep: 3.5, stay: [40, 75], odds: 0.12, from: 16, down: 13, turn: 40 },
};
const OFTEN = { off: Infinity, some: 300, lots: 75 };            // seconds between sightings, on average
const G = 9.81, SCHOOLS = 3, GULL = 10, whale = (kind) => kind === 'whales' || kind === 'sperm', big = (g) => g.kind !== 'fish' && !g.K.small;

/** Up from a depth D to `top` and down again, t from 0 to 1. A leap out of the water takes as long as gravity says. */
const arc = (t, D, top) => -D + (top + D) * Math.sin(Math.PI * t) ** 2;
const leapTime = (D, top) => 2 * Math.PI * Math.sqrt((top + D) / (2 * G));

/** "off the port bow": where a place lies from the boat. */
export function whereabouts(b, x, z) {
  const a = wrap(Math.atan2(x - b.p[0], -(z - b.p[2])) / DEG - b.heading), s = a > 0 ? 'starboard' : 'port', f = Math.abs(a);
  return f < 15 ? 'ahead' : f < 65 ? `off the ${s} bow` : f < 115 ? `on the ${s} beam` : f < 165 ? `off the ${s} quarter` : 'astern';
}

export class SeaLife {
  constructor(depthAt, rnd = Math.random) { this.depthAt = depthAt; this.rnd = rnd; this.often = 'some'; this.warm = true; this.events = []; this.reset(); }
  reset() { this.groups = []; this.events.length = 0; this.wait = null; this.t = 0; this.look = 0; }
  between(a, b) { return a + (b - a) * this.rnd(); }

  /** Bring some now. Returns why not, or null. */
  call(kind, boat) {
    const K = KINDS[kind]; if (kind === 'fish') { if (this.depthAt(boat.p[0], boat.p[2]) > 25) return 'The fish are over the shallows. Sail in towards the land.'; this.groups = this.groups.filter((g) => g.kind !== 'fish'); for (let i = 0; i < SCHOOLS; i++) this._school(boat, 22); return this.groups.some((g) => g.kind === 'fish') ? null : 'No room for fish here.'; }
    this.groups = this.groups.filter((g) => (K.small ? g.kind !== kind : !big(g))); const come = this._arrive(kind, boat); if (come) { come.asked = true; return null; }
    if (K.most && this.depthAt(boat.p[0], boat.p[2]) > K.most) return `${K.name} lives on the bottom, and you would not see it down there. Sail in to ${K.most} m or less.`;
    return `${K.name} need${/^An? /.test(K.name) ? 's' : ''} ${K.least} m of water or more. Sail out to sea first.`;
  }

  _arrive(kind, b) {
    const K = KINDS[kind], go = b.out?.cog ?? b.heading, way = b.out?.sog > 1.5 ? go : b.heading, far = K.from;
    for (const out of K.most ? [1, 2, 3.2, 4.4] : [1]) for (const most of K.most ? [6, K.most] : [Infinity]) for (const off of [20, -20, 45, -45, 75, -75, 120, -120, 180]) {      // what lives on the bottom is looked for further off too, the shallowest first: there it can be seen
      const a = (way + off + this.between(-12, 12)) * DEG, r = far * out * this.between(0.85, 1.2), x = b.p[0] + Math.sin(a) * r, z = b.p[2] - Math.cos(a) * r; if (this.depthAt(x, z) < K.least || this.depthAt((x + b.p[0]) / 2, (z + b.p[2]) / 2) < K.least * 0.6 || this.depthAt(x, z) > most) continue;
      const n = Math.round(this.between(...K.n)), side = Math.sign(off) || 1, g = { kind, K, x, z, hd: (way + this.between(-25, 25) + 360) % 360, v: (K.fast || 0) * 0.4, side, t: 0, stay: this.between(...K.stay), seen: false, a: [] };
      if (kind === 'jellies') g.look = Math.floor(this.rnd() * 3); for (let i = 0; i < n; i++) g.a.push(K.small ? this[`_${kind}1`](g) : this._one(g, i, n)); this.groups.push(g); return g;
    }
    return null;
  }
  _one(g, i, n) {
    const s = g.K.long, f = g.hd * DEG, out = (i - (n - 1) / 2) * s * 0.75, back = this.between(-1, 1) * s, size = g.kind === 'squid' ? 1 : this.between(0.84, 1.1) * (whale(g.kind) && i ? 0.72 : 1), D = g.K.down;
    return { x: g.x + Math.cos(f) * out - Math.sin(f) * back, z: g.z + Math.sin(f) * out + Math.cos(f) * back, y: -D, D, hd: g.hd, v: g.v, vx: 0, vz: 0, pitch: 0, roll: 0, phase: this.rnd() * 6, amp: 0, arch: 0, size, i, out, back, act: null, next: this.between(1, 4) + i * 0.6, breaths: 2 + Math.floor(this.rnd() * 3), slot: i };
  }
  _school(b, far = 55) {
    for (let k = 0; k < 8; k++) {
      const a = (b.heading + this.between(-100, 100)) * DEG, r = far * this.between(0.4, 1.2), x = b.p[0] + Math.sin(a) * r, z = b.p[2] - Math.cos(a) * r, d = this.depthAt(x, z); if (d < KINDS.fish.least || d > 25) continue;
      const g = { kind: 'fish', K: KINDS.fish, x, z, y: -Math.min(d * 0.55, 3), hd: this.rnd() * 360, v: 0.6, t: this.rnd() * 99, look: Math.floor(this.rnd() * 4), a: [], flee: 0 }, n = Math.round(this.between(22, 42)), R = this.between(1.1, 2.4), L = this.between(0.7, 1.5);
      for (let i = 0; i < n; i++) { const r2 = R * Math.sqrt(this.rnd()); g.a.push({ r: r2, th: this.rnd() * 6.28, up: this.between(-0.32, 0.32) * R, w: 0.5 / (0.6 + r2), size: L * this.between(0.8, 1.2), phase: this.rnd() * 6, amp: 0.05, arch: 0, pitch: 0, roll: 0, x, y: g.y, z, hd: 0 }); }
      this.groups.push(g); return g;
    }
    return null;
  }

  step(dt, b, wx, night = false) {
    this.t += dt; const mean = OFTEN[this.often]; if (this.events.length > 40) this.events.length = 0;
    if (mean === Infinity) { if (this.groups.length) this.groups = []; return; }
    this.wait ??= -Math.log(1 - 0.95 * this.rnd()) * mean; this.wait -= dt;
    if (this.wait <= 0) { this.wait = null; {
      const busy = this.groups.some(big), about = new Set(this.groups.map((g) => g.kind)), d = this.depthAt(b.p[0], b.p[2]), pick = Object.entries(KINDS).filter(([k, K]) => K.odds && d >= K.least && d <= (K.most ?? Infinity) * 1.5 && (K.small ? !about.has(k) : !busy) && !(K.warm && !this.warm) && !(k === 'birds' && night)).map(([k, K]) => [k, K.odds * (k === 'squid' && night ? 4 : 1)]); let q = this.rnd() * pick.reduce((s, p) => s + p[1], 0); for (const [k, o] of pick) if ((q -= o) <= 0) { this._arrive(k, b); break; }
    } }
    if ((this.look -= dt) <= 0) { this.look = 2; if (this.depthAt(b.p[0], b.p[2]) < 28) for (let n = this.groups.filter((g) => g.kind === 'fish').length; n < SCHOOLS; n++) this._school(b); }
    const flow = wx.flow || [0, 0], bow = b.toWorld(0, 0, (b.lcg ?? 0) - b.spec.lwl), f = [Math.sin(b.heading * DEG), -Math.cos(b.heading * DEG)], vel = b.toWorld(...b.v), boat = { x: b.p[0], z: b.p[2], bow: [b.p[0] + bow[0], b.p[2] + bow[2]], f, r: [-f[1], f[0]], go: [vel[0], vel[2]], v: Math.hypot(vel[0], vel[2]), half: (b.spec.mono ? b.hull.bMax : b.spec.hull.c + b.hull.bMax), L: b.spec.lwl, draft: b.draftNow || 1 };
    for (const g of this.groups) { g.t += dt; if (g.kind === 'fish') this._fish(g, dt, boat, flow); else if (g.K.small) this[`_${g.kind}`](g, dt, boat, flow, b); else this._pod(g, dt, boat, flow, b, wx); }
    this.groups = this.groups.filter((g) => { const far = Math.hypot(g.x - b.p[0], g.z - b.p[2]); return g.kind === 'fish' ? far < 95 : g.kind === 'jellies' || g.kind === 'octopus' || g.kind === 'turtles' ? far < 95 && !(g.gone && far > 40) && !g.sunk : far < 420 && !(g.gone && far > 130) && !g.sunk; });
  }

  /** A step for an animal or a school that needs `need` metres of water: round the shallows or back to deeper water, never further up a beach. Returns the velocity it may have. */
  _wet(x, z, vx, vz, need, dt) {
    const look = 0.4, ahead = this.depthAt(x + vx * look, z + vz * look), here = this.depthAt(x, z); if (Math.min(ahead, here) >= need) return [vx, vz];
    const e = 2, gx = this.depthAt(x + e, z) - this.depthAt(x - e, z), gz = this.depthAt(x, z + e) - this.depthAt(x, z - e), l = Math.hypot(gx, gz) || 1, ux = gx / l, uz = gz / l, out = vx * ux + vz * uz, least = here < need ? 1.5 : 0;      // u: towards deeper water
    if (out < least) { vx += ux * (least - out); vz += uz * (least - out); }
    const then = this.depthAt(x + vx * dt, z + vz * dt); return then >= need || then >= here ? [vx, vz] : [0, 0];
  }

  _fish(g, dt, B, flow) {
    const dx = g.x - B.x, dz = g.z - B.z, far = Math.hypot(dx, dz), near = B.L * 0.5 + 4; g.flee = Math.max(g.flee - dt * 0.5, far < near && B.v > 0.4 ? 1 : 0);
    if (g.flee > 0.5) g.hd += wrap(Math.atan2(dx, -dz) / DEG - g.hd) * Math.min(1, dt * 3); else g.hd += Math.sin(g.t * 0.23 + g.look) * 14 * dt;
    const v = 0.5 + 3 * g.flee, s = Math.sin(g.hd * DEG), c = -Math.cos(g.hd * DEG), d = this.depthAt(g.x + s * 8, g.z + c * 8); if (d < 2 || d > 26) g.hd += 70 * dt;
    const [mx, mz] = this._wet(g.x, g.z, s * v + flow[0], c * v + flow[1], KINDS.fish.least, dt); g.x += mx * dt; g.z += mz * dt; const here = this.depthAt(g.x, g.z), want = -clamp(here * 0.55, 0.9, 3 + 2 * g.flee); g.y += (want - g.y) * Math.min(1, dt);
    for (const a of g.a) { // each goes round the middle of the school, which makes it mill about
      a.th += a.w * dt * (1 + g.flee * 2); const co = Math.cos(a.th), si = Math.sin(a.th), r = a.r * (1 + 0.5 * g.flee); a.near ??= 1; const deep = this.depthAt(g.x + co * r, g.z + si * r); a.near += ((deep < 1 ? 0.2 : 1) - a.near) * Math.min(1, dt * 4);      // those on the side of the beach keep in to the middle
      a.x = g.x + co * r * a.near; a.z = g.z + si * r * a.near; a.y = Math.min(-0.25, Math.max(g.y + a.up + 0.12 * Math.sin(g.t + a.phase), 0.15 - this.depthAt(a.x, a.z)));
      const tx = -si * a.w * r + s * v, tz = co * a.w * r + c * v; a.hd = Math.atan2(tx, -tz) / DEG; a.phase += dt * (7 + 9 * g.flee);
    }
  }

  _pod(g, dt, B, flow, b, wx) {
    const K = g.K; g.dry = b.aground ? (g.dry || 0) + dt : 0; if (g.t > g.stay || g.dry > 4) g.gone = true; const dx = g.x - B.x, dz = g.z - B.z, far = Math.hypot(dx, dz), ride = g.kind === 'dolphins' && !g.gone && B.v > 1.6 && B.v < 10.5 && this.depthAt(...B.bow) > K.least && this.depthAt(B.bow[0] + B.go[0] * 3, B.bow[1] + B.go[1] * 3) > K.least;
    // where the whole pod is heading: alongside, in a lane off one side, or away
    if (!ride) {
      const lane = K.keep + B.half + (g.kind === 'dolphins' ? 8 : 0), tx = B.x + B.r[0] * g.side * lane + B.f[0] * (g.kind === 'squid' ? -1 : 6) + B.go[0] * 3 - g.x, tz = B.z + B.r[1] * g.side * lane + B.f[1] * (g.kind === 'squid' ? -1 : 6) + B.go[1] * 3 - g.z, off = Math.hypot(tx, tz); let want;
      if (g.gone || far < K.keep * 0.8) want = Math.atan2(dx, -dz) / DEG; else if (off > 12) want = Math.atan2(tx, -tz) / DEG; else want = B.v > 0.8 ? Math.atan2(B.go[0], -B.go[1]) / DEG : g.hd + 30;
      for (const o of [0, 35, -35, 70, -70, 110, -110, 160]) { const h = (want + o) * DEG, r = 12 + K.long * 2; if (this.depthAt(g.x + Math.sin(h) * r, g.z - Math.cos(h) * r) > K.least * 0.8) { want += o; break; } }      // round the shallows
      const turn = K.turn; g.hd += clamp(wrap(want - g.hd), -turn * dt, turn * dt);
      const v = g.gone ? K.fast * 0.5 : clamp(B.v + (off - 10) * 0.12, K.fast * 0.25, K.fast * 0.8); g.v += clamp(v - g.v, -0.6 * dt, 0.6 * dt);
      const x1 = g.x + (Math.sin(g.hd * DEG) * g.v + flow[0]) * dt, z1 = g.z + (-Math.cos(g.hd * DEG) * g.v + flow[1]) * dt; const then = this.depthAt(x1, z1); if (then > K.least * 0.5 || then > this.depthAt(g.x, g.z)) { g.x = x1; g.z = z1; } else g.hd += 60 * dt;
    } else { g.x = B.bow[0]; g.z = B.bow[1]; g.hd = Math.atan2(B.go[0], -B.go[1]) / DEG; }
    const h = g.hd * DEG, F = [Math.sin(h), -Math.cos(h)], R = [-F[1], F[0]];
    for (const a of g.a) {
      let tx, tz, ux, uz;
      if (ride) { // a place by the bows, which they swap now and then, round the front and not under her
        if (this.rnd() < dt * 0.04) { const to = Math.floor(this.rnd() * 8); if (!g.a.some((o) => o.slot === to) && (a.slot % 2 === to % 2 || (a.slot < 2 && to < 2))) a.slot = to; } const sd = a.slot % 2 ? 1 : -1, row = a.slot >> 1, lat = sd * (row ? B.half + 0.9 + row * 0.8 : 0.9) + 0.5 * Math.sin(g.t * 0.5 + a.i * 2), on = row ? 0.5 - row * 1.8 : 3.2 + 0.6 * Math.sin(g.t * 0.37 + a.i);
        tx = B.bow[0] + B.r[0] * lat + B.f[0] * on; tz = B.bow[1] + B.r[1] * lat + B.f[1] * on; ux = B.go[0]; uz = B.go[1];
      } else { tx = g.x + R[0] * a.out * 1.3 + F[0] * a.back + Math.sin(g.t * 0.2 + a.i) * R[0]; tz = g.z + R[1] * a.out * 1.3 + F[1] * a.back + Math.sin(g.t * 0.2 + a.i) * R[1]; ux = F[0] * g.v + flow[0]; uz = F[1] * g.v + flow[1]; }
      let vx = ux + (tx - a.x) * 0.5, vz = uz + (tz - a.z) * 0.5, v = Math.hypot(vx, vz); const most = K.fast * (a.act?.leap ? 0.8 : 1); if (v > most) { vx *= most / v; vz *= most / v; }
      const qx = a.x - B.x, qz = a.z - B.z, on = qx * B.f[0] + qz * B.f[1], ac = qx * B.r[0] + qz * B.r[1], clear = B.half + 0.35 * K.long * (g.kind === 'dolphins' ? 0.6 : 1) + 0.4;            // never through the hull
      if (Math.abs(on) < B.L * 0.62 && Math.abs(ac) < clear) { const push = (clear - Math.abs(ac)) * 2.5 * (Math.sign(ac) || 1); vx += B.r[0] * push; vz += B.r[1] * push; }
      const k = Math.min(1, dt * (whale(g.kind) ? 0.5 : 1.6)); a.vx += (vx - a.vx) * k; a.vz += (vz - a.vz) * k; [a.vx, a.vz] = this._wet(a.x, a.z, a.vx, a.vz, K.least * 0.5, dt); a.x += a.vx * dt; a.z += a.vz * dt; a.v = Math.hypot(a.vx - flow[0], a.vz - flow[1]);
      if (a.v > 0.4) a.hd += clamp(wrap(Math.atan2(a.vx - flow[0], -(a.vz - flow[1])) / DEG - a.hd), -160 * dt, 160 * dt);
      const was = a.y; this[`_${g.kind}`](g, a, dt, far); const floor = 0.35 * K.long * 0.5 - this.depthAt(a.x, a.z); if (a.y < floor) a.y = Math.min(floor, -0.5);
      if (was > 0.3 * a.size && a.y <= 0.3 * a.size) this._event(g, 'splash', a, a.act?.breach ? 1 : g.kind === 'mantas' ? 0.45 : K.long / 14);
      else if (a.blow) { a.blow = false; this._event(g, 'blow', a, g.kind === 'sperm' ? 0.8 : K.long / 13.5); }
      a.beat = (whale(g.kind) || g.kind === 'sharks' ? 1 : g.kind === 'mantas' ? 1.6 : g.kind === 'orcas' ? 2.2 : 3.2) + a.v * (g.kind === 'dolphins' ? 1.1 : 0.5); a.phase += a.beat * dt; if (g.kind === 'mantas') a.amp = 0.6; else if (g.kind === 'sharks') a.amp = 0.75; else if (g.kind !== 'squid') a.amp = K.long * 0.085 * (a.act?.leap ? 0.4 : 1);
    }
  }
  _event(g, is, a, size) { const n = { is, kind: g.kind, x: a.x, z: a.z, hd: a.hd, v: a.v, size: size * a.size }; if (!g.seen) { g.seen = n.first = true; } this.events.push(n); }
  _tilt(a, dt, want, quick = 4) { a.pitch += (want - a.pitch) * Math.min(1, dt * quick); }

  _roll(a, dt, act, gap) { // the common stroke: up for a breath, or right out of the water
    a.next -= dt; if (!a.act) { if (a.next <= 0) { a.act = act(); a.act.t = 0; } else { a.y += (-a.D - a.y) * Math.min(1, dt * 1.5); this._tilt(a, dt, 0); a.arch *= 1 - Math.min(1, dt * 3); return; } }
    const A = a.act, y0 = a.y; A.t += dt / A.T; a.y = arc(Math.min(1, A.t), A.D, A.top); this._tilt(a, dt, clamp(Math.atan2((a.y - y0) / dt, Math.max(1.5, a.v)), -1.1, 1.1), 9); a.arch = 0.05 * Math.sin(Math.PI * Math.min(1, A.t)) * (A.leap ? 2 : 1);
    if (!A.blew && A.t > 0.4) { A.blew = true; a.blow = true; } if (A.t >= 1) { a.act = null; a.next = gap(); }
  }
  _dolphins(g, a, dt) {
    this._roll(a, dt, () => { const leap = a.v > 3 && this.rnd() < 0.3, D = -a.y, top = leap ? this.between(0.9, 2) : 0.02; return { leap, D, top, T: leap ? leapTime(D, top) : 1.5 }; }, () => this.between(2.5, 8));
  }
  _orcas(g, a, dt) {
    if (a.next > 3 && g.a[0].act && !a.act && a !== g.a[0]) a.next = 0.4 + a.i * 0.7;                                        // they come up one after another
    this._roll(a, dt, () => ({ D: -a.y, top: -0.12, T: 3.6 }), () => (a === g.a[0] ? this.between(11, 18) : 40));
  }
  _whales(g, a, dt, far) {
    const A = a.act, shy = far < g.K.keep * 0.7; a.next -= dt; a.arch *= 1 - Math.min(1, dt);
    if (!A) { // under: cruising just down between breaths, or a long way down
      const D = a.deep ? 15 : shy ? 9 : 4; a.y += clamp(-D - a.y, -1.6 * dt, 1.6 * dt); this._tilt(a, dt, 0, 0.8); a.roll += (0 - a.roll) * Math.min(1, dt);
      if (a.next > 0) return; if (shy) { a.next = 8; return; }
      if (a.deep) { a.deep = false; a.breaths = 3 + Math.floor(this.rnd() * 3); if (far > 55 && far < 220 && this.rnd() < (g.kind === 'sperm' ? 0.15 : 0.35)) { a.act = { breach: true, t: 0, D: -a.y, top: 2.6, T: leapTime(-a.y, 2.6) }; return; } }
      a.act = a.breaths-- > 0 ? { t: 0, D: -a.y, top: -0.55, T: 8 } : { fluke: true, t: 0, y: a.y, T: 13 }; return;
    }
    A.t += dt / A.T; const t = Math.min(1, A.t);
    if (A.breach) { a.y = arc(t, A.D, A.top); this._tilt(a, dt, t < 0.5 ? 1.15 : t < 0.62 ? 0.5 : -0.1, t < 0.5 ? 3 : 2.4); a.roll = 1.5 * ease((t - 0.42) / 0.25) * (1 - ease((t - 0.75) / 0.25)); if (A.t >= 1) { a.act = null; a.next = 12; } return; }
    if (A.fluke) { // the last breath: the back arches, the tail lifts clear and she goes down steeply
      a.y = t < 0.3 ? A.y + (-0.6 - A.y) * ease(t / 0.3) : -0.6 - 2.7 * ease((t - 0.3) / 0.3) - 11 * ease((t - 0.62) / 0.38); this._tilt(a, dt, t < 0.3 ? 0.12 : t < 0.8 ? -0.95 : -0.3, 1.1); a.arch = 0.05 * ease((t - 0.2) / 0.2) * (1 - ease((t - 0.5) / 0.2));
      if (!A.blew && t > 0.24) { A.blew = true; a.blow = true; } if (A.t >= 1) { a.act = null; a.deep = true; a.next = this.between(35, 70); if (g.gone) g.sunk = a === g.a[0]; } return;
    }
    a.y = arc(t, A.D, A.top * a.size); this._tilt(a, dt, t < 0.45 ? 0.16 : t < 0.8 ? -0.14 : 0, 1.2); if (!A.blew && t > 0.38) { A.blew = true; a.blow = true; } if (A.t >= 1) { a.act = null; a.next = this.between(6, 11); }
  }
  _sperm(g, a, dt, far) { this._whales(g, a, dt, far); }
  _mantas(g, a, dt, far) { // flying along just down, up now and then so that the wing tips cut the surface, and once in a while right out
    const hd = a.was ?? a.hd; a.was = a.hd; a.roll += (clamp((wrap(a.hd - hd) / dt) * -0.02, -0.5, 0.5) + 0.08 * Math.sin(g.t * 0.6 + a.i * 2) - a.roll) * Math.min(1, dt * 2);
    this._roll(a, dt, () => { const leap = a.v > 1 && this.rnd() < 0.16, D = -a.y, top = leap ? this.between(0.8, 1.5) : -0.25; return { leap, D, top, T: leap ? leapTime(D, top) : 6 }; }, () => this.between(4, 11)); a.blow = false;
    if (!g.seen && far < 40) this._event(g, 'rise', a, 0);
  }
  _sharks(g, a, dt, far) { // so slow, and so near the surface, that the fin comes out
    const want = g.gone ? -14 : -1.75 + 0.6 * Math.sin(g.t * 0.16 + a.phase * 0.02), y0 = a.y; a.y += clamp(want - a.y, -0.4 * dt, 0.4 * dt); this._tilt(a, dt, clamp(((a.y - y0) / dt) * 0.3, -0.15, 0.15), 0.8);
    if (!g.seen && far < 45) this._event(g, 'rise', a, 0); if (g.gone && a.y < -8.5) g.sunk = true;
  }

  // Gulls. Each goes round a spot that hangs over the wake, gliding and flapping by turns, and drops to the water for something now and then.
  _birds1(g) { const r = this.between(7, 17), th = this.rnd() * 6.28; return { x: g.x + Math.cos(th) * r, z: g.z + Math.sin(th) * r, y: this.between(6, 14), r, th, way: this.rnd() < 0.5 ? -1 : 1, high: this.between(4.5, 13), vx: 0, vz: 0, vy: 0, hd: g.hd, v: GULL, size: this.between(0.85, 1.12), phase: this.rnd() * 6, amp: 0.1, arch: 0, pitch: 0, roll: 0, dip: this.between(5, 25), cry: this.between(1, 14) }; }
  _birds(g, dt, B) {
    if (g.t > g.stay) g.gone = true; const dx = g.x - B.x, dz = g.z - B.z, far = Math.hypot(dx, dz) || 1, tx = B.x - B.f[0] * (B.L * 0.5 + 9) + B.r[0] * g.side * (B.half + 7) - g.x, tz = B.z - B.f[1] * (B.L * 0.5 + 9) + B.r[1] * g.side * (B.half + 7) - g.z;
    let vx = g.gone ? (dx / far) * 7 : B.go[0] + tx * 0.25, vz = g.gone ? (dz / far) * 7 : B.go[1] + tz * 0.25; const q = Math.hypot(vx, vz); if (q > 9) { vx *= 9 / q; vz *= 9 / q; } g.x += vx * dt; g.z += vz * dt;
    if (!g.seen && far < 55) this._event(g, 'rise', g.a[0], 0);
    for (const a of g.a) {
      a.th += ((a.way * (GULL - 2)) / a.r) * dt; a.dip -= dt; if (a.dip < -4.5) a.dip = this.between(12, 40);
      const floor = Math.max(0, -this.depthAt(a.x, a.z)), down = a.dip < 0 && !g.gone && !floor, hx = g.x + Math.cos(a.th) * a.r - a.x, hz = g.z + Math.sin(a.th) * a.r - a.z;
      let wx = vx - Math.sin(a.th) * a.way * (GULL - 2) + hx * 0.6, wz = vz + Math.cos(a.th) * a.way * (GULL - 2) + hz * 0.6; const w = Math.hypot(wx, wz) || 1, want = clamp(w, 5, 14); wx *= want / w; wz *= want / w;
      const px = a.x - B.x, pz = a.z - B.z, on = px * B.f[0] + pz * B.f[1], ac = px * B.r[0] + pz * B.r[1], clear = B.half + 7.5 - Math.abs(ac);
      if (clear > 0 && Math.abs(on) < B.L * 0.75 + 12) { const s = Math.sign(ac) || 1, out = ((wx - B.go[0]) * B.r[0] + (wz - B.go[1]) * B.r[1]) * s, more = Math.max(0, 9 * Math.min(1, clear / 3) - out); wx += B.r[0] * s * more; wz += B.r[1] * s * more; }      // round the rig, never through it
      const k = Math.min(1, dt * (clear > 0 ? 5 : 2.2)); a.vx += (wx - a.vx) * k; a.vz += (wz - a.vz) * k; const v = Math.hypot(a.vx, a.vz); if (v > 14) { a.vx *= 14 / v; a.vz *= 14 / v; } a.x += a.vx * dt; a.z += a.vz * dt; a.v = Math.min(v, 14);
      const high = down ? 0.12 : floor + a.high + (g.gone ? 12 : 0) + 1.2 * Math.sin(g.t * 0.5 + a.r), rise = clamp((high - a.y) * 0.9, -4.5, 2.6); a.vy += (rise - a.vy) * Math.min(1, dt * 2.5); a.y = Math.max(floor + 0.1, a.y + a.vy * dt);
      if (down && !a.wet && a.y < 0.35) { a.wet = true; a.dip = Math.min(a.dip, -3.6); this._event(g, 'splash', a, 0.05); } if (!down) a.wet = false;
      const hd = Math.atan2(a.vx, -a.vz) / DEG, bend = clamp(wrap(hd - a.hd) / dt, -120, 120); a.hd += clamp(wrap(hd - a.hd), -240 * dt, 240 * dt); a.roll += (clamp(-bend * 0.011, -0.95, 0.95) - a.roll) * Math.min(1, dt * 3); a.pitch += (clamp(Math.atan2(a.vy, v), -0.5, 0.4) - a.pitch) * Math.min(1, dt * 4);
      const flap = a.vy > 0.5 ? 1 : a.vy < -0.8 ? 0 : clamp(3 * Math.sin(g.t * 0.55 + a.r * 3), 0, 1); a.amp += (0.03 + 0.33 * flap - a.amp) * Math.min(1, dt * 4); a.phase += dt * (3 + 15 * flap);
      if ((a.cry -= dt) <= 0) { a.cry = this.between(9, 30); if (far < 90) this._event(g, 'cry', a, 1); }
    }
  }

  // Jellyfish: a bloom that goes where the water goes. They are pressed down under a hull that comes over them.
  _jellies1(g) { const r = 13 * Math.sqrt(this.rnd()), th = this.rnd() * 6.28, down = this.between(0.5, 2.8), ox = Math.cos(th) * r, oz = Math.sin(th) * r; return { ox, oz, down, x: g.x + ox, z: g.z + oz, y: -down, hd: this.rnd() * 360, v: 0, full: this.between(0.6, 1.35), size: 1, near: 1, phase: this.rnd() * 6, beat: this.between(1.7, 2.6), amp: 0.13, arch: 0, pitch: this.between(-0.35, 0.35), roll: this.between(-0.35, 0.35) }; }
  _jellies(g, dt, B, flow, b) {
    if (g.t > g.stay) g.gone = true; g.fade = clamp((g.fade ?? 1) + (g.gone ? -0.12 : 0) * dt, 0, 1); if (g.fade < 0.02) { g.sunk = true; return; }
    const [vx, vz] = this._wet(g.x, g.z, flow[0], flow[1], g.K.least * 0.6, dt); g.x += vx * dt; g.z += vz * dt; if (!g.seen && Math.hypot(g.x - B.x, g.z - B.z) < 24) this._event(g, 'rise', g.a[0], 0);
    for (const a of g.a) {
      const deep = this.depthAt(g.x + a.ox, g.z + a.oz); a.near += ((deep < 1.2 ? 0 : 1) - a.near) * Math.min(1, dt * 3); a.x = g.x + a.ox * a.near; a.z = g.z + a.oz * a.near;
      const px = a.x - B.x, pz = a.z - B.z, on = px * B.f[0] + pz * B.f[1], under = Math.abs(px * B.r[0] + pz * B.r[1]) < B.half + 0.6 && on > -B.L * 0.65 && on < B.L * 0.65 + B.v * 1.5, bed = 0.5 - this.depthAt(a.x, a.z), want = Math.min(-0.35, Math.max(bed, (under ? -Math.max(a.down, (b.draftNow || 1) + 0.6) : -a.down) - (1 - g.fade) * 3 + 0.2 * Math.sin(g.t * 0.3 + a.beat * 9)));
      a.y += clamp(want - a.y, -1.6 * dt, 0.3 * dt); if (a.y < bed) a.y = Math.min(bed, -0.35); a.phase += a.beat * dt; a.size = a.full * g.fade;
    }
  }

  // Sea turtles: rowing along slowly, up for a breath with the head out, resting there a moment, and down out of the way when a hull comes near.
  _turtles1(g) { const r = this.between(1, 5), th = this.rnd() * 6.28, down = this.between(1, 1.9); return { x: g.x + Math.cos(th) * r, z: g.z + Math.sin(th) * r, y: -down, down, hd: g.hd + this.between(-40, 40), v: 0.6, vx: 0, vz: 0, size: this.between(0.8, 1.1), phase: this.rnd() * 6, amp: 0.2, arch: 0, pitch: 0, roll: 0, up: 0, next: this.between(2, 12), turn: this.rnd() * 6 }; }
  _turtles(g, dt, B, flow) {
    if (g.t > g.stay) g.gone = true; let near = 1e9;
    for (const a of g.a) {
      const dx = a.x - B.x, dz = a.z - B.z, far = Math.hypot(dx, dz), on = dx * B.f[0] + dz * B.f[1], ac = Math.abs(dx * B.r[0] + dz * B.r[1]), shy = ac < B.half + 2.5 && on > -B.L * 0.6 && on < B.L * 0.6 + 2 + B.v * 3; near = Math.min(near, far);
      if (shy) { a.up = 0; a.next = Math.max(a.next, 4); } else if (a.up > 0) { if ((a.up -= dt) <= 0) a.next = this.between(14, 30); } else if ((a.next -= dt) <= 0 && !g.gone) a.up = this.between(6, 10);
      const flee = shy || g.gone ? 1 : 0, rest = a.up > 0 && a.y > -0.35; if (flee) a.hd += clamp(wrap(Math.atan2(dx, -dz) / DEG - a.hd), -60 * dt, 60 * dt); else a.hd += 9 * Math.sin(g.t * 0.17 + a.turn) * dt;
      const ahead = this.depthAt(a.x + Math.sin(a.hd * DEG) * 6, a.z - Math.cos(a.hd * DEG) * 6); if (ahead < g.K.least) a.hd += 50 * dt;
      const v = flee ? 1.9 : rest ? 0.25 : 0.65; a.v += (v - a.v) * Math.min(1, dt * 1.5); const [vx, vz] = this._wet(a.x, a.z, Math.sin(a.hd * DEG) * a.v + flow[0], -Math.cos(a.hd * DEG) * a.v + flow[1], g.K.least * 0.6, dt); a.x += vx * dt; a.z += vz * dt;
      const bed = 0.35 - this.depthAt(a.x, a.z), want = Math.min(-0.13, Math.max(bed, shy ? -(B.draft + 1.2) : a.up > 0 ? -0.13 : -a.down - (g.gone ? 2 : 0))), y0 = a.y; a.y += clamp(want - a.y, (shy ? -1.3 : -0.45) * dt, 0.4 * dt); if (a.y < bed) a.y = Math.min(bed, -0.13);
      this._tilt(a, dt, rest ? 0.14 : clamp((a.y - y0) / dt / Math.max(0.6, a.v), -0.6, 0.45), 1.5); a.roll = 0.07 * Math.sin(g.t * 0.6 + a.turn); a.amp += ((rest ? 0.05 : 0.2 + 0.08 * flee) - a.amp) * Math.min(1, dt * 2); a.phase += dt * (rest ? 1 : 1.9 + 3 * flee);
    }
    const n = g.a.length; g.x = g.a.reduce((s, a) => s + a.x / n, 0); g.z = g.a.reduce((s, a) => s + a.z / n, 0); if (!g.seen && near < (g.asked ? 99 : 20)) this._event(g, 'rise', g.a[0], 0);
  }

  // An octopus on the bottom: creeping about the colour of the sand, until a hull comes over. Then it goes red and jets off, arms trailing.
  _octopus1(g) { return { x: g.x, z: g.z, y: 0.12 - this.depthAt(g.x, g.z), hd: g.hd, v: 0, size: this.between(0.9, 1.25), phase: this.rnd() * 6, amp: 0.05, arch: 0, pitch: 0, roll: 0, fold: 0, red: 0, jet: 0 }; }
  _octopus(g, dt, B) {
    if (g.t > g.stay) g.gone = true; const a = g.a[0], dx = a.x - B.x, dz = a.z - B.z, far = Math.hypot(dx, dz); if (!g.seen && far < (g.asked ? 99 : 16)) this._event(g, 'rise', a, 0);
    if (a.jet <= 0 && ((far < B.L * 0.5 + 3 && B.v > 0.5) || g.gone)) a.jet = 3.5; a.jet = Math.max(0, a.jet - dt); const go = a.jet > 0.6 ? 1 : 0;
    a.fold += (go - a.fold) * Math.min(1, dt * (go ? 5 : 1.8)); a.red += (go - a.red) * Math.min(1, dt * (go ? 4 : 0.35));
    if (go) a.hd += clamp(wrap(Math.atan2(dx, -dz) / DEG - a.hd), -200 * dt, 200 * dt); else a.hd += 25 * Math.sin(g.t * 0.31) * dt;
    const v = go ? 2.6 : 0.12 * (0.5 + 0.5 * Math.sin(g.t * 0.9)); a.v += (v - a.v) * Math.min(1, dt * 3); let vx = Math.sin(a.hd * DEG) * a.v, vz = -Math.cos(a.hd * DEG) * a.v; if (this.depthAt(a.x + vx * 2, a.z + vz * 2) > g.K.most) vx = vz = 0;
    [vx, vz] = this._wet(a.x, a.z, vx, vz, g.K.least * 0.7, dt); g.x = a.x += vx * dt; g.z = a.z += vz * dt; const bed = -this.depthAt(a.x, a.z), want = Math.min(-0.4, bed + 0.12 + 0.9 * a.fold); a.y += clamp(want - a.y, -0.8 * dt, 1.5 * dt); a.y = Math.max(a.y, Math.min(-0.4, bed + 0.1));
    a.phase += dt * (1.6 + 5 * a.fold); a.amp = 0.05 + 0.05 * a.fold; const s = 0.1 * Math.sin(g.t * 0.7); a.hue = [1.1 + s + 0.6 * a.red, 1.1 + s - 0.4 * a.red, 1.1 - 0.5 * a.red];
  }
  _squid(g, a, dt, far) {
    const want = g.gone ? -16 : far < 24 ? -1.5 + 0.5 * Math.sin(g.t * 0.35) : -9; a.y += clamp(want - a.y, -1.1 * dt, 1.1 * dt); this._tilt(a, dt, g.gone ? 0.5 : 0.06 * Math.sin(g.t * 0.6), 0.8); a.amp = 0.55; a.roll = 0.12 * Math.sin(g.t * 0.5);
    if (!g.seen && a.y > -3) this._event(g, 'rise', a, 0); if (g.gone && a.y < -13) g.sunk = true;
  }
}
