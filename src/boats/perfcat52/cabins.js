// Accommodation in the hulls. Standard three-cabin layout as drawn by the builder:
//   port hull:      one suite for the owner - berth aft, seat, lockers and a long sideboard amidships,
//                   head and full-width shower forward
//   starboard hull: aft cabin, shared head and shower amidships, forward cabin
// u is the distance from the boat's centreline, so one description serves either side. Plan positions
// are traced; heights follow the photographs of the finished boat and the sections assumed in lines.js.

import { lerp } from '../../kit.js';
import { range, uniq, roundPoly, shell, pillow, scatter, quilt, frame, trace, dial, tube } from './util.js';
import { basin, mixer, bottle, toilet, shower, port, pilaster, oblong } from './fittings.js';
import { downlight } from './helm.js';
import { Y, OPEN, win0, win1, sheer, tPane, tLin, tIn, footU } from './lines.js';
import { SOLE, HULLTOP, PORT, STBD, step } from './saloon.js';

const BED = Y.bed, MAT = BED + 0.2, LEDGE = Y.ledge, PAD = 0.98;     // berth base, mattress top, side shelf, top of the padded panels
const AFT = 3.24;
const top = (s) => Math.min(HULLTOP, sheer(s) - 0.05);

export function buildCabins(K, M) {
  owner(K, M, tools(K, M, -1));
  guests(K, M, tools(K, M, 1));
}

function tools(K, M, sd) {
  const H = K.side(sd);
  const T = {
    H, sd,
    /** Furthest outboard a straight-sided piece may reach between two stations at height y. */
    out: (a, b, y) => Math.min(tLin(a, y), tLin(b, y), tLin((a + b) / 2, y)) - 0.012,
    floor(uIn, a, b, mat = M.sole, y = SOLE, walk = true) {
      const ss = range(a, b, 0.4), u = typeof uIn === 'function' ? uIn : () => uIn;
      K.band(ss.map((s) => [sd * u(s), y, s]), ss.map((s) => [sd * (tLin(s, y) + 0.02), y, s]), mat, { walk, face: [0, 1, 0] });
    },
    ceil(uIn, a, b) {
      const ss = uniq([...range(a, b, 0.4)]), u = typeof uIn === 'function' ? uIn : () => uIn;
      K.band(ss.map((s) => [sd * u(s), top(s), s]), ss.map((s) => [sd * (tLin(s, top(s)) + 0.03), top(s), s]), M.deckhead, { face: [0, -1, 0] });
    },
    /** Hull-side lining with its windows: padded panel below, white above, veneer band under the deck. */
    side(a, b, low, up = M.liner, band = M.wal) {
      const ss = uniq([...range(a, b, 0.28), ...OPEN.flat().filter((s) => s > a && s < b)]);
      const open = (p, q) => OPEN.some(([o0, o1]) => p >= o0 - 1e-6 && q <= o1 + 1e-6);
      const ys = (s) => [SOLE, 0.2, 0.6, PAD, win0(s) + 0.012, win1(s) - 0.008, Math.max(1.64, win1(s) + 0.1), top(s)];
      shell(K, ss.map((s) => ys(s).map((y) => [sd * tLin(s, y), y, s])), [-sd, 0, 0], (i, j) => (j < 3 ? low : j === 4 && open(ss[i], ss[i + 1]) ? null : j === 6 ? band : up));
      for (const [o0, o1] of OPEN) {
        const p = Math.max(o0, a), q = Math.min(o1, b);
        if (q - p < 0.2) continue;
        const w = range(p, q, 0.3), lo = (s) => win0(s) + 0.012, hi = (s) => win1(s) - 0.008;
        const rim = (f, d) => w.map((s) => [sd * ((d ? tLin(s, f(s)) : tPane(s, f(s))) - (d ? 0.008 : 0)), f(s), s]);
        K.band(rim(lo, 1), rim(lo, 0), M.black2); K.band(rim(hi, 1), rim(hi, 0), M.black2);
        // black frame, and the cassette of a pleated blind above it
        const on = (f, e) => w.map((s) => [sd * (tLin(s, f(s) + e) - 0.008), f(s) + e, s]);
        K.band(on(lo, -0.035), on(lo, 0), M.black, { face: [-sd, 0, 0] }); K.band(on(hi, 0), on(hi, 0.035), M.black, { face: [-sd, 0, 0] });
        for (const [s, d] of [[p, -1], [q, 1]]) {
          K.band([lo(s), hi(s)].map((y) => [sd * (tLin(s, y) - 0.008), y, s]), [lo(s), hi(s)].map((y) => [sd * tPane(s, y), y, s]), M.black2);
          K.band([lo(s) - 0.035, hi(s) + 0.035].map((y) => [sd * (tLin(s, y) - 0.008), y, s]), [lo(s) - 0.035, hi(s) + 0.035].map((y) => [sd * (tLin(s, y) - 0.008), y, s + d * 0.035]), M.black, { face: [-sd, 0, 0] });
        }
        if (band === M.wal) H.rbox(T.out(p, q, hi(q) + 0.12) - 0.06, T.out(p, q, hi(q) + 0.12), p, q, hi(q) + 0.05, hi(q) + 0.13, M.counter, 0.012);
        // an opening port in each pane, with its catches (photos 2572, 2564; Denison set no. 38)
        const pc = (p + q) / 2, ym = (lo(pc) + hi(pc)) / 2;
        port(K, M, sd, tPane, pc - 0.22, pc + 0.22, ym - 0.085, ym + 0.095);
      }
      // cream pilasters standing proud between the windows of the cabins, from the padded panels up to the veneer band (photo 2572)
      if (band === M.wal && up === M.liner) for (let k = 0; k + 1 < OPEN.length; k++) {
        const g0 = OPEN[k][1] + 0.05, g1 = OPEN[k + 1][0] - 0.05;
        if (g0 > a + 0.02 && g1 < b - 0.02) pilaster(K, sd, (s, y) => tLin(s, y) - 0.002, g0, g1, PAD, Math.max(1.64, win1((g0 + g1) / 2) + 0.1) - 0.003, 0.025, M.counter);
      }
    },
    /** Padded panels with sunk seams over the lining, from s0 to s1 in the given columns and rows (photos 2564, 2572). */
    pads(as, bs, inboard = false) {
      const at = inboard ? (s, y, d) => [sd * (tIn(s, y) + 0.002 + d), y, s] : (s, y, d) => [sd * (tLin(s, y) - 0.002 - d), y, s];
      quilt(K, at, as, bs, M.panel, [inboard ? sd : -sd, 0, 0], 0.016, 0.028);
      const n = [inboard ? sd : -sd, 0, 0], b0 = bs[0], b1 = bs[bs.length - 1], a0 = as[0], a1 = as[as.length - 1], ss = range(a0, a1, 0.25);
      for (const a of as.slice(1, -1)) trace(K, [at(a, b0, 0.0015), at(a, b1, 0.0015)], 0.006, M.cloth.stitch2, n, { lift: 0 });
      for (const b of bs.slice(1, -1)) trace(K, ss.map((a) => at(a, b, 0.0015)), 0.006, M.cloth.stitch2, n, { lift: 0 });
    },
    /** Transverse bulkhead across the hull between heights y0 and y1; inner(y) gives its inboard edge. */
    bulk(s, y0, y1, mat, { inner = (y) => tIn(s, y) - 0.02, doors = [], cut = null } = {}) {
      const n = 8, yy = uniq([...range(0, 1, 1 / n).map((f) => lerp(y0, y1, f)), ...[-0.08, 0, 0.04, 0.1, 0.2, 0.32].filter((y) => y > y0 && y < y1)]);   // closer together where the skin curves
      const pts = [...yy.map((y) => [inner(y), y]), ...yy.slice().reverse().map((y) => [cut ?? tLin(s, y) + 0.03, y])];
      H.sheet(s, pts, mat, { holes: doors.map(([a, b, yt, yb = y0 + 0.004]) => [[a, yb], [b, yb], [b, yt], [a, yt]]) });
    },
    /** Doorway trim: veneer lining with a dark edge. */
    frame(s, a, b, yt, d = 0.05) {
      H.box(a - 0.03, a, s - d, s + d, SOLE, yt + 0.03, M.wal); H.box(b, b + 0.03, s - d, s + d, SOLE, yt + 0.03, M.wal); H.box(a, b, s - d, s + d, yt, yt + 0.03, M.wal);
    },
    /** Upright face at constant u with vertical door joints and the black recessed pull that runs through them. */
    lockers(u, a, b, y0, y1, joints, dir = 1, pull = 1.267) {
      H.wallU(u, a, b, y0, y1, dir, M.wal);
      for (const s of joints) H.wallU(u + dir * 0.002, s - 0.003, s + 0.003, y0 + 0.08, y1 - 0.02, dir, M.black);
      if (pull) H.wallU(u + dir * 0.003, a, b, pull, pull + 0.06, dir, M.black);
    },
    lamp(u, s, y = top(s)) { downlight(K, M, sd * u, s, y); },
    hatch(a, b, s0, s1) {
      const y = top((s0 + s1) / 2) - 0.004;
      H.ceil(a, b, s0, s1, y, M.daylight);
      for (const [p, q, e, f] of [[a - 0.05, a, s0 - 0.05, s1 + 0.05], [b, b + 0.05, s0 - 0.05, s1 + 0.05], [a, b, s0 - 0.05, s0], [a, b, s1, s1 + 0.05]]) H.box(p, q, e, f, y - 0.025, y + 0.01, M.gel);
      // black frame of the opening sash and its two catches (photos 2564, 2572)
      for (const [p, q, e, f] of [[a, a + 0.03, s0, s1], [b - 0.03, b, s0, s1], [a + 0.03, b - 0.03, s0, s0 + 0.03], [a + 0.03, b - 0.03, s1 - 0.03, s1]]) H.box(p, q, e, f, y - 0.014, y - 0.001, M.black);
      for (const e of [s0 + 0.015, s1 - 0.015]) H.rbox((a + b) / 2 - 0.035, (a + b) / 2 + 0.035, e - 0.012, e + 0.012, y - 0.045, y - 0.012, M.black, 0.008);
    },
    /** Hatch in the cabin sole: a flush steel ring pull and the joint round the lid. */
    floorHatch(u, s, w = 0.5, l = 0.56, y = SOLE) {
      dial(K, M.pic.ring, [sd * u, y + 0.002, s], [0, 1, 0], [0, 0, 1], 0.03, 10);
      trace(K, [[u - w / 2, s - l / 2], [u + w / 2, s - l / 2], [u + w / 2, s + l / 2], [u - w / 2, s + l / 2]].map(([q, r]) => [sd * q, y, r]), 0.004, M.ink.dark, [0, 1, 0], { closed: true });
    },
    /** Warm strip light in the recess under a front, facing along n (photo Denison no. 31, 37). */
    glow(a, b, y, n) { K.quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 0.01, b[1]], [a[0], y + 0.01, a[1]]], M.lamp, { face: n }); },
    /** Mattress or bed cover shaped to the hull, from its inboard edge to the lining. */
    pad(a, b, y0, y1, mat, inner, gap = 0.03) {
      const ss = range(a, b, 0.3), i = ss.map((s) => [inner(s), s]), o = ss.slice().reverse().map((s) => [tLin(s, y0) - gap, s]);
      const pts = [...i, ...o], r = pts.map((_, k) => (k === 0 || k === i.length - 1 || k === i.length || k === pts.length - 1 ? 0.07 : 0));
      H.prism(roundPoly(pts, r), y0, y1, mat);
    },
  };
  return T;
}

/** Double berth aft, its head under the window in the aft bulkhead, with the shelf that runs out beneath the cockpit seats. */
function aftBerth(K, M, T, prints) {
  const { H, sd } = T, e = 5.22, ui = 2.07, uA = 1.67, yA = 1.262, s1 = 4.95;
  const winBack = [[2.36, 1.05], [3.12, 1.05], [3.12, 1.6], [2.36, 1.6]];
  // head: padded panel, black surround with the aft window, veneer band above
  T.bulk(AFT, BED, LEDGE, M.panel, { inner: () => 2.05 });
  T.bulk(AFT, LEDGE, yA, M.black2, { inner: () => uA - 0.02, doors: [[2.36, 3.12, yA, 1.05]] });
  T.bulk(AFT, yA, 1.66, M.black2, { inner: () => 2.1, doors: [[2.36, 3.12, 1.6, yA]] });
  T.bulk(AFT, 1.66, top(AFT), M.wal2, { inner: () => 2.1 });
  for (let i = 0; i < 4; i++) { const a = winBack[i], b = winBack[(i + 1) % 4]; K.band([[sd * a[0], a[1], AFT], [sd * b[0], b[1], AFT]], [[sd * a[0], a[1], 3.195], [sd * b[0], b[1], 3.195]], M.black2); }
  for (const u of [2.24, 3.26]) { H.rbox(u - 0.03, u + 0.03, AFT, AFT + 0.03, 1.2, 1.34, M.black, 0.008); K.rod([sd * u, 1.2, AFT + 0.05], [sd * u, 1.26, AFT + 0.05], 0.018, M.lamp, { seg: 10 }); }
  // opening port in the upper half of the aft window (photos 2564, 2572)
  const pq = roundPoly([[2.52, 1.37], [2.96, 1.37], [2.96, 1.555], [2.52, 1.555]], 0.065, 4);
  tube(K, [...pq, pq[0]].map(([u, y]) => [sd * u, y, 3.19]), 0.012, M.black, { closed: true, n: pq.length * 2, seg: 4 });
  tube(K, [...pq, pq[0]].map(([u, y]) => [sd * u, y, 3.202]), 0.004, M.ink.grey, { closed: true, n: pq.length * 2, seg: 3 });
  for (const u of [2.62, 2.86]) H.rod([u, 1.545, 3.2], [u, 1.53, 3.235], 0.009, M.black, { seg: 6 });
  // shelf and its alcove
  H.floor(uA, 2.05, AFT, s1, LEDGE, M.wal, { walk: false });
  H.box(2.03, 2.062, AFT, s1, LEDGE - 0.03, LEDGE + 0.004, M.wood);
  H.wallU(uA, AFT, s1, LEDGE, yA, 1, M.black);
  H.ceil(uA, 2.24, AFT, s1, yA, M.liner);
  H.wallS(s1, uA, 2.24, LEDGE, yA, -1, M.wal);
  for (const s of [3.5, 3.72]) H.wallU(uA + 0.003, s, s + 0.14, LEDGE + 0.07, LEDGE + 0.17, 1, M.steel);
  // padded panel between mattress and shelf, with stitched joints
  H.wallU(2.052, AFT, e, BED - 0.05, LEDGE - 0.005, 1, M.panel);
  const cols = [AFT + 0.01, 3.73, 4.23, 4.72, e - 0.01], rows = [0.64, 0.82, 0.99];
  quilt(K, (s, y, d) => [sd * (2.054 + d), y, s], cols, rows, M.panel, [sd, 0, 0], 0.016, 0.028);
  for (const s of cols.slice(1, -1)) H.wallU(2.0545, s - 0.003, s + 0.003, rows[0], rows[2], 1, M.cloth.stitch2);
  H.wallU(2.0545, cols[0], cols[4], rows[1] - 0.003, rows[1] + 0.003, 1, M.cloth.stitch2);
  T.pads(cols, [0.62, 0.8, PAD - 0.004]);
  // base and bedding
  T.bulk(e, SOLE + 0.1, BED, M.wal2); T.bulk(e - 0.05, SOLE, SOLE + 0.1, M.black2);
  T.glow([sd * (ui + 0.06), e - 0.002], [sd * (tLin(e, SOLE + 0.1) - 0.08), e - 0.002], SOLE + 0.085, [0, -0.5, -1]);
  T.pad(AFT + 0.02, e, BED, MAT - 0.03, M.linen, () => ui);
  T.pad(AFT + 0.45, e + 0.02, BED + 0.05, MAT, M.bedding, () => ui - 0.005, 0.024);
  for (const u of [2.42, 3.1]) {
    pillow(K, [sd * u, MAT + 0.2, AFT + 0.15], [0.33, 0, 0], [0, 0.215, -0.06], 0.17, M.bedding);
    pillow(K, [sd * u, MAT + 0.18, AFT + 0.33], [0.235, 0, 0], [0, 0.19, -0.09], 0.15, prints);
  }
  T.hatch(2.83, 3.33, 4.0, 4.5);
  T.lamp(2.45, 3.9); T.lamp(2.45, 4.8); T.lamp(3.2, 5.5);
}

// ------------------------------------------------------------ owner's suite

function owner(K, M, T) {
  const { H, sd } = T, F = 2.63, FWD = 9.13, END = 11.65;
  T.side(AFT, 5.95, M.panel); T.side(5.95, FWD, M.wal);
  T.floor(2.26, 5.17, FWD);
  aftBerth(K, M, T, M.pNavy);
  // lockers above the shelf
  H.wallU(2.24, AFT, 4.95, 1.262, HULLTOP, 1, M.wal); H.wallS(4.95, 2.24, F, 1.262, HULLTOP, -1, M.wal);
  T.ceil(2.22, AFT, 4.95); T.ceil((s) => (s > PORT.s0 - 0.01 && s < PORT.s1 + 0.01 ? footU(s) - 0.012 : 2.6), 4.95, FWD);
  // low cabinet with a mirrored niche, and the locker over it
  const nt = 1.262, cb = MAT + 0.02;
  H.wallU(2.62, 5.24, 5.95, SOLE, cb - 0.03, 1, M.wal); H.wallS(5.24, 2.1, 2.62, 0.4, cb - 0.03, -1, M.wal);
  for (const y of [0.1, 0.36]) H.wallU(2.623, 5.26, 5.94, y, y + 0.015, 1, M.black);
  H.prism(roundPoly([[2.07, 5.22], [2.64, 5.22], [2.64, 5.95], [2.07, 5.95]], [0, 0.05, 0, 0]), cb - 0.03, cb, M.wal);
  H.wallU(2.06, 4.95, 5.95, LEDGE - 0.4, nt, 1, M.wal); H.wallU(2.064, 5.02, 5.9, cb + 0.05, nt - 0.04, 1, M.looking);
  H.wallS(4.955, 2.05, 2.24, LEDGE, nt, 1, M.wal);
  H.ceil(2.06, F, 4.95, 5.95, nt, M.wal); H.wallS(5.95, 2.05, F, cb - 0.02, nt, -1, M.wal);
  H.wallU(F, 4.95, 5.95, nt, HULLTOP, 1, M.wal); H.wallU(F + 0.003, 4.95, 5.95, nt + 0.005, nt + 0.06, 1, M.black);
  K.rod([sd * 2.3, cb, 5.5], [sd * 2.3, cb + 0.14, 5.5], 0.05, M.glass, { seg: 14, r2: 0.035 });
  for (const [du, dy, ds] of [[-0.04, 0.22, 0], [0.05, 0.24, 0.03], [0, 0.27, -0.04], [0.02, 0.2, -0.07]]) H.rbox(2.3 + du - 0.035, 2.3 + du + 0.035, 5.5 + ds - 0.035, 5.5 + ds + 0.035, cb + dy - 0.035, cb + dy + 0.03, M.counter, 0.03);
  // seat outboard
  const so = T.out(5.24, 5.93, SOLE);
  H.box(3.2, so, 5.24, 5.93, SOLE, SOLE + 0.34, M.wal);
  H.rbox(3.17, T.out(5.24, 5.93, 0.25), 5.24, 5.93, SOLE + 0.34, SOLE + 0.47, M.hide, 0.045);
  H.rbox(T.out(5.24, 5.93, 0.4) - 0.11, T.out(5.24, 5.93, 0.4), 5.25, 5.92, SOLE + 0.47, SOLE + 1.0, M.hide, 0.04);
  // hanging lockers either side of the stairs
  T.lockers(F, 5.95, PORT.s0, SOLE, HULLTOP, [6.42, 6.9]); T.lockers(F, PORT.s1, FWD, SOLE, HULLTOP, [8.6]);
  // long sideboard under the windows
  const sb = 0.62, uS = 3.25, ss = range(5.95, 9.1, 0.35);
  H.wallU(uS + 0.02, 5.95, 9.1, SOLE + 0.08, sb - 0.03, -1, M.wal); H.wallU(uS + 0.06, 5.95, 9.1, SOLE, SOLE + 0.08, -1, M.black);
  H.wallS(5.95, uS + 0.02, tLin(5.95, 0.2) + 0.02, SOLE, sb - 0.03, -1, M.wal);
  H.prism([...ss.map((s) => [uS, s]), ...ss.slice().reverse().map((s) => [tLin(s, sb) - 0.004, s])], sb - 0.03, sb, M.wal);
  for (const s of [6.74, 7.53, 8.32]) H.wallU(uS + 0.017, s - 0.003, s + 0.003, SOLE + 0.1, sb - 0.04, -1, M.black);
  for (const y of [0.12, 0.36]) H.wallU(uS + 0.016, 5.97, 9.08, y, y + 0.016, -1, M.black);
  H.rbox(3.32, 3.5, 6.2, 6.5, sb, sb + 0.03, M.linen, 0.008);
  T.glow([sd * (uS + 0.06), 5.97], [sd * (uS + 0.06), 9.08], SOLE + 0.068, [sd * -1, -0.5, 0]);
  T.floorHatch(2.78, 5.6);
  T.lamp(2.95, 6.4); T.lamp(2.95, 7.6); T.lamp(2.95, 8.7);
  T.hatch(3.06, 3.36, 6.97, 7.27);

  // ---- head forward
  T.bulk(FWD - 0.02, SOLE, HULLTOP, M.wal2, { doors: [[2.68, 3.2, 1.74]]}); T.bulk(FWD + 0.02, SOLE, HULLTOP, M.liner2, { doors: [[2.68, 3.2, 1.74]] });
  T.frame(FWD, 2.68, 3.2, 1.74, 0.03);
  H.box(2.68, 3.2, FWD - 0.03, FWD + 0.03, SOLE - 0.01, SOLE + 0.004, M.wal, { walk: true });
  T.side(FWD + 0.02, END, M.wet, M.wet, M.liner);
  wetInner(K, M, T, FWD + 0.02, END);
  T.floor((s) => tIn(s, SOLE), FWD + 0.02, 10.6, M.sole); T.ceil((s) => tIn(s, 1.6) - 0.02, FWD + 0.02, END);
  // sink cabinet inboard, mirror with strips of light
  const v = 0.68;
  K.faces(sd * 2.24, sd * 2.56, 9.17, 9.85, SOLE + 0.08, v - 0.05, M.wal, ['-t', 'aft', 'fwd']); H.box(2.26, 2.5, 9.19, 9.83, SOLE, SOLE + 0.08, M.black);   // open top: the basin sits in it
  H.box(2.1, 2.24, 9.16, 10.6, 0.5, 0.86, M.wal);
  for (const y of [0.28, 0.47]) H.wallU(2.562, 9.17, 9.85, y, y + 0.015, 1, M.black);
  H.wallU(2.562, 9.507, 9.513, SOLE + 0.1, 0.28, 1, M.black);
  // white moulded top bowed out at the front, with the basin let into it (the 360-degree tour of the daggerboard version)
  const vt = range(9.16, 9.87, 0.071).map((s) => [2.59 + 0.05 * Math.sin(Math.PI * (s - 9.16) / 0.71), s]);
  K.prism([[2.24, 9.16], ...vt, [2.24, 9.87]].map(([u, s]) => [sd * u, s]), v - 0.05, v, M.counter, { holes: [oblong(sd * 2.42, 9.51, 0.13, 0.21, 0.08)] });
  tube(K, vt.map(([u, s]) => [sd * (u - 0.004), v - 0.025, s]), 0.025, M.counter, { seg: 6 });
  basin(K, M, sd * 2.42, v, 9.51, 0.13, 0.21, 0.13);
  mixer(K, M, [sd * 2.275, v, 9.51], [sd, 0], 0.12);
  bottle(K, M, [sd * 2.3, v, 9.24], M.ink.amber, 0.13);
  H.box(2.1, 2.115, 9.2, 10.5, 0.92, 1.66, M.looking);
  for (const s of [9.2, 9.86]) H.box(2.11, 2.13, s, s + 0.035, 0.94, 1.64, M.lamp);
  toilet(K, M, sd, 2.255, 10.24, 1, SOLE);
  // moulded shelf outboard under the window
  const q = range(9.16, 10.56, 0.35);
  H.prism([...q.map((s) => [lerp(3.2, 3.14, (s - 9.16) / 1.4), s]), ...q.slice().reverse().map((s) => [tLin(s, 0.8) - 0.004, s])], 0.78, 0.82, M.counter);
  H.quad([[3.22, SOLE, 9.16], [3.16, SOLE, 10.56], [3.16, 0.78, 10.56], [3.22, 0.78, 9.16]], M.counter, { face: [-1, 0, 0] });
  for (const s of [9.5, 9.85, 10.2]) H.quad([[3.2, SOLE + 0.06, s], [3.2, SOLE + 0.06, s + 0.006], [3.2, 0.74, s + 0.006], [3.2, 0.74, s]], M.black, { face: [-1, 0, 0] });
  [[3.3, 9.3, M.ink.white, 0.16], [3.36, 9.38, M.ink.amber, 0.13], [3.29, 9.45, M.ink.grey, 0.11]].forEach(([u, s, m, h]) => bottle(K, M, [sd * u, 0.82, s], m, h));
  H.box(3.16, T.out(10.56, 10.57, SOLE), 10.555, 10.57, SOLE, 0.82, M.counter);
  // shower across the full width, behind glass
  T.floor((s) => tIn(s, SOLE), 10.6, END, M.wet, SOLE + 0.02);
  H.wallS(10.6, tIn(10.6, SOLE), tLin(10.6, SOLE), SOLE, SOLE + 0.02, -1, M.wet);
  T.bulk(10.6, SOLE + 0.02, 1.68, M.showerGlass, { doors: [[2.66, 3.14, 1.67]] });
  glassDoor(K, M, T, 10.6, 2.66, 3.14, 1.67, 1);
  shower(K, M, frame([sd * 2.82, SOLE, END - 0.004], [0, 0, -1]));
  dial(K, M.pic.drain, [sd * 2.9, SOLE + 0.0215, 11.25], [0, 1, 0], [0, 0, 1], 0.03, 10);
  towel(K, M, [sd * 2.27, 1.0, 10.594], [sd * 2.6, 1.0, 10.594], [0, 0, -1]);
  T.bulk(END, SOLE, top(END), M.liner2);
  H.rbox(2.5, 3.2, END - 0.36, END - 0.01, 0.2, 0.26, M.counter, 0.02);
  T.lamp(2.85, 9.5); T.lamp(2.85, 10.2); T.lamp(2.6, 11.3); T.hatch(2.62, 2.95, 10.87, 11.2);
}

/**
 * Frameless shower door in the opening uA..uB of the glass screen at s, hinged on the screen at uB (hinge +1) or
 * uA (-1) and swung into the shower: polished edges, two clamp hinges and a bar handle (the 360-degree tour of the daggerboard version).
 */
function glassDoor(K, M, T, s, uA, uB, yt, hinge) {
  const { H } = T, j = hinge > 0 ? uB : uA, w = uB - uA - 0.01, y0 = SOLE + 0.03, sf = s + 0.012 + w;
  for (const u of [uA, uB]) H.rod([u, SOLE + 0.02, s], [u, yt, s], 0.005, M.steel, { seg: 4 });
  H.quad([[j, y0, s + 0.012], [j, y0, sf], [j, yt - 0.01, sf], [j, yt - 0.01, s + 0.012]], M.showerGlass);
  H.rod([j, y0, sf], [j, yt - 0.01, sf], 0.004, M.steel, { seg: 4 });
  for (const y of [SOLE + 0.3, yt - 0.3]) H.box(j - 0.018, j + 0.018, s - 0.012, s + 0.045, y - 0.04, y + 0.04, M.steel);
  for (const d of [-0.035, 0.035]) H.rod([j + d, 0.68, sf - 0.06], [j + d, 1.05, sf - 0.06], 0.009, M.steel, { seg: 6 });
  for (const y of [0.72, 1.01]) H.rod([j - 0.035, y, sf - 0.06], [j + 0.035, y, sf - 0.06], 0.006, M.steel, { seg: 6 });
}

/** Towel bar from a to b (on a wall or screen), standing off along n, with a folded towel hanging over it. */
function towel(K, M, a, b, n, d = 0.05) {
  const o = (p, k) => p.map((v, i) => v + n[i] * k), c = o(a, d), e = o(b, d), L = Math.hypot(b[0] - a[0], b[2] - a[2]);
  K.rod(c, e, 0.009, M.steel, { seg: 6 });
  for (const p of [a, b]) K.rod(p, o(p, d + 0.006), 0.008, M.steel, { seg: 6 });
  const m = [(c[0] + e[0]) / 2, c[1], (c[2] + e[2]) / 2], h = L / 2 - 0.05, q = 0.016;
  if (Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2])) K.rbox(m[0] - h, m[0] + h, m[2] - q, m[2] + q, m[1] - 0.42, m[1] + 0.014, M.cloth.towel, 0.012);
  else K.rbox(m[0] - q, m[0] + q, m[2] - h, m[2] + h, m[1] - 0.42, m[1] + 0.014, M.cloth.towel, 0.012);
}

/** Inboard wall of a forward compartment, following the skin. */
function wetInner(K, M, T, a, b, low = M.wet, up = low) {
  const ss = uniq([...range(a, b, 0.3)]), ys = (s) => [SOLE, 0, 0.3, 0.6, PAD, 1.4, top(s)];
  shell(K, ss.map((s) => ys(s).map((y) => [T.sd * tIn(s, y), y, s])), [T.sd, 0, 0], (i, j) => (j < 4 ? low : up));   // up = null leaves the top open
}

// ------------------------------------------------------------- guest cabins

function guests(K, M, T) {
  const { H, sd } = T, HEAD = 5.96, PT = 2.65, HF = 8.35, FWD = 9.13, END = 11.62, ui = 2.215, LK = STBD.lock(9.11);

  // ---- aft cabin
  T.side(AFT, HEAD, M.panel);
  T.floor(ui, 5.17, HEAD);
  aftBerth(K, M, T, M.pTan);
  H.quad([[2.24, 1.262, AFT], [2.24, 1.262, 4.95], [2.36, HULLTOP, 4.95], [2.36, top(AFT), AFT]], M.liner, { face: [1, -0.1, 0] });
  H.wallS(4.95, 2.1, 2.36, 1.262, HULLTOP, 1, M.liner);
  T.ceil(2.1, 4.95, HEAD); T.ceil(2.34, AFT, 4.95);
  H.wallU(2.1, 4.95, HEAD, LEDGE, HULLTOP, 1, M.liner); wetInner(K, M, T, 4.8, HEAD, M.panel, null);
  H.box(2.08, 2.13, 4.95, HEAD, LEDGE - 0.03, LEDGE + 0.004, M.wal);
  // dresser outboard
  const dz = MAT + 0.02, du = T.out(5.26, 5.9, SOLE);
  H.box(3.07, du, 5.26, 5.9, SOLE + 0.06, dz - 0.03, M.wal); H.box(3.12, du, 5.28, 5.88, SOLE, SOLE + 0.06, M.black);
  H.prism(roundPoly([[3.05, 5.24], [T.out(5.24, 5.92, dz), 5.24], [T.out(5.24, 5.92, dz), 5.92], [3.05, 5.92]], [0.06, 0, 0, 0.06]), dz - 0.03, dz, M.wal);
  for (const y of [0.12, 0.38]) H.wallU(3.067, 5.28, 5.88, y, y + 0.016, -1, M.black);
  T.glow([sd * 3.1, 5.28], [sd * 3.1, 5.88], SOLE + 0.048, [-sd, -0.5, 0]);
  T.floorHatch(2.62, 5.58, 0.44, 0.5);
  // bulkhead and door to the passage
  const dA = [2.22, 2.61, 1.74];
  T.bulk(HEAD - 0.015, SOLE, HULLTOP, M.wal2, { doors: [dA] }); T.bulk(HEAD + 0.015, SOLE, HULLTOP, M.liner2, { doors: [dA] });
  T.frame(HEAD, ...dA, 0.03);

  // ---- passage, beside the stairs
  H.floor(ui - 0.008, PT, HEAD - 0.02, STBD.aft[2] + 0.12, SOLE, M.sole);
  H.floor(ui - 0.008, LK, STBD.fwd[2] - 0.13, FWD, SOLE, M.sole);
  H.wallU(ui, HEAD, STBD.s0, SOLE, 1.02, 1, M.liner); H.floor(2.08, ui, HEAD, STBD.s0, 1.02, M.wal, { walk: false });
  H.wallU(2.1, HEAD, STBD.aft[2], 1.02, HULLTOP, 1, M.liner);
  H.ceil(2.1, PT, HEAD, STBD.aft[2], HULLTOP, M.deckhead);
  H.wallS(STBD.s0, 2.08, ui, step(3), 1.02, 1, M.wal); H.wallS(STBD.s1, 2.1, ui, step(3), HULLTOP, -1, M.wal);
  H.wallU(ui, STBD.s1, FWD, SOLE, HULLTOP - 0.03, 1, M.liner); H.ceil(2.1, LK, STBD.s1, FWD, HULLTOP - 0.03, M.deckhead);
  // deckhead between the stairwell and the head
  const cs = range(STBD.aft[2], STBD.s1, 0.35);
  K.band(cs.map((s) => [sd * (footU(s) - 0.012), HULLTOP - 0.002, s]), cs.map((s) => [sd * Math.max(PT, footU(s) - 0.011), HULLTOP - 0.002, s]), M.deckhead, { face: [0, -1, 0] });
  // partition with the door to the head
  const pd = [6.02, 6.52, 1.74], P = (a, b, y0, y1) => { H.wallU(PT, a, b, y0, y1, -1, M.liner); H.wallU(PT + 0.03, a, b, y0, y1, 1, M.wet); };
  P(HEAD, pd[0], SOLE, HULLTOP); P(pd[0], pd[1], pd[2], HULLTOP); P(pd[1], HF, SOLE, HULLTOP);
  for (const s of pd.slice(0, 2)) H.box(PT - 0.01, PT + 0.04, s - 0.015, s + 0.015, SOLE, pd[2] + 0.02, M.wal);
  H.box(PT - 0.01, PT + 0.04, pd[0], pd[1], pd[2] - 0.01, pd[2] + 0.02, M.wal);
  H.box(PT - 0.005, PT + 0.035, pd[0], pd[1], SOLE - 0.01, SOLE + 0.005, M.wal, { walk: true });
  H.wallU(PT + 0.01, 6.43, pd[1] + 0.02, SOLE - 0.005, step(5) - 0.004, 1, M.wal);       // end of the lowest tread, seen through the door
  H.wallU(PT - 0.003, pd[1] + 0.1, HF, 1.267, 1.285, -1, M.black);
  // lockers forward of the head
  H.wallS(STBD.s1, 2.45, PT + 0.03, HULLTOP - 0.032, HULLTOP + 0.002, -1, M.wal);
  const face = (a, b, y0, y1, m, d = 0) => H.quad([[STBD.lock(a) - d, y0, a], [STBD.lock(b) - d, y0, b], [STBD.lock(b) - d, y1, b], [STBD.lock(a) - d, y1, a]], m, { face: [-1, 0, 0] });
  face(HF, FWD - 0.02, SOLE, HULLTOP - 0.02, M.wal); face(HF, FWD - 0.02, 1.267, 1.327, M.black, 0.003); face(8.737, 8.743, SOLE + 0.08, HULLTOP - 0.05, M.black, 0.002);
  T.lamp(2.42, 6.15, HULLTOP); T.lamp(2.42, 8.85, HULLTOP - 0.03);

  // ---- shared head and shower
  T.side(HEAD + 0.004, HF, M.wet, M.wet, M.liner);
  T.floor(PT + 0.02, HEAD + 0.004, 7.42, M.sole); T.floor(PT + 0.02, 7.42, HF, M.wet, SOLE + 0.02);
  T.ceil(PT + 0.02, HEAD + 0.004, HF);
  const v = 0.66, uv = 3.2, vo = T.out(6.02, 6.82, 0.1);
  K.faces(sd * (uv + 0.055), sd * vo, 6.02, 6.8, SOLE + 0.08, v - 0.04, M.wal, ['-t', 'aft', 'fwd']);   // open top: the basin sits in it
  for (const y of [0.26, 0.45]) H.wallU(uv + 0.052, 6.04, 6.78, y, y + 0.015, -1, M.black);
  // moulded top bowed out at the front (the tour of the daggerboard version); its crown stays 25 cm from where a visitor stands
  const vf = range(6.0, 6.82, 0.082).map((s) => [uv + 0.04 - 0.04 * Math.sin(Math.PI * (s - 6.0) / 0.82), s]);
  K.prism([...vf, [T.out(6.0, 6.82, v), 6.82], [T.out(6.0, 6.82, v), 6.0]].map(([u, s]) => [sd * u, s]), v - 0.04, v, M.counter, { holes: [oblong(sd * 3.38, 6.41, 0.13, 0.21, 0.08)] });
  tube(K, vf.map(([u, s]) => [sd * (u + 0.004), v - 0.02, s]), 0.02, M.counter, { seg: 6 });
  basin(K, M, sd * 3.38, v, 6.41, 0.13, 0.21, 0.13);
  mixer(K, M, [sd * 3.565, v, 6.41], [-sd, 0], 0.13);
  bottle(K, M, [sd * 3.55, v, 6.13], M.ink.amber, 0.13);
  H.box(2.95, 3.5, HEAD + 0.018, HEAD + 0.03, 0.82, 1.62, M.wal); H.box(2.98, 3.47, HEAD + 0.03, HEAD + 0.034, 0.85, 1.59, M.looking);
  toilet(K, M, sd, T.out(6.95, 7.35, SOLE), 7.13, -1, SOLE);
  H.box(3.36, T.out(6.84, 7.42, 0.7), 6.84, 7.42, 0.66, 0.7, M.counter);
  H.quad([[PT + 0.6, SOLE + 0.02, 7.42], [tLin(7.42, SOLE), SOLE + 0.02, 7.42], [tLin(7.42, 1.66), 1.66, 7.42], [PT + 0.6, 1.66, 7.42]], M.showerGlass);
  H.wallS(7.42, PT + 0.03, tLin(7.42, SOLE), SOLE, SOLE + 0.02, -1, M.wet);
  glassDoor(K, M, T, 7.42, PT + 0.04, PT + 0.6, 1.66, -1);
  shower(K, M, frame([sd * 3.0, SOLE, HF - 0.004], [0, 0, -1]));
  dial(K, M.pic.drain, [sd * 3.05, SOLE + 0.0215, 7.85], [0, 1, 0], [0, 0, 1], 0.03, 10);
  towel(K, M, [sd * (PT + 0.03), 0.98, 6.62], [sd * (PT + 0.03), 0.98, 7.0], [sd, 0, 0]);
  T.bulk(HF, SOLE, HULLTOP, M.wet2, { inner: () => PT + 0.02 });
  T.lamp(2.95, 6.4); T.lamp(2.95, 7.1); T.hatch(3.06, 3.36, 6.22, 6.52);

  // ---- forward cabin
  const dF = [2.42, 2.84, 1.72], bs = 9.66;
  T.bulk(FWD - 0.015, SOLE, HULLTOP, M.liner2, { doors: [dF], cut: LK + 0.03, inner: (y) => Math.min(ui - 0.005, tIn(FWD, y) - 0.02) }); T.bulk(FWD + 0.015, SOLE, HULLTOP, M.wal2, { doors: [dF] });
  T.frame(FWD, ...dF, 0.03); H.box(dF[0], dF[1], FWD - 0.03, FWD + 0.03, SOLE - 0.01, SOLE + 0.004, M.wal, { walk: true });
  T.side(FWD + 0.02, END, M.panel);
  wetInner(K, M, T, FWD + 0.02, END, M.panel, M.liner);
  T.floor((s) => tIn(s, SOLE), FWD + 0.015, bs); T.ceil((s) => tIn(s, 1.6) - 0.02, FWD + 0.015, END);
  H.box(3.02, T.out(FWD + 0.02, bs - 0.02, SOLE), FWD + 0.02, bs - 0.02, SOLE, HULLTOP - 0.005, M.wal);
  H.wallU(3.017, FWD + 0.03, bs - 0.03, 1.267, 1.327, -1, M.black);
  H.box(2.28, 2.4, FWD + 0.03, bs - 0.02, SOLE, 0.6, M.wal); H.box(2.1, 2.42, FWD + 0.03, bs - 0.02, 0.6, 0.63, M.wal);
  // berth: front with a louvred vent, mattress shaped to the bow
  const yb = 0.42;
  T.bulk(bs, SOLE, yb, M.wal2);
  for (let k = 0; k < 6; k++) H.wallS(bs - 0.003, 2.62, 3.0, 0.02 + k * 0.045, 0.04 + k * 0.045, -1, M.black);
  T.pad(bs - 0.01, END - 0.02, yb, yb + 0.19, M.linen, (s) => tIn(s, yb + 0.1) + 0.02);
  T.pad(bs - 0.025, END - 0.5, yb + 0.05, yb + 0.22, M.bedding, (s) => tIn(s, yb + 0.1) + 0.014, 0.022);
  for (const [u, m] of [[2.62, M.bedding], [3.06, M.bedding]]) pillow(K, [sd * u, yb + 0.37, END - 0.16], [0.24, 0, 0], [0, 0.17, 0.07], 0.16, m);
  // padded panels along both sides of the berth, and reading lights either side of the veneer headboard (as in the aft cabins)
  const fc = [9.72, 10.2, 10.68, 11.14, END - 0.02];
  T.pads(fc, [yb + 0.2, 0.8, PAD - 0.004]); T.pads(fc, [yb + 0.2, 0.8, PAD - 0.004], true);
  for (const u of [2.45, 3.22]) { H.rbox(u - 0.03, u + 0.03, END - 0.03, END, 0.98, 1.12, M.black, 0.008); K.rod([sd * u, 0.98, END - 0.05], [sd * u, 1.04, END - 0.05], 0.018, M.lamp, { seg: 10 }); }
  // joint round the removable panel in the white lining inboard (the 360-degree tour of the daggerboard version)
  const jp = roundPoly([[9.85, 1.08], [11.25, 1.08], [11.25, 1.68], [9.85, 1.68]], 0.1, 3);
  trace(K, jp.map(([s, y]) => [sd * (tIn(s, y) + 0.0015), y, s]), 0.005, M.ink.seam, [sd, 0, 0], { closed: true, lift: 0 });
  scatter(K, M.pTan, sd * 2.62, yb + 0.2, END - 0.36, 180, 0.36, 0.5); scatter(K, M.pBlue, sd * 3.02, yb + 0.2, END - 0.36, 180, 0.36, 0.5);
  T.bulk(END, SOLE, top(END), M.wal2);
  T.hatch(2.56, 3.05, 10.71, 11.19); T.lamp(2.6, 9.9); T.lamp(3.1, 9.9); T.lamp(2.75, 9.4);
}
