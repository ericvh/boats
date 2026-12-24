// The web of the saloon's windows: irregular cells with rounded corners between wide struts, like the markings on a
// tortoise (or a giraffe). Wood towards the saloon, black on the glass outside, with a dark rubber edge round each pane.
// The cells are drawn here after the builder's photographs, not traced from them: the real pattern never repeats.

import { panel, reveal, roundPoly } from '../cruisingcat50/util.js';
import { bar } from '../cruisingcat51/fittings.js';

/** Patterns for one bay, cells of [u, v] in 0..1, anticlockwise. LOW: strips over the deckhouse; TALL: from floor or deck to ceiling. */
const LOW = [
  [[[0, 0], [0.55, 0], [0.4, 0.5], [0, 0.4]], [[0, 0.4], [0.4, 0.5], [0.25, 1], [0, 1]], [[0.55, 0], [1, 0], [1, 0.5], [0.75, 0.6]], [[0.4, 0.5], [0.55, 0], [0.75, 0.6], [0.7, 1], [0.25, 1]], [[0.75, 0.6], [1, 0.5], [1, 1], [0.7, 1]]],
  [[[0, 0], [0.42, 0], [0, 0.62]], [[0, 0.62], [0.42, 0], [0.62, 1], [0, 1]], [[0.42, 0], [1, 0], [1, 0.45]], [[0.42, 0], [1, 0.45], [1, 1], [0.62, 1]]],
];
const TALL = [
  [[[0, 0], [0.5, 0], [0.62, 0.28], [0.4, 0.52], [0, 0.3]], [[0.5, 0], [1, 0], [1, 0.42], [0.62, 0.28]], [[0, 0.3], [0.4, 0.52], [0, 0.72]], [[0.62, 0.28], [1, 0.42], [1, 0.74], [0.66, 0.8], [0.4, 0.52]], [[0, 0.72], [0.4, 0.52], [0.66, 0.8], [0.55, 1], [0, 1]], [[0.66, 0.8], [1, 0.74], [1, 1], [0.55, 1]]],
  [[[0, 0], [0.6, 0], [0.42, 0.34], [0, 0.18]], [[0.6, 0], [1, 0], [1, 0.52]], [[0, 0.18], [0.42, 0.34], [0.3, 0.68], [0, 0.6]], [[0.42, 0.34], [0.6, 0], [1, 0.52], [0.72, 0.74], [0.3, 0.68]], [[0, 0.6], [0.3, 0.68], [0.45, 1], [0, 1]], [[0.3, 0.68], [0.72, 0.74], [1, 1], [0.45, 1]], [[0.72, 0.74], [1, 0.52], [1, 1]]],
];
const flip = (cells) => cells.map((c) => c.map(([u, v]) => [1 - u, v]).reverse());

/** Convex polygon, anticlockwise, with every side moved in by d. Null if nothing is left of it. */
function inset(p, d) {
  const n = p.length, L = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a: [a[0] - ((b[1] - a[1]) / l) * d, a[1] + ((b[0] - a[0]) / l) * d], v: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; });
  const q = L.map((m, i) => { const k = L[(i + n - 1) % n], c = k.v[0] * m.v[1] - k.v[1] * m.v[0]; if (Math.abs(c) < 1e-4) return m.a; const f = ((m.a[0] - k.a[0]) * m.v[1] - (m.a[1] - k.a[1]) * m.v[0]) / c; return [k.a[0] + k.v[0] * f, k.a[1] + k.v[1] * f]; });
  return q.every((a, i) => { const b = q[(i + 1) % n]; return (b[0] - a[0]) * L[i].v[0] + (b[1] - a[1]) * L[i].v[1] > 0.02; }) ? q : null;
}

/**
 * A stretch of window L metres long. p0(u) and p1(u) give its foot and head, [t, y, s], u in metres; face, in boat directions [t, y, s], points into the
 * saloon; seed picks the pattern each bay starts with.
 */
export function web(K, M, L, p0, p1, face, seed = 0) {
  const into = [face[0], face[1], -face[2]], out = into.map((x) => -x), high = (u) => Math.hypot(...p0(u).map((x, i) => p1(u)[i] - x)), H = high(L / 2), tall = H > 1.05;
  const at = (d) => (u, v) => { const a = p0(u), b = p1(u); return a.map((x, i) => x + (b[i] - x) * v + face[i] * d); };
  const n = Math.max(1, Math.round(L / (tall ? 1.1 : 1.3))), w = L / n, us = Array.from({ length: Math.max(2, Math.ceil(L / 1.2)) + 1 }, (_, i, a) => (L * i) / Math.max(2, Math.ceil(L / 1.2)));
  K.window(() => K.band(us.map((u) => at(0)(u, 0)), us.map((u) => at(0)(u, 1)), M.smoke));
  for (let i = 0; i < n; i++) {
    const set = tall ? TALL : LOW, base = set[(i + seed) % set.length], cells = ((i + seed) >> 1) % 2 ? flip(base) : base, u0 = w * i, h = high(u0 + w / 2);
    const cut = (d) => cells.map((c) => inset(c.map(([u, v]) => [u * w, v * h]), d)).filter(Boolean).map((c) => roundPoly(c, 0.055, 2).map(([u, v]) => [u0 + u, v / h]));
    const rim = [[u0, 0], [u0 + w, 0], [u0 + w, 1], [u0, 1]], holes = cut(0.042);
    panel(K, rim, holes, at(0.06), M.wood, into); panel(K, rim, holes, at(-0.012), M.black, out);
    panel(K, rim, cut(0.052), at(0.006), M.rubber, into);
    for (const q of holes) reveal(K, q, at(0.004), at(0.06), M.wood);
  }
  // rounded wooden posts between the bays and at both ends
  for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.025, Math.max(0.025, w * i)); bar(K, at(0.066)(u, 0.01), at(0.066)(u, 0.99), 0.05, 0.03, M.wood); }
}
