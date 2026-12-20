// What the person (or the crew, when asked) does with the boat's controls: pilot, tacks, sail changes.

import { wrap, REEFS } from './boat.js';
import { KINDS, bestPole, isLight } from './aero.js';
import { TWS, TWA, POLARS } from './polars.js';
import { LIKE } from './specs.js';
import { Anchor, Weigh, PickUp, canHook } from './jobs.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const FURL = [1, 0.85, 0.65, 0.45];        // headsail rolled away with each reef, as in boat.js

const polars = (id) => POLARS[LIKE[id] || id];
function cell(xs, x) { const v = clamp(x, xs[0], xs[xs.length - 1]); let i = 0; while (i < xs.length - 2 && v > xs[i + 1]) i++; return [i, (v - xs[i]) / (xs[i + 1] - xs[i])]; }

/** Speed this boat should make (knots) from the polars worked out with the same physics on flat water. */
export function polarSpeed(id, tws, twa) {
  const P = polars(id).speed, a = Math.abs(twa), [i, f] = cell(TWS, tws), [j, g] = cell(TWA, a), at = (m, n) => P[m][n];
  const v = (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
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
    this.want = b.c.headsail = bestSail(b.id, tws, b.out.twa, b.spec.headsails.length); b.prepare(tws);
  }

  hand() { this.job = null; this.boat.c.helm = 'hand'; }
  holdCourse() { const b = this.boat; this.job = null; if (b.tackle.held) return this.hand(); b.c.helm = 'heading'; b.c.target = (Math.round(b.heading + clamp(b.out.rate, -12, 12) * 1.2) + 360) % 360; b.auto.i = 0; }
  holdWind(a) { const b = this.boat, t = b.out.twa; this.job = null; if (b.tackle.held) return this.hand(); b.c.helm = 'wind'; b.c.target = (t < 0 ? -1 : 1) * (a ?? clamp(Math.round(Math.abs(t)), 34, 178)); b.auto.i = 0; }
  /** Alter course by d degrees, + to starboard. */
  nudge(d) {
    const c = this.boat.c; if (c.helm === 'hand') this.holdCourse();
    if (c.helm === 'heading') c.target = (c.target + d + 360) % 360;
    else { const s = Math.sign(c.target) || 1; c.target = s * clamp(Math.abs(c.target - d), 30, 178); }
  }
  /** Tack or gybe on to the same angle the other side. */
  turn() {
    const b = this.boat, c = b.c, twa = c.helm === 'wind' ? c.target : b.out.twa; if (this.job || b.tackle.held) return;
    if (c.helm === 'heading') c.target = (b.out.twd + twa + 360) % 360;
    else { c.helm = 'wind'; c.target = -Math.sign(twa || 1) * clamp(Math.abs(twa), 38, 170); }
    b.auto.i = 0;
  }
  sheet(which, d) { const b = this.boat, c = b.c, J = b.spec.headsails[c.headsail]; c.autoTrim = false; c[which] = which === 'mainSheet' ? clamp(c.mainSheet + d, 0, b.spec.main.boomMax) : clamp(c.jibSheet + d, J ? KINDS[J.kind].min : 8, 95); }
  flat(d) { const c = this.boat.c; c.autoTrim = false; c.flat = clamp(c.flat + d, 0.62, 1); for (const k of ['outhaul', 'backstay', 'cunningham']) c[k] = clamp(c[k] - d / 0.38, 0, 1); }
  /** The symmetric spinnaker, when it is the sail that is set. */
  get kite() { const h = this.boat.spec.headsails[this.boat.c.headsail]; return h?.pole ? h : null; }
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
    const b = this.boat, k = b.tackle; if (!k.stowed) return 'The anchor is already down.';
    const need = b.draftNow + 0.6 + (this.ebb || 0); if (k.depth < need) return `Too shallow to anchor: ${k.depth.toFixed(1)} m${this.ebb > 0.3 ? `, and the tide will take ${this.ebb.toFixed(1)} m more` : ''}.`;
    if (k.forScope(3) >= k.gear.length) return `Too deep to anchor: ${k.depth.toFixed(0)} m, and she carries ${k.gear.length} m of ${k.gear.rope ? 'line' : 'chain'}.`;
    this.job = new Anchor(this, wx, scope); return null;
  }
  weigh(wx) { const k = this.boat.tackle; if (k.state === 'ball' || k.stowed) return 'The anchor is not down.'; this.job = new Weigh(this, wx); return null; }
  /** Motor to a ball and make fast. depth(x, z): the water there, to see that nothing lies in the way. */
  pickUp(wx, ball, depth) {
    const b = this.boat, k = b.tackle; if (!k.stowed) return 'Get the anchor up first.'; if (!ball) return 'There are no moorings here.';
    if (canHook(b, ball)) { k.hook(ball); this.furlAll(); this.job = null; b.c.helm = 'hand'; b.wheel = 0; b.c.throttle = [0, 0]; return null; }
    if (b.spec.engine.kw < 2) return 'She has no engine. Sail up to the ball yourself.';
    const [x, , z] = b.p, n = Math.ceil(Math.hypot(ball.x - x, ball.z - z) / 10); for (let i = 1; i < n; i++) if (depth(x + ((ball.x - x) * i) / n, z + ((ball.z - z) * i) / n) < b.draftNow + 0.5) return 'Land or shoals lie in the way. Sail round first.';
    this.job = new PickUp(this, wx, ball); return null;
  }
  /** Let go of the mooring. */
  letGo() { this.boat.tackle.slipBall(); }
  /** Take down what is torn and mend it, and set it again when it is done. */
  mendSails() {
    const b = this.boat, D = b.damage, i = this.want; if (D.main.torn && b.c.mainUp) { this.remain = true; b.c.mainUp = 0; }
    if (D.heads[i]?.torn) { if (!this.autoSail) this.again = i; this.want = this.spare(); }
  }
  /** The best sail there is that is whole: the biggest that this wind allows, or none. */
  spare(wind = this.aws) { const J = this.boat.spec.headsails, D = this.boat.damage; return J.reduce((m, h, i) => (!D.heads[i].torn && KINDS[h.kind].strong > wind && Math.abs(this.twa) > (h.pole || isLight(h.kind) ? 80 : 0) && (m < 0 || h.area > J[m].area) ? i : m), -1); }
  stop() { if (!this.job) return; this.job = null; this.boat.c.throttle = [0, 0]; this.holdCourse(); }
  furlAll() { this.autoSail = false; this.want = -1; this.boat.c.mainUp = 0; }
  makeSail() { const b = this.boat; if (b.damage.mast) return; this.job = null; this.autoSail = true; b.c.mainUp = 1; this.want = bestSail(b.id, this.tws ?? 10, b.out.twa, b.spec.headsails.length); }

  update(dt) {
    const b = this.boat, c = b.c, o = b.out, k = Math.min(1, dt / 6);
    if (b.capsized) this.job = null; this.job?.update(dt); if (this.said && (this.saidT -= dt) < 0) this.said = null;
    if (this.tws == null) { this.tws = o.tws; this.twa = o.twa; this.aws = o.aws; }
    this.tws += (o.tws - this.tws) * k; this.twa = wrap(this.twa + wrap(o.twa - this.twa) * k); this.aws += (o.aws - this.aws) * Math.min(1, dt / 4);
    if (this.autoSail) {
      const J = b.spec.headsails, now = J[this.want]; let best = bestSail(b.id, this.tws, this.twa, J.length);
      if (now && this.aws > KINDS[now.kind].strong) best = J.reduce((m, h, i) => (KINDS[h.kind].strong > KINDS[J[m].kind].strong ? i : m), 0);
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
    const bad = (D.main.torn && b.c.mainUp) || D.heads[this.want]?.torn; this.tornT = bad && this.autoSail ? (this.tornT || 0) + dt : 0; if (this.tornT > 5) { this.mendSails(); D.say('The crew are taking it down to mend it.', 1); this.tornT = 0; }
    if (this.remain && !D.main.torn) { this.remain = false; b.c.mainUp = 1; } if (this.again != null && !D.heads[this.again].torn) { this.want = this.again; this.again = null; }
  }

  /** One line of advice on what matters most right now. */
  advice() {
    const b = this.boat, c = b.c, o = b.out, m = b.sails.main, j = b.sails.jib, a = Math.abs(o.twa), motoring = Math.abs(c.throttle[0]) > 0.05, set = b.unfurled > 0.3 && c.headsail >= 0;
    if (b.capsized) return ['Capsized. Choose Start again.', 2];
    const D = b.damage; if (D.fouled) return [D.mast.cutting ? `Cutting the wreckage away, ${Math.round(D.mast.cut * 100)}%` : 'The mast is over the side. Cut it away: see the Sail page.', D.mast.cutting ? 1 : 2];
    const G = b.tackle; if (this.job && !b.aground) return [this.job.text, 0];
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
    if (D.main.wear > 0.35 && b.hoisted > 0.2) return [c.reef < 3 ? 'The mainsail is close to tearing. Reef it now.' : 'The mainsail is close to tearing. Take it down.', 2];
    if (set && D.heads[c.headsail].wear > 0.35) return [`The ${b.spec.headsails[c.headsail].name.toLowerCase()} is close to tearing. Furl it, or change it.`, 2];
    if (G.held && (b.hoisted > 0.3 || set) && o.tws > 6) return ['Sail is still up. Take it down while she is held.', 1];
    if (G.anchored && G.scope < 2.8 && G.want >= G.out) return ['Short of chain: it will pull the anchor out. Let out more.', 1];
    if (G.anchored && b.depth < b.draftNow + 0.6) return ['She has swung into shallow water.', 2];
    if (G.held) return [G.anchored ? `At anchor, ${Math.round(G.out)} m of ${G.gear.rope ? 'line' : 'chain'} out` : 'On the mooring', 0];
    if (!G.stowed) return ['The anchor is hanging from the bow.', 1];
    if (c.helm === 'wind' && Math.sign(o.twa) !== Math.sign(c.target) && Math.abs(c.target) < 170) return [a < 80 ? 'Tacking' : 'Gybing', 0];
    if (c.headsail !== this.want) return [this.want < 0 ? 'Furling the headsail' : `Changing to the ${b.spec.headsails[this.want].name}`, 0];
    if (a < 28 && !motoring && Math.abs(o.bsp) < 2.2) return ['Head to wind. Bear away to get going.', 1];
    if ((b.spec.mono ? Math.abs(o.heel) > 30 : b.load > 0.75)) return [b.spec.mono ? 'Heeling hard. Ease the main or reef.' : 'Windward hull is light. Ease the main and reef.', 2];
    const W = b.wet, L = W.litres.below;
    if (W.cabin && L > 60 && W.came > W.pumps && !W.shut) return ['Water is getting below. Shut the companionway.', 2];
    if (W.cabin && W.below > 0.25 * W.most) return [`${Math.round(L / 10) * 10} litres below. ${W.pump ? 'Pumping. Ease off until it is out.' : 'Turn the bilge pump on.'}`, 2];
    if (W.slam > 0.75 && a < 80 && W.edge.some((e) => e.f > 0.6 && e.green > 0.05)) return ['Seas over the bow. Slow down, or bear away.', 1];
    const K = this.kite;
    if (K && set && Math.abs(o.awa) < 65) return ['Too close to the wind for the spinnaker. Bear away.', 1];
    if (K && set && this.aws > KINDS[K.kind].strong) return ['Too much wind for the spinnaker. Take it down.', 2];
    if (this.hasBoards && a < 80 && Math.max(...b.boards) < 0.35 && Math.abs(o.leeway) > 6 && !motoring) return [b.spec.mono ? 'Slipping sideways. Lower the keel.' : 'Slipping sideways. Lower a daggerboard.', 1];
    if (!c.autoTrim) {
      const off = K && set ? b.pole - bestPole(Math.abs(o.awa), K.pole.max) : 0, it = b.spec.mono ? 'pole' : 'tack';
      if (Math.abs(off) > 15) return [off > 0 ? `The ${it} is too far aft. Ease the guy.` : `The ${it} is too far forward. Pull the guy.`, 1];
      if (m.luff > 0.35 && b.hoisted > 0.5) return ['Mainsail is luffing. Sheet in or bear away.', 1];
      if (set && j.luff > 0.35) return ['Headsail is luffing. Sheet in or bear away.', 1];
      if (m.stall > 0.35 && a < 120 && b.hoisted > 0.5) return ['Mainsail is stalled. Ease the sheet.', 1];
      if (set && j.stall > 0.35 && a < 120) return ['Headsail is stalled. Ease the sheet.', 1];
    }
    return null;
  }
}
