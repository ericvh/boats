// Builds a monohull from its lines (used by the 54 and the 60).

import { makeMats } from './mats.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildInterior } from './interior.js';
import { buildRig } from './rig.js';
import { buildSprayhood } from './top.js';
import { range } from './shape.js';
import { paints } from '../cruisingcat51/paint.js';

/** Waterplane just inside the hull: the cabin soles lie below the waterline. */
export function dryOutline(L) {
  const half = range(L.ends[0] + 0.1, L.ends[1] - 0.1, 0.4).map((s) => [Math.max(0.01, L.hb(s, 0) - 0.03), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}

export function assemble(K, M, L) {
  const C = makeMats();
  paints(K, C.atlas);        // the kit takes the atlas cells (C.gap, C.glow ...) wherever it takes a material
  K.window(() => buildHull(K, M, C, L));
  const Mi = { ...M, liner: C.liner, counter: C.counter };   // the boat's own headlining and worktops
  buildDeck(K, Mi, C, L);
  K.below(() => buildInterior(K, Mi, C, L));
  buildRig(K, M, C, L);
  const out = K.build();
  // options: parts built apart, shown or hidden by the visitor (src/options.js). Every photograph on the
  // builder's pages shows the sprayhood up, so she comes with it.
  const hood = buildSprayhood(M, C, L);
  out.group.add(hood.group);
  out.tris += hood.tris;
  return { ...out, dry: [dryOutline(L)], options: [{ id: 'sprayhood', label: 'Sprayhood', on: true, group: hood.group }] };
}
