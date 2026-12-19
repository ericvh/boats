// Performance cat 54 with the U-shaped galley: what is particular to this version, and the places to visit.
// The L-shaped galley is a boat of its own: ../perfcat54l/.

import { assemble } from './assemble.js';
import { saloon } from './saloon.js';
import { afterCabin } from './aftcabin.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
const PLACES = [
  { id: 'cockpit', label: 'Aft cockpit', t: 0.5, s: 1.3, y: 1.17, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.55, s: 3.3, y: 1.17, heading: -20 },
  { id: 'galley', label: 'Galley', t: 1.8, s: 3.95, y: 1.17, heading: 10 },
  { id: 'chart', label: 'Chart table', t: -0.75, s: 6.6, y: 1.17, heading: -120 },
  { id: 'helm', label: 'Forward cockpit', t: -0.5, s: 7.4, y: 1.17, heading: 15 },
  { id: 'wheel', label: 'Starboard wheel', t: 1.42, s: 7.78, y: 1.17, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 1.2, s: 10.2, y: 2.25, heading: -10 },
  { id: 'sidedeck', label: 'Side deck', t: -3.4, s: 5.0, y: 2.05, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: -2.75, s: 5.75, y: 0, heading: 190 },
  { id: 'office', label: 'Owner’s office', t: -2.75, s: 6.6, y: 0, heading: -25 },
  { id: 'bath', label: 'Owner’s bathroom', t: -2.95, s: 9.8, y: 0, heading: 5 },
  { id: 'saft', label: 'Stbd aft cabin', t: 2.95, s: 5.9, y: 0, heading: 180 },
  { id: 'swc', label: 'Guest shower', t: 2.62, s: 9.14, y: 0, heading: 176 },
  { id: 'sfwd', label: 'Stbd fwd cabin', t: 2.75, s: 9.65, y: 0, heading: 5 },
  { id: 'swim', label: 'Transom step', t: 2.8, s: 0.32, y: 0.47, heading: 0 },
];

const V = {
  id: 'perfcat54', name: 'Performance cat 54, U galley', short: 'Performance cat 54 U', layout: 'Yachting, owner’s hull to port, 3 cabins, U-shaped galley',
  doors: { frames: [-2.55, -1.72, -0.87, -0.02, 0.98, 1.75, 2.55], open: 3 },
  stairs: { port: { s: [6.25, 6.97], landing: 3.3, rail: 6.92 }, stbd: { s: [6.25, 6.97], landing: 3.3, rail: 6.92 } },
  bulkheadWindow: [1.42, 2.18, 2.3, 2.94],
  saloon, afterCabin, places: PLACES,
};

export const build = (M) => assemble(M, V);
