// The menus while she sails, for the native app: the web page's own. src/sail/controls.js lists every control page by page,
// and draws nothing; here it is given as much of the page's `app` as it uses, with this app's boat, weather, race and room in it.
// What the web page gains there, the app has at its next build. Pages for things the app can't show yet are left out (PAGES),
// as are single rows and buttons (NOT_HERE), and a few of the app's own are added (rowsOf).
// Menu.swift shows the rows and says which button was pressed; what only Swift can do is handed back to it as `asks`.
//
// Here too: what the page's app does each step for the anchor, the moorings, the tide and the made-up islands (src/sail/app.js).
// A real place, with its chart, tide and weather, is place.js's; the Place page's rows for it are the web page's own.

import { rows, PAGES as ALL } from '../../../src/sail/controls.js';
import { settings, changeSettings } from '../../../src/settings.js';
import { applyOptions } from '../../../src/options.js';
import { SAILING } from '../../../src/sail/specs.js';
import { bestAngles } from '../../../src/sail/crew.js';
import { KN } from '../../../src/sail/weather.js';
import { stream } from '../../../src/sail/live.js';
import { Tide } from '../../../src/sail/tide.js';
import { groundAt } from '../../../src/sail/isles.js';
import { Moorings, findField } from '../../../src/sail/moor.js';
import { SKYBOXES } from '../../../src/sail/skyboxes.js';
import { pictured, unseen } from './around.js';
import { SeaLife } from '../../../src/sail/life.js';
import { Hazards } from '../../../src/sail/hazards.js';
import { Daylight, SKIES } from '../../../src/sail/daylight.js';
import { when } from '../../../src/sail/heavens.js';
import { real } from './place.js';

const DEG = Math.PI / 180;
/** The pages the app can show the whole effect of, in the web page's order. */
const HERE = ['sail', 'trim', 'shape', 'race', 'weather', 'life', 'hazards', 'anchor', 'storm', 'sky', 'place', 'boat', 'view'];
export const PAGES = HERE.map((id) => ALL.find((p) => p[0] === id));
/** Rows (by how their label begins) and buttons (by theirs) of the web page's that mean nothing in this app: page, or '' for any. tools/menu.check.js sees that each is still there to leave out. */
export const NOT_HERE = {
  rows: [['sky', 'Seeing'], ['view', 'Your height'], ['view', 'Pointer beams'], ['view', 'Open the menu by turning a hand'], ['view', 'Extra instrument panel'], ['view', 'Race plan'], ['view', 'Chart plotter'], ['race', 'The fleet'], ['race', 'Race committee:'],
    ['life', 'Water:'],       // how clear the water is: the app's sea is not seen into, but for the animals near its top (SeaLife.swift)
    ['hazards', 'Damage:']],  // torn sails and a fallen mast: the app has no way to draw them, so nothing breaks
  items: [['boat', 'Walk through'], ['place', 'Made-up islands']],      // the app's own row has the islands, beside the open sea
};
/** Pages whose settings are the host's when you sail in somebody else's room. */
const HOSTS = ['weather', 'sky', 'place'];

/** Who is aboard, from the settings, as the web page seats them (app.js seatCrew). */
export function seat(boat) { boat.setCrew({ n: settings.crew || boat.spec.crewIn?.n || 2, kg: settings.crewKg, at: settings.crewAt, along: settings.crewAlong }); }
/** The settings, for what Swift draws by them. */
export const prefs = () => ({ tales: settings.tales, taleSize: settings.taleSize, aids: settings.raceAids, around: pictured() ? settings.surroundings : '' });
/** The picture all round, for the app to put up: { id, sun: its bearing and height, degrees }, or null when all is drawn. */
export const around = () => (pictured() ? { id: settings.surroundings, sun: SKYBOXES[settings.surroundings].sun } : null);

// ------------------------------------------------------------- the sky and the clock (src/sail/daylight.js, tide.js)

/** Where in the world the made-up islands lie, for the sun and the stars, and their time zone (seconds): src/sail/app.js HOME. */
export const HOME = [18.4, -64.6], ZONE = -4 * 3600;
/** Your own sky: kept from one sail to the next, and while she lies on her mooring. In a room the host's rules (together.js). */
const heavens = new Daylight();
/** Your own clock, likewise: how far it is ahead of this device's, and its pace. It starts in the middle of this afternoon at the islands, as the web page does (app.js afternoon). */
const kept = { ahead: Math.floor((Date.now() / 1000 + ZONE) / 86400) * 86400 - ZONE + 14.6 * 3600 - Date.now() / 1000, rate: 1, wind: [60, 5], seen: null, age: 99, fresh: 0, at: null };
/** A picture all round as daylight.js takes it: its sun stands still. */
const box = () => { const B = pictured() && SKYBOXES[settings.surroundings]; if (!B) return null; const b = B.sun[0] * DEG, h = B.sun[1] * DEG; return { sun: [Math.sin(b) * Math.cos(h), Math.sin(h), -Math.cos(b) * Math.cos(h)] }; };
/** three.js's ACES filmic curve, which the web page shows its light through, and the screen's own coding: linear light to what a picture holds, 0..1. */
const ACES = (c, exposure) => {
  const v = c.map((x) => (x * exposure) / 0.6), a = [0.59719 * v[0] + 0.35458 * v[1] + 0.04823 * v[2], 0.076 * v[0] + 0.90834 * v[1] + 0.13383 * v[2], 0.0284 * v[0] + 0.13383 * v[1] + 0.83777 * v[2]];
  const f = a.map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081)), o = [1.60475 * f[0] - 0.53108 * f[1] - 0.07367 * f[2], -0.10208 * f[0] + 1.10813 * f[1] - 0.00605 * f[2], -0.00327 * f[0] - 0.07276 * f[1] + 1.07602 * f[2]];
  return o.map((x) => { const l = Math.min(1, Math.max(0, x)); return l <= 0.0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - 0.055; });
};
const coded = (c) => c.map((x) => { const l = Math.min(1, Math.max(0, x)); return l <= 0.0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - 0.055; });
/**
 * The light now, for Heavens.swift, from a sky (a Daylight) at a time and place (the made-up islands, or a real place's own latitude and longitude): flat, and in linear colour unless it says otherwise.
 * 0 sun, 3 moon, 6 dir (where the light comes from: unit vectors, x east, y up, z south), 9 its power (3.4 is a high sun), 10 its colour,
 * as a picture holds it; 13 horizon, 16 zenith, 19 glow, 22 cloudLit, 25 cloudShade, 28 sunDisc, 31 moonCol; 34 stars (0..1), 35 cover, 36 high;
 * 37 how far the low clouds and the high have drifted (x, z each, in tiles of the pattern); 41 the three rows of the turn from the
 * stars' frame; 50 the Milky Way's pole, 53 its middle; 56 lightning now (0..1), 57 where; 60 the fog's colour, 63 its thickness (sky.js murk);
 * 64 the exposure the web page shows all this at; 65 rain and 66 snow, mm an hour; 67 a number that goes up when the light from
 * all round has changed enough to notice (as sky.js relights); then, as a picture holds them, for that light: 68 the sky overhead,
 * 71 at the horizon, 74 the sea far off; 77 the sky's own light on her (1 by day); 78 whether a picture is all round; 79 the sea far off, in linear colour.
 */
function lightOf(K, dt, t, from, tws, moved, [lat, lon] = HOME) {
  const N = K.light(dt, t, lat, lon, from, tws, moved, box()), I = K.is, S = kept;
  S.age += dt; const far = S.seen ? Math.max(...N.mark.map((x, i) => Math.abs(x - S.seen[i]))) : 99; if (far > 1 && (S.age > 4 || !S.seen)) { S.age = 0; S.seen = N.mark; S.fresh++; }
  const e = N.exposure, sea = N.horizon.map((x, i) => x * [0.02, 0.05, 0.075][i] + N.skySea[i] * 0.03), top = N.zenith.map((x, i) => x + (N.cloudShade[i] * 0.8 + N.cloudLit[i] * 0.2 - x) * 0.92 * Math.min(1, N.cover));
  return [...N.sun, ...N.moon, ...N.dir, N.power, ...coded(N.col), ...N.horizon, ...N.zenith, ...N.glow, ...N.cloudLit, ...N.cloudShade, ...N.sunDisc, ...N.moonCol, N.stars, N.cover, N.high,
    ...K.adrift, ...K.aloft, ...N.turn.flat(), ...N.milky, ...N.core, N.flash, ...N.bolt, ...N.fogCol, K.fogK, e, I.rain, I.snow, S.fresh, ...ACES(top, e), ...ACES(N.horizon, e), ...ACES(sea, e), N.hemi / 1.2, box() ? 1 : 0, ...sea];
}
/** The light while no boat is sailing: your own sky, its clock running on. */
export function idleLight(dt) { kept.ahead += dt * (kept.rate - 1); return lightOf(heavens, dt, Date.now() / 1000 + kept.ahead, kept.wind[0], kept.wind[1], [0, 0]); }

export class Menu {
  /**
   * boat, crew, wx, fleet: this sail's. more: tide, metres from low to high water; tidal, whether the current is the tide's stream;
   * islands, whether she sails among the made-up ones; kn and to, a steady current.
   */
  constructor(boat, crew, wx, fleet, { tide = 0, tidal = false, islands = false, kn = 0, to = 90 } = {}) {
    Object.assign(this, { boat, crew, wx, fleet, islands, asks: [], shown: null, was: null, company: { n: 0, mixed: false }, gear: {}, bed: (x, z) => unseen((real.place ? real.ground(x, z) : groundAt(x, z)) - this.world.tide.level) });
    const own = (this.own = { tide: new Tide(), sky: heavens, current: { kn, to, tidal } }); own.tide.zone = ZONE; own.tide.rate = kept.rate; own.tide.time = Date.now() / 1000 + kept.ahead; own.setCurrent = (k, way = own.current.to) => { own.current = k == null ? { ...own.tide.stream(), tidal: true } : { kn: k, to: ((way % 360) + 360) % 360, tidal: false }; wx.flow = stream(own.current.kn, own.current.to); };
    own.setTide = (m) => { own.tide.setRange(m); own.setCurrent(m ? null : 0); };
    if (tide) { own.tide.setRange(tide); own.tide.settle(); } own.setCurrent(tide && tidal ? null : kn, to);
    this.model = { id: boat.id, options: [], spec: { short: SAILING[boat.id].name || '' }, places: [] }; applyOptions(this.model);
    this.hazards = new Hazards((x, z) => this.water(x, z));      // what is thrown at her for fun (sim/hazards.js steps them and reads their views off for the app)
    this.life = new SeaLife((x, z) => this._depth(x, z));      // who is about in the sea (sim/life.js steps them and hands them to the app to draw)
        this.app = this._app(); if (islands) this.wx.bed = this.bed; real.attach(this);
  }

  /** A room begins with the tide and the current you have; a host's then rule. */
  lend(room) { const { tide, current, sky } = this.own, A = room.app; A.tide.zone = tide.zone; A.tide.time = tide.time; A.tide.rate = tide.rate; A.sky.set(sky.want, true); A.sky.moonIs = sky.moonIs; room.app.setTide(tide.range); room.app.setCurrent(tide.on && current.tidal ? null : current.kn, current.to); if (tide.on) room.app.tide.settle?.(); }
  get room() { const R = this.fleet.room; return R?.on ? R : null; }
  /** The tide, the current, the sky and the clock (the tide's) that rule here: the room's, or your own. */
  get world() { return this.room ? this.room.app : this.own; }
  /** There is ground under her: the islands are there. */
  get shore() { const b = this.wx.bed; return !!b && !(b.odd && !b.under); }      // a hazard's rocks or ice on the open sea (hazards.js _ground) are no shore
  say(text, secs = 6, level = 0) { this.fleet._pass([{ text, secs, level }]); }
  /** In somebody else's room: say who sets the wind. */
  led() { const R = this.room; if (!R?.net.guest) return false; this.say(`${this.app.together.leader()} sets the wind for everyone in the room.`, 6); return true; }
  ask(...a) { this.asks.push(a); }

  /** Is it night, by the sky as it was last lit: for the sea life, which has no birds then (src/sail/life.js). */
  get dark() { const n = this.world.sky.now; return !!n && n.stars > 0.5; }
  /** The light now (lightOf), once a frame: dt since the last. */
  light(dt) {
    const W = this.world, T = W.tide, p = this.boat.p, was = (this._was ||= [p[0], p[2]]), mx = p[0] - was[0], mz = p[2] - was[1]; was[0] = p[0]; was[1] = p[2];
    if (!this.room && !real.place) { kept.ahead = T.time - Date.now() / 1000; kept.rate = T.rate; } kept.wind = [this.wx.from, this.wx.tws];
    const at = this.jump ? 99 : dt; this.jump = false; return lightOf(W.sky, at, T.time, this.wx.from, this.wx.tws, Math.hypot(mx, mz) > 200 ? [0, 0] : [mx, mz], this.here());
  }
  /** Where in the world she is, for the sun and the stars: a real place's own latitude and longitude, or the made-up islands'. */
  here() { const p = !this.room && real.place; return p ? [p.lat, p.lon] : HOME; }
  /** The clock: 'dawn', 'day', 'dusk', 'night', 'now', or so many hours on (app.js setTime). */
  setTime(to) { const W = this.world, T = W.tide; T.time = to === 'now' ? Date.now() / 1000 : typeof to === 'number' ? T.time + to * 3600 : when(to, T.time + 600, ...this.here()); if (to === 'now') T.rate = 1; W.setCurrent(W.current.tidal ? null : W.current.kn); this.jump = true; }

  // ------------------------------------------------------------- each step, as app.js tick() has it

  before(dt) {
    const { wx, boat: b } = this, R = this.room, W = this.world, T = W.tide;
    if (R !== this.was) { // gone into a room, or come out of one: other water, and another field of balls
      this.was = R; this.balls = null; if (R) real.leave(); if (!R) { this.own.setCurrent(this.own.current.tidal ? null : this.own.current.kn, this.own.current.to); if (!this.islands && !b.tackle.stowed) b.tackle.reset(); }
    }
    if (!R) {
      if (this.islands || real.place) wx.bed ||= this.bed;
      T.step(dt); if (W.current.tidal) W.setCurrent(null); if (real.place) real.step(this, dt); wx.at[0] = b.p[0] - wx.carried[0]; wx.at[1] = b.p[2] - wx.carried[1];
      b.tideRising = T.on && T.rising; if (b.touch.hit) { this.say(`Aground: her ${b.touch.hit.what} has touched the bottom.`, 6, 1); b.touch.hit = null; }
    }
    b.tackle.rise = T.on ? Math.max(0, T.high - T.level) : 0; this.crew.ebb = this._ebb(); if (this.shore) this.balls?.step(dt, wx);
  }
  after() {
    const { wx, boat: b } = this; if (!this.shore) { b.aground = !!wx.bed && b.touch.t > 0; b.depth = undefined; if (b.touch.hit) { this.say(`Her ${b.touch.hit.what} has struck.`, 6, 1); b.touch.hit = null; } return; }
    this.balls?.bump(b, wx); if (!this.room) { b.depth = -wx.bed(b.p[0], b.p[2]); b.aground = b.depth < b.draftNow || b.touch.t > 0; }
  }
  /** How much lower the water will get than it is now, metres (app.js ebb). */
  _ebb() { const T = this.world.tide; return T.range ? T.level + T.range / 2 : T.curve ? T.level - Math.min(...T.curve.level) : 0; }
  _depth(x, z) { return this.wx.bed ? -this.wx.bed(x, z) : 40; }
  /** "Look at it": the page turns your eye to the hazard; here your head is your own, so the crew say where to look. */
  whereOdd() {
    const N = this.hazards.now, b = this.boat; if (!N) return; const wave = N.kind === 'wave', x = wave ? -N.dir[0] : N.x - b.p[0], z = wave ? -N.dir[1] : N.z - b.p[2]; if (!Number.isFinite(x + z)) return;
    const rel = (((Math.atan2(x, -z) * 180) / Math.PI - b.heading) % 360 + 540) % 360 - 180, a = Math.abs(rel), side = rel < 0 ? 'port' : 'starboard', where = a < 15 ? 'dead ahead' : a > 165 ? 'right astern' : a < 60 ? `on the ${side} bow` : a < 120 ? `on the ${side} beam` : `on the ${side} quarter`, d = Math.hypot(x, z);
    this.say(wave ? `It comes from ${where}.` : `${d < 30 ? 'Right here' : `${Math.round(d / 10) * 10} metres off`}, ${where}.`, 6);
  }
  /** The water's depth but for what a hazard has put in it: rocks, a volcano, ice. */
  water(x, z) { return this.islands || this.room ? -unseen(groundAt(x, z) - this.world.tide.level) : 40; }

  // ------------------------------------------------------------- where she is

  /** The mooring balls, laid the first time they are asked for: one field, as near as can be to where boats start. */
  field() {
    if (!this.shore) return null; if (this.balls) return this.balls; const T = this.world.tide, low = this._ebb(), p = real.place, near = p && real.berth(this.wx.from), dep = (x, z) => (p && !p.inside(x, z, 300) ? 0 : this._depth(x, z) - low);
    return (this.balls = new Moorings(findField(dep, near ? [near.x, near.z] : [0, 0], { least: 5, deepest: 11, far: p ? 9000 : 3500, step: p ? 120 : 90 }), (x, z) => this._depth(x, z), T.high - T.level));
  }
  /** Racing with others, unless the race allows it, the boat stays where she is (app.js stays). */
  stays() { if (this.fleet.race.may('move')) return false; this.say('Not while you are racing: the boat stays where she is. Leave the race first, on the Race page.', 7, 1); return true; }
  /** Put her somewhere, sailing; quiet: sails down and the engine ticking over (app.js restart). The other boats come too. */
  put({ x, z, heading, quiet }) {
    const { boat: b, crew, wx, fleet } = this; if (!this.room) fleet.stop();
    wx.waveFrom = wx.from; b.reset({ x, z, heading, speed: quiet ? 0.8 : Math.min(3, wx.tws * 0.35) }); for (const q of this.balls?.list || []) q.boat = false; b.tackle.bottom = this.app.bottom || 'sand';
    b._instruments(wx.wind(x, z, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.autoSail = true; crew.prepare(wx.tws / KN);
    if (quiet) { b.c.mainUp = b.hoisted = 0; b.c.headsail = -1; b.unfurled = 0; crew.furlAll(); b.c.helm = 'heading'; b.c.target = heading; b.c.throttle = [0.2, 0.2]; } else crew.holdWind(Math.max(40, Math.min(170, Math.abs(b.out.twa))));
    if (!this.room && this.company.n) this.ask('muster');
  }
  restart() { if (this.stays()) return; const at = real.berth(this.wx.from) || { x: 0, z: 0, heading: (this.wx.from - 70 + 360) % 360 }; this.put(this.room ? this.room._apart(at) : at); }
  /** A little way downwind of the mooring balls (app.js toMoorings); from the open sea, among the islands first. */
  toMoorings() {
    if (this.stays()) return; if (!this.shore) this.sailAt(true, true); const M = this.field(); if (!M?.list.length) return this.say('There is nowhere shallow enough to moor near here.');
    const { boat: b, wx } = this, f = wx.from * DEG, mid = M.list[0]; let at = null;
    for (const r of [130, 100, 70, 50]) for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3]) { if (at) break; const x = mid.x - Math.sin(f + off) * r, z = mid.z + Math.cos(f + off) * r; if (this._depth(x, z) > b.spec.keel.draft + 1.5 && M.list.every((q) => Math.hypot(q.x - x, q.z - z) > 30)) at = [x, z]; }
    at ||= [mid.x - Math.sin(f) * 45, mid.z + Math.cos(f) * 45]; this.put({ x: at[0], z: at[1], heading: wx.from, quiet: b.spec.engine.kw >= 2 });
  }
  /** Among the made-up islands, or on the open sea; and away from a real place. */
  sailAt(islands, going) {
    const was = !!real.place; if ((islands === this.islands && !was) || this.room || this.stays()) return; real.leave(); this.islands = islands; this.balls = null;
    if (islands) this.wx.bed = this.bed; else { delete this.wx.bed; if (!this.boat.tackle.stowed) this.boat.tackle.reset(); }
    if (was || (islands && !going && this._depth(this.boat.p[0], this.boat.p[2]) - this._ebb() < this.boat.spec.keel.draft + 3)) this.restart();
  }
  /** Start again just to leeward of another boat in the room (app.js alongside). */
  alongside(id) {
    const R = this.room, o = R?.seen.find((q) => q.id === id), f = this.wx.from * DEG; if (!o || this.stays()) return; const [bx, , bz] = o.boat.p, x = bx - Math.sin(f) * 45, z = bz + Math.cos(f) * 45;
    if (this._depth(x, z) - this._ebb() < this.boat.spec.keel.draft + 1) return this.say(`There is not the water for you beside ${o.name}.`); this.put({ x, z, heading: o.boat.heading });
  }

  // ------------------------------------------------------------- the page's `app`

  _app() {
    const me = this, { boat, crew, wx, fleet, model } = this, none = { id: 0, guest: false, isHost: true, room: '', peers: new Map() }, nobody = { me: false, other: 0, asking: 0, runs: true };      // the race committee, for the Race page: somebody in a browser may be it, but nobody here (together.js)
    return {
      boat, crew, wx, model, race: fleet.race, get place() { return real.online ? real.place : null; }, get live() { return real.live; }, get landmarks() { return real.place ? real.marks : undefined; }, get places() { return real.online ? real.places : []; }, goTo: (la, lo, name) => real.goTo(la, lo, name), setLive: (on) => real.setLive(on), scope: 5, bottom: 'sand', lineDrop: null, plan: { name: '', on: false, toggle() {} }, plotter: { on: false, toggle() {} }, hud: { podOn: false },
      get harbor() { return me.gear.boats?.length ? me.gear.boats : [{ id: boat.id, name: model.spec.short }]; }, get boats() { return this.harbor; },
      get net() { return me.room?.net || none; }, get tide() { return me.world.tide; }, get sky() { const K = me.world.sky; K.box = box(); return K; }, skies: SKIES, get liveSky() { return real.liveSky; },
      setTime: (to) => me.setTime(to), setMoon(is) { me.world.sky.moonIs = is; me.jump = true; }, setSky(want) { if (real.live) real.setLive(false); me.world.sky.set(want); }, get current() { return me.world.current; }, get mooring() { return me.field(); },
      together: { leader: () => me.room?.called(me.room.net.host) || '', runner: () => me.room?.called(me.room.office.runner) || '', called: (id) => me.room?.called(id) || `Boat ${id}` },
      get mates() { return me.room?.mates; },
      get office() { return me.room?.office || nobody; }, get life() { return me.life; }, get hazards() { return me.hazards; }, hazardView: { look: () => me.whereOdd() },
      player: { place: '', inXR: true, height: { now: 1.76, step() {}, fit() {}, unfit() {} }, turn: (d) => me.ask('turn', d), goTo: (id) => me.ask('stand', id), get level() { return !me.gear.heel; }, set level(v) { me.ask('heel', !v); } },
      sound: { get on() { return !!me.gear.sound; }, toggle() { me.ask('sound', !me.gear.sound); } },
      best: () => bestAngles(boat.polar, boat.out.tws || wx.tws / KN), depthAt: (x, z) => me._depth(x, z),
      changed() {}, clearWater() {}, say: (t, s) => me.say(t, s), seatCrew: () => seat(boat), stays: () => me.stays(), restart: () => me.restart(), toMoorings: () => me.toMoorings(), goToIslands() {},
      setWind(knots, from) { if (me.led()) return; if (knots != null) wx.tws = knots * KN; if (from != null) wx.from = wx.waveFrom = from; }, setCurrent: (kn, to) => me.world.setCurrent(kn, to ?? me.world.current.to), setTide: (m) => me.world.setTide(m),
      /** The same boat: with other options, which start her again. */
      load(id) { if (me.stays()) return; if (id === boat.id) me.ask('load', settings.boatOptions[id]?.load === 'loaded'); else me.ask('boat', id); },
      startRace() { const s = settings; if (me.room) me.room.allow = s.raceAllow; const no = fleet.begin({ card: s.raceCard, beat: s.raceBeat, start: s.raceStart, prep: s.racePrep }); if (no) me.say(no, 8, 1); },
      raceDo: (what) => fleet.ask(what),
      fleetRace: () => { const R = me.room, S = R?.shared; return S ? { ...S, mine: fleet.race.on && fleet.race.n === S.n, runs: R.office.runs } : null; }, standings: () => fleet.standings().map((r, i) => ({ place: i + 1, ...r })),
    };
  }

  // ------------------------------------------------------------- the pages

  /**
   * What Swift knows and the pages show: boats [{ id, name }] to change to; places [{ id, label }] aboard; loaded; place, where you stand;
   * and which of heel, sound, readout, bar (the steering bar) and sitting are on.
   */
  know(gear) {
    this.gear = { ...gear, boats: (gear.boats || []).filter((b) => SAILING[b.id]) }; this.model.places = gear.places || []; const mine = this.gear.boats.find((b) => b.id === this.boat.id); if (mine) this.model.spec.short = mine.name; this.app.player.place = gear.place || '';
    const kept = settings.boatOptions[this.boat.id]?.load === 'loaded'; if (kept !== !!gear.loaded) changeSettings({ boatOptions: { ...settings.boatOptions, [this.boat.id]: { ...settings.boatOptions[this.boat.id], load: gear.loaded ? 'loaded' : 'light' } } });
  }

  _own(page) {
    const { gear, room, company } = this, pick = (label, list, now, act) => ({ label, items: list.map(([text, v]) => ({ text, on: now === v, act: () => act(v) })) });
    if (page === 'view') return [
      { label: 'Move a step the way you look. With a game controller paired, its left stick walks you about and its right stick turns you', items: [['Forward', 'f'], ['Back', 'b'], ['Left', 'l'], ['Right', 'r']].map(([text, v]) => ({ text, act: () => this.ask('step', v) })) },
      pick('Sit on the seat, the deck or the berth under you, wherever your own chair is', [['Sit', true], ['Stand', false]], !!gear.sitting, (v) => this.ask('sit', v)),
      pick('Her numbers on the bar low in front of you', [['Show', true], ['Hide', false]], !!gear.readout, (v) => this.ask('readout', v)),
      pick('Steering bar: a helm in front of you, where the headset can see your hand', [['Show', true], ['Hide', false]], !!gear.bar, (v) => this.ask('bar', v)),
    ];
    if (page === 'race' && !room) return [
      pick('Other boats, sailed by the computer. Changing them takes a race away', [['None', 0], ...[1, 2, 3, 4, 5].map((n) => [`${n}`, n])], company.n, (v) => this.ask('others', v)),
      ...(company.n ? [pick('Which boats', [['The same as yours', false], ['A mixture near her size', true]], company.mixed, (v) => this.ask('mixed', v))] : []),
    ];
    if (page === 'anchor' && !this.shore) return [{ label: 'You are on the open sea. The islands have shallow water, and moorings', items: [{ text: 'Take me to the moorings', act: () => this.toMoorings() }] }];
    if (page === 'place') return room ? [{ label: 'A room is sailed among the made-up islands', items: [] }, this._around()] : [this._around(), pick('Where you sail. The islands have beaches to run aground on, shallow water to anchor in, and moorings', [['The open sea', false], ['Made-up islands', true]], real.place ? null : this.islands, (v) => this.sailAt(v)),
      ...(this.shore ? [{ label: '', items: [{ text: 'Take me to the moorings', act: () => this.toMoorings() }] }] : [])];
    if (page === 'sky') return [this._around()];
    return [];
  }

  /** What is all round: drawn, or one of the web page's pictures (src/sail/skyboxes.js). Yours alone, in a room too. */
  _around() {
    const now = pictured() ? settings.surroundings : 'drawn';
    return { label: now === 'drawn' ? 'Surroundings: drawn, or a picture all round' : 'Surroundings: a picture, with its own sun. No land to see or to run into', items: [['Drawn', 'drawn'], ...Object.entries(SKYBOXES).map(([id, B]) => [B.name, id])].map(([text, id]) => ({ text, on: now === id, act: () => changeSettings({ surroundings: id }) })) };
  }

  /** The rows of a page now: [{ label, items: [{ text, act, on, big }] }]. */
  list(page) {
    const drop = (list, text) => list.some(([p, t]) => (!p || p === page) && text.startsWith(t)), mine = this._own(page), theirs = (page === 'place' && (this.room || !real.online) ? [] : rows(page, this.app)).filter((r) => !drop(NOT_HERE.rows, r.label || '') && !(mine.length && (r.label || '').startsWith('No mooring balls')));      // on the open sea _own says why
    const kept = theirs.map((r) => ({ ...r, items: r.items.filter((i) => !drop(NOT_HERE.items, i.text)), all: r.items.length })).filter((r) => r.items.length || !r.all || page === 'place'), led = HOSTS.includes(page) && this.app.net.guest;
    if (led) return [{ label: `${this.app.together.leader()} sets these for everyone in the room`, items: [] }, ...kept.map((r) => ({ ...r, items: r.items.map((i) => ({ ...i, off: true, act() {} })) })), ...(page === 'place' || page === 'sky' ? [this._around()] : [])];
    if (page === 'place' && real.place && kept.length) kept.push({ label: real.credit, items: [] });      // whose maps these are, as the web page says under its picture
    return page === 'race' ? [...kept, ...mine] : page === 'view' ? [...kept.slice(0, 1), ...mine, ...kept.slice(1)] : [...mine, ...kept];
  }

  /** The same as Swift takes it, [[label, [[text, on, big, off], ...], the names of a slider's two ends or nothing], ...]. The buttons shown are kept: a press is of one of them. */
  show(page) {
    const list = this.list(PAGES.some(([id]) => id === page) ? page : 'sail'); this.shown = list;
    return list.map((r) => [r.label || '', r.items.map((i) => [i.text, !!i.on, !!i.big, !!i.off]), r.slide || []]);
  }
  /** Button i of row r, as last shown, saying `text`, has been pressed. Returns what is asked of Swift: [[what, value], ...]. */
  press(r, i, text) { const b = this.shown?.[r]?.items[i]; this.asks = []; if (b && b.text === text) b.act(); return this.asks.splice(0); }

  /** What Swift keeps for the next sail, or needs to know: the weather, where she sails, and who has the helm. */
  now() {
    const { wx, crew, boat: b } = this, C = this.world.current;
    return { knots: wx.tws / KN, from: ((wx.from % 360) + 360) % 360, gust: wx.gust, sea: wx.flat ? 'flat' : wx.sea, mix: wx.mix, kn: C.kn, to: C.to, tidal: !!C.tidal, tide: this.world.tide.range, clock: this.world.tide.time, level: this.shore ? this.world.tide.level : 0, islands: this.islands, shore: this.shore, mate: crew.mate, turn: Math.abs(b.out.twa) < 90 ? 'Tack' : 'Gybe', pilot: b.c.helm, target: b.c.target };
  }

  // ------------------------------------------------------------- what holds her, to draw

  /**
   * Lines and floats in the water, in the world's coordinates, as src/sail/tackle.js draws them: [lines, floats], or null when there are none;
   * then 1 while her anchor is off the bow, 0 with it stowed there.
   * A line is [what it is made of (0 chain, 1 rope), radius, x, y, z, x, y, z, ...]; a float [what it is (0 a mooring ball, 1 the sea anchor's
   * float, 2 the black ball of a boat at anchor), radius, x, y, z].
   */
  tackle() {
    const { boat: b, wx } = this, k = b.tackle, D = b.drag, S = b.spec, lines = [], floats = [], w = (this._w ||= { h: 0, hd: 0, u: 0, w: 0 }), sea = (x, z) => wx.water(x, z, w).h, heavy = S.displacement > 10000;
    const line = (made, r, pts) => lines.push([made, r, ...pts.flat()]), span = (made, r, a, c, sag, n = sag > 0.02 ? 8 : 1) => line(made, r, Array.from({ length: n + 1 }, (_, i) => { const f = i / n; return [0, 1, 2].map((j) => a[j] + (c[j] - a[j]) * f - (j === 1 ? 4 * sag * f * (1 - f) : 0)); }));
    if (this.shore && this.balls) for (const q of this.balls.list) if (Math.hypot(q.at[0] - b.p[0], q.at[1] - b.p[2]) < 500) floats.push([0, 0.38, q.at[0], sea(...q.at) + 0.1 - (q.boat ? 0.12 * k.end.taut : 0), q.at[1]]);
    if (!k.stowed) {
      const cord = heavy ? 0.011 : S.displacement > 600 ? 0.007 : 0.005, size = heavy ? 0.034 : 0.026, bow = k.bow, e = k.end;
      if (k.state === 'falling') line(k.gear.rope ? 1 : 0, k.gear.rope ? cord : size * 0.5, [bow, [bow[0], Math.max(bow[1] - k.out, sea(bow[0], bow[2]) - 0.7), bow[2]]]);
      else {
        const j = e.p; if (k.bows) for (const sd of [-1, 1]) { const a = k.point(sd * k.bows[0], k.bows[1], k.bows[2]), d = Math.hypot(a[0] - j[0], a[1] - j[1], a[2] - j[2]); span(1, cord, a, j, Math.sqrt(Math.max(0, (3 / 8) * d * (k.leg - d)))); }
        if (k.state === 'ball') span(1, cord * 1.3, j, [k.ball.at[0], sea(...k.ball.at) + 0.35, k.ball.at[1]], 0.12 * (1 - e.taut));
        else { // hanging as it does, to where the sea hides it
          const chain = !k.gear.rope, T = Math.max(1, k._p.T || 0), up = k._p.up || 0, water = sea(j[0], j[2]), step = 0.4; let [x, y, z] = j; const pts = [j];
          for (let s = 0; s < k.out && y > water - 0.7 && pts.length < 40; s += step) { const V = Math.max(0.02 * k.gear.chain, up - k.gear.chain * s), h = Math.hypot(T, V); x -= (e.d[0] * T * step) / h; y -= (V * step) / h; z -= (e.d[1] * T * step) / h; pts.push([x, y, z]); }
          line(chain ? 0 : 1, chain ? size * 0.5 : cord, pts);
        }
        if (k.anchored && S.lwl > 6.5) { const f = this.crew && S.headsails[0]?.tack[1] ? (S.headsails[0].tack[1] + S.main.neck[1]) / 2 : S.main.neck[1] + 1; floats.push([2, 0.3 * (S.displacement < 4000 ? 0.6 : 1), ...k.point(0, S.hull.deck + 0.3 * (S.main.head[0] - S.hull.deck), f)]); }
      }
    }
    if (!D.stowed) {
      const r = heavy ? 0.011 : S.displacement > 4000 ? 0.008 : 0.006, ends = D.at[D.kind].map((q) => D.point(...q)), m = D.mid(), dx = D.p[0] - m[0], dz = D.p[1] - m[2], far = Math.hypot(dx, dz) || 1, ux = dx / far, uz = dz / far;
      const wide = ends.length > 1 ? Math.hypot(ends[0][0] - ends[1][0], ends[0][2] - ends[1][2]) : 0, arm = Math.min(1.15 * wide, far * 0.5), run = Math.min(far * 0.95, arm + 4 + 26 * D.taut), ex = m[0] + ux * run, ez = m[2] + uz * run, under = [ex, sea(ex, ez) - 0.35, ez], sag = 0.5 * (1 - D.taut);
      const join = [m[0] + ux * arm, Math.max(m[1] + (under[1] - m[1]) * (arm / Math.max(run, 0.01)), sea(m[0] + ux * arm, m[2] + uz * arm) - 0.3), m[2] + uz * arm];
      if (wide) for (const a of ends) span(1, r, a, join, sag * 0.4); span(1, r, wide ? join : ends[0], under, sag); if (D.kind === 'chute') { const x = D.p[0] + ux * 3, z = D.p[1] + uz * 3; floats.push([1, 0.28, x, sea(x, z) + 0.12, z]); }
    }
    return lines.length || floats.length ? [lines, floats, k.stowed || k.state === 'ball' ? 0 : 1] : null;
  }
}
