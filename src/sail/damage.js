// Sails that tear and a mast that comes down: what wears them out, what is left when they go, and how the crew put it right.
//
// Each sail will stand so much apparent wind (STAND, knots, with all of it set); reefed or part furled it stands more. Over that,
// or flogging hard, it wears, and at 1 it tears. The rig is worn by blows: crash gybes, being laid flat, breaking seas, cannonballs.
// The wind strengths, times and blows are estimates, set so that a crew who reef in time lose nothing. Off unless `on` is set: the
// polars and the plain physics checks sail boats that do not break. Nothing here draws: see rig.js and wreck.js.

import { bowOf } from './specs.js';

const KN = 0.514444, G = 9.81, RHO = 1025;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Apparent wind, knots, that each kind of sail will stand for as long as you like. */
export const STAND = { storm: 85, trysail: 80, main: 41, jib: 54, genoa: 42, code0: 31, gennaker: 29, spinnaker: 27, symmetric: 29 };
const MEND = 60, CUT = 20, RIG = 30;       // seconds to mend a sail, to cut the wreckage away, to set up a jury rig

const whole = () => ({ wear: 0, torn: 0, patched: false, mend: 0 });

export class Damage {
  constructor(boat) { this.b = boat; this.on = false; this.rnd = Math.random; this.reset(); }

  /** Good as new. */
  reset() {
    this._mending = null; this.main = whole(); this.trysail = whole(); this.heads = this.b.spec.headsails.map(whole); this.rig = 0; this.events = []; this.count = 0; this.fell = 0;
    this.mast = null;                      // once it is down: { side, t, cutting, cut 0..1, gone (seconds since), sail: the main was up }
    this.jury = 0; this.juryUp = false; this.juryT = 0; this.boom = 0; this.warned = {}; this.bang = 0; this.leak = 0;
  }
  say(text, level = 1) { this.events.push({ is: 'say', text, level }); }
  get any() { return !!this.mast || this.main.torn > 0 || this.trysail.torn > 0 || this.heads.some((h) => h.torn > 0); }
  /** Rope and wire in the water beside her: the propellers must not turn. */
  get fouled() { return !!this.mast && this.mast.cut < 1; }
  /** Where the mast breaks, metres above the waterline: near the lowest spreaders. */
  get stump() { const M = this.b.spec.main; return M.neck[0] + 0.3 * (M.head[0] - M.neck[0]); }

  /** What a sail will stand now, knots of apparent wind. share: how much of it is set. */
  limit(kind, share, k) { return (STAND[kind] / Math.sqrt(clamp(share, 0.25, 1))) * (k.patched ? 0.9 : 1); }
  get headsail() { const b = this.b, i = b.c.headsail; return !this.mast && i >= 0 && b.unfurled > 0.1 ? i : -1; }
  _mainShare() { const b = this.b, k = b.reefNow; return b.hoisted * (0.25 * k + 0.75 * k * k); }

  sailOf(which) { return which === 'main' || which === 'trysail' ? this[which] : this.heads[which]; }
  nameOf(which) { return which === 'main' ? 'mainsail' : which === 'trysail' ? 'trysail' : this.b.spec.headsails[which].name.toLowerCase(); }
  /** Tear a sail: 'main', 'trysail' or the number of a headsail. */
  tear(which, how = 0.4) {
    const k = this.sailOf(which); if (!this.on || !k || this.mast) return; const first = !k.torn; k.torn = clamp(k.torn + how, 0, 1); k.mend = 0; k.wear = 0; if (!first) return;
    this.count++; this.events.push({ is: 'tear', which }); this.say(`The ${this.nameOf(which)} has torn!`, 2);
  }
  /** A blow to the rig, as a share of what it can take. */
  blow(x) { if (!this.on || this.mast) return; this.rig += x; if (this.rig >= 1) this.dismast(); else if (x > 0.15) this.events.push({ is: 'creak' }); }
  dismast() {
    if (!this.on || this.mast) return; const b = this.b, c = b.c; this.mast = { side: -Math.sign(b.out.awa || 1), t: 0, cutting: false, cut: 0, gone: 0, sail: b.hoisted > 0.15 }; this.fell++; b.tryUp = 0; c.trysail = false;
    c.mainUp = 0; b.hoisted = 0; b.unfurled = 0; c.headsail = -1; c.furl = 0; c.throttle = [0, 0]; this.events.push({ is: 'mast' }); this.say('The mast has come down! Cut it away before it holes her.', 2); b._mass();
  }
  /** Something has come her way: a cannonball (big), or a bullet. True if it went through the rig, and so missed the hull. */
  shot(big) {
    if (!this.on || this.mast) return false; const up = []; if (this.b.hoisted > 0.2) up.push('main'); else if (this.b.tryUp > 0.2) up.push('trysail'); if (this.headsail >= 0) up.push(this.headsail);
    if (!big) { if (up.length) { const k = up[Math.floor(this.rnd() * up.length)]; this.sailOf(k).wear += 0.05; } return up.length > 0; }
    const x = this.rnd(); if (x > 0.4) return false; if (x < 0.11) { this.say('That hit the rigging!', 2); this.blow(0.45); return true; } if (!up.length) return false; this.tear(up[Math.floor(this.rnd() * up.length)], 0.4); return true;
  }

  // ---------------------------------------------------------------- putting it right
  cutAway() { if (this.fouled) { this.mast.cutting = true; this.say('The crew are cutting the wreckage away.', 0); } }
  /** A scrap of sail on the stump, or take it in again. */
  juryRig() { if (!this.mast || this.fouled) return; this.juryUp = !this.juryUp; this.say(this.juryUp ? 'Setting up a jury rig: a scrap of sail on the stump.' : 'Taking in the jury sail.', 0); }
  /** The jury sail, shaped like an entry in spec.headsails: a storm jib or the like, from the stump down to the foredeck. */
  get jurySail() {
    if (this._jury) return this._jury; const S = this.b.spec, [ny, ns] = S.main.neck, d = S.hull.deck + 0.5, top = this.stump - 0.25, J = bowOf(S)[1] - ns, bow = ns + 0.9 * J, aft = ns - 0.25 * J;
    return (this._jury = { id: 'jury', name: 'Jury sail', kind: 'jib', tack: [d, bow], head: [top, ns + 0.15], clew: [d + 0.35, aft], area: 0.5 * (top - d) * (bow - aft) });
  }
  /** Everything mended, and a new mast if she needs one. */
  mend() { const ev = this.events; this.reset(); this.events = ev; this.b._mass(); }

  // ---------------------------------------------------------------- each step, after the boat has moved
  step(dt) {
    if (!this.on) return; const b = this.b, c = b.c, S = b.spec, m = b.sails.main, j = b.sails.jib;
    if (this.mast) return this._wreck(dt);
    const i = this.headsail, mV = b.hoisted > 0.15 ? (m.aws || 0) / KN : 0, share = this._mainShare(), lim = this.limit('main', share, this.main);
    this._wear(dt, this.main, mV, lim, m.flog ?? m.luff, 'main'); if (S.trysail) this._wear(dt, this.trysail, b.tryUp > 0.15 ? (m.aws || 0) / KN : 0, this.limit('trysail', 1, this.trysail), m.flog ?? m.luff, 'trysail');      // flog: battens hold the cloth still
    this.heads.forEach((k, n) => { const on = n === i; this._wear(dt, k, on ? (j.aws || 0) / KN : 0, this.limit(S.headsails[n].kind, b.unfurled, k), j.luff, n); });

    // the boom coming across with the sheet well out: with a crew on the sheet it is hauled in first, and lands softly
    if (mV && Math.sign(b.boom) !== Math.sign(this.boom) && this.boom && Math.abs(m.awa) > 110) { const hit = (mV / (0.6 * lim)) ** 2 * clamp(c.mainSheet / 60, 0, 1) * (c.autoTrim ? 0.25 : 1); if (hit > 0.15) { this.main.wear += 0.5 * hit; this.events.push({ is: 'slam', size: hit }); if (hit > 0.3) this.say('A crash gybe! Haul the main in before you gybe.', 1); this.blow(0.45 * hit); } }
    if (b.boom) this.boom = b.boom;
    // laid flat with sail up, or turned right over. A boat that stays over has worse to think about
    const sail = b.aftUp > 0.15 || i >= 0; if (S.mono && !S.unballasted) { if (b.R[4] < -0.35) this.blow(1); else if (b.R[4] < 0.26 && sail) this.rig += dt * 0.1; }
    const V = b.out.aws || 0; if (V > 75) this.rig += dt * 0.05 * (V / 75) ** 2 * (sail ? 1 : 0.25);
    if (this.rig >= 1) return this.dismast();
    if (this.rig > 0.5 && !this.warned.rig) { this.warned.rig = true; this.say('The rigging is badly strained. Another blow like that and the mast will go.', 2); }
    this.rig = Math.max(0, this.rig - dt / 600);
  }

  _wear(dt, k, V, lim, luff, which) {
    if (k.torn) {
      if (V > 4) { k.torn = Math.min(1, k.torn + dt * 0.03 * Math.min(2, V / 18)); k.mend = 0; }                                     // left up, it goes to ribbons
      else if (!this._mending || this._mending === k) { this._mending = k; if ((k.mend += dt / MEND) >= 1) { Object.assign(k, whole(), { patched: true }); this._mending = null; this.say(`The ${this.nameOf(which)} is patched, and good to use again.`, 0); } }
      return;
    }
    const q = (V / lim) ** 2, x = Math.max(0, q - 1), over = x / 14 + (x * x) / 4 + (luff > 0.45 && q > 0.5 ? 0.04 * q : 0); k.wear = Math.max(0, k.wear + dt * (over || -1 / 90)); if (k.wear > 1) this.tear(which);
  }

  _wreck(dt) {
    const M = this.mast, b = this.b, c = b.c; M.t += dt; c.mainUp = 0; c.headsail = -1; c.furl = 0; b.hoisted = b.unfurled = b.tryUp = 0;
    if (M.cut < 1) {
      if (M.cutting && (M.cut += dt / CUT) >= 1) { M.cut = 1; this.events.push({ is: 'gone' }); this.say(b.spec.engine.kw > 0 ? 'The wreckage is clear. You can start the engines, or set up a jury rig.' : 'The wreckage is clear. Set up a jury rig to sail home.', 0); }
      if (c.throttle.some((t) => t)) { c.throttle = [0, 0]; this.say('Not yet! There are lines in the water that would foul the propeller. Cut it away first.', 2); }
      if (M.t > 25 && (this.bang -= dt) <= 0) { this.bang = 9 + 8 * this.rnd(); this.leak += 18; this.events.push({ is: 'bang' }); if (!this.warned.bang) { this.warned.bang = true; this.say('The broken mast is hammering at the hull, and has holed her. Cut it away!', 2); } }
    } else M.gone += dt;
    if (this.leak > 0) { this.leak -= dt; b.wet.below = Math.min(b.wet.most, b.wet.below + (b.wet.pumps + 0.0015) * dt); }      // a little more than the pump can shift
    this.juryT = clamp(this.juryT + (this.juryUp ? dt : -dt * 6), 0, RIG); this.jury = clamp(this.jury + (this.juryUp && this.juryT >= RIG ? dt / 8 : -dt / 4), 0, 1);
  }

  /** Wreckage alongside drags on her, on the one side, and hangs its weight there. And without a mast she is stiffer. */
  push(F, T) {
    if (!this.mast) return; const b = this.b, S = b.spec, kg = S.kg, H = S.main.head[0] - S.main.neck[0], w = 0.016 * b.mass * G, up = b.toBody(0, w, 0), y = b.mast.y - kg;
    b._apply(F, T, up[0], up[1], up[2], 0, y, b.lcg - S.main.neck[1]); b._apply(F, T, -up[0], -up[1], -up[2], 0, S.hull.deck - kg, b.lcg - S.main.neck[1]);        // its weight, gone from up there
    if (!this.fouled || this.mast.t < 1.5) return; const x = this.mast.side * (S.mono ? b.hull.half : S.hull.c + b.hull.bMax), v = b.v, k = 0.5 * RHO * 0.035 * H * Math.hypot(v[0], v[2]), dn = b.toBody(0, -0.5 * w, 0); b._apply(F, T, -k * v[0] + dn[0], dn[1], -k * v[2] + dn[2], x, -0.3 - kg, b.lcg - S.main.neck[1] + 0.15 * H);
  }
}
