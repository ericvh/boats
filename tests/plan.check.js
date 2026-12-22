// The race plan (src/sail/plan.js): it beats to windward in tacks, reaches straight, and goes round land.
import { planLeg, PLAN_BOAT } from '../src/sail/plan.js';
const log = typeof print === 'function' ? print : console.log; let bad = 0; const ok = (c, m) => { log(`${c ? 'ok ' : 'BAD'} ${m}`); if (!c) bad++; };
const open = () => 10;
// wind from the north (0°): north is -z
const up = planLeg(PLAN_BOAT, [0, 0], [0, -1500], 0, 10, open);
ok(up && up.tacks >= 1 && up.pts.length >= 3, `beat 1500 m: ${up && Math.round(up.time)} s, ${up?.tacks} tacks`);
const reach = planLeg(PLAN_BOAT, [0, 0], [1500, 0], 0, 10, open);
ok(reach && reach.tacks === 0 && reach.gybes === 0 && reach.pts.length === 2, `reach 1500 m: ${reach && Math.round(reach.time)} s, ${reach?.pts.length} points`);
ok(up.time > reach.time * 1.2, 'the beat takes longer than the reach');
// a wall of land across the way, open at its east end
const wall = (x, z) => (z > -800 && z < -600 && x < 400 ? 0 : 10);
const round = planLeg(PLAN_BOAT, [0, 0], [0, -1500], 180, 10, wall);
ok(round && round.pts.every(([x, z]) => wall(x, z) > 0) && round.pts.some(([x]) => x >= 400), `run round a point: ${round && Math.round(round.time)} s via ${round?.pts.map(([x, z]) => `${Math.round(x)},${Math.round(z)}`).join(' ')}`);
const shut = planLeg(PLAN_BOAT, [0, 0], [0, -1500], 0, 10, (x, z) => (z > -800 && z < -600 ? 0 : 10));
ok(shut === null, 'no way through a closed shore');
log(bad ? `${bad} bad` : 'all good');
