// Handicaps for a race between boats of different kinds: a PHRF rating for each, and the corrected time it gives. No graphics here.
//
// A PHRF rating is seconds a mile: the lower, the faster the boat. Time on time turns it into a factor on the time she took,
// 650 / (550 + rating), US Sailing's for average conditions. Austin Yacht Club scores its keelboats and trimarans time on time too
// (its 2022 Governor's Cup notice of race), though which constants it uses was not found. The 650 only sets the scale; the 550 matters.
//
// A boat's rating is `phrf` in her specification (specs.js, or an imported boat's own): { rating, src, est }, src saying where it is
// from and est that it is no published PHRF rating. One without is rated from her polars, and that is an estimate too.

import { polarSpeed, bestAngles } from './crew.js';

const DEG = Math.PI / 180;
export const TOT = { a: 650, b: 550 };
/** Rating from seconds a mile by her polars: a straight line through the published ratings of 19 keelboats (tests/phrf.check.js makes it again). */
export const FIT = { k: 0.704, c: -365 };
export const RANGE = [-250, 600];      // what is taken for a rating at all

/** Seconds a mile by her polars, mean of 8, 12 and 16 knots of wind: four tenths of the way upwind, four tenths downwind, the rest reaching at 90 and 120 degrees. */
export function secondsPerMile(id) {
  let sum = 0; const winds = [8, 12, 16];
  for (const w of winds) {
    const { up } = bestAngles(id, w); let down = 0; for (let a = 110; a <= 175; a++) down = Math.max(down, -Math.cos(a * DEG) * polarSpeed(id, w, a, true));
    sum += 3600 * (0.4 / (Math.cos(up * DEG) * polarSpeed(id, w, up)) + 0.1 / polarSpeed(id, w, 90, true) + 0.1 / polarSpeed(id, w, 120, true) + 0.4 / down);
  }
  return sum / winds.length;
}
const made = new Map();
/** Rating worked out from her polars, to the nearest 3 as ratings are given, or null if she has none. */
export function ratingFromPolars(id) {
  if (!made.has(id)) { let r = NaN; try { r = Math.round((FIT.k * secondsPerMile(id) + FIT.c) / 3) * 3; } catch { /* no polars */ } made.set(id, Number.isFinite(r) ? Math.min(RANGE[1], Math.max(RANGE[0], r)) : null); }
  return made.get(id);
}
/** A boat's rating, by her id and specification: { phrf, est }. est: it is an estimate. phrf is null if there is nothing to rate her by. */
export function ratingOf(id, spec) { const P = spec?.phrf; return Number.isFinite(P?.rating) ? { phrf: P.rating, est: !!P.est } : { phrf: ratingFromPolars(id), est: true }; }
/** Corrected time for a time and a rating, time on time. */
export const corrected = (time, phrf) => (time * TOT.a) / (TOT.b + phrf);
