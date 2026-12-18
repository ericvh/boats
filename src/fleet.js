// The row of boats.
//
// Every boat in the registry lies in one line, sterns level, each in its own
// berth. The selected boat always sits at the world origin: selecting another
// one slides the whole row along, so that for nav.js and the places the
// selected boat's own coordinates are still world coordinates.

import * as THREE from 'three';
import { addSeaMask } from './seamask.js';
import { applyOptions } from './options.js';

const BERTH = 14;     // metres between centrelines: about 6 m of water between two catamarans
const HOUSE_TOP = 5;  // boats block the view up to about here; above it there is only rigging

const _ray = new THREE.Ray(), _aim = new THREE.Vector3(), _hit = new THREE.Vector3(), _box = new THREE.Box3();

export class Fleet {
  /** `reach`: how many berths either side of the selected boat are built and drawn. */
  constructor(boats, materials, reach = Infinity) {
    this.entries = boats;
    this.materials = materials;
    this.reach = reach;
    this.group = new THREE.Group();
    this.group.name = 'fleet';
    this.boats = [];           // those built so far
    this.selected = null;
    this._pending = new Map(); // id -> promise of a boat
  }

  _berth(id) { return this.entries.findIndex((b) => b.id === id); }
  _inReach(id) { return Math.abs(this._berth(id) - this._berth(this.selected.id)) <= this.reach; }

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
    const boat = (await entry.load()).build(this.materials);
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
    boat.group.position.x = -BERTH * this._berth(id);
    boat.group.visible = false;     // until show() has looked at it
    this.boats.push(boat);
    this.group.add(boat.group);
    return boat;
  }

  /** Build the rest of the row, nearest first, letting the page draw in between. */
  async fill() {
    const from = this.selected, at = this._berth(from.id);
    const order = this.entries.map((b) => b.id).filter((id) => this._inReach(id))
      .sort((a, b) => Math.abs(this._berth(a) - at) - Math.abs(this._berth(b) - at));
    for (const id of order) {
      if (this.selected !== from) return;   // another boat was chosen: that call fills the row
      await this.moor(id);
      await new Promise((done) => setTimeout(done, 30));
    }
  }

  /** Bring a boat to the origin. Returns how far the row moved, in metres along x. */
  select(boat) {
    const before = this.group.position.x;
    this.selected = boat;
    this.group.position.x = -boat.group.position.x;
    this.group.updateMatrixWorld(true);
    return this.group.position.x - before;
  }

  /** The stretch of x that the row takes up, as seen from the selected boat. */
  get extent() {
    const at = this._berth(this.selected.id), last = this.entries.length - 1;
    const lo = Math.max(0, at - this.reach), hi = Math.min(last, at + this.reach);
    return [(at - hi) * BERTH - 4, (at - lo) * BERTH + 4];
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
    }
    return changed;
  }

  _inTheWay(boat, eye, passing) {
    _box.copy(boat.bulk).translate(_hit.set(this.group.position.x + boat.group.position.x, 0, 0));
    if (_box.containsPoint(eye)) return true;
    if (passing) return false;
    const L = this.selected.spec.loa;
    for (const f of [0.15, 0.5, 0.85]) {     // can the stern, the middle and the bow be seen?
      _aim.set(0, 2, -f * L);
      _ray.origin.copy(eye);
      _ray.direction.subVectors(_aim, eye).normalize();
      if (_ray.intersectBox(_box, _hit) && _hit.distanceTo(eye) < _aim.distanceTo(eye)) return true;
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
