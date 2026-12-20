// How the boats of the walkthrough lie: in a line, in a ring with their bows out, or in a marina.
// A berth is { x, z, a }: where the stern's middle is and how far the boat is turned from "bow to -z", anticlockwise
// from above, in the fleet's own coordinates (metres, radians). Neighbours in the list are neighbours on the water.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { planks, tex } from './materials.js';

const WIDE = 14;            // metres between centrelines: about 6 m of water between two catamarans (at the sterns, in the ring)
const OFF = 3.1;            // marina: from the middle of the main dock to the sterns
const TAU = Math.PI * 2;

const radius = (n) => Math.max(10, (n * WIDE) / TAU);
const half = (n) => Math.ceil(n / 2);      // marina: how many lie on the first side of the dock

export const LAYOUTS = {
  line: { name: 'Line-up', ring: false, berth: (i) => ({ x: -WIDE * i, z: 0, a: 0 }) },
  circle: { name: 'Circle', ring: true, berth: (i, n) => onRing((i / n) * TAU, n) },
  marina: { name: 'Marina', ring: true, dock, berth: (i, n) => { const m = half(n), mid = (m - 1) / 2; return i < m ? { x: (mid - i) * WIDE, z: -OFF, a: 0 } : { x: (i - m - mid) * WIDE, z: OFF, a: Math.PI }; } },
};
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

/** The marina's floating docks for n boats: one down the middle, and a finger between each two berths. Made up, not a real marina. */
function dock(n) {
  const m = half(n), long = m * WIDE + 4, parts = { deck: [], side: [], pile: [], cap: [], post: [], lamp: [] }, top = 0.55;
  const box = (to, w, h, d, x, y, z) => { // planks run across the box's shorter way; uvs in metres
    const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, w > d ? P.getX(i) : P.getZ(i), w > d ? P.getZ(i) : P.getX(i)); parts[to].push(g.translate(x, y, z));
  };
  const round = (to, r, h, x, y, z, r2 = r) => parts[to].push(new THREE.CylinderGeometry(r2, r, h, 14).translate(x, y, z));
  const run = (w, d, x, z) => { box('deck', w, 0.08, d, x, top - 0.04, z); box('side', w - 0.06, 0.55, d - 0.06, x, top - 0.35, z); };
  const pile = (x, z) => { round('pile', 0.17, 5, x, 0, z); round('cap', 0.19, 0.28, x, 2.6, z, 0.02); };
  run(long, 3, 0, 0);
  for (const sd of [-1, 1]) {
    const count = sd < 0 ? m : n - m; if (!count) continue;
    for (let k = 0; k <= count; k++) { // each side's berths start from its own end, as berth() lays them out
      const x = sd < 0 ? (m / 2 - k) * WIDE : (k - m / 2) * WIDE; run(1.3, 12, x, sd * 7.5); pile(x, sd * 13.75);
      box('post', 0.24, 1, 0.24, x, top + 0.5, sd * 1.15); box('lamp', 0.26, 0.12, 0.26, x, top + 1.04, sd * 1.15);          // water, power and a light
      for (const z of [4, 8, 12]) for (const e of [-1, 1]) box('side', 0.08, 0.1, 0.34, x + e * 0.5, top + 0.05, sd * z);    // cleats
    }
  }
  const M = {
    deck: new THREE.MeshStandardMaterial({ map: tex(512, 1.2, 1.2, planks(512, 8, '#9b8b78', '#4a4138', 5, 31, 0.16)), roughness: 0.9 }), side: new THREE.MeshStandardMaterial({ color: 0x6d7073, roughness: 0.85 }),
    pile: new THREE.MeshStandardMaterial({ color: 0x5d4d3e, roughness: 0.95 }), cap: new THREE.MeshStandardMaterial({ color: 0xf0f0ec, roughness: 0.6 }), post: new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: 0.5 }), lamp: new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe2ae, emissiveIntensity: 0.9 }),
  };
  const out = new THREE.Group(); out.name = 'docks';
  for (const k in parts) if (parts[k].length) { const mesh = new THREE.Mesh(mergeGeometries(parts[k]), M[k]); mesh.castShadow = mesh.receiveShadow = true; out.add(mesh); }
  return out;
}
