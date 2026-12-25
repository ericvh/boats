// Steady speeds from the same physics that runs the simulator: hold a wind angle on flat water
// with the automatic crew trimming until the boat settles.

import { Boat } from './boat.js';
import { Weather, KN } from './weather.js';

const cache = new Map();

/** Settled state at a true (or apparent) wind angle. set = headsail id; "power" keeps reefing to the crew's normal limits. */
export function settle(id, spec, { tws, angle, set, awa = false, seconds = 100, waves = false, aboard = 0, reefed = false, trace = null }) {
  const b = new Boat(id, spec, { hull: cache.get(spec.polar || id) });      // a version with another keel and weight (specs.js, `variants`) floats on her own lines
  cache.set(b.polar, b.hull);
  if (aboard) b.setCrew({ n: aboard, kg: 80, at: 'middle' });
  const wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: !waves });
  b.reset({ heading: 360 - angle, speed: tws * 0.2 });             // starboard tack
  const i = spec.headsails.findIndex((h) => h.id === set);
  b.c.headsail = i < 0 && spec.headsails.length ? 0 : i;
  b.c.helm = awa ? 'apparent' : 'wind'; b.c.target = angle;
  if (reefed) b.prepare(tws);                                      // set out with the reefs already in
  const dt = 1 / 60, n = seconds * 60, tail = 10 * 60, sum = { bsp: 0, vmg: 0, leeway: 0, heel: 0, rudder: 0, awa: 0, aws: 0, twa: 0, load: 0 };
  for (let k = 0; k < n; k++) {
    b.step(dt, wx); if (waves) wx.step(dt);
    if (trace && k % 60 === 0) trace(k / 60, b);
    if (k >= n - tail) for (const q in sum) sum[q] += (q === 'load' ? b.load : b.out[q]) / tail;
  }
  return { ...sum, reef: b.c.reef, flat: b.c.flat, main: b.c.mainSheet, jib: b.c.jibSheet, capsized: b.capsized, set: spec.headsails[b.c.headsail]?.id ?? 'main', f: b.forces };
}
