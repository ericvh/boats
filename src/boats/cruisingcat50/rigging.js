// Mast, in-boom furling boom, standing rigging, furlers and the tripod on the bow, for both of these boats.
// Shapes by eye from photos of the example boat (Cruising cat 50) and a second example boat (Cruising cat 54); positions as traced, see NOTES.md.

import * as THREE from 'three';
import { Do, sheer, tOut, roofY, lerp } from './lines.js';
import { range } from './util.js';

/** Half section of the boom [half-width, height] from the edge of the slot in its top down to the keel, for a half-height of 1. */
const SECTION = [[0.2, 0.96], [0.36, 0.98], [0.52, 0.88], [0.63, 0.64], [0.68, 0.3], [0.67, -0.08], [0.6, -0.48], [0.47, -0.78], [0.28, -0.95], [0, -1]];

/**
 * o: foot (s of the mast), r (mast radius), spar (finish of mast and tripod), boom { a: [y, s], b: [y, s], h } (axis from the
 * gooseneck to the aft end, half-height), head (top of the mainsail above its foot), vang [[y, s], [y, s]], horse (s of the traveller).
 */
export function rigging(K, M, F, X, o) {
  const { spar } = o, foot = [0, roofY(0, o.foot), o.foot], top = [0, 24, 8.6];          // air draft 24 m, published; rake traced
  const at = (h, d = 0) => { const f = (h - foot[1]) / (top[1] - foot[1]); return [0, h, lerp(foot[2], top[2], f) + d]; }, rad = (h) => lerp(o.r, 0.1, (h - foot[1]) / (top[1] - foot[1]));
  mast(K, M, X, o, { foot, at, rad });

  // ---- boom: a deep moulded section with a slot along its top, where the sail goes in
  const { a, b, h } = o.boom, bm = (f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], ring = (f, k = 1, ds = 0) => { const [y, s] = bm(f); return [...SECTION, ...SECTION.slice(0, -1).reverse().map(([x, v]) => [-x, v])].map(([x, v]) => new THREE.Vector3(x * h * k, y + v * h * k, -(s + ds))); };
  K.as('boom', () => {
    X.ink((m) => K.grid([ring(0.012), ring(0.5), ring(1)], m, { face: [1, 0, 0] }), F.boom);
    X.ink((m) => K.grid([ring(1), ring(1, 0.97, -0.02), ring(1, 0.88, -0.035)], m, { face: [1, 0, 0] }), F.boom);
    for (const [f, d, n] of [[0.012, 0, -1], [1, -0.035, 1]]) { const [y, s] = bm(f), k = n > 0 ? 0.88 : 1; X.frame([0, y, s + d], [0, 0, n]).sheet(SECTION.concat(SECTION.slice(0, -1).reverse().map(([x, v]) => [-x, v])).map(([x, v]) => [x * h * k, v * h * k]), 0, F.boom); }
    { const [y, s] = bm(0.012); X.frame([0, y, s + 0.003], [0, 0, -1]).sheet(SECTION.concat(SECTION.slice(0, -1).reverse().map(([x, v]) => [-x, v])).map(([x, v]) => [x * h * 0.74, v * h * 0.78]), 0, 'dark'); }   // open end, with the roll behind it
    const slot = (x, v) => [0.012, 1].map((f) => { const [y, s] = bm(f); return [x * h, y + v * h, s]; });
    X.ink((m) => K.band(slot(-0.2, 0.955), slot(0.2, 0.955), m, { face: [0, 1, 0] }), 'black');
    for (const x of [-0.21, 0.21]) X.tube(slot(x, 0.97), 0.008, 'dark', { seg: 5 });
    for (const f of [0.035, 0.955]) for (const sd of [-1, 1]) { // joints of the two end castings
      const [y, s] = bm(f), [, s2] = bm(f + 0.0012), q = SECTION.slice(1).map(([x, v]) => [sd * x * h * 1.006, y + v * h * 1.004]);
      X.ink((m) => K.band(q.map(([t, yy]) => [t, yy, s]), q.map(([t, yy]) => [t, yy, s2]), m, { face: [sd, 0, 0] }), 'jointDark');
    }
    // gooseneck with the drive of the furling roll
    const [gy, gs] = bm(0), m0 = at(gy)[2] - rad(gy);
    for (const d of [-0.09, 0.09]) K.box(-0.03, 0.03, gs - 0.02, m0 + 0.02, gy + d - 0.012, gy + d + 0.012, M.steel);
    K.rod([0, gy - 0.15, (gs + m0) / 2], [0, gy + 0.15, (gs + m0) / 2], 0.016, M.steel);
    X.lathe([-h * 0.5, gy + h * 0.25, gs - 0.12], [-1, 0, 0], [[0.11, 0], [0.11, 0.05], [0.095, 0.065], null, [0.095, 0.065], [0.05, 0.065], [0.045, 0.075], [0.001, 0.075]], 'black', 18);
    // rigid vang: polished rod in a tube
    const [va, vb] = o.vang, V = (f) => [0, lerp(va[0], vb[0], f), lerp(va[1], vb[1], f)];
    K.rod(V(0), V(0.62), 0.046, spar, { seg: 12 }); K.rod(V(0.6), V(0.645), 0.052, M.steel, { seg: 12 }); K.rod(V(0.64), V(1), 0.03, M.steel, { seg: 10 });
    X.beam(V(0.96), [0, vb[0] + 0.07, vb[1]], 0.05, 0.05, M.steel);
    // sheet blocks under the aft end
    const [y1, s1] = bm(0.93); K.box(-0.07, 0.07, s1 - 0.06, s1 + 0.06, y1 - h - 0.012, y1 - h * 0.96, M.steel);
    for (const t of [-0.045, 0.045]) X.block([t, y1 - h - 0.02, s1], [0, -1, 0], 0.042);
  });

  // ---- head of the mainsail, standing out of the slot between the mast and the boom (photos of both boats)
  K.as('mainStow', () => {
    const [y0] = bm(0.02), yb = (s) => lerp(a[0], b[0], (s - a[1]) / (b[1] - a[1])) + h * 0.9, s0 = a[1] - 0.02, yT = y0 + h + o.head, n = 10;
    const leech = range(0, 1, 1 / n).map((f) => { const s = lerp(s0 - 0.13, s0 - 1.25, f); return [0, lerp(yT, yb(s), 1 - (1 - f) ** 1.9), s]; }); // hollow leech
    const luff = leech.map((p, i) => { const yy = lerp(yT, yb(s0), i / n); return [0, yy, at(yy)[2] - rad(yy) - 0.035]; }), cloth = (d) => range(0, 1, 0.25).map((g) => leech.map((p, i) => { const q = luff[i], y = lerp(q[1], p[1], g), s = lerp(q[2], p[2], g); return new THREE.Vector3(d + 0.02 * Math.sin(g * 5 + i * 0.5) * Math.min(1, i / 4), y, -s); }));
    for (const d of [-0.006, 0.006]) K.grid(cloth(d), F.cover, { face: [d, 0, 0] });
    K.band(leech.map(([, y, s]) => [-0.007 + 0.02 * Math.sin(5), y, s]), leech.map(([, y, s]) => [0.007 + 0.02 * Math.sin(5), y, s]), F.cover);
    for (const sd of [-1, 1]) { // tape along the edges, two seams, headboard
      const on = (g, i, k = 0.0015) => { const q = cloth(sd * (0.006 + k)), j = Math.min(4, Math.floor(g * 4)), f = g * 4 - j, A = q[j][i], B = q[Math.min(4, j + 1)][i]; return [lerp(A.x, B.x, f), lerp(A.y, B.y, f), -lerp(A.z, B.z, f)]; }, ii = range(0, n, 1);
      for (const [g0, g1] of [[0, 0.06], [0.94, 1], [0.48, 0.495]]) X.ink((m) => K.band(ii.map((i) => on(g0, i)), ii.map((i) => on(g1, i)), m, { face: [sd, 0, 0] }), g0 === 0.48 ? 'mid' : 'dark');
      X.ink((m) => K.quad([[sd * 0.012, yT - 0.16, s0 - 0.05], [sd * 0.012, yT - 0.16, s0 - 0.19], [sd * 0.012, yT + 0.01, s0 - 0.13], [sd * 0.012, yT + 0.01, s0 - 0.03]], m, { face: [sd, 0, 0] }), 'grey');
    }
    for (let i = 1; i < n; i += 2) { const [, y, s] = luff[i]; K.box(-0.018, 0.018, s - 0.02, s + 0.045, y - 0.03, y + 0.03, M.black); }
    K.rod([0, yT, s0 - 0.07], [0, yT + 0.1, at(yT + 0.1)[2] - rad(yT) - 0.02], 0.007, M.steel); X.tube([[0, yT + 0.08, s0 - 0.04], at(yT + 5, -rad(yT + 5) - 0.02)], 0.006, 'ropeBlack', { seg: 5 });
    // mainsheet: two tails from the boom to the cars on the traveller
    const [y1, s1] = bm(0.93), hy = roofY(0.5, o.horse) + 0.13;
    for (const sd of [-1, 1]) for (const d of [-0.016, 0.016]) X.tube([[sd * 0.045 + d, y1 - h - 0.09, s1], [sd * 0.5 + d, hy, o.horse]], 0.007, d < 0 ? 'ropeBlue' : 'rope', { seg: 5 });
  });

  // ---- traveller across the roof: a black track on two pads, with a car and a block for each tail of the sheet
  const ht = (t) => roofY(t, o.horse), tt = range(-1.25, 1.25, 0.25);
  for (const [y0, y1, w] of [[0, 0.035, 0.026], [0.035, 0.05, 0.036]]) for (let i = 0; i < tt.length - 1; i++) X.beam([tt[i], ht(tt[i]) + (y0 + y1) / 2, o.horse], [tt[i + 1], ht(tt[i + 1]) + (y0 + y1) / 2, o.horse], w * 2, y1 - y0, M.black);
  for (const sd of [-1, 1]) {
    const t = sd * 0.5, L = X.frame([t, ht(t) + 0.045, o.horse], [0, 1, 0], [0, 0, -1]);
    K.as('car_main', () => { L.box(-0.09, 0.09, -0.045, 0.045, 0, 0.035, 'dark', 0.008); X.block([t, ht(t) + 0.04, o.horse], [0, 1, 0], 0.04); });
    K.box(sd * 1.22, sd * 1.3, o.horse - 0.05, o.horse + 0.05, ht(1.26), ht(1.26) + 0.07, M.black);
  }

  // ---- shrouds and spreaders, on chainplates bolted to the outside of the topsides (photo 5 of the example boat)
  const tipY = 13.5;
  for (const sd of [-1, 1]) {
    const root = at(13.4), tip = [sd * 1.35, tipY, root[2] - 0.55];
    X.tube([root, [sd * 0.7, tipY - 0.05, root[2] - 0.28], tip], (f) => lerp(0.05, 0.026, f), spar, { seg: 8 }); X.frame(tip, [sd, 0, 0]).box(-0.04, 0.04, -0.03, 0.03, -0.02, 0.015, 'dark', 0.008);
    for (const [s, upTo] of [[8.45, tip], [8.25, at(13.2)]]) {
      const yS = sheer(s), n = [sd, -(tOut(s, yS) - tOut(s, yS - 0.4)) / 0.4, 0], L = X.frame([sd * (tOut(s, yS - 0.2)), yS - 0.2, s], n);
      L.geo(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.045, -0.27], [0.045, -0.27], [0.045, 0.1], [0.022, 0.33], [-0.022, 0.33], [-0.045, 0.1]].map((q) => new THREE.Vector2(...q))), { depth: 0.012, bevelEnabled: false }), M.steel);
      for (const y of [-0.22, -0.13, -0.04, 0.05]) for (const x of [-0.022, 0.022]) L.disc(x, y, 0.012, 0.019, 0.009, M.steel, { seg: 6 });
      const c = L.p(0, 0.3, 0.006), A = new THREE.Vector3(...c), d = new THREE.Vector3(...upTo).sub(A).normalize(), D = (m) => A.clone().addScaledVector(d, m).toArray();
      K.rod(D(0), D(0.1), 0.013, M.steel, { seg: 6 }); K.rod(D(0.1), D(0.36), 0.017, M.steel, { seg: 8 }); K.rod(D(0.36), D(0.5), 0.01, M.steel, { seg: 6 }); K.rod(D(0.5), upTo, 0.006, M.steel, { seg: 5 });
    }
    K.rod(tip, at(22.6), 0.006, M.steel, { seg: 5 });
  }

  // ---- three headsails rolled on their stays: jib, genoa, and the light-wind sail on the sprit
  const deck = sheer(14.6);
  for (const [s, y0, hT, r, id] of [[14.35, deck, 19.6, 0.06, 'jib'], [14.98, deck, 20.9, 0.075, 'genoa'], [15.85, 1.78, 22.4, 0.05, 'code65']]) {
    const A = new THREE.Vector3(0, y0, s), d = new THREE.Vector3(...at(hT)).sub(A), l = d.length(); d.normalize();
    const D = (m) => A.clone().addScaledVector(d, m).toArray(), n = [d.x, d.y, -d.z], sprit = id === 'code65', m0 = sprit ? 0.3 : 0.66;
    K.rod(D(m0), D(l), 0.005, M.steel, { seg: 5 });
    if (sprit) { // endless-line furler with its spool
      K.rod(D(0), D(0.09), 0.014, M.steel); X.lathe(D(0.08), n, [[0.02, 0], [0.075, 0.015], [0.078, 0.03], [0.045, 0.045], [0.045, 0.06], [0.078, 0.075], [0.07, 0.09], [0.025, 0.1], [0.022, 0.2]], M.black, 12); X.lathe(D(0.08), n, [[0.046, 0.046], [0.046, 0.06]], 'ropeRed', 12);
    } else { // base plate, two links, powered drum with its polished lower half, steel collar (photo 11 of the example boat)
      X.lathe([0, y0, s], [0, 1, 0], [[0.12, 0], [0.12, 0.012], null, [0.12, 0.012], [0.04, 0.014], [0.03, 0.05]], M.steel, 16);
      for (let i = 0; i < 6; i++) X.frame([0.092 * Math.cos(i * 1.047), y0 + 0.012, s + 0.092 * Math.sin(i * 1.047)], [0, 1, 0], [0, 0, -1]).disc(0, 0, 0, 0.008, 0.01, M.steel, { seg: 6 });
      for (const t of [-0.026, 0.026]) X.beam([t, ...D(0.03).slice(1)], [t, ...D(0.2).slice(1)], 0.009, 0.05, M.steel);
      X.lathe(D(0.18), n, [[0.03, 0], [0.075, 0.015], [0.082, 0.03], [0.082, 0.14]], M.steel, 12); X.lathe(D(0.32), n, [[0.084, 0], [0.084, 0.1], [0.072, 0.125], [0.05, 0.13]], 'black', 6);
      X.lathe(D(0.45), n, [[0.046, 0], [0.046, 0.22]], M.steel, 12); X.lathe(D(0.47), n, [[0.053, 0], [0.053, 0.03]], M.steel, 12);
      for (const t of [-0.05, 0.05]) X.tube([[t, ...D(0.36).slice(1)], [t * 3.4, y0 + 0.3, s - 0.1], [t * 3, y0 + 0.08, s - 0.13], [t * 2.2, y0 - 0.01, s - 0.17]], 0.011, 'black', { bend: 0.12, n: 3 });
    }
    K.as(`jibStow_${id}`, () => {
      const m1 = l * 0.95, prof = (f) => r * (f < 0.06 ? lerp(0.72, 1.08, f / 0.06) : lerp(1.08, 0.5, (f - 0.06) / 0.94)), p = (f) => D(lerp(m0, m1, f));
      X.tube([0, 0.03, 0.06, 0.2, 0.4, 0.6, 0.8, 1].map(p), (f) => prof([0, 0.03, 0.06, 0.2, 0.4, 0.6, 0.8, 1][Math.round(f * 7)]), F.cover, { seg: 12 });
      const turns = sprit ? 18 : 12, N = turns * 10, u = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3(d.x, d.y, -d.z).cross(u), edge = (w) => Array.from({ length: N + 1 }, (_, i) => { const f = (i / N) * 0.985 + w, c = p(f), a = (i / 10) * Math.PI * 2, R = prof(f) + 0.0025; return [c[0] + R * (u.x * Math.cos(a) + v.x * Math.sin(a)), c[1] + R * (u.y * Math.cos(a) + v.y * Math.sin(a)), c[2] - R * (u.z * Math.cos(a) + v.z * Math.sin(a))]; });
      X.ink((m) => K.band(edge(0), edge(0.0018), m), 'dark');                                                    // edge of the cloth winding up the roll
      if (id === 'genoa') for (const sd of [-1, 1]) X.tube([D(4.3), [sd * 1.9, roofY(1.9, 9.3) + 0.06, 9.3]], 0.008, 'ropeBlack', { seg: 5 });   // sheets led aft to the roof edge (photo 1)
    });
  }
  for (const sd of [-1, 1]) X.block([sd * 1.9, roofY(1.9, 9.3) + 0.01, 9.25], [0, 1, 0], 0.04);

  // ---- tripod that carries the pull of the stays, of square tube with bolted feet, stayed to the ends of the crossbeam
  const apex = [0, 2.75, 15.45];
  for (const sd of [-1, 1]) {
    X.beam([sd * 0.42, 1.72, 15.14], apex, 0.06, 0.045, spar); K.box(sd * 0.33, sd * 0.51, 15.06, 15.22, 1.735, 1.762, spar);
    for (const t of [0.355, 0.485]) X.frame([sd * t, 1.762, 15.14], [0, 1, 0], [0, 0, -1]).disc(0, 0, 0, 0.012, 0.013, M.steel, { seg: 6 });
    X.tube([apex, [sd * 2.62, 1.76, 15.12]], 0.007, 'ropeBlack', { seg: 5 });
  }
  X.frame(apex, [0, 0.3, -1]).box(-0.06, 0.06, -0.05, 0.035, -0.04, 0.04, spar, 0.012); K.rod(apex, [0, 1.8, 15.9], 0.012, M.steel, { seg: 6 });
}

/** Mast with its collar, folding steps, sail track, radar and masthead gear. */
function mast(K, M, X, { r, spar }, { foot, at, rad }) {
  const y0 = foot[1], s0 = foot[2];
  K.rod(foot, at(24), r, spar, { seg: 20, r2: 0.1 });
  X.lathe([0, y0 - 0.05, s0], [0, 1, 0], [[0.36, 0], [0.345, 0.06], [0.3, 0.085], [0.22, 0.1], [0.2, 0.13]], M.gel, 24); X.lathe([0, y0 + 0.07, s0], [0, 1, 0], [[r + 0.045, 0], [r + 0.04, 0.05], [r + 0.004, 0.075]], 'dark', 20);
  K.band([4.2, 12, 23.7].map((h) => [-0.014, ...at(h, -rad(h) - 0.008).slice(1)]), [4.2, 12, 23.7].map((h) => [0.014, ...at(h, -rad(h) - 0.008).slice(1)]), M.black, { face: [0, 0, 1] });
  for (const sd of [-1, 1]) {
    K.band([4.2, 12, 23.7].map((h) => [sd * 0.014, ...at(h, -rad(h) - 0.008).slice(1)]), [4.2, 12, 23.7].map((h) => [sd * 0.014, ...at(h, -rad(h) + 0.01).slice(1)]), M.black, { face: [sd, 0, 0] });
    X.tube([[sd * 0.24, y0, s0 + 0.1], [sd * 0.24, y0 + 0.3, s0 + 0.1], [sd * 0.24, y0 + 0.3, s0 - 0.08], [sd * 0.24, y0, s0 - 0.08]], 0.013, M.steel, { bend: 0.09, n: 4, seg: 7 }); // hoops beside the mast
    for (let h = y0 + (sd < 0 ? 0.75 : 1); h < 6.2; h += 0.5) { const q = at(h), t = rad(h) - 0.004; X.tube([[sd * t, h, q[2] + 0.045], [sd * (t + 0.11), h, q[2] + 0.04], [sd * (t + 0.11), h, q[2] - 0.04], [sd * t, h, q[2] - 0.045]], 0.007, M.steel, { bend: 0.025, n: 2, seg: 5 }); }
    for (const [h, d] of [[5.1, 0.05], [5.45, -0.04], [5.8, 0.05], [6.15, -0.04]]) { const q = at(h), t = Math.sqrt(rad(h) ** 2 - d ** 2), L = X.frame([sd * t, h, q[2] + d], [sd * t, 0, -d]); L.box(-0.014, 0.014, -0.075, 0.075, -0.004, 0.003, 'black', 0.003); }
    X.tube([[sd * (rad(5) + 0.006), 5.1, at(5)[2] + 0.05], [sd * (r + 0.012), y0 + 0.1, s0 + 0.06]], 0.006, sd < 0 ? 'ropeRed' : 'ropeBlue', { seg: 5 }); X.tube([[sd * (rad(5) + 0.004), 5.8, at(5.8)[2] + 0.06], [sd * (r + 0.004), y0 + 0.1, s0 + 0.085]], 0.006, sd < 0 ? 'ropeBlack' : 'ropeGreen', { seg: 5 });
  }
  // radar and steaming light on the front, masthead gear
  const yr = 10.4, q = at(yr, rad(yr)); K.box(-0.07, 0.07, q[2] - 0.03, q[2] + 0.4, yr - 0.05, yr, spar);
  X.lathe([0, yr, q[2] + 0.24], [0, 1, 0], [[0.2, 0], [0.29, 0.03], [0.3, 0.1], [0.28, 0.19], [0.2, 0.235], [0.001, 0.25]], M.gel, 20); X.lathe([0, yr, q[2] + 0.24], [0, 1, 0], [[0.302, 0.085], [0.302, 0.1]], 'grey', 20);
  const z = at(12.9, rad(12.9)); X.frame([0, 12.9, z[2]], [0, 0, -1]).box(-0.045, 0.045, -0.07, 0.06, 0, 0.08, 'dark', 0.015);
  const m = at(24); K.box(-0.07, 0.07, m[2] - 0.3, m[2] + 0.2, 23.96, 24.04, spar); K.rod([0.04, 24.02, m[2] - 0.2], [0.04, 24.95, m[2] - 0.2], 0.005, M.black, { seg: 5 });
  K.rod([-0.04, 24.02, m[2] + 0.12], [-0.04, 24.3, m[2] + 0.35], 0.006, M.black, { seg: 5 }); X.ink((k) => K.quad([[-0.04, 24.31, m[2] + 0.2], [-0.04, 24.31, m[2] + 0.42], [-0.04, 24.34, m[2] + 0.42], [-0.04, 24.38, m[2] + 0.2]], k), 'black'); X.lathe([0, 24.03, m[2]], [0, 1, 0], [[0.035, 0], [0.035, 0.09], [0.02, 0.1], [0.001, 0.1]], 'plastic', 10);
}
