// Over the cockpit: the composite arch that carries the mainsheet, the top aft of it, and the
// sprayhood forward of it (an option, built apart). From the builder's photographs (NOTES.md):
//
// Oceanis Yacht 54 (L.top.kind 'bimini'): a white composite arch of oval section whose legs stand on
//   the coachroof sides and rake aft as they rise; a grey canvas bimini on a stainless frame from the
//   arch aft over the wheels, nearly rectangular in plan, its edges curving down, two clear windows in
//   it, held aft by two stainless posts by the helm consoles.
// Oceanis Yacht 60 (L.top.kind 'hardtop'): a flat composite top, one piece with the arch: a white
//   frame with a deep fascia round the edge (tapering to a wedge at the after end) and a grey canvas
//   sliding roof in the middle, standing on two vertical blade legs (a tinted triangle of glass aft of
//   each) and two stainless posts at the after ends of the cockpit tables.
//
// The tops are rigid enough to stand under but are not walked on.

import * as THREE from 'three';
import { Kit } from '../../kit.js';
import { range, mix, clamp } from './shape.js';
import { V, plate } from './util.js';
import { tube, slab, lathe, rr, bar } from '../aura51/fittings.js';
import { paints } from '../aura51/paint.js';

const smooth = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };

/** Swept tube of oval section through [t, y, s] points; ra(u) is the half-width across, rb(u) the half-depth fore and aft (u = 0..1 along). */
function ovalSweep(K, pts, ra, rb, mat, seg = 16) {
  const C = pts.map((p) => V(...p)), N = C.length, fore = new THREE.Vector3(0, 0, -1);
  const rows = C.map((c, i) => {
    const T = C[Math.min(N - 1, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize();
    const n1 = fore.clone().addScaledVector(T, -fore.dot(T));
    if (n1.lengthSq() < 1e-6) n1.set(0, 1, 0); n1.normalize();
    const n2 = T.clone().cross(n1), u = i / (N - 1), a = ra(u), b = rb(u);
    return Array.from({ length: seg + 1 }, (_, j) => { const w = (j / seg) * Math.PI * 2; return c.clone().addScaledVector(n1, b * Math.cos(w)).addScaledVector(n2, a * Math.sin(w)); });
  });
  return K.grid(rows, mat, { flip: true });
}

/** Plan outline [[t, s], ...] of a top, anticlockwise seen from above from its after starboard corner: after edge at sa, front at sf, half-width hA aft growing to hF forward, corners rounded rA aft and rF forward. */
function outline(sa, sf, hA, hF, rA, rF, n = 6) {
  const hw = (s) => mix(hA, hF, (s - sa) / (sf - sa)), out = [];
  const arc = (ct, cs, r, a0, a1) => { for (let k = 0; k <= n; k++) { const a = mix(a0, a1, k / n); out.push([ct + r * Math.cos(a), cs + r * Math.sin(a)]); } };
  const side = range(sa + rA, sf - rF, 0.5).slice(1, -1);
  arc(hw(sa + rA) - rA, sa + rA, rA, -Math.PI / 2, 0);
  side.forEach((s) => out.push([hw(s), s]));
  arc(hw(sf - rF) - rF, sf - rF, rF, 0, Math.PI / 2);
  arc(-(hw(sf - rF) - rF), sf - rF, rF, Math.PI / 2, Math.PI);
  side.slice().reverse().forEach((s) => out.push([-hw(s), s]));
  arc(-(hw(sa + rA) - rA), sa + rA, rA, Math.PI, 1.5 * Math.PI);
  return out;
}

/** Each point of a closed plan outline moved `d` inwards (anticlockwise outline). */
const inset = (poly, d) => poly.map(([t, s], i) => {
  const a = poly[(i + poly.length - 1) % poly.length], c = poly[(i + 1) % poly.length], dt = c[0] - a[0], ds = c[1] - a[1], l = Math.hypot(dt, ds) || 1;
  return [t - (d * ds) / l, s + (d * dt) / l];
});

// ---------------------------------------------------------------- the arch, the top and its posts

export function buildTop(K, M, C, L) {
  if (L.top.kind === 'hardtop') hardtop(K, M, C, L); else archAndBimini(K, M, C, L);
  // the posts: stainless, on the cockpit sole, with a turned foot
  const { post: [pt, ps] } = L.top, yU = topUnder(L, ps, pt);
  for (const sd of [-1, 1]) {
    K.rod([sd * pt, L.CP, ps], [sd * pt, yU, ps], 0.019, M.steel, { seg: 10 });
    lathe(K, [sd * pt, L.CP, ps], [[0.001, 0], [0.045, 0], [0.045, 0.012], [0.026, 0.03], [0.021, 0.07]], M.steel, 12);
  }
}

/** Height of the underside of the top's frame at s, t (where the posts meet it). */
function topUnder(L, s, t) {
  const T = L.top;
  if (T.kind === 'hardtop') return T.y - 0.045;
  return biminiY(L, s, t / biminiHalf(L, s)) - 0.025;
}

// ---- Oceanis Yacht 54: arch of oval section, canvas bimini aft of it

const biminiFront = (L) => L.arch.s - 0.2;   // tucked under the after edge of the arch's top
function biminiHalf(L, s) {
  const T = L.top, sa = T.aft, sf = biminiFront(L), rA = 0.35, h = mix(T.half[0], T.half[1], (s - sa) / (sf - sa)), d = s - sa;
  return d >= rA ? h : h - rA + Math.sqrt(Math.max(0, rA * rA - (rA - d) ** 2));   // the after corners rounded
}
/** Height of the canvas at s, at f = t / half-width: lying on the arch forward, a slight sag, the edges curving down. */
function biminiY(L, s, f) {
  const T = L.top, sa = T.aft, u = clamp((s - sa) / (biminiFront(L) - sa), 0, 1);
  const crown = mix(T.y, L.arch.top - 0.035, u) - 0.03 * Math.sin(Math.PI * u);
  return crown - 0.09 * (Math.max(0, Math.abs(f) - 0.75) / 0.25) ** 2;
}

function archAndBimini(K, M, C, L) {
  const A = L.arch, T = L.top;
  // ---- the arch: one sweep from the port foot over the top to the starboard foot
  const sF = A.foot, tf = L.half(sF) - 0.17, yf = L.roofY(sF, tf) - 0.03, ts = tf - 0.27, R = 0.32, yc = A.top - 0.085;
  const half = [[0, yc, A.s]];
  for (const t of [0.3, 0.6, 0.85]) half.push([t * (ts - R), yc - 0.012 * t * t, A.s]);
  for (const a of [75, 55, 35, 15, 0]) { const r = (a * Math.PI) / 180; half.push([ts - R + R * Math.cos(r), yc - R + R * Math.sin(r), A.s + 0.02 * (1 - a / 75)]); }
  const yk = yc - R;
  for (const u of [0.25, 0.5, 0.75]) half.push([mix(ts, tf, u), mix(yk, yf + 0.08, u), mix(A.s + 0.02, sF - 0.01, u ** 0.85)]);
  half.push([tf, yf + 0.08, sF - 0.01], [tf, yf, sF]);
  const path = [...half.slice().reverse().map(([t, y, s]) => [-t, y, s]), ...half.slice(1)], n = path.length - 1, mid = n / 2;
  // section: deep and flat across the top (the bimini lies on it), slimmer in the legs, flared at the feet
  const k = (u) => Math.abs(u * n - mid) / mid;            // 0 at the middle of the top, 1 at the feet
  const ra = (u) => { const x = k(u); return x < 0.3 ? 0.085 : x < 0.6 ? mix(0.085, 0.1, smooth((x - 0.3) / 0.3)) : x < 0.82 ? 0.1 : mix(0.1, 0.14, smooth((x - 0.82) / 0.18)); };
  const rb = (u) => { const x = k(u); return x < 0.3 ? 0.27 : x < 0.55 ? mix(0.27, 0.17, smooth((x - 0.3) / 0.25)) : x < 0.85 ? 0.17 : mix(0.17, 0.26, smooth((x - 0.85) / 0.15)); };
  ovalSweep(K, path, ra, rb, M.gel, 20);
  // mainsheet: two blocks on the top of the arch, either side of the middle (the sheet is double-ended, CRUISING WORLD)
  for (const sd of [-1, 1]) {
    lathe(K, [sd * 0.25, A.top - 0.01, A.s], [[0.001, 0], [0.05, 0], [0.05, 0.015], [0.02, 0.03]], M.steel, 12);
    bar(K, [sd * 0.25, A.top + 0.02, A.s], [sd * 0.25, A.top + 0.1, A.s], 0.035, 0.07, C.black, 0.012);
  }

  // ---- the bimini
  const sa = T.aft, sf = biminiFront(L), [ws, wt] = T.win, wW = 0.3, wL = 0.21;
  const fw = (t) => t / biminiHalf(L, ws);
  const ss = [...new Set([sa, sa + 0.01, sa + 0.04, sa + 0.09, sa + 0.16, sa + 0.25, sa + 0.35, ...range(sa + 0.35, sf, 0.3), ws - wL, ws + wL].map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
  const fs = [...new Set([...range(-1, 1, 0.1), ...[wt - wW, wt + wW].flatMap((t) => [fw(t), -fw(t)])].map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
  const P = (s, f, dy = 0) => V(f * biminiHalf(L, s), biminiY(L, s, f) + dy, s);
  const G = (dy) => ss.map((s) => fs.map((f) => P(s, f, dy)));
  const win = (i, j) => { const s = (ss[i] + ss[i + 1]) / 2, t = Math.abs((fs[j] + fs[j + 1]) / 2) * biminiHalf(L, ws); return Math.abs(s - ws) < wL && Math.abs(t - wt) < wW; };
  K.grid(G(0), C.canvas, { face: [0, 1, 0], only: (i, j) => !win(i, j) });
  K.grid(G(-0.006), C.canvasLight, { face: [0, -1, 0], only: (i, j) => !win(i, j) });
  K.grid(G(-0.003), M.glass, { only: win });
  // the valance round the sides and the after edge, canvas outside, the light lining in
  const last = ss.length - 1, nf = fs.length - 1;
  const rim = (d) => [...ss.map((s, i) => [last - i, 0]), ...fs.slice(1, -1).map((f, j) => [0, j + 1]), ...ss.map((s, i) => [i, nf])].map(([i, j]) => {
    const p = P(ss[i], fs[j]), out = [p.x, p.y, -p.z];
    if (j === 0 || j === nf) out[0] -= Math.sign(out[0]) * d;
    if (i === 0) out[2] += d;
    return out;
  });
  const down = (r) => r.map(([t, y, s]) => [t, y - 0.07, s]), r0 = rim(0), r1 = rim(0.005);
  K.band(r0, down(r0), C.canvas, { face: [0, 0, 1] });
  K.band(r1, down(r1), C.canvasLight, { face: [0, 0, -1] });
  // the frame under the canvas: bows across, a tube along each side, the after bow
  const bow = (s, r = 0.013) => tube(K, range(-0.97, 0.97, 0.097).map((f) => { const p = P(s, f, -0.025); return [p.x, p.y, -p.z]; }), r, M.steel, { seg: 6 });
  [sa + 0.4, T.post[1], mix(T.post[1], sf, 0.5), sf - 0.05].forEach((s) => bow(s));
  for (const sd of [-1, 1]) tube(K, ss.filter((s) => s >= sa + 0.2).map((s) => { const p = P(s, sd * 0.97, -0.025); return [p.x, p.y, -p.z]; }), 0.013, M.steel, { seg: 6 });
}

// ---- Oceanis Yacht 60: one-piece composite top with a canvas sliding roof

function hardtop(K, M, C, L) {
  const A = L.arch, T = L.top, yT = T.y, [l0, l1] = A.leg, sa = T.aft, sf = l1 + 0.06, [hA, hF] = T.half;
  const out = outline(sa, sf, hA, hF, 0.45, 0.14), n = out.length;
  // the canvas roof: an opening in the frame, the rail round it `T.rail` wide
  const hi = hA - T.rail, h0 = sa + 0.16, h1 = l0 - 0.05, hole = rr(-hi, hi, h0, h1, 0.1, 4);
  slab(K, out, yT - 0.1, yT, M.gel, 0.02, { holes: [hole] });
  // the deep fascia round the edge: full depth along the sides and across the front (the top of the arch), a wedge at the after end
  const D = (s) => mix(0.1, T.fascia, smooth((s - sa) / 0.9));
  const loop = [...out, out[0]], inn = [...inset(out, 0.05), inset(out, 0.05)[0]];
  const at = (p, y) => [p[0], y, p[1]];
  K.band(loop.map((p) => at(p, yT - 0.02)), loop.map((p) => at(p, yT - D(p[1]))), M.gel, { face: [0, 0, -1] });
  K.band(loop.map((p) => at(p, yT - D(p[1]))), inn.map((p) => at(p, yT - D(p[1]))), M.gel, { face: [0, -1, 0] });
  K.band(inn.map((p) => at(p, yT - D(p[1]))), inn.map((p) => at(p, yT - 0.095)), M.gel, { face: [0, 0, 1] });
  // a dark slot along each side of the fascia (the builder's side photographs show one)
  const gs = range(sa + 1.1, sf - 0.45, 0.5);
  for (const sd of [-1, 1]) {
    const h = (s) => sd * (mix(hA, hF, (s - sa) / (sf - sa)) + 0.002);
    K.band(gs.map((s) => [h(s), yT - 0.13, s]), gs.map((s) => [h(s), yT - 0.155, s]), C.black, { face: [sd, 0, 0] });
  }
  // the canvas: grey on top with the seams of the sliding panels, a light lining underneath
  const cs = range(h0 - 0.03, h1 + 0.03, 0.25), ct = range(-hi - 0.03, hi + 0.03, 0.2);
  K.grid(cs.map((s) => ct.map((t) => V(t, yT - 0.03, s))), C.canvas, { face: [0, 1, 0] });
  K.grid(cs.map((s) => ct.map((t) => V(t, yT - 0.035, s))), C.canvasLight, { face: [0, -1, 0] });
  for (const s of range(h0 + 0.45, h1 - 0.3, 0.45)) K.box(-hi, hi, s - 0.008, s + 0.008, yT - 0.031, yT - 0.026, C.welt);
  // a stainless cross bar under the canvas between the posts' heads
  K.rod([-hi - 0.02, yT - 0.06, T.post[1]], [hi + 0.02, yT - 0.06, T.post[1]], 0.018, M.steel, { seg: 8 });

  // the legs: upright blades on the after end of the coachroof, flush with the fascia, a grab handle outboard;
  // aft of each a triangle of tinted glass in a white frame, cantilevered from the leg
  const tl = A.t, yR = L.roofY(l0, tl);
  for (const sd of [-1, 1]) {
    K.rbox(sd * (tl - 0.07), sd * (tl + 0.07), l0, l1, L.roofY(l1, tl) - 0.03, yT - 0.06, M.gel, 0.05);
    const o = sd * (tl + 0.07);
    tube(K, [[o, 2.48, A.s - 0.02], [o + sd * 0.05, 2.5, A.s - 0.02], [o + sd * 0.05, 2.74, A.s - 0.02], [o, 2.76, A.s - 0.02]], 0.011, M.steel, { seg: 6, bend: 0.03 });
    const b = l0 - 0.6, apex = yR + 0.62;
    plate(K, [[b + 0.06, yR + 0.04], [l0, yR + 0.04], [l0, apex - 0.06]], sd * (tl - 0.006), sd * (tl + 0.006), M.hullGlass);
    bar(K, [sd * tl, yR + 0.02, b - 0.02], [sd * tl, yR + 0.02, l0 + 0.01], 0.1, 0.05, M.gel, 0.015);
    bar(K, [sd * tl, yR, b - 0.03], [sd * tl, apex + 0.02, l0 + 0.01], 0.1, 0.06, M.gel, 0.015);
  }
  // the mainsheet: two blocks on the front of the top, either side of the middle
  for (const sd of [-1, 1]) {
    lathe(K, [sd * 0.25, yT - 0.005, A.s], [[0.001, 0], [0.05, 0], [0.05, 0.012], [0.02, 0.025]], M.steel, 12);
    bar(K, [sd * 0.25, yT + 0.015, A.s], [sd * 0.25, yT + 0.075, A.s], 0.035, 0.06, C.black, 0.012);
  }
}

// ---------------------------------------------------------------- sprayhood (an option)

/**
 * Canvas sprayhood over the companionway, from the front of the arch (or of the top) down to the
 * coachroof, on stainless bows, with clear windows in its face and sides. Built in a Kit of its own so
 * that it can be shown or hidden; returns that Kit's build.
 */
export function buildSprayhood(M, C, L) {
  const K = new Kit(); paints(K, C.atlas);
  const hood = new THREE.MeshStandardMaterial({ color: 0x7a7772, roughness: 0.92, side: THREE.DoubleSide, name: `${L.id}-sprayhood` });
  const D = L.hood, A = L.arch, sa = L.top.kind === 'hardtop' ? A.leg[1] + 0.05 : A.s + 0.27;
  const yTop = L.top.kind === 'hardtop' ? L.top.y - L.top.fascia - 0.01 : A.top - 0.08;
  const sb = D.s1, lift = yTop - L.roofY(sa, 0) - 0.01;
  // side profile, foot (f = 0) to the after edge: a raked face, then nearly level back to the arch
  const prof = [[0, 0], [0.04, 0.2], [0.1, 0.42], [0.18, 0.62], [0.3, 0.8], [0.45, 0.91], [0.62, 0.97], [0.8, 0.995], [1, 1]].map(([f, h]) => [mix(sb, sa, f), h]);
  const w = (s) => mix(D.half[1], D.half[0], (s - sb) / (sa - sb)), qs = range(-1, 1, 0.1), Pw = 6;
  const garage = (s, t) => (s < L.TR0 + 2 * L.hatchLen + 0.1 && Math.abs(t) < L.hatchHalf + 0.09 ? 0.07 : 0);   // the hatch's garage under the foot
  const pt = (s, h, q) => { const t = q * w(s), base = L.roofY(s, t) + 0.01 + garage(s, t); return V(t, base + h * lift * Math.pow(1 - Math.abs(q) ** Pw, 1 / Pw), s); };
  const win = (i, j) => { const q = Math.abs((qs[j] + qs[j + 1]) / 2); return (i >= 1 && i <= 3 && (q < 0.27 || (q > 0.33 && q < 0.8))) || (i >= 4 && i <= 5 && q > 0.86 && q < 0.97); };
  const G = prof.map(([s, h]) => qs.map((q) => pt(s, h, q)));
  K.grid(G, hood, { only: (i, j) => !win(i, j) });
  K.grid(G, M.glass, { only: win });
  const row = (k, off = 0.012) => qs.map((q) => { const p = pt(prof[k][0], prof[k][1], q); return [p.x, p.y + off, -p.z]; });
  for (const k of [3, 5, 7]) tube(K, row(k), 0.011, M.steel, { seg: 5 });
  tube(K, row(8, 0.004), 0.016, C.black, { seg: 5 });
  tube(K, row(0, 0.004), 0.014, C.black, { seg: 4 });
  for (const sd of [-1, 1]) tube(K, prof.map(([s, h]) => { const p = pt(s, h, sd); return [p.x, p.y + 0.005, -p.z]; }), 0.012, C.black, { seg: 4 });
  const out = K.build();
  out.group.remove(out.navMesh);
  out.group.name = 'option:sprayhood';
  return out;
}
