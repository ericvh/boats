// The X54's own exterior parts: hardtop over the helm, solar panels, davits, black rig with its
// in-boom furler, and the position of the saloon hatches. Everything else comes from ../xquisitex5/exterior.js.
// Positions come from four builder's renders (June 2024) through matched cameras, checked against photos of
// a real X54 (Hancock 3.0) and the plan shown on her control screen. See NOTES.md.

import { Y, TAIL, Do, sheer, yEdge, winHi, tSide, tEdge, roofY, lerp, smooth, spline } from './lines.js';
import { range, rectOutline, panel, skin } from '../xquisitex5/util.js';
import { roofPlan, davits as davits5 } from '../xquisitex5/exterior.js';

/** Saloon hatches [f0, f1, s0, s1] (f = fraction of the roof half-width), from render 04. */
export const ROOF = roofPlan([[0.56, 0.79, 7.2, 7.7], [0.48, 0.7, 9.2, 9.65], [-0.7, -0.48, 9.2, 9.65]],
  [-1, -0.88, -0.7, -0.6, -0.48, -0.3, -0.15, 0, 0.15, 0.32, 0.48, 0.56, 0.7, 0.79, 0.9, 1]);

const UP = [0, 1, 0], DOWN = [0, -1, 0];

function solar(K, M, F) {
  // ---- wing carried aft of the hardtop: five panels between black ribs, arched across the beam
  const s0 = 1.12, s1 = 2.6, half = (s) => lerp(2.62, 2.4, smooth(2.2, 2.6, s));
  const y = (t, s) => lerp(3.76, 3.7, (s - s0) / (s1 - s0)) - 0.3 * (t / 2.62) ** 2;
  const ss = [s0, 1.6, 2.2, 2.4, s1], fs = range(-1, 1, 0.125), map = (d) => (s, f) => [f * half(s), y(f * half(s), s) - d, s];
  skin(K, ss, fs, map(0), F.black, UP); skin(K, ss, fs, map(0.13), F.black, DOWN);
  K.band(fs.map((f) => map(0)(s0, f)), fs.map((f) => map(0.16)(s0, f)), F.black);
  for (const f of [-1, 1]) K.band(ss.map((s) => map(0)(s, f)), ss.map((s) => map(0.16)(s, f)), F.black);
  K.band(fs.map((f) => map(0)(s1, f)), fs.map((f) => { const t = f * tEdge(2.85); return [t, roofY(t, 2.85), 2.85]; }), M.gel, { face: UP }); // moulding down to the roof
  for (let i = 0; i < 5; i++) {
    const c = (i - 2) * 0.9;
    skin(K, [s0 + 0.1, s1 - 0.08], range(c - 0.41, c + 0.41, 0.205), (s, t) => [t, y(t, s) + 0.014, s], M.solar, UP);
  }
  // ---- panels lying on the coachroof
  const lay = (t0, t1, a, b) => skin(K, range(a, b, 0.5), range(t0, t1, 0.25), (s, t) => [t, roofY(t, s) + 0.014, s], M.solar, UP);
  lay(-2.1, 2.1, 3.2, 3.75);
  for (const p of [[1.3, 1.98, 4.1, 5.62], [1.28, 1.96, 5.7, 7.12], [0.48, 1.16, 4.1, 5.62], [0.46, 1.14, 5.7, 7.12], [0.3, 0.98, 7.76, 9.12], [1.1, 1.78, 7.76, 9.12], [0.32, 1.62, 9.72, 10.14], [-1.62, -0.32, 9.72, 10.14]]) lay(...p);

  // ---- dark band under the edge of the roof
  for (const sd of [-1, 1]) for (const [a, b] of sd < 0 ? [[2.86, 4.2], [6.95, 11.7]] : [[2.86, 11.7]]) {
    const r = range(a, b, 0.3), h = (s) => Math.min(0.13, Math.max(0.02, (yEdge(s) - (s > 6.5 ? winHi(s) : 3)) * 0.6)), p = (s, yy) => [sd * (tSide(s, yy) + 0.008), yy, s];
    K.band(r.map((s) => p(s, yEdge(s))), r.map((s) => p(s, yEdge(s) - h(s))), F.black);
  }
}

function davits(K, M, F) {
  davits5(K, M, F, [[1.3, 1.25], [1.2, 1.75], [1.05, 2.15], [0.78, 2.42], [0.4, 2.56], [0, 2.6], [-0.4, 2.58]], 1.25);
  // transom moulding that runs up to the sunbed, with the davits standing against it (photos 02 and 04)
  const tail = spline(TAIL), bed = spline([[0, 1.02], [1, 1.07], [1.5, 1.13], [1.9, 1.3]]), ts = range(-1.9, 1.9, 0.19);
  for (const [a, b] of [[[1.61, (t) => bed(t) + 0.02], [1.5, (t) => lerp(bed(t), tail(t), 0.55)]], [[1.5, (t) => lerp(bed(t), tail(t), 0.55)], [Y.sole - 0.002, (t) => tail(t) + 0.004]]]) {
    K.band(ts.map((t) => [t, a[0], a[1](Math.abs(t))]), ts.map((t) => [t, b[0], b[1](Math.abs(t))]), M.gel, { face: [0, 0.4, 1] });
  }
  for (const sd of [-1, 1]) K.quad([[sd * 1.9, Y.sole, 1.31], [sd * 1.9, 1.61, 1.31], [sd * 1.9, 1.5, lerp(bed(1.9), tail(1.9), 0.55)], [sd * 1.9, Y.sole, tail(1.9)]], M.gel2);
  // solar panel on top of the davits, over the dinghy: five modules, as in render 02 and on Hancock 3.0's plan
  K.box(-1.66, 1.66, -0.46, 0.96, 2.67, 2.71, F.black);
  for (let i = 0; i < 5; i++) { const t = -1.64 + i * 0.658; K.box(t, t + 0.646, -0.44, 0.94, 2.71, 2.716, M.solar); }
}

/** Fixed hardtop over the helm on four legs, with a hatch, solar on top and a framed windscreen. */
function helmTop(K, M, F) {
  const low = 4.02, top = 4.13;                                  // top traced at 4.06-4.13
  const plan = [[-2.62, 4.62], [-2.28, 4.3], [-0.85, 4.3], [-0.52, 4.6], [-0.52, 6.1], [-0.95, 6.68], [-1.95, 6.68], [-2.62, 6.1]];
  const hatch = [[-1.87, 5.16], [-1.37, 5.16], [-1.37, 5.75], [-1.87, 5.75]], inset = (k) => plan.map(([t, s]) => [-1.57 + (t + 1.57) * k, 5.49 + (s - 5.49) * k]);
  K.prism(plan, low + 0.02, top, F.black, { holes: [hatch] });
  K.prism(inset(0.95), low, low + 0.02, M.gel, { holes: [hatch] });
  K.prism(inset(0.9), top, top + 0.006, M.solar, { holes: [hatch] });
  K.quad(hatch.map(([t, s]) => [t, top, s]), M.glass, { face: UP });
  for (const [t, s] of [[-2.2, 5.45], [-0.95, 5.45]]) K.box(t - 0.06, t + 0.06, s - 0.06, s + 0.06, low - 0.008, low, M.lamp);

  // inboard side: two broad black legs down to the roof
  for (const leg of [[[4.36, low + 0.03], [4.66, low + 0.03], [4.86, 3.5], [4.62, 3.5]], [[6.1, low + 0.03], [6.4, low + 0.03], [6.98, 3.45], [6.72, 3.45]]]) {
    for (const [t, f] of [[-0.62, -1], [-0.55, 1]]) panel(K, leg, [], (s, y) => [t, y, s], F.black, [f, 0, 0]);
    const loop = [...leg, leg[0]]; K.band(loop.map(([s, y]) => [-0.62, y, s]), loop.map(([s, y]) => [-0.55, y, s]), F.black);
  }
  // outboard side: steel pair aft, black strut forward
  for (const d of [0, 0.1]) K.rod([-2.3 + d, low + 0.03, 4.4], [-2.27 + d, 3.31, 4.15], 0.018, M.steel);
  K.rod([-2.5, low + 0.03, 6.12], [-2.24, 3.34, 6.72], 0.03, F.black);

  // windscreen between the console and the hardtop: raked panes in black frames (photos 09 and 23)
  const w0 = [[-2.3, 3.44, 6.28], [-2.12, 3.58, 6.72], [-1.6, 3.6, 6.86], [-1.1, 3.6, 6.8], [-0.95, 3.56, 6.36]];
  const w1 = [[-2.44, low, 5.95], [-2.08, low, 6.42], [-1.6, low, 6.52], [-1.02, low, 6.45], [-0.72, low, 6.05]];
  K.band(w0, w1, M.glass);
  K.pipe(w0, 0.018, F.black); K.pipe(w1, 0.018, F.black);
  w0.forEach((p, i) => K.rod(p, w1[i], 0.02, F.black));
}

/** Helm instruments: 19-inch display (published), a row of four above it, engine lever and remote (photo 08). */
function dash(put, M, F) {
  put(-2.06, -1.3, 0.02, 0.98, 0.006, F.charcoal);
  put(-1.93, -1.45, 0.05, 0.62, 0.014, M.appliance, 'chart');
  put(-1.41, -1.33, 0.12, 0.5, 0.016, M.appliance); put(-2.03, -1.96, 0.2, 0.55, 0.03, M.steel);
  for (let i = 0; i < 4; i++) put(-1.93 + i * 0.155, -1.8 + i * 0.155, 0.71, 0.94, 0.014, M.appliance, 'num');
}

function rig(K, M, F) {
  const foot = [0, roofY(0, 9.97), 9.97], head = [0, 24, 8.6];              // air draft 24 m, published; rake as on the X5 Plus
  const at = (h) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, lerp(foot[2], head[2], f)]; };
  K.rod(foot, head, 0.145, F.spar, { seg: 18, r2: 0.1 });
  K.box(-0.2, 0.2, 9.76, 10.16, foot[1] - 0.03, foot[1] + 0.04, F.spar);
  // in-boom furler: level, 0.47 m deep, 2.06 to 9.65 m from the stern (render 03)
  const b0 = 9.65, b1 = 2.06, rod = (s, yy, e, r, mat) => K.rod([0, yy, s], [0, yy, e], r, mat, { seg: 20 });
  K.as('boom', () => {
    for (const yy of [4.605, 4.685, 4.765]) rod(b0, yy, b1, 0.165, F.boom);
    K.rod([0, 4.66, b0], [0, 4.66, 9.8], 0.05, F.spar);
  });
  K.as('mainStow', () => {
    for (const d of [0, 0.004]) K.quad(d ? [[d, 4.92, 9.72], [d, 4.92, 8.6], [d, 6.2, 9.68], [d, 4.93, 8.6]] : [[0, 4.92, 9.72], [0, 6.2, 9.68], [0, 4.93, 8.6], [0, 4.92, 8.6]], F.sail);
  });
  K.as('boom', () => {
    K.rod([0, 3.4, 9.85], [0, 4.46, 8.35], 0.045, F.spar);                                                                    // rigid vang
  });
  for (const sd of [-1, 1]) {
    const plateAt = [sd * (Do(8.35) - 0.06), sheer(8.35) + 0.03, 8.35], root = at(13.4), tip = [sd * 1.35, 13.5, root[2] - 0.55];
    K.rod(root, tip, 0.035, F.spar);
    K.rod(plateAt, tip, 0.006, M.steel); K.rod(tip, at(22.6), 0.006, M.steel); K.rod(plateAt, at(13.2), 0.006, M.steel);
    K.as('mainStow', () => {
      K.rod([sd * 0.08, 4.46, 2.85], [sd * 0.4, roofY(0.4, 2.95) + 0.05, 2.95], 0.007, M.rope);                             // mainsheet
    });
  }
  K.box(-1.2, 1.2, 2.9, 3.0, roofY(0.6, 2.95), roofY(0.6, 2.95) + 0.07, M.black);                                          // traveller
  // three headsails rolled on their stays, as in renders 02 and 04
  const deck = sheer(14.6);
  for (const [s, y0, h, r] of [[14.35, deck + 0.35, 19.6, 0.055], [14.98, deck + 0.4, 20.9, 0.07], [15.85, 1.95, 22.4, 0.05]]) {
    const tack = [0, y0, s], top = at(h), al = (f) => tack.map((v, i) => lerp(v, top[i], f));
    K.rod([0, s > 15.5 ? 1.75 : deck, s + 0.01], tack, 0.012, M.steel); K.rod(tack, top, 0.005, M.steel);
    K.rod(al(0), al(0.01), r + 0.035, M.black, { seg: 14 }); K.as(s < 14.5 ? 'jibStow_jib' : s < 15.5 ? 'jibStow_genoa' : 'jibStow_code65', () => { K.rod(al(0.015), al(0.95), r, F.sail, { seg: 12, r2: r * 0.6 }); });
  }
  for (const sd of [-1, 1]) K.rod([sd * 0.42, 1.7, 15.12], [0, 2.75, 15.45], 0.022, F.spar);
  K.rod([0, 2.75, 15.45], [0, 1.78, 15.9], 0.016, M.steel);
}

export const EXTERIOR = { roof: ROOF, solar, davits, helmTop, dash, rig };
