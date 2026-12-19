// Deck, cockpit, cabin trunk, windows and lifelines.

import { Do, sheer, deckY, roofY, trunkHalf, Y, S, COCKPIT, WELL, SPEC } from './lines.js';
import { range, V } from './hull.js';

export function buildDeck(K, M) {
  const walk = { walk: true }, edge = (s) => Do(s) - 0.03;

  // side decks, from the cockpit coaming and the cabin trunk out to the toe rail
  const side = [...range(S.cockpitAft, S.cockpitFwd, 0.25), ...range(S.cockpitFwd + 0.1, S.trunkFwd, 0.2)];
  const inner = (s) => (s <= S.cockpitFwd ? COCKPIT : trunkHalf(s));
  for (const sd of [-1, 1]) K.band(side.map((s) => [sd * inner(s), deckY(s, inner(s)), s]), side.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), M.nonskid, { ...walk, face: [0, 1, 0] });
  // the whole width aft of the cockpit and forward of the cabin
  const across = (ss) => K.grid(ss.map((s) => range(-1, 1, 0.1).map((f) => { const t = f * edge(s); return V(t, deckY(s, t), s); })), M.nonskid, { ...walk, face: [0, 1, 0] });
  across(range(0.02, S.cockpitAft, 0.23));
  across(range(S.trunkFwd, SPEC.loa - 0.12, 0.2));

  // cockpit: sole, seats, coamings, aft wall
  const [a, f] = [S.cockpitAft, S.cockpitFwd];
  K.quad([[-WELL, Y.cockpit, a], [WELL, Y.cockpit, a], [WELL, Y.cockpit, f], [-WELL, Y.cockpit, f]], M.teak, { ...walk, face: [0, 1, 0] });
  for (const sd of [-1, 1]) {
    K.quad([[sd * WELL, Y.cockpit, a], [sd * WELL, Y.cockpit, f], [sd * WELL, Y.seat, f], [sd * WELL, Y.seat, a]], M.gel2);                       // seat front
    K.quad([[sd * WELL, Y.seat, a], [sd * COCKPIT, Y.seat, a], [sd * COCKPIT, Y.seat, f], [sd * WELL, Y.seat, f]], M.teak, { ...walk, face: [0, 1, 0] });
    K.quad([[sd * COCKPIT, Y.seat, a], [sd * COCKPIT, Y.seat, f], [sd * COCKPIT, Y.coaming, f], [sd * COCKPIT, Y.coaming, a]], M.gel2);           // coaming
    K.box(sd * COCKPIT, sd * (COCKPIT + 0.04), a, f, Y.coaming - 0.02, Y.coaming, M.teak);
  }
  K.sheet(a, [[-COCKPIT, Y.cockpit], [COCKPIT, Y.cockpit], [COCKPIT, sheer(a)], [-COCKPIT, sheer(a)]], M.gel2);

  // cabin trunk: sides, top, front, and the aft end with the companionway
  const ts = range(f, S.trunkFwd, 0.2);
  for (const sd of [-1, 1]) K.band(ts.map((s) => [sd * trunkHalf(s), deckY(s, trunkHalf(s)), s]), ts.map((s) => [sd * trunkHalf(s), Y.roofEdge, s]), M.gel2);
  const roof = (s0, s1, cut) => {
    const ss = range(s0, s1, 0.2);
    if (!cut) return K.grid(ss.map((s) => range(-1, 1, 0.125).map((q) => V(q * trunkHalf(s), roofY(s, q * trunkHalf(s)), s))), M.nonskid, { ...walk, face: [0, 1, 0] });
    for (const sd of [-1, 1]) K.grid(ss.map((s) => range(0, 1, 0.25).map((q) => { const t = sd * (cut + (trunkHalf(s) - cut) * q); return V(t, roofY(s, t), s); })), M.nonskid, { ...walk, face: [0, 1, 0] });
  };
  roof(f, S.hatch, 0.32); roof(S.hatch, S.trunkFwd);
  K.quad([[-0.32, roofY(S.hatch, 0.32), S.hatch], [0.32, roofY(S.hatch, 0.32), S.hatch], [0.32, Y.roofEdge - 0.06, S.hatch], [-0.32, Y.roofEdge - 0.06, S.hatch]], M.gel2);   // hatch garage front
  const arch = (s) => range(-1, 1, 0.125).map((q) => [q * trunkHalf(s), roofY(s, q * trunkHalf(s))]);
  const h = trunkHalf(S.trunkFwd);
  K.sheet(S.trunkFwd, [[-h, deckY(S.trunkFwd, h)], [h, deckY(S.trunkFwd, h)], ...arch(S.trunkFwd).reverse()], M.gel2);
  K.sheet(f, [[-COCKPIT, Y.cockpit], [-0.32, Y.cockpit], [-0.32, roofY(f, 0.32)], [0.32, roofY(f, 0.32)], [0.32, Y.cockpit], [COCKPIT, Y.cockpit], ...arch(f).reverse().filter(([t]) => Math.abs(t) > 0.33)], M.gel2);

  // shut up, as the simulator draws her from outside: the drop board in and the hatch drawn aft
  K.shut(() => {
    K.leaves(f + 0.01, -0.32, 0.32, Y.cockpit, roofY(f, 0.32), 1, M.black, 0.03);
    K.box(-0.36, 0.36, f - 0.04, S.hatch + 0.04, roofY(S.hatch, 0.32) - 0.01, roofY(S.hatch, 0) + 0.03, M.gel);
  }, [0, Y.cockpit, f]);

  // windows: dark panes just proud of the trunk sides
  for (const sd of [-1, 1]) for (const [s0, s1] of [[3.4, 4.3], [4.5, 5.1]]) K.quad([[sd * 1.004, 1.3, s0], [sd * 1.004, 1.3, s1], [sd * 1.004, 1.5, s1], [sd * 1.004, 1.5, s0]], M.darkGlass, { face: [sd, 0, 0] });

  // stanchions, lifelines, pulpit and pushpit
  for (const sd of [-1, 1]) {
    const at = [0.5, 2.2, 3.9, 5.6, 7.2].map((s) => [sd * (edge(s) - 0.06), sheer(s) + 0.05, s]);
    for (const [t, y, s] of at) K.rod([t, y, s], [t, y + 0.62, s], 0.012, M.steel);
    for (const dy of [0.32, 0.62]) K.pipe([[sd * 0.55, sheer(0.05) + dy + 0.05, 0.05], ...at.map(([t, y, s]) => [t, y + dy, s]), [sd * 0.25, sheer(8.7) + dy + 0.05, 8.7]], 0.004, M.steel);
    K.rod([sd * 0.55, sheer(0.05) + 0.05, 0.05], [sd * 0.55, sheer(0.05) + 0.67, 0.05], 0.014, M.steel);
    K.rod([sd * 0.25, sheer(8.7) + 0.05, 8.7], [sd * 0.25, sheer(8.7) + 0.67, 8.7], 0.014, M.steel);
  }
  K.rod([-0.55, sheer(0.05) + 0.67, 0.05], [0.55, sheer(0.05) + 0.67, 0.05], 0.014, M.steel);
  K.pipe([[-0.25, sheer(8.7) + 0.67, 8.7], [0, sheer(9.0) + 0.67, 9.05], [0.25, sheer(8.7) + 0.67, 8.7]], 0.014, M.steel);
}
