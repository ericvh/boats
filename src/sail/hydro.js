// Hull hydrodynamics: sections for buoyancy, skin friction, wave drag, and lifting foils.

import { G } from './weather.js';
import { flowLag, FLOW } from './aero.js';

export const RHO = 1025, RHO_AIR = 1.225, NU = 1.19e-6;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Same interpolation as kit.js, repeated here so the physics needs no graphics library. */
export function spline(knots) {
  const xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]), n = xs.length;
  const m = xs.map((_, i) => { const a = Math.max(i - 1, 0), b = Math.min(i + 1, n - 1); return (ys[b] - ys[a]) / (xs[b] - xs[a]); });
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

/** One hull's half-section as [half-breadth, y] from the keel up to the deck. depth scales the part under water. */
function halfSection(spec, s, depth) {
  const H = spec.hull;
  if (spec.mono) {
    const k = H._k(s), h = H.deck, top = H._d(s) - 0.02, n = H._n(s), m = H._m(s), out = [];
    for (const v of [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.45, 0.7, 1]) {
      const y = k + (h - k) * v;
      out.push([top * Math.pow(1 - Math.pow(1 - v, n), 1 / m), y < 0 ? y * depth : y]);
    }
    return out;
  }
  const b = Math.max(0.002, H._w(s)), T = Math.max(0.01, -H._k(s)) * depth, out = [];
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; out.push([b * Math.sin(a), -T * Math.cos(a)]); }
  out.push([b * 1.1 + 0.03, H.deck * 0.5], [b * 1.16 + 0.06, H.deck]);
  return out;
}

const areaBelow = (half) => { // area under y = 0 of a half-section
  let a = 0;
  for (let i = 1; i < half.length; i++) {
    let [b0, y0] = half[i - 1], [b1, y1] = half[i];
    if (y0 >= 0) break;
    if (y1 > 0) { b1 = b0 + ((b1 - b0) * -y0) / (y1 - y0); y1 = 0; }
    a += ((b0 + b1) / 2) * (y1 - y0);
  }
  return a;
};

/**
 * The floats of a trimaran, as stations like the hull's own, on the side of the lone centre hull (0) but out at x. spec.hull.amas:
 * { x: each float's centreline off the boat's, half: [[s, half-breadth], ...], keelLine: [[s, y], ...] with her upright, deck: the top's height }.
 * Mostly clear of the water upright, the leeward one goes in as she heels, and that is what holds her up.
 */
function floats(spec) {
  const A = spec.hull.amas; if (!A) return [];
  const w = spline(A.half), k = spline(A.keelLine), n = 10, s0 = A.half[0][0], ds = (A.half.at(-1)[0] - s0) / n, out = [];
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
    const s = s0 + (i + 0.5) * ds, b = Math.max(0.01, w(s)), y0 = k(s), h = Math.max(0.05, A.deck - y0), c = sd * A.x;
    const half = [0, 0.05, 0.15, 0.3, 0.5, 0.75, 1].map((v) => [b * Math.sqrt(1 - (1 - v) ** 3), y0 + h * v]);
    const poly = [...half.map(([x, y]) => [c + x, y]), ...half.slice(1).reverse().map(([x, y]) => [c - x, y])];
    out.push({ side: 0, ama: true, s, x: c, poly, ds, b: b * 0.7, T: Math.max(0.05, 0.4 * h), vol0: 2 * areaBelow(half) * ds });
  }
  return out;
}

/** Build the immersed geometry. The section depth is scaled so that the boat floats on its marks at the published displacement. */
export function buildHull(spec) {
  const H = spec.hull, N = spec.mono ? 14 : 13;
  if (spec.mono) { H._k = spline(H.keelLine); H._d = spline(H.deckHalf); H._n = spline(H.nS); H._m = spline(H.mS); }
  else { H._w = spline(H.wl); H._k = spline(H.yk); }
  const s0 = spec.mono ? (H.ends?.[0] ?? 0.05) : H.wl[0][0], s1 = spec.mono ? (H.ends?.[1] ?? 6.8) : H.wl[H.wl.length - 1][0];   // a monohull's waterline ends: the Monohull 25's unless given
  const ds = (s1 - s0) / N, sides = spec.mono ? [0] : [-1, 1];
  const K = spec.keel, sweep = 0.62 * 0.09 * K.chord * K.chord;                 // section area of a 9% foil
  const keelVol = sides.length * sweep * Math.max(0, K.draft - 0.5);
  const amas = floats(spec), target = spec.displacement / RHO - keelVol - amas.reduce((v, q) => v + q.vol0, 0);
  const vol = (d) => { let v = 0; for (let i = 0; i < N; i++) v += 2 * areaBelow(halfSection(spec, s0 + (i + 0.5) * ds, d)) * ds; return v * sides.length; };
  let lo = 0.3, hi = 3;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (vol(m) < target) lo = m; else hi = m; }
  const depth = (lo + hi) / 2;

  const stations = [];
  let lcb = 0, vtot = 0, wetted = 0, awp = 0, bMax = 0, tMax = 0;
  for (const sd of sides) for (let i = 0; i < N; i++) {
    const s = s0 + (i + 0.5) * ds, half = halfSection(spec, s, depth), c = sd * H.c;
    const poly = [...half.map(([b, y]) => [c + b, y]), ...half.slice(1).reverse().map(([b, y]) => [c - b, y])];
    const a0 = 2 * areaBelow(half) * ds;
    let girth = 0, bw = 0;
    for (let j = 1; j < half.length; j++) {
      let [b0, y0] = half[j - 1], [b1, y1] = half[j];
      if (y0 >= 0) break;
      bw = Math.max(bw, y1 <= 0.02 ? b1 : 0);
      if (y1 > 0) { b1 = b0 + ((b1 - b0) * -y0) / (y1 - y0); y1 = 0; }     // only the part under water is wetted
      girth += Math.hypot(b1 - b0, y1 - y0);
    }
    stations.push({ side: sd, s, x: c, poly, ds, b: bw, T: -half[0][1], vol0: a0 });
    lcb += a0 * s; vtot += a0; wetted += 2 * girth * ds; awp += 2 * bw * ds; bMax = Math.max(bMax, bw); tMax = Math.max(tMax, -half[0][1]);
  }
  for (const q of amas) { stations.push(q); lcb += q.vol0 * q.s; vtot += q.vol0; }
  return { stations, sides, half: amas.length ? spec.hull.amas.x + Math.max(...spec.hull.amas.half.map((q) => q[1])) : bMax, depth, lcb: lcb / vtot, volume: vtot, keelVol, wetted, awp, bMax, tMax, ds, s0, s1, hullVol: vtot / sides.length };
}

/**
 * Wave resistance in newtons against speed for hulls in their design trim.
 *
 * Catamarans: Michell's thin-ship integral over the actual hull lines, with the two hulls' wave trains
 * interfering. Thin-ship theory suits hulls this slender (length about 10 times beam).
 * The Monohull 25 is far too beamy for it, so she uses a typical residuary-resistance curve for
 * a displacement keelboat of her length/displacement ratio. Planing monohulls give their own (spec.residuary).
 */
export function waveDrag(spec, hull) {
  const L = spec.lwl, out = { du: 0.25, R: [0] };
  if (spec.mono) {
    // a light planing boat may give its own curve: spec.residuary = { fn: [...], rr: [...] } (resistance / weight)
    const fn = spec.residuary?.fn || [0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.8, 1.5], rr = spec.residuary?.rr || [0, 0.0003, 0.0009, 0.0024, 0.0055, 0.0115, 0.0245, 0.049, 0.074, 0.093, 0.107, 0.14, 0.2];
    for (let i = 1; i < 60; i++) {
      const f = (i * out.du) / Math.sqrt(G * L); let k = 1;
      while (k < fn.length - 1 && f > fn[k]) k++;
      out.R.push(spec.displacement * G * Math.max(0, rr[k - 1] + ((rr[k] - rr[k - 1]) * (f - fn[k - 1])) / (fn[k] - fn[k - 1])));
    }
    return out;
  }
  // source strength: how fast the half-breadth changes along the hull, at each depth
  const ns = 44, nz = 7, one = [], S0 = hull.s0, run = 1.6, S1 = hull.s1;     // the wash closes behind the transom over "run" metres
  const b = (s) => (s < S0 ? spec.hull._w(S0) * clamp(1 - (S0 - s) / run, 0, 1) : Math.max(0, spec.hull._w(s)));
  const T = (s) => Math.max(0.02, -spec.hull._k(Math.max(s, S0))) * hull.depth;
  const half = (s, z) => { const q = z / T(s); return q >= 1 ? 0 : b(s) * Math.sqrt(1 - q * q); };
  const dx = (S1 - S0 + run) / ns, dz = hull.tMax / nz;
  for (let i = 0; i < ns; i++) for (let j = 0; j < nz; j++) {
    const x = S0 - run + i * dx, z = (j + 0.5) * dz, g = half(x + dx, z) - half(x, z);
    if (Math.abs(g) > 1e-7) one.push([x + dx / 2, j, g * dz]);
  }
  for (let n = 1; n < 60; n++) {
    const U = n * out.du;
    if (U < 1.2) { out.R.push(0); continue; }
    const K0 = G / (U * U), m = 150; let sum = 0;
    for (let q = 0; q < m; q++) {
      const th = ((q + 0.5) / m) * 1.45, sec = 1 / Math.cos(th), kx = K0 * sec, kz = K0 * sec * sec;
      let P = 0, Q = 0; const ez = [];
      for (let j = 0; j < nz; j++) ez.push(Math.exp(-kz * (j + 0.5) * dz));
      for (const [x, j, g] of one) { const a = g * ez[j]; P += a * Math.cos(kx * x); Q += a * Math.sin(kx * x); }
      const pair = 2 * Math.cos(kz * Math.sin(th) * spec.hull.c);
      sum += (P * P + Q * Q) * pair * pair * sec * sec * sec;
    }
    out.R.push(((4 * RHO * G * G) / (Math.PI * U * U)) * sum * (1.45 / m));
  }
  return out;
}

export const lookup = (tab, u) => { const x = Math.abs(u) / tab.du, i = Math.min(tab.R.length - 2, Math.floor(x)); return tab.R[i] + (tab.R[i + 1] - tab.R[i]) * Math.min(2, x - i); };

/** Skin friction coefficient (ITTC 1957 line). */
export const friction = (u, L) => { const re = Math.max(1e5, (Math.abs(u) * L) / NU), l = Math.log10(re) - 2; return 0.075 / (l * l); };

/** Skin friction coefficient of a keelboat's canoe body as the ORC VPP works it out (2023, 6.1.1): a Hughes-type line on 0.85 L. */
export const frictionORC = (u, L) => { const re = Math.max(1e5, (Math.abs(u) * 0.85 * L) / NU), l = Math.log10(re) - 2.03; return 0.066 / (l * l); };

/**
 * Lift and drag coefficients of a keel, daggerboard or rudder. ar = effective aspect ratio (hull as mirror).
 * Lift slope after Helmbold; past the stall angle the foil behaves as a plate across the flow.
 * flow, travel: what the water has settled to and how far it has come this step (flowLag in aero.js). Without them it is taken
 * as settled; with them, water that has let go and is not back yet costs lift. It never helps.
 */
export function foil(alpha, ar, out, flow = null, travel = 0) {
  const slope = (2 * Math.PI * ar) / (2 + Math.sqrt(ar * ar + 4)), a = Math.abs(alpha), stall = 0.2 + 0.22 / (0.6 + ar);
  const s = clamp((a - stall) / 0.2, 0, 1), mix = s * s * (3 - 2 * s), sa = Math.sin(a);
  const att = slope * Math.min(a, stall + 0.06), sep = 1.1 * Math.sin(2 * a) * 0.85, plate = 1.25 * sa * sa;
  let cl = att * (1 - mix) + sep * mix, cd = 0.0085 + (att * att) / (Math.PI * ar * 0.9) * (1 - mix) + plate * mix;
  const held = flow ? flowLag(flow, alpha * 57.29578, travel, mix, FLOW.foil) : 0;
  if (held > mix) { const x = (held - mix) / (1 - mix); cl += (Math.min(cl, sep) - cl) * x; cd += (Math.max(cd, 0.0085 + plate) - cd) * x; }
  out.cl = Math.sign(alpha) * cl;
  out.cd = cd;
  out.stall = Math.max(mix, held);
  return out;
}
