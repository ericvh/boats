// Landmarks: the buildings, bridges and lighthouses of a place, and what they do to a boat. No graphics here:
// landmarks-view.js draws what is laid out. What stands where is in landmarks/sets.js, and a visitor can add their own (designs.js).
//
// A bridge has so much room under it: a mast higher than that does not pass (app.js brings it down, if things can break).
// Piers, and whatever stands in the water, are as hard as rock: the boat grounds on them as she would on a reef.

import { Build, KINDS, bridge, dam } from './structures.js';
import { SETS } from './landmarks/sets.js';

const DEG = Math.PI / 180, KM = 1000, CELL = 120;
const TINTS = [[0x7f98a8, 2], [0x6d8797, 2], [0x93a3ab, 2], [0xa9a59a, 1], [0xcfc8b8, 1], [0x8a8f93, 1], [0x9fb0b8, 2], [0x5f7482, 2], [0xd8d4ca, 1], [0x4f5f6b, 2], [0xb7ada0, 1]];

/** The sets of landmarks a chart with its middle here would show any of. */
export function setsNear(lat, lon) { return SETS.filter((s) => Math.hypot((s.at[0] - lat) * 111.2, (s.at[1] - lon) * 111.2 * Math.cos(lat * DEG)) < 40); }

/** Where a thing's point is on the chart: it has [x, z] in metres on a made-up chart, or [lat, lon] on a real one. */
const where = (place, p) => (p.length === 3 ? [p[1], p[2]] : place.toXZ(p[0], p[1]));
/** A point for a made-up chart, which has no latitude: ['xz', x, z]. */
export const xz = (x, z) => ['xz', x, z];

/**
 * Build everything that stands on a chart. place: { toXZ, ground, inside } (place.js, or the made-up islands).
 * sets: [{ ...a set of SETS, blocks: the outlines of its json, or none }]. things: more of them, the visitor's own.
 * Gives { build (structures.js), names: [{ text, x, z, kind }], bridges: [{ name, clear, line }], ground: a Ground }.
 */
export function layOut(place, sets, things = [], { light = false } = {}) {
  const B = new Build(), names = [], bridges = [], inside = (x, z) => !place.inside || place.inside(x, z, 30);
  const put = (t) => {
    if (t.k === 'bridge' || t.k === 'dam') {
      const a = where(place, t.a), b = where(place, t.b); if (!inside(...a) && !inside(...b)) return; const from = B.decks.length, lines = B.lines.length;
      if (t.k === 'dam') dam(B, { ...t, a, b }); else bridge(B, { ...t, a, b, ends: (t.ends || [null, null]).map((p) => p && where(place, p)), ground: (x, z) => place.ground(x, z) });
      for (const d of B.decks.slice(from)) d.push(t.n || 'bridge'); const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (t.n && !names.some((q) => q.text === t.n)) names.push({ text: t.n, x: mid[0], z: mid[1], kind: t.k, ...(t.k === 'bridge' ? { clear: t.clear ?? (t.deck ?? 60) - 5 } : {}) }); bridges.push(...B.lines.slice(lines).map((line) => ({ name: t.n, line }))); return;
    }
    if (!KINDS[t.k]) return; const [x, z] = where(place, t.at); if (!inside(x, z)) return;
    // the ground under it: the lowest round about, as the heights of some places have the big buildings in them
    const far = t.clear ? 55 : 22, g = Math.min(place.ground(x, z), ...[0, 60, 120, 180, 240, 300].map((a) => place.ground(x + far * Math.sin(a * DEG), z - far * Math.cos(a * DEG)))), wet = t.sea || place.ground(x, z) < 0.3, r = t.solid || 9;
    B.at(x, z, t.to || 0, Math.max(g, 1.2)); B.down = Math.max(4, Math.min(g, 1.2) - Math.min(g, 0) + 4); KINDS[t.k](B, t); if (wet) B.solid(0, 0, r);
    if (t.n) names.push({ text: t.n, x, z, kind: t.k });
  };
  for (const s of sets) {
    for (const t of s.things) put(t); if (!s.blocks?.length) continue;
    const [la, lo] = s.at, kx = Math.cos(la * DEG) * 111320, kz = 110540, gone = s.things.filter((t) => t.gone || t.clear).flatMap((t) => (t.at ? [t.at] : [t.a, t.b]).map((q) => [(q[1] - lo) * kx, (la - q[0]) * kz, t.gone || t.clear]));
    s.blocks.forEach(([h, from, ...xy], n) => {
      if (light && h < 60) return; const pts = []; let cx = 0, cz = 0; for (let i = 0; i < xy.length; i += 2) { cx += xy[i] / (xy.length / 2); cz += xy[i + 1] / (xy.length / 2); }
      if (gone.some(([x, z, r]) => Math.hypot(cx - x, cz - z) < r)) return;
      for (let i = 0; i < xy.length; i += 2) pts.push(place.toXZ(la - xy[i + 1] / kz, lo + xy[i] / kx)); const mid = place.toXZ(la - cz / kz, lo + cx / kx); if (!inside(...mid)) return;
      const low = Math.min(place.ground(...mid), ...pts.map((p) => place.ground(...p))), base = Math.max(1, low), [tint, glass] = TINTS[(n * 7 + Math.round(h)) % TINTS.length];
      B.at(0, 0).paint(tint, h > 45 ? glass : 1).prism(pts, from ? base + from : low - 2, base + h); if (h >= 150) B.at(...mid).warn(0, base + h + 2, 0);
    });
  }
  for (const t of things) put(t);
  B.at(0, 0); return { build: B, names, bridges, ground: new Ground(B.solids, B.decks) };
}

/** What of the landmarks a boat can hit. solids: [[x, z, radius]]. decks: [[x0, z0, x1, z1, half its width, how high its underside at each end, its name]]. */
export class Ground {
  constructor(solids = [], decks = []) {
    this.decks = decks; this.cells = new Map(); this.n = solids.length;
    for (const s of solids) for (let i = Math.floor((s[0] - s[2]) / CELL); i <= Math.floor((s[0] + s[2]) / CELL); i++) for (let j = Math.floor((s[1] - s[2]) / CELL); j <= Math.floor((s[1] + s[2]) / CELL); j++) { const k = `${i},${j}`; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(s); }
  }
  /** Height of what stands in the water here, metres above mean sea level; far below it where nothing does. */
  bed(x, z) {
    if (!this.n) return -1e3; const list = this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`); if (!list) return -1e3;
    let h = -1e3; for (const s of list) { const d = Math.hypot(x - s[0], z - s[1]); if (d < s[2] + 1.5) h = Math.max(h, d < s[2] ? 4 : 4 - (d - s[2]) * 30); } return h;
  }
  /** The lowest thing overhead here: { clear: metres above mean sea level, name }, or null under the open sky. */
  over(x, z) {
    let best = null;
    for (const [x0, z0, x1, z1, half, ya, yb, name] of this.decks) {
      const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz, t = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l2)); if (Math.hypot(x - x0 - dx * t, z - z0 - dz * t) > half) continue;
      const y = ya + (yb - ya) * t; if (!best || y < best.clear) best = { clear: y, name };
    }
    return best;
  }
}

/** How high a boat's rig reaches above the water, metres: her air draft. */
export const airDraft = (spec) => (spec.main?.head?.[0] ?? 10) + 0.6;
export { SETS, KM };
