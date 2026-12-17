// Superstructure and deck gear: coachroof and glazing, hardtop and lounge deck,
// helm station, cockpit, transom, foredeck lounge, deck hatches, rig.
// Plan positions are traced from the builder's plans; heights and arrangement
// were checked against the designer's 360-degree tour and the builder's photos.

import * as THREE from 'three';
import { lerp } from '../../kit.js';
import { Y, sheer, Do, COAM, PIT } from './lines.js';
import { pillow } from './soft.js';

/** Port-to-starboard outline from a starboard half listed aft to centreline. */
const whole = (port, stbd) => [...port.map(([t, s]) => [-t, s]), ...stbd.slice().reverse().filter(([t]) => t !== 0)];

// Saloon glazing, aft to centreline: foot (at the sill) and head.
const FOOT = [[3.0, 5.75], [3.0, 6.2], [2.94, 7.0], [2.89, 7.8], [2.78, 8.5], [2.62, 9.3], [2.4, 9.62], [1.85, 9.96], [0.62, 9.96], [0, 9.96]];
const HEAD = [[2.9, 5.75], [2.9, 6.2], [2.85, 7.0], [2.8, 7.8], [2.67, 8.5], [2.49, 9.1], [2.24, 9.35], [1.72, 9.58], [0.6, 9.58], [0, 9.58]];
// Coachroof outline (starboard half), with the eyebrow overhang.
const ROOF = [[3.0, 5.75], [2.98, 6.5], [2.92, 7.4], [2.8, 8.3], [2.6, 9.1], [2.3, 9.46], [1.76, 9.72], [0, 9.76]];
const BULWARK = 6.87;                                // starboard: solid moulding up to here, glass forward of it

export const DOOR = [-1.3, 1.1];                     // clear opening of the sliding door (t range)
const DOOR_HEAD = 2.86;
export const SKYLIGHT = [[-0.25, 7.0], [0.25, 7.0], [0.25, 8.4], [-0.25, 8.4]];

export function buildExterior(K, M) {
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.cushionOut, r = 0.05) => K.rbox(t0, t1, s0, s1, y0, y1, mat, r);
  coachroof(K, M);
  hardtop(K, M, cush);
  helm(K, M, cush);
  cockpit(K, M, cush);
  foredeck(K, M, cush);
  hatches(K, M);
  rig(K, M);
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
  const sf = cut(FOOT), sh = cut(HEAD);
  K.band(rail(whole(FOOT, sf.fwd), Y.sill), rail(whole(HEAD, sh.fwd), Y.winTop), M.saloonGlass, out);   // smoked from outside, clear from within
  K.band(rail(sf.aft, Y.sill), rail(sh.aft, Y.winTop), M.gel2, { face: [1, 0, 0] });
  K.band(rail(head, Y.winTop), rail(head, Y.ceil), M.gel2, out);
  const mull = (f, h, r = 0.028) => K.rod([f[0], Y.sill, f[1]], [h[0], Y.winTop, h[1]], r, M.black);
  FOOT.forEach((f, i) => {
    if (f[0] === 0 || i === 1 || i === 2) return;
    const h = HEAD[i];
    mull([-f[0], f[1]], [-h[0], h[1]]);
    if (f[1] > BULWARK) mull(f, h);
  });
  mull(sf.fwd[0], sh.fwd[0]);
  for (let i = 3; i < FOOT.length - 1; i++) for (const sd of [-1, 1]) {            // white pillars inside, behind the bonded glass
    const p = (y) => {                                                              // same rake as the glass, 8 cm inside it
      const w = Math.max(0, (y - Y.sill) / (Y.winTop - Y.sill)), [a, b] = [FOOT[i], HEAD[i]], t = a[0] + (b[0] - a[0]) * w, s = a[1] + (b[1] - a[1]) * w, d = Math.hypot(t, s - 7.6);
      return [sd * (t - (t / d) * 0.08), y, s - ((s - 7.6) / d) * 0.09];
    };
    K.rod(p(1.96), p(Y.sill), 0.05, M.liner, { seg: 10 }); K.rod(p(Y.sill), p(Y.ceil + 0.02), 0.05, M.liner, { seg: 10 });
  }
  for (const [f, h] of [[FOOT, HEAD]]) for (let i = 3; i < f.length - 1; i++) for (const sd of [-1, 1]) { // black gasket along head and sill
    K.rod([sd * f[i][0], Y.sill, f[i][1]], [sd * f[i + 1][0], Y.sill, f[i + 1][1]], 0.016, M.black);
    K.rod([sd * h[i][0], Y.winTop, h[i][1]], [sd * h[i + 1][0], Y.winTop, h[i + 1][1]], 0.016, M.black);
  }
  // curtains gathered at the window ends, as in the photographs
  for (const [t, s, a] of [[-2.68, 8.05, 0], [-2.1, 9.18, 1], [2.1, 9.18, 1], [2.66, 8.0, 0], [2.75, 7.0, 0]]) {
    K.rbox(t - (a ? 0.12 : 0.035), t + (a ? 0.12 : 0.035), s - (a ? 0.06 : 0.13), s + (a ? 0.06 : 0.13), Y.sill + 0.02, Y.winTop + 0.04, M.curtain, 0.03);
  }

  // roof slab with the skylight
  K.prism(whole(ROOF, ROOF), Y.ceil, Y.roof, M.gel, { walk: true, holes: [SKYLIGHT] });
  K.quad([[-0.25, Y.roof - 0.02, 7.0], [0.25, Y.roof - 0.02, 7.0], [0.25, Y.roof - 0.02, 8.4], [-0.25, Y.roof - 0.02, 8.4]], M.glass, { walk: true, face: [0, 1, 0] });
  for (const s of [7.47, 7.93]) K.box(-0.25, 0.25, s - 0.015, s + 0.015, Y.roof - 0.05, Y.roof - 0.01, M.black);

  // aft bulkhead: sliding door, with glass carried on over the galley counter; black frames
  const yP = 1.38;                                   // the hull rooms pass beneath either side
  K.sheet(5.75, [
    [-2.97, 1.99], [-COAM, 1.99], [-COAM, yP], [-1.35, yP], [-1.35, Y.sole], [1.85, Y.sole], [1.85, yP], [COAM, yP], [COAM, 1.99], [2.97, 1.99], [2.97, Y.roof], [-2.97, Y.roof],
  ], M.gel2, {
    holes: [[[-1.3, Y.sole + 0.02], [1.75, Y.sole + 0.02], [1.75, DOOR_HEAD], [-1.5, DOOR_HEAD], [-1.74, 2.62], [-1.74, 1.92], [-1.3, 1.92]]],
  });
  K.faces(-COAM, -1.35, 5.74, 5.75, Y.sole, yP, M.gel, ['aft']);
  const pane = (a, b, s, pts) => K.quad((pts || [[a, Y.sole + 0.02], [b, Y.sole + 0.02], [b, DOOR_HEAD], [a, DOOR_HEAD]]).map(([t, y]) => [t, y, s]), M.glass);
  pane(1.1, 1.75, 5.77); pane(1.02, 1.72, 5.7); pane(0.98, 1.68, 5.66);                 // fixed pane, and the sliding ones stacked behind it
  pane(0, 0, 5.75, [[-1.74, 1.92], [-1.3, 1.92], [-1.3, DOOR_HEAD], [-1.5, DOOR_HEAD]]);
  for (const [t, s, y0] of [[-1.3, 5.75, Y.sole], [1.75, 5.75, Y.sole], [1.02, 5.7, Y.sole], [0.98, 5.66, Y.sole], [-1.74, 5.75, 1.92]]) {
    K.box(t - 0.025, t + 0.025, s - 0.02, s + 0.02, y0, t < -1.5 ? 2.62 : DOOR_HEAD, M.black);
  }
  K.box(-1.5, 1.77, 5.64, 5.78, DOOR_HEAD, DOOR_HEAD + 0.05, M.black);
  K.box(-1.3, 1.75, 5.64, 5.78, Y.sole, Y.sole + 0.012, M.black, { walk: true });
  K.rod([-1.74, 2.62, 5.75], [-1.5, DOOR_HEAD, 5.75], 0.02, M.black);

  // solar panels let into the coachroof either side of the skylight
  const yS = Y.roof + 0.012;
  K.prism([[-1.5, 7.0], [-0.32, 7.0], [-0.32, 9.0], [-1.5, 9.0]], Y.roof, yS, M.solar);
  K.prism([[0.32, 7.0], [1.5, 7.0], [1.5, 9.0], [0.32, 9.0]], Y.roof, yS, M.solar);
  K.prism([[-2.8, 5.9], [-1.75, 5.9], [-1.75, 9.25], [-2.3, 9.2], [-2.58, 8.4], [-2.72, 7.4]], Y.roof, yS, M.solar);
  K.prism([[1.75, 6.95], [2.74, 6.95], [2.58, 8.4], [2.3, 9.2], [1.75, 9.25]], Y.roof, yS, M.solar);

  // port: smoked fin carrying the roof line aft over the coaming
  K.quad([[-2.96, sheer(5.75), 5.74], [-2.95, Y.hardUnder + 0.02, 5.74], [-2.9, Y.hardUnder + 0.02, 4.65], [-2.94, sheer(5.2), 5.1]], M.glass);
}

// ------------------------------------------------- hardtop and lounge deck

const WELL = { t0: -0.85, t1: 0.72, s0: 3.0, s1: 5.3 };

function hardtop(K, M, cush) {
  const W = Y.well, R = Y.top, U = Y.hardUnder;
  const edge = [[2.4, 0.86], [2.66, 1.15], [2.76, 2.0], [2.86, 3.25]];
  const ring = (d) => {                              // d = inset of the outer edge
    const e = edge.map(([t, s], i) => [t - d, s + (i < 2 ? d : 0)]);
    return [
      ...e.map(([t, s]) => [-t, s]), [-(2.97 - d), 4.3], [-(3.0 - d), 5.75], [WELL.t1, 5.75], [WELL.t1, WELL.s1], [WELL.t0, WELL.s1], [WELL.t0, WELL.s0],
      [WELL.t1, WELL.s0], [WELL.t1, 4.3], [2.7, 4.3], [2.95 - d, 4.1], ...e.slice().reverse(),
    ];
  };
  K.prism(ring(0.14), U, U + 0.13, M.gel);
  K.prism(ring(0), U + 0.13, R, M.gel, { walk: true });
  // beige liner panels and downlights under the hardtop
  for (const [a, b, c, d] of [[-2.5, -1.0, 2.0, 5.6], [-0.95, 0.85, 1.4, 2.85], [1.0, 2.5, 1.4, 3.5], [-2.3, -1.0, 1.4, 1.95]]) {
    K.quad([[a, U - 0.004, c], [b, U - 0.004, c], [b, U - 0.004, d], [a, U - 0.004, d]], M.beige, { face: [0, -1, 0] });
  }
  for (const [t, s] of [[-1.6, 2.6], [-1.6, 4.4], [0, 2.1], [1.6, 2.1], [-1.6, 1.65]]) K.rod([t, U - 0.012, s], [t, U - 0.003, s], 0.04, M.lamp, { seg: 12 });

  // footwell dropped through the hardtop; its underside is the white box over the cockpit
  K.rbox(WELL.t0 - 0.08, WELL.t1 + 0.08, WELL.s0 - 0.08, WELL.s1 + 0.08, W - 0.08, W - 0.005, M.gel, 0.03);
  K.box(WELL.t0 - 0.04, WELL.t1 + 0.04, WELL.s0 - 0.04, WELL.s1 + 0.04, W - 0.02, W, M.nonskid, { walk: true });
  for (const [a, b, c, d] of [[WELL.t0 - 0.06, WELL.t0, WELL.s0 - 0.06, WELL.s1 + 0.06], [WELL.t0, WELL.t1 + 0.05, WELL.s0 - 0.06, WELL.s0], [WELL.t0, WELL.t1 + 0.05, WELL.s1, WELL.s1 + 0.06], [WELL.t1, WELL.t1 + 0.05, WELL.s0, 4.28], [WELL.t1, WELL.t1 + 0.05, 4.8, WELL.s1]]) {
    K.box(a, b, c, d, W - 0.06, c < 4.5 || a < 0 ? U + 0.01 : R, M.gel);
  }

  // solar on the hardtop
  const yS = R + 0.012;
  K.prism([[-2.66, 2.0], [-1.8, 2.0], [-1.8, 5.65], [-2.85, 5.65], [-2.8, 4.2]], R, yS, M.solar);
  K.prism([[1.75, 2.0], [2.62, 2.0], [2.72, 3.4], [1.75, 3.4]], R, yS, M.solar);
  K.prism([[-2.3, 0.98], [2.3, 0.98], [2.5, 1.2], [2.55, 1.6], [-2.55, 1.6], [-2.5, 1.2]], R, yS, M.solar);

  // mainsheet traveller on its beam
  K.rbox(-1.55, 1.55, 1.64, 1.95, R - 0.02, R + 0.09, M.gel, 0.03);
  K.box(-1.45, 1.45, 1.77, 1.82, R + 0.09, R + 0.12, M.black);
  K.box(-0.1, 0.1, 1.73, 1.86, R + 0.12, R + 0.17, M.steel);

  // leaning stainless posts, standing on the transom modules
  for (const sd of [-1, 1]) K.rod([sd * 1.65, Y.sole + 0.5, 1.42], [sd * 1.65, U + 0.01, 1.8], 0.042, M.steel, { seg: 14 });

  // U-shaped sofa round the footwell, low table
  const q = R, seat = q + 0.12, back = 3.87;
  cush(-1.7, -0.87, 2.95, 5.18, q, seat); cush(-1.7, 1.5, 2.22, 2.97, q, seat); cush(0.75, 1.5, 2.97, 3.42, q, seat);
  cush(-1.74, -1.52, 2.1, 5.18, q + 0.02, back); cush(-1.6, 1.5, 2.05, 2.25, q + 0.02, back); cush(1.3, 1.52, 2.1, 3.42, q + 0.02, back);
  K.rbox(-0.45, 0.3, 3.4, 4.15, W + 0.6, W + 0.64, M.tableTop, 0.018);
  K.box(-0.13, -0.02, 3.72, 3.83, W, W + 0.6, M.steel);
  pillow(K, M.pillowTan, -1.36, seat, 2.6, 45, 0.4); pillow(K, M.pillowCream, 1.05, seat, 2.38, 0, 0.38);

  // two sunpads running forward onto the coachroof, with a walkway between them
  for (const [a, b] of [[-1.62, -0.52], [-0.22, 0.74]]) {
    K.box(a, b, 5.75, 6.9, Y.roof, R, M.gel);
    cush(a + 0.01, b - 0.01, 5.34, 6.88, R, R + 0.12);
    cush(a + 0.05, b - 0.05, 6.55, 6.86, R + 0.1, R + 0.2);
  }
  K.box(-0.52, -0.22, 5.75, 6.15, Y.roof, Y.roof + 0.13, M.gel, { walk: true });       // step down to the coachroof
  // low rails
  K.pipe([[-2.9, R, 2.6], [-2.9, R + 0.3, 2.65], [-2.93, R + 0.3, 5.0], [-2.93, R, 5.05]], 0.013, M.steel);
}

// ------------------------------------------------------------ helm station

function helm(K, M, cush) {
  const f = Y.helm, W = Y.well, R = Y.top, y = Y.sole;
  // moulded base: solid down to the cockpit inboard of the coaming, a low plinth on the coaming outboard
  K.faces(1.2, COAM, 4.28, 5.74, y, f - 0.02, M.gel, ['-t']);
  K.faces(1.2, COAM, 4.28, 5.74, y + 0.37, f - 0.02, M.gel, ['aft']);                     // stops above the berth alcove that runs beneath
  K.faces(COAM - 0.01, 2.85, 4.28, 5.78, sheer(4.3) - 0.04, f - 0.02, M.gel, ['+t', 'aft']);
  K.quad([[1.195, y + 0.22, 4.36], [1.195, y + 0.22, 4.82], [1.195, y + 1.0, 4.82], [1.195, y + 1.0, 4.36]], M.darkGlass, { face: [-1, 0, 0] });
  for (const [a, b, c, d] of [[4.34, 4.84, 0.2, 0.23], [4.34, 4.84, 0.99, 1.02], [4.34, 4.37, 0.2, 1.02], [4.81, 4.84, 0.2, 1.02]]) K.box(1.182, 1.2, a, b, y + c, y + d, M.steel);
  K.box(1.18, 2.87, 4.28, 5.74, f - 0.04, f - 0.012, M.gel);
  K.box(1.2, 2.85, 4.32, 5.72, f - 0.012, f, M.teak, { walk: true });

  // floating teak treads up from the cockpit, on a stainless stringer
  for (const [i, t] of [0.76, 0.95, 1.14].entries()) {
    const yT = y + 0.32 * (i + 1);
    K.rbox(t, t + 0.27, 5.0, 5.5, yT - 0.035, yT, M.teak, 0.015, { walk: true });
  }
  K.rod([0.72, y + 0.02, 5.25], [1.3, f - 0.02, 5.25], 0.022, M.steel);
  // ... and two more from the helm to the lounge deck
  K.rbox(1.17, 1.4, 4.3, 4.75, 2.515, 2.55, M.teak, 0.015, { walk: true });
  K.rbox(0.96, 1.2, 4.3, 4.75, 2.775, 2.81, M.teak, 0.015, { walk: true });
  K.box(0.7, 1.0, 4.28, 4.78, W - 0.05, W, M.gel, { walk: true });
  for (const s of [4.34, 4.7]) K.rod([1.42, f, s], [0.76, W - 0.03, s], 0.018, M.steel);
  K.pipe([[1.44, f, 4.8], [1.44, f + 0.95, 4.8], [0.8, W + 0.95, 4.8], [0.8, R, 4.8]], 0.016, M.steel);

  // helm seat: the big moulding over the cockpit settee, on its pedestal
  K.prism([[1.3, 3.72], [2.5, 3.72], [2.62, 4.28], [1.2, 4.28]], 2.68, 2.74, M.gel);
  K.prism([[1.08, 3.55], [2.68, 3.55], [2.72, 4.3], [1.05, 4.3]], 2.74, 2.86, M.gel);
  K.rbox(1.05, 2.72, 3.5, 3.7, 2.74, R + 0.02, M.gel, 0.06);
  K.faces(1.7, 2.2, 4.0, 4.26, f, 2.7, M.gel, ['-t', '+t', 'aft', 'fwd']);
  cush(1.15, 2.65, 3.74, 4.3, 2.86, 2.97); cush(1.15, 2.65, 3.64, 3.78, 2.95, 3.5);

  // instrument pod with the wheel, winch table ahead of it
  K.rbox(1.85, 2.88, 4.93, 5.12, f, f + 0.82, M.gel, 0.05);
  K.quad([[1.95, f + 0.82, 4.95], [2.8, f + 0.82, 4.95], [2.8, f + 1.0, 5.1], [1.95, f + 1.0, 5.1]], M.gel2);
  K.quad([[2.0, f + 0.84, 4.958], [2.42, f + 0.84, 4.958], [2.42, f + 0.985, 5.08], [2.0, f + 0.985, 5.08]], M.darkGlass, { face: [0, 0.5, 1], screen: 'chart' });
  K.as('wheel', () => {
    K.add(new THREE.TorusGeometry(0.4, 0.018, 8, 36).translate(2.28, f + 0.78, -4.8), M.black);
    K.rod([2.28, f + 0.78, 4.8], [2.28, f + 0.76, 4.95], 0.03, M.steel);
    for (const a of [0, 2.094, 4.189]) K.rod([2.28, f + 0.78, 4.8], [2.28 + 0.4 * Math.sin(a), f + 0.78 + 0.4 * Math.cos(a), 4.8], 0.011, M.steel);
  }, { at: [2.28, f + 0.78, 4.8], r: 0.4 });
  K.box(2.66, 2.78, 4.88, 4.94, f + 0.62, f + 0.8, M.black);                           // engine controls
  K.box(1.95, 2.85, 5.12, 5.76, f, f + 0.5, M.gel); K.box(2.02, 2.78, 5.2, 5.7, f + 0.5, f + 0.505, M.black);
  K.box(1.2, 2.95, 5.74, 5.8, f, Y.roof + 0.02, M.gel);                                 // forward wall of the helm well
  K.rbox(1.4, 2.8, 5.8, 6.35, Y.roof, Y.roof + 0.06, M.gel, 0.03);
  for (const [t, s] of [[1.75, 5.95], [2.15, 6.12], [2.55, 5.95]]) K.rod([t, Y.roof + 0.06, s], [t, Y.roof + 0.25, s], 0.085, M.black, { seg: 16, r2: 0.062 });
  K.box(1.6, 2.6, 6.45, 6.68, Y.roof, Y.roof + 0.06, M.black);                          // rope clutches
  K.pipe([[2.83, f, 4.35], [2.83, f + 0.85, 4.35], [2.83, f + 0.85, 4.9]], 0.016, M.steel);

  // cream bimini on its frame
  const P = [];
  for (let i = 0; i <= 8; i++) {
    const s = 3.55 + (2.8 * i) / 8, row = [];
    for (let j = 0; j <= 4; j++) { const v = j / 2 - 1; row.push(new THREE.Vector3(2.1 + 0.82 * v, 4.34 - 0.09 * v * v - 0.1 * (i / 4 - 1) ** 2, -s)); }
    P.push(row);
  }
  K.grid(P, M.canvas);
  for (const t of [1.3, 2.9]) {
    K.pipe([[t, t < 2 ? R : f + 0.0, 4.2], [t, 4.24, 3.6], [t, 4.27, 6.3]], 0.015, M.steel);
    K.rod([t, Y.roof, 5.9], [t, 4.26, 5.2], 0.015, M.steel);
  }
}

// ----------------------------------------------------------------- cockpit

function cockpit(K, M, cush) {
  const y = Y.sole, base = y + 0.36, seat = y + 0.48;   // berth heads tuck in under the seats, up to y + 0.36

  // port: L-shaped settee round the dining table
  K.faces(-COAM, -1.12, 2.46, 5.44, y, base + 0.02, M.gel, ['+t', 'aft', 'fwd', 'top']);
  K.box(-1.12, -0.32, 4.66, 5.28, y, base, M.gel);
  cush(-1.72, -1.07, 2.42, 5.1, base, seat); cush(-1.1, -0.28, 4.62, 5.12, base, seat);
  cush(-1.94, -1.66, 2.42, 5.3, base, y + 0.92, M.cushionOut, 0.08); cush(-1.7, -0.28, 5.08, 5.3, base, y + 0.86, M.cushionOut, 0.08);
  K.rbox(-1.18, -0.23, 2.93, 4.5, y + 0.71, y + 0.75, M.tableTop, 0.018);
  for (const s of [3.3, 4.1]) K.box(-0.76, -0.65, s - 0.04, s + 0.04, y, y + 0.71, M.tableTop);
  K.rbox(-0.2, 0.26, 2.92, 4.24, y, base, M.gel, 0.05); cush(-0.22, 0.28, 2.88, 4.28, base, seat + 0.02);   // ottoman
  pillow(K, M.pillowTan, -1.52, seat, 4.75, 120, 0.42); pillow(K, M.pillowCream, -1.52, seat, 4.3, 90, 0.4); pillow(K, M.pillowCream, -1.52, seat, 2.75, 75, 0.4);

  // coaming: sunpad, and the smoked sliding hatch over the owner's steps
  const yc = (s) => sheer(s);
  cush(-2.67, -1.97, 3.72, 5.7, yc(4.7) - 0.005, yc(4.7) + 0.1); cush(-2.67, -1.97, 5.2, 5.7, yc(4.7) + 0.08, yc(4.7) + 0.18);
  K.rbox(-2.62, -1.97, 2.56, 3.6, yc(3) - 0.02, yc(3) + 0.035, M.darkGlass, 0.02);

  // starboard: L-shaped settee, its aft leg running out over the aft cabin's window
  K.faces(1.17, COAM, 2.32, 4.28, y, base + 0.02, M.gel, ['-t', 'top']);
  K.faces(COAM, 2.64, 2.32, 2.8, y, base + 0.02, M.gel, ['top']); K.faces(COAM, 2.64, 2.32, 2.45, y, base + 0.02, M.gel, ['+t']);
  K.sheet(2.32, [[1.17, y], [2.64, y], [2.64, base + 0.02], [1.17, base + 0.02]], M.gel2, { holes: [[[2.05, y + 0.08], [2.58, y + 0.08], [2.58, y + 0.3], [2.05, y + 0.3]]] });
  K.quad([[2.05, y + 0.08, 2.32], [2.58, y + 0.08, 2.32], [2.58, y + 0.3, 2.32], [2.05, y + 0.3, 2.32]], M.glass);
  cush(1.15, 1.75, 2.3, 4.02, base + 0.02, seat + 0.02); cush(1.6, 2.66, 2.3, 2.62, base + 0.02, seat + 0.02);
  cush(1.7, 1.94, 2.6, 4.1, base + 0.04, y + 0.92, M.cushionOut, 0.08); cush(1.75, 2.66, 2.58, 2.82, base + 0.04, y + 0.9, M.cushionOut, 0.08);
  cush(1.17, 1.94, 3.98, 4.26, base + 0.04, y + 1.0, M.cushionOut, 0.08);
  pillow(K, M.pillowCream, 1.42, seat + 0.02, 3.84, 180, 0.42); pillow(K, M.pillowSage, 1.62, seat + 0.02, 3.45, 250, 0.38);

  // flush floor hatch and the foot grating by the door
  for (const [a, b, c, d] of [[0.32, 1.05, 3.0, 3.015], [0.32, 1.05, 4.185, 4.2], [0.32, 0.335, 3.0, 4.2], [1.035, 1.05, 3.0, 4.2]]) K.box(a, b, c, d, y, y + 0.003, M.black);
  K.box(-0.25, 0.74, 5.02, 5.55, y, y + 0.006, M.slat, { walk: true });

  // transom: lounger across the stern between two white modules
  K.rbox(-1.4, 1.4, 0.82, 1.9, y, base, M.gel, 0.04); cush(-1.42, 1.42, 0.92, 1.95, base, seat);
  cush(-1.42, 1.42, 0.72, 0.96, base - 0.02, y + 0.86, M.cushionOut, 0.08);
  pillow(K, M.pillowCream, 1.05, seat, 1.12, 0, 0.42); pillow(K, M.pillowTan, -1.05, seat, 1.12, 0, 0.42); pillow(K, M.pillowCream, -0.68, seat, 1.1, 0, 0.38);
  for (const sd of [-1, 1]) K.rbox(sd * 1.44, sd * 2.1, 0.78, 1.55, y, y + 0.58, M.gel, 0.05);
  K.rod([-1.95, y + 0.58, 1.15], [-1.95, y + 0.78, 1.15], 0.085, M.black, { seg: 16, r2: 0.065 });
  // port corner seat, starboard plancha module
  K.faces(-(Do(2) - 0.14), -3.24, 1.3, 2.45, y, y + 0.4, M.gel, ['+t', 'aft', 'top']);
  cush(-(Do(1.6) - 0.16), -3.2, 1.25, 2.45, y + 0.4, y + 0.52); cush(-(Do(2.4) - 0.16), -3.25, 2.42, 2.78, y + 0.58, y + 0.86, M.cushionOut, 0.08);
  pillow(K, M.pillowTan, -3.46, y + 0.52, 2.25, 180, 0.38);
  K.faces(3.24, Do(1.9) - 0.14, 1.62, 2.45, y, y + 0.86, M.gel, ['-t', 'aft', 'top', 'fwd']);
  K.box(3.27, Do(1.8) - 0.17, 1.66, 2.41, y + 0.86, y + 0.88, M.darkGlass);
  for (const sd of [-1, 1]) for (const [a, b, c, d] of [[2.34, 3.18, 1.2, 1.215], [2.34, 3.18, 2.05, 2.065], [2.34, 2.355, 1.2, 2.065], [3.165, 3.18, 1.2, 2.065]]) {
    K.box(sd * a, sd * b, c, d, y, y + 0.003, M.black);                                 // engine-room hatches
  }
  // tender platform between the hulls (shown raised)
  K.box(-2.16, 2.16, -0.1, 0.82, y - 0.12, y - 0.05, M.slat, { walk: true });
  K.pipe([[-2.16, y - 0.08, 0.8], [-2.16, y - 0.08, -0.1], [2.16, y - 0.08, -0.1], [2.16, y - 0.08, 0.8]], 0.024, M.steel);
}

// -------------------------------------------------------- foredeck lounge

function foredeck(K, M, cush) {
  const yD = sheer(11) + 0.02, f = Y.foot, w = PIT.half;
  // platform under the pads, and the sunken footwell ahead of it
  K.box(-w, w, 9.9, PIT.s0, yD - 0.06, yD, M.gel, { walk: true });
  K.box(-w, w, PIT.s0 - 0.01, PIT.s1, f - 0.04, f, M.nonskid, { walk: true });
  K.quad([[-w, f, PIT.s0], [w, f, PIT.s0], [w, yD, PIT.s0], [-w, yD, PIT.s0]], M.gel, { face: [0, 0, -1] });
  K.quad([[-w, f, PIT.s1], [w, f, PIT.s1], [w, sheer(PIT.s1), PIT.s1], [-w, sheer(PIT.s1), PIT.s1]], M.gel, { face: [0, 0, 1] });
  for (const sd of [-1, 1]) {
    K.quad([[sd * w, f, PIT.s0], [sd * w, f, PIT.s1], [sd * w, sheer(PIT.s1), PIT.s1], [sd * w, sheer(PIT.s0), PIT.s0]], M.gel, { face: [-sd, 0, 0] });
    cush(sd * (w + 0.01), sd * 2.07, 11.2, 12.1, yD - 0.02, yD + 0.1);                   // pads carried round the sides
    K.box(sd * 0.47, sd * 1.05, 11.72, 12.27, f, f + 0.02, M.gel);                        // locker lids in the well floor
  }
  for (let i = 0; i < 4; i++) {                                                         // four loungers, backs raised against the windscreen
    const a = -w + (i * w) / 2, b = a + w / 2;
    K.rbox(a + 0.005, b - 0.005, 10.1, PIT.s0, yD, yD + 0.11, M.cushionOut, 0.045, { walk: true });
    const g = [[a + 0.02, yD + 0.08, 10.52], [b - 0.02, yD + 0.08, 10.52], [b - 0.02, yD + 0.45, 10.1], [a + 0.02, yD + 0.45, 10.1]];
    K.quad(g, M.cushionOut, { face: [0, 1, -1] });
    K.quad([[a + 0.02, yD + 0.08, 10.4], [b - 0.02, yD + 0.08, 10.4], [b - 0.02, yD + 0.45, 10.02], [a + 0.02, yD + 0.45, 10.02]], M.cushionOut, { face: [0, -1, 1] });
    K.quad([[a + 0.02, yD + 0.45, 10.02], [b - 0.02, yD + 0.45, 10.02], [b - 0.02, yD + 0.45, 10.1], [a + 0.02, yD + 0.45, 10.1]], M.cushionOut, { face: [0, 1, 0] });
    for (const t of [a + 0.02, b - 0.02]) for (const n of [-1, 1]) {
      K.quad([[t, yD + 0.08, 10.4], [t, yD + 0.08, 10.52], [t, yD + 0.45, 10.1], [t, yD + 0.45, 10.02]], M.cushionOut, { face: [n, 0, 0] });
    }
  }
  // anchor-locker box with a varnished lid that doubles as a table
  K.box(-0.34, 0.34, 11.75, 12.66, f, yD + 0.08, M.gel);
  K.prism([[-0.38, 11.72], [0.38, 11.72], [0.38, 12.5], [0.2, 12.7], [-0.2, 12.7], [-0.38, 12.5]], yD + 0.08, yD + 0.11, M.tableTop);
}

// ------------------------------------------------------------- deck hatches

function hatches(K, M) {
  const list = [ // traced: [t0, t1, s0, s1]
    [-3.07, -2.57, 12.28, 12.8], [-3.22, -2.9, 11.57, 11.88], [-3.28, -2.7, 10.52, 11.1], [-3.3, -2.98, 9.4, 9.73],
    [-3.5, -3.18, 7.53, 7.87], [-3.53, -3.02, 6.25, 6.77], [-3.53, -3.02, 4.3, 4.82], [-3.47, -3.15, 3.12, 3.45],
    [2.43, 2.95, 11.55, 12.1], [2.7, 3.28, 10.52, 11.1], [3.18, 3.5, 8.1, 8.43], [3.18, 3.5, 6.37, 6.7], [3.02, 3.52, 4.3, 4.8],
  ];
  for (const [t0, t1, s0, s1] of list) {
    const y = sheer((s0 + s1) / 2);
    K.box(t0, t1, s0, s1, y - 0.02, y + 0.024, M.darkGlass);
  }
  for (const sd of [-1, 1]) {
    K.box(sd * 3.86, sd * 3.94, 7.02, 7.18, sheer(7.1), sheer(7.1) + 0.06, M.steel);     // chainplate
    for (const s of [3.3, 8.8, 13.6]) K.box(sd * (Do(s) - 0.16), sd * (Do(s) - 0.1), s - 0.12, s + 0.12, sheer(s), sheer(s) + 0.05, M.steel); // mooring cleats
  }
}

// --------------------------------------------------------------------- rig

function rig(K, M) {
  const foot = [0, Y.roof, 9.28], head = [0, 22.35, 8.75];
  const at = (h) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, foot[2] + (head[2] - foot[2]) * f]; };
  K.rod(foot, head, 0.14, M.alu, { seg: 18, r2: 0.1 });
  K.box(-0.2, 0.2, 9.08, 9.48, Y.roof, Y.roof + 0.05, M.alu);
  const neck = [0, 4.37, 9.08], clew = [0, 5.05, 1.8];
  K.as('boom', () => {
    K.rod(neck, clew, 0.12, M.gel, { seg: 14 });                                          // boom
  });
  K.as('mainStow', () => {
    K.rod([0, 4.66, 8.95], [0, 5.28, 2.1], 0.2, M.canvas, { seg: 14, r2: 0.13 });         // mainsail stowed in its taupe bag
  });
  for (const sd of [-1, 1]) {
    const chain = [sd * 3.9, sheer(7.1) + 0.06, 7.1];
    for (const h of [9.8, 15.2]) K.rod(at(h), [sd * 1.2, h + 0.05, at(h)[2] - 0.7], 0.032, M.alu);   // swept spreaders
    K.rod(chain, at(20.3), 0.006, M.steel); K.rod(chain, at(9.8), 0.006, M.steel);       // cap and lower shrouds
    K.as('mainStow', () => {
      K.rod([sd * 0.38, 5.35, 2.5], at(13), 0.004, M.sail); K.rod([sd * 0.38, 5.05, 5.4], at(13), 0.004, M.sail); // lazy jacks
    });
  }
  const tack = [0, sheer(14.07) + 0.1, 14.12], hound = at(20.5);
  K.rod(tack, hound, 0.006, M.steel);
  const along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
  K.as('jibStow', () => {
    K.rod(along(0.05), along(0.94), 0.07, M.sail, { seg: 12 });                            // genoa rolled on the forestay
  });
  K.rod(along(0.035), along(0.05), 0.1, M.black, { seg: 12 });
  K.as('mainStow', () => {
    for (const t of [-0.04, 0.04]) K.rod([t, 4.98, 1.95], [t, Y.top + 0.17, 1.8], 0.008, M.sail);      // mainsheet
  });
}


