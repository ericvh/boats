// Melges 15 hull: skin, the open transom, rubbing strake, the daggerboard (it slides in its
// case in the simulator) and the kick-up rudder and tiller.

import * as THREE from 'three';
import { hb, sheer, keelLine, Do, SPEC, S, Y, tankIn } from './lines.js';

export const V = (t, y, s) => new THREE.Vector3(t, y, -s);
export const range = (a, b, step) => { const out = []; for (let x = a; x < b - 1e-9; x += step) out.push(+x.toFixed(4)); out.push(b); return out; };

/** A loft of the hull between two heights lo(s) and hi(s), both sides. */
function skin(K, mat, st, lo, hi, n) {
  const P = st.map((s) => {
    const a = Math.max(keelLine(s), lo(s)), b = Math.max(a, hi(s));
    const half = range(0, 1, 1 / n).map((f) => { const y = a + (b - a) * f; return [hb(s, y), y]; });
    return [...half.slice().reverse().map(([t, y]) => V(-t, y, s)), ...half.slice(1).map(([t, y]) => V(t, y, s))];
  });
  K.grid(P, mat, { flip: false });
}

/** Thin symmetrical foil (board or rudder blade): chord c0 at y0 (leading edge s0) to c1 at y1 (leading edge s1). */
export function foil(K, mat, { y0, y1, s0, c0, s1, c1, th = 0.08 }) {
  const xs = [0, 0.03, 0.1, 0.2, 0.35, 0.5, 0.7, 0.85, 1];
  const half = (x) => 5 * th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) + 0.0015;
  const rows = range(0, 1, 0.5).map((f) => {
    const y = y0 + (y1 - y0) * f, le = s0 + (s1 - s0) * f, c = c0 + (c1 - c0) * f;
    const top = xs.map((x) => V(half(x) * c, y, le - x * c)), bottom = xs.slice(1, -1).reverse().map((x) => V(-half(x) * c, y, le - x * c));
    return [...top, ...bottom, top[0]];
  });
  K.grid(rows, mat, { face: [0, 0, 1] });
  for (const [row, y] of [[rows[0], y0], [rows[rows.length - 1], y1]]) {   // end caps (the foil material is two-sided)
    K.add(new THREE.ShapeGeometry(new THREE.Shape(row.map((p) => new THREE.Vector2(p.x, p.z)))).rotateX(Math.PI / 2).translate(0, y, 0), mat);
  }
}

export function buildHull(K, M, C) {
  const st = [...range(0, 4.2, 0.12), ...range(4.25, SPEC.loa - 0.004, 0.05)];
  // bottom, a waterline stripe, the topsides in the class's white, and a dark sheer band
  skin(K, C.bottom, st, () => -9, () => 0.02, 9);
  skin(K, C.accent, st, () => 0.02, () => 0.05, 1);
  skin(K, M.gel, st, () => 0.05, (s) => sheer(s) - 0.05, 5);
  skin(K, C.accent, st, (s) => sheer(s) - 0.05, sheer, 1);
  K.rod([0, keelLine(SPEC.loa - 0.004), SPEC.loa - 0.004], [0, sheer(SPEC.loa), SPEC.loa], 0.012, M.gel);

  // open transom: the hull bottom closed up to the cockpit floor, and the ends of the side tanks
  const ys = range(keelLine(0), Y.floor, (Y.floor - keelLine(0)) / 4), R = ys.map((y) => [hb(0, y) + 0.001, y]);
  K.sheet(0, [...R, ...R.slice().reverse().map(([t, y]) => [-t, y])], M.gel2);
  for (const sd of [-1, 1]) {
    const ti = tankIn(0), side = range(Y.floor, sheer(0), 0.05).map((y) => [sd * (hb(0, y) + 0.001), y]);
    K.sheet(0, [[sd * ti, Y.floor], ...side, [sd * ti, sheer(0)]], M.gel2);
  }
  // black rubbing strake along the deck edge
  const rs = range(0.02, SPEC.loa - 0.05, 0.15);
  for (const sd of [-1, 1]) K.band(rs.map((s) => [sd * (Do(s) + 0.006), sheer(s) - 0.035, s]), rs.map((s) => [sd * (Do(s) + 0.006), sheer(s) + 0.005, s]), M.black, { face: [sd, 0, 0] });

  // daggerboard, shown right down; the simulator slides it up and down its case
  const top = 0.62;
  K.as('board0', () => {
    foil(K, C.foil, { y0: top - 0.04, y1: -SPEC.draft, s0: S.board + 0.15, c0: 0.3, s1: S.board + 0.15, c1: 0.27, th: 0.075 });
    K.rbox(-0.025, 0.025, S.board - 0.16, S.board + 0.16, top - 0.06, top, C.foil, 0.02);       // handle
    K.rod([-0.03, top - 0.02, S.board - 0.07], [0.03, top - 0.02, S.board - 0.07], 0.012, M.black);
  }, { at: [0, Y.tank, S.board], top, tip: -SPEC.draft });

  // kick-up rudder: stock on two pintles, blade down, tiller and extension
  K.as('rudder', () => {
    const r = S.rudder;
    foil(K, C.foil, { y0: 0.12, y1: -0.72, s0: r - 0.04, c0: 0.25, s1: r - 0.08, c1: 0.2, th: 0.09 });
    K.box(-0.022, 0.022, r - 0.14, r + 0.03, 0.08, 0.44, M.black);                       // aluminium stock with its cheeks
    for (const y of [0.12, 0.34]) K.rod([0, y - 0.04, r + 0.02], [0, y + 0.04, r + 0.02], 0.008, M.steel);
    K.rod([0, 0.4, r - 0.12], [0, 0.52, 0.95], 0.017, M.alu, { r2: 0.013, seg: 10 });
    K.rod([0, 0.52, 0.95], [0.22, 0.4, 0.4], 0.008, M.black);                        // extension, lying aft
  }, { at: [0, 0.3, S.rudder + 0.02] });
}
