// Boats imported from git repositories (GitHub, or anything that serves a repository's raw files).
//
// A boat repository has a boat.json at its top (or in the folder the link points at), listing the
// boat's files: see boat-template/ and its AGENTS.md. Its files are fetched once, kept in this
// browser, and run from there, so a boat stays as it was until "Update" fetches it again.
// Or it has a fleet.json: several boats that share files. They are imported together, or one alone by putting
// "#" and its id after the link. Each is kept as a boat of its own, and what they share is kept once.
// Importing runs that repository's code in this page: only import boats from people you trust.

const KEY = 'boats.imported', SHARED = 'boats.imported.shared';
const ID = /^[a-z][a-z0-9-]{1,31}$/;
const MAX_FILES = 64, MAX_BYTES = 2e6, MAX_BOATS = 100;

/** Turn what someone pastes into the address of the repository's raw files, ending in "/". */
export function rawBase(text) {
  let u = text.trim().replace(/#.*$/, '').replace(/\.git$/, '').replace(/\/+$/, '');
  const local = /^\.{0,2}\//.test(u);                         // a folder of this site, as ./boat-template
  let m = local ? null : u.match(/^git@github\.com:([^/]+)\/(.+)$/) || u.match(/^([\w.-]+)\/([\w.-]+)$/);      // git@github.com:owner/repo, or owner/repo
  if (m) u = `https://github.com/${m[1]}/${m[2]}`;
  if (!local && !/^https?:\/\//.test(u)) u = `https://${u}`;
  if (local) return globalThis.location ? new URL(`${u}/`, location.href).href : `${u}/`;
  const m2 = u.match(/^https?:\/\/([^/?#]+)([^?#]*)/);                 // no URL class needed, so the checks can run this too
  if (!m2) throw new Error('not a link');
  const url = { hostname: m2[1].toLowerCase().replace(/^www\./, ''), href: `https://${m2[1]}${m2[2]}` }, p = m2[2].split('/').filter(Boolean);
  if (url.hostname === 'github.com' && p.length >= 2) {        // github.com/owner/repo[/tree|blob/ref/path]
    const [o, r, kind, ref, ...rest] = p, path = (kind === 'tree' || kind === 'blob') ? rest.filter((x) => x !== 'boat.json' && x !== 'fleet.json') : [];
    return `https://raw.githubusercontent.com/${o}/${r.replace(/\.git$/, '')}/${(kind === 'tree' || kind === 'blob') && ref ? ref : 'HEAD'}/${path.map((x) => `${x}/`).join('')}`;
  }
  if (url.hostname === 'gitlab.com' && p.length >= 2) {        // gitlab.com/owner/repo[/-/tree/ref/path]
    const dash = p.indexOf('-'), repo = (dash < 0 ? p : p.slice(0, dash)).join('/'), ref = dash >= 0 ? p[dash + 2] : 'HEAD', path = dash >= 0 ? p.slice(dash + 3) : [];
    return `https://gitlab.com/${repo}/-/raw/${ref}/${path.map((x) => `${x}/`).join('')}`;
  }
  if (url.hostname === 'codeberg.org' && p.length >= 2) {      // codeberg.org/owner/repo[/src/branch/ref/path]
    const [o, r, , , ref, ...rest] = p;
    return `https://codeberg.org/${o}/${r}/raw/${ref ? `branch/${ref}` : 'branch/main'}/${rest.map((x) => `${x}/`).join('')}`;
  }
  return url.href.replace(/\/(boat|fleet)\.json$/, '').replace(/\/?$/, '/');   // already the raw files
}

export function saved() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; }
}
/** What the boats of a fleet share: { where they came from and when: { path: text } }. */
function shared() { try { return JSON.parse(localStorage.getItem(SHARED)) || {}; } catch { return {}; } }
function store(list, files = {}) {
  const was = localStorage.getItem(SHARED), keep = {}, all = { ...shared(), ...files };
  for (const b of list) if (b.shared && all[b.shared]) keep[b.shared] = all[b.shared];      // what no boat uses any more goes
  try { if (Object.keys(keep).length) localStorage.setItem(SHARED, JSON.stringify(keep)); else localStorage.removeItem(SHARED); localStorage.setItem(KEY, JSON.stringify(list)); }
  catch { if (was) try { localStorage.setItem(SHARED, was); } catch { /* it was there before */ } throw new Error('This browser has no room left to keep the boat.'); }
}

/** The commit a GitHub repository's raw files are at now, or null if GitHub does not say (or it is not GitHub). */
async function commitOf(base) {
  const m = /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\//.exec(base); if (!m) return null;
  try {
    const r = await fetch(`https://api.github.com/repos/${m[1]}/${m[2]}/commits/${encodeURIComponent(m[3])}`, { headers: { Accept: 'application/vnd.github.sha' }, cache: 'no-cache' }), sha = r.ok ? (await r.text()).trim() : '';
    return /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  } catch { return null; }
}
/** The same raw files as they were at a commit (GitHub only). */
export const atCommit = (base, commit) => (commit ? base.replace(/^(https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/)[^/]+/, `$1${commit}`) : base);

const nameOf = (x) => String(x).slice(0, 60), pathOk = (f) => typeof f === 'string' && /^[\w./-]+\.js$/.test(f) && !f.startsWith('/') && !f.split('/').includes('..');

/**
 * Fetch the files behind a link, as they are now or at a commit: those of its boat, or of each boat of its fleet (of the one
 * named after "#" alone). Resolves a list of { id, name, url, commit, base, main, files: { path: text }, at }; a fleet's also have
 * `common`, the files they share, the same object in each.
 */
export async function fetchBoats(text, at = null) {
  const now = rawBase(text), commit = at || await commitOf(now), base = atCommit(now, commit), get = async (path) => {
    const r = await fetch(new URL(path, base), { cache: 'no-cache' });
    if (!r.ok) throw Object.assign(new Error(r.status === 404 ? `${path} was not found at ${base}` : `${path}: ${r.status} ${r.statusText}`), { missing: r.status === 404 });
    return r.text();
  };
  const json = async (path) => { try { return JSON.parse(await get(path)); } catch (e) { throw e instanceof SyntaxError ? new Error(`${path} is not valid JSON.`) : e; } };
  const all = async (list) => Object.fromEntries(await Promise.all(list.map(async (f) => [f, await get(f)]))), size = (files) => Object.values(files).reduce((n, t) => n + t.length, 0);
  const check = (man, file, list) => {
    if (!ID.test(man.id || '')) throw new Error(`${file} needs an "id" for each boat: lower case letters, digits and dashes, starting with a letter.`);
    if (!man.name) throw new Error(`${file} needs a "name" for each boat.`);
    if (list.length > MAX_FILES || !list.every(pathOk)) throw new Error(`${file} "files" must list the boat's .js files by their paths inside the repository.`);
  };
  const link = text.trim(), one = link.split('#')[1] || '', plain = link.split('#')[0], when = Date.now();
  let man, fleet = null;
  if (!one) try { man = await json('boat.json'); } catch (e) { if (!e.missing) throw e; }
  if (!man) try { fleet = await json('fleet.json'); } catch (e) { throw e.missing ? new Error(`Neither boat.json nor fleet.json was found at ${base}`) : e; }
  if (!fleet) {
    const list = [...new Set(['index.js', ...(man.files || [])])]; check(man, 'boat.json', list);
    const files = await all(list); if (size(files) > MAX_BYTES) throw new Error('That boat is too large to keep in the browser.');
    return [{ id: man.id, name: nameOf(man.name), url: link, commit, base, main: 'index.js', files, at: when }];
  }
  const boats = (Array.isArray(fleet.boats) ? fleet.boats : []).filter((b) => b && (!one || b.id === one)), common = fleet.shared || [];
  if (!boats.length) throw new Error(one ? `That fleet has no boat called "${one}".` : 'fleet.json lists no "boats".');
  if (boats.length > MAX_BOATS || !Array.isArray(common) || common.length > MAX_FILES || !common.every(pathOk)) throw new Error('fleet.json "shared" must list .js files by their paths inside the repository.');
  const lists = boats.map((b) => { const dir = String(b.dir || b.id).replace(/\/+$/, ''), list = [...new Set(['index.js', ...(b.files || [])])].map((f) => `${dir}/${f}`); check(b, 'fleet.json', list); return list; });
  if (new Set(boats.map((b) => b.id)).size < boats.length) throw new Error('fleet.json has two boats with the same id.');
  const share = await all(common), out = await Promise.all(boats.map(async (b, i) => ({ id: b.id, name: nameOf(b.name), url: `${plain}#${b.id}`, commit, base, main: lists[i][0], files: await all(lists[i]), common: share, fleet: { name: nameOf(fleet.name || plain), url: plain }, at: when })));
  if (size(share) + out.reduce((n, b) => n + size(b.files), 0) > MAX_BYTES) throw new Error('That fleet is too large to keep in the browser. Import its boats one at a time.');
  return out;
}

/** Run a fetched boat's code. Its own imports between its files are kept; shared code comes in as "boats/..." through the page's import map. */
export async function loadBoat(pkg) {
  const urls = new Map(), busy = new Set(), files = { ...(pkg.common || (pkg.shared && shared()[pkg.shared])), ...pkg.files };
  const make = (path) => {
    if (urls.has(path)) return urls.get(path);
    if (busy.has(path)) throw new Error(`${pkg.name}: ${path} imports itself in a circle.`);
    if (!Object.hasOwn(files, path)) throw new Error(`${pkg.name}: ${path} is imported but not listed in ${pkg.fleet ? 'fleet' : 'boat'}.json.`);
    busy.add(path);
    const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
    const code = files[path].replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.\.?\/[^'"]+)\2/g, (all, pre, q, spec) => {
      const to = new URL(spec, `https://x/${dir}`).pathname.slice(1);
      return `${pre}${q}${make(to)}${q}`;
    });
    busy.delete(path);
    const url = URL.createObjectURL(new Blob([`${code}\n//# sourceURL=${pkg.base}${path}`], { type: 'text/javascript' }));
    urls.set(path, url); return url;
  };
  return import(make(pkg.main || 'index.js'));
}

/** Import (or update) the boat, or the fleet, behind a link: fetch it (at a commit, if given), run each boat once to check it, and keep them all or none. Resolves the kept records. */
export async function importBoats(text, builtIn, commit = null) {
  const got = await fetchBoats(text, commit), files = {}, recs = [];
  for (const { common, ...pkg } of got) {
    const which = got.length > 1 ? `${pkg.name}: ` : '';
    if (builtIn.some((b) => b.id === pkg.id && !b.imported)) throw new Error(`"${pkg.id}" is already one of this site's own boats. It needs another id in ${pkg.fleet ? 'fleet' : 'boat'}.json.`);
    const mod = await loadBoat({ ...pkg, common });
    if (typeof mod.build !== 'function') throw new Error(`${which}index.js must export build(M).`);
    const problem = mod.SAILING ? checkSailing(mod.SAILING) : null;
    if (problem) throw new Error(`${which}SAILING: ${problem}`);
    if (common) { pkg.shared = pkg.commit ? pkg.base : `${pkg.base}@${pkg.at}`; files[pkg.shared] = common; }      // at a commit they never change; otherwise they are those of this fetch
    recs.push({ ...pkg, sailing: mod.SAILING ? JSON.parse(JSON.stringify(mod.SAILING)) : null, polars: mod.POLARS ? JSON.parse(JSON.stringify(mod.POLARS)) : null });
  }
  store([...saved().filter((b) => !recs.some((r) => r.id === b.id)), ...recs], files);
  return recs;
}

export function removeBoats(ids) { store(saved().filter((b) => !ids.includes(b.id))); }

/** Entries like those in registry.js, for the kept boats. */
export const importedEntries = () => saved().map((rec) => ({ id: rec.id, name: rec.name, imported: rec.url, sailing: rec.sailing, polars: rec.polars, load: () => loadBoat(rec) }));

const pt = (p, n = 2) => Array.isArray(p) && p.length === n && p.every(Number.isFinite);
const knots = (k) => Array.isArray(k) && k.length >= 2 && k.every((q) => pt(q)) && k.every((q, i) => !i || q[0] > k[i - 1][0]);
const KINDS = ['jib', 'genoa', 'code0', 'gennaker', 'spinnaker', 'symmetric'];

/** What is wrong with a boat's sailing specification, or null. The fields are those of src/sail/specs.js. */
export function checkSailing(S) {
  const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
  if (!num(S.displacement, 40, 200000)) return 'displacement (kg) is missing or out of range';
  if (!num(S.lwl, 2, 60)) return 'lwl (m) is missing or out of range';
  if (!num(S.kg, -5, 10)) return 'kg (height of the centre of gravity, m) is missing';
  const H = S.hull || {};
  if (!num(H.deck, 0.2, 6)) return 'hull.deck is missing';
  if (H.amas) { const A = H.amas; if (!S.mono || !num(A.x, 0.5, 20) || !num(A.deck, 0.1, 6) || !knots(A.half) || !knots(A.keelLine)) return 'hull.amas (a trimaran\'s floats, with mono: true) needs x, deck, and half and keelLine as [[s, value], ...]'; }
  if (S.mono) { for (const k of ['keelLine', 'deckHalf', 'nS', 'mS']) if (!knots(H[k])) return `hull.${k} must be [[s, value], ...] with s increasing`; if (H.ends && !pt(H.ends)) return 'hull.ends must be [aft, forward]'; }
  else { if (!num(H.c, 0.5, 10)) return 'hull.c (each hull\'s distance from the centreline) is missing'; for (const k of ['wl', 'yk']) if (!knots(H[k])) return `hull.${k} must be [[s, value], ...] with s increasing`; }
  const K = S.keel || {};
  if (!['fixed', 'swing', 'board'].includes(K.kind) || !num(K.draft, 0.1, 8) || !num(K.chord, 0.05, 10) || !Number.isFinite(K.s)) return 'keel needs kind (fixed, swing or board), draft, chord and s';
  const R = S.rudder || {};
  if (!num(R.draft, 0.1, 6) || !num(R.chord, 0.05, 3) || !Number.isFinite(R.s)) return 'rudder needs draft, chord and s';
  if (R.twin && (!S.mono || !num(R.twin.x, 0.1, 5) || !num(R.twin.cant, 0, 30))) return 'rudder.twin is for a monohull, and needs x (m off the centreline) and cant (degrees, 0 to 30)';
  const M = S.main || {};
  if (!num(M.area, 1, 1000) || !pt(M.neck) || !pt(M.clew) || !pt(M.head) || !num(M.boomMax, 30, 95)) return 'main needs area, neck, clew, head ([y, s] each) and boomMax';
  if (M.pivot != null && !Number.isFinite(M.pivot)) return 'main.pivot must be the mast\'s distance forward of the stern (m)';
  for (const k of ['throat', 'mast']) if (M[k] != null && !pt(M[k])) return `main.${k} must be [y, s]`;
  if (M.battens != null && !(Number.isInteger(M.battens.n) && M.battens.n >= 0 && M.battens.n <= 12 && (M.battens.full == null || (Number.isInteger(M.battens.full) && M.battens.full >= 0 && M.battens.full <= M.battens.n)))) return 'main.battens needs n (0 to 12) and full (how many of those run right across, 0 to n)';
  if (!Array.isArray(S.headsails)) return 'headsails must be a list (an empty one for a boat with a mainsail alone)';
  for (const h of S.headsails) if (!h.id || !h.name || !KINDS.includes(h.kind) || !num(h.area, 1, 2000) || !pt(h.tack) || !pt(h.head) || !pt(h.clew)) return `headsail "${h.id || '?'}" needs id, name, kind (${KINDS.join(', ')}), area, tack, head and clew`;
  for (const h of S.headsails) if (h.kind === 'symmetric' && !(num(h.foot, 0.5, 60) && num(h.pole?.max, 10, 90) && (num(h.pole.beam, 0.5, 10) || (num(h.pole.len, 0.5, 30) && Number.isFinite(h.pole.s))))) return `headsail "${h.id}" needs foot and pole: { len, s, max } or { beam, max }`;
  for (const [k, lo, hi] of [['rail', 0.2, 12], ['trapeze', 0.5, 6], ['heel', 4, 40], ['mastArea', 0.02, 20]]) if (S[k] != null && !num(S[k], lo, hi)) return `${k} is out of range`;
  for (const k of ['upwind', 'seal']) if (S.rig?.[k] != null && !num(S.rig[k], 0.4, 1.2)) return `rig.${k} must be between 0.4 and 1.2`;
  for (const k in S.tune || {}) if (!['sails', 'rough', 'wave'].includes(k) || !num(S.tune[k], 0.4, 2.5)) return 'tune may hold sails, rough and wave, each between 0.4 and 2.5';
  for (const k of ['poleMax', 'whiskerMax']) if (S[k] != null && !num(S[k], 10, 90)) return `${k} must be between 10 and 90 degrees`;
  if (S.phrf != null && !num(S.phrf.rating, -250, 600)) return 'phrf needs rating, seconds a mile (-250 to 600)';
  const W = S.windage || {};
  if (!num(W.front, 0.1, 500) || !num(W.side, 0.1, 1000) || !Number.isFinite(W.y)) return 'windage needs front, side and y';
  const E = S.engine || {};
  if (![1, 2].includes(E.n) || !num(E.kw, 0, 2000) || !Number.isFinite(E.sep)) return 'engine needs n (1 or 2), kw and sep';
  return null;
}
