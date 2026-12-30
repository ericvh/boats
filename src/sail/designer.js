// The location designer: a chart to draw a place of your own on. Islands for a made-up sea, and in any place lighthouses,
// buildings and bridges, and where she starts. designs.js has what a design is and keeps it; this is only the page.
// It is a web page's thing: a headset has no use for it (app.js leaves it out there).

import { ISLANDS, contour, groundOf } from './isles.js';
import { CATALOGUE, BRIDGES, SEA, labelOf, cleanDesign, newDesign, keepDesign, dropDesign, designs, toFile, fromFile, fits } from './designs.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif', DEG = Math.PI / 180;
const el = (tag, style = '', text = '') => { const e = document.createElement(tag); if (style) e.style.cssText = style; if (text) e.textContent = text; return e; };
const BTN = 'font:600 13px ' + FONT + ';padding:7px 10px;border-radius:8px;border:1px solid #b9c6cf;background:#fff;color:#12202b;cursor:pointer;';
const SHADES = [[25, '#d7e9f4'], [8, '#bcdcee'], [0, '#e9dcae']];

export class Designer {
  constructor(app) { this.app = app; this.d = null; this.tool = 'move'; this.sel = null; this.at = null; this.half = null; this.dirty = false; }
  get open() { return !!this.root; }

  /** Design the chart there is now: the place of your own being sailed, or a new one of this place. */
  start() { const a = this.app; this.edit(a.design || newDesign(a.place, a.place ? [] : ISLANDS)); }
  /** Is a design the chart being sailed? */
  is(d) { return this.app.design?.id === d.id; }
  /** A new sea of your own, with one island to begin with. */
  fresh() { this.edit(cleanDesign({ name: 'My sea', isles: [{ x: 900, z: -700, r: 320, h: 70, a: 1 }], things: [], start: { p: [0, 0], to: 0 } }), true); }

  /** Open the chart on a design. away: it is not the chart being sailed, so it has no real coast to show yet. */
  edit(design, away = false) {
    this.close(); this.d = structuredClone(design); this.tool = 'move'; this.sel = null; this.at = null; this.half = null; this.dirty = false; this.away = away;
    const root = (this.root = el('div', `position:fixed;inset:0;z-index:60;display:flex;background:#eef5f9;font:13px ${FONT};color:#12202b;`)); root.tabIndex = -1;
    for (const k of ['keydown', 'keyup', 'keypress', 'wheel', 'pointerdown']) root.addEventListener(k, (e) => e.stopPropagation());
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this.tool = 'move'; this.half = null; this.fill(); this.draw(); } if ((e.key === 'Delete' || e.key === 'Backspace') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) this.remove(); });
    const c = (this.canvas = el('canvas', 'flex:1;min-width:0;height:100%;touch-action:none;cursor:crosshair;')); this.g = c.getContext('2d');
    this.side = el('div', 'width:300px;max-width:42vw;overflow:auto;padding:14px;background:#fff;border-left:1px solid #c9d5dd;display:flex;flex-direction:column;gap:10px;');
    root.append(c, this.side); document.body.append(root); root.focus(); this._wire(); this.fill(); this.draw();
    this._size = () => this.draw(); addEventListener('resize', this._size);
  }
  close() { if (!this.root) return; removeEventListener('resize', this._size); this.root.remove(); this.root = null; this.app.changed?.(); }

  // ------------------------------------------------------------------ where things are
  /** A design's point as metres on this chart, and back. A real place's are latitude and longitude. */
  W(p) { return this.d.base ? this.app.place.toXZ(p[0], p[1]) : p; }
  P(x, z) { if (!this.d.base) return [Math.round(x), Math.round(z)]; const [la, lo] = this.app.place.toLatLon(x, z); return [+la.toFixed(5), +lo.toFixed(5)]; }
  get reach() { return this.d.base ? this.app.place.half : SEA; }
  depth(x, z) { return -(this.d.base ? this.app.place.ground(x, z) : groundOf(this.d.isles, x, z)); }
  _fit(w, h) { const pts = [...this.d.isles.flatMap((o) => [[o.x - o.r * 1.5, o.z - o.r * 1.5], [o.x + o.r * 1.5, o.z + o.r * 1.5]]), ...this.d.things.flatMap((t) => (t.q ? [this.W(t.p), this.W(t.q)] : [this.W(t.p)])), ...(this.d.start ? [this.W(this.d.start.p)] : []), ...(this.d.base ? [[-4000, -4000], [4000, 4000]] : [[-1500, -1500], [1500, 1500]])];
    const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), z0 = Math.min(...pts.map((p) => p[1])), z1 = Math.max(...pts.map((p) => p[1])); return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, k: Math.min(w / (x1 - x0 + 600), h / (z1 - z0 + 600)) }; }

  // ------------------------------------------------------------------ the chart
  draw() {
    if (!this.root) return; const c = this.canvas, g = this.g, r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = r.width, h = r.height; if (w < 10 || h < 10) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const V = (this.view = { ...(this.at || this._fit(w, h)), w, h }), put = (x, z) => [w / 2 + (x - V.x) * V.k, h / 2 + (z - V.z) * V.k], d = this.d, R = this.reach; this.at = { x: V.x, z: V.z, k: V.k };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#c5d3db'; g.fillRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round';
    g.save(); g.translate(w / 2, h / 2); g.scale(V.k, V.k); g.translate(-V.x, -V.z); g.fillStyle = '#eef5f9'; g.fillRect(-R, -R, 2 * R, 2 * R);
    if (d.base) g.drawImage(this.app.place.map, -R, -R, 2 * R, 2 * R);
    else for (const [deep, col] of SHADES) for (const o of d.isles) { g.beginPath(); contour(o, deep, 72).forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fillStyle = col; g.fill(); if (!deep) { g.strokeStyle = this.sel === o ? '#d2571b' : '#7d6a3c'; g.lineWidth = (this.sel === o ? 3 : 1.5) / V.k; g.stroke(); } }
    g.restore();
    const text = (t, x, y, size = 12, col = '#12202b', align = 'center') => { g.font = `600 ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    if (d.base) { let n = 0; for (const o of this.app.place.names) { const [x, y] = put(o.x, o.z); if (x < 0 || x > w || y < 0 || y > h || ++n > 14) continue; text(o.text, x, y, 11, o.water ? '#2d5f88' : '#6b5a36'); } this.app.landmarks?.chart(g, put, (x, y) => x > 0 && x < w && y > 0 && y < h, 1, 10); }
    else for (const o of d.isles) { const [x, y] = put(o.x, o.z); text(`${o.h} m`, x, y, 12, '#5b4a22'); }
    for (const t of d.things) {
      const on = this.sel === t, a = put(...this.W(t.p)), col = on ? '#d2571b' : '#22313c';
      if (t.k === 'bridge') { const b = put(...this.W(t.q)); g.strokeStyle = col; g.lineWidth = on ? 6 : 4; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); for (const q of [a, b]) { g.beginPath(); g.arc(q[0], q[1], 6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.stroke(); } text(`${t.n || labelOf(t)}, ${t.clear} m`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 14, 12, col); continue; }
      g.beginPath(); g.arc(a[0], a[1], on ? 8 : 6, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + Math.sin(t.to * DEG) * 13, a[1] - Math.cos(t.to * DEG) * 13); g.strokeStyle = col; g.stroke();
      text(t.n || labelOf(t), a[0] + 11, a[1] - 11, 12, col, 'left');
    }
    if (this.half) { const a = put(...this.half), b = this.hover || a; g.strokeStyle = '#d2571b'; g.lineWidth = 3; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); }
    if (d.start) { const [x, y] = put(...this.W(d.start.p)), on = this.sel === d.start, dry = this.depth(...this.W(d.start.p)) < 2.5; g.save(); g.translate(x, y); g.rotate(d.start.to * DEG); g.beginPath(); g.moveTo(0, -13); g.quadraticCurveTo(8, -2, 5, 11); g.lineTo(-5, 11); g.quadraticCurveTo(-8, -2, 0, -13); g.fillStyle = dry ? '#c81e1e' : on ? '#d2571b' : '#0b7a5b'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.restore(); text(dry ? 'Start: no water here' : 'Start', x + 12, y + 14, 12, dry ? '#c81e1e' : '#0b7a5b', 'left'); }
    // a scale to go by
    const nice = [50, 100, 200, 500, 1000, 2000, 5000].find((m) => m * V.k > 70) || 5000; g.strokeStyle = '#12202b'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, h - 18); g.lineTo(16 + nice * V.k, h - 18); g.stroke(); text(nice < 1000 ? `${nice} m` : `${nice / 1000} km`, 16 + (nice * V.k) / 2, h - 30, 11);
  }

  /** What of the design is under a point of the canvas: { what, part }. */
  _hit(p) {
    const V = this.view, put = (q) => [V.w / 2 + (q[0] - V.x) * V.k, V.h / 2 + (q[1] - V.z) * V.k], near = (q, r = 13) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r, d = this.d;
    if (d.start && near(put(this.W(d.start.p)), 15)) return { what: d.start, part: 'p' };
    for (const t of [...d.things].reverse()) { if (near(put(this.W(t.p)))) return { what: t, part: 'p' }; if (t.q && near(put(this.W(t.q)))) return { what: t, part: 'q' };
      if (t.q) { const a = put(this.W(t.p)), b = put(this.W(t.q)), dx = b[0] - a[0], dy = b[1] - a[1], f = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(p[0] - a[0] - dx * f, p[1] - a[1] - dy * f) < 7) return { what: t, part: 'both' }; } }
    const w = this._world(p); for (const o of [...d.isles].reverse()) if (Math.hypot(w[0] - o.x, w[1] - o.z) < o.r * 0.95) return { what: o, part: 'isle' };
    return null;
  }
  _world(p) { const V = this.view; return [V.x + (p[0] - V.w / 2) / V.k, V.z + (p[1] - V.h / 2) / V.k]; }
  zoom(f, cx = this.view.w / 2, cy = this.view.h / 2) { const V = this.view, k = Math.min(3, Math.max(Math.min(V.w, V.h) / (2.2 * this.reach), V.k * f)), w = this._world([cx, cy]); this.at = { k, x: w[0] - (cx - V.w / 2) / k, z: w[1] - (cy - V.h / 2) / k }; this.draw(); }

  _wire() {
    const c = this.canvas, spot = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, R = () => this.reach, inside = (w) => [Math.min(R(), Math.max(-R(), w[0])), Math.min(R(), Math.max(-R(), w[1]))];
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * 0.0015), ...spot(e)); }, { passive: false });
    c.addEventListener('pointerdown', (e) => { if (e.button) return; c.setPointerCapture(e.pointerId); const p = spot(e), hit = this.tool === 'move' ? this._hit(p) : null, w = this._world(p); this.drag = { p, moved: 0, hit, view: { ...this.view }, from: hit && { p: hit.what.p && this.W(hit.what.p), q: hit.what.q && this.W(hit.what.q), x: hit.what.x, z: hit.what.z }, w }; });
    c.addEventListener('pointermove', (e) => {
      const p = spot(e), G = this.drag; if (!G) { if (this.half) { this.hover = p; this.draw(); } return; } G.moved = Math.max(G.moved, Math.hypot(p[0] - G.p[0], p[1] - G.p[1])); if (G.moved < 4) return;
      const w = this._world(p), dx = w[0] - G.w[0], dz = w[1] - G.w[1];
      if (!G.hit) this.at = { k: G.view.k, x: G.view.x - (p[0] - G.p[0]) / G.view.k, z: G.view.z - (p[1] - G.p[1]) / G.view.k };
      else { const t = G.hit.what, F = G.from; this.sel = t; this.dirty = true; if (G.hit.part === 'isle') { [t.x, t.z] = inside([F.x + dx, F.z + dz]).map(Math.round); } else { if (G.hit.part !== 'q') t.p = this.P(...inside([F.p[0] + dx, F.p[1] + dz])); if (G.hit.part === 'q' || G.hit.part === 'both') t.q = this.P(...inside([F.q[0] + dx, F.q[1] + dz])); } }
      this.draw();
    });
    const up = (e) => {
      const G = this.drag; this.drag = null; if (!G) return; const p = spot(e); if (G.moved >= 4) { if (G.hit) this.fill(); return; }
      const w = inside(this._world(p)), d = this.d, T = this.tool;
      if (T === 'move') { this.sel = this._hit(p)?.what || null; this.fill(); return this.draw(); }
      if (Math.max(Math.abs(this._world(p)[0]), Math.abs(this._world(p)[1])) > R()) return this.say('That is off the chart.');
      if (T === 'start') { d.start = { p: this.P(...w), to: d.start?.to ?? 0 }; this.sel = d.start; }
      else if (T === 'isle') { if (d.isles.length >= 30) return this.say('Thirty islands is the most.'); const o = { x: Math.round(w[0]), z: Math.round(w[1]), r: 300, h: 60, a: +(Math.random() * 6.2).toFixed(2) }; d.isles.push(o); this.sel = o; }
      else if (T.startsWith('bridge:')) { if (!this.half) { this.half = w; this.hover = p; this.say('Now click where its other end is.'); return this.draw(); } const span = Math.hypot(w[0] - this.half[0], w[1] - this.half[1]); if (span < 40 || span > 3000) { this.say(span < 40 ? 'A bridge is 40 m long at least.' : 'A bridge is 3 km long at most.'); return; } const kind = BRIDGES.find((b) => b[0] === T.slice(7)), t = { k: 'bridge', kind: kind[0], n: '', p: this.P(...this.half), q: this.P(...w), clear: kind[2] }; this.half = null; if (!this._room()) return; d.things.push(t); this.sel = t; }
      else { const c2 = CATALOGUE.find((q) => q[0] === T); if (!c2 || !this._room()) return; const t = { k: c2[0], n: '', p: this.P(...w), to: 0, h: c2[2] }; d.things.push(t); this.sel = t; }
      this.dirty = true; this.tool = 'move'; this.note = ''; this.fill(); this.draw();
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { this.drag = null; });
  }
  _room() { if (this.d.things.length < 80) return true; this.say('Eighty things is the most.'); return false; }
  remove() { const d = this.d, s = this.sel; if (!s) return; if (s === d.start) d.start = null; else if (d.isles.includes(s)) d.isles.splice(d.isles.indexOf(s), 1); else d.things.splice(d.things.indexOf(s), 1); this.sel = null; this.dirty = true; this.fill(); this.draw(); }
  say(t) { this.note = t; if (this.hint) this.hint.textContent = t; }

  // ------------------------------------------------------------------ the panel beside it
  fill() {
    const S = this.side, d = this.d, s = this.sel, made = !d.base, row = (...kids) => { const r = el('div', 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;'); r.append(...kids); return r; };
    const btn = (text, act, on = false, tone = '') => { const b = el('button', BTN + (on ? 'background:#12202b;color:#fff;border-color:#12202b;' : '') + tone, text); b.type = 'button'; b.onclick = act; return b; };
    const head = (t) => el('div', 'font-weight:700;margin-top:6px;', t), small = (t) => el('div', 'color:#51626e;line-height:1.35;', t);
    const field = (label, value, set, more = {}) => { const l = el('label', 'display:flex;flex-direction:column;gap:3px;flex:1;min-width:120px;', label), i = el('input', `font:13px ${FONT};padding:6px 8px;border:1px solid #b9c6cf;border-radius:7px;background:#fff;color:#12202b;`); Object.assign(i, more); i.value = value; i.oninput = () => { set(i.type === 'range' || i.type === 'number' ? +i.value : i.value); this.dirty = true; this.draw(); if (i.type === 'range') l.firstChild.textContent = label.replace(/: .*/, '') + `: ${i.value}${more.unit || ''}`; }; l.append(i); return l; };
    const slide = (label, value, lo, hi, set, unit = ' m', step = 1) => field(`${label}: ${value}${unit}`, value, set, { type: 'range', min: lo, max: hi, step, unit });
    const tool = (id, text) => btn(text, () => { this.tool = this.tool === id ? 'move' : id; this.half = null; this.say(this.tool === 'move' ? '' : id.startsWith('bridge:') ? 'Click where one end of the bridge is.' : 'Click on the chart where it is to be.'); this.fill(); this.draw(); }, this.tool === id);
    const kids = [el('div', 'font:700 17px ' + FONT, made ? 'A sea of your own' : `Your ${d.base.name}`), field('Its name', d.name, (v) => { d.name = v; }, { maxLength: 40 }),
      small(made ? 'Drag the chart to move about, and scroll to zoom. Click a thing to change it, drag it to move it.' : 'The coast is the real one. Add what you like to it: drag the chart to move about, scroll to zoom, click a thing to change it.')];
    kids.push(head('Put down'));
    if (made) kids.push(row(tool('isle', 'Island'), tool('start', 'Where she starts'))); else kids.push(row(tool('start', 'Where she starts')));
    kids.push(row(...CATALOGUE.map(([k, name]) => tool(k, name)))); kids.push(row(...BRIDGES.map(([k, name]) => tool(`bridge:${k}`, name))));
    this.hint = el('div', 'color:#b0481a;min-height:18px;font-weight:600;', this.note || ''); kids.push(this.hint);
    if (s) {
      const isle = d.isles.includes(s), start = s === d.start; kids.push(head(start ? 'Where she starts' : isle ? 'Island' : labelOf(s)));
      if (isle) kids.push(slide('Across', s.r * 2, 120, 3000, (v) => { s.r = Math.round(v / 2); }, ' m', 20), slide('Height', s.h, 3, 400, (v) => { s.h = v; }), slide('Shape', Math.round(s.a * 57.3), 0, 360, (v) => { s.a = +(v / 57.3).toFixed(2); }, '°', 5));
      else if (start) kids.push(slide('Heading', s.to, 0, 355, (v) => { s.to = v; }, '°', 5));
      else if (s.k === 'bridge') kids.push(field('Its name', s.n, (v) => { s.n = v; }, { maxLength: 40, placeholder: labelOf(s) }), slide('Room under it', s.clear, 3, 90, (v) => { s.clear = v; }), small('A mast taller than the room under it will not pass. Drag its ends to move them.'));
      else { const c = CATALOGUE.find((q) => q[0] === s.k); kids.push(field('Its name', s.n, (v) => { s.n = v; }, { maxLength: 40, placeholder: c[1] }), slide('Height', s.h, c[3], c[4], (v) => { s.h = v; }), slide('Facing', s.to, 0, 355, (v) => { s.to = v; }, '°', 5)); }
      kids.push(row(btn('Take it away', () => this.remove())));
    }
    kids.push(el('div', 'flex:1;'));
    kids.push(row(btn('Sail here', () => this.sail(), false, 'background:#0b7a5b;color:#fff;border-color:#0b7a5b;flex:1;'), btn('Keep', () => { if (this.keep()) this.say('Kept in this browser.'); })));
    const file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; file.onchange = async () => { const f = file.files[0]; if (!f) return; try { const got = fromFile(await f.text()); if (got.base && !this._here(got)) { keepDesign(got); this.say(`Kept as “${got.name}”. Choose it under Place to sail there.`); } else this.edit(got, this.away); } catch (e) { this.say(e.message); } };
    kids.push(row(btn('Save to a file', () => this.download()), btn('Open a file', () => file.click()), file));
    kids.push(row(btn('Close', () => { if (!this.dirty || confirm('Close without keeping the changes?')) this.close(); }), ...(designs().some((q) => q.id === d.id) ? [btn('Delete this place', () => { if (confirm(`Delete “${d.name}” from this browser?`)) { dropDesign(d.id); const a = this.app; this.close(); if (a.design?.id === d.id) a.goToIslands(); } }, false, 'color:#b3261e;')] : [])));
    kids.push(small(`${d.things.length} thing${d.things.length === 1 ? '' : 's'}${made ? `, ${d.isles.length} island${d.isles.length === 1 ? '' : 's'}` : ''}.${fits(cleanDesign(d) || d) ? '' : ' Too big to send to others when sailing together.'} Not for navigation.`));
    S.replaceChildren(...kids);
  }
  _here(d) { const p = this.app.place; return !!p && !!d.base && Math.abs(p.lat - d.base.lat) < 0.05 && Math.abs(p.lon - d.base.lon) < 0.08; }

  /** Keep the design in this browser. False, with the reason said, if it cannot be. */
  keep() { try { const k = keepDesign(this.d); this.d.id = k.id; this.dirty = false; this.fill(); return k; } catch (e) { this.say(e.message); return null; } }
  download() { const d = cleanDesign(this.d), a = el('a'); a.href = URL.createObjectURL(new Blob([toFile(d)], { type: 'application/json' })); a.download = `${d.name.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'place'}.place.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  /** Keep it and sail in it. */
  sail() { const s = this.d.start; if (s && this.depth(...this.W(s.p)) < 2.5) return this.say('There is no water where she starts: move the start.'); const k = this.keep(); if (!k) return; this.close(); this.app.sailDesign(k); }
}
