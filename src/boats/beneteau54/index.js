// Beneteau Oceanis Yacht 54 (in-mast furling, deep keel, 3 cabins / 2 heads) - assembles the model.
// The parts are shared with the Oceanis Yacht 60 (src/boats/beneteau60), which has its own lines.

import { Kit } from '../../kit.js';
import { SPEC, L } from './lines.js';
import { assemble } from './assemble.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0, s: 4.0, y: 0.95, heading: 0 },
  { id: 'helm', label: 'Starboard helm', t: 1.2, s: 1.15, y: 0.95, heading: 0 },
  { id: 'transom', label: 'Transom, looking forward', t: 0, s: 0.4, y: 0.95, heading: 0 },
  { id: 'companionway', label: 'Foot of the companionway', t: 0, s: 6.75, y: -0.05, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.05, s: 8.4, y: -0.05, heading: 20 },
  { id: 'galley', label: 'Galley', t: -0.75, s: 8.1, y: -0.05, heading: -80 },
  { id: 'nav', label: 'Chart table', t: 0.85, s: 8.85, y: -0.05, heading: 110 },
  { id: 'aftcabin', label: 'Port aft cabin', t: -1.15, s: 6.2, y: -0.05, heading: 180 },
  { id: 'head', label: 'Starboard aft head', t: 1.15, s: 7.75, y: -0.05, heading: 90 },
  { id: 'owner', label: 'Owner\'s cabin', t: 0, s: 11.3, y: 0.12, heading: 0 },
  { id: 'sidedeck', label: 'Side deck', t: 2.05, s: 7.5, y: 1.5, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 0, s: 13.4, y: 1.65, heading: 0 },
  { id: 'cabintop', label: 'Coachroof, looking aft', t: 0.6, s: 9.2, y: 2.15, heading: 180 },
];

export function build(M) {
  const out = assemble(new Kit(), M, L);
  out.group.name = 'beneteau54';
  return { ...out, places: PLACES, spec: { name: SPEC.name, short: SPEC.short, loa: SPEC.loa, beam: SPEC.beam, draft: SPEC.draft, layout: SPEC.layout } };
}
