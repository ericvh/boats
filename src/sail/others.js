// Sailing together: the other boats, drawn. Each is a model of her own with a rig and a Boat that nobody steps,
// which wears what her own browser says of her (net.js). She is shut up and has no screens: she is only seen from outside.

import * as THREE from 'three';
import { SHUT, LARGE } from '../kit.js';
import { BOATS } from '../boats/registry.js';
import { cleanCustom, dressed, extrasToTell } from '../boats/custom.js';
import { applyOptions } from '../options.js';
import { SAILING, fitted } from './specs.js';
import { Boat } from './boat.js';
import { shapeOf } from './aero.js';
import { Rig } from './rig.js';
import { NavLights } from './lights.js';
import { Look, cleanLook } from './look.js';
import { HAZARDS } from './hazards.js';
import { POSE, AWAY, wearPose, poseWorld, poseEta, poseLights } from './net.js';

const NEAR = 800, WAKE = 500;      // metres: within which her sails are worked every frame; within which she leaves a wake

/** A name that floats over a boat, the same size however far off she is. */
export function nameplate() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), sizeAttenuation: false, depthTest: false, transparent: true, fog: false }));
  s.scale.set(0.224, 0.042, 1); s.renderOrder = 6; s.visible = false; s.userData.text = null;
  return s;
}
export function write(s, text) {
  if (s.userData.text === text) return; s.userData.text = text;
  const tex = s.material.map, c = tex.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  g.font = '600 46px -apple-system, "Segoe UI", Roboto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 9; g.strokeStyle = 'rgba(8,14,20,.8)'; g.strokeText(text, 256, 50, 490); g.fillStyle = '#fff'; g.fillText(text, 256, 50, 490); tex.needsUpdate = true;
}
const lookKey = (me) => JSON.stringify(me.look || null), optsKey = (me) => JSON.stringify(me.opts || null), dressKey = (me) => JSON.stringify(me.dress || null);
/** Her options as her sailor has them (which keel), if the boat drawn is the one she sails: a stand-in comes as from the yard. */
const optsOf = (me, id) => (id === me.boat && me.opts) || {};
/** Those of her options that change how boat `id` sails, and so what is built for her (specs.js, `variants`). */
const sailsAs = (id, opts) => Object.keys(SAILING[id]?.variants || {}).map((k) => opts[k]).join();

export class Others {
  constructor(app, net, small) { Object.assign(this, { app, net, small, list: new Map(), f: new Float32Array(POSE), building: false, _w: {} }); }

  /** The boat of this site's most like one that is not in this browser (imported from git by her sailor alone). */
  _standIn(me) {
    if (SAILING[me.boat] && BOATS.some((b) => b.id === me.boat)) return me.boat;
    const mine = BOATS.filter((b) => SAILING[b.id] && !b.imported && !b.custom), kind = mine.filter((b) => !!SAILING[b.id].mono === me.mono);
    return (kind.length ? kind : mine).sort((a, b) => Math.abs(SAILING[a.id].lwl - me.lwl) - Math.abs(SAILING[b.id].lwl - me.lwl))[0].id;
  }

  async _build(p) {
    const { app } = this, me = p.me, id = this._standIn(me), entry = BOATS.find((b) => b.id === id), opts = optsOf(me, id), rec = id === me.boat && me.dress ? cleanCustom({ ...me.dress, extras: extrasToTell(me.dress.extras), base: id }) : null, o = { ready: false, asked: me.boat, dress: dressKey(me), id, looks: lookKey(me), opts: optsKey(me), sails: sailsAs(id, opts), skip: 0, seen: null }; this.list.set(p.id, o); this.building = true;
    try {
      await new Promise((r) => setTimeout(r, 30));
      const mats = { ...app.materials, antifoul: app.materials.antifoul.clone() }, spec = fitted(id, opts), model = (await (rec ? dressed(entry, rec) : entry.load())).build(mats);
      model.group.remove(model.navMesh); model.group.rotation.order = 'YXZ'; model.id = id; applyOptions(model, opts);
      const gear = new Rig(model, spec, model.materials || mats), skip = new Set(); gear.group.traverse((m) => skip.add(m)); for (const q of Object.values(model.parts)) q.group.traverse((m) => skip.add(m));
      model.group.traverse((m) => { if (m.isMesh) m.frustumCulled = m.frustumCulled && !m.material.transparent; });
      const nav = new NavLights(model, spec, skip), F = model.furnishings; model.group.add(nav.group); if (F?.meshes.length) F.show(F.shut ? SHUT : LARGE);
      const boat = new Boat(id, spec); boat.reset({});
      const look = new Look({ model, gear, boat, materials: mats }); look.s = this._look(me); await look.apply();
      Object.assign(o, { model, gear, nav, boat, look, mats, group: model.group, label: nameplate(), top: spec.main.head[0] });
      if (this.list.get(p.id) !== o) return this._scrap(o);      // she left, or changed boats, while this one was building
      model.group.visible = false; app.scene.add(model.group, o.label); o.ready = true;
    } catch (e) { console.error('others:', e); o.failed = true; } finally { this.building = false; }
  }
  /** Her paint, as her sailor has it: all but a logo of their own, which stays in their browser. */
  _look(me) { const s = cleanLook({ ...(me.look || {}), mine: undefined }); if (s.logo === 'Mine') s.logo = null; return s; }
  _scrap(o) {
    if (!o.group) return; o.group.removeFromParent(); o.label.removeFromParent(); o.label.material.map.dispose(); o.label.material.dispose(); o.gear.dispose(); o.mats.antifoul.dispose(); o.model.undress?.(); o.model._paint?.tex?.dispose();
    o.group.traverse((m) => { if (m.isMesh || m.isLine || m.isPoints) m.geometry?.dispose(); });
  }
  _drop(id) { const o = this.list.get(id); this.list.delete(id); if (o) this._scrap(o); }
  clear() { for (const id of [...this.list.keys()]) this._drop(id); }

  /**
   * Each frame. ox, oz: where this browser's own boat is, which the picture is drawn round. world: the chart she is
   * on, as a pose carries it. wake(boat, dt): leaves a boat's wake on the sea.
   */
  update(dt, ox, oz, world, wake) {
    const { net, app, f } = this;
    for (const [id, o] of this.list) { const p = net.peers.get(id); if (!p?.me || p.me.boat !== o.asked || o.dress !== dressKey(p.me) || o.sails !== sailsAs(o.id, optsOf(p.me, o.id))) this._drop(id); }      // gone, in another boat, or the same one with another keel: she is built again
    for (const p of net.peers.values()) {
      if (!p.me) continue; const o = this.list.get(p.id), M = app.mates, out = M?.crewing(p.id); if (out) p.poses.length = 0;      // crew on somebody's boat, whatever was still on its way of their own
      if (out || (M?.aboard && M.skipper === p.id)) { if (o?.ready) { o.group.visible = o.label.visible = false; o.seen = null; } continue; }      // nor is the boat we are aboard drawn twice
      if (!o) { if (!this.building) this._build(p); continue; }
      if (!o.ready) continue;
      if (o.opts !== optsKey(p.me)) { o.opts = optsKey(p.me); applyOptions(o.model, optsOf(p.me, o.id)); }
      if (o.looks !== lookKey(p.me)) { o.looks = lookKey(p.me); o.look.s = this._look(p.me); o.look.apply(); }
      const here = net.sample(p, f) && poseWorld(f) === world; o.group.visible = o.label.visible = !!here; if (!here) { o.seen = null; continue; }
      const b = wearPose(o.boat, f, dt), at = b.origin(), far = Math.hypot(b.p[0] - ox, b.p[2] - oz), lift = app.wx.water(b.p[0], b.p[2], this._w).h - poseEta(f);      // her own sea's height out, this one's in
      o.group.position.set(at[0] - ox, at[1] + lift - (b.spec.sink || 0), at[2] - oz); o.group.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]);
      b.shape = shapeOf(b.c); if (far < NEAR || ++o.skip % 8 === 0) o.gear.update(far < NEAR ? dt : dt * 8, b);
      o.nav.down = !!b.damage.mast; o.nav.show(poseLights(f), Math.max(Math.abs(b.c.throttle[0]), Math.abs(b.c.throttle[1])) > 0.02);
      if (far < WAKE) wake(b, dt);
      const name = p.me.name || `Boat ${p.id}`, star = app.stars?.of(p.id), under = star?.under && HAZARDS[star.under].name.toLowerCase(); const with_ = app.mates?.crewOf(p.id) || [], shown = with_.length ? `${name} with ${with_.map((id) => app.together.called(id)).join(', ')}` : name; write(o.label, p.age > AWAY ? `${name} (away)` : app.voice.state === 'on' && app.voice.them.get(p.id)?.radio ? `${name} (radio)` : under ? `${name} (${under})` : star?.has ? `${name} ★` : shown); o.label.position.set(b.p[0] - ox, o.top + 2.5, b.p[2] - oz);
      o.seen = { id: p.id, name, boat: o.model.spec.name, standIn: o.id !== p.me.boat, x: b.p[0], z: b.p[2], heading: b.heading, kn: Math.abs(b.out.bsp), far, away: p.age > AWAY };
    }
  }
  /** The boats in sight: [{ id, name, boat, x, z, heading, kn, far, away }], nearest first. */
  seen() { return [...this.list.values()].filter((o) => o.seen).map((o) => o.seen).sort((a, b) => a.far - b.far); }
}
