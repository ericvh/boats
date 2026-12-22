// A quick check of the bundled physics, run by tools/bundle.py after it writes BoatWalk/Boats/physics.js
// (jsc physics.js check.js): every boat puts to sea, sails two seconds, and gives the app what it asks for.
// Any failure throws, so the bundler, and the Xcode build that runs it, stops.
const fail = (id, what) => { throw new Error(`${id}: ${what}`); };
const ids = Sim.ids();
let kites = 0;
if (ids.length === 0) fail('Sim', 'no boats');
for (const id of ids) {
  if (!Sim.start(id, 14, 60, 'bay')) fail(id, 'start() refused her');
  let v;
  for (let i = 0; i < 120; i++) v = Sim.step(i % 40 ? 1 / 60 : 0);      // and a frame of no length now and then
  if (!v || v.length < 32) fail(id, `step() gave ${v ? v.length : 'nothing'}, wanted 32 values`);
  const bad = Array.from(v).findIndex((x) => !Number.isFinite(x));
  if (bad >= 0) fail(id, `step() value ${bad} is ${v[bad]}`);
  if (!(v[11] > 0.5)) fail(id, `not sailing: ${v[11]} kn`);
  const r = Sim.rig(), k = Sim.sheets();
  if (!r || !r.main) fail(id, 'rig() has no main');
  if (!Sim.winches()) fail(id, 'winches() gave nothing');
  if (!k) fail(id, 'sheets() gave nothing');
  // and her spinnaker, if she carries one on a pole: set it on a run, and it must be set, held out to windward, and still sailing
  const H = Sim.headsails(), K = H.list.findIndex((h) => h.kind === 'symmetric');
  if (K >= 0) {
    Sim.start(id, 12, 150, 'bay'); Sim.setSail(K);
    for (let i = 0; i < 60 * 40; i++) v = Sim.step(1 / 60);
    const j = Sim.rig().jib;
    if (v.length < 44 || v[29] !== K || !j || !j.kite) fail(id, `the spinnaker isn't set: headsail ${v[29]}, kite ${j && j.kite}`);
    if (!Array.from(v).every(Number.isFinite) || !(Math.abs(v[40]) > 0.3) || !(v[11] > 1)) fail(id, `the spinnaker: held at ${v[40]}, ${v[11]} kn`);
    kites++;
  }
  Sim.stop();
}
// other boats, and a race begun among them (sim/fleet.js; fleet.check.js sails whole races)
{
  Sim.start('mono25', 12, 60, 'bay'); Sim.muster(3, true, ids);
  if (Sim.race('W1', 'short', 'one', 'P')) fail('racing', 'the race was refused');
  for (let i = 0; i < 600; i++) Sim.step(1 / 60);
  const list = Sim.others(), now = Sim.othersNow(), v = Sim.raceView(), S = Sim.raceStatus();
  if (list.length !== 3 || now.length !== 3 * 44 || !now.every(Number.isFinite)) fail('racing', `${list.length} other boats gave ${now.length} values`);
  if (!list.every((b, i) => ids.includes(b.boat) && Sim.otherRig(i).main)) fail('racing', 'an other boat has no rig');
  if (!v || v.length !== 49 || !v.every(Number.isFinite) || !S || S.order.length !== 4 || !Sim.heard().some((e) => e.sounds)) fail('racing', 'the committee is not there');
  Sim.stop();
}
// and a room to sail with other people in (sim/together.js; together.check.js puts two boats in one)
{
  Sim.start('mono25', 12, 60, 'bay');
  if (Sim.together('', [1, 2, 3, 4, 5, 6, 7, 8], { name: 'You' }, ids)) fail('together', 'no room was opened');
  const [n, kind, url] = Sim.roomOut()[0]; if (kind !== 'open' || !/^wss:.*\/relay\/[a-z2-9]{8}$/.test(url)) fail('together', `asked for ${kind} ${url}`);
  Sim.roomHear(n, 'open', ''); Sim.roomHear(n, 'text', `hi 1 ${Date.now()} 1 `);
  for (let i = 0; i < 120; i++) Sim.step(1 / 60);
  const S = Sim.roomStatus(), out = Sim.roomOut();
  if (!S || !S.host || S.state !== 'on' || !out.some((m) => m[1] === 'data' && m[2].length === 224) || !out.some((m) => m[1] === 'text' && /"k":"world"/.test(m[2]))) fail('together', `the room is ${JSON.stringify(S)}`);
  Sim.leaveRoom(); if (Sim.roomStatus() || Sim.isles().length !== 5) fail('together', 'the room is still there');
  Sim.stop();
}
print(`physics.js checked: ${ids.length} boats sail, ${kites} with their spinnakers`);
