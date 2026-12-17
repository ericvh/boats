// Hardtop, saloon glazing, forward cockpit, aft cockpit with its furniture, tiller chairs, foredeck gear.

import { lerp } from '../../kit.js';
import { range, uniq, roundPoly, shell, fence, scatter } from './util.js';
import { Y, Do, sheer, FOOT, HEAD, ROOF, roofU, roofY, ceilY, pitU } from './lines.js';
import { bulwark, inBulwark } from './hull.js';

const SKY = { s0: 6.15, s1: 7.3, t: 0.95 };       // the big opening hatch over the saloon
export const DOOR = { t0: -1.0, t1: -0.07, s: 5.0 };

export function buildDeckhouse(K, M) {
  hardtop(K, M);
  glazing(K, M);
  aftBulkhead(K, M);
  forwardCockpit(K, M);
  cockpit(K, M);
  for (const sd of [-1, 1]) { tillerChair(K, M, sd); deckGear(K, M, sd); }
  foredeck(K, M);
}

// ------------------------------------------------------------------ hardtop

function hardtop(K, M) {
  const ss = uniq([...range(ROOF[0], ROOF[1], 0.35), 1.52, 1.65, 2.3, 3, 3.5, 5, SKY.s0, SKY.s1, 7.5, 7.8, 8.05, 8.14, 8.15, 8.25, 8.36]);
  const ts = (s) => { const e = roofU(s), m = Math.min(1.1, e - 0.02); return [-e, -e + 0.04, lerp(-e, -m, 0.5), -m, -SKY.t, -0.45, 0, 0.45, SKY.t, m, lerp(e, m, 0.5), e - 0.04, e]; };
  const open = (i, j) => (ss[i] >= SKY.s0 - 1e-6 && ss[i + 1] <= SKY.s1 + 1e-6 && j >= 4 && j <= 7) || (ss[i] >= 8.15 - 1e-6 && j >= 3 && j <= 8);
  shell(K, ss.map((s) => ts(s).map((t) => [t, roofY(t, s), s])), [0, 1, 0], (i, j) => (open(i, j) ? null : M.roof));
  shell(K, ss.map((s) => ts(s).map((t) => [t, ceilY(t, s), s])), [0, -1, 0], (i, j) => (open(i, j) ? null : M.gel));
  // fascia round the edge: navy above, black lip below
  for (const sd of [-1, 1]) K.band(ss.map((s) => [sd * roofU(s), roofY(roofU(s), s), s]), ss.map((s) => [sd * (roofU(s) - 0.03), ceilY(roofU(s), s), s]), M.black, { face: [sd, 0, 0] });
  const ta = range(-1.4, 1.4, 0.35), end = (s, l, face) => K.band(l.map((t) => [t, roofY(t, s), s]), l.map((t) => [t, ceilY(t, s), s]), M.black, { face });
  end(ROOF[0], ta, [0, 0, 1]); end(8.15, range(-1.1, 1.1, 0.275), [0, 0, -1]);
  for (const sd of [-1, 1]) {
    end(ROOF[1], [sd * 1.1, sd * 1.15], [0, 0, -1]);
    K.band([[sd * 1.1, roofY(1.1, 8.15), 8.15], [sd * 1.1, roofY(1.1, 8.42), 8.42]], [[sd * 1.1, ceilY(1.1, 8.15), 8.15], [sd * 1.1, ceilY(1.1, 8.42), 8.42]], M.black, { face: [-sd, 0, 0] });
  }
  // sliding glass roof hatch: deep white reveal, black frame, tinted pane
  const { s0, s1, t } = SKY, y1 = roofY(0, 6.7) + 0.05, loop = [[-t, s0], [t, s0], [t, s1], [-t, s1], [-t, s0]];
  K.band(loop.map(([a, s]) => [a, ceilY(a, s) - 0.004, s]), loop.map(([a, s]) => [a, y1, s]), M.liner2);
  for (const [a0, a1, b0, b1] of [[-t - 0.06, -t + 0.03, s0 - 0.06, s1 + 0.06], [t - 0.03, t + 0.06, s0 - 0.06, s1 + 0.06], [-t, t, s0 - 0.06, s0 + 0.03], [-t, t, s1 - 0.03, s1 + 0.06]]) K.box(a0, a1, b0, b1, y1 - 0.06, y1, M.gel);
  K.box(-t, t, s0, s1, y1 - 0.025, y1 - 0.015, M.glass);
  for (const sd of [-1, 1]) K.box(sd * 0.71, sd * 0.79, 4.55, s0 - 0.06, roofY(0.75, 5.3) - 0.01, roofY(0.75, 5.3) + 0.03, M.gel);   // hatch runners
  // downlights over the cockpit
  for (const [a, s] of [[-1.3, 2.5], [1.3, 2.5], [-1.5, 3.7], [0, 3.7], [1.5, 3.7], [0, 2.2]]) K.rod([a, ceilY(a, s) - 0.006, s], [a, ceilY(a, s) + 0.002, s], 0.04, M.lamp, { seg: 14 });
}

// ------------------------------------------------------------------ glazing

function glazing(K, M) {
  const yF = Y.foot, yH = (u, s) => ceilY(u, s) + 0.01;
  for (const sd of [-1, 1]) {
    const foot = FOOT.map(([u, s]) => [sd * u, yF, s]), head = HEAD.map(([u, s]) => [sd * u, yH(u, s), s]);
    K.band(foot, head, M.glass);
    const mid = (i, f, lift = 0) => foot[i].map((v, k) => lerp(v, head[i][k], f) + (k === 0 ? sd * lift : 0));
    // frames: raked corner pillar, aft post, sill bead, forward edge beside the pit
    const bar = (a, b, w, d = 0.05) => K.band([[a[0], a[1], a[2] - w / 2], [b[0], b[1], b[2] - w / 2]], [[a[0], a[1], a[2] + w / 2], [b[0], b[1], b[2] + w / 2]], M.black2, { d });
    for (const off of [-0.02, 0.02]) {
      const p = (q) => [q[0] + sd * off, q[1], q[2]];
      bar(p(mid(3, 0)), p(mid(3, 1)), 0.13);
      bar(p(mid(0, 0)), p(mid(0, 1)), 0.1);
    }
    K.pipe(foot.map(([t, y, s]) => [t, y + 0.015, s]), 0.022, M.black, { seg: 6 });
    K.rod(mid(11, 0), mid(11, 1), 0.035, M.black, { seg: 8 });
    // white moulding the glass stands on
    const out = (i, d) => { const a = FOOT[Math.max(0, i - 1)], b = FOOT[Math.min(FOOT.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = FOOT[i]; return [p[0] + (d * (b[1] - a[1])) / l, p[1] - (d * (b[0] - a[0])) / l]; };
    const rail = (d, y) => FOOT.map((_, i) => { const [u, s] = out(i, d); return [sd * u, y, s]; });
    K.band(rail(0.13, 1.9), rail(0.05, yF - 0.01), M.gel2); K.band(rail(0.05, yF - 0.01), rail(0, yF), M.gel2);

    // triangular window between the saloon wing and the forward cockpit
    const a = [sd * 1.35, yF, 9.5], b = [sd * 1.08, yF, 7.98], c = [sd * 1.08, yH(1.08, 7.98), 7.98], d = [sd * 1.15, yH(1.15, 8.35), 8.35];
    K.quad([a, b, c, d], M.glass);
    K.rod(a, b, 0.022, M.black, { seg: 6 });
    // door posts and header of the helm bulkhead
    K.box(sd * 1.04, sd * 1.13, 7.93, 8.02, Y.sole, 2.9, M.black);
    K.box(sd * 0.4, sd * 0.47, 7.82, 7.9, Y.sole, 2.92, M.black);
    K.rod([sd * 1.08, 2.86, 7.98], [sd * 0.42, 2.9, 7.86], 0.04, M.black, { seg: 6 });
    K.rod([sd * 1.08, 0.965, 7.98], [sd * 0.42, 0.965, 7.86], 0.018, M.steel, { seg: 6 });
    // the glazed doors, shown folded back against the sides of the forward cockpit
    const dr = [[sd * 1.09, 8.03], [sd * 1.2, 8.63]];
    const at = (f, y) => [lerp(dr[0][0], dr[1][0], f) - sd * 0.035, y, lerp(dr[0][1], dr[1][1], f)];
    K.quad([at(0, 1.02), at(1, 1.02), at(1, 2.78), at(0, 2.78)], M.glass);
    K.pipe([at(0, 1.0), at(1, 1.0), at(1, 2.8), at(0, 2.8), at(0, 1.0)], 0.024, M.black, { seg: 6 });
    K.rod(at(0.9, 1.85), at(0.9, 2.02), 0.013, M.steel);
  }
  // pane ahead of the helm
  K.quad([[-0.42, 1.7, 7.87], [0.42, 1.7, 7.87], [0.42, 2.9, 7.87], [-0.42, 2.9, 7.87]], M.glass);
  K.box(-0.42, 0.42, 7.85, 7.9, Y.sole, 1.7, M.black);
  K.box(-0.42, 0.42, 7.84, 7.9, 2.86, 2.93, M.black);
}

/** Saloon aft bulkhead: sliding door, fixed panes, and the two galley windows that hinge up into the cockpit. */
function aftBulkhead(K, M) {
  const s = DOOR.s, lo = 1.86, frame = (a, b, y0, y1, d = 0.035) => K.box(a, b, s - d, s + d, y0, y1, M.black);
  const top = (t) => ceilY(t, s) - 0.005;
  // solid lower part on either side of the door: white outside, joinery inside
  for (const [a, b] of [[-2.0, DOOR.t0], [DOOR.t1, 2.0]]) {
    K.quad([[a, Y.sole, s - 0.03], [b, Y.sole, s - 0.03], [b, lo, s - 0.03], [a, lo, s - 0.03]], M.gel, { face: [0, 0, 1] });
    K.quad([[a, Y.sole, s + 0.03], [b, Y.sole, s + 0.03], [b, lo, s + 0.03], [a, lo, s + 0.03]], M.wal, { face: [0, 0, -1] });
  }
  for (const sd of [-1, 1]) {                        // under the side glass, above the aft-cabin deckhead
    K.side(sd).sheet(s + 0.03, [[2.0, 1.28], [2.07, 1.28], [2.07, 1.84], [2.8, 1.84], [2.8, 2.04], [2.0, 2.04]], M.wal2);
    K.quad([[sd * 2.0, 1.84, s - 0.03], [sd * 2.82, 1.84, s - 0.03], [sd * 2.8, 2.06, s - 0.03], [sd * 2.0, 2.06, s - 0.03]], M.gel2);
    // raked outer pane
    K.quad([[sd * 1.93, lo + 0.06, s], [sd * 2.78, 2.04, s], [sd * 2.49, top(2.49), s], [sd * 1.93, top(1.93), s]], M.glass);
    K.rod([sd * 2.79, 2.03, s], [sd * 2.5, top(2.5), s], 0.045, M.black, { seg: 6 });
    K.rod([sd * 1.9, lo + 0.03, s], [sd * 2.8, 2.04, s], 0.03, M.black, { seg: 6 });
  }
  frame(DOOR.t0 - 0.07, DOOR.t0, Y.sole, top(1)); frame(DOOR.t1, DOOR.t1 + 0.07, Y.sole, top(0));
  frame(-1.95, -1.88, lo, top(1.9)); frame(1.88, 1.95, lo, top(1.9)); frame(0.9, 0.97, lo, top(0.9));
  frame(-1.95, DOOR.t0, lo, lo + 0.06); frame(DOOR.t1, 1.95, lo, lo + 0.06);
  const hd = [[-2.5, top(2.5)], [-1.9, top(1.9)], [-1, top(1)], [0, top(0)], [1, top(1)], [1.9, top(1.9)], [2.5, top(2.5)]];
  for (let i = 0; i < hd.length - 1; i++) K.quad([[hd[i][0], hd[i][1] - 0.07, s - 0.035], [hd[i + 1][0], hd[i + 1][1] - 0.07, s - 0.035], [hd[i + 1][0], hd[i + 1][1] + 0.01, s - 0.035], [hd[i][0], hd[i][1] + 0.01, s - 0.035]], M.black2);
  K.box(-1.88, DOOR.t0 - 0.07, s - 0.006, s + 0.006, lo + 0.06, top(1.5) - 0.05, M.glass);       // fixed pane, port
  // the door leaf slides to port outside the fixed pane
  const L = [-1.86, -0.98], sl = s - 0.075;
  K.box(L[0], L[1], sl - 0.006, sl + 0.006, 1.9, 2.84, M.glass);
  for (const [a, b, y0, y1] of [[L[0], L[0] + 0.05, 1.88, 2.88], [L[1] - 0.05, L[1], Y.sole, 2.88], [L[0], L[1], 2.82, 2.88]]) K.box(a, b, sl - 0.02, sl + 0.02, y0, y1, M.black);
  K.box(DOOR.t0, DOOR.t1, s - 0.06, s + 0.06, Y.sole, Y.sole + 0.012, M.steel, { walk: true });
  // galley windows, swung up under the hardtop on gas struts
  for (const [a, b] of [[0.0, 0.9], [0.97, 1.87]]) {
    const h = 2.8, len = 0.86, up = 0.1, P = (t, f) => [t, h + up * f, s - 0.02 - len * f];
    K.quad([P(a + 0.03, 0.03), P(b - 0.03, 0.03), P(b - 0.03, 0.97), P(a + 0.03, 0.97)].map(([t, y, q]) => [t, y - 0.1, q]), M.glass);
    const r = (p, q) => K.rod([p[0], p[1] - 0.1, p[2]], [q[0], q[1] - 0.1, q[2]], 0.022, M.black, { seg: 6 });
    r(P(a + 0.02, 0), P(b - 0.02, 0)); r(P(a + 0.02, 1), P(b - 0.02, 1)); r(P(a + 0.02, 0), P(a + 0.02, 1)); r(P(b - 0.02, 0), P(b - 0.02, 1));
    for (const t of [a + 0.03, b - 0.03]) K.rod([t, 2.15, s - 0.02], [t, 2.75, s - 0.55], 0.009, M.steel);
    K.box((a + b) / 2 - 0.07, (a + b) / 2 + 0.07, s - 0.83, s - 0.78, 2.72, 2.76, M.black);
  }
}

// ----------------------------------------------------------- forward cockpit

function forwardCockpit(K, M) {
  const y = Y.sole;
  K.prism([[-0.42, 7.87], [0.42, 7.87], [1.08, 7.97], [pitU(8.9), 8.9], [-pitU(8.9), 8.9], [-1.08, 7.97]], y - 0.05, y, M.teak, { walk: true });
  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    K.band([[sd * 1.08, y, 7.98], [sd * pitU(9.13), y, 9.13]], [[sd * 1.08, Y.foot, 7.98], [sd * pitU(9.13), Y.foot, 9.13]], M.gel, { face: [-sd, 0, 0] });
    K.band([[sd * pitU(9.13), 1.85, 9.13], [sd * 1.35, 1.85, 9.5]], [[sd * pitU(9.13), Y.foot, 9.13], [sd * 1.35, Y.foot, 9.5]], M.gel, { face: [-sd, 0, 0] });
    // two teak-topped steps up to the foredeck
    [[8.64, 8.9, 1.28], [8.9, 9.13, 1.61]].forEach(([a, b, yT]) => {
      const u0 = a < 8.8 ? 0.82 : 0.7;
      H.prism([[u0, a + 0.02], [0.7, 8.9], [0.7, b], [pitU(b) - 0.004, b], [pitU(a) - 0.004, a + 0.02]], y, yT - 0.03, M.gel);
      H.prism([[u0 - 0.01, a], [0.69, 8.9], [0.69, b], [pitU(b) - 0.004, b], [pitU(a) - 0.004, a]], yT - 0.03, yT, M.teak, { walk: true });
    });
    K.quad([[sd * 0.7, 1.3, 9.13], [sd * pitU(9.13), 1.3, 9.13], [sd * pitU(9.13), 1.93, 9.13], [sd * 0.7, 1.93, 9.13]], M.gel, { face: [0, 0, 1] });
    H.wallU(0.7, 8.9, 9.13, 1.3, 1.93, 1, M.gel);
    // primary winches, a smaller pair inboard, clutches and the rope bins in the bulkhead
    winch(K, M, sd * 0.6, 1.93, 9.02, 0.095, 0.2);
    winch(K, M, sd * 0.33, 1.93, 8.98, 0.06, 0.14);
    K.rbox(sd * 0.2, sd * 0.58, 8.885, 8.905, 1.12, 1.62, M.black, 0.01);
    for (let k = 0; k < 4; k++) K.box(sd * (0.1 + 0.055 * k), sd * (0.14 + 0.055 * k), 8.83, 8.9, 1.72, 1.86, M.black);
    K.pipe([[sd * 0.55, 1.95, 9.55], [sd * 0.55, 2.28, 9.5], [sd * 0.42, 2.28, 9.47]], 0.013, M.steel);
  }
  K.quad([[-0.7, y, 8.9], [0.7, y, 8.9], [0.7, 1.9, 8.9], [-0.7, 1.9, 8.9]], M.gel, { face: [0, 0, 1] });
  winch(K, M, 0, 1.45, 8.83, 0.07, 0.15, true);       // captive winch on the bulkhead
}

/** Two-tone black winch with a steel cap. */
function winch(K, M, t, y, s, r, h, facingAft = false) {
  const at = facingAft ? (a) => [t, y, s + 0.07 - a] : (a) => [t, y + a, s];
  K.rod(at(0), at(0.18 * h), r * 1.18, M.black, { seg: 18 });
  K.rod(at(0.18 * h), at(0.7 * h), r * 0.86, M.black, { seg: 18 });
  K.rod(at(0.7 * h), at(h), r * 1.05, M.black, { seg: 18, r2: r * 0.95 });
  K.rod(at(h), at(h + 0.006), r * 0.45, M.steel, { seg: 12 });
}

// -------------------------------------------------------------- aft cockpit

function cockpit(K, M) {
  const y = Y.sole, seat = Y.seat, hide = M.hideOut;
  const ub = (s) => bulwark(s) + 0.005;
  // sole, carried out to the bulwarks over the engine rooms
  K.prism([[-ub(1.95), 1.74], [-ub(2.5), 2.5], [-ub(3.2), 3.22], [-1.85, 3.22], [-1.85, 5.0], [1.85, 5.0], [1.85, 3.22], [ub(3.2), 3.22], [ub(2.5), 2.5], [ub(1.95), 1.74],
    [2.75, 1.845], [inBulwark - 0.02, 1.74], [inBulwark - 0.02, 2.09], [2.0, 2.42], [-2.0, 2.42], [-inBulwark + 0.02, 2.09], [-inBulwark + 0.02, 1.74], [-2.75, 1.845]], y - 0.05, y, M.teak, { walk: true });
  K.box(-0.98, -0.09, 4.62, 4.86, y, y + 0.006, M.black);              // drain grate at the door
  for (let k = 0; k < 14; k++) K.box(-0.96 + k * 0.063, -0.93 + k * 0.063, 4.63, 4.85, y + 0.006, y + 0.012, M.teak);

  // aft beam: white top and forward face, sofa let into it
  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    H.prism(roundPoly([[1.27, 2.085], [inBulwark - 0.02, 2.085], [inBulwark - 0.02, 2.3], [2.0, 2.42], [1.27, 2.42]], [0, 0, 0.1, 0.06, 0]), y, Y.beam, M.gel);
    H.rbox(1.82, 2.04, 2.12, 2.26, Y.beam, Y.beam + 0.03, M.black, 0.01);
    // davits
    H.rbox(1.2, 1.42, 2.06, 2.42, Y.beam, Y.beam + 0.09, M.gel, 0.02);
    K.rod([sd * 1.32, Y.beam + 0.05, 2.2], [sd * 1.02, Y.beam + 0.12, 0.33], 0.055, M.gel, { seg: 10, r2: 0.04 });
    K.rod([sd * 1.03, Y.beam + 0.06, 0.4], [sd * 1.03, Y.beam - 0.06, 0.4], 0.03, M.steel);
  }
  K.box(-1.27, 1.27, 2.085, 2.16, y, Y.beam + 0.03, M.gel);
  K.rbox(-1.25, 1.27, 2.16, 2.72, y, y + 0.33, M.gel, 0.04);
  for (const [a, b] of [[-1.24, 0.0], [0.01, 1.26]]) {
    K.rbox(a, b, 2.3, 2.74, y + 0.33, y + 0.45, hide, 0.045);
    K.rbox(a, b, 2.165, 2.31, y + 0.43, y + 0.86, hide, 0.05);
  }
  scatter(K, M.weave, -0.85, seat, 2.36, 0, 0.42); scatter(K, M.loops, -0.45, seat, 2.38, 6, 0.4, 0.35, 0.28);

  // port settee
  // (the seat fronts are open shells: the shelves beside the aft berths run underneath)
  const front = (pts, r) => fence(K, roundPoly(pts, r), y, y + 0.34, M.gel2);
  front([[-1.85, 3.22], [-1.0, 3.22], [-1.0, 4.97]], [0, 0.35, 0]);
  K.prism(roundPoly([[-1.72, 3.19], [-0.97, 3.19], [-0.97, 3.98], [-1.72, 3.98]], [0.05, 0.36, 0.03, 0.03]), y + 0.33, y + 0.45, hide);
  K.prism(roundPoly([[-1.72, 4.0], [-0.97, 4.0], [-0.97, 4.82], [-1.72, 4.82]], 0.03), y + 0.33, y + 0.45, hide);
  for (const [a, b] of [[3.2, 4.0], [4.01, 4.92]]) K.rbox(-1.845, -1.7, a, b, y + 0.43, y + 0.93, hide, 0.05);
  K.rbox(-1.69, -0.98, 4.79, 4.94, y + 0.43, y + 0.9, hide, 0.05);
  scatter(K, M.weave, -1.55, seat, 4.6, 130, 0.45); scatter(K, M.loops, -1.5, seat, 4.2, 95, 0.4, 0.4, 0.28);

  // starboard L-shaped settee
  front([[1.85, 3.22], [1.1, 3.22], [1.1, 4.28], [-0.05, 4.28], [-0.05, 4.97]], [0, 0.3, 0.02, 0.04, 0]);
  K.prism(roundPoly([[1.07, 3.19], [1.72, 3.19], [1.72, 4.25], [1.07, 4.25]], [0.32, 0.04, 0.02, 0.02]), y + 0.33, y + 0.45, hide);
  K.prism(roundPoly([[-0.07, 4.25], [1.72, 4.25], [1.72, 4.82], [-0.07, 4.82]], 0.03), y + 0.33, y + 0.45, hide);
  for (const [a, b] of [[3.2, 4.0], [4.01, 4.92]]) K.rbox(1.7, 1.845, a, b, y + 0.43, y + 0.93, hide, 0.05);
  for (const [a, b] of [[-0.06, 0.82], [0.83, 1.69]]) K.rbox(a, b, 4.79, 4.94, y + 0.43, y + 0.9, hide, 0.05);
  K.rbox(-0.02, 0.18, 4.268, 4.275, y + 0.08, y + 0.2, M.black, 0.004);
  scatter(K, M.weave, 1.38, seat, 4.6, 215, 0.45); scatter(K, M.loops, 1.5, seat, 4.12, 265, 0.42, 0.4, 0.3);

  // varnished table on two black pedestals
  K.prism(roundPoly([[-0.07, 3.5], [1.07, 3.5], [1.07, 4.22], [-0.07, 4.22]], 0.08), y + 0.68, y + 0.725, M.table);
  for (const t of [0.2, 0.8]) { K.rod([t, y, 3.86], [t, y + 0.03, 3.86], 0.15, M.black, { seg: 20 }); K.rod([t, y, 3.86], [t, y + 0.68, 3.86], 0.045, M.black, { seg: 12 }); }
  K.rod([0.42, y + 0.725, 3.86], [0.42, y + 0.86, 3.86], 0.05, M.glass, { seg: 14, r2: 0.035 });

  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    // consoles over the aft berths: inner face, aft face with the window above the berth heads
    K.band([[sd * 1.85, y, 3.2], [sd * 1.85, y, 4.97]], [[sd * 1.85, sheer(3.2), 3.2], [sd * 1.85, sheer(4.97), 4.97]], M.gel, { face: [-sd, 0, 0] });
    const ue = bulwark(3.2) + 0.02, yt = sheer(3.2);
    H.sheet(3.2, [[1.85, y], [ue, y], [ue, yt], [1.85, yt]], M.gel2, { holes: [roundPoly([[2.32, 1.03], [3.16, 1.03], [3.16, 1.62], [2.32, 1.62]], 0.06)] });
    H.sheet(3.185, roundPoly([[2.28, 0.99], [3.2, 0.99], [3.2, 1.66], [2.28, 1.66]], 0.08), M.glass);
    // three cantilevered treads up to the side deck
    [[2.25, 2.62, 1.175], [2.62, 2.89, 1.395], [2.89, 3.16, 1.615]].forEach(([a, b, yT], i) => {
      H.prism(roundPoly([[2.63 + 0.02 * (2 - i), a], [bulwark(a) + 0.01, a], [bulwark(b) + 0.01, b], [2.63 + 0.02 * (2 - i), b]], [0.04, 0, 0, 0.04]), yT - 0.045, yT - 0.012, M.gel);
      H.prism([[2.67, a + 0.002], [bulwark(a) + 0.005, a + 0.002], [bulwark(b) + 0.005, b + 0.004], [2.67, b + 0.004]], yT - 0.012, yT, M.teak, { walk: true });
    });
    // primary winch on the console
    winch(K, M, sd * 2.08, sheer(3.55) + 0.0, 3.55, 0.12, 0.26);
    // raked black post carrying the aft corner of the hardtop
    const p0 = [sd * 1.98, Y.beam, 2.25], p1 = [sd * 1.72, ceilY(1.7, 1.95) + 0.02, 1.98];
    for (const [d0, d1] of [[-0.075, 0.075]]) K.band([[p0[0] + d0, p0[1], p0[2]], [p1[0] + d0, p1[1], p1[2]]], [[p0[0] + d1, p0[1], p0[2]], [p1[0] + d1, p1[1], p1[2]]], M.black2);
    K.rod(p0, p1, 0.045, M.black, { seg: 8 });
    // curved quarter glass between the hardtop and the side deck
    const f = range(0, 1, 0.125), curve = f.map((k) => { const s = lerp(4.9, 2.95, k), g = Math.pow(1 - k, 0.42); return [s, g]; });
    const hi = curve.map(([s]) => [sd * (roofU(s) - 0.05), ceilY(roofU(s) - 0.05, s) + 0.01, s]);
    const lo = curve.map(([s, g], i) => { const yb = lerp(hi[i][1] - 0.02, 2.0, Math.max(0, 1 - Math.pow(1 - g, 0.9)) * (1 - Math.pow(f[i], 1.6))); const q = (hi[i][1] - yb) / (hi[i][1] - 2.0); return [hi[i][0] + sd * 0.26 * q, yb, s]; });
    K.band(hi, lo, M.glass);
    K.pipe(lo, 0.014, M.black, { seg: 6 });
    K.rod([sd * 2.79, 1.95, 4.93], [sd * 2.5, ceilY(2.5, 4.93), 4.93], 0.045, M.black, { seg: 8 });
  }
}

/** Optional aft steering seat: swung out over the topsides, with its pod and tiller. */
function tillerChair(K, M, sd) {
  const d = sheer(3.3), T = (u) => sd * u, w = M.gel;
  K.pipe([[T(3.42), d, 3.35], [T(3.52), d + 0.2, 3.25]], 0.055, w, { seg: 10 });
  K.rod([T(3.4), d, 3.35], [T(3.4), d + 0.02, 3.35], 0.12, w, { seg: 16 });
  // bucket seat: pan, back and arm rests, facing forward
  const rows = range(0, 1, 0.1).map((f) => {
    const s = f < 0.5 ? lerp(3.55, 3.1, f / 0.5) : lerp(3.1, 2.86, (f - 0.5) / 0.5), y = f < 0.5 ? lerp(2.24, 2.18, f / 0.5) : lerp(2.18, 2.66, Math.pow((f - 0.5) / 0.5, 1.15));
    const hw = f < 0.5 ? 0.24 : lerp(0.25, 0.17, (f - 0.5) / 0.5);
    return [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((e) => [T(3.6) + e * hw, y + 0.05 * Math.pow(Math.abs(e), 4), s + (f >= 0.5 ? 0.06 * e * e : 0)]);
  });
  for (const off of [0, 1]) shell(K, rows.map((r) => r.map(([t, y, s]) => [t, y - 0.025 * off, s - 0.02 * off])), off ? [0, -1, 0.6] : [0, 1, -0.6], () => w);
  for (const e of [-1, 1]) K.pipe([[T(3.6) + e * 0.27, 2.46, 2.96], [T(3.6) + e * 0.28, 2.42, 3.35], [T(3.6) + e * 0.25, 2.25, 3.5]], 0.018, w, { seg: 8 });
  // control pod on its own stalk, screen facing the seat
  K.rod([T(3.36), sheer(3.75), 3.75], [T(3.36), 2.5, 3.72], 0.04, w, { seg: 10 });
  const P = (t, y, s) => [T(3.36) + t, 2.58 + y, 3.72 + s];
  K.quad([P(-0.17, -0.1, -0.1), P(0.17, -0.1, -0.1), P(0.17, 0.12, 0.02), P(-0.17, 0.12, 0.02)], M.black2, { face: [0, 0.4, 1], screen: 'chart' });
  K.quad([P(-0.19, -0.12, -0.085), P(0.19, -0.12, -0.085), P(0.19, 0.14, 0.04), P(-0.19, 0.14, 0.04)], M.gel2);
  K.quad([P(-0.19, 0.14, 0.04), P(0.19, 0.14, 0.04), P(0.14, -0.08, 0.12), P(-0.14, -0.08, 0.12)], M.gel2);
  for (const e of [-1, 1]) K.quad([P(e * 0.19, -0.12, -0.085), P(e * 0.19, 0.14, 0.04), P(e * 0.14, -0.08, 0.12), P(e * 0.14, -0.12, 0.0)], M.gel2);
  // the curved white tiller, which doubles as the grab bar beside the steps
  K.pipe([[T(3.22), 0.97, 1.62], [T(3.2), 1.3, 1.7], [T(3.17), 1.8, 1.85], [T(3.13), 2.2, 2.05], [T(3.11), 2.42, 2.35], [T(3.11), 2.5, 2.7], [T(3.13), 2.5, 3.1]], 0.04, w, { seg: 10 });
  K.rod([T(3.22), 0.95, 1.6], [T(3.22), 1.05, 1.63], 0.06, M.black, { seg: 12 });
}

/** Side deck: lifelines, hatches, tracks, chainplate. */
function deckGear(K, M, sd) {
  const posts = [3.38, 5.1, 7.2, 9.25, 11.26, 13.47], u = (s) => Do(s) - 0.07, top = (s) => sheer(s) + (s < 4 ? 1.0 : 0.96);
  posts.forEach((s, i) => K.rod([sd * u(s), sheer(s), s], [sd * u(s), top(s), s], i ? 0.014 : 0.025, i ? M.black : M.gel, { seg: 8 }));
  const bow = (h) => [sd * (Do(14.7) - 0.05), sheer(14.7) + h, 14.7], ib = (h) => [sd * 2.66, sheer(14.7) + h, 14.72];
  K.rod(bow(0), bow(0.94), 0.016, M.black); K.rod(ib(0), ib(0.94), 0.016, M.black); K.rod(bow(0.94), ib(0.94), 0.016, M.black);
  for (const h of [0.33, 0.63, 0.94]) K.pipe([...posts.map((s) => [sd * u(s), sheer(s) + h, s]), bow(h)], 0.0045, M.steel, { seg: 5 });
  const hatch = (a, b, s0, s1) => { const y = sheer((s0 + s1) / 2); K.box(sd * a, sd * b, s0, s1, y - 0.02, y + 0.022, M.gel); K.rbox(sd * (a + 0.025), sd * (b - 0.025), s0 + 0.025, s1 - 0.025, y + 0.01, y + 0.034, M.darkGlass, 0.008); };
  hatch(2.83, 3.33, 4.0, 4.5);
  hatch(3.06, 3.38, 6.96, 7.28);
  if (sd > 0) { hatch(3.07, 3.39, 6.2, 6.53); hatch(2.55, 3.06, 10.7, 11.2); } else { hatch(2.53, 3.04, 9.73, 10.25); hatch(2.62, 2.95, 10.87, 11.2); }
  // genoa / gennaker track and chainplate
  K.band([4.2, 5.6, 7].map((s) => [sd * (Do(s) - 0.2), sheer(s) + 0.02, s]), [4.2, 5.6, 7].map((s) => [sd * (Do(s) - 0.165), sheer(s) + 0.02, s]), M.black, { face: [0, 1, 0] });
  K.rbox(sd * 3.5, sd * 3.6, 7.35, 7.65, 1.9, 1.96, M.black, 0.02);
  for (const s of [2.75, 8.6, 14.2]) { K.rbox(sd * (Do(s) - 0.16), sd * (Do(s) - 0.1), s - 0.12, s + 0.12, sheer(s) + 0.03, sheer(s) + 0.055, M.steel, 0.01); }
}

function foredeck(K, M) {
  for (const sd of [-1, 1]) {
    K.box(sd * 0.06, sd * 0.68, 9.82, 10.34, 1.91, 1.952, M.gel);
    K.rbox(sd * 0.085, sd * 0.655, 9.845, 10.315, 1.94, 1.965, M.darkGlass, 0.008);
  }
  // curved track of the self-tacking staysail
  const f = range(-1, 1, 0.1), P = (e, y, d) => [1.95 * e, y, 9.67 + 0.36 * e * e + d];
  K.band(f.map((e) => P(e, 1.975, -0.03)), f.map((e) => P(e, 1.975, 0.03)), M.black, { face: [0, 1, 0] });
  K.band(f.map((e) => P(e, 1.93, -0.032)), f.map((e) => P(e, 1.975, -0.03)), M.black2); K.band(f.map((e) => P(e, 1.93, 0.032)), f.map((e) => P(e, 1.975, 0.03)), M.black2);
  K.rbox(-0.12, 0.12, 9.6, 9.74, 1.97, 2.03, M.black, 0.02);
}
