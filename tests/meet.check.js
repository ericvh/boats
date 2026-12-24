// Boats racing each other, without a browser: tests/run.sh meet.check.js
// Hulls that touch and part, who must keep clear and who was in the wrong, penalty turns, one course and one clock
// for the fleet, and the standings.
import { SAILING } from '../src/sail/specs.js';
import { Boat, wrap } from '../src/sail/boat.js';
import { outlineOf, onWater, overlap, knock, DAMAGE } from '../src/sail/bump.js';
import { keepClear, clearAstern, overlapped, toLeeward, Watch, ROOM } from '../src/sail/rules.js';
import { Race, cleanShared, cleanRan, standings } from '../src/sail/race.js';
import { Meet } from '../src/sail/meet.js';
import { packPose, readPose, STATE, POSE } from '../src/sail/net.js';

const log = globalThis.print || console.log, DEG = Math.PI / 180; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };

// ---- boats as the rules see them. The wind is from the north: starboard tack heads 315, port tack 045.
const L = 8, HALF = 1.3;
function boat(id, x, z, h, more = {}) {
  const f = [Math.sin(h * DEG), -Math.cos(h * DEG)], r = [Math.cos(h * DEG), Math.sin(h * DEG)], at = (a, s) => [x + f[0] * a + r[0] * s, z + f[1] * a + r[1] * s];
  return { id, x, z, h, len: L, racing: true, port: wrap(0 - h) < 0, shape: [at(L / 2, 0), at(0, HALF), at(-L / 2, HALF), at(-L / 2, -HALF), at(0, -HALF)], ...more };
}
const up = (h, d) => [Math.cos(h * DEG) * d, Math.sin(h * DEG) * d];      // d metres to starboard of a boat heading h

{ // Section A
  const S = boat(1, 0, 0, 315), P = boat(2, 6, 2, 45);
  ok('port keeps clear of starboard (10)', keepClear(S, P).keep === 2 && keepClear(P, S).rule === '10');
  const [wx, wz] = up(315, 4), W = boat(2, wx, wz, 315);
  ok('they overlap, and the one to windward keeps clear (11)', overlapped(S, W) && toLeeward(S, W) && !toLeeward(W, S) && keepClear(S, W).keep === 2 && keepClear(W, S).rule === '11');
  const [px, pz] = up(45, -4), Sp = boat(1, 0, 0, 45), Wp = boat(2, px, pz, 45);
  ok('and on port tack too', toLeeward(Sp, Wp) && keepClear(Sp, Wp).keep === 2);
  const A = boat(2, 12 * Math.SQRT1_2, 12 * Math.SQRT1_2, 315);
  ok('clear astern keeps clear of clear ahead (12)', clearAstern(A, S) && !clearAstern(S, A) && keepClear(S, A).keep === 2 && keepClear(S, A).rule === '12');
  ok('a boat tacking keeps clear, even on starboard (13)', keepClear(boat(1, 0, 0, 350, { tacking: true, port: false }), P).keep === 1);
  const both = keepClear(boat(1, 0, 0, 350, { tacking: true }), boat(2, -5, 0, 350, { tacking: true }));
  ok('of two tacking, the one on the other\'s port side', both.keep === 2 && both.rule === '13');
}
{ // Section D
  const S = boat(1, 0, 0, 315), P = boat(2, 6, 2, 45);
  ok('taking a penalty, she keeps clear of a port tacker (21.2)', keepClear({ ...S, turning: true }, P).keep === 1 && keepClear({ ...S, turning: true }, P).rule === '21.2');
  ok('going back to start, she keeps clear (21.1)', keepClear({ ...S, back: true }, P).rule === '21.1');
  ok('a boat aground is to be avoided (22)', keepClear(S, { ...P, fast: true }).keep === 1 && keepClear(S, { ...P, fast: true }).rule === '22');
  ok('one not racing keeps out of the way of one that is (23.1)', keepClear({ ...S, racing: false }, P).keep === 1 && keepClear({ ...S, racing: false }, P).rule === '23.1');
  ok('a boat with nobody at the helm is never the one in the wrong', keepClear(S, { ...P, away: true }).keep === 1);
}
{ // 15: she tacks on to starboard right in front of a port tacker
  const W = new Watch(), P = () => boat(2, 6, 2, 45); let t = 0;
  for (; t < 2; t += 0.2) W.see(t, boat(1, 0, 0, 350, { tacking: true, port: false }), P(), null);
  for (; t < 2.6; t += 0.2) W.see(t, boat(1, 0, 0, 315), P(), null);
  const soon = W.judge(t, boat(1, 0, 0, 315), P()); for (; t < 2.6 + ROOM + 1; t += 0.2) W.see(t, boat(1, 0, 0, 315), P(), null); const later = W.judge(t, boat(1, 0, 0, 315), P());
  ok('just on to starboard, she must leave room (15)', soon.wrong === 1 && soon.rule === '15', `${soon.wrong} ${soon.rule}`);
  ok('given time, the port tacker is in the wrong (10)', later.wrong === 2 && later.rule === '10', `${later.wrong} ${later.rule}`);
  const V = new Watch(), S = () => boat(1, 0, 0, 315); t = 0;      // the other way: she tacks on to port under a starboard tacker
  for (; t < 2; t += 0.2) V.see(t, S(), boat(2, -9, -9, 315), null); for (; t < 3; t += 0.2) V.see(t, S(), boat(2, -9, -9, 20, { tacking: true, port: true }), null);
  const c = V.judge(t, S(), boat(2, -9, -9, 20, { tacking: true, port: true }));
  ok('one who tacks into trouble made it herself', c.wrong === 2 && c.rule === '13', `${c.wrong} ${c.rule}`);
}
{ // 16.1: the leeward boat luffs hard into the one to windward
  const [wx, wz] = up(315, 5), W = () => boat(2, wx, wz, 315), A = new Watch(); let t = 0;
  for (; t < 3; t += 0.2) A.see(t, boat(1, 0, 0, 315), W(), null); for (let h = 315; h < 331; h += 2, t += 0.2) A.see(t, boat(1, 0, 0, h), W(), null);
  const c = A.judge(t, boat(1, 0, 0, 331), W()); ok('a sharp luff leaves no room (16.1)', c.wrong === 1 && c.rule === '16.1', `${c.wrong} ${c.rule}`);
  const B = new Watch(); t = 0; for (; t < 5; t += 0.2) B.see(t, boat(1, 0, 0, 315), W(), null);
  const d = B.judge(t, boat(1, 0, 0, 315), boat(2, wx, wz, 300)); ok('held steady, the windward boat is in the wrong (11)', d.wrong === 2 && d.rule === '11', `${d.wrong} ${d.rule}`);
}
{ // 18: running down to a mark to be left to port, overlapped; the inside boat is on port tack
  const mark = { at: [0, 22], beat: false }, I = () => boat(1, 2.5, 0, 180, { port: true }), O = () => boat(2, 6.5, 0, 180, { port: false }), W = new Watch(); let t = 0;
  for (; t < 1; t += 0.2) W.see(t, I(), O(), mark); const c = W.judge(t, I(), O());
  ok('the inside boat is owed room at the mark (18.2)', c.wrong === 2 && c.rule === '18.2', `${c.wrong} ${c.rule}`);
  const N = new Watch(); for (t = 0; t < 1; t += 0.2) N.see(t, I(), O(), null); ok('away from a mark, port keeps clear', N.judge(t, I(), O()).wrong === 1);
  const B = new Watch(), up1 = { at: [0, -22], beat: true }, S = () => boat(1, 2, 0, 315), P = () => boat(2, -2.5, 1, 45); for (t = 0; t < 1; t += 0.2) B.see(t, S(), P(), up1);
  ok('on a beat, opposite tacks: no room at the mark (18.1)', B.judge(t, S(), P()).rule === '10');
  const A = new Watch(), far = { at: [0, 60], beat: false }, ahead = (z) => boat(1, 0, z, 180, { port: true }), behind = (z) => boat(2, 0, z - 14, 180, { port: true });
  for (t = 0; t < 4; t += 0.2) A.see(t, ahead(30 + t * 5), behind(30 + t * 5), far); ok('clear ahead at the zone, she is owed room', A.room.to === 1 && A.room.set);
}

// ---- hulls
const spec = SAILING.mono26, sit = (b, x, z, h, kn = 0) => { b.reset({ x, z, heading: h, speed: kn * 0.514444 }); b.out.twa = wrap(0 - h); b.out.bsp = kn; return b; };
{
  const a = sit(new Boat('mono26', spec), 0, 0, 0, 5), b = sit(new Boat('mono26', spec), 1.2, a.lcg - spec.lwl - 0.4, 270, 5), shape = outlineOf(spec, a.hull), A = onWater(a, shape), B = onWater(b, shape), hit = overlap(A, B);
  ok('two hulls that cross are found to touch', !!hit && hit.depth > 0 && hit.nz > 0.5, hit ? `depth ${hit.depth.toFixed(2)} m, pushed ${hit.nx.toFixed(2)}, ${hit.nz.toFixed(2)}` : 'no');
  ok('and two that pass are not', !overlap(A, onWater(sit(new Boat('mono26', spec), 8, 0, 0), shape)));
  const was = a.toWorld(...a.v)[2], closing = knock(a, hit, { mass: b.mass, vx: -2.5, vz: 0 }), now = a.toWorld(...a.v)[2];
  ok('the knock checks her', closing > 2 && now > was + 1, `closing ${closing.toFixed(2)} m/s, way on ${(-was).toFixed(2)} to ${(-now).toFixed(2)} m/s`);
  const cat = SAILING.perfcat50, c = sit(new Boat('perfcat50', cat), 0, 0, 0), C = onWater(c, outlineOf(cat, c.hull)), wide = Math.max(...C.map((p) => p[0])) - Math.min(...C.map((p) => p[0]));
  ok('a catamaran is as wide as both her hulls', wide > 2 * cat.hull.c && wide < 2 * cat.hull.c + 4 * c.hull.bMax, `${wide.toFixed(2)} m`);
}

// ---- two browsers: each steps its own boat and hears of the other by her poses
function fleet(n) {
  const all = [];
  for (let i = 1; i <= n; i++) {
    const b = new Boat('mono26', spec), net = { id: i, peers: new Map(), say: (m) => { for (const o of all) if (o.net.id !== i) o.meet.hear(i, JSON.parse(JSON.stringify(m))); }, sample(p, out) { if (!p.f) return null; out.set(p.f); return out; } };
    all.push({ b, net, meet: new Meet({ boat: b }, net), hits: [], bumps: 0 });
  }
  for (const a of all) for (const o of all) if (o !== a) a.net.peers.set(o.net.id, { id: o.net.id, age: 0, f: null, me: { mono: true, lwl: spec.lwl, hull: { c: 0, b: o.b.hull.bMax, lcg: o.b.lcg, kg: spec.kg, mass: o.b.mass } } });
  const frame = (dt, racing = STATE.racing) => {
    for (const a of all) { const v = a.b.toWorld(...a.b.v); a.b.p[0] += v[0] * dt; a.b.p[2] += v[2] * dt; a.b.w[1] = 0; a.state = a.meet.stand(a.b, null) | racing; a.pose = readPose(packPose(a.b, 0, { state: a.state }), 0).f; }
    for (const a of all) { for (const o of all) if (o !== a) a.net.peers.get(o.net.id).f = o.pose; a.meet.update(dt, 0, a.state); for (const e of a.meet.events.splice(0)) if (e.is === 'hit') a.hits.push(e); else a.bumps++; }
  };
  return { all, frame };
}
{
  const { all: [S, P], frame } = fleet(2); sit(S.b, 0, 0, 315, 4); sit(P.b, -28, 0, 45, 4);      // they meet about 14 m north of where they are
  let deep = 0; for (let i = 0; i < 60 * 12; i++) { frame(1 / 60); const hit = overlap(onWater(S.b, S.meet.outline), onWater(P.b, P.meet.outline)); deep = Math.max(deep, hit?.depth || 0); }
  ok('port and starboard meet: both hear one call', S.hits.length === 1 && P.hits.length === 1 && JSON.stringify(S.hits) === JSON.stringify(P.hits), JSON.stringify(S.hits[0]));
  ok('the port tacker was in the wrong', S.hits[0]?.wrong === 2 && S.hits[0]?.rule === '10');
  ok('at that speed there is damage', S.hits[0]?.damage === true, `more than ${DAMAGE} m/s`);
  ok('the hulls do not pass through each other', deep < 0.9 && S.bumps === 1 && P.bumps === 1, `never more than ${deep.toFixed(2)} m into each other`);
  const { all: [A, B], frame: go } = fleet(2); sit(A.b, 0, 0, 0, 1); sit(B.b, 2.1, 0, 340, 1); for (let i = 0; i < 360; i++) go(1 / 60, 0);
  ok('a gentle rub does none', A.hits.length === 1 && A.hits[0].damage === false && B.hits.length === 1, JSON.stringify(A.hits[0]));
  const { all: [M, D], frame: on } = fleet(2); sit(M.b, 0, 0, 0, 3); sit(D.b, 0, -20, 90, 0); M.net.peers.get(2).age = 9; for (let i = 0; i < 60 * 14; i++) { on(1 / 60); M.net.peers.get(2).age = 9; }
  ok('running into a boat nobody is steering is her own doing', M.hits[0]?.wrong === 1 && M.hits[0]?.rule === 'helm', JSON.stringify(M.hits[0]));
}

// ---- penalties
const turner = (R, b, turns, way = 1) => { for (let a = 0; a < 360 * turns; a += 2) { b.heading0 = (b.heading0 + 2 * way + 360) % 360; R._turn(1 / 60, { heading: b.heading0, out: { twa: wrap(0 - b.heading0) } }); } };
const racing = () => { const b = sit(new Boat('mono26', spec), 0, 0, 310, 4), R = new Race(() => 40); R.begin(b, 0, 12, { card: 'W1', beat: 'short', start: 'one', prep: 'P' }); R.t = 30; R.next = 0; R.events.length = 0; b.heading0 = 310; return { b, R }; };
{
  const { b, R } = racing(); R.foul(b, '10', 'a boat on port tack keeps clear of one on starboard', 'Redwing', false);
  ok('in the wrong against another boat: two turns', R.penalty?.left === 2 && /two turns/.test(R.events.at(-1).text), R.events.at(-1).text);
  turner(R, b, 1); ok('one turn done, one to go', R.penalty?.left === 1); turner(R, b, 1); ok('two turns clear her', R.penalty === null);
  const x = racing(); x.R.foul(x.b, '11', 'why', 'Redwing', false); turner(x.R, x.b, 1, 1); turner(x.R, x.b, 1, -1); ok('a turn the other way does not count as the second', x.R.penalty?.left === 1); turner(x.R, x.b, 1, -1); ok('two the same way do', x.R.penalty === null);
  const m = racing(); m.R._owe(m.b, 1, 'mark'); m.R.t += 4; m.R.foul(m.b, '11', 'why', 'Redwing', false); ok('a mark and a boat in one incident: two turns, not three (44.1(a))', m.R.penalty.left === 2);
  const n = racing(); n.R.foul(n.b, '11', 'why', 'Redwing', false); n.R.t += 4; ok('and the other way about', n.R._owe(n.b, 1, 'mark') === 0 && n.R.penalty.left === 2);
  const l = racing(); l.R.foul(l.b, '11', 'why', 'Redwing', false); l.R.t += 60; l.R._owe(l.b, 1, 'mark'); ok('a mark touched later is one more', l.R.penalty.left === 3);
  const d = racing(); d.R.foul(d.b, '10', 'why', 'Redwing', true); ok('with damage she is out', d.R.code === 'DSQ' && !d.R.penalty && !d.R.racing, d.R.why);
  const e = racing(); e.R.t = -200; e.R.foul(e.b, '10', 'why', 'Redwing', false); ok('before the preparatory signal there is no penalty', !e.R.penalty && !e.R.code);
  const o = racing(); o.R.foul(o.b, '10', 'why', 'Redwing', false); o.R._finish(); ok('she cannot finish with turns owed', !o.R.over);
}

// ---- one race for the fleet
{
  const a = sit(new Boat('mono26', spec), 0, 0, 310, 4), b = sit(new Boat('perfcat50', SAILING.perfcat50), 60, 40, 310, 4), H = new Race(() => 40), G = new Race(() => 40);
  H.begin(a, 20, 12, { card: 'T1', beat: 'short', start: 'three', prep: 'P', fleet: 120 }); const { fleet: _, ...how } = H.how, t0 = 5e6 - H.t * 1000;
  const told = cleanShared(JSON.parse(JSON.stringify({ k: 'race', n: 7, t0, w: 3, how, laid: H.laid, ap: false, off: false })));
  ok('the line is long enough for the fleet', H.course.half * 2 >= 180, `${(H.course.half * 2).toFixed(0)} m`);
  ok('a race is told to the others', !!told && told.n === 7 && told.how.card === 'T1');
  ok('nonsense is not a race', !cleanShared({ n: 1, t0: 1, w: 1, how: { ...how, card: 'ZZ' }, laid: H.laid }) && !cleanShared({ n: 1, t0: 1, w: 1, how, laid: { ...H.laid, mid: [NaN, 0] } }) && !cleanShared(null));
  G.take(b, told.laid, told.how, (5e6 + 3000 - told.t0) / 1000);
  const same = [1, 2, 3].every((m) => Math.hypot(G.course.marks[m][0] - H.course.marks[m][0], G.course.marks[m][1] - H.course.marks[m][1]) < 1e-6) && Math.hypot(G.course.pin[0] - H.course.pin[0], G.course.pin[1] - H.course.pin[1]) < 1e-6;
  ok('everyone has the same marks and the same line', same); ok('but each her own par', G.course.par[0] !== H.course.par[0]);
  const heard = { H: [], G: [] }; for (let ms = 0; ms < 260e3; ms += 100) { const now = (5e6 + ms - t0) / 1000; H.step(0.1, a, now); G.step(0.1, b, now); for (const [k, R] of [['H', H], ['G', G]]) for (const e of R.events.splice(0)) if (e.text) heard[k].push(`${Math.round(now)} ${e.text}`); }
  ok('and hears the same signals at the same moments', heard.H.length > 8 && JSON.stringify(heard.H.slice(-9)) === JSON.stringify(heard.G.slice(-9)) && heard.G.some((x) => /^0 Start/.test(x) || /^0 /.test(x)), heard.G.slice(-2).join(' / '));
  const late = new Race(() => 40); late.take(b, told.laid, told.how, 40); ok('one who comes late may still start', late.t === 40 && !late.started && late.racing);
  // what the host allows the fleet: nothing, unless she says
  ok('a race told without allowances allows nothing', Array.isArray(told.how.allow) && told.how.allow.length === 0);
  const some = cleanShared(JSON.parse(JSON.stringify({ n: 8, t0, w: 3, how: { ...how, allow: ['engine', 'steer', 'teleport', 3] }, laid: H.laid })));
  ok('what she allows is told, and nothing else', JSON.stringify(some.how.allow) === '["steer","engine"]', JSON.stringify(some.how.allow));
  const P = new Race(() => 40); P.take(b, told.laid, told.how, -150);
  ok('before her preparatory signal she may motor and move, but has no hazards, crew trimming or autopilot', P.may('engine') && P.may('move') && !P.may('hazards') && !P.may('trim') && !P.may('steer'));
  P.t = -110; ok('from it, no engines and no moving', !P.may('engine') && !P.may('move'));
  P._out('DSQ', 'test'); ok('once she is out, anything', ['hazards', 'trim', 'steer', 'engine', 'move'].every((k) => P.may(k)));
  const Q = new Race(() => 40); Q.take(b, some.laid, some.how, -100); ok('what the host allows, she may have', Q.may('engine') && Q.may('steer') && !Q.may('trim') && !Q.may('move'));
  b.c.throttle = [0.6, 0.6]; for (let i = 0; i < 150; i++) Q.step(0.1, b); b.c.throttle = [0, 0]; ok('and engines allowed are not judged under rule 42', !Q.code, Q.code);
  const alone = new Race(() => 40); alone.begin(a, 20, 12, { card: 'W1', beat: 'short', start: 'one', prep: 'P' }); alone.t = -10; ok('racing alone, anything', ['hazards', 'trim', 'steer', 'engine', 'move'].every((k) => alone.may(k)));
}
{
  const rows = [{ id: 1, name: 'A', boat: 'mono26', next: 1, dist: 300, time: null, code: '', owed: 0 }, { id: 2, name: 'B', boat: 'mono26', next: 2, dist: 800, time: null, code: '', owed: 2 }, { id: 3, name: 'C', boat: 'mono26', next: 2, dist: 10, time: 700, code: '' }, { id: 4, name: 'D', boat: 'mono26', next: 2, dist: 5, time: 650, code: 'DSQ' }, { id: 5, name: 'E', boat: 'mono26', next: -1, dist: 90, time: null, code: '' }];
  const S = standings(rows, [1, 3]); ok('the standings: finished, then furthest round, then yet to start, then out', S.map((r) => r.name).join('') === 'CBAED', S.map((r) => `${r.place} ${r.name} ${r.text}`).join('; '));
  const mixed = standings([{ id: 1, name: 'Cat', boat: 'perfcat50', next: 2, time: 600, of: 1.3, code: '' }, { id: 2, name: 'Mono', boat: 'mono26', next: 2, time: 800, of: 1.1, code: '' }], [1]);
  ok('a mixed fleet with a boat that sends no rating is scored against each boat\'s polars', mixed[0].scored === 'polar' && mixed[0].name === 'Mono' && /110%/.test(mixed[0].text), mixed.map((r) => `${r.name} ${r.text}`).join('; '));
  const two = [{ id: 1, name: 'Sport', boat: 'j80', next: 2, time: 3000, code: '', phrf: 117, est: false }, { id: 2, name: 'Cruiser', boat: 'mono25', next: 2, time: 3400, code: '', phrf: 222, est: true }, { id: 3, name: 'Late', boat: 'mono25', next: 0, dist: 50, time: null, code: '', phrf: 222 }];
  const P = standings(two, [1]); ok('with ratings, on corrected time: 650 / (550 + PHRF)', P.map((r) => r.name).join() === 'Cruiser,Sport,Late' && P[0].scored === 'phrf' && Math.abs(P[0].corrected - 3400 * 650 / 772) < 1e-6 && Math.abs(P[1].corrected - 3000 * 650 / 667) < 1e-6 && P[2].corrected === null, P.map((r) => `${r.place} ${r.name} ${r.text}`).join('; '));
  const same = standings(two.slice(0, 2).map((r) => ({ ...r, boat: 'j80' })), [1]); ok('boats of one kind on their times alone, whatever their ratings', same[0].name === 'Sport' && same[0].text === '50:00' && same[0].corrected === null);
  const said = cleanRan({ n: 1, phrf: 1e9, est: 1 }); ok('a rating is kept within reason, and none is none', said.phrf === 600 && said.est === true && cleanRan({ n: 1, phrf: '3' }).phrf === null);
  ok('what a boat says of her race is cleaned', cleanRan({ n: 4, next: 99, dist: -5, code: 'DSQ<b>', owed: 2.2, time: 'x' }).code === 'DSQb' && cleanRan({ n: 4, next: 99 }).next === 24 && cleanRan({}) === null);
}
log(bad ? `${bad} FAILED` : 'all ok'); if (bad && globalThis.quit) quit(1);
