// The boats, each in its own berth: in a line, a ring or a marina (berths.js), where they are made fast
// to docks that can be walked on.
//
// The selected boat always sits at the world origin with her bow to -z: selecting
// another one moves and turns the whole fleet, so that for nav.js and the places the
// selected boat's own coordinates are still world coordinates.

import * as THREE from 'three';
import { addSeaMask } from './seamask.js';
import { applyOptions } from './options.js';
import { LAYOUTS, apart, between, journey } from './berths.js';
import { fitted } from './sail/specs.js';
import { settings } from './settings.js';
import { lookKept } from './boats/custom.js';

/** How much lower than her marks a boat floats as she is fitted out, m: loaded (sail/specs.js, `sink`). */
const sinkOf = (boat) => fitted(boat.id, settings.boatOptions[boat.id])?.sink || 0;

/** Put a look (sail/look.js) on a boat that is only walked on. materials: those she was built with. */
export async function paint(model, materials, look) {
  const { Look, cleanLook } = await import('./sail/look.js'), L = new Look({ model, materials, gear: { restyle() {} }, boat: {} });
  await L.put(cleanLook(look)); return L;
}
/** Free what a boat holds on the graphics card. Materials shared with other boats stay. */
export function scrap(boat) { boat.group.traverse((m) => m.geometry?.dispose()); boat._paint?.tex.dispose(); boat.undress?.(); }

const HOUSE_TOP = 5;  // boats block the view up to about here; above it there is only rigging

const _ray = new THREE.Ray(), _aim = new THREE.Vector3(), _hit = new THREE.Vector3(), _inv = new THREE.Matrix4(), _eye = new THREE.Vector3();

export class Fleet {
  /** `reach`: how many berths either side of the selected boat are built and drawn. */
  constructor(boats, materials, reach = Infinity, layout = 'line') {
    this.entries = boats;
    this.materials = materials;
    this.reach = reach;
    this.group = new THREE.Group();
    this.group.name = 'fleet';
    this.boats = [];           // those built so far
    this.selected = null;
    this._pending = new Map(); // id -> promise of a boat
    this.arrange(layout);
  }

  _berth(id) { return this.entries.findIndex((b) => b.id === id); }
  _apart(a, b) { return apart(this.layout, this._berth(a), this._berth(b), this.entries.length); }
  _inReach(id) { return this._berth(id) >= 0 && this._apart(id, this.selected.id) <= this.reach; }

  /** Build a boat (once) and put it in its berth. Resolves null if it is not available. */
  moor(id) {
    if (!this._pending.has(id)) {
      this._pending.set(id, this._build(id).catch((err) => {
        console.warn(`Boat "${id}" could not be loaded:`, err);
        this._pending.delete(id);
        return null;
      }));
    }
    return this._pending.get(id);
  }

  async _build(id) {
    const entry = this.entries.find((b) => b.id === id);
    if (!entry) return null;
    const materials = entry.custom ? this.ownMaterials() : this.materials, boat = (await entry.load()).build(materials);
    if (entry.custom) await paint(boat, materials, lookKept(id));
    return this._enter(boat, id);
  }

  /** Put a boat just built in the berth of boat `id`. */
  _enter(boat, id) {
    boat.id = id;
    applyOptions(boat);
    addSeaMask(boat);
    boat.bulk = new THREE.Box3();   // hulls and superstructure, in the boat's own coordinates
    for (const m of boat.group.children) {
      if (m === boat.navMesh || !m.geometry) continue;   // options (groups) are left out
      m.geometry.computeBoundingBox();
      boat.bulk.union(m.geometry.boundingBox);
    }
    boat.bulk.max.y = Math.min(boat.bulk.max.y, HOUSE_TOP);
    this.boats.push(boat);
    this.group.add(boat.group);
    this._moor(boat);
    this._place(boat);
    boat.group.visible = false;     // until show() has looked at it
    if (boat.moor) boat.moor.visible = false;
    return boat;
  }

  /** The shared materials with a bottom paint of a boat's own, for one that is painted. */
  ownMaterials() { return { ...this.materials, antifoul: this.materials.antifoul.clone() }; }

  /** Put another build of the same boat in her place (the customizer's, or the one that was there): returns the one taken out, which is kept by the caller. */
  swap(boat, id) {
    const i = this.boats.findIndex((b) => b.id === id), was = this.boats[i];
    if (was) { this.boats.splice(i, 1); this.group.remove(was.group); if (was.moor) { this.group.remove(was.moor); was.moor = null; } }
    if (boat.bulk) { this.boats.push(boat); this.group.add(boat.group); this._moor(boat); this._place(boat); } else this._enter(boat, id);
    boat.group.visible = true; if (boat.moor) boat.moor.visible = true;
    this._pending.set(id, Promise.resolve(boat)); this._floors = null; if (this.selected === was) this.selected = boat;
    return was;
  }
  /** Drop what was built of a boat, so that she is built anew when next wanted. */
  forget(id) {
    this._pending.delete(id); const i = this.boats.findIndex((b) => b.id === id); if (i < 0) return; const [b] = this.boats.splice(i, 1);
    this.group.remove(b.group); if (b.moor) this.group.remove(b.moor); scrap(b); this._floors = null;
  }

  /** Build the rest of the fleet, nearest first, letting the page draw in between. */
  async fill() {
    const from = this.selected;
    const order = this.entries.map((b) => b.id).filter((id) => this._inReach(id))
      .sort((a, b) => this._apart(a, from.id) - this._apart(b, from.id));
    for (const id of order) {
      if (this.selected !== from) return;   // another boat was chosen: that call fills it
      if (this._berth(id) < 0) continue;    // taken out of the harbor meanwhile
      await this.moor(id);
      await new Promise((done) => setTimeout(done, 30));
    }
  }

  /** Choose a boat. travel() then brings it to the origin. Returns how far away it is, in metres. */
  select(boat) {
    const n = this.entries.length, to = this._at(boat.id);
    this.selected = boat; this._floors = null; this.trip = { from: this.at || to, to };
    return journey(this.layout, this.trip.from, to, n);
  }

  /** Move the whole fleet so that the place f (0 to 1) of the way to the selected boat is at the origin, bow to -z. */
  travel(f = 1) {
    const { from, to } = this.trip, p = (this.at = f >= 1 ? to : between(this.layout, from, to, f, this.entries.length)), c = Math.cos(p.a), s = Math.sin(p.a), g = this.group;
    g.rotation.y = -p.a; g.position.set(-(c * p.x - s * p.z), 0, -(s * p.x + c * p.z)); g.updateMatrixWorld(true);
  }

  /**
   * Lay the boats out another way: 'line', 'circle' or 'marina', or with other boats in the berths (entries, the selected one
   * among them). The selected one stays where it is. A boat already built that has no berth now is kept, out of sight, for when she is back.
   */
  arrange(layout, entries = this.entries) {
    this.layout = layout; this.entries = entries; this.at = null; this._floors = null;
    if (this.dock) { this.group.remove(this.dock); this.dock.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); this.dock = null; }
    if (this.entries.length > 1 && LAYOUTS[layout].dock) this.group.add((this.dock = LAYOUTS[layout].dock(this.entries.length)));
    for (const b of this.boats) { this._moor(b); this._place(b); }
    if (this.selected) { this.select(this.selected); this.travel(); }
  }
  /** A boat's berth. Once she is built her beam is known, which the marina uses (a narrow boat lies alongside a finger). */
  _at(id, boat = this.boats.find((b) => b.id === id)) { return LAYOUTS[this.layout].berth(this._berth(id), this.entries.length, boat?.bulk ? boat.bulk.max.x - boat.bulk.min.x : undefined); }
  _place(boat) {
    const p = this._at(boat.id, boat); boat.sink = sinkOf(boat);
    for (const g of [boat.group, boat.moor]) if (g) { g.position.set(p.x, g === boat.group ? -boat.sink : 0, p.z); g.rotation.y = p.a; }
    for (const m of boat.navMesh?.children || []) if (m.name === 'sea-mask') m.position.y = boat.sink;      // the sea stays where it was
  }
  /** Float again every boat whose load has changed (her options, in the settings). True if any moved. */
  refloat() { let moved = false; for (const b of this.boats) if (sinkOf(b) !== b.sink) { b.sink = sinkOf(b); this._moor(b); this._place(b); moved = true; } return moved; }

  /** Make a boat fast to the docks, where there are any: a gangplank and her lines (berths.js), kept apart from the boat herself. */
  _moor(boat) {
    if (boat.moor) { this.group.remove(boat.moor); boat.moor.traverse((m) => m.geometry?.dispose()); boat.moor = null; }
    this._floors = null;
    if (!this.dock || this._berth(boat.id) < 0) return;
    boat.moor = LAYOUTS[this.layout].moor(boat, boat.bulk.max.x - boat.bulk.min.x, sinkOf(boat)); boat.moor.visible = boat.group.visible && this.dock.visible; this.group.add(boat.moor);
  }

  /** Everything that can be walked on: the selected boat's floors and, where there are docks, those, the gangplanks and the other boats that are drawn. */
  floors() {
    if (this._floors) return this._floors;
    const out = (this._floors = [this.selected.navMesh]);
    if (!this.dock?.visible) return out;
    out.push(this.dock.nav);
    for (const b of this.boats) if (b === this.selected || b.group.visible) { if (b.moor?.nav) out.push(b.moor.nav); if (b !== this.selected) out.push(b.navMesh); }
    return out;
  }
  /** The boat that a walkable mesh belongs to: her own floors or her gangplank. Null for the docks. */
  owner(mesh) { return (mesh && this.boats.find((b) => b.navMesh === mesh || b.moor?.nav === mesh)) || null; }
  /** Where a visitor stands on the dock astern of a boat, at the foot of her gangplank, as one of her places; null where there is no dock. */
  ashore(boat) { return this.dock ? LAYOUTS[this.layout].ashore(boat.moor?.t) : null; }

  /** Points round everything the sun's shadows are wanted on, as things lie now. */
  corners() {
    const out = [];
    for (const e of this.entries) {
      if (!this._inReach(e.id)) continue; const p = this._at(e.id), c = Math.cos(p.a), s = Math.sin(p.a);
      for (const x of [-4.5, 4.5]) for (const z of [1.5, -19]) for (const y of [0, HOUSE_TOP]) out.push(new THREE.Vector3(p.x + c * x + s * z, y, p.z - s * x + c * z).applyMatrix4(this.group.matrix));
    }
    return out;
  }

  /**
   * Choose which boats to draw. `alone` leaves only the selected one. Given the `eye` of someone
   * looking at the selected boat from outside, boats standing in the way are left out (unless
   * `passing`: then only one that the eye is inside of).
   * Returns true if anything changed: the shadows then need drawing again.
   */
  show({ alone = false, eye = null, passing = false } = {}) {
    let changed = false;
    for (const b of this.boats) {
      const on = b === this.selected || (!alone && this._inReach(b.id) && !(eye && this._inTheWay(b, eye, passing)));
      if (on !== b.group.visible) { b.group.visible = on; changed = true; }
      if (b.moor) b.moor.visible = on && !alone;
    }
    if (this.dock && this.dock.visible === alone) { this.dock.visible = !alone; changed = true; }
    if (changed) this._floors = null;
    return changed;
  }

  _inTheWay(boat, eye, passing) {
    _inv.copy(boat.group.matrixWorld).invert(); _eye.copy(eye).applyMatrix4(_inv);      // looked at from that boat's own place
    if (boat.bulk.containsPoint(_eye)) return true;
    if (passing) return false;
    const L = this.selected.spec.loa;
    for (const f of [0.15, 0.5, 0.85]) {     // can the stern, the middle and the bow be seen?
      _aim.set(0, 2, -f * L).applyMatrix4(_inv);
      _ray.origin.copy(_eye);
      _ray.direction.subVectors(_aim, _eye).normalize();
      if (_ray.intersectBox(boat.bulk, _hit) && _hit.distanceTo(_eye) < _aim.distanceTo(_eye)) return true;
    }
    return false;
  }

  /** The boat a ray meets first, if it is not the selected one. */
  neighbourAt(raycaster) {
    raycaster.far = 500;
    const parts = this.boats.filter((b) => b.group.visible).flatMap((b) => b.group.children.filter((m) => m !== b.navMesh));
    const hit = raycaster.intersectObjects(parts, false)[0];
    const boat = hit && this.boats.find((b) => b.group === hit.object.parent);   // options' parts are not looked at: they sit inside the boat's outline
    return boat && boat !== this.selected ? boat : null;
  }
}
