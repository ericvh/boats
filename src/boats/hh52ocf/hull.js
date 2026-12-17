// Hulls, bridgedeck shell, decks, sugar scoops, trampolines, mini-keels.

import { lerp } from '../../kit.js';
import { range, uniq, poly, shell, fan, fence } from './util.js';
import {
  C, Y, Do, Di, wl, yBase, yk, sheer, BAND, OPEN, win0, win1, tOut, innerRows, inEdge, inTop, footU, pitU, SF, bowIn,
} from './lines.js';

const NB = 6;                                     // rows per side below the waterline
const S0 = 0, SB = 2.08, S1 = 15.78;              // transom, aft beam, stem
const isOpen = (a, b) => OPEN.some(([o0, o1]) => a >= o0 - 1e-6 && b <= o1 + 1e-6);

/** Inner face of the outboard bulwark around the scoops. */
export const bulwark = (s) => lerp(3.27, 3.4, Math.min(1, Math.max(0, (s - 0.35) / 2.75)));
/** Inner face of the inboard bulwark. */
export const inBulwark = 2.21;

/** Inner skin of the scoops, bottom to top, and its half-breadth at height y where it meets the aft beam. */
const scoop = (s) => [0, 0.14, 0.3, 0.48, 0.66, 0.84, 1].map((f) => [lerp(C(s) - wl(s), inEdge(s), Math.pow(f, 0.6)), lerp(yBase(s), inTop(s), f)]);
const scoopU = poly(scoop(SB).map(([u, y]) => [y, u]));
/** Heights of the inner skin of the bows where it leaves the bridgedeck. */
const EDGE = [0, 0.1, 0.3, 0.55, 0.9, 1.4, sheer(SF)];

export function buildHulls(K, M) {
  const st = uniq([...range(S0, 14.8, 0.28), ...OPEN.flat(), ...BAND, 0.3, 0.45, 0.6, 0.8, SB, SF, 14.98, 15.1, 15.2, 15.3, 15.42, 15.55, 15.65, 15.72, S1]);

  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    const under = (s, side) => {                  // canoe body from the topside row round to the keel
      const w = wl(s), b = yBase(s), k = yk(s), r = [];
      for (let j = 0; j <= NB; j++) { const a = (Math.PI * j) / (2 * NB); r.push([sd * (C(s) + side * w * Math.sin(a)), b + (k - b) * Math.cos(a), s]); }
      return r;                                   // keel first
    };

    // ---- outboard side, keel to sheer
    const out = st.map((s) => {
      const b = yBase(s), a0 = win0(s), a1 = win1(s), sh = sheer(s), ys = [lerp(b, a0, 0.3), lerp(b, a0, 0.65), a0 - 0.035 * Math.min(1, sh), a0, a1, Math.max(a1 + 0.2 * (sh - a1), sh - 0.07), sh];
      return [...under(s, 1), ...ys.map((y) => [sd * tOut(s, y), y, s])];
    });
    const j0 = NB + 4;                            // cells of the window band; the white pinstripe runs just below it
    shell(K, out, [sd, 0.15, 0], (i, j) => {
      const inBand = st[i] >= BAND[0] - 1e-6 && st[i + 1] <= BAND[1] + 1e-6;
      if (j < NB) return M.boot;
      if (j === j0 - 1 && inBand && st[i + 1] < 11) return M.gel;
      if (j === j0 && inBand) return isOpen(st[i], st[i + 1]) ? M.hullGlass : M.band;
      return j === j0 + 2 ? M.gel : M.navy;
    });

    shell(K, out, [sd, 0.15, 0], (i, j) => (j === j0 && isOpen(st[i], st[i + 1]) ? M.hullGlassIn : null));

    // ---- inboard side: scoops, under the bridgedeck, free bows
    const inner = (sa, sb, rows, matTop) => {
      const ss = st.filter((s) => s >= sa - 1e-6 && s <= sb + 1e-6);
      const g = ss.map((s) => [...under(s, -1), ...rows(s).slice(1).map(([u, y]) => [sd * u, y, s])]);
      shell(K, g, [-sd, -0.15, 0], (i, j) => (j < NB ? M.boot : j === NB + 5 && matTop ? matTop : M.navy));
      return g;
    };
    const aft = inner(S0, SB, scoop);
    inner(SB, SF, innerRows);
    const bow = (s) => EDGE.map((y) => y / EDGE[6] * sheer(s)).map((y) => [bowIn(s, y), y]);
    inner(SF, S1, bow, M.navy);
    // transom
    fan(K, [...out[0].slice(), ...aft[0].slice(1).reverse()], M.navy, [0, 0, 1]);

    // ---- small steps in the inner skin at the two ends of the bridgedeck
    for (const [s, skin] of [[SB, scoopU], [SF, (y) => bowIn(SF, y)]]) {
      const step = innerRows(s).slice(0, 4);
      K.band(step.map(([u, y]) => [sd * (Math.min(u, skin(y)) - 0.004), y, s]), step.map(([u, y]) => [sd * (Math.max(u, skin(y)) + 0.004), y, s]), M.navy2);
    }

    // ---- mini-keel, rudder
    const c = C(6.6);
    K.prism([[sd * c - 0.13, 6.6], [sd * c, 5.2], [sd * c + 0.13, 6.6], [sd * c + 0.07, 7.9], [sd * c, 8.1], [sd * c - 0.07, 7.9]], -1.56, -0.5, M.boot);
    const r = C(1.1);
    K.prism([[sd * r - 0.04, 1.2], [sd * r, 0.8], [sd * r + 0.04, 1.2], [sd * r, 1.35]], -1.35, -0.02, M.boot);

    // ---- side deck, foredeck and bow decks
    const ds = uniq([...range(3.15, 14.8, 0.3), 4.96, 4.961, 5.9, 6.8, 7.75, 8.15, 8.54, 8.8, 9.03, 9.2, 9.33, 9.43, 9.5, 9.501, SF, SF + 0.001, 14.98, 15.12, 15.29, 15.42, 15.55, 15.7, S1]);
    const inD = (s) => (s <= 4.96 ? 1.85 : s <= 9.5 ? footU(s) + 0.1 : s <= SF ? 0 : Di(s));
    const deck = (lo, hi) => {
      const q = ds.filter((s) => s >= lo - 1e-6 && s <= hi + 1e-6);
      K.band(q.map((s) => [sd * inD(s), sheer(s), s]), q.map((s) => [sd * Do(s), sheer(s), s]), M.nonskid, { walk: true, face: [0, 1, 0] });
    };
    deck(3.15, 9.5); deck(9.501, S1);
    // toe rail along the deck edge
    const ts = range(3.6, 14.7, 0.5);
    for (const [a, b, y0, y1, f] of [[0.1, 0.1, 0, 0.035, [-sd, 0, 0]], [0.1, 0.045, 0.035, 0.035, [0, 1, 0]], [0.045, 0.02, 0.035, 0, [sd, 0.2, 0]]]) {
      K.band(ts.map((s) => [sd * (Do(s) - a), sheer(s) + y0, s]), ts.map((s) => [sd * (Do(s) - b), sheer(s) + y1, s]), M.gel, { face: f });
    }

    // ---- sugar scoop: teak platform and three steps up to the cockpit level, between the two bulwarks
    const arc = (s, ua, ub) => [0, 0.25, 0.5, 0.75, 1].map((f) => [lerp(ua, ub, f), s + 0.13 * Math.sin(Math.PI * f)]);
    const ub = (s) => bulwark(s) + 0.01, TR = [[1.2, 0.33 + 0.207], [1.46, 0.33 + 0.413], [1.73, Y.sole]];
    H.prism([[2.16, 0.02], [3.44, 0.02], [3.45, 0.35], [ub(0.36), 0.36], [ub(1.2), 1.2], ...arc(1.2, 2.15, ub(1.2)).reverse().slice(1), [2.15, 0.36]], 0.29, 0.35, M.teak, { walk: true });
    H.box(2.14, 3.47, -0.006, 0.02, 0.28, 0.352, M.gel);
    TR.forEach(([s, y], i) => {
      const front = arc(s, inBulwark - 0.02, ub(s)), back = i < 2 ? arc(TR[i + 1][0], inBulwark - 0.02, ub(TR[i + 1][0])) : null;
      const y0 = i ? TR[i - 1][1] : 0.35;
      fence(K, front.map(([u, q]) => [sd * u, q]), y0, y - 0.02, M.gel, [0, 0, 1]);
      fence(K, front.map(([u, q]) => [sd * u, q - 0.015]), y - 0.025, y, M.teak, [0, 0, 1]);
      if (back) H.prism([...front.map(([u, q]) => [u, q - 0.015]), ...back.slice().reverse()], y - 0.03, y, M.teak, { walk: true });
    });

    // outboard bulwark: inner face and cap; inboard bulwark: both, and its rounded top
    const bs = uniq([...range(0.36, 3.15, 0.16), 0.36]);
    const low = (s) => (s < 1.26 ? 0.33 : s < 1.5 ? 0.5 : s < 1.76 ? 0.7 : 0.9);
    K.band(bs.map((s) => [sd * bulwark(s), Math.min(low(s), sheer(s)), s]), bs.map((s) => [sd * (bulwark(s) + 0.02), sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
    K.band(bs.map((s) => [sd * (bulwark(s) + 0.02), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });
    const is = uniq([...range(1.22, 2.08, 0.12)]);
    K.band(is.map((s) => [sd * inBulwark, Math.min(low(s), inTop(s)) - 0.02, s]), is.map((s) => [sd * (inBulwark - 0.02), inTop(s), s]), M.gel, { face: [sd, 0, 0] });
    K.band(is.map((s) => [sd * inEdge(s), inTop(s), s]), is.map((s) => [sd * (inBulwark - 0.02), inTop(s), s]), M.gel, { face: [0, 1, 0] });
    H.quad([[2.08, 0.33, 1.22], [inBulwark, 0.33, 1.22], [inBulwark, 0.4, 1.3], [2.08, 0.4, 1.3]], M.gel, { face: [0, 0.4, 1] });
    // grab rails on the bulwark faces
    H.rod([bulwark(0.9) - 0.03, 0.74, 0.85], [bulwark(1.3) - 0.03, 1.12, 1.25], 0.014, M.steel);
    H.rod([inBulwark + 0.04, 0.62, 1.42], [inBulwark + 0.04, 1.05, 1.66], 0.014, M.steel);
  }

  // ---- bridgedeck: underside and forward face
  const us = st.filter((s) => s >= SB - 1e-6 && s <= SF + 1e-6);      // the same stations as the skin, so the edges meet
  const top = (s) => { const r = innerRows(s); return r[r.length - 1]; };
  K.band(us.map((s) => [-top(s)[0], top(s)[1], s]), us.map((s) => [top(s)[0], top(s)[1], s]), M.navy, { face: [0, -1, 0] });
  const face = (s, edge, mat) => {                // closes one end of the bridgedeck, out to the skin of each hull
    const prof = innerRows(s).slice(3);
    K.sheet(s, [...edge.slice().reverse().map(([u, y]) => [-u, y]), ...prof.map(([u, y]) => [-u, y]), ...prof.slice().reverse(), ...edge], mat);
  };
  face(SF, EDGE.slice(3).map((y) => [Math.max(2.02, bowIn(SF, y) + 0.004), y]), M.gel2);

  // ---- aft beam: navy face, white top
  face(SB, [0.55, ...scoop(SB).map(([, y]) => y).filter((y) => y > 0.6)].map((y) => [scoopU(y) + 0.004, y]), M.navy2);

  // ---- foredeck between the wings of the saloon, ahead of the forward cockpit
  K.prism([[-0.7, 8.9], [0.7, 8.9], [0.7, 9.13], [pitU(9.13), 9.13], [1.35, 9.51], [-1.35, 9.51], [-pitU(9.13), 9.13], [-0.7, 9.13]], 1.87, 1.93, M.nonskid, { walk: true });

  // ---- trampolines, longeron, crossbeam, sprit
  const yN = (s) => sheer(s) - 0.05, net = (a, b) => {
    const q = uniq([...range(a, b, 0.35), b]);
    K.band(q.map((s) => [-(Di(s) - 0.02), yN(s), s]), q.map((s) => [Di(s) - 0.02, yN(s), s]), M.net, { walk: true, face: [0, 1, 0] });
  };
  net(SF, 14.86);
  K.rod([-2.72, 1.72, 14.96], [2.72, 1.72, 14.96], 0.085, M.spar, { seg: 14 });
  K.rod([0, 1.84, SF - 0.06], [0, 1.84, 14.96], 0.075, M.spar, { seg: 14 });
  K.rod([0, 1.84, 14.96], [0, 1.9, 17.05], 0.075, M.spar, { seg: 14, r2: 0.055 });
  K.quad([[-2.25, 1.74, 15.05], [2.25, 1.74, 15.05], [0, 1.86, 16.5], [0, 1.86, 16.5]], M.net, { face: [0, 1, 0], walk: true });
  for (const sd of [-1, 1]) {
    K.rod([sd * 2.6, 1.74, 15.0], [0, 1.87, 16.6], 0.012, M.rope);
    K.pipe([[sd * 1.0, 1.75, 14.96], [0, 2.95, 14.8]], 0.035, M.spar);       // A-frame that stiffens the beam under the forestay
  }
  K.rod([0, 2.95, 14.8], [0, 1.95, 16.9], 0.008, M.steel);
}
