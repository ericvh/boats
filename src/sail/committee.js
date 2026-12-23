// What you see of a race (race.js): the signal boat at anchor with her flags and course board, the marks, the pin,
// and two aids no real course has: a beam of light over the next mark and a band along the starting line.

import * as THREE from 'three';
import { SIGNAL_BOAT as B } from './race.js';
import { markColour, OWN } from './coursecard.js';
import { settings } from '../settings.js';

const flag = (id, w = 48) => { const c = canvas(w * 2, w * 1.5), g = c.getContext('2d'); g.scale(w / 48, w / 48); if (PENNANT[id]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(96, 22); g.lineTo(96, 50); g.lineTo(0, 72); g.closePath(); g.clip(); } DRAW[id](g); return c; };
/** A flag as a small picture, for the committee's screen: null if there is no such flag. */
export const flagPicture = (id, w) => (DRAW[id] ? flag(id, w) : null);
const RED = '#e0202c', BLUE = '#2f55a8', YEL = '#fff100', WHITE = '#fff', BLACK = '#111';
/** Flags as the rule book prints them, drawn on a 96 by 72 canvas. A pennant tapers. */
const DRAW = {
  orange: (g) => { g.fillStyle = '#ff5200'; g.fillRect(0, 0, 96, 72); }, blue: (g) => { g.fillStyle = BLUE; g.fillRect(0, 0, 96, 72); }, black: (g) => { g.fillStyle = BLACK; g.fillRect(0, 0, 96, 72); },
  P: (g) => { g.fillStyle = BLUE; g.fillRect(0, 0, 96, 72); g.fillStyle = WHITE; g.fillRect(32, 24, 32, 24); },
  I: (g) => { g.fillStyle = YEL; g.fillRect(0, 0, 96, 72); g.fillStyle = BLACK; g.beginPath(); g.arc(48, 36, 18, 0, 7); g.fill(); },
  U: (g) => { g.fillStyle = WHITE; g.fillRect(0, 0, 96, 72); g.fillStyle = RED; g.fillRect(0, 0, 48, 36); g.fillRect(48, 36, 48, 36); },
  X: (g) => { g.fillStyle = WHITE; g.fillRect(0, 0, 96, 72); g.fillStyle = BLUE; g.fillRect(39, 0, 18, 72); g.fillRect(0, 28, 96, 16); },
  N: (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? WHITE : BLUE; g.fillRect(i * 24, j * 18, 24, 18); } },
  AP: (g) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? WHITE : RED; g.fillRect(i * 19.2, 0, 19.3, 72); } },
  first: (g) => { g.fillStyle = BLUE; g.fillRect(0, 0, 96, 72); g.fillStyle = YEL; g.beginPath(); g.moveTo(10, 11); g.lineTo(78, 36); g.lineTo(10, 61); g.closePath(); g.fill(); },      // first substitute: general recall
  class: (g) => { g.fillStyle = WHITE; g.fillRect(0, 0, 96, 72); g.fillStyle = RED; g.beginPath(); g.ellipse(22, 36, 11, 15, 0, 0, 7); g.fill(); },      // numeral pennant 1
};
const PENNANT = { AP: true, class: true, first: true }, HOIST = { orange: 0, blue: 0, class: 1, X: 1, AP: 1, N: 1, first: 1, P: 2, I: 2, U: 2, black: 2 };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

class Flag {
  constructor(id) {
    const c = canvas(192, 144), g = c.getContext('2d'); g.scale(2, 2); DRAW[id](g); const long = PENNANT[id] ? 2.3 : 1.75, tall = 1.3; this.id = id; this.long = long; this.geo = new THREE.PlaneGeometry(long, tall, 14, 2).translate(long / 2, 0, 0);
    const p = this.geo.attributes.position; if (PENNANT[id]) for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - 0.62 * (p.getX(i) / long))); this.rest = p.array.slice(); this.mesh = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ map: texture(c), side: THREE.DoubleSide, roughness: 0.9 })); this.mesh.name = `flag-${id}`; this.mesh.visible = false; this.up = 0;
  }
  /** Streams along +x, hanging when there is little wind. */
  fly(t, wind) {
    const p = this.geo.attributes.position, R = this.rest, limp = Math.exp(-((wind / 4.5) ** 2)), a = 0.05 + 0.1 * (1 - limp); for (let i = 0; i < p.count; i++) { const x = R[i * 3], f = x / this.long, w = t * (3 + wind * 0.9) - x * 3.6; p.setXYZ(i, x * (1 - 0.75 * limp), R[i * 3 + 1] - x * limp * 0.85 + 0.03 * f * Math.sin(w * 0.7), a * f * Math.sin(w) * (1 + f)); }
    p.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

/** A plain motor launch, her mast at 0, 0, 0 on the waterline and her bow towards -z. Nobody's design. */
function launch() {
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xeef0ee, roughness: 0.45, side: THREE.DoubleSide }), navy = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.5, side: THREE.DoubleSide }), grey = new THREE.MeshStandardMaterial({ color: 0xb9bdb8, roughness: 0.9, side: THREE.DoubleSide }), glass = new THREE.MeshStandardMaterial({ color: 0x18242c, roughness: 0.15, metalness: 0.2 }), steel = new THREE.MeshStandardMaterial({ color: 0xaeb4b8, roughness: 0.35, metalness: 0.7 });
  const h = B.beam / 2, st = [[0, 0.88, 1.0], [0.15, 0.97, 1.0], [0.35, 1, 1.03], [0.55, 0.97, 1.12], [0.72, 0.8, 1.28], [0.87, 0.47, 1.48], [0.96, 0.18, 1.62], [1, 0.02, 1.68]], z = (f) => B.length - B.ahead - f * B.length;
  const strip = (rows, mat) => { const pos = [], idx = [], n = rows[0].length; for (const r of rows) for (const q of r) pos.push(...q); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); const m = new THREE.Mesh(G, mat); g.add(m); return m; };
  const at = (f, w, y, k, s) => [s * h * w * k, y, z(f)];
  for (const s of [-1, 1]) { strip(st.map(([f, w, y]) => [at(f, w, y, 1, s), at(f, w, y * 0.55, 0.97, s), at(f, w, 0.16, 0.9 - 0.25 * f, s)]), white); strip(st.map(([f, w]) => [at(f, w, 0.16, 0.9 - 0.25 * f, s), at(f, w, -0.12, 0.84 - 0.35 * f, s), at(f, w, -0.5, 0.2, s)]), navy); strip(st.map(([f, w, y]) => [at(f, w, y + 0.06, 1.02, s), at(f, w, y - 0.06, 1.02, s)]), navy); }
  strip(st.map(([f, w, y]) => [at(f, w, y - 0.02, 1, -1), at(f, w, y - 0.02, 1, 1)]), grey); strip([[[-h * 0.88, 1, z(0)], [h * 0.88, 1, z(0)]], [[-h * 0.75, -0.4, z(0)], [h * 0.75, -0.4, z(0)]]], white);
  const box = (w, t, l, x, y, zz, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, l), mat); m.position.set(x, y, zz); g.add(m); return m; };
  box(2.5, 0.75, 4, 0, 1.4, 0.1, white); box(2.44, 0.62, 3.9, 0, 2.08, 0.1, glass); for (const x of [-1.2, 0, 1.2]) for (const zz of [-1.85, 0.1, 2.05]) box(0.1, 0.64, 0.1, x, 2.08, zz, white); box(2.8, 0.1, 4.6, 0, 2.44, 0.2, white); box(1.9, 0.4, 0.5, 0, 2.7, -1.5, white);
  const pole = (r, l, x, y, zz, ax) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8), steel); m.position.set(x, y, zz); if (ax) m.rotation[ax] = Math.PI / 2; g.add(m); return m; };
  pole(0.06, 6.2, 0, 5.5, 0); pole(0.035, 3.8, 0, 7, 0, 'z'); for (const x of [-1.8, 1.8]) pole(0.012, 4.6, x, 4.75, 0); for (const s of [-1, 1]) { pole(0.02, 4.4, s * 1.36, 3.3, 0.3, 'x'); for (const zz of [-1.8, 0.2, 2.3]) pole(0.02, 0.85, s * 1.36, 2.9, zz); }
  const board = canvas(512, 256), tex = texture(board), face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }); for (const [x, zz, ry] of [[-1.5, 1.2, -Math.PI / 2], [1.5, 1.2, Math.PI / 2], [0, 2.6, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), face); m.position.set(x, 3.05, zz); m.rotation.y = ry; g.add(m); }
  g.traverse((m) => { m.raycast = () => {}; }); g.board = (a, b) => { const c = board.getContext('2d'); c.fillStyle = '#101418'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 130px sans-serif'; c.fillText(a, 256, 84); c.font = '700 66px sans-serif'; c.fillText(b, 256, 200); tex.needsUpdate = true; }; return g;
}

export class Committee {
  constructor(app) {
    this.app = app; const g = (this.group = new THREE.Group()); g.name = 'race'; g.visible = false; app.chart.group.add(g); this.t = 0; this._w = { h: 0, hd: 0, u: 0, w: 0 }; this.shown = null;
    const orange = new THREE.MeshStandardMaterial({ color: 0xff6a1f, roughness: 0.6 }), buoy = new THREE.LatheGeometry([[0, -0.5], [0.75, -0.45], [0.95, 0], [0.85, 1.5], [0.6, 2.3], [0, 2.4]].map(([x, y]) => new THREE.Vector2(x, y)), 20), add = (m) => { m.raycast = () => {}; g.add(m); return m; };
    this.beam = add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 70, 12, 1, true).translate(0, 37, 0), new THREE.MeshBasicMaterial({ color: 0xffa04d, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    this.band = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.3), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }))); this.buoys = Object.fromEntries([1, 2, 3].map((i) => [i, add(new THREE.Mesh(buoy, new THREE.MeshStandardMaterial({ color: markColour(i), roughness: 0.6 })))]));
    this.pin = add(new THREE.Group()); const can = new THREE.Mesh(buoy, orange), staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 8).translate(0, 2.4, 0), new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.6 })); can.scale.set(0.62, 0.45, 0.62); this.pinFlag = new Flag('orange'); this.pinFlag.mesh.visible = true; this.pinFlag.mesh.position.y = 3.4; this.pinFlag.mesh.scale.setScalar(0.75); this.pin.add(can, staff, this.pinFlag.mesh);
    // a finish line of its own (race.js, split): a mark at each end, each with a blue flag
    this.fins = [0, 1].map(() => { const m = add(new THREE.Group()), f = new Flag('blue'); f.mesh.visible = true; f.mesh.position.y = 3.4; f.mesh.scale.setScalar(0.75); const c = can.clone(), st = staff.clone(); m.add(c, st, f.mesh); m.flag = f; return m; });
    this.lamps = [0, 1, 2, 3, 4].map(() => ({ x: 0, y: 0, z: 0, on: false, next: false, white: false })); this.lamps[4].white = true;
  }
  _launch() { if (this.boat) return; this.boat = launch(); this.group.add(this.boat); this.flags = Object.fromEntries(Object.keys(DRAW).map((id) => { const f = new Flag(id); this.boat.add(f.mesh); return [id, f]; })); }

  /** The marks of a course the committee has set for itself, but for those that are a club's own buoys, still where the club has them (buoys.js). */
  _own(C, V, float) {
    const own = C.card === OWN, there = own ? this.app.buoys?.shown || [] : []; this.owns ||= {}; for (const k in this.owns) this.owns[k].visible = false; if (!own) return;
    for (const name of V.used) { const q = C.marks[name]; if (there.some((o) => Math.hypot(o.at[0] - q[0], o.at[1] - q[1]) < 5)) continue; let m = this.owns[name]; if (!m) { m = this.owns[name] = new THREE.Mesh(this.buoys[1].geometry, new THREE.MeshStandardMaterial({ color: markColour(name), roughness: 0.6 })); m.raycast = () => {}; this.group.add(m); } m.visible = true; float(m, q, 0.12); }
  }
  update(dt) {
    const { app } = this, R = app.race, V = R.view; this.t += dt; this.group.visible = !!V; for (const l of this.lamps) l.on = false; if (!V) return;
    this._launch(); const C = R.course, lv = app.tide.level, wx = app.wx, water = (x, z) => wx.water(x, z, this._w), night = 0.05 + 0.95 * app.sky.bright; if (this.shown !== C) { this.shown = C; this.boat.board(...R.face); }
    const float = (m, [x, z], k) => { const w = water(x, z); m.position.set(x, w.h + lv, z); m.rotation.set(w.u * k, 0, -w.w * k); }, lamp = (i, m, up, next) => Object.assign(this.lamps[i], { x: m.position.x, y: m.position.y + up, z: m.position.z, on: true, next });
    for (const i of [1, 2, 3]) { const m = this.buoys[i]; m.visible = !C.fixed && V.used.includes(i); if (m.visible) { float(m, V.marks[i], 0.12); lamp(i - 1, m, 2.7, V.mark === i && !V.done); } }
    this._own(C, V, float);
    if (C.fixed && !V.done) C.legs.slice(Math.max(0, R.next), Math.max(0, R.next) + 3).forEach((name, i) => { const [x, z] = C.marks[name], w = water(x, z); lamp(i, { position: { x, y: w.h + lv, z } }, 2.6, i === 0 && R.started); });      // the club's own buoys (buoys.js): lit, the next three
    this.fins.forEach((m, i) => { m.visible = !!V.fends; if (m.visible) { float(m, V.fends[i], 0.1); m.flag.mesh.rotation.y = -(wx.from * Math.PI) / 180 - Math.PI / 2 + 0.12 * Math.sin(this.t * 0.9 + i); m.flag.fly(this.t + i, wx.tws); } });
    float(this.pin, V.ends[0], 0.1); lamp(3, this.pin, 4.3, false); const wind = wx.tws, to = -(wx.from * Math.PI) / 180 - Math.PI / 2 + 0.12 * Math.sin(this.t * 0.9); this.pinFlag.mesh.rotation.y = to; this.pinFlag.fly(this.t, wind);
    // the signal boat rides to her anchor head to wind, and to the waves under her bow, stern and sides
    const [x, z] = V.ends[1], yaw = wx.from + 5 * Math.sin(this.t * 0.11), f = [Math.sin((yaw * Math.PI) / 180), -Math.cos((yaw * Math.PI) / 180)], h = (a, r) => water(x + f[0] * a - f[1] * r, z + f[1] * a + f[0] * r).h, bow = h(3.4, 0), aft = h(-4, 0), s = h(0, 1.3), p = h(0, -1.3), k = Math.min(1, dt * 3); this.ride ||= [0, 0, 0]; [(bow + aft + s + p) / 4, Math.atan2(bow - aft, 7.4), Math.atan2(p - s, 2.6) * 0.8].forEach((v, i) => { this.ride[i] += (v - this.ride[i]) * k; });
    this.boat.rotation.order = 'YXZ'; this.boat.position.set(x, this.ride[0] + lv, z); this.boat.rotation.set(this.ride[1], (-yaw * Math.PI) / 180, this.ride[2]); lamp(4, this.boat, 8.7, false);
    for (const id in this.flags) { const F = this.flags[id], want = R.flags.has(id) && !(R.over && id === 'N' && R.sinceOver > 60) ? 1 : 0, H = HOIST[id]; F.up += Math.max(-dt / 1.5, Math.min(dt / 1.5, want - F.up)); F.mesh.visible = F.up > 0.02; if (!F.mesh.visible) continue; F.mesh.position.set([0.06, -1.8, 1.8][H], H ? 3.4 + 2.8 * F.up : 5.4 + 2.5 * F.up, 0); F.mesh.rotation.y = to + (yaw * Math.PI) / 180; F.fly(this.t + H * 1.7, wind); }
    const aids = settings.raceAids && !V.done, at = V.mark ? V.marks[V.mark] : null; this.beam.visible = aids && !!at; if (at) this.beam.position.set(at[0], lv, at[1]); this.beam.material.opacity = 0.05 + 0.23 * app.sky.bright;
    this.band.visible = aids && !at; if (this.band.visible) { const L = C.split && R.started ? C.F : C; this.band.position.set(L.mid[0], lv + 0.35, L.mid[1]); this.band.scale.x = L.half * 2; this.band.rotation.y = Math.atan2(-C.right[1], C.right[0]); this.band.material.opacity = 0.37 * night + 0.03; }
  }
}
