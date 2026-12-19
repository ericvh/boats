// How wet a boat gets: tests/run.sh wet.check.js [boat|all] [tws] [sheltered|bay|open] [twa] [seconds] [open|shut|crew]
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [], [id = 'all', tws = 20, sea = 'open', twa = 50, secs = 240, hatch = 'crew'] = a;
for (const k of id === 'all' ? Object.keys(SAILING) : [id]) {
  const b = new Boat(k, SAILING[k]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0.3, sea }), W = b.wet, r = { deck: 0, well: 0, below: 0 }; b.reset({ heading: 360 - twa, speed: 3 }); b.c.helm = 'wind'; b.c.target = +twa; b.prepare(+tws); W.hatch = hatch;
  let seas = 0, was = false, spray = 0, bsp = 0, n = 0, pitch = 0, bow = 0; const N = secs * 60;
  for (let i = 0; i < N; i++) { wx.step(1 / 60); b.step(1 / 60, wx); if (i < 1200) continue; n++; const L = W.litres; for (const q in r) r[q] = Math.max(r[q], L[q]); const g = W.edge.some((e) => e.green > 0.02); if (g && !was) { seas++; if (W.edge.some((e) => e.green > 0.02 && e.f > 0.6)) bow++; } was = g; if (W.slam > 0.15) spray++; bsp += b.out.bsp; pitch = Math.max(pitch, Math.abs(b.out.pitch)); }
  log(`${k.padEnd(12)} Hs ${wx.hs.toFixed(1)} m  ${(bsp / n).toFixed(2).padStart(5)} kn  pitch ${pitch.toFixed(0).padStart(2)}  seas aboard ${String(seas).padStart(3)} (bow ${bow})  spray ${(100 * spray / n).toFixed(0).padStart(3)}% of the time  most on deck ${r.deck.toFixed(0)} L, cockpit ${r.well.toFixed(0)} L, below ${r.below.toFixed(0)} L, ends with ${W.litres.below.toFixed(0)}${b.capsized ? ' CAPSIZED' : ''}`);
}
