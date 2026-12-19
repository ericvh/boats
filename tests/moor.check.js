// How a boat lies to her anchor: tests/run.sh moor.check.js [boat|all] [tws] [depth] [scope] [sand|mud|weed|rock] [seconds]
import { SAILING } from '../src/sail/specs.js';
import { Boat, wrap } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Crew } from '../src/sail/crew.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [], [id = 'all', tws = 15, depth = 6, scope = 5, bottom = 'sand', secs = 300] = a;
for (const k of id === 'all' ? Object.keys(SAILING) : [id]) {
  const b = new Boat(k, SAILING[k]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0.5, sea: globalThis.SEA || 'sheltered' }), crew = new Crew(b); wx.bed = () => -depth; b.reset({ heading: 290, speed: 3 }); b.tackle.bottom = bottom; crew.prepare(+tws); crew.holdWind(70);
  const run = (s, each) => { for (let i = 0; i < s * 60; i++) { wx.step(1 / 60); crew.update(1 / 60); b.step(1 / 60, wx); if (each) each(i / 60); } };
  run(20); const no = crew.anchor(wx, +scope); if (no) { log(k, no); continue; }
  let t = 0, last = ''; const G = b.tackle; while (crew.job && t < 400) { run(1); t++; if (id !== 'all') { const s = `${crew.job?.step} ${crew.job?.text.replace(/\d+/g, '#')}`; if (s !== last) log(`  ${t} s  ${crew.job?.text}  way ${b.out.bsp.toFixed(1)} kn  twa ${b.out.twa.toFixed(0)}  out ${G.out.toFixed(1)}`); last = s; } }
  const set = G.dragged, d0 = [...G.at]; let yaw = 0, load = 0, heel = 0, sway = [9e9, -9e9]; run(+secs, () => { yaw = Math.max(yaw, Math.abs(wrap(b.out.twa))); load = Math.max(load, G.load); heel = Math.max(heel, Math.abs(b.out.heel)); sway = [Math.min(sway[0], b.p[0]), Math.max(sway[1], b.p[0])]; });
  const moved = Math.hypot(G.at[0] - d0[0], G.at[1] - d0[1]), end = `${G.out.toFixed(0)} m out, scope ${G.scope.toFixed(1)}, set in ${set.toFixed(1)} m, dig ${G.dig.toFixed(2)}, holds ${(G.most / 1000).toFixed(1)} kN`;
  log(`${k.padEnd(11)} ${String(t).padStart(3)} s  ${crew.said?.[0] || ''} ${end}; then load to ${(load / 1000).toFixed(1)} kN, moved ${moved.toFixed(1)} m, yaws ${yaw.toFixed(0)} deg, sways ${(sway[1] - sway[0]).toFixed(0)} m, heel ${heel.toFixed(0)}`);
  const w = crew.weigh(wx); t = 0; while (crew.job && t < 500) { run(1); t++; } log(`            weighed in ${t} s: ${G.state} ${w || ''}`);
}
