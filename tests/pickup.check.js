// Can the crew pick up a mooring? tests/run.sh pickup.check.js [boat|all] [tws] [metres off] [stream, knots] [stream towards]
import { SAILING } from '../src/sail/specs.js';
import { Boat, wrap } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Crew } from '../src/sail/crew.js';
import { Moorings } from '../src/sail/moor.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [], [id = 'all', tws = 12, off = 250, kn = 0, to = 90] = a;
for (const k of id === 'all' ? Object.keys(SAILING) : [id]) for (const dir of [0, 130, 250]) {
  const b = new Boat(k, SAILING[k]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0.5, sea: 'sheltered' }), crew = new Crew(b), th = (dir * Math.PI) / 180, M = new Moorings([[off * Math.sin(th), -off * Math.cos(th)]], () => 8); wx.bed = () => -8; wx.flow = [kn * KN * Math.sin(to * Math.PI / 180), -kn * KN * Math.cos(to * Math.PI / 180)];
  b.reset({ heading: 290, speed: 3 }); crew.prepare(+tws); crew.holdWind(70); const run = (s, each) => { for (let i = 0; i < s * 60; i++) { wx.step(1 / 60); M.step(1 / 60, wx); crew.update(1 / 60); b.step(1 / 60, wx); if (each) each(); } };
  run(60); const no = crew.pickUp(wx, M.nearest(b.p[0], b.p[2]).ball, () => 8); if (no) { log(k, no); break; }
  let t = 0, tries = 0; while (crew.job && t < 700) { tries = crew.job.tries; run(1); t++; } const got = crew.said?.[0], sog = b.out.sog; let load = 0, yaw = 0; run(120, () => { load = Math.max(load, b.tackle.load); yaw = Math.max(yaw, Math.abs(wrap(b.out.twa))); });
  log(`${k.padEnd(11)} ball at ${String(dir).padStart(3)}: ${String(t).padStart(3)} s, ${tries} missed, ${got || '-'} ${sog.toFixed(1)} kn; state ${b.tackle.state}, load to ${(load / 1000).toFixed(1)} kN, yaw to ${yaw.toFixed(0)}`);
}
