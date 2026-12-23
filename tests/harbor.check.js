// The groups boats are listed under (src/sail/groups.js) and which of them are in the visitor's harbor (src/harbor.js).
//   tests/run.sh harbor.check.js
import { SAILING } from '../src/sail/specs.js';
import { groupOf } from '../src/sail/groups.js';
import { BOATS } from '../src/boats/registry.js';
import { harbor, grouped } from '../src/harbor.js';
import { settings, changeSettings, settingsToKeep, restoreSettings } from '../src/settings.js';

const log = globalThis.print || console.log; let bad = 0, n = 0;
function check(what, ok, more = '') { n++; if (!ok) bad++; log(`${ok ? ' ok ' : 'FAIL'} ${what}${more !== '' ? `   ${more}` : ''}`); }
const ids = (list) => list.map((b) => b.id), of = (id) => ids(grouped(BOATS).find((g) => g.id === id)?.boats || []).join();

check('small boats are grouped by what keeps them upright', of('keelboat') === 'mono25,mono26' && of('centerboard') === 'dinghy15');
check('the big ones are blue water, with one hull or two', BOATS.filter((b) => groupOf(SAILING[b.id]) === 'bluewater').length === BOATS.length - 3 && groupOf(SAILING.mono48) === 'bluewater' && groupOf(SAILING.perfcat46) === 'bluewater');
check('a trimaran and a beach cat are multihulls', groupOf({ lwl: 7, mono: true, unballasted: true, hull: { amas: {} } }) === 'multihull' && groupOf({ lwl: 5.5, hull: {} }) === 'multihull');
check('a boat with no sailing data is listed apart', groupOf(null) === 'other');

check('everything is in the harbor to begin with', harbor().length === BOATS.length);
check('   group by group, the first boat still first', harbor()[0] === BOATS[0] && ids(harbor()).slice(-3).join() === 'mono25,mono26,dinghy15');
changeSettings({ notInHarbor: ['mono25', 'mono60'] });
check('a boat taken out is gone', harbor().length === BOATS.length - 2 && !ids(harbor()).includes('mono25'));
check('   but one you are on, or have a link to, is let in', ids(harbor('mono25')).includes('mono25') && !ids(harbor('mono25')).includes('mono60'));
check('   and stays while you visit others', ids(harbor('mono48')).includes('mono25'));
check('   until another takes her place', ids(harbor('mono60')).includes('mono60') && !ids(harbor()).includes('mono25'));
changeSettings({ notInHarbor: ids(BOATS) }); check('with every boat out, only the one you are on is left', ids(harbor('mono48')).join() === 'mono48');
const kept = settingsToKeep(); changeSettings({ notInHarbor: [] }); restoreSettings(kept);
check('the choice goes with a saved copy', settings.notInHarbor.length === BOATS.length);
changeSettings({ notInHarbor: ['mono25', 'mono25', 7, '<b>'] }); check('and nonsense in one is dropped', settings.notInHarbor.join() === 'mono25');

log(bad ? `\n${bad} of ${n} checks FAILED` : `\nall ${n} checks passed`);
if (bad) { if (globalThis.process) process.exitCode = 1; else throw new Error('failed'); }
