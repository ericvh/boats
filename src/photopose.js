// Where was a 360-degree photo taken? Plain sums, no graphics library, so tests/run.sh can check them.
//
// Positions are in boat coordinates as three.js has them: [x to starboard, y above the waterline, z aft], so
// z = -s. A pose is { at: [x, y, z], heading, pitch, roll } in degrees: where the lens was, where the middle of
// the photo looks (clockwise from the bow), how far it looks up, and how far it leans to the right.
// The photo's own directions are [forward, up, right].

export const DEG = Math.PI / 180;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

/** The photo's forward, up and right, in boat directions. */
export function axes({ heading = 0, pitch = 0, roll = 0 }) {
  const ch = Math.cos(heading * DEG), sh = Math.sin(heading * DEG), cp = Math.cos(pitch * DEG), sp = Math.sin(pitch * DEG), cr = Math.cos(roll * DEG), sr = Math.sin(roll * DEG);
  const f = [sh * cp, sp, -ch * cp], r = [ch, 0, sh], u = cross(r, f);
  return [f, [0, 1, 2].map((i) => u[i] * cr + r[i] * sr), [0, 1, 2].map((i) => r[i] * cr - u[i] * sr)];
}
export const toPhoto = (ax, d) => [dot(ax[0], d), dot(ax[1], d), dot(ax[2], d)];
export const toBoat = (ax, d) => [0, 1, 2].map((i) => ax[0][i] * d[0] + ax[1][i] * d[1] + ax[2][i] * d[2]);
/** A spot on the photo, 0 to 1 from its left and from its bottom edge, as a direction; and back. */
export const fromUV = ([u, v]) => { const a = (u - 0.5) * 2 * Math.PI, e = (v - 0.5) * Math.PI; return [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]; };
export const toUV = (d) => [Math.atan2(d[2], d[0]) / (2 * Math.PI) + 0.5, Math.asin(Math.max(-1, Math.min(1, d[1] / Math.hypot(...d)))) / Math.PI + 0.5];

// ------------------------------------------------------------------ the solver

const CLICK = 0.2 * DEG;    // how well a spot can be pointed out on a photo
const MODEL = 0.05;         // how far the model's surfaces are from the real boat's, metres
const LEVEL = 3 * DEG;      // how level the camera is likely to have been
const TRUST = 2.5;          // an error this many times what is expected starts to look like a mistake

const pose = (p) => ({ at: [p[0], p[1], p[2]], heading: p[3] / DEG, pitch: p[4] / DEG, roll: p[5] / DEG });

/** How far off each point is, as a 2-D angle in radians, and how far away the point is. */
function misses(p, pts) {
  const ax = axes(pose(p));
  return pts.map((q) => {
    const d = sub(q.at, p), r = Math.hypot(...d), w = toPhoto(ax, [d[0] / r, d[1] / r, d[2] / r]);
    const a = dot(w, q.e1), b = dot(w, q.e2), s = Math.hypot(a, b), k = s > 1e-9 ? Math.atan2(s, dot(w, q.dir)) / s : 1;
    return { a: a * k, b: b * k, r };
  });
}
const expected = (r) => Math.hypot(CLICK, MODEL / Math.max(r, 0.2));

/** How unlikely a pose is: smaller is better. Mistaken points count for little however wrong they are. */
function cost(p, pts) {
  let c = (p[4] / LEVEL) ** 2 + (p[5] / LEVEL) ** 2;
  for (const m of misses(p, pts)) { const e = expected(m.r), n2 = (m.a * m.a + m.b * m.b) / (e * e); c += TRUST ** 2 * Math.log(1 + n2 / TRUST ** 2) + 4 * Math.log(e); }
  return c;
}

/** Solve A x = b for a small symmetric matrix; returns null if it cannot be. */
function linear(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j;
    if (Math.abs(M[k][i]) < 1e-12) return null;
    [M[i], M[k]] = [M[k], M[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c <= n; c++) M[j][c] -= f * M[i][c]; }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** The normal equations at p: each point weighed by how far off it may be, and less if it looks mistaken. */
function normal(p, pts) {
  const base = misses(p, pts), H = 1e-5, A = Array.from({ length: 6 }, () => Array(6).fill(0)), g = Array(6).fill(0);
  const steps = Array.from({ length: 6 }, (_, k) => { const q = [...p]; q[k] += H; return misses(q, pts); });
  base.forEach((m, i) => {
    const e = expected(m.r), w = 1 / (e * e) / (1 + (m.a * m.a + m.b * m.b) / (e * e) / TRUST ** 2);
    const J = steps.map((s) => [(s[i].a - m.a) / H, (s[i].b - m.b) / H]);
    for (let k = 0; k < 6; k++) { g[k] -= w * (J[k][0] * m.a + J[k][1] * m.b); for (let l = 0; l < 6; l++) A[k][l] += w * (J[k][0] * J[l][0] + J[k][1] * J[l][1]); }
  });
  for (const k of [4, 5]) { A[k][k] += 1 / LEVEL ** 2; g[k] -= p[k] / LEVEL ** 2; }
  return { A, g };
}

/** Walk downhill from p (Levenberg-Marquardt). */
function descend(p, pts, turns) {
  let c = cost(p, pts), damp = 1e-2;
  for (let i = 0; i < turns && damp < 1e8; i++) {
    const { A, g } = normal(p, pts), x = linear(A.map((row, k) => row.map((v, l) => (k === l ? v * (1 + damp) + 1e-9 : v))), g);
    const q = x && p.map((v, k) => v + x[k]), d = q ? cost(q, pts) : Infinity;
    if (d < c) { const done = c - d < 1e-9; p = q; c = d; damp = Math.max(1e-7, damp / 5); if (done) break; } else damp *= 6;
  }
  return { p, c };
}

/**
 * Find the pose from matching points: [{ uv: spot on the photo, at: the same spot on the boat }], four or more.
 * `starts` are places the camera may have been near; every heading is tried from each.
 * Returns the pose, how sure it is (`give`, one standard deviation: metres, and degrees of heading), each
 * point's error in metres at the boat, and which points look mistaken. Null if there are too few points.
 */
export function solve(points, starts) {
  if (points.length < 4) return null;
  const pts = points.map(({ uv, at }) => { const dir = fromUV(uv), e1 = unit(cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return { at, dir, e1, e2: cross(dir, e1) }; });
  const tries = [];
  for (const s of starts) for (let h = 0; h < 360; h += 45) tries.push(descend([...s, h * DEG, 0, 0], pts, 8));
  tries.sort((a, b) => a.c - b.c);
  const best = tries.slice(0, 6).map((t) => descend(t.p, pts, 80)).sort((a, b) => a.c - b.c);
  const { p, c } = best[0], m = misses(p, pts);
  // another answer, somewhere else, that fits about as well?
  const rival = best.find((t) => Math.hypot(t.p[0] - p[0], t.p[1] - p[1], t.p[2] - p[2]) > 0.3 && t.c < c + 6);

  const { A } = normal(p, pts), col = (k) => linear(A, Array.from({ length: 6 }, (_, i) => +(i === k))), v = [0, 1, 2, 3].map((k) => col(k)?.[k] ?? Infinity);
  // if the points agree less well than expected, the answer is less sure in proportion
  const n2 = m.map((q) => (q.a * q.a + q.b * q.b) / expected(q.r) ** 2), kept = n2.filter((x) => x < (2 * TRUST) ** 2);
  const swell = Math.sqrt(Math.max(1, kept.reduce((s, x) => s + x, 0) / Math.max(1, 2 * kept.length - 6)));
  const out = pose(p); out.heading = ((out.heading % 360) + 360) % 360;
  return {
    ...out,
    give: { metres: Math.sqrt(v[0] + v[1] + v[2]) * swell, heading: (Math.sqrt(v[3]) / DEG) * swell },
    errors: m.map((q) => Math.hypot(q.a, q.b) * q.r),
    suspect: n2.map((x) => x > (2 * TRUST) ** 2 || false),
    unsure: !!rival,
  };
}
