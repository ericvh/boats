// Boats imported from git repositories (GitHub, or anything that serves a repository's raw files).
//
// A boat repository has a boat.json at its top (or in the folder the link points at), listing the
// boat's files: see boat-template/ and its AGENTS.md. Its files are fetched once, kept in this
// browser, and run from there, so a boat stays as it was until "Update" fetches it again.
// Importing runs that repository's code in this page: only import boats from people you trust.

const KEY = 'boats.imported';
const ID = /^[a-z][a-z0-9-]{1,31}$/;
const MAX_FILES = 64, MAX_BYTES = 2e6;

/** Turn what someone pastes into the address of the repository's raw files, ending in "/". */
export function rawBase(text) {
  let u = text.trim().replace(/\.git$/, '').replace(/\/+$/, '');
  const local = /^\.{0,2}\//.test(u);                         // a folder of this site, as ./boat-template
  let m = local ? null : u.match(/^git@github\.com:([^/]+)\/(.+)$/) || u.match(/^([\w.-]+)\/([\w.-]+)$/);      // git@github.com:owner/repo, or owner/repo
  if (m) u = `https://github.com/${m[1]}/${m[2]}`;
  if (!local && !/^https?:\/\//.test(u)) u = `https://${u}`;
  if (local) return globalThis.location ? new URL(`${u}/`, location.href).href : `${u}/`;
  const m2 = u.match(/^https?:\/\/([^/?#]+)([^?#]*)/);                 // no URL class needed, so the checks can run this too
  if (!m2) throw new Error('not a link');
  const url = { hostname: m2[1].toLowerCase().replace(/^www\./, ''), href: `https://${m2[1]}${m2[2]}` }, p = m2[2].split('/').filter(Boolean);
  if (url.hostname === 'github.com' && p.length >= 2) {        // github.com/owner/repo[/tree|blob/ref/path]
    const [o, r, kind, ref, ...rest] = p, path = (kind === 'tree' || kind === 'blob') ? rest.filter((x) => x !== 'boat.json') : [];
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
  return url.href.replace(/\/boat\.json$/, '').replace(/\/?$/, '/');   // already the raw files
}

export function saved() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; }
}
function store(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { throw new Error('This browser has no room left to keep the boat.'); }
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

/** Fetch a boat's files, as they are now or at a commit. Resolves { id, name, url, commit, base, files: { path: text }, at }. */
export async function fetchBoat(text, at = null) {
  const now = rawBase(text), commit = at || await commitOf(now), base = atCommit(now, commit), get = async (path) => {
    const r = await fetch(new URL(path, base), { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status === 404 ? `${path} was not found at ${base}` : `${path}: ${r.status} ${r.statusText}`);
    return r.text();
  };
  let man;
  try { man = JSON.parse(await get('boat.json')); } catch (e) { throw new Error(e instanceof SyntaxError ? 'boat.json is not valid JSON.' : e.message); }
  if (!ID.test(man.id || '')) throw new Error('boat.json needs an "id": lower case letters, digits and dashes, starting with a letter.');
  if (!man.name) throw new Error('boat.json needs a "name".');
  const list = [...new Set(['index.js', ...(man.files || [])])];
  if (list.length > MAX_FILES || list.some((f) => typeof f !== 'string' || !/^[\w./-]+\.js$/.test(f) || f.split('/').includes('..'))) throw new Error('boat.json "files" must list the boat\'s .js files by their paths inside the repository.');
  const files = {}; let bytes = 0;
  for (const f of list) { files[f] = await get(f); bytes += files[f].length; }
  if (bytes > MAX_BYTES) throw new Error('That boat is too large to keep in the browser.');
  return { id: man.id, name: String(man.name).slice(0, 60), url: text.trim(), commit, base, files, at: Date.now() };
}

/** Run a fetched boat's code. Its own imports between its files are kept; shared code comes in as "boats/..." through the page's import map. */
export async function loadBoat(pkg) {
  const urls = new Map(), busy = new Set();
  const make = (path) => {
    if (urls.has(path)) return urls.get(path);
    if (busy.has(path)) throw new Error(`${pkg.name}: ${path} imports itself in a circle.`);
    if (!(path in pkg.files)) throw new Error(`${pkg.name}: ${path} is imported but not listed in boat.json.`);
    busy.add(path);
    const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
    const code = pkg.files[path].replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.\.?\/[^'"]+)\2/g, (all, pre, q, spec) => {
      const to = new URL(spec, `https://x/${dir}`).pathname.slice(1);
      return `${pre}${q}${make(to)}${q}`;
    });
    busy.delete(path);
    const url = URL.createObjectURL(new Blob([`${code}\n//# sourceURL=${pkg.base}${path}`], { type: 'text/javascript' }));
    urls.set(path, url); return url;
  };
  return import(make('index.js'));
}

/** Import (or update) a boat: fetch it (at a commit, if given), run it once to check it, keep it. Resolves the kept record. */
export async function importBoat(text, builtIn, commit = null) {
  const pkg = await fetchBoat(text, commit);
  if (builtIn.some((b) => b.id === pkg.id && !b.imported)) throw new Error(`"${pkg.id}" is already one of this site's own boats. Give it another id in boat.json.`);
  const mod = await loadBoat(pkg);
  if (typeof mod.build !== 'function') throw new Error('index.js must export build(M).');
  const problem = mod.SAILING ? checkSailing(mod.SAILING) : null;
  if (problem) throw new Error(`SAILING: ${problem}`);
  const rec = { ...pkg, sailing: mod.SAILING ? JSON.parse(JSON.stringify(mod.SAILING)) : null, polars: mod.POLARS ? JSON.parse(JSON.stringify(mod.POLARS)) : null };
  store([...saved().filter((b) => b.id !== rec.id), rec]);
  return rec;
}

export function removeBoat(id) { store(saved().filter((b) => b.id !== id)); }

/** Entries like those in registry.js, for the kept boats. */
export const importedEntries = () => saved().map((rec) => ({ id: rec.id, name: rec.name, imported: rec.url, sailing: rec.sailing, polars: rec.polars, load: () => loadBoat(rec) }));

const pt = (p, n = 2) => Array.isArray(p) && p.length === n && p.every(Number.isFinite);
const knots = (k) => Array.isArray(k) && k.length >= 2 && k.every((q) => pt(q)) && k.every((q, i) => !i || q[0] > k[i - 1][0]);
const KINDS = ['jib', 'genoa', 'code0', 'gennaker', 'spinnaker', 'symmetric'];

/** What is wrong with a boat's sailing specification, or null. The fields are those of src/sail/specs.js. */
export function checkSailing(S) {
  const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
  if (!num(S.displacement, 100, 200000)) return 'displacement (kg) is missing or out of range';
  if (!num(S.lwl, 2, 60)) return 'lwl (m) is missing or out of range';
  if (!num(S.kg, -5, 10)) return 'kg (height of the centre of gravity, m) is missing';
  const H = S.hull || {};
  if (!num(H.deck, 0.2, 6)) return 'hull.deck is missing';
  if (S.mono) { for (const k of ['keelLine', 'deckHalf', 'nS', 'mS']) if (!knots(H[k])) return `hull.${k} must be [[s, value], ...] with s increasing`; if (H.ends && !pt(H.ends)) return 'hull.ends must be [aft, forward]'; }
  else { if (!num(H.c, 0.5, 10)) return 'hull.c (each hull\'s distance from the centreline) is missing'; for (const k of ['wl', 'yk']) if (!knots(H[k])) return `hull.${k} must be [[s, value], ...] with s increasing`; }
  const K = S.keel || {};
  if (!['fixed', 'swing', 'board'].includes(K.kind) || !num(K.draft, 0.1, 8) || !num(K.chord, 0.05, 10) || !Number.isFinite(K.s)) return 'keel needs kind (fixed, swing or board), draft, chord and s';
  const R = S.rudder || {};
  if (!num(R.draft, 0.1, 6) || !num(R.chord, 0.05, 3) || !Number.isFinite(R.s)) return 'rudder needs draft, chord and s';
  if (R.twin && (!S.mono || !num(R.twin.x, 0.1, 5) || !num(R.twin.cant, 0, 30))) return 'rudder.twin is for a monohull, and needs x (m off the centreline) and cant (degrees, 0 to 30)';
  const M = S.main || {};
  if (!num(M.area, 1, 1000) || !pt(M.neck) || !pt(M.clew) || !pt(M.head) || !num(M.boomMax, 30, 95)) return 'main needs area, neck, clew, head ([y, s] each) and boomMax';
  if (M.battens != null && !(Number.isInteger(M.battens.n) && M.battens.n >= 0 && M.battens.n <= 12 && (M.battens.full == null || (Number.isInteger(M.battens.full) && M.battens.full >= 0 && M.battens.full <= M.battens.n)))) return 'main.battens needs n (0 to 12) and full (how many of those run right across, 0 to n)';
  if (!Array.isArray(S.headsails) || !S.headsails.length) return 'headsails must list at least one sail';
  for (const h of S.headsails) if (!h.id || !h.name || !KINDS.includes(h.kind) || !num(h.area, 1, 2000) || !pt(h.tack) || !pt(h.head) || !pt(h.clew)) return `headsail "${h.id || '?'}" needs id, name, kind (${KINDS.join(', ')}), area, tack, head and clew`;
  for (const h of S.headsails) if (h.kind === 'symmetric' && !(num(h.foot, 0.5, 60) && num(h.pole?.max, 10, 90) && (num(h.pole.beam, 0.5, 10) || (num(h.pole.len, 0.5, 30) && Number.isFinite(h.pole.s))))) return `headsail "${h.id}" needs foot and pole: { len, s, max } or { beam, max }`;
  for (const k of ['poleMax', 'whiskerMax']) if (S[k] != null && !num(S[k], 10, 90)) return `${k} must be between 10 and 90 degrees`;
  const W = S.windage || {};
  if (!num(W.front, 0.1, 500) || !num(W.side, 0.1, 1000) || !Number.isFinite(W.y)) return 'windage needs front, side and y';
  const E = S.engine || {};
  if (![1, 2].includes(E.n) || !num(E.kw, 1, 2000) || !Number.isFinite(E.sep)) return 'engine needs n (1 or 2), kw and sep';
  return null;
}
