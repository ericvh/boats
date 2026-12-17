// Mast, boom, standing rigging and the stowed sails. The OCF is listed with a 20 m mast tube; the rake and
// the boom come from the deck plan and the broadside photograph, spreaders and wire positions from photographs.

import * as THREE from 'three';
import { range } from './util.js';
import { Do, sheer, Y } from './lines.js';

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
  oval(K, FT, HD, 0.15, 0.085, M.spar, 0.75);
  K.rod([0, 1.93, 9.3], [0, 2.03, 9.3], 0.2, M.spar, { seg: 18 });
  K.rod(HD, [0, 23.31, 7.8], 0.008, M.black);                         // aerial: air draft 23.31 m
  K.box(-0.05, 0.05, 7.4, 8.2, 21.95, 22.0, M.spar);

  // wide flat boom with the mainsail stowed in its bag
  const g = [0, 3.8, 9.12], e = [0, 3.91, 2.2];
  K.as('boom', () => { K.rbox(-0.2, 0.2, 2.2, 2.45, 3.78, 4.03, M.spar, 0.03); });
  const sec = [[-0.16, -0.14], [-0.32, 0.1], [-0.2, 0.38], [0, 0.5], [0.2, 0.38], [0.32, 0.1], [0.16, -0.14], [-0.16, -0.14]];
  const ss = [2.4, 2.9, 4.5, 6.5, 8.2, 8.95];
  K.as('mainStow', () => { K.grid(ss.map((s, i) => sec.map(([t, y]) => {
    const f = (s - e[2]) / (g[2] - e[2]), w = [0.75, 1, 1, 0.95, 0.75, 0.45][i], h = [0.7, 0.85, 0.95, 1.05, 1.15, 1.2][i];
    return new THREE.Vector3(t * w, e[1] + (g[1] - e[1]) * f + (y > 0 ? y * h : y), -s);
  })), M.sailbag, {}); });
  K.as('boom', () => { K.rod(g, e, 0.11, M.spar, { seg: 10 }); });
  K.as('boom', () => { K.rod([0, 2.75, 9.2], [0, 3.68, 7.9], 0.035, M.spar); });              // rigid vang
  for (const sd of [-1, 1]) {
    K.as('mainStow', () => { for (const s of [3.2, 5, 7]) K.rod([sd * 0.28, 4.15, s], on(0.6), 0.003, M.rope, { seg: 4 }); });   // lazy jacks
    // two pairs of swept spreaders, cap shroud, lower
    const tip = (f, w, sw) => { const p = on(f); return [sd * w, p[1] + 0.12, p[2] - sw]; };
    const a = tip(0.36, 1.25, 0.55), b = tip(0.67, 0.95, 0.42), cp = [sd * (Do(7.5) - 0.14), sheer(7.5), 7.5], hd = on(0.9);
    K.rod(on(0.36), a, 0.045, M.spar, { r2: 0.025 }); K.rod(on(0.67), b, 0.04, M.spar, { r2: 0.022 });
    K.pipe([cp, a, b, hd], 0.007, M.steel, { seg: 6 });
    K.rod([cp[0] - sd * 0.05, cp[1], cp[2] + 0.12], on(0.35), 0.006, M.steel, { seg: 6 });
    K.rod(a, on(0.66), 0.005, M.steel, { seg: 6 });
  }
  // furled headsails: staysail ahead of its track, overlapping solent on the crossbeam, gennaker stay to the sprit
  const furl = (p, q, r, name) => {
    const at = (f) => p.map((v, i) => v + (q[i] - v) * f);
    K.rod(p, q, 0.007, M.steel, { seg: 6 });
    K.rod(at(0.012), at(0.03), 0.09, M.black, { seg: 14 });
    K.as(name, () => { K.rod(at(0.035), at(0.5), r * 0.85, M.sail, { seg: 10, r2: r }); K.rod(at(0.5), at(0.93), r, M.sail, { seg: 10, r2: r * 0.4 }); });
  };
  furl([0, 1.96, 12.9], on(0.72), 0.06, 'staysail');
  furl([0, 2.98, 14.82], on(0.9), 0.075, 'jibStow_solent');
  K.rod([0, 1.96, 16.95], on(0.985), 0.006, M.steel, { seg: 6 });
  // mainsheet to the middle of the hardtop
  K.as('mainStow', () => { for (const sd of [-1, 1]) K.rod([0, 3.8, 2.4], [sd * 0.35, 2.97, 2.3], 0.006, M.rope); });
  K.rbox(-0.5, 0.5, 2.25, 2.36, 2.96, 3.0, M.black, 0.02);
}
