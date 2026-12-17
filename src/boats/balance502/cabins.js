// Fittings of the hull cabins and heads: blinds over the hull windows, pictures, vents, fans, reading
// lights, vanity tops with the basin let in, taps, toilets, floor hatches. From the designer's gallery
// (nos. 3, 4, 6, 8, 29, 31 to 37) and the head photo of the BoatMart review (URLs in NOTES.md).
// u is the distance from the boat centreline (|t|) and sd the side, as in interior.js.

import * as THREE from 'three';
import { tLin } from './lines.js';
import { WINDOWS, WIN_Y, range } from './hull.js';
import { cbox, beam, lathe, round, rect, slab, paint, decal, fan, seam } from './parts.js';

/** White roller-blind box over every hull window (gallery nos. 31, 34, 36). */
export function blinds(K, M) {
  const y = WIN_Y[1] + 0.05;
  for (const sd of [-1, 1]) for (const [a, b] of WINDOWS[sd]) {
    const pts = [a - 0.05, (a + b) / 2, b + 0.05].map((s) => [sd * (tLin(s, y) - 0.025), y, s]);
    for (let i = 0; i + 1 < pts.length; i++) beam(K, pts[i], pts[i + 1], 0.06, 0.07, [0, 1, 0], M.gel, 0.014);
    beam(K, [sd * (tLin(a, y) - 0.06), y - 0.04, a], [sd * (tLin(b, y) - 0.06), y - 0.04, b], 0.012, 0.012, [0, 1, 0], M.gel, 0.004); // pull bar
  }
}

/** Corners of a panel on a transverse wall at s, seen from the side it faces (dir +1 forward, -1 aft). */
const across = (sd, s, u0, u1, y0, y1, dir) => {
  const [L, R] = (dir > 0) === (sd > 0) ? [sd * Math.max(u0, u1), sd * Math.min(u0, u1)] : [sd * Math.min(u0, u1), sd * Math.max(u0, u1)];
  return [[L, y0, s], [R, y0, s], [R, y1, s], [L, y1, s]];
};

/** Unframed canvas print on a transverse wall: a white stretcher 2 cm deep, the picture on its face. */
export function picture(K, M, X, name, sd, s, u0, u1, y0, y1, dir) {
  cbox(K, sd * u0, sd * u1, s + dir * 0.001, s + dir * 0.02, y0, y1, M.gel, 0.004);   // a millimetre off the wall: no shared plane with its back
  decal(K, X, name, ...across(sd, s + dir * 0.0205, u0 + 0.002, u1 - 0.002, y0 + 0.002, y1 - 0.002, dir));
}

/** Air-conditioning grille (white, black slots) on a transverse wall, in a slim raised frame. */
export function vent(K, M, X, sd, s, u0, u1, y0, y1, dir) {
  cbox(K, sd * u0, sd * u1, s + dir * 0.001, s + dir * 0.008, y0, y1, M.gel, 0.003);
  decal(K, X, 'grille', ...across(sd, s + dir * 0.0085, u0 + 0.008, u1 - 0.008, y0 + 0.008, y1 - 0.008, dir));
}

/** A small black panel (switches, thermostat) on a transverse wall. */
export function switchPlate(K, M, X, name, sd, s, u, y, dir, w = 0.07, h = 0.085) {
  cbox(K, sd * (u - w / 2), sd * (u + w / 2), s + dir * 0.001, s + dir * 0.006, y, y + h, M.black, 0.003);
  decal(K, X, name, ...across(sd, s + dir * 0.0065, u - w / 2 + 0.004, u + w / 2 - 0.004, y + 0.004, y + h - 0.004, dir));
}

/** Caged fan high on the outboard lining, looking inboard and a little down (gallery nos. 31, 34). */
export function wallFan(K, M, X, sd, s, y) {
  const u = tLin(s, y) - 0.07;
  cbox(K, sd * (u + 0.01), sd * (u + 0.075), s - 0.035, s + 0.035, y - 0.05, y + 0.05, M.gel, 0.01);
  fan(K, M, X, [sd * u, y, s], [-sd, -0.35, 0.15], 0.075);
}

/** Small black reading light on a short stem, looking at the pillows. at = [t, y, s] on the wall, dir = where it points. */
export function readingLight(K, M, at, dir) {
  const d = new THREE.Vector3(...dir).normalize(), p = [at[0] + d.x * 0.06, at[1] + d.y * 0.06 + 0.03, at[2] + d.z * 0.06];
  K.rod(at, [at[0], at[1] + 0.03, at[2]], 0.006, M.black, { seg: 6 }); K.rod([at[0], at[1] + 0.03, at[2]], p, 0.006, M.black, { seg: 6 });
  lathe(K, p, [[0.012, -0.01], [0.02, 0.03], [0.018, 0.034]], M.black, 10, dir);
  lathe(K, [p[0] + d.x * 0.033, p[1] + d.y * 0.033, p[2] + d.z * 0.033], [[0.017, 0], [0, 0.001]], M.lamp, 10, dir);
}

/**
 * Vanity top with the basin moulded in (gallery nos. 33, 37): a white slab from the cabinet front u0 out
 * into the lining, a rounded rectangular hole, and the bowl below it. sink = [u0, u1, s0, s1].
 */
export function vanityTop(K, M, sd, u0, s0, s1, y, sink, depth = 0.13) {
  const T = (u) => sd * u, out = range(s0, s1, 0.2).map((s) => [T(tLin(s, y) + 0.02), s]);
  const [a, b, c, d] = sink, hole = round(rect(Math.min(T(a), T(b)), Math.max(T(a), T(b)), c, d), 0.05, 3);
  slab(K, 'ts', [[T(u0 - 0.025), s0], ...out, [T(u0 - 0.025), s1]], y - 0.035, y, M.counter, { holes: [hole] });
  // the bowl: walls drawn in from the hole, a flat bottom and a steel drain
  const lo = y - depth, inset = 0.035, ring = hole.map(([t, s]) => [t, s]), m = [(T(a) + T(b)) / 2, (c + d) / 2];
  const inner = ring.map(([t, s]) => [m[0] + (t - m[0]) * (1 - inset / Math.abs((T(b) - T(a)) / 2)), m[1] + (s - m[1]) * (1 - inset / ((d - c) / 2))]);
  K.band(ring.map(([t, s]) => [t, y - 0.001, s]).concat([[ring[0][0], y - 0.001, ring[0][1]]]), inner.map(([t, s]) => [t, lo, s]).concat([[inner[0][0], lo, inner[0][1]]]), M.ceramic, { face: [0, 1, 0] }); // from the rim, so it covers the cut edge
  K.prism(inner, lo - 0.005, lo, M.ceramic);
  lathe(K, [m[0], lo, m[1]], [[0.022, 0], [0.02, 0.003], [0, 0.003]], M.steel, 10);
}

/** Single-lever basin mixer standing at u, s on a top at y; the spout reaches `reach` towards the centreline (negative: outboard). */
export function mixer(K, M, sd, u, s, y, reach = 0.12) {
  const t = sd * u, r = -sd * reach;
  lathe(K, [t, y, s], [[0.025, 0], [0.024, 0.008], [0.016, 0.018], [0.015, 0.16], [0.018, 0.175], [0.012, 0.19], [0, 0.19]], M.steel, 12);
  K.rod([t, y + 0.165, s], [t + r, y + 0.17, s], 0.009, M.steel, { seg: 8 });
  K.rod([t + r, y + 0.17, s], [t + r, y + 0.15, s], 0.009, M.steel, { seg: 8 });
  K.rod([t, y + 0.19, s], [t - r * 0.4, y + 0.215, s], 0.006, M.steel, { seg: 6 });
}

/**
 * Toilet as in gallery nos. 33 and 37: rounded pan on its foot with the lid down and the seat under it, and the
 * white box behind it at the wall. (u, s) is the middle of its back at the wall; [fu, fs] the way it faces.
 */
export function toilet(K, M, X, sd, u, s, y, [fu, fs]) {
  const th = Math.atan2(fs, sd * fu), put = (g, mat) => K.add(g.rotateY(th).translate(sd * u, y, -s), mat);
  const lathe2 = (p, n = 16) => new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), n);
  put(lathe2([[0, 0], [0.1, 0], [0.104, 0.015], [0.105, 0.12], [0.125, 0.16], [0.152, 0.26], [0.178, 0.36], [0.182, 0.372], [0, 0.372]]).scale(1.32, 1, 1).translate(0.27, 0, 0), M.ceramic);   // pan on its foot
  put(lathe2([[0.18, 0], [0.186, 0.008], [0.184, 0.02], [0.17, 0.03], [0.1, 0.044], [0, 0.047]]).scale(1.32, 1, 1).translate(0.27, 0.372, 0), M.ceramic);           // seat and lid
  put(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6).rotateX(Math.PI / 2).translate(0.035, 0.38, 0), M.steel);                                                   // hinge
  const g = new THREE.BoxGeometry(0.06, 0.34, 0.36).translate(0.03, 0.17 + 0.05, 0); put(g, M.ceramic);                                                                   // the box it hangs from
}

/** Thin shadow lines of the access hatches in a hull sole (gallery no. 32). */
export function floorHatch(K, X, sd, u0, u1, s0, s1, y) {
  seam(K, X, (u, s) => [sd * u, y + 0.0015, s], u0, u1, s0, s1, [0, 1, 0], 0.004);
}
