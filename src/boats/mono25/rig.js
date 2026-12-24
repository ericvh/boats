// Spars, standing rigging, stowed sails, pulpits and lifelines.

import * as THREE from 'three';
import { Do, sheer } from './lines.js';
import { V, bar, spar, mix, pl, range, sweep, turned, studs, swatch, plate, fillet } from './util.js';
import { winch, block } from './deck.js';

const MAST = { s0: 4.42, y0: 1.45, s1: 4.36, y1: 10.06 }, GN = 2.4;      // foot and head of the mast; boom height
export const mastS = (y) => mix(MAST.s0, MAST.s1, (y - MAST.y0) / (MAST.y1 - MAST.y0));
const W = 0.0032;                                                       // wire radius
const toward = (a, b, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return a.map((v, i) => v + ((b[i] - v) * d) / L); };

export function buildRig(K, M, C) {
  mast(K, M, C);
  standing(K, M);
  boom(K, M);
  stowedMain(K, M, C);
  headsail(K, M, C);
  guardRails(K, M, C);
}

// ------------------------------------------------------------------ mast and its fittings

function mast(K, M, C) {
  // hinged step: base plate, two straps up the sides of the mast and the bolt it pivots on (94826)
  bar(K, -0.085, 0.085, 4.33, 4.52, 1.443, 1.457, M.steel, 0.004);
  studs(K, [[-0.07, 4.345], [0.07, 4.345], [-0.07, 4.505], [0.07, 4.505]].map(([t, s]) => [t, 1.457, s]), [0, 1, 0], 0.009, 0.005, M.steel);
  for (const sd of [-1, 1]) {
    plate(K, [[4.365, 1.455], [4.475, 1.455], [4.475, 1.56], [4.45, 1.585], [4.39, 1.585], [4.365, 1.56]], sd > 0 ? 0.045 : -0.05, sd > 0 ? 0.05 : -0.045, M.steel);
    studs(K, [[sd * 0.05, 1.485, 4.39], [sd * 0.05, 1.55, 4.42]], [sd, 0, 0], 0.011, 0.007, M.steel);
  }
  spar(K, [0, MAST.y0 + 0.008, MAST.s0], [0, MAST.y1, MAST.s1], 0.0425, 0.0625, M.alu, 20);
  // luff groove down the after side, with the gate where the slides go in
  const back = (y, d = 0) => [0, y, mastS(y) - 0.0625 - d];
  K.band([1.62, GN + 0.9, 9.95].map((y) => { const p = back(y, 0.0008); return [-0.005, p[1], p[2]]; }), [1.62, GN + 0.9, 9.95].map((y) => { const p = back(y, 0.0008); return [0.005, p[1], p[2]]; }), M.black, { face: [0, 0, 1] });

  // small halyard winch at boom height, horn cleats below it, halyards made up and coiled (94826, 90407)
  winch(K, M, [0.04, 2.12, mastS(2.12)], 0.72, [1, 0, 0]);
  for (const [sd, y] of [[1, 1.82], [-1, 1.95], [-1, 1.72]]) {
    const s = mastS(y), at = (d, h) => [sd * (0.0425 + h), y + d, s];
    for (const d of [-0.018, 0.018]) K.rod(at(d, -0.004), at(d, 0.024), 0.007, M.alu, { seg: 6 });
    sweep(K, [at(-0.065, 0.032), at(-0.03, 0.027), at(0.03, 0.027), at(0.065, 0.032)], (f) => 0.005 + 0.004 * Math.sin(f * Math.PI), M.alu, { seg: 6, caps: true });
  }
  const top = (t, s = 0) => [t, 10.02, mastS(10.02) + s];
  sweep(K, [top(0.03, -0.075), [0.062, 2.18, mastS(2.18) - 0.03], [0.078, 2.12, mastS(2.12) - 0.022], [0.05, 1.86, mastS(1.86)]], 0.0045, M.rope, { seg: 5 });
  sweep(K, [[-0.03, 9.9, mastS(9.9) + 0.085], [-0.056, 2.1, mastS(2.1) + 0.02], [-0.07, 1.97, mastS(1.97)]], 0.0045, M.rope, { seg: 5 });
  coil(K, M, 1, 1.82, 0.3); coil(K, M, -1, 1.95, 0.34);

  // spreader brackets and the tangs of the lower shrouds
  const ys = 5.8, sm = mastS(ys);
  for (const sd of [-1, 1]) {
    const tip = [sd * 0.76, ys + 0.03, sm - 0.04];
    bar(K, sd * 0.036, sd * 0.1, sm - 0.034, sm + 0.034, ys - 0.02, ys + 0.022, M.alu, 0.006);
    sweep(K, [[sd * 0.06, ys, sm], tip], (f) => 0.017 - 0.004 * f, M.alu, { seg: 10, caps: true });
    turned(K, [tip[0] - sd * 0.02, tip[1], tip[2]], [[0.0165, 0], [0.019, 0.016], [0.017, 0.034], [0.001, 0.042]], M.ceramic, { dir: [sd, 0.03, 0], seg: 10 });
    plate(K, [[sm - 0.05, 5.62], [sm + 0.06, 5.62], [sm + 0.03, 5.74], [sm - 0.02, 5.74]], sd > 0 ? 0.04 : -0.044, sd > 0 ? 0.044 : -0.04, M.steel);
    K.box(sd * 0.026, sd * 0.034, mastS(9.98) - 0.012, mastS(9.98) + 0.012, 9.86, 10.0, M.steel);
  }
  // masthead: crane, sheaves, anchor light, wind vane (not seen in any photo; a usual arrangement)
  bar(K, -0.028, 0.028, 4.2, 4.47, 10.045, 10.072, M.alu, 0.006);
  for (const s of [4.275, 4.445]) turned(K, [-0.02, 10.035, s], [[0.026, 0], [0.018, 0.02], [0.026, 0.04]], M.alu, { dir: [1, 0, 0], seg: 12 });
  turned(K, [0, 10.072, 4.4], [[0.022, 0], [0.022, 0.014]], M.black, { seg: 12 }); turned(K, [0, 10.086, 4.4], [[0.02, 0], [0.02, 0.026], [0.014, 0.034], [0.001, 0.036]], M.lamp, { seg: 12 });
  K.rod([0, 10.07, 4.29], [0, 10.27, 4.29], 0.003, M.black, { seg: 5 });
  K.rod([0, 10.25, 4.14], [0, 10.25, 4.43], 0.003, M.black, { seg: 5 });
  swatch(C, K.quad([[0, 10.21, 4.14], [0, 10.29, 4.12], [0, 10.265, 4.22], [0, 10.235, 4.22]], C.sheet, { face: [1, 0, 0] }), 'c0'); swatch(C, K.quad([[0, 10.21, 4.14], [0, 10.29, 4.12], [0, 10.265, 4.22], [0, 10.235, 4.22]], C.sheet, { face: [-1, 0, 0] }), 'c0');
  // steaming light on the fore side, just below the spreaders (estimated)
  bar(K, -0.022, 0.022, mastS(5.4) + 0.055, mastS(5.4) + 0.1, 5.37, 5.39, M.black, 0.004); turned(K, [0, 5.39, mastS(5.4) + 0.078], [[0.018, 0], [0.018, 0.04], [0.001, 0.046]], M.lamp, { seg: 10 });
}

/** Coiled halyard tail hanging from a mast cleat. */
function coil(K, M, sd, y, len) {
  const s = mastS(y), x = (i) => sd * (0.078 + 0.006 * (i % 3));
  for (let i = 0; i < 4; i++) {
    const w = 0.035 + 0.011 * i, l = len - 0.035 * ((i * 2) % 3);
    const P = Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * Math.PI * 2, b = 0.5 - 0.5 * Math.cos(a); return [x(i) + sd * 0.012 * Math.sin(a * 0.5), y + 0.01 - l * b, s + w * Math.sin(a) * (0.35 + 0.65 * Math.sin(b * Math.PI * 0.75))]; });
    sweep(K, P, 0.005, M.rope, { seg: 5 });
  }
  for (const d of [0.05, 0.062]) sweep(K, Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return [x(1) + 0.018 * Math.cos(a), y - d, s + 0.034 * Math.sin(a)]; }), 0.005, M.rope, { seg: 5 });
}

// ------------------------------------------------------------------ standing rigging

function standing(K, M) {
  const ys = 5.8, sm = mastS(ys), wire = (a, b) => K.rod(a, b, W, M.steel, { seg: 5 });
  for (const sd of [-1, 1]) {
    const tip = [sd * 0.785, ys + 0.031, sm - 0.042], hd = [sd * 0.034, 9.9, mastS(9.98)];
    const cp = (t, s) => [sd * t, sheer(s) + 0.012, s];
    wire(tip, hd);
    for (const [a, b] of [[cp(0.96, 4.44), tip], [cp(0.985, 4.03), [sd * 0.044, 5.64, sm - 0.04]], [cp(0.88, 4.87), [sd * 0.044, 5.64, sm + 0.05]]]) {
      wire(a, b); turnbuckle(K, M, toward(a, b, 0.045), b);
      // chainplate: strap standing up through a small deck plate
      const [t, y, s] = a; bar(K, t - 0.024, t + 0.024, s - 0.034, s + 0.034, y - 0.016, y - 0.007, M.steel, 0.003);
      const u = toward(a, b, 0.052); for (const d of [-0.007, 0.007]) K.rod([t + d, y - 0.01, s], [u[0] + d, u[1], u[2]], 0.0035, M.steel, { seg: 5 });
      studs(K, [[t, y - 0.007, s - 0.024], [t, y - 0.007, s + 0.024]], [0, 1, 0], 0.006, 0.003, M.steel);
    }
  }
  // backstay to a strap on the transom, beside the tiller cut-out
  const b0 = [0.225, 1.09, -0.028], b1 = [0, 10.05, 4.215];
  K.box(0.21, 0.24, -0.033, -0.027, 0.8, 1.1, M.steel); studs(K, [0.83, 0.88].map((y) => [0.225, y, -0.033]), [0, 0, -1], 0.007, 0.004, M.steel);
  wire(b0, b1); turnbuckle(K, M, b0, b1);
}

function turnbuckle(K, M, a, b) {
  const p = (d) => toward(a, b, d), dir = b.map((v, i) => v - a[i]);
  turned(K, a, [[0.0075, 0], [0.0075, 0.03], [0.0045, 0.035], [0.0045, 0.06], [0.0095, 0.065], [0.0095, 0.15], [0.0045, 0.155], [0.0045, 0.18], [0.0062, 0.185], [0.0062, 0.25], [0.0035, 0.256]], M.steel, { dir, seg: 8 });
  K.rod([p(0.015)[0] - 0.012, p(0.015)[1], p(0.015)[2]], [p(0.015)[0] + 0.012, p(0.015)[1], p(0.015)[2]], 0.0045, M.steel, { seg: 6 });
}

// ------------------------------------------------------------------ boom, mainsail under its cover

function boom(K, M) {
  const sm = mastS(GN);
  // gooseneck bracket stays with the mast
  K.box(-0.022, 0.022, sm - 0.085, sm - 0.055, GN - 0.06, GN + 0.06, M.steel); K.rod([0, GN - 0.05, sm - 0.092], [0, GN + 0.05, sm - 0.092], 0.008, M.steel);
  K.as('boom', () => {
    spar(K, [0, GN, 4.31], [0, GN, 1.2], 0.037, 0.05, M.alu, 18);
    const cap = (s0, s1) => { const g = new THREE.CylinderGeometry(1, 1, Math.abs(s1 - s0), 18); g.scale(0.0385, 1, 0.0515); g.rotateX(Math.PI / 2); g.translate(0, GN, -(s0 + s1) / 2); K.add(g, M.alu); };
    cap(1.185, 1.215); cap(4.29, 4.32);
    // outhaul, clew pin, and the bail with the upper mainsheet block
    K.rod([0, GN, 1.186], [0, GN, 1.176], 0.012, M.steel); sweep(K, [[0.014, GN - 0.02, 1.18], [0.03, GN - 0.03, 1.2], [0.043, GN - 0.015, 1.24]], 0.004, M.rope, { seg: 5 });
    K.box(0.036, 0.046, 1.225, 1.275, GN - 0.022, GN - 0.008, M.alu);
    K.stock(() => {
      sweep(K, [[-0.04, GN - 0.01, 1.3], [-0.038, GN - 0.06, 1.3], [0.038, GN - 0.06, 1.3], [0.04, GN - 0.01, 1.3]], 0.0045, M.steel, { R: 0.02, seg: 6 });
      studs(K, [[0.041, GN - 0.005, 1.3]], [1, 0, 0], 0.008, 0.004, M.steel); studs(K, [[-0.041, GN - 0.005, 1.3]], [-1, 0, 0], 0.008, 0.004, M.steel);
      block(K, M, [0, GN - 0.1, 1.3], 0.032);
    });
    // vang eye and a horn cleat near the mast
    K.box(-0.015, 0.015, 3.5, 3.56, GN - 0.066, GN - 0.046, M.steel);
  });
}

function stowedMain(K, M, C) {
  // cover: laced under the boom, rising round the mast (90407, 94826, 113942)
  const h = pl([[1.3, 0.1], [1.5, 0.13], [2.5, 0.19], [3.4, 0.27], [3.9, 0.36], [4.15, 0.52], [4.3, 0.7], [4.36, 0.78], [4.5, 0.8]]), w = pl([[1.3, 0.058], [1.6, 0.078], [2.5, 0.1], [3.8, 0.125], [4.2, 0.115], [4.36, 0.09], [4.47, 0.08], [4.505, 0.045]]);
  const ss = [1.29, 1.3, 1.45, 1.6, 1.78, 1.95, 2.13, 2.3, 2.48, 2.65, 2.83, 3.0, 3.18, 3.35, 3.53, 3.7, 3.85, 4.0, 4.12, 4.22, 4.3, 4.36, 4.43, 4.47, 4.495, 4.51];
  // half profile from the edge fastened under the boom to the crown: [share of the width, height below / share of the height above the boom]
  const prof = (s, i) => {
    const k = i === 0 || i === ss.length - 1 ? 0.04 : 1, H = h(s), b = Math.max(0.044, w(s)) * k, r = 1 + 0.1 * Math.sin(i * 2.4) * (s < 4.3 ? 1 : 0.3), q = Math.max(0, Math.min(1, (s - 4.16) / 0.16)), n = mix(0.82, 1, q);   // q: from the flaked sail to the collar round the mast
    return [[0.031 * k, -0.031], [Math.max(0.043, b * 0.72) * k, -0.008], [b * r, 0.06], [b * n, H * 0.45], [b * mix(0.66, 1, q) * n * (2 - r), H * 0.74],
      [b * mix(0.3, 0.9, q) * n, H * mix(0.94, 0.9, q)], [b * mix(0.14, 0.68, q) * n, H * mix(0.985, 0.972, q)], [b * mix(0.05, 0.36, q) * n, H * 0.996], [0, H]];   // crown rounded over
  };
  K.as('mainStow', () => {
    K.grid(ss.map((s, i) => { const p = prof(s, i); return [...p.map(([t, y]) => V(t, GN + y, s)), ...p.slice(0, -1).reverse().map(([t, y]) => V(-t, GN + y, s))]; }), C.cover, { flip: false });
    // turn fasteners under the boom, the seam over the top, and the collar tied round the mast
    for (const sd of [-1, 1]) studs(K, range(1.5, 4.1, 0.325).map((s) => [sd * mix(0.031, w(s) * 0.72, 0.4), GN - 0.0218, s]), [sd * 0.5, -0.87, 0], 0.008, 0.005, M.steel);
    sweep(K, ss.slice(1, -2).map((s) => [0, GN + h(s) + 0.001, s]), 0.004, C.navy, { seg: 4 });
    K.rod([0, GN + 0.045, 1.24], [0, 10.03, 4.275], 0.002, M.rope, { seg: 4 });                     // topping lift
    K.stock(() => {
      for (const d of [-0.016, 0, 0.016]) K.rod([d, 1.15, 0.07], [d, GN - 0.1, 1.3], 0.005, M.rope, { seg: 5 });   // mainsheet
      sweep(K, [[0.012, 1.145, 0.1], [0.05, 1.02, 0.2], [0.1, 0.915, 0.32], [0.2, 0.902, 0.4]], 0.005, M.rope, { seg: 5 });
      for (let i = 0; i < 4; i++) sweep(K, Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * Math.PI * 2, r = 0.085 + 0.011 * i; return [0.36 + r * Math.cos(a + i), 0.9 + 0.004 * (i % 2) + 0.003 * Math.sin(3 * a), 0.42 + r * 1.25 * Math.sin(a + i)]; }), 0.005, M.rope, { seg: 5 });
    });
    // vang from the boom to the foot of the mast (90407)
    const v0 = [0, GN - 0.09, 3.53], v1 = [0, 1.57, 4.3];
    block(K, M, v0, 0.026); block(K, M, v1, 0.026); K.box(-0.006, 0.006, 4.31, 4.37, 1.545, 1.56, M.steel);
    for (const d of [-0.013, -0.005, 0.005, 0.013]) K.rod([d, v0[1], v0[2]], [d, v1[1], v1[2]], 0.0038, M.rope, { seg: 4 });
  });
}

// ------------------------------------------------------------------ roller-furled genoa

function headsail(K, M, C) {
  const f0 = [0, 1.258, 7.53], f1 = [0, 10.0, 4.46], on = (f) => f0.map((v, i) => mix(v, f1[i], f)), dir = f1.map((v, i) => v - f0[i]), L = Math.hypot(...dir);
  K.rod(f0, f1, W, M.steel, { seg: 5 });
  // open drum with the line wound on it
  const d0 = on(0.016);
  turned(K, d0, [[0.004, 0], [0.062, 0.002], [0.064, 0.008], [0.004, 0.01]], M.black, { dir, seg: 18 }); turned(K, d0, [[0.004, 0.085], [0.06, 0.087], [0.062, 0.093], [0.024, 0.1], [0.018, 0.16], [0.01, 0.165]], M.black, { dir, seg: 18 });
  turned(K, d0, [[0.03, 0.01], [0.044, 0.016], [0.047, 0.045], [0.043, 0.08], [0.03, 0.086]], M.rope, { dir, seg: 14 });
  turned(K, on(0.955), [[0.008, 0], [0.026, 0.005], [0.026, 0.075], [0.01, 0.085]], M.black, { dir, seg: 12 });
  // furling line led aft along the port side (estimated lead)
  const fl = [[-0.045, 1.33, 7.5], [-0.3, 1.215, 6.95], ...[6.2, 5.08, 3.77, 2.44].map((s) => [-(Do(s) - 0.105), sheer(s) + 0.05, s]), [-0.97, 1.05, 2.2]];
  sweep(K, fl, 0.004, M.rope, { seg: 5 });
  for (const s of [5.08, 3.77, 2.44]) { const t = -(Do(s) - 0.105); K.rod([t - 0.02, sheer(s) + 0.035, s], [t + 0.014, sheer(s) + 0.05, s], 0.005, M.black, { seg: 6 }); turned(K, [t, sheer(s) + 0.05, s - 0.008], [[0.013, 0], [0.013, 0.016]], M.black, { dir: [0, 0, 1], seg: 8 }); }
  K.box(-0.985, -0.955, 2.17, 2.23, 1.0, 1.05, M.black);
  K.as('jibStow', () => {
    // rolled sail, fattest a third of the way up, with the edge of the sun strip spiralling round it
    const r = pl([[0.045, 0.018], [0.06, 0.034], [0.14, 0.046], [0.3, 0.053], [0.55, 0.042], [0.9, 0.022], [0.945, 0.014]]), fs = [0.045, 0.06, 0.1, 0.15, 0.2, 0.3, 0.42, 0.55, 0.7, 0.82, 0.9, 0.945];
    sweep(K, fs.map(on), (u) => { const i = u * (fs.length - 1), j = Math.min(fs.length - 2, Math.floor(i)); return r(mix(fs[j], fs[j + 1], i - j)); }, C.cover, { seg: 12 });
    const D = V(...dir).normalize(), X = new THREE.Vector3(1, 0, 0), Z = D.clone().cross(X), N = 130;
    sweep(K, Array.from({ length: N + 1 }, (_, k) => { const f = mix(0.062, 0.93, k / N), a = (k / 10) * Math.PI * 2, c = on(f), q = r(f) + 0.0005, v = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Z, Math.sin(a)); return [c[0] + v.x * q, c[1] + v.y * q, c[2] - v.z * q]; }), 0.0045, C.navy, { seg: 4 });
    // sheets from the clew through the cars to the cockpit winches
    const clew = on(0.1);
    for (const sd of [-1, 1]) {
      const car = [sd * (Do(2.78) - 0.034), sheer(2.78) + 0.1, 2.79], win = [sd * 0.86, 1.205, 1.48];
      sweep(K, [[clew[0] + sd * 0.045, clew[1], clew[2]], [sd * 0.24, 1.9, 6.2], [sd * 0.47, 1.62, 5.2], [sd * 0.72, 1.4, 4.2], car], 0.005, M.rope, { seg: 5 });
      sweep(K, [car, [sd * 1.04, 1.16, 2.2], win], 0.005, M.rope, { seg: 5 });
      const c = [sd * 0.854, 1.2, 1.44]; for (const y of [0, 0.011, 0.022]) sweep(K, Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return [c[0] + 0.039 * Math.cos(a), c[1] + y - 0.002, c[2] + 0.039 * Math.sin(a)]; }), 0.005, M.rope, { seg: 5 });
    }
    K.rod([clew[0], clew[1] - 0.02, clew[2] - 0.05], [clew[0], clew[1] + 0.02, clew[2] - 0.05], 0.014, M.rope, { seg: 8 });
  });
}

// ------------------------------------------------------------------ pulpits, stanchions, lifelines

function guardRails(K, M, C) {
  const R = 0.0125, foot = (t, y, s) => turned(K, [t, y - 0.002, s], [[0.036, 0], [0.036, 0.005], [0.02, 0.01], [0.0165, 0.03], [0.013, 0.032]], M.steel, { seg: 12 });
  const aft = [];
  for (const sd of [-1, 1]) {
    // stern rail on four legs: one bent tube (traced from the profile; bends from 94826 and 113942)
    const A = [sd * (Do(0.55) - 0.07), sheer(0.5), 0.52], B = [sd * (Do(0.03) - 0.07), 1.0, 0.04];
    const rail = fillet([A, [sd * 0.825, 1.6, 0.7], [sd * 0.765, 1.6, 0.25], [sd * 0.68, 1.6, -0.1], [sd * 0.36, 1.6, -0.19], [0, 1.6, -0.2]], 0.12, 5);
    aft.push(sd > 0 ? rail.reverse() : rail.slice(0, -1));
    K.rod(B, [sd * 0.71, 1.597, 0.02], R, M.steel);
    foot(...A); foot(...B);
    // stanchions, 22 in, in angled bases
    const st = [2.44, 3.77, 5.08].map((s) => [sd * (Do(s) - 0.075), sheer(s), s]), tops = st.map(([t, y, s]) => [t + sd * 0.01, y + 0.56, s]);
    st.forEach((b, i) => {
      K.rod(b, tops[i], R, M.steel); foot(...b); turned(K, tops[i], [[0.0135, -0.03], [0.0135, 0], [0.009, 0.008], [0.001, 0.01]], M.steel, { seg: 10 });
      studs(K, [0, 1, 2].map((k) => [b[0] + 0.027 * Math.cos(k * 2.09 + 0.5), b[1] + 0.003, b[2] + 0.027 * Math.sin(k * 2.09 + 0.5)]), [0, 1, 0], 0.0045, 0.0025, M.steel);
    });
    // lifeline: white plastic-covered wire, dropping to the foot of the pulpit (106895, 113942)
    const line = [[sd * 0.82, 1.585, 0.69], ...tops.map(([t, y, s]) => [t, y - 0.016, s]), [sd * 0.14, 1.25, 7.4]];
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1], sag = (f) => [mix(a[0], b[0], f), mix(a[1], b[1], f) - 0.05 * f * (1 - f), mix(a[2], b[2], f)];
      sweep(K, [0, 0.25, 0.5, 0.75, 1].map(sag), 0.0036, M.ceramic, { seg: 5 });
      if (i === 0) turned(K, a, [[0.006, 0], [0.008, 0.02], [0.008, 0.09], [0.0055, 0.1], [0.0055, 0.17]], M.steel, { dir: b.map((v, k) => v - a[k]), seg: 8 });
      if (i === line.length - 2) turned(K, b, [[0.006, 0], [0.008, 0.02], [0.008, 0.09], [0.0055, 0.1], [0.0055, 0.17]], M.steel, { dir: a.map((v, k) => v - b[k]), seg: 8 });
    }
    // bow pulpit: aft leg and rail in one bent tube, forward leg let in under it
    const a = [sd * (Do(6.5) - 0.075), sheer(6.5), 6.5], b = [sd * (Do(7.38) - 0.06), sheer(7.38), 7.38];
    K.rod(b, [sd * 0.232, 1.78, 7.69], R, M.steel); foot(...a); foot(...b);
    aft.push(fillet([a, [sd * 0.47, 1.72, 6.85], [sd * 0.23, 1.785, 7.7], [sd * 0.12, 1.8, 8.04], [0, 1.8, 8.05]], 0.13, 5));
  }
  sweep(K, [...aft[0], ...aft[2]], R, M.steel, { seg: 10 });
  sweep(K, [...aft[1], ...aft[3].slice(0, -1).reverse()], R, M.steel, { seg: 10 });
  // stern light on the rail (position estimated)
  bar(K, -0.3, -0.24, -0.225, -0.2, 1.53, 1.59, M.black, 0.006); bar(K, -0.292, -0.248, -0.236, -0.224, 1.54, 1.58, M.lamp, 0.004);
}
