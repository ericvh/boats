// Performance cat 46 - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y, C, S, wl, keepInside, cornered } from './lines.js';
import { finishes } from './finishes.js';
import { buildHulls, range } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildInterior } from './interior.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: -0.15, s: 2.95, y: 0.95, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: -0.2, s: 5.55, y: 0.95, heading: -12 },
  { id: 'galley', label: 'Galley', t: 0.12, s: 6.2, y: 0.95, heading: 78 },
  { id: 'nav', label: 'Nav station', t: 0.7, s: 6.75, y: 0.95, heading: 12 },
  { id: 'helm', label: 'Upper helm', t: 2.0, s: 4.3, y: 1.88, heading: 0 },
  { id: 'lowerhelm', label: 'Lower helm', t: 0.95, s: 4.6, y: 0.95, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 0.75, s: 10.5, y: 1.98, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: -3.2, s: 5.9, y: 1.88, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.8, s: 10.4, y: -0.13, heading: 215 },
  { id: 'dressing', label: 'Owner’s desk', t: 2.78, s: 7.15, y: -0.13, heading: 160 },
  { id: 'bath', label: 'Owner’s bath', t: 2.78, s: 5.3, y: -0.13, heading: 180 },
  { id: 'pfwd', label: 'Port fwd cabin', t: -2.82, s: 8.95, y: -0.13, heading: 35 },
  { id: 'paft', label: 'Port aft cabin', t: -2.8, s: 5.0, y: -0.13, heading: 180 },
  { id: 'phead', label: 'Guest head', t: -2.58, s: 6.98, y: -0.13, heading: 24 },
  { id: 'bow', label: 'Bow locker', t: 2.75, s: 11.2, y: -0.13, heading: 0 },
  { id: 'swim', label: 'Transom steps', t: 2.75, s: 0.5, y: 0.34, heading: 0 },
];

/** Waterplane of each hull over the accommodation: the cabin soles lie 0.13 m below the waterline. */
const dry = [-1, 1].map((sd) => {
  const ss = range(S.aft + 0.02, S.locker, 0.35);
  return [...ss.map((s) => [sd * (C + wl(s) - 0.03), s]), ...ss.reverse().map((s) => [sd * (C - wl(s) + 0.03), s])];
});

export function build(M) {
  const K = new Kit(), X = finishes(M), L = X.shared; // L: the common materials, a few swapped for this boat's
  K.window(() => buildHulls(K, L, X));
  buildExterior(K, L, X);
  // Nothing inside may show through the hull sides: stray corners are pulled in behind the lining.
  const { add, sheet } = K;
  K.add = (g, mat, o) => add.call(K, keepInside(g), mat, o);
  K.sheet = (s, pts, mat, o) => sheet.call(K, s, cornered(s, pts), mat, o);
  K.below(() => buildInterior(K, L, X), Y.sole);
  Object.assign(K, { add, sheet });
  const out = K.build();
  out.group.name = 'perfcat46';
  return { ...out, places: PLACES, spec: SPEC, dry };
}
