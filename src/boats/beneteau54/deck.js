// Decks, cockpit (benches, tables, twin helms), coachroof with its windows and companionway,
// the mainsheet arch, deck gear, guard rails.

import { range, uniq, mix } from './shape.js';
import { V, sheet, sweep, turned, disc, ring, spar } from './util.js';

/** Grid over s values, with t = tf(s, f) for each f in fs and y = yf(s, t). */
function gridST(K, ss, fs, tf, yf, mat, face, o = {}) {
  return K.grid(ss.map((s) => fs.map((f) => { const t = tf(s, f); return V(t, yf(s, t), s); })), mat, { ...o, face });
}

export function winch(K, M, p, r = 0.07) {
  turned(K, p, [[r * 1.15, 0], [r * 1.15, 0.02], [r, 0.03], [r * 0.92, 0.1], [r * 1.0, 0.13], [r * 0.75, 0.15], [r * 0.3, 0.17], [0.001, 0.172]], M.steel, { seg: 16 });
}

export function buildDeck(K, M, C, L) {
  const { CP, WCP, TR0, TRF, TR1, hull: H } = L;
  const edge = (s) => Math.max(0.006, L.Do(s) - 0.055), F = [0, 0.25, 0.5, 0.75, 1];

  // ---------------------------------------------------------------- deck
  for (const sd of [-1, 1]) {
    const a = uniq([...range(0, TR0, 0.3)]), b = uniq([...range(TR0, TR1, 0.25)]);
    gridST(K, a, F, (s, f) => sd * mix(WCP, edge(s), f), (s, t) => L.deckY(s, t), M.nonskid, [0, 1, 0], { walk: true });
    gridST(K, b, F, (s, f) => sd * mix(L.half(s), edge(s), f), (s, t) => L.deckY(s, t), M.nonskid, [0, 1, 0], { walk: true });
  }
  const fd = uniq([...range(TR1, H - 0.5, 0.25), ...range(H - 0.5, H - 0.03, 0.08)]);
  gridST(K, fd, [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], (s, f) => f * edge(s), (s, t) => L.deckY(s, t), M.nonskid, [0, 1, 0], { walk: true });
  // forward hatches and the anchor locker lid
  const flat = (s0, s1, w, mat, dy = 0.012) => K.quad([[-w, L.deckY((s0 + s1) / 2, w) + dy, s0], [w, L.deckY((s0 + s1) / 2, w) + dy, s0], [w, L.deckY((s0 + s1) / 2, w) + dy, s1], [-w, L.deckY((s0 + s1) / 2, w) + dy, s1]], mat, { face: [0, 1, 0] });
  flat(TR1 + 0.2, TR1 + 0.75, 0.3, M.darkGlass); flat(L.BFORE + 0.1, L.BFORE + 0.5, 0.28, M.darkGlass); flat(H - 1.0, H - 0.55, 0.25, M.gel, 0.008);

  // ---------------------------------------------------------------- cockpit
  K.quad([[-WCP, CP, 0], [WCP, CP, 0], [WCP, CP, TR0], [-WCP, CP, TR0]], M.teak, { face: [0, 1, 0], walk: true });
  const cs = range(0, TR0, 0.3);
  for (const sd of [-1, 1]) {
    K.band(cs.map((s) => [sd * WCP, CP, s]), cs.map((s) => [sd * WCP, L.deckY(s, WCP), s]), M.gel, { face: [-sd, 0, 0] });
    // backrest coaming along the side deck, with a cushion
    const B = L.bench, u0 = WCP, u1 = WCP + 0.08, yb = L.deckY(B.s0, WCP);
    K.box(sd * u0, sd * u1, B.s0 - 0.25, TR0, yb - 0.02, yb + 0.34, M.gel);
    K.rbox(sd * (u0 - 0.07), sd * u0, B.s0 + 0.05, B.s1 - 0.05, yb + 0.02, yb + 0.3, M.cushionOut, 0.03);
    // bench: moulded base, teak seat
    K.box(sd * (WCP - B.w), sd * WCP, B.s0, B.s1, CP, CP + 0.41, M.gel);
    K.box(sd * (WCP - B.w - 0.01), sd * WCP, B.s0 - 0.01, B.s1 + 0.01, CP + 0.41, CP + 0.45, M.teak, { walk: true });
    // table: drops electrically on a pedestal (Murray Yacht Sales)
    const T = L.table, tm = sd * (T.t0 + T.t1) / 2, sm = (T.s0 + T.s1) / 2;
    K.box(sd * T.t0, sd * T.t1, T.s0, T.s1, CP + 0.68, CP + 0.72, M.teak);
    K.box(tm - 0.08, tm + 0.08, sm - 0.5, sm + 0.5, CP, CP + 0.68, M.gel);
    // helm seat
    const S = L.helmSeat;
    K.box(sd * 0.75, sd * WCP, S.s0, S.s1, CP, CP + 0.44, M.gel);
    K.rbox(sd * 0.77, sd * (WCP - 0.02), S.s0 + 0.02, S.s1 - 0.02, CP + 0.44, CP + 0.53, M.cushionOut, 0.03, { walk: true });
    // helm console forward of the wheel, with the chart plotter
    const W = L.wheel, c0 = W.s + 0.22, c1 = W.s + 0.52, hy = CP + W.r + 0.2;
    K.box(sd * W.t - 0.25, sd * W.t + 0.25, c0, c1, CP, hy + 0.12, M.gel);
    K.quad([[sd * W.t - 0.22, hy - 0.05, c0 - 0.002], [sd * W.t + 0.22, hy - 0.05, c0 - 0.002], [sd * W.t + 0.22, hy + 0.1, c0 - 0.002], [sd * W.t - 0.22, hy + 0.1, c0 - 0.002]], M.black, { face: [0, 0, 1], screen: 'chart' });
    turned(K, [sd * W.t, hy + 0.12, (c0 + c1) / 2], [[0.08, 0], [0.08, 0.03], [0.05, 0.08], [0.001, 0.09]], M.black, { seg: 14 });
    K.rod([sd * W.t, hy, c0], [sd * W.t, hy, W.s], 0.03, M.steel, { seg: 10 });
    // winches at the helm: genoa / main sheets and the halyards led aft
    for (const s of [W.s + 0.15, W.s + 0.75]) winch(K, M, [sd * (WCP + 0.22), L.deckY(s, WCP + 0.22), s], 0.075);
    K.as(sd > 0 ? 'wheel' : 'wheel2', () => wheel(K, M, C, [sd * W.t, hy, W.s], W.r), { at: [sd * W.t, hy, W.s], r: W.r, tilt: 0 });
  }

  // ---------------------------------------------------------------- coachroof
  const hh = L.hatchHalf, h0 = TR0 + L.hatchLen;
  const ss = uniq([...range(TR0, TR1, 0.25), TRF, h0]);
  const roofGrid = (s0, s1, t0, t1, up) => {
    const sl = ss.filter((s) => s >= s0 - 1e-6 && s <= s1 + 1e-6);
    gridST(K, sl, F, (s, f) => mix(t0(s), t1(s), f), (s, t) => (up ? L.roofY(s, t) : L.roofIn(s, t)), up ? M.gel : M.liner, [0, up ? 1 : -1, 0], up ? { walk: true } : {});
  };
  for (const up of [true, false]) {
    const w = up ? L.half : L.hI;
    roofGrid(h0, TR1, (s) => -Math.min(hh, w(s)), (s) => Math.min(hh, w(s)), up);
    roofGrid(TR0, TR1, () => hh, (s) => Math.max(hh, w(s)), up);
    roofGrid(TR0, TR1, (s) => -Math.max(hh, w(s)), () => -hh, up);
  }
  // sides, with the long windows
  const w0 = TR0 + 0.4, w1 = TRF - 0.25, sideS = (a, b) => ss.filter((s) => s >= a - 1e-6 && s <= b + 1e-6);
  const winLo = (s) => L.deckY(s, L.half(s)) + 0.2, winHi = (s) => L.roofY(s, L.half(s)) - 0.08;
  for (const sd of [-1, 1]) {
    const out = (sl, y0, y1) => K.band(sl.map((s) => [sd * L.half(s), y0(s), s]), sl.map((s) => [sd * L.half(s), y1(s), s]), M.gel, { face: [sd, 0, 0] });
    const inn = (sl, y0, y1) => K.band(sl.map((s) => [sd * L.hI(s), y0(s), s]), sl.map((s) => [sd * L.hI(s), y1(s), s]), M.liner, { face: [-sd, 0, 0] });
    const deck = (s) => L.deckY(s, L.half(s)), edgeY = (s) => L.roofY(s, L.half(s)), under = (s) => L.deckU(s, L.hI(s)), inTop = (s) => L.roofIn(s, L.hI(s));
    for (const [a, b] of [[TR0, w0], [w1, TR1]]) { out(sideS(a, b), deck, edgeY); if (a < TRF) inn(sideS(a, Math.min(b, TRF)), under, inTop); }
    const win = sideS(w0, w1);
    out(win, deck, winLo); out(win, winHi, edgeY); inn(win, under, winLo); inn(win, winHi, inTop);
    K.band(win.map((s) => [sd * (L.half(s) - 0.02), winLo(s), s]), win.map((s) => [sd * (L.half(s) - 0.02), winHi(s), s]), M.glass, { face: [sd, 0, 0] });
    K.band(win.map((s) => [sd * L.hI(s), winLo(s), s]), win.map((s) => [sd * L.half(s), winLo(s), s]), M.gel, { face: [0, 1, 0] });
    K.band(win.map((s) => [sd * L.hI(s), winHi(s), s]), win.map((s) => [sd * L.half(s), winHi(s), s]), M.gel, { face: [0, -1, 0] });
    // the companionway opening's sides
    const hs = sideS(TR0, h0);
    K.band(hs.map((s) => [sd * hh, L.roofIn(s, hh), s]), hs.map((s) => [sd * hh, L.roofY(s, hh), s]), M.gel, { face: [-sd, 0, 0] });
  }
  K.quad([[-hh, L.roofIn(h0, hh), h0], [hh, L.roofIn(h0, hh), h0], [hh, L.roofY(h0, hh), h0], [-hh, L.roofY(h0, hh), h0]], M.gel, { face: [0, 0, -1] });
  // aft face, cut out for the companionway, from the cockpit sole up to the roof
  const ra = range(hh, L.half(TR0), 0.1);
  for (const sd of [-1, 1]) {
    sheet(K, TR0, [[sd * hh, CP], [sd * WCP, CP], [sd * WCP, L.deckY(TR0, WCP)], [sd * L.half(TR0), L.deckY(TR0, L.half(TR0))], ...ra.slice().reverse().map((t) => [sd * t, L.roofY(TR0, t)])], M.gel, -1);
  }
  // sliding hatch, pushed forward; dark acrylic
  for (const sd of [-1, 1]) K.box(sd * (hh + 0.02), sd * (hh + 0.06), h0 - 0.05, h0 + L.hatchLen, L.roofY(h0, hh), L.roofY(h0, hh) + 0.06, M.gel);
  K.box(-hh - 0.02, hh + 0.02, h0 + 0.02, h0 + L.hatchLen, L.roofY(h0, 0) + 0.04, L.roofY(h0, 0) + 0.065, M.darkGlass);
  // flush hatches over the saloon
  for (const sh of L.roofHatches) {
    const y = (s, t) => L.roofY(s, t) + 0.006;
    gridST(K, [sh[0], (sh[0] + sh[1]) / 2, sh[1]], [0, 0.5, 1], (s, f) => mix(sh[2], sh[3], f), y, M.darkGlass, [0, 1, 0]);
  }
  // self-tacking jib track across the coachroof
  const jt = L.jibTrack, jx = range(-jt.w, jt.w, 0.1);
  K.band(jx.map((t) => [t, L.roofY(jt.s, t) + 0.025, jt.s - 0.025]), jx.map((t) => [t, L.roofY(jt.s, t) + 0.025, jt.s + 0.025]), M.alu, { face: [0, 1, 0] });
  K.band(jx.map((t) => [t, L.roofY(jt.s, t), jt.s + 0.025]), jx.map((t) => [t, L.roofY(jt.s, t) + 0.025, jt.s + 0.025]), M.alu, { face: [0, 0, -1] });
  // halyard winches and clutches at the aft end of the roof
  for (const sd of [-1, 1]) {
    const t = sd * (L.half(TR0 + 0.5) - 0.35);
    winch(K, M, [t, L.roofY(TR0 + 0.5, t), TR0 + 0.5], 0.065);
    K.box(t - 0.12, t + 0.12, TR0 + 0.75, TR0 + 0.95, L.roofY(TR0 + 0.85, t), L.roofY(TR0 + 0.85, t) + 0.05, M.black);
  }

  // ---------------------------------------------------------------- mainsheet arch over the companionway
  const A = L.arch, aw = L.half(A.s) - 0.12, foot = (sd) => [sd * aw, L.roofY(A.s, aw), A.s];
  sweep(K, [foot(-1), [-aw * 0.98, A.top - 0.35, A.s], [-aw * 0.86, A.top - 0.12, A.s], [-aw * 0.6, A.top - 0.02, A.s], [0, A.top, A.s], [aw * 0.6, A.top - 0.02, A.s], [aw * 0.86, A.top - 0.12, A.s], [aw * 0.98, A.top - 0.35, A.s], foot(1)], 0.075, M.gel, { seg: 12 });
  for (const sd of [-1, 1]) turned(K, [sd * 0.25, A.top - 0.08, A.s], [[0.035, 0], [0.035, 0.06]], M.black, { dir: [0, -1, 0], seg: 10 });

  rails(K, M, L);
}

/** Destroyer wheel: rim, five spokes, hub. */
function wheel(K, M, C, c, r) {
  ring(K, c, r, 0.02, M.steel, 40);
  ring(K, c, r, 0.026, C.leather, 40);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; K.rod(c, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]], 0.011, M.steel, { seg: 6 }); }
  turned(K, [c[0], c[1], c[2] - 0.03], [[0.06, 0], [0.06, 0.07], [0.03, 0.1]], M.steel, { dir: [0, 0, -1], seg: 14 });
}

function rails(K, M, L) {
  const H = L.hull, R = 0.0125, at = (sd, s, d = 0.1) => [sd * Math.max(0.05, L.Do(s) - d), L.sheer(s) + 0.04, s], top = 0.66;
  const posts = L.stanchions;
  for (const sd of [-1, 1]) {
    const tops = posts.map((s) => { const b = at(sd, s); const tp = [b[0], b[1] + top, s]; K.rod(b, tp, R, M.steel, { seg: 8 }); disc(K, b[0], b[1] - 0.01, s, 0.04, 0.012, M.steel, 10); return tp; });
    // stern pulpit round the helm seat, and the bow pulpit
    const aft = [[sd * (L.Do(0.1) - 0.12), L.sheer(0) + 0.04, 0.1], [sd * (L.Do(0.1) - 0.12), L.sheer(0) + top, 0.12], [sd * 1.0, L.sheer(0) + top, 0.12]];
    K.rod(aft[0], aft[1], R, M.steel, { seg: 8 }); K.rod(aft[1], aft[2], R, M.steel, { seg: 8 }); K.rod([sd * 1.0, L.CP, 0.12], aft[2], R, M.steel, { seg: 8 });
    const bp = [at(sd, H - 1.6), [sd * 0.42, L.sheer(H - 1.0) + top + 0.04, H - 1.0], [sd * 0.12, L.sheer(H - 0.35) + top + 0.06, H - 0.35]];
    sweep(K, [bp[0], [bp[0][0], bp[0][1] + top, bp[0][2]], bp[1], bp[2], [0, L.sheer(H - 0.25) + top + 0.06, H - 0.25]], R, M.steel, { seg: 8 });
    K.rod(at(sd, H - 0.7, 0.08), [sd * 0.3, L.sheer(H - 0.7) + top + 0.05, H - 0.7], R, M.steel, { seg: 8 });
    // lifelines, upper and lower
    for (const dy of [0, -0.3]) {
      const pts = [[aft[1][0], aft[1][1] + dy, 0.12], ...tops.map(([t, y, s]) => [t, y + dy, s]), [bp[0][0], bp[0][1] + top + dy, bp[0][2]]];
      for (let i = 0; i < pts.length - 1; i++) K.rod(pts[i], pts[i + 1], 0.004, M.steel, { seg: 5 });
    }
  }
}

export { gridST };
