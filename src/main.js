import * as THREE from 'three';
import { makeEnvironment } from './env.js';
import { makeMaterials } from './materials.js';
import { BOATS, IMPORTS } from './boats/registry.js';
import { Navigator } from './nav.js';
import { Panel } from './panel.js';
import { Fleet } from './fleet.js';
import { harbor, fillPicker, mountHarbor } from './harbor.js';
import { mountImporter } from './boats/import-ui.js';
import { settings, onSettings, changeSettings, HEIGHT, eyeLevel, heightText } from './settings.js';
import { mountBackup } from './backup-ui.js';
import { XR_FEATURES, carryOn } from './xrui.js';
import { Feedback, mountDeveloper, mountFeedback } from './feedback.js';
import { mountBuild } from './build.js';
import { boatOpened, countVR, mountVisits } from './visits.js';
import { LAYOUTS } from './berths.js';
import { applyOptions, optionButtons, optionNotes, setOption } from './options.js';
import { HOLIDAYS, holidaysOffered, holidaysOn, setHoliday } from './season.js';
import { mountFigures, figuresBoard } from './figures.js';
import { Customizer } from './customize.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
renderer.shadowMap.enabled = true;
// Standalone headsets (Quest) get a lighter shadow setup; Vision Pro and desktops the full one.
// ?full gives a standalone headset the full setup too, to see what it costs; foveation stays on.
const standalone = /OculusBrowser|Quest|Pico/i.test(navigator.userAgent);
const mobileGPU = standalone && !params.has('full');
renderer.shadowMap.type = mobileGPU ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // the boats are static: render the shadow map only when something changes
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
if (standalone) renderer.xr.setFoveation(1);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.06, 3500);
const rig = new THREE.Group(); // the visitor's play space; the headset moves inside it
rig.add(camera);
scene.add(rig);

const env = makeEnvironment(renderer, scene, { shadowSize: mobileGPU ? [4096, 2048] : [8192, 2048] });
const world = new THREE.Group(); // holds the boats; scaled down for the table-top model
scene.add(world);

// Standalone headsets draw only the boats on either side of the selected one; everything else the whole fleet.
const linked = params.get('boat'), wanted = BOATS.some((b) => b.id === linked) ? linked : (harbor()[0] || BOATS[0]).id;
let here = harbor(wanted);      // the boats in the visitor's harbor
const fleet = new Fleet(here, makeMaterials(), mobileGPU ? 1 : Infinity, settings.layout);
world.add(fleet.group);
const app = { renderer, scene, camera, rig, env, world, fleet, boat: null, get harbor() { return here; }, nav: null, panel: null, customizer: null, selectBoat, travel, board, places, say: (t) => { $('hint').textContent = t; }, shown(boat) { showBoat(boat); app.nav?.onChange(); } };
window.app = app;
const drawFigures = mountFigures($('cards'), BOATS);      // her polars and figures, in a window of the Model view
const figBoard = figuresBoard(BOATS); scene.add(figBoard.group);      // and in a headset, which shows no page, on a board by the model's table
const showFigures = () => { const mini = !!app.nav?.mini, vr = !!app.nav?.inXR; drawFigures(app.boat, mini && !vr); figBoard.draw(app.boat, mini && vr, rig.position, world.position.y); };

// ------------------------------------------------------------------- boats

/** Bring the selected boat f (0 to 1) of the way to the origin, and the sea and the shadows with her. */
function travel(f) { fleet.travel(f); env.setFleet(fleet.corners(), fleet.group, f >= 1); }

let asked = 0;
/** Make a boat the one in focus, building it first if need be. Resolves false if it is not available. */
async function selectBoat(id) {
  if (app.customizer?.on && id !== app.customizer.id) app.customizer.close();      // what is not saved waits there
  const turn = ++asked;
  const boat = await fleet.moor(id);
  if (!boat) return false;
  if (turn !== asked || boat === app.boat) return true;   // overtaken by a later choice, or already there
  if (app.nav && app.nav.mini) app.nav.setMini(false);
  const previous = app.boat;
  const far = fleet.select(boat);
  app.boat = boat;
  if (!app.nav) travel(1);      // otherwise nav.js takes us there
  showBoat(boat);
  if (app.nav) { app.nav.boatChanged(far, previous); fleet.fill(); }
  return true;
}

/** A visitor has walked from the dock on to another boat or her gangplank: she is now the chosen one, and nothing is seen to move. */
function board(boat) {
  app.customizer?.close();
  asked++;
  const g = fleet.group, was = g.matrix.clone().invert(), turn = g.rotation.y;
  fleet.select(boat); app.boat = boat; travel(1);
  showBoat(boat);
  app.nav.carried(g.matrix.clone().multiply(was), g.rotation.y - turn);
  fleet.fill();
}

/** Put the chosen boat's name, places and options on the page, and in the address. */
function showBoat(boat) {
  $('title').textContent = boat.spec.name;
  showSub(); app.customizer?.label();
  $('boat').value = boat.id;
  showPlaces();
  $('stats').textContent = `${Math.round(boat.tris / 1000)}k triangles · ${boat.draws} materials`;
  showOptions();
  const url = new URL(location.href);
  url.searchParams.set('boat', boat.id);
  url.searchParams.delete('place');
  history.replaceState(null, '', url);
  boatOpened(BOATS.find((b) => b.id === boat.id), 'walkthrough');
}

/** The places to go to: the chosen boat's own and, in a marina, the dock astern of her first. */
function places() { const dock = !app.photos && fleet.ashore(app.boat); return dock ? [dock, ...app.boat.places] : app.boat.places; }
function showPlaces() {
  $('places').replaceChildren(...places().map((p) => {
    const b = document.createElement('button');
    b.textContent = p.label;
    b.dataset.place = p.id;
    b.onclick = () => app.nav.goTo(p.id);
    return b;
  }));
}

/** The line under her name: her size, and the version modelled, with the choices made among her options (which keel). */
function showSub() {
  const boat = app.boat, says = [...optionNotes(boat), boat.spec.layout].filter(Boolean).join(', ');
  $('sub').textContent = `${boat.spec.loa} m × ${boat.spec.beam} m${says ? ` · ${says}` : ''}`;
}

/** The boat's options (a sprayhood, say), as buttons that turn them on and off; a choice (which keel) has a button for each version. */
function showOptions() {
  const boat = app.boat, list = optionButtons(boat);
  $('options').replaceChildren(...(list.length ? ['Options'] : []), ...list.map((o) => {
    const b = document.createElement('button');
    b.textContent = o.label;
    b.classList.toggle('on', o.on);
    b.setAttribute('aria-pressed', o.on);
    b.onclick = () => { setOption(boat, o.id, o.value); app.panel?.redraw(); b.blur(); };
    return b;
  }));
  showSub(); showFigures();
}

let wantedNow = null;      // the boat about to be chosen, when the one on the page is going
/** How the boats lie: buttons for a line, a ring with the bows out, or a marina. Lays them out again if that, or which boats are in the harbor, has changed. */
function showLayouts() {
  $('layouts').replaceChildren('Moored', ...Object.entries(LAYOUTS).map(([id, L]) => {
    const b = document.createElement('button'); b.textContent = L.name; b.classList.toggle('on', settings.layout === id); b.setAttribute('aria-pressed', settings.layout === id);
    b.onclick = () => changeSettings({ layout: id }); return b;
  }));
  const now = harbor(wantedNow || app.boat?.id || wanted), same = now.length === here.length && now.every((b, i) => b === here[i]);
  if (!same) { here = now; fillPicker($('boat'), here, app.boat?.id); app.panel?.redraw(); }
  if (same && fleet.layout === settings.layout) return;
  app.nav?._land(); fleet.arrange(settings.layout, here); travel(1); if (world.scale.x !== 1) env.setFocus(world.position); /* the model on its table in a headset */ fleet.fill();
  if (app.boat) { showPlaces(); app.nav?.relaid(); app.nav?.onChange(); app.panel?.redraw(); }
}

/** In season, Christmas lights and fireworks, as buttons of their own; what they show is loaded when first asked for. */
let festive = null;
async function showHolidays() {
  const on = holidaysOn();
  $('holidays').replaceChildren(...(holidaysOffered() ? ['Holidays', ...HOLIDAYS.map(({ id, label }) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.classList.toggle('on', on[id]);
    b.setAttribute('aria-pressed', on[id]);
    b.onclick = () => { setHoliday(id, !holidaysOn()[id]); app.panel?.redraw(); };
    return b;
  })] : []));
  if (!festive && !on.christmas && !on.fireworks) return;
  try { app.holiday = await (festive ||= import('./holiday.js').then(({ Holiday }) => new Holiday(app, mobileGPU))); app.holiday.set(holidaysOn()); } catch (err) { console.error(err); festive = null; }
}

// the headset menu changes them too: follow the settings, and draw the shadows again
onSettings(() => { if (!app.boat) return; showLayouts(); showOptions(); showHolidays(); if (fleet.refloat()) travel(1); renderer.shadowMap.needsUpdate = true; });

fillPicker($('boat'), here, wanted); const refillHarbor = mountHarbor($('harbor'));
if (IMPORTS) mountImporter($('imports'), { builtIn: BOATS, go: (id) => { const u = new URL(location.href); u.searchParams.set('boat', id); location.href = u.href; } });
$('boat').onchange = async () => {
  const want = $('boat').value;
  $('hint').textContent = 'Loading…';
  const ok = await selectBoat(want);
  $('boat').value = app.boat.id;
  refresh();
  if (!ok) $('hint').textContent = `${BOATS.find((b) => b.id === want).name} is not built yet.`;
};

showLayouts();
if (!(await selectBoat(wanted))) {
  fleet.arrange(settings.layout, here = harbor(BOATS[0].id)); fillPicker($('boat'), here);
  if (!(await selectBoat(BOATS[0].id))) throw new Error('No boat could be loaded');
}

app.feedback = new Feedback(scene, 'walkthrough', () => ({
  boat: { id: BOATS.find((b) => b.id === app.boat.id)?.base || app.boat.id, name: app.boat.spec.name, imported: BOATS.find((b) => b.id === app.boat.id)?.imported },
  group: app.boat.group, eye: camera.getWorldPosition(new THREE.Vector3()), look: camera.getWorldDirection(new THREE.Vector3()), skip: [app.boat.navMesh],
}));
app.nav = new Navigator(app);
app.panel = new Panel(app);
app.customizer = new Customizer(app, $('custom-open'), {
  async changed(next) { refillHarbor(); if (next) wantedNow = next; showLayouts(); wantedNow = null; app.panel.redraw(); },
  go: async (id) => { await selectBoat(id); refresh(); },
});

// ?photos lays 360-degree photos over the boat (see photos.js); ?photos=test uses pictures of the model instead.
let photoNote = '';
if (params.has('photos')) {
  try {
    const { Photos } = await import('./photos.js');
    app.photos = await Photos.open(app, params.get('photos') === 'test');
    app.nav.goTo(app.nav.home);
  } catch (err) { console.warn(err); photoNote = `No 360-degree photos: ${err.message}.`; }
}

// ------------------------------------------------------------------ page UI

$('m-orbit').onclick = () => app.nav.setMode('orbit');
$('m-walk').onclick = () => app.nav.setMode('walk');
$('m-mini').onclick = () => app.nav.setMini(!app.nav.mini);
$('p-sit').onclick = () => { if (app.nav.mode !== 'walk') app.nav.setMode('walk'); app.nav.posture.sit(); };
$('p-lie').onclick = () => { if (app.nav.mode !== 'walk') app.nav.setMode('walk'); app.nav.posture.lie(); };
$('p-stand').onclick = () => app.nav.posture.stand();
$('p-clear').onclick = () => app.nav.posture.clear();
$('hide').onclick = () => document.body.classList.toggle('compact');

// The settings box. Changes show at once in the Walk view, and are remembered in this browser.
$('m-settings').onclick = () => {
  const open = $('settings').hidden;
  $('settings').hidden = !open;
  $('m-settings').classList.toggle('on', open);
  $('m-settings').setAttribute('aria-expanded', open);
};
$('height').min = HEIGHT.min; $('height').max = HEIGHT.max;
$('height').oninput = () => changeSettings({ height: $('height').valueAsNumber });
$('height').onpointerup = () => $('height').blur();   // give the keyboard back to walking
$('fit').onchange = () => { changeSettings({ fitHeadset: $('fit').checked }); $('fit').blur(); };
function showSettings() {
  $('height').value = settings.height;
  $('height-text').textContent = heightText(settings.height);
  $('eye-text').textContent = `Eye level ${eyeLevel(settings.height).toFixed(2)} m above the floor`;
  $('fit').checked = settings.fitHeadset;
}
onSettings(showSettings);
showSettings();

// Save the boat as a binary glTF, for Blender, Reality Converter (USDZ) or a native app later.
$('export').onclick = async () => {
  $('export').disabled = true;
  try {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const copy = new THREE.Group();
    copy.name = app.boat.spec.name;
    for (const m of app.boat.group.children) if (m.name !== 'nav') copy.add(m.clone());
    const data = await new GLTFExporter().parseAsync(copy, { binary: true });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }));
    a.download = `${app.boat.id}.glb`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } catch (err) {
    $('hint').textContent = `Export failed: ${err.message}`;
  }
  $('export').disabled = false;
};

mountBuild($('build'), () => app.boat.id);
mountBackup($('settings'), { builtIn: BOATS, imports: IMPORTS, restored() { refillHarbor(); showLayouts(); for (const b of fleet.boats?.values?.() || [app.boat]) applyOptions(b); renderer.shadowMap.needsUpdate = true; } }); mountVisits($('settings')); countVR(renderer.xr);
const showDeveloper = mountDeveloper($('settings')), drawFeedback = mountFeedback($('feedback'), app.feedback);
app.feedback.onChange = () => { drawFeedback(); app.panel?.redraw(); };
onSettings(() => { showDeveloper(); drawFeedback(); });
function refresh() {
  const n = app.nav;
  $('m-orbit').classList.toggle('on', n.mode === 'orbit' && !n.mini);
  $('m-walk').classList.toggle('on', n.mode === 'walk' && !n.mini);
  $('m-mini').classList.toggle('on', n.mini);
  for (const b of $('places').children) b.classList.toggle('on', !n.mini && n.mode === 'walk' && b.dataset.place === n.place);
  const P = n.posture, walking = n.mode === 'walk' && !n.mini;
  $('posture').hidden = !walking;
  $('p-sit').classList.toggle('on', P.mode === 'sit'); $('p-lie').classList.toggle('on', P.mode === 'lie'); $('p-stand').classList.toggle('on', P.mode === 'stand');
  $('p-clear').hidden = !P.figure; $('posture-text').textContent = walking ? P.text : '';
  $('hint').textContent = n.mini
    ? 'The boat alone, out of the water. Drag to turn her over, scroll to zoom. Click a deck or cabin floor to stand there.'
    : n.mode === 'orbit'
      ? 'Drag to orbit, scroll to zoom. Click a deck to stand on it, or another boat to switch to it.'
      : 'Drag to look · W A S D to walk · Q / E to turn · click a floor to jump there · look at a seat or berth and press X to sit, Z to lie down.';
  showFigures();
  app.panel.redraw();
}
app.nav.onChange = refresh;
refresh();
if (photoNote) $('hint').textContent = photoNote;
if (app.boat.id !== (linked || wanted)) $('hint').textContent = `\u201c${linked || wanted}\u201d could not be loaded; showing the ${app.boat.spec.name} instead.`;

// ----------------------------------------------------------------------- VR

// Developer aid: ?emulate=1 installs Meta's WebXR emulator (fetched from a CDN) so the
// headset code path can be exercised in a desktop browser. Never loaded otherwise.
if (params.has('emulate')) {
  const IWER = await import('https://cdn.jsdelivr.net/npm/iwer@2.9.2/build/iwer.module.min.js');
  const device = new IWER.XRDevice(IWER.metaQuest3);
  device.installRuntime({ forceInstall: true });
  window.xrDevice = device;
}

const vrBtn = $('vr');
async function setupVR() {
  const fail = (msg) => { vrBtn.disabled = true; $('vr-note').textContent = msg; };
  if (!window.isSecureContext) return fail('VR needs a secure (https) address. See the README for how to serve this to a headset.');
  if (!navigator.xr) return fail('This browser has no WebXR. Open this page in Safari on Apple Vision Pro or in the Meta Quest Browser.');
  let ok = false;
  try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch { /* blocked by policy */ }
  if (!ok) return fail('No headset found. Open this page in Safari on Apple Vision Pro or in the Meta Quest Browser.');
  vrBtn.disabled = false;
  $('vr-note').textContent = 'In the headset: look at a floor and pinch (Vision Pro) or pull the trigger (Quest) to move there.';
  const enter = vrBtn.onclick = async () => {
    if (renderer.xr.isPresenting) return renderer.xr.getSession().end();
    try {
      const session = await navigator.xr.requestSession('immersive-vr', XR_FEATURES);
      session.addEventListener('end', () => { vrBtn.textContent = 'Enter VR'; document.body.classList.remove('in-vr'); });
      await renderer.xr.setSession(session);
      vrBtn.textContent = 'Exit VR';
      document.body.classList.add('in-vr');
    } catch (err) {
      $('vr-note').textContent = `Could not start VR: ${err.message}`;
    }
  };
  carryOn(enter, (t) => { $('vr-note').textContent = t; });
}
setupVR();

// --------------------------------------------------------------------- loop

addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop((time, frame) => {
  const dt = Math.min(clock.getDelta(), 0.1);
  app.nav.update(dt, frame);
  const outside = app.nav.mode === 'orbit' && !app.nav.inXR;
  app.photos?.update(dt);
  if (fleet.show({ alone: app.nav.mini || !!app.photos?.aboard, eye: outside ? camera.position : null, passing: !!app.nav.flight })) renderer.shadowMap.needsUpdate = true;
  env.update(time / 1000);
  app.holiday?.update(dt, app.nav.mode === 'walk' && !app.nav.mini);
  renderer.render(scene, camera);
});

showHolidays();
if (params.get('place')) app.nav.goTo(params.get('place'));
fleet.fill();
