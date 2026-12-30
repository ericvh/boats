// The made-up islands' shape: where they lie, their shores, and the height of their ground. No graphics here: chart.js draws
// them, and the native app (native/visionos) sails among them when you sail together there.
// World coordinates: x east, z south, metres, with the boat starting at 0, 0.

const SHELVE = 1 / 11;                                    // slope of the bottom off the beaches
const HOME = [
  { x: -1250, z: -1500, r: 330, h: 74, a: 0.7 }, { x: 1750, z: -700, r: 420, h: 96, a: 2.1 },
  { x: 1050, z: 1500, r: 210, h: 38, a: 4.4 }, { x: -1700, z: 900, r: 260, h: 52, a: 5.2 }, { x: 250, z: -2500, r: 520, h: 120, a: 3.3 },
];
/** The islands there are now: the ones above, unless a place of the visitor's own has others (designs.js). The same array always. */
export const ISLANDS = HOME.map((o) => ({ ...o }));
/** Other islands, [{ x, z, r, h, a }], or none for the ones above again. True if they are not the ones above. */
export function setIslands(list) { ISLANDS.splice(0, ISLANDS.length, ...(list || HOME).map((o) => ({ ...o }))); return !!list; }
const STRAND = 1.4;                                       // height of the top of the beach
export const shore = (o, th) => o.r * (1 + 0.2 * Math.sin(2 * th + o.a) + 0.1 * Math.sin(3 * th + 2 * o.a) + 0.05 * Math.sin(7 * th + o.a * 3));
export const rough = (x, z) => Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) * 0.5 + Math.sin(x * 0.053 + z * 0.041) * 0.3 + Math.cos(x * 0.11 - z * 0.093) * 0.16;

/** Outline [x, z] of an island where the water is d metres deep (0 = the shore). */
export const contour = (o, d, n = 120) => Array.from({ length: n }, (_, i) => { const th = (i / n) * Math.PI * 2, r = shore(o, th) + d / SHELVE; return [o.x + r * Math.cos(th), o.z + r * Math.sin(th)]; });

/** Height of an island's ground above mean sea level; f: 0 at its middle, 1 at the shore. Below, the sea bed. */
export const rise = (o, f, edge, x, z) => (f >= 1 ? -(f - 1) * edge * SHELVE : STRAND * Math.min(1, (1 - f) * 12) + o.h * Math.pow(1 - f * f, 1.5) * (1 + 0.55 * rough(x, z)));

/** Height of the made-up islands' ground above mean sea level. */
export const groundAt = (x, z) => groundOf(ISLANDS, x, z);
/** The same for any islands, [{ x, z, r, h, a }]. */
export function groundOf(list, x, z) { let h = -40; for (const o of list) { const dx = x - o.x, dz = z - o.z, r = Math.hypot(dx, dz); if (r < o.r * 2.6) { const edge = shore(o, Math.atan2(dz, dx)); h = Math.max(h, rise(o, r / edge, edge, x, z)); } } return h; }
