// Hulls with their windows and interior lining, bridgedeck, side decks, transom steps, foredeck and trampolines.
// ../xquisitex54 builds its hulls from this file too, replacing the parts listed in X5 below.

import * as THREE from 'three';
import { C, Y, Do, Di, Ei, NOSE, TAIL, WINDOWS, DECK_HATCHES, hatchOutline, wl, yk, sheer, deckhead, uOut, tOut, tLin, tBase, smooth, lerp } from './lines.js';
import { range, uniq, mirror, roundPoly, rectOutline, panel, reveal, skin, fence } from './util.js';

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
function transom(K, M, F, H, { sheer, Ei, inTop }) {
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
    H.prism(poly.map(([u, s]) => [cx + (u - cx) * (1 - 0.06 / a), cs + (s - cs) * (1 - 0.05 / b)]), y, y + 0.008, F.deck);
  };
  Y.steps.forEach((y, k) => {
    const poly = [...lines[k], ...lines[k + 1].slice().reverse()];
    H.prism(poly, y - 0.04, y, M.gel, { walk: true });
    inlay(poly, y);
    fence(K, lines[k + 1].map(([u, s]) => [sd * u, s]), y, k < 2 ? Y.steps[k + 1] : Y.sole, M.gel, [0, 0, 1]);
  });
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
  // handrails on both sides of the steps
  K.pipe([0.2, 0.9, 1.6, 2.2].map((s) => [sd * (Do(s) - 0.07), sheer(s) + 0.07, s]), 0.014, M.steel);
  K.pipe([0.3, 0.75, 1.2].map((s) => [sd * (uI(s) - 0.05), inTop(s) + 0.06, s]), 0.014, M.steel);
}

/** Guard rails (720 mm, published). */
function rails(K, M, F, H, { sheer }) {
  const sd = H.sd;
  const at = (s, h) => [sd * (Do(s) - 0.07), sheer(s) + h, s], posts = [5.4, 6.7, 8.0, 9.3, 10.6, 11.9, 13.2, 14.4];
  for (const s of posts) K.rod(at(s, 0), at(s, 0.72), 0.014, M.steel);
  const bowO = [sd * 3.03, sheer(15.0) + 0.72, 15.0], bowI = [sd * 2.76, sheer(15.0) + 0.72, 15.0], inAft = [sd * 2.5, sheer(14.1) + 0.72, 14.1];
  for (const p of [bowO, bowI, inAft]) K.rod([p[0], sheer(15), p[2]], p, 0.014, M.steel);
  const line = [...range(5.4, 14.4, 0.75).map((s) => at(s, 0.72)), bowO];
  K.pipe(line, 0.013, M.steel); K.pipe([bowO, bowI, inAft], 0.014, M.steel);
  K.pipe(line.map(([t, y, s]) => [t, y - 0.36, s]), 0.005, M.steel);
  H.box(2.72, 3.06, 14.72, 14.98, sheer(15) + 0.42, sheer(15) + 0.45, F.deck);      // seat in the bow rail
}

/** The parts of the hull that another boat may replace. */
const X5 = {
  sheer, Ei, uOut, tOut, tLin, levels, inTop, transom, rails,
  stations: [...range(0.03, 15.44, 0.24), 0.1, 0.25],
  vent: [[1.65, 0.98], [3.5, 0.95], [3.66, 1.17], [2.7, 1.14]],
  hatchUp: 0.018,                                                                  // deck hatch panes above the deck
  slabAft: () => [[2.2, 1.28], [2.2, 2.08], [2.45, 2.0], [2.8, 1.98], [3.2, 2.0], [inBul(2.08), 2.08]], // cockpit edge at the steps
};

export function buildHulls(K, M, F, variant = {}) {
  const V = { ...X5, ...variant }, { sheer, uOut, tOut, tLin, levels } = V;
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
      panel(K, [...li.map((s) => [s, Y7]), mid(p.s1), ...li.slice().reverse().map((s) => [s, deckhead(s)]), mid(p.s0)], holes, lin, M.liner, [-sd, 0, 0]);
      for (const h of holes) {
        panel(K, h, [], (s, y) => [sd * (tOut(s, y) - 0.006), y, s], M.hullGlass, [sd, 0, 0]);
        reveal(K, h, out, lin, M.gel2);
      }
    }
    // dark engine-room vent aft
    panel(K, roundPoly(V.vent, 0.04), [], (s, y) => [sd * (tOut(s, y) + 0.004), y, s], M.darkGlass, [sd, 0, 0]);

    // ---- interior lining, outboard side of the cabins
    const lv = (s) => [-0.27, 0.02, 0.35, Y7, lerp(Y7, deckhead(s), 0.5), deckhead(s)];
    skin(K, ls, lv, lin, M.liner, [-sd, 0, 0], { only: (i, j) => !(j >= 3 && inPanel(ls[i], ls[i + 1])) });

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
        K.prism(roundPoly(big.map(([s, u]) => [sd * u, s]), 0.05), sheer(c[0]) - 0.02, sheer(c[0]) + V.hatchUp + 0.006, M.black, { holes: [h.map(([s, u]) => [sd * u, s]).reverse()] }); // K, not H: side().prism does not mirror holes
      }
    }
    // solid foredeck and free-standing bows
    const fs = range(12, 13.39, 0.25);
    K.band(fs.map((s) => [0, sheer(s), s]), fs.map((s) => [sd * Do(s), sheer(s), s]), M.nonskid, { walk: true, face: [0, 1, 0] });
    const bs = uniq([...range(13.39, 15.44, 0.2), 13.5, 13.75]);
    K.band(bs.map((s) => [sd * Di(s), sheer(s), s]), bs.map((s) => [sd * Do(s), sheer(s), s]), M.nonskid, { walk: true, face: [0, 1, 0] });

    V.transom(K, M, F, H, V);

    // ---- engine-room hatch, then one teak tread up to the side deck
    H.box(2.32, 3.33, 2.14, 3.13, Y.sole, Y.sole + 0.012, M.gel); H.box(2.36, 3.29, 2.18, 3.09, Y.sole + 0.012, Y.sole + 0.018, F.deck);
    const tr = [3.5, 3.95], treadPoly = [[2.15, tr[0]], [inBul(tr[0]), tr[0]], [inBul(tr[1]), tr[1]], [2.15, tr[1]]];
    H.prism(treadPoly, Y.tread - 0.03, Y.tread, M.gel, { walk: true });
    H.box(2.3, 3.45, 3.56, 3.88, Y.tread, Y.tread + 0.008, F.deck);
    H.wallS(tr[0], 2.15, inBul(tr[0]), Y.sole, Y.tread, -1, M.gel);
    H.wallS(tr[1], 2.15, Do(tr[1]), Y.tread, sheer(tr[1]), -1, M.gel);
    H.box(2.155, 2.2, tr[0], tr[1], Y.tread - 0.01, sheer(tr[1]), M.gel);               // keeps the cabin's side panel and its knobs out of sight

    V.rails(K, M, F, H, V);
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
  K.rod([-2.78, 1.66, 15.12], [2.78, 1.66, 15.12], 0.085, F.spar || M.alu, { seg: 12 });
  K.box(-0.14, 0.14, 15.0, 15.93, 1.66, 1.78, F.spar || M.alu);
}

const fin = (c, s0, s1, w) => [[c, s0], [c + w / 2, lerp(s0, s1, 0.35)], [c + w / 2, lerp(s0, s1, 0.7)], [c, s1], [c - w / 2, lerp(s0, s1, 0.7)], [c - w / 2, lerp(s0, s1, 0.35)]];
