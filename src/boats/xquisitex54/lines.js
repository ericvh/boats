// Xquisite X54' E-PLUS - what differs from the X5 Plus in dimensions and lines.
//
// The builder publishes the same length, hull length, waterline, beam, draft and air draft for both
// boats, and the X54's windows, deck edge and coachroof line up with the X5 Plus lines to about 5 cm
// when a matched camera lays them over the builder's X54 renders. So the hull is shared and only the
// values below are the X54's own. NOTES.md lists the evidence for each.

import { sheer as sheer5, hullSection, wl, C, lerp } from '../xquisitex5/lines.js';

export * from '../xquisitex5/lines.js';

export const SPEC = {
  name: 'Xquisite X54′ E-PLUS',
  short: 'Xquisite X54′ E-PLUS',
  layout: 'Owner’s version (owner’s suite in the starboard hull, 3 cabins, 3 heads)',
  loa: 16.63, hullLength: 15.44, beam: 8.0, draft: 1.35, airDraft: 24, displacement: 16500,
};

/** Swim platform (traced at 0.62 from render 03) and the two treads above it, which share the rise evenly. */
export const STEPS = [0.6, 0.8, 1.0];
/** The stern is cut off square here, and the bulwark beside the steps starts here (traced). */
export const TRANSOM = 0.07, BULWARK = 0.5;

/** Sheer: flat across the swim platform, then the X5 Plus line from the bulwark forward (traced, same to 3 cm). */
export const sheer = (s) => (s <= BULWARK - 0.03 ? STEPS[0] : s < BULWARK ? lerp(STEPS[0], sheer5(BULWARK), (s - BULWARK + 0.03) / 0.03) : sheer5(s));
export const { uOut, tOut, tLin } = hullSection(sheer);

/** Waterplane outlines just inside the hulls, so the viewer keeps the sea out of the cabins. */
export const DRY = [-1, 1].map((sd) => {
  const ss = Array.from({ length: 41 }, (_, i) => lerp(3.3, 13.1, i / 40)), p = (k) => (s) => [sd * (C + k * (wl(s) - 0.005)), s];
  return [...ss.map(p(1)), ...ss.slice().reverse().map(p(-1))];
});
