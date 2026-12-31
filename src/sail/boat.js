// The boat as a rigid body in six degrees of freedom, sailed by its controls.
//
// Body axes are the model's: x to starboard, y up, z aft (the bow points down -z). World axes: x east,
// y up, z south. Every force acts where it is made (each sail's centre of effort, each hull section's
// centroid, each foil), so heel, pitch, leeway, weather helm, a lifting windward hull and the way a
// boat falls off in a gust all come out of the sums rather than being scripted.

import { Damage } from './damage.js';
import { G, KN } from './weather.js';
import { RHO, RHO_AIR, buildHull, waveDrag, lookup, friction, frictionORC, foil } from './hydro.js';
import { shapeOf, KINDS, sailForce, bestTrim, bestPole, spanFactor, battenHold, abackShare, canPole, hidden, poledForce } from './aero.js';
import { battensOf } from './specs.js';
import { Wet } from './wet.js';
import { Tackle } from './moor.js';
import { Drag } from './drag.js';
import { Weed } from './weed.js';

const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (knots, s) => { if (s <= knots[0][0]) return knots[0][1]; for (let i = 1; i < knots.length; i++) if (s <= knots[i][0]) { const [a, p] = knots[i - 1], [b, q] = knots[i]; return p + ((q - p) * (s - a)) / (b - a); } return knots[knots.length - 1][1]; };
export const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
export const REEFS = [1, 0.8, 0.62, 0.45];                       // luff kept at full main, first, second and third reef

// Tuning constants shared by every boat. They stand for things the specifications do not give.
export const TUNE = {
  sailCloth: 0.95,      // cruising sails and crews against ORC's racing-grade coefficients
  sails: 1,             // multiplies the lift of her sails, whatever their cloth: for a boat fitted to a polar of her own (`tune` in specs.js)
  catUpwind: 0.75,      // lift a catamaran's rig keeps close-hauled (25 deg apparent) against the ORC tables, all of it from 70 deg: high
                        // booms over hardtops, open trampolines and wide-sheeted genoas. Set so the cruising cats match their reviews
                        // and the Performance cat 50 its builder's VPP upwind
  seal: 0.87,          // trampolines and a tall cabin leak air under a catamaran's sails (1 = ORC monohull)
  form: 1.05,          // viscous form factor of a keelboat's canoe body, with ORC's friction line (ORC VPP 2023, 6.1.1); a catamaran's comes from catForm
  rough: 1.05,         // antifouled, not polished
  wave: 1.0,           // multiplies the computed wave drag
  chop: 0.07,          // added resistance in waves, beyond what pitching and heaving already cost
  lopsided: 14,         // how fast the turning moment of a heeled keelboat's hull grows once her rail nears the water (the Delft and ORC work stops short of that)
  squat: 0.6,           // share of her wave drag that is her own weight on a slope: how far she trims by the stern in the hollow of her own wave (est)
  slope: 1,             // share of the push along the face of a wave
  air: 0.7,             // share of its lift a rudder loses when air is drawn down it
  props: 0.011,        // drag area per folding propeller and leg, m2
};

/**
 * Viscous form factor (1 + beta k) of a catamaran's hulls, with the two hulls' interference, from their slenderness
 * L / vol^(1/3) of one hull. Read off the Southampton catamaran series (Molland, Wellicome and Couser 1994) at a hull
 * spacing of about 0.4 L: fuller hulls disturb the flow more and the gap between them speeds it up.
 */
export const catForm = (slender) => lerp([[6.3, 1.5], [7.4, 1.38], [8.5, 1.3], [9.5, 1.26]], slender);

/**
 * Where the crew's weight can be, as shares of the waterline's length from the stern. aft, fwd: as far as they can go either way (Boat.setCrew
 * `along`); back: as far aft as they go by themselves when her bow is pressed down (est; Viola and others 2014 found a skiff's crew
 * best placed 0.1 from the stern once the pull of her sails is counted); cockpit: where the crew of a cruiser sit whose published weight counts nobody.
 */
export const CREW = { aft: 0.1, fwd: 0.8, back: 0.12, rail: 0.42, cockpit: 0.22 };

const FLAT = [0, 0, 0];
export class Boat {
  constructor(id, spec, opts = {}) {
    this.id = id; this.spec = spec; this.polar = spec.polar || id;      // polar: whose polars she goes by (polars.js); her own, fitted out other than as standard (specs.js, `variants`)
    this.tune = spec.tune ? { ...TUNE, ...spec.tune } : TUNE;    // tune: constants fitted to this boat alone (tests/fit-polar.js)
    this.hull = opts.hull || buildHull(spec);
    this.wave = waveDrag(spec, this.hull);
    this.form = spec.mono ? this.tune.form : catForm(spec.lwl / Math.cbrt(spec.displacement / 1025 / 2));
    const H = this.hull, m = (this.mass = spec.displacement), L = spec.lwl;
    const n = H.sides.length;
    this.keelBuoy = RHO * G * H.keelVol;
    this.lcg = (H.volume * H.lcb + H.keelVol * spec.keel.s) / (H.volume + H.keelVol);
    // added mass of the water that has to move with the hulls
    let a22 = 0, a33 = 0, a22zz = 0, a33zz = 0, a33xx = 0;
    for (const q of H.stations) {
      const z = this.lcg - q.s, sway = RHO * (Math.PI / 2) * q.T * q.T * q.ds, heave = RHO * (Math.PI / 2) * q.b * q.b * q.ds * 0.9;
      if (q.ama) { a33xx += 0.5 * heave * q.x * q.x; continue; }      // a trimaran has one of her floats in the water at most
      a22 += sway; a33 += heave; a22zz += sway * z * z; a33zz += heave * z * z; a33xx += heave * (q.x * q.x + 0.1 * q.b * q.b);
    }
    this.a22 = a22; this._added = { a22, a33, a22zz, a33zz, a33xx };
    // the crew: the published displacement may already count some (spec.crewIn); the rest of it is the empty boat
    const cin = spec.crewIn || { n: 0, kg: 80 };
    this.empty = m - cin.n * cin.kg;
    this.crew = { n: cin.n, kg: cin.kg, at: opts.crewAt || 'middle', side: 1, x: 0, y: spec.kg, z: 0, s: this.lcg, along: null };
    this._mass();
    let kl = 0; for (const q of H.stations) if (!q.ama) kl += RHO * G * 2 * q.b * q.ds * (this.lcg - q.s) ** 2;
    this.trimBy = (kl * this.tune.squat) / (m * G);                   // moment that trims her by the stern, N m for each newton of wave drag
    const k = RHO * G * H.awp, mh = m + a33;
    this.heaveDamp = (2 * 0.32 * Math.sqrt(k * mh)) / H.awp;     // per m2 of waterplane
    this.maxRM = spec.mono ? null : (m * spec.hull.c + (spec.trapeze || 0) * cin.n * cin.kg) * G;         // all the weight on one hull, and the crew of a beach cat out on the trapeze
    this.pivot = spec.main.pivot ?? spec.main.neck[1];              // the mast the boom swings about: aft of the sail's tack on a lateen rig
    this.mast = { area: spec.mono ? spec.mastArea ?? 0.75 : 3.6, y: (spec.main.head[0] + spec.main.neck[0]) / 2, s: this.pivot };
    this.luff = spec.main.head[0] - spec.main.neck[0];
    this.foot = spec.main.neck[1] - spec.main.clew[1];
    this.battens = battensOf(spec); this.hold = battenHold(this.battens);
    this._w = { h: 0, hd: 0, u: 0, w: 0 }; this._s = { cl: 0, cd: 0, luff: 0, stall: 0, alpha: 0 }; this._f = { cl: 0, cd: 0, stall: 0 };
    this.wet = new Wet(this); this.tackle = new Tackle(this); this.drag = new Drag(this); this.damage = new Damage(this); this.weed = new Weed(this);
    this.reset();
  }

  _mass() {
    const S = this.spec, L = S.lwl, m = (this.mass = this.empty + this.crew.n * this.crew.kg), { a22, a33, a22zz, a33zz, a33xx } = this._added;
    const half = S.mono ? 1.1 : S.hull.c, roll = S.mono ? (S.fit?.roll ?? 0.95) : 0.85 * half, rig = S.main.head[0];
    this.M = [m * 1.0 + a22 + 0.05 * m, m + a33, m * 1.04];
    this.I = [m * (0.25 * L) ** 2 + a33zz, m * (0.25 * L) ** 2 + a22zz, m * roll * roll + a33xx + (this.damage?.mast ? 0.001 : 0.012) * m * (rig * 0.5) ** 2];      // without her mast she rolls quicker
  }

  /**
   * Who is aboard and where they sit. n people of kg each; at: 'windward' (on the windward rail, moving across when she tacks),
   * 'hike' (hiked out over the windward rail), 'middle' (in the cockpit on the centreline), 'leeward' (light air, to heel her), 'below'.
   * along: how far forward of the stern, as a share of the waterline's length (CREW), or null for the crew to choose, who go aft as her bow goes down.
   */
  setCrew({ n = this.crew.n, kg = this.crew.kg, at = this.crew.at, along = this.crew.along } = {}) {
    Object.assign(this.crew, { n: clamp(Math.round(n), 0, 12), kg: clamp(kg, 30, 150), at, along: along == null ? null : clamp(along, CREW.aft, CREW.fwd) });
    this._mass();
  }

  /** Where the crew's weight acts now, across (x, + starboard), up (y) from the waterline and aft (z) of her centre of gravity, in body axes. */
  _crewSpot(dt) {
    const S = this.spec, C = this.crew, o = this.out;
    // the windward side: across from the heel, or the side the wind comes from if she is upright
    const wind = Math.abs(o.heel || 0) > 2 ? -Math.sign(o.heel) : Math.sign(o.awa || 1);
    if (C.at === 'windward' || C.at === 'hike' || C.at === 'leeward') C.side += clamp((C.at === 'leeward' ? -wind : wind) - C.side, -dt / 2.5, dt / 2.5);   // a few seconds to cross the boat
    const rail = (S.mono ? S.rail ?? lerp(S.hull.deckHalf, S.lwl * 0.42) : S.hull.c + 0.6) - 0.15, deck = S.hull.deck;
    const want = { windward: [rail * C.side, deck + 0.35], hike: [(rail + (S.lwl < 7 ? 0.55 : 0.3)) * C.side, deck + 0.2], leeward: [rail * C.side * 0.8, deck + 0.35], middle: S.trapeze ? [S.trapeze * wind * clamp(this.press * 1.5 - 0.2, 0, 1), deck + 0.4] : [0, S.kg], below: [0, Math.max(-0.2, deck - 1.6)] }[C.at] || [0, S.kg];
    const k = Math.min(1, dt * (S.trapeze ? 5 : 1.5)); C.x += (want[0] - C.x) * k; C.y += (want[1] - C.y) * k;
    // Fore and aft. A crew counted in her published weight sit, in the middle, where it puts them: at her centre of gravity. When the sails press her
    // bow down for more than a wave or two they move aft; those below stay where they are.
    this.dive += (clamp(-(o.pitch || 0), -8, 8) - this.dive) * Math.min(1, dt / 4);
    const L = S.lwl, seat = C.at === 'below' ? CREW.rail * L : !S.crewIn ? CREW.cockpit * L : C.at === 'middle' ? this.lcg : CREW.rail * L, go = C.at === 'below' ? 0 : clamp((this.dive - 0.2) / 1.5, 0, 1);
    const s = C.along != null ? C.along * L : seat + (Math.min(seat, CREW.back * L) - seat) * go; C.z += (this.lcg - s - C.z) * k; C.s = this.lcg - C.z;
  }

  reset({ x = 0, z = 0, heading = 60, speed = 1.5 } = {}) {
    this.p = [x, this.spec.kg, z];
    const a = (-heading * DEG) / 2;
    this.q = [0, Math.sin(a), 0, Math.cos(a)];
    this.v = [0, 0, -speed]; this.w = [0, 0, 0]; this.run = Math.max(0, speed); this.dive = this.lies = this.squat = 0;
    this.wheel = 0; this.rudder = 0; this.rudders = [1, 1];      // rudders: how much of each blade is left, port and starboard (a lone one is the first); see the orcas in hazards.js
    this.carMax = this.spec.mono ? 12 : 28;                           // boom angle the traveller can reach with the sheet hard in
    this.boom = 0; this.jib = 0;                                 // degrees off the centreline, + to starboard
    this.c = {                                                   // the controls
      mainUp: 1, trysail: false, reef: 0, headsail: 0, furl: 1,  // furl: 1 = all out; trysail: hoist that in the mainsail's place
      mainSheet: 30, jibSheet: 20, flat: 1, outhaul: 0, backstay: 0, cunningham: 0, vang: 0.4, car: 30, lead: 0,   // sail controls: see shapeOf in aero.js
      pole: 30, poleUp: 0.5,                                     // symmetric spinnaker: the guy, as the pole's angle from dead ahead, and the topping lift (0.5 = clews level)
      whisker: null,                                             // whisker pole: true out, false stowed, null as the crew thinks best
      boards: [1, 1], throttle: [0, 0],   // boards wanted, port and starboard: 1 = right down, 0 = up
      autoTrim: true, helm: 'hand', target: heading,             // helm: hand | heading | wind
    };
    this.unfurled = 1; this.hoisted = 1; this.tryUp = 0; this.tryAng = 0; this.reefNow = 1; this.boards = [1, 1];   // where the boards are now
    this.pole = 30; this.poleSide = 0;                           // where the pole is: degrees from dead ahead, and its side (-1 port .. 1 starboard; in between while it is gybed)
    this.whisker = { out: 0, side: 0 }; this.wing = 0;           // the whisker pole: 0 stowed .. 1 rigged, and the side it is on; wing: the side it holds the headsail on, 0 if it does not
    this.capsized = false; this.aground = false; this.touch = { t: 0, since: 99, hit: null }; this.load = 0; this.auto = { reefT: 0, i: 0 }; this.press = 0.5; this.strain = 0.6;
    this.vent = [0, 0]; this._hd = null; this.dipped = [1, 1]; this.wild = null; this.wildT = 0; this.calmT = 0; this.broaches = 0; this.boomWet = 0;      // rudder sucking air, 0..1 each, and how much of each blade's span is in the water; out of control: see _control
    this.sails = { main: { side: -1, luff: 0, stall: 0, cl: 0, flow: { a: null, sep: 0 } }, jib: { side: -1, luff: 0, stall: 0, cl: 0, flow: { a: null, sep: 0 } } };
    this.flow = { keel: [{ a: null, sep: 0 }, { a: null, sep: 0 }], rudder: [{ a: null, sep: 0 }, { a: null, sep: 0 }] };      // what the air and the water have settled to, on each sail and foil: flowLag in aero.js
    this._rot(); this.out = {}; this.wet.reset(); this.tackle.reset(); this.drag.reset(); this.damage.reset(); this.weed.reset(); this._mass();
    this._instruments([0, 0, 0], { u: 0, w: 0 }, 0);
  }

  _rot() {
    const [x, y, z, w] = this.q;
    this.R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
  }
  toWorld(x, y, z) { const R = this.R; return [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z]; }
  toBody(x, y, z) { const R = this.R; return [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z]; }

  /** World position of the model's origin (stern, centreline, waterline). */
  origin() { const d = this.toWorld(0, -this.spec.kg, this.lcg); return [this.p[0] + d[0], this.p[1] + d[1], this.p[2] + d[2]]; }
  get heading() { return ((Math.atan2(-this.R[2], this.R[8]) / DEG) % 360 + 360) % 360; }

  _apply(F, T, fx, fy, fz, x, y, z) { // force at a body point measured from the centre of gravity
    F[0] += fx; F[1] += fy; F[2] += fz;
    T[0] += y * fz - z * fy; T[1] += z * fx - x * fz; T[2] += x * fy - y * fx;
  }

  /** The corner of a symmetric spinnaker held to windward, as boat coordinates [t, y, s]: the end of the pole, or on a catamaran the tack line between her bows. */
  poleEnd(J) {
    const P = J.pole, a = this.pole * DEG, y = J.tack[0] + (this.c.poleUp - 0.5) * 0.2 * J.foot;
    if (P.beam) return [this.poleSide * P.beam * Math.min(1, this.pole / P.max), y, J.tack[1]];
    const x = this.poleSide * P.len * Math.sin(a); return [x, y - (1 - Math.abs(this.poleSide)) * 0.2 * P.len, P.s + Math.sqrt(P.len * P.len - x * x)];      // dipped under the forestay in a gybe
  }

  /** Can a whisker pole hold headsail J out to windward? Only monohulls carry one. Everything to do with the pole asks here. */
  takesPole(J) { return !!J && !!this.spec.mono && canPole(J.kind); }
  /** Where a whisker pole would hold the clew of headsail J with the sail at `angle` degrees: the foot on the mast and the end, as [t, y, s]. It slides in and out to suit. */
  whiskerAt(J, angle, side = this.whisker.side) {
    const M = this.spec.main, a = angle * DEG, foot = (J.tack[1] - J.clew[1]) * Math.sqrt(clamp(this.unfurled, 0, 1));
    return [[0, Math.min(M.neck[0] + 0.1, J.clew[0] + 0.9), M.neck[1] + 0.15], [side * Math.sin(a) * foot, J.clew[0], J.tack[1] - Math.cos(a) * foot]];
  }
  /** The closest (degrees) a poled-out headsail can be sheeted before its pole meets the shrouds. */
  whiskerMin(J) {
    const max = (this.spec.whiskerMax ?? this.spec.poleMax ?? 75) * DEG;
    for (let a = 45; a < 95; a++) { const [m, e] = this.whiskerAt(J, a, 1); if (Math.atan2(e[0], e[2] - m[2]) <= max) return a; } return 95;
  }
  /** The crew rig the pole, or take it down: to windward, across from the boom. Changing sides means down and up again. */
  _whisker(dt, J) {
    const P = this.whisker, c = this.c, a = this.sails.jib.awa ?? Math.abs(this.out.awa || 0), can = this.takesPole(J) && this.unfurled > 0.3 && this.hoisted > 0.3;
    const run = this.auto.run = can && (a > 152 || (this.auto.on && a > 140)) ? Math.min(6, (this.auto.run || 0) + dt) : Math.max(0, (this.auto.run || 0) - 2 * dt);      // steady on a run for a while before it is worth it
    this.auto.on = run > (this.auto.on ? 0 : 5) && !this.wild;
    const want = can && (c.whisker ?? this.auto.on) && Math.abs(this.boom) > 15 ? -Math.sign(this.boom) : 0;
    if (P.out === 0) P.side = want; P.out = clamp(P.out + (want && want === P.side ? dt / 7 : -dt / 4), 0, 1);
    this.wing = P.out > 0.6 ? P.side : 0;
  }

  /** Depth of one keel or board below the waterline now. i: 0 port (or the only one), 1 starboard. */
  draft(i) { const K = this.spec.keel; return K.draftUp ? K.draftUp + (K.draft - K.draftUp) * this.boards[i] : K.draft; }
  get draftNow() { return Math.max(this.draft(0), this.spec.mono ? 0 : this.draft(1)); }

  /** wash: the waves of other boats' wakes under her (wake.js), which only she feels: they are worked out for where she is. */
  step(dt, wx) { wx.wash = this.wash || null; this._step(dt, wx); wx.wash = null; }
  _step(dt, wx) {
    const S = this.spec, H = this.hull, c = this.c, kg = S.kg, v = this.v, w = this.w, R = this.R, F = [0, 0, 0], T = [0, 0, 0];
    const ux = R[3], uy = R[4], uz = R[5];                       // world "up" seen from the boat
    this._crew(dt);

    // the boat's own weight at her centre of gravity, the crew's where they sit
    const mc = this.crew.n * this.crew.kg, mg = (this.mass - mc) * G, cg = mc * G;
    F[0] -= mg * ux; F[1] -= mg * uy; F[2] -= mg * uz;
    if (mc > 0) { this._crewSpot(dt); this._apply(F, T, -cg * ux, -cg * uy, -cg * uz, this.crew.x, this.crew.y - kg, this.crew.z); }

    // ---------------------------------------------------------------- hulls
    const float = [0, 0];                                         // how much of each of a trimaran's floats is under water, m3
    const side = {}; for (const sd of H.sides) side[sd] = { vol: 0, n: 0, u: 0, w: 0, wy: 0 };
    let ua = 0, wa = 0, ha = 0, hz = 0, hx = 0, sz = 0, szz = 0, sxx = 0;      // ha: how fast the water under her is rising. hz, hx: how much faster towards her stern, and to starboard
    // What a head sea costs her is already in `chop`, so a sea pushes her by its slope only as far as she is not meeting it.
    // Each wave is judged by its own direction (weather.js): in crossing seas one may be dead ahead while the main sea is abeam.
    // Anything else that tilts the water (hazards.js) goes by the main sea, as does a sea that cannot tell its waves apart.
    const slope = wx.waveFrom == null ? 0 : this.tune.slope * clamp((0.35 - Math.cos((this.heading - wx.waveFrom) * DEG)) / 0.7, 0, 1), bow = Math.hypot(R[2], R[8]) || 1, bx = -R[2] / bow, bz = -R[8] / bow;
    // Running at a steady trim she neither rises nor falls, so that is no heaving. But her drag is given at her own running trim (squat, below):
    // pressed bow-down of that, or sat down on her stern by her crew, she ploughs and is slowed.
    const sunk = v[2] * (Math.sin(this.lies) + Math.sin(Math.abs(this.lies - this.squat)));
    for (const q of H.stations) {
      const z = this.lcg - q.s, o = this.toWorld(q.x, -kg, z);
      const wt = wx.water(this.p[0] + o[0], this.p[2] + o[2], this._w, bx, bz), g = side[q.side];
      g.n++; g.u += wt.u; g.w += wt.w; ua += wt.u; wa += wt.w; ha += wt.hd; hz += z * wt.hd; hx += q.x * wt.hd; sz += z; szz += z * z; sxx += q.x * q.x;
      const d0 = this.p[1] + o[1] - wt.h;                        // height of the section's origin above the water
      // clip the section at the water surface: height(x, y) = d0 + ux (x - q.x) + uy y
      let area = 0, cx = 0, cy = 0, lo = 1e9; const P = q.poly, n = P.length;
      let px = P[n - 1][0], py = P[n - 1][1], ph = d0 + ux * (px - q.x) + uy * py, fx0 = 0, fy0 = 0, lx = 0, ly = 0, have = false;
      const add = (x, y) => { if (have) { const k = lx * y - x * ly; area += k; cx += (lx + x) * k; cy += (ly + y) * k; } else { fx0 = x; fy0 = y; have = true; } lx = x; ly = y; };
      for (let i = 0; i < n; i++) {
        const x = P[i][0], y = P[i][1], h = d0 + ux * (x - q.x) + uy * y;
        if ((h < 0) !== (ph < 0)) { const t = ph / (ph - h); add(px + (x - px) * t, py + (y - py) * t); }
        if (h < 0) add(x, y);
        px = x; py = y; ph = h; if (h < lo) lo = h;
      }
      g.wy += uy > 0.2 ? -d0 / uy : -d0;
      if (!have) continue;
      add(fx0, fy0);
      const A = Math.abs(area) / 2; if (A < 1e-6) continue;
      cx /= 3 * area; cy /= 3 * area;
      const V = A * q.ds, B = RHO * G * V; g.vol += V; if (q.ama) float[q.x > 0 ? 1 : 0] += V;
      // pressure pushes square to the water's surface, not straight up: she runs down the face of a sea, and one that takes her quarter slews her
      const own = wx.waveFrom != null && wt.px != null, tx = own ? wt.px * this.tune.slope + (wt.sx - wt.qx) * slope : wt.sx * slope, tz = own ? wt.pz * this.tune.slope + (wt.sz - wt.qz) * slope : wt.sz * slope;
      const push = tx || tz ? this.toBody(-tx, 0, -tz) : FLAT;
      this._apply(F, T, B * (ux + push[0]), B * (uy + push[1]), B * (uz + push[2]), cx, cy - kg, z);
      // waves made by heaving, pitching and rolling
      const vy = v[1] + w[2] * q.x - w[0] * z, rel = vy - wt.hd - sunk, wet = Math.min(1, -lo / q.T);
      const D = -(this.heaveDamp * rel + 0.5 * RHO * 0.8 * Math.abs(rel) * rel) * 2 * q.b * q.ds * wet;
      this._apply(F, T, 0, D, D * uz, q.x, -q.T * 0.5 - kg, z);      // upright fore and aft: square to the deck, a pitching boat would row herself to windward
      // cross flow
      const wb = this.toBody(wt.u, 0, wt.w), vx = v[0] + w[1] * z - w[2] * (-q.T * 0.5 - kg) - wb[0] * 0.8, depth = Math.min(-lo, q.T * 2.5);
      this._apply(F, T, -0.5 * RHO * 0.65 * depth * q.ds * Math.abs(vx) * vx, 0, 0, q.x, -depth * 0.45 - kg, z);
    }
    this._apply(F, T, this.keelBuoy * ux, this.keelBuoy * uy, this.keelBuoy * uz, 0, -0.7 * S.keel.draft - kg, this.lcg - S.keel.s);
    const nst = H.stations.length; ua /= nst; wa /= nst; ha /= nst; hz = (hz - sz * ha) / Math.max(1e-6, szz - (sz * sz) / nst); hx = sxx > 1e-6 ? hx / sxx : 0;
    const wb = this.toBody(ua * 0.8, 0, wa * 0.8), U = -(v[2] - wb[2]), lat = v[0] - wb[0];

    // drag of each hull, with the weight it is carrying
    const Cf = (S.mono ? frictionORC : friction)(U, S.lwl) * this.tune.rough * this.form, Rw = (lookup(this.wave, U) * this.tune.wave) / H.sides.length;
    let chop = 0;                                                 // each sea that is running slows her; long swells hardly do
    (wx.seas || []).forEach((sea, i) => {
      const hs = Math.min(sea.hs, 0.09 * S.lwl), into = clamp(0.35 + 0.65 * Math.cos(wrap(this.heading - sea.from) * DEG), 0.12, 1); // head seas stop a boat, following seas do not
      chop += hs * hs * into * (i || wx.picked ? Math.min(1, (2.5 * S.lwl) / sea.len) ** 2 : 1);      // a sea of the visitor's choosing (Weather.setWaves) may be a long swell too
    });
    chop *= RHO * G * ((2 * H.bMax) ** 2 / S.lwl) * this.tune.chop * (0.6 + 0.4 * clamp(U / 3, 0, 1));
    for (const sd of H.sides) {
      const g = side[sd], f = g.vol / H.hullVol;
      const drag = 0.5 * RHO * Cf * (H.wetted / H.sides.length) * Math.pow(f, 0.6) * U * Math.abs(U)
        + Math.sign(U) * Rw * Math.pow(f, 1.7) + (Math.sign(U) * chop * Math.min(1, f) * Math.min(1, Math.abs(U)));
      this._apply(F, T, 0, 0, drag, sd * S.hull.c, -0.4 * H.tMax - kg, 0);
    }
    // the skin of a trimaran's floats: about 2.6 sqrt(V L) of it is wet on a slender hull; out there it also turns her away from the wind
    if (S.hull.amas) for (const i of [0, 1]) this._apply(F, T, 0, 0, 0.5 * RHO * Cf * 2.6 * Math.sqrt(float[i] * S.lwl) * U * Math.abs(U), (i ? 1 : -1) * S.hull.amas.x, -kg, 0);
    // Her own wave: as she nears hull speed her stern settles into its hollow and her bow rises (squat), as if she were climbing it. Wave drag is
    // mostly the weight of her on that slope, so it gives the angle. Without this the sails' pull, high up, trims every boat bow-down.
    this.lies += (Math.asin(clamp(-R[5], -1, 1)) - this.lies) * Math.min(1, dt / 3);
    this.run += (Math.max(0, U) - this.run) * Math.min(1, dt); const climb = lookup(this.wave, this.run); this.squat = (this.tune.squat * climb) / (this.mass * G);
    const up = this.trimBy * climb * clamp(uy, 0, 1) * clamp(H.sides.reduce((a, sd) => a + side[sd].vol, 0) / H.volume, 0, 1), athwart = this.toBody(R[8] / bow, 0, -R[2] / bow);
    for (let i = 0; i < 3; i++) T[i] += up * athwart[i];          // about a level line across her: about her tilted deck's, it would turn her off the wind when she heels
    T[1] += 0.4 * this.a22 * U * lat;                             // Munk moment: a hull moving at an angle tries to turn further
    if (S.mono && !S.hull.amas) T[1] -= 0.5 * RHO * U * Math.abs(U) * S.lwl * S.lwl * H.tMax * 0.015 * ux * (1 + this.tune.lopsided * Math.max(0, Math.abs(ux) - 0.4));   // heeled, a beamy hull is lopsided and steers itself to windward

    // ---------------------------------------------------------------- keels, boards, rudders
    const K = S.keel, slow = S.mono ? 2 : 1;                     // the Monohull 25's keel is winched up by hand
    for (const i of [0, 1]) this.boards[i] += clamp(c.boards[i] - this.boards[i], -dt / (10 * slow), dt / (6 * slow));
    let keelSide = 0;
    // x0: how far off the centreline its head is. cant: how far its foot is splayed outboard (radians), as the two rudders of a beamy
    // monohull are, so that the leeward one stands upright and stays under when she heels while the windward one lifts clear.
    const fin = (sd, draft, chord, s, extra, wash, rud = -1, x0 = sd * S.hull.c, cant = 0) => {
      const g = side[sd], sn = Math.sin(cant) * Math.sign(x0), cs = Math.cos(cant); let deep = g.wy / g.n;
      if (rud >= 0) { // how deep the water stands over the rudder itself: less when her stern lifts, or heel rolls it out, or in the hollow of her own wave
        const o = this.toWorld(x0, -kg, this.lcg - s); deep = (wx.water(this.p[0] + o[0], this.p[2] + o[2], this._w).h - Math.sin(this.squat) * (this.lcg - s) - this.p[1] - o[1]) / Math.max(0.2, Math.abs(cs * uy - sn * ux));
      }
      const wet = clamp(draft + deep, 0, draft + 0.4); if (rud >= 0) this.dipped[rud] = wet / draft; if (wet < 0.03) { if (rud >= 0) this.vent[rud] = 1; return 0; }
      const mid = draft - wet * 0.5, x = x0 + sn * mid, y = -cs * mid - kg, z = this.lcg - s, A = wet * chord * (rud >= 0 ? this.rudders[rud] : 1);
      const fw = this.toBody((g.u / g.n) * 0.7, 0, (g.w / g.n) * 0.7);
      const vx = cs * (v[0] + w[1] * z - w[2] * y - fw[0]) + (sn && sn * (v[1] + w[2] * x - w[0] * z)), vz = v[2] + w[0] * y - w[1] * x - fw[2], V2 = vx * vx + vz * vz, V = Math.sqrt(V2);   // vx: across the blade
      if (V < 0.02) return 0;
      const a = Math.atan2(vx, Math.abs(vz)) * wash + extra * (vz < 0 ? 1 : -1);
      const k = foil(a, ((2 * wet) / chord) * ((rud < 0 && K.plate) || 1), this._f, rud >= 0 ? this.flow.rudder[rud] : this.flow.keel[sd > 0 ? 1 : 0], (Math.max(V, 1) * dt) / chord);   // a helm thrown about gets ahead of the water
      const weed = rud >= 0 ? this.weed.rudder[rud] : this.weed.keel[sd > 0 ? 1 : 0]; if (weed) this.weed.spoil(k, weed, wet, A);
      if (rud >= 0) k.cl *= 1 - this.tune.air * this._air(dt, rud, Math.abs(a), k.stall, 1 - wet / draft, V);
      const q = 0.5 * RHO * V2 * A, dx = vx / V, dz = vz / V, sg = vz < 0 ? 1 : -1;
      const fx = q * (k.cl * dz * sg - k.cd * dx), fz = q * (-k.cl * dx * sg - k.cd * dz);
      this._apply(F, T, fx * cs, fx * sn, fz, x, y, z);
      return fx * cs;
    };
    const rate = 40 * DEG * dt, want = clamp(this.wheel, -1, 1) * 35 * DEG, twin = S.mono && S.rudder.twin;
    this.rudder += clamp(want - this.rudder, -rate, rate);
    let rudderSide = 0;
    for (const sd of H.sides) {
      keelSide += fin(sd, this.draft(sd > 0 ? 1 : 0), K.chord, K.s, 0, 1);
      if (!twin) rudderSide += fin(sd, S.rudder.draft, S.rudder.chord, S.rudder.s, this.rudder, 0.45, sd > 0 ? 1 : 0);  // the keel ahead bends the flow
      else for (const e of [-1, 1]) rudderSide += fin(sd, S.rudder.draft, S.rudder.chord, S.rudder.s, this.rudder, 0.6, e > 0 ? 1 : 0, e * twin.x, twin.cant * DEG);   // out on the quarters, less of it (est)
    }

    // ---------------------------------------------------------------- engines
    const E = S.engine;
    for (let i = 0; i < E.n; i++) {
      const th = this.damage.fouled ? 0 : c.throttle[i], x = E.n === 1 ? 0 : (i ? 1 : -1) * E.sep;
      const most = Math.min(E.kw * 135, (E.kw * 1000 * 0.52) / Math.max(0.5, Math.abs(U)));
      const push = th * Math.abs(th) * most * (th < 0 ? 0.5 : 1) * this.weed.thrust(i), dragP = 0.5 * RHO * this.tune.props * U * Math.abs(U) * (S.mono ? 0 : 1);
      this._apply(F, T, 0, 0, -push + dragP, x, -0.5 - kg, this.lcg - (S.mono ? -0.3 : 2.2));
    }

    // ---------------------------------------------------------------- wind on sails, mast and hull
    const aw = this._sails(dt, wx, F, T, uy);
    this._dip(F, T, wx); this.damage.push(F, T);

    // ---------------------------------------------------------------- water aboard
    this.wet.step(dt, wx); for (let i = 0; i < 3; i++) { F[i] += this.wet.F[i]; T[i] += this.wet.F[i + 3]; }

    // ---------------------------------------------------------------- anchor or mooring
    this.tackle.step(dt, wx, F, T); this.drag.step(dt, wx, F, T);
    wx.odd?.push(dt, this, F, T);                                // and what else has hold of her: hazards.js

    // all the speeds here are through the water; the current carries boat and water along together
    const flow = wx.flow || [0, 0];

    // ---------------------------------------------------------------- the bottom
    // keels, rudders and the ends of the hulls rest on the ground when the water is too thin; wx.bed gives its height against the sea's surface.
    // Each pushes back square to the slope it meets, where it meets it: a bank lifts her, the side of a coral head stops that keel or rudder
    // and slews her round it, or shoulders her off if it was a glancing blow.
    const touch = this.touch; touch.t = Math.max(0, touch.t - dt); touch.since += dt;
    if (wx.bed && wx.bed(this.p[0], this.p[2]) > -(this.draftNow + 6)) {
      const fb = this.toBody(flow[0], 0, flow[1]), n = H.sides.length, share = n * 2, k0 = (this.mass * G) / 0.12 / share, damp0 = 0.8 * Math.sqrt((k0 * this.mass) / share);
      /** part: the share of one point's stiffness; plough: of the drag of what is dug in. */
      const rest = (x, y, s, what, sd, part = 1, plough = 0.4) => {
        const z = this.lcg - s, o = this.toWorld(x, y - kg, z), X = this.p[0] + o[0], Z = this.p[2] + o[2], deep = wx.bed(X, Z) - this.p[1] - o[1]; if (deep <= 0) return;
        const e = 0.15, sx = (wx.bed(X + e, Z) - wx.bed(X - e, Z)) / (2 * e), sz = (wx.bed(X, Z + e) - wx.bed(X, Z - e)) / (2 * e), l = Math.hypot(sx, 1, sz), u = this.toBody(-sx / l, 1 / l, -sz / l), pen = Math.min(0.3, deep / l), k = k0 * part, damp = damp0 * part;
        const vx = v[0] + w[1] * z - w[2] * (y - kg), vy = v[1] + w[2] * x - w[0] * z, vz = v[2] + w[0] * (y - kg) - w[1] * x, gx = vx + fb[0], gz = vz + fb[2], N = Math.max(0, k * pen - damp * (gx * u[0] + vy * u[1] + gz * u[2]));
        const speed = Math.hypot(gx, gz), rub = (0.3 * N) / Math.max(0.3, speed) + ((0.3 * this.mass * plough * part) / n) * Math.min(1, pen / 0.1);
        this._apply(F, T, N * u[0] - rub * gx, N * u[1], N * u[2] - rub * gz, x, y - kg, z);
        if (touch.since > 5 && speed > 0.3) touch.hit = { what: n > 1 && sd ? `${sd > 0 ? 'starboard' : 'port'} ${what}` : what, at: [X, Z], speed }; touch.t = 1; touch.since = 0;
      };
      const K = S.keel, fin = K.kind === 'board' ? 'daggerboard' : 'keel';
      for (const sd of H.sides) {
        const x = sd * S.hull.c, i = sd > 0 ? 1 : 0; for (const e of [-0.45, 0.45]) rest(x, -this.draft(i), K.s + e * K.chord, fin, sd, 0.5, 1);      // both ends of its foot
        const two = S.mono && S.rudder.twin; if (!two) rest(x, -S.rudder.draft, S.rudder.s, 'rudder', sd); else for (const e of [-1, 1]) rest(e * (two.x + Math.sin(two.cant * DEG) * S.rudder.draft), -Math.cos(two.cant * DEG) * S.rudder.draft, S.rudder.s, e > 0 ? 'starboard rudder' : 'port rudder', 0, 0.03);   // spade rudders out on the quarters are no legs: they give before they carry her
        for (const s of [0.1, 0.5, 0.88]) rest(x, -H.tMax * (s === 0.5 ? 1 : 0.6), s * S.lwl, 'hull', sd);
      }
      if (S.mono) for (const e of [-1, 1]) for (const s of [0.3, 0.65]) rest(e * H.bMax * 0.85, 0, s * S.lwl, 'hull', 0);   // she lies over on her bilge
    }

    // ---------------------------------------------------------------- motion
    const m = this.mass, M = this.M.map((x) => x + this.wet.kg);
    T[0] -= w[0] * this.I[0] * 0.12; T[1] -= w[1] * this.I[1] * 0.08; T[2] -= w[2] * this.I[2] * (S.mono ? 0.3 : 0.12);
    // The water she carries with her (M is more than m, several times over in heave) is water under a level
    // surface: it is carried up and down, athwart and fore and aft of her heading, not of her deck. Taken along
    // her deck, a sea lifting her bow-up would shove her astern, and heeled, sideways. And it is the sea's water:
    // as a wave lifts it, it lifts her. Left out, she is four times too heavy to follow a short sea and leaps off it.
    // The same in pitch, and in roll for two hulls: a wave's face turns the water she carries, and her with it.
    const was = this._hd || (this._hd = [ha, hz, hx]), lift = (M[1] - m - this.wet.kg) * clamp((ha - was[0]) / dt, -6, 6);
    T[0] -= this._added.a33zz * clamp((hz - was[1]) / dt, -3, 3); T[2] += this._added.a33xx * clamp((hx - was[2]) / dt, -3, 3);
    was[0] = ha; was[1] = hz; was[2] = hx;
    const gx = w[1] * v[2] - w[2] * v[1], gy = w[2] * v[0] - w[0] * v[2], gz = w[0] * v[1] - w[1] * v[0], lvl = Math.hypot(R[2], R[8]);
    if (lvl > 0.3) {
      const ex = R[8] / lvl, ez = -R[2] / lvl, yaw = R[3] * w[0] + R[4] * w[1] + R[5] * w[2];        // level axes: athwart (ex, 0, ez), up, aft (-ez, 0, ex)
      const fw = this.toWorld(F[0], F[1], F[2]), vw = this.toWorld(v[0], v[1], v[2]), va = ex * vw[0] + ez * vw[2], vf = ex * vw[2] - ez * vw[0];
      const aa = (ex * fw[0] + ez * fw[2]) / M[0] + (1 - m / M[0]) * yaw * vf, af = (ex * fw[2] - ez * fw[0]) / M[2] - (1 - m / M[2]) * yaw * va;
      const a = this.toBody(ex * aa - ez * af, (fw[1] + lift) / M[1], ez * aa + ex * af);
      v[0] += (a[0] - gx) * dt; v[1] += (a[1] - gy) * dt; v[2] += (a[2] - gz) * dt;
    } else { v[0] += ((F[0] - m * gx) / M[0]) * dt; v[1] += ((F[1] - m * gy) / M[1]) * dt; v[2] += ((F[2] - m * gz) / M[2]) * dt; }      // stood on end, there is no heading to take them from
    for (let i = 0; i < 3; i++) w[i] += (T[i] / this.I[i]) * dt;
    v[0] = clamp(v[0], -12, 12); v[1] = clamp(v[1], -12, 12); v[2] = clamp(v[2], -30, 30); for (let i = 0; i < 3; i++) w[i] = clamp(w[i], -5, 5);      // far beyond sailing. Thrown about faster, as hazards.js can, a light boat's drag would overshoot within a step and grow without end
    const d = this.toWorld(v[0], v[1], v[2]); for (let i = 0; i < 3; i++) this.p[i] += d[i] * dt; this.p[0] += flow[0] * dt; this.p[2] += flow[1] * dt;
    const [x, y, z, s] = this.q, h = dt / 2, q = this.q;
    q[0] += h * (s * w[0] + y * w[2] - z * w[1]); q[1] += h * (s * w[1] + z * w[0] - x * w[2]);
    q[2] += h * (s * w[2] + x * w[1] - y * w[0]); q[3] += h * (-x * w[0] - y * w[1] - z * w[2]);
    const l = Math.hypot(q[0], q[1], q[2], q[3]); for (let i = 0; i < 4; i++) q[i] /= l;
    this._rot();
    if (S.mono && !S.unballasted) this.capsized = this.R[4] < -0.5; else if (this.R[4] < 0.1) this.capsized = true;          // a keelboat laid flat comes back; a catamaran or a dinghy on her side does not

    this.side = side;
    this.forces = { keelSide, rudderSide, side: aw.fx, drive: -aw.fz };
    if (!S.mono) this.load = 1 - Math.min(side[-1].vol, side[1].vol) / H.hullVol;   // 0 = level, 1 = a hull clear of the water
    this._instruments(wx.wind(this.p[0], this.p[2], 10, [0, 0, 0]), { u: ua, w: wa }, lat, U, flow);
    this._control(dt); this.damage.step(dt); this.weed.step(dt);
  }

  /**
   * Air on rudder i, 0..1. A loaded rudder sucks air down from the surface once its top is near it: the more of it is out of
   * the water (bare: share of its span), the smaller the angle at which it lets go. It takes hold again only when the angle is taken off.
   */
  _air(dt, i, a, stall, bare, V) {
    const let_go = 0.5 - 0.9 * clamp(bare, 0, 1), on = bare > 0.12 && V > 1.5 && a > Math.max(0.05, let_go), off = bare <= 0.08 || V < 1 || a < 0.45 * Math.max(0.1, let_go);
    const v = this.vent[i]; this.vent[i] = clamp(v + (on ? dt / 0.3 : off ? -dt / 0.7 : 0), 0, 1);
    this._hold = Math.min(1, 1 - Math.max(this.vent[i] * this.tune.air, stall * 0.6)) * clamp(1 - bare, 0, 1); (this._holds ||= [1, 1])[i] = this._hold;
    return this.vent[i];
  }

  /** The end of the boom and the masthead in the water: they drag, and the boom cannot be let out against it. */
  _dip(F, T, wx) {
    const S = this.spec, M = S.main, v = this.v, w = this.w, kg = S.kg; this.boomWet = 0;
    const drag = (x, y, s, area) => {
      const z = this.lcg - s, o = this.toWorld(x, y - kg, z), wt = wx.water(this.p[0] + o[0], this.p[2] + o[2], this._w), deep = wt.h - this.p[1] - o[1]; if (deep <= 0) return 0;
      const wb = this.toBody(wt.u, wt.hd, wt.w), vx = v[0] + w[1] * z - w[2] * (y - kg) - wb[0], vy = v[1] + w[2] * x - w[0] * z - wb[1], vz = v[2] + w[0] * (y - kg) - w[1] * x - wb[2], V = Math.hypot(vx, vy, vz);
      const k = Math.min(0.5 * RHO * area * Math.min(1, deep / 0.5) * V, this.mass * 0.6); this._apply(F, T, -k * vx, -k * vy, -k * vz, x, y - kg, z); return Math.min(1, deep / 0.3);
    };
    if (Math.abs(this.out.heel || 0) < 15 || this.hoisted < 0.05) return;
    const a = this.boom * DEG, E = this.pivot - M.clew[1];
    this.boomWet = drag(Math.sin(a) * E, M.clew[0], this.pivot - Math.cos(a) * E, 0.035 * E);
    if (this.R[4] < 0.45) for (const f of [0.6, 1]) drag(0, M.neck[0] + this.luff * f, M.neck[1], 0.02 * M.area);
  }

  /** Is she still under control? wild: null, 'broach' (rounding up, the helm hard against it), or 'flat' (laid over). */
  _control(dt) {
    const o = this.out, S = this.spec, lee = Math.abs(o.heel), up = Math.sign(o.twa) * o.rate, against = -this.rudder * Math.sign(o.twa) / (35 * DEG);   // up: turning towards the wind, deg/s; against: helm held to stop it, 1 = hard over
    o.grip = Math.max(...this.rudderSides.map((sd) => (this._holds || [1, 1])[sd > 0 ? 1 : 0]));
    const going = Math.abs(o.twa) > 70 && Math.abs(o.twa) < 175 && this.v[2] < -1.5, lost = going && up > 3 && against > (o.grip < 0.55 ? 0.3 : 0.85) && (!S.mono || lee > 15);
    this.wildT = lost ? this.wildT + dt : 0;
    if (!this.wild && this.wildT > 0.4) { this.wild = 'broach'; this.broaches++; this.calmT = 0; }
    if (S.mono && lee > 60) { if (!this.wild) this.broaches++; this.wild = 'flat'; }
    if (this.wild) { this.calmT = (o.grip > 0.75 || against < 0.5) && lee < (S.mono ? 25 : 12) && Math.abs(o.rate) < 5 ? this.calmT + dt : 0; if (this.wild === 'flat' && lee < 50) this.wild = 'broach'; if (this.calmT > 1.5) this.wild = null; }
  }

  _sails(dt, wx, F, T, uy) {
    const S = this.spec, c = this.c, v = this.v, w = this.w, kg = S.kg, tot = { fx: 0, fz: 0 };
    const air = (x, y, z) => { // apparent wind, boat axes, at a point measured from the centre of gravity
      const o = this.toWorld(x, y, z), a = wx.wind(this.p[0] + o[0], this.p[2] + o[2], Math.max(0.5, this.p[1] + o[1]), [0, 0, 0]), b = this.toBody(a[0], a[1], a[2]);
      return [b[0] - (v[0] + w[1] * z - w[2] * y), b[2] - (v[2] + w[0] * y - w[1] * x)];
    };
    const D = this.damage, jury = D.jury > 0.05, J = jury ? D.jurySail : S.headsails[c.headsail], Y = c.trysail && S.trysail, storm = J?.kind === 'storm';      // a storm jib is hanked on: it goes up whole, or comes down
    this.unfurled += clamp((!J ? 0 : storm ? (c.furl > 0 ? 1 : 0) : c.furl) - this.unfurled, -dt / 7, dt / 5); this.hoisted += clamp((Y || this.tryUp > 0.05 ? 0 : c.mainUp) - this.hoisted, -dt / 8, dt / 12); this.tryUp += clamp((Y && this.hoisted < 0.05 ? c.mainUp : 0) - this.tryUp, -dt / 8, dt / 12);
    this.reefNow += clamp(REEFS[c.reef] - this.reefNow, -dt / 25, dt / 25);

    const parts = [], shape = (this.shape = shapeOf(c));
    this._whisker(dt, jury || D.mast ? null : J);
    const run = (key, kind, area, ang, sheet, pos, chord, guy = 0, wing = 0) => {
      const F = shape[key];
      const W = air(...pos(ang)), V2 = W[0] * W[0] + W[1] * W[1], V = Math.sqrt(V2) || 1e-3;
      const b = Math.atan2(-W[0], W[1]) / DEG, awa = Math.abs(b), lee = b > 0 ? -1 : 1;   // leeward: port if the wind is from starboard
      // the sail swings to leeward until the sheet stops it; nearly dead downwind it stays where it is
      const keep = awa > 168 && Math.sign(ang) === -lee && Math.abs(ang) > 20;
      const goal = wing ? wing * clamp(sheet, this.whiskerMin(J), 95) : (keep ? -lee : lee) * Math.min(Math.max(sheet, KINDS[kind].min), awa), speed = Math.min(14 * Math.max(V, 1), wing && ang * wing < 60 ? 45 : 999) * dt;
      const out = key === 'main' && this.boomWet && Math.abs(goal) > Math.abs(ang) ? 1 - 0.95 * this.boomWet : 1;      // a boom in the water cannot swing out
      const rec = this.sails[key], B = key === 'main' && kind === 'main' ? this.battens : null;
      const fill = keep ? -lee : lee;      // the side the sail fills to: by the lee, still the boom's
      if (B?.full) this._battens(dt, rec, B, fill, V, ang * fill > 2, Math.abs(ang) >= sheet - 1 ? (rec.sheetWas ?? c.mainSheet) - c.mainSheet : 0); else rec.aback = 0;
      if (B) rec.sheetWas = c.mainSheet;
      ang += clamp(goal - ang, -speed * out, speed * out);
      const poled = wing && ang * lee < 0; if (poled) { rec.flow.a = null; rec.flow.sep = 0; }      // held out square, it has no attached flow to lose
      const s = poled ? poledForce(kind, awa, Math.abs(ang), this._s) : sailForce(kind, awa, (keep ? Math.abs(ang) : ang * lee) + guy, F.depth, this._s, F.twist, F.entry, rec.flow, (Math.max(V, 1.5) * dt) / chord, B && { hold: this.hold, aback: rec.aback });
      // on the same side as the main, a jib or genoa has only what wind the main leaves it
      const hid = canPole(kind) && ang * this.boom > 0 ? (1 - hidden(awa)) * clamp(this.hoisted, 0, 1) : 0; if (hid) { s.cl *= 1 - hid; s.cd *= 1 - hid; s.luff = Math.max(s.luff, 0.5 * hid); }
      rec.hid = hid; rec.side = (wing || keep) && ang ? Math.sign(ang) : lee; rec.cl = s.cl; rec.awa = awa; rec.aws = V; rec.alpha = s.alpha; rec.lift = (rec.lift ?? 1) + ((s.lift ?? 1) - (rec.lift ?? 1)) * Math.min(1, dt * 2);
      rec.luff += (s.luff - rec.luff) * Math.min(1, dt * 6); rec.stall += (s.stall - rec.stall) * Math.min(1, dt * 6);
      const torn = key === 'main' ? (kind === 'trysail' ? D.trysail : D.main).torn : jury ? 0 : D.heads[c.headsail]?.torn || 0; if (torn) { rec.luff = Math.max(rec.luff, 0.35 + 0.5 * torn); area *= 1 - 0.8 * torn; }      // what is left of it flogs
      rec.flog = rec.luff * (1 - 0.6 * (B && !torn ? this.hold : 0));
      parts.push({ key, area, W, V, q: 0.5 * RHO_AIR * V2, cl: s.cl * (this.cloth ?? this.tune.sailCloth) * this.tune.sails * (S.mono ? 1 : (S.rig?.upwind ?? this.tune.catUpwind) + (1 - (S.rig?.upwind ?? this.tune.catUpwind)) * clamp((awa - 25) / 45, 0, 1)), cd: s.cd, awa, lee, at: pos(ang) });
      return ang;
    };
    const keep = this.reefNow, M = S.main;
    if (this.hoisted > 0.05) {
      const hi = this.luff * keep * this.hoisted, arm = this.foot * 0.38 - (M.neck[1] - this.pivot);
      this.boom = run('main', 'main', M.area * this.hoisted * (0.25 * keep + 0.75 * keep * keep), this.boom, shape.main.sheet, (a) =>
        [Math.sin(a * DEG) * arm, M.neck[0] + 0.42 * hi * (this.sails.main.lift ?? 1) - kg, this.lcg - this.pivot + Math.cos(a * DEG) * arm], this.foot * 0.6);
    }
    if (this.tryUp > 0.05) {
      const Q = S.trysail, e = Q.tack[1] - Q.clew[1]; shape.main = { depth: 1, twist: 0, entry: 0, sheet: c.mainSheet };
      this.tryAng = run('main', 'trysail', Q.area * this.tryUp, this.tryAng, c.mainSheet, (a) => [Math.sin(a * DEG) * e * 0.35, Q.tack[0] + 0.38 * (Q.head[0] - Q.tack[0]) * this.tryUp - kg, this.lcg - Q.tack[1] + Math.cos(a * DEG) * e * 0.35], e * 0.5);
    }
    if (J && (jury || this.unfurled > 0.03)) {
      const f = jury ? D.jury : this.unfurled, y = J.tack[0] + 0.39 * (J.head[0] - J.tack[0]) * (0.4 + 0.6 * f) * (this.sails.jib.lift ?? 1), chord = J.tack[1] - J.clew[1];
      const mid = J.tack[1] + (J.head[1] - J.tack[1]) * 0.36;
      if (J.pole) { // the pole (or the tack line to a bow) holds one corner to windward; the crew shifts it across when she gybes
        const to = -Math.sign(this.jib || this.sails.jib.side), off = this.pole - bestPole(this.sails.jib.awa ?? 120, J.pole.max);
        this.poleSide += clamp(to - this.poleSide, -dt / 2.5, dt / 2.5); this.pole += clamp(clamp(c.pole, 5, J.pole.max) - this.pole, -15 * dt, 15 * dt);
        const held = clamp(this.poleSide * to, 0, 1), [px, , ps] = this.poleEnd(J), h = J.foot * 0.5, yc = S.hull.deck + 0.565 * (J.head[0] - S.hull.deck) * (0.4 + 0.6 * f) * (this.sails.jib.lift ?? 1);   // height: ORC 5.2.3
        // too far aft flattens the sail and its luff curls; too far forward hides it behind the main and stalls it; either way less of it meets the wind
        shape.jib = { ...shape.jib, depth: 1, twist: 24 * (c.poleUp - 0.5), entry: 0 };
        this.jib = run('jib', J.kind, J.area * f * (0.45 + 0.55 * held) * (1 - 0.006 * Math.min(60, Math.abs(off))), this.jib, c.jibSheet, (a) => [px + Math.sin(a * DEG) * h, yc - kg, this.lcg - ps + Math.cos(a * DEG) * h], J.foot * 0.6, 0.75 * off);
      } else this.jib = run('jib', J.kind, J.area * f, this.jib, c.jibSheet, (a) => [Math.sin(a * DEG) * chord * 0.27 * f, y - kg, this.lcg - mid + Math.cos(a * DEG) * chord * 0.27 * f], Math.max(0.3, chord * 0.5 * f), 0, this.wing);
    }
    // the sails share one wake, so the drag due to lift is worked out for the pair
    const Aref = parts.reduce((s, p) => s + p.area, 0) || 1, CL = parts.reduce((s, p) => s + p.cl * p.area, 0) / Aref;
    const top = M.head[0] * (0.45 + 0.55 * (this.hoisted > 0.3 ? keep : this.tryUp > 0.3 ? 0.5 : 0.8));
    for (const p of parts) {
      const he = spanFactor(p.awa) * (S.rig?.seal ?? (S.mono ? 1 : this.tune.seal)) * top, cd = p.cd + (p.cl * CL * Aref) / (Math.PI * he * he);
      const lx = (p.lee * p.W[1]) / p.V, lz = (-p.lee * p.W[0]) / p.V;             // lift: square to the wind, to leeward and forward
      const fx = p.q * p.area * (p.cl * lx + (cd * p.W[0]) / p.V), fz = p.q * p.area * (p.cl * lz + (cd * p.W[1]) / p.V);
      this._apply(F, T, fx, 0, fz, ...p.at); tot.fx += fx; tot.fz += fz;
    }
    const X = S.windage, at = [0, X.y - kg, this.lcg - S.lwl * 0.48], W = air(...at), V = Math.hypot(W[0], W[1]), q = 0.5 * RHO_AIR * V * 0.65;
    this._apply(F, T, q * X.side * W[0], 0, q * X.front * W[1], ...at);
    const mp = [0, this.mast.y - kg, this.lcg - this.mast.s], Q = air(...mp), Vq = Math.hypot(Q[0], Q[1]), r = 0.5 * RHO_AIR * Vq * this.mast.area * (D.mast ? 0.2 : 1);
    this._apply(F, T, r * Q[0], 0, r * Q[1], ...mp);
    tot.fx += q * X.side * W[0] + r * Q[0]; tot.fz += q * X.front * W[1] + r * Q[1];
    return tot;
  }

  /**
   * The mainsail's full-length battens through a tack or a gybe (this project's own estimate). rec.bent: how many of them curve to
   * starboard, as they do with the wind from port. When the wind comes across they are pushed through by the pressure on the sail,
   * at once in a breeze, slowly or not at all in light air, and a sharp pull on the mainsheet flicks them over. Neither can until the
   * boom is over on the new leeward side (across). lee: the side the sail fills to. hauled: degrees of mainsheet pulled in this step
   * with the boom on it, on the sheet or on the traveller; rec.tug: a tug the crew gives. rec.aback: the share of the sail above the
   * battens still curved the old way.
   */
  _battens(dt, rec, B, lee, V, across, hauled) {
    const want = lee > 0 ? B.full : 0; rec.bent ??= want; rec.fill = lee;
    if (!across) return void (rec.aback = 0);      // still coming across: the sail is luffing anyway
    const p = clamp((V - 3) / 4, 0, 1), tug = (hauled > 6 * dt ? hauled : 0) + (rec.tug || 0); rec.tug = 0;      // a tug is quicker than trimming
    const push = B.full * (2 * p * p * (1 - rec.luff) * dt + 0.35 * tug);      // 3 degrees snapped in pops them all
    rec.bent += clamp(want - rec.bent, -push, push); rec.aback = abackShare(B.n, Math.abs(want - rec.bent));
  }

  _instruments(wind, sea, lat, U = -this.v[2], flow = [0, 0]) {
    const o = this.out, vw = this.toWorld(...this.v), hd = this.heading;
    const ax = wind[0] - vw[0], az = wind[2] - vw[2], from = (x, z) => Math.atan2(-x, z) / DEG;
    o.heading = hd;
    o.heel = Math.atan2(-this.R[3], this.R[4]) / DEG;            // + = heeled to starboard
    o.pitch = Math.asin(clamp(-this.R[5], -1, 1)) / DEG;         // + = bow up
    o.tws = Math.hypot(wind[0], wind[2]) / KN; o.twd = (from(wind[0], wind[2]) + 360) % 360; o.twa = wrap(o.twd - hd);
    o.aws = Math.hypot(ax, az) / KN; o.awa = wrap(from(ax, az) - hd);
    o.bsp = U / KN; o.leeway = Math.abs(U) > 0.3 ? Math.atan2(lat, Math.abs(U)) / DEG : 0;
    const gx = vw[0] + flow[0], gz = vw[2] + flow[1];            // over the ground
    o.sog = Math.hypot(gx, gz) / KN; o.cog = o.sog > 0.1 ? ((Math.atan2(gx, -gz) / DEG) + 360) % 360 : hd;
    o.vmg = o.sog * Math.cos(wrap(o.twd - o.cog) * DEG);
    o.rudder = this.rudder / DEG; o.rate = -this.w[1] / DEG;
  }

  /** The sides she has a rudder on: 0 for a lone one on the centreline, -1 and 1 for a catamaran's pair or a monohull's twin rudders. */
  get rudderSides() { return this.spec.mono && !this.spec.rudder.twin ? [0] : [-1, 1]; }
  /** How far off the centreline the head of that rudder is. */
  rudderX(sd) { return sd * (this.spec.mono ? this.spec.rudder.twin?.x || 0 : this.spec.hull.c); }

  /** How much of whatever is set on the mast is up: the mainsail, or the trysail in its place. */
  get aftUp() { return Math.max(this.hoisted, this.tryUp); }

  _reef(n) { this.c.reef = n; this.c.furl = [1, 0.85, 0.65, 0.45][n]; this.auto.reefT = 0; this.strain = 0.7; }

  /** Set out with the reefs a prudent crew would already have in. tws in knots. */
  prepare(tws) {
    const at = this.spec.mono ? [15, 20, 26] : [20, 26, 33];
    this._reef(at.filter((k) => tws > k).length);
    this.reefNow = REEFS[this.c.reef]; this.unfurled = this.c.furl * (this.c.headsail < 0 ? 0 : 1);
  }

  /** Autopilot and sail trimmer. Both only move the same controls a person would. */
  _crew(dt) {
    const c = this.c, o = this.out;
    if (c.helm !== 'hand') {
      const err = wrap(c.helm === 'heading' ? c.target - o.heading : (c.helm === 'apparent' ? o.awa : o.twa) - c.target);
      const U = Math.max(1, Math.abs(this.v[2])), gain = clamp(3.2 / U, 0.35, 1.6);
      this.auto.i = clamp(this.auto.i + err * dt * 0.0035, -0.35, 0.35);
      const want = clamp(gain * (0.055 * clamp(err, -40, 40) - 0.075 * o.rate) + this.auto.i, -1, 1) * (this.v[2] > 0.15 ? -1 : 1);
      this.wheel += clamp(want - this.wheel, -1.3 * dt, 1.3 * dt);
    }
    if (c.autoTrim) {
      const m = this.sails.main, j = this.sails.jib, S = this.spec, J = this.damage.jury > 0.05 ? this.damage.jurySail : S.headsails[c.headsail];
      // how hard pressed: share of the static weight gone from the windward hull, or heel for a keelboat
      const press = S.mono ? Math.abs(o.heel) / (S.heel ?? 21) : clamp(this.load, 0, 1) / (S.trapeze ? 0.7 : 0.45) + (S.trapeze ? Math.max(0, Math.abs(o.heel) - 7) / 7 : 0), quick = S.trapeze || S.hull.amas ? 4 : 1;      // a beach cat flies a hull, and her crew play the sheet to keep it there
      this.press += (press - this.press) * Math.min(1, (dt * quick) / 1.5); this.strain += (press - this.strain) * Math.min(1, dt / 6);
      c.flat = clamp(c.flat + (0.95 - this.press) * dt * 0.25, 0.62, 1);
      const blow = this.wild ? 1 : 0, ease = clamp((this.press - 1) * 22, 0, quick > 1 ? 60 : 22) + 25 * blow;                 // out of control: let everything go until she stands up
      this.auto.pop = m.aback > 0.01 ? (this.auto.pop || 0) + dt : 0; if (this.auto.pop > 2.5) { this.auto.pop = 0; m.tug = 5; }      // battens stuck the old way: a sharp tug on the sheet
      if (m.awa != null) c.mainSheet += clamp(bestTrim(this.tryUp > 0.05 ? 'trysail' : 'main', m.awa, S.main.boomMax) + ease - c.mainSheet, -14 * dt, (18 * quick + 27 * blow) * dt); c.mainSheet = Math.min(c.mainSheet, S.main.boomMax);
      if (J && j.awa != null) c.jibSheet += clamp((this.wing ? 88 : bestTrim(J.kind, j.awa)) + ease * (blow ? 1 : 0.35) - c.jibSheet, -14 * dt, (18 * quick + 27 * blow) * dt);
      if (J?.pole && j.awa != null) { c.pole += clamp(bestPole(j.awa, J.pole.max) - c.pole, -10 * dt, 10 * dt); c.poleUp += clamp(0.5 - c.poleUp, -0.1 * dt, 0.1 * dt); }
      // the crew sets the shape to match: flatter with outhaul, backstay and Cunningham as the wind rises, the traveller under the boom, vang on hard when pressed
      const u = (1 - c.flat) / 0.38; c.outhaul = c.backstay = c.cunningham = clamp(u, 0, 1); c.car = Math.min(c.mainSheet, this.carMax); c.vang = blow ? 0 : c.mainSheet > this.carMax ? 1 : clamp(0.4 + 0.6 * u, 0, 1); c.lead += clamp(-c.lead, -dt, dt);
      // reef when flattening and easing are not enough, shake it out when there is power to spare
      this.auto.reefT += dt; this.auto.calm = (this.auto.calm ?? 99) + dt;
      if (this.broaches > (this.auto.seen || 0)) { this.auto.seen = this.broaches; if (this.auto.calm < 60) this.auto.again = true; this.auto.calm = 0; }   // a second broach within a minute: she has too much sail up
      this.auto.stuck = this.wild ? (this.auto.stuck || 0) + dt : 0; if (this.auto.stuck > 8) { this.auto.stuck = 0; if (c.reef < 3) this._reef(c.reef + 1); }      // or one she does not come out of
      if (this.auto.again && !this.wild) { this.auto.again = false; if (c.reef < 3) this._reef(c.reef + 1); }
      if (this.auto.reefT > 12 && this.strain > 1.05 && c.reef < 3) this._reef(c.reef + 1);
      else if (this.auto.reefT > 40 && this.strain < 0.42 && c.reef > (this.auto.least || 0)) this._reef(c.reef - 1);
    }
  }
}
