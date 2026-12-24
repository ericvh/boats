// Performance cat 48, owner's version: the boat the Performance cat 50 grew from. Built by the Performance cat 50's modules, moved to this boat's
// shorter stern and mast (sister.js, lines.js), with her own saloon arrangement and finishes. NOTES.md has the evidence.

import { buildHulls } from '../perfcat50/hull.js';
import { buildExterior } from '../perfcat50/exterior.js';
import { buildInterior } from '../perfcat50/interior.js';
import { cbox } from '../perfcat50/parts.js';
import { Y } from '../perfcat50/lines.js';
import { SPEC, DRY } from './lines.js';
import { finishes } from './finishes.js';
import { SisterKit } from './sister.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0.1, s: 2.46, y: 1.0, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.1, s: 5.36, y: 1.0, heading: 15 },
  { id: 'galley', label: 'Galley', t: -1.1, s: 5.98, y: 1.0, heading: -100 },
  { id: 'nav', label: 'Nav station', t: -0.45, s: 6.61, y: 1.0, heading: -12 },
  { id: 'helm', label: 'Upper helm', t: 2.1, s: 4.08, y: 2.0, heading: 0 },
  { id: 'lowerhelm', label: 'Lower helm', t: 0.95, s: 4.08, y: 1.0, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 0.7, s: 10.46, y: 2.02, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: -3.3, s: 5.66, y: 1.88, heading: 0 },
  { id: 'owner', label: 'Owner’s cabin', t: 2.85, s: 9.06, y: -0.12, heading: -35 },
  { id: 'dressing', label: 'Owner’s desk', t: 2.8, s: 6.9, y: -0.12, heading: 165 },
  { id: 'bath', label: 'Owner’s bath', t: 2.85, s: 4.66, y: -0.12, heading: 180 },
  { id: 'pfwd', label: 'Port fwd cabin', t: -2.85, s: 9.06, y: -0.12, heading: 35 },
  { id: 'paft', label: 'Port aft cabin', t: -2.75, s: 5.11, y: -0.12, heading: 180 },
  { id: 'phead', label: 'Guest head', t: -2.62, s: 6.08, y: -0.12, heading: -72 },
  { id: 'swim', label: 'Transom steps', t: 2.8, s: 0.25, y: 0.4, heading: 0 },
];

export function build(M) {
  const K = new SisterKit(), X = finishes(M), S = X.shared;
  K.rbox = (t0, t1, s0, s1, y0, y1, mat, r = 0.05) => cbox(K, t0, t1, s0, s1, y0, y1, mat, r, 3);   // as on the longer boat: a quarter of the triangles
  K.window(() => buildHulls(K, S, X, { door: false, apart: K.apart }));                           // the hinged stern door came with the longer boat
  buildExterior(K, S, X, { door: [-0.42, 0.57], solar: { up: 0.05, aft: false }, ports: false });
  K.below(() => buildInterior(K, S, X, { mirrored: K.mirrored }), Y.sole);
  const out = K.build();
  out.group.name = 'perfcat48';
  return { ...out, places: PLACES, spec: SPEC, dry: DRY };
}
