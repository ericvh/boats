// Hull skin, rub rail, toe rail, transom, skeg, swing keel, rudder.

import { Do, sheer, hb, keelLine } from './lines.js';
import { range, uniq, V, plate, mix } from './util.js';

export function buildHull(K, M, C) {
  const st = uniq([...range(0, 6.6, 0.2), ...range(6.6, 7.6, 0.08), 6.82, 6.92]);
  const G = [0, 0.012, 0.045, 0.11, 0.22, 0.38, 0.58, 0.8, 1];   // dense near the keel, where the bottom is flattest
  const half = (s) => {
    const k = keelLine(s), h = sheer(s), b = Math.min(k, 0.02);
    const ys = [...G.map((g) => mix(b, 0.02, g)), 0.045, 0.078, 0.12, 0.22, 0.34, 0.58, h - 0.235, h - 0.205, h - 0.09, h - 0.02];
    return ys.map((y) => { const yy = Math.max(k, y); return [hb(s, yy), yy]; });
  };
  const nH = half(1).length;
  const P = st.map((s) => {
    const H = half(s);
    return [...H.slice().reverse().map(([t, y]) => V(-t, y, s)), ...H.slice(1).map(([t, y]) => V(t, y, s))];
  });
  const last = half(7.6);                                        // close the stem
  P.push([...last.slice().reverse(), ...last.slice(1)].map(([, y]) => V(0, y, 7.618)));
  // column index counted from the keel outwards
  const ring = (j) => (j >= nH - 1 ? j - (nH - 1) : nH - 2 - j);
  const iBoot = G.length - 1, iStripe = G.length + 6;
  const o = { flip: false };
  K.grid(P, M.antifoul, { ...o, only: (i, j) => ring(j) < iBoot });
  K.grid(P, C.boot, { ...o, only: (i, j) => ring(j) >= iBoot && ring(j) < iBoot + 3 });
  K.grid(P, C.navy, { ...o, only: (i, j) => ring(j) === iStripe });
  K.grid(P, M.gel, { ...o, only: (i, j) => ring(j) >= iBoot + 3 && ring(j) !== iStripe });

  // rub rail over the hull-deck joint, and the moulded toe rail above it
  const rs = uniq([...range(0, 7.2, 0.2), ...range(7.2, 7.6, 0.08)]);
  for (const sd of [-1, 1]) {
    const line = (f, dy) => rs.map((s) => [sd * Math.max(0.004, f(s)), sheer(s) + dy, s]);
    const inner = (s) => hb(s, sheer(s) - 0.09) - 0.004, out = (d) => (s) => Do(s) - d;
    K.band(line(inner, -0.115), line(out(0), -0.115), M.black, { face: [0, -1, 0] });
    K.band(line(out(0), -0.115), line(out(0), -0.07), M.black, { face: [sd, 0, 0] });
    K.band(line(out(0), -0.07), line(out(0.01), -0.062), M.black, { face: [0, 1, 0] });
    K.band(line(out(0.01), -0.064), line(out(0.016), 0.028), M.gel, { face: [sd, 0, 0] });
    K.band(line(out(0.016), 0.028), line(out(0.05), 0.028), M.gel, { face: [0, 1, 0] });
    K.band(line(out(0.05), 0.028), line(out(0.056), -0.002), M.gel, { face: [-sd, 0, 0] });
  }

  K.box(-0.034, 0.034, 7.585, 7.632, sheer(7.6) - 0.115, sheer(7.6) - 0.066, M.black);

  // transom, cut down amidships for the tiller
  const ys = [0.03, 0.04, 0.06, 0.1, 0.18, 0.3, 0.45, 0.65, 0.85, 1.003];
  const R = ys.map((y) => [hb(0, y) + 0.001, y]);
  K.sheet(0, [...R, [0.17, 1.003], [0.16, 0.9], [-0.16, 0.9], [-0.17, 1.003], ...R.slice().reverse().map(([t, y]) => [-t, y])], M.gel2);

  // skeg aft, stub and swing keel (shown lowered)
  plate(K, [[0, -0.085], [1.1, -0.185], [1.1, -0.16], [0.5, -0.06], [0.2, 0.02], [0, 0.05]], -0.03, 0.03, M.antifoul);
  K.as('keel', () => plate(K, [[3.47, -0.28], [2.53, -1.52], [3.28, -1.52], [3.42, -1.44], [4.06, -0.62], [4.18, -0.45], [4.23, -0.27]], -0.045, 0.045, M.antifoul), { root: -0.28 });

  // transom-hung rudder, pintles, tiller
  const blade = [[-0.05, 0.96], [-0.05, 0.02], [-0.373, 0.02], [-0.237, 0.93], [-0.215, 0.965]];
  K.as('rudder', () => {
    plate(K, blade, -0.024, 0.024, M.gel);
    plate(K, [[-0.05, 0.02], [-0.05, -0.75], [-0.455, -0.75], [-0.47, -0.72], [-0.373, 0.02]], -0.024, 0.024, M.antifoul);
    for (const y of [0.2, 0.75]) K.box(-0.034, 0.034, -0.14, 0.0, y - 0.018, y + 0.018, M.steel);
    K.box(-0.034, 0.034, -0.2, 0.02, 0.955, 1.0, M.steel);
    const til = [[-0.2, 0.978], [0.1, 1.0], [0.45, 1.06], [0.8, 1.1], [1.15, 1.105]];
    for (let i = 0; i < til.length - 1; i++) {
      const r = (k) => mix(0.026, 0.017, k / 4);
      K.rod([0, til[i][1], til[i][0]], [0, til[i + 1][1], til[i + 1][0]], r(i), C.trim, { r2: r(i + 1), seg: 10 });
    }
  }, { at: [0, 0.5, -0.04] });
}
