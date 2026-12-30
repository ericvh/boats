// Friends on one boat, in browsers: node tests/mates.mjs [--page url] [--relay ws://...] [--shot file.png]
// Ann sails, Bea comes aboard as crew, steers, trims, reefs and is seen there, Cat looks on from a boat of her own; then Ann's line
// breaks, she changes boats, and Bea goes back to her own. About a minute. It needs what tests/together.mjs needs, and serve.py at :8790.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? or : process.argv[i + 1]; };
const page = arg('page', 'http://localhost:8790/sail.html'), relay = arg('relay', ''), shot = arg('shot', ''), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0; const ok = (what, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const browsers = [], errors = [], NAMES = ['Ann', 'Bea', 'Cat'], KINDS = ['mono48', 'mono25', 'mono26'], size = shot ? { width: 1280, height: 800 } : { width: 320, height: 200 };
async function open(i, url) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); browsers.push(b); const p = await (await b.newContext({ viewport: size })).newPage();
  p.on('pageerror', (e) => { errors.push(`${NAMES[i]}: ${e.stack}`); }); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${NAMES[i]}: ${m.text()}`); });
  const u = new URL(url); u.searchParams.set('light', ''); u.searchParams.set('boat', KINDS[i]); if (relay) u.searchParams.set('relay', relay); await p.goto(u.href); await p.waitForFunction(() => window.sim?.ready, null, { timeout: 120e3 });
  await p.evaluate(async (who) => { const R = sim.renderer, draw = R.render.bind(R); let k = 0; R.render = (...a) => { if (k++ % 20 === 0) draw(...a); }; (await import(new URL('src/settings.js', location.href).href)).changeSettings({ sailor: who }); }, NAMES[i]);
  return p;
}
const until = (p, f, x, ms = 20e3) => p.waitForFunction(f, x, { timeout: ms }).then(() => true, () => false);
const press = (p, page, text) => p.evaluate(async ([page, text]) => { const { rows } = await import(new URL('src/sail/controls.js', location.href).href), it = rows(page, sim).flatMap((r) => r.items).find((i) => i.text === text); if (!it) throw new Error(`no ${text} on ${page}`); it.act(); }, [page, text]);
const apart = async (a, b) => { const [p, q] = await Promise.all([a, b].map((x) => x.evaluate(() => [...sim.boat.p]))); return Math.hypot(p[0] - q[0], p[2] - q[2]); };

try {
  const ann = await open(0, page); await ann.evaluate(() => sim.together.start()); await until(ann, () => sim.net.id === 1); const room = new URL(page); room.searchParams.set('with', await ann.evaluate(() => sim.net.room));
  const [bea, cat] = await Promise.all([open(1, room.href), open(2, room.href)]), all = [ann, bea, cat]; for (const p of all) if (!await until(p, () => sim.others.seen().length === 2, null, 60e3)) throw new Error('they do not see each other');
  const id = await bea.evaluate(() => sim.net.id);
  await press(bea, 'together', 'Go aboard as crew'); const went = await until(bea, () => sim.mates.ready, null, 40e3); const on = await bea.evaluate(() => sim.mates.skipper), sk = on === 1 ? ann : cat, other = sk === ann ? cat : ann, k = sk === ann ? 0 : 2; await wait(2000);
  ok('she comes aboard', went && await bea.evaluate(() => sim.boat.id) === KINDS[k] && await sk.evaluate((id) => sim.mates.list.includes(id), id), `${NAMES[k]}’s ${KINDS[k]}`); ok('and is where the boat is', await apart(sk, bea) < 3, `${(await apart(sk, bea)).toFixed(2)} m`);
  ok('her own boat is out of the water', await until(other, () => sim.others.seen().length === 1) && await until(sk, () => sim.others.seen().length === 1) && await other.evaluate((id) => sim.mates.crewing(id), id) === on);
  await press(bea, 'trim', 'Reef 2'); ok('a reef', await until(sk, () => sim.boat.c.reef === 2)); await press(bea, 'trim', 'I trim'); await until(sk, () => !sim.boat.c.autoTrim); await wait(400); const sheet = await sk.evaluate(() => sim.boat.c.mainSheet); await bea.evaluate(() => { for (let i = 0; i < 5; i++) sim.crew.sheet('mainSheet', 3); }); ok('the mainsheet', await until(sk, (s) => Math.abs(sim.boat.c.mainSheet - s) < 0.1, Math.min(sheet + 15, await sk.evaluate(() => sim.boat.spec.main.boomMax))));
  await press(bea, 'sail', 'Pilot: course'); const was = await sk.evaluate(() => sim.boat.c.target); await press(bea, 'sail', '+10°'); ok('the pilot', await until(sk, (t) => sim.boat.c.helm === 'heading' && Math.abs(((sim.boat.c.target - t + 540) % 360) - 180) > 5, was));
  await press(bea, 'sail', 'I steer'); await until(sk, () => sim.boat.c.helm === 'hand'); await bea.keyboard.down('ArrowRight'); const steers = await until(sk, () => sim.boat.wheel > 0.5), helm = await sk.evaluate(() => sim.mates.helmText); await bea.keyboard.up('ArrowRight'); ok('the wheel', steers && /Bea has the helm/.test(helm), helm);
  ok('let go, the pilot has her again', await until(sk, () => sim.boat.c.helm === 'heading')); await press(sk, 'trim', 'Crew trims'); ok('what the skipper does is seen by the crew', await until(bea, () => sim.boat.c.autoTrim)); await wait(1800); ok('and nothing undoes it', await sk.evaluate(() => sim.boat.c.autoTrim) && await bea.evaluate(() => sim.boat.c.autoTrim));
  await until(sk, () => sim.people?.folk.length > 1, null, 40e3); await until(bea, () => sim.people?.folk.length > 1, null, 40e3); await wait(1000);
  const seen = await sk.evaluate(() => { const f = sim.people.folk[1]; return f && [f.live, f.p.root.visible, f.at.x, f.at.z]; }), at = await bea.evaluate(() => sim.player.pos.toArray()); ok('she is seen where she stands', !!seen && seen[0] && seen[1] && Math.hypot(seen[2] - at[0], seen[3] - at[2]) < 0.3, JSON.stringify(seen)); ok('with the skipper beside her', await bea.evaluate(() => sim.people.folk[0].p.root.visible && !sim.people.folk[1].p.root.visible));
  if (shot) { const one = async (p, n) => { await p.evaluate(() => { document.body.classList.add('compact'); sim.player.setMode('chase'); sim.player.orbit.dist = 13; sim.player.orbit.az = 0.5; sim.player.orbit.el = 0.35; }); await wait(1500); await p.screenshot({ path: shot.replace(/(\.\w+)?$/, `-${n}.png`) }); }; await bea.evaluate(() => { sim.hud.page = 'together'; sim.changed(); }); await wait(700); await bea.screenshot({ path: shot.replace(/(\.\w+)?$/, '-crew.png') }); await one(sk, 'skipper'); }
  await sk.evaluate(() => sim.net.ws.close()); await wait(1000); ok('the skipper’s line breaks and mends, and she is still aboard', await until(bea, () => sim.mates.skipper > 0 && sim.net.peers.has(sim.mates.skipper)) && await until(sk, () => sim.mates.list.length === 1) && await bea.evaluate(() => sim.mates.aboard));
  await bea.evaluate(() => sim.net.ws.close()); await wait(1000); ok('so does hers', await until(sk, () => sim.mates.list.length === 1) && await until(bea, () => sim.mates.aboard && sim.mates.skipper > 0));
  await sk.evaluate(() => sim.load('dinghy15')); ok('the skipper changes boats, and she comes too', await until(bea, () => sim.boat.id === 'dinghy15' && sim.mates.ready, null, 40e3)); await wait(2000); ok('to where she is', await apart(sk, bea) < 3);
  if (!relay || !process.argv.includes('--norace')) { await (await ann.evaluate(() => sim.net.isHost) ? ann : cat).evaluate(() => sim.startRace()); const race = await until(bea, () => sim.race.on && !!sim.mates.deck.view); ok('a race is seen from aboard, and entered once', race && await until(other, () => sim.standings().length === 2) && await bea.evaluate(() => sim.standings().length === 2), await bea.evaluate(() => sim.race.view?.text)); }
  await press(bea, 'together', 'Back to my own boat'); ok('back in her own boat', await until(bea, () => sim.boat.id === 'mono25' && !sim.mates.aboard && sim.ready) && await until(sk, () => sim.mates.list.length === 0 && sim.others.seen().length === 2)); ok('beside the other', await apart(sk, bea) < 150 && await bea.evaluate(() => sim.boat.p.every(Number.isFinite)));
  ok('no errors on any page', !errors.length, errors.slice(0, 5).join('; '));
} catch (e) { ok('the crew', false, `${e.stack} ${errors.slice(0, 5).join('; ')}`); }
await Promise.all(browsers.map((b) => b.close().catch(() => {}))); console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
