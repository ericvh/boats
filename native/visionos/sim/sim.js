// The sailing simulator's own physics, for the native app: the Boat, the Weather and the Crew from
// src/sail, unchanged. tools/bundle.py rolls this and everything it imports into one plain script
// for JavaScriptCore, where these functions appear as globalThis.Sim.

import { SAILING, fitted } from '../../../src/sail/specs.js';
import { Boat } from '../../../src/sail/boat.js';
import { Weather, KN } from '../../../src/sail/weather.js';
import { Crew } from '../../../src/sail/crew.js';

let boat = null, wx = null, crew = null;
const STEP = 1 / 60;

/** Boats the simulator can sail. */
export function ids() { return Object.keys(SAILING); }

/** Put her on the water: wind of tws knots from the north, on a heading that makes twa degrees with it, the crew holding that angle. */
export function start(id, tws = 12, twa = 60) {
  const spec = fitted(id, {});
  if (!spec) return false;
  wx = new Weather({ tws: tws * KN, from: 0, gust: 0.35, flat: true });
  boat = new Boat(id, spec);
  crew = new Crew(boat);
  boat.reset({ heading: (360 - twa) % 360, speed: 3 });
  boat._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0);
  crew.prepare(tws);
  crew.holdWind(twa);
  return true;
}

export function stop() { boat = wx = crew = null; }

/** Her sails where the boat's model has them: [height, metres forward of the stern] for each corner. */
export function rig() {
  if (!boat) return null;
  const S = boat.spec, J = S.headsails?.[0];
  return { main: { neck: S.main.neck, head: S.main.head, clew: S.main.clew }, jib: J ? { tack: J.tack, head: J.head, clew: J.clew, stows: ['jibStow', `jibStow_${J.id}`] } : null };   // stows: the model's pieces for this sail furled, as sail/rig.js hides them
}

/**
 * Move on by dt seconds, in steps of 1/60 s as the web app does. wheel: -1..1 to steer by hand, or null to leave the helm to the pilot.
 * Returns, flat for speed: the model's origin x, y, z (stern, centreline, waterline), her rotation as a quaternion x, y, z, w,
 * boom and jib angles (degrees, + to starboard), the side each sail sets on (-1 port, 1 starboard), boat speed (kn), heading,
 * heel (+ to starboard), true wind speed and angle, apparent wind speed and angle, the wheel (-1..1), mainsail up (0..1), headsail out (0..1).
 */
export function step(dt, wheel) {
  if (!boat) return null;
  if (wheel != null && boat.c.helm === 'hand') boat.wheel = Math.max(-1, Math.min(1, wheel));
  const n = Math.max(1, Math.round(Math.min(dt, 0.1) / STEP));
  for (let i = 0; i < n; i++) { wx.step(STEP); crew.update(STEP); boat.step(STEP, wx); }
  const o = boat.origin(), q = boat.q, u = boat.out, sink = boat.spec.sink || 0;
  return [o[0], o[1] - sink, o[2], q[0], q[1], q[2], q[3], boat.boom, boat.jib, boat.sails.main.side, boat.sails.jib.side,
    u.bsp, u.heading, u.heel, u.tws, u.twa, u.aws, u.awa, boat.wheel, boat.hoisted, boat.unfurled];
}

/** Take the wheel yourself. */
export function steerByHand() { if (boat) { crew.job = null; boat.c.helm = 'hand'; } }

/** Let the pilot hold the angle to the wind she is on now (or twa). */
export function holdWind(twa) { if (boat) crew.holdWind(twa); }

/** Bear away (+) or come up (-) by d degrees of wind angle, the pilot holding the new angle. */
export function nudge(d) {
  if (!boat) return;
  const c = boat.c;
  if (c.helm !== 'wind') crew.holdWind();
  const side = Math.sign(c.target) || 1;
  c.target = side * Math.max(30, Math.min(180, Math.abs(c.target) + d));
}

/** Tack or gybe: the same angle to the wind on the other side. */
export function tack() {
  if (!boat) return;
  if (boat.c.helm !== 'wind') crew.holdWind();
  boat.c.target = -boat.c.target;
}

/** Change the wind's strength, in knots. */
export function wind(tws) { if (wx) { wx.tws = tws * KN; crew.prepare(tws); } }
