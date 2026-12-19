// What the symmetric spinnaker gives: tests/run.sh kite.check.js [boat or all] [tws]
import { SAILING } from '../src/sail/specs.js';
import { settle } from '../src/sail/polar.js';
const log = globalThis.print || console.log, [id = 'all', tws = 12] = globalThis.arguments || globalThis.process?.argv.slice(2) || [];
for (const boat of id === 'all' ? Object.keys(SAILING) : [id]) { const S = SAILING[boat], K = S.headsails.find((h) => h.pole); if (!K) continue;
  log(`${boat}: ${K.area} m2, ${K.pole.len ? `pole ${K.pole.len.toFixed(1)} m` : 'from the bows'}; others ${S.headsails.filter((h) => h !== K).map((h) => `${h.id} ${Math.round(h.area)}`).join(', ')}`);
  for (const angle of [90, 110, 130, 150, 170, 178]) log(`  ${angle}: ${S.headsails.map((h) => { const r = settle(boat, S, { tws: +tws, angle, set: h.id, seconds: 70 }); return `${h.id} ${r.bsp.toFixed(2)}${h.pole ? ` (heel ${Math.abs(r.heel).toFixed(0)}, awa ${r.awa.toFixed(0)})` : ''}${r.capsized ? ' CAP' : ''}`; }).join('   ')}`); }
