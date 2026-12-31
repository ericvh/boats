// Waves of the visitor's choosing (Weather.setWaves), where crests break, and what is sent of both when sailing together: `tests/run.sh waves.check.js`.
import { Weather, KN, HEIGHTS, PERIODS, lengthOf, breaksAt, breaking } from '../src/sail/weather.js';
import { packWorld, cleanWorld, followWorld, signature } from '../src/sail/world.js';
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `  (${more})` : ''}`); if (!pass) bad++; };
const sea = (hs, period, o = {}) => { const wx = new Weather({ tws: 14 * KN, sea: 'bay', gust: 0, ...o }); wx.setWaves(hs, period); wx._waves(1); return wx; };
/** What a buoy would measure over 50 minutes: the significant height. And the period the sea's energy is densest at, from the waves themselves (they are 1.16 times apart in period, so no nearer than that). */
function measure(wx) {
  const o = {}, dt = 0.25, N = 12000; let sum = 0; for (let i = 0; i < N; i++) { wx.t = i * dt; wx.water(3, -7, o); sum += o.h * o.h; }
  const own = wx.waves.slice(0, 14); let best = 0, at = 0; own.forEach((c, i) => { const hi = i + 1 < own.length ? (c.w + own[i + 1].w) / 2 : c.w * 1.08, lo = i ? (c.w + own[i - 1].w) / 2 : c.w * 0.93, S = (c.a * c.a) / 2 / (hi - lo); if (S > best) { best = S; at = (2 * Math.PI) / c.w; } });
  return { hs: 4 * Math.sqrt(sum / N), period: at };
}
const near = (a, b) => Math.abs(a - b) < 1e-9;

{ // nothing chosen: the wind's own sea, as it always was
  const a = new Weather({ tws: 20 * KN, sea: 'open' }), b = new Weather({ tws: 20 * KN, sea: 'open' }); b.setWaves(3, 9); b._waves(1); b.setWaves(null, null); b._waves(1);
  ok('chosen and then let go, the sea is the wind\'s again, wave for wave', a.waves.every((c, i) => c.k === b.waves[i].k && c.a === b.waves[i].a) && b.stretch === 1 && !b.picked, `${a.hs.toFixed(2)} m`);
}
for (const [hs, T] of [[0.6, 3], [1, 4], [1.5, 6], [2.5, 8], [4, 11], [6, 15], [1.5, 15]]) {
  const wx = sea(hs, T), m = measure(wx);
  ok(`${hs} m every ${T} s: a buoy measures that`, Math.abs(m.hs - hs) < 0.06 * hs && Math.abs(m.period - T) < 0.17 * T && Math.abs(wx.hs - hs) < 0.02 * hs && near(wx.period, T), `${m.hs.toFixed(2)} m, ${m.period.toFixed(1)} s`);
}
{ const wx = sea(4, 3); ok('waves 3 s apart cannot stand 4 m high: they come as high as they can', wx.hs < lengthOf(3) / 19 && wx.hs > lengthOf(3) / 26 && near(wx.period, 3), `${wx.hs.toFixed(2)} m, ${lengthOf(3).toFixed(0)} m apart`); }
{ const wx = sea(2.5, null), young = sea(null, 6), as = new Weather({ tws: 14 * KN, sea: 'bay', gust: 0 });
  ok('a height alone: the period of a wind sea that high', wx.hs > 2.45 && wx.period > 5 && wx.period < 9, `${wx.period.toFixed(1)} s`);
  ok('a period alone: the height the wind raises', Math.abs(young.hs - as.hs) < 0.02 && near(young.period, 6), `${young.hs.toFixed(2)} m`); }
{ const wx = sea(3, 8, { mix: 'crossing' }); ok('with a crossing swell the two together are the height chosen', Math.abs(wx.hs - 3) < 0.1 && wx.seas.length === 2, wx.seas.map((s) => s.hs.toFixed(2)).join(' + ')); }
{ const wx = sea(3, 8); wx.flat = true; wx._waves(1); ok('flat is flat', wx.hs === 0); wx.setWaves(1, 4); ok('and choosing waves ends it', !wx.flat); }
{ const wx = new Weather({ tws: 14 * KN, sea: 'bay', gust: 0 }), o = {}; for (let i = 0; i < 600; i++) wx.step(1 / 30); wx.at = [40, 25]; wx.water(40, 25, o); const was = o.h; wx.setWaves(3, 12); wx.step(1 / 30); wx.water(40, 25, o);
  ok('chosen while sailing, the water under the boat does not jump', Math.abs(o.h - was) < 0.05, `${(o.h - was).toFixed(3)} m`); for (let i = 0; i < 30 * 120; i++) wx.step(1 / 30); ok('and the sea has grown into it two minutes on', Math.abs(wx.hs - 3) < 0.1 && near(wx.period, 12), `${wx.hs.toFixed(2)} m`); }
ok('the heights and periods on the menu are ones the sea can take', HEIGHTS.every((h) => Math.abs(sea(h, null).hs - h) < 0.03 * h) && PERIODS.every((t) => near(sea(null, t).period, t)));

{ // the boat feels them
  const ride = (hs, T) => { const b = new Boat('mono48', SAILING.mono48), wx = new Weather({ tws: 14 * KN, from: 0, gust: 0, sea: 'bay' }); wx.setWaves(hs, T); wx._waves(1); b.reset({ heading: 310, speed: 3 }); Object.assign(b.c, { helm: 'wind', target: 50 }); let p = 0, v = 0, n = 0, up = 0; for (let i = 0; i < 60 * 150; i++) { wx.step(1 / 60); b.step(1 / 60, wx); if (i > 60 * 50) { n++; p += b.out.pitch ** 2; v += b.out.bsp; up += b.v[1] ** 2; } } return { pitch: Math.sqrt(p / n), bsp: v / n, heave: Math.sqrt(up / n), over: b.capsized }; };
  const calm = ride(0.3, 2), steep = ride(1.5, 5), swell = ride(1.5, 14);
  ok('she pitches far more in 1.5 m every 5 s than in 0.3 m', steep.pitch > 3 * Math.max(calm.pitch, 0.3) && !steep.over, `${calm.pitch.toFixed(1)}, ${steep.pitch.toFixed(1)} deg`);
  ok('and is slower to windward for it', steep.bsp < calm.bsp - 0.3, `${calm.bsp.toFixed(1)}, ${steep.bsp.toFixed(1)} kn`);
  ok('a 1.5 m swell every 14 s lifts her without the pitching, and costs her little', swell.pitch < 0.6 * steep.pitch && swell.bsp > steep.bsp + 0.2 && swell.heave > 0.15, `${swell.pitch.toFixed(1)} deg, ${swell.bsp.toFixed(1)} kn`);
}

{ // breaking
  const share = (wx) => breaking(wx.waves, wx.tws / KN), count = (wx) => { let n = 0; const N = 40000, thr = breaksAt(wx.tws / KN); for (let i = 0; i < N; i++) { const x = (i * 7.31) % 2900, z = (i * 3.77) % 3100; let s = 0; for (const c of wx.waves) s += c.a * c.k * Math.cos(c.kx * x + c.kz * z + c.phase); if (s > thr) n++; } return n / N; };
  const light = new Weather({ tws: 8 * KN, sea: 'bay' }), gale = new Weather({ tws: 36 * KN, sea: 'open' }), steep = sea(2.5, 5), swell = sea(4, 15);
  ok('hardly a crest breaks in 8 knots; one to four in a hundred of the sea is breaking in a gale', share(light) < 0.001 && share(gale) > 0.008 && share(gale) < 0.04, `${(100 * share(light)).toFixed(2)}%, ${(100 * share(gale)).toFixed(1)}%`);
  ok('a steep sea breaks in little wind, a long swell twice as high does not', share(steep) > 0.02 && share(swell) < 1e-4, `${(100 * share(steep)).toFixed(1)}%, ${(100 * share(swell)).toFixed(3)}%`);
  ok('and that is the share of the water where the waves\' sum is over the mark', [gale, steep].every((wx) => Math.abs(count(wx) - share(wx)) < 0.4 * share(wx)), `${(100 * count(gale)).toFixed(1)}%, ${(100 * count(steep)).toFixed(1)}%`);
  ok('wind tips crests over sooner', breaksAt(40) < breaksAt(10) && breaksAt(0) === breaksAt(8));
}

{ // sailing together: the host's choice goes with the wind
  const app = (wx) => ({ wx, sky: { want: {}, moonIs: null, set() {} }, tide: { time: 0, rate: 1, range: 0 }, current: { kn: 0, to: 0 }, place: null, live: null, setMoon() {}, setClock() {}, setTide() {}, setCurrent() {} });
  const host = app(sea(2.5, 6)), guest = app(new Weather({ tws: 9 * KN })), before = signature(host); const w = cleanWorld(JSON.parse(JSON.stringify(packWorld(host, 1000))));
  followWorld(guest, w, 1000); guest.wx._waves(1); ok('the others get the host\'s waves', guest.wx.chosen.hs === 2.5 && guest.wx.chosen.period === 6 && Math.abs(guest.wx.hs - host.wx.hs) < 0.01, `${guest.wx.hs.toFixed(2)} m`);
  host.wx.setWaves(null, null); ok('a change of them counts as a change of the weather', signature(host) !== before); followWorld(guest, cleanWorld(JSON.parse(JSON.stringify(packWorld(host, 2000)))), 2000); ok('and lose them when the host lets go', guest.wx.chosen.hs === null && guest.wx.chosen.period === null);
  const odd = packWorld(host, 3000); odd.wx.high = 'tall'; odd.wx.every = 900; const c = cleanWorld(JSON.parse(JSON.stringify(odd))); ok('nonsense from the wire is not a sea', c.wx.high === null && c.wx.every === 18);
  const old = packWorld(host, 4000); delete old.wx.high; delete old.wx.every; ok('a host on an older version sends none, and that is no choice', cleanWorld(old).wx.high === null);
}
log(bad ? `${bad} failed` : 'all passed'); if (bad) throw new Error('waves checks failed');
