// Rig: in-mast furling mast on the coachroof, two sets of swept spreaders, split backstay,
// boom and rigid vang, mainsheet to the arch, self-tacking jib furled on the forestay.

import { mix } from './shape.js';
import { spar, sweep, turned } from './util.js';

const toward = (a, b, f) => a.map((v, i) => mix(v, b[i], f));

export function buildRig(K, M, C, L) {
  const ms = L.mast.s, top = L.mast.top, foot = L.roofY(ms, 0), GN = L.GN, wire = (a, b, r = 0.006) => K.rod(a, b, r, M.steel, { seg: 5 });
  // mast: a deep section, to hold the furled mainsail, with the slot on its after side
  spar(K, [0, foot, ms], [0, top, ms], 0.105, 0.17, M.alu, 18);
  K.box(-0.018, 0.018, ms - 0.172, ms - 0.16, foot + 1.0, top - 0.6, M.black);
  K.box(-0.13, 0.13, ms - 0.2, ms + 0.2, foot, foot + 0.06, M.alu);
  // masthead: crane, light, wind instruments
  K.box(-0.05, 0.05, ms - 0.4, ms + 0.2, top, top + 0.06, M.alu);
  turned(K, [0, top + 0.06, ms], [[0.03, 0], [0.03, 0.08], [0.001, 0.1]], M.lamp, { seg: 10 });
  K.rod([0, top + 0.06, ms - 0.35], [0, top + 0.6, ms - 0.6], 0.008, M.black, { seg: 5 });
  turned(K, [0, top + 0.6, ms - 0.6], [[0.05, 0], [0.05, 0.03]], M.black, { seg: 12 });

  // spreaders and shrouds to chainplates inboard on the side decks
  const chain = (sd, ds = 0) => [sd * L.chain.t, L.deckY(L.chain.s + ds, L.chain.t) + 0.02, L.chain.s + ds];
  const [y1, y2] = L.spreaders, hound = top - 1.1;
  for (const sd of [-1, 1]) {
    const t1 = [sd * 1.45, y1, ms - 0.35], t2 = [sd * 0.95, y2, ms - 0.2];
    sweep(K, [[sd * 0.1, y1, ms], t1], (f) => 0.035 - 0.015 * f, M.alu, { seg: 8 });
    sweep(K, [[sd * 0.1, y2, ms], t2], (f) => 0.03 - 0.012 * f, M.alu, { seg: 8 });
    const c = chain(sd), c2 = chain(sd, 0.5);
    wire(c, t1); wire(t1, t2); wire(t2, [sd * 0.06, hound, ms]);      // V1, V2, V3
    wire(c2, [sd * 0.1, y1 - 0.1, ms + 0.05]); wire(t1, [sd * 0.1, y2 - 0.1, ms + 0.03]);   // D1, D2
    turned(K, c, [[0.012, 0], [0.012, 0.22], [0.006, 0.26]], M.steel, { dir: t1.map((v, i) => v - c[i]), seg: 8 });
  }
  // forestay with the self-tacking jib rolled on it; split backstay to the transom corners
  const tack = L.tack, head = [0, hound + 0.1, ms + 0.16];
  wire(tack, head, 0.007);
  turned(K, toward(tack, head, 0.006), [[0.11, 0], [0.11, 0.03], [0.04, 0.05], [0.04, 0.2], [0.09, 0.22], [0.09, 0.25]], M.black, { dir: head.map((v, i) => v - tack[i]), seg: 16 });
  const bs = [0, top, ms - 0.2], bj = [0, top - 6.5, mix(ms - 0.2, 0.08, 6.5 / (top - 1.5))];
  wire(bs, bj, 0.006);
  for (const sd of [-1, 1]) wire(bj, [sd * (L.Do(0.1) - 0.25), L.sheer(0) + 0.05, 0.1], 0.006);

  // boom, rigid vang: swing with the boom about the mast
  const n0 = ms - 0.2, aS = L.arch.s;
  K.box(-0.05, 0.05, n0 - 0.05, n0 + 0.05, GN - 0.1, GN + 0.1, M.steel);
  K.as('boom', () => {
    spar(K, [0, GN, n0], [0, GN + 0.03, L.boomEnd], 0.075, 0.13, M.alu, 16);
    K.box(-0.06, 0.06, L.boomEnd - 0.1, L.boomEnd + 0.05, GN - 0.12, GN + 0.14, M.black);
    sweep(K, [[0, GN - 0.12, n0 - 1.6], [0, foot + 0.35, ms - 0.2]], 0.04, M.alu, { seg: 10 });
    turned(K, [0, GN - 0.13, aS], [[0.04, 0], [0.04, 0.06]], M.black, { dir: [0, -1, 0], seg: 10 });
  });
  // stowed: the mainsheet down to the arch (under sail the simulator draws its own)
  K.as('mainStow', () => {
    for (const sd of [-1, 1]) for (const d of [-0.015, 0.015]) K.rod([d, GN - 0.17, aS], [sd * 0.25 + d, L.arch.top - 0.02, aS], 0.006, M.rope, { seg: 4 });
    K.rod([0, GN + 0.05, L.boomEnd + 0.15], [0, top - 0.2, ms - 0.25], 0.004, M.rope, { seg: 4 });   // topping lift
  });
  K.as('car_self', () => { const y = L.roofY(L.jibTrack.s, 0), s = L.jibTrack.s; K.box(-0.06, 0.06, s - 0.06, s + 0.06, y, y + 0.04, M.black); }, { at: [0, L.roofY(L.jibTrack.s, 0) + 0.06, L.jibTrack.s] });
  K.as('jibStow', () => {
    const r = (f) => (f < 0.02 ? 0.04 : 0.04 + 0.05 * Math.sin(Math.min(1, f * 1.4) * Math.PI) * (1 - f * 0.5));
    const pts = [0.012, 0.05, 0.1, 0.2, 0.3, 0.45, 0.6, 0.75, 0.88, 0.96].map((f) => toward(tack, head, f));
    sweep(K, pts, (u) => r(u * 0.96), C.furled, { seg: 12 });
    // sheet from the clew down to the self-tacking car
    const clew = toward(tack, head, 0.04), car = [0, L.roofY(L.jibTrack.s, 0) + 0.05, L.jibTrack.s];
    sweep(K, [clew, toward(clew, car, 0.5).map((v, i) => (i === 1 ? v - 0.15 : v)), car], 0.007, M.rope, { seg: 5 });
  });
}
