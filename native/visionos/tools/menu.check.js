// A check of the menus on the bundled physics (sim/menu.js), run by tools/bundle.py after check.js: jsc physics.js menu.check.js.
// Every page has its rows, every button of every page can be pressed and leaves her afloat, and a few do what they say. It also
// sees that the rows the app leaves out are still in the web page's menus, so that one renamed there does not turn up here.
const fail = (what) => { throw new Error(`menus: ${what}`); };
const pages = Sim.menuPages().map((p) => p[0]), know = { boats: [{ id: 'mono25', name: 'A' }, { id: 'perfcat50', name: 'B' }], places: [{ id: 'helm', label: 'Helm' }, { id: 'bow', label: 'Bow' }], place: 'helm', heel: true, sound: true, readout: true, bar: false, sitting: false };
if (pages.length < 10) fail(`only ${pages.length} pages`);
const sail = (s) => { let v; for (let i = 0; i < 60 * s; i++) v = Sim.step(1 / 60); if (!v.every(Number.isFinite)) fail(`a value is not a number after ${last}`); return v; };
let last = '', pressed = 0;
const find = (page, text, label = '') => { const list = Sim.menuPage(page, know); for (let r = 0; r < list.length; r++) if (list[r][0].startsWith(label)) { const i = list[r][1].findIndex((b) => b[0].startsWith(text)); if (i >= 0) return { r, i, b: list[r][1][i] }; } return null; };
const press = (page, text, label) => { const f = find(page, text, label); if (!f) fail(`no "${text}" on the ${page} page`); last = `${page}: ${f.b[0]}`; pressed++; return Sim.menuPress(f.r, f.i, f.b[0]); };
const on = (page, text, label) => { const f = find(page, text, label); return !!f && f.b[1]; };

// every button there is, on three kinds of boat, on the open sea and among the islands
for (const [id, islands] of [['mono25', false], ['perfcat50', true], ['dinghy15', true]]) {
  if (!Sim.start(id, 12, 60, 'bay', { islands, tide: islands ? 3 : 0, tidal: islands })) fail(`${id} would not start`);
  Sim.menuPress(0, 0, 'nothing shown yet');
  for (const page of pages) {
    const list = Sim.menuPage(page, know); if (!list.length) fail(`${id}: the ${page} page is empty`);
    for (const [label, items] of list) if (typeof label !== 'string' || /undefined|NaN|null/.test(label) || items.some((b) => !b[0] || /undefined|NaN/.test(b[0]))) fail(`${id}: ${page} says "${label}" ${items.map((b) => b[0])}`);
    for (let r = 0; r < 40; r++) for (let i = 0; i < 40; i++) {
      const now = Sim.menuPage(page, know), b = now[r]?.[1][i]; if (!b) break; last = `${id}: ${page}: ${b[0]}`; pressed++;
      const asks = Sim.menuPress(r, i, b[0]); if (!asks.every((a) => ['stand', 'heel', 'sound', 'readout', 'bar', 'boat', 'load', 'others', 'mixed', 'muster', 'turn', 'step', 'sit'].includes(a[0]))) fail(`${last} asks for ${JSON.stringify(asks)}`); sail(0.2);
    }
    if (page === 'place') press('place', 'Drawn', 'Surroundings');      // the last of its buttons left a picture all round, which hides the land
  }
  sail(5); if (Sim.tackle()?.flat(2).some((n) => !Number.isFinite(n))) fail(`${id}: her lines are nowhere`); Sim.stop();
}

// what a few of them do
Sim.start('mono25', 12, 60, 'bay'); let v = sail(2);
press('sail', 'Pilot: course'); press('sail', '+10'); v = sail(20); if (Math.abs(((v[12] - Sim.menuNow().target + 540) % 360) - 180) > 6) fail(`steering ${Sim.menuNow().target}, she heads ${v[12]}`);
press('sail', 'I steer'); if (sail(0.1)[53] !== 1 || !on('sail', 'I steer')) fail('she is not yours to steer');
press('sail', 'Reach'); press('trim', 'Reef 1'); v = sail(15); if (!(v[32] < 0.95) || v[53] !== 0) fail(`with a reef in, ${v[32]} of the luff is set`);
press('weather', '20', 'Wind'); press('weather', 'Confused'); if (Math.round(Sim.menuNow().knots) !== 20 || Sim.menuNow().mix !== 'confused') fail('the weather did not change');
press('storm', 'Trysail'); v = sail(60); if (!(v[54] > 0.9) || !Sim.rig().trysail || !Sim.sheets().trysail) fail(`the trysail is ${v[54]} up`);
if (JSON.stringify(press('view', 'Heel with boat')) !== '[["heel",true]]' || JSON.stringify(press('view', 'Bow')) !== '[["stand","bow"]]') fail('what it asks of the app');
Sim.stop();
Sim.start('mono48', 12, 60, 'bay'); if (JSON.stringify(press('boat', 'Loaded')) !== '[["load",true]]') fail('loading her asks nothing of the app'); Sim.stop();
// poled out on a run
Sim.start('mono48', 12, 172, 'flat', { gust: 0 }); if (find('trim', 'Out', 'Whisker')) press('trim', 'Out', 'Whisker'); press('trim', 'Genoa'); sail(30); press('trim', 'Out', 'Whisker'); v = sail(40); if (!(v[56] > 0.9) || !(Math.hypot(v[60], v[62] - v[59]) > 1)) fail(`the whisker pole: ${v.slice(56)}`); Sim.stop();
// a picture all round: the land is not to be seen, nor to be run into; and the chart
Sim.start('mono48', 10, 60, 'sheltered', { islands: true });
// moving about: the web page's own buttons turn you, the app's step and seat you
if (JSON.stringify(press('view', 'Turn left')) !== '[["turn",-30]]' || JSON.stringify(press('view', 'Back', 'Move')) !== '[["step","b"]]' || JSON.stringify(press('view', 'Sit', 'Sit')) !== '[["sit",true]]') fail('turning, stepping and sitting ask the wrong thing of the app');
{
  const grid = () => Sim.chart(0, 0, 3000, 25), land = (g) => g.filter((h) => h > 0).length, drawn = grid();
  if (drawn.length !== 625 || !drawn.every(Number.isFinite) || land(drawn) < 5 || land(drawn) > 500) fail(`the chart has ${land(drawn)} of ${drawn.length} squares of land`);
  if (Sim.menuNow().around !== '') fail(`all round is ${Sim.menuNow().around}, before any picture was asked for`);
  press('place', 'Amalfi', 'Surroundings'); if (Sim.menuNow().around !== 'amalfi' || !on('place', 'Amalfi', 'Surroundings')) fail('the picture was not put up');
  if (land(grid()) || Math.max(...grid()) > -5) fail('land that a picture hides can still be run into');
  press('place', 'Drawn', 'Surroundings'); if (Sim.menuNow().around !== '' || land(grid()) !== land(drawn)) fail('the drawn land did not come back');
}
Sim.stop(); Sim.start('mono25', 12, 60, 'bay'); if (Sim.chart(0, 0, 3000, 25) !== null) fail('there is a chart of the open sea'); Sim.stop();
// the sky: the web page's own Sky page sets the clock and the weather overhead, and Sim.sky gives the light they make (menu.js lightOf)
{
  const DEG = Math.PI / 180, light = (dt = 1 / 60) => { const L = Sim.sky(dt); if (L.length !== 82 || !L.every(Number.isFinite)) fail(`the light after ${last} is ${L.length} numbers, some not numbers`); return L; }, up = (L, i) => Math.asin(L[i + 1]) / DEG;
  const unit = (L, i) => Math.abs(Math.hypot(L[i], L[i + 1], L[i + 2]) - 1) < 1e-6, wait = (s) => { let L; for (let i = 0; i < s * 10; i++) { sail(0.1); L = light(0.1); } return L; };
  const idle = light(); if (!(up(idle, 0) > 20) || idle[34] > 0.01) fail(`moored in the afternoon the sun is ${up(idle, 0)} degrees up, and the stars show ${idle[34]}`);
  const F = Sim.skyField(); if (F.pattern.length !== F.n * F.n * 4 || F.stars.length % 5 || F.stars.length < 2000 || !F.stars.every(Number.isFinite) || !(F.scale > 0)) fail('skyField() has no clouds or stars');
  Sim.start('mono25', 12, 60, 'bay'); sail(1); press('sky', 'Clear', 'Clouds'); let L = wait(20);
  if (!unit(L, 0) || !unit(L, 3) || !unit(L, 6)) fail('the sun, the moon or the light is not a direction');
  if (find('sky', 'Fog')) fail('the Sky page offers fog, which the app cannot draw');
  press('sky', 'Night'); L = light(); if (!(up(L, 0) < -12) || !(L[34] > 0.3) || L[9] > 0.25 || !(L[68] < 0.1)) fail(`at night the sun is ${up(L, 0)} degrees up, its light ${L[9]}, the stars ${L[34]}`);
  press('sky', 'Always full', 'Moon'); L = light(); if (!(up(L, 3) > 12) || !(L[9] > 0.001) || Math.abs(L[7] - Math.max(L[4], 0.05)) > 1e-6) fail(`a full moon at night is ${up(L, 3)} degrees up and lights her ${L[9]}`);
  press('sky', 'None', 'Moon'); L = light(); if (L[9] > 1e-6) fail('with no moon something still lights her at night');
  press('sky', 'Where it is', 'Moon'); press('sky', 'Dawn'); L = light(); if (Math.abs(up(L, 0) - 0.5) > 1 || !(L[0] > 0)) fail(`at dawn the sun is ${up(L, 0)} degrees up, in the ${L[0] > 0 ? 'east' : 'west'}`);
  press('sky', 'Dusk'); L = light(); if (Math.abs(up(L, 0) - 1.5) > 1 || !(L[0] < 0)) fail(`at dusk the sun is ${up(L, 0)} degrees up`);
  press('sky', 'Day'); L = light(); const fresh = L[67]; if (!(up(L, 0) > 30) || !(L[9] > 2) || !(L[71] > 0.6)) fail(`by day the sun is ${up(L, 0)} degrees up, its light ${L[9]}`);
  const t0 = Sim.menuNow().clock; press('sky', '+ 1 hour'); if (Math.abs(Sim.menuNow().clock - t0 - 3600) > 2) fail('an hour on is not an hour on');
  press('sky', '60 ×'); sail(10); if (Math.abs(Sim.menuNow().clock - t0 - 3600 - 600) > 30) fail(`ten seconds at sixty times the pace took the clock on ${Sim.menuNow().clock - t0 - 3600} s`); press('sky', 'Real pace');
  press('sky', 'Now'); if (Math.abs(Sim.menuNow().clock - Date.now() / 1000) > 5) fail('now is not now');
  press('sky', 'Day'); press('sky', 'Overcast'); L = wait(20); if (!(L[35] > 0.95) || !(L[9] < 1.2) || !(L[67] > fresh)) fail(`overcast, the cover is ${L[35]}, the sun's light ${L[9]}, and the light all round was made anew ${L[67] - fresh} times`);
  press('sky', 'Rain', 'Rain'); L = wait(15); if (!(L[65] > 3) || L[66] > 0.1) fail(`raining ${L[65]} mm an hour`);
  press('sky', 'Snow', 'Rain'); L = wait(15); if (!(L[66] > 1) || L[65] > 0.1) fail(`snowing ${L[66]}`);
  press('sky', 'None', 'Rain'); press('sky', 'Yes', 'Thunderstorm'); let flash = 0; for (let i = 0; i < 600; i++) { sail(0.1); flash = Math.max(flash, light(0.1)[56]); } if (!(flash > 0.1)) fail('a minute of thunderstorm without lightning');
  press('sky', 'No', 'Thunderstorm'); press('sky', 'Clear', 'Clouds'); press('sky', 'Night'); const night = Sim.menuNow().clock;
  // a picture all round has its own sun, and the clock and the sky are still yours when she is stopped and put to sea again
  press('sky', 'Amalfi', 'Surroundings'); L = light(); if (L[78] !== 1 || !(up(L, 0) > 5) || find('sky', 'Always full')) fail('a picture all round does not have its own sun'); press('sky', 'Drawn', 'Surroundings');
  Sim.stop(); L = light(1); if (!(up(L, 0) < -12)) fail('stopped, it is no longer night');
  Sim.start('mono25', 12, 60, 'bay'); sail(1); L = light(); if (!(up(L, 0) < -12) || Math.abs(Sim.menuNow().clock - night) > 30) fail('put to sea again, it is no longer night');
  press('sky', 'Day'); press('sky', 'Fair', 'Clouds'); Sim.stop();
}
// at anchor, and on a mooring, among the islands
Sim.start('mono48', 10, 60, 'sheltered', { islands: true, tide: 1 }); press('anchor', 'Take me there'); sail(3); if (!(Sim.tackle()?.[1].length > 2)) fail('there are no mooring balls to be seen');
press('anchor', 'Anchor here'); sail(100); let k = Sim.tackle(); if (!k?.[0].length || Sim.menuPage('anchor', know)[0][0].includes('She carries')) fail(`not anchored: ${Sim.menuPage('anchor', know)[0][0]}`); Sim.stop();
Sim.start('mono48', 10, 60, 'sheltered', { islands: true, tide: 1 }); press('anchor', 'Take me there'); sail(2); press('anchor', 'Pick one up'); for (let i = 0; i < 40 && !find('anchor', 'Let go of the mooring'); i++) sail(10); if (!find('anchor', 'Let go of the mooring') || !Sim.tackle()?.[0].length) fail('she did not pick up a mooring'); Sim.stop();
// racing: the page's own button lays the course
Sim.start('mono25', 12, 60, 'bay'); press('race', '1 minute'); press('race', 'Race'); sail(1); if (!Sim.raceStatus() || Sim.raceStatus().over) fail('no race'); press('race', 'Take it away'); if (Sim.raceStatus()) fail('the race is still on'); Sim.stop();

// what is left out is there to leave out
{
  const m = (p) => __m[p], S = m('src/sail/specs.js'), id = 'mono25', boat = new (m('src/sail/boat.js').Boat)(id, S.fitted(id, {})), crew = new (m('src/sail/crew.js').Crew)(boat), wx = new (m('src/sail/weather.js').Weather)({ tws: 6 });
  const fleet = new (m('native/visionos/sim/fleet.js').Fleet)(boat, crew, wx), M = m('native/visionos/sim/menu.js'), menu = new M.Menu(boat, crew, wx, fleet), all = (page) => m('src/sail/controls.js').rows(page, menu.app); boat.reset({});
  for (const [page, text] of M.NOT_HERE.rows) if (page !== 'race' && !all(page).some((r) => (r.label || '').startsWith(text))) fail(`the web page's ${page} page has no row "${text}" now: look at NOT_HERE in sim/menu.js`);
  for (const [page, text] of M.NOT_HERE.items) if (!all(page).some((r) => r.items.some((i) => i.text.startsWith(text)))) fail(`the web page's ${page} page has no button "${text}" now: look at NOT_HERE in sim/menu.js`);
  // and pages new to the web page are to be thought about here
  const known = ['sail', 'trim', 'shape', 'anchor', 'storm', 'race', 'weather', 'life', 'hazards', 'sky', 'lights', 'place', 'together', 'boat', 'crew', 'look', 'view', 'report'], fresh = m('src/sail/controls.js').PAGES.filter((p) => !known.includes(p[0])); if (fresh.length) fail(`the web page has a new page, ${fresh}: put it in HERE in sim/menu.js if the app can show it, and in this list`);
}
print(`menus checked: ${pages.length} pages, ${pressed} buttons pressed`);
