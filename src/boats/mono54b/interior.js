// Interior: hull liner, soles, deckheads, bulkheads and partitions, companionway, aft cabins,
// heads, saloon, galley, navigation station and the owner's cabin forward.
// Every piece is cut to the liner (L.lin, L.section), so nothing reaches the outer skin.
//
// L.plan picks the arrangement: '54' (galley to port, settee, table and a forward-facing chart table
// to starboard, shared head aft) or '60' (full-beam galley forward of the saloon, port en-suite and
// starboard day head aft).
//
// The joinery is dressed as in the reviews' photographs: walnut doors and drawers with black edge
// pulls and shadow gaps, tall fiddles on the counters (SAIL), lockers along the saloon under the side
// decks with LED strips beneath, piped upholstery with scatter cushions, round downlights, blinds on
// the hull ports and curtains in the cabins. Doors are hung, standing open.

import { clipRect, range, uniq, mix } from './shape.js';
import { plate, sheet, turned } from './util.js';
import { fronts, oven, burner, mixer, roundLight, cushion, slab, rr, lathe, disc as ldisc, tube, readingLamp, drape, leaf, bottle, block } from '../cruisingcat51/fittings.js';
import { pillow } from '../cruisingcat51/soft.js';

const W = 0.03;   // partition thickness

function tools(K, M, C, L) {
  const lin = L.lin, P = { ...M, ...C, hatch: M.darkGlass };
  const SA = L.SOLEA;
  const soleAt = (s) => (s < L.BOWN ? L.SOLE : L.SOLE2);
  /** Bottom of the hull liner: the aft cabins lie a step below the lobby. */
  const soleOut = (s) => (s < L.S1 ? Math.max(SA, L.keel(s) + 0.12) : soleAt(s));
  /** Smallest liner half-breadth over s0..s1 at height y. */
  const linMin = (s0, s1, y) => Math.min(...range(s0, s1, 0.1).map((s) => lin(s, y)));

  /**
   * Furniture block standing against the hull: top and front faces, ends cut to the liner.
   * sd = side, tIn = |t| of its front, y0..y1 its height; o.out(s, y): where its back is, if not at the hull.
   */
  const hug = (sd, s0, s1, tIn, y0, y1, top, front, o = {}) => {
    const ss = range(s0, s1, 0.15), out = (s, y) => (o.out ? o.out(s, y) : lin(s, y)) - 0.004, tf = (s) => Math.min(tIn, out(s, y1) - 0.02, out(s, y0) - 0.02);
    K.band(ss.map((s) => [sd * tf(s), y1, s]), ss.map((s) => [sd * out(s, y1), y1, s]), top, { face: [0, 1, 0], walk: o.walk });
    K.band(ss.map((s) => [sd * tf(s), y0, s]), ss.map((s) => [sd * tf(s), y1, s]), front, { face: [-sd, 0, 0] });
    if (o.bottom) K.band(ss.map((s) => [sd * tf(s), y0, s]), ss.map((s) => [sd * out(s, y0), y0, s]), o.under || front, { face: [0, -1, 0] });
    for (const [s, dir] of [[s0, -1], [s1, 1]]) {
      const ys = range(y0, y1, Math.max(0.05, (y1 - y0) / 6));
      sheet(K, s, [[sd * tf(s), y0], ...ys.map((y) => [sd * out(s, y), y]), [sd * tf(s), y1]], front, dir);
    }
  };
  /** Doors and drawers on the inboard face of a hug block: items [s0, s1, y0, y1, handle, material]. */
  const doors = (sd, tIn, items) => fronts(K, P, 't', sd * tIn, -sd, items.map(([a, b, y0, y1, h, m]) => [a, b, y0, y1, m || C.wal, h]));
  /** A row of n equal doors (or drawers) between s0 and s1. */
  const row = (s0, s1, n, y0, y1, h = 'side', m) => Array.from({ length: n }, (_, i) => [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n, y0, y1, typeof h === 'function' ? h(i) : h, m]);

  /** Transverse partition at s across t0..t1 (signed, t0 < t1) from y0 up to the deckhead. door = [t0, t1, top]. */
  const partS = (s, t0, t1, y0, mat, dir, door) => {
    const sec = L.section(s, y0);
    const pieces = door ? [[t0, door[0], y0, 9], [door[1], t1, y0, 9], [door[0], door[1], door[2], 9]] : [[t0, t1, y0, 9]];
    for (const [a, b, c, d] of pieces) { if (b - a < 0.005) continue; const p = clipRect(sec, a, b, c, d); if (p.length >= 3) sheet(K, s, p, mat, dir); }
  };

  /** Fore-and-aft partition at t from s0 to s1, from y0 up to the deckhead. doors = [[s0, s1, top], ...]. */
  const partT = (t, s0, s1, y0, mat, doorList = []) => {
    const cuts = [s0, ...doorList.flatMap((d) => [d[0], d[1]]), s1], segs = [];
    for (let i = 0; i < cuts.length - 1; i++) segs.push([cuts[i], cuts[i + 1], i % 2 ? doorList[(i - 1) / 2][2] : y0]);
    for (const [a, b, yb] of segs) {
      if (b - a < 0.01) continue;
      const ss = uniq([...range(a, b, 0.2), ...[L.TR0 - 0.001, L.TR0 + 0.001].filter((s) => s > a && s < b)]);
      const top = ss.map((s) => [s, Math.min(L.ceilY(s, t - W), L.ceilY(s, t + W)) - 0.004]);
      plate(K, [[a, yb], [b, yb], ...top.slice().reverse()], t - W / 2, t + W / 2, mat);
    }
  };

  /**
   * Settee against the hull: walnut base on a dark plinth, piped seat cushions in sections, back
   * cushions against the hull and scatter cushions. pillows: [[s, paint, size], ...].
   */
  const settee = (sd, s0, s1, tIn, pillows = [], y = soleAt(s0)) => {
    hug(sd, s0, s1, tIn + 0.05, y, y + 0.07, P.gap, P.gap);
    hug(sd, s0 + 0.02, s1 - 0.02, tIn + 0.045, y + 0.055, y + 0.07, P.led, P.led);   // kick light under the seat front (photos)
    hug(sd, s0, s1, tIn, y + 0.07, y + 0.36, C.wal, C.wal);
    const n = Math.max(1, Math.round((s1 - s0) / 0.72));
    for (let i = 0; i < n; i++) {
      const a = s0 + ((s1 - s0) * i) / n + 0.006, b = s0 + ((s1 - s0) * (i + 1)) / n - 0.006, o = linMin(a, b, y + 0.5) - 0.02;
      cushion(K, sd * (tIn - 0.02), sd * o, a, b, y + 0.36, y + 0.5, C.upholstery, P.welt, 0.04);
      const tb = linMin(a, b, y + 0.95) - 0.15;
      if (tb > tIn + 0.25) hug(sd, a + 0.01, b - 0.01, tb, y + 0.5, y + 0.93, C.upholstery, C.upholstery);
    }
    const tb = linMin(s0, s1, y + 0.95) - 0.15;
    for (const [s, paint, size = 0.42] of pillows) pillow(K, paint, sd * (tb - 0.1), y + 0.5, s, sd > 0 ? 270 : 90, size, 0.3);
  };
  /** Pouf or stool: upholstered box with piping. */
  const pouf = (t0, t1, s0, s1, y) => { K.box(t0, t1, s0, s1, y, y + 0.06, P.gap); cushion(K, t0, t1, s0, s1, y + 0.06, y + 0.46, C.upholstery, P.welt, 0.05, true); };
  /** Table: walnut top with a raised fiddle, on one or two steel pedestals. */
  const table = (t0, t1, s0, s1, y, h = 0.72, o = {}) => {
    const top = y + h, R = Math.min(0.08, (t1 - t0) / 3, (s1 - s0) / 3);
    slab(K, rr(t0, t1, s0, s1, R, 3), top - 0.035, top, C.wal, 0.01);
    if (o.fiddle !== false) tube(K, rr(t0 + 0.012, t1 - 0.012, s0 + 0.012, s1 - 0.012, R, 3).map(([t, s]) => [t, top + 0.006, s]), 0.008, C.wal, { closed: true, seg: 4 });
    const tm = (t0 + t1) / 2, sm = (s0 + s1) / 2, long = s1 - s0 > 0.75;
    for (const s of long ? [mix(s0, s1, 0.28), mix(s0, s1, 0.72)] : [sm]) {
      K.rod([tm, y + 0.02, s], [tm, top - 0.035, s], 0.04, M.steel, { seg: 12 });
      ldisc(K, [tm, y, s], 0.2, 0.02, M.steel, undefined, 18);
      K.box(tm - 0.12, tm + 0.12, s - 0.12, s + 0.12, top - 0.06, top - 0.035, P.gap);
    }
  };
  /**
   * Berth between s0 and s1, half-width w about tOff, cut to the liner: base (walnut, or upholstered), mattress with
   * rolled edges, duvet, a throw across the foot, two pillows and scatter cushions at the head ('aft' | 'fwd').
   */
  const bed = (s0, s1, w, y0, y1, hd, { tOff = 0, ySole = soleAt(s0), base = C.wal, accent = [P.stripes, P.knot] } = {}) => {
    const hi = (s, y) => Math.min(tOff + w, lin(s, y) - 0.03), lo = (s, y) => Math.max(tOff - w, -(lin(s, y) - 0.03));
    const Pl = (y, d, a = s0, b = s1) => { const q = uniq([a, ...range(s0, s1, 0.15).filter((s) => s > a + 0.02 && s < b - 0.02), b]); return [...q.map((s) => [hi(s, y) - d, s]), ...q.slice().reverse().map((s) => [lo(s, y) + d, s])]; };
    K.prism(Pl(ySole + 0.01, 0.01), ySole + 0.06, y0, base);   // the base is cut to the hull at its foot
    K.prism(Pl(ySole + 0.01, 0.05), ySole, ySole + 0.06, P.gap);
    K.prism(Pl(ySole + 0.01, 0.04), ySole + 0.045, ySole + 0.058, P.led);   // LED under the berth's plinth (photos)
    slab(K, Pl(y0, 0.02), y0, y1, M.linen, 0.035);
    const head = hd === 'fwd' ? s1 : s0, k = hd === 'fwd' ? -1 : 1, sp = head + k * 0.08, a = lo(sp, y0) + 0.08, b = hi(sp, y0) - 0.08, m = (a + b) / 2;
    // duvet over all but the head, a darker throw folded over the foot
    const dv = hd === 'fwd' ? [s0 + 0.04, s1 - 0.62] : [s0 + 0.62, s1 - 0.04], ft = hd === 'fwd' ? [s0 + 0.08, s0 + 0.55] : [s1 - 0.55, s1 - 0.08];
    slab(K, Pl(y1, 0.005, ...dv), y1 - 0.01, y1 + 0.03, P.duvet, 0.012);
    slab(K, Pl(y1, 0.0, ...ft), y1 + 0.02, y1 + 0.045, P.throw, 0.01);
    for (const [p, q] of [[a, m - 0.03], [m + 0.03, b]]) if (q - p > 0.15) K.rbox(p, q, Math.min(sp, sp + k * 0.22), Math.max(sp, sp + k * 0.22), y1, y1 + 0.13, M.linen, 0.05);
    const sc = sp + k * 0.36;
    accent.forEach((paint, i) => { const t = mix(a + 0.18, b - 0.18, accent.length > 1 ? i / (accent.length - 1) : 0.5); pillow(K, paint, t, y1 + 0.03, sc, hd === 'fwd' ? 180 : 0, 0.38, 0.5); });
  };
  /** Round downlight let into a deckhead at height y. */
  const lamp = (t, s, y, r = 0.035) => roundLight(K, P, t, s, y - 0.001, r);
  return { P, SA, lin, soleAt, soleOut, linMin, hug, doors, row, partS, partT, settee, pouf, table, bed, lamp };
}

export function buildInterior(K, M, C, L) {
  const T = tools(K, M, C, L);
  shell(K, M, C, L, T);
  companionway(K, M, C, L, T);
  for (const sd of [-1, 1]) aftCabin(K, M, C, L, T, sd);
  saloonLockers(K, M, C, L, T);
  if (L.plan === '54') plan54(K, M, C, L, T); else plan60(K, M, C, L, T);
}

// ---------------------------------------------------------------- liner, soles, deckheads, main bulkheads

function shell(K, M, C, L, T) {
  const { AFT, TR0, TRF, TR1, BOWN, BFORE, SOLE, SOLE2, CP, S1, WCP } = L, SA = T.SA, P = T.P;
  const winYs = uniq(L.hullWin.flatMap((w) => [w[2], w[3]]));
  const inWin = (s, y) => L.hullWin.some(([s0, s1, y0, y1]) => s > s0 && s < s1 && y > y0 && y < y1);

  // soles: the lobby at the foot of the companionway, the saloon, the owner's cabin a step up; the aft cabins a step down (aftCabin)
  const band = (a, b, y, tIn = null) => {
    const ss = range(a, b, 0.2);
    K.band(ss.map((s) => [tIn == null ? -T.lin(s, y) : -tIn, y, s]), ss.map((s) => [tIn == null ? T.lin(s, y) : tIn, y, s]), C.floor, { face: [0, 1, 0], walk: true });
  };
  band(AFT, S1, SOLE, L.lobby); band(S1, BOWN, SOLE); band(BOWN, BFORE, SOLE2);
  // riser where the owner's cabin sole steps up
  const r0 = T.lin(BOWN, SOLE), r1 = T.lin(BOWN, SOLE2);
  sheet(K, BOWN - 0.002, [[-r0, SOLE], [r0, SOLE], [r1, SOLE2], [-r1, SOLE2]], C.wal, -1);

  // hull liner, open where the hull windows are
  for (const sd of [-1, 1]) for (const [a, b] of [[AFT, TR0], [TR0, BFORE]]) {
    const ss = uniq([...range(a, b, 0.2), ...L.hullWin.flatMap((w) => [w[0], w[1]]).filter((s) => s > a && s < b), ...[S1 - 0.001, S1 + 0.001].filter((s) => s > a && s < b)]);
    const rows = (s) => {
      const y0 = T.soleOut(s) - 0.03, yT = L.linTop(s), wy = winYs.filter((y) => y > y0 + 0.1 && y < yT - 0.05);
      const lo = wy.length ? wy[0] : yT, hi = wy.length ? wy[wy.length - 1] : yT;
      return [...[0, 0.15, 0.35, 0.6, 0.8].map((f) => mix(y0, lo, f)), ...wy, ...[0.5, 1].map((f) => mix(hi, yT, f))];
    };
    const n = Math.max(...ss.map((s) => rows(s).length));
    const Y = ss.map((s) => { const r = rows(s); while (r.length < n) r.push(r[r.length - 1]); return r; });
    const Pt = ss.map((s, i) => Y[i].map((y) => [sd * T.lin(s, y), y, s]));
    // oak panelling round the ports; on the 60 the cabins' hull sides are grey fabric panels (photos)
    const cabin = (i) => L.plan === '60' && (ss[i] + ss[i + 1]) / 2 > BOWN;
    gridRows(K, Pt, C.wal2, -sd, (i, j) => !cabin(i) && !inWin((ss[i] + ss[i + 1]) / 2, (Y[i][j] + Y[i][j + 1]) / 2));
    gridRows(K, Pt, C.wallFabric, -sd, (i, j) => cabin(i) && !inWin((ss[i] + ss[i + 1]) / 2, (Y[i][j] + Y[i][j + 1]) / 2));
  }
  // window reveals between the skin and the liner, and a pleated blind rolled up under the top of each
  for (const [s0, s1, y0, y1] of L.hullWin) for (const sd of [-1, 1]) {
    const ss = range(s0, s1, 0.25);
    K.band(ss.map((s) => [sd * T.lin(s, y0), y0, s]), ss.map((s) => [sd * L.hb(s, y0), y0, s]), M.liner, { face: [0, 1, 0] });
    K.band(ss.map((s) => [sd * T.lin(s, y1), y1, s]), ss.map((s) => [sd * L.hb(s, y1), y1, s]), M.liner, { face: [0, -1, 0] });
    for (const [s, d] of [[s0, 1], [s1, -1]]) K.quad([[sd * T.lin(s, y0), y0, s], [sd * L.hb(s, y0), y0, s], [sd * L.hb(s, y1), y1, s], [sd * T.lin(s, y1), y1, s]], M.liner, { face: [0, 0, -d] });
    if (L.plan === '54') { const sm = (s0 + s1) / 2; K.box(Math.min(sd * T.lin(sm, y0), sd * (Math.min(L.hb(sm, y0), L.hb(sm, y1)) - 0.025)), Math.max(sd * T.lin(sm, y0), sd * (Math.min(L.hb(sm, y0), L.hb(sm, y1)) - 0.025)), sm - 0.05, sm + 0.05, y0, y1, M.liner); }   // the white mullion between its two panes
    const bs = range(s0 + 0.01, s1 - 0.01, 0.25), yb = y1 - 0.045;
    K.band(bs.map((s) => [sd * (T.lin(s, yb) - 0.012), yb, s]), bs.map((s) => [sd * (T.lin(s, y1) - 0.012), y1, s]), P.blind, { face: [-sd, 0, 0] });
    K.band(bs.map((s) => [sd * (T.lin(s, yb) - 0.022), yb - 0.008, s]), bs.map((s) => [sd * (T.lin(s, yb) - 0.022), yb, s]), M.steel, { face: [-sd, 0, 0] });
  }

  // deckheads under the cockpit (split so that the aft cabins can rise under the benches and side decks: aftCabin), under the side decks, under the foredeck
  const ya = CP - 0.06, B = L.bench;
  for (const [a, b, w] of [[AFT, B.s0, WCP + 0.03], [B.s0, B.s1, WCP - B.w + 0.02], [B.s1, TR0, WCP + 0.03]]) {
    const sa = range(Math.max(AFT, a), Math.min(TR0, b), 0.25);
    K.band(sa.map((s) => [-w, ya, s]), sa.map((s) => [w, ya, s]), M.liner, { face: [0, -1, 0] });
  }
  for (const sd of [-1, 1]) {
    const sb = range(TR0, TRF, 0.25);
    K.band(sb.map((s) => [sd * L.hI(s), L.deckU(s, L.hI(s)), s]), sb.map((s) => [sd * T.lin(s, L.linTop(s)), L.linTop(s), s]), M.liner, { face: [0, -1, 0] });
  }
  const sf = range(TRF, BFORE, 0.2), fs = [-1, -0.7, -0.4, -0.15, 0, 0.15, 0.4, 0.7, 1];
  // forward of TRF the lining follows the coachroof's sloping front down to the foredeck (no step across the owner's cabin)
  gridRows(K, sf.map((s) => fs.map((f) => { const t = f * T.lin(s, L.linTop(s)); return [t, L.ceilY(s, t), s]; })), M.liner, null, null, [0, -1, 0]);

  // inside of the coachroof's aft face, above the cockpit sole, either side of the companionway (open outboard, where the aft cabins rise under the side decks)
  const sec = L.section(TR0 + 0.002, CP - 0.06);
  for (const [a, b] of [[L.hatchHalf, WCP + 0.03], [-WCP - 0.03, -L.hatchHalf]]) sheet(K, TR0 + 0.002, clipRect(sec, a, b, CP - 0.06, 9), M.liner, 1);
  // aft wall (tender garage beyond), forward bulkhead (sail locker beyond), owner's bulkhead with its door
  sheet(K, AFT, L.section(AFT, SA - 0.03), M.liner, 1);
  sheet(K, BFORE, L.section(BFORE, SOLE2 - 0.03), C.wal, -1);
  const od = L.ownerDoor || [-0.34, 0.34];   // the 60's is a little to port of the centreline (photos)
  T.partS(BOWN, -9, 9, SOLE - 0.03, C.wal2, -1, [od[0], od[1], SOLE2 + 1.92]);
  leaf(K, P, [od[0] - 0.02, BOWN + 0.03], SOLE2 + 0.01, SOLE2 + 1.9, od[1] - od[0] - 0.04, 0, C.wal, 1);   // owner's door, open into the cabin

  // deckhead lights: two rows of round downlights under the coachroof, overhead grab rails beside them, one row forward
  for (let s = TR0 + 1.6; s < TRF - 0.3; s += 1.1) for (const t of [-1, 1].map((k) => k * ((L.spine || 0.3) + 0.35))) T.lamp(t, s, L.roofIn(s, t));
  for (const sd of [-1, 1]) {
    const a = TR0 + 1.3, b = Math.min(TRF - 0.6, L.BOWN - 0.3), t = sd * ((L.spine || 0.3) + 0.06);
    const feet = range(a, b, (b - a) / 3);
    feet.forEach((s) => K.rod([t, L.roofIn(s, t), s], [t, L.roofIn(s, t) - 0.05, s], 0.012, P.black, { seg: 6 }));
    tube(K, feet.map((s) => [t, L.roofIn(s, t) - 0.05, s]), 0.016, P.black, { seg: 6 });   // black anodised rails (photos)
  }
  // the oak panel down the middle of the deckhead between the rails (photos: narrow on the 54, about 1.4 m wide on the 60),
  // cut round the hatches that fall in it
  {
    const W2 = L.spine || 0.3, a = TR0 + L.hatchLen + 0.1, b = Math.min(TRF, BOWN) - 0.15, y = (q) => L.roofIn(q, 0) - 0.012;
    const hs = L.roofHatches.filter(([h0, h1, t0, t1]) => t0 < W2 && t1 > -W2 && h1 > a && h0 < b).map(([h0, h1, t0, t1]) => [h0 - 0.05, h1 + 0.05, t0 - 0.05, t1 + 0.05]);
    const cuts = uniq([a, b, ...hs.flatMap(([h0, h1]) => [h0, h1]).filter((q) => q > a && q < b)]);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s0 = cuts[i], s1 = cuts[i + 1], sm = (s0 + s1) / 2, sl = range(s0, s1, 0.25);
      let iv = [[-W2, W2]];
      for (const [h0, h1, t0, t1] of hs) if (sm > h0 && sm < h1) iv = iv.flatMap(([p, q]) => [[p, Math.min(q, t0)], [Math.max(p, t1), q]]).filter(([p, q]) => q - p > 0.04);
      for (const [p, q] of iv) K.band(sl.map((z) => [p, y(z), z]), sl.map((z) => [q, y(z), z]), C.wal, { face: [0, -1, 0] });
    }
    for (const sd of [-1, 1]) { const sl = range(a, b, 0.25); K.band(sl.map((z) => [sd * W2, y(z), z]), sl.map((z) => [sd * W2, y(z) + 0.012, z]), C.wal, { face: [sd, 0, 0] }); }
  }
  for (let s = TRF + 0.5; s < BFORE - 0.3; s += 1.1) T.lamp(0, s, L.ceilY(s, 0));
  // the hatches seen from below: tinted acrylic in a stainless frame, let into the deckhead
  const sky = (t0, t1, s0, s1, y) => {
    K.quad([[t0, y, s0], [t1, y, s0], [t1, y, s1], [t0, y, s1]], M.darkGlass, { face: [0, -1, 0] });
    tube(K, rr(t0 - 0.015, t1 + 0.015, s0 - 0.015, s1 + 0.015, 0.03, 2).map(([t, s]) => [t, y - 0.004, s]), 0.012, M.steel, { closed: true, seg: 4 });
  };
  for (const [s0, s1, t0, t1] of L.roofHatches) { const sm = (s0 + s1) / 2, y = Math.min(L.roofIn(sm, t0), L.roofIn(sm, t1)) - 0.004; sky(t0 + 0.03, t1 - 0.03, s0 + 0.03, s1 - 0.03, y); }
  const fh = TR1 + 0.48; sky(-0.27, 0.27, fh - 0.25, fh + 0.25, L.deckU(fh, 0.3) - 0.004);
  const fh2 = Math.min(BFORE + 0.3, L.hull - 1.35); if (fh2 + 0.19 < BFORE) sky(-0.25, 0.25, fh2 - 0.18, fh2 + 0.18, L.deckU(fh2, 0.28) - 0.004);
}

/** Grid from rows of [t, y, s] points; faceT = -1 / +1 for inward / outward-facing in t, or a face vector. */
function gridRows(K, P, mat, faceT, only, face) {
  const pts = P, f = face || [faceT, 0, 0];
  for (let j = 0; j < pts[0].length - 1; j++) {
    const a = pts.map((r) => r[j]), b = pts.map((r) => r[j + 1]);
    if (!only) { K.band(a, b, mat, { face: f }); continue; }
    let start = null;
    for (let i = 0; i <= pts.length - 1; i++) {
      const keep = i < pts.length - 1 && only(i, j);
      if (keep && start === null) start = i;
      if (!keep && start !== null) { K.band(a.slice(start, i + 1), b.slice(start, i + 1), mat, { face: f }); start = null; }
    }
  }
}

// ---------------------------------------------------------------- companionway and the lobby at its foot

function companionway(K, M, C, L, T) {
  const { TR0, CP, SOLE, S1 } = L, n = L.steps, d = L.hatchLen / n, r = (CP - SOLE) / (n + 1), w = L.hatchHalf - 0.03, P = T.P;
  for (let k = 1; k <= n; k++) {
    const y = CP - r * k, s0 = TR0 + (k - 1) * d;
    K.box(-w, w, s0, s0 + d + 0.02, SOLE, y - 0.03, C.lacquer);
    K.box(-w, w, s0, s0 + d + 0.03, y - 0.04, y, C.wal, { walk: true });   // thick oak treads (photos)
    K.box(-w + 0.02, w - 0.02, s0 + d + 0.025, s0 + d + 0.035, y - 0.025, y - 0.012, P.led);   // step light in each nosing
  }
  // handrails each side, and the walls of the lobby with the doors to the aft cabins
  for (const sd of [-1, 1]) {
    T.partT(sd * L.lobby, L.AFT, S1, T.SA, C.lacquer, [[S1 - 0.68, S1 - 0.06, SOLE + 1.92]]);
    const t = sd * (L.lobby - 0.06);
    K.rod([t, CP + 0.75, TR0 + 0.05], [t, SOLE + 1.0, TR0 + L.hatchLen + 0.1], 0.016, M.steel, { seg: 8 });
  }
  // engine box face under the stairs, with a grille
  K.quad([[-L.lobby, SOLE, TR0 - 0.002], [L.lobby, SOLE, TR0 - 0.002], [L.lobby, CP - 0.06, TR0 - 0.002], [-L.lobby, CP - 0.06, TR0 - 0.002]], C.wal, { face: [0, 0, 1] });
  K.pic(P.grill, [0, SOLE + 0.2, TR0 - 0.004], [0, 0, 1], 0.34, 0.2);
  T.lamp(0, S1 - 0.45, CP - 0.06);
}

// ---------------------------------------------------------------- aft cabins, under the cockpit

function aftCabin(K, M, C, L, T, sd) {
  const { TR0, AFT, SOLE, CP, S1, WCP } = L, SA = T.SA, P = T.P, s0 = TR0 - 2.05, lb = L.lobby, ya = CP - 0.06;
  // sole a step below the lobby, from the foot of the berth forward; a riser and a step at the door
  const ss = range(s0, S1, 0.2), d0 = S1 - 0.68, d1 = S1 - 0.06;
  K.band(ss.map((s) => [sd * lb, SA, s]), ss.map((s) => [sd * T.lin(s, SA), SA, s]), C.floor, { face: [0, 1, 0], walk: true });
  K.quad([[sd * lb, SA, d0], [sd * lb, SA, d1], [sd * lb, SOLE, d1], [sd * lb, SOLE, d0]], C.wal, { face: [sd, 0, 0] });
  K.box(sd * (lb + 0.015), sd * (lb + 0.3), d0 + 0.03, d1 - 0.03, SA, mix(SA, SOLE, 0.5), C.floor, { walk: true });
  leaf(K, P, [sd * (lb + 0.035), d0], SA + 0.01, SOLE + 1.9, 0.6, 180, C.lacquer, sd);   // the door, folded back against the lobby wall

  // the deckhead rises under the cockpit bench and the side deck (the deckhead's middle is in shell)
  const B = L.bench, tb = WCP - B.w + 0.02, to = WCP + 0.03, yb = CP + 0.36, yd = (s, t) => L.deckU(s, t);
  const sc = range(AFT, TR0, 0.25), sbn = range(Math.max(AFT, B.s0), Math.min(TR0, B.s1), 0.25), top = (s) => yd(s, L.Do(s));
  K.band(sc.map((s) => [sd * to, yd(s, to), s]), sc.map((s) => [sd * T.lin(s, top(s)), top(s), s]), M.liner, { face: [0, -1, 0] });
  K.band(sc.map((s) => [sd * T.lin(s, ya), ya, s]), sc.map((s) => [sd * T.lin(s, top(s)), top(s), s]), M.liner, { face: [-sd, 0, 0] });
  K.band(sbn.map((s) => [sd * tb, yb, s]), sbn.map((s) => [sd * to, yb, s]), M.liner, { face: [0, -1, 0] });
  K.band(sbn.map((s) => [sd * tb, ya, s]), sbn.map((s) => [sd * tb, yb, s]), M.liner, { face: [-sd, 0, 0] });
  K.band(sbn.map((s) => [sd * to, yb, s]), sbn.map((s) => [sd * to, yd(s, to), s]), M.liner, { face: [-sd, 0, 0] });
  for (const [a, b] of [[AFT, sbn[0]], [sbn[sbn.length - 1], TR0]]) { const sx = range(a, b, 0.25); if (sx.length > 1 && b - a > 0.01) K.band(sx.map((s) => [sd * to, ya, s]), sx.map((s) => [sd * to, yd(s, to), s]), M.liner, { face: [-sd, 0, 0] }); }
  K.quad([[sd * tb, ya, sbn[0]], [sd * to, ya, sbn[0]], [sd * to, yb, sbn[0]], [sd * tb, yb, sbn[0]]], M.liner, { face: [0, 0, 1] });
  const se = sbn[sbn.length - 1];
  K.quad([[sd * tb, ya, se], [sd * to, ya, se], [sd * to, yb, se], [sd * tb, yb, se]], M.liner, { face: [0, 0, -1] });
  sheet(K, AFT + 0.002, [[sd * to, ya], [sd * T.lin(AFT, ya), ya], [sd * T.lin(AFT, top(AFT)), top(AFT)], [sd * to, yd(AFT, to)]], M.liner, 1);

  // double berth running fore and aft under the cockpit sole: climbed into from its foot, forward, where there is standing
  // headroom; the head lies aft, under the bench, against an upholstered headboard on the lockers' face
  const tm = sd * (lb + 0.05 + 0.72), y0 = SA + 0.3, y1 = y0 + 0.18;
  T.bed(s0 + 0.02, TR0 - 0.02, 0.72, y0, y1, 'aft', { tOff: tm, ySole: SA, accent: sd > 0 ? [P.waves] : [P.knot] });
  const hA = sd * (lb + 0.06), hB = sd * (T.lin(s0 + 0.07, y1 + 0.02) - 0.03), [ha, hb] = [hA, hB].sort((a, b) => a - b), nP = 3, yh = y1 + 0.42;
  for (let i = 0; i < nP; i++) K.rbox(mix(ha, hb, i / nP) + 0.005, mix(ha, hb, (i + 1) / nP) - 0.005, s0, s0 + 0.07, y1 + 0.02, yh, P.headboard, 0.03);
  K.box(ha, hb, s0, s0 + 0.04, ya - 0.03, ya, P.led);
  for (const f of [0.15, 0.85]) readingLamp(K, P, [mix(ha, hb, f), yh + 0.03, s0 + 0.01], [0, 1], 0.12);
  // lockers aft of the berth, up to the cockpit's underside: flap doors over the headboard
  T.hug(sd, AFT, s0, lb + 0.02, SOLE, ya - 0.01, C.wal, C.wal);
  const lo = lb + 0.08, hiT = T.lin(s0, yh) - 0.06, dm = mix(lo, hiT, 0.5), sp = (p, q) => [Math.min(sd * p, sd * q), Math.max(sd * p, sd * q)];
  fronts(K, P, 's', s0, 1, [[...sp(lo, dm), yh + 0.1, ya - 0.04, C.wal, 'slotB'], [...sp(dm, hiT), yh + 0.1, ya - 0.04, C.wal, 'slotB']]);
  // hanging locker outboard at the forward end, with its door
  const hl0 = TR0 + 0.05, hl1 = TR0 + 0.65, hTop = Math.min(L.linTop(hl0), L.linTop(hl1)) - 0.02;
  T.hug(sd, hl0, hl1, 1.55, SA, hTop, C.wal, C.wal);
  T.doors(sd, 1.55, [[hl0 + 0.01, hl1 - 0.01, SA + 0.06, hTop - 0.04, 'side']]);
  // a shelf along the hull above the berth, curtains at the hull port if there is one, lights
  const sh = range(s0 + 0.3, TR0 - 0.3, 0.2), ysh = ya - 0.12;
  K.band(sh.map((s) => [sd * (T.lin(s, ysh) - 0.16), ysh, s]), sh.map((s) => [sd * (T.lin(s, ysh) - 0.004), ysh, s]), C.wal, { face: [0, 1, 0] });
  K.band(sh.map((s) => [sd * (T.lin(s, ysh) - 0.16), ysh - 0.03, s]), sh.map((s) => [sd * (T.lin(s, ysh) - 0.16), ysh, s]), C.wal, { face: [-sd, 0, 0] });
  for (const [w0, w1, wy0, wy1] of L.hullWin) if (w0 < S1 && w1 > TR0) for (const s of [Math.max(w0, TR0 + 0.7) - 0.12, Math.min(w1, S1) + 0.02].filter((x) => x > TR0 + 0.6 && x < S1 - 0.1)) drape(K, C.curtain, sd * (T.lin(s, wy1) - 0.07), s, wy0 - 0.15, wy1 + 0.1, 0.16, 0, 10);
  for (const s of [s0 + 0.6, TR0 - 0.6]) T.lamp(sd * 1.0, s, ya);
  T.lamp(sd * 1.05, (TR0 + S1) / 2, L.ceilY((TR0 + S1) / 2, 1.05));
  // forward wall, with the door to the en-suite head where there is one (a riser where the head's sole is a step up)
  const door = L.aftDoor?.[sd > 0 ? 'stb' : 'port'];
  T.partS(S1, sd > 0 ? lb : -9, sd > 0 ? 9 : -lb, SA - 0.02, C.wal2, -1, door ? [Math.min(sd * door[0], sd * door[1]), Math.max(sd * door[0], sd * door[1]), SOLE + 1.92] : null);
  if (door) {
    const [a, b] = [sd * door[0], sd * door[1]].sort((p, q) => p - q);
    K.quad([[a, SA, S1 - 0.001], [b, SA, S1 - 0.001], [b, SOLE, S1 - 0.001], [a, SOLE, S1 - 0.001]], C.wal, { face: [0, 0, 1] });
    leaf(K, P, [sd * door[1], S1 - 0.04], SA + 0.01, SOLE + 1.9, Math.abs(door[1] - door[0]) - 0.04, 180, C.lacquer, sd);   // opens into the cabin, folded aft along its outboard jamb
  }
}

// ---------------------------------------------------------------- lockers along the saloon, under the side decks

/** Overhead lockers outboard of the coachroof sides, above the hull ports, with an LED strip under each. */
function overhead(K, M, C, L, T, sd, s0, s1) {
  const P = T.P, yw = Math.max(...L.hullWin.filter(([a, b]) => a < s1 && b > s0).map((w) => w[3]), 0.9);
  const n = Math.max(1, Math.round((s1 - s0) / 0.8));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n + 0.004, b = s0 + ((s1 - s0) * (i + 1)) / n - 0.004, sm = (a + b) / 2;
    const yTop = Math.min(...range(a, b, 0.1).map((s) => L.deckU(s, L.hI(s) + 0.01))) - 0.006;
    const yb = Math.max(yw + 0.03, yTop - 0.3), out = T.linMin(a, b, yb);
    const tIn = Math.max(Math.max(...range(a, b, 0.1).map((s) => L.hI(s))) + 0.006, out - 0.5);
    if (yTop - yb < 0.12 || out - tIn < 0.15) continue;
    T.hug(sd, a, b, tIn, yb, yTop, C.wal, C.wal, { bottom: true, under: C.wal });
    T.doors(sd, tIn, [[a + 0.004, sm - 0.002, yb + 0.006, yTop - 0.006, 'slotB'], [sm + 0.002, b - 0.004, yb + 0.006, yTop - 0.006, 'slotB']]);
    K.box(sd * (tIn + 0.03), sd * (tIn + 0.05), a + 0.03, b - 0.03, yb - 0.005, yb, P.led);
  }
}

function saloonLockers(K, M, C, L, T) {
  const { S1, BOWN } = L;
  if (L.plan === '54') {
    overhead(K, M, C, L, T, -1, S1 + 0.08, BOWN - 0.08);
    overhead(K, M, C, L, T, 1, S1 + 1.36, BOWN - 0.08);
  } else {
    overhead(K, M, C, L, T, -1, S1 + 1.55, L.G0 - 0.05);
    overhead(K, M, C, L, T, 1, S1 + 1.4, L.G0 - 0.05);
  }
}

// ---------------------------------------------------------------- a head compartment

/**
 * Head between s0 and s1 from |t| = tIn to the hull. doorT: door in its inboard wall [s0, s1], or null.
 * shower: depth of a stall at the forward end behind a glass screen (0 for none). leafAt: how the door hangs.
 */
function head(K, M, C, L, T, sd, s0, s1, tIn, doorT, shower, leafAt, aftDoor) {
  // aftDoor: [t0, t1] (unsigned) of a door in the aft wall at s0, from an aft cabin; the mirror and vanity stay outboard of
  // it and the WC turns to face outboard against the inboard wall, leaving the way in clear
  const y = T.soleAt(s0 + 0.01), P = T.P, dEnd = aftDoor ? aftDoor[1] : 0;
  if (doorT !== undefined) T.partT(sd * tIn, s0, s1, y, C.lacquer, doorT ? [[doorT[0], doorT[1], y + 1.92]] : []);
  if (leafAt) leaf(K, P, leafAt[0], y + 0.01, y + 1.9, leafAt[1], leafAt[2], C.lacquer, leafAt[3] ?? 1);
  // wet floor over the sole
  const ss = range(s0 + 0.01, s1 - 0.01, 0.2);
  K.band(ss.map((s) => [sd * (tIn + 0.02), y + 0.004, s]), ss.map((s) => [sd * (T.lin(s, y) - 0.005), y + 0.004, s]), M.wet, { face: [0, 1, 0] });
  // vanity along the hull: walnut doors, white top, a basin standing on it with a mixer, the mirror over it with a light strip
  const v0 = s0 + 0.05, v1 = Math.min(s1 - (shower ? shower + 0.45 : 0.45), s0 + 0.85), yv = y + 0.84;
  const tv = Math.max(tIn + 0.3, dEnd + 0.06, T.linMin(v0, v1, yv) - 0.5);
  T.hug(sd, v0, v1, tv, y + 0.08, yv, M.counter, C.wal);
  T.hug(sd, v0, v1, tv + 0.05, y, y + 0.08, P.gap, P.gap);
  T.doors(sd, tv, [[v0 + 0.01, (v0 + v1) / 2, y + 0.11, yv - 0.04, 'sideA'], [(v0 + v1) / 2, v1 - 0.01, y + 0.11, yv - 0.04, 'side']]);
  const bm = (v0 + v1) / 2, bw = Math.max(0.1, Math.min(0.175, (T.lin(bm, yv) - tv) / 2 - 0.04, (v1 - v0) / 2 - 0.015)), bt = sd * (tv + bw + 0.04);
  // integrated white basin: a square moulded top with the bowl let into it (photos)
  K.rbox(Math.min(bt - sd * bw, bt + sd * bw) , Math.max(bt - sd * bw, bt + sd * bw), bm - bw - 0.03, bm + bw + 0.03, yv, yv + 0.03, P.ceramic, 0.01);
  K.quad([[bt - bw + 0.03, yv + 0.031, bm - bw + 0.01], [bt + bw - 0.03, yv + 0.031, bm - bw + 0.01], [bt + bw - 0.03, yv + 0.031, bm + bw - 0.01], [bt - bw + 0.03, yv + 0.031, bm + bw - 0.01]], P.hob, { face: [0, 1, 0] });
  mixer(K, P, [sd * (tv + 0.02), yv + 0.03, bm], [sd, 0], 0.2, Math.min(0.16, bw + 0.02));
  const ym = y + 1.02, tmw = Math.min(T.lin(s0 + 0.3, ym + 0.45), ym + 0.62 > L.deckU(s0, L.hI(s0)) ? L.hI(s0) - 0.02 : 9) - 0.04, mA = sd * Math.max(tIn + 0.08, dEnd + 0.06), mB = sd * Math.max(Math.abs(mA) + 0.12, tmw);
  K.box(Math.min(mA, mB) - 0.03, Math.max(mA, mB) + 0.03, s0 + 0.002, s0 + 0.01, ym - 0.05, ym + 0.62, C.wal);
  K.quad([[mA, ym, s0 + 0.012], [mB, ym, s0 + 0.012], [mB, ym + 0.58, s0 + 0.012], [mA, ym + 0.58, s0 + 0.012]], C.mirror, { face: [0, 0, -1] });
  K.box(Math.min(mA, mB), Math.max(mA, mB), s0 + 0.006, s0 + 0.04, ym + 0.58, ym + 0.6, P.led);
  // a long oak locker high along the hull over the vanity and WC, up to the coachroof's side window (photos: oak lockers;
  // this also closes off the bare inner side of the coachroof the head used to look onto)
  {
    const la = s0 + 0.03, lb = s1 - (shower ? shower : 0) - 0.03, lyb = y + 1.42;
    const lyt = Math.min(...range(la, lb, 0.1).map((q) => (q > L.TR0 && q < L.TRF && Math.abs(L.hI(q)) < L.lin(q, lyb) ? L.roofY(q, L.half(q)) - 0.09 - (L.roofWinH || 0.2) : L.ceilY(q, sd * (tIn + 0.35))))) - 0.03;
    // above the side deck it must stay inside the coachroof
    const high = range(la, lb, 0.1).some((q) => lyt > L.deckU(q, L.hI(q)) - 0.01), side = Math.min(...range(la, lb, 0.1).map((q) => L.hI(q)));
    const lt = Math.min(Math.max(tIn + 0.32, T.linMin(la, lb, lyb) - 0.42), high ? side - 0.12 : 9), back = (q, yy) => (yy > L.deckU(q, L.hI(q)) - 0.01 ? Math.min(L.hI(q) - 0.01, L.lin(q, yy)) : L.lin(q, yy));
    if (lb - la > 0.3 && lyt - lyb > 0.15) {
      T.hug(sd, la, lb, lt, lyb, lyt, C.wal, C.wal, { bottom: true, under: C.wal, out: back });
      T.doors(sd, lt, T.row(la + 0.005, lb - 0.005, Math.max(1, Math.round((lb - la) / 0.5)), lyb + 0.005, lyt - 0.005, 'slotB'));
      K.box(sd * (lt + 0.03), sd * (lt + 0.05), la + 0.03, lb - 0.03, lyb - 0.005, lyb, P.led);
    }
  }
  // toilet: pedestal, bowl, seat and lid, cistern box with the flush button; facing aft against the shower's screen or
  // the forward wall, or facing outboard against the inboard wall when the door is aft
  const back = s1 - (shower || 0) - 0.1;
  const loo = aftDoor ? { axis: 't', back: sd * tIn, dir: sd, c: back - 0.25 } : { axis: 's', back, dir: -1, c: sd * (tIn + Math.min(0.42, (T.lin(back - 0.32, y + 0.4) - tIn) / 2)) };
  const piece = (d0, d1, w, y0, y1, m, r) => {
    const [a, b] = [loo.back + loo.dir * d0, loo.back + loo.dir * d1].sort((p, q) => p - q);
    if (loo.axis === 's') K.rbox(loo.c - w, loo.c + w, a, b, y0, y1, m, r); else K.rbox(a, b, loo.c - w, loo.c + w, y0, y1, m, r);
  };
  piece(0.2, 0.44, 0.11, y, y + 0.24, P.ceramic, 0.05);
  piece(0.14, 0.56, 0.18, y + 0.2, y + 0.39, P.ceramic, 0.08);
  piece(0.15, 0.555, 0.175, y + 0.39, y + 0.41, P.white, 0.02);
  piece(0.0, 0.14, 0.17, y, y + 0.72, P.ceramic, 0.03);
  const fl = loo.back + loo.dir * 0.07;
  ldisc(K, loo.axis === 's' ? [loo.c, y + 0.72, fl] : [fl, y + 0.72, loo.c], 0.028, 0.006, M.steel, undefined, 10);
  const ps = aftDoor ? loo.c - 0.36 : back - 0.42;
  K.rod([sd * (tIn + 0.03), y + 0.7, ps], [sd * (tIn + 0.15), y + 0.7, ps], 0.04, P.white, { seg: 10 });   // paper roll
  // towel ring and a towel on the inboard wall (on the aft wall, outboard of the mirror, when the WC is against it)
  const tw = sd * (tIn + 0.03);
  if (!aftDoor) {
    tube(K, [[tw, y + 1.25, v1 + 0.08], [tw + sd * 0.05, y + 1.25, v1 + 0.08], [tw + sd * 0.05, y + 1.25, v1 + 0.38], [tw, y + 1.25, v1 + 0.38]], 0.008, M.steel, { seg: 5 });
    K.rbox(tw + sd * 0.035, tw + sd * 0.065, v1 + 0.1, v1 + 0.36, y + 0.82, y + 1.27, sd > 0 ? P.towel : P.towel2, 0.012);
  } else {
    const tr = s0 + 0.2;
    K.rod([tw, y + 1.3, tr - 0.15], [tw, y + 1.3, tr + 0.15], 0.008, M.steel, { seg: 5 });
    K.rbox(tw, tw + sd * 0.03, tr - 0.13, tr + 0.13, y + 0.9, y + 1.31, P.towel2, 0.012);
  }
  // shower stall with a glass screen, a tray with a drain, a rain head and a hand shower on a rail
  if (shower) {
    const a = s1 - shower, ta = sd * (tIn + 0.04);
    sheet(K, a, clipRect(L.section(a, y + 0.05), Math.min(ta, sd * 9), Math.max(ta, sd * 9), y + 0.05, y + 1.9), M.showerGlass, -1);     // cut to the hull and the deckhead
    K.rod([ta, y + 1.9, a], [sd * (T.lin(a, y + 1.9) - 0.01), y + 1.9, a], 0.008, M.steel, { seg: 5 });
    const st = range(a + 0.02, s1 - 0.02, 0.2);
    K.band(st.map((s) => [sd * (tIn + 0.04), y + 0.05, s]), st.map((s) => [sd * (T.lin(s, y + 0.05) - 0.008), y + 0.05, s]), M.wet, { face: [0, 1, 0] });
    K.band(st.map((s) => [sd * (tIn + 0.04), y, s]), st.map((s) => [sd * (tIn + 0.04), y + 0.05, s]), M.wet, { face: [-sd, 0, 0] });
    ldisc(K, [sd * (tIn + 0.35), y + 0.052, a + shower / 2], 0.04, 0.003, M.steel, undefined, 10);
    showerFit(K, M, L, T, sd, tIn + 0.3, a + shower / 2, s1, y);
    const seatT = Math.max(tIn + 0.1, T.linMin(a, s1, y + 0.45) - 0.32);
    K.box(Math.min(sd * seatT, sd * (seatT + 0.3)), Math.max(sd * seatT, sd * (seatT + 0.3)), a + 0.1, s1 - 0.04, y + 0.43, y + 0.46, M.teak);   // fold-down teak seat (photos)
  }
  T.lamp(sd * (tIn + 0.35), (s0 + s1) / 2, L.ceilY((s0 + s1) / 2, sd * (tIn + 0.35)));
}

/** Rain head under the deckhead, mixer and hand shower on a rail on the bulkhead at sw (facing aft). */
function showerFit(K, M, L, T, sd, u, sm, sw, y) {
  const top = L.ceilY(sm, sd * u) - 0.02;
  ldisc(K, [sd * u, top - 0.05, sm], 0.1, 0.012, M.steel, undefined, 16);
  K.rod([sd * u, top - 0.04, sm], [sd * u, top + 0.02, sm], 0.01, M.steel, { seg: 6 });
  const f = sw - 0.015;
  K.rod([sd * (u + 0.1), y + 0.95, f], [sd * (u + 0.1), y + 1.75, f], 0.01, M.steel, { seg: 6 });
  K.rod([sd * (u + 0.1), y + 1.5, f - 0.02], [sd * (u + 0.1), y + 1.38, f - 0.07], 0.022, M.steel, { seg: 8 });
  K.rod([sd * u, y + 1.05, f + 0.01], [sd * u, y + 1.05, f - 0.05], 0.03, M.steel, { seg: 10 });
}

// ---------------------------------------------------------------- galley pieces

/** Counter top accessories on a counter along the hull at |t| = tIn (front), height y: double sink, mixer, hob, a tall fiddle on the front edge. */
function galleyTop(K, M, T, sd, s0, s1, tIn, y, { sink = [s0 + 0.12, s0 + 0.72], hob = [s0 + 0.85, s0 + 1.35], fiddle = [s0, s1] } = {}) {
  const P = T.P, t = (d) => sd * (tIn + d), sq = (a, b, c, d, yy, mat) => K.quad([[t(a), yy, c], [t(b), yy, c], [t(b), yy, d], [t(a), yy, d]], mat, { face: [0, 1, 0] });
  if (sink) {
    const [a, b] = sink, m = (a + b) / 2;
    sq(0.07, 0.5, a, b, y + 0.003, M.steel);
    for (const [c, d] of [[a + 0.03, m - 0.015], [m + 0.015, b - 0.03]]) { sq(0.1, 0.46, c, d, y + 0.005, P.hob); ldisc(K, [t(0.28), y + 0.006, (c + d) / 2], 0.025, 0.002, M.steel, undefined, 8); }
    mixer(K, P, [t(0.53), y, m], [-sd, 0], 0.3, 0.2);
  }
  if (hob) {
    const [a, b] = hob, sm = (a + b) / 2;
    sq(0.06, 0.52, a, b, y + 0.004, P.hob);
    for (const [d, s, r] of [[0.18, a + 0.13, 0.07], [0.18, b - 0.13, 0.06], [0.38, sm, 0.075]]) burner(K, P, [t(d), y + 0.004, s], r);
    for (const s of [a + 0.08, sm, b - 0.08]) K.rod([t(0.0), y - 0.06, s], [t(-0.025), y - 0.06, s], 0.016, P.black, { seg: 8 });
    // pan bars of the gimballed hob: two rails across its front
    K.rod([t(0.03), y + 0.06, a], [t(0.03), y + 0.06, b], 0.008, M.steel, { seg: 5 });
    // a kettle on the inboard burner, the pan wedged by the pot clamps
    const kt = [t(0.18), y + 0.014, a + 0.13];
    lathe(K, kt, [[0.001, 0], [0.085, 0], [0.095, 0.03], [0.09, 0.13], [0.06, 0.17], [0.02, 0.18], [0.001, 0.185]], M.steel, 16);
    tube(K, [[kt[0], kt[1] + 0.17, kt[2] - 0.06], [kt[0], kt[1] + 0.25, kt[2] - 0.03], [kt[0], kt[1] + 0.25, kt[2] + 0.03], [kt[0], kt[1] + 0.17, kt[2] + 0.06]], 0.01, P.black, { seg: 5 });
    K.rod([kt[0] + sd * 0.07, kt[1] + 0.08, kt[2]], [kt[0] + sd * 0.15, kt[1] + 0.15, kt[2]], 0.014, M.steel, { seg: 6 });
  }
  // a chopping board and a knife block in the corner of the worktop
  if (sink && hob) {
    const hi = Math.max(...sink, ...hob) + 0.06, lo = Math.min(...sink, ...hob) - 0.06;
    const cb = fiddle[1] - 0.05 - hi > 0.25 ? [hi, Math.min(hi + 0.38, fiddle[1] - 0.05)] : [Math.max(lo - 0.38, fiddle[0] + 0.05), lo];
    if (cb[1] - cb[0] > 0.2) K.rbox(Math.min(t(0.12), t(0.42)), Math.max(t(0.12), t(0.42)), cb[0], cb[1], y, y + 0.02, P.wal, 0.008);
  }
  // tall fiddle along the front edge (SAIL: "tall fiddles on the countertops")
  const [f0, f1] = fiddle;
  K.rbox(Math.min(t(-0.015), t(0.03)), Math.max(t(-0.015), t(0.03)), f0 + 0.01, f1 - 0.01, y - 0.005, y + 0.045, P.wal, 0.012);
}

/** A row of galley things on the cabinet face: oven, fridge drawers, dishwasher, cupboards. items: [kind, s0, s1]. */
function galleyFront(K, M, C, T, sd, tIn, y, top, items) {
  const P = T.P, fb = top - 0.05, ft = y + 0.1;
  const list = [];
  for (const [kind, a, b] of items) {
    if (kind === 'oven') { K.faces(Math.min(sd * tIn, sd * (tIn - 0.002)), Math.max(sd * tIn, sd * (tIn - 0.002)), a, b, ft, fb, P.gap, [sd > 0 ? '-t' : '+t']); oven(K, P, sd * tIn, -sd, a + 0.01, b - 0.01, ft + 0.04, fb - 0.02); continue; }
    if (kind === 'fridge') { list.push([a, b, ft, mix(ft, fb, 0.48), 'slot', P.fridge], [a, b, mix(ft, fb, 0.48), fb, 'slot', P.fridge]); continue; }
    if (kind === 'drawers') { const n = 3; for (let i = 0; i < n; i++) list.push([a, b, mix(ft, fb, i / n), mix(ft, fb, (i + 1) / n), 'slot']); continue; }
    if (kind === 'dish') { list.push([a, b, ft, fb, 'slot', C.lacquer]); continue; }
    list.push([a, (a + b) / 2, ft, fb, 'sideA'], [(a + b) / 2, b, ft, fb, 'side']);
  }
  if (list.length) T.doors(sd, tIn, list);
  T.hug(sd, items[0][1], items[items.length - 1][2], tIn + 0.06, y, y + 0.08, P.gap, P.gap);
  T.hug(sd, items[0][1] + 0.02, items[items.length - 1][2] - 0.02, tIn + 0.055, y + 0.065, y + 0.08, P.led, P.led);   // kick light
}

/** Things standing about: a fruit bowl, bottles, books. */
function props(K, M, T, at, kind) {
  const P = T.P, [t, y, s] = at;
  if (kind === 'bowl') {
    lathe(K, [t, y, s], [[0.001, 0], [0.07, 0.005], [0.15, 0.07], [0.16, 0.09], [0.15, 0.09], [0.13, 0.065], [0.001, 0.02]], P.ceramic, 16);
    for (const [dt, ds] of [[0.03, 0.02], [-0.05, 0.03], [0.0, -0.05]]) K.rbox(t + dt - 0.038, t + dt + 0.038, s + ds - 0.038, s + ds + 0.038, y + 0.03, y + 0.105, ds > 0.025 ? P.green : P.rust, 0.035);
  } else if (kind === 'bottles') {
    bottle(K, [t, y, s], P.glassDark, 0.3, 0.037); bottle(K, [t + 0.09, y, s + 0.02], P.glassDark, 0.26, 0.034);
  } else if (kind === 'books') {
    [P.book1, P.book2, P.book3].forEach((m, i) => K.box(t - 0.11, t + 0.11, s - 0.08, s + 0.08, y + i * 0.025, y + (i + 1) * 0.025 - 0.002, m));
  }
}

/**
 * Chart table: desk top with a fiddle and room for the knees (knee 's': under its after end, for a seat aft of it;
 * 't': under its inboard side, for a chair beside it), drawers, and the instruments and switch panel on the bulkhead
 * at sb (facing `face`, +1 forward).
 */
function chartTable(K, M, C, L, T, { sd, s0, s1, tIn, sb, face, panel, chair, knee }) {
  const P = T.P, y = L.SOLE, top = y + 0.76, ks = knee === 's', c0 = ks ? s0 + 0.35 : s0, ct = ks ? tIn : tIn + 0.32;
  T.hug(sd, s0, s1, tIn, top - 0.035, top, C.wal, C.wal, { bottom: true });
  T.hug(sd, c0, s1, ct, y + 0.08, top - 0.035, C.wal, C.wal);
  T.hug(sd, c0, s1, ct + 0.05, y, y + 0.08, P.gap, P.gap);
  T.doors(sd, ct, T.row(c0 + 0.01, s1 - 0.01, 1, y + 0.11, top - 0.06, 'slot').flatMap(([a, b]) => [0, 1, 2].map((k) => [a, b, mix(y + 0.11, top - 0.06, k / 3), mix(y + 0.11, top - 0.06, (k + 1) / 3), 'slot'])));
  K.rbox(Math.min(sd * (tIn - 0.012), sd * (tIn + 0.025)), Math.max(sd * (tIn - 0.012), sd * (tIn + 0.025)), s0 + 0.01, s1 - 0.01, top - 0.005, top + 0.03, C.wal, 0.01);
  props(K, M, T, [sd * (tIn + 0.3), top, ks ? s1 - 0.2 : (s0 + s1) / 2], 'books');
  // the panel: a big multifunction screen, two instrument repeaters, the boat's touchscreen, the switch panel
  const [ta, tb] = panel, [yA, yB] = [y + 0.95, y + 1.45], off = sb + face * 0.004, tq = (a, b, c, d, mat, o = {}) => K.quad([[a, c, off], [b, c, off], [b, d, off], [a, d, off]], mat, { face: [0, 0, -face], ...o });
  const [pa, pb] = [ta, tb].sort((a, b) => a - b), w = pb - pa;
  K.box(pa - 0.03, pb + 0.03, Math.min(sb, sb + face * 0.02), Math.max(sb, sb + face * 0.02), yA - 0.04, yB + 0.04, P.bezel);
  const o2 = sb + face * 0.022, scr = (a, b, c, d, pic, kind) => {
    K.pic(pic, [(a + b) / 2, (c + d) / 2, o2], [0, 0, -face], b - a, d - c);
    K.screen(kind, [[a, c, o2], [b, c, o2], [b, d, o2], [a, d, o2]], [0, 0, -face]);
  };
  scr(pa + 0.02, pa + 0.02 + w * 0.55, yA + 0.15, yB - 0.03, P.chart, 'chart');
  scr(pa + w * 0.6, pa + w * 0.6 + 0.12, yB - 0.15, yB - 0.03, P.num, 'num');
  scr(pa + w * 0.6 + 0.14, pa + w * 0.6 + 0.26, yB - 0.15, yB - 0.03, P.num, 'num');
  K.pic(P.ship, [pa + w * 0.6 + 0.13, yA + 0.12, o2], [0, 0, -face], 0.25, 0.15);
  K.pic(P.switches, [pa + 0.07, yA + 0.08, o2], [0, 0, -face], 0.1, 0.13);
  tq(pa, pb, yA - 0.04, yA - 0.02, P.led);
  // chair on a steel pedestal
  if (chair) {
    const [ct, cs] = chair;
    K.rod([ct, y, cs], [ct, y + 0.4, cs], 0.03, M.steel, { seg: 10 });
    ldisc(K, [ct, y, cs], 0.18, 0.015, M.steel, undefined, 16);
    cushion(K, ct - 0.21, ct + 0.21, cs - 0.2, cs + 0.2, y + 0.4, y + 0.5, C.upholstery, P.welt, 0.04, true);
  }
  readingLamp(K, P, [pb - 0.05, yB + 0.02, sb + face * 0.03], [0, face], 0.18);
}

// ---------------------------------------------------------------- Monohull 54, B: 3 cabins, 2 heads

function plan54(K, M, C, L, T) {
  const { S1, SOLE, SOLE2, BOWN, BFORE } = L, P = T.P;
  // starboard: the shared head, then a long settee by the table, and the forward-facing chart table against the owner's bulkhead
  const hEnd = S1 + 1.3;
  T.partS(hEnd, 0.75, 9, SOLE - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, S1, hEnd, 0.75, [S1 + 0.12, S1 + 0.72], 0, [[0.79, S1 + 0.72], 0.55, 0, -1]);
  const n0 = BOWN - 0.55;
  // L-shaped settee: along the hull, with a return across its after end (photos), the table in its corner
  T.settee(1, hEnd + 0.03, n0 - 0.02, 1.45, [[hEnd + 0.75, P.stripes], [hEnd + 1.2, P.knot, 0.38], [n0 - 0.4, P.waves]]);
  const rt0 = 0.6, r0 = hEnd + 0.03, r1 = hEnd + 0.53;
  K.box(rt0 + 0.04, 1.45, r0, r1 - 0.04, SOLE, SOLE + 0.07, P.gap);
  K.box(rt0 + 0.04, 1.45, r1 - 0.045, r1 - 0.035, SOLE + 0.055, SOLE + 0.07, P.led);
  K.box(rt0, 1.45, r0, r1, SOLE + 0.07, SOLE + 0.36, C.wal);
  cushion(K, rt0 + 0.01, 1.45, r0 + 0.01, r1 - 0.01, SOLE + 0.36, SOLE + 0.5, C.upholstery, P.welt, 0.04);
  cushion(K, rt0 + 0.01, 1.45, r0 + 0.005, r0 + 0.16, SOLE + 0.5, SOLE + 0.92, C.upholstery, P.welt, 0.05);   // back against the head's wall
  T.table(0.45, 1.25, r1 + 0.08, n0 - 0.1, SOLE);
  props(K, M, T, [0.85, SOLE + 0.735, (r1 + n0) / 2], 'bowl');
  T.pouf(0.0, 0.36, n0 - 0.85, n0 - 0.49, SOLE);
  chartTable(K, M, C, L, T, { sd: 1, s0: n0, s1: BOWN - 0.02, tIn: 0.95, sb: BOWN - 0.016, face: -1, panel: [1.05, Math.min(1.95, T.lin(BOWN, SOLE + 0.95) - 0.1)], chair: null, knee: 's' });
  // port: the galley along the hull, a tall oven column at its after end beside the stairs, a peninsula at its forward
  // end facing the saloon (photos), then a short settee
  const g0 = S1 + 0.02, g1 = S1 + 2.25, top = SOLE + 0.88, c1 = g0 + 0.62;
  T.hug(-1, g0, g1, 1.42, SOLE + 0.08, top, M.counter, C.wal);
  galleyFront(K, M, C, T, -1, 1.42, SOLE, top, [['cup', g0 + 0.01, c1], ['drawers', c1, c1 + 0.5], ['fridge', c1 + 0.5, c1 + 1.12], ['cup', c1 + 1.12, g1 - 0.01]]);
  galleyTop(K, M, T, -1, c1, g1, 1.42, top, { sink: [c1 + 0.72, c1 + 1.32], hob: [c1 + 0.08, c1 + 0.58] });
  const ct = -Math.min(1.7, L.hI(g0) - 0.02), cTop = Math.min(L.roofIn(g0, ct), L.roofIn(c1, ct)) - 0.04;
  K.box(ct, -1.24, g0, c1, top, cTop, C.wal);
  oven(K, P, -1.24, 1, g0 + 0.05, c1 - 0.05, top + 0.42, top + 0.86);                       // oven at eye level
  K.faces(-1.24, -1.236, g0 + 0.05, c1 - 0.05, top + 0.1, top + 0.36, P.ovenGlass, ['+t']); // microwave under it
  fronts(K, P, 't', -1.24, 1, [[g0 + 0.02, c1 - 0.02, top + 0.9, cTop - 0.02, C.wal, 'slotB']]);
  const pk0 = g1 - 0.55, pT = -0.74;
  K.box(-1.42, pT + 0.04, pk0 + 0.04, g1 - 0.04, SOLE, SOLE + 0.08, P.gap);
  K.box(-1.42, pT + 0.045, pk0 + 0.035, pk0 + 0.045, SOLE + 0.065, SOLE + 0.08, P.led);
  K.box(-1.42, pT, pk0, g1, SOLE + 0.08, top - 0.03, C.wal);
  slab(K, rr(-1.42, pT - 0.03, pk0 - 0.03, g1 + 0.02, 0.04, 3), top - 0.03, top, M.counter, 0.008);
  T.doors(-1, Math.abs(pT), [[pk0 + 0.01, g1 - 0.01, SOLE + 0.11, top - 0.06, 'slot']]);
  fronts(K, P, 's', pk0, -1, [[-1.4, pT - 0.01, SOLE + 0.11, mix(SOLE + 0.11, top - 0.06, 0.5), C.wal, 'slot'], [-1.4, pT - 0.01, mix(SOLE + 0.11, top - 0.06, 0.5), top - 0.06, C.wal, 'slot']]);
  props(K, M, T, [-1.05, top, pk0 + 0.28], 'bowl');
  props(K, M, T, [-1.9, top, g1 - 0.25], 'bottles');
  T.settee(-1, g1 + 0.05, BOWN - 0.05, 1.5, [[(g1 + BOWN) / 2, P.stripes]]);

  // owner's suite: head to starboard, separate shower to port, wardrobes, island berth forward
  const h1 = BOWN + 1.35;
  T.partS(h1, 0.45, 9, SOLE2 - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, BOWN, h1, 0.45, [BOWN + 0.55, BOWN + 1.15], 0, [[0.48, BOWN + 0.55], 0.55, 180, 1]);
  T.partS(h1 - 0.15, -9, -0.45, SOLE2 - 0.02, C.lacquer, 1);
  T.partT(-0.45, BOWN, h1 - 0.15, SOLE2, C.lacquer, [[BOWN + 0.5, BOWN + 1.08, SOLE2 + 1.92]]);
  leaf(K, P, [-0.48, BOWN + 1.08], SOLE2 + 0.01, SOLE2 + 1.9, 0.56, 200, C.lacquer, -1);
  showerStall(K, M, C, L, T, -1, BOWN, h1 - 0.15, 0.45);
  ownerBerth(K, M, C, L, T, h1, 0.8);
}

/** Owner's suite forward of h1: wardrobes either side, island berth with an upholstered headboard, bedside shelves, lamps, curtains. */
function ownerBerth(K, M, C, L, T, h1, hw) {
  const { SOLE2, BFORE } = L, P = T.P, w0 = h1, w1 = h1 + 0.55;
  for (const sd of [-1, 1]) {
    const yT = Math.min(L.linTop(w0), L.linTop(w1)) - 0.02;
    T.hug(sd, w0 + 0.02, w1, 1.0, SOLE2, yT, C.wal, C.wal);
    T.doors(sd, 1.0, [[w0 + 0.03, w1 - 0.01, SOLE2 + 0.06, yT - 0.04, sd > 0 ? 'sideA' : 'side']]);
  }
  const b0 = w1 - 0.1, b1 = BFORE - 0.05;
  ownerFit(K, M, C, L, T, b0, b1, hw, { sideTop: 'oak', from: w1 + 0.15 });
  // curtains gathered at the ends of the hull ports
  curtains(K, C, L, T, w1 + 0.12);
  for (const s of [w1 + 0.2, (w1 + b1) / 2 + 0.3]) for (const t of [-0.55, 0.55]) T.lamp(t, s, L.ceilY(s, t));
}

// ---------------------------------------------------------------- Monohull 60: 3 cabins, 3 heads

function plan60(K, M, C, L, T) {
  const { S1, SOLE, SOLE2, BOWN, BFORE } = L, P = T.P;
  // aft: port en-suite head (entered from the port aft cabin), starboard day head off the lobby
  const hp1 = S1 + 1.5, hs1 = S1 + 1.35;
  T.partS(hp1, -9, -0.85, SOLE - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, -1, S1, hp1, 0.85, null, 0.75, null, L.aftDoor.port);
  T.partS(hs1, 0.85, 9, SOLE - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, S1, hs1, 0.85, [S1 + 0.15, S1 + 0.75], 0, [[0.89, S1 + 0.75], 0.55, 0, -1]);
  // curved chart table to starboard, forward of the day head
  const n0 = hs1 + 0.02, n1 = n0 + 0.85;
  chartTable(K, M, C, L, T, { sd: 1, s0: n0, s1: n1, tIn: 1.4, sb: hs1 + 0.016, face: 1, panel: [1.45, Math.min(2.05, T.lin(hs1, SOLE + 0.95) - 0.1)], chair: [1.15, n0 + 0.45], knee: 't' });
  // saloon: U dinette to port round the dining table; sofa and low table to starboard
  const d0 = hp1 + 0.05, d1 = L.G0 - 0.05;
  T.settee(-1, d0, d1, 1.55, [[d0 + 0.75, P.stripes], [mix(d0, d1, 0.5), P.knot, 0.38], [d1 - 0.75, P.waves]]);
  for (const [a, b] of [[d0, d0 + 0.5], [d1 - 0.5, d1]]) {
    K.box(-1.55, -0.72, a, b, SOLE, SOLE + 0.07, P.gap);
    K.box(-1.55, -0.72, a, b, SOLE + 0.07, SOLE + 0.36, C.wal);
    cushion(K, -1.53, -0.73, a + 0.01, b - 0.01, SOLE + 0.36, SOLE + 0.5, C.upholstery, P.welt, 0.04);
  }
  T.table(-1.45, -0.62, d0 + 0.6, d1 - 0.6, SOLE);
  props(K, M, T, [-1.03, SOLE + 0.735, (d0 + d1) / 2], 'bowl');
  // starboard sofa: an L, its return across the forward end towards the galley island (ocy60-int2), a low table in its corner
  T.settee(1, n1 + 0.1, L.G0 - 0.05, 1.5, [[n1 + 0.45, P.navy], [L.G0 - 0.9, P.stripes]]);
  const q0 = L.G0 - 0.6, q1 = L.G0 - 0.08, qt = 0.78;
  K.box(qt + 0.04, 1.5, q0 + 0.04, q1, SOLE, SOLE + 0.07, P.gap);
  K.box(qt + 0.04, 1.5, q0 + 0.035, q0 + 0.045, SOLE + 0.055, SOLE + 0.07, P.led);
  K.box(qt, 1.5, q0, q1, SOLE + 0.07, SOLE + 0.36, C.wal);
  cushion(K, qt + 0.01, 1.5, q0 + 0.01, q1 - 0.01, SOLE + 0.36, SOLE + 0.5, C.upholstery, P.welt, 0.04);
  cushion(K, qt + 0.01, 1.5, q1 - 0.17, q1 - 0.005, SOLE + 0.5, SOLE + 0.86, C.upholstery, P.welt, 0.05);
  K.box(qt - 0.06, qt, q0, q1, SOLE + 0.07, SOLE + 0.62, C.wal);   // oak arm at the inboard end
  T.table(0.62, 1.2, n1 + 0.5, q0 - 0.15, SOLE, 0.45);
  props(K, M, T, [1.0, SOLE + 0.465, n1 + 0.75], 'books');
  // full-beam galley: storage and refrigeration to port, cooking and washing up to starboard
  const g0 = L.G0, g1 = BOWN - 0.03, top = SOLE + 0.88;
  T.hug(-1, g0, g1, 1.3, SOLE + 0.08, top, M.counter, C.wal);
  galleyFront(K, M, C, T, -1, 1.3, SOLE, top, [['cup', g0 + 0.02, g0 + 0.7], ['drawers', g0 + 0.7, g0 + 1.05], ['cup', g0 + 1.05, g1 - 0.01]]);
  // tall stainless fridge-freezer at the after end to port, a wine cooler beside it (photos)
  const fT = -Math.min(1.85, L.hI(g0) - 0.02), fTop = L.roofIn(g0, fT) - 0.05;
  K.box(fT, -1.3, g0 + 0.02, g0 + 0.7, top, fTop, C.wal);
  fronts(K, P, 't', -1.3, 1, [[g0 + 0.04, g0 + 0.68, SOLE + 0.11, SOLE + 1.75, P.fridge, 'slot']]);
  K.faces(-1.3, -1.296, g0 + 0.04, g0 + 0.68, SOLE + 0.11, SOLE + 1.75, P.fridge, ['+t']);
  // the island across the galley's after end, joined to the starboard counter, its back to the saloon (photos)
  const iT = -0.2, i1 = g0 + 0.5;
  K.box(iT + 0.04, 1.25, g0 + 0.04, i1 - 0.04, SOLE, SOLE + 0.08, P.gap);
  K.box(iT + 0.04, 1.25, g0 + 0.035, g0 + 0.045, SOLE + 0.065, SOLE + 0.08, P.led);
  K.box(iT, 1.25, g0, i1, SOLE + 0.08, top - 0.03, C.wal);
  slab(K, rr(iT - 0.03, 1.25, g0 - 0.03, i1 + 0.02, 0.04, 3), top - 0.03, top, M.counter, 0.008);
  fronts(K, P, 's', i1, 1, T.row(iT + 0.02, 1.23, 3, SOLE + 0.11, top - 0.06, 'slot').map(([a, b, y0, y1, h]) => [a, b, y0, y1, C.wal, h]));
  props(K, M, T, [0.4, top, g0 + 0.25], 'bowl');
  // lockers on the forward bulkhead over the starboard counter, an open lit niche in the middle, a cream splashback (photos)
  const lk0 = 0.42, lk1 = Math.min(1.5, L.hI(BOWN) - 0.05), ly0 = SOLE + 1.42, ly1 = Math.min(SOLE + 1.85, L.roofIn(BOWN, lk1) - 0.03), lm0 = mix(lk0, lk1, 0.4), lm1 = mix(lk0, lk1, 0.68);
  K.box(lk0, lk1, BOWN - 0.34, BOWN - 0.016, ly0, ly1, C.wal);
  fronts(K, P, 's', BOWN - 0.34, -1, [[lk0 + 0.01, lm0, ly0 + 0.01, ly1 - 0.01, C.wal, 'slotB'], [lm1, lk1 - 0.01, ly0 + 0.01, ly1 - 0.01, C.wal, 'slotB']]);
  K.box(lm0 + 0.01, lm1 - 0.01, BOWN - 0.345, BOWN - 0.34, ly0 + 0.02, ly1 - 0.02, P.glow);
  K.faces(lk0, lk1, BOWN - 0.02, BOWN - 0.016, top, ly0, P.paper, ['aft']);
  galleyTop(K, M, T, -1, g0, g1, 1.3, top, { sink: null, hob: null });
  const uT = L.linTop(g0) - 0.02;
  T.hug(-1, g0 + 0.05, g1 - 0.05, 1.52, SOLE + 1.25, uT, C.wal, C.wal, { bottom: true });
  T.doors(-1, 1.52, T.row(g0 + 0.06, g1 - 0.06, 3, SOLE + 1.26, uT - 0.03, 'slotB'));
  K.box(-1.55, -1.53, g0 + 0.1, g1 - 0.1, SOLE + 1.245, SOLE + 1.25, P.led);
  T.hug(1, g0, g1, 1.25, SOLE + 0.08, top, M.counter, C.wal);
  galleyFront(K, M, C, T, 1, 1.25, SOLE, top, [['dish', g0 + 0.02, g0 + 0.55], ['oven', g0 + 0.55, g0 + 1.15], ['drawers', g0 + 1.15, g1 - 0.01]]);
  galleyTop(K, M, T, 1, g0, g1, 1.25, top, { sink: [g0 + 0.02 + 0.03, g0 + 0.55], hob: [g0 + 0.6, g0 + 1.12] });
  // hood over the hob, with a light under it
  K.rbox(1.42, 1.98, g0 + 0.58, g0 + 1.14, SOLE + 1.6, SOLE + 1.72, M.steel, 0.02);
  K.box(1.5, 1.9, g0 + 0.66, g0 + 1.06, SOLE + 1.595, SOLE + 1.6, P.led);
  props(K, M, T, [1.75, top, g1 - 0.2], 'bottles');
  for (const s of [g0 + 0.4, g1 - 0.4]) T.lamp(0, s, L.ceilY(s, 0));

  // owner's suite: head and shower to starboard at the entrance, wardrobe to port, berth forward
  const h1 = BOWN + 1.55;
  T.partS(h1, 0.5, 9, SOLE2 - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, BOWN, h1, 0.5, [BOWN + 0.15, BOWN + 0.75], 0.75, [[0.5, BOWN + 0.75], 0.56, 300, 1]);
  const wT = Math.min(L.linTop(BOWN), L.linTop(h1)) - 0.02;
  T.hug(-1, BOWN + 0.03, h1 - 0.25, 0.85, SOLE2, wT, C.wal, C.wal);
  T.doors(-1, 0.85, T.row(BOWN + 0.04, h1 - 0.26, 2, SOLE2 + 0.06, wT - 0.04, (i) => (i ? 'sideA' : 'side')));
  ownerBerthOnly(K, M, C, L, T, h1 + 0.1, 0.85);
}

/** The 60's berth: island berth, headboard, side shelves (no wardrobes either side: the wardrobe is aft to port). */
function ownerBerthOnly(K, M, C, L, T, b0, hw) {
  const { SOLE2, BFORE } = L, P = T.P, b1 = BFORE - 0.05;
  ownerFit(K, M, C, L, T, b0, b1, hw, { sideTop: 'fabric', from: b0 + 0.6 });
  // a dressing table to port aft of the berth, with a mirror over it, and a TV on the head's forward wall facing the bed
  const d0 = b0 - 0.32, d1 = b0 + 0.55, dt = 0.95, yd = SOLE2 + 0.74;
  T.hug(-1, d0, d1, dt, yd - 0.03, yd, C.wal, C.wal, { bottom: true });
  T.hug(-1, d0, d0 + 0.42, dt, SOLE2, yd - 0.03, C.wal, C.wal);
  T.doors(-1, dt, [0, 1, 2].map((k) => [d0 + 0.01, d0 + 0.41, mix(SOLE2 + 0.08, yd - 0.06, k / 3), mix(SOLE2 + 0.08, yd - 0.06, (k + 1) / 3), 'slot']));
  const mt = -Math.min(1.5, T.lin(d1, yd + 0.6) - 0.06);
  K.quad([[mt, yd + 0.2, d1 - 0.05], [-dt - 0.05, yd + 0.2, d1 - 0.05], [-dt - 0.05, yd + 0.75, d1 - 0.05], [mt, yd + 0.75, d1 - 0.05]], C.mirror, { face: [0, 0, 1] });
  const h1 = b0 - 0.1;
  K.box(0.7, 1.45, h1 + 0.01, h1 + 0.045, SOLE2 + 1.05, SOLE2 + 1.48, P.bezel);
  K.faces(0.72, 1.43, h1 + 0.045, h1 + 0.05, SOLE2 + 1.07, SOLE2 + 1.46, P.screen, ['fwd']);
  curtains(K, C, L, T, b0 + 0.12);
  for (const s of [b0 + 0.3, (b0 + b1) / 2 + 0.3]) for (const t of [-0.55, 0.55]) T.lamp(t, s, L.ceilY(s, t));
}

/**
 * The owner's berth as photographed on both boats: an oak plinth with drawers in its foot and an LED under it, a low
 * upholstered headboard across the forward bulkhead with reading lights, oak bedside tables, and along the hull either
 * side a low oak bench (the 60: upholstered, a sofa along the starboard side), an LED cove round the deckhead.
 */
function ownerFit(K, M, C, L, T, b0, b1, hw, { sideTop, from }) {
  const { SOLE2, BFORE } = L, P = T.P, y0 = SOLE2 + 0.42, y1 = SOLE2 + 0.6;
  T.bed(b0, b1, hw, y0, y1, 'fwd', { base: C.wal, accent: [P.navy, P.knot, P.navy] });
  fronts(K, P, 's', b0, -1, [[-hw + 0.06, -0.01, SOLE2 + 0.1, y0 - 0.04, C.wal, 'slot'], [0.01, hw - 0.06, SOLE2 + 0.1, y0 - 0.04, C.wal, 'slot']]);
  const ht = Math.min(hw + 0.25, T.lin(BFORE, y1 + 0.1) - 0.03);
  K.rbox(-ht, ht, BFORE - 0.07, BFORE, y1 - 0.05, y1 + 0.42, P.headboard, 0.04);
  K.box(-ht, ht, BFORE - 0.03, BFORE - 0.002, y1 + 0.44, y1 + 0.46, P.led);
  for (const sd of [-1, 1]) {
    // bench along the hull from the wardrobes forward while there is room beside the berth, its top oak or upholstered
    const tb = hw + 0.08, yb = SOLE2 + 0.42;
    let bs1 = from; while (bs1 < b1 - 0.2 && L.lin(bs1 + 0.1, yb) - 0.045 - tb > 0.22) bs1 += 0.1;
    if (bs1 - from > 0.4) {
      T.hug(sd, from, bs1, tb, SOLE2, yb, sideTop === 'oak' ? C.wal : C.upholstery, C.wal);
      if (sideTop !== 'oak') T.hug(sd, from + 0.02, bs1 - 0.02, tb + 0.02, yb, yb + 0.08, C.upholstery, C.upholstery);
    }
    // forward of it, where the hull closes in over the berth's head, an oak bedside shelf with a drawer, a book on it
    const n0 = Math.max(bs1, b1 - 1.0), yn = SOLE2 + 0.78, tn = Math.max(0.45, T.linMin(n0, b1, yn) - 0.26);
    if (b1 - n0 > 0.3) {
      T.hug(sd, n0, b1, tn, yn - 0.16, yn, C.wal, C.wal, { bottom: true, under: C.wal });
      T.doors(sd, tn, [[n0 + 0.02, b1 - 0.02, yn - 0.14, yn - 0.02, 'slot']]);
      K.box(sd * (tn + 0.03), sd * (tn + 0.05), n0 + 0.03, b1 - 0.03, yn - 0.165, yn - 0.16, P.led);
      props(K, M, T, [sd * (tn + 0.13), yn, n0 + 0.2], 'books');
    }
    readingLamp(K, P, [sd * Math.min(ht - 0.1, 0.95), y1 + 0.5, BFORE - 0.08], [0, -1], 0.15);
    // LED cove along the top of the hull side
    const cs = range(from, BFORE - 0.05, 0.25);
    K.band(cs.map((q) => [sd * (T.lin(q, L.linTop(q) - 0.03) - 0.02), L.linTop(q) - 0.03, q]), cs.map((q) => [sd * (T.lin(q, L.linTop(q) - 0.05) - 0.02), L.linTop(q) - 0.05, q]), P.led, { face: [-sd, 0, 0] });
  }
}

/** Curtains gathered at the ends of the owner's hull ports, forward of `from`. */
function curtains(K, C, L, T, from) {
  for (const [a, b, wy0, wy1] of L.hullWin) if (b > from && a < L.BFORE) for (const sd of [-1, 1]) for (const s of [Math.max(a, from) - 0.02, b + 0.1]) if (s < L.BFORE - 0.12) drape(K, C.curtain, sd * (T.lin(s, wy1) - 0.08), s, wy0 - 0.12, wy1 + 0.1, 0.18, 0, 10);
}

/** Separate shower stall (the 54's owner's suite): raised tray, teak seat (YACHTING WORLD), rain head, hand shower. */
function showerStall(K, M, C, L, T, sd, s0, s1, tIn) {
  const y = L.SOLE2, ss = range(s0 + 0.01, s1 - 0.01, 0.2);
  K.band(ss.map((s) => [sd * (tIn + 0.02), y + 0.004, s]), ss.map((s) => [sd * (T.lin(s, y) - 0.005), y + 0.004, s]), M.wet, { face: [0, 1, 0] });
  ldisc(K, [sd * (tIn + 0.45), y + 0.006, (s0 + s1) / 2], 0.04, 0.003, M.steel, undefined, 10);
  T.hug(sd, s0 + 0.05, s0 + 0.45, 1.25, y, y + 0.42, M.wet, M.wet);
  T.hug(sd, s0 + 0.06, s0 + 0.44, 1.23, y + 0.42, y + 0.45, M.teak, M.teak);
  showerFit(K, M, L, T, sd, tIn + 0.4, (s0 + s1) / 2, s1, y);
  T.lamp(sd * (tIn + 0.4), s0 + 0.3, L.ceilY(s0 + 0.3, sd * (tIn + 0.4)));
}
