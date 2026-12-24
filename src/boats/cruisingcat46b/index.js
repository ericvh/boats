// Cruising cat 46, B - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y } from './lines.js';
import { buildHulls } from './hull.js';
import { buildHouse } from './house.js';
import { buildCockpits } from './cockpit.js';
import { buildRig } from './rig.js';
import { buildSaloon } from './saloon.js';
import { buildCabins, dryOutlines } from './cabins.js';
import { finishes } from './finishes.js';
import { tune } from '../cruisingcat48/parts.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.75, s: 1.9, y: 1.2, heading: -8 },
  { id: 'saloon', label: 'Saloon', t: 0.75, s: 5.1, y: 1.2, heading: -12 },
  { id: 'galley', label: 'Galley', t: 0.6, s: 7.1, y: 1.2, heading: 20 },
  { id: 'nav', label: 'Chart table', t: -0.6, s: 7.5, y: 1.2, heading: -35 },
  { id: 'forward', label: 'Forward cockpit', t: -0.6, s: 9.6, y: 1.38, heading: 20 },
  { id: 'helm', label: 'Helm', t: 1.92, s: 3.55, y: 2.3, heading: 0 },
  { id: 'lounge', label: 'Roof lounge', t: -0.75, s: 4.95, y: 3.5, heading: 190 },
  { id: 'foredeck', label: 'Foredeck', t: 0.15, s: 11.4, y: 2.13, heading: 190 },
  { id: 'sidedeck', label: 'Side deck', t: -3.15, s: 6.4, y: 2.15, heading: 0 },
  { id: 'swim', label: 'Transom steps', t: 2.7, s: 0.2, y: 0.36, heading: -20 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.65, s: 5.7, y: -0.1, heading: 185 },
  { id: 'bath', label: 'Owner’s bath', t: 2.6, s: 6.85, y: -0.1, heading: 25 },
  { id: 'sfwd', label: 'Stbd fwd cabin', t: 2.6, s: 9.0, y: -0.1, heading: -20 },
  { id: 'paft', label: 'Port aft cabin', t: -2.4, s: 4.45, y: -0.1, heading: 190 },
  { id: 'phead', label: 'Port head', t: -2.78, s: 5.65, y: -0.1, heading: -70 },
  { id: 'utility', label: 'Utility room', t: -2.4, s: 8.6, y: -0.1, heading: -12 },
];

export function build(M) {
  const K = tune(new Kit()), F = finishes(M);
  K.window(() => buildHulls(K, F));
  buildHouse(K, F);
  buildCockpits(K, F);
  buildRig(K, F);
  K.below(() => { buildSaloon(K, F); buildCabins(K, F); }, Y.sole);
  const out = K.build();
  out.group.name = 'cruisingcat46b';
  return { ...out, places: PLACES, spec: SPEC, dry: dryOutlines(), topsides: F.gel.base };
}
