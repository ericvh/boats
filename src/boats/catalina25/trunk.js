// Cabin trunk: outer moulding, inner liner, windows, pop-top (closed) and sliding hatch (open).

import {
  sheer, trunkFoot, trunkEdge, edgeY, topY, popHalf, aftFace, ROOF, SIDE, POP, TRUNK_END, HATCH, Y, lin,
} from './lines.js';
import { V, pl, mix, range, slope, ground, plate } from './util.js';

const UNDER = 0.035;                              // side-deck underside below the sheer
export const deckUnder = (s) => sheer(s) - UNDER;
const WIN = [{ a: 2.52, b: 3.38, sl: 0.06 }, { a: 3.6, b: 4.26, sl: 0 }, { a: 4.68, b: 5.02, sl: 0 }];
const wb = pl([[3.38, 1.08], [3.6, 1.1], [4.26, 1.1], [4.68, 1.135]]);
const wt = pl([[3.38, 1.26], [3.6, 1.27], [4.26, 1.27], [4.68, 1.285]]);

const AFT = -1;
const TS = [AFT, 2.48, 2.52, 2.64, 2.8, 2.95, 3.17, 3.38, 3.49, 3.6, 3.82, 4.03, 4.26, 4.4, 4.54, 4.68, 4.85, 5.02, 5.2, 5.35, 5.5, 5.65, 5.8, 5.95, TRUNK_END];
const ph = (s) => (s <= POP.s1 ? popHalf(s) : popHalf(POP.s1) * trunkEdge(s) / trunkEdge(POP.s1));
const inWin = (i) => WIN.some((w) => TS[i] >= w.a - 1e-6 && TS[i] < w.b - 1e-6);
const inPop = (i) => TS[i] < POP.s1 - 1e-6;

const clampRow = (y, lo, hi) => Math.max(lo, Math.min(hi, y));
/** Outer skin of the trunk side at (s, y). */
export function sideOut(s, y) {
  const y0 = sheer(s) + 0.003, y1 = edgeY(s);
  return mix(trunkFoot(s), trunkEdge(s), Math.max(0, Math.min(1, (y - y0) / Math.max(1e-3, y1 - y0))));
}
/** Inner liner of the trunk side at (s, y). */
export function sideIn(s, y) {
  const y0 = deckUnder(s), y1 = edgeY(s) - ROOF;
  return mix(trunkFoot(s) - SIDE, trunkEdge(s) - SIDE, Math.max(0, Math.min(1, (y - y0) / Math.max(1e-3, y1 - y0))));
}
/** Deckhead height inside, at (s, t). */
export const roofIn = (s, t) => topY(s, t) - ROOF;

const tops = (e, p) => [e, mix(e, p, 0.33), mix(e, p, 0.66), p, p * 0.5, 0];

function outerRow(st) {
  const s = st === AFT ? 2.4 : st, e = trunkEdge(s), ye = edgeY(s), y0 = sheer(s) + 0.003, yl = Math.max(y0, ye - 0.03);
  const sl = WIN.find((w) => w.a === st)?.sl || 0;
  const at = (t, y, ds = 0) => (st === AFT ? V(t, y, aftFace(y)) : V(t, y, s + ds));
  const side = (y, ds = 0) => at(sideOut(st === AFT ? Math.max(2.2, aftFace(y)) : s + ds, y), y, ds);
  return [
    side(st === AFT ? sheer(2.11) + 0.003 : y0), side(clampRow(wb(s), y0, yl)), side(clampRow(wt(s), y0, yl), sl), side(yl),
    at(e - 0.007, Math.max(y0, ye - 0.006)),
    ...tops(e - 0.035, ph(s)).map((t) => at(t, topY(s, t))),
  ];
}
function innerRow(st) {
  const s = st === AFT ? 2.4 : st, ye = edgeY(s) - ROOF, y0 = deckUnder(s), e = trunkEdge(s) - SIDE;
  const sl = WIN.find((w) => w.a === st)?.sl || 0;
  const at = (t, y, ds = 0) => (st === AFT ? V(t, y, aftFace(y) + 0.036) : V(t, y, s + ds));
  const side = (y, ds = 0) => at(sideIn(s + ds, y), y, ds);
  return [
    side(y0), side(clampRow(wb(s), y0, ye)), side(clampRow(wt(s), y0, ye), sl), side(Math.max(y0, ye - 0.025)),
    at(e - 0.006, Math.max(y0, ye - 0.006)),
    ...tops(e - 0.03, ph(s)).map((t) => at(t, Math.max(y0 - 0.002, roofIn(s, t)))),
  ];
}

export function buildTrunk(K, M, C) {
  for (const sd of [-1, 1]) {
    const flip = (row) => row.map((v) => v.clone().setX(v.x * sd));
    const O = TS.map((s) => flip(outerRow(s))), I = TS.map((s) => flip(innerRow(s)));
    const f = sd < 0;
    K.grid(O, M.gel, { flip: f, only: (i, j) => j < 5 && !(j === 1 && inWin(i)) });
    K.grid(O, M.nonskid, { flip: f, walk: true, only: (i, j) => j >= 5 && !(j >= 8 && inPop(i)) });
    K.grid(I, C.liner, { flip: !f, only: (i, j) => !(j === 1 && inWin(i)) && !(j >= 8 && inPop(i)) });

    // windows: glass, reveals, aluminium frames
    for (const w of WIN) {
      const ss = TS.filter((s) => s >= w.a - 1e-6 && s <= w.b + 1e-6);
      const at = (s) => (s === w.a ? w.sl : 0);
      const out = (s, up, off = 0) => { const y = up ? wt(s) : wb(s), q = s + (up ? at(s) : 0); return [sd * (sideOut(q, y) + off), y, q]; };
      const inn = (s, up) => { const y = up ? wt(s) : wb(s), q = s + (up ? at(s) : 0); return [sd * sideIn(q, y), y, q]; };
      K.band(ss.map((s) => out(s, 0, -0.014)), ss.map((s) => out(s, 1, -0.014)), M.glass, { face: [sd, 0, 0] });
      K.band(ss.map((s) => out(s, 0)), ss.map((s) => inn(s, 0)), C.liner, { face: [0, 1, 0] });
      K.band(ss.map((s) => out(s, 1)), ss.map((s) => inn(s, 1)), C.liner, { face: [0, -1, 0] });
      for (const [s, n] of [[w.a, -1], [w.b, 1]]) K.quad([out(s, 0), out(s, 1), inn(s, 1), inn(s, 0)], C.liner, { face: [0, 0, n] });
      // frame: flat strip 22 mm wide standing 6 mm proud, outside and in
      const W = 0.022;
      for (const [fn, face] of [[(q, y) => sideOut(q, y) + 0.005, 1], [(q, y) => sideIn(q, y) - 0.005, -1]]) {
        const p = (q, y) => [sd * fn(q, y), y, q];
        const bot = ss.map((s) => p(s, wb(s))), botO = ss.map((s) => p(s, wb(s) - W));
        const top = ss.map((s) => p(s + at(s), wt(s))), topO = ss.map((s) => p(s + at(s), wt(s) + W));
        K.band(bot, botO, M.alu, { face: [sd * face, 0, 0] });
        K.band(top, topO, M.alu, { face: [sd * face, 0, 0] });
        K.quad([p(w.a, wb(w.a) - W), p(w.a - W, wb(w.a) - W), p(w.a + w.sl - W, wt(w.a) + W), p(w.a + w.sl, wt(w.a) + W)], M.alu, { face: [sd * face, 0, 0] });
        K.quad([p(w.b, wb(w.b) - W), p(w.b + W, wb(w.b) - W), p(w.b + W, wt(w.b) + W), p(w.b, wt(w.b) + W)], M.alu, { face: [sd * face, 0, 0] });
      }
    }

    // aft face each side of the companionway, outside and in
    const hw = (y) => mix(HATCH.wBot, HATCH.wTop, (y - Y.sill) / (HATCH.top - Y.sill));
    const e = trunkEdge(2.4), th = [0.48, 0.62, e - 0.035];
    const oOut = [[hw(0.8), 0.8], [hw(1.45), topY(2.4, 0.386)], ...th.map((t) => [t, topY(2.4, t)]), [e - 0.007, edgeY(2.4) - 0.006], [sideOut(2.3, 1.2), 1.2], [trunkFoot(2.2), sheer(2.11) + 0.003], [trunkFoot(2.2) - 0.02, 0.8]];
    slope(K, oOut.map(([t, y]) => [sd * t, y]), 0, M.gel2);
    const oIn = [[hw(0.78), 0.78], [hw(1.45), topY(2.4, 0.386)], ...th.map((t) => [t, topY(2.4, t) - 0.02]), ...[1.27, 1.12, 0.985].map((y) => [sideIn(2.3, y) + 0.014, y]), [lin(2.1, 0.97) + 0.015, 0.985], [lin(2.1, 0.78) + 0.015, 0.78]];
    slope(K, oIn.map(([t, y]) => [sd * t, y]), 0.036, C.liner2);
    // jamb, hatchboard channel and teak trim
    const J = [0.8, 1.02, 1.24, 1.452];
    K.band(J.map((y) => [sd * hw(y), y, aftFace(y) - 0.022]), J.map((y) => [sd * hw(y), y, aftFace(y) + 0.05]), C.weathered, { face: [-sd, 0, 0] });
    K.band(J.map((y) => [sd * hw(y), y, aftFace(y) - 0.022]), J.map((y) => [sd * (hw(y) + 0.045), y, aftFace(y) - 0.022]), C.weathered, { face: [0, 0, 1] });
    K.band(J.map((y) => [sd * (hw(y) + 0.045), y, aftFace(y) - 0.022]), J.map((y) => [sd * (hw(y) + 0.045), y, aftFace(y) + 0.002]), C.weathered, { face: [sd, 0, 0] });
    K.band(J.map((y) => [sd * hw(y), y, aftFace(y) + 0.05]), J.map((y) => [sd * (hw(y) + 0.04), y, aftFace(y) + 0.05]), C.weathered, { face: [0, 0, -1] });
    K.band(J.map((y) => [sd * (hw(y) + 0.04), y, aftFace(y) + 0.05]), J.map((y) => [sd * (hw(y) + 0.04), y, aftFace(y) + 0.03]), C.weathered, { face: [sd, 0, 0] });

    // rim of the opening under the pop-top: liner up to the closed lid
    const rs = [2.44, 2.5, 2.56, 2.62, 2.8, 3, 3.3, 3.6, 3.85, POP.s1];
    K.band(rs.map((s) => [sd * popHalf(s), roofIn(s, popHalf(s)) - 0.012, s]), rs.map((s) => [sd * popHalf(s), 1.474, s]), C.liner, { face: [-sd, 0, 0] });
    K.band(rs.map((s) => [sd * popHalf(s), roofIn(s, popHalf(s)) - 0.012, s]), rs.map((s) => [sd * (popHalf(s) + 0.03), roofIn(s, popHalf(s) + 0.03) - 0.012, s]), C.liner, { face: [0, -1, 0] });
    K.band(rs.map((s) => [sd * (popHalf(s) + 0.03), roofIn(s, popHalf(s) + 0.03) - 0.012, s]), rs.map((s) => [sd * (popHalf(s) + 0.03), roofIn(s, popHalf(s) + 0.03) + 0.004, s]), C.liner, { face: [sd, 0, 0] });

    // teak handrail on the cabin top
    const hr = (s) => trunkEdge(s) - 0.062, hs = range(2.5, 4.75, 0.45), y = (s) => topY(s, hr(s));
    for (let i = 0; i < hs.length; i++) {
      const s = hs[i];
      K.box(sd * hr(s) - 0.014, sd * hr(s) + 0.014, s - 0.035, s + 0.035, y(s) - 0.005, y(s) + 0.04, C.weathered);
      if (i) K.rod([sd * hr(hs[i - 1]), y(hs[i - 1]) + 0.045, hs[i - 1] - (i === 1 ? 0.04 : 0)], [sd * hr(s), y(s) + 0.045, s + (i === hs.length - 1 ? 0.04 : 0)], 0.015, C.weathered);
    }
    // the trunk side leans in: ground beneath it so a visitor can step up onto the cabin top
    for (let i = 0; i < 8; i++) {
      const a = 2.2 + i * 0.4, b = a + 0.4;
      ground(K, [[sd * (trunkFoot(a) + 0.01), sheer(a), a], [sd * (trunkFoot(b) + 0.01), sheer(b), b], [sd * (trunkEdge(b) - 0.06), sheer(b), b], [sd * (trunkEdge(a) - 0.06), sheer(a), a]]);
    }
  }
  // forward end of the opening
  const h = popHalf(POP.s1), cols = [-h, -h / 2, 0, h / 2, h];
  K.band(cols.map((t) => [t, roofIn(POP.s1, t) - 0.012, POP.s1]), cols.map((t) => [t, 1.474, POP.s1]), C.liner, { face: [0, 0, 1] });

  buildPopTop(K, M, C);
  buildForeHatch(K, M, C);
}

function buildPopTop(K, M, C) {
  const W = pl([[2.4, 0.645], [3.2, 0.6], [4.12, 0.48]]);
  const top = pl([[2.4, 1.518], [3.1, 1.536], [3.8, 1.52], [4.0, 1.498], [4.07, 1.474], [4.12, 1.452]]);
  const ss = [2.4, 2.6, 2.8, 3.0, 3.25, 3.5, 3.8, 4.0, 4.07, 4.12], SL = 0.385, s1 = 3.0;   // slot under the sliding hatch
  const row = (s, sd) => {
    const w = W(s), y = top(s), foot = Math.max(topY(Math.max(2.43, s), w) - 0.004, 1.2);
    const yy = (t) => Math.max(y - 0.028 * (t / w) ** 2, topY(Math.max(2.43, s), t) - 0.003);
    return [[w, foot], [w - 0.008, Math.max(foot, yy(w) - 0.03)], [w - 0.035, yy(w)], [(w + SL) / 2, yy((w + SL) / 2)], [SL, yy(SL)], [SL / 2, yy(SL / 2)], [0, yy(0)]].map(([t, h]) => V(sd * t, h, s));
  };
  for (const sd of [-1, 1]) {
    K.grid(ss.map((s) => row(s, sd)), M.gel, { flip: sd < 0, walk: true, only: (i, j) => !(j >= 4 && ss[i] < s1 - 1e-6) });
    // underside (headlining of the lid) and the slot's side
    K.quad([[sd * SL, 1.474, 2.4], [sd * 0.66, 1.474, 2.4], [sd * 0.66, 1.474, 4.06], [sd * SL, 1.474, 4.06]], C.liner, { face: [0, -1, 0] });
    K.quad([[sd * SL, 1.474, 2.4], [sd * SL, 1.474, s1], [sd * SL, 1.545, s1], [sd * SL, 1.545, 2.4]], C.weathered, { face: [-sd, 0, 0] });
    K.quad([[sd * (SL + 0.022), 1.49, 2.4], [sd * (SL + 0.022), 1.49, s1], [sd * (SL + 0.022), 1.545, s1], [sd * (SL + 0.022), 1.545, 2.4]], C.weathered, { face: [sd, 0, 0] });
    K.quad([[sd * SL, 1.545, 2.4], [sd * (SL + 0.022), 1.545, 2.4], [sd * (SL + 0.022), 1.545, s1], [sd * SL, 1.545, s1]], C.weathered, { face: [0, 1, 0] });
    K.box(sd * 0.39, sd * 0.43, s1, 3.82, 1.5, 1.549, M.alu);                               // hatch runners
    // aft edge of the lid
    const yE = topY(2.43, 0.645) - 0.004;
    K.quad([[sd * SL, 1.474, 2.4], [sd * 0.645, yE, 2.4], [sd * 0.61, 1.49, 2.4], [sd * SL, 1.545, 2.4]], M.gel, { face: [0, 0, 1] });
    K.quad([[sd * SL, 1.474, 2.4], [sd * 0.645, yE, 2.4], [sd * 0.645, yE, 2.46], [sd * SL, 1.474, 2.46]], M.gel, { face: [0, -1, 0] });
  }
  K.quad([[-SL, 1.474, s1], [SL, 1.474, s1], [SL, 1.474, 4.06], [-SL, 1.474, 4.06]], C.liner, { face: [0, -1, 0] });
  K.quad([[-SL, 1.474, s1], [SL, 1.474, s1], [SL, 1.552, s1], [-SL, 1.552, s1]], C.weathered, { face: [0, 0, 1] });
  // sliding hatch, pushed forward (open)
  K.rbox(-0.405, 0.405, 2.94, 3.76, 1.549, 1.588, M.gel, 0.014, { walk: true });
  K.box(-0.3, 0.3, 2.95, 2.98, 1.588, 1.606, C.weathered);
}

/** Foredeck hatch, flush in the sloping front of the trunk (closed). */
function buildForeHatch(K, M, C) {
  const ss = [5.4, 5.5, 5.65, 5.8, 5.95], w = pl([[5.4, 0.29], [5.95, 0.265]]);
  const patch = (g, y, mat, face, s = ss) => {
    const tt = [-1, -0.5, 0, 0.5, 1];
    K.grid(s.map((q) => tt.map((f) => V(f * (w(q) + g), y(q, f * (w(q) + g)), q))), mat, { face: [0, face, 0] });
  };
  patch(0.012, (s, t) => topY(s, t) + 0.004, M.black, 1, [5.388, ...ss.slice(1, -1), 5.962]);
  patch(0, (s, t) => topY(s, t) + 0.02, M.gel, 1);
  for (const sd of [-1, 1]) K.band(ss.map((s) => [sd * w(s), topY(s, w(s)) + 0.02, s]), ss.map((s) => [sd * w(s), topY(s, w(s)), s]), M.gel, { face: [sd, 0, 0] });
  for (const [s, n] of [[5.4, 1], [5.95, -1]]) K.band([-1, -0.5, 0, 0.5, 1].map((f) => [f * w(s), topY(s, f * w(s)) + 0.02, s]), [-1, -0.5, 0, 0.5, 1].map((f) => [f * w(s), topY(s, f * w(s)), s]), M.gel, { face: [0, 0, n] });
  // inside: teak frame and the lid's white underside
  patch(0.03, (s, t) => roofIn(s, t) - 0.006, C.trim, -1);
  patch(-0.012, (s, t) => roofIn(s, t) - 0.011, M.gel, -1, [5.43, 5.5, 5.65, 5.8, 5.92]);
}
