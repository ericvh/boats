// Inside helm at the forward bulkhead, the leaning seat behind it, and the navigation desk over the port stairs.
// Drawn from the close-up photographs of the example boat (NOTES.md). The displays are plain panels that the sailing
// simulator lights up; the keypads, radios and breakers are pictures from atlas.js without any maker's marks.

import { lerp } from '../../kit.js';
import { range, roundPoly, shell, slab, trace, frame, plate, stick, pane, turned, dial, hoop, tube, strut, sidePlate, rect, ball } from './util.js';
import { Y, ceilY } from './lines.js';
import { handle } from './gear.js';

const y = Y.sole, TOP = y + 0.92;

/** Downlight with a steel ring. */
export function downlight(K, M, t, s, h = ceilY(t, s)) {
  turned(K, [t, h + 0.002, s], [0, -1, 0], [[0.047, 0], [0.046, 0.006], [0.034, 0.008], [0.033, 0.004]], M.steel, 12);
  K.rod([t, h - 0.003, s], [t, h + 0.002, s], 0.034, M.lamp, { seg: 10 });
}

export function helm(K, M) {
  // console: a walnut shell, rounded under and at its corners, holding a gloss black surround faced in carbon
  const P = [[7.85, 1.7], [7.85, 1.98], [7.85, 1.98], [7.79, 2.035], [7.735, 2.03], [7.735, 2.03], [7.47, 1.665], [7.47, 1.665], [7.262, 1.625], [7.262, 1.625], [7.25, 1.6], [7.252, 1.53], [7.275, 1.49], [7.32, 1.47], [7.6, 1.47], [7.72, 1.5], [7.81, 1.58], [7.85, 1.7]];
  const prof = (off) => P.map(([s, h]) => [s < 7.4 ? s + off : s, h]), st = [[-0.455, 0.085], [-0.447, 0.045], [-0.425, 0.018], [-0.38, 0], [0.38, 0], [0.425, 0.018], [0.447, 0.045], [0.455, 0.085]];
  shell(K, st.map(([t, off]) => prof(off).map(([s, h]) => [t, h, s])), [0, 1, 0], () => M.wal2, { out: true });
  for (const sd of [-1, 1]) { const o = prof(0.085).filter(([s, h], i, a) => !i || s !== a[i - 1][0] || h !== a[i - 1][1]).slice(1); sidePlate(K, o, [], sd > 0 ? 0.4545 : -0.4555, sd > 0 ? 0.4555 : -0.4545, M.wal2); }
  const F = frame([0, 1.8475, 7.6025], [0, 0.265, -0.365]);
  plate(K, F, -0.445, 0.445, -0.218, 0.226, -0.01, 0.016, M.band, { r: 0.04, n: 4, bevel: 0.005 });
  plate(K, F, -0.43, 0.43, -0.206, 0.213, 0.01, 0.019, M.carbon, { r: 0.034, n: 4 });
  for (const [a, b, kind] of [[-0.41, -0.008, 'chart'], [0.008, 0.41, 'wind']]) {
    plate(K, F, a, b, -0.1, 0.185, 0.015, 0.026, M.darkGlass, { r: 0.012 });
    pane(K, M.screen, F, a + 0.022, b - 0.022, -0.075, 0.165, 0.0275, { screen: kind });
    turned(K, F(b - 0.03, -0.088, 0.026), F.dir, [[0.006, 0], [0.004, 0.003], [0, 0.003]], M.steel, 8);
  }
  for (const x of [-0.41, 0.41]) trace(K, [F(x, -0.15, 0.019), F(x * 0.9, -0.15, 0.019)], 0.004, M.ink.grey, F.dir);
  // lower shelf: switch pads, pilot, compass, knob, engine controls
  const G = frame([0, 1.645, 7.366], [0, 0.208, -0.04]);
  plate(K, G, -0.43, 0.43, -0.088, 0.1, -0.005, 0.006, M.carbon, { r: 0.03, n: 3 });
  const pad = (x0, x1, y0, y1, h, pic) => { plate(K, G, x0, x1, y0, y1, 0.004, h, M.black, { r: 0.008 }); if (pic) stick(K, pic, G, x0 + 0.006, x1 - 0.006, y0 + 0.006, y1 - 0.006, h + 0.0012); };
  pad(-0.4, -0.19, -0.07, 0.07, 0.014, M.pic.keypad); pad(-0.17, -0.07, -0.05, 0.06, 0.03, M.pic.pilot);
  turned(K, G(0.015, 0, 0.005), G.dir, [[0.068, 0], [0.068, 0.012], [0.055, 0.02], [0.054, 0.036], [0.05, 0.042]], M.black, 18); dial(K, M.pic.compass, G(0.015, 0, 0.04), G.dir, G.up, 0.05, 16);
  K.screen('compass', rect(-0.029, 0.059, -0.044, 0.044).map(([x, y]) => G(x, y, 0.04)), G.n);      // the simulator's turning card, over the painted one
  turned(K, G(0.015, 0, 0.042), G.dir, [[0.049, 0], [0.04, 0.022], [0.022, 0.034], [0, 0.038]], M.glass, 14);
  pad(0.105, 0.215, -0.065, 0.065, 0.022); stick(K, M.pic.meter, G, 0.112, 0.208, 0.008, 0.058, 0.0232); turned(K, G(0.16, -0.03, 0.022), G.dir, [[0.022, 0], [0.022, 0.016], [0.018, 0.019], [0, 0.019]], M.black, 12);
  pad(0.235, 0.265, -0.05, 0.05, 0.016); for (const h of [-0.03, 0, 0.03]) turned(K, G(0.25, h, 0.016), G.dir, [[0.007, 0], [0.005, 0.004], [0, 0.004]], M.steel, 8);
  plate(K, G, 0.3, 0.4, -0.075, 0.075, 0.004, 0.035, M.steel, { r: 0.02, n: 3, bevel: 0.008 });
  for (const x of [0.325, 0.375]) { turned(K, G(x - 0.014, 0, 0.045), [1, 0, 0], [[0, 0], [0.03, 0], [0.03, 0.028], [0, 0.028]], M.steel, 12); strut(K, G(x, 0.005, 0.05), G(x, 0.035, 0.145), [0.008, 0.012], [0.008, 0.01], M.steel, { n: 8 }); K.rbox(x - 0.02, x + 0.02, 7.375, 7.425, 1.782, 1.812, M.steel, 0.012); }

  // white pedestal, flaring at its foot, with its hatch and a blower grille; black trays either side
  const sec = [[1.475, 7.5, 0.165], [1.3, 7.535, 0.16], [1.15, 7.52, 0.168], [1.02, 7.455, 0.182], [y, 7.385, 0.195]];
  shell(K, sec.map(([h, a, w]) => { const q = roundPoly([[-w, a], [w, a], [w, 7.83], [-w, 7.83]], [0.06, 0.06, 0, 0], 3); return [...q, q[0]].map(([t, s]) => [t, h, s]); }), [0, 0, 1], () => M.counter, { out: true });
  trace(K, [[-0.11, 1.02, 7.455], [-0.11, 1.15, 7.52], [-0.11, 1.28, 7.534], [0.11, 1.28, 7.534], [0.11, 1.15, 7.52], [0.11, 1.02, 7.455]], 0.004, M.ink.seam, [0, 0.15, -1], { closed: true, lift: 0.004 });
  stick(K, M.pic.usb, frame([0.05, 1.4, 7.511], [0, 0.18, -1]), -0.03, 0.03, -0.02, 0.02, 0.004); stick(K, M.pic.label, frame([-0.08, 1.345, 7.524], [0, 0.18, -1]), -0.014, 0.014, -0.018, 0.018, 0.005);
  for (const sd of [-1, 1]) {
    const q = [[sd * 0.15, 7.52], [sd * 0.44, 7.52], [sd * 0.44, 7.845], [sd * 0.15, 7.845]], o = roundPoly(q, [0, 0.07, 0, 0], 4);
    K.prism(o, 1.19, 1.202, M.band); K.band(o.map(([t, s]) => [t, 1.19, s]), o.map(([t, s]) => [t, 1.255, s]), M.black2); tube(K, o.slice(0, -1).map(([t, s]) => [t, 1.256, s]), 0.007, M.band, { n: 10, seg: 5 });
    // moulded grab handles on the posts beside the windscreen
    const a = [sd * 0.435, 2.16, 7.82], b = [sd * 0.435, 2.46, 7.82]; handle(K, M, a, b, [0, 0, -0.075], 0.019, M.black, { k: 0.14 }); K.rbox(sd * 0.435 - 0.03, sd * 0.435 + 0.03, 7.8, 7.822, 2.11, 2.51, M.black, 0.01);
    // ball loudspeakers under the deckhead
    const c = [sd * 1.0, ceilY(1.0, 7.75) - 0.085, 7.75]; ball(K, c, 0.066, M.gel, 2); K.rod([c[0], c[1] + 0.05, c[2]], [c[0], c[1] + 0.09, c[2]], 0.03, M.gel, { seg: 8 });
  }
  wheel(K, M); overhead(K, M); seat(K, M);
}

/** Thin carbon wheel; each of its three spokes forks before it meets the rim. */
function wheel(K, M) {
  const c = [0, 1.44, 7.16], R = 0.43, TILT = 0.12, p = (a, r) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2] + r * Math.sin(a) * TILT], ax = [0, TILT, -1];
  K.as('wheel', () => {
    hoop(K, c, ax, R, 0.0145, M.carbon, { n: 44, seg: 7 });
    for (const a of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) {
      strut(K, p(a, 0.03), p(a, R * 0.62), [0.015, 0.008], [0.011, 0.007], M.carbon, { n: 8, up: [0, 0, 1] });
      for (const e of [-0.2, 0.2]) tube(K, [p(a, R * 0.6), p(a + e * 0.35, R * 0.78), p(a + e, R)], 0.0085, M.carbon, { n: 4, seg: 6 });
    }
    turned(K, c, ax, [[0.04, -0.02], [0.044, 0], [0.04, 0.02], [0.026, 0.026], [0, 0.027]], M.steel, 14); turned(K, c.map((v, i) => v + ax[i] * 0.027), ax, [[0.016, 0], [0.014, 0.006], [0, 0.007]], M.black, 10);
  }, { at: c, r: R, tilt: -0.12 });
  K.rod([0, 1.442, 7.18], [0, 1.45, 7.52], 0.034, M.black, { seg: 12 }); turned(K, [0, 1.45, 7.53], [0, 0, -1], [[0.07, 0], [0.066, 0.02], [0.036, 0.03]], M.black, 14);
}

/** Angled pod over the windscreen: three displays between two radios. */
function overhead(K, M) {
  const F = frame([0, 2.725, 7.69], [0, -0.32, -1]);
  plate(K, F, -0.5, 0.5, -0.1, 0.11, -0.16, 0, M.black, { r: 0.025, n: 3, k: 0.93, bevel: 0.008 });
  for (const [x, w, h] of [[-0.245, 0.062, 0.05], [0, 0.1, 0.066], [0.245, 0.062, 0.05]]) {
    plate(K, F, x - w - 0.012, x + w + 0.012, -h - 0.014, h + 0.012, -0.002, 0.008, M.band, { r: 0.008 });
    pane(K, M.screen, F, x - w, x + w, -h, h, 0.0095, { screen: 'num' });
  }
  for (const x of [-0.405, 0.405]) { plate(K, F, x - 0.045, x + 0.045, -0.08, 0.085, -0.002, 0.012, M.black, { r: 0.01 }); stick(K, M.pic.vhf, F, x - 0.038, x + 0.038, -0.072, 0.077, 0.0132); turned(K, F(x + 0.02, 0.066, 0.012), F.dir, [[0.009, 0], [0.008, 0.01], [0, 0.01]], M.black, 8); }
}

/** Leaning seat for two in front of a worktop, with white doors facing the galley. */
function seat(K, M) {
  K.box(-0.2, 0.74, 6.285, 6.58, y, TOP - 0.045, M.counter);
  const A = frame([0.27, 0, 6.285], [0, 0, -1]);
  for (const sd of [-1, 1]) plate(K, A, sd > 0 ? 0.004 : -0.464, sd > 0 ? 0.464 : -0.004, y + 0.06, TOP - 0.06, 0, 0.018, M.counter, { r: 0.004, n: 1, bevel: 0.002 });
  K.box(-0.2, 0.74, 6.283, 6.29, y, y + 0.06, M.black); K.box(-0.2, 0.74, 6.275, 6.29, TOP - 0.062, TOP - 0.044, M.black);
  for (const [a, b] of [[-0.24, -0.2], [0.74, 0.78]]) K.prism([[a, 6.27], [b, 6.25], [b, 6.6], [a, 6.6]], y, TOP - 0.045, M.wal);
  const q = roundPoly([[-0.28, 6.19], [0.82, 6.19], [0.82, 6.62], [-0.28, 6.62]], 0.08, 4);
  K.prism(q, TOP - 0.04, TOP - 0.004, M.stone); K.prism(roundPoly([[-0.275, 6.195], [0.815, 6.195], [0.815, 6.615], [-0.275, 6.615]], 0.078, 4), TOP - 0.006, TOP, M.stone);
  for (const [y0, y1, s0, s1] of [[y + 0.14, y + 0.6, 6.585, 6.715], [y + 0.63, TOP + 0.13, 6.6, 6.74]]) {
    K.rbox(-0.2, 0.74, s0, s1, y0, y1, M.hide, 0.045);
    for (const h of [y0 + 0.045, y1 - 0.045]) K.rod([-0.16, h, s1 - 0.012], [0.7, h, s1 - 0.012], 0.0035, M.cloth.stitch, { seg: 4, open: true });
  }
  K.box(-0.19, 0.73, 6.58, 6.6, y + 0.02, TOP, M.black);
}

/** Navigation desk over the port stairs: drawers, louvred vent, a black top, and the breaker and instrument panels. */
export function navDesk(K, M, s0, shelf) {
  const d = y + 0.74, hi = 1.94, gap = (t0, t1, yy) => K.quad([[t0, yy, s0 - 0.003], [t1, yy, s0 - 0.003], [t1, yy + 0.02, s0 - 0.003], [t0, yy + 0.02, s0 - 0.003]], M.black, { face: [0, 0, 1] });
  K.quad([[-2.52, 1.0, s0], [-1.1, 1.0, s0], [-1.1, d, s0], [-2.52, d, s0]], M.wal, { face: [0, 0, 1] });
  K.quad([[-1.84, y, s0], [-1.1, y, s0], [-1.1, 1.0, s0], [-1.84, 1.0, s0]], M.wal, { face: [0, 0, 1] });
  const A = frame([0, 0, s0], [0, 0, -1]);
  gap(-2.1, -1.14, y + 0.36); gap(-2.1, -1.14, y + 0.555); gap(-2.1, -1.14, y + 0.675); trace(K, [[-1.62, y + 0.38, s0], [-1.62, y + 0.555, s0]], 0.005, M.black, [0, 0, -1]);
  plate(K, A, -1.78, -1.16, y + 0.07, y + 0.31, 0, 0.006, M.wal, { r: 0.004, n: 1 }); stick(K, M.pic.louvre, A, -1.76, -1.18, y + 0.09, y + 0.29, 0.0075);
  K.prism([[-2.52, s0 - 0.018], [-1.1, s0 - 0.018], [-1.22, 8.76], [-2.5, 8.76]], d - 0.04, d, M.wal); K.rod([-2.5, d - 0.02, s0 - 0.017], [-1.1, d - 0.02, s0 - 0.017], 0.0195, M.wal, { seg: 8 });
  K.prism(roundPoly([[-2.15, s0 + 0.03], [-1.26, s0 + 0.03], [-1.28, 8.6], [-2.15, 8.6]], 0.02, 2), d, d + 0.006, M.stone);
  K.quad([[-1.1, y, s0], [-1.1, d, s0], [-1.08, d, 7.98], [-1.08, y, 7.98]], M.wal2);
  // raised back: sloping instrument panel, then the shelf under the windscreen
  K.quad([[-2.17, d, 8.62], [-1.22, d, 8.62], [-1.22, hi, 8.76], [-2.17, hi, 8.76]], M.black, { face: [0, 0.5, 1] });
  const F = frame([-1.7, (d + hi) / 2, 8.69], [0, 0.14, -0.25]), h = Math.hypot(hi - d, 0.14) / 2;
  plate(K, F, -0.45, 0.45, -h + 0.012, h - 0.008, -0.004, 0.006, M.carbon, { r: 0.015 });
  for (const [a, b, kind] of [[-0.425, -0.2, 'num'], [-0.155, 0.065, 'wind'], [0.105, 0.425, 'chart']]) {
    plate(K, F, a - 0.012, b + 0.012, -0.098, 0.108, 0.004, 0.014, M.darkGlass, { r: 0.01 }); pane(K, M.screen, F, a, b, -0.085, 0.098, 0.0155, { screen: kind });
  }
  // breaker panel on the wing beside it, sockets on the other
  const W = frame([-2.17, (d + hi) / 2, 8.36], [1, 0, 0]);
  K.quad([[-2.17, d, 8.62], [-2.17, hi, 8.76], [-2.17, hi, s0], [-2.17, d, s0]], M.wal, { face: [1, 0, 0] });
  plate(K, W, -0.26, 0.21, -0.105, 0.105, 0, 0.012, M.steel, { r: 0.008 }); stick(K, M.pic.breakers, W, -0.25, -0.03, -0.095, 0.095, 0.0135); stick(K, M.pic.breakers, W, -0.02, 0.2, -0.095, 0.095, 0.0135);
  K.quad([[-2.52, d, s0], [-2.17, d, s0], [-2.17, hi, s0], [-2.52, hi, s0]], M.wal, { face: [0, 0, 1] });
  shelf(K, M, -1, [[2.17, s0], [2.17, 8.76], [1.21, 8.76]], hi);
  K.quad([[-1.09, d, 8.0], [-1.22, d, 8.76], [-1.22, hi, 8.76], [-1.09, hi, 8.0]], M.wal, { face: [-1, 0, 0] });
  const V = frame([-1.142, d + 0.12, 8.3], [-1, 0, -0.17]); stick(K, M.pic.vhf, V, -0.05, 0.05, -0.09, 0.09, 0.006); stick(K, M.pic.usb, V, 0.09, 0.14, -0.025, 0.025, 0.006);
  // pencil, notebook and a mug: the desk is in use
  K.rbox(-1.95, -1.76, 8.22, 8.48, d + 0.006, d + 0.022, M.ink.smoke, 0.004); K.rod([-1.7, d + 0.011, 8.25], [-1.66, d + 0.011, 8.42], 0.004, M.ink.amber, { seg: 6 });
}
