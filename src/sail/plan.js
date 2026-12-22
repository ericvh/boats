// A race plan: the quickest way round a laid course for a given boat, by her polars, in the wind there is now.
// Each leg is searched on a grid (A*) with 32 headings, ~11° apart, so it tacks and gybes where it must and goes
// round points of land and shoals. A state is a cell and the tack she is on; a tack or gybe costs time. The wind
// is taken as steady over the course and current is left out (a lake). Rounding sides are not honoured: it goes to each mark.
import { polarSpeed, bestAngles } from './crew.js';

const KN = 0.514444, DEG = Math.PI / 180;
export const PLAN_BOAT = 'mono25_fin', PLAN_NAME = 'Catalina 25, fin keel', PLAN_DRAFT = 1.22;
const TACK = 10, GYBE = 7;      // seconds each costs her (est, a small boat sailed well)

const DIRS = []; for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) { const g = (a, b) => (b ? g(b, a % b) : Math.abs(a)); if ((x || y) && g(x, y) === 1) DIRS.push([x, y]); }   // 32

class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], end = a.pop(); if (a.length) { a[0] = end; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}

/** One leg A→B: { pts: [[x, z]...], time, tacks, gybes } or null where there is no way through. from: where the wind comes from (°), tws in knots. */
export function planLeg(id, A, B, from, tws, depthAt, need = PLAN_DRAFT + 0.6) {
  const d = Math.hypot(B[0] - A[0], B[1] - A[1]), cs = Math.max(20, Math.min(60, d / 120)), pad = Math.max(600, d * 0.5);
  const x0 = Math.min(A[0], B[0]) - pad, z0 = Math.min(A[1], B[1]) - pad, nx = Math.ceil((Math.max(A[0], B[0]) + pad - x0) / cs), nz = Math.ceil((Math.max(A[1], B[1]) + pad - z0) / cs);
  const wet = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) wet[j * nx + i] = depthAt(x0 + i * cs, z0 + j * cs) >= need ? 1 : 0;
  const cell = (q) => [Math.round((q[0] - x0) / cs), Math.round((q[1] - z0) / cs)], [ai, aj] = cell(A), [bi, bj] = cell(B);
  for (const [i, j] of [[ai, aj], [bi, bj]]) for (let r = -1; r <= 1; r++) for (let s = -1; s <= 1; s++) { const k = (j + s) * nx + i + r; if (k >= 0 && k < wet.length) wet[k] = 1; }   // the mark itself, and a start off a dock: let her get there
  const { up, down } = bestAngles(id, tws), moves = DIRS.map(([x, y]) => {
    const twa = (((Math.atan2(x, -y) / DEG - from) % 360) + 540) % 360 - 180, a = Math.abs(twa), v = a < up - 1 || a > Math.max(down + 4, 179) ? 0 : polarSpeed(id, tws, a) * KN;   // no pinching, no running by the lee
    return { x, y, l: Math.hypot(x, y) * cs, v, side: twa < 0 ? 0 : 1, down: a > 90 };
  }).filter((m) => m.v > 0.05);
  const fast = Math.max(...moves.map((m) => m.v)), N = nx * nz, best = new Float64Array(N * 2).fill(Infinity), back = new Int32Array(N * 2).fill(-1), down2 = new Uint8Array(N * 2), H = new Heap();
  const h = (i, j) => (Math.hypot(i - bi, j - bj) * cs) / fast, ok = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && wet[j * nx + i];
  for (const s of [0, 1]) { const k = (aj * nx + ai) * 2 + s; best[k] = 0; H.push(h(ai, aj), k); }
  let end = -1;
  while (H.size) {
    const [f, k] = H.pop(), c = k >> 1, s = k & 1, i = c % nx, j = (c / nx) | 0, t = best[k]; if (f - h(i, j) > t + 1e-6) continue;
    if (i === bi && j === bj) { end = k; break; }
    for (const m of moves) {
      const I = i + m.x, J = j + m.y; if (!ok(I, J)) continue; const n = Math.max(Math.abs(m.x), Math.abs(m.y)); let clear = true; for (let q = 1; q < n && clear; q++) clear = ok(Math.round(i + (m.x * q) / n), Math.round(j + (m.y * q) / n)); if (!clear) continue;
      const K = (J * nx + I) * 2 + m.side, T = t + m.l / m.v + (m.side !== s && t > 0 ? (m.down ? GYBE : TACK) : 0); if (T < best[K]) { best[K] = T; back[K] = k; down2[K] = m.down ? 1 : 0; H.push(T + h(I, J), K); }
    }
  }
  if (end < 0) return null;
  const raw = []; for (let k = end; k >= 0; k = back[k]) raw.push(k); raw.reverse();
  const at = (k) => { const c = k >> 1; return [x0 + (c % nx) * cs, z0 + ((c / nx) | 0) * cs]; }, pts = [A]; let tacks = 0, gybes = 0;
  for (let q = 1; q < raw.length - 1; q++) {        // keep the corners only: where she changes tack, or heading
    const p = at(raw[q - 1]), c = at(raw[q]), n = at(raw[q + 1]), turn = (raw[q] & 1) !== (raw[q + 1] & 1);
    if (turn) { if (down2[raw[q + 1]]) gybes++; else tacks++; }
    if (turn || Math.abs((c[0] - p[0]) * (n[1] - c[1]) - (c[1] - p[1]) * (n[0] - c[0])) > 1e-6) pts.push(c);
  }
  pts.push(B); return { pts, time: best[end], tacks, gybes };
}

/** The whole course from `at` (where she is, or the line), round the marks still to come: { legs, time, tacks, gybes, from, tws, id }. */
export function planCourse(id, at, marks, from, tws, depthAt) {
  const legs = []; let p = at;
  for (const m of marks) { const L = planLeg(id, p, m, from, tws, depthAt); legs.push(L || { pts: [p, m], time: Infinity, tacks: 0, gybes: 0, blocked: true }); p = m; }
  const sum = (k) => legs.reduce((a, L) => a + L[k], 0);
  return { legs, time: sum('time'), tacks: sum('tacks'), gybes: sum('gybes'), from, tws, id };
}
