// Hull skin, bulwark, transom with the tender garage and the swim platform, hull windows, keel and
// bulb, rudder, bowsprit.

import { Kit } from '../../kit.js';
import { range, uniq, mix } from './shape.js';
import { V, plate, leaning, sheet, blob, spar, turned } from './util.js';
import { tube, slab, rr, lathe } from '../cruisingcat51/fittings.js';

export function buildHull(K, M, C, L) {
  const H = L.hull;
  const MG = 0.035;   // the dark surround that makes the hull ports read as long slots
  const winYs = uniq(L.hullWin.flatMap((w) => [w[2] - MG, w[2], w[3], w[3] + MG]));
  const st = uniq([...range(0, H - 0.7, 0.25), ...range(H - 0.7, H - 0.015, 0.07), ...L.hullWin.flatMap((w) => [w[0] - MG * 1.6, w[0], w[1], w[1] + MG * 1.6])]);
  const G = [0, 0.015, 0.05, 0.12, 0.24, 0.42, 0.65, 1];   // keel to the boot top: dense near the keel
  const rowsAt = (s) => {
    const k = L.keel(s), h = L.sheer(s), b = Math.min(k, 0.0);
    const ys = [...G.map((g) => mix(b, 0.06, g)), 0.12, 0.25, 0.45, 0.65, 0.8, ...winYs, h - 0.2, h - 0.13, h - 0.07, h];
    return ys.map((y) => { const yy = Math.max(k, Math.min(h, y)); return [L.hb(s, yy), yy]; });
  };
  const P = st.map((s) => { const R = rowsAt(s); return [...R.slice().reverse().map(([t, y]) => V(-t, y, s)), ...R.slice(1).map(([t, y]) => V(t, y, s))]; });
  const last = rowsAt(H - 0.015);
  P.push([...last.slice().reverse(), ...last.slice(1)].map(([, y]) => V(0, y, H)));
  // finish of each cell, from where it is: antifoul, boot top, white, the dark band under the sheer, windows
  const finish = (i, j) => {
    const q = [P[i][j], P[i][j + 1], P[i + 1][j], P[i + 1][j + 1]], y = q.reduce((a, v) => a + v.y, 0) / 4, s = -q.reduce((a, v) => a + v.z, 0) / 4, h = L.sheer(s);
    if (y < 0.06) return M.antifoul;
    if (y < 0.12 || (y > h - 0.13 && y < h - 0.07)) return C.stripe;
    if (L.hullWin.some(([s0, s1, y0, y1]) => s > s0 && s < s1 && y > y0 && y < y1)) return M.hullGlass;
    if (L.hullWin.some(([s0, s1, y0, y1]) => s > s0 - MG * 1.6 && s < s1 + MG * 1.6 && y > y0 - MG && y < y1 + MG)) return C.stripe;
    return M.gel;
  };
  for (const mat of [M.antifoul, C.stripe, M.gel, M.hullGlass]) K.grid(P, mat, { flip: false, only: (i, j) => finish(i, j) === mat });

  // bulwark along the deck edge (CRUISING WORLD: "a large bulwark"), gelcoat with an aluminium capping
  const rs = uniq([...range(0.02, H - 0.5, 0.3), ...range(H - 0.5, H - 0.03, 0.08)]), BW = 0.1;
  for (const sd of [-1, 1]) {
    const e = (s, d) => sd * Math.max(0.01, L.Do(s) - 0.02 - d), up = (s) => L.sheer(s) + BW * Math.min(1, (H - 0.03 - s) / 0.6);
    const o = rs.map((s) => [e(s, 0), L.sheer(s), s]), oT = rs.map((s) => [e(s, 0), up(s), s]);
    const iT = rs.map((s) => [e(s, 0.035), up(s), s]), i0 = rs.map((s) => [e(s, 0.035), L.deckY(s, L.Do(s) - 0.055), s]);
    K.band(o, oT, M.gel, { face: [sd, 0, 0] });
    K.band(iT, i0, M.gel, { face: [-sd, 0, 0] });
    K.band(oT.map(([t, y, s]) => [t + sd * 0.004, y, s]), oT.map(([t, y, s]) => [t + sd * 0.004, y + 0.012, s]), M.alu, { face: [sd, 0, 0] });
    K.band(oT.map(([t, y, s]) => [t + sd * 0.004, y + 0.012, s]), iT.map(([t, y, s]) => [t - sd * 0.004, y + 0.012, s]), M.alu, { face: [0, 1, 0] });
    K.band(iT.map(([t, y, s]) => [t - sd * 0.004, y + 0.012, s]), iT.map(([t, y, s]) => [t - sd * 0.004, y, s]), M.alu, { face: [-sd, 0, 0] });
  }

  // transom: the hull section, cut down across the cockpit to the cockpit sole, with the tender garage's door below
  const R = range(L.keel(0) + 0.001, L.sheer(0), 0.06).map((y) => [L.hb(0, y) + 0.002, y]);
  const W = L.WCP, gw = 0.95, gy0 = 0.44, gy1 = L.CP - 0.05;
  sheet(K, 0, [...R, [W, L.sheer(0)], [W, L.CP], [-W, L.CP], [-W, L.sheer(0)], ...R.slice().reverse().map(([t, y]) => [-t, y])], M.gel, -1, { holes: [[[-gw, gy0], [gw, gy0], [gw, gy1], [-gw, gy1]]] });
  // In the walkthrough the platform is lowered on its rams and the garage is open; under sail (Kit.split) it is folded up, closing the garage.
  if (Kit.split) {
    K.quad([[-gw - 0.05, gy0 - 0.02, -0.012], [gw + 0.05, gy0 - 0.02, -0.012], [gw + 0.05, L.CP - 0.02, -0.012], [-gw - 0.05, L.CP - 0.02, -0.012]], M.teak, { face: [0, 0, 1] });
    K.box(-gw, gw, -0.03, 0.0, gy0 - 0.06, gy0 - 0.02, M.steel);
  } else platform(K, M, C, L, gw, gy0, gy1);
  // fin keel with a bulb (deep keel)
  const kc = L.keelFin;
  plate(K, [[kc.root[0], L.keel(kc.root[0]) + 0.1], [kc.root[1], L.keel(kc.root[1]) + 0.1], [kc.tip[1], kc.y], [kc.tip[0], kc.y]], -0.075, 0.075, M.antifoul);
  blob(K, [0, kc.y - kc.bulb[1] * 0.4, (kc.tip[0] + kc.tip[1]) / 2], [kc.bulb[0], kc.bulb[1], kc.bulb[2]], M.antifoul, 20);

  // twin spade rudders, out on the quarters and splayed so that the leeward one stands upright when she heels (Yachting World mentions
  // two; their size, spacing and splay are estimates, the same as the physics sails with: rudder.twin in src/sail/specs.js)
  const ru = L.rudder, lean = (ru.cant * Math.PI) / 180;
  let top = L.keel(ru.s), over = 0.3; for (let i = 0; i < 24; i++) { const m = (top + over) / 2; if (L.hb(ru.s, m) < ru.x) top = m; else over = m; }   // the hull's bottom, that far out
  const head = top + 0.1, foot = head - (head - ru.y) / Math.cos(lean);
  for (const e of [-1, 1]) leaning(K, [[ru.s - 0.26, head], [ru.s + 0.34, head], [ru.s + 0.24, foot], [ru.s - 0.18, foot + 0.04]], e * ru.x - 0.045, e * ru.x + 0.045, M.antifoul, e * lean, [e * ru.x, head]);

  // saildrive leg and propeller
  const sd0 = L.prop;
  plate(K, [[sd0 - 0.2, L.keel(sd0) + 0.05], [sd0 + 0.25, L.keel(sd0) + 0.05], [sd0 + 0.18, L.keel(sd0) - 0.55], [sd0 - 0.15, L.keel(sd0) - 0.55]], -0.05, 0.05, M.antifoul);
  turned(K, [0, L.keel(sd0) - 0.48, sd0 - 0.15], [[0.05, 0], [0.06, 0.08], [0.02, 0.14]], M.alu, { dir: [0, 0, -1], seg: 10 });

  // bowsprit with the anchor roller under it
  const sb = [0, L.sheer(H) + 0.06, H - 0.6], se = [0, L.sheer(H) + 0.04, L.sprit];
  spar(K, sb, se, 0.07, 0.07, M.gel, 14);
  K.box(-0.05, 0.05, H - 0.1, L.sprit - 0.05, L.sheer(H) - 0.08, L.sheer(H) - 0.0, M.steel);
  turned(K, [-0.06, L.sheer(H) - 0.06, L.sprit - 0.25], [[0.05, 0], [0.05, 0.12]], M.black, { dir: [1, 0, 0], seg: 12 });
  K.box(-0.02, 0.02, L.sprit - 0.08, L.sprit + 0.02, L.sheer(H) + 0.04, L.sheer(H) + 0.14, M.steel);   // tack fitting
}

/** Swim platform lowered from the transom, and the tender garage behind it with a jet tender inside. */
function platform(K, M, C, L, gw, gy0, gy1) {
  const P = C, y = gy0 - 0.04, d = 1.05, w = Math.min(L.hb(0, y) - 0.08, 1.95);
  K.box(-w, w, -d, 0, y - 0.07, y - 0.002, M.gel);
  K.box(-w, w, -d, 0, y - 0.002, y, M.teak, { walk: true });
  K.box(-gw, gw, -0.04, 0.0, y - 0.06, y - 0.01, M.steel);                                  // hinge
  for (const sd of [-1, 1]) K.rod([sd * (gw - 0.1), y - 0.06, -0.55], [sd * (gw - 0.1), gy0 - 0.06, -0.01], 0.025, M.steel, { seg: 8 });   // rams
  // swim ladder folded down from the after edge, its steps in the water
  for (const t of [-0.17, 0.17]) K.rod([t + 0.9, y, -d + 0.03], [t + 0.9, y - 0.75, -d - 0.02], 0.012, M.steel, { seg: 6 });
  for (let k = 1; k <= 3; k++) K.box(0.73, 1.07, -d + 0.03 - k * 0.018, -d + 0.07 - k * 0.018, y - k * 0.22, y - k * 0.22 + 0.025, M.steel);
  // the garage: a white box under the cockpit sole, out to the aft cabins' bulkhead
  const g1 = L.AFT - 0.05, gi = gw + 0.32;
  K.quad([[-gi, gy0, 0], [gi, gy0, 0], [gi, gy0, g1], [-gi, gy0, g1]], M.gel, { face: [0, 1, 0] });
  K.quad([[-gi, gy1, 0], [gi, gy1, 0], [gi, gy1, g1], [-gi, gy1, g1]], M.gel, { face: [0, -1, 0] });
  K.quad([[-gi, gy0, g1], [gi, gy0, g1], [gi, gy1, g1], [-gi, gy1, g1]], M.gel, { face: [0, 0, 1] });
  for (const sd of [-1, 1]) {
    K.quad([[sd * gi, gy0, 0], [sd * gi, gy0, g1], [sd * gi, gy1, g1], [sd * gi, gy1, 0]], M.gel, { face: [-sd, 0, 0] });
    K.quad([[sd * gw, gy0, 0.004], [sd * gi, gy0, 0.004], [sd * gi, gy1, 0.004], [sd * gw, gy1, 0.004]], M.gel, { face: [0, 0, -1] });
  }
  K.box(-0.2, 0.2, g1 - 0.02, g1, gy1 - 0.03, gy1 - 0.01, P.led);
  // jet tender lying athwartships: grey tubes round a white hull, the seat and the engine hood
  const tl = Math.min(gi - 0.06, 1.25), ts0 = 0.12, ts1 = Math.min(g1 - 0.08, 1.3), r = Math.min(0.17, (gy1 - gy0) / 2 - 0.04), yc = gy0 + 0.06 + r;
  tube(K, rr(-tl + r, tl - r, ts0 + r, ts1 - r, Math.min(0.35, (ts1 - ts0) / 2 - r - 0.01), 4).map(([t, s]) => [t, yc, s]), r, P.tube, { closed: true, seg: 10 });
  slab(K, rr(-tl + 0.1, tl - 0.1, ts0 + 0.1, ts1 - 0.1, 0.25, 3), gy0 + 0.02, yc - 0.02, M.gel, 0.03);
  slab(K, rr(-tl + 2 * r, tl - 2 * r, ts0 + 2 * r - 0.04, ts1 - 2 * r + 0.04, 0.12, 3), yc - 0.02, yc, P.tubeFloor, 0.01);
  K.rbox(0.0, 0.45, ts0 + 0.32, ts1 - 0.32, yc, yc + r + 0.02, P.tube, 0.05);
  K.rbox(-0.65, -0.25, ts0 + 0.3, ts1 - 0.3, yc, yc + r - 0.02, M.gel, 0.05);
}
