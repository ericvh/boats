// Coral heads: where they stand and how high, the same for the physics (here) and for the drawing (sea.js, which gets
// this table as a texture and works out their shape with the same sums). Made up: not where real reefs are.

import { NOISE, NOISE_N } from './weather.js';

export const CELL = 9, CELLS = 256;      // at most one head to each patch this many metres wide; patches before the pattern repeats
export const TALLEST = 3.4, LEAVE = 0.55;  // metres; and no head takes up more than this share of the depth
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/**
 * Eight bytes a patch. 0: how good the spot must be for a head to grow (255: none ever does), 1 2: its middle, 3: its radius,
 * 4: how oval, 5: which way its lobes point, 6: its kind, 7: its height. They come in loose groups with bare sand between.
 */
export const HEADS = (() => {
  let a = 2027; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = new Uint8Array(CELLS * CELLS * 8), byte = (v) => Math.round(clamp(v, 0, 1) * 255);
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    const o = (j * CELLS + i) * 8, group = NOISE[((i * 2) % NOISE_N) * NOISE_N + ((j * 2) % NOISE_N)], odds = clamp(0.05 + 0.14 * group, 0, 0.4), x = r(), tall = r() < 0.2, size = tall ? 0.55 + 0.45 * r() : r();
    out[o] = x < odds ? Math.min(254, byte(x / odds)) : 255; for (let k = 1; k < 7; k++) out[o + k] = byte(r()); out[o + 3] = byte(size);
    out[o + 7] = byte((tall ? 1.8 + (TALLEST - 1.8) * r() : (0.13 + 0.2 * size) * 4.2) / TALLEST);
  }
  return out;
})();

/** How well coral does in this depth of water, 0 to 1. Depths here are below mean sea level, so a tide does not move the coral. */
const live = (d) => smooth(1.6, 3.2, d) * (1 - smooth(13, 19, d));

/** Where coral may grow. on: warm enough, and the right bottom. salt(x, z): is it the sea there? clear: [x, z, radius] kept free of it. */
export const reef = { on: false, salt: null, clear: [] };
/** 0 to 1: how far the place lets coral grow, whatever the depth. */
export function grows(x, z) {
  if (!reef.on || (reef.salt && !reef.salt(x, z))) return 0;
  let g = 1; for (const [u, w, r] of reef.clear) g = Math.min(g, smooth(r, r + 15, Math.hypot(x - u, z - w))); return g;
}

/** How high a coral head stands above the bottom at a place, metres (0: none), where the bottom is d below mean sea level. */
export function coralAt(x, z, d) {
  if (d <= 1.6 || d >= 19 || !reef.on) return 0;
  const u = x / CELL, w = z / CELL, i = Math.floor(u), j = Math.floor(w), o = ((((j % CELLS) + CELLS) % CELLS) * CELLS + (((i % CELLS) + CELLS) % CELLS)) * 8, H = HEADS, b = (k) => H[o + k] / 255;
  if (H[o] === 255 || live(d) <= b(0)) return 0;
  const ex = u - i - 0.36 - 0.28 * b(1), ez = (w - j - 0.36 - 0.28 * b(2)) * (0.75 + 0.5 * b(4)), q = Math.hypot(ex, ez) / ((0.13 + 0.2 * b(3)) * (0.88 + 0.12 * Math.sin(3 * Math.atan2(ez, ex) + 6.2832 * b(5))));
  return q >= 1 || live(d) * grows(x, z) <= b(0) ? 0 : Math.min(b(7) * TALLEST, LEAVE * d) * Math.sqrt(1 - q * q);
}
