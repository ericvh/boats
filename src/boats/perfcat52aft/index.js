// Performance cat 52, aft helm - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y, C, wl } from './lines.js';
import { finishes } from './finishes.js';
import { buildHulls, range } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildInterior } from './interior.js';
import { cbox } from '../perfcat50/parts.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: -0.6, s: 3.1, y: 1.0, heading: 5 },
  { id: 'saloon', label: 'Saloon', t: -0.2, s: 6.0, y: 1.0, heading: 25 },
  { id: 'galley', label: 'Galley', t: -1.2, s: 6.5, y: 1.0, heading: 190 },
  { id: 'nav', label: 'Chart table', t: -1.05, s: 7.45, y: 1.0, heading: -20 },
  { id: 'helm', label: 'Helm', t: 2.98, s: 4.2, y: 1.78, heading: 0 },
  { id: 'porthelm', label: 'Port lookout seat', t: -3.0, s: 4.3, y: 1.78, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 0.7, s: 10.2, y: 1.95, heading: 0 },
  { id: 'trampoline', label: 'Trampoline', t: -1.2, s: 13.2, y: 1.83, heading: 180 },
  { id: 'sidedeck', label: 'Side deck', t: -3.3, s: 6.4, y: 1.84, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.8, s: 5.7, y: -0.12, heading: 180 },
  { id: 'dressing', label: 'Owner’s desk', t: 2.8, s: 7.2, y: -0.12, heading: 165 },
  { id: 'bath', label: 'Owner’s head', t: 2.75, s: 9.55, y: -0.12, heading: 20 },
  { id: 'paft', label: 'Port aft cabin', t: -2.75, s: 5.65, y: -0.12, heading: 180 },
  { id: 'phead', label: 'Guest head', t: -2.6, s: 6.72, y: -0.12, heading: -90 },
  { id: 'pfwd', label: 'Port fwd cabin', t: -2.75, s: 9.5, y: -0.12, heading: 0 },
  { id: 'swim', label: 'Transom steps', t: 2.8, s: 0.45, y: 0.4, heading: 0 },
];

/** Waterplane of each hull over the accommodation: the cabin soles lie 0.12 m below the waterline. */
const dry = [-1, 1].map((sd) => {
  const ss = range(3.02, 12.6, 0.35);
  return [...ss.map((s) => [sd * (C + wl(s) - 0.03), s]), ...ss.reverse().map((s) => [sd * (C - wl(s) + 0.03), s])];
});

export function build(M) {
  const K = new Kit(), X = finishes(M), S = X.shared; // S: the common materials, a few swapped as on the Performance cat 50
  K.rbox = (t0, t1, s0, s1, y0, y1, mat, r = 0.05) => cbox(K, t0, t1, s0, s1, y0, y1, mat, r, 3);   // same shape as the kit's, a quarter of the triangles
  K.window(() => buildHulls(K, S, X));
  buildExterior(K, S, X);
  K.below(() => buildInterior(K, S, X), Y.sole);
  const out = K.build();
  out.group.name = 'perfcat52aft';
  return { ...out, places: PLACES, spec: SPEC, dry };
}
