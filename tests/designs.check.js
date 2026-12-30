// Places of the visitor's own (src/sail/designs.js): a design is cleaned whoever it came from, builds into landmarks that
// are whole, starts her afloat, takes its own islands, and has a name among charts that changes when it does.
//   tests/run.sh designs.check.js
import { CATALOGUE, BRIDGES, cleanDesign, newDesign, designKey, fits, thingsOf, startOf, afloat, toFile, fromFile, SEA } from '../src/sail/designs.js';
import { layOut } from '../src/sail/landmarks.js';
import { ISLANDS, setIslands, groundAt, groundOf } from '../src/sail/isles.js';
import { worldKey, cleanWorld } from '../src/sail/world.js';

let n = 0; const ok = (c, what) => { n++; if (!c) throw new Error(`designs: ${what}`); };
const finite = (a) => { for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false; return true; };

// a made-up sea with one of everything
const sea = cleanDesign({ name: '  My <b>sea</b> ', isles: [{ x: 900, z: -700, r: 320, h: 70, a: 1 }, { x: -1200, z: 600, r: 450, h: 140, a: 2.2 }, { x: 1, z: 2, r: 5, h: 99999 }, { x: 'no' }],
  things: [...CATALOGUE.map(([k], i) => ({ k, n: `Thing ${i}`, p: [-2000 + i * 260, 1800], to: 370, h: 1e9 })), ...BRIDGES.map(([kind], i) => ({ k: 'bridge', kind, n: `Bridge ${i}`, p: [-600 + i * 300, -2200], q: [-600 + i * 300, -1800 + i * 300], clear: 20 })),
    { k: 'nonsense', p: [0, 0] }, { k: 'lighthouse', p: [1e9, 'x'] }, { k: 'bridge', kind: 'arch', p: [5, 5], q: [5, 5] }, null, 7], start: { p: [0, 300], to: -40 }, extra: 'gone' });
ok(sea && sea.name === 'My bsea/b' && !sea.base && !('extra' in sea), `a design is cleaned: ${JSON.stringify(sea?.name)}`);
ok(sea.isles.length === 3 && sea.isles[2].r === 60 && sea.isles[2].h === 400, 'islands are kept within bounds');
ok(sea.things.length === CATALOGUE.length + BRIDGES.length, `only real things are kept: ${sea.things.length}`);
ok(sea.things.every((t) => t.k === 'bridge' || (t.h <= CATALOGUE.find((c) => c[0] === t.k)[4] && t.to === 10)), 'heights and headings are kept within bounds');
ok(sea.start.to === 320 && JSON.stringify(cleanDesign(sea)) === JSON.stringify(sea), 'cleaning what is clean changes nothing');
ok(cleanDesign(null) === null && cleanDesign([]) === null && cleanDesign('x') === null, 'what is not a design is none');
ok(cleanDesign({ things: Array.from({ length: 500 }, () => ({ k: 'lighthouse', p: [0, 0] })) }).things.length === 80, 'eighty things at most');
ok(Math.abs(cleanDesign({ things: [{ k: 'tower', p: [1e7, -1e7] }] }).things[0].p[0]) === SEA, 'nothing is off the chart');

// it builds
setIslands(sea.isles); ok(ISLANDS.length === 3 && groundAt(900, -700) > 20 && groundAt(0, 300) < -5 && groundOf(sea.isles, 900, -700) === groundAt(900, -700), 'the islands are the design\'s');
const L = layOut({ ground: groundAt }, [], thingsOf(sea)), B = L.build;
ok(B.pos.length > 3000 && B.pos.length % 9 === 0 && finite(B.pos) && finite(B.nor) && finite(B.col), 'everything is built, and whole');
ok(L.names.length === sea.things.length && L.bridges.length >= BRIDGES.length, `everything has its name: ${L.names.length}`);
for (const [i, [kind]] of BRIDGES.entries()) { const t = sea.things.find((q) => q.kind === kind), o = L.ground.over((t.p[0] + t.q[0]) / 2, (t.p[1] + t.q[1]) / 2); ok(o && Math.abs(o.clear - 20) < 2.5, `the ${kind} bridge has the room asked for: ${o?.clear.toFixed(1)}`); ok(L.ground.bed((t.p[0] + t.q[0]) / 2, (t.p[1] + t.q[1]) / 2) < -90, `no pier stands in the middle of the ${kind} bridge (${i})`); }
ok(L.ground.bed(...sea.things.find((t) => t.k === 'turbine').p) > 0, 'a turbine in the water can be run into');
const depth = (x, z) => -groundAt(x, z), s = startOf(sea, null, depth); ok(s && s.x === 0 && s.z === 300 && s.heading === 320, 'she starts where the design says');
ok(startOf({ ...sea, start: { p: [900, -700], to: 0 } }, null, depth) === null, 'but not on dry land');
const w = afloat(depth, 900, -700); ok(w && depth(...w) >= 5 && Math.hypot(w[0] - 900, w[1] + 700) < 900, 'the nearest water to an island is found');
setIslands(null); ok(ISLANDS.length === 5 && ISLANDS[0].x === -1250, 'and the islands come back as they were');

// a real place: points are latitude and longitude
const P = { lat: -33.85, lon: 151.22, name: 'Sydney', toXZ: (la, lo) => [(lo - 151.22) * 92400, (-33.85 - la) * 110540], ground: () => -12 };
const syd = cleanDesign({ ...newDesign(P), things: [{ k: 'lighthouse', n: 'Mine', p: [-33.86, 151.23], h: 30 }, { k: 'bridge', kind: 'suspension', n: 'Across', p: [-33.852, 151.215], q: [-33.846, 151.221], clear: 45 }, { k: 'tower', p: [10, 10] }], isles: [{ x: 0, z: 0, r: 100, h: 10 }], start: { p: [-33.855, 151.225], to: 90 } });
ok(syd.base.name === 'Sydney' && syd.isles.length === 0 && Math.abs(syd.things[2].p[0] + 33.65) < 1e-6, 'a real place has no islands of its own, and its things stay near it');
const R = layOut(P, [], thingsOf(syd)); ok(finite(R.build.pos) && R.names.length === 2, 'it builds on the real chart');
const mid = P.toXZ(-33.849, 151.218), over = R.ground.over(...mid); ok(over && Math.abs(over.clear - 45) < 2.5, `its bridge has the room asked for: ${over?.clear.toFixed(1)}`);
const st = startOf(syd, P.toXZ, () => 12); ok(st && Math.abs(st.x - 462) < 2 && st.heading === 90, 'and she starts at its latitude and longitude');

// its name among charts, sailing together
const k = designKey(sea), moved = cleanDesign({ ...sea, things: sea.things.map((t, i) => (i ? t : { ...t, p: [t.p[0] + 5, t.p[1]] })) });
ok(k && designKey(cleanDesign(JSON.parse(JSON.stringify(sea)))) === k && designKey(moved) !== k && designKey({ ...sea, name: 'Other', start: null }) === k, 'the key follows what is in it, not what it is called');
ok(worldKey(null, k) !== worldKey(null) && worldKey(null) === 'isles' && worldKey(P, designKey(syd)).startsWith('-33.8500,151.2200#'), 'a design is a chart of its own');
ok(fits(sea) && !fits({ ...sea, things: Array.from({ length: 80 }, (_, i) => ({ k: 'lighthouse', n: 'A very long name for a lighthouse indeed, number'.padEnd(40, 'x') + i, p: [i, i], to: 0, h: 20 })).concat(Array.from({ length: 200 }, () => sea.things[0])) }), 'and small enough to send, unless it is not');
const W = cleanWorld({ k: 'world', at: 1, wx: { t: 1 }, tide: {}, sky: {}, cur: {}, dk: k, design: sea }); ok(W.dk === k && designKey(cleanDesign(W.design)) === k, 'the world carries it');
ok(cleanWorld({ k: 'world', at: 1, wx: { t: 1 }, tide: {}, sky: {}, cur: {}, dk: '<script>', design: 'x' }).dk === '' , 'and nothing that is not one');

// a file
const back = fromFile(toFile(sea)); ok(back.id !== sea.id && designKey({ ...back, id: sea.id }) === k, 'a design comes back from its file, as a new one');
for (const bad of ['', '{', '{"kind":"boats.backup"}', '{"kind":"boats.place","version":9,"place":{}}']) { let threw = false; try { fromFile(bad); } catch { threw = true; } ok(threw, `a file that is not one is refused: ${bad}`); }

console.log(`designs checked: ${n} checks, ${CATALOGUE.length} kinds of thing and ${BRIDGES.length} of bridge, ${B.pos.length / 9} triangles`);
