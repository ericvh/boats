// The landmarks: every set is built on a stand-in chart, and what a boat can hit is where it should be.
// tests/run.sh landmarks.check.js
import { readFileSync } from 'node:fs';
import { SETS, setsNear, layOut, Ground, airDraft, xz } from '../src/sail/landmarks.js';
import { ears, KINDS } from '../src/sail/structures.js';
import { SAILING } from '../src/sail/specs.js';

let bad = 0; const ok = (what, pass, more = '') => { if (!pass) { bad++; console.log(`FAIL ${what}${more ? `: ${more}` : ''}`); } };
const DEG = Math.PI / 180, EARTH = 6378137;
/** A chart as place.js makes it, all of it sea 8 m deep but for a hill east of its middle. */
function chart(lat, lon) {
  const k = Math.cos(lat * DEG), X0 = lon * DEG * EARTH, Y0 = EARTH * Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2));
  return { toXZ: (la, lo) => [(lo * DEG * EARTH - X0) * k, (Y0 - Math.log(Math.tan(Math.PI / 4 + (la * DEG) / 2)) * EARTH) * k], ground: (x) => (x > 2000 ? 30 : -8), inside: (x, z, m = 0) => Math.max(Math.abs(x), Math.abs(z)) < 13000 - m };
}
ok('ears', ears([[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]]).length === 3);

let tris = 0, blocks = 0, things = 0;
for (const s of SETS) {
  const data = s.blocks ? JSON.parse(readFileSync(new URL(`../src/sail/landmarks/${s.id}.json`, import.meta.url), 'utf8')) : null;
  if (data) ok(`${s.id}: its buildings are where the set is`, data.at[0] === s.at[0] && data.at[1] === s.at[1]);
  ok(`${s.id} is near itself`, setsNear(...s.at).includes(s));
  for (const t of s.things) ok(`${s.id}: ${t.n || t.k} is a kind there is`, t.k === 'bridge' || t.k === 'dam' || KINDS[t.k], t.k);
  const p = chart(...s.at), L = layOut(p, [{ ...s, blocks: data?.blocks }]), B = L.build; tris += B.pos.length / 9; blocks += data?.blocks.length || 0; things += s.things.length;
  ok(`${s.id}: numbers`, B.pos.every(Number.isFinite) && B.nor.every(Number.isFinite) && B.pos.length === B.nor.length && B.pos.length === B.col.length && B.win.length * 3 === B.pos.length, `${B.pos.length}`);
  ok(`${s.id}: on the chart`, B.pos.every((v, i) => (i % 3 === 1 ? v > -200 && v < 420 : Math.abs(v) < 16000)), `${Math.min(...B.pos.filter((_, i) => i % 3 === 1))} to ${Math.max(...B.pos.filter((_, i) => i % 3 === 1))}`);
  ok(`${s.id}: names`, L.names.length >= s.things.filter((t) => t.n).length - 3 && L.names.every((q) => Number.isFinite(q.x + q.z)), `${L.names.length}`);
  for (const t of s.things.filter((q) => q.k === 'bridge')) {
    const a = p.toXZ(...t.a), b = p.toXZ(...t.b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], o = L.ground.over(...mid), span = Math.hypot(b[0] - a[0], b[1] - a[1]);
    ok(`${t.n}: clearance at mid-span`, o && Math.abs(o.clear - t.clear) < 1.5 && o.name === t.n, `${o?.clear} for ${t.clear}`);
    ok(`${t.n}: its span`, span > 100 && span < 1400, `${Math.round(span)} m`);
    ok(`${t.n}: open water in mid-span`, L.ground.bed(...mid) < -100);
    if (t.kind === 'suspension') ok(`${t.n}: a tower stands in the way`, L.ground.bed(...a) > 0 || L.ground.bed(...b) > 0);
  }
  for (const t of s.things.filter((q) => q.sea && q.at)) ok(`${t.n || t.k}: hard`, L.ground.bed(...p.toXZ(...t.at)) > 0);
}
// the published spans, as a check on where the towers were put
const span = (id, n) => { const s = SETS.find((q) => q.id === id), t = s.things.find((q) => q.n === n), p = chart(...s.at), a = p.toXZ(...t.a), b = p.toXZ(...t.b); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
for (const [id, n, m] of [['sf', 'Golden Gate Bridge', 1280], ['sydney', 'Sydney Harbour Bridge', 503], ['sydney', 'Anzac Bridge', 345], ['newport', 'Claiborne Pell Bridge', 488], ['annapolis', 'Chesapeake Bay Bridge', 488], ['auckland', 'Auckland Harbour Bridge', 244]]) ok(`${n} spans ${m} m`, Math.abs(span(id, n) - m) < m * 0.06, `${Math.round(span(id, n))}`);

// under a bridge: who passes
const G = new Ground([[100, 0, 10]], [[0, -50, 0, 50, 12, 20, 20, 'Low Bridge']]);
ok('a pier', G.bed(100, 0) > 0 && G.bed(105, 5) > 0 && G.bed(100, 30) < -100 && G.bed(5000, 5000) < -100);
ok('under the deck', G.over(5, 0)?.clear === 20 && G.over(11, 49)?.name === 'Low Bridge' && G.over(30, 0) === null && G.over(0, 80) === null);
ok('air drafts', airDraft(SAILING.mono25) > 9 && airDraft(SAILING.mono25) < 14 && airDraft(SAILING.perfcat54) > 22 && airDraft(SAILING.perfcat54) < 32, `${airDraft(SAILING.mono25)} ${airDraft(SAILING.perfcat54)}`);
// a made-up chart takes things by where they are in metres
{ const L = layOut({ ground: () => -20 }, [], [{ k: 'lighthouse', n: 'Mine', at: xz(300, -200), h: 20 }, { k: 'bridge', n: 'Mine too', kind: 'stayed', a: xz(-200, 500), b: xz(200, 500), deck: 30, clear: 26, top: 90 }]);
  ok('made-up chart', L.names.length === 2 && L.ground.bed(300, -200) > 0 && L.ground.over(0, 500)?.clear > 24 && L.build.lamps.length >= 3, JSON.stringify(L.names)); }
console.log(`${bad ? 'FAILED' : 'landmarks checked'}: ${SETS.length} places, ${things} things by hand, ${blocks} buildings from the map, ${tris} triangles`);
if (bad) throw new Error(`${bad} landmark checks failed`);
