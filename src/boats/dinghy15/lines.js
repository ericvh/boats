// Dinghy 15: principal dimensions, hull lines and the heights the layout is built to.
//
// Sources, and what is published, traced or estimated: NOTES.md. The sailing
// specification (src/sail/specs.js, entry dinghy15) copies the hull knots below; if they
// change, copy them there again.
//
// Boat coordinates, metres: t to starboard, y above the waterline, s forward of the transom.
// The waterline is the one she floats to with a crew of two aboard.

import { spline, clamp } from '../../kit.js';

export const SPEC = {
  name: 'Dinghy 15',
  short: 'Dinghy 15',
  layout: 'two-person planing dinghy, daggerboard, asymmetric spinnaker on a retracting sprit',
  loa: 4.57, beam: 1.68, draft: 0.79, lwl: 4.4,               // pub: Dinghy 15 (LOA, beam, draft); LWL est
  displacement: 104,                                          // pub: rigged hull without sails, 230 lb
};

// ---------------------------------------------------------------- hull lines, as [s, value] knots

/** Deck-edge half-breadth: plumb bow, wide flat run aft, the beam carried well aft for the crew to hike from. */
export const DECK_HALF = [[0, 0.7], [0.5, 0.77], [1, 0.81], [1.5, 0.835], [2, 0.84], [2.5, 0.83], [3, 0.79], [3.5, 0.69],
  [3.9, 0.55], [4.2, 0.39], [4.4, 0.24], [4.52, 0.1], [4.57, 0.02]];
/** Deck-edge height. */
export const SHEER = [[0, 0.36], [1.5, 0.38], [3, 0.43], [4, 0.48], [4.57, 0.52]];
/** Underside of the hull on the centreline, then up the near-plumb stem. */
export const KEEL_LINE = [[0, -0.03], [0.6, -0.06], [1.4, -0.085], [2.2, -0.098], [3, -0.09], [3.6, -0.068], [4.1, -0.034],
  [4.4, 0], [4.5, 0.12], [4.55, 0.3], [4.57, 0.5]];
/** Section shape: a flat, firm-bilged planing bottom aft, a fine vee forward. Fitted to the displacement. */
export const N_S = [[0, 4.0], [1.5, 3.6], [3, 2.6], [3.8, 1.9], [4.3, 1.4], [4.57, 1.2]];
export const M_S = [[0, 3.6], [1.5, 3.0], [3, 2.0], [3.8, 1.4], [4.3, 1.1], [4.57, 1.0]];
/** Where the hull meets the water, aft and forward (the transom is just immersed). */
export const WATERLINE = [0.02, 4.4];

export const Do = spline(DECK_HALF), sheer = spline(SHEER), keelLine = spline(KEEL_LINE);
const nS = spline(N_S), mS = spline(M_S);

/** Half-breadth of the outer skin at height y: the same shape the physics floats. */
export function hb(s, y) {
  const k = keelLine(s), h = sheer(s), v = clamp((y - k) / Math.max(1e-3, h - k), 0, 1);
  return (Do(s) - 0.015) * Math.pow(1 - Math.pow(1 - v, nS(s)), 1 / mS(s));
}

// ---------------------------------------------------------------- the layout

export const Y = {
  floor: 0.06,        // cockpit floor: self-draining through scuppers in the transom (est)
  tank: 0.36,         // top of the side tanks the crew sits and hikes from, flush with the deck edge
  neck: 1.38,         // gooseneck: the "high boom" (est, above a crouching crew)
};

export const S = {
  cockpitAft: 0.0, cockpitFwd: 3.05,      // open cockpit, from the transom to the foredeck
  board: 2.62,                            // daggerboard: middle of its case
  mast: 3.42,                             // deck-stepped mast
  traveller: 1.35, rudder: -0.04, sprit: 5.45,
};

/** Inner edge of the side tanks (half-width of the cockpit floor at the tanks). */
export const tankIn = (s) => Math.max(0.25, Do(s) - 0.33);
export const deckY = (s, t) => sheer(s) + 0.03 * (1 - Math.min(1, (t / Do(s)) ** 2));
