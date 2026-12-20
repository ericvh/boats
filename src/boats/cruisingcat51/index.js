// Cruising cat 51 - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y, C, wl } from './lines.js';
import { buildHulls } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildInterior } from './interior.js';
import { cat51Finishes } from './finishes.js';
import { paints } from './paint.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.35, s: 3.4, y: 1.1, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.2, s: 6.7, y: 1.1, heading: 20 },
  { id: 'galley', label: 'Galley', t: -1.15, s: 6.7, y: 1.1, heading: -70 },
  { id: 'helm', label: 'Helm', t: 1.7, s: 4.9, y: 2.25, heading: 0 },
  { id: 'lounge', label: 'Lounge deck', t: -0.75, s: 4.6, y: 3.2, heading: 160 },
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

/** V (optional) builds a sister version on this boat: { id, places, spec, fly, boom } (see exterior.js and ../cruisingcat51fly/). */
/**
 * Waterplane of each hull, just inside the skin, from the transom steps to the bow lockers. The cabin soles are 5 cm above the
 * water as she comes from the yard, but under it once she is loaded for a passage (her Load option floats her 8 cm deeper).
 */
const dry = [-1, 1].map((sd) => {
  const ss = Array.from({ length: 33 }, (_, i) => 1.3 + i * 0.4);
  return [...ss.map((s) => [sd * (C - wl(s) + 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C + wl(s) - 0.02), s])];
});

export function buildCat51(M, V = {}) {
  const K = new Kit();
  const F = cat51Finishes(M);   // colours measured from photographs of the real boat
  paints(K, F.atlas);
  K.window(() => buildHulls(K, F));
  buildExterior(K, F, V);
  K.below(() => buildInterior(K, F), Y.sole);
  const out = K.build();
  out.group.name = V.id || 'cruisingcat51';
  return { ...out, places: V.places || PLACES, spec: { ...SPEC, short: 'Cruising cat 51', ...V.spec }, dry };
}

export const build = (M) => buildCat51(M);
