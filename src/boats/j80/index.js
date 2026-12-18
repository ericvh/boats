// J/80 (fixed fin keel, retracting bowsprit, tiller, cuddy cabin) - assembles the model.
// Sources, and what is traced or estimated: NOTES.md.

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { SPEC } from './lines.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildCabin, dryOutline } from './cabin.js';
import { buildRig } from './rig.js';

// Cabin places give y a little under the sole: the walkthrough looks for the floor from 1.2 m above y,
// and the cabin top is lower than that over the sole.
/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0, s: 2.4, y: 0.34, heading: 0 },
  { id: 'helm', label: 'Helm, on the starboard rail', t: 0.7, s: 1.3, y: 0.56, heading: 0 },
  { id: 'trimmer', label: 'Trimmer, at the jib winch', t: -0.7, s: 2.9, y: 0.56, heading: 30 },
  { id: 'companionway', label: 'Companionway', t: 0, s: 3.6, y: 0.34, heading: 0 },
  { id: 'saloon', label: 'Cabin, looking forward', t: 0.2, s: 4.55, y: -0.25, heading: 0 },
  { id: 'aft', label: 'Cabin, looking aft', t: 0.18, s: 5.55, y: -0.25, heading: 180 },
  { id: 'vberth', label: 'V-berth', t: 0, s: 5.75, y: -0.25, heading: 0 },
  { id: 'sidedeck', label: 'Side deck, by the shrouds', t: -1.0, s: 4.7, y: 0.8, heading: 0 },
  { id: 'cabintop', label: 'Cabin top, looking aft', t: 0.4, s: 5.4, y: 1.05, heading: 180 },
  { id: 'foredeck', label: 'Foredeck', t: 0, s: 6.8, y: 0.88, heading: 0 },
  { id: 'bow', label: 'Bow, by the bowsprit', t: 0, s: 7.55, y: 0.95, heading: 0 },
  { id: 'transom', label: 'Stern, looking forward', t: -0.4, s: 0.3, y: 0.34, heading: 0 },
];

function makeMats() {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name, shadowSide: THREE.DoubleSide });
  return {
    stripe: std('j80-stripe', { color: 0xb3262c, roughness: 0.35 }),
    tiller: std('j80-tiller', { color: 0x7a5232, roughness: 0.5 }),
    trim: std('j80-trim', { color: 0x2a2c2e, roughness: 0.5 }),
    ply: std('j80-sole', { color: 0x9a8f80, roughness: 0.9 }),
    cushion: std('j80-cushion', { color: 0x2f4a66, roughness: 1 }),
    bagRed: std('j80-bag-red', { color: 0xa8302a, roughness: 0.95 }),
    bagBlue: std('j80-bag-blue', { color: 0x203a78, roughness: 0.95 }),
    mainsail: std('j80-mainsail', { color: 0xe9e6dc, roughness: 0.85 }),
    jib: std('j80-jib-bag', { color: 0x30343a, roughness: 0.9 }),
  };
}

export function build(M) {
  const K = new Kit(), C = makeMats();
  buildHull(K, M, C);
  buildDeck(K, M, C);
  buildCabin(K, M, C);
  buildRig(K, M, C);
  const out = K.build();
  out.group.name = 'j80';
  return { ...out, places: PLACES, spec: SPEC, dry: [dryOutline()] };
}
