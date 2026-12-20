// Sky, sea and lighting for an "at anchor on a clear afternoon" setting.

import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

const OCEAN_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const OCEAN_FRAG = /* glsl */ `
  uniform float uTime, uGlint;
  uniform vec3 uSun, uDeep, uSky, uHorizon;
  uniform vec2 uOrigin, uTurn;
  varying vec3 vWorld;

  vec2 wave(vec2 p, vec2 d, float k, float speed, float amp) {
    return d * (amp * k * cos(dot(p, d) * k + uTime * speed));
  }
  void main() {
    vec2 p = vWorld.xz - uOrigin; p = vec2(uTurn.x * p.x - uTurn.y * p.y, uTurn.y * p.x + uTurn.x * p.y);   // the waves stay put when the fleet slides along and turns
    float dist = length(cameraPosition - vWorld);
    vec2 g = wave(p, normalize(vec2(1.0, 0.3)), 0.21, 0.7, 0.11);
    g += wave(p, normalize(vec2(0.45, 1.0)), 0.47, 0.95, 0.05);
    g += wave(p, normalize(vec2(-0.8, 0.35)), 0.83, 1.25, 0.022);
    g += wave(p, normalize(vec2(0.15, -1.0)), 1.37, 1.5, 0.014);
    float detail = 1.0 / (1.0 + dist * 0.06);   // fade ripples with distance (no shimmer)
    g += detail * wave(p, normalize(vec2(-0.7, 0.5)), 2.3, 1.7, 0.012);
    g += detail * wave(p, normalize(vec2(0.2, -1.0)), 5.1, 2.3, 0.006);
    g += detail * detail * wave(p, normalize(vec2(-0.9, -0.4)), 11.0, 3.1, 0.003);
    g = vec2(uTurn.x * g.x + uTurn.y * g.y, uTurn.x * g.y - uTurn.y * g.x);
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
    vec3 v = normalize(cameraPosition - vWorld);
    float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 r = reflect(-v, n);
    r.y = abs(r.y);
    vec3 sky = mix(uHorizon, uSky, pow(r.y, 0.45));
    float sd = max(dot(r, uSun), 0.0);
    vec3 col = mix(uDeep, sky, fres) + (pow(sd, 600.0) * 5.0 + pow(sd, 60.0) * 0.18) * uGlint * vec3(1.0, 0.95, 0.85);
    col = mix(col, uHorizon, smoothstep(500.0, 1900.0, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function makeEnvironment(renderer, scene, { shadowSize = [8192, 2048] } = {}) {
  // Sun from astern and to starboard, mid-afternoon: lights the cockpit and helm.
  const sun = new THREE.Vector3(0.5, 0.72, 0.62).normalize();

  const sky = new Sky();
  sky.scale.setScalar(2500);
  const u = sky.material.uniforms;
  u.turbidity.value = 2.6; u.rayleigh.value = 1.1; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82;
  u.sunPosition.value.copy(sun);
  scene.add(sky);

  const horizon = new THREE.Color(0xbcd3e2), zenith = new THREE.Color(0x5d9bd6), deep = new THREE.Color(0x0e3f57);

  // Image-based ambient light from the same sky, with the sea filling the lower half.
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(1000);
  Object.assign(envSky.material.uniforms.sunPosition.value, sun);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) envSky.material.uniforms[k].value = u[k].value;
  envScene.add(envSky);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial({ color: 0xa39f98 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -2;
  envScene.add(sea);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0, 0.5, 2000).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xfffaf2, 0xe4e0d8, 1.2);
  scene.add(hemi);

  const light = new THREE.DirectionalLight(0xfff1dc, 3.4);
  light.castShadow = true;
  light.shadow.mapSize.set(...shadowSize);
  light.shadow.normalBias = 0.018;
  scene.add(light, light.target);
  // The shadow map is wide and low. Turn it so that its long side runs along the row of boats.
  const c = light.shadow.camera;
  const along = new THREE.Vector3(1, 0, 0).addScaledVector(sun, -sun.x).normalize();
  c.up.crossVectors(sun, along);

  /** Shadow everything within halfW x halfH of a point, `up` metres toward the sun and `down` away from it. */
  function aimLight(p, halfW, halfH, up, down) {
    light.target.position.copy(p);
    light.position.copy(p).addScaledVector(sun, up + 2);
    c.left = -halfW; c.right = halfW; c.top = halfH; c.bottom = -halfH; c.near = 1; c.far = up + down + 2;
    light.shadow.bias = -0.007 / (c.far - c.near);   // 7 mm
    c.updateProjectionMatrix();
    light.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }

  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(4200, 4200),
    new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG,
      uniforms: {
        uTime: { value: 0 }, uGlint: { value: 1 }, uSun: { value: sun }, uDeep: { value: deep }, uSky: { value: zenith }, uHorizon: { value: horizon },
        uOrigin: { value: new THREE.Vector2() }, uTurn: { value: new THREE.Vector2(1, 0) },
      },
    }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.name = 'ocean';
  scene.add(ocean);

  let around = [new THREE.Vector3(-4, 0, 2), new THREE.Vector3(4, 5, -18)], aspect = null;
  const right = along.clone(), upward = c.up.clone(), _p = new THREE.Vector3();
  return {
    sun, light, hemi, ocean, sky,
    update(t) { ocean.material.uniforms.uTime.value = t; },
    /** Tell the sea and the sun how the boats lie: points round them all, and the fleet's group, with which the sea moves. `settled`: not on the way. */
    setFleet(points, group, settled = true) {
      around = points; const o = ocean.material.uniforms; o.uOrigin.value.set(group.position.x, group.position.z); o.uTurn.value.set(Math.cos(group.rotation.y), Math.sin(group.rotation.y));
      if (settled) aspect = null; this.setFocus(null);
    },
    /** Re-aim the shadow light: at the table-top model when given a point, else at the full-size boats. */
    setFocus(p) {
      if (p) return aimLight(p, 1.2, 1.2, 20, 20);
      const b = new THREE.Box3(); for (const q of around) b.expandByPoint(_p.set(q.dot(right), q.dot(upward), q.dot(sun)));
      const w = (b.max.x - b.min.x) / 2 + 1, h = (b.max.y - b.min.y) / 2 + 1, m = b.getCenter(new THREE.Vector3());
      if (aspect == null) { // a map as wide and low as the line-up, or square for a ring: the same number of texels
        aspect = w / h; const n = shadowSize[0] * shadowSize[1], k = aspect < 2.5 && shadowSize[0] > 4096 ? Math.sqrt(n) : 0, size = k ? [k, k] : shadowSize, S = light.shadow;
        if (S.mapSize.x !== size[0]) { S.mapSize.set(...size); S.map?.dispose(); S.map = null; }
      }
      const at = new THREE.Vector3().addScaledVector(right, m.x).addScaledVector(upward, m.y).addScaledVector(sun, m.z), deep = (b.max.z - b.min.z) / 2;
      aimLight(at, w, h, deep + 24, deep + 4);      // 24: up to the mastheads, which shade what lies beyond them
    },
  };
}
