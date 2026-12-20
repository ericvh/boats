// How a boat rides out a gale: tests/run.sh storm.check.js [boat|all] [tws] [plans, comma separated] [seconds] [seed]
// plans: crew (sails on at 60, 110 and 150 degrees with the crew choosing), reefed (the same with the usual sails), bare (running under
// bare poles), drogue, chute (a sea anchor, then got in again)
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Crew } from '../src/sail/crew.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [], [id = 'all', tws = 45, plans = 'crew,reefed,bare,drogue,chute', secs = 240, seed = 5] = a;
for (const k of id === 'all' ? Object.keys(SAILING) : [id]) for (const plan of plans.split(',')) for (const twa of plan === 'crew' || plan === 'reefed' ? [60, 110, 150] : [plan === 'chute' ? 60 : 165]) {
  let r = +seed; Math.random = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const S = SAILING[k], wx = new Weather({ tws: tws * KN, from: 0, gust: 0.5, sea: 'open' }), b = new Boat(k, S), c = new Crew(b), o = b.out, D = b.drag; b.damage.on = true; b.reset({ heading: 360 - twa, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0);
  c.prepare(+tws); if (plan === 'reefed') { Object.defineProperty(c, 'storm', { get: () => -1 }); b.tryUp = 0; b.c.trysail = false; c.gale = 0; c.prepare(+tws); b.hoisted = 1; } c.holdWind(twa);
  if (plan === 'bare') { c.furlAll(); b.hoisted = b.tryUp = b.unfurled = 0; b.c.headsail = -1; } if (plan === 'drogue' || plan === 'chute') { const no = c.stream(wx, plan); if (no) { log(`${k.padEnd(17)} ${plan}: ${no}`); continue; } }
  let n = 0, bsp = 0, sog = 0, top = 0, heel = 0, lean = 0, load = 0, most = 0, off = 0, set = null, t = 0; const tick = () => { wx.step(1 / 60); c.update(1 / 60); b.step(1 / 60, wx); t += 1 / 60; };
  while (t < 400 && (c.job || t < 30)) tick(); if (!D.stowed) set = t; const from = t; while (t < from + +secs) { tick(); n++; bsp += b.out.bsp; sog += b.out.sog; top = Math.max(top, b.out.bsp); heel = Math.max(heel, Math.abs(b.out.heel)); lean += Math.abs(b.out.heel); load += D.load; most = Math.max(most, D.load); off += Math.abs(b.out.twa); }
  let back = ''; if (!D.stowed) { const no = c.recover(wx), u = t; while (t < u + 900 && !D.stowed) tick(); back = `, in ${D.stowed ? `after ${(t - u).toFixed(0)} s` : 'NEVER'}`; }
  const J = S.headsails[b.c.headsail]; log(`${k.padEnd(17)} ${plan.padEnd(6)} ${String(twa).padStart(3)}  ${(bsp / n).toFixed(1).padStart(5)} kn, top ${top.toFixed(1).padStart(4)}, over the ground ${(sog / n).toFixed(1)}, wind at ${(off / n).toFixed(0).padStart(3)}, heel ${(lean / n).toFixed(0)} to ${heel.toFixed(0).padStart(2)}, broaches ${b.broaches}${plan === 'crew' ? `, ${b.tryUp > 0.5 ? 'trysail' : `reef ${b.c.reef}`} + ${J?.name}` : ''}${set ? `, set in ${set.toFixed(0)} s, pull ${(load / n / 1000).toFixed(1)} kN, most ${(most / 1000).toFixed(1)}${back}` : ''}${b.capsized ? ' CAPSIZED' : ''}${b.damage.any ? ' BROKE' : ''}${b.p.some(Number.isNaN) ? ' NaN' : ''}`);
}
