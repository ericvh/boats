// The customizer: change how a boat looks in the walkthrough and keep her as a boat of one's own (boats/custom.js).
//
// The boat being worked on is built again in the berth of the one she starts from, with her sails and moving parts, and
// everything chosen shows on her at once. She can be looked at from outside, walked on or seen as a model meanwhile. Nothing
// is kept until she is saved; what is not saved waits in this tab, so that a look at another boat loses nothing.

import * as THREE from 'three';
import { Kit } from './kit.js';
import { BOATS } from './boats/registry.js';
import { ROLES, TEXTURES, EXTRAS, FLAGS, BURGEE, cleanFinish, cleanExtras, cleanName, customs, dressed, keep, forget, register, newId, lookKept, asFile, fromFile } from './boats/custom.js';
import { fitExtras, toStern, noteExtra, takes, drawBurgee, burgeeCanvas } from './extras.js';
import { SAILING, fitted, fitOut } from './sail/specs.js';
import { Look, cleanLook, DEFAULT, HULLS, STRIPES, BOTTOMS, SKINS, DECALS, DECAL_ON, DECALS_MOST, decalArt, picture } from './sail/look.js';
import { LOGOS, logoOf, logoUrl } from './sail/logos.js';
import { Rig, CLOTHS, CUTS } from './sail/rig.js';
import { Boat } from './sail/boat.js';
import { isLight, shapeOf } from './sail/aero.js';
import { scrap } from './fleet.js';
import { settings, changeSettings } from './settings.js';

const DRAFT = 'boats.custom.draft.', TABS = [['hull', 'Hull'], ['decals', 'Decals'], ['sails', 'Sails'], ['deck', 'Deck'], ['cabin', 'Cabin'], ['parts', 'Add-ons']];
const CLOTH_COLORS = [['White', '#f1efe8'], ['Cream', '#ece3cc'], ['Red', '#b3282d'], ['Orange', '#e8772e'], ['Yellow', '#f0b23c'], ['Green', '#2f7d4f'], ['Teal', '#1f7f93'], ['Blue', '#1f5fa8'], ['Navy', '#1d2c46'], ['Purple', '#5b3a86'], ['Pink', '#d9578f'], ['Black', '#1b1d20']];
const CUT_NAMES = { plain: 'Plain', panels: 'Panels', halves: 'Two halves', head: 'Coloured head', radial: 'Radial', chevron: 'Chevrons', sunrise: 'Sunrise', checks: 'Checks' };
const CABIN = ['upholstery', 'wood', 'sole'];

const CSS = `
#customizer { position: fixed; top: 16px; right: 16px; width: min(340px, calc(100vw - 32px)); max-height: calc(100vh - 32px); display: flex; flex-direction: column; font-size: 13px;
  background: var(--glass); border: 1px solid var(--line); border-radius: 16px; -webkit-backdrop-filter: blur(18px) saturate(1.3); backdrop-filter: blur(18px) saturate(1.3); }
#customizer[hidden], body.in-vr #customizer, body.customizing #cards { display: none; }
#customizer header { align-items: center; padding: 12px 14px 0; } #customizer h2 { flex: 1; margin: 0; font-size: 15px; font-weight: 650; } #customizer header button { padding: 3px 9px; font-size: 12px; }
#customizer .from { margin: 2px 14px 8px; color: var(--dim); font-size: 12px; }
#customizer .tabs { display: grid; grid-template-columns: repeat(6, auto); gap: 4px; padding: 0 14px 10px; border-bottom: 1px solid var(--line); } #customizer .tabs button { padding: 5px 2px; font-size: 12px; border-radius: 8px; }
#customizer .body { flex: 1; min-height: 60px; overflow: auto; padding: 10px 14px; }
#customizer fieldset { margin: 0 0 12px; padding: 0; border: 0; } #customizer legend { padding: 0; margin-bottom: 5px; font-weight: 600; }
#customizer .row { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; margin: 4px 0; } #customizer .row > small { color: var(--dim); flex: 0 0 62px; }
#customizer .row button { padding: 4px 8px; font-size: 12px; border-radius: 8px; }
#customizer button.dot { width: 24px; height: 24px; padding: 0; border-radius: 50%; border: 1px solid rgba(255,255,255,.35); } #customizer button.dot.on { outline: 2px solid var(--accent); outline-offset: 2px; } #customizer button.dot:hover { filter: brightness(1.15); }
#customizer input[type=color] { width: 30px; height: 26px; padding: 0; border: 1px solid var(--line); border-radius: 7px; background: none; cursor: pointer; }
#customizer input[type=text], #customizer select { flex: 1; min-width: 0; font: inherit; font-size: 12.5px; padding: 5px 7px; border-radius: 8px; border: 1px solid var(--line); background: rgba(0,0,0,.25); color: inherit; } #customizer select option { background: #18222b; }
#customizer label.slide { display: grid; grid-template-columns: 88px 1fr 48px; gap: 7px; align-items: center; margin: 3px 0; font-size: 12px; } #customizer label.slide output { text-align: right; font-variant-numeric: tabular-nums; } #customizer input[type=range] { width: 100%; margin: 0; accent-color: var(--accent); }
#customizer label.tick { display: flex; gap: 7px; align-items: center; font-weight: 600; cursor: pointer; } #customizer label.tick input { margin: 0; accent-color: var(--accent); }
#customizer canvas.burgee { display: block; width: 150px; height: 100px; margin: 8px auto; }
#customizer .part { padding: 7px 0; border-bottom: 1px solid var(--line); } #customizer .part:last-child { border: 0; } #customizer .note { margin: 4px 0; color: var(--dim); font-size: 12px; } #customizer .warn { color: #ffd166; }
#customizer footer { padding: 10px 14px 12px; border-top: 1px solid var(--line); } #customizer footer .row:first-child { flex-wrap: nowrap; } #customizer footer .go { background: var(--accent); border-color: var(--accent); color: #06241f; font-weight: 600; }
#customizer .said { margin: 6px 0 0; font-size: 12px; color: var(--dim); } #customizer .said:empty { display: none; } #customizer .said.bad { color: #ff9a8a; }
.swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(68px, 1fr)); gap: 5px; } #customizer .swatch { display: grid; justify-items: center; gap: 3px; padding: 6px 3px; font-size: 11px; border-radius: 8px; line-height: 1.15; touch-action: pan-y; cursor: grab; }
#customizer .swatch canvas, #customizer .swatch img { width: 48px; height: 34px; object-fit: contain; pointer-events: none; } #customizer .logos .swatch img { width: 54px; height: 40px; padding: 3px; background: #eef1f2; border-radius: 6px; box-sizing: border-box; }
.ghost { position: fixed; z-index: 50; transform: translate(-50%, -50%); pointer-events: none; opacity: .85; } .ghost > * { width: 72px; height: 52px; object-fit: contain; }
#custom-open { display: flex; gap: 6px; margin: 0 0 10px; } #custom-open button { flex: 1; padding: 5px 9px; font-size: 12.5px; } body.customizing #custom-open { display: none; }
@media (max-width: 560px) { #customizer { top: auto; bottom: 12px; right: 12px; left: 12px; width: auto; max-height: 56vh; } body.customizing #hud { display: none; } }
`;

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null && k !== false)); return e; };

export class Customizer {
  /** bar: where its buttons go on the page. chosen(): the boats have changed (one was saved or deleted), show them; go(id): choose a boat. */
  constructor(app, bar, { changed, go }) {
    Object.assign(this, { app, changed, go, on: false, tab: 'hull', sails: 'white', past: [], armed: null });
    document.head.append(el('style', { textContent: CSS }));
    this.box = el('section', { id: 'customizer', hidden: true }); this.box.setAttribute('aria-label', 'Customize the boat'); document.body.append(this.box);
    this.box.addEventListener('keydown', (e) => e.stopPropagation());      // typing a name must not walk the visitor off
    addEventListener('resize', () => this.frame());
    const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
    file.onchange = async () => { const f = file.files[0]; file.value = ''; if (f) this.openFile(await f.text()); };
    this.opener = el('button', { type: 'button', onclick: () => this.open() }); bar.append(this.opener, el('button', { type: 'button', textContent: 'Open a boat file', title: 'A boat saved here with Download', onclick: () => file.click() }), file); this.label();
  }
  /** On a phone the panel takes the lower half of the page: the picture moves up, so that the boat stands clear of it. */
  frame() { const c = this.app.camera, w = innerWidth, h = innerHeight; if (this.on && w <= 560) c.setViewOffset(w, h, 0, h * 0.25, w, h); else if (c.view) c.clearViewOffset(); }
  /** The entry of the boat on the page. */
  get entry() { return BOATS.find((b) => b.id === (this.on ? this.id : this.app.boat?.id)); }
  label() { const e = this.entry; this.opener.textContent = e?.custom ? 'Change this boat' : 'Customize this boat'; }

  // ---------------------------------------------------------------- opening and closing

  /** Start work on the boat on the page, or where it was left. start: { rec, look } to begin from (a file). */
  async open(start = null) {
    if (this.on || this.busy) return; this.busy = true;
    const app = this.app, entry = this.entry, id = entry.id, base = entry.custom ? BOATS.find((b) => b.id === entry.base) : entry, rec = entry.custom || { base: entry.id, finish: {}, extras: {}, name: '' };
    let waiting = null; try { waiting = start ? null : JSON.parse(sessionStorage.getItem(DRAFT + id)); } catch { /* none */ }
    try {
      const mats = app.fleet.ownMaterials(), mod = await dressed(base, { ...rec, id: null, finish: {}, extras: {} }); if (app.boat.id !== id) return;
      let model; const split = Kit.split; Kit.split = true; try { model = mod.build(mats); } finally { Kit.split = split; }      // in pieces: the stowed sails come off when they are hoisted
      Object.assign(this, { on: true, id, base, rec, mats, model, past: [], armed: null, sails: 'white' });
      this.was = app.fleet.swap(model, id); app.boat = model;
      const spec = SAILING[base.id] ? fitted(base.id, settings.boatOptions[id]) : base.sailing ? fitOut(structuredClone(base.sailing)) : null;
      this.gear = null; if (spec) { this.boat = new Boat(id, spec); this.gear = new Rig(model, spec, model.materials); this.spec = spec; }
      this.look = new Look({ model, materials: mats, gear: this.gear || { restyle() {} }, boat: {}, changed: () => this.draw() });
      const kept = lookKept(id), own = { ...DEFAULT, hull: model.hullTone, bottom: model.bottomTone || DEFAULT.bottom }; this.fresh = { look: cleanLook(kept || own), finish: rec.finish, extras: rec.extras };
      if (!kept && !/^#[0-9a-f]{6}$/i.test(own.hull)) this.fresh.look.hull = DEFAULT.hull;
      this.first = JSON.stringify(this.fresh);
      const from = start ? { look: start.look, finish: start.rec.finish, extras: start.rec.extras } : waiting?.state || this.fresh; this.name = start?.rec.name || waiting?.name || (entry.custom ? rec.name : '');
      this.hoist(); await this.wear(from);
    } catch (err) { console.error(err); if (this.on) this.close(); this.app.say?.(`The customizer could not start: ${err.message}`); return; } finally { this.busy = false; }
    document.body.classList.add('customizing'); this.box.hidden = false; this.frame(); this.said = waiting ? ['Picked up where you left off. “Start again” goes back to the boat as she was.'] : null;
    this.app.shown(this.model); this.draw();
  }
  get state() { return { look: this.look.s, finish: this.finish, extras: this.extras }; }
  get dirty() { return JSON.stringify(this.state) !== this.first; }
  /** Put a whole state on the boat. */
  async wear(state) {
    this.finish = cleanFinish(state.finish); this.extras = cleanExtras(state.extras); this.model.refinish(this.finish); this.model.refit(this.extras);
    await this.look.put(cleanLook(state.look)); this.shade();
  }
  shade() { this.app.renderer.shadowMap.needsUpdate = true; }
  /** Keep what is not saved in this tab, or drop it. */
  _wait() { try { if (this.dirty) sessionStorage.setItem(DRAFT + this.id, JSON.stringify({ state: this.state, name: this.name })); else sessionStorage.removeItem(DRAFT + this.id); } catch { /* too large: it lasts while the customizer is open */ } }
  /** Leave: the boat that was there goes back in her berth. */
  close() {
    if (!this.on) return; const app = this.app; this._wait(); clearTimeout(this.later);
    this.on = false; this.armed = this.held = null; app.fleet.swap(this.was, this.id); if (app.boat === this.model) app.boat = this.was;
    this.gear?.dispose(); scrap(this.model); this.mats.antifoul.dispose(); this.model = this.gear = this.was = null;
    document.body.classList.remove('customizing'); this.box.hidden = true; this.frame(); this.shade(); app.shown(app.boat);
  }

  // ---------------------------------------------------------------- changing her

  /** Change something: what is 'look', 'finish' or 'extras'; key names the control, so that a colour dragged about is one step to undo. */
  change(what, fn, key = '', redraw = true) {
    const now = Date.now(); if (!key || key !== this.lastKey || now - this.lastAt > 900) { this.past.push(JSON.stringify(this.state)); if (this.past.length > 60) this.past.shift(); } this.lastKey = key; this.lastAt = now;
    fn(); this.todo = (this.todo || new Set()).add(what);
    if (!this.waiting) { this.waiting = true; setTimeout(() => { this.waiting = false; if (!this.on) return; const todo = this.todo; this.todo = null; if (todo.has('finish')) this.model.refinish(this.finish); if (todo.has('extras')) this.model.refit(this.extras); if (todo.has('look')) this.look.apply(); this.shade(); for (const f of this.notes || []) f(); }, 30); }
    clearTimeout(this.later); this.later = setTimeout(() => this.on && this._wait(), 500);
    if (redraw) this.draw(); else { const u = this.box.querySelector('.undo'); if (u) u.disabled = false; }
  }
  async undo() { const s = this.past.pop(); if (!s) return; this.lastKey = ''; await this.wear(JSON.parse(s)); this._wait(); this.draw(); }

  /** Her sails as chosen to be seen: 'white', 'kite' or 'down'. Set on starboard, eased as on a reach. */
  hoist(what = this.sails) {
    this.sails = what; if (!this.gear) return; const b = this.boat, H = this.spec.headsails, kite = H.findIndex((h) => isLight(h.kind)), white = Math.max(0, H.findIndex((h) => !isLight(h.kind) && h.kind !== 'storm')), up = what !== 'down', light = what === 'kite' && kite >= 0; b.reset({});
    b.hoisted = up ? 1 : 0; b.c.headsail = !up || !H.length ? -1 : light ? kite : white; b.unfurled = up && H.length ? 1 : 0; b.boom = up ? (light ? 42 : 9) : 0; b.jib = light ? 62 : 13; b.pole = 55; b.poleSide = -1;
    b.sails.main.side = b.sails.jib.side = 1; b.out.awa = light ? -110 : -40; b.out.aws = 9; b.shape = shapeOf(b.c); this.gear.update(0, b);
    for (const w of [...this.gear.tales, ...this.gear.yarns]) w.mesh.visible = false; this.shade();
  }

  /** A click on the page while a place is being asked for: puts the decal or the name where the ray meets the hull. True if it was ours. */
  pick(ray) {
    if (!this.on || this.armed == null) return false; const at = this.look.where(ray), i = this.armed;
    if (!at) { this.say('That missed the hull. Click her topsides.', true); return true; }
    this.armed = null; this.said = null; const s = this.look.s;
    this.change('look', () => { if (typeof i === 'string') s[`${i}At`] = { f: at.f, v: at.v, k: s[`${i}At`]?.k ?? 1 }; else Object.assign(s.decals[i], { f: at.f, v: at.v, on: 'hull' }); });
    return true;
  }

  // Names and decals are taken hold of on the boat herself: drag one to move it, from the hull to a sail if need be, and turn
  // the wheel over it to make it larger or smaller. nav.js passes on where the pointer aims.

  /** Where a ray meets the hull's paint or a sail that is up, whichever is nearer: { on, f, v, side, far } or null. */
  _spot(ray) { const h = this.look.where(ray), s = this.gear?.where(ray), hull = h && { ...h, on: 'hull' }; return hull && s ? (hull.far < s.far ? hull : s) : hull || s || null; }
  /** The name or decal under a ray, the topmost first: { what, at, f, v }, with where the ray is and where its middle is. */
  _under(ray) {
    const at = this.on && this._spot(ray); if (!at) return null; const near = (q) => Math.abs(q.f - at.f) < Math.max(q.w / 2, 0.012) && Math.abs(q.v - at.v) < Math.max(q.h / 2, 0.06);
    if (at.on === 'hull') { const q = (this.model._paint?.items || []).filter((i) => i.sides.includes(at.side) && near(i)).pop(); return q ? { ...q, at } : null; }
    const D = this.look.s.decals; for (let i = D.length - 1; i >= 0; i--) { const d = D[i], c = d.on === at.on && this._art(d); if (!c) continue; const [w, h] = at.sail.decal(d, c), q = { what: i, f: d.f, v: d.v, w: w / at.sail.span(d.v)[1], h: h / at.sail.P }; if (near(q)) return { ...q, at }; }
    return null;
  }
  _art(d) { return decalArt(d, this.look.images.get('Mine')); }
  over(ray) { return this.armed == null && !!this._under(ray); }
  /** Take hold of what is under the pointer. True if there was something. */
  grab(ray) {
    if (!this.on || this.armed != null) return false; const q = this._under(ray); if (!q) return false;
    this.held = { what: q.what, k: q.k, on: q.at.on, df: q.f - q.at.f, dv: q.v - q.at.v, before: JSON.stringify(this.state), moved: false }; return true;
  }
  drag(ray) {
    const h = this.held, at = h && this._spot(ray); if (!at) return; const s = this.look.s; if (h.what === 'name' && at.on !== 'hull') return;
    if (at.on !== h.on) { h.on = at.on; h.df = h.dv = 0; }
    const lim = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), f = lim(at.f + h.df, 0.02, 0.98), v = lim(at.v + h.dv, 0.05, 0.95);
    if (!h.moved) { h.moved = true; this.past.push(h.before); } this.lastKey = 'held'; this.lastAt = Date.now();      // one step to undo, however long it takes
    this.change('look', () => { if (h.what === 'name') s.nameAt = { f, v, k: s.nameAt?.k ?? h.k ?? 1 }; else { const d = s.decals[h.what]; Object.assign(d, { f, v, on: at.on }); if (at.side && d.side !== 'both') d.side = at.side > 0 ? 'starboard' : 'port'; } }, 'held', false);
  }
  /** Let go: the panel shows the controls of what was held. */
  drop() { const h = this.held; this.held = null; if (!h) return; this.lastKey = ''; this._turnTo(h.what); }
  _turnTo(what) { this.tab = what === 'name' ? 'hull' : 'decals'; this.draw(); this.box.querySelector(what === 'name' ? '.hullname' : `[data-decal="${what}"]`)?.scrollIntoView({ block: 'nearest' }); }
  /** The wheel over a name or decal. True if there was one. */
  resize(ray, by) {
    if (!this.on || this.armed != null) return false; const q = this._under(ray); if (!q) return false; const s = this.look.s, k = (was) => Math.min(3, Math.max(0.2, was * Math.exp(-by * 0.001)));
    this.change('look', () => { if (q.what === 'name') s.nameAt = { f: q.f, v: q.v, k: k(s.nameAt?.k ?? q.k ?? 1) }; else s.decals[q.what].k = k(s.decals[q.what].k); }, `size${q.what}`, false); return true;
  }

  /** Put a new decal on her: where the ray meets her, or, without one, in a usual place. */
  _add(art, at = null) {
    const D = this.look.s.decals; if (D.length >= DECALS_MOST) { this.say(`${DECALS_MOST} decals is the most she takes.`, true); return; }
    const hull = !!this.model._paint, d = { art, color: '#1d2c46', on: hull ? 'hull' : 'main', side: 'both', ...(art === 'Text' ? { text: 'Ahoy' } : {}), f: !hull ? 0.4 : art === 'Shark' ? 0.9 : 0.7, v: 0.55, k: 1 };
    if (at) Object.assign(d, { on: at.on, f: Math.min(0.98, Math.max(0.02, at.f)), v: Math.min(0.95, Math.max(0.05, at.v)) });
    this.change('look', () => { D.push(d); }, '', false); this.said = ['Drag it on the boat to move it. Turn the wheel over it to change its size.']; this._turnTo(D.length - 1);
  }
  /** A button for a decal: a click adds it, and dragging it off the panel puts it where it is let go. */
  _swatch(art, label, pic) {
    const b = el('button', { type: 'button', className: 'swatch', title: label }, pic, el('span', { textContent: label })); b.setAttribute('aria-label', `Add ${label}`); let from = null, ghost = null;
    b.onpointerdown = (e) => { if (e.button) return; from = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') b.setPointerCapture(e.pointerId); };
    b.onpointermove = (e) => { if (!from || e.pointerType !== 'mouse') return; if (!ghost && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) { ghost = el('div', { className: 'ghost' }, pic.cloneNode(true)); if (pic instanceof HTMLCanvasElement) ghost.firstChild.getContext('2d').drawImage(pic, 0, 0); document.body.append(ghost); } if (ghost) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; } };
    const end = () => { ghost?.remove(); ghost = from = null; }; b.onpointercancel = end;
    b.onpointerup = (e) => { if (!ghost) return; end(); b.dragged = true; setTimeout(() => { b.dragged = false; }); if (document.elementFromPoint(e.clientX, e.clientY) !== this.app.renderer.domElement) return; const at = this._spot(this.app.nav.aim(e)); if (at) this._add(art, at); else this.say('That missed the boat. Let go over her hull or a sail.', true); };
    b.onclick = () => { if (!b.dragged) this._add(art); };
    return b;
  }

  // ---------------------------------------------------------------- keeping her

  save(asNew) {
    const name = cleanName(this.name); if (!name) { this.say('Give her a name first.', true); this.box.querySelector('#custom-name')?.focus(); return; }
    const old = !asNew && this.entry.custom, twin = customs().find((r) => r.name === name && r.id !== old?.id); if (twin) { this.say(`You already have a boat called ${name}. Choose another name.`, true); return; }
    const id = old ? old.id : newId(), from = this.id; let rec;
    try { rec = keep({ id, name, base: this.base.id, finish: this.finish, extras: this.extras }, this.look.s); } catch (e) { this.say(e.message, true); return; }
    if (!old && settings.boatOptions[from]) changeSettings({ boatOptions: { ...settings.boatOptions, [id]: settings.boatOptions[from] } });      // her keel and sprayhood as they were here
    register(rec); this.first = JSON.stringify(this.state); this.close(); try { sessionStorage.removeItem(DRAFT + from); } catch { /* none */ }
    this._show(id, `${name} is saved. She is in the list under My boats, here and in the simulator.`);
  }
  async _show(id, text) { this.app.fleet.forget(id); await this.changed(); await this.go(id); this.app.say?.(text); }
  async remove(sure) {
    const e = this.entry; if (!e?.custom) return; if (!sure) { this.sure = true; this.draw(); return; }
    this.first = JSON.stringify(this.state); this.close(); forget(e.id); try { sessionStorage.removeItem(DRAFT + e.id); } catch { /* none */ }
    const boatOptions = { ...settings.boatOptions }; delete boatOptions[e.id]; changeSettings({ boatOptions, notInHarbor: settings.notInHarbor.filter((id) => id !== e.id) });
    await this.changed(e.base); await this.go(e.base); this.app.fleet.forget(e.id); this.app.say?.(`${e.name} is deleted.`);
  }
  download() {
    const name = cleanName(this.name) || `My ${this.base.name}`, blob = new Blob([asFile({ name, base: this.base.id, finish: this.finish, extras: this.extras }, this.look.s)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `${name.replace(/[^\w-]+/g, '-').toLowerCase() || 'boat'}.boat.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async openFile(text) {
    let got; try { got = fromFile(text); } catch (e) { this.app.say?.(`That file could not be opened: ${e.message}.`); return; }
    this.close(); if (this.app.boat.id !== got.rec.base) await this.go(got.rec.base); if (this.app.boat.id === got.rec.base) await this.open(got);
  }
  say(text, bad = false) { this.said = [text, bad]; const p = this.box.querySelector('.said'); if (p) { p.textContent = text; p.classList.toggle('bad', bad); } }

  // ---------------------------------------------------------------- the panel

  draw() {
    if (!this.on) return; const top = this.box.querySelector('.body')?.scrollTop || 0, sure = this.sure, same = this.drawn === this.tab, entry = this.entry, b = (textContent, onclick, on = false, more = {}) => { const e = el('button', { type: 'button', textContent, onclick, ...more }); if (on) e.className = `${e.className} on`.trim(); return e; };
    this.notes = []; const inHead = document.activeElement?.id === 'custom-name';
    const tabs = el('div', { className: 'tabs' }, ...TABS.filter(([k]) => (k !== 'cabin' || CABIN.some((r) => this.model.roles[r])) && (k !== 'sails' || this.gear)).map(([k, label]) => { const t = b(label, () => { this.tab = k; this.armed = null; this.draw(); }, this.tab === k); t.setAttribute('aria-pressed', this.tab === k); return t; }));
    const name = el('input', { id: 'custom-name', type: 'text', maxLength: 40, value: this.name, placeholder: 'Name your boat', oninput: () => { this.name = name.value; } }); name.setAttribute('aria-label', 'The name to save her under');
    const body = el('div', { className: 'body' }, ...this[`_${this.tab}`](b));
    this.box.replaceChildren(
      el('header', {}, el('h2', { textContent: entry.custom ? entry.name : 'Your own boat' }), b('Undo', () => this.undo(), false, { className: 'undo', disabled: !this.past.length }), b('Close', () => this.close(), false, { title: 'What is not saved waits here until you close this tab' })),
      el('p', { className: 'from', textContent: `Made from the ${this.base.name}. She sails just as that boat does.` }), tabs, body,
      el('footer', {}, el('div', { className: 'row' }, name, b(entry.custom ? 'Save' : 'Save boat', () => this.save(false), false, { className: 'go' })),
        el('div', { className: 'row' }, entry.custom && b('Save as new', () => this.save(true)), b('Start again', () => { this.past.push(JSON.stringify(this.state)); this.wear(this.fresh).then(() => { this._wait(); this.draw(); }); }), b('Download', () => this.download(), false, { title: 'A small file to keep or to send. It opens with “Open a boat file”.' }), entry.custom && b(this.sure ? 'Yes, delete her' : 'Delete', () => this.remove(sure))),
        el('p', { className: `said${this.said?.[1] ? ' bad' : ''}`, textContent: this.said?.[0] || '' })));
    this.box.querySelector('.said').setAttribute('role', 'status'); this.sure = false; this.said = null; this.drawn = this.tab; if (same) body.scrollTop = top; if (inHead) name.focus();
  }

  /** Dots of colour to choose from and a picker for any other. set(v): what choosing one does. */
  _colors(b, list, now, set, key) {
    const own = el('input', { type: 'color', value: now || '#ffffff', title: 'Any other colour' }); own.setAttribute('aria-label', 'Any other colour'); own.oninput = () => set(own.value, key, false); own.onchange = () => this.draw();
    return el('div', { className: 'row' }, ...list.map(([label, v]) => { if (v == null) return b(label, () => set(null), now == null); const d = b('', () => set(v), now === v, { title: label }); d.className = `dot${now === v ? ' on' : ''}`; d.style.background = v; d.setAttribute('aria-label', label); return d; }), own);
  }
  _choice(b, list, now, set) { return el('div', { className: 'row' }, ...list.map(([v, label]) => { const e = b(label, () => set(v), now === v); e.setAttribute('aria-pressed', now === v); return e; })); }
  _slide(label, value, lo, hi, step, set, unit = '') {
    const out = el('output', { textContent: `${step >= 1 ? value : value.toFixed(2)}${unit}` }), i = el('input', { type: 'range', min: lo, max: hi, step, value }); i.oninput = () => { out.textContent = `${step >= 1 ? i.valueAsNumber : i.valueAsNumber.toFixed(2)}${unit}`; set(i.valueAsNumber); }; i.onpointerup = () => i.blur();
    return el('label', { className: 'slide' }, label, i, out);
  }
  _set(title, ...kids) { return el('fieldset', {}, el('legend', { textContent: title }), ...kids); }

  _hull(b) {
    const s = this.look.s, put = (k) => (v, key, redraw = true) => this.change('look', () => { s[k] = v; }, key && `${k}`, redraw);
    const where = (what) => el('div', { className: 'row' }, b(this.armed === what ? 'Now click the hull' : 'Choose the place', () => { this.armed = this.armed === what ? null : what; this.draw(); }, this.armed === what), b('Clear spot', () => this.change('look', () => { s[`${what}At`] = null; }), !s[`${what}At`], { title: 'Let it find a clear spot, off the windows' }));
    const name = el('input', { type: 'text', maxLength: 24, value: s.name, placeholder: 'Name painted on the hull' }); name.oninput = () => { this.change('look', () => { s.name = name.value; }, 'hullname', false); more.hidden = !s.name; }; name.setAttribute('aria-label', 'Name painted on the hull');
    // a size of one's own holds the name where it is; 'Clear spot' lets it find a place again
    const more = el('div', { hidden: !s.name }, where('name'), this._slide('Size', this.look._at('name').k ?? 1, 0.2, 3, 0.05, (v) => this.change('look', () => { const { f, v: up } = this.look._at('name'); s.nameAt = { f, v: up, k: v }; }, 'sizename', false), ' ×'), el('p', { className: 'note', textContent: 'Or drag it along the hull, and turn the wheel over it to change its size.' }));
    if (!this.model._paint) return [el('p', { className: 'note', textContent: 'The hull of this boat cannot be painted yet. Her deck, sails and add-ons can still be changed.' })];
    return [
      this._set('Topsides', this._colors(b, HULLS, s.hull, put('hull'), 'hull')),
      this._set('Pattern', this._choice(b, [[null, 'None'], ...Object.keys(SKINS).map((k) => [k, k])], s.skin, put('skin')), s.skin && this._colors(b, HULLS, s.skinColor, put('skinColor'), 'skinColor')),
      this._set('Boot top and cove stripes', this._colors(b, STRIPES, s.stripe, put('stripe'), 'stripe')),
      this._set('Bottom paint', this._colors(b, BOTTOMS, s.bottom, put('bottom'), 'bottom'), el('p', { className: 'note', textContent: 'The Model view shows her out of the water.' })),
      this._set('Name on the hull', el('div', { className: 'row hullname' }, name), more),
    ];
  }

  _decals(b) {
    const s = this.look.s, D = s.decals, arts = [...Object.keys(DECALS), 'Text', ...LOGOS.map((l) => `@${l.id}`), ...(s.mine ? ['Mine'] : [])], change = (i, k, v, key, redraw = true) => this.change('look', () => { D[i][k] = v; }, key && `${key}${i}`, redraw);
    const pic = (art) => this._art({ art, color: '#e9eef2', text: 'Abc' }), logo = (l) => el('img', { src: logoUrl(l), alt: '', draggable: false, loading: 'lazy' });
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true }); file.onchange = async () => { const f = file.files[0]; if (!f) return; try { await this.look.own(f); if (D.length < DECALS_MOST) this._add('Mine'); else this.change('look', () => {}); } catch (e) { this.say(`That picture could not be read: ${e.message}`, true); } };
    if (!this.model._paint && !this.gear) return [el('p', { className: 'note', textContent: 'There is nowhere to put a decal on this boat yet.' })];
    return [
      this._set(D.length < DECALS_MOST ? 'Add a decal' : `${DECALS_MOST} decals is the most she takes`, D.length < DECALS_MOST && el('p', { className: 'note', textContent: 'Click one, or drag it on to her hull or a sail. Once there, drag it to move it and turn the wheel over it to change its size.' }), D.length < DECALS_MOST && el('div', { className: 'swatches' }, ...[...Object.keys(DECALS), 'Text'].map((k) => this._swatch(k, k, pic(k)))), el('div', { className: 'row' }, b(s.mine ? 'Another picture of your own' : 'A picture of your own', () => file.click()), file)),
      ...(D.length < DECALS_MOST ? [...new Set(LOGOS.map((l) => l.group))].map((group) => this._set(group, el('div', { className: 'swatches logos' }, ...LOGOS.filter((l) => l.group === group).map((l) => this._swatch(`@${l.id}`, l.name, logo(l)))))) : []),
      ...D.map((d, i) => {
        const text = d.art === 'Text' && el('input', { type: 'text', maxLength: 20, value: d.text }); if (text) { text.oninput = () => change(i, 'text', text.value, 'text', false); text.setAttribute('aria-label', 'The words'); }
        const kinds = el('select', {}, ...arts.map((a) => new Option(a === 'Mine' ? 'Your picture' : logoOf(a)?.name || a, a, false, a === d.art))); kinds.setAttribute('aria-label', 'Decal'); kinds.onchange = () => this.change('look', () => { d.art = kinds.value; if (d.art === 'Text') d.text ??= 'Ahoy'; });
        const on = d.on === 'hull', spots = DECAL_ON.filter(([k]) => k === 'hull' ? this.model._paint : this.gear && (k === 'main' || this.spec.headsails.some((h) => h.kind !== 'storm' && isLight(h.kind) === (k === 'kite'))));
        const part = el('div', { className: 'part' }, el('div', { className: 'row' }, kinds, b('Remove', () => this.change('look', () => { D.splice(i, 1); }))), text && el('div', { className: 'row' }, text), logoOf(d.art) && this._choice(b, [[false, 'Its own colours'], [true, 'One colour']], !!d.mono, (v) => change(i, 'mono', v)), d.art !== 'Mine' && (!logoOf(d.art) || d.mono) && this._colors(b, HULLS, d.color, (v, key, redraw = true) => change(i, 'color', v, key, redraw), 'decal'),
          this._choice(b, spots, d.on, (v) => { if (v !== 'hull') this.hoist(v === 'kite' ? 'kite' : 'white'); change(i, 'on', v); }),
          on && this._choice(b, [['both', 'Both sides'], ['port', 'Port'], ['starboard', 'Starboard']], d.side, (v) => change(i, 'side', v)),
          on && el('div', { className: 'row' }, b(this.armed === i ? 'Now click the hull' : 'Choose the place', () => { this.armed = this.armed === i ? null : i; this.draw(); }, this.armed === i)),
          this._slide(on ? 'Aft, forward' : 'Luff to leech', d.f, 0.02, 0.98, 0.01, (v) => change(i, 'f', v, 'f', false)), this._slide('Height', d.v, 0.05, 0.95, 0.01, (v) => change(i, 'v', v, 'v', false)), this._slide('Size', d.k, 0.2, 3, 0.05, (v) => change(i, 'k', v, 'k', false)), this._slide('Tilt', d.r || 0, -180, 180, 1, (v) => change(i, 'r', v, 'r', false), '°')); part.dataset.decal = i; return part;
      }),
    ];
  }

  _sails(b) {
    const s = this.look.s, H = this.spec.headsails, light = H.some((h) => isLight(h.kind)), put = (k) => (v) => this.change('look', () => { s[k] = v; });
    const suit = (k, title, start) => { const v = s[k], set = (q) => (c, key, redraw = true) => this.change('look', () => { s[k] = { ...(s[k] || start), [q]: c }; }, key && k + q, redraw);
      return this._set(title, this._choice(b, [[false, k === 'kite' ? 'As she comes' : 'The cloth’s own'], [true, 'My colours']], !!v, (on) => this.change('look', () => { s[k] = on ? { ...start } : null; })), v && this._colors(b, CLOTH_COLORS, v.a, set('a'), 'a'), v && this._choice(b, Object.keys(CUTS).map((c) => [c, CUT_NAMES[c]]), v.cut, set('cut')), v && v.cut !== 'plain' && this._colors(b, CLOTH_COLORS, v.b, set('b'), 'b')); };
    const number = el('input', { type: 'text', maxLength: 8, value: s.number, placeholder: 'Sail number' }); number.oninput = () => this.change('look', () => { s.number = number.value.trim().toUpperCase(); }, 'number', false); number.setAttribute('aria-label', 'Sail number');
    return [
      this._set('Show', this._choice(b, [['white', 'Sails up'], ...(light ? [['kite', 'Spinnaker']] : []), ['down', 'Stowed']], this.sails, (v) => { this.hoist(v); this.draw(); })),
      suit('sails', 'Mainsail and headsails', { a: '#f1efe8', b: '#1f5fa8', cut: 'head' }), light && suit('kite', 'Spinnaker', { a: '#f1efe8', b: '#b3282d', cut: 'radial' }),
      this._set('Cloth', this._choice(b, Object.entries(CLOTHS).map(([k, C]) => [k, C.name]), s.cloth, put('cloth')), CLOTHS[s.cloth].lift > 0.95 && el('p', { className: 'note', textContent: `In the simulator this racing cloth gives about ${Math.round((CLOTHS[s.cloth].lift / 0.95 - 1) * 100)}% more lift, as it does on any boat.` })),
      this._set('Window in the headsail', this._choice(b, [[false, 'None'], [true, 'Window']], s.window, put('window'))),
      this._set('Sail number', el('div', { className: 'row' }, number), this._slide('Size', s.numberK, 0.4, 2.5, 0.05, (v) => this.change('look', () => { s.numberK = v; }, 'numberK', false), ' ×')),
    ].filter(Boolean);
  }

  _surfaces(b, ids) {
    const F = this.finish, set = (id, k, key) => (v, dragged, redraw = true) => this.change('finish', () => { const f = { ...F[id], [k]: v }; if (v == null || v === 'own') delete f[k]; if (Object.keys(f).length) F[id] = f; else delete F[id]; }, dragged && id + key, redraw);
    const dots = [['White', '#f3f2ee'], ['Sand', '#d9c7a3'], ['Grey', '#9aa0a5'], ['Charcoal', '#3a3f45'], ['Teak', '#a6733c'], ['Navy', '#1d2c46'], ['Blue', '#1f5fa8'], ['Teal', '#1c8f8a'], ['Red', '#a8262a']];
    const list = ROLES.filter(([id]) => ids(id) && this.model.roles[id]).map(([id, label, kind]) => {
      const f = F[id] || {}, two = f.texture === 'stripes' || f.texture === 'check';
      return this._set(label, this._colors(b, [['As built', null], ...dots], f.color ?? null, set(id, 'color', 'c'), 'c'), TEXTURES[kind].length > 2 && this._choice(b, TEXTURES[kind], f.texture || 'own', set(id, 'texture', 't')), two && this._colors(b, dots, f.color2 || '#f3f2ee', set(id, 'color2', 'd'), 'd'));
    });
    for (const [i, [id]] of ROLES.filter(([id]) => ids(id) && this.model.roles[id]).entries()) { const own = list[i].querySelector('input[type=color]'); if (!F[id]?.color) own.value = this.model.roles[id]; }
    return list.length ? list : [el('p', { className: 'note', textContent: 'There is nothing here to change on this boat.' })];
  }
  _deck(b) { return this._surfaces(b, (id) => !CABIN.includes(id)); }
  _cabin(b) { return [el('p', { className: 'note', textContent: 'Choose Walk and a cabin on the left to see these.' }), ...this._surfaces(b, (id) => CABIN.includes(id))]; }

  /** The controls of a burgee: a picture of it, its shape and pattern, and what is on it. */
  _burgee(b, e, set) {
    const c = Object.assign(burgeeCanvas(), { className: 'burgee' }), show = () => drawBurgee(c, e, false); show(); this.notes.push(show); const logo = logoOf(e.art), arts = [['', 'Nothing'], ['Text', 'Letters'], ['Mine', 'A picture of your own'], ...Object.keys(DECALS).map((k) => [k, k]), ...LOGOS.map((l) => [`@${l.id}`, l.name])];
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true }); file.onchange = async () => {
      const f = file.files[0]; if (!f) return; try {
        const p = await picture(f), k = Math.min(1, 384 / Math.max(p.width, p.height)), q = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(p.width * k)), height: Math.max(1, Math.round(p.height * k)) }), g = q.getContext('2d'); g.drawImage(p, 0, 0, q.width, q.height); let url = q.toDataURL('image/png');
        if (url.length > 3.5e5) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, q.width, q.height); url = q.toDataURL('image/jpeg', 0.85); }      // a photograph: too large as it is to be kept with the boat
        this.change('extras', () => { e.pic = url; e.art = 'Mine'; });
      } catch (err) { this.say(`That picture could not be read: ${err.message}`, true); } };
    const pick = el('select', {}, ...arts.map(([v, name]) => new Option(name, v, false, v === (e.art || '')))); pick.setAttribute('aria-label', 'What is on the burgee'); pick.onchange = () => { if (pick.value === 'Mine' && !e.pic) { file.click(); pick.value = e.art || ''; } else this.change('extras', () => { if (pick.value) e.art = pick.value; else delete e.art; }); };
    const text = e.art === 'Text' && el('input', { type: 'text', maxLength: 12, value: e.text ?? 'YC' }); if (text) { text.oninput = () => set('text')(text.value, 'text', false); text.setAttribute('aria-label', 'The letters'); }
    const start = { pennant: 0.32, swallow: 0.4, square: 0.5 }[e.shape || 'pennant'];
    return [c, this._choice(b, BURGEE.shape, e.shape || 'pennant', set('shape')), this._choice(b, BURGEE.design, e.design || 'plain', set('design')), (e.design || 'plain') !== 'plain' && this._colors(b, HULLS, e.color2 || '#f3f2ee', set('color2'), 'color2'),
      el('div', { className: 'row' }, el('small', { textContent: 'On it' }), pick, e.art === 'Mine' && b('Change', () => file.click()), file), text && el('div', { className: 'row' }, text),
      logo && this._choice(b, [[false, 'Its own colours'], [true, 'One colour']], !!e.mono, set('mono')), e.art && e.art !== 'Mine' && (!logo || e.mono) && this._colors(b, HULLS, e.color3 || '#f3f2ee', set('color3'), 'color3'),
      e.art === 'Mine' && this._choice(b, [[false, 'In the middle'], [true, 'Covers the burgee']], !!e.cover, set('cover')),
      e.art && !(e.art === 'Mine' && e.cover) && this._slide('Its size', e.k ?? 1, 0.3, 2, 0.05, (v) => set('k')(v, 'k', false)), e.art && !(e.art === 'Mine' && e.cover) && this._slide('Its place', e.f ?? start, 0.1, 0.9, 0.01, (v) => set('f')(v, 'f', false)),
      this._choice(b, BURGEE.where, e.where || 'halyard', set('where'))].filter(Boolean);
  }
  _parts(b) {
    const X = this.extras, fits = fitExtras(this.model), L = this.base && this.model.spec.loa;
    return [...EXTRAS.filter(([id]) => X[id] || takes(this.model, id)).map(([id, label, color, sets]) => {
      const e = X[id], tick = el('input', { type: 'checkbox', checked: !!e }); tick.onchange = () => this.change('extras', () => { if (tick.checked) X[id] = {}; else delete X[id]; });
      const box = el('div', { className: 'part' }, el('label', { className: 'tick' }, tick, label)); if (!e) return box;
      const set = (k) => (v, key, redraw = true) => this.change('extras', () => { e[k] = v; }, key && id + k, redraw);
      box.append(this._colors(b, id === 'german' ? [['White', '#e6e4dc'], ['Red', '#a8262a'], ['Blue', '#1f5fa8'], ['Green', '#1f7a4a'], ['Yellow', '#f0b23c'], ['Black', '#16181a']] : [['Navy', '#1d2c46'], ['Blue', '#1f5fa8'], ['Teal', '#1c8f8a'], ['Green', '#1f4a36'], ['Red', '#a8262a'], ['Yellow', '#f0b23c'], ['Sand', '#c9b58f'], ['Grey', '#8b9095'], ['White', '#f3f2ee'], ['Black', '#16181a']], e.color || color, set('color'), 'color'));
      if (id === 'flag') box.append(this._choice(b, FLAGS, e.design || 'plain', set('design')), ...((e.design || 'plain') !== 'plain' ? [this._colors(b, HULLS, e.color2 || '#f3f2ee', set('color2'), 'color2')] : []));
      if (id === 'burgee') box.append(...this._burgee(b, e, set));
      for (const [k, name, lo, hi] of sets) { if (id === 'burgee' && k === 'high' && (e.where || 'halyard') !== 'halyard') continue; const n = k === 'n', most = k === 's' || k === 'boom' ? Math.min(hi, L) : hi, now = e[k] ?? fits[id][k]; box.append(this._slide(name, now, Math.min(lo, now), Math.max(most, now), n ? 1 : 0.05, (v) => set(k)(v, 'slide', false), n ? '' : ' m')); }
      if (id === 'bimini') box.append(el('div', { className: 'row' }, b('All the way aft', () => this.change('extras', () => Object.assign(e, toStern(this.model, e))))));
      const note = el('p', { className: 'note warn' }), tell = () => { note.textContent = noteExtra(this.model, id, X[id] || {}); note.hidden = !note.textContent; }; tell(); this.notes.push(tell); box.append(note);
      if (Object.keys(e).some((k) => sets.some(([q]) => q === k))) box.append(el('div', { className: 'row' }, b('Fit to the boat', () => this.change('extras', () => { for (const [k] of sets) delete e[k]; }))));
      return box;
    }), el('p', { className: 'note', textContent: 'These are for looks: they do not change her weight, her windage or where you can walk.' })];
  }
}
