// Monohull 26, sport hull: skin, transom, toe rail, swept fin keel, transom-hung rudder and tiller.

import * as THREE from 'three';
import { hb, sheer, keelLine, Do, SPEC, S } from './lines.js';

export const V = (t, y, s) => new THREE.Vector3(t, y, -s);
export const range = (a, b, step) => { const out = []; for (let x = a; x < b - 1e-9; x += step) out.push(+x.toFixed(4)); out.push(b); return out; };

/** A loft of the hull between two heights lo(s) and hi(s), both sides: in one piece where it runs under the keel, else a strip to either side. */
function skin(K, mat, st, lo, hi, n) {
  const P = st.map((s) => {
    const a = Math.max(keelLine(s), lo(s)), b = Math.max(a, hi(s));
    const half = range(0, 1, 1 / n).map((f) => { const y = a + (b - a) * f; return [hb(s, y), y]; });
    return [half.slice().reverse().map(([t, y]) => V(-t, y, s)), half.map(([t, y]) => V(t, y, s))];
  });
  if (st.every((s) => lo(s) <= keelLine(s))) K.grid(P.map(([port, stbd]) => [...port, ...stbd.slice(1)]), mat, { flip: false });
  else for (const i of [0, 1]) K.grid(P.map((r) => r[i]), mat, { flip: false });
}

/** Symmetrical NACA 00xx foil: chord c0 at y0 (leading edge s0) to c1 at y1 (leading edge s1). */
export function foil(K, mat, { y0, y1, s0, c0, s1, c1, th = 0.1, t = 0 }) {
  const xs = [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
  const half = (x) => 5 * th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) + 0.002;
  const rows = range(0, 1, 0.25).map((f) => {
    const y = y0 + (y1 - y0) * f, le = s0 + (s1 - s0) * f, c = c0 + (c1 - c0) * f;
    const top = xs.map((x) => V(t + half(x) * c, y, le - x * c)), bottom = xs.slice(1, -1).reverse().map((x) => V(t - half(x) * c, y, le - x * c));
    return [...top, ...bottom, top[0]];
  });
  K.grid(rows, mat, { face: [0, 0, 1] });
  const tip = rows[rows.length - 1];                                     // close the tip (it faces down)
  K.add(new THREE.ShapeGeometry(new THREE.Shape(tip.map((p) => new THREE.Vector2(p.x, p.z)))).rotateX(Math.PI / 2).translate(0, y1, 0), mat);
}

export function buildHull(K, M, C) {
  const st = [...range(0, 7.0, 0.2), ...range(7.1, SPEC.loa - 0.005, 0.1)];
  // bottom paint, boot stripe, white topsides with a coloured sheer stripe
  skin(K, M.antifoul, st, () => -9, () => 0.03, 9);
  skin(K, C.stripe, st, () => 0.03, () => 0.085, 1);
  skin(K, M.gel, st, () => 0.085, (s) => sheer(s) - 0.13, 6);
  skin(K, C.stripe, st, (s) => sheer(s) - 0.13, (s) => sheer(s) - 0.09, 1);
  skin(K, M.gel, st, (s) => sheer(s) - 0.09, sheer, 2);
  // close the stem
  K.rod([0, keelLine(SPEC.loa - 0.005), SPEC.loa - 0.005], [0, sheer(SPEC.loa), SPEC.loa], 0.018, M.gel);

  // transom: plumb, closed, with a slot for the rudder head
  const ys = range(keelLine(0), sheer(0), 0.04), R = ys.map((y) => [hb(0, y) + 0.001, y]);
  K.sheet(0, [...R, ...R.slice().reverse().map(([t, y]) => [-t, y])], M.gel2);
  for (const [y0, y1, mat] of [[keelLine(0), 0.03, M.antifoul], [0.03, 0.085, C.stripe]]) {
    const r = range(y0, y1, (y1 - y0) / 3).map((y) => [hb(0, y) + 0.003, y]);
    K.sheet(-0.002, [...r, ...r.slice().reverse().map(([t, y]) => [-t, y])], mat);
  }

  // low aluminium toe rail
  const rs = range(0.04, SPEC.loa - 0.15, 0.2);
  for (const sd of [-1, 1]) {
    K.band(rs.map((s) => [sd * (Do(s) - 0.02), sheer(s), s]), rs.map((s) => [sd * (Do(s) - 0.02), sheer(s) + 0.035, s]), M.alu, { face: [sd, 0, 0] });
    K.band(rs.map((s) => [sd * (Do(s) - 0.035), sheer(s) + 0.035, s]), rs.map((s) => [sd * (Do(s) - 0.02), sheer(s) + 0.035, s]), M.alu, { face: [0, 1, 0] });
  }

  // swept fin keel of cast lead (draft pub; outline est from photos)
  foil(K, M.antifoul, { y0: keelLine(4.7) + 0.02, y1: -SPEC.draft + 0.03, s0: 5.0, c0: 1.0, s1: 4.55, c1: 0.62, th: 0.1 });
  // its rounded tip
  K.rbox(-0.03, 0.03, 3.93, 4.55, -SPEC.draft, -SPEC.draft + 0.05, M.antifoul, 0.025);

  // transom-hung rudder and tiller: the simulator turns them about the pintles
  K.as('rudder', () => {
    const r = S.rudder;
    foil(K, M.antifoul, { y0: 0.02, y1: -1.12, s0: r, c0: 0.4, s1: r - 0.03, c1: 0.3, th: 0.11 });
    foil(K, M.gel, { y0: 0.8, y1: 0.02, s0: r, c0: 0.3, s1: r, c1: 0.4, th: 0.11 });
    for (const y of [0.15, 0.62]) { K.box(-0.03, 0.03, r - 0.02, r + 0.07, y - 0.02, y + 0.02, M.steel); K.rod([0, y - 0.05, r + 0.04], [0, y + 0.05, r + 0.04], 0.008, M.steel); }
    // rudder head, the laminated tiller in its stainless straps, and the extension on a universal joint
    K.box(-0.035, 0.035, r - 0.24, r + 0.02, 0.8, 0.9, M.alu);
    K.rod([0, 0.87, r - 0.05], [0, 0.93, 1.25], 0.022, C.tiller, { r2: 0.016, seg: 10 });
    for (const sd of [-1, 1]) K.box(sd * 0.019, sd * 0.025, r - 0.2, r + 0.16, 0.845, 0.912, M.steel);
    K.rod([0, 0.924, 1.21], [0, 0.935, 1.27], 0.019, M.black, { seg: 10 });            // end cap
    K.rod([0, 0.945, 1.12], [0, 0.965, 1.12], 0.012, M.black, { seg: 8 });            // universal joint
    K.rod([0, 0.965, 1.12], [0.2, 0.985, 0.6], 0.009, M.black, { seg: 8 });
    K.rod([0.142, 0.979, 0.75], [0.2, 0.985, 0.6], 0.014, C.trim, { seg: 8 });       // foam grip
  }, { at: [0, 0.5, S.rudder + 0.04] });
}
