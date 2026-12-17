// Windelo 54 - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, C, wl } from './lines.js';
import { range } from './util.js';
import { finishes } from './finishes.js';
import { buildHulls } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildNacelle } from './nacelle.js';
import { buildCabins } from './cabins.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Aft cockpit', t: -0.36, s: 1.3, y: 1.17, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: -0.36, s: 3.2, y: 1.17, heading: 25 },
  { id: 'galley', label: 'Galley', t: 1.2, s: 5.45, y: 1.17, heading: 0 },
  { id: 'chart', label: 'Chart table', t: -0.75, s: 6.6, y: 1.17, heading: -120 },
  { id: 'helm', label: 'Forward cockpit', t: -0.5, s: 7.4, y: 1.17, heading: 15 },
  { id: 'wheel', label: 'Starboard wheel', t: 1.42, s: 7.78, y: 1.17, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 1.2, s: 10.2, y: 2.25, heading: -10 },
  { id: 'sidedeck', label: 'Side deck', t: -3.4, s: 5.0, y: 2.05, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: -2.75, s: 5.75, y: 0, heading: 190 },
  { id: 'office', label: 'Owner’s office', t: -2.75, s: 6.6, y: 0, heading: -25 },
  { id: 'bath', label: 'Owner’s bathroom', t: -2.95, s: 9.8, y: 0, heading: 5 },
  { id: 'saft', label: 'Stbd aft cabin', t: 2.85, s: 5.05, y: 0, heading: 180 },
  { id: 'swc', label: 'Guest shower', t: 2.62, s: 9.14, y: 0, heading: 176 },
  { id: 'sfwd', label: 'Stbd fwd cabin', t: 2.75, s: 9.65, y: 0, heading: 5 },
  { id: 'swim', label: 'Transom step', t: 2.8, s: 0.32, y: 0.47, heading: 0 },
];

export function build(M) {
  const K = new Kit(), W = finishes();
  buildHulls(K, M, W);
  buildExterior(K, M, W);
  buildNacelle(K, M, W);
  buildCabins(K, M, W);
  const out = K.build();
  out.group.name = 'windelo54';
  // The cabin soles are level with the sea, so tell the viewer which water not to draw (see src/seamask.js).
  const ss = range(2.86, 12.54, 0.4);
  const dry = [-1, 1].map((sd) => [
    ...ss.map((s) => [sd * (C + wl(s) - 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C - wl(s) + 0.02), s]),
  ]);
  return { ...out, dry, places: PLACES, spec: { ...SPEC, short: 'Windelo 54' } };
}
