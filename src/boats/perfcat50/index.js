// Performance cat 50 - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y, C, wl } from './lines.js';
import { finishes } from './mats.js';
import { buildHulls, range } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildInterior } from './interior.js';
import { cbox } from './parts.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.1, s: 3.0, y: 1.0, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: -0.1, s: 5.9, y: 1.0, heading: -15 },
  { id: 'galley', label: 'Galley', t: 1.1, s: 6.52, y: 1.0, heading: 100 },
  { id: 'nav', label: 'Nav station', t: 0.45, s: 7.15, y: 1.0, heading: 12 },
  { id: 'helm', label: 'Upper helm', t: 2.1, s: 4.62, y: 2.0, heading: 0 },
  { id: 'lowerhelm', label: 'Lower helm', t: 0.95, s: 4.62, y: 1.0, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 0.7, s: 11.0, y: 2.02, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: -3.3, s: 6.2, y: 1.88, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.85, s: 9.6, y: -0.12, heading: -35 },
  { id: 'dressing', label: 'Owner’s desk', t: 2.8, s: 7.2, y: -0.12, heading: 165 },
  { id: 'bath', label: 'Owner’s bath', t: 2.85, s: 5.2, y: -0.12, heading: 180 },
  { id: 'pfwd', label: 'Port fwd cabin', t: -2.85, s: 9.6, y: -0.12, heading: 35 },
  { id: 'paft', label: 'Port aft cabin', t: -2.75, s: 5.65, y: -0.12, heading: 180 },
  { id: 'phead', label: 'Guest head', t: -2.52, s: 6.62, y: -0.12, heading: -72 },
  { id: 'swim', label: 'Transom steps', t: 2.8, s: 0.45, y: 0.4, heading: 0 },
];

/** Waterplane of each hull over the accommodation: the cabin soles lie 0.12 m below the waterline. */
const dry = [-1, 1].map((sd) => {
  const ss = range(3.02, 13.55, 0.35);
  return [...ss.map((s) => [sd * (C + wl(s) - 0.03), s]), ...ss.reverse().map((s) => [sd * (C - wl(s) + 0.03), s])];
});

export function build(M) {
  const K = new Kit(), X = finishes(M), S = X.shared; // S: the common materials, a few swapped for this boat's
  K.rbox = (t0, t1, s0, s1, y0, y1, mat, r = 0.05) => cbox(K, t0, t1, s0, s1, y0, y1, mat, r, 3);   // same shape as the kit's, a quarter of the triangles
  K.window(() => buildHulls(K, S, X));
  buildExterior(K, S, X);
  K.below(() => buildInterior(K, S, X), Y.sole);
  const out = K.build();
  out.group.name = 'perfcat50';
  return { ...out, places: PLACES, spec: SPEC, dry };
}
