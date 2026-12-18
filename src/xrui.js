// Headset helpers shared by the walkthrough and the sailing simulator: pointer beams you can see,
// the palm-up gesture that opens the menu, and carrying a headset session from one page to the other.

import * as THREE from 'three';
import { settings } from './settings.js';

/** Width of the pointer beams, metres, for each choice in the settings. */
export const BEAM_WIDTHS = { thin: 0.0015, normal: 0.004, thick: 0.009 };
const COLOR = { idle: 0x8ff3e8, live: 0x38d6c4, ui: 0xffd166 };
const _a = new THREE.Vector3(), _q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);

/**
 * A pointer beam drawn as a thin tube, so that it has a width a headset can show (WebXR draws lines one
 * pixel wide), with a dot where it lands. Brighter, and yellow, when it is on something that can be pressed.
 */
export class Beam {
  constructor(scene) {
    this.mat = new THREE.MeshBasicMaterial({ color: COLOR.idle, transparent: true, opacity: 0.6, toneMapped: false, fog: false, depthWrite: false });
    this.tube = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.4, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), this.mat);   // tapers towards the far end
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: COLOR.ui, toneMapped: false, fog: false, depthTest: false }));
    this.tube.renderOrder = 9; this.dot.renderOrder = 12;
    for (const m of [this.tube, this.dot]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  }
  set visible(v) { this.tube.visible = v; if (!v) this.dot.visible = false; }
  get visible() { return this.tube.visible; }
  /** From `a` to `b` (world). kind: null (nothing), 'floor', 'ui' (a button), 'grab' (something to take hold of). */
  set(a, b, kind) {
    const L = _a.subVectors(b, a).length() || 1e-3, w = BEAM_WIDTHS[settings.beamWidth] ?? BEAM_WIDTHS.normal, press = kind === 'ui' || kind === 'grab';
    this.tube.position.copy(a); this.tube.quaternion.copy(_q.setFromUnitVectors(Z, _a.divideScalar(L))); this.tube.scale.set(w, w, L);
    this.mat.color.setHex(press ? COLOR.ui : kind ? COLOR.live : COLOR.idle); this.mat.opacity = kind ? 0.85 : 0.45;
    this.dot.visible = !!kind && kind !== 'floor'; this.dot.position.copy(b); this.dot.scale.setScalar(Math.max(0.006, w * 2.2));
    this.tube.visible = true;
  }
}

/**
 * Turn a hand palm up and look at it to open the menu (Vision Pro, and the Quest with hand tracking).
 * Needs the 'hand-tracking' feature in the session. update() returns true once each time the gesture is made.
 */
export class PalmMenu {
  constructor(renderer) { this.xr = renderer.xr; this.held = 0; this.armed = true; this.p = {}; }
  update(dt, frame, camera, rig) {
    if (!frame || !settings.palmMenu) return false;
    const space = this.xr.getReferenceSpace(), s = this.xr.getSession(); if (!s || !space || !frame.getJointPose) return false;
    let up = false;
    for (const src of s.inputSources) {
      if (!src.hand) continue;
      const j = (n) => { const p = frame.getJointPose(src.hand.get(n), space); return p ? new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(p.transform.matrix)).applyMatrix4(rig.matrixWorld) : null; };
      const w = j('wrist'), i = j('index-finger-metacarpal'), k = j('pinky-finger-metacarpal'); if (!w || !i || !k) continue;
      // the way the palm faces: (index - wrist) x (pinky - wrist), turned round for the left hand
      const palm = new THREE.Vector3().crossVectors(i.clone().sub(w), k.clone().sub(w)).normalize(); if (src.handedness === 'left') palm.negate();
      const mid = w.clone().add(i).add(k).divideScalar(3), head = camera.getWorldPosition(new THREE.Vector3()), toHead = head.clone().sub(mid), d = toHead.length(); toHead.divideScalar(d || 1);
      const gaze = camera.getWorldDirection(new THREE.Vector3());
      if (d < 0.75 && palm.dot(toHead) > 0.55 && gaze.dot(toHead.clone().negate()) > 0.82) up = true;
    }
    this.held = up ? this.held + dt : 0;
    if (!up && this.held === 0) this.armed = true;
    if (this.armed && this.held > 0.45) { this.armed = false; return true; }
    return false;
  }
}

/** The features both pages ask for. */
export const XR_FEATURES = { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] };

/**
 * Going from one page to the other in a headset: the browser may hand the new page the session at once
 * ('sessiongranted', Quest Browser). Otherwise ?vr=1 asks the visitor to press Enter VR again.
 */
export function carryOn(enter, note) {
  navigator.xr?.addEventListener?.('sessiongranted', () => enter());
  if (new URLSearchParams(location.search).get('vr') === '1' && note) note('Press Enter VR to carry on in the headset.');
}
/** Leave for another page, keeping the headset session if the browser will. */
export function goVR(url) { const u = new URL(url, location.href); u.searchParams.set('vr', '1'); location.href = u.href; }
