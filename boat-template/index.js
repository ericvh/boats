// Example 30: assembles the model. A copy of this folder is a new boat: see AGENTS.md.
//
// The site loads this file and calls build(M). It also reads SAILING (the physics) and, once
// you have made them, POLARS (the speeds the crew aims for).

import { Kit } from 'boats/kit.js';           // shared code from the main repository, through the page's import map
import { SPEC } from './lines.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildCabin, dryOutline } from './cabin.js';
import { buildRig } from './rig.js';

export { SAILING } from './sailing.js';
export { POLARS } from './polars.js';

/** Where a visitor can go: t to starboard, s forward of the stern, y the rough floor height, heading degrees clockwise from the bow. The first is where they start. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0, s: 1.9, y: 0.5, heading: 0 },
  { id: 'helm', label: 'Helm', t: 0, s: 0.4, y: 0.5, heading: 0 },
  { id: 'companionway', label: 'Foot of the companionway', t: 0, s: 3.5, y: -0.15, heading: 180 },
  { id: 'saloon', label: 'Saloon', t: 0, s: 4.1, y: -0.15, heading: 0 },
  { id: 'galley', label: 'Galley', t: -0.2, s: 4.2, y: -0.15, heading: -150 },
  { id: 'vberth', label: 'V-berth', t: 0, s: 6.9, y: 0.32, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: 1.25, s: 4.0, y: 1.02, heading: 0 },
  { id: 'cabintop', label: 'Cabin top, looking aft', t: 0.35, s: 5.6, y: 1.7, heading: 180 },
  { id: 'foredeck', label: 'Foredeck', t: 0, s: 7.6, y: 1.15, heading: 0 },
];

export function build(M) {          // M: the shared materials (src/materials.js)
  const K = new Kit();
  buildHull(K, M);
  buildDeck(K, M);
  K.below(() => buildCabin(K, M));      // the simulator leaves out its small pieces while nobody is near
  buildRig(K, M);
  const out = K.build();
  out.group.name = 'example30';
  return { ...out, places: PLACES, spec: SPEC, dry: [dryOutline()] };
}
