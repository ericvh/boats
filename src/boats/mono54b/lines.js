// Monohull 54, B - principal dimensions, hull lines and the stations of the layout.
//
// Version modelled: in-mast furling rig, deep cast-iron keel, self-tacking jib, and the standard
// three-cabin, two-head owner's layout (owner's suite forward, two double cabins aft sharing a
// starboard head). Sources and what is traced or estimated: NOTES.md.
//
// Coordinates: t to starboard, y above the waterline, s forward of the transom.

import { makeLines } from './shape.js';

export const SPEC = {
  name: 'Monohull 54, B',
  short: 'Monohull 54, B',
  layout: 'in-mast furling, deep keel, 3 cabins and 2 heads, owner\'s suite forward',
  loa: 17.12, hullLength: 15.98, beam: 5.0, draft: 2.5, lwl: 15.4,   // pub
  displacement: 16600, ballast: 4500, airDraft: 24.0,                 // pub
};

export const L = makeLines({
  id: 'mono54b', plan: '54',
  hull: 15.98, sprit: 16.95,
  // ---- hull (estimated from the beam, length, waterline, draft and published photos; see NOTES.md)
  deckHalf: [[0, 2.2], [1, 2.33], [2, 2.42], [3, 2.47], [4.5, 2.5], [6, 2.5], [7.5, 2.47], [9, 2.37], [10.5, 2.18], [12, 1.88], [13, 1.6], [14, 1.24], [14.8, 0.88], [15.4, 0.52], [15.8, 0.22], [15.98, 0.05]],
  sheer: [[0, 1.38], [3, 1.4], [6, 1.44], [9, 1.5], [12, 1.59], [14, 1.67], [15.98, 1.76]],
  keelLine: [[0, 0.12], [0.5, 0.0], [1.5, -0.14], [3, -0.32], [4.5, -0.46], [6, -0.56], [7.5, -0.6], [9, -0.59], [10.5, -0.53], [12, -0.43], [13.5, -0.28], [14.8, -0.11], [15.55, 0.0], [15.8, 0.3], [15.92, 0.9], [15.98, 1.6]],
  nS: [[0, 4.6], [3, 4.4], [6, 3.8], [9, 3.2], [12, 2.6], [14, 2.2], [15.98, 1.8]],
  mS: [[0, 2.8], [3, 2.6], [6, 2.3], [9, 2.1], [12, 1.7], [14, 1.35], [15.98, 1.1]],
  ends: [0.45, 15.55],
  camber: 0.05,
  // ---- decks
  CP: 0.95,          // cockpit sole
  WCP: 1.95,         // half-width of the cockpit well
  TR0: 5.4,          // aft face of the coachroof (and forward end of the cockpit)
  TRF: 12.0,         // where the coachroof starts to slope down to the foredeck
  TR1: 12.8,         // forward end of the coachroof
  trunkHalf: [[5.4, 1.78], [7, 1.76], [8.5, 1.68], [10, 1.5], [11, 1.32], [12, 1.05], [12.8, 0.7]],
  crown: [[5.4, 2.17], [8, 2.18], [10, 2.16], [12, 2.07]],
  roofDrop: 0.1,
  spine: 0.36,   // half-width of the oak panel down the deckhead's middle (photos)
  roofWin: [[6.1, 8.55], [8.85, 10.1], [10.45, 11.75]], roofWinH: 0.2,   // coachroof side windows: slim strips, each with an opening port forward (photos)
  head: 2.0, cove: 0.32,   // saloon headroom under the deckhead lining (builder's provisional spec sheet)
  hatchLen: 1.0, hatchHalf: 0.42,                  // companionway
  bench: { s0: 2.55, s1: 5.15, w: 0.52 },          // cockpit benches, outboard
  table: { s0: 2.85, s1: 4.85, t0: 0.5, t1: 1.15 },
  wheel: { s: 1.75, t: 1.2, r: 0.55 },
  helmSeat: { s0: 0.3, s1: 0.85 },
  keelFin: { root: [7.9, 9.45], tip: [8.05, 9.1], y: -2.22, bulb: [0.22, 0.2, 1.3] },   // deep keel, draft 2.50 m (pub)
  rudder: { s: 1.55, y: -1.5, x: 1.25, cant: 15 }, prop: 4.6,   // two of them: how deep their feet are, how far out, and their splay in degrees (est)
  roofHatches: [[6.9, 7.5, -0.3, 0.3], [8.5, 9.1, -0.3, 0.3], [6.9, 7.35, 0.85, 1.25], [6.9, 7.35, -1.25, -0.85]],
  jibTrack: { s: 10.75, w: 0.85 },
  stanchions: [1.7, 3.7, 5.7, 7.7, 9.7, 11.7, 13.4],
  hullWin: [[6.4, 8.05, 0.98, 1.14], [8.4, 9.95, 0.98, 1.14], [11.95, 13.4, 1.08, 1.2]],   // [s0, s1, y0, y1] each side: three long ports (Cruising World), the forward one in the owner's cabin
  // ---- interior
  SOLE: -0.05,      // saloon, lobby and heads
  SOLEA: -0.3,      // aft cabins: a step down from the lobby, so the berths under the cockpit get about 0.7 m above the mattress
  SOLE2: 0.12,      // owner's cabin, a step up
  AFT: 1.5,          // aft wall of the aft cabins (forward wall of the tender garage)
  S1: 7.0,          // forward wall of the aft cabins; the lobby at the foot of the companionway ends here
  lobby: 0.5,       // half-width of the lobby (the aft cabin doors are in its sides)
  steps: 4,
  BOWN: 10.25,       // bulkhead between saloon and owner's cabin
  BFORE: 13.9,       // forward bulkhead (sail locker beyond)
  // ---- rig
  mast: { s: 10.0, top: 24.0 }, GN: 3.35, boomEnd: 3.45,
  // arch, bimini and sprayhood (top.js), from the builder's photographs (NOTES.md): the arch's top at the
  // mainsheet (s), its legs raked forward to feet on the coachroof sides (foot); the bimini from the arch
  // to `aft`, half-widths aft and forward, its height aft (y), posts [t, s], clear windows [s, t]
  arch: { s: 5.75, top: 2.92, foot: 6.25 },
  top: { kind: 'bimini', aft: 1.0, half: [1.55, 1.45], y: 2.95, post: [0.75, 2.45], win: [2.1, 0.7] },
  hood: { s1: 7.52, half: [1.24, 1.12] },   // sprayhood: foot on the coachroof, half-widths aft and at the foot
  spreaders: [9.6, 16.2],
  chain: { t: 1.82, s: 9.55 },
  tack: [0, 1.86, 15.88],
});
