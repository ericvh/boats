// Voice between browsers in one room: node tests/voice.mjs [--page url] [--relay ws://...] [--turn] [--tls] [--shot file.png]
// Two sailors (their microphones a beep the browser makes) turn voice on, and each must hear the other: from where she lies, fainter
// far off, and as loud as ever by the radio. A line that breaks must mend, and voice turned off must stop.
//
// Needs Playwright and its Chromium, and by default serve.py at :8790, as tests/together.mjs does. --turn: let the browsers use
// nothing but the TURN server the relay names, as on a network that lets nothing straight through. --tls: and reach that by its
// secure port alone, as from a company's network.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? or : process.argv[i + 1]; };
const page = arg('page', 'http://localhost:8790/sail.html'), relay = arg('relay', ''), shot = arg('shot', ''), tls = process.argv.includes('--tls'), turn = tls || process.argv.includes('--turn'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0; const ok = (what, pass, more = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const browsers = [], errors = [];

async function open(name, url) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }); browsers.push(b);
  const c = await b.newContext({ viewport: { width: 900, height: 640 }, permissions: ['microphone', 'clipboard-read', 'clipboard-write'] }), p = await c.newPage();
  p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); p.on('console', (m) => { if (/^voice:/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  if (turn) await p.addInitScript((tls) => {
    const P = RTCPeerConnection, only = (c) => ({ ...c, iceTransportPolicy: 'relay', iceServers: c.iceServers.map((s) => ({ ...s, urls: s.urls.filter((u) => !tls || u.startsWith('turns:')) })).filter((s) => s.urls.length) });
    window.RTCPeerConnection = class extends P { constructor(c) { super(only(c)); } setConfiguration(c) { super.setConfiguration(only(c)); } };
  }, tls);
  await p.goto(url); await p.waitForFunction(() => window.sim?.ready, null, { timeout: 120e3 });
  await p.evaluate(async (who) => { (await import(new URL('src/settings.js', location.href).href)).changeSettings({ sailor: who }); const R = sim.renderer, draw = R.render.bind(R); let k = 0; R.render = (...a) => { if (k++ % 20 === 0) draw(...a); }; }, name);
  return p;
}
/** The loudest each way to the ear gets in two seconds, for the other boat's voice, and which side it is on. */
const hear = (p) => p.evaluate(async () => {
  const E = [...sim.voice.calls.values()][0]?.ears; if (!E) return { near: 0, radio: 0, side: 0 }; const A = sim.sound.ctx, out = { near: 0, radio: 0, side: E.pan.positionX.value }, taps = [['near', E.near], ['radio', E.radio]].map(([k, n]) => { const t = A.createAnalyser(); n.connect(t); return [k, n, t, new Float32Array(t.fftSize)]; });
  for (let i = 0; i < 100; i++) { await new Promise((r) => setTimeout(r, 20)); for (const [k, , t, d] of taps) { t.getFloatTimeDomainData(d); out[k] = Math.max(out[k], ...d.map(Math.abs)); } } for (const [, n, t] of taps) n.disconnect(t); return out;
});
const up = (p) => p.waitForFunction(() => [...sim.voice.calls.values()][0]?.up, null, { timeout: 30e3 }).then(() => true, () => false);
const show = (h) => `near ${h.near.toFixed(3)}, radio ${h.radio.toFixed(3)}`;

try {
  const u = new URL(page); u.searchParams.set('light', ''); u.searchParams.set('boat', 'mono25'); if (relay) u.searchParams.set('relay', relay);
  const ann = await open('Ann', u.href); await ann.evaluate(() => sim.together.start()); await ann.waitForFunction(() => sim.net.id === 1, null, { timeout: 30e3 });
  u.searchParams.set('with', await ann.evaluate(() => sim.net.room)); const bea = await open('Bea', u.href);
  for (const p of [ann, bea]) await p.waitForFunction(() => sim.others.seen().length === 1, null, { timeout: 90e3 });
  ok('nobody is asked for a microphone until they turn voice on', await ann.evaluate(() => sim.voice.state === 'off' && !sim.voice.stream));
  for (const p of [ann, bea]) await p.click('#tabs [data-page=together]'); const row = (p, text) => p.locator('#rows button', { hasText: new RegExp(`^${text}$`) }); ok('there is no button but on the menu', await ann.locator('#mic').count() === 0);
  await row(ann, 'Turn voice on').click(); await ann.waitForFunction(() => sim.voice.state === 'on', null, { timeout: 15e3 }); await bea.waitForFunction(() => sim.voice.them.size === 1); await wait(300);
  ok('Bea is told that Ann has voice on', /Ann has voice on/.test(await bea.textContent('#note')) && await bea.evaluate(() => sim.voice.calls.size === 0));
  await row(bea, 'Turn voice on').click(); ok('they are connected', await up(ann) && await up(bea)); await wait(1500);
  const how = await ann.evaluate(() => sim.voice.with(2)); ok(turn ? 'through the TURN server' : 'and it is known how', turn ? how === 'relayed' : ['direct', 'relayed'].includes(how), how);
  await bea.evaluate(() => { const o = sim.others.seen()[0]; sim.boat.p[0] = o.x + 25; sim.boat.p[2] = o.z; }); await wait(1500);
  const close = await hear(ann); ok('beside her, Ann hears Bea nearby and not by radio', close.near > 0.01 && close.radio < 0.001, show(close));
  await bea.evaluate(() => { const o = sim.others.seen()[0]; sim.boat.p[0] = o.x + 260; }); await wait(1500);
  const far = await hear(ann); ok('260 m off she is much fainter', far.near < close.near * 0.3 && far.near > 0, show(far));
  const side = await ann.evaluate(() => { const P = sim.player; P.setMode('deck'); P.yaw = 0; const L = sim.others.seen()[0]; return new Promise((r) => setTimeout(() => { const v = sim.camera.getWorldDirection(sim.camera.position.clone()), b = [L.x - sim.boat.p[0], L.z - sim.boat.p[2]], right = -b[0] * v.z + b[1] * v.x; r({ right, x: [...sim.voice.calls.values()][0].ears.pan.positionX.value }); }, 600)); });
  ok('her voice is on the side she is', Math.sign(side.right) === Math.sign(side.x) && Math.abs(side.x) > 0.02, `x ${side.x.toFixed(2)}`);
  await bea.evaluate(() => sim.voice.setOpen(false)); await wait(600); const shut = await hear(ann); ok('her microphone shut, nothing', shut.near < 0.0005 && shut.radio < 0.001, show(shut));
  await bea.focus('body'); await bea.keyboard.down('.'); await ann.waitForFunction(() => sim.voice.radio().length === 1); await wait(500);
  const radio = await hear(ann); ok('by radio she is loud and clear', radio.radio > close.near && radio.near < 0.001, show(radio)); ok('and Ann can see who it is', /Bea on the radio/.test(await ann.textContent('#rows')) && await ann.locator('#tabs .air').count() === 1);
  if (shot) await ann.screenshot({ path: shot });
  await bea.keyboard.up('.'); await wait(1200); const over = await hear(ann); ok('the key let go, she is off the air', over.radio < 0.001 && await ann.evaluate(() => sim.voice.radio().length === 0 && !sim.sound.low), show(over));
  const air = () => ann.evaluate(() => sim.voice.radio().length), key = row(bea, 'Radio'), lit = () => key.evaluate((b) => b.classList.contains('on')), box = await key.boundingBox(), over_ = () => bea.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await over_(); await bea.mouse.down(); await wait(1500); const held = await air() === 1 && await lit(); await bea.mouse.up(); await wait(1200); ok('Radio on the menu, held: on the air until it is let go', held && await air() === 0 && !await lit());
  await over_(); await bea.mouse.down(); await wait(60); await bea.mouse.up(); await wait(1500); const tapped = await air() === 1 && await lit(); await bea.click('#tabs [data-page=sail]'); await wait(600); const away = await air() === 1; await bea.click('#tabs [data-page=together]'); await key.click(); await wait(1200); ok('tapped: on until it is tapped again, whatever page is open', tapped && away && await air() === 0 && !await lit(), `${tapped} ${away}`);
  await key.focus(); await bea.keyboard.press('Enter'); await wait(900); const typed = await air() === 1; await key.focus(); await bea.keyboard.press('Enter'); await wait(1200); ok('and from the keyboard', typed && await air() === 0);
  { // in a headset: a beam on the button, down and up
    const vr = (p, held, ms) => p.evaluate(async ([held, ms]) => { const H = sim.hud, on = () => [H.menu.mesh.visible, H.pill.mesh.visible]; H.page = 'together'; H.setOpen(true); const b = H.buttons.find((q) => q.hold); if (!b) return 'no button'; b.hold(true); await new Promise((r) => setTimeout(r, ms)); b.hold(false); await new Promise((r) => setTimeout(r, 500)); const now = sim.voice.talking; H.setOpen(false); H._pill(false); const says = H.pillKey; if (now) sim.voice.talk(false); await new Promise((r) => setTimeout(r, 500)); return `${now} ${says} ${on().join()}`; }, [held, ms]);
    const long = await vr(bea, true, 700), short = await vr(bea, true, 60); ok('and on the menu in a headset', /^false .*Menu/.test(long) && /^true .*You are on the radio/.test(short), `${long} | ${short}`);
  }
  await bea.evaluate(() => { sim.voice.setOpen(true); sim.net.ws.close(); }); await wait(2500); await bea.waitForFunction(() => sim.net.state === 'on', null, { timeout: 30e3 }); ok('a broken line to the relay mends, and the voices with it', await up(ann) && await up(bea));
  await ann.evaluate(() => sim.voice.stop()); await wait(600); ok('voice off lets the microphone go, and tells her', await ann.evaluate(() => !sim.voice.stream && sim.voice.calls.size === 0) && await bea.evaluate(() => sim.voice.calls.size === 0 && sim.voice.them.size === 0));
  await ann.evaluate(() => sim.voice.start()); ok('and on again', await up(ann) && await up(bea));
  await bea.evaluate(() => sim.together.leave()); await wait(600); ok('leaving the room ends it', await bea.evaluate(() => sim.voice.state === 'off' && !sim.voice.stream) && await row(bea, 'Radio').count() === 0 && await ann.evaluate(() => sim.voice.calls.size === 0 && sim.voice.state === 'on'));
  ok('no errors on either page', !errors.length, errors.join('; '));
} catch (e) { ok('voice', false, `${e.stack} ${errors.join('; ')}`); }
await Promise.all(browsers.map((b) => b.close().catch(() => {})));
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
