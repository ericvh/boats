// The sailing simulator: puts the boat model, the physics, the sea and the person together.

import * as THREE from 'three';
import { makeEnvironment } from '../env.js';
import { makeMaterials } from '../materials.js';
import { Kit } from '../kit.js';
import { BOATS } from '../boats/registry.js';
import { SAILING } from './specs.js';
import { Boat } from './boat.js';
import { Weather, KN } from './weather.js';
import { Sea, hullMap } from './sea.js';
import { Rig } from './rig.js';
import { Chart, depthAt } from './chart.js';
import { Crew, bestAngles } from './crew.js';
import { Sound } from './sound.js';
import { Hud } from './hud.js';
import { Player } from './player.js';
import { Screens, Track } from './screens.js';

Kit.split = true;                                        // keep booms, stowed sails and wheels as separate pieces

const $ = (id) => document.getElementById(id), params = new URLSearchParams(location.search);
const quest = /OculusBrowser|Quest|Pico/i.test(navigator.userAgent) || params.has('light');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.8;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = quest ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); if (quest) renderer.xr.setFoveation(1);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.06, 3600), rig = new THREE.Group();
rig.add(camera); scene.add(rig);
const env = makeEnvironment(renderer, scene, { shadowSize: quest ? [2048, 2048] : [4096, 4096] });
scene.remove(env.ocean); scene.fog = new THREE.Fog(env.ocean.material.uniforms.uHorizon.value, 500, 4600);
const sea = new Sea(env, quest), chart = new Chart(), sound = new Sound(), materials = makeMaterials();
scene.add(sea.mesh, chart.group);

// Where a person stands to steer each boat
const HELM = { windelo54: 'wheel', windelo54l: 'wheel', catalina25: 'cockpit' };
const num = (k, d, a, b) => { const v = Number(params.get(k)); return params.has(k) && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const wx = new Weather({ tws: num('wind', 14, 2, 45) * KN, from: num('from', 0, 0, 360), gust: 0.5, sea: ['sheltered', 'bay', 'open'].includes(params.get('sea')) ? params.get('sea') : 'sheltered' });

const app = { renderer, scene, camera, rig, env, sea, chart, sound, wx, boats: BOATS, boat: null, model: null, gear: null, crew: null, hud: null, player: null, screens: null, track: new Track(), ready: false,
  load, restart, race, setWind, changed() { app.hud?.refresh(); refresh(); }, best: () => bestAngles(app.boat.id, app.boat.out.tws || wx.tws / KN) };
window.sim = app;

// ------------------------------------------------------------------- boats

const built = new Map(); let asked = 0;
async function load(id) {
  const turn = ++asked, entry = BOATS.find((b) => b.id === id); if (!entry || !SAILING[id]) return false;
  say(`Building the ${entry.name}…`);
  await new Promise((r) => setTimeout(r, 30));
  let k;
  try { k = built.get(id) || make(id, (await entry.load()).build(materials)); } catch (err) { console.error(err); say(`The ${entry.name} could not be loaded.`); return false; }
  built.set(id, k); if (turn !== asked) return true;
  if (app.model) scene.remove(app.model.group);
  Object.assign(app, { model: k.model, gear: k.gear, screens: k.screens, boat: new Boat(id, SAILING[id]) }); app.crew = new Crew(app.boat);
  scene.add(k.model.group); sea.setBoat(k.map, SAILING[id].hull.deck + (SAILING[id].mono ? 0.1 : 0.25));
  if (!app.hud) { app.player = new Player(app); app.hud = new Hud(app); }
  restart();
  const steer = k.model.places.find((p) => p.id === (HELM[id] || 'helm')), w = k.gear.wheels.reduce((a, b) => (!a || Math.abs(b.at.x - steer.t) < Math.abs(a.at.x - steer.t) ? b : a), null);
  app.player.boatChanged(w ? { ...steer, t: w.at.x, s: -w.at.z - 0.58, heading: 0 } : { ...steer, heading: 0 });   // square behind the wheel
  mountDials(steer);
  $('title').textContent = k.model.spec.name; $('boat').value = id; document.title = `Sailing the ${k.model.spec.name}`;
  const url = new URL(location.href); url.searchParams.set('boat', id); history.replaceState(null, '', url); $('walk').href = `./index.html?boat=${id}`;
  app.ready = true; say(''); app.changed(); return true;
}

function make(id, model) {
  const spec = SAILING[id]; model.group.remove(model.navMesh); model.group.rotation.order = 'YXZ';
  const gear = new Rig(model, spec, materials), screens = new Screens(app, model, quest), skip = new Set(); gear.group.add(screens.group);
  gear.group.traverse((m) => skip.add(m)); for (const p of Object.values(model.parts)) p.group.traverse((m) => skip.add(m));
  model.group.traverse((m) => { if (m.isMesh) m.frustumCulled = m.frustumCulled && !m.material.transparent; });
  return { model, gear, screens, map: hullMap(model.group, skip) };
}

/** Instruments: just ahead of the wheel, or on the cabin bulkhead of the little keelboat. */
function mountDials(steer) {
  const g = app.gear, floor = app.player.pos.y, eye = new THREE.Vector3(app.player.pos.x, floor + app.player.eye, app.player.pos.z), w = g.wheels.reduce((a, b) => (!a || Math.abs(b.at.x - steer.t) < Math.abs(a.at.x - steer.t) ? b : a), null);
  const at = w ? new THREE.Vector3(w.at.x, Math.min(w.at.y + w.r + 0.08, eye.y - 0.2), w.at.z - 0.34) : new THREE.Vector3(0.0, 1.62, -2.35);
  app.hud.spare = app.screens.list.filter((s) => s.at.distanceTo(eye) < 1.6).length >= 2;             // two or more of her own screens in front of the helm
  app.hud.dials.mesh.scale.setScalar(0.78); app.hud.mount(app.model, at, eye);
}

/** Put the boat back at the start, sailing on a close reach with the right sails up. */
function restart() {
  const b = app.boat, tws = wx.tws / KN, from = wx.from; chart.stop(); app.track.pts.length = 0; wx.waveFrom = from; wx._waves(1);
  b.reset({ x: 0, z: 0, heading: (from - 70 + 360) % 360, speed: Math.min(3, wx.tws * 0.35) });
  b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); app.crew.autoSail = true; app.crew.prepare(tws); app.crew.holdWind(70);
  for (let i = 0; i < 60 * 12; i++) tick(1 / 60); if (app.hud) { app.hud.v = null; app.hud._read(0); app.hud._dials(); app.screens.fresh(); }
}
function race() { chart.lay(app.boat, wx); say('Course laid. Sail to the mark under the orange beam.', 8); }
function setWind(knots, from) {
  if (knots != null) wx.tws = knots * KN;
  if (from != null) { wx.from = from; wx.waveFrom = from; }
}

// ------------------------------------------------------------------ physics

const STEP = 1 / 60;
function tick(dt) {
  wx.step(dt); app.crew.update(dt); app.boat.step(dt, wx);
  const d = (app.boat.depth = depthAt(app.boat.p[0], app.boat.p[2])); app.boat.aground = d < app.boat.draftNow;
  if (d < 0.2) { const b = app.boat, gx = depthAt(b.p[0] + 4, b.p[2]) - depthAt(b.p[0] - 4, b.p[2]), gz = depthAt(b.p[0], b.p[2] + 4) - depthAt(b.p[0], b.p[2] - 4), n = Math.hypot(gx, gz) || 1; b.p[0] += (gx / n) * dt * 0.8; b.p[2] += (gz / n) * dt * 0.8; } // never up the beach
  app.track.add(app.boat.p[0], app.boat.p[2]);
  const ev = chart.update(dt, app.boat, wx); if (ev) say(ev === 'finish' ? 'Finished!' : `Round the ${chart.course.names[chart.course.next].toLowerCase()} next.`, 7);
}

// ------------------------------------------------------------------- frame

const toBoat = new THREE.Matrix4(), shadowRef = new THREE.Matrix4(), _m = new THREE.Matrix4(), stamps = [];
const aim = new THREE.Vector3(); let shadowAge = 99;
{ const c = env.light.shadow.camera; c.up.set(0, 1, 0); c.near = 1; c.far = 62; env.light.shadow.bias = -0.00015; }

function place(dt) {
  const b = app.boat, g = app.model.group, o = b.origin(), ox = b.p[0], oz = b.p[2];
  g.position.set(o[0] - ox, o[1], o[2] - oz); g.quaternion.set(...b.q); app.gear.update(dt, b); g.updateMatrixWorld(true);
  toBoat.copy(g.matrixWorld).invert(); sea.update(wx, ox, oz, toBoat, dt); chart.group.position.set(-ox, 0, -oz);
  app.player._stern.copy(g.position); app.player._stern.y *= 0.4;

  // The sun's shadows: drawn afresh every frame on a computer and every few frames on a headset, in between
  // which the old shadow map is carried round with the boat.
  const S = b.spec, L = S.lwl, top = S.main.head[0], H = env.light; shadowAge++;
  if (!quest || shadowAge >= 6) {
    shadowAge = 0; aim.set(0, top * 0.36, -L * 0.48).applyMatrix4(g.matrixWorld); const r = Math.hypot(L * 0.56, top * 0.4) + 0.5, c = H.shadow.camera;
    c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); H.target.position.copy(aim); H.position.copy(aim).addScaledVector(env.sun, 30); H.updateMatrixWorld(); H.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true; shadowRef.copy(g.matrixWorld);
  } else {
    if (shadowAge === 1) lightKeep.copy(H.shadow.matrix);
    H.shadow.matrix.copy(lightKeep).multiply(shadowRef).multiply(_m.copy(g.matrixWorld).invert());
  }
  wakeStamps(b, dt);
}
const lightKeep = new THREE.Matrix4();

function wakeStamps(b, dt) {
  const S = b.spec, sp = Math.abs(b.out.bsp), k = Math.min(1, Math.max(0, (sp - 1.2) / 8)), rate = dt * 60, half = b.hull.bMax; stamps.length = 0;
  const at = (x, s, w, a) => { const p = b.toWorld(x, -S.kg, b.lcg - s); stamps.push([b.p[0] + p[0], b.p[2] + p[2], w, a * rate]); };
  for (const sd of b.hull.sides) {
    const x = sd * S.hull.c, wet = b.side ? Math.min(1, (b.side[sd].vol / b.hull.hullVol) * 1.4) : 1; if (wet < 0.08) continue;
    at(x, -0.5, half * 2.2, k * 0.075 * wet); at(x, 0.1, half * 1.5, k * 0.06 * wet);                                       // stern wash
    for (const e of [-1, 1]) { at(x + e * half * 0.75, S.lwl * 0.83, half * 0.9, k * k * 0.13 * wet); at(x + e * (half + 0.12), S.lwl * 0.62, half * 0.7, k * k * 0.07 * wet); }   // bow waves
  }
  const th = Math.max(...b.c.throttle.map(Math.abs)); if (th > 0.02) for (const sd of b.hull.sides) at(sd * S.hull.c, -0.9, half * 1.8, th * 0.12);
}

const _eye = new THREE.Vector3(), _look = new THREE.Vector3();
let timer = performance.now(), fps = 60;
renderer.setAnimationLoop((time, frame) => {
  const now = performance.now(), dt = Math.min((now - timer) / 1000, 0.1); timer = now; if (!app.ready) return;
  app.player.update(dt, frame);
  const n = Math.max(1, Math.ceil(dt / STEP - 0.02)); for (let i = 0; i < n; i++) tick(dt / n);      // whole frames, so motion stays smooth at any refresh rate
  place(dt); app.player.pose(wx, app.boat.p[0], app.boat.p[2]);
  sea.drawWake(renderer, stamps, dt); app.hud.update(dt); app.screens.update(dt, camera.getWorldPosition(_eye), camera.getWorldDirection(_look)); sound.update(dt, app.boat, app.player.inside);
  renderer.render(scene, camera);
  fps = fps * 0.95 + 0.05 * (1 / Math.max(dt, 1e-3));
});
app.fps = () => fps;
/** Fast-forward, for testing: sail on for some seconds without waiting. `each` is called every frame. */
app.advance = (seconds, each) => { for (let t = 0; t < seconds; t += 1 / 30) { tick(1 / 60); tick(1 / 60); place(1 / 30); sea.drawWake(renderer, stamps, 1 / 30); app.hud._read(1 / 30); if (each) each(t); } };

// --------------------------------------------------------------------- page

let quiet = 0;
function say(text, seconds = 0) { $('note').textContent = text; $('note').hidden = !text; clearTimeout(quiet); if (seconds) quiet = setTimeout(() => say(''), seconds * 1000); }
function refresh() { if (!app.player) return; for (const b of $('views').children) b.classList.toggle('on', b.dataset.mode === app.player.mode); }
for (const b of BOATS) if (SAILING[b.id]) $('boat').add(new Option(b.name, b.id));
$('boat').onchange = () => load($('boat').value);
for (const b of $('views').children) b.onclick = () => app.player?.setMode(b.dataset.mode);
$('hide').onclick = () => document.body.classList.toggle('compact');
$('keys-toggle').onclick = () => { $('keys').hidden = !$('keys').hidden; $('keys-toggle').setAttribute('aria-expanded', String(!$('keys').hidden)); };
addEventListener('pointerdown', () => sound.start());
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

if (params.has('emulate')) { // developer aid, as in the walkthrough: Meta's WebXR emulator from a CDN
  const IWER = await import('https://cdn.jsdelivr.net/npm/iwer@2.9.2/build/iwer.module.min.js'), device = new IWER.XRDevice(IWER.metaQuest3); device.installRuntime({ forceInstall: true }); window.xrDevice = device;
}
const wanted = params.get('boat'); if (!(await load(SAILING[wanted] ? wanted : 'aura51'))) await load('aura51');

const vr = $('vr'), note = $('vr-note');
async function setupVR() {
  const no = (m) => { vr.disabled = true; note.textContent = m; };
  if (!window.isSecureContext) return no('VR needs a secure (https) address. See the README.');
  if (!navigator.xr) return no('No WebXR here. Open this page in a headset’s browser to sail in VR.');
  let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch { /* blocked by policy */ } if (!ok) return no('No headset found. Open this page in a headset’s browser to sail in VR.');
  vr.disabled = false; note.textContent = 'Take hold of the wheel with the grip button, or pinch it.';
  vr.onclick = async () => {
    if (renderer.xr.isPresenting) return renderer.xr.getSession().end();
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); sound.start();
      s.addEventListener('end', () => { vr.textContent = 'Enter VR'; document.body.classList.remove('in-vr'); dispatchEvent(new Event('resize')); });
      await renderer.xr.setSession(s); vr.textContent = 'Exit VR'; document.body.classList.add('in-vr');
    } catch (err) { note.textContent = `Could not start VR: ${err.message}`; }
  };
}
setupVR();
