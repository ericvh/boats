// Hull skin, transom, fin keel with its bulb, and the spade rudder.

import * as THREE from 'three';
import { hb, sheer, keelLine, Do, SPEC } from './lines.js';

export const V = (t, y, s) => new THREE.Vector3(t, y, -s);
export const range = (a, b, step) => { const out = []; for (let x = a; x < b - 1e-9; x += step) out.push(+x.toFixed(4)); out.push(b); return out; };

/** A loft of the hull between two heights: lo(s) and hi(s), the same on both sides. */
function skin(K, mat, st, lo, hi, n) {
  const P = st.map((s) => {
    const a = Math.max(keelLine(s), lo(s)), b = Math.max(a, hi(s));
    const half = range(0, 1, 1 / n).map((f) => { const y = a + (b - a) * f; return [hb(s, y), y]; });
    return [...half.slice().reverse().map(([t, y]) => V(-t, y, s)), ...half.slice(1).map(([t, y]) => V(t, y, s))];
  });
  K.grid(P, mat, { flip: false });
}

/** A symmetrical foil hanging below the hull: chord c0 at y0 (leading edge at s0), c1 at y1 (leading edge at s1). */
export function foil(K, mat, { y0, y1, s0, c0, s1, c1, th = 0.1 }) {
  const xs = [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
  const half = (x) => 5 * th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);   // NACA 00xx
  const P = range(0, 1, 0.25).map((f) => {
    const y = y0 + (y1 - y0) * f, le = s0 + (s1 - s0) * f, c = c0 + (c1 - c0) * f;
    const top = xs.map((x) => V(half(x) * c, y, le - x * c)), bottom = xs.slice(1, -1).reverse().map((x) => V(-half(x) * c, y, le - x * c));
    return [...top, ...bottom, top[0]];
  });
  K.grid(P, mat, { face: [0, 0, 1] });
  const tip = P[P.length - 1];                                    // close the tip
  K.add(new THREE.ShapeGeometry(new THREE.Shape(tip.map((p) => new THREE.Vector2(p.x, p.z)))).rotateX(Math.PI / 2).translate(0, y1, 0), mat);
}

export function buildHull(K, M) {
  const st = [...range(0, 8.6, 0.2), ...range(8.7, SPEC.loa, 0.1)];
  // bottom paint, a black boot stripe, white topsides
  skin(K, M.antifoul, st, () => -9, () => 0.03, 9);
  skin(K, M.black, st, () => 0.03, () => 0.09, 1);
  skin(K, M.gel, st, () => 0.09, sheer, 8);

  // transom
  const ys = range(keelLine(0), sheer(0), 0.05), R = ys.map((y) => [hb(0, y) + 0.001, y]);
  K.sheet(0, [...R, ...R.slice().reverse().map(([t, y]) => [-t, y])], M.gel2);

  // toe rail along the deck edge
  const rs = range(0.05, SPEC.loa - 0.1, 0.2);
  for (const sd of [-1, 1]) K.band(rs.map((s) => [sd * (Do(s) - 0.03), sheer(s), s]), rs.map((s) => [sd * (Do(s) - 0.03), sheer(s) + 0.05, s]), M.teak, { face: [sd, 0, 0] });

  // fin keel and bulb, spade rudder (they do not move, so they need no K.as)
  foil(K, M.antifoul, { y0: -0.38, y1: -1.56, s0: 4.95, c0: 1.15, s1: 4.55, c1: 0.78, th: 0.11 });
  K.rbox(-0.17, 0.17, 3.45, 5.05, -1.8, -1.5, M.antifoul, 0.14);
  foil(K, M.antifoul, { y0: 0.05, y1: -1.45, s0: 1.07, c0: 0.36, s1: 1.0, c1: 0.24, th: 0.12 });
}
