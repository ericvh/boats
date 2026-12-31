// Gusts that land and spread (weather.js PUFF): what the sails feel of a puff, that the water shows the same puff, and that boats sailing together get the same ones: `tests/run.sh gusts.check.js`.
import { Weather, KN, PUFF, fingers } from '../src/sail/weather.js';
import { packWorld, cleanWorld, followWorld } from '../src/sail/world.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `  (${more})` : ''}`); if (!pass) bad++; };
const DEG = Math.PI / 180, air = (gust, from = 0, tws = 14) => { const wx = new Weather({ tws: tws * KN, from, gust, flat: true }); for (let i = 0; i < 900; i++) wx.step(0.1); return wx; };
const rnd = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
/** Which way the wind blows at a place, degrees clockwise of the way the mean wind blows; and how fast, against the mean at that height. */
const felt = (wx, x, z, h = 10) => { const w = wx.wind(x, z, h, [0, 0, 0]), prof = Math.log(h / 2e-4) / Math.log(10 / 2e-4); return { turn: ((Math.atan2(w[0], -w[2]) / DEG - (wx.from + wx.shift + 180) + 900) % 360) - 180, more: Math.hypot(w[0], w[2]) / (wx.tws * prof) - 1, up: w[1] }; };

{ // a steady wind is as it always was: the polars are sailed in it
  const wx = air(0, 40), w = wx.wind(123, -456, 7, [0, 0, 0]), prof = Math.log(7 / 2e-4) / Math.log(10 / 2e-4), d = 220 * DEG;
  ok('with no gusts the wind is the plain wind', w[0] === wx.tws * prof * Math.sin(d) && w[1] === 0 && w[2] === -wx.tws * prof * Math.cos(d) && wx.gustAt(5, 5) === 0 && wx.puffs(0, 0, 2000, []) === 0);
}

for (const [name, gust, top] of [['some', 0.5, [0.15, 0.5]], ['squally', 1.1, [0.35, 1.1]]]) { // how much wind, how often
  const wx = air(gust); let sum = 0, most = 0, over = 0, n = 0, turned = 0, down = 0;
  for (let t = 0; t < 60; t++) { for (let i = 0; i < 40; i++) wx.step(0.1); for (let k = 0; k < 1500; k++) { const x = (rnd() - 0.5) * 6000, z = (rnd() - 0.5) * 6000, f = felt(wx, x, z); sum += f.more; most = Math.max(most, f.more); if (f.more > 0.1 * gust) over++; turned = Math.max(turned, Math.abs(f.turn)); down = Math.min(down, f.up); n++; } }
  ok(`${name}: the mean wind is still the mean`, Math.abs(sum / n) < 0.03 * gust, `${(100 * sum / n).toFixed(1)}% off`);
  ok(`${name}: the hardest puff`, most > top[0] && most < top[1], `${(100 * most).toFixed(0)}% more wind`);
  ok(`${name}: puffs are about, but most of the water is between them`, over / n > 0.05 && over / n < 0.4, `${(100 * over / n).toFixed(0)}% of the water in one`);
  ok(`${name}: the wind is turned in them, and comes down`, turned > 8 * gust && turned < 40 * gust && down < -0.2 * gust, `up to ${turned.toFixed(0)} degrees, ${(-down).toFixed(1)} m/s down at 10 m`);
}

{ // one puff, the wind from the north (blowing south: +z): what a boat finds in each part of it
  const wx = air(1.1), list = [], n = wx.puffs(0, 0, 3000, list); let best = -1; for (let k = 0; k < n; k++) if (best < 0 || list[5 * k + 3] > list[5 * best + 3]) best = k;
  const [x, z, a, e] = list.slice(5 * best, 5 * best + 4), mean = (dx, dz) => { let t = 0, m = 0, u = 0, c = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const f = felt(wx, x + (dx + i * 0.06) * a, z + (dz + j * 0.06) * a); t += f.turn; m += f.more; u += f.up; c++; } return { turn: t / c, more: m / c, up: u / c }; };
  const mid = mean(0, 0), front = mean(0, 0.5), back = mean(0, -0.5), west = mean(-0.5, 0), east = mean(0.5, 0), rim = mean(0, 0.85);
  ok('the strongest puff about is a real one', n > 20 && e > 0.2 && a > 40 && a <= PUFF.widest, `${n} puffs; this one ${a.toFixed(0)} m across its half, strength ${e.toFixed(2)}`);
  ok('it blows hardest along its downwind side, and least at its back', front.more > mid.more * 0.9 && front.more > back.more + 0.5 * e, `front ${front.more.toFixed(2)}, middle ${mid.more.toFixed(2)}, back ${back.more.toFixed(2)}`);
  ok('the wind fans out: turned to the west on its west side and to the east on its east', west.turn > 4 && east.turn < -4, `${west.turn.toFixed(0)} and ${east.turn.toFixed(0)} degrees`);      // blowing south, a turn clockwise is towards the west
  ok('the air comes down in its middle and goes up again at its rim', mid.up < -0.3 && rim.up > 0 && felt(wx, x, z, 2).up > mid.up, `${mid.up.toFixed(2)} and ${rim.up.toFixed(2)} m/s at 10 m`);
}

{ // a puff lands, spreads and fades, in the air that carries it
  const wx = air(0.5), a0 = [], b0 = []; let grew = 0, shrank = 0, moved = 0, born = 0, same = 0;
  const n0 = wx.puffs(0, 0, 2500, a0), d0 = [...wx.drift]; for (let i = 0; i < 100; i++) wx.step(0.1); const n1 = wx.puffs(0, 0, 2500, b0), by = [wx.drift[0] - d0[0], wx.drift[1] - d0[1]];
  for (let k = 0; k < n1; k++) { let j = 0; while (j < n0 && a0[5 * j + 4] !== b0[5 * k + 4]) j++; if (j === n0) { born++; continue; } same++; if (b0[5 * k + 2] > a0[5 * j + 2]) grew++; else shrank++; moved = Math.max(moved, Math.hypot(b0[5 * k] - a0[5 * j] - by[0], b0[5 * k + 1] - a0[5 * j + 1] - by[1])); }
  ok('ten seconds on, every puff has spread further, and gone downwind with the air', same > 20 && grew === same && moved < 1e-6 && Math.hypot(...by) > 50, `${same} puffs, ${grew} wider; ${Math.hypot(...by).toFixed(0)} m downwind, out by ${moved.toExponential(1)} m`);
  ok('and new ones have landed', born > 0 && born < same, `${born}`);
}

{ // what is drawn is what is felt: the list the sea draws from (sea.js _puffs, Gusts.swift), added up as they add it
  const wx = air(1.1, 250), list = [], cx = 310, cz = -95, n = wx.puffs(cx, cz, 700, list), d = (wx.from + wx.shift + 180) * DEG; let worst = 0, most = 0;
  for (let k = 0; k < 400; k++) {
    const px = (rnd() - 0.5) * 900, pz = (rnd() - 0.5) * 900; let g = -wx.gust * PUFF.lull, ox = 0, oz = 0;
    for (let i = 0; i < 5 * n; i += 5) { const dx = px - list[i], dz = pz - list[i + 1], a = list[i + 2], s2 = (dx * dx + dz * dz) / (a * a); if (s2 >= 1) continue; const f = (1 - s2) ** 2 * list[i + 3] * fingers(dx, dz, s2, list[i + 4]); g += f; ox += dx * f * PUFF.out / a; oz += dz * f * PUFF.out / a; }
    const drawn = Math.hypot((1 + g) * Math.sin(d) + ox, -(1 + g) * Math.cos(d) + oz) - 1, is = wx.gustAt(cx + px, cz + pz); worst = Math.max(worst, Math.abs(drawn - is)); most = Math.max(most, is);
  }
  ok('the puffs listed for drawing add up to the wind the sails feel', worst < 1e-9 && most > 0.1, `${n} puffs, out by ${worst.toExponential(1)}`);
}

{ // sailing together: a guest who follows the host's world has the host's puffs
  const fake = (wx) => ({ wx, sky: { want: {}, moonIs: null, set() {} }, tide: { time: 0, rate: 1, range: 0 }, current: { kn: 0, to: 0, tidal: false }, place: null, live: null, setMoon() {}, setClock() {}, setTide() {}, setCurrent() {} });
  const H = fake(air(0.5, 70)), G = fake(new Weather({ tws: 9 * KN, from: 10, gust: 1.1, flat: true })); for (let i = 0; i < 77; i++) G.wx.step(0.1);
  followWorld(G, cleanWorld(JSON.parse(JSON.stringify(packWorld(H, 1000)))), 1000); H.wx.step(0); G.wx.step(0); let worst = 0, most = 0;
  for (let k = 0; k < 200; k++) { const x = (rnd() - 0.5) * 3000, z = (rnd() - 0.5) * 3000, a = H.wx.wind(x, z, 12, [0, 0, 0]), b = G.wx.wind(x, z, 12, [0, 0, 0]); worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); most = Math.max(most, Math.abs(H.wx.gustAt(x, z))); }
  ok('host and guest have the same wind everywhere', worst < 1e-9 && most > 0.05, `out by ${worst.toExponential(1)} m/s`);
}
log(bad ? `${bad} failed` : 'all passed'); if (bad) throw new Error('gust checks failed');
