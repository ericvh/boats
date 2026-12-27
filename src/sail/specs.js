// Sailing specifications of each boat: what the physics runs on.
//
// pub  = published by the builder or an independent review (source given)
// model = read off this project's own 3D model (which was traced from builder drawings)
// est  = estimated here, because nothing published was found
//
// Lengths in metres, areas in m2, masses in kg. Positions are boat coordinates:
// s = forward of the stern, y = above the waterline (see src/boats/README.md).
// main.boomMax is how far the boom swings before it meets the shrouds, less a degree or so (boomStop in tests/clearance.js).
// phrf: { rating, src, est }: her PHRF rating where one is published for her design (est: true if it is not quite that). Without it she is rated from her polars (phrf.js).
// poleMax, whiskerMax: the same for a spinnaker pole and for the whisker pole of a jib or genoa (monohulls only), degrees round from dead ahead (75 if not given).
// tune: { sails, rough, wave }: constants of the physics (TUNE in boat.js) fitted to her alone; tests/polar-fit.js prints them. No boat has any yet.
// The heights of the clews are set so that the sails clear the coachroof (tests/clearance.js); the physics does not use them.
//
// hull.wl / hull.yk / hull.sheer are the waterline half-breadth, canoe-body depth and deck height
// of one hull, copied from src/boats/<id>/lines.js (model). If those lines change, copy them again.

const ft2 = 0.09290304;

/** Offwind sails share this shape: kind picks the aerodynamic table in aero.js. */
const sail = (id, name, kind, area, tack, head, clew, src) => ({ id, name, kind, area, tack, head, clew, src });

/**
 * A symmetric spinnaker for a boat, of the size ORC assumes when none is measured (VPP 2023, 5.2.3): luff 0.95 of the hypotenuse of
 * hoist and pole, foot 1.8 poles, half width three quarters of that. All est. On a monohull the pole is as long as the foretriangle's
 * base and hangs on the mast; a catamaran needs none, her two bows hold the corner out, so the mast-to-bow distance stands for it.
 * pole: { len, s: the mast's front, max: how far round it goes before it meets the shrouds, degrees (spec.poleMax, else 75; poleStop in tests/clearance.js) } or { beam: each bow off the centreline, max }.
 */
export function symmetric(S) {
  const jib = S.headsails[0], light = S.headsails.findLast((h) => ['code0', 'gennaker', 'spinnaker'].includes(h.kind)), head = light ? light.head : [jib.head[0] + 0.1, jib.head[1]], mast = S.main.neck[1] + 0.15;
  const bow = S.mono ? mast + (jib.tack[1] - mast) : S.hull.wl.at(-1)[0], len = S.mono ? bow - mast : Math.hypot(bow - mast, S.hull.c), y = S.mono ? S.main.neck[0] + 0.1 : S.hull.deck + 1.1;
  const area = 1.2 * len * 0.95 * Math.hypot(head[0] - S.hull.deck, len), foot = 1.55 * len;
  return { ...sail('symmetric', 'Symmetric spinnaker', 'symmetric', +area.toFixed(area < 50 ? 1 : 0), [y, bow], head, [y + (S.mono ? 0 : 0.4), bow - foot], 'est'), foot, pole: S.mono ? { len, s: mast, max: S.poleMax ?? 75 } : { beam: S.hull.c, max: 60 } };
}

/**
 * Storm sails for a boat, as large as the World Sailing Offshore Special Regulations 2026-2027 allow (4.27): a storm jib of 5% of the
 * foretriangle's height squared, its luff at most 65% of that height; a trysail of 17.5% of the mainsail's hoist times its foot,
 * half the leech times the distance from it to the tack. How each is cut within that is est: the jib's luff is half the height, set
 * on the forestay over the furled headsail; the trysail's 0.42 of the hoist, its tack above the mainsail stowed on the boom.
 * Returns { jib, trysail }, the first like any headsail.
 */
export function stormSails(S) {
  const J = S.headsails[0], M = S.main, I = J.head[0] - S.hull.deck, L = 0.5 * I, up = 0.06 * I, rake = (J.head[1] - J.tack[1]) / (J.head[0] - J.tack[0]), off = S.mono ? 0.07 : 0.13, on = (y) => [y, J.tack[1] + rake * (y - J.tack[0]) - off];
  const tack = on(J.tack[0] + up), head = on(tack[0] + L * Math.cos(Math.atan(rake))), area = 0.05 * I * I, rise = 0.12 * L, foot = (2 * area - (head[1] - tack[1]) * rise) / (head[0] - tack[0]);
  const P = M.head[0] - M.neck[0], E = M.neck[1] - M.clew[1], lean = (M.head[1] - M.neck[1]) / P, y = M.neck[0] + Math.max(0.35, 0.055 * P), at = (h) => [h, M.neck[1] + lean * (h - M.neck[0]) - (S.mono ? 0.06 : 0.1)], A = 0.175 * P * E, hoist = 0.42 * P, low = 0.1 * hoist;
  return { jib: sail('storm', 'Storm jib', 'storm', +area.toFixed(1), tack, head, [tack[0] + rise, tack[1] - foot], 'OSR 4.27.4'),
    trysail: sail('trysail', 'Trysail', 'trysail', +A.toFixed(1), at(y), at(y + hoist), [y + low, at(y)[1] - (2 * A - lean * hoist * low) / hoist], 'OSR 4.27.2') };
}
/**
 * A mainsail's battens: n of them, the top `full` running right across from the leech to the luff, the others in from the leech
 * only. A main that rolls into the mast has none. Unless her spec says otherwise (est): a catamaran's square-topped main is battened
 * right across, a monohull's has four short ones.
 */
export const battensOf = (S) => { const B = S.main.battens ?? (S.mono ? { n: 4, full: 0 } : { n: 6, full: 6 }); return { n: B.n, full: B.full ?? 0 }; };
/** Give a boat her storm sails: the jib last of her headsails, the trysail beside the main. An open dinghy goes home instead. */
export function fitOut(S) { if (S.unballasted || S.trysail || !S.headsails.length) return S; const W = stormSails(S); S.headsails = [...S.headsails, W.jib]; S.trysail = W.trysail; return S; }

/** Where the headstay meets the bow, [y, s]: the tack of her working headsail, or, on a boat with a mainsail alone, the deck just back from the stem. */
export const bowOf = (S) => S.headsails[0]?.tack || [S.hull.deck, S.mono ? S.hull.deckHalf.at(-1)[0] - 0.1 : S.hull.wl.at(-1)[0]];

export const SAILING = {
  cruisingcat51: {
    displacement: 18100,                                         // pub: builder; SAIL 39,904 lb
    weighed: 'light ship: no crew, fuel, water or stores',       // what that displacement counts, in words (the Model view's figures)
    lwl: 15.42,                                                  // pub: SAIL (50 ft 7 in)
    hull: {
      c: 2.915,
      wl: [[0.05, 0.5], [1, 0.62], [3, 0.72], [6, 0.76], [9, 0.72], [11, 0.6], [13, 0.4], [14.5, 0.18], [15.2, 0.05], [15.47, 0]],
      yk: [[0.05, -0.12], [1, -0.35], [3, -0.62], [6, -0.75], [9, -0.74], [12, -0.6], [14, -0.42], [15, -0.3], [15.47, -0.25]],
      deck: 2.05,
    },
    kg: 1.5,                                                     // est
    keel: { kind: 'fixed', draft: 1.3, chord: 3.3, s: 7.8 },     // draft pub; stub keels pub (SAIL); chord est
    rudder: { draft: 1.05, chord: 0.55, s: 1.1 },                // est
    main: { area: 95, neck: [4.4, 9.38], clew: [5.3, 1.85], head: [22.9, 9.06], boomMax: 61 },     // area pub; rig model
    tackle: { roller: [1.91, 16.05] },                       // model: bow roller
    headsails: [
      sail('genoa', 'Genoa', 'genoa', 59, [1.95, 15.1], [21.4, 9.1], [4.1, 7.4], 'pub'),
      sail('code0', 'Code 0', 'code0', 125, [1.9, 15.7], [22.2, 9.1], [4.0, 4.0], 'est'),
    ],
    windage: { front: 23, side: 42, y: 2.1 },                    // est from the model
    engine: { n: 2, kw: 44, sep: 2.9 },                          // pub: 2 x 60 hp
  },
  // Cruising cat 51, flybridge: the Cruising cat 51 hull and rig (model: ../boats/cruisingcat51fly/), with the boom raised over the flybridge hardtop
  // and more windage up high. Main and genoa areas as published for the Cruising cat 51 (YACHT, 27.10.2026).
  cruisingcat51fly: {
    displacement: 18100,                                         // est: the Cruising cat 51's; none published for the Fly yet
    weighed: 'light ship: no crew, fuel, water or stores',
    lwl: 15.42,
    hull: {
      c: 2.915,
      wl: [[0.05, 0.5], [1, 0.62], [3, 0.72], [6, 0.76], [9, 0.72], [11, 0.6], [13, 0.4], [14.5, 0.18], [15.2, 0.05], [15.47, 0]],
      yk: [[0.05, -0.12], [1, -0.35], [3, -0.62], [6, -0.75], [9, -0.74], [12, -0.6], [14, -0.42], [15, -0.3], [15.47, -0.25]],
      deck: 2.05,
    },
    kg: 1.6,                                                     // est: the flybridge and hardtop sit high
    keel: { kind: 'fixed', draft: 1.3, chord: 3.3, s: 7.8 },
    rudder: { draft: 1.05, chord: 0.55, s: 1.1 },
    main: { area: 95, neck: [5.65, 9.38], clew: [5.8, 1.85], head: [22.9, 9.06], boomMax: 61 },     // area pub; rig model
    tackle: { roller: [1.91, 16.05] },                       // model: bow roller
    headsails: [
      sail('genoa', 'Genoa', 'genoa', 59, [1.95, 15.1], [21.4, 9.1], [4.1, 7.4], 'pub'),
      sail('code0', 'Code 0', 'code0', 125, [1.9, 15.7], [22.2, 9.1], [4.0, 4.0], 'est'),
    ],
    windage: { front: 26, side: 47, y: 2.4 },                    // est from the model
    engine: { n: 2, kw: 42, sep: 2.9 },                          // pub: Cruising cat 51, 2 x 57 hp
  },
  // Cruising cat 51, B: another builder's 51, with a flybridge as standard (model: ../boats/cruisingcat51b/). Published: the builder's
  // specification sheet of November 2023; YACHT; Yachting World.
  cruisingcat51b: {
    displacement: 19914, lwl: 14.31,                             // pub: builder
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.75,
      wl: [[0.87, 0.66], [2.0, 0.74], [4.0, 0.81], [6.5, 0.83], [9.0, 0.8], [11.0, 0.7], [13.0, 0.48], [14.3, 0.23], [15.15, 0]],
      yk: [[0.87, -0.12], [2.0, -0.38], [4.0, -0.62], [6.0, -0.72], [8.5, -0.73], [11.0, -0.7], [13.0, -0.62], [14.4, -0.52], [15.15, -0.4]],
      deck: 1.85,
    },
    kg: 1.65,                                                    // est: the flybridge, bimini and high boom
    keel: { kind: 'fixed', draft: 1.4, chord: 3.2, s: 7.4 },     // draft pub; chord est
    rudder: { draft: 1.12, chord: 0.55, s: 1.85 },               // est
    main: { area: 95, neck: [5.4, 9.57], clew: [5.67, 1.74], head: [22.85, 8.2], boomMax: 40 },    // area pub; corners from the builder's profile drawing; the boom meets the swept shrouds at 41 deg
    tackle: { roller: [1.46, 14.95] },                       // model: bow roller
    headsails: [
      sail('genoa', 'Genoa', 'genoa', 53, [2.1, 14.58], [19.6, 8.72], [4.1, 7.93], 'pub'),
      sail('code0', 'Code 0', 'code0', 101, [1.95, 15.48], [22.2, 8.45], [4.2, 5.2], 'pub'),
    ],
    windage: { front: 27, side: 46, y: 2.4 },                    // est from the model
    engine: { n: 2, kw: 60, sep: 2.75 },                         // pub: 2 x 80 hp
  },
  // Explorer cat 48: an aluminium long-distance catamaran. Lengths, draft, weight, tanks, engines and mast height published; positions traced
  // from the builder's side view and plan (src/boats/explorercat48/NOTES.md).
  explorercat48: {
    displacement: 17000, lwl: 14.4,                              // pub: builder, empty (magazines say 20 t); lwl read off the side view
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {                                                      // model: src/boats/explorercat48/lines.js
      c: 3.02,
      wl: [[0.12, 0.3], [1, 0.46], [2.4, 0.61], [4.3, 0.735], [6.5, 0.79], [8.5, 0.775], [10, 0.69], [11.3, 0.56], [12.5, 0.38], [13.6, 0.18], [14.3, 0.055], [14.55, 0]],
      yk: [[0.12, -0.06], [1.5, -0.27], [2.9, -0.48], [4.3, -0.64], [7.1, -0.83], [9.5, -0.81], [11.3, -0.75], [12.8, -0.55], [13.9, -0.36], [14.55, -0.22]],
      deck: 1.5,
    },
    kg: 1.45,                                                    // est
    keel: { kind: 'fixed', draft: 1.5, chord: 4.0, s: 9.1 },     // draft pub; long keels to stand on, outline traced
    rudder: { draft: 1.46, chord: 0.6, s: 3.2 },                 // traced: each on a skeg of its own, 3 m forward of the stern
    main: { area: 52, neck: [3.9, 8.86], clew: [4.15, 3.6], head: [23.6, 8.05], boomMax: 61, battens: { n: 0 } },   // 92 m2 with the jib pub (YACHT); how it divides est from the side view. It rolls into the mast, so no battens
    tackle: { roller: [1.55, 14.5] },                            // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 40, [2.1, 14.42], [18.3, 8.72], [3.5, 9.75], 'est'),
      sail('spinnaker', 'Asymmetric spinnaker', 'spinnaker', 148, [1.95, 14.45], [22.9, 8.3], [3.2, 2.6], 'est'),       // the builder's 240 m2 in all, less the 92
    ],
    windage: { front: 22, side: 39, y: 1.9 },                    // est from the model
    engine: { n: 2, kw: 42, sep: 3.02 },                         // pub: 2 x 57 hp
  },
  cruisingcat48: {
    displacement: 16700, lwl: 14.4,                              // pub: builder; YACHT
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.89,
      wl: [[0, 0.56], [1, 0.71], [2.4, 0.845], [6, 0.87], [8.5, 0.85], [10.5, 0.77], [11.5, 0.71], [12.2, 0.6], [13.2, 0.33], [14.1, 0.1], [14.4, 0]],
      yk: [[0, -0.14], [1, -0.33], [3, -0.54], [6, -0.64], [8.5, -0.64], [11, -0.57], [13, -0.46], [14.1, -0.34], [14.43, -0.28]],
      deck: 2.0,
    },
    kg: 1.5,
    keel: { kind: 'fixed', draft: 1.64, chord: 2.9, s: 7.4 },    // draft pub
    rudder: { draft: 1.1, chord: 0.55, s: 1.0 },
    main: { area: 85, neck: [4.37, 9.08], clew: [5.05, 1.8], head: [22.0, 8.76], boomMax: 61 },    // area pub: YACHT
    tackle: { roller: [1.65, 14.35] },                       // model: bow roller
    headsails: [
      sail('genoa', 'Genoa', 'genoa', 49, [2.0, 14.12], [20.5, 8.8], [3.9, 7.2], 'pub'),
      sail('gennaker', 'Gennaker', 'gennaker', 140, [1.9, 14.8], [21.9, 8.8], [3.2, 3.6], 'pub'),
    ],
    windage: { front: 22, side: 39, y: 2.1 },
    engine: { n: 2, kw: 33, sep: 2.9 },                          // pub: 2 x 45 hp
  },
  // Cruising cat 46, A (model: ../boats/cruisingcat46a/). Sail areas and weight as the builder gives them; YACHT and boat-specs.com give larger
  // sails (87 to 90 m2 and 50.5 m2).
  cruisingcat46a: {
    displacement: 16300,                                         // pub: builder; YACHT 16.6 t, SAIL 34,773 lb
    weighed: 'light ship: no crew, fuel, water or stores',
    lwl: 13.72,                                                  // pub: SAIL (45 ft)
    hull: {
      c: 2.87,
      wl: [[0.05, 0.52], [1, 0.64], [3, 0.74], [5.5, 0.78], [8, 0.75], [10, 0.62], [11.7, 0.42], [12.9, 0.19], [13.5, 0.06], [13.72, 0]],
      yk: [[0.05, -0.11], [1, -0.33], [3, -0.57], [5.5, -0.68], [8, -0.67], [10.5, -0.56], [12.5, -0.4], [13.4, -0.29], [13.72, -0.24]],
      deck: 1.88,
    },
    kg: 1.6,                                                     // est: the flybridge and bimini sit high
    keel: { kind: 'fixed', draft: 1.37, chord: 3.0, s: 6.9 },    // draft pub; chord est
    rudder: { draft: 1.08, chord: 0.55, s: 1.25 },               // est
    main: { area: 80.5, neck: [5.78, 6.67], clew: [5.92, 0.75], head: [22.7, 6.54], boomMax: 60 },    // area pub: square-topped; rig model
    tackle: { roller: [1.57, 14.2] },                        // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 46.5, [2.15, 13.15], [18.8, 6.78], [3.95, 7.45], 'pub'),
      sail('code0', 'Code 0', 'code0', 105, [2.1, 14.42], [19.4, 6.75], [4.1, 3.4], 'pub'),
    ],
    windage: { front: 25, side: 39, y: 2.5 },                    // est from the model
    engine: { n: 2, kw: 42, sep: 2.87 },                         // pub: builder, 2 x 57 hp
  },
  // Cruising cat 46, B. Published: Yachting World, YACHT, SAIL and Multihulls World (addresses in src/boats/cruisingcat46b/NOTES.md)
  cruisingcat46b: {
    displacement: 17670, lwl: 13.42,                             // pub: Yachting World (YACHT and Multihulls World give 17.2 t)
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.62,
      wl: [[0, 0.58], [1, 0.72], [2.5, 0.84], [5.5, 0.87], [8, 0.83], [9.5, 0.74], [10.7, 0.6], [11.8, 0.4], [12.7, 0.2], [13.2, 0.08], [13.42, 0]],
      yk: [[0, -0.16], [1, -0.4], [3, -0.63], [6, -0.75], [8.5, -0.73], [11, -0.61], [12.5, -0.47], [13.42, -0.3], [13.87, -0.22]],
      deck: 2.12,
    },
    kg: 1.6,                                                     // est
    keel: { kind: 'fixed', draft: 1.65, chord: 3.3, s: 6.4 },    // draft pub; chord traced; s is a third of the way aft of its raked leading edge, where a fin lifts: with its middle (5.75) she has 2 degrees of lee helm
    rudder: { draft: 1.44, chord: 0.52, s: 0.8 },                // traced
    main: { area: 86.5, neck: [4.72, 7.44], clew: [5.2, 0.65], head: [22.5, 6.1], boomMax: 55 },    // area pub: YACHT; rig traced
    tackle: { roller: [1.75, 13.7] },                        // model: bow roller
    headsails: [
      sail('genoa', 'Genoa', 'genoa', 57.9, [2.15, 13.45], [19.8, 6.8], [4.95, 6.6], 'pub'),
      sail('code0', 'Code 0', 'code0', 79, [2.15, 14.4], [21.6, 6.5], [4.4, 5.8], 'pub'),
      sail('gennaker', 'Gennaker', 'gennaker', 198, [2.15, 14.4], [22.0, 6.5], [3.6, 2.2], 'pub'),
    ],
    windage: { front: 23, side: 41, y: 2.3 },                    // est from the model
    engine: { n: 2, kw: 33, sep: 2.62 },                     // pub: 2 x 45 hp
  },
  perfcat54: {
    displacement: 12800, lwl: 16.0,                              // pub: builder; lwl model
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.97,
      wl: [[0.05, 0.58], [1, 0.64], [3, 0.73], [5, 0.78], [7, 0.79], [9, 0.73], [10, 0.68], [11, 0.61], [12.5, 0.49], [14.25, 0.3], [15.3, 0.15], [16, 0.015]],
      yk: [[0.05, -0.03], [1, -0.1], [2, -0.22], [3, -0.35], [4, -0.45], [6, -0.55], [8, -0.55], [10, -0.5], [12, -0.41], [14, -0.25], [15.5, -0.1], [16, -0.04]],
      deck: 2.1,
    },
    kg: 1.4,
    keel: { kind: 'board', draft: 2.35, draftUp: 0.6, chord: 0.78, s: 7.93 },   // draft pub; chord and position model
    rudder: { draft: 1.05, chord: 0.45, s: 0.8 },                // draft pub
    main: { area: 99, neck: [3.95, 9.14], clew: [4.5, 1.65], head: [23.5, 8.64], boomMax: 56 },    // pub: Multihulls World
    headsails: [
      sail('solent', 'Solent', 'jib', 45, [2.3, 15.1], [21.9, 8.7], [3.6, 8.9], 'pub'),
      sail('gennaker', 'Gennaker', 'gennaker', 169, [2.1, 17.1], [23.2, 8.66], [3.2, 3.6], 'pub'),
    ],
    windage: { front: 20, side: 41, y: 1.9 },
    engine: { n: 2, kw: 20, sep: 2.97 },                         // pub: 2 x 20 kW electric
  },
  perfcat50: {
    displacement: 12800, lwl: 15.25,                             // pub: builder
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.77,
      wl: [[0, 0.6], [1.5, 0.67], [3, 0.7], [5.4, 0.715], [7.2, 0.7], [9, 0.63], [10.2, 0.54], [11.5, 0.415], [12.5, 0.3], [13.5, 0.185], [14.5, 0.08], [15.1, 0.025], [15.25, 0.004]],
      yk: [[0, -0.22], [1.5, -0.4], [3, -0.53], [5, -0.64], [7, -0.68], [9, -0.68], [11, -0.62], [13, -0.52], [14.8, -0.42], [15.25, -0.3]],
      deck: 1.85,
    },
    kg: 1.4,
    keel: { kind: 'board', draft: 2.27, draftUp: 0.7, chord: 0.85, s: 7.6 },    // draft pub
    rudder: { draft: 1.16, chord: 0.5, s: 0.9 },
    main: { area: 99, neck: [3.76, 9.05], clew: [4.46, 1.45], head: [21.8, 7.91], boomMax: 58 },   // pub: builder
    tackle: { roller: [1.53, 14.86] },                       // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 44, [1.9, 14.43], [19.9, 8.05], [3.0, 9.3], 'pub'),
      sail('screecher', 'Upwind screecher', 'code0', 80, [1.7, 15.3], [21.2, 7.95], [3.0, 5.6], 'pub'),
      sail('screecher2', 'Downwind screecher', 'gennaker', 156, [1.7, 15.3], [21.6, 7.93], [2.9, 2.9], 'pub'),
      sail('spinnaker', 'Asymmetric spinnaker', 'spinnaker', 216, [1.7, 15.4], [21.7, 7.92], [3.0, 1.2], 'pub'),
    ],
    windage: { front: 19, side: 37, y: 1.8 },
    engine: { n: 2, kw: 34, sep: 2.77 },
  },
  // Performance cat 48: the boat the Performance cat 50 replaced, 0.54 m shorter at the stern (model: ../boats/perfcat48/). Her hull and the corners of her
  // sails are the longer boat's, moved to her stations and mast height; the weights, draft and sail areas are her own.
  perfcat48: {
    displacement: 11500, lwl: 14.71,                             // pub: builder and designer at her launch, YACHT (11.3 to 13.3 t elsewhere)
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.77,
      wl: [[0, 0.6], [0.96, 0.67], [2.46, 0.7], [4.86, 0.715], [6.66, 0.7], [8.46, 0.63], [9.66, 0.54], [10.96, 0.415], [11.96, 0.3], [12.96, 0.185], [13.96, 0.08], [14.56, 0.025], [14.71, 0.004]],
      // The longer boat's depths less 0.1 m: as drawn they hold 14.7 t, near her full load, so at her light weight she floats that much higher.
      yk: [[0, -0.12], [0.96, -0.3], [2.46, -0.43], [4.46, -0.54], [6.46, -0.58], [8.46, -0.58], [10.46, -0.52], [12.46, -0.42], [14.26, -0.32], [14.71, -0.2]],
      deck: 1.85,
    },
    kg: 1.4,
    keel: { kind: 'board', draft: 2.2, draftUp: 0.7, chord: 0.85, s: 7.06 },    // draft pub
    rudder: { draft: 1.16, chord: 0.5, s: 0.55 },
    main: { area: 89.6, neck: [3.76, 8.51], clew: [4.46, 0.91], head: [21.2, 7.37], boomMax: 58 },   // pub: designer
    tackle: { roller: [1.53, 14.32] },                       // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 36.25, [1.9, 13.89], [19.41, 7.51], [3, 8.76], 'pub'),   // the 43.5 m2 also given is her whole foretriangle, of which the jib is 82%
      sail('screecher', 'Screecher', 'code0', 72.9, [1.7, 14.76], [20.63, 7.41], [3, 5.06], 'pub'),
      sail('spinnaker', 'Asymmetric spinnaker', 'spinnaker', 183.1, [1.7, 14.86], [21.1, 7.38], [3, 1.26], 'pub'),
    ],
    windage: { front: 19, side: 36, y: 1.8 },
    engine: { n: 2, kw: 34, sep: 2.77 },                         // pub: 2 x 45 hp
  },
  perfcat46: {
    displacement: 11900, lwl: 14.19,                             // pub: builder
    weighed: 'light ship, cruise equipped: no crew, fuel, water or stores',
    hull: {
      c: 2.75,
      wl: [[0, 0.5], [1.5, 0.56], [3.58, 0.62], [4.34, 0.66], [5.2, 0.69], [6.5, 0.69], [7.5, 0.65], [8.64, 0.59], [9.8, 0.48], [10.86, 0.38], [12, 0.24], [13, 0.13], [13.9, 0.035], [14.19, 0.004]],
      yk: [[0, -0.2], [1.5, -0.36], [3.58, -0.5], [5.2, -0.55], [7, -0.56], [8.64, -0.54], [10.86, -0.5], [12.5, -0.42], [13.8, -0.34], [14.19, -0.26]],
      deck: 1.85,
    },
    kg: 1.35,
    keel: { kind: 'board', draft: 2.27, draftUp: 0.65, chord: 0.8, s: 7.33 },   // draft pub; case position model
    rudder: { draft: 1.14, chord: 0.48, s: 0.85 },
    main: { area: 79.76, neck: [3.58, 8.7], clew: [4.23, 1.67], head: [20.9, 7.59], boomMax: 56 }, // pub: builder
    tackle: { roller: [1.45, 13.95] },                       // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 40, [1.85, 13.4], [18.3, 7.75], [2.9, 8.7], 'pub'),
      sail('screecher', 'Upwind screecher', 'code0', 72, [1.7, 14.2], [20.2, 7.65], [2.9, 5.0], 'pub'),
      sail('screecher2', 'Downwind screecher', 'gennaker', 125, [1.7, 14.2], [20.6, 7.62], [3.0, 2.9], 'pub'),
      sail('spinnaker', 'Asymmetric spinnaker', 'spinnaker', 166, [1.7, 14.3], [20.8, 7.6], [3.1, 1.4], 'pub'),
    ],
    windage: { front: 18, side: 34, y: 1.8 },
    engine: { n: 2, kw: 29, sep: 2.75 },
  },
  perfcat52: {
    displacement: 13000, lwl: 15.11,                             // pub: builder (lightship 13.0 t)
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.87,
      wl: [[0, 0.5], [0.67, 0.58], [1.5, 0.65], [3, 0.71], [6, 0.74], [9, 0.71], [10.5, 0.65], [12, 0.51], [13.5, 0.33], [14.7, 0.15], [15.4, 0.05], [15.78, 0.002]],
      yk: [[0, -0.02], [0.67, -0.06], [1.5, -0.17], [3, -0.42], [6, -0.62], [9, -0.63], [12, -0.55], [14, -0.44], [15.2, -0.34], [15.78, -0.1]],
      deck: 1.92,
    },
    kg: 1.4,
    keel: { kind: 'fixed', draft: 1.56, chord: 2.6, s: 7.8 },    // draft pub; this version has mini-keels
    rudder: { draft: 1.35, chord: 0.5, s: 1.1 },
    // Two sail plans are listed for the Performance cat 52: 98.4 + 63.5 and 86.0 + 54.6 m2. The smaller is taken as the cruising build's.
    main: { area: 86, neck: [3.92, 9.12], clew: [4.02, 2.2], head: [21.8, 7.87], boomMax: 63 },
    tackle: { roller: [1.52, 15.5] },                        // model: bow roller
    headsails: [
      sail('solent', 'Solent', 'genoa', 54.6, [3.0, 14.82], [19.98, 8.0], [3.15, 7.6], 'pub'),
      sail('reacher', 'Reacher', 'code0', 130, [2.0, 16.95], [21.6, 7.88], [3.2, 4.4], 'est'),
    ],
    windage: { front: 17, side: 36, y: 1.7 },
    engine: { n: 2, kw: 28, sep: 2.87 },                         // pub: 2 x 38 hp (SAIL)
  },
  // The 52 with her helm outside on the side deck, daggerboards and a self-tacking jib (model: ../boats/perfcat52aft/). Her hull lines are estimated.
  perfcat52aft: {
    displacement: 12800, lwl: 15.71,                             // pub: Yachting World (light ship)
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.86,
      wl: [[0, 0.55], [1.5, 0.64], [3, 0.69], [5.4, 0.71], [7.4, 0.7], [9.2, 0.63], [10.5, 0.545], [11.8, 0.42], [12.9, 0.3], [13.9, 0.185], [14.9, 0.075], [15.5, 0.02], [15.73, 0.003]],
      yk: [[0, -0.12], [1.5, -0.32], [3, -0.48], [5, -0.61], [7, -0.66], [9, -0.65], [11, -0.59], [13, -0.5], [15.2, -0.4], [15.73, -0.3]],
      deck: 1.86,
    },
    kg: 1.35,
    keel: { kind: 'board', draft: 2.3, draftUp: 0.66, chord: 0.85, s: 7.6 },    // draft pub
    rudder: { draft: 1.07, chord: 0.48, s: 0.84 },               // draft pub (boards up)
    main: { area: 95, neck: [3.62, 9.12], clew: [4.2, 1.75], head: [22.3, 7.98], boomMax: 58 },    // area pub: Yachting World
    tackle: { roller: [1.5, 15.11] },                        // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 44.6, [1.92, 14.8], [20.4, 8.12], [3.0, 9.45], 'pub'),     // YACHT
      sail('gennaker', 'Gennaker', 'gennaker', 140, [1.83, 15.85], [21.9, 8.12], [3.0, 3.1], 'pub'),    // SAIL, Multihulls World
      sail('spinnaker', 'Asymmetric spinnaker', 'spinnaker', 211, [1.83, 15.9], [22.1, 8.0], [3.1, 1.3], 'pub'),
    ],
    windage: { front: 17, side: 35, y: 1.7 },
    engine: { n: 2, kw: 37, sep: 2.86 },                         // pub: 2 x 50 hp
  },
  cruisingcat50: {
    displacement: 16500, lwl: 15.24,                             // pub: builder; SAIL (50 ft)
    weighed: 'light ship: no crew, fuel, water or stores',
    hull: {
      c: 2.89,
      wl: [[0.03, 0.46], [1, 0.55], [2, 0.64], [3, 0.72], [4, 0.78], [6, 0.83], [8, 0.84], [9.5, 0.82], [11, 0.76], [12, 0.67], [13, 0.54], [14, 0.36], [15, 0.13], [15.38, 0.02], [15.44, 0.004]],
      yk: [[0.03, -0.05], [1, -0.14], [2, -0.24], [3, -0.32], [4.5, -0.42], [6, -0.48], [8, -0.5], [11, -0.5], [12, -0.47], [13, -0.38], [14, -0.24], [15, -0.1], [15.44, -0.06]],
      deck: 1.82,
    },
    kg: 1.5,
    keel: { kind: 'fixed', draft: 1.35, chord: 3.3, s: 8.0 },    // draft pub
    rudder: { draft: 1.15, chord: 0.55, s: 0.95 },
    main: { area: 105, neck: [4.72, 9.62], clew: [5.27, 2.0], head: [23.7, 8.63], boomMax: 68 },   // pub: builder
    tackle: { roller: [1.7, 15.9] },                         // model: bow roller
    headsails: [
      sail('genoa', 'Genoa', 'genoa', 65, [2.17, 14.98], [20.9, 8.86], [4.2, 6.4], 'pub'),
      sail('jib', 'Self-tacking jib', 'jib', 39, [2.12, 14.35], [19.6, 8.96], [3.3, 10.2], 'pub'),
      sail('code65', 'Code 65', 'gennaker', 135, [1.95, 15.85], [22.4, 8.73], [3.2, 3.4], 'pub'),
    ],
    windage: { front: 24, side: 42, y: 2.2 },
    engine: { n: 2, kw: 59, sep: 2.89 },                         // pub: 2 x 80 hp
  },
  mono25: {
    displacement: 1882 + 160,                                    // pub: 4,150 lb, plus a crew of two
    weighed: 'as published, with a crew of two (160 kg): no fuel, water or stores',
    crewIn: { n: 2, kg: 80 },                                    // the crew counted in that displacement (the menu's Crew changes it)
    phrf: { rating: 222, src: 'Austin Yacht Club, for her design' },      // pub: most of the club's; some are 228. Used for every keel
    mono: true, lwl: 6.76,                                       // pub
    hull: {
      c: 0,
      keelLine: [[0, 0.03], [0.2, 0], [0.5, -0.07], [1, -0.165], [1.5, -0.232], [2, -0.28], [2.5, -0.315], [3, -0.325], [3.5, -0.323], [4, -0.31], [4.6, -0.285], [5, -0.255], [5.5, -0.22], [6, -0.17], [6.3, -0.13], [6.6, -0.07], [6.8, 0]],
      deckHalf: [[0, 0.7], [0.5, 0.845], [1, 0.957], [1.5, 1.055], [2, 1.135], [2.5, 1.19], [3, 1.217], [3.6, 1.216], [4, 1.195], [4.5, 1.14], [5, 1.047], [5.5, 0.92], [6, 0.775], [6.5, 0.58], [7, 0.363]],
      nS: [[0, 3], [1, 3.6], [2, 4.1], [3.2, 4.3], [4, 3.9], [5, 3], [6, 2.1], [6.8, 1.55], [7.62, 1.3]],
      mS: [[0, 2.1], [1, 2.3], [2, 2.4], [3.2, 2.45], [4, 2.25], [5, 1.8], [6, 1.35], [6.8, 1.12], [7.62, 1.05]],
      deck: 1.04,
    },
    kg: 0.12,                                                    // est: 680 kg of ballast (pub) with its centre near -0.75 m
    keel: { kind: 'swing', draft: 1.52, draftUp: 0.81, chord: 0.78, s: 3.62 },   // draft pub; outline model
    // The other keels she was sold with, by the model's Keel option: what each changes. Displacements pub (4,550 and 4,400 lb), with
    // the same crew of two; kg est, from the ballast (pub: 1,900 lb of iron, 1,750 lb of lead) with its centre near -0.70 and
    // -0.63 m and the rest of her where the swing-keel figures put it; drafts pub; chords and positions model. plate: how much the
    // wings add to the keel's effective span, as an end plate does (est). polar: the name her own polars are kept under (polars.js).
    variants: { keel: {
      fin: { polar: 'mono25_fin', displacement: 2064 + 160, kg: 0.07, keel: { kind: 'fixed', draft: 1.22, chord: 1.3, s: 3.65 } },
      wing: { polar: 'mono25_wing', displacement: 1996 + 160, kg: 0.12, keel: { kind: 'fixed', draft: 0.86, chord: 1.5, s: 3.7, plate: 1.3 } },
    } },
    rudder: { draft: 0.75, chord: 0.36, s: -0.22, tiller: true },
    poleMax: 61,                                                 // model: her forward lower shrouds stop it at 63
    main: { area: 118.12 * ft2, neck: [2.45, 4.34], clew: [2.45, 1.42], head: [9.95, 4.36], boomMax: 72 },   // pub: P 7.52, E 2.92
    headsails: [
      sail('jib', '110% jib', 'jib', 152.25 * ft2 * 1.1, [1.35, 7.5], [9.8, 4.53], [1.55, 3.95], 'pub'),
      sail('genoa', '150% genoa', 'genoa', 152.25 * ft2 * 1.5, [1.35, 7.5], [9.8, 4.53], [1.5, 2.75], 'pub'),
    ],
    windage: { front: 2.6, side: 8.2, y: 0.75 },
    engine: { n: 1, kw: 6, sep: 0 },                             // the model shows an 8 to 10 hp outboard
  },
  mono26: {
    displacement: 1315 + 350,                                    // pub: 2,900 lb, plus the class's 350 kg crew limit (pub)
    weighed: 'as published, with the 350 kg of crew her class allows',
    crewIn: { n: 4, kg: 87.5 },                                  // that crew, as the menu's Crew counts it
    phrf: { rating: 117, src: 'Austin Yacht Club, for her design' },      // pub
    mono: true, lwl: 6.71,                                       // pub
    hull: {
      c: 0,
      keelLine: [[0, 0.06], [0.3, 0], [0.8, -0.08], [1.5, -0.17], [2.5, -0.25], [3.5, -0.29], [4.3, -0.29], [5, -0.26], [5.8, -0.2], [6.5, -0.11], [7.05, 0], [7.4, 0.24], [7.7, 0.5], [7.9, 0.77], [8, 0.95]],
      deckHalf: [[0, 0.93], [0.5, 1.03], [1, 1.11], [1.5, 1.17], [2, 1.215], [2.5, 1.243], [3, 1.255], [3.5, 1.255], [4, 1.243], [4.5, 1.215], [5, 1.165], [5.5, 1.09], [6, 0.98], [6.5, 0.83], [7, 0.63], [7.4, 0.44], [7.7, 0.27], [7.9, 0.12], [8, 0.03]],
      nS: [[0, 3.2], [1, 3.6], [2.5, 3.6], [4, 3.2], [5, 2.6], [6, 1.9], [7, 1.4], [8, 1.2]],
      mS: [[0, 2.6], [1, 2.5], [2.5, 2.2], [4, 1.9], [5, 1.6], [6, 1.3], [7, 1.1], [8, 1]],
      deck: 0.78,                                                // model: mean sheer
      ends: [0.3, 7.05],                                         // model
    },
    kg: -0.45,                                                   // est: 635 kg of lead (pub) low on the fin, and a crew of four sitting out on the rail
    keel: { kind: 'fixed', draft: 1.49, chord: 0.8, s: 4.45 },   // draft pub; chord and position model
    rudder: { draft: 1.12, chord: 0.36, s: -0.2, tiller: true }, // model
    main: { area: 17.42, neck: [1.78, 5.08], clew: [1.78, 1.27], head: [10.92, 5.08], boomMax: 80 },   // pub: P 9.14, E 3.81
    headsails: [
      sail('jib', 'Jib', 'jib', 13.9, [1.0, 7.9], [10.25, 5.12], [1.3, 4.75], 'pub'),                 // pub: I 9.60, J 2.90
      sail('spinnaker', 'Asymmetric spinnaker', 'spinnaker', 65, [1.05, 9.25], [10.4, 5.12], [1.5, 1.4], 'pub'),
    ],
    windage: { front: 1.9, side: 5.4, y: 0.7 },                  // est
    engine: { n: 1, kw: 3, sep: 0 },                             // est: a small outboard on a transom bracket
    residuary: { fn: [0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.8, 1, 1.5], rr: [0, 0.0003, 0.0009, 0.0024, 0.0055, 0.0112, 0.023, 0.038, 0.048, 0.055, 0.061, 0.07, 0.078, 0.1] },   // est: a light sportboat that surfs and planes; the hump fitted to her ORC certificate in 16 to 20 kn
    fit: { traveller: [0, 0.4, 1.05], track: 0.45, lead: 0.62, leadAft: 3.3, shroud: [1.05, 2.0, 5.0], roll: 1.0, below: [0.3, 3.8], tiller: [0.92, 1.3], dials: [0, 1.02, 3.74] },   // model
  },
  dinghy15: {
    displacement: 104 + 6 + 141,                                 // pub: 230 lb rigged, plus sails (est) and a crew of two of 310 lb, mid-range of the class's 275 to 350 lb (pub)
    weighed: 'rigged, with her sails and a crew of two (141 kg)',
    crewIn: { n: 2, kg: 70.5 },                                  // that crew, as the menu's Crew counts it
    mono: true, lwl: 4.4,                                        // est: plumb bow and transom
    hull: {
      c: 0,
      keelLine: [[0, -0.03], [0.6, -0.06], [1.4, -0.085], [2.2, -0.098], [3, -0.09], [3.6, -0.068], [4.1, -0.034], [4.4, 0], [4.5, 0.12], [4.55, 0.3], [4.57, 0.5]],
      deckHalf: [[0, 0.7], [0.5, 0.77], [1, 0.81], [1.5, 0.835], [2, 0.84], [2.5, 0.83], [3, 0.79], [3.5, 0.69], [3.9, 0.55], [4.2, 0.39], [4.4, 0.24], [4.52, 0.1], [4.57, 0.02]],
      nS: [[0, 4], [1.5, 3.6], [3, 2.6], [3.8, 1.9], [4.3, 1.4], [4.57, 1.2]],
      mS: [[0, 3.6], [1.5, 3], [3, 2], [3.8, 1.4], [4.3, 1.1], [4.57, 1]],
      deck: 0.41,                                                // model
      ends: [0.02, 4.4],                                         // model
    },
    wet: { drain: 4 },                                           // est: she has an open transom
    unballasted: true, kg: -0.65,                                                   // est: stands for the crew hiking out; a dinghy has no ballast
    keel: { kind: 'board', draft: 0.79, draftUp: 0.3, chord: 0.3, s: 3.1 },   // draft pub; daggerboard
    rudder: { draft: 0.72, chord: 0.24, s: -0.12, tiller: true },             // est: kick-up blade
    main: { area: 8.7, neck: [1.38, 3.42], clew: [1.38, 1.05], head: [6.55, 3.38], boomMax: 65, battens: { n: 4, full: 2 } },     // area pub; spars est; battens est: the square head needs the top two right across
    headsails: [
      sail('jib', 'Jib', 'jib', 3.7, [0.56, 4.42], [4.95, 3.44], [0.72, 2.75], 'pub'),
      sail('spinnaker', 'Asymmetric spinnaker', 'spinnaker', 14.5, [0.58, 5.45], [5.35, 3.42], [1.0, 1.1], 'pub'),
    ],
    windage: { front: 0.55, side: 1.6, y: 0.5 },                 // est: hull and two crew
    engine: { n: 1, kw: 0.6, sep: 0 },                           // est: no engine; stands for a paddle
    residuary: { fn: [0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.8, 1, 1.5], rr: [0, 0.0003, 0.0009, 0.0022, 0.0048, 0.0095, 0.018, 0.03, 0.04, 0.045, 0.046, 0.044, 0.043, 0.05] },   // est: planing dinghy; the hump, then the hull rises on to the plane
    fit: { traveller: [0, 0.2, 1.35], track: 0.08, lead: 0.6, leadAft: 2.38, shroud: [0.72, 1.3, 3.25], roll: 0.62, below: [-1, 0], tiller: [0.52, 0.95], dials: [0, 0.78, 3.3] },   // model
  },
  mono48: {
    displacement: 13900 + 300,                                   // pub: builder, light ship 13,900 kg; plus crew and stores (est)
    weighed: 'light ship, with 300 kg of crew and stores: no fuel or water',
    mono: true, lwl: 13.35,                                      // pub: builder (Yachting World gives 13.13)
    hull: {                                                      // model: src/boats/mono48/lines.js
      c: 0,
      keelLine: [[0, 0.16], [0.6, 0.0], [1.5, -0.2], [3, -0.4], [5, -0.54], [7, -0.58], [9, -0.52], [11, -0.35], [12.6, -0.16], [13.7, -0.02], [13.95, 0.1]],
      deckHalf: [[0, 2.08], [0.6, 2.22], [1.5, 2.33], [3, 2.405], [4.5, 2.425], [6, 2.42], [7.5, 2.37], [9, 2.24], [10.5, 1.98], [11.8, 1.6], [12.8, 1.16], [13.6, 0.68], [14.05, 0.32], [14.32, 0.04]],
      nS: [[0, 5.2], [2, 5.0], [5, 4.3], [8, 3.3], [10.5, 2.4], [12.5, 1.7], [14.32, 1.3]],
      mS: [[0, 2.6], [2, 2.6], [5, 2.4], [8, 2.1], [10.5, 1.6], [12.5, 1.25], [14.32, 1.05]],
      deck: 1.36, ends: [0.6, 13.8],
    },
    kg: 0.0,                                                     // est: 3,850 kg iron keel (pub) with its centre near -1.9 m
    keel: { kind: 'fixed', draft: 2.35, chord: 1.2, s: 7.7 },   // draft pub (standard keel); outline model
    rudder: { draft: 2.0, chord: 0.52, s: 1.5 },                 // model
    main: { area: 64, neck: [3.28, 8.72], clew: [3.38, 2.6], head: [19.8, 8.76], boomMax: 75, battens: { n: 4, full: 1 } },   // area pub; P and E est; battens est (model: boom raised 0.3 m to clear the hardtop)
    tackle: { roller: [1.55, 15.15] },                       // model: bow roller
    headsails: [
      sail('genoa', 'Genoa', 'genoa', 53, [1.6, 14.22], [18.1, 9.0], [2.25, 7.7], 'pub'),
      sail('gennaker', 'Gennaker', 'gennaker', 140, [1.75, 15.1], [19.3, 8.9], [3.2, 4.0], 'est'),
    ],
    windage: { front: 11.7, side: 27.8, y: 1.65 },               // est from the model: 9 / 26 m2 at 1.5 m, plus the hardtop (about 1.2 m2 head-on and 1.3 m2 abeam: its edge, legs and posts) at about 2.6 m, plus the windscreen (about 1.5 / 0.5 m2) at about 2.0 m
    engine: { n: 1, kw: 42, sep: 0 },                            // pub: 57 hp
    fit: { traveller: [0, 3.03, 2.52], track: 0.85, lead: 1.75, leadAft: 7.0, shroud: [2.0, 3.2, 8.6], roll: 1.9, below: [0.5, 4.6] },   // model
  },
  mono54a: {
    displacement: 16600 + 300,                                   // pub: YACHT, 16.6 t; plus crew and stores (est)
    weighed: 'as published, with 300 kg of crew and stores: no fuel or water',
    mono: true, lwl: 14.85,                                      // pub: builder, YACHT
    hull: {                                                      // model: src/boats/mono54a/lines.js
      c: 0,
      keelLine: [[0, 0.17], [0.65, 0.0], [1.7, -0.21], [3.3, -0.42], [5.5, -0.56], [7.8, -0.6], [10, -0.54], [12.2, -0.36], [14, -0.16], [15.2, -0.02], [15.5, 0.1]],
      deckHalf: [[0, 2.27], [0.7, 2.42], [1.7, 2.53], [3.3, 2.605], [5, 2.625], [6.7, 2.62], [8.3, 2.565], [10, 2.42], [11.7, 2.14], [13.1, 1.73], [14.2, 1.26], [15.1, 0.74], [15.6, 0.35], [15.9, 0.04]],
      nS: [[0, 5.2], [2.2, 5.0], [5.5, 4.3], [8.9, 3.3], [11.7, 2.4], [13.9, 1.7], [15.9, 1.3]],
      mS: [[0, 2.6], [2.2, 2.6], [5.5, 2.4], [8.9, 2.1], [11.7, 1.6], [13.9, 1.25], [15.9, 1.05]],
      deck: 1.44, ends: [0.65, 15.3],
    },
    kg: 0.0,                                                     // est: 4,900 kg iron keel (pub, YACHT)
    keel: { kind: 'fixed', draft: 2.4, chord: 1.28, s: 8.8 },   // draft pub (deep keel); outline model
    rudder: { draft: 2.1, chord: 0.56, s: 1.62 },                // model
    main: { area: 77, neck: [3.4, 9.77], clew: [3.5, 3.4], head: [22.4, 9.81], boomMax: 75, battens: { n: 4, full: 1 } },   // area pub (YACHT); P and E est; battens est (model: boom raised 0.3 m to clear the hardtop)
    tackle: { roller: [1.67, 16.79] },                       // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 56, [1.75, 15.8], [20.1, 10.05], [2.6, 10.25], 'pub'),
      sail('gennaker', 'Gennaker', 'gennaker', 170, [1.9, 16.7], [21.5, 9.8], [3.4, 4.6], 'est'),
    ],
    windage: { front: 14.4, side: 33.1, y: 1.75 },               // est from the model: 11 / 31 m2 at 1.6 m, plus the hardtop (about 1.4 m2 head-on and 1.5 m2 abeam) at about 2.7 m, plus the windscreen (about 2.0 / 0.6 m2) at about 2.1 m
    engine: { n: 1, kw: 59, sep: 0 },                            // pub: 80 hp (YACHT)
    fit: { traveller: [0, 3.09, 3.32], track: 0.95, lead: 0.6, leadAft: 9.25, shroud: [2.2, 3.3, 9.65], roll: 2.05, below: [0.5, 4.3] },   // model
  },
  mono54b: {
    displacement: 16600 + 300,                                   // pub: 16.6 t (YACHT, Cruising World), plus crew and stores (est)
    weighed: 'as published, with 300 kg of crew and stores: no fuel or water',
    mono: true, lwl: 15.4,                                       // pub: Cruising World (50 ft 6 in)
    hull: {                                                      // model: src/boats/mono54b/lines.js
      c: 0,
      keelLine: [[0, 0.12], [0.5, 0.0], [1.5, -0.14], [3, -0.32], [4.5, -0.46], [6, -0.56], [7.5, -0.6], [9, -0.59], [10.5, -0.53], [12, -0.43], [13.5, -0.28], [14.8, -0.11], [15.55, 0.0]],
      deckHalf: [[0, 2.2], [1, 2.33], [2, 2.42], [3, 2.47], [4.5, 2.5], [6, 2.5], [7.5, 2.47], [9, 2.37], [10.5, 2.18], [12, 1.88], [13, 1.6], [14, 1.24], [14.8, 0.88], [15.4, 0.52], [15.8, 0.22], [15.98, 0.05]],
      nS: [[0, 4.6], [3, 4.4], [6, 3.8], [9, 3.2], [12, 2.6], [14, 2.2], [15.98, 1.8]],
      mS: [[0, 2.8], [3, 2.6], [6, 2.3], [9, 2.1], [12, 1.7], [14, 1.35], [15.98, 1.1]],
      deck: 1.47, ends: [0.45, 15.55],
    },
    kg: -0.2,                                                    // est: 4.5 t cast-iron keel (pub) with its centre near -2.0 m
    keel: { kind: 'fixed', draft: 2.5, chord: 1.3, s: 8.6 },     // draft pub (deep keel); outline model
    rudder: { draft: 1.55, chord: 0.5, s: 1.6, twin: { x: 1.25, cant: 15 } },   // twin rudders (Yachting World); their size, spacing and splay est
    main: { area: 63, neck: [3.35, 9.8], clew: [3.4, 3.45], head: [23.3, 9.82], boomMax: 75, battens: { n: 0 } },    // area pub: in-mast furling main (YACHT), so no battens; rig model
    tackle: { roller: [1.64, 16.9] },                        // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 51, [1.86, 15.88], [23.0, 10.16], [2.7, 10.75], 'pub'),
      sail('genoa', 'Genoa', 'genoa', 65, [1.86, 15.88], [23.0, 10.16], [2.6, 9.6], 'pub'),
      sail('code0', 'Code 0', 'code0', 123, [1.9, 16.9], [23.6, 10.0], [2.6, 5.0], 'pub'),
    ],
    windage: { front: 12.5, side: 31.5, y: 1.5 },                // est from the model: 11 / 30 m2 at 1.45 m with the bulwark, plus the sprayhood up, the longer bimini and its posts (about 1.5 m2 head-on, 1.5 m2 abeam) at about 2.6 m
    engine: { n: 1, kw: 59, sep: 0 },                            // pub: 80 hp
    fit: { traveller: [0, 2.88, 5.75], track: 0.3, lead: 1.6, leadAft: 7.0, shroud: [1.72, 3.2, 9.55], roll: 2.0, below: [0.5, 1.5] },   // model
  },
  mono60: {
    displacement: 21500 + 400,                                   // pub: 21.5 t light (Yachting World, SAIL-WORLD), plus crew and stores (est)
    weighed: 'light ship, with 400 kg of crew and stores: no fuel or water',
    mono: true, lwl: 16.9,                                       // est: not published
    hull: {                                                      // model: src/boats/mono60/lines.js
      c: 0,
      keelLine: [[0, 0.12], [0.55, 0], [1.66, -0.15], [3.31, -0.35], [4.97, -0.51], [6.62, -0.62], [8.28, -0.66], [9.94, -0.65], [11.59, -0.58], [13.25, -0.47], [14.9, -0.31], [16.34, -0.12], [17.17, 0]],
      deckHalf: [[0, 2.33], [1.1, 2.47], [2.2, 2.57], [3.31, 2.62], [4.97, 2.65], [6.62, 2.65], [8.28, 2.62], [9.94, 2.51], [11.59, 2.31], [13.25, 1.99], [14.35, 1.7], [15.46, 1.31], [16.34, 0.93], [17.0, 0.55], [17.44, 0.23], [17.64, 0.05]],
      nS: [[0, 4.6], [3.3, 4.4], [6.6, 3.8], [9.9, 3.2], [13.25, 2.6], [15.46, 2.2], [17.64, 1.8]],
      mS: [[0, 2.8], [3.3, 2.6], [6.6, 2.3], [9.9, 2.1], [13.25, 1.7], [15.46, 1.35], [17.64, 1.1]],
      deck: 1.56, ends: [0.5, 17.17],
    },
    kg: -0.22,                                                   // est: 5.0 t ballast (pub)
    keel: { kind: 'fixed', draft: 2.65, chord: 1.4, s: 9.6 },    // draft pub (standard keel); outline model
    rudder: { draft: 1.7, chord: 0.54, s: 1.75, twin: { x: 1.35, cant: 15 } },  // twin rudders; their size, spacing and splay est
    main: { area: 77, neck: [3.55, 10.8], clew: [3.6, 3.6], head: [23.8, 10.82], boomMax: 75, battens: { n: 0 } },   // area pub: in-mast furling main (SAIL-WORLD), so no battens; rig model
    tackle: { roller: [1.75, 18.67] },                       // model: bow roller
    headsails: [
      sail('jib', 'Self-tacking jib', 'jib', 62, [1.97, 17.55], [23.5, 11.16], [2.9, 11.8], 'pub'),
      sail('genoa', '109% genoa', 'genoa', 82, [1.97, 17.55], [23.5, 11.16], [2.6, 9.9], 'pub'),      // pub for the classic-mast boat; carried here as an option
      sail('code0', 'Code 0', 'code0', 125, [2.0, 18.65], [24.1, 11.0], [2.8, 5.6], 'pub'),
    ],
    windage: { front: 14, side: 37.5, y: 1.6 },                  // est from the model: 12 / 35 m2 at 1.5 m with the bulwark, plus the composite top's edge, its legs and the sprayhood up in place of the bimini (about 2.2 m2 head-on, 2.4 m2 abeam) at about 2.8 m
    engine: { n: 1, kw: 110, sep: 0 },                           // pub: 150 hp, shaft drive
    fit: { traveller: [0, 3.08, 6.35], track: 0.3, lead: 1.7, leadAft: 7.6, shroud: [1.9, 3.3, 10.5], roll: 2.1, below: [0.5, 1.6] },   // model
  },
};

// Every boat can fly one but the two built round a bowsprit and an asymmetric: the Monohull 26, sport and the Dinghy 15 have no pole, nor anywhere to put it.
// It comes last in the list, and the crew sets it only when asked (the polars leave it out).
for (const [id, S] of Object.entries(SAILING)) if (id !== 'mono26' && id !== 'dinghy15') S.headsails.push(symmetric(S));

// The Cruising cat 54 shares the Cruising cat 50 hull and mast. No sail areas were found for it, so it carries the Cruising cat 50 sails.
SAILING.cruisingcat54 = {
  ...SAILING.cruisingcat50,
  main: { ...SAILING.cruisingcat50.main, neck: [4.95, 9.65], clew: [4.95, 2.06] },
};

// The Performance cat 54 with the L-shaped galley is the same boat with another interior.
SAILING.perfcat54l = SAILING.perfcat54;

// The cruising boats, loaded for a passage: the model's Load option. Every boat above is at light ship or near it, as her builder
// publishes her (`weighed`). Loaded, she carries full tanks (diesel at 0.84 kg/l), a crew of four at 80 kg, and stores, personal
// gear and a tender, taken as 5% of her light ship (est). light: kg, as above without any crew or stores counted there. fuel, water:
// litres, pub (builder or a review; the Cruising cat 51 flybridge and the Cruising cat 54 est, their sisters'). max: the heaviest her
// builder allows (pub, where found), which the loaded boat stays under. sink: how much deeper she then floats, m: the added weight
// over her waterplane (tests/physics.test.js checks it against the hull); the model is drawn that much lower, the keel as it was.
// Her centre of gravity is left where it was (est: tanks low, stores at deck level).
export const CRUISING = {
  cruisingcat51: { light: 18100, fuel: 900, water: 900, sink: 0.076 },
  cruisingcat51fly: { light: 18100, fuel: 900, water: 900, sink: 0.076 },
  cruisingcat51b: { light: 19914, fuel: 1040, water: 830, sink: 0.076 },
  explorercat48: { light: 17000, fuel: 1300, water: 1200, sink: 0.098 },
  cruisingcat48: { light: 16700, fuel: 900, water: 700, sink: 0.06 },
  cruisingcat46a: { light: 16300, fuel: 1040, water: 600, sink: 0.074 },
  cruisingcat46b: { light: 17670, fuel: 690, water: 700, sink: 0.064 },
  perfcat54: { light: 12800, fuel: 500, water: 400, sink: 0.045 },
  perfcat50: { light: 12800, fuel: 800, water: 780, sink: 0.071 },
  perfcat48: { light: 11500, fuel: 800, water: 780, max: 15000, sink: 0.072 },
  perfcat46: { light: 11900, fuel: 800, water: 780, max: 17550, sink: 0.081 },
  perfcat52: { light: 13000, fuel: 600, water: 500, max: 17500, sink: 0.052 },
  perfcat52aft: { light: 12800, fuel: 550, water: 430, max: 15700, sink: 0.054 },
  cruisingcat50: { light: 16500, fuel: 780, water: 860, sink: 0.063 },
  cruisingcat54: { light: 16500, fuel: 780, water: 860, sink: 0.063 },
  mono48: { light: 13900, fuel: 250, water: 530, sink: 0.037 },
  mono54a: { light: 16600, fuel: 450, water: 450, sink: 0.036 },
  mono54b: { light: 16600, fuel: 400, water: 720, sink: 0.043 },
  mono60: { light: 21500, fuel: 500, water: 860, sink: 0.042 },
};
/** What a cruising boat weighs loaded, kg, to the nearest 50 (see CRUISING). */
export const loadedWeight = (C) => Math.round((C.light * 1.05 + 0.84 * C.fuel + C.water + 4 * 80) / 50) * 50;
for (const [id, C] of Object.entries(CRUISING)) {
  SAILING[id].tanks = { fuel: C.fuel, water: C.water };
  SAILING[id].variants = { ...SAILING[id].variants, load: { loaded: {
    polar: `${id}_loaded`, displacement: loadedWeight(C), sink: C.sink,
    weighed: `full tanks (${C.fuel} l of fuel, ${C.water} l of water), a crew of four and stores`,
  } } };
}

for (const S of new Set(Object.values(SAILING))) fitOut(S);

/**
 * A boat's specification as she is fitted out. chosen: her options as the settings keep them ({ keel: 'fin' }); each that names
 * one of her `variants` puts what that lists in place of the standard boat's. Without any, the standard boat herself.
 */
export function fitted(id, chosen) {
  const S = SAILING[id]; let out = S;
  for (const [option, V] of Object.entries(S?.variants || {})) { const v = Object.hasOwn(V, chosen?.[option]) && V[chosen[option]]; if (v) out = { ...out, ...v }; }
  return out;
}

/**
 * The versions of the boats that have polars of their own, by the name those are kept under (a variant's `polar`):
 * { mono25_fin: ['mono25', her specification with the fin keel] }. For making and checking the polars.
 */
export function versions() {
  const out = {};
  for (const [id, S] of Object.entries(SAILING)) for (const [option, V] of Object.entries(S.variants || {})) for (const [k, v] of Object.entries(V)) if (v.polar && !out[v.polar]) out[v.polar] = [id, fitted(id, { [option]: k })];
  return out;
}

/** Boats that sail exactly alike, so that they share one set of polars. */
export const LIKE = { perfcat54l: 'perfcat54' };

/**
 * Published sailing tests, used to check the physics (tests/physics.test.js).
 * aboard: people on her, where the review gives a crowd. set: headsail carried; angle: true wind angle assumed where the review gives only words ("awa": true = apparent angle given).
 */
export const TRIALS = [
  { boat: 'cruisingcat51', tws: 12, angle: 50, set: 'genoa', low: 5.7, high: 6.3, says: 'nearly 6 kn beating in 12 kn', src: 'SAIL' },
  { boat: 'cruisingcat51', tws: 13.5, angle: 90, set: 'genoa', low: 8, high: 9, says: '8 to 9 kn on the beam, 11 to 16 kn wind', src: 'Yacht Style' },
  { boat: 'cruisingcat51', tws: 6.5, angle: 50, set: 'genoa', low: 3.6, high: 4.6, says: 'over 4 kn close-hauled in 5 to 8 kn', src: 'Cruising World' },
  { boat: 'cruisingcat51b', tws: 11, angle: 50, set: 'genoa', low: 5, high: 5.5, says: '5.2 kn at about 50 deg in 10 to 12 kn', src: 'YACHT' },
  { boat: 'cruisingcat51b', tws: 12, angle: 50, set: 'genoa', low: 6, high: 6.4, says: 'low 6s close-hauled in 10 to 14 kn', src: 'Cruising World' },
  { boat: 'cruisingcat51b', tws: 11, angle: 112, set: 'code0', low: 6.7, high: 7.3, says: 'about 7 kn at 110 to 115 deg, code 0, 10 to 12 kn', src: 'Yachting World' },
  { boat: 'cruisingcat51b', tws: 11, angle: 120, set: 'code0', low: 7.1, high: 7.7, says: '7.4 kn at 120 deg true, code 0, 10 to 12 kn', src: 'YACHT' },
  { boat: 'cruisingcat48', tws: 12, angle: 55, set: 'genoa', low: 6.2, high: 6.8, says: 'about 6.5 kn close-hauled in 12 kn', src: 'YACHT' },
  { boat: 'cruisingcat46a', tws: 15, angle: 90, set: 'jib', low: 9, high: 10, says: '9 to 10 kn on the beam in 15 kn', src: 'SAIL' },
  { boat: 'cruisingcat46a', tws: 18, angle: 90, set: 'code0', low: 11, high: 12, says: '11 to 12 kn with the Code 0 in 18 kn (angle not stated; the beam assumed)', src: 'SAIL' },
  { boat: 'cruisingcat46a', tws: 16, angle: 90, awa: true, set: 'code0', low: 8.4, high: 9.2, says: '8.8 kn at 90 deg apparent in a 16 kn breeze, screecher', src: 'Yacht Style' },
  { boat: 'cruisingcat46b', tws: 11.5, angle: 90, set: 'code0', low: 7.6, high: 8, says: 'about 7.8 kn with the wind on the beam, 11.5 kn, Code 0', src: 'Multihulls World' },
  { boat: 'cruisingcat46b', tws: 14, angle: 90, set: 'code0', low: 8.3, high: 8.7, says: 'about 8.5 kn in 14 kn (angle not stated: that of the run before assumed)', src: 'Multihulls World' },
  { boat: 'cruisingcat46b', tws: 22.5, angle: 55, set: 'genoa', low: 8, high: 9, says: 'over 8 kn at about 55 deg in 20 to 25 kn', src: 'YACHT' },
  { boat: 'cruisingcat46b', tws: 14, angle: 90, set: 'genoa', low: 7, high: 7.4, says: 'low 7s on a beam reach in 14 kn (sail not stated)', src: 'SAIL' },
  { boat: 'perfcat54', tws: 11, angle: 100, set: 'gennaker', low: 7.7, high: 8.7, says: '8 kn and better reaching in 11 kn, gennaker', src: 'Cruising World' },
  { boat: 'perfcat50', tws: 9.1, angle: 80, awa: true, set: 'spinnaker', low: 6.6, high: 7.2, says: '6.9 kn at 80 deg apparent, 9.1 kn true (sail not stated; largest assumed)', src: 'SAIL' },
  { boat: 'perfcat50', tws: 14, angle: 120, awa: true, set: 'spinnaker', low: 8.7, high: 9.7, says: '9.2 kn at 120 deg apparent, about 14 kn (sail, and true or apparent wind, not stated)', src: 'SAIL' },
  { boat: 'perfcat48', tws: 12, angle: 100, set: 'jib', low: 8.2, high: 9, says: '8.6 kn in 12 kn, wind just aft of abeam, flat sea', src: 'SAIL' },
  { boat: 'perfcat52', tws: 15, angle: 65, set: 'solent', low: 9.2, high: 10.5, says: '10 kn close reaching in 14 to 16 kn (daggerboard version)', src: 'Cruising World' },
  { boat: 'perfcat52aft', tws: 13.5, angle: 50, set: 'jib', low: 7.4, high: 8.0, says: 'about 7.7 kn at roughly 50 deg true in 12 to 15 kn, waves of 0.5 m', src: 'YACHT' },
  { boat: 'perfcat52aft', tws: 15, angle: 120, set: 'gennaker', low: 9, high: 12, says: 'over 9 kn on average at 120 deg true in 15 kn, 11 to 12 with the gennaker drawing', src: 'Yachting World' },
  { boat: 'perfcat52aft', tws: 12, angle: 150, set: 'spinnaker', low: 8, high: 9.5, says: '8 to 9.5 kn at 150 deg true in 12 kn, asymmetric spinnaker', src: 'Yachting World' },
  { boat: 'cruisingcat50', tws: 10, angle: 80, set: 'genoa', aboard: 10, low: 5.8, high: 7, says: 'over 60% of the wind speed in 8 to 12 kn, ten aboard', src: 'SAIL' },
  { boat: 'mono25', tws: 8, angle: 48, set: 'genoa', low: 3.8, high: 5, says: '3.6 to 5 kn close-hauled in 8 to 10 kn apparent (tall rig)', src: 'Good Old Boat' },
  { boat: 'mono25', tws: 12, angle: 90, set: 'genoa', low: 5.5, high: 6.3, says: 'about 6 kn in 10+ kn; hull speed 6.3 kn', src: 'Good Old Boat' },
  { boat: 'mono48', tws: 17.5, angle: 52, set: 'genoa', low: 7.2, high: 7.8, says: '7.5 kn just over 50 deg true in 16 to 19 kn', src: 'Yachting World' },
  { boat: 'mono48', tws: 15, angle: 130, set: 'genoa', low: 6.7, high: 7.3, says: '7 kn at 130 deg true in about 15 kn (sail not stated)', src: 'Yachting World' },
  { boat: 'mono54a', tws: 9, angle: 45, set: 'jib', low: 6.5, high: 7.0, says: 'up to 6.8 kn at about 45 deg in 8 to 10 kn (test boat: shoal keel, furling main, optional genoa)', src: 'YACHT' },
  { boat: 'mono54b', tws: 14.5, angle: 45, set: 'jib', low: 7.3, high: 8.6, says: '8.3 kn closehauled in 14 to 15 kn (YACHT: 7.3 kn in 14 kn and a swell)', src: 'Cruising World' },
  { boat: 'mono60', tws: 12, angle: 50, set: 'jib', low: 7.2, high: 8.1, says: 'about 7.5 kn at roughly 50 deg in about 12 kn', src: 'Yachting World' },
  { boat: 'mono60', tws: 15, angle: 45, set: 'jib', low: 7.9, high: 8.7, says: 'up to 8.3 kn at roughly 45 deg in about 15 kn', src: 'Yachting World' },
];
