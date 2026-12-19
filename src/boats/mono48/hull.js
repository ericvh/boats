// Hull skin and stripes, hull windows, transom with the bathing platform, toe rail, keel and rudder.

import * as THREE from 'three';
import { V, range, uniq } from './shape.js';
import { Kit } from '../../kit.js';
import { tube } from '../cruisingcat51/fittings.js';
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
  // Only the band that reaches the keel joins port to starboard: the others are drawn a side at a time, or the grid
  // would span the beam between the two lower edges (a sheet across the boat at that height, seen from inside).
  const skin = (mat, lo, hi, n) => {
    const halfAt = (s) => { const a = Math.max(keelLine(s), lo(s)), b = Math.max(a, hi(s)); return range(0, 1, 1 / n).map((f) => { const y = a + (b - a) * f; return [hb(s, y), y]; }); };
    if (lo(st[0]) < -5) return K.grid(st.map((s) => { const half = halfAt(s); return [...half.slice().reverse().map(([t, y]) => V(-t, y, s)), ...half.slice(1).map(([t, y]) => V(t, y, s))]; }), mat, { flip: false });
    K.grid(st.map((s) => halfAt(s).slice().reverse().map(([t, y]) => V(-t, y, s))), mat, { flip: false });
    K.grid(st.map((s) => halfAt(s).map(([t, y]) => V(t, y, s))), mat, { flip: false });
  };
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
    pane(s0, s1, y0, y1, sd, -0.043, C.day, -1);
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

  // transom: solid full width up to the top stern step; above it, the lounge block's after face in the middle and the
  // quarters outboard, open between them at the two walk-throughs (the builder's photos from astern)
  const yb = Math.max(0.02, keelLine(0)), tr = range(yb, sheer(0), 0.05).map((y) => [hb(0, y) + 0.002, y]);
  const [gi, go] = L.COCKPIT.walk, d = (Y.cockpit - Y.platform) / 3, yst = Y.cockpit - d;
  const low = tr.filter(([, y]) => y < yst);
  K.sheet(0, [...low.map(([t, y]) => [-t, y]).reverse(), ...low, [hb(0, yst), yst], [-hb(0, yst), yst]], M.gel2);
  const G = L.COCKPIT.galley;
  if (G) {
    // the 48's block holds the galley: on its after face a locker door to port and an open liferaft recess to
    // starboard (Yachting Monthly's photo from astern)
    const [r0, r1] = G.raft, ya = yst + 0.05, yz = yst + 0.47, rd = 0.42;
    K.sheet(0, [[-gi, yst], [gi, yst], [gi, ya], [-gi, ya]], M.gel2);
    K.sheet(0, [[-gi, yz], [gi, yz], [gi, sheer(0)], [-gi, sheer(0)]], M.gel2);
    K.sheet(0, [[-gi, ya], [r0, ya], [r0, yz], [-gi, yz]], M.gel2);
    K.sheet(0, [[r1, ya], [gi, ya], [gi, yz], [r1, yz]], M.gel2);
    K.quad([[r0, ya, rd], [r1, ya, rd], [r1, yz, rd], [r0, yz, rd]], M.gel2, { face: [0, 0, 1] });   // back
    K.quad([[r0, ya, 0], [r1, ya, 0], [r1, ya, rd], [r0, ya, rd]], M.gel2, { face: [0, 1, 0] });     // floor
    K.quad([[r0, yz, 0], [r1, yz, 0], [r1, yz, rd], [r0, yz, rd]], M.gel2, { face: [0, -1, 0] });    // roof
    K.quad([[r0, ya, 0], [r0, ya, rd], [r0, yz, rd], [r0, yz, 0]], M.gel2, { face: [1, 0, 0] });
    K.quad([[r1, ya, 0], [r1, ya, rd], [r1, yz, rd], [r1, yz, 0]], M.gel2, { face: [-1, 0, 0] });
    rb(K, r0 + 0.06, r1 - 0.06, 0.05, 0.36, ya, ya + 0.26, C.navRed, 0.05);                       // liferaft valise
    const [d0, d1] = G.door;
    rb(K, d0, d1, -0.012, 0.0, ya + 0.02, yz - 0.02, M.gel, 0.01);                                 // locker door
    rb(K, d1 - 0.07, d1 - 0.04, -0.03, -0.012, (ya + yz) / 2 - 0.05, (ya + yz) / 2 + 0.05, M.steel, 0.005);   // its latch
  } else K.sheet(0, [[-gi, yst], [gi, yst], [gi, sheer(0)], [-gi, sheer(0)]], M.gel2);
  const hi = tr.filter(([, y]) => y > yst);
  for (const sd of [-1, 1]) K.sheet(0, [[sd * go, yst], [sd * hb(0, yst), yst], ...hi.map(([t, y]) => [sd * t, y]), [sd * go, sheer(0)]], M.gel2);
  // In the walkthrough the platform is down, with its steps and ladder; under sail (Kit.split) it is folded up and
  // closes the stern, its underside outermost, the ladder stowed inside it.
  if (Kit.split) {
    const yt = Math.min(sheer(0) + 0.01, Y.platform - S.platform), y0 = Y.platform - 0.05, so = -0.085;
    const side = range(y0, yt, 0.05).map((y) => [hb(0, Math.min(y, sheer(0))) - 0.012, y]), outline = [...side, ...side.slice().reverse().map(([t, y]) => [-t, y])];
    K.sheet(so, outline, M.gel2); K.sheet(-0.07, outline, M.teak);
    for (const sd of [-1, 1]) K.band(side.map(([t, y]) => [sd * t, y, so]), side.map(([t, y]) => [sd * t, y, -0.002]), M.gel2, { face: [sd, 0, 0] });
    const w = side[side.length - 1][0], v = side[0][0];
    K.quad([[-w, yt, so], [w, yt, so], [w, yt, -0.07], [-w, yt, -0.07]], M.gel2, { face: [0, 1, 0] });
    K.quad([[-v, y0, so], [v, y0, so], [v, y0, -0.002], [-v, y0, -0.002]], M.gel2, { face: [0, -1, 0] });
  } else {
  // the platform, folded down, its teak top, and the lower step up into each walk-through
  const pw = hb(0, Y.platform) - 0.05;
  K.box(-pw, pw, S.platform, -0.002, Y.platform - 0.07, Y.platform - 0.012, M.gel);
  K.box(-pw + 0.03, pw - 0.03, S.platform + 0.03, -0.01, Y.platform - 0.012, Y.platform, M.teak, { walk: true });
  for (const sd of [-1, 1]) {
    K.box(sd * (gi + 0.02), sd * (go - 0.02), -0.3, -0.002, Y.platform + d - 0.03, Y.platform + d, M.teak, { walk: true });
    K.box(sd * (gi + 0.04), sd * (go - 0.04), -0.28, -0.004, Y.platform, Y.platform + d - 0.03, M.gel2);
    K.rod([sd * (pw - 0.1), Y.platform, S.platform + 0.05], [sd * (go + 0.12), Y.cockpit + 0.15, 0.0], 0.008, M.steel);   // hinge stays
  }

  // swimming ladder let down from the platform's after edge, grab handles either side of each walk-through, a shower
  // and the stern light on the lounge block's after face
  const lt = L.LADDER ? pw - L.LADDER.edge : pw * 0.45, ls = S.platform + 0.06;
  for (const d2 of [-0.17, 0.17]) tube(K, [[lt + d2, Y.platform - 0.01, ls + 0.12], [lt + d2, Y.platform + 0.02, ls], [lt + d2, Y.platform - 0.12, ls - 0.04], [lt + d2, -0.85, ls - 0.04]], 0.012, M.steel, { bend: 0.05, seg: 6 });
  for (let i = 0; i < 4; i++) { const y = Y.platform - 0.32 - i * 0.28; rb(K, lt - 0.18, lt + 0.18, ls - 0.08, ls, y - 0.02, y + 0.01, M.steel, 0.008); }
  }
  for (const sd of [-1, 1]) for (const t of [gi - 0.05, go + 0.05]) {
    tube(K, [[sd * t, yst + 0.1, -0.002], [sd * t, yst + 0.1, -0.06], [sd * t, Y.cockpit + 0.35, -0.06], [sd * t, Y.cockpit + 0.35, -0.002]], 0.012, M.steel, { bend: 0.04, seg: 6 });
  }
  const shw = G ? G.shower : -0.47;
  rb(K, shw, shw + 0.14, -0.025, -0.001, Y.cockpit + (G ? 0.33 : 0.05), Y.cockpit + (G ? 0.45 : 0.17), M.black, 0.008);   // shower box
  rb(K, -0.05, 0.05, -0.03, -0.001, Y.cockpit + 0.25, Y.cockpit + 0.31, M.ceramic, 0.01);   // stern light

  // fin keel with an iron bulb, and the spade rudder
  const R = L.KEEL;
  foil(K, M.antifoul, { y0: keelLine(R.s0) + 0.06, y1: -R.draft + 0.3, s0: R.s0, c0: R.root, s1: R.s1, c1: R.tip, th: 0.11 });
  const bs = R.s1 - R.tip / 2;
  K.add(new THREE.CapsuleGeometry(0.2, R.bulb, 6, 14).rotateX(Math.PI / 2).scale(1, 0.75, 1).translate(0, -R.draft + 0.15, -(bs - 0.2)), M.antifoul);
  const U = L.RUDDER;
  foil(K, M.antifoul, { y0: keelLine(U.s0) + 0.05, y1: -U.draft, s0: U.s0, c0: U.root, s1: U.s0 - 0.12, c1: U.tip, th: 0.12 });
}
