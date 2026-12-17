// How good are the views between two 360-degree photos? Run from the browser's console on a page opened
// with ?photos=test (see the README):
//
//   const t = await import('/tests/photos.js'); console.table(await t.between(app)); await t.fromFile(app);
//
// Pictures of the model stand in for photos, so the true view from anywhere is known: it is simply drawn.
// Each view covers all directions (six faces of a cube), and errors are in steps of 255, averaged.
// "sphere" is the nearer photo shown on a sphere, "fade" a crossfade of the two spheres, and "laid" the
// photos laid over the model as src/photos.js does it. `gaps` is the share of the view no photo saw; it is
// left out of all three errors. `bad` is the share of the rest that is off by more than 24 steps.

import * as THREE from 'three';

const N = 320;                                     // pixels along a face
const FACES = [[0, 0], [90, 0], [180, 0], [270, 0], [0, 90], [0, -90]].map(([yaw, pitch]) => new THREE.Euler((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0, 'YXZ'));
const GAP = [255, 0, 255];

/** [a, b, how far from a to b]: pairs of places a visitor can walk between in a straight line. */
export const WALKS = [['saloon', 'galley', 0.5], ['cockpit', 'saloon', 0.35], ['cockpit', 'saloon', 0.5], ['owner', 'study', 0.5], ['saft', 'saft', 0], ['lounge', 'helm', 0.5]];

function target() {
  const t = new THREE.WebGLRenderTarget(N, N, { samples: 4 });
  t.texture.internalFormat = 'RGBA8'; t.texture.colorSpace = THREE.SRGBColorSpace; t.isXRRenderTarget = true;   // the screen's colours
  return t;
}

/** All six faces, as seen from `at`. */
export function look(app, at, scene = app.scene) {
  const cam = new THREE.PerspectiveCamera(90, 1, 0.06, 3500), t = target(), out = [];
  for (const e of FACES) {
    cam.position.copy(at); cam.rotation.copy(e); cam.updateMatrixWorld();
    app.renderer.setRenderTarget(t); app.renderer.render(scene, cam);
    const px = new Uint8Array(N * N * 4); app.renderer.readRenderTargetPixels(t, 0, 0, N, N, px); out.push(px);
  }
  app.renderer.setRenderTarget(null); t.dispose();
  return out;
}

/** The model itself, with no photos on it. */
export function truth(app, at) {
  const p = app.photos, worn = p.solid.map((m) => m.material), glass = p.glass.map((m) => m.visible);
  p.solid.forEach((m) => { m.material = p.plain.get(m.material); }); p.glass.forEach((m) => { m.visible = true; });
  p.surround.visible = false; app.env.update(0);
  if (app.fleet.show({ alone: true })) app.renderer.shadowMap.needsUpdate = true;
  const out = look(app, at);
  p.solid.forEach((m, i) => { m.material = worn[i]; }); p.glass.forEach((m, i) => { m.visible = glass[i]; }); p.surround.visible = true;
  return out;
}

/** The photos laid over the model, for a visitor whose head is at `at`. */
export function laid(app, at, gaps = true) {
  const p = app.photos, rig = app.rig, cam = app.camera, was = [rig.position.clone(), cam.position.clone(), app.nav.mode];
  app.nav.mode = 'walk'; rig.position.copy(at); cam.position.set(0, 0, 0); p.eye = null; p.update(0);
  p.u.uGap.value.set(1, 0, 1, gaps ? 1 : 0);
  app.env.update(0); if (app.fleet.show({ alone: true })) app.renderer.shadowMap.needsUpdate = true;
  const out = look(app, at);
  p.u.uGap.value.set(0, 0, 0, 0); rig.position.copy(was[0]); cam.position.copy(was[1]); app.nav.mode = was[2]; p.eye = null;
  return out;
}

/** Photos on a sphere round the visitor: no depth. `f` is the share of b. */
function sphere(app, a, b, f) {
  const s = new THREE.Scene();
  const m = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, uniforms: { a: { value: a.photo }, b: { value: b.photo }, f: { value: f }, ta: { value: a.turn }, tb: { value: b.turn } },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: 'uniform samplerCube a, b; uniform mat3 ta, tb; uniform float f; varying vec3 d; void main() { gl_FragColor = vec4(mix(textureCube(a, ta * d).rgb, textureCube(b, tb * d).rgb, f), 1.0); }',
  }));
  m.frustumCulled = false; s.add(m);
  return look(app, new THREE.Vector3(), s);
}

export function error(view, real, mask) {
  let sum = 0, n = 0, bad = 0, gap = 0;
  for (let f = 0; f < 6; f++) for (let i = 0; i < N * N * 4; i += 4) {
    const k = mask[f];
    if (k[i] > 250 && k[i + 1] < 5 && k[i + 2] > 250) { gap++; continue; }
    const e = (Math.abs(view[f][i] - real[f][i]) + Math.abs(view[f][i + 1] - real[f][i + 1]) + Math.abs(view[f][i + 2] - real[f][i + 2])) / 3;
    sum += e; n++; if (e > 24) bad++;
  }
  return { mean: +(sum / n).toFixed(1), bad: `${((100 * bad) / n).toFixed(1)}%`, gap: `${((100 * gap) / (gap + n)).toFixed(1)}%` };
}

/** Compare the ways of showing the views between pairs of places. `off` moves the cameras that many metres from where they are said to be. */
export async function between(app, { walks = WALKS, off = 0 } = {}) {
  const p = app.photos, shot = (id) => p.shots.find((s) => s.id === id), rows = {}, right = p.shots.map((s) => s.at.clone());
  if (off) p.shots.forEach((s, i) => { const a = i * 2.4, up = ((i % 3) - 1) / 2; s.at.add(new THREE.Vector3(Math.cos(a), up, Math.sin(a)).setLength(off)); p.survey(s); });
  for (const [ia, ib, f] of walks) {
    const a = shot(ia), b = shot(ib), at = right[p.shots.indexOf(a)].clone().lerp(right[p.shots.indexOf(b)], f);
    const real = truth(app, at), l = laid(app, at), sl = error(l, real, l), near = f < 0.5 ? a : b;
    const s1 = error(sphere(app, near, near, 0), real, l), s2 = error(sphere(app, a, b, f), real, l);
    rows[`${ia} > ${ib} ${f}`] = { 'sphere mean': s1.mean, 'sphere bad': s1.bad, 'fade mean': s2.mean, 'fade bad': s2.bad, 'laid mean': sl.mean, 'laid bad': sl.bad, gaps: sl.gap };
  }
  if (off) p.shots.forEach((s, i) => { s.at.copy(right[i]); p.survey(s); });
  p.eye = null;
  return rows;
}

/** Puts one stand-in through a JPEG file laid out as a 360 camera writes it, turned, and back: is it read the right way round? */
export async function fromFile(app, id = 'saloon', { heading = 130, pitch = 4, roll = -3 } = {}) {
  const p = app.photos, shot = p.shots.find((s) => s.id === id), W = 4096, H = 2048, D = Math.PI / 180;
  // the camera's own forward, right and up, from its heading, pitch and roll
  const fwd = new THREE.Vector3(Math.sin(heading * D) * Math.cos(pitch * D), Math.sin(pitch * D), -Math.cos(heading * D) * Math.cos(pitch * D));
  const right = new THREE.Vector3(Math.cos(heading * D), 0, Math.sin(heading * D)).applyAxisAngle(fwd, roll * D), up = right.clone().cross(fwd);
  const s = new THREE.Scene(), t = new THREE.WebGLRenderTarget(W, H);
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { m: { value: shot.photo }, f: { value: fwd }, r: { value: right }, u: { value: up } }, depthTest: false,
    vertexShader: 'varying vec2 k; void main() { k = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform samplerCube m; uniform vec3 f, r, u; varying vec2 k; void main() { float a = (k.x - 0.5) * 6.2831853, e = (k.y - 0.5) * 3.14159265; gl_FragColor = vec4(textureLod(m, cos(e) * (cos(a) * f + sin(a) * r) + sin(e) * u, 0.0).rgb, 1.0); }',
  })));
  app.renderer.setRenderTarget(t); app.renderer.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  const px = new Uint8ClampedArray(W * H * 4); app.renderer.readRenderTargetPixels(t, 0, 0, W, H, px); app.renderer.setRenderTarget(null); t.dispose();
  const c = new OffscreenCanvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  g.putImageData(img, 0, 0);
  const url = URL.createObjectURL(await c.convertToBlob({ type: 'image/jpeg', quality: 0.92 }));
  const back = await p._load({ file: 'test', t: shot.at.x, s: -shot.at.z, y: shot.at.y, heading, pitch, roll }, url);
  URL.revokeObjectURL(url);
  const want = sphere(app, shot, shot, 0), got = sphere(app, back, back, 0);
  return error(got, want, want);
}

/** One direction of several views side by side, for looking at. Returns a data address. */
export function strip(views, face = 0) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = N * views.length; c.height = N;
  views.forEach((v, n) => { const im = g.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(v[face].subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, n * N, 0); });
  return c.toDataURL();
}
export { sphere };
