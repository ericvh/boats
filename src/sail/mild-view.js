// What the lower-risk hazards of mild.js look like: the wakeboard boats and who they tow, windsurfers and wing foilers,
// rafts of seaweed, bergs and growlers. Each is built the first time it is called up, by hazards-view.js.
// The wakes themselves are the sea's (wake-view.js).

import * as THREE from 'three';
import { Shape } from './creatures.js';
import { iceEdge, LEDGE, SKIRT } from './mild.js';
import { skin, solid } from './hazards-view.js';
import { afloat, bar, box, fade, many, quiet } from './pirates-view.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], clamp(t, 0, 1)));
/** The same scatter every time, from a number. */
const scatter = (seed) => { let a = Math.floor(seed * 9973) % 2147483646 + 1; return () => ((a = (a * 16807) % 2147483647) / 2147483647); };
const SKIN = [[0.55, 0.36, 0.25], [0.24, 0.13, 0.08], [0.66, 0.46, 0.34]], WET = [0.025, 0.028, 0.035], VEST = [[0.62, 0.08, 0.04], [0.05, 0.3, 0.42], [0.65, 0.42, 0.03]], HAIR = [[0.03, 0.02, 0.015], [0.2, 0.11, 0.04], [0.07, 0.035, 0.02]];

/** Somebody, from where their joints are: hip, chest and head, then [elbow, hand] and [knee, foot] of each side. */
function figure(s, { hip, chest, head, arms, legs }, i = 0, top = VEST[i % 3], below = WET) {
  const flesh = SKIN[i % 3], up = (p, o) => p.map((x, k) => x + o[k]);
  bar(s, [[...hip, 0.14], [...hip.map((x, k) => lerp(x, chest[k], 0.55)), 0.135], [...chest, 0.17], [...chest.map((x, k) => lerp(x, head[k], 0.42)), 0.08]], top, 10); bar(s, [[...chest.map((x, k) => lerp(x, head[k], 0.35)), 0.052], [...chest.map((x, k) => lerp(x, head[k], 0.7)), 0.05]], flesh);
  bar(s, [[...up(head, [0, -0.11, 0]), 0.055], [...up(head, [0, -0.05, 0]), 0.088], [...up(head, [0, 0.03, 0]), 0.098]], flesh, 10); bar(s, [[...up(head, [0, 0.0, 0.03]), 0.1], [...up(head, [0, 0.07, 0.015]), 0.1], [...up(head, [0, 0.125, 0.01]), 0.05]], HAIR[i % 3], 10);
  arms.forEach(([e, h], k) => { const a = up(chest, [(k ? 1 : -1) * 0.17, 0.05, 0]); bar(s, [[...a, 0.058], [...e, 0.046]], top); bar(s, [[...e, 0.044], [...h, 0.034]], flesh); });
  legs.forEach(([q, f], k) => { bar(s, [[...up(hip, [(k ? 1 : -1) * 0.07, -0.03, 0]), 0.09], [...q, 0.062]], below); bar(s, [[...q, 0.06], [...f, 0.042]], below); });
}
/** A flat board, length L, half as wide as w; its nose turned up; along z, or across (x). */
function plank(s, L, w, thick, colour, across = false) {
  const rows = []; for (let j = 0; j <= 14; j++) { const t = j / 14, z = (t - 0.5) * L, b = Math.max(0.01, w * Math.pow(Math.sin(Math.PI * clamp(t * 0.9 + 0.05, 0, 1)), 0.5)), y = 0.1 * (across ? Math.abs(2 * t - 1) : Math.max(0, 1 - t * 3)) ** 2; rows.push([[b, y + thick / 2, z], [b * 0.8, y, z], [-b * 0.8, y, z], [-b, y + thick / 2, z], [-b * 0.85, y + thick, z], [b * 0.85, y + thick, z]].map(([x, h, q]) => (across ? [q, h, x] : [x, h, q]))); }
  return s.loft(rows, (q, j) => (typeof colour === 'function' ? colour(j) : colour));
}
const SAILS = [[[0.75, 0.06, 0.03], [0.85, 0.8, 0.72]], [[0.02, 0.32, 0.5], [0.9, 0.62, 0.05]], [[0.03, 0.42, 0.16], [0.85, 0.85, 0.8]], [[0.75, 0.3, 0.02], [0.08, 0.09, 0.12]]];

/** A windsurfer on port or starboard tack: made for wind over the port side (-x), the sail to starboard. */
function windsurfer(i, mat) {
  const o = new THREE.Group(), [one, two] = SAILS[i % 4], board = new Shape(), rig = new Shape(), n = 16, m = 8, rows = [];
  plank(board, 2.45, 0.31, 0.1, (j) => (j < 0.35 ? one : [0.8, 0.8, 0.78])); o.add(solid(board, mat));
  // the sail: its luff bent back, its foot over the board, bellied to leeward
  const chord = (v) => 0.12 + 1.95 * Math.pow(Math.sin(Math.PI * clamp(0.2 + 0.78 * v, 0, 1)), 0.8) * (1 - 0.25 * v), tip = 4.55, at = (v, u) => { const c = chord(v), back = 0.35 * v * v; return [0.2 * Math.sin(Math.PI * Math.sqrt(u)) * Math.sin(Math.PI * clamp(v * 0.8 + 0.15, 0, 1)) + 0.34 * u * c * (0.8 + 0.5 * v), 0.25 + v * tip - 0.18 * u * (1 - v), back + u * c]; };
  for (let j = 0; j <= n; j++) rows.push(Array.from({ length: m + 1 }, (_, k) => at(j / n, k / m)));
  rig.loft(rows, (q, v, u) => (v > 0.62 ? one : v > 0.5 ? two : u < 0.12 || v < 0.08 ? one : [0.55, 0.62, 0.64]), false); bar(rig, Array.from({ length: 9 }, (_, k) => [...at(k / 8, 0), 0.024 - 0.012 * (k / 8)]), [0.05, 0.05, 0.055]); for (const v of [0.2, 0.42, 0.62, 0.8]) bar(rig, Array.from({ length: 6 }, (_, k) => [...at(v, k / 5), 0.009]), [0.06, 0.06, 0.07], 4);
  for (const e of [-0.24, 0.24]) bar(rig, [[0.02, 1.5, 0], [e + 0.12, 1.46, 0.7], [0.62, 1.42, 1.72]].map((p) => [...p, 0.017]), [0.04, 0.04, 0.045], 5);
  const stand = new THREE.Group(), body = new Shape(); figure(body, { hip: [-0.78, 0.95, 0.72], chest: [-1.12, 1.36, 0.6], head: [-1.3, 1.64, 0.52], arms: [[[-0.72, 1.44, 0.34], [-0.2, 1.48, 0.32]], [[-0.7, 1.44, 0.86], [-0.14, 1.45, 0.82]]], legs: [[[-0.5, 0.62, 0.4], [-0.16, 0.12, 0.38]], [[-0.46, 0.6, 0.98], [-0.17, 0.12, 0.98]]] }, i, i % 2 ? WET : VEST[i % 3]);
  const R = solid(rig, mat); R.rotation.set(0, 0, 0.2); stand.add(R, solid(body, mat)); const swim = new THREE.Group(), wet = new Shape(), flat = R.clone(); flat.rotation.set(0, 0, -Math.PI / 2 + 0.05); flat.position.set(0.1, 0.1, 0); flat.scale.set(-0.25, 1, 1);      // on the water, its belly up
  figure(wet, { hip: [-0.62, -0.45, 0.5], chest: [-0.6, -0.02, 0.42], head: [-0.62, 0.3, 0.38], arms: [[[-0.5, 0.12, 0.2], [-0.2, 0.14, 0.15]], [[-0.42, 0.12, 0.6], [-0.18, 0.14, 0.55]]], legs: [[[-0.7, -0.8, 0.5], [-0.7, -1.2, 0.6]], [[-0.55, -0.8, 0.6], [-0.55, -1.2, 0.7]]] }, i, i % 2 ? WET : VEST[i % 3]); swim.add(flat, solid(wet, mat)); o.add(stand, swim); return { o, stand, swim };
}
/** A wing foiler: a short board up on its foil, a wing held in the hands. */
function foiler(i, mat) {
  const o = new THREE.Group(), [one, two] = SAILS[(i + 1) % 4], board = new Shape(), wing = new Shape(), dark = [0.03, 0.03, 0.035]; plank(board, 1.65, 0.3, 0.11, (j) => (j < 0.4 ? two : one)); board.fin([[0, 0.02, 0.22, 0.13, 0.009], [0, -0.82, 0.22, 0.12, 0.008]], [1, 0], () => dark); bar(board, [[0, -0.82, -0.2, 0.018], [0, -0.82, 0.62, 0.014]], dark, 5); board.pair([[0, -0.82, -0.18, 0.2, 0.014], [0.42, -0.84, -0.08, 0.1, 0.006]], [0, 1], () => dark); board.pair([[0, -0.82, 0.52, 0.09, 0.008], [0.2, -0.82, 0.56, 0.05, 0.004]], [0, 1], () => dark); o.add(solid(board, mat));
  // the wing: an inflated leading edge in a crescent, cloth behind it, tips drooping
  const lead = (u) => [2.05 * u, 0.32 * (1 - u * u) - 0.35 * u * u, 0.75 * u * u - 0.35], rows = []; for (let j = 0; j <= 18; j++) { const u = (j / 18) * 2 - 1, p = lead(u), c = 1.45 * Math.pow(1 - Math.abs(u) ** 2.6, 0.6) + 0.02; rows.push([0, 0.3, 0.65, 1].map((f) => [p[0] * (1 - 0.06 * f), p[1] - 0.16 * f + 0.1 * Math.sin(Math.PI * f), p[2] + c * f])); }
  wing.loft(rows, (q, j, k) => (k > 0.6 ? two : Math.abs(j - 0.5) < 0.14 ? [0.85, 0.85, 0.82] : one), false); bar(wing, Array.from({ length: 15 }, (_, k) => { const u = (k / 14) * 2 - 1; return [...lead(u), 0.105 - 0.07 * u * u]; }), one, 8); bar(wing, [[0, 0.32, -0.3, 0.06], [0, 0.2, 1.05, 0.035]], two, 6);
  const stand = new THREE.Group(), body = new Shape(), W = solid(wing, mat); W.position.set(0.28, 1.72, 0.0); W.rotation.set(0.12, -0.55, -0.62, 'YXZ');
  figure(body, { hip: [-0.2, 0.92, 0.12], chest: [-0.26, 1.36, 0.02], head: [-0.27, 1.68, -0.04], arms: [[[-0.24, 1.42, -0.32], [0.14, 1.74, -0.22]], [[0.08, 1.4, 0.2], [0.26, 1.72, 0.3]]], legs: [[[-0.05, 0.56, -0.24], [0.02, 0.12, -0.32]], [[-0.16, 0.54, 0.42], [-0.02, 0.12, 0.42]]] }, i, i % 2 ? VEST[i % 3] : WET); stand.add(W, solid(body, mat));
  const swim = new THREE.Group(), wet = new Shape(), W2 = W.clone(); W2.position.set(1.7, 0.18, 0.3); W2.rotation.set(0, 0.5, 0); figure(wet, { hip: [-0.5, -0.5, 0.2], chest: [-0.48, -0.04, 0.14], head: [-0.5, 0.28, 0.1], arms: [[[-0.4, 0.1, -0.1], [-0.1, 0.13, -0.1]], [[-0.3, 0.1, 0.35], [-0.08, 0.13, 0.3]]], legs: [[[-0.6, -0.85, 0.2], [-0.6, -1.2, 0.3]], [[-0.4, -0.85, 0.3], [-0.4, -1.2, 0.4]]] }, i, i % 2 ? VEST[i % 3] : WET); swim.add(W2, solid(wet, mat)); o.add(stand, swim); return { o, stand, swim };
}

/** A wakeboard boat, 6.8 m: her bow at -z, a tower over the cockpit to tow from. */
function towboat(i, mat, glass) {
  const o = new THREE.Group(), s = new Shape(), rows = [], paint = [[0.02, 0.06, 0.2], [0.35, 0.03, 0.03], [0.02, 0.2, 0.2]][i % 3], white = [0.82, 0.83, 0.82], L = 6.8;
  for (let j = 0; j <= 26; j++) { const t = j / 26, z = -3.6 + L * t, B = Math.max(0.05, 1.24 * Math.pow(1 - (1 - Math.min(1, t / 0.5)) ** 2.1, 0.62)), H = 0.78 + 0.24 * (1 - t) ** 1.6, low = -0.42 + 0.85 * Math.max(0, 1 - t / 0.3) ** 2, inn = Math.max(0.02, B - 0.17), f = t > 0.16 && t < 0.86 ? Math.max(low + 0.2, 0.2) : H - 0.06, rake = (y) => z - (t < 0.12 ? (y - 0.4) * 0.5 * (1 - t / 0.12) : 0);
    rows.push([[B, H], [B * 1.005, H - 0.2], [B * 0.97, 0.3], [B * 0.86, lerp(low, 0.1, 0.55)], [0, low], [-B * 0.86, lerp(low, 0.1, 0.55)], [-B * 0.97, 0.3], [-B * 1.005, H - 0.2], [-B, H], [-inn, H], [-inn * 0.92, f], [inn * 0.92, f], [inn, H]].map(([x, y]) => [x, y, rake(y)])); }
  rows.push(rows.at(-1).map(([, , z]) => [0, 0.3, z])); s.loft(rows, (q, j, k) => { const at = Math.round(k * 13); return at >= 9 ? [0.5, 0.49, 0.45] : q[1] < 0.32 ? white : q[1] < 0.72 ? paint : white; });
  box(s, -1, -0.45, 0.1, 0.5, -0.7, 0.9, white); box(s, 0.45, 1, 0.1, 0.5, 0.2, 1.8, white); box(s, -0.95, 0.95, 0.1, 0.52, 1.7, 2.2, white); box(s, -0.98, 0.98, 0.72, 0.92, 2.25, 3.05, paint); box(s, -1.1, 1.1, 0.06, 0.12, 3.15, 3.75, [0.12, 0.12, 0.13]); box(s, 0.35, 1, 0.5, 0.95, -0.75, -0.45, [0.07, 0.07, 0.08]);
  const T = [0.06, 0.06, 0.07]; for (const e of [-1, 1]) { bar(s, [[e * 1.14, 0.8, 0.5, 0.036], [e * 1.06, 1.7, 0.1, 0.036], [e * 0.8, 2.12, -0.1, 0.036]], T); bar(s, [[e * 1.14, 0.8, -0.5, 0.03], [e * 1.0, 1.85, 0, 0.03]], T); bar(s, [[e * 1.15, 1.7, -0.1, 0.1], [e * 1.15, 1.7, 0.35, 0.12]], T, 9); } bar(s, [[-0.8, 2.12, -0.1, 0.036], [0.8, 2.12, -0.1, 0.036]], T); bar(s, [[0, 2.12, -0.1, 0.03], [0, 2.26, 0, 0.045]], [0.6, 0.6, 0.62]);
  figure(s, { hip: [0.68, 0.68, 0.25], chest: [0.66, 1.12, 0.22], head: [0.66, 1.42, 0.16], arms: [[[0.44, 0.92, 0], [0.5, 0.95, -0.38]], [[0.88, 0.92, 0], [0.8, 0.95, -0.38]]], legs: [[[0.56, 0.62, -0.22], [0.56, 0.2, -0.3]], [[0.78, 0.62, -0.22], [0.78, 0.2, -0.3]]] }, i); figure(s, { hip: [-0.7, 0.62, 0.3], chest: [-0.7, 1.06, 0.22], head: [-0.7, 1.37, 0.26], arms: [[[-0.98, 0.85, 0.35], [-1.0, 0.82, 0.62]], [[-0.48, 0.8, 0.34], [-0.55, 0.62, 0.6]]], legs: [[[-0.8, 0.58, 0.74], [-0.8, 0.16, 0.8]], [[-0.6, 0.58, 0.74], [-0.6, 0.16, 0.8]]] }, i + 1);
  o.add(solid(s, mat)); const p = [[-1.08, 0.86, -0.25], [-0.86, 0.95, -1.05], [0.86, 0.95, -1.05], [1.08, 0.86, -0.25]], g = new THREE.BufferGeometry(), v = []; for (const q of p) v.push(...q, q[0] * 0.92, q[1] + 0.42, q[2] + 0.28); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5, 5, 6, 7]); g.computeVertexNormals(); o.add(quiet(new THREE.Mesh(g, glass))); return o;
}
/** Whoever is behind it: on a wakeboard, leaning back against the rope, or surfing the wake with none. */
function rider(surf, i, mat) {
  const o = new THREE.Group(), s = new Shape(); if (surf) { plank(s, 1.5, 0.27, 0.06, SAILS[i % 4][0]); figure(s, { hip: [0, 0.78, 0.18], chest: [0.05, 1.17, 0.02], head: [0.06, 1.47, -0.05], arms: [[[-0.36, 1.12, -0.18], [-0.52, 1.02, -0.42]], [[0.42, 1.2, 0.18], [0.66, 1.25, 0.34]]], legs: [[[0.06, 0.46, -0.24], [0, 0.07, -0.34]], [[0.1, 0.44, 0.42], [0, 0.07, 0.36]]] }, i); }
  else { plank(s, 1.4, 0.21, 0.04, SAILS[i % 4][0], true); figure(s, { hip: [0, 0.6, 0.38], chest: [0.02, 1.02, 0.46], head: [0.02, 1.33, 0.42], arms: [[[-0.12, 0.92, 0.12], [-0.03, 0.88, -0.18]], [[0.14, 0.92, 0.12], [0.05, 0.88, -0.18]]], legs: [[[-0.25, 0.42, 0.02], [-0.3, 0.05, 0]], [[0.25, 0.42, 0.02], [0.3, 0.05, 0]]] }, i); bar(s, [[-0.15, 0.88, -0.2, 0.016], [0.15, 0.88, -0.2, 0.016]], [0.5, 0.05, 0.03], 5); }
  o.add(solid(s, mat)); return o;
}

/** One tangle of weed, lying on the water: leaves, stalks and the little floats that hold it up. */
function tangle() {
  const s = new Shape(), r = scatter(0.37), leaf = (x, z, a, L, w, y, c) => { const d = [Math.sin(a), Math.cos(a)], n = [d[1], -d[0]]; s.loft([[0, 0.3], [0.45, 1], [1, 0.08]].map(([t, k]) => [[x + d[0] * L * t - n[0] * w * k, y - 0.02 * t, z + d[1] * L * t - n[1] * w * k], [x + d[0] * L * t, y + 0.028 * k, z + d[1] * L * t], [x + d[0] * L * t + n[0] * w * k, y - 0.02 * t, z + d[1] * L * t + n[1] * w * k]]), () => c, false); };
  const mat = (k) => Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU, q = k * (0.7 + 0.13 * Math.sin(3 * a + 1) + 0.1 * Math.sin(7 * a) + 0.08 * Math.sin(12 * a + 2)); return [Math.sin(a) * q, 0.03 * (1 - k), Math.cos(a) * q]; }); s.loft([mat(0.01), mat(0.5), mat(1)], () => [0.075, 0.045, 0.01], false);      // the thick of it, lying in the water
  for (let i = 0; i < 120; i++) { const a = r() * TAU, q = 0.85 * Math.sqrt(r()), c = mix3([0.085, 0.05, 0.01], [0.27, 0.165, 0.028], r() ** 1.4); leaf(Math.sin(a) * q, Math.cos(a) * q, r() * TAU, 0.12 + 0.2 * r(), 0.018 + 0.022 * r(), 0.015 + 0.05 * (1 - q) + 0.02 * r(), c); }
  for (let i = 0; i < 22; i++) { const a = r() * TAU, q = 0.7 * Math.sqrt(r()), x = Math.sin(a) * q, z = Math.cos(a) * q, y = 0.05 + 0.05 * r(); bar(s, [[x - 0.02, y, z, 0.018], [x, y, z, 0.026], [x + 0.02, y, z, 0.018]], [0.34, 0.23, 0.05], 5); } return s;
}

/** A berg, to the same outline and height as iceBed's: broken into faces, blue where it is cut in. */
function berg(q, mat, under) {
  const n = 40, r = scatter(q.seed), ph = Array.from({ length: 6 }, () => r() * TAU), rough = Array.from({ length: 211 }, r), lump = (a, t) => 0.5 + 0.2 * Math.sin(2 * a + ph[0] + t * 3) + 0.17 * Math.sin(5 * a + ph[1] - t * 5) + 0.13 * Math.sin(11 * a + ph[2] + t * 9) + 0.16 * (rough[Math.floor(((a / TAU + 1) % 1) * 40 + t * 97) % 211] - 0.5), s = new Shape(), rows = [], out = [0, 0.12, 0.27, 0.42, 0.56, 0.68, 0.78, 0.86, 0.92, 0.965, 0.99, 1];
  for (const t of out) rows.push(Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, R = iceEdge(q, a), e = R * (1 - t), h = Math.min(q.top * (0.62 + 0.75 * lump(a, 1 - t) * (0.55 + 0.45 * t)), 2 * e + (t < 1 ? 1.3 * lump(a * 2, t) : 0)), w = R * t * (1 + (t > 0.3 && t < 0.98 ? 0.035 * Math.sin(17 * a + ph[3] + t * 14) : 0)); return [Math.sin(a) * w, h, Math.cos(a) * w]; }));
  const top = rows[0].reduce((m, p) => m + p[1], 0) / n; rows[0] = rows[0].map(([x, , z]) => [x, top, z]); rows.push(Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, R = iceEdge(q, a) + 1.2; return [Math.sin(a) * R, -2.2, Math.cos(a) * R]; }));
  s.loft(rows, (p, j, k) => { const c = lump(k * TAU, j) + 0.12 * Math.sin(p[1] * 3.1 + ph[4]); return p[1] < 0.5 ? [0.3, 0.6, 0.66] : mix3([0.2, 0.5, 0.68], [0.86, 0.91, 0.94], 2.3 * c - 0.35); }); const g = new THREE.Group(), m = solid(s, mat); m.castShadow = false; g.add(m);
  // what is under the water, seen through it: the ledge, fading as it goes down
  const pos = [], col = [], idx = [], K = 6; for (let j = 0; j <= K; j++) for (let k = 0; k <= n; k++) { const a = (k / n) * TAU, e = (SKIRT * 0.8 * j) / K, R = iceEdge(q, a) + e; pos.push(Math.sin(a) * R, -0.12 - LEDGE * e, Math.cos(a) * R); col.push(0.16, 0.62, 0.62, 0.62 * (1 - j / K) ** 1.4); if (j && k) { const p = j * (n + 1) + k; idx.push(p - n - 2, p - 1, p - n - 1, p - n - 1, p - 1, p); } }
  const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); l.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); l.setIndex(idx); const w = quiet(new THREE.Mesh(l, under)); w.renderOrder = -2; g.add(w); return g;
}

export const MILD_BUILD = {
  wakeboats() {
    const g = new THREE.Group(), mat = skin({ roughness: 0.4 }), glass = new THREE.MeshStandardMaterial({ color: 0x14202a, roughness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), list = [0, 1, 2].map((i) => { const boat = towboat(i, mat, glass), board = rider(false, i, mat), surf = rider(true, i, mat); g.add(boat, board, surf); return { boat, board, surf }; });
    const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3).setUsage(THREE.DynamicDrawUsage)); const line = quiet(new THREE.LineSegments(p, new THREE.LineBasicMaterial({ color: 0xd8c060 }))); g.add(line); g.userData = { list, line }; return g;
  },
  boards() { const g = new THREE.Group(), mat = skin({ roughness: 0.5 }); g.userData = { mat, list: [] }; return g; },
  seaweed(V) { const g = new THREE.Group(), n = V.small ? 260 : 620, m = many(tangle(), skin({ roughness: 0.5 }), n); m.name = 'seaweed'; m.count = 0; g.add(m); g.userData = { m, n, rafts: null, at: [] }; return g; },
  /** The weed she has picked up, trailing from her rudders. */
  caught() { const m = many(tangle(), skin({ roughness: 0.5 }), 8); m.count = 0; return m; },
  ice(V) {
    const g = new THREE.Group(), mat = skin({ roughness: 0.45, flatShading: true }), under = new THREE.ShaderMaterial({ uniforms: { uLit: V.app.sea.u.uLit }, depthFunc: THREE.GreaterDepth, depthWrite: false,
      vertexShader: 'attribute vec4 color; varying vec4 vC; varying vec3 vP; void main() { vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 uLit; varying vec4 vC; varying vec3 vP; void main() { vec3 v = cameraPosition - vP; float far = length(v); gl_FragColor = vec4(vC.rgb * uLit, vC.a * smoothstep(0.03, 0.4, v.y / far) * (1.0 - smoothstep(150.0, 400.0, far)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',      // the lower you look across the water, the less you see into it
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const s = new Shape(), r = scatter(0.71), rows = []; for (let j = 0; j <= 9; j++) { const f = (j / 9) * Math.PI; rows.push(Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * TAU, q = 1 + 0.16 * Math.sin(3 * a + f * 2) + 0.12 * Math.sin(5 * a - f * 3) + 0.08 * (r() - 0.5); return [Math.sin(f) * Math.sin(a) * q, Math.cos(f) * 0.8 * (1 + 0.15 * Math.sin(2 * a)), Math.sin(f) * Math.cos(a) * q]; })); }
    s.loft(rows, (q) => mix3([0.3, 0.6, 0.68], [0.88, 0.94, 0.97], q[1] * 1.6 - 0.1)); const small = many(s, mat, 48); small.name = 'growlers'; g.add(small); g.userData = { mat, under, small, bergs: [], of: null }; return g;
  },
};

const _o = new THREE.Object3D(), _w = {};

export function runTowboats(V, N, on, dt, ox, oz, stamps) {
  const g = V._get('wakeboats'), U = g.userData, C = V.app.wx.carried, L = U.line.geometry.attributes.position; fade(g, on); L.array.fill(0);
  U.list.forEach((u, i) => {
    const q = N.list[i]; u.boat.visible = !!q; u.board.visible = q?.ride === 'board'; u.surf.visible = q?.ride === 'surf'; if (!q) return; const W = V.app.sea.wakes.wakes, under = (q.on ||= { p: [0, 0, 0], y: 0, quick: true }); W.add(q.boat, dt, C); under.p[0] = q.rider[0]; under.p[2] = q.rider[1]; for (const o of [q.boat, under]) W.rock(o, V.app.wx, dt);      // each rides over the others' wakes, and whoever is behind over this one's too
    const surf = q.ride === 'surf', [y0, pitch] = afloat(V, q.x, q.z, q.hd, 5), y = y0 + 0.7 * W.lift(q.boat, V.app.wx), sx = Math.sin(q.hd * DEG), cz = -Math.cos(q.hd * DEG), v = clamp(q.v / 9, 0, 1), k = v * on * dt * 60;
    u.boat.position.set(q.x - ox, y + (surf ? 0 : 0.14), q.z - oz); u.boat.rotation.set(pitch + (surf ? 0.15 : 0.055), -q.hd * DEG, clamp(-q.turn * 0.011, -0.3, 0.3) + (surf ? 0.05 : 0), 'YXZ');      // she squats with all that ballast, and leans into her turns
    const r = surf ? u.surf : u.board, h = V.water(...q.rider) + (under.y += (W.lift(under, V.app.wx) - under.y) * Math.min(1, dt * 16)) + q.air + (surf ? 0.35 : 0.12); r.position.set(q.rider[0] - ox, h, q.rider[1] - oz); r.rotation.set(surf ? -0.12 : -0.1 + 0.25 * Math.min(1, q.air), -q.hd * DEG - (surf ? 0 : q.lean * 0.45), q.lean * (surf ? 0.08 : 0.22), 'YXZ');
    if (!surf) { r.updateMatrixWorld(); u.boat.updateMatrixWorld(); _o.position.set(0, 2.24, 0).applyMatrix4(u.boat.matrixWorld); L.setXYZ(i * 2, _o.position.x, _o.position.y, _o.position.z); _o.position.set(0, 0.88, -0.2).applyMatrix4(r.matrixWorld); L.setXYZ(i * 2 + 1, _o.position.x, _o.position.y, _o.position.z); }
    stamps.push([q.x - sx * 3.8 - C[0], q.z - cz * 3.8 - C[1], surf ? 1.9 : 1.4, 0.42 * k]); for (const e of [-1, 1]) stamps.push([q.x - sx * 1.5 - cz * e * 1.3 - C[0], q.z - cz * 1.5 + sx * e * 1.3 - C[1], 0.8, 0.12 * k]); if (q.air <= 0) stamps.push([q.rider[0] - sx * 0.5 - C[0], q.rider[1] - cz * 0.5 - C[1], 0.7, 0.3 * k]);
    if (Math.random() < dt * 26 * on * v) V._spray(q.x - sx * 3, q.z - cz * 3, y, V.small ? 3 : 8, 1, surf ? 2 : 2.8, 0.4, ox, oz, 1.2); if (!surf && q.air <= 0 && Math.random() < dt * 24 * on * (0.4 + Math.abs(q.lean))) V._spray(q.rider[0], q.rider[1], h, V.small ? 2 : 7, 0.4, 2.6, 0.25, ox, oz, 1.4);
  }); L.needsUpdate = true;
}

export function runBoards(V, N, on, dt, ox, oz, stamps) {
  const g = V._get('boards'), U = g.userData, C = V.app.wx.carried; while (U.list.length < N.list.length) { const i = U.list.length, k = i % 3 === 1 ? foiler(i, U.mat) : windsurfer(i, U.mat); g.add(k.o); U.list.push(k); } fade(g, on);
  U.list.forEach((u, i) => {
    const q = N.list[i]; u.o.visible = !!q; if (!q) return; const [y, pitch] = afloat(V, q.x, q.z, q.hd, 2.4), up = !q.down, t = V.time, v = clamp(q.v / 9, 0, 1), sx = Math.sin(q.hd * DEG), cz = -Math.cos(q.hd * DEG); u.stand.visible = up; u.swim.visible = !up;
    u.o.position.set(q.x - ox, y + q.y + (up ? (q.foil ? 0.03 * Math.sin(t * 2 + i) * v : 0.04 * v * Math.abs(Math.sin(t * 7 + i * 2))) : 0.03), q.z - oz); u.o.scale.x = q.lean < 0 ? -1 : 1; u.o.rotation.set(up ? pitch * (q.y > 0.3 ? 0.2 : 1) + (q.foil ? 0.02 : 0.06 * v) : pitch, -q.hd * DEG, (q.lean < 0 ? -1 : 1) * (up ? 0.05 + (q.foil ? 0.1 * v : 0) + 0.03 * Math.sin(t * 1.7 + i) : 0), 'YXZ');
    if (up) { const w = 1 - ease(q.y / 0.4) * 0.8; stamps.push([q.x - sx * 1.3 - C[0], q.z - cz * 1.3 - C[1], 0.55, 0.34 * v * w * on * dt * 60]); if (Math.random() < dt * 20 * v * w * on) V._spray(q.x - sx, q.z - cz, y, V.small ? 2 : 6, 0.35, 1.8, 0.24, ox, oz, 1.2); } else if (Math.random() < dt * 2) V._spray(q.x, q.z, y, 4, 0.8, 1, 0.2, ox, oz, 0.6);
  });
}

export function floatWeed(V, N, on, dt, ox, oz, b) {
  const g = V._get('seaweed'), U = g.userData; if (U.rafts !== N.rafts) { // where each tangle lies in its raft: thick in the middle, ragged at the edge
    U.rafts = N.rafts; U.at = []; const area = N.rafts.reduce((a, q) => a + q.r * q.long, 0); N.rafts.forEach((q, k) => { const r = scatter(q.seed), n = Math.max(3, Math.min(34, Math.floor((U.n * q.r * q.long) / area))); for (let i = 0; i < n && U.at.length < U.n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.97; U.at.push({ k, a: Math.cos(a) * d * q.long, b: Math.sin(a) * d * q.r, turn: r() * TAU, size: (0.75 + 0.7 * r()) * (V.small ? 1.35 : 1), i }); } });
  }
  const tilt = N.rafts.map((q) => { V.app.wx.water(q.x, q.z, _w); return [_w.h, _w.sx || 0, _w.sz || 0, Math.sin(q.a), -Math.cos(q.a)]; }); fade(g, on);
  U.at.forEach((c, i) => { const q = N.rafts[c.k], [h, sx, sz, s, co] = tilt[c.k], dx = c.a * s - c.b * co, dz = c.a * co + c.b * s, on = b.toBody(q.x + dx - ox, 0, q.z + dz - oz), aft = b.lcg - on[2], under = aft > -0.7 && aft < b.spec.lwl + 0.9 && b.hull.sides.some((sd) => Math.abs(on[0] - sd * b.spec.hull.c) < b.hull.bMax + 0.6);      // under her it is pushed down out of sight
    _o.position.set(q.x + dx - ox, h + sx * dx + sz * dz + 0.015 + 0.015 * Math.sin(V.time * 1.3 + i), q.z + dz - oz); _o.rotation.set(Math.atan(sz), c.turn, -Math.atan(sx), 'XZY'); _o.scale.set(under ? 0 : c.size, under ? 0 : 1, under ? 0 : c.size); _o.updateMatrix(); U.m.setMatrixAt(i, _o.matrix); }); U.m.count = U.at.length; U.m.instanceMatrix.needsUpdate = true;
}

/** What is caught on her rudders, streaming astern at the surface. It is there until it is cleared, long after the rafts have gone by. */
export function trailWeed(V, b, ox, oz) {
  const W = b.weed, m = V.made.caught; if (!W.any && !(m && m.count)) return; const M = V._get('caught'); let n = 0; M.visible = true;
  const S = b.spec, stern = Math.min(S.rudder.s, S.mono ? S.hull.deckHalf[0][0] : S.hull.wl[0][0]) - 0.3;
  for (const sd of b.rudderSides) { const x = W.rudder[sd > 0 ? 1 : 0]; if (x) for (const k of [0, 1]) { const p = b.toWorld(b.rudderX(sd), 0, b.lcg - stern + k * 0.75), X = b.p[0] + p[0], Z = b.p[2] + p[2], size = (0.4 + 0.5 * x) * (1 - 0.3 * k) * clamp(S.lwl / 9, 0.5, 1); _o.position.set(X - ox, V.water(X, Z) + 0.02, Z - oz); _o.rotation.set(0, -b.heading * DEG + 0.14 * Math.sin(V.app.wx.t * 2.4 + k * 1.4), 0); _o.scale.set(size * 0.55, size, size * 1.5); _o.updateMatrix(); M.setMatrixAt(n++, _o.matrix); } }
  M.count = n; if (n) M.instanceMatrix.needsUpdate = true;
}

export function driftIce(V, N, on, dt, ox, oz, stamps) {
  const g = V._get('ice'), U = g.userData, C = V.app.wx.carried, sunk = 1 - Math.min(1, N.on * 1.5); if (U.of !== N.bergs) { for (const o of U.bergs) { g.remove(o); for (const m of o.children) m.geometry.dispose(); } U.of = N.bergs; U.bergs = N.bergs.map((q) => { const o = berg(q, U.mat, U.under); g.add(o); return o; }); }
  N.bergs.forEach((q, i) => { const o = U.bergs[i]; o.position.set(q.x - ox, -sunk * (q.top * 1.5 + 12), q.z - oz); if (Math.random() < dt * 14 * on) { const a = Math.random() * TAU, R = iceEdge(q, a) + 0.4; stamps.push([q.x + Math.sin(a) * R - C[0], q.z + Math.cos(a) * R - C[1], 1.8, 0.16]); } });
  U.small.count = Math.min(48, N.small.length); N.small.slice(0, 48).forEach((q, i) => { const t = V.time * 0.7 + q.seed; _o.position.set(q.x - ox, V.water(q.x, q.z) * 0.85 - (0.36 + sunk * 2) * q.r + 0.05 * Math.sin(t * 1.7), q.z - oz); _o.rotation.set(0.1 * Math.sin(t), q.turn, 0.1 * Math.cos(t * 0.8)); _o.scale.setScalar(q.r); _o.updateMatrix(); U.small.setMatrixAt(i, _o.matrix); }); U.small.instanceMatrix.needsUpdate = true;
}
