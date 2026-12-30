// The boats' own screens, switched on: a chart plotter, the wind page and number displays.
//
// Where the screens are comes from the boat models (K.screen, or `screen` on a K.quad). Each has its own
// canvas and its own page, like separate units on one network. Point at a screen and pull the trigger (or
// pinch, or click) to use its buttons; a small display steps to the next reading. A 'compass' is no screen but a real
// card, which stays pointing north while the boat turns round it.

import * as THREE from 'three';
import { C, FONT, rr } from './hud.js';
import { wrap } from './boat.js';
import { polarSpeed } from './crew.js';
import { markColour } from './coursecard.js';
import { ISLANDS, contour } from './chart.js';
import { chartStars } from './stars-view.js';

const DEG = Math.PI / 180, NM = 1852, RANGES = [0.06, 0.125, 0.25, 0.5, 1, 2, 4], SHADES = [[10, '#bcd9ec'], [5, '#93c4e4'], [2, '#69a9d6'], [0, '#e6d29b']];
const PAGES = [['chart', 'Chart'], ['wind', 'Wind'], ['data', 'Data']], REACH = 3;
const pad = (a) => String(Math.round((a + 360) % 360) % 360).padStart(3, '0') + '°';
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _f = new THREE.Vector3();

const READ = { // name, value, unit, colour
  bsp: (v) => ['Speed', v.bsp.toFixed(1), 'kn', C.accent], depth: (v, a) => ['Depth', depth(a), 'm', shoal(a) ? C.bad : C.ink],
  aws: (v) => ['App. wind', v.aws.toFixed(0), 'kn', C.aw], awa: (v) => ['App. angle', `${Math.abs(v.awa).toFixed(0)}°`, v.awa < 0 ? 'P' : 'S', C.aw],
  tws: (v) => ['True wind', v.tws.toFixed(0), 'kn', C.tw], twa: (v) => ['True angle', `${Math.abs(v.twa).toFixed(0)}°`, v.twa < 0 ? 'P' : 'S', C.tw],
  hdg: (v) => ['Heading', pad(v.heading), '', C.ink], sog: (v) => ['SOG', v.sog.toFixed(1), 'kn', C.ink], cog: (v) => ['COG', pad(v.cog), '', C.ink],
  vmg: (v) => ['VMG wind', v.vmg.toFixed(1), 'kn', C.ink], heel: (v) => ['Heel', `${Math.abs(v.heel).toFixed(0)}°`, Math.abs(v.heel) < 0.5 ? '' : v.heel < 0 ? 'P' : 'S', C.ink],
  tide: (v, a) => ['Tide', `${a.tide.level < -0.05 ? '−' : '+'}${Math.abs(a.tide.level).toFixed(1)}`, a.tide.on ? (a.tide.rising ? 'm ↑' : 'm ↓') : 'm', C.ink],
  leeway: (v) => ['Leeway', `${Math.abs(v.leeway).toFixed(0)}°`, '', C.ink],
  polar: (v, a) => { const p = polarSpeed(a.boat.polar, Math.max(3, v.tws), v.twa, a.boat.spec.headsails[a.boat.c.headsail]?.kind === 'symmetric'); return ['Of polar', p > 0.5 && Math.abs(v.twa) > 32 ? `${Math.round((100 * v.bsp) / p)}` : '–', '%', C.ink]; },
};
const ORDER = ['bsp', 'depth', 'aws', 'awa', 'tws', 'twa', 'hdg', 'sog', 'cog', 'vmg', 'heel', 'tide'];
const depth = (a) => { const d = a.boat.depth ?? 40; return !a.place && d >= 39.9 ? '40+' : Math.max(0, d).toFixed(d < 10 ? 1 : 0); };
const shoal = (a) => (a.boat.depth ?? 40) < a.boat.draftNow + 1.5;

/** Write as large as fits. */
function fit(g, text, x, y, size, room, weight = 700) { let s = size; g.font = `${weight} ${s}px ${FONT}`; const w = g.measureText(text).width; if (w > room) { s *= room / w; g.font = `${weight} ${s}px ${FONT}`; } g.fillText(text, x, y); return g.measureText(text).width; }
function cell(g, [name, val, unit, col], x, y, w, h) {
  const p = Math.min(w, h) * 0.09, big = Math.min(h * 0.6, w * 0.42), small = Math.max(9, big * 0.36); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = C.dim; fit(g, name, x + p, y + p + small * 0.85, small, w - 2 * p, 500);
  g.fillStyle = col; const u = unit ? small * (unit.length > 1 ? 1.35 : 0.85) : 0, n = fit(g, val, x + p, y + h - p * 1.2, big, w - 2 * p - u); if (unit) { g.font = `600 ${small}px ${FONT}`; g.fillText(unit, x + p + n + small * 0.2, y + h - p * 1.2); }
}

/** Where you have been. Shared by every plotter on board. */
export class Track {
  constructor() { this.pts = []; }
  add(x, z) { const p = this.pts, e = p[p.length - 1], d = e ? Math.hypot(x - e[0], z - e[1]) : 1e9; if (e && d > 250) p.length = 0; else if (d < 8) return; p.push([x, z]); if (p.length > 900) p.splice(0, 100); }
}

/** A compass card seen from above, north up; its tens of degrees as compasses print them (3 = 030). */
function compassCard() {
  const c = document.createElement('canvas'), n = c.width = c.height = 512, g = c.getContext('2d'), R = n / 2; g.fillStyle = '#0d1512'; g.fillRect(0, 0, n, n); g.translate(R, R); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let a = 0; a < 360; a += 5) {
    const big = a % 30 === 0; g.save(); g.rotate(a * DEG); g.strokeStyle = '#a9e3bb'; g.lineWidth = big ? 8 : 4; g.beginPath(); g.moveTo(0, -R * 0.95); g.lineTo(0, -R * (big ? 0.8 : a % 10 ? 0.89 : 0.85)); g.stroke();
    if (big) { const q = a % 90 === 0; g.fillStyle = a ? '#a9e3bb' : '#ff6a5a'; g.font = `700 ${R * (q ? 0.34 : 0.2)}px ${FONT}`; g.fillText(q ? 'NESW'[a / 90] : `${a / 10}`, 0, -R * (q ? 0.6 : 0.67)); }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}

let paths = null;
/** The islands have changed (designs.js): their shapes on the charts are to be drawn again. */
export const reshape = () => { paths = null; };
export const shapes = () => (paths ||= SHADES.map(([d, col]) => ({ col, d, path: ISLANDS.reduce((P, o) => { contour(o, d).forEach(([x, z], i) => (i ? P.lineTo(x, z) : P.moveTo(x, z))); P.closePath(); return P; }, new Path2D()) })));

export class Screens {
  constructor(app, model, small) {
    this.app = app; this.group = new THREE.Group(); this.group.name = 'screens'; this.list = []; this.cards = []; let count = 0;
    for (const q of model.screens || []) {
      const v = q.pts.map((p) => new THREE.Vector3(p[0], p[1], -p[2])), n = new THREE.Vector3().crossVectors(_a.subVectors(v[1], v[0]), _b.subVectors(v[2], v[0])).normalize();
      if (n.dot(_a.fromArray(q.face)) < 0) n.negate();
      // upright for whoever stands in front of it
      const right = new THREE.Vector3(0, 1, 0).cross(n).normalize(), up = new THREE.Vector3().crossVectors(n, right), mid = v.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(0.25);
      const w = 2 * Math.max(...v.map((p) => Math.abs(_a.subVectors(p, mid).dot(right)))), h = 2 * Math.max(...v.map((p) => Math.abs(_a.subVectors(p, mid).dot(up)))), num = q.kind === 'num';
      if (q.kind === 'compass') { this._compass(new THREE.Matrix4().makeBasis(right, up, n).setPosition(mid.addScaledVector(n, 0.004)), Math.min(w, h) / 2); continue; }
      const canvas = document.createElement('canvas'), most = small ? 768 : 1024; canvas.width = Math.round(Math.min(most, Math.max(num ? 220 : 480, w * 2400))); canvas.height = Math.round((canvas.width * h) / w);
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); mesh.name = `screen-${q.kind}`;
      mesh.matrixAutoUpdate = false; mesh.matrix.makeBasis(right, up, n).setPosition(mid.addScaledVector(n, 0.004)); this.group.add(mesh);
      const s = { kind: q.kind, page: q.kind, read: num ? (q.read ? ORDER.indexOf(q.read) : count++ % ORDER.length) : 0, range: 4, north: false, canvas, g: canvas.getContext('2d'), tex, mesh, at: mid.clone(), n: n.clone(), keys: [], age: 99, period: num ? 0.5 : q.kind === 'wind' ? 0.25 : 0.5 };
      mesh.userData.screen = s; this.list.push(s);
    }
    this.small = small;
  }

  /** A compass: the card, and the lubber line at its forward edge, where the heading is read. Both take the light, and glow a little at night. */
  _compass(at, r) {
    const map = compassCard(), card = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.2 }));
    const line = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.07, r * 0.2), new THREE.MeshStandardMaterial({ color: 0xffb03b, roughness: 0.5, emissive: 0xffb03b, emissiveIntensity: 0.2 })), g = new THREE.Group();
    card.name = 'compass-card'; line.position.set(0, r * 0.89, 0.001); g.name = 'compass'; g.matrixAutoUpdate = false; g.matrix.copy(at); g.add(card, line); this.group.add(g); this.cards.push(card);
  }

  /** Turn the compasses; redraw at most one screen a frame, and only those the viewer could be reading. */
  update(dt, eye, look) {
    for (const c of this.cards) c.rotation.z = this.app.boat.heading * DEG;      // the heading comes round to the lubber line
    if (!this.list.length || !this.app.hud?.v) return;
    _a.copy(eye).applyMatrix4(_m.copy(this.group.matrixWorld).invert()); _f.copy(look).transformDirection(_m); let pick = null, most = 1;
    for (const s of this.list) { s.age += dt; _b.subVectors(_a, s.at); const d = _b.length(); if (d > 7 || _b.dot(s.n) < 0 || _f.dot(_b) > 0.3 * d) continue; const late = s.age / (s.period * (this.small ? 2 : 1)); if (late > most) { most = late; pick = s; } }
    if (pick) this.draw(pick);
  }

  /** Put something on every screen at once (on loading a boat or starting again). */
  fresh() { if (this.app.hud?.v) for (const s of this.list) this.draw(s); }

  draw(s) {
    const { g, canvas: { width: W, height: H } } = s, v = this.app.hud.v; s.age = 0; s.keys.length = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c1218'; g.fillRect(0, 0, W, H);
    if (s.kind === 'num') { cell(g, READ[ORDER[s.read]](v, this.app), 0, 0, W, H); s.keys.push({ x: 0, y: 0, w: W, h: H, act: () => { s.read = (s.read + 1) % ORDER.length; } }); } else {
      const bar = Math.round(Math.max(H * 0.13, 34)); this[`_${s.page}`](s, g, 0, bar, W, H - bar, v); this._bar(s, g, W, bar);
    }
    s.tex.needsUpdate = true;
  }

  _bar(s, g, W, h) {
    const chart = s.page === 'chart', items = [...PAGES.map(([id, name]) => [name, () => { s.page = id; }, s.page === id, 1.5]), ...(chart ? [[s.north ? 'North up' : 'Head up', () => { s.north = !s.north; }, false, 2], ['−', () => { s.range = Math.min(RANGES.length - 1, s.range + 1); }, false, 1], ['+', () => { s.range = Math.max(0, s.range - 1); }, false, 1]] : [])];
    const gap = h * 0.1, all = chart ? 8.5 : 4.5, unit = Math.min((W - gap * (items.length + 1)) / all, h * 1.9); g.fillStyle = '#0c1218'; g.fillRect(0, 0, W, h); let x = gap; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [text, act, on, k] of items) { const w = unit * k; rr(g, x, gap, w, h - 2 * gap, h * 0.18); g.fillStyle = on ? C.accent : 'rgba(255,255,255,.15)'; g.fill(); g.fillStyle = on ? '#06241f' : '#fff'; fit(g, text, x + w / 2, h / 2 + 1, h * 0.46, w - gap * 2, 600); s.keys.push({ x, y: 0, w, h, act }); x += w + gap; }
  }

  _grid(g, names, x, y, w, h, cols, v) {
    const rows = Math.ceil(names.length / cols), cw = w / cols, ch = h / rows; g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2;
    names.forEach((n, i) => { const a = x + (i % cols) * cw, b = y + Math.floor(i / cols) * ch; cell(g, typeof n === 'string' ? READ[n](v, this.app) : n, a, b, cw, ch); g.strokeRect(a, b, cw, ch); });
  }
  _data(s, g, x, y, w, h, v) { this._grid(g, ['bsp', 'sog', 'depth', 'aws', 'awa', 'vmg', 'tws', 'twa', 'polar', 'hdg', 'cog', 'heel'], x, y, w, h, w / h > 1.5 ? 4 : 3, v); }
  _wind(s, g, x, y, w, h, v) { // the same dial as the instrument panel, with more readings if there is room under it
    const src = this.app.hud.dials.canvas, k = Math.min(w / src.width, h / src.height), iw = src.width * k, ih = src.height * k, rest = h - ih, more = rest > h * 0.16; g.drawImage(src, x + (w - iw) / 2, more ? y : y + rest / 2, iw, ih);
    if (more) this._grid(g, ['depth', 'sog', 'cog', 'leeway'], x, y + ih, w, rest, 4, v);
  }

  _chart(s, g, X, Y, W, H, v) {
    const app = this.app, b = app.boat, K = app.race.view, live = K && !K.done, wide = W / H > 1.45, [bx, , bz] = b.p;
    const side = wide ? W * 0.25 : 0, foot = wide ? 0 : H * 0.2, w = W - side, h = H - foot, R = RANGES[s.range] * NM, k = Math.min(w, h) / 2 / R, turn = s.north ? 0 : -v.heading * DEG, cx = X + w / 2, cy = Y + h * (s.north ? 0.5 : 0.62), px = 1 / k, u = Math.min(W, H) / 400;
    s.tf = { cx, cy, k, turn, bx, bz, X, Y, w, h };      // to turn a tap on the chart back into a spot on the water (spotAt)
    const put = (x, z) => { const dx = (x - bx) * k, dz = (z - bz) * k; return [cx + dx * Math.cos(turn) - dz * Math.sin(turn), cy + dx * Math.sin(turn) + dz * Math.cos(turn)]; };
    g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.fillStyle = '#e3edf4'; g.fillRect(X, Y, w, h);
    g.save(); g.translate(cx, cy); g.rotate(turn); g.scale(k, k); g.translate(-bx, -bz); g.lineJoin = 'round';
    const real = app.place; if (real) g.drawImage(real.map, -real.half, -real.half, 2 * real.half, 2 * real.half); else for (const S of shapes()) { g.fillStyle = S.col; g.fill(S.path); g.strokeStyle = S.d ? 'rgba(52,104,146,.55)' : '#7d6a3c'; g.lineWidth = (S.d ? 1 : 2) * u * px; g.stroke(S.path); }
    const T = app.track.pts; if (T.length > 1) { g.strokeStyle = '#b3402a'; g.lineWidth = 1.8 * u * px; g.setLineDash([5 * u * px, 3 * u * px]); g.beginPath(); T.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.lineTo(bx, bz); g.stroke(); g.setLineDash([]); }
    for (const o of app.others?.seen() || []) { const r = 5 * u * px; g.save(); g.translate(o.x, o.z); g.rotate(o.heading * DEG); g.fillStyle = '#1f5fa8'; g.beginPath(); g.moveTo(0, -1.7 * r); g.lineTo(r, 1.3 * r); g.lineTo(-r, 1.3 * r); g.closePath(); g.fill(); g.restore(); }      // boats sailing with you (others.js)
    if (K) {
      g.strokeStyle = 'rgba(90,40,120,.5)'; g.lineWidth = 1.5 * u * px; g.beginPath(); K.path.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); g.strokeStyle = '#d5501f'; g.lineWidth = 2.6 * u * px; g.beginPath(); g.moveTo(...K.ends[0]); g.lineTo(...K.ends[1]); g.stroke(); if (K.fends) { g.strokeStyle = '#1f5fd5'; g.beginPath(); g.moveTo(...K.fends[0]); g.lineTo(...K.fends[1]); g.stroke(); }      // and a finish line of its own, blue      // and the starting line
      if (live) {
        const [mx, mz] = K.at, off = Math.abs(wrap(K.bearing - v.twd)), { up } = app.best();
        if (off < 80 && K.started) for (const [q, col] of [[-1, '#1d8f4d'], [1, '#cf3b30']]) { let a = (v.twd + q * up + 180) * DEG; const F = app.wx.flow, sp = Math.max(1, polarSpeed(b.polar, Math.max(3, v.tws), up) * 0.514444); a = Math.atan2(Math.sin(a) * sp - F[0], Math.cos(a) * sp + F[1]); g.strokeStyle = col; g.lineWidth = 2 * u * px; g.setLineDash([9 * u * px, 5 * u * px]); g.beginPath(); g.moveTo(mx, mz); g.lineTo(mx + Math.sin(a) * 1500, mz - Math.cos(a) * 1500); g.stroke(); } // laylines: green on starboard tack, red on port
        g.setLineDash([]); g.strokeStyle = '#a3159b'; g.lineWidth = 2.4 * u * px; g.beginPath(); g.moveTo(bx, bz); g.lineTo(mx, mz); g.stroke();
      }
    }
    const Pl = app.plan?.on && app.plan.route; if (Pl) for (const L of Pl.legs) {      // the race plan (plan.js): each leg the quickest way, a dot where she tacks or gybes
      g.strokeStyle = L.blocked ? 'rgba(200,30,30,.8)' : 'rgba(255,255,255,.9)'; g.lineWidth = 5 * u * px; g.beginPath(); L.pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke();
      g.strokeStyle = L.blocked ? '#c81e1e' : '#e0158a'; g.lineWidth = 2.6 * u * px; g.setLineDash(L.blocked ? [6 * u * px, 6 * u * px] : []); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#e0158a'; for (const [x, z] of L.pts.slice(1, -1)) { g.beginPath(); g.arc(x, z, 3.5 * u * px, 0, 7); g.fill(); }
    }
    g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (real) { let n = 0; for (const o of real.names) { const [x, y] = put(o.x, o.z); if (x < X || x > X + w || y < Y || y > Y + h || n > 8) continue; n++; g.fillStyle = o.water ? '#2d5f88' : '#4a3c1c'; g.font = `${o.water ? 'italic 500' : '600'} ${12 * u}px ${FONT}`; g.fillText(o.text, x, y); } }
    else for (const o of ISLANDS) { const [x, y] = put(o.x, o.z); if (x < X - 60 || x > X + w + 60 || y < Y - 60 || y > Y + h + 60) continue; g.fillStyle = '#5b4a22'; g.font = `600 ${13 * u}px ${FONT}`; g.fillText(`▲ ${o.h} m`, x, y); }
    app.landmarks?.chart(g, put, (x, y) => x > X && x < X + w && y > Y && y < Y + h, u, 7);
    for (const q of app.mooring?.list || []) { const [a, c] = put(...q.at); g.beginPath(); g.arc(a, c, 4 * u, 0, 7); g.fillStyle = q.boat ? '#1f5fae' : '#fff'; g.fill(); g.strokeStyle = '#1f5fae'; g.lineWidth = 1.5 * u; g.stroke(); }
    const A = b.tackle; if (A.anchored) { const [a, c] = put(...A.at); g.strokeStyle = A.dragging ? '#d5301f' : '#7a2a8a'; g.lineWidth = 1.5 * u; g.setLineDash([5 * u, 4 * u]); g.beginPath(); g.arc(a, c, (Math.sqrt(Math.max(1, A.out ** 2 - A.depth ** 2)) + b.spec.lwl + (A.ahead || 0)) * k, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = g.strokeStyle; g.font = `700 ${18 * u}px ${FONT}`; g.fillText('⚓', a, c); }      // how far she can swing
    for (const q of app.buoys?.shown || []) { if (K?.used.includes(q.text)) continue; const [a, c] = put(...q.at); if (a < X || a > X + w || c < Y || c > Y + h) continue; g.beginPath(); g.arc(a, c, 5.5 * u, 0, 7); g.fillStyle = markColour(q.text); g.fill(); g.strokeStyle = '#3a3a30'; g.lineWidth = u; g.stroke(); g.fillStyle = /^\d/.test(q.text) ? '#fff' : '#12202b'; g.font = `700 ${9 * u}px ${FONT}`; g.fillText(q.text, a, c + 0.5 * u); }      // a club's buoys (buoys.js)
    chartStars(g, app.stars, put, 7 * u);
    if (K) for (const [q, name, r] of [...K.used.map((i) => [K.marks[i], `${i}`, 7]), [K.ends[0], '', 4], [K.ends[1], '⚑', 5], ...(K.fends ? [[K.fends[0], 'F', 5], [K.fends[1], 'F', 5]] : [])]) { const [a, c] = put(...q), next = !K.done && name === `${K.mark}`; g.beginPath(); g.arc(a, c, r * u, 0, 7); g.fillStyle = r === 7 ? markColour(name) : name === '⚑' ? '#fff' : 'rgba(255,150,90,.9)'; g.fill(); g.strokeStyle = '#402010'; g.lineWidth = 1.5 * u; g.stroke(); if (next) { g.beginPath(); g.arc(a, c, (r + 3) * u, 0, 7); g.strokeStyle = '#ff6a1f'; g.lineWidth = 3 * u; g.stroke(); } g.fillStyle = r === 7 && /^\d/.test(name) ? '#fff' : '#12202b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${11 * u}px ${FONT}`; g.fillText(name, a, c + 0.5 * u); }
    g.strokeStyle = 'rgba(40,60,80,.3)'; g.lineWidth = u; g.beginPath(); g.arc(cx, cy, R * k * 0.5, 0, 7); g.stroke();
    // own ship: bow line, and where she will be in two minutes over the ground
    const c = (v.cog * DEG) + turn, ahead = v.sog * 0.514444 * 120 * k; g.strokeStyle = '#0a7d5c'; g.lineWidth = 2.5 * u; g.setLineDash([6 * u, 4 * u]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(c) * ahead, cy - Math.cos(c) * ahead); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(cx, cy); g.rotate(v.heading * DEG + turn); g.strokeStyle = '#10181f'; g.lineWidth = 1.3 * u; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -w); g.stroke(); g.beginPath(); g.moveTo(0, -15 * u); g.quadraticCurveTo(9 * u, -2 * u, 6 * u, 11 * u); g.lineTo(-6 * u, 11 * u); g.quadraticCurveTo(-9 * u, -2 * u, 0, -15 * u); g.fillStyle = '#12202b'; g.fill(); g.strokeStyle = '#fff'; g.stroke(); g.restore();
    // wind arrow, north, scale
    const ax = X + w - 34 * u, ay = Y + 36 * u; g.save(); g.translate(ax, ay); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(0, 0, 26 * u, 0, 7); g.fill(); g.rotate(v.twd * DEG + turn); g.fillStyle = '#1b6fb0'; g.beginPath(); g.moveTo(0, 21 * u); g.lineTo(9 * u, 3 * u); g.lineTo(3 * u, 5 * u); g.lineTo(3 * u, -20 * u); g.lineTo(-3 * u, -20 * u); g.lineTo(-3 * u, 5 * u); g.lineTo(-9 * u, 3 * u); g.closePath(); g.fill(); g.restore();
    const nx = X + 24 * u, ny = Y + 30 * u; g.save(); g.translate(nx, ny); g.rotate(turn); g.fillStyle = '#12202b'; g.beginPath(); g.moveTo(0, -20 * u); g.lineTo(7 * u, 4 * u); g.lineTo(-7 * u, 4 * u); g.closePath(); g.fill(); g.font = `700 ${14 * u}px ${FONT}`; g.fillText('N', 0, 13 * u); g.restore();
    g.strokeStyle = g.fillStyle = '#12202b'; g.lineWidth = 2 * u; const sx = X + 12 * u, sy = Y + h - 12 * u, L = R * k * 0.5; g.beginPath(); g.moveTo(sx, sy - 5 * u); g.lineTo(sx, sy); g.lineTo(sx + L, sy); g.lineTo(sx + L, sy - 5 * u); g.stroke(); g.textAlign = 'left'; g.font = `600 ${13 * u}px ${FONT}`; g.fillText(R / 2 < 400 ? `${Math.round(R / 2)} m` : `${+(R / 2 / NM).toFixed(2)} NM`, sx + 5 * u, sy - 11 * u);
    if (app.lineDrop) { const text = `Tap the chart where the ${app.lineDrop} line's ${app.lineDrop === 'start' ? 'signal boat' : 'finish boat'} end goes`; g.font = `700 ${13 * u}px ${FONT}`; g.textAlign = 'center'; const tw = g.measureText(text).width; g.fillStyle = 'rgba(213,80,31,.92)'; g.fillRect(X + w / 2 - tw / 2 - 8 * u, Y + h - 44 * u, tw + 16 * u, 24 * u); g.fillStyle = '#fff'; g.fillText(text, X + w / 2, Y + h - 32 * u); }
    if (Pl) { const m = (t) => (Number.isFinite(t) ? `${Math.floor(t / 3600) ? `${Math.floor(t / 3600)}h ` : ''}${Math.floor((t % 3600) / 60)}m` : 'no way through'), text = `Plan, ${app.plan.name}: ${m(Pl.time)}, ${Pl.tacks} tacks, ${Pl.gybes} gybes`; g.font = `700 ${12 * u}px ${FONT}`; g.textAlign = 'left'; const tw = g.measureText(text).width; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(X + 8 * u, Y + 58 * u, tw + 12 * u, 20 * u); g.fillStyle = '#9a0f60'; g.fillText(text, X + 14 * u, Y + 68 * u); }
    const line = []; if (real) { const [la, lo] = real.toLatLon(bx, bz), dm = (q, a, c) => `${Math.floor(Math.abs(q))}°${((Math.abs(q) % 1) * 60).toFixed(2)}′${q < 0 ? c : a}`; line.push(`${dm(la, 'N', 'S')} ${dm(lo, 'E', 'W')}`); }
    if (app.current.kn > 0.05) line.push(`Current ${app.current.kn.toFixed(1)} kn ${pad(app.current.to)}`); if (app.tide.on) line.push(`Tide ${READ.tide(v, app).slice(1, 3).join(' ')}`);
    if (line.length) { g.fillStyle = '#12202b'; g.textAlign = 'right'; fit(g, line.join('   '), X + w - 8 * u, Y + h - 12 * u, 11.5 * u, w * 0.62, 600); }
    if (A.dragging && !b.aground) { g.fillStyle = '#d5301f'; rr(g, X + w * 0.28, Y + 46 * u, w * 0.44, 30 * u, 8 * u); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; fit(g, 'ANCHOR DRAGGING', X + w / 2, Y + 62 * u, 17 * u, w * 0.4); }
    if (shoal(app)) { g.fillStyle = '#d5301f'; rr(g, X + w * 0.28, Y + 10 * u, w * 0.44, 30 * u, 8 * u); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; fit(g, b.aground ? 'AGROUND' : 'SHALLOW WATER', X + w / 2, Y + 26 * u, 17 * u, w * 0.4); }
    g.restore();
    const mark = live ? [[[K.mark ? 'To mark' : K.started ? 'To finish' : 'To line', K.dist < 1000 ? `${Math.round(K.dist)}` : (K.dist / NM).toFixed(2), K.dist < 1000 ? 'm' : 'NM', '#ff9a5c']], [['Bearing', pad(K.bearing), '', '#ff9a5c']]] : null;
    const names = ['sog', mark ? mark[1][0] : 'cog', 'depth', mark ? mark[0][0] : 'tws', ...(wide ? ['twa'] : [])]; if (wide) this._grid(g, names, X + w, Y, side, H, 1, v); else this._grid(g, names, X, Y + h, W, foot, 4, v);
    if (K?.done) { g.fillStyle = '#12202b'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, K.text, X + w / 2, Y + h * 0.16, 20 * u, w * 0.9); }
  }

  /** Is a scene ray on a screen within arm's reach or so? */
  raycast(ray, far = REACH) {
    const was = ray.far; ray.far = far; const h = this.list.length ? ray.intersectObjects(this.list.map((s) => s.mesh), false)[0] : null; ray.far = was; if (!h) return null;
    const s = h.object.userData.screen, x = h.uv.x * s.canvas.width, y = (1 - h.uv.y) * s.canvas.height, key = s.keys.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
    const drop = !key && this.app.lineDrop && s.page === 'chart' && spotAt(s, x, y);
    return { point: h.point, distance: h.distance, act: key ? () => { key.act(); this.draw(s); } : drop ? () => { this.app.dropLine(drop); this.draw(s); } : null };
  }
}
/** The spot on the water [x, z] under a point (canvas pixels) of a screen's chart, or null off it. */
function spotAt(s, x, y) {
  const T = s.tf; if (!T || x < T.X || x > T.X + T.w || y < T.Y || y > T.Y + T.h) return null; const X = x - T.cx, Y = y - T.cy, c = Math.cos(T.turn), n = Math.sin(T.turn);
  return [T.bx + (X * c + Y * n) / T.k, T.bz + (-X * n + Y * c) / T.k];
}
const _m = new THREE.Matrix4();

/**
 * The chart plotter on its own, over the view: the same chart as the boat's plotters, larger. F or the View page brings it
 * up and puts it away; its bar zooms and turns it, and its pages are the boat's screens'. It also turns the boat's own plotters,
 * where she has them, to the chart, which is all there is of it in a headset.
 */
export class ChartOverlay {
  constructor(app) {
    this.app = app; this.on = false; this.t = 0; const canvas = document.createElement('canvas'); canvas.id = 'chart-overlay'; canvas.hidden = true;
    Object.assign(canvas.style, { position: 'fixed', right: '12px', top: '12px', width: 'min(62vw, 72vh)', aspectRatio: '1', zIndex: 20, borderRadius: '14px', boxShadow: '0 8px 28px rgba(0,0,0,.45)', cursor: 'pointer', touchAction: 'none' });
    document.body.appendChild(canvas);
    // in a headset: a plotter held low in front of you, for boats with none of their own (and every other)
    this.tex = new THREE.CanvasTexture(canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.panel = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false, depthTest: false, transparent: true }));
    this.panel.position.set(-0.16, -0.2, -0.55); this.panel.rotation.set(-0.45, 0.3, 0); this.panel.renderOrder = 999; this.panel.visible = false; app.camera?.add(this.panel);
    this.view = Object.assign(Object.create(Screens.prototype), { app, small: false });
    this.s = { kind: 'chart', page: 'chart', range: 4, north: true, canvas, g: canvas.getContext('2d'), tex: {}, keys: [], age: 0 };
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * canvas.width, y = ((e.clientY - r.top) / r.height) * canvas.height;
      const k = this.s.keys.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h), at = !k && this.app.lineDrop && this.s.page === 'chart' && spotAt(this.s, x, y); if (k) k.act(); else if (at) this.app.dropLine(at); if (k || at) this.draw();
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.s.range = Math.max(0, Math.min(RANGES.length - 1, this.s.range + Math.sign(e.deltaY))); this.draw(); }, { passive: false });
  }
  toggle(on = !this.on) {
    this.on = on; this.s.canvas.hidden = !on || !!this.app.player?.inXR; this.panel.visible = on && !!this.app.player?.inXR;
    for (const q of this.app.screens?.list || []) if (q.kind !== 'num') { if (on) { q.was ??= q.page; q.page = 'chart'; } else if (q.was) { q.page = q.was; delete q.was; } q.age = 99; }
    if (on) this.draw(); this.app.changed?.();
  }
  /** The boat's own screens are new when she changes: turn hers to the chart too. */
  boat() { if (this.on) this.toggle(true); }
  draw() {
    const c = this.s.canvas, xr = !!this.app.player?.inXR, px = xr ? 900 : Math.round(Math.min(1100, c.getBoundingClientRect().width * (devicePixelRatio || 1)) || 800); if (c.width !== px) c.width = c.height = px;
    if (this.app.hud?.v) { this.view.draw(this.s); this.tex.needsUpdate = true; }
  }
  update(dt) { const xr = !!this.app.player?.inXR; this.s.canvas.hidden = !this.on || xr; this.panel.visible = this.on && xr; if (!this.on) return; if ((this.t += dt) >= (xr ? 0.5 : 0.25)) { this.t = 0; this.draw(); } }
}
