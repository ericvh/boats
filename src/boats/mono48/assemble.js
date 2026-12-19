// Builds a monohull from its lines.js: the Monohull 48 (this folder) and the Monohull 54, A (../mono54a/)
// share these builders, each with its own lines, stations and rig.

import { Kit } from '../../kit.js';
import { shape } from './shape.js';
import { makeMats } from './mats.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildInterior, dryOutline } from './interior.js';
import { buildRig } from './rig.js';
import { buildHardtop, buildWindscreen, buildHardware } from './topside.js';

export function assemble(M, L, places, name) {
  const K = new Kit(), H = shape(L), C = makeMats(L);
  buildHull(K, M, C, H);
  buildDeck(K, M, C, H);
  buildHardware(K, M, C, H);
  buildHardtop(K, M, C, H);
  K.below(() => buildInterior(K, M, C, H));
  buildRig(K, M, C, H);
  const out = K.build();
  out.group.name = name;
  // options: parts built apart, shown or hidden by the visitor (src/options.js)
  const screen = buildWindscreen(M, C, H);
  out.group.add(screen.group);
  out.tris += screen.tris;
  const { name: full, short, loa, beam, draft, layout } = L.SPEC;
  return { ...out, daylight: C.day, places, spec: { name: full, short, loa, beam, draft, layout }, dry: [dryOutline(H)], options: [{ id: 'windscreen', label: 'Windscreen', on: true, group: screen.group }] };
}
