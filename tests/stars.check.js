// Bonus stars without a browser: tests/run.sh stars.check.js
// Where they are put, what is in them, and three boats in a room that take them and send each other what they hold.
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Hazards, HAZARDS } from '../src/sail/hazards.js';
import { Race, CARD, cleanShared, cleanRan, standings } from '../src/sail/race.js';
import { Stars, GIFTS, AGAIN, SAFE, RIGHT, MOST, scatter, draw, cleanStars, box } from '../src/sail/stars.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const boatOf = (id) => { const b = new Boat(id, SAILING[id]); b.reset({ heading: 60, speed: 3 }); return b; }, laid = { from: 0, tws: 12, mid: [0, 0], beat: 550, full: 550, half: 50 };
const course = (card, depth = () => 40) => { const R = new Race(depth); R.lay(boatOf('mono26'), laid, { card, beat: 'short', start: 'one', prep: 'P', allow: [] }, 5); return R.course; };

// ---- where they are, and what is in them
{
  for (const card of Object.keys(CARD)) { const C = course(card), S = scatter(C, () => 40), near = Math.min(...S.flatMap((a, i) => S.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))), marks = Math.min(...S.flatMap((a) => C.path.map((q) => Math.hypot(a[0] - q[0], a[1] - q[1])))); ok(`${card} has its stars, apart and clear of the marks`, S.length >= 6 && S.length <= MOST && near >= 35 && marks > 60, `${S.length}, ${near.toFixed(0)} m apart, ${marks.toFixed(0)} m from a mark`); }
  const C = course('W1'); ok('none in the shallows', scatter(C, (x) => (x > 20 ? 1 : 40)).every((q) => q[0] <= 20) && scatter(C, () => 1).length === 0);
  let seed = 1; const lot = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = 20000, count = (back, depth, wind) => { const n = { light: 0, some: 0, rare: 0, small: 0, big: 0 }; for (let i = 0; i < N; i++) { const g = draw(back, depth, wind, lot); n[g.kind] = (n[g.kind] || 0) + 1; n[g.size]++; n[GIFTS[g.kind][0]]++; } return n; }, a = count(0, 40, 14), z = count(1, 40, 14), s = count(0.5, 4, 14), pc = (x) => `${((x / N) * 100).toFixed(1)}%`;
  for (const [who, n] of [['the leader', a], ['the last boat', z]]) ok(`${who} hardly ever gets a big one`, n.rare > 0 && n.rare < 0.05 * N && n.light > 0.8 * N && Object.keys(GIFTS).every((k) => n[k]), `${pc(n.light)} light, ${pc(n.some)} middling, ${pc(n.rare)} big`);
  ok('the light ones have the same chance each', (() => { const L = Object.keys(GIFTS).filter((k) => GIFTS[k][0] === 'light').map((k) => z[k]); return Math.min(...L) > 0.85 * Math.max(...L); })()); ok('those in front get them mild, those behind bad', a.small === N && z.big === N);
  ok('nothing that needs more water than there is', Object.keys(s).every((k) => !HAZARDS[k] || HAZARDS[k].least <= 4), Object.keys(s).filter((k) => HAZARDS[k]).join(', ')); ok('nor more wind', !count(1, 40, 5).boards); ok('and always something', draw(0, 1).kind === 'skiffs');
  const how = { card: 'W1', beat: 'short', start: 'one', prep: 'P', allow: [], stars: true }, sent = (m) => cleanShared(JSON.parse(JSON.stringify({ n: 1, t0: 0, w: 1, how, laid, rev: 0, ...m })));
  ok('they are told with the race', sent({ stars: [[1, 2], [3, 4]] }).stars.length === 2 && sent({}).stars.length === 0 && !('stars' in cleanShared({ n: 1, t0: 0, w: 1, how: { ...how, stars: undefined }, laid }))); ok('and not taken on trust', cleanStars([[1, 2], [1], ['a', 2], [1e9, 0], null, [NaN, 1]]).length === 1 && cleanStars('x').length === 0 && cleanStars(Array(99).fill([1, 2])).length === MOST);
  const r = (star) => cleanRan({ n: 1, star }).star; ok('what a boat says of herself', r({ has: 'kraken', under: 'toString', safe: 1 }).has === 'kraken' && r({ under: 'toString' }).under === '' && r(undefined) === null);
}

// ---- three boats in one race
const room = new Map(), wire = []; let clock = 1e6;
function join(id, kind) {
  const said = [], b = boatOf(kind), R = new Race(() => 40), net = { id, now: () => clock, say: (m) => { for (const k of room.keys()) if (k !== id) wire.push([k, id, JSON.parse(JSON.stringify(m))]); } }, H = new Hazards(() => 40), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, sea: 'sheltered', mix: 'regular' }); wx.odd = H;
  const app = { net, race: R, boat: b, hazards: H, depthAt: () => 40, tell: (t) => said.push(t), standings: () => standings([...room.values()].map((o) => ({ n: 1, next: o.R.next, dist: o.dist, time: null, code: o.R.code || '', owed: 0, boat: 'mono26', id: o.id, name: `B${o.id}`, me: o.id === id, star: cleanRan({ n: 1, star: o.S.report }).star })), R.course.legs) };
  const o = { id, b, R, H, wx, app, said, dist: id * 100, righted: 0 }; o.S = new Stars(app, { called: (k) => `B${k}`, righted: () => { o.righted++; b.reset({ heading: 60, speed: 1 }); } }, () => 0.5); room.set(id, o);
  R.take(b, laid, { card: 'W1', beat: 'short', start: 'one', prep: 'P', allow: [], stars: true }, 5); R.n = 1; R.next = 0; return o;
}
const pump = () => { while (wire.length) { const [to, from, m] = wire.shift(); room.get(to).S.hear(from, m); } }, run = (secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { clock += dt * 1000; for (const o of room.values()) { o.H.step(dt, o.b, o.wx); o.S.step(dt); } pump(); } };
{
  const [A, B, C] = [join(1, 'mono26'), join(2, 'mono26'), join(3, 'perfcat46')], shared = { n: 1, how: { stars: true }, stars: scatter(A.R.course, () => 40) }; for (const o of room.values()) { o.S.follow(shared); o.b.p[0] = 900 + o.id * 60; o.b.p[2] = 900; }
  const go = (o, i = o.S.out[0][0]) => { const [x, z] = o.S.at(i); o.b.p[0] = x; o.b.p[2] = z; return i; }, away = (o) => { o.b.p[0] = 900 + o.id * 60; o.b.p[2] = 900; }, all = [A, B, C]; ok('everyone has the same stars', all.every((o) => JSON.stringify(o.S.out) === JSON.stringify(A.S.out)));
  C.R.next = -1; const k0 = go(C); run(0.1); ok('none for a boat that has not started', !C.S.has); ok('and she is told why, once', C.said.filter((t) => /only once you have started/.test(t)).length === 1, C.said.at(-1)); ok('but it goes, for her alone', !C.S.there(k0) && A.S.there(k0)); C.R.next = 0; const i = go(C); run(0.1); ok('she sails through one and has it', !!C.S.has && C.S.has.size === 'big', C.said.at(-1)); ok('and it is gone for them all', all.every((o) => !o.S.out.some(([k]) => k === i)));
  const j = go(C); run(0.1); ok('she holds one at a time, and leaves the next', A.S.out.some(([k]) => k === j) && !C.S.there(j)); ok('and is told so', /^You hold .* already/.test(C.said.at(-1)), C.said.at(-1)); away(C);
  ok('it is for the boat ahead, if she does not say', C.S.next.id === 2 && C.S.targets.length === 2); C.S.has = { kind: 'kraken', size: 'big' }; C.S.send(); pump(); run(0.1);
  ok('it goes to that boat alone', B.H.kind === 'kraken' && B.H.now.sent && !A.H.now && !C.H.now && !C.S.has && !C.S.pending, C.said.at(-1)); ok('the third hears of it', A.said.at(-1) === 'B3 has sent B2 the kraken!', A.said.at(-1)); ok('and the crew are told whose it is', B.H.events.some((e) => e.from === 'B3'));
  A.S.has = { kind: 'orcas', size: 'small' }; ok('she cannot be sent another meanwhile', !A.S.targets.find((t) => t.id === 2).ok); A.S.send(2); run(0.1); ok('and one sent all the same comes back', A.S.has?.kind === 'orcas' && !A.S.pending && B.H.kind === 'kraken', A.said.at(-1));
  A.S.send(3); run(0.1); ok('two run at once, on two boats', C.H.kind === 'orcas' && B.H.kind === 'kraken'); run(60); ok('they do not last for ever', !B.H.now && !C.H.now && A.said.some((t) => /^B2 /.test(t)), A.said.slice(-2).join(' / '));
  ok('then she is safe for a while', B.S.report.safe && B.S.safe < SAFE); run(SAFE); ok('and no longer', !B.S.report.safe); ok('the star is back', A.S.out.some(([k]) => k === i), `after ${AGAIN} s`);
  A.S.has = { kind: 'wave', size: 'big' }; room.delete(2); A.S.pending = null; A.S.send(2); run(6); ok('no answer: she keeps it', A.S.has?.kind === 'wave' && !A.S.pending, A.said.at(-1)); room.set(2, B);
  B.b.capsized = true; run(RIGHT - 1); ok('capsized: not at once', B.righted === 0); B.b.capsized = true; run(2); ok('the crew right her', B.righted === 1 && !B.b.capsized && B.S.report.safe);
  B.S.safe = 0; for (const m of [{ n: 2 }, { n: 1, kind: 'volcano' }, { n: 1, kind: 'constructor' }, { n: 1, to: 3 }]) B.S.hear(1, { k: 'throw', to: 2, kind: 'wave', size: 'big', ...m }); ok('nonsense is not listened to', !B.H.now); B.S.hear(1, { k: 'throw', n: 1, to: 2, kind: 'wave', size: 'worst' }); ok('nor is the worst there is', B.H.now?.size === 'small');
  B.R.over = true; run(70); ok('a boat that has finished is left alone', !B.H.now && !A.S.next?.name.includes('B2')); room.delete(2); room.delete(3); A.S.has = { kind: 'orcas', size: 'small' }; A.S.pending = null; A.S.send(); ok('alone: she keeps it, and is told that there is nobody', A.S.has && /only boat in this race/.test(A.said.at(-1)), A.said.at(-1)); A.S.follow({ ...shared, n: 2 }); ok('a new race begins afresh', !A.S.has && A.S.out.length === shared.stars.length); A.S.follow(null); ok('and none without them', !A.S.on && A.S.report === null);
}

// ---- the box round her, and stars that come back
{
  const lone = (kind) => { room.clear(); wire.length = 0; const o = join(1, kind); o.S.follow({ n: 1, how: { stars: true }, stars: [[0, 0]] }); return o; };
  for (const kind of ['mono25', 'perfcat46']) for (const heading of [0, 60, 250]) {
    const hits = (ahead, side) => { const o = lone(kind), b = o.b, a = (heading * Math.PI) / 180, [x, z] = o.S.at(0); b.reset({ heading, speed: 3 }); const m = ahead + b.spec.lwl / 2 - b.lcg; b.p[0] = x - Math.sin(a) * m - Math.cos(a) * side; b.p[2] = z + Math.cos(a) * m - Math.sin(a) * side; o.S.step(0.01); return !!o.S.has && !o.S.there(0); };
    const o = lone(kind).b, half = o.spec.mono ? o.hull.half : o.spec.hull.c + o.hull.bMax, B = box(o.spec.lwl), L2 = o.spec.lwl / 2; ok(`${kind} heading ${heading}: the box turns with her`, [1, -1].every((d) => hits(0, d * (half + B.side - 0.5)) && !hits(0, d * (half + B.side + 0.5)) && hits(d * (L2 + B.ends - 0.5), 0) && !hits(d * (L2 + B.ends + 0.5), 0)), `${(2 * (half + B.side)).toFixed(0)} m wide, ${(2 * (L2 + B.ends)).toFixed(0)} m long`);
  }
  { const o = lone('mono25'), [x, z] = o.S.at(0); o.b.reset({ heading: 90, speed: 3 }); o.b.p[0] = x - 14; o.b.p[2] = z; o.S.step(0.01); const no = !o.S.has; o.b.p[0] = x + 14; o.S.step(0.01); ok('a fast boat cannot skip over one', no && !!o.S.has); }
  { const o = lone('mono25'), [x, z] = o.S.at(0); o.b.p[0] = x; o.b.p[2] = z; o.S.step(0.01); o.S.has = null; clock += (AGAIN + 5) * 1000; o.S.step(0.01); const beside = !o.S.there(0) && !o.S.has; o.b.p[0] = x + 100; o.S.step(0.01); const back = o.S.there(0); o.b.p[0] = x + 45; o.S.step(0.01); ok('a star does not come back beside her, but once she is clear', beside && back && o.S.there(0), [beside, back, o.S.there(0)].join(' ')); }
}

// ---- how hard they are: a boat of each kind sent each of them, in 14 knots
{
  const rows = []; for (const id of ['dinghy15', 'mono25', 'mono48', 'perfcat46', 'cruisingcat51']) for (const size of ['small', 'big']) { let over = 0, n = 0; const who = []; for (const kind of Object.keys(GIFTS)) { const wx = new Weather({ tws: 14 * KN, from: 0, gust: 0.3, sea: 'bay', mix: 'regular' }), b = boatOf(id), H = new Hazards(() => 40, () => 0.4); wx.odd = H; b.c.helm = 'wind'; b.c.target = 60; for (let i = 0; i < 600; i++) { wx.step(1 / 60); b.step(1 / 60, wx); } H.start(kind, b, size); for (let t = 0; t < 90 && H.now; t += 1 / 60) { wx.step(1 / 60); H.step(1 / 60, b, wx); b.step(1 / 60, wx); if (H.now?.t > GIFTS[kind][1]) H.now.over = true; } n++; if (H.now) who.push(`${kind} never ended`); if (b.capsized) { over++; who.push(kind); } } rows.push(`${id} ${size}: ${over} of ${n} capsize her${who.length ? ` (${who.join(', ')})` : ''}`); }
  log(rows.map((r) => `     ${r}`).join('\n')); ok('every one of them ends in time', !rows.some((r) => /never/.test(r)));
}
log(bad ? `${bad} FAILED` : 'all ok'); if (bad) { if (globalThis.quit) quit(1); else globalThis.process?.exit(1); }
