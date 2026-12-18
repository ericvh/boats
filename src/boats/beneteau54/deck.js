// Decks, cockpit (benches, tables, twin helms), coachroof with its windows, hatches and companionway,
// the mainsheet arch with the folded sprayhood and the bimini aft of it, deck gear, guard rails.
//
// From the reviews: the arch over the companionway carries the mainsheet, the bimini aft and the
// sprayhood forward (CRUISING WORLD, SAIL); twin wheels with the sheet winches beside them (YACHTING
// WORLD); two cockpit tables that drop to make sunbeds; sun pads on the coachroof (CRUISING WORLD: four);
// a high bulwark along the side decks (hull.js). The bimini is shown rigged.

import { range, uniq, mix } from './shape.js';
import { V, sheet, sweep, turned, disc, ring } from './util.js';
import { winch as awinch, cleat, hatch, slab, rr, tube, lathe, cushion, block, bar } from '../aura51/fittings.js';

/** Grid over s values, with t = tf(s, f) for each f in fs and y = yf(s, t). */
function gridST(K, ss, fs, tf, yf, mat, face, o = {}) {
  return K.grid(ss.map((s) => fs.map((f) => { const t = tf(s, f); return V(t, yf(s, t), s); })), mat, { ...o, face });
}

export function buildDeck(K, M, C, L) {
  const { CP, WCP, TR0, TRF, TR1, hull: H } = L, P = { ...M, ...C, hatch: M.darkGlass };
  const edge = (s) => Math.max(0.006, L.Do(s) - 0.055), F = [0, 0.25, 0.5, 0.75, 1];

  // ---------------------------------------------------------------- deck
  for (const sd of [-1, 1]) {
    const a = uniq([...range(0, TR0, 0.3)]), b = uniq([...range(TR0, TR1, 0.25)]);
    gridST(K, a, F, (s, f) => sd * mix(WCP, edge(s), f), (s, t) => L.deckY(s, t), M.nonskid, [0, 1, 0], { walk: true });
    gridST(K, b, F, (s, f) => sd * mix(L.half(s), edge(s), f), (s, t) => L.deckY(s, t), M.nonskid, [0, 1, 0], { walk: true });
  }
  const fd = uniq([...range(TR1, H - 0.5, 0.25), ...range(H - 0.5, H - 0.03, 0.08)]);
  gridST(K, fd, [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], (s, f) => f * edge(s), (s, t) => L.deckY(s, t), M.nonskid, [0, 1, 0], { walk: true });
  // forward hatches, the anchor locker lid with the windlass on it
  hatch(K, P, [0, L.deckY(TR1 + 0.48, 0.3), TR1 + 0.48], 0.6, 0.55);
  const fh2 = Math.min(L.BFORE + 0.3, H - 1.35);   // over the sail locker, or over the berth where the cabin runs further forward
  hatch(K, P, [0, L.deckY(fh2, 0.28), fh2], 0.56, 0.42);
  const al = [H - 1.05, H - 0.5], ay = (s) => L.deckY(s, 0.25) + 0.008;
  K.quad([[-0.25, ay(al[0]), al[0]], [0.25, ay(al[0]), al[0]], [0.25, ay(al[1]), al[1]], [-0.25, ay(al[1]), al[1]]], M.gel, { face: [0, 1, 0] });
  for (const [a, b, c, d] of [[-0.26, 0.26, al[0] - 0.01, al[0]], [-0.26, 0.26, al[1], al[1] + 0.01], [-0.26, -0.25, al[0], al[1]], [0.25, 0.26, al[0], al[1]]]) K.box(a, b, c, d, ay(al[0]) - 0.005, ay(al[0]) + 0.002, P.gap);
  windlass(K, M, P, L, H - 0.35);

  // ---------------------------------------------------------------- cockpit
  K.quad([[-WCP, CP, 0], [WCP, CP, 0], [WCP, CP, TR0], [-WCP, CP, TR0]], M.teak, { face: [0, 1, 0], walk: true });
  // liferaft locker in the sole between the helms (YACHTING WORLD)
  for (const [a, b, c, d] of [[-0.36, 0.36, 0.98, 1.0], [-0.36, 0.36, 1.6, 1.62], [-0.38, -0.36, 0.98, 1.62], [0.36, 0.38, 0.98, 1.62]]) K.box(a, b, c, d, CP - 0.002, CP + 0.002, P.gap);
  K.box(-0.06, 0.06, 1.52, 1.58, CP, CP + 0.01, M.steel);
  const cs = range(0, TR0, 0.3);
  for (const sd of [-1, 1]) {
    K.band(cs.map((s) => [sd * WCP, CP, s]), cs.map((s) => [sd * WCP, L.deckY(s, WCP), s]), M.gel, { face: [-sd, 0, 0] });
    // backrest coaming along the side deck, with a cushion
    const B = L.bench, u0 = WCP, u1 = WCP + 0.08, yb = L.deckY(B.s0, WCP);
    K.box(sd * u0, sd * u1, B.s0 - 0.25, TR0, yb - 0.02, yb + 0.34, M.gel);
    cushion(K, sd * (u0 - 0.07), sd * u0, B.s0 + 0.05, B.s1 - 0.05, yb + 0.02, yb + 0.3, M.cushionOut, P.welt, 0.03);
    // bench: moulded base (open underneath, where the aft cabin's deckhead rises into it), teak seat, cushions
    K.faces(sd * (WCP - B.w), sd * WCP, B.s0, B.s1, CP, CP + 0.41, M.gel, ['top', '+t', '-t', 'aft', 'fwd']);
    K.box(sd * (WCP - B.w - 0.01), sd * WCP, B.s0 - 0.01, B.s1 + 0.01, CP + 0.41, CP + 0.45, M.teak, { walk: true });
    const nb = 2;
    for (let i = 0; i < nb; i++) cushion(K, sd * (WCP - B.w + 0.01), sd * (WCP - 0.01), mix(B.s0, B.s1, i / nb) + 0.01, mix(B.s0, B.s1, (i + 1) / nb) - 0.01, CP + 0.45, CP + 0.51, M.cushionOut, P.welt, 0.025);
    // a moulded step up to the side deck at the after end of the bench
    K.box(sd * (WCP - 0.4), sd * WCP, B.s0 - 0.38, B.s0 - 0.02, CP, CP + 0.24, M.gel);
    K.box(sd * (WCP - 0.41), sd * WCP, B.s0 - 0.39, B.s0 - 0.01, CP + 0.24, CP + 0.26, M.teak, { walk: true });
    // table: drops electrically on a pedestal (Murray Yacht Sales); its two leaves hang folded
    cockpitTable(K, M, P, L, sd);
    // helm seat
    const S = L.helmSeat;
    K.box(sd * 0.75, sd * WCP, S.s0, S.s1, CP, CP + 0.44, M.gel);
    cushion(K, sd * 0.77, sd * (WCP - 0.02), S.s0 + 0.02, S.s1 - 0.02, CP + 0.44, CP + 0.53, M.cushionOut, P.welt, 0.03);
    // helm console forward of the wheel: chart plotter, a repeater, the compass, the engine control
    const W = L.wheel, c0 = W.s + 0.22, c1 = W.s + 0.52, hy = CP + W.r + 0.2, wt = sd * W.t;
    slab(K, rr(wt - 0.26, wt + 0.26, c0, c1, 0.06, 3), CP, hy + 0.12, M.gel, 0.02);
    K.box(wt - 0.24, wt + 0.24, c0 - 0.03, c0, hy - 0.08, hy + 0.12, P.bezel);
    const pf = c0 - 0.032, pq = [[wt - 0.2, hy - 0.05, pf], [wt + 0.2, hy - 0.05, pf], [wt + 0.2, hy + 0.1, pf], [wt - 0.2, hy + 0.1, pf]];
    K.pic(P.chart, [wt, hy + 0.025, pf], [0, 0, 1], 0.4, 0.15); K.screen('chart', pq, [0, 0, 1]);
    const nq = [[wt - 0.06, hy - 0.22, pf], [wt + 0.06, hy - 0.22, pf], [wt + 0.06, hy - 0.1, pf], [wt - 0.06, hy - 0.1, pf]];
    K.box(wt - 0.075, wt + 0.075, c0 - 0.02, c0, hy - 0.235, hy - 0.085, P.bezel);
    K.pic(P.num, [wt, hy - 0.16, pf + 0.01], [0, 0, 1], 0.12, 0.12); K.screen('num', nq.map(([t, y, s]) => [t, y, s + 0.01]), [0, 0, 1]);
    turned(K, [wt, hy + 0.12, (c0 + c1) / 2], [[0.08, 0], [0.08, 0.03], [0.05, 0.08], [0.001, 0.09]], M.black, { seg: 14 });
    if (sd > 0) {                                                       // engine control on the starboard console
      K.box(wt + 0.26, wt + 0.3, c0 + 0.05, c1 - 0.05, hy - 0.3, hy - 0.08, M.steel);
      tube(K, [[wt + 0.3, hy - 0.19, c0 + 0.15], [wt + 0.36, hy - 0.12, c0 + 0.12], [wt + 0.4, hy - 0.04, c0 + 0.1]], 0.01, M.steel, { seg: 5 });
      lathe(K, [wt + 0.4, hy - 0.06, c0 + 0.1], [[0, 0], [0.022, 0.005], [0.022, 0.035], [0, 0.04]], P.black, 8);
    }
    K.rod([wt, hy, c0], [wt, hy, W.s], 0.03, M.steel, { seg: 10 });
    // foot brace on the sole behind each wheel
    tube(K, [[wt - 0.25, CP, W.s - 0.75], [wt - 0.25, CP + 0.08, W.s - 0.72], [wt + 0.25, CP + 0.08, W.s - 0.72], [wt + 0.25, CP, W.s - 0.75]], 0.014, M.steel, { bend: 0.04, seg: 6 });
    // winches at the helm: sheets and the halyards led aft
    for (const s of [W.s + 0.15, W.s + 0.75]) awinch(K, P, [sd * (WCP + 0.22), L.deckY(s, WCP + 0.22), s], 0.62, P.rope);
    flemish(K, sd > 0 ? P.rope : P.ropeBlue, [sd * (WCP + 0.22), L.deckY(W.s + 0.45, WCP + 0.22) + 0.006, W.s + 0.45], 0.11);   // the sheet's tail, flaked down between the winches
    K.as(sd > 0 ? 'wheel' : 'wheel2', () => wheel(K, M, C, [wt, hy, W.s], W.r), { at: [wt, hy, W.s], r: W.r, tilt: 0 });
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
    // stainless grab rail along the roof edge
    const ga = TR0 + 1.6, gb = TRF - 0.9, feet = range(ga, gb, (gb - ga) / 4), gt = (s) => sd * (L.half(s) - 0.14);
    feet.forEach((s) => K.rod([gt(s), L.roofY(s, gt(s)), s], [gt(s), L.roofY(s, gt(s)) + 0.07, s], 0.012, M.steel, { seg: 6 }));
    tube(K, feet.map((s) => [gt(s), L.roofY(s, gt(s)) + 0.07, s]), 0.013, M.steel, { seg: 6 });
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
  // framed hatches over the saloon
  for (const [s0, s1, t0, t1] of L.roofHatches) { const tm = (t0 + t1) / 2, sm = (s0 + s1) / 2; hatch(K, P, [tm, L.roofY(sm, Math.max(Math.abs(t0), Math.abs(t1))), sm], t1 - t0, s1 - s0); }
  // sun pads on the roof between the hatches (CRUISING WORLD: four)
  const sp0 = L.roofHatches[0][1] + 0.05, sp1 = L.roofHatches[1][0] - 0.06;
  for (const sd of [-1, 1]) sunpad(K, M, P, L, sd, sp0, sp1, 0.4, Math.min(1.38, L.half(sp1) - 0.3));
  // self-tacking jib track across the coachroof
  const jt = L.jibTrack, jx = range(-jt.w, jt.w, 0.1);
  K.band(jx.map((t) => [t, L.roofY(jt.s, t) + 0.025, jt.s - 0.025]), jx.map((t) => [t, L.roofY(jt.s, t) + 0.025, jt.s + 0.025]), M.alu, { face: [0, 1, 0] });
  K.band(jx.map((t) => [t, L.roofY(jt.s, t), jt.s + 0.025]), jx.map((t) => [t, L.roofY(jt.s, t) + 0.025, jt.s + 0.025]), M.alu, { face: [0, 0, -1] });
  for (const t of [-jt.w, jt.w]) K.box(t - 0.03, t + 0.03, jt.s - 0.04, jt.s + 0.04, L.roofY(jt.s, t), L.roofY(jt.s, t) + 0.05, P.black);
  // halyard winches, clutches and the lines led aft from the mast base
  lines(K, M, P, L);

  // ---------------------------------------------------------------- mainsheet arch over the companionway, sprayhood folded on it, bimini aft of it
  const A = L.arch, aw = L.half(A.s) - 0.12, foot = (sd) => [sd * aw, L.roofY(A.s, aw), A.s];
  const archPts = (s, k = 1, dy = 0) => [foot(-1), [-aw * 0.98, A.top - 0.35, s], [-aw * 0.86, A.top - 0.12, s], [-aw * 0.6, A.top - 0.02, s], [0, A.top, s], [aw * 0.6, A.top - 0.02, s], [aw * 0.86, A.top - 0.12, s], [aw * 0.98, A.top - 0.35, s], foot(1)]
    .map(([t, y, ss2], i, a) => (i === 0 || i === a.length - 1 ? [t, y, s] : [t * k, y + dy, ss2]));
  sweep(K, archPts(A.s), 0.075, M.gel, { seg: 12 });
  for (const sd of [-1, 1]) turned(K, [sd * 0.25, A.top - 0.08, A.s], [[0.035, 0], [0.035, 0.06]], M.black, { dir: [0, -1, 0], seg: 10 });
  sweep(K, archPts(A.s + 0.12, 0.95, -0.11).map(([t, y, s], i, a) => (i === 0 || i === a.length - 1 ? [t * 0.96, y + 0.06, s] : [t, y, s])), 0.055, P.canvas, { seg: 8 });
  bimini(K, M, P, L, A, aw);

  rails(K, M, P, L);
}

/** Cockpit table on one side: teak top with rounded corners and a fiddle, leaves folded down, on a moulded pedestal. */
function cockpitTable(K, M, P, L, sd) {
  const { CP } = L, T = L.table, [a, b] = [sd * T.t0, sd * T.t1].sort((p, q) => p - q), tm = (a + b) / 2, sm = (T.s0 + T.s1) / 2, y = CP + 0.72;
  slab(K, rr(a, b, T.s0, T.s1, 0.05, 3), y - 0.035, y, M.teak, 0.008);
  for (const t of [a + 0.012, b - 0.012]) K.rbox(t - 0.012, t + 0.012, T.s0 + 0.04, T.s1 - 0.04, y, y + 0.02, M.teak, 0.008);
  for (const t of [a - 0.015, b + 0.015]) K.box(t - 0.012, t + 0.012, T.s0 + 0.03, T.s1 - 0.03, y - 0.36, y - 0.035, M.teak);   // leaves hanging folded
  lathe(K, [tm, CP, sm - 0.45], [[0.001, 0], [0.13, 0], [0.13, 0.02], [0.09, 0.05], [0.08, 0.66], [0.001, 0.66]], M.gel, 14);
  lathe(K, [tm, CP, sm + 0.45], [[0.001, 0], [0.13, 0], [0.13, 0.02], [0.09, 0.05], [0.08, 0.66], [0.001, 0.66]], M.gel, 14);
  K.box(tm - 0.07, tm + 0.07, sm - 0.45, sm + 0.45, y - 0.12, y - 0.035, M.gel);
  for (const s of [T.s0 + 0.12, T.s1 - 0.12]) { const t = tm; lathe(K, [t, y - 0.002, s], [[0.035, 0], [0.04, 0.004], [0.04, 0.006], [0.03, 0.006], [0.03, -0.06], [0.001, -0.06]], M.steel, 10); }
}

/** Sun pad on the coachroof, following its camber: |t| from u0 to u1, s0..s1. */
function sunpad(K, M, P, L, sd, s0, s1, u0, u1) {
  const sl = range(s0, s1, 0.25), fs = [0, 0.25, 0.5, 0.75, 1], h = 0.07, y = (s, t) => L.roofY(s, t) + 0.004;
  gridST(K, sl, fs, (s, f) => sd * mix(u0, u1, f), (s, t) => y(s, t) + h, M.cushionOut, [0, 1, 0]);
  for (const u of [u0, u1]) K.band(sl.map((s) => [sd * u, y(s, sd * u), s]), sl.map((s) => [sd * u, y(s, sd * u) + h, s]), M.cushionOut, { face: [u === u0 ? -sd : sd, 0, 0] });
  for (const [s, d] of [[s0, 1], [s1, -1]]) { const ts = fs.map((f) => sd * mix(u0, u1, f)); K.band(ts.map((t) => [t, y(s, t), s]), ts.map((t) => [t, y(s, t) + h, s]), M.cushionOut, { face: [0, 0, d] }); }
  const ts = range(u0 + 0.01, u1 - 0.01, 0.1);
  K.band(ts.map((u) => [sd * u, y(s1, sd * u) + h - 0.012, s1 + 0.003]), ts.map((u) => [sd * u, y(s1, sd * u) + h - 0.002, s1 + 0.003]), P.welt, { face: [0, 0, -1] });
}

/** Bimini from the arch aft over the cockpit tables: canvas on two bows, the after bow held by struts to the coamings. */
function bimini(K, M, P, L, A, aw) {
  const sB = L.table.s0 + 0.15, wb = aw * 0.9, drop = 0.26, yA = A.top - 0.03, yE = A.top - 0.1;
  const yAt = (s, t) => mix(yE, yA, (s - sB) / (A.s - 0.08 - sB)) - drop * (t / wb) ** 2 - 0.05 * Math.sin(Math.PI * (s - sB) / (A.s - sB));
  const sl = range(sB, A.s - 0.08, 0.3), fs = range(-1, 1, 0.125);
  gridST(K, sl, fs, (s, f) => f * wb, yAt, P.canvas, [0, 1, 0]);
  gridST(K, sl, fs, (s, f) => f * wb, (s, t) => yAt(s, t) - 0.004, P.canvasLight, [0, -1, 0]);
  const bow = (s) => fs.map((f) => [f * wb, yAt(s, f * wb) - 0.015, s]);
  tube(K, bow(sB + 0.02), 0.014, M.steel, { seg: 6 });
  tube(K, bow(mix(sB, A.s, 0.5)), 0.012, M.steel, { seg: 6 });
  for (const sd of [-1, 1]) {
    const top = [sd * wb, yAt(sB, wb) - 0.015, sB + 0.02], ft = [sd * (L.WCP + 0.04), L.deckY(sB - 0.4, L.WCP) + 0.32, sB - 0.4];
    K.rod(top, ft, 0.012, M.steel, { seg: 6 });
    K.rod([sd * wb, yAt(sB, wb) - 0.03, sB + 0.02], [sd * (aw - 0.05), A.top - 0.4, A.s - 0.06], 0.005, P.canvasLight, { seg: 4 });   // side strap
  }
}

/** Halyard winches and clutch banks at the after end of the roof, lines led aft from turning blocks at the mast base. */
function lines(K, M, P, L) {
  const { TR0 } = L, ms = L.mast.s, ropes = [P.rope, P.ropeBlue, P.ropeRed, P.rope];
  for (const sd of [-1, 1]) {
    const t = sd * (L.half(TR0 + 0.5) - 0.35);
    awinch(K, P, [t, L.roofY(TR0 + 0.5, t), TR0 + 0.5], 0.55, P.rope);
    const cs = TR0 + 0.85, yc = L.roofY(cs, t);
    K.box(t - 0.15, t + 0.15, cs - 0.1, cs + 0.12, yc, yc + 0.015, P.black);
    ropes.forEach((rope, i) => {
      const ti = t + sd * (i - 1.5) * -0.07;
      block(K, [ti, yc + 0.015, cs], 0.055, 0.045, 0.2, P.clutch, { r: 0.012 });
      bar(K, [ti, yc + 0.065, cs - 0.06], [ti, yc + 0.085, cs + 0.06], 0.03, 0.012, P.handle);
      // the line comes up out of the roof just ahead of the clutch (CRUISING WORLD: the running rigging is led under the deck)
      tube(K, [[ti, yc + 0.008, cs + 0.2], [ti, yc + 0.03, cs + 0.14], [ti, yc + 0.035, cs + 0.1]], 0.006, rope, { seg: 4 });
      // and leaves the mast through a turning block at its foot, down into the deck
      const tb = sd * (0.12 + i * 0.05), sb = ms - 0.22, yr = L.roofY(sb, tb);
      lathe(K, [tb, yr, sb], [[0.03, 0], [0.03, 0.01], [0.035, 0.035], [0.025, 0.06], [0.001, 0.065]], P.black, 8);
      K.rod([tb, yr + 0.04, sb], [sd * 0.03, yr + 0.35 + i * 0.12, ms - 0.17], 0.005, rope, { seg: 4 });
    });
    // and the tails, coiled at the aft end of the clutches
    flemish(K, P.rope, [t, yc + 0.006, cs - 0.25], 0.12);
  }
}

/** A rope's tail flaked down flat in a Flemish coil: a spiral of rope lying on the deck, centred at `at`. */
function flemish(K, mat, [t, y, s], r, turns = 4.5) {
  const n = Math.round(turns * 20), pts = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * turns * 2 * Math.PI, rr2 = mix(0.015, r, i / n); pts.push([t + rr2 * Math.cos(a), y, s + rr2 * Math.sin(a)]); }
  tube(K, pts, 0.007, mat, { seg: 5 });
}

/** Windlass on the anchor locker, chain to the roller, the anchor stowed in the roller under the bowsprit. */
function windlass(K, M, P, L, s) {
  const y = L.deckY(s, 0) + 0.008;
  lathe(K, [0, y, s], [[0.11, 0], [0.11, 0.02], [0.09, 0.03], [0.085, 0.13], [0.06, 0.15], [0.001, 0.16]], M.steel, 16);
  K.rod([0, y + 0.08, s], [-0.14, y + 0.08, s], 0.025, M.steel, { seg: 10 });
  const tip = [0, L.sheer(L.hull) - 0.06, L.sprit - 0.25];
  K.pipe([[0, y + 0.05, s + 0.08], [0, mix(y, tip[1], 0.5) + 0.05, mix(s, tip[2], 0.5)], [tip[0], tip[1] + 0.05, tip[2]]], 0.012, P.black, { seg: 4 });
  // anchor: shank along the bowsprit, fluke curled up under the roller
  const a0 = [0, tip[1] - 0.02, tip[2] - 0.35], a1 = [0, tip[1] - 0.08, tip[2] + 0.22];
  bar(K, a0, a1, 0.03, 0.05, M.steel);
  block(K, [0, a1[1] - 0.2, a1[2] + 0.02], 0.32, 0.22, 0.05, M.steel, { lean: 0.35 });
}

/** Destroyer wheel: rim, five spokes, hub. */
function wheel(K, M, C, c, r) {
  ring(K, c, r, 0.02, M.steel, 40);
  ring(K, c, r, 0.026, C.leather, 40);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; K.rod(c, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]], 0.011, M.steel, { seg: 6 }); }
  turned(K, [c[0], c[1], c[2] - 0.03], [[0.06, 0], [0.06, 0.07], [0.03, 0.1]], M.steel, { dir: [0, 0, -1], seg: 14 });
}

function rails(K, M, P, L) {
  const H = L.hull, R = 0.0125, top = 0.66;
  const at = (sd, s, d = 0.12) => { const t = sd * Math.max(0.05, L.Do(s) - d); return [t, L.deckY(s, Math.abs(t)), s]; };
  const posts = L.stanchions, rail = (s) => L.sheer(s) + 0.04 + top;
  for (const sd of [-1, 1]) {
    const tops = posts.map((s) => {
      const b = at(sd, s), tp = [b[0], rail(s), s];
      K.rod(b, tp, R, M.steel, { seg: 8 });
      lathe(K, b, [[0.034, 0], [0.034, 0.008], [0.019, 0.016], [0.018, 0.075]], M.steel, 8);
      return tp;
    });
    // stern pulpit round the helm seat (stern light on it), and the bow pulpit (side lights on it)
    const aft = [[sd * (L.Do(0.1) - 0.12), L.deckY(0.1, L.Do(0.1) - 0.12), 0.1], [sd * (L.Do(0.1) - 0.12), rail(0), 0.12], [sd * 1.0, rail(0), 0.12]];
    K.rod(aft[0], aft[1], R, M.steel, { seg: 8 }); K.rod(aft[1], aft[2], R, M.steel, { seg: 8 }); K.rod([sd * 1.0, L.CP, 0.12], aft[2], R, M.steel, { seg: 8 });
    if (sd < 0) { K.box(-0.97, -0.89, 0.07, 0.14, rail(0) - 0.12, rail(0) - 0.04, P.black); K.box(-0.96, -0.9, 0.065, 0.075, rail(0) - 0.11, rail(0) - 0.05, P.navWhite); }
    const bp = [at(sd, H - 1.6), [sd * 0.42, L.sheer(H - 1.0) + top + 0.04, H - 1.0], [sd * 0.12, L.sheer(H - 0.35) + top + 0.06, H - 0.35]];
    sweep(K, [bp[0], [bp[0][0], bp[0][1] + top + 0.04, bp[0][2]], bp[1], bp[2], [0, L.sheer(H - 0.25) + top + 0.06, H - 0.25]], R, M.steel, { seg: 8 });
    K.rod(at(sd, H - 0.7, 0.08), [sd * 0.3, L.sheer(H - 0.7) + top + 0.05, H - 0.7], R, M.steel, { seg: 8 });
    const nl = [sd * 0.34, L.sheer(H - 0.85) + top - 0.06, H - 0.85];
    block(K, [nl[0], nl[1], nl[2]], 0.05, 0.06, 0.09, P.black);
    K.quad([[nl[0] + sd * 0.026, nl[1] + 0.01, nl[2] - 0.035], [nl[0] + sd * 0.026, nl[1] + 0.01, nl[2] + 0.035], [nl[0] + sd * 0.026, nl[1] + 0.05, nl[2] + 0.035], [nl[0] + sd * 0.026, nl[1] + 0.05, nl[2] - 0.035]], sd > 0 ? P.navGreen : P.navRed, { face: [sd, 0, 0] });
    // lifelines, upper and lower
    for (const dy of [0, -0.3]) {
      const pts = [[aft[1][0], aft[1][1] + dy, 0.12], ...tops.map(([t, y, s]) => [t, y + dy, s]), [bp[0][0], rail(bp[0][2]) + dy, bp[0][2]]];
      for (let i = 0; i < pts.length - 1; i++) K.rod(pts[i], pts[i + 1], 0.004, M.steel, { seg: 5 });
    }
    // mooring cleats inside the bulwark: bow, amidships, quarter; genoa track on the side deck
    for (const s of [H - 1.25, (L.TR0 + L.TR1) / 2 - 1.0, 0.75]) { const t = sd * (L.Do(s) - 0.16); cleat(K, P, [t, L.deckY(s, Math.abs(t)), s], 0.24); }
    const g0 = L.mast.s - 1.9, g1 = L.mast.s - 0.4, gt = (s) => sd * (L.Do(s) - 0.36), gs = range(g0, g1, 0.25);
    K.band(gs.map((s) => [gt(s) - 0.012, L.deckY(s, Math.abs(gt(s))) + 0.018, s]), gs.map((s) => [gt(s) + 0.012, L.deckY(s, Math.abs(gt(s))) + 0.018, s]), M.alu, { face: [0, 1, 0] });
    for (const d of [-0.012, 0.012]) K.band(gs.map((s) => [gt(s) + d, L.deckY(s, Math.abs(gt(s))), s]), gs.map((s) => [gt(s) + d, L.deckY(s, Math.abs(gt(s))) + 0.018, s]), M.alu, { face: [Math.sign(d), 0, 0] });
    const cs = mix(g0, g1, 0.55);
    block(K, [gt(cs), L.deckY(cs, Math.abs(gt(cs))) + 0.018, cs], 0.06, 0.04, 0.16, P.black, { heading: 0, r: 0.01 });
  }
}

export { gridST };
