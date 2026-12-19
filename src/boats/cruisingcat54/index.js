// Cruising cat 54, owner's version. The Cruising cat 54 shares its hull, deck and layout with the Cruising cat 50,
// so the model is built by the Cruising cat 50 modules with the Cruising cat 54's own parts swapped in.

import { Kit } from '../../kit.js';
import { buildHulls } from '../cruisingcat50/hull.js';
import { buildExterior } from '../cruisingcat50/exterior.js';
import { buildInterior } from '../cruisingcat50/interior.js';
import { SPEC, DRY, STEPS } from './lines.js';
import { Y } from '../cruisingcat50/lines.js';
import { paint } from './finishes.js';
import { HULL } from './hull.js';
import { EXTERIOR } from './exterior.js';
import { INTERIOR, televisionLift } from './interior.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: -0.35, s: 2.4, y: 1.2, heading: 12 },
  { id: 'saloon', label: 'Saloon', t: 0.75, s: 6.5, y: 1.2, heading: -8 },
  { id: 'galley', label: 'Galley', t: -0.2, s: 8.2, y: 1.2, heading: -140 },
  { id: 'nav', label: 'Nav station', t: -1.2, s: 8.6, y: 1.2, heading: -15 },
  { id: 'helm', label: 'Helm', t: -1.68, s: 5.2, y: 2.15, heading: 0 },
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
  { id: 'swim', label: 'Swim platform', t: 2.9, s: 0.45, y: STEPS[0], heading: 0 },
];

export function build(shared) {
  const K = new Kit(), { M, F } = paint(shared);
  K.window(() => buildHulls(K, M, F, HULL));
  buildExterior(K, M, F, EXTERIOR);
  K.below(() => buildInterior(K, M, F, INTERIOR), Y.sole);
  televisionLift(K, F);
  const out = K.build();
  out.group.name = 'cruisingcat54';
  return { ...out, places: PLACES, spec: SPEC, dry: DRY };
}
