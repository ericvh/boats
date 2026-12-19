// Superstructure: coachroof and glazing, hardtop and lounge deck, helm station, cockpit, transom.
// Plan positions are traced from the builder's plans; heights and arrangement were checked against the
// designer's 360-degree tour. Fittings follow the builder's photographs: "photo N" below is
// ...photo-exterior-N.jpg or ...photo-interior-N.jpg, and "YACHT" the two reviews (URLs in NOTES.md).

import * as THREE from 'three';
import { lerp, smooth } from '../../kit.js';
import { Y, sheer, Do, COAM } from './lines.js';
import { range } from './hull.js';
import {
  fillet, filletAll, inset, shrink, lid, loft, tube, lathe, plate, rounded, decal, pillow, drape, pads, winch, clutches, block, spot, solid, soft, leaning, sprig, bowl,
} from './parts.js';

/** Port-to-starboard outline from a starboard half listed aft to centreline. */
const whole = (port, stbd) => [...port.map(([t, s]) => [-t, s]), ...stbd.slice().reverse().filter(([t]) => t !== 0)];
/** Extra points so that no step along an outline is longer than d. */
const fine = (pts, d) => pts.flatMap((p, i) => {
  const q = pts[i + 1]; if (!q) return [p];
  const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / d)); return range(0, n - 1, 1).map((k) => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]);
});

// Saloon glazing, aft to centreline: foot (at the sill) and head.
const FOOT = [[3.0, 5.75], [3.0, 6.2], [2.94, 7.0], [2.89, 7.8], [2.78, 8.5], [2.62, 9.3], [2.4, 9.62], [1.85, 9.96], [0.62, 9.96], [0, 9.96]];
const HEAD = [[2.9, 5.75], [2.9, 6.2], [2.85, 7.0], [2.8, 7.8], [2.67, 8.5], [2.49, 9.1], [2.24, 9.35], [1.72, 9.58], [0.6, 9.58], [0, 9.58]];
const POSTS = [5, 7];                                // window pillars, besides the one on the centreline (interior photos 25 and 31)
// Coachroof outline (starboard half), with the eyebrow overhang.
const ROOF = [[3.0, 5.75], [2.98, 6.5], [2.92, 7.4], [2.8, 8.3], [2.6, 9.1], [2.3, 9.46], [1.76, 9.72], [0, 9.76]];
const BULWARK = 6.87;                                // starboard: solid moulding up to here, glass forward of it

export const DOOR = [-1.3, 1.1];                     // clear opening of the sliding door (t range)
const DOOR_HEAD = 2.86;
export const SKYLIGHT = [[-0.25, 7.0], [0.25, 7.0], [0.25, 8.4], [-0.25, 8.4]];

/** To port the coachroof sweeps up to the hardtop in one line (photos 4, 5 and 10). */
const lift = (t, s) => (t < -1.6 ? (Y.top - Y.roof) * smooth(7.7, 5.75, s) : 0);

export function buildExterior(K, M) {
  coachroof(K, M);
  hardtop(K, M);
  helm(K, M);
  cockpit(K, M);
}

// --------------------------------------------------------------- coachroof

function coachroof(K, M) {
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(s) : y, s]);
  const out = { face: [0, 0, -1] };                  // mid-point of these ribbons is the windscreen, facing forward
  const cut = (pts) => {                             // starboard half, split at the end of the side window
    const i = pts.findIndex(([, s]) => s > BULWARK), [a, b] = [pts[i - 1], pts[i]];
    const p = [lerp(a[0], b[0], (BULWARK - a[1]) / (b[1] - a[1])), BULWARK];
    return { aft: [...pts.slice(0, i), p], fwd: [p, ...pts.slice(i)] };
  };
  const foot = whole(FOOT, FOOT), head = whole(HEAD, HEAD);
  K.band(rail(foot, (s) => sheer(s) - 0.03), rail(foot, Y.sill), M.gel2, out);
  const sf = cut(FOOT), sh = cut(HEAD), gf = whole(FOOT, sf.fwd), gh = whole(HEAD, sh.fwd);
  K.window(() => K.band(rail(gf, Y.sill), rail(gh, Y.winTop), M.saloonGlass, out));   // smoked from outside, clear from within
  K.band(rail(sf.aft, Y.sill), rail(sh.aft, Y.winTop), M.gel2, { face: [1, 0, 0] });
  K.band(rail(head, Y.winTop), rail(head, Y.ceil), M.liner2, out);
  // black borders of the bonded glass, and its broad black uprights
  const of = inset(gf, -0.005), oh = inset(gh, -0.005), across = (f) => of.map((p, i) => [lerp(p[0], oh[i][0], f), lerp(Y.sill, Y.winTop, f), lerp(p[1], oh[i][1], f)]);
  K.band(across(0), across(0.09), M.black, out); K.band(across(0.9), across(1), M.black, out);
  const bar = (A, B) => K.quad([[A[0], Y.sill, A[1]], [B[0], Y.sill, B[1]], [B[2], Y.winTop, B[3]], [A[2], Y.winTop, A[3]]], M.black, { face: [A[0] + B[0], 0, 7.6 - (A[1] + B[1]) / 2] });
  for (const i of POSTS) for (const sd of [-1, 1]) for (const j of [i - 1, i + 1]) {
    const near = (L, w) => { const [p, q] = [L[i], L[j]], n = Math.hypot(q[0] - p[0], q[1] - p[1]), x = lerp(p[0], q[0], w / n), s = lerp(p[1], q[1], w / n), d = Math.hypot(x, s - 7.6); return [sd * (x + (x / d) * 0.008), s + ((s - 7.6) / d) * 0.008]; };
    bar([...near(FOOT, 0), ...near(HEAD, 0)], [...near(FOOT, 0.06), ...near(HEAD, 0.06)]);
  }
  bar([-0.05, 9.968, -0.05, 9.588], [0.05, 9.968, 0.05, 9.588]);
  // to starboard the dark band sweeps on down over the solid moulding beside the helm (photos 1, 4 and 12)
  const sweep = (s, y) => { const f = (y - Y.sill) / (Y.winTop - Y.sill), at = (L) => { const i = L.findIndex((p) => p[1] > s); return lerp(L[i - 1][0], L[i][0], (s - L[i - 1][1]) / (L[i][1] - L[i - 1][1])); }; return [lerp(at(FOOT), at(HEAD), f) + 0.006, y, s]; };
  const ss = range(5.9, BULWARK, 0.12), f = (s) => smooth(5.9, BULWARK, s);
  K.band(ss.map((s) => sweep(s, lerp(2.2, Y.sill + 0.005, f(s)))), ss.map((s) => sweep(s, lerp(2.36, Y.winTop, f(s)))), M.darkGlass, { face: [1, 0, 0] });
  for (const i of POSTS) for (const sd of [-1, 1]) pillar(K, M, i, sd);
  // curtains drawn in beside the pillars (interior photos 25 and 30)
  const c = (a, b, o) => drape(K, M, a, b, 1.985, Y.winTop + 0.03, { tie: 2.28, ...o });
  for (const sd of [-1, 1]) { c([sd * 2.55, 8.62], [sd * 2.44, 8.93]); c([sd * 2.27, 9.17], [sd * 2.04, 9.3]); c([sd * 1.6, 9.44], [sd * 1.33, 9.45]); c([sd * 2.77, 6.92], [sd * 2.76, 7.14], { pleats: 3 }); }
  for (const t of [-1.3, -0.42, 0.42, 1.3]) { K.box(t - 0.018, t + 0.018, 9.86, 9.9, Y.sill + 0.03, Y.sill + 0.06, M.black); K.rod([t, Y.sill + 0.05, 9.85], [t + 0.07, Y.sill + 0.045, 9.85], 0.008, M.black, { seg: 6 }); }   // catches of the opening windscreens (photo 26)

  // ceiling, roof and the thick white eyebrow, rounded into the roof
  const hole = { holes: [SKYLIGHT] }, rim = fine(whole(ROOF, ROOF), 0.36);
  lid(K, inset(head, -0.02), Y.ceil, M.liner, false, hole);
  lid(K, inset(rim, 0.24), Y.roof, M.gel, true, { walk: true, ...hole });
  const ring = ([d, y, w]) => inset(rim, d).map(([t, s], i) => [t, y + lift(rim[i][0], rim[i][1]) * w, s]);
  K.grid([[0.1, Y.winTop, 0], [0.02, 2.838, 0], [0, 2.875, 0], [0, 2.96, 0.4], [0.035, 3.07, 0.8], [0.11, 3.145, 1], [0.24, Y.roof, 1]].map((l) => ring(l).map(([t, y, s]) => new THREE.Vector3(t, y, -s))), M.gel, out);
  K.sheet(5.749, [[2.96, 2.838], [2.98, 2.838], [3.0, 2.875], [3.0, 2.96], [2.965, 3.07], [2.89, 3.145], [2.76, Y.roof]], M.gel2);
  const up = range(5.75, 7.7, 0.28), edge = (s) => { const i = ROOF.findIndex((p) => p[1] > s); return -lerp(ROOF[i - 1][0], ROOF[i][0], (s - ROOF[i - 1][1]) / (ROOF[i][1] - ROOF[i - 1][1])) + 0.24; }, yP = (s) => Y.roof + lift(-2, s);
  K.band(up.map((s) => [-1.7, yP(s), s]), up.map((s) => [edge(s), yP(s), s]), M.gel, { walk: true, face: [0, 1, 0] });
  K.band(up.map((s) => [-1.7, Y.roof, s]), up.map((s) => [-1.7, yP(s), s]), M.gel, { face: [1, 0, 0] });
  // skylight: white reveal, dark cross bars
  for (const [a, b, n] of [[0, 1, [0, 0, -1]], [1, 2, [-1, 0, 0]], [2, 3, [0, 0, 1]], [3, 0, [1, 0, 0]]]) { const [p, q] = [SKYLIGHT[a], SKYLIGHT[b]]; K.quad([[p[0], Y.ceil - 0.05, p[1]], [q[0], Y.ceil - 0.05, q[1]], [q[0], Y.roof, q[1]], [p[0], Y.roof, p[1]]], M.liner2, { face: n }); }
  K.window(() => K.quad([[-0.25, Y.roof - 0.02, 7.0], [0.25, Y.roof - 0.02, 7.0], [0.25, Y.roof - 0.02, 8.4], [-0.25, Y.roof - 0.02, 8.4]], M.glass, { walk: true, face: [0, 1, 0] }));
  for (const s of [7.28, 7.56, 7.84, 8.12]) K.box(-0.25, 0.25, s - 0.011, s + 0.011, Y.roof - 0.045, Y.roof - 0.022, M.black);
  plate(K, [-0.29, Y.roof, 6.96], [1, 0, 0], [0, 0, 1], rounded(0, 0.58, 0, 1.48, 0.05), 0.012, M.black, [rounded(0.045, 0.535, 0.045, 1.435, 0.03)]);

  aftBulkhead(K, M);

  // solar panels: either side of the skylight, and down both edges
  const yS = Y.roof + 0.012;
  for (const p of [[[-1.6, 7.0], [-0.36, 7.0], [-0.36, 8.98], [-1.6, 8.98]], [[0.36, 7.0], [1.47, 7.0], [1.47, 8.98], [0.36, 8.98]], [[1.79, 6.95], [2.64, 6.95], [2.47, 8.4], [2.2, 9.1], [1.79, 9.2]]]) K.prism(filletAll(p, 0.05, 2), Y.roof, yS, M.solar);
  const so = [5.8, ...range(6.1, 8.3, 0.3), 8.75, 9.1];
  K.band(so.map((s) => [-1.76, yP(s) + 0.012, s]), so.map((s) => [edge(s) + (s > 9 ? 0.16 : 0.07), yP(s) + 0.012, s]), M.solar, { face: [0, 1, 0] });
  // port: smoked fin carrying the roof line aft over the coaming, in a slim black edge
  K.quad([[-2.96, sheer(5.75), 5.74], [-2.95, Y.hardUnder + 0.02, 5.74], [-2.9, Y.hardUnder + 0.02, 4.65], [-2.94, sheer(5.2), 5.1]], M.glass);
  K.pipe([[-2.94, sheer(5.2) + 0.01, 5.1], [-2.9, Y.hardUnder - 0.02, 4.65]], 0.01, M.black, { seg: 5 });
  // grab rails along the edge of the roof (photos 5, 7 and 12)
  for (const [sd, a, b] of [[-1, 6.1, 7.5], [-1, 3.3, 5.6], [1, 7.2, 8.6], [1, 2.2, 3.9]]) {
    const e = (s) => (s < 5.75 ? sd * (s < 3.25 ? lerp(2.76, 2.86, (s - 2) / 1.25) : lerp(2.86, 2.98, (s - 3.25) / 1.6)) : sd * (Math.abs(edge(s)) + 0.24)), yy = (s) => (s < 5.75 ? Y.hardUnder + 0.1 - (sd < 0 ? 0.2 * smooth(4.4, 5.7, s) : 0) : 2.95 + (sd < 0 ? lift(-2, s) * 0.4 : 0)), m = (a + b) / 2;
    tube(K, [a, m, b].map((s) => [e(s) + sd * 0.035, yy(s), s]), 0.011, M.steel);
    for (const s of [a + 0.03, m, b - 0.03]) K.rod([e(s) - sd * 0.01, yy(s), s], [e(s) + sd * 0.035, yy(s), s], 0.009, M.steel, { seg: 6 });
  }
}

/** Broad white trim over a window pillar, raked like the glass and 8 cm inside it. */
function pillar(K, M, i, sd) {
  const along = (L) => { const a = L[i - 1], b = L[i + 1], n = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; }, u = along(FOOT);
  const ring = (y) => {
    const w = Math.max(0, (y - Y.sill) / (Y.winTop - Y.sill)), t = lerp(FOOT[i][0], HEAD[i][0], w), s = lerp(FOOT[i][1], HEAD[i][1], w), n = [-u[1], u[0]], k = Math.sign(-t * n[0] + (7.6 - s) * n[1]);
    return [[-0.08, 0.05], [0.08, 0.05], [0.066, 0.085], [-0.066, 0.085]].map(([a, d]) => [sd * (t + u[0] * a + k * n[0] * d), y, s + u[1] * a + k * n[1] * d]);
  };
  loft(K, [1.965, Y.sill, Y.winTop, Y.ceil + 0.01].map(ring), M.white, [0, 0]);
}

/** Aft bulkhead: sliding door, with glass carried on over the galley counter; black frames. */
function aftBulkhead(K, M) {
  const yP = 1.38;                                   // the hull rooms pass beneath either side
  K.sheet(5.75, [
    [-2.97, 1.99], [-COAM, 1.99], [-COAM, yP], [-1.35, yP], [-1.35, Y.sole], [1.85, Y.sole], [1.85, yP], [COAM, yP], [COAM, 1.99], [2.97, 1.99], [2.97, Y.roof], [-2.97, Y.roof],
  ], M.gel2, {
    holes: [[[-1.3, Y.sole + 0.02], [1.75, Y.sole + 0.02], [1.75, DOOR_HEAD], [-1.5, DOOR_HEAD], [-1.74, 2.62], [-1.74, 1.92], [-1.3, 1.92]]],
  });
  K.faces(-COAM, -1.35, 5.74, 5.75, Y.sole, yP, M.gel, ['aft']);
  const pane = (a, b, s, pts) => K.quad((pts || [[a, Y.sole + 0.02], [b, Y.sole + 0.02], [b, DOOR_HEAD], [a, DOOR_HEAD]]).map(([t, y]) => [t, y, s]), M.glass);
  K.window(() => pane(1.1, 1.75, 5.77)); K.ajar(() => { pane(1.02, 1.72, 5.7); pane(0.98, 1.68, 5.66); });                 // fixed pane, and the sliding ones stacked behind it
  K.window(() => pane(0, 0, 5.75, [[-1.74, 1.92], [-1.3, 1.92], [-1.3, DOOR_HEAD], [-1.5, DOOR_HEAD]]));
  for (const [t, s, y0] of [[-1.3, 5.75, Y.sole], [1.75, 5.75, Y.sole], [-1.74, 5.75, 1.92]]) {
    K.box(t - 0.03, t + 0.03, s - 0.02, s + 0.02, y0, t < -1.5 ? 2.62 : DOOR_HEAD, M.black);
  }
  K.shut(() => K.leaves(5.72, -1.3, 1.16, Y.sole + 0.02, DOOR_HEAD, 2, M.black), [0.2, Y.sole, 5.75]);
  K.ajar(() => { for (const [t, s] of [[1.02, 5.7], [0.98, 5.66]]) K.box(t - 0.03, t + 0.03, s - 0.02, s + 0.02, Y.sole, DOOR_HEAD, M.black); for (const s of [5.7, 5.66]) K.box(1.0, 1.72, s - 0.012, s + 0.012, Y.sole + 0.012, Y.sole + 0.09, M.black); });            // bottom rails of the stacked leaves
  K.box(-1.5, 1.77, 5.62, 5.78, DOOR_HEAD, DOOR_HEAD + 0.06, M.black);
  K.box(-1.3, 1.75, 5.62, 5.78, Y.sole, Y.sole + 0.012, M.black, { walk: true });
  for (const s of [5.65, 5.69, 5.73, 5.77]) K.box(-1.28, 1.73, s - 0.003, s + 0.003, Y.sole + 0.012, Y.sole + 0.016, M.alu);   // door tracks (YACHT, galley photo)
  K.rod([-1.74, 2.62, 5.75], [-1.5, DOOR_HEAD, 5.75], 0.022, M.black);
  K.ajar(() => tube(K, [[1.01, 1.95, 5.635], [1.01, 1.95, 5.59], [1.01, 2.2, 5.59], [1.01, 2.2, 5.635]], 0.01, M.black, { bend: 0.03 }));  // pull handle
}

// ------------------------------------------------- hardtop and lounge deck

const WELL = { t0: -0.85, t1: 0.72, s0: 3.0, s1: 5.3 };
/** Outer edge of the hardtop from the helm round the stern to the coachroof (port, s 5.75); its inside is to the right. */
const EDGE = fine(fillet([[2.7, 4.3], [2.95, 4.12], [2.86, 3.25], [2.76, 2.0], [2.68, 1.15], [2.4, 0.86], [-2.4, 0.86], [-2.68, 1.15], [-2.76, 2.0], [-2.86, 3.25], [-2.97, 4.3], [-3.0, 5.75]], 0.22, 3), 0.4);

function hardtop(K, M) {
  const W = Y.well, R = Y.top, U = Y.hardUnder, port = ([t, s]) => (t < 0 ? smooth(4.3, 5.75, s) : 0);
  // one thin wing with a rounded lip; to port it deepens until it has the section of the coachroof's eyebrow
  const ring = ([d, y, e, z]) => { const q = inset(EDGE, (p) => lerp(d, e, port(p))); return q.map(([t, s], i) => new THREE.Vector3(t, lerp(y, z, port(EDGE[i])), -s)); };
  K.grid([
    [0.34, U, 0.34, U], [0.28, U - 0.002, 0.1, Y.winTop], [0.16, U - 0.004, 0.02, 2.838], [0.05, U + 0.02, 0, 2.875], [0, U + 0.1, 0, 3.068], [0.015, U + 0.18, 0.035, 3.286], [0.05, R - 0.03, 0.11, 3.415], [0.12, R, 0.24, R],
  ].map(ring), M.gel, { face: [0, 0, 1] });
  const hole = (d) => [...inset(EDGE, d), [WELL.t1, 5.75], [WELL.t1, WELL.s1], [WELL.t0, WELL.s1], [WELL.t0, WELL.s0], [WELL.t1, WELL.s0], [WELL.t1, 4.3]];
  lid(K, hole(0.34), U, M.liner, false); lid(K, hole((p) => lerp(0.12, 0.24, port(p))), R, M.gel, true, { walk: true });
  K.faces(WELL.t1, 2.7, 4.28, 4.3, U, R, M.gel, ['fwd']);
  K.quad([[-1.7, Y.roof, 5.752], [WELL.t1, Y.roof, 5.752], [WELL.t1, R, 5.752], [-1.7, R, 5.752]], M.gel, { face: [0, 0, -1] });
  // underneath: shallow channels, downlights, and the rolled sun blind along the edge (interior photos 20 to 23)
  for (const [a, b, s0, s1] of [[-2.2, -1.5, 1.45, 5.6], [1.45, 1.75, 1.45, 4.1], [-1.15, -1.0, 2.2, 5.6]]) K.quad([[a, U - 0.003, s0], [a + 0.05, U - 0.003, s0], [b + 0.05, U - 0.003, s1], [b, U - 0.003, s1]], M.dim, { face: [0, -1, 0] });
  for (const [t, s] of [[-1.7, 2.2], [-1.45, 4.6], [0, 2.0], [1.6, 2.2], [-1.9, 3.4], [2.2, 3.1]]) spot(K, M, t, U, s, 0.035);
  const roll = inset(EDGE, 0.42).filter(([t, s], i) => EDGE[i][1] < (t > 0 ? 3.6 : 4.2) && i > 2);
  tube(K, roll.map(([t, s]) => [t, U - 0.03, s]), 0.03, M.satin(0x8d806a), { seg: 7, bend: 0.001 });

  // footwell dropped through the hardtop: the big white moulding over the cockpit, its edges chamfered
  const box = filletAll([[WELL.t0 - 0.17, WELL.s0 - 0.17], [WELL.t1 + 0.17, WELL.s0 - 0.17], [WELL.t1 + 0.17, WELL.s1 + 0.17], [WELL.t0 - 0.17, WELL.s1 + 0.17]], 0.34, 4);
  solid(K, box, [[-0.08, U + 0.01], [-0.02, U - 0.03], [0, W - 0.01], [0.09, W - 0.085], [0.14, W - 0.095]], M.gel, [0, 1]);
  K.box(WELL.t0 - 0.04, WELL.t1 + 0.04, WELL.s0 - 0.04, WELL.s1 + 0.04, W - 0.02, W, M.nonskid, { walk: true });
  for (const [a, b, c, d] of [[WELL.t0 - 0.06, WELL.t0, WELL.s0 - 0.06, WELL.s1 + 0.06], [WELL.t0, WELL.t1 + 0.05, WELL.s0 - 0.06, WELL.s0], [WELL.t0, WELL.t1 + 0.05, WELL.s1, WELL.s1 + 0.06], [WELL.t1, WELL.t1 + 0.05, WELL.s0, 4.28], [WELL.t1, WELL.t1 + 0.05, 4.8, WELL.s1]]) {
    K.box(a, b, c, d, W - 0.06, R - 0.003, M.gel);
  }

  // solar round three sides of the hardtop, in one sweep (photos 6 and 10)
  const band = inset(EDGE, (p) => lerp(0.17, 0.31, port(p))).filter((_, i) => EDGE[i][1] < 3.5 || EDGE[i][0] < 0);
  K.prism([...band, [-1.86, 5.75], [-1.86, 1.56], [1.74, 1.56], [1.74, band[0][1]]], R, R + 0.012, M.solar);

  // mainsheet traveller on its beam, with the car, end stops and control lines
  K.rbox(-1.62, 1.62, 1.62, 1.95, R - 0.02, R + 0.075, M.gel, 0.03);
  K.box(-1.5, 1.5, 1.765, 1.815, R + 0.075, R + 0.11, M.black); K.box(-1.5, 1.5, 1.775, 1.805, R + 0.11, R + 0.116, M.steel);
  K.as('car_main', () => K.rbox(-0.12, 0.12, 1.73, 1.85, R + 0.116, R + 0.16, M.black, 0.015));
  for (const sd of [-1, 1]) {
    K.rbox(sd * 1.48, sd * 1.58, 1.72, 1.86, R + 0.07, R + 0.15, M.steel, 0.02); block(K, M, sd * 1.42, R + 0.15, 1.7, 0.032);
    for (const d of [0, 0.03, 0.06]) K.rod([sd * 0.1, R + 0.135, 1.72 - d], [sd * 1.5, R + 0.1, 1.7 - d], 0.006, M.navyRope, { seg: 4 });
  }

  // leaning stainless posts, standing on the transom modules
  for (const sd of [-1, 1]) { K.rod([sd * 1.65, Y.sole + 0.5, 1.42], [sd * 1.65, U + 0.01, 1.8], 0.042, M.steel, { seg: 14 }); K.rod([sd * 1.65, Y.sole + 0.575, 1.43], [sd * 1.65, Y.sole + 0.6, 1.44], 0.06, M.steel, { seg: 12 }); K.rod([sd * 1.65, U - 0.02, 1.79], [sd * 1.65, U + 0.0, 1.8], 0.06, M.steel, { seg: 12 }); }

  // U-shaped sofa round the footwell, made of separate pads
  const q = R, seat = q + 0.13, back = 3.88, C = M.cushionOut;
  pads(K, C, [-1.7, -0.87], [2.98, 5.18], [q, seat], { ns: 3 }); pads(K, C, [-1.7, 1.5], [2.22, 2.98], [q, seat], { nt: 4 }); pads(K, C, [0.75, 1.5], [2.98, 3.44], [q, seat]);
  pads(K, C, [-1.78, -1.56], [2.26, 5.18], [q + 0.02, back], { ns: 3, r: 0.07 }); pads(K, C, [-1.78, 1.54], [2.04, 2.26], [q + 0.02, back], { nt: 4, r: 0.07 }); pads(K, C, [1.32, 1.54], [2.26, 3.44], [q + 0.02, back], { r: 0.07 });
  // steel hoops behind the backs (photos 6, 15 and 16)
  for (const h of [[[-1.86, q, 3.3], [-1.86, q + 0.36, 3.34], [-1.86, q + 0.36, 5.2], [-1.86, q, 5.24]], [[-1.86, q, 2.5], [-1.86, q + 0.3, 2.5], [-1.86, q + 0.3, 1.99], [-1.3, q + 0.3, 1.99], [-1.3, q + 0.06, 1.99]], [[1.62, q, 2.6], [1.62, q + 0.3, 2.6], [1.62, q + 0.3, 1.99], [1.05, q + 0.3, 1.99], [1.05, q + 0.06, 1.99]]]) tube(K, h, 0.014, M.steel, { bend: 0.12 });
  // low table: white box with a varnished top that has its cup holders let in (photo 15)
  soft(K, filletAll([[-0.36, 3.5], [0.21, 3.5], [0.21, 4.05], [-0.36, 4.05]], 0.06), W, W + 0.58, M.gel, 0.02);
  tableTop(K, M, filletAll([[-0.46, 3.39], [0.31, 3.39], [0.31, 4.16], [-0.46, 4.16]], 0.05), W + 0.585, [[-0.3, 3.5], [0.16, 4.04]]);
  bowl(K, M.satin(0x9a6a3c), -0.05, W + 0.625, 3.72, 0.13, 0.06);
  pillow(K, M, M.pillowTan, -1.34, seat, 2.6, 45, 0.42); pillow(K, M, M.pillowCream, 1.0, seat, 2.4, 0, 0.4); pillow(K, M, M.pillowSea, 0.62, seat, 2.42, 0, 0.4); pillow(K, M, M.linen, -1.38, seat, 4.2, 90, 0.4);

  // two sunpads running forward onto the coachroof, with a walkway between them
  for (const [a, b] of [[-1.62, -0.52], [-0.22, 0.74]]) {
    K.box(a, b, 5.75, 6.9, Y.roof, R, M.gel);
    pads(K, C, [a + 0.01, b - 0.01], [5.34, 6.88], [R, R + 0.13], { ns: 2, r: 0.05 });
  }
  K.box(-0.52, -0.22, 5.75, 6.15, Y.roof, Y.roof + 0.13, M.gel, { walk: true });       // step down to the coachroof
  tube(K, [[0.8, Y.roof, 6.8], [0.8, R + 0.3, 6.72], [0.8, R + 0.3, 5.5], [0.8, R, 5.42]], 0.014, M.steel, { bend: 0.14 });
}

/** Varnished table top with a dark edge and steel-rimmed cup holders. */
export function tableTop(K, M, poly, y, cups = []) {
  solid(K, poly, [[0.02, y], [0.004, y + 0.006], [0.004, y + 0.018]], M.black, [1, 0]);
  solid(K, poly, [[0, y + 0.018], [0, y + 0.034], [0.006, y + 0.04]], M.tableTop, [1, 1]);
  for (const [t, s] of cups) { K.rod([t, y + 0.04, s], [t, y + 0.043, s], 0.042, M.steel, { seg: 12 }); K.rod([t, y + 0.043, s], [t, y + 0.044, s], 0.034, M.black, { seg: 12 }); }
}

// ------------------------------------------------------------ helm station

function helm(K, M) {
  const f = Y.helm, W = Y.well, R = Y.top, y = Y.sole, C = M.cushionOut;
  // moulded base: solid down to the cockpit inboard of the coaming, a low plinth on the coaming outboard
  K.faces(1.2, COAM, 4.28, 5.74, y, f - 0.02, M.gel, ['-t']);
  K.faces(1.2, COAM, 4.28, 5.74, y + 0.37, f - 0.02, M.gel, ['aft']);                     // stops above the berth alcove that runs beneath
  K.faces(COAM - 0.01, 2.85, 4.28, 5.78, sheer(4.3) - 0.04, f - 0.02, M.gel, ['+t', 'aft']);
  // outdoor fridge in its steel frame, with two latches (interior photo 28; YACHT cockpit photo)
  const door = (a, b, c, d, t, m) => plate(K, [t, y + c, a], [0, 0, 1], [0, 1, 0], rounded(0, b - a, 0, d - c, 0.03), -0.008, m);
  door(4.36, 4.94, 0.2, 1.02, 1.2, M.alu); door(4.395, 4.905, 0.235, 0.985, 1.192, M.white);
  for (const c of [0.42, 0.78]) K.box(1.172, 1.186, 4.86, 4.895, y + c, y + c + 0.07, M.black);
  decal(K, M, 'label', [[1.183, y + 0.82, 4.44], [1.183, y + 0.82, 4.54], [1.183, y + 0.92, 4.54], [1.183, y + 0.92, 4.44]], [-1, 0, 0]);
  K.box(1.18, 2.87, 4.28, 5.74, f - 0.04, f - 0.012, M.gel);
  K.box(1.2, 2.85, 4.32, 5.72, f - 0.012, f, M.teak, { walk: true });
  // slatted vent on the step outboard of the helm (photo 6)
  K.rbox(2.84, 3.04, 4.42, 5.12, sheer(4.7) - 0.02, sheer(4.7) + 0.17, M.gel, 0.02);
  for (let i = 0; i < 5; i++) K.box(2.88, 3.0, 4.5 + i * 0.12, 4.53 + i * 0.12, sheer(4.7) + 0.17, sheer(4.7) + 0.174, M.black);

  // floating varnished treads up from the cockpit on one dark slanting beam (interior photos 20 and 28)
  for (const [i, t] of [0.76, 0.95, 1.14].entries()) {
    const yT = y + 0.32 * (i + 1);
    K.rbox(t, t + 0.27, 5.0, 5.5, yT - 0.035, yT, M.tableTop, 0.015, { walk: true }); K.box(t + 0.06, t + 0.21, 5.2, 5.3, yT - 0.05, yT - 0.035, M.steel);
  }
  plate(K, [0.73, y, 5.2], [0.19, 0.32, 0], [0, 0, 1], [[0, 0], [0.96, 0], [0.96, 0.1], [0, 0.1]], -0.03, M.satin(0x3b3835));
  // ... and two more from the helm to the lounge deck
  K.rbox(1.17, 1.4, 4.3, 4.75, 2.515, 2.55, M.tableTop, 0.015, { walk: true });
  K.rbox(0.96, 1.2, 4.3, 4.75, 2.775, 2.81, M.tableTop, 0.015, { walk: true });
  K.box(0.7, 1.0, 4.28, 4.78, W - 0.05, W, M.gel, { walk: true });
  for (const s of [4.34, 4.7]) K.rod([1.42, f, s], [0.76, W - 0.03, s], 0.018, M.steel);
  tube(K, [[1.44, f, 4.8], [1.44, f + 0.95, 4.8], [0.8, W + 0.95, 4.8], [0.8, R, 4.8]], 0.016, M.steel, { bend: 0.14 });

  // helm seat: a white tub over the cockpit settee on a flared pedestal, with grey pads (photos 6 and 12)
  solid(K, filletAll([[1.06, 3.5], [2.72, 3.5], [2.74, 4.32], [1.04, 4.32]], 0.16), [[0.34, 2.62], [0.14, 2.64], [0.02, 2.74], [0, 2.86]], M.gel, [1, 1]);
  loft(K, [[0.02, R + 0.06], [0, R + 0.02], [0, 2.8]].map(([d, yy]) => filletAll([[1.05, 3.48], [2.73, 3.48], [2.75, 3.85], [2.76, 4.24], [2.68, 4.24], [2.66, 3.85], [2.62, 3.66], [1.17, 3.66], [1.14, 3.85], [1.12, 4.24], [1.03, 4.24], [1.04, 3.85]], [0, 0.17, 0.17, 0.05, 0.02, 0.02, 0.05, 0.1, 0.1, 0.05, 0.02, 0.02, 0.05]).map(([t, s]) => [t, yy - 0.42 * smooth(3.66, 4.24, s), s])), M.gel, [1, 0]);
  loft(K, [[0.36, f], [0.3, f + 0.1], [0.27, 2.55], [0.42, 2.66]].map(([w, yy]) => [[1.95 - w, 3.98], [1.95 + w, 3.98], [1.95 + w, 4.27], [1.95 - w, 4.27]].map(([t, s]) => [t, yy, s])), M.gel, [0, 0]);
  pads(K, C, [1.18, 2.62], [3.74, 4.3], [2.86, 2.97], { nt: 2 });
  for (const t of [1.54, 2.26]) leaning(K, t, 3.22, 3.7, 0.71, 0.5, 0.1, -0.1, C);

  // pod: white column, and a tilted black instrument board with a cut lower corner (photos 13 and 14; design photo 9)
  K.rbox(1.82, 2.84, 4.95, 5.2, f, f + 0.84, M.gel, 0.05);
  const O = [1.84, f + 0.8, 4.915], ax = [1, 0, 0], ay = [0, 0.4, 0.21], n = [0, 0.21, -0.4], L = Math.hypot(0.4, 0.21), at = (x, u, d = 0) => [O[0] + x, O[1] + (ay[1] * u + (0.21 * d)) / L, O[2] + (ay[2] * u - 0.4 * d) / L];   // x to starboard, u up the board, d out of it
  const board = fillet([[0.02, 0.2], [0.02, 0.45], [1.05, 0.45], [1.05, 0.2], [0.93, 0.02], [0.02, 0.02], [0.02, 0.2]], 0.05, 3).slice(0, -1);
  plate(K, at(0, 0, -0.012), ax, ay, board.map(([x, u]) => [0.535 + (x - 0.535) * 1.05, 0.235 + (u - 0.235) * 1.08]), -0.075, M.gel);       // white shell behind it
  plate(K, at(0, 0, -0.012), ax, ay, board, 0.012, M.gloss(0x0b0d0f));
  const page = (name, x0, x1, u0, u1, screen, rim = 0.014) => {
    plate(K, at(0, 0, 0), ax, ay, rounded(x0 - rim, x1 + rim, u0 - rim, u1 + rim, 0.012, 2), 0.006, M.satin(0x24282b));
    decal(K, M, name, [at(x0, u0, 0.008), at(x1, u0, 0.008), at(x1, u1, 0.008), at(x0, u1, 0.008)], [0, 0.5, 1], { screen });
  };
  page('chart', 0.14, 0.52, 0.1, 0.39, 'chart'); page('gauges', 0.585, 0.755, 0.255, 0.385); page('wind', 0.815, 0.985, 0.255, 0.385, 'wind'); page('data', 0.585, 0.755, 0.09, 0.215, 'data');
  plate(K, at(0, 0, 0), ax, ay, rounded(0.81, 0.95, 0.09, 0.215, 0.012, 2), 0.004, M.satin(0x15181a));                   // autopilot head
  for (const [x, u] of [[0.05, 0.42], [0.55, 0.43], [1.02, 0.42], [0.05, 0.05], [0.55, 0.05]]) K.rod(at(x, u, 0), at(x, u, 0.003), 0.006, M.steel, { seg: 6 });

  const w = [2.28, f + 0.78, 4.78];
  K.as('wheel', () => {                              // black, five spokes in pairs from the hub (photo 6)
    K.add(new THREE.TorusGeometry(0.4, 0.0165, 7, 32).translate(w[0], w[1], -w[2]), M.black);
    K.rod(w, [w[0], w[1], w[2] + 0.17], 0.03, M.steel); K.rod([w[0], w[1], w[2] - 0.02], [w[0], w[1], w[2] + 0.03], 0.055, M.black, { seg: 12 }); K.rod([w[0], w[1], w[2] - 0.026], [w[0], w[1], w[2] - 0.02], 0.03, M.steel, { seg: 10 });
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5, p = (r, d) => [w[0] + r * Math.sin(a + d), w[1] + r * Math.cos(a + d), w[2]]; K.rod(p(0.03, 0), p(0.27, 0), 0.0125, M.black, { seg: 6 }); for (const d of [-0.24, 0.24]) K.rod(p(0.255, 0), p(0.4, d * 0.72), 0.011, M.black, { seg: 6 }); }
  }, { at: w, r: 0.4 });
  // twin throttle on the ledge to starboard, switches below the board
  K.rbox(2.6, 2.84, 4.72, 4.98, f + 0.5, f + 0.66, M.gel, 0.03); K.rod([2.66, f + 0.69, 4.85], [2.79, f + 0.69, 4.85], 0.05, M.black, { seg: 12 });
  for (const t of [2.655, 2.795]) { K.rod([t, f + 0.7, 4.85], [t, f + 0.84, 4.9], 0.007, M.steel, { seg: 6 }); K.rod([t - 0.018, f + 0.845, 4.902], [t + 0.018, f + 0.845, 4.902], 0.012, M.steel, { seg: 8 }); }
  K.rbox(2.6, 2.83, 4.3, 4.98, f, f + 0.5, M.gel, 0.04);

  // winch table: the coachroof's rounded aft end, three winches, clutches and the lines leading to them (photo 14; YACHT helm photo)
  K.box(1.95, 2.85, 5.12, 5.76, f, f + 0.52, M.gel); K.box(2.02, 2.78, 5.2, 5.7, f + 0.52, f + 0.526, M.nonskid);
  K.box(1.2, 2.95, 5.74, 5.8, f, Y.roof - 0.04, M.gel); K.rod([1.2, Y.roof - 0.04, 5.8], [2.82, Y.roof - 0.04, 5.8], 0.055, M.gel, { seg: 14 });
  solid(K, filletAll([[1.36, 5.8], [2.72, 5.8], [2.7, 6.76], [1.36, 6.76]], 0.12), [[-0.05, Y.roof - 0.01], [0, Y.roof + 0.05], [0.02, Y.roof + 0.06]], M.gel, [0, 1]);
  const yT = Y.roof + 0.06, rope = [M.satin(0x9a9c9e), M.satin(0xb58a2a), M.satin(0x1f7a3d), M.satin(0x3a4046), M.satin(0xd9d6cc)];
  winch(K, M, 1.72, yT, 5.98, 1, rope[0]); winch(K, M, 2.14, yT, 6.16, 1, rope[1]); winch(K, M, 2.52, yT, 5.98, 1, null);
  clutches(K, M, 1.62, yT, 6.6, 5, rope); clutches(K, M, 2.2, yT, 6.6, 4);
  for (let i = 0; i < 5; i++) { const t = 1.62 + (i - 2) * 0.034; K.pipe([[1.62 + (i - 2) * 0.042, yT + 0.03, 6.68], [t, Y.roof + 0.03, 6.95], [t, Y.roof + 0.03, 9.02], [0.2 + i * 0.03, Y.roof + 0.07, 9.3]], 0.006, rope[i], { seg: 5 }); }
  K.rbox(1.52, 1.72, 8.96, 9.08, Y.roof, Y.roof + 0.05, M.black, 0.012); block(K, M, 2.45, yT + 0.03, 6.36, 0.05);
  K.rod([1.72 - 0.1, yT + 0.14, 6.0], [1.6, yT + 0.04, 6.46], 0.007, rope[0], { seg: 5 }); K.rod([2.14, yT + 0.14, 6.26], [1.66, yT + 0.04, 6.46], 0.007, rope[1], { seg: 5 });
  for (const t of [1.28, 1.34]) K.rod([t, Y.roof - 0.16, 5.735], [t, Y.roof - 0.04, 5.72], 0.018, M.black, { seg: 7 });                          // winch handles in their holder
  tube(K, [[2.83, f, 4.35], [2.83, f + 0.85, 4.35], [2.83, f + 0.85, 4.75], [2.83, f + 0.55, 4.8]], 0.016, M.steel, { bend: 0.12 });

  bimini(K, M);
}

/** Beige bimini over the helm: rounded plan, deep stitched hem, a clear panel, tubes below (photos 1, 6 and 14; YACHT helm photo). */
function bimini(K, M) {
  const plan = shrink(filletAll([[0.86, 3.1], [2.86, 3.1], [2.92, 6.22], [0.98, 6.22]], 0.5, 5), 0), cen = [1.9, 4.66], top = (t, s) => 4.39 - 0.1 * ((t - cen[0]) / 1.05) ** 2 - 0.1 * ((s - cen[1]) / 1.6) ** 2, yE = 4.2;
  const P = (p, k) => [lerp(cen[0], p[0], k), 0, lerp(cen[1], p[1], k)], ring = (k, d) => plan.map((p) => { const q = P(p, k); return [q[0], top(q[0], q[2]) + d, q[2]]; });
  loft(K, [ring(0.02, 0), ring(0.5, 0), ring(0.85, -0.005), ring(0.97, -0.03), plan.map(([t, s]) => [t, yE + 0.015, s]), shrink(plan, 0.008).map(([t, s]) => [t, yE - 0.075, s])], M.canvas, [1, 0]);
  const patch = (t0, t1, s0, s1, d, mat) => K.grid(range(s0, s1, 0.2).map((s) => range(t0, t1, 0.25).map((t) => new THREE.Vector3(t, top(t, s) + d, -s))), mat, { face: [0, 1, 0] });
  patch(1.45, 2.35, 5.2, 5.75, 0.008, M.glass);
  for (const e of [[1.41, 2.39, 5.16, 5.2], [1.41, 2.39, 5.75, 5.79], [1.41, 1.45, 5.2, 5.75], [2.35, 2.39, 5.2, 5.75]]) patch(...e, 0.012, M.satin(0xa5988a));
  tube(K, [[1.2, 4.31, 5.06], [1.55, 4.34, 5.02], [2.1, 4.34, 5.02], [2.5, 4.32, 5.06]], 0.045, M.canvas, { seg: 8 });                          // the panel's cover, rolled up
  const loop = shrink(plan, 0.05).map(([t, s]) => [t, yE - 0.02, s]); tube(K, [...loop, loop[0]], 0.014, M.steel, { bend: 0.001 });
  for (const s of [4.0, 5.0]) tube(K, [[0.95, yE - 0.02, s], [1.35, 4.3, s], [2.45, 4.3, s], [2.83, yE - 0.02, s]], 0.013, M.steel, { bend: 0.2 });
  for (const [a, b] of [[[2.8, Y.top - 0.02, 3.5], [2.82, yE - 0.02, 4.3]], [[2.86, Y.roof + 0.0, 5.82], [2.84, yE - 0.02, 5.2]], [[0.9, Y.top, 3.5], [0.93, yE - 0.02, 4.1]], [[1.0, Y.roof, 5.95], [0.99, yE - 0.02, 5.3]], [[2.7, Y.roof, 6.3], [2.82, yE - 0.02, 5.6]]]) { K.rod(a, b, 0.0145, M.steel, { seg: 8 }); K.rod(a, [a[0], a[1] + 0.02, a[2]], 0.03, M.steel, { seg: 8 }); }
}

// ----------------------------------------------------------------- cockpit

function cockpit(K, M) {
  const y = Y.sole, base = y + 0.36, seat = y + 0.49, C = M.cushionOut;                // berth heads tuck in under the seats, up to y + 0.36
  const ringOn = (t0, t1, s0, s1, w = 0.022) => plate(K, [t0, y, s1], [1, 0, 0], [0, 0, -1], rounded(0, t1 - t0, 0, s1 - s0, 0.07), -0.003, M.white, [rounded(w, t1 - t0 - w, w, s1 - s0 - w, 0.055)]);   // pale seal round a flush hatch

  // port: L-shaped settee round the dining table
  K.faces(-COAM, -1.12, 2.46, 5.44, y, base + 0.02, M.gel, ['+t', 'aft', 'fwd', 'top']);
  K.box(-1.12, -0.32, 4.66, 5.28, y, base, M.gel); K.rod([-1.12, y, 2.46], [-1.12, base, 2.46], 0.03, M.gel, { seg: 10 }); K.rod([-0.32, y, 4.66], [-0.32, base, 4.66], 0.03, M.gel, { seg: 10 });
  pads(K, C, [-1.72, -1.07], [2.42, 4.62], [base, seat], { ns: 3 }); pads(K, C, [-1.72, -1.07], [4.62, 5.1], [base, seat]); pads(K, C, [-1.07, -0.28], [4.62, 5.12], [base, seat]);
  pads(K, C, [-1.94, -1.68], [2.42, 5.3], [base, y + 0.94], { ns: 3, r: 0.07 }); pads(K, C, [-1.68, -0.28], [5.08, 5.31], [base, y + 0.9], { nt: 2, r: 0.07 });
  // dining table on two pairs of steel posts, laid as in the photographs
  tableTop(K, M, filletAll([[-1.2, 2.9], [-0.21, 2.9], [-0.21, 4.53], [-1.2, 4.53]], 0.06), y + 0.71);
  for (const s of [3.3, 4.12]) { for (const t of [-0.77, -0.64]) K.box(t - 0.025, t + 0.025, s - 0.025, s + 0.025, y, y + 0.69, M.steel); K.box(-1.05, -0.36, s - 0.03, s + 0.03, y + 0.69, y + 0.71, M.white); }
  lathe(K, -0.72, y + 0.752, 3.98, [[0.05, 0], [0.1, 0.04], [0.11, 0.1], [0.05, 0.17], [0.035, 0.2], [0.045, 0.22]], M.satin(0xb9a894), 12); sprig(K, M.satin(0xc9a765), -0.72, y + 0.93, 3.98, 0.16, 0.34, 18);
  bowl(K, M.satin(0x8a5c33), -0.72, y + 0.752, 3.5, 0.15, 0.09);
  for (const [a, b] of [[2.9, 3.54], [3.62, 4.26]]) {                                   // two stools: white tapered boxes with deep pads (interior photo 29)
    const p = filletAll([[-0.2, a], [0.28, a], [0.28, b], [-0.2, b]], 0.12); solid(K, p, [[0.05, y], [0.03, y + 0.04], [0.0, base]], M.gel, [0, 1]); soft(K, shrink(p, -0.015), base, seat + 0.03, C, 0.05);
    K.box(0.23, 0.256, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, y + 0.18, y + 0.2, M.steel);
  }
  pillow(K, M, M.pillowTan, -1.5, seat, 4.78, 120, 0.44); pillow(K, M, M.linen, -1.5, seat, 4.3, 90, 0.42); pillow(K, M, M.pillowSea, -1.5, seat, 2.86, 78, 0.46); pillow(K, M, M.pillowCream, -1.46, seat, 3.3, 96, 0.4);

  // coaming: sunpad, and the smoked sliding hatch over the owner's steps with its two arms (YACHT cockpit photo)
  const yc = sheer(4.7);
  pads(K, C, [-2.67, -1.97], [3.74, 5.7], [yc - 0.005, yc + 0.12], { ns: 2, r: 0.05 }); pillow(K, M, M.pillowSea, -2.3, yc + 0.12, 5.42, 180, 0.44); pillow(K, M, M.linen, -2.42, yc + 0.12, 5.2, 170, 0.38);
  const ys = sheer(3); plate(K, [-2.64, ys - 0.01, 3.62], [1, 0, 0], [0, 0, -1], rounded(0, 0.68, 0, 1.08, 0.05), -0.036, M.black); plate(K, [-2.6, ys + 0.026, 3.58], [1, 0, 0], [0, 0, -1], rounded(0, 0.6, 0, 1.0, 0.04), -0.006, M.darkGlass);
  for (const t of [-2.5, -2.08]) K.box(t - 0.012, t + 0.012, 2.72, 3.5, ys + 0.032, ys + 0.044, M.steel);

  // starboard: L-shaped settee, its aft leg running out over the aft cabin's window
  K.faces(1.17, COAM, 2.32, 4.28, y, base + 0.02, M.gel, ['-t', 'top']);
  K.faces(COAM, 2.64, 2.32, 2.8, y, base + 0.02, M.gel, ['top']); K.faces(COAM, 2.64, 2.32, 2.45, y, base + 0.02, M.gel, ['+t']);
  K.sheet(2.32, [[1.17, y], [2.64, y], [2.64, base + 0.02], [1.17, base + 0.02]], M.gel2, { holes: [[[2.05, y + 0.08], [2.58, y + 0.08], [2.58, y + 0.3], [2.05, y + 0.3]]] });
  K.window(() => K.quad([[2.05, y + 0.08, 2.32], [2.58, y + 0.08, 2.32], [2.58, y + 0.3, 2.32], [2.05, y + 0.3, 2.32]], M.glass));
  plate(K, [2.02, y + 0.05, 2.318], [1, 0, 0], [0, 1, 0], rounded(0, 0.59, 0, 0.28, 0.05), 0.012, M.black, [rounded(0.025, 0.565, 0.025, 0.255, 0.035)]);
  pads(K, C, [1.14, 1.75], [2.28, 4.02], [base + 0.02, seat + 0.02], { ns: 2, r: 0.055 }); pads(K, C, [1.75, 2.67], [2.28, 2.62], [base + 0.02, seat + 0.02], { r: 0.055 });
  pads(K, C, [1.72, 1.95], [2.84, 4.0], [base + 0.04, y + 0.96], { ns: 2, r: 0.07 }); pads(K, C, [1.72, 2.67], [2.6, 2.84], [base + 0.04, y + 0.94], { r: 0.07 });
  pads(K, C, [1.17, 1.94], [4.0, 4.27], [base + 0.04, y + 1.02], { r: 0.08 });
  pillow(K, M, M.pillowRust, 1.42, seat + 0.02, 3.86, 180, 0.42); pillow(K, M, M.linen, 1.62, seat + 0.02, 3.42, 250, 0.4);
  for (const s of [3.9, 2.7]) decal(K, M, 'grille', [[1.165, y + 0.1, s - 0.08], [1.165, y + 0.1, s + 0.08], [1.165, y + 0.26, s + 0.08], [1.165, y + 0.26, s - 0.08]], [-1, 0, 0]);

  ringOn(0.32, 1.05, 3.0, 4.2);
  K.box(-0.25, 0.74, 5.02, 5.55, y, y + 0.006, M.slat, { walk: true });
  for (const [a, b, c, d] of [[-0.27, 0.76, 5.0, 5.02], [-0.27, 0.76, 5.55, 5.57], [-0.27, -0.25, 5.02, 5.55], [0.74, 0.76, 5.02, 5.55]]) K.box(a, b, c, d, y, y + 0.006, M.tableTop, { walk: true });

  // transom: lounger across the stern between two white modules, with hoops at its ends (photo 6, interior photo 24)
  K.rbox(-1.4, 1.4, 0.82, 1.9, y, base, M.gel, 0.05); pads(K, C, [-1.42, 1.42], [0.94, 1.96], [base, seat], { nt: 3, r: 0.055 });
  pads(K, C, [-1.42, 1.42], [0.72, 0.97], [base - 0.02, y + 0.88], { nt: 3, r: 0.07 });
  for (const a of [-1.2, -0.36, 0.48]) { plate(K, [a, y + 0.06, 1.902], [1, 0, 0], [0, 1, 0], rounded(0, 0.72, 0, 0.24, 0.03), -0.005, M.gel); plate(K, [a + 0.27, y + 0.24, 1.907], [1, 0, 0], [0, 1, 0], rounded(0, 0.18, 0, 0.03, 0.012), -0.003, M.dim); }   // drawer fronts
  pillow(K, M, M.pillowTan, 1.02, seat, 1.16, 0, 0.44, 0.32, 1.25); pillow(K, M, M.pillowTan, -1.02, seat, 1.16, 0, 0.44, 0.32, 1.25); pillow(K, M, M.linen, -0.3, seat, 1.14, 0, 0.42, 0.32, 1.2);
  for (const sd of [-1, 1]) {
    K.rbox(sd * 1.44, sd * 2.1, 0.78, 1.55, y, y + 0.58, M.gel, 0.06);
    tube(K, [[sd * 1.5, y + 0.57, 0.86], [sd * 1.5, y + 0.82, 0.86], [sd * 1.5, y + 0.82, 1.3], [sd * 1.5, y + 0.57, 1.3]], 0.013, M.steel, { bend: 0.06 });
    plate(K, [sd * 1.78 - 0.11, y + 0.16, 0.778], [1, 0, 0], [0, 1, 0], rounded(0, 0.22, 0, 0.2, 0.03), 0.004, M.alu); plate(K, [sd * 1.78 - 0.09, y + 0.18, 0.774], [1, 0, 0], [0, 1, 0], rounded(0, 0.18, 0, 0.16, 0.02), 0.003, M.satin(0x6c747a));   // shower and shore sockets
    K.rod([sd * 2.102, y + 0.36, 1.2], [sd * 2.108, y + 0.36, 1.2], 0.03, M.steel, { seg: 12 });
    K.quad([[sd * 2.103, y + 0.1, 1.05], [sd * 2.103, y + 0.1, 1.16], [sd * 2.103, y + 0.13, 1.16], [sd * 2.103, y + 0.13, 1.05]], M.lamp, { face: [sd, 0, 0] });
  }
  winch(K, M, -1.94, y + 0.58, 1.2, 0.85, null); K.rod([-1.94, y + 0.58, 0.95], [-1.94, y + 0.59, 0.95], 0.035, M.black, { seg: 10 });
  // port corner seat with its curved teak step, starboard plancha with a steel lid
  K.faces(-(Do(2) - 0.14), -3.24, 1.3, 2.45, y, y + 0.4, M.gel, ['+t', 'aft', 'top']);
  soft(K, filletAll([[-3.66, 1.22], [-3.16, 1.5], [-3.16, 2.44], [-3.7, 2.44]], [0, 0.1, 0.2, 0.05, 0.05]), y + 0.4, y + 0.53, C, 0.045); pads(K, C, [-(Do(2.4) - 0.16), -3.22], [2.4, 2.78], [y + 0.58, y + 0.9], { r: 0.07 });
  pillow(K, M, M.pillowSea, -3.44, y + 0.53, 2.3, 180, 0.4);
  soft(K, filletAll([[-3.18, 2.2], [-2.72, 2.14], [-2.72, 2.42], [-3.18, 2.42]], 0.07), y + 0.302, y + 0.33, M.tableTop, 0.008);
  K.faces(3.24, Do(1.9) - 0.14, 1.62, 2.45, y, y + 0.86, M.gel, ['-t', 'aft', 'top', 'fwd']);
  K.rbox(3.27, Do(1.8) - 0.17, 1.67, 2.4, y + 0.86, y + 0.885, M.steel, 0.012); K.rod([3.285, y + 0.893, 1.9], [3.285, y + 0.893, 2.16], 0.008, M.black, { seg: 6 });
  K.rbox(3.22, 3.242, 1.72, 2.36, y + 0.14, y + 0.74, M.gel, 0.01); K.rod([3.216, y + 0.66, 1.98], [3.216, y + 0.66, 2.1], 0.008, M.steel, { seg: 6 });
  for (const sd of [-1, 1]) ringOn(Math.min(sd * 2.34, sd * 3.14), Math.max(sd * 2.34, sd * 3.14), 1.18, 2.02, 0.026);      // engine-room hatches

  // tender platform between the hulls (shown raised): slats in a dark blue frame, a plain board at the port end (photo 6)
  const navy = M.satin(0x22345c), yp = y - 0.05;
  K.box(-2.12, 2.12, -0.06, 0.8, yp - 0.04, yp, M.slat, { walk: true });
  K.box(-2.12, -1.72, -0.06, 0.8, yp, yp + 0.004, M.satin(0xa58a70), { walk: true });
  for (const [a, b, c, d] of [[-2.16, 2.16, -0.1, -0.06], [-2.16, -2.12, -0.1, 0.82], [2.12, 2.16, -0.1, 0.82], [-0.76, -0.7, -0.06, 0.8], [0.7, 0.76, -0.06, 0.8]]) K.box(a, b, c, d, yp - 0.075, yp + 0.006, navy, { walk: true });
  for (const sd of [-1, 1]) K.pipe([[sd * 1.6, yp - 0.05, 0.1], [sd * 1.6, 0.66, 0.82]], 0.03, M.alu, { seg: 8 });         // lifting arms
}
