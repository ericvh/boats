// The sea: the same waves the physics floats the boat on, drawn on a disc that stays
// centred on the boat, plus gusts, whitecaps, the boat's wake and a mask that keeps water out of the hulls.
//
// The scene's origin travels with the boat (so a long sail never runs out of number precision); the
// place in the world comes in as wave phases and texture offsets worked out here in double precision.

import * as THREE from 'three';
import { PUFF, fingers, NOISE, NOISE_N, KN, WAVES, breaksAt, breaking } from './weather.js';
const PUFF_PX = 128, PUFF_M = 20, PUFF_SHOW = 8, PUFF_MOST = 400, PUFF_EVERY = 8;      // the picture of the puffs of wind (puffTexture): texels across, metres to a texel, how hard it shows (1 for an eighth more wind), the most puffs drawn, and how many frames go by between drawings (a drawing is a few hundred thousand sums: at 10 m a texel every fourth frame it took a fifth of a frame's time)
import { AIR } from './sky.js';
import { BOX } from './skybox.js';
import { FIELD, RINGS } from './hazards.js';
import { SURF, AHEAD } from './surf.js';
import { WAKE, SLICK, WakeView } from './wake-view.js';
import { HEADS, CELL as CORAL, CELLS, TALLEST, LEAVE, grows } from './coral.js';

const N = WAVES, TAU = Math.PI * 2;
const RIPPLE = [5.3, 17.9, 61];           // metres per tile of the ripple texture, three layers
const WAKE_SIZE = 112, WAKE_PX = 512;     // the foam map covers this many metres, wrapping round
const BREAK_SIZE = 448, BREAK_PX = 768, BREAK_FAR = [150, 212];      // a coarser map of the foam breaking crests leave, wrapping round too; and how far from the boat it is shown, fading out
export const MAP = { t0: -4.6, s0: -1.2, w: 9.2, h: 18.4, nx: 368, ny: 736 };   // hull map: 2.5 cm texels
export const LAMPS = 6;                    // lights that show on the water
const BED = 160, BED_CELL = 8;             // the bottom: a map this many cells across, metres a cell
/** How clear the water is: what is lost a metre (red, green, blue) and the water's own tint. Roughly Jerlov's water types (est); see: how far down you can see, about. */
export const CLARITY = { gin: { name: 'Crystal', k: [0.28, 0.032, 0.02], tint: [0.8, 1.06, 1.12], see: 35 }, clear: { name: 'Clear', k: [0.31, 0.052, 0.038], tint: [1, 1, 1], see: 20 }, coast: { name: 'Coastal', k: [0.42, 0.15, 0.19], tint: [1.25, 1.02, 0.72], see: 9 }, murky: { name: 'Murky', k: [0.75, 0.48, 0.65], tint: [2.1, 1.1, 0.5], see: 3 } };
export const GROUND = { sand: [0.78, 0.7, 0.52], mud: [0.3, 0.26, 0.18], weed: [0.16, 0.23, 0.1], rock: [0.3, 0.29, 0.26] };
export const DRY = 4;                     // hull map value where there is nothing overhead

const BOTTOM = /* glsl */ `
  uniform sampler2D uBed; uniform vec2 uBedAt; uniform float uBedOn, uBedTide;
  vec2 bedAt(vec2 q) { return texture2D(uBed, q / ${(BED * BED_CELL).toFixed(1)} + uBedAt).rg; }      // how far the bottom is below mean sea level, and how far coral may grow there
  float bedSeen(vec2 p) { return uBedOn * (1.0 - smoothstep(430.0, 600.0, max(abs(p.x), abs(p.y)))); }      // it is known only so far from the boat`;

const VERT = /* glsl */ `
  precision highp float;
  uniform vec4 uWaves[${N}];      // kx, kz, amplitude, phase here and now
  uniform float uSpacing;
  ${FIELD}
  ${BOTTOM}
  ${SURF}
  ${WAKE}
  varying vec3 vPos;
  varying vec3 vWave;             // height, slope x, slope z
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    float r = length(w.xz), gap = max(0.3, r * uSpacing), h = 0.0;
    vec2 g = vec2(0.0);
    for (int i = 0; i < ${N}; i++) {
      vec4 c = uWaves[i];
      if (c.z < 0.0001) continue;
      float f = smoothstep(2.2, 4.5, 6.2832 / length(c.xy) / gap);   // drop waves too short for the mesh here
      float p = dot(c.xy, w.xz) + c.w, a = c.z * f;
      h += a * cos(p);
      g -= c.xy * (a * sin(p));
    }
    float known = bedSeen(w.xz);
    if (known > 0.0) { // in the shallows: higher, sharper crests, then breaking and lower. As Weather.water does it
      float d = bedAt(w.xz).x + uBedTide; vec2 s = surf(d); float sharp = s.y * onshore(d, bedAt(w.xz + uRunTo * ${AHEAD.toFixed(1)}).x + uBedTide) * 0.6 / max(uHs, 0.05), up = max(h, 0.0), k = mix(1.0, s.x, known);
      g *= k * (1.0 + 2.0 * sharp * up * known); h = k * (h + sharp * up * up * known);
    }
    if (uOdd > 0) { vec3 odd = field(w.xz); w.y += odd.x; g += odd.yz; }
    vec4 wake = wakeAt(w.xz); float shown = 1.0 - smoothstep(0.9, 2.6, gap); h += wake.x * shown;      // the boats' waves; further out they show only in the light on them (the slopes below)
    w.y += h;
    vPos = w.xyz; vWave = vec3(h, g);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const FRAG = /* glsl */ `
  precision highp float;
  ${AIR}
  ${BOX}
  uniform vec3 uLight, uLightCol, uLit, uSkySea, uDeep, uLampC[${LAMPS}], uLampD[${LAMPS}];
  uniform vec4 uLampP[${LAMPS}];            // where, and how strong (0: out)
  uniform vec2 uFog;
  uniform vec2 uRip[3], uPuffAt, uWakeAt;
  uniform float uRough, uSigma, uCaps, uDeck, uRain, uTime;
  uniform mat4 uToBoat;
  uniform sampler2D uRipple, uNoise, uPuffs, uWake, uHull, uBroke;
  uniform vec2 uBrokeAt;
  uniform vec3 uK, uMurk, uBedCol;
  uniform vec2 uCellI, uCellF;
  uniform sampler2D uHeads;
  ${FIELD}
  varying vec3 vPos;
  varying vec3 vWave;
  ${BOTTOM}
  ${SURF}
  ${WAKE}
  /** Coral at a place on the bottom: its colour, and how high it stands. The same sums as coralAt in coral.js, which the keel feels. */
  vec4 coral(vec2 q, vec2 bed) {
    float d = bed.x;
    float live = smoothstep(1.6, 3.2, d) * (1.0 - smoothstep(13.0, 19.0, d)) * bed.y; if (live <= 0.0) return vec4(0.0);
    vec2 g = uCellF + q / ${CORAL.toFixed(1)}, f = fract(g); ivec2 i = ivec2(mod(floor(g) + uCellI, ${CELLS}.0)); vec4 h = texelFetch(uHeads, ivec2(i.x * 2, i.y), 0), k = texelFetch(uHeads, ivec2(i.x * 2 + 1, i.y), 0);
    if (h.x > 0.998 || live <= h.x) return vec4(0.0);
    vec2 e = (f - 0.36 - 0.28 * h.yz) * vec2(1.0, 0.75 + 0.5 * k.x); float r = 0.13 + 0.2 * h.w, o = length(e) / (r * (0.88 + 0.12 * sin(atan(e.y, e.x) * 3.0 + 6.2832 * k.y))), lump = texture2D(uRipple, f * 0.9 + h.yz).z; if (o >= 1.0) return vec4(0.0);
    vec3 c = k.z < 0.4 ? vec3(0.3, 0.22, 0.1) : k.z < 0.65 ? vec3(0.24, 0.26, 0.11) : k.z < 0.85 ? vec3(0.4, 0.28, 0.16) : vec3(0.33, 0.17, 0.26);
    return vec4(c * (0.55 + 0.75 * lump) * (0.6 + 0.4 * sqrt(1.0 - o)), min(k.w * ${TALLEST.toFixed(2)}, ${LEAVE.toFixed(2)} * d) * sqrt(1.0 - o * o));
  }
  void main() {
    // inside a hull or a cabin? then there is no water here
    vec4 b = uToBoat * vec4(vPos, 1.0);
    vec2 m = vec2((b.x - ${MAP.t0.toFixed(1)}) / ${MAP.w.toFixed(1)}, (-b.z - ${MAP.s0.toFixed(1)}) / ${MAP.h.toFixed(1)});
    float shade = 1.0;
    if (m.x > 0.0 && m.x < 1.0 && m.y > 0.0 && m.y < 1.0) {
      float low = texture2D(uHull, m).r;
      if (b.y > low && b.y < uDeck) discard;
      shade = mix(0.42, 1.0, smoothstep(1.2, 3.6, low));              // dark under the bridgedeck
    }
    float dist = length(cameraPosition - vPos);
    float gust = texture2D(uPuffs, (vPos.xz - uPuffAt) / ${(PUFF_PX * PUFF_M).toFixed(1)}).r * ${PUFF_SHOW.toFixed(1)};      // the puffs the sails will feel (weather.js), as _puffs below has drawn them: how much more wind there is, 1 for an eighth more
    vec4 r0 = texture2D(uRipple, vPos.xz / ${RIPPLE[0].toFixed(1)} + uRip[0]);
    vec4 r1 = texture2D(uRipple, vPos.zx / ${RIPPLE[1].toFixed(1)} + uRip[1]);
    vec4 r2 = texture2D(uRipple, vPos.xz / ${RIPPLE[2].toFixed(1)} + uRip[2]);
    if (gust > 0.0) gust *= 0.72 + 0.8 * r1.z;      // ruffled, not smooth-edged
    float rough = uRough * clamp(1.0 + gust * 0.55, 0.45, 2.0);
    vec2 rip = ((r0.xy - 0.5) * 0.62 + (r1.yx - 0.5) * 0.6 + (r2.xy - 0.5) * 0.5) * 6.0 * rough;
    if (uRain > 0.01) { vec4 hop = texture2D(uRipple, vPos.xz / 0.83 + floor(uTime * 11.0) * vec2(0.371, 0.713)); rip += (hop.xy - 0.5) * uRain * 1.5 / (1.0 + dist * 0.05); rough += uRain * 0.05; }
    vec4 trail = wakeAt(vPos.xz);
    vec2 g = vWave.yz + trail.yz + rip;

    // foam: whitecaps on the crests, the boats' wakes, and what spray and sea life stir up
    float wakeNear = 1.0 - smoothstep(36.0, 52.0, length(vPos.xz));
    float wake = wakeNear > 0.0 ? texture2D(uWake, fract(vPos.xz / ${WAKE_SIZE.toFixed(1)} + uWakeAt)).r * wakeNear : 0.0; if (trail.w > 0.0) wake += max(0.0, trail.w - ${SLICK.toFixed(2)}) * clamp(0.55 + (r1.z - 0.35) * 1.3 + (r2.z - 0.35) * 1.5, 0.15, 1.5);      // in patches and streaks
    float crest = vWave.x / max(uSigma, 0.02) + (r2.x - 0.5) * 5.4 + (r1.y - 0.5) * 4.2 + gust * 0.5;
    float out_ = length(vPos.xz), mapped = 1.0 - smoothstep(${BREAK_FAR[0].toFixed(1)}, ${BREAK_FAR[1].toFixed(1)}, out_);
    float caps = (1.0 - mapped) * uCaps * smoothstep(2.9 - uCaps * 1.2, 4.0 - uCaps * 1.2, crest) / (1.0 + dist * 0.0015);      // far off, white where the water stands high; nearer, where crests have broken:
    float broke = mapped > 0.0 ? texture2D(uBroke, fract((vPos.xz + (r2.xy - 0.5) * 3.4 + (r1.yx - 0.5) * 1.3) / ${BREAK_SIZE.toFixed(1)} + uBrokeAt)).r * mapped : 0.0, fresh = smoothstep(0.72, 0.96, broke + (r1.z - 0.5) * 0.25);      // ragged at the edges
    caps += min(broke, 1.0) * sqrt(min(broke, 1.0)) * (0.6 + 0.6 * (r2.z - 0.35));
    if (uOdd > 0) caps += froth(vPos.xz, uRipple) + ringFroth(vPos.xz);
    float known = bedSeen(vPos.xz), deep = known > 0.0 ? bedAt(vPos.xz).x + uBedTide : 99.0;
    if (known > 0.0 && deep < uHs * 3.0 + 0.5) { // breakers: white down the front of each crest, lace left behind it, and a line along the beach
      vec2 s = surf(deep); float in_ = onshore(deep, bedAt(vPos.xz + uRunTo * ${AHEAD.toFixed(1)}).x + uBedTide), top = vWave.x / max(0.03, uHs * 0.25 * max(s.x, 0.15)), front = smoothstep(0.02, 0.2, -dot(vWave.yz, uRunTo)), tatter = (r1.z - 0.5) * 1.2 + (r2.z - 0.5);
      caps += known * (s.y * mix(0.15, 1.0, in_) * (smoothstep(0.2, 1.3, top + front * 0.8 + tatter) * 1.1 + 0.34) + 0.5 * smoothstep(0.4, 0.05, deep + tatter * 0.1) * min(1.0, uHs * 2.0));
    }
    float cover = clamp(wake + caps, 0.0, 1.0);
    float lace = r0.z * 0.62 + texture2D(uRipple, vPos.zx / 2.3 + uRip[0].yx).z * 0.38;
    float foam = max(cover * smoothstep(0.72 - cover * 0.75, 1.02 - cover * 0.6, lace + cover * 0.12), fresh * (0.8 + 0.2 * lace));      // lace where it is thin; the tumbling front of a breaker is all white
    g -= rip * 0.6 * min(1.0, trail.w * ${(1 / SLICK).toFixed(1)});      // churned water lies smoother than the ripples round it

    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(cameraPosition - vPos);
    float c = max(dot(n, v), 0.0), s = rough * (0.4 + smoothstep(20.0, 400.0, dist));
    float fres = 0.02 + 0.98 * pow(1.0 - c, 5.0 * exp(-2.69 * s)) / (1.0 + 22.7 * pow(s, 1.5));
    vec3 r = reflect(-v, n);
    r.y = abs(r.y);
    vec3 sky = (uBoxOn > 0.5 ? boxAir(normalize(vec3(r.x, sqrt(r.y * r.y + 0.014) + s * 0.35, r.z)), clamp(log2(s * 1600.0), 4.0, 8.0)) : air(r, uSkySea)) * mix(1.0, shade, 0.85);
    float sd = max(dot(r, uLight), 0.0);
    float thick = clamp(0.5 - vWave.x * 0.6 / max(uSigma * 2.0, 0.15), 0.0, 1.0);
    vec3 body = uLit * uDeep * uMurk * (1.0 - 0.24 * clamp(gust, -1.0, 2.5)) + uLit * vec3(0.012, 0.085, 0.09) * (1.0 - thick) * (0.35 + 0.65 * max(dot(v, -uLight) + 0.6, 0.0));
    float seen = known;
    if (deep * uK.b < 2.6 && deep < 60.0) { // the bottom shows: follow the line of sight down to it, bent by the surface
      vec3 rd = refract(-v, normalize(vec3(-(vWave.y + trail.y + rip.x * 0.45), 1.0, -(vWave.z + trail.z + rip.y * 0.45))), 0.75); vec2 run = rd.xz / max(-rd.y, 0.3); float top = vPos.y;
      vec2 bed = bedAt(vPos.xz + run * max(deep, 0.0)); deep = clamp(bed.x + uBedTide + top, 0.02, 80.0); vec2 at = vPos.xz + run * deep; vec4 reef = coral(at, bed), tall = coral(vPos.xz + run * max(0.02, deep - 1.3), bed);
      if (tall.a >= 1.3) reef = tall;       // the line of sight meets a tall head before it gets to the bottom
      if (reef.a > 0.0) { at = vPos.xz + run * max(0.02, deep - reef.a); vec4 near = coral(at, bed); reef = near.a > 0.0 ? near : vec4(reef.rgb * 0.6, 0.0); }
      float grain = texture2D(uNoise, at / 37.0 + uCellI / 512.0).r, down = max(0.02, deep - reef.a), net = pow(texture2D(uRipple, at / 3.4 + uRip[0] * 0.4).z * 0.6 + texture2D(uRipple, at.yx / 4.7 - uRip[0].yx * 0.3).z * 0.4, 4.0) * 1.6 * exp(-down * 0.16);
      vec3 ground = (reef.r + reef.g > 0.0 ? reef.rgb : mix(uBedCol, uBedCol * vec3(0.5, 0.62, 0.45), smoothstep(0.35, 0.8, grain) * bed.y) * (0.9 + 0.16 * grain)) * (uLit * 0.72 + uLightCol * (0.1 + net));
      vec3 T = exp(-uK * down * (1.0 + length(vec3(run.x, 1.0, run.y)))) * seen; body = mix(body, ground, T);
    }
    vec3 col = mix(body * shade, sky, fres) + shade * (pow(sd, 420.0) * 4.0 + pow(sd, 50.0) * 0.16) * uLightCol;
    if (uOdd == 2) col *= mix(vec3(1.0), vec3(0.34, 0.56, 0.55), face(vWave.yz));
    vec3 lamps = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) { // each lamp's path on the water, inside the arc it shines over
      if (uLampP[i].w <= 0.0) continue; vec3 to = uLampP[i].xyz - vPos; float d = length(to); to /= d;
      float arc = uLampD[i].z < -0.9 ? 1.0 : smoothstep(uLampD[i].z - 0.04, uLampD[i].z + 0.02, dot(normalize(-to.xz), uLampD[i].xy)), p = uLampP[i].w * arc;
      col += uLampC[i] * p * fres * (pow(max(dot(r, to), 0.0), 260.0) * 2.2 + pow(max(dot(r, to), 0.0), 30.0) * 0.07) / (1.0 + d * 0.03); lamps += uLampC[i] * p * 0.5 / (1.0 + d * d * 0.35);
    }
    col = mix(col, (uLit * vec3(0.86, 0.9, 0.92) + lamps) * mix(0.6, 1.0, shade) * (0.82 + 0.18 * n.y), foam * 0.92);
    col += lamps * 0.02;
    vec3 far = uBoxOn > 0.5 ? mix(mix(body, boxAt(normalize(vec3(-v.x, 0.16, -v.z)), 6.0), 0.5), uFogCol, murk(0.0)) : air(normalize(vec3(-v.x, 0.0, -v.z)), uSkySea);      // a picture's shore stands on open water; a drawn sky meets it in the haze
    col = mix(col, far, max(smoothstep(700.0, 2700.0, dist), smoothstep(uFog.x, uFog.y, dist)));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - 0.5) / 255.0;
  }`;

function rng(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Tileable ripples: slopes in r and g (unit variance, 3 sigma each way), a lacy foam pattern in b. */
function rippleTexture(n = 256) {
  const r = rng(4), sx = new Float32Array(n * n), sz = new Float32Array(n * n), foam = new Float32Array(n * n);
  for (let w = 0; w < 46; w++) {
    const kx = Math.round((r() - 0.5) * 34), kz = Math.round((r() - 0.5) * 34), k = Math.hypot(kx, kz); if (k < 3) continue;
    const a = 1 / Math.pow(k, 1.15), p = r() * TAU;
    const cx = Array.from({ length: n }, (_, i) => (TAU * kx * i) / n + p), cz = Array.from({ length: n }, (_, j) => (TAU * kz * j) / n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = Math.sin(cx[i] + cz[j]) * a; sx[j * n + i] += kx * s; sz[j * n + i] += kz * s; }
  }
  // foam: distance to the nearest of a scatter of points (wrapping), which gives a net of cells
  const cells = 15, pts = Array.from({ length: cells * cells }, () => [r(), r()]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i / n) * cells, v = (j / n) * cells, a = Math.floor(u), b = Math.floor(v); let d1 = 9, d2 = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const c = pts[((b + q + cells) % cells) * cells + ((a + p + cells) % cells)], d = Math.hypot(a + p + c[0] - u, b + q + c[1] - v);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    foam[j * n + i] = 1 - Math.min(1, (d2 - d1) * 1.7);
  }
  const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), kx = 1 / rms(sx), kz = 1 / rms(sz);
  const data = new Uint8Array(n * n * 4), to = (x) => Math.max(0, Math.min(255, Math.round((x / 6 + 0.5) * 255)));
  for (let i = 0; i < n * n; i++) { data[i * 4] = to(sx[i] * kx); data[i * 4 + 1] = to(sz[i] * kz); data[i * 4 + 2] = Math.round(foam[i] * 255); data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** A table of smooth noise (weather.js), for the grain of the coral. */
function noiseTexture() {
  const n = NOISE_N, data = new Uint16Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) data[j * n + i] = THREE.DataUtils.toHalfFloat(NOISE[i * n + j]);
  const t = new THREE.DataTexture(data, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/** The puffs of wind round the boat, drawn from the physics' own list of them (weather.js puffs), so a dark fan on the water is one the sails will feel: a picture PUFF_PX across, PUFF_M metres to a texel, of how much more wind there is than the mean. */
function puffTexture() {
  const n = PUFF_PX, data = new Uint16Array(n * n), t = new THREE.DataTexture(data, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;      // clamped at its edge, where it is kept bare
  return { tex: t, data, g: new Float32Array(n * n), x: new Float32Array(n * n), z: new Float32Array(n * n), list: new Float32Array(5 * PUFF_MOST), at: [0, 0], tick: 0 };
}

/** The table of coral heads (coral.js), two texels to a patch. */
function headTexture() { const t = new THREE.DataTexture(HEADS, CELLS * 2, CELLS); t.needsUpdate = true; return t; }

/** Disc whose rings widen in step with their distance, so triangles look the same size everywhere. */
function disc(around, inner, outer) {
  const step = TAU / around, ratio = 1 + step * 0.95, pos = [0, 0, 0], idx = []; let r = inner, rings = 0;
  while (r < outer) { for (let i = 0; i < around; i++) pos.push(r * Math.cos(i * step), 0, r * Math.sin(i * step)); rings++; r = Math.max(r * ratio, r + 0.3); }
  for (let i = 0; i < around; i++) idx.push(0, 1 + ((i + 1) % around), 1 + i);
  for (let k = 0; k < rings - 1; k++) for (let i = 0; i < around; i++) {
    const a = 1 + k * around + i, b = 1 + k * around + ((i + 1) % around); idx.push(a, b, a + around, b, b + around, a + around);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), outer);
  return { geometry: g, spacing: step };
}

/** Lowest surface of the boat over each spot of its plan: water above that is inside the boat. */
export const hullMap = (group, skip) => planMap(group, skip, false);
/** Highest surface over each spot, glass included: rain falls no lower. */
export const roofMap = (group, skip) => planMap(group, skip, true);
function planMap(group, skip, roof) {
  const { t0, s0, w, h, nx, ny } = MAP, low = new Float32Array(nx * ny).fill(roof ? -9 : DRY), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  group.traverse((m) => {
    if (!m.isMesh || skip.has(m) || (m.material.transparent && !roof) || m.material.alphaTest) return;
    const p = m.geometry.attributes.position, idx = m.geometry.index, n = idx ? idx.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const q = (v, k) => { v.fromBufferAttribute(p, idx ? idx.getX(i + k) : i + k); return v; }; q(A, 0); q(B, 1); q(C, 2);
      if (roof ? Math.max(A.y, B.y, C.y) > 6.5 : Math.min(A.y, B.y, C.y) > DRY) continue;
      const ax = ((A.x - t0) / w) * nx - 0.5, ay = ((-A.z - s0) / h) * ny - 0.5, bx = ((B.x - t0) / w) * nx - 0.5, by = ((-B.z - s0) / h) * ny - 0.5, cx = ((C.x - t0) / w) * nx - 0.5, cy = ((-C.z - s0) / h) * ny - 0.5;
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(det) < 1e-7) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(nx - 1, Math.floor(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(ny - 1, Math.floor(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        const z = u * A.y + v * B.y + (1 - u - v) * C.y, o = y * nx + x; if (roof ? z > low[o] : z < low[o]) low[o] = z;
      }
    }
  });
  // take the highest of each spot's neighbours, so the dry patch ends just inside the skin
  const data = new Uint16Array(nx * ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    let v = -9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; v = Math.max(v, X < 0 || Y < 0 || X >= nx || Y >= ny ? (roof ? -9 : DRY) : low[Y * nx + X]); }
    data[y * nx + x] = THREE.DataUtils.toHalfFloat(v);
  }
  const tex = new THREE.DataTexture(data, nx, ny, THREE.RedFormat, THREE.HalfFloatType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}

export class Sea {
  constructor(sky, deep, light) { // light: fewer triangles, for standalone headsets
    const { geometry, spacing } = disc(light ? 144 : 224, 0.6, 3100);
    const none = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(DRY)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType); none.needsUpdate = true;
    this.wake = new THREE.WebGLRenderTarget(WAKE_PX, WAKE_PX, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    this.broke = new THREE.WebGLRenderTarget(light ? BREAK_PX / 2 : BREAK_PX, light ? BREAK_PX / 2 : BREAK_PX, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    this.wakes = new WakeView(light);
    this.u = {
      ...sky, ...this.wakes.u, uDeep: deep, uRain: { value: 0 },
      uLampP: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uLampC: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uLampD: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3(0, 0, -1)) }, uSpacing: { value: spacing },
      uWaves: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uRip: { value: RIPPLE.map(() => new THREE.Vector2()) },
      uPuffAt: { value: new THREE.Vector2() }, uWakeAt: { value: new THREE.Vector2() },
      uRough: { value: 0.05 }, uSigma: { value: 0.1 }, uCaps: { value: 0 }, uDeck: { value: 2 }, uToBoat: { value: new THREE.Matrix4() },
      uK: { value: new THREE.Vector3(...CLARITY.clear.k) }, uMurk: { value: new THREE.Vector3(1, 1, 1) }, uBedCol: { value: new THREE.Vector3(...GROUND.sand) }, uBedAt: { value: new THREE.Vector2() }, uCellI: { value: new THREE.Vector2() }, uCellF: { value: new THREE.Vector2() }, uBedOn: { value: 0 }, uHs: { value: 0 }, uRunTo: { value: new THREE.Vector2() }, uHeads: { value: headTexture() }, uBedTide: { value: 0 }, uBed: { value: none },
      uOdd: { value: 0 }, uOddT: { value: 0 }, uBore: { value: new THREE.Vector4() }, uWhirl: { value: new THREE.Vector4(0, 0, 1, 0) }, uRun: { value: new THREE.Vector4() }, uRunIs: { value: new THREE.Vector4(1, 1, 0, 1) }, uRing: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, 1)) }, uRingIs: { value: Array.from({ length: RINGS }, () => new THREE.Vector2()) },
      uRipple: { value: rippleTexture() }, uPuffs: { value: null }, uNoise: { value: noiseTexture() }, uWake: { value: this.wake.texture }, uHull: { value: none }, uBroke: { value: this.broke.texture }, uBrokeAt: { value: new THREE.Vector2() }, uBreak: { value: 0.33 },
    };
    this.puff = puffTexture(); this.u.uPuffs.value = this.puff.tex;
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u }));
    this.mesh.name = 'sea'; this.mesh.frustumCulled = false;
    this.slide = RIPPLE.map(() => [0, 0]);
    this._wakePass();
  }

  // Foam is kept in a map fixed to the world that wraps round every WAKE_SIZE metres. Each frame the
  // old foam fades a little and spray, splashes and sea life stamp in new foam. The boats' own wakes are in wake-view.js.
  _wakePass() {
    const fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(0.,0.,0.,k);}',
      uniforms: { k: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
    }));
    const n = 64, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('dab', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const dabs = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: 'attribute vec2 dab;varying float a;void main(){a=dab.y;gl_PointSize=dab.x;gl_Position=vec4(position.xy*2.-1.,0.,1.);}',
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(a*smoothstep(1.,.1,d));}',
      depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    fade.frustumCulled = dabs.frustumCulled = false; fade.renderOrder = 0; dabs.renderOrder = 1;
    this.pass = { scene: new THREE.Scene(), camera: new THREE.Camera(), fade, dabs };
    this.pass.scene.add(fade, dabs);
    // The foam of breaking crests has a map of its own, coarser and wider. Each frame what is there fades (the same `fade`), and every spot
    // where the waves' sum is steep enough to break just now is white: so a crest lays a strip of foam behind it as it runs, which then thins away.
    const crests = new THREE.Mesh(fade.geometry, new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: /* glsl */ `precision highp float; uniform vec4 uWaves[${N}]; uniform vec2 uBrokeAt; uniform float uBreak; varying vec2 vUv;
        void main() { vec2 d = (fract(vUv - uBrokeAt + 0.5) - 0.5) * ${BREAK_SIZE.toFixed(1)}; float b = 0.0;      // metres from the sea's centre, taking the copy of the map nearest it
          for (int i = 0; i < ${N}; i++) { vec4 c = uWaves[i]; if (c.z < 0.0001) continue; b += c.z * length(c.xy) * cos(dot(c.xy, d) + c.w); }
          gl_FragColor = vec4(smoothstep(uBreak, uBreak + 0.07, b)); }`,
      uniforms: { uWaves: this.u.uWaves, uBrokeAt: this.u.uBrokeAt, uBreak: this.u.uBreak }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,      // the whiter of what was there and what breaks now: foam does not pile up
    }));
    crests.frustumCulled = false; crests.renderOrder = 1; this.crests = { scene: new THREE.Scene(), mesh: crests, fade: fade.clone() }; this.crests.fade.material = fade.material.clone(); this.crests.fade.frustumCulled = false; this.crests.scene.add(this.crests.fade, crests);
  }

  /** stamps: [x, z, width in metres, strength 0..1], places on the drifting water */
  drawWake(renderer, stamps, dt) {
    const { scene, camera, fade, dabs } = this.pass, P = dabs.geometry.attributes.position, D = dabs.geometry.attributes.dab; let n = 0;
    fade.material.uniforms.k.value = Math.exp(-dt / 5.5);
    for (const [x, z, w, a] of stamps) {
      if (a <= 0.001) continue;
      const u = ((x / WAKE_SIZE) % 1 + 1) % 1, v = ((z / WAKE_SIZE) % 1 + 1) % 1;
      if (n < P.count) { P.setXYZ(n, u, v, 0); D.setXY(n, (w / WAKE_SIZE) * WAKE_PX, a); n++; }
    }
    dabs.geometry.setDrawRange(0, n); P.needsUpdate = D.needsUpdate = true;
    const xr = renderer.xr.enabled, target = renderer.getRenderTarget(), clear = renderer.autoClear;
    renderer.xr.enabled = false; renderer.autoClear = false;
    renderer.setRenderTarget(this.wake); renderer.render(scene, camera);
    this.crests.fade.material.uniforms.k.value = Math.exp(-dt / 3.2);      // foam a breaker leaves is mostly gone in five or six seconds
    renderer.setRenderTarget(this.broke); renderer.render(this.crests.scene, camera);
    renderer.setRenderTarget(target); renderer.xr.enabled = xr; renderer.autoClear = clear;
    this.wakes.draw(renderer, ...this.at);
  }

  /** clarity: a CLARITY; ground: a GROUND. Where coral grows is in coral.js. */
  look(clarity, ground) { const C = CLARITY[clarity]; this.u.uK.value.set(...C.k); this.u.uMurk.value.set(...C.tint); this.u.uBedCol.value.set(...GROUND[ground]); }
  /** The bottom round the boat, for drawing: measured again when she has moved on. depthAt gives depth at the tide's level now. */
  bottom(depthAt, level, ox, oz, again) {
    const u = this.u, size = BED * BED_CELL; let B = this.bed;
    if (!B || again || Math.max(Math.abs(ox - B.x), Math.abs(oz - B.z)) > 72) {
      if (!B) { const data = new Uint16Array(BED * BED * 2), tex = new THREE.DataTexture(data, BED, BED, THREE.RGFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; B = this.bed = { data, tex }; u.uBed.value = tex; }
      B.x = Math.round(ox / BED_CELL) * BED_CELL; B.z = Math.round(oz / BED_CELL) * BED_CELL; let least = 99;
      for (let j = 0; j < BED; j++) for (let i = 0; i < BED; i++) { const x = B.x + (i + 0.5 - BED / 2) * BED_CELL, z = B.z + (j + 0.5 - BED / 2) * BED_CELL, d = depthAt(x, z) - level, o = (j * BED + i) * 2; if (d < least) least = d; B.data[o] = THREE.DataUtils.toHalfFloat(Math.max(-60, Math.min(200, d))); B.data[o + 1] = THREE.DataUtils.toHalfFloat(d < 25 ? grows(x, z) : 0); }
      B.tex.needsUpdate = true; u.uBedOn.value = least < 38 ? 1 : 0;
    }
    const part = (v) => { const c = v / CORAL, i = Math.floor(c); return [((i % CELLS) + CELLS) % CELLS, c - i]; }, [ix, fx] = part(ox), [iz, fz] = part(oz);
    u.uBedAt.value.set((ox - B.x) / size + 0.5, (oz - B.z) / size + 0.5); u.uCellI.value.set(ix, iz); u.uCellF.value.set(fx, fz); u.uBedTide.value = level;
  }
  setBoat(map, deck) { this.u.uHull.value = map; this.u.uDeck.value = deck; }

  /** Draw the puffs of wind round (gox, goz) into their picture, every few frames (they spread slowly, and the picture goes downwind with them meanwhile), and say each frame where the picture lies: it blows downwind with them. */
  _puffs(wx, gox, goz) {
    const P = this.puff, n = PUFF_PX, span = n * PUFF_M;
    if (P.tick++ % PUFF_EVERY === 0 && (wx.gust || P.drawn)) {
      const ax = Math.floor((gox - wx.drift[0]) / PUFF_M) * PUFF_M, az = Math.floor((goz - wx.drift[1]) / PUFF_M) * PUFF_M;      // the picture's middle, in the air
      const count = wx.puffs(ax + wx.drift[0], az + wx.drift[1], span * 0.71, P.list, 0, PUFF_MOST), d = ((wx.from + wx.shift + 180) * Math.PI) / 180, wx_ = Math.sin(d), wz = -Math.cos(d);
      P.g.fill(0); P.x.fill(0); P.z.fill(0); P.at[0] = ax - span / 2; P.at[1] = az - span / 2; P.drawn = count > 0;
      for (let k = 0; k < 5 * count; k += 5) {
        const px = P.list[k] + span / 2, pz = P.list[k + 1] + span / 2, a = P.list[k + 2], e = P.list[k + 3], turn = P.list[k + 4];
        const i0 = Math.max(1, Math.floor((px - a) / PUFF_M)), i1 = Math.min(n - 2, Math.ceil((px + a) / PUFF_M)), j0 = Math.max(1, Math.floor((pz - a) / PUFF_M)), j1 = Math.min(n - 2, Math.ceil((pz + a) / PUFF_M));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const dx = (i + 0.5) * PUFF_M - px, dz = (j + 0.5) * PUFF_M - pz, s2 = (dx * dx + dz * dz) / (a * a); if (s2 >= 1) continue;
          const f = (1 - s2) * (1 - s2) * e * fingers(dx, dz, s2, turn), out = (f * PUFF.out) / a, o = j * n + i; P.g[o] += f; P.x[o] += dx * out; P.z[o] += dz * out;      // as weather.js air()
        }
      }
      const lull = wx.gust * PUFF.lull, bare = THREE.DataUtils.toHalfFloat(-lull), D = P.data;
      for (let o = 0; o < n * n; o++) { const g = P.g[o]; if (g === 0) { D[o] = bare; continue; } const v = 1 + g - lull; D[o] = THREE.DataUtils.toHalfFloat(Math.hypot(v * wx_ + P.x[o], v * wz + P.z[o]) - 1); }
      P.tex.needsUpdate = true;
    }
    this.u.uPuffAt.value.set(P.at[0] + wx.drift[0] - gox, P.at[1] + wx.drift[1] - goz);
  }

  /** ox, oz: where the scene's origin is in the world. toBoat: scene to boat coordinates. */
  update(wx, gox, goz, toBoat, dt) {
    const ox = gox - wx.carried[0], oz = goz - wx.carried[1];      // everything on the water drifts with the current; the gusts do not
    const u = this.u, mod = (x) => x - Math.floor(x); this.at = [ox, oz];
    wx.waves.forEach((c, i) => u.uWaves.value[i].set(c.kx, c.kz, c.a, (c.kx * ox + c.kz * oz - c.w * wx.t + c.phase) % TAU));
    const d = ((wx.from + 180) * Math.PI) / 180, dx = Math.sin(d), dz = -Math.cos(d);
    RIPPLE.forEach((tile, i) => { // ripples run downwind at about the speed waves of their size do
      const v = [0.55, 0.95, 1.7][i], s = this.slide[i]; s[0] += dx * v * dt; s[1] += dz * v * dt;
      const a = (ox - s[0]) / tile, b = (oz - s[1]) / tile; u.uRip.value[i].set(mod(i === 1 ? b : a), mod(i === 1 ? a : b));
    });
    this._puffs(wx, gox, goz);
    u.uWakeAt.value.set(mod(ox / WAKE_SIZE), mod(oz / WAKE_SIZE)); u.uBrokeAt.value.set(mod(ox / BREAK_SIZE), mod(oz / BREAK_SIZE));
    const U = wx.tws;
    u.uRough.value = 0.55 * Math.sqrt(0.003 + 0.00512 * U) * 0.62; u.uSigma.value = Math.max(0.03, wx.hs / 4); u.uHs.value = wx.hs; u.uRunTo.value.set(...wx.runTo);
    u.uBreak.value = breaksAt(U / KN); this.breaking = wx.flat ? 0 : breaking(wx.waves, U / KN);
    u.uCaps.value = wx.flat ? 0 : Math.min(1, Math.max(0, (U / KN - 10) / 20 + (wx.mix === 'confused' ? 0.2 * Math.min(1, wx.hs / 0.6) : 0), Math.sqrt(this.breaking) * 4));   // crossing crests heap up and break; so do steep ones in little wind
    u.uToBoat.value.copy(toBoat);
  }
}
