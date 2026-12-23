// Cruising cat 51, B: a second builder's 51-foot cruising catamaran, with a flybridge as standard and an upright, tall
// saloon. Assembles the model and lists the places to visit. See NOTES.md.

import { Kit } from '../../kit.js';
import { SPEC, Y, C, wl } from './lines.js';
import { buildHulls } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildInterior } from './interior.js';
import { cat51Finishes } from '../cruisingcat51/finishes.js';
import { paints } from '../cruisingcat51/paint.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.6, s: 3.2, y: Y.sole, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.55, s: 7.3, y: Y.sole, heading: -20 },
  { id: 'galley', label: 'Galley', t: -0.95, s: 6.9, y: Y.sole, heading: -80 },
  { id: 'nav', label: 'Nav desk', t: 0.7, s: 8.6, y: Y.sole, heading: 50 },
  { id: 'helm', label: 'Helm', t: 0, s: 6.78, y: Y.fly, heading: 0 },
  { id: 'fly', label: 'Flybridge', t: 0.3, s: 4.5, y: Y.fly, heading: 180 },
  { id: 'foredeck', label: 'Foredeck', t: 0, s: 13.4, y: 2.1, heading: 180 },
  { id: 'sidedeck', label: 'Side deck', t: 3.4, s: 7.5, y: 2.35, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.65, s: 5.65, y: Y.hullSole, heading: 180 },
  { id: 'study', label: 'Owner’s lounge', t: 2.65, s: 7.7, y: Y.hullSole, heading: 120 },
  { id: 'bath', label: 'Owner’s bath', t: 2.7, s: 11.0, y: Y.hullSole, heading: -25 },
  { id: 'paft', label: 'Port aft cabin', t: -2.55, s: 3.9, y: Y.hullSole, heading: 0 },
  { id: 'pmid', label: 'Port mid cabin', t: -2.8, s: 7.68, y: Y.hullSole, heading: 180 },
  { id: 'pfwd', label: 'Port fwd cabin', t: -2.8, s: 10.5, y: Y.hullSole, heading: 20 },
  { id: 'swim', label: 'Swim platform', t: 2.9, s: 0.32, y: 0.45, heading: 0 },
];

/** Waterplane of each hull, just inside the skin: the cabin soles lie under water once she is loaded for a passage. */
const dry = [-1, 1].map((sd) => {
  const ss = Array.from({ length: 33 }, (_, i) => 1.6 + i * 0.385);
  return [...ss.map((s) => [sd * (C - wl(s) + 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C + wl(s) - 0.02), s])];
});

export function build(M) {
  const K = new Kit(), F = cat51Finishes(M);   // the Cruising cat 51's palette: pale oak, dark sole, white counters, as this boat's reviews describe
  paints(K, F.atlas);
  K.window(() => buildHulls(K, F));
  buildExterior(K, F);
  K.below(() => buildInterior(K, F), Y.sole);
  const out = K.build();
  out.group.name = 'cruisingcat51b';
  return { ...out, places: PLACES, spec: { ...SPEC, short: 'Cruising cat 51, B' }, dry };
}
