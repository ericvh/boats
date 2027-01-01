// A quick check of the bundled physics, run by tools/bundle.py after it writes BoatWalk/Boats/physics.js
// (jsc physics.js check.js): every boat puts to sea, sails two seconds, and gives the app what it asks for.
// Any failure throws, so the bundler, and the Xcode build that runs it, stops.
const fail = (id, what) => { throw new Error(`${id}: ${what}`); };
const ids = Sim.ids();
let kites = 0, boards = 0, loads = 0;
if (ids.length === 0) fail('Sim', 'no boats');
if (Sim.groups().flatMap(([, , list]) => list).sort().join() !== [...ids].sort().join()) fail('groups', 'some boat is in none, or in two');
for (const id of ids) {
  if (!Sim.start(id, 14, 60, 'bay')) fail(id, 'start() refused her');
  let v;
  for (let i = 0; i < 120; i++) v = Sim.step(i % 40 ? 1 / 60 : 0);      // and a frame of no length now and then
  if (!v || v.length < 32) fail(id, `step() gave ${v ? v.length : 'nothing'}, wanted 32 values`);
  const bad = Array.from(v).findIndex((x) => !Number.isFinite(x));
  if (bad >= 0) fail(id, `step() value ${bad} is ${v[bad]}`);
  if (!(v[11] > 0.5)) fail(id, `not sailing: ${v[11]} kn`);
  const W = Sim.wakesNear(v[0], v[2], 90), A0 = Sim.wakeArrays();
  if (W[2] !== W[1] || W[1] < 2 || W[3] < 1 || !A0.table.some((x) => x !== 0) || !A0.table.every(Number.isFinite) || !A0.past.every(Number.isFinite)) fail(id, `no wake: ${W}`);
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
  // the panel's other settings: a westerly with a current under her, the engines, the boards, and loaded for a passage
  const A = Sim.about(id), run = (n) => { for (let i = 0; i < 60 * n; i++) v = Sim.step(1 / 60); };
  if (!A || A.figures.length < 6 || !A.polars || A.polars.sail.some((r) => r.some((n) => !n))) fail(id, 'about() has no figures or polars');
  if (!Sim.start(id, 12, 90, 'flat', { from: 270, gust: 0, kn: 2, to: 0 })) fail(id, 'start() refused a westerly');
  run(20);
  const off = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  if (off(v[12], 180) > 25 || !(Math.abs(v[15]) > 65)) fail(id, `beam on to a westerly she heads ${v[12]}, ${v[15]} off the wind`);
  if (Math.abs(v[50] + 20 * 2 * 0.514444) > 0.1 || !(v[51] < v[11] - 1)) fail(id, `a foul current of 2 kn: carried ${v[50]} m, ${v[11]} kn in the water, ${v[51]} over the ground`);
  Sim.windFrom(300); Sim.current(0, 0); Sim.gusts(0.5); run(40);
  if (off(v[12], 210) > 25) fail(id, `the wind has gone round to 300 and she heads ${v[12]}`);
  const G = Sim.gear();
  if (G.engines) { Sim.throttle(-0.5); run(1); if (v[48] !== -0.5) fail(id, `half astern gave ${v[48]}`); Sim.throttle(0); }
  if (G.boards) { Sim.board(G.boards.two ? 0 : null, 0); run(25); if (v[44] > 0.01 || (G.boards.two && v[45] < 0.99)) fail(id, `the boards are at ${v[44]} and ${v[45]}`); boards++; }
  if (A.loads) {
    const L = Sim.about(id, true);
    if (!(L.sink > 0) || !L.polars || L.polars.speed === A.polars.speed) fail(id, 'loaded, she is as light as before');
    if (!Sim.start(id, 14, 60, 'bay', { loaded: true })) fail(id, 'start() refused her loaded');
    run(5); if (!(v[11] > 0.5) || !v.every(Number.isFinite)) fail(id, `loaded, she is not sailing: ${v[11]} kn`);
    loads++;
  }
  Sim.stop();
}
// other boats, and a race begun among them (sim/fleet.js; fleet.check.js sails whole races)
{
  Sim.start('mono25', 12, 60, 'bay'); Sim.muster(3, true, ids);
  if (Sim.race('W1', 'short', 'one', 'P')) fail('racing', 'the race was refused');
  for (let i = 0; i < 600; i++) Sim.step(1 / 60);
  const list = Sim.others(), now = Sim.othersNow(), v = Sim.raceView(), S = Sim.raceStatus();
  if (list.length !== 3 || now.length !== 3 * 63 || !now.every(Number.isFinite)) fail('racing', `${list.length} other boats gave ${now.length} values`);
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
{ // the gusts drawn on the water (Gusts.swift's sum, from puffs) are the gusts the sails feel
  Sim.start(ids[0], 14, 60, 'bay', { from: 200, gust: 1.1 });
  let v; for (let i = 0; i < 300; i++) v = Sim.step(1 / 60);
  const cx = v[0] + 37, cz = v[2] - 12, G = Sim.puffs(cx, cz, 560);
  if (!G || G[0] !== 1.1 || !(G[5] > 3) || !G.slice(0, 6 + 5 * G[5]).every(Number.isFinite) || Math.abs(Math.hypot(G[2], G[3]) - 1) > 1e-9) fail('gusts', `puffs() gave ${G && G.slice(0, 6)}`);
  let most = 0;
  for (const [px, pz] of [[0, 0], [211, -340], [-355, 90], [30, 359], [-302, -288], [120, 60], [-80, 200], [400, 10], [-33, -150], [260, 270], [15, -420], [-190, -40]]) {
    let g = -G[1], ox = 0, oz = 0;      // as the kernel adds them
    for (let i = 6; i < 6 + 5 * G[5]; i += 5) {
      const dx = px - G[i], dz = pz - G[i + 1], a = G[i + 2], s2 = (dx * dx + dz * dz) / (a * a); if (s2 >= 1) continue;
      const th = s2 > 1e-8 ? Math.atan2(dx, dz) : 0, k = (1 - s2) * (1 - s2) * G[i + 3] * (1 + Math.sqrt(s2) * (0.45 * Math.sin(5 * th + G[i + 4]) + 0.3 * Math.sin(9 * th + 1.7 * G[i + 4])));
      g += k; ox += dx * k * G[4] / a; oz += dz * k * G[4] / a;
    }
    const drawn = Math.hypot(G[2] * (1 + g) + ox, G[3] * (1 + g) + oz) - 1, felt = Sim.gustAt(cx + px, cz + pz);
    if (!(Math.abs(drawn - felt) < 1e-6)) fail('gusts', `${px}, ${pz} from her the water shows a gust of ${drawn} and the wind has one of ${felt}`);
    most = Math.max(most, Math.abs(felt));
  }
  if (!(most > 0.05)) fail('gusts', `no gusts in a squally wind: ${most}`);
  Sim.gusts(0); if (Sim.puffs(cx, cz)[0] !== 0 || Sim.puffs(cx, cz)[5] !== 0) fail('gusts', 'still gusty with the gusts turned off');
  Sim.stop(); if (Sim.puffs(0, 0) !== null) fail('gusts', 'gusts with no boat on the water');
}
{ // spray in a gale and a steep sea, and none on flat water
  const most = () => { let m = 0; for (let i = 0; i < 60 * 40; i++) { Sim.step(1 / 60); const s = Sim.spray(); if (s.length % 4 || !s.length) fail('spray', `gave ${s.length} numbers`); for (let k = 3; k < s.length; k += 4) m = Math.max(m, s[k]); } return m; };
  Sim.start(ids[0], 32, 50, 'open'); const rough = most(); Sim.stop(); Sim.start(ids[0], 8, 60, 'flat'); const calm = most(); Sim.stop();
  if (!(rough > 0.08) || calm > 0.08) fail('spray', `${rough.toFixed(2)} in a gale, ${calm.toFixed(2)} on flat water`);
}
{ // a boat of your own sails as the one she is made from
  if (Sim.own('mycheck', 'no-such-boat')) fail('own', 'a boat made from nothing sails');
  if (!Sim.own('mycheck', ids[0]) || !Sim.start('mycheck', 14, 60, 'bay')) fail('own', 'a boat of your own does not sail');
  let v; for (let i = 0; i < 600; i++) v = Sim.step(1 / 60); if (!(v[11] > 0.5)) fail('own', `not sailing: ${v[11]} kn`);
  Sim.stop();
}
print(`physics.js checked: ${ids.length} boats sail, ${kites} with their spinnakers, ${boards} with boards to raise, ${loads} loaded for a passage`);
