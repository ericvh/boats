// Cruising cat 51, flybridge: the Cruising cat 51 (../cruisingcat51/) with the flybridge deck in place of the lounge deck.
// What is particular to this version is in flybridge.js; everything else is the Cruising cat 51 model. See NOTES.md.

import { buildCat51 } from '../cruisingcat51/index.js';
import { flybridge, cockpitStairs, FLY } from './flybridge.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.35, s: 3.4, y: 1.1, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.2, s: 6.7, y: 1.1, heading: 20 },
  { id: 'galley', label: 'Galley', t: -1.15, s: 6.7, y: 1.1, heading: -70 },
  { id: 'helm', label: 'Helm', t: 0.6, s: 5.75, y: FLY, heading: -25 },
  { id: 'fly', label: 'Flybridge', t: 0.8, s: 4.5, y: FLY, heading: 200 },
  { id: 'foredeck', label: 'Foredeck', t: 0, s: 12.3, y: 2.1, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: -3.5, s: 7.5, y: 2.25, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: -2.75, s: 5.6, y: 0.05, heading: 180 },
  { id: 'study', label: 'Owner’s lounge', t: -2.65, s: 7.7, y: 0.05, heading: -120 },
  { id: 'bath', label: 'Owner’s bath', t: -2.75, s: 10.5, y: 0.05, heading: 25 },
  { id: 'saft', label: 'Stbd aft cabin', t: 2.55, s: 3.9, y: 0.05, heading: 0 },
  { id: 'smid', label: 'Stbd mid cabin', t: 2.8, s: 7.68, y: 0.05, heading: 180 },
  { id: 'sfwd', label: 'Stbd fwd cabin', t: 2.8, s: 10.0, y: 0.05, heading: -20 },
  { id: 'swim', label: 'Swim platform', t: 2.9, s: 0.32, y: 0.45, heading: 0 },
];

export const build = (M) => buildCat51(M, {
  id: 'cruisingcat51fly',
  places: PLACES,
  spec: { name: 'Cruising cat 51, flybridge', short: 'Cruising cat 51, flybridge', layout: 'Flybridge, owner’s version (owner’s hull to port, 4 cabins)' },
  fly: { deck: flybridge, cockpit: cockpitStairs },
  boom: { neck: 5.65, clew: 5.8 },         // raised to clear the flybridge hardtop (renders)
});
