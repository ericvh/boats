// Monohull 26, sport deck: side decks, the long open cockpit with its low benches, the low cabin trunk and
// companionway, foredeck, hatches, winches, cleats and the outboard bracket.

import { Do, sheer, deckY, roofY, trunkHalf, cockHalf, Y, S, WELL, SPEC } from './lines.js';
import { range, V } from './hull.js';

export function buildDeck(K, M, C) {
  const walk = { walk: true }, up = { face: [0, 1, 0] }, edge = (s) => Do(s) - 0.035;
  const a = S.cockpitAft, f = S.cockpitFwd;

  // side decks: cockpit edge (then the trunk) out to the toe rail
  const side = [...range(a, f, 0.25), ...range(f + 0.05, S.trunkFwd, 0.2)];
  const inner = (s) => (s <= f ? cockHalf(s) : trunkHalf(s));
  for (const sd of [-1, 1]) K.band(side.map((s) => [sd * inner(s), deckY(s, inner(s)), s]), side.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), C.nonskid, { ...walk, ...up });
  // a strip across the stern, and the foredeck
  const across = (ss, step = 0.1) => K.grid(ss.map((s) => range(-1, 1, step).map((q) => { const t = q * edge(s); return V(t, deckY(s, t), s); })), C.nonskid, { ...walk, ...up });
  across(range(0.0, a, a));
  across(range(S.trunkFwd, SPEC.loa - 0.12, 0.15));
  // the deck's outer edge, down to the toe rail at the very bow
  K.grid(range(SPEC.loa - 0.12, SPEC.loa - 0.01, 0.055).map((s) => range(-1, 1, 0.5).map((q) => { const t = q * Math.max(0.01, edge(s)); return V(t, deckY(s, t), s); })), C.nonskid, up);

  // cockpit: sole, bench fronts and tops, inner walls up to the deck, aft and forward ends
  const cs = range(a, f, 0.2);
  K.quad([[-WELL, Y.cockpit, a], [WELL, Y.cockpit, a], [WELL, Y.cockpit, f], [-WELL, Y.cockpit, f]], C.nonskid, { ...walk, ...up });
  for (const sd of [-1, 1]) {
    // forward and aft of the benches the sole runs out to the cockpit walls
    for (const [s0, s1] of [[a, S.bench0], [S.bench1, f]]) {
      const ss = range(s0, s1, Math.max(0.05, (s1 - s0) / 3));
      K.band(ss.map((s) => [sd * WELL, Y.cockpit, s]), ss.map((s) => [sd * cockHalf(s), Y.cockpit, s]), C.nonskid, { ...walk, ...up });
    }
    const bs = range(S.bench0, S.bench1, 0.2);
    K.quad([[sd * WELL, Y.cockpit, S.bench0], [sd * WELL, Y.cockpit, S.bench1], [sd * WELL, Y.bench, S.bench1], [sd * WELL, Y.bench, S.bench0]], M.gel2);
    K.band(bs.map((s) => [sd * WELL, Y.bench, s]), bs.map((s) => [sd * cockHalf(s), Y.bench, s]), C.nonskid, { ...walk, ...up });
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
    if (!cut) return K.grid(ss.map((s) => range(-1, 1, 0.125).map((q) => V(q * trunkHalf(s), roofY(s, q * trunkHalf(s)), s))), C.nonskid, { ...walk, ...up });
    for (const sd of [-1, 1]) K.grid(ss.map((s) => range(0, 1, 0.25).map((q) => { const t = sd * (cut + (trunkHalf(s) - cut) * q); return V(t, roofY(s, t), s); })), C.nonskid, { ...walk, ...up });
  };
  roof(f, S.hatch, hw); roof(S.hatch, S.trunkFwd);
  const arch = (s) => range(-1, 1, 0.125).map((q) => [q * trunkHalf(s), roofY(s, q * trunkHalf(s))]);
  const h = trunkHalf(S.trunkFwd);
  K.sheet(S.trunkFwd, [[-h, deckY(S.trunkFwd, h) - 0.01], [h, deckY(S.trunkFwd, h) - 0.01], ...arch(S.trunkFwd).reverse()], M.gel2);
  // aft end of the trunk, cockpit sole up, with the companionway opening
  const hf = trunkHalf(f);
  K.sheet(f, [[-cockHalf(f), Y.cockpit], [-hw, Y.cockpit], [-hw, roofY(f, hw)], [-hf, roofY(f, hf)], [-hf, deckY(f, hf)], [-cockHalf(f), deckY(f, cockHalf(f))]], M.gel2);
  K.sheet(f, [[cockHalf(f), Y.cockpit], [cockHalf(f), deckY(f, cockHalf(f))], [hf, deckY(f, hf)], [hf, roofY(f, hf)], [hw, roofY(f, hw)], [hw, Y.cockpit]], M.gel2);
  K.sheet(f, [[-hw, Y.cockpit], [hw, Y.cockpit], [hw, Y.cockpit + 0.32], [-hw, Y.cockpit + 0.32]], M.gel2);   // the sill
  K.box(-hw, hw, f - 0.01, f + 0.02, Y.cockpit + 0.32, Y.cockpit + 0.34, C.trim, walk);
  // a small chart plotter on the aft end of the trunk, to port of the companionway, where the helm can see it
  K.box(-0.63, -0.39, f - 0.018, f, 0.77, 0.97, M.black);
  K.quad([[-0.62, 0.78, f - 0.02], [-0.4, 0.78, f - 0.02], [-0.4, 0.96, f - 0.02], [-0.62, 0.96, f - 0.02]], M.black, { face: [0, 0, 1], screen: 'chart' });
  // companionway slides, and the moulded GRP sea hood slid forward, captive under two stainless cover plates
  const hy = roofY(S.hatch, hw), hz = roofY(S.hatch, 0);
  for (const sd of [-1, 1]) K.box(sd * hw, sd * (hw + 0.04), f, S.hatch + 0.55, hy - 0.005, hz + 0.035, M.gel);
  const hood = (d) => {
  K.box(-hw - 0.01, hw + 0.01, S.hatch - 0.05 + d, S.hatch + 0.55 + d, hz + 0.035, hz + 0.06, M.gel);
  K.box(-hw + 0.04, hw - 0.04, S.hatch - 0.06 + d, S.hatch - 0.05 + d, hz + 0.01, hz + 0.058, M.gel);      // its handhold lip
  for (const sd of [-1, 1]) K.box(sd * (hw - 0.025), sd * (hw + 0.045), S.hatch - 0.08 + d, S.hatch + 0.58 + d, hz + 0.06, hz + 0.064, M.steel);
  };
  K.ajar(() => hood(0));
  K.shut(() => { hood(f - S.hatch); K.box(-hw, hw, f - 0.006, f + 0.008, Y.cockpit + 0.34, hz + 0.04, M.gel); }, [0, Y.cockpit, f]);   // drawn aft, and the drop board in
  // channels for the one-piece drop board either side of the opening
  for (const sd of [-1, 1]) K.box(sd * (hw - 0.012), sd * (hw + 0.012), f - 0.012, f + 0.012, Y.cockpit + 0.32, roofY(f, hw), C.trim);
  // the inside faces of the opening
  for (const sd of [-1, 1]) K.quad([[sd * hw, Y.cockpit + 0.32, f], [sd * hw, Y.cockpit + 0.32, S.hatch], [sd * hw, roofY(S.hatch, hw), S.hatch], [sd * hw, roofY(f, hw), f]], M.liner2);
  K.quad([[-hw, roofY(S.hatch, hw) - 0.06, S.hatch], [hw, roofY(S.hatch, hw) - 0.06, S.hatch], [hw, roofY(S.hatch, hw), S.hatch], [-hw, roofY(S.hatch, hw), S.hatch]], M.gel2);

  // portlights: one long fixed window each side, in a black surround, following the trunk side's curve
  for (const sd of [-1, 1]) {
    const pane = (a0, a1, b0, b1, y0, y1, d, mat) => {
      const q = range(0, 1, 0.125), rail = (s0, s1, y) => q.map((u) => { const s = s0 + (s1 - s0) * u; return [sd * (trunkHalf(s) + d), y, s]; });
      K.band(rail(a0, a1, y0), rail(b0, b1, y1), mat, { face: [sd, 0, 0] });
    };
    pane(3.97, 5.18, 4.05, 5.08, 0.87, 0.99, 0.003, C.trim);
    pane(4.0, 5.15, 4.08, 5.05, 0.88, 0.98, 0.005, M.darkGlass);
  }
}
