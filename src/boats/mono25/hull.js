// Hull skin, rub rail, toe rail, transom, skeg, rudder; and the three keels, each built apart (buildKeels).

import { Kit } from '../../kit.js';
import { Do, sheer, hb, keelLine, KEELS } from './lines.js';
import { range, uniq, V, bar, plate, mix, decal, sweep, turned, studs } from './util.js';
import { keelWinch } from './interior.js';

export function buildHull(K, M, C) {
  const st = uniq([...range(0, 6.6, 0.2), ...range(6.6, 7.6, 0.08), 6.82, 6.92]);
  const G = [0, 0.012, 0.045, 0.11, 0.22, 0.38, 0.58, 0.8, 1];   // dense near the keel, where the bottom is flattest
  const half = (s) => {
    const k = keelLine(s), h = sheer(s), b = Math.min(k, 0.02);
    const ys = [...G.map((g) => mix(b, 0.02, g)), 0.06, 0.14, 0.16, 0.175, 0.22, 0.34, 0.58, h - 0.206, h - 0.195, h - 0.183, h - 0.153, h - 0.09, h - 0.02];
    return ys.map((y) => { const yy = Math.max(k, y); return [hb(s, yy), yy]; });
  };
  const nH = half(1).length;
  const P = st.map((s) => {
    const H = half(s);
    return [...H.slice().reverse().map(([t, y]) => V(-t, y, s)), ...H.slice(1).map(([t, y]) => V(t, y, s))];
  });
  const last = half(7.6);                                        // close the stem
  P.push([...last.slice().reverse(), ...last.slice(1)].map(([, y]) => V(0, y, 7.618)));
  // column index counted from the keel outwards
  const ring = (j) => (j >= nH - 1 ? j - (nH - 1) : nH - 2 - j);
  // double boot stripe and double sheer stripe, a broad line and a fine one (106895, 113942)
  const iBoot = G.length - 1, boot = [iBoot, iBoot + 1, iBoot + 3], stripe = [iBoot + 8, iBoot + 10];
  const o = { flip: false };
  K.grid(P, M.antifoul, { ...o, only: (i, j) => ring(j) < iBoot });
  K.grid(P, C.boot, { ...o, only: (i, j) => boot.includes(ring(j)) });
  K.grid(P, C.navy, { ...o, only: (i, j) => stripe.includes(ring(j)) });
  K.grid(P, M.gel, { ...o, only: (i, j) => ring(j) >= iBoot && !boot.includes(ring(j)) && !stripe.includes(ring(j)) });

  // rub rail over the hull-deck joint, and the moulded toe rail above it
  const rs = uniq([...range(0, 7.2, 0.2), ...range(7.2, 7.6, 0.08)]);
  // Profile from the photos (93667, 113948): aluminium rub rail with a dark insert, then the white moulded toe rail.
  const inner = (s) => hb(s, sheer(s) - 0.09) - 0.004, out = (d) => (s) => Do(s) - d;
  for (const sd of [-1, 1]) {
    const prof = (pts, mat, o2) => K.grid(pts.map(([f, dy]) => rs.map((s) => V(sd * Math.max(0.004, (typeof f === 'number' ? out(f) : f)(s)), sheer(s) + dy, s))), mat, { flip: sd > 0, ...o2 });
    prof([[inner, -0.114], [0.007, -0.114], [0.003, -0.108], [0.003, -0.097]], M.alu);
    prof([[0.003, -0.097], [0, -0.094], [0, -0.083], [0.003, -0.08]], M.black);
    prof([[0.003, -0.08], [0.003, -0.07], [0.012, -0.062]], M.alu);
    prof([[0.012, -0.063], [0.014, 0.014], [0.018, 0.024], [0.024, 0.028], [0.044, 0.028], [0.05, 0.023], [0.0555, 0.002], [0.07, -0.0002]], M.gel);
    // genoa track screwed along the toe rail, aft quarter to the shrouds (113942, 93667, 113185)
    const tr = range(0.32, 3.95, 0.4538), at = (s, d, h) => [sd * (Do(s) - d), sheer(s) + h, s];
    for (let i = 0; i + 1 < tr.length; i++) { const q = [at(tr[i], 0.021, 0.0345), at(tr[i + 1], 0.021, 0.0345), at(tr[i + 1], 0.047, 0.0345), at(tr[i], 0.047, 0.0345)]; decal(K, C, 'track', q, [0, 1, 0]); }
    for (const [d, n] of [[0.021, 1], [0.047, -1]]) K.band(tr.map((s) => at(s, d, 0.0345)), tr.map((s) => at(s, d, 0.026)), M.black, { face: [sd * n, 0, 0] });
    for (const [s, n] of [[tr[0], 1], [tr[tr.length - 1], -1]]) K.quad([at(s, 0.021, 0.027), at(s, 0.047, 0.027), at(s, 0.047, 0.0345), at(s, 0.021, 0.0345)], M.black, { face: [0, 0, n] });
  }

  K.box(-0.034, 0.034, 7.585, 7.632, sheer(7.6) - 0.113, sheer(7.6) - 0.064, M.alu);

  // transom, cut down amidships for the tiller
  const ys = uniq([0.031, ...half(0).map(([, y]) => y).filter((y) => y > 0.032), 1.003]);      // the hull's own heights, so the edges meet
  const R = ys.map((y) => [hb(0, y) + 0.001, y]);
  K.sheet(0, [...R, [0.17, 1.003], [0.16, 0.9], [-0.16, 0.9], [-0.17, 1.003], ...R.slice().reverse().map(([t, y]) => [-t, y])], M.gel2);

  // the rail carried across the transom, each side of the tiller cut-out (94826)
  for (const sd of [-1, 1]) {
    const x0 = sd * 0.175, x1 = sd * 0.69;
    bar(K, x0, sd * 0.684, -0.02, 0.004, 0.962, 1.033, M.gel, 0.007); bar(K, x0, x1, -0.026, 0.004, 0.924, 0.965, M.alu, 0.005); K.box(x0, x1, -0.0285, -0.02, 0.938, 0.95, M.black);
  }
  // transom fittings: cockpit drain, bilge outlet and gudgeons (94826)
  const back = [0, 0, -1], outlet = (t, y, r, mat) => { turned(K, [t, y, 0], [[r, 0], [r, 0.005], [r * 0.72, 0.008]], mat, { dir: back, seg: 14 }); turned(K, [t, y, 0], [[r * 0.72, 0.0065], [0.0005, 0.0065]], M.black, { dir: back, seg: 14 }); };
  outlet(-0.24, 0.5, 0.026, M.steel); outlet(-0.3, 0.2, 0.026, M.ceramic); outlet(0.2, 0.46, 0.02, M.steel);
  for (const y of [0.2, 0.75]) {
    K.box(-0.075, 0.075, -0.006, 0.002, y - 0.024, y + 0.024, M.steel); K.box(-0.05, -0.034, -0.052, 0, y - 0.018, y + 0.018, M.steel); K.box(0.034, 0.05, -0.052, 0, y - 0.018, y + 0.018, M.steel);
    studs(K, [-0.064, 0.064].map((t) => [t, y, -0.0062]), back, 0.006, 0.003, M.steel);
  }

  // skeg aft (the keels are built apart: buildKeels)
  plate(K, [[0, -0.085], [1.1, -0.185], [1.1, -0.16], [0.5, -0.06], [0.2, 0.02], [0, 0.05]], -0.03, 0.03, M.antifoul);

  // transom-hung rudder, pintles, tiller
  const blade = [[-0.05, 0.96], [-0.05, 0.02], [-0.373, 0.02], [-0.237, 0.93], [-0.215, 0.965]];
  K.as('rudder', () => {
    plate(K, blade, -0.024, 0.024, M.gel);
    plate(K, [[-0.05, 0.02], [-0.05, -0.75], [-0.455, -0.75], [-0.47, -0.72], [-0.373, 0.02]], -0.024, 0.024, M.antifoul);
    for (const y of [0.2, 0.75]) {
      for (const sd of [-1, 1]) { K.box(sd * 0.0245, sd * 0.0285, -0.19, -0.03, y - 0.016, y + 0.016, M.steel); studs(K, [-0.17, -0.12, -0.07].map((q) => [sd * 0.0287, y, q]), [sd, 0, 0], 0.006, 0.003, M.steel); }
      K.rod([0, y - 0.05, -0.03], [0, y + 0.05, -0.03], 0.0065, M.steel);
    }
    // rudder head: cheek plates with the tiller bolted between them
    for (const sd of [-1, 1]) { K.box(sd * 0.026, sd * 0.031, -0.2, 0.06, 0.94, 1.0, M.steel); studs(K, [[-0.16, 0.97], [-0.06, 0.962], [0.03, 0.985]].map(([q, y]) => [sd * 0.031, y, q]), [sd, 0, 0], 0.008, 0.005, M.steel); }
    const til = [[-0.21, 0.975], [-0.1, 0.981], [0.03, 0.992], [0.2, 1.018], [0.45, 1.06], [0.7, 1.09], [0.95, 1.102], [1.15, 1.105], [1.19, 1.104]];
    sweep(K, til.map(([q, y]) => [0, y, q]), (f) => (f > 0.97 ? 0.014 : f > 0.75 ? 0.0195 : 0.026 - 0.011 * f), C.trim, { seg: 10, caps: true });
  }, { at: [0, 0.5, -0.04] });
}

// ---------------------------------------------------------------- keels

const ROOT = -0.27;      // the keels start a little inside the canoe body, whose underside is near -0.32 there
// A symmetric foil section (NACA 00xx): half thickness along the chord from the leading edge, as a share of the greatest.
const U = [0, 0.006, 0.02, 0.045, 0.09, 0.16, 0.25, 0.36, 0.48, 0.6, 0.72, 0.83, 0.92, 1];
const thick = (u) => Math.max(0, 10 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4));
/** One section as a closed ring of points: le and te are s of its two edges, h its greatest half thickness, at(s, d) puts a point d off the section's middle. */
const ring = (le, te, h, at) => [...U.map((u) => at(mix(le, te, u), h * thick(u))), ...U.slice(0, -1).reverse().map((u) => at(mix(le, te, u), -h * thick(u)))];

/**
 * A fin lofted between its root [y, leading edge s, trailing edge s, greatest half thickness] and its foot, with straight edges
 * and a rounded foot. The foot's y is the draft.
 */
function fin(K, root, foot, mat) {
  const rows = [];
  for (const f of [0, 0.25, 0.5, 0.75, 0.97, 0.992, 1]) {
    const [y, le, te, h] = root.map((r, i) => mix(r, foot[i], f)), k = f > 0.999 ? 0.02 : f > 0.98 ? 0.62 : 1;      // the last two rows round the foot off
    rows.push(ring(le, te, h * k, (s, d) => V(d, y, s)));
  }
  K.grid(rows, mat, { flip: true });
}

/**
 * One of a wing keel's two wings (sd = -1 port, 1 starboard): a swept delta lying flat on the draft, lofted from inside the fin
 * out to a rounded tip. Stations are [how far out, leading edge s, trailing edge s, greatest half thickness].
 */
function wing(K, sd, draft, stations, mat) {
  K.grid(stations.map(([t, le, te, h]) => ring(le, te, h, (s, d) => V(sd * t, -draft + h + d, s))), mat, { flip: sd > 0 });
}

/**
 * The keels she was sold with (lines.js, KEELS), each a group of its own so that index.js can offer them as an option and show
 * one. Shapes: the swing keel is the outline traced before, a flat iron plate, shown lowered; the fin and the wing are drawn
 * here to their published drafts and to the builder's sail plans as remembered, with volumes near their published ballast
 * (NOTES.md). The swing keel's group has the keel winch below the companionway too, which the other two boats do not have.
 * Under sail (Kit.split) the swing keel's blade comes back as parts.keel, which the simulator swings up and down.
 */
export function buildKeels(M) {
  const made = (id, fn) => { const K = new Kit(); fn(K); const out = K.build(); out.group.remove(out.navMesh); out.group.name = `option:keel:${id}`; return out; };
  return {
    swing: made('swing', (K) => {
      K.as('keel', () => plate(K, [[3.47, -0.28], [2.53, -KEELS.swing.draft], [3.28, -KEELS.swing.draft], [3.42, -1.44], [4.06, -0.62], [4.18, -0.45], [4.23, -0.27]], -0.045, 0.045, M.antifoul), { root: -0.28 });
      keelWinch(K, M);
    }),
    // a raked leading edge, a nearly upright trailing edge and a level foot; 0.12 m3 below the hull, which is 1,900 lb of iron
    fin: made('fin', (K) => fin(K, [ROOT, 4.4, 2.74, 0.08], [-KEELS.fin.draft, 3.6, 2.6, 0.052], M.antifoul)),
    // a long shallow fin with a swept wing each side of its foot, 0.76 m across; 0.07 m3 below the hull, which is 1,750 lb of lead
    wing: made('wing', (K) => {
      const d = KEELS.wing.draft;
      fin(K, [ROOT, 4.38, 2.72, 0.04], [-d, 4.05, 2.62, 0.043], M.antifoul);
      for (const sd of [-1, 1]) wing(K, sd, d, [[0, 3.95, 2.6, 0.036], [0.12, 3.66, 2.57, 0.029], [0.24, 3.36, 2.53, 0.021], [0.33, 3.12, 2.5, 0.013], [0.37, 2.96, 2.52, 0.0065], [0.38, 2.86, 2.56, 0.001]], M.antifoul);
    }),
  };
}
