// The waves boats make (src/sail/wake.js) and how they rock other boats, without drawing them: `tests/run.sh wake.check.js`.
import { SAILING, fitted } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { ray, Shape, Wakes, ANGLES, CUSP, PAST, SLOTS, SPEED, SPEEDS, STRIDE } from '../src/sail/wake.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `  (${more})` : ''}`); if (!pass) bad++; };
const DEG = Math.PI / 180, make = (id) => new Boat(id, fitted(id, {}));

{ // the pattern: seen from the boat, what she made lies within Kelvin's angle, whatever her speed
  const widest = (U) => { let most = 0, at = 0; for (let th = 0; th < 1.5; th += 0.001) { const r = ray(U, 10, th), a = Math.atan2(r.aside, U * 10 - r.ahead); if (a > most) { most = a; at = th; } } return [most / DEG, at]; };
  const slow = widest(2), fast = widest(8); ok('the arms lie 19.5 degrees off her track at any speed', Math.abs(slow[0] - 19.47) < 0.02 && Math.abs(fast[0] - 19.47) < 0.02 && Math.abs(slow[1] - CUSP) < 0.002, `${slow[0].toFixed(2)}, ${fast[0].toFixed(2)}`);
  const U = 7 * KN, a = ray(U, 20, 0), b = ray(U, 20.001, 0), long = (2 * Math.PI * (U * 0.001 - (b.ahead - a.ahead))) / (b.phase - a.phase); ok('the waves across her track are as long as waves that keep up with her', Math.abs(long - (2 * Math.PI * U * U) / 9.81) < 0.01, `${long.toFixed(1)} m at 7 knots`);
}

/** A measure of how big her waves are: the root of the energy they carry off. */
const size = (S, kn) => { const o = new Float32Array(ANGLES * 4), U = kn * KN; S.row(Math.round(U / SPEED), o, 0); let s = 0; for (let a = 0; a < ANGLES; a++) for (let j = 0; j < 4; j++) s += o[a * 4 + j] ** 2 * Math.cos((a * 1.3) / (ANGLES - 1)) ** 3; return U * Math.sqrt(s); };
for (const id of Object.keys(SAILING)) {
  const b = make(id), S = new Shape(b.hull, b.wave), at = [3, 6, 9, 12].map((k) => size(S, k)), all = new Float32Array(ANGLES * 4); let sound = true; for (let i = 0; i < SPEEDS; i++) { S.row(i, all, 0); if (!all.every(Number.isFinite)) sound = false; }
  ok(`${id}: small waves at 3 knots, big ones at 9`, sound && at[0] < at[2] * 0.4 && at[2] > 0, at.map((x) => x.toFixed(3)).join(', '));
}
{ const heavy = make('mono48'), light = make('perfcat50'), a = size(new Shape(heavy.hull, heavy.wave), 8), c = size(new Shape(light.hull, light.wave), 8); ok('a heavy monohull makes bigger waves than either slim hull of a fast catamaran', a > 1.5 * c, `${a.toFixed(3)} against ${c.toFixed(3)}`); }

{ // tracks
  const W = new Wakes(3), run = (b, secs, kn, turn = 0) => { b.out.bsp = kn; for (let t = 0; t < secs; t += 1 / 30) { const h = b.heading * DEG; b.p[0] += (Math.sin(h) * kn * KN) / 30; b.p[2] -= (Math.cos(h) * kn * KN) / 30; W.step(1 / 30); W.add(b, 1 / 30, [0, 0]); } };
  const one = make('mono25'), two = make('cruisingcat51'); one.reset({ x: 0, z: 0, heading: 90, speed: 3 }); two.reset({ x: 50, z: 50, heading: 0, speed: 3 }); run(one, 60, 6); W.list();
  const T = W.slots[0], o = T.head * STRIDE; ok('one hull: a bow and a stern, each with waves and white water', W.nSources === 2 && W.nTrails === 2); ok('the head of the track is where she is', Math.abs(W.past[o] - one.p[0]) < 1e-3 && Math.abs(W.past[o + 2] - 6 * KN) < 0.05 && T.n === PAST);
  run(two, 5, 8); W.list(); ok('and two hulls twice as many', W.nSources === 6 && W.nTrails === 6); W.list(5000, 0, 100); ok('none is listed far from all of them', W.nSources === 0);
  two.p[0] += 500; run(two, 0.05, 8); ok('put somewhere else, she starts a new one', W.slots[1].n === 1);
  const more = make('mono26'), last = make('dinghy15'); run(more, 1, 5); run(last, 1, 5); ok('no more boats have wakes than there is room for', W.slots.filter(Boolean).length === 3 && !W.slots.some((q) => q.boat === one) && SLOTS >= 10);
  for (let i = 0; i < 70; i++) W.step(1); ok('a boat that has gone leaves the water smooth', W.slots.every((q) => !q));
}
// ---- one boat's wake under another
/** `id` steams at kn past `other`, who lies stopped `off` metres to the side; gives how far she rolls and heaves, and what W has of it. */
function pass(id, kn, other, off, wakes = true) {
  const wx = new Weather({ flat: true, gust: 0, tws: 0.01 }), W = new Wakes(), a = make(id), b = make(other); wx._waves(1); b.c.headsail = -1; b.c.mainUp = b.hoisted = b.unfurled = 0; b.c.autoTrim = false; b.c.helm = 'hand'; b.reset({ x: 0, z: 0, heading: 0, speed: 0 }); b.c.mainUp = 0;
  a.reset({ x: -off, z: 120, heading: 0, speed: kn * KN }); let roll = 0, pitch = 0, low = 9, top = -9, up = -9, down = 9, high = 0, wash = 0, jump = 0, last = null;
  for (let t = 0; t < 100; t += 1 / 60) {
    a.p[2] -= (kn * KN) / 60; a.out.bsp = kn; wx.step(1 / 60); b.step(1 / 60, wx); W.step(1 / 60); W.add(a, 1 / 60, wx.carried); W.add(b, 1 / 60, wx.carried); if (wakes) W.rock(b, wx, 1 / 60);
    if (t < 5) continue; roll = Math.max(roll, Math.abs(b.out.heel)); top = Math.max(top, b.out.pitch); low = Math.min(low, b.out.pitch); up = Math.max(up, b.p[1]); down = Math.min(down, b.p[1]); wash = Math.max(wash, (b.wash || []).reduce((s, c) => s + c.a, 0));
    wx.wash = b.wash; const h = wx.water(b.p[0], b.p[2], {}).h; wx.wash = null; high = Math.max(high, Math.abs(h)); if (last != null) jump = Math.max(jump, Math.abs(h - last)); last = h;
  }
  pitch = top - low; return { pitch, roll, heave: up - down, high, wash, jump, left: b.wash?.length || 0, wx };
}
{
  const still = pass('mono48', 8, 'mono25', 25, false), near = pass('mono48', 8, 'mono25', 25), far = pass('mono48', 8, 'mono25', 45), slow = pass('mono48', 3, 'mono25', 25), big = pass('mono48', 8, 'cruisingcat51', 25), say = (q) => `rolls ${q.roll.toFixed(1)}°, pitches through ${q.pitch.toFixed(1)}°, heaves ${(q.heave * 100).toFixed(0)} cm`;
  ok('with no wake a boat lies still', still.roll < 0.5 && still.heave < 0.05, say(still)); ok('a Monohull 48 at 8 knots 25 m off rocks a Monohull 25', near.roll > 0.7 && near.pitch > 2 && near.roll + near.pitch < 30 && near.heave > 0.08, say(near)); ok('less from further off', far.high > 0.02 && far.pitch < near.pitch && far.high < near.high, say(far));
  ok('hardly at all at 3 knots', slow.roll < near.roll * 0.35 && slow.pitch < near.pitch * 0.35, say(slow)); ok('and a big catamaran less', big.roll < near.roll * 0.6 && big.pitch < near.pitch * 0.6, say(big)); ok('it comes and goes smoothly', near.jump < 0.03 && near.high > 0.05 && near.high < 0.6, `${(near.high * 100).toFixed(0)} cm high, at most ${(near.jump * 1000).toFixed(0)} mm in a step`); ok('her own wake does not rock her, and no other boat has these waves', near.wx.wash === null);
}
{ // which waves arrive, against the sums for a straight track
  const W = new Wakes(), a = make('mono48'), U = 4, b = make('mono25'), wx = new Weather({ flat: true, tws: 0.01 }); a.reset({ x: 0, z: 0, heading: 0, speed: U }); a.out.bsp = U / KN; for (let i = 0; i < 2400; i++) { a.p[2] -= U / 60; W.step(1 / 60); W.add(a, 1 / 60, wx.carried); }
  const S = W.shapes[0], astern = 30, aside = 6; b.p = [aside, 0, a.p[2] - (S.at[0] - a.lcg) + astern]; b.washDue = 0; W.rock(b, wx, 0); const got = b.wash.filter((c) => (c.key >> 1) % 2 === 0).map((c) => c.k).sort((p, q) => p - q), want = []; let was = null;
  for (let th = 0.0005; th < 1.3; th += 0.0005) { const c = U * Math.cos(th), tau = aside / ((c / 2) * Math.sin(th)), e = U * tau - (c / 2) * Math.cos(th) * tau - astern; if (was != null && was < 0 !== e < 0) want.push(9.81 / (c * c)); was = e; }
  ok('the waves found are those that meet there', got.length && got.every((k) => want.some((q) => Math.abs(k / q - 1) < 0.05)), `${got.map((k) => k.toFixed(3))} of ${want.map((k) => k.toFixed(3))}`);
}
log(bad ? `${bad} failed` : 'all passed'); if (bad) throw new Error('wake checks failed');
