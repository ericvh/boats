// Physics checks. No dependencies: run with   tests/run.sh

import { SAILING, TRIALS, LIKE, CRUISING, fitted, versions, battensOf } from '../src/sail/specs.js';
import { buildHull, RHO } from '../src/sail/hydro.js';
import { Boat } from '../src/sail/boat.js';
import { Weather, KN } from '../src/sail/weather.js';
import { settle } from '../src/sail/polar.js';
import { Tide } from '../src/sail/tide.js';
import { Crew, polarSpeed } from '../src/sail/crew.js';
import { POLARS } from '../src/sail/polars.js';
import { SeaLife, KINDS, whereabouts } from '../src/sail/life.js';
import { Hazards, HAZARDS, RINGS } from '../src/sail/hazards.js';
import { iceEdge, LEDGE, SKIRT, RIDES } from '../src/sail/mild.js';
import { Wakes } from '../src/sail/wake.js';
import { reef, coralAt } from '../src/sail/coral.js';
import { surf } from '../src/sail/surf.js';
import { Race, signals } from '../src/sail/race.js';
import { Moorings, findField, pull, reach } from '../src/sail/moor.js';
import { shapeOf, sailForce, flowLag, FLOW, battenHold } from '../src/sail/aero.js';
import { rawBase, atCommit, checkSailing } from '../src/boats/imported.js';
import { SAILING as TEMPLATE } from '../boat-template/sailing.js';
import { POLARS as TEMPLATE_POLARS } from '../boat-template/polars.js';
import { sunAt, moonAt, lit, height, bearing, when, turnSky, apply, stars } from '../src/sail/heavens.js';
import { inSeason, shown } from '../src/season.js';
import { settings, changeSettings, settingsToKeep, restoreSettings } from '../src/settings.js';
import { collect, parse, summary, clashes, restore, repoPlace, asLibrary } from '../src/backup.js';

const log = globalThis.print || console.log;
let bad = 0, n = 0;
const check = (what, ok, detail = '') => { n++; if (!ok) bad++; log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `  (${detail})` : ''}`); };
const calm = () => new Weather({ flat: true, gust: 0, tws: 0.01 });
const sail = (b, wx, secs, each) => { for (let i = 0; i < secs * 60; i++) { wx.step(1 / 60); b.step(1 / 60, wx); if (each) each(i / 60); } };
const bare = (id) => { const b = new Boat(id, SAILING[id]); b.c.headsail = -1; b.c.mainUp = 0; b.hoisted = 0; b.unfurled = 0; b.v = [0, 0, 0]; b.c.autoTrim = false; return b; };

{ // keeping a copy of everything: what goes in, what comes back, and what never leaves
  const store = new Map(), was = globalThis.localStorage; let room = Infinity;
  globalThis.localStorage = { get length() { return store.size; }, key: (i) => [...store.keys()][i], getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { if (String(v).length > room) throw new Error('full'); store.set(k, String(v)); } };
  const put = (k, v) => store.set(k, JSON.stringify(v)), get = (k) => JSON.parse(store.get(k) ?? 'null'), clean = (v) => ({ hull: typeof v.hull === 'string' ? v.hull : '#fff' }), fail = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
  changeSettings({ height: 1.9, ghToken: 'secret-a', saveToken: 'secret-b', saveRepo: 'me/mine' });
  put('boats.look.mono48', { hull: '#111111' }); put('boats.designs', [{ id: 'x', name: 'One', boat: 'mono48', look: { hull: '#222222' }, at: 'then' }]);
  put('boats.imported', [{ id: 'skiff', name: 'Skiff', url: 'github.com/a/b', commit: 'a'.repeat(40), files: { 'index.js': 'code' } }]);
  const text = JSON.stringify(collect()), doc = parse(text, clean);
  check('where the crew sit fore and aft is kept within reach, or left to them', [0.3, 9, -1, null, 'x'].map((v) => { changeSettings({ crewAlong: v }); return settings.crewAlong; }).join() === '0.3,0.8,0.1,,' && settings.crewAlong === null);
  check('a copy holds looks, designs, settings and links to boats', summary(doc) === '1 look, 1 design, your settings and a link to 1 imported boat' && doc.boats[0].commit === 'a'.repeat(40), summary(doc));
  check('a copy has no token, no repository and no code in it', !/secret|me\/mine|index\.js/.test(text) && !('ghToken' in settingsToKeep()));
  restoreSettings({ height: 1.5, ghToken: 'theirs', saveToken: 'theirs', nonsense: 1, crew: 'lots' });
  check('settings read from a file are checked, and cannot set a token', settings.height === 1.5 && settings.ghToken === 'secret-a' && settings.saveToken === 'secret-b' && settings.crew === 0 && !('nonsense' in settings));
  put('boats.look.mono48', { hull: '#999999' }); put('boats.look.mono60', { hull: '#333333' }); store.delete('boats.imported');
  check('a copy that differs from what is here is noticed', clashes(doc) && !clashes(parse(JSON.stringify(collect()), clean)));
  restore(doc, 'keep'); check('keeping mine changes no look and no setting', get('boats.look.mono48').hull === '#999999' && settings.height === 1.5 && get('boats.designs').length === 1);
  const back = restore(doc, 'replace');
  check('using the saved ones puts them back, and leaves what they do not mention', get('boats.look.mono48').hull === '#111111' && get('boats.look.mono60').hull === '#333333' && settings.height === 1.9 && get('boats.designs').length === 1);
  check('boats are offered, not imported', back.boats.length === 1 && !store.has('boats.imported'));
  room = 5; check('what finds no room is counted', restore(doc, 'replace').left === 2); room = Infinity;
  check('a single design file opens as a copy too', summary(parse(JSON.stringify({ kind: 'boats.look', version: 1, name: 'D', boat: 'mono48', look: {} }), clean)) === '1 design');
  check('anything else is refused', [['{', /not one/], ['{"kind":"x"}', /not a file/], ['{"kind":"boats.backup","version":2}', /newer/]].every(([t, re]) => re.test(fail(() => parse(t, clean)))));
  const lib = asLibrary(JSON.parse(text), JSON.stringify({ images: [{ name: 'L', url: 'l.png' }], designs: [{ name: 'File', boat: 'mono48', url: 'f.json' }], note: 'mine' }));
  check('a library written by hand keeps its logos and designs', lib.images.length === 1 && lib.designs.length === 2 && lib.note === 'mine' && lib.kind === 'boats.backup');
  check('and designs forgotten here leave a copy saved before', asLibrary({ ...JSON.parse(text), designs: [] }, JSON.stringify(lib)).designs.map((d) => d.name).join() === 'File');
  const rp = (t) => { const P = repoPlace(t); return P && [P.owner, P.repo, P.folder, P.ref || ''].join('|'); };
  check('a repository is read from a name or a link', rp('me/mine') === 'me|mine||' && rp('me/mine/a/b') === 'me|mine|a/b|' && rp('https://github.com/me/mine/tree/dev/a/') === 'me|mine|a|dev' && rp('github.com/me/mine.git') === 'me|mine||');
  check('and from nothing else', ['mine', '', 'https://example.com/a/b', 'me/../x', 'me/mine/../x'].every((t) => !repoPlace(t)));
  check('a boat is fetched again at the commit it was', atCommit(rawBase('github.com/a/b/tree/main/c'), 'f'.repeat(40)) === `https://raw.githubusercontent.com/a/b/${'f'.repeat(40)}/c/`);
  changeSettings({ height: 1.76, ghToken: '', saveToken: '', saveRepo: '' }); if (was) globalThis.localStorage = was; else delete globalThis.localStorage;
}
{ // the holidays: 13 December to 6 January, with the fireworks joining the lights at New Year
  const day = (m, d) => new Date(2026, m - 1, d, 12), none = { christmas: null, fireworks: null }, off = { christmas: 'off', fireworks: null }, lit = { christmas: true, fireworks: null }, s = (c, d, a) => { const r = shown(c, d, a); return `${+r.christmas}${+r.fireworks}`; };
  check('holidays are offered within twelve days of Christmas', [[12, 12], [12, 13], [12, 25], [12, 31], [1, 1], [1, 6], [1, 7], [7, 1]].map(([m, d]) => +inSeason(day(m, d))).join('') === '01111100');
  check('both start off, even at New Year', s(none, day(12, 20)) === '00' && s(none, day(12, 31)) === '00');
  check('but the lights start on from 24 to 26 December 2026, unless turned off', [23, 24, 25, 26, 27].map((d) => s(none, day(12, d))).join() === '00,10,10,10,00' && s(none, new Date(2027, 11, 25)) === '00' && s(off, day(12, 25)) === '00');
  check('fireworks join the lights at New Year only, unless turned off', s(lit, day(12, 25)) === '10' && s(lit, day(12, 31)) === '11' && s(lit, day(1, 1)) === '11' && s({ christmas: true, fireworks: false }, day(12, 31)) === '10');
  check('fireworks can be had alone any day of the season', s({ christmas: 'off', fireworks: true }, day(12, 20)) === '01');
  check('nothing shows out of season, unless asked for in the address', s({ christmas: true, fireworks: true }, day(7, 1)) === '00' && s(none, day(7, 1), 'christmas') === '10' && s(none, day(7, 1), 'fireworks') === '01');
}

for (const id of Object.keys(SAILING)) {
  let b = bare(id); sail(b, calm(), 20);
  check(`${id} floats level on her marks`, Math.abs(b.origin()[1]) < 0.02 && Math.abs(b.out.heel) < 0.1 && Math.abs(b.out.pitch) < 0.1);
  check(`${id} hull lines agree with the published displacement`, b.hull.depth > 0.8 && b.hull.depth < 1.2, `depth scale ${b.hull.depth.toFixed(2)}`);

  b = bare(id); const a = (10 * Math.PI) / 360; b.q = [0, 0, Math.sin(a), Math.cos(a)]; b._rot();
  sail(b, calm(), 25); check(`${id} rolls upright again from 10 degrees`, Math.abs(b.out.heel) < 1, `${b.out.heel.toFixed(2)} deg left`);

  b = bare(id); b.v = [0, 0, -4]; let v0 = 4, up = false; sail(b, calm(), 60, () => { const v = Math.hypot(...b.v); if (v > v0 + 1e-3) up = true; v0 = v; });
  check(`${id} coasts to a stop, gaining no energy`, !up && v0 < 2, `${v0.toFixed(2)} m/s after 60 s`);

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

// the Monohull 25's other keels (her Keel option): the standard boat unless one is chosen; the fin stiffer, the wing shoalest and making most leeway
{ const id = 'mono25', B = SAILING[id], F = fitted(id, { keel: 'fin' }), W = fitted(id, { keel: 'wing' }), at = (S, tws = 8) => settle(id, S, { tws, angle: 45, set: 'genoa', seconds: 90 });
  check('a boat is fitted out as standard unless an option says otherwise', fitted(id) === B && fitted(id, { keel: 'swing' }) === B && fitted(id, { keel: 'nonsense', sprayhood: true }) === B && fitted('mono48', { keel: 'fin' }) === SAILING.mono48 && fitted('nobody', {}) === undefined);
  check('the fin and wing keels are fixed, shallower than the swing keel down, and heavier', [F, W].every((S) => !S.keel.draftUp && S.keel.draft < B.keel.draft && S.displacement > B.displacement && S.trysail === B.trysail && S.hull === B.hull) && W.keel.draft < F.keel.draft && Math.abs(W.keel.draft - B.keel.draftUp) < 0.1);
  const b = at(B), f = at(F), w = at(W);
  check('the fin-keel boat stands up to her sail better', Math.abs(f.heel) < Math.abs(b.heel) - 1 && !f.capsized && !w.capsized, `heel ${Math.abs(b.heel).toFixed(1)} swing, ${Math.abs(f.heel).toFixed(1)} fin, ${Math.abs(w.heel).toFixed(1)} wing`);
  check('the wing keel makes most leeway, the deep swing keel least', Math.abs(w.leeway) > Math.abs(f.leeway) && Math.abs(f.leeway) > Math.abs(b.leeway) && Math.abs(w.leeway) < 7, `${Math.abs(b.leeway).toFixed(1)}, ${Math.abs(f.leeway).toFixed(1)} and ${Math.abs(w.leeway).toFixed(1)} deg`);
  check('all three sail within a few per cent of each other', [f, w].every((r) => r.bsp > b.bsp * 0.92 && r.bsp < b.bsp * 1.05 && Math.abs(r.rudder) < 6), `${b.bsp.toFixed(2)}, ${f.bsp.toFixed(2)} and ${w.bsp.toFixed(2)} kn close-hauled in 8 kn`);
  check('each keel has polars of her own, and they agree with her physics', new Boat(id, B).polar === id && [[F, f], [W, w]].every(([S, r]) => new Boat(id, S).polar === S.polar && POLARS[S.polar] && versions()[S.polar][1].keel.draft === S.keel.draft && Math.abs(polarSpeed(S.polar, 8, 45) - r.bsp) < 0.1) && Math.abs(polarSpeed(id, 8, 45) - b.bsp) < 0.1, `${polarSpeed(id, 8, 45)}, ${polarSpeed(F.polar, 8, 45)} and ${polarSpeed(W.polar, 8, 45)} kn in the tables` + ([[B, b], [F, f], [W, w]].every(([S, r]) => Math.abs(polarSpeed(S.polar || id, 8, 45) - r.bsp) < 0.1) ? '' : ': make them again (tests/make-polars.js)'));
  const stiff = new Boat(id, F), up = bare(id); check('her weight follows the keel', Math.abs(stiff.mass - up.mass - (F.displacement - B.displacement)) < 1 && !new Crew(stiff).hasBoards && new Crew(up).hasBoards); }

// the cruisers loaded for a passage (their Load option): full tanks, crew and stores, under what the builder allows; deeper by her waterplane; slower in light air
{ const V = Object.entries(versions()).filter(([k]) => k.endsWith('_loaded')), over = (k, id, tws, a) => polarSpeed(k, tws, a) / polarSpeed(LIKE[id] || id, tws, a);
  check('every cruiser can be loaded, and no other boat', V.length === Object.keys(CRUISING).length && V.every(([k, [id, S]]) => S.polar === k && fitted(id, { load: 'loaded' }).displacement === S.displacement && fitted(id, { load: 'light' }) === SAILING[id] && S.hull === SAILING[id].hull && S.displacement > 1.08 * SAILING[id].displacement && S.displacement < 1.25 * SAILING[id].displacement && S.displacement <= (CRUISING[id].max || Infinity)) && fitted('perfcat54l', { load: 'loaded' }).polar === 'perfcat54_loaded' && !SAILING.mono25.variants.load && !SAILING.mono26.variants && !SAILING.dinghy15.variants,
    V.map(([, [id, S]]) => `${id} ${S.displacement}`).join(', '));
  check('loaded she floats deeper by what her waterplane says', V.every(([, [id, S]]) => Math.abs(S.sink - (S.displacement - SAILING[id].displacement) / RHO / buildHull(SAILING[id]).awp) < 0.003), V.map(([, [id, S]]) => `${id} ${Math.round(S.sink * 1000)} mm`).join(', '));
  check('loaded she has polars of her own, a little slower in light air and never much faster', V.every(([k, [id]]) => POLARS[k] && over(k, id, 8, 60) < 0.995 && over(k, id, 8, 60) > 0.85 && over(k, id, 20, 120) < 1.03 && over(k, id, 20, 120) > 0.8), V.map(([k, [id]]) => `${id} ${Math.round(100 * over(k, id, 8, 60))}%`).join(', '));
  const id = 'cruisingcat51', L = fitted(id, { load: 'loaded' }), r = settle(id, L, { tws: 12, angle: 60, set: L.headsails[POLARS[L.polar].sail[3][3]].id, seconds: 70 }), heavy = new Boat(id, L);
  check('and they agree with her physics', heavy.polar === L.polar && Math.abs(heavy.mass - new Boat(id, SAILING[id]).mass - (L.displacement - SAILING[id].displacement)) < 1 && Math.abs(polarSpeed(L.polar, 12, 60) - r.bsp) < 0.1, `${r.bsp.toFixed(2)} kn at 60 deg in 12 kn, ${polarSpeed(L.polar, 12, 60)} in the table, ${polarSpeed(id, 12, 60)} light`); }

// head to wind there is no drive
{ const b = new Boat('cruisingcat48', SAILING.cruisingcat48), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true });
  b.reset({ heading: 0, speed: 3 }); b.c.helm = 'heading'; b.c.target = 0; sail(b, wx, 40); check('a boat held head to wind stops', b.out.bsp < 0.5, `${b.out.bsp.toFixed(1)} kn`); }
// overpowered: a catamaran goes over and stays over; a ballasted keelboat comes back
{ const go = (id) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: 45 * KN, from: 0, gust: 0, flat: true });
    b.reset({ heading: 270, speed: 3 }); Object.assign(b.c, { autoTrim: false, mainSheet: 12, jibSheet: 14, helm: 'heading', target: 270 }); sail(b, wx, 40); return [b, wx]; };
  const [cat] = go('perfcat52'); check('a catamaran sheeted in hard at 45 kn capsizes', cat.capsized);
  const [keel, wx] = go('mono25'); check('the Monohull 25 is knocked down but not over', !keel.capsized && Math.abs(keel.out.heel) > 35, `${keel.out.heel.toFixed(0)} deg`);
  keel.c.mainUp = 0; keel.c.furl = 0; wx.tws = 5; sail(keel, wx, 40); check('and rights herself with the sails down', Math.abs(keel.out.heel) < 8, `${keel.out.heel.toFixed(0)} deg`); }

// fore and aft trim: driven hard she may put her bow down a little, but she does not go along on her nose
{ const go = (id, twa, crew = {}, tws = 22) => { const S = SAILING[id], b = new Boat(id, S), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }); b.setCrew({ n: S.crewIn?.n || 2, at: 'windward', ...crew }); b.reset({ heading: 360 - twa, speed: 3 }); b.prepare(tws); Object.assign(b.c, { helm: 'wind', target: twa }); let p = 0, v = 0; sail(b, wx, 50, (s) => { if (s >= 30) { p += b.out.pitch / 1200; v += b.out.bsp / 1200; } }); return { p, v, b }; };
  for (const id of Object.keys(SAILING)) { const r = [55, 100, 150].map((a) => go(id, a).p); check(`${id} is not pressed onto her bow in 22 kn`, Math.min(...r) > -1 && Math.max(...r) < 1.5, `${r.map((x) => x.toFixed(1)).join(', ')} deg close-hauled, reaching and running, + bow up`); }
  const at = (id, along) => go(id, 110, { along }), [aft, fwd] = [0.1, 0.8].map((x) => at('mono25', x)), own = at('mono25', null), [ca, cf] = [0.1, 0.8].map((x) => at('cruisingcat51', x));
  check('the crew trim her by where they sit, a light boat much more than a big one', aft.p - fwd.p > 1.5 && ca.p > cf.p && ca.p - cf.p < 0.5 && fwd.p < -1, `Monohull 25 from ${fwd.p.toFixed(1)} to ${aft.p.toFixed(1)} deg, Cruising cat 51 from ${cf.p.toFixed(1)} to ${ca.p.toFixed(1)}`);
  check('ploughing along bow-down she is slower', fwd.v < own.v - 0.03, `${fwd.v.toFixed(2)} and ${own.v.toFixed(2)} kn`);
  const [blow, light] = [22, 6].map((w) => go('cruisingcat46a', 50, {}, w).b.crew.s); check('left to choose, the crew sit further aft in a blow than in a light wind', blow < light - 0.1, `${blow.toFixed(2)} and ${light.toFixed(2)} m from the stern`); }

// broaching: too much sail on a reach, in a gust
{ const gust = (id, set, twa, tws, top, crew, sea) => { const S = SAILING[id], b = new Boat(id, S), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: !sea, sea: sea || 'bay' }), r = { heel: 0, up: 180, grip: 1, before: 0 };
    b.reset({ heading: 360 - twa, speed: 3 }); Object.assign(b.c, { helm: 'wind', target: twa, headsail: S.headsails.findIndex((h) => h.id === set) }); sail(b, wx, 40, () => { b.auto.reefT = 0; }); r.before = b.broaches; b.c.autoTrim = crew;
    for (let i = 0; i < 60 * 60; i++) { const t = i / 60; wx.tws = (t < 2 ? tws + ((top - tws) * t) / 2 : t < 14 ? top : t < 20 ? top - ((top - tws) * (t - 14)) / 6 : tws) * KN; wx.step(1 / 60); b.step(1 / 60, wx); r.heel = Math.max(r.heel, Math.abs(b.out.heel)); r.up = Math.min(r.up, Math.abs(b.out.twa)); r.grip = Math.min(r.grip, b.out.grip); }
    return Object.assign(r, { n: b.broaches, b }); }, say = (r) => `rounds up to ${r.up.toFixed(0)} deg, heel ${r.heel.toFixed(0)} deg, rudder grip down to ${(r.grip * 100).toFixed(0)}%`;
  for (const [id, set] of [['mono25', 'genoa'], ['mono26', 'spinnaker'], ['dinghy15', 'spinnaker'], ['mono54a', 'gennaker']]) {
    const r = gust(id, set, 100, 14, 27, false); check(`${id} broaches in a 27 kn gust with the sheets held`, r.before === 0 && r.n === 1 && r.up < 85 && r.grip < 0.5, say(r));
    check(`   and sails on once it has passed`, !r.b.wild && !r.b.capsized && Math.abs(r.b.out.twa - 100) < 5 && Math.abs(r.b.out.heel) < 25, `${r.b.out.twa.toFixed(0)} deg to the wind, heel ${Math.abs(r.b.out.heel).toFixed(0)} deg`); }
  for (const [id, set] of [['mono26', 'spinnaker'], ['mono54a', 'gennaker']]) { const r = gust(id, set, 100, 14, 26, true); check(`${id} does not when the crew eases`, r.n === 0 && r.up > 90, say(r)); }
  { const r = gust('mono26', 'spinnaker', 100, 10, 14, false); check('mono26 keeps her rudder in a moderate gust', r.n === 0 && r.grip > 0.6, say(r)); }
  { const r = gust('cruisingcat48', 'gennaker', 100, 14, 26, false); check('cruisingcat48 stays on course in the same gust', r.n === 0 && r.up > 95, say(r)); }
  { const r = gust('mono26', 'spinnaker', 135, 18, 30, false, 'open'); check('mono26 broaches off a quartering sea', r.n >= 1 && r.up < 100, say(r)); }
  for (const id of Object.keys(SAILING).filter((k) => SAILING[k].mono)) { const b = bare(id), a = (90 * Math.PI) / 360; b.q = [0, 0, Math.sin(a), Math.cos(a)]; b._rot(); sail(b, calm(), 30); check(SAILING[id].unballasted ? `${id} knocked flat stays capsized` : `${id} knocked flat comes back up`, SAILING[id].unballasted ? b.capsized : !b.capsized && Math.abs(b.out.heel) < 5); }
}

// symmetric spinnakers
{ const at = (id, angle, set) => settle(id, SAILING[id], { tws: 12, angle, set, seconds: 70 });
  for (const id of ['mono25', 'mono48', 'mono60', 'cruisingcat48']) { const S = SAILING[id], others = (a) => Math.max(...S.headsails.filter((h) => !h.pole).map((h) => at(id, a, h.id).bsp)), k = at(id, 170, 'symmetric').bsp, o = others(170);
    check(`${id} runs faster under a symmetric spinnaker`, k > o + 0.1, `${k.toFixed(2)} against ${o.toFixed(2)} kn at 170 deg`); }
  { const k = at('mono48', 90, 'symmetric').bsp, g = at('mono48', 90, 'gennaker').bsp; check('but the gennaker is the faster sail on a reach', g > k + 0.1, `${g.toFixed(2)} against ${k.toFixed(2)} kn`); }
  const ride = (id, set) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 210, speed: 3 }); Object.assign(b.c, { helm: 'wind', target: 150, headsail: SAILING[id].headsails.findIndex((h) => h.pole) }); sail(b, wx, 50); if (set) { b.c.autoTrim = false; set(b.c); sail(b, wx, 40); } return [b, wx]; };
  const [good] = ride('mono48', () => {}), [fore] = ride('mono48', (c) => { c.pole = 5; }), [aft] = ride('mono48', (c) => { c.pole = 75; });
  check('a pole square to the wind is faster than one too far forward or aft', good.out.bsp > fore.out.bsp + 0.05 && good.out.bsp > aft.out.bsp + 0.05, `${good.out.bsp.toFixed(2)} kn, forward ${fore.out.bsp.toFixed(2)}, aft ${aft.out.bsp.toFixed(2)}`);
  check('and pulled too far aft the luff curls', aft.sails.jib.luff > good.sails.jib.luff + 0.1, `luff ${good.sails.jib.luff.toFixed(2)} to ${aft.sails.jib.luff.toFixed(2)}`);
  for (const id of ['mono25', 'cruisingcat48']) { const [b, wx] = ride(id), from = b.poleSide; b.c.target = -150; let passed = false; sail(b, wx, 60, () => { if (Math.abs(b.poleSide) < 0.1) passed = true; }); check(`${id} gybes her spinnaker on to the other side`, from === 1 && b.poleSide === -1 && passed && Math.abs(b.out.twa + 150) < 6 && !b.wild, `${b.out.twa.toFixed(0)} deg`); }
  { const [b] = ride('mono25', (c) => { c.pole = 90; }); check('a pole stops short of the shrouds', b.pole === 61 && SAILING.mono48.headsails.find((h) => h.pole).pole.max === 75, `${b.pole.toFixed(0)} deg`); }
  check('only the two sprit boats go without', Object.keys(SAILING).filter((k) => !SAILING[k].headsails.some((h) => h.pole)).join() === 'mono26,dinghy15');
  const K = SAILING.mono25.headsails.find((h) => h.pole), T = (h) => checkSailing({ ...TEMPLATE, headsails: [TEMPLATE.headsails[0], h] }); check('an imported boat may bring one, if its pole is described', T(K) === null && T({ ...K, pole: undefined }) !== null); }

// heavy weather: storm sails, a drogue and a sea anchor
{ const tri = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, flat = (h) => tri(h.tack, h.head, h.clew), all = Object.keys(SAILING).filter((k) => !SAILING[k].unballasted), J = (S) => S.headsails.at(-1);
  check('every boat but the dinghy has storm sails, once each', all.every((k) => SAILING[k].trysail && SAILING[k].headsails.filter((h) => h.kind === 'storm').length === 1 && J(SAILING[k]).kind === 'storm') && !SAILING.dinghy15.trysail && !SAILING.dinghy15.headsails.some((h) => h.kind === 'storm'));
  check('storm jibs are within the racing rules, and cut to their area', all.every((k) => { const S = SAILING[k], h = J(S), I = S.headsails[0].head[0] - S.hull.deck; return h.area <= 0.05 * I * I + 0.06 && Math.hypot(h.head[0] - h.tack[0], h.head[1] - h.tack[1]) <= 0.65 * I && Math.abs(flat(h) - h.area) < 0.1; }));
  check('and so are the trysails', all.every((k) => { const S = SAILING[k], M = S.main, Y = S.trysail; return Y.area <= 0.175 * (M.head[0] - M.neck[0]) * (M.neck[1] - M.clew[1]) + 0.06 && Math.abs(flat(Y) - Y.area) < 0.1 && Y.head[0] < M.head[0]; }), all.filter((k) => Math.abs(flat(SAILING[k].trysail) - SAILING[k].trysail.area) >= 0.1).join(' '));
  check('no polar sends the crew for the storm jib', Object.entries(POLARS).every(([k, P]) => P.sail.flat().every((i) => (SAILING[k] || versions()[k][1]).headsails[i].kind !== 'storm')));
  const gale = (id, tws, twa = 110) => { const wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }), b = new Boat(id, SAILING[id]), crew = new Crew(b); b.reset({ heading: 360 - twa, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.prepare(tws); crew.holdWind(twa); return { b, wx, crew, run: (s) => { for (let i = 0; i < s * 60; i++) { wx.step(1 / 60); crew.update(1 / 60); b.step(1 / 60, wx); } } }; };
  for (const id of ['mono48', 'cruisingcat48']) {
    const R = gale(id, 25), { b, wx, crew } = R, up = () => `${b.tryUp > 0.9 ? 'trysail' : b.hoisted > 0.9 ? 'main' : 'nothing'} + ${b.unfurled > 0.4 ? SAILING[id].headsails[b.c.headsail]?.id : 'nothing'}`, seen = []; R.run(20); seen.push(up()); wx.tws = 41 * KN; R.run(70); seen.push(up()); wx.tws = 52 * KN; R.run(90); seen.push(up()); wx.tws = 38 * KN; R.run(90); seen.push(up()); wx.tws = 20 * KN; R.run(90); seen.push(up());
    check(`${id}: the crew set storm sails as it blows up, and put them away after`, /^main \+ (?!storm)/.test(seen[0]) && seen[1] === 'main + storm' && seen[2] === 'trysail + storm' && seen[3] === 'main + storm' && /^main \+ (?!storm)/.test(seen[4]), seen.join(', '));
    const Q = gale(id, 45), E = Q.b.drag; Q.crew.furlAll(); Q.run(60); const free = Q.b.out.bsp; check(`${id}: nothing streamed at anchor`, (Q.b.tackle.state = 'down', Q.crew.stream(Q.wx, 'drogue') !== null) && (Q.b.tackle.state = 'stowed', true));
    Q.crew.stream(Q.wx, 'drogue'); Q.run(120); const slow = Q.b.out.bsp; check(`${id}: a drogue slows her by a third or more under bare poles, and she still answers the helm`, E.set && slow < 0.68 * free && slow > 1 && Math.abs(Math.abs(Q.b.out.twa) - 165) < 8, `${free.toFixed(1)} to ${slow.toFixed(1)} kn, ${(E.mean / 1000).toFixed(1)} kN`);
    check(`${id}: no anchor while it is out`, /drogue/.test(Q.crew.anchor(Q.wx) || '')); Q.crew.recover(Q.wx); Q.run(200); check(`${id}: and it comes in again`, E.stowed && !Q.crew.job);
    Q.crew.stream(Q.wx, 'chute'); Q.run(330); check(`${id}: a sea anchor holds her head to the wind, drifting about a knot`, E.set && !Q.crew.job && Math.abs(Q.b.out.twa) < 25 && Q.b.out.sog < 2 && Q.b.out.sog > 0.3, `${Q.b.out.twa.toFixed(0)} deg, ${Q.b.out.sog.toFixed(1)} kn, ${(E.mean / 1000).toFixed(1)} kN`);
    Q.crew.holdWind(90); check(`${id}: nothing to steer while she lies to it`, Q.b.c.helm === 'hand'); Q.crew.recover(Q.wx); Q.run(300); check(`${id}: which comes in by its trip line`, E.stowed && !Q.crew.job);
  }
  { const R = gale('mono48', 50); R.b.damage.on = true; R.run(120); check('storm sails stand 50 knots', !R.b.damage.any); R.b.damage.tear('trysail', 0.4); R.run(100); check('and a torn trysail is taken down and patched', R.b.damage.trysail.patched); R.b.damage.dismast(); R.run(2); check('with the mast down there is no trysail', R.b.tryUp === 0 && !R.b.c.trysail); }
  { const R = gale('dinghy15', 45); check('the dinghy has neither drogue nor storm jib to set', R.crew.stream(R.wx, 'drogue') !== null && R.crew.storm === -1 && !R.crew.gale); R.run(5); }
}

// whisker poles: wing on wing
{ const run = (id, { target = 172, whisker = null, tws = 12, set = 0, seconds = 60 } = {}) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 360 - target, speed: 3 }); Object.assign(b.c, { helm: 'wind', target, headsail: set, whisker }); sail(b, wx, seconds); return [b, wx]; };
  for (const id of ['mono25', 'mono48', 'mono60', 'dinghy15']) { const [off] = run(id, { whisker: false }), [on] = run(id);
    check(`${id} runs faster wing on wing`, on.wing === -Math.sign(on.boom) && on.jib * on.boom < 0 && off.jib * off.boom > 0 && on.out.bsp > off.out.bsp + 0.1, `${on.out.bsp.toFixed(2)} against ${off.out.bsp.toFixed(2)} kn`); }
  { const [b, wx] = run('mono25'), from = b.wing; let down = false; b.c.target = -172; sail(b, wx, 60, () => { if (b.whisker.out === 0) down = true; }); check('in a gybe the pole comes down and goes up the other side', from && b.wing === -from && down && b.jib * b.boom < 0 && !b.wild);
    b.c.target = -100; sail(b, wx, 40); check('and is stowed when she comes up to a reach', b.whisker.out === 0 && !b.wing && b.jib * b.boom > 0 && b.sails.jib.luff < 0.2); }
  { const [b] = run('mono25', { target: 120, whisker: true }); check('held out too close to the wind, the sail falls in', b.wing && b.sails.jib.luff > 0.5, `${b.out.awa.toFixed(0)} deg apparent, luff ${b.sails.jib.luff.toFixed(2)}`); }
  { const b = new Boat('mono25', SAILING.mono25), J = SAILING.mono25.headsails[1], [m, e] = b.whiskerAt(J, b.whiskerMin(J), 1), a = Math.atan2(e[0], e[2] - m[2]) * 180 / Math.PI; check('a whisker pole stops short of the shrouds', a <= 61 && a > 55, `${a.toFixed(0)} deg`); }
  for (const id of Object.keys(SAILING).filter((k) => !SAILING[k].mono)) { const [no] = run(id, { whisker: false }), [out, wx] = run(id, { whisker: true }), crew = new Crew(out); crew.autoSail = false; crew.want = 0; out.c.whisker = false; crew.update(1 / 60); const say = crew.advice();
    check(`${id} carries no whisker pole, even set to Out, and is not told to`, !crew.polable && out.whisker.out === 0 && !out.wing && out.jib * out.boom > 0 && Math.abs(out.out.bsp - no.out.bsp) < 0.01 && !/pol(e|ing)/i.test(say?.[0] || ''), `${out.out.bsp.toFixed(2)} kn, ${say?.[0] || 'no advice'}`); }
  { const own = (S) => new Boat('own', S).takesPole(S.headsails[0]); check('an imported boat has one if she is a monohull', own(TEMPLATE) && !own(SAILING.cruisingcat48) && checkSailing(TEMPLATE) === null); }
  { const [b] = run('mono48', { whisker: false }), crew = new Crew(b); crew.autoSail = false; crew.want = 0; crew.update(1 / 60); const say = crew.advice(); check('a monohull whose pole is stowed is told to use it', /Pole it out/.test(say?.[0] || ''), say?.[0]); }
  check('a light sail is not poled out', !run('mono48', { set: 1, whisker: true })[0].wing);
  check('a limit that makes no sense is refused', checkSailing({ ...TEMPLATE, poleMax: 61 }) === null && checkSailing({ ...TEMPLATE, whiskerMax: 200 }) !== null); }

// seas that cross, seas as reported, and currents
{ const make = (o) => new Weather({ tws: 20 * KN, from: 0, gust: 0, sea: 'open', ...o });
  const tall = (wx) => { let s = 0, n = 0; for (let t = 0; t < 400; t++) for (const x of [0, 170, 390]) { wx.t = t * 1.7; s += wx.water(x, 80, {}).h ** 2; n++; } return 4 * Math.sqrt(s / n); };
  for (const mix of ['regular', 'crossing', 'confused']) { const wx = make({ mix }), h = tall(wx); check(`${mix} seas are as high as they say`, Math.abs(h / wx.hs - 1) < 0.15, `${h.toFixed(2)} m measured, ${wx.hs.toFixed(2)} m stated`); }
  const ride = (mix, x) => { const b = new Boat('cruisingcat48', SAILING.cruisingcat48), wx = make({ mix }); b.reset({ x, heading: 305, speed: 4 }); b.c.helm = 'wind'; b.c.target = 55; let n = 0, v = 0, r = 0, r2 = 0; sail(b, wx, 150, (s) => { if (s < 40) return; n++; v += b.out.bsp; r += b.out.heel; r2 += b.out.heel ** 2; }); return { v: v / n, roll: Math.sqrt(r2 / n - (r / n) ** 2) }; };
  const from = [0, 200, 900], mean = (mix) => from.map((x) => ride(mix, x)).reduce((m, q) => ({ v: m.v + q.v / from.length, roll: m.roll + q.roll / from.length }), { v: 0, roll: 0 });      // from three places in it: how much she rolls depends on the waves she happens to meet
  const a = mean('regular'), c = mean('confused'); check('a confused sea rolls her more and slows her', c.roll > 1.3 * a.roll && c.v < 0.99 * a.v, `roll ${a.roll.toFixed(1)} to ${c.roll.toFixed(1)} deg, ${a.v.toFixed(1)} to ${c.v.toFixed(1)} kn`);
  // the water a hull carries with her is the sea's: it goes up and down with the waves and tilts with their faces, and takes her with it (step, in boat.js)
  const cross = (id, twa) => { const b = new Boat(id, SAILING[id]), wx = make({ mix: 'confused' }), o = {}; b.reset({ heading: 360 - twa, speed: 4 }); b.c.helm = 'wind'; b.c.target = twa; let n = 0, v = 0, back = 0, off = 0, top = 0;
    sail(b, wx, 150, (s) => { if (s < 40) return; n++; v += b.out.bsp; if (b.v[2] > 0) back++; const d = b.p[1] - wx.water(b.p[0], b.p[2], o).h; off += d * d; top = Math.max(top, d); }); return { v: v / n, back: back / n, off: Math.sqrt(off / n), top }; };
  const m = cross('mono48', 55); check('a monohull keeps her way to windward through a confused sea', m.v > 5 && m.back < 0.02, `${m.v.toFixed(1)} kn, going astern ${(100 * m.back).toFixed(0)}% of the time`);
  check('and rides it: she is never thrown clear of the water', m.off < 0.4 && m.top < 1.6, `${m.off.toFixed(2)} m from the surface on average, ${m.top.toFixed(1)} m above it at most`);
  const r = cross('cruisingcat48', 110); check('a cross sea dead ahead does not stop a catamaran reaching across the main one', r.v > 6, `${r.v.toFixed(1)} kn`);
  const wx = make({}); wx.at = [900, -400]; wx.t = 50; const h0 = wx.water(900, -400, {}).h; wx.setMix('confused'); wx.waveFrom = 70; wx._waves(0); check('the water does not jump when the seas change direction', Math.abs(wx.water(900, -400, {}).h - h0) < 1e-6);
  const live = make({}); live.live = { own: { hs: 1.6, period: 5.5, from: 10 }, swell: { hs: 2, period: 12, from: 200 } }; live._waves(1); check('reported waves and swell come out at the reported height', Math.abs(live.seas[0].hs - 1.6) < 0.15 && Math.abs(live.seas[1].hs - 2) < 0.1, live.seas.map((s) => s.hs.toFixed(2)).join(' and ') + ' m');
  live.lee = { own: { open: 0, length: 800 }, swell: { open: 0, length: 800 } }; live._waves(1); check('land to windward shelters her', live.hs < 0.5, `${live.hs.toFixed(2)} m`); }
{ const b = bare('cruisingcat48'), wx = calm(); wx.flow = [1, 0]; sail(b, wx, 60); check('a boat adrift goes with the current', Math.abs(b.p[0] - 60) < 3 && Math.abs(b.out.sog - 1 / KN) < 0.15 && Math.abs(b.out.cog - 90) < 4, `${b.p[0].toFixed(0)} m in 60 s at 1 m/s`);
  const go = (flow) => { const b = new Boat('cruisingcat48', SAILING.cruisingcat48), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true }); wx.flow = flow; b.reset({ heading: 270, speed: 3 }); b.c.helm = 'heading'; b.c.target = 270; sail(b, wx, 90); return b.out; };
  const still = go([0, 0]), with_ = go([0, 1]), over = go([0, -1]); check('a current towards the wind freshens it, one away from it eases it', over.tws > still.tws + 1.5 && with_.tws < still.tws - 1.5, `${with_.tws.toFixed(1)}, ${still.tws.toFixed(1)}, ${over.tws.toFixed(1)} kn`); }

// sail controls, trimmed by hand
{ const go = (id, tws, set) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 315, speed: 3 }); Object.assign(b.c, { helm: 'wind', target: 45 }); sail(b, wx, 40); b.c.autoTrim = false; set(b.c, b); sail(b, wx, 60); return { vmg: b.out.vmg, heel: Math.abs(b.out.heel), load: b.load, twist: b.shape.main.twist }; };
  const full = (c) => Object.assign(c, { outhaul: 0, backstay: 0, cunningham: 0 }), flat = (c) => Object.assign(c, { outhaul: 1, backstay: 1, cunningham: 1 });
  const lf = go('mono25', 6, full), lt = go('mono25', 6, flat); check('in light air a full sail goes better to windward than a flat one', lf.vmg > lt.vmg * 1.03, `${lf.vmg.toFixed(2)} against ${lt.vmg.toFixed(2)} kn`);
  const hf = go('mono25', 21, full), ht = go('mono25', 21, flat); check('in a blow, outhaul, backstay and Cunningham on make her heel less', ht.heel < hf.heel - 2, `${hf.heel.toFixed(0)} to ${ht.heel.toFixed(0)} deg`);
  const under = go('cruisingcat48', 16, (c) => { c.car = Math.min(c.mainSheet, 28); c.vang = 1; }), down = go('cruisingcat48', 16, (c) => { c.car = 0; c.vang = 0; }); check('traveller down with the vang off twists the main open and eases the load', down.twist > under.twist + 5 && down.load < under.load, `twist ${under.twist.toFixed(0)} to ${down.twist.toFixed(0)} deg, load ${under.load.toFixed(2)} to ${down.load.toFixed(2)}`);
  const vang = go('cruisingcat48', 16, (c) => { c.car = 0; c.vang = 1; }); check('the vang holds the leech closed when the traveller is down', vang.twist < down.twist * 0.4, `${vang.twist.toFixed(1)} against ${down.twist.toFixed(1)} deg`);
  const C = { mainSheet: 20, jibSheet: 12, car: 20, vang: 0.5, outhaul: 0, backstay: 0, cunningham: 0 }, fwd = shapeOf({ ...C, lead: 1 }).jib, aft = shapeOf({ ...C, lead: -1 }).jib; check('headsail cars aft flatten the foot and open the leech; forward does the opposite', aft.twist > 0 && fwd.twist < 0 && aft.depth < fwd.depth);
  const o = {}, bare0 = sailForce('main', 30, 16, 1, o).luff, cun = sailForce('main', 30, 16, 1, {}, 0, 1); check('a Cunningham pulled on lets the main fill at a smaller angle', cun.luff < bare0, `luff ${bare0.toFixed(2)} to ${cun.luff.toFixed(2)}`); }

// boats imported from git, and the template for them
{ const want = {
    'github.com/someone/my-boat': 'https://raw.githubusercontent.com/someone/my-boat/HEAD/',
    'https://github.com/someone/my-boat.git': 'https://raw.githubusercontent.com/someone/my-boat/HEAD/',
    'git@github.com:someone/my-boat.git': 'https://raw.githubusercontent.com/someone/my-boat/HEAD/',
    'someone/my-boat': 'https://raw.githubusercontent.com/someone/my-boat/HEAD/',
    'https://github.com/someone/boats/tree/dev/boats/sloop': 'https://raw.githubusercontent.com/someone/boats/dev/boats/sloop/',
    'https://github.com/someone/boats/blob/main/sloop/boat.json': 'https://raw.githubusercontent.com/someone/boats/main/sloop/',
    'https://gitlab.com/someone/my-boat': 'https://gitlab.com/someone/my-boat/-/raw/HEAD/',
    'https://example.org/boats/sloop/boat.json': 'https://example.org/boats/sloop/',
  };
  const wrong = Object.entries(want).filter(([k, v]) => rawBase(k) !== v);
  check('links to a repository become the address of its raw files', !wrong.length, wrong.map(([k]) => `${k} -> ${rawBase(k)}`).join('; '));
  check('the boat template\'s sailing specification is complete', checkSailing(TEMPLATE) === null, checkSailing(TEMPLATE));
  check('a specification with a part missing is refused', checkSailing({ ...TEMPLATE, keel: undefined }) !== null && checkSailing({ ...TEMPLATE, headsails: [{ ...TEMPLATE.headsails[0], kind: 'kite' }] }) !== null);
  const r = settle('example30', TEMPLATE, { tws: 12, angle: 45, set: 'genoa', seconds: 70 });
  check('the template boat sails to windward like a 30-footer', r.bsp > 5 && r.bsp < 6.8 && Math.abs(r.heel) > 8 && Math.abs(r.heel) < 25, `${r.bsp.toFixed(2)} kn, heel ${Math.abs(r.heel).toFixed(0)} deg`);
  check('and her polars agree with her physics', Math.abs(TEMPLATE_POLARS.speed[3][1] - r.bsp) < 0.25, `${TEMPLATE_POLARS.speed[3][1]} against ${r.bsp.toFixed(2)} kn` + (Math.abs(TEMPLATE_POLARS.speed[3][1] - r.bsp) < 0.25 ? '' : ': make them again (boat-template/AGENTS.md)'));
}

// air and water that have to catch up with a sail or a foil: flowLag in aero.js
{ const on = sailForce('jib', 27, 11, 1, {}), off = sailForce('jib', 27, 11, 1, {}, 0, 0, { a: 16, sep: 0.6 }); check('a sail the air has been shaken off lifts less and drags more', off.cl < 0.7 * on.cl && off.cd > on.cd, `lift ${on.cl.toFixed(2)} to ${off.cl.toFixed(2)}, drag ${on.cd.toFixed(3)} to ${off.cd.toFixed(3)}`);
  const run = sailForce('main', 170, 87, 1, {}), run1 = sailForce('main', 170, 87, 1, {}, 0, 0, { a: 83, sep: 1 }); check('but square to the wind there was nothing to lose', run1.cl === run.cl && run1.cd === run.cd);
  // a sail of 3 m chord; wind in m/s. Returns how much lets go and how long it takes to come back
  const shake = (V, by, over) => { const m = { a: null, sep: 0 }, dt = 1 / 60, tr = (V * dt) / 3; let a = 16, most = 0, t = 0; for (let i = 0; i < 300; i++) flowLag(m, a, tr, 0, FLOW.sail); for (let i = 0; i < over * 60; i++) { a += by / (over * 60); most = Math.max(most, flowLag(m, a, tr, 0, FLOW.sail)); } while (m.sep > 0.1 && t < 99) { flowLag(m, a, tr, 0, FLOW.sail); t += dt; } return { most, t }; };
  const slow = shake(10, 20, 10), quick = shake(10, 20, 0.2), light = shake(3, 20, 0.2);
  check('the air keeps up with a sail moved slowly, and lets go of one thrown about', slow.most === 0 && quick.most > 0.4, `${slow.most.toFixed(2)} of it off after 20 deg in 10 s, ${quick.most.toFixed(2)} in a fifth of a second`);
  check('it is back in a moment in a breeze, and takes seconds in light air', quick.t < 2.5 && light.t > 2.5 * quick.t, `${quick.t.toFixed(1)} s at 10 m/s, ${light.t.toFixed(1)} s at 3`);
  const most = FLOW.sail.most, mk = () => { const b = new Boat('mono48', SAILING.mono48), wx = new Weather({ tws: 6 * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 300, speed: 3 }); b.c.helm = 'wind'; b.c.target = 60; sail(b, wx, 80); return [b, wx]; };
  // sheets worked in and out by so many degrees every two seconds, for a minute
  const pump = (by, lag) => { FLOW.sail.most = lag ? most : 0; const [b, wx] = mk(); b.c.autoTrim = false; const m0 = b.c.mainSheet, j0 = b.c.jibSheet; let v = 0, n = 0; for (let i = 0; i < 3600; i++) { const d = by * Math.sin((Math.PI * i) / 60); b.c.mainSheet = m0 + d; b.c.car = Math.min(b.c.mainSheet, b.carMax); b.c.jibSheet = j0 + d; wx.step(1 / 60); b.step(1 / 60, wx); v += b.out.bsp; n++; } FLOW.sail.most = most; return v / n; };
  { const [b] = mk(), f = b.flow; check('left alone in flat water, air and water stay on every sail and foil', Math.max(b.sails.main.flow.sep, b.sails.jib.flow.sep, f.keel[0].sep, f.rudder[0].sep) < 0.005 && Math.abs(pump(0, true) - pump(0, false)) < 0.005); }
  const still = pump(0, true), nudge = pump(3, true), work = pump(10, true), table = pump(10, false);
  check('small changes of trim cost next to nothing', nudge > still - 0.05, `${still.toFixed(2)} to ${nudge.toFixed(2)} kn`);
  check('sheets worked hard in and out cost more than the bad trim alone', work < table - 0.1 && table < still, `${still.toFixed(2)} kn steady, ${table.toFixed(2)} by the tables, ${work.toFixed(2)} with the air shaken off`);
  // coasting at so many m/s, the helm thrown hard over until the rudder stalls, then most of it taken off again
  const helm = (v) => { const b = bare('mono48'), wx = calm(); b.v = [0, 0, -v]; sail(b, wx, 1); b.wheel = 1; sail(b, wx, 1.2); const off = b.flow.rudder[0].sep; b.wheel = 0.25; let t = 0; sail(b, wx, 12, () => { if (b.flow.rudder[0].sep > 0.1) t += 1 / 60; }); return { off, t }; };
  const crawl = helm(1), fast = helm(4.5); check('a rudder that stalled takes hold again in a moment at speed, and slowly at a crawl', fast.off > 0.5 && fast.t < 1.5 && crawl.t > 2.5 * fast.t, `${fast.t.toFixed(1)} s at 9 kn, ${crawl.t.toFixed(1)} s at 2`);
  const tack = (tws) => { const b = new Boat('mono48', SAILING.mono48), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 315, speed: 3 }); b.c.helm = 'wind'; b.c.target = 45; sail(b, wx, 60); b.c.target = -45; let off = 0, t = 0; sail(b, wx, 60, () => { const s = b.sails.jib.flow.sep; if (s > 0.1) t += 1 / 60; off = Math.max(off, s); }); return { off, t }; };
  const breeze = tack(16), airs = tack(6); check('a tack shakes the air off the headsail, for longer in light air', breeze.off > 0.5 && airs.off > 0.5 && airs.t > 1.4 * breeze.t, `${breeze.t.toFixed(1)} s in 16 kn, ${airs.t.toFixed(1)} s in 6`);
}

// battens: a tack in light air leaves a main's full-length ones curved the old way, until a tug on the sheet pops them through
{ const tack = (id, tws, crew) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 315, speed: 3 }); b.c.helm = 'wind'; b.c.target = 45; sail(b, wx, 90); b.c.target = -45; let most = 0; sail(b, wx, 40, () => { if (!crew) b.auto.pop = -1e9; most = Math.max(most, b.sails.main.aback); }); return { b, wx, most, left: b.sails.main.aback }; };
  const airs = tack('perfcat46', 4), breeze = tack('perfcat46', 11), crew = tack('perfcat46', 4, true), m = airs.b.sails.main;
  check('after a tack in light air a catamaran\'s top battens stay curved the old way; in a breeze they go straight through', airs.left > 0.5 && breeze.most > 0.5 && breeze.left === 0, `${(100 * airs.left).toFixed(0)}% of the main aback in 4 kn after 40 s`);
  const v = airs.b.out.bsp; airs.b.c.autoTrim = false; airs.b.c.mainSheet -= 4; sail(airs.b, airs.wx, 0.25); const popped = m.aback; airs.b.c.mainSheet += 4; sail(airs.b, airs.wx, 20);
  check('   a tug on the mainsheet pops them, and she picks up', popped < 0.1 && airs.b.out.bsp > v + 0.2, `${(100 * popped).toFixed(0)}% left, ${v.toFixed(2)} to ${airs.b.out.bsp.toFixed(2)} kn`);
  check('   with Crew trims on, the crew gives it', crew.left === 0 && crew.most > 0.5);
  check('a main that rolls into the mast has no battens to stick, short ones do not stick', battensOf(SAILING.mono54b).n === 0 && battensOf(SAILING.mono60).n === 0 && tack('mono54b', 4).most === 0 && tack('mono25', 4).most === 0);
  const ease = (B) => sailForce('main', 40, 33, 1, {}, 0, 0, null, 0, B && { hold: battenHold(B), aback: 0 }), none = ease(null), full = ease({ n: 6, full: 6 });
  check('eased till it luffs, a fully battened main draws more and flogs less than one without', full.cl > none.cl && full.cd < none.cd && full.flog < 0.6 * none.flog && none.flog === none.luff, `cl ${none.cl.toFixed(2)} to ${full.cl.toFixed(2)}, flog ${none.flog.toFixed(2)} to ${full.flog.toFixed(2)}`);
}

// two rudders, splayed, on the beamy monohulls
{ const two = Object.keys(SAILING).filter((k) => SAILING[k].mono && SAILING[k].rudder.twin), sides = (id) => new Boat(id, SAILING[id]).rudderSides.length;
  check('the Monohull 54 B and the Monohull 60 steer with two rudders, the other monohulls with one', two.join() === 'mono54b,mono60' && sides('mono60') === 2 && sides('mono48') === 1 && sides('mono54a') === 1 && sides('cruisingcat48') === 2);
  const lean = (deg) => { const b = bare('mono54b'), a = (deg * Math.PI) / 360; b.q = [0, 0, Math.sin(a), Math.cos(a)]; b._rot(); b.v = [0, 0, -4]; sail(b, calm(), 0.02); const lee = b.out.heel > 0 ? 1 : 0; return [b.dipped[lee], b.dipped[1 - lee], b.out.heel]; };
  const level = lean(0), over = lean(22); check('upright both are under; heeled, the leeward one goes deeper and the windward one lifts out', Math.min(level[0], level[1]) > 0.9 && over[0] > 1.1 && over[1] < 0.75 && Math.abs(Math.abs(over[2]) - 22) < 2, `at 22 deg, ${over[0].toFixed(2)} of the leeward blade's span under and ${over[1].toFixed(2)} of the windward one's`);
  const lone = { ...SAILING.mono54b, rudder: { draft: 1.9, chord: 0.63, s: 1.6 } };
  // reaching under a Code 0 in 14 kn, then 28 kn with the sheets held
  const blow = (S) => { const b = new Boat('mono54b', S), wx = new Weather({ tws: 14 * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 260, speed: 3 }); Object.assign(b.c, { helm: 'wind', target: 100, headsail: S.headsails.findIndex((h) => h.kind === 'code0') }); sail(b, wx, 40, () => { b.auto.reefT = 0; }); const v = b.out.bsp; b.c.autoTrim = false; wx.tws = 28 * KN; let grip = 1, heel = 0, up = 180; sail(b, wx, 14, () => { grip = Math.min(grip, b.out.grip); heel = Math.max(heel, Math.abs(b.out.heel)); up = Math.min(up, Math.abs(b.out.twa)); }); return { v, grip, heel, up }; };
  const A = blow(SAILING.mono54b), B = blow(lone); check('pressed hard, two rudders keep their grip where a single one of the same boat would lose it', A.grip > B.grip + 0.15 && A.up >= B.up - 1, `grip down to ${(A.grip * 100).toFixed(0)}% against ${(B.grip * 100).toFixed(0)}%, rounds up to ${A.up.toFixed(0)} against ${B.up.toFixed(0)} deg, heel ${A.heel.toFixed(0)} and ${B.heel.toFixed(0)} deg`);
  check('and cost her next to nothing when she is not', Math.abs(A.v - B.v) < 0.15, `${A.v.toFixed(2)} against ${B.v.toFixed(2)} kn`);
  check('a boat brought in may have twin rudders, if they are described', checkSailing({ ...TEMPLATE, rudder: { ...TEMPLATE.rudder, twin: { x: 1, cant: 15 } } }) === null && checkSailing({ ...TEMPLATE, rudder: { ...TEMPLATE.rudder, twin: { x: 1 } } }) !== null);
}

// a crew caught with everything up in 25 kn reefs, rather than broaching for ever
for (const [tws, angle] of [[20, 75], [25, 135]]) { const b = new Boat('mono25', SAILING.mono25), wx = new Weather({ tws: tws * KN, from: 0, gust: 0, flat: true }); b.reset({ heading: 360 - angle, speed: tws * 0.2 }); b.c.helm = 'wind'; b.c.target = angle; b.c.headsail = angle > 100 ? 1 : 0;
  sail(b, wx, 90); const n0 = b.broaches; sail(b, wx, 60); check(`the Monohull 25's crew gets her under control in ${tws} kn at ${angle} deg with full sail up`, b.c.reef > 0 && b.broaches === n0 && !b.wild && Math.abs(Math.abs(b.out.twa) - angle) < 8, `reef ${b.c.reef}, ${b.broaches} broaches, ${b.out.bsp.toFixed(1)} kn`); }

// water aboard
{ const go = (id, set, secs, o = {}) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: set.tws * KN, from: 0, gust: 0.3, sea: set.sea || 'open', flat: !!set.flat }), m = { green: 0, spray: 0, well: 0, deck: 0 }; b.reset({ heading: 310, speed: 3 }); b.c.helm = 'wind'; b.c.target = 50; b.prepare(set.tws); Object.assign(b.wet, o);
    sail(b, wx, secs, () => { const W = b.wet; m.green += W.edge.reduce((t, e) => t + e.green, 0) / 60; m.spray = Math.max(m.spray, W.slam); m.well = Math.max(m.well, W.well.v); m.deck = Math.max(m.deck, W.deck); }); return { b, m }; };
  const f = go('mono54a', { tws: 10, flat: true }, 60).m, g = go('mono54a', { tws: 30 }, 120), c = go('cruisingcat48', { tws: 30 }, 120).m;
  check('in flat water she stays dry', f.green === 0 && f.spray < 0.05 && f.deck < 0.002, `${(1000 * f.deck).toFixed(1)} L on deck`);
  check('beating into a big sea she throws spray and ships water', g.m.green > 1 && g.m.spray > 0.5, `${g.m.green.toFixed(0)} m3 over the rails in two minutes`);
  check('a high-sided catamaran ships far less', c.green < 0.2 * g.m.green, `${c.green.toFixed(1)} m3`);
  const b = g.b, wx = new Weather({ tws: 8 * KN, from: 0, gust: 0, flat: true }); b.wet.below = 0.2; sail(b, wx, 60); const left = b.wet.litres; check('in calm water the deck and cockpit drain and the pump empties her', left.deck < 1 && left.well < 10 && left.below < 140, `${left.below.toFixed(0)} L of 200 left after a minute`);
  b.wet.pump = false; const was = b.wet.below; sail(b, wx, 30); check('with the pump off it stays', Math.abs(b.wet.below - was) < 1e-6); }
for (const id of Object.keys(SAILING)) { const b = bare(id), W = b.wet; if (!W.cabin) { W.below = 0; continue; } W.pump = false; W.below = W.most; sail(b, calm(), 25); const sink = -b.origin()[1];
  check(`${id} as full as she can get sits lower but floats upright`, W.below === W.most && sink > 0.005 && sink < 0.35 * b.spec.hull.deck && Math.abs(b.out.heel) < 6 && !b.capsized, `${(1000 * W.most).toFixed(0)} L, ${(100 * sink).toFixed(0)} cm lower, heel ${b.out.heel.toFixed(0)}`); }

// tides, and taking the ground
{ const d = new Tide(0); d.setRange(4); let lo = 9, hi = -9; for (let t = 0; t < 45000; t += 60) { lo = Math.min(lo, d.at(t)); hi = Math.max(hi, d.at(t)); } check('a 4 m tide rises and falls 4 m', Math.abs(hi - lo - 4) < 0.01);
  d.jump('high'); check('the tide clock finds high water, where the stream is slack', Math.abs(d.at(d.t) - 2) < 0.01 && d.stream().kn < 0.1 && d.next().high === false);
  const level = Array.from({ length: 96 }, (_, i) => 3 * Math.sin((2 * Math.PI * i) / 12.42)), r = new Tide(0); r.follow({ t0: 1000, zone: 0, level, kn: null, to: null }, 1000 + 26.3 * 3600); check('predictions are followed between the hours', Math.abs(r.level - 3 * Math.sin((2 * Math.PI * 26.3) / 12.42)) < 0.06);
  r.rate = 3600; for (let i = 0; i < 400; i++) r.step(1); check('a fast tide clock never runs off the end of the predictions', r.t < 1000 + 95 * 3600 && Math.abs(r.level) <= 3.1); }
for (const id of Object.keys(SAILING)) {
  const b = bare(id), wx = calm(); let depth = 4; wx.bed = () => -depth; sail(b, wx, 5); let peak = 0;
  sail(b, wx, 150, () => { depth = Math.max(-0.3, depth - 4.3 / 100 / 60); peak = Math.max(peak, Math.hypot(...b.v)); }); const high = b.origin()[1], still = Math.hypot(...b.v) + Math.hypot(...b.w), heel = Math.abs(b.out.heel);
  sail(b, wx, 160, () => { depth = Math.min(4, depth + 4.3 / 100 / 60); });
  check(`${id} dries out ${b.spec.mono ? 'on her side' : 'upright'} and floats off again`, high > 0.2 && still < 0.05 && (b.spec.mono ? heel > 10 && heel < 80 : heel < 5) && Math.abs(b.origin()[1]) < 0.05 && Math.abs(b.out.heel) < 1, `stands ${high.toFixed(2)} m up, heeled ${heel.toFixed(0)} deg, peak speed ${peak.toFixed(2)} m/s`);
}
{ const b = new Boat('cruisingcat48', SAILING.cruisingcat48), wx = new Weather({ tws: 14 * KN, from: 0, gust: 0, flat: true }); wx.bed = (x) => Math.min(1.5, -4 + (-x - 40) / 11 + 0.0); b.reset({ heading: 270, speed: 4 }); b.c.helm = 'heading'; b.c.target = 270; let far = 0; sail(b, wx, 90, () => { b.aground = -wx.bed(b.p[0]) < b.draftNow; far = Math.max(far, -b.p[0]); });
  check('a boat sailed at a beach stops on it', Math.hypot(...b.v) < 0.25 && far < 100 && !b.capsized, `${far.toFixed(0)} m, ${Math.hypot(...b.v).toFixed(2)} m/s`);
  const g = bare('cruisingcat48'); g.reset({ heading: 270, speed: 0.6 }); Object.assign(g.c, { headsail: -1, mainUp: 0, autoTrim: false }); g.hoisted = g.unfurled = 0; const cw = calm(), touch = () => { g.aground = -cw.bed(g.p[0]) < g.draftNow; }; cw.bed = (x) => -1.6 + (-x - 6) / 30; g.c.throttle = [0.25, 0.25]; sail(g, cw, 40, touch); const on = -g.p[0], slow = Math.hypot(...g.v);
  g.c.throttle = [-1, -1]; sail(g, cw, 60, touch); check('touching gently, she backs off under engine', slow < 0.2 && -g.p[0] < on - 8, `${on.toFixed(0)} m, then ${(-g.p[0]).toFixed(0)} m`); }

// anchors and moorings
{ const L = 40, H = 8, w = 19, T = 3000, x = reach(T, H, L, w), r = pull(x, H, L, w, 1e9); check('a chain pulled sideways reaches as far as the catenary says', Math.abs(r.T / T - 1) < 0.02, `${x.toFixed(2)} m, ${r.T.toFixed(0)} N`);
  check('more of the chain lies on the bottom the softer the pull', pull(reach(500, H, L, w), H, L, w, 1e9).lying > pull(reach(1500, H, L, w), H, L, w, 1e9).lying);
  const moor = (id, { tws = 18, depth = 6, scope = 5, bottom = 'sand', sea = 'sheltered', secs = 150 } = {}) => { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: tws * KN, from: 0, gust: 0.4, sea }), crew = new Crew(b); wx.bed = () => -depth; b.reset({ heading: 290, speed: 2 }); b.tackle.bottom = bottom; crew.prepare(tws); crew.holdWind(70);
    const run = (s, each) => { for (let i = 0; i < s * 60; i++) { wx.step(1 / 60); crew.update(1 / 60); b.step(1 / 60, wx); if (each) each(); } }; run(5); const no = crew.anchor(wx, scope); for (let t = 0; crew.job && t < 400; t++) run(1); const k = b.tackle, was = k.dragged; let yaw = 0; if (k.anchored) run(secs, () => { yaw = Math.max(yaw, Math.abs(((b.heading + 180) % 360) - 180)); }); return { b, wx, crew, run, no, k, yaw, moved: k.dragged - was }; };
  for (const id of ['cruisingcat51', 'mono54b', 'mono25']) { const a = moor(id); check(`${id} anchors, holds and lies head to wind in 18 kn`, a.k.state === 'down' && a.moved < 0.3 && a.yaw < 25, `moved ${a.moved.toFixed(1)} m, yaws ${a.yaw.toFixed(0)} deg`);
    a.crew.weigh(a.wx); for (let t = 0; a.crew.job && t < 400; t++) a.run(1); check(`   and gets her anchor back`, a.k.stowed); }
  { const a = moor('mono54b', { sea: 'open' }); check('at anchor in an open sea she still falls back from the wind', a.yaw < 30 && a.k.load > 0, `yaws ${a.yaw.toFixed(0)} deg`); }
  { const s = moor('cruisingcat51', { scope: 5 }), w = moor('cruisingcat51', { scope: 5, bottom: 'weed' }); check('an anchor holds less in weed than in sand', w.k.most < s.k.most, `${w.k.most.toFixed(0)} against ${s.k.most.toFixed(0)} N`); }
  { const a = moor('cruisingcat51', { tws: 15, scope: 2.2 }), blow = new Weather({ tws: 50 * KN, from: 0, gust: 0.3, sea: 'sheltered' }); blow.bed = a.wx.bed; const was = a.k.dragged; for (let i = 0; i < 60 * 150; i++) { blow.step(1 / 60); a.b.step(1 / 60, blow); } check('on short chain in 50 kn the anchor drags', a.k.dragged - was > 3, `${(a.k.dragged - was).toFixed(0)} m`); }
  check('too deep for her chain, she is told so', typeof moor('dinghy15', { depth: 12 }).no === 'string');
  for (const id of ['perfcat46', 'mono48']) { const b = new Boat(id, SAILING[id]), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0.4, sea: 'sheltered' }), crew = new Crew(b), M = new Moorings([[0, -250]], () => 8, 0); wx.bed = () => -8; b.reset({ heading: 290, speed: 2 }); crew.prepare(12); crew.holdWind(70); let load = 0; const run = (s) => { for (let i = 0; i < s * 60; i++) { wx.step(1 / 60); M.step(1 / 60, wx); crew.update(1 / 60); b.step(1 / 60, wx); load = Math.max(load, b.tackle.load); } };
    run(3); const no = crew.pickUp(wx, M.list[0], () => 8); for (let t = 0; crew.job && t < 600; t++) run(1); run(60); check(`${id} motors to a mooring ball, picks it up and lies to it`, !no && b.tackle.state === 'ball' && load < 0.15 * b.spec.displacement * 9.81, no || `${(load / 1000).toFixed(1)} kN at most`); crew.letGo(); run(5); check('   and lets it go', b.tackle.stowed); }
  { const f = findField((x, z) => 4 + Math.hypot(x, z) / 100, [0, 0], { least: 5, deepest: 11, far: 3500, step: 90 }); check('mooring balls go where the water is deep enough and not too deep', f.length > 2 && f.every(([x, z]) => { const d = 4 + Math.hypot(x, z) / 100; return d >= 5 && d <= 11; }), `${f.length} balls`); }
}

// hazards
{ const rig = (id, seed = 1, deep = 40) => { let a = seed; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647); rnd(); const wx = new Weather({ tws: 14 * KN, from: 0, gust: 0.5, sea: 'sheltered' }), b = new Boat(id, SAILING[id]), H = new Hazards(() => deep, rnd), crew = new Crew(b); wx.odd = H; wx.bed = (x, z) => Math.max(-deep, H.bed(x, z)); b.setCrew({ n: SAILING[id].crewIn?.n || 2, kg: 80, at: 'windward' }); b.reset({ heading: 290, speed: 3 }); crew.prepare(14); crew.holdWind(70);
    const run = (secs, each) => { for (let i = 0; i < secs * 60; i++) { wx.step(1 / 60); crew.update(1 / 60); H.step(1 / 60, b, wx); b.step(1 / 60, wx); if (each) each(); } }; run(15); return { wx, b, H, crew, run }; };
  const at0 = {}, at = (H, x, z) => { const o = { h: 0, hd: 0, u: 0, w: 0, sx: 0, sz: 0 }; H.water(x, z, o); return o; };
  { const H = new Hazards(() => 40), o = { h: 1, hd: 2, u: 3, w: 4, sx: 5, sz: 6 }, v = [1, 2, 3]; H.water(0, 0, o); H.wind(0, 0, 5, v); check('with no hazard about, sea, wind and bottom are left alone', JSON.stringify([o, v]) === '[{"h":1,"hd":2,"u":3,"w":4,"sx":5,"sz":6},[1,2,3]]' && H.bed(0, 0) < -90); }
  for (const kind of Object.keys(HAZARDS)) { let sane = true, off = 0, said = 0, clear = 0; const why = [];
    for (const id of ['perfcat54', 'mono48', 'dinghy15']) { const R = rig(id), { b, H, wx } = R, no = H.start(kind, b); if (no) { why.push(no); sane = false; continue; } let t = 0;
      while (H.now && t < 200) { R.run(1, () => { sane &&= [...b.p, ...b.v, ...b.q].every(Number.isFinite); if (!b.capsized) clear = Math.max(clear, b.p[1] - wx.water(b.p[0], b.p[2], at0).h); for (const e of H.events.splice(0)) if (e.is === 'end') { said++; why.push(`${id} ${e.report?.verdict}`); } }); t++;
        // the slope and the rise it gives the hull must be those of the water it draws
        for (const [dx, dz] of [[0, 0], [23, -11], [-40, 37]]) { const x = b.p[0] + dx, z = b.p[2] + dz, e = 0.02, o = at(H, x, z), sx = (at(H, x + e, z).h - at(H, x - e, z).h) / (2 * e), sz = (at(H, x, z + e).h - at(H, x, z - e).h) / (2 * e); if (Math.hypot(x - H.rings[0].x, z - H.rings[0].z) > 2) off = Math.max(off, Math.hypot(o.sx - sx, o.sz - sz)); } }
      sane &&= !H.now; const v = wx.wind(b.p[0], b.p[2], 10, [0, 0, 0]); sane &&= Math.hypot(v[0], v[2]) < 14; }
    check(`${HAZARDS[kind].name}: comes to three boats, the sums hold, it goes away again and says how they did`, sane && said === 3, why.join(', ')); check('   nobody is flung far out of the water', clear < 4.5, `${clear.toFixed(1)} m at most`); check('   the slope of its water is the slope of its height', off < (kind === 'rapids' ? 0.1 : 0.001), `off by ${off.toFixed(4)} at most`); }
  { const H = rig('mono48').H, q = H.rings[0]; H.quiet = false; Object.assign(q, { x: 0, z: 0, a: 3, w: 12, c: 14, far: 400, near: 40, r: 60, h: 2 }); const e = 1e-3, a = at(H, 63, 0); q.r += q.c * e; const h1 = at(H, 63, 0).h; check('a ring of waves lifts a hull as fast as it passes', Math.abs((h1 - a.h) / e - a.hd) < 0.02, `${a.hd.toFixed(2)} m/s`); }
  { const R = rig('mono48'); R.H.start('wave', R.b); R.run(10); const N = R.H.now, d = [N.x + N.dir[0] * (N.s + 4), N.z + N.dir[1] * (N.s + 4)], a = at(R.H, ...d), e = 1e-3, s = N.s; N.s += N.c * e; const h1 = at(R.H, ...d).h; N.s = s; check('   and so does the tidal wave', Math.abs((h1 - a.h) / e - a.hd) < 0.05 && a.hd > 0, `${a.hd.toFixed(2)} m/s`); }
  { const R = rig('mono48', 1, 4); check('nothing that needs depth comes into 4 m of water', typeof R.H.start('whirlpool', R.b) === 'string' && typeof R.H.start('kraken', R.b) === 'string' && !R.H.now); }
  for (const [kind, id] of [['spout', 'cruisingcat51'], ['wave', 'perfcat54'], ['volcano', 'mono54a']]) { const heel = (size) => [1, 77, 4242].reduce((t, seed) => { const R = rig(id, seed); R.H.start(kind, R.b, size); for (let i = 0; R.H.now && i < 200; i++) R.run(1); return t + R.H.past[0].heel / 3; }, 0), [a, b, c] = ['small', 'big', 'worst'].map(heel); check(`${HAZARDS[kind].name}: the worse it is the further the ${id} heels`, a < b && b < c, [a, b, c].map((x) => `${x.toFixed(0)}°`).join(', ')); }
  for (const size of ['small', 'big', 'worst']) for (const kind of ['volcano', 'lizard', 'wave']) { const R = rig('mono48'); R.H.start(kind, R.b, size); let g = 0; for (let i = 0; i < 60; i++) { R.run(1); const N = R.H.now; if (kind === 'wave' && N) g = Math.max(g, N.broke ? 0 : (2 * N.h * N.c ** 2) / (N.w * N.front) ** 2 / 9.81); /* once it breaks, its crest holds her in it: see below */ for (const q of R.H.rings) if (q.h > 0) g = Math.max(g, (q.h * (4.84 + 2) * q.c ** 2) / q.w ** 2 / 9.81); } check(`${HAZARDS[kind].name}, ${size}: its waves never fall away faster than a hull can`, g > 0 && g < 1, `${g.toFixed(2)} g at most`); }
  // the lower-risk ones (mild.js), and the weed she picks up (weed.js)
  { const R = rig('mono48'), W = R.b.weed; R.H.start('seaweed', R.b); for (let i = 0; R.H.now && i < 200; i++) R.run(1); const on = W.keel[0] > 0.5 && W.rudder[0] > 0.3; check('weed catches on the keel and rudder of a boat that sails through it, and stays when the rafts are gone', on && /weed on the keel and the rudder/.test(R.H.past[0].verdict), R.H.past[0].verdict);
    W.keel[0] = W.rudder[0] = 1; const [clean, slow] = [0, 1].map((x) => { const Q = rig('mono48'); Q.b.weed.keel[0] = Q.b.weed.rudder[0] = x; Q.run(30); let v = 0; Q.run(20, () => (v += Q.b.out.bsp / 1200)); return v; }); check('   it slows her', slow < clean - 0.4 && slow > clean * 0.6, `${clean.toFixed(1)} to ${slow.toFixed(1)} kn`); W.clear(); R.run(20); check('   the crew cannot reach it at that speed, and it is still there', W.keel[0] === 1 && W.rudder[0] === 1 && W.slow);
    R.crew.furlAll(); R.b.c.throttle = [-0.6, -0.6]; W.clearing = false; R.run(60); check('   going astern washes it off', !W.any && R.b.out.bsp < -0.5, `${R.b.out.bsp.toFixed(1)} kn`); }
  { const R = rig('mono25'), W = R.b.weed; R.crew.furlAll(); R.b.c.throttle = [0, 0]; W.keel[0] = W.rudder[0] = W.prop[0] = 1; W.clear(); R.run(150); check('   and stopped, the crew clear it all by hand', !W.any && !W.clearing, `${R.b.out.bsp.toFixed(1)} kn`); }
  { const R = rig('perfcat54'), W = R.b.weed; W.keel = [1, 1]; R.b.c.boards = [0, 1]; R.run(20); check('   a daggerboard comes up clean', W.keel[0] === 0 && W.keel[1] === 1); W.reset(); W.prop = [1, 0]; R.crew.furlAll(); R.b.c.throttle = [0.6, 0.6]; R.b.c.helm = 'hand'; R.run(12); check('   weed on one propeller of two slews her towards it', W.prop[0] === 1 && R.b.out.rate < -0.2, `${R.b.out.rate.toFixed(1)} degrees a second`); R.b.reset({}); check('   starting again, she is clean', !W.any); }
  { const R = rig('mono48'); R.b.out.tws = 4; check('windsurfers stay ashore without wind', /wind/.test(R.H.start('boards', R.b) || '') && !R.H.now); let hits = 0, runs = 0; for (const seed of [3, 11, 19]) { const Q = rig('mono48', seed); Q.H.start('boards', Q.b); for (let i = 0; Q.H.now && i < 150; i++) Q.run(1); runs++; hits += +!/clear/.test(Q.H.past[0].verdict); } check('   and mostly keep clear of a boat that holds her course', runs === 3 && hits < 3, `${hits} of 3 ran into one`); }
  { const R = rig('mono48'), { H, b } = R; H.start('ice', b, 'worst'); R.run(8); const q = H.now.bergs[0], at = (e) => { const r = iceEdge(q, 0.7) + e; return H.bed(q.x + Math.sin(0.7) * r, q.z + Math.cos(0.7) * r); }; check('a berg is a wall above the water and a ledge below it', at(-3) > 3 && Math.abs(at(4) + 4 * LEDGE) < 0.01 && at(SKIRT + 6) < -90); while (H.now && H.now.t < 60) R.run(1); check('   and she cannot sail through one', H.trial.hits > 0); }
  { // trough to crest at a fixed place as each kind of tow boat goes by `off` metres away, against what was measured (RIDES in mild.js)
    const S = rig('mono25'), N = (S.H.start('wakeboats', S.b), S.H.now), wx = new Weather({ flat: true, gust: 0, tws: 0.01 });
    const pass = (ride, off) => { const a = N.list.find((q) => q.ride === ride).boat, v = RIDES[ride].v, W = new Wakes(), p = { p: [0, 0, 0] }; let most = 0, hi = 0, lo = 0, last = 0; a.p = [-off, 0, 150]; a.heading = 0; a.out.bsp = v / 0.514444; for (let t = 0; t < 70; t += 1 / 30) { wx.t = t; a.p[2] -= v / 30; W.step(1 / 30); W.add(a, 1 / 30, [0, 0]); W.rock(p, wx, 1 / 30); const h = W.lift(p, wx); if (last <= 0 && h > 0) { most = Math.max(most, hi - lo); hi = lo = 0; } hi = Math.max(hi, h); lo = Math.min(lo, h); last = h; } return most; };
    for (const [ride, near, far] of [['board', 0.55, 0.3], ['surf', 0.71, 0.41]]) { const a = pass(ride, 10), c = pass(ride, 34); check(`waves behind a ${ride === 'surf' ? 'wakesurfing' : 'wakeboarding'} boat are as high as measured`, Math.abs(a / near - 1) < 0.2 && Math.abs(c / far - 1) < 0.2, `${a.toFixed(2)} m close by, ${c.toFixed(2)} m at 34 m`); } }
  { const amp = (secs) => { const R = rig('mono25'), W = new Wakes(); R.H.start('wakeboats', R.b); let most = 0; R.run(secs, () => { W.step(1 / 60); for (const q of R.H.craft) W.add(q, 1 / 60, R.wx.carried); W.rock(R.b, R.wx, 1 / 60); most = Math.max(most, (R.b.wash || []).reduce((t, c) => t + c.a, 0)); }); return most; }, m = amp(80); check('wakeboard boats send wakes that reach her', m > 0.2 && m < 1.2, `${m.toFixed(2)} m`); }
  { const hold = (throttle) => { const R = rig('mono48'); R.H.start('kraken', R.b); let t = 0; while (R.H.now && t < 90) { R.b.c.throttle = [throttle, throttle]; R.run(1); t++; } return t; }, idle = hold(0), full = hold(1); check('the kraken lets go sooner of a boat that pulls', full < idle - 5, `${full} s against ${idle} s`); }
  { const meet = (id, kind, seed, then, size = 'big', deep = 40) => { const R = rig(id, seed, deep); R.H.start(kind, R.b, size); then?.(R); const N = R.H.now; let t = 0, rams = 0, low = 1, litres = R.b.wet.below, near = 1e9, rest = 1; while (R.H.now && t < 220) { R.run(0.5, () => { rams = Math.max(rams, R.H.trial?.rams || 0); if (R.H.now) { rest = Math.min(...R.b.hull.sides.map((sd) => R.b.rudders[sd > 0 ? 1 : 0])); low = Math.min(low, rest); near = Math.min(near, Math.hypot(N.x - R.b.p[0], N.z - R.b.p[2])); } litres = Math.max(litres, R.b.wet.below); }); t += 0.5; } return { ...R.H.past[0], N, R, t, rams, low, litres, near }; }, seeds = [1, 77, 4242, 99991, 31337, 5];
    const ships = ['mono48', 'perfcat54'].map((id) => [id, seeds.map((s) => meet(id, 'pirates', s)), seeds.map((s) => meet(id, 'pirates', s, (R) => R.crew.holdWind(45)))]), sum = (a, k) => a.reduce((t, r) => t + r[k], 0);
    check('the pirate ship gets her broadsides in whichever way the dice fall', ships.every(([, a]) => a.every((r) => r.N.salvos >= 1)), ships.map(([id, a]) => `${id} ${a.map((r) => r.N.salvos).join(' ')}`).join(', ')); check('   she keeps off your side', ships.every(([, a, w]) => [...a, ...w].every((r) => r.near > 20)), `${Math.min(...ships.flatMap(([, a, w]) => [...a, ...w]).map((r) => r.near)).toFixed(0)} m at the nearest`);
    check('   and hard on the wind you are hit less', ships.every(([, a, w]) => sum(w, 'hits') < sum(a, 'hits')), ships.map(([id, a, w]) => `${id} ${sum(a, 'hits')} against ${sum(w, 'hits')}`).join(', ')); { const r = ships[0][1].reduce((m, q) => (q.litres > m.litres ? q : m)); check('   a ball through the side lets water in', r.litres > 0.05, `${(r.litres * 1000).toFixed(0)} L`); }
    for (const id of ['mono48', 'perfcat54', 'dinghy15']) { const a = seeds.slice(0, 3).map((s) => meet(id, 'skiffs', s)), w = seeds.slice(0, 3).map((s) => meet(id, 'skiffs', s, (R) => R.H.weave(R.b))); check(`the skiffs board a ${id} that sails straight on, and not one that weaves`, a.every((r) => r.verdict === 'was boarded') && w.every((r) => r.verdict === 'kept the pirates off'), [...a, ...w].map((r) => r.verdict).join(', ')); }
    for (const id of ['mono48', 'perfcat54', 'dinghy15']) { const a = seeds.slice(0, 3).map((s) => meet(id, 'orcas', s)); check(`the orcas bite the ${id}'s rudder and ram her sides, and it is mended after`, a.every((r) => r.low < 0.9 && r.rams >= 1 && r.R.b.rudders.every((q) => q === 1)), a.map((r) => `${Math.round(r.low * 100)}% left, rammed ${r.rams}`).join('; ')); }
    const deep = meet('perfcat54', 'orcas', 1), shoal = meet('perfcat54', 'orcas', 1, null, 'big', 14); check('   and give up sooner in shallow water', shoal.t < deep.t - 20 && shoal.verdict === 'lost them in the shallows', `${shoal.t} s against ${deep.t} s`);
    for (const id of ['mono48', 'perfcat54']) { const go = (what) => { const R = rig(id, 7); R.H.start('orcas', R.b); const out = []; let i = 0; R.run(20, () => { const N = R.H.now; N.next = 99; if (i++ === 600 && what) { if (what === 'bite') R.H._wrench(N, R.b, R.b.hull.sides[0], 1, R.b.toWorld(-1, 0, 0)); else { const A = N.pod[0], p = R.b.toWorld(R.b.hull.bMax + R.b.spec.hull.c + 8, 0, R.b.lcg - R.b.spec.lwl * 0.3); A.dash = { sd: 1, s: R.b.spec.lwl * 0.3, in: true }; Object.assign(A, { rt: 1, x: R.b.p[0] + p[0], z: R.b.p[2] + p[2], y: -0.75, vx: 0, vz: 0 }); } } if (i > 600) out.push(R.b.heading); }); return out; }, calm = go(), swing = (what) => Math.max(...go(what).map((h, i) => Math.abs(((h - calm[i] + 540) % 360) - 180))), bite = swing('bite'), ram = swing('ram'); check(`a bite slews the ${id} off her course, and a ram shoves her`, bite > 12 && bite < 75 && ram > 2 && ram < 45, `${bite.toFixed(0)}° and ${ram.toFixed(0)}°`); }
    const face = (R) => { R.b.c.helm = 'heading'; R.b.c.target = ((Math.atan2(-R.H.now.dir[0], R.H.now.dir[1]) * 180) / Math.PI + 360) % 360; }, met = (id, then) => seeds.map((s) => { const R = rig(id, s); R.H.start('wave', R.b, 'worst'); then?.(R); let up = 0, t = 0; while (R.H.now && t < 200) { R.run(1, () => { if (!R.b.capsized) up = Math.max(up, R.b.p[1] - R.wx.water(R.b.p[0], R.b.p[2], at0).h); }); t++; } return { ...R.H.past[0], up, t }; }), heel = (a) => a.reduce((t, r) => t + r.heel / a.length, 0);
    for (const id of ['perfcat54', 'mono48']) { const side = met(id), bow = met(id, face), all = [...side, ...bow]; check(`at its worst the tidal wave breaks, and the ${id} fares better bow on`, heel(side) > 50 && heel(bow) < heel(side) - 15, `heels ${heel(side).toFixed(0)}° broadside, ${heel(bow).toFixed(0)}° bow on, on average`); check('   it passes in the end, and throws nobody far out of the water', all.every((r) => r.t < 120 && r.up < 7), `${Math.max(...all.map((r) => r.t))} s, ${Math.max(...all.map((r) => r.up)).toFixed(1)} m at most`); }
    const turn = (left) => { const R = rig('mono48'); R.b.rudders = [left, left]; R.b.c.helm = 'hand'; R.b.wheel = 1; const h = R.b.heading; let most = 0; R.run(4, () => { most = Math.max(most, Math.abs(((R.b.heading - h + 540) % 360) - 180)); }); return most; }, whole = turn(1), half = turn(0.3); check('a bitten rudder turns her less', half < whole * 0.8, `${half.toFixed(0)}° against ${whole.toFixed(0)}°`); }
  { const R = rig('perfcat54'); R.H.start('wave', R.b); R.run(5); R.H.stop(); R.run(8); check('sent away, it goes, and is not counted as weathered', !R.H.now && !R.H.past.length && R.H.events.some((e) => e.is === 'end' && !e.report)); }
  { const R = rig('perfcat54'); R.H.start('spout', R.b); R.run(5); R.H.reset(); const o = at(R.H, R.b.p[0], R.b.p[2]); check('starting again clears it away', !R.H.now && R.H.quiet && o.h === 0); check('the sea\'s shader knows as many rings as the physics', R.H.rings.length === RINGS); }
}

// sea life
{ let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const id of ['cruisingcat51', 'mono48']) for (const kind of Object.keys(KINDS)) {
    const deep = kind === 'fish' ? 6 : 60, b = new Boat(id, SAILING[id]), wx = new Weather({ tws: 14 * KN, from: 0, gust: 0.3, sea: 'sheltered' }), crew = new Crew(b), L = new SeaLife(() => deep, rnd); wx.bed = () => -deep; b.reset({ heading: 290, speed: 3 }); crew.prepare(14); crew.holdWind(70);
    const no = L.call(kind, b), seen = {}; let sane = true, inside = 0, quick = 0, low = 0; L.wait = 1e9;
    for (let i = 0; i < 60 * 240; i++) { wx.step(1 / 60); crew.update(1 / 60); b.step(1 / 60, wx); const was = kind === 'fish' ? [] : L.groups.flatMap((g) => g.a.map((a) => [a, a.x, a.y, a.z])); L.step(1 / 60, b, wx); L.wait = 1e9; for (const [a, x, y, z] of was) quick = Math.max(quick, Math.hypot(a.x - x, a.y - y, a.z - z) * 60);
      for (const e of L.events) seen[e.is] = (seen[e.is] || 0) + 1; L.events.length = 0;
      for (const g of L.groups) for (const a of g.a) { sane &&= [a.x, a.y, a.z, a.hd, a.pitch, a.roll].every(Number.isFinite); low = Math.min(low, a.y + deep); if (kind === 'fish') continue; const r = b.toBody(a.x - b.p[0], 0, a.z - b.p[2]); if (a.y > -1 && b.hull.stations.some((q) => Math.abs(b.lcg - q.s - r[2]) < 0.3 && Math.abs(r[0] - q.x) < q.b * 0.8)) inside++; } }
    const shows = kind === 'fish' || (kind === 'squid' ? seen.rise : seen.blow > 3); check(`${KINDS[kind].name} come to the ${id}, show themselves, keep out of her hulls and ${kind === 'fish' ? 'stay about' : 'leave'}`, !no && sane && shows && inside < 60 && quick < 20 && low >= 0 && (kind === 'fish' || !L.groups.length), no || `${JSON.stringify(seen)}, ${inside} frames inside, ${quick.toFixed(0)} m/s`); }
  const b = new Boat('cruisingcat51', SAILING.cruisingcat51), L = new SeaLife(() => 6, rnd), wx = calm(); b.reset({ heading: 0 }); check('whales do not come into 6 m of water', typeof L.call('whales', b) === 'string' && !L.groups.length); L.often = 'off'; L.call('fish', b); L.step(1 / 60, b, wx); check('with sea life off there is none', !L.groups.length);
  const O = new SeaLife(() => 60, rnd); O.often = 'lots'; let met = 0, had = false; for (let i = 0; i < 3600 * 4; i++) { O.step(0.25, b, wx); const has = O.groups.length > 0; if (has && !had) met++; had = has; } check('left to itself the sea has company every few minutes, when asked for often', met > 5 && met < 60, `${met} in an hour`);
  check('the crew say where they saw it', whereabouts(b, b.p[0] + 50, b.p[2] - 50) === 'off the starboard bow' && whereabouts(b, b.p[0] - 50, b.p[2]) === 'on the port beam');
}

// coral heads, touching, the shallows and breakers
{ reef.on = true; let n = 0, t = 0, tall = 0; for (let x = 0; x < 2300; x += 3.1) for (let z = 0; z < 2300; z += 7.3) { const h = coralAt(x, z, 5); t++; if (h) n++; tall = Math.max(tall, h); } check('coral heads cover a little of the bottom, not most of it', n / t > 0.004 && n / t < 0.04 && tall < 5 * 0.6, `${((100 * n) / t).toFixed(1)}%, up to ${tall.toFixed(1)} m`);
  const any = () => { for (let x = 0; x < 400; x += 2) for (let z = 0; z < 400; z += 2) if (coralAt(x, z, 5)) return true; return false; }; reef.salt = () => false; const lake = any(); reef.salt = null; check('none grow in fresh water', !lake && any()); reef.on = false;
  const hit = (id, off) => { const S = SAILING[id], b = new Boat(id, S), wx = calm(), D = b.draftNow; b.reset({ heading: 0, speed: 3 }); Object.assign(b.c, { headsail: -1, mainUp: 0, autoTrim: false, helm: 'hand', throttle: [0.6, 0.6] }); b.hoisted = b.unfurled = 0; wx.bed = (x, z) => { const q = Math.hypot(x - off, z + 40) / 2.2; return -(D + 1.2) + (q < 1 ? 1.9 * Math.sqrt(1 - q * q) : 0); }; let what = null, turn = 0, slow = 9; sail(b, wx, 25, () => { what ||= b.touch.hit?.what; const h = ((b.heading + 540) % 360) - 180; if (what && Math.abs(h) < 90 && Math.abs(h) > Math.abs(turn)) turn = h; slow = Math.min(slow, Math.hypot(...b.v)); }); return { what, turn, slow }; };
  for (const id of ['cruisingcat51', 'perfcat54']) { const c = SAILING[id].hull.c, p = hit(id, -c), s = hit(id, c), m = hit(id, 0); check(`a coral head under one side slews the ${id} to that side, and slows her`, /^port/.test(p.what) && /^starboard/.test(s.what) && p.turn < -15 && s.turn > 15 && p.slow < 2.4 && s.slow < 2.4, `${p.what} ${p.turn.toFixed(0)}°, ${s.what} ${s.turn.toFixed(0)}°`); check('   and one between her hulls is missed', !m.what && Math.abs(m.turn) < 5); }
  for (const id of ['mono48', 'mono25']) { const l = hit(id, -1), r = hit(id, 1); check(`a glancing blow on one side of her keel shoulders the ${id} off to the other`, l.what === 'keel' && l.turn > 5 && r.turn < -5, `${l.turn.toFixed(0)}° and ${r.turn.toFixed(0)}°`); }
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, beach = (x) => Math.min(30, 12 + x / 11);
  for (const kind of Object.keys(KINDS)) { const b = new Boat('cruisingcat48', SAILING.cruisingcat48), wx = new Weather({ tws: 14 * KN, from: 0, gust: 0, flat: true }), L = new SeaLife(beach, rnd); wx.bed = (x) => -beach(x); b.reset({ x: kind === 'whales' || kind === 'squid' ? 200 : kind === 'orcas' ? 60 : 0, heading: 270, speed: 4 }); b.c.helm = 'heading'; b.c.target = 270; const no = L.call(kind, b); let least = 99, under = 0, ran = false; sail(b, wx, 120, () => { b.aground = b.touch.t > 0; ran ||= b.aground; L.wait = 1e9; L.step(1 / 60, b, wx); for (const g of L.groups) for (const a of g.a) { least = Math.min(least, beach(a.x)); if (a.y < -beach(a.x)) under++; } }); check(`${KINDS[kind].name} stay in the water when the boat runs up a beach`, !no && ran && least > 0.8 && !under, no || `${least.toFixed(1)} m at the least`); }
  const peak = (hs, d) => { const wx = new Weather({ tws: 25 * KN, from: 90, gust: 0, sea: 'open' }); const k = hs / wx.hs; for (const c of wx.waves) c.a *= k; wx.hs = hs; const o = {}; wx.shore = (x) => d + x / 11; let top = 0, low = 0, inn = 0, out = 0; for (let i = 0; i < 4000; i++) { wx.t += 0.21; wx.water(0, i * 3, o); top = Math.max(top, o.h); low = Math.min(low, o.h); inn = Math.max(inn, -o.u); out = Math.max(out, o.u); } return { h: top - low, inn, out }; };
  const sea = peak(2, 90), bar = peak(2, 4.2), surfs = peak(2, 2.5), edge = peak(2, 0.6); check('a big sea stands up as it shoals, breaks, and is spent by the time it is on the beach', bar.h > sea.h * 1.1 && surfs.h < bar.h && edge.h < sea.h * 0.35, [sea, bar, surfs, edge].map((q) => q.h.toFixed(1)).join(', ')); check('   its white water runs in, and sucks back out less hard', surfs.inn > sea.inn * 1.2 && surfs.out > 1 && surfs.out < surfs.inn, `${surfs.inn.toFixed(1)} and ${surfs.out.toFixed(1)} m/s`); check('   while small waves only lap', surf(1, 0.3).white === 0 && surf(3, 2).white > 0.9);
  const H = new Hazards(() => 40), o = { h: 0, hd: 0, u: 0, w: 0, sx: 0, sz: 0 }; H.quiet = false; H.now = { kind: 'wave', x: 0, z: 0, dir: [1, 0], s: 0, w: 40, front: 0.6, h: 10, c: 14 }; H.water(1.9 * 40, 0, o); check('the sea sinks ahead of the tidal wave and runs back to meet it', o.h < -1.5 && o.u < -1, `${o.h.toFixed(1)} m, ${o.u.toFixed(1)} m/s`); }

// a headsail change called off half way leaves the old sail set, not rolled up
{ const b = new Boat('perfcat54', SAILING.perfcat54), wx = new Weather({ tws: 12 * KN, from: 0, gust: 0, flat: true }), crew = new Crew(b); b.reset({ heading: 300, speed: 4 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.prepare(12); crew.holdWind(60); crew.autoSail = false;
  const was = b.c.headsail, run = (s) => { for (let i = 0; i < s * 60; i++) { wx.step(1 / 60); crew.update(1 / 60); b.step(1 / 60, wx); } }; run(5); crew.want = was ? 0 : 1; run(2); const part = b.unfurled; crew.want = was; run(40); check('a headsail change called off half way rolls the old sail out again', part < 0.98 && part > 0.03 && b.unfurled > 0.8 && b.c.headsail === was, `${part.toFixed(2)} to ${b.unfurled.toFixed(2)}`); }

// "Of polar": steady sailing reads close to 100% between the points of the table too, and with a symmetric spinnaker up
for (const [id, tws, angle, set] of [['mono26', 11, 67, 'jib'], ['mono54a', 14, 112, 'gennaker'], ['perfcat50', 14, 112, 'spinnaker'], ['cruisingcat51', 12, 150, 'symmetric'], ['mono48', 11, 158, 'symmetric'], ['mono25', 10, 142, 'symmetric']]) {
  const r = settle(id, SAILING[id], { tws, angle, set, seconds: 70 }), of = (100 * r.bsp) / polarSpeed(id, tws, angle, set === 'symmetric'); check(`${id} settles on her polar, ${set}, ${tws} kn at ${angle}`, Math.abs(of - 100) < 4, `${of.toFixed(1)}%`);
}

// racing: the sequence, the start, the marks and the penalties (Racing Rules of Sailing 2025-2028)
{ const when = (s, p = 'P') => signals(s, p).map((q) => `${-q.t}:${q.sounds.map(([, l]) => (l > 1 ? 'L' : 's')).join('')}`).join(' ');
  check('rule 26: signals at 5, 4, 1 and 0 minutes, one sound each, the one-minute one long', when('five') === '300:s 240:s 60:L 0:s', when('five'));
  check('Appendix U: 3 long, 2 long, then down to one long at the start', when('three') === '190:ssssss 180:LLL 120:LL 90:Lsss 60:L 30:sss 20:ss 10:s 5:s 4:s 3:s 2:s 1:s 0:L', when('three'));
  // a boat moved by hand: place(u, r, heading) puts her u metres to windward of the line and r to starboard of its middle (wind from north)
  const rig = (o = {}) => { const b = new Boat(o.id || 'mono26', SAILING[o.id || 'mono26']), R = new Race(() => 40), said = []; b.reset({ x: 0, z: 110, heading: 0 }); const no = R.begin(b, 0, 12, { card: 'W1', beat: 'short', start: 'five', prep: 'P', ...o }); const C = R.course;
    const put = (u, r, h = 0) => { b.p[0] = C.mid[0] + r; b.p[2] = C.mid[1] - u; const a = (-h * Math.PI) / 360; b.q = [0, Math.sin(a), 0, Math.cos(a)]; b._rot(); b.out.twa = ((((0 - h + 180) % 360) + 360) % 360) - 180; }, step = (s) => { for (let i = 0; i < s * 20 - 1e-6; i++) { R.step(0.05, b); said.push(...R.events.splice(0)); } }, to = (u, r, h, s = 2) => { const u0 = C.mid[1] - b.p[2], r0 = b.p[0] - C.mid[0]; for (let i = 1; i <= s * 20; i++) { put(u0 + ((u - u0) * i) / (s * 20), r0 + ((r - r0) * i) / (s * 20), h); step(0.05); } };
    const until = (t) => step(Math.max(0, t - R.t)); put(-60, 0); return { b, R, C, no, put, step, to, until, said }; };
  { const q = rig(); check('a course is laid to windward, the signal boat at the starboard end', !q.no && q.C.marks[1][1] < q.C.mid[1] - 500 && q.C.boat[0] > q.C.pin[0]); q.until(-299); const a = [...q.R.flags].join(); q.until(-239); const c = [...q.R.flags].join(); q.until(-59); const d = [...q.R.flags].join(); q.until(0.1); const e = [...q.R.flags].join(); check('class flag at 5, P at 4, P down at 1, class down at the start', a === 'orange,class' && c === 'orange,class,P' && d === 'orange,class' && e === 'orange', [a, c, d, e].join(' | '));
    q.to(20, 0, 0); check('she starts by crossing the line from behind after the signal', q.R.started && q.R.late < 2.2, `${q.R.late?.toFixed(2)} s`);
    q.to(q.C.beat - 30, 40, 0, 4); q.to(q.C.beat + 30, 40, 0); q.to(q.C.beat + 30, -40, 270); check('mark 1 left to port counts as rounded', q.R.next === 1 && q.R.flags.has('blue')); q.to(10, 0, 180, 4); q.to(-20, 0, 180); check('and she finishes by crossing back over the line', q.R.over && !q.R.code && q.R.time > 10, q.R.result); }
  { const q = rig(); q.until(-5); q.put(20, 0); q.until(0.2); check('over at the signal: X flag, and she has not started', q.R.flags.has('X') && !q.R.started); q.to(60, 0, 0); check('sailing on does not start her', !q.R.started); q.to(-30, 0, 180); check('X comes down when she is right back', !q.R.flags.has('X')); q.to(20, 0, 0); check('then she may start', q.R.started); }
  { const q = rig({ prep: 'I' }); q.until(-30); q.put(20, 0); q.step(0.1); q.to(-30, 0, 180); q.until(1); q.to(20, 0, 0); check('I flag: over in the last minute, dipping back through the line is not enough', !q.R.started && q.R.round); q.to(20, q.C.half + 40, 90); q.to(-30, q.C.half + 40, 180); q.to(-30, 0, 270); q.to(20, 0, 0); check('round an end it is', q.R.started && !q.R.round); }
  { const q = rig(); q.until(0.1); q.to(20, 0, 0); q.to(q.C.beat + 30, 40, 0, 4); q.to(q.C.beat + 30, -40, 270); q.to(10, -q.C.half - 30, 180, 4); q.to(-20, -q.C.half - 30, 180); check('passing outside the pin is no finish, and she is told', !q.R.over && q.said.some((e) => /outside the line/.test(e.text || ''))); q.to(20, -q.C.half - 30, 0); q.to(20, 0, 90); q.to(-20, 0, 180); check('coming back round to cross it is', q.R.over); }
  for (const [prep, code] of [['U', 'UFD'], ['black', 'BFD']]) { const q = rig({ prep }); q.until(-61.5); q.put(20, 0); q.step(1); q.put(-30, 0); const early = q.R.code; q.until(-30); q.put(20, 0); q.step(0.2); check(`${prep} flag: in the triangle in the last minute is out, and before it is not`, !early && q.R.code === code, `${q.R.code}`); }
  { const q = rig(); q.until(0.1); q.to(20, q.C.half + 30, 0); check('passing outside the end is no start', !q.R.started); q.to(20, 0, 270); check('nor is coming in from the side', !q.R.started); }
  { const q = rig(); q.until(0.1); q.to(20, 0, 0); q.to(q.C.beat + 30, -40, 0, 4); q.to(q.C.beat + 30, 40, 90); q.to(q.C.beat - 40, 40, 180); check('the wrong way round a mark does not count', q.R.next === 0 && q.R.wound === -1); q.to(q.C.beat + 30, 40, 0); q.to(q.C.beat + 30, -40, 270); check('unwinding it alone does not either', q.R.next === 0 && q.R.wound === 0); q.to(q.C.beat - 40, -40, 180); q.to(q.C.beat - 40, 40, 90); q.to(q.C.beat + 30, 40, 0); q.to(q.C.beat + 30, -40, 270); check('but going round it properly after that does', q.R.next === 1); }
  { const q = rig(); q.until(0.1); q.to(20, 0, 0); q.to(q.C.beat - 2, 0, 0, 4); check('touching a mark costs a turn', !!q.R.penalty); q.to(q.C.beat + 30, 40, 0); const r = 40, u = q.C.beat + 30; const turn = (from, to, n = 40) => { for (let i = 0; i <= n; i++) { q.put(u, r, from + ((to - from) * i) / n); q.step(0.2); } }; turn(45, -50); turn(-50, 45); check('a tack and back again is not a turn', !!q.R.penalty); turn(45, -330, 80); check('a tack and a gybe the same way round is', !q.R.penalty); }
  { const q = rig(); q.until(-250); q.b.c.throttle = [0.5, 0.5]; q.step(5); const early = q.R.motor; q.until(-225); check('the engine is allowed until the preparatory signal, and then disqualifies', early === 0 && q.R.code === 'DSQ'); }
  { const q = rig(); q.until(-100); q.R.postpone(); q.step(30); const up = q.R.flags.has('AP') && !q.R.flags.has('class'); q.R.resume(); check('AP stops the clock, and the warning follows a minute after it comes down', up && q.R.t === -360 && !q.R.flags.has('AP')); q.until(-299.9); check('with the class flag again', q.R.flags.has('class')); }
  { const q = rig(); q.until(-5); q.put(-4, q.C.half); q.step(0.5); check('touching the signal boat counts too', !!q.R.penalty); const b = new Boat('mono26', SAILING.mono26), R = new Race(() => 2); b.reset({ heading: 0 }); check('no course is laid where it is shallow', typeof R.begin(b, 0, 12, { card: 'W1', beat: 'short', start: 'five', prep: 'P' }) === 'string' && !R.on); }
}

// sun, moon and stars, against known events
{ const DEG = Math.PI / 180, at = (s) => Date.parse(s) / 1000, off = (v, u) => Math.acos(Math.min(1, v[0] * u[0] + v[1] * u[1] + v[2] * u[2])) / DEG, f = (x) => x.toFixed(2);
  const noon = sunAt(at('2024-06-20T12:02:00Z'), 51.48, 0); check('midsummer noon sun at Greenwich stands 62 deg up in the south', Math.abs(height(noon) - 61.96) < 0.1 && Math.abs(bearing(noon) - 180) < 1, `${f(height(noon))} deg, bearing ${f(bearing(noon))}`);
  const e = at('2024-04-08T18:18:00Z'), es = sunAt(e, 25.3, -104.1), em = moonAt(e, 25.3, -104.1); check('the moon covers the sun in Mexico at the eclipse of 8 April 2024', off(es, em) < 0.5, `${f(off(es, em))} deg apart`);
  const full = at('2025-09-07T18:12:00Z'); check('full moon at the eclipse of 7 September 2025', lit(sunAt(full, 0, 80), moonAt(full, 0, 80)) > 0.998); const nm = at('2025-03-29T10:58:00Z'); check('new moon on 29 March 2025', lit(sunAt(nm, 0, 0), moonAt(nm, 0, 0)) < 0.003);
  const list = stars(0), T = at('2026-12-17T04:00:00Z'), see = (i, lat) => apply(turnSky(T, lat, -98), list[i].v), pole = list.findIndex((s) => s.mag === 1.98 && s.v[2] > 0.99); check('Polaris stands due north, as high as the latitude', Math.abs(height(see(pole, 30.4)) - 30.4) < 0.8 && Math.abs(Math.sin(bearing(see(pole, 30.4)) * DEG)) < 0.02 && Math.cos(bearing(see(pole, 30.4)) * DEG) > 0);
  for (const [la, lo] of [[18, -64], [50.8, -1.3], [-33.9, 151]]) { const h = (w) => height(sunAt(when(w, T, la, lo), la, lo)), t2 = ['dawn', 'day', 'dusk', 'night'].map((w) => when(w, T, la, lo) - T); check(`dawn, day, dusk and night are found at latitude ${la}`, Math.abs(h('dawn') - 0.5) < 0.3 && h('day') > 14 && Math.abs(h('dusk') - 1.5) < 0.3 && h('night') < -18 && t2.every((d) => d > 0 && d <= 86460), `sun at ${['dawn', 'day', 'dusk', 'night'].map((w) => h(w).toFixed(0)).join(', ')}`); }
  check('a place where the sun never sets still gets an answer', Number.isFinite(when('night', at('2026-06-21T00:00:00Z'), 74, 20)));
  const c = new Tide(1000); c.follow({ t0: 0, zone: 0, level: Array.from({ length: 96 }, (_, i) => Math.sin(i / 2)), kn: null, to: null }, 1000); c.time = 90 * 3600; check('the clock keeps the true time past the end of the tide predictions', c.time === 90 * 3600 && c.t < 82 * 3600 && c.clock() === '18:00', c.clock()); }

log('\nPublished sailing tests against this physics (flat water, shared constants, nothing tuned per boat):');
let inside = 0;
for (const t of TRIALS) {
  const r = settle(t.boat, SAILING[t.boat], t), hit = r.bsp >= t.low - 0.05 && r.bsp <= t.high + 0.05, mid = (t.low + t.high) / 2; inside += hit;
  log(`${hit ? ' in ' : 'out '} ${t.boat.padEnd(11)} ${String(t.tws).padStart(4)} kn @ ${String(t.angle).padStart(3)}${t.awa ? ' app ' : ' true'} ${t.set.padEnd(10)} ${r.bsp.toFixed(1).padStart(5)} kn   published ${t.low} to ${t.high}   ${((r.bsp / mid - 1) * 100).toFixed(0).padStart(4)}%   ${t.src}: ${t.says}`);
  check(`   within 20% of the published figure`, Math.abs(r.bsp / mid - 1) < 0.2);
}
{ // sails that tear and a mast that comes down (damage.js)
  const rig = (id, tws, twa, on = true) => { let a = 11; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647), wx = new Weather({ tws: tws * KN, from: 0, gust: 0.3, sea: 'sheltered' }), b = new Boat(id, SAILING[id]), crew = new Crew(b), got = []; b.damage.on = on; b.damage.rnd = rnd; b.reset({ heading: 360 - twa, speed: 3 }); b._instruments(wx.wind(0, 0, 10, [0, 0, 0]), { u: 0, w: 0 }, 0); crew.prepare(tws); crew.holdWind(twa);
    return { wx, b, crew, got, D: b.damage, run: (secs, each) => { for (let i = 0; i < secs * 60; i++) { wx.step(1 / 60); crew.update(1 / 60); each?.(); b.step(1 / 60, wx); for (const e of b.damage.events.splice(0)) got.push(e.is); } } }; };
  for (const id of ['mono48', 'perfcat46', 'cruisingcat50']) { const R = rig(id, 38, 60); R.run(120); check(`${id}: a crew who reef in time tear nothing in 38 knots`, !R.D.any && R.D.main.wear < 0.5, `wear ${R.D.main.wear.toFixed(2)}`); }
  { const R = rig('mono60', 30, 60); R.crew.autoSail = false; R.crew.want = 2; R.run(20); R.run(80, () => R.b._reef(0)); check('a light headsail left up in 30 knots tears', R.D.heads[2].torn > 0 && R.got.includes('tear'), R.b.spec.headsails[2].id);
    const same = rig('mono60', 30, 60, false); same.crew.autoSail = false; same.crew.want = 2; same.run(20); same.run(80, () => same.b._reef(0)); check('   and does not with damage switched off', !same.D.any); }
  { const R = rig('mono48', 14, 60), was = R.crew.want; R.run(10); const v = R.b.out.bsp; R.crew.autoSail = false; R.D.tear('main', 0.5); R.run(20); const w = R.b.out.bsp; R.crew.autoSail = true; R.run(25); check('a torn mainsail slows her, and the crew take it down', w < v - 0.2 && R.b.hoisted < 0.05, `${v.toFixed(1)} to ${w.toFixed(1)} kn`); R.run(75); check('   then patch it and set it again', !R.D.any && R.b.hoisted > 0.9 && R.D.main.patched);
    R.D.tear(R.crew.want, 0.5); R.run(25); check('   and set another headsail for a torn one', !R.D.heads[R.b.c.headsail]?.torn && R.b.c.headsail !== was, `${R.b.c.headsail}`); }
  { const R = rig('mono54b', 14, 60); R.run(5); R.D.tear('main', 0.4); R.run(40); const part = R.D.main.mend; R.D.mend(); R.crew.makeSail(); R.run(15); R.D.tear('main', 0.4); R.run(110); check('mending everything halfway through a patch does not stop the next one', part > 0.2 && part < 1 && R.D.main.patched && R.b.hoisted > 0.9); }
  { const R = rig('perfcat46', 22, 150); R.run(5); R.D.main.wear = 0; R.b.c.autoTrim = false; R.b.c.mainSheet = 70; R.b._reef(0); R.run(6); const was = R.D.rig; R.crew.turn(); R.run(25); check('a gybe with the main let right out strains the rig', R.got.includes('slam') && R.D.rig > was, `${R.D.rig.toFixed(2)}`); }
  for (const id of ['perfcat52', 'mono25']) {
    const R = rig(id, 14, 70); R.run(10); const I = R.b.I[2]; R.D.dismast(); R.run(2); check(`${id}: a mast that falls takes the sails with it`, R.b.hoisted === 0 && R.b.unfurled === 0 && R.D.fouled && R.b.I[2] < I);
    R.run(15); const v = R.b.out.bsp; R.b.c.throttle = [1, 1]; R.run(10); check('   and the engine stays off while there are lines in the water', R.b.c.throttle[0] === 0 && R.b.out.bsp <= v + 0.3); R.run(60); check('   left alongside, it holes her', R.got.includes('bang') && R.b.wet.below > 0.01, `${(1000 * R.b.wet.below).toFixed(0)} L`);
    R.D.cutAway(); R.run(22); R.b.c.throttle = [0.8, 0.8]; R.run(40); check('   cut away, she motors', !R.D.fouled && R.b.out.bsp > 4, `${R.b.out.bsp.toFixed(1)} kn`); R.b.c.throttle = [0, 0]; R.D.juryRig(); R.crew.holdWind(125); R.run(160); check('   or sails off the wind under a jury rig', R.b.out.bsp > 2 && Math.abs(Math.abs(R.b.out.twa) - 125) < 8, `${R.b.out.bsp.toFixed(1)} kn`);
    R.crew.makeSail(); check('   with no mast, no sail can be set', R.b.c.mainUp === 0); R.D.mend(); R.crew.makeSail(); R.run(40); check('   and mended she is as she was', !R.D.any && R.b.hoisted > 0.9 && Math.abs(R.b.I[2] - I) < 1); }
  { const R = rig('mono48', 12, 70), q = R.b.q, a = Math.PI * 0.9 / 2; R.run(3); R.b.q = [0, 0, Math.sin(a), Math.cos(a)]; R.b._rot(); R.run(0.1); check('a keelboat rolled right over loses her mast', !!R.D.mast); R.b.reset(); check('   and starts again with a new one', !R.D.mast && !R.D.any); }
  { const R = rig('perfcat52', 14, 70); let sail = 0, hull = 0; for (let i = 0; i < 300; i++) { R.D.reset(); R.D.shot(true) ? sail++ : hull++; } check('most cannonballs find the hull, some the rig', sail > 60 && hull > 150, `${sail} and ${hull}`); R.D.reset(); R.D.on = false; check('   and all of them with damage off', !R.D.shot(true) && !R.D.any); }
}
log(`${inside} of ${TRIALS.length} inside the published range`);
log(bad ? `\n${bad} of ${n} checks FAILED` : `\nall ${n} checks passed`);
