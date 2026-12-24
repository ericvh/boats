// The visitor's own boats (src/boats/custom.js): what is kept of one, the lists she is in, her file, and a saved copy of everything.
//   tests/run.sh custom.check.js
const store = new Map(); let full = false;
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem(k, v) { if (full) throw new Error('full'); store.set(k, String(v)); }, removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const { SAILING, LIKE } = await import('../src/sail/specs.js'), { BOATS } = await import('../src/boats/registry.js');
const { customs, keep, register, forget, cleanCustom, newId, lookKept, asFile, fromFile, cleanExtras, extrasToTell } = await import('../src/boats/custom.js');
const { harbor, grouped } = await import('../src/harbor.js'), { collect, parse, restore, clashes } = await import('../src/backup.js');

const log = globalThis.print || console.log; let bad = 0, n = 0;
function check(what, ok, more = '') { n++; if (!ok) bad++; log(`${ok ? ' ok ' : 'FAIL'} ${what}${more !== '' ? `   ${more}` : ''}`); }
const throws = (f) => { try { f(); return ''; } catch (e) { return e.message; } }, library = BOATS.length, specs = JSON.stringify(SAILING);

const look = { hull: '#a8262a', name: 'Dog', decals: [{ art: 'Star', on: 'main' }] };
const id = newId(), rec = keep({ id, name: '  Salty Dog ', base: 'mono48', finish: { teak: { color: '#9aa0a5' }, moon: { color: '#000000' } }, extras: { bimini: { s: 3.456, high: 99 }, cannon: {} } }, look), entry = register(rec);
check('a kept boat has her name and only what belongs in her', rec.name === 'Salty Dog' && Object.keys(rec.finish).join() === 'teak' && Object.keys(rec.extras).join() === 'bimini' && rec.extras.bimini.high === 3.2 && rec.extras.bimini.s === 3.46);
check('she is in the harbor, under My boats, ahead of the rest', harbor().some((b) => b.id === id) && grouped(BOATS)[0].boats.map((b) => b.id).join() === id && /my boats/i.test(grouped(BOATS)[0].name));
check('she sails on her base’s specification and polars', SAILING[id] === SAILING.mono48 && LIKE[id] === (LIKE.mono48 || 'mono48') && entry.base === 'mono48');
const { [id]: hers, ...others } = SAILING; void hers;
check('   and no specification was changed', JSON.stringify(others) === specs);
keep({ ...rec, name: 'Old Salt' }, look); register(customs()[0]);
check('saving again changes her, and adds none', customs().length === 1 && BOATS.length === library + 1 && BOATS.find((b) => b.id === id).name === 'Old Salt');

const pic = 'data:image/png;base64,iVBORw0KGgo=', { burgee } = cleanExtras({ burgee: { shape: 'swallow', design: 'disc', where: 'moon', art: '@ayc', text: 'far too many letters', pic, cover: true, k: 99, size: 1 } });
check('a burgee keeps its design, and nonsense in it is dropped', burgee.shape === 'swallow' && burgee.design === 'disc' && !burgee.where && burgee.art === '@ayc' && burgee.text.length === 12 && burgee.pic === pic && burgee.k === 2);
check('   a picture that is not one is refused', !cleanExtras({ burgee: { pic: 'https://example.com/a.png' } }).burgee.pic && !cleanExtras({ burgee: { art: '<b>' } }).burgee.art);
check('   and others are not sent the sailor’s own picture', !JSON.stringify(extrasToTell({ burgee })).includes('data:') && burgee.pic === pic);

const { german } = cleanExtras({ german: { s: 99, wide: 1.234, color: '#a8262a', high: 3 } }); check('a German mainsheet keeps its colour and where its cleats are, within limits', german.s === 20 && german.wide === 1.23 && german.color === '#a8262a' && !('high' in german));

check('a bimini carries a whole number of solar panels, up to four', cleanExtras({ bimini: { n: 2.2 } }).bimini.n === 2 && cleanExtras({ bimini: { n: 9 } }).bimini.n === 4);

const file = asFile(rec, look), got = fromFile(file);
check('a file brings back the same boat', got.rec.name === 'Salty Dog' && got.rec.id === null && JSON.stringify([got.rec.finish, got.rec.extras, got.look]) === JSON.stringify([rec.finish, rec.extras, look]));
check('   and other files are refused, in words', /not one of these/.test(throws(() => fromFile('{}'))) && /not one of these/.test(throws(() => fromFile('x'))) && /newer/.test(throws(() => fromFile(file.replace('"version": 1', '"version": 2')))) && /not among/.test(throws(() => fromFile(file.replace('mono48', 'ark')))));

const doc = parse(JSON.stringify(collect()), (x) => x); check('she goes with a saved copy of everything', doc.custom.length === 1 && doc.looks.some(([k]) => k === id) && !clashes(doc));
forget(id); check('deleted, she and her look are gone from storage and the lists', !customs().length && lookKept(id) === null && BOATS.length === library);
restore(doc, 'add'); check('   and the saved copy brings her back', customs()[0]?.name === 'Old Salt' && lookKept(id)?.hull === '#a8262a' && BOATS.some((b) => b.id === id));

full = true; const why = throws(() => keep({ id: newId(), name: 'Too many', base: 'mono25' }, look)); full = false;
check('with no room left she is not half kept, and it says so', /no room/.test(why) && customs().length === 1);
check('a boat whose base is not here is kept but not listed', keep({ id: 'my-far', name: 'Far', base: 'elsewhere' }, look) && register(customs()[1]) === null && customs().length === 2 && BOATS.length === library + 1);
check('one with no base is nothing', cleanCustom({ id: 'my-x', base: '<b>' }) === null && cleanCustom(null) === null);

log(bad ? `\n${bad} of ${n} checks FAILED` : `\nall ${n} checks passed`);
if (bad) { if (globalThis.process) process.exitCode = 1; else throw new Error('failed'); }
