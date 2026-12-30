// A check of the hazards on the bundled physics (sim/hazards.js, sim/props.js), run by tools/bundle.py after the sea life:
// jsc physics.js hazards.check.js. Every hazard of the Hazards page comes when the page brings it on, the page's own views of it
// build what Hazards.swift is to draw (or the sea life draws it, or it is all in the water), and what the app reads is all numbers.
{
const fail = (what) => { throw new Error(`hazards: ${what}`); };
const know = { boats: [], places: [] }, STRIDE = Sim.propStride(), { kinds } = Sim.lifeKinds();
if (STRIDE !== 28) fail(`a thing is ${STRIDE} numbers`);
const press = (text) => { const list = Sim.menuPage('hazards', know); for (let r = 0; r < list.length; r++) { const i = list[r][1].findIndex((b) => b[0].startsWith(text)); if (i >= 0) return Sim.menuPress(r, i, list[r][1][i][0]); } fail(`no "${text}" on the Hazards page`); };
const names = __m['src/sail/hazards.js'].HAZARDS, drawn = { megalodon: 'megalodon', orcas: 'orcas' }, water = { wave: 2, whirlpool: 3, rapids: 4 }, smoky = ['spout', 'volcano', 'pirates'];
let things = 0, most = 0;
for (const kind of Object.keys(names)) {
  Sim.start('mono48', 14, 60, 'bay'); for (let i = 0; i < 30; i++) Sim.step(1 / 60);
  if (Sim.hazardBusy()) fail('one is about before any is brought on');
  if (Sim.hazardField(0, 0).length !== 52 || Sim.hazardField(0, 0)[0] !== 0) fail('the water is not left alone when there is none');
  press(names[kind].name); if (!Sim.hazardBusy()) fail(`${kind} did not come`);
  let seen = 0, shaped = 0, smoke = 0, drops = 0, said = '', alive = 0; const shapes = new Map();
  for (let f = 0; f < 30 * 24; f++) {
    const v = Sim.step(1 / 30), [x, , z] = v; if (!v.every(Number.isFinite)) fail(`${kind}: she is nowhere`);
    for (const h of Sim.heard()) if (h.text) said ||= h.text;
    const n = Sim.hazardFrame(1 / 30, x, z), A = Sim.propArray(), F = Sim.hazardField(x, z), S = Sim.hazardSpray(x, z), P = Sim.hazardSmoke();
    if (F.length !== 52 || !F.every(Number.isFinite)) fail(`${kind}: the water's shape is ${F.length} numbers, not all of them numbers`);
    if (water[kind] && F[0] === water[kind]) shaped++; if (S.length % 11 || !S.every(Number.isFinite)) fail(`${kind}: its spray`); drops += S.length / 11;
    if (P) { if (P.at.length !== P.tone.length || !P.at.every(Number.isFinite)) fail(`${kind}: its smoke`); for (let i = 3; i < P.tone.length; i += 4) if (P.tone[i] > 0.004) smoke++; }
    seen = Math.max(seen, n); most = Math.max(most, n);
    for (let i = 0; i < n; i++) {
      const at = i * STRIDE; for (let k = 0; k < STRIDE; k++) if (!Number.isFinite(A[at + k])) fail(`${kind}: a thing's number ${k} is not a number`);
      if (A[at + 5] !== 1 && A[at + 5] !== 2) fail(`${kind}: a thing neither lit nor plain`);
      const id = A[at + 2]; if (shapes.get(id) === A[at + 3]) continue; shapes.set(id, A[at + 3]);
      const g = Sim.propShape(id); if (!g || g.position.length < 9 || g.position.length % 3 || g.normal.length !== g.position.length) fail(`${kind}: a shape of ${g?.position.length} numbers`);
      if (f % 60 === 0 && !g.position.every(Number.isFinite)) fail(`${kind}: a shape with a point nowhere`);
      if (g.color && g.color.length !== g.position.length) fail(`${kind}: a shape's colours`);
      if (g.index) { if (!(g.index instanceof Uint32Array)) fail(`${kind}: corners not as Hazards.swift reads them`); if (f % 60 === 0) for (const c of g.index) if (c >= g.position.length / 3) fail(`${kind}: a corner that is no point`); }
    }
    if (drawn[kind]) { const c = Sim.lifeNow(x, z), i = kinds.findIndex((q) => q[0] === drawn[kind]); if (i < 0) fail(`the sea life has no ${drawn[kind]}`); alive = Math.max(alive, c[i]); }
  }
  if (!said) fail(`${kind}: the crew say nothing of it`);
  if (water[kind] && !shaped) fail(`${kind}: it does not shape the water`);
  if (drawn[kind] ? !alive : !water[kind] && !seen) fail(`${kind}: nothing of it to draw`);
  if (smoky.includes(kind) && !smoke && !drops) fail(`${kind}: no smoke and no spray`);
  things += seen; Sim.stop();
}
// "Look at it" tells you where it is, and sending it away clears the sea
Sim.start('mono48', 14, 60, 'bay'); Sim.step(1 / 60); press(names.ice.name); for (let i = 0; i < 120; i++) Sim.step(1 / 60); Sim.heard(); press('Look at');
if (!Sim.heard().some((h) => /metres off|Right here/.test(h.text || ''))) fail('"Look at it" says nothing of where it is');
press('Send'); for (let i = 0; i < 60 * 90 && Sim.hazardBusy(); i++) { const v = Sim.step(1 / 30); Sim.hazardFrame(1 / 30, v[0], v[2]); } if (Sim.hazardBusy()) fail('the ice sent away is still about');
Sim.stop();
print(`hazards checked: ${Object.keys(names).length} of them, ${most} things at the most`);
}
