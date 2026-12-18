// Builds a Dufour from its lines.js: the Dufour 48 (this folder) and the Dufour 54 (../dufour54/)
// share these builders, each with its own lines, stations and rig.

import { Kit } from '../../kit.js';
import { shape } from './shape.js';
import { makeMats } from './mats.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildInterior, dryOutline } from './interior.js';
import { buildRig } from './rig.js';
import { buildHardtop, buildSprayhood, buildHardware } from './topside.js';

export function assemble(M, L, places, name) {
  const K = new Kit(), H = shape(L), C = makeMats(L);
  buildHull(K, M, C, H);
  buildDeck(K, M, C, H);
  buildHardware(K, M, C, H);
  buildHardtop(K, M, C, H);
  buildInterior(K, M, C, H);
  buildRig(K, M, C, H);
  const out = K.build();
  out.group.name = name;
  // options: parts built apart, shown or hidden by the visitor (src/options.js)
  const hood = buildSprayhood(M, C, H);
  out.group.add(hood.group);
  out.tris += hood.tris;
  const { name: full, short, loa, beam, draft, layout } = L.SPEC;
  return { ...out, places, spec: { name: full, short, loa, beam, draft, layout }, dry: [dryOutline(H)], options: [{ id: 'sprayhood', label: 'Sprayhood', on: false, group: hood.group }] };
}
