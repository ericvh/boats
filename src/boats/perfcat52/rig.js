// Mast, boom, standing rigging and the stowed sails. This version is listed with a 20 m mast tube; the rake and
// the boom come from the deck plan and the broadside photograph, spreaders and wire positions from photographs.

import * as THREE from 'three';
import { range, strut, turned, trace, ball } from './util.js';
import { Do, sheer, Y } from './lines.js';
import { bank, rope, sheave } from './gear.js';

const FT = [0, Y.mast, 9.3], HD = [0, 21.98, 7.85];      // mast foot and head (it rakes aft)
const on = (f) => FT.map((v, i) => v + (HD[i] - v) * f);

/** Spar of oval section between two points; a = half-chord fore and aft, b = half-width. */
function oval(K, p, q, a, b, mat, taper = 1) {
  const P = [0, 0.75, 1].map((f) => range(0, 1, 1 / 14).map((g) => {
    const x = 2 * Math.PI * g, k = f > 0.75 ? taper : 1;
    return new THREE.Vector3(p[0] + (q[0] - p[0]) * f + b * k * Math.sin(x), p[1] + (q[1] - p[1]) * f, -(p[2] + (q[2] - p[2]) * f + a * k * Math.cos(x)));
  }));
  K.grid(P, mat, { flip: true });
}

export function buildRig(K, M) {
  oval(K, on(-0.005), HD, 0.15, 0.085, M.spar, 0.75);
  masthead(K, M);
  // gooseneck, and the row of sheaves and exits on either side of the mast above the pit
  for (const y of [3.7, 3.9]) K.rbox(-0.05, 0.05, 8.95, 9.14, y - 0.015, y + 0.015, M.black, 0.01);
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const y = 3.16 + 0.13 * k, s = 9.3 - 0.0726 * (y - 2.02); turned(K, [sd * 0.082, y, s + 0.04 - 0.02 * k], [sd, 0, 0], [[0.036, 0], [0.036, 0.008], [0.026, 0.014], [0.03, 0.03], [0, 0.032]], M.black, 10); }
  trace(K, [0, 0.5, 1].map((f) => { const p = on(f); return [0, p[1], p[2] - 0.15 * (f > 0.75 ? 0.9 : 1)]; }), 0.028, M.ink.dark, [0, 0.07, -1], { lift: 0.004 });      // sail track

  // wide flat boom with the mainsail stowed in its bag
  const g = [0, 3.8, 9.12], e = [0, 3.91, 2.2];
  K.as('boom', () => { K.rbox(-0.2, 0.2, 2.2, 2.45, 3.78, 4.03, M.spar, 0.03); });
  const sec = [[-0.16, -0.14], [-0.32, 0.1], [-0.2, 0.38], [0, 0.5], [0.2, 0.38], [0.32, 0.1], [0.16, -0.14], [-0.16, -0.14]];
  const ss = [2.4, 2.9, 4.5, 6.5, 8.2, 8.95], at0 = (s) => e[1] + (g[1] - e[1]) * ((s - e[2]) / (g[2] - e[2]));
  K.as('mainStow', () => { K.grid(ss.map((s, i) => sec.map(([t, y]) => {
    const f = (s - e[2]) / (g[2] - e[2]), w = [0.75, 1, 1, 0.95, 0.75, 0.45][i], h = [0.7, 0.85, 0.95, 1.05, 1.15, 1.2][i];
    return new THREE.Vector3(t * w, e[1] + (g[1] - e[1]) * f + (y > 0 ? y * h : y), -s);
  })), M.sailbag, {}); });
  K.as('boom', () => {
    strut(K, g, e, [0.085, 0.1], [0.12, 0.11], M.spar, { p: 3.4, n: 16 });
    for (const t of [-0.12, 0, 0.12]) turned(K, [t - 0.015, e[1] - 0.02, 2.215], [1, 0, 0], [[0, 0], [0.05, 0], [0.04, 0.015], [0.05, 0.03], [0, 0.03]], M.black, 12);      // reef and outhaul sheaves
    for (const t of [-0.05, 0.05]) turned(K, [t, at0(2.42) - 0.2, 2.42], [1, 0, 0], [[0, 0], [0.04, 0], [0.032, 0.012], [0.04, 0.024], [0, 0.024]], M.black, 12);
    K.rod([0, at0(2.42) - 0.1, 2.42], [0, at0(2.42) - 0.24, 2.42], 0.012, M.steel, { seg: 6 });
  });
  K.as('boom', () => { K.rod([0, 2.75, 9.16], [0, 3.28, 8.42], 0.036, M.spar); K.rod([0, 3.26, 8.45], [0, 3.71, 7.82], 0.022, M.steel); });              // rigid vang
  K.rbox(-0.045, 0.045, 9.08, 9.2, 2.68, 2.84, M.black, 0.012);
  // the cover: a zip along the top, sewn seams, webbing that ties it to the boom
  K.as('mainStow', () => {
    const top = (s) => { let i = 0; while (i < ss.length - 2 && s > ss[i + 1]) i++; const f = (s - ss[i]) / (ss[i + 1] - ss[i]), h = [0.7, 0.85, 0.95, 1.05, 1.15, 1.2]; return at0(s) + 0.5 * (h[i] + (h[i + 1] - h[i]) * f); };
    trace(K, ss.map((s) => [0, top(s), s]), 0.03, M.ink.rubber, [0, 1, 0], { lift: 0.006 });
    for (const sd of [-1, 1]) {
      const W = [0.75, 1, 1, 0.95, 0.75, 0.45]; trace(K, ss.map((s, i) => [sd * 0.322 * W[i], at0(s) + 0.1 * [0.7, 0.85, 0.95, 1.05, 1.15, 1.2][i], s]), 0.02, M.ink.dark, [sd, 0.1, 0], { lift: 0.006 });
      for (const s of [3.6, 5.6, 7.4]) K.rod([sd * 0.15, at0(s) - 0.145, s], [0, at0(s) - 0.15, s], 0.012, M.cloth.cord, { seg: 4 });
    }
  });
  for (const sd of [-1, 1]) {
    K.as('mainStow', () => { for (const s of [3.2, 5, 7]) K.rod([sd * 0.28, 4.15, s], on(0.6), 0.003, M.cloth.grey, { seg: 4, open: true }); });   // lazy jacks
    // two pairs of swept spreaders, cap shroud, lower
    const tip = (f, w, sw) => { const p = on(f); return [sd * w, p[1] + 0.12, p[2] - sw]; };
    const a = tip(0.36, 1.25, 0.55), b = tip(0.67, 0.95, 0.42), cp = [sd * (Do(7.5) - 0.14), sheer(7.5), 7.5], hd = on(0.9);
    K.rod(on(0.36), a, 0.045, M.spar, { r2: 0.025 }); K.rod(on(0.67), b, 0.04, M.spar, { r2: 0.022 });
    K.pipe([cp, a, b, hd], 0.0065, M.black, { seg: 6 });
    const lo = [cp[0] - sd * 0.05, cp[1], cp[2] + 0.12], lh = on(0.35);
    K.rod(lo, lh, 0.006, M.black, { seg: 6 });
    K.rod(a, on(0.66), 0.005, M.black, { seg: 6 });
    for (const [p, q] of [[cp, a], [lo, lh]]) {       // turnbuckles in their covers
      const l = Math.hypot(...q.map((v, i) => v - p[i])), x = (d) => p.map((v, i) => v + ((q[i] - v) * d) / l);
      K.rod(x(0.12), x(0.34), 0.016, M.steel, { seg: 8 }); K.rod(x(0.34), x(0.42), 0.01, M.steel, { seg: 6 }); K.rod(x(0.02), x(0.13), 0.011, M.steel, { seg: 6 });
    }
    turned(K, [a[0], a[1] - 0.02, a[2]], [0, 1, 0], [[0.02, 0], [0.034, 0.012], [0.034, 0.03], [0.02, 0.042]], M.black, 8);
  }
  // furled headsails: staysail ahead of its track, overlapping solent on the crossbeam, gennaker stay to the sprit
  const furl = (p, q, r, name, yd) => {               // the stay carries on below the tack p of the working sail to a fitting at height yd
    const at = (f) => p.map((v, i) => v + (q[i] - v) * f), L = Math.hypot(...q.map((v, i) => v - p[i])), w = q.map((v, i) => (v - p[i]) / L), from = (c, a) => c.map((v, i) => v + w[i] * a);
    const deck = from(p, (yd - p[1]) / w[1]), d = from(deck, p[1] - yd > 0.3 ? 0.26 : 0.1);
    K.rod(deck, q, 0.007, M.black, { seg: 6 });
    // flat furling drum: two broad flanges with the line wound between them
    turned(K, d, w, [[0.03, 0], [0.135, 0.004], [0.145, 0.016], [0.145, 0.026], [0.1, 0.032], [0.1, 0.056], [0.145, 0.062], [0.145, 0.078], [0.13, 0.086], [0.06, 0.07], [0.034, 0.16], [0.026, 0.22], [0, 0.22]], M.black, 16);
    turned(K, from(d, 0.034), w, [[0.116, 0], [0.12, 0.011], [0.116, 0.022]], M.cloth.lime, 14);
    K.rod(deck, d, 0.018, M.steel, { seg: 8 });
    K.as(name, () => { K.rod(from(d, 0.2), at(0.08), r * 0.8, M.sailbag, { seg: 10 }); K.rod(at(0.08), at(0.5), r * 0.85, M.sailbag, { seg: 10, r2: r }); K.rod(at(0.5), at(0.93), r, M.sailbag, { seg: 10, r2: r * 0.4 }); });
    turned(K, at(0.955), w, [[0.02, 0], [0.034, 0.02], [0.034, 0.1], [0.015, 0.14]], M.black, 8);
  };
  furl([0, 1.96, 12.9], on(0.72), 0.06, 'staysail', 1.92);
  furl([0, 2.98, 14.82], on(0.9), 0.075, 'jibStow_solent', 1.96);
  // gennaker stay to the end of the sprit, with its own smaller furler
  K.rod([0, 1.96, 16.95], on(0.985), 0.0055, M.black, { seg: 6 });
  turned(K, [0, 2.02, 16.945], [0, 1, 0], [[0.02, 0], [0.085, 0.004], [0.09, 0.012], [0.066, 0.018], [0.066, 0.034], [0.09, 0.04], [0.085, 0.05], [0.028, 0.056], [0.02, 0.12], [0, 0.12]], M.black, 14);
  // mainsheet to the car on the hardtop
  K.as('mainStow', () => { for (const t of [-0.045, -0.015, 0.02, 0.05]) K.rod([t, at0(2.42) - 0.2, 2.42], [t * 1.3, 3.02, 2.5], 0.005, M.cloth.grey, { seg: 5, open: true }); });
}

/** Masthead: crane, aerial up to the air draft of 23.31 m, wind wand, light. */
function masthead(K, M) {
  const [, y, s] = HD;
  K.box(-0.05, 0.05, 7.4, 8.2, y - 0.03, y + 0.02, M.spar);
  K.rod([0, y, s], [0, 23.31, 7.8], 0.008, M.black);
  K.rod([0.03, y, 7.45], [0.03, y + 0.62, 7.1], 0.006, M.black, { seg: 5 });
  K.box(0.026, 0.034, 6.94, 7.22, y + 0.64, y + 0.655, M.ink.red); for (let k = 0; k < 3; k++) ball(K, [0.03 + 0.05 * Math.cos(k * 2.09), y + 0.7, 7.1 + 0.05 * Math.sin(k * 2.09)], 0.014, M.black);
  K.rod([-0.03, y + 0.02, 8.05], [-0.03, y + 0.14, 8.05], 0.03, M.ink.white, { seg: 8 });
}
