// The sailing simulator's own physics, for the native app: the Boat, the Weather and the Crew from
// src/sail, unchanged. tools/bundle.py rolls this and everything it imports into one plain script
// for JavaScriptCore, where these functions appear as globalThis.Sim.

import { SAILING, LIKE, fitted } from '../../../src/sail/specs.js';
import { Boat } from '../../../src/sail/boat.js';
import { Weather, KN, WAVES, PUFF } from '../../../src/sail/weather.js';
import { Crew } from '../../../src/sail/crew.js';
import { sheetingOf } from '../../../src/sail/sheeting.js';
import { isLight } from '../../../src/sail/aero.js';
import { settings, changeSettings } from '../../../src/settings.js';
import { Fleet, choices } from './fleet.js';
import { Together, islands } from './together.js';
import { GROUPS, groupOf } from '../../../src/sail/groups.js';
import { Menu, PAGES, seat, prefs, around, idleLight } from './menu.js';
import { cloudPattern, NT, TILE, BASE } from '../../../src/sail/daylight.js';
import { stars } from '../../../src/sail/heavens.js';
import { TWS, TWA, POLARS } from '../../../src/sail/polars.js';
import { Wakes, SLOTS, PAST, STRIDE, ANGLES, WIDEST, SPEEDS, SPEED, CUSP } from '../../../src/sail/wake.js';
import { figures, rings } from '../../../src/sail/particulars.js';
import { Life, kinds, STRIDE as LIFE_STRIDE } from './life.js';
import { Odd } from './hazards.js';
import { STRIDE as PROP_STRIDE } from './props.js';
import { real, net, fetched, setOnline, landNow, landNext, landMarks } from './place.js';

/** Her sheeting as sail/rig.js takes it: a symmetric spinnaker is sheeted to the quarter like her other light sail, unless it has its own. */
function sheeting(B) {
  const S = B.spec, W = sheetingOf(B.id, S, LIKE);
  const lead = S.headsails.filter((h) => !h.pole && (isLight(h.kind) || h.kind === 'code0')).map((h) => W[h.id]).filter(Boolean).at(-1);
  return lead && !W.symmetric ? { ...W, symmetric: lead } : W;
}

let boat = null, wx = null, crew = null, fleet = null, room = null, menu = null, life = null, odd = null, load = {}, lastWheel = null;
const STEP = 1 / 60;

/** Boats the simulator can sail. */
export function ids() { return Object.keys(SAILING); }
/** A boat of your own (tools/export.py --mine): she sails on her base's specification and polars, as on the web page (boats/custom.js). Returns whether she can sail. */
export function own(id, base) { if (!SAILING[id] && SAILING[base]) { SAILING[id] = SAILING[base]; LIKE[id] = LIKE[base] || base; } return !!SAILING[id]; }
/** The groups the lists of boats have them in, as on the web page: [[id, name, [boat ids]], ...]. */
export function groups() { return GROUPS.map(([id, name]) => [id, name, ids().filter((b) => groupOf(SAILING[b]) === id)]); }

/**
 * Put her on the water: wind of tws knots, on a heading that makes twa degrees with it, the crew holding that angle.
 * sea: 'flat', or how far the wind has blown over open water, as the web page's ?sea= ('sheltered', 'bay', 'open').
 * more: from, where the wind blows from (degrees); gust, how gusty it is (0 none, 0.5 some, 1.1 squally, as the web page's
 * Weather page has it); kn and to, the current's speed (knots) and the way it runs (degrees);
 * loaded, for a passage (about().loads); mix, how the seas run ('regular', 'crossing', 'confused'); tide, metres from low to high water, and
 * tidal, whether the current is the tide's own; islands, to sail among the web page's made-up islands. Who is aboard is a setting (the Boat page).
 * opts: her options as somebody else has them (JSON, as crewGo gives them), for one who goes aboard a friend's boat as crew.
 */
export function start(id, tws = 12, twa = 60, sea = 'bay', more = {}) {
  let theirs = null; try { theirs = more.opts ? JSON.parse(more.opts) : null; } catch { theirs = null; } if (theirs && (typeof theirs !== 'object' || Array.isArray(theirs))) theirs = null;
  const { from = 0, gust = 0.5, loaded = false, mix } = more, spec = fitted(id, theirs || chosen(loaded));
  if (!spec) return false;
  wx = new Weather({ tws: tws * KN, from, gust, sea: sea === 'flat' ? 'bay' : sea, flat: sea === 'flat' });
  if (mix) wx.setMix(mix);
  boat = new Boat(id, spec); seat(boat);
  crew = new Crew(boat);
  boat.reset({ heading: (from - twa + 720) % 360, speed: 3 });
  boat._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0);
  crew.prepare(tws);
  crew.holdWind(twa);
  fleet = new Fleet(boat, crew, wx);
  wakes.clear();
  room = null; lastWheel = null; load = theirs || chosen(loaded); menu = new Menu(boat, crew, wx, fleet, more);
  life = new Life(boat, wx, menu.life, (text, secs) => menu.say(text, secs));
  odd = new Odd(boat, wx, menu.hazards, (text, secs, level) => menu.say(text, secs, level), wakes); life.more = () => odd.H.groups;
  return true;
}

/** Her options as the web page's settings keep them. */
const chosen = (loaded) => (loaded ? { load: 'loaded' } : {});

export function stop() { boat = wx = crew = fleet = room = menu = life = odd = null; wakes.clear(); real.attach(null); }

/** Her sails where the boat's model has them: [height, metres forward of the stern] for each corner; the headsail is the one set now. */
export function rig() { return boat && rigOf(boat); }
function rigOf(boat) {
  const S = boat.spec, J = S.headsails?.[boat.c.headsail];                     // the one set now: the crew changes them with the wind
  // the traveller as sail/rig.js has it: half its track (m), and the most it lets the boom off with the sheet hard in (degrees)
  const W = sheeting(boat), own = W.main, track = own ? own.track : S.mono ? (S.fit?.track ?? 0.3) : S.hull.c * 0.75;
  // the headsail cars as sail/rig.js moves them: on a track each side, the leeward one forward or aft by lead (metres for lead = 1);
  // or a self-tacker's car on its track across the boat, at s + bow * t * t, out to half either side
  const T = J && W[J.id]?.track, lead = S.lwl < 6 ? 0.18 : S.mono ? 0.25 : 0.45;
  // the sails' cloth as sail/rig.js's Sail takes it: kind, flat area (m2) and the main's battens ({ n, full }, and hold as aero.js has it)
  // the side of her hull where it is widest, [t, s], for the sound of the water along her (a cat's outer side)
  const H = S.hull || {}, rows = (S.mono ? H.deckHalf : H.wl) || H.wl || H.deckHalf || [[S.lwl / 2, 1]], wide = rows.reduce((a, b) => (b[1] > a[1] ? b : a));
  // a shroud at about eye height, where sail/rig.js ties a strand of wool each side, [t, y, s]
  const F = S.fit || {}, shroud = F.shroud || (S.mono ? [0.93, 2.3, 4.4] : [S.hull.c * 1.12, S.hull.deck + 2.1, S.main.neck[1] - 1.7]);
  // a symmetric spinnaker's fittings, as sail/rig.js rigs them: a catamaran's tack lines go to her bows (beam: each bow off the
  // centreline); a monohull's pole stands on the mast's front at s, its downhaul to the deck, its lift up the mast, and the guy
  // is hauled down to the rail at her widest (rail: [half beam there, s]) before it runs aft
  const kite = (K) => {
    const P = K.pole, out = { foot: K.foot, beam: P.beam || 0, len: P.len || 0, s: P.s || 0, max: P.max, deck: S.hull.deck };
    if (!P.beam) {
      const s = F.shroud ? F.shroud[2] - 0.5 : S.main.neck[1] - 0.5, hd = S.hull.deckHalf || [[s, 1]];
      const half = hd.reduce((m, [x, t], i) => (i && x >= s && hd[i - 1][0] < s ? hd[i - 1][1] + (t - hd[i - 1][1]) * (s - hd[i - 1][0]) / (x - hd[i - 1][0]) : m), hd[0][1]);
      out.rail = [half - 0.08, s];
    }
    return out;
  };
  return { mono: !!S.mono, shroud, side: [(S.mono ? 0 : H.c || 0) + wide[1], wide[0]], main: { neck: S.main.neck, head: S.main.head, clew: S.main.clew, area: S.main.area, pivot: S.main.pivot ?? S.main.neck[1], throat: S.main.throat || null, mast: S.main.mast || S.main.head, battens: { ...boat.battens, hold: boat.hold }, track, carMax: boat.carMax },
    trysail: S.trysail ? { area: S.trysail.area, tack: S.trysail.tack, head: S.trysail.head, clew: S.trysail.clew } : null,
    jib: J ? { kind: J.kind, area: J.area, pole: !!J.pole, kite: J.pole ? kite(J) : null, tack: J.tack, head: J.head, clew: J.clew, stows: ['jibStow', `jibStow_${J.id}`], lead: T ? 0 : lead, self: T ? { s: T.s, half: T.half, bow: T.bow || 0 } : null } : null };   // stows: the model's pieces for this sail furled, as sail/rig.js hides them
}

/**
 * Move on by dt seconds, in steps of 1/60 s or less as the web app does. wheel: -1..1 to steer by hand, or null to leave the helm to the pilot.
 * Returns, flat for speed: the model's origin x, y, z (stern, centreline, waterline), her rotation as a quaternion x, y, z, w,
 * boom and jib angles (degrees, + to starboard), the side each sail sets on (-1 port, 1 starboard), boat speed (kn), heading,
 * heel (+ to starboard), true wind speed and angle, apparent wind speed and angle, the wheel (-1..1), mainsail up (0..1), headsail out (0..1);
 * then the rudder (radians, + turning her to starboard), the main and headsail sheets (the boom's and the headsail's wanted angle, degrees),
 * whether the crew trims (1) or you do (0), how much the main luffs and stalls (0..1), the same for the headsail, which headsail is set,
 * the traveller: how far it lets the boom off the centreline with the sheet hard in (degrees, 0 to rig().main.carMax),
 * and the headsail cars' lead (-1 right aft .. 1 right forward; the crew brings it back to the middle);
 * then what sail/rig.js shapes the sails from: how much of the main's luff the reefs leave set (0..1), the main's depth (0.6..1,
 * from the outhaul, backstay and cunningham) and twist (degrees, from the sheet against the traveller and the vang), the same
 * for the headsail (the lead deepens it and twists it), the apparent wind on each sail (m/s), and how many of the main's
 * battens are still curved the old way after a tack in light air;
 * then, for a symmetric spinnaker, the corner its pole (or a catamaran's tack line) holds to windward, [t, y, s], and the pole's side
 * (-1 port .. 1 starboard, in between while the crew gybes it); zeros for any other sail;
 * then how far down each daggerboard is now, port and starboard (0 up .. 1 down; a swing keel has both the same), how far down each
 * is wanted, the engines' throttle (-1 full astern .. 1 full ahead), how far the current has carried the water, x and z (m), and
 * her speed (kn) and course over the ground;
 * then whether you have the helm (1) or the pilot has (0), how much of the trysail is up (0..1) and its angle (as the boom's), and the whisker
 * pole: how far out (0 stowed .. 1), its foot on the mast and its end, [t, y, s] each.
 */
export function step(dt, wheel) {
  if (!boat) return null;
  // With friends aboard, or aboard a friend's boat, the wheel is whose hand last moved it (sail/mates.js): yours counts when it moves, not while it is only held.
  const M = room?.on ? room.mates : null, shared = !!M && (M.aboard || M.list.length > 0);
  if (wheel != null && boat.c.helm === 'hand') {
    const w = Math.max(-1, Math.min(1, wheel)), moved = lastWheel != null && Math.abs(w - lastWheel) > 0.004, mine = !shared || M.helm === M.net.id || (!M.aboard && !M.helm); lastWheel = w;
    if (mine || moved) boat.wheel = w; if (shared && moved && !mine && M.aboard) M.claim(); if (room) room.hands.steering = shared && moved;
  } else { lastWheel = null; if (room) room.hands.steering = false; }
  if (!(dt > 1e-4)) return stateOf(boat);      // a frame of no length, as the first may be: nothing has moved, and nothing can be divided by it
  const t = Math.min(dt, 0.1), n = Math.max(1, Math.ceil(t / STEP - 0.02)), h = t / n;      // whole frames, as the web page steps, so that time runs true at any frame rate
  const riding = !!M?.aboard;      // crew on a friend's boat: she is sailed where her skipper is, and only shown here; her hazards are her skipper's
  for (let i = 0; i < n; i++) { if (riding) { wx.step(h); room.ride(h); } else { if (room?.on) room.step(h); wx.step(h); menu.before(h); crew.update(h); odd.step(h); boat.step(h, wx); menu.after(); fleet.step(h); } }
  room?.frame(t); life.step(t, !!odd.now, menu.dark);
  wakes.step(t); wakes.add(boat, t, wx.carried); for (const e of near()) wakes.add(e.boat, t, wx.carried);
  wakes.rock(boat, wx, t); if (!room?.on) for (const e of near()) wakes.rock(e.boat, wx, t);      // in a room, each rocks in her own sailor's app
  return stateOf(boat);
}
function stateOf(boat) {
  const o = boat.origin(), q = boat.q, u = boat.out, sink = boat.spec.sink || 0, M = boat.sails.main, J = boat.sails.jib;
  const sh = boat.shape || { main: { depth: 1, twist: 0 }, jib: { depth: 1, twist: 0 } }, aws = M.aws ?? u.aws * 0.51, B = boat.battens;
  const aback = B.full && M.bent != null ? Math.abs((M.fill > 0 ? B.full : 0) - M.bent) : 0;      // as sail/rig.js works it out
  const K = boat.spec.headsails?.[boat.c.headsail], hold = K?.pole ? boat.poleEnd(K) : [0, 0, 0];
  const pole = whiskerOf(boat);
  return [o[0], o[1] - sink, o[2], q[0], q[1], q[2], q[3], boat.boom, boat.jib, boat.sails.main.side, boat.sails.jib.side,
    u.bsp, u.heading, u.heel, u.tws, u.twa, u.aws, u.awa, boat.wheel, boat.hoisted, boat.unfurled,
    boat.rudder, boat.c.mainSheet, boat.c.jibSheet, boat.c.autoTrim ? 1 : 0, M.luff, M.stall, J.luff, J.stall, boat.c.headsail, boat.c.car, boat.c.lead,
    boat.reefNow, sh.main.depth, sh.main.twist, sh.jib.depth, sh.jib.twist, aws, J.aws ?? aws, aback, hold[0], hold[1], hold[2], K?.pole ? boat.poleSide : 0,
    boat.boards[0], boat.boards[1], boat.c.boards[0], boat.c.boards[1], boat.c.throttle[0], wx.carried[0], wx.carried[1], u.sog, u.cog,
    boat.c.helm === 'hand' ? 1 : 0, boat.tryUp || 0, boat.tryAng || 0, ...pole];
}
const STOWED = [0, 0, 0, 0, 0, 0, 0];
/** The whisker pole as sail/rig.js draws it (_whisker): up from the foot of the mast to the clew as it is rigged, then with the clew. */
function whiskerOf(boat) {
  const P = boat.whisker, h = boat.spec.headsails?.[boat.c.headsail]; if (!h || !(P.out > 0.02) || !P.side) return STOWED;
  const there = boat.wing && boat.jib * P.side > 0 ? Math.abs(boat.jib) : 0, [m, e] = boat.whiskerAt(h, Math.max(there, boat.whiskerMin(h)), P.side), k = Math.min(1, P.out / 0.6), up = k * k * (3 - 2 * k);
  const start = [0, h.tack[0] + 0.35 - m[1], (h.tack[1] - m[2]) * 0.8]; return [P.out, ...m, ...m.map((v, i) => v + start[i] + (e[i] - v - start[i]) * up)];
}

/** Her headsails, as the web page's Sails page lists them; which one the crew wants set now (-1: none); and whether the crew picks. */
export function headsails() {
  if (!boat) return null;
  return { list: boat.spec.headsails.map((h) => ({ name: h.name, area: h.area, kind: h.kind })), want: crew.want, auto: !!crew.autoSail };
}

/** Set headsail i (-1: none) as the web page's Sails page does: the crew furls or drops the one set and sets it. null: the crew picks. */
export function setSail(i) { if (!crew) return; if (i == null) crew.autoSail = true; else crew.set(i); }

/** Trim a sheet by hand: which 'main' or 'jib', d degrees (+ eases, - sheets in). The crew stops trimming, as on the web page. */
export function sheet(which, d) { if (crew) crew.sheet(which === 'main' ? 'mainSheet' : 'jibSheet', d); }

/** Let the traveller down (+, to leeward) or pull it up (-, to windward) by d degrees. The crew stops trimming. */
export function lead(d) { if (crew) crew.tune('lead', d); }

export function traveller(d) { if (crew) crew.tune('car', d); }

/** The pages of the menu while she sails, [[id, name], ...]: the web page's own (menu.js). */
export function menuPages() { return PAGES; }
/** A page now, [[label, [[button, on, big, off], ...]], ...]. know: what the pages show that only the app knows (menu.js know). */
export function menuPage(page, know) { if (!menu) return []; menu.know(know || {}); return menu.show(page); }
/** Button i of row r of the page last asked for has been pressed; text is what it said. Returns what the app is asked to do itself, [[what, value], ...]. */
export function menuPress(r, i, text) { return menu ? menu.press(r, i, text) : []; }
/** The weather and the helm as they are now, for the app to keep (menu.js now), and the settings it draws by. */
export function menuNow() { return menu ? { ...menu.now(), ...prefs() } : null; }
/** The picture all round, moored or sailing: { id, sun: [bearing, height] }, or null when the sky and the land are drawn. */
export function surroundings() { return around(); }
const _spray = [];
/** Where her rails throw spray now (sail/wet.js): x, y and metres forward of the stern of each length of rail, boat space, and how much, 0 to 1 (green water coming over counts too, as on the web page). */
export function spray() {
  _spray.length = 0; if (!boat?.wet) return _spray;
  for (const e of boat.wet.edge) _spray.push(e.x, e.y, e.s, Math.max(e.spray, Math.min(1, e.green * 2)));
  return _spray;
}
/**
 * The light now, sailing or moored, for Heavens.swift (menu.js lightOf says what each number is): the sun and the moon where they
 * are at the Sky page's time, the sky's colours, clouds, rain and lightning, as src/sail/daylight.js works them out for the web page.
 * Once a frame: dt, seconds since the last.
 */
export function sky(dt) { const t = Math.min(Math.max(dt || 0, 0), 0.25); return menu ? menu.light(t) : idleLight(t); }
/**
 * What the sky is drawn from besides, which never changes: pattern, the clouds' (daylight.js cloudPattern: n by n, four bytes a
 * place); scale, how far across the pattern a cloud overhead is for each unit it lies off (sky.js cloudAt); and stars, five numbers
 * for each: where it is in the stars' own frame (a unit vector), how bright (sky.js: about 0.07 to 1.9) and how warm (-1 blue .. 1 orange).
 */
export function skyField() {
  const list = stars(900).flatMap((s) => [...s.v, Math.min(1.9, Math.max(0.07, 1.15 * Math.pow(10, -0.22 * (s.mag - 0.3)))), s.warm]);
  return { pattern: cloudPattern(), n: NT, scale: BASE / TILE, stars: list };
}
/** Begin again beside another boat in the room, by her id. */
export function alongside(id) { menu?.alongside(id); }
/** Come up or turn to starboard by d degrees, and tack or gybe: the Sail page's own buttons (crew.js nudge, turn). */
export function turnBy(d) { crew?.nudge(d); }
export function turn() { crew?.turn(); }
/**
 * The chart round (x, z), for her plotters: n rows of n heights of the ground over the water now (metres, below zero where there is water),
 * from x - half to x + half and z - half to z + half, the first row furthest north. null on the open sea, where there is no ground.
 */
export function chart(x, z, half, n) {
  if (!wx?.bed) return null; const out = new Array(n * n), at = (i) => ((i / (n - 1)) * 2 - 1) * half;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[j * n + i] = wx.bed(x + at(i), z + at(j));
  return out;
}
/** What holds her, or could: the lines and floats in the water, to draw (menu.js tackle), or null. */
export function tackle() { return menu ? menu.tackle() : null; }

/** Leave the trimming to the crew (true), or take it yourself (false). */
export function autoTrim(on) { if (boat) boat.c.autoTrim = !!on; }

/** What the crew would say now: luffing, stalled, too close to the wind... or ''. */
export function hint() { const a = crew?.advice(); return a ? a[0] : ''; }

/**
 * Where the sheets come to their winches, from sail/sheeting.js, as [t, y, s] (boat space, s forward of the stern):
 * main, the mainsheet's tails; jib, the set headsail's port and starboard winches, or null for a self-tacker (no winch).
 */
export function winches() {
  if (!boat) return null;
  const S = sheeting(boat), J = boat.spec.headsails[boat.c.headsail], H = J && S[J.id];
  const mirror = (p) => [-p[0], p[1], p[2]], last = (l) => l?.[l.length - 1];
  let jib = null;
  if (H && !H.track && H.stbd?.length) { const stbd = last(H.stbd); jib = { stbd, port: last(H.port) || mirror(stbd) }; }
  return { main: S.main?.ends || [], jib };
}

/**
 * How the sheets run, as sail/rig.js draws them, all [t, y, s] (boat space, s forward of the stern). r: the ropes' radius (m);
 * block: the size of the blocks it draws (m).
 * main: block, how far along the boom the sheet hangs (1 = the clew), and drop, how far under it; ends, the tails' lower ends
 * (with one, the two parts of the sheet are 3 cm either side of it); over, an edge it bears on: { s or t, y }, t < 0 on the port side only.
 * jib (the headsail set now, or null): for port and starboard, lead: where its sheet turns down (a self-tacker's track,
 * at the centreline), or deck: where to drop a line on to the deck for it, { t, s, from (height to drop it from), low (no lower) };
 * tails, the points it passes on its way aft, the winch or cleat last; over, as for main; fitted, the model has its own cars.
 * trysail, port and starboard: the quarter each of its sheets comes to, lead or deck as for the headsail; over, as for main; or null.
 */
export function sheets() {
  if (!boat) return null;
  const S = boat.spec, W = sheeting(boat), F = S.fit || {}, M = W.main, J = S.headsails?.[boat.c.headsail];
  const main = M ? { block: M.block, drop: M.drop ?? 0.1, ends: M.ends, over: M.over || null } : null;
  let jib = null;
  if (J) {
    const H = W[J.id], beam = S.mono ? 1.0 : S.hull.c, low = S.hull.deck - 0.1;
    const side = (sd) => {
      if (H?.track) return { lead: [0, H.track.y, H.track.s], tails: [] };
      if (H?.car) return { lead: sd < 0 && H.carPort ? H.carPort : [sd * H.car[0], H.car[1], H.car[2]], tails: sd < 0 && H.port ? H.port : (H.stbd || []).map(([t, y, s]) => [sd * t, y, s]) };
      if (J.kind === 'storm') return { deck: { t: sd * (S.mono ? Math.min(1.9, (F.lead ?? 0.95) + 0.15) : beam), s: J.clew[1] - 0.5, from: J.clew[0] + (S.mono ? 0.4 : 1), low }, tails: [] };
      const t = J.kind === 'jib' && !S.mono ? 0.9 : J.kind === 'genoa' && !S.mono ? 1.75 : S.mono ? (F.lead ?? 0.95) : beam * 1.12;
      const s = J.kind === 'jib' && !S.mono ? J.clew[1] - 0.25 : Math.max(S.mono ? (F.leadAft ?? 1.9) : 2.2, J.clew[1] - (S.mono ? 1 : 1.6));
      return { deck: { t: sd * t, s, from: J.clew[0] + (S.mono ? 0.4 : 2.2), low }, tails: [] };
    };
    jib = { port: side(-1), stbd: side(1), over: (H?.track || H)?.over || null, fitted: !!H?.fitted };
  }
  let trysail = null;
  if (S.trysail) {      // sheeted to the quarters, clear of the boom, where the light sails are
    const light = S.headsails.filter((h) => !h.pole && (isLight(h.kind) || h.kind === 'code0')).map((h) => W[h.id]).filter(Boolean).at(-1), Q = W.trysail?.car || light?.car;
    const at = (sd) => (Q?.[1] ? { lead: [sd * Q[0], Q[1], Q[2]] } : { deck: Q ? { t: sd * Q[0], s: Q[2], from: S.hull.deck + 1.2, low: S.hull.deck - 0.1 } : { t: sd * (S.mono ? (F.traveller ? S.hull.deckHalf[0][1] * 0.85 : 0.8) : S.hull.c + 0.5), s: S.mono ? 1 : 1.6, from: S.hull.deck + 1.2, low: S.hull.deck - 0.1 } });
    trysail = { port: at(-1), stbd: at(1), over: W.trysail?.over || null };
  }
  return { r: S.mono ? 0.005 : 0.008, block: S.mono && S.lwl < 9 ? 0.026 : 0.042, main, jib, trysail };
}

/** Take the wheel yourself. */
export function steerByHand() { if (boat) { crew.job = null; boat.c.helm = 'hand'; } }

/** Let the pilot hold the angle to the wind she is on now (or twa). */
export function holdWind(twa) { if (boat) crew.holdWind(twa); }

/** Bear away (+) or come up (-) by d degrees of wind angle, the pilot holding the new angle. */
export function nudge(d) {
  if (!boat) return;
  const c = boat.c;
  if (c.helm !== 'wind') crew.holdWind();
  const side = Math.sign(c.target) || 1;
  c.target = side * Math.max(30, Math.min(180, Math.abs(c.target) + d));
}

/** Tack or gybe: the same angle to the wind on the other side. */
export function tack() {
  if (!boat) return;
  if (boat.c.helm !== 'wind') crew.holdWind();
  boat.c.target = -boat.c.target;
}

/** Change the wind's strength, in knots. The waves build or die down to suit it over a minute or so, as at sea. */
export function wind(tws) { if (wx && !room?.net.guest) { wx.tws = tws * KN; crew.prepare(tws); } }

/** Change the sea: 'flat', 'sheltered', 'bay' or 'open'. The waves grow into it, or die away, over a minute or so. */
export function sea(kind) { if (wx && !room?.net.guest) { wx.flat = kind === 'flat'; if (!wx.flat) wx.sea = kind; } }

/** Turn the wind to blow from here (degrees); the waves turn with it, as when the web page's Weather page sets it. */
export function windFrom(from) { if (wx && !room?.net.guest) wx.from = wx.waveFrom = ((from % 360) + 360) % 360; }

/** How gusty the wind is: 0 none, 0.5 some, 1.1 squally. */
export function gusts(g) { if (wx && !room?.net.guest) wx.gust = Math.max(0, g); }

/** The current: kn knots, running towards `to` degrees. It carries the water, its waves and the boat with it. */
export function current(kn, to) { if (menu && !room?.net.guest) menu.world.setCurrent(kn, to); }

/** The engines, both together: -1 full astern .. 1 full ahead, 0 stopped. */
export function throttle(t) { if (boat) boat.c.throttle = [t, t].map((v) => Math.max(-1, Math.min(1, v))); }

/** Daggerboards, or a swing keel: which = 0 port, 1 starboard, null both; v = 1 down .. 0 up. */
export function board(which, v) { crew?.board(which, v); }

/**
 * What she has to sail with besides her sails: engines, how many; and boards, or null if she has none to raise: name; two, one in
 * each hull to raise apart; up and down, how deep they reach (m below the waterline); and for drawing the blade of a board of which
 * the model has only the head: c, how far off the centreline, s, how far forward of the stern, chord, and root, the hull's bottom (m).
 */
export function gear() {
  if (!boat) return null;
  const S = boat.spec, K = S.keel;
  return { engines: S.engine?.n || 0, boards: !crew.hasBoards ? null : { name: !S.mono ? 'Daggerboards' : K.kind === 'board' ? 'Daggerboard' : 'Swing keel', two: !S.mono, up: K.draftUp, down: K.draft, c: S.mono ? 0 : S.hull.c, s: K.s, chord: K.chord, root: boat.hull.tMax - 0.08 } };
}

/**
 * What the web page's Model view shows of a boat, whether or not she is sailing: loads, whether she can be loaded for a passage;
 * sink, how much deeper she floats as asked (m); figures, rows of [name, value, note]; and polars: each wind speed (tws, knots) and
 * angle (twa), her speed there (speed[i][j], knots) and the headsail for it (sail[i][j], by name), and the diagram's rings, one every
 * step knots out to rim; or null. loaded: as she is for a passage. loa, beam: her model's, if known (m).
 */
export function about(id, loaded = false, loa = 0, beam = 0) {
  const spec = fitted(id, chosen(loaded)), P = spec && POLARS[spec.polar || LIKE[id] || id];
  if (!spec) return null;
  return { loads: !!spec.variants?.load, sink: spec.sink || 0, figures: figures(spec, { loa, beam }).map(([name, value, note]) => [name, value, note || '']),
    polars: P ? { tws: TWS, twa: TWA, speed: P.speed, sail: P.sail.map((r) => r.map((k) => spec.headsails[k]?.name || (spec.headsails.length ? '' : 'Mainsail'))), ...rings(P) } : null };
}

const _waves = new Array(1 + WAVES * 4).fill(0);
/**
 * The waves as the sea's shader takes them (sail/sea.js), for a sea centred at (cx, cz): the significant wave height
 * (m), then for each wave kx, kz (rad/m), amplitude (m) and its phase at the centre now, so that the height at a point
 * (x, z) from the centre is the sum of amplitude * cos(kx x + kz z + phase). Phases are worked out here, in double precision.
 */
export function waves(cx, cz) {
  if (!wx) return null;
  const ox = cx - wx.carried[0], oz = cz - wx.carried[1], TAU = 2 * Math.PI;
  _waves[0] = wx.hs;
  wx.waves.forEach((c, i) => { const o = 1 + i * 4; _waves[o] = c.kx; _waves[o + 1] = c.kz; _waves[o + 2] = c.a; _waves[o + 3] = (c.kx * ox + c.kz * oz - c.w * wx.t + c.phase) % TAU; });
  return _waves;
}

/**
 * The gusts, to draw on the water (Gusts.swift) as sail/sea.js does: the puffs of wind that have landed within `reach` metres of (cx, cz), a
 * place in the world, from the physics' own list of them (weather.js puffs). Six numbers, then five for each puff:
 *   how gusty it is (weather.js gust); what the wind between puffs is short of the mean (a share of it); the way the mean wind
 *   blows, east and south (a unit vector); how fast a puff's air runs outward against what it adds along the wind (PUFF.out); how many puffs;
 *   then for each: metres east and south of that place, how far it has spread (metres), its strength now, the angle its fingers are turned by.
 * The wind at a point is the mean wind times (1 - the lull + g), plus o: for each puff the point is within, with d the way to the point from
 * its middle and s the share of its spread that is, k = (1 - s^2)^2 * strength * fingers (weather.js fingers); g is the sum of k, o the sum of d * k * out / spread.
 * tools/check.js adds them up that way and compares with gustAt below. At most PUFFS of them.
 */
const PUFFS = 96, _puffs = new Array(6 + 5 * PUFFS).fill(0);
export function puffs(cx, cz, reach = 560) {
  if (!wx) return null;
  const d = (wx.from + wx.shift + 180) * Math.PI / 180;
  _puffs[0] = wx.gust; _puffs[1] = wx.gust * PUFF.lull; _puffs[2] = Math.sin(d); _puffs[3] = -Math.cos(d); _puffs[4] = PUFF.out; _puffs[5] = wx.puffs(cx, cz, reach, _puffs, 6, PUFFS);
  return _puffs;
}

/** The gust the wind has at a place in the world, as the sails feel it (+0.25: a quarter more wind): what puffs must add up to (tools/check.js). */
export function gustAt(x, z) { return wx ? wx.gustAt(x, z) : 0; }

const wakes = new Wakes();
/** The boats' wakes, for Wake.swift: its own arrays (src/sail/wake.js), which stay the same ones, and how they are laid out. */
export function wakeArrays() { const { past, table, sources, trails } = wakes; return { past, table, sources, trails, slots: SLOTS, places: PAST, stride: STRIDE, angles: ANGLES, widest: WIDEST, speeds: SPEEDS, speed: SPEED, cusp: CUSP }; }
/** List the wakes within reach of (x, z), a place in the world, in `sources` and `trails`: [the time, how many sources, how many trails, a number that goes up when the table changes, that place on the drifting water]. */
export function wakesNear(x, z, reach) { if (!wx) return [0, 0, 0, 0, 0, 0]; const u = x - wx.carried[0], w = z - wx.carried[1]; wakes.list(u, w, reach); return [wakes.now, wakes.nSources, wakes.nTrails, wakes.fresh, u, w]; }

// ---------------------------------------------------------------- other boats, and racing them (fleet.js)

/** Put n other boats in the water near her, like her or (mixed) of those in `ids` nearest her in size. */
export function muster(n, mixed, ids) { if (!fleet) return; menu.company = { n, mixed: !!mixed }; fleet.muster(n, !!mixed, ids); }
/** Each of the other boats: { id, name, boat (which model), top (her masthead's height, m) }. */
export function others() { return near().map((e) => ({ id: e.id, name: e.name, boat: e.boat.id, top: e.boat.spec.main.head[0] })); }
const near = () => (room?.on ? room.seen : fleet ? fleet.others : []);
/** How they lie now: what step() returns for yours, for each in turn, end to end. */
export function othersNow() { const out = []; for (const e of near()) for (const v of stateOf(e.boat)) out.push(v); return out; }
/** rig() for the i-th of them. */
export function otherRig(i) { const e = near()[i]; return e ? rigOf(e.boat) : null; }

/** What there is to choose from in laying a race. */
export function raceChoices() { return choices(); }
/** Lay a course and begin the sequence: card, beat, start and prep as raceChoices has them. Returns why not, or ''. */
export function race(card, beat, start, prep) { return fleet ? fleet.begin({ card, beat, start, prep }) : ''; }
/** Ask the committee to 'skip' to the next signal, 'postpone', 'resume', 'abandon', or 'stop': take the course away. */
export function raceAsk(what) { fleet?.ask(what); }
/** What the committee has in the water, flat (fleet.js view), or null. */
export function raceView() { return fleet ? fleet.view() : null; }
/** The race in words, for the panel (fleet.js status), or null. */
export function raceStatus() { return fleet ? fleet.status() : null; }
/** What there is to say and hear since this was last asked: [{ text, secs, level } or { sounds: [[when, how long], ...], far } or { bump }]. */
export function heard() { return fleet ? fleet.heard() : []; }

// ---------------------------------------------------------------- sailing with other people (together.js)

/**
 * Join a room by its code or a link to it, or with none open a new one, whose code is made from `bytes`, 8 random numbers 0..255.
 * who: { name, allow (what a race you host allows, race.js ALLOWS), relay (another one, for trying things out) }; models: the boats the app can draw.
 * Returns why not, or ''. The other boats and the race are then asked for as above.
 */
export function together(code, bytes, who, models) {
  if (!fleet) return 'Set sail first.';
  room?.leave(); room = fleet.room ||= new Together(fleet, models); sayWho(who.name, who.allow); room.opts = load; menu.lend(room); return room.join(code, bytes, who.relay);
}
/** Your name, as the others see it, and what a race you host allows (left out: as the Race page has it). */
export function sayWho(name, allow = settings.raceAllow) { if (room) Object.assign(room, { name: name || '', allow }); }
export function leaveRoom() { room?.leave(); }
/** Friends as crew on one boat (sail/mates.js). To go aboard boat `id`: what to start again with, { boat, opts, word }, or why not (a string). */
export function crewGo(id) { return room?.on ? room.aboard(id) : 'You are not in a room.'; }
/** Having started again in her boat and joined the room again: look for her by her word, and go aboard. */
export function crewSeek(word) { room?.mates.seek(word); }
/** 'leave': back to a boat of your own (Swift starts again in it when status().crew.back says so). 'ashore': put crew member `id` ashore. 'open': whether friends may come aboard (on). */
export function crewDo(what, v) { const M = room?.mates; if (what === 'open') changeSettings({ takeCrew: !!v }); else if (!M) return; else if (what === 'leave') { if (M.aboard || M.asking) M.leave(); if (!room.back) room.back = { why: '' }; } else if (what === 'ashore') M.dismiss(v); }
/** For the panel (together.js status), or null when you sail alone. */
export function roomStatus() { return room ? room.status() : null; }
/** The network is Swift's: what to send, and what has come (together.js out and hear). */
export function roomOut() { return room ? room.out() : null; }
export function roomHear(n, kind, what) { room?.hear(n, kind, what); }
/** Voice (voice.js): 'start', 'stop', 'open' (whether boats nearby hear you without the button), 'talk' (on the radio or off it), 'press' (the radio's button, down or up) or 'tap' (it was let go where it was pressed). */
export function voiceDo(what, on) { const v = room?.voice; if (!v) return; if (what === 'start') v.start(); else if (what === 'stop') v.stop(); else if (what === 'open') v.setOpen(!!on); else if (what === 'press') v.press(!!on); else if (what === 'tap') v.tap(); else if (what === 'talk') v.talk(!!on); }
/** The connections and the microphone are Swift's: what to do with them, and what has come of it (voice.js out and news). */
export function voiceOut() { return room ? room.voice.out() : null; }
export function voiceNews(n, kind, what) { room?.voice.news(n, kind, what); }
/** Each frame: how each voice is to be heard, seven numbers for each (voice.js ears). */
export function voiceEars() { return room ? room.voice.ears() : []; }
/** For the panel and the radio's button (voice.js status), or null when you sail alone. */
export function voiceStatus() { return room?.on ? room.voice.status() : null; }
/** The islands a room is sailed among, to draw (together.js islands). */
export function isles() { return islands(); }

// ---------------------------------------------------------------- sea life (life.js)

/** The kinds of animal there are, [[name, the most at once, where its own begin in lifeArray()], ...], and how many numbers lifeArray() has for each animal. */
export function lifeKinds() { return { kinds: kinds(), stride: LIFE_STRIDE }; }
/** A kind's shape and colours, made the first time one turns up (life.js shape), or null. */
export function lifeShape(kind) { return life ? life.shape(kind) : null; }
/** Where every animal is, as lifeNow() last left it: one array for as long as she sails. */
export function lifeArray() { return life ? life.animals : null; }
/** Fill lifeArray() for a sea drawn round (cx, cz); returns how many of each kind there are, and then the blows and splashes since (life.js now). */
export function lifeNow(cx, cz) { return life ? life.now(cx, cz) : []; }

// ---------------------------------------------------------------- hazards (hazards.js)

/** The hazards' things as they are now, about the sea's centre (cx, cz), for Hazards.swift: how many there are in propArray(), each of propStride() numbers (props.js). dt: the frame's length. */
export function hazardFrame(dt, cx, cz) { return odd ? odd.frame(dt, cx, cz) : 0; }
export function propArray() { return odd ? odd.props.items : null; }
export function propStride() { return PROP_STRIDE; }
/** Is anything of theirs about: a hazard, or the smoke one has left. */
export function hazardBusy() { return !!odd && (!!odd.now || !odd.H.quiet || !!odd.view.busy); }
export function hazardSmoke() { return odd ? odd.smoke() : null; }
/** One of their shapes, by its number in propArray(): its points, normals, colours and triangles, as three.js has them (props.js geometry). */
export function propShape(id) { return odd ? odd.props.geometry(id) : null; }
/** What they do to the water, for the sea's kernel, and the spray they throw (hazards.js field, spray). */
export function hazardField(cx, cz) { return odd ? odd.field(cx, cz) : []; }
export function hazardSpray(cx, cz) { return odd ? odd.spray(cx, cz) : []; }
/** Bring one on, as the Hazards page does (src/sail/hazards.js HAZARDS has their names). Returns why not, or null. */
export function hazardStart(kind) { return odd ? odd.H.start(kind, boat) : 'Set sail first.'; }

// Real places (place.js). Swift says it is there to fetch things; each frame it takes what is to be fetched and gives back what it has;
// and it asks what land there is to draw: the place, and a piece of it at a time.
export function online(on) { setOnline(on); }
export function netNow(dt) { return net(dt); }
export function netGot(id, status, body, n) { fetched(id, status, body, n); }
export function land() { return landNow(); }
export function landPiece(x, z, fresh) { return landNext(x, z, !!fresh); }
export function landmarks() { return landMarks(); }

