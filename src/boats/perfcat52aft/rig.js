// Mast, boom, sails as they are stowed at anchor, and the standing and running rigging: white mast and boom (photos), mainsheet on a track along
// the after beam, self-tacking jib furled on the crossbeam, gennaker furled on the bowsprit. Air draft is published; the rest is estimated.

import * as THREE from 'three';
import { lerp } from '../../kit.js';
import { Y, sheer } from './lines.js';
import { V, cbox, beam, lathe, tube, paint, winch, block, line, coil } from '../perfcat50/parts.js';
import { COLLAR } from './helm.js';

const FOOT = [0, Y.fore, 9.4], TOP = 22.75, RAKE = 0.07;
const at = (h, ds = 0, t = 0) => [t, h, FOOT[2] - (h - FOOT[1]) * RAKE + ds];
const NECK = [0, 3.62, 9.12], CLEW = [0, 4.2, 1.75];

export function buildRig(K, M, X) {
  mast(K, M, X);
  boom(K, M, X);
  headsails(K, M, X);
}

function mast(K, M, X) {
  K.add(new THREE.CylinderGeometry(0.1, 0.14, 1, 18).scale(0.82, 1, 1.16).scale(1, TOP - FOOT[1], 1).applyMatrix4(
    new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(at(TOP)).sub(V(FOOT)).normalize())).setPosition(V(at((TOP + FOOT[1]) / 2)))), M.gel);
  for (const sd of [-1, 1]) K.rod(at(3.9, -0.16 - 0, sd * 0.0), at(22.3, -0.12, 0), 0.012, M.black, { seg: 4 });       // luff track on the after side
  lathe(K, [0, Y.fore, 9.4], [[0.27, 0], [0.27, 0.012], [0.21, 0.022], [0.19, 0.09], [0.165, 0.1]], M.black, 18);      // step and collar at the deck
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; K.rod([0.24 * Math.cos(a), Y.fore + 0.01, 9.4 + 0.24 * Math.sin(a)], [0.24 * Math.cos(a), Y.fore + 0.024, 9.4 + 0.24 * Math.sin(a)], 0.011, M.steel, { seg: 6 }); }

  // drilled plate round the mast at roof height, where the halyards and reefing lines turn aft
  const c = at(COLLAR.y);
  lathe(K, [0, COLLAR.y - 0.03, c[2]], [[0.15, 0], [0.31, 0], [0.31, 0.012], [0.15, 0.012]], M.black, 16); lathe(K, [0, COLLAR.y + 0.05, c[2]], [[0.15, 0], [0.27, 0], [0.27, 0.012], [0.15, 0.012]], M.black, 16);
  for (let k = 0; k < 10; k++) { const a = 0.25 * k + 0.35; K.rod([0.22 * Math.cos(a), COLLAR.y - 0.02, c[2] - 0.22 * Math.sin(a)], [0.22 * Math.cos(a), COLLAR.y + 0.052, c[2] - 0.22 * Math.sin(a)], 0.034, M.black, { seg: 10 }); }
  // halyards and reef lines come down the mast to that plate
  [['blue', 0.14, 19.5], ['teal', 0.175, 12.6], ['lime', -0.15, 16.2], ['red', -0.17, 10.6], ['white', 0.1, 21.2]].forEach(([col, t, h], i) => line(K, X, [[t, COLLAR.y + 0.06, c[2] + 0.02 - 0.035 * i], at(h, 0.02, t * 0.62)], col, 0.0055, 4));
  // winch, cleats and coiled tails on the mast, between deck and gooseneck
  for (const [sd, h] of [[1, 2.62], [-1, 2.78]]) { const m = at(h); lathe(K, [sd * 0.11, h, m[2]], [[0.07, 0], [0.066, 0.03], [0.046, 0.045], [0.044, 0.08], [0.058, 0.09]], M.black, 12, [sd, 0, 0]); lathe(K, [sd * 0.2, h, m[2]], [[0.058, 0], [0.06, 0.014], [0.02, 0.03], [0, 0.03]], M.steel, 12, [sd, 0, 0]); }
  for (const [sd, h, col] of [[1, 2.35, 'blue'], [-1, 2.45, 'lime']]) { const m = at(h); beam(K, [sd * 0.135, h - 0.08, m[2] - 0.04], [sd * 0.135, h + 0.08, m[2] - 0.05], 0.018, 0.03, [sd, 0, 0], M.black, 0.005); for (let k = 0; k < 3; k++) paint(K.add(new THREE.TorusGeometry(0.1 - 0.012 * k, 0.008, 5, 14).scale(0.55, 1.5, 1).rotateY(Math.PI / 2).translate(sd * (0.15 + 0.014 * k), h - 0.12, -(m[2] - 0.045)), X.deco), col); }

  // one pair of swept spreaders, radar on its bracket above them
  const hs = 10.9, sp = at(hs);
  for (const sd of [-1, 1]) {
    const tip = [sd * 1.15, 10.95, sp[2] - 0.6], ch = [sd * 3.84, sheer(6.95) + 0.05, 6.95];
    beam(K, [sd * 0.06, hs, sp[2] - 0.02], tip, 0.15, 0.035, [0, 1, 0], M.gel, 0.012);
    K.rod(tip, [tip[0], tip[1] + 0.03, tip[2]], 0.03, M.black, { seg: 8 });
    // shrouds and diamonds: dark fibre with steel turnbuckles at the deck
    for (const [h, d, r] of [[10.6, -0.06, 0.006], [20.4, 0.05, 0.008]]) {
      const b = [ch[0], ch[1] + 0.02, ch[2] + d], e = at(h), f = (k) => b.map((v, i) => lerp(v, e[i], k)), L = h - b[1];
      K.rod(f(0.42 / L), e, r, M.black, { seg: 5, open: true }); K.rod(b, f(0.12 / L), 0.008, M.steel, { seg: 6 }); K.rod(f(0.1 / L), f(0.34 / L), 0.015, M.steel, { seg: 8 }); K.rod(f(0.34 / L), f(0.44 / L), 0.011, M.black, { seg: 6 });
    }
    K.pipe([at(20.4), tip, at(2.6)], 0.006, M.black, { seg: 5 });
    lathe(K, at(hs - 0.42, -0.04, sd * 0.11), [[0.05, 0], [0.05, 0.035], [0, 0.04]], M.lamp, 8, [0, -1, 0]);              // deck lights under the spreaders
  }
  const rd = at(11.35, -0.62, -0.1);
  for (const t of [-0.07, 0.07]) beam(K, at(11.3, -0.08, t), [rd[0] + t, rd[1] - 0.02, rd[2]], 0.02, 0.03, [0, 1, 0], M.black);
  K.rod(at(10.98, -0.1), [rd[0], rd[1] - 0.03, rd[2] + 0.12], 0.014, M.black, { seg: 6 });
  lathe(K, rd, [[0.16, -0.02], [0.28, 0], [0.305, 0.06], [0.3, 0.13], [0.24, 0.2], [0.1, 0.235], [0, 0.24]], M.gel, 18);

  // masthead: crane, wind instrument, lights and aerial
  const m = at(TOP);
  beam(K, at(TOP - 0.03, -0.3), at(TOP - 0.03, 0.16), 0.09, 0.07, [0, 1, 0], M.black, 0.01);
  lathe(K, [0.02, TOP, m[2] - 0.05], [[0.035, 0], [0.035, 0.03], [0.028, 0.035], [0.028, 0.09], [0.034, 0.1], [0, 0.11]], M.lamp, 8);
  K.rod([0, TOP, m[2] + 0.1], [0, 22.92, m[2] + 0.32], 0.007, M.black, { seg: 5 }); K.rod([0, 22.92, m[2] + 0.32], [0, 23.05, m[2] + 0.32], 0.005, M.black, { seg: 5 });
  beam(K, [0, 23.01, m[2] + 0.22], [0, 23.01, m[2] + 0.46], 0.006, 0.03, [0, 1, 0], M.black); for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; K.rod([0, 22.93, m[2] + 0.32], [0.07 * Math.cos(a), 22.93, m[2] + 0.32 + 0.07 * Math.sin(a)], 0.012, M.black, { seg: 5 }); }
  K.rod([-0.05, TOP, m[2] - 0.2], [-0.05, 23.02, m[2] - 0.2], 0.006, M.gel, { seg: 5 });
}

// ------------------------------------------------------------- boom and bag

/** Mainsheet track on the after beam, the width of the cockpit. */
const TRACK = { s: 1.87, half: 1.3 };

function boom(K, M, X) {
  cbox(K, -TRACK.half - 0.05, TRACK.half + 0.05, TRACK.s - 0.022, TRACK.s + 0.022, 1.858, 1.895, M.black, 0.008);
  for (const t of [-TRACK.half - 0.03, TRACK.half + 0.03]) cbox(K, t - 0.03, t + 0.03, TRACK.s - 0.035, TRACK.s + 0.035, 1.858, 1.93, M.black, 0.01);
  K.as('car_main', () => { cbox(K, -0.09, 0.09, TRACK.s - 0.04, TRACK.s + 0.04, 1.893, 1.935, M.black, 0.01); block(K, M, [0, 1.98, TRACK.s], 0.05, [0, 0, 1]); }, { at: [0, 1.98, TRACK.s] });
  const B = (f, dy = 0, t = 0) => [t, lerp(NECK[1], CLEW[1], f) + dy, lerp(NECK[2], CLEW[2], f)];
  K.as('boom', () => {
    const side = [-1, 1];
    beam(K, B(0), B(1), 0.2, 0.25, [0, 1, 0], M.gel, 0.06);
    for (const sd of side) K.rod(B(0.02, 0.1, sd * 0.1), B(0.985, 0.1, sd * 0.1), 0.009, M.steel, { seg: 5 });              // track the bag slides in
    K.rod(B(0.002), [0, NECK[1] - 0.01, NECK[2] + 0.12], 0.05, M.black, { seg: 10 }); cbox(K, -0.07, 0.07, 9.12, 9.24, NECK[1] - 0.14, NECK[1] + 0.14, M.black, 0.02);   // gooseneck
    beam(K, B(1.0), B(1.014), 0.16, 0.2, [0, 1, 0], M.steel, 0.02); for (const sd of side) block(K, M, B(1.004, 0.02, sd * 0.06), 0.05);                       // outhaul and reef sheaves
    for (const f of [0.88, 0.962]) K.rod(B(f, -0.13, -0.07), B(f, -0.13, 0.07), 0.016, M.steel, { seg: 6 });
    for (const [f, c] of [[0.3, 'blue'], [0.46, 'red']]) line(K, X, [B(f, -0.128, 0.03), B(f + 0.2, -0.136, 0.03), B(0.95, -0.128, 0.03)], c, 0.005, 4);
  });

  // mainsail in its bag: high at the mast, falling to a point at the end of the boom
  const n = 14, rows = 12, hgt = (f) => 0.15 + 1.62 * Math.pow(1 - f, 1.5) + 0.05 * Math.sin(f * 19), wid = (f) => 0.2 - 0.07 * f;
  const sect = (f) => { // half round and full at the foot, drawn together at the zip
    const h = hgt(f), w = wid(f), out = [];
    for (let j = 0; j <= rows; j++) {
      const a = j / rows, side = a < 0.5 ? -1 : 1, v = 1 - Math.abs(2 * a - 1), full = Math.pow(Math.max(0, 1 - Math.pow(v, 2.2)), 0.7) * (0.72 + 0.5 * Math.sin(Math.min(1, v * 2.4) * Math.PI * 0.75));
      const b = B(f), sag = 0.018 * Math.sin(f * 41 + v * 7) + 0.012 * Math.sin(f * 23 - v * 11 * side);
      out.push(V([side * (w * full + (v > 0.96 ? 0 : sag)), b[1] + 0.075 + h * v, b[2] + 0.1 * v * (1 - f)]));
    }
    return out;
  };
  K.as('mainStow', () => {
    const fs = Array.from({ length: n + 1 }, (_, i) => 0.012 + 0.975 * (i / n)), P = fs.map(sect);
    // front: the bag closes round the fore side of the mast
    const nose = [0.45, 0.85].map((k, q) => P[0].map((p) => p.clone().multiply(new THREE.Vector3(k + 0.2, 1, 1)).add(new THREE.Vector3(0, 0, -(0.5 - 0.22 * q)))));
    K.grid([nose[0].map((p) => new THREE.Vector3(0, p.y, p.z - 0.05)), nose[0], nose[1], ...P, P[n].map((p) => new THREE.Vector3(0, p.y - 0.02, p.z + 0.03))], X.canvas, { face: [1, 0, 0] });
    const ridge = fs.map((f) => { const b = B(f); return [0, b[1] + 0.082 + hgt(f), b[2] + 0.1 * (1 - f)]; });
    tube(K, ridge, 0.011, M.black, { n: 26, seg: 5 });                                                                    // zip
    for (const f of [0.14, 0.34, 0.55, 0.76]) { // webbing straps down to the boom, and the lazy jacks above them
      const s = sect(f); for (const sd of [0, 1]) tube(K, s.slice(sd ? rows / 2 : 0, sd ? rows + 1 : rows / 2 + 1).map((p) => [p.x * 1.03, p.y, -p.z]), 0.006, M.black, { n: 8, seg: 4 });
    }
    for (const sd of [-1, 1]) {
      const jack = at(12.5, -0.1, sd * 0.07), fork = [sd * 0.2, 7.6, 6.9];
      K.rod(fork, jack, 0.004, M.rope, { seg: 4, open: true });
      for (const f of [0.34, 0.55, 0.76]) { const b = B(f); K.rod([sd * wid(f) * 0.95, b[1] + 0.12 + hgt(f) * 0.45, b[2]], fork, 0.004, M.rope, { seg: 4, open: true }); }
    }
    // mainsheet, from the end of the boom down to its car
    const a = B(0.95, -0.19), b = [0, 2.0, TRACK.s], d = (k, w) => a.map((v, i) => lerp(v, b[i], k) + (i === 0 ? w : 0));
    block(K, M, a, 0.05, [0, 0, 1]); for (const w of [-0.03, 0, 0.03]) line(K, X, [d(0.015, w), d(0.985, w)], w ? 'red' : 'white', 0.0065, 5);
    K.rod(B(1.005, 0.08), at(22.5, -0.28), 0.005, M.rope, { seg: 4, open: true });                                        // topping lift
  });
}

// --------------------------------------------------------------- headsails

/** Sail rolled on its stay: a slightly uneven roll with the wraps showing as a spiral. */
function furled(K, X, a, b, r, mat, dark, pitch = 0.5) {
  const A = V(a), B = V(b), L = A.distanceTo(B), n = Math.round(L / 0.55), seg = 8, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  const rad = (f) => r * (0.5 + 1.15 * Math.sin(Math.PI * Math.pow(f, 0.6)) ** 0.7 * 0.62), P = [];
  for (let i = 0; i <= n; i++) { const f = i / n, row = []; for (let j = 0; j <= seg; j++) { const t = (j / seg) * 2 * Math.PI; row.push(new THREE.Vector3(rad(f) * Math.cos(t), f * L, rad(f) * Math.sin(t)).applyQuaternion(q).add(A)); } P.push(row); }
  K.grid(P, mat, { flip: true });
  const m = Math.round((L / pitch) * 7), helix = [[], []];
  for (let i = 0; i <= m; i++) { const f = i / m, t = ((f * L) / pitch) * 2 * Math.PI, R = rad(f) * 1.06; for (const k of [0, 1]) { const v = new THREE.Vector3(R * Math.cos(t), Math.min(L, f * L + k * 0.026), R * Math.sin(t)).applyQuaternion(q).add(A); helix[k].push([v.x, v.y, -v.z]); } }
  paint(K.band(helix[0], helix[1], X.deco, {}), dark); paint(K.band(helix[1], helix[0], X.deco, {}), dark);
}

function headsails(K, M, X) {
  // self-tacking jib: its sun strip outside when rolled up, black drum at the foot, clew patch standing out
  const tack = [0, 1.84, 14.8], hound = at(20.4), J = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
  K.rod(tack, J(0.06), 0.011, M.black, { seg: 6 }); K.rod(J(0.94), hound, 0.007, M.black, { seg: 5 });
  K.rod(J(0.004), J(0.012), 0.1, M.black, { seg: 14 }); K.rod(J(0.012), J(0.02), 0.07, M.black, { seg: 14 }); K.rod(J(0.02), J(0.027), 0.1, M.black, { seg: 14 }); K.rod(J(0.027), J(0.045), 0.04, M.black, { seg: 10 });
  K.as('jibStow', () => {
    furled(K, X, J(0.045), J(0.95), 0.075, X.canvas, 'shadow');
    const c = J(0.2), d = [c[0], c[1] + 0.55, c[2] - 0.2];
    K.band([[0, c[1] + 0.75, c[2] - 0.33], [0.03, c[1] + 0.3, c[2] - 0.15], [0, c[1] - 0.1, c[2] + 0.02]], [[0, d[1] + 0.02, d[2] - 0.2], [-0.02, c[1] + 0.05, c[2] - 0.42], [0, c[1] - 0.14, c[2] - 0.02]], X.canvas, {});
    const e = [0, c[1] + 0.0, c[2] - 0.42]; block(K, M, e, 0.035, [1, 0, 0]);
    line(K, X, [e, [0, 2.06, 9.82]], 'blue', 0.006); line(K, X, [[e[0], e[1] - 0.03, e[2] - 0.02], [0.03, 2.05, 9.74]], 'blue', 0.006);   // sheet, down to the car on the curved track
  });
  // furling line along the port side of the longeron
  line(K, X, [[-0.1, 1.88, 14.8], [-0.17, 1.845, 13.0], [-0.17, 1.845, 10.8], [-0.4, 1.98, 10.5]], 'dark', 0.006);

  // gennaker, furled on its own stay from the bowsprit to the masthead
  const st = [0, 1.83, 15.85], sh = at(21.9, 0.12), S = (f) => st.map((v, i) => v + (sh[i] - v) * f);
  K.as('jibStow_gennaker', () => {
    K.rod(S(0), S(0.012), 0.016, M.steel, { seg: 6 }); K.rod(S(0.008), S(0.014), 0.085, M.black, { seg: 14 }); K.rod(S(0.014), S(0.026), 0.03, M.black, { seg: 8 });
    furled(K, X, S(0.024), S(0.975), 0.062, M.gel, 'fog', 0.6); K.rod(S(0.974), sh, 0.012, M.black, { seg: 6 });
    line(K, X, [[0.085, 1.98, 15.76], [0.15, 1.83, 14.9], [0.17, 1.85, 14.6], [0.17, 1.85, 10.8], [0.3, 1.98, 10.5]], 'teal', 0.006);
  });
}
