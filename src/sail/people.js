// The people aboard, drawn: whoever steers stands at the wheel, or sits to windward with the tiller in hand, and the others sit where the
// boat's crew sits (boat.js: windward, hiking, middle, leeward or below) and walk across when she tacks. How many there are, and what they
// weigh, is the boat's crew; who they are is crew-list.js. The seats come from the boat's own model (seats.js), the bodies from person.js.
//
// A person's root stands in the boat's axes on the floor at their feet (x to starboard, y up, -z forward), turned to face `yaw`: 0 is the bow, + to
// starboard. The figure itself looks along its own +z, so the root is turned half round.
import * as THREE from 'three';
import { settings, onSettings } from '../settings.js';
import { SHUT } from '../kit.js';
import { Deck } from './seats.js';
import { Person } from './person.js';
import { hold, SIDES } from './stance.js';
import { WHEEL_TURNS } from './rig.js';
import { loadHumanPackage } from '../people/lib/avatar.js';
import { everyone, MOST } from './crew-list.js';
import { nameplate, write } from './others.js';

/** How a hand holds: fingers, the forearm turned at the wheel and at the tiller, and the palm above and short of the spot. */
const GRIP = { g: 1.45, r: 0.2, t: 0.2, y: 0.02, d: 0.06 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k) => k * k * (3 - 2 * k);
/** In VR, how many people at once are drawn at the headset level (person.js), and within how many metres of the eyes; they keep it until a little farther. */
const FINEST = 2, STEPS = 3, AWAY = 3.8;
const PACE = 1.0, OVER = 0.5, _v = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = V();

export class People {
  /** app: the simulator; quest: a headset's own browser, which gets fewer people and no shadows from them. */
  constructor(app, quest) {
    this.app = app; this.quest = quest; this.most = quest ? 4 : MOST; this.group = new THREE.Group(); this.group.name = 'people'; app.scene.add(this.group); onSettings(() => { this.failed = 0; });
    this.finestAnywhere = false;      // the headset level without a headset, for the checks
    this.folk = []; this.decks = new Map(); this.t = 0; this.age = 0; this.busy = false; this.failed = 0; this.side = 0;
  }

  /** The people wanted now, one key for each: when it changes, that one is built again. */
  _wanted() {
    const b = this.app.boat, on = this.app.mates?.roster, k0 = clamp(b.crew.kg / 80, 0.8, 1.35); if (on) { const rest = everyone(this.app.mates.aboard ? [] : settings.people), all = [...on.map((q) => q.who || rest[0]), ...(settings.showCrew === 'all' ? rest.slice(on.length, b.crew.n) : [])].slice(0, Math.max(this.most, on.length)); return all.map((who) => ({ who, heavier: k0, key: JSON.stringify([who, k0]) })); }      // friends aboard are always seen, whatever the setting
    const n = settings.showCrew === 'none' || this.app.office?.me ? 0 : settings.showCrew === 'helm' ? 1 : Math.min(this.most, Math.max(1, b.crew.n)), all = everyone(settings.people), k = clamp(b.crew.kg / 80, 0.8, 1.35);
    return Array.from({ length: n }, (_, i) => ({ who: all[i], heavier: k, key: JSON.stringify([all[i], k]) }));
  }
  /** Build whoever is missing, one at a time, with frames drawn between. The one who was there stays until the new one is ready. */
  async _fill() {
    if (this.busy || this.failed > 2) return; const want = this._wanted(), i = want.findIndex((w, j) => this.folk[j]?.key !== w.key), was = this.waiting; this.waiting = i >= 0; if (was !== this.waiting) this.app.changed(); if (i < 0) return;
    this.busy = true; const w = want[i]; let p = null;
    try {
      this.pkg ??= loadHumanPackage(new URL('../people/data', import.meta.url).href); p = new Person(await this.pkg, w.who, { heavier: w.heavier, shadow: !this.quest }); await p.build();
      const old = this.folk[i]; p.key = undefined; const f = { key: w.key, p, at: V(), yaw: 0, t: i * 2.7, hands: {}, ...(old ? { at: old.at, yaw: old.yaw, seat: old.seat, way: old.way, model: old.model } : {}) }; if (old) old.p.dispose();
      this.folk[i] = f; this.group.add(p.root); this.failed = 0; this.places = null;
    } catch (e) { console.warn(`people: ${e?.message}`); p?.dispose(); this.failed++; if (!(await Promise.resolve(this.pkg).catch(() => null))) this.pkg = null; }
    setTimeout(() => { this.busy = false; }, 60);
  }

  /** The floors and seats of the boat being sailed, found once for each boat. */
  _deck() {
    const M = this.app.model; let D = this.decks.get(M); if (D) return D;
    const skip = new Set(), meshes = [], H = this.app.player.steer; this.app.gear.group.traverse((o) => skip.add(o)); for (const p of Object.values(M.parts)) p.group.traverse((o) => skip.add(o));
    const F = M.furnishings; M.group.updateMatrixWorld(true); _m.copy(M.group.matrixWorld).invert(); M.group.traverse((o) => { if (o.isMesh && !skip.has(o) && !o.material.transparent && o !== F?.shut) meshes.push({ mesh: o, matrix: _m.clone().multiply(o.matrixWorld) }); });
    const inside = !!F?.door && !this.app.boat.spec.mono && H.s > F.door[2] && Math.abs(this.app.player.steerY - F.door[1]) < 0.35;
    D = new Deck(M, meshes, { t: H.t, s: H.s, y: this.app.player.steerY, inside }); D.inside = inside; this.decks.set(M, D); return D;
  }

  /** Where each of them belongs with the crew on this side of her (1 starboard, -1 port). The first is the helm. */
  _seat(side) {
    const P = this._seats(side), on = this.app.mates?.roster, h = on ? on.findIndex((q) => q.id === (this.app.mates.helm || on[0].id)) : 0; if (h > 0 && P[h]) { [P[0], P[h]] = [P[h], P[0]]; P[h].fixed = true; } return P;      // a friend at the wheel, and the skipper in their seat
  }
  _seats(side) {
    const { boat: b, gear, model, player: P } = this.app, D = this.deck, S = b.spec, C = b.crew, n = this.folk.length, H = P.steer, out = [], sail = (C.at === 'leeward' ? -side : side), W = gear.wheels, T = gear.tiller, pit = model.places.find((p) => p.id === 'cockpit') || H;
    const benches = D.seats.filter((q) => q.back && q.x * sail > 0.25 && Math.abs(q.s - pit.s) < 1.7 && Math.abs(q.floor - (pit.y ?? P.steerY)) < 0.5), small = S.lwl < 8 && benches.length < 3;      // an open boat without benches: sit on her side
    if (W.length) {
      const w = W.length > 1 ? W.reduce((a, q) => (q.at.x * side > a.at.x * side ? q : a)) : W[0], x = w.at.x, clear = (d) => { const s = -w.at.z - d, y = D.floorAt(x, s, P.steerY, 0.5); return y !== null && ![0.25, 0.45].some((h) => D.solid(x - 0.12, y + h, s - 0.12) || D.solid(x + 0.12, y + h, s - 0.12)); };
      // as far back as the bench behind allows
      const s = -w.at.z - ([0.5, 0.44, 0.38].find(clear) ?? 0.42), y = D.floorAt(x, s, P.steerY, 0.5) ?? P.steerY;
      out.push({ kind: 'wheel', wheel: w, x, s, y, floor: y, face: 0, up: 0.95 });
    } else if (T) {
      const s = clamp(-T.at.z + (T.bar ? 0.5 : T.length * 0.72), 0.45, 9), bench = benches.reduce((a, q) => (!a || Math.abs(q.s - s) < Math.abs(a.s - s) ? q : a), null); out.push(bench && Math.abs(bench.s - s) < 0.6 ? { ...bench, kind: 'tiller', side: sail } : this._perch(D, sail, s, P.steerY, 'tiller'));
    }
    else out.push({ kind: 'stand', x: H.t, s: H.s, y: P.steerY, floor: P.steerY, face: 0 });
    // those the visitor has put somewhere, before the others choose
    const put = settings.crewSpots[b.id] || {}, clear = (q, d) => out.every((o) => !o || Math.hypot(o.x - q.x, o.s - q.s) > d || Math.abs(o.y - q.y) > 1); for (let i = 1; i < n; i++) { const p = put[i] && model.places.find((k) => k.id === put[i]), q = p && D.within(p, clear); if (q) out[i] = q; }
    if (C.at === 'below') { for (let i = 1; i < n; i++) out[i] ??= null; return out; }
    const mid = C.along != null ? C.along * S.lwl : pit.s, level = pit.y ?? P.steerY, helm = out[0], room = (q, d) => out.every((o) => !o || Math.hypot(o.x - q.x, o.s - q.s) > d || Math.abs(o.y - q.y) > 1);
    for (let i = 1; i < n; i++) {
      if (out[i]) { out[i].fixed = true; continue; } const want = C.at === 'middle' ? (i % 2 ? 1 : -1) : sail; let best = null, least = 1e9;
      if (small || C.at === 'hike') {      // on the edge of the deck: facing in with the feet in the cockpit, or legs over the side
        for (let k = 0; k < 14 && !best; k++) { const s = (small ? helm.s + 0.65 : mid + 0.4) + k * (small ? 0.12 : 0.3), q = small && s < S.lwl * 0.78 ? this._perch(D, want, s, P.steerY, 'perch') : D.rail(want, s); if (q && room(q, 0.52)) best = q.rail ? { ...q, kind: 'rail' } : q; }
      }
      if (!best) for (const q of D.seats) {
        if (!room(q, 0.62) || (helm.kind === 'wheel' && W.some((w) => Math.hypot(w.at.x - q.x, -w.at.z - 0.5 - q.s) < 0.7 && Math.abs(q.floor - helm.floor) < 1))) continue;
        const cost = 0.55 * Math.abs(q.s - mid) + 0.9 * Math.abs(q.floor - level) - 0.8 * q.worth + (q.x * want > 0.25 ? 0 : C.at === 'middle' ? 0.6 : 2.2) + (C.at === 'middle' ? 0.25 * Math.abs(q.x) : 0); if (cost < least && cost < 6) { least = cost; best = { ...q, kind: 'seat' }; }
      }
      out[i] = best;
    }
    return out;
  }
  /** Sitting on the side of a small boat, facing in, with the feet on her sole if it is lower. */
  _perch(D, side, s, y0, kind) {
    const F = D.floor; let edge = null, y = null;
    for (let x = D.half; x > 0.2 && y === null; x -= 0.05) { const a = F.at[F.key(x * side, s)]; if (a) { const h = a.filter((q) => D.outdoors(x * side, s, q)).sort((p, q) => q - p)[0]; if (h !== undefined) { edge = x; y = h; } } }
    if (y === null) return { kind, x: 0.5 * side, y: y0 + 0.35, s, floor: y0, edge: 0.4, face: -side * Math.PI / 2, side };
    let floor = y, reach = 0.5, lip = 0.42; const x = Math.max(0.25, edge - 0.2); for (let d = 0.3; d < 0.85; d += 0.05) { const h = F.near((x - d) * side, s, y - 0.45, 0.33); if (h !== null && h < y - 0.12) { floor = h; lip = d - 0.08; reach = d + 0.08; break; } }
    return { kind, x: x * side, y, s, floor, edge: lip, reach, face: -side * Math.PI / 2, side };
  }

  /** Send everyone to their places: on foot if there is a way and they are already aboard her. */
  _assign(side, now) {
    const P = this._seat(side); this.places = P; this.side = side;
    const free = new Set(this.folk.keys()); free.delete(0); const go = [[0, P[0]]]; P.forEach((q, i) => { if (i && q?.fixed) { free.delete(i); go.push([i, q]); } }); for (const q of P.slice(1)) { if (!q || q.fixed) continue; let who = -1, d = 1e9; for (const i of free) { const f = this.folk[i], k = f.model === this.app.model && !now ? Math.hypot(f.at.x - q.x, -f.at.z - q.s) : i; if (k < d) { d = k; who = i; } } if (who >= 0) { free.delete(who); go.push([who, q]); } }
    for (const i of free) go.push([i, null]);
    for (const [i, q] of go) {
      const f = this.folk[i]; if (!f) continue; const stay = f.seat && q && f.model === this.app.model && Math.hypot(f.seat.x - q.x, f.seat.s - q.s) < 0.12 && f.seat.kind === q.kind; f.p.root.visible = !!q; if (stay) { f.seat = q; continue; }
      const from = f.model === this.app.model && !now && f.seat && q ? { x: f.at.x, s: -f.at.z, y: f.at.y, floor: f.at.y } : null, way = from && this.deck.path(from, q); f.model = this.app.model; f.seat = q; f.hands = {}; f.way = null; f.go = null; if (!q) continue;
      if (way && way.length > 2) { let L = 0; const at = way.map((p, j) => (L += j ? Math.hypot(p[0] - way[j - 1][0], p[2] - way[j - 1][2]) : 0)); f.way = { way, at, L, d: 0, j: 1, wait: 0.25 * i, pace: clamp(L / 3.5, PACE * 0.8, PACE * 1.7) }; }
      // (with no way there on foot, there at once)
      else if (now || !from || Math.hypot(from.x - q.x, from.s - q.s) > 1.5) { f.at.set(q.x, q.floor, -q.s); f.yaw = q.face; f.p.key = undefined; f.p.last = null; f.p.fade = 0; }
      else f.go = { x: f.at.x, y: f.at.y, z: f.at.z, yaw: f.yaw, k: 0 };
    }
  }

  /** Where the one being looked at closely is, for the camera: { at: the middle of the chest, yaw: which way they face }, or null. */
  portrait() {
    if (this.watching == null || !this.group.visible) return null; if (this.app.hud?.page !== 'crew') { this.watching = null; return null; }
    const f = this.folk[this.watching]; return f?.seat ? { at: this.group.localToWorld(V(f.at.x, f.at.y + (f.seat.kind === 'wheel' || f.way ? 1.3 : (f.seat.y - f.at.y) + 0.45), f.at.z)), yaw: -f.yaw } : null;
  }

  /** Every frame, once the boat has been put in her place. */
  update(dt) {
    const { app } = this, b = app.boat, M = app.model, G = this.group; if (!b || !app.player) return; this.t += dt; this._fill();
    const on = app.mates?.roster, show = (settings.showCrew !== 'none' || !!on) && M.group.visible && this.folk.length > 0; G.visible = show; const n = this._wanted().length; while (this.folk.length > n && !this.busy) this.folk.pop().p.dispose(); if (!show || !this.folk.length) return this._names(null);
    G.position.copy(M.group.position); G.quaternion.copy(M.group.quaternion); G.updateMatrixWorld(true);
    const C = b.crew, tiller = !app.gear.wheels.length && b.spec.lwl < 8, live = (i) => !tiller && on?.[i] && !on[i].me && on[i].at, key = [M.id, on && `${app.mates.helm}.${on.map((q, i) => `${q.id}${live(i) ? 'l' : ''}`)}`, C.at, C.along, this.folk.length, JSON.stringify(settings.crewSpots[b.id] || 0), app.player.steer?.s].join(), fresh = this.model !== M; if (fresh) { this.model = M; this.deck = this._deck(); }
    const wind = Math.abs(b.out.heel || 0) > 2 ? -Math.sign(b.out.heel) : Math.sign(b.out.awa || 1) || 1; this.swing = wind === this.side ? 0 : (this.swing || 0) + dt;      // not for a lurch in a wave
    if (fresh || key !== this.key || !this.places || this.swing > 1.2) { this.key = key; this.swing = 0; this._assign(wind, fresh); }
    _up.set(0, 1, 0).applyQuaternion(_q.copy(G.quaternion).invert());      // straight up, in the boat's axes
    const eye = app.camera.getWorldPosition(_v).clone(), deckView = app.player.mode === 'deck' || app.player.inXR, far = eye.distanceTo(G.position), at = deckView && app.player.atHelm, F = M.furnishings;
    this.age++; const near = [], each = far > 60 ? 4 : far > 25 ? 2 : 1;
    this.folk.forEach((f, i) => {
      const r = f.p.root, at_ = live(i); if (at_) this._stand(f, at_, on[i].id === (app.mates.helm || on[0].id) && b.c.helm === 'hand', dt); else if (f.live) { f.live = false; f.way = f.go = null; } if (!f.seat) { r.visible = false; return; }
      const helm = i === 0, head = G.localToWorld(V(f.at.x, f.at.y + (f.seat.kind === 'wheel' || f.way ? 1.5 : 1), f.at.z)), close = head.distanceTo(eye); if (!at_) this._move(f, dt);
      r.visible = !(helm && at && !on) && !(deckView && on?.[i]?.me) && !(helm && this.deck.inside && F && F.stage === SHUT) && !(deckView && close < 0.62) && !(!deckView && close < 0.4); if (!r.visible) return;
      near.push([close, f.p]);
      f.t += dt; f.held = (f.held || 0) + dt; if ((this.age + i) % each) return; this._pose(f, f.held, b); f.held = 0; f.p.fine(close < 9);
    });
    this._finest(near); this._names(on);
  }
  /** Whoever is nearest in VR gets the headset level; it is made for them one person at a time. */
  _finest(near) {
    const n = !this.app.player.inXR && !this.finestAnywhere ? 0 : FINEST, list = near.sort((a, b) => a[0] - b[0]).slice(0, n), pick = new Set(list.filter(([d, p]) => d < (p.best ? AWAY : STEPS)).map((q) => q[1]));
    for (const f of this.folk) f.p.finest(pick.has(f.p)); const next = list.find(([, p]) => !p.made && !p.spoiled)?.[1]; if (!next || this.honing) return;
    this.honing = true; next.ready().catch((e) => { next.spoiled = true; console.warn(`people: ${e?.message}`); }).finally(() => { this.honing = false; });
  }

  /** A friend aboard stands where they have walked to, at the wheel if they have it. at: [x, y, z, yaw]. */
  _stand(f, at, steers, dt) {
    const W = this.app.gear.wheels, w = steers && W.length ? W.reduce((a, q) => (Math.hypot(q.at.x - at[0], q.at.z - at[2]) < Math.hypot(a.at.x - at[0], a.at.z - at[2]) ? q : a)) : null, by = w && Math.hypot(w.at.x - at[0], w.at.z - at[2]) < 1.3 && Math.abs(w.at.y - at[1] - 0.8) < 0.9;
    const x = by ? w.at.x : at[0], z = by ? w.at.z + 0.44 : at[2], y = at[1], yaw = by ? 0 : at[3], d = Math.hypot(x - f.at.x, z - f.at.z), fresh = !f.live || f.model !== this.app.model; f.live = true; f.go = null; f.seat = { kind: by ? 'wheel' : 'stand', wheel: by ? w : undefined, x, s: -z, y, floor: y, face: yaw };
    if (fresh || d > 6 || Math.abs(y - f.at.y) > 1.5) { f.model = this.app.model; f.at.set(x, y, z); f.yaw = yaw; f.way = null; return; }
    const step = Math.min(d, dt * Math.max(1.4, d * 3)), k = Math.min(1, dt * 7); if (d > 1e-4) { f.at.x += ((x - f.at.x) * step) / d; f.at.z += ((z - f.at.z) * step) / d; } f.at.y += (y - f.at.y) * k;
    const going = d > 0.08; f.yaw += wrap((going ? Math.atan2(x - f.at.x, -(z - f.at.z)) : yaw) - f.yaw) * k; if (going) { f.way ||= { wait: 0, phase: 0 }; f.way.phase += (dt * 1.4 * Math.PI) / 0.68; } else f.way = null;
  }
  /** Where a friend's head is, in the scene, for their voice and their name; null if they are not seen aboard. */
  headOf(id) { const i = this.app.mates?.roster?.findIndex((q) => q.id === id) ?? -1, f = this.folk[i]; return f?.seat && this.group.visible ? this.group.localToWorld(V(f.at.x, f.at.y + (f.seat.kind === 'wheel' || f.seat.kind === 'stand' || f.way ? 1.65 : f.seat.y - f.seat.floor + 0.8), f.at.z)) : null; }
  /** Their names over them. */
  _names(on) {
    this.names ||= []; const n = on?.length || 0; while (this.names.length < n) { const s = nameplate(); this.names.push(s); this.app.scene.add(s); }
    this.names.forEach((s, i) => { const at = i < n && !on[i].me && this.headOf(on[i].id); s.visible = !!at; if (at) { write(s, on[i].name); s.position.copy(at).y += 0.45; } });
  }

  /** Along the way they are walking, or into their place. */
  _move(f, dt) {
    const w = f.way, q = f.seat;
    if (w) {
      if (w.wait > 0) { w.wait -= dt; return; } w.d = Math.min(w.L, w.d + dt * w.pace); while (w.j < w.at.length - 1 && w.at[w.j] < w.d) w.j++; const a = w.way[w.j - 1], c = w.way[w.j], k = clamp((w.d - w.at[w.j - 1]) / Math.max(1e-4, w.at[w.j] - w.at[w.j - 1]), 0, 1);
      const x = a[0] + (c[0] - a[0]) * k, y = a[1] + (c[1] - a[1]) * k, s = a[2] + (c[2] - a[2]) * k, soft = Math.min(1, dt * 7); f.at.x += (x - f.at.x) * Math.min(1, dt * 12); f.at.z += (-s - f.at.z) * Math.min(1, dt * 12); f.at.y += (y - f.at.y) * soft;
      f.yaw += wrap(Math.atan2(c[0] - a[0], c[2] - a[2]) - f.yaw) * soft; w.phase = (w.phase || 0) + (dt * w.pace * Math.PI) / 0.68;
      if (w.d >= w.L) { f.way = null; f.go = { x: f.at.x, y: f.at.y, z: f.at.z, yaw: f.yaw, k: 0 }; } return;
    }
    const g = f.go; if (g) { g.k = Math.min(1, g.k + dt / OVER); const k = ease(g.k); f.at.set(g.x + (q.x - g.x) * k, g.y + (q.floor - g.y) * k, g.z + (-q.s - g.z) * k); f.yaw = g.yaw + wrap(q.face - g.yaw) * k; if (g.k >= 1) f.go = null; } else { f.at.set(q.x, q.floor, -q.s); f.yaw = q.face; }
  }

  /** Put the body where it belongs: on the seat, at the wheel or on its feet. */
  _pose(f, dt, b) {
    const { p, seat: q } = f, r = p.root, P = p.P, k = p.k, U = _up; r.position.copy(f.at); r.rotation.set(0, Math.PI - f.yaw, 0);
    // straight up, in the figure's own axes: + side to its left, + ahead
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), left = Math.atan2(-U.x * c - U.z * s, U.y), ahead = Math.atan2(U.x * s - U.z * c, U.y); let key;
    if (f.way && f.way.wait <= 0) { key = 'walk'; p.blink(P.update(f.t, 'walk', { phase: f.way.phase })); r.rotation.set(ahead * 0.7, Math.PI - f.yaw, -left * 0.7, 'YXZ'); }
    else {
      const S = { feet: {}, hands: {}, roll: 0 }, legs = P.at('Hips').y - P.heel, foot = (x, y, z) => V(x, y / k + P.heel, z / k), look = 0.32 * Math.sin(f.t * 0.23) + 0.18 * Math.sin(f.t * 0.61 + 1); key = f.seat.kind;
      if (q.kind === 'wheel' || q.kind === 'stand') {
        const hy = P.at('Hips').y - 0.028; S.hip = [hy, -0.03 + ahead * hy * 0.35, left * hy * 0.55]; S.lean = 0.07 + ahead * 0.6; S.tip = ahead * 0.35; S.roll = left * 0.7; S.look = [look * 0.8, 0.02];
        for (const [n, d] of SIDES) S.feet[n] = { at: foot(d * 0.15 * k + left * 0.05, 0, d > 0 ? 0.06 : -0.08), pole: V(d * 0.25, 0, 1), out: 0.2 };
        if (q.wheel) this._grip(f, S, b, dt); else for (const [n, d] of SIDES) S.hands[n] = { at: V(d * 0.26, hy - 0.02, 0.1), pole: V(d * 0.5, 0, -1), grip: 0.3 };
      } else {
        const sink = 0.095, seat = (q.y - q.floor) / k, hy = seat + sink; S.hip = [hy, 0, 0];
        if (q.kind === 'rail') {      // legs over the side, hands in the lap, leaning in or out
          const out = b.crew.at === 'hike' ? 0.22 : -0.02; S.lean = out + ahead * 0.35; S.tip = -0.12; S.roll = left * 0.7; S.look = [look, 0];
          for (const [n, d] of SIDES) { const a = P.at(`${n}UpLeg`), l1 = P.len(`${n}UpLeg`, `${n}Leg`), l2 = P.len(`${n}Leg`, `${n}Foot`); S.feet[n] = { at: V(a.x + d * 0.05, hy - l2 * 0.95, l1 * 0.94 + 0.07), pole: V(d * 0.12, 0.5, 1), pitch: 0.35, out: 0.1 }; S.hands[n] = this._thigh(P, n, d, hy, 0.24); }
        } else if (q.kind === 'deck') {      // on the deck itself, knees up, hands round them
          S.lean = 0.2 + ahead * 0.55; S.tip = -0.12 + ahead * 0.3; S.roll = left * 0.65; S.look = [look, -0.05];
          for (const [n, d] of SIDES) { const a = P.at(`${n}UpLeg`), l1 = P.len(`${n}UpLeg`, `${n}Leg`), l2 = P.len(`${n}Leg`, `${n}Foot`), z = (l1 + l2) * (d > 0 ? 0.7 : 0.64), m = z * 0.52, up = Math.sqrt(Math.max(0.01, l1 * l1 - m * m)); S.feet[n] = { at: V(a.x + d * 0.04, P.heel, z), pole: V(d * 0.12, 1, 0.2), out: 0.15 }; S.hands[n] = { at: V(a.x - d * 0.02, sink + up, m + 0.09), pole: V(d * 0.8, -0.4, -0.3), grip: 0.5, roll: -0.3 }; }
        } else {
          const hike = q.kind !== 'seat' && (b.crew.at === 'hike' || (b.crew.at === 'windward' && Math.abs(b.out.heel || 0) > 12)) ? 0.34 : 0, back = q.back ? -0.16 : 0.1; S.lean = clamp(back - hike + ahead * 0.55, -0.6, 0.45); S.tip = q.back ? -0.14 : -0.04 - hike * 0.5 + ahead * 0.2; S.roll = left * 0.65; S.look = [look + (q.kind === 'seat' ? 0 : 0.6 * q.side), 0.02];
          const drop = q.y - q.floor;
          for (const [n, d] of SIDES) {
            const a = P.at(`${n}UpLeg`), l1 = P.len(`${n}UpLeg`, `${n}Leg`), l2 = P.len(`${n}Leg`, `${n}Foot`), low = drop / k + sink - P.heel, reach = clamp(l1 * 0.97 + Math.sqrt(Math.max(0.0, l2 * l2 - Math.min(l2, low) ** 2)) * 0.75, 0, (l1 + l2) * 0.93), z = Math.max(reach, ((q.edge ?? 0.4) + 0.1) / k), lift = d === (f.t % 60 > 30 ? 1 : -1) ? 0.05 : 0;
            S.feet[n] = { at: V(a.x + d * 0.07, P.heel, Math.min(z + lift, Math.sqrt(Math.max(0.04, ((l1 + l2) * 0.985) ** 2 - low * low)))), pole: V(d * 0.25, 1, 0.6), out: 0.18 }; S.hands[n] = this._thigh(P, n, d, hy, 0.26);
          }
          if (q.kind === 'tiller') this._tiller(f, S);
        }
      }
      p.blink(hold(P, f.t, S));
    }
    p.blend(key, dt);
  }
  _thigh(P, n, d, hy, out) { const a = P.at(`${n}UpLeg`); return { at: V(a.x + d * 0.035, hy + 0.115, out + 0.06), pole: V(d * 0.7, -0.5, -0.6), grip: 0.22, roll: -0.35, bend: -0.1 }; }

  /** A point of the boat, in the figure's own axes and size. */
  _own(f, x, y, z) { return V(x, y, z).sub(f.at).applyAxisAngle(V(0, 1, 0), -(Math.PI - f.yaw)).divideScalar(f.p.k); }

  /** Both hands on the wheel's rim: they go round with it, and take a new hold when they have gone far enough. */
  _grip(f, S, b, dt) {
    const w = f.seat.wheel, turn = -b.wheel * WHEEL_TURNS * 2 * Math.PI, by = f.turn === undefined ? 0 : turn - f.turn, low = clamp((w.at.y + w.r * 0.6 - f.at.y - 1.15) / w.r, 0, 0.9), base = Math.min(1.25, Math.asin(clamp(0.3 / w.r, 0, 0.95)) + low * 0.5) ; f.turn = turn;
    for (const [n, d] of SIDES) {
      const h = (f.hands[n] ||= { off: 0, new: 0 }); if (h.new > 0) { h.new = Math.max(0, h.new - dt / 0.28); h.off += (h.to - h.off) * Math.min(1, dt / 0.09); } else { h.off += by; if (Math.abs(h.off) > 0.6 && !(f.hands[n === 'Left' ? 'Right' : 'Left']?.new > 0)) { h.new = 1; h.to = -Math.sign(h.off) * 0.35; } }
      // the angle round the rim from its top, + to port as seen from behind it (the wheel turns about the axle that points aft)
      const a = d * base + clamp(h.off, -1.1, 1.1), lift = Math.sin(Math.PI * h.new) * 0.07, rim = V(-Math.sin(a) * w.r, Math.cos(a) * w.r, 0.035 + lift).applyAxisAngle(V(1, 0, 0), w.tilt).add(w.at), at = this._own(f, rim.x, rim.y, rim.z);
      S.hands[n] = { ...this._reach(f, S, n, d, at), pole: V(d * 0.75, -1, -0.35), grip: h.new > 0.2 ? 0.5 : GRIP.g, roll: GRIP.r };
    }
  }
  /** Where the wrist goes for the palm to lie on a spot: a hand's length short of it, along the forearm. */
  _reach(f, S, n, d, spot) { const P = f.p.P, a = P.at(`${n}Arm`), h = P.at('Hips'), elbow = V(a.x + d * 0.1, S.hip[0] + (a.y - h.y) - 0.24, S.hip[1] + 0.08); return { at: spot.clone().sub(spot.clone().sub(elbow).normalize().multiplyScalar(GRIP.d)).add(V(0, GRIP.y, 0)) }; }
  /** The nearer hand on the tiller, or as far toward it as the arm goes: there it holds the extension. */
  _tiller(f, S) {
    const T = this.app.gear.tiller, a = this.app.boat.rudder, d = T.bar ? 0.3 : T.length * 0.93, tip = this._own(f, T.at.x - Math.sin(a) * d, T.at.y + 0.03, T.at.z - Math.cos(a) * d), n = tip.x > 0 ? 'Left' : 'Right', k = n === 'Left' ? 1 : -1; S.hands[n] = { ...this._reach(f, S, n, k, tip), pole: V(k * 0.8, -0.6, -0.3), grip: GRIP.g, roll: GRIP.t };
  }
}
