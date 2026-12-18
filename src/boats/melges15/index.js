// Melges 15 (two-person planing dinghy, daggerboard, asymmetric spinnaker) - assembles the model.
// Sources, and what is traced or estimated: NOTES.md.
//
// An open boat: no cabin, so no interior, no `saloon` place and no `dry` outline (the cockpit
// floor is above the waterline and the hull is closed beneath it).

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { SPEC } from './lines.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildRig } from './rig.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0, s: 1.7, y: 0.06, heading: 0 },
  { id: 'helm', label: 'Helm, on the starboard tank', t: 0.62, s: 1.0, y: 0.4, heading: 0 },
  { id: 'crew', label: 'Crew, on the port tank', t: -0.62, s: 2.0, y: 0.42, heading: 0 },
  { id: 'hiking', label: 'Hiking out to starboard', t: 0.72, s: 1.8, y: 0.42, heading: 90 },
  { id: 'board', label: 'Daggerboard case', t: 0.18, s: 2.35, y: 0.06, heading: 0 },
  { id: 'transom', label: 'Open transom, looking forward', t: 0, s: 0.2, y: 0.06, heading: 0 },
  { id: 'foredeck', label: 'Foredeck, by the mast', t: 0.15, s: 3.25, y: 0.46, heading: 0 },
  { id: 'bow', label: 'Bow, looking aft', t: 0, s: 4.1, y: 0.49, heading: 180 },
];

function makeMats() {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name, shadowSide: THREE.DoubleSide });
  return {
    bottom: std('m15-bottom', { color: 0xf0efea, roughness: 0.3 }),
    accent: std('m15-accent', { color: 0x1d5fa8, roughness: 0.35 }),
    deck: std('m15-deck', { color: 0xdedfdb, roughness: 0.9 }),
    foil: std('m15-foil', { color: 0x1b1d20, roughness: 0.35, side: THREE.DoubleSide }),
    strap: std('m15-strap', { color: 0x1f2b44, roughness: 0.9 }),
    mainsail: std('m15-sail', { color: 0xdcdcd4, roughness: 0.85 }),
  };
}

export function build(M) {
  const K = new Kit(), C = makeMats();
  buildHull(K, M, C);
  buildDeck(K, M, C);
  buildRig(K, M, C);
  const out = K.build();
  out.group.name = 'melges15';
  return { ...out, places: PLACES, spec: SPEC };
}
