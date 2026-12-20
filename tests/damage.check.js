// When sails tear and masts go: sh tests/run.sh damage.check.js [boat|all] [crew | hold]. crew: the crew reef and change sails, so nothing
// should break short of a storm. hold: all sail kept up and never reefed, so it should. A table to read: what broke, and after how many seconds.
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Crew } from '../src/sail/crew.js';

const args = globalThis.arguments || globalThis.process?.argv.slice(2) || [], say = globalThis.print || console.log, dt = 1 / 60;
function run(id, tws, twa, hold, secs = 300) {
  let a = 7; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647), was = Math.random; Math.random = rnd;
  const wx = new Weather({ tws: tws * KN, from: 0, gust: 0.5, sea: 'sheltered' }), b = new Boat(id, SAILING[id]), crew = new Crew(b); b.damage.on = true; b.damage.rnd = rnd;
  b.setCrew({ n: SAILING[id].crewIn?.n || 2, kg: 80, at: 'windward' }); b.reset({ heading: 360 - twa, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.prepare(hold ? 8 : tws); crew.holdWind(twa); if (hold) crew.autoSail = false;
  const out = []; let most = 0; for (let t = 0; t < secs; t += dt) { wx.step(dt); crew.update(dt); if (hold) b._reef(0); b.step(dt, wx); if (t > 150 && t < 150 + dt * 1.5) crew.turn(); most = Math.max(most, b.damage.main.wear, ...b.damage.heads.map((k) => k.wear)); for (const e of b.damage.events.splice(0)) if (e.is === 'tear' || e.is === 'mast') out.push(`${e.is === 'mast' ? 'MAST' : e.which === 'main' ? 'main' : b.spec.headsails[e.which].id} ${t.toFixed(0)}s`); if (b.capsized) { out.push(`capsized ${t.toFixed(0)}s`); break; } }
  Math.random = was; return out.join(', ') || `- ${most.toFixed(2)}`;
}
const hold = args[1] === 'hold';
for (const id of args[0] && args[0] !== 'all' ? [args[0]] : Object.keys(SAILING)) for (const twa of [50, 100, 150]) say(`${id.padEnd(17)} ${String(twa).padStart(3)}  ${(hold ? [16, 22, 28, 35] : [20, 28, 35, 45]).map((w) => `${w} kn: ${run(id, w, twa, hold)}`).join(' | ')}`);
