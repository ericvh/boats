// The boats' PHRF ratings, and the line that rates a boat from her polars (src/sail/phrf.js): tests/run.sh phrf.check.js [folder of ayc-boats]
// With the Austin Yacht Club boats beside this repository it makes the line again from their published ratings, and fails if phrf.js has drifted from it.
import { SAILING } from '../src/sail/specs.js';
import { adopt } from '../src/sail/adopt.js';
import { FIT, RANGE, ratingOf, ratingFromPolars, secondsPerMile } from '../src/sail/phrf.js';
const log = globalThis.print || console.log, a = globalThis.arguments || globalThis.process?.argv.slice(2) || []; let bad = 0;
const ok = (what, pass, more = '') => { log(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); if (!pass) bad++; };
const list = Object.keys(SAILING), row = (id) => { const P = SAILING[id].phrf, r = ratingOf(id, SAILING[id]); log(`     ${id.padEnd(17)} ${String(r.phrf).padStart(4)} ${r.est ? 'est.' : '    '}  from her polars ${String(ratingFromPolars(id)).padStart(4)}  ${P?.src || ''}`); };
let fleet = null;
try {
  const { readFileSync } = await import('node:fs'), { resolve } = await import('node:path'), { pathToFileURL } = await import('node:url'), dir = resolve(a[0] || '../ayc-boats');
  fleet = JSON.parse(readFileSync(`${dir}/fleet.json`, 'utf8')).boats; const load = async (b, f) => import(pathToFileURL(`${dir}/${b.dir}/${f}.js`).href);
  await Promise.all(fleet.map(async (b) => adopt(b.id, (await load(b, 'sailing')).SAILING, (await load(b, 'polars')).POLARS))); fleet = fleet.map((b) => b.id);
} catch (e) { if (fleet) throw e; log('     without the Austin Yacht Club boats: their repository is not beside this one'); }
for (const id of [...list, ...(fleet || [])]) row(id);
ok('every boat has a rating', Object.keys(SAILING).every((id) => { const r = ratingOf(id, SAILING[id]).phrf; return Number.isFinite(r) && r > RANGE[0] && r < RANGE[1]; }));
if (fleet) {      // keelboats with a published rating that is not provisional, against seconds a mile by their polars
  const K = fleet.filter((id) => { const S = SAILING[id]; return S.phrf && !S.phrf.est && !/provisional/.test(S.phrf.src) && S.mono && !S.unballasted && !S.hull.amas; }), x = K.map(secondsPerMile), y = K.map((id) => SAILING[id].phrf.rating), n = K.length, mean = (v) => v.reduce((p, q) => p + q, 0) / v.length, mx = mean(x), my = mean(y);
  const k = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0), c = my - k * mx, off = K.map((id) => Math.abs(ratingFromPolars(id) - SAILING[id].phrf.rating));
  ok(`the line through ${n} published keelboat ratings is still the one in phrf.js`, x.every((v) => Math.abs(k * v + c - (FIT.k * v + FIT.c)) < 5), `${k.toFixed(3)} and ${c.toFixed(0)}; off by ${mean(off).toFixed(0)} s a mile on average, ${Math.max(...off)} at most`);
}
log(bad ? `${bad} FAILED` : 'all ok'); if (bad) { if (globalThis.quit) quit(1); else globalThis.process.exitCode = 1; }
