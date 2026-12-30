// Instruments, the in-headset menu and the desktop panel.

import * as THREE from 'three';
import { PAGES, rows, pagesNow } from './controls.js';
import { radioButton } from './voice.js';
import { mountFeedback } from '../feedback.js';
import { mountLook } from './look.js';
import { polarSpeed } from './crew.js';
import { wrap } from './boat.js';
import { HAZARDS } from './hazards.js';
import { buildText, newerText, loadNewer } from '../build.js';

export const FONT = '-apple-system, "SF Pro Text", "Segoe UI", Roboto, sans-serif', DEG = Math.PI / 180;
const W = 1024, H = 1240, WIDE = 0.62;
export const C = { ink: '#f4f6f7', dim: 'rgba(244,246,247,.62)', bg: 'rgba(12,18,24,.94)', accent: '#38d6c4', aw: '#ffb03b', tw: '#62c8ff', port: '#e5483d', star: '#2fb66a', warn: '#ffcf5a', bad: '#ff7a66' };

export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function sheet(cw, ch, width) {
  const canvas = document.createElement('canvas'); canvas.width = cw; canvas.height = ch;
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * ch) / cw), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, fog: false }));
  return { canvas, tex, mesh, g: canvas.getContext('2d') };
}
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Hud {
  constructor(app) {
    this.app = app; this.v = null; this.beat = 0; this.slow = 0;
    this.dials = sheet(1024, 520, 0.46); this.dials.mesh.name = 'instruments';
    this.page = 'sail'; this.open = false; this.buttons = [];
    this.pod = null; this.spare = false;   // pod: show the extra panel? null = only where the boat's own screens are not enough
    this.group = new THREE.Group(); this.group.visible = false;
    this.menu = sheet(W, H, WIDE); this.pill = sheet(512, 160, 0.17);
    for (const s of [this.menu, this.pill]) { s.mesh.material.depthTest = false; s.mesh.renderOrder = 20; }
    this.group.add(this.menu.mesh, this.pill.mesh); app.rig.add(this.group);
    this._pill(false);
    this.dom = { dials: document.getElementById('dials'), tabs: document.getElementById('tabs'), rows: document.getElementById('rows') };
    this.dom.dials.replaceChildren(this.dials.canvas);
    this.dom.tabs.replaceChildren(...PAGES.map(([id, name]) => { const b = document.createElement('button'); b.textContent = name; b.dataset.page = id; b.onclick = () => { this.page = id; this.refresh(); }; return b; }));
    this.setOpen(false);
  }

  /** The Menu pill, lit up while a pointer is on it. It says who is on the radio, above all you: the button for that may be out of sight. */
  _pill(lit) { const text = `☰  ${this.app.onAir?.() || 'Menu'}`, key = `${text} ${lit}`; if (key !== this.pillKey) { this.pillKey = key; this._label(this.pill, text, lit); } }
  _label({ g, canvas, tex }, text, lit) {
    g.clearRect(0, 0, canvas.width, canvas.height); rr(g, 6, 6, canvas.width - 12, canvas.height - 12, 74); g.fillStyle = lit ? 'rgba(56,214,196,.55)' : C.bg; g.fill(); g.lineWidth = lit ? 10 : 4; g.strokeStyle = lit ? '#ffd166' : 'rgba(255,255,255,.35)'; g.stroke();
    g.fillStyle = '#fff'; g.font = `600 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 50); tex.needsUpdate = true;
  }

  // ------------------------------------------------------------ instruments

  /** Readings are averaged over a second or so, as real instruments do. */
  _read(dt) {
    const o = this.app.boat.out, v = (this.v ||= { ...o }), k = Math.min(1, dt / 0.9);
    for (const q of ['bsp', 'aws', 'tws', 'vmg', 'heel', 'sog', 'leeway']) v[q] += (o[q] - v[q]) * k;
    for (const q of ['awa', 'twa', 'twd', 'heading', 'cog']) v[q] = wrap(v[q] + wrap(o[q] - v[q]) * k);
  }

  _dials() {
    const { g, tex } = this.dials, v = this.v, app = this.app, b = app.boat, w = 1024, h = 520, cx = 246, cy = 250, R = 200;
    g.clearRect(0, 0, w, h); rr(g, 4, 4, w - 8, h - 8, 40); g.fillStyle = C.bg; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.18)'; g.stroke();
    // wind dial: the bow is up
    g.lineWidth = 16; g.lineCap = 'butt';
    for (const [a0, a1, col] of [[20, 60, C.star], [-60, -20, C.port]]) { g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, R, (a0 - 90) * DEG, (a1 - 90) * DEG); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.75)';
    for (let a = 0; a < 360; a += 10) { const big = a % 30 === 0, s = Math.sin(a * DEG), c = -Math.cos(a * DEG), r1 = big ? R - 22 : R - 10; g.lineWidth = big ? 5 : 2; g.beginPath(); g.moveTo(cx + s * R, cy + c * R); g.lineTo(cx + s * r1, cy + c * r1); g.stroke(); }
    g.fillStyle = C.dim; g.font = `600 24px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const a of [30, 60, 90, 120, 150]) for (const s of [-1, 1]) g.fillText(a, cx + s * Math.sin(a * DEG) * (R - 44), cy - Math.cos(a * DEG) * (R - 44));
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy - 95); g.quadraticCurveTo(cx + 46, cy - 10, cx + 28, cy + 82); g.lineTo(cx - 28, cy + 82); g.quadraticCurveTo(cx - 46, cy - 10, cx, cy - 95); g.stroke();
    if (b.aftUp > 0.1) { const a = (b.tryUp > 0.1 ? b.tryAng : b.boom) * DEG; g.strokeStyle = b.tryUp > 0.1 ? '#f26a1b' : '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, cy - 30); g.lineTo(cx + Math.sin(a) * 92, cy - 30 + Math.cos(a) * 92); g.stroke(); }
    const hand = (a, col, label, len) => { g.save(); g.translate(cx, cy); g.rotate(a * DEG); g.fillStyle = col; g.beginPath(); g.moveTo(0, -len + 62); g.lineTo(-21, -len); g.lineTo(21, -len); g.closePath(); g.fill(); g.fillStyle = '#0b1218'; g.font = `800 20px ${FONT}`; g.fillText(label, 0, -len + 17); g.restore(); };
    hand(v.twa, C.tw, 'T', R + 16); hand(v.awa, C.aw, 'A', R + 16);
    const K = app.race.view;
    if (K && !K.done && K.bearing != null) { g.save(); g.translate(cx, cy); g.rotate(wrap(K.bearing - v.heading) * DEG); g.strokeStyle = '#ff6a1f'; g.lineWidth = 6; g.beginPath(); g.arc(0, -R + 70, 13, 0, 7); g.stroke(); g.restore(); }
    // rudder bar
    g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, cx - 130, 480, 260, 12, 6); g.fill(); const rd = (b.out.rudder / 35) * 124; g.fillStyle = rd < 0 ? C.port : C.star; g.fillRect(cx + Math.min(0, rd), 480, Math.abs(rd), 12); g.fillStyle = '#fff'; g.fillRect(cx - 2, 474, 4, 24);

    if (app.crew.hasBoards) for (const i of b.spec.mono ? [0] : [0, 1]) { // how far each board is down, and a tick where it is going
      const x = i ? cx + 186 : cx - 206, y = 408, t = 88; g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, x, y, 20, t, 6); g.fill(); g.fillStyle = b.spec.mono ? C.accent : i ? C.star : C.port; g.fillRect(x, y, 20, Math.max(4, t * b.boards[i])); g.fillStyle = '#fff'; g.fillRect(x - 4, y - 2 + t * b.c.boards[i], 28, 4);
    }

    const pol = polarSpeed(b.polar, Math.max(3, v.tws), v.twa, b.spec.headsails[b.c.headsail]?.kind === 'symmetric'), side = (a) => (a < 0 ? ' P' : ' S'), cells = [
      ['Boat speed', v.bsp.toFixed(1), 'kn', C.accent], ['Apparent', v.aws.toFixed(0), 'kn', C.aw], ['App. angle', Math.abs(v.awa).toFixed(0) + '°', side(v.awa), C.aw],
      ['VMG wind', v.vmg.toFixed(1), 'kn', C.ink], ['True wind', v.tws.toFixed(0), 'kn', C.tw], ['True angle', Math.abs(v.twa).toFixed(0) + '°', side(v.twa), C.tw],
      ['Heading', String(Math.round((v.heading + 360) % 360) % 360).padStart(3, '0') + '°', '', C.ink], ['Heel', Math.abs(v.heel).toFixed(0) + '°', Math.abs(v.heel) < 0.5 ? '' : side(v.heel), C.ink],
      ['Of polar', pol > 0.5 && Math.abs(v.twa) > 32 ? Math.round((100 * v.bsp) / pol) : '–', '%', C.ink],
    ];
    cells.forEach(([name, val, unit, col], i) => {
      const x = 484 + (i % 3) * 176, y = 26 + Math.floor(i / 3) * 128; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillStyle = C.dim; g.font = `500 22px ${FONT}`; g.fillText(name, x, y + 24); g.fillStyle = col; g.font = `700 62px ${FONT}`; g.fillText(val, x, y + 88); const wd = g.measureText(val).width; g.font = `600 24px ${FONT}`; g.fillText(unit, x + wd + 5, y + 88);
    });
    // status line
    const c = b.c, tip = app.crew.advice(), J = b.spec.headsails[c.headsail], sails = b.damage.mast ? `Mast down${b.damage.jury > 0.5 ? ', jury sail' : ''}` : `${b.tryUp > 0.1 ? 'Trysail' : b.hoisted > 0.1 ? (c.reef ? `Main, reef ${c.reef}` : 'Full main') : 'Main down'}${J && b.unfurled > 0.05 ? ` + ${J.name}${b.wing ? ', poled out' : ''}` : ''}${b.drag.stowed ? '' : b.drag.held ? '. Sea anchor out' : '. Drogue out'}`;
    const helm = c.helm === 'hand' ? app.mates?.helmText || 'You have the helm' : c.helm === 'heading' ? `Pilot: ${String(Math.round(c.target)).padStart(3, '0')}°` : `Pilot: ${Math.round(Math.abs(c.target))}° to the wind`;
    g.fillStyle = tip ? [C.accent, C.warn, C.bad][tip[1]] : C.ink; g.font = `600 27px ${FONT}`; g.textAlign = 'left'; const note = tip ? tip[0] : helm; if (g.measureText(note).width < 560) g.fillText(note, 484, 446, 520);
    else { let size = 25, out; do { g.font = `600 ${--size}px ${FONT}`; out = ['']; for (const w of note.split(' ')) { const t = `${out.at(-1)} ${w}`.trim(); if (g.measureText(t).width <= 524) out[out.length - 1] = t; else out.push(w); } } while (out.length > 2 && size > 17); out.slice(0, 3).forEach((l, i) => g.fillText(l, 484, (out.length > 2 ? 420 : 428) + i * (size + 3), 526)); }      // a long one goes on two lines
    const held = K && app.stars?.has; g.fillStyle = held ? C.warn : C.dim; g.font = `${held ? 600 : 500} 24px ${FONT}`; g.fillText(K ? `${held ? `★ ${HAZARDS[held.kind].name}. ` : ''}${K.text}` : sails, 484, 484, 520);
    tex.needsUpdate = true;
  }

  get podOn() { return this.pod ?? !this.spare; }

  // ------------------------------------------------------------------ menus

  setOpen(open) { this.open = open; this.snap = true; this.menu.mesh.visible = open; this.pill.mesh.visible = !open; if (open) this._menu(); }

  _menu() {
    const { g, tex } = this.menu, list = rows(this.page, this.app).map((r) => (r.slide ? { ...r, items: r.items.filter((it, i) => i % 2 === 0).map((it, i, a) => ({ ...it, text: i === 0 ? r.slide[0] : i === a.length - 1 ? r.slide[1] : it.text, on: it.on || r.items[i * 2 + 1]?.on })) } : r)); this.buttons = [];
    g.clearRect(0, 0, W, H); rr(g, 6, 6, W - 12, H - 12, 48); g.fillStyle = C.bg; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke();
    const V = this.app.voice, btn = (x, y, w, h, text, act, on, size = 30, hold) => {
      rr(g, x, y, w, h, 20); g.fillStyle = on ? C.accent : 'rgba(255,255,255,.12)'; g.fill(); g.fillStyle = on ? '#06241f' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = size; do { g.font = `600 ${s}px ${FONT}`; } while (g.measureText(text).width > w - 16 && --s > 15); g.fillText(text, x + w / 2, y + h / 2 + 2);
      if (this.buttons.length === this.hoverAt) { rr(g, x - 3, y - 3, w + 6, h + 6, 22); g.lineWidth = 7; g.strokeStyle = '#ffd166'; g.stroke(); }   // what the pointer is on
      this.buttons.push({ x, y, w, h, act, hold });
    };
    const P = pagesNow(), two = P.length > 8, per = two ? Math.ceil((P.length + 1) / 2) : P.length + 1, tw = (W - 70) / per - 10, th = two ? 62 : 78, tab = (i, ...r) => btn(40 + (i % per) * (tw + 10), 30 + Math.floor(i / per) * (th + 10), tw, th, ...r);      // a second row when they would get too small
    P.forEach(([id, name], i) => tab(i, name, () => { this.page = id; this._menu(); }, id === this.page)); tab(P.length, 'Close', () => this.setOpen(false)); if (!P.some(([id]) => id === this.page)) this.page = 'sail';
    const top = two ? 182 : 146, room = H - top - 40, lines = list.map((r) => { g.font = `500 25px ${FONT}`; const out = []; for (const w of (r.label || '').split(' ')) { const t = out.length ? `${out.at(-1)} ${w}` : w; if (out.length && g.measureText(t).width <= W - 88) out[out.length - 1] = t; else out.push(w); } return r.label ? out : []; }), labelled = lines.map((l) => (l.length ? 4 + 30 * l.length : 0)), gap = 14, bh = Math.min(82, (room - labelled.reduce((a, b) => a + b, 0) - gap * list.length) / Math.max(1, list.filter((r) => r.items.length).length)); let y = top;
    list.forEach((r, i) => {
      if (r.label) { g.fillStyle = C.dim; g.font = `500 25px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; lines[i].forEach((l, k) => g.fillText(l, 44, y + 22 + 30 * k)); } y += labelled[i];
      const n = r.items.length, bw = (W - 80 - (n - 1) * 10) / n; r.items.forEach((it, k) => btn(40 + k * (bw + 10), y, bw, bh, it.dot ? '' : it.text, it.act, it.on, 30, it.radio ? (down) => { V.press(down); if (!down) V.tap(); } : undefined)); if (r.dots) r.items.forEach((it, k) => { rr(g, 40 + k * (bw + 10) + 9, y + 9, bw - 18, bh - 18, 12); g.fillStyle = it.dot; g.fill(); }); y += (n ? bh : 0) + gap;
    });
    if (newerText()) btn(W / 2 - 230, H - 50, 460, 36, `${newerText()}: load it`, () => loadNewer(this.app.boat.id, true), true, 24);
    else { g.fillStyle = C.dim; g.font = `500 21px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(buildText(), W / 2, H - 30); }
    tex.needsUpdate = true;
  }

  _panel() {
    const shown = new Set(pagesNow().map(([id]) => id)); if (!shown.has(this.page)) this.page = 'sail';
    for (const b of this.dom.tabs.children) { b.classList.toggle('on', b.dataset.page === this.page); b.hidden = !shown.has(b.dataset.page); b.classList.toggle('air', b.dataset.page === 'together' && !!this.app.onAir?.()); }
    const rep = document.getElementById('report'); if (rep) { (this.feedbackBox ||= mountFeedback(rep, this.app.feedback))(); rep.hidden = this.page !== 'report' || !this.app.feedback.on; }
    const look = document.getElementById('look'); if (look) { look.hidden = this.page !== 'look'; if (!look.hidden) (this.lookFields ||= mountLook(look, this.app))(); }
    if (this.app.voice?.pressing) return; const list = rows(this.page, this.app), key = JSON.stringify(list.map((r) => [r.label, r.items.map((i) => [i.text, !!i.on])])); if (key === this.key || this.sliding) return;
    const focus = document.activeElement?.dataset?.at; this.key = key;
    this.dom.rows.replaceChildren(...list.map((r, y) => {
      const d = document.createElement('div'); d.className = 'row'; if (r.label) { const l = document.createElement('label'); l.textContent = r.label; d.append(l); }
      if (r.slide) { d.append(this._slider(r, y)); return d; }
      const q = document.createElement('div'); q.className = 'items'; r.items.forEach((it, x) => { const b = document.createElement('button'); b.textContent = it.text; if (it.dot) { b.classList.add('dot'); b.title = it.text; b.style.setProperty('--dot', it.dot); } b.dataset.at = `${y}.${x}`; b.classList.toggle('on', !!it.on); b.setAttribute('aria-pressed', String(!!it.on)); b.onpointerdown = (e) => e.preventDefault(); b.onclick = () => rows(this.page, this.app)[y]?.items[x]?.act(); if (it.radio) radioButton(b, this.app.voice); q.append(b); }); d.append(q); return d;
    }));
    if (focus) this.dom.rows.querySelector(`[data-at="${focus}"]`)?.focus();
  }

  /** A row with `slide` (controls.js) as a slider. What it is moved to is done at once, and the panel is not drawn again under the hand that moves it. */
  _slider(r, y) {
    const d = document.createElement('div'), s = document.createElement('input'), end = (t) => { const e = document.createElement('span'); e.textContent = t; return e; }; d.className = 'slide'; const say = () => s.setAttribute('aria-valuetext', r.items[+s.value].text);
    Object.assign(s, { type: 'range', min: 0, max: r.items.length - 1, step: 1, value: Math.max(0, r.items.findIndex((i) => i.on)) }); s.dataset.at = `${y}.0`; s.setAttribute('aria-label', `${r.slide[0]} to ${r.slide[1].toLowerCase()}`); say();
    s.onpointerdown = () => { this.sliding = true; }; s.onpointerup = s.onpointercancel = s.onblur = () => { this.sliding = false; };
    s.oninput = () => { say(); rows(this.page, this.app)[y]?.items[+s.value]?.act(); }; s.onkeydown = (e) => e.stopPropagation();      // the arrow keys move it, and do not steer
    d.append(end(r.slide[0]), s, end(r.slide[1])); return d;
  }

  refresh() { if (this.open && this.app.player.inXR) this._menu(); if (!this.app.player.inXR) this._panel(); }

  update(dt) {
    this.dials.mesh.visible = this.app.player.inXR && this.podOn; this._read(dt); this.beat += dt; this.slow += dt;
    if (this.beat > 0.2) { this.beat = 0; this._dials(); } this._pill(!!this.pillLit);
    if (this.slow > 0.5) { this.slow = 0; this.refresh(); }
  }

  raycast(ray) {
    if (!this.group.visible) return null;
    const h = ray.intersectObject(this.open ? this.menu.mesh : this.pill.mesh, false)[0]; if (!h) return null;
    if (!this.open) return { point: h.point, act: () => this.setOpen(true), at: -1 };
    const x = h.uv.x * W, y = (1 - h.uv.y) * H, i = this.buttons.findIndex((k) => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h); return { point: h.point, act: i >= 0 ? this.buttons[i].act : null, hold: this.buttons[i]?.hold, at: i };
  }

  /** Light up what a pointer is on: hit from raycast, or null. Redraws only when that changes. */
  hover(hit) {
    const pill = !!hit && !this.open, at = hit && this.open ? hit.at : -1;
    if (pill !== !!this.pillLit) { this.pillLit = pill; this._pill(pill); }
    if (at !== (this.hoverAt ?? -1)) { this.hoverAt = at; if (this.open) this._menu(); }
  }

  /** Fix the instrument display to the boat where the helmsman can read it. */
  mount(model, at, eye) { model.group.add(this.dials.mesh); this.dials.mesh.position.copy(at); this.dials.mesh.rotation.set(0, 0, 0); this.dials.mesh.lookAt(model.group.localToWorld(eye.clone())); }

  /** Keep the menu low in front, moving it only when the wearer has turned or walked away. */
  follow(camera, rig, dt) {
    this.group.visible = true; _f.set(0, 0, -1).applyQuaternion(camera.quaternion); _f.y = 0; if (_f.lengthSq() < 1e-4) return; _f.normalize();
    _t.copy(camera.position).addScaledVector(_f, this.open ? 0.95 : 0.75); _t.y -= this.open ? 0.2 : 0.55;
    if (!this.open) _t.addScaledVector(_r.set(-_f.z, 0, _f.x), -0.34);                                  // the pill sits to the left, clear of the wheel
    const d = this.group.position.distanceTo(_t);
    if (this.snap || d > 3) { this.group.position.copy(_t); this.snap = this.moving = false; } else if (d > (this.open ? 0.8 : 0.5)) this.moving = true;
    if (this.moving) { this.group.position.lerp(_t, Math.min(1, dt * 4)); if (d < 0.03) this.moving = false; }
    this.group.lookAt(rig.localToWorld(_t.copy(camera.position)));
  }
}
const _f = new THREE.Vector3(), _t = new THREE.Vector3(), _r = new THREE.Vector3();
