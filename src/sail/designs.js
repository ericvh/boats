// Places of the visitor's own (the location designer): a real place with things added to it, or a made-up sea with its own
// islands. No graphics here: designer.js is the chart they are drawn on, landmarks.js builds what stands in them, and
// isles.js takes the islands. They are kept in this browser, go into the backup (backup.js), and go to the others when
// sailing together (world.js), so a design must stay small.
//
// A design: { id, name, base: { lat, lon, name } or null for a made-up sea, isles: [{ x, z, r, h, a }] (made-up only),
// things: [{ k, n, p, to, h }] and bridges [{ k: 'bridge', kind, n, p, q, clear }], start: { p, to } or null }.
// A point p is [lat, lon] in a real place and [x, z] in metres (x east, z south) in a made-up one.

const xz = (x, z) => ['xz', x, z];                      // a point of a made-up chart, as landmarks.js takes it

const KEY = 'boats.places', MOST = 40, THINGS = 80, ISLES = 30, BYTES = 9000;
export const SEA = 12000;                                  // a made-up sea reaches this far from its middle, metres
const DEG = Math.PI / 180, num = (v, lo, hi, or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or), str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '');

/** What the designer can put down: [kind, what it is called, usual height, least, most, what landmarks.js is told for that height]. */
export const CATALOGUE = [
  ['lighthouse', 'Lighthouse', 24, 8, 70, (h) => ({ h })],
  ['screwpile', 'Light on piles', 13, 8, 25, (h) => ({ h, sea: true, solid: 8 })],
  ['tower', 'Tower block', 90, 20, 450, (h) => ({ h, w: num(h * 0.3, 16, 46) })],
  ['hall', 'Building', 14, 5, 60, (h) => ({ h, w: num(h * 4, 24, 120), d: num(h * 1.6, 12, 50) })],
  ['church', 'Church', 40, 15, 120, (h) => ({ h })],
  ['cathedral', 'Cathedral', 44, 25, 90, (h) => ({ h, l: h * 2.5, w: h * 0.9 })],
  ['domed', 'Domed hall', 50, 20, 110, (h) => ({ h, w: h * 0.8, d: h * 0.6 })],
  ['fort', 'Fort', 12, 6, 30, (h) => ({ h, wide: h * 2.5, keep: h * 0.6 })],
  ['needle', 'Viewing tower', 180, 60, 400, (h) => ({ h })],
  ['wheel', 'Big wheel', 60, 25, 170, (h) => ({ h: h * 0.52, d: h * 0.9 })],
  ['stadium', 'Stadium', 45, 20, 70, (h) => ({ h, r: h * 2.4 })],
  ['pyramid', 'Pyramid tower', 200, 40, 320, (h) => ({ h, w: h * 0.2 })],
  ['chimney', 'Chimney', 120, 30, 300, (h) => ({ h, r: num(h * 0.045, 2.5, 9) })],
  ['mast', 'Radio mast', 150, 40, 400, (h) => ({ h })],
  ['crane', 'Harbour crane', 70, 40, 110, (h) => ({ h })],
  ['turbine', 'Wind turbine', 90, 50, 160, (h) => ({ h, sea: true, solid: 5 })],
];
/** The bridges: [kind, what it is called, usual room under it]. */
export const BRIDGES = [['suspension', 'Suspension bridge', 50], ['stayed', 'Cable-stayed bridge', 35], ['arch', 'Arch bridge', 40], ['beam', 'Low bridge', 12]];
const SPAN = [40, 3000], ROOM = [3, 90];
const item = (k) => CATALOGUE.find((c) => c[0] === k);
export const labelOf = (t) => (t.k === 'bridge' ? BRIDGES.find((b) => b[0] === t.kind)?.[1] : item(t.k)?.[1]) || 'Thing';

const newId = () => `p${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/** A design with only what belongs in one, whoever it came from. Null if it is not one. */
export function cleanDesign(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const B = d.base, base = B && Number.isFinite(B.lat) && Number.isFinite(B.lon) ? { lat: +num(B.lat, -85, 85, 0).toFixed(4), lon: +num(B.lon, -180, 180, 0).toFixed(4), name: str(B.name, 60) || 'there' } : null;
  const pt = (p) => (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite) ? null : base ? [+num(p[0], base.lat - 0.2, base.lat + 0.2, 0).toFixed(5), +num(p[1], base.lon - 0.4, base.lon + 0.4, 0).toFixed(5)] : [Math.round(num(p[0], -SEA, SEA, 0)), Math.round(num(p[1], -SEA, SEA, 0))]);
  const list = (v) => (Array.isArray(v) ? v : []), to = (v) => Math.round(((num(v, -720, 720, 0) % 360) + 360) % 360), things = [];
  for (const t of list(d.things)) {
    if (things.length >= THINGS || !t || typeof t !== 'object') continue; const p = pt(t.p), n = str(t.n, 40); if (!p) continue;
    if (t.k === 'bridge') { const q = pt(t.q), kind = BRIDGES.find((b) => b[0] === t.kind); if (q && kind && (p[0] !== q[0] || p[1] !== q[1])) things.push({ k: 'bridge', kind: kind[0], n, p, q, clear: Math.round(num(t.clear, ...ROOM, kind[2])) }); continue; }
    const c = item(t.k); if (c) things.push({ k: c[0], n, p, to: to(t.to), h: Math.round(num(t.h, c[3], c[4], c[2])) });
  }
  const isles = base ? [] : list(d.isles).filter((o) => o && [o.x, o.z, o.r, o.h].every(Number.isFinite)).slice(0, ISLES).map((o) => ({ x: Math.round(num(o.x, -SEA, SEA, 0)), z: Math.round(num(o.z, -SEA, SEA, 0)), r: Math.round(num(o.r, 60, 1500, 300)), h: Math.round(num(o.h, 3, 400, 60)), a: +num(o.a, 0, 6.3, 1).toFixed(2) }));
  const sp = d.start && pt(d.start.p);
  return { id: typeof d.id === 'string' && /^[\w-]{1,24}$/.test(d.id) ? d.id : newId(), name: str(d.name, 40) || (base ? base.name : 'My sea'), base, isles, things, start: sp ? { p: sp, to: to(d.start.to) } : null, at: num(d.at, 0, 1e14, 0) };
}

/** A new design of the chart there is now: place (place.js) for a real one, or the islands of a made-up one. */
export const newDesign = (place, isles = [], name = '') => cleanDesign({ id: newId(), name: name || (place ? place.name : 'My sea'), base: place ? { lat: place.lat, lon: place.lon, name: place.name } : null, isles, things: [] });

/** A design's name among charts, which changes when the design does: sailing together, boats are on one chart only if they have the same. */
export function designKey(d) { if (!d) return ''; const s = JSON.stringify([d.base, d.isles, d.things]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 16777213; return `${d.id}.${h.toString(36)}`; }
/** Is it small enough to send to the others when sailing together? */
export const fits = (d) => JSON.stringify({ ...d, at: 0 }).length <= BYTES;

/** What landmarks.js is to build for a design: its things, in that module's own words. */
export function thingsOf(d) {
  if (!d) return []; const at = (p) => (d.base ? p : xz(p[0], p[1])), m = d.base ? ([la, lo]) => [(lo * 111320) * Math.cos(d.base.lat * DEG), -la * 110540] : (p) => p;
  return d.things.map((t) => {
    if (t.k !== 'bridge') return { k: t.k, n: t.n, at: at(t.p), to: t.to, ...item(t.k)[5](t.h) };
    const a = m(t.p), b = m(t.q), span = Math.min(SPAN[1], Math.max(SPAN[0], Math.hypot(a[0] - b[0], a[1] - b[1]))), high = t.kind === 'beam' ? 0 : t.kind === 'arch' ? span * 0.2 : t.kind === 'stayed' ? span * 0.2 : span * 0.115;
    return { k: 'bridge', kind: t.kind, n: t.n, a: at(t.p), b: at(t.q), clear: t.clear, deck: t.clear + (span > 500 ? 7 : span > 150 ? 4 : 2), top: t.clear + 8 + high, width: span > 500 ? 26 : span > 150 ? 20 : 12, side: t.kind === 'suspension' ? span * 0.28 : t.kind === 'stayed' ? span * 0.42 : 0, step: 50 };
  });
}

/** Where a design starts her, { x, z, heading }, if that is afloat: toXZ is the place's, depth(x, z) the water there. Null if it has none, or it is dry. */
export function startOf(d, toXZ, depth) { if (!d?.start) return null; const [x, z] = d.base ? toXZ(...d.start.p) : d.start.p; return depth(x, z) >= 2.5 ? { x, z, heading: d.start.to } : null; }
/** The nearest water of 5 m or more to a point, for a start: [x, z], or null if there is none within 6 km. */
export function afloat(depth, x = 0, z = 0) { for (let r = 0; r <= 6000; r += 60) for (let i = 0, n = Math.max(1, Math.round(r / 30)); i < n; i++) { const a = (i / n) * Math.PI * 2, px = x + r * Math.sin(a), pz = z - r * Math.cos(a); if (depth(px, pz) >= 5) return [px, pz]; } return null; }

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
/** The designs kept in this browser, newest first. */
export function designs() { try { const v = JSON.parse(store()?.getItem(KEY)); return (Array.isArray(v) ? v : []).map(cleanDesign).filter(Boolean).slice(0, MOST); } catch { return []; } }
/** Keep a design here (in place of the one it was). Gives it back as kept; throws if there is no room. */
export function keepDesign(d) {
  const r = cleanDesign({ ...d, at: Date.now() }); if (!r) throw new Error('That is not a place.'); const list = [r, ...designs().filter((q) => q.id !== r.id)]; if (list.length > MOST) throw new Error(`There is room for ${MOST} places: delete one first.`);
  try { store().setItem(KEY, JSON.stringify(list)); } catch { throw new Error('This browser has no room left to keep it.'); } return r;
}
export function dropDesign(id) { try { store().setItem(KEY, JSON.stringify(designs().filter((q) => q.id !== id))); } catch { /* it stays */ } }
/** A design as a file to keep or pass on, and back from one. */
export const toFile = (d) => JSON.stringify({ kind: 'boats.place', version: 1, place: { ...d } }, null, 1);
export function fromFile(text) { let x; try { x = JSON.parse(text); } catch { throw new Error('That is not a place saved from here.'); } if (x?.kind !== 'boats.place' || !(x.version <= 1)) throw new Error('That is not a place saved from here.'); const d = cleanDesign({ ...x.place, id: null }); if (!d) throw new Error('That is not a place saved from here.'); return d; }
