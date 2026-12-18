// Over the cockpit and on deck: the composite hardtop with its solar panels and skylights, the folding
// sprayhood (an option), and the deck hardware - winches, clutches, tracks, cleats, handrails, nav lights.

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { V, range, uniq, mix } from './shape.js';
import { tube, lathe, disc, bar, winch, cleat, stanchion, roundLight } from '../aura51/fittings.js';
import { rb } from './parts.js';

// ---------------------------------------------------------------- hardtop

/**
 * The hardtop's plan and heights, shared by the roof and the sprayhood. In plan it is narrow aft, over the helm
 * stations, steps out at a raked notch ahead of the wheels to its full width over the cockpit, and has its front
 * corners cut back at a slant to a short front edge over the companionway (Dufour's photos from above).
 * half(s) is its half-width; outline(inset, a, b) its plan as a polygon, trimmed to a..b and shrunk by inset.
 */
export function hardtopShape(H) {
  const T = H.L.HARDTOP, { s0, s1 } = T, THICK = 0.09, R = 0.22, D = 0.12;
  const knots = [[s0, T.aft], [T.notch[0], T.aft], [T.notch[1], T.wide], [T.chamfer, T.wide], [s1, T.nose]];
  const lin = (s) => {
    for (let i = 1; i < knots.length; i++) if (s <= knots[i][0]) { const [a, ha] = knots[i - 1], [b, hb] = knots[i]; return mix(ha, hb, (s - a) / (b - a)); }
    return T.nose;
  };
  // the three inner corners eased over ±D with a parabola, the four outer ones rounded to about R
  const ease = (s) => {
    for (const [k] of knots.slice(1, -1)) if (Math.abs(s - k) < D) {
      const u = (s - k + D) / (2 * D), a = lin(k - D), m = lin(k), b = lin(k + D);
      return (1 - u) ** 2 * a + 2 * u * (1 - u) * m + u * u * b;
    }
    return lin(s);
  };
  const half = (s) => {
    if (s < s0 + R) return ease(s) - R + Math.sqrt(Math.max(0, R * R - (s0 + R - s) ** 2));
    if (s > s1 - R) return ease(s) - R + Math.sqrt(Math.max(0, R * R - (s - s1 + R) ** 2));
    return ease(s);
  };
  const ss = uniq([...range(s0, s1, 0.04), ...knots.map(([s]) => s)]);
  const outline = (inset = 0, a = s0, b = s1) => {
    const rows = uniq([a, b, ...ss.filter((s) => s > a && s < b)]);
    return [...rows.map((s) => [half(s) - inset, s]), ...rows.slice().reverse().map((s) => [inset - half(s), s])];
  };
  const under = () => T.under, top = () => T.under + THICK;
  return { T, s0, s1, ss, half, outline, under, top, THICK };
}

const rect = (t0, t1, a, b) => [[t0, a], [t1, a], [t1, b], [t0, b]];
const area2 = (P) => Math.abs(P.reduce((x, [t, s], i) => { const [u, v] = P[(i + 1) % P.length]; return x + t * v - u * s; }, 0)) / 2;

export function buildHardtop(K, M, C, H) {
  const { L, S, Y, roofY } = H, R = hardtopShape(H), { T, s0, s1, half, outline } = R, CP = L.COCKPIT;
  const y0 = T.under, y1 = y0 + R.THICK, [ka, kb, ta, tb] = T.skylights, tr = L.RIG.main.clew[1] - 0.08;

  // the moulded roof, open over the two skylights (over the wheels, to watch the main)
  const lights = [-1, 1].map((sd) => rect(sd * ta, sd * tb, ka, kb));
  K.prism(outline(), y0, y1, M.gel, { holes: lights });

  // solar panels over nearly all of it, inside a white margin, either side of a strip for the traveller;
  // the seams between the panels in silver
  const m = 0.1, py = y1 + 0.012;
  let area = 0;
  for (const [a, b] of [[s0 + m, tr - 0.13], [tr + 0.13, s1 - m]]) {
    // (a hole may not cross the outline, or the triangulation fails: keep it 2 cm inside the margin)
    const edge = Math.min(...range(ka - 0.04, kb + 0.04, 0.02).map((s) => half(s) - m - 0.02));
    const poly = outline(m, a, b), holes = lights.filter((h) => h[0][1] >= a && h[2][1] <= b).map(([[t0, sa], [t1], , [, sb]]) => rect(t0 - Math.sign(t0) * 0.04, Math.sign(t1) * Math.min(edge, Math.abs(t1) + 0.04), sa - 0.04, sb + 0.04));
    K.prism(poly, y1, py, M.solar, { holes });
    area += area2(poly) - holes.reduce((x, h) => x + area2(h), 0);
    const n = Math.max(1, Math.round((b - a) / 0.62)), rows = range(a, b, (b - a) / n).slice(1, -1);
    for (const s of rows) {
      const w = half(s) - m, cut = s > ka - 0.04 && s < kb + 0.04;
      const spans = cut ? [[-w, -tb - 0.04], [-ta + 0.04, ta - 0.04], [tb + 0.04, w]] : [[-w, w]];
      for (const [p, q] of spans) if (q - p > 0.05) bar(K, [p, py + 0.002, s], [q, py + 0.002, s], 0.022, 0.004, M.alu);
    }
    for (let j = -3; j <= 3; j++) {   // fore-and-aft seams, broken where they cross a skylight
      const t = j * 0.56;
      const inside = (s) => half(s) - m > Math.abs(t) + 0.03 && !(Math.abs(t) > ta - 0.06 && Math.abs(t) < tb + 0.06 && s > ka - 0.06 && s < kb + 0.06);
      let run = [];
      const flush = () => { if (run.length > 1) bar(K, [t, py + 0.002, run[0]], [t, py + 0.002, run[run.length - 1]], 0.022, 0.004, M.alu); run = []; };
      for (const s of range(a, b, 0.04)) if (inside(s)) run.push(s); else flush();
      flush();
    }
  }
  // two small hatches forward, outboard, and the skylights: tinted acrylic set in the opening, an aluminium frame
  for (const sd of [-1, 1]) {
    const hs = T.chamfer - 0.7, ht = sd * (T.wide - 0.38);
    rb(K, ht - 0.13, ht + 0.13, hs - 0.13, hs + 0.13, py - 0.004, py + 0.018, M.gel, 0.01);
    rb(K, ht - 0.1, ht + 0.1, hs - 0.1, hs + 0.1, py + 0.018, py + 0.024, M.hullGlass, 0.004);
    const t0 = sd * ta, t1 = sd * tb, g = y1 - 0.025;
    K.quad([[t0, g, ka], [t1, g, ka], [t1, g, kb], [t0, g, kb]], M.hullGlass, { face: [0, 1, 0] });
    K.quad([[t0, g, ka], [t1, g, ka], [t1, g, kb], [t0, g, kb]], M.hullGlass, { face: [0, -1, 0] });
    const e = 0.03, fr = [[t0 - sd * e, py, ka - e], [t1 + sd * e, py, ka - e], [t1 + sd * e, py, kb + e], [t0 - sd * e, py, kb + e]];
    tube(K, fr, 0.013, M.alu, { closed: true, seg: 4 });
  }

  // mainsheet traveller across the top, under the end of the boom
  const tw = S.track;
  for (const [p, q] of range(-tw, tw, tw / 3).slice(0, -1).map((t, i, a) => [t, a[i + 1] ?? tw])) bar(K, [p, y1 + 0.015, tr], [q, y1 + 0.015, tr], 0.045, 0.03, M.alu);
  rb(K, -0.08, 0.08, tr - 0.06, tr + 0.06, y1 + 0.03, y1 + 0.07, M.black, 0.015);
  if (!Kit.split) {   // the sheet, with the boom amidships (the simulator draws its own as the boom swings)
    const by = L.RIG.main.clew[0] - 0.12;
    for (const d of [-0.03, 0.03]) K.rod([d, y1 + 0.07, tr], [d, by, tr + 0.02], 0.005, M.rope);
    disc(K, [0, by - 0.06, tr + 0.02], 0.04, 0.06, M.black, [1, 0, 0], 10);
  }

  // underneath: grab rails along the wide part, downlights, and an instrument pod over the companionway
  const [n0, n1] = T.notch;
  for (const sd of [-1, 1]) {
    const rs = range(n1 + 0.2, T.chamfer - 0.1, 0.4), u = sd * (T.wide - 0.22);
    tube(K, rs.map((s) => [u, y0 - 0.06, s]), 0.014, M.steel, { seg: 6 });
    for (const s of [rs[0], rs[rs.length - 1]]) K.rod([u, y0 - 0.06, s], [u, y0, s], 0.01, M.steel, { seg: 6 });
    for (const s of [n0 - 0.5, n1 + 0.5, T.chamfer - 0.3]) roundLight(K, M, sd * 0.7, s, y0 - 0.001, 0.035);
  }
  const ps = s1 - 0.62;
  rb(K, -0.36, 0.36, ps, ps + 0.34, y0 - 0.13, y0 + 0.001, M.gel, 0.03);
  K.quad([[-0.3, y0 - 0.115, ps - 0.002], [0.3, y0 - 0.115, ps - 0.002], [0.3, y0 - 0.02, ps - 0.002], [-0.3, y0 - 0.02, ps - 0.002]], M.black, { face: [0, 0, 1] });

  // supports. Aft: a stainless frame on the helm benches either side of the walk-through, rising through the roof's
  // after edge into a grab rail over it, with a crossbar underneath
  const fs = s0 + 0.13, ft = T.legAft;
  tube(K, [[-ft, Y.seat, fs], [-ft, y1 + 0.14, fs], [ft, y1 + 0.14, fs], [ft, Y.seat, fs]], 0.025, M.steel, { bend: 0.09, seg: 10 });
  K.rod([-ft, y0 - 0.09, fs], [ft, y0 - 0.09, fs], 0.02, M.steel, { seg: 8 });
  for (const sd of [-1, 1]) lathe(K, [sd * ft, Y.seat, fs], [[0.05, 0], [0.05, 0.01], [0.032, 0.03], [0.027, 0.06]], M.steel, 10);
  // middle: from the coamings ahead of the primary winches to the corners of the wide part - a stainless
  // "ladder" (two tubes and rungs) on the 48, a tapered composite blade on the 54
  for (const sd of [-1, 1]) {
    const sm = T.mid, foot = [sd * CP.coaming, Y.coaming, sm - 0.05], head = [sd * (T.wide - 0.14), y0 + 0.01, sm];
    if (T.midKind === 'blade') {
      bar(K, foot, head, 0.09, 0.3, M.gel, 0.035, 2);
      rb(K, foot[0] - 0.08, foot[0] + 0.08, sm - 0.25, sm + 0.15, Y.coaming - 0.01, Y.coaming + 0.03, M.gel, 0.012);
    } else {
      for (const d of [-0.07, 0.07]) {
        K.rod([foot[0], foot[1], foot[2] + d], [head[0], head[1], head[2] + d], 0.022, M.steel, { seg: 10 });
        lathe(K, [foot[0], foot[1], foot[2] + d], [[0.045, 0], [0.045, 0.01], [0.028, 0.03], [0.024, 0.05]], M.steel, 10);
      }
      for (const f of [0.3, 0.55, 0.8]) {
        const p = [mix(foot[0], head[0], f), mix(foot[1], head[1], f), mix(foot[2], head[2], f)];
        K.rod([p[0], p[1], p[2] - 0.07], [p[0], p[1], p[2] + 0.07], 0.012, M.steel, { seg: 6 });
      }
    }
  }
  // forward: stainless posts on the coachroof just ahead of its after face, under the slanted front corners
  const fs2 = S.trunkAft + 0.12, ft2 = half(fs2) - 0.13;
  for (const sd of [-1, 1]) {
    const yb = roofY(fs2, ft2);
    K.rod([sd * ft2, yb, fs2], [sd * ft2, y0 + 0.01, fs2], 0.025, M.steel, { seg: 10 });
    lathe(K, [sd * ft2, yb, fs2], [[0.05, 0], [0.05, 0.01], [0.03, 0.03], [0.026, 0.06]], M.steel, 10);
  }
  void C;
  return { area };
}

// ---------------------------------------------------------------- sprayhood (an option)

/**
 * Folding canvas sprayhood over the companionway on three stainless bows, clear windows in its face. Built in a
 * Kit of its own, so that it can be shown or hidden; returns that Kit's group.
 */
export function buildSprayhood(M, C, H) {
  const K = new Kit(), { L, roofY, trunkHalf } = H, D = L.SPRAYHOOD, R = hardtopShape(H);
  const hood = new THREE.MeshStandardMaterial({ color: 0x7d8288, roughness: 0.92, side: THREE.DoubleSide, name: `${L.SPEC.short}-sprayhood` });
  // profile of the crown, foot (s = D.s) to the after edge, which stops a hand's width under the hardtop's front
  const sb = D.s, sa = R.s1 + 0.1, crown = roofY(sb, 0), lift = R.under(sa, 0) - 0.12 - crown;
  const prof = [[0, 0], [0.05, 0.24], [0.13, 0.5], [0.24, 0.72], [0.42, 0.87], [0.62, 0.95], [0.82, 0.99], [1, 1]].map(([f, h]) => [mix(sb, sa, f), h * lift]);
  const w = (s) => Math.min(D.half, trunkHalf(s) - 0.1) + 0.06 * (sb - s) / (sb - sa);
  const qs = range(-1, 1, 0.1), P = 4;
  const pt = (s, h, q) => { const t = q * w(s), base = roofY(s, t) + 0.01; return V(t, base + h * Math.pow(1 - Math.abs(q) ** P, 1 / P), s); };
  const win = (i, j) => { const q = Math.abs((qs[j] + qs[j + 1]) / 2); return i >= 1 && i <= 2 && (q < 0.28 || (q > 0.36 && q < 0.84)); };
  const G = prof.map(([s, h]) => qs.map((q) => pt(s, h, q)));
  K.grid(G, hood, { only: (i, j) => !win(i, j) });
  K.grid(G, M.glass, { only: win });
  // stainless bows on the canvas, a binding round the after edge, and the foot along the coachroof
  const row = (k, off = 0.012) => qs.map((q) => { const p = pt(prof[k][0], prof[k][1] + off, q); return [p.x, p.y, -p.z]; });
  for (const k of [3, 5, 7]) tube(K, row(k), 0.011, M.steel, { seg: 5 });
  tube(K, row(7, 0.002), 0.016, M.black, { seg: 5 });
  tube(K, row(0, 0.005), 0.014, M.black, { seg: 4 });
  for (const sd of [-1, 1]) {   // side edges, and the hinges the bows fold on
    tube(K, prof.map(([s, h]) => { const p = pt(s, h, sd); return [p.x, p.y + 0.005, -p.z]; }), 0.012, M.black, { seg: 4 });
    const s = prof[3][0], p = pt(s, 0, sd);
    disc(K, [p.x, p.y - 0.005, -p.z], 0.03, 0.02, M.steel, undefined, 8);
  }
  const out = K.build();
  out.group.remove(out.navMesh);
  out.group.name = 'option:sprayhood';
  return out;
}

// ---------------------------------------------------------------- deck hardware

export function buildHardware(K, M, C, H) {
  const { L, S, Y, Do, sheer, deckY, trunkHalf, roofY } = H, end = L.SPEC.hull, CP = L.COCKPIT, P = { ...M, winch: M.black };
  const ta = S.trunkAft, ms = S.mast, coam = CP.coaming, h1 = S.helmSeat[1];

  // winches: primaries and secondaries on the coamings, halyard winches beside the companionway
  for (const sd of [-1, 1]) {
    winch(K, P, [sd * (coam + 0.05), Y.coaming + 0.035, S.seats[0] - 0.1], 1.15, M.rope);
    winch(K, P, [sd * (coam + 0.05), Y.coaming + 0.035, h1 + 0.4], 1.0, M.rope);
    winch(K, P, [sd * 0.75, roofY(ta + 0.35, 0.75), ta + 0.35], 0.85, M.rope);
  }

  // clutch banks ahead of the halyard winches, the lines led forward to an organiser and the turning blocks at the mast
  const cs = ta + 0.62, org = Math.min(ms - 1.6, S.hatch + 1.1), n = 4;
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
    const t = sd * (0.56 + i * 0.12), y = roofY(cs, t);
    rb(K, t - 0.035, t + 0.035, cs - 0.08, cs + 0.08, y, y + 0.055, M.black, 0.012);
    rb(K, t - 0.022, t + 0.022, cs - 0.1, cs + 0.02, y + 0.055, y + 0.075, M.alu, 0.008);   // the lever, closed
    const tOrg = sd * (0.5 + i * 0.05), tm = sd * (0.16 + i * 0.03), a = [t, y + 0.03, cs + 0.08], b = [tOrg, roofY(org, tOrg) + 0.03, org], c = [tm, roofY(ms - 0.45, tm) + 0.03, ms - 0.45];
    K.pipe([a, [t, roofY(cs + 0.5, t) + 0.03, cs + 0.5], b, c], 0.0055, M.rope);
    disc(K, [tm, roofY(ms - 0.45, tm), ms - 0.42], 0.035, 0.05, M.black, undefined, 10);   // turning block at the mast foot
  }
  for (const sd of [-1, 1]) rb(K, sd * 0.47, sd * 0.7, org - 0.06, org + 0.06, roofY(org, 0.6), roofY(org, 0.6) + 0.035, M.black, 0.012);   // deck organisers
  // coachroof handrails
  for (const sd of [-1, 1]) {
    const rs = range(S.hatch + 0.6, Math.min(S.windscreen[0] - 0.3, ms + 1.3), 0.45), u = (s) => sd * (trunkHalf(s) - 0.22);
    tube(K, rs.map((s) => [u(s), roofY(s, Math.abs(u(s))) + 0.07, s]), 0.013, M.steel, { seg: 6 });
    for (const s of rs) K.rod([u(s), roofY(s, Math.abs(u(s))), s], [u(s), roofY(s, Math.abs(u(s))) + 0.07, s], 0.011, M.steel, { seg: 6 });
  }

  // headsail sheeting: genoa tracks with cars on the side decks, or the self-tacking jib's track across the coachroof
  const R = L.RIG;
  if (R.genoa) for (const sd of [-1, 1]) {
    const a = R.genoa.clew[1] - 1.7, b = R.genoa.clew[1] + 0.1, u = (s) => trunkHalf(s) + 0.24, rs = range(a, b, 0.25);
    for (let i = 0; i < rs.length - 1; i++) bar(K, [sd * u(rs[i]), deckY(rs[i], u(rs[i])) + 0.012, rs[i]], [sd * u(rs[i + 1]), deckY(rs[i + 1], u(rs[i + 1])) + 0.012, rs[i + 1]], 0.032, 0.024, M.alu);
    const c = a + 0.9;
    rb(K, sd * (u(c) - 0.035), sd * (u(c) + 0.035), c - 0.09, c + 0.09, deckY(c, u(c)) + 0.02, deckY(c, u(c)) + 0.06, M.black, 0.012);
    lathe(K, [sd * u(c), deckY(c, u(c)) + 0.06, c], [[0.045, 0], [0.045, 0.03], [0.03, 0.045], [0, 0.045]], M.steel, 10);
  }
  if (R.jib) {
    const s0 = R.jib.clew[1] + 0.25, half = Math.min(1.05, trunkHalf(s0) - 0.3), arc = range(-half, half, half / 5).map((t) => { const s = s0 + 0.22 * (1 - (t / half) ** 2); return [t, roofY(s, Math.abs(t)) + 0.015, s]; });
    for (let i = 0; i < arc.length - 1; i++) bar(K, arc[i], arc[i + 1], 0.04, 0.03, M.alu);
    rb(K, -0.06, 0.06, s0 + 0.14, s0 + 0.3, roofY(s0, 0) + 0.03, roofY(s0, 0) + 0.075, M.black, 0.015);
  }

  // mooring cleats aft, amidships and forward, lying along the toe rail
  for (const sd of [-1, 1]) for (const s of [0.45, (S.trunkAft + S.mast) / 2 + 0.6, end - 1.05]) {
    const t = Do(s) - 0.14;
    cleat(K, P, [sd * t, deckY(s, t), s], 0.24);
    rb(K, sd * (t - 0.04), sd * (t + 0.04), s - 0.1, s + 0.1, deckY(s, t) - 0.01, deckY(s, t) + 0.006, M.steel, 0.004);
  }

  // stanchion feet, the navigation lights: bicolour on the stemhead, stern light on the transom (hull.js), masthead tricolour, steaming light
  const edge = (s) => Do(s) - 0.05;
  for (const sd of [-1, 1]) for (const s of L.STANCHIONS) stanchion(K, P, [sd * (edge(s) - 0.04), sheer(s) + 0.04, s], 0.62);
  const yb = sheer(end) - 0.02;
  for (const [sd, mat] of [[-1, C.navRed], [1, C.navGreen]]) rb(K, sd * 0.1, sd * 0.03, end - 0.62, end - 0.5, yb + 0.03, yb + 0.08, mat, 0.01);
  const top = R.main.head[0] + 0.45, mastS = (y) => ms + 0.02 - (y - roofY(ms, 0)) * 0.003;
  K.rod([0, top + 0.06, mastS(top) - 0.05], [0, top + 0.16, mastS(top) - 0.05], 0.035, M.ceramic, { seg: 10 });
  rb(K, -0.05, 0.05, mastS(R.hounds * 0.55) + 0.16, mastS(R.hounds * 0.55) + 0.22, R.hounds * 0.55, R.hounds * 0.55 + 0.08, M.ceramic, 0.01);

  // mast foot: a collar with the halyard exits
  lathe(K, [0, roofY(ms, 0), ms + 0.02], [[0.26, 0], [0.26, 0.02], [0.2, 0.05], [0.18, 0.12]], M.alu, 16);
  void range;
}
