// Deck gear: guard rails and pulpits, trampolines, longeron and anchor, deck hatches,
// jib track, lines led aft, davits and the transoms. Set out from the builder's tour of
// hull no. 1 (video, 41:00 to 50:40) and its deck photographs; see NOTES.md.

import * as THREE from 'three';
import { Kit, lerp } from '../../kit.js';
import { S, Y, Do, Di, Si, Dr, sheer, roofTop, STEP } from './lines.js';
import { range, AFT_WIN } from './hull.js';
import { ROPE, along, bevel, block, card, cleat, coil, coveredWinch, foot, hatch, line, loft, rope, rr, sag, tube, turned, walkOnly } from './parts.js';
import { CABIN_HATCH, HEAD_HATCH, BOW_HATCH } from './exterior.js';

const RAIL = 0.76; // stanchion height, read off the video against the 0.42 m portlights

export function buildGear(K, M, X) {
  for (const sd of [-1, 1]) { rails(K, M, X, sd); transom(K, M, X, sd); }
  nets(K, M, X);
  foredeck(K, M, X);
  linesAft(K, M, X);
  davits(K, M, X);
}

// ------------------------------------------------------------- guard rails

function rails(K, M, X, sd) {
  const at = (s, h = 0) => [sd * (Do(s) - 0.07), sheer(s) + h, s], inn = (s, h = 0) => [sd * (Di(s) + 0.05), sheer(s) + h, s];
  const hoops = [[3.28, 3.52], [4.5, 4.74]], posts = [6.6, 8.4, 10.2], bow = 12.22;
  for (const [a, b] of hoops) { // gate posts either side of the boarding gate
    tube(K, [at(a), at(a, RAIL), at(b, RAIL), at(b)], 0.015, M.black, { bend: 0.07, n: 3 }); for (const s of [a, b]) foot(K, M, at(s));
    tube(K, [at(a, 0.4), at(b, 0.4)], 0.01, M.black, { seg: 6 });
  }
  for (const s of posts) { K.rod(at(s), at(s, RAIL + 0.01), 0.0125, M.black); foot(K, M, at(s)); }
  for (const h of [0.27, 0.52, RAIL - 0.01]) tube(K, [at(hoops[1][1], h), ...posts.map((s) => at(s, h)), at(bow + 0.05 + h * 0.2, h)], 0.0035, M.steel, { seg: 4, caps: false });
  for (const h of [0.4, RAIL - 0.02]) { // gate lines with their pelican hooks
    tube(K, [at(hoops[0][1], h), at(hoops[1][0], h)], 0.0035, M.steel, { seg: 4 }); K.rod(at(hoops[1][0] - 0.12, h), at(hoops[1][0] - 0.02, h), 0.008, M.steel, { seg: 6 });
  }
  // pulpit: a hoop round the bow with a mid rail and the moulded "mermaid" seat
  tube(K, [at(bow), at(bow + 0.16, RAIL), at(13.42, RAIL), inn(13.42, RAIL), inn(bow + 0.36, RAIL), inn(bow + 0.22)], 0.016, M.black, { bend: 0.09, n: 3 });
  tube(K, [at(bow + 0.08, 0.4), at(13.42, 0.4), inn(13.42, 0.4), inn(bow + 0.3, 0.4)], 0.011, M.black, { bend: 0.05, n: 2, seg: 6 });
  for (const p of [at, inn]) for (const s of [12.95, 13.42]) { K.rod(p(s), p(s, RAIL), 0.014, M.black); foot(K, M, p(s), 0.027); }
  foot(K, M, at(bow)); foot(K, M, inn(bow + 0.22));
  const seat = (d) => [[inn(12.5)[0] + sd * d, 12.48 + d], [at(12.5)[0] - sd * d, 12.42 + d], [at(12.95)[0] - sd * d, 12.97 - d], [inn(12.95)[0] + sd * d, 12.97 - d]];
  K.prism(seat(0), sheer(12.7) + 0.415, sheer(12.7) + 0.445, M.gel); K.prism(seat(0.03), sheer(12.7) + 0.445, sheer(12.7) + 0.452, M.nonskid);
  const mid = (s, h) => [(at(s)[0] + inn(s)[0]) / 2, sheer(s) + h, s];
  tube(K, [mid(13.15, 0), mid(13.1, 0.22), mid(12.8, 0.4)], 0.013, M.black, { bend: 0.12, n: 3 }); foot(K, M, mid(13.15, 0));
  // bow fittings
  K.box(mid(13.62, 0)[0] - 0.03, mid(13.62, 0)[0] + 0.03, 13.54, 13.7, sheer(13.6) - 0.005, sheer(13.6) + 0.03, M.black);
  K.box(sd * (Di(13.95) - 0.004), sd * (Do(13.95) + 0.004), 13.74, 13.8, 1.6, 1.865, M.alu);              // guard strip where the bridle comes ashore
  const nav = [at(13.42)[0] - sd * 0.02, sheer(13.4) + RAIL + 0.012, 13.42];
  turned(K, nav, [[0.022, 0], [0.022, 0.012], [0.018, 0.045], [0, 0.05]], M.black, 8);
  for (const s of [5.0, 9.6, 12.05]) cleat(K, M, sd * (Do(s) - 0.15), sheer(s), s);
  // shroud chainplate: plate, soft shackle and turnbuckle
  bevel(K, sd * 3.66, sd * 3.74, 6.4, 6.6, sheer(6.5) - 0.01, sheer(6.5) + 0.02, M.steel, 0.006);
  K.rod([sd * 3.7, sheer(6.5), 6.5], [sd * 3.68, sheer(6.5) + 0.1, 6.5], 0.016, M.black); K.rod([sd * 3.68, sheer(6.5) + 0.1, 6.5], [sd * 3.6, sheer(6.5) + 0.38, 6.52], 0.011, M.steel);
  // lines made up on the gate posts, and the furling line run along the rail
  if (sd > 0) { coil(K, X, ROPE.blue, [at(3.4)[0] - 0.03, sheer(3.4) + RAIL, 3.38], 0.44, 0.16, 0.15); coil(K, X, ROPE.red, [at(3.4)[0] - 0.06, sheer(3.4) + RAIL, 3.42], 0.4, 0.14, -0.1, 2); }
  else coil(K, X, ROPE.fleck, [at(4.6)[0] + 0.03, sheer(4.6) + RAIL, 4.62], 0.4, 0.14, 0.1);
  rope(K, X, sd > 0 ? ROPE.red : ROPE.fleck, [3.6, 5, 6.5, 8, 9.5, 11, 12.1].map((s) => [sd * (Do(s) - 0.1), sheer(s) + 0.03, s]), 0.005, { seg: 3 });
}

// ------------------------------------------------- trampolines and longeron

function nets(K, M, X) {
  const yN = 1.83, w = 0.09, ts = range(S.front - 0.03, S.cross - 0.1, 0.3), cover = 0.17, tip = 14.95;
  const strip = (a, b, o) => K.band(ts.map((s) => [a(s), yN, s]), ts.map((s) => [b(s), yN, s]), M.net, { face: [0, 1, 0], ...o });
  walkOnly(K, () => strip((s) => -(Di(s) + 0.01), (s) => Di(s) + 0.01, { walk: true })); // runs just under the deck edges, so one can walk on and off
  const s0 = S.front + w, s1 = S.cross - 0.13, ns = range(s0, s1, 0.3);
  for (const sd of [-1, 1]) {
    const edge = (s) => sd * (Di(s) - w);
    K.band(ns.map((s) => [sd * cover, yN, s]), ns.map((s) => [edge(s), yN, s]), M.net, { face: [0, 1, 0] });
    tube(K, [[sd * cover, yN, s0], ...ns.map((s) => [edge(s), yN, s]), [sd * cover, yN, s1]], 0.01, M.black, { seg: 5, closed: true }); // bolt rope
    const zig = (n, a, b) => tube(K, Array.from({ length: n + 1 }, (_, k) => (k % 2 ? a : b)(k / n)), 0.0035, M.black, { seg: 3 }); // lacing
    const sAt = (f) => lerp(s0, s1, f), tAt = (f) => sd * lerp(cover, Di(s0) - w, f);
    zig(34, (f) => [edge(sAt(f)), yN + 0.011, sAt(f)], (f) => [sd * (Di(sAt(f)) + 0.0), sheer(sAt(f)) - 0.02, sAt(f)]);
    zig(26, (f) => [tAt(f), yN + 0.011, s0], (f) => [tAt(f), Y.fore - 0.1, S.front + 0.004]);
    zig(26, (f) => [tAt(f), yN + 0.011, s1], (f) => [tAt(f), 1.72, S.cross - 0.02]);
    // the net carries on forward of the crossbeam, between the bows and the forestay foot
    const fw = [0, 0.25, 0.5, 0.75, 1].map((f) => [[sd * lerp(0.13, 0.06, f), lerp(1.79, 1.76, f), lerp(S.cross + 0.1, tip - 0.2, f)], [sd * lerp(2.5, 0.1, f), lerp(1.79, 1.76, f), lerp(S.cross + 0.12, tip - 0.15, f)]]);
    K.band(fw.map((r) => r[0]), fw.map((r) => r[1]), M.net, { face: [0, 1, 0] });
    tube(K, [fw[0][0], fw[0][1], fw[4][1], fw[4][0]], 0.009, M.black, { seg: 5, closed: true });
    rope(K, X, ROPE.lightGrey, [[sd * 2.74, 1.8, 13.8], [sd * 0.06, 1.78, tip]], 0.011, { seg: 6 });          // bridle from each bow to the forestay foot
    K.rod([0, 1.6, 15.0], [sd * 2.74, 0.95, 13.95], 0.006, M.steel, { seg: 5 });
  }
  // carbon longeron, with the slatted cover over the chain, and the crossbeam it passes over
  const box = (s, a, y0, y1) => [[-a, y0, s], [a, y0, s], [a, y0 + 0.02, s], [a, y1 - 0.02, s], [a - 0.02, y1, s], [-a + 0.02, y1, s], [-a, y1 - 0.02, s], [-a, y0 + 0.02, s]];
  loft(K, [box(S.front, 0.11, 1.5, 1.74), box(S.cross, 0.11, 1.5, 1.74), box(15.06, 0.055, 1.62, 1.74)], M.appliance);
  K.rod([-2.68, 1.62, S.cross], [2.68, 1.62, S.cross], 0.1, M.black, { seg: 12 });
  for (const t of [-cover, cover]) tube(K, [[t, yN + 0.004, S.front + 0.02], [t, yN + 0.004, S.cross - 0.15]], 0.014, M.black, { seg: 6 });
  for (const s of range(S.front + 0.1, S.cross - 0.2, 0.17)) K.box(-cover, cover, s - 0.022, s + 0.022, yN - 0.012, yN + 0.008, M.black);
  tube(K, Array.from({ length: 96 }, (_, k) => [0.012 * Math.sin(k * 0.11), 1.76, S.front + 0.02 + k * 0.0265]), Array.from({ length: 96 }, (_, k) => (k % 2 ? 0.013 : 0.007)), M.alu, { seg: 4 }); // chain
  // forestay foot: furler drum with its line, toggle and the steel band round the longeron
  K.rod([0, 1.74, 13.48], [0, 1.8, 13.44], 0.02, M.steel); bevel(K, -0.125, 0.125, 13.34, 13.62, 1.49, 1.755, M.steel, 0.01);
  K.rod([0, 1.6, 15.0], [0, 1.8, 14.95], 0.045, M.steel, { seg: 10 }); bevel(K, -0.07, 0.07, 14.86, 15.09, 1.6, 1.76, M.steel, 0.01);
  // anchor on its roller, slung beneath the longeron
  K.rod([-0.05, 1.47, 14.1], [0.05, 1.47, 14.1], 0.035, M.black, { seg: 10 });
  for (const t of [-0.055, 0.055]) K.box(t - 0.004, t + 0.004, 14.02, 14.18, 1.42, 1.56, M.steel);
  K.as('anchor', () => {                        // apart, so the simulator can let it go
    loft(K, [[[-0.012, 1.42, 13.35], [0.012, 1.42, 13.35], [0.012, 1.48, 13.35], [-0.012, 1.48, 13.35]], [[-0.012, 1.34, 13.95], [0.012, 1.34, 13.95], [0.012, 1.45, 13.95], [-0.012, 1.45, 13.95]], [[-0.012, 1.12, 14.2], [0.012, 1.12, 14.2], [0.012, 1.18, 14.28], [-0.012, 1.18, 14.28]]], M.steel);
  for (const sd of [-1, 1]) K.add(new THREE.BufferGeometry().setFromPoints([[0, 1.12, 13.82], [0, 1.1, 14.36], [sd * 0.2, 1.2, 13.86], [0, 1.1, 14.36], [0, 1.12, 13.82], [sd * 0.2, 1.2, 13.86]].map(([t, y, s]) => new THREE.Vector3(t, y, -s))), M.steel);
  tube(K, [[-0.19, 1.2, 13.86], [-0.15, 1.42, 13.84], [0.15, 1.42, 13.84], [0.19, 1.2, 13.86]], 0.011, M.steel, { bend: 0.12, seg: 6 });
  });
}

// ----------------------------------------------------------------- foredeck

function foredeck(K, M, X) {
  const y = Y.fore, o = { walk: true };
  for (const sd of [-1, 1]) {
    const [a, b, c, d] = CABIN_HATCH, [e, f, g, h] = BOW_HATCH;
    K.window(() => hatch(K, M, sd * a, sd * b, c, d, y, M.glass, o)); hatch(K, M, sd * e, sd * f, g, h, sheer(11.35) - 0.002, M.darkGlass, o);
  }
  const [a, b, c, d] = HEAD_HATCH; K.window(() => hatch(K, M, -a, -b, c, d, y, M.glass, o));
  hatch(K, M, 3.1, 3.4, 3.62, 3.9, sheer(3.76) - 0.002, M.darkGlass, o);
  for (const s of [9.6, 10.37]) hatch(K, M, -0.28, 0.28, s - 0.24, s + 0.24, y, M.darkGlass, o);           // deck lockers between the cabins
  // curved self-tacking track, its car and stops
  const tr = (f, h = 0) => { const t = -1.5 + 3 * f; return [t, y + h, 9.24 - 0.08 * t * t]; }, n = 18;
  K.band(Array.from({ length: n + 1 }, (_, k) => { const p = tr(k / n, 0.026); return [p[0], p[1], p[2] - 0.016]; }), Array.from({ length: n + 1 }, (_, k) => { const p = tr(k / n, 0.026); return [p[0], p[1], p[2] + 0.016]; }), M.black, { face: [0, 1, 0] });
  for (const d2 of [-0.016, 0.016]) K.band(Array.from({ length: n + 1 }, (_, k) => { const p = tr(k / n); return [p[0], p[1], p[2] + d2]; }), Array.from({ length: n + 1 }, (_, k) => { const p = tr(k / n, 0.026); return [p[0], p[1], p[2] + d2]; }), M.black, { face: [0, 0, d2 > 0 ? -1 : 1] });
  for (let k = 0; k < 30; k++) { const [t, yy, s] = tr((k + 0.5) / 30, 0.0265); card(K, X, 26, [[t - 0.006, yy, s - 0.006], [t + 0.006, yy, s - 0.006], [t + 0.006, yy, s + 0.006], [t - 0.006, yy, s + 0.006]]); } // bolt heads
  for (const f of [0.005, 0.995]) { const p = tr(f); bevel(K, p[0] - 0.02, p[0] + 0.02, p[2] - 0.03, p[2] + 0.03, y, y + 0.05, M.black); }
  const car = tr(0.5); K.as('car_self', () => { bevel(K, car[0] - 0.07, car[0] + 0.07, car[2] - 0.035, car[2] + 0.035, y + 0.02, y + 0.06, M.black, 0.01); block(K, M, [car[0], y + 0.095, car[2]], 0.035); }, { at: [car[0], y + 0.095, car[2]] });
  // capped deck sockets, the covered halyard winch and the blocks round the mast foot
  for (const [t, s] of [[0.48, 10.3], [0.48, 10.43], [-0.48, 10.3], [-0.48, 10.43], [0.95, 8.98], [1.02, 8.92]]) turned(K, [t, y, s], [[0.032, 0], [0.03, 0.007], [0.012, 0.01], [0, 0.007]], M.black, 10);
  coveredWinch(K, M, [0.42, y, 8.95], 0.08, 0.2);
  for (const t of [-0.3, -0.22, 0.22, 0.3]) { block(K, M, [t, y + 0.04, 8.86], 0.03); K.box(t - 0.012, t + 0.012, 8.83, 8.89, y - 0.002, y + 0.03, M.steel); }
}

/** Halyards, reefs and sheets, from the mast foot over the coachroof to the clutches at the helm. */
function linesAft(K, M, X) {
  const cs = [ROPE.red, ROPE.yellow, ROPE.blue, ROPE.green, ROPE.fleck, ROPE.yellow, ROPE.blue, ROPE.green, ROPE.red];
  const roof = (t, s, h = 0.014) => [t, roofTop(t, s) + h, s];
  cs.forEach((c, i) => {
    const tm = 0.16 + i * 0.026, te = 1.74 + i * 0.083;
    rope(K, X, c, [[0.1 + i * 0.012, Y.fore + 0.75 + 0.05 * (i % 3), 8.78], roof(tm + 0.06, 8.3, 0.03), roof(lerp(tm, te, 0.45), 7.45), roof(lerp(tm, te, 0.93), 6.55), roof(te, 6.2), roof(te, 5.94)], 0.0055, { bend: 0.15, n: 2 });
  });
  for (const [t, s, w] of [[0.34, 8.28, 0.15], [1.94, 6.5, 0.2]]) { const p = roof(t, s, 0); K.box(t - w, t + w, s - 0.025, s + 0.025, p[1] - 0.02, p[1] + 0.034, M.black); } // organisers
}

// ---------------------------------------------------------- davits, transom

function davits(K, M, X) {
  const ring = (t, s, y, w, h) => rr(-w / 2, w / 2, -h / 2, h / 2, 0.028, 1).map(([a, b]) => [t + a, y + b, s]);
  for (const sd of [-1, 1]) {
    const t = sd * 0.95, P = [[2.0, 1.4, 0.15, 0.2], [1.7, 1.52, 0.15, 0.22], [1.2, 1.66, 0.135, 0.2], [0.5, 1.79, 0.12, 0.16], [0.14, 1.845, 0.11, 0.11]];
    loft(K, P.map(([s, y, w, h]) => ring(t, s, y, w, h)), M.gel);
    const top = (s) => { let i = 0; while (i < P.length - 2 && s < P[i + 1][0]) i++; const f = (P[i][0] - s) / (P[i][0] - P[i + 1][0]); return lerp(P[i][1] + P[i][3] / 2, P[i + 1][1] + P[i + 1][3] / 2, f); };
    tube(K, [[t, top(1.45), 1.45], [t, top(1.45) + 0.07, 1.42], [t, top(0.62) + 0.07, 0.65], [t, top(0.6), 0.6]], 0.011, M.black, { bend: 0.05, n: 2 });   // low rail along the top
    cleat(K, M, t, top(1.62) - 0.005, 1.62, 0.16, M.black);
    for (const s of [0.28, 0.2]) block(K, M, [t, top(s) - 0.17, s], 0.026);                           // falls, made up short
    rope(K, X, ROPE.white, [[t, top(0.24) - 0.15, 0.24], [t - 0.01, 1.5, 0.24], [t + 0.012, 1.46, 0.24], [t + 0.01, top(0.24) - 0.15, 0.24]], 0.005);
    K.rod([t, 1.47, 0.24], [t, 1.41, 0.24], 0.01, M.steel, { seg: 6 });
    // mainsheet blocks on the aft beam: the purchases themselves belong to the sail (exterior.js)
    for (const d of [-0.05, 0.05]) block(K, M, [sd * 0.55 + d, 1.55, 1.95], 0.03); K.box(sd * 0.55 - 0.08, sd * 0.55 + 0.08, 1.91, 1.99, 1.495, 1.515, M.steel);
  }
}

function transom(K, M, X, sd) {
  const W = 0.2, uw = (s) => Do(s) - W, at = (u, y, s) => [sd * u, y, s], y0 = Y.sole;
  // engine-room vent: black louvres in a slanted, round-ended slot in the bulwark
  const c = [1.14, 2.02], tilt = 0.33, v = (a, b, d = 0.004) => { const s = c[1] + a * Math.cos(tilt) - b * Math.sin(tilt), y = c[0] + a * Math.sin(tilt) + b * Math.cos(tilt); return at(uw(s) - d, y, s); };
  const ring = rr(-0.3, 0.3, -0.085, 0.085, 0.07, 4);
  K.add(new THREE.BufferGeometry().setFromPoints(ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], t = [v(0, 0), v(...p), v(...q)]; return (sd < 0 ? t : [t[0], t[2], t[1]]).map(([a, b, s]) => new THREE.Vector3(a, b, -s)); })), M.black);
  tube(K, ring.map(([a, b]) => v(a, b, 0.004)), 0.011, M.black, { closed: true, seg: 6 });
  for (let i = 0; i < 6; i++) { const b = -0.066 + i * 0.025, e = 0.28 - 0.03 * (Math.abs(i - 2.5) > 2 ? 1 : 0); K.quad([v(-e, b, 0.012), v(e, b, 0.012), v(e, b + 0.004, 0.007), v(-e, b + 0.004, 0.007)], M.alu, { face: [-sd, 0.4, 0] }); }
  // engine hatch, flush: joint, four ribs and two latches
  const hx = rr(2.5, 3.22, 1.94, 2.6, 0.07, 3).map(([u, s]) => at(u, y0 + 0.002, s));
  tube(K, hx, 0.005, M.black, { closed: true, seg: 4 });
  for (let i = 0; i < 4; i++) { const u = 2.6 + i * 0.175; K.box(sd * (u - 0.045), sd * (u + 0.045), 1.99, 2.46, y0, y0 + 0.006, M.gel); }
  for (const u of [2.68, 3.04]) turned(K, at(u, y0, 2.53), [[0.026, 0], [0.024, 0.006], [0, 0.006]], M.black, 10);
  // two open treads, the upper one shorter, growing out of the bulwark
  const rise = (sheer(S.aft) - y0) / 3;
  [[2.34, 2.62, 1], [2.66, 2.86, 2]].forEach(([u0, s, k]) => {
    const y = y0 + rise * k, e = S.aft - (k === 1 ? 0 : 0.002), r = 0.12;
    const p = [[uw(e), e], [u0, e], ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 4) * (Math.PI / 2); return [u0 + r * (1 - Math.cos(a)), s + r * (1 - Math.sin(a))]; }), [uw(s) - 0.1, s], [uw(s - 0.08), s - 0.1]];
    K.prism(p.map(([u, q]) => [sd * u, q]), y - 0.07, y, M.gel);
    K.prism(p.map(([u, q]) => [sd * (u + (u < 3 ? 0.035 : -0.02)), q + (q < e - 0.01 ? 0.035 : -0.01)]), y - 0.001, y + 0.003, M.nonskid, { walk: true });
  });
  // the folding stern platform, shown lowered, with its clipped corners; grab handle and shower beside it
  const g = [[2.24, 0.06], [Do(0.1) - 0.1, 0.06], [uw(0.4) - 0.03, 0.24], [uw(1.2) - 0.03, 1.22], [uw(1.2) - 0.22, 1.4], [2.36, 1.4], [2.16, 1.2], [2.2, 0.2]];
  tube(K, g.map(([u, s]) => at(u, 0.341, s)), 0.004, M.black, { closed: true, seg: 4 });
  for (const s of [0.5, 0.95]) K.box(sd * 2.62, sd * 2.82, s - 0.02, s + 0.02, 0.34, 0.345, M.black);
  tube(K, [at(2.2, 0.62, 1.24), at(2.3, 0.62, 1.22), at(2.3, 0.94, 1.4), at(2.17, 0.94, 1.44)], 0.012, M.black, { bend: 0.05, n: 2 });
  const sh = uw(1.1); bevel(K, sd * (sh - 0.012), sd * (sh + 0.01), 1.02, 1.18, 0.72, 0.9, M.gel, 0.005);
  tube(K, [at(sh - 0.02, 0.77, 1.06), at(sh - 0.05, 0.8, 1.06), at(sh - 0.05, 0.86, 1.1)], 0.012, M.steel, { bend: 0.03, n: 2, seg: 6 }); turned(K, at(sh - 0.012, 0.8, 1.14), [[0.02, 0], [0.018, 0.02], [0, 0.022]], M.steel, 8, [-sd, 0, 0]);
  for (const s of [1.5, 2.5]) cleat(K, M, sd * (Do(s) - 0.1), sheer(s), s);
  turned(K, at(Do(2.2) - 0.1, sheer(2.2), 2.2), [[0.038, 0], [0.036, 0.008], [0.026, 0.01], [0, 0.011]], M.steel, 12);      // diesel filler
  // swimming ladder hung from the platform edge; under sail (Kit.split) it is swung up, clear of the water
  const up = Kit.split, yl = (y) => (up ? 0.62 - y : y), sl = up ? 0.04 : 0;
  for (const u of [2.3, 2.62]) K.rod(at(u, yl(0.28), sl), at(u, yl(-0.12), up ? 0.04 : 0.02), 0.012, M.steel); for (const y of [0.16, -0.04]) K.rod(at(2.3, yl(y), sl), at(2.62, yl(y), sl), 0.014, M.steel);
}
