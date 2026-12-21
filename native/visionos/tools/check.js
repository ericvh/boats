// A quick check of the bundled physics, run by tools/bundle.py after it writes BoatWalk/Boats/physics.js
// (jsc physics.js check.js): every boat puts to sea, sails two seconds, and gives the app what it asks for.
// Any failure throws, so the bundler, and the Xcode build that runs it, stops.
const fail = (id, what) => { throw new Error(`${id}: ${what}`); };
const ids = Sim.ids();
if (ids.length === 0) fail('Sim', 'no boats');
for (const id of ids) {
  if (!Sim.start(id, 14, 60, 'bay')) fail(id, 'start() refused her');
  let v;
  for (let i = 0; i < 120; i++) v = Sim.step(1 / 60);
  if (!v || v.length < 32) fail(id, `step() gave ${v ? v.length : 'nothing'}, wanted 32 values`);
  const bad = Array.from(v).findIndex((x) => !Number.isFinite(x));
  if (bad >= 0) fail(id, `step() value ${bad} is ${v[bad]}`);
  if (!(v[11] > 0.5)) fail(id, `not sailing: ${v[11]} kn`);
  const r = Sim.rig(), k = Sim.sheets();
  if (!r || !r.main) fail(id, 'rig() has no main');
  if (!Sim.winches()) fail(id, 'winches() gave nothing');
  if (!k) fail(id, 'sheets() gave nothing');
  Sim.stop();
}
print(`physics.js checked: ${ids.length} boats sail`);
