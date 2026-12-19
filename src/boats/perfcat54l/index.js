// Performance cat 54 with the L-shaped galley: what is particular to this version, and the places to visit.
// Everything else is shared with the U-shaped galley boat: ../perfcat54/.

import { assemble } from '../perfcat54/assemble.js';
import { saloon, PORT, STBD } from './saloon.js';
import { afterCabin } from './aftcabin.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
const PLACES = [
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

const V = {
  id: 'perfcat54l', name: 'Performance cat 54, L galley', short: 'Performance cat 54 L', layout: 'Yachting, owner’s hull to port, 3 cabins, L-shaped galley',
  doors: { frames: [-2.55, -1.69, -0.83, 0.11, 0.92, 1.74, 2.55], open: 2 },
  stairs: { port: { s: PORT, landing: 3.3, rail: PORT[1] - 0.05 }, stbd: { s: STBD, landing: 3.06, rail: STBD[0] + 0.05 } }, // starboard rail clear of the fridge
  saloon, afterCabin, places: PLACES,
};

export const build = (M) => assemble(M, V);
