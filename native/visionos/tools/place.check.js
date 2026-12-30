// A check of real places on the bundled physics (sim/place.js), run by tools/bundle.py after the menus: jsc physics.js standin.js place.check.js.
// The map and weather services are not asked: tools/standin.js answers as they would, with a world of its own (bands of land and
// sea), and this plays Swift's part, fetching what the simulator asks for and handing it back. It sees that a place is fetched,
// made and sailed in; that its chart, tide, weather, moorings and the land to draw are right for that world; and that leaving it
// puts things back.
{
  const fail = (what) => { throw new Error(`places: ${what}`); };
  const know = { boats: [{ id: 'mono25', name: 'A' }], places: [{ id: 'helm', label: 'Helm' }], place: 'helm' };
  const find = (page, text, label = '') => { const list = Sim.menuPage(page, know); for (let r = 0; r < list.length; r++) if (list[r][0].startsWith(label)) { const i = list[r][1].findIndex((b) => b[0].startsWith(text)); if (i >= 0) return { r, i, b: list[r][1][i] }; } return null; };
  const press = (page, text, label) => { const f = find(page, text, label); if (!f) fail(`no "${text}" on the ${page} page`); return Sim.menuPress(f.r, f.i, f.b[0]); };
  const row = (page, label) => Sim.menuPage(page, know).find((r) => r[0].startsWith(label));
  const sail = (s) => { let v; for (let i = 0; i < 60 * s; i++) { serve(1 / 60); v = Sim.step(1 / 60); } if (!v.every(Number.isFinite)) fail('a value is not a number'); return v; };
  let down = false, fetches = 0;
  // what the simulator does on an answer waits its turn, as promises do: in the app that turn comes when Swift's call returns; here it has to be given
  const turn = globalThis.drainMicrotasks || fail('this engine has no drainMicrotasks() to let promises run');
  /** A frame of Swift's: fetch what is asked for. */
  const serve = (dt) => { for (const [id, url, kind] of Sim.netNow(dt)) { fetches++; const a = down ? { status: 0 } : StandIn.answer(url); if (a.status === 200 && a.kind !== kind) fail(`${url} was asked for as ${kind}`); Sim.netGot(id, a.status, a.body ?? null, a.n || 0); turn(); } turn(); };
  /** Until the place is there (or the simulator has said why not). */
  const arrive = (name) => { for (let i = 0; i < 60000; i++) { serve(1 / 60); Sim.step(1 / 60); if (Sim.land()?.name === name && !Sim.heard().some((e) => /Fetching|Drawing/.test(e.text || ''))) return true; } return false; };
  const said = () => Sim.heard().map((e) => e.text || '').join(' | ');

  // without Swift to fetch for it, the app offers no real places
  Sim.start('mono25', 12, 60, 'bay'); if (find('place', 'Sydney')) fail('real places are offered with nothing to fetch them');
  Sim.online(true); if (!find('place', 'Sydney') || !find('place', 'Lake Travis') || find('place', 'Made-up islands', 'Sail somewhere')) fail('the Place page has not the web page\'s places');
  if (Sim.land() || Sim.landPiece(0, 0, true)) fail('there is land before any place');

  // the services do not answer: she stays where she is, and is told
  down = true; press('place', 'Sydney'); for (let i = 0; i < 600; i++) { serve(1 / 60); Sim.step(1 / 60); } if (Sim.land() || !/could not be fetched/.test(said())) fail('a place came of no answer');
  down = false;

  // Sydney, as the stand-in has it
  press('place', 'Sydney'); if (!arrive('Sydney')) fail(`Sydney did not come: ${said()}`);
  const A = StandIn.asked; if (!(A.coast >= 9 && A.bed >= 1 && A.heights >= 4 && A.photo >= 16 && A.weather >= 2)) fail(`asked for ${JSON.stringify(A)}`);
  let v = sail(1), now = Sim.menuNow(), L = Sim.land();
  if (Math.abs(now.knots - StandIn.wind.kn) > 0.01 || now.from !== StandIn.wind.from || !now.shore || now.islands) fail(`the weather there is ${now.knots} kn from ${now.from}`);
  if (!(Math.abs(L.level) <= 0.81) || L.level === 0 || L.half !== 13000 || now.tide !== 0 || !now.tidal) fail(`the tide stands at ${L.level}`);
  if (!row('place', 'Sailing at Sydney') || !find('place', 'Chart round the boat') || !row('place', 'Coast © OpenStreetMap') || !find('place', 'Take me to the moorings') || on('The open sea') || on('Made-up islands')) fail('the Place page does not say where she is');
  function on(text) { return find('place', text)?.b[1]; }
  // the chart: water under her, deep enough and clear of the land; land and sea both, in bands across it
  const here = Sim.chart(v[0], v[2], 300, 5); if (!here.every((h) => h < -2.5)) fail(`she is put in ${-Math.max(...here)} m of water`);
  const wide = Sim.chart(0, 0, 12000, 49), dry = wide.filter((h) => h > 0).length; if (dry < 200 || dry > 2200 || !wide.every(Number.isFinite)) fail(`${dry} of ${wide.length} squares of the chart are land`);
  for (let j = 0; j < 49; j++) { const r = wide.slice(j * 49, j * 49 + 49).filter((h) => h > 0).length; if (r > 4 && r < 40) fail(`row ${j} of the chart has ${r} squares of land: the bands do not run across it`); }
  if (!(Math.max(...wide) > 200 && Math.max(...wide) < 700) || !(Math.min(...wide) < -40 && Math.min(...wide) > -80)) fail(`the chart runs from ${Math.min(...wide)} to ${Math.max(...wide)} m`);
  // the land to draw: every piece once, the near ones fine, those all at sea not at all
  let pieces = 0, gone = 0, points = 0, fine = 0;
  for (let p = Sim.landPiece(v[0], v[2], true); p; p = Sim.landPiece(v[0], v[2], false)) {
    if (++pieces > 64) fail('more pieces of land than there are'); if (p.gone) { gone++; continue; }
    const n = p.pos.length / 3; points += n; if (p.step === 1) fine++;
    if (!(p.pos instanceof Float32Array && p.idx instanceof Uint32Array) || p.nor.length !== n * 3 || p.uv.length !== n * 2 || !p.idx.length || p.idx.length % 3) fail(`piece ${p.key} is misshapen`);
    let top = 0; for (const i of p.idx) top = Math.max(top, i); if (top >= n) fail(`piece ${p.key} names a point it has not`);
    for (const x of p.pos) if (!Number.isFinite(x) || Math.abs(x) > 13100) fail(`piece ${p.key} has a point at ${x}`); for (const x of p.uv) if (!(x >= 0 && x <= 1.001)) fail(`piece ${p.key} has a picture's corner at ${x}`);
  }
  if (pieces !== 64 || !gone || gone > 50 || !fine || points < 20000) fail(`${pieces} pieces of land, ${gone} of them all sea, ${fine} fine, ${points} points`);
  if (Sim.landPiece(v[0], v[2], false)) fail('a piece of land is drawn twice');
  // what stands there: the web page's landmarks of Sydney, as one mesh with a palette of colours, and lamps; the bridge's room; shown or not
  let stands = 0;
  {
    const M = Sim.landmarks(), n = M ? M.pos.length / 3 : 0, R = row('place', 'Landmarks:'); stands = n;
    if (!(L.marks > 0) || !M || n < 30000 || n % 3 || M.nor.length !== n * 3 || M.uv.length !== n * 2 || !(M.pos instanceof Float32Array)) fail(`${n} corners of landmarks at Sydney`);
    const colours = M.palette.length / 3; if (!(M.palette instanceof Uint8Array) || colours < 8 || colours > 400 || M.lamps.length < 16 || M.lamps.length % 8 || !M.lamps.every(Number.isFinite)) fail(`${colours} colours and ${M.lamps.length / 8} lamps`);
    for (let i = 0; i < n; i++) { const u = M.uv[i * 2] * colours - 0.5; if (Math.abs(u - Math.round(u)) > 0.01 || u < -0.01 || u > colours - 0.99) fail(`a corner's colour is at ${M.uv[i * 2]}`); if (!Number.isFinite(M.pos[i * 3 + 1]) || Math.abs(M.pos[i * 3]) > 13100 || Math.abs(M.pos[i * 3 + 2]) > 13100) fail('a landmark is off the chart'); }
    if (!M.lamps.some((v, i) => i % 8 === 6 && v > 0)) fail('no lighthouse flashes');
    if (!R || !R[0].includes('Sydney Opera House') || !R[0].includes('Least room under a bridge')) fail(`the Place page says "${R?.[0]}" of the landmarks`);
    const marks = __m['native/visionos/sim/landmarks.js'].marks, deck = marks.ground.decks.find((d) => d[7] === 'Sydney Harbour Bridge'), told = [];
    const under = (head) => { told.length = 0; const boat = { p: [(deck[0] + deck[2]) / 2, 0, (deck[1] + deck[3]) / 2], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], spec: { main: { head: [head, 4] } }, damage: { on: false, mast: null } }; marks.overhead({ boat, say: (t) => told.push(t) }, 1, 0); marks.overhead({ boat: { ...boat, p: [0, 0, 0] }, say() {} }, 1, 0); return told.join(' '); };
    if (!deck || !/Under the Sydney Harbour Bridge: \d\d m of room/.test(under(12)) || !/would have come down/.test(under(60))) fail(`under the bridge: ${under(12)} / ${under(60)}`);
    press('place', 'Not shown', 'Landmarks'); sail(1); if (Sim.land().marks !== 0 || Sim.landmarks() || !row('place', 'Landmarks: off')) fail('the landmarks are still there');
    press('place', 'Shown', 'Landmarks'); sail(1); if (!(Sim.land().marks > L.marks) || !Sim.landmarks()) fail('the landmarks did not come back');
  }
  // sailing there: afloat, the weather's own waves, and moorings
  v = sail(20); if (!(v[11] > 2)) fail(`she makes ${v[11]} knots there`);
  press('place', 'Take me to the moorings'); v = sail(3); if (!(Sim.tackle()?.[1].length > 2)) fail(`no mooring balls there: ${said()}`);
  // the weather: live as she arrives; hers to set; and live again when she asks
  if (!row('place', 'Live at') || !row('weather', 'Live at')) fail('the pages do not say the weather is live');
  press('place', 'I set it'); press('weather', '20', 'Wind'); if (Math.round(Sim.menuNow().knots) !== 20 || row('weather', 'Live at')) fail('the wind is not hers to set there');
  { const had = A.weather; press('place', 'Live weather'); sail(1); if (!(A.weather > had) || Math.abs(Sim.menuNow().knots - StandIn.wind.kn) > 0.01 || !row('place', 'Live at')) fail('the live weather did not come back'); }
  // the sky there is as reported too, at the real time, until she sets it herself; and the weather is live again for what follows
  if (!row('sky', 'Clouds, as reported') || Math.abs(Sim.menuNow().clock - Date.now() / 1000) > 120 || Sim.sky(0.1).length !== 82) fail('the sky there is not the reported one at the real time');
  press('sky', 'Overcast'); if (row('sky', 'Clouds, as reported') || row('place', 'Live at')) fail('the sky is not hers to set there'); press('place', 'Live weather'); sail(1); if (!row('sky', 'Clouds, as reported')) fail('the live sky did not come back');
  // another boat, there still; the chart round the boat; and away again
  Sim.stop(); Sim.start('perfcat50', 12, 60, 'bay'); v = sail(1); if (Sim.land()?.name !== 'Sydney' || !Sim.menuNow().shore || !Sim.chart(v[0], v[2], 300, 5).every((h) => h < -2)) fail('another boat is not put in the same place');
  const before = fetches; press('place', 'Chart round the boat'); if (!arrive('Sydney') || fetches === before) fail(`no chart round the boat: ${said()}`); sail(2);
  press('place', 'The open sea'); v = sail(1); if (Sim.landmarks() || row('place', 'Landmarks')) fail('landmarks on the open sea'); if (Sim.land() || Sim.menuNow().shore || Sim.chart(0, 0, 3000, 5) !== null || Math.hypot(v[0], v[2]) > 100) fail('she has not left the place');
  press('place', 'Lake Travis'); if (!arrive('Lake Travis')) fail(`Lake Travis did not come: ${said()}`); sail(2);
  press('place', 'Made-up islands'); sail(1); now = Sim.menuNow(); if (Sim.land() || !now.islands || !now.shore || now.tidal) fail('the made-up islands are not back');
  Sim.stop(); Sim.online(false);
  print(`places checked: ${fetches} things fetched from the stand-in, ${pieces} pieces of land (${points} points), ${stands / 3} triangles of landmarks`);
}
