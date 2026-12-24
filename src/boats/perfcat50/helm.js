// The swinging helm: one wheel on an arm, swinging between the raised helm outside and the lower one
// under the hardtop. Arrangement and fittings from the lower-helm, helm-dash and upper-helm-winches
// photos of the BoatMart review and nos. 13, 15, 17, 20, 26, 27 of the designer's gallery (NOTES.md).
// Sizes that no drawing gives are scaled from those photos, about +/- 5 cm.

import * as THREE from 'three';
import { Y, Dr, sheer, roofTop, roofLow } from './lines.js';
import { range } from './hull.js';
import { V, cbox, beam, lathe, tube, round, rect, slab, paint, decal, winch, pad, coil, line, seam } from './parts.js';

const BH = 5.38, HUB = [1.87, 2.58], WS = 4.83, R = 0.43;   // the arm turns about t 1.9, y 1.78: swung down, the hub comes to t 1.05, y 1.75

export function buildHelms(K, M, X, { door = [-0.62, 0.42] } = {}) {
  platform(K, M, X);
  lowerHelm(K, M, X, (door[0] + door[1]) / 2);
  upperHelm(K, M, X);
  seatPod(K, M, X);
  wheel(K, M, X);
  lines(K, M, X);
}

// ------------------------------------------------------------ raised platform

function platform(K, M, X) {
  const y = Y.sole, f = Y.helm;
  // steps up to the upper helm, and its foot well at side-deck height
  cbox(K, 1.28, 1.55, 4.42, 5.02, y - 0.02, 1.33, M.gel, 0.02); K.quad([[1.295, 1.333, 4.435], [1.55, 1.333, 4.435], [1.55, 1.333, 5.005], [1.295, 1.333, 5.005]], M.nonskid, { walk: true, face: [0, 1, 0] });
  K.box(1.55, 1.85, 3.78, BH, y, 1.66, M.gel); K.quad([[1.565, 1.663, 4.4], [1.85, 1.663, 4.4], [1.85, 1.663, BH], [1.565, 1.663, BH]], M.nonskid, { walk: true, face: [0, 1, 0] });
  K.rod([1.555, 1.652, 3.78], [1.555, 1.652, BH], 0.0125, M.gel, { seg: 8 });
  K.quad([[1.85, 1.6, 3.78], [1.85, 1.6, BH], [1.85, f, BH], [1.85, f, 3.78]], M.gel, { face: [-1, 0, 0] });
  K.rod([1.86, f - 0.012, 3.78], [1.86, f - 0.012, BH], 0.0125, M.gel, { seg: 8 });
  K.quad([[1.85, 1.78, 3.78], [2.97, 1.78, 3.78], [2.97, f, 3.78], [1.85, f, 3.78]], M.gel, { face: [0, 0, 1] });
  K.rod([1.85, f - 0.012, 3.79], [2.97, f - 0.012, 3.79], 0.0125, M.gel, { seg: 8 });
  const hs = range(3.78, BH, 0.4);
  K.band(hs.map((s) => [1.85, f, s]), hs.map((s) => [Dr(s), f, s]), M.nonskid, { walk: true, face: [0, 1, 0] });
  K.band(hs.map((s) => [Dr(s), sheer(s), s]), hs.map((s) => [Dr(s), f, s]), M.gel2, { face: [1, 0, 0] });
  // locker door let into the side of the box, with its two latches
  seam(K, X, (a, b) => [1.547, b, a], 3.9, 4.36, 1.1, 1.56, [-1, 0, 0]);
  for (const s of [4.02, 4.24]) cbox(K, 1.536, 1.55, s - 0.03, s + 0.03, 1.5, 1.53, M.steel, 0.005);
  // the tail of the yellow line lies on the platform (lower-helm photo)
  coil(K, X, [2.62, f, 5.0], 0.13, 'yellow', 4);
}

// ----------------------------------------------------------------- lower helm

function lowerHelm(K, M, X, doorway) {
  const y = Y.sole;
  // seat: moulded box with a toe recess and a drawer, split cushion and low back
  K.box(0.7, 1.55, 3.74, 4.3, y, y + 0.09, M.black);
  cbox(K, 0.66, 1.55, 3.7, 4.36, y + 0.09, 1.6, M.gel, 0.025);
  seam(K, X, (a, b) => [a, b, 4.3625], 0.76, 1.45, y + 0.2, 1.48, [0, 0, -1]); cbox(K, 1.03, 1.18, 4.36, 4.375, 1.36, 1.385, M.black, 0.006);
  seam(K, X, (a, b) => [0.6575, b, a], 3.8, 4.26, y + 0.2, 1.48, [-1, 0, 0]);
  pad(K, X, 0.67, 1.54, 3.9, 4.4, 1.6, 1.72); pad(K, X, 0.67, 1.54, 3.72, 3.91, 1.66, 2.06, X.pewter, { upright: '-s' });
  tube(K, [[0.75, 1.3, 4.35], [0.75, 1.3, 4.53], [0.8, 1.3, 4.57], [1.22, 1.3, 4.57], [1.27, 1.3, 4.53], [1.27, 1.3, 4.35]], 0.016, M.black, { n: 20, seg: 8 });

  // console: white moulding, gloss black dash, two open shelves below it
  const t0 = 0.6, t1 = 1.53, b0 = 0.665, b1 = 1.475;
  const side = [[5.37, y], [5.07, y], [5.045, 1.72], [5.06, 1.79], [5.315, 1.962], [5.37, 1.962]];
  for (const [a, b] of [[t0, b0], [b1, t1]]) slab(K, 'sy', round(side, 0.035, 2), a, b, M.gel, { bevel: 0.012 });
  K.box(b0, b1, 5.06, 5.37, y, y + 0.07, M.gel); cbox(K, b0 - 0.01, b1 + 0.01, 5.31, 5.37, 1.9, 1.962, M.gel, 0.012);
  const C1 = [1.385, 1.64], C2 = [1.12, 1.345], fr = (c) => round(rect(b0 + 0.045, b1 - 0.045, c[0], c[1]), 0.02, 2);
  slab(K, 'ty', rect(b0, b1, y + 0.07, 1.762), 5.058, 5.075, M.appliance, { holes: [fr(C1), fr(C2)] });
  for (const [a, b] of [C1, C2]) { // the shelves themselves
    const l = b0 + 0.04, r = b1 - 0.04;
    K.quad([[l, a, 5.3], [r, a, 5.3], [r, b, 5.3], [l, b, 5.3]], M.black, { face: [0, 0, 1] }); K.quad([[l, a, 5.07], [r, a, 5.07], [r, a, 5.3], [l, a, 5.3]], M.black, { face: [0, 1, 0] }); K.quad([[l, b, 5.07], [r, b, 5.07], [r, b, 5.3], [l, b, 5.3]], M.black, { face: [0, -1, 0] });
    for (const [u, d] of [[l, 1], [r, -1]]) K.quad([[u, a, 5.07], [u, b, 5.07], [u, b, 5.3], [u, a, 5.3]], M.black, { face: [d, 0, 0] });
  }
  paint(cbox(K, 0.84, 0.9, 5.12, 5.17, C1[0], C1[0] + 0.045, X.deco, 0.01), 'yellow'); paint(cbox(K, 0.93, 0.99, 5.13, 5.18, C1[0], C1[0] + 0.045, X.deco, 0.01), 'citrus');

  // the dash: everything sits on a plane leaning 34 degrees; u = along t, v = up the slope, h = off it
  const A = [5.066, 1.764], B = [5.318, 1.934], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ds = (B[0] - A[0]) / L, dy = (B[1] - A[1]) / L;
  const P = (u, v, h = 0) => [u, A[1] + dy * v + ds * h, A[0] + ds * v - dy * h], face = [0, ds, dy], off = [0, ds, -dy];   // face: world normal; off: the same in boat axes
  K.quad([P(b0, 0), P(b1, 0), P(b1, L), P(b0, L)], M.appliance, { face });
  const raise = (u0, u1, v0, v1, h, mat) => K.add(new THREE.BoxGeometry(1, 1, 1).scale(u1 - u0, h, v1 - v0).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, ds, dy), new THREE.Vector3(0, -dy, ds)).setPosition(V(P((u0 + u1) / 2, (v0 + v1) / 2, h / 2)))), mat);
  const glassOn = (u0, u1, v0, v1, h, kind) => K.quad([P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h)], X.screen, { face, screen: kind });
  const pic = (name, u0, u1, v0, v1, h) => decal(K, X, name, P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h));
  raise(0.69, 1.005, 0.045, 0.255, 0.014, M.black); glassOn(0.71, 0.955, 0.062, 0.238, 0.0155, 'chart');            // plotter, with its buttons and knob
  lathe(K, P(0.98, 0.205, 0.014), [[0.013, 0], [0.012, 0.014], [0, 0.015]], M.black, 10, off); for (let k = 0; k < 4; k++) raise(0.973, 0.987, 0.07 + k * 0.03, 0.088 + k * 0.03, 0.017, M.darkGlass);
  raise(1.03, 1.135, 0.045, 0.255, 0.012, M.black); glassOn(1.037, 1.128, 0.058, 0.244, 0.0135, 'wind');              // upright wind and data display
  raise(1.16, 1.25, 0.155, 0.25, 0.016, M.black); pic('keypad', 1.163, 1.247, 0.158, 0.247, 0.0175);                  // engine displays, one per engine
  raise(1.348, 1.45, 0.15, 0.25, 0.016, M.black); pic('keypad', 1.351, 1.447, 0.153, 0.247, 0.0175);
  raise(1.263, 1.335, 0.2, 0.25, 0.008, M.black); pic('rockers', 1.265, 1.333, 0.201, 0.249, 0.0095);
  const ring = (u, v, r, pics) => { lathe(K, P(u, v, 0), [[r, 0], [r, 0.008], [r * 0.82, 0.012]], M.steel, 16, off); const q = r * 0.8; pic(pics, u - q, u + q, v - q, v + q, 0.0105); };
  ring(1.302, 0.098, 0.05, 'dial');                                                                                  // battery gauge in its steel ring
  for (const u of [1.18, 1.222]) ring(u, 0.112, 0.016, 'dial');
  raise(1.19, 1.225, 0.045, 0.075, 0.012, M.black);
  for (const [u, c] of [[1.375, 'dark'], [1.4, 'dark'], [1.425, 'red'], [1.45, 'red']]) paint(raise(u - 0.01, u + 0.01, 0.055, 0.1, 0.012, X.deco), c);
  K.rod([b0, 1.764, 5.062], [b1, 1.764, 5.062], 0.009, M.black, { seg: 8 });

  // mat with cut-out slots in the doorway
  decal(K, X, 'helmmat', ...[[-0.4, 4.86], [0.5, 4.86], [0.5, 5.31], [-0.4, 5.31]].map(([t, s]) => [doorway + t, y + 0.013, s]));
}

// ----------------------------------------------------------------- upper helm

const cabinIn = (y) => 2.88 - 0.14 * Math.max(0, (y - 2.05) / 0.85) - 0.06;   // inner face of the cabin side

function upperHelm(K, M, X) {
  const f = Y.helm;
  // moulded console under the forward edge of the opening
  const prof = [[5.14, f - 0.01], [5.12, 2.2], [5.115, 2.45], [5.09, 2.62], [5.05, 2.78], [5.035, 2.9], [5.035, null]];
  const cols = [1.72, 1.76, 1.95, 2.2, 2.45, 2.7, null];
  K.grid(prof.map(([s, y0]) => cols.map((c, j) => { const y = y0 ?? roofLow(c ?? 2.72, s) + 0.03, t = c ?? cabinIn(y) + 0.02; return V([t, y, s + (j === 0 ? 0.05 : 0)]); })), M.gel2, { face: [0, 0, 1] });
  K.band(prof.map(([s, y0]) => [1.72, y0 ?? roofLow(1.72, s) + 0.03, s + 0.05]), prof.map(([, y0]) => [1.72, y0 ?? roofLow(1.72, 5.38) + 0.03, BH + 0.01]), M.gel2, { face: [-1, 0, 0] });
  K.quad([[1.73, 2.9, 5.0335], [cabinIn(2.94) + 0.015, 2.9, 5.0335], [cabinIn(2.94) + 0.015, 2.94, 5.0335], [1.73, 2.94, 5.0335]], M.black, { face: [0, 0, 1] });   // dark band along the top of the console

  // switch recess at the top: two rockers, the autopilot pad and a square display
  const box = (u0, u1, y0, y1, h, mat) => slab(K, 'ty', round(rect(u0, u1, y0, y1), 0.012, 2), 5.085 - h, 5.085, mat);
  box(2.05, 2.62, 2.615, 2.8, 0.048, M.black);
  const onFace = (name, u0, u1, y0, y1) => decal(K, X, name, [u0, y0, 5.0345], [u1, y0, 5.0345], [u1, y1, 5.0345], [u0, y1, 5.0345]);
  onFace('rockers', 2.08, 2.17, 2.655, 2.765); onFace('keypad', 2.2, 2.3, 2.645, 2.775);
  box(2.34, 2.5, 2.635, 2.785, 0.06, M.black); K.quad([[2.35, 2.645, 5.0235], [2.49, 2.645, 5.0235], [2.49, 2.775, 5.0235], [2.35, 2.775, 5.0235]], X.screen, { face: [0, 0, 1], screen: 'num' });
  ['red', 'dark'].forEach((c, k) => paint(lathe(K, [2.56, 2.67 + 0.075 * k, 5.037], [[0.014, 0], [0.013, 0.012], [0, 0.014]], X.deco, 8, [0, 0, -1]), c));
  // lock knobs and levers behind the wheel, grab handle under the console lip
  for (const [t, y] of [[2.2, 2.36], [2.42, 2.3]]) { K.rod([t, y, 5.14], [t, y, 5.07], 0.014, M.black, { seg: 8 }); K.rod([t, y, 5.075], [t + 0.07, y + 0.015, 5.06], 0.009, M.black, { seg: 6 }); }
  tube(K, [[2.08, 2.5, 5.11], [2.08, 2.5, 5.04], [2.12, 2.5, 5.02], [2.5, 2.5, 5.02], [2.54, 2.5, 5.04], [2.54, 2.5, 5.11]], 0.011, M.black, { n: 16, seg: 6 });

  // engine controls on a moulded post between the galley window and the wheel, VHF handset beside them
  slab(K, 'sy', round([[5.39, 1.64], [5.15, 1.64], [5.16, 2.2], [5.1, 2.29], [5.1, 2.33], [5.39, 2.42]], 0.03, 2), 1.5, 1.74, M.gel, { bevel: 0.016 });
  decal(K, X, 'labels', [1.56, 1.96, 5.1535], [1.68, 1.96, 5.1535], [1.68, 2.12, 5.1565], [1.56, 2.12, 5.1565]);
  slab(K, 'sy', round([[5.13, 2.335], [5.3, 2.385], [5.3, 2.425], [5.255, 2.47], [5.19, 2.46], [5.13, 2.37]], 0.015, 2), 1.555, 1.675, M.black, { bevel: 0.01, steps: 1 });
  for (const [t, d] of [[1.55, 0], [1.68, 0.035]]) { // twin levers
    lathe(K, [t + (t < 1.6 ? -0.006 : 0.006), 2.425, 5.22], [[0.028, 0], [0.026, 0.012], [0, 0.014]], M.steel, 12, [t < 1.6 ? -1 : 1, 0, 0]);
    beam(K, [t, 2.425, 5.22], [t, 2.535, 5.2 + d], 0.016, 0.03, [0, 0, -1], M.steel, 0.006);
    K.rod([t - 0.005, 2.545, 5.2 + d], [t + (t < 1.6 ? 0.055 : -0.055), 2.545, 5.2 + d], 0.015, M.black, { seg: 8 });
  }
  cbox(K, 1.565, 1.625, 5.335, 5.378, 2.56, 2.72, M.black, 0.012); cbox(K, 1.575, 1.615, 5.325, 5.34, 2.66, 2.7, M.darkGlass, 0.004);
  tube(K, Array.from({ length: 25 }, (_, k) => { const a = (k / 24) * Math.PI * 12, h = k / 24; return [1.595 + 0.012 * Math.cos(a) + 0.05 * Math.sin(h * Math.PI), 2.56 - 0.17 * Math.sin(h * Math.PI) - 0.05 * h, 5.35 + 0.012 * Math.sin(a)]; }), 0.0035, M.black, { n: 48, seg: 4 });

  // plotter pod standing on the roof just inboard of the opening (aerial and no. 15)
  const z = roofTop(1.36, 5.14), lean = 0.045;
  slab(K, 'sy', round([[5.06, z - 0.02], [5.04 + lean * 0.2, z + 0.27], [5.16, z + 0.29], [5.34, z + 0.03], [5.36, z - 0.02]], 0.035, 3), 1.15, 1.57, M.gel, { bevel: 0.02 });
  slab(K, 'ty', round(rect(1.175, 1.545, z + 0.035, z + 0.262), 0.014, 2), 5.034, 5.06, M.black, { bevel: 0.004, steps: 1 });
  K.quad([[1.195, z + 0.055, 5.0325], [1.5, z + 0.055, 5.0325], [1.5, z + 0.245, 5.0325], [1.195, z + 0.245, 5.0325]], M.appliance, { face: [0, 0, 1], screen: 'chart' });
  lathe(K, [1.522, z + 0.215, 5.034], [[0.011, 0], [0.01, 0.012], [0, 0.013]], M.black, 8, [0, 0, -1]);

  // black runners of the sliding lid along the edges of the opening
  for (const t of [1.1, 1.13]) K.box(t, t + 0.014, 2.72, 5.0, roofTop(1.1, 4) - 0.004, roofTop(1.1, 4) + 0.018, M.black);
}

// ----------------------------------------------------------------- upper seat

function seatPod(K, M, X) {
  const f = Y.helm;
  for (const t of [1.94, 2.38]) { // columns with bolted flanges
    lathe(K, [t, f, 4.06], [[0.135, 0], [0.135, 0.014], [0.09, 0.024], [0.076, 0.05], [0.076, 0.4], [0.1, 0.47]], M.gel, 18);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + 0.3; K.rod([t + 0.112 * Math.cos(a), f + 0.012, 4.06 + 0.112 * Math.sin(a)], [t + 0.112 * Math.cos(a), f + 0.022, 4.06 + 0.112 * Math.sin(a)], 0.009, M.steel, { seg: 6 }); }
  }
  const a = 1.5, b = 2.6, r = 0.035;
  slab(K, 'ts', round([[a, 3.8], [b, 3.8], [b, 4.36], [b - 0.1, 4.43], [a + 0.1, 4.43], [a, 4.36]], r, 3), 2.455, 2.565, M.gel, { bevel: 0.03 });           // shell
  K.box(a + 0.09, b - 0.09, 3.9, 4.34, 2.448, 2.456, M.black);
  const pane = round(rect(a + 0.13, b - 0.13, 2.74, 2.965), 0.04, 3);
  slab(K, 'ty', round([[a, 2.47], [b, 2.47], [b, 3.14], [b - 0.1, 3.23], [a + 0.1, 3.23], [a, 3.14]], 0.08, 4), 3.8, 3.86, M.gel, { holes: [pane], bevel: 0.014 });   // back, with its window
  K.quad([[a + 0.12, 2.73, 3.83], [b - 0.12, 2.73, 3.83], [b - 0.12, 2.975, 3.83], [a + 0.12, 2.975, 3.83]], M.glass, { face: [0, 0, 1] });
  for (const t of [a, b - 0.045]) { // sides, sloping down to the arm rests
    slab(K, 'sy', round([[3.81, 2.48], [4.4, 2.48], [4.41, 2.74], [4.14, 2.8], [3.98, 3.16], [3.81, 3.21]], 0.05, 3), t, t + 0.045, M.gel, { bevel: 0.012, holes: [round([[3.88, 2.76], [4.07, 2.76], [3.95, 3.04], [3.88, 3.06]], 0.03, 2)] });
    K.quad([[t + 0.022, 2.75, 3.87], [t + 0.022, 2.75, 4.08], [t + 0.022, 3.05, 3.96], [t + 0.022, 3.07, 3.87]], M.glass, { face: [-1, 0, 0] });
  }
  for (const [u, v] of [[a + 0.06, (a + b) / 2 - 0.004], [(a + b) / 2 + 0.004, b - 0.06]]) { pad(K, X, u, v, 3.95, 4.42, 2.56, 2.665); pad(K, X, u, v, 3.865, 3.935, 2.985, 3.185, X.pewter, { upright: '-s', r: 0.03 }); }
  pad(K, X, a + 0.06, b - 0.06, 3.865, 3.95, 2.62, 2.735, X.pewter, { upright: '-s', r: 0.03 });
  // folding foot rest on its strut
  cbox(K, 1.96, 2.38, 4.36, 4.52, 2.205, 2.225, M.gel, 0.008); for (const t of [2.0, 2.34]) K.rod([t, 2.205, 4.46], [t, 2.06, 4.13], 0.011, M.gel, { seg: 6 });
  // yellow line over the arm rest
  line(K, X, [[1.495, 2.75, 4.2], [1.49, 2.5, 4.24], [1.485, 2.24, 4.3], [1.49, 2.12, 4.38], [1.5, 2.3, 4.42], [1.495, 2.72, 4.36]], 'yellow', 0.006);
}

// ------------------------------------------------------------------ the wheel

function wheel(K, M, X) {
  const [ht, hy] = HUB;
  // arm: a tapering white moulding from its pivot at the platform edge up to the hub
  const a = []; for (let k = 0; k <= 8; k++) { const q = (k / 8) * Math.PI; a.push([ht + 0.085 * Math.cos(q), hy + 0.085 * Math.sin(q)]); }
  slab(K, 'ty', [[1.76, 1.8], [1.79, 1.7], [2.0, 1.7], [2.04, 1.8], [2.04, 2.06], [1.975, 2.3], ...a, [1.79, 2.3], [1.76, 2.06]], 4.93, 5.03, M.gel, { bevel: 0.022, steps: 3 });
  cbox(K, 1.79, 2.02, 5.0, 5.16, 2.0, 2.26, M.gel, 0.03);                                                                // its housing, against the console
  lathe(K, [1.9, 1.86, 4.932], [[0.06, 0], [0.058, 0.014], [0.03, 0.02], [0, 0.02]], M.black, 14, [0, 0, -1]);             // pivot cap
  K.rod([1.9, 2.12, 4.935], [1.9, 2.12, 4.9], 0.016, M.steel, { seg: 8 }); K.rod([1.9, 2.12, 4.9], [1.9, 2.12, 4.885], 0.026, M.black, { seg: 10 });   // plunger that locks the arm
  lathe(K, [ht, hy, 4.935], [[0.07, 0], [0.066, 0.03], [0.05, 0.045]], M.black, 14, [0, 0, -1]);
  K.as('wheel', () => { // three spokes, each forking a little past half way out
    K.add(new THREE.TorusGeometry(R, 0.0155, 8, 48).translate(ht, hy, -WS), M.black);
    const at = (rad, ang, ds = 0) => [ht + rad * Math.sin(ang), hy + rad * Math.cos(ang), WS + ds];
    for (let k = 0; k < 3; k++) {
      const q = (k * 2 * Math.PI) / 3 + 0.35;
      beam(K, at(0.03, q, 0.02), at(0.235, q, 0.006), 0.026, 0.011, [0, 0, -1], M.black, 0.004);
      for (const d of [-0.36, 0.36]) beam(K, at(0.228, q, 0.006), at(R - 0.004, q + d), 0.018, 0.01, [0, 0, -1], M.black, 0.004);
    }
    lathe(K, [ht, hy, WS + 0.07], [[0.045, 0], [0.045, 0.04], [0.04, 0.058]], M.black, 14, [0, 0, -1]);
    lathe(K, [ht, hy, WS + 0.012], [[0.034, 0], [0.033, 0.01], [0.022, 0.016], [0.022, 0.034], [0.012, 0.04], [0, 0.04]], M.steel, 14, [0, 0, -1]);
    paint(K.add(new THREE.TorusGeometry(0.0175, 0.004, 5, 12).translate(...V(at(R, 0.35)).toArray()), X.deco), 'white');                        // king-spoke mark
  }, { at: [ht, hy, WS], r: R });
}

// ------------------------------------------------- winches, clutches and lines

/** Plate round the mast at roof height, with its turning blocks; the lines leave it for the helm (mast-winch-array). */
export const COLLAR = { y: 3.07, s: 9.22 };

function lines(K, M, X) {
  const wt = [1.74, 2.06, 2.38], rope = ['pink', 'teal', 'blue'], up = (t, s, h) => [t, roofTop(t, s) + h, s];
  const colours = [['blue', 'teal', 'red', 'white'], ['yellow', 'blue', 'lime', 'teal'], ['red', 'white', 'blue', 'yellow']];
  wt.forEach((t, i) => {
    const z = roofTop(t, 5.34);
    lathe(K, [t, z - 0.03, 5.34], [[0.15, 0], [0.145, 0.04], [0.125, 0.052], [0, 0.052]], M.gel, 18);
    winch(K, M, X, [t, z + 0.02, 5.34], 1.18, rope[i]);
    // rope tail well just aft of each winch
    slab(K, 'ts', round(rect(t - 0.1, t + 0.1, 5.04, 5.16), 0.02, 2), z - 0.03, z + 0.013, M.black, { holes: [round(rect(t - 0.085, t + 0.085, 5.055, 5.145), 0.015, 2)] });
    K.box(t - 0.088, t + 0.088, 5.052, 5.148, z - 0.03, z + 0.008, M.black);
    coil(K, X, [t - 0.01, z + 0.008, 5.1], 0.034, rope[i], 3);
    // bank of four clutches
    for (let k = 0; k < 4; k++) {
      const u = t - 0.072 + 0.048 * k, y = roofTop(u, 5.75);
      cbox(K, u - 0.02, u + 0.02, 5.66, 5.83, y - 0.01, y + 0.045, M.black, 0.01); beam(K, [u, y + 0.05, 5.69], [u, y + 0.066, 5.81], 0.026, 0.014, [0, 1, 0], M.black);
      const n = i * 4 + k, e = [0.36 + n * 0.05, 8.12], m = [0.1 + n * 0.012, COLLAR.y + 0.03 + 0.012 * (n % 3), COLLAR.s - 0.16];
      line(K, X, [up(u, 5.83, 0.026), up(u + (e[0] - u) * 0.36, 6.65, 0.03), up(u + (e[0] - u) * 0.76, 7.55, 0.03), up(e[0], e[1], 0.028), up(0.2 + n * 0.028, 8.7, 0.03), m], colours[i][k], 0.0055, 4);
      if (k === i) line(K, X, [up(u, 5.67, 0.026), [t - 0.06, z + 0.14, 5.36]], colours[i][k], 0.0055, 4);
    }
    cbox(K, t - 0.1, t + 0.1, 5.84, 5.87, roofTop(t, 5.8) - 0.01, roofTop(t, 5.8) + 0.04, M.black, 0.008);             // fairlead bar
  });
  strip2(K, M, [up(0.3, 8.12, 0.03), up(0.66, 8.12, 0.03), up(0.97, 8.12, 0.03)]);                                     // the organiser on the fore part of the roof
}
const strip2 = (K, M, pts) => { for (let i = 0; i + 1 < pts.length; i++) beam(K, pts[i], pts[i + 1], 0.045, 0.06, [0, 1, 0], M.black, 0.01); };
