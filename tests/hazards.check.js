// How each boat takes each hazard: sh tests/run.sh hazards.check.js [boat] [hazard]. A table to read, with a check that the sums hold.
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Crew } from '../src/sail/crew.js';
import { Wakes } from '../src/sail/wake.js';
import { Hazards, HAZARDS, SIZES, details } from '../src/sail/hazards.js';

const args = globalThis.arguments || globalThis.process?.argv.slice(2) || [], say = globalThis.print || console.log;
/** fight: do what the tip says, for those that can be beaten that way. breaks: sails can tear and the mast can go. */
export function run(id, kind, size = 'big', seed = 1, fight = false, breaks = false) {
  let a = seed; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647); rnd(); rnd();
  const wx = new Weather({ tws: 14 * KN, from: 0, gust: 0.5, sea: 'sheltered' }), b = new Boat(id, SAILING[id]), depth = () => 40, H = new Hazards(depth, rnd), wakes = new Wakes(), crew = new Crew(b); b.damage.on = breaks; b.damage.rnd = rnd;
  wx.bed = (x, z) => Math.max(-depth(x, z), H.bed(x, z)); b.setCrew({ n: SAILING[id].crewIn?.n || 2, kg: 80, at: 'windward' }); b.reset({ heading: 290, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.autoSail = true; crew.prepare(14); crew.holdWind(70);
  const tick = () => { wx.step(1 / 60); H.step(1 / 60, b, wx); if (H.craft.length) { wakes.step(1 / 60); for (const q of H.craft) wakes.add(q, 1 / 60, wx.carried); wakes.rock(b, wx, 1 / 60); } crew.update(1 / 60); b.step(1 / 60, wx); b.aground = -wx.bed(b.p[0], b.p[2]) < b.draftNow; };
  for (let i = 0; i < 1200; i++) tick(); wx.odd = H; const no = H.start(kind, b, size); if (no) return { no }; if (fight && kind === 'pirates') crew.holdWind(45); if (fight && kind === 'skiffs') H.weave(b); if (fight && kind === 'wave') { b.c.helm = 'heading'; b.c.target = (Math.atan2(-H.now.dir[0], H.now.dir[1]) * 180 / Math.PI + 360) % 360; }
  let fast = 0, high = 0, t = 0, rams = 0, near = 1e9, clear = 0; const o = {}; for (; H.now && t < 260; t += 1 / 60) { tick(); if (!b.capsized) clear = Math.max(clear, b.p[1] - wx.water(b.p[0], b.p[2], o).h); rams = H.trial?.rams || 0 || rams; near = Math.min(near, H.now ? Math.hypot(H.now.x - b.p[0], H.now.z - b.p[2]) : 1e9); fast = Math.max(fast, Math.hypot(...b.v)); high = Math.max(high, Math.abs(b.p[1])); if (![...b.p, ...b.v, ...b.q].every(Number.isFinite)) return { no: `blew up at ${t.toFixed(1)} s` }; }
  return { ...H.past[0], rams, near, clear, t, fast, high, still: !!H.now };
}
if (args !== undefined && !globalThis.HAZARD_IMPORT) {
  const fight = args[3] === 'fight', breaks = args[3] === 'damage', boats = args[0] && args[0] !== 'all' ? [args[0]] : Object.keys(SAILING), kinds = args[1] ? [args[1]] : Object.keys(HAZARDS); let bad = 0;
  for (const kind of kinds) { say(`\n${HAZARDS[kind].name}`); for (const id of boats) { const r = run(id, kind, args[2] || 'big', +args[4] || 1, fight, breaks); if (r.no || r.still) { bad++; say(`  ${id}: ${r.no || 'never ended'}`); continue; } say(`  ${id.padEnd(18)} ${r.verdict}: ${details(r)}; ${r.jolt.toFixed(1)} g, ${(r.fast / KN).toFixed(0)} kn, up or down ${r.high.toFixed(1)} m, ${r.t.toFixed(0)} s${kind === 'orcas' ? `, rammed ${r.rams} times` : kind === 'wave' ? `, at most ${r.clear.toFixed(1)} m clear of the water` : kind === 'pirates' ? `, ${r.near.toFixed(0)} m off at the nearest` : ''}`); if (r.fast > 25 || r.high > 25) bad++; } }
  say(bad ? `\n${bad} went wrong` : '\nall of them held together'); if (bad && globalThis.quit) quit(1);
}
