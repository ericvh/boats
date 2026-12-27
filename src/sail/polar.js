// Steady speeds from the same physics that runs the simulator: hold a wind angle on flat water
// with the automatic crew trimming until the boat settles.
//
// The physics itself is behind a small interface, that of native/pilot with a wind and a boat to sail, so that another
// force model (Swift, Rust, C++ or WebAssembly) can be put through the same runs:
//   setup(id, spec, run)   make the boat ready. spec: her entry in specs.js. run: { tws (kn), angle (deg), set (headsail id), awa, waves, aboard, reefed }
//   frame(dt)              one step of dt seconds, her crew trimming and steering
//   read()                 how she goes now: { bsp, vmg (kn), leeway, heel, rudder, awa, twa (deg), aws (kn), load }
//   end()                  anything else to report of the run's end (optional)

import { Boat } from './boat.js';
import { Weather, KN } from './weather.js';

const cache = new Map();

/** The simulator's own physics. */
export function simulator() {
  let b, wx, waves, spec; const now = {};
  return {
    boat: () => b,
    setup(id, S, { tws, angle, set, awa = false, waves: w = false, aboard = 0, reefed = false }) {
      spec = S; waves = w;
      b = new Boat(id, spec, { hull: cache.get(spec.polar || id) });      // a version with another keel and weight (specs.js, `variants`) floats on her own lines
      cache.set(b.polar, b.hull);
      if (aboard) b.setCrew({ n: aboard, kg: 80, at: 'middle' });
      wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: !waves });
      b.reset({ heading: 360 - angle, speed: tws * 0.2 });             // starboard tack
      const i = spec.headsails.findIndex((h) => h.id === set);
      b.c.headsail = i < 0 && spec.headsails.length ? 0 : i;
      b.c.helm = awa ? 'apparent' : 'wind'; b.c.target = angle;
      if (reefed) b.prepare(tws);                                      // set out with the reefs already in
    },
    frame(dt) { b.step(dt, wx); if (waves) wx.step(dt); },
    read() { for (const q of READ) now[q] = q === 'load' ? b.load : b.out[q]; return now; },
    end: () => ({ reef: b.c.reef, flat: b.c.flat, main: b.c.mainSheet, jib: b.c.jibSheet, capsized: b.capsized, set: spec.headsails[b.c.headsail]?.id ?? 'main', f: b.forces }),
  };
}
const READ = ['bsp', 'vmg', 'leeway', 'heel', 'rudder', 'awa', 'aws', 'twa', 'load'], OURS = simulator();

/**
 * Settled state at a true (or apparent) wind angle, averaged over the last ten seconds. set = headsail id; "power" keeps reefing to the crew's
 * normal limits. swing: how far her speed still moved in those ten seconds, kn: a large one means she had not settled.
 */
export function settle(id, spec, { tws, angle, set, awa = false, seconds = 100, waves = false, aboard = 0, reefed = false, trace = null }, model = OURS) {
  model.setup(id, spec, { tws, angle, set, awa, waves, aboard, reefed });
  const dt = 1 / 60, n = seconds * 60, tail = 10 * 60, sum = Object.fromEntries(READ.map((q) => [q, 0])); let lo = Infinity, hi = -Infinity;
  for (let k = 0; k < n; k++) {
    model.frame(dt);
    if (trace && k % 60 === 0) trace(k / 60, model.boat?.());
    if (k >= n - tail) { const now = model.read(); for (const q of READ) sum[q] += now[q] / tail; lo = Math.min(lo, now.bsp); hi = Math.max(hi, now.bsp); }
  }
  return { ...sum, swing: hi - lo, ...model.end?.() };
}
