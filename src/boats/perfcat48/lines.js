// Performance cat 48 - principal dimensions, and how her lines lie to those of the Performance cat 50.
//
// The Performance cat 50 is the boat that replaced this one: the same hulls, deck and beam, 0.54 m longer at the stern. That model's
// deck plan and every one of its heights were read from this boat's own drawings (../perfcat50/lines.js), so the lines are
// taken from there and moved back. Published and estimated figures are listed in NOTES.md.
//
// Coordinates: t to starboard, y above the waterline, s forward of the stern.

import { C, wl as wl50, SPEC as LONGER } from '../perfcat50/lines.js';

export { C };

export const SPEC = {
  name: 'Performance cat 48',
  short: 'Performance cat 48',
  layout: 'Owner’s version (suite to starboard, 3 cabins, 2 heads; galley to port)',
  loa: 14.71, beam: 7.9, draft: 2.2, draftBoardsUp: 1.16, airDraft: 21.76, displacement: 11500,
};

/** How much shorter she is, all of it in the swim platforms: abaft the first step (s = STEP on the longer boat) they are drawn in. */
export const SHORTER = +(LONGER.loa - SPEC.loa).toFixed(2), STEP = 1.2;
const SQUEEZE = (STEP - SHORTER) / STEP;
/** Station on this boat of a station on the longer one, and how much is left there of a length along the boat. */
export const station = (s) => (s < STEP ? s * SQUEEZE : s - SHORTER);
export const alongAt = (s) => (s < STEP ? SQUEEZE : 1);

/** Her mast is shorter as well. The rig is the same up to LOW, over the spreaders, and closed up evenly above it. */
const LOW = 12, CLOSER = (SPEC.airDraft - LOW) / (LONGER.airDraft - LOW);
export const height = (y) => (y < LOW ? y : LOW + (y - LOW) * CLOSER);
export const upAt = (y) => (y < LOW ? 1 : CLOSER);

/** Waterplane of each hull over the accommodation, just inside the skin: the cabin soles lie 0.12 m below the waterline. */
export const DRY = [-1, 1].map((sd) => {
  const ss = Array.from({ length: 31 }, (_, i) => 3.02 + (10.53 * i) / 30), side = (k) => (s) => [sd * (C + k * (wl50(s) - 0.03)), station(s)];
  return [...ss.map(side(1)), ...ss.slice().reverse().map(side(-1))];
});
