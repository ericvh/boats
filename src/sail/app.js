// The sailing simulator: puts the boat model, the physics, the sea and the person together.

import * as THREE from 'three';
import { makeEnvironment } from '../env.js';
import { makeMaterials } from '../materials.js';
import { Kit, SHUT, LARGE, SALOON, ALL } from '../kit.js';
import { BOATS, IMPORTS, START } from '../boats/registry.js';
import { cleanCustom, dressed, extrasToTell } from '../boats/custom.js';
import { harbor, fillPicker, mountHarbor } from '../harbor.js';
import { SAILING, fitted } from './specs.js';
import { adopt } from './adopt.js';
import { mountImporter } from '../boats/import-ui.js';
import { mountBackup } from '../backup-ui.js';
import { settings, changeSettings, onSettings } from '../settings.js';
import { applyOptions, optionsChosen } from '../options.js';
import { XR_FEATURES, carryOn } from '../xrui.js';
import { Look, cleanLook } from './look.js';
import { Feedback, mountDeveloper } from '../feedback.js';
import { mountBuild } from '../build.js';
import { boatOpened, countVR, mountVisits } from '../visits.js';
import { Boat, wrap } from './boat.js';
import { Weather, MIXES, KN } from './weather.js';
import { Sea, hullMap, roofMap } from './sea.js';
import { Lighting, NavLights } from './lights.js';
import { Rain } from './rain.js';
import { Spray } from './spray.js';
import { TackleView } from './tackle.js';
import { SeaLife, KINDS, whereabouts } from './life.js';
import { Creatures } from './creatures.js';
import { Hazards, details } from './hazards.js';
import { HazardView } from './hazards-view.js';
import { Race, STARTS, FINISH, cleanShared, cleanRan, standings } from './race.js';
import { ratingOf } from './phrf.js';
import { Meet } from './meet.js';
import { WHY } from './rules.js';
import { Committee } from './committee.js';
import { Office } from './office.js';
import { OfficeView } from './office-view.js';
import { Stars, scatter } from './stars.js';
import { StarView } from './stars-view.js';
import { Buoys } from './buoys.js';
import { clubCourse, CLUBS } from './coursecard.js';
import { Moorings, findField } from './moor.js';
import { Sky, SKIES, CALM } from './sky.js';
import { when } from './heavens.js';
import { Rig } from './rig.js';
import { Chart, depthAt, charted, setPlace, setLevel, setUnseen } from './chart.js';
import { Tide } from './tide.js';
import { loadPlace, position, PLACES, CREDIT } from './place.js';
import { liveWeather, findPlaces, stream } from './live.js';
import { Landmarks } from './landmarks-view.js';
import { airDraft } from './landmarks.js';
import { Crew, bestAngles } from './crew.js';
import { everyone } from './crew-list.js';
import { Sound } from './sound.js';
import { Hud } from './hud.js';
import { Player } from './player.js';
import { Screens, Track, ChartOverlay } from './screens.js';
import { SKYBOXES, LEAST, skybox } from './skybox.js';
import { surf, onshore, AHEAD } from './surf.js';
import { reef, coralAt } from './coral.js';
import { ISLANDS, share, shareLink } from './share.js';
import { Net, relayFor, isLocal, roomCode, cleanRoom, packPose, poseWorld } from './net.js';
import { backupFor } from './nats.js';
import { Others } from './others.js';
import { Voice } from './voice.js';
import { Mates } from './mates.js';
import { planCourse, PLAN_BOAT, PLAN_NAME } from './plan.js';
import { worldKey, worldTag, signature, packWorld, cleanWorld, followWorld } from './world.js';
import { cleanDesign, designKey, thingsOf, startOf, afloat, fits, designs } from './designs.js';
import { Designer } from './designer.js';
import { reshape } from './screens.js';
import { setIslands } from './chart.js';

Kit.split = true;                                        // keep booms, stowed sails and wheels as separate pieces

const $ = (id) => document.getElementById(id), params = new URLSearchParams(location.search);
// quest: the lighter settings for standalone headsets (or ?light anywhere); ?full keeps the full ones on a headset, to see what they cost.
const standalone = /OculusBrowser|Quest|Pico/i.test(navigator.userAgent), quest = (standalone || params.has('light')) && !params.has('full');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.8;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = quest ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); if (standalone || quest) renderer.xr.setFoveation(1);
document.body.prepend(renderer.domElement);

const FAR = 5200;                                        // metres: beyond where the made-up islands are lost in the haze (sky.reach), or they would be seen cut through
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.06, FAR), rig = new THREE.Group();
rig.add(camera); scene.add(rig);
const env = makeEnvironment(renderer, scene, { shadowSize: quest ? [2048, 2048] : [4096, 4096] });
scene.remove(env.ocean); scene.fog = new THREE.Fog(0xbcd3e2, 500, 4600);
const sky = new Sky(renderer, scene, env, quest), sea = new Sea(sky.u, env.ocean.material.uniforms.uDeep, quest), chart = new Chart(), rain = new Rain(scene, quest), spray = new Spray(scene, sea, quest), sound = new Sound(), materials = makeMaterials();
scene.add(sea.mesh, chart.group);

// Where a person stands to steer each boat
const HELM = { perfcat54: 'wheel', perfcat54l: 'wheel', mono25: 'cockpit' };
const num = (k, d, a, b) => { const v = Number(params.get(k)); return params.has(k) && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const wx = new Weather({ tws: num('wind', 14, 2, 45) * KN, from: num('from', 0, 0, 360), gust: 0.5, sea: ['sheltered', 'bay', 'open'].includes(params.get('sea')) ? params.get('sea') : 'sheltered', mix: MIXES[params.get('mix')] ? params.get('mix') : 'regular' });
if (params.has('waves') || params.has('period')) wx.setWaves(parseFloat(params.get('waves')), parseFloat(params.get('period')));      // waves of the visitor's choosing: metres high, seconds from crest to crest

const app = { renderer, scene, camera, rig, env, sky, sea, chart, rain, spray, materials, lights: null, nav: null, saloonAt: null, sound, wx, boats: BOATS, harbor: [], boat: null, model: null, gear: null, crew: null, hud: null, player: null, screens: null, track: new Track(), ready: false,
  place: null, live: null, places: PLACES, current: { kn: 0, to: 90, tidal: false }, tide: new Tide(),
  skies: SKIES, load, restart: (spot) => stays() || restart(spot), startRace, race: new Race((x, z) => (app.place && !app.place.inside(x, z, 300) ? 0 : charted(x, z) - ebb())), setTime, setMoon, setSky, setWind, goTo, goToIslands, sailDesign, designs, design: null, designKey: '', designer: null, setLive, setCurrent, setTide, toMoorings, mooring: null, say: (t, s) => say(t, s), tell, depthAt, changed() { app.hud?.refresh(); refresh(); }, best: () => bestAngles(app.boat.id, app.boat.out.tws || wx.tws / KN) };
app.feedback = new Feedback(scene, 'simulator', () => ({
  boat: { id: baseId(app.boat.id), name: app.model.spec.name, imported: BOATS.find((b) => b.id === app.boat.id)?.imported },
  group: app.model.group, eye: camera.getWorldPosition(new THREE.Vector3()), look: camera.getWorldDirection(new THREE.Vector3()), skip: [app.feedback.pin],
}));
app.feedback.onChange = () => app.changed();
window.sim = app; if (!quest) app.designer = new Designer(app); app.tackle = new TackleView(app, quest); app.life = new SeaLife(depthAt); app.creatures = new Creatures(app, quest); app.committee = new Committee(app); app.plotter = new ChartOverlay(app); app.plan = racePlan(); app.buoys = new Buoys(app); app.sighted = (e) => tell(`${KINDS[e.kind].name} ${whereabouts(app.boat, e.x, e.z)}.`, 6); app.lights = new Lighting(app, quest); sky.thunder = (far) => sound.thunder(far); app.hazards = new Hazards((x, z) => (app.place && !app.place.inside(x, z, 60) ? 0 : depthAt(x, z))); app.hazardView = new HazardView(app, quest); wx.odd = app.hazards; wx.shore = depthAt; app.landmarks = new Landmarks(app, quest); wx.bed = (x, z) => { const d = depthAt(x, z); return Math.max(coralAt(x, z, d - app.tide.level) - d, app.hazards.bed(x, z), sky.box ? -1e3 : app.landmarks.ground.bed(x, z)); }; app.tide.range = num('tide', 0, 0, 12); if (app.tide.range) app.current.tidal = true;
const HOME = [18.4, -64.6];                              // where in the world the made-up islands lie, for the sun and stars
function afternoon() { const T = app.tide; T.zone = -4 * 3600; T.time = Math.floor((Date.now() / 1000 + T.zone) / 86400) * 86400 - T.zone + 14.6 * 3600; }
afternoon();

// ------------------------------------------------------------------- boats

/** A boat of the visitor's own is only in this browser: what others are sent is the boat she is made from. */
const baseId = (id) => BOATS.find((b) => b.id === id)?.base || id;

const built = new Map(); let asked = 0;
/** visit: another sailor's boat, for one of her crew (mates.js): { me }, how she is told of. She is built for the occasion, and nothing of her is kept in this browser. */
async function load(id, visit = null) {
  if (!visit && stays()) { $('boat').value = app.boat?.id || ''; return false; }
  const turn = ++asked, entry = BOATS.find((b) => b.id === id); if (!entry || !SAILING[id]) return false;
  say(`Building the ${entry.name}…`);
  await new Promise((r) => setTimeout(r, 30));
  let k;
  try { k = visit ? await visited(entry, visit.me) : built.get(id) || make(id, (await entry.load()).build(materials)); } catch (err) { console.error(err); say(`The ${entry.name} could not be loaded.`); return false; }
  if (!visit) built.set(id, k); if (turn !== asked) return !visit;
  if (app.model) scene.remove(app.model.group);
  const S = k.model.places.find((p) => p.id === 'saloon') || k.model.places.find((p) => p.id === 'dinette') || k.model.places.find((p) => p.id === 'galley');
  app.saloonAt = S ? [S.t * 0.5, (S.y ?? 0.6) + 1.9, -S.s] : [0, 2, -(k.model.spec.loa ?? 12) / 2];   // an open boat: over the middle of her
  Object.assign(app, { model: k.model, nav: k.nav, roof: k.roof, gear: k.gear, screens: k.screens, boat: new Boat(id, fitted(id, visit ? visit.me.opts : settings.boatOptions[id])) }); app.crew = new Crew(app.boat); seatCrew(); breakable(); spray.board(k.model, app.boat, k.roof); spray.u.uRoof.value = null;
  app.look ||= new Look(app); scene.add(k.model.group); sea.setBoat(k.map, SAILING[id].hull.deck + (SAILING[id].mono ? 0.1 : 0.25));
  if (!app.hud) { app.player = new Player(app); app.hud = new Hud(app); }
  if (visit) arrive(); else restart(); app.plotter.boat();
  const steer = k.model.places.find((p) => p.id === (HELM[entry.base || id] || 'helm')), w = k.gear.wheels.reduce((a, b) => (!a || Math.abs(b.at.x - steer.t) < Math.abs(a.at.x - steer.t) ? b : a), null);
  app.player.boatChanged(w ? { ...steer, t: w.at.x, s: -w.at.z - 0.58, heading: 0 } : { ...steer, heading: 0 });   // square behind the wheel
  mountDials(steer);
  if (visit) { $('title').textContent = `${k.model.spec.name}, as crew`; app.ready = true; say(''); await app.look.put(lookOf(visit.me)); app.changed(); return true; }
  $('title').textContent = k.model.spec.name; $('boat').value = id; document.title = `Sailing the ${k.model.spec.name}`;
  const url = new URL(location.href); url.searchParams.set('boat', id); history.replaceState(null, '', url); $('walk').href = `./index.html?boat=${id}`;
  showHarbor(); app.ready = true; say(''); boatOpened(entry, 'simulator'); board(); await app.look.load(); app.changed(); return true;
}

/** Another sailor's boat, built as others.js builds one, but whole: she is to be walked about in. */
let guest = null;
async function visited(entry, me) {
  const key = JSON.stringify([me.boat, me.dress, me.opts]); if (guest?.key === key) return guest.k; const rec = me.dress && cleanCustom({ ...me.dress, extras: extrasToTell(me.dress.extras), base: entry.id });
  const k = make(entry.id, (await (rec ? dressed(entry, rec) : entry.load())).build(materials), me.opts); guest = { key, k }; return k;
}
/** Her paint as her sailor has it, but for a logo of their own, which stays in their browser. */
function lookOf(me) { const s = cleanLook({ ...(me.look || {}), mine: undefined }); if (s.logo === 'Mine') s.logo = null; return s; }

/** The people aboard come after the boat: their bodies are a few megabytes, and she can be sailed without them. */
let boarding = false; function board() { if (boarding || (settings.showCrew === 'none' && !app.mates.roster) || !app.ready) return; boarding = true; import('./people.js').then(({ People }) => { app.people = new People(app, quest); }).catch((e) => { boarding = false; console.warn(`people: ${e.message}`); }); }
onSettings(board);
app.load = load;   // a design made for another boat changes boat (look.js)

/** The crew aboard, from the visitor's settings: how many (0 = the boat's own published count, or two), their weight and where they sit. */
function seatCrew() { const b = app.boat, n = settings.crew || b.spec.crewIn?.n || 2; b.setCrew({ n, kg: settings.crewKg, at: settings.crewAt, along: settings.crewAlong }); }
app.seatCrew = seatCrew;
/** Can sails tear and the mast come down? By the settings, or as the race committee has it for everyone. */
function breakable() { const D = app.boat?.damage, R = app.race, on = R.on && R.shared && !R.over && typeof R.how.damage === 'boolean' ? R.how.damage : settings.damage; if (!D || D.on === on) return; D.on = on; if (!D.on) D.mend(); }
onSettings(breakable);
/** She has touched: heard, and said what with. */
function struck(T) {
  const { what, at, speed } = T.hit; T.hit = null; sound.thump(Math.max(3, 250 - speed * 80));      // the further off, the quieter
  if (app.landmarks.ground.bed(at[0], at[1]) > -90) return tell(`The ${what} has hit a pier.`, 6, 2);
  tellAll(`The ${what} has ${app.hazards.iceBed(at[0], at[1]) > -90 ? 'touched ice under the water' : coralAt(at[0], at[1], depthAt(at[0], at[1]) - app.tide.level) > 0 ? 'hit a coral head' : 'touched the bottom'}.`, 6, 2);
}
/** What has broken: heard, and said. */
function broken() {
  for (const e of app.boat.damage.events.splice(0)) { if (e.is === 'say') tellAll(e.text, 7, e.level); else if (e.is === 'tear') sound.rip(); else if (e.is === 'mast') sound.crack(true); else if (e.is === 'creak') sound.crack(false); else if (e.is === 'slam' || e.is === 'bang') sound.thump(5); if (e.is !== 'slam' && e.is !== 'bang') app.changed(); }
}

function make(id, model, opts) {
  const spec = SAILING[id]; model.group.remove(model.navMesh); model.group.rotation.order = 'YXZ'; model.id = id; applyOptions(model, opts);
  const gear = new Rig(model, spec, model.materials || materials), screens = new Screens(app, model, quest), skip = new Set(); gear.group.add(screens.group);
  gear.group.traverse((m) => skip.add(m)); for (const p of Object.values(model.parts)) p.group.traverse((m) => skip.add(m));
  model.group.traverse((m) => { if (m.isMesh) m.frustumCulled = m.frustumCulled && !m.material.transparent; });
  const map = hullMap(model.group, new Set([...skip, ...(model.extras?.group.children || [])])), nav = new NavLights(model, spec, skip); let over = null; const roof = () => (over ||= roofMap(model.group, new Set([...skip, ...nav.group.children]))); model.group.add(nav.group);
  return { model, gear, screens, map, nav, roof };
}

/** Instruments: just ahead of the wheel, or where a tiller boat's spec.fit.dials puts them (the Monohull 25's cabin bulkhead if not given). */
function mountDials(steer) {
  const g = app.gear, floor = app.player.pos.y, eye = new THREE.Vector3(app.player.pos.x, floor + app.player.eye, app.player.pos.z), w = g.wheels.reduce((a, b) => (!a || Math.abs(b.at.x - steer.t) < Math.abs(a.at.x - steer.t) ? b : a), null);
  const D = app.boat.spec.fit?.dials, at = w ? new THREE.Vector3(w.at.x, Math.min(w.at.y + w.r + 0.08, eye.y - 0.2), w.at.z - 0.34) : D ? new THREE.Vector3(D[0], D[1], -D[2]) : new THREE.Vector3(0.0, 1.62, -2.35);
  app.hud.spare = app.screens.list.filter((s) => s.at.distanceTo(eye) < 1.6).length >= 2;             // two or more of her own screens in front of the helm
  app.hud.dials.mesh.scale.setScalar(0.78); app.hud.mount(app.model, at, eye);
}

/** Put the boat back at the start, sailing on a close reach with the right sails up. */
/** Where a place of the visitor's own starts her: where they said, or the nearest water to the middle of a sea of their own. */
function begin(from) {
  const d = app.design; if (!d) return null; const s = startOf(d, (la, lo) => app.place.toXZ(la, lo), charted); if (s) return s; if (d.base) return null;
  const w = afloat(charted); return w && { x: w[0], z: w[1], heading: (from - 70 + 360) % 360 };
}
function restart(spot) {
  if (app.mates.aboard) return arrive();      // a crew member's boat is where her skipper has her
  const b = app.boat, tws = wx.tws / KN, from = wx.from; app.race.stop(); sentHaz = ''; app.life.reset(); sea.wakes.wakes.clear(); b.wash = null; app.hazards.reset(); app.clearWater(true); app.track.pts.length = 0; app.tide.settle(); setLevel(app.tide.level); if (app.place) app.place.level = app.tide.level; const go = spot || apart(begin(from) || app.place?.berth(from) || { x: 0, z: 0, heading: (from - 70 + 360) % 360 }), quiet = spot?.quiet;
  wx.waveFrom = app.live?.own?.from ?? from; wx.oldFrom = from; wx.carried = [0, 0]; wx.at = [go.x, go.z]; b.reset({ x: go.x, z: go.z, heading: go.heading, speed: quiet ? 0.8 : Math.min(3, wx.tws * 0.35) }); for (const q of app.mooring?.list || []) q.boat = false; surroundings(true); wx._waves(1);
  b._instruments(wx.wind(go.x, go.z, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); app.crew.autoSail = true; app.crew.prepare(tws); if (!spot) { layMoorings([go.x, go.z]); b.tackle.bottom = app.bottom || 'sand'; }
  if (quiet) { b.c.mainUp = b.hoisted = 0; b.c.headsail = -1; b.unfurled = 0; app.crew.furlAll(); b.c.helm = 'heading'; b.c.target = from; b.c.throttle = [0.2, 0.2]; } else app.crew.holdWind(spot ? 50 : 70);
  for (let i = 0; i < 60 * (quiet ? 2 : 12); i++) tick(1 / 60); if (app.hud) { app.hud.v = null; app.hud._read(0); app.hud._dials(); app.screens.fresh(); }
}
/** Come aboard somebody else's boat: nothing of the last one stands. */
function arrive() { sea.wakes.wakes.clear(); app.boat.wash = null; app.hazards.reset(); app.clearWater(true); app.track.pts.length = 0; app.life.reset(); if (app.hud) app.hud.v = null; app.mates.settle(); }
/** Mooring balls: one field near where you start, a made-up one, where the water is deep enough at every tide and shallow enough to lie in. */
function layMoorings(near) {
  const rise = app.tide.high - app.tide.level, low = ebb(), p = app.place, dep = (x, z) => (p && !p.inside(x, z, 300) ? 0 : charted(x, z) - low);
  app.mooring = new Moorings(findField(dep, near, { least: 5, deepest: 11, far: p ? 9000 : 3500, step: p ? 120 : 90 }), depthAt, rise); app.tackle.lay(app.mooring);
  reef.clear = [[...near, 60], ...app.mooring.list.map((q) => [q.x, q.z, 30])]; if (sea.bed) sea.bed.x = 1e9;                  // where you start, and where a boat swings to a ball
}
/** Put the boat a little way downwind of the mooring balls, sails down and the engine ticking over, or the sails up if she has none. */
function toMoorings() {
  if (stays()) return; const M = app.mooring; if (!M?.list.length) { say('There is nowhere shallow enough to moor near here.', 6); return; }
  const b = app.boat, f = (wx.from * Math.PI) / 180, mid = M.list[0]; let at = null;
  for (const r of [130, 100, 70, 50]) { for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3]) { const x = mid.x - Math.sin(f + off) * r, z = mid.z + Math.cos(f + off) * r; if (depthAt(x, z) > b.spec.keel.draft + 1.5 && M.list.every((q) => Math.hypot(q.x - x, q.z - z) > 30)) { at = [x, z]; break; } } if (at) break; }
  if (!at) at = [mid.x - Math.sin(f) * 45, mid.z + Math.cos(f) * 45];
  restart({ x: at[0], z: at[1], heading: wx.from, quiet: b.spec.engine.kw >= 2 });
}
/** How clear the water is, what the bottom is made of, and whether coral grows on it: by the settings, the Anchor page's choice and the latitude. */
app.clearWater = (again) => {
  const lat = Math.abs(here()[0]), bottom = app.boat?.tackle.bottom || 'sand'; app.clarity = settings.clarity === 'auto' ? (lat < 32 ? 'clear' : 'coast') : settings.clarity;
  sea.look(app.clarity, bottom); const on = lat < 32 && bottom !== 'mud', p = app.place; app.life.warm = lat < 35; if (on !== reef.on) again = true; reef.on = on; reef.salt = p && ((x, z) => p.salt(x, z)); if (again) sea.bed && (sea.bed.x = 1e9);
};
/** How much lower the water will get than it is now, metres. */
function ebb() { const T = app.tide; return T.range ? T.level + T.range / 2 : T.curve ? T.level - Math.min(...T.curve.level) : 0; }
/** Lay a club course's start or finish line on a spot tapped on the chart (app.lineDrop: 'start' or 'finish'), where there is water for it. */
app.lineDrop = null;
app.dropLine = ([x, z]) => {
  const which = app.lineDrop; if (!which) return; if (charted(x, z) - ebb() < app.boat.spec.keel.draft + 1) return tell('There is not the water for a line there. Tap somewhere deeper.', 5, 1);
  app.lineDrop = null; changeSettings({ [which === 'start' ? 'raceStartAt' : 'raceFinishAt']: `@${Math.round(x)},${Math.round(z)}` }); tell(`The ${which} line goes there. Race to lay it.`, 5); app.changed();
};
/** Lay a course by the race card and begin the starting sequence. */
/** The race plan: the quickest way round the laid course for a Catalina 25 with the fin keel (plan.js), drawn on the plotters. Planned again when the course, the next mark or the wind changes. */
function racePlan() {
  const P = { on: false, route: null, name: PLAN_NAME, key: '', t: 0,
    toggle(on = !P.on) { P.on = on; P.key = ''; if (on) { if (!app.plotter.on) app.plotter.toggle(true); P.make(); } else P.route = null; app.changed(); },
    make() {
      const R = app.race, C = R.course; if (!C) { P.route = null; return tell('Lay a course on the Race page, and the race plan will show the way round it.', 7); }
      const b = app.boat, at = R.started ? [b.p[0], b.p[2]] : C.mid, rest = C.path.slice(R.started ? R.next + 1 : 1), tws = Math.max(2, wx.tws / KN);
      P.route = planCourse(PLAN_BOAT, at, rest, wx.from, tws, R.depthAt); P.route.names = (R.started ? C.legs.slice(R.next) : C.legs).map(String).concat('Finish'); P.key = P.sig();
    },
    sig() { const C = app.race.course; return C ? `${C.mid}|${C.legs}|${app.race.started ? app.race.next : -1}|${Math.round(wx.from / 8)}|${Math.round(wx.tws / KN / 2)}` : ''; },
    update(dt) { if (!P.on || (P.t += dt) < 2) return; P.t = 0; if (P.sig() !== P.key) P.make(); },
  };
  return P;
}

function startRace() {
  if (net.id && !office.runs) return tell(`${runner()} runs the races while you sail together.`, 7); if (office.me) return app.officeView.show(true);
  const s = settings, R = app.race, all = net.id ? [app.boat.spec.lwl, ...app.others.seen().filter((o) => o.id !== office.id).map((o) => net.peers.get(o.id)?.me?.lwl || 0)] : [];
  const how = { card: s.raceCard, beat: s.raceBeat, start: s.raceStart, prep: s.racePrep, fleet: all.reduce((a, l) => a + l, 0), longest: Math.max(0, ...all), ...(net.id ? { allow: [...s.raceAllow], ...(s.raceStars ? { stars: true, damage: false } : {}) } : {}) }, K = clubCourse(s.raceCard), at = K && app.buoys.forCourse(s.raceCard, s.raceStartAt, s.raceFinishAt);
  if (K && !at) return tell(`Course ${K.code} is on the ${CLUBS[K.club].name}'s course card: sail on ${CLUBS[K.club].where} to race it, or choose another course.`, 9, 1);
  const no = K ? R.beginAt(app.boat, wx.from, Math.max(2, wx.tws / KN), how, at) : R.begin(app.boat, wx.from, Math.max(2, wx.tws / KN), how); if (no) return tell(no, 8, 1);
  if (net.id) { const { fleet: _, longest: __, ...how } = R.how; shared = { n: Math.floor(net.now() / 100) % 1e9 || 1, t0: net.now() - R.t * 1000, w: worldTag(worldKey(app.place, app.designKey)), how, laid: R.laid, ...starry(), ap: false, off: false, rev: 0, gather: 0, recall: false }; R.shared = true; R.n = shared.n; R.rev = 0; ran.clear(); } else shared = null;
  referee();
}
/** Racing with others, unless the race allows it, the boat stays where she is: no starting again, nowhere else, no other boat. If so, says so and gives true. */
function stays() { if (app.mates.aboard) { tell(`You are crew on ${called(mates.skipper)}’s boat. Go back to your own first, on the Together page.`, 7, 1); return true; } if (app.race.may('move')) return false; tell('Not while you are racing: the boat stays where she is. Leave the race first, on the Race page.', 7, 1); return true; }
app.stays = stays;
/** What a race with others does not allow, kept to every step, so that nothing gets round it: a key, a button, the gamepad, a headset. A tack begun with
 * you at the helm is let through, and the helm handed back when she is round. Said each time it stops something, but not when the race is first taken up,
 * whose opening words say it all. */
let ruled = 0;
function keepRules(dt) {
  const R = app.race, b = app.boat, c = b.c, crew = app.crew, off = []; breakable(); if (!R.on || !R.shared || office.me) { ruled = 0; return; }
  if (!R.may('hazards') && app.hazards.now && !app.hazards.now.over && !app.hazards.now.sent) { app.hazards.stop(); off.push('There are no hazards in this race.'); }
  if (!R.may('trim') && c.autoTrim) { c.autoTrim = false; off.push('The crew does not trim in this race: you do.'); }
  if (!R.may('steer') && c.helm !== 'hand') {
    const s = crew.swing, round = s > 2 && Math.abs(wrap(b.out.twa - c.target)) < 8 && Math.abs(b.out.rate) < 3;
    if (s != null && c.helm === 'wind' && s < 15 && !round) crew.swing = s + dt; else { if (s == null) off.push('There is no autopilot in this race: you have the helm.'); crew.hand(); }
  }
  if (!R.may('engine') && c.throttle.some((t) => t !== 0)) { c.throttle[0] = c.throttle[1] = 0; if (R.t - R.prepAt > 2) off.push('The engines stay off: you are racing.'); }
  if (off.length && ruled === R.n) { tellAll(off[0], 5, 1); app.changed(); } ruled = R.n;
}
/** Pass on what the committee signals and says. */
function referee() { for (const e of app.race.events.splice(0)) { if (e.sounds) horn(e.sounds); else if (!mates.aboard) tellAll(e.text, e.secs, e.level); } }      // the crew hear what their skipper is told
/** The committee's horn, heard from the signal boat: sounds as race.js gives them. */
function horn(sounds) { const at = app.race.course?.boat; sound.signal(sounds, at ? Math.hypot(at[0] - app.boat.p[0], at[1] - app.boat.p[2]) : 0); }
function setWind(knots, from) {
  if (knots != null) wx.tws = knots * KN;
  if (from != null) { wx.from = from; wx.waveFrom = from; }
  if (app.live) { setLive(false); wx.gust = Math.min(wx.gust, 0.5); }
}

// -------------------------------------------------------------- real places

let going = 0, beat = 0;
/** Sail somewhere real: fetch its chart and its weather now, and put the boat there. */
async function goTo(lat, lon, name, led, design = null) {
  if (net.guest && !led) { say(`${leader()} chooses the place while you sail together.`, 7); return false; }
  if (!led && stays()) return false;
  const turn = ++going; say(`Fetching the chart of ${name}…`);
  let p, live = null;
  const weather = liveWeather(lat, lon).catch((e) => { console.warn('live:', e.message); return null; });
  const high = Promise.race([weather.then((L) => (L?.tide ? Math.max(...L.tide.level) : L ? 0.5 : 1)), new Promise((r) => setTimeout(r, 9000, 1))]);
  try { [p, live] = await Promise.all([loadPlace(lat, lon, name, { high, light: quest, progress: (f) => { if (turn === going) say(`Fetching the chart of ${name}… ${Math.round(f * 100)}%`); } }), weather]); } catch (e) { console.error(e); if (turn === going) say(`The chart of ${name} could not be fetched. Check the connection and try again.`, 8); return false; }
  if (turn !== going) return p.dispose();
  const tide = new Tide(); tide.follow(live?.tide || null, Date.now() / 1000, live?.zone ?? Math.round(lon / 15) * 3600); p.level = tide.level;
  if (!p.berth(wx.from)) { p.dispose(); say(`There is no water to sail on near ${name}.`, 8); return false; }
  leave(); setDesign(design); app.place = p; app.tide = tide; setPlace(p); chart.islands.visible = false; chart.group.add(p.group); app.lights.place(p); app.buoys.set(p); standing();
  sky.reach = [1200, 24000]; camera.far = 30000; camera.updateProjectionMatrix();
  setCurrent(tide.on ? null : 0); if (live) takeLive(live);
  restart(); p.update(app.boat.p[0], app.boat.p[2], true); $('credit').textContent = CREDIT; $('credit').hidden = false; document.body.classList.add('credited');
  const url = new URL(location.href); url.searchParams.set('at', `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`); url.searchParams.set('name', name); ownUrl(url); history.replaceState(null, '', url);
  say(live ? `${name}. Wind now ${Math.round(live.wind.kn)} knots.${live.wind.kn < 4 ? ' Use the engines, or set your own wind under Weather.' : ''}` : `${name}. The live weather could not be fetched.`, 7); app.changed(); return true;
}
function leave() { setDesign(null); app.lights.place(null); app.liveSky = false; if (app.place) { chart.group.remove(app.place.group); app.place.dispose(); } app.place = app.live = wx.live = wx.lee = null; setPlace(null); app.buoys.set(null); standing(); }
/** Put up the landmarks of the chart there is now (landmarks-view.js), if they are wanted. */
function standing() { app.landmarks.show(app.place, settings.landmarks, thingsOf(app.design)).catch((e) => console.warn(`landmarks: ${e.message}`)); }
let wantMarks = settings.landmarks; onSettings(() => { if (settings.landmarks !== wantMarks) { wantMarks = settings.landmarks; standing(); } });
/** Under a bridge a mast higher than the room there is does not pass: it comes down, if things can break; if not, she is told what would have happened. */
let overT = 0, overWas = '', sent = null, sentN = 0;
function overhead(dt) {
  if ((overT += dt) < 0.2) return; overT = 0; const b = app.boat, o = sky.box ? null : app.landmarks.ground.over(b.p[0], b.p[2]); if (!o) { overWas = ''; return; } if (o.name === overWas || b.damage.mast) return; overWas = o.name;
  const room = o.clear - app.tide.level, need = airDraft(b.spec) * Math.max(0, b.R[4]), m = (x) => `${x.toFixed(x < 20 ? 1 : 0)} m`;
  if (need < room) return tell(`Under the ${o.name}: ${m(room)} of room, and her mast stands ${m(need)}.`, 6);
  if (!b.damage.on) return tell(`The ${o.name} has ${m(room)} under it, and her mast stands ${m(need)}. It would have come down, if things could break.`, 10, 1);
  b.damage.rig = 1; b.damage.dismast(); b.damage.events = b.damage.events.filter((e) => e.is !== 'say'); tell(`Her mast, ${m(need)} high, has struck the ${o.name}: there are only ${m(room)} under it.`, 12, 2); app.changed();
}
/** Back to the made-up islands. */
function goToIslands(led, design = null) {
  if (net.guest && !led) return say(`${leader()} chooses the place while you sail together.`, 7);
  if (!led && stays()) return;
  going++; leave(); if (design) { setDesign(design); standing(); } app.tide = new Tide(); afternoon(); sky.set(CALM, true); setCurrent(0); chart.islands.visible = true; sky.reach = [500, 4600]; camera.far = FAR; camera.updateProjectionMatrix(); $('credit').hidden = true; document.body.classList.remove('credited');
  const url = new URL(location.href); if (START) url.searchParams.set('at', ISLANDS); else url.searchParams.delete('at'); url.searchParams.delete('name'); ownUrl(url); history.replaceState(null, '', url); restart(); say(design ? `${design.name}.` : '', design ? 5 : 0); app.changed();
}
/** The place of the visitor's own that is sailed in now (designs.js), or none. A made-up one brings its own islands. */
function setDesign(d) {
  const was = app.design; app.design = d; app.designKey = designKey(d); if ((was && !was.base) || (d && !d.base)) { setIslands(d && !d.base ? d.isles : null); chart.lay(); reshape(); app.lights.home.visible = !(d && !d.base); }
}
const ownUrl = (url) => { if (app.design && designs().some((q) => q.id === app.design.id)) url.searchParams.set('mine', app.design.id); else url.searchParams.delete('mine'); };
/** Sail in a place of the visitor's own: a real place with their things in it, or a sea of their own islands. */
async function sailDesign(d, led) {
  d = cleanDesign(d); if (!d) return false; if (net.guest && !led) { say(`${leader()} chooses the place while you sail together.`, 7); return false; }
  if (!led && net.id && !fits(d)) say('This place is too big to send to the others: they will not see it.', 8);
  if (d.base) return goTo(d.base.lat, d.base.lon, d.name, led, d); if (!led && stays()) return false; goToIslands(true, d); return true;
}
function takeLive(L) {
  app.live = L; app.liveAt = performance.now(); wx.live = { own: L.own, swell: L.swell }; wx.flat = false; wx.mix = 'regular'; wx.sea = 'open'; wx.setWaves(null, null);
  wx.tws = Math.max(1, L.wind.kn) * KN; wx.from = L.wind.from; wx.waveFrom = L.own?.from ?? L.wind.from; wx.gust = Math.min(1.1, Math.max(0.1, (L.wind.gust - L.wind.kn) / Math.max(10, L.wind.kn) / 0.45)); if (L.sky) sky.set(L.sky, !app.liveSky); app.liveSky = true; if (L.tide && app.place && !app.tide.on) { app.tide.follow(L.tide); setCurrent(null); }
}
/** Follow the real weather at the boat, or keep what there is and change it by hand. */
async function setLive(on) {
  if (!on) { app.live = wx.live = null; return; } if (!app.place) return; if (net.guest) return say(`${leader()} sets the weather while you sail together.`, 7);
  app.liveAt = performance.now(); const p = app.place, [lat, lon] = p.toLatLon(app.boat.p[0], app.boat.p[2]);
  try { const L = await liveWeather(lat, lon); if (app.place === p) takeLive(L); } catch (e) { console.warn('live:', e.message); say('The live weather could not be fetched.', 6); } app.changed();
}
/** Put the clock on (the tide goes with it) to the next 'dawn', 'day', 'dusk' or 'night', by some hours, or back to 'now'. */
function setTime(to) { const T = app.tide, [lat, lon] = here(); T.time = to === 'now' ? Date.now() / 1000 : typeof to === 'number' ? T.time + to * 3600 : when(to, T.time + 600, lat, lon); if (to === 'now') T.rate = 1; setCurrent(app.current.tidal ? null : app.current.kn); light(99); }
/** Set the clock to a time (unix seconds): the host's, when sailing together. */
app.setClock = (time) => { app.tide.time = time; setCurrent(app.current.tidal ? null : app.current.kn); light(99); };
function setMoon(is) { sky.moonIs = is; light(99); }
/** What is all round: 'drawn', or a picture of SKYBOXES. Kept in the settings, unless it came with the address (?surroundings=fjord). */
async function surround(id) {
  const box = SKYBOXES[id] ? await skybox(id).catch((e) => { console.error(e); say('The picture of the surroundings could not be loaded.', 6); return null; }) : null; if (id !== app.around) return;
  sky.setBox(box); setUnseen(box ? LEAST : 0); if (sea.bed) sea.bed.x = 1e9;
  if (!box && app.boat && !office.me && depthAt(app.boat.p[0], app.boat.p[2]) < app.boat.draftNow + 0.5) { if (!stays()) restart(); }      // she was over land that was not to be seen
  light(99); app.changed();
}
app.around = SKYBOXES[params.get('surroundings')] ? params.get('surroundings') : settings.surroundings; let chosen = settings.surroundings;
app.surroundings = SKYBOXES; app.setSurroundings = (id) => {
  app.around = chosen = id; changeSettings({ surroundings: id }); const url = new URL(location.href); if (pictured()) url.searchParams.set('surroundings', id); else url.searchParams.delete('surroundings'); history.replaceState(null, '', url); return surround(id);
};
/** The picture all round, for a link: its id, or null when all is drawn. */
function pictured() { return SKYBOXES[app.around] ? app.around : null; }
onSettings(() => { if (settings.surroundings !== chosen) app.setSurroundings(settings.surroundings); });
/** Change the weather overhead by hand: { cover, high, dark, rain, snow, vis, storm }. */
function setSky(want) { if (app.live) setLive(false); sky.set(want); }
const here = () => (app.place ? [app.place.lat, app.place.lon] : HOME), last = [0, 0];
function light(dt) { const p = app.boat?.p || [0, 0, 0], [lat, lon] = here(), mx = p[0] - last[0], mz = p[2] - last[1]; last[0] = p[0]; last[1] = p[2]; sky.update(dt, app.tide.time, lat, lon, wx.from, wx.tws, Math.hypot(mx, mz) > 200 ? [0, 0] : [mx, mz]); }
/** A steady current, or (kn null) the stream of the tide. */
function setCurrent(kn, to = app.current.to) { app.current = kn == null ? { ...app.tide.stream(), tidal: true } : { kn, to: ((to % 360) + 360) % 360, tidal: false }; surroundings(true); }
/** A made-up tide for the islands, metres from low to high water. */
function setTide(range) { app.tide.setRange(range); setCurrent(range ? null : 0); }
/** What the land does to sea and current where the boat is: shelter, and slack water in the shallows. */
function surroundings(now) {
  const b = app.boat, p = app.place, [x, , z] = b?.p || [0, 0, 0]; if (app.current.tidal) Object.assign(app.current, app.tide.stream()); if (p) p.level = app.tide.level; if (b) { b.tideRising = app.tide.on && app.tide.rising; const k = p ? Math.min(1, Math.max(0.15, (depthAt(x, z) - 1) / 7)) : 1, [u, w] = stream(app.current.kn * k, app.current.to); wx.flow = [u, w]; }
  if (!p || !b) return; if (p.inside(x, z)) wx.lee = { own: p.fetch(x, z, wx.waveFrom), swell: p.fetch(x, z, wx.live?.swell?.from ?? wx.from) };
  if (now) return; p.update(x, z);
  if (app.live && !net.guest && performance.now() - app.liveAt > 15 * 60e3) setLive(true);
  if (!p.inside(x, z, 900) && !app.edge) { app.edge = true; say('You are near the edge of this chart. Choose Place, then “Chart round the boat”.', 10); } else if (p.inside(x, z, 1500)) app.edge = false;
}

// ---------------------------------------------------------- sailing together
// Other people's boats in the same water: net.js is the line to them, others.js draws them, world.js keeps one wind,
// sky, clock and chart for all, which are the host's (whoever has been in the room longest).

const DEG = Math.PI / 180, net = new Net(), relay = relayFor(location, params.get('relay')), backup = backupFor(location, params.get('backup'), isLocal(location)), _eta = {};
let told = '', sig = '', sentSig = '', slow = 0, sinceWorld = 9, flying = '', tried = '', nagged = -1e9, tagOf, tag = 0, lead = 0, fresh = false;
let gathered = '', sentHaz = '';      // the last bringing of the fleet to the line this boat has heeded; the hazard the committee has sent her
let shared = null, declined = 0, sentRace = '', sinceRace = 9, sentRan = '', sinceRan = 9, closeHauled = 45;      // the race the room is sailing (race.js cleanShared), if any
const ran = new Map();      // how each other boat is doing in it
app.officeView = new OfficeView(app); app.net = net; app.others = new Others(app, net, quest); app.meet = new Meet(app, net); const voice = (app.voice = new Voice(net, sound)); let lined = 0;
/** Who is crew on whose boat (mates.js). While this browser is aboard another's, its own boat is out of the water: `myOwn` is which she was, and how she was told of. */
let myOwn = null; const _eye0 = new THREE.Vector3();
const mates = (app.mates = new Mates(app, {
  called: (id) => (id === net.id ? 'You' : called(id)), open: () => settings.takeCrew, away: () => office.me || !app.ready, who: () => everyone(settings.people)[0],
  fits: (me) => (office.me ? 'The race committee has no time to crew. Go sailing again first.' : app.race.may('move') ? (BOATS.some((b) => b.id === me.boat) && SAILING[me.boat] ? '' : 'Her boat is one that this browser does not have, so you cannot go aboard. It was imported from git.') : 'Not while you are racing. Leave the race first, on the Race page.'),
  /** Where the one here is on deck, in the boat's axes, and which way they face; null while they look on from outside. */
  spot() { const P = app.player; if (!P || (!P.inXR && P.mode !== 'deck')) return null; const p = P.inXR ? P._head(_eye0).add(P.pos) : P.pos; let yaw = -P.yaw; if (P.inXR) yaw -= new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ').y; return [p.x, P.pos.y, p.z, Math.atan2(Math.sin(yaw), Math.cos(yaw))]; },
  view() { const R = app.race, V = R.on && shared && R.n === shared.n && R.view; return V ? { text: V.text, bearing: V.bearing == null ? null : Math.round(V.bearing), dist: Math.round(V.dist), next: R.next, done: V.done } : null; },
  async board(id) {
    const p = net.peers.get(id), R = app.race; if (!p?.me) return false; if (!myOwn) { myOwn = { id: app.boat.id, me: mine() }; R.stop(); R.officiate(false); stars.follow(null); declined = 0; }
    if (!await load(p.me.boat, { me: p.me })) return false; board(); const C = app.crew, hand = C.hand; C.hand = function () { hand.call(this); mates.claim(); }; const at = app.model.places.find((q) => /^(cockpit|lounge)$/.test(q.id)); if (at) app.player.goTo(at.id); else app.player.setMode('deck');
    tell(`You are aboard ${called(id)}’s boat as crew. Steer, trim and reef as you would your own.`, 9); return true;
  },
  /** Back in the water in a boat of one's own, just to leeward of the one left. */
  ashore(why) {
    const h = myOwn, R = app.race, [x, , z] = app.boat.p, heading = app.boat.heading, f = wx.from * DEG; myOwn = null; R.stop(); R.officiate(true); declined = shared ? shared.n : 0; if (!h) return;
    load(h.id).then(() => { for (const d of [45, 90, 25]) { const at = { x: x - Math.sin(f) * d, z: z + Math.cos(f) * d, heading }; if (depthAt(at.x, at.z) - ebb() > app.boat.spec.keel.draft + 1) { restart(at); break; } } tell(`${why} You are in your own boat again.`.trim(), 8); });
  },
}));
mates.world = () => tag;
/** Tell the one here, and whoever is crew on this boat. */
function tellAll(text, seconds, level) { tell(text, seconds, level); mates.pass(text, seconds, level); }
app.meet.mark = (id) => { const R = app.race, r = ran.get(id), m = R.course?.legs[R.next]; return shared && R.started && !R.over && m && r?.n === shared.n && R.n === shared.n && r.next === R.next ? (R.course.rooms ||= {})[m] ||= { at: R.course.marks[m], beat: R.course.beats[R.next] } : null; };
/** The race committee (office.js): somebody who runs the races and has no boat in the water, or nobody, and then the host runs them. */
const office = (app.office = new Office(app, {
  tag: () => tag, called: (id) => (id === net.id ? 'You' : net.peers.get(id)?.me?.name || `Boat ${id}`), told: () => { if (office.runs) net.say(raceNews()); },
  /** She has become the committee, or stopped: her boat comes out of the water, or goes back in. */
  took(on) {
    const R = app.race; R.stop(); R.officiate(!on); app.hazards.reset(); declined = !on && shared ? shared.n : 0; if (on) { app.boat.reset({ x: app.boat.p[0], z: app.boat.p[2], heading: 0, speed: 0 }); app.player?.setMode('chase'); } else if (net.id) { office.id = 0; restart(); }
    app.meet.clear(); app.officeView.show(on); tell(on ? 'You are the race committee. Your boat is out of the water while you are.' : 'You are no longer the race committee.', 7); sentRace = sentRan = ''; app.changed();
  },
  left: (id) => tell(`The race committee has left. ${leader()} runs the races now.`, 8),
  /** A hazard from the committee for this boat, whatever the race allows her of her own. Returns why not, or null. */
  hazard(kind, size) {
    const H = app.hazards; if (!kind) { if (H.now?.sent) H.stop(); return null; } if (app.boat.capsized) return 'She has capsized already.'; const no = H.start(kind, app.boat, size); if (no) return no; H.now.sent = true; sentHaz = kind; tell('Sent by the race committee.', 4, 1); return null;
  },
}));
/** Bonus stars (stars.js), in a race that has them. */
const stars = (app.stars = new Stars(app, { called: (id) => (id === net.id ? 'You' : called(id)), righted })); app.starView = new StarView(app); app.race.starry = true;
stars.of = (id) => { const r = ran.get(id); return shared && r?.n === shared.n && !r.code && r.time == null ? r.star : null; }; stars.got = () => { sound.chime(); if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); if (app.player.inXR && !app.hud.open) app.hud.page = 'race'; app.changed(); };
/** Where the stars go on the course that is laid, for the room. */
const starry = () => { const R = app.race; return R.how.stars ? { stars: scatter(R.course, R.depthAt) } : {}; };
/** A boat that has capsized is put back on her feet where she lies, on a reach with way on, and the helm and the sheets are with whoever had them. */
function righted() {
  const b = app.boat, c = b.c, crew = app.crew, hand = c.helm === 'hand', trims = c.autoTrim, side = Math.sign(wrap(wx.from - b.heading)) || 1; b.reset({ x: b.p[0], z: b.p[2], heading: (wx.from - side * 70 + 360) % 360, speed: 1 });
  b._instruments(wx.wind(b.p[0], b.p[2], 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.autoSail = true; crew.prepare(wx.tws / KN); if (hand) crew.hand(); else crew.holdWind(70); b.c.autoTrim = trims;
}
/** Tell the committee how what it sent has come out. */
function hazardOver() { if (!sentHaz || app.hazards.now) return; const r = app.hazards.past[0]; if (net.id) net.say({ k: 'took', kind: sentHaz, no: '', end: r?.kind === sentHaz ? `${r.verdict}. ${details(r)}` : 'is clear of it' }); sentHaz = ''; }
const runner = () => { const id = office.runner; return id === net.id ? 'You' : net.peers.get(id)?.me?.name || `Boat ${id}`; }, raceNews = () => (shared ? { k: 'race', ...shared } : { k: 'race', n: 0 });
const leader = () => net.peers.get(net.host)?.me?.name || `Boat ${net.host}`;
/** Who this is, for the others: a name, the boat, her options (which keel) and her paint (but not a logo of your own, which stays in this browser). */
const mine = () => { if (myOwn) return { ...myOwn.me, name: settings.sailor || myOwn.me.name }; const S = app.boat.spec, B = app.boat, own = BOATS.find((b) => b.id === B.id)?.custom; return { k: 'me', name: settings.sailor || app.look?.s.name || '', boat: own?.base || B.id, dress: own ? { finish: own.finish, extras: extrasToTell(own.extras) } : null, mono: !!S.mono, lwl: S.lwl, hull: { c: S.mono ? 0 : S.hull.c, b: S.mono ? B.hull.half : B.hull.bMax, lcg: B.lcg, kg: S.kg, mass: Math.round(B.mass / 50) * 50 }, opts: optionsChosen(app.model), look: app.look ? { ...app.look.s, mine: undefined } : null }; };

net.on.change = () => {
  if (net.id !== lined) { lined = net.id; voice.line(!!net.id); mates.line(); } else if (!net.room && (mates.aboard || mates.list.length)) mates.line();
  if (net.state === 'full' || net.state === 'lost') { const far = net.via === 'backup', why = net.state === 'full' ? 'That room is full: ten boats is the most.' : far ? (backup ? 'That room is on the backup server, which did not answer from this network. Choose Together to try again.' : 'That room is on the backup server, which this copy of the site cannot use.') : 'The line to the other boats is down. Choose Together to try again.'; net.leave(); say(why, 9); }
  if (net.moved && net.id) { net.moved = false; say('Our own server did not answer, so this room is on the public backup server. The invitation copied a moment ago will not open it: choose Copy the invitation on the Together page for one that will.', 14); }
  if (net.isHost) fresh = false; if (net.id && lead !== net.host) { if (lead && net.isHost) tell('You now set the wind, the sky and the place for everyone.', 7); lead = net.host; } if (!net.id) lead = 0;
  if (!net.room) { voice.stop(); app.others.clear(); app.meet.clear(); ran.clear(); shared = null; declined = 0; stars.follow(null); }
  office.roster(); for (const id of ran.keys()) if (!net.peers.has(id)) ran.delete(id);
  const url = new URL(location.href); if (net.room) url.searchParams.set('with', net.room); else url.searchParams.delete('with'); history.replaceState(null, '', url); voice.on.change();
};
net.on.joined = () => { voice.joined(); mates.joined(); office.joined(); told = ''; sinceWorld = 9; sentRace = sentRan = ''; };
net.on.left = (id, p) => { voice.left(id); mates.left(id); office.left(id, p?.me?.name || `Boat ${id}`, p?.me?.boat || '', ran.get(id), shared?.n); tell(`${p?.me?.name || `Boat ${id}`} has left.`, 5); };
net.on.text = (id, m) => {
  if (voice.hear(id, m)) return;
  if (mates.hear(id, m) || (m.k === 'hazard' && mates.aboard)) return;      // hazards are for those with a boat in the water
  if (office.hear(id, m) || stars.hear(id, m)) return;
  if (m.k === 'world') { if (id === net.host && net.guest) { const w = cleanWorld(m); if (w) follow(w); } }
  else if (m.k === 'race') { if (id === office.runner && !office.runs) raceFrom(m); }
  else if (m.k === 'ran') { const r = cleanRan(m), was = ran.get(id), who = net.peers.get(id)?.me?.name || `Boat ${id}`; if (!r) return; ran.set(id, r); if (!shared || r.n !== shared.n) return; office.ran(id, was?.n === r.n ? was : null, r); if (was?.n !== r.n) return; if (r.time != null && was.time == null) horn(FINISH); if (r.time != null && was.time == null && !r.code) tell(`${who} has finished.`, 6); else if (r.code && !was.code && r.code !== 'Abandoned') tell(`${who} is out of the race (${r.code}).`, 6); app.changed(); }
  else app.meet.hear(id, m);
};

/** What voice has to say. The radio's button is on the Together page (controls.js), and the full stop key does the same. */
const called = (id) => net.peers.get(id)?.me?.name || `Boat ${id}`; let invitedTo = 0;
/** Who is on the radio, in words; '' for nobody. */
app.onAir = () => (voice.talking ? 'You are on the radio' : voice.state === 'on' && voice.radio().length ? `${voice.radio().map(called).join(', ')} on the radio` : '');
voice.on.say = (text) => tell(text, 8);
voice.on.change = () => {
  app.changed(); app.officeView.fill();
  if (voice.state === 'off' && Voice.can && voice.them.size && invitedTo !== net.room) { invitedTo = net.room; tell(`${called([...voice.them.keys()][0])} has voice on. To hear and be heard, turn yours on on the Together page.`, 9); }
};
const _ear = new THREE.Vector3(), _turn = new THREE.Quaternion(), _from = new THREE.Vector3();
/** Each frame: where the other boats' voices come from. The direction is from the eye; how loud goes by how far she is from this boat, not from a camera out over the water. */
function voices() {
  if (voice.state !== 'on') return; camera.getWorldPosition(_ear); camera.getWorldQuaternion(_turn).invert();
  const near = mates.crewing(net.id) || net.id;
  for (const id of voice.calls.keys()) {
    const on = mates.crewing(id) || id; if (on === near) { const at = app.people?.headOf(id); if (at) _from.copy(at); else _from.copy(app.model.group.position).setY(1.5); voice.place(id, _from.sub(_ear).applyQuaternion(_turn).toArray(), 2); continue; }      // on the same boat: from where they stand
    const o = app.others.list.get(on); if (!o?.seen) { voice.place(id, null); continue; } _from.copy(o.group.position); _from.y += 1.5; voice.place(id, _from.sub(_ear).applyQuaternion(_turn).toArray(), o.seen.far); }
}

// The race everyone sails: the host lays the course and makes the signals, each boat takes the same course and is
// judged in her own browser (race.js), and all of them go by one clock, so the start is the same moment for all.
/** What the host says of the race: a new one, a change to it, or (n: 0) that it has been taken away. */
function raceFrom(m) {
  const R = app.race; if (!m.n) { if (shared && R.on && R.n === shared.n) { R.stop(); tell('The race has been taken away.', 6); } shared = null; return app.changed(); }
  const r = cleanShared(m); if (!r) return; if (shared?.n !== r.n) { declined = 0; ran.clear(); } shared = r;
}
/** Each frame: sail the room's race, and keep to what the host has done with it. */
function keepRace() {
  const R = app.race; if (!shared || shared.w !== tag || flying || declined === shared.n) return;
  if (!office.me && !mates.aboard && gathered !== `${shared.n}.${shared.gather}`) { gathered = `${shared.n}.${shared.gather}`; const go = shared.gather && (shared.ap || net.now() < shared.t0 - STARTS[shared.how.start].prep * 1000) && atLine(shared.laid); if (go) { restart(go); tell('The race committee has brought you to the start line.', 7); } }
  if (!R.on || R.n !== shared.n) { R.take(app.boat, shared.laid, shared.how, shared.ap ? -STARTS[shared.how.start].warn - 61 : (net.now() - shared.t0) / 1000); R.n = shared.n; R.rev = shared.rev; referee(); app.changed(); }
  if (R.over || office.runs) return; if (R.rev !== shared.rev) { R.rev = shared.rev; R.shift(app.boat, shared.laid, shared.how); app.changed(); }
  if (shared.ap && !R.postponed) { if (shared.recall) { R.t = Math.max(R.t, 0); R.recall(); } else { R.t = Math.min(R.t, -1); R.postpone(); } } else if (!shared.ap && R.postponed) R.resume();
  if (shared.off) R.abandon(); if (R.events.length) referee();
}
/** A place for this boat to leeward of a start line, or null where there is no water: each has her own, in rows across the wind. */
function atLine(laid) {
  const f = wx.from * DEG, u = laid.from * DEG, k = net.id - 1, deep = app.boat.spec.keel.draft + 1.5, low = ebb(), wide = Math.max(45, app.boat.spec.lwl * 3);
  for (const back of [150, 220, 290, 110, 360]) for (const side of [0, 1, -1, 2, -2]) { const a = back + Math.floor(k / 5) * 70, r = ([0, 1, -1, 2, -2][k % 5] + side * 5) * wide, x = laid.mid[0] - Math.sin(u) * a + Math.cos(u) * r, z = laid.mid[1] + Math.cos(u) * a + Math.sin(u) * r; if ((!app.place || app.place.inside(x, z, 300)) && depthAt(x, z) - low > deep) return { x, z, heading: (f / DEG + 290) % 360 }; }
  return null;
}
/** Start again just to leeward of the line, while that is allowed. */
app.toLine = () => { if (!shared || stays()) return; const go = atLine(shared.laid); if (!go) return say('There is not the water for you by the line.', 6); restart(go); };
/** The committee lays its course: every boat hears of it, with the start postponed until the committee begins the sequence. gather: bring them to the line. */
app.layRace = (draft, how, gather) => {
  if (!office.me || !office.runs) return; const R = app.race; office.keep(); office.begun(); R.lay(app.boat, draft.laid, { ...how, card: draft.card }, -STARTS[how.start].warn - 61); R.postpone(); R.events.length = 0;
  shared = { n: Math.floor(net.now() / 100) % 1e9 || 1, t0: net.now() - R.t * 1000, w: tag, how: { ...R.how }, laid: R.laid, ...starry(), ap: true, off: false, rev: 0, gather: gather ? 1 : 0, recall: false }; R.shared = true; R.n = shared.n; R.rev = 0; ran.clear(); sentRace = ''; office.note(`Course laid: ${R.board}`); app.changed();
};
/** And changes it: the course, what the boats may have, or the start. */
app.changeRace = (draft, how) => { const R = app.race; if (!office.runs || !shared || R.n !== shared.n) return; const was = R.board; R.shift(app.boat, draft.laid, { ...how, card: draft.card }); const { stars: _, ...rest } = shared; shared = { ...rest, laid: R.laid, how: { ...R.how }, ...starry(), rev: shared.rev + 1 }; R.rev = shared.rev; sentRace = ''; if (R.board !== was) office.note(`Course changed: ${R.board}`); app.changed(); };
app.gatherFleet = () => { if (!office.runs || !shared) return; shared = { ...shared, gather: shared.gather + 1 }; sentRace = ''; office.note('Fleet brought to the line'); };
/** What the race committee is asked to do: 'skip', 'postpone', 'resume', 'recall', 'abandon', 'stop' or 'join'. Sailing together the host is the committee unless somebody else is (office.js); anyone may leave the race, and come back to it. */
app.raceDo = (what) => {
  const R = app.race, ours = shared && R.n === shared.n;
  if (what === 'join') declined = 0;
  else if (what === 'stop') { if (ours && office.runs) { office.keep(); shared = null; } else if (ours) declined = shared.n; R.stop(); }
  else if (ours && !office.runs) tell(`${runner()} runs this race.`, 6);
  else { R[what](); if (ours) Object.assign(shared, { ap: R.postponed, recall: !!R.recalled, off: R.code === 'Abandoned', t0: net.now() - R.t * 1000 }); }
  sentRace = ''; if (office.me) referee(); app.changed();
};
/** The race the room is sailing, if any, and who stands where in it: [{ id, name, boat, place, text, me }]. */
app.fleetRace = () => (shared ? { ...shared, mine: app.race.on && app.race.n === shared.n, runs: office.runs } : null);
app.standings = () => {
  if (!shared) return []; const R = app.race, me = myRun(), rows = me ? [{ ...me, id: net.id, name: 'You', boat: app.boat.id, me: true }] : [];
  for (const [id, r] of ran) { const p = net.peers.get(id); if (p?.me && r.n === shared.n && id !== office.id) rows.push({ ...r, id, name: p.me.name || `Boat ${id}`, boat: p.me.boat }); }
  if (office.me) rows.push(...office.gone.values()); return standings(rows, R.course?.legs || []);
};
const myRun = () => { const R = app.race; return shared && !office.me && !mates.aboard && R.on && R.n === shared.n ? { k: 'ran', n: shared.n, next: R.next, dist: Math.round(R.view?.dist || 0), time: R.over && R.time ? Math.round(R.time * 10) / 10 : null, code: R.code || '', owed: R.penalty?.left || 0, of: R.over && R.time && Number.isFinite(R.ofPar) ? Math.round(R.ofPar * 1000) / 1000 : null, ...ratingOf(app.boat.id, app.boat.spec), back: !R.started && !R.over && R.t >= 0 && (R.round || R.flags.has('X')), late: R.started && R.late != null ? Math.round(R.late * 10) / 10 : null, star: stars.report, splits: R.splits.slice(0, 25).map((t) => Math.round(t)) } : null; };

/** What has come of boats touching (meet.js): the knock is heard, and the call on it is passed on. Whoever was in the wrong owes two turns if she is racing, and is out if there was damage. */
function touches() {
  const R = app.race, me = net.id, name = (id) => net.peers.get(id)?.me?.name || `Boat ${id}`;
  for (const e of app.meet.events.splice(0)) {
    if (e.is === 'bump') { sound.thump(Math.max(3, 30 - e.closing * 10)); continue; }
    const by = /^\d/.test(e.rule) ? ` (rule ${e.rule})` : '', why = WHY[e.rule] || '', racing = R.on && !R.over && !!shared;
    if (e.a !== me && e.b !== me) { if (racing && e.wrong) tell(`${name(e.a)} and ${name(e.b)} touched: ${name(e.wrong)} was in the wrong${by}.`, 6); continue; }
    const other = e.a === me ? e.b : e.a, hurt = e.damage ? ' It was hard enough to do damage: you are taking some water.' : ''; if (e.damage) app.boat.damage.leak = Math.max(app.boat.damage.leak, 120);
    if (e.wrong === me) { if (R.on && !R.over && !R.code && (R.racing || e.damage)) { R.foul(app.boat, e.rule, why, name(other), e.damage); referee(); if (hurt) say(`${$('note').textContent}${hurt}`, 12); } else tell(`You and ${name(other)} touched, and you were in the wrong: ${why}${by}.${hurt}`, 10, 1); }
    else if (e.wrong === other) tell(`${name(other)} touched you and was in the wrong: ${why}${by}.${racing && ran.get(other)?.n === shared.n ? (e.damage ? ` ${name(other)} is out of the race.` : ` ${name(other)} owes two turns.`) : ''}${hurt}`, 10, 1);
    else tell(`You and ${name(other)} touched.${hurt}`, 7, 1);
    app.changed();
  }
}

/** Take the host's wind, sky and clocks, and go to the host's chart if this is not it. */
function follow(w) {
  if (sig && !flying && signature(app, false) !== sig && performance.now() - nagged > 15e3) { nagged = performance.now(); tell(`${leader()} sets the wind, the sky and the place while you sail together.`, 7); }
  followWorld(app, w, net.now()); sig = signature(app, false);
  if (w.design) { const d = cleanDesign(w.design); if (d && designKey(d) === w.dk) sent = d; } const want = worldKey(w.place, w.dk); if (want === worldKey(app.place, app.designKey)) { if (fresh && !flying && hostAt()) { fresh = false; restart(); sig = signature(app, false); } return; } if (want === flying || want === tried) return; const d = w.dk ? (designKey(sent) === w.dk ? sent : null) : null; if (w.dk && !d) return;      // the design comes with one message in five
  flying = want; fresh = false; Promise.resolve(d ? sailDesign(d, true) : w.place ? goTo(w.place.lat, w.place.lon, w.place.name, true) : goToIslands(true)).catch(() => {}).then(() => { tried = flying; flying = sig = ''; setTimeout(() => { tried = ''; }, 30e3); });
}
/** Join a room. Someone who comes into one that is already going is put in the water by the host (see apart). */
function enter(room, mine = false) { fresh = true; net.join(relay, room, { backup, mine }); }
/** Where the host is on this chart, if known: { x, z, heading }. */
function hostAt() {
  const f = net.guest && (net.peers.get(mates.crewing(net.host) || net.host)?.poses.at(-1) || (net.host === office.id && [...net.peers.values()].find((p) => p.poses.length)?.poses.at(-1)))?.f; if (!f || poseWorld(f) !== worldTag(worldKey(app.place, app.designKey))) return null;
  const [x, y, z, w] = f.subarray(4, 8); return { x: f[1], z: f[3], heading: ((Math.atan2(-2 * (x * z + y * w), 1 - 2 * (x * x + y * y)) / DEG) % 360 + 360) % 360 };
}
/** Sailing together, boats do not all start on one spot: each has a place in a line across the wind, by the host if she is in sight, else at the berth. */
function apart(go) {
  if (!net.id) return go;
  const at = hostAt(), base = at || go, f = wx.from * DEG, k = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5][net.id - 1] ?? 0, deep = app.boat.spec.keel.draft + 1.5, low = ebb();
  for (const back of at ? [1, 2, 3] : [0, 1, 2, 3]) for (const side of k ? [k, -k] : [0]) {
    const x = base.x + Math.cos(f) * side * 45 - Math.sin(f) * back * 50, z = base.z + Math.sin(f) * side * 45 + Math.cos(f) * back * 50;
    if ((!app.place || app.place.inside(x, z, 300)) && depthAt(x, z) - low > deep) return { ...go, x, z, heading: at ? at.heading : go.heading };
  }
  return go;
}
/** Each frame: say how this boat lies, draw the others, and now and then pass on who this is and (the host) the weather. */
function together(dt, ox, oz) {
  if (!net.room) return;
  const b = app.boat; { const k = worldKey(app.place, app.designKey); if (tagOf !== k) { tagOf = k; tag = worldTag(k); } }
  const state = app.meet.stand(b, app.race, closeHauled); office.update(dt); mates.update(dt); hazardOver();
  if (net.beat(dt) && !office.me && !mates.aboard) net.pose(packPose(b, net.now(), { world: tag, eta: wx.water(b.p[0], b.p[2], _eta).h, lights: app.lights.navOn, state }));
  app.others.update(dt, ox, oz, tag, wakeStamps); if (office.me || mates.aboard) app.meet.clock += dt; else app.meet.update(dt, tag, state); if (app.meet.events.length) touches(); keepRace(); stars.follow(shared && !office.me && !mates.aboard && app.race.n !== shared.n ? null : shared);
  if ((slow += dt) < 0.5 || !net.id) return; slow = 0; closeHauled = bestAngles(b.polar, Math.max(3, wx.tws / KN)).up;
  const me = mine(), m = JSON.stringify(me); if (m !== told) { told = m; net.say(me); }
  for (const p of net.peers.values()) if (p.me && !p.met) { p.met = true; tell(`${p.me.name || `Boat ${p.id}`} is sailing with you.`, 6); app.changed(); }
  if (net.isHost) { const s = signature(app); if (s !== sentSig || (sinceWorld += 0.5) >= 2) { const W = packWorld(app, net.now()); if (app.design && fits(app.design)) { W.dk = app.designKey; if (s !== sentSig || ++sentN % 5 === 0) W.design = app.design; } sentSig = s; sinceWorld = 0; net.say(W); } }
  if (office.runs) { if (shared && shared.w !== tag) shared = null; const r = JSON.stringify(raceNews()); if (r !== sentRace || (shared && (sinceRace += 0.5) >= 2)) { sentRace = r; sinceRace = 0; net.say(JSON.parse(r)); } }
  const run = myRun(), r = run ? JSON.stringify(run) : ''; if (r && (r !== sentRan || (sinceRan += 0.5) >= 2)) { sinceRan = 0; net.say(run); if (r.replace(/"dist":\d+/, '') !== sentRan.replace(/"dist":\d+/, '')) app.changed(); } sentRan = r;
}
app.together = {
  can: !!relay || !!backup, leader, runner, called: (id) => called(id),
  /** Open a room and hand over the link to it. */
  /** committee: to run the races there, not to sail. */
  start(committee) { if (!(relay || backup) || net.room) return; office.wish = !!committee; enter(roomCode(), true); if (net.via === 'main') this.invite(); },
  leave() { net.leave(); say('You are sailing alone again.', 5); },
  async invite() { if (!net.room) return; const how = await share(shareLink(location.href, baseId(app.boat.id), app.place, net.room, pictured()), 'Come sailing'); if (how === 'copied') say('Invitation copied. Whoever opens it is put in the water beside you.', 9); },
  /** Start again just to leeward of another boat. */
  alongside(id) {
    const o = app.others.seen().find((q) => q.id === id), f = wx.from * DEG; if (!o || stays()) return;
    const x = o.x - Math.sin(f) * 45, z = o.z + Math.cos(f) * 45; if (depthAt(x, z) - ebb() < app.boat.spec.keel.draft + 1) return say(`There is not the water for you beside ${o.name}.`, 6);
    restart({ x, z, heading: o.heading });
  },
  rename() { const n = prompt('Your name, as the other boats see it:', settings.sailor || ''); if (n != null) changeSettings({ sailor: n }); },
};

// ------------------------------------------------------------------ physics

const STEP = 1 / 60;
function tick(dt) {
  if (office.me) return stand(dt); if (mates.aboard) return ride(dt);
  keepRules(dt); wx.at[0] = app.boat.p[0] - wx.carried[0]; wx.at[1] = app.boat.p[2] - wx.carried[1]; if ((beat += dt) > 0.5) { beat = 0; surroundings(); } app.tide.step(dt); setLevel(app.tide.level); wx.step(dt); const T = app.tide; app.boat.tackle.rise = T.on ? Math.max(0, T.high - T.level) : 0; app.crew.ebb = !T.on ? 0 : T.range ? T.level + T.range / 2 : T.level - Math.min(...T.curve.level); app.mooring?.step(dt, wx); app.crew.update(dt); app.hazards.step(dt, app.boat, wx); app.boat.step(dt, wx); app.mooring?.bump(app.boat, wx); overhead(dt);
  const d = (app.boat.depth = -wx.bed(app.boat.p[0], app.boat.p[2])); app.boat.aground = d < app.boat.draftNow || app.boat.touch.t > 0; if (app.boat.touch.hit) struck(app.boat.touch); app.life.often = settings.life; if (app.hazards.now) { app.life.wait = Math.max(app.life.wait || 0, 30); for (const g of app.life.groups) g.gone = true; } app.life.step(dt, app.boat, wx, sky.sunHeight < -4);
  if (stars.on) { stars.step(dt); app.crew.righting = stars.over ? 'Capsized. The crew are righting her.' : ''; } else app.crew.righting = '';
  app.track.add(app.boat.p[0], app.boat.p[2]);
  if (app.race.on) { const R = app.race; R.step(dt, app.boat, shared && R.n === shared.n && net.id ? (net.now() - shared.t0) / 1000 : undefined); if (R.events.length) referee(); }
}

/** A step for one of somebody else's crew: the weather, the tide and the race go on, and the boat lies as her skipper's browser says. */
function ride(dt) {
  const b = app.boat, R = app.race, crew = app.crew; wx.at[0] = b.p[0] - wx.carried[0]; wx.at[1] = b.p[2] - wx.carried[1]; if ((beat += dt) > 0.5) { beat = 0; surroundings(); } app.tide.step(dt); setLevel(app.tide.level); wx.step(dt); app.mooring?.step(dt, wx);
  if (mates.step(dt)) { b._instruments(wx.wind(b.p[0], b.p[2], 10, [0, 0, 0]), { u: 0, w: 0 }, b.v[0], -b.v[2], wx.flow); const o = b.out; crew.tws = o.tws; crew.twa = o.twa; crew.aws = o.aws; app.track.add(b.p[0], b.p[2]); }
  b.depth = b.tackle.depth = -wx.bed(b.p[0], b.p[2]); b.aground = b.depth < b.draftNow; if (crew.said && (crew.saidT -= dt) < 0) crew.said = null;
  if (!R.on) return; R.step(dt, b, shared && R.n === shared.n && net.id ? (net.now() - shared.t0) / 1000 : undefined); if (R.events.length) referee();
  const V = mates.deck?.view, C = R.course; if (V && R.view && C) { R.next = Math.min(V.next, C.legs.length); const on = R.next >= 0; Object.assign(R.view, { text: V.text, bearing: V.bearing, dist: V.dist, done: V.done, started: on, mark: on && R.next < C.legs.length ? C.legs[R.next] : null, at: on ? C.path[Math.min(R.next + 1, C.path.length - 1)] : C.mid }); }      // how the skipper's browser judges her
}

/** A step for the race committee, who has no boat: the weather, the tide and the race go on, and what is drawn is drawn round the boat being watched, or the line. */
function stand(dt) {
  const b = app.boat, R = app.race, C = R.course, o = office.watch && office.fleet().find((q) => q.id === office.watch && q.x != null), [x, z] = o ? [o.x, o.z] : C ? C.boat : [b.p[0], b.p[2]]; b.p[0] = x; b.p[1] = 0; b.p[2] = z; b.v.fill(0); b.w.fill(0); b.q[0] = b.q[1] = b.q[2] = 0; b.q[3] = 1; b._rot();
  wx.at[0] = x - wx.carried[0]; wx.at[1] = z - wx.carried[1]; if ((beat += dt) > 0.5) { beat = 0; surroundings(); } app.tide.step(dt); setLevel(app.tide.level); wx.step(dt); app.mooring?.step(dt, wx); b.depth = depthAt(x, z); b.aground = false;
  if (R.on) { R.step(dt, b, shared && R.n === shared.n && net.id ? (net.now() - shared.t0) / 1000 : undefined); if (R.events.length) referee(); }
}

// ------------------------------------------------------------------- frame

const toBoat = new THREE.Matrix4(), shadowRef = new THREE.Matrix4(), _m = new THREE.Matrix4(), stamps = [];
const aim = new THREE.Vector3(); let shadowAge = 99;
{ const c = env.light.shadow.camera; c.up.set(0, 1, 0); c.near = 1; c.far = 62; env.light.shadow.bias = -0.00015; }

function place(dt) {
  const b = app.boat, g = app.model.group, o = b.origin(), ox = b.p[0], oz = b.p[2];
  g.position.set(o[0] - ox, o[1] - (b.spec.sink || 0), o[2] - oz); g.quaternion.set(...b.q); g.visible = !office.me; app.gear.update(dt, b); g.updateMatrixWorld(true);      // sink: loaded, she is drawn that much lower than her marks (specs.js)
  chart.islands.visible = !app.place && !sky.box; if (app.place) app.place.group.visible = !sky.box;
  light(dt); toBoat.copy(g.matrixWorld).invert(); sea.update(wx, ox, oz, toBoat, dt); app.tackle.update(); app.committee.update(dt); app.landmarks.update(dt); app.starView.update(dt); app.buoys.update(dt); sea.bottom(depthAt, app.tide.level, ox, oz); chart.group.position.set(-ox, -app.tide.level, -oz);       // the sea stays at height 0 and the land sinks and rises
  app.player._stern.copy(g.position); app.player._stern.y *= 0.4; app.people?.update(dt);

  // The sun's shadows: drawn afresh every frame on a computer and every few frames on a headset, in between
  // which the old shadow map is carried round with the boat.
  const S = b.spec, L = S.lwl, top = S.main.head[0], H = env.light; shadowAge++;
  if (!quest || shadowAge >= 6) {
    shadowAge = 0; aim.set(0, top * 0.36, -L * 0.48).applyMatrix4(g.matrixWorld); const r = Math.hypot(L * 0.56, top * 0.4) + 0.5, c = H.shadow.camera;
    c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); H.target.position.copy(aim); H.position.copy(aim).addScaledVector(env.sun, 30); H.updateMatrixWorld(); H.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = H.intensity > 0.004; shadowRef.copy(g.matrixWorld);
  } else {
    if (shadowAge === 1) lightKeep.copy(H.shadow.matrix);
    H.shadow.matrix.copy(lightKeep).multiply(shadowRef).multiply(_m.copy(g.matrixWorld).invert());
  }
  stamps.length = 0; sea.wakes.wakes.step(dt); if (!office.me) wakeStamps(b, dt); together(dt, ox, oz); if (!office.me) sea.wakes.wakes.rock(b, wx, dt); breakers(dt, ox, oz); app.hazardView.update(dt, ox, oz, stamps); app.creatures.update(dt, app.life, wx, ox, oz, stamps);
}
const lightKeep = new THREE.Matrix4();

function wakeStamps(b, dt) {
  const S = b.spec, rate = dt * 60, half = b.hull.bMax; sea.wakes.wakes.add(b, dt, wx.carried);      // the waves and the white water she leaves: wake.js
  const at = (x, s, w, a) => { const p = b.toWorld(x, -S.kg, b.lcg - s); stamps.push([b.p[0] + p[0] - wx.carried[0], b.p[2] + p[2] - wx.carried[1], w, a * rate]); };
  for (const e of b.wet.edge) { const a = Math.max(e.spray, Math.min(1, e.green * 2)); if (a > 0.08) at(e.x + e.sd * 0.4, e.s, half * (0.8 + a), a * 0.07); }      // where the spray falls
  const th = Math.max(...b.c.throttle.map(Math.abs)); if (th > 0.02) for (const sd of b.hull.sides) at(sd * S.hull.c, -0.9, half * 1.8, th * 0.12);
}

/** Spray and the sound of breakers: look at a few spots round the boat, and where a crest is falling over throw some up. */
const _b = {}, _s = {}; let surfDue = 0;
function breakers(dt, ox, oz) {
  const hs = wx.hs; if (hs < 0.5) return; surfDue += dt * (quest ? 60 : 150);
  for (; surfDue > 1; surfDue--) {
    const a = Math.random() * 6.283, r = 12 + 170 * Math.random(), x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r, d = depthAt(x, z); if (d < 0.3 || d > hs * 2.7) continue;
    const white = surf(d, hs, _s).white * onshore(d, depthAt(x + wx.runTo[0] * AHEAD, z + wx.runTo[1] * AHEAD)); if (white < 0.4) continue; const w = wx.water(x, z, _b); if (w.h < 0.3 * hs * _s.gain) continue;
    app.hazardView._spray(x, z, w.h, quest ? 5 : 14, 1 + hs * 0.6, 1.2 + hs * 1.3, 0.35 + 0.15 * hs, ox, oz, 0.5); if (Math.random() < 0.08) sound.burst('splash', r, Math.min(1.3, hs * 0.4));
  }
}

const wind = [0, 0, 0];
/** Lamps, rain and wet decks. */
function outdoors(dt) {
  const XR = renderer.xr, layer = XR.isPresenting && XR.getBaseLayer?.(), tall = layer ? layer.textureHeight || layer.framebufferHeight || 1800 : renderer.domElement.height, b = app.boat; app.lights.update(dt, tall);
  wx.wind(b.p[0], b.p[2], 4, wind); const o = b.out, g = (o.cog * Math.PI) / 180, sp = (o.sog || 0) * KN; rain.update(dt, sky, wind, [sp * Math.sin(g), 0, -sp * Math.cos(g)], toBoat, app.roof, tall); sea.u.uRain.value = Math.min(1, sky.is.rain / 9); spray.crests(dt, wx, sea.u.uBreak.value); spray.update(dt, wind, toBoat, tall);
  const wet = (app.wet = Math.min(1, Math.max(0, (app.wet || 0) + dt * (sky.is.rain > 0.1 ? 0.1 + sky.is.rain * 0.05 : b.wet.slam > 0.1 ? 0.25 * b.wet.slam : -0.012)))); for (const [m, dry, col] of damp) { m.roughness = dry * (1 - 0.6 * wet); m.color.copy(col).multiplyScalar(1 - 0.24 * wet); }
}
/**
 * How much to draw of what is below. From outside, or at a helm out on deck, she is shut up: doors closed, windows dark, nothing
 * behind them. Coming down into a catamaran's cockpit, or to a monohull's companionway, opens her, and going below shows the rest.
 * A boat whose model has no doors to shut (an imported one) only loses her small pieces while nobody is near them.
 */
function furnish() {
  const F = app.model.furnishings, P = app.player; if (!F?.meshes.length) return false; if (P.mode !== 'deck' && !P.inXR) return F.show(F.shut ? SHUT : LARGE);
  const me = P.inXR ? P._head(_eye).add(P.pos) : P.pos, y = P.pos.y, D = F.door, mono = app.boat.spec.mono;
  if (!D) return F.show(P.inside || F.near(me.x, y, me.z, F.stage === ALL ? 2.45 : 2.3) ? ALL : LARGE);
  const s = -me.z, open = F.stage === SHUT ? 0 : 0.2;
  if (mono) return F.show(P.inside || (s > D[2] - 0.1 && y < D[1] - 0.1) || (s < D[2] + 0.3 && y < D[1] + 0.6 && Math.hypot(me.x - D[0], s - D[2]) < 2.3 + open) ? ALL : SHUT);
  const H = P.steer, steering = H.s > D[2] && Math.hypot(me.x - H.t, s - H.s) < 0.9;   // at a wheel inside
  return F.show(Math.abs(y - D[1]) < 0.25 ? (s < D[2] - 0.1 || steering ? SALOON : ALL) : y < D[1] && s > 2 ? ALL : SHUT);
}
app.furnish = furnish;
const damp = [materials.nonskid, materials.teak].map((m) => [m, m.roughness, m.color.clone()]);
const _eye = new THREE.Vector3(), _look = new THREE.Vector3();
let timer = performance.now(), fps = 60;
renderer.setAnimationLoop((time, frame) => {
  const now = performance.now(), dt = Math.min((now - timer) / 1000, 0.1); timer = now; if (!app.ready) return;
  app.player.update(dt, frame);
  const n = Math.max(1, Math.ceil(dt / STEP - 0.02)); for (let i = 0; i < n; i++) tick(dt / n);      // whole frames, so motion stays smooth at any refresh rate
  if (app.boat.damage.events.length) broken(); place(dt); outdoors(dt); app.player.pose(wx, app.boat.p[0], app.boat.p[2]); voices();
  if (furnish()) renderer.shadowMap.needsUpdate = true;
  sea.drawWake(renderer, stamps, dt); app.hud.update(dt); app.screens.update(dt, camera.getWorldPosition(_eye), camera.getWorldDirection(_look)); app.plotter.update(dt); app.plan.update(dt); sound.update(dt, app.boat, app.player.inside, sky.is.rain);
  app.officeView.update(dt); if (!app.officeView.covers) renderer.render(scene, camera);
  fps = fps * 0.95 + 0.05 * (1 / Math.max(dt, 1e-3));
});
app.fps = () => fps;
/** Fast-forward, for testing: sail on for some seconds without waiting. `each` is called every frame. */
app.advance = (seconds, each) => { for (let t = 0; t < seconds; t += 1 / 30) { tick(1 / 60); tick(1 / 60); if (app.boat.damage.events.length) broken(); place(1 / 30); sea.drawWake(renderer, stamps, 1 / 30); app.hud._read(1 / 30); if (each) each(t); } };

// --------------------------------------------------------------------- page

let quiet = 0;
function say(text, seconds = 0) { $('note').textContent = text; $('note').hidden = !text; clearTimeout(quiet); if (seconds) quiet = setTimeout(() => say(''), seconds * 1000); }
/** Say something on the page and, for a headset, on the instruments. level: 0 to 2, how much it matters. */
function tell(text, seconds = 6, level = 0) { say(text, seconds); if (office.me) office.note(text); if (app.crew) { app.crew.said = [text, level]; app.crew.saidT = seconds; } }
function refresh() { if (!app.player) return; for (const b of $('views').children) b.classList.toggle('on', b.dataset.mode === app.player.mode); }
/** A boat that is not in specs.js (imported, or of a fleet: tools/club.py) sails on its own SAILING spec, and its own polars if it brought them. */
for (const b of BOATS) if (b.sailing && !SAILING[b.id]) adopt(b.id, b.sailing, b.polars);
const sailed = BOATS.filter((b) => SAILING[b.id]);
/** The boats of the visitor's harbor that can be sailed, for the lists on the page and in the menu. */
function showHarbor() {
  const now = harbor(app.boat?.id, sailed); if (app.harbor.length === now.length && now.every((b, i) => b === app.harbor[i])) return;
  app.harbor = now; fillPicker($('boat'), now, app.boat?.id);
}
showHarbor(); mountHarbor($('harbor'), sailed); onSettings(() => { showHarbor(); if (app.boat) app.changed(); });
if (IMPORTS) mountImporter($('imports'), { builtIn: BOATS, go: (id) => { const u = new URL(location.href); u.searchParams.set('boat', id); location.href = u.href; } });
mountBackup($('imports'), { builtIn: BOATS, imports: IMPORTS, restored() { if (!app.boat) return; seatCrew(); app.clearWater(); applyOptions(app.model); app.look.load().then(() => app.changed()); } });
mountDeveloper($('imports')); mountVisits($('imports')); countVR(renderer.xr);
mountBuild($('build'), () => app.boat?.id || $('boat').value);
$('settings-toggle').onclick = () => { $('imports').hidden = !$('imports').hidden; $('settings-toggle').setAttribute('aria-expanded', String(!$('imports').hidden)); };
$('boat').onchange = () => load($('boat').value);
for (const b of $('views').children) b.onclick = () => app.player?.setMode(b.dataset.mode);
$('share').onclick = async () => {
  if (!app.boat) return;
  const id = baseId(app.boat.id), name = app.model.spec.name, p = app.place, pic = pictured(), scene = pic ? SKYBOXES[pic].name : '', how = await share(shareLink(location.href, id, p, net.room, pic), `Sailing the ${name}${p ? ` at ${p.name}` : ''}${pic ? ` (${scene})` : ''}`);
  const own = BOATS.find((b) => b.id === id)?.imported ? ` You imported this boat, so it opens only for someone who has imported it too.` : '';
  if (how === 'copied') say(`Link copied: the ${name}${p ? ` at ${p.name}` : pic ? '' : ', among the made-up islands'}${pic ? `, with the picture “${scene}” all round` : ''}.${own}`, own ? 9 : 5); else if (own && how !== 'cancelled') say(own.trim(), 9);
};
$('hide').onclick = () => document.body.classList.toggle('compact');
$('keys-toggle').onclick = () => { $('keys').hidden = !$('keys').hidden; $('keys-toggle').setAttribute('aria-expanded', String(!$('keys').hidden)); };
addEventListener('pointerdown', () => sound.start()); addEventListener('keydown', () => sound.start());      // either lets a page make sound
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

if (params.has('emulate')) { // developer aid, as in the walkthrough: Meta's WebXR emulator from a CDN
  const IWER = await import('https://cdn.jsdelivr.net/npm/iwer@2.9.2/build/iwer.module.min.js'), device = new IWER.XRDevice(IWER.metaQuest3); device.installRuntime({ forceInstall: true }); window.xrDevice = device;
}
if (app.around !== 'drawn') surround(app.around);
const wanted = params.get('boat'), first = (app.harbor[0] || sailed[0]).id; if (!(await load(BOATS.some((b) => b.id === wanted) && SAILING[wanted] ? wanted : first))) await load(first);
const missing = wanted && app.boat?.id !== wanted ? () => say(`The boat in that link (${wanted.slice(0, 40)}) is not ${IMPORTS ? 'in this browser' : 'one of the boats here'}, so this is the ${app.model.spec.name}.${IMPORTS ? ' If it was imported from git, import it under Settings.' : ''}`, 12) : null;

const invited = () => { const room = cleanRoom(params.get('with')); if (room && (relay || backup)) enter(room); else if (room) say('That link is an invitation to sail together, which this copy of the site cannot do yet.', 9); };
// Where the address says, or else where this site starts. An invitation without a place is to the made-up islands.
const home = START && !params.has('at') && !params.has('with') && PLACES.find(([name]) => name === START), at = home ? home.slice(1) : params.has('at') && position(params.get('at'));
const own = params.get('mine') && designs().find((q) => q.id === params.get('mine'));
if (own) sailDesign(own).then(() => { missing?.(); invited(); }); else if (at) goTo(at[0], at[1], (home ? START : params.get('name') || 'your position').slice(0, 60)).then(() => { missing?.(); invited(); }); else { missing?.(); invited(); }

// Where to sail: a name, a latitude and longitude, or a map link
const hits = (list) => $('found').replaceChildren(...list.map((r) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = r.where ? `${r.name}, ${r.where}` : r.name; b.onclick = () => { hits([]); $('where').value = ''; goTo(r.lat, r.lon, r.name); }; return b; }));
$('find').onsubmit = async (e) => {
  e.preventDefault(); const q = $('where').value.trim(), p = position(q); $('where').blur(); if (!q) return hits([]);
  if (p) { hits([]); $('where').value = ''; return goTo(p[0], p[1], `${Math.abs(p[0]).toFixed(2)}°${p[0] < 0 ? 'S' : 'N'} ${Math.abs(p[1]).toFixed(2)}°${p[1] < 0 ? 'W' : 'E'}`); }
  if (/^https?:/i.test(q)) return say('There is no position in that link. Open it, then copy the full address from the browser’s address bar.', 9);
  try { const r = await findPlaces(q); hits(r); if (!r.length) say(`Nothing found for “${q}”. Try a nearby town, or a latitude and longitude.`, 7); } catch { say('The place search did not answer. Try again, or give a latitude and longitude.', 7); }
};

const vr = $('vr'), note = $('vr-note');
async function setupVR() {
  const no = (m) => { vr.disabled = true; note.textContent = m; };
  if (!window.isSecureContext) return no('VR needs a secure (https) address. See the README.');
  if (!navigator.xr) return no('No WebXR here. Open this page in a headset’s browser to sail in VR.');
  let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch { /* blocked by policy */ } if (!ok) return no('No headset found. Open this page in a headset’s browser to sail in VR.');
  vr.disabled = false; note.textContent = 'Take hold of the wheel with the grip button, or pinch it.';
  const enter = vr.onclick = async () => {
    if (renderer.xr.isPresenting) return renderer.xr.getSession().end();
    try {
      const s = await navigator.xr.requestSession('immersive-vr', XR_FEATURES); sound.start();
      s.addEventListener('end', () => { vr.textContent = 'Enter VR'; document.body.classList.remove('in-vr'); dispatchEvent(new Event('resize')); });
      await renderer.xr.setSession(s); vr.textContent = 'Exit VR'; document.body.classList.add('in-vr');
    } catch (err) { note.textContent = `Could not start VR: ${err.message}`; }
  };
  carryOn(enter, (t) => { note.textContent = t; });
}
setupVR();
