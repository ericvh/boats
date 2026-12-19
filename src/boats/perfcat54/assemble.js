// Puts a Performance cat 54 together. Two versions are modelled, one for each galley the builder offers:
// `perfcat54` (U-shaped) and `perfcat54l` (L-shaped). They share hulls, decks, rig, owner's hull and
// forward cockpit; a version `V` supplies the rest:
//   id, name, short, layout
//   doors                  cockpit doors: frame positions (t), and which bay stands open
//   stairs                 port and stbd: after and forward side (s), outer edge of the walkable landing, handrail (s)
//   bulkheadWindow         [t0, t1, y0, y1] in the forward bulkhead, or none
//   saloon, afterCabin     builders for the rooms that differ
//   places                 where a visitor can go

import { Kit } from '../../kit.js';
import { SPEC, C, Y, wl } from './lines.js';
import { range } from './util.js';
import { finishes } from './finishes.js';
import { buildHulls } from './hull.js';
import { buildExterior } from './exterior.js';
import { buildRig } from './rig.js';
import { buildDeck } from './deck.js';
import { buildNacelle } from './nacelle.js';
import { buildCabins } from './cabins.js';

const HELM = [-0.5, 7.4, 3.6];   // steered from inside: what is this near is seen from there

export function assemble(M, V) {
  const K = new Kit(), W = finishes();
  K.window(() => buildHulls(K, M, W));
  buildExterior(K, M, W, V);
  buildRig(K, M, W);
  buildDeck(K, M, W);
  K.below(() => buildNacelle(K, M, W, V), Y.sole, HELM);
  K.below(() => buildCabins(K, M, W, V), Y.sole, HELM);
  const out = K.build();
  out.group.name = V.id;
  // The cabin soles are level with the sea, so tell the viewer which water not to draw (see src/seamask.js).
  const ss = range(2.86, 12.54, 0.4);
  const dry = [-1, 1].map((sd) => [
    ...ss.map((s) => [sd * (C + wl(s) - 0.02), s]), ...ss.slice().reverse().map((s) => [sd * (C - wl(s) + 0.02), s]),
  ]);
  return { ...out, dry, places: V.places, spec: { name: V.name, short: V.short, layout: V.layout, ...SPEC } };
}
