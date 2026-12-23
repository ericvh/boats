// Parts that can be added to any boat (boats/custom.js): a bimini, a sprayhood, a stern arch with solar panels, a flag, fenders,
// paddleboards and a mainsheet led forward along the boom and back to both sides of the cabin top. Each is fitted to the boat it goes on: her cockpit from her places, and the height of her decks and the line
// of her rail by looking down on the model. What the visitor sets takes the place of what was worked out.
//
// They are looks only. Nothing here is walked on, weighed or blown on, and the simulator's sheets do not know of them.
// What hangs from the boom goes with it: swing().

import * as THREE from 'three';
import { Kit, clamp, lerp } from './kit.js';
import { decalArt, DECALS } from './sail/look.js';
import { logoOf, loadLogos } from './sail/logos.js';
import { sheetingOf } from './sail/sheeting.js';
import { LIKE } from './sail/specs.js';

const _o = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3();

/** What the parts are fitted to. Measured once for each model, before anything is added. */
function measure(model) {
  const S = model.sailing || null, L = model.spec.loa, half = model.spec.beam / 2, ray = new THREE.Raycaster(), solid = [], inv = new THREE.Matrix4();
  model.group.updateMatrixWorld(true); inv.copy(model.group.matrixWorld);
  model.group.traverse((m) => { if (m.isMesh && m !== model.navMesh && m.name !== 'sea-mask' && m.name !== 'topside-paint' && !m.material.transparent && !/sail|rope|line|net|trampoline|flag/.test(m.material.name)) solid.push(m); });
  const shown = solid.filter((m) => { for (let p = m; p && p !== model.group; p = p.parent) if (!p.visible) return false; return true; });
  const cast = (o, d, far) => { ray.set(o.applyMatrix4(inv), SIDE.copy(d).transformDirection(inv)); ray.far = far; const h = ray.intersectObjects(shown, false)[0]; return h && model.group.worldToLocal(h.point.clone()); };
  /** The top of what stands at t, s below the height `from`, or null over the water. */
  const top = (t, s, from) => cast(_o.set(t, from, -s), DOWN, from + 1)?.y ?? null;
  const place = (...ids) => ids.map((id) => model.places.find((p) => p.id === id)).find(Boolean), pit = place('cockpit', 'helm') || { t: 0, y: 0.5, s: L * 0.2 };
  const sole = pit.y ?? 0.5, deck = S?.hull.deck ?? sole + 0.5, M = S?.main;
  const boom = (s) => (M ? lerp(M.clew[0], M.neck[0], clamp((s - M.clew[1]) / Math.max(0.1, M.neck[1] - M.clew[1]), 0, 1)) : Infinity);
  /** How far out the deck's edge is at s: the furthest place with something deck-high under it. */
  const rail = (s) => { for (let t = half; t > 0.15; t -= 0.05) { const y = top(t, s, deck + 0.6); if (y != null && y > deck - 0.45) return t; } return half * 0.8; };
  /** How far out her deck goes from the middle without a break: on a trimaran, the edge of the main hull. */
  const mid = (s) => { let t = 0.15; for (; t < half; t += 0.05) { const y = top(t, s, deck + 0.6); if (y == null || y < deck - 0.45) break; } return Math.max(t, 0.5); };
  const across = S?.hull.amas ? mid : rail;
  /** Where the topsides are at height y, looking in from outside. */
  const side = (sd, y, s) => { const p = cast(_o.set(sd * (half + 1), y, -s), new THREE.Vector3(-sd, 0, 0), half + 1); return p ? Math.abs(p.x) : null; };
  /** The underside of the boom at s, with the boom amidships. */
  const under = (s) => {
    const g = model.parts?.boom?.group, y = boom(s), was = g && [g.position.clone(), g.rotation.y]; if (g) { g.position.set(0, 0, 0); g.rotation.y = 0; g.updateMatrixWorld(true); }
    const hit = cast(_o.set(0.02, y - 0.4, -s), UP, 0.6)?.y; if (g) { g.position.copy(was[0]); g.rotation.y = was[1]; g.updateMatrixWorld(true); } return hit ?? y - 0.06;
  };
  let stern = 0; for (let s = -0.6; s < L * 0.2; s += 0.1) if ([0, half * 0.4, half * 0.7, half * 0.85].some((t) => (top(t, s, deck + 0.4) ?? -1) > deck - 0.5)) { stern = s; break; }
  /** Where a flagstaff can stand: as far aft and to port as there is deck under it. */
  const staff = (() => { for (let s = stern + 0.12; s < stern + 1.5; s += 0.2) for (let f = 0.72; f >= 0; f -= 0.12) { const t = -rail(stern + 0.3) * f, y = top(t, s, deck + 0.9); if (y != null && y > deck - 0.6) return [t, s, y]; } return [0, stern + 0.12, deck]; })();
  /** Where a flag can stand at the bow: as far forward as there is deck on the middle line, or on one bow of a catamaran. */
  const prow = (() => { for (const t of [0, half * 0.8, half * 0.7]) for (let s = L; s > L * 0.8; s -= 0.1) { const y = top(t, s, deck + 0.9); if (y != null && y > deck - 0.3) return [t, s - 0.1, y]; } return [0, L * 0.95, deck]; })();
  return { under, hang: M && { block: 0.95, drop: 0.1, ...sheetingOf(model.id, S, LIKE).main }, foot: M?.clew[1], mono: !!S?.mono, prow, head: M?.head ?? [L * 1.2, L * 0.55], across, staff, L, half, sole, deck, pit, boom, rail, side, top, stern, mast: M?.pivot ?? M?.neck[1] ?? L * 0.5, way: place('companionway'), boomEnd: M ? M.clew[1] : Infinity };
}

/** What a part is set to when the visitor has not said: { bimini: { s, len, wide, high }, ... }, fitted to the boat. */
export function fitExtras(model) {
  if (model._fits) return model._fits; const B = (model._bones ||= measure(model)), k = clamp(B.L / 12, 0.45, 1.25), r2 = (v) => Math.round(v * 20) / 20;
  const s = clamp(B.pit.s, B.stern + 0.6, B.L * 0.4), len = clamp(B.L * 0.16, 0.9, 2.6), wide = clamp(B.across(s) * 1.75, 0.8, 4.2), head = Math.max(1.4, Math.min(2.05, B.boom(s) - B.sole - 0.18));
  const hs = B.way ? Math.min(B.way.s + 0.25, B.mast - 0.9) : Math.min(s + 1.6 * k, B.mast - 0.8), low = B.top(0, hs, B.deck + 2.2) ?? B.deck;
  return (model._fits = {
    bimini: { s: r2(s), len: r2(len), wide: r2(wide), high: r2(head), n: 0 },
    hood: { s: r2(hs), len: r2(clamp(1.35 * k, 0.6, 1.6)), wide: r2(clamp(B.across(hs) * 1.25, 0.7, 2.6)), high: r2(clamp(Math.min(1.1 * k, B.boom(hs) - low - 0.12), 0.45, 1.3)) },
    arch: { s: r2(B.stern + 0.45), wide: r2(Math.min(5.6, B.across(B.stern + 0.5) * 1.8)), high: r2(clamp(2.1 * k, 0.9, 2.3)), n: B.half > 3 ? 4 : B.L > 9 ? 2 : 1 },
    flag: { size: r2(clamp(B.L * 0.075, 0.35, 1.2)), design: 'plain' },
    burgee: { size: r2(clamp(B.L * 0.055, 0.3, 0.9)), high: r2((B.head[0] - B.deck) * 0.36) },
    fenders: { n: B.L > 10 ? 4 : B.L > 6 ? 3 : 2, size: r2(clamp(B.L * 0.055, 0.35, 0.8)) },
    get german() { return (B.lead ||= leadOf(B)); },
    boards: { s: r2(Math.min(B.mast + B.L * 0.12, B.L * 0.72)), n: 1 },
  });
}

/**
 * Where a sheet can run aft from the mast over the cabin top: { s: where it ends, just short of the cabin top's after edge,
 * wide: how far apart the two sides are }. Of the lanes that stay on the cabin top, the one with the least in its way.
 */
function leadOf(B) {
  const s0 = B.mast - 0.15, y0 = B.top(0.2, s0, B.deck + 1.6) ?? B.deck, way = B.way?.s ?? B.pit.s + 0.5, step = Math.max(0.12, B.L / 70), gap = Math.max(0.05, B.half / 28), lanes = []; let best = null;
  for (let t = Math.min(0.3, B.half * 0.25) - gap; t < B.half * 0.8 + gap; t += gap) {
    const run = []; for (let s = s0; s > Math.max(way - 1, B.stern); s -= step) { const y = B.top(t, s, y0 + 0.35), last = run.at(-1) ?? y0; if (y == null || y < last - 0.16 || y < y0 - 0.25) break; run.push(y); }
    lanes.push({ t, run, end: s0 - step * (run.length - 1) });
  }
  lanes.forEach(({ t, run, end }, i) => {
    if (!i || i === lanes.length - 1 || !run.length || end > way + 0.9) return; const n = Math.max(1, run.length - 1), a = run[0], b = run.at(-1);
    const over = Math.max(...run.map((y, j) => y - lerp(a, b, j / n))), rough = run.reduce((m, y, j) => m + (j ? Math.abs(y - run[j - 1]) : 0), 0) - Math.abs(a - b);
    const ridge = Math.max(...run.map((y, j) => y - Math.min(lanes[i - 1].run[j] ?? y, lanes[i + 1].run[j] ?? y)));      // along the top of a rail or a hatch's edge, or close beside one
    const cost = over * 3 + rough + ridge * 5 + Math.max(0, end - way - 0.3) - t * 0.02; if (!best || cost < best.cost) best = { cost, t, end };
  });
  const r2 = (v) => Math.round(v * 20) / 20; return best ? { s: r2(best.end + 0.1), wide: r2(best.t * 2) } : { s: r2(way + 0.3), wide: r2(B.half * 0.8) };
}

/** Can she take this part? A sprayhood goes over a companionway, or on an open boat; not on a house with doors aft. A mainsheet led to both sides wants one hull with a cabin. */
export function takes(model, id) { const B = (model._bones ||= measure(model)); if (id === 'german') return B.mono && !!B.way && !!B.hang && B.L > 6; return id !== 'hood' || !!B.way || B.L < 7; }

/** The after end of her deck: the first place with deck on both sides, so not an engine or a rudder hung on the stern. */
function transomOf(B) { for (let s = B.stern; s < B.stern + 1.5; s += 0.05) if ([0.45, 0.8].some((f) => [-1, 1].every((sd) => (B.top(sd * f * B.half, s, B.deck + 0.4) ?? -9) > B.deck - 0.5))) return s; return B.stern; }

/** A bimini as it is set, but reaching aft to the stern, its forward edge where it was. */
export function toStern(model, set) { const B = (model._bones ||= measure(model)), e = { ...fitExtras(model).bimini, ...set }, r = (v) => Math.round(v * 100) / 100, fwd = e.s + e.len / 2, aft = transomOf(B) + 0.02; return { s: r((fwd + aft) / 2), len: r(Math.max(0.6, fwd - aft)) }; }

/** Things worth knowing about a part as it is set, in words, or ''. */
export function noteExtra(model, id, set) {
  const B = model._bones ||= measure(model), e = { ...fitExtras(model)[id], ...set };
  if (id === 'bimini' && B.sole + e.high > Math.min(B.boom(e.s - e.len / 2), B.boom(e.s + e.len / 2)) - 0.05 && e.s - e.len / 2 < B.mast) return 'The boom passes through it at this height.';
  if (id === 'arch' && B.deck + e.high > B.boom(e.s) - 0.05 && e.s + 0.3 > B.boomEnd) return 'The boom meets it here. Move it aft or make it lower.';
  return '';
}

/** Build the parts asked for on a model. Returns { group, dispose() } or null if there are none. */
export function buildExtras(model, M, extras) {
  const ids = Object.keys(extras); if (!ids.length) return null;
  const B = (model._bones ||= measure(model)), fits = fitExtras(model), K = new Kit(), aloft = new Kit(), legs = [], made = [], split = Kit.split;
  const mat = (name, color, p = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, ...p }); m.name = `extra-${name}`; made.push(m); return m; };
  for (const id of ids) MAKE[id]?.(K, M, B, { ...fits[id], ...extras[id] }, (name, or, p) => mat(name, extras[id][name === 'second' ? 'color2' : 'color'] || or, p), made, aloft, legs);
  if (!K.bins.size) { for (const m of made) m.dispose(); return null; }
  const build = (kit) => { Kit.split = false; let out; try { out = kit.build(); } finally { Kit.split = split; } out.navMesh.removeFromParent(); out.navMesh.geometry.dispose(); out.navMesh.material.dispose(); return out.group; };
  const group = build(K), boom = aloft.bins.size ? build(aloft) : null; group.name = 'extras'; if (boom) group.add(boom, ...legs.map((l) => l.mesh)); group.traverse((m) => { m.userData.extra = true; });
  /** Turn what hangs from the boom with it, by `a` radians about the mast; gone: the mast is down. */
  const swing = (a, gone = false) => {
    if (!boom) return; boom.visible = !gone; boom.rotation.y = a; boom.position.set(0, 0, B.mast).applyAxisAngle(UP, a).add(_o.set(0, 0, -B.mast));
    for (const l of legs) { l.mesh.visible = !gone; const p = new THREE.Vector3(...l.from).applyAxisAngle(UP, a).add(boom.position), q = new THREE.Vector3(...l.to).sub(p); l.mesh.scale.y = q.length(); l.mesh.position.copy(p).addScaledVector(q, 0.5); l.mesh.quaternion.setFromUnitVectors(UP, q.normalize()); }
  };
  swing(0);
  return { group, swing, sheet: legs[0]?.mesh.material, dispose() { group.traverse((m) => m.geometry?.dispose()); for (const m of made) { m.map?.dispose(); m.dispose(); } } };
}

/** A canopy stretched over hoops: across from -w to w, camber c up the middle, between stations s0 and s1, sagging between hoops. y(s) is the height at its edge. */
function canopy(K, m, w, s0, s1, y, c, hoops) {
  const P = [], n = 24, k = 18;
  for (let i = 0; i <= n; i++) { const f = i / n, s = lerp(s0, s1, f), sag = 0.035 * Math.abs(Math.sin(Math.PI * f * (hoops - 1))) * (s1 - s0) / hoops; P.push(Array.from({ length: k + 1 }, (_, j) => { const u = (j / k) * 2 - 1; return new THREE.Vector3(u * w, y(s) + c * (1 - Math.abs(u) ** 2.6) - sag * (1 - u * u), -s); })); }
  K.grid(P, m, { face: [0, 1, 0] });
  for (const e of [P[0], P[n], P.map((r) => r[0]), P.map((r) => r[k])]) { const Q = e.map((v) => [v.x, v.y - 0.03, -v.z]); K.band(e.map((v) => [v.x, v.y, -v.z]), Q, m); }      // the hem
}

const hoop = (K, m, r, feet, w, y, s, c) => {      // a bent tube from foot to foot over the top
  const pts = [[-feet[0], feet[1], feet[2]]], n = 12; for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1; pts.push([u * w, y + c * (1 - Math.abs(u) ** 2.6) - r, s]); } pts.push([feet[0], feet[3] ?? feet[1], feet[2]]); K.pipe(pts, r, m);
  for (const [t, h] of [[-feet[0], feet[1]], [feet[0], feet[3] ?? feet[1]]]) K.rod([t, h - 0.02, feet[2]], [t, h + 0.05, feet[2]], r * 1.7, m);
};

/** A turned fitting standing on p: [radius, height] from the bottom up. */
const turn = (K, m, [t, y, s], prof) => { const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 18); g.translate(t, y, -s); K.add(g, m); };
/** A block on edge, its sheave turning fore and aft, or lying flat to turn a rope across the deck. */
const sheave = (K, M, [t, y, s], r, flat) => { for (const [m, k, w] of [[M.black, 1, 0.34], [M.alu, 0.72, 0.5]]) { const g = new THREE.CylinderGeometry(r * k, r * k, r * w * 1.6, 14); if (!flat) g.rotateZ(Math.PI / 2); g.translate(t, y, -s); K.add(g, m); } };
/** A rope pulled tight over whatever stands between two points of the deck: its corners, lifted by r. */
function taut(B, [t0, y0, s0], [t1, y1, s1], r) {
  const n = 28, P = []; for (let i = 0; i <= n; i++) { const f = i / n, t = lerp(t0, t1, f), s = lerp(s0, s1, f), y = lerp(y0, y1, f); P.push([t, i % n ? Math.max(y - 9, (B.top(t, s, Math.max(y0, y1) + 0.3) ?? -9) + r * 1.5) : y, s, f]); }
  const H = []; for (const p of P) { while (H.length > 1) { const [a, b] = H.slice(-2); if ((b[1] - a[1]) * (p[3] - a[3]) <= (p[1] - a[1]) * (b[3] - a[3])) H.pop(); else break; } H.push(p); } return H.map((p) => p.slice(0, 3));
}

const MAKE = {
  german(K, M, B, e, color, made, aloft, legs) {
    // One rope, both ends of it: from the block on the boom forward under the boom, down to the foot of the mast, out to each side
    // and aft over the cabin top to a clutch and a winch, so that it can be trimmed from whichever side is to windward.
    const line = color('color', '#e6e4dc', { side: THREE.FrontSide }), k = clamp(B.L / 9, 0.85, 1.6), r = B.L < 10 ? 0.005 : 0.007, E = B.mast - B.foot, sb = B.mast - B.hang.block * E, s1 = B.mast - 0.24 * k, w = Math.min(e.wide / 2, B.half), aft = Math.min(e.s, B.mast - 1);
    const yf = B.under(s1), ya = Math.min(B.under(Math.max(sb, B.foot + 0.12) + 0.1), B.boom(sb)), mast = B.mast - 0.14 * k, at = (t, s) => B.top(t, s, B.deck + 1.6) ?? B.deck;
    // where the rope turns aft: abreast of the mast, as far out as the winch or a little less, on a level spot clear of any handrail
    const clear = (sd, s) => { let best = null; for (let f = 1; f > 0.55; f -= 0.06) { const t = sd * w * f, y = at(t, s), off = Math.max(...[-0.06, 0.06].map((d) => Math.abs(at(t + d * k, s) - y))) + (1 - f) * 0.03; if (!best || off < best.off - 1e-4) best = { off, p: [t, y, s] }; } return best.p; };
    for (const sd of [-1, 1]) {
      const t = sd * 0.042 * k, f = [t, yf - 0.03 * k, s1];
      aloft.pipe([[sd * 0.012, B.boom(sb) - B.hang.drop, sb], [t, ya - 0.022 * k, sb + 0.14 * k], f], r, line); sheave(aloft, M, [t, f[1] + 0.02 * k, s1], 0.027 * k); aloft.rod([t, f[1] + 0.02 * k, s1], [t * 0.7, yf + 0.03 * k, s1], 0.006 * k, M.steel);
      for (const q of [0.36, 0.7]) { const s = lerp(sb, s1, q), y = lerp(ya, yf, q); aloft.box(t - 0.009 * k, t + 0.009 * k, s - 0.012 * k, s + 0.012 * k, y - 0.03 * k, y + 0.004, M.black); }      // eyes that hold it up to the boom
      const p = [sd * 0.1 * k, at(sd * 0.1 * k, mast), mast], o = clear(sd, mast - 0.06), end = at(sd * w, aft), c = [sd * w, end, aft + 0.24 * k];
      c[1] = at(c[0], c[2]); const up = 0.03 * k;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), line); leg.castShadow = true; leg.frustumCulled = false; legs.push({ mesh: leg, from: [t, f[1], -s1], to: [p[0], p[1] + up, -mast] });
      sheave(K, M, [p[0], p[1] + up, mast], 0.027 * k); K.rod([p[0], p[1], mast], [p[0], p[1] + 0.01, mast], 0.022 * k, M.steel);
      sheave(K, M, [o[0] - sd * 0.02 * k, o[1] + 0.024 * k, o[2]], 0.03 * k, true); K.rod(o, [o[0], o[1] + 0.012 * k, o[2]], 0.034 * k, M.steel);
      K.pipe(taut(B, [p[0], p[1] + 0.02 * k, mast], [o[0], o[1] + 0.024 * k, o[2]], r), r, line); K.pipe(taut(B, [o[0], o[1] + 0.024 * k, o[2]], [c[0], c[1] + 0.028 * k, c[2]], r), r, line);
      // the clutch, and the winch behind it
      K.box(c[0] - 0.016 * k, c[0] + 0.016 * k, c[2] - 0.05 * k, c[2] + 0.05 * k, c[1] - 0.012, c[1] + 0.045 * k, M.black); K.box(c[0] - 0.011 * k, c[0] + 0.011 * k, c[2] - 0.045 * k, c[2] + 0.055 * k, c[1] + 0.047 * k, c[1] + 0.056 * k, M.alu);
      const h = [sd * w, end - 0.004, aft], q = 0.95 * k; turn(K, M.steel, h, [[0.058, -0.02], [0.058, 0.006], [0.046, 0.014], [0.037, 0.022], [0.0325, 0.036], [0.033, 0.06], [0.039, 0.074], [0.043, 0.078], [0.043, 0.088], [0.036, 0.094], [0.018, 0.095], [0.012, 0.09], [0.0005, 0.09]].map(([a, b]) => [a * q, b * q]));
      const R = 0.036 * q + r, x = sd * -1; K.rod([c[0], c[1] + 0.028 * k, c[2] - 0.05 * k], [h[0] + x * R, h[1] + 0.034 * q, h[2]], r, line);
      const turns = Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * Math.PI * 5; return [h[0] + x * R * Math.cos(a), h[1] + 0.034 * q + (i / 40) * 0.024 * q, h[2] - R * Math.sin(a)]; }); K.pipe(turns, r, line);
      // its tail lies coiled beside the winch, or hangs in a coil from the after edge of the cabin top if there is no room
      const level = (tc, sc, y) => Math.max(...[-0.08, 0, 0.08].flatMap((a) => [-0.1, 0.1].map((b) => Math.abs((B.top(tc + a * k, sc + b * k, y + 0.4) ?? -9) - y))));
      const coil = (tc, sc, y) => { const P = Array.from({ length: 85 }, (_, i) => { const a = (i / 84) * Math.PI * 7, q = (0.055 + 0.006 * (a / Math.PI)) * k; return [tc + q * Math.cos(a), y + 2 * r, sc + q * 1.25 * Math.sin(a)]; }); K.pipe(P, r, line); return P.at(-1); };
      const from = turns.at(-1), cs = aft + 0.12 * k, tc = [w - 0.17 * k, w + 0.17 * k].map((t) => sd * t).find((t) => level(t, cs, end) < 0.035);
      if (tc != null) { K.pipe([from, [lerp(h[0], tc, 0.5), h[1] + 0.03 * q, lerp(aft, cs, 0.5)], coil(tc, cs, end)], r, line); continue; }
      // how far aft the face stands at each height, from the edge down
      const face = [[end, aft - 0.06 * k]]; for (let s = aft - 0.075 * k; s > aft - 0.8; s -= 0.02) { const y = B.top(h[0], s, end + 0.1); if (y == null || y < end - 0.4 * k) break; if (y < face.at(-1)[0]) face.push([y, s]); }
      const out = (y) => { const i = face.findIndex(([v]) => v <= y), [a, b] = i < 1 ? [face.at(i), face.at(i)] : [face[i - 1], face[i]]; return lerp(a[1], b[1], a[0] === b[0] ? 0 : (a[0] - y) / (a[0] - b[0])) - 0.02; }, brink = face.filter(([y]) => y > end - 0.05).at(-1), mid = end - 0.17 * k, low = face.at(-1)[0] < end - 0.28 * k;
      const loops = Array.from({ length: 81 }, (_, i) => { const a = Math.PI * (0.5 + i / 8), q = 1 + 0.05 * Math.sin(i * 0.7), y = mid + 0.1 * k * q * Math.sin(a); return [h[0] + 0.038 * k * q * Math.cos(a), y, (low ? out(y) : face.at(-1)[1] - 0.03) - (i % 16) * 0.0008]; });
      K.pipe([from, [h[0], brink[0] + 2 * r, brink[1] - 0.014], ...loops], r, line);
    }
  },
  bimini(K, M, B, e, color) {
    const w = e.wide / 2, s0 = e.s - e.len / 2, s1 = e.s + e.len / 2, y = B.sole + e.high - 0.1, r = B.L > 10 ? 0.016 : 0.0125, c = Math.min(0.16, e.wide * 0.07), n = e.len > 1.9 ? 3 : 2;
    canopy(K, color('color', '#1d2c46'), w, s0, s1, () => y, c, n);
    const foot = (sd) => { let t = Math.min(w, B.rail(e.s)); const h = B.top(sd * t, e.s, y - 0.4); return [t, h ?? B.deck]; }, [t, hP] = foot(-1), [, hS] = foot(1);
    for (let i = 0; i < n; i++) { const s = lerp(s0 + 0.03, s1 - 0.03, i / (n - 1)); hoop(K, M.steel, r, [t, hP, e.s + (i / (n - 1) - 0.5) * 0.24, hS], w, y, s, c); }
    for (const sd of [-1, 1]) for (const s of [s0, s1]) { const at = [sd * Math.min(w, B.rail(s)), 0, s + Math.sign(s - e.s) * 0.35]; at[1] = B.top(at[0], at[2], y - 0.4); if (s === s0 && at[2] < transomOf(B)) { at[2] = Math.max(s0, transomOf(B)) + 0.1; at[0] = sd * Math.min(w, B.rail(at[2])); at[1] = B.top(at[0], at[2], y - 0.4); } if (at[1] != null && at[1] > B.sole - 0.2) K.rod([sd * w, y, s], at, 0.006, M.black); }      // straps to the deck, or straight down when there is none further aft
    // solar panels side by side on top, each leaning with the canopy under it
    const top = (t) => y + c * (1 - Math.abs(t / w) ** 2.6), each = Math.min(1.15, (e.wide * 0.94) / Math.max(1, e.n)), a = each / 2 - 0.02, dp = Math.min(each * 1.7, e.len - 0.16), up = r + 0.02, sc = Math.min(e.s, Math.max(s0 + 0.08 + dp / 2, B.boomEnd - 0.05 - dp / 2));      // clear of the boom's end if there is room
    for (let i = 0; i < e.n; i++) {
      const t = (i - (e.n - 1) / 2) * each, h0 = top(t - a), h1 = top(t + a), lean = Math.atan2(h1 - h0, 2 * a), mid = Math.max((h0 + h1) / 2, top(t)) + up;
      for (const [m, x, z, lo, hi] of [[M.alu, a, dp / 2, 0, 0.025], [M.solar, a - 0.015, dp / 2 - 0.015, 0.025, 0.028]]) { const g = new THREE.BoxGeometry(2 * x, hi - lo, 2 * z); g.translate(0, (lo + hi) / 2, 0); g.rotateZ(lean); g.translate(t, mid, -sc); K.add(g, m); }
      for (const q of [-0.4, 0.4]) for (const x of [-0.8, 0.8]) { const tt = t + x * a; K.rod([tt, top(tt) - 0.01, sc + q * dp], [tt, mid + x * a * Math.tan(lean) + 0.004, sc + q * dp], 0.012, M.black); }
    }
  },
  hood(K, M, B, e, color) {
    // three hoops fanned out from one pivot each side: the last one upright, aft; a clear window across the front
    const w = e.wide / 2, base = B.top(0, e.s, B.deck + 2.2) ?? B.deck, yb = (sd, s) => B.top(sd * w, s, base + 0.3) ?? base - 0.1, m = color('color', '#1d2c46'), aft = e.s - e.len * 0.55, fwd = e.s + e.len * 0.45, foot = Math.max(B.top(0, fwd, base + 0.6) ?? base, base - 0.4), P = [], rows = 14, cols = 20;
    const low = Math.min(yb(-1, aft), yb(1, aft), foot);
    for (let i = 0; i <= rows; i++) { const f = i / rows, a = f * Math.PI * 0.5, s = lerp(aft, fwd, f < 0.45 ? (f / 0.45) * 0.55 : 0.55 + ((f - 0.45) / 0.55) * 0.45), y = f < 0.45 ? base + e.high * (1 - 0.06 * (1 - f / 0.45)) : lerp(foot, base + e.high, Math.cos(((f - 0.45) / 0.55) * Math.PI * 0.5) ** 0.8); void a;
      P.push(Array.from({ length: cols + 1 }, (_, j) => { const u = (j / cols) * 2 - 1, q = Math.abs(u), side = Math.max(0, (q - 0.8) / 0.2), edge = Math.min(y, low); return new THREE.Vector3(Math.sign(u) * w * Math.min(1, q / 0.8) * (1 - 0.05 * (1 - side)), lerp(y - (y - low) * 0.1 * q * q, edge, side ** 1.5), -s); })); }
    const pane = (i, j) => i > rows * 0.5 && i < rows - 1 && ((j > 3 && j < cols / 2 - 1) || (j > cols / 2 && j < cols - 4));
    K.grid(P, m, { face: [0, 1, 0], only: (i, j) => !pane(i, j) }); K.grid(P, M.glass, { face: [0, 1, 0], only: pane });
    const r = B.L > 10 ? 0.014 : 0.011; for (const i of [0, Math.round(rows * 0.45)]) K.pipe(P[i].map((v) => [v.x * 0.985, v.y - r * 1.2, -v.z]), r, M.steel);
    K.pipe(P[0].filter((_, j) => j > 4 && j < cols - 4).map((v) => [v.x, v.y - 0.01, -v.z - 0.03]), r * 1.3, M.black);      // the grab rail
  },
  arch(K, M, B, e, color) {
    const m = color('color', '#d4d8db', { metalness: 0.9, roughness: 0.25 }), w = e.wide / 2, r = B.L > 10 ? 0.024 : 0.016, t = Math.min(w, B.rail(e.s)), base = (sd, s) => B.top(sd * t, s, B.deck + 0.8) ?? B.deck, y = Math.max(base(-1, e.s), base(1, e.s)) + e.high, d = B.L > 10 ? 0.5 : 0.34;
    for (const s of [e.s - d / 2, e.s + d / 2]) { const top = [-1, 1].map((sd) => [sd * w * 0.94, y - 0.14, s - d * 0.3]); for (const [i, sd] of [[0, -1], [1, 1]]) { K.pipe([[sd * t, base(sd, s), s], [sd * w, lerp(base(sd, s), y, 0.55), s - d * 0.15], top[i], [sd * w * 0.86, y, s - d * 0.32]], r, m); K.rod([sd * t, base(sd, s) - 0.02, s], [sd * t, base(sd, s) + 0.015, s], r * 2.2, m); } K.rod([-w * 0.86, y, s - d * 0.32], [w * 0.86, y, s - d * 0.32], r, m); }
    for (const sd of [-1, 1]) for (const f of [0.35, 0.7]) { const yy = lerp(base(sd, e.s), y - 0.14, f), tt = sd * lerp(t, w, Math.min(1, f / 0.55)); K.rod([tt, yy, e.s - d / 2 - d * 0.2 * f], [tt, yy, e.s + d / 2 - d * 0.2 * f], r * 0.7, m); }
    const span = w * 2 * 0.96, each = Math.min(1.1, span / Math.max(1, e.n)), dp = Math.min(1.7, each * 1.25), sc = e.s - d * 0.32;
    for (let i = 0; i < e.n; i++) { const c = (i - (e.n - 1) / 2) * each, a = each / 2 - 0.015; K.box(c - a, c + a, sc - dp / 2, sc + dp / 2, y + r + 0.012, y + r + 0.047, M.alu); K.box(c - a + 0.02, c + a - 0.02, sc - dp / 2 + 0.02, sc + dp / 2 - 0.02, y + r + 0.047, y + r + 0.05, M.solar); }
    if (e.n) for (const q of [-0.3, 0.3]) K.box(-each * e.n / 2, each * e.n / 2, sc + q * dp - 0.02, sc + q * dp + 0.02, y + r - 0.01, y + r + 0.012, M.alu);
  },
  flag(K, M, B, e, color, made) {
    const a = color('color', '#a8262a'), size = e.size, [t, s, y0] = B.staff, y1 = y0 + size * 1.35, lean = size * 0.35, tip = [t, y1, s - lean];
    K.rod([t, y0, s], tip, 0.0125, M.teak); K.rod(tip, [t, y1 + 0.03, s - lean - 0.008], 0.02, M.steel);
    // the picture runs along the flag: kit.js lays pictures on in metres, along the boat and up
    const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'), A = `#${a.color.getHexString()}`, Z = e.color2 || '#f3f2ee', box = (q, x, y, w, h) => { g.fillStyle = q; g.fillRect(x * 192, y * 128, w * 192, h * 128); };
    box(A, 0, 0, 1, 1);
    if (e.design === 'halves') box(Z, 0, 0.5, 1, 0.5); if (e.design === 'bands') box(Z, 1 / 3, 0, 1 / 3, 1); if (e.design === 'cross') { box(Z, 0, 0.4, 1, 0.2); box(Z, 0.3, 0, 0.135, 1); }
    if (e.design === 'stripes') for (let i = 1; i < 7; i += 2) box(Z, 0, i / 7, 1, 1 / 7); if (e.design === 'check') for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) box(Z, i / 6, j / 4, 1 / 6, 1 / 4);
    const wide = size, tall = size * 0.66, at = -(s - lean * 0.98), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1 / wide, 1 / tall); map.offset.set(-at / wide, -(y1 - tall) / tall); map.anisotropy = 4; a.map = map; a.color.set(0xffffff); void made;
    const P = Array.from({ length: 13 }, (_, i) => { const f = i / 12; return Array.from({ length: 7 }, (_, j) => { const v = j / 6; return new THREE.Vector3(t + 0.09 * size * Math.sin(f * 7 + v) * f, y1 - tall + v * tall - 0.12 * size * f * f, at + f * wide + (1 - v) * tall * 0.25 * 0); }); }); K.grid(P, a);
  },
  burgee(K, M, B, e, color) {
    const wide = e.size, tall = e.size * 0.66, r = B.L > 10 ? 0.012 : 0.009; let t, s, y;      // y: its top corner, at the hoist
    if (e.where === 'mast') { [y, s] = B.head; t = 0; const y1 = y + tall + 0.55; K.rod([t, y - 0.1, s - 0.05], [t, y1 + 0.04, s - 0.05], r, M.steel); y = y1; s -= 0.05; }
    else if (e.where === 'bow') { [t, s, y] = B.prow; const y1 = y + tall + 0.75; K.rod([t, y, s], [t, y1 + 0.03, s], r, M.steel); K.rod([t, y1 + 0.03, s], [t, y1 + 0.06, s], r * 1.9, M.steel); y = y1; }
    else { s = B.mast + 0.05; t = Math.min(B.half * 0.55, 0.32 + B.L * 0.03); const foot = B.top(t, s, B.deck + 1.5) ?? B.deck, up = Math.min(B.deck + e.high, B.head[0] - 0.4); y = Math.max(up, foot + tall + 0.3); K.rod([t, foot, s], [t, y + 0.12, s], 0.004, M.rope); K.rod([t, y + 0.12, s], [0, y + 0.2, B.mast], 0.004, M.rope); }
    // two layers of cloth back to back, so that what is on it reads the right way from both sides
    const P = Array.from({ length: 13 }, (_, i) => { const f = i / 12; return Array.from({ length: 7 }, (_, j) => { const v = j / 6; return new THREE.Vector3(t + 0.07 * wide * Math.sin(f * 6.5 + v) * f, y - tall + v * tall - 0.1 * wide * f * f, -s + f * wide); }); });
    for (const port of [true, false]) {
      const m = color('color', '#1d2c46', { side: port ? THREE.FrontSide : THREE.BackSide, shadowSide: THREE.DoubleSide, alphaTest: 0.5 }), c = burgeeCanvas(), map = new THREE.CanvasTexture(c); m.name = `extra-burgee-${port ? 'port' : 'starboard'}`;
      map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1 / wide, 1 / tall); map.offset.set(s / wide, -(y - tall) / tall); map.anisotropy = 8; m.map = map; m.color.set(0xffffff);
      drawBurgee(c, e, !port, () => { map.needsUpdate = true; }); K.grid(P, m, { face: [-1, 0, 0] });
    }
  },
  fenders(K, M, B, e, color) {
    const m = color('color', '#1d2c46', { roughness: 0.6 }), r = e.size * 0.17;
    for (const sd of [-1, 1]) for (let i = 0; i < e.n; i++) {
      const s = lerp(B.L * 0.2, B.L * 0.68, e.n < 2 ? 0.5 : i / (e.n - 1)), rail = B.rail(s), yr = B.top(sd * (rail - 0.04), s, B.deck + 0.4) ?? B.deck, y1 = Math.max(yr - 0.18, e.size + 0.08), y0 = y1 - e.size, out = Math.max(...[y0 + 0.05, (y0 + y1) / 2, y1 - 0.05].map((y) => B.side(sd, y, s) ?? 0), rail * 0.9) + r;
      const body = new THREE.CapsuleGeometry(r, e.size - 2 * r, 6, 14); body.translate(sd * out, (y0 + y1) / 2, -s); K.add(body, m); K.rod([sd * out, y1 - 0.02, s], [sd * out, y1 + 0.05, s], r * 0.3, m);
      K.pipe([[sd * out, y1 + 0.04, s], [sd * (rail + 0.015), yr + 0.03, s], [sd * (rail - 0.08), yr + 0.03, s]], 0.006, M.rope);
    }
  },
  boards(K, M, B, e, color) {
    const m = color('color', '#1c8f8a', { roughness: 0.4 }), white = color('second', '#f3f2ee', { roughness: 0.5 }), len = Math.min(3.2, B.L * 0.4), h = 0.76 * Math.min(1, len / 3);
    for (const sd of e.n > 1 ? [1, -1] : [1]) {
      const shape = (k, x) => { const P = []; for (let i = 0; i <= 28; i++) { const f = i / 28, wd = h * k * Math.pow(Math.sin(Math.PI * clamp(f * 0.96 + 0.02, 0, 1)), 0.42), s = e.s + (f - 0.5) * len * (k > 0.9 ? 1 : 0.985), t = B.rail(clamp(s, B.stern, B.L * 0.95)), y = (B.top(sd * (t - 0.05), s, B.deck + 0.5) ?? B.deck) + 0.12 + h / 2; P.push([s, t, y, wd]); } const t = Math.min(...P.map((p) => p[1])), y = Math.max(...P.map((p) => p[2])); return P.map(([s, , , wd]) => [[sd * (t + x), y - wd / 2, s], [sd * (t + x), y + wd / 2, s]]); };      // stood on edge inside the rail
      const a = shape(1, -0.12), b = shape(1, 0), c = shape(0.8, 0.004); K.band(a.map((p) => p[0]), a.map((p) => p[1]), m); K.band(b.map((p) => p[0]), b.map((p) => p[1]), m); K.band(c.map((p) => p[0]), c.map((p) => p[1]), white);
      for (const q of [0, 1]) K.band(a.map((p) => p[q]), b.map((p) => p[q]), white);
      for (const f of [6, 22]) { const [lo, hi] = [a[f][0], b[f][1]]; K.pipe([[lo[0], lo[1] - 0.1, lo[2]], [lo[0] - sd * 0.01, hi[1] + 0.01, lo[2]], [hi[0] + sd * 0.01, hi[1] + 0.01, hi[2]], [hi[0] + sd * 0.01, lo[1] - 0.1, hi[2]]], 0.01, M.black); }
    }
  },
};

// ---------------------------------------------------------------- a burgee of one's own

export const burgeeCanvas = () => Object.assign(document.createElement('canvas'), { width: 576, height: 384 });
const pics = new Map();      // the last few pictures of the visitor's own, by their address: a burgee is built again at every change
function ownPic(url) { if (!pics.has(url)) { if (pics.size > 5) pics.delete(pics.keys().next().value); const i = new Image(); i.src = url; pics.set(url, i.decode().then(() => i, () => null)); } return pics.get(url); }
/**
 * Draw a burgee, its hoist on the left: the shape, the pattern in two colours and what is on it. flip: what is on it the other way
 * round, for the side it is seen from behind. What has to be fetched is added when it comes, and done() is called again.
 */
export function drawBurgee(c, e, flip, done = () => {}) {
  const W = c.width, H = c.height, g = c.getContext('2d'), A = e.color || '#1d2c46', Z = e.color2 || '#f3f2ee', shape = e.shape || 'pennant', design = e.design || 'plain', logo = logoOf(e.art);
  const outline = () => { g.beginPath(); for (const [x, y] of { pennant: [[0, 0], [1, 0.5], [0, 1]], swallow: [[0, 0], [1, 0.16], [0.76, 0.5], [1, 0.84], [0, 1]], square: [[0, 0], [1, 0], [1, 1], [0, 1]] }[shape]) g.lineTo(x * W, y * H); g.closePath(); };
  const box = (x, y, w, h) => g.fillRect(x * W, y * H, w * W, h * H), at = e.f ?? { pennant: 0.32, swallow: 0.4, square: 0.5 }[shape];
  const draw = (art) => {
    g.clearRect(0, 0, W, H); g.save(); outline(); g.clip(); g.fillStyle = A; g.fillRect(0, 0, W, H); g.fillStyle = Z;
    if (design === 'halves') box(0, 0.5, 1, 0.5); if (design === 'bands') box(0.3, 0, 0.3, 1); if (design === 'cross') { box(0, 0.42, 1, 0.16); box(at - 0.055, 0, 0.11, 1); } if (design === 'stripes') for (let i = 1; i < 7; i += 2) box(0, i / 7, 1, 1 / 7);
    if (design === 'border') { g.strokeStyle = Z; g.lineWidth = H * 0.16; outline(); g.stroke(); } if (design === 'hoist') { g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 0.42, H / 2); g.lineTo(0, H); g.fill(); } if (design === 'disc') { g.beginPath(); g.arc(at * W, H / 2, H * 0.29, 0, 7); g.fill(); }
    if (art) {
      const [aw, ah] = [art.naturalWidth || art.width, art.naturalHeight || art.height], full = e.art === 'Mine' && e.cover, k = full ? Math.max(W / aw, H / ah) : Math.min((H * 0.56) / ah, (W * 0.44) / aw) * (e.k ?? 1);
      g.translate(full ? W / 2 : at * W, H / 2); if (flip) g.scale(-1, 1); g.drawImage(art, (-aw * k) / 2, (-ah * k) / 2, aw * k, ah * k);
    }
    g.restore(); done();
  };
  const made = () => (e.art === 'Text' || logo || Object.hasOwn(DECALS, String(e.art)) ? decalArt({ art: e.art, color: e.color3 || '#f3f2ee', text: e.text ?? 'YC', mono: e.mono }) : null);
  draw(made()); if (logo) loadLogos([e.art]).then(() => draw(made())); else if (e.art === 'Mine' && e.pic) ownPic(e.pic).then(draw);
}
