// The Cruising cat 54's own interior parts. The arrangement, checked against the plan on a second example boat's control
// screen, is the Cruising cat 50 owner's version, so the rooms come from ../cruisingcat50/interior.js.

import { Y } from './lines.js';
import { ROOF } from './exterior.js';

export const INTERIOR = {
  roof: ROOF,
  escapeHatch: false,                       // not on the Cruising cat 54's plan; its position is not published
  coffeeTable: [0.14, 1.46, 8.46, 9.12],    // larger than on the Cruising cat 50 (traced); height not known
  navPanels: [[-2.12, -1.98, 0.2, 0.8], [-1.93, -1.79, 0.2, 0.8], [-1.72, -1.46, 0.06, 0.94], [-1.38, -1.22, 0.15, 0.85], [-1.15, -0.99, 0.15, 0.85], [-0.92, -0.76, 0.15, 0.85]], // third: the 9-inch display
};

/** Lid of the television lift in the counter aft of the stairs (photos interior 01 and 02), drawn closed. */
export function televisionLift(K, F) {
  const y = Y.counter + 0.002, [t0, t1, s0, s1] = [1.42, 2.1, 7.47, 7.73], w = 0.008;
  for (const [a, b, c, d] of [[t0, t1, s0, s0 + w], [t0, t1, s1 - w, s1], [t0, t0 + w, s0, s1], [t1 - w, t1, s0, s1]]) K.quad([[a, y, c], [b, y, c], [b, y, d], [a, y, d]], F.charcoal, { face: [0, 1, 0] });
}
