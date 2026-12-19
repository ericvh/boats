// Dinghy 15 (two-person planing dinghy, daggerboard, asymmetric spinnaker) - assembles the model.
// Sources, and what is traced or estimated: NOTES.md.
//
// An open boat: no cabin, so no interior, no `saloon` place and no `dry` outline (the cockpit
// floor is above the waterline and the hull is closed beneath it; the transom is closed, with scuppers).

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { tex, rng } from '../../materials.js';
import { SPEC } from './lines.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildRig } from './rig.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: -0.28, s: 1.75, y: 0.06, heading: 0 },
  { id: 'helm', label: 'Helm, on the starboard tank', t: 0.62, s: 1.0, y: 0.4, heading: 0 },
  { id: 'crew', label: 'Crew, on the port tank', t: -0.62, s: 2.0, y: 0.42, heading: 0 },
  { id: 'hiking', label: 'Hiking out to starboard', t: 0.72, s: 1.8, y: 0.42, heading: 90 },
  { id: 'board', label: 'Daggerboard case', t: 0.24, s: 2.3, y: 0.06, heading: 0 },
  { id: 'transom', label: 'Transom, looking forward', t: 0, s: 0.25, y: 0.06, heading: 0 },
  { id: 'foredeck', label: 'Foredeck, by the mast', t: 0.15, s: 3.25, y: 0.46, heading: 0 },
  { id: 'bow', label: 'Bow, looking aft', t: 0, s: 4.1, y: 0.49, heading: 180 },
];

/** Moulded non-skid: a fine pattern of raised dimples, as a colour and bump map. UVs are in metres. */
function dimples(seed) {
  return tex(128, 0.06, 0.06, (g, n) => {
    const r = rng(seed), k = 8, w = n / k;
    g.fillStyle = '#dedede'; g.fillRect(0, 0, n, n);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { g.beginPath(); g.arc((i + 0.5 + (j % 2) * 0.5) * w, (j + 0.5) * w, w * 0.3, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.05})`; g.fillRect(r() * n, r() * n, 1, 1); }
  });
}

function makeMats() {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name, shadowSide: THREE.DoubleSide });
  const ns = dimples(15);
  return {
    bottom: std('dinghy15-bottom', { color: 0xf0efea, roughness: 0.3 }),
    accent: std('dinghy15-accent', { color: 0x1d5fa8, roughness: 0.35 }),
    deck: std('dinghy15-deck', { color: 0xe6e7e3, map: ns, bumpMap: ns, bumpScale: 0.8, roughness: 0.9 }),
    line: std('dinghy15-line', { color: 0xc0392b, roughness: 0.85 }),
    foil: std('dinghy15-foil', { color: 0x1b1d20, roughness: 0.35, side: THREE.DoubleSide }),
    strap: std('dinghy15-strap', { color: 0x1f2b44, roughness: 0.9 }),
    mainsail: std('dinghy15-sail', { color: 0xdcdcd4, roughness: 0.85 }),
  };
}

export function build(M) {
  const K = new Kit(), C = makeMats();
  buildHull(K, M, C);
  buildDeck(K, M, C);
  buildRig(K, M, C);
  const out = K.build();
  out.group.name = 'dinghy15';
  return { ...out, places: PLACES, spec: SPEC };
}
