// J/80 deck: side decks, the long open cockpit with its low benches, the low cabin trunk and
// companionway, foredeck, hatches, winches, cleats and the outboard bracket.

import { Do, sheer, deckY, roofY, trunkHalf, cockHalf, Y, S, WELL, SPEC } from './lines.js';
import { range, V } from './hull.js';

export function buildDeck(K, M, C) {
  const walk = { walk: true }, up = { face: [0, 1, 0] }, edge = (s) => Do(s) - 0.035;
  const a = S.cockpitAft, f = S.cockpitFwd;

  // side decks: cockpit edge (then the trunk) out to the toe rail
  const side = [...range(a, f, 0.25), ...range(f + 0.05, S.trunkFwd, 0.2)];
  const inner = (s) => (s <= f ? cockHalf(s) : trunkHalf(s));
  for (const sd of [-1, 1]) K.band(side.map((s) => [sd * inner(s), deckY(s, inner(s)), s]), side.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), M.nonskid, { ...walk, ...up });
  // a strip across the stern, and the foredeck
  const across = (ss, step = 0.1) => K.grid(ss.map((s) => range(-1, 1, step).map((q) => { const t = q * edge(s); return V(t, deckY(s, t), s); })), M.nonskid, { ...walk, ...up });
  across(range(0.0, a, a));
  across(range(S.trunkFwd, SPEC.loa - 0.12, 0.15));
  // the deck's outer edge, down to the toe rail at the very bow
  K.grid(range(SPEC.loa - 0.12, SPEC.loa - 0.01, 0.055).map((s) => range(-1, 1, 0.5).map((q) => { const t = q * Math.max(0.01, edge(s)); return V(t, deckY(s, t), s); })), M.nonskid, up);

  // cockpit: sole, bench fronts and tops, inner walls up to the deck, aft and forward ends
  const cs = range(a, f, 0.2);
  K.quad([[-WELL, Y.cockpit, a], [WELL, Y.cockpit, a], [WELL, Y.cockpit, f], [-WELL, Y.cockpit, f]], M.nonskid, { ...walk, ...up });
  for (const sd of [-1, 1]) {
    // forward and aft of the benches the sole runs out to the cockpit walls
    for (const [s0, s1] of [[a, S.bench0], [S.bench1, f]]) {
      const ss = range(s0, s1, Math.max(0.05, (s1 - s0) / 3));
      K.band(ss.map((s) => [sd * WELL, Y.cockpit, s]), ss.map((s) => [sd * cockHalf(s), Y.cockpit, s]), M.nonskid, { ...walk, ...up });
    }
    const bs = range(S.bench0, S.bench1, 0.2);
    K.quad([[sd * WELL, Y.cockpit, S.bench0], [sd * WELL, Y.cockpit, S.bench1], [sd * WELL, Y.bench, S.bench1], [sd * WELL, Y.bench, S.bench0]], M.gel2);
    K.band(bs.map((s) => [sd * WELL, Y.bench, s]), bs.map((s) => [sd * cockHalf(s), Y.bench, s]), M.nonskid, { ...walk, ...up });
    for (const s of [S.bench0, S.bench1]) K.quad([[sd * WELL, Y.cockpit, s], [sd * cockHalf(s), Y.cockpit, s], [sd * cockHalf(s), Y.bench, s], [sd * WELL, Y.bench, s]], M.gel2);
    // cockpit wall, sole to deck, following the deck edge
    K.band(cs.map((s) => [sd * cockHalf(s), Y.cockpit, s]), cs.map((s) => [sd * cockHalf(s), deckY(s, cockHalf(s)), s]), M.gel2, { face: [-sd, 0, 0] });
    // rounded lip where the wall meets the side deck
    K.pipe(cs.map((s) => [sd * cockHalf(s), deckY(s, cockHalf(s)) - 0.01, s]), 0.018, M.gel);
  }
  K.sheet(a, [[-cockHalf(a), Y.cockpit], [cockHalf(a), Y.cockpit], [cockHalf(a), deckY(a, cockHalf(a))], [-cockHalf(a), deckY(a, cockHalf(a))]], M.gel2);
  // under the cockpit sole: a closed floor seen from the cabin and from the transom
  K.quad([[-WELL, Y.cockpit - 0.04, a], [WELL, Y.cockpit - 0.04, a], [WELL, Y.cockpit - 0.04, f], [-WELL, Y.cockpit - 0.04, f]], M.liner2, { face: [0, -1, 0] });
  // scuppers in the transom
  for (const sd of [-1, 1]) K.rod([sd * 0.3, Y.cockpit + 0.03, 0.005], [sd * 0.3, Y.cockpit + 0.03, -0.006], 0.025, M.black, { seg: 10 });

  // cabin trunk: sides, top, sloping front, and the aft end with the companionway
  const ts = range(f, S.trunkFwd, 0.15);
  for (const sd of [-1, 1]) K.band(ts.map((s) => [sd * trunkHalf(s), deckY(s, trunkHalf(s)) - 0.01, s]), ts.map((s) => [sd * trunkHalf(s), roofY(s, trunkHalf(s)), s]), M.gel2);
  const hw = 0.3, roof = (s0, s1, cut) => {
    const ss = range(s0, s1, 0.15);
    if (!cut) return K.grid(ss.map((s) => range(-1, 1, 0.125).map((q) => V(q * trunkHalf(s), roofY(s, q * trunkHalf(s)), s))), M.nonskid, { ...walk, ...up });
    for (const sd of [-1, 1]) K.grid(ss.map((s) => range(0, 1, 0.25).map((q) => { const t = sd * (cut + (trunkHalf(s) - cut) * q); return V(t, roofY(s, t), s); })), M.nonskid, { ...walk, ...up });
  };
  roof(f, S.hatch, hw); roof(S.hatch, S.trunkFwd);
  const arch = (s) => range(-1, 1, 0.125).map((q) => [q * trunkHalf(s), roofY(s, q * trunkHalf(s))]);
  const h = trunkHalf(S.trunkFwd);
  K.sheet(S.trunkFwd, [[-h, deckY(S.trunkFwd, h) - 0.01], [h, deckY(S.trunkFwd, h) - 0.01], ...arch(S.trunkFwd).reverse()], M.gel2);
  // aft end of the trunk, cockpit sole up, with the companionway opening
  const hf = trunkHalf(f);
  K.sheet(f, [[-cockHalf(f), Y.cockpit], [-hw, Y.cockpit + 0.32], [-hw, roofY(f, hw)], [-hf, roofY(f, hf)], [-hf, deckY(f, hf)], [-cockHalf(f), deckY(f, cockHalf(f))]], M.gel2);
  K.sheet(f, [[cockHalf(f), Y.cockpit], [cockHalf(f), deckY(f, cockHalf(f))], [hf, deckY(f, hf)], [hf, roofY(f, hf)], [hw, roofY(f, hw)], [hw, Y.cockpit + 0.32]], M.gel2);
  K.sheet(f, [[-hw, Y.cockpit], [hw, Y.cockpit], [hw, Y.cockpit + 0.32], [-hw, Y.cockpit + 0.32]], M.gel2);   // the sill
  K.box(-hw, hw, f - 0.01, f + 0.02, Y.cockpit + 0.32, Y.cockpit + 0.34, C.trim, walk);
  // companionway slides and the sliding hatch, pushed forward
  for (const sd of [-1, 1]) K.box(sd * hw, sd * (hw + 0.04), f, S.hatch + 0.4, roofY(S.hatch, hw) - 0.005, roofY(S.hatch, hw) + 0.035, M.gel);
  K.box(-hw - 0.01, hw + 0.01, S.hatch - 0.05, S.hatch + 0.55, roofY(S.hatch, 0) + 0.035, roofY(S.hatch, 0) + 0.055, M.darkGlass);
  // the inside faces of the opening
  for (const sd of [-1, 1]) K.quad([[sd * hw, Y.cockpit + 0.32, f], [sd * hw, Y.cockpit + 0.32, S.hatch], [sd * hw, roofY(S.hatch, hw), S.hatch], [sd * hw, roofY(f, hw), f]], M.liner2);
  K.quad([[-hw, roofY(S.hatch, hw) - 0.06, S.hatch], [hw, roofY(S.hatch, hw) - 0.06, S.hatch], [hw, roofY(S.hatch, hw), S.hatch], [-hw, roofY(S.hatch, hw), S.hatch]], M.gel2);

  // portlights: two long dark windows each side
  for (const sd of [-1, 1]) {
    const at = (s, y) => [sd * (trunkHalf(s) + 0.004), y, s];
    K.quad([at(4.0, 0.88), at(5.15, 0.88), at(5.05, 0.98), at(4.08, 0.98)], M.darkGlass, { face: [sd, 0, 0] });
  }
  // forehatch on the foredeck
  const fh = [6.25, 6.75]; K.box(-0.26, 0.26, fh[0], fh[1], deckY(6.5, 0) - 0.01, deckY(6.5, 0) + 0.04, M.gel);
  K.box(-0.24, 0.24, fh[0] + 0.02, fh[1] - 0.02, deckY(6.5, 0) + 0.04, deckY(6.5, 0) + 0.055, M.darkGlass);
  // bowsprit housing: a ring at the stem where the sprit runs out
  K.rod([0, 0.98, SPEC.loa - 0.12], [0, 0.98, SPEC.loa + 0.01], 0.05, M.black, { seg: 14 });

  // winches: jib sheets on the cockpit edge, spinnaker sheets further aft; halyard winch on the cabin top
  const winch = (t, y, s, r = 0.055, hgt = 0.11) => { K.rod([t, y, s], [t, y + hgt, s], r, M.alu, { r2: r * 0.85, seg: 16 }); K.rod([t, y + hgt, s], [t, y + hgt + 0.015, s], r * 0.6, M.black, { seg: 12 }); };
  for (const sd of [-1, 1]) {
    for (const s of [3.2, 1.65]) { const t = sd * (cockHalf(s) + 0.13); winch(t, deckY(s, t), s); }
    winch(sd * 0.5, roofY(3.95, 0.5), 3.95, 0.045, 0.09);
    // clutches and cleats on the cabin top
    K.box(sd * 0.32, sd * 0.42, 4.1, 4.3, roofY(4.2, 0.37), roofY(4.2, 0.37) + 0.05, M.black);
    // jib cars on short tracks on the cabin top's side decks
    K.box(sd * 0.92, sd * 0.95, 3.9, 4.6, deckY(4.2, 0.93), deckY(4.2, 0.93) + 0.012, M.alu);
    K.box(sd * 0.9, sd * 0.97, 4.2, 4.28, deckY(4.2, 0.93) + 0.012, deckY(4.2, 0.93) + 0.05, M.black);
    // mooring cleats at the bow and quarters, chainplate on the side deck
    for (const s of [0.3, 7.0]) { const t = sd * (edge(s) - 0.12); K.box(t - 0.012, t + 0.012, s - 0.08, s + 0.08, deckY(s, t), deckY(s, t) + 0.035, M.alu); }
    const t = sd * (edge(S.chain) - 0.05); K.box(t - 0.01, t + 0.01, S.chain - 0.04, S.chain + 0.04, deckY(S.chain, t), deckY(S.chain, t) + 0.08, M.steel);
  }
  // outboard bracket on the port quarter of the transom, motor tilted up
  K.box(-0.62, -0.38, -0.08, -0.02, 0.45, 0.62, M.steel);
  K.rbox(-0.6, -0.4, -0.5, -0.12, 0.62, 0.88, M.black, 0.06);
  K.rod([-0.5, 0.65, -0.3], [-0.5, 0.75, -0.85], 0.03, M.black);
}
