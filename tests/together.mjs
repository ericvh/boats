// A whole race between browsers, over a relay: node tests/together.mjs [--page url] [--relay ws://...] [--backup ws://...] [--boats n] [--shot file.png] [--quick] [--committee] [--stars]
// It opens a room as a sailor would, joins it from the invitation, sails everyone round the course to the finish, breaks one
// boat's line on the way, and checks that all of them agree on how it came out. About ten minutes: a race takes as long as it takes.
//
// --committee: one more comes, is the race committee, and lays a course of their own and starts it from the committee's screen.
//
// --stars: with bonus stars on the course (src/sail/stars.js). Each boat goes for one on her first leg and sends what is in it at once.
//
// --backup: the relay does not answer and the room goes to a NATS server at this address, as it would to the public one
// (src/sail/nats.js): `nats-server -c tests/nats.conf` gives ws://localhost:4223.
//
// It needs Playwright and its Chromium. By default it opens the working copy, which serve.py must be serving at :8790 (and is the
// relay for). --relay: another one, such as `npx wrangler dev` in relay/ (ws://localhost:8787). --page
// https://ericvh.github.io/boats/sail.html tries the published site and the relay it uses. --quick: only the meeting, not the race; half a minute. .github/workflows/relay.yml does both.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? or : process.argv[i + 1]; };
const page = arg('page', 'http://localhost:8790/sail.html'), backup = arg('backup', ''), relay = arg('relay', backup ? 'ws://localhost:8799' : ''), n = Math.min(4, Math.max(2, +arg('boats', 2))), shot = arg('shot', ''), quick = process.argv.includes('--quick'), committee = process.argv.includes('--committee'), stars = process.argv.includes('--stars'); let rc = null;
const NAMES = ['Ann', 'Bea', 'Cat', 'Dee', 'Eve'], KINDS = ['mono25', 'mono25', 'mono26', 'perfcat46'], LONGEST = 20 * 60;      // seconds before giving the race up
const T0 = Date.now(), secs = () => (Date.now() - T0) / 1000, log = (...a) => console.log(secs().toFixed(0).padStart(4), ...a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0; const ok = (what, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };

const PILOT = (stars) => {      // the simple helmsman of race.check.js, at the wheel of the page's own boat
  const DEG = Math.PI / 180, wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180; let plan = '', leg = -2, via = [], calm = 0, held = 0, last = performance.now(), n = 0; window.said = []; window.sent = [];
  let note = ''; setInterval(() => { const t = document.getElementById('note').textContent; if (t && t !== note) said.push(`${Math.round(sim.race.t)} ${t}`); note = t; }, 100);
  setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000; last = now; const b = sim.boat, R = sim.race, C = R.course; if (!R.on || R.over || !C) return; if (R.n !== n) { n = R.n; plan = ''; leg = -2; }
    const { up, down } = sim.best(), at = (u, r) => [C.mid[0] + C.up[0] * u + C.right[0] * r, C.mid[1] + C.up[1] * u + C.right[1] * r], L = b.spec.lwl, off = Math.max(22, L * 2), lane = (sim.net.id - 1) * 22;
    if (sim.stars?.has && sim.stars.next) { sent.push(sim.stars.has.kind); sim.stars.send(); }
    if (R.next !== leg) { leg = R.next; if (leg < 0) via = [at(-90, 30 - lane * 3)];      /* each waits for the start well clear of the next: they circle there, and keep no lookout while they do */ else if (leg < C.legs.length) { const M = C.path[leg + 1], A = C.path[leg], B = C.path[leg + 2], nn = (p) => { const l = Math.hypot(p[0] - M[0], p[1] - M[1]); return [(p[0] - M[0]) / l, (p[1] - M[1]) / l]; }, x = nn(A), y = nn(B), l = Math.hypot(x[0] + y[0], x[1] + y[1]) || 1, d = [-(x[0] + y[0]) / l, -(x[1] + y[1]) / l], r = [-d[1], d[0]], q = (p, s) => [M[0] + d[0] * p * off + r[0] * s * off, M[1] + d[1] * p * off + r[1] * s * off]; via = [q(0.1, 1), q(1, 0.3), q(0.6, -1)]; if (stars && !leg) { const s = sim.stars.at(sim.net.id % sim.stars.spots.length); via.unshift(s); } } else via = [at(45, -lane), at(-60, -lane)]; }
    const turnAt = R.started ? Math.max(14, L) : 20; while (via.length > 1 && Math.hypot(via[0][0] - b.p[0], via[0][1] - b.p[2]) < turnAt) via.shift();
    const here = [b.p[0] - C.mid[0], b.p[2] - C.mid[1]], u = here[0] * C.up[0] + here[1] * C.up[1], r = here[0] * C.right[0] + here[1] * C.right[1], sd = Math.sign(r) || 1, away = C.half + 60;
    if (!R.started && R.t > 0 && u > 0 && plan !== 'back') { plan = 'back'; via = [at(u + 10, sd * away), at(-60, sd * away), at(-70, 0)]; } else if (!R.started && plan === 'back' && via.length === 1 && u < -35 && Math.abs(r) < C.half) { plan = ''; via = [at(40, 0)]; } else if (!R.started && R.t > -8 + (sim.net.id - 1) * 6 && plan !== 'back') via = [at(40, -lane / 2)];
    if (R.started && leg === C.legs.length && u < -L && !R.penalty && via.length === 1) via = [at(u - 5, sd * away), at(60, sd * away), at(60, 0), at(-60, 0)];
    if (R.penalty) return void (b.c.helm = 'heading', b.c.target = (b.heading + R.penalty.way * 60 + (R.penalty.way ? 0 : 60) + 360) % 360);
    const T = via[0], brg = Math.atan2(T[0] - b.p[0], -(T[1] - b.p[2])) / DEG, w = wrap(b.out.twd - brg), tack = Math.sign(b.out.twa) || 1; calm -= dt;
    const beatTo = (ang, sign) => { if (b.c.helm !== 'wind' || Math.sign(b.c.target) !== sign || Math.abs(Math.abs(b.c.target) - ang) > 2) { b.c.helm = 'wind'; b.c.target = sign * ang; b.auto.i = 0; } };
    const wd = b.out.twd * DEG, near = sim.others.seen().some((o) => Math.hypot(o.x - b.p[0], o.z - b.p[2]) < 32 && (o.x - b.p[0]) * Math.sin(wd) - (o.z - b.p[2]) * Math.cos(wd) > 0); held = near ? held + dt : 0; const room = !near || held > 20;      // she looks before she tacks: not into a boat close to windward of her (rule 13), though she will not wait for ever. The windward one of two is always free to go
    if (Math.abs(w) < up) { if (calm <= 0 && Math.sign(w) !== tack && Math.abs(w) > up - 12 && room) { beatTo(up, -tack); calm = 14; } else if (calm <= 0 || b.c.helm !== 'wind') beatTo(up, calm > 0 ? Math.sign(b.c.target) || tack : tack); }
    else if (Math.abs(w) > down) { if (calm <= 0 && Math.sign(w) !== tack && Math.abs(w) < down + 12) { beatTo(down, -tack); calm = 14; } else if (calm <= 0 || b.c.helm !== 'wind') beatTo(down, calm > 0 ? Math.sign(b.c.target) || tack : tack); }
    else { b.c.helm = 'heading'; b.c.target = (brg + 360) % 360; }
  }, 400);
};

const pages = [], browsers = [], errors = [];
async function open(i, url) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); browsers.push(b);      // a browser each, not a tab: a tab out of sight stops drawing
  const c = await b.newContext({ viewport: { width: 320, height: 200 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); pages.push(p);
  p.on('pageerror', (e) => { errors.push(`${NAMES[i]}: ${e.message}`); log(NAMES[i], 'error', e.stack); });
  await p.goto(url); await p.waitForFunction(() => window.sim?.ready, null, { timeout: 120e3 });
  await p.evaluate(() => { const R = sim.renderer, draw = R.render.bind(R); let k = 0; R.render = (...a) => { if (k++ % 20 === 0) draw(...a); }; });      // with no graphics card, drawing every frame would hold the boat's own clock back (app.js takes at most 0.1 s a frame)
  return p;
}
// raceStars only with --stars: on a pull request this also tries the published site, which may not have that setting yet (it throws on one it does not know)
const name = (p, i) => p.evaluate(async (who) => { (await import(new URL('src/settings.js', location.href).href)).changeSettings({ sailor: who.name, raceCard: 'W1', raceBeat: 'short', raceStart: 'one', racePrep: 'P', raceAllow: ['steer', 'trim'], ...(who.stars && { raceStars: true }) }); }, { name: NAMES[i], stars });
/** How fast the boat's own time runs beside the clock on the wall: 1, or less if this computer cannot keep up. */
const pace = async () => { const a = await each(() => [sim.wx.t, performance.now()]); await wait(5000); return (await each(() => [sim.wx.t, performance.now()])).map((b, i) => (b[0] - a[i][0]) / ((b[1] - a[i][1]) / 1000)); };
const each = (f, x) => Promise.all(pages.map((p) => p.evaluate(f, x)));
const table = () => sim.standings().map((r) => ({ who: r.me ? '' : r.name, place: r.place, time: r.time, code: r.code, text: r.text }));

try {
  const extra = (url) => { const u = new URL(url); u.searchParams.set('light', ''); if (relay) u.searchParams.set('relay', relay); if (backup) u.searchParams.set('backup', backup); return u.href; };
  const host = await open(0, extra(`${page}?boat=${KINDS[0]}`)); await name(host, 0);
  if (!await host.evaluate(() => sim.together.can)) throw new Error('this page has no relay: RELAY in src/sail/net.js is empty');
  await host.evaluate(() => sim.together.start()); await host.waitForFunction(() => sim.net.id === 1, null, { timeout: 30e3 });
  if (backup) { ok('the relay does not answer, so the room is on the other server, and she is told', await host.evaluate(() => sim.net.via === 'backup' && /^b-/.test(sim.net.room) && /backup server/.test(document.getElementById('note').textContent)), await host.evaluate(() => `${sim.net.room}: ${document.getElementById('note').textContent}`)); await host.evaluate(() => sim.together.invite()); }
  let link = ''; for (let k = 0; k < 20 && !(link.includes('with=') && (!backup || link.includes('with=b-'))); k++) { await wait(250); link = await host.evaluate(() => navigator.clipboard.readText()); }
  ok('a room, and an invitation to it', link.includes(`with=${await host.evaluate(() => sim.net.room)}`), link);
  for (let i = 1; i < n; i++) { const u = new URL(extra(link)); u.searchParams.set('boat', KINDS[i]); await name(await open(i, u.href), i); }
  if (committee) {
    const u = new URL(extra(link)); u.searchParams.set('boat', KINDS[0]); rc = await open(4, u.href); pages.pop(); await rc.setViewportSize({ width: 1280, height: 800 }); await rc.evaluate(async (stars) => { (await import(new URL('src/settings.js', location.href).href)).changeSettings({ sailor: 'Eve', raceCard: 'W1', raceBeat: 'short', raceStart: 'one', racePrep: 'P', raceAllow: ['steer', 'trim'], ...(stars && { raceStars: true }) }); }, stars);
    await rc.evaluate(() => sim.office.take()); ok('someone else is the committee', await rc.waitForFunction(() => sim.office.me && !document.getElementById('office').hidden, null, { timeout: 30e3 }).then(() => true, () => false) && (await each(() => sim.office.id)).every((id) => id === n + 1));
  }
  for (const p of pages) await p.waitForFunction((n) => sim.others.seen().length === n - 1, n, { timeout: 90e3 });
  ok('everyone sees everyone', true, `${await host.evaluate(() => sim.net.relay)}: ` + (await each(() => `${sim.others.seen().map((o) => `${o.name} ${o.far.toFixed(0)} m`)}, ${sim.net.lag.toFixed(0)} ms to the relay and back, ${sim.fps().toFixed(0)} frames a second`)).join('; '));

  log(`the boats' time runs at ${(await pace()).map((v) => v.toFixed(2)).join(', ')} of real time`);
  if (quick) { await pages[1].evaluate(() => (sim.net.ws.ws || sim.net.ws).close()); await wait(2000); ok('a broken line mends', await pages[1].waitForFunction((n) => sim.net.state === 'on' && sim.others.seen().length === n - 1, n, { timeout: 40e3 }).then(() => true, () => false)); } else {
  await each(PILOT, stars);
  if (rc) {
    const press = (text) => rc.evaluate((t) => { const b = [...document.querySelectorAll('#office button')].find((q) => q.textContent === t); if (!b || b.disabled) throw new Error(`no ${t} button`); b.click(); }, text);
    await press('My own'); await press('Lay the course'); for (const p of pages) await p.waitForFunction(() => sim.race.on && sim.race.postponed, null, { timeout: 15e3 });
    ok('the fleet is brought to the line', (await each(() => Math.hypot(sim.boat.p[0] - sim.race.course.mid[0], sim.boat.p[2] - sim.race.course.mid[1]))).every((d) => d < 400));
    const at = await rc.evaluate(() => { const V = sim.officeView.view, m = sim.race.course.marks[1], r = sim.officeView.canvas.getBoundingClientRect(); return [r.left + V.w / 2 + (m[0] - V.x) * V.k, r.top + V.h / 2 + (m[1] - V.z) * V.k]; }), was = await rc.evaluate(() => sim.race.course.marks[1]);
    await rc.mouse.move(...at); await rc.mouse.down(); await rc.mouse.move(at[0] + 25, at[1] + 15, { steps: 5 }); await rc.mouse.up(); await wait(2500); const now = await rc.evaluate(() => sim.race.course.marks[1]);
    ok('a mark dragged on the chart moves for every boat', Math.hypot(now[0] - was[0], now[1] - was[1]) > 5 && (await each(() => sim.race.course.marks[1])).every((m) => Math.hypot(m[0] - now[0], m[1] - now[1]) < 0.1));
    await press('Begin the sequence'); await wait(1500); for (let k = 0; k < 2; k++) { if (await rc.evaluate(() => sim.race.canSkip)) await press('On to the next signal'); await wait(500); }
  } else await host.evaluate(() => sim.startRace());
  for (const p of pages) await p.waitForFunction(() => sim.race.on && sim.race.t < 0, null, { timeout: 15e3 });
  const clocks = await each(() => sim.net.now() - sim.fleetRace().t0 - Date.now()), marks = await each(() => JSON.stringify(sim.race.course.marks));
  ok('one course, and one start', new Set(marks).size === 1 && Math.max(...clocks) - Math.min(...clocks) < 250, `starts within ${(Math.max(...clocks) - Math.min(...clocks)).toFixed(0)} ms`);
  let cut = false, over = false;
  for (let k = 0; !over && secs() < LONGEST; k++) {
    await wait(5000); const s = await each(() => ({ t: sim.race.t, next: sim.race.next, over: sim.race.over, note: sim.standings().map((r) => `${r.place} ${r.name}, ${r.text}`).join('; '), age: Math.max(0, ...[...sim.net.peers.values()].map((p) => p.age).filter(Number.isFinite)) }));
    over = s.every((x) => x.over); if (k % 6 === 0 || over) s.forEach((x, i) => log(`${NAMES[i]} at ${x.t.toFixed(0)} s: ${x.note} (last heard ${x.age.toFixed(1)} s ago)`));
    if (!cut && s[1].next >= 0) {
      cut = true; await pages[1].evaluate(() => (sim.net.ws.ws || sim.net.ws).close()); const back = await pages[1].waitForFunction((n) => sim.net.state === 'on' && sim.others.seen().length === n - 1, n, { timeout: 40e3 }).then(() => true, () => false);
      ok('a broken line mends, and she is still in the race', back && await pages[1].evaluate(() => sim.race.on && !sim.race.over && sim.fleetRace()?.mine));
    }
  }
  await wait(4000); const ends = await each(table), called = ends.map((rows, i) => JSON.stringify(rows.map((r) => [r.who || NAMES[i], r.place, r.time, r.code])));
  ok('everyone finishes', over && ends[0].length === n && ends[0].every((r) => r.time != null), (await each(() => sim.race.result)).join('; '));
  ok('and all agree on the order', new Set(called).size === 1, called[0]);
  if (stars) { const sent = await each(() => window.sent), met = await each(() => sim.hazards.past.map((r) => `${r.kind}: ${r.verdict}`)); ok('stars taken, and what was in them met', sent.flat().length > 0 && met.flat().length > 0, `sent ${sent.map((s, i) => `${NAMES[i]} ${s.join(', ') || 'none'}`).join('; ')}; met ${met.map((s, i) => `${NAMES[i]} ${s.join(', ') || 'none'}`).join('; ')}`); }
  if (rc) {
    const got = await rc.evaluate(() => sim.standings().map((r) => [r.name, r.place, r.time, r.code])), log = await rc.evaluate(() => sim.office.log.map((e) => `${e.t == null ? '' : e.t.toFixed(0)} ${e.text}`)); console.log(log.map((x) => `     ${x}`).join('\n'));
    ok('and so does the committee', JSON.stringify(got) === called[0], JSON.stringify(got)); ok('who has seen each boat start, round and finish', pages.every((_, i) => [`${NAMES[i]} started`, `${NAMES[i]} rounded mark 1`, `${NAMES[i]} has finished`].every((t) => log.some((x) => x.includes(t))))); if (shot) await rc.screenshot({ path: shot.replace(/(\.\w+)?$/, '-committee.png') });
    await rc.evaluate(() => [...document.querySelectorAll('#office button')].find((q) => q.textContent === 'Finish and keep the results').click()); ok('and keeps the results', await rc.evaluate(() => sim.office.results.length === 1 && !sim.race.on));
  }
  if (shot) await pages[0].screenshot({ path: shot });
  }
  await browsers[0].close(); const rest = pages.slice(1), there = n - 2 + (rc ? 1 : 0), heirs = () => Promise.all([...rest, ...(rc ? [rc] : [])].map((p) => p.evaluate(() => [sim.net.id, sim.net.host, sim.net.peers.size]))); let left = [];      // not always the second boat: whoever's line broke has been here the shortest
  for (let k = 0; k < 30; k++) { await wait(500); left = await heirs(); if (left.every((h) => h[1] === left[0][1] && h[2] === there) && left.some((h) => h[0] === h[1])) break; }
  ok('the host goes, and one of the rest is host to all', left.every((h) => h[1] === left[0][1] && h[2] === there) && left.filter((h) => h[0] === h[1]).length === 1, `boat ${left[0][1]}`);
  ok('no errors on any page', !errors.length, errors.join('; '));
} catch (e) { ok('the race', false, e.stack); }
if (bad) for (const [i, p] of pages.entries()) if (!p.isClosed()) console.log(NAMES[i], (await p.evaluate(() => window.said || []).catch(() => [])).map((x) => `\n     ${x}`).join(''));
await Promise.all(browsers.map((b) => b.close().catch(() => {})));
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
