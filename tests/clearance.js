// Do the sails and their sheets pass through the boat? Run from the browser's console on sail.html:
//
//   const t = await import('/tests/clearance.js'); console.table(await t.all(sim));      // every boat
//   console.table(t.boat(sim));                                                          // the one on screen, hit by hit
//
// Every sail is put at the angle the crew would trim it to, on both tacks and over the range of wind angles it
// is used in (cloth within 30 cm of its own luff is let off: it is made fast there), and the edges of its cloth and the lines that hold it are tested against the triangles of the boat.
// `loose` counts the lines whose lower end is further than 12 cm from anything on the boat.

import * as THREE from 'three';
import { bestTrim, bestPole } from '../src/sail/aero.js';

const CELL = 0.3, ANGLES = { light: [60, 80, 100, 130, 160], code0: [40, 60, 80, 110], symmetric: [85, 110, 135, 160, 178], white: [25, 35, 50, 75, 100, 140, 170] };
const key = (x, y, z) => (x + 200) * 1e6 + (y + 200) * 1e3 + (z + 200);

/** The boat's own triangles, above the water, in boat space: all but the rig that this page draws and the pieces that move. */
function solids(app) {
  const { model, gear } = app, inv = new THREE.Matrix4().copy(model.group.matrixWorld).invert(), m4 = new THREE.Matrix4(), low = app.boat.spec.lwl < 6 ? 0.1 : 0.5, tris = [], grid = new Map(), box = new THREE.Box3(), t = new THREE.Triangle();
  const skip = new Set([gear.group, app.nav.group, ...Object.values(model.parts).map((p) => p.group)]);
  const walk = (o) => {
    if (skip.has(o) || !o.visible) return;
    if (o.isMesh && o.geometry.attributes.position && !o.isInstancedMesh) {
      const P = o.geometry.attributes.position, I = o.geometry.index, n = (I || P).count; m4.multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i + 2 < n; i += 3) {
        const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m4)); box.setFromPoints(v); if (box.max.y < low) continue;
        t.set(...v); if (t.getArea() < 1e-8) continue;
        const id = tris.push({ v, mat: o.material.name || o.name || '?' }) - 1, a = box.min, b = box.max;
        for (let x = Math.floor(a.x / CELL); x <= Math.floor(b.x / CELL); x++) for (let y = Math.floor(a.y / CELL); y <= Math.floor(b.y / CELL); y++) for (let z = Math.floor(a.z / CELL); z <= Math.floor(b.z / CELL); z++) { const k = key(x, y, z); let c = grid.get(k); if (!c) grid.set(k, (c = [])); c.push(id); }
      }
    }
    for (const c of o.children) walk(c);
  };
  walk(model.group); return { tris, grid };
}

const ray = new THREE.Ray(), hit = new THREE.Vector3(), near = new THREE.Vector3(), tri = new THREE.Triangle();
/** Where the segment a-b first cuts the boat. */
function cut(S, a, b) {
  const L = a.distanceTo(b); if (L < 1e-4) return null; ray.origin.copy(a); ray.direction.copy(b).sub(a).divideScalar(L);
  const n = Math.ceil(L / (CELL * 0.4)), seen = new Set(); let best = null;
  for (let i = 0; i <= n; i++) { const p = near.copy(a).lerp(b, i / n), k = key(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL)); if (seen.has(k)) continue; seen.add(k);
    for (const id of S.grid.get(k) || []) { const T = S.tris[id]; if (!ray.intersectTriangle(T.v[0], T.v[1], T.v[2], false, hit)) continue; const d = hit.distanceTo(a); if (d <= L && (!best || d < best.d)) best = { d, at: hit.clone(), mat: T.mat }; } }
  return best;
}
/** How far p is from the boat (up to about 0.3 m). */
function gap(S, p) {
  let d = 9; const c = [p.x, p.y, p.z].map((v) => Math.floor(v / CELL));
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const id of S.grid.get(key(c[0] + x, c[1] + y, c[2] + z)) || []) { tri.set(...S.tris[id].v); tri.closestPointToPoint(p, near); d = Math.min(d, near.distanceTo(p)); }
  return d;
}

/** Every place a sail or line cuts the boat on screen, over the poses; like hits (same thing, same material, same half metre) share a row. */
export function boat(app, { wind = 14 } = {}) {
  const b = app.boat, g = app.gear, S = b.spec, rows = new Map(), loose = new Map(); app.ready = false;                       // the page's own clock stands still meanwhile
  const keep = { sheet: b.c.mainSheet, jib: b.c.jibSheet, car: b.c.car, head: b.c.headsail, boomNow: b.boom, jibNow: b.jib, up: b.hoisted, un: b.unfurled, reef: b.reefNow, tryUp: b.tryUp, tryAng: b.tryAng };
  app.model.group.updateMatrixWorld(true); const M = solids(app);
  const note = (what, h, pose) => { const s = -h.at.z, k = `${what}|${h.mat}|${Math.round(h.at.x * 2)}|${Math.round(s * 2)}`, r = rows.get(k); if (r) { r.n++; if (!r.poses.includes(pose)) r.poses += `, ${pose}`; } else rows.set(k, { what, mat: h.mat, t: +h.at.x.toFixed(2), y: +h.at.y.toFixed(2), s: +s.toFixed(2), n: 1, poses: pose }); };
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  S.headsails.forEach((h, i) => { for (const awa of ANGLES[h.kind] || (['gennaker', 'spinnaker'].includes(h.kind) ? ANGLES.light : ANGLES.white)) for (const side of [-1, 1]) {
    b.hoisted = b.unfurled = b.reefNow = 1; b.c.headsail = i; b.c.mainSheet = bestTrim('main', awa, S.main.boomMax); b.c.jibSheet = bestTrim(h.kind, awa); b.c.car = Math.min(b.c.mainSheet, b.carMax);
    b.boom = side * b.c.mainSheet; b.jib = side * b.c.jibSheet; b.poleSide = -side; b.pole = bestPole(awa, h.pole?.max); b.c.poleUp = 0.5; for (const k of ['main', 'jib']) Object.assign(b.sails[k], { side, luff: 0, stall: 0, aws: wind * 0.51 });
    g.update(0, b); const pose = `${h.id} ${side * awa}`;
    for (const [name, sail] of [...(i ? [] : [['main', g.main]]), [h.id, g.heads[i]]]) { const P = sail.geometry.attributes.position, nu = sail.nu, nv = sail.nv, at = (j, k) => j * (nu + 1) + k;
      for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) for (const [dj, dk] of [[0, 1], [1, 0]]) { if (j + dj > nv || k + dk > nu || (k === 0 && dj)) continue;
        const r = cut(M, A.fromBufferAttribute(P, at(j, k)), B.fromBufferAttribute(P, at(j + dj, k + dk))); if (r && r.at.distanceTo(A.fromBufferAttribute(P, at(j, 0))) > 0.3 && !(r.at.distanceTo(A.fromBufferAttribute(P, nv * (nu + 1))) < 1 && Math.abs(r.at.x) < 0.2)) note(name, r, pose); } }
    for (const [name, list] of Object.entries(g.ropes())) for (const rope of list) rope.points.forEach((p, n, all) => {
      const q = all[n + 1]; if (n && !(name === 'mainSheet' && n === 0)) { const d = gap(M, p); if (d > 0.12) loose.set(`${name === 'mainSheet' ? 'main' : name === 'guy' ? 'guy of' : h.id} sheet ${n}`, +d.toFixed(2)); } if (!q) return;
      const L = p.distanceTo(q); if (L < 0.14) return; const r = cut(M, A.copy(p).lerp(q, 0.06 / L), B.copy(q).lerp(p, 0.06 / L)); if (r) note(name === 'mainSheet' ? 'main sheet' : name === 'guy' ? 'guy' : `${h.id} ${n ? 'tail' : 'sheet'}`, r, pose);
    });
  } });
  // and poled out to windward
  S.headsails.forEach((h, i) => { if (!b.takesPole(h)) return; b.c.headsail = i; b.c.mainSheet = S.main.boomMax; for (const side of [-1, 1]) for (const angle of new Set([b.whiskerMin(h), 88])) {
    b.boom = side * S.main.boomMax; b.jib = -side * angle; b.wing = -side; b.whisker = { out: 1, side: -side }; b.c.jibSheet = angle; Object.assign(b.sails.main, { side, luff: 0, stall: 0 }); Object.assign(b.sails.jib, { side: -side, luff: 0, stall: 0 }); g.update(0, b); const pose = `${h.id} poled ${-side * angle}`, add = (what, p, q) => { const r = cut(M, p, q); if (r) note(what, r, pose); };
    add('whisker pole', A.copy(g.whisker.line[0]).lerp(g.whisker.line[1], 0.1), g.whisker.line[1]);
    const sail = g.heads[i], P = sail.geometry.attributes.position, n = sail.nu + 1; for (let j = 0; j <= sail.nv; j++) for (let k = 1; k < sail.nu; k++) add(`${h.id} poled`, A.fromBufferAttribute(P, j * n + k), B.fromBufferAttribute(P, j * n + k + 1));
    for (const rope of g.jibSheets) rope.points.forEach((p, m, all) => { const q = all[m + 1], L = q && p.distanceTo(q); if (L > 0.14) add(`${h.id} poled sheet`, A.copy(p).lerp(q, 0.06 / L), B.copy(q).lerp(p, 0.06 / L)); });
  } }); b.wing = 0; b.whisker = { out: 0, side: 0 };
  // the trysail, with the mainsail stowed under it, and its sheets to the quarters
  if (g.trysail) for (const awa of ANGLES.white) for (const side of [-1, 1]) {
    b.hoisted = b.unfurled = 0; b.boom = 0; b.tryUp = 1; b.tryAng = side * bestTrim('trysail', awa); Object.assign(b.sails.main, { side, luff: 0, stall: 0, aws: 20 }); g.update(0, b); const pose = `trysail ${side * awa}`, sail = g.trysail, P = sail.geometry.attributes.position, nu = sail.nu, at = (j, k) => j * (nu + 1) + k;
    for (let j = 0; j <= sail.nv; j++) for (let k = 1; k <= nu; k++) for (const [dj, dk] of [[0, 1], [1, 0]]) { if (j + dj > sail.nv || k + dk > nu) continue; const r = cut(M, A.fromBufferAttribute(P, at(j, k)), B.fromBufferAttribute(P, at(j + dj, k + dk))); if (r && r.at.distanceTo(A.fromBufferAttribute(P, at(j, 0))) > 0.3 && !(r.at.distanceTo(A.fromBufferAttribute(P, at(sail.nv, 0))) < 1.2 && Math.abs(r.at.x) < 0.5)) note('trysail', r, pose); }
    for (const rope of g.trySheets) rope.points.forEach((p, n, all) => { if (n === all.length - 1) { const d = gap(M, p); if (d > 0.12) loose.set('trysail sheet', +d.toFixed(2)); return; } const q = all[n + 1], L = p.distanceTo(q); if (L < 0.14) return; const r = cut(M, A.copy(p).lerp(q, 0.06 / L), B.copy(q).lerp(p, 0.06 / L)); if (r) note('trysail sheet', r, pose); });
  }
  b.tryUp = keep.tryUp; b.tryAng = keep.tryAng;
  Object.assign(b.c, { mainSheet: keep.sheet, jibSheet: keep.jib, car: keep.car, headsail: keep.head }); Object.assign(b, { boom: keep.boomNow, jib: keep.jibNow, hoisted: keep.up, unfurled: keep.un, reefNow: keep.reef }); app.ready = true;
  return Object.assign([...rows.values()].sort((x, y) => y.n - x.n), { loose: Object.fromEntries(loose) });
}

/** How far out (degrees) the boom can swing before it meets the boat, on each side: what stops it, and where. spec.main.boomMax must be less. */
export function boomStop(app, { reach = 0.1 } = {}) {
  app.model.group.updateMatrixWorld(true); const M = solids(app), m = app.boat.spec.main, [y0, s0] = m.neck, [y1, s1] = m.clew, L = s0 - s1, out = { max: m.boomMax }, A = new THREE.Vector3(), B = new THREE.Vector3();
  for (const side of [-1, 1]) { let stop = null; for (let deg = 20; deg <= 100 && !stop; deg = +(deg + 0.1).toFixed(1)) for (const dy of [-reach, 0, reach]) { const p = (f) => [side * Math.sin(deg * Math.PI / 180) * L * f, y0 + (y1 - y0) * f + dy, -(s0 - Math.cos(deg * Math.PI / 180) * L * f)]; const r = cut(M, A.set(...p(0.12)), B.set(...p(1))); if (r) { stop = { deg, mat: r.mat, at: [r.at.x, r.at.y, -r.at.z].map((v) => +v.toFixed(2)) }; break; } } out[side < 0 ? 'port' : 'starboard'] = stop; }
  return out;
}

/** The same for a monohull's spinnaker pole, at every height the topping lift gives it: spec's pole.max must be less. null: she has none. */
export function poleStop(app, { reach = 0.06 } = {}) {
  const b = app.boat, h = b.spec.headsails.find((x) => x.pole?.len); if (!h) return null;
  app.model.group.updateMatrixWorld(true); const M = solids(app), P = h.pole, keep = { pole: b.pole, side: b.poleSide, up: b.c.poleUp }, out = { max: P.max }, A = new THREE.Vector3(), B = new THREE.Vector3(), foot = new THREE.Vector3(0, h.tack[0], -P.s), end = new THREE.Vector3(), off = new THREE.Vector3();
  for (const side of [-1, 1]) { let stop = null; b.poleSide = side;
    for (let deg = 5; deg <= 90 && !stop; deg = +(deg + 0.1).toFixed(1)) for (const up of [0, 0.25, 0.5, 0.75, 1]) { b.pole = deg; b.c.poleUp = up; const [x, y, s] = b.poleEnd(h); end.set(x, y, -s);
      for (const [dy, dt] of [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]]) { off.set(dt * Math.cos(deg * Math.PI / 180), dy, side * dt * Math.sin(deg * Math.PI / 180)); const r = cut(M, A.copy(foot).lerp(end, 0.12).add(off), B.copy(end).add(off)); if (r) { stop = { deg, up, mat: r.mat, at: [r.at.x, r.at.y, -r.at.z].map((v) => +v.toFixed(2)) }; break; } } if (stop) break; }
    out[side < 0 ? 'port' : 'starboard'] = stop; }
  b.pole = keep.pole; b.poleSide = keep.side; b.c.poleUp = keep.up; return out;
}

/** Whisker poles: for each headsail, the closest angle she lets it be sheeted to (from poleMax or whiskerMax in her spec), and the sheet angles at which the pole would meet the boat. All of those must be less than min. Empty for a catamaran, which carries none. */
export function whiskerStop(app, { reach = 0.05 } = {}) {
  app.model.group.updateMatrixWorld(true); const M = solids(app), b = app.boat, out = {}, up = b.unfurled, A = new THREE.Vector3(), B = new THREE.Vector3(); b.unfurled = 1;
  for (const h of b.spec.headsails.filter((x) => b.takesPole(x))) { const bad = [], mat = new Set(); let pole = 0; for (let a = 45; a <= 95; a += 0.25) { let hit = null; for (const side of [-1, 1]) for (const [dy, dz] of [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]]) { const [m, e] = b.whiskerAt(h, a, side), p = (f) => [m[0] + (e[0] - m[0]) * f, m[1] + (e[1] - m[1]) * f + dy, -(m[2] + (e[2] - m[2]) * f) + dz]; hit ||= cut(M, A.set(...p(0.1)), B.set(...p(1))); if (a === 88) pole = Math.hypot(e[0], e[1] - m[1], e[2] - m[2]); } if (hit) { bad.push(a); mat.add(hit.mat); } }
    out[h.id] = { min: b.whiskerMin(h), bad: bad.length ? [bad[0], bad.at(-1)] : null, mat: [...mat].join(' '), pole: +pole.toFixed(2) }; }
  b.unfurled = up; return out;
}

/** One row a boat: how many cuts by each sail and line. */
export async function all(app, ids = null) {
  const out = {}; for (const id of ids || [...document.getElementById('boat').options].map((o) => o.value)) { await app.load(id); const r = boat(app), n = {}; for (const x of r) n[x.what] = (n[x.what] || 0) + x.n; out[id] = { ...n, loose: Object.keys(r.loose).join(', ') }; } return out;
}

// ------------------------------------------------------------- finding leads and routes, for src/sail/sheeting.js

/** Highest surface of the boat at (t, s) below the height `from`, or null. */
function top(S, t, s, from) { const r = cut(S, new THREE.Vector3(t, from, -s), new THREE.Vector3(t, 0.2, -s)); return r && r.at.y; }
/** Height of the boat at (t, s), looking down from `from`; see solids. */
export const deck = (app, t, s, from) => top(solids(app), t, s, from);
const tip = (app, i, deg) => { const b = app.boat; b.poleSide = -Math.sign(deg); b.pole = 60; const h = app.boat.spec.headsails[i], g = app.gear, sail = g.heads[i], side = Math.sign(deg), p = new THREE.Vector3(); sail.update(0, { angle: deg, side, luff: 0, stall: 0, draw: 1, hold: h.pole && b.poleEnd(h) }); return [h, sail.clew3(p)]; };
const angles = (h) => (ANGLES[h.kind] || (['gennaker', 'spinnaker'].includes(h.kind) ? ANGLES.light : ANGLES.white)).map((a) => bestTrim(h.kind, a));
/** Spots for the car of headsail `id` (starboard): those whose line to the clew is clear at the most angles come first. box: [t0, t1, s0, s1]; from: look for the deck below this height. */
export function leads(app, id, [t0, t1, s0, s1], { from = 4, up = 0.1, step = 0.15 } = {}) {
  const side = t0 < 0 ? -1 : 1;
  const M = solids(app), i = app.boat.spec.headsails.findIndex((h) => h.id === id), A = angles(app.boat.spec.headsails[i]), clews = A.map((a) => tip(app, i, side * a)[1].clone()), out = [];
  for (let t = t0; t <= t1; t += step) for (let s = s0; s <= s1; s += step) { const y = top(M, t, s, from); if (y == null) continue; const c = new THREE.Vector3(t, y + up, -s), bad = A.filter((_, k) => { const L = clews[k].distanceTo(c); return cut(M, clews[k].clone(), c.clone().lerp(clews[k], 0.06 / L)); }); out.push({ car: [t, y + up, s].map((v) => +v.toFixed(2)), bad: bad.length, at: bad.map(Math.round).join(' ') }); }
  return out.sort((a, b) => a.bad - b.bad);
}
/** A rope pulled tight over the boat from a to b (each [t, y, s]): the points where it bends. from: how far above its ends to look for obstacles. */
export function route(app, a, b, { from = 0.5, lift = 0.025 } = {}) {
  const M = solids(app), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.ceil(L / 0.08)), P = [[0, a[1]]];
  for (let k = 1; k < n; k++) { const f = k / n, y = top(M, a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f, a[1] + (b[1] - a[1]) * f + from); if (y != null) P.push([f * L, y + lift]); } P.push([L, b[1]]);
  const H = []; for (const p of P) { while (H.length > 1) { const [u, v] = H.slice(-2); if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) >= 0) H.pop(); else break; } H.push(p); }
  const R = H.map(([d, y]) => [a[0] + (b[0] - a[0]) * (d / L), y, a[2] + (b[2] - a[2]) * (d / L)].map((v) => +v.toFixed(3))), keep = [R[0]];
  for (let k = 1; k < R.length - 1; k++) if (Math.hypot(...R[k].map((v, j) => v - keep.at(-1)[j])) > 0.25) keep.push(R[k]); return [...keep, R.at(-1)];
}
/** The lowest height of headsail `id`'s clew at which its cloth clears everything but thin wires and rails. */
export function clewFor(app, id, max = 2.5) {
  const M = solids(app), S = app.boat.spec, i = S.headsails.findIndex((h) => h.id === id), h = S.headsails[i], g = app.gear.heads[i], y0 = h.clew[0], A = new THREE.Vector3(), B = new THREE.Vector3(), out = [];
  for (let up = 0; up <= max; up += 0.1) { g.clew = [y0 + up, h.clew[1]]; let n = 0; const what = new Set();
    for (const a of angles(h)) { g.update(0, { angle: a, side: 1, luff: 0, stall: 0, draw: 1 }); const P = g.geometry.attributes.position, nu = g.nu; for (let j = 0; j <= g.nv; j++) for (let k = 0; k < nu; k++) { const r = cut(M, A.fromBufferAttribute(P, j * (nu + 1) + k), B.fromBufferAttribute(P, j * (nu + 1) + k + 1)); if (r && r.at.y < h.head[0] * 0.5 && r.at.distanceTo(A.fromBufferAttribute(P, j * (nu + 1))) > 0.3) { n++; what.add(r.mat); } } }
    out.push({ y: +(y0 + up).toFixed(2), n, what: [...what].join(' ') }); if (!n) break; }
  g.clew = h.clew; return out;
}
