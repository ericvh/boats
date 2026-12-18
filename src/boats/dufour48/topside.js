// Over the cockpit and on deck: the composite hardtop with its solar panels and skylights, the folding
// sprayhood (an option), and the deck hardware - winches, clutches, tracks, cleats, handrails, nav lights.

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { V, range, uniq, mix } from './shape.js';
import { tube, lathe, disc, bar, winch, cleat, stanchion, roundLight } from '../aura51/fittings.js';
import { rb } from './parts.js';

// ---------------------------------------------------------------- hardtop

/** The hardtop's surfaces as functions, shared by the roof, the rig check and the sprayhood. */
export function hardtopShape(H) {
  const T = H.L.HARDTOP, { s0, s1 } = T, len = s1 - s0, CAMBER = 0.06, RISE = 0.03, THICK = 0.07;
  /** Half-width at s, with rounded corners (a superellipse in plan). */
  const half = (s) => { const f = Math.min(1, Math.abs((s - (s0 + s1) / 2) / (len / 2))); return mix(T.half0, T.half1, (s - s0) / len) * Math.pow(1 - f ** 10, 1 / 10); };
  const under = (s, t) => { const h = mix(T.half0, T.half1, (s - s0) / len); return T.under + RISE * (s - s0) / len + CAMBER * (1 - Math.min(1, (t / h) ** 2)); };
  const top = (s, t) => under(s, t) + THICK;
  return { T, s0, s1, half, under, top, THICK };
}

export function buildHardtop(K, M, C, H) {
  const { L, S, Y, deckY, roofY } = H, R = hardtopShape(H), { T, s0, s1, half, under, top } = R, P = { ...M, winch: M.black };
  // rows: dense at the rounded ends; columns: through the skylight edges
  const ss = uniq([...range(s0, s0 + 0.3, 0.05), ...range(s0 + 0.3, s1 - 0.3, 0.2), ...range(s1 - 0.3, s1, 0.05), s0 + 0.35, s0 + 1.2]);
  const qs = uniq([...range(-1, 1, 0.1), -0.78, -0.33, 0.33, 0.78]);
  const sky = (i, j) => { const s = (ss[i] + ss[i + 1]) / 2, q = Math.abs((qs[j] + qs[j + 1]) / 2); return s > s0 + 0.35 && s < s0 + 1.2 && q > 0.33 && q < 0.78; };
  const at = (f) => (s, q) => V(q * half(s), f(s, q * half(s)), s);
  K.grid(ss.map((s) => qs.map((q) => at(top)(s, q))), M.gel, { face: [0, 1, 0], only: (i, j) => !sky(i, j) });
  K.grid(ss.map((s) => qs.map((q) => at(under)(s, q))), M.liner, { face: [0, -1, 0], only: (i, j) => !sky(i, j) });
  for (const sd of [-1, 1]) K.band(ss.map((s) => [sd * half(s), top(s, half(s)), s]), ss.map((s) => [sd * half(s), under(s, half(s)), s]), M.gel, { face: [sd, 0, 0] });
  // the two skylights over the wheels, to watch the main: tinted acrylic in an aluminium frame, open below
  const i0 = ss.indexOf(+(s0 + 0.35).toFixed(4)), i1 = ss.indexOf(+(s0 + 1.2).toFixed(4));
  for (const sd of [-1, 1]) {
    const qa = sd * 0.33, qb = sd * 0.78, rows = ss.slice(i0, i1 + 1);
    for (const q of [qa, qb]) K.band(rows.map((s) => [q * half(s), top(s, q * half(s)), s]), rows.map((s) => [q * half(s), under(s, q * half(s)), s]), M.liner, { face: [-Math.sign(q - sd * 0.55), 0, 0] });
    for (const s of [rows[0], rows[rows.length - 1]]) K.band([qa, (qa + qb) / 2, qb].map((q) => [q * half(s), top(s, q * half(s)), s]), [qa, (qa + qb) / 2, qb].map((q) => [q * half(s), under(s, q * half(s)), s]), M.liner, { face: [0, 0, s === rows[0] ? -1 : 1] });
    K.grid(rows.map((s) => [qa, (qa + qb) / 2, qb].map((q) => V(q * half(s), top(s, q * half(s)) + 0.012, s))), M.hullGlass, { face: [0, 1, 0] });
    const fr = (q, s) => [q * half(s), top(s, q * half(s)) + 0.006, s], a = rows[0] - 0.02, b = rows[rows.length - 1] + 0.02;
    tube(K, [fr(qa * 0.94, a), fr(qb * 1.03, a), fr(qb * 1.03, b), fr(qa * 0.94, b)], 0.012, M.alu, { closed: true, seg: 4 });
  }
  // solar panels ahead of the skylights and the traveller: dark cells in thin aluminium frames, following the camber
  const tr = L.RIG.main.clew[1] - 0.08, tw = S.track;
  const [nr, nc] = T.panels, pa = Math.max(s0 + 1.55, tr + 0.16), pb = s1 - 0.2, gap = 0.04, rowL = (pb - pa - gap * (nr - 1)) / nr;
  let area = 0;
  for (let r = 0; r < nr; r++) {
    const a = pa + r * (rowL + gap), b = a + rowL, w = Math.min(half(a), half(b)) - 0.18, colW = (2 * w - gap * (nc - 1)) / nc;
    for (let c = 0; c < nc; c++) {
      const t0 = -w + c * (colW + gap), t1 = t0 + colW, ts = [t0, (t0 + t1) / 2, t1], sr = [a, (a + b) / 2, b];
      K.grid(sr.map((s) => ts.map((t) => V(t, top(s, t) + 0.022, s))), M.solar, { face: [0, 1, 0] });
      const e = (t, s) => [t, top(s, t) + 0.012, s];
      for (const [p, q] of [[e(t0, a), e(t1, a)], [e(t1, a), e(t1, b)], [e(t1, b), e(t0, b)], [e(t0, b), e(t0, a)]]) bar(K, p, q, 0.025, 0.025, M.alu);
      area += colW * rowL;
    }
  }
  // mainsheet traveller across the top, under the end of the boom
  for (const [ta, tb] of range(-tw, tw, tw / 3).slice(0, -1).map((t, i, a) => [t, a[i + 1] ?? tw])) bar(K, [ta, top(tr, ta) + 0.015, tr], [tb, top(tr, tb) + 0.015, tr], 0.045, 0.03, M.alu);
  rb(K, -0.08, 0.08, tr - 0.06, tr + 0.06, top(tr, 0) + 0.03, top(tr, 0) + 0.07, M.black, 0.015);
  if (!Kit.split) {   // the sheet, with the boom amidships (the simulator draws its own as the boom swings)
    const by = L.RIG.main.clew[0] - 0.12;
    for (const d of [-0.03, 0.03]) K.rod([d, top(tr, 0) + 0.07, tr], [d, by, tr + 0.02], 0.005, M.rope);
    disc(K, [0, by - 0.06, tr + 0.02], 0.04, 0.06, M.black, [1, 0, 0], 10);
  }
  // grab rails under the long edges, and downlights
  for (const sd of [-1, 1]) {
    const rs = range(s0 + 0.5, s1 - 0.5, 0.5), u = (s) => sd * (half(s) - 0.12);
    tube(K, rs.map((s) => [u(s), under(s, half(s) - 0.12) - 0.06, s]), 0.014, M.steel, { seg: 6 });
    for (const s of [rs[0], rs[rs.length - 1], rs[rs.length >> 1]]) K.rod([u(s), under(s, half(s) - 0.12) - 0.06, s], [u(s), under(s, half(s) - 0.12), s], 0.01, M.steel, { seg: 6 });
    for (const s of [s0 + 2.0, s0 + 3.2]) roundLight(K, M, sd * 0.9, s, under(s, 0.9) - 0.001, 0.035);
  }
  // after legs: tapering composite posts from the deck beside the helm seats; stainless posts forward on the coachroof
  for (const sd of [-1, 1]) {
    const [lt, ls] = T.leg, foot = [sd * lt, deckY(ls, lt), ls], head = [sd * (lt - 0.06), under(s0 + 0.3, lt - 0.06) + 0.02, s0 + 0.3];
    bar(K, foot, head, 0.1, 0.2, M.gel, 0.035, 2);
    rb(K, sd * (lt - 0.08), sd * (lt + 0.08), ls - 0.14, ls + 0.14, foot[1] - 0.01, foot[1] + 0.03, M.gel, 0.012);
    const [ft, fs] = T.front, y0 = roofY(fs, ft);
    K.rod([sd * ft, y0, fs], [sd * ft, under(fs, ft) + 0.01, fs], 0.025, M.steel, { seg: 10 });
    lathe(K, [sd * ft, y0, fs], [[0.05, 0], [0.05, 0.01], [0.03, 0.03], [0.026, 0.06]], M.steel, 10);
  }
  void P; void Y;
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
