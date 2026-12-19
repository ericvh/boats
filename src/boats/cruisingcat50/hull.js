// Hulls with their windows and interior lining, bridgedeck, side decks, transom steps, foredeck and trampolines.
// ../cruisingcat54 builds its hulls from this file too, replacing the parts listed in Cruising cat 50 below.

import * as THREE from 'three';
import { C, Y, Do, Di, Ei, NOSE, TAIL, WINDOWS, DECK_HATCHES, hatchOutline, wl, yk, sheer, deckhead, uOut, tOut, tLin, tBase, smooth, lerp } from './lines.js';
import { range, uniq, mirror, roundPoly, rectOutline, panel, reveal, skin, fence } from './util.js';
import { fittings } from './parts.js';

const KI = 7;                    // rows on the inboard side above the waterline
const NB = 5;                    // rows per side below the waterline
const BOOT = 0.18;               // top of the antifouling
const Y7 = 0.7;                  // lower edge of the window panels
export const WALL = 0.14;        // bulwark thickness round the transom steps
const inBul = (s) => Do(s) - WALL;

/** Outboard rows above the waterline. */
const levels = (s) => {
  const h = sheer(s);
  return h > 1.45 ? [BOOT, 0.42, Y7, lerp(Y7, h, 1 / 3), lerp(Y7, h, 2 / 3), h] : [0.1, 0.25, 0.42, 0.62, 0.82, 1].map((f) => f * h);
};

/** Inboard skin above the waterline, f = 0 (waterline) .. 1 (top). */
function inboard(V, s, f) {
  const { sheer, Ei, inTop } = V, w = wl(s), A = [[-w, 0], [-(w + 0.07), 0.5], [-(C - 1.46), 0.8], [-(C - 1.39), Y.under]], brk = [0, 3 / 7, 5 / 7, 1];
  let k = 0;
  while (k < 2 && f > brk[k + 1]) k++;
  const g = (f - brk[k]) / (brk[k + 1] - brk[k]);
  let u = lerp(A[k][0], A[k + 1][0], g), y = lerp(A[k][1], A[k + 1][1], g);
  const bow = smooth(12.95, 13.45, s), stern = 1 - smooth(1.0, 1.35, s);
  if (bow > 0) { // free-standing bows: straight up to the inner deck edge
    u = lerp(u, -(w + (C - Di(s) - w) * Math.pow(f, 0.75)), bow);
    y = lerp(y, sheer(s) * f, bow);
  }
  if (stern > 0) { // beside the transom steps
    u = lerp(u, -(w + (C - Ei(s) - w) * Math.pow(f, 0.75)), stern);
    y = lerp(y, inTop(s) * f, stern);
  }
  return [u, y];
}
/** Top of the low inboard coaming beside the transom steps. */
const inTop = (s) => lerp(0.42, 1.2, Math.min(1, Math.max(0, (s - 0.1) / 1.1)));

function fan(K, ring, mat, faceZ) {
  const c = new THREE.Vector3(), pos = [];
  for (const p of ring) c.add(p);
  c.multiplyScalar(1 / ring.length);
  for (let j = 0; j < ring.length; j++) {
    const a = ring[j], b = ring[(j + 1) % ring.length];
    const n = a.clone().sub(c).cross(b.clone().sub(c));
    for (const p of n.z * faceZ >= 0 ? [c, a, b] : [c, b, a]) pos.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  K.add(g, mat);
}

/** Inner edge |t| of the side deck. */
const deckIn = (s) => (s < 5.87 ? 2.15 : s <= 12 ? tBase(s) - 0.03 : 0);

/** Transom: platform, two treads, then the cockpit level. */
function transom(K, M, F, H, { sheer, Ei, inTop }, X) {
  const sd = H.sd;
  const uI = (s) => Math.max(2.2, Ei(s) + 0.1);
  const curve = (s0, bulge) => { // riser line, bowed aft
    const a = uI(s0), b = inBul(s0);
    return range(0, 1, 1 / 8).map((f) => { const s = s0 - bulge * (1 - (2 * f - 1) ** 2); return [lerp(a, inBul(s), f), s]; });
  };
  const lines = [curve(0.12, 0.05), curve(1.04, 0.14), curve(1.56, 0.14), curve(2.08, 0.1)];
  const inlay = (poly, y) => { // teak set just inside the moulded edge
    const cx = poly.reduce((v, p) => v + p[0], 0) / poly.length, cs = poly.reduce((v, p) => v + p[1], 0) / poly.length;
    const a = Math.max(...poly.map((p) => Math.abs(p[0] - cx))), b = Math.max(...poly.map((p) => Math.abs(p[1] - cs)));
    H.prism(roundPoly(poly.map(([u, s]) => [cx + (u - cx) * (1 - 0.08 / a), cs + (s - cs) * (1 - 0.06 / b)]), 0.05, 2), y, y + 0.008, F.deck);
  };
  Y.steps.forEach((y, k) => {
    const poly = [...lines[k], ...lines[k + 1].slice().reverse()];
    H.prism(poly, y - 0.04, y, M.gel, { walk: true });
    inlay(poly, y);
    fence(K, lines[k + 1].map(([u, s]) => [sd * u, s]), y, k < 2 ? Y.steps[k + 1] : Y.sole, M.gel, [0, 0, 1]);
  });
  { const r = range(0.1, 1.12, 0.17); K.band(r.map((s) => [sd * (uI(s) - 0.05), Y.steps[0] - 0.045, s]), r.map((s) => [sd * (inBul(s) + 0.04), Y.steps[0] - 0.045, s]), M.gel, { face: [0, 1, 0] }); } // closes the joint round the platform
  // aft lip of the platform, bulwark and low inboard coaming
  fence(K, lines[0].map(([u, s]) => [sd * u, s]), 0.1, Y.steps[0], M.gel, [0, 0, 1]);
  H.prism([[2.5, 0.03], [3.3, 0.03], [3.4, 0.1], [inBul(0.3), 0.3], [2.4, 0.3], [2.38, 0.1]], 0.2, 0.29, M.gel);
  const ws = uniq([0.03, ...range(0.12, 3.95, 0.16)]), ends = [...lines.slice(1).map((l) => l[8][1] + 0.01), 3.5]; // where each level stops at the bulwark
  const stepAt = (s) => [...Y.steps, Y.sole, Y.tread][ends.filter((e) => s >= e).length] - 0.05;
  const wss = uniq([...ws, ...ends.flatMap((e) => [e, e - 0.0001])]);
  K.band(wss.map((s) => [sd * inBul(s), Math.min(stepAt(s), sheer(s) - 0.01), s]), wss.map((s) => [sd * inBul(s), sheer(s), s]), M.gel, { face: [-sd, 0, 0] });
  K.band(ws.map((s) => [sd * inBul(s), sheer(s), s]), ws.map((s) => [sd * Do(s), sheer(s), s]), M.gel, { face: [0, 1, 0] });
  const cs = [0.03, ...range(0.12, 1.28, 0.145)];
  K.band(cs.map((s) => [sd * uI(s), 0.25, s]), cs.map((s) => [sd * uI(s), inTop(s), s]), M.gel, { face: [sd, 0, 0] });
  K.band(cs.map((s) => [sd * (Ei(s) - 0.005), inTop(s), s]), cs.map((s) => [sd * uI(s), inTop(s), s]), M.gel, { face: [0, 1, 0] });
  H.wallU(2.2, 1.28, 2.1, 0.55, Y.sole, 1, M.gel);
  H.wallS(0.034, Ei(0.03), Do(0.03), 0.25, inTop(0.03), 1, M.gel);                     // inner face of the lip across the stern
  stepRails(M, X, sd, (s) => [Do(s) - 0.07, sheer(s)], [0.22, 0.6, 1.1, 1.6, 2.2]); stepRails(M, X, sd, (s) => [uI(s) - 0.05, inTop(s)], [0.3, 0.75, 1.2]);
  for (const [k, l] of lines.slice(1).entries()) { const [u, s] = l[4]; X.frame([sd * u, Y.steps[k] + 0.17, s - 0.001], [0, 0, 1]).disc(0, 0, 0, 0.006, 0.02, M.steel, { seg: 10 }); }       // light in each riser
}

/** Handrail beside the steps: at(s) gives its [|t|, height of the moulding] at each foot in ss. */
export function stepRails(M, X, sd, at, ss) {
  const p = (s, h) => { const [u, y] = at(s); return [sd * u, y + h, s]; }, a = ss[0], b = ss[ss.length - 1];
  X.tube([p(a, -0.02), [p(a, 0)[0], p(a, 0.09)[1], a + 0.015], ...ss.slice(1, -1).map((s) => p(s, 0.09)), p(b, 0.09), [p(b, 0)[0], p(b, -0.02)[1], b + 0.05]], 0.014, M.steel, { bend: 0.06, n: 3, seg: 8 });
  for (const s of ss.slice(1, -1)) X.tube([p(s, -0.02), p(s, 0.09)], 0.011, M.steel);
}

/**
 * Guard rails 720 mm high (published): stanchions in bases, a tube along the top and a wire below, open at the boarding gate,
 * where both ends turn down to the deck. start: where the top rail begins, as [t, y, s]; gate: its two ends [s].
 */
export function guardRails(K, M, F, X, sd, sheer, { posts, start, gate: [g0, g1] }) {
  const at = (s, h, d = 0) => [sd * (Do(s) - 0.07 - d), sheer(s) + h, s], foot = (p) => X.lathe([p[0], sheer(p[2]), p[2]], [0, 1, 0], [[0.036, 0], [0.034, 0.008], [0.021, 0.016], [0.02, 0.07]], M.steel, 10);
  for (const s of posts) { K.rod(at(s, 0), at(s, 0.71), 0.013, M.steel); foot(at(s, 0)); }
  const top = sheer(15) + 0.72, bowO = [sd * 3.03, top, 15.0], bowI = [sd * 2.76, top, 15.0], inAft = [sd * 2.5, sheer(14.1) + 0.72, 14.1], down = (p) => [p[0], sheer(15), p[2]];
  const aft = [...start, ...range(Math.max(5.4, posts[0]), g0 - 0.08, 0.6).map((s) => at(s, 0.72)), at(g0, 0.72), at(g0 + 0.005, 0)], fwd = [at(g1 - 0.005, 0), at(g1, 0.72), ...range(g1 + 0.1, 14.4, 0.8).map((s) => at(s, 0.72)), bowO, bowI, inAft, [inAft[0], sheer(14.1), 14.1]];
  for (const l of [aft, fwd]) X.tube(l, 0.0135, M.steel, { bend: 0.1, n: 3, seg: 7 });
  for (const p of [bowO, bowI]) { K.rod(down(p), p, 0.013, M.steel); foot(p); } foot(inAft); foot(at(g0, 0)); foot(at(g1, 0));
  X.tube(aft.slice(start.length ? start.length - 1 : 0, -2).map(([t, y, s]) => [t, y - 0.36, s]).concat([at(g0, 0.36)]), 0.005, M.steel, { seg: 5 }); X.tube([at(g1, 0.36), ...fwd.slice(2, -4).map(([t, y, s]) => [t, y - 0.36, s]), [bowO[0], bowO[1] - 0.36, 15], [bowI[0], bowI[1] - 0.36, 15], [inAft[0], inAft[1] - 0.36, 14.1]], 0.005, M.steel, { seg: 5 });
  // boarding gate: two hoops standing in on the deck, and the folding ladder stowed between them (photo 5 of the example boat)
  for (const s of [g0 + 0.07, g1 - 0.07]) X.tube([at(s, 0), at(s, 0.8), at(s, 0.8, 0.2), at(s, 0, 0.2)], 0.0125, M.steel, { bend: 0.1, n: 4, seg: 7 });
  for (const h of [0.3, 0.56]) X.tube([at(g0 + 0.07, h), at(g1 - 0.07, h)], 0.011, M.steel);
  for (const h of [0.14, 0.43]) { const a = at(g0 + 0.07, h), b = at(g1 - 0.07, h); X.beam([a[0] + sd * 0.004, a[1], a[2]], [b[0] + sd * 0.004, b[1], b[2]], 0.05, 0.018, F.deck); }
  // seat in the bow rail, side light on its outer post
  X.soft([[2.73, 14.7], [3.04, 14.7], [3.0, 14.99], [2.77, 14.99]].map(([u, s]) => [sd * u, s]), sheer(15) + 0.42, sheer(15) + 0.45, F.deck, 0.01);
  X.tube([[sd * 2.74, sheer(15) + 0.41, 14.99], [sd * 2.72, sheer(15) + 0.41, 14.7], [sd * 3.05, sheer(15) + 0.41, 14.7], [sd * 3.03, sheer(15) + 0.41, 14.99]], 0.01, M.steel, { bend: 0.03 });
  const L = X.frame([sd * 3.05, sheer(15) + 0.6, 14.98], [sd * 0.7, 0, -1]); L.box(-0.03, 0.03, -0.045, 0.045, 0, 0.055, 'black', 0.012); L.box(-0.02, 0.02, -0.03, 0.03, 0.04, 0.06, sd < 0 ? 'red' : 'green', 0.01);
}
const rails = (K, M, F, H, { sheer }, X) => guardRails(K, M, F, X, H.sd, sheer, { posts: [5.4, 6.3, 8.05, 9.3, 10.6, 11.9, 13.2, 14.4], start: [[H.sd * (Do(5.4) - 0.07), sheer(5.4), 5.385]], gate: [6.95, 7.55] });

/** The parts of the hull that another boat may replace. */
const CAT50 = {
  sheer, Ei, uOut, tOut, tLin, levels, inTop, transom, rails,
  stations: [...range(0.03, 15.44, 0.24), 0.1, 0.25],
  vent: [[1.65, 0.98], [3.5, 0.95], [3.66, 1.17], [2.7, 1.14]],
  ribs: range(2.0, 3.5, 0.125),                                                  // slats in the vent [s]
  hatchUp: 0.018,                                                                  // deck hatch panes above the deck
  slabAft: () => [[2.2, 1.28], [2.2, 2.08], [2.45, 2.0], [2.8, 1.98], [3.2, 2.0], [inBul(2.08), 2.08]], // cockpit edge at the steps
};

export function buildHulls(K, M, F, variant = {}) {
  const V = { ...CAT50, ...variant }, { sheer, uOut, tOut, tLin, levels } = V, X = fittings(K, M, F);
  const edges = WINDOWS.flatMap((p) => [p.s0, p.s1]);
  const st = uniq([...V.stations, 12.95, 13.45, 15.3, 15.38, ...edges]);
  const ls = uniq([...range(3.38, 13.78, 0.25), ...edges]);                       // stations of the interior lining
  const inPanel = (a, b) => WINDOWS.some((p) => a >= p.s0 - 1e-6 && b <= p.s1 + 1e-6);

  for (const sd of [-1, 1]) {
    const H = K.side(sd), out = (s, y) => [sd * tOut(s, y), y, s], lin = (s, y) => [sd * tLin(s, y), y, s];

    // ---- bottom and inboard side
    const P = st.map((s) => {
      const w = wl(s), kd = yk(s), row = [];
      for (let j = KI; j >= 1; j--) row.push(inboard(V, s, j / KI));
      for (let j = 0; j <= 2 * NB; j++) { const a = (Math.PI * j) / (2 * NB); row.push([-w * Math.cos(a), kd * Math.sin(a)]); }
      row.push([uOut(s, levels(s)[0]), levels(s)[0]]);
      return row.map(([u, y]) => new THREE.Vector3(sd * (C + u), y, -s));
    });
    const wet = (j) => j >= KI;
    K.grid(P, M.antifoul, { flip: sd < 0, only: (i, j) => wet(j) });
    K.grid(P, M.gel, { flip: sd < 0, only: (i, j) => !wet(j) });
    const ring = [...P[0], ...levels(st[0]).slice(1).map((y) => new THREE.Vector3(sd * tOut(st[0], y), y, -st[0]))];
    fan(K, ring, M.gel, 1);

    // ---- topsides, with real openings for the windows
    skin(K, st, levels, out, M.gel, [sd, 0, 0], { only: (i, j) => !(j >= 2 && inPanel(st[i], st[i + 1])) });
    for (const p of WINDOWS) {
      const ss = st.filter((s) => s >= p.s0 - 1e-6 && s <= p.s1 + 1e-6);
      const sides = (s) => levels(s).slice(3, 5).map((y) => [s, y]);
      const outline = [...ss.map((s) => [s, Y7]), ...sides(p.s1), ...ss.slice().reverse().map((s) => [s, sheer(s)]), ...sides(p.s0).reverse()];
      const holes = p.w.map((w) => roundPoly(w, 0.1, 3));
      panel(K, outline, holes, out, M.gel, [sd, 0, 0]);
      const li = ls.filter((s) => s >= p.s0 - 1e-6 && s <= p.s1 + 1e-6), mid = (s) => [s, lerp(Y7, deckhead(s), 0.5)];
      panel(K, [...li.map((s) => [s, Y7]), mid(p.s1), ...li.slice().reverse().map((s) => [s, deckhead(s)]), mid(p.s0)], holes, lin, F.lining, [-sd, 0, 0]);
      for (const h of holes) {
        panel(K, h, [], (s, y) => [sd * (tOut(s, y) - 0.006), y, s], M.hullGlass, [sd, 0, 0]);
        reveal(K, h, out, lin, M.gel2);
        X.tube(h.map(([s, y]) => [sd * (tOut(s, y) + 0.001), y, s]), 0.012, M.gel, { seg: 5, closed: true });              // raised frame
      }
    }
    // dark engine-room vent aft
    const vent = roundPoly(V.vent, 0.04), skinAt = (d) => (s, y) => [sd * (tOut(s, y) + d), y, s];
    panel(K, vent, [], skinAt(0.004), M.darkGlass, [sd, 0, 0]); X.tube(vent.map(([s, y]) => skinAt(0.002)(s, y)), 0.009, M.gel, { seg: 5, closed: true });
    const ribTop = (s) => (s < 2.7 ? lerp(0.98, 1.14, (s - 1.69) / 1.01) : lerp(1.14, 1.17, (s - 2.7) / 0.96)) - 0.018;
    for (const s of V.ribs) X.ink((m) => K.quad([[s, 0.98], [s + 0.035, 0.98], [s - 0.005, ribTop(s)], [s - 0.04, ribTop(s)]].map(([a, b]) => skinAt(0.0075)(a, b)), m, { face: [sd, 0, 0] }), 'mid');
    // outlets just above the waterline aft, and a fine double line at the sheer
    for (const [s, y] of [[1.15, 0.3], [1.5, 0.36], [8.0, 0.34], [9.0, 0.34]]) { const L = X.frame([sd * tOut(s, y), y, s], [sd, -0.35, 0]); L.disc(0, 0, -0.01, 0.006, 0.034, M.steel, { seg: 12 }); L.disc(0, 0, 0.006, 0.0075, 0.023, 'black', { seg: 12 }); }
    X.tube(range(4, 15.2, 0.45).map((s) => skinAt(0)(s, sheer(s) - 0.055)), 0.011, M.gel, { seg: 6 });                                     // rounded line under the deck edge

    // ---- interior lining, outboard side of the cabins
    const lv = (s) => [-0.27, 0.02, 0.35, Y7, lerp(Y7, deckhead(s), 0.5), deckhead(s)];
    skin(K, ls, lv, lin, F.lining, [-sd, 0, 0], { only: (i, j) => !(j >= 3 && inPanel(ls[i], ls[i + 1])) });

    // ---- side deck
    const deck = (s, u) => [sd * u, sheer(s), s], under = (s, u) => [sd * u, deckhead(s), s];
    for (const [a, b] of [[3.95, 5.87], [5.8701, 12]]) {
      const holes = DECK_HATCHES.filter(([, s]) => s > a && s < b).map(hatchOutline);
      panel(K, rectOutline(range(a, b, 0.3), deckIn, Do), holes, deck, M.nonskid, [0, 1, 0], { walk: true });
      for (const h of holes) { // frame, acrylic pane (safe to walk on) and the light well down to the cabin
        const c = [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[2][1]) / 2], q = h.map(([s, u]) => [sd * u, sheer(s) + V.hatchUp, s]);
        K.quad(q, M.glass, { face: [0, 1, 0], walk: true });
        reveal(K, h, deck, under, M.gel2);
        const big = h.map(([s, u]) => [c[0] + (s - c[0]) * 1.12, c[1] + (u - c[1]) * 1.12]);
        K.prism(roundPoly(big.map(([s, u]) => [sd * u, s]), 0.05), sheer(c[0]) - 0.02, sheer(c[0]) + V.hatchUp + 0.006, F.hatchRim, { holes: [h.map(([s, u]) => [sd * u, s]).reverse()] }); // K, not H: side().prism does not mirror holes
        const yh = sheer(c[0]) + V.hatchUp, w = h[1][0] - c[0]; for (const d of [-0.13, 0.13]) X.lathe([sd * (c[1] + d), yh, c[0] - w + 0.06], [0, 1, 0], [[0.026, 0], [0.026, 0.008], [0.001, 0.01]], 'black', 10); // latches
        X.frame([sd * c[1], yh, c[0] + w + 0.012], [0, 1, 0], [0, 0, -1]).box(-0.13, 0.13, -0.014, 0.014, 0.004, 0.022, F.hatchRim, 0.006);                                                       // hinge
      }
      // smooth margins round the non-skid, and joints across it
      const strip = (f, g, ss) => K.band(ss.map((s) => [sd * f(s), sheer(s) + 0.003, s]), ss.map((s) => [sd * g(s), sheer(s) + 0.003, s]), M.gel, { face: [0, 1, 0] });
      strip((s) => Do(s) - 0.15, (s) => Do(s), range(a, b, 0.3)); strip(deckIn, (s) => deckIn(s) + 0.07, range(a, b, 0.3));
      for (const s of [4.45, 6.35, 8.12, 9.2, 10.6, 11.25]) if (s > a && s < b) H.quad([[deckIn(s), sheer(s) + 0.003, s - 0.02], [Do(s), sheer(s) + 0.003, s - 0.02], [Do(s), sheer(s) + 0.003, s + 0.02], [deckIn(s), sheer(s) + 0.003, s + 0.02]], M.gel, { face: [0, 1, 0] });
    }
    // solid foredeck and free-standing bows
    const fs = range(12, 13.39, 0.25);
    K.band(fs.map((s) => [0, sheer(s), s]), fs.map((s) => [sd * Do(s), sheer(s), s]), M.nonskid, { walk: true, face: [0, 1, 0] });
    const bs = uniq([...range(13.39, 15.44, 0.2), 13.5, 13.75]);
    K.band(bs.map((s) => [sd * Di(s), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.nonskid, { walk: true, face: [0, 1, 0] });

    const edge = (f, g, ss) => K.band(ss.map((s) => [sd * f(s), sheer(s) + 0.003, s]), ss.map((s) => [sd * g(s), sheer(s) + 0.003, s]), M.gel, { face: [0, 1, 0] });
    edge((s) => Do(s) - 0.15, Do, fs); edge((s) => Do(s) - Math.min(0.1, (Do(s) - Di(s)) * 0.3), Do, bs); edge(Di, (s) => Di(s) + Math.min(0.07, (Do(s) - Di(s)) * 0.25), bs);
    edge(() => 1.78, () => 1.82, fs); for (const s of [12.06, 13.42]) H.quad([[s < 13 ? 1.9 : 2.0, 0, -0.02], [Do(s), 0, -0.02], [Do(s), 0, 0.02], [s < 13 ? 1.9 : 2.0, 0, 0.02]].map(([u, , d]) => [u, sheer(s) + 0.0035, s + d]), M.gel, { face: [0, 1, 0] });

    V.transom(K, M, F, H, V, X);

    // ---- engine-room hatch, then one teak tread up to the side deck
    H.prism(roundPoly([[2.3, 2.12], [3.35, 2.12], [3.35, 3.15], [2.3, 3.15]], 0.07), Y.sole, Y.sole + 0.003, F.charcoal); X.soft(roundPoly([[2.31, 2.13], [3.34, 2.13], [3.34, 3.14], [2.31, 3.14]], 0.07).map(([u, s]) => [sd * u, s]), Y.sole - 0.01, Y.sole + 0.012, M.gel, 0.006, { seg: 1 }); H.prism(roundPoly([[2.36, 2.18], [3.29, 2.18], [3.29, 3.09], [2.36, 3.09]], 0.05), Y.sole + 0.012, Y.sole + 0.018, F.deck);
    for (const [u, s] of [[2.55, 2.28], [3.1, 2.28]]) X.latch(X.frame([sd * u, Y.sole + 0.018, s], [0, 1, 0], [0, 0, -1]));
    const tr = [3.5, 3.95], treadPoly = [[2.15, tr[0]], [inBul(tr[0]), tr[0]], [inBul(tr[1]), tr[1]], [2.15, tr[1]]];
    H.prism(treadPoly, Y.tread - 0.03, Y.tread, M.gel, { walk: true });
    H.box(2.3, 3.45, 3.56, 3.88, Y.tread, Y.tread + 0.008, F.deck);
    H.wallS(tr[0], 2.15, inBul(tr[0]), Y.sole, Y.tread, -1, M.gel);
    H.wallS(tr[1], 2.15, Do(tr[1]), Y.tread, sheer(tr[1]), -1, M.gel);
    H.box(2.155, 2.2, tr[0], tr[1], Y.tread - 0.01, sheer(tr[1]), M.gel);               // keeps the cabin's side panel and its knobs out of sight

    V.rails(K, M, F, H, V, X);
    // keel and rudder (simple fins; depth from the published draft)
    H.prism(fin(C, 6.0, 9.6, 0.16), -1.35, -0.4, M.antifoul);
    H.prism(fin(C, 0.55, 1.15, 0.05), -1.15, -0.1, M.antifoul);
  }

  // ---- cockpit sole: one slab from the aft beam to the saloon door, its underside is the bridgedeck
  const e = [...V.slabAft(), [inBul(2.8), 2.8], [inBul(3.5), 3.5], [2.13, 3.5], [2.13, 5.87]];
  const aft = mirror(TAIL);
  const outline = [...aft, ...e, ...e.slice().reverse().map(([t, s]) => [-t, s])];
  K.prism(outline, Y.under, Y.sole - 0.004, M.gel);
  K.prism(outline, Y.sole - 0.004, Y.sole, F.deck, { walk: true });

  // ---- bridgedeck underside, sweeping up into the centre nose
  const yU = (s) => lerp(Y.under, 1.42, smooth(12, 15.1, s)), hw = (s) => { // half-width of the nose at s
    if (s <= 13.39) return 2.0;
    for (let i = NOSE.length - 1; i > 0; i--) if (s <= NOSE[i - 1][1] && s >= NOSE[i][1]) { const [a, b] = [NOSE[i], NOSE[i - 1]]; return lerp(a[0], b[0], (s - a[1]) / Math.max(1e-6, b[1] - a[1])); }
    return 0.2;
  };
  K.quad([[-1.39, Y.under, 5.87], [1.39, Y.under, 5.87], [1.39, Y.under, 12], [-1.39, Y.under, 12]], M.gel, { face: [0, -1, 0] });
  const us = uniq([...range(12, 15.12, 0.2), 13.39]);
  K.band(us.map((s) => [-(s < 13 ? 1.39 : hw(s)), yU(s), s]), us.map((s) => [s < 13 ? 1.39 : hw(s), yU(s), s]), M.gel2);
  const rim = mirror(NOSE);
  K.prism([...rim, [0, 13.3]], 1.7, sheer(13.6), M.nonskid, { walk: true });
  fence(K, rim, yU, 1.76, M.gel2);
  K.sheet(13.39, [[-2.0, 0.75], [-1.39, Y.under], [1.39, Y.under], [2.0, 0.75], [2.0, 1.76], [-2.0, 1.76]], M.gel2);

  // ---- trampolines either side of the nose, crossbeam, bowsprit
  for (const sd of [-1, 1]) {
    const pts = NOSE.filter(([t]) => t >= 0.3).map(([t, s]) => [sd * t, s]);
    K.band(pts.map(([t, s]) => [t, 1.71, s]), pts.map(([t, s]) => [sd * (Di(Math.max(13.5, s)) - 0.02), 1.71, s]), M.net, { walk: true, face: [0, 1, 0] });
  }
  bow(K, M, F.spar || M.alu, X);
}

/** Crossbeam, lacing of the nets, slotted platform of the bowsprit and the anchor under it (photos 3, 4 and 11 of the example boat). */
function bow(K, M, spar, X) {
  K.rod([-2.8, 1.66, 15.12], [2.8, 1.66, 15.12], 0.085, spar, { seg: 18 });
  for (const sd of [-1, 1]) {
    X.ink((m) => K.quad([[sd * 0.3, 1.725, 15.058], [sd * 2.76, 1.725, 15.058], [sd * 2.76, 1.74, 15.078], [sd * 0.3, 1.74, 15.078]], m, { face: [0, 0.7, 0.7] }), 'dark');                     // groove for the net
    K.box(sd * 2.755, sd * 2.772, 14.98, 15.26, 1.55, 1.765, spar); for (const [y, s] of [[1.6, 15.02], [1.6, 15.22], [1.73, 15.02], [1.73, 15.22]]) X.frame([sd * 2.754, y, s], [-sd, 0, 0]).disc(0, 0, 0, 0.01, 0.012, M.steel, { seg: 6 });
    K.box(sd * 2.56, sd * 2.66, 15.06, 15.18, 1.735, 1.76, spar);
    // webbing round the net and the line that laces it
    const nose = NOSE.filter(([t]) => t >= 0.3).map(([t, s]) => [sd * t, s]), hull = range(13.5, 15.0, 0.25).map((s) => [sd * (Di(s) - 0.02), s]), beam = range(0.4, 2.6, 0.55).map((t) => [sd * t, 15.04]);
    for (const [l, d] of [[nose, [sd * 0.75, 0.6]], [hull, [-sd, 0]], [beam, [0, -1]]]) {
      const q = (k) => l.map(([t, s]) => [t + d[0] * k, 1.7135, s + d[1] * k]); X.ink((m) => K.band(q(0.07), q(0.11), m, { face: [0, 1, 0] }), 'plastic');
      const zig = []; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.13)); for (let j = 0; j < n; j++) for (const [f, k] of [[j / n, 0.0], [(j + 0.5) / n, 0.09]]) zig.push([lerp(a[0], b[0], f) + d[0] * k, 1.718, lerp(a[1], b[1], f) + d[1] * k]); }
      X.tube(zig, 0.005, 'rope', { seg: 4 });
    }
  }
  // bowsprit: a channel of two plates carrying the platform, tapering forward
  const w = (s) => lerp(0.3, 0.1, (s - 15.1) / 0.85), slot = (a, b, f0, f1) => [[w(a) * f0, a], [w(a) * f1, a], [w(b) * f1, b], [w(b) * f0, b]], top = [[-w(15.1), 15.1], [w(15.1), 15.1], [w(15.95), 15.95], [-w(15.95), 15.95]];
  K.prism(top, 1.752, 1.776, spar, { holes: [[15.26, 15.4], [15.46, 15.6], [15.66, 15.78]].flatMap(([a, b]) => [slot(a, b, -0.8, -0.12), slot(a, b, 0.12, 0.8)]) });
  for (const sd of [-1, 1]) { const o = [[14.95, 1.5], [15.2, 1.5], [15.97, 1.68], [15.97, 1.77], [14.95, 1.77]]; for (const [t, f] of [[0.075, -1], [0.087, 1]]) panel(K, o, [], (s, y) => [sd * t, y, s], spar, [sd * f, 0, 0]); K.band([...o, o[0]].map(([s, y]) => [sd * 0.075, y, s]), [...o, o[0]].map(([s, y]) => [sd * 0.087, y, s]), spar); X.tube([[sd * w(15.1), 1.764, 15.1], [sd * w(15.95), 1.764, 15.95]], 0.014, spar, { seg: 7 }); }
  X.lathe([-0.07, 1.7, 15.9], [1, 0, 0], [[0.045, 0], [0.028, 0.07], [0.045, 0.14]], 'black', 14); K.rod([-0.1, 1.7, 15.9], [0.1, 1.7, 15.9], 0.01, M.steel, { seg: 6 });
  // anchor drawn up to the roller, its fluke tucked under the platform
  K.as('anchor', () => {                        // apart, so the simulator can let it go
    X.beam([0, 1.735, 15.1], [0, 1.72, 15.98], 0.02, 0.05, M.steel); X.beam([0, 1.73, 15.96], [0, 1.45, 15.84], 0.02, 0.055, M.steel);
  const tip = [0, 1.28, 15.36], back = [0, 1.5, 15.92]; for (const sd of [-1, 1]) for (const d of [0, -0.012]) { const p = [tip, [sd * 0.17, 1.46, 15.7], [sd * 0.13, 1.5, 15.96], back].map(([t, y, s]) => [t, y + d, s]); K.quad(p, M.steel, { face: [0, d ? -1 : 1, 0] }); }
  });
}

const fin = (c, s0, s1, w) => [[c, s0], [c + w / 2, lerp(s0, s1, 0.35)], [c + w / 2, lerp(s0, s1, 0.7)], [c, s1], [c - w / 2, lerp(s0, s1, 0.7)], [c - w / 2, lerp(s0, s1, 0.35)]];
