// Monohull 26, sport rig: keel-stepped fractional mast with two sets of spreaders swept 20 degrees, upper,
// intermediate and lower shrouds, a split backstay with its 4:1 adjuster, the jib on a roller
// furler, the retracting carbon bowsprit in its tube (shown run out), boom with the cascade vang
// and the 5:1 mainsheet, the traveller across the cockpit sole, and the stowed mainsail.
// Spar and sail positions are the sailing specification's (src/sail/specs.js, entry mono26).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Do, sheer, deckY, roofY, Y, S } from './lines.js';

const HOUNDS = 10.46;   // forestay: I (9.60, pub) above the sheer at the mast
const TOP = 11.05;      // masthead, just above the mainsail's head (P 9.14 pub above the gooseneck)
const SPREAD = [4.45, 7.5];   // two sets of spreaders (pub: two pairs swept aft 20 degrees; heights est)

/** The sprit's axis: out of the stem at y 0.9 and up to the tack point (spec: tack [1.02, 9.25]). */
export const SPRIT = { exit: 7.97, y0: 0.9, k: 0.12 / 1.28, tube: 6.35 };
export const spritY = (s) => SPRIT.y0 + (s - SPRIT.exit) * SPRIT.k;

/** A block: a sheave between cheeks, its axle along t or s, with a shackle on top. */
export function block(K, M, [t, y, s], r = 0.022, axis = 't', mat = M.black) {
  const h = 0.011, a = axis === 't' ? [[t - h, y, s], [t + h, y, s]] : [[t, y, s - h], [t, y, s + h]];
  K.rod(a[0], a[1], r, mat, { seg: 12 });
  K.rod([t, y + r * 0.8, s], [t, y + r + 0.018, s], 0.0045, M.steel, { seg: 6 });
}
/** Several parallel rope parts between two points (a tackle). */
export function tackle(K, mat, a, b, n, gap = 0.009, along = 0) {
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * gap, off = (p) => (along ? [p[0], p[1], p[2] + o] : [p[0] + o, p[1], p[2]]);
    K.rod(off(a), off(b), 0.003, mat, { seg: 5 });
  }
}

export function buildRig(K, M, C) {
  const m = S.mast, foot = roofY(m, 0);

  // mast: tapered above the hounds, black masthead crane with the tricolour light and the wind vane
  K.rod([0, foot, m], [0, HOUNDS, m], 0.052, M.alu, { seg: 14 });
  K.rod([0, HOUNDS, m], [0, TOP, m], 0.052, M.alu, { seg: 14, r2: 0.03 });
  K.box(-0.025, 0.025, m - 0.18, m + 0.03, TOP, TOP + 0.04, M.black);
  K.rod([0, TOP + 0.04, m - 0.02], [0, TOP + 0.1, m - 0.02], 0.022, M.darkGlass, { seg: 12 });
  K.rod([0, TOP + 0.1, m - 0.02], [0, TOP + 0.115, m - 0.02], 0.024, M.black, { seg: 12 });
  K.rod([0, TOP + 0.04, m - 0.16], [0, TOP + 0.32, m - 0.16], 0.004, M.black);
  K.box(-0.002, 0.002, m - 0.3, m - 0.1, TOP + 0.3, TOP + 0.36, M.black);
  // the mast boot and wedges where it passes through the cabin top, and the gooseneck
  K.rod([0, foot, m], [0, foot + 0.07, m], 0.078, M.black, { r2: 0.06, seg: 16 });
  K.box(-0.03, 0.03, m - 0.1, m - 0.04, Y.neck - 0.05, Y.neck + 0.05, M.black);
  // a compass on a bracket either side of the mast, facing aft (a live display in the simulator)
  for (const sd of [-1, 1]) {
    const y0 = foot + 0.43, y1 = y0 + 0.1, a = sd * 0.075, b = sd * 0.19;
    K.rod([sd * 0.045, y0 + 0.05, m], [sd * 0.09, y0 + 0.05, m - 0.02], 0.008, M.alu);
    K.box(a, b, m - 0.06, m - 0.015, y0, y1, M.black);
    K.quad([[a + sd * 0.01, y0 + 0.012, m - 0.061], [b - sd * 0.01, y0 + 0.012, m - 0.061], [b - sd * 0.01, y1 - 0.012, m - 0.061], [a + sd * 0.01, y1 - 0.012, m - 0.061]], M.darkGlass, { face: [0, 0, 1], screen: 'num' });
  }
  // halyards come out of the mast low down and go to the turning blocks at its foot (see gear.js)
  for (const sd of [-1, 1]) for (const i of [0, 1, 2]) {
    const t = sd * (0.08 + 0.04 * i);
    K.rod([sd * 0.045, foot + 0.32 + 0.05 * i, m - 0.01], [t, foot + 0.05, m - 0.13], 0.003, i === 1 ? C.line : M.rope, { seg: 5 });
    block(K, M, [t, foot + 0.035, m - 0.13], 0.02, 't');
  }
  K.box(-0.2, 0.2, m - 0.17, m - 0.09, foot, foot + 0.008, M.steel);

  // swept spreaders, two sets, and the shrouds: uppers to the hounds over both spreader tips,
  // intermediates to the upper spreader root, lowers to the lower spreader root
  const chain = (sd) => [sd * (Do(S.chain) - 0.085), deckY(S.chain, Do(S.chain) - 0.085) + 0.07, S.chain];
  const tip = (sd, i) => [sd * [0.8, 0.55][i], SPREAD[i], m - [0.29, 0.2][i]];
  for (const sd of [-1, 1]) {
    for (const i of [0, 1]) {
      K.rod([sd * 0.045, SPREAD[i], m - 0.02], tip(sd, i), [0.017, 0.014][i], M.alu, { r2: 0.011 });
      K.rbox(tip(sd, i)[0] - 0.022, tip(sd, i)[0] + 0.022, tip(sd, i)[2] - 0.03, tip(sd, i)[2] + 0.03, SPREAD[i] - 0.03, SPREAD[i] + 0.03, M.black, 0.015);
    }
    K.pipe([chain(sd), tip(sd, 0), tip(sd, 1), [sd * 0.03, HOUNDS, m]], 0.0035, M.steel);
    K.pipe([[chain(sd)[0] - sd * 0.01, chain(sd)[1], chain(sd)[2] - 0.02], [tip(sd, 0)[0] - sd * 0.006, SPREAD[0] + 0.01, tip(sd, 0)[2]], [sd * 0.04, SPREAD[1] - 0.05, m]], 0.003, M.steel);
    K.rod([chain(sd)[0] - sd * 0.02, chain(sd)[1], chain(sd)[2] + 0.03], [sd * 0.045, SPREAD[0] - 0.06, m], 0.003, M.steel);
    // turnbuckles at the chainplate
    K.rod(chain(sd), [chain(sd)[0] - sd * 0.008, chain(sd)[1] + 0.13, chain(sd)[2] - 0.005], 0.007, M.steel, { seg: 8 });
  }

  // forestay to the stemhead, through the roller furler: drum at the stem, foil up to the hounds
  const stay = (y) => [0, y, 7.9 - ((y - 1.0) / (HOUNDS - 1.0)) * (7.9 - (m + 0.05))];
  K.rod(stay(1.0), [0, HOUNDS, m + 0.05], 0.0035, M.steel);
  K.rod(stay(1.03), stay(1.11), 0.045, M.alu, { seg: 16 });
  K.rod(stay(1.11), stay(1.15), 0.03, M.black, { seg: 12 });
  K.rod(stay(1.15), stay(10.1), 0.011, M.alu, { seg: 8 });
  K.rod(stay(10.1), stay(10.22), 0.018, M.alu, { seg: 10 });                         // halyard swivel
  // the jib rolled on the furler, its UV strip outside; its sheets led aft to the cars and the winches
  K.as('jibStow', () => {
    K.rod(stay(1.17), stay(9.9), 0.05, C.jib, { r2: 0.016, seg: 12 });
    const clew = stay(1.45);
    for (const sd of [-1, 1]) K.pipe([[sd * 0.05, clew[1], clew[2] - 0.05], [sd * 0.93, deckY(4.25, 0.93) + 0.06, 4.28], [sd * 1.0, deckY(3.2, 1.0) + 0.09, 3.26]], 0.004, M.rope);
  });
  // backstay: one wire from the masthead to a block above the tiller, then two legs to the transom
  // corners, each with its 4:1 adjuster (led forward to cam cleats in the cockpit: gear.js)
  const J = [0, 2.45, 0.06];
  K.rod([0, TOP, m - 0.16], J, 0.003, M.steel);
  K.rbox(-0.02, 0.02, J[2] - 0.02, J[2] + 0.02, J[1] - 0.05, J[1] + 0.01, M.steel, 0.008);
  for (const sd of [-1, 1]) {
    const lb = [sd * 0.6, 1.2, 0.05], pl = [sd * 0.72, deckY(0.03, 0.72) + 0.045, 0.035];
    K.rod([sd * 0.01, J[1] - 0.04, J[2]], lb, 0.0025, M.steel);
    block(K, M, lb, 0.018, 's');
    tackle(K, M.rope, [lb[0], lb[1] - 0.02, lb[2]], pl, 2, 0.012);
    K.box(pl[0] - 0.012, pl[0] + 0.012, 0.01, 0.06, deckY(0.03, 0.72), pl[1], M.steel);
  }

  // bowsprit: a carbon pole run out of its tube through the stem (it slides back inside, into the forward end of the V-berth)
  const sp = (s) => [0, spritY(s), s];
  K.rod(sp(SPRIT.tube), sp(SPRIT.exit - 0.01), 0.043, C.trim, { seg: 14 });
  K.rod(sp(SPRIT.exit - 0.03), sp(SPRIT.exit + 0.02), 0.058, M.black, { seg: 16 });       // fairing at the stem
  K.rod(sp(6.9), sp(S.sprit), 0.032, M.black, { seg: 12, r2: 0.027 });
  K.pipe([[0, spritY(S.sprit) + 0.005, S.sprit - 0.03], [0, spritY(S.sprit) + 0.045, S.sprit], [0, spritY(S.sprit) + 0.005, S.sprit + 0.03]], 0.005, M.steel);   // U bolt
  block(K, M, [0, spritY(S.sprit) - 0.05, S.sprit + 0.005], 0.02, 't');                   // tack line block

  // boom, gooseneck, the cascade vang and the mainsheet's boom block: they swing with the mainsheet
  const n = Y.neck, aft = 1.22;
  K.as('boom', () => {
    K.rod([0, n, m - 0.08], [0, n, aft], 0.042, M.alu, { seg: 10 });
    K.box(-0.03, 0.03, aft - 0.06, aft + 0.02, n - 0.05, n + 0.04, M.black);
    K.box(-0.035, 0.035, m - 0.16, m - 0.06, n - 0.045, n + 0.045, M.black);
    const b1 = [0, n - 0.1, m - 0.95], b0 = [0, foot + 0.14, m - 0.11];
    K.rod([0, n - 0.03, m - 0.95], b1, 0.006, M.steel);                               // vang bail
    block(K, M, [0, b1[1] - 0.02, b1[2]], 0.024, 't');
    block(K, M, b0, 0.024, 't');
    tackle(K, M.rope, [0, b1[1] - 0.04, b1[2]], [0, b0[1] + 0.03, b0[2]], 3, 0.01);
    K.rod([0, n - 0.05, 1.3], [0, n - 0.05, 3.0], 0.004, M.rope);                     // reefing line under the boom
    // mainsheet: a strop and fiddle block at the boom end (the simulator draws the sheet under sail)
    K.rod([0, n - 0.04, aft + 0.12], [0, n - 0.12, aft + 0.12], 0.005, C.trim);
    K.rbox(-0.022, 0.022, aft + 0.09, aft + 0.15, n - 0.21, n - 0.12, M.black, 0.012);
  });
  // the mainsail flaked on the boom under sail ties, and the five parts of the sheet down to the traveller car
  K.as('mainStow', () => {
    K.rbox(-0.09, 0.09, aft + 0.08, m - 0.15, n + 0.02, n + 0.2, C.mainsail, 0.08);
    for (const s of [1.7, 2.4, 3.1, 3.8]) K.box(-0.094, 0.094, s - 0.012, s + 0.012, n + 0.016, n + 0.204, C.bagBlue);
    tackle(K, M.rope, [0, n - 0.21, aft + 0.12], [0, Y.cockpit + 0.13, S.traveller], 5, 0.008);
  });

  // traveller across the cockpit sole: track, end stops and car with the fiddle block (controls: gear.js)
  const half = 0.47, ty = Y.cockpit;
  K.box(-half, half, S.traveller - 0.025, S.traveller + 0.025, ty, ty + 0.03, M.alu);
  for (const sd of [-1, 1]) K.box(sd * half, sd * (half + 0.03), S.traveller - 0.035, S.traveller + 0.035, ty, ty + 0.06, M.black);
  K.as('car_main', () => {
    K.box(-0.055, 0.055, S.traveller - 0.035, S.traveller + 0.035, ty + 0.03, ty + 0.055, M.alu);
    K.rbox(-0.025, 0.025, S.traveller - 0.035, S.traveller + 0.035, ty + 0.055, ty + 0.13, M.black, 0.012);
  });
}

/** Outboard motor (a 4 hp) on its clamp bracket in the port transom recess, tilted up. */
export function buildOutboard(K, M, C) {
  const P = { t: -0.47, y: 0.7, s: -0.12 }, tilt = -1.05;
  // clamp bracket over the transom top (fixed)
  K.box(P.t - 0.075, P.t + 0.075, -0.1, -0.005, 0.5, 0.74, C.trim);
  K.box(P.t - 0.075, P.t + 0.075, -0.1, 0.05, 0.74, 0.77, C.trim);
  for (const sd of [-1, 1]) K.rod([P.t + sd * 0.05, 0.62, 0.02], [P.t + sd * 0.05, 0.62, 0.08], 0.008, M.steel);   // clamp screws
  K.rod([P.t - 0.08, P.y, P.s + 0.02], [P.t + 0.08, P.y, P.s + 0.02], 0.014, M.steel);                            // tilt tube
  // the motor, built upright about its pivot then tilted: local z is aft
  const R = new THREE.Matrix4().makeRotationX(tilt), T = new THREE.Matrix4().makeTranslation(P.t, P.y, -P.s), X = T.multiply(R);
  const put = (g, mat) => K.add(g.applyMatrix4(X), mat);
  const box = (w, h, d, x, y, z, mat, r) => put((r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z), mat);
  const cyl = (r, len, x, y, z, mat, axis = 'y', r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, len, 12); if (axis === 'z') g.rotateX(Math.PI / 2); put(g.translate(x, y, z), mat); };
  box(0.11, 0.18, 0.07, 0, -0.04, 0.035, C.trim);                    // swivel bracket
  box(0.26, 0.26, 0.36, 0, 0.17, 0.15, M.black, 0.06);               // cowling
  box(0.2, 0.06, 0.28, 0, 0.03, 0.14, C.trim);                       // lower cowl
  box(0.08, 0.42, 0.1, 0, -0.22, 0.08, C.trim, 0.02);                // midsection
  box(0.2, 0.012, 0.25, 0, -0.43, 0.1, C.trim);                      // anti-ventilation plate
  cyl(0.035, 0.2, 0, -0.5, 0.11, C.trim, 'z');                       // gearcase
  box(0.012, 0.1, 0.08, 0, -0.56, 0.14, C.trim);                     // skeg
  cyl(0.022, 0.05, 0, -0.5, 0.225, M.alu, 'z');                      // propeller hub and blades
  for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.035, 0.08, 0.006).translate(0, 0.055, 0).rotateY(0.35).rotateZ((k * 2 * Math.PI) / 3).translate(0, -0.5, 0.23), M.alu);
  cyl(0.016, 0.34, 0, 0.12, -0.17, C.trim, 'z');                     // tiller arm and its grip
  cyl(0.02, 0.1, 0, 0.12, -0.3, M.black, 'z');
}
