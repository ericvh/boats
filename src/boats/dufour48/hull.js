// Hull skin and stripes, hull windows, transom with the bathing platform, toe rail, keel and rudder.

import * as THREE from 'three';
import { V, range, uniq } from './shape.js';
import { tube } from '../aura51/fittings.js';
import { rb } from './parts.js';

/** A symmetrical foil hanging under the hull: chord c0 at y0 (leading edge s0) to chord c1 at y1 (leading edge s1). */
export function foil(K, mat, { y0, y1, s0, c0, s1, c1, th = 0.1 }) {
  const xs = [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
  const half = (x) => 5 * th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
  const P = range(0, 1, 0.25).map((f) => {
    const y = y0 + (y1 - y0) * f, le = s0 + (s1 - s0) * f, c = c0 + (c1 - c0) * f;
    const top = xs.map((x) => V(half(x) * c, y, le - x * c)), bottom = xs.slice(1, -1).reverse().map((x) => V(-half(x) * c, y, le - x * c));
    return [...top, ...bottom, top[0]];
  });
  K.grid(P, mat, { face: [0, 0, 1] });
  const tip = P[P.length - 1];
  K.add(new THREE.ShapeGeometry(new THREE.Shape(tip.map((p) => new THREE.Vector2(p.x, p.z)))).rotateX(Math.PI / 2).translate(0, y1, 0), mat);
}

export function buildHull(K, M, C, H) {
  const { L, S, Y, hb, sheer, keelLine, Do } = H, end = L.SPEC.hull;
  const st = uniq([...range(0, end - 1.2, 0.25), ...range(end - 1.2, end - 0.002, 0.08)]);

  // skin in bands: antifouling, a grey boot stripe, white topsides, the grey cove stripe under the deck edge
  const skin = (mat, lo, hi, n) => K.grid(st.map((s) => {
    const a = Math.max(keelLine(s), lo(s)), b = Math.max(a, hi(s));
    const half = range(0, 1, 1 / n).map((f) => { const y = a + (b - a) * f; return [hb(s, y), y]; });
    return [...half.slice().reverse().map(([t, y]) => V(-t, y, s)), ...half.slice(1).map(([t, y]) => V(t, y, s))];
  }), mat, { flip: false });
  skin(M.antifoul, () => -9, () => 0.05, 12);
  skin(C.stripe, () => 0.05, () => 0.11, 1);
  skin(M.gel, () => 0.11, (s) => sheer(s) - 0.2, 10);
  skin(C.stripe, (s) => sheer(s) - 0.2, (s) => sheer(s) - 0.12, 1);
  skin(M.gel, (s) => sheer(s) - 0.12, sheer, 2);
  // close the stem
  const last = st[st.length - 1], ys = range(keelLine(last), sheer(last), 0.1);
  K.band(ys.map((y) => [-hb(last, y), y, last]), ys.map((y) => [hb(last, y), y, last]), M.gel, { face: [0, 0, -1] });

  // hull windows: long dark panes with raked ends, each in a dark recess (the real ones sit in a stepped surround)
  const rake = 0.5;
  const pane = (s0, s1, y0, y1, sd, off, mat, face) => {
    const ss = range(0, 1, 0.1), yy = [y0, (y0 + y1) / 2, y1];
    K.grid(ss.map((f) => yy.map((y) => { const s = s0 + (s1 - s0) * f + (y - y0) * rake * (f - 0.5) * 2; return V(sd * (hb(s, y) + off), y, s); })), mat, { face: [sd * face, 0, 0] });
  };
  for (const sd of [-1, 1]) for (const [s0, s1, y0, y1] of L.HULL_WINDOWS) {
    pane(s0 - 0.05, s1 + 0.05, y0 - 0.035, y1 + 0.035, sd, 0.003, C.stripe, 1);
    pane(s0, s1, y0, y1, sd, 0.006, M.darkGlass, 1);
    pane(s0, s1, y0, y1, sd, -0.043, M.darkGlass, -1);
  }

  // the chine: a crease along the topsides aft, standing a few centimetres proud, fading out forward
  const cEnd = end * 0.68, cs = range(0, cEnd, 0.2);
  const ch = (s) => { const f = s / cEnd, w = 0.032 * (1 - Math.max(0, (f - 0.45) / 0.55) ** 1.5), yc = 0.3 + 0.2 * f; return { yc, w, a: hb(s, yc), c: hb(s, yc - 0.1) }; };
  for (const sd of [-1, 1]) {
    K.band(cs.map((s) => { const q = ch(s); return [sd * (q.a - 0.002), q.yc, s]; }), cs.map((s) => { const q = ch(s); return [sd * (q.a + q.w), q.yc - 0.012, s]; }), M.gel, { face: [sd, 1, 0] });
    K.band(cs.map((s) => { const q = ch(s); return [sd * (q.a + q.w), q.yc - 0.012, s]; }), cs.map((s) => { const q = ch(s); return [sd * (q.c - 0.002), q.yc - 0.1, s]; }), M.gel, { face: [sd, -0.4, 0] });
    const q = ch(0.001);
    K.sheet(0.001, [[sd * (q.a - 0.01), q.yc], [sd * (q.a + q.w), q.yc - 0.012], [sd * (q.c - 0.01), q.yc - 0.1]], M.gel2);
  }

  // toe rail (aluminium) along the deck edge
  const rs = range(0.05, end - 0.15, 0.25);
  for (const sd of [-1, 1]) {
    K.band(rs.map((s) => [sd * (Do(s) - 0.035), sheer(s), s]), rs.map((s) => [sd * (Do(s) - 0.035), sheer(s) + 0.045, s]), M.alu, { face: [sd, 0, 0] });
    K.band(rs.map((s) => [sd * (Do(s) - 0.05), sheer(s) + 0.045, s]), rs.map((s) => [sd * (Do(s) - 0.035), sheer(s) + 0.045, s]), M.alu, { face: [0, 1, 0] });
  }

  // transom: solid up to the platform hinge, and either side of the walk-through between the helm seats
  const yb = Math.max(0.02, keelLine(0)), tr = range(yb, sheer(0), 0.05).map((y) => [hb(0, y) + 0.002, y]);
  const g = L.COCKPIT.helmGap, low = tr.filter(([, y]) => y <= Y.cockpit);
  K.sheet(0, [...low.map(([t, y]) => [-t, y]).reverse(), ...low], M.gel2);   // full width up to the cockpit sole
  const hi = tr.filter(([, y]) => y >= Y.cockpit);
  for (const sd of [-1, 1]) K.sheet(0, [[sd * g, Y.cockpit], ...hi.map(([t, y]) => [sd * t, y]), [sd * g, sheer(0)]], M.gel2);
  // the platform, folded down, its teak top and the step up into the cockpit
  const pw = hb(0, Y.platform) - 0.05;
  K.box(-pw, pw, S.platform, -0.002, Y.platform - 0.07, Y.platform - 0.012, M.gel);
  K.box(-pw + 0.03, pw - 0.03, S.platform + 0.03, -0.01, Y.platform - 0.012, Y.platform, M.teak, { walk: true });
  K.box(-g + 0.05, g - 0.05, -0.35, -0.03, Y.platform + 0.2, Y.platform + 0.23, M.teak, { walk: true });   // a step
  K.box(-g + 0.08, g - 0.08, -0.33, -0.05, Y.platform, Y.platform + 0.2, M.gel2);
  for (const sd of [-1, 1]) K.rod([sd * (pw - 0.1), Y.platform, S.platform + 0.05], [sd * 0.6, Y.cockpit + 0.15, 0.0], 0.008, M.steel);   // hinge stays

  // swimming ladder let down from the platform's after edge, grab handles and a shower either side of the step, stern light
  const lt = pw * 0.45, ls = S.platform + 0.06;
  for (const d of [-0.17, 0.17]) tube(K, [[lt + d, Y.platform - 0.01, ls + 0.12], [lt + d, Y.platform + 0.02, ls], [lt + d, Y.platform - 0.12, ls - 0.04], [lt + d, -0.85, ls - 0.04]], 0.012, M.steel, { bend: 0.05, seg: 6 });
  for (let i = 0; i < 4; i++) { const y = Y.platform - 0.32 - i * 0.28; rb(K, lt - 0.18, lt + 0.18, ls - 0.08, ls, y - 0.02, y + 0.01, M.steel, 0.008); }
  for (const sd of [-1, 1]) {
    tube(K, [[sd * (g + 0.02), Y.platform + 0.32, -0.002], [sd * (g + 0.02), Y.platform + 0.32, -0.06], [sd * (g + 0.02), Y.cockpit + 0.3, -0.06], [sd * (g + 0.02), Y.cockpit + 0.3, -0.002]], 0.012, M.steel, { bend: 0.04, seg: 6 });
    rb(K, sd * (g + 0.12), sd * (g + 0.26), -0.025, -0.001, Y.platform + 0.28, Y.platform + 0.4, M.black, 0.008);   // shower box
  }
  rb(K, g + 0.36, g + 0.46, -0.03, -0.001, Y.cockpit + 0.2, Y.cockpit + 0.26, M.ceramic, 0.01);   // stern light, beside the walk-through

  // fin keel with an iron bulb, and the spade rudder
  const R = L.KEEL;
  foil(K, M.antifoul, { y0: keelLine(R.s0) + 0.06, y1: -R.draft + 0.3, s0: R.s0, c0: R.root, s1: R.s1, c1: R.tip, th: 0.11 });
  const bs = R.s1 - R.tip / 2;
  K.add(new THREE.CapsuleGeometry(0.2, R.bulb, 6, 14).rotateX(Math.PI / 2).scale(1, 0.75, 1).translate(0, -R.draft + 0.15, -(bs - 0.2)), M.antifoul);
  const U = L.RUDDER;
  foil(K, M.antifoul, { y0: keelLine(U.s0) + 0.05, y1: -U.draft, s0: U.s0, c0: U.root, s1: U.s0 - 0.12, c1: U.tip, th: 0.12 });
}
