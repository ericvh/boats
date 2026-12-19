// Dufour 54, three-cabin owner's version (deep keel, self-tacking jib, longitudinal galley): the places to visit.
// The model is built by ../dufour48/assemble.js from this boat's own lines.js.

import * as L from './lines.js';
import { assemble } from '../dufour48/assemble.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.85, s: 3.2, y: 0.9, heading: 0 },
  { id: 'helm', label: 'Starboard wheel', t: 1.32, s: 1.15, y: 0.9, heading: 0 },
  { id: 'platform', label: 'Bathing platform', t: 0.3, s: -0.55, y: 0.45, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.1, s: 5.75, y: -0.3, heading: 15 },
  { id: 'galley', label: 'Galley (photo 08)', t: 0.35, s: 9.6, y: -0.3, heading: 90 },
  { id: 'settee', label: 'Saloon settee (photo 03)', t: -0.55, s: 6.85, y: -0.3, heading: 90 },
  { id: 'sofa', label: 'Port sofa (photo 05)', t: 0.3, s: 7.4, y: -0.3, heading: -105 },
  { id: 'office', label: 'Port room', t: -1.35, s: 5.25, y: -0.24, heading: -60 },
  { id: 'table', label: 'Saloon table', t: 0.1, s: 8.4, y: -0.3, heading: 140 },
  { id: 'saloonaft', label: 'Saloon, looking aft (photo 01)', t: 0.1, s: 10.75, y: -0.3, heading: 180 },
  { id: 'head', label: 'Second head', t: 1.4, s: 5.2, y: -0.24, heading: 120 },
  { id: 'portaft', label: 'Port aft cabin, from its door', t: -0.82, s: 5.45, y: -0.3, heading: 180 },
  { id: 'stbdaft', label: 'Starboard aft cabin, from its door', t: 0.82, s: 5.45, y: -0.3, heading: 180 },
  { id: 'owner', label: 'Owner’s cabin', t: 0, s: 11.7, y: -0.16, heading: 0 },
  { id: 'ensuite', label: 'Owner’s shower and WC', t: -0.1, s: 11.75, y: -0.16, heading: -90 },
  { id: 'sidedeck', label: 'Side deck', t: 2.15, s: 6.6, y: 1.42, heading: 0 },
  { id: 'cabintop', label: 'Cabin top, looking aft', t: 0.6, s: 8.8, y: 1.85, heading: 180 },
  { id: 'foredeck', label: 'Foredeck', t: 0.3, s: 14.4, y: 1.65, heading: 0 },
];

export function build(M) {
  return assemble(M, L, PLACES, 'dufour54');
}
