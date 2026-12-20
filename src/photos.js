// 360-degree photos, laid over the model of the boat.
//
// A 360 photo shown on a sphere has no depth: both eyes get the same picture, everything seems equally far
// away, and it is only right from the exact spot where the camera stood. Here the photos are projected
// back onto the model instead. Each point of the boat takes its colour from the photos that could see it, so
// the shapes and distances are the model's, the two eyes see what two eyes would, and the visitor can walk
// about between the places where photos were taken.
//
//  * Which photos: those nearest the visitor's head, and more so the nearer they are. A photo's share falls to
//    nothing just as another takes its place, so nothing jumps while walking.
//  * What a photo could see: the model is drawn once from each camera position, keeping distances only. A
//    point farther off than the distance kept in its direction was hidden from that camera.
//  * What no photo saw keeps the model's own look. Glass is left out: it is in the photos already.
//  * Beyond the boat, photos are taken as far away, except the water, which lies at height 0.
//
// The photos live in panos/<boat id>/, listed in panos.json (see "360-degree photos" in the README). With
// ?photos=test there are none: pictures of the model itself, taken at the boat's places, stand in for them.

import * as THREE from 'three';
import { axes } from './photopose.js';

const SLOTS = 3;          // photos blended at any one time
const LENS = 1.6;         // height of the stand-in photos above the floor, metres
const DIST = 1024;        // pixels along each face of the distance pictures
const PEEK = 32;          // the same, for the small ones kept in main memory

const _v = new THREE.Vector3(), _d = new THREE.Vector3();

// Sets `photo` to the blended colour of point P (boat coordinates) and `known` to how well it was seen, 0 to 1.
const GLSL = /* glsl */ `
  uniform samplerCube uPhoto[${SLOTS}], uDist[${SLOTS}];
  uniform mat3 uTurn[${SLOTS}];
  uniform vec3 uFrom[${SLOTS}];
  uniform float uShare[${SLOTS}];
  uniform vec4 uGap;
  void addPhoto(samplerCube photoMap, samplerCube distMap, mat3 turn, vec3 d, float share, float r, float facing, inout vec4 sum, inout float known) {
    if (share <= 0.0) return;
    float slack = 0.015 + 0.003 * r / max(facing, 0.08);       // a pixel's width, more on surfaces seen at a slant
    float seen = 1.0 - smoothstep(slack, 2.0 * slack, r - textureCube(distMap, d).r);
    float w = share * seen * (0.02 + facing);
    sum += w * vec4(textureCube(photoMap, turn * d).rgb, 1.0);
    known = max(known, seen * smoothstep(0.0, 0.05, share));
  }`;

const BLEND = (d, r, facing) => /* glsl */ `
  vec4 sum = vec4(0.0); float known = 0.0;
  ${Array.from({ length: SLOTS }, (_, i) => `{ vec3 d = ${d(i)}; float r = ${r}; addPhoto(uPhoto[${i}], uDist[${i}], uTurn[${i}], d, uShare[${i}], r, ${facing}, sum, known); }`).join('\n  ')}
  vec3 photo = sum.rgb / max(sum.a, 1e-5);`;

const SURROUND_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * mat3(modelMatrix) * position, 1.0); }`;
const SURROUND_FRAG = /* glsl */ `
  ${GLSL}
  uniform vec3 uEye;
  varying vec3 vDir;
  void main() {
    vec3 dir = normalize(vDir);
    float far = dir.y < -1e-3 ? min(uEye.y / -dir.y, 2000.0) : 2000.0;   // down to the water, or as good as endless
    ${BLEND((i) => `uEye + dir * far - uFrom[${i}]`, 'min(length(d), 60.0)', '1.0')}
    if (known < 0.5) { if (uGap.a == 0.0) discard; photo = uGap.rgb; }
    gl_FragColor = vec4(photo, 1.0);
  }`;

/** The turn from boat directions to a photo's own, where its middle is +x, up is +y and right is +z. */
export const turnTo = (pose) => new THREE.Matrix3().set(...axes(pose).flat());

/** A cube picture (see Photos.picture) as the JPEG file a 360 camera would have written, held with the given heading, pitch and roll. */
export async function asFile(renderer, shot, pose, W = 4096) {
  const H = W / 2, target = new THREE.WebGLRenderTarget(W, H), scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { m: { value: shot.photo }, back: { value: turnTo(pose).transpose() } }, depthTest: false,
    vertexShader: 'varying vec2 k; void main() { k = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform samplerCube m; uniform mat3 back; varying vec2 k; void main() { float a = (k.x - 0.5) * 6.2831853, e = (k.y - 0.5) * 3.14159265; gl_FragColor = vec4(textureLod(m, back * vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a)), 0.0).rgb, 1.0); }',
  })));
  renderer.setRenderTarget(target); renderer.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  const px = new Uint8ClampedArray(W * H * 4); renderer.readRenderTargetPixels(target, 0, 0, W, H, px); renderer.setRenderTarget(null); target.dispose();
  const c = new OffscreenCanvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);   // files start at the top
  g.putImageData(img, 0, 0);
  return c.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
}

/** Draws how far away things are, in metres. */
const distance = (side) => new THREE.ShaderMaterial({
  side,
  vertexShader: 'varying vec3 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'varying vec3 vAt; void main() { gl_FragColor = vec4(distance(vAt, cameraPosition), 0.0, 0.0, 1.0); }',
});

export class Photos {
  /** Load the photos of the selected boat, or take stand-ins if `test`. Throws if there are none. */
  static async open(app, test = false) {
    const p = new Photos(app);
    if (test) p.shots = p.boat.places.map((at) => p._standIn(at));
    else {
      const base = `./panos/${p.boat.id}/`, res = await fetch(`${base}panos.json`);
      if (!res.ok) throw new Error(`There is no panos/${p.boat.id}/panos.json`);
      p.shots = await Promise.all((await res.json()).map((s) => p._load(s, base + s.file)));
    }
    if (!p.shots.length) throw new Error('No photos are listed');
    for (const s of p.shots) p.survey(s);
    p._wear();
    p.update(0);
    return p;
  }

  constructor(app) {
    this.app = app;
    this.boat = app.boat;
    this.shots = [];            // { id, at, turn, photo, dist, peek, share }
    this.slots = [];
    this.eye = null;            // the visitor's head last frame, boat coordinates
    this.surround = null;
    const n = (f) => Array.from({ length: SLOTS }, f);
    this.u = {
      uPhoto: { value: n(() => null) }, uDist: { value: n(() => null) }, uTurn: { value: n(() => new THREE.Matrix3()) },
      uFrom: { value: n(() => new THREE.Vector3()) }, uShare: { value: n(() => 0) },
      uToBoat: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() },
      uGap: { value: new THREE.Vector4(0, 0, 0, 0) },   // for the tests: paints what no photo saw in this colour, if its alpha is 1
    };
    this.solid = this.boat.group.children.filter((m) => m !== this.boat.navMesh && !m.material.transparent);
    this.glass = this.boat.group.children.filter((m) => m !== this.boat.navMesh && m.material.transparent);
  }

  // ------------------------------------------------------------------ taking in photos

  /** A cube picture, kept as the colours that go to the screen: no conversion on the way in or out. */
  _cube(size) {
    const c = new THREE.WebGLCubeRenderTarget(size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
    c.texture.internalFormat = 'RGBA8';
    return c;
  }

  /** One photo: twice as wide as high, its middle looking `heading` degrees clockwise from the bow. */
  async _load({ file, t, s, y, heading = 0, pitch = 0, roll = 0 }, url) {
    const tex = await new THREE.TextureLoader().loadAsync(url).catch(() => { throw new Error(`Could not load ${url}`); });
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const most = /OculusBrowser|Quest|Pico/i.test(navigator.userAgent) ? 1024 : 2048;   // a headset has less memory
    const cube = this._cube(Math.min(most, 2 ** Math.round(Math.log2(tex.image.width / 4))));
    const { minFilter, anisotropy } = cube.texture;
    cube.fromEquirectangularTexture(this.app.renderer, tex);
    Object.assign(cube.texture, { minFilter, anisotropy });
    tex.dispose();
    return { id: file, at: new THREE.Vector3(t, y, -s), turn: turnTo({ heading, pitch, roll }), photo: cube.texture };
  }

  /** A picture of the model, taken at one of its places. */
  _standIn(place) {
    const floor = this.app.nav.groundY(place.t, -place.s, place.y ?? 1.2, 1.2, 2.5) ?? place.y ?? 0;
    return this.picture(place.id, new THREE.Vector3(place.t, floor + LENS, -place.s));
  }

  picture(id, at, size = 1024) {
    const { renderer, scene, fleet, env } = this.app, cube = this._cube(size);
    cube.isXRRenderTarget = true;                        // three.js then gives it the same colours as the screen
    cube.texture.colorSpace = THREE.SRGBColorSpace;
    if (fleet.show({ alone: true })) renderer.shadowMap.needsUpdate = true;
    env.update(0);
    const cam = new THREE.CubeCamera(0.06, 3500, cube);
    cam.position.copy(at);
    cam.update(renderer, scene);
    return { id, at, turn: new THREE.Matrix3(), photo: cube.texture };
  }

  /** Find out what a photo could see, by drawing the model from where it was taken. Needed again if `at` changes. */
  survey(shot) {
    const { renderer } = this.app, black = new THREE.Scene(), mats = new Map();
    black.background = new THREE.Color(1000, 0, 0);      // nothing there: 1000 m
    const parent = this.boat.group.parent, hidden = [...this.glass, this.boat.navMesh], was = hidden.map((m) => m.visible), shown = this.boat.group.visible;
    for (const m of this.solid) {
      const side = m.material.side;
      if (!mats.has(side)) mats.set(side, distance(side));
      m.userData.own = m.material; m.material = mats.get(side);
    }
    for (const m of hidden) m.visible = false;
    this.boat.group.visible = true;
    const where = this.boat.group.position.clone(), way = this.boat.group.quaternion.clone();
    black.add(this.boat.group); this.boat.group.position.set(0, 0, 0); this.boat.group.quaternion.identity();
    shot.dist?.dispose();
    const wide = new THREE.WebGLCubeRenderTarget(DIST, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const small = new THREE.WebGLCubeRenderTarget(PEEK, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    for (const c of [wide, small]) { const cam = new THREE.CubeCamera(0.06, 100, c); cam.position.copy(shot.at); cam.update(renderer, black); }
    shot.dist = wide.texture;
    shot.peek = Array.from({ length: 6 }, (_, f) => { const b = new Float32Array(PEEK * PEEK * 4); renderer.readRenderTargetPixels(small, 0, 0, PEEK, PEEK, b, f); return b; });
    shot.share = 0;
    small.dispose();
    parent.add(this.boat.group); this.boat.group.position.copy(where); this.boat.group.quaternion.copy(way); this.boat.group.visible = shown;
    this.boat.group.updateMatrixWorld(true);
    for (const m of this.solid) { m.material = m.userData.own; delete m.userData.own; }
    hidden.forEach((m, i) => { m.visible = was[i]; });
    for (const m of mats.values()) m.dispose();
  }

  /** Could the photo see a head at p (boat coordinates)? */
  sees(shot, p) {
    _d.subVectors(p, shot.at);
    const r = _d.length(), { x, y, z } = _d, ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), m = Math.max(ax, ay, az);
    if (r < 0.3) return true;
    const [f, a, b] = m === ax ? (x > 0 ? [0, -z, -y] : [1, z, -y]) : m === ay ? (y > 0 ? [2, x, z] : [3, x, -z]) : z > 0 ? [4, x, -y] : [5, -x, -y];
    const px = (k) => Math.min(PEEK - 1, Math.floor(((k / m + 1) / 2) * PEEK));
    return shot.peek[f][(px(b) * PEEK + px(a)) * 4] > r - 0.15;
  }

  // ------------------------------------------------------------------ showing them

  _wear() {
    const { scene, env } = this.app, u = this.u;
    const own = new Map(); this.plain = new Map();       // plain: the model's own materials, by the ones laid over them
    for (const mesh of this.solid) {
      if (!own.has(mesh.material)) {
        const m = mesh.material.clone(), before = mesh.material.onBeforeCompile;
        if (m.alphaTest) m.alphaTest = 0;                // netting: the photo shows the holes
        m.onBeforeCompile = (s, r) => {
          before.call(m, s, r);
          Object.assign(s.uniforms, u);
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uToBoat; varying vec3 vBoat;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvBoat = (uToBoat * modelMatrix * vec4(transformed, 1.0)).xyz;');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBoat;\n${GLSL}`)
            .replace('#include <dithering_fragment>', /* glsl */ `#include <dithering_fragment>
              vec3 flat_ = normalize(cross(dFdx(vBoat), dFdy(vBoat)));
              ${BLEND((i) => `vBoat - uFrom[${i}]`, 'length(d)', 'abs(dot(flat_, d)) / r')}
              gl_FragColor.rgb = mix(mix(gl_FragColor.rgb, uGap.rgb, uGap.a), photo, uGap.a == 0.0 ? known : step(0.5, known));`);
        };
        m.customProgramCacheKey = () => `photos:${before}`;
        own.set(mesh.material, m); this.plain.set(m, mesh.material);
      }
      mesh.material = own.get(mesh.material);
    }
    this.surround = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      uniforms: u, vertexShader: SURROUND_VERT, fragmentShader: SURROUND_FRAG, side: THREE.BackSide, depthTest: false, depthWrite: false,
    }));
    this.surround.frustumCulled = false;
    // drawn over the model's sky and sea, and under everything else
    env.sky.renderOrder = -3; env.ocean.renderOrder = -2; this.surround.renderOrder = -1;
    scene.add(this.surround);
  }

  /** Is the visitor aboard, rather than looking at the boat from outside, at the table-top model or at another boat? */
  get aboard() { const n = this.app.nav; return this.app.boat === this.boat && !n.mini && (n.inXR || n.mode === 'walk'); }

  /** Share out the photos for where the visitor's head is now. */
  update(dt) {
    const { camera } = this.app, u = this.u, aboard = this.aboard;
    this.boat.group.updateWorldMatrix(true, false);
    u.uToBoat.value.copy(this.boat.group.matrixWorld).invert();
    camera.updateWorldMatrix(true, false);
    const eye = _v.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(u.uToBoat.value);
    u.uEye.value.copy(eye);
    this.surround.visible = aboard;
    for (const m of this.glass) m.visible = !aboard;

    // Nearest first. One in another room counts as much farther: it is of use only where nothing else will do.
    const near = this.shots.map((shot) => ({ shot, far: shot.at.distanceTo(eye) + (!aboard || this.sees(shot, eye) ? 0.02 : 6) })).sort((a, b) => a.far - b.far);
    const limit = near.length > SLOTS ? near[SLOTS].far : near.at(-1).far * 1.5;
    let total = 0;
    near.forEach((n, i) => { n.want = i < SLOTS ? Math.max(0, 1 / n.far - 1 / limit) ** 1.5 : 0; total += n.want; });
    const jumped = !this.eye || this.eye.distanceTo(eye) > 0.5, ease = jumped ? 1 : 1 - Math.exp(-dt * 8);
    for (const n of near) { n.shot.share += ((total ? n.want / total : n.shot === near[0].shot) - n.shot.share) * ease; if (n.shot.share < 0.002) n.shot.share = 0; }
    (this.eye ||= new THREE.Vector3()).copy(eye);

    this.slots = this.shots.filter((s) => s.share > 0).sort((a, b) => b.share - a.share).slice(0, SLOTS);
    for (let i = 0; i < SLOTS; i++) {
      const s = this.slots[i] || this.slots[0];
      u.uPhoto.value[i] = s.photo; u.uDist.value[i] = s.dist; u.uTurn.value[i].copy(s.turn); u.uFrom.value[i].copy(s.at);
      u.uShare.value[i] = this.slots[i] ? s.share : 0;
    }
  }
}
