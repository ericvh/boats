// Cabin trunk: outer moulding, inner liner, windows, pop-top (closed) and sliding hatch (open).

import {
  sheer, trunkFoot, trunkEdge, edgeY, topY, popHalf, aftFace, ROOF, SIDE, POP, TRUNK_END, HATCH, Y, lin,
} from './lines.js';
import * as THREE from 'three';
import { V, bar, pl, mix, range, slope, ground, sweep, studs, fan, turned, dial, panel } from './util.js';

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
    K.grid(O, M.gel, { flip: f, walk: true, only: (i, j) => j >= 5 && !(j >= 8 && inPop(i)) });
    K.grid(I, C.liner, { flip: !f, only: (i, j) => !(j === 1 && inWin(i)) && !(j >= 8 && inPop(i)) });

    for (const w of WIN) windowUnit(K, M, C, sd, w);

    // aft face each side of the companionway, outside and in
    const hw = (y) => mix(HATCH.wBot, HATCH.wTop, (y - Y.sill) / (HATCH.top - Y.sill));
    const e = trunkEdge(2.4), th = [0.48, 0.62, e - 0.035];
    const oOut = [[hw(0.8), 0.8], [hw(1.45), topY(2.4, 0.386)], ...th.map((t) => [t, topY(2.4, t)]), [e - 0.007, edgeY(2.4) - 0.006], ...[edgeY(2.4) - 0.03, wt(2.4), wb(2.4), sheer(2.11) + 0.003].map((y) => [sideOut(Math.max(2.2, aftFace(y)), y), y]), [trunkFoot(2.2) - 0.02, 0.8]];
    slope(K, oOut.map(([t, y]) => [sd * t, y]), 0, M.gel2);
    const oIn = [[hw(0.78), 0.78], [hw(1.45), topY(2.4, 0.386)], ...th.map((t) => [t, topY(2.4, t) - 0.02]), ...[1.27, 1.12, 0.985].map((y) => [sideIn(2.3, y) + 0.014, y]), [lin(2.1, 0.97) + 0.015, 0.985], [lin(2.1, 0.78) + 0.015, 0.78]];
    slope(K, oIn.map(([t, y]) => [sd * t, y]), 0.036, C.liner2);
    // jamb, hatchboard channel and teak trim
    const J = [0.8, 1.02, 1.24, 1.452], Ji = [0.8, 1.01, 1.22, 1.395];   // the inner edge stops under the rim of the opening
    K.band(J.map((y) => [sd * hw(y), y, aftFace(y) - 0.022]), Ji.map((y) => [sd * hw(y), y, aftFace(y) + 0.05]), C.weathered, { face: [-sd, 0, 0] });
    K.band(J.map((y) => [sd * hw(y), y, aftFace(y) - 0.022]), J.map((y) => [sd * (hw(y) + 0.045), y, aftFace(y) - 0.022]), C.weathered, { face: [0, 0, 1] });
    K.band(J.map((y) => [sd * (hw(y) + 0.045), y, aftFace(y) - 0.022]), J.map((y) => [sd * (hw(y) + 0.045), y, aftFace(y) + 0.002]), C.weathered, { face: [sd, 0, 0] });
    K.band(Ji.map((y) => [sd * hw(y), y, aftFace(y) + 0.05]), Ji.map((y) => [sd * (hw(y) + 0.04), y, aftFace(y) + 0.05]), C.weathered, { face: [0, 0, -1] });
    K.band(Ji.map((y) => [sd * (hw(y) + 0.04), y, aftFace(y) + 0.05]), Ji.map((y) => [sd * (hw(y) + 0.04), y, aftFace(y) + 0.03]), C.weathered, { face: [sd, 0, 0] });

    studs(K, [0.9, 1.06, 1.22, 1.38].map((y) => [sd * (hw(y) + 0.022), y, aftFace(y) - 0.0225]), [0, 0.7, -1], 0.005, 0.0015, M.steel);
    studs(K, [0.9, 1.06, 1.22, 1.38].map((y) => [sd * (hw(y) + 0.02), y, aftFace(y) + 0.0505]), [0, -0.7, 1], 0.005, 0.0015, M.steel);

    // rim of the opening under the pop-top: liner up to the closed lid
    const rs = [2.44, 2.5, 2.56, 2.62, 2.8, 3, 3.3, 3.6, 3.85, POP.s1];
    K.band(rs.map((s) => [sd * popHalf(s), roofIn(s, popHalf(s)) - 0.012, s]), rs.map((s) => [sd * popHalf(s), 1.474, s]), C.liner, { face: [-sd, 0, 0] });
    K.band(rs.map((s) => [sd * popHalf(s), roofIn(s, popHalf(s)) - 0.012, s]), rs.map((s) => [sd * (popHalf(s) + 0.03), roofIn(s, popHalf(s) + 0.03) - 0.012, s]), C.liner, { face: [0, -1, 0] });
    K.band(rs.map((s) => [sd * (popHalf(s) + 0.03), roofIn(s, popHalf(s) + 0.03) - 0.012, s]), rs.map((s) => [sd * (popHalf(s) + 0.03), roofIn(s, popHalf(s) + 0.03) + 0.004, s]), C.liner, { face: [sd, 0, 0] });

    // long teak strip across the top of the aft face, each side (parts 41 in the deck drawing; 93667, 94826)
    {
      const ts = range(hw(1.44) + 0.05, e - 0.028, 0.07), yt = (t) => topY(2.4, t) - 0.006, at = (t, dy, o) => { const y = yt(t) + dy; return [sd * t, y, aftFace(y) + o]; };
      const L = (dy, o) => ts.map((t) => at(t, dy, o)), tb = (t) => Math.max(-0.062, edgeY(2.4) - 0.045 - yt(t));
      K.band(L(0, -0.016), ts.map((t) => at(t, tb(t), -0.016)), C.weathered, { face: [0, 0, 1] });
      K.band(L(0, -0.016), L(0, 0.004), C.weathered, { face: [0, 1, 0] });
      K.band(ts.map((t) => at(t, tb(t), -0.016)), ts.map((t) => at(t, tb(t), 0.002)), C.weathered, { face: [0, -1, 0] });
      const te = ts[ts.length - 1]; K.quad([at(te, 0, -0.016), at(te, tb(te), -0.016), at(te, tb(te), 0.002), at(te, 0, 0.002)], C.weathered, { face: [sd, 0, 0] });
      studs(K, [0.46, 0.6, 0.74].map((t) => at(t, -0.03, -0.0165)), [0, 0.7, -1], 0.005, 0.0015, M.steel);
    }

    // teak handrail on the cabin top: seven scalloped bays (93667, 113185)
    const hr = (s) => trunkEdge(s) - 0.062, hs = range(2.46, 4.72, 0.323), y = (s) => topY(s, hr(s)) - 0.003;
    for (let i = 0; i + 1 < hs.length; i++) handrailBay(K, C, [sd * hr(hs[i]), y(hs[i]), hs[i]], [sd * hr(hs[i + 1]), y(hs[i + 1]), hs[i + 1]], i === 0, i === hs.length - 2);

    // moulded cove where the trunk meets the deck
    const cs = [2.14, ...range(2.3, 5.9, 0.3), 6.0, 6.08], yd = (s) => sheer(s) - 0.0015;
    K.grid([(s) => [sideOut(s, sheer(s) + 0.024) + 0.0006, sheer(s) + 0.024], (s) => [trunkFoot(Math.max(2.2, s)) + 0.005, sheer(s) + 0.007], (s) => [trunkFoot(Math.max(2.2, s)) + 0.022, yd(s) + 0.0008]].map((g) => cs.map((s) => { const [t, y] = g(s); return V(sd * t, y, s); })), M.gel, { flip: sd < 0 });

    // below decks: rows of cap nuts under the handrail (113948), and a row along the window line
    studs(K, hs.map((q) => [sd * hr(q), roofIn(q, hr(q)) - 0.001, q]), [0, -1, 0], 0.006, 0.006, M.steel);
    // the trunk side leans in: ground beneath it so a visitor can step up onto the cabin top
    for (let i = 0; i < 10; i++) {
      const a = 2.2 + i * 0.4, b = Math.min(a + 0.4, 6.12);
      ground(K, [[sd * (trunkFoot(a) + 0.01), sheer(a), a], [sd * (trunkFoot(b) + 0.01), sheer(b), b], [sd * (trunkEdge(b) - 0.06), sheer(b), b], [sd * (trunkEdge(a) - 0.06), sheer(a), a]]);
    }
  }
  aftFaceFittings(K, M, C);
  deckheadFittings(K, M, C);
  // forward end of the opening
  const h = popHalf(POP.s1), cols = [-h, -h / 2, 0, h / 2, h];
  K.band(cols.map((t) => [t, roofIn(POP.s1, t) - 0.012, POP.s1]), cols.map((t) => [t, 1.474, POP.s1]), C.liner, { face: [0, 0, 1] });

  buildPopTop(K, M, C);
  buildForeHatch(K, M, C);
}

/** Corners of a window in [s, y], rounded; stations between the corners keep it on the curve of the trunk side. */
function windowPath(w, r) {
  const q = [[w.a, wb(w.a)], [w.b, wb(w.b)], [w.b, wt(w.b)], [w.a + w.sl, wt(w.a)]], arcs = q.map((c, i) => {
    const on = (d) => { const l = Math.hypot(d[0] - c[0], d[1] - c[1]); return [mix(c[0], d[0], r / l), mix(c[1], d[1], r / l)]; }, a = on(q[(i + 3) % 4]), b = on(q[(i + 1) % 4]);
    return [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => [0, 1].map((k) => (1 - u) ** 2 * a[k] + 2 * u * (1 - u) * c[k] + u * u * b[k]));
  });
  const path = [];
  arcs.forEach((arc, i) => {
    path.push(...arc);
    const from = arc[5], to = arcs[(i + 1) % 4][0], inner = TS.filter((s) => s > Math.min(from[0], to[0]) + 0.02 && s < Math.max(from[0], to[0]) - 0.02);
    if (i % 2 === 0) for (const s of from[0] < to[0] ? inner : inner.reverse()) path.push([s, mix(from[1], to[1], (s - from[0]) / (to[0] - from[0]))]);
  });
  path.push(path[0]);
  return { corners: q, arcs, path };
}

/** Fixed window: rounded hole, acrylic, and an aluminium frame screwed on outside and in (113185, 113948, 91064). */
function windowUnit(K, M, C, sd, w) {
  const { corners, arcs, path } = windowPath(w, 0.055), n = path.length;
  const out = ([s, y], off = 0) => [sd * (sideOut(s, y) + off), y, s], inn = ([s, y], off = 0) => [sd * (sideIn(s, y) - off), y, s];
  corners.forEach((c, i) => { fan(K, out(c), arcs[i].map((p) => out(p)), M.gel, [sd, 0.3, 0]); fan(K, inn(c), arcs[i].map((p) => inn(p)), C.liner, [-sd, -0.3, 0]); });
  const ss = TS.filter((s) => s >= w.a - 1e-6 && s <= w.b + 1e-6), q = (s, up) => [s + (up && s === w.a ? w.sl : 0), up ? wt(s) : wb(s)];
  K.window(() => K.band(ss.map((s) => out(q(s, 0), -0.014)), ss.map((s) => out(q(s, 1), -0.014)), M.glass, { face: [sd, 0, 0] }));
  K.band(ss.map((s) => out(q(s, 0), -0.011)), ss.map((s) => out(q(s, 1), -0.011)), C.tint, { face: [sd, 0, 0] });
  // outward offset of the path, for the frame
  const off = (d) => path.map((p, i) => { const a = path[i ? i - 1 : n - 2], b = path[i < n - 1 ? i + 1 : 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d]; });
  const rings = [0, 0.004, 0.02, 0.025].map(off), prof = [-0.012, 0.006, 0.006, 0];
  for (const f of [out, inn]) {
    const P = rings.map((r, k) => r.map((p) => V(...f(p, prof[k]))));
    K.grid(P, M.alu, { flip: (f === out) !== (sd > 0) });
    const heads = []; for (let i = 2; i < n - 1; i += 3) heads.push(f(off(0.012)[i], 0.0062));
    studs(K, heads, [f === out ? sd : -sd, 0, 0], 0.0042, 0.0015, M.black);
  }
  K.grid([path.map((p) => V(...out(p, -0.012))), path.map((p) => V(...inn(p, 0)))], C.liner, { flip: sd > 0 });
}

/** One bay of the handrail: two feet and an arched opening, 22 mm thick. */
function handrailBay(K, C, a, b, first, last) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), H = 0.052, f = 0.032, sh = new THREE.Shape();
  const x0 = first ? -0.045 : 0, x1 = last ? L + 0.045 : L;
  if (first) { sh.moveTo(x0, 0); sh.lineTo(f, 0); } else { sh.moveTo(0, 0); sh.lineTo(f, 0); }
  for (let k = 1; k < 8; k++) { const q = (k / 8) * Math.PI; sh.lineTo(mix(f, L - f, 0.5 - 0.5 * Math.cos(q)), 0.03 * Math.sin(q) ** 0.7); }
  sh.lineTo(L - f, 0); sh.lineTo(x1, 0); if (last) sh.lineTo(x1 - 0.028, H); else sh.lineTo(x1, H); if (first) sh.lineTo(0.028 + x0, H); else sh.lineTo(0, H);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false }); g.translate(0, 0, -0.011);
  const X = V(...b).sub(V(...a)), T = X.clone().normalize(), Zs = new THREE.Vector3().crossVectors(T, new THREE.Vector3(0, 1, 0)).normalize(), Y = new THREE.Vector3().crossVectors(Zs, T);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(T, Y, Zs).setPosition(V(...a)));
  K.add(g, C.weathered);
}

/**
 * Bulkhead compass to starboard of the companionway (92013, 94826 from inside), with its back inside the cabin.
 * The simulator lays a turning card over the painted one. No
 * instruments: the round digital ones in owners' photos (97344, 92013) are later retrofits, not early-1980s fittings.
 */
function aftFaceFittings(K, M, C) {
  const n = [0, 0.573, -0.819], t = 0.565, y = 1.2, at = (o) => [t, y + o * n[1], aftFace(y) + o * n[2]];
  turned(K, at(0), [[0.062, 0], [0.062, 0.012], [0.05, 0.018], [0.05, 0.03]], M.black, { dir: n, seg: 20 });
  dial(K, C, 'compass', at(0.0305), n, 0.05);
  const card = (dt, up) => { const [ct, cy, cs] = at(0.0305); return [ct + dt, cy - up * n[2], cs + up * n[1]]; }, r = 0.044;
  K.screen('compass', [card(-r, -r), card(r, -r), card(r, r), card(-r, r)], [0, n[1], -n[2]]);
  turned(K, at(0.0335), [[0.053, -0.004], [0.053, 0.003], [0.046, 0.006]], M.black, { dir: n, seg: 20 });
  // and to port of it, a small chart plotter of the kind owners add (a retrofit, as the round instruments are), so the helm can see it
  const q = (dt, dy) => [-t + dt, y + dy, aftFace(y + dy) - 0.006];
  K.box(-t - 0.1, -t + 0.1, aftFace(y) - 0.004, aftFace(y) + 0.012, y - 0.075, y + 0.075, M.black);
  K.quad([q(-0.088, -0.064), q(0.088, -0.064), q(0.088, 0.064), q(-0.088, 0.064)], M.black, { face: [0, n[1], -n[2]], screen: 'chart' });
  turned(K, [t, y, aftFace(y) + 0.037], [[0.045, 0], [0.045, 0.02], [0.036, 0.028], [0.001, 0.028]], M.black, { dir: [0, -0.573, 0.819], seg: 14 });
}

/** Pop-top hardware seen from below, and the moulded rib ahead of the opening (91064, 97344). */
function deckheadFittings(K, M, C) {
  // rib: a half-round moulding right across the deckhead, just aft of the main bulkhead
  const ts = range(-0.62, 0.62, 0.124), rib = [[-0.035, 0], [-0.022, -0.016], [0, -0.022], [0.022, -0.016], [0.035, 0]];
  K.grid(rib.map(([ds, dy]) => ts.map((t) => V(t, roofIn(4.24, t) + dy + 0.001, 4.24 + ds))), C.liner, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) {
    const e = (s) => popHalf(s) + 0.017, yy = (s) => roofIn(s, popHalf(s) + 0.017) - 0.0125;
    studs(K, range(2.7, 3.95, 0.18).map((s) => [sd * e(s), yy(s), s]), [0, -1, 0], 0.0055, 0.003, M.steel);
    // folded legs of the pop-top: a tube each end of the opening, on its pivot bracket
    for (const [a, b] of [[2.72, 3.0], [3.55, 3.85]]) {
      const p = (s) => [sd * (popHalf(s) - 0.012), 1.438, s];
      K.rod(p(a), p(b), 0.0085, M.alu); K.box(p(b)[0] - 0.008, p(b)[0] + 0.008, b - 0.02, b + 0.02, 1.424, 1.466, M.steel); studs(K, [[p(b)[0] - sd * 0.0085, 1.438, b]], [-sd, 0, 0], 0.007, 0.004, M.steel);
    }
    // dog that holds the lid down
    const s = 3.42, t = sd * (popHalf(s) - 0.004);
    K.box(t - 0.006, t + 0.006, s - 0.013, s + 0.013, 1.418, 1.458, M.steel); sweep(K, [[t - sd * 0.008, 1.425, s], [t - sd * 0.03, 1.412, s], [t - sd * 0.036, 1.385, s]], 0.004, M.steel, { seg: 6 }); turned(K, [t - sd * 0.036, 1.365, s], [[0.008, 0], [0.01, 0.01], [0.005, 0.022]], M.black, { seg: 8 });
  }
  studs(K, range(-0.33, 0.33, 0.165).map((t) => [t, roofIn(4.09, t) - 0.0005, 4.09]), [0, -1, 0], 0.0055, 0.003, M.steel);
}

const SLIDE = { w: 0.386, s0: 2.95, s1: 3.9 };                                   // sliding hatch, pushed forward (open)
const slideY = (s, t) => 1.603 - 0.03 * (t / SLIDE.w) ** 2 - 0.012 * Math.max(0, (s - 3.7) / 0.2) ** 2 + (s > 3.24 && s < 3.33 ? 0.005 : 0) + (s > 3.55 && s < 3.64 ? 0.005 : 0);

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
    K.band([2.4, 3.2, 4.06].map((s) => [sd * SL, 1.474, s]), [2.4, 3.2, 4.06].map((s) => [sd * (W(s) - 0.012), 1.474, s]), C.liner, { face: [0, -1, 0] });
    K.quad([[sd * SL, 1.474, 2.4], [sd * SL, 1.474, s1], [sd * SL, 1.545, s1], [sd * SL, 1.545, 2.4]], C.weathered, { face: [-sd, 0, 0] });
    // teak runner each side of the sliding hatch, the length of its travel (93667, 105854)
    bar(K, sd * 0.3855, sd * 0.43, 2.385, 3.86, 1.492, 1.572, C.weathered, 0.006);
    // rubber seal between lid and cabin top
    K.band(ss.map((s) => [sd * (W(s) + 0.003), row(s, 1)[0].y + 0.011, s]), ss.map((s) => [sd * (W(s) + 0.004), row(s, 1)[0].y, s]), M.black, { face: [sd, 0, 0] });
    // aft edge of the lid
    const yE = topY(2.43, 0.645) - 0.004;
    fan(K, [sd * SL, 1.474, 2.4], [...row(2.4, sd).slice(0, 5).map((v) => [v.x, v.y, 2.4]), [sd * SL, 1.545, 2.4]], M.gel, [0, 0, 1]);
    K.quad([[sd * SL, 1.474, 2.4], [sd * 0.645, yE, 2.4], [sd * 0.645, yE, 2.46], [sd * SL, 1.474, 2.46]], M.gel, { face: [0, -1, 0] });
  }
  K.quad([[-SL, 1.474, s1], [SL, 1.474, s1], [SL, 1.474, 4.06], [-SL, 1.474, 4.06]], C.liner, { face: [0, -1, 0] });
  K.quad([[-SL, 1.474, s1], [SL, 1.474, s1], [SL, 1.566, s1], [-SL, 1.566, s1]], C.weathered, { face: [0, 0, 1] });
  // sliding hatch: cambered, with two raised ribs across it and a curved teak beam and grab handle at its aft end (93667)
  const hs = [2.95, 3.1, 3.235, 3.245, 3.325, 3.335, 3.545, 3.555, 3.635, 3.645, 3.75, 3.83, SLIDE.s1], ht = range(-1, 1, 0.25), e = SLIDE.w;
  const slide = (d) => {
    K.grid(hs.map((s) => ht.map((f) => V(f * e, slideY(s, f * e), s + d))), M.gel, { face: [0, 1, 0], walk: true });
    for (const sd of [-1, 1]) K.band(hs.map((s) => [sd * e, slideY(s, e), s + d]), hs.map((s) => [sd * e, 1.535, s + d]), M.gel, { face: [sd, 0, 0] });
    K.band(ht.map((f) => [f * e, slideY(SLIDE.s1, f * e), SLIDE.s1 + d]), ht.map((f) => [f * e, 1.49, SLIDE.s1 + d]), M.gel, { face: [0, 0, -1] });
    K.quad([[-e, 1.545, 2.95 + d], [e, 1.545, 2.95 + d], [e, 1.545, 3.0 + d], [-e, 1.545, 3.0 + d]], C.liner, { face: [0, -1, 0] });
    panel(K, [...ht.map((f) => [f * 0.398, slideY(2.95, f * e) + 0.007]), [0.39, 1.545], [0.2, 1.551], [0, 1.553], [-0.2, 1.551], [-0.39, 1.545]], 2.922 + d, 2.95 + d, C.weathered);
    sweep(K, [[-0.15, 1.583, 2.906], [-0.1, 1.586, 2.897], [0, 1.587, 2.892], [0.1, 1.586, 2.897], [0.15, 1.583, 2.906]].map(([t, y, s]) => [t, y, s + d]), (f) => 0.0135 + 0.005 * Math.sin(f * Math.PI), C.trim, { caps: true });
    for (const t of [-0.1, 0.1]) K.rod([t, 1.585, 2.9 + d], [t, 1.585, 2.93 + d], 0.01, C.weathered);
  };
  K.ajar(() => slide(0));
  K.shut(() => { // drawn aft, with the three teak hatchboards in
    slide(-0.53); const hw = (y) => mix(HATCH.wBot, HATCH.wTop, (y - Y.sill) / (HATCH.top - Y.sill)), row = (y, o) => [-1, 1].map((sd) => V(sd * hw(y), y, aftFace(y) + o));
    K.grid([0.8, 1.15, 1.56].map((y) => row(y, 0)), C.teak, { face: [0, 0, 1] });
    for (const y of [1.04, 1.29]) K.grid([y, y + 0.008].map((h) => row(h, -0.002)), M.black, { face: [0, 0, 1] });
  }, [0, Y.sill, 2.4]);
}

/** Foredeck hatch in the sloping front of the trunk (closed): rounded lid with non-skid, hinged aft (106895, 113948). */
function buildForeHatch(K, M, C) {
  const A = 5.4, B = 5.95, w = pl([[A, 0.29], [B, 0.265]]);
  const hf = (s, g, r) => { const a = A - g, b = B + g, d = Math.min(s - a, b - s); return w(s) + g - (d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0); };
  const rows = (g, r) => { const a = A - g, b = B + g; return [a, a + r * 0.12, a + r * 0.4, a + r, 5.5, 5.6, 5.72, 5.84, b - r, b - r * 0.4, b - r * 0.12, b].sort((x, y) => x - y); };
  const tt = [-1, -0.5, 0, 0.5, 1];
  const patch = (g, r, y, mat, face) => K.grid(rows(g, r).map((q) => tt.map((f) => V(f * hf(q, g, r), y(q, f * hf(q, g, r)), q))), mat, { face: [0, face, 0] });
  const skirt = (g, r, h0, h1, mat) => { for (const sd of [-1, 1]) { const q = rows(g, r); K.band(q.map((s) => [sd * hf(s, g, r), topY(s, hf(s, g, r)) + h1, s]), q.map((s) => [sd * hf(s, g, r), topY(s, hf(s, g, r)) + h0, s]), mat, { face: [sd, 0, 0] }); } };
  const ends = (g, r, h0, h1, mat) => { for (const [s, n] of [[A - g, 1], [B + g, -1]]) { const h = hf(s, g, r); K.band(tt.map((f) => [f * h, topY(s, f * h) + h1, s]), tt.map((f) => [f * h, topY(s, f * h) + h0, s]), mat, { face: [0, 0, n] }); } };
  patch(0.05, 0.07, (s, t) => topY(s, t) + 0.012, M.gel, 1); skirt(0.05, 0.07, -0.002, 0.012, M.gel); ends(0.05, 0.07, -0.002, 0.012, M.gel);   // moulded upstand
  patch(0.008, 0.06, (s, t) => topY(s, t) + 0.0155, M.black, 1);                                                                                 // gasket line
  patch(0, 0.055, (s, t) => topY(s, t) + 0.032, M.gel, 1); skirt(0, 0.055, 0.013, 0.032, M.gel); ends(0, 0.055, 0.013, 0.032, M.gel);
  patch(-0.035, 0.04, (s, t) => topY(s, t) + 0.0345, C.skid, 1);
  for (const t of [-0.19, 0.19]) {                                                                                                                  // hinges, and the bolts of the two latches
    const y = topY(5.4, t) + 0.034; K.box(t - 0.012, t + 0.012, 5.35, 5.45, y - 0.014, y + 0.006, M.steel); K.rod([t - 0.02, y + 0.006, 5.385], [t + 0.02, y + 0.006, 5.385], 0.007, M.steel);
    studs(K, [-0.025, 0.02].map((d) => [t + d, topY(5.9, t) + 0.0345, 5.9]), [0, 1, 0], 0.007, 0.004, M.steel);
  }
  // inside: white frame and lid with the latches (106895)
  patch(0.03, 0.06, (s, t) => roofIn(s, t) - 0.006, M.gel, -1);
  patch(-0.012, 0.05, (s, t) => roofIn(s, t) - 0.011, C.liner, -1);
  for (const sd of [-1, 1]) {
    const t = sd * 0.2, y = roofIn(5.9, 0.2) - 0.014; K.box(t - 0.04, t + 0.04, 5.885, 5.91, y - 0.008, y, M.steel); K.box(t - 0.035, t + 0.015, 5.872, 5.884, y - 0.014, y - 0.006, M.black);
  }
}
