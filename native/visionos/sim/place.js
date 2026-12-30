// Real places in the app: the chart of anywhere on Earth, its weather now, and its land to draw, as on the web page.
// What a place is comes from src/sail/terrain.js, which the web page's place.js draws with canvases and three.js. JavaScriptCore
// has neither, nor a network: Swift (Places.swift) fetches what is asked for here and hands it back, and paints the photographs
// of the land itself; the water is painted here (src/sail/raster.js). The weather is the web page's own src/sail/live.js, which
// finds the `fetch` it expects below. What happens on arriving and while sailing there is as src/sail/app.js has it (goTo, takeLive,
// surroundings).

import { G, CH, SPAN, COAST, BED, CREDIT, PLACES, Ground, frame, tileUrl, bedUrl, demUrl, photoUrl, coastTile, bedTile, heights } from '../../../src/sail/terrain.js';
import { Raster } from '../../../src/sail/raster.js';
import { liveWeather, stream } from '../../../src/sail/live.js';
import { Tide } from '../../../src/sail/tide.js';
import { KN } from '../../../src/sail/weather.js';
import { settings } from '../../../src/settings.js';
import { marks } from './landmarks.js';

// ------------------------------------------------------------- the network and the clock, through Swift

const asked = [], waiting = new Map(), timers = []; let ids = 0, clock = 0, online = false;
/** Ask Swift for an address. kind: 'text'; 'bytes'; 'pixels', a picture as four bytes a pixel; 'photo', a picture Swift keeps for the land (more: which place, and where it goes). Resolves to { status, body, n }; status 0 when it could not be had. */
const ask = (url, kind, more = []) => new Promise((done) => { const id = ++ids; waiting.set(id, done); asked.push([id, url, kind, ...more]); });
/** Each frame, from Swift: the timers run on by dt seconds, a chart being made is worked on, and what is to be fetched now comes back: [[id, url, kind, ...], ...]. */
export function net(dt = 0) {
  clock += dt; for (let i = 0; i < timers.length;) { const t = timers[i]; if (t.at <= clock) { timers.splice(i, 1); t.f(...t.args); } else i++; }
  if (shaping?.g.work(6)) { const s = shaping; shaping = null; s.done(); }
  return asked.splice(0);
}
/** What Swift fetched. body: text, or bytes (a Uint8Array), or nothing; n: a picture's width. */
export function fetched(id, status, body, n) { const done = waiting.get(id); waiting.delete(id); done?.({ status, body, n }); }
/** Swift is there to fetch things (or, in a check, something that answers as it would). Without it the app offers no real places. */
export function setOnline(on) { online = !!on; }

// what src/sail/live.js expects of a web page
{
  const g = globalThis;
  g.fetch = async (url) => { const r = await ask(String(url), 'text'); if (!r.status) throw new Error('no answer'); return { status: r.status, ok: r.status >= 200 && r.status < 300, json: async () => JSON.parse(r.body), text: async () => r.body }; };
  g.setTimeout = (f, ms = 0, ...args) => { const id = ++ids; timers.push({ id, f, args, at: clock + ms / 1000 }); return id; };
  g.clearTimeout = (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); };
  g.AbortController ||= class { constructor() { this.signal = {}; } abort() {} };      // Swift gives up by itself
  g.URL ||= class { constructor(u) { this.host = (/^\w+:\/\/([^/?#]+)/.exec(u) || [])[1] || ''; } };
  g.console ||= { log() {}, warn() {}, error() {} };
}

async function get(url, kind, more, tries = 2) {
  for (let k = 0; ; k++) { const r = await ask(url, kind, more); if (r.status === 404 || r.status === 204) return null; if (r.status >= 200 && r.status < 300) return r; if (k + 1 >= tries) throw new Error(`${r.status} from ${url}`); }
}

// ------------------------------------------------------------- fetching a place

let shaping = null;                                       // the ground being worked out a little each frame: { g, done }
/** Fetch everything and build the place, as place.js's loadPlace. tag: which place this is, for the photographs Swift keeps. */
async function load(lat, lon, name, tag, { high, progress }) {
  const F = frame(lat, lon), sea = new Raster(G), bed = BED.map((d) => ({ d, g: new Raster(G) })), names = [], land = new Float32Array(G * G);
  const tiles = JSON.parse((await get(COAST, 'text')).body).tiles[0];
  let done = 0; const jobs = [], job = (f, need) => jobs.push((async () => { try { await f(); } catch (e) { if (need) throw e; } progress(++done / jobs.length); })());
  for (const t of F.coast) job(async () => coastTile((await get(tileUrl(tiles, t), 'bytes'))?.body, t, (t, rings, salt) => sea.fill(t, rings, salt ? 1 : 0), names), true);
  for (const t of F.bed) job(async () => bedTile((await get(bedUrl(t), 'bytes'))?.body, t, (i, t, rings) => bed[i].g.fill(t, rings)));
  for (const t of F.dem) job(async () => { const r = await get(demUrl(t), 'pixels'); if (r?.body && r.n > 0) heights(land, t, r.body, r.n); });
  for (const t of F.photo) job(async () => { await get(photoUrl(t), 'photo', [tag, t.u, t.v, t.s]); });
  await Promise.all(jobs);
  const g = new Ground({ high: Math.max(0.5, await high), lat: F.lat, lon: F.lon, name, k: F.k, X0: F.X0, Y0: F.Y0, sea: sea.bytes(), bed: bed.filter((b) => b.g.any).map((b) => ({ d: b.d, a: b.g.bytes() })), land, names: names.sort((a, b) => a.rank - b.rank).slice(0, 60), light: false }, true);
  progress(2); if (shaping) shaping.done(); await new Promise((ready) => { shaping = { g, done: ready }; });
  return g;
}

// ------------------------------------------------------------- being there

let menu = null, place = null, tide = null, live = null, liveAt = 0, going = 0, tag = 0, beat = 0, edge = false, start = null, liveSky = false;
const drawn = new Map();                                  // the pieces of the land Swift has, and how fine: key -> { step, keep }
const say = (text, secs = 6, level = 0) => menu?.say(text, secs, level);

export const real = {
  get place() { return place; }, get live() { return live; }, get liveSky() { return liveSky; }, get online() { return online; }, places: PLACES, credit: CREDIT, marks,
  /** The ground at a spot, metres above mean sea level. */
  ground: (x, z) => place.ground(x, z),
  /** A new sail (sim.js start): the place she was at is still there. */
  attach(m) { menu = m; if (m && place) { settle(m); const at = place.berth(m.wx.from) || start; if (at) m.put(at); } },
  /** Where a boat starts here: the berth, into this wind. */
  berth: (from) => place?.berth(from) || start,
  goTo, leave, setLive, step,
};

/** Make a menu's sea this place's: its ground, its tide and its weather. */
function settle(m, L = null) {
  m.islands = false; m.balls = null; m.own.tide = tide; m.wx.bed = m.bed; m.own.setCurrent(tide.on ? null : 0); if (L) takeLive(L); else if (live) m.wx.live = { own: live.own, swell: live.swell };
  place.level = tide.level; shelter(m);
}

/** Sail somewhere real: fetch its chart and its weather now, and put the boat there (app.js goTo). */
async function goTo(lat, lon, name) {
  if (!online || !menu) return false; if (menu.room) { say('A room is sailed among the made-up islands.', 6); return false; } if (menu.stays()) return false;
  const turn = ++going; let last = -1; say(`Fetching the chart of ${name}…`, 60);
  const weather = liveWeather(lat, lon).catch(() => null);
  const high = Promise.race([weather.then((L) => (L?.tide ? Math.max(...L.tide.level) : L ? 0.5 : 1)), new Promise((r) => setTimeout(r, 9000, 1))]);
  let p, L;
  try { [p, L] = await Promise.all([load(lat, lon, name, turn, { high, progress: (f) => { const pc = Math.floor(f * 10) * 10; if (turn === going && pc !== last) { last = pc; say(f > 1 ? `Drawing the chart of ${name}…` : `Fetching the chart of ${name}… ${pc}%`, 60); } } }), weather]); } catch (e) { if (turn === going) say(`The chart of ${name} could not be fetched. Check the connection and try again.`, 8, 1); return false; }
  if (turn !== going || !menu) return false; if (menu.room || menu.stays()) { say('', 0); return false; }
  const T = new Tide(); T.follow(L?.tide || null, Date.now() / 1000, L?.zone ?? Math.round(lon / 15) * 3600); p.level = T.level;
  const at = p.berth(menu.wx.from); if (!at) { say(`There is no water to sail on near ${name}.`, 8, 1); return false; }
  place = p; tide = T; live = null; tag = turn; start = at; drawn.clear(); edge = false; marks.lay(p); settle(menu, L); menu.restart();
  say(L ? `${name}. Wind now ${Math.round(L.wind.kn)} knots.${L.wind.kn < 4 ? ' Use the engines, or set your own wind under Weather.' : ''}` : `${name}. The live weather could not be fetched.`, 7); return true;
}

/** Away from the real place: the menu goes on to the open sea or the islands. */
function leave() {
  going++; liveSky = false; if (!place) return; place = tide = live = start = null; drawn.clear(); marks.lay(null);
  if (menu) { menu.wx.live = menu.wx.lee = null; menu.own.tide = new Tide(); menu.own.setCurrent(0); menu.balls = null; }
}

/** The weather as it is there now, the sky's too (app.js takeLive). */
function takeLive(L) {
  const wx = menu.wx; live = L; liveAt = clock; wx.live = { own: L.own, swell: L.swell }; wx.flat = false; wx.mix = 'regular'; wx.sea = 'open';
  wx.tws = Math.max(1, L.wind.kn) * KN; wx.from = L.wind.from; wx.waveFrom = L.own?.from ?? L.wind.from; wx.gust = Math.min(1.1, Math.max(0.1, (L.wind.gust - L.wind.kn) / Math.max(10, L.wind.kn) / 0.45));
  if (L.sky) { menu.own.sky.set(L.sky, !liveSky); liveSky = true; }
  if (L.tide && place && !tide.on) { tide.follow(L.tide); menu.own.setCurrent(null); }
}
/** Follow the real weather at the boat, or keep what there is and change it by hand (app.js setLive). */
async function setLive(on) {
  if (!menu) return; if (!on) { live = menu.wx.live = null; liveSky = false; return; } if (!place) return;
  liveAt = clock; const p = place, [lat, lon] = p.toLatLon(menu.boat.p[0], menu.boat.p[2]);
  try { const L = await liveWeather(lat, lon); if (place === p && menu) takeLive(L); } catch (e) { say('The live weather could not be fetched.', 6); }
}

/** What the land does to the sea where the boat is: shelter from the waves. */
function shelter(m) { const wx = m.wx, [x, , z] = m.boat.p; if (place.inside(x, z)) wx.lee = { own: place.fetch(x, z, wx.waveFrom), swell: place.fetch(x, z, wx.live?.swell?.from ?? wx.from) }; }
/** Each step at a real place, after the tide has moved on (app.js surroundings): slack water in the shallows, shelter, the weather again every quarter of an hour, and the edge of the chart. */
function step(m, dt) {
  const b = m.boat, [x, , z] = b.p, C = m.own.current, k = Math.min(1, Math.max(0.15, (m._depth(x, z) - 1) / 7)); place.level = tide.level; m.wx.flow = stream(C.kn * k, C.to);
  if (!!settings.landmarks !== marks.shown) marks.lay(place); marks.overhead(m, dt, tide.level);      // the Place page shows them, or not
  if ((beat += dt) < 0.5) return; beat = 0; shelter(m);
  if (live && clock - liveAt > 15 * 60) setLive(true);
  if (!place.inside(x, z, 900) && !edge) { edge = true; say('You are near the edge of this chart. Choose Place, then “Chart round the boat”.', 10); } else if (place.inside(x, z, 1500)) edge = false;
}

// ------------------------------------------------------------- the land, for Swift to draw

/** The place there is now: { tag, name, level: how high the tide stands, half: metres from its middle to its edge, marks: which laying-out of its landmarks (0: none) }, or null. */
export function landNow() { return place ? { tag, name: place.name, level: tide.level, half: place.half, marks: marks.n } : null; }
/** What stands there, to draw (landmarks.js mesh()), or null. */
export function landMarks() { return place ? marks.mesh() : null; }
/**
 * A piece of the land that is to be drawn, or drawn finer or coarser, with the boat at (x, z): the nearest first, one at a call.
 * { key, step, pos, nor, uv, idx } as terrain.js's chunk() has them, in typed arrays; { key, gone: true } for a piece all under water;
 * null when nothing is to be changed. fresh: Swift has none of it yet.
 */
export function landNext(x, z, fresh) {
  if (!place) return null; if (fresh) drawn.clear(); let best = null;
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const [step, keep, r] = place.detail(i, j, x, z), key = j * CH + i, now = drawn.get(key); if (now && (now.step === step || (now.step < step && r < now.keep))) continue; if (!best || r < best.r) best = { i, j, key, step, keep, r }; }
  if (!best) return null; const { i, j, key, step, keep } = best, c = place.chunk(i * SPAN, j * SPAN, step); drawn.set(key, { step, keep });
  return c ? { key, step, pos: new Float32Array(c.pos), nor: new Float32Array(c.nor), uv: new Float32Array(c.uv), idx: new Uint32Array(c.idx) } : { key, gone: true };
}
