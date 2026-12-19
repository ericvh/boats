// How a boat loses control, second by second: tests/run.sh broach.check.js [boat] [headsail] [twa] [tws] [gust tws] [flat|bay|open] [hold|crew] [seconds between lines] [tuning, as air=0,slope=0]
import { SAILING } from '../src/sail/specs.js';
import { Boat, TUNE } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [];
const [id = 'mono26', set = 'spinnaker', twa = 120, tws = 14, gust = 24, sea = 'flat', who = 'hold', every = 0, tune = ''] = a;
for (const p of tune.split(',').filter(Boolean)) { const [k, v] = p.split('='); TUNE[k] = +v; }
for (const boat of id === 'all' ? Object.keys(SAILING) : [id]) {
  const S = SAILING[boat], b = new Boat(boat, S), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: sea === 'flat', sea: sea === 'flat' ? 'bay' : sea });
  let h = S.headsails.findIndex((x) => x.id === set); if (h < 0) h = S.headsails.length - 1;
  b.reset({ heading: 360 - twa, speed: 3 }); Object.assign(b.c, { helm: 'wind', target: +twa, headsail: h });
  for (let i = 0; i < 2400; i++) { wx.step(1 / 60); b.step(1 / 60, wx); b.auto.reefT = 0; }
  b.c.autoTrim = who === 'crew'; let heel = 0, up = 999, least = 1, rate = 0, vmax = 0, off = 0;
  for (let i = 0; i < 60 * 60; i++) { const t = i / 60; wx.tws = (t < 2 ? +tws + (gust - tws) * t / 2 : t < 14 ? +gust : t < 20 ? gust - (gust - tws) * (t - 14) / 6 : +tws) * KN; wx.step(1 / 60); b.step(1 / 60, wx); const o = b.out;
    heel = Math.max(heel, Math.abs(o.heel)); up = Math.min(up, Math.abs(o.twa)); off = Math.max(off, Math.abs(o.twa)); least = Math.min(least, o.grip ?? 1); rate = Math.max(rate, Math.abs(o.rate)); vmax = Math.max(vmax, o.bsp);
    if (every > 0 && i % Math.round(every * 60) === 0) log(`${t.toFixed(1).padStart(5)} twa ${o.twa.toFixed(0).padStart(4)} heel ${o.heel.toFixed(0).padStart(4)} bsp ${o.bsp.toFixed(1).padStart(5)} rud ${o.rudder.toFixed(0).padStart(4)} lee ${o.leeway.toFixed(0).padStart(4)} rate ${o.rate.toFixed(0).padStart(4)} grip ${(o.grip ?? 1).toFixed(2)} main ${b.sails.main.luff.toFixed(1)}/${b.sails.main.stall.toFixed(1)} jib ${b.sails.jib.luff.toFixed(1)}/${b.sails.jib.stall.toFixed(1)} pitch ${o.pitch.toFixed(1)} ${b.wild || ''}`); }
  log(`${boat.padEnd(12)} ${S.headsails[h].id.padEnd(10)} heel ${heel.toFixed(0).padStart(3)}  twa ${up.toFixed(0)}..${off.toFixed(0)}  turn ${rate.toFixed(0)} deg/s  top ${vmax.toFixed(1)} kn  least grip ${least.toFixed(2)}  ends twa ${b.out.twa.toFixed(0)} heel ${b.out.heel.toFixed(0)} ${b.out.bsp.toFixed(1)} kn  broaches ${b.broaches ?? '-'}${b.capsized ? ' CAPSIZED' : ''}`);
}
