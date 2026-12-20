// Do the stored polars still match the physics? tests/run.sh polars.check.js [every nth point] [boat]
import { SAILING, versions } from '../src/sail/specs.js';
import { settle } from '../src/sail/polar.js';
import { TWS, TWA, POLARS } from '../src/sail/polars.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [], nth = +(a[0] || 7); let n = 0, worst = 0, i = 0;
const ALL = { ...Object.fromEntries(Object.entries(SAILING).map(([id, S]) => [id, [id, S]])), ...versions() };      // name: [the boat, as she is fitted]
for (const [name, P] of Object.entries(POLARS)) if (ALL[name] && (!a[1] || a[1] === name)) TWS.forEach((tws, j) => TWA.forEach((angle, k) => {
  if (i++ % nth) return; const [id, S] = ALL[name], r = settle(id, S, { tws, angle, set: S.headsails[P.sail[j][k]].id, seconds: 70 }), d = r.bsp - P.speed[j][k]; n++; worst = Math.max(worst, Math.abs(d)); if (Math.abs(d) > 0.1) log(`${name} ${tws} kn @ ${angle}: ${P.speed[j][k]} in the table, ${r.bsp.toFixed(2)} now`);
}));
log(`${n} points, furthest off ${worst.toFixed(2)} kn`);
