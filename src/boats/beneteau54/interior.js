// Interior: hull liner, soles, deckheads, bulkheads and partitions, companionway, aft cabins,
// heads, saloon, galley, navigation station and the owner's cabin forward.
// Every piece is cut to the liner (L.lin, L.section), so nothing reaches the outer skin.
//
// L.plan picks the arrangement: '54' (galley to port, nav and shared head to starboard) or
// '60' (full-beam galley forward of the saloon, port en-suite and starboard day head aft).

import { clipRect, range, uniq, mix } from './shape.js';
import { plate, sheet, turned, disc } from './util.js';

const W = 0.03;   // partition thickness

function tools(K, M, C, L) {
  const lin = L.lin;
  const soleAt = (s) => (s < L.BOWN ? L.SOLE : L.SOLE2);
  /** Smallest liner half-breadth over s0..s1 at height y. */
  const linMin = (s0, s1, y) => Math.min(...range(s0, s1, 0.1).map((s) => lin(s, y)));

  /**
   * Furniture block standing against the hull: top and front faces, ends cut to the liner.
   * sd = side, tIn = |t| of its front, y0..y1 its height.
   */
  const hug = (sd, s0, s1, tIn, y0, y1, top, front, o = {}) => {
    const ss = range(s0, s1, 0.15), out = (s, y) => lin(s, y) - 0.004, tf = (s) => Math.min(tIn, out(s, y1) - 0.02, out(s, y0) - 0.02);
    K.band(ss.map((s) => [sd * tf(s), y1, s]), ss.map((s) => [sd * out(s, y1), y1, s]), top, { face: [0, 1, 0], walk: o.walk });
    K.band(ss.map((s) => [sd * tf(s), y0, s]), ss.map((s) => [sd * tf(s), y1, s]), front, { face: [-sd, 0, 0] });
    if (o.bottom) K.band(ss.map((s) => [sd * tf(s), y0, s]), ss.map((s) => [sd * out(s, y0), y0, s]), front, { face: [0, -1, 0] });
    for (const [s, dir] of [[s0, -1], [s1, 1]]) {
      const ys = range(y0, y1, Math.max(0.05, (y1 - y0) / 6));
      sheet(K, s, [[sd * tf(s), y0], ...ys.map((y) => [sd * out(s, y), y]), [sd * tf(s), y1]], front, dir);
    }
  };

  /** Transverse partition at s across t0..t1 (signed, t0 < t1) from y0 up to the deckhead. door = [t0, t1, top]. */
  const partS = (s, t0, t1, y0, mat, dir, door) => {
    const sec = L.section(s, y0);
    const pieces = door ? [[t0, door[0], y0, 9], [door[1], t1, y0, 9], [door[0], door[1], door[2], 9]] : [[t0, t1, y0, 9]];
    for (const [a, b, c, d] of pieces) { if (b - a < 0.005) continue; const p = clipRect(sec, a, b, c, d); if (p.length >= 3) sheet(K, s, p, mat, dir); }
  };

  /** Fore-and-aft partition at t from s0 to s1, from y0 up to the deckhead. doors = [[s0, s1, top], ...]. */
  const partT = (t, s0, s1, y0, mat, doors = []) => {
    const cuts = [s0, ...doors.flatMap((d) => [d[0], d[1]]), s1], segs = [];
    for (let i = 0; i < cuts.length - 1; i++) segs.push([cuts[i], cuts[i + 1], i % 2 ? doors[(i - 1) / 2][2] : y0]);
    for (const [a, b, yb] of segs) {
      if (b - a < 0.01) continue;
      const ss = uniq([...range(a, b, 0.2), ...[L.TR0 - 0.001, L.TR0 + 0.001].filter((s) => s > a && s < b)]);
      const top = ss.map((s) => [s, Math.min(L.ceilY(s, t - W), L.ceilY(s, t + W)) - 0.004]);
      plate(K, [[a, yb], [b, yb], ...top.slice().reverse()], t - W / 2, t + W / 2, mat);
    }
  };

  /** Seat: base, cushion, back cushion against the hull. */
  const settee = (sd, s0, s1, tIn, y = soleAt(s0)) => {
    hug(sd, s0, s1, tIn, y, y + 0.36, C.wal, C.wal);
    hug(sd, s0 + 0.01, s1 - 0.01, tIn + 0.02, y + 0.36, y + 0.48, M.fabric, M.fabric);
    const tb = linMin(s0, s1, y + 0.95) - 0.13;
    if (tb > tIn + 0.25) hug(sd, s0 + 0.02, s1 - 0.02, tb, y + 0.48, y + 0.92, M.fabricDark, M.fabricDark);
  };
  /** Box seat or arm across the hull: t0..t1 by s0..s1. */
  const seatBox = (t0, t1, s0, s1, y) => { K.box(t0, t1, s0, s1, y, y + 0.36, C.wal); K.rbox(t0 + 0.01, t1 - 0.01, s0 + 0.01, s1 - 0.01, y + 0.36, y + 0.48, M.fabric, 0.03); };
  const table = (t0, t1, s0, s1, y, h = 0.72) => {
    K.rbox(t0, t1, s0, s1, y + h - 0.035, y + h, C.wal, 0.012);
    const tm = (t0 + t1) / 2, sm = (s0 + s1) / 2;
    K.rod([tm, y, sm], [tm, y + h - 0.035, sm], 0.045, M.steel, { seg: 12 });
    disc(K, tm, y, sm, 0.22, 0.015, M.steel, 20);
  };
  /** Mattress lying between s0 and s1, half-width w, cut to the liner; head pillows at the end hd ('aft' | 'fwd'). */
  const bed = (s0, s1, w, y0, y1, hd, tOff = 0) => {
    const ss = range(s0, s1, 0.15), hi = (s, y) => Math.min(tOff + w, lin(s, y) - 0.03), lo = (s, y) => Math.max(tOff - w, -(lin(s, y) - 0.03));
    const P = (y, d) => [...ss.map((s) => [hi(s, y) - d, s]), ...ss.slice().reverse().map((s) => [lo(s, y) + d, s])];
    K.prism(P(soleAt(s0) + 0.01, 0.01), soleAt(s0), y0, C.wal);   // the base is cut to the hull at its foot
    K.prism(P(y0, 0.02), y0, y1, M.linen);
    const sp = hd === 'fwd' ? s1 - 0.28 : s0 + 0.08, a = lo(sp, y0) + 0.08, b = hi(sp, y0) - 0.08, m = (a + b) / 2;
    for (const [p, q] of [[a, m - 0.03], [m + 0.03, b]]) if (q - p > 0.15) K.rbox(p, q, sp, sp + 0.2, y1, y1 + 0.14, M.linen, 0.05);
    const tp = hd === 'fwd' ? [s0 + 0.1, s0 + 0.7] : [s1 - 0.7, s1 - 0.1];
    K.prism(P(y1, 0.0).map(([t, s]) => [t, Math.max(tp[0], Math.min(tp[1], s))]), y1, y1 + 0.03, M.throw);
  };
  const lamp = (t, s, y) => { disc(K, t, y - 0.012, s, 0.06, 0.012, M.lamp, 14); };
  return { lin, soleAt, linMin, hug, partS, partT, settee, seatBox, table, bed, lamp };
}

export function buildInterior(K, M, C, L) {
  const T = tools(K, M, C, L);
  shell(K, M, C, L, T);
  companionway(K, M, C, L, T);
  for (const sd of [-1, 1]) aftCabin(K, M, C, L, T, sd);
  if (L.plan === '54') plan54(K, M, C, L, T); else plan60(K, M, C, L, T);
}

// ---------------------------------------------------------------- liner, soles, deckheads, main bulkheads

function shell(K, M, C, L, T) {
  const { AFT, TR0, TRF, BOWN, BFORE, SOLE, SOLE2, CP } = L;
  const winYs = uniq(L.hullWin.flatMap((w) => [w[2], w[3]]));
  const inWin = (s, y) => L.hullWin.some(([s0, s1, y0, y1]) => s > s0 && s < s1 && y > y0 && y < y1);

  for (const [a, b, y] of [[AFT, BOWN, SOLE], [BOWN, BFORE, SOLE2]]) {
    const ss = range(a, b, 0.2);
    K.band(ss.map((s) => [-T.lin(s, y), y, s]), ss.map((s) => [T.lin(s, y), y, s]), C.floor, { face: [0, 1, 0], walk: true });
  }
  // riser where the owner's cabin sole steps up
  const r0 = T.lin(BOWN, SOLE), r1 = T.lin(BOWN, SOLE2);
  sheet(K, BOWN - 0.002, [[-r0, SOLE], [r0, SOLE], [r1, SOLE2], [-r1, SOLE2]], C.wal, -1);

  // hull liner, open where the hull windows are
  for (const sd of [-1, 1]) for (const [a, b] of [[AFT, TR0], [TR0, BFORE]]) {
    const ss = uniq([...range(a, b, 0.2), ...L.hullWin.flatMap((w) => [w[0], w[1]]).filter((s) => s > a && s < b)]);
    const rows = (s) => {
      const y0 = T.soleAt(s) - 0.03, yT = L.linTop(s), wy = winYs.filter((y) => y > y0 + 0.1 && y < yT - 0.05);
      const lo = wy.length ? wy[0] : yT, hi = wy.length ? wy[wy.length - 1] : yT;
      return [...[0, 0.15, 0.35, 0.6, 0.8].map((f) => mix(y0, lo, f)), ...wy, ...[0.5, 1].map((f) => mix(hi, yT, f))];
    };
    const n = Math.max(...ss.map((s) => rows(s).length));
    const Y = ss.map((s) => { const r = rows(s); while (r.length < n) r.push(r[r.length - 1]); return r; });
    const P = ss.map((s, i) => Y[i].map((y) => [sd * T.lin(s, y), y, s]));
    gridRows(K, P, M.liner, -sd, (i, j) => !inWin((ss[i] + ss[i + 1]) / 2, (Y[i][j] + Y[i][j + 1]) / 2));
  }
  // window reveals between the skin and the liner
  for (const [s0, s1, y0, y1] of L.hullWin) for (const sd of [-1, 1]) {
    const ss = range(s0, s1, 0.25);
    K.band(ss.map((s) => [sd * T.lin(s, y0), y0, s]), ss.map((s) => [sd * L.hb(s, y0), y0, s]), M.liner, { face: [0, 1, 0] });
    K.band(ss.map((s) => [sd * T.lin(s, y1), y1, s]), ss.map((s) => [sd * L.hb(s, y1), y1, s]), M.liner, { face: [0, -1, 0] });
    for (const [s, d] of [[s0, 1], [s1, -1]]) K.quad([[sd * T.lin(s, y0), y0, s], [sd * L.hb(s, y0), y0, s], [sd * L.hb(s, y1), y1, s], [sd * T.lin(s, y1), y1, s]], M.liner, { face: [0, 0, -d] });
  }

  // deckheads: under the cockpit, under the side decks, under the foredeck
  const ya = CP - 0.06, sa = range(AFT, TR0, 0.25);
  K.band(sa.map((s) => [-T.lin(s, ya), ya, s]), sa.map((s) => [T.lin(s, ya), ya, s]), M.liner, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) {
    const sb = range(TR0, TRF, 0.25);
    K.band(sb.map((s) => [sd * L.hI(s), L.deckU(s, L.hI(s)), s]), sb.map((s) => [sd * T.lin(s, L.linTop(s)), L.linTop(s), s]), M.liner, { face: [0, -1, 0] });
  }
  const sf = range(TRF, BFORE, 0.2), fs = [-1, -0.7, -0.4, -0.15, 0, 0.15, 0.4, 0.7, 1];
  gridRows(K, sf.map((s) => fs.map((f) => { const t = f * T.lin(s, L.linTop(s)); return [t, L.deckU(s, t), s]; })), M.liner, null, null, [0, -1, 0]);
  // step up from the foredeck's underside to the coachroof's at TRF
  const ft = range(-L.hI(TRF), L.hI(TRF), 0.2);
  sheet(K, TRF, [...ft.map((t) => [t, L.deckU(TRF, t)]), ...ft.slice().reverse().map((t) => [t, L.roofIn(TRF, t)])], M.liner, -1);

  // inside of the coachroof's aft face, above the cockpit sole, either side of the companionway
  const sec = L.section(TR0 + 0.002, CP - 0.06);
  for (const [a, b] of [[L.hatchHalf, 9], [-9, -L.hatchHalf]]) sheet(K, TR0 + 0.002, clipRect(sec, a, b, CP - 0.06, 9), M.liner, 1);
  // aft wall (tender garage beyond), forward bulkhead (sail locker beyond), owner's bulkhead with its door
  sheet(K, AFT, L.section(AFT, SOLE - 0.03), M.liner, 1);
  sheet(K, BFORE, L.section(BFORE, SOLE2 - 0.03), C.wal, -1);
  T.partS(BOWN, -9, 9, SOLE - 0.03, C.wal2, -1, [-0.34, 0.34, SOLE2 + 1.92]);

  // deckhead lights
  for (let s = TR0 + 1.6; s < TRF - 0.3; s += 1.1) for (const t of [-0.75, 0.75]) T.lamp(t, s, L.roofIn(s, t));
  for (let s = TRF + 0.5; s < BFORE - 0.3; s += 1.1) T.lamp(0, s, L.deckU(s, 0));
  for (const sd of [-1, 1]) T.lamp(sd * 1.3, TR0 - 0.8, CP - 0.06);
}

/** Grid from rows of [t, y, s] points; faceT = -1 / +1 for inward / outward-facing in t, or a face vector. */
function gridRows(K, P, mat, faceT, only, face) {
  const pts = P, f = face || [faceT, 0, 0];
  // rows of s, columns of height: band each pair of columns so the winding follows f
  for (let j = 0; j < pts[0].length - 1; j++) {
    const a = pts.map((r) => r[j]), b = pts.map((r) => r[j + 1]);
    if (!only) { K.band(a, b, mat, { face: f }); continue; }
    // split into runs of cells that are kept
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
  const { TR0, CP, SOLE, S1 } = L, n = L.steps, d = L.hatchLen / n, r = (CP - SOLE) / (n + 1), w = L.hatchHalf - 0.03;
  for (let k = 1; k <= n; k++) {
    const y = CP - r * k, s0 = TR0 + (k - 1) * d;
    K.box(-w, w, s0, s0 + d + 0.02, SOLE, y - 0.03, C.wal);
    K.box(-w, w, s0, s0 + d + 0.03, y - 0.03, y, M.teak, { walk: true });
  }
  // handrails each side, and the walls of the lobby with the doors to the aft cabins
  for (const sd of [-1, 1]) {
    T.partT(sd * L.lobby, L.AFT, S1, SOLE, C.lacquer, [[S1 - 0.68, S1 - 0.06, SOLE + 1.92]]);
    const t = sd * (L.lobby - 0.06);
    K.rod([t, CP + 0.75, TR0 + 0.05], [t, SOLE + 1.0, TR0 + L.hatchLen + 0.1], 0.016, M.steel, { seg: 8 });
  }
  // engine box face under the stairs, either side of them
  K.quad([[-L.lobby, SOLE, TR0 - 0.002], [L.lobby, SOLE, TR0 - 0.002], [L.lobby, CP - 0.06, TR0 - 0.002], [-L.lobby, CP - 0.06, TR0 - 0.002]], C.wal, { face: [0, 0, 1] });
}

// ---------------------------------------------------------------- aft cabins, under the cockpit

function aftCabin(K, M, C, L, T, sd) {
  const { TR0, AFT, SOLE, CP, S1 } = L, s0 = TR0 - 2.05;
  // double berth running fore and aft under the cockpit sole, head forward
  const tm = sd * (L.lobby + 0.05 + 0.7);
  K.box(sd * (L.lobby + 0.02), sd * Math.min(T.linMin(s0, TR0, SOLE) - 0.02, 2.2), s0, TR0, SOLE, SOLE + 0.3, C.wal);
  T.bed(s0 + 0.02, TR0 - 0.02, 0.72, SOLE + 0.3, SOLE + 0.47, 'fwd', tm);
  // lockers aft of the berth, up to the cockpit's underside
  T.hug(sd, AFT, s0, L.lobby + 0.02, SOLE, CP - 0.07, C.wal, C.wal);
  // hanging locker outboard at the forward end
  T.hug(sd, TR0 + 0.05, TR0 + 0.65, 1.55, SOLE, Math.min(L.linTop(TR0 + 0.05), L.linTop(TR0 + 0.65)) - 0.02, C.wal, C.wal);
  // forward wall, with the door to the en-suite head where there is one
  const door = L.aftDoor?.[sd > 0 ? 'stb' : 'port'];
  T.partS(S1, sd > 0 ? L.lobby : -9, sd > 0 ? 9 : -L.lobby, SOLE - 0.02, C.lacquer, sd > 0 ? -1 : -1, door ? [Math.min(sd * door[0], sd * door[1]), Math.max(sd * door[0], sd * door[1]), SOLE + 1.92] : null);
}

// ---------------------------------------------------------------- a head compartment

/** Head between s0 and s1 from |t| = tIn to the hull. doorT: door in its inboard wall [s0, s1], or null. shower: separate stall at the forward end. */
function head(K, M, C, L, T, sd, s0, s1, tIn, doorT, shower) {
  const y = T.soleAt(s0 + 0.01);
  if (doorT !== undefined) T.partT(sd * tIn, s0, s1, y, C.lacquer, doorT ? [[doorT[0], doorT[1], y + 1.92]] : []);
  // wet floor over the sole
  const ss = range(s0 + 0.01, s1 - 0.01, 0.2);
  K.band(ss.map((s) => [sd * (tIn + 0.02), y + 0.004, s]), ss.map((s) => [sd * (T.lin(s, y) - 0.005), y + 0.004, s]), M.wet, { face: [0, 1, 0] });
  // vanity along the hull with a basin, and a mirror over it
  const v0 = s0 + 0.05, v1 = Math.min(s1 - 0.05, s0 + 0.85), tv = Math.max(tIn + 0.3, T.linMin(v0, v1, y + 0.85) - 0.5);
  T.hug(sd, v0, v1, tv, y, y + 0.85, M.counter, C.wal);
  const bm = (v0 + v1) / 2, bt = sd * (tv + 0.22);
  turned(K, [bt, y + 0.85, bm], [[0.17, 0], [0.18, 0.07], [0.001, 0.07]], M.ceramic, { seg: 20 });
  disc(K, bt, y + 0.922, bm, 0.15, 0.002, M.wet, 18);
  K.rod([sd * (tv + 0.42), y + 0.86, bm], [sd * (tv + 0.42), y + 1.05, bm], 0.012, M.steel, { seg: 8 });
  const ym = y + 1.0, tmw = T.lin(v0 + 0.3, ym + 0.4) - 0.04;
  K.quad([[sd * (tIn + 0.08), ym, s0 + 0.012], [sd * Math.max(tIn + 0.2, tmw), ym, s0 + 0.012], [sd * Math.max(tIn + 0.2, tmw), ym + 0.5, s0 + 0.012], [sd * (tIn + 0.08), ym + 0.5, s0 + 0.012]], M.mirror, { face: [0, 0, -1] });
  // toilet
  const ts = shower ? s1 - shower - 0.4 : s1 - 0.38, tt = sd * (tIn + Math.min(0.45, (T.lin(ts, y + 0.4) - tIn) / 2));
  turned(K, [tt, y, ts], [[0.13, 0], [0.18, 0.3], [0.19, 0.4], [0.001, 0.4]], M.ceramic, { seg: 18 });
  K.box(tt - 0.17, tt + 0.17, ts + 0.12, ts + 0.3, y, y + 0.72, M.ceramic);
  // shower stall with a glass door
  if (shower) {
    const a = s1 - shower;
    K.quad([[sd * (tIn + 0.04), y + 0.03, a], [sd * (T.lin(a, y + 0.03) - 0.01), y + 0.03, a], [sd * (T.lin(a, y + 1.9) - 0.01), y + 1.9, a], [sd * (tIn + 0.04), y + 1.9, a]], M.showerGlass, { face: [0, 0, -1] });
    K.rod([sd * (tIn + 0.3), y + 1.85, a + shower / 2], [sd * (tIn + 0.3), y + 1.95, a + shower / 2], 0.03, M.steel, { seg: 10 });
  }
}

// ---------------------------------------------------------------- Oceanis Yacht 54: 3 cabins, 2 heads

function plan54(K, M, C, L, T) {
  const { S1, SOLE, SOLE2, BOWN, BFORE } = L;
  // starboard: the shared head, then the chart table, then an L settee round the saloon table
  T.partS(S1 + 1.3, 0.75, 9, SOLE - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, S1, S1 + 1.3, 0.75, [S1 + 0.12, S1 + 0.72], 0);
  const n0 = S1 + 1.32, n1 = n0 + 0.8;
  T.hug(1, n0, n1, 1.45, SOLE, SOLE + 0.74, C.wal, C.wal);
  K.quad([[1.0, SOLE + 1.0, n0 + 0.004], [1.5, SOLE + 1.0, n0 + 0.004], [1.5, SOLE + 1.32, n0 + 0.004], [1.0, SOLE + 1.32, n0 + 0.004]], M.black, { face: [0, 0, -1], screen: 'data' });
  K.rbox(0.95, 1.35, n0 + 0.2, n0 + 0.6, SOLE, SOLE + 0.46, M.fabricDark, 0.06);
  T.settee(1, n1, BOWN - 0.05, 1.5);
  T.seatBox(0.55, 1.5, n1, n1 + 0.5, SOLE);
  T.table(0.5, 1.3, n1 + 0.6, BOWN - 0.15, SOLE);
  // port: the long galley along the hull, then a sofa
  const g0 = S1 + 0.02, g1 = S1 + 2.25;
  T.hug(-1, g0, g1, 1.42, SOLE, SOLE + 0.88, M.counter, C.wal);
  galleyTop(K, M, -1, g0, g1, 1.42, SOLE + 0.88);
  K.quad([[-1.425, SOLE + 0.15, g0 + 1.25], [-1.425, SOLE + 0.15, g0 + 1.85], [-1.425, SOLE + 0.75, g0 + 1.85], [-1.425, SOLE + 0.75, g0 + 1.25]], M.appliance, { face: [1, 0, 0] });   // fridge drawers
  K.quad([[-1.425, SOLE + 0.12, g0 + 0.55], [-1.425, SOLE + 0.12, g0 + 1.15], [-1.425, SOLE + 0.62, g0 + 1.15], [-1.425, SOLE + 0.62, g0 + 0.55]], M.appliance, { face: [1, 0, 0] });   // oven
  T.settee(-1, g1 + 0.05, BOWN - 0.05, 1.5);

  // owner's suite: head to starboard, separate shower to port, island berth forward
  const h1 = BOWN + 1.35;
  T.partS(h1, 0.45, 9, SOLE2 - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, BOWN, h1, 0.45, [BOWN + 0.55, BOWN + 1.15], 0);
  T.partS(h1 - 0.15, -9, -0.45, SOLE2 - 0.02, C.lacquer, 1);
  T.partT(-0.45, BOWN, h1 - 0.15, SOLE2, C.lacquer, [[BOWN + 0.5, BOWN + 1.08, SOLE2 + 1.92]]);
  showerStall(K, M, L, T, -1, BOWN, h1 - 0.15, 0.45);
  const w0 = h1, w1 = h1 + 0.55;
  for (const sd of [-1, 1]) T.hug(sd, w0 + 0.02, w1, 1.0, SOLE2, Math.min(L.linTop(w0), L.linTop(w1)) - 0.02, C.wal, C.wal);
  T.bed(w1 - 0.1, BFORE - 0.05, 0.8, SOLE2 + 0.38, SOLE2 + 0.58, 'fwd');
  for (const sd of [-1, 1]) T.hug(sd, w1 + 0.15, BFORE - 0.05, 0.98, SOLE2 + 0.58, SOLE2 + 0.8, C.wal, C.wal);
}

// ---------------------------------------------------------------- Oceanis Yacht 60: 3 cabins, 3 heads

function plan60(K, M, C, L, T) {
  const { S1, SOLE, SOLE2, BOWN, BFORE } = L;
  // aft: port en-suite head (entered from the port aft cabin), starboard day head off the lobby
  const hp1 = S1 + 1.5, hs1 = S1 + 1.35;
  T.partS(hp1, -9, -0.85, SOLE - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, -1, S1, hp1, 0.85, null, 0.75);
  T.partS(hs1, 0.85, 9, SOLE - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, S1, hs1, 0.85, [S1 + 0.15, S1 + 0.75], 0);
  // curved chart table to starboard, forward of the day head
  const n0 = hs1 + 0.02, n1 = n0 + 0.85;
  T.hug(1, n0, n1, 1.4, SOLE, SOLE + 0.76, C.wal, C.wal);
  K.quad([[1.05, SOLE + 1.02, n0 + 0.004], [1.6, SOLE + 1.02, n0 + 0.004], [1.6, SOLE + 1.36, n0 + 0.004], [1.05, SOLE + 1.36, n0 + 0.004]], M.black, { face: [0, 0, -1], screen: 'data' });
  K.rbox(0.95, 1.35, n0 + 0.22, n0 + 0.62, SOLE, SOLE + 0.46, M.fabricDark, 0.06);
  // saloon: U dinette to port round the dining table; sofa and low table to starboard
  const d0 = hp1 + 0.05, d1 = L.G0 - 0.05;
  T.settee(-1, d0, d1, 1.55);
  T.seatBox(-1.55, -0.72, d0, d0 + 0.5, SOLE);
  T.seatBox(-1.55, -0.72, d1 - 0.5, d1, SOLE);
  T.table(-1.45, -0.62, d0 + 0.6, d1 - 0.6, SOLE);
  T.settee(1, n1 + 0.1, L.G0 - 0.05, 1.5);
  T.table(0.72, 1.3, n1 + 0.5, L.G0 - 0.45, SOLE, 0.45);
  // full-beam galley: storage and refrigeration to port, cooking and washing up to starboard
  const g0 = L.G0, g1 = BOWN - 0.03;
  T.hug(-1, g0, g1, 1.3, SOLE, SOLE + 0.88, M.counter, C.wal);
  T.hug(-1, g0 + 0.05, g1 - 0.05, 1.52, SOLE + 1.25, L.linTop(g0) - 0.02, C.wal, C.wal, { bottom: true });
  K.quad([[-1.305, SOLE + 0.1, g0 + 0.15], [-1.305, SOLE + 0.1, g0 + 0.75], [-1.305, SOLE + 0.82, g0 + 0.75], [-1.305, SOLE + 0.82, g0 + 0.15]], M.appliance, { face: [1, 0, 0] });
  T.hug(1, g0, g1, 1.25, SOLE, SOLE + 0.88, M.counter, C.wal);
  galleyTop(K, M, 1, g0, g1, 1.25, SOLE + 0.88);
  K.quad([[1.255, SOLE + 0.12, g0 + 0.55], [1.255, SOLE + 0.12, g0 + 1.15], [1.255, SOLE + 0.62, g0 + 1.15], [1.255, SOLE + 0.62, g0 + 0.55]], M.appliance, { face: [-1, 0, 0] });
  K.box(1.45, 1.95, g0 + 0.6, g0 + 1.1, SOLE + 1.6, SOLE + 1.7, M.steel);   // hood over the hob

  // owner's suite: head and shower to starboard at the entrance, wardrobe to port, berth forward
  const h1 = BOWN + 1.55;
  T.partS(h1, 0.5, 9, SOLE2 - 0.02, C.lacquer, 1);
  head(K, M, C, L, T, 1, BOWN, h1, 0.5, [BOWN + 0.15, BOWN + 0.75], 0.75);
  T.hug(-1, BOWN + 0.03, h1 - 0.25, 0.85, SOLE2, Math.min(L.linTop(BOWN), L.linTop(h1)) - 0.02, C.wal, C.wal);
  T.bed(h1 + 0.1, BFORE - 0.05, 0.85, SOLE2 + 0.38, SOLE2 + 0.58, 'fwd');
  for (const sd of [-1, 1]) T.hug(sd, h1 + 0.2, BFORE - 0.05, 1.02, SOLE2 + 0.58, SOLE2 + 0.8, C.wal, C.wal);
}

/** Separate shower stall (the 54's owner's suite): glass front, tray. */
function showerStall(K, M, L, T, sd, s0, s1, tIn) {
  const y = L.SOLE2, ss = range(s0 + 0.01, s1 - 0.01, 0.2);
  K.band(ss.map((s) => [sd * (tIn + 0.02), y + 0.004, s]), ss.map((s) => [sd * (T.lin(s, y) - 0.005), y + 0.004, s]), M.wet, { face: [0, 1, 0] });
  const tm = sd * (tIn + 0.45);
  K.rod([tm, y + 1.85, (s0 + s1) / 2], [tm, y + 1.95, (s0 + s1) / 2], 0.035, M.steel, { seg: 10 });
  T.hug(sd, s0 + 0.05, s0 + 0.45, 1.25, y, y + 0.45, M.wet, M.wet);
}

/** Sink, hob and a bowl on a galley counter top at height y. */
function galleyTop(K, M, sd, s0, s1, tIn, y) {
  const t = (d) => sd * (tIn + d);
  K.quad([[t(0.08), y + 0.003, s0 + 0.15], [t(0.45), y + 0.003, s0 + 0.15], [t(0.45), y + 0.003, s0 + 0.55], [t(0.08), y + 0.003, s0 + 0.55]], M.steel, { face: [0, 1, 0] });
  K.quad([[t(0.12), y + 0.005, s0 + 0.19], [t(0.41), y + 0.005, s0 + 0.19], [t(0.41), y + 0.005, s0 + 0.51], [t(0.12), y + 0.005, s0 + 0.51]], M.black, { face: [0, 1, 0] });
  turned(K, [t(0.5), y, s0 + 0.35], [[0.015, 0], [0.012, 0.25], [0.01, 0.3]], M.steel, { seg: 8 });
  const h0 = s0 + 0.65, h1 = h0 + 0.5;
  K.quad([[t(0.08), y + 0.004, h0], [t(0.5), y + 0.004, h0], [t(0.5), y + 0.004, h1], [t(0.08), y + 0.004, h1]], M.appliance, { face: [0, 1, 0] });
  for (const [a, b] of [[0.2, 0.15], [0.38, 0.35]]) disc(K, t(a), y + 0.004, h0 + b, 0.07, 0.003, M.black, 16);
}
