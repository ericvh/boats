// Hulls, bridgedeck shell, decks, sugar scoops, trampolines, mini-keels.

import * as THREE from 'three';
import { lerp } from '../../kit.js';
import { range, uniq, poly, shell, fan, fence, frame, plate, trace, turned, decal, rect, roundPoly, tube } from './util.js';
import { handle, cleat, padeye, screws } from './gear.js';
import {
  C, Y, Do, Di, wl, yBase, yk, sheer, BAND, OPEN, win0, win1, tOut, innerRows, inEdge, inTop, footU, pitU, SF, bowIn, ledge, letIn,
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

/** The ledge itself, between its lower and upper edge. Its shading is laid back further than its few centimetres of depth would give. */
function sweep(K, M, sd, rows) {
  const pos = [], nor = [], N = rows.map(([s]) => { const k = Math.min(1, ledge(s) / 0.14), n = (t, y) => { const l = Math.hypot(t, y); return [(sd * t) / l, y / l, 0]; }; return [n(1, lerp(0.2, 0.75, k)), n(lerp(1, 0.55, k), lerp(0.2, 1, k))]; });
  for (let i = 0; i + 1 < rows.length; i++) {
    const [, a, b] = rows[i], [, d, c] = rows[i + 1], q = [[a, N[i][0]], [d, N[i + 1][0]], [c, N[i + 1][1]], [b, N[i][1]]];
    for (const k of sd > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(q[k][0][0], q[k][0][1], -q[k][0][2]); nor.push(...q[k][1]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  K.add(g, M.ledge);
}

export function buildHulls(K, M) {
  const st = uniq([...range(S0, 14.8, 0.28), ...OPEN.flat(), ...BAND, 0.3, 0.45, 0.6, 0.8, SB, SF, 14.98, 15.1, 15.2, 15.3, 15.42, 15.55, 15.65, 15.72, S1]);

  for (const sd of [-1, 1]) {
    const H = K.side(sd);
    const under = (s, side) => {                  // canoe body from the topside row round to the keel
      const w = wl(s), b = yBase(s), k = yk(s), r = [];
      for (let j = 0; j <= NB; j++) { const a = (Math.PI * j) / (2 * NB); r.push([sd * (C(s) + side * w * Math.sin(a)), b + (k - b) * Math.cos(a), s]); }
      return r;                                   // keel first
    };

    // ---- outboard side, keel to sheer. The window band is let into the topsides, and a ledge in hull paint
    // slopes out from its foot: it faces the sky, which draws the long pale sweep seen along her sides. Rows that
    // occur twice keep the edges of the ledge and of the glass crisp.
    const out = st.map((s) => {
      const b = yBase(s), a0 = win0(s), a1 = win1(s), sh = sheer(s), h = ledge(s), L = a0 - h, inn = letIn(s), g = Math.max(a1 + 0.2 * (sh - a1), sh - 0.07), bt = Math.min(b + 0.09, lerp(b, L, 0.3));
      const ys = [[bt, 0], [lerp(bt, L, 0.35), 0], [lerp(bt, L, 0.7), 0], [L, 0], [L, 0], [a0, inn], [a0, inn], [a1, inn * 0.4], [a1, inn * 0.4], [Math.min(a1 + 0.014, g), 0], [g, 0], [sh, 0]];
      return [...under(s, 1), ...ys.map(([y, k]) => [sd * (tOut(s, y) - k), y, s])];
    });
    const jl = NB + 5, j0 = NB + 7;               // cells of the ledge and of the window band
    const inBand = (i) => st[i] >= BAND[0] - 1e-6 && st[i + 1] <= BAND[1] + 1e-6;
    shell(K, out, [sd, 0.15, 0], (i, j) => {
      if (j <= NB) return M.boot;
      if (j === jl - 1 || j === j0 - 1 || j === j0 + 1) return null;
      if (j === jl && inBand(i)) return null;
      if (j === j0 && inBand(i)) return isOpen(st[i], st[i + 1]) ? M.hullGlass : M.band;
      return j === NB + 11 && st[i] < 14.95 ? M.gel : M.navy;
    });
    shell(K, out, [sd, 0.15, 0], (i, j) => (j === j0 && isOpen(st[i], st[i + 1]) ? M.hullGlassIn : null));
    sweep(K, M, sd, st.map((s, i) => [s, out[i][jl], out[i][jl + 1]]).filter(([s]) => s >= BAND[0] - 1e-6 && s <= BAND[1] + 1e-6));

    // ---- inboard side: scoops, under the bridgedeck, free bows
    const inner = (sa, sb, rows, matTop) => {
      const ss = st.filter((s) => s >= sa - 1e-6 && s <= sb + 1e-6);
      const g = ss.map((s) => [...under(s, -1), ...rows(s).slice(1).map(([u, y]) => [sd * u, y, s])]);
      shell(K, g, [-sd, -0.15, 0], (i, j) => (j <= NB ? M.boot : j === NB + 5 && matTop ? matTop : M.navy));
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
    const deck = (lo, hi, mat = M.nonskid) => {
      const q = ds.filter((s) => s >= lo - 1e-6 && s <= hi + 1e-6);
      K.band(q.map((s) => [sd * inD(s), sheer(s), s]), q.map((s) => [sd * Do(s), sheer(s), s]), mat, { walk: true, face: [0, 1, 0] });
    };
    deck(3.15, 9.5); deck(9.501, 14.98); deck(14.98, S1, M.navy);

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
    scoopFittings(K, M, sd);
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
  K.prism([[-0.54, 8.9], [0.54, 8.9], [0.7, 9.04], [0.7, 9.13], [pitU(9.13), 9.13], [1.35, 9.51], [-1.35, 9.51], [-pitU(9.13), 9.13], [-0.7, 9.13], [-0.7, 9.04]], 1.87, 1.93, M.nonskid, { walk: true });

  // ---- trampolines (the beam, sprit and lacing are in deck.js)
  const yN = (s) => sheer(s) - 0.05, q = uniq([...range(SF, 14.86, 0.35), 14.86]);
  K.band(q.map((s) => [-(Di(s) - 0.02), yN(s), s]), q.map((s) => [Di(s) - 0.02, yN(s), s]), M.net, { walk: true, face: [0, 1, 0] });
}

/** Rails, light, lockers and cleats round the sugar scoops, from the photographs of her stern. */
function scoopFittings(K, M, sd) {
  const T = (u) => sd * u, bu = (s, y) => bulwark(s) + 0.02 * (y - 0.35) / Math.max(0.1, sheer(s) - 0.35);
  // long rail up the outboard bulwark, another up the nose of the inboard one
  handle(K, M, [T(bu(0.72, 0.5)), 0.5, 0.72], [T(bu(1.3, 1.06)), 1.06, 1.3], [-sd * 0.05, 0, 0], 0.013, M.steel, { k: 0.06 });
  handle(K, M, [T(2.14), inTop(1.36) + 0.006, 1.36], [T(2.14), inTop(1.66) + 0.006, 1.66], [0, 0.02, -0.05], 0.013, M.steel, { k: 0.07 });
  handle(K, M, [T(inBulwark), 1.02, 1.78], [T(inBulwark), 1.36, 1.92], [sd * 0.045, 0, 0], 0.011, M.steel, { k: 0.1 });
  // stern light: a black oval with a pale lens
  const n = [0, 0.5, -0.86], F = frame([T(2.14), inTop(1.8) + 0.004, 1.8], n);
  plate(K, F, -0.032, 0.032, -0.075, 0.075, -0.004, 0.02, M.black, { r: 0.03, n: 3 }); plate(K, F, -0.017, 0.017, -0.045, 0.045, 0.016, 0.026, M.ink.white, { r: 0.016 });
  // locker lid in the outboard bulwark, fuel and water fillers on its cap
  const w = (s, y) => [T(bu(s, y) - 0.001), y, s];
  trace(K, roundPoly(rect(1.95, 2.45, 1.14, 1.5), 0.05, 3).map(([s, y]) => w(s, y)), 0.006, M.ink.seam, [-sd, 0, 0], { closed: true });
  turned(K, w(2.38, 1.32), [-sd, 0, 0], [[0.024, 0], [0.024, 0.004], [0.016, 0.006], [0.014, 0.002], [0, 0.002]], M.steel, 12);
  for (const s of [2.02, 2.2]) turned(K, [T(Do(s) - 0.13), sheer(s), s], [0, 1, 0], [[0.034, 0.002], [0.034, 0.008], [0.026, 0.01], [0, 0.009]], M.steel, 12);
  cleat(K, M, T(Do(2.85) - 0.14), sheer(2.85) - 0.002, 2.85, 0.17, -sd * 0.04);
  // drain in the lowest tread, ladder lid and lifting rings in the platform
  decal(K, M.pic.drain, rect(T(2.82) - 0.07, T(2.82) + 0.07, 1.27, 1.41).map(([t, s]) => [t, 0.5385, s]));
  const fl = (q, c = true) => trace(K, q.map(([t, s]) => [t, 0.35, s]), 0.008, M.ink.dark, [0, 1, 0], { closed: c });
  fl(rect(T(2.55), T(3.1), 0.06, 0.62)); for (const t of [2.64, 3.01]) decal(K, M.pic.ring, rect(T(t) - 0.03, T(t) + 0.03, 0.54, 0.6).map(([a, s]) => [a, 0.353, s]));
  for (const t of [2.3, 3.32]) padeye(K, M, [T(t), 0.35, 0.1], [0, 1, 0], 0.02);
  screws(K, M, [[T(2.4), 0.316, -0.006], [T(2.8), 0.316, -0.006], [T(3.2), 0.316, -0.006]], [0, 0, -1], 0.008);
  // courtesy lights in the risers
  for (const [s, y] of [[1.2, 0.44], [1.46, 0.645], [1.73, 0.85]]) { const c = s + 0.13 * Math.sin(Math.PI * 0.12) - 0.004; K.box(T(2.36), T(2.46), c - 0.006, c + 0.004, y - 0.012, y + 0.012, M.steel); }
}
