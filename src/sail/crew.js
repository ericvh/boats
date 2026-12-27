// What the person (or the crew, when asked) does with the boat's controls: pilot, tacks, sail changes.

import { wrap, REEFS } from './boat.js';
import { KINDS, bestPole, isLight } from './aero.js';
import { TWS, TWA, POLARS } from './polars.js';
import { LIKE } from './specs.js';
import { Anchor, Weigh, PickUp, Stream, Recover, canHook } from './jobs.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const FURL = [1, 0.85, 0.65, 0.45];        // headsail rolled away with each reef, as in boat.js
/** True wind, knots, over which the crew sets the storm jib, and the trysail too; and how far under that it goes before they change back (est). */
export const GALE = { jib: 36, trysail: 46, back: 6 };
const working = (S) => S.headsails.filter((h) => h.kind !== 'storm').length;       // the storm jib is the last of them, and no polar knows it

const polars = (id) => POLARS[LIKE[id] || id];
function cell(xs, x) { const v = clamp(x, xs[0], xs[xs.length - 1]); let i = 0; while (i < xs.length - 2 && v > xs[i + 1]) i++; return [i, (v - xs[i]) / (xs[i + 1] - xs[i])]; }

/** Smooth curve through the points of a table, without overshooting them (Fritsch and Butland's slopes). Only the points around x are read. */
function curve(xs, ys, x) {
  const [i, f] = cell(xs, x), h = (k) => xs[k + 1] - xs[k], d = (k) => (ys[k + 1] - ys[k]) / h(k), n = xs.length - 1;
  const slope = (k) => { if (k === 0) return d(0); if (k === n) return d(n - 1); const p = d(k - 1), q = d(k), a = h(k - 1), b = h(k); return p * q <= 0 ? 0 : (3 * (a + b)) / ((2 * b + a) / p + (b + 2 * a) / q); };
  const H = h(i), u = 1 - f; return ys[i] * u * u * (1 + 2 * f) + ys[i + 1] * f * f * (3 - 2 * f) + H * f * u * (slope(i) * u - slope(i + 1) * f);
}

/** Speed this boat should make (knots) from the polars worked out with the same physics on flat water. kite: with a symmetric spinnaker set. */
export function polarSpeed(id, tws, twa, kite = false) {
  const P = polars(id), a = Math.abs(twa), look = (T) => { const i = cell(TWS, tws)[0], v = []; for (let m = i - 1; m < i + 3; m++) v[m] = T[m] && curve(TWA, T[m], a); return curve(TWS, v, tws); };
  const v = kite && P.kite ? Math.max(look(P.speed), look(P.kite)) : look(P.speed);
  return v * clamp(tws / TWS[0], 0, 1) * (a < TWA[0] ? clamp((a - 20) / (TWA[0] - 20), 0, 1) : 1);
}
/** Wind angles with the best progress upwind and downwind. */
export function bestAngles(id, tws) {
  let up = 45, down = 150, hi = 0, lo = 0;
  for (let a = 38; a <= 170; a++) { const m = polarSpeed(id, tws, a) * Math.cos((a * Math.PI) / 180); if (m > hi) { hi = m; up = a; } if (m < lo) { lo = m; down = a; } }
  return { up, down };
}
function bestSail(id, tws, twa, n = 9) { const i = Math.round(cell(TWS, tws).reduce((a, b) => a + b)), j = Math.round(cell(TWA, Math.abs(twa)).reduce((a, b) => a + b)); return Math.min(n - 1, polars(id).sail[i][j]); }   // n: how many headsails she has (borrowed polars may know more)

export class Crew {
  constructor(boat) { this.boat = boat; this.autoSail = true; this.mate = true; this.want = boat.c.headsail; this.tws = null; this.twa = 90; this.aws = 0; this.wish = 0; }

  /** Set out with the right sails already up. */
  prepare(tws) {
    const b = this.boat; this.tws = tws; this.twa = b.out.twa; this.job = null; this.said = null; this.swap = false; this.remain = false; this.again = null;
    this.want = b.c.headsail = bestSail(b.polar, tws, b.out.twa, working(b.spec)); this._gale(tws); if (this.gale) this.want = b.c.headsail = this.storm; b.c.trysail = this.gale > 1; b.prepare(tws);
    if (this.gale) { b._reef(3); b.reefNow = REEFS[3]; b.unfurled = 1; } if (this.gale > 1) { b.hoisted = 0; b.tryUp = 1; }
  }

  /** Held by the bow: an anchor, a mooring or a sea anchor. */
  get held() { const b = this.boat; return b.tackle.held || b.drag.held; }
  hand() { this.job = null; this.swing = null; this.boat.c.helm = 'hand'; }
  holdCourse() { const b = this.boat; this.job = null; this.swing = null; if (this.held) return this.hand(); b.c.helm = 'heading'; b.c.target = (Math.round(b.heading + clamp(b.out.rate, -12, 12) * 1.2) + 360) % 360; b.auto.i = 0; }
  holdWind(a) { const b = this.boat, t = b.out.twa; this.job = null; this.swing = null; if (this.held) return this.hand(); b.c.helm = 'wind'; b.c.target = (t < 0 ? -1 : 1) * (a ?? clamp(Math.round(Math.abs(t)), 34, 178)); b.auto.i = 0; }
  /** Alter course by d degrees, + to starboard. */
  nudge(d) {
    const c = this.boat.c; if (c.helm === 'hand') this.holdCourse();
    if (c.helm === 'heading') c.target = (c.target + d + 360) % 360;
    else { const s = Math.sign(c.target) || 1; c.target = s * clamp(Math.abs(c.target - d), 30, 178); }
  }
  /** Tack or gybe on to the same angle the other side. swing: seconds into one begun with you at the helm, which a race without the autopilot hands back to you once she is round (app.js). */
  turn() {
    const b = this.boat, c = b.c, twa = c.helm === 'wind' ? c.target : b.out.twa; if (this.job || this.held) return;
    if (c.helm === 'heading') c.target = (b.out.twd + twa + 360) % 360;
    else { if (c.helm === 'hand') this.swing = 0; c.helm = 'wind'; c.target = -Math.sign(twa || 1) * clamp(Math.abs(twa), 38, 170); }
    b.auto.i = 0;
  }
  sheet(which, d) { const b = this.boat, c = b.c, J = b.spec.headsails[c.headsail]; c.autoTrim = false; c[which] = which === 'mainSheet' ? clamp(c.mainSheet + d, 0, b.spec.main.boomMax) : clamp(c.jibSheet + d, J ? KINDS[J.kind].min : 8, 95); }
  flat(d) { const c = this.boat.c; c.autoTrim = false; c.flat = clamp(c.flat + d, 0.62, 1); for (const k of ['outhaul', 'backstay', 'cunningham']) c[k] = clamp(c[k] - d / 0.38, 0, 1); }
  /** The symmetric spinnaker, when it is the sail that is set. */
  get kite() { const h = this.boat.spec.headsails[this.boat.c.headsail]; return h?.pole ? h : null; }
  /** A headsail that a whisker pole can hold out is set. */
  get polable() { const b = this.boat; return b.takesPole(b.spec.headsails[b.c.headsail]); }
  /** Whisker pole: true out to windward, false stowed, null as the crew thinks best. No argument: the other way from now. */
  whisker(v) { const b = this.boat; if (b.spec.mono) b.c.whisker = v === undefined ? !(b.whisker.out > 0.5) : v; }
  /** Pull on or ease one sail control: outhaul, backstay, cunningham, vang, poleUp (0..1), car, pole (degrees), lead (-1 aft .. 1 forward). */
  tune(k, d) { const b = this.boat, c = b.c; c.autoTrim = false; c[k] = k === 'pole' ? clamp(c.pole + d, 5, this.kite?.pole.max ?? 75) : k === 'car' ? clamp(c.car + d, 0, b.carMax) : clamp(c[k] + d, k === 'lead' ? -1 : 0, 1); }
  reef(n) { const b = this.boat; b._reef(clamp(n, 0, REEFS.length - 1)); }
  set(i) { this.autoSail = false; this.want = i; }
  get hasBoards() { return !!this.boat.spec.keel.draftUp; }
  /** Daggerboards (or the swing keel): which = 0 port, 1 starboard, null both; v = 1 down, 0 up. */
  board(which, v) { if (this.hasBoards) for (const i of which == null || this.boat.spec.mono ? [0, 1] : [which]) this.boat.c.boards[i] = clamp(v, 0, 1); }
  /** Raise what is down, lower what is up. */
  swapBoard(which) { const b = this.boat.c.boards, down = which == null ? Math.max(...b) : b[which]; this.board(which, down > 0.5 ? 0 : 1); }

  // ------------------------------------------------------------- anchor and moorings

  /** Anchor here, with chain for this much scope. Returns why not, if not. */
  anchor(wx, scope = 5) {
    const b = this.boat, k = b.tackle; if (!k.stowed) return 'The anchor is already down.'; if (!b.drag.stowed) return `Get the ${b.drag.held ? 'sea anchor' : 'drogue'} in first.`;
    const need = b.draftNow + 0.6 + (this.ebb || 0); if (k.depth < need) return `Too shallow to anchor: ${k.depth.toFixed(1)} m${this.ebb > 0.3 ? `, and the tide will take ${this.ebb.toFixed(1)} m more` : ''}.`;
    if (k.forScope(3) >= k.gear.length) return `Too deep to anchor: ${k.depth.toFixed(0)} m, and she carries ${k.gear.length} m of ${k.gear.rope ? 'line' : 'chain'}.`;
    this.job = new Anchor(this, wx, scope); return null;
  }
  weigh(wx) { const k = this.boat.tackle; if (k.state === 'ball' || k.stowed) return 'The anchor is not down.'; this.job = new Weigh(this, wx); return null; }
  /** Motor to a ball and make fast. depth(x, z): the water there, to see that nothing lies in the way. */
  pickUp(wx, ball, depth) {
    const b = this.boat, k = b.tackle; if (!k.stowed) return 'Get the anchor up first.'; if (!b.drag.stowed) return `Get the ${b.drag.held ? 'sea anchor' : 'drogue'} in first.`; if (!ball) return 'There are no moorings here.';
    if (canHook(b, ball)) { k.hook(ball); this.furlAll(); this.job = null; b.c.helm = 'hand'; b.wheel = 0; b.c.throttle = [0, 0]; return null; }
    if (b.spec.engine.kw < 2) return 'She has no engine. Sail up to the ball yourself.';
    const [x, , z] = b.p, n = Math.ceil(Math.hypot(ball.x - x, ball.z - z) / 10); for (let i = 1; i < n; i++) if (depth(x + ((ball.x - x) * i) / n, z + ((ball.z - z) * i) / n) < b.draftNow + 0.5) return 'Land or shoals lie in the way. Sail round first.';
    this.job = new PickUp(this, wx, ball); return null;
  }
  // ------------------------------------------------------------- heavy weather

  /** Which of her headsails is the storm jib, or -1. */
  get storm() { return this.boat.spec.headsails.findIndex((h) => h.kind === 'storm'); }
  /** What the wind calls for: 0 the usual sails, 1 the storm jib, 2 the trysail as well. */
  _gale(tws) { const g = this.gale || 0, over = (n, at) => tws > at - (g >= n ? GALE.back : 0); return (this.gale = this.storm < 0 ? 0 : over(2, GALE.trysail) ? 2 : over(1, GALE.jib) ? 1 : 0); }
  /** The same, once it has blown like that for a while. */
  _watch(dt) { const was = this.gale || 0, now = this._gale(this.tws); if (now === was) this.galeT = 0; else if ((this.galeT = (this.galeT || 0) + dt) < 9) this.gale = was; else this.galeT = 0; }
  /** Set the storm jib, the trysail or both, or go back to the mainsail. */
  stormJib(on = true) { this.autoSail = false; this.want = on ? this.storm : -1; }
  trysail(on = true) { const c = this.boat.c; if (!this.boat.spec.trysail) return; this.autoSail = false; c.trysail = on; c.mainUp = 1; }
  /** Put out a drogue or a sea anchor ('drogue', 'chute'), or get it in again. Returns why not, if not. */
  stream(wx, kind) { const b = this.boat, D = b.drag; if (!D.gear) return 'A dinghy carries neither. Sail her ashore.'; if (!D.stowed) return `The ${D.held ? 'sea anchor' : 'drogue'} is already out.`; if (!b.tackle.stowed) return 'She is made fast to the bottom already.'; this.job = new Stream(this, wx, kind); return null; }
  recover(wx) { if (this.boat.drag.stowed) return 'There is nothing out.'; this.job = new Recover(this, wx); return null; }

  /** Let go of the mooring. */
  letGo() { this.boat.tackle.slipBall(); }
  /** Take down what is torn and mend it, and set it again when it is done. */
  mendSails() {
    const b = this.boat, D = b.damage, i = this.want; if (D.main.torn && b.c.mainUp && !b.c.trysail) { this.remain = true; b.c.mainUp = 0; } if (D.trysail.torn && b.c.trysail) { b.c.trysail = false; b.c.mainUp = 0; }
    if (D.heads[i]?.torn) { if (!this.autoSail) this.again = i; this.want = this.spare(); }
  }
  /** The best sail there is that is whole: the biggest that this wind allows, or none. */
  spare(wind = this.aws) { const J = this.boat.spec.headsails, D = this.boat.damage; return J.reduce((m, h, i) => (!D.heads[i].torn && KINDS[h.kind].strong > wind && Math.abs(this.twa) > (h.pole || isLight(h.kind) ? 80 : 0) && (m < 0 || h.area > J[m].area) ? i : m), -1); }
  stop() { if (!this.job) return; this.job = null; this.boat.c.throttle = [0, 0]; this.holdCourse(); }
  furlAll() { this.autoSail = false; this.want = -1; this.boat.c.mainUp = 0; }
  makeSail() { const b = this.boat; if (b.damage.mast) return; this.job = null; this.autoSail = true; b.c.mainUp = 1; this._gale(this.tws ?? 10); b.c.trysail = this.gale > 1; this.want = this.gale ? this.storm : bestSail(b.polar, this.tws ?? 10, b.out.twa, working(b.spec)); }

  update(dt) {
    const w = this.boat.whisker.out; if (w !== this._was) { this._out = this._was ?? 0; this._was = w; }                  // to tell a pole going up from one coming down
    const b = this.boat, c = b.c, o = b.out, k = Math.min(1, dt / 6);
    if (b.capsized) this.job = null; this.job?.update(dt); if (this.said && (this.saidT -= dt) < 0) this.said = null;
    if (this.tws == null) { this.tws = o.tws; this.twa = o.twa; this.aws = o.aws; }
    this.tws += (o.tws - this.tws) * k; this.twa = wrap(this.twa + wrap(o.twa - this.twa) * k); this.aws += (o.aws - this.aws) * Math.min(1, dt / 4);
    b.auto.least = this.autoSail && this.gale ? 3 : 0; if (b.auto.least && c.autoTrim && c.reef < 3) b._reef(3);      // in a gale the main stays deep reefed, however easily she runs
    if (this.autoSail) {
      const J = b.spec.headsails, now = J[this.want], n = working(b.spec); let best = bestSail(b.polar, this.tws, this.twa, n); this._watch(dt);
      if (now && this.aws > KINDS[now.kind].strong) best = J.slice(0, n).reduce((m, h, i) => (KINDS[h.kind].strong > KINDS[J[m].kind].strong ? i : m), 0);
      if (this.gale) best = this.storm; if (b.spec.trysail && !b.damage.mast && !b.damage.trysail.torn && !this.remain) c.trysail = this.gale > 1;
      if (b.damage.heads[best]?.torn) best = this.spare();
      this.wish = best !== this.want && Math.abs(this.twa) > 30 ? this.wish + dt : 0;
      if (this.wish > 9 || (this.wish > 1 && (!now || b.damage.heads[this.want]?.torn)) || (this.wish > 1 && now && this.aws > KINDS[now.kind].strong)) { this.want = best; this.wish = 0; }
    }
    this._torn(dt); if (b.damage.mast) { this.want = -1; return; }
    if (this.want !== c.headsail) { c.furl = 0; this.swap = true; if (b.unfurled <= 0.03) { c.headsail = this.want; c.furl = this.want < 0 ? 0 : FURL[c.reef]; this.swap = false; } }
    else if (this.swap) { this.swap = false; c.furl = this.want < 0 ? 0 : FURL[c.reef]; }      // thought better of it: roll the old one out again
  }

  /** With the crew on the sails, they see to a torn one themselves, and set the main again once it is patched. */
  _torn(dt) {
    const b = this.boat, D = b.damage; if (!D.on) return; if (D.mast) { if (this.job && D.mast.t < 1) this.job = null; this.remain = false; this.again = null; return; }
    const bad = (D.main.torn && b.c.mainUp && !b.c.trysail) || (D.trysail.torn && b.c.trysail) || D.heads[this.want]?.torn; this.tornT = bad && this.autoSail ? (this.tornT || 0) + dt : 0; if (this.tornT > 5) { this.mendSails(); D.say('The crew are taking it down to mend it.', 1); this.tornT = 0; }
    if (this.remain && !D.main.torn) { this.remain = false; b.c.mainUp = 1; } if (this.again != null && !D.heads[this.again].torn) { this.want = this.again; this.again = null; }
  }

  /** One line of advice on what matters most right now. */
  advice() {
    const b = this.boat, c = b.c, o = b.out, m = b.sails.main, j = b.sails.jib, a = Math.abs(o.twa), motoring = Math.abs(c.throttle[0]) > 0.05, set = b.unfurled > 0.3 && c.headsail >= 0;
    if (b.capsized) return [this.righting || 'Capsized. Choose Start again.', 2];
    const D = b.damage; if (D.fouled) return [D.mast.cutting ? `Cutting the wreckage away, ${Math.round(D.mast.cut * 100)}%` : 'The mast is over the side. Cut it away: see the Sail page.', D.mast.cutting ? 1 : 2];
    const G = b.tackle; if (this.job && !b.aground) return [this.job.text, 0];
    const E = b.drag, gale = o.tws > GALE.jib + 2;
    if (b.wild === 'flat') return ['Knocked flat. Let the sheets go.', 2];
    if (b.wild) return [c.autoTrim ? 'Broaching! The crew is dumping the sheets.' : 'Broaching! Ease the main and headsail.', 2];
    if (a > 70 && o.grip < 0.6 && Math.abs(o.heel) > 20 && Math.abs(o.rudder) > 10) return ['Rudder losing its grip. Ease now, or bear away.', 2];
    if (b.aground && this.hasBoards && b.depth > b.spec.keel.draftUp + 0.1) return [b.spec.mono ? 'The keel is touching. Raise it.' : 'A daggerboard is touching. Raise the boards.', 2];
    if (b.aground && b.tideRising) return ['Aground. The tide is rising: wait, or back off with the engines.', 2];
    if (b.aground) return ['Aground. Back off with the engines, or start again.', 2];
    if (G.dragging) return [G.scope < 4 ? 'The anchor is dragging. Let out more chain.' : 'The anchor is dragging. Start the engines, or let out more.', 2];
    if (this.said) return this.said;
    if (D.mast && !G.held && !motoring && !D.juryUp) return [b.spec.engine.kw > 0 ? 'No mast. Start the engines, or set up a jury rig.' : 'No mast. Set up a jury rig.', 1];
    if (D.juryUp && D.jury < 0.3) return ['Setting up a jury rig', 0]; if (D.juryUp && a < 85 && !motoring) return ['A jury rig will not take her to windward. Bear away.', 1];
    if (D.main.torn && b.hoisted > 0.2) return ['The mainsail is torn. Take it down before it goes to ribbons.', 2];
    if (set && D.heads[c.headsail].torn) return [`The ${b.spec.headsails[c.headsail].name.toLowerCase()} is torn. Furl it before it goes to ribbons.`, 2];
    if (D.trysail.torn && b.tryUp > 0.2) return ['The trysail is torn. Take it down before it goes to ribbons.', 2];
    if (D.main.wear > 0.35 && b.hoisted > 0.2) return [c.reef < 3 ? 'The mainsail is close to tearing. Reef it now.' : 'The mainsail is close to tearing. Take it down.', 2];
    if (set && D.heads[c.headsail].wear > 0.35) return [`The ${b.spec.headsails[c.headsail].name.toLowerCase()} is close to tearing. Furl it, or change it.`, 2];
    if ((G.held || E.held) && (b.aftUp > 0.3 || set) && o.tws > 6) return ['Sail is still up. Take it down while she is held.', 1];
    if (G.anchored && G.scope < 2.8 && G.want >= G.out) return ['Short of chain: it will pull the anchor out. Let out more.', 1];
    if (G.anchored && b.depth < b.draftNow + 0.6) return ['She has swung into shallow water.', 2];
    if (G.held) return [G.anchored ? `At anchor, ${Math.round(G.out)} m of ${G.gear.rope ? 'line' : 'chain'} out` : 'On the mooring', 0];
    if (!G.stowed) return ['The anchor is hanging from the bow.', 1];
    if (E.held) return [E.hauling ? `Getting the sea anchor in, ${Math.round(E.out)} m to come` : E.set ? `Lying to the sea anchor, making ${Math.abs(o.sog).toFixed(1)} kn` : `Falling back on the sea anchor, ${Math.round(E.out)} m of line out`, 0];
    if (E.hauling) return [E.stalled ? 'The drogue is pulling too hard to winch in. Wait for a lull.' : `Getting the drogue in, ${Math.round(E.out)} m to come`, E.stalled ? 1 : 0];
    if (!E.stowed && a < 100) return ['The drogue holds her stern up to the wind. Bear away, or get it in.', 1];
    const big = b.spec.trysail && gale && E.stowed && a > 110 && o.bsp > (b.spec.mono ? 1.45 : 2) * 2.43 * Math.sqrt(b.spec.lwl); this.fast = clamp((this.fast || 0) + (big ? 0.2 : -0.02), 0, 3);
    if (this.fast > 1) return ['Running too fast for these seas. Stream the drogue: see the Storm page.', 2];
    if (!E.stowed && E.set) return [`Running to the drogue at ${o.bsp.toFixed(1)} kn`, 0];
    if (c.helm === 'wind' && Math.sign(o.twa) !== Math.sign(c.target) && Math.abs(c.target) < 170) return [a < 80 ? 'Tacking' : 'Gybing', 0];
    if (b.spec.trysail && !this.autoSail && gale && ((set && b.spec.headsails[c.headsail].kind !== 'storm') || (b.hoisted > 0.3 && c.reef < 3))) return ['Blowing a gale. Time for the storm sails: see the Storm page.', 1];
    const X = b.weed; if (X.clearing && X.job) return [`Clearing weed from the ${X.job[0] === 'prop' ? 'propeller' : X.job[0]}`, 0]; if (X.heavy) return [`Weed on ${X.list}, and it is slowing her. Clear it: see the Sail page.`, 1];
    const P = b.whisker, up = b.wing && Math.abs(o.awa) < 138; if (up && c.whisker) return ['Too close to the wind for the whisker pole. Bear away, or take it down.', 1];
    if (P.out > 0 && P.out < 1 && c.headsail === this.want) return [P.out > this._out ? 'Poling out the headsail' : 'Taking the whisker pole down', 0];
    if (c.headsail !== this.want) return [this.want < 0 ? 'Furling the headsail' : `Changing to the ${b.spec.headsails[this.want].name}`, 0];
    if (a < 28 && !motoring && Math.abs(o.bsp) < 2.2) return ['Head to wind. Bear away to get going.', 1];
    if ((b.spec.mono ? Math.abs(o.heel) > 30 : b.load > 0.75)) return [`${b.spec.mono ? 'Heeling hard' : 'Windward hull is light'}. ${b.tryUp > 0.1 ? 'Ease the sheets, or run off.' : b.spec.mono ? 'Ease the main or reef.' : 'Ease the main and reef.'}`, 2];
    const W = b.wet, L = W.litres.below;
    if (W.cabin && L > 60 && W.came > W.pumps && !W.shut) return ['Water is getting below. Shut the companionway.', 2];
    if (W.cabin && W.below > 0.25 * W.most) return [`${Math.round(L / 10) * 10} litres below. ${W.pump ? 'Pumping. Ease off until it is out.' : 'Turn the bilge pump on.'}`, 2];
    if (W.slam > 0.75 && a < 80 && W.edge.some((e) => e.f > 0.6 && e.green > 0.05)) return ['Seas over the bow. Slow down, or bear away.', 1];
    const K = this.kite;
    if (K && set && Math.abs(o.awa) < 65) return ['Too close to the wind for the spinnaker. Bear away.', 1];
    if (K && set && this.aws > KINDS[K.kind].strong) return ['Too much wind for the spinnaker. Take it down.', 2];
    if (this.hasBoards && a < 80 && Math.max(...b.boards) < 0.35 && Math.abs(o.leeway) > 6 && !motoring) return [b.spec.mono ? 'Slipping sideways. Lower the keel.' : 'Slipping sideways. Lower a daggerboard.', 1];
    if (m.aback > 0.05 && b.aftUp > 0.5) return c.autoTrim ? ['Popping the battens across', 0] : ['The top battens have not popped across. Give the mainsheet a tug.', 1];
    if (set && j.hid > 0.35 && c.whisker === false && this.polable) return ['The main is hiding the headsail. Pole it out to windward.', 1];
    if (!c.autoTrim) {
      const off = K && set ? b.pole - bestPole(Math.abs(o.awa), K.pole.max) : 0, it = b.spec.mono ? 'pole' : 'tack';
      if (Math.abs(off) > 15) return [off > 0 ? `The ${it} is too far aft. Ease the guy.` : `The ${it} is too far forward. Pull the guy.`, 1];
      if (m.luff > 0.35 && b.aftUp > 0.5) return [`${b.tryUp > 0.1 ? 'Trysail' : 'Mainsail'} is luffing. Sheet in or bear away.`, 1];
      if (set && j.luff > 0.35) return ['Headsail is luffing. Sheet in or bear away.', 1];
      if (m.stall > 0.35 && a < 120 && b.aftUp > 0.5) return [`${b.tryUp > 0.1 ? 'Trysail' : 'Mainsail'} is stalled. Ease the sheet.`, 1];
      if (set && j.stall > 0.35 && a < 120) return ['Headsail is stalled. Ease the sheet.', 1];
    }
    return null;
  }
}
