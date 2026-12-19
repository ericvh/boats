// Hull and deck shape functions made from a boat's lines.js (the Monohull 48's or the 54's).

import * as THREE from 'three';
import { spline, clamp } from '../../kit.js';

export const V = (t, y, s) => new THREE.Vector3(t, y, -s);
export const range = (a, b, step) => { const o = []; for (let x = a; x < b - 1e-6; x += step) o.push(+x.toFixed(4)); o.push(b); return o; };
export const uniq = (arr) => [...new Set(arr.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
export const mix = (a, b, f) => a + (b - a) * f;

export function shape(L) {
  const Do = spline(L.DECK_HALF), sheer = spline(L.SHEER), keelLine = spline(L.KEEL_LINE), nS = spline(L.N_S), mS = spline(L.M_S);
  const trunkHalf = spline(L.TRUNK_HALF), { Y, S } = L;
  /** Half-breadth of the outer skin at height y (the same shape the physics floats). */
  const hb = (s, y) => {
    const k = keelLine(s), h = sheer(s), v = clamp((y - k) / Math.max(1e-3, h - k), 0, 1);
    return (Do(s) - 0.02) * Math.pow(1 - Math.pow(1 - v, nS(s)), 1 / mS(s));
  };
  /** Inside of the hull liner. */
  const lin = (s, y) => Math.max(0.004, hb(s, y) - 0.04);
  /** Deck height at (s, t), with camber. */
  const deckY = (s, t) => sheer(s) + 0.05 * (1 - Math.min(1, (t / Math.max(0.05, Do(s))) ** 2));
  /** Cabin top height at (s, t); the raked windscreen brings it down to the foredeck. */
  const [w0, w1] = S.windscreen;
  const roofAt = (s, t) => { const h = trunkHalf(s); return Y.roofCrown - (Y.roofCrown - Y.roofEdge) * Math.min(1, (t / h) ** 2); };
  const roofY = (s, t) => {
    if (s <= w0) return roofAt(s, t);
    const f = clamp((s - w0) / (w1 - w0), 0, 1), d = deckY(w1, t);
    return mix(roofAt(w0, t * trunkHalf(w0) / trunkHalf(s)), d + 0.02, f);
  };
  /** Deckhead (inside) under the roof. */
  const ROOF = 0.065;
  return { L, Y, S, Do, sheer, keelLine, hb, lin, deckY, trunkHalf, roofY, ROOF, spline, clamp };
}
