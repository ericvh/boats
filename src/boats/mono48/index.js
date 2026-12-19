// Monohull 48, three-cabin owner's version (deep keel, longitudinal galley): the places to visit.
// The model is built by assemble.js from lines.js; the Monohull 54, A shares the same builders.

import * as L from './lines.js';
import { assemble } from './assemble.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.8, s: 2.9, y: 0.85, heading: 0 },
  { id: 'helm', label: 'Starboard wheel', t: 1.2, s: 1.0, y: 0.85, heading: 0 },
  { id: 'platform', label: 'Bathing platform', t: 0.3, s: -0.5, y: 0.42, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.2, s: 6.2, y: -0.25, heading: 15 },
  { id: 'galley', label: 'Galley', t: -0.4, s: 5.9, y: -0.25, heading: -55 },
  { id: 'table', label: 'Saloon table', t: 0.1, s: 9.5, y: -0.25, heading: 160 },
  { id: 'saloonaft', label: 'Saloon, looking aft', t: 0.25, s: 9.6, y: -0.25, heading: 180 },
  { id: 'head', label: 'Second head', t: 1.0, s: 6.05, y: -0.2, heading: 40 },
  { id: 'portaft', label: 'Port aft cabin', t: -1.25, s: 5.25, y: -0.2, heading: 180 },
  { id: 'stbdaft', label: 'Starboard aft cabin', t: 1.25, s: 5.25, y: -0.2, heading: 180 },
  { id: 'owner', label: 'Owner’s cabin', t: 0, s: 10.6, y: -0.05, heading: 0 },
  { id: 'ensuite', label: 'Owner’s shower and WC', t: 0.1, s: 10.7, y: -0.05, heading: 90 },
  { id: 'sidedeck', label: 'Side deck', t: 2.0, s: 6.0, y: 1.34, heading: 0 },
  { id: 'cabintop', label: 'Cabin top, looking aft', t: 0.6, s: 8.0, y: 1.82, heading: 180 },
  { id: 'foredeck', label: 'Foredeck', t: 0.3, s: 13.1, y: 1.55, heading: 0 },
];

export function build(M) {
  return assemble(M, L, PLACES, 'mono48');
}
