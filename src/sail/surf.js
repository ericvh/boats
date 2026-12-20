// Waves coming in to the shore: they stand up as the water shoals, break where it is about as deep as they are high
// (roughly: significant height 0.6 of the depth) and run in as white water, getting lower all the way. The same sums
// twice: for the physics here, and for the sea's shader. How hard they break is an estimate; they are not bent round to face the beach.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const FEEL = 6, AHEAD = 25;     // waves begin to feel the bottom in this many times their height; how far ahead to look for the beach, metres

/** What d metres of water do to waves hs high: gain, on their height; white, how far they have broken (0 to 1). Small ones only lap in. */
export function surf(d, hs, out = {}) {
  const q = Math.max(0, d) / Math.max(hs, 0.05); out.gain = Math.min(1 + 0.4 * (1 - smooth(2, FEEL, q)), 0.6 * q); out.white = (1 - smooth(1.7, 2.7, q)) * smooth(0.35, 1, hs); return out;
}
/** Do the waves run towards the beach here, or off it? d: the depth here; on: AHEAD metres further the way they are going. */
export const onshore = (d, on) => smooth(-0.1, 0.4, d - on);

export const SURF = /* glsl */ `
  uniform float uHs; uniform vec2 uRunTo;   // how high the waves are, and which way the biggest are going
  vec2 surf(float d) { float q = max(0.0, d) / max(uHs, 0.05); return vec2(min(1.0 + 0.4 * (1.0 - smoothstep(2.0, ${FEEL.toFixed(1)}, q)), 0.6 * q), (1.0 - smoothstep(1.7, 2.7, q)) * smoothstep(0.35, 1.0, uHs)); }
  float onshore(float d, float on) { return smoothstep(-0.1, 0.4, d - on); }`;
