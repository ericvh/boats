// Everything a visitor has made here, gathered into one document they can keep: the look of each boat, the saved
// designs, the boats of their own (boats/custom.js), the settings and links to the boats they imported. It goes into a file, or into a GitHub repository of
// their own (backup-ui.js has the controls for both).
//
// The document is also a design library (look.js): its "designs" are in a library.json's own form, so a public
// repository it is saved to can be opened by anyone on the Look page. Tokens are never in it. Boats go in as links,
// with the commit they were fetched at, not as copies of their code.

import { settingsToKeep, restoreSettings } from './settings.js';
import { saved as savedBoats } from './boats/imported.js';
import { customs, cleanCustom, keep, lookKept, register } from './boats/custom.js';
import { designs as places, cleanDesign, keepDesign } from './sail/designs.js';

const KIND = 'boats.backup', DESIGN = 'boats.look', LOOK = 'boats.look.', DESIGNS = 'boats.designs';
const MOST = 8e6, DESIGNS_MOST = 200, BOATS_MOST = 60;
export const FILE = 'library.json';

const okId = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const designsHere = () => { const v = read(DESIGNS); return Array.isArray(v) ? v : []; };

/** What this browser holds, as the document to keep. */
export function collect() {
  const looks = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = k.startsWith(LOOK) && read(k); if (v && okId(k.slice(LOOK.length))) looks[k.slice(LOOK.length)] = v; } } catch { /* storage blocked: there is nothing in it */ }
  return {
    kind: KIND, version: 1, at: new Date().toISOString(), settings: settingsToKeep(), looks,
    designs: designsHere().map(({ name, boat, look, at }) => ({ name, boat, look, at })),
    custom: customs(),
    places: places(),      // places of their own (sail/designs.js)
    boats: savedBoats().map(({ id, name, url, commit }) => ({ id, name, url, ...(commit ? { commit } : {}) })),
  };
}

/** A saved document from its text, with only what belongs in one. cleanLook is look.js's. Throws if it is something else. */
export function parse(text, cleanLook) {
  if (text.length > MOST) throw new Error('that file is too large to be one of these');
  let x; try { x = JSON.parse(text); } catch { throw new Error('that is not one of these files'); }
  if (x?.kind === DESIGN) x = { kind: KIND, version: 1, designs: [x] };        // a single design, downloaded from the Look page
  if (x?.kind !== KIND) throw new Error('that is not a file saved from here');
  if (!(x.version <= 1)) throw new Error('it was saved by a newer version of this site: reload the page and try again');
  const str = (v, n, or = '') => (typeof v === 'string' ? v.slice(0, n) : or), list = (v) => (Array.isArray(v) ? v : []), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  return {
    at: Number.isFinite(Date.parse(x.at)) ? new Date(x.at) : null, settings: Object.keys(obj(x.settings)).length ? x.settings : null,
    looks: Object.entries(obj(x.looks)).filter(([id, v]) => okId(id) && v && typeof v === 'object').map(([id, v]) => [id, cleanLook(v)]),
    designs: list(x.designs).filter((d) => d && okId(d.boat) && d.look && typeof d.look === 'object').slice(0, DESIGNS_MOST).map((d) => ({ name: str(d.name, 32) || 'Design', boat: d.boat, look: cleanLook(d.look), at: str(d.at, 30) })),
    custom: list(x.custom).map(cleanCustom).filter((r) => r?.id).slice(0, 100),
    places: list(x.places).slice(0, 40).map(cleanDesign).filter(Boolean),
    boats: list(x.boats).filter((b) => b && okId(b.id) && typeof b.url === 'string' && b.url.length < 400).slice(0, BOATS_MOST).map((b) => ({ id: b.id, name: str(b.name, 60) || b.id, url: b.url, commit: /^[0-9a-f]{40}$/.test(b.commit) ? b.commit : null })),
  };
}

const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** "3 looks, 2 designs, your settings and a link to 1 boat". */
export function summary(doc) {
  const n = Array.isArray(doc.looks) ? doc.looks.length : Object.keys(doc.looks).length;
  const own = (doc.custom || []).length, seas = (doc.places || []).length, bits = [own && `${plural(own, 'boat')} of your own`, seas && `${plural(seas, 'place')} of your own`, n && plural(n, 'look'), doc.designs.length && plural(doc.designs.length, 'design'), doc.settings && 'your settings', doc.boats.length && `${doc.boats.length === 1 ? 'a link' : 'links'} to ${plural(doc.boats.length, 'imported boat')}`].filter(Boolean);
  return bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0] || 'nothing';
}

/** Is there anything in this browser that restoring doc would write over? */
export function clashes(doc) {
  const here = customs(), bare = (r) => JSON.stringify({ ...r, at: 0 });
  return (doc.custom || []).some((r) => here.some((m) => m.id === r.id && bare(m) !== bare(r))) || doc.looks.some(([id, v]) => { const mine = read(LOOK + id); return mine && JSON.stringify(mine) !== JSON.stringify(v); })
    || designsHere().some((m) => doc.designs.some((d) => d.boat === m.boat && d.name === m.name && JSON.stringify(d.look) !== JSON.stringify(m.look)));
}

/**
 * Put a parsed document into this browser. mode: 'replace' (what it holds takes the place of what is here) or 'keep'
 * (only what is missing here is added, and the settings stay). What is here and not in it always stays. Boats are not
 * imported: they come back in `boats`, the ones missing here, for the visitor to agree to. Resolves { boats, left }:
 * left is how many looks and designs found no room.
 */
export function restore(doc, mode) {
  const replace = mode === 'replace'; let left = 0;
  const put = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  for (const [id, look] of doc.looks) if ((replace || !read(LOOK + id)) && !put(LOOK + id, look)) left++;
  for (const r of doc.custom || []) { if (!replace && customs().some((m) => m.id === r.id)) continue; try { register(keep(r, lookKept(r.id) || {})); } catch { left++; } }      // their looks are among the looks above
  for (const r of doc.places || []) { if (!replace && places().some((m) => m.id === r.id)) continue; try { keepDesign(r); } catch { left++; } }
  let list = designsHere(); const stamp = Date.now().toString(36);
  doc.designs.forEach((d, i) => {
    const there = list.findIndex((m) => m.boat === d.boat && m.name === d.name); if (there >= 0 && !replace) return;
    const next = there >= 0 ? list.map((m, j) => (j === there ? { ...m, look: d.look, at: d.at } : m)) : [...list, { id: `${stamp}-${i}`, ...d }];
    if (put(DESIGNS, next)) list = next; else left++;
  });
  if (doc.settings && replace) restoreSettings(doc.settings);
  const have = new Set(savedBoats().map((b) => b.id));
  return { boats: doc.boats.filter((b) => !have.has(b.id)), left };
}

// ------------------------------------------------------------------ a GitHub repository of the visitor's own

/** owner/repo[/folder], or a link to either, as { owner, repo, folder, ref }; null if it is neither. */
export function repoPlace(text) {
  const t = String(text).trim().replace(/^git@github\.com:/, '').replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  if (/^https?:/i.test(t)) return null;
  const [owner, repo0, ...rest] = t.split('/'), repo = (repo0 || '').replace(/\.git$/, ''), tree = rest[0] === 'tree' || rest[0] === 'blob', folder = (tree ? rest.slice(2) : rest).filter((p) => p !== FILE);
  if (!/^[\w-]+$/.test(owner) || !/^[\w.-]+$/.test(repo) || /^\.+$/.test(repo) || folder.some((p) => !p || /^\.+$/.test(p))) return null;
  return { owner, repo, folder: folder.join('/'), ref: tree ? rest[1] || null : null };
}

const address = (P) => `https://api.github.com/repos/${P.owner}/${P.repo}/contents/${[...P.folder.split('/').filter(Boolean), FILE].map(encodeURIComponent).join('/')}`;
const head = (token, accept) => ({ Accept: accept, ...(token ? { Authorization: `Bearer ${token}` } : {}) });
async function trouble(r, P, token) {
  const limited = r.status === 429 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0');
  if (limited) return new Error('GitHub asks to wait a while before trying again');
  if (r.status === 401) return new Error('GitHub does not accept that token. It may have run out or been mistyped');
  if (r.status === 403) return new Error(`the token may not do that. It needs “Contents: read and write” for ${P.owner}/${P.repo}`);
  if (r.status === 404) return new Error(token ? `GitHub finds no ${P.owner}/${P.repo} that this token may use` : `nothing saved was found in ${P.owner}/${P.repo}${P.folder ? `/${P.folder}` : ''}. If it is private, it needs a token`);
  return new Error(`GitHub said ${r.status}`);
}

/** What is saved in the repository: its text and version (sha), or null if there is nothing yet. */
export async function fetchSaved(P, token) {
  const at = address(P) + (P.ref ? `?ref=${encodeURIComponent(P.ref)}` : '');
  const r = await fetch(at, { headers: head(token, 'application/vnd.github.object+json'), cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw await trouble(r, P, token);
  const info = await r.json(); if (info.type !== 'file') throw new Error(`${FILE} there is not a file`);
  if (info.encoding === 'base64' && info.content) return { sha: info.sha, text: new TextDecoder().decode(Uint8Array.from(atob(info.content.replace(/\s/g, '')), (c) => c.charCodeAt(0))) };
  const raw = await fetch(at, { headers: head(token, 'application/vnd.github.raw+json'), cache: 'no-store' });   // over 1 MB it comes by itself
  if (!raw.ok) throw await trouble(raw, P, token);
  return { sha: info.sha, text: await raw.text() };
}

/**
 * The document as it goes into a repository which may already have a library.json: what someone wrote there by hand
 * (the logos, designs kept as files of their own, anything else) stays.
 */
export function asLibrary(doc, there) {
  let old = null; try { old = there && JSON.parse(there); } catch { throw new Error(`${FILE} there is not valid JSON, so it was left alone`); }
  if (!old || typeof old !== 'object' || Array.isArray(old)) old = {};
  const byHand = (Array.isArray(old.designs) ? old.designs : []).filter((d) => d && (old.kind !== KIND || (d.url && !d.look)));
  return { ...old, ...doc, images: Array.isArray(old.images) ? old.images : [], designs: [...doc.designs, ...byHand.filter((d) => !doc.designs.some((m) => m.name === d.name && m.boat === d.boat))] };
}

/** Write the document as one commit. there: what fetchSaved gave, or null. Resolves { sha, url } of it. */
export async function commitSaved(P, token, doc, there) {
  const bytes = new TextEncoder().encode(`${JSON.stringify(asLibrary(doc, there?.text), null, 1)}\n`); let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const r = await fetch(address(P), { method: 'PUT', headers: head(token, 'application/vnd.github+json'), body: JSON.stringify({ message: `Boats: ${summary(doc)}`, content: btoa(bin), ...(there ? { sha: there.sha } : {}), ...(P.ref ? { branch: P.ref } : {}) }) });
  if (r.status === 409 || r.status === 422) throw new Error('the copy there changed in the meantime: try again');
  if (!r.ok) throw await trouble(r, P, token);
  const x = await r.json(); return { sha: x.content.sha, url: x.commit.html_url };
}
