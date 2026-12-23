// Everything on the boat that moves: sails, boom, sheets, wheel or tiller, telltales and wind arrows.
//
// Sail areas, corners and reefs come from specs.js; how far each sail swings, luffs and stalls comes from
// the physics. Positions here are boat coordinates turned into three.js ones: (t, y, -s).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { settings } from '../settings.js';
import { sheetingOf } from './sheeting.js';
import { LIKE, battensOf } from './specs.js';
import { isLight, battenAt, battenHold } from './aero.js';
import { Wreck } from './wreck.js';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, f) => a + (b - a) * f;
export const WHEEL_TURNS = 1.25;           // turns of the wheel from amidships to hard over
const STORM = ['storm', 'trysail'];       // storm sails: orange, and hoisted or lowered whole rather than rolled or reefed
const CAMBER = { storm: 0.08, trysail: 0.09, main: 0.1, jib: 0.11, genoa: 0.14, code0: 0.15, gennaker: 0.23, spinnaker: 0.3, symmetric: 0.24 };
const TWIST = { storm: 8, trysail: 8, main: 9, jib: 10, genoa: 12, code0: 12, gennaker: 14, spinnaker: 10, symmetric: 0 };
const belly = (u) => Math.pow(u, 0.75) * Math.pow(1 - u, 1.05) * 3.4;      // fullest about 40% back from the luff
const SHORT = 0.32;                        // a batten that does not run right across reaches this share of the chord in from the leech (est)
const smooth = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };

/** The cloths on offer: colour of the panels, the colour and pattern of the fibres, and how much lift they keep (TUNE.sailCloth = 0.95 is Dacron). */
export const CLOTHS = {
  dacron: { name: 'Dacron', base: '#f1efe8', line: 'rgba(70,80,90,.22)', lift: 0.95 },
  laminate: { name: 'Laminate', base: '#c9c6bd', line: 'rgba(40,44,50,.35)', scrim: 'rgba(40,44,50,.28)', lift: 0.98 },
  carbon: { name: 'Carbon membrane', base: '#2b2e33', line: 'rgba(200,205,210,.18)', scrim: 'rgba(120,128,138,.4)', lift: 1.0 },
  tanbark: { name: 'Tanbark', base: '#9a5a36', line: 'rgba(40,20,10,.3)', lift: 0.95 },
};
/** How a sail of two colours is cut: (g, W, H, a, b), the luff at the left and the head at the top. a is the cloth already there. */
export const CUTS = {
  plain: () => {},
  panels: (g, W, H) => { for (let i = 0; i < 8; i += 2) g.fillRect(0, (i * H) / 8, W, H / 8); },
  halves: (g, W, H) => g.fillRect(0, H / 2, W, H / 2),
  head: (g, W, H) => g.fillRect(0, 0, W, H * 0.3),
  radial: (g, W, H) => { for (let i = 0; i < 12; i += 2) { const p = (t) => { const x = t * (W * 2 + H * 1.4) - W * 0.2; return x < W ? [x, H * 0.0] : [W * 1.2, (x - W) * 0.8]; }; g.beginPath(); g.moveTo(0, H); g.lineTo(...p(i / 12)); g.lineTo(...p((i + 1) / 12)); g.fill(); } },
  chevron: (g, W, H) => { for (let i = 0; i < 3; i++) { const y = H * (0.25 + i * 0.22); g.beginPath(); g.moveTo(0, y); g.lineTo(W / 2, y + H * 0.1); g.lineTo(W, y); g.lineTo(W, y + H * 0.09); g.lineTo(W / 2, y + H * 0.19); g.lineTo(0, y + H * 0.09); g.fill(); } },
  sunrise: (g, W, H) => { for (let i = 0; i < 9; i++) { const q = (k) => -Math.PI + (k * Math.PI) / 9; if (i % 2) continue; g.beginPath(); g.moveTo(W / 2, H * 0.86); g.lineTo(W / 2 + Math.cos(q(i)) * H * 1.2, H * 0.86 + Math.sin(q(i)) * H * 1.2); g.lineTo(W / 2 + Math.cos(q(i + 1)) * H * 1.2, H * 0.86 + Math.sin(q(i + 1)) * H * 1.2); g.fill(); } g.beginPath(); g.ellipse(W / 2, H * 0.86, W * 0.24, H * 0.09, 0, 0, 7); g.fill(); g.fillRect(0, H * 0.86, W, H * 0.14); },
  checks: (g, W, H) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) g.fillRect((i * W) / 4, (j * H) / 10, W / 4, H / 10); },
};
const dark = (hex) => { const v = parseInt(hex.slice(1), 16); return 0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255) < 110; };
/** Weights of cloth: how much a sail flutters when it luffs. */
export const WEIGHTS = { light: 1.45, medium: 1, heavy: 0.65 };

/**
 * Draw a sail's cloth. look (optional): { cloth, window, number, logo (an image), logoOn: 'hull' | 'main' | 'both', and from the customizer
 * sails and kite ({ a, b, cut }: colours of their own for the white and the light sails), decals with their pictures in art }.
 * A headsail may have a window: a clear panel low down, to see under it.
 */
/**
 * A decal on a sail, in its true proportions: the picture on the cloth is stretched to the sail's shape, wide at the foot and
 * narrow at the head, so the decal is laid on it a strip at a time, each as much wider as the sail is narrower there.
 */
function stick(g, W, H, sail, d, c) {
  const [mw, mh] = sail.decal(d, c), t = document.createElement('canvas'), n = Math.ceil(Math.hypot(c.width, c.height)), q = t.getContext('2d'), m = (n * Math.max(mw, mh)) / Math.max(c.width, c.height);      // the picture tilted, in a square n px or m metres across
  t.width = t.height = n; q.translate(n / 2, n / 2); q.rotate((-(d.r || 0) * Math.PI) / 180); q.drawImage(c, -c.width / 2, -c.height / 2);
  const [s0, w0] = sail.span(d.v), mid = s0 + d.f * w0, strips = 48;
  for (let i = 0; i < strips; i++) {
    const v = d.v + ((0.5 - (i + 0.5) / strips) * m) / sail.P; if (v < 0 || v > 0.99) continue; const [s, w] = sail.span(v);
    g.drawImage(t, 0, (i * n) / strips, n, n / strips, ((mid - m / 2 - s) / w) * W, (1 - v) * H - (m / strips / sail.P) * H * 0.5, (m / w) * W, (m / strips / sail.P) * H + 0.6);
  }
}

function drawCloth(c, kind, battens, look = {}, sail = null) {
  const W = c.width, H = c.height, g = c.getContext('2d'), light = isLight(kind), gale = STORM.includes(kind), C = gale ? { base: '#f26a1b', line: 'rgba(90,30,0,.35)' } : CLOTHS[look.cloth] || CLOTHS.dacron;      // the racing rules ask for a highly visible colour
  g.clearRect(0, 0, W, H);
  g.fillStyle = light ? '#f6f7f7' : C.base; g.fillRect(0, 0, W, H);
  const own = gale ? null : light ? look.kite : look.sails;
  if (own) { g.fillStyle = own.a; g.fillRect(0, 0, W, H); g.fillStyle = own.b; CUTS[own.cut](g, W, H); }
  else if (light) { // a broad band of colour, so the big sails read from a distance
    g.fillStyle = '#1f7f93'; g.fillRect(0, H * 0.0, W, H * 0.2); g.fillStyle = '#f0b23c'; g.fillRect(0, H * 0.2, W, H * 0.06);
    if (kind === 'symmetric') for (const [x, y] of [[0, H], [W, H]]) { // the same either way round: radial panels from both clews
      g.fillStyle = '#1f7f93'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, H * 0.62); g.lineTo(Math.abs(x - W * 0.3), H * 0.7); g.closePath(); g.fill();
      g.fillStyle = '#f0b23c'; g.beginPath(); g.moveTo(x, y); g.lineTo(Math.abs(x - W * 0.3), H * 0.7); g.lineTo(Math.abs(x - W * 0.42), H * 0.82); g.closePath(); g.fill();
    }
  }
  if (!light && C.scrim) { // the load paths of a laminate: fibres fanning out from the corners
    g.strokeStyle = C.scrim; g.lineWidth = 2;
    for (let i = 0; i <= 14; i++) for (const [x0, y0] of [[0, H], [W, H], [0, 0]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo((i / 14) * W, y0 ? H * 0.15 : H * 0.85); g.stroke(); }
  }
  g.strokeStyle = light ? 'rgba(70,80,90,.22)' : C.line; g.lineWidth = 1.5;
  for (let i = 1; i < 16; i++) { const y = (i / 16) * H; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(W / 2, y + 12, W, y - 4); g.stroke(); }
  if (gale) { // heavy patches at the corners, the seams sewn three times, and the number on the trysail
    g.fillStyle = 'rgba(120,40,0,.28)'; for (const [x, y, r] of [[0, H, 0.16], [W, H, 0.2], [0, 0, 0.2]]) { g.beginPath(); g.ellipse(x, y, W * r * 2, H * r * 0.7, 0, 0, 7); g.fill(); }
    if (look.number && kind === 'trysail') { g.fillStyle = '#1a1208'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 84px -apple-system, "Segoe UI", Roboto, sans-serif'; g.fillText(look.number, W * 0.4, H * 0.7, W * 0.5); g.save(); g.translate(W * 0.4, H * 0.58); g.scale(-1, 1); g.fillText(look.number, 0, 0, W * 0.5); g.restore(); }
  }
  if (kind === 'main') { // the batten pockets, right across or in from the leech, each closed at the leech by a patch
    const { n, full } = battens;
    for (let i = 1; i <= n; i++) { const y = H - battenAt(i, n) * H, x = i > n - full ? 0 : W * (1 - SHORT); g.fillStyle = 'rgba(60,66,72,.38)'; g.fillRect(x, y - 5, W - x, 10); g.fillStyle = 'rgba(60,66,72,.55)'; g.fillRect(W - 30, y - 9, 30, 18); }
    g.fillStyle = 'rgba(60,66,72,.5)'; for (const r of [0.2, 0.38, 0.55]) for (let k = 0; k < 6; k++) g.fillRect(30 + k * 88, H - r * H, 7, 13);
    const ink = (look.sails ? dark(look.sails.a) : look.cloth === 'carbon') ? '#e9ecef' : '#1b2f4a';
    if (look.logo && (look.logoOn === 'main' || look.logoOn === 'both')) { const s = W * 0.42, k = s / Math.max(look.logo.width, look.logo.height); g.drawImage(look.logo, W * 0.16, H * 0.3, look.logo.width * k, look.logo.height * k); }
    if (look.number) { g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 120; do g.font = `800 ${size}px -apple-system, "Segoe UI", Roboto, sans-serif`; while (g.measureText(look.number).width > W * 0.55 && --size > 30);
      size *= Math.min(look.numberK || 1, (W * 0.86) / g.measureText(look.number).width); g.font = `800 ${size}px -apple-system, "Segoe UI", Roboto, sans-serif`;
      const x = Math.max(W * 0.32, W * 0.05 + g.measureText(look.number).width / 2), apart = Math.max(H * 0.06, size * 0.45);
      // one for each side, as on a real sail: the other side's is drawn mirrored and lower, so that it reads from there
      g.fillText(look.number, x, H * 0.56 + apart); g.save(); g.translate(x, H * 0.56 - apart); g.scale(-1, 1); g.fillText(look.number, 0, 0); g.restore(); }
  }
  if (look.window && !light && !gale && kind !== 'main') { // clear panel, low and a little aft of the luff
    g.clearRect(W * 0.18, H * 0.06, W * 0.34, H * 0.16); g.fillStyle = 'rgba(200,215,225,.22)'; g.fillRect(W * 0.18, H * 0.06, W * 0.34, H * 0.16);
    g.strokeStyle = 'rgba(60,66,72,.5)'; g.lineWidth = 6; g.strokeRect(W * 0.18, H * 0.06, W * 0.34, H * 0.16);
  }
  const place = kind === 'main' ? 'main' : light ? 'kite' : gale ? null : 'head';
  if (sail) (look.decals || []).forEach((d, i) => { const c = look.art?.[i]; if (c && d.on === place) stick(g, W, H, sail, d, c); });
  g.strokeStyle = 'rgba(60,66,72,.35)'; g.lineWidth = 12; g.strokeRect(0, 0, W, H);
}

function sailCloth(kind, battens) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; drawCloth(c, kind, battens);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const unit = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true);
const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function line(mat) { const m = new THREE.Mesh(unit, mat); m.castShadow = true; m.frustumCulled = false; return m; }
function stretch(m, a, b, r) {
  _d.subVectors(b, a); const L = _d.length() || 1e-3;
  m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(L));
}

/** Where the line from p to q would pass below an edge of the boat ({ s or t: where it runs, y: its height; t below 0: on the port side only }), the point on that edge; else nothing. */
function bend(p, q, { s, t, y }) {
  if (t < 0) { if (p.x > 0) return null; t = -t; }
  const f = s != null ? (-s - p.z) / (q.z - p.z) : (Math.sign(p.x) * t - p.x) / (q.x - p.x); if (!(f > 0.01 && f < 0.99)) return null;
  const at = new THREE.Vector3().lerpVectors(p, q, f); if (at.y >= y) return null; at.y = y; return at;
}
/** A rope through any number of points: straight between them, as a sheet under load is. */
class Rope {
  constructor(mat, r, n, group) { this.r = r; this.parts = Array.from({ length: n }, () => line(mat)); for (const m of this.parts) m.receiveShadow = true; group.add(...this.parts); this.points = []; }
  set(points) { this.points = points; this.parts.forEach((m, i) => { m.visible = i < points.length - 1; if (m.visible) stretch(m, points[i], points[i + 1], this.r); }); }
  hide() { this.points = []; for (const m of this.parts) m.visible = false; }
}

/** What a sheet bends round on its way aft: a bullseye where it is only nudged, a block where it turns. */
class Fittings {
  constructor(mat, r, n, group) {
    const eye = new THREE.TorusGeometry(0.42, 0.2, 8, 14), sheave = new THREE.CylinderGeometry(1, 1, 0.5, 16).rotateX(Math.PI / 2);
    this.r = r; this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(eye, mat); m.castShadow = true; m.visible = false; m.frustumCulled = false; m.userData = { eye, sheave }; group.add(m); return m; });
  }
  /** One at every bend of the rope from its `first` point on; its last point is the winch or cleat. */
  set(points, first) {
    this.all.forEach((m, i) => {
      const k = first + i; m.visible = k < points.length - 1; if (!m.visible) return;
      const p = points[k], a = _a.subVectors(p, points[k - 1]).normalize(), b = _b.subVectors(points[k + 1], p).normalize(), sharp = a.dot(b) < 0.82;      // turned by more than 35 degrees
      m.geometry = m.userData[sharp ? 'sheave' : 'eye']; m.scale.setScalar(this.r); m.position.copy(p);
      if (sharp) { _d.crossVectors(a, b).normalize(); m.position.addScaledVector(b.sub(a).normalize(), this.r * 0.9); } else _d.addVectors(a, b).normalize();
      m.quaternion.setFromUnitVectors(FORE, _d);
    });
  }
}
const FORE = new THREE.Vector3(0, 0, 1);

/** A soft sail on a fixed grid of points: rows run from foot to head, columns from luff to leech. */
class Sail {
  constructor(kind, luff, clew, area, opts = {}) {
    this.kind = kind; this.luff = luff; this.clew = clew;                  // luff: [foot, head] as [y, s]; clew: [y, s]
    this.pivot = opts.pivot; this.throat = opts.throat;                      // a main whose luff leaves the mast: the mast it swings about, and the corner a sprit sail's luff turns at (specs.js)
    const nu = (this.nu = opts.nu || 14), nv = (this.nv = opts.nv || 22);
    const [f, h] = luff, P = h[0] - f[0];
    this.P = P; this.foot = f[1] - clew[1];
    // Head width and round of the leech that make the flat area come out at the specified one
    const base = (b, top) => { let A = 0; const n = 60; if (kind !== 'main') { for (let i = 0; i < n; i++) A += Math.sin(Math.PI * Math.pow((i + 0.5) / n, 0.9)) / n; return 0.5 * Math.abs((h[0] - f[0]) * (clew[1] - f[1]) - (h[1] - f[1]) * (clew[0] - f[0])) + b * this.foot * A * (h[0] - clew[0]); }
      for (let i = 0; i < n; i++) A += this._chord((i + 0.5) / n, b, top) * (P / n); return A; };
    this.top = 0.02; this.round = 0;
    if (kind === 'main' && !this.throat) { const want = area / (P * this.foot); this.top = clamp(2 * (want - 0.075) - 1, 0.03, 0.45); }
    const a0 = base(0, this.top), a1 = base(1, this.top);
    this.round = clamp((area - a0) / (a1 - a0), -0.12, 0.9);
    const n = (nu + 1) * (nv + 1), g = (this.geometry = new THREE.BufferGeometry()), uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.push(i / nu, j / nv);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.battens = opts.battens ?? { n: 0, full: 0 }; this.hold = battenHold(this.battens); const map = sailCloth(kind, this.battens); this.flutter = 1;
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1 }));
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = `sail-${kind}`;
    this.t = Math.random() * 9;
  }
  /** Redraw the cloth for a new look (see drawCloth). */
  restyle(look) {
    const map = this.mesh.material.map; drawCloth(map.image, this.kind, this.battens, look, this); map.needsUpdate = true;
    const gale = STORM.includes(this.kind), clear = !!look.window && this.kind !== 'main' && !isLight(this.kind) && !gale;
    Object.assign(this.mesh.material, { transparent: clear, alphaTest: 0, emissiveIntensity: look.cloth === 'carbon' && !gale ? 0.03 : 0.1 }); this.mesh.material.needsUpdate = true;
    this.flutter = gale ? WEIGHTS.heavy : WEIGHTS[look.weight] ?? 1;
  }
  /** Where the luff is at fraction v of the height, metres forward of the stern. */
  _luff(v) {
    const [f, h] = this.luff, C = this.throat; if (!C) return mix(f[1], h[1], v);
    const t = (C[0] - f[0]) / (h[0] - f[0]); return v < t ? mix(f[1], C[1], v / t) : mix(C[1], h[1], (v - t) / (1 - t));
  }
  /** The sail laid flat, at fraction v of the way up: where its luff is, in metres towards the leech, and how wide it is. */
  span(v) { return [-this._luff(v), Math.max(0.05, this._chord(v, this.round, this.top))]; }
  /** How large a decal is on it, [width, height] in metres. */
  decal(d, c) { const k = (0.36 * Math.abs(this.foot) * d.k) / Math.max(c.width, c.height); return [c.width * k, c.height * k]; }
  _chord(v, b, top) { // width of the flat sail at fraction v of the way up, fore and aft, from the luff to the leech
    const [f, h] = this.luff, leech = this.kind === 'main' ? mix(this.clew[1], h[1] - top * this.foot, v) : mix(this.clew[1], h[1], v);
    return Math.max(0, this._luff(v) - leech + b * this.foot * Math.sin(Math.PI * Math.pow(v, 0.9)));
  }

  /**
   * angle: degrees off the centreline, + to starboard. side: leeward side. draw: what share of the sail is set
   * (main: hoisted and reefed share of the luff; headsail: unfurled share of the area).
   */
  update(dt, { angle, side, luff, stall, draw, flat = 1, wind = 8, twist = 0, aback = 0 }) {
    const main = this.kind === 'main', whole = STORM.includes(this.kind), up = whole ? Math.max(0.03, draw) : 1, [f, h] = this.luff, { nu, nv } = this, P = this.geometry.attributes.position.array;
    this.t += dt * clamp(0.5 + wind * 0.22, 1, 5);
    const roll = main || whole ? 0 : (1 - Math.sqrt(clamp(draw, 0, 1))) * this.foot, light = isLight(this.kind);
    const d = CAMBER[this.kind] * (main || !light ? 0.45 + 0.55 * flat : 1) * (1 - 0.65 * luff * (1 - 0.6 * this.hold)), tw = TWIST[this.kind] * (1 + Math.abs(angle) / 60) + twist, shake = (luff * 0.085 + 0.004 + stall * 0.006) * this.flutter * (1 - 0.5 * this.hold);
    // battens: stiff along their length, so the cloth at each one keeps the sail's curve and does not shake. aback: how many at the
    // top are still curved the old way, after a tack in light air (boat.js); the cloth above them is cambered to windward
    const { n: nb, full } = this.battens, gap = 1 / (nb + 0.6), turn = aback > 0 ? battenAt(nb - aback + 0.5, nb) : 2;
    const spar = angle * DEG;
    let o = 0;
    for (let j = 0; j <= nv; j++) {
      const q = j / nv, v = main ? 1 - draw + draw * q : q, yl = main ? f[0] + (this.P * draw) * q : mix(f[0], h[0], v * up), sl = main ? this._luff(q * draw) : mix(f[1], h[1], v * up);
      const chord = Math.max(0.015, this._chord(v, this.round, this.top) - roll), a = (angle + side * tw * Math.sin((v * Math.PI) / 2)) * DEG, ca = Math.cos(a), sa = Math.sin(a);
      const sag = light ? side * 0.075 * this.P * Math.sin(Math.PI * v) : main ? 0 : side * 0.008 * this.P * Math.sin(Math.PI * v);
      const rise = this.clew[0] - f[0], deep = d * (light ? 0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, v + 0.12)) : 1);
      const k = nb ? clamp(Math.round(q / gap), 1, nb) : 0, near = k ? Math.exp(-(((q - battenAt(k, nb)) / (0.22 * gap)) ** 2)) : 0, across = k > nb - full;      // the nearest batten, and how close
      const way = 1 - 2 * smooth((q - turn) / (0.7 * gap) + 0.5);       // 1, or -1 above the battens still the old way
      const fore = this.pivot == null ? 0 : sl - this.pivot;             // how far ahead of the mast this piece of the luff stands: it swings about the mast with its spar
      for (let i = 0; i <= nu; i++) {
        const u = i / nu, still = 1 - 0.92 * near * (across ? 1 : smooth((u - 1 + SHORT) / 0.08 + 1));
        const wave = still * (shake * u * Math.sin(this.t * 9 - u * 8 + v * 5) + shake * 0.5 * u * Math.sin(this.t * 14.3 - u * 13 - v * 9));
        const out = (side * way * deep * belly(u) + wave) * chord, back = u * chord;
        P[o++] = sag + sa * back + ca * out - Math.sin(spar) * fore;
        P[o++] = yl + rise * u * (1 - v);                              // the foot runs from the tack to the clew
        P[o++] = -sl + ca * back - sa * out + (1 - Math.cos(spar)) * fore;
      }
    }
    this._finish();
  }
  /** How torn it is, 0 to 1: rows of cloth are gone from somewhere back of the luff, and what is left between them streams as ribbons. */
  rip(torn) {
    const k = torn ? Math.max(1, Math.round(torn * 10)) : 0; if (k === (this.torn || 0)) return; this.torn = k; const { nu, nv } = this, idx = [];
    this.rows ||= Array.from({ length: nv }, () => [Math.random(), 0.12 + 0.5 * Math.random(), Math.random()]); const gap = 0.15 + k * 0.045;
    for (let j = 0; j < nv; j++) { const [r, from, end] = this.rows[j], lost = k && (r < gap || (j > 1 && j === Math.round(nv * 0.45))), last = k ? 1 - 0.055 * k * end : 1; for (let i = 0; i < nu; i++) { const u = i / nu; if ((lost && u > from) || u >= last) continue; const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } }
    this.geometry.setIndex(idx);
  }
  _finish() {
    if (this.torn) { const P = this.geometry.attributes.position.array, { nu, nv } = this, k = this.torn / 10, big = 0.05 * Math.abs(this.foot || 4) * (0.5 + k); for (let j = 1; j <= nv; j++) { const from = this.rows[Math.min(nv - 1, j)][1]; for (let i = 0; i <= nu; i++) { const w = Math.max(0, i / nu - from); if (!w) continue; const o = (j * (nu + 1) + i) * 3, p = this.t * 8 - w * 11 + j * 2.4; P[o] += big * 3 * w * Math.sin(p); P[o + 1] -= big * 3.5 * w * w * (1 + 0.6 * Math.sin(p * 1.3 + j)); P[o + 2] += big * w * Math.cos(p * 0.8); } } }
    this.geometry.attributes.position.needsUpdate = true; this.geometry.computeVertexNormals();
  }
  /** Boat-space point of the grid, u along the chord and v up the sail, both 0..1. */
  at(u, v, out) { const i = Math.round(v * this.nv) * (this.nu + 1) + Math.round(u * this.nu); return out.fromBufferAttribute(this.geometry.attributes.position, i); }
  /** The corner the sheet is made fast to (headsails). */
  clew3(out) { return this.at(1, 0, out); }
  dispose() { this.geometry.dispose(); this.mesh.material.map.dispose(); this.mesh.material.dispose(); }
}

/**
 * A symmetric spinnaker: held by three corners only. Its two clews are alike, port and starboard; in a gybe the one that was held
 * by the pole becomes the sheet's and the sail stays ahead of the boat. Columns run from the windward edge to the leeward one.
 */
class Kite extends Sail {
  constructor(h) { super(h.kind, [h.tack, h.head], h.clew, h.area, { nu: 18, nv: 24 }); this.h = h; this.ends = null; }
  span(v) { const w = Math.max(0.05, Math.pow(Math.max(0, 1 - Math.pow(v, 1.8)), 0.8) * this.h.foot); return [-w / 2, w]; }
  update(dt, { angle, side, luff, stall, draw, wind = 8, hold = [0, ...this.h.tack] }) {
    const { nu, nv, h } = this, P = this.geometry.attributes.position.array, a = angle * DEG, k = dt && this.ends ? 1 - Math.exp(-dt * 1.6) : 1; this.t += dt * clamp(0.5 + wind * 0.22, 1, 5);
    // where the corners want to be: one at the pole's end, the other out along the sail's angle, lifting as the sail fills
    const T = new THREE.Vector3(hold[0], hold[1], -hold[2]), C = new THREE.Vector3(hold[0] + Math.sin(a) * h.foot, h.clew[0] - luff * 0.1 * h.foot, -hold[2] + Math.cos(a) * h.foot), [port, stbd] = side > 0 ? [T, C] : [C, T];
    this.side = side; this.hold = T;
    if (!this.ends) this.ends = [port.clone(), stbd.clone()]; else { this.ends[0].lerp(port, k); this.ends[1].lerp(stbd, k); }
    const [A, B] = side > 0 ? this.ends : [this.ends[1], this.ends[0]], H = new THREE.Vector3(0, h.head[0], -h.head[1]), chord = _a.subVectors(B, A).setY(0), W = chord.length(); chord.normalize();
    const n = new THREE.Vector3(side * chord.z, 0, -side * chord.x), rise = h.head[0] - h.tack[0], set = 0.12 + 0.88 * clamp(draw, 0, 1), full = CAMBER.symmetric * (1 - 0.45 * luff), shake = (luff * 0.06 + 0.004 + stall * 0.006) * this.flutter;
    let o = 0;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, w = Math.pow(Math.max(0, 1 - Math.pow(v, 1.8)), 0.8) * set, fly = 0.15 * rise * Math.sin(Math.PI * Math.pow(v, 0.85)) * set * (1 - 0.4 * luff);
      for (let i = 0; i <= nu; i++) {
        const u = i / nu, f = 0.5 + (u - 0.5) * w, curl = luff * 0.16 * Math.max(0, 1 - u / 0.35) * Math.sin(Math.PI * Math.min(1, v + 0.15));      // the windward edge falls in first
        const out = (full * 4 * u * (1 - u) * (w / set) - curl + shake * Math.sin(this.t * 9 - u * 8 + v * 5) * Math.sin(Math.PI * u)) * W * set + fly;
        P[o++] = mix(A.x + (B.x - A.x) * f, H.x, v) + n.x * out;
        P[o++] = mix(A.y + (B.y - A.y) * f, H.y, v) + 0.1 * W * 4 * u * (1 - u) * Math.pow(1 - v, 3);
        P[o++] = mix(A.z + (B.z - A.z) * f, H.z, v) + n.z * out;
      }
    }
    this._finish();
  }
}

export class Rig {
  constructor(model, spec, materials) {
    this.model = model; this.spec = spec;
    this.group = new THREE.Group(); this.group.name = 'sailing-rig';
    model.group.add(this.group);
    const M = spec.main; this.pivot = M.pivot ?? M.neck[1];
    this.main = new Sail('main', [M.neck, M.head], M.clew, M.area, { nv: 26, battens: battensOf(spec), pivot: M.pivot, throat: M.throat });
    this.group.add(this.main.mesh);
    this.heads = spec.headsails.map((h) => { const s = h.pole ? new Kite(h) : new Sail(h.kind, [h.tack, h.head], h.clew, h.area, { nu: 14, nv: 24 }); s.mesh.visible = false; this.group.add(s.mesh); return s; });
    const Y = spec.trysail; this.trysail = Y ? new Sail('trysail', [Y.tack, Y.head], Y.clew, Y.area, { nu: 12, nv: 16 }) : null; if (Y) { this.trysail.mesh.visible = false; this.group.add(this.trysail.mesh); }

    // the stack of mainsail lying on the boom when reefed or lowered
    this.stack = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 4, 12).rotateX(Math.PI / 2), materials.canvas);
    this.stack.castShadow = true; this.stack.frustumCulled = false; this.group.add(this.stack);
    const rope = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.9 }), red = new THREE.MeshStandardMaterial({ color: 0xb5483a, roughness: 0.9 });
    this.rope = rope; this.r = spec.mono ? 0.005 : 0.008; this.sheeting = sheetingOf(model.id, spec, LIKE);
    // a symmetric spinnaker is sheeted to the quarter like the boat's other light sail, unless it has an entry of its own; the guy or tack lines are blue
    const lead = spec.headsails.filter((h) => !h.pole && (isLight(h.kind) || h.kind === 'code0')).map((h) => this.sheeting[h.id]).filter(Boolean).at(-1); if (lead && !this.sheeting.symmetric) this.sheeting = { ...this.sheeting, symmetric: lead };
    this.mainSheet = [new Rope(rope, this.r, 2, this.group), new Rope(rope, this.r, 2, this.group)]; this.jibSheets = [new Rope(red, this.r, 14, this.group), new Rope(red, this.r, 14, this.group)];
    // the block the headsail's sheet turns in: it stands on the track and follows the car
    this.car = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.4, 8, 16).scale(1, 1, 0.8).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.5 })); this.car.scale.setScalar(spec.mono && spec.lwl < 9 ? 0.026 : 0.042); this.car.castShadow = true; this.group.add(this.car);
    this.drum = new THREE.Mesh(new THREE.LatheGeometry([[0.075, -0.09], [0.075, -0.07], [0.052, -0.04], [0.048, 0.02], [0.06, 0.05], [0.06, 0.075], [0, 0.075]].map(([r, y]) => new THREE.Vector2(r, y)), 24), this.car.material); this.drum.castShadow = true; this.drum.visible = false; this.group.add(this.drum);   // a sheet winch
    this.fittings = new Fittings(this.car.material, this.car.scale.x, 12, this.group);

    // where the sheets come down to the boat: drop a plumb line on to the deck
    const solid = []; model.group.traverse((m) => { if (m.isMesh && m !== model.navMesh && !this.group.getObjectById(m.id) && !m.material.transparent && !m.userData.extra && !inPart(m, model)) solid.push(m); });
    const ray = new THREE.Raycaster(), deckAt = (t, s, from, low) => { ray.set(_a.set(t, from, -s), _b.set(0, -1, 0)); ray.far = from + 1; const hit = ray.intersectObjects(solid, false)[0]; return new THREE.Vector3(t, hit ? Math.max(low, hit.point.y) : low, -s); };
    model.group.updateMatrixWorld(true);
    // A monohull may give these in spec.fit (boat coordinates); otherwise they are the Monohull 25's.
    const F = spec.fit || {}, bv = (p) => new THREE.Vector3(p[0], p[1], -p[2]);
    this.traveller = F.traveller ? bv(F.traveller) : spec.mono ? new THREE.Vector3(0, 1.06, -0.07) : deckAt(0, M.clew[1] + 0.35, M.clew[0] - 0.25, 1);
    const own = this.sheeting.main; if (own) this.ends = own.ends.map(bv);
    const beam = spec.mono ? 1.0 : spec.hull.c; this.track = own ? own.track : spec.mono ? (F.track ?? 0.3) : spec.hull.c * 0.75;   // half the length of the traveller track
    this.leads = spec.headsails.map((h) => [-1, 1].map((sd) => {
      const W = this.sheeting[h.id]; if (W?.track) return new THREE.Vector3(0, W.track.y, -W.track.s); if (W?.car) return sd < 0 && W.carPort ? bv(W.carPort) : new THREE.Vector3(sd * W.car[0], W.car[1], -W.car[2]);
      if (h.kind === 'storm') return deckAt(sd * (spec.mono ? Math.min(1.9, (F.lead ?? 0.95) + 0.15) : beam), h.clew[1] - 0.5, h.clew[0] + (spec.mono ? 0.4 : 1), spec.hull.deck - 0.1);      // out to the side and well forward, clear of the coachroof
      const t = h.kind === 'jib' && !spec.mono ? 0.9 : h.kind === 'genoa' && !spec.mono ? 1.75 : spec.mono ? (F.lead ?? 0.95) : beam * 1.12, s = h.kind === 'jib' && !spec.mono ? h.clew[1] - 0.25 : Math.max(spec.mono ? (F.leadAft ?? 1.9) : 2.2, h.clew[1] - (spec.mono ? 1 : 1.6));
      return deckAt(sd * t, s, h.clew[0] + (spec.mono ? 0.4 : 2.2), spec.hull.deck - 0.1);
    }));

    // the trysail is sheeted to the quarters, clear of the boom, where the light sails are
    const Q = this.sheeting.trysail?.car || lead?.car || [spec.mono ? (F.traveller ? spec.hull.deckHalf[0][1] * 0.85 : 0.8) : spec.hull.c + 0.5, 0, spec.mono ? 1 : 1.6]; this.quarters = [-1, 1].map((sd) => (Q[1] ? new THREE.Vector3(sd * Q[0], Q[1], -Q[2]) : deckAt(sd * Q[0], Q[2], spec.hull.deck + 1.2, spec.hull.deck - 0.1)));

    const K = spec.headsails.find((h) => h.pole); this.kite = null;
    if (K) {
      const blue = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.9 }), P = K.pole, k = this.kite = { i: spec.headsails.indexOf(K), P, guys: [8, 3, 3].map((n) => new Rope(blue, this.r, n, this.group)) };
      if (P.beam) k.bows = [-1, 1].map((sd) => deckAt(sd * P.beam, this.sheeting.guy ?? K.tack[1] - 0.45, K.tack[0] + 0.5, spec.hull.deck - 0.4));
      else {
        k.pole = new THREE.Mesh(new THREE.CapsuleGeometry(clamp(P.len * 0.009, 0.028, 0.055), 1, 4, 14), new THREE.MeshStandardMaterial({ color: 0xc9cdd1, roughness: 0.35, metalness: 0.7 })); k.pole.castShadow = true; k.pole.frustumCulled = false; this.group.add(k.pole);
        k.down = deckAt(0, P.s + P.len * 0.55, K.tack[0] - 0.2, spec.hull.deck - 0.2); k.lift = new THREE.Vector3(0, mix(K.tack[0], K.head[0], 0.4), -P.s - 0.3);
        const s = this.sheeting.guy ?? (F.shroud ? F.shroud[2] - 0.5 : M.neck[1] - 0.5), hd = spec.hull.deckHalf, half = hd.reduce((m, [x, t], i) => (i && x >= s && hd[i - 1][0] < s ? mix(hd[i - 1][1], t, (s - hd[i - 1][0]) / (x - hd[i - 1][0])) : m), hd[0][1]);
        k.rail = [-1, 1].map((sd) => deckAt(sd * (half - 0.08), s, spec.hull.deck + 1.2, spec.hull.deck - 0.1).add(new THREE.Vector3(0, 0.12, 0)));       // the guy is hauled down to the rail at her widest, then runs aft
      }
    }

    // the whisker pole for a jib or genoa: it slides out to the clew
    const R = 0.0065 * (spec.main.neck[1] > 6 ? 5 : 3.4), alloy = new THREE.MeshStandardMaterial({ color: 0xc9cdd1, roughness: 0.35, metalness: 0.7 }), tube = (r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), alloy); m.castShadow = true; m.frustumCulled = false; m.visible = false; this.group.add(m); return m; };
    this.whisker = { tubes: [tube(R * 1.25), tube(R)], lift: new Rope(rope, this.r, 1, this.group) };

    this.tails = spec.headsails.map((h) => [-1, 1].map((sd) => { const W = this.sheeting[h.id]; return W?.car ? (sd < 0 && W.port ? W.port : (W.stbd || []).map(([t, y, s]) => [sd * t, y, s])).map(bv) : []; }));

    // telltales: wool on the luff of the headsail, on both sides, and on the shrouds near eye level
    this.wool = { lee: new THREE.MeshBasicMaterial({ color: 0x1f9d55, side: THREE.DoubleSide }), wind: new THREE.MeshBasicMaterial({ color: 0xd8342b, side: THREE.DoubleSide }) };
    this.wool.leech = new THREE.MeshBasicMaterial({ color: 0xf0a020, side: THREE.DoubleSide });
    const pair = (set, sail, vs) => vs.flatMap((v) => ['wind', 'lee'].map((which) => ({ set, sail, v, which, mesh: this._yarn(this.wool[which]), ph: Math.random() * 9 })));
    const leech = (set, sail, vs) => vs.map((v) => ({ set, sail, v, which: 'leech', mesh: this._yarn(this.wool.leech), ph: Math.random() * 9 }));
    this.tales = [
      ...pair('headLuff', 'head', [0.14, 0.3, 0.5, 0.7]),           // wool a hand's breadth back from the luff, both sides
      ...leech('headLeech', 'head', [0.25, 0.5, 0.75]),            // ribbons on the leech: streaming aft or curled behind the sail
      ...pair('mainLuff', 'main', [0.3, 0.55, 0.8]),
      ...leech('mainLeech', 'main', this.main.battens.n >= 4 ? [0.25, 0.5, 0.75, 1].map((f) => battenAt(Math.round(f * this.main.battens.n), this.main.battens.n)) : [0.2, 0.4, 0.6, 0.82]),        // at the batten ends; the top one is the one to watch
    ];
    const shroud = F.shroud ? [F.shroud] : spec.mono ? [[0.93, 2.3, 4.4]] : [[spec.hull.c * 1.12, spec.hull.deck + 2.1, M.neck[1] - 1.7]];
    this.yarns = [-1, 1].map((sd) => ({ at: new THREE.Vector3(sd * shroud[0][0], shroud[0][1], -shroud[0][2]), mesh: this._yarn(this.wool.wind), ph: sd }));

    // arrow at the masthead that points into the apparent wind
    const k = spec.mono ? 0.45 : 1.1, arrow = mergeGeometries([
      new THREE.CylinderGeometry(0.012, 0.012, 1, 6).rotateX(Math.PI / 2), new THREE.ConeGeometry(0.06, 0.2, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.55), new THREE.BoxGeometry(0.012, 0.16, 0.24).translate(0, 0, 0.42),
    ].map((g) => g.toNonIndexed()));
    this.vane = new THREE.Mesh(arrow, new THREE.MeshBasicMaterial({ color: 0xff5a36 })); this.vane.scale.setScalar(k);
    const top = M.mast || M.head; this.vane.position.set(0, top[0] + (spec.mono ? 0.35 : 1.1), -top[1]); this.group.add(this.vane);

    // steering gear
    this.wheels = Object.entries(model.parts).filter(([n]) => n.startsWith('wheel')).map(([, p]) => ({ at: new THREE.Vector3(p.at[0], p.at[1], -p.at[2]), r: p.r, tilt: p.tilt || 0, group: p.group }));
    this.tiller = model.parts.rudder ? { at: new THREE.Vector3(model.parts.rudder.at[0], F.tiller?.[0] ?? 1.07, -model.parts.rudder.at[2]), length: F.tiller?.[1] ?? 1.17, group: model.parts.rudder.group } : null;
    // a beach cat has a rudder on each hull, joined by a bar that both tillers and the helmsman's extension hang on
    this.blades = ['rudder0', 'rudder1'].map((k) => model.parts[k]).filter(Boolean).map((p) => ({ at: new THREE.Vector3(p.at[0], p.at[1], -p.at[2]), group: p.group }));
    if (model.parts.tillerbar) { const p = model.parts.tillerbar; this.tiller = { at: new THREE.Vector3(p.at[0], p.at[1], -p.at[2]), length: p.length, group: p.group, bar: true }; }
    for (const w of this.wheels) { // a ribbon on the king spoke shows where amidships is
      w.mark = new THREE.Mesh(new THREE.TorusGeometry(w.r, 0.0235, 8, 8, 0.24).rotateZ(Math.PI / 2 - 0.12).rotateX(w.tilt).translate(w.at.x, w.at.y, w.at.z), new THREE.MeshStandardMaterial({ color: 0xf2efe4, roughness: 0.8 }));
      w.group.add(w.mark);
    }
    // daggerboards: the model's piece above the deck, a blade under the hull, and a strap to lift it by
    this.boards = [0, 1].filter((i) => model.parts[`board${i}`]).map((i) => {
      const p = model.parts[`board${i}`], at = new THREE.Vector3(p.at[0], p.at[1], -p.at[2]), B = { i, at, top: p.top, tip: p.tip, group: p.group, y: at.y };
      p.group.traverse((m) => { if (m.isMesh) m.material = materials.gel; });                         // no cover on it under sail
      if (p.tip == null) { B.blade = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, -0.5, 0), materials.gel); B.blade.position.set(Math.sign(at.x) * spec.hull.c, 0, -spec.keel.s); this.group.add(B.blade); }
      B.strap = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd85b14, roughness: 0.8 })); B.strap.castShadow = true; this.group.add(B.strap);
      return B;
    });
    this.keel = model.parts.keel || null;
    for (const o of [this.stack, this.car]) o.receiveShadow = true;
    this.clock = 0; this.wreck = new Wreck(model, this, spec);
  }

  _yarn(mat) {
    const n = 6, g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage)), idx = [];
    for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.group.add(m); return m;
  }
  /** Lay a yarn from a point along a direction, hanging and flapping as told. */
  _blow(mesh, from, dir, len, limp, flap, t) {
    const big = { normal: 1, large: 2.2, huge: 4 }[settings.taleSize] || 1; len *= Math.sqrt(big);
    const P = mesh.geometry.attributes.position, n = P.count / 2, w = 0.006 * big; let x = from.x, y = from.y, z = from.z;
    for (let i = 0; i < n; i++) {
      P.setXYZ(i * 2, x, y + w, z); P.setXYZ(i * 2 + 1, x, y - w, z);
      const k = len / (n - 1), wob = flap * Math.sin(t * 16 + i * 1.1) * (i / n);
      x += (dir.x * (1 - limp) + wob * dir.z) * k; z += (dir.z * (1 - limp) - wob * dir.x) * k; y += (dir.y * (1 - limp) - limp + flap * 0.8 * Math.cos(t * 13 + i)) * k;
    }
    P.needsUpdate = true;
  }

  update(dt, boat) {
    const c = boat.c, S = this.spec, M = S.main, parts = this.model.parts; this.clock += dt;
    const D = boat.damage, down = !!D.mast; this.main.rip(D.main.torn); this.trysail?.rip(D.trysail.torn); this.heads.forEach((s, i) => s.rip(D.heads[i].torn)); if (down || this.wreck.up) this.wreck.update(dt, boat);
    const up = boat.hoisted, keep = boat.reefNow, ms = boat.sails.main, js = boat.sails.jib, aws = ms.aws ?? boat.out.aws * 0.51;
    // ---- boom and mainsail
    const gather = clamp(up * 4, 0, 1), angle = boat.boom * gather, a = angle * DEG;
    for (const p of [parts.boom]) if (p) { p.group.position.set(0, 0, -this.pivot).applyAxisAngle(UP, a).negate().add(_a.set(0, 0, -this.pivot)); p.group.rotation.y = a; }
    this.model.boomAt = a; this.model.extras?.swing(a, down);
    const stowed = up < 0.04 && Math.abs(angle) < 0.5;
    if (parts.mainStow) parts.mainStow.group.visible = stowed && !down;
    this.main.mesh.visible = up > 0.04;
    const B = this.main.battens, aback = B.full && ms.bent != null ? Math.abs((ms.fill > 0 ? B.full : 0) - ms.bent) : 0;      // battens still curved the old way: see _battens in boat.js
    if (this.main.mesh.visible) this.main.update(dt, { angle, side: ms.side, luff: ms.luff, stall: ms.stall, draw: Math.max(0.03, up * keep), flat: boat.shape?.main.depth ?? 1, twist: boat.shape?.main.twist ?? 0, wind: aws, aback });
    const E = this.pivot - M.clew[1], onBoom = (d, lift, out) => out.set(Math.sin(a) * d, mix(M.neck[0], M.clew[0], d / E) + lift, -this.pivot + Math.cos(a) * d);
    const bulk = (S.mono ? Math.min(0.085, 0.03 * E) : Math.min(0.2, 0.04 * E)) * (0.35 + 0.65 * Math.sqrt(clamp(1 - up * keep, 0, 1)));
    this.stack.visible = !stowed || down;
    onBoom(E * 0.5, (S.mono ? 0.06 : 0.13) + bulk * 0.75, this.stack.position); this.stack.rotation.set(Math.atan2(M.clew[0] - M.neck[0], E) * -1, a, 0, 'YXZ'); this.stack.scale.set(bulk, bulk * 1.15, E * 0.31);
    this.mainSheet.forEach((l, i) => {
      for (const m of l.parts) m.material = this.model.extras?.sheet || this.rope;
      if (stowed) return l.hide();
      const W = this.sheeting.main, slide = Math.sign(angle) * this.track * clamp(c.car / boat.carMax, 0, 1), p = new THREE.Vector3(), q = new THREE.Vector3();
      onBoom(E * (W ? W.block : S.mono ? 1.02 : 0.93), -(W?.drop ?? 0.1), p); if (W) { q.copy(this.ends[i % this.ends.length]); if (this.ends.length < 2) q.x += i ? 0.03 : -0.03; } else q.copy(this.traveller).x += (i ? 1 : -1) * (S.mono ? 0.02 : 0.5);
      q.x += slide; const over = W?.over && bend(p, q, W.over); l.set(over ? [p, over, q] : [p, q]); if (parts.car_main) parts.car_main.group.position.x = slide;
    });

    // ---- headsails
    const set = boat.unfurled > 0.03 ? c.headsail : -1;
    this.heads.forEach((s, i) => {
      s.mesh.visible = i === set;
      if (i === set) s.update(dt, { angle: boat.jib, side: js.side, luff: js.luff, stall: js.stall, draw: boat.unfurled, flat: boat.shape?.jib.depth ?? 1, twist: boat.shape?.jib.twist ?? 0, wind: js.aws ?? aws, hold: s.h && boat.poleEnd(s.h) });
      else if (s.ends) s.ends = null;
    });
    this._trysail(dt, boat, aws); this._jury(dt, boat, aws); this._pole(set, Math.abs(boat.poleSide) > 0.9); this._whisker(set, boat);
    for (const [name, p] of Object.entries(parts)) if (name.startsWith('jibStow')) p.group.visible = !down && !(set >= 0 && S.headsails[set].kind !== 'storm' && (name === 'jibStow' ? set === 0 || S.mono : name === `jibStow_${S.headsails[set].id}`));
    this.car.visible = this.drum.visible = false; this.fittings.set([], 0);
    const aft = (c.lead || 0) * (S.lwl < 6 ? 0.18 : S.mono ? 0.25 : 0.45), moved = { p: 0, s: 0 };
    this.jibSheets.forEach((l, i) => {
      const sd = i ? 1 : -1; if (set < 0 || sd !== js.side) return this._jurySheet(l, i, sd === js.side && D.jury > 0.1);      // the slack one is left out
      const sail = this.heads[set], h = S.headsails[set], T = this.sheeting[h.id]?.track, p = new THREE.Vector3(), q = this.leads[set][i].clone(); sail.clew3(p);
      if (T) { q.x = clamp(p.x * 0.9, -T.half, T.half); q.z = -(T.s + (T.bow || 0) * q.x * q.x); } else { q.z -= aft; moved[i ? 's' : 'p'] = -aft; }
      const own = T ? parts.car_self : this.sheeting[h.id]?.fitted && parts[i ? 'car_s' : 'car_p'], route = [p, q, ...this.tails[set][i]];         // the model's own car, or one drawn here
      if (T && own) { q.y = own.at[1]; own.group.position.set(q.x - own.at[0], 0, q.z + own.at[2]); }
      const edge = (T || this.sheeting[h.id])?.over, over = edge && bend(p, q, edge); if (over) route.splice(1, 0, over);
      this.car.visible = !own; this.car.position.copy(q); l.set(route); this.fittings.set(route, over ? 3 : 2);
      if ((this.drum.visible = !!this.sheeting[h.id]?.winch)) this.drum.position.copy(route.at(-1));
    });
    for (const k of ['p', 's']) if (parts[`car_${k}`]) parts[`car_${k}`].group.position.z = moved[k];

    // ---- telltales
    const on = new Set(settings.tales);
    for (const w of this.tales) {
      const head = w.sail === 'head', sail = head ? this.heads[set] : this.main, st = head ? js : ms;
      w.mesh.visible = on.has(w.set) && (head ? set >= 0 && boat.unfurled > 0.5 : this.main.mesh.visible && up * keep > w.v + 0.05); if ((head ? D.heads[set]?.torn : D.main.torn) > 0) w.mesh.visible = false; if (!w.mesh.visible) continue;
      const v = head ? w.v : w.v / Math.max(0.05, up * keep), row = Math.min(sail.nv, Math.round(v * sail.nv)) * (sail.nu + 1), P = sail.geometry.attributes.position, N = sail.geometry.attributes.normal;
      const calm = clamp(1.4 - (st.aws ?? 5) / 2.5, 0, 0.9), len = S.mono ? 0.16 : 0.3;
      if (w.which === 'leech') {
        // off the leech: streams straight aft while the flow leaves the sail cleanly; when the leech is too closed (sheeted too hard,
        // too little twist) or the sail is stalled, the upper ones curl round behind it to leeward; when luffing they flap
        const j = row + sail.nu; _a.fromBufferAttribute(P, j); _d.copy(_a).sub(_b.fromBufferAttribute(P, j - 2)).normalize(); _b.fromBufferAttribute(N, j); if (_b.x * st.side < 0) _b.negate();
        const twist = boat.shape?.[head ? 'jib' : 'main'].twist ?? 0, closed = clamp((w.v - 0.35) * Math.max(0, 5 - twist) / 6, 0, 0.8), stall = clamp(Math.max(st.stall, st.flow?.sep ?? 0) * 2 + closed, 0, 1);
        _d.addScaledVector(_b, 1.6 * stall).normalize();
        this._blow(w.mesh, _a, _d, len * 1.3, Math.max(calm, stall * 0.5), 0.05 + clamp(st.luff * 1.4, 0, 1) * 0.8 + stall * 0.25, this.clock + w.ph);
        continue;
      }
      const j = row + 2; _a.fromBufferAttribute(P, j); _b.fromBufferAttribute(N, j); if (_b.x * st.side < 0) _b.negate();
      _d.fromBufferAttribute(P, j + 4).sub(_a).normalize();
      const out = w.which === 'lee' ? 1 : -1; _a.addScaledVector(_b, 0.02 * out); _d.addScaledVector(_b, 0.06 * out).normalize();
      const trouble = w.which === 'lee' ? clamp(Math.max(st.stall, st.flow?.sep ?? 0) * 2.2, 0, 1) : clamp(st.luff * 1.6, 0, 1);      // the leeward ones lift while the air is off that side: stalled, or shaken off and not back yet
      this._blow(w.mesh, _a, _d, len, Math.max(calm, trouble * 0.45), 0.06 + trouble * 0.9, this.clock + w.ph);
    }
    for (const y of this.yarns) y.mesh.visible = on.has('shrouds') && !down;
    const awa = (boat.out.awa || 0) * DEG, V = boat.out.aws || 0; _d.set(-Math.sin(awa), 0, Math.cos(awa));
    const dir = _d.clone(); for (const y of this.yarns) this._blow(y.mesh, y.at, dir, S.mono ? 0.22 : 0.4, clamp(1.1 - V / 9, 0, 0.95), clamp(V / 60, 0.03, 0.35), this.clock + y.ph);
    this.vane.rotation.y = -awa; this.vane.visible = !down;

    // ---- daggerboards, swing keel
    for (const B of this.boards) {
      const deep = boat.draft(B.i), top = B.top - (deep - S.keel.draftUp) + (B.tip == null ? 0 : -B.tip - S.keel.draftUp);      // height of its head now
      if (B.tip != null) B.group.position.y = top - B.top;                                                   // a whole board slides
      else { // only the part above the deck is modelled: shorten it as it goes down, and lengthen the blade below
        const k = (top - B.at.y) / (B.top - B.at.y); B.group.visible = k > 0.01; B.group.scale.y = Math.max(0.01, k); B.group.position.y = B.at.y * (1 - B.group.scale.y);
        const root = boat.hull.tMax - 0.08, L = deep - root; B.blade.visible = L > 0.02; B.blade.position.y = -root; B.blade.scale.set(0.045, Math.max(0.02, L), S.keel.chord / 2);
      }
      B.y = Math.max(B.at.y, top); B.strap.position.set(B.at.x, B.y + 0.06, B.at.z);
    }
    if (this.keel) { // swings aft and up about its pin
      const g = this.keel.group, r = this.keel.root, k = (-boat.draft(0) - r) / (-S.keel.draft - r), lean = (1 - boat.boards[0]) * 0.27; g.matrixAutoUpdate = false;
      g.matrix.set(1, 0, 0, 0, 0, k, 0, r * (1 - k), 0, -lean, 1, lean * r, 0, 0, 0, 1); g.matrixWorldNeedsUpdate = true;
    }

    // ---- steering
    const turn = -boat.wheel * WHEEL_TURNS * 2 * Math.PI;
    for (const w of this.wheels) { // spin about the wheel's own, slightly tilted, axle
      w.group.matrixAutoUpdate = false;
      w.group.matrix.makeTranslation(w.at.x, w.at.y, w.at.z).multiply(_m1.makeRotationX(w.tilt)).multiply(_m1.makeRotationZ(turn)).multiply(_m1.makeRotationX(-w.tilt)).multiply(_m1.makeTranslation(-w.at.x, -w.at.y, -w.at.z));
      w.group.matrixWorldNeedsUpdate = true;
    }
    for (const b of this.blades) { const { group: g, at: p } = b, a = boat.rudder; g.rotation.y = a; g.position.set(p.x - Math.cos(a) * p.x - Math.sin(a) * p.z, 0, p.z - Math.cos(a) * p.z + Math.sin(a) * p.x); }
    if (this.tiller?.bar) { const T = this.tiller; T.group.position.set(-Math.sin(boat.rudder) * T.length, 0, (1 - Math.cos(boat.rudder)) * T.length); }
    else if (this.tiller) { const g = this.tiller.group, p = this.tiller.at; g.rotation.y = boat.rudder; g.position.set(-Math.sin(boat.rudder) * p.z, 0, p.z - Math.cos(boat.rudder) * p.z); }
  }

  /** The trysail, and its sheets to the two quarters: the leeward one draws, the other lies slack and is not drawn. */
  _trysail(dt, boat, aws) {
    const s = this.trysail; if (!s) return; const ms = boat.sails.main, on = (s.mesh.visible = boat.tryUp > 0.04); if (!on) { for (const l of this.trySheets || []) l.hide(); return; }
    s.update(dt, { angle: boat.tryAng, side: ms.side, luff: ms.luff, stall: ms.stall, draw: boat.tryUp, wind: ms.aws ?? aws });
    this.trySheets ||= [-1, 1].map(() => new Rope(this.mainSheet[0].parts[0].material, this.r * 1.2, 3, this.group)); const c = s.clew3(new THREE.Vector3());
    this.trySheets.forEach((l, i) => { if ((i ? 1 : -1) !== ms.side) return l.hide(); const q = this.quarters[i], over = this.sheeting.trysail?.over && bend(c, q, this.sheeting.trysail.over); l.set(over ? [c, over, q] : [c, q]); });
  }
  /** The scrap of sail set on the stump of a broken mast. */
  _jury(dt, boat, aws) {
    const D = boat.damage, on = D.jury > 0.05; if (!on) { if (this.scrap) this.scrap.mesh.visible = false; return; }
    if (!this.scrap) { const J = D.jurySail; this.scrap = new Sail('jib', [J.tack, J.head], J.clew, J.area, { nu: 8, nv: 10 }); this.group.add(this.scrap.mesh); }
    const js = boat.sails.jib; this.scrap.mesh.visible = true; this.scrap.update(dt, { angle: boat.jib, side: js.side, luff: js.luff, stall: js.stall, draw: D.jury, wind: js.aws ?? aws });
  }
  _jurySheet(l, i, on) { if (!on || !this.scrap) return l.hide(); l.set([this.scrap.clew3(new THREE.Vector3()), this.leads[0][i]]); }

  /** The spinnaker pole and the lines that hold it, or a catamaran's tack lines to her bows. */
  _pole(set, held) {
    const k = this.kite; if (!k) return; const on = set === k.i; if (k.pole) k.pole.visible = on; if (!on) { for (const g of k.guys) g.hide(); return; }
    const s = this.heads[set], side = s.side, T = s.hold, win = side > 0 ? 0 : 1;                     // win: index of the windward side, 0 port
    if (k.bows) { k.guys[0].set([T, k.bows[0]]); k.guys[1].set([T, k.bows[1]]); return; }
    const foot = new THREE.Vector3(0, s.h.tack[0], -k.P.s), L = foot.distanceTo(T); k.pole.position.lerpVectors(foot, T, 0.5); k.pole.scale.set(1, L, 1); k.pole.quaternion.setFromUnitVectors(UP, _d.subVectors(T, foot).normalize());
    if (held) k.guys[0].set([T, k.rail[win], this.leads[set][win], ...this.tails[set][win]]); else k.guys[0].hide();       // let go while it is gybed
    k.guys[1].set([T, k.lift]); k.guys[2].set([T, k.down]);
  }

  /** The whisker pole: up from the foot of the mast to the clew as it is rigged, then with the clew wherever the sail goes. */
  _whisker(set, boat) {
    const W = this.whisker, P = boat.whisker, on = set >= 0 && P.out > 0.02 && P.side !== 0 && !this.heads[set].h; for (const m of W.tubes) m.visible = on; if (!on) return W.lift.hide();
    const h = this.spec.headsails[set], there = boat.wing && boat.jib * P.side > 0 ? Math.abs(boat.jib) : 0, [m, e] = boat.whiskerAt(h, Math.max(there, boat.whiskerMin(h)), P.side), k = clamp(P.out / 0.6, 0, 1), up = k * k * (3 - 2 * k);
    const foot = new THREE.Vector3(m[0], m[1], -m[2]), end = new THREE.Vector3(e[0], e[1], -e[2]); if (there) this.heads[set].clew3(end);
    const start = _b.set(0, h.tack[0] + 0.35 - m[1], -(h.tack[1] - m[2]) * 0.8); _d.subVectors(end, foot).lerp(start, 1 - up); end.copy(foot).add(_d.clone());       // swung round from pointing at the bow
    const mid = foot.clone().lerp(end, 0.55), butt = foot.clone().lerp(end, 0.02); stretch(W.tubes[0], butt, mid, 1); stretch(W.tubes[1], mid, end, 1); for (const t of W.tubes) t.scale.x = t.scale.z = 1;
    W.line = [foot, end]; W.lift.set([foot.clone().lerp(end, 0.9), new THREE.Vector3(0, mix(h.tack[0], h.head[0], 0.45), -m[2])]);
  }

  /** For tests/clearance.js: the ropes by name. */
  ropes() { return { mainSheet: this.mainSheet, jibSheet: this.jibSheets, ...(this.trySheets && { trySheet: this.trySheets }), ...(this.kite && { guy: this.kite.guys }) }; }

  /** Cloth, window, number and logo on the sails (look: see drawCloth). */
  /** Where a ray meets a sail that is set: { on: which kind, as decals say it, f from the luff, v up, far }, or null. */
  where(ray) {
    let best = null;
    for (const [s, on] of [[this.main, 'main'], ...this.heads.map((h, i) => [h, isLight(this.spec.headsails[i].kind) ? 'kite' : this.spec.headsails[i].kind === 'storm' ? null : 'head'])]) {
      if (!on || !s.mesh.visible) continue; s.mesh.geometry.boundingSphere = s.mesh.geometry.boundingBox = null; const hit = ray.intersectObject(s.mesh, false)[0];      // the cloth has moved since it was last measured
      if (hit?.uv && (!best || hit.distance < best.far)) best = { on, sail: s, f: hit.uv.x, v: hit.uv.y, far: hit.distance };
    }
    return best;
  }
  restyle(look) { this.main.restyle(look); this.trysail?.restyle(look); for (const s of this.heads) s.restyle(look); }

  dispose() { this.wreck.dispose(); this.scrap?.dispose(); this.trysail?.dispose(); this.main.dispose(); for (const s of this.heads) s.dispose(); }
}
const _m1 = new THREE.Matrix4();
function inPart(m, model) { for (let p = m.parent; p && p !== model.group; p = p.parent) if (Object.values(model.parts).some((q) => q.group === p)) return true; return false; }
