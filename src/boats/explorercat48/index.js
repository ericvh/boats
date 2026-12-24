// Explorer cat 48 - assembles the model and lists the places to visit.

import { Kit } from '../../kit.js';
import { SPEC, Y } from './lines.js';
import { buildHulls } from './hull.js';
import { buildDeck } from './deck.js';
import { buildRig } from './rig.js';
import { buildOutfit } from './outfit.js';
import { buildSaloon, DOWN } from './saloon.js';
import { buildCabins, dryOutlines } from './cabins.js';
import { buildLiving } from './living.js';
import { explorerFinishes } from './finishes.js';
import { paints } from '../cruisingcat51/paint.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Balcony cockpit', t: 0.75, s: 3.3, y: 1.0, heading: 200 },
  { id: 'saloon', label: 'Saloon', t: 0.3, s: 4.8, y: 1.0, heading: -5 },
  { id: 'galley', label: 'Galley', t: -2.05, s: 6.9, y: 0.85, heading: 165 },
  { id: 'nav', label: 'Chart table', t: -0.35, s: 7.3, y: 0.85, heading: -20 },
  { id: 'helm', label: 'Helm', t: 2.15, s: 3.45, y: 2.22, heading: 0 },
  { id: 'lounge', label: 'Roof cockpit', t: 0, s: 3.35, y: 2.95, heading: 180 },
  { id: 'sundeck', label: 'Sun deck', t: -0.6, s: 6.4, y: 3.22, heading: 20 },
  { id: 'foredeck', label: 'Foredeck', t: 0.6, s: 11.6, y: 1.3, heading: 185 },
  { id: 'sidedeck', label: 'Side deck', t: -3.6, s: 7.5, y: 1.47, heading: 0 },
  { id: 'swim', label: 'Swim platform', t: 2.95, s: 0.6, y: 0.18, heading: -12 },
  { id: 'owner', label: 'Owner’s cabin', t: 3.35, s: 5.95, y: -0.35, heading: 215 },
  { id: 'study', label: 'Owner’s study', t: 2.55, s: 3.5, y: 0.3, heading: 40 },
  { id: 'bath', label: 'Owner’s bathroom', t: 3.35, s: 7.35, y: -0.35, heading: 215 },
  { id: 'paft', label: 'Port cabin', t: -3.2, s: 6.95, y: -0.35, heading: 180 },
  { id: 'phead', label: 'Port head', t: -3.15, s: 9.1, y: -0.35, heading: 185 },
  { id: 'engine', label: 'Engine room', t: -2.85, s: 3.45, y: 0.3, heading: 0 },
  { id: 'sfwd', label: 'Stbd fwd cabin', t: 3.2, s: 9.8, y: -0.35, heading: -15 },
];

export function build(M) {
  const K = new Kit(), F = explorerFinishes(M);
  paints(K, F.atlas);
  K.window(() => buildHulls(K, F));
  buildDeck(K, F);
  buildRig(K, F);
  buildOutfit(K, F);
  K.below(() => { buildSaloon(K, F); buildCabins(K, F); buildLiving(K, F, DOWN[-1][0]); }, Y.sole);
  const out = K.build();
  out.group.name = 'explorercat48';
  return { ...out, places: PLACES, spec: SPEC, dry: dryOutlines(), topsides: F.paint };
}
