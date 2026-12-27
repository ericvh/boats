// What the pirates of hazards.js look like: the black square-rigger with her guns, the skiffs, and the people in them.
// Each is built the first time it is called up, by hazards-view.js.

import * as THREE from 'three';
import { Shape } from './creatures.js';
import { gunAt } from './hazards.js';
import { skin, solid } from './hazards-view.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const WOOD = [0.2, 0.125, 0.07], DARK = [0.032, 0.026, 0.022], BAND = [0.36, 0.2, 0.06], IRON = [0.03, 0.032, 0.036], SKIN = [[0.55, 0.36, 0.25], [0.3, 0.17, 0.1], [0.68, 0.48, 0.36], [0.42, 0.26, 0.17]];

export const box = (s, x0, x1, y0, y1, z0, z1, c) => { const r = (z, k = 1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [lerp((x0 + x1) / 2, x, k), lerp((y0 + y1) / 2, y, k), z]); return s.loft([r(z0, 0), r(z0), r(z1), r(z1, 0)], () => c); };
/** A round bar through points [x, y, z, radius]. */
export const bar = (s, pts, c, n = 7) => { const v = (p) => new THREE.Vector3(p[0], p[1], p[2]), t = v(pts.at(-1)).sub(v(pts[0])).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(t.y) > 0.9) u.set(1, 0, 0); u.addScaledVector(t, -t.dot(u)).normalize(); const w = t.clone().cross(u); return s.loft([[...pts[0].slice(0, 3), 0], ...pts, [...pts.at(-1).slice(0, 3), 0]].map(([x, y, z, r]) => Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, e = Math.cos(a) * r, f = Math.sin(a) * r; return [x + u.x * e + w.x * f, y + u.y * e + w.y * f, z + u.z * e + w.z * f]; })), () => c); };
export const many = (shape, mat, n) => { const g = shape.make(); g.setAttribute('color', g.attributes.tint); g.deleteAttribute('tint'); const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.raycast = () => {}; return m; };
const lines = (p, colour) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(...colour) })); m.frustumCulled = false; m.raycast = () => {}; return m; };

/** People: n of them, their clothes in colours of their own. kind: 'cutlass' (standing, blade up) or 'rifle' (kneeling, aiming ahead). */
function crowd(n, kind, mat) {
  const sit = kind === 'rifle', cloth = new Shape(), bare = new Shape(), hip = sit ? 0.5 : 0.88, white = [1, 1, 1], flesh = white, ring = (y, w, d, z = 0) => Array.from({ length: 10 }, (_, k) => [Math.sin((k / 10) * TAU) * w, y, z + Math.cos((k / 10) * TAU) * d]);
  cloth.loft([ring(hip, 0.05, 0.05), ring(hip, 0.17, 0.12), ring(hip + 0.3, 0.19, 0.13), ring(hip + 0.52, 0.22, 0.12), ring(hip + 0.6, 0.08, 0.07)], () => white);
  for (const sd of [-1, 1]) if (sit) bar(cloth, [[sd * 0.1, hip + 0.04, 0, 0.09], [sd * 0.14, hip - 0.02, -0.36, 0.08], [sd * 0.14, 0.02, -0.34, 0.06]], [0.3, 0.3, 0.32]); else bar(cloth, [[sd * 0.1, hip + 0.04, 0, 0.1], [sd * 0.14, 0.02, sd * 0.06, 0.07]], [0.25, 0.22, 0.2]);
  bare.loft([ring(hip + 0.58, 0.05, 0.05), ring(hip + 0.64, 0.06, 0.06), ring(hip + 0.7, 0.09, 0.1), ring(hip + 0.8, 0.095, 0.11), ring(hip + 0.88, 0.07, 0.08), ring(hip + 0.92, 0.01, 0.01)], () => flesh); cloth.loft([ring(hip + 0.8, 0.103, 0.12), ring(hip + 0.87, 0.1, 0.115), ring(hip + 0.94, 0.05, 0.06), ring(hip + 0.95, 0.005, 0.005)], () => [0.8, 0.25, 0.22]);
  const extra = new Shape(), S = hip + 0.5; if (sit) { for (const sd of [-1, 1]) bar(bare, [[sd * 0.22, S, 0, 0.055], [sd * 0.2, S - 0.2, -0.16, 0.05], [0.06, S - 0.06, sd > 0 ? -0.22 : -0.46, 0.04]], flesh); bar(extra, [[0.07, S - 0.05, 0, 0.03], [0.07, S, -0.3, 0.028], [0.07, S + 0.02, -0.82, 0.014]], IRON); bar(extra, [[0.07, S - 0.2, -0.36, 0.022], [0.07, S, -0.3, 0.022]], IRON); }
  else { bar(bare, [[0.22, S, 0, 0.055], [0.36, S + 0.22, -0.08, 0.05], [0.33, S + 0.46, -0.16, 0.04]], flesh); bar(bare, [[-0.22, S, 0, 0.055], [-0.33, S - 0.26, 0.02, 0.05], [-0.26, S - 0.46, -0.12, 0.04]], flesh); bar(extra, [[0.33, S + 0.44, -0.14, 0.03], [0.36, S + 0.8, -0.2, 0.022], [0.3, S + 1.12, -0.36, 0.005]], [0.5, 0.52, 0.55], 4); }
  const g = new THREE.Group(), parts = [many(cloth, mat, n), many(bare, mat, n), many(extra, mat, n)]; g.add(...parts); const shirts = [[0.55, 0.5, 0.42], [0.3, 0.07, 0.06], [0.08, 0.12, 0.2], [0.35, 0.3, 0.12], [0.1, 0.16, 0.12], [0.5, 0.5, 0.52]];
  for (let i = 0; i < n; i++) { parts[0].setColorAt(i, _c.setRGB(...shirts[(i * 5 + 1) % 6])); parts[1].setColorAt(i, _c.setRGB(...SKIN[(i * 3) % 4])); } g.userData.set = (i, x, y, z, turn) => { _m.makeRotationY(turn).setPosition(x, y, z); for (const p of parts) { p.setMatrixAt(i, _m); p.instanceMatrix.needsUpdate = true; } }; return g;
}

/** Skull and crossed bones, on black or on nothing. */
function roger(black) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); if (black) { g.fillStyle = '#0b0a0a'; g.fillRect(0, 0, 256, 160); } g.translate(128, 72); g.strokeStyle = g.fillStyle = '#d9d2c0'; g.lineWidth = 11; g.lineCap = 'round';
  for (const e of [-1, 1]) { g.beginPath(); g.moveTo(-62 * e, 22); g.lineTo(62 * e, 66); g.stroke(); for (const [x, y] of [[-66, 17], [-60, 28], [66, 61], [60, 72]]) { g.beginPath(); g.arc(x * e, y, 8, 0, 7); g.fill(); } }
  if (black) g.fillStyle = '#0b0a0a', g.beginPath(), g.arc(0, 0, 45, 0, 7), g.fill(), g.fillStyle = '#d9d2c0'; g.beginPath(); g.ellipse(0, -14, 37, 35, 0, 0, 7); g.fill(); g.fillRect(-20, 10, 40, 24); g.fillStyle = '#0b0a0a'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * 15, -10, 10, 11, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 2); g.lineTo(-6, 13); g.lineTo(6, 13); g.fill(); for (const x of [-11, -4, 3, 10]) g.fillRect(x, 21, 2, 13);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** A square sail, hanging from a yard at y1 to y0, half as wide as w1 at the head and w0 at the foot; it bellies forward. `part` cuts out its middle, for a device painted on it. */
function cloth(y0, w0, y1, w1, deep, part = 1, off = 0) {
  const n = 10, p = [], uv = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = j / n, U = u * part, V = 0.5 + (v - 0.5) * part, foot = 0.07 * (y1 - y0) * (1 - U * U) * (1 - V); p.push(U * lerp(w0, w1, V), lerp(y0, y1, V) + foot, -0.35 + off - deep * (1 - U * U * 0.85) * Math.sin(Math.PI * Math.pow(1 - V, 0.75) * 0.8)); uv.push(i / n, v); if (i < n && j < n) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const beam = (t) => Math.max(0.14, (t < 0.32 ? 4.95 * Math.pow(1 - (1 - t / 0.32) ** 2.2, 0.8) : 4.95) * (1 - 0.2 * ease((t - 0.72) / 0.28))), sheer = (t) => 4.35 + 1.7 * Math.max(0, 1 - t / 0.25) ** 2 + 2.6 * ease((t - 0.64) / 0.14), BOW = -16, LONG = 31, deckAt = (z) => sheer((z - BOW) / LONG) - 1.1;

export const PIRATES = {
  pirates() {
    const g = new THREE.Group(), ship = new THREE.Group(), flat = skin({ roughness: 0.85, flatShading: true }), s = new Shape(), rows = []; g.add(ship);
    for (let j = 0; j <= 46; j++) { const t = j / 46, B = beam(t), H = sheer(t), z = BOW + LONG * t, low = -2.6 + 3 * Math.max(0, 1 - t / 0.12) ** 1.5 + 2 * Math.max(0, (t - 0.85) / 0.15), rake = (y) => z - (t < 0.1 ? (y - 1) * 0.28 * (1 - t / 0.1) : 0) + (t > 0.95 ? (y - 2) * 0.12 * ((t - 0.95) / 0.05) : 0), side = [[0.93, H], [0.965, 3.62], [0.967, 3.56], [0.99, 2.06], [0.992, 2], [0.97, 0.6], [0.86, Math.max(low, -0.7)], [0.45, Math.max(low, -2)]]; const i = Math.max(0.05, B * 0.93 - 0.28);
      rows.push([...side.map(([k, y]) => [k * B, y, rake(y)]), [0, low, rake(low)], ...side.toReversed().map(([k, y]) => [-k * B, y, rake(y)]), [-i, H, rake(H)], [-i, H - 1.1, rake(H)], [i, H - 1.1, rake(H)], [i, H, rake(H)]]); }
    const end = rows.at(-1); rows.push(end.map(([, , z]) => [0, 3.2, z])); s.loft(rows, (q, j, k) => { const at = Math.round(k * 21), grain = 0.85 + 0.3 * Math.abs(Math.sin(q[2] * 2.7 + q[1] * 5)); return (at >= 18 ? [0.3, 0.22, 0.14] : q[1] < 3.6 && q[1] > 2.03 ? BAND : q[1] > 3.6 && q[1] < 3.64 ? DARK : q[1] > 4 ? WOOD.map((x) => x * 0.5) : DARK).map((x) => x * grain); });
    for (const z of [5.2, 14.2]) box(s, -3.9, 3.9, deckAt(z) + 1, deckAt(z) + 1.14, z - 0.1, z + 0.1, WOOD); box(s, -1.3, 1.3, 3.2, 3.75, -5, -2, WOOD); bar(s, [[0, 4.6, -14, 0.38], [0, 8.6, -26, 0.16]], WOOD, 8);
    for (const [z, r, top] of MASTS) bar(s, [[0, 2, z, r], [0, top * 0.55, z, r * 0.8], [0, top, z, r * 0.3]], WOOD, 9); for (const [z, , top] of MASTS) box(s, -1.3, 1.3, top * 0.53, top * 0.53 + 0.16, z - 1.1, z + 1, WOOD); ship.add(solid(s, flat));
    const lamp = new Shape(); for (let i = 0; i < 6; i++) box(lamp, -2.7 + i * 0.95, -2.1 + i * 0.95, 4.3, 5.2, 15.1, 15.5, [1.5, 0.75, 0.2]); for (const x of [-2.6, 0, 2.6]) box(lamp, x - 0.18, x + 0.18, 7.3, 7.9, 14.9, 15.25, [2, 1.1, 0.3]); const L = solid(lamp, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); ship.add(L);
    // yards and sails, which swing about the masts
    const black = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.042, 0.04, 0.042), roughness: 0.95, side: THREE.DoubleSide }), mark = new THREE.MeshStandardMaterial({ map: roger(false), transparent: true, alphaTest: 0.4, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), yards = [];
    MASTS.forEach(([z, , , hang], k) => { const y = new THREE.Group(), w = new Shape(); y.position.z = z; let foot = k === 2 ? null : [5.1 + k * 0.3, hang[0][1] * 0.92]; hang.forEach(([h, half]) => { bar(w, [[-half - 0.6, h, -0.5, 0.07], [0, h, -0.5, 0.2], [half + 0.6, h, -0.5, 0.07]], WOOD, 6); if (foot) { y.add(quiet(new THREE.Mesh(cloth(foot[0], foot[1], h - 0.15, half, 1.5), black))); if (k === 1 && h === hang[1][0]) for (const o of [-0.07, 0.07]) y.add(quiet(new THREE.Mesh(cloth(foot[0], foot[1] * 0.92, h - 0.15, half * 1.05, 1.5, 0.66, o), mark))); } foot = [h + 0.5, half * 0.96]; }); y.add(solid(w, flat)); ship.add(y); yards.push(y); });
    const aft = new THREE.Group(), sp = new Shape(); aft.position.z = 9.9; bar(sp, [[0, 8.4, 0, 0.16], [0, 8.8, 7.4, 0.1]], WOOD, 6); bar(sp, [[0, 13.2, 0, 0.14], [0, 16.6, 5.4, 0.08]], WOOD, 6); aft.add(solid(sp, flat)); const tri = (P) => { const t = new THREE.BufferGeometry(), v = P.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]; t.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); t.setIndex(v); t.computeVertexNormals(); return quiet(new THREE.Mesh(t, black)); }; aft.add(tri([[0, 8.6, 0.3], [0, 9, 7.1], [0, 16.3, 5.2], [0, 13, 0.3]])); ship.add(aft); ship.add(tri([[0, 8.4, -25], [0, 21, -9.6], [0.5, 7.2, -12]]), tri([[0, 7, -20.6], [0, 17, -9.6], [0.5, 6.4, -11]]));
    const p = []; for (const [z, , top] of MASTS) for (const sd of [-1, 1]) { const x = beam((z - BOW) / LONG) * 0.95 * sd, y = deckAt(z) + 1.1; for (let i = 0; i < 5; i++) p.push(x, y, z + 0.4 + i * 0.75, sd * 0.2, top * 0.54, z); p.push(x, y, z + 4.4, 0, top * 0.95, z); for (let i = 1; i < 9; i++) { const f = i / 10, a = (o) => [lerp(x, sd * 0.2, f), lerp(y, top * 0.54, f), lerp(z + 0.4 + o, z, f)]; p.push(...a(0), ...a(3)); } } p.push(0, 8.6, -26, 0, 24.5, -9, 0, 25, -9, 0, 17, 0.5, 0, 29, 0.5, 0, 13, -9, 0, 21.5, 9.5, 0, 16, 0.5); ship.add(lines(p, [0.03, 0.026, 0.022]));
    const gun = new Shape(); box(gun, -0.25, 0.08, -0.48, 0.48, -0.48, 0.48, [0.008, 0.007, 0.006]); box(gun, 0, 0.1, 0.5, 1.4, -0.46, 0.46, [0.28, 0.05, 0.04]); bar(gun, [[-0.3, -0.05, 0, 0.2], [0.7, 0, 0, 0.16], [0.84, 0, 0, 0.2]], IRON, 10); const guns = many(gun, flat, 14); ship.add(guns);
    const people = crowd(16, 'cutlass', flat); ship.add(people); const flag = quiet(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.9, 14, 1).translate(2.3, 0, 0), new THREE.MeshStandardMaterial({ map: roger(true), roughness: 0.95, side: THREE.DoubleSide }))); flag.position.set(0, 31.5, 0.5); ship.add(flag);
    const balls = quiet(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.5 }), 24)); g.add(balls); Object.assign(g.userData, { ship, yards, aft, guns, people, flag, balls, n: 0 }); return g;
  },
  skiffs() {
    const g = new THREE.Group(), flat = skin({ roughness: 0.6, flatShading: true }), list = []; const paint = [[0.5, 0.52, 0.5], [0.08, 0.2, 0.32], [0.34, 0.1, 0.07]];
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Group(), s = new Shape(), rows = []; for (let j = 0; j <= 18; j++) { const t = j / 18, B = Math.max(0.04, 0.92 * Math.pow(1 - (1 - Math.min(1, t / 0.5)) ** 2, 0.75)), H = 0.72 + 0.62 * (1 - t) ** 2.2, low = -0.28 + 0.75 * Math.max(0, 1 - t / 0.25) ** 2, z = -4.3 + 7.6 * t, k = Math.max(0.02, B - 0.07), f = Math.max(low + 0.1, 0.18); rows.push([[B, H, z], [B * 0.97, H - 0.12, z], [B * 0.86, 0.12 + low * 0.3, z], [0, low, z], [-B * 0.86, 0.12 + low * 0.3, z], [-B * 0.97, H - 0.12, z], [-B, H, z], [-k, H, z], [-k * 0.86, f, z], [k * 0.86, f, z], [k, H, z]]); }
      rows.push(rows.at(-1).map(([, , z]) => [0, 0.3, z])); s.loft(rows, (q, j, k) => (Math.round(k * 11) >= 7 ? [0.4, 0.42, 0.4] : q[1] > 0.55 ? [0.7, 0.7, 0.66] : paint[i])); for (const z of [-1.4, 0.6, 2]) box(s, -0.8, 0.8, 0.5, 0.56, z - 0.14, z + 0.14, WOOD); box(s, -0.24, 0.24, 0.75, 1.3, 3.25, 3.75, [0.05, 0.05, 0.06]); box(s, -0.08, 0.08, -0.5, 0.75, 3.4, 3.6, [0.12, 0.12, 0.13]); bar(s, [[0, 1, 3.3, 0.03], [0.1, 1.05, 2.6, 0.03]], IRON); for (const x of [-0.35, 0.3]) bar(s, [[x, 0.2, 1.1, 0.16], [x, 0.75, 1.1, 0.16]], [0.06, 0.12, 0.3], 8);
      o.add(solid(s, flat)); const who = crowd(5, 'rifle', flat); [[0, -2.6, 0.1], [-0.4, -1.1, 0.2], [0.42, -0.6, -0.15], [-0.35, 0.8, 0.3], [0.15, 2.4, 0]].forEach(([x, z, a], k) => who.userData.set(k, x, 0.2, z, a)); o.add(who); g.add(o); list.push({ o, who });
    }
    const shots = quiet(new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 3.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 0.9) }), 40)), line = lines(new Array(18).fill(0), [0.5, 0.45, 0.3]); line.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage); g.add(shots, line); Object.assign(g.userData, { list, shots, line }); return g;
  },
};
const MASTS = [[-9, 0.36, 26, [[11, 7.4], [18, 5.6], [23.4, 3.9]]], [0.5, 0.4, 30, [[12, 8.2], [20, 6.2], [26.6, 4.2]]], [9.5, 0.3, 22, [[12.4, 4.6], [17.6, 3.9], [20.8, 2.8]]]];
export const quiet = (m) => { m.frustumCulled = false; m.raycast = () => {}; return m; };
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _o = new THREE.Object3D();

/** Come up out of the haze, and go back into it. */
export function fade(g, on) { if (g.userData.on === on) return; g.userData.on = on; g.traverse((o) => { const m = o.material; if (!m) return; const was = m.userData.soft ??= m.transparent, t = was || on < 1; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = on; }); }
/** How the water lies under a boat `long` metres long: [height, pitch]. */
export function afloat(V, x, z, hd, long) { const s = Math.sin(hd * DEG) * long * 0.5, c = -Math.cos(hd * DEG) * long * 0.5, a = V.water(x + s, z + c), b = V.water(x - s, z - c); return [(a + b) / 2, Math.atan2(a - b, long)]; }

export function sailPirates(V, N, on, dt, ox, oz, stamps) {
  const g = V._get('pirates'), U = g.userData, S = U.ship, t = V.time, wx = V.app.wx, off = Math.sin((N.hd - wx.from) * DEG), [y, pitch] = afloat(V, N.x, N.z, N.hd, 24); fade(g, on); S.position.set(N.x - ox, y * 0.7, N.z - oz); S.rotation.set(pitch * 0.6 + 0.012 * Math.sin(t * 0.8), -N.hd * DEG, -off * 0.06 * N.v / 5 + 0.03 * Math.sin(t * 0.62), 'YXZ');
  for (const q of U.yards) q.rotation.y = -N.brace * DEG; U.aft.rotation.y = off * 0.45; if (U.n !== N.guns) { U.n = N.guns; let k = 0; for (const sd of [-1, 1]) for (let i = 0; i < N.guns; i++) { const p = gunAt(sd, i, N.guns); U.guns.setMatrixAt(k++, _m.makeRotationY(sd > 0 ? 0 : Math.PI).setPosition(p[0] + sd * 0.13, p[1], p[2])); } U.guns.count = k; U.guns.instanceMatrix.needsUpdate = true; }
  const to = Math.sign(-Math.cos(N.hd * DEG) * (ox - N.x) * -1 + Math.sin(N.hd * DEG) * (oz - N.z)) || 1; for (let i = 0; i < 16; i++) { const z = -10 + i * 1.5, side = i % 4 ? to : -to; U.people.userData.set(i, side * (beam((z - BOW) / LONG) * 0.93 - 0.75), deckAt(z) + 0.07 * Math.abs(Math.sin(t * 5 + i * 1.7)), z, -side * 1.4 + 0.3 * Math.sin(i * 3)); }
  const w = V.wind, P = U.flag.geometry.attributes.position; U.flag.rotation.y = Math.atan2(-w[2], w[0]) + N.hd * DEG; for (let i = 0; i < P.count; i++) P.setZ(i, 0.28 * Math.sin(P.getX(i) * 1.9 - t * 7) * Math.min(1, P.getX(i) / 2)); P.needsUpdate = true;
  U.balls.count = Math.min(24, N.balls.length); N.balls.slice(0, 24).forEach((q, i) => U.balls.setMatrixAt(i, _m.makeTranslation(q.x - ox, q.y, q.z - oz))); U.balls.instanceMatrix.needsUpdate = true;
  const C = wx.carried, f = N.hd * DEG, sx = Math.sin(f), cz = -Math.cos(f), k = clamp(N.v / 5, 0, 1) * on * dt * 60; for (const e of [-1, 1]) for (const [a, b, r, s] of [[15, 1.2, 2.2, 0.12], [2, 5.2, 2, 0.05], [-16, 2, 3.6, 0.09]]) stamps.push([N.x + sx * a - cz * b * e - C[0], N.z + cz * a + sx * b * e - C[1], r, s * k]); if (Math.random() < dt * 12 * N.v / 5 * on) V._spray(N.x + sx * 16, N.z + cz * 16, y, V.small ? 4 : 12, 1.4, 3, 0.6, ox, oz, 0.7);
}

export function runSkiffs(V, N, on, dt, ox, oz, stamps, b) {
  const g = V._get('skiffs'), U = g.userData, C = V.app.wx.carried, L = U.line.geometry.attributes.position, half = b.spec.mono ? b.hull.half : b.spec.hull.c + b.hull.bMax; fade(g, on);
  U.list.forEach(({ o }, i) => {
    const q = N.list[i]; o.visible = !!q; L.setXYZ(i * 2, 0, -90, 0); L.setXYZ(i * 2 + 1, 0, -90, 0); if (!q) return; const [y, pitch] = afloat(V, q.x, q.z, q.hd, 5), plane = ease((q.v - 3) / 6); o.position.set(q.x - ox, y + 0.16 * plane, q.z - oz); o.rotation.set(pitch + 0.085 * plane + 0.02 * Math.sin(V.time * 6 + i * 2) * plane, -q.hd * DEG, 0.03 * Math.sin(V.time * 2.3 + i), 'YXZ');
    const sx = Math.sin(q.hd * DEG), cz = -Math.cos(q.hd * DEG), k = clamp(q.v / 9, 0, 1) * on * dt * 60; stamps.push([q.x - sx * 3.6 - C[0], q.z - cz * 3.6 - C[1], 1.1, 0.4 * k]); for (const e of [-1, 1]) stamps.push([q.x - sx * 1 - cz * e - C[0], q.z - cz * 1 + sx * e - C[1], 0.7, 0.14 * k]); if (Math.random() < dt * 22 * clamp(q.v / 9, 0, 1) * on) V._spray(q.x + sx, q.z + cz, y, V.small ? 2 : 6, 0.9, 2.2, 0.35, ox, oz, 1.2);
    if (q.held >= 1) { const r = b.toBody(q.x - b.p[0], 0, q.z - b.p[2]), e = b.toWorld(Math.sign(r[0]) * half * 0.97, b.spec.hull.deck + 0.1 - b.spec.kg, r[2] - 0.6); L.setXYZ(i * 2, q.x + sx * 2.4 - ox, y + 1.1, q.z + cz * 2.4 - oz); L.setXYZ(i * 2 + 1, b.p[0] + e[0] - ox, b.p[1] + e[1], b.p[2] + e[2] - oz); }
  }); L.needsUpdate = true;
  U.shots.count = Math.min(40, N.shots.length); N.shots.slice(0, 40).forEach((q, i) => { const f = q.t / q.T; _o.position.set(lerp(q.x, q.x1, f) - ox, lerp(q.y, q.y1, f), lerp(q.z, q.z1, f) - oz); _v.set(q.x1 - ox, q.y1, q.z1 - oz); _o.lookAt(_v); _o.updateMatrix(); U.shots.setMatrixAt(i, _o.matrix); }); U.shots.instanceMatrix.needsUpdate = true;
}

/** A gun going off: smoke that rolls away downwind, and a flash. */
export function muzzle(V, e, big) {
  const S = V.smoke; if (!S) return; S.puff(e.x + e.dx, e.y, e.z + e.dz, e.dx * 6, 0, e.dz * 6, big ? 1 : 0.16, big ? 2.6 : 0.4, big ? 0.16 : 0.07, [7, 3.4, 1, 0.95], 0.1);
  for (let i = 0; i < (big ? (V.small ? 4 : 9) : 1); i++) { const v = big ? 4 + i * 2.6 : 3; S.puff(e.x + e.dx * (1 + i * 0.3), e.y, e.z + e.dz * (1 + i * 0.3), e.dx * v + rnd(1), 0.4 + rnd(0.5), e.dz * v + rnd(1), big ? 0.7 : 0.12, big ? 4 + 4 * Math.random() : 0.7, big ? 5 + 4 * Math.random() : 0.8, [0.86, 0.86, 0.84, big ? 0.6 : 0.4], big ? 1.1 : 0.8); }
}
