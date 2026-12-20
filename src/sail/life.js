// Who lives in the sea and what they do: fish over the shallows, dolphins that ride the bow, orcas, whales, and
// once in a blue moon a giant squid. No graphics (creatures.js draws them) and no effect on the boat.
// Sizes and manners follow the real animals roughly; how often you meet them is made up, and the squid is for fun:
// live ones stay hundreds of metres down.

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/** least: the depth they need, metres. long: their length. keep: how near the boat they come. fast: top speed, m/s. odds: how likely each is when something turns up. */
export const KINDS = {
  fish: { name: 'Fish', least: 1.6, long: 0.34 },
  dolphins: { name: 'Dolphins', least: 4, long: 2.6, n: [4, 8], fast: 11, keep: 1.2, stay: [90, 200], odds: 5 },
  orcas: { name: 'Orcas', least: 12, long: 6.6, n: [3, 5], fast: 7, keep: 16, stay: [90, 170], odds: 1.3 },
  whales: { name: 'A whale', least: 22, long: 13.5, n: [1, 2], fast: 3.2, keep: 45, stay: [150, 260], odds: 2 },
  squid: { name: 'A giant squid', least: 30, long: 10, n: [1, 1], fast: 7, keep: 3.5, stay: [40, 75], odds: 0.12 },
};
const OFTEN = { off: Infinity, some: 300, lots: 75 };            // seconds between sightings, on average
const G = 9.81, SCHOOLS = 3;

/** Up from a depth D to `top` and down again, t from 0 to 1. A leap out of the water takes as long as gravity says. */
const arc = (t, D, top) => -D + (top + D) * Math.sin(Math.PI * t) ** 2;
const leapTime = (D, top) => 2 * Math.PI * Math.sqrt((top + D) / (2 * G));

/** "off the port bow": where a place lies from the boat. */
export function whereabouts(b, x, z) {
  const a = wrap(Math.atan2(x - b.p[0], -(z - b.p[2])) / DEG - b.heading), s = a > 0 ? 'starboard' : 'port', f = Math.abs(a);
  return f < 15 ? 'ahead' : f < 65 ? `off the ${s} bow` : f < 115 ? `on the ${s} beam` : f < 165 ? `off the ${s} quarter` : 'astern';
}

export class SeaLife {
  constructor(depthAt, rnd = Math.random) { this.depthAt = depthAt; this.rnd = rnd; this.often = 'some'; this.events = []; this.reset(); }
  reset() { this.groups = []; this.events.length = 0; this.wait = null; this.t = 0; this.look = 0; }
  between(a, b) { return a + (b - a) * this.rnd(); }

  /** Bring some now. Returns why not, or null. */
  call(kind, boat) {
    const K = KINDS[kind]; if (kind === 'fish') { if (this.depthAt(boat.p[0], boat.p[2]) > 25) return 'The fish are over the shallows. Sail in towards the land.'; this.groups = this.groups.filter((g) => g.kind !== 'fish'); for (let i = 0; i < SCHOOLS; i++) this._school(boat, 22); return this.groups.some((g) => g.kind === 'fish') ? null : 'No room for fish here.'; }
    this.groups = this.groups.filter((g) => g.kind === 'fish'); if (this._arrive(kind, boat)) return null;
    return `${K.name} need${kind === 'whales' || kind === 'squid' ? 's' : ''} ${K.least} m of water or more. Sail out to sea first.`;
  }

  _arrive(kind, b) {
    const K = KINDS[kind], go = b.out?.cog ?? b.heading, way = b.out?.sog > 1.5 ? go : b.heading, far = { dolphins: 60, orcas: 90, whales: 130, squid: 16 }[kind];
    for (const off of [20, -20, 45, -45, 75, -75, 120, -120, 180]) {
      const a = (way + off + this.between(-12, 12)) * DEG, r = far * this.between(0.85, 1.2), x = b.p[0] + Math.sin(a) * r, z = b.p[2] - Math.cos(a) * r; if (this.depthAt(x, z) < K.least || this.depthAt((x + b.p[0]) / 2, (z + b.p[2]) / 2) < K.least * 0.6) continue;
      const n = Math.round(this.between(...K.n)), side = Math.sign(off) || 1, g = { kind, K, x, z, hd: (way + this.between(-25, 25) + 360) % 360, v: K.fast * 0.4, side, t: 0, stay: this.between(...K.stay), seen: false, a: [] };
      for (let i = 0; i < n; i++) g.a.push(this._one(g, i, n)); this.groups.push(g); return g;
    }
    return null;
  }
  _one(g, i, n) {
    const s = g.K.long, f = g.hd * DEG, out = (i - (n - 1) / 2) * s * 0.75, back = this.between(-1, 1) * s, size = g.kind === 'squid' ? 1 : this.between(0.84, 1.1) * (g.kind === 'whales' && i ? 0.72 : 1), D = { dolphins: 1.4, orcas: 2.6, whales: 6, squid: 13 }[g.kind];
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
    if (this.wait <= 0) { this.wait = null; if (!this.groups.some((g) => g.kind !== 'fish')) {
      const d = this.depthAt(b.p[0], b.p[2]), pick = Object.entries(KINDS).filter(([, K]) => K.odds && d >= K.least).map(([k, K]) => [k, K.odds * (k === 'squid' && night ? 4 : 1)]); let q = this.rnd() * pick.reduce((s, p) => s + p[1], 0); for (const [k, o] of pick) if ((q -= o) <= 0) { this._arrive(k, b); break; }
    } }
    if ((this.look -= dt) <= 0) { this.look = 2; if (this.depthAt(b.p[0], b.p[2]) < 28) for (let n = this.groups.filter((g) => g.kind === 'fish').length; n < SCHOOLS; n++) this._school(b); }
    const flow = wx.flow || [0, 0], bow = b.toWorld(0, 0, (b.lcg ?? 0) - b.spec.lwl), f = [Math.sin(b.heading * DEG), -Math.cos(b.heading * DEG)], vel = b.toWorld(...b.v), boat = { x: b.p[0], z: b.p[2], bow: [b.p[0] + bow[0], b.p[2] + bow[2]], f, r: [-f[1], f[0]], go: [vel[0], vel[2]], v: Math.hypot(vel[0], vel[2]), half: (b.spec.mono ? b.hull.bMax : b.spec.hull.c + b.hull.bMax), L: b.spec.lwl };
    for (const g of this.groups) { g.t += dt; if (g.kind === 'fish') this._fish(g, dt, boat, flow); else this._pod(g, dt, boat, flow, b, wx); }
    this.groups = this.groups.filter((g) => { const far = Math.hypot(g.x - b.p[0], g.z - b.p[2]); return g.kind === 'fish' ? far < 95 : far < 420 && !(g.gone && far > 130) && !g.sunk; });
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
      const turn = { dolphins: 50, orcas: 22, whales: 9, squid: 40 }[g.kind]; g.hd += clamp(wrap(want - g.hd), -turn * dt, turn * dt);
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
      const k = Math.min(1, dt * (g.kind === 'whales' ? 0.5 : 1.6)); a.vx += (vx - a.vx) * k; a.vz += (vz - a.vz) * k; [a.vx, a.vz] = this._wet(a.x, a.z, a.vx, a.vz, K.least * 0.5, dt); a.x += a.vx * dt; a.z += a.vz * dt; a.v = Math.hypot(a.vx - flow[0], a.vz - flow[1]);
      if (a.v > 0.4) a.hd += clamp(wrap(Math.atan2(a.vx - flow[0], -(a.vz - flow[1])) / DEG - a.hd), -160 * dt, 160 * dt);
      const was = a.y; this[`_${g.kind}`](g, a, dt, far); const floor = 0.35 * K.long * 0.5 - this.depthAt(a.x, a.z); if (a.y < floor) a.y = Math.min(floor, -0.5);
      if (was > 0.3 * a.size && a.y <= 0.3 * a.size) this._event(g, 'splash', a, a.act?.breach ? 1 : K.long / 14);
      else if (a.blow) { a.blow = false; this._event(g, 'blow', a, K.long / 13.5); }
      a.beat = (g.kind === 'whales' ? 1 : g.kind === 'orcas' ? 2.2 : 3.2) + a.v * (g.kind === 'dolphins' ? 1.1 : 0.5); a.phase += a.beat * dt; if (g.kind !== 'squid') a.amp = K.long * 0.085 * (a.act?.leap ? 0.4 : 1);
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
      if (a.deep) { a.deep = false; a.breaths = 3 + Math.floor(this.rnd() * 3); if (far > 55 && far < 220 && this.rnd() < 0.35) { a.act = { breach: true, t: 0, D: -a.y, top: 2.6, T: leapTime(-a.y, 2.6) }; return; } }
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
  _squid(g, a, dt, far) {
    const want = g.gone ? -16 : far < 24 ? -1.5 + 0.5 * Math.sin(g.t * 0.35) : -9; a.y += clamp(want - a.y, -1.1 * dt, 1.1 * dt); this._tilt(a, dt, g.gone ? 0.5 : 0.06 * Math.sin(g.t * 0.6), 0.8); a.amp = 0.55; a.roll = 0.12 * Math.sin(g.t * 0.5);
    if (!g.seen && a.y > -3) this._event(g, 'rise', a, 0); if (g.gone && a.y < -13) g.sunk = true;
  }
}
