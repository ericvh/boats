// Physics checks. No dependencies: run with   tests/run.sh

import { SAILING, TRIALS } from '../src/sail/specs.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { settle } from '../src/sail/polar.js';

const log = globalThis.print || console.log;
let bad = 0, n = 0;
const check = (what, ok, detail = '') => { n++; if (!ok) bad++; log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `  (${detail})` : ''}`); };
const calm = () => new Weather({ flat: true, gust: 0, tws: 0.01 });
const sail = (b, wx, secs, each) => { for (let i = 0; i < secs * 60; i++) { wx.step(1 / 60); b.step(1 / 60, wx); if (each) each(i / 60); } };
const bare = (id) => { const b = new Boat(id, SAILING[id]); b.c.headsail = -1; b.c.mainUp = 0; b.hoisted = 0; b.unfurled = 0; b.v = [0, 0, 0]; b.c.autoTrim = false; return b; };

for (const id of Object.keys(SAILING)) {
  let b = bare(id); sail(b, calm(), 20);
  check(`${id} floats level on her marks`, Math.abs(b.origin()[1]) < 0.02 && Math.abs(b.out.heel) < 0.1 && Math.abs(b.out.pitch) < 0.1);
  check(`${id} hull lines agree with the published displacement`, b.hull.depth > 0.8 && b.hull.depth < 1.2, `depth scale ${b.hull.depth.toFixed(2)}`);

  b = bare(id); const a = (10 * Math.PI) / 360; b.q = [0, 0, Math.sin(a), Math.cos(a)]; b._rot();
  sail(b, calm(), 25); check(`${id} rolls upright again from 10 degrees`, Math.abs(b.out.heel) < 1, `${b.out.heel.toFixed(2)} deg left`);

  b = bare(id); b.v = [0, 0, -4]; let v0 = 4, up = false; sail(b, calm(), 60, () => { const v = Math.hypot(...b.v); if (v > v0 + 1e-3) up = true; v0 = v; });
  check(`${id} coasts to a stop, gaining no energy`, !up && v0 < 1.6, `${v0.toFixed(2)} m/s after 60 s`);

  b = new Boat(id, SAILING[id]); const wx = new Weather({ tws: 13 * KN, from: 0, gust: 0, flat: true });
  b.reset({ heading: 310, speed: 2 }); b.c.helm = 'wind'; b.c.target = 50; sail(b, wx, 45); const v = b.out.bsp;
  check(`${id} needs weather helm, not lee helm, close-hauled`, b.forces.rudderSide * b.out.heel < 0, `rudder ${b.out.rudder.toFixed(1)} deg, leeway ${Math.abs(b.out.leeway).toFixed(1)} deg`);
  b.c.target = -50; let t = null, least = 99; sail(b, wx, 60, (s) => { least = Math.min(least, b.out.bsp); if (t == null && b.out.twa < -45) t = s; });
  check(`${id} tacks`, t != null && t < 20 && b.out.bsp > 0.75 * v, `${t?.toFixed(0)} s, slows from ${v.toFixed(1)} to ${least.toFixed(1)} kn`);
  b.c.target = 150; sail(b, wx, 60); check(`${id} gybes`, Math.abs(b.out.twa - 150) < 10 && !b.capsized);
}

// daggerboards: down they stop leeway upwind, up they save drag downwind, and they take time to move
for (const id of Object.keys(SAILING).filter((k) => SAILING[k].keel.draftUp)) {
  const run = (target, boards, tws = 12) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 360 - target, speed: 3 }); Object.assign(b.c, { helm: 'wind', target, boards }); b.boards = [...boards]; sail(b, wx, 90); return { lee: Math.abs(b.out.leeway), bsp: b.out.bsp, vmg: b.out.vmg, side: b.forces.keelSide }; };
  const down = run(50, [1, 1]), up = run(50, [0, 0]); check(`${id} slips more and gains less upwind with the boards up`, up.lee > down.lee * 1.4 && up.vmg < down.vmg, `leeway ${down.lee.toFixed(1)} to ${up.lee.toFixed(1)} deg, vmg ${down.vmg.toFixed(1)} to ${up.vmg.toFixed(1)} kn`);
  const d2 = run(140, [1, 1]), u2 = run(140, [0, 0]); check(`${id} is no slower downwind with the boards up`, u2.bsp >= d2.bsp - 0.01, `${d2.bsp.toFixed(2)} to ${u2.bsp.toFixed(2)} kn`);
  if (!SAILING[id].mono) { const lee = run(50, [1, 0]), wind = run(50, [0, 1]); check(`${id} sails with one board down, either side`, lee.lee < up.lee && wind.lee < up.lee && lee.lee > down.lee, `leeway ${lee.lee.toFixed(1)} deg on the leeward board, ${wind.lee.toFixed(1)} on the windward one`); }
  const b = bare(id); b.c.boards = [0, 0]; sail(b, calm(), 3); const mid = b.boards[0]; sail(b, calm(), 25); check(`${id} boards take a while to come up`, mid > 0.5 && mid < 1 && b.boards[0] === 0 && Math.abs(b.draftNow - SAILING[id].keel.draftUp) < 1e-6);
}

// head to wind there is no drive
{ const b = new Boat('fp48', SAILING.fp48), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true });
  b.reset({ heading: 0, speed: 3 }); b.c.helm = 'heading'; b.c.target = 0; sail(b, wx, 40); check('a boat held head to wind stops', b.out.bsp < 0.5, `${b.out.bsp.toFixed(1)} kn`); }
// overpowered: a catamaran goes over and stays over; a ballasted keelboat comes back
{ const go = (id) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: 45 * KN, from: 0, gust: 0, flat: true });
    b.reset({ heading: 270, speed: 3 }); Object.assign(b.c, { autoTrim: false, mainSheet: 12, jibSheet: 14, helm: 'heading', target: 270 }); sail(b, wx, 40); return [b, wx]; };
  const [cat] = go('hh52ocf'); check('a catamaran sheeted in hard at 45 kn capsizes', cat.capsized);
  const [keel, wx] = go('catalina25'); check('the Catalina is knocked down but not over', !keel.capsized && Math.abs(keel.out.heel) > 35, `${keel.out.heel.toFixed(0)} deg`);
  keel.c.mainUp = 0; keel.c.furl = 0; wx.tws = 5; sail(keel, wx, 40); check('and rights herself with the sails down', Math.abs(keel.out.heel) < 8, `${keel.out.heel.toFixed(0)} deg`); }

log('\nPublished sailing tests against this physics (flat water, shared constants, nothing tuned per boat):');
let inside = 0;
for (const t of TRIALS) {
  const r = settle(t.boat, SAILING[t.boat], t), hit = r.bsp >= t.low - 0.05 && r.bsp <= t.high + 0.05, mid = (t.low + t.high) / 2; inside += hit;
  log(`${hit ? ' in ' : 'out '} ${t.boat.padEnd(11)} ${String(t.tws).padStart(4)} kn @ ${String(t.angle).padStart(3)}${t.awa ? ' app ' : ' true'} ${t.set.padEnd(10)} ${r.bsp.toFixed(1).padStart(5)} kn   published ${t.low} to ${t.high}   ${((r.bsp / mid - 1) * 100).toFixed(0).padStart(4)}%   ${t.src}: ${t.says}`);
  check(`   within 20% of the published figure`, Math.abs(r.bsp / mid - 1) < 0.2);
}
log(`${inside} of ${TRIALS.length} inside the published range`);
log(bad ? `\n${bad} of ${n} checks FAILED` : `\nall ${n} checks passed`);
