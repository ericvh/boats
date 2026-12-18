// Beneteau Oceanis Yacht 60 (in-mast furling, deep keel, 3 cabins / 3 heads) - assembles the model
// from its own lines with the parts shared with the Oceanis Yacht 54.

import { Kit } from '../../kit.js';
import { SPEC, L } from './lines.js';
import { assemble } from '../beneteau54/assemble.js';

/** t = metres to starboard, s = metres forward of the stern, y = rough floor height, heading = degrees clockwise from the bow. */
export const PLACES = [
  { id: 'cockpit', label: 'Cockpit', t: 0, s: 4.4, y: 1.0, heading: 0 },
  { id: 'helm', label: 'Starboard helm', t: 1.3, s: 1.3, y: 1.0, heading: 0 },
  { id: 'transom', label: 'Transom, looking forward', t: 0, s: 0.4, y: 1.0, heading: 0 },
  { id: 'companionway', label: 'Foot of the companionway', t: 0, s: 7.45, y: -0.05, heading: 0 },
  { id: 'saloon', label: 'Saloon', t: 0.1, s: 10.2, y: -0.05, heading: -40 },
  { id: 'galley', label: 'Galley', t: 0, s: 12.2, y: -0.05, heading: 70 },
  { id: 'nav', label: 'Chart table', t: 0.85, s: 9.55, y: -0.05, heading: 110 },
  { id: 'aftcabin', label: 'Port aft cabin', t: -1.1, s: 7.35, y: -0.3, heading: 190 },
  { id: 'porthead', label: 'Port aft head', t: -1.5, s: 7.8, y: -0.05, heading: 25 },
  { id: 'dayhead', label: 'Starboard day head', t: 1.05, s: 8.1, y: -0.05, heading: 110 },
  { id: 'owner', label: 'Owner\'s cabin', t: -0.25, s: 13.5, y: 0.12, heading: 5 },
  { id: 'sidedeck', label: 'Side deck', t: 2.25, s: 8.5, y: 1.6, heading: 0 },
  { id: 'foredeck', label: 'Foredeck', t: 0, s: 15.5, y: 1.8, heading: 0 },
  { id: 'cabintop', label: 'Coachroof, looking aft', t: 0.6, s: 10.2, y: 2.28, heading: 180 },
];

export function build(M) {
  const out = assemble(new Kit(), M, L);
  out.group.name = 'beneteau60';
  return { ...out, places: PLACES, spec: { name: SPEC.name, short: SPEC.short, loa: SPEC.loa, beam: SPEC.beam, draft: SPEC.draft, layout: SPEC.layout } };
}
