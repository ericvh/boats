// Dinghy 15 deck: the deep cockpit with its self-draining floor and two bailers, the side tanks
// the crew sit on and hike from, the centreline backbone (daggerboard trunk) that tapers down aft
// to the mainsheet's ratchet block, hiking straps, jib tracks and ratchet blocks on the tanks, the
// spinnaker's launch bag and single-line hoist, control-line cleats, and the foredeck.
// Layout after Dinghy 15 and Sailing World's 2022 Boat of the Year review.

import { Do, deckY, tankIn, Y, S, SPEC } from './lines.js';
import { range, V } from './hull.js';

/** The backbone: flat-topped trunk from the forward end of the cockpit, ramping down aft to the mainsheet block. */
export const BB = { aft: S.traveller - 0.07, ramp: 1.95, top: 0.3, end: 0.12, wTop: 0.08, wBase: 0.12 };
export const bbY = (s) => (s >= BB.ramp ? BB.top : BB.end + ((BB.top - BB.end) * (s - BB.aft)) / (BB.ramp - BB.aft));

/** A block: a sheave between cheeks, its axle along t or s, with a shackle on top. */
export function block(K, M, [t, y, s], r = 0.02, axis = 't', mat = M.black) {
  const h = 0.01, a = axis === 't' ? [[t - h, y, s], [t + h, y, s]] : [[t, y, s - h], [t, y, s + h]];
  K.rod(a[0], a[1], r, mat, { seg: 12 });
  K.rod([t, y + r * 0.8, s], [t, y + r + 0.015, s], 0.004, M.steel, { seg: 6 });
}

export function buildDeck(K, M, C) {
  const walk = { walk: true }, up = { face: [0, 1, 0] }, edge = (s) => Do(s) - 0.012;
  const a = S.cockpitAft, f = S.cockpitFwd, cs = range(a, f, 0.15), fl = Y.floor;
  const rope = (pts, mat = M.rope, r = 0.0035) => K.pipe(pts, r, mat, { seg: 6 });
  /** Cam cleat on a level surface, the line running along s. */
  const cam = (t, y, s) => {
    K.box(t - 0.02, t + 0.02, s - 0.03, s + 0.03, y, y + 0.009, M.black);
    for (const k of [-1, 1]) K.rod([t + k * 0.01, y + 0.009, s + 0.005], [t + k * 0.01, y + 0.028, s + 0.005], 0.008, M.black, { seg: 8 });
  };
  /** Cam cleat on a wall facing along +t or -t (sd), the line running along s. */
  const camSide = (t, y, s, sd) => {
    K.box(t + sd * 0.002, t + sd * 0.012, s - 0.03, s + 0.03, y - 0.02, y + 0.02, M.black);
    for (const k of [-1, 1]) K.rod([t + sd * 0.012, y + k * 0.01, s + 0.005], [t + sd * 0.03, y + k * 0.01, s + 0.005], 0.008, M.black, { seg: 8 });
  };

  // cockpit floor, the full width between the tanks (non-skid), and its underside seen from below
  K.band(cs.map((s) => [-tankIn(s), fl, s]), cs.map((s) => [tankIn(s), fl, s]), C.deck, { ...walk, ...up });
  K.band(cs.map((s) => [-tankIn(s), fl - 0.02, s]), cs.map((s) => [tankIn(s), fl - 0.02, s]), M.gel2, { face: [0, -1, 0] });
  for (const sd of [-1, 1]) {
    // side tanks: inner wall, sloping a little outward, and the top the crew sits on
    K.band(cs.map((s) => [sd * tankIn(s), fl, s]), cs.map((s) => [sd * (tankIn(s) + 0.05), deckY(s, tankIn(s) + 0.05), s]), M.gel2, { face: [-sd, 0, 0] });
    K.band(cs.map((s) => [sd * (tankIn(s) + 0.05), deckY(s, tankIn(s) + 0.05), s]), cs.map((s) => [sd * edge(s), deckY(s, edge(s)), s]), C.deck, { ...walk, ...up });
    // rounded inner edge of the tank top, where the crew's legs go over, and a moulded fillet at the floor
    K.pipe(cs.map((s) => [sd * (tankIn(s) + 0.05), deckY(s, tankIn(s) + 0.05) - 0.012, s]), 0.014, M.gel);
    // an inspection port in each tank wall
    const ip = [sd * (tankIn(1.2) + 0.02), 0.2, 1.2];
    K.rod(ip, [ip[0] - sd * 0.012, ip[1], ip[2]], 0.06, M.black, { seg: 16 });
  }
  // forward end of the cockpit, floor up to the foredeck
  const fw = tankIn(f), fd = deckY(f, 0);
  K.sheet(f, [[-fw, fl], [fw, fl], [fw + 0.05, deckY(f, fw)], [0, fd], [-fw - 0.05, deckY(f, fw)]], M.gel2);
  K.box(-fw - 0.05, fw + 0.05, f - 0.03, f + 0.02, fd - 0.015, fd + 0.012, M.gel);

  // ---- the backbone: daggerboard trunk running aft along the centreline, comfortable to straddle;
  // the slot for the board, and its top tapering down to the floor aft where the mainsheet block sits
  const b0 = S.board - 0.17, b1 = S.board + 0.17, slot = 0.013;
  const bs = [BB.aft, 1.65, BB.ramp, 2.2, b0, S.board, b1, f];
  for (const sd of [-1, 1]) {
    K.band(bs.map((s) => [sd * BB.wBase, fl, s]), bs.map((s) => [sd * BB.wTop, bbY(s), s]), M.gel2, { face: [sd, 0, 0] });
    K.pipe(bs.map((s) => [sd * BB.wTop, bbY(s) - 0.008, s]), 0.01, M.gel, { seg: 6 });
  }
  const topBand = (ss, t0, t1) => K.band(ss.map((s) => [t0, bbY(s), s]), ss.map((s) => [t1, bbY(s), s]), C.deck, up);
  topBand([BB.aft, 1.65, BB.ramp, 2.2, b0], -BB.wTop, BB.wTop);
  topBand([b1, f], -BB.wTop, BB.wTop);
  for (const sd of [-1, 1]) topBand([b0, b1], sd * slot, sd * BB.wTop);
  K.quad([[-BB.wBase, fl, BB.aft], [BB.wBase, fl, BB.aft], [BB.wTop, BB.end, BB.aft], [-BB.wTop, BB.end, BB.aft]], M.gel2, { face: [0, 0, 1] });
  for (const sd of [-1, 1]) K.quad([[sd * slot, fl - 0.08, b0], [sd * slot, fl - 0.08, b1], [sd * slot, BB.top, b1], [sd * slot, BB.top, b0]], M.black, { face: [-sd, 0, 0] });
  for (const [s, d] of [[b0, -1], [b1, 1]]) K.quad([[-slot, fl - 0.08, s], [slot, fl - 0.08, s], [slot, BB.top, s], [-slot, BB.top, s]], M.black, { face: [0, 0, d] });

  // mainsheet: ratchet block and cam cleat on a swivel with a stand-up boot, at the backbone's aft end
  const ms = BB.aft + 0.07, my = bbY(ms);
  K.rod([0, my - 0.005, ms], [0, my + 0.01, ms], 0.04, M.steel, { seg: 14 });
  K.rod([0, my + 0.01, ms], [0, my + 0.07, ms], 0.018, M.black, { r2: 0.014, seg: 10 });
  block(K, M, [0, my + 0.1, ms], 0.032, 't');
  cam(0, my + 0.065, ms - 0.06);

  // hiking straps: the crew's forward, the helm's aft, flat webbing raised off the floor, with their eyes
  const strap = (t, pts) => {
    const P = pts.map(([s, h]) => [t, fl + h, s]);
    K.band(P.map(([u, y, s]) => [u - 0.025, y, s]), P.map(([u, y, s]) => [u + 0.025, y, s]), C.strap, up);
    K.band(P.map(([u, y, s]) => [u - 0.025, y - 0.004, s]), P.map(([u, y, s]) => [u + 0.025, y - 0.004, s]), C.strap, { face: [0, -1, 0] });
    for (const [s] of [pts[0], pts[pts.length - 1]]) K.rbox(t - 0.03, t + 0.03, s - 0.02, s + 0.02, fl, fl + 0.014, M.steel, 0.006);
  };
  for (const sd of [-1, 1]) {
    strap(sd * 0.27, [[2.32, 0.012], [2.15, 0.07], [1.75, 0.09], [1.55, 0.012]]);
    strap(sd * 0.3, [[1.28, 0.012], [1.1, 0.08], [0.55, 0.09], [0.38, 0.012]]);
    // stainless self-bailer let into the floor
    K.rbox(sd * 0.155, sd * 0.245, 0.75, 0.92, fl - 0.004, fl + 0.008, M.steel, 0.004);
    K.box(sd * 0.175, sd * 0.225, 0.79, 0.88, fl + 0.008, fl + 0.011, M.black);
  }

  // ---- jib: pin-stop tracks on the side tanks with the car and its block, ratchet blocks on stand-up boots aft
  for (const sd of [-1, 1]) {
    const tt = sd * 0.6, ty = deckY(2.35, 0.6);
    K.box(tt - 0.011, tt + 0.011, 2.12, 2.58, ty - 0.002, ty + 0.009, M.black);
    for (let s = 2.16; s < 2.56; s += 0.04) K.box(tt - 0.003, tt + 0.003, s - 0.003, s + 0.003, ty + 0.009, ty + 0.0095, M.steel);
    K.as(sd < 0 ? 'car_p' : 'car_s', () => { K.box(tt - 0.018, tt + 0.018, 2.34, 2.42, ty + 0.009, ty + 0.021, M.alu); block(K, M, [tt, ty + 0.042, 2.38], 0.018, 't'); });
    const rb = [sd * 0.62, deckY(1.98, 0.62), 1.98];
    K.rod(rb, [rb[0], rb[1] + 0.055, rb[2]], 0.013, M.black, { seg: 8 });
    block(K, M, [rb[0], rb[1] + 0.08, rb[2]], 0.026, 't');
    // spinnaker sheet ratchet blocks aft, on the tank tops
    const sb = [sd * (edge(0.4) - 0.08), deckY(0.4, edge(0.4) - 0.08), 0.4];
    K.rod(sb, [sb[0], sb[1] + 0.05, sb[2]], 0.013, M.black, { seg: 8 });
    block(K, M, [sb[0], sb[1] + 0.075, sb[2]], 0.026, 't');
  }

  // ---- spinnaker: launch bag at the front of the cockpit (port side of the backbone) with its stainless
  // throat, and the single-line hoist/douse: a cam cleat on the backbone, aft round a block at the transom
  K.rbox(-0.44, -0.13, 2.76, 3.04, fl + 0.04, 0.37, M.net, 0.04);
  K.rbox(-0.42, -0.15, 2.78, 3.02, fl + 0.05, 0.3, C.line, 0.06);
  K.pipe([[-0.44, 0.37, 3.035], [-0.44, 0.39, 3.035], [-0.13, 0.39, 3.035], [-0.13, 0.37, 3.035]], 0.007, M.steel, { seg: 8 });
  cam(0.035, BB.top, 2.93);
  const hl = [[0.03, BB.top + 0.02, f], [0.035, BB.top + 0.02, 2.9], [0.045, BB.top + 0.01, 2.84], [0.135, fl + 0.012, 2.62], [0.135, fl + 0.012, 1.45],
    [0.1, fl + 0.012, 1.2], [0.1, fl + 0.012, 0.15], [0.03, fl + 0.03, 0.07], [-0.03, fl + 0.03, 0.07], [-0.1, fl + 0.012, 0.15], [-0.1, fl + 0.012, 1.2],
    [-0.135, fl + 0.012, 1.45], [-0.135, fl + 0.012, 2.62], [-0.2, 0.3, 2.95]];
  rope(hl, C.line);
  K.rod([0, fl, 0.07], [0, fl + 0.045, 0.07], 0.03, M.black, { seg: 14 });                      // its turning block
  // control lines (cunningham, outhaul) to cam cleats on the backbone's sides, both sides, then forward to the mast
  for (const sd of [-1, 1]) for (const [s, y] of [[2.9, 0.2], [2.25, 0.16]]) {
    const t = sd * (BB.wBase - ((BB.wBase - BB.wTop) * (y - fl)) / (BB.top - fl));
    camSide(t, y, s, sd);
    rope([[t + sd * 0.02, y, s + 0.03], [t + sd * 0.004, y, f]], M.rope, 0.003);
  }

  // ---- foredeck: cambered, with an inspection port and the turning blocks at the mast foot
  const fs = range(f, SPEC.loa - 0.03, 0.12);
  K.grid(fs.map((s) => range(-1, 1, 0.125).map((q) => { const t = q * edge(s); return V(t, deckY(s, t), s); })), C.deck, { ...walk, ...up });
  K.grid(range(SPEC.loa - 0.03, SPEC.loa - 0.002, 0.014).map((s) => range(-1, 1, 0.5).map((q) => { const t = q * Math.max(0.005, edge(s)); return V(t, deckY(s, t), s); })), C.deck, up);
  K.rod([0.18, deckY(4.0, 0.18), 4.0], [0.18, deckY(4.0, 0.18) + 0.012, 4.0], 0.06, M.black, { seg: 16 });
  for (const sd of [-1, 1]) block(K, M, [sd * 0.08, deckY(S.mast - 0.12, 0.08) + 0.022, S.mast - 0.12], 0.018, 't');
}
