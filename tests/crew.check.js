// Quick look at the crew as ballast: tests/run.sh crew.check.js
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
const log = globalThis.print || console.log;
for (const [n, at] of [[2, 'middle'], [2, 'windward'], [4, 'windward'], [4, 'hike'], [2, 'leeward'], [0, 'middle']]) {
  const b = new Boat('catalina25', SAILING.catalina25); b.setCrew({ n, at });
  const wx = new Weather({ tws: 14 * KN, from: 0, gust: 0, flat: true });
  b.reset({ heading: 315, speed: 2 }); b.c.helm = 'wind'; b.c.target = 45; b.c.autoTrim = false; b.c.mainSheet = 8; b.c.jibSheet = 10;
  let heel = 0, bsp = 0; for (let k = 0; k < 6000; k++) { b.step(1 / 60, wx); if (k >= 5400) { heel += b.out.heel / 600; bsp += b.out.bsp / 600; } }
  log(`${n} crew ${at.padEnd(8)} heel ${heel.toFixed(1)}°  speed ${bsp.toFixed(2)} kn  mass ${b.mass} kg`);
}
