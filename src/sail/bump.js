// When hulls meet: where two boats' outlines overlap, and what the knock does to this one. No graphics here.
// Each browser moves only its own boat, off the other as it sees her (net.js), and the other's browser does the same;
// between them the two part as they should.

const EASE = 0.5, BOUNCE = 0.15, SPIN = 0.6;      // share of the overlap undone each frame; how much of the closing speed comes back; how much of the turning a glancing blow gives
export const DAMAGE = 1.5;                         // m/s: hulls that close faster than this (about 3 knots) are damaged

/** A boat's outline at the waterline as [t, s] in her own coordinates: round both hulls of a catamaran. Bowsprits and rudders are left out, as in race.js. */
export function outlineOf(spec, hull) {
  const L = spec.lwl, b = spec.mono ? hull.half : hull.bMax, c = spec.mono ? 0 : spec.hull.c, side = [[c + 0.62 * b, 0.82 * L], [c + 0.95 * b, 0.5 * L], [c + 0.75 * b, 0]];
  return [...(c ? [[c, L]] : [[0, L]]), ...side, ...side.map(([x, s]) => [-x, s]).reverse(), ...(c ? [[-c, L]] : [])];
}
/** That outline on the water now: [[x, z], ...] in the world. */
export function onWater(b, shape, out = []) {
  out.length = shape.length; const kg = b.spec.kg;
  shape.forEach(([x, s], i) => { const w = b.toWorld(x, -kg, b.lcg - s); (out[i] ||= [0, 0])[0] = b.p[0] + w[0]; out[i][1] = b.p[2] + w[2]; });
  return out;
}

const inside = (P, x, z) => { let sign = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], s = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (s && sign && Math.sign(s) !== sign) return false; if (s) sign = Math.sign(s); } return true; };
const middle = (P) => { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; };

/**
 * Where two outlines (convex, as onWater gives them) overlap: null if they do not, else { nx, nz: the way to push A
 * to part them; depth: how far, metres; x, z: about where they touch }.
 */
export function overlap(A, B) {
  let best = null;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const p of A) { const d = p[0] * nx + p[1] * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const p of B) { const d = p[0] * nx + p[1] * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    const depth = Math.min(a1, b1) - Math.max(a0, b0); if (depth <= 0) return null; if (!best || depth < best.depth) best = { nx, nz, depth };
  }
  const ca = middle(A), cb = middle(B); if ((ca[0] - cb[0]) * best.nx + (ca[1] - cb[1]) * best.nz < 0) { best.nx = -best.nx; best.nz = -best.nz; }
  const at = [...A.filter((p) => inside(B, p[0], p[1])), ...B.filter((p) => inside(A, p[0], p[1]))], [x, z] = at.length ? middle(at) : [(ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2];
  return Object.assign(best, { x, z });
}

/**
 * Move boat b (the one stepped here) off another she has run into, and take the knock: `hit` from overlap(hers, the
 * other's), `other` = { mass, vx, vz } (kg; m/s over the ground). Returns how fast they were closing, m/s.
 */
export function knock(b, hit, other) {
  const share = other.mass / (b.mass + other.mass), v = b.toWorld(...b.v), closing = -((v[0] - other.vx) * hit.nx + (v[2] - other.vz) * hit.nz);
  b.p[0] += hit.nx * hit.depth * share * EASE; b.p[2] += hit.nz * hit.depth * share * EASE;
  if (closing <= 0) return 0;
  const j = (1 + BOUNCE) * closing * share, J = b.toBody(hit.nx * j, 0, hit.nz * j), r = b.toBody(hit.x - b.p[0], 0, hit.z - b.p[2]);      // the change in her speed, and where it comes on her
  b.v[0] += (J[0] * b.mass) / b.M[0]; b.v[2] += (J[2] * b.mass) / b.M[2]; b.w[1] += (SPIN * b.mass * (r[2] * J[0] - r[0] * J[2])) / b.I[1];
  return closing;
}
