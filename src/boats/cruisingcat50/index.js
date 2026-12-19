// Cruising cat 50, owner's version - assembles the model and lists the places to visit.

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { SPEC, Y, C, wl } from './lines.js';
import { paint } from './finishes.js';
import { buildHulls } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildInterior } from './interior.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: -0.35, s: 2.4, y: 1.2, heading: 12 },
  { id: 'saloon', label: 'Saloon', t: 0.75, s: 6.5, y: 1.2, heading: -8 },
  { id: 'galley', label: 'Galley', t: -0.2, s: 8.2, y: 1.2, heading: -140 },
  { id: 'nav', label: 'Nav station', t: -1.2, s: 8.6, y: 1.2, heading: -15 },
  { id: 'helm', label: 'Helm', t: -1.68, s: 5.3, y: 2.15, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: 3.2, s: 7.5, y: 1.85, heading: 0 },
  { id: 'lounge', label: 'Forward lounge', t: 0.6, s: 10.7, y: 2.12, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 1.1, s: 12.5, y: 1.8, heading: -12 },
  { id: 'dressing', label: 'Owner’s dressing', t: 3.0, s: 7.2, y: -0.25, heading: 180 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.9, s: 5.6, y: -0.25, heading: 180 },
  { id: 'bath', label: 'Owner’s bath', t: 3.1, s: 10.65, y: -0.25, heading: -10 },
  { id: 'paft', label: 'Port aft cabin', t: -2.9, s: 5.65, y: -0.25, heading: 180 },
  { id: 'phead', label: 'Port aft head', t: -2.55, s: 6.2, y: -0.25, heading: 4 },
  { id: 'pfwd', label: 'Port fwd cabin', t: -3.1, s: 10.7, y: -0.25, heading: 0 },
  { id: 'pfhead', label: 'Port fwd head', t: -2.55, s: 10.2, y: -0.25, heading: 176 },
  { id: 'swim', label: 'Transom steps', t: 2.9, s: 0.55, y: 0.3, heading: 0 },
];

/**
 * The cabin soles lie below the waterline, and the viewer's sea is one opaque sheet at y = 0, so it
 * would show inside the hulls. This invisible patch over each hull's waterplane writes depth only:
 * drawn after the boat and before the sea, it keeps the sea out. It hangs under the walk mesh, which
 * the .glb export leaves out and which is never ray-cast recursively. It sits 6 cm up because the
 * sea's depth is imprecise close to the camera (its quad is 4 km wide).
 */
function keepSeaOut(out) {
  out.group.traverse((m) => { if (m.material && !m.material.transparent) m.renderOrder = -2; });
  const pos = [], s0 = 3.3, s1 = 13.1, n = 40;
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n;
    const p = (s, k) => [sd * (C + k * (wl(s) - 0.005)), 0.06, -s];
    const q = [p(a, -sd), p(a, sd), p(b, sd), p(b, -sd)];            // counter-clockwise from above
    for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const mask = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ name: 'cat50-sea-mask', colorWrite: false }));
  mask.name = 'sea-mask';
  mask.renderOrder = -1;
  out.navMesh.add(mask);
}

export function build(shared) {
  const K = new Kit(), { M, F } = paint(shared);
  K.window(() => buildHulls(K, M, F));
  buildExterior(K, M, F);
  K.below(() => buildInterior(K, M, F), Y.sole);
  const out = K.build();
  keepSeaOut(out);
  out.group.name = 'cruisingcat50';
  return { ...out, places: PLACES, spec: SPEC };
}
