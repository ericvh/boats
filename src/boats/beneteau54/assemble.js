// Builds an Oceanis Yacht from its lines (used by the 54 and the 60).

import { makeMats } from './mats.js';
import { buildHull } from './hull.js';
import { buildDeck } from './deck.js';
import { buildInterior } from './interior.js';
import { buildRig } from './rig.js';
import { range } from './shape.js';
import { paints } from '../aura51/paint.js';

/** Waterplane just inside the hull: the cabin soles lie below the waterline. */
export function dryOutline(L) {
  const half = range(L.ends[0] + 0.1, L.ends[1] - 0.1, 0.4).map((s) => [Math.max(0.01, L.hb(s, 0) - 0.03), s]);
  return [...half, ...half.slice().reverse().map(([t, s]) => [-t, s])];
}

export function assemble(K, M, L) {
  const C = makeMats();
  paints(K, C.atlas);        // the kit takes the atlas cells (C.gap, C.glow ...) wherever it takes a material
  buildHull(K, M, C, L);
  buildDeck(K, M, C, L);
  buildInterior(K, M, C, L);
  buildRig(K, M, C, L);
  return { ...K.build(), dry: [dryOutline(L)] };
}
