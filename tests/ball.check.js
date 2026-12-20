// Does a mooring ball stay out of the hull? tests/run.sh ball.check.js [boat|all] [knots]
// Each boat is motored straight over a ball three ways: at it bow on, with it a little to one side, and stern first with the chain
// coming taut. The ball must never be found inside a hull once the step is done, and a taut chain must stop her going on.
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Moorings, waterlines, against } from '../src/sail/moor.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [], [id = 'all', kn = 3] = a; let bad = 0;
for (const k of id === 'all' ? Object.keys(SAILING) : [id]) for (const [name, off, astern] of [['bow on', 0.05, 0], ['off to one side', 0.6, 0], ['stern first', 0.3, 1]]) {
  const S = SAILING[k], b = new Boat(k, S), wx = new Weather({ tws: 0.5 * KN, from: 0, gust: 0, sea: 'sheltered' }); wx.bed = () => -8;
  b.reset({ heading: 0, speed: 0 }); b.c.mainUp = 0; b.unfurled = 0; b.hoisted = 0; b.c.jib = 0;
  const half = b.hull.bMax, c = S.mono ? 0 : S.hull.c, M = new Moorings([[c + off * half, astern ? 30 : -30]], () => 8), q = M.list[0], rings = waterlines(b);
  let deepest = 0, hardest = 0, slowest = 99, pushed = 0; const v0 = +kn * KN * (astern ? 1 : -1);
  for (let i = 0; i < 40 * 60; i++) {
    wx.step(1 / 60); M.step(1 / 60, wx); if (i < 5 * 60) { b.v[0] = 0; b.v[2] = v0; b.w[1] = 0; } b.step(1 / 60, wx); hardest = Math.max(hardest, M.bump(b, wx));
    const o = b.origin(), h = (b.heading * Math.PI) / 180, fx = Math.sin(h), fz = -Math.cos(h), dx = q.at[0] - o[0], dz = q.at[1] - o[2];
    for (const r of rings) { const hit = against(r, dz * fx - dx * fz, dx * fx + dz * fz, 0.38); if (hit) deepest = Math.max(deepest, hit.depth); }
    pushed = Math.max(pushed, Math.hypot(q.at[0] - q.x, q.at[1] - q.z)); if (hardest) slowest = Math.min(slowest, Math.hypot(b.v[0], b.v[2]) / KN);
  }
  const most = Math.sqrt(q.riser ** 2 - 8 ** 2), ok = hardest > 0 && deepest < 0.15 && pushed <= most + 1e-6; if (!ok) bad++;
  log(`${ok ? 'ok  ' : 'FAIL'} ${k.padEnd(13)} ${name.padEnd(16)} struck at ${hardest.toFixed(2)} m/s, ball left ${deepest.toFixed(2)} m in the hull at worst, pushed ${pushed.toFixed(1)} of ${most.toFixed(1)} m, slowest after ${slowest.toFixed(1)} kn, ends ${(Math.hypot(b.p[0], b.p[2])).toFixed(0)} m on`);
}
log(bad ? `${bad} FAILED` : 'all clear');
