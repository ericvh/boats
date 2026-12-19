// Cruising cat 48 - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y } from './lines.js';
import { buildHulls } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildDeck } from './deck.js';
import { buildInterior, dryOutlines } from './interior.js';
import { fpFinishes } from './finishes.js';
import { tune } from './parts.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.62, s: 2.5, y: 1.0, heading: -15 },
  { id: 'saloon', label: 'Saloon', t: 0.55, s: 6.6, y: 1.0, heading: -10 },
  { id: 'galley', label: 'Galley', t: -0.95, s: 7.9, y: 1.0, heading: 195 },
  { id: 'helm', label: 'Helm', t: 1.6, s: 4.6, y: 2.28, heading: 20 },
  { id: 'lounge', label: 'Lounge deck', t: 0.35, s: 4.7, y: 3.08, heading: 200 },
  { id: 'foredeck', label: 'Foredeck', t: 0.8, s: 11.6, y: 1.66, heading: 180 },
  { id: 'sidedeck', label: 'Side deck', t: -3.4, s: 6.9, y: 2.0, heading: 0 },
  { id: 'swim', label: 'Transom steps', t: 2.9, s: 0.3, y: 0.34, heading: -20 },
  { id: 'owner', label: 'Owner’s cabin', t: -2.9, s: 5.5, y: -0.05, heading: 165 },
  { id: 'study', label: 'Owner’s dressing room', t: -2.7, s: 8.9, y: -0.05, heading: 195 },
  { id: 'bath', label: 'Owner’s bath', t: -2.55, s: 9.45, y: -0.05, heading: 10 },
  { id: 'saft', label: 'Stbd aft cabin', t: 2.85, s: 5.2, y: -0.05, heading: 205 },
  { id: 'shead', label: 'Stbd aft head', t: 3.05, s: 5.98, y: -0.05, heading: 40 },
  { id: 'spass', label: 'Stbd passage', t: 2.5, s: 7.9, y: -0.05, heading: 180 },
  { id: 'sfwd', label: 'Stbd fwd cabin', t: 2.7, s: 9.5, y: -0.05, heading: -20 },
];

export function build(M) {
  const K = tune(new Kit());
  const F = fpFinishes(M);   // colours measured from photographs of the real boat
  K.window(() => buildHulls(K, F));
  buildExterior(K, F);
  buildDeck(K, F);
  K.below(() => buildInterior(K, F), Y.sole);
  const out = K.build();
  out.group.name = 'cruisingcat48';
  return { ...out, places: PLACES, spec: SPEC, dry: dryOutlines(), topsides: F.gel.base };   // topsides: the material of her own gelcoat (tinted gloss), for the paint in the simulator's Look page
}
