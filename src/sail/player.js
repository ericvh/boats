// The person on board: where they stand, what they look at, and their hands on the helm.
//
// Positions are kept in boat coordinates, so you travel with the deck. In a headset the play space is
// placed on the boat every frame: with a "steady" horizon it only turns with the boat's heading and the
// deck heels under your feet (easier on the stomach); otherwise it is fixed to the deck, heel and all.
//
// Quest: trigger points (menu, floor to jump to, wheel); grip near the wheel or tiller takes hold of it;
// left stick walks; right stick snap-turns and trims the mainsheet; A tacks or gybes, B hands over to or
// takes over from the pilot, X or Y opens the menu. Vision Pro: look and pinch; pinch on the wheel and
// move your hand sideways to steer. Daggerboards are held the same way, by the orange strap: lift to raise.

import * as THREE from 'three';
import { WHEEL_TURNS } from './rig.js';
import { settings, eyeLevel } from '../settings.js';
import { HeadHeight } from '../headheight.js';
import { Beam, PalmMenu } from '../xrui.js';

const DEG = Math.PI / 180, REACH = 16, GRAB = 0.17;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _h = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class Player {
  constructor(app) {
    this.app = app; this.mode = 'chase'; this.level = true;
    this.pos = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.place = null;
    this.orbit = { az: 2.5, el: 0.2, dist: 30 }; this.closer = { az: Math.PI - 0.45, el: 0.08, dist: 2.3 };      // round the boat, and round somebody aboard
    this.keys = new Set(); this.ray = new THREE.Raycaster(); this.floor = null; this.grab = null; this.aims = new Map(); this.session = null; this.latch = {}; this.idle = 0;
    this.height = new HeadHeight(app.renderer, app.camera, (rise) => { app.hud.group.position.y += rise; });

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.22, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38d6c4, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false, fog: false }));
    ring.renderOrder = 10; this.marker = ring; ring.visible = false; app.scene.add(ring);
    this.beams = [0, 1].map(() => new Beam(app.scene)); this.palm = new PalmMenu(app.renderer);
    const skin = new THREE.MeshStandardMaterial({ color: 0x2b3a44, roughness: 0.7 }), cuff = new THREE.MeshStandardMaterial({ color: 0x38d6c4, roughness: 0.7 });
    this.hands = [0, 1].map(() => { const h = new THREE.Group(); const palm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12).scale(0.72, 0.62, 1.15), skin), c = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.029, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0, 0.065), cuff); h.add(palm, c); h.visible = false; app.rig.add(h); return h; });
    this._desktop(); this._xr();
  }

  get inXR() { return this.app.renderer.xr.isPresenting; }
  get group() { return this.app.model.group; }
  /** Eye level on the desktop: from the visitor's height, and lower (sitting, stooping) in the cockpit and cabin of the little keelboat. */
  get eye() { return eyeLevel(settings.height) * (this.app.boat.spec.mono && this.pos.y < 0.65 ? 0.74 : 1); }

  // -------------------------------------------------------------- standing

  boatChanged(steer) { // steer: the place to stand when steering
    const nav = this.app.model.navMesh; this.floor = new THREE.Mesh(nav.geometry, nav.material); this.floor.updateMatrixWorld(true);   // at rest, in boat coordinates
    this.steer = steer; this.grab = null; this.goTo(steer, true); this.steerY = this.pos.y;
  }
  groundY(x, z, y, up = 0.75, down = 1.6) { this.ray.set(_v.set(x, y + up, z), DOWN); this.ray.far = up + down; const h = this.ray.intersectObject(this.floor, false)[0]; return h ? h.point.y : null; }
  goTo(id, quiet = false) {
    const p = typeof id !== 'string' ? id : this.steer?.id === id ? this.steer : this.app.model.places.find((q) => q.id === id); if (!p) return;
    if (!quiet) this.mode = 'deck';
    const y = this.groundY(p.t, -p.s, p.y ?? 1.2, 0.6, 1.2) ?? this.groundY(p.t, -p.s, p.y ?? 1.2, 1.2, 2.5) ?? p.y ?? 0; this._stand(p.t, y, -p.s, p.heading ?? 0); this.place = p.id; this.pitch = 0;
  }
  /** Put the head over a spot on deck; heading in degrees from the bow, or null to keep looking the same way. */
  _stand(x, y, z, heading) {
    if (heading != null) { this.yaw = -heading * DEG; if (this.inXR) { _e.setFromQuaternion(this.app.camera.quaternion); this.yaw -= _e.y; } }
    this.pos.set(x, y, z); this.place = null;
    if (this.inXR) { this._head(_w); this.pos.x -= _w.x; this.pos.z -= _w.z; this.app.hud.snap = true; }
  }
  /** Where the headset is over the play space, turned into boat axes. */
  _head(out) { const c = this.app.camera.position; return out.set(c.x, 0, c.z).applyAxisAngle(UP, this.yaw); }
  turn(deg) {
    const a = -deg * DEG; if (this.inXR) { this._head(_w); this.pos.add(_w); this.yaw += a; this._head(_w); this.pos.sub(_w); } else this.yaw += a;
  }
  _walk(fwd, right) {
    let yaw = this.yaw; _w.set(0, 0, 0); if (this.inXR) { _e.setFromQuaternion(this.app.camera.quaternion); yaw += _e.y; this._head(_w); }
    const dx = -Math.sin(yaw) * fwd + Math.cos(yaw) * right, dz = -Math.cos(yaw) * fwd - Math.sin(yaw) * right, y = this.groundY(this.pos.x + _w.x + dx, this.pos.z + _w.z + dz, this.pos.y, 0.5, 0.6);
    if (y == null) return; this.pos.x += dx; this.pos.z += dz; this.pos.y += (y - this.pos.y) * 0.45; this.place = null;
  }

  /** Set the camera for this frame, from where the boat now is. */
  pose(wx, ox, oz) {
    const { rig, camera, boat } = this.app, heading = -boat.heading * DEG;
    const near = this.mode === 'chase' && !this.inXR && this.app.people?.portrait(); this.close = !!near;
    if (near) { // looking closely at one of the people aboard
      const o = this.closer, a = heading + near.yaw + o.az; rig.position.set(0, 0, 0); rig.quaternion.identity(); camera.position.set(near.at.x + o.dist * Math.sin(a) * Math.cos(o.el), near.at.y + o.dist * Math.sin(o.el), near.at.z + o.dist * Math.cos(a) * Math.cos(o.el)); camera.lookAt(near.at);
    } else if (this.mode === 'chase' && !this.inXR) {
      const o = this.orbit, L = this.app.model.spec.loa, a = heading + o.az; _v.set(0, L * 0.3, -L * 0.45).applyAxisAngle(UP, heading);
      rig.position.set(0, 0, 0); rig.quaternion.identity();
      camera.position.set(_v.x + o.dist * Math.sin(a) * Math.cos(o.el), _v.y + o.dist * Math.sin(o.el), _v.z + o.dist * Math.cos(a) * Math.cos(o.el)); _v.add(this._stern);
      camera.position.add(this._stern); camera.position.y = Math.max(camera.position.y, wx.water(camera.position.x + ox, camera.position.z + oz, this._wt).h + 0.6); camera.lookAt(_v);
    } else {
      // upright on a heeled deck it is the head, not the feet, that keeps its place in the boat
      const up = !this.level ? 0 : this.inXR ? 1.5 : this.eye; rig.position.copy(this.pos); rig.position.y += up; rig.position.applyMatrix4(this.group.matrixWorld); rig.position.y -= up;
      if (this.level) rig.quaternion.setFromAxisAngle(UP, heading + this.yaw); else rig.quaternion.copy(this.group.quaternion).multiply(_q.setFromAxisAngle(UP, this.yaw));
      if (!this.inXR) { camera.position.set(0, this.eye, 0); camera.rotation.set(this.pitch, 0, 0, 'YXZ'); }
    }
    rig.updateMatrixWorld(true);
  }
  _stern = new THREE.Vector3(); _wt = { h: 0, hd: 0, u: 0, w: 0 };

  /** Down below, or on deck? Used to muffle the wind. */
  get inside() { const y = this.pos.y, spec = this.app.boat.spec; return this.mode === 'deck' && (spec.mono ? y < (spec.fit?.below?.[0] ?? 0.2) && this.pos.z < -(spec.fit?.below?.[1] ?? 2.3) : y < 0.6 || (y < 1.5 && this.pos.z < -5 && this.pos.z > -9 && Math.abs(this.pos.x) < 2.4)) ? 1 : 0; }

  // --------------------------------------------------------------- desktop

  setMode(mode) { if (this.app.office?.me) mode = 'chase'; this.mode = mode; if (mode === 'deck' && !this.place) this.goTo(this.steer); this.app.changed(); }

  _desktop() {
    const el = this.app.renderer.domElement; let drag = null;
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (!drag || this.inXR) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (this.close) { this.closer.az -= dx * 0.006; this.closer.el = clamp(this.closer.el + dy * 0.005, -0.5, 1.2); } else if (this.mode === 'chase') { this.orbit.az -= dx * 0.006; this.orbit.el = clamp(this.orbit.el + dy * 0.005, -0.08, 1.45); } else { this.yaw += dx * 0.0035; this.pitch = clamp(this.pitch + dy * 0.0035, -1.4, 1.4); }
    });
    el.addEventListener('pointerup', (e) => {
      const click = drag && drag.moved < 5; drag = null; if (!click || this.inXR || this.app.office?.me) return;
      const r = el.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.app.camera);
      if (this.app.look?.pick(this.ray)) return;       // putting the name or logo where it is pointed at
      if (this.app.feedback?.pick(this.ray)) return;   // marking a spot for design feedback
      const screen = this.mode === 'deck' && this.app.screens.raycast(this.ray); if (screen) return screen.act?.();
      const hit = this._floorHit(this.ray, 200); if (!hit) return;
      const look = this.mode === 'chase' ? 0 : null; this.mode = 'deck'; this._stand(hit.x, hit.y, hit.z, look); this.app.changed();
    });
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (this.close) this.closer.dist = clamp(this.closer.dist * Math.exp(e.deltaY * 0.001), 0.7, 6); else if (this.mode === 'chase') this.orbit.dist = clamp(this.orbit.dist * Math.exp(e.deltaY * 0.001), 8, 220); }, { passive: false });
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target?.tagName || '')) return;
      if (e.code === 'Space' && e.target?.tagName === 'BUTTON') return; if (this.app.office?.me) return;      // the race committee has no boat to work
      this.keys.add(e.code); this.app.sound.start(); const { crew, boat } = this.app;
      const act = { KeyF: () => (e.shiftKey ? this.app.plan.toggle() : this.app.plotter.toggle()), Space: () => crew.turn(), KeyP: () => (boat.c.helm === 'hand' ? crew.holdCourse() : crew.hand()), KeyC: () => this.setMode(this.mode === 'chase' ? 'deck' : 'chase'), KeyR: () => crew.reef(boat.c.reef + (e.shiftKey ? -1 : 1)), KeyT: () => { boat.c.autoTrim = !boat.c.autoTrim; }, KeyB: () => crew.swapBoard(null), KeyN: () => crew.swapBoard(0), KeyM: () => crew.swapBoard(1), KeyO: () => crew.tune('outhaul', e.shiftKey ? -0.1 : 0.1), KeyK: () => crew.tune('backstay', e.shiftKey ? -0.1 : 0.1), KeyU: () => crew.tune('cunningham', e.shiftKey ? -0.1 : 0.1), KeyV: () => crew.tune('vang', e.shiftKey ? -0.1 : 0.1), KeyG: () => crew.tune('car', e.shiftKey ? -2 : 2), KeyJ: () => crew.tune('lead', e.shiftKey ? -0.1 : 0.1), KeyI: () => (crew.kite ? crew.tune('pole', e.shiftKey ? -4 : 4) : crew.polable && crew.whisker()), KeyY: () => crew.kite && crew.tune('poleUp', e.shiftKey ? -0.1 : 0.1), Enter: () => { if (e.target?.tagName !== 'BUTTON') this.app.stars?.send(); }, KeyH: () => this.app.sound.horn(this.app.boat.hoisted > 0.1 || this.app.boat.unfurled > 0.1), KeyL: () => { const L = this.app.lights, o = ['auto', 'deck', 'tricolour', 'off']; L.nav = o[(o.indexOf(L.nav) + 1) % 4]; } }[e.code];
      if (e.code === 'Period' && !e.repeat && this.app.net.id) this.app.voice.talk(true);      // the radio, while it is held
      if (act && !e.repeat) { act(); this.app.changed(); } if (/^(Space|Arrow)/.test(e.code)) e.preventDefault();
    });
    addEventListener('gamepadconnected', (e) => { if (e.gamepad.mapping === 'standard' && !this.inXR) this.app.say?.('Controller connected. At the helm the right stick steers and trims the main, the left the headsail and traveller; elsewhere the left stick walks.', 8); });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); if (e.code === 'Period') this.app.voice.talk(false); }); addEventListener('blur', () => { if (this.keys.delete('Period')) this.app.voice.talk(false); this.keys.clear(); });
  }

  _keys(dt) {
    const k = this.keys, has = (...c) => c.some((x) => k.has(x)), { boat, crew } = this.app, steer = (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0);
    const padSteers = this._pad(dt, !!steer);
    if (padSteers) { /* the stick has the wheel */ }
    else if (steer) { crew.hand(); this.steering = true; this.idle = 0; boat.wheel = clamp(boat.wheel + steer * dt * (Math.sign(boat.wheel) === -steer ? 2.4 : 0.9), -1, 1); }
    else if (this.steering) this._letGo(dt);
    const main = (has('ArrowDown') ? 1 : 0) - (has('ArrowUp') ? 1 : 0), jib = (has('KeyX') ? 1 : 0) - (has('KeyZ') ? 1 : 0); if (main) crew.sheet('mainSheet', main * 14 * dt); if (jib) crew.sheet('jibSheet', jib * 12 * dt);
    if (this.mode === 'deck') { const f = (has('KeyW') ? 1 : 0) - (has('KeyS') ? 1 : 0), t = (has('KeyE') ? 1 : 0) - (has('KeyQ') ? 1 : 0); if (f) this._walk(f * dt * 1.6, 0); if (t) this.yaw -= t * 1.5 * dt; }
  }

  /** Standing where you could steer: by a wheel or the tiller, or on the steering spot, at its level (not under a flybridge). */
  get atHelm() {
    const me = this.inXR ? this._head(_h).add(this.pos) : _h.copy(this.pos), R = this.app.gear, H = this.steer;
    const by = (at, r, up) => Math.hypot(me.x - at.x, me.z - at.z) < r && Math.abs(at.y - me.y - up) < 0.9;
    return (!!H && by({ x: H.t, y: this.steerY ?? me.y, z: -H.s }, 1.2, 0)) || R.wheels.some((w) => by(w.at, w.r + 0.9, 0.8)) || (!!R.tiller && by(R.tiller.at, R.tiller.length + 0.9, 0.5));
  }
  /** Away from the helm in a headset: the left stick walks, the right turns 30° at a flick and works the mainsheet fore and aft. */
  _walkStick(left, x, y, dt, L) {
    if (this.steering && !this.grab) this._letGo(dt);   // walked off with the wheel over: it runs back and the pilot takes over
    if (left) { if (Math.hypot(x, y) > 0.25) this._walk(-y * 1.5 * dt, x * 1.5 * dt); return; }
    if (Math.abs(x) > 0.65) { if (!L.x) { this.turn(x > 0 ? 30 : -30); L.x = true; } } else if (Math.abs(x) < 0.3) L.x = false;
    if (Math.abs(y) > 0.5 && Math.abs(x) < 0.5) this.app.crew.sheet('mainSheet', y * 14 * dt);
  }
  /** Let go of the helm: the wheel runs back amidships, then the pilot takes over if asked to. */
  _letGo(dt) {
    const { boat, crew } = this.app; this.idle += dt; boat.wheel *= Math.exp(-dt * 4);
    if (boat.c.helm !== 'hand') this.steering = false; else if (this.idle > 0.5 && crew.mate && this.app.race.may('steer')) { this.steering = false; crew.holdCourse(); this.app.changed(); } else if (this.idle > 1.5) this.steering = false;
  }
  /** Right stick in a headset: across puts the wheel over as far as it is pushed, fore and aft works the mainsheet (back eases). */
  _helmStick(x, y, dt, release = true) { // returns whether it is steering
    const { boat, crew } = this.app, ax = Math.abs(x), held = this.grab && this.grab.kind !== 'board';
    const take = boat.c.helm === 'hand' ? 0.15 : 0.5;   // a firmer push to take over from the pilot, so a wobble while sheeting leaves it steering
    let on = false; if (ax > take && !held) { on = true; crew.hand(); this.steering = true; this.idle = 0; const want = (Math.sign(x) * (ax - 0.15)) / 0.85; boat.wheel = clamp(boat.wheel + clamp(want - boat.wheel, -2.4 * dt, 2.4 * dt), -1, 1); }
    else if (release && this.steering && !held) this._letGo(dt);
    if (Math.abs(y) > 0.35 && Math.abs(y) > ax * 0.5) crew.sheet('mainSheet', y * 14 * dt);
    return on;
  }
  /** Left stick in a headset: fore and aft works the headsail sheet (back eases), across the traveller (towards the boom lets it down). */
  _trimStick(x, y, dt) {
    const { boat, crew } = this.app, ax = Math.abs(x), ay = Math.abs(y);
    if (ay > 0.35 && ay > ax * 0.5) crew.sheet('jibSheet', y * 12 * dt);
    if (ax > 0.35 && ax > ay * 0.5) crew.tune('car', (Math.sign(boat.boom) || 1) * x * 10 * dt);
  }

  /**
   * A gamepad on the desktop (a DualSense, an Xbox pad: the browser's standard layout), as the controllers in a headset.
   * At the helm or from outside, the right stick steers and works the mainsheet, the left the headsail sheet and traveller;
   * elsewhere on board the left stick walks and the right looks about. Cross/A tacks, Circle/B the pilot, Triangle/Y goes
   * outside and back, Options/Menu the panel. Returns whether the stick is steering, so the keys leave the wheel to it.
   */
  _pad(dt, keysSteer) {
    const gp = [...(navigator.getGamepads?.() || [])].find((g) => g?.connected && g.mapping === 'standard'); if (!gp) return false;
    const dz = (v) => (Math.abs(v) > 0.12 ? v : 0), [lx, ly, rx, ry] = [0, 1, 2, 3].map((i) => dz(gp.axes[i] || 0)), { boat, crew } = this.app, L = (this.padLatch ||= {});
    const hit = (i, f) => { const p = !!gp.buttons[i]?.pressed; if (p && !L[i]) { f(); this.app.changed(); } L[i] = p; };
    hit(0, () => crew.turn()); hit(1, () => (boat.c.helm === 'hand' ? crew.holdCourse() : crew.hand()));
    hit(3, () => this.setMode(this.mode === 'chase' ? 'deck' : 'chase')); hit(9, () => document.body.classList.toggle('compact'));
    if (this.mode === 'chase' || this.atHelm) {
      const was = boat.wheel, on = !keysSteer && this._helmStick(rx, ry, dt, false); this._trimStick(lx, ly, dt);
      if (on && Math.abs(boat.wheel) === 1 && Math.abs(was) < 1) gp.vibrationActuator?.playEffect?.('dual-rumble', { duration: 60, strongMagnitude: 0.6, weakMagnitude: 0.3 }).catch?.(() => {});
      return on;
    }
    if (lx || ly) this._walk(-ly * 1.6 * dt, lx * 1.6 * dt);
    if (rx || ry) { this.yaw -= rx * 2 * dt; this.pitch = clamp(this.pitch - ry * 1.5 * dt, -1.4, 1.4); }
    return false;
  }

  // ------------------------------------------------------------- the helm

  /** Nearest wheel to a boat-space point, if a hand there could hold its rim (or the tiller). */
  _within(p) {
    const R = this.app.gear;
    for (const w of R.wheels) { _v.copy(p).sub(w.at).applyAxisAngle(_x, -w.tilt); if (Math.abs(_v.z) < 0.2 && Math.hypot(_v.x, _v.y) < w.r + GRAB) return { kind: 'wheel', w }; }
    const T = R.tiller; if (T) { const a = this.app.boat.rudder; _v.copy(p).sub(T.at).applyAxisAngle(UP, -a); if (Math.abs(_v.x) < 0.16 && Math.abs(_v.y) < 0.28 && _v.z < -0.1 && _v.z > -T.length - 0.12) return { kind: 'tiller' }; }
    for (const B of R.boards) if (Math.hypot(p.x - B.at.x, p.z - B.at.z) < 0.4 && p.y > B.at.y - 0.15 && p.y < B.y + 0.3) return { kind: 'board', B };
    return null;
  }
  /** Does a boat-space ray point at a wheel or the tiller? */
  _pointsAt(o, d) {
    const R = this.app.gear;
    for (const w of R.wheels) { _v.copy(o).sub(w.at).applyAxisAngle(_x, -w.tilt); _w.copy(d).applyAxisAngle(_x, -w.tilt); if (Math.abs(_w.z) < 0.05) continue; const t = -_v.z / _w.z; if (t < 0 || t > 4) continue; const r = Math.hypot(_v.x + _w.x * t, _v.y + _w.y * t); if (r < w.r + 0.09) return { kind: 'wheel', w, t, rim: r > w.r - 0.1 }; }
    const T = R.tiller; if (T && Math.abs(d.y) > 0.02) { const t = (T.at.y - o.y) / d.y; if (t > 0 && t < 4) { _v.copy(o).addScaledVector(d, t).sub(T.at).applyAxisAngle(UP, -this.app.boat.rudder); if (Math.abs(_v.x) < 0.13 && _v.z < 0 && _v.z > -T.length - 0.1) return { kind: 'tiller', t }; } }
    return null;
  }
  /** Does a boat-space ray pass close to the head of a daggerboard, nearer than `far`? */
  _pointsAtBoard(o, d, far) {
    if (this.inside) return null;
    for (const B of this.app.gear.boards) {
      const flat = d.x * d.x + d.z * d.z; if (flat < 1e-4) continue; const t = ((B.at.x - o.x) * d.x + (B.at.z - o.z) * d.z) / flat; if (t < 0 || t > far) continue;
      const y = o.y + d.y * t; if (Math.hypot(o.x + d.x * t - B.at.x, o.z + d.z * t - B.at.z) < 0.2 && y > B.at.y - 0.12 && y < B.y + 0.25) return { kind: 'board', B, t };
    }
    return null;
  }
  _angle(g, p) { // how far round the wheel (or how far over the tiller) a hand is
    if (g.kind === 'wheel') { _v.copy(p).sub(g.w.at).applyAxisAngle(_x, -g.w.tilt); return Math.atan2(_v.y, _v.x); }
    _v.copy(p).sub(this.app.gear.tiller.at); return Math.atan2(-_v.x, -_v.z);
  }
  _take(src, g, p, direct) {
    if (g.kind === 'board') { this.grab = { src, ...g, direct, p0: p.clone(), from: this.app.boat.boards[g.B.i] }; this._buzz(src, 0.5, 40); return; }
    this.grab = { src, ...g, direct, p0: p.clone(), wheel0: this.app.boat.wheel, last: this._angle(g, p) }; this.app.crew.hand(); this.app.changed(); this._buzz(src, 0.5, 40);
  }
  _steer(p) {
    const g = this.grab, b = this.app.boat;
    if (g.kind === 'board') { // lift the hand to raise it: the board's own travel up close, 0.6 m for all of it from afar
      const K = b.spec.keel, c = b.c.boards, i = g.B.i, was = c[i]; this.app.crew.board(i, g.from - (p.y - g.p0.y) / (g.direct ? K.draft - K.draftUp : 0.6));
      if ((c[i] === 0 || c[i] === 1) && was !== c[i]) this._buzz(g.src, 0.8, 60); return;
    }
    if (!g.direct) { // at arm's length: move the hand sideways
      const side = g.kind === 'wheel' ? 1 : -1; b.wheel = clamp(g.wheel0 + (side * (p.x - g.p0.x)) / 0.32, -1, 1); return;
    }
    const a = this._angle(g, p); let d = a - g.last; d = Math.atan2(Math.sin(d), Math.cos(d)); g.last = a;
    const before = b.wheel; b.wheel = clamp(b.wheel + (g.kind === 'wheel' ? -d / (WHEEL_TURNS * 2 * Math.PI) : d / (35 * DEG)), -1, 1);
    if (Math.abs(b.wheel) === 1 && Math.abs(before) < 1) this._buzz(g.src, 0.8, 60);
  }
  _release() { const helm = this.grab?.kind !== 'board'; this.grab = null; if (helm && this.app.crew.mate && this.app.race.may('steer')) this.app.crew.holdCourse(); this.app.changed(); }
  _buzz(src, a, ms) { const h = src.gamepad?.hapticActuators?.[0]; if (h?.pulse) h.pulse(a, ms).catch?.(() => {}); }

  // ------------------------------------------------------------------- XR

  _floorHit(ray, far) { // scene-space ray in, boat-space point out
    _m.copy(this.group.matrixWorld).invert(); this._local ||= new THREE.Raycaster(); this._local.ray.copy(ray.ray).applyMatrix4(_m); this._local.far = far;
    const h = this._local.intersectObject(this.floor, false)[0]; return h ? h.point.clone() : null;
  }

  _xr() {
    const xr = this.app.renderer.xr;
    xr.addEventListener('sessionstart', () => {
      const s = (this.session = xr.getSession()); this.height.start(); this.aims.clear(); this.grab = null; this.mode = 'deck'; this.app.sound.start();
      s.addEventListener('selectstart', (e) => this._press(e.inputSource, e.frame)); s.addEventListener('selectend', (e) => this._lift(e.inputSource, e.frame));
      s.addEventListener('squeezestart', (e) => { const p = this._grip(e.inputSource, e.frame); if (!p || this.grab) return; const g = this._within(p); if (g) return this._take(e.inputSource, g, p, true); const a = this._aim(e.inputSource, e.frame); if (a.helm) this._take(e.inputSource, a.helm, p, false); });
      s.addEventListener('squeezeend', (e) => { if (this.grab?.src === e.inputSource) this._release(); });
      s.addEventListener('inputsourceschange', (e) => { for (const q of e.removed) { this.aims.delete(q); if (this.held?.src === q) this._unhold(); if (this.grab?.src === q) this._release(); } });
      this.app.camera.position.set(0, 0, 0); this.app.camera.rotation.set(0, 0, 0); this.app.hud.setOpen(false);
      const p = this.place || this.steer; this.settle = { place: p, n: 3 };                  // once the headset reports where it is
      this.goTo(p); this.app.changed();
    });
    xr.addEventListener('sessionend', () => {
      this.session = null; this.height.end(); this.aims.clear(); this._unhold(); if (this.grab) this._release(); this.marker.visible = false; for (const o of [...this.beams, ...this.hands]) o.visible = false;
      this.app.hud.group.visible = false; this.pitch = 0; this.goTo(this.steer); this.app.changed();
    });
  }

  _matrix(space, frame) { const p = space && frame ? frame.getPose(space, this.app.renderer.xr.getReferenceSpace()) : null; return p ? p.transform.matrix : null; }
  /** Boat-space position of the hand. */
  _grip(src, frame) { const m = this._matrix(src.gripSpace || src.targetRaySpace, frame); if (!m) return null; this.app.rig.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(_m.fromArray(m)).applyMatrix4(this.app.rig.matrixWorld).applyMatrix4(_m.copy(this.group.matrixWorld).invert()); }

  _aim(src, frame) {
    let a = this.aims.get(src); if (!a) this.aims.set(src, (a = { down: false, kind: null, origin: new THREE.Vector3(), dir: new THREE.Vector3(), point: new THREE.Vector3() }));
    const m = this._matrix(src.targetRaySpace, frame); if (!m) return a;
    this.app.rig.updateMatrixWorld(true); _m.fromArray(m).premultiply(this.app.rig.matrixWorld); a.origin.setFromMatrixPosition(_m); a.dir.set(0, 0, -1).transformDirection(_m);
    this.ray.set(a.origin, a.dir); this.ray.far = 50; a.kind = null; a.helm = null;
    a.screen = false; const ui = this.app.hud.raycast(this.ray); if (ui) { a.kind = 'ui'; a.act = ui.act; a.hold = ui.hold; a.hit = ui; a.point.copy(ui.point); return a; }
    _m.copy(this.group.matrixWorld).invert(); const o = a.origin.clone().applyMatrix4(_m), d = a.dir.clone().transformDirection(_m), hit = this._floorHit(this.ray, REACH), helm = this._pointsAtBoard(o, d, hit ? hit.distanceTo(o) + 0.3 : 8) || this._pointsAt(o, d);
    // a screen seen through the spokes: the trigger works its buttons, the grip still takes the wheel
    a.helm = helm; const screen = helm && helm.kind !== 'wheel' ? null : this.app.screens.raycast(this.ray);
    if (screen && (screen.act || !helm?.rim) && (!hit || screen.distance < hit.distanceTo(o) + 0.05)) { a.kind = 'ui'; a.screen = true; a.act = screen.act; a.point.copy(screen.point); return a; }
    if (helm) { a.kind = 'helm'; a.point.copy(a.origin).addScaledVector(a.dir, helm.t); return a; }
    if (hit) { a.kind = 'floor'; a.local = hit; a.point.copy(hit).applyMatrix4(this.group.matrixWorld); }
    return a;
  }
  _press(src, frame) {
    const a = this._aim(src, frame), p = this._grip(src, frame); a.down = true; if (a.kind === 'ui' && a.hold && !this.held) { this.held = { src, hold: a.hold }; a.hold(true); } if (this.grab || !p || a.kind === 'ui') return;
    const g = this._within(p); if (g) this._take(src, g, p, true); else if (a.kind === 'helm') this._take(src, a.helm, p, false);
  }
  /** Let go of a button that works while it is held: the radio. */
  _unhold() { const h = this.held; this.held = null; h?.hold(false); }
  _lift(src, frame) {
    if (this.held?.src === src) { this._unhold(); this.aims.delete(src); return; }
    if (this.grab?.src === src) { this._release(); this.aims.delete(src); return; }
    const held = src.targetRayMode === 'transient-pointer' ? this.aims.get(src) : this._aim(src, frame), a = held || this._aim(src, frame); a.down = false;
    if (a.kind !== 'ui' && this.app.look?.armed) { this.ray.set(a.origin, a.dir); this.app.look.pick(this.ray); }
    else if (a.kind !== 'ui' && this.app.feedback?.armed) { this.ray.set(a.origin, a.dir); this.app.feedback.pick(this.ray); }
    else if (a.kind === 'ui') a.act?.(); else if (a.kind === 'floor') { this._stand(a.local.x, a.local.y, a.local.z, null); this.app.changed(); }
    this.aims.delete(src);
  }

  _updateXR(dt, frame) {
    const s = this.session; if (!s || !frame) return; this.height.update();
    if (this.settle && this.app.camera.position.y > 0.2 && --this.settle.n <= 0) { this.goTo(this.settle.place); this.settle = null; }
    let shown = null, n = 0, beam = 0, hover = null, helm = null; for (const o of [...this.beams, ...this.hands]) o.visible = false;
    for (const src of s.inputSources) {
      if (src.targetRayMode === 'screen') continue;
      const a = this._aim(src, frame), tracked = src.targetRayMode === 'tracked-pointer', mine = this.grab?.src === src;
      if (mine) { const p = this._grip(src, frame); if (p) this._steer(p); }
      if (src.gripSpace && tracked && n < 2) { const h = this.hands[n++], m = this._matrix(src.gripSpace, frame); if (m) { _m.fromArray(m).decompose(h.position, h.quaternion, _v); h.visible = true; } }
      if (!mine && a.kind && (a.down || tracked) && (!shown || a.down)) shown = a;
      if (tracked && !mine && beam < 2) { const e = a.kind ? a.point : _v.copy(a.origin).addScaledVector(a.dir, 1.2); this.beams[beam++].set(a.origin, e, a.kind === 'ui' ? (a.act ? 'ui' : null) : a.kind === 'helm' ? 'grab' : a.kind); }
      if (a.kind === 'ui' && !a.screen && (tracked || a.down)) hover = a.hit;
      const gp = src.gamepad; if (!gp || !gp.axes.length) continue;
      const four = gp.axes.length >= 4, x = four ? gp.axes[2] : gp.axes[0], y = four ? gp.axes[3] : gp.axes[1], left = src.handedness === 'left', L = (this.latch[src.handedness] ||= {});
      if (helm == null) helm = this.mode === 'chase' || this.atHelm || !!(this.grab && this.grab.kind !== 'board');
      if (!helm) this._walkStick(left, x, y, dt, L); else if (left) this._trimStick(x, y, dt); else this._helmStick(x, y, dt);   // at the helm the sticks sail the boat
      const hit = (i, f) => { const p = !!gp.buttons[i]?.pressed; if (p && !L[i]) { f(); this.app.changed(); } L[i] = p; }, { crew, boat, hud } = this.app;
      hit(3, () => this.turn(left ? -30 : 30));                                        // click a stick to turn 30° that way
      if (left) { const { plotter, plan } = this.app; hit(4, () => hud.setOpen(!hud.open)); hit(5, () => (!plotter.on ? plotter.toggle(true) : !plan.on ? plan.toggle(true) : (plan.toggle(false), plotter.toggle(false)))); }   // Y: the plotters to the chart, then the race plan on them, then both away
      else { hit(4, () => crew.turn()); hit(5, () => (boat.c.helm === 'hand' ? crew.holdCourse() : crew.hand())); }
    }
    this.marker.visible = !!shown && shown.kind === 'floor'; if (this.marker.visible) { this.marker.position.copy(shown.point); this.marker.position.y += 0.012; }
    for (const w of this.app.gear.wheels) w.mark.material.emissive.setHex(this.grab?.w === w || (shown?.kind === 'helm' && shown.helm.w === w) ? 0x1aa596 : 0);
    for (const B of this.app.gear.boards) B.strap.material.emissive.setHex(this.grab?.B === B || (shown?.kind === 'helm' && shown.helm.B === B) ? 0x1aa596 : 0);
    const hud = this.app.hud; hud.hover(hover);
    if (this.palm.update(dt, frame, this.app.camera, this.app.rig) && !hud.open) { hud.setOpen(true); this.app.changed(); }
    hud.follow(this.app.camera, this.app.rig, dt);
  }

  update(dt, frame) { if (this.inXR) this._updateXR(dt, frame); else this._keys(dt); }
}
const _x = new THREE.Vector3(1, 0, 0);
