// The page that works out where each 360-degree photo was taken (align.html).
//
// The photo is on the left, the model on the right. The visitor clicks the same spot in both, four times or more,
// and photopose.js finds the only place and heading from which those spots line up. From then on the two views
// look from the same place in the same direction, which makes further points quick to add. The result is a
// panos.json for photos.js. Points are kept in this browser as they are made, and in panos.json itself.

import * as THREE from 'three';
import { makeEnvironment } from './env.js';
import { makeMaterials } from './materials.js';
import { BOATS } from './boats/registry.js';
import { Fleet } from './fleet.js';
import { Photos, turnTo, asFile } from './photos.js';
import { solve, axes, toBoat, toPhoto, toUV, fromUV, DEG } from './photopose.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const entry = BOATS.find((b) => b.id === params.get('boat')) || BOATS[0];
const LENS = 1.6;                // a likely height of the lens above the floor, metres
const SNAP = 10;                 // a click this near a corner of the model means the corner, pixels
const KEY = `boats.align.${entry.id}`, FOLDER = `./panos/${entry.id}/`;

// ------------------------------------------------------------------ the two views

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.8;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.autoClear = false;
$('views').prepend(renderer.domElement);

const scene = new THREE.Scene(), env = makeEnvironment(renderer, scene, { shadowSize: [4096, 2048] });
const fleet = new Fleet([entry], makeMaterials(), 0);
scene.add(fleet.group);
const boat = await fleet.moor(entry.id);
fleet.select(boat); fleet.travel(); env.setFleet(fleet.corners(), fleet.group);
const app = { renderer, scene, env, fleet, boat };
const solid = boat.group.children.filter((m) => m !== boat.navMesh && !m.material.transparent);
const lens = (p) => [p.t, (p.y ?? 1.2) + LENS, -p.s];

/** The photo, all round the viewer and turned as the camera was; also laid over the model to check the fit. */
const photoScene = new THREE.Scene(), sphere = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
  uniforms: { map: { value: null }, turn: { value: new THREE.Matrix3() }, opacity: { value: 1 } },
  vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
  fragmentShader: 'uniform sampler2D map; uniform mat3 turn; uniform float opacity; varying vec3 d; void main() { vec3 q = normalize(turn * d); gl_FragColor = vec4(texture2D(map, vec2(atan(q.z, q.x) / 6.2831853 + 0.5, asin(clamp(q.y, -1.0, 1.0)) / 3.14159265 + 0.5)).rgb, opacity); }',
}));
sphere.frustumCulled = false; photoScene.add(sphere);

class Pane {
  constructor(el, onPick) {
    this.el = el; this.yaw = 0; this.pitch = 0; this.camera = new THREE.PerspectiveCamera(75, 1, 0.06, 3500); this.pins = [];
    let drag = null;
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = (this.camera.fov * DEG) / el.clientHeight;
      drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved > 4) this.look(this.yaw + dx * k, this.pitch + dy * k);
    });
    el.addEventListener('pointerup', (e) => { const click = drag && drag.moved <= 4; drag = null; if (click) onPick(this.ray(e), e); });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.look(this.yaw, this.pitch, THREE.MathUtils.clamp(this.camera.fov * Math.exp(e.deltaY * 0.0012), 6, 100)); }, { passive: false });
  }
  look(yaw, pitch, fov = this.camera.fov) {
    for (const p of together() ? [photoPane, modelPane] : [this]) { p.yaw = yaw; p.pitch = THREE.MathUtils.clamp(pitch, -1.55, 1.55); p.camera.fov = fov; }
  }
  /** Turn toward a direction, given in boat coordinates. */
  face(d) { this.look(Math.atan2(-d[0], -d[2]), Math.asin(d[1] / Math.hypot(...d))); }
  aim() { const w = this.el.clientWidth, h = this.el.clientHeight, c = this.camera; c.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); c.aspect = w / h; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  ray(e) {
    this.aim(); const r = this.el.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    return ray.ray;
  }
  /** Where a point shows, in pixels of the pane, or null if it is behind. */
  spot(v) {
    const p = v.clone().applyMatrix4(this.camera.matrixWorldInverse); if (p.z > -1e-3) return null;
    p.applyMatrix4(this.camera.projectionMatrix); return [((p.x + 1) / 2) * this.el.clientWidth, ((1 - p.y) / 2) * this.el.clientHeight];
  }
  draw(marks) {
    while (this.pins.length < marks.length) { const b = document.createElement('b'); b.append(document.createElement('i')); this.el.append(b); this.pins.push(b); }
    this.pins.forEach((b, i) => {
      const m = marks[i], at = m && this.spot(m.v); b.hidden = !at; if (!at) return;
      b.className = `pin ${m.kind}`; b.firstChild.textContent = m.name; b.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`;
    });
  }
}

// ------------------------------------------------------------------ photos and their points

let photos = [], now = null, chosen = -1, half = {};       // half: a point clicked on one side only
const pose = () => now?.fit || now?.hand || { at: modelPane.camera.position.toArray(), heading: 0, pitch: 0, roll: 0 };
const together = () => !!(now?.fit && $('together').checked);

const photoPane = new Pane($('left'), (ray) => { if (now) put({ uv: toUV(toPhoto(axes(pose()), ray.direction.toArray())) }); });
const modelPane = new Pane($('right'), (ray, e) => { if (!now) return; const at = corner(ray, e); if (at) put({ at }); });

/** The spot on the model under a click, or the corner next to it. */
function corner(ray, e) {
  const rc = new THREE.Raycaster(ray.origin, ray.direction, 0.05, 60), hit = rc.intersectObjects(solid, false)[0];
  if (!hit) return null;
  const r = modelPane.el.getBoundingClientRect(), pos = hit.object.geometry.attributes.position; let best = hit.point, d = SNAP;
  for (const k of [hit.face.a, hit.face.b, hit.face.c]) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(hit.object.matrixWorld), s = modelPane.spot(v);
    const off = s ? Math.hypot(s[0] - (e.clientX - r.left), s[1] - (e.clientY - r.top)) : Infinity;
    if (off < d) { d = off; best = v; }
  }
  return best.toArray();
}

function put(part) {
  if (chosen >= 0) Object.assign(now.points[chosen], part);
  else { Object.assign(half, part); if (half.uv && half.at) { now.points.push(half); half = {}; } }
  changed();
}

/** Points have changed: work the position out again. */
function changed() {
  const was = axes(pose()), middle = toPhoto(was, photoPane.camera.getWorldDirection(new THREE.Vector3()).toArray()), had = !!now.fit;
  now.fit = solve(now.points, boat.places.map(lens));
  if (now.fit) {
    if (!had) $('together').checked = true;
    $('together').disabled = $('over').disabled = false;
    photoPane.face(toBoat(axes(now.fit), middle));          // keep looking at the same part of the photo
  } else { $('together').disabled = $('over').disabled = true; $('over').value = 0; }
  if (!now.practice) keep();
  show();
}

function keep() {
  try { const all = JSON.parse(localStorage.getItem(KEY)) || {}; all[now.file] = now.points; localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage blocked: panos.json still has them */ }
}
function kept(file) { try { const p = (JSON.parse(localStorage.getItem(KEY)) || {})[file]; return p?.length ? p : null; } catch { return null; } }

async function open(photo) {
  now = photo; chosen = -1; half = {};
  $('photos').value = photos.indexOf(photo); $('hint').textContent = 'Loading…';
  if (!photo.map) {
    try { photo.map = await new THREE.TextureLoader().loadAsync(photo.url); } catch { photo.failed = true; }
    if (photo.map) { photo.map.generateMipmaps = false; photo.map.minFilter = THREE.LinearFilter; }
  }
  if (now !== photo) return;                                // another was chosen meanwhile
  for (const p of photos) if (p !== photo && p.map) { p.map.dispose(); p.map = null; }
  sphere.material.uniforms.map.value = photo.map;
  changed();
}

function add(list) {
  for (const p of list) { const old = photos.findIndex((q) => q.file === p.file); if (old >= 0) photos[old] = { ...photos[old], url: p.url, map: null, failed: false }; else photos.push(p); }
  $('photos').replaceChildren(...photos.map((p, i) => new Option(p.file, i))); $('photos').disabled = !photos.length;
  if (list.length) open(photos.find((p) => p.file === list[0].file));
}

const round = (x, n) => +x.toFixed(n);
/** Everything placed so far, as photos.js wants it, with the points so that they can be improved later. */
function listing() {
  return photos.filter((p) => !p.practice).map((p) => {
    const at = (p.fit ??= solve(p.points, boat.places.map(lens))) || p.hand; if (!at) return null;
    return { file: p.file, t: round(at.at[0], 3), s: round(-at.at[2], 3), y: round(at.at[1], 3), heading: round(at.heading, 2), pitch: round(at.pitch, 2), roll: round(at.roll, 2),
      ...(p.points.length ? { points: p.points.map((q) => ({ uv: q.uv.map((x) => round(x, 5)), at: q.at.map((x) => round(x, 4)) })) } : {}) };
  }).filter(Boolean);
}
const asText = () => `[\n${listing().map((e) => `  ${JSON.stringify(e)}`).join(',\n')}\n]\n`;

// ------------------------------------------------------------------ what the page says

const cm = (m) => (m < 0.0995 ? `${(m * 100).toFixed(m < 0.00995 ? 1 : 0)} cm` : `${(m * 100).toFixed(0)} cm`);
function show() {
  const f = now?.fit, pts = now?.points || [];
  $('list').replaceChildren(...pts.map((_, i) => {
    const li = document.createElement('li'), go = document.createElement('button'), x = document.createElement('button');
    li.className = `${i === chosen ? 'on ' : ''}${f?.suspect[i] ? 'bad' : ''}`;
    go.textContent = f ? `${i + 1} · ${cm(f.errors[i])} off` : `${i + 1}`; go.title = 'Look at this point, and move it with the next click'; go.onclick = () => choose(i === chosen ? -1 : i);
    x.textContent = '×'; x.title = x.ariaLabel = `Delete point ${i + 1}`; x.onclick = () => { pts.splice(i, 1); chosen = -1; changed(); };
    li.append(go, x); return li;
  }));
  const ready = now && !now.failed;
  $('hint').textContent = !now ? 'Add your photos, or try a practice photo.'
    : now.failed ? `${now.file} could not be loaded. Is it in panos/${entry.id}/?`
    : chosen >= 0 ? `Point ${chosen + 1}: click its right place in either view. Esc when done.`
    : half.uv ? 'Now click the same spot in the model.' : half.at ? 'Now click the same spot in the photo.'
    : pts.length ? 'Click another spot in the photo, then in the model.' : 'Click a sharp corner in the photo, then the same corner in the model.';
  $('left').classList.toggle('wanted', !!(ready && chosen < 0 && !half.uv)); $('right').classList.toggle('wanted', !!(ready && chosen < 0 && half.uv && !half.at));

  const bad = f ? f.suspect.flatMap((s, i) => (s ? [i + 1] : [])) : [], tilt = f && Math.hypot(f.pitch, f.roll);
  if (f) {
    const floor = ground(f.at);
    $('found').textContent = `Camera: ${Math.abs(f.at[0]).toFixed(2)} m to ${f.at[0] < 0 ? 'port' : 'starboard'}, ${(-f.at[2]).toFixed(2)} m forward of the stern, ${floor == null ? `${f.at[1].toFixed(2)} m above the water` : `${(f.at[1] - floor).toFixed(2)} m above the floor`}. Heading ${f.heading.toFixed(1)}°, tilted ${tilt.toFixed(1)}°.`;
    $('sure').textContent = `Good to about ${cm(f.give.metres)} and ${f.give.heading.toFixed(1)}°.` + (now.practice ? ` Really ${cm(Math.hypot(...f.at.map((x, i) => x - now.practice.at[i])))} and ${Math.abs(((f.heading - now.practice.heading + 540) % 360) - 180).toFixed(1)}° out.` : '');
  } else { $('found').textContent = now?.hand ? 'Placed by hand in panos.json.' : now ? `${4 - pts.length} more point${pts.length === 3 ? '' : 's'} needed to find the camera.` : ''; $('sure').textContent = ''; }
  $('advice').textContent = !f ? '' : bad.length ? `Point${bad.length > 1 ? 's' : ''} ${bad.join(', ')} look${bad.length > 1 ? '' : 's'} wrong: check ${bad.length > 1 ? 'them' : 'it'}, or the model differs from the boat there.`
    : f.unsure ? 'Another position fits nearly as well: add points in other directions.'
    : f.give.metres > 0.05 ? 'Add points, best where there are none yet: behind, above, below.' : '';
  $('save').disabled = $('copy').disabled = !listing().length;
}

const down = new THREE.Raycaster();
function ground([x, y, z]) { down.set(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0)); down.far = 3; return down.intersectObject(boat.navMesh, false)[0]?.point.y ?? null; }

function choose(i) {
  chosen = i; half = {};
  if (i >= 0) {
    const p = now.points[i], c = modelPane.camera.position;
    if (!together()) modelPane.face([p.at[0] - c.x, p.at[1] - c.y, p.at[2] - c.z]);
    photoPane.face(toBoat(axes(pose()), fromUV(p.uv)));
  }
  show();
}

// ------------------------------------------------------------------ controls

for (const b of BOATS) $('boat').add(new Option(b.name, b.id));
$('boat').value = entry.id;
$('boat').onchange = () => { location.search = `?boat=${$('boat').value}`; };
$('add').onclick = () => $('files').click();
$('files').onchange = () => { add([...$('files').files].map((f) => ({ file: f.name, url: URL.createObjectURL(f), points: kept(f.name) || [] }))); $('files').value = ''; };
$('photos').onchange = () => open(photos[+$('photos').value]);
$('together').onchange = () => { photoPane.look(photoPane.yaw, photoPane.pitch); $('over').disabled = !together(); if (!together()) $('over').value = 0; };
$('places').append(new Option('a place…', ''), ...boat.places.map((p) => new Option(p.label, p.id)));
$('places').onchange = () => { const p = boat.places.find((q) => q.id === $('places').value); $('places').value = ''; if (p) goTo(p); };
function goTo(p) { if ($('together').checked && now?.fit) { $('together').checked = false; $('together').onchange(); } modelPane.camera.position.set(...lens(p)); modelPane.look(-(p.heading || 0) * DEG, 0); }
$('copy').onclick = async () => { await navigator.clipboard.writeText(asText()); $('copy').textContent = 'Copied'; setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500); };
$('save').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([asText()], { type: 'application/json' })); a.download = 'panos.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
$('practice').onclick = async () => {
  $('hint').textContent = 'Making a practice photo\u2026'; $('practice').disabled = true;
  await new Promise((done) => setTimeout(done, 50));        // let that show
  const home = boat.places[Math.floor(Math.random() * Math.min(3, boat.places.length))], off = (k) => (Math.random() - 0.5) * k, at = lens(home);
  const true_ = { at: [at[0] + off(0.5), at[1] + off(0.2), at[2] + off(0.5)], heading: Math.random() * 360, pitch: off(3), roll: off(3) };
  const shot = new Photos(app).picture('practice', new THREE.Vector3(...true_.at), 2048);
  photos = photos.filter((p) => !p.practice);
  add([{ file: 'practice photo', url: URL.createObjectURL(await asFile(renderer, shot, true_)), points: [], practice: true_ }]);
  shot.photo.dispose(); $('practice').disabled = false;
  goTo(home);
};

const keys = new Set();
addEventListener('keydown', (e) => {
  if (/input|select/i.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  if (e.code === 'Escape') { chosen = -1; half = {}; show(); } else if (chosen >= 0 && /Delete|Backspace/.test(e.code)) { now.points.splice(chosen, 1); chosen = -1; changed(); } else keys.add(e.code);
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function walk(dt) {
  const k = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0), f = k('KeyW', 'KeyS'), r = k('KeyD', 'KeyA'), u = k('KeyR', 'KeyF');
  if (!f && !r && !u) return;
  if (together()) { $('together').checked = false; $('together').onchange(); }
  const y = modelPane.yaw, p = modelPane.camera.position, v = 1.5 * dt;
  p.x += (-Math.sin(y) * f + Math.cos(y) * r) * v; p.z += (-Math.cos(y) * f - Math.sin(y) * r) * v; p.y += u * v;
}

// ------------------------------------------------------------------ drawing

const clock = new THREE.Clock(), V = (a) => new THREE.Vector3(...a);
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1), box = $('views'), W = box.clientWidth, H = box.clientHeight, w = photoPane.el.offsetWidth, size = renderer.getSize(new THREE.Vector2());
  if (size.x !== W || size.y !== H) renderer.setSize(W, H);
  walk(dt);
  const at = pose(), u = sphere.material.uniforms, one = together();
  if (one) modelPane.camera.position.set(...at.at);
  photoPane.camera.position.copy(one ? modelPane.camera.position : V(at.at));
  u.turn.value.copy(turnTo(at));
  if (fleet.show({ alone: true })) renderer.shadowMap.needsUpdate = true;
  photoPane.aim(); modelPane.aim();
  renderer.setScissorTest(true);
  const view = (x, n) => { renderer.setViewport(x, 0, n, H); renderer.setScissor(x, 0, n, H); };
  view(0, w); renderer.clear();
  if (now?.map) { u.opacity.value = 1; renderer.render(photoScene, photoPane.camera); }
  view(w, W - w); renderer.clear(); renderer.render(scene, modelPane.camera);
  if (now?.map && one && +$('over').value) { u.opacity.value = +$('over').value; renderer.render(photoScene, modelPane.camera); }
  renderer.setScissorTest(false);

  const ax = axes(at), pts = now?.points || [], kind = (i) => (i === chosen ? 'on' : now.fit?.suspect[i] ? 'bad' : ''), c = photoPane.camera.position;
  const marks = pts.map((p, i) => ({ name: i + 1, kind: kind(i), uv: p.uv, at: p.at })); if (half.uv || half.at) marks.push({ name: pts.length + 1, kind: 'half', ...half });
  photoPane.draw(marks.filter((m) => m.uv).map((m) => ({ ...m, v: V(toBoat(ax, fromUV(m.uv))).add(c) })));
  modelPane.draw(marks.filter((m) => m.at).map((m) => ({ ...m, v: V(m.at) })));
}
goTo(boat.places[0]);
show();
renderer.setAnimationLoop(frame);

// Photos placed before
try {
  const res = await fetch(`${FOLDER}panos.json`);
  if (res.ok) add((await res.json()).map((e) => ({ file: e.file, url: FOLDER + e.file, points: kept(e.file) || e.points || [], hand: { at: [e.t, e.y, -e.s], heading: e.heading || 0, pitch: e.pitch || 0, roll: e.roll || 0 } })));
} catch (err) { console.warn('panos.json could not be read:', err); }
window.align = { app, photoPane, modelPane, get now() { return now; }, listing, put };   // for tests
