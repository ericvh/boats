// Side decks, foredeck, cockpit, coamings, deck hardware, outboard.

import { Do, sheer, aftFace, trunkFoot, TRUNK_END, Y, hb } from './lines.js';
import { spline } from '../../kit.js';
import { V, pl, mix, range, uniq, ground, spar, disc, plate } from './util.js';

const EDGE = 0.056;                                // inboard side of the toe rail
export const footW = (s) => mix(0.22, 0.3, (s - 0.18) / 1.8);          // cockpit footwell half-width
export const seatOut = spline([[0.15, 0.57], [0.8, 0.64], [1.8, 0.72], [2.0, 0.735]]);
export const coamY = spline([[0.15, 1.03], [0.3, 1.1], [0.65, 1.12], [1.2, 1.15], [1.55, 1.17], [2.26, 1.21]]);
const coamOut = spline([[0.15, 0.645], [0.3, 0.7], [0.65, 0.8], [1.5, 0.92], [1.62, 0.92], [1.8, 0.875], [2.26, 0.885]]);
const coamIn = (s) => seatOut(s) + 0.07;
const camber = pl([[0, 0], [6.1, 0.006], [6.7, 0.03], [7.3, 0.015], [7.6, 0.002]]);
export const deckY = (s, t) => sheer(s) - 0.002 + camber(s) * Math.max(0, 1 - (t / Math.max(0.02, Do(s) - EDGE)) ** 2);

export function buildDeck(K, M, C) {
  for (const sd of [-1, 1]) {
    // side deck: coaming or trunk on the inside, toe rail on the outside
    const ss = [0.15, 0.3, 0.5, 0.8, 1.1, 1.4, 1.7, 1.9, 2.114, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 5.8, TRUNK_END];
    const inn = (s) => (s < 2.11 ? Math.min(coamOut(s) + 0.04, Do(s) - EDGE - 0.004) : trunkFoot(s)), out = (s) => Do(s) - EDGE;
    K.band(ss.map((s) => [sd * inn(s), deckY(s, inn(s)), s]), ss.map((s) => [sd * out(s), deckY(s, out(s)), s]), M.nonskid, { face: [0, 1, 0], walk: true });
    // aft deck
    K.quad([[sd * 0.16, 1.003, 0], [sd * (Do(0) - EDGE), 1.003, 0], [sd * (Do(0.15) - EDGE), 1.0, 0.15], [sd * 0.16, 1.0, 0.15]], M.gel, { face: [0, 1, 0], walk: true });
    K.quad([[sd * 0.16, 0.9, 0], [sd * 0.16, 0.9, 0.165], [sd * 0.16, 1.003, 0.165], [sd * 0.16, 1.003, 0]], M.gel, { face: [-sd, 0, 0] });
    K.quad([[sd * (Do(0) - EDGE), 1.0, 0], [sd * (Do(0) - 0.016), 1.0, 0], [sd * (Do(0) - 0.016), 1.033, 0], [sd * (Do(0) - 0.05), 1.033, 0]], M.gel, { face: [0, 0, 1] });

    // cockpit: footwell side, seat, sloping seat back, coaming
    const cs = [0.165, 0.4, 0.8, 1.2, 1.6, 2.0];
    K.band(cs.map((s) => [sd * footW(s), Y.cockpit, s]), cs.map((s) => [sd * footW(s), Y.seat, s]), M.gel, { face: [-sd, 0, 0] });
    K.band(cs.map((s) => [sd * footW(s), Y.seat, s]), cs.map((s) => [sd * seatOut(s), Y.seat, s]), M.nonskid, { face: [0, 1, 0], walk: true });
    K.band(cs.map((s) => [sd * (footW(s) - 0.012), Y.seat - 0.03, s]), cs.map((s) => [sd * (footW(s) - 0.012), Y.seat + 0.003, s]), M.gel, { face: [-sd, 0, 0] });
    K.band(cs.map((s) => [sd * (footW(s) - 0.012), Y.seat + 0.003, s]), cs.map((s) => [sd * (footW(s) + 0.025), Y.seat + 0.003, s]), M.gel, { face: [0, 1, 0] });
    const bs = [0.15, 0.3, 0.5, 0.65, 0.9, 1.2, 1.5, 1.62, 1.8, 2.0];
    const A = bs.map((s) => [sd * seatOut(s), Y.seat, s]), B = bs.map((s) => [sd * coamIn(s), coamY(s), s]);
    const D = bs.map((s) => [sd * Math.max(coamIn(s) + 0.004, coamOut(s)), coamY(s) - 0.004, s]), E = bs.map((s) => [sd * Math.min(coamOut(s) + 0.044, Do(s) - EDGE), deckY(s, 0.9) - 0.004, s]);
    // the forward ends die into the sloping face of the trunk
    A.push([sd * seatOut(2), Y.seat, 2.001]); B.push([sd * coamIn(2), 1.21, aftFace(1.21) + 0.01]);
    D.push([sd * coamOut(2.26), 1.206, aftFace(1.206) + 0.01]); E.push([sd * 0.925, 1.0, aftFace(1.0) + 0.01]);
    K.band(A, B, M.gel, { face: [-sd, 0, 0] });
    K.band(B, D, M.gel, { face: [0, 1, 0], walk: true });
    K.band(D, E, M.gel, { face: [sd, 0, 0] });
    K.quad([[sd * 0.16, Y.seat, 0.15], [sd * 0.72, Y.seat, 0.15], [sd * 0.645, 1.032, 0.15], [sd * 0.16, 1.0, 0.15]], M.gel, { face: [0, 0, -1] });
    K.quad([[sd * 0.63, 0.99, 0.15], [sd * 0.69, 0.99, 0.15], [sd * 0.645, 1.03, 0.15], [sd * 0.635, 1.03, 0.15]], M.gel, { face: [0, 0, 1] });
    // ground under the sloping faces, so there is no hole in the way from seat to side deck
    for (let i = 0; i < 4; i++) {
      const a = 0.2 + i * 0.5, b = a + 0.5;
      ground(K, [[sd * (seatOut(a) - 0.01), Y.seat, a], [sd * (seatOut(b) - 0.01), Y.seat, b], [sd * (coamIn(b) + 0.01), Y.seat, b], [sd * (coamIn(a) + 0.01), Y.seat, a]]);
      ground(K, [[sd * (coamOut(a) - 0.01), sheer(a), a], [sd * (coamOut(b) - 0.01), sheer(b), b], [sd * (Do(b) - EDGE), sheer(b), b], [sd * (Do(a) - EDGE), sheer(a), a]]);
    }

    // hatch seams in the seat, vent in the seat back, winches, cleats, scupper
    for (const s of [0.78, 1.74]) K.box(sd * (footW(s) + 0.03), sd * (seatOut(s) - 0.03), s - 0.003, s + 0.003, Y.seat, Y.seat + 0.002, M.black);
    K.box(sd * (seatOut(1.2) - 0.035), sd * (seatOut(1.2) - 0.029), 0.8, 1.74, Y.seat, Y.seat + 0.002, M.black);
    const tb = (y, s) => mix(seatOut(s), coamIn(s), (y - Y.seat) / (coamY(s) - Y.seat));
    const oval = (a, b, off, mat) => {
      const n = 20, P = [[], []];
      for (let i = 0; i <= n; i++) {
        const q = (i / n) * Math.PI * 2, y = 0.985 + b * Math.sin(q), s = 1.36 + a * Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.6;
        P[0].push([sd * (tb(0.985, 1.36) - off), 0.985, 1.36]); P[1].push([sd * (tb(y, s) - off), y, s]);
      }
      K.band(P[0], P[1], mat, { face: [-sd, 0, 0] });
    };
    oval(0.16, 0.07, 0.006, M.alu); oval(0.135, 0.048, 0.01, M.darkGlass);
    for (const s of [0.74, 1.42]) {
      const t = sd * (coamIn(s) + coamOut(s)) / 2, y = coamY(s) - 0.004;
      disc(K, t, y, s, 0.052, 0.02, M.steel); disc(K, t, y + 0.02, s, 0.034, 0.062, M.steel); disc(K, t, y + 0.082, s, 0.046, 0.022, M.steel);
    }
    for (const s of [0.98, 1.16]) cleat(K, M, sd * (coamIn(s) + coamOut(s)) / 2, coamY(s) - 0.003, s, 0.13);
    disc(K, sd * 0.16, Y.cockpit, 0.215, 0.028, 0.003, M.black);
    // genoa track on the side deck, mooring cleats, chainplates
    K.box(sd * 0.955, sd * 0.98, 2.35, 4.0, 1.0, 1.02, M.alu);
    cleat(K, M, sd * 0.6, 1.001, 0.075, 0.15);
    cleat(K, M, sd * 0.13, deckY(7.18, 0.13), 7.18, 0.17);
  }

  // cockpit sole, ends of the footwell
  K.quad([[-footW(0.165), Y.cockpit, 0.165], [footW(0.165), Y.cockpit, 0.165], [footW(2), Y.cockpit, 2], [-footW(2), Y.cockpit, 2]], M.nonskid, { face: [0, 1, 0], walk: true });
  K.quad([[-0.22, Y.cockpit, 0.165], [0.22, Y.cockpit, 0.165], [0.22, 0.9, 0.165], [-0.22, 0.9, 0.165]], M.gel, { face: [0, 0, -1] });
  for (const sd of [-1, 1]) K.quad([[sd * 0.16, 0.9, 0.165], [sd * 0.225, 0.84, 0.165], [sd * 0.225, 1.0, 0.165], [sd * 0.16, 1.0, 0.165]], M.gel, { face: [0, 0, -1] });
  K.quad([[-0.16, 0.9, 0], [0.16, 0.9, 0], [0.16, 0.9, 0.165], [-0.16, 0.9, 0.165]], M.gel, { face: [0, 1, 0] });
  K.quad([[-0.31, Y.cockpit, 1.998], [0.31, Y.cockpit, 1.998], [0.31, Y.sill, 1.998], [-0.31, Y.sill, 1.998]], M.gel, { face: [0, 0, 1] });
  K.box(-0.3, 0.3, 1.965, 2.075, Y.sill - 0.025, Y.sill, C.weathered, { walk: true });                         // sill
  ground(K, [[-0.22, Y.sill, 1.95], [0.22, Y.sill, 1.95], [0.22, Y.sill, 2.1], [-0.22, Y.sill, 2.1]]);

  // foredeck
  const fs = uniq([...range(TRUNK_END - 0.02, 7.4, 0.16), 7.5, 7.6]);
  K.grid(fs.map((s) => [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((f) => { const t = f * Math.max(0.006, Do(s) - EDGE); return V(t, deckY(s, t), s); })), M.nonskid, { face: [0, 1, 0], walk: true });
  // anchor well lid
  const lid = pl([[6.52, 0.31], [7.08, 0.13]]);
  const patch = (g, h, mat) => K.grid([6.52 - g, 6.7, 6.9, 7.08 + g].map((s) => [-1, -0.5, 0, 0.5, 1].map((f) => { const t = f * (lid(s) + g); return V(t, deckY(s, t) + h, s); })), mat, { face: [0, 1, 0] });
  patch(0.006, 0.003, M.black); patch(0, 0.007, M.gel);
  K.box(-0.03, 0.03, 6.56, 6.6, deckY(6.58, 0) + 0.005, deckY(6.58, 0) + 0.016, M.steel);
  // stemhead fitting with roller
  K.box(-0.04, 0.04, 7.42, 7.68, 1.2, 1.212, M.steel);
  plate(K, [[7.46, 1.2], [7.6, 1.2], [7.56, 1.28], [7.5, 1.28]], -0.005, 0.005, M.steel);
  K.rod([-0.03, 1.2, 7.67], [0.03, 1.2, 7.67], 0.022, M.black);

  // traveller across the aft deck
  K.box(-0.3, 0.3, 0.045, 0.075, 1.035, 1.06, M.alu);
  for (const t of [-0.27, 0.27]) K.box(t - 0.02, t + 0.02, 0.04, 0.08, 1.0, 1.035, M.alu);
  K.box(-0.04, 0.04, 0.03, 0.09, 1.06, 1.085, M.black);

  outboard(K, M, 0.42);
}

function cleat(K, M, t, y, s, len) {
  K.box(t - 0.014, t + 0.014, s - len * 0.2, s + len * 0.2, y, y + 0.03, M.alu);
  K.rod([t, y + 0.034, s - len / 2], [t, y + 0.034, s + len / 2], 0.01, M.alu);
}

/** A typical 8-10 hp long-shaft outboard on a spring bracket. Not part of the boat as built: size estimated. */
function outboard(K, M, t) {
  for (const dy of [0.36, 0.56]) for (const dt of [-0.09, 0.09]) K.rod([t + dt, dy, 0], [t + dt, dy + 0.06, -0.2], 0.012, M.steel);
  K.box(t - 0.13, t + 0.13, -0.012, 0.002, 0.3, 0.62, M.alu);
  K.box(t - 0.13, t + 0.13, -0.24, -0.2, 0.4, 0.68, M.black);
  K.box(t - 0.07, t + 0.07, -0.3, -0.18, 0.52, 0.74, M.black);
  K.rbox(t - 0.135, t + 0.135, -0.56, -0.16, 0.76, 1.08, M.black, 0.07);
  K.box(t - 0.11, t + 0.11, -0.53, -0.2, 0.7, 0.78, M.alu);
  spar(K, [t, 0.72, -0.36], [t, -0.3, -0.36], 0.035, 0.07, M.black, 12);
  K.box(t - 0.09, t + 0.09, -0.52, -0.28, -0.262, -0.25, M.black);
  spar(K, [t, -0.4, -0.5], [t, -0.4, -0.24], 0.04, 0.04, M.black, 12);
  plate(K, [[-0.42, -0.4], [-0.3, -0.4], [-0.34, -0.58], [-0.4, -0.58]], t - 0.008, t + 0.008, M.black);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; K.rod([t, -0.4, -0.5], [t + 0.11 * Math.sin(a), -0.4 + 0.11 * Math.cos(a), -0.515], 0.02, M.black, { seg: 6 }); }
  K.rod([t, 0.86, -0.18], [t - 0.06, 0.9, 0.12], 0.016, M.black);
}
