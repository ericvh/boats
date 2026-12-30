// Friends on one boat without a browser: tests/run.sh mates.check.js
// A skipper and two crew joined by a relay kept in memory: coming aboard and being refused, the controls shared and whose hand
// counts, the helm, messages that make no sense, a line that breaks, and going ashore. tests/mates.mjs does it in browsers.
import { SAILING } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Crew } from '../src/sail/crew.js';
import { Weather, KN } from '../src/sail/weather.js';
import { POSE, packPose, readPose } from '../src/sail/net.js';
import { Mates, HELD, WHY, cleanHeld, readHeld } from '../src/sail/mates.js';

const log = globalThis.print || console.log; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };

// ---- a room in memory: what one says, the others hear at once; poses are taken straight from the boats
let time = 0, cut = null; const room = [], wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true });
function sailor(name, kind, id) {
  const boat = new Boat(kind, SAILING[kind]); boat.reset({ heading: 300, speed: 3 }); boat.c.helm = 'heading'; boat.c.target = 300;
  const S = { name, kind, said: [], sent: [], open: true, away: false, fit: '', at: [0, 1, -2, 0] }, own = { boat, crew: new Crew(boat) };
  const net = { id, room: 'r', peers: new Map(), now: () => time * 1000, say(m) { if (!this.id) return; S.sent.push(m); const t = JSON.stringify(m); for (const o of room) if (o !== S && o.net.id && cut !== S && cut !== o) o.mates.hear(this.id, JSON.parse(t)); },
    sample(p, f) { const o = room.find((q) => q.net.id === p.id); if (!o || o.mates.aboard) return null; f.set(readPose(packPose(o.app.boat, time * 1000, { world: 7 })).f); return f; } };
  const app = { net, ...own, wx, player: { steering: false }, tell: (t) => S.said.push(t), changed() {} };
  const acts = { called: (k) => room.find((o) => o.net.id === k)?.name || `Boat ${k}`, open: () => S.open, away: () => S.away, who: () => ({}), fits: () => S.fit, spot: () => S.at, view: () => null,
    board: async (k) => { const o = room.find((q) => q.net.id === k); if (!o || S.fails) return false; const b = new Boat(o.kind, SAILING[o.kind]); b.reset({}); app.boat = b; app.crew = new Crew(b); return true; },
    ashore: (why) => { Object.assign(app, own); S.why = why; } };
  Object.assign(S, { net, app, mates: new Mates(app, acts, () => `word${id}${name.toLowerCase()}`.slice(0, 10)) }); S.mates.world = () => 7; room.push(S); return S;
}
const meet = () => { for (const a of room) { for (const k of [...a.net.peers.keys()]) if (!room.some((o) => o.net.id === k)) a.net.peers.delete(k); for (const o of room) if (o !== a && o.net.id && !a.net.peers.has(o.net.id)) a.net.peers.set(o.net.id, { id: o.net.id, me: { boat: o.kind, name: o.name }, poses: [] }); } };
const run = async (secs, each) => { for (let t = 0; t < secs - 1e-9; t += 0.05) { time += 0.05; for (const o of room) { each?.(o); if (!o.mates.aboard) o.app.boat.step(0.05, wx); else o.mates.step(0.05); o.mates.update(0.05); } await null; await null; } };
const last = (S, k) => S.sent.filter((m) => m.k === k).at(-1), far = (a, b) => Math.hypot(a.app.boat.p[0] - b.app.boat.p[0], a.app.boat.p[2] - b.app.boat.p[2]);

const ann = sailor('Ann', 'mono48', 1), bea = sailor('Bea', 'mono26', 2), cat = sailor('Cat', 'dinghy15', 3); meet(); bea.app.boat.p[0] += 200; cat.app.boat.p[0] -= 200;

// ---- coming aboard
await run(0.5); ok('a skipper says she takes crew', bea.mates.takes(1) && cat.mates.takes(2) && !ann.mates.roster);
ann.open = false; await run(0.3); bea.mates.board(1); ok('one who does not is not asked', !bea.mates.asking && /not taking crew/.test(bea.said.at(-1))); ann.open = true; await run(0.3);
bea.fit = 'You have not that boat.'; bea.mates.board(1); ok('nor one whose boat this browser has not', !bea.mates.asking && bea.said.at(-1) === bea.fit); bea.fit = '';
bea.mates.board(1); await run(1); ok('Bea comes aboard', bea.mates.aboard && bea.mates.ready && bea.app.boat.id === 'mono48' && ann.mates.list.join() === '2' && /Bea has come aboard/.test(ann.said.join()));
ok('and is where the boat is', far(ann, bea) < 1.5, `${far(ann, bea).toFixed(2)} m`); ok('everyone knows who is with whom', cat.mates.crewing(2) === 1 && ann.mates.crewing(2) === 1 && bea.mates.crewing(2) === 1 && !cat.mates.crewing(1) && cat.mates.crewOf(1).join() === '2');
ok('the two of them are listed, skipper first', ann.mates.roster.map((r) => r.name + (r.me ? '*' : '')).join() === 'Ann*,Bea' && bea.mates.roster.map((r) => r.name + (r.me ? '*' : '')).join() === 'Ann,Bea*' && !cat.mates.roster);
ok('where she stands is told', (bea.at = [1, 1, -3, 0.5], await run(0.5), ann.mates.roster[1].at.join() === '1,1,-3,0.5' && bea.mates.roster[0].at.join() === '0,1,-2,0'));

// ---- the controls
const A = () => ann.app.boat, B = () => bea.app.boat;
bea.app.crew.reef(2); await run(0.6); ok('a reef by the crew', A().c.reef === 2 && B().c.reef === 2);
B().c.autoTrim = false; B().c.mainSheet = 33; await run(0.6); ok('the mainsheet', !A().c.autoTrim && Math.abs(A().c.mainSheet - 33) < 0.01 && Math.abs(B().c.mainSheet - 33) < 0.01);
A().c.mainSheet = 12; A().c.reef = 0; ann.app.crew.reef(0); await run(0.8); ok('what the skipper does comes back', Math.abs(B().c.mainSheet - 12) < 0.01 && B().c.reef === 0 && Math.abs(A().c.mainSheet - 12) < 0.01);
B().c.target = 280; await run(0.6); ok('the pilot’s course', A().c.target === 280 && A().c.helm === 'heading');
bea.app.crew.hand(); await run(0.3); B().wheel = 0.6; await run(0.5, (o) => { if (o === bea && o.mates.ready) o.app.boat.wheel = 0.6; });
ok('the wheel, and who has it', A().c.helm === 'hand' && Math.abs(A().wheel - 0.6) < 0.01 && ann.mates.helm === 2 && bea.mates.helm === 2 && ann.mates.helmText === 'Bea has the helm' && bea.mates.helmText === '' && /Bea has taken the helm/.test(ann.said.join()));
ann.app.player.steering = true; A().wheel = -0.4; await run(0.5, (o) => { if (o === ann) o.app.boat.wheel = -0.4; }); ann.app.player.steering = false; ok('the skipper takes it back', ann.mates.helm === 1 && bea.mates.helm === 1 && bea.mates.helmText === 'Ann has the helm' && /Ann has taken the helm/.test(bea.said.join()) && B().wheel < -0.3);
bea.mates.claim(); await run(0.5); ok('and a hand laid on it takes it again', ann.mates.helm === 2 && bea.mates.helmText === '');
B().c.helm = 'wind'; B().c.target = 50; await run(0.6); ok('the pilot by the wind, and nobody has the wheel', A().c.helm === 'wind' && A().c.target === 50 && ann.mates.helm === 0 && bea.mates.helmText === '');
{ const was = ann.sent.length; cut = ann; B().c.reef = 1; await run(0.4); const held = B().c.reef === 1; await run(1.6); cut = null; ok('what does not reach the skipper stands for a moment, and then is undone', held && B().c.reef === 0 && A().c.reef === 0); await run(0.5); void was; }
bea.app.crew.want = 99; B().c.mainSheet = 500; await run(0.6); ok('nothing the boat cannot do', A().c.mainSheet <= A().spec.main.boomMax && ann.app.crew.want < A().spec.headsails.length);
A().capsized = true; ann.mates._obey(2, { reef: 3, helm: 'hand' }); ok('nothing at all while she is on her side', A().c.reef !== 3 && A().c.helm === 'wind'); A().capsized = false;

// ---- what makes no sense, or comes from the wrong hand
ok('controls are cleaned', JSON.stringify(cleanHeld({ reef: 9, mainSheet: 'x', wheel: 3, helm: 'me', throttle: [5, -5], boards: [1], whisker: null, bogus: 1, __proto__: { reef: 1 } })) === '{"whisker":null,"throttle":[1,-1],"wheel":1}' && Object.keys(cleanHeld(null)).length === 0 && Object.keys(readHeld(ann.app)).length === Object.keys(HELD).length);
{ const reef = A().c.reef; cat.net.say({ k: 'ctl', to: 1, set: { reef: 3 } }); cat.net.say({ k: 'deck', c: { reef: 3 }, helm: 3 }); cat.net.say({ k: 'ashore', to: 2, why: 'sent' }); cat.net.say({ k: 'heard', text: 'Abandon ship' }); await run(0.5); ok('a stranger’s hand does nothing', A().c.reef === reef && B().c.reef === reef && bea.mates.aboard && !/Abandon/.test(bea.said.join())); }
{ let threw = ''; try { for (const m of [{ k: 'crew' }, { k: 'crew', s: 'x' }, { k: 'crew', s: 'wordok', list: 'no' }, { k: 'aboard', to: 1 }, { k: 'aboard', to: 'x', s: 'wordzz' }, { k: 'spot', p: [1, 2] }, { k: 'spot', p: 'x' }, { k: 'ctl', to: 1, set: 7 }, { k: 'ctl' }, { k: 'deck' }, { k: 'deck', c: 5, tk: { state: 'down' }, crew: 'x', view: { text: 4 } }, { k: 'heard' }, { k: 'ashore' }, { k: 'ashore', to: 0 }]) for (const o of [ann, bea, cat]) for (const from of [1, 2, 3, 9]) if (from !== o.net.id) o.mates.hear(from, JSON.parse(JSON.stringify(m))); } catch (e) { threw = String(e.stack); } await run(3.2);
  ok('nonsense is heard out', !threw && bea.mates.aboard && ann.mates.list.join() === '2' && far(ann, bea) < 1.5, threw); ok('and other messages are left to others', !ann.mates.hear(2, { k: 'race' }) && !ann.mates.hear(2, { k: 'hazard' })); }
ann.mates.pass('Gybe-oh.', 5, 1); ok('the skipper’s warnings reach the crew, and nobody else', bea.said.at(-1) === 'Gybe-oh.' && cat.said.at(-1) !== 'Gybe-oh.');

// ---- her anchor, which the crew see and do not work
{ wx.bed = () => -8; A().tackle.drop(5); await run(12); const T = A().tackle, K = B().tackle; ok('the skipper’s anchor is down on the crew’s boat too', T.state !== 'stowed' && K.state === T.state && Math.abs(K.out - T.out) < 1 && Math.hypot(K.at[0] - T.at[0], K.at[1] - T.at[1]) < 0.5, `${K.state}, ${K.out.toFixed(1)} m out`);
  T.reset(); await run(1); ok('and up again', K.stowed); delete wx.bed; }

// ---- a second hand, a full boat, and being put ashore
cat.mates.board(1); await run(1); ok('Cat comes too', cat.mates.ready && ann.mates.list.join() === '2,3' && bea.mates.roster.map((r) => r.name + (r.me ? '*' : '')).join() === 'Ann,Bea*,Cat' && cat.mates.roster.map((r) => r.name + (r.me ? '*' : '')).join() === 'Ann,Bea,Cat*');
cat.app.boat.c.reef = 1; bea.app.boat.c.vang = 0.8; await run(0.8); ok('both work her', A().c.reef === 1 && Math.abs(A().c.vang - 0.8) < 0.01 && B().c.reef === 1 && Math.abs(cat.app.boat.c.vang - 0.8) < 0.01);
ann.mates.dismiss(3); await run(0.5); ok('one is put ashore', !cat.mates.aboard && cat.app.boat.id === 'dinghy15' && /put you ashore/.test(cat.why) && ann.mates.list.join() === '2' && bea.mates.crewOf(1).join() === '2');
await run(3); ok('and stays there', !cat.mates.aboard && ann.mates.list.join() === '2'); cat.mates.board(1); await run(1); ok('until she asks again', cat.mates.ready && ann.mates.list.join() === '2,3'); cat.mates.leave(); await run(0.5); ok('or goes of her own accord', !cat.mates.aboard && cat.why === '' && ann.mates.list.join() === '2' && /Cat has gone back/.test(ann.said.join()));
cat.fails = true; cat.mates.board(1); await run(1); ok('a boat that will not load: back ashore, and the skipper knows', !cat.mates.aboard && /could not be loaded/.test(cat.why) && ann.mates.list.join() === '2'); cat.fails = false;

// ---- lines that break
{ const id = ann.net.id; ann.net.id = 0; ann.mates.line(); meet(); for (const o of [bea, cat]) o.mates.left(id); await run(2); ok('the skipper’s line breaks: the crew wait', bea.mates.aboard && !bea.mates.skipper && !bea.mates.roster?.some((r) => r.id === id));
  ann.net.id = 5; ann.mates.joined?.(); meet(); await run(4); ok('and she is back under another number, with them aboard', bea.mates.aboard && bea.mates.skipper === 5 && ann.mates.list.join() === '2' && far(ann, bea) < 1.5 && bea.why === undefined); }
{ bea.net.id = 0; bea.mates.line(); meet(); ann.mates.left(2); await run(2); const gone = ann.mates.list.length === 0; bea.net.id = 6; bea.mates.joined(); meet(); await run(4); ok('a crew member’s line breaks and mends', gone && bea.mates.aboard && bea.mates.skipper === 5 && ann.mates.list.join() === '6'); }
{ ann.net.id = 0; ann.mates.line(); meet(); bea.mates.left(5); await run(16); ok('a skipper who does not come back: ashore after a while', !bea.mates.aboard && bea.app.boat.id === 'mono26' && /gone/.test(bea.why)); ann.net.id = 1; ann.mates.joined(); meet(); await run(4); ok('and not aboard again unasked', !bea.mates.aboard && ann.mates.list.length === 0); }
bea.mates.board(1); await run(1); ann.away = true; await run(0.5); ok('a skipper with no boat in the water has no crew', !bea.mates.aboard && /no boat in the water/.test(bea.why) && !bea.mates.takes(1)); ann.away = false; await run(0.5);
bea.mates.board(1); await run(1); bea.net.room = ''; bea.mates.line(); ok('leaving the room is leaving the boat', !bea.mates.aboard && bea.app.boat.id === 'mono26');
ok('every reason has its words', Object.keys(WHY).every((k) => typeof WHY[k] === 'string') && POSE > 0);

log(bad ? `${bad} FAILED` : 'all ok'); if (bad) { if (globalThis.process) process.exit(1); else throw new Error('failed'); }
