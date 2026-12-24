// The visitor's own boats: a boat of the library with her finishes and added parts changed, under a name of her own.
//
// Only what was chosen is kept, not the boat: { id, name, base, finish, extras, at }. Her paint, name, decals and sails are
// a look like any other boat's (sail/look.js), kept under her id, so the simulator's Look page changes them too. She is built
// from her base boat each time (dress.js), and follows it when that is improved. She sails exactly as her base does: nothing
// here reaches the physics.

import { BOATS } from './registry.js';
import { SAILING, LIKE } from '../sail/specs.js';

const KEY = 'boats.custom', LOOK = 'boats.look.', KIND = 'boats.custom', MOST = 100;

/**
 * The surfaces that can be given another finish, each found on a boat by the names of her materials (dress.js), first match
 * first. A boat is only offered those she has. kind: which textures suit it.
 */
export const ROLES = [
  ['deck', 'Deck and coachroof', 'hard'], ['nonskid', 'Non-slip', 'hard'], ['teak', 'Deck planking', 'hard'], ['trim', 'Stripes and bands', 'plain'],
  ['cover', 'Sail covers and canvas', 'soft'], ['cushion', 'Cockpit cushions', 'soft'], ['net', 'Trampolines', 'plain'], ['line', 'Ropes', 'plain'],
  ['upholstery', 'Cabin upholstery', 'soft'], ['wood', 'Cabin woodwork', 'hard'], ['sole', 'Cabin floor', 'hard'],
];
/** The textures, by the kind of surface. 'own': as the builder has it, in another colour. */
export const TEXTURES = {
  hard: [['own', 'As built'], ['plain', 'Plain'], ['planks', 'Planks'], ['veneer', 'Wood grain'], ['diamond', 'Diamond tread'], ['carbon', 'Carbon weave'], ['camo', 'Camouflage']],
  soft: [['own', 'As built'], ['plain', 'Plain'], ['stripes', 'Stripes'], ['check', 'Check'], ['weave', 'Weave'], ['camo', 'Camouflage']],
  plain: [['own', 'As built'], ['plain', 'Plain']],
};
/** Parts that can be added (extras.js): id, name, the colour it comes in, and what can be set, as [key, name, least, most] in metres or a count. */
export const EXTRAS = [
  ['bimini', 'Bimini', '#1d2c46', [['s', 'Fore and aft', -1, 20], ['len', 'Length', 0.6, 6], ['wide', 'Width', 0.6, 7], ['high', 'Headroom', 1.2, 3.2], ['n', 'Solar panels', 0, 4]]],
  ['hood', 'Sprayhood', '#1d2c46', [['s', 'Fore and aft', -1, 20], ['len', 'Length', 0.5, 3], ['wide', 'Width', 0.6, 5], ['high', 'Height', 0.4, 2]]],
  ['arch', 'Stern arch with solar panels', '#d4d8db', [['s', 'Fore and aft', -1, 8], ['wide', 'Width', 0.6, 7], ['high', 'Height', 0.8, 3.5], ['n', 'Panels', 0, 4]]],
  ['german', 'German mainsheet', '#e6e4dc', [['s', 'Cleats fore and aft', 0, 20], ['wide', 'Between the two cleats', 0.3, 4], ['boom', 'Where on the boom', 0, 20]]],
  ['flag', 'Flag at the stern', '#a8262a', [['size', 'Size', 0.3, 1.8]]],
  ['burgee', 'Burgee', '#1d2c46', [['size', 'Size', 0.2, 2], ['high', 'Height above the deck', 0.5, 40]]],
  ['fenders', 'Fenders', '#1d2c46', [['n', 'Each side', 1, 6], ['size', 'Size', 0.3, 1.2]]],
  ['boards', 'Paddleboards on the rail', '#1c8f8a', [['s', 'Fore and aft', 0, 20], ['n', 'How many', 1, 2]]],
];
export const FLAGS = [['plain', 'Plain'], ['halves', 'Two halves'], ['bands', 'Three bands'], ['cross', 'Cross'], ['stripes', 'Stripes'], ['check', 'Checks']];

/** A burgee of one's own: its shapes, patterns and where it can fly. On it goes a decal, a logo, letters or a picture, none if art is not set. */
export const BURGEE = {
  shape: [['pennant', 'Pennant'], ['swallow', 'Swallowtail'], ['square', 'Square']],
  design: [['plain', 'Plain'], ['halves', 'Two halves'], ['bands', 'Bands'], ['cross', 'Cross'], ['stripes', 'Stripes'], ['border', 'Border'], ['hoist', 'Triangle'], ['disc', 'Disc']],
  where: [['halyard', 'Starboard rigging'], ['mast', 'Masthead'], ['bow', 'Bow']],
};
const PIC = /^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/, PIC_MOST = 4e5;
function cleanBurgee(e, o) {
  for (const k of ['shape', 'where', 'design']) if (BURGEE[k].some(([v]) => v === e[k])) o[k] = e[k];
  if (hex(e.color3)) o.color3 = e.color3; if (typeof e.art === 'string' && /^@?[\w-]{1,30}$/.test(e.art)) o.art = e.art;
  if (typeof e.text === 'string') o.text = e.text.slice(0, 12); if (e.mono === true) o.mono = true;
  if (Number.isFinite(e.k)) o.k = Math.min(2, Math.max(0.3, e.k)); if (Number.isFinite(e.f)) o.f = Math.min(0.9, Math.max(0.1, e.f));
  if (typeof e.pic === 'string' && e.pic.length < PIC_MOST && PIC.test(e.pic)) o.pic = e.pic; if (e.cover === true) o.cover = true;
}
/** What others are told of her added parts: all but a picture of the sailor's own. */
export const extrasToTell = (x) => (x?.burgee?.pic ? { ...x, burgee: { ...x.burgee, pic: undefined, cover: undefined } } : x);

const okId = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), hex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export function cleanFinish(x) {
  const out = {};
  for (const [id, , kind] of ROLES) { const f = obj(obj(x)[id]), o = {}; if (hex(f.color)) o.color = f.color; if (hex(f.color2)) o.color2 = f.color2; if (f.texture !== 'own' && TEXTURES[kind].some(([k]) => k === f.texture)) o.texture = f.texture; if (o.color || o.texture) out[id] = o; }
  return out;
}
export function cleanExtras(x) {
  const out = {};
  for (const [id, , , sets] of EXTRAS) {
    if (!Object.hasOwn(obj(x), id) || !x[id] || typeof x[id] !== 'object') continue; const e = x[id], o = {};
    for (const k of ['color', 'color2']) if (hex(e[k])) o[k] = e[k];
    if (FLAGS.some(([k]) => k === e.design)) o.design = e.design;
    for (const [k, , lo, hi] of sets) if (Number.isFinite(e[k])) o[k] = k === 'n' ? Math.round(Math.min(hi, Math.max(lo, e[k]))) : Math.round(Math.min(hi, Math.max(lo, e[k])) * 100) / 100;      // what is not set, extras.js fits to the boat
    if (id === 'burgee') cleanBurgee(e, o); out[id] = o;
  }
  return out;
}
export const cleanName = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40) : '');
/** One of these boats as read from storage, a file or another sailor: only what belongs in her, or null. */
export function cleanCustom(x) {
  if (!x || typeof x !== 'object' || !okId(x.base)) return null;
  return { id: /^my-[\w-]{1,36}$/.test(x.id) ? x.id : null, name: cleanName(x.name) || 'My boat', base: x.base, finish: cleanFinish(x.finish), extras: cleanExtras(x.extras), at: Number.isFinite(x.at) ? x.at : 0 };
}

/** Every custom boat kept in this browser. */
export function customs() { try { const v = JSON.parse(localStorage.getItem(KEY)); return (Array.isArray(v) ? v : []).map(cleanCustom).filter((r) => r?.id).slice(0, MOST); } catch { return []; } }
const NO_ROOM = 'This browser has no room left to keep the boat, or does not allow it. Download her as a file instead, or delete a boat you no longer want.';
export const newId = (taken = customs().map((r) => r.id)) => { let id, n = Date.now(); do id = `my-${(n++).toString(36)}`; while (taken.includes(id)); return id; };

/** The entry for the list of boats, or null while her base is not in it (a boat from git that is not in this browser, or the other version of the site). */
function entryOf(rec) {
  const b = BOATS.find((k) => k.id === rec.base && !k.custom); if (!b) return null;
  if (SAILING[b.id] && !SAILING[rec.id]) { SAILING[rec.id] = SAILING[b.id]; LIKE[rec.id] = LIKE[b.id] || b.id; }      // she sails on her base's specification and polars
  return { id: rec.id, name: rec.name, custom: rec, base: b.id, baseName: b.name, imported: b.imported, sailing: b.sailing, polars: b.polars, load: () => dressed(b, rec) };
}
/** Boat b (an entry) as rec has her: a module with build(M), like any boat's index.js. */
export async function dressed(b, rec) {
  const [mod, { dress }] = await Promise.all([b.load(), import('../dress.js')]);
  return { ...mod, build: (M) => dress(mod.build(M), M, rec, b.sailing || SAILING[b.id]) };
}
/** Put a kept boat in the list of boats, in place of what was there under her id. Returns her entry or null. */
export function register(rec) {
  const e = entryOf(rec), at = BOATS.findIndex((b) => b.id === rec.id);
  if (at >= 0) BOATS.splice(at, 1, ...(e ? [e] : [])); else if (e) BOATS.push(e);
  return e;
}

/** Keep a boat and her look, both or neither. Throws, in words for the visitor, if the browser will not. */
export function keep(rec, look) {
  const r = cleanCustom({ ...rec, at: Date.now() }), list = customs(), i = list.findIndex((k) => k.id === r.id), was = localStorage.getItem(LOOK + r.id);
  if (i < 0 && list.length >= MOST) throw new Error(`There are ${MOST} boats of your own here already. Delete one first.`);
  if (i < 0) list.push(r); else list[i] = r;
  try { localStorage.setItem(LOOK + r.id, JSON.stringify(look)); localStorage.setItem(KEY, JSON.stringify(list)); }
  catch { try { if (was == null) localStorage.removeItem(LOOK + r.id); else localStorage.setItem(LOOK + r.id, was); } catch { /* as it was */ } throw new Error(NO_ROOM); }
  return r;
}
export function forget(id) {
  localStorage.setItem(KEY, JSON.stringify(customs().filter((r) => r.id !== id))); localStorage.removeItem(LOOK + id);
  const at = BOATS.findIndex((b) => b.id === id && b.custom); if (at >= 0) BOATS.splice(at, 1);
}
export const lookKept = (id) => { try { return JSON.parse(localStorage.getItem(LOOK + id)); } catch { return null; } };

/** A boat as a file to keep or send, and back: her choices and her look, not her base's model. */
export const asFile = (rec, look) => JSON.stringify({ kind: KIND, version: 1, name: rec.name, base: rec.base, finish: rec.finish, extras: rec.extras, look }, null, 1);
export function fromFile(text) {
  let x; try { x = JSON.parse(text); } catch { /* below */ }
  if (x?.kind !== KIND) throw new Error('that is not one of these boats');
  if (!(x.version <= 1)) throw new Error('it was saved by a newer version of this site: reload the page and try again');
  const rec = cleanCustom(x); if (!rec) throw new Error('it does not say which boat it is made from');
  if (!BOATS.some((b) => b.id === rec.base && !b.custom)) throw new Error(`it is made from “${rec.base}”, which is not among the boats here`);
  return { rec: { ...rec, id: null }, look: obj(x.look) };
}

for (const r of customs()) register(r);
