// How the boats of the walkthrough lie: in a line, in a ring with their bows out, or in a marina.
// A berth is { x, z, a }: where the stern's middle is and how far the boat is turned from "bow to -z", anticlockwise
// from above, in the fleet's own coordinates (metres, radians). Neighbours in the list are neighbours on the water.
// berth(i, n, beam): the i-th of n, for a boat that wide (only the marina minds).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { planks, tex } from './materials.js';

const WIDE = 14;            // metres between centrelines: about 6 m of water between two catamarans (at the sterns, in the ring)
const OFF = 3.1;            // marina: from the middle of the main dock to the sterns
const TOP = 0.55, EDGE = 1.5;       // its docks: the planking above the water, and from the middle of the main dock to its edge
const HOLDS = [4, 8, 12], PILE = 13.75;    // each finger's cleats and the pile at its end, from the middle of the main dock
const FINGER = 1.3;         // marina: how wide a finger dock is
const SPARE = 3, FENDER = 0.3;   // marina: with more water than this each side, a boat lies alongside a finger, a fender's width off it
const TAU = Math.PI * 2;

const radius = (n) => Math.max(10, (n * WIDE) / TAU);
const half = (n) => Math.ceil(n / 2);      // marina: how many lie on the first side of the dock

export const LAYOUTS = {
  line: { name: 'Line-up', ring: false, berth: (i) => ({ x: -WIDE * i, z: 0, a: 0 }) },
  circle: { name: 'Circle', ring: true, berth: (i, n) => onRing((i / n) * TAU, n) },
  marina: { name: 'Marina', ring: true, dock, moor, ashore: (t = 0) => ({ id: 'dock', label: 'Dock', t, s: -OFF, y: TOP, heading: 0 }), berth: (i, n, beam) => { const m = half(n), mid = (m - 1) / 2, s = snug(beam); return i < m ? { x: (mid - i) * WIDE - s, z: -OFF, a: 0 } : { x: (i - m - mid) * WIDE + s, z: OFF, a: Math.PI }; } },
};
/** Marina: how far from the middle of her slip a boat of this beam lies, towards the finger on her port side. One that nearly fills the slip stays in the middle, as does one not built yet. */
function snug(beam) { const spare = (WIDE - FINGER - beam) / 2; return spare > SPARE ? spare - FENDER : 0; }
function onRing(a, n) { const R = radius(n); return { x: -R * Math.sin(a), z: -R * Math.cos(a), a }; }

/** How many berths apart two boats are. */
export function apart(layout, i, j, n) { const d = Math.abs(i - j); return LAYOUTS[layout].ring ? Math.min(d, n - d) : d; }

const turn = (a, b) => ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;   // the short way round
/** Part of the way (f: 0 to 1) from one berth to another: round the ring, or straight there. */
export function between(layout, p, q, f, n) {
  const a = p.a + turn(p.a, q.a) * f;
  return layout === 'circle' ? onRing(a, n) : { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, a };
}
/** How far that is, metres. */
export const journey = (layout, p, q, n) => (layout === 'circle' ? Math.abs(turn(p.a, q.a)) * radius(n) : Math.hypot(p.x - q.x, p.z - q.z) + Math.abs(turn(p.a, q.a)) * 12);

/** An unseen mesh of what can be walked on: rectangles [x0, x1, z0, y0, z1, y1], level or sloping along z. */
function floor(rects) {
  const pos = []; for (const [x0, x1, z0, y0, z1, y1] of rects) pos.push(x0, y0, z0, x1, y0, z0, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })); m.name = 'nav'; return m;
}

/** The marina's floating docks for n boats: one down the middle, and a finger between each two berths. Made up, not a real marina. `nav` is what can be walked on. */
function dock(n) {
  const m = half(n), long = m * WIDE + 4, parts = { deck: [], side: [], pile: [], cap: [], post: [], lamp: [] }, top = TOP, walk = [];
  const box = (to, w, h, d, x, y, z) => { // planks run across the box's shorter way; uvs in metres
    const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, w > d ? P.getX(i) : P.getZ(i), w > d ? P.getZ(i) : P.getX(i)); parts[to].push(g.translate(x, y, z));
  };
  const round = (to, r, h, x, y, z, r2 = r) => parts[to].push(new THREE.CylinderGeometry(r2, r, h, 14).translate(x, y, z));
  const run = (w, d, x, z) => { box('deck', w, 0.08, d, x, top - 0.04, z); box('side', w - 0.06, 0.55, d - 0.06, x, top - 0.35, z); walk.push([x - w / 2, x + w / 2, z - d / 2, top, z + d / 2, top]); };
  const pile = (x, z) => { round('pile', 0.17, 5, x, 0, z); round('cap', 0.19, 0.28, x, 2.6, z, 0.02); };
  run(long, 2 * EDGE, 0, 0);
  for (const sd of [-1, 1]) {
    const count = sd < 0 ? m : n - m; if (!count) continue;
    for (let k = 0; k <= count; k++) { // each side's berths start from its own end, as berth() lays them out
      const x = sd < 0 ? (m / 2 - k) * WIDE : (k - m / 2) * WIDE; run(1.3, 12, x, sd * 7.5); pile(x, sd * PILE);
      box('post', 0.24, 1, 0.24, x, top + 0.5, sd * 1.15); box('lamp', 0.26, 0.12, 0.26, x, top + 1.04, sd * 1.15);          // water, power and a light
      for (const z of HOLDS) for (const e of [-1, 1]) box('side', 0.08, 0.1, 0.34, x + e * 0.5, top + 0.05, sd * z);    // cleats
    }
  }
  const M = {
    deck: new THREE.MeshStandardMaterial({ map: tex(512, 1.2, 1.2, planks(512, 8, '#9b8b78', '#4a4138', 5, 31, 0.16)), roughness: 0.9 }), side: new THREE.MeshStandardMaterial({ color: 0x6d7073, roughness: 0.85 }),
    pile: new THREE.MeshStandardMaterial({ color: 0x5d4d3e, roughness: 0.95 }), cap: new THREE.MeshStandardMaterial({ color: 0xf0f0ec, roughness: 0.6 }), post: new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: 0.5 }), lamp: new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe2ae, emissiveIntensity: 0.9 }),
  };
  const out = new THREE.Group(); out.name = 'docks';
  for (const k in parts) if (parts[k].length) { const mesh = new THREE.Mesh(mergeGeometries(parts[k]), M[k]); mesh.castShadow = mesh.receiveShadow = true; out.add(mesh); }
  out.add((out.nav = floor(walk)));
  return out;
}

// ---------------------------------------------------------------- made fast

const COL = 0.1, DECKS = [0.03, 2.2];   // the stern is looked at in columns this wide, and a deck to step on to is this high over the water
const REACH = 10;                       // no line is longer than this: a narrow boat alongside one finger has none to the other
let GEAR = null;                        // what gangplanks and lines are made of: the same for every boat, and kept
const gear = () => (GEAR ||= {
  wood: new THREE.MeshStandardMaterial({ map: tex(256, 0.6, 0.6, planks(256, 6, '#b08a5e', '#3a2c1e', 3, 77, 0.14)), roughness: 0.8 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.35, metalness: 0.85 }),
  rope: new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.95 }),
});

/** The aftermost walkable point of each column across the boat: Map of column number -> { z, y }. */
function sternline(nav) {
  const P = nav.geometry.attributes.position, I = nav.geometry.index, n = I ? I.count : P.count, cols = new Map(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i + 2 < n; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(i + k) : i + k);
    const lo = Math.ceil(Math.min(v[0].x, v[1].x, v[2].x) / COL), hi = Math.floor(Math.max(v[0].x, v[1].x, v[2].x) / COL);
    for (let c = lo; c <= hi; c++) for (let k = 0; k < 3; k++) {   // where the triangle's edges cross the column
      const a = v[k], b = v[(k + 1) % 3], x = c * COL; if ((a.x - x) * (b.x - x) > 0) continue;
      const f = a.x === b.x ? 0 : (x - a.x) / (b.x - a.x), z = a.z + (b.z - a.z) * f, y = a.y + (b.y - a.y) * f, was = cols.get(c);
      if (y >= DECKS[0] && y <= DECKS[1] && (!was || z > was.z)) cols.set(c, { z, y });
    }
  }
  return cols;
}

/** Where a gangplank lands, { x, y, z }, or null: on the after deck that is nearest the dock's own height (a catamaran's steps rather than the platform between them), in the middle of it. */
function landing(cols, sink = 0) {
  const runs = []; let aft = -Infinity;
  for (const c of [...cols.keys()].sort((a, b) => a - b)) {
    const p = cols.get(c), r = runs.at(-1); aft = Math.max(aft, p.z);
    if (r && c === r.to + 1 && Math.abs(p.z - r.last.z) <= 0.15 && Math.abs(p.y - r.last.y) <= 0.1) { r.to = c; r.last = p; r.aft = Math.max(r.aft, p.z); } else runs.push({ from: c, to: c, last: p, aft: p.z });
  }
  for (const r of runs) { r.wide = (r.to - r.from + 1) * COL; r.mid = ((r.from + r.to) / 2) * COL; r.step = Math.round(Math.abs(r.last.y - TOP) / 0.1); }
  const near = runs.filter((r) => r.aft >= aft - 0.6), roomy = near.filter((r) => r.wide >= 0.5);
  // of those: the least step up or down, then the wider (to 1.2 m), then the nearer the middle, then to starboard
  const best = (roomy.length ? roomy : near).sort((a, b) => a.step - b.step || Math.min(1.2, b.wide) - Math.min(1.2, a.wide) || Math.round((Math.abs(a.mid) - Math.abs(b.mid)) * 10) || b.mid - a.mid)[0];
  if (!best) return null;
  let z = Infinity, y = 0, k = 0;   // the plank's whole width has to rest on it
  for (let c = best.from; c <= best.to; c++) if (Math.abs(c * COL - best.mid) <= 0.3) { const p = cols.get(c); z = Math.min(z, p.z); y += p.y; k++; }
  return { x: best.mid, y: y / k - sink, z };
}

/**
 * What makes a boat of this beam fast in the marina, in her own coordinates (stern at z = 0, bow to -z): a gangplank from the
 * main dock to the aftermost deck she has, a stern line from each quarter to a cleat on the dock (or on the finger she lies
 * alongside), and bow lines to the fingers or the piles at their ends. Worked out from her walk mesh, as no boat says where
 * her cleats are. `nav` is the part to walk on, `t` where the plank lies. sink: how much lower than her marks she floats, loaded.
 */
function moor(boat, beam, sink = 0) {
  const G = { wood: [], metal: [], rope: [] }, walk = [], cols = sternline(boat.navMesh), at = landing(cols, sink), edge = OFF - EDGE, mid = snug(beam), out = new THREE.Group();   // mid: the middle of her slip
  out.name = 'moorings'; out.t = 0;
  const rope = (pts, r = 0.012) => G.rope.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 5, false));
  const hang = (a, b, sag) => Array.from({ length: 9 }, (_, i) => { const f = i / 8, p = a.clone().lerp(b, f); p.y -= sag * 4 * f * (1 - f); return p; });
  const cleat = (x, y, z) => G.metal.push(new THREE.BoxGeometry(0.035, 0.05, 0.07).translate(x, y + 0.025, z), new THREE.BoxGeometry(0.03, 0.022, 0.2).translate(x, y + 0.055, z));

  if (at) { // the gangplank: built lying along +z from its head on the boat, then tilted and put in place
    const head = new THREE.Vector3(at.x, at.y, at.z - 0.3), footZ = Math.min(edge + 1.3, Math.max(edge + 0.45, head.z + 2.2)), dz = footZ - head.z, dy = TOP - head.y, L = Math.hypot(dz, dy), tilt = -Math.asin(dy / L);
    const put = (to, g) => G[to].push(g.rotateX(tilt).translate(head.x, head.y, head.z));
    const board = new THREE.BoxGeometry(0.5, 0.03, L), P = board.attributes.position, uv = board.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getZ(i), P.getX(i));
    put('wood', board.translate(0, 0.035, L / 2));
    for (const e of [-1, 1]) {
      put('metal', new THREE.BoxGeometry(0.04, 0.07, L).translate(e * 0.27, 0.035, L / 2));
      put('metal', new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14).rotateZ(Math.PI / 2).translate(e * 0.31, 0.05, L - 0.1));   // a wheel on the dock, for the tide
      const posts = [0.3, L - 0.3].map((z) => new THREE.Vector3(e * 0.27, 0.92, z));
      for (const p of posts) put('metal', new THREE.CylinderGeometry(0.012, 0.012, 0.86, 8).translate(p.x, 0.49, p.z));
      put('rope', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hang(posts[0], posts[1], 0.06)), 14, 0.009, 5, false));    // a hand line
    }
    const s = dy / dz, y = (z) => head.y + (z - head.z) * s + 0.05;
    walk.push([head.x - 0.36, head.x + 0.36, head.z - 0.1, y(head.z - 0.1), footZ + 0.1, y(footZ + 0.1)]);
    out.t = head.x;
  }

  let aft = -Infinity; for (const p of cols.values()) aft = Math.max(aft, p.z);
  const P = boat.navMesh.geometry.attributes.position, wide = new THREE.Box3().setFromBufferAttribute(P), halfB = Math.max(wide.max.x, -wide.min.x), v = new THREE.Vector3();
  const line = (a, b, sag) => { if (a.distanceTo(b) > REACH) return false; cleat(a.x, a.y, a.z); rope(hang(a.clone().setY(a.y + 0.06), b, Math.min(sag, a.distanceTo(b) * 0.04))); return true; };
  for (const e of [-1, 1]) {
    const finger = HOLDS.map((d) => new THREE.Vector3(mid + e * (WIDE / 2 - 0.5), TOP + 0.1, OFF - d)), pile = new THREE.Vector3(mid + e * (WIDE / 2 - 0.17), 1.1 + e * 0.05, OFF - PILE);
    // a stern line, from the outer corner of the after deck to the finger if she lies alongside it, else out to a cleat of her own on the main dock
    let q = null, c0 = 0; for (const [c, p] of cols) if (c * e > 0 && p.z >= aft - 1 && (!q || c * e > c0 * e)) { q = p; c0 = c; }
    if (q) {
      const a = new THREE.Vector3(c0 * COL - e * 0.12, q.y - sink, q.z - 0.15), b = new THREE.Vector3(a.x + e * 0.9, TOP + 0.1, edge + 0.22);
      if (at && Math.abs(b.x - out.t) < 0.6) b.x = out.t + e * 0.6;   // clear of the gangplank
      if (a.distanceTo(finger[0]) < a.distanceTo(b)) line(a, finger[0], 0.12);
      else if (line(a, b, 0.12)) G.metal.push(new THREE.BoxGeometry(0.34, 0.1, 0.08).translate(b.x, TOP + 0.05, b.z));
    }
    // a bow line, from the foredeck (each bow of a catamaran) to the finger on that side, or to the pile at its end
    let bow = null; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.x * e >= 0.25 * halfB && v.y >= 0.15 && v.y <= 2.6 && (!bow || v.z < bow.z)) bow = v.clone(); }
    if (bow) {
      const a = new THREE.Vector3(bow.x - e * 0.12, bow.y - sink, bow.z + 0.25), b = [...finger, pile].reduce((p, k) => (Math.abs(k.z - a.z + 1.5) < Math.abs(p.z - a.z + 1.5) ? k : p));
      if (line(a, b, 0.3) && b === pile) G.rope.push(new THREE.TorusGeometry(0.182, 0.012, 5, 20).rotateX(Math.PI / 2).translate(mid + e * WIDE / 2, b.y, b.z));   // a turn round the pile
    }
  }

  const M = gear();
  for (const k in G) if (G[k].length) { const mesh = new THREE.Mesh(mergeGeometries(G[k]), M[k]); mesh.castShadow = mesh.receiveShadow = true; out.add(mesh); }
  if (walk.length) out.add((out.nav = floor(walk)));
  return out;
}
