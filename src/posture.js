// Sitting and lying down: on a seat, a settee or a berth, at true scale.
//
// Seats and berths are not walkable (only floors and decks are), so this looks at the boat's own
// surfaces: what you are looking at (desktop) or what is under your head (headset). Sitting puts your
// eyes where a seated person's would be; lying down finds the long way of the berth, lays a figure as
// tall as you along it, and says how much room there is. The figure stays when you get up, so you can
// stand back and look at it.

import * as THREE from 'three';
import { settings } from './settings.js';

const DOWN = new THREE.Vector3(0, -1, 0), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _n = new THREE.Vector3();
const SEATED_EYE = 0.45;   // eyes above the seat, as a share of height (adults: about 0.45)
const LYING_EYE = 0.13;    // eyes above the mattress, metres
const SPAN = 2.6;          // furthest a berth is followed each way, metres

export class Posture {
  constructor(app) {
    this.app = app;
    this.mode = 'stand';   // stand | sit | lie
    this.eye = null;       // eye height above the rig while sitting or lying (desktop)
    this.text = '';
    this.ray = new THREE.Raycaster();
    this.figure = null;
  }

  get nav() { return this.app.nav; }

  /** The boat's own meshes, without the walk mesh or the figure. */
  _solids() {
    const out = [], boat = this.app.boat;
    boat.group.traverse((m) => { if (m.isMesh && m !== boat.navMesh && m.name !== 'nav' && m.visible !== false && !m.material.transparent) out.push(m); });
    return out;
  }

  /** The first upward-facing surface hit by a ray, in boat (world) space, or null. */
  _surface(ray, far, solids = this._solids()) {
    ray.far = far;
    for (const h of ray.intersectObjects(solids, false)) {
      if (!h.face) continue;
      _n.copy(h.face.normal).transformDirection(h.object.matrixWorld);
      if (_n.y > 0.75) return h.point.clone();
      if (_n.y < -0.2) continue;    // looking through the underside of something: keep going
      return null;                  // a wall or a seat back first
    }
    return null;
  }

  /** Where to sit or lie: the seat looked at (desktop), or the one under the head (headset). */
  _target() {
    const nav = this.nav, cam = this.app.camera;
    cam.getWorldPosition(_v);
    if (!nav.inXR) {
      cam.getWorldDirection(_w);
      this.ray.set(_v, _w);
      const p = this._surface(this.ray, 3.2);
      if (p && p.y < _v.y - 0.25) return p;
    }
    this.ray.set(_w.set(_v.x, _v.y - 0.15, _v.z), DOWN);
    return this._surface(this.ray, 2.2);
  }

  /** The floor (walk mesh) under a point, or null. */
  _floorUnder(p) { return this.nav.groundY(p.x, p.z, p.y, 0.3, 2.4); }

  sit() {
    const p = this._target();
    if (!p) return this._say('Look at a seat, a settee or a berth, then choose Sit.');
    const nav = this.nav, was = this.mode === 'stand' ? this.app.rig.position.y : this._floorUnder(p);
    const high = was == null ? 0.45 : p.y - was;
    // sit back against the seat back, if there is one within reach, and face away from it
    const back = this._back(p);
    if (back) p.addScaledVector(back.dir, Math.max(0, back.d - 0.24));
    this.mode = 'sit';
    this.eye = SEATED_EYE * settings.height;
    this._place(p, this.eye, back ? Math.atan2(back.dir.x, back.dir.z) : null);
    if (!nav.inXR && back) { nav.look.pitch = -0.15; nav._applyWalk(); }
    this._say(was == null ? 'Sitting.' : high < 0.12 ? 'Sitting on the floor.' : `Sitting on a seat ${Math.round(high * 100)} cm above the floor. Move to stand up.`);
  }

  /** The nearest seat back (or wall) round a seat: its direction from p and distance, or null. */
  _back(p) {
    const solids = this._solids(); let best = null;
    for (let a = 0; a < 360; a += 30) {
      const r = (a * Math.PI) / 180, d = new THREE.Vector3(Math.sin(r), 0, Math.cos(r));
      this.ray.set(_v.set(p.x, p.y + 0.25, p.z), d); this.ray.far = 0.8;
      const h = this.ray.intersectObjects(solids, false)[0];
      if (h && (!best || h.distance < best.d)) best = { d: h.distance, dir: d };
    }
    return best;
  }

  lie() {
    const p = this._target();
    if (!p) return this._say('Look at a berth or a settee, then choose Lie down.');
    const bed = this._measure(p), h = settings.height;
    // the top of the head a few centimetres short of the head of the berth, on its centreline
    const dir = bed.dir, head = bed.mid.clone().addScaledVector(dir, bed.length / 2 - 0.04);
    const room = bed.length - h;
    this.mode = 'lie';
    this.eye = LYING_EYE;
    const eyeAt = head.clone().addScaledVector(dir, -0.11);
    this._place(eyeAt, this.eye, Math.atan2(dir.x, dir.z));   // look along the body, towards the feet
    if (!this.nav.inXR) { this.nav.look.pitch = 0.9; this.nav._applyWalk(); }
    this._lay(head, dir.clone().negate(), bed.y);
    const cm = (m) => `${Math.round(m * 100)} cm`;
    this._say(`This berth is about ${bed.length.toFixed(2)} m long and ${cm(bed.width)} wide${bed.length >= SPAN * 2 - 0.1 ? ' or more' : ''}${bed.length < 1.2 || bed.width < 0.4 ? ': hardly a berth' : ''}. ` +
      (room >= 0 ? `You are ${h.toFixed(2)} m tall: ${cm(room)} to spare.` : `You are ${h.toFixed(2)} m tall: ${cm(-room)} too short for you.`));
  }

  /** Get up: on to the floor beside or below. */
  stand(quiet) {
    if (this.mode === 'stand') return;
    const nav = this.nav, rig = this.app.rig;
    this.mode = 'stand'; this.eye = null;
    if (nav.inXR) {
      this.app.camera.getWorldPosition(_v);
      const y = nav.groundY(_v.x, _v.z, rig.position.y, 0.6, 2.4);
      if (y != null) rig.position.y = y;
    } else {
      const y = nav.groundY(rig.position.x, rig.position.z, rig.position.y, 0.2, 2.4);
      if (y != null) rig.position.y = y;
      nav.look.pitch = 0; nav._applyWalk();
    }
    rig.updateMatrixWorld(true);
    if (!quiet) this._say('');
    nav.onChange();
  }

  /** Forget the posture without moving (the navigator has moved the visitor somewhere else). */
  reset() { this.mode = 'stand'; this.eye = null; this.text = ''; }

  /** Take the figure away. */
  clear() { if (this.figure) { this.figure.removeFromParent(); this.figure = null; } this._say(''); }

  _say(t) { this.text = t; this.nav.onChange(); return false; }

  /** Put the eyes `eye` above the point p; yaw in radians (three.js, about +y), or null to keep it. */
  _place(p, eye, yaw) {
    const nav = this.nav, rig = this.app.rig;
    nav._land?.();
    if (nav.inXR) {
      if (yaw != null) { // turn the play space so the visitor faces that way
        this.app.camera.getWorldDirection(_v);
        rig.rotation.y += yaw - Math.atan2(-_v.x, -_v.z);
        rig.updateMatrixWorld(true);
      }
      nav._headOffset(_w);
      const local = this.app.camera.position.y;            // eye height the headset reports in the play space
      rig.position.set(p.x - _w.x, p.y + eye - local, p.z - _w.z);
    } else {
      nav.mode = 'walk';
      rig.position.copy(p);
      if (yaw != null) nav.look.yaw = yaw;
      nav._applyWalk();
    }
    rig.updateMatrixWorld(true);
    nav.place = null;
  }

  /**
   * The berth through p: fill the level surface it lies on, on a grid, then fit the tightest rectangle round it.
   * Returns its long way (dir, pointing to the head end), its length and width, the middle, and the height.
   */
  _measure(p) {
    const local = this._near(p), ray = this.ray, step = 0.05, n = Math.ceil(SPAN / step), key = (i, j) => (i + n) * 1000 + (j + n);
    const hit = (i, j) => { _v.set(p.x + i * step, p.y + 0.3, p.z + j * step); ray.set(_v, DOWN); ray.far = 0.4; return ray.intersectObjects(local, false)[0]; };
    const high = [], level = (i, j) => { const h = hit(i, j), d = h ? h.point.y - p.y : -1; if (d > 0.05 && d < 0.17) high.push([i * step, j * step]); return d > -0.06 && d < 0.17; };   // pillows lie a little higher
    const seen = new Set([key(0, 0)]), filled = new Set(), cells = [], todo = [[0, 0]];
    while (todo.length && cells.length < 6000) {
      const [i, j] = todo.pop();
      if (!level(i, j)) continue;
      cells.push([i * step, j * step]); filled.add(key(i, j));
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, k = key(a, b); if (Math.abs(a) <= n && Math.abs(b) <= n && !seen.has(k)) { seen.add(k); todo.push([a, b]); } }
    }
    for (const m of local) m.geometry.dispose();
    if (cells.length < 4) return { dir: new THREE.Vector3(0, 0, -1), length: step, width: step, mid: p.clone(), y: p.y };
    let best = null;
    for (let a = 0; a < 90; a += 2) {
      const r = (a * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const [x, z] of cells) { const u = x * c + z * sn, v = -x * sn + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const L = u1 - u0 + step, W = v1 - v0 + step;
      if (!best || L * W < best.area) best = { area: L * W, c, sn, u: [u0, u1], v: [v0, v1], L, W };
    }
    const { c, sn } = best, key2 = (d, k) => key(Math.round((d.x * k) / step), Math.round((d.z * k) / step));
    const run = (d) => { let k = 0; while (k < SPAN && filled.has(key2(d, k + step))) k += step; return k; };
    const across = (d) => run(d) + run(d.clone().negate()) + step;
    // of the rectangle's two ways, the berth runs the way that is longer through the spot looked at
    const a1 = new THREE.Vector3(c, 0, sn), a2 = new THREE.Vector3(-sn, 0, c);
    let dir = across(a1) >= across(a2) ? a1 : a2;
    // head where the pillows are; failing that, at the end further from the visitor
    const pillows = high.reduce((t, [x, z]) => t + Math.sign(x * dir.x + z * dir.z), 0);
    this.app.camera.getWorldPosition(_w);
    if (Math.abs(pillows) > 3 ? pillows < 0 : _w.sub(p).setY(0).dot(dir) > 0) dir = dir.negate();
    // measure along the line through the spot looked at: a shelf level with the mattress may widen the
    // surface, but the body lies where the visitor chose
    const side = new THREE.Vector3(dir.z, 0, -dir.x), ahead = run(dir), behind = run(dir.clone().negate());
    const length = ahead + behind + step, width = across(side);
    const mid = p.clone().addScaledVector(dir, (ahead - behind) / 2);
    return { dir, length, width, mid, y: p.y };
  }

  /** Small meshes of the up-facing triangles within reach of p, one for each of the boat's meshes, so that the many probes stay quick. */
  _near(p) {
    const out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    const box = new THREE.Box3(new THREE.Vector3(p.x - SPAN - 0.3, p.y - 0.4, p.z - SPAN - 0.3), new THREE.Vector3(p.x + SPAN + 0.3, p.y + 0.4, p.z + SPAN + 0.3)), tb = new THREE.Box3();
    const flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    for (const m of this._solids()) {
      const g = m.geometry, P = g.attributes.position, I = g.index, N = I ? I.count : P.count, pos = [];
      m.updateWorldMatrix(true, false);
      if (!g.boundingBox) g.computeBoundingBox();
      if (!tb.copy(g.boundingBox).applyMatrix4(m.matrixWorld).intersectsBox(box)) continue;
      for (let i = 0; i < N; i += 3) {
        const ia = I ? I.getX(i) : i, ib = I ? I.getX(i + 1) : i + 1, ic = I ? I.getX(i + 2) : i + 2;
        a.fromBufferAttribute(P, ia).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, ib).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, ic).applyMatrix4(m.matrixWorld);
        tb.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c); if (!tb.intersectsBox(box)) continue;
        n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize();
        if (Math.abs(n.y) < 0.75) continue;
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
      if (pos.length) out.push(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), flat));
    }
    return out;
  }

  /** Lay a figure as tall as the visitor, the top of its head at `head`, along `feet`, on a surface at height y. */
  _lay(head, feet, y) {
    if (this.figure) this.figure.removeFromParent();
    const h = settings.height, g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x38d6c4, roughness: 0.6, transparent: true, opacity: 0.55, depthWrite: false });
    const limb = (r, x, z0, z1, lift) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, z1 - z0 - 2 * r), 6, 12).rotateX(Math.PI / 2), mat); m.position.set(x, lift ?? r, -(z0 + z1) / 2); g.add(m); };
    const headR = 0.062 * h;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(headR, 20, 14), mat); skull.scale.set(0.85, 1, 1.05); skull.position.set(0, headR, -headR * 1.05); g.add(skull);
    limb(0.035 * h, 0, 0.12 * h, 0.17 * h);                                     // neck
    limb(0.085 * h, 0, 0.16 * h, 0.52 * h, 0.07 * h); g.children.at(-1).scale.set(1.45, 0.75, 1);   // chest and belly, wider than deep
    for (const s of [-1, 1]) {
      limb(0.034 * h, s * 0.135 * h, 0.18 * h, 0.56 * h);                    // arms at the sides
      limb(0.05 * h, s * 0.055 * h, 0.5 * h, 0.955 * h);                      // legs
      limb(0.028 * h, s * 0.06 * h, 0.94 * h, 1.0 * h, 0.05 * h);             // feet, toes up
    }
    g.position.set(head.x, y + 0.005, head.z);
    g.rotation.y = Math.atan2(-feet.x, -feet.z);
    g.traverse((m) => { if (m.isMesh) { m.renderOrder = 5; m.castShadow = false; } });
    g.name = 'posture-figure';
    this.app.scene.add(g);
    this.figure = g;
  }
}
