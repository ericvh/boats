// Boats sailed round the race card by a simple helmsman: tests/run.sh race.check.js [boat|all] [card|all] [tws] [beat]
import { SAILING } from '../src/sail/specs.js';
import { Boat, wrap } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Crew, bestAngles } from '../src/sail/crew.js';
import { Race, CARD } from '../src/sail/race.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || [], [id = 'mono26', card = 'all', tws = 12, beat = 'short'] = a, DEG = Math.PI / 180;
for (const k of id === 'all' ? Object.keys(SAILING) : [id]) for (const c of card === 'all' ? Object.keys(CARD) : [card]) {
  const b = new Boat(k, SAILING[k]), wx = new Weather({ tws: tws * KN, from: 20, gust: 0.4, sea: 'sheltered' }), crew = new Crew(b), R = new Race(() => 40); wx.bed = () => -40; b.reset({ heading: 310, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.prepare(+tws); crew.holdWind(70);
  const no = R.begin(b, 20, +tws, { card: c, beat, start: 'one', prep: 'P' }); if (no) { log(k, c, no); continue; } const C = R.course, said = [], { up, down } = bestAngles(k, +tws), at = (u, r) => [C.mid[0] + C.up[0] * u + C.right[0] * r, C.mid[1] + C.up[1] * u + C.right[1] * r];
  let plan = '', leg = -2, via = [], calm = 0; const L = b.spec.lwl, off = Math.max(22, L * 2);
  for (let i = 0; i < 60 * 5400 && !b.capsized && R.on && !R.over; i++) {
    wx.step(1 / 60); crew.update(1 / 60); b.step(1 / 60, wx); R.step(1 / 60, b); for (const e of R.events.splice(0)) if (e.text) said.push(`${R.t.toFixed(0)} ${e.text}`); if (i % 30) continue;
    if (R.next !== leg) { leg = R.next; if (leg < 0) via = [at(-90, 30)]; else if (leg < C.legs.length) { const M = C.path[leg + 1], A = C.path[leg], B = C.path[leg + 2], n = (p) => { const l = Math.hypot(p[0] - M[0], p[1] - M[1]); return [(p[0] - M[0]) / l, (p[1] - M[1]) / l]; }, x = n(A), y = n(B), l = Math.hypot(x[0] + y[0], x[1] + y[1]), d = [-(x[0] + y[0]) / l, -(x[1] + y[1]) / l], r = [-d[1], d[0]], q = (p, s) => [M[0] + d[0] * p * off + r[0] * s * off, M[1] + d[1] * p * off + r[1] * s * off]; via = [q(0.1, 1), q(1, 0.3), q(0.6, -1)]; } else via = [at(20, 0), at(-60, 0)]; }      // gybe for home close to the line: from further up, her course past the middle leads to one of its ends
    const turnAt = R.started ? Math.max(14, L) : 20; while (via.length > 1 && Math.hypot(via[0][0] - b.p[0], via[0][1] - b.p[2]) < turnAt) via.shift(); const here = [b.p[0] - C.mid[0], b.p[2] - C.mid[1]], u = here[0] * C.up[0] + here[1] * C.up[1], r = here[0] * C.right[0] + here[1] * C.right[1], sd = Math.sign(r) || 1, away = C.half + 60;
    if (!R.started && R.t > 0 && u > 0 && plan !== 'back') { plan = 'back'; via = [at(u + 10, sd * away), at(-60, sd * away), at(-70, 0)]; } else if (!R.started && plan === 'back' && via.length === 1 && u < -35 && Math.abs(r) < C.half) { plan = ''; via = [at(40, 0)]; } else if (!R.started && R.t > -8 && plan !== 'back') via = [at(40, 0)];
    if (R.started && leg === C.legs.length && u < -L && !R.penalty && via.length === 1) via = [at(u - 5, sd * away), at(60, sd * away), at(20, 0), at(-60, 0)];      // missed it: round again
    const T = via[0], brg = Math.atan2(T[0] - b.p[0], -(T[1] - b.p[2])) / DEG, w = wrap(b.out.twd - brg), tack = Math.sign(b.out.twa) || 1; calm -= 0.5;
    const beatTo = (ang, sign) => { if (b.c.helm !== 'wind' || Math.sign(b.c.target) !== sign || Math.abs(Math.abs(b.c.target) - ang) > 2) { b.c.helm = 'wind'; b.c.target = sign * ang; b.auto.i = 0; } };
    if (Math.abs(w) < up) { if (calm <= 0 && Math.sign(w) !== tack && Math.abs(w) > up - 12) { beatTo(up, -tack); calm = 14; } else if (calm <= 0 || b.c.helm !== 'wind') beatTo(up, calm > 0 ? Math.sign(b.c.target) || tack : tack); }
    else if (Math.abs(w) > down) { if (calm <= 0 && Math.sign(w) !== tack && Math.abs(w) < down + 12) { beatTo(down, -tack); calm = 14; } else if (calm <= 0 || b.c.helm !== 'wind') beatTo(down, calm > 0 ? Math.sign(b.c.target) || tack : tack); }
    else { b.c.helm = 'heading'; b.c.target = (brg + 360) % 360; }
  }
  log(`${k.padEnd(11)} ${c}  ${R.over ? 'ok  ' : b.capsized ? 'CAPSIZED' : 'NOT FINISHED'} ${R.over ? R.result : R.view.text}, started ${R.late?.toFixed(0)} s late; ${R.splits.length} of ${C.legs.length + 1} legs, par ${C.par.map((x) => x.toFixed(0)).join('+')}`); if (id !== 'all' && card !== 'all') said.forEach((x) => log(`   ${x}`)); else if (!R.over || R.code) log(`   ${said.slice(-4).join(' / ')}`);
}
