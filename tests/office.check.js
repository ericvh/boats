// The race committee without a browser: tests/run.sh office.check.js
// Setting a course by hand, a race that is run and not sailed, a course changed under way, a general recall, and who the
// committee is when people come and go.
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Race, cleanShared, cleanRan } from '../src/sail/race.js';
import { OWN, clubCourse } from '../src/sail/coursecard.js';
import { Office, courseOf, toOwn, squareTo, move, addMark, addLeg, dropLeg, flipSide, ownFinish, check, lineLength } from '../src/sail/office.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const near = (a, b, d = 0.01) => Math.hypot(a[0] - b[0], a[1] - b[1]) < d, b = new Boat('mono26', SAILING.mono26), wrap = (a) => ((a + 540) % 360) - 180; b.reset({ heading: 310, speed: 3 });
const card = (c) => ({ card: c, laid: { from: 20, tws: 12, mid: [100, 50], beat: 600, full: 600, half: 50 } });

// ---- setting a course
{
  for (const c of ['W1', 'T1', 'O1']) { const D = card(c), C = courseOf(D, b), O = toOwn(D, b), K = courseOf(O, b); ok(`${c} as a course of one's own is the same course`, O.card === OWN && K.path.every((q, i) => near(q, C.path[i])) && near(K.pin, C.pin) && near(K.boat, C.boat) && K.sides.join() === C.sides.join() && K.par.every((p, i) => Math.abs(p - C.par[i]) < 0.1)); }
  const D = card('W2'), C = courseOf(D, b), a = move(D, '1', [400, -500], b), A = courseOf(a, b); ok('the windward mark takes a laid course round with it', a.card === 'W2' && near(A.marks[1], [400, -500], 0.5) && Math.abs(A.beat - Math.hypot(300, 550)) < 0.1);
  const m = move(D, '3', [150, 20], b), M = courseOf(m, b); ok('any other is moved alone', m.card === OWN && near(M.marks[3], [150, 20]) && near(M.marks[1], C.marks[1]) && near(M.pin, C.pin));
  const p = move(D, 'pin', [40, 60], b), P = courseOf(p, b); ok('an end of the line moves, and the other stays', near(P.pin, [40, 60], 0.1) && near(P.boat, C.boat, 0.1)); ok('and the marks stay', near(P.marks[1], C.marks[1])); ok('par is by the wind and not the line', Math.abs(P.wind - 20) < 1e-6 && Math.abs(wrap(P.from - 20)) > 1);
  const Q = courseOf(squareTo(p, 25), b); ok('square to the wind again', Q.from === 25 && Q.wind === 25 && near(Q.mid, P.mid)); ok('the line has its limits', courseOf(lineLength(D, 5000), b).half === 200);
  let o = addMark(toOwn(card('W1'), b), [-200, -300], b); o = addLeg(o, '1', b); ok('marks added, and one rounded twice', o.laid.fixed.legs.join() === '1,2,1' && near(o.laid.fixed.marks[2], [-200, -300])); o = flipSide(o, 1, b); ok('left to starboard', o.laid.fixed.sides.join() === 'p,s,p');
  o = dropLeg(o, 1, b); ok('a mark left out goes, and the same one is not rounded twice running', o.laid.fixed.legs.join() === '1' && !o.laid.fixed.marks[2] && dropLeg(o, 0, b) === o);
  const f = ownFinish(m, true, b), F = courseOf(f, b); ok('a finish line of its own', F.split && F.F.half === 50 && !courseOf(ownFinish(f, false, b), b).split);
  const deep = (x, z) => (x > 300 ? 1 : 30); ok('a mark in the shallows stops it', check(move(m, '1', [400, -100], b), b, deep, 4).stop.length === 1 && !check(m, b, () => 30, 4).stop.length); ok('a wind shift is pointed out', /10° right.*signal boat/.test(check(D, b, () => 30, 4, 30).mind.join()));
  const S = cleanShared(JSON.parse(JSON.stringify({ n: 5, t0: 1, w: 2, how: { card: OWN, beat: 'short', start: 'five', prep: 'P', allow: ['trim'], damage: false }, laid: f.laid, ap: true, rev: 3, gather: 1, recall: false }))); ok('it can be told to the others', !!S && S.laid.fixed.legs.join() === f.laid.fixed.legs.join() && S.rev === 3 && S.gather === 1 && S.how.damage === false && near(courseOf({ card: OWN, laid: S.laid }, b).F.mid, F.F.mid)); ok('own marks without any are no race', !cleanShared({ n: 5, t0: 1, w: 2, how: { card: OWN, beat: 'short', start: 'five', prep: 'P' }, laid: card('W1').laid }));
}

// ---- a race run by someone with no boat, and the course changed under it
{
  const how = { card: OWN, beat: 'short', start: 'one', prep: 'P', allow: [] }, d = toOwn(card('W2'), b), R = new Race(() => 40), S = new Race(() => 40); R.officiate(); R.lay(b, d.laid, how, -75); const said = [], sounds = []; for (let i = 0; i < 1000; i++) { R.step(0.1, b); for (const e of R.events.splice(0)) (e.sounds ? sounds : said).push(e.text || 1); }
  ok('the signals go on with nobody judged', R.t > 20 && sounds.length === 3 && said.includes('Start.') && !R.started && !R.code && !R.penalty, said.join(' / ')); ok('her view is the clock', /^Race time/.test(R.view.text));
  S.take(b, d.laid, how, 30); S.next = 1; S.splits = [25]; S.events.length = 0; const m = move(d, '3', [180, -20], b); S.shift(b, m.laid, how); ok('a mark moved: her race stands', S.next === 1 && S.splits.length === 1 && S.t === 30 && near(S.course.marks[3], [180, -20]) && /changed the course/.test(S.events[0]?.text), S.events[0]?.text);
  for (let i = 0; i < 20; i++) S.step(0.1, b); ok('and it goes on', S.on && !S.over);
  R.recall(); ok('a general recall', R.postponed && R.recalled && R.flags.has('first') && R.view); R.resume(); ok('another start', !R.postponed && R.t === -130 && !R.recalled); R.t = -5; R.recall(); ok('not before the start', !R.postponed);
  const B = new Race(() => 40); B.take(b, d.laid, { ...how, prep: 'black' }, 5); B.code = 'BFD'; B.recall(); B.resume(); ok('out under a black flag, she stays out (30.4)', B.code === 'BFD'); const U = new Race(() => 40); U.take(b, d.laid, { ...how, prep: 'U' }, 5); U.code = 'UFD'; U.recall(); U.resume(); ok('under U she may start again', U.code === null);
  const r = cleanRan({ n: 1, next: 2, dist: 5, back: 1, late: 3.2, splits: [10, 'x', 20] }); ok('what a boat adds to her report', r.back === true && r.late === 3.2 && r.splits.join() === '10,20' && cleanRan({ n: 1 }).splits.length === 0 && cleanRan({ n: 1 }).late === null && cleanRan({ n: 1, phrf: 222, late: 2 }).phrf === 222);
}

// ---- who the committee is
{
  const all = new Map(), room = (id) => { const said = [], net = { id, host: 1, room: 'r', peers: new Map(), get isHost() { return this.id === this.host; }, say: (m) => { for (const [k, o] of all) if (k !== id) o.line.push([id, JSON.parse(JSON.stringify(m))]); }, sample: () => null }, got = []; const app = { net, boat: b, race: new Race(() => 40), wx: { from: 0, tws: 6 }, standings: () => [], tell: (t) => said.push(t) }; const o = { net, said, got, line: [], office: new Office(app, { tag: () => 1, called: (k) => `B${k}`, told() {}, took: (on) => got.push(on), left: (k) => said.push(`left ${k}`), hazard: (kind) => { got.push(kind); return kind === 'kraken' ? 'Not enough water' : null; } }) }; all.set(id, o); return o; };
  const A = room(1), B = room(2), C = room(3), pump = () => { for (let i = 0; i < 6; i++) for (const o of all.values()) for (const [id, m] of o.line.splice(0)) o.office.hear(id, m); }, meet = () => { for (const [k, o] of all) { o.net.peers.clear(); for (const j of all.keys()) if (j !== k) o.net.peers.set(j, { id: j, me: { name: `B${j}`, boat: 'mono26', lwl: 7 }, poses: [1] }); } }; meet();
  ok('with nobody at it, the host runs the races', A.office.runs && !B.office.runs && B.office.runner === 1);
  B.office.take(); pump(); ok('a guest takes it, and everyone knows', B.office.me && B.office.runs && !A.office.runs && [A, B, C].every((o) => o.office.runner === 2)); A.office.update(0.1); ok('and has no boat in the water', A.net.peers.get(2).poses.length === 0);
  C.office.take(); pump(); ok('there is one at a time', !C.office.me && B.office.me && /already/.test(C.said.at(-1))); C.office.asking = 5; C.net.say({ k: 'rcask', on: 1 }); pump(); ok('also when two ask at once', !C.office.me && B.office.me && A.office.id === 2);
  B.office.hazard('spout', 3); pump(); ok('a hazard goes to the boat it is for', C.got.at(-1) === 'spout' && !A.got.includes('spout') && B.office.haz.get(3) === 'spout'); B.office.hazard('kraken', 0); pump(); ok('or to all, and a refusal comes back', A.got.at(-1) === 'kraken' && B.office.log.some((e) => /B1: Not enough water/.test(e.text))); C.net.say({ k: 'hazard', to: 1, kind: 'wave', size: 'worst' }); pump(); ok('from nobody but the committee', !A.got.includes('wave'));
  B.office.resign(); pump(); ok('she stops, and the host has it', !B.office.me && [A, B, C].every((o) => o.office.runner === 1) && B.got.at(-1) === false);
  B.office.take(); pump(); B.net.id = 0; B.net.peers.clear(); B.office.roster(); all.delete(2); for (const o of [A, C]) { o.net.peers.delete(2); o.office.roster(); } ok('her line breaks: the host runs it meanwhile', B.office.me && A.office.runs && !B.office.runs); B.net.id = 4; all.set(4, B); B.net.say = (m) => { for (const [k, o] of all) if (k !== 4) o.line.push([4, m]); }; meet(); B.office.roster(); pump(); ok('it mends, and it is hers again', B.office.me && B.office.runs && A.office.id === 4 && C.office.id === 4);
  A.office.take(); pump(); ok('the host may take it over', A.office.me && !B.office.me && B.got.at(-1) === false);
}
// ---- a club's course, off its buoys
{
  const K = clubCourse('ayc:Y-4'), names = [...new Set([K.a, ...K.legs, 'H'].filter(Boolean))], at = Object.fromEntries(names.map((m, i) => [m, [900 * Math.cos(i * 1.3), 900 * Math.sin(i * 1.3)]]));
  const race = new Race(() => 40), O = new Office({ net: { id: 1, host: 1, peers: new Map() }, race, boat: b, wx: { from: 0, tws: 6 }, buoys: { forCourse: () => ({ marks: { ...at, A: at[K.a] }, start: at.H, finish: null }) }, standings: () => [], tell() {} }, { tag: () => 1, called: (id) => `Boat ${id}` });
  const no = O.plan('ayc:Y-4', 'short'), C = !no && courseOf(O.draft, b); ok('a club course can be laid', !no && O.draft.laid.fixed && C.legs.length === K.legs.length && C.sides.join('') === K.sides.join(''), no || '');
  const S = !no && cleanShared(JSON.parse(JSON.stringify({ n: 5, t0: 1, w: 2, how: { card: 'ayc:Y-4', beat: 'short', start: 'five', prep: 'P', allow: [] }, laid: O.draft.laid, ap: true, rev: 0 }))); ok('and told to the others', !!S && S.how.card === 'ayc:Y-4' && S.laid.fixed.legs.length === K.legs.length);
  O.app.buoys = null; ok('but not where its buoys are not', /buoys are not here/.test(O.plan('ayc:Y-4', 'short') || ''));
}
log(bad ? `${bad} FAILED` : 'all ok'); if (bad) { if (globalThis.quit) quit(1); else globalThis.process?.exit(1); }
