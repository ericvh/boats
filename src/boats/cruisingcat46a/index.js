// Cruising cat 46, A - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y, C, wl } from './lines.js';
import { buildHulls } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildInterior } from './interior.js';
import { FLY, HELM } from './flybridge.js';
import { cat46Finishes } from './finishes.js';
import { paints } from '../cruisingcat51/paint.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.6, s: 2.6, y: Y.sole, heading: -12 },
  { id: 'saloon', label: 'Saloon', t: 0.45, s: 6.1, y: Y.sole, heading: 20 },
  { id: 'galley', label: 'Galley', t: -0.95, s: 6.4, y: Y.sole, heading: -115 },
  { id: 'nav', label: 'Navigation desk', t: -0.5, s: 7.4, y: Y.sole, heading: -35 },
  { id: 'helm', label: 'Helm', t: -0.35, s: 5.1, y: HELM, heading: 0 },
  { id: 'fly', label: 'Flybridge', t: 1.7, s: 2.6, y: FLY, heading: -35 },
  { id: 'foredeck', label: 'Foredeck cockpit', t: 0, s: 10.2, y: 1.4, heading: 180 },
  { id: 'sidedeck', label: 'Side deck', t: -3.4, s: 6.9, y: 1.9, heading: 0 },
  { id: 'swim', label: 'Transom steps', t: 2.9, s: 0.32, y: 0.45, heading: -15 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.75, s: 4.85, y: Y.hullSole, heading: 172 },
  { id: 'study', label: 'Owner’s lounge', t: 2.7, s: 7.35, y: Y.hullSole, heading: 155 },
  { id: 'bath', label: 'Owner’s bath', t: 2.65, s: 9.2, y: Y.hullSole, heading: -12 },
  { id: 'paft', label: 'Port aft cabin', t: -2.75, s: 4.85, y: Y.hullSole, heading: 188 },
  { id: 'phead', label: 'Port aft bath', t: -3.05, s: 5.65, y: Y.hullSole, heading: -30 },
  { id: 'pfwd', label: 'Port fwd cabin', t: -2.65, s: 9.2, y: Y.hullSole, heading: 8 },
];

/** Waterplane of each hull, just inside the skin, from the transom steps to the bow lockers: the cabin soles go under the water once she is loaded. */
const dry = [-1, 1].map((sd) => {
  const ss = Array.from({ length: 28 }, (_, i) => 1.3 + i * 0.4);
  return [...ss.map((s) => [sd * (C - wl(s) + 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C + wl(s) - 0.02), s])];
});

export function build(M) {
  const K = new Kit(), F = cat46Finishes(M);
  paints(K, F.atlas);
  K.window(() => buildHulls(K, F));
  buildExterior(K, F);
  K.below(() => buildInterior(K, F), Y.sole);
  const out = K.build();
  out.group.name = 'cruisingcat46a';
  return { ...out, places: PLACES, spec: SPEC, dry };
}
