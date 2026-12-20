// Monohull 60 - principal dimensions, hull lines and the stations of the layout.
//
// Version modelled: in-mast furling rig, standard deep keel (2.65 m), self-tacking jib, and the
// standard three-cabin, three-head layout (owner's suite forward, full-beam galley, port aft
// cabin en suite, starboard aft cabin with the day head). Sources: NOTES.md.
// The parts are built by the Monohull 54, B's code (src/boats/mono54b) from these numbers.
//
// Coordinates: t to starboard, y above the waterline, s forward of the transom.

import { makeLines } from '../mono54b/shape.js';

export const SPEC = {
  name: 'Monohull 60',
  short: 'Monohull 60',
  layout: 'in-mast furling, deep keel, 3 cabins and 3 heads, owner\'s suite forward',
  loa: 18.8, hullLength: 17.64, beam: 5.3, draft: 2.65,              // pub
  lwl: 16.9,                                                         // est (not published)
  displacement: 21500, ballast: 5000, airDraft: 24.5,                // pub
};

export const L = makeLines({
  id: 'mono60', plan: '60',
  hull: 17.64, sprit: 18.72,
  // ---- hull (estimated from the beam, length, draft and published photos; see NOTES.md)
  deckHalf: [[0, 2.33], [1.1, 2.47], [2.2, 2.57], [3.31, 2.62], [4.97, 2.65], [6.62, 2.65], [8.28, 2.62], [9.94, 2.51], [11.59, 2.31], [13.25, 1.99], [14.35, 1.7], [15.46, 1.31], [16.34, 0.93], [17.0, 0.55], [17.44, 0.23], [17.64, 0.05]],
  sheer: [[0, 1.46], [3.3, 1.48], [6.6, 1.52], [9.9, 1.58], [13.2, 1.68], [15.5, 1.77], [17.64, 1.87]],
  keelLine: [[0, 0.12], [0.55, 0], [1.66, -0.15], [3.31, -0.35], [4.97, -0.51], [6.62, -0.62], [8.28, -0.66], [9.94, -0.65], [11.59, -0.58], [13.25, -0.47], [14.9, -0.31], [16.34, -0.12], [17.17, 0], [17.44, 0.33], [17.58, 1.0], [17.64, 1.7]],
  nS: [[0, 4.6], [3.3, 4.4], [6.6, 3.8], [9.9, 3.2], [13.25, 2.6], [15.46, 2.2], [17.64, 1.8]],
  mS: [[0, 2.8], [3.3, 2.6], [6.6, 2.3], [9.9, 2.1], [13.25, 1.7], [15.46, 1.35], [17.64, 1.1]],
  ends: [0.5, 17.17],
  camber: 0.05,
  // ---- decks
  CP: 1.0, WCP: 2.1, TR0: 6.0, TRF: 14.6, TR1: 15.3,
  trunkHalf: [[6, 1.9], [8, 1.88], [10, 1.78], [12, 1.55], [13.5, 1.3], [14.6, 1.0], [15.3, 0.7]],
  crown: [[6, 2.27], [9, 2.28], [11, 2.25], [14.6, 2.14]],
  roofDrop: 0.1,
  spine: 0.7,   // half-width of the oak panel down the deckhead's middle (photos)
  roofWin: [[6.9, 9.55], [9.85, 10.75], [11.2, 12.6], [12.9, 14.2]], roofWinH: 0.2,   // coachroof side windows: slim strips, each with an opening port forward (photos)
  head: 2.02, cove: 0.32,   // saloon headroom under the deckhead lining (builder's provisional spec sheet)
  hatchLen: 1.1, hatchHalf: 0.45,
  bench: { s0: 2.85, s1: 5.75, w: 0.55 },
  table: { s0: 3.15, s1: 5.45, t0: 0.5, t1: 1.2 },
  wheel: { s: 1.9, t: 1.3, r: 0.6 },
  helmSeat: { s0: 0.3, s1: 0.9 },
  keelFin: { root: [8.8, 10.5], tip: [9.0, 10.1], y: -2.35, bulb: [0.25, 0.22, 1.45] },   // draft 2.65 m (pub)
  rudder: { s: 1.7, y: -1.64, x: 1.35, cant: 15 }, prop: 5.2,   // two of them: how deep their feet are, how far out, and their splay in degrees (est)
  roofHatches: [[7.6, 8.2, -0.32, 0.32], [9.4, 10.0, -0.32, 0.32], [7.6, 8.1, 0.9, 1.3], [7.6, 8.1, -1.3, -0.9], [12.1, 12.6, -0.3, 0.3]],
  jibTrack: { s: 11.8, w: 0.9 },
  stanchions: [1.8, 4.0, 6.2, 8.4, 10.6, 12.8, 14.9],
  hullWin: [[7.8, 11.3, 1.02, 1.2], [14.4, 15.75, 1.14, 1.27]],   // the forward pair in the owner's cabin, beside the berth
  // ---- interior
  SOLE: -0.05, SOLE2: 0.12, SOLEA: -0.3,
  AFT: 1.6, S1: 7.7, lobby: 0.52, steps: 5,
  G0: 11.55,         // aft end of the galley
  BOWN: 12.95, BFORE: 16.45,   // forward bulkhead: far enough forward for a 1.85 m island berth past the owner's head
  aftDoor: { port: [0.95, 1.6] },
  ownerDoor: [-0.55, 0.05],   // door into the owner's suite, a little to port (photos)
  // ---- rig
  mast: { s: 11.0, top: 24.5 }, GN: 3.55, boomEnd: 3.6,
  // composite top with the arch (top.js), from the builder's photographs (../mono54b/NOTES.md): flat top
  // at y, the mainsheet at s on its front; blade legs from leg[0] to leg[1] at |t| = t; the top from the
  // legs aft to `aft`, half-widths aft and forward, fascia depth, side rails' width, posts [t, s]
  arch: { s: 6.35, top: 3.25, leg: [6.15, 6.55], t: 1.66 },
  top: { kind: 'hardtop', aft: 0.95, half: [1.66, 1.72], y: 3.25, fascia: 0.28, rail: 0.25, post: [0.85, 2.95] },
  hood: { s1: 8.15, half: [1.52, 1.35] },   // sprayhood: foot on the coachroof, half-widths aft and at the foot
  spreaders: [9.8, 16.6],
  chain: { t: 2.0, s: 10.5 },
  tack: [0, 1.97, 17.55],
});
