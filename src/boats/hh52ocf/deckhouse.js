// Hardtop, saloon glazing and the bulkhead between saloon and cockpit; the cockpits and the deck gear have their own files.

import { Kit, lerp } from '../../kit.js';
import { range, uniq, roundPoly, shell, trace, tube, turned, strut, ball } from './util.js';
import { Y, FOOT, HEAD, ROOF, roofU, roofY, ceilY } from './lines.js';
import { forwardCockpit } from './pit.js';
import { cockpit } from './cockpit.js';
import { deckGear, foredeck, bowGear } from './deck.js';
import { handle, padeye, sheave, rope } from './gear.js';

const SKY = { s0: 6.15, s1: 7.3, t: 0.95 };       // the big opening hatch over the saloon
export const DOOR = { t0: -1.0, t1: -0.07, s: 5.0 };

export function buildDeckhouse(K, M) {
  hardtop(K, M);
  glazing(K, M);
  aftBulkhead(K, M);
  forwardCockpit(K, M);
  cockpit(K, M);
  for (const sd of [-1, 1]) deckGear(K, M, sd);
  foredeck(K, M); bowGear(K, M);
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
  const ta = range(-1.4, 1.4, 0.35), end = (s, l, face) => K.band(l.map((t) => [t, roofY(t, s), s]), l.map((t) => [Math.sign(t) * Math.min(Math.abs(t), roofU(s) - 0.03), ceilY(t, s), s]), M.black, { face });
  end(ROOF[0], ta, [0, 0, 1]); end(8.15, range(-1.1, 1.1, 0.275), [0, 0, -1]);
  for (const sd of [-1, 1]) {
    end(ROOF[1], [sd * 1.1, sd * 1.15], [0, 0, -1]);
    K.band([[sd * 1.1, roofY(1.1, 8.15), 8.15], [sd * 1.1, roofY(1.1, 8.42), 8.42]], [[sd * 1.1, ceilY(1.1, 8.15), 8.15], [sd * 1.1, ceilY(1.1, 8.42), 8.42]], M.black, { face: [-sd, 0, 0] });
  }
  // sliding glass roof hatch: deep white reveal, black frame, tinted pane
  const { s0, s1, t } = SKY, y1 = roofY(0, 6.7) + 0.05, loop = [[-t, s0], [t, s0], [t, s1], [-t, s1], [-t, s0]];
  K.band(loop.map(([a, s]) => [a, ceilY(a, s) - 0.004, s]), loop.map(([a, s]) => [a, y1, s]), M.liner2);
  for (const [a0, a1, b0, b1] of [[-t - 0.06, -t + 0.03, s0 - 0.06, s1 + 0.06], [t - 0.03, t + 0.06, s0 - 0.06, s1 + 0.06], [-t, t, s0 - 0.06, s0 + 0.03], [-t, t, s1 - 0.03, s1 + 0.06]]) K.box(a0, a1, b0, b1, y1 - 0.06, y1, M.gel);
  K.window(() => K.box(-t, t, s0, s1, y1 - 0.025, y1 - 0.015, M.glass));
  // seen from below: black slides along both sides, blind cassettes fore and aft, a steel catch
  for (const sd of [-1, 1]) { K.box(sd * (t - 0.035), sd * (t - 0.002), s0, s1, y1 - 0.075, y1 - 0.05, M.black); K.box(sd * (t - 0.02), sd * (t - 0.002), s0, s1, y1 - 0.1, y1 - 0.085, M.ink.grey); }
  for (const [a, b] of [[s0 + 0.003, s0 + 0.05], [s1 - 0.05, s1 - 0.003]]) K.rbox(-t + 0.04, t - 0.04, a, b, y1 - 0.1, y1 - 0.045, M.gel, 0.01);
  handle(K, M, [-0.09, y1 - 0.1, s0 + 0.028], [0.09, y1 - 0.1, s0 + 0.028], [0, -0.03, 0], 0.008, M.steel, { k: 0.16 });
  // rails it slides back on, stood off the roof on little feet
  for (const sd of [-1, 1]) {
    const r = (q, h = 0.035) => [sd * 0.75, roofY(0.75, q) + h, q];
    strut(K, r(4.5), r(s0 - 0.07), [0.026, 0.012], [0.026, 0.012], M.gel, { p: 5 }); K.box(sd * 0.737, sd * 0.763, 4.52, s0 - 0.07, roofY(0.75, 5.3) + 0.046, roofY(0.75, 5.3) + 0.049, M.steel);
    for (const q of [4.54, 5.05, 5.56, 6.02]) K.rbox(sd * 0.75 - 0.035, sd * 0.75 + 0.035, q - 0.03, q + 0.03, roofY(0.75, q) - 0.005, roofY(0.75, q) + 0.026, M.gel, 0.006);
  }
  // joints of the roof moulding, and a raised rim that keeps rain off the doors
  const on = (t, s, h = 0) => [t, roofY(t, s) + h, s], up = [0, 1, 0];
  for (const sd of [-1, 1]) {
    trace(K, range(2.0, 8.0, 0.5).map((s) => on(sd * Math.min(1.32, roofU(s) - 0.35), s)), 0.007, M.black, up, { lift: 0.003 });
    tube(K, range(1.75, 8.0, 0.52).map((s) => on(sd * (roofU(s) - 0.1), s, 0.004)), 0.013, M.roof, { n: 24, seg: 6 });
    for (const s of [3.4, 7.75]) padeye(K, M, on(sd * (roofU(s) - 0.28), s), up, 0.024);
  }
  for (const s of [3.35, 4.35, 7.5]) trace(K, [-1.3, -0.95, -0.5, 0, 0.5, 0.95, 1.3].map((t) => on(t, s)), 0.007, M.black, up, { lift: 0.003 });
  // mainsheet track across the after part of the roof, bowed slightly forward at its ends, with the car and its lines
  const trk = (t) => 2.5 + 0.1 * (t / 0.95) ** 2, tt = range(-0.95, 0.95, 0.19);
  shell(K, tt.map((t) => [[-0.028, 0], [-0.02, 0.034], [0.02, 0.034], [0.028, 0]].map(([d, h]) => on(t, trk(t) + d, h + 0.004))), up, () => M.black);
  trace(K, tt.map((t) => on(t, trk(t), 0.038)), 0.014, M.inox, up);
  for (const t of [-0.8, -0.4, 0.4, 0.8]) K.rbox(t - 0.03, t + 0.03, trk(t) - 0.05, trk(t) + 0.05, roofY(t, trk(t)) - 0.01, roofY(t, trk(t)) + 0.012, M.black, 0.006);
  K.as('car_main', () => K.rbox(-0.11, 0.11, 2.455, 2.545, roofY(0, 2.5) + 0.03, roofY(0, 2.5) + 0.075, M.black, 0.015));
  for (const sd of [-1, 1]) {
    sheave(K, M, on(sd * 1.02, trk(0.95)), 0.04, 0.055);
    rope(K, [[sd * 0.1, roofY(0, 2.5) + 0.055, 2.45], on(sd * 0.98, trk(0.95) - 0.045, 0.04), on(sd * 1.07, trk(0.95), 0.04), on(sd * 1.0, trk(0.95) + 0.06, 0.03), on(sd * 0.95, 4.5, 0.018), on(sd * 1.1, 6.6, 0.018), on(sd * 1.02, 8.1, 0.018)], M.cloth.grey, 0.006, { n: 16 });
  }
  // under the hardtop: joints in the white deckhead, downlights in steel rings, eyes for a lantern
  const dn = [0, -1, 0], cl = (t, s) => [t, ceilY(t, s), s];
  for (const s of [3.28]) trace(K, [-2.3, -1.6, -0.8, 0, 0.8, 1.6, 2.3].map((t) => cl(t, s)), 0.006, M.ink.seam, dn, { lift: 0.003 });
  trace(K, range(1.6, 4.9, 0.55).map((s) => cl(0.12, s)), 0.006, M.ink.seam, dn, { lift: 0.003 });
  for (const [a, s] of [[-1.3, 2.5], [1.3, 2.5], [-1.5, 3.7], [0, 3.7], [1.5, 3.7], [0, 2.2]]) {
    turned(K, [a, ceilY(a, s) + 0.002, s], dn, [[0.05, 0], [0.05, 0.006], [0.036, 0.009], [0.034, 0.004]], M.steel, 14);
    K.rod([a, ceilY(a, s) - 0.003, s], [a, ceilY(a, s) + 0.002, s], 0.035, M.lamp, { seg: 12 });
  }
  for (const [t, s] of [[-0.9, 2.9], [0.75, 3.0], [-0.35, 4.3]]) padeye(K, M, cl(t, s), dn, 0.016);
}

// ------------------------------------------------------------------ glazing

function glazing(K, M) {
  const yF = Y.foot, yH = (u, s) => ceilY(u, s) + 0.01;
  for (const sd of [-1, 1]) {
    const foot = FOOT.map(([u, s]) => [sd * u, yF, s]), head = HEAD.map(([u, s]) => [sd * u, yH(u, s), s]);
    K.window(() => K.band(foot, head, M.hullGlass, { face: [sd, 0.2, 0] })); K.band(foot, head, M.hullGlassIn, { face: [sd, 0.2, 0] });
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
    K.window(() => K.quad([a, b, c, d], M.glass));
    K.rod(a, b, 0.022, M.black, { seg: 6 });
    // door posts and header of the helm bulkhead
    K.box(sd * 1.04, sd * 1.13, 7.93, 8.02, Y.sole, 2.9, M.black);
    K.box(sd * 0.4, sd * 0.47, 7.82, 7.9, Y.sole, 2.92, M.black);
    K.rod([sd * 1.08, 2.86, 7.98], [sd * 0.42, 2.9, 7.86], 0.04, M.black, { seg: 6 });
    K.rod([sd * 1.08, 0.965, 7.98], [sd * 0.42, 0.965, 7.86], 0.018, M.steel, { seg: 6 });
    // the glazed doors, shown folded back against the sides of the forward cockpit
    const dr = [[sd * 1.09, 8.03], [sd * 1.2, 8.63]];
    const at = (f, y) => [lerp(dr[0][0], dr[1][0], f) - sd * 0.035, y, lerp(dr[0][1], dr[1][1], f)];
    K.shut(() => { const q = [[sd * 1.06, 7.965], [sd * 0.45, 7.865]], c = [[0, 1.0], [1, 1.0], [1, 2.86], [0, 2.86]].map(([i, y]) => [q[i][0], y, q[i][1]]); K.quad(c, Kit.blind); K.pipe([...c, c[0]], 0.024, M.black, { seg: 6 }); });
    K.ajar(() => { K.quad([at(0, 1.02), at(1, 1.02), at(1, 2.78), at(0, 2.78)], M.glass);
    K.pipe([at(0, 1.0), at(1, 1.0), at(1, 2.8), at(0, 2.8), at(0, 1.0)], 0.024, M.black, { seg: 6 });
    K.rod(at(0.9, 1.85), at(0.9, 2.02), 0.013, M.steel); });
  }
  // pane ahead of the helm
  K.window(() => K.quad([[-0.42, 1.7, 7.87], [0.42, 1.7, 7.87], [0.42, 2.9, 7.87], [-0.42, 2.9, 7.87]], M.glass));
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
    K.window(() => K.quad([[sd * 1.93, lo + 0.06, s], [sd * 2.78, 2.04, s], [sd * 2.49, top(2.49), s], [sd * 1.93, top(1.93), s]], M.glass));
    K.rod([sd * 2.79, 2.03, s], [sd * 2.5, top(2.5), s], 0.045, M.black, { seg: 6 });
    K.rod([sd * 1.9, lo + 0.03, s], [sd * 2.8, 2.04, s], 0.03, M.black, { seg: 6 });
  }
  frame(DOOR.t0 - 0.07, DOOR.t0, Y.sole, top(1)); frame(DOOR.t1, DOOR.t1 + 0.07, Y.sole, top(0));
  frame(-1.95, -1.88, lo, top(1.9)); frame(1.88, 1.95, lo, top(1.9)); frame(0.9, 0.97, lo, top(0.9));
  frame(-1.95, DOOR.t0, lo, lo + 0.06); frame(DOOR.t1, 1.95, lo, lo + 0.06);
  const hd = [[-2.5, top(2.5)], [-1.9, top(1.9)], [-1, top(1)], [0, top(0)], [1, top(1)], [1.9, top(1.9)], [2.5, top(2.5)]];
  for (let i = 0; i < hd.length - 1; i++) K.quad([[hd[i][0], hd[i][1] - 0.07, s - 0.035], [hd[i + 1][0], hd[i + 1][1] - 0.07, s - 0.035], [hd[i + 1][0], hd[i + 1][1] + 0.01, s - 0.035], [hd[i][0], hd[i][1] + 0.01, s - 0.035]], M.black2);
  K.window(() => K.box(-1.88, DOOR.t0 - 0.07, s - 0.006, s + 0.006, lo + 0.06, top(1.5) - 0.05, M.glass));       // fixed pane, port
  // the door leaf slides to port outside the fixed pane
  const L = [-1.86, -0.98], sl = s - 0.075;
  K.ajar(() => { K.box(L[0], L[1], sl - 0.006, sl + 0.006, 1.9, 2.84, M.glass);
  for (const [a, b, y0, y1] of [[L[0], L[0] + 0.05, 1.88, 2.88], [L[1] - 0.05, L[1], Y.sole, 2.88], [L[0], L[1], 2.82, 2.88]]) K.box(a, b, sl - 0.02, sl + 0.02, y0, y1, M.black); });
  K.shut(() => { K.leaves(sl, DOOR.t0, DOOR.t1, Y.sole + 0.012, top(0.2) - 0.05, 1, M.black); K.leaves(s, DOOR.t1 + 0.07, 1.88, lo + 0.05, top(1.2) - 0.05, 2, M.black); }, [(DOOR.t0 + DOOR.t1) / 2, Y.sole, s]);
  K.box(DOOR.t0, DOOR.t1, s - 0.06, s + 0.06, Y.sole, Y.sole + 0.012, M.steel, { walk: true });
  // galley windows, swung up under the hardtop on gas struts
  K.ajar(() => { for (const [a, b] of [[0.0, 0.9], [0.97, 1.87]]) {
    const h = 2.8, len = 0.86, up = 0.1, P = (t, f) => [t, h + up * f, s - 0.02 - len * f];
    K.quad([P(a + 0.03, 0.03), P(b - 0.03, 0.03), P(b - 0.03, 0.97), P(a + 0.03, 0.97)].map(([t, y, q]) => [t, y - 0.1, q]), M.glass);
    const r = (p, q) => K.rod([p[0], p[1] - 0.1, p[2]], [q[0], q[1] - 0.1, q[2]], 0.022, M.black, { seg: 6 });
    r(P(a + 0.02, 0), P(b - 0.02, 0)); r(P(a + 0.02, 1), P(b - 0.02, 1)); r(P(a + 0.02, 0), P(a + 0.02, 1)); r(P(b - 0.02, 0), P(b - 0.02, 1));
    for (const t of [a + 0.03, b - 0.03]) K.rod([t, 2.15, s - 0.02], [t, 2.75, s - 0.55], 0.009, M.steel);
    handle(K, M, [(a + b) / 2 - 0.1, 2.765, s - 0.87], [(a + b) / 2 + 0.1, 2.765, s - 0.87], [0, -0.035, 0.1], 0.012, M.black, { k: 0.16 });
  } });
}
