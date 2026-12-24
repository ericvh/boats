// Where the sheets run on each boat: from the sail to the car, block or traveller, and on to the winch.
//
// Positions are boat coordinates [t, y, s] on the starboard side unless said; they are the model's own fittings
// (src/boats/<id>/), checked with tests/clearance.js, which also finds clear leads and the routes to the winches.
//
// main:  { block: how far along the boom the sheet hangs (1 = the clew), drop: how far under it,
//          ends: lower ends of the tails, track: how far the car travels to either side (0 = made fast),
//          over: { s or t, y } (also for a headsail, or on its track): an edge of the boat the sheet bears on when the boom is far out }
// <headsail id>: { track: { y, s, half, bow } }   a self-tacking sail: its car slides across the boat, at s + bow * t * t
//              | { car: [t, y, s], stbd: [...], port: [...], fitted }   where the sheet turns down, then the points it passes on
//                its way aft, the winch or cleat last; with only stbd given, port (and carPort) is its mirror image. fitted: the
//                car is the model's own (its pieces car_p and car_s), else one is drawn;
//                winch: draw one too, where the model has none to take it. Every bend gets a block or a bullseye.
// guy: where a symmetric spinnaker's guy is hauled down to the rail, or a catamaran's tack lines are made fast on her bows (s), if the usual place is in the way
// The model's cars, named car_main, car_self, car_p and car_s with Kit.as, move with the controls.

const quarter = (car, ...stbd) => ({ car, stbd });
const arch = (s, y, block) => ({ block, drop: 0.13, ends: [[-0.25, y, s], [0.25, y, s]], track: 0 });
const cat51 = { main: { block: 0.977, drop: 0.25, ends: [[0, 3.6, 1.56]], track: 1.3, over: { t: 1.62, y: 3.97 } }, code0: quarter([3.72, 2.14, 1.3], [3.08, 2.16, 2.7]), symmetric: quarter([3.3, 2.11, 2.9], [3.08, 2.16, 2.7]) };
const perfcat54Sheets = {
  main: { block: 0.83, drop: 0.2, ends: [[-0.5, 3.76, 2.96], [0.5, 3.76, 2.96]], track: 0.8 },
  solent: { track: { y: 2.42, s: 9.545, half: 1.3 } },
  gennaker: { ...quarter([3.57, 2.2, 3.1], [3.1, 2.2, 4]), winch: true },
};
const b502 = quarter([3.77, 1.7, 2.3], [3.16, 1.93, 3.2]), b464 = { car: [3.55, 1.61, 2.1], stbd: [[2.55, 1.95, 3.25]], port: [[-3.64, 1.62, 2.5]] };
const cat48 = quarter([3.77, 1.7, 1.76], [3.16, 1.93, 2.66]);
const xq = (horse, over, hood = []) => ({
  main: { block: 0.93, drop: 0.3, ends: [[-0.5, 3.72, horse], [0.5, 3.72, horse]], track: 0.7, over },
  jib: { track: { y: 2.1, s: 10.4, half: 1.2, bow: -0.05, over: { t: 1.8, y: 2.72 } } },
  genoa: { car: [2, 3.47, 6.2], stbd: [...hood, [-1.05, 4.2, 5.6]], carPort: [-2.2, 4.2, 6.33], port: [[-2.26, 4.2, 5.65]] },
  code65: quarter([3.69, 2.51, 3.7], [3.58, 2.58, 2.95]),
  guy: 15,
});
const cat46b = { car: [3.2, 2.24, 2.7], stbd: [[2.27, 2.24, 1.97]], port: [[-2.27, 2.24, 2.43]] };
const cat25 = { car: [1.17, 1.14, 2.785], stbd: [[0.89, 1.2, 1.58]], fitted: true };

export const SHEETING = {
  cruisingcat51: { ...cat51, genoa: { car: [1.8, 3.44, 6.9], stbd: [[2.07, 3.45, 6.28]], port: [[-0.8, 3.53, 6.7], [0.8, 3.53, 6.36], [1.5, 3.45, 6.22]] } },
  cruisingcat51fly: { ...cat51, main: { ...cat51.main, over: { t: 2.4, y: 4.43 } }, genoa: { car: [2, 3.45, 7.2], stbd: [[1.38, 3.95, 6.92]], port: [[-1.67, 3.95, 6.92]] } },
  cruisingcat51b: {
    main: { block: 0.955, drop: 0.25, ends: [[0, 3.66, 2.07]], track: 1.6, over: { t: 1.95, y: 5.01 } },
    genoa: { car: [1.62, 3.52, 7.55], stbd: [[1.71, 3.56, 6.57]], port: [[-1.36, 3.62, 6.57]] },
    code0: { ...quarter([3.7, 1.87, 2.4], [3.0, 1.9, 3.75]), winch: true }, symmetric: { ...quarter([3.72, 1.88, 2.7], [3.0, 1.9, 3.75]), winch: true },
  },
  cruisingcat48: {
    main: { block: 0.947, drop: 0.2, ends: [[0, 3.64, 1.79]], track: 1.3, over: { t: 1.6, y: 3.97 } },
    genoa: { car: [1.74, 3.28, 7.58], stbd: [[2.12, 3.36, 6.26]], port: [[0.9, 3.27, 6.98], [1.63, 3.36, 6.05]], fitted: true },
    gennaker: quarter([3.49, 2.04, 3.1], [3.72, 1.95, 2.55]),
  },
  cruisingcat46a: {
    main: { block: 0.93, drop: 0.35, ends: [[0, 3.64, 1.4]], track: 1.35 },
    jib: { track: { y: 3.44, s: 7.32, half: 1.2, bow: -0.045 } },
    code0: quarter([3.72, 1.85, 2.9], [3.42, 1.89, 3.4]), symmetric: quarter([3.72, 1.85, 2.9], [3.42, 1.89, 3.4]),
  },
  cruisingcat46b: {
    main: { block: 0.95, drop: 0.2, ends: [[0, 3.69, 0.8]], track: 1.3 },
    genoa: { car: [1.738, 3.608, 6.4], stbd: [[1.8, 3.66, 5.47], [1.84, 3.68, 5.12]], port: [[0.72, 3.6, 6.12], [1.12, 3.66, 5.47], [1.27, 3.68, 5.01]], fitted: true },
    code0: cat46b, gennaker: cat46b, symmetric: cat46b, guy: 12.2,
  },
  explorercat48: {
    main: { block: 0.787, drop: 0.2, ends: [[0, 3.36, 4.72]], track: 1.15 },
    jib: { track: { y: 3.15, s: 9.62, half: 0.8 } },
    spinnaker: quarter([3.3, 2.86, 2], [1.2, 3.32, 3.3], [0.71, 3.12, 3.68]),
    storm: quarter([2.7, 1.93, 10.2], [3.8, 1.55, 8.3]),
    guy: 13.6,
  },
  perfcat54: perfcat54Sheets,
  perfcat50: { main: { block: 0.962, drop: 0.19, ends: [[-0.62, 1.98, 1.88], [0.62, 1.98, 1.88]], track: 0, over: { s: 2, y: 3.24 } }, jib: { track: { y: 2.1, s: 9.64, half: 1.95, bow: 0.07 } }, screecher: b502, screecher2: b502, spinnaker: b502 },
  perfcat48: { main: { block: 0.962, drop: 0.19, ends: [[-0.62, 1.98, 1.34], [0.62, 1.98, 1.34]], track: 0, over: { s: 1.46, y: 3.24 } }, jib: { track: { y: 2.1, s: 9.1, half: 1.95, bow: 0.07 } }, screecher: cat48, spinnaker: cat48 },
  perfcat46: { main: { block: 0.95, drop: 0.2, ends: [[-0.55, 1.58, 1.95], [0.55, 1.58, 1.95]], track: 0, over: { s: 2, y: 3.21 } }, jib: { track: { y: 2.075, s: 9.24, half: 1.45, bow: -0.08 } }, screecher: b464, screecher2: b464, spinnaker: b464 },
  perfcat52: {
    main: { block: 0.968, drop: 0.2, ends: [[0, 3.1, 2.5]], track: 0.85 },
    solent: { car: [3.2, 2.03, 6.2], stbd: [[2.85, 2.1, 4.35], [2.6, 2.66, 4.2], [2.08, 2.12, 3.65]], over: { t: 2.4, y: 2.97 } },
    reacher: quarter([3.47, 1.74, 1.9], [2.2, 2.1, 3.42]),
  },
  perfcat52aft: {
    main: { block: 0.95, drop: 0.19, ends: [[0, 1.98, 1.87]], track: 1.3, over: { s: 2.15, y: 3.09 } }, jib: { track: { y: 2.06, s: 9.78, half: 1.45, bow: -0.05 } },
    gennaker: quarter([3.6, 1.75, 2.2], [2.295, 1.94, 3.14]), spinnaker: quarter([3.6, 1.75, 2.2], [2.295, 1.94, 3.14]),
    guy: 14.8,
  },
  cruisingcat50: xq(2.75, { t: -2.1, y: 4.13 }), cruisingcat54: xq(2.95, undefined, [[-0.58, 4.18, 5.69]]),
  mono25: { main: { block: 1.02, drop: 0.1, ends: [[0, 1.17, 0.07]], track: 0.2 }, jib: cat25, genoa: cat25, symmetric: quarter([0.92, 1.17, 0.75], [0.95, 1.22, 1.5]) },
  mono26: {
    main: { block: 1, drop: 0.1, ends: [[0, 0.5, 1.05]], track: 0.38, over: { t: 0.5, y: 0.64 } },
    jib: { car: [0.93, 0.89, 4.28], stbd: [[1.08, 0.85, 3.27]], fitted: true, over: { t: 0.8, y: 1.18 } },
    spinnaker: quarter([0.9, 0.89, 0.62], [1.07, 0.98, 2], [1.09, 0.85, 3.13]),
  },
  dinghy15: { main: { block: 0.79, drop: 0.06, ends: [[0, 0.4, 1.4]], track: 0 }, jib: { car: [0.6, 0.462, 2.38], stbd: [[0.62, 0.487, 1.98]], fitted: true }, spinnaker: { car: [0.68, 0.445, 0.4], stbd: [] } },
  mono48: {
    main: { block: 1.02, drop: 0.1, ends: [[0, 3.08, 2.52]], track: 0.75 },
    genoa: { car: [1.75, 1.47, 6.9], stbd: [[1.85, 1.85, 2.2]], fitted: true, over: { t: 1.66, y: 1.82 } }, gennaker: quarter([2, 1.4, 1], [1.96, 1.77, 1.31], [1.86, 1.85, 2.0]),
  },
  mono54a: {
    main: { block: 1.02, drop: 0.1, ends: [[0, 3.14, 3.32]], track: 0.85 },
    jib: { track: { y: 1.98, s: 10.72, half: 1.0, bow: -0.2 } }, gennaker: quarter([2.2, 1.48, 1.2], [2.02, 1.94, 2.18]), guy: 9.45,
  },
  mono54b: {
    main: arch(5.75, 2.96, 0.638), jib: { track: { y: 2.19, s: 10.75, half: 0.8 } },
    genoa: { car: [2.02, 1.62, 8.92], stbd: [[2.17, 1.51, 2.58]], fitted: true }, code0: quarter([2.4, 1.61, 2.9], [2.2, 1.56, 2.58]),
  },
  mono60: {
    main: arch(6.35, 3.29, 0.618), jib: { track: { y: 2.29, s: 11.8, half: 0.85 } },
    genoa: { car: [2.15, 1.7, 9.92], stbd: [[2.32, 1.58, 2.73]], fitted: true }, code0: quarter([2.45, 1.64, 3.05], [2.34, 1.6, 2.74]),
  },
};

/** The edge of the coachroof or deck that the storm jib's sheet bears on when it is pulled in hard (see `over` above). */
for (const [id, t, y] of [['cruisingcat51', 2.84, 2.45], ['cruisingcat51fly', 2.84, 2.45], ['cruisingcat51b', 2.5, 3.1], ['cruisingcat48', 2.1, 3.26], ['cruisingcat46a', 2.75, 3.4], ['cruisingcat50', 2.28, 3.06], ['cruisingcat54', 2.28, 3.06], ['perfcat46', 2.69, 2.07], ['mono25', 1.09, 1.18]]) SHEETING[id] = { ...SHEETING[id], storm: { over: { t, y } } };

/** The sheeting of a boat: from this file, from the boat's own spec (imported boats: spec.sheeting), or none. */
export const sheetingOf = (id, spec, like = {}) => spec.sheeting || SHEETING[id] || SHEETING[like[id]] || {};
