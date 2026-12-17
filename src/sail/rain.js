// Rain and snow: streaks in a box that follows the viewer, kept out from under the boat's roofs.

import * as THREE from 'three';
import { MAP } from './sea.js';

const BOX = [18, 12, 18], MOST = 7000;
const VERT = (snow) => /* glsl */ `
  attribute vec4 drop;                     // where in the box, and 0 at the head or 1 at the tail
  uniform vec3 uFall, uGo; uniform mat4 uToBoat; uniform sampler2D uRoof; uniform float uTall; varying float vA;
  const vec3 B = vec3(${BOX.map((x) => x.toFixed(1)).join(', ')});
  void main() {
    vec3 p = mod(drop.xyz * B + uFall * (0.85 + 0.3 * fract(drop.x * 57.0)) - cameraPosition, B) - 0.5 * B;
    ${snow ? 'p.xz += 0.25 * sin(uFall.y * 0.9 + drop.xy * 40.0);' : ''}
    vec3 e = abs(p) / (0.5 * B); float far = max(max(e.x, e.y), e.z); p += cameraPosition;
    vec4 b = uToBoat * vec4(p, 1.0); vec2 m = vec2((b.x - ${MAP.t0.toFixed(1)}) / ${MAP.w.toFixed(1)}, (-b.z - ${MAP.s0.toFixed(1)}) / ${MAP.h.toFixed(1)});
    bool dry = p.y < -0.2; if (m.x > 0.0 && m.x < 1.0 && m.y > 0.0 && m.y < 1.0 && b.y < texture2D(uRoof, m).r) dry = true;
    float d = length(p - cameraPosition); vA = dry ? 0.0 : smoothstep(1.0, 0.7, far) * smoothstep(0.3, 1.2, d) * ${snow ? '0.9' : '(1.0 - drop.w * 0.9)'};
    ${snow ? '' : 'p -= uGo * drop.w * 0.05;'}
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = max(1.5, 0.018 * projectionMatrix[1][1] * 0.5 * uTall / d);
    if (dry) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const FRAG = (snow) => `uniform vec3 uTone; uniform float uThick; varying float vA; void main() { ${snow ? 'if (length(gl_PointCoord - 0.5) > 0.5) discard;' : ''} gl_FragColor = vec4(uTone, vA * uThick);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Rain {
  constructor(scene, small) {
    this.most = small ? MOST / 2 : MOST; const d = new Float32Array(this.most * 8); for (let i = 0; i < this.most; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); d.set([a, b, c, 0, a, b, c, 1], i * 8); }
    const g = new THREE.BufferGeometry(); g.setAttribute('drop', new THREE.BufferAttribute(d, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.most * 6), 3));
    this.u = { uFall: { value: new THREE.Vector3() }, uGo: { value: new THREE.Vector3() }, uToBoat: { value: new THREE.Matrix4() }, uRoof: { value: null }, uTall: { value: 900 }, uTone: { value: new THREE.Vector3() }, uThick: { value: 0.3 } };
    const mat = (snow) => new THREE.ShaderMaterial({ vertexShader: VERT(snow), fragmentShader: FRAG(snow), uniforms: this.u, transparent: true, depthWrite: false });
    this.drops = new THREE.LineSegments(g, mat(false)); this.flakes = new THREE.Points(g, mat(true)); for (const m of [this.drops, this.flakes]) { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); } this.fall = [0, 0, 0]; this.drops.name = 'rain'; this.flakes.name = 'snow';
  }
  /** wind: velocity over the ground there; go: the boat's; roof(): height of whatever is overhead. */
  update(dt, sky, wind, go, toBoat, roof, tall) {
    const R = sky.is.rain, S = sky.is.snow, snow = S > R, much = Math.max(R, S); this.drops.visible = !snow && R > 0.05; this.flakes.visible = snow && S > 0.02; if (much < 0.02) return;
    const down = snow ? 1.3 : 6.5, v = [wind[0] * 0.8 - go[0], -down, wind[2] * 0.8 - go[2]]; this.fall = this.fall.map((x, i) => x + v[i] * dt); const u = this.u; u.uFall.value.set(...this.fall); u.uGo.value.set(...v); u.uToBoat.value.copy(toBoat); u.uRoof.value = roof(); u.uTall.value = tall;
    const l = sky.u.uLit.value; u.uTone.value.copy(l).multiplyScalar(snow ? 1.3 : 1.9).addScalar(0.012); u.uThick.value = snow ? 0.9 : 0.3 + 0.3 * Math.min(1, R / 12);
    this.drops.geometry.setDrawRange(0, 2 * Math.round(this.most * Math.min(1, snow ? 0.2 + S / 3 : 0.1 + Math.pow(R / 16, 0.7) * 0.9)));
  }
}
