// Monohull 26, sport deck gear, after the class's standard building specification (Monohull 26, sport class, 2013) and the
// builder's specification sheet (builder, 2024): bow pulpit, six stanchions and a single lifeline,
// split stern pulpits; the two primary winches with their cam cleats; jib tracks and cars;
// halyards and control lines led aft over the cabin top to clutches; the vang's swivel cleats;
// furler and tack lines; the bowsprit's launch line; the forehatch on the cabin trunk; the
// cockpit's centreline footrest, traveller controls, swivel mainsheet cleat, spinnaker sheet
// blocks and backstay cleats; and the outboard on the transom.

import * as THREE from 'three';
import { Do, sheer, deckY, roofY, trunkHalf, cockHalf, Y, S } from './lines.js';
import { block, buildOutboard, spritY } from './rig.js';

const RAIL = 0.45;   // stanchion and pulpit height above the sheer (pub: class spec, 450 mm)

export function buildGear(K, M, C) {
  const walk = { walk: true }, edge = (s) => Do(s) - 0.035, dy = (s, t) => deckY(s, Math.abs(t));
  const rope = (pts, mat = M.rope, r = 0.004) => K.pipe(pts, r, mat, { seg: 6 });

  // ---- small fittings
  /** Cam cleat on a level surface; along: the direction the line runs ('s' or 't'). */
  const cam = (t, y, s, along = 's') => {
    const [dt, ds] = along === 's' ? [0.022, 0.035] : [0.035, 0.022];
    K.box(t - dt, t + dt, s - ds, s + ds, y, y + 0.01, M.black);
    for (const k of [-1, 1]) {
      const p = along === 's' ? [t + k * 0.011, y + 0.01, s + 0.006] : [t + 0.006, y + 0.01, s + k * 0.011];
      K.rod(p, [p[0], p[1] + 0.022, p[2]], 0.009, M.black, { seg: 8 });
    }
  };
  /** Cam cleat on a wall facing along n = [nt, ns] (unit, horizontal), the line running along the wall. */
  const camWall = (t, y, s, nt, ns) => {
    const b = (u0, u1, v0, v1, y0, y1) => K.box(t + nt * u0 + ns * v0, t + nt * u1 + ns * v1, s + ns * u0 + nt * v0, s + ns * u1 + nt * v1, y0, y1, M.black);
    b(0.002, 0.014, -0.035, 0.035, y - 0.022, y + 0.022);
    for (const k of [-1, 1]) K.rod([t + nt * 0.012, y + k * 0.011, s + ns * 0.012], [t + nt * 0.034, y + k * 0.011, s + ns * 0.034], 0.009, M.black, { seg: 8 });
  };
  /** Bullseye fairlead on deck. */
  const eye = (t, s) => { const y = dy(s, t); K.rod([t, y, s], [t, y + 0.025, s], 0.018, M.black, { seg: 10 }); };

  // ---- bow pulpit, stanchions, single lifeline and the two stern pulpits (pub: 450 mm, 1 in tubes)
  const stanchion = (t, s, top = sheer(s) + RAIL) => {
    const y = dy(s, t);
    K.rod([t, y, s], [t, y + 0.015, s], 0.03, M.steel, { seg: 10 });
    K.rod([t, y, s], [t, top, s], 0.0127, M.steel, { r2: 0.011, seg: 8 });
    return [t, top, s];
  };
  const pul = (sd) => [[sd * 0.58, 6.95], [sd * 0.42, 7.4], [sd * 0.26, 7.72], [sd * 0.12, 7.9], [0, 7.94]].map(([t, s]) => [t, sheer(s) + RAIL, s]);
  for (const sd of [-1, 1]) {
    // pulpit: top rail round the stem and well forward of the forestay, a mid-height bar across the front, legs
    K.pipe(pul(sd), 0.0127, M.steel, { seg: 8 });
    K.pipe([[sd * 0.4, sheer(7.4) + 0.22, 7.4], [sd * 0.25, sheer(7.72) + 0.22, 7.72], [sd * 0.11, sheer(7.88) + 0.22, 7.88], [0, sheer(7.91) + 0.22, 7.91]], 0.011, M.steel, { seg: 8 });
    stanchion(sd * 0.58, 6.95, pul(sd)[0][1]);
    stanchion(sd * 0.25, 7.72, pul(sd)[2][1]);
    // stanchions and the lifeline from the pulpit to the stern pulpit
    const st = [5.6, 3.85, 2.0].map((s) => stanchion(sd * (Do(s) - 0.075), s));
    // stern pulpits, one each quarter, open in the middle for the backstay and the tiller
    const q = [[sd * (Do(0.62) - 0.075), 0.62], [sd * (Do(0.06) - 0.085), 0.07], [sd * 0.3, 0.07]].map(([t, s]) => [t, sheer(s) + RAIL, s]);
    K.pipe(q, 0.0127, M.steel, { seg: 8 });
    for (const [t, , s] of q) stanchion(t, s, sheer(s) + RAIL);
    K.pipe([[q[0][0], sheer(0.62) + 0.22, 0.62], [q[1][0], sheer(0.07) + 0.22, 0.07], [sd * 0.3, sheer(0.07) + 0.22, 0.07]], 0.01, M.steel, { seg: 8 });
    rope([pul(sd)[0], ...st, q[0]].map(([t, y, s]) => [t, y - 0.004, s]), M.steel, 0.0025);
    // gennaker sheet blocks: ratchet blocks on stand-up springs at the mid-cockpit stanchion base, plain blocks aft
    const fb = [sd * (Do(2.0) - 0.15), dy(2.0, Do(2.0) - 0.15), 2.0];
    K.rod(fb, [fb[0], fb[1] + 0.07, fb[2]], 0.014, M.black, { seg: 8 });
    block(K, M, [fb[0], fb[1] + 0.095, fb[2]], 0.03, 't');
    cam(sd * (cockHalf(1.7) + 0.07), dy(1.7, cockHalf(1.7) + 0.07), 1.7, 's');
    block(K, M, [sd * (Do(0.62) - 0.15), dy(0.62, Do(0.62) - 0.15) + 0.03, 0.62], 0.022, 't');
  }
  // stemhead fitting, bow U bolt and stern mooring cleats
  K.box(-0.012, 0.012, 7.82, 7.98, dy(7.9, 0), dy(7.9, 0) + 0.045, M.steel);
  K.pipe([[-0.035, dy(7.55, 0), 7.55], [-0.03, dy(7.55, 0) + 0.04, 7.55], [0.03, dy(7.55, 0) + 0.04, 7.55], [0.035, dy(7.55, 0), 7.55]], 0.007, M.steel);
  for (const sd of [-1, 1]) {
    const t = sd * (edge(0.3) - 0.12), y = dy(0.3, t);
    K.box(t - 0.012, t + 0.012, 0.24, 0.36, y + 0.025, y + 0.04, M.alu);
    for (const s of [0.27, 0.33]) K.rod([t, y, s], [t, y + 0.03, s], 0.01, M.alu, { seg: 8 });
    const c = sd * (edge(S.chain) - 0.05);
    K.box(c - 0.01, c + 0.01, S.chain - 0.04, S.chain + 0.04, dy(S.chain, c), dy(S.chain, c) + 0.08, M.steel);
  }

  // ---- primary winches (pub: two, with cam cleats on the vertical cockpit sides), jib tracks and cars
  const winch = (t, y, s, r = 0.055, h = 0.1) => {
    K.rod([t, y, s], [t, y + 0.012, s], r * 1.2, M.alu, { seg: 20 });
    K.rod([t, y + 0.012, s], [t, y + h, s], r, M.alu, { r2: r * 0.85, seg: 20 });
    K.rod([t, y + h, s], [t, y + h + 0.012, s], r * 0.9, M.black, { seg: 20 });
    K.rod([t, y + h + 0.012, s], [t, y + h + 0.028, s], r * 0.5, M.alu, { seg: 14 });
    K.rod([t, y + h + 0.028, s], [t, y + h + 0.032, s], r * 0.22, M.black, { seg: 8 });
  };
  for (const sd of [-1, 1]) {
    const wt = sd * (cockHalf(3.2) + 0.13);
    winch(wt, dy(3.2, wt), 3.2);
    camWall(sd * cockHalf(2.95), Y.bench + 0.12, 2.95, -sd, 0);
    // a mesh bag for the sheet tails on the bench front, with a coil in it
    K.rbox(sd * 0.473, sd * 0.494, 2.5, 2.92, Y.cockpit + 0.05, Y.bench - 0.03, M.rope, 0.01);
    K.rbox(sd * 0.462, sd * 0.497, 2.48, 2.94, Y.cockpit + 0.03, Y.bench - 0.01, M.net, 0.012);
    // 1 m T-track on the side deck beside the trunk, the car with its block at the middle
    const tt = sd * 0.93, ty = (s) => dy(s, tt);
    K.box(tt - 0.0125, tt + 0.0125, 3.75, 4.75, ty(4.25), ty(4.25) + 0.012, M.black);
    for (const s of [3.75, 4.75]) K.box(tt - 0.016, tt + 0.016, s - 0.015, s + 0.015, ty(4.25), ty(4.25) + 0.022, M.black);
    K.as(sd < 0 ? 'car_p' : 'car_s', () => {
      K.box(tt - 0.022, tt + 0.022, 4.2, 4.33, ty(4.25) + 0.012, ty(4.25) + 0.03, M.alu);
      block(K, M, [tt, ty(4.25) + 0.055, 4.28], 0.024, 't');
      K.rod([tt, ty(4.25) + 0.03, 4.22], [tt, ty(4.25) + 0.05, 4.22], 0.006, M.steel);   // pull pin
    });
  }

  // ---- cabin top: halyards and controls from the mast foot (rig.js) aft through organisers to clutches,
  // two optional halyard winches; the vang's swivel cam cleats on moulded bosses
  const rf = (t, s) => roofY(s, Math.abs(t));
  for (const sd of [-1, 1]) {
    for (const i of [0, 1, 2]) {
      const o = sd * (0.4 + 0.045 * i), mat = i === 1 ? C.line : M.rope;
      rope([[sd * (0.08 + 0.04 * i), rf(0.1, S.mast - 0.14) + 0.03, S.mast - 0.15], [o, rf(o, 4.78) + 0.03, 4.78], [o, rf(o, 4.66) + 0.03, 4.66], [o, rf(o, 4.15) + 0.03, 4.15]], mat);
      rope([[o, rf(o, 3.97) + 0.025, 3.97], [o, rf(o, 3.86) + 0.012, 3.86], [o + sd * 0.03, rf(o, 3.82) + 0.012, 3.81]], mat);
      K.box(o - 0.018, o + 0.018, 3.97, 4.15, rf(o, 4.06), rf(o, 4.06) + 0.045, M.black);                          // clutch
      K.box(o - 0.008, o + 0.008, 4.02, 4.15, rf(o, 4.06) + 0.045, rf(o, 4.06) + 0.058, M.alu);                     // its handle
    }
    K.rbox(sd * 0.37, sd * 0.53, 4.66, 4.8, rf(0.45, 4.72), rf(0.45, 4.72) + 0.045, M.alu, 0.012);                // organiser
    const wt = sd * 0.67; winch(wt, rf(wt, 3.98), 3.98, 0.045, 0.08);
    camWall(sd * 0.67, 0.93, S.cockpitFwd, 0, -1);                                                           // its cam on the cabin back
    // vang: deck block at the mast foot, line to a swivel cam cleat on a moulded boss
    const vb = [sd * 0.24, rf(0.24, S.mast - 0.05) + 0.03, S.mast - 0.05], vt = sd * 0.62;
    block(K, M, vb, 0.02, 's');
    K.rbox(vt - 0.06, vt + 0.06, 4.42, 4.6, rf(vt, 4.5) - 0.01, rf(vt, 4.5) + 0.045, M.gel, 0.03);
    K.rod([vt, rf(vt, 4.5) + 0.045, 4.51], [vt, rf(vt, 4.5) + 0.07, 4.51], 0.018, M.black, { seg: 10 });
    cam(vt, rf(vt, 4.5) + 0.07, 4.51, 's');
    rope([[sd * 0.02, rf(0, S.mast) + 0.16, S.mast - 0.12], [vb[0], vb[1] + 0.01, vb[2]]]);
    rope([[vb[0], vb[1], vb[2] - 0.02], [vt, rf(vt, 4.62) + 0.1, 4.6]]);
  }

  // ---- furler line (port) and tack line (starboard): bullseyes on the foredeck, along the side decks to
  // a cam cleat and a clutch on the sides of the cabin house at its after end
  const drum = [0, 1.07, 7.9];
  for (const sd of [-1, 1]) {
    const fwd = sd < 0 ? [[drum[0] - 0.045, drum[1], drum[2]], [-0.08, dy(7.45, 0) + 0.02, 7.45]] : [[0.02, spritY(S.sprit) - 0.07, S.sprit], [0.1, dy(7.7, 0.1) + 0.02, 7.7]];
    eye(fwd[1][0], fwd[1][2]);
    const run = [[sd * 0.5, 6.4], [sd * 0.875, 5.55], [sd * 0.875, 4.8], [sd * 0.875, 3.95]].map(([t, s]) => [t, dy(s, t) + 0.008, s]);
    rope([...fwd, ...run, [sd * 0.86, 0.9, 3.88]], sd < 0 ? M.rope : C.line, 0.0035);
    for (const [t, , s] of run.slice(0, 3)) eye(t, s);
    if (sd < 0) camWall(-(trunkHalf(3.86) + 0.002), 0.9, 3.86, -1, 0);
    else K.box(trunkHalf(3.9), trunkHalf(3.9) + 0.035, 3.85, 3.98, 0.86, 0.94, M.black);                         // the tack line's clutch
  }

  // ---- bowsprit launch line: from a block on the forepeak bulkhead aft through eyes on the deckhead,
  // up through a deck ferrule at the back of the cabin top, to a cam cleat on the cabin back
  const ov = (t, s) => (s > S.trunkFwd ? deckY(s, t) - 0.055 : roofY(s, t) - 0.06);
  const lp = [[0.1, 6.9], [0.1, 6.1], [0.15, 5.85], [0.15, 5.2], [0.18, 4.6], [0.5, 3.95], [0.5, 3.86]].map(([t, s]) => [t, ov(t, s), s]);
  block(K, M, [0.06, spritY(6.92) + 0.06, 6.92], 0.02, 's');
  rope([[0.04, spritY(6.9) + 0.03, 6.9], [0.06, spritY(6.92) + 0.05, 6.9], ...lp], M.rope, 0.0035);
  for (const [t, y, s] of lp.slice(1, 6)) K.rod([t, y + 0.004, s], [t, y + 0.03, s], 0.008, M.liner, { seg: 6 });
  K.rod([0.5, rf(0.5, 3.86) - 0.04, 3.86], [0.5, rf(0.5, 3.86) + 0.012, 3.86], 0.014, M.steel, { seg: 10 });
  rope([[0.5, rf(0.5, 3.86) + 0.012, 3.86], [0.5, rf(0.5, 3.8) + 0.012, 3.8], [0.5, 0.96, S.cockpitFwd - 0.03]], M.rope, 0.0035);
  camWall(0.5, 0.92, S.cockpitFwd, 0, -1);

  // ---- forehatch (pub: 420 mm square) on the sloping front of the cabin trunk, forward of the mast
  const hs = 5.52, slope = Math.atan(0.22), hy = roofY(hs, 0);
  const onRoof = (g, lift, mat) => K.add(g.rotateX(-slope).translate(0, hy + lift, -hs), mat);
  onRoof(new THREE.BoxGeometry(0.5, 0.045, 0.5), 0.012, M.alu);
  onRoof(new THREE.BoxGeometry(0.44, 0.012, 0.44), 0.04, M.darkGlass);
  for (const k of [-1, 1]) onRoof(new THREE.BoxGeometry(0.03, 0.03, 0.05).translate(k * 0.15, 0, -0.24), 0.04, M.alu);   // hinges forward
  onRoof(new THREE.BoxGeometry(0.46, 0.015, 0.46), -0.05, M.alu);                                              // frame seen from below
  onRoof(new THREE.BoxGeometry(0.4, 0.004, 0.4), -0.059, M.darkGlass);

  // ---- cockpit: moulded centreline footrest, inspection ports, traveller controls, swivel mainsheet cleat
  K.rbox(-0.09, 0.09, 1.55, 3.25, Y.cockpit - 0.01, Y.cockpit + 0.09, C.nonskid, 0.035, walk);
  for (const sd of [-1, 1]) K.rod([sd * 0.27, Y.cockpit, 0.42], [sd * 0.27, Y.cockpit + 0.008, 0.42], 0.075, M.black, { seg: 18 });
  for (const sd of [-1, 1]) {
    rope([[sd * 0.055, Y.cockpit + 0.04, S.traveller], [sd * 0.47, Y.cockpit + 0.04, S.traveller], [sd * 0.48, Y.bench - 0.07, S.traveller + 0.1], [sd * 0.488, Y.bench - 0.07, 1.3]], C.line, 0.0035);
    block(K, M, [sd * 0.475, Y.cockpit + 0.05, S.traveller + 0.04], 0.018, 's');
    camWall(sd * 0.5, Y.bench - 0.07, 1.2, -sd, 0);
  }
  const sw = [0, Y.cockpit, 0.78];
  K.rod(sw, [0, Y.cockpit + 0.015, 0.78], 0.055, M.alu, { seg: 16 });
  K.rod([0, Y.cockpit + 0.015, 0.78], [0, Y.cockpit + 0.2, 0.75], 0.016, M.alu, { seg: 10 });
  K.rod([0, Y.cockpit + 0.15, 0.755], [0, Y.cockpit + 0.2, 0.75], 0.022, M.black, { seg: 10 });               // spring boot
  block(K, M, [0, Y.cockpit + 0.245, 0.75], 0.034, 't');
  cam(0, Y.cockpit + 0.2, 0.7, 's');
  rope([[0, Y.cockpit + 0.1, S.traveller - 0.03], [0, Y.cockpit + 0.27, 0.76], [0.01, Y.cockpit + 0.23, 0.69], [0.12, Y.cockpit + 0.005, 0.55], [0.2, Y.cockpit + 0.005, 0.7]], M.rope, 0.005);
  // backstay adjusters: feed blocks at the transom corners, cam cleats on the cockpit walls aft
  for (const sd of [-1, 1]) {
    block(K, M, [sd * 0.7, dy(0.1, 0.7) + 0.025, 0.1], 0.016, 't');
    rope([[sd * 0.72, dy(0.04, 0.72) + 0.04, 0.05], [sd * 0.7, dy(0.1, 0.7) + 0.03, 0.12], [sd * (cockHalf(0.7) - 0.02), Y.bench + 0.06, 0.66]], M.rope, 0.0035);
    camWall(sd * cockHalf(0.75), Y.bench + 0.06, 0.75, -sd, 0);
  }

  buildOutboard(K, M, C);
}
