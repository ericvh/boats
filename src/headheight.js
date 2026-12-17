// How high the view rides in a headset, for the walkthrough and the sailing simulator alike.
//
// A headset measures its own height above the floor, so normally nothing is done here. If the visitor
// asks to be a chosen height instead (settings.fitHeadset), the view is raised or lowered so that their
// eyes, as they are standing or sitting at that moment, end up where those of someone that tall would
// be. The shift then stays the same until the next fitting, so crouching and stretching still work.
// It is made in the reference space, so the hands move with the head.

import { settings, onSettings, changeSettings, eyeLevel, heightFromEyes } from './settings.js';

export class HeadHeight {
  /** `onRise(metres)` is told when the view jumps, to take along whatever should stay where it is in view. */
  constructor(renderer, camera, onRise = () => {}) {
    this.xr = renderer.xr; this.camera = camera; this.onRise = onRise;
    this.floor = null;      // the headset's own reference space, floor level as it measures it
    this.lift = 0;          // how far the view is raised above that, metres
    this.measured = null;   // eye level the headset reported when the height was last fitted
    this.wait = 0;
    onSettings(() => { if (this.floor) this._apply(); });
  }

  /** A headset session has begun. Call before anything else uses the reference space. */
  start() { this.floor = this.xr.getReferenceSpace(); this.wait = 3; }
  end() { this.xr.setReferenceSpace(null); this.floor = this.measured = null; this.lift = 0; this.wait = 0; }
  /** Every frame in a headset: fits the height as soon as the headset has reported where it is. */
  update() { if (this.wait && this._eye && --this.wait === 0) this._apply(); }

  /** Eye level as the headset itself measures it, or null before it has reported any. */
  get _eye() { const y = this.camera.position.y - this.lift; return y > 0.2 ? y : null; }
  /** How tall the visitor is at the moment. */
  get now() { return this.floor && this.measured == null && this._eye ? heightFromEyes(this._eye) : settings.height; }

  _apply() {
    if (!settings.fitHeadset) this.measured = null;
    else this.measured ??= this._eye;
    const lift = this.measured == null ? 0 : eyeLevel(settings.height) - this.measured, rise = lift - this.lift;
    if (!rise) return;
    this.lift = lift;
    this.camera.position.y += rise;   // as the next frame will report it
    this.xr.setReferenceSpace(lift ? this.floor.getOffsetReferenceSpace(new XRRigidTransform({ x: 0, y: -lift, z: 0 })) : null);
    this.onRise(rise);
  }

  /** Be as tall as the settings say, measured from how the visitor is standing or sitting now. */
  fit() { this.measured = this.floor ? this._eye : null; changeSettings({ fitHeadset: true }); }
  /** Go back to the height the headset measures. */
  unfit() { changeSettings({ fitHeadset: false }); }
  /** A little taller or shorter than now. In a headset that means no longer going by what it measures. */
  step(d) { changeSettings(this.floor ? { height: this.now + d, fitHeadset: true } : { height: settings.height + d }); }
}
