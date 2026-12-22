// The other boats and the racing (sim/fleet.js, sim/skipper.js), without the app: `node native/visionos/tools/fleet.check.js`
// (Node 22 or later). The other boats sail the race card, and most must get round it; a touch, a start called back and
// what the app draws are checked on their own. Each race is the same every time.
import { SAILING, fitted } from '../../../src/sail/specs.js';
import { Boat } from '../../../src/sail/boat.js';
import { Weather, KN } from '../../../src/sail/weather.js';
import { Crew } from '../../../src/sail/crew.js';
import { Fleet, FLAGS, choices } from '../sim/fleet.js';

let bad = 0; const ok = (what, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const STEP = 1 / 60;

/** Yours, on the wind, and n others near her. */
function sea(id, tws, n, { mixed = false, seed = 1 } = {}) {
  const wx = new Weather({ tws: tws * KN, from: 0, gust: 0.35, sea: 'bay' }), b = new Boat(id, fitted(id, {})), crew = new Crew(b); b.reset({ heading: 300, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.prepare(tws); crew.holdWind(60);
  const F = new Fleet(b, crew, wx, dice(seed * 7919)), said = []; F.muster(n, mixed, Object.keys(SAILING));
  const run = (secs, until = () => false) => { for (let t = 0; t < secs && !until(); t += STEP) { wx.step(STEP); crew.update(STEP); b.step(STEP, wx); F.step(STEP); said.push(...F.heard()); } };
  return { F, b, wx, crew, said, run };
}

// ---- round the course. Yours sails out of the way; the others race
let home = 0;
for (const [id, card, tws, seed] of [['mono25', 'W1', 12, 1], ['cruisingcat51', 'W1', 14, 2], ['perfcat50', 'T1', 16, 3]]) {
  const s = sea(id, tws, 3, { seed }); s.run(10); const no = s.F.begin({ card, beat: 'short', start: 'one', prep: 'P' }), races = s.F.others.map((e) => e.race);
  s.run(1800, () => races.every((r) => r.over || r.code)); const done = races.filter((r) => r.over && !r.code).length; home += done;
  ok(`${id} round ${card} in ${tws} knots: each finishes, or is out for running into another`, no === '' && done && races.every((r) => r.over || r.code), s.F.standings().filter((r) => !r.me).map((r) => `${r.name} ${r.text}`).join(', '));
  ok('  each finish is told and heard', done === s.said.filter((e) => /has finished/.test(e.text || '')).length && s.said.filter((e) => e.sounds).length >= 3 + done);
}
ok('most of them finish', home >= 6, `${home} of 9`);

{ // ---- the boats that come out
  const same = sea('cruisingcat51', 12, 3).F.others, mix = sea('mono25', 12, 5, { mixed: true }).F.others, none = sea('mono25', 12, 0).F;
  ok('boats like yours', same.length === 3 && same.every((e) => e.boat.id === 'cruisingcat51')); ok('or a mixture with as many hulls', mix.length === 5 && new Set(mix.map((e) => e.boat.id)).size > 1 && mix.every((e) => e.boat.spec.mono));
  none.step(STEP); ok('or none', none.others.length === 0 && none.view() === null && none.status() === null);
}

{ // ---- run into on port tack, she is in the wrong, and owes two turns or is out
  const s = sea('mono25', 12, 1), e = s.F.others[0]; s.F.begin({ card: 'W1', beat: 'short', start: 'one', prep: 'P' }); s.F.race.t = 5; s.F.now = 5; s.F.step(STEP); e.skipper.think = () => {};
  const put = (q, x, z, heading) => { q.reset({ x, z, heading, speed: 2.5 }); q._instruments(s.wx.wind(x, z, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); }; put(s.b, 1000, 1000, 315); s.crew.holdWind(45); put(e.boat, 988, 1000, 45); e.crew.holdWind(45);
  s.said.length = 0; s.run(8); const call = s.said.find((m) => /touched you/.test(m.text || ''));
  ok('a boat on port tack that runs into you is in the wrong (10)', /in the wrong.*rule 10/.test(call?.text || '') && s.said.some((m) => m.bump > 0) && (e.race.penalty?.left === 2 || e.race.code === 'DSQ') && !s.F.race.penalty, call?.text);
}

{ // ---- the committee
  const s = sea('mono25', 12, 2), F = s.F; ok('no such race', F.begin({ card: 'Z9', beat: 'short', start: 'one', prep: 'P' }) !== ''); F.begin({ card: 'O1', beat: 'short', start: 'five', prep: 'I' }); s.run(3);
  const v = [...F.view()]; ok('what is in the water', v.length === 24 + 6 + 3 + 5 + FLAGS.length + 1 && v.every(Number.isFinite) && [0, 6, 12, 18].every((i) => v[i] === 1) && v[33] === 1 && v[30] === 0);
  const flag = (f) => F.view()[38 + FLAGS.indexOf(f)]; ok('the orange flag is up, and the class flag is not', flag('orange') === 1 && flag('class') === 0);
  const canSkip = F.status().canSkip; F.ask('skip'); s.run(6); ok('on to the warning signal', canSkip && flag('class') === 1 && F.others.every((e) => Math.abs(e.race.t - F.race.t) < 0.05), `${F.race.t.toFixed(1)} s`);
  F.ask('postpone'); s.run(3); ok('postponed, for every boat', flag('AP') === 1 && F.others.every((e) => e.race.postponed) && F.status().postponed); F.ask('resume'); s.run(1); ok('and on again', !F.race.postponed && F.others.every((e) => !e.race.postponed && Math.abs(e.race.t - F.race.t) < 0.05));
  F.ask('abandon'); s.run(1); ok('abandoned, for every boat', F.all.every((e) => e.race.code === 'Abandoned')); F.ask('stop'); ok('and taken away', F.view() === null && F.all.every((e) => !e.race.on));
  const C = choices(); ok('the race card', C.cards.length === 5 && C.preps.every((p) => p.length === 3));
}
if (bad) { console.log(`${bad} failed`); process.exitCode = 1; } else console.log('All well.');
