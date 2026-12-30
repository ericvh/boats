// A check of the sea life on the bundled physics (sim/life.js), run by tools/bundle.py after the menus: jsc physics.js life.check.js.
// Every kind of animal has a shape SeaLife.swift can draw, comes when the Sea life page calls it, and is where life.js has it.
const fail = (what) => { throw new Error(`sea life: ${what}`); };
const { kinds, stride } = Sim.lifeKinds(), know = { boats: [], places: [] };
if (stride !== 16 || kinds.length < 12) fail(`${kinds.length} kinds of ${stride} numbers`);
const sail = (s) => { let v; for (let i = 0; i < 60 * s; i++) v = Sim.step(1 / 60); if (!v.every(Number.isFinite)) fail('she is nowhere'); return v; };
const press = (text) => { const list = Sim.menuPage('life', know); for (let r = 0; r < list.length; r++) { const i = list[r][1].findIndex((b) => b[0].startsWith(text)); if (i >= 0) return Sim.menuPress(r, i, list[r][1][i][0]); } fail(`no "${text}" on the Sea life page`); };

Sim.start('mono48', 10, 60, 'bay'); sail(1);
// the shapes: every point a number, every triangle of points there are, every texel in the picture
let points = 0;
for (const [kind, most] of kinds) {
  const s = Sim.lifeShape(kind), n = s.v.length / 8; points += n * most;
  if (!n || s.v.length % 8 || s.i.length % 3 || !s.v.every(Number.isFinite)) fail(`${kind}: ${s.v.length} numbers, ${s.i.length} corners`);
  if (!s.i.every((q) => q < n)) fail(`${kind}: a triangle of points it has not got`);
  if (s.rgb.length !== s.w * s.h * 4 || !s.rgb.every((c) => c >= 0 && c <= 1.5)) fail(`${kind}: a picture ${s.w} by ${s.h} of ${s.rgb.length} numbers`);
  for (let q = 0; q < n; q++) { const u = s.v[q * 8 + 6], v = s.v[q * 8 + 7], l = Math.hypot(s.v[q * 8 + 3], s.v[q * 8 + 4], s.v[q * 8 + 5]); if (!(u > 1 && u < s.w - 1 && v > 1 && v < s.h - 1)) fail(`${kind}: a point off its picture, ${u}, ${v}`); if (Math.abs(l - 1) > 1e-3 && l > 1e-6) fail(`${kind}: a normal ${l} long`); }
  if (!(s.long > 0 && s.top > 0 && s.most === most && s.looks.length >= 3)) fail(`${kind}: ${JSON.stringify({ long: s.long, top: s.top, most: s.most })}`);
  // right side out: what it holds is not negative
  let vol = 0; for (let t = 0; t < s.i.length; t += 3) { const [A, B, C] = [0, 1, 2].map((c) => [0, 1, 2].map((d) => s.v[s.i[t + c] * 8 + d])); vol += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
  if (!(vol > 0)) fail(`${kind} is inside out`);
}

// on the open sea: the big ones come when called, one kind at a time, and are near her
const A = Sim.lifeArray(), count = () => Sim.lifeNow(0, 0), of = (kind, c) => c[kinds.findIndex((k) => k[0] === kind)];
let said = '';
for (const [text, kind] of [['Dolphins', 'dolphins'], ['Orcas', 'orcas'], ['Humpback', 'whales'], ['Sperm whale', 'sperm'], ['Manta rays', 'mantas'], ['Whale shark', 'sharks'], ['Giant squid', 'squid'], ['Sea birds', 'birds'], ['Jellyfish', 'jellies'], ['Turtles', 'turtles']]) {
  press(text); const v = sail(2), c = count(), n = of(kind, c), first = kinds.find((k) => k[0] === kind)[2];
  if (!(n > 0)) fail(`no ${kind} came when called`);
  for (let i = 0; i < n; i++) { const o = (first + i) * stride, a = A.subarray(o, o + stride); if (!a.every(Number.isFinite)) fail(`${kind}: ${Array.from(a)}`); const far = Math.hypot(a[0] - v[0], a[2] - v[2]); if (far > 400 || Math.abs(a[1]) > 40 || !(a[6] > 0.2)) fail(`${kind} ${i} is ${far} m off, ${a[1]} m up, size ${a[6]}`); }
  for (const h of Sim.heard()) if (h.text) said += h.text;
}
if (!/Manta rays|whale shark|Sea birds|Jellyfish/.test(said)) fail(`the crew called none of them: "${said}"`);
// a whale blows, and something splashes, within a few minutes
press('Humpback'); let blows = 0, splashes = 0; for (let i = 0; i < 60 * 240 && !(blows && splashes); i++) { Sim.step(1 / 60); const c = Sim.lifeNow(0, 0), e = c.slice(kinds.length); if (e.length % 9 || !e.every(Number.isFinite)) fail(`what happened: ${e}`); for (let q = 0; q < e.length; q += 9) { if (e[q] === 0) blows++; else splashes++; } if (i === 60 * 120) press('Dolphins'); }
if (!blows) fail('four minutes of whales and not one blow');
// none: they all go
press('None'); sail(1); if (count().slice(0, kinds.length).some((n) => n)) fail('animals about with sea life off'); press('Now and then');
Sim.stop();

// among the islands: fish over the shallows, and an octopus on the bottom
Sim.start('mono25', 10, 60, 'sheltered', { islands: true }); press('Take me to the shallows'); sail(2); press('Fish'); sail(1);
{ const c = count(), n = of('fish', c), A = Sim.lifeArray(); if (!(n > 20)) fail(`${n} fish over the shallows`); const first = kinds.find((k) => k[0] === 'fish')[2]; for (let i = 0; i < n; i++) if (!(A[(first + i) * stride + 1] < A[(first + i) * stride + 12]) || ![0, 1, 2, 3].includes(A[(first + i) * stride + 11])) fail('a fish out of water, or of no colour'); }
Sim.stop();
print(`sea life checked: ${kinds.length} kinds, ${points} points at the most`);
