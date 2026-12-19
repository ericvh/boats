// HH Catamarans HH52-OCF - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y, C, wl } from './lines.js';
import { finishes } from './finishes.js';
import { buildHulls } from './hull.js';
import { buildDeckhouse } from './deckhouse.js';
import { buildSaloon } from './saloon.js';
import { buildCabins } from './cabins.js';
import { buildRig } from './rig.js';
import { range, outfit } from './util.js';

/** t = metres to starboard, s = metres forward of the transom, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: -0.5, s: 2.95, y: 0.95, heading: 8 },
  { id: 'saloon', label: 'Saloon', t: -0.5, s: 5.5, y: 0.95, heading: -4 },
  { id: 'galley', label: 'Galley', t: 0.85, s: 6.05, y: 0.95, heading: 140 },
  { id: 'dinette', label: 'Dinette', t: -0.55, s: 6.95, y: 0.95, heading: -125 },
  { id: 'helm', label: 'Inside helm', t: 0.0, s: 6.82, y: 0.95, heading: 0 },
  { id: 'pit', label: 'Forward cockpit', t: -0.45, s: 8.25, y: 0.95, heading: 12 },
  { id: 'foredeck', label: 'Foredeck', t: 1.1, s: 11.6, y: 1.9, heading: 168 },
  { id: 'tiller', label: 'Aft tiller seat', t: 2.95, s: 3.55, y: 1.83, heading: 12 },
  { id: 'sidedeck', label: 'Side deck', t: -3.2, s: 6.2, y: 1.92, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: -2.92, s: 5.75, y: -0.17, heading: 180 },
  { id: 'dressing', label: 'Owner’s passage', t: -2.94, s: 6.6, y: -0.17, heading: 2 },
  { id: 'bath', label: 'Owner’s head', t: -2.9, s: 9.45, y: -0.17, heading: 10 },
  { id: 'saft', label: 'Stbd aft cabin', t: 2.65, s: 5.7, y: -0.17, heading: 178 },
  { id: 'shead', label: 'Shared head', t: 2.95, s: 6.35, y: -0.17, heading: 22 },
  { id: 'sfwd', label: 'Stbd forward cabin', t: 2.55, s: 9.4, y: -0.17, heading: 6 },
  { id: 'swim', label: 'Transom steps', t: -2.8, s: 0.55, y: 0.35, heading: 12 },
];

/** Waterplane of each hull, just inside the skin: cabin soles lie below the waterline. */
const dry = [-1, 1].map((sd) => {
  const ss = range(3.1, 11.8, 0.4);
  return [...ss.map((s) => [sd * (C(s) - wl(s) + 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C(s) + wl(s) - 0.02), s])];
});

const HELM = [0, 6.82, 2.9];   // steered from inside: what is this near is seen from there

export function build(shared) {
  const K = outfit(new Kit()), M = finishes(shared);
  K.window(() => buildHulls(K, M));
  buildDeckhouse(K, M);
  buildRig(K, M);
  K.below(() => buildSaloon(K, M), Y.sole, HELM);
  K.below(() => buildCabins(K, M), Y.sole, HELM);
  const out = K.build();
  out.group.name = 'hh52ocf';
  return { ...out, places: PLACES, spec: SPEC, dry };
}
