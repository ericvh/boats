// Cruising cat 46, A: coachroof and glazing, cockpit, foredeck cockpit, deck gear and rig. The flybridge is in flybridge.js.
//
// Traced from the builder's deck plan (NOTES.md): a transom bench, a table and an L-shaped settee to port with a worktop between it and
// the saloon, a daybed opposite with a wet bar ahead of it, and a sunken cockpit on the foredeck round a table that covers the windlass.

import { C, S, Y, Do, sheer } from './lines.js';
import { PIT, HOUSE } from './hull.js';
import { flybridge, stairs, TRACK } from './flybridge.js';
import { pillow, mattress, backrest } from '../cruisingcat51/soft.js';
import { tube, lathe, disc, ring, slab, rr, bar, loft, hatch, cushion, drape, mixer, fronts } from '../cruisingcat51/fittings.js';

const around = (half) => [...half.map(([t, s]) => [-t, s]), ...half.slice(0, -1).reverse()];
const mirror = (half) => [...half.slice().reverse().map(([t, s]) => [-t, s]), ...half.filter(([t]) => t !== 0)];

// Starboard half of the saloon glazing, aft to centreline: foot (at the sill) and head. The windscreen stands nearly upright.
const GLASS_FOOT = HOUSE;
const GLASS_HEAD = [[2.7, S.bulk], [2.7, 6.4], [2.68, 7.6], [2.5, 8.31], [2.05, 8.78], [1.46, 8.98], [0, 9.06]];
// Coachroof outline (starboard half), with a brow over the windscreen
const ROOF = [[2.94, S.bulk], [2.96, 6.3], [2.92, 7.7], [2.75, 8.45], [2.27, 8.99], [1.58, 9.23], [0.8, 9.3], [0, 9.32]];

export const DOOR = [0.2, 1.0];        // the sliding door's opening (t range)
export const HATCH = [-1.45, 0.1];        // the sliding window over the after leg of the galley, beside it
const BEAM = 0.46;                        // height of the moulded aft beam above the cockpit sole
const TRACK_J = { s: 7.32, half: 1.2, bow: 0.045 };       // the self-tacking jib's track, on the coachroof

export function buildExterior(K, M) {
  const cush = (t0, t1, s0, s1, y0, y1, mat = M.cushionOut) => cushion(K, t0, t1, s0, s1, y0, y1, mat, M.welt, 0.045);
  coachroof(K, M);
  flybridge(K, M, cush);
  stairs(K, M);
  cockpit(K, M, cush);
  foredeck(K, M, cush);
  rig(K, M);
}

function coachroof(K, M) {
  const foot = around(GLASS_FOOT), head = around(GLASS_HEAD), out = { face: [0, 0, -1] };
  const rail = (pts, y) => pts.map(([t, s]) => [t, typeof y === 'function' ? y(s) : y, s]);
  K.band(rail(foot, (s) => sheer(s) - 0.03), rail(foot, Y.sill), M.gel2, out);
  K.window(() => K.band(rail(foot, Y.sill), rail(head, Y.winTop), M.glass, out));
  K.band(rail(head, Y.winTop), rail(head, Y.ceil), M.gel2, out);
  foot.forEach(([t, s], i) => {
    const [ht, hs] = head[i];
    K.rod([t, Y.sill, s], [ht, Y.winTop, hs], 0.032, M.black);
    if (s > S.bulk + 0.05 && t !== 0) {                                    // curtains gathered at each mullion
      const d = Math.hypot(ht, hs - 7), ct = ht - (ht / d) * 0.1, cs = hs - ((hs - 7) / d) * 0.1, [pt, ps] = foot[Math.max(0, i - 1)], [nt, ns] = foot[Math.min(foot.length - 1, i + 1)];
      drape(K, M.linen2, ct, cs, Y.sill - 0.02, Y.winTop + 0.1, 0.24, (Math.atan2(nt - pt, ns - ps) * 180) / Math.PI, 12);
    }
  });
  // the middle of the windscreen opens on to the foredeck cockpit (SAIL): a dark frame round it
  for (const t of [-0.88, 0.88]) K.rod([t, Y.sill + 0.02, 9.17], [t * 0.985, Y.winTop, 9.03], 0.02, M.black);
  K.pipe([[-0.88, Y.sill + 0.03, 9.17], [0, Y.sill + 0.03, 9.215], [0.88, Y.sill + 0.03, 9.17]], 0.018, M.black);

  const sky = [[-0.86, -0.3], [0.3, 0.86]].map(([a, b]) => [[a, 7.5], [b, 7.5], [b, 8.35], [a, 8.35]]);
  K.prism(mirror(ROOF), Y.ceil, Y.roof, M.gel, { walk: true, holes: sky });
  tube(K, mirror(ROOF).map(([t, s]) => [t * 0.996, (Y.ceil + Y.roof) / 2, s]), 0.05, M.gel, { bend: 0.15, seg: 8 });       // rounded edge, moulded as a handhold all along (SAIL)
  for (const sk of sky) {
    const [a, b] = [sk[0][0], sk[1][0]];
    K.window(() => K.quad([[a, Y.roof - 0.02, 7.5], [b, Y.roof - 0.02, 7.5], [b, Y.roof - 0.02, 8.35], [a, Y.roof - 0.02, 8.35]], M.glass));
    tube(K, sk.map(([t, s]) => [t, Y.roof + 0.004, s]), 0.012, M.alu, { closed: true, seg: 5 });
  }
  for (const sd of [-1, 1]) K.prism([[1.35, 6.4], [2.72, 6.4], [2.66, 8.1], [1.35, 8.1]].map(([t, s]) => [sd * t, s]), Y.roof, Y.roof + 0.012, M.solar);

  // after bulkhead: the door, and the sliding window over the galley counter beside it
  const b = S.bulk + 0.04, bar_ = Y.sole + 0.95, lintel = 3.04, [d0, d1] = DOOR, [h0, h1] = HATCH, yS = sheer(b) - 0.12;
  K.sheet(b, [[-2.76, yS], [-2.08, yS], [-2.08, Y.sole], [2.08, Y.sole], [2.08, yS], [2.76, yS], [2.76, Y.roof], [-2.76, Y.roof]], M.gel2, {
    holes: [[[d0, Y.sole + 0.012], [d1, Y.sole + 0.012], [d1, lintel], [d0, lintel]], [[h0, bar_], [h1, bar_], [h1, lintel - 0.1], [h0, lintel - 0.1]], [[1.5, bar_ + 0.05], [2.6, bar_ + 0.05], [2.6, lintel - 0.1], [1.5, lintel - 0.1]]],
  });
  K.window(() => K.quad([[1.5, bar_ + 0.05, b], [2.6, bar_ + 0.05, b], [2.6, lintel - 0.1, b], [1.5, lintel - 0.1, b]], M.glass));
  const frame = (a, c, y0, y1, w = 0.035) => { K.box(a - w, a, b - 0.04, b + 0.04, y0, y1, M.black); K.box(c, c + w, b - 0.04, b + 0.04, y0, y1, M.black); K.box(a - w, c + w, b - 0.04, b + 0.04, y1, y1 + w, M.black); K.box(a - w, c + w, b - 0.04, b + 0.04, y0 - 0.012, y0, M.black); };
  frame(d0, d1, Y.sole + 0.012, lintel); frame(h0, h1, bar_, lintel - 0.1); frame(1.5, 2.6, bar_ + 0.05, lintel - 0.1);
  K.box(d0 - 0.84, d1, b - 0.2, b - 0.02, lintel, lintel + 0.05, M.black); K.box(d0, d1, b - 0.2, b - 0.02, Y.sole, Y.sole + 0.012, M.black);      // the door's tracks
  K.ajar(() => {
    for (const s of [b - 0.16, b - 0.1]) {                                    // two leaves pushed back in front of the galley's window
      K.quad([[d0 - 0.84, Y.sole + 0.012, s], [d0 - 0.03, Y.sole + 0.012, s], [d0 - 0.03, lintel, s], [d0 - 0.84, lintel, s]], M.hullGlass);
      for (const t of [d0 - 0.03, d0 - 0.84]) K.box(t - 0.02, t + 0.02, s - 0.015, s + 0.015, Y.sole + 0.012, lintel, M.black);
    }
    K.rod([d0 - 0.03, Y.sole + 0.85, b - 0.19], [d0 - 0.03, Y.sole + 1.25, b - 0.19], 0.012, M.steel);
  });
  K.shut(() => { K.leaves(b, d0, d1, Y.sole + 0.012, lintel, 2, M.black); K.leaves(b, h0, h1, bar_, lintel - 0.1, 1, M.black); }, [(d0 + d1) / 2, Y.sole, b]);
}

function cockpit(K, M, cush) {
  const y = Y.sole, seat = y + 0.42, b = S.bulk, a = S.coam;
  K.faces(-1.45, 1.45, a, b + 0.04, y - 0.06, y, M.teak, ['top', 'bottom', 'aft', 'fwd'], { walk: true });
  // port: L-shaped settee round the table, its forward arm backing on the flybridge stair
  K.faces(-2.05, -1.45, a, 4.05, y, seat, M.gel, ['+t', 'aft', 'top']); cush(-2.03, -1.47, a + 0.02, 4.03, seat, seat + 0.12);
  cush(-2.05, -1.9, a + 0.02, 4.03, seat + 0.1, seat + 0.62);
  K.box(-1.45, -0.32, 3.56, 4.03, y, seat, M.gel); cush(-1.47, -0.34, 3.58, 3.94, seat, seat + 0.12);
  K.rbox(-1.45, -0.32, 3.94, 4.05, seat - 0.05, seat + 0.6, M.gel, 0.03); cush(-1.88, -0.34, 3.84, 3.95, seat + 0.1, seat + 0.58);
  // table with leaves that fold out (Cruising World), shown half open, on two pillars
  slab(K, rr(-1.36, -0.72, 2.3, 3.5, 0.05, 3), y + 0.715, y + 0.75, M.tableTop, 0.008);
  slab(K, rr(-0.71, -0.4, 2.3, 3.5, [0, 0.05, 0.05, 0], 3), y + 0.715, y + 0.75, M.tableTop, 0.008);
  for (const s of [2.4, 3.42]) K.rod([-0.715, y + 0.711, s - 0.05], [-0.715, y + 0.711, s + 0.05], 0.009, M.steel, { seg: 8 });
  for (const s of [2.5, 3.32]) lathe(K, [-0.98, y, s], [[0.13, 0], [0.13, 0.008], [0.045, 0.02], [0.035, 0.03], [0.035, 0.69], [0.07, 0.7], [0.07, 0.715], [0, 0.715]], M.steel, 12);
  // a second worktop and grill against the saloon bulkhead, under the galley's window, with the foot of the stair behind it
  const bt = y + 0.92; K.box(-1.38, 0.14, 4.66, 5.08, y, bt - 0.035, M.gel); slab(K, rr(-1.4, 0.16, 4.62, 5.1, 0.03, 2), bt - 0.035, bt, M.counter, 0.01);
  fronts(K, M, 's', 4.66, -1, [[-1.34, -0.85, y + 0.1, bt - 0.07, M.gel, 'side'], [-0.85, -0.36, y + 0.1, bt - 0.07, M.gel, 'sideA'], [-0.36, 0.12, y + 0.1, bt - 0.07, M.gel, 'side']]);
  slab(K, rr(-1.3, -0.78, 4.68, 5.04, 0.04, 3), bt, bt + 0.012, M.steel, 0.003); slab(K, rr(-0.7, -0.12, 4.68, 5.04, 0.04, 3), bt, bt + 0.012, M.steel, 0.003);
  disc(K, [0.03, bt, 4.86], 0.09, 0.004, M.steel, undefined, 16);
  // starboard: a wide daybed along the coaming
  const edge = [[1.2, a], [1.13, 2.5], [1.1, 2.95], [1.13, 3.5], [1.2, 3.98]], bed = y + 0.44;
  // (no underside, back or forward end on what stands over the after cabins: their berths' heads lie beneath)
  K.band(edge.map(([t, s]) => [t, y, s]), edge.map(([t, s]) => [t, bed, s]), M.gel, { face: [-1, 0, 0] }); K.quad([[1.2, y, a], [2.05, y, a], [2.05, bed, a], [1.2, bed, a]], M.gel, { face: [0, 0, 1] });
  K.box(1.2, 1.44, 3.96, 3.98, y, bed, M.gel); K.prism([...edge, [2.05, 3.98], [2.05, a]], bed - 0.02, bed, M.gel);
  mattress(K, M.cushionOut, [[1.19, a], ...edge.slice(1, 4).map(([t, s]) => [t - 0.015, s]), [1.19, 3.97], [2.03, 3.97], [2.03, a]], bed, bed + 0.14);
  backrest(K, M.cushionOut, 1.17, 2.02, bed + 0.1, 3.69, 0.62, 0.3);
  pillow(K, M.diamonds, 1.78, bed + 0.14, 3.53, 180); pillow(K, M.zigzag, 1.42, bed + 0.14, 3.49, 180, 0.36);
  pillow(K, M.diamonds, -1.78, seat + 0.12, 2.35, 90); pillow(K, M.zigzag, -1.78, seat + 0.12, 3.62, 90, 0.38); pillow(K, M.diamonds, -0.85, seat + 0.12, 3.77, 180, 0.38);
  // ... and forward of it the wet bar: sink, refrigerator and a long worktop (SAIL)
  const top = y + 0.92;
  K.faces(1.2, 2.05, 4.06, 5.08, y, top - 0.035, M.gel, ['-t']); K.faces(1.2, 2.05, 4.06, 5.08, y + 0.4, top - 0.035, M.gel, ['aft', 'fwd', 'bottom']);
  slab(K, rr(1.16, 2.052, 4.03, 5.08, 0.03, 2), top - 0.035, top, M.counter, 0.01);
  fronts(K, M, 't', 1.2, -1, [[4.1, 4.58, y + 0.1, top - 0.07, M.gel, 'side'], [4.58, 5.04, y + 0.1, y + 0.5, M.gel, 'slot'], [4.58, 5.04, y + 0.5, top - 0.07, M.gel, 'slot']]);
  slab(K, rr(1.42, 1.8, 4.62, 4.96, 0.05, 3), top, top + 0.003, M.steel, 0.001); slab(K, rr(1.45, 1.77, 4.65, 4.93, 0.04, 3), top + 0.003, top + 0.005, M.appliance, 0.0005);
  mixer(K, M, [1.88, top, 4.79], [-1, 0], 0.22, 0.16);
  for (const s of [4.2, 4.32]) { disc(K, [1.4, top, s], 0.043, 0.002, M.rubber, undefined, 14); ring(K, [1.4, top + 0.003, s], 0.043, 0.004, M.steel, [0, 1, 0], 16, 4); }     // bottle holders

  // aft beam with the transom bench along it
  const h = y + BEAM, foot = [[-2.2, 0.82], [2.2, 0.82], [2.2, 1.54], [-2.2, 1.54]], rim = [[-2.08, 0.9], [2.08, 0.9], [2.08, 1.54], [-2.08, 1.54]];
  foot.forEach(([t, s], i) => { const j = (i + 1) % 4; K.quad([[t, y, s], [foot[j][0], y, foot[j][1]], [rim[j][0], h, rim[j][1]], [rim[i][0], h, rim[i][1]]], M.gel, { face: [[0, 0.1, 1], [1, 0.1, 0], [0, 0, -1], [-1, 0.1, 0]][i] }); });
  K.quad(rim.map(([t, s]) => [t, h, s]), M.gel, { face: [0, 1, 0] });
  const n = 5, b0 = -1.85, w = 3.7 / n;
  for (let i = 0; i < n; i++) { cush(b0 + w * i + 0.01, b0 + w * (i + 1) - 0.01, 1.06, 1.56, h, h + 0.11); cush(b0 + w * i + 0.015, b0 + w * (i + 1) - 0.015, 1.0, 1.11, h + 0.13, h + 0.5); }
  for (const u of [0.26, 0.47]) tube(K, [[b0 - 0.05, h + u, 1.4], [b0 - 0.05, h + u, 0.975], [-b0 + 0.05, h + u, 0.975], [-b0 + 0.05, h + u, 1.4]], 0.014, M.steel, { bend: 0.08 });
  for (const t of [b0 - 0.05, -0.74, 0.74, -b0 + 0.05]) K.rod([t, h, 0.985], [t, h + 0.47, 0.985], 0.014, M.steel);
  for (const sd of [-1, 1]) K.rod([sd * 1.9, h, 1.4], [sd * 1.9, h + 0.47, 1.4], 0.014, M.steel);
  // davits: two arms aft from the beam, with the tackles hung from them
  for (const sd of [-1, 1]) {
    tube(K, [[sd * 1.45, h - 0.12, 0.92], [sd * 1.45, h + 0.28, 0.66], [sd * 1.45, h + 0.36, -0.5]], 0.042, M.steel, { bend: 0.16, seg: 10 });
    lathe(K, [sd * 1.45, h + 0.24, -0.42], [[0, 0], [0.045, 0.01], [0.05, 0.06], [0.03, 0.1], [0, 0.1]], M.black, 10);
    K.rod([sd * 1.45, h + 0.24, -0.42], [sd * 1.45, h - 0.12, -0.42], 0.006, M.rope); K.rod([sd * 1.45, h - 0.12, -0.42], [sd * 1.45, h - 0.2, -0.42], 0.014, M.steel);
  }
}

function foredeck(K, M, cush) {
  // sunken cockpit: a footwell let into the deck, seats round three sides of it, open forward either side of the table on the windlass
  const { s0, s1, half, y: yF } = PIT, y = sheer(10.5), out = 1.5;
  K.box(-half, half, s0, s1, yF - 0.05, yF, M.nonskid, { walk: true });
  for (const sd of [-1, 1]) K.quad([[sd * half, yF, s0], [sd * half, yF, s1], [sd * half, sheer(s1), s1], [sd * half, sheer(s0), s0]], M.gel, { face: [-sd, 0, 0] });
  K.quad([[-half, yF, s0], [half, yF, s0], [half, sheer(s0), s0], [-half, sheer(s0), s0]], M.gel, { face: [0, 0, -1] });
  K.quad([[-half, yF, s1], [half, yF, s1], [half, sheer(s1), s1], [-half, sheer(s1), s1]], M.gel, { face: [0, 0, 1] });
  for (const sd of [-1, 1]) K.rbox(sd * 0.42, sd * half, s1 - 0.3, s1, yF, yF + 0.25, M.gel, 0.02, { walk: true });         // a step up either side of the table
  const pad = y + 0.04;
  K.prism([[-out, 9.24], [out, 9.24], [out, s1], [half, s1], [half, s0], [-half, s0], [-half, s1], [-out, s1]], y - 0.03, pad, M.gel, { walk: true });
  for (const sd of [-1, 1]) {                                                // arms
    cush(sd * (half + 0.01), sd * (out - 0.16), s0 + 0.02, s1 - 0.03, pad, pad + 0.1);
    cush(sd * (out - 0.16), sd * out, s0 + 0.02, s1 - 0.03, pad, pad + 0.36);
  }
  for (let i = 0; i < 3; i++) { const w = (2 * out) / 3, t = -out + i * w; cush(t + 0.01, t + w - 0.01, 9.4, s0, pad, pad + 0.1); cush(t + 0.01, t + w - 0.01, 9.28, 9.44, pad, pad + 0.42); }
  // the table over the windlass, with two cup holders
  K.box(-0.38, 0.38, s1 - 0.5, s1 - 0.001, yF, yF + 0.72, M.gel);
  slab(K, rr(-0.46, 0.46, s1 - 0.56, s1 + 0.04, 0.05, 3), yF + 0.72, yF + 0.755, M.tableTop, 0.008);
  for (const t of [-0.32, 0.32]) disc(K, [t, yF + 0.755, s1 - 0.42], 0.042, 0.002, M.rubber, undefined, 14);
  // deck hatches: over the cabins, the bathrooms and the bow lockers
  const dy = (s) => Math.atan2(sheer(s - 0.25) - sheer(s + 0.25), 0.5);
  for (const sd of [-1, 1]) for (const [t, s, w] of [[3.18, 3.7, 0.56], [3.13, 6.68, 0.34], [3.13, sd < 0 ? 7.42 : 8.08, 0.34], [2.66, 9.62, 0.54], [2.65, 12.05, 0.58]]) hatch(K, M, [sd * t, sheer(s), s], w, w, dy(s));
}

function rig(K, M) {
  // White mast and boom, one pair of swept spreaders, diamonds (boat-specs.com), a pale lazy bag; radar and masthead gear are typical
  const foot = [0, Y.roof, S.mast], head = [0, 22.95, S.mast - 0.2], top = head[1];
  const at = (h) => { const f = (h - foot[1]) / (top - foot[1]); return [0, h, foot[2] + (head[2] - foot[2]) * f]; };
  const rM = (h) => 0.15 - (0.045 * (h - foot[1])) / (top - foot[1]);
  K.rod(foot, head, 0.15, M.spar, { seg: 18, r2: 0.105 });
  lathe(K, foot, [[0.24, 0], [0.24, 0.03], [0.17, 0.06], [0.155, 0.16], [0, 0.16]], M.alu, 16);
  for (const t of [-0.3, -0.22, 0.22, 0.3]) lathe(K, [t, Y.roof, S.mast - 0.1], [[0.04, 0], [0.04, 0.02], [0.03, 0.04], [0.035, 0.07], [0, 0.07]], M.black, 8);
  K.box(-0.05, 0.05, head[2] - 0.12, head[2] + 0.36, top - 0.1, top - 0.03, M.spar);
  K.rod([0, top - 0.03, head[2] + 0.32], [0, top + 0.12, head[2] + 0.32], 0.008, M.black); bar(K, [0, top + 0.12, head[2] + 0.24], [0, top + 0.12, head[2] + 0.44], 0.012, 0.05, M.black);
  disc(K, [0, top - 0.03, head[2] + 0.05], 0.035, 0.07, M.black, undefined, 8);
  K.rod([0.04, top - 0.03, head[2] - 0.08], [0.04, 23.21, head[2] - 0.08], 0.006, M.black, { seg: 5 });
  const rd = at(8.4);
  K.box(-0.06, 0.06, rd[2] + 0.13, rd[2] + 0.42, 8.25, 8.28, M.spar);
  lathe(K, [0, 8.28, rd[2] + 0.42], [[0, 0], [0.3, 0], [0.3, 0.08], [0.24, 0.2], [0.12, 0.25], [0, 0.26]], M.white, 16);

  // boom, set high over the bimini
  const neck = [0, BOOM.neck, S.mast - 0.17], clew = [0, BOOM.clew, BOOM.end], by = (s) => neck[1] + ((clew[1] - neck[1]) * (neck[2] - s)) / (neck[2] - clew[2]);
  K.box(-0.07, 0.07, neck[2] - 0.02, neck[2] + 0.08, neck[1] - 0.12, neck[1] + 0.15, M.alu);
  const hang = neck[2] - (neck[2] - clew[2]) * 0.93;
  K.as('boom', () => {
    K.rod(neck, clew, 0.125, M.gel, { seg: 14 });
    lathe(K, clew, [[0, 0], [0.125, 0], [0.125, 0.05], [0.1, 0.09], [0, 0.1]], M.alu, 12, [0, 0.04, 1]);
    lathe(K, [0, by(hang) - 0.23, hang], [[0, 0], [0.045, 0.01], [0.05, 0.06], [0.04, 0.1], [0, 0.12]], M.black, 10);
    for (const s of [2.4, 3.4, 4.4, 5.6]) ring(K, [0, by(s), s], 0.128, 0.008, M.alu, [0, 0.04, 1], 14, 4);
  });
  K.as('mainStow', () => {
    const ss = [6.5, 6.35, 5.6, 4.4, 3.2, 1.95, 1.2, 0.95], rings = ss.map((s, i) => {
      const end = i === 0 || i === ss.length - 1 ? 0.6 : 1, y0 = by(s) + 0.06, h = (0.56 - (0.08 * (6.5 - s)) / 5) * end, w0 = 0.2 * end + 0.02, w1 = 0.17 * end + 0.02;
      return [[-w0, y0, s], [-w0 - 0.015, y0 + h * 0.45, s], [-w1, y0 + h, s], [-w1 * 0.4, y0 + h + 0.02, s], [w1 * 0.4, y0 + h + 0.02, s], [w1, y0 + h, s], [w0 + 0.015, y0 + h * 0.45, s], [w0, y0, s]];
    });
    loft(K, rings, M.canvas);
    K.band(ss.slice(1, -1).map((s, i) => [-0.012, rings[i + 1][3][1] + 0.002, s]), ss.slice(1, -1).map((s, i) => [0.012, rings[i + 1][3][1] + 0.002, s]), M.weltDark, { face: [0, 1, 0] });
    for (const sd of [-1, 1]) { K.rod([sd * 0.18, by(2.2) + 0.55, 2.2], at(14), 0.004, M.rope); K.rod([sd * 0.18, by(4.6) + 0.58, 4.6], at(14), 0.004, M.rope); }
    for (const t of [-0.04, 0.04]) K.rod([t, by(hang) - 0.23, hang], [t, TRACK.y + 0.13, TRACK.s], 0.008, M.rope);
  });
  for (const sd of [-1, 1]) {
    const sc = 4.65, chain = [sd * (Do(sc) - 0.03), sheer(sc) + 0.06, sc], cap = at(19.1), hs = 10.9;
    const onCap = (h) => { const f = (h - chain[1]) / (cap[1] - chain[1]); return [chain[0] * (1 - f), h, chain[2] + (cap[2] - chain[2]) * f]; };
    const root = at(hs), tip = onCap(hs + 0.02);
    bar(K, [sd * rM(hs), hs, root[2] - 0.02], [sd * 1.3, hs + 0.02, root[2] - 0.3], 0.11, 0.038, M.spar, 0.015);
    const end = [sd * 1.3, hs + 0.02, root[2] - 0.3];
    for (const h of [5.2, 18]) K.rod(end, [sd * rM(h), h, at(h)[2]], 0.005, M.steel);                                       // diamond
    for (const p of [cap, at(10.8)]) {                                       // cap and lower shrouds on rigging screws
      const d = p.map((v, i) => v - chain[i]), L = Math.hypot(...d), q = (k) => chain.map((v, i) => v + (d[i] * k) / L);
      K.rod(q(0.02), p, 0.006, M.steel); K.rod(q(0.04), q(0.32), 0.011, M.steel, { seg: 8 });
    }
    K.box(sd * (Do(sc) - 0.075), sd * (Do(sc) + 0.002), sc - 0.08, sc + 0.08, sheer(sc), sheer(sc) + 0.07, M.steel);
  }
  const tack = [0, sheer(S.beam) + 0.05, S.beam], hound = at(19.2), along = (f) => tack.map((v, i) => v + (hound[i] - v) * f), dir = hound.map((v, i) => v - tack[i]);
  K.rod(tack, hound, 0.006, M.steel);
  K.as('jibStow', () => { K.rod(along(0.05), along(0.95), 0.068, M.sail, { seg: 12 }); tube(K, [along(0.05), along(0.35), along(0.65), along(0.94)], 0.0695, M.uv, { seg: 12 }); });
  lathe(K, along(0.012), [[0, 0], [0.06, 0], [0.11, 0.02], [0.11, 0.08], [0.06, 0.1], [0.05, 0.16], [0.04, 0.2], [0, 0.2]], M.black, 14, [dir[0], dir[1], -dir[2]]);
  // self-tacking track across the coachroof ahead of the mast, on small feet, with its car
  const y = Y.roof, J = TRACK_J, tr = (t) => [t, y + 0.05, J.s - J.bow * t * t];
  tube(K, Array.from({ length: 13 }, (_, i) => tr(-J.half + (i * J.half) / 6)), 0.018, M.black, { seg: 6 });
  for (const t of [-J.half, -0.65, 0, 0.65, J.half]) K.rod([t, y, tr(t)[2]], [t, y + 0.04, tr(t)[2]], 0.026, M.black, { seg: 10 });
  const car = tr(0.4);
  K.as('car_self', () => {
    K.rbox(car[0] - 0.07, car[0] + 0.07, car[2] - 0.035, car[2] + 0.035, y + 0.045, y + 0.085, M.steel, 0.01);
    lathe(K, [car[0], y + 0.085, car[2]], [[0, 0], [0.035, 0.01], [0.04, 0.04], [0.03, 0.07], [0, 0.08]], M.black, 10);
  }, { at: [car[0], y + 0.12, car[2]] });

  // bowsprit fitting for the code 0 on the nose of the longeron, and the anchor in its roller below
  const s = 14.3, yN = sheer(S.beam) + 0.06;
  K.box(-0.06, 0.06, 14.2, 14.49, yN - 0.02, yN + 0.05, M.steel);
  ring(K, [0, yN + 0.09, 14.42], 0.035, 0.008, M.steel, [1, 0, 0], 14, 5);
  for (const sd of [-1, 1]) K.rod([0, yN, 14.38], [sd * (C - 0.02), 0.62, 13.72], 0.006, M.steel);                          // guys to the stems
  K.rod([-0.07, yN - 0.32, s - 0.1], [0.07, yN - 0.32, s - 0.1], 0.04, M.black, { seg: 10 });
  for (const sd of [-1, 1]) K.box(sd * 0.06, sd * 0.075, s - 0.32, s - 0.04, yN - 0.36, yN - 0.08, M.steel);
  K.as('anchor', () => {
    const a = yN - 0.27;
    bar(K, [0, a + 0.03, s - 0.7], [0, a - 0.05, s + 0.06], 0.04, 0.025, M.steel, 0.008);
    const tip = [0, a - 0.48, s + 0.1], c = [0, a - 0.08, s + 0.08];
    for (const f of [-0.3, 0.3]) for (const sd of [-1, 1]) K.quad([c, [sd * 0.2, a - 0.2, s + 0.18], tip, [0, a - 0.16, s]], M.steel, { face: [sd, 0, f] });
  });
}

/** The boom: height of the gooseneck and the clew, and where it ends. Copied in src/sail/specs.js. */
const BOOM = { neck: 5.78, clew: 5.92, end: 0.75 };
