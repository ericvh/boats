// Shape model shared by the Oceanis Yacht 54 and 60: hull skin, decks, coachroof and the
// inside of the cabin, all worked out from the numbers in each boat's lines.js.
// Imports nothing, so the physics tests can check the hull volume with it.
//
// Coordinates: t to starboard, y above the waterline, s forward of the transom (metres).

/** 1-D cubic Hermite interpolator through [x, y] knots (as in src/kit.js). */
export function spline(knots) {
  const xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]), n = xs.length, m = [];
  for (let i = 0; i < n; i++) { const a = Math.max(i - 1, 0), b = Math.min(i + 1, n - 1); m[i] = (ys[b] - ys[a]) / (xs[b] - xs[a]); }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}
export const mix = (a, b, f) => a + (b - a) * f;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const range = (a, b, step) => { const o = []; for (let x = a; x < b - 1e-6; x += step) o.push(+x.toFixed(4)); o.push(b); return o; };
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);

/** Clip a polygon [[t, y], ...] to a rectangle (Sutherland-Hodgman). */
export function clipRect(poly, t0, t1, y0, y1) {
  const edges = [[(p) => p[0] >= t0, (a, b) => [t0, a[1] + ((b[1] - a[1]) * (t0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= t1, (a, b) => [t1, a[1] + ((b[1] - a[1]) * (t1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]],
    [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]];
  let out = poly;
  for (const [inside, cut] of edges) {
    const src = out; out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[(i + src.length - 1) % src.length], b = src[i];
      if (inside(b)) { if (!inside(a)) out.push(cut(a, b)); out.push(b); } else if (inside(a)) out.push(cut(a, b));
    }
    if (!out.length) return out;
  }
  return out;
}

/**
 * D: the boat's numbers (see beneteau54/lines.js). Returns them with the shape functions added.
 */
export function makeLines(D) {
  const Do = spline(D.deckHalf), sheer = spline(D.sheer), keel = spline(D.keelLine), nS = spline(D.nS), mS = spline(D.mS);
  const half = spline(D.trunkHalf), crown = spline(D.crown);
  const { TR0, TRF, TR1, CP } = D;

  /** Half-breadth of the outer skin at height y. */
  const hb = (s, y) => {
    const k = keel(s), h = sheer(s), v = clamp((y - k) / Math.max(1e-3, h - k), 0, 1);
    return Math.max(0, Do(s) - 0.02) * Math.pow(1 - Math.pow(1 - v, nS(s)), 1 / mS(s));
  };
  /** Half-breadth of the inside of the hull liner. */
  const lin = (s, y) => Math.max(0.004, hb(s, y) - 0.045);
  /** Deck surface, with camber, and its underside. */
  const deckY = (s, t) => sheer(s) + D.camber * (1 - Math.min(1, (t / Math.max(0.05, Do(s))) ** 2));
  const deckU = (s, t) => deckY(s, t) - 0.07;
  /** Coachroof: f = |t| / half-width. Flat (cambered) from TR0 to TRF, then it slopes down to the deck at TR1. */
  const roofF = (s, f) => { const c = crown(s); return c - D.roofDrop * Math.min(1, f) ** 2; };
  const roofY = (s, t) => {
    const f = Math.min(1, Math.abs(t) / half(s));
    if (s <= TRF) return roofF(s, f);
    const u = clamp((s - TRF) / (TR1 - TRF), 0, 1);
    return mix(roofF(TRF, f), deckY(TR1, f * half(TR1)) + 0.01, u * u * (3 - 2 * u) * 0.35 + u * 0.65);
  };
  const hI = (s) => half(s) - 0.045;           // inner face of the coachroof sides
  /**
   * Underside of the coachroof: the deckhead lining. Where the builder's spec gives the saloon headroom
   * (D.head over the sole), the lining hangs flat at that height, curving up in a white soffit over the
   * last `cove` metres to the coachroof's sides (the photographs: the side windows sit up in that cove).
   */
  const roofIn = (s, t) => {
    const raw = roofY(s, t) - 0.07;
    if (!D.head) return raw;
    const flat = (s < D.BOWN ? D.SOLE : D.SOLE2) + D.head, cove = D.cove || 0.3, a = Math.abs(t), h = hI(s);
    const u = clamp((a - (h - cove)) / cove, 0, 1);
    return Math.min(raw, mix(flat, raw, u * u));
  };
  /** Deckhead height inside the hull. */
  const ceilY = (s, t) => (s < TR0 ? CP - 0.06 : s <= TR1 && Math.abs(t) <= hI(s) ? Math.max(roofIn(s, t), deckU(s, t)) : deckU(s, t));
  /** Top of the hull liner at the side. */
  const linTop = (s) => (s < TR0 ? CP - 0.06 : deckU(s, Do(s)));

  /** Outline [[t, y], ...] of the inside of the hull at s, from yb up to the deckhead. */
  const section = (s, yb) => {
    const yTop = linTop(s), R = [];
    for (let i = 0; i <= 12; i++) { const y = mix(yb, yTop, i / 12); R.push([lin(s, y), y]); }
    const te = R[R.length - 1][0];
    if (s >= TR0 && s <= TR1 && hI(s) < te) {
      R.push([hI(s), deckU(s, hI(s))]);
      for (const f of [1, 0.8, 0.6, 0.4, 0.2]) R.push([hI(s) * f, ceilY(s, hI(s) * f)]);
    } else if (s >= TR0) {
      for (const f of [0.8, 0.6, 0.4, 0.2]) R.push([te * f, deckU(s, te * f)]);
    }
    const c = [0, s >= TR0 ? ceilY(s, 0) : yTop];
    return [...R, c, ...R.slice().reverse().map(([t, y]) => [-t, y])];
  };

  return { ...D, Do, sheer, keel, nS, mS, half, crown, hb, lin, deckY, deckU, roofY, roofIn, hI, ceilY, linTop, section };
}

/** Displaced volume of the canoe body (m3) up to height y, by slices. */
export function canoeVolume(L, y = 0) {
  let v = 0;
  const ds = 0.05;
  for (let s = ds / 2; s < L.hull; s += ds) {
    const k = L.keel(s); if (k >= y) continue;
    const n = 40; let a = 0;
    for (let j = 0; j < n; j++) { const yy = k + ((y - k) * (j + 0.5)) / n; a += 2 * L.hb(s, yy) * ((y - k) / n); }
    v += a * ds;
  }
  return v;
}
