// Melges 15 deck: the deep, open cockpit with its self-draining floor, the side tanks the crew
// sit on and hike from, hiking straps, the daggerboard case, and the foredeck.

import { Do, sheer, deckY, tankIn, Y, S, SPEC } from './lines.js';
import { range, V } from './hull.js';

export function buildDeck(K, M, C) {
  const walk = { walk: true }, up = { face: [0, 1, 0] }, edge = (s) => Do(s) - 0.012;
  const a = S.cockpitAft, f = S.cockpitFwd, cs = range(a, f, 0.15);

  // cockpit floor, the full width between the tanks, and its underside seen from the open transom
  K.band(cs.map((s) => [-tankIn(s), Y.floor, s]), cs.map((s) => [tankIn(s), Y.floor, s]), M.nonskid, { ...walk, ...up });
  K.band(cs.map((s) => [-tankIn(s), Y.floor - 0.02, s]), cs.map((s) => [tankIn(s), Y.floor - 0.02, s]), M.gel2, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) {
    // side tanks: inner wall, sloping a little outward, and the top the crew sits on
    K.band(cs.map((s) => [sd * tankIn(s), Y.floor, s]), cs.map((s) => [sd * (tankIn(s) + 0.05), deckY(s, tankIn(s) + 0.05), s]), M.gel2, { face: [-sd, 0, 0] });
    K.band(cs.map((s) => [sd * (tankIn(s) + 0.05), deckY(s, tankIn(s) + 0.05), s]), cs.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), C.deck, { ...walk, ...up });
    // rounded inner edge of the tank top, where the crew's legs go over
    K.pipe(cs.map((s) => [sd * (tankIn(s) + 0.05), deckY(s, tankIn(s) + 0.05) - 0.012, s]), 0.014, M.gel);
    // hiking strap down each side of the floor, and the ratchet block's cleat
    const hs = [[sd * 0.2, Y.floor + 0.015, 0.55], [sd * 0.24, Y.floor + 0.07, 1.0], [sd * 0.25, Y.floor + 0.08, 1.8], [sd * 0.22, Y.floor + 0.015, 2.35]];
    K.pipe(hs, 0.012, C.strap);
    // jib cleats on the tank tops and the spinnaker sheet blocks aft
    K.box(sd * (tankIn(2.55) + 0.1), sd * (tankIn(2.55) + 0.16), 2.45, 2.6, deckY(2.5, 0.6), deckY(2.5, 0.6) + 0.035, M.black);
    K.rod([sd * (edge(0.4) - 0.06), deckY(0.4, 0.7), 0.4], [sd * (edge(0.4) - 0.06), deckY(0.4, 0.7) + 0.06, 0.4], 0.022, M.black, { seg: 10 });
  }
  // forward end of the cockpit, floor up to the foredeck
  const fw = tankIn(f), fd = deckY(f, 0);
  K.sheet(f, [[-fw, Y.floor], [fw, Y.floor], [fw + 0.05, deckY(f, fw)], [0, fd], [-fw - 0.05, deckY(f, fw)]], M.gel2);
  K.box(-fw - 0.05, fw + 0.05, f - 0.03, f + 0.02, fd - 0.015, fd + 0.012, M.gel);

  // daggerboard case: a slot in a low moulded trunk in the floor, with the mainsheet's centre block on it
  const b0 = S.board - 0.17, b1 = S.board + 0.17, ct = 0.3;
  for (const sd of [-1, 1]) K.quad([[sd * 0.045, Y.floor, b0], [sd * 0.045, Y.floor, b1], [sd * 0.045, ct, b1], [sd * 0.045, ct, b0]], M.gel2, { face: [sd, 0, 0] });
  for (const [s, d] of [[b0, 1], [b1, -1]]) K.quad([[-0.045, Y.floor, s], [0.045, Y.floor, s], [0.045, ct, s], [-0.045, ct, s]], M.gel2, { face: [0, 0, d] });
  for (const sd of [-1, 1]) K.quad([[sd * 0.012, ct, b0], [sd * 0.045, ct, b0], [sd * 0.045, ct, b1], [sd * 0.012, ct, b1]], M.gel, up);
  for (const [s0, s1] of [[b0, b0 + 0.03], [b1 - 0.03, b1]]) K.quad([[-0.012, ct, s0], [0.012, ct, s0], [0.012, ct, s1], [-0.012, ct, s1]], M.gel, up);

  // foredeck: cambered, with the mast step and the sprit's exit
  const fs = range(f, SPEC.loa - 0.03, 0.12);
  K.grid(fs.map((s) => range(-1, 1, 0.125).map((q) => { const t = q * edge(s); return V(t, deckY(s, t), s); })), C.deck, { ...walk, ...up });
  K.grid(range(SPEC.loa - 0.03, SPEC.loa - 0.002, 0.014).map((s) => range(-1, 1, 0.5).map((q) => { const t = q * Math.max(0.005, edge(s)); return V(t, deckY(s, t), s); })), C.deck, up);
  // the strip of tank top forward of the cockpit is the foredeck too; an inspection port on it
  K.rod([0.18, deckY(4.0, 0.18), 4.0], [0.18, deckY(4.0, 0.18) + 0.012, 4.0], 0.06, M.black, { seg: 16 });
  // centre mainsheet block on a short post aft of the case
  K.rod([0, Y.floor, S.traveller], [0, 0.22, S.traveller], 0.02, M.black);
  K.rbox(-0.035, 0.035, S.traveller - 0.035, S.traveller + 0.035, 0.18, 0.26, M.black, 0.015);
}
