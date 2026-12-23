// Getting around the boat.
//
// Desktop: "orbit" (look at the boat from outside) and "walk" (first person;
// drag to look, WASD/arrows to move, click a floor to jump there). In a marina
// the docks and the gangplanks are floors too: a walk starts on the dock, and
// walking up another boat's gangplank makes her the chosen boat. The model
// view is an orbit of the chosen boat alone with the sea taken away, so the
// view can go under her as well.
//
// Headset: you stand at true scale and can physically walk a couple of steps.
// To go further, point at any deck or floor and pinch / pull the trigger:
//   * Apple Vision Pro - look at the spot and pinch (transient-pointer input).
//   * Quest - controller trigger or hand pinch; right stick snap-turns,
//     left stick glides.
// A floating menu jumps between named places and toggles the table-top model.
//
// How tall the visitor is comes from settings.js. A headset measures that for itself, so there the
// setting is only used if asked for: see headheight.js.

import * as THREE from 'three';
import { settings, onSettings, eyeLevel } from './settings.js';
import { HeadHeight } from './headheight.js';
import { Posture } from './posture.js';
import { Beam, PalmMenu } from './xrui.js';

const REACH = 14;        // longest teleport, metres
const MINI_LENGTH = 0.7; // length of the table-top model, metres
const ZOOM = [6, 140];   // nearest and farthest outside view, metres
const TILT = [-0.05, 1.45], TILT_MODEL = [-1.45, 1.45];   // how low and how high the outside view goes, radians: over the sea, and round the model

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3();
// Stooping on the desktop, for boats that ask for it (spec.stoop): walkable decks less than `above` over the
// floor are seats and steps, higher ones are a roof; the eyes stay `under` below its top (deck, lining and
// the top of the head), and never drop below `lowest`. Metres.
const STOOP = { above: 1.2, under: 0.2, lowest: 1.0 };

export class Navigator {
  constructor(app) {
    this.app = app;
    this.mode = 'orbit';
    this.orbit = { target: new THREE.Vector3(), dist: 27, az: 2.35, el: 0.3 };
    this._frameBoat();
    this.look = { yaw: 0, pitch: 0 };
    this.keys = new Set();
    this.ray = new THREE.Raycaster();
    this.mini = false;
    this.flight = null;
    this.aims = new Map();
    this.session = null;
    this.snapLatch = false;
    this.height = new HeadHeight(app.renderer, app.camera, (rise) => { if (app.panel) app.panel.group.position.y += rise; });
    this.onChange = () => {};
    this.posture = new Posture(app);

    // teleport marker + pointer beams
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.22, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38d6c4, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false }),
    );
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.045, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, toneMapped: false }),
    );
    this.marker = new THREE.Group();
    this.marker.add(ring, dot);
    this.marker.renderOrder = 10; ring.renderOrder = 10; dot.renderOrder = 11;
    this.marker.visible = false;
    app.scene.add(this.marker);
    this.beams = [0, 1].map(() => new Beam(app.scene));
    this.palm = new PalmMenu(app.renderer);
    this.buttons = {};

    this._bindDesktop();
    this._bindXR();
    this._applyOrbit();
    onSettings(() => {
      if (!this.inXR && this.mode === 'walk') this._applyWalk();
      this.onChange();
    });
  }

  /** Aim the outside view at the selected boat. */
  _frameBoat() {
    const L = this.app.boat.spec.loa;
    this.orbit.target.set(0, 0.14 * L, -L / 2);
    this.orbit.dist = 1.75 * L;
  }

  /**
   * Called after another boat, `far` metres off, has been selected. In a headset you are simply aboard;
   * on the desktop the fleet glides and turns until she is at the origin, under an outside view that
   * keeps its angle, and its zoom relative to the boat's length.
   */
  boatChanged(far, previous) {
    this.place = null;
    this.posture.reset(); this.posture.clear();
    if (this.inXR) { this.flight = null; this.app.travel(1); this.goToXRStart(); this.onChange(); return; }
    const o = this.orbit, from = o.target.clone(), dist = o.dist;
    this._frameBoat();
    const zoom = dist / (1.75 * previous.spec.loa);
    this.flight = {
      f: 0, time: Math.min(2.2, 0.8 + far * 0.012),
      from, to: o.target.clone(), dist0: dist, dist1: THREE.MathUtils.clamp(o.dist * zoom, ...ZOOM),
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.flight.f = 1;
    this.mode = 'orbit';
    this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0);
    this._fly(0);
    this.onChange();
  }

  /** One step of the glide from the previous boat to the selected one. */
  _fly(dt) {
    const k = this.flight;
    k.f = Math.min(1, k.f + dt / k.time);
    const e = k.f * k.f * (3 - 2 * k.f);
    this.orbit.target.lerpVectors(k.from, k.to, e);
    this.orbit.dist = THREE.MathUtils.lerp(k.dist0, k.dist1, e);
    this.app.travel(e);
    if (k.f === 1) this.flight = null;
    this._applyOrbit();
  }

  /** End a glide at once: the view is about to be used for something else. */
  _land() { if (this.flight) { this.flight.f = 1; this._fly(0); } }

  get home() { return this.app.boat.places[0].id; }
  /** Where a walk starts: on the dock astern of the boat where there is one, else at her first place. */
  get start() { return this.app.places()[0].id; }
  get rig() { return this.app.rig; }
  get camera() { return this.app.camera; }
  get inXR() { return this.app.renderer.xr.isPresenting; }

  // ------------------------------------------------------------ floor queries

  /** Height of the floor under a boat-space point, or null if there is none within reach. */
  groundY(x, z, yRef, up = 0.75, down = 1.6) {
    this.ray.set(_v.set(x, yRef + up, z), DOWN);
    this.ray.far = up + down;
    const h = this.ray.intersectObjects(this._floors(), false)[0];
    this._under = h ? h.object : null;
    return h ? h.point.y : null;
  }

  /** What can be walked on: the boat's own floors and, in a marina, the docks, the gangplanks and the other boats. */
  _floors() { return this.mini ? [this.app.boat.navMesh] : this.app.fleet.floors(); }

  /** Stepping on to another boat, or on to her gangplank, makes her the chosen one. `mesh`: what the visitor now stands on. */
  _step(mesh) { const b = mesh && this.app.fleet.owner(mesh); if (b && b !== this.app.boat) this.app.board(b); }

  /** The chosen boat has changed under a visitor who walked aboard: the fleet moved by `m` and turned by `turn`, and the visitor with it. */
  carried(m, turn) {
    this.place = null; this.posture.reset(); this.posture.clear(); this._frameBoat();
    this.rig.position.applyMatrix4(m);
    if (this.inXR) this.rig.rotation.y += turn; else { this.look.yaw += turn; this._applyWalk(); }
    this.rig.updateMatrixWorld(true);
    this.onChange();
  }

  /** The boats have been moored another way: a visitor left standing over the water goes back to where a walk starts. */
  relaid() {
    if (!this.app.places().some((q) => q.id === this.place)) this.place = null;
    if (this.mini || this.posture.mode !== 'stand' || (!this.inXR && this.mode !== 'walk')) return;
    const p = this.inXR ? this.camera.getWorldPosition(_v) : this.rig.position;
    if (this.groundY(p.x, p.z, this.rig.position.y, 0.5, 0.6) != null) return;
    if (this.inXR) this.goToXRStart(); else this.goTo(this.start);
  }

  /** First walkable surface along a world-space ray. Returns a boat-space point. */
  floorHit(ray, far) {
    ray.far = far;
    const h = ray.intersectObjects(this._floors(), false)[0];
    if (!h) return null;
    return { world: h.point.clone(), local: this.app.world.worldToLocal(h.point.clone()), distance: h.distance };
  }

  // ------------------------------------------------------------------ places

  /** Stand at a boat-space position facing a heading (degrees clockwise from the bow). */
  standAt(x, y, z, headingDeg) {
    this._land();
    this.posture.reset();
    if (this.mini) this.setMini(false);
    const yaw = headingDeg == null ? null : -THREE.MathUtils.degToRad(headingDeg);
    if (this.inXR) {
      if (yaw != null) {
        // turn the play space so that the way the user is facing becomes the heading
        this.camera.getWorldDirection(_v);
        const facing = Math.atan2(-_v.x, -_v.z);
        this.rig.rotation.y += yaw - facing;
        this.rig.updateMatrixWorld(true);
      }
      this._headOffset(_w);
      this.rig.position.set(x - _w.x, y, z - _w.z);
      if (this.app.panel) this.app.panel.snap = true;   // the menu arrives with you, not a second later
    } else {
      this.mode = 'walk';
      this.rig.position.set(x, y, z);
      if (yaw != null) { this.look.yaw = yaw; this.look.pitch = 0; }
      this._applyWalk();
    }
    this.rig.updateMatrixWorld(true);
    if (this.groundY(x, z, y, 0.3, 0.6) != null) this._step(this._under);
    this.onChange();
  }

  goTo(place) {
    const p = typeof place === 'string' ? this.app.places().find((q) => q.id === place) : place;
    if (!p) return;
    const y = this.groundY(p.t, -p.s, p.y ?? 1.2, 1.2, 2.5);
    this.place = p.id;      // before standAt, which tells the page: the place's button lights up at once
    this.standAt(p.t, y ?? p.y ?? 0, -p.s, p.heading ?? 0);
  }

  /** Horizontal offset of the headset from the play-space origin, in world space. */
  _headOffset(out) {
    this.rig.updateMatrixWorld(true);
    this.camera.getWorldPosition(out).sub(this.rig.position);
    out.y = 0;
    return out;
  }

  turn(deg) {
    const a = -THREE.MathUtils.degToRad(deg);
    if (!this.inXR) { this.look.yaw += a; this._applyWalk(); return; }
    this.camera.getWorldPosition(_v);                     // pivot about the head
    this.rig.position.sub(_v).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a).add(_v);
    this.rig.rotation.y += a;
    this.rig.updateMatrixWorld(true);
  }

  // ---------------------------------------------------------- table-top model

  /**
   * The model view: the chosen boat alone, with no sea (main.js leaves the other boats out). On the desktop
   * it is an outside view that can go under her; in a headset she is a model on a table.
   */
  setMini(on) {
    if (on === this.mini) return;
    this._land();
    this.mini = on;
    this.app.env.ocean.visible = !on;
    if (on) { this.posture.reset(); this.mode = this.inXR ? 'walk' : 'orbit'; }
    else this.orbit.el = THREE.MathUtils.clamp(this.orbit.el, ...TILT);
    this._table(on && this.inXR);
    if (!this.inXR) { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this._applyOrbit(); }
    this.onChange();
  }

  /** Stand the boats on a table as a model in front of a visitor in a headset, or put them back on the water at full size. */
  _table(on) {
    const { world, renderer } = this.app;
    if (on) {
      // park the visitor astern and float the model in front of them
      this.rig.position.set(0, 0.02, 30);
      this.rig.rotation.y = 0;
      this.rig.updateMatrixWorld(true);
      const L = this.app.boat.spec.loa, k = MINI_LENGTH / L;
      world.scale.setScalar(k);
      // model centre one metre ahead at table height
      world.position.set(0, 0.95, 30 - 1.05 + (L / 2) * k);
    } else {
      world.scale.setScalar(1);
      world.position.set(0, 0, 0);
    }
    world.updateMatrixWorld(true);
    renderer.shadowMap.needsUpdate = true;
    this.app.env.setFocus(on ? world.position : null);
  }

  // ------------------------------------------------------------------ desktop

  setMode(mode) {
    if (this.mini) this.setMini(false);
    if (mode === 'orbit') this.posture.reset();
    if (mode === 'walk' && this.mode !== 'walk') { this.goTo(this.app.places().some((q) => q.id === this.place) ? this.place : this.start); return; }
    this.mode = mode;
    if (mode === 'orbit') { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this._applyOrbit(); }
    this.onChange();
  }

  _applyOrbit() {
    const o = this.orbit, c = this.camera;
    c.position.set(
      o.target.x + o.dist * Math.sin(o.az) * Math.cos(o.el),
      this.mini ? o.target.y + o.dist * Math.sin(o.el) : Math.max(0.4, o.target.y + o.dist * Math.sin(o.el)),   // kept out of the sea, when there is one
      o.target.z + o.dist * Math.cos(o.az) * Math.cos(o.el),
    );
    c.lookAt(o.target);
  }

  /** Eye height above the floor on the desktop: the visitor's own, unless the boat is too low to stand up in. */
  _eye() {
    if (this.posture.eye != null && !this.mini) return this.posture.eye;   // sitting or lying down
    const eye = eyeLevel(settings.height), b = this.app.boat, p = this.rig.position;
    if (!b?.spec.stoop || this.mini) return eye;
    this.ray.set(_s.set(p.x, p.y + STOOP.above, p.z), UP);
    this.ray.far = eye + STOOP.under - STOOP.above;
    const h = this.ray.intersectObject(b.navMesh, false)[0];
    return h ? Math.max(STOOP.lowest, Math.min(eye, h.point.y - p.y - STOOP.under)) : eye;
  }

  _applyWalk() {
    this.rig.rotation.set(0, this.look.yaw, 0);
    this.camera.position.set(0, this._eye(), 0);
    this.camera.rotation.set(this.look.pitch, 0, 0, 'YXZ');
  }

  _bindDesktop() {
    const el = this.app.renderer.domElement;
    let drag = null;
    const aim = this.aim = (e) => { const r = el.getBoundingClientRect(); this.ray.far = Infinity; this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera); return this.ray; };
    el.addEventListener('pointercancel', () => { if (drag?.held) this.app.customizer.drop(); drag = null; });
    el.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, moved: 0, held: !this.inXR && e.button === 0 && !!this.app.customizer?.grab(aim(e)) };      // held: a name or decal, to be moved over the boat
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (this.inXR) return;
      if (!drag) { if (this.app.customizer?.on && e.pointerType === 'mouse') el.style.cursor = this.app.customizer.over(aim(e)) ? 'grab' : ''; return; }
      if (drag.held) { el.style.cursor = 'grabbing'; this.app.customizer.drag(aim(e)); return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (this.mode === 'orbit') {
        this.orbit.az -= dx * 0.006;
        this.orbit.el = THREE.MathUtils.clamp(this.orbit.el + dy * 0.005, ...(this.mini ? TILT_MODEL : TILT));
        this._applyOrbit();
      } else {
        this.look.yaw += dx * 0.0035;
        this.look.pitch = THREE.MathUtils.clamp(this.look.pitch + dy * 0.0035, -1.4, 1.4);
        this._applyWalk();
      }
    });
    el.addEventListener('pointerup', (e) => {
      if (drag?.held) { drag = null; el.style.cursor = ''; this.app.customizer.drop(); return; }
      const click = drag && drag.moved < 5;
      drag = null;
      if (!click || this.inXR) return;
      this._land();
      aim(e);
      // from outside, clicking another boat selects it
      if (this.app.customizer?.pick(this.ray)) return;   // placing a decal
      if (this.app.feedback?.pick(this.ray)) return;   // marking a spot for design feedback
      const other = this.mode === 'orbit' && this.app.fleet.neighbourAt(this.ray);
      if (other) { this.app.selectBoat(other.id); return; }
      const hit = this.floorHit(this.ray, 200);
      if (hit) { this.place = null; this.standAt(hit.local.x, hit.local.y, hit.local.z, this.mode === 'walk' && !this.mini ? null : this._headingToward(hit.local)); }
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!this.inXR && this.app.customizer?.resize(aim(e), e.deltaY)) return;      // the decal under the pointer, larger or smaller
      if (this.mode !== 'orbit') return;
      const zoom = (d) => THREE.MathUtils.clamp(d * Math.exp(e.deltaY * 0.001), ...ZOOM);
      this.orbit.dist = zoom(this.orbit.dist);
      if (this.flight) { this.flight.dist0 = zoom(this.flight.dist0); this.flight.dist1 = zoom(this.flight.dist1); }
      this._applyOrbit();
    }, { passive: false });
    addEventListener('keydown', (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      this.keys.add(e.code);
      if (this.mode === 'walk' && !this.mini) {
        if (e.code === 'KeyQ') this.turn(-30);
        if (e.code === 'KeyE') this.turn(30);
        if (e.code === 'KeyX') this.posture.mode === 'sit' ? this.posture.stand() : this.posture.sit();
        if (e.code === 'KeyZ') this.posture.mode === 'lie' ? this.posture.stand() : this.posture.lie();
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  /** Face roughly the way the camera was looking when a spot was picked from outside. */
  _headingToward(p) {
    this.camera.getWorldPosition(_v);
    return THREE.MathUtils.radToDeg(Math.atan2(p.x - _v.x, -(p.z - _v.z)));
  }

  _walkKeys(dt) {
    const k = this.keys;
    const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const r = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    const turn = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
    if (turn) { this.look.yaw -= turn * 1.6 * dt; this._applyWalk(); }
    if (!f && !r) return;
    if (this.posture.mode !== 'stand') { this.posture.stand(); return; }   // moving gets you up first
    const speed = (k.has('ShiftLeft') || k.has('ShiftRight') ? 3.2 : 1.5) * dt;
    if (this._glide(this.rig.position, this.look.yaw, f * speed, r * speed, this.rig.position) && this.app.boat.spec.stoop) {
      this.camera.position.y += (this._eye() - this.camera.position.y) * Math.min(1, dt * 8);   // duck under a deck edge, not jump
    }
  }

  /** Move along the floor; refuses steps that would leave a walkable surface. */
  _glide(from, yaw, fwd, right, rigPos) {
    const dx = -Math.sin(yaw) * fwd + Math.cos(yaw) * right;
    const dz = -Math.cos(yaw) * fwd - Math.sin(yaw) * right;
    const feetY = rigPos.y;
    const y = this.groundY(from.x + dx, from.z + dz, feetY, 0.5, 0.6);
    if (y == null) return false;
    rigPos.x += dx; rigPos.z += dz;
    rigPos.y = THREE.MathUtils.lerp(feetY, y, 0.45);
    this._step(this._under);
    return true;
  }

  // ---------------------------------------------------------------------- XR

  _bindXR() {
    const xr = this.app.renderer.xr;
    xr.addEventListener('sessionstart', () => {
      const session = (this.session = xr.getSession());
      this.aims.clear();
      this.height.start();
      if (this.app.panel) this.app.panel.snap = true;
      session.addEventListener('selectstart', (e) => {
        const a = this._aim(e.inputSource, e.frame);
        if (a) a.down = true;
      });
      session.addEventListener('selectend', (e) => {
        this._aim(e.inputSource, e.frame, true);
        this._commit(e.inputSource);
      });
      session.addEventListener('inputsourceschange', (e) => { for (const s of e.removed) this.aims.delete(s); });
      // start where the desktop view was, or in the cockpit
      const start = this.mode === 'walk' && !this.mini ? this.rig.position.clone() : null;
      const yaw = this.look.yaw;
      this.camera.position.set(0, 0, 0); this.camera.rotation.set(0, 0, 0);
      if (this.mini) { this.mode = 'walk'; this._table(true); }   // the model, on its table
      else if (start) { this.rig.position.copy(start); this.rig.rotation.set(0, yaw, 0); }
      else { this.rig.rotation.set(0, 0, 0); this.goToXRStart(); }
      this.onChange();
    });
    xr.addEventListener('sessionend', () => {
      this.session = null;
      this.aims.clear();
      this.height.end();
      this.marker.visible = false;
      for (const b of this.beams) b.visible = false;
      if (this.app.panel) { this.app.panel.group.visible = false; this.app.panel.setOpen(false); }
      if (this.mini) { this.setMini(false); this.setMode('orbit'); return; }
      // carry the headset position back to the desktop walk view
      this.mode = 'walk';
      this.look.pitch = 0;
      this.look.yaw = this.rig.rotation.y;
      this._applyWalk();
      this.onChange();
    });
  }

  goToXRStart() {
    const all = this.app.places(), p = all.find((q) => q.id === this.place) || all[0];
    this.rig.position.set(p.t, this.groundY(p.t, -p.s, p.y ?? 1.2, 1.2, 2.5) ?? 0, -p.s);
    this.rig.rotation.set(0, -THREE.MathUtils.degToRad(p.heading ?? 0), 0);
    this.rig.updateMatrixWorld(true);
  }

  /** Work out what an input source is pointing at. */
  _aim(src, frame, keepIfLost = false) {
    const xr = this.app.renderer.xr;
    let a = this.aims.get(src);
    if (!a) this.aims.set(src, (a = { down: false, kind: null, origin: new THREE.Vector3(), dir: new THREE.Vector3(), point: new THREE.Vector3() }));
    const pose = frame && src.targetRaySpace ? frame.getPose(src.targetRaySpace, xr.getReferenceSpace()) : null;
    if (!pose) { if (!keepIfLost) a.kind = null; return a; }
    this.rig.updateMatrixWorld(true);
    _m.fromArray(pose.transform.matrix).premultiply(this.rig.matrixWorld);
    a.origin.setFromMatrixPosition(_m);
    a.dir.set(0, 0, -1).transformDirection(_m);
    this.ray.set(a.origin, a.dir);
    this.ray.far = 50;
    const ui = this.app.panel ? this.app.panel.raycast(this.ray) : null;
    if (ui) { a.kind = 'ui'; a.ui = ui; a.point.copy(ui.point); return a; }
    const hit = this.floorHit(this.ray, this.mini ? 4 : REACH);
    if (hit) { a.kind = 'floor'; a.point.copy(hit.world); a.local = hit.local; }
    else a.kind = null;
    return a;
  }

  _commit(src) {
    const a = this.aims.get(src);
    if (!a) return;
    a.down = false;
    if (a.kind !== 'ui' && this.app.feedback?.armed) { this.ray.set(a.origin, a.dir); this.app.feedback.pick(this.ray); }
    else if (a.kind === 'ui') this.app.panel.click(a.ui);
    else if (a.kind === 'floor') { this.place = null; this.standAt(a.local.x, a.local.y, a.local.z, null); }
    if (src.targetRayMode === 'transient-pointer') this.aims.delete(src);
    a.kind = null;
  }

  _updateXR(dt, frame) {
    const session = this.session;
    if (!session || !frame) return;
    this.height.update();
    let shown = null, beam = 0, hover = null;
    for (const b of this.beams) b.visible = false;
    for (const src of session.inputSources) {
      if (src.targetRayMode === 'screen') continue;
      const a = this._aim(src, frame);
      const tracked = src.targetRayMode === 'tracked-pointer';
      if (a.kind && (a.down || tracked) && (!shown || a.down)) shown = a;
      if (tracked && beam < 2) { // controllers and tracked hands get a visible beam
        const end = a.kind ? a.point : _v.copy(a.origin).addScaledVector(a.dir, 2.5);
        this.beams[beam++].set(a.origin, end, a.kind === 'ui' ? (a.ui?.action ? 'ui' : null) : a.kind);
      }
      if (a.kind === 'ui' && (tracked || a.down)) hover = a.ui;
      const gp = src.gamepad;
      if (gp) { // X or Y on the left controller opens and closes the menu, as in the simulator
        const L = (this.buttons[src.handedness] ||= {});
        for (const i of [4, 5]) { const p = !!gp.buttons[i]?.pressed; if (p && !L[i] && src.handedness === 'left' && this.app.panel) this.app.panel.setOpen(!this.app.panel.open); L[i] = p; }
      }
      if (gp && gp.axes.length >= 2 && !this.mini) {
        const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0], ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1];
        if (src.handedness === 'left') {
          if (Math.hypot(ax, ay) > 0.25) {
            if (this.posture.mode !== 'stand') this.posture.stand();
            this.camera.getWorldDirection(_v);
            const yaw = Math.atan2(-_v.x, -_v.z);
            this.camera.getWorldPosition(_w);
            this._glide(_w, yaw, -ay * 1.5 * dt, ax * 1.5 * dt, this.rig.position);
          }
        } else if (Math.abs(ax) > 0.65) {
          if (!this.snapLatch) { this.turn(ax > 0 ? 30 : -30); this.snapLatch = true; }
        } else if (Math.abs(ax) < 0.3) this.snapLatch = false;
      }
    }
    if (shown && shown.kind === 'floor') {
      this.marker.visible = true;
      this.marker.position.copy(shown.point);
      this.marker.position.y += 0.01;
      this.marker.scale.setScalar(this.mini ? 0.12 : 1);
    } else this.marker.visible = false;
    if (this.app.panel) {
      this.app.panel.hover(hover);
      if (this.palm.update(dt, frame, this.camera, this.rig) && !this.app.panel.open) this.app.panel.setOpen(true);
      this.app.panel.follow(this.camera, this.rig, dt);
    }
  }

  update(dt, frame) {
    if (this.inXR) this._updateXR(dt, frame);
    else if (this.flight) this._fly(dt);
    else if (this.mode === 'walk' && !this.mini) this._walkKeys(dt);
  }
}
