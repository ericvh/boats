// Foredeck lounge, deck hatches, mast, boom and rigging. "photo N" is ...photo-exterior-N.jpg on the
// builder's page and "YACHT" the two reviews (URLs in NOTES.md).

import { lerp } from '../../kit.js';
import { Y, sheer, Do, PIT } from './lines.js';
import { filletAll, shrink, tube, lathe, plate, rounded, decal, block, hatch, soft, solid, leaning, loft } from './parts.js';
import { tableTop } from './exterior.js';

export function buildDeck(K, M) {
  foredeck(K, M);
  hatches(K, M);
  rig(K, M);
}

function foredeck(K, M) {
  const yD = sheer(11) + 0.02, f = Y.foot, w = PIT.half, C = M.cushionOut, s0 = PIT.s0, s1 = PIT.s1;
  // The lounger's outer edge runs straight from the windscreen corner out to the tip of the end cushion (the builder's deck plan).
  const ROOT = 1.95, TIP = [2.07, 12.15], edge = (s) => w + ((ROOT - w) * (s - 10.12)) / (s0 - 10.12);
  // Each end cushion is a wedge lying across an after corner of the footwell: its inboard edge runs diagonally from the row out to the
  // side deck, and the riser beneath follows it (deck plan, photos 17 and 18, design photo 13). Starboard outline; port is its mirror.
  const DIAG = [[0.78, s0], [1.05, 11.79], [1.4, 12.01]], SIDE = [1.2, s1];                // the diagonal, then the well's side on to its forward wall
  const tilt = (s) => yD + (sheer(TIP[1]) + 0.004 - yD) * Math.min(1, Math.max(0, (s - s0) / (TIP[1] - s0)));   // the wedge comes down to the deck at its tip
  const top = (s) => (s < TIP[1] ? tilt(s) - 0.004 : sheer(s));
  // platform under the pads, and the sunken footwell ahead of it
  K.box(-w, w, 9.9, s0, yD - 0.06, yD, M.gel, { walk: true });
  K.box(-w, w, s0 - 0.01, s1, f - 0.04, f, M.nonskid, { walk: true });
  K.quad([[-DIAG[0][0], f, s0], [DIAG[0][0], f, s0], [DIAG[0][0], yD, s0], [-DIAG[0][0], yD, s0]], M.gel, { face: [0, 0, -1] });
  K.quad([[-SIDE[0], f, s1], [SIDE[0], f, s1], [SIDE[0], sheer(s1), s1], [-SIDE[0], sheer(s1), s1]], M.gel, { face: [0, 0, 1] });
  for (const sd of [-1, 1]) {
    // moulded corner of the well: the diagonal riser set back a little under the cushion's edge, and the deck carried in to the well's side
    const wall = [[DIAG[0][0] + 0.035, s0], [DIAG[1][0] + 0.03, DIAG[1][1] - 0.02], DIAG[2], SIDE].map(([t, s]) => [sd * t, s]);
    K.band(wall.map(([t, s]) => [t, f, s]), wall.map(([t, s]) => [t, top(s), s]), M.gel, { face: [-sd, 0, -1] });
    K.band(wall.map(([t, s]) => [t, top(s), s]), wall.map(([, s]) => [sd * w, top(s), s]), M.gel, { walk: true, face: [0, 1, 0] });
    // skirt under the outer edge of the pads, where they lie out over the side deck
    const rim = [[w - 0.02, 10.14], [ROOT - 0.03, s0], [TIP[0] - 0.035, TIP[1] - 0.03]].map(([t, s]) => [sd * t, s]);
    K.band(rim.map(([t, s]) => [t, sheer(s) - 0.03, s]), rim.map(([t, s]) => [t, tilt(s) + 0.01, s]), M.gel, { face: [sd, 0, 0] });
    // the wedge itself
    const wedge = filletAll([DIAG[0], [ROOT, s0], TIP, DIAG[2], DIAG[1]].map(([t, s]) => [sd * t, s === s0 ? s0 + 0.005 : s]), 0.03, 2);
    loft(K, PAD.map(([d, y]) => shrink(wedge, d).map(([t, s]) => [t, tilt(s) + y, s])), C, [0, 1], { walk: true });
    // locker lids in the well floor with their hinges, a drain, and the two speakers in the diagonal riser (YACHT foredeck photo, design photo 13)
    K.box(sd * 0.47, sd * 1.05, 11.81, 12.3, f, f + 0.016, M.gel); for (const s of [11.93, 12.2]) K.box(sd * 1.04, sd * 1.075, s - 0.03, s + 0.03, f, f + 0.022, M.black);
    K.rod([sd * 1.15, f, 12.29], [sd * 1.15, f + 0.004, 12.29], 0.03, M.steel, { seg: 10 });
    const [a, b] = wall, L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-sd * u[1], sd * u[0]];   // n: out of the riser, into the well
    for (const k of [0.3, 0.7]) {
      const c = [a[0] + u[0] * L * k + n[0] * 0.004, a[1] + u[1] * L * k + n[1] * 0.004], at = (h, y) => [c[0] + u[0] * h * sd, f + y, c[1] + u[1] * h * sd];
      decal(K, M, 'grille', [at(0.07, 0.1), at(-0.07, 0.1), at(-0.07, 0.24), at(0.07, 0.24)], [n[0], 0, -n[1]]);
    }
  }
  // the lounger is one shape cut into four pads, each with its raised back (photo 11); the outer two widen forward along the deck edge
  for (let i = 0; i < 4; i++) {
    const a = -w + (i * w) / 2 + 0.005, b = a + w / 2 - 0.01, e = (s) => edge(s) - 0.005;
    const q = [[i === 0 ? -e(10.12) : a, 10.12], [i === 3 ? e(10.12) : b, 10.12], [i === 3 ? e(s0) : b, s0 - 0.005], [i === 0 ? -e(s0) : a, s0 - 0.005]], cr = filletAll(q, 0.03, 2);
    solid(K, cr, PAD.map(([d, y]) => [d, yD + y]), C, [0, 1], { walk: true });
    leaning(K, (a + b) / 2, yD + 0.28, 10.2, b - a - 0.02, 0.11, 0.56, 0.84, C);
  }
  for (const t of [-1.1, 1.1]) { K.rod([t - 0.26, yD + 0.44, 10.3], [t + 0.26, yD + 0.44, 10.3], 0.075, M.pillowTan, { seg: 12 }); }                  // tan bolsters
  // anchor-locker box with a varnished lid that doubles as a table, with cup holders
  soft(K, filletAll([[-0.34, 11.75], [0.34, 11.75], [0.34, 12.64], [-0.34, 12.64]], 0.05), f, yD + 0.06, M.gel, 0.02);
  tableTop(K, M, filletAll([[-0.38, 11.72], [0.38, 11.72], [0.38, 12.5], [0.2, 12.7], [-0.2, 12.7], [-0.38, 12.5]], 0.03), yD + 0.065, [[-0.26, 11.84], [0.26, 11.84]]);
  for (const t of [-0.2, 0.2]) K.box(t - 0.03, t + 0.03, 12.66, 12.72, yD + 0.05, yD + 0.075, M.steel);
}
/** A lounger pad in section: [inset, height above its base] from the bottom edge up to the crown. */
const PAD = [[0.02, 0], [0, 0.03], [0, 0.075], [0.014, 0.1], [0.04, 0.112]];

// ------------------------------------------------------------- deck hatches

function hatches(K, M) {
  const list = [ // traced: [t0, t1, s0, s1]
    [-3.07, -2.57, 12.28, 12.8], [-3.22, -2.9, 11.57, 11.88], [-3.28, -2.7, 10.52, 11.1], [-3.3, -2.98, 9.4, 9.73],
    [-3.5, -3.18, 7.53, 7.87], [-3.53, -3.02, 6.25, 6.77], [-3.53, -3.02, 4.3, 4.82], [-3.47, -3.15, 3.12, 3.45],
    [2.43, 2.95, 11.55, 12.1], [2.7, 3.28, 10.52, 11.1], [3.18, 3.5, 8.1, 8.43], [3.18, 3.5, 6.37, 6.7], [3.02, 3.52, 4.3, 4.8],
  ];
  for (const [t0, t1, s0, s1] of list) hatch(K, M, t0, t1, s0, s1, (s) => sheer(s) + 0.005);
}

// --------------------------------------------------------------------- rig

function rig(K, M) {
  const foot = [0, Y.roof, 9.28], head = [0, 22.35, 8.75];
  const at = (h, d = 0) => { const f = (h - foot[1]) / (head[1] - foot[1]); return [0, h, foot[2] + (head[2] - foot[2]) * f + d]; };
  const dark = M.satin(0x4a5055), wire = (a, b, r = 0.006) => K.rod(a, b, r, dark, { seg: 5 });      // the standing rigging reads as dark lines in every photograph
  // oval mast section with its sail track, collar and winch pad
  const oval = (h, k) => { const c = at(h); return Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [Math.sin(a) * 0.105 * k, h, c[2] + Math.cos(a) * 0.165 * k]; }); };
  loft(K, [oval(Y.roof, 1), oval(19, 1), oval(22.35, 0.72)], M.alu, [0, 1]);
  K.rod(at(4.1, -0.165), at(22.0, -0.14), 0.013, M.black, { seg: 5 });
  solid(K, filletAll([[-0.24, 9.02], [0.24, 9.02], [0.24, 9.54], [-0.24, 9.54]], 0.12), [[0, Y.roof], [0, Y.roof + 0.03], [0.03, Y.roof + 0.05]], M.alu, [0, 1]);
  for (const t of [-0.2, 0.2]) { block(K, M, t, Y.roof + 0.09, 9.12, 0.035); block(K, M, t, Y.roof + 0.09, 9.4, 0.035); K.rod([t * 0.6, Y.roof + 0.09, 9.2], [t * 0.5, 4.6, 9.18], 0.006, M.navyRope, { seg: 4 }); }
  for (const t of [-0.06, 0, 0.06]) K.box(t - 0.015, t + 0.015, at(4.15)[2] + 0.1, at(4.15)[2] + 0.172, 4.0, 4.22, M.black);                              // halyard exits
  // radar on its bracket, instruments and lights at the masthead (photos 5 and 10)
  const r = at(9.3, 0.3); K.box(-0.05, 0.05, r[2] - 0.2, r[2] + 0.12, 9.16, 9.2, M.white); lathe(K, 0, 9.2, r[2] + 0.08, [[0.26, 0], [0.3, 0.05], [0.3, 0.14], [0.24, 0.21], [0.1, 0.24], [0, 0.245]], M.gel, 18);
  K.box(-0.09, 0.09, at(22.35)[2] - 0.2, at(22.35)[2] + 0.2, 22.33, 22.36, M.black);
  K.rod([0.05, 22.35, 8.6], [0.05, 22.349, 8.6], 0.01, M.black); for (const [t, s, h] of [[-0.05, 8.62, -0.02]]) K.rod([t, 22.3, s], [t, 22.34 + h, s], 0.008, M.black, { seg: 5 });
  K.rod([0, 22.3, at(22.3)[2] + 0.2], [0, 22.31, 9.4], 0.008, M.black, { seg: 5 }); K.rod([0, 22.31, 9.4], [0, 22.345, 9.4], 0.03, M.black, { seg: 8 });
  for (const h of [8.2, 14.2]) { const p = at(h, 0.175); K.box(-0.04, 0.04, p[2] - 0.02, p[2] + 0.05, h, h + 0.07, M.black); }                                  // steaming and deck lights

  const neck = [0, 4.37, 9.08], clew = [0, 5.05, 1.8], up = (s) => lerp(neck[1], clew[1], (neck[2] - s) / (neck[2] - clew[2]));
  K.as('boom', () => {                               // rounded rectangular section, silver white, with reef blocks and end fitting
    const sec = (s, k) => rounded(-0.095 * k, 0.095 * k, -0.15 * k, 0.15 * k, 0.07 * k, 2).map(([x, y]) => [x, up(s) + y, s]);
    loft(K, [sec(8.96, 0.9), sec(8.5, 1), sec(2.2, 1), sec(1.82, 0.86)], M.alu, [1, 1]);
    K.box(-0.06, 0.06, 8.9, 9.1, 4.3, 4.44, M.black); K.rod([0, 4.2, 9.06], [0, 4.54, 9.06], 0.022, M.steel, { seg: 8 });
    K.box(-0.075, 0.075, 1.77, 1.83, 4.96, 5.14, M.black);
    for (const s of [2.05, 2.4, 5.2]) for (const t of [-0.045, 0.045]) block(K, M, t, up(s) - 0.19, s, 0.035);
    K.rod([0, up(7.2) - 0.16, 7.2], [0, 3.35, 9.05], 0.02, M.steel, { seg: 7 }); block(K, M, 0, up(7.2) - 0.18, 7.2, 0.04);                                 // rod vang
  });
  K.as('mainStow', () => {
    // sail in its taupe bag: a tall wedge, open along the top, held by straps (photos 5, 6 and 10)
    const st = [8.98, 8.5, 7.4, 6.2, 5.0, 3.8, 2.7, 2.15], tall = (s) => lerp(0.38, 0.86, ((s - 2.15) / 6.83) ** 1.15);
    const ring = (s) => { const y = up(s) + 0.1, h = tall(s), w = lerp(0.14, 0.2, (s - 2) / 7); return [[0.03, h], [0.075, h - 0.02], [w * 0.85, h * 0.62], [w, h * 0.3], [w * 0.8, 0.03], [0.07, -0.01]].flatMap(([x, d]) => [[x, d]]).concat([[-0.07, -0.01], [-w * 0.8, 0.03], [-w, h * 0.3], [-w * 0.85, h * 0.62], [-0.075, h - 0.02], [-0.03, h]]).map(([x, d]) => [x, y + d, s]); };
    loft(K, st.map(ring), M.canvas, [1, 1]);
    const crest = st.map((s) => [0, up(s) + 0.1 + tall(s) - 0.005, s]); K.pipe(crest, 0.02, M.sail, { seg: 5 });                                              // the sail just showing in the opening, and the zip
    for (const s of [7.9, 6.7, 5.5, 4.3, 3.1]) { const R = ring(s).map(([x, y, q]) => [x * 1.02, y, q]); K.pipe([...R.slice(1, 6)], 0.008, M.black, { seg: 4 }); K.pipe([...R.slice(6, 11)], 0.008, M.black, { seg: 4 }); }
  });
  for (const sd of [-1, 1]) {
    const chain = [sd * 3.955, sheer(7.1) + 0.02, 7.1];
    // round-ended chainplate lapping the edge of the hull, with two turnbuckles (photo 7)
    plate(K, [sd * 3.958, sheer(7.1) - 0.24, 7.015], [0, 0, 1], [0, 1, 0], rounded(0, 0.17, 0, 0.36, 0.075), sd * -0.012, M.steel);
    for (const [s, to] of [[7.05, at(20.3)], [7.15, at(9.8)]]) {
      const a = [sd * 3.952, sheer(7.1) + 0.09, s], L = Math.hypot(to[0] - a[0], to[1] - a[1], to[2] - a[2]), p = (d) => a.map((v, i) => v + ((to[i] - v) * d) / L);
      if (to[1] < 10) wire(a, to, 0.0065); else { const tip = [sd * 1.2, 9.85, at(9.8)[2] - 0.7], tip2 = [sd * 1.1, 15.25, at(15.2)[2] - 0.62]; wire(a, tip); wire(tip, tip2); wire(tip2, to); wire(tip, at(15.0), 0.005); }
      const q = (d) => (to[1] < 10 ? p(d) : a.map((v, i) => v + (([sd * 1.2, 9.85, at(9.8)[2] - 0.7][i] - v) * d) / Math.hypot(sd * 1.2 - a[0], 9.85 - a[1], at(9.8)[2] - 0.7 - a[2])));
      K.rod(q(0.04), q(0.36), 0.013, M.steel, { seg: 7 }); K.rod(q(0.0), q(0.06), 0.016, M.steel, { seg: 7 });
    }
    for (const [h, w, d] of [[9.8, 1.2, 0.7], [15.2, 1.1, 0.62]]) K.rod(at(h), [sd * w, h + 0.05, at(h)[2] - d], 0.034, M.alu, { seg: 8, r2: 0.024 });      // swept spreaders
    K.as('mainStow', () => {                       // lazy jacks: one line from the mast splitting to three points on the bag
      const j = [sd * 0.3, 7.4, 5.9]; K.rod(at(12.6), j, 0.004, M.navyRope, { seg: 4 });
      for (const s of [7.4, 5.0, 2.9]) K.rod(j, [sd * 0.17, up(s) + 0.35, s], 0.004, M.navyRope, { seg: 4 });
    });
    // genoa track and car on the coachroof, sheet to the winches
    K.box(sd * 1.72, sd * 1.755, 7.0, 8.5, Y.roof, Y.roof + 0.016, M.black); K.as(sd < 0 ? 'car_p' : 'car_s', () => { K.rbox(sd * 1.69, sd * 1.785, 7.5, 7.66, Y.roof + 0.016, Y.roof + 0.06, M.black, 0.01); block(K, M, sd * 1.74, Y.roof + 0.1, 7.58, 0.04); });
  }
  const tack = [0, sheer(14.07) + 0.42, 14.2], hound = at(20.5);
  const along = (f) => tack.map((v, i) => v + (hound[i] - v) * f);
  wire(tack, hound);
  K.as('jibStow', () => {                          // genoa rolled on the forestay, its taupe strip showing as a spiral
    K.rod(along(0.04), along(0.5), 0.085, M.sail, { seg: 12, r2: 0.07 }); K.rod(along(0.5), along(0.94), 0.07, M.sail, { seg: 12, r2: 0.035 });
    const ax = along(1).map((v, i) => v - tack[i]), L = Math.hypot(...ax), u = ax.map((v) => v / L), e = [1, 0, 0], g = [0, -u[2], u[1]], N = 96;
    K.pipe(Array.from({ length: N + 1 }, (_, i) => { const f = i / N, c = along(lerp(0.045, 0.9, f)), a = f * 12 * Math.PI * 2, R = lerp(0.084, 0.04, f); return c.map((v, k) => v + (e[k] * Math.cos(a) + g[k] * Math.sin(a)) * R); }), 0.016, M.canvas, { seg: 4 });
  });
  K.rod(along(0.004), along(0.008), 0.1, M.black, { seg: 14 }); K.rod(along(0.008), along(0.017), 0.07, M.navyRope, { seg: 12 }); K.rod(along(0.017), along(0.021), 0.1, M.black, { seg: 14 }); K.rod(along(0.021), along(0.026), 0.045, M.alu, { seg: 10 }); K.rod(along(0.026), along(0.04), 0.06, M.alu, { seg: 12 });   // furler drum
  K.pipe([along(0.02), [0.5, sheer(13) + 0.1, 13.5], [2.55, sheer(12.8) + 0.1, 12.9], [3.3, sheer(10) + 0.05, 10]], 0.006, M.navyRope, { seg: 4 });
  K.as('mainStow', () => {                         // mainsheet: four parts between the boom blocks and the car
    for (const [t, s] of [[-0.045, 2.05], [0.045, 2.05], [-0.045, 2.4], [0.045, 2.4]]) K.rod([t, up(s) - 0.2, s], [t * 1.2, Y.top + 0.18, 1.79], 0.0065, M.navyRope, { seg: 5 });
  });
  K.as('car_main', () => { for (const t of [-0.05, 0.05]) block(K, M, t, Y.top + 0.19, 1.79, 0.035); });
  // anchor on its roller under the beam, with its chain and bridle (YACHT bow photo)
  const yB = sheer(14.07) - 0.07;
  K.rod([0, yB - 0.13, 14.12], [0, yB - 0.2, 13.2], 0.012, M.steel, { seg: 6 });
  const zinc = M.satin(0x8d9397);
  K.as('anchor', () => {                        // apart, so the simulator can let it go
    plate(K, [-0.015, yB - 0.1, 14.3], [0, 0, -1], [0, 1, 0], [[-0.06, -0.14], [0.62, -0.1], [0.62, -0.05], [0.02, -0.02], [-0.08, -0.06]], -0.03, zinc);
  plate(K, [0, yB - 0.21, 14.3], [0.16, -0.1, -0.26], [0, -0.06, 0.1], [[0, -0.02], [0.3, 0], [0.02, 0.12]], 0.012, zinc); plate(K, [0, yB - 0.21, 14.3], [-0.16, -0.1, -0.26], [0, -0.06, 0.1], [[0, -0.02], [0.3, 0], [0.02, 0.12]], 0.012, zinc);
  });
  K.rbox(-0.08, 0.08, 14.12, 14.24, yB - 0.12, yB - 0.02, M.black, 0.02);
}
