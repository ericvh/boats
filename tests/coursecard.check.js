// The club course cards (src/sail/coursecard.js), and a club's course raced: marks left to starboard, and a finish
// coming up to the line. tests/run.sh coursecard.check.js
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { Race, cleanShared } from '../src/sail/race.js';
import { CLUBS, clubCourse, courseText, groupsFor, markColour } from '../src/sail/coursecard.js';
const log = globalThis.print || console.log; let bad = 0; const ok = (c, what) => { if (!c) { bad++; log(`FAIL ${what}`); } };

// every course on every card: its marks exist, and it reads back as the card writes it
for (const [id, C] of Object.entries(CLUBS)) {
  ok(C.marks[C.start], `${id}: the start, ${C.start}, is a mark`);
  for (const g of C.groups) for (const [code, [, text]] of Object.entries(g.courses)) {
    const K = clubCourse(`${id}:${code}`); ok(K && courseText(K) === `${text}-f`, `${id} ${code} reads back as ${text}-f`);
    for (const m of K.legs) ok(m === 'A' ? C.marks[K.a] : C.marks[m], `${id} ${code}: mark ${m}`);
  }
  for (let w = 0; w < 360; w += 5) ok(groupsFor(id, w).length, `${id}: some courses for a wind from ${w}`);
}
ok(clubCourse('ayc:Y-4').sides.join('') === 'ppsp', 'Y-4 leaves 9 to starboard');
ok(!clubCourse('ayc:Z-9') && !clubCourse('xyz:B-1') && !clubCourse('W1'), 'no course for codes not on a card');

// numbered marks alternate red and green, 6 red
ok(markColour('6') === '#d8202c' && markColour('7') === '#0f9d4f' && markColour(1) === '#0f9d4f' && markColour(2) === '#d8202c', 'even marks red, odd green');
ok(markColour('A') === markColour('B') && markColour('A') !== markColour('6') && markColour('A') !== markColour('7'), 'lettered marks neither');

// a course laid by hand on open water: wind from the north; M to the north, N to its east, both left to starboard
const wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, sea: 'sheltered' }), b = new Boat('mono26', SAILING.mono26), R = new Race(() => 40);
b.reset({ heading: 0, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0);
const marks = { M: [0, -1000], N: [1000, -1000] }, lay = (card) => R.beginAt(b, 0, 12, { card, beat: 'short', start: 'one', prep: 'P' }, { marks, start: [60, 0] });
const sail = (pts) => { const said = []; for (const [x, z] of pts) { b.p[0] = x; b.p[2] = z; if (R.next < R.course.legs.length) R._leg(b); for (const e of R.events.splice(0)) if (e.text) said.push(e.text); } return said; };
const arc = (c, r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
const line = (p, q, n = 20) => Array.from({ length: n + 1 }, (_, i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]);
// up the west side of M, round it clockwise (a turn to starboard) and on to N, then round N clockwise too and away to the south west
const round = [...line([-30, -100], [-30, -1000]), ...arc(marks.M, 30, Math.PI, 2 * Math.PI), ...line([30, -1000], [1000, -1030]), ...arc(marks.N, 30, 1.5 * Math.PI, 2.6 * Math.PI), ...line([985, -975], [500, -500])];

// Z-9 is no course; lay a club's course under a made-up code by giving the race the card's own shape
CLUBS.test = { name: 'Test', start: 'S', marks: {}, groups: [{ wind: [0, 360], rc: '', courses: { 'T-1': [1.5, 'Ms-Ns'], 'T-2': [1.5, 'M-Ns'], 'T-3': [0.6, 'M'] } }] };
ok(!lay('test:T-1'), 'a club course is laid'); ok(R.course.fixed && R.course.sides.join('') === 'ss', 'both marks to starboard');
ok(R.course.boat[0] === 60 && R.course.boat[1] === 0, 'the signal boat anchors on the start');
R._begin(); let said = sail(round); ok(R.next === 2, `rounded M and N to starboard (next ${R.next}): ${said.join(' | ')}`);
ok(/to starboard/.test(said.join(' ')), 'and was told to leave them to starboard');

ok(!lay('test:T-2'), 'T-2 laid'); R._begin(); said = sail(round); ok(R.next === 0 && /Wrong way round. Mark M must be left to port/.test(said.join(' ')), `M to port, rounded the other way: ${said.join(' | ')}`);

// shared with the others, the marks go too
const S = cleanShared({ n: 1, t0: 0, w: 1, how: R.how, laid: R.laid }); ok(S?.laid.fixed?.legs.join('') === 'MN' && S.laid.fixed.marks.N[0] === 1000, 'the course goes to the others with its marks');
ok(!cleanShared({ n: 1, t0: 0, w: 1, how: R.how, laid: { ...R.laid, fixed: { ...R.laid.fixed, legs: ['Q'] } } }), 'a mark that is not there is refused');

// T-3: once round M, to the north, and the finish is coming down to the line. Here the last mark is to leeward: up to the line
marks.M = [0, 1000]; ok(!lay('test:T-3') && R.course.fin === -1, 'last mark to leeward: finish coming up to the line');
R.next = 1; R.t = 600; R.was = null; const mid = R.course.mid, step = (z) => { b.p[0] = mid[0]; b.p[2] = z; R.step(0, b, R.t); };
step(mid[1] + 60); step(mid[1] + 20); step(mid[1] - 20); step(mid[1] - 60); ok(R.over && R.time === 600, `finished coming up through the line (over ${R.over})`);

log(bad ? `${bad} failed` : 'course cards: all good'); if (bad && globalThis.process) process.exitCode = 1;
