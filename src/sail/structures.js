// Buildings, bridges and lighthouses, put together from a few simple shapes. landmarks.js says what stands where.
//
// A Build gathers triangles, flat shaded and coloured, into one mesh that lies on a chart: x east, z south, y metres above mean
// sea level. Walls marked as glass get their windows from the shader, lit at night. A Build also keeps what the rest of the
// simulator wants of what was built: lamps, where a hull would hit something (solids), where a mast would (decks), and lines for the chart.

const DEG = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t;
export const WHITE = 0xf1efe8, STONE = 0xc9b48c, CONCRETE = 0xb3b0a8, STEEL = 0x8d9499, DARK = 0x3a4046, GLASS = 0x7f98a8, RUST = 0xb1472f, RED = 0xb3281f, ROOF = 0x9a5a3c, COPPER = 0x7fa895;
const LIT = [1, 0.93, 0.78], WARN = [1, 0.08, 0.04];
const srgb = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), rgb = (hex) => [srgb(((hex >> 16) & 255) / 255), srgb(((hex >> 8) & 255) / 255), srgb((hex & 255) / 255)];
/** Triangles [i, j, k] of a simple outline [[x, z], ...] that goes round anticlockwise: ears cut off one at a time. */
export function ears(P) {
  const idx = P.map((_, i) => i), out = [], cross = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); let guard = P.length * P.length + 8;
  while (idx.length > 3 && guard-- > 0) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length]; if (cross(a, b, c) <= 1e-9) continue;
      if (idx.some((p) => p !== a && p !== b && p !== c && cross(a, b, p) > 0 && cross(b, c, p) > 0 && cross(c, a, p) > 0)) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) idx.splice(0, 1);      // an outline that crosses itself: drop a corner and go on
  }
  if (idx.length === 3) out.push(idx); return out;
}

export class Build {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.win = []; this.lamps = []; this.solids = []; this.decks = []; this.lines = []; this.down = 3; this.at(0, 0); this.paint(CONCRETE); }
  /** What follows is given from here: `right` along x, `back` along z, with the front of it facing `heading`; y0 is added to heights. */
  at(x, z, heading = 0, y0 = 0) { this.o = [x, y0, z]; this.c = Math.cos(heading * DEG); this.s = Math.sin(heading * DEG); return this; }
  /** glass: 0 none, 1 rows of windows, 2 a curtain of glass. */
  paint(hex, glass = 0) { this.ink = rgb(hex); this.glass = glass; return this; }
  world([x, y, z]) { return [this.o[0] + x * this.c - z * this.s, this.o[1] + y, this.o[2] + x * this.s + z * this.c]; }

  tri(a, b, c, glass = this.glass) {
    const [p, q, r] = [this.world(a), this.world(b), this.world(c)], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-6) return;
    this.pos.push(...p, ...q, ...r); for (let k = 0; k < 3; k++) { this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.col.push(...this.ink); this.win.push(glass); }
  }
  quad(a, b, c, d, glass) { this.tri(a, b, c, glass); this.tri(a, c, d, glass); }
  /** Something seen from both sides. */
  sheet(a, b, c) { this.tri(a, b, c, 0); this.tri(a, c, b, 0); }
  /** An outline [x, z] carried up from y0 to y1. */
  prism(pts, y0, y1) {
    let area = 0; pts.forEach(([x, z], i) => { const [u, w] = pts[(i + 1) % pts.length]; area += x * w - u * z; }); const P = area > 0 ? pts : [...pts].reverse(), n = P.length;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; this.quad([a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]]); }
    for (const [i, j, k] of ears(P)) this.tri([P[i][0], y1, P[i][1]], [P[k][0], y1, P[k][1]], [P[j][0], y1, P[j][1]], 0);
  }
  box(x, z, w, d, y0, y1) { this.taper(x, z, w, d, w, d, y0, y1); }
  /** A block w by d at the foot and w1 by d1 at the top. */
  taper(x, z, w, d, w1, d1, y0, y1) {
    const f = (a, b, y) => [[x - a / 2, y, z - b / 2], [x + a / 2, y, z - b / 2], [x + a / 2, y, z + b / 2], [x - a / 2, y, z + b / 2]], A = f(w, d, y0), B = f(w1, d1, y1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], B[i], B[j], A[j]); } this.quad(B[3], B[2], B[1], B[0], 0); this.quad(A[0], A[1], A[2], A[3], 0);
  }
  /** Turned on a lathe: [[radius, y], ...] from the bottom up. */
  turned(x, z, prof, n = 20) {
    const p = ([r, y], i) => { const a = (i / n) * 2 * Math.PI; return [x + r * Math.cos(a), y, z + r * Math.sin(a)]; };
    for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < n; i++) this.quad(p(prof[k], i), p(prof[k + 1], i), p(prof[k + 1], i + 1), p(prof[k], i + 1)); const top = prof.at(-1); if (top[0] > 0.01) for (let i = 1; i + 1 < n; i++) this.tri(p(top, 0), p(top, i + 1), p(top, i), 0);
  }
  dome(x, z, r, y0, h = r, n = 24) { this.turned(x, z, Array.from({ length: 9 }, (_, i) => [r * Math.cos((i / 8) * Math.PI / 2), y0 + h * Math.sin((i / 8) * Math.PI / 2)]), n); }
  /** A straight member between two points, w across and h deep. */
  beam(a, b, w, h = w) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-6) return; const flat = Math.hypot(d[0], d[2]), r = flat > l * 0.01 ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0], u = [(r[1] * d[2] - r[2] * d[1]) / l, (r[2] * d[0] - r[0] * d[2]) / l, (r[0] * d[1] - r[1] * d[0]) / l];
    const f = (p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.map((v, k) => v + r[k] * i * w / 2 + u[k] * j * h / 2)), A = f(a), B = f(b);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], A[j], B[j], B[i], 0); } this.quad(A[3], A[2], A[1], A[0], 0); this.quad(B[0], B[1], B[2], B[3], 0);
  }

  lamp(at, o = {}) { this.lamps.push({ at: this.world(at), col: LIT, size: 5, px: 3, on: 1, ...o }); }
  warn(...at) { this.lamp(at, { col: WARN, size: 4, px: 2.6 }); }
  /** Something in the water that a hull would hit: a round of radius r. */
  solid(x, z, r) { const [X, , Z] = this.world([x, 0, z]); this.solids.push([X, Z, r]); }

}

// ------------------------------------------------------------------ things to put up
// Each is built at B.at, its foot at height 0 there and carried B.down below, for ground that falls away. o: what is asked of it.

const KIND = {
  /** A lighthouse h metres to the lamp. flash: [every so many seconds, how many flashes]. bands: colours from the bottom up. */
  lighthouse(B, { h = 20, bands = [WHITE], cap = RED, flash = [10, 1], r = Math.max(1.5, h * 0.1), light = LIT, house = 0 }) {
    const top = h - 1.4, R = (t) => lerp(r, r * 0.68, t); bands.forEach((c, i) => { const a = i / bands.length, b = (i + 1) / bands.length; B.paint(c).turned(0, 0, [[R(a), i ? top * a : -B.down], [R(b), top * b]], 16); });
    B.paint(DARK).turned(0, 0, [[r, top], [r, top + 0.35]], 16); B.paint(0xd9e6ea).turned(0, 0, [[r * 0.5, top + 0.35], [r * 0.5, h + 1]], 12); B.paint(cap).turned(0, 0, [[r * 0.68, h + 1], [0, h + 1 + r * 0.6]], 12);
    if (house) { B.paint(bands[0], 1).box(0, r + house / 2, house, house, -B.down, 5); B.paint(cap).taper(0, r + house / 2, house + 0.6, house + 0.6, 0.2, house * 0.6, 5, 8); }
    B.lamp([0, h, 0], { col: light, size: 9, px: 4.5, flash });
  },
  /** A block of offices: w by d, h high. cap: a pyramid that much higher on top. */
  tower(B, { w = 34, d = w, h = 120, col = GLASS, glass = 2, cap = 0, capCol = DARK }) {
    const top = cap ? h : h * 0.95; B.paint(col, glass).box(0, 0, w, d, -B.down, top); if (cap) B.paint(capCol).taper(0, 0, w, d, 0.6, 0.6, h, h + cap); else B.paint(DARK).box(0, 0, w * 0.6, d * 0.6, top, h); if (h + cap > 110) B.warn(0, h + cap + 1, 0);
  },
  /** A pyramid of offices, as the Transamerica. */
  pyramid(B, { w = 53, h = 260, col = 0xdcd8cc }) { B.paint(col, 1).taper(0, 0, w, w, w * 0.12, w * 0.12, -B.down, h * 0.82); B.paint(0xc9ccd0).taper(0, 0, w * 0.12, w * 0.12, 0.3, 0.3, h * 0.82, h); for (const s of [-1, 1]) B.paint(col).taper(s * w * 0.2, 0, w * 0.1, w * 0.3, w * 0.02, w * 0.1, h * 0.45, h * 0.72); B.warn(0, h + 1, 0); },
  /** A plain round tower or column. bands: colours from the bottom up. */
  column(B, { h = 40, r = 4, r1 = r, bands = [WHITE], lit = false, warn = false }) { bands.forEach((c, i) => { const a = i / bands.length, b = (i + 1) / bands.length; B.paint(c).turned(0, 0, [[lerp(r, r1, a), i ? h * a : -B.down], [lerp(r, r1, b), h * b]], 16); }); if (lit) B.lamp([0, h + 1, 0], { flash: lit }); if (warn) B.warn(0, h + 1, 0); },
  /** A factory chimney, banded red and white at the top. */
  chimney(B, { h = 120, r = 5 }) { KIND.column(B, { h, r, r1: r * 0.55, bands: [CONCRETE, CONCRETE, CONCRETE, RED, WHITE, RED], warn: true }); B.warn(0, h * 0.5, r); },
  /** A radio mast. */
  mast(B, { h = 180 }) { const n = Math.round(h / 22); for (let i = 0; i < n; i++) B.paint(i % 2 ? WHITE : RED).beam([0, i ? (h * i) / n : -B.down, 0], [0, (h * (i + 1)) / n, 0], 2.4); for (const y of [h, h * 0.5]) B.warn(0, y + 1, 0); for (const a of [0, 120, 240]) B.paint(STEEL).beam([0, h * 0.7, 0], [h * 0.45 * Math.sin(a * DEG), 0, h * 0.45 * Math.cos(a * DEG)], 0.3); },
  /** A tower to look out from: a shaft, a pod at `pod`, a spire to h. style: 'needle' (Seattle's, on three waisted legs), 'gold' (Sydney's, a turret on a thin shaft with stays) or 'sky' (Auckland's). */
  needle(B, { h = 184, pod = h * 0.84, r = 20, style = 'needle' }) {
    if (style === 'needle') {
      B.paint(WHITE); for (const a of [30, 150, 270]) { const c = Math.cos(a * DEG), s = Math.sin(a * DEG), m = 12; for (let i = 0; i < m; i++) { const f = (v) => { const y = lerp(-B.down, pod - 5, v), w = 5 + 14 * (2 * v - 1.1) ** 2; return [c * w, y, s * w]; }; B.beam(f(i / m), f((i + 1) / m), 3.2, 4.5); } }
      B.turned(0, 0, [[3.5, -B.down], [3.5, pod - 5]], 10); B.turned(0, 0, [[6, pod - 6], [r, pod - 1], [r, pod + 0.6]], 28); B.paint(0x4b5560, 2).turned(0, 0, [[r * 0.72, pod + 0.6], [r * 0.72, pod + 5]], 28); B.paint(0xe9e2d4).turned(0, 0, [[r * 0.95, pod + 5], [r * 0.5, pod + 9], [1, pod + 13], [0.5, h]], 28);
    } else if (style === 'gold') {
      B.paint(0xd9d6cf).turned(0, 0, [[3.4, -B.down], [3.4, pod - 6]], 12); B.paint(0xc7a54a, 1).turned(0, 0, [[4, pod - 14], [r, pod - 4], [r, pod + 10], [r * 0.6, pod + 16]], 24); B.paint(WHITE).turned(0, 0, [[r * 0.4, pod + 16], [2, pod + 26], [0.7, h]], 12);
      B.paint(STEEL); for (let i = 0; i < 14; i++) { const a = (i / 14) * 360 * DEG; B.beam([14 * Math.cos(a), 0, 14 * Math.sin(a)], [r * 0.7 * Math.cos(a + 1.2), pod - 8, r * 0.7 * Math.sin(a + 1.2)], 0.45); }
    } else {
      B.paint(0xcfcdc6).turned(0, 0, [[7, -B.down], [6, pod - 12]], 16); for (const a of [0, 45, 90, 135, 180, 225, 270, 315]) B.beam([14 * Math.cos(a * DEG), -B.down, 14 * Math.sin(a * DEG)], [5.5 * Math.cos(a * DEG), h * 0.14, 5.5 * Math.sin(a * DEG)], 1.6);
      B.paint(0x9aa4ad, 2).turned(0, 0, [[6.5, pod - 12], [r, pod - 4], [r * 1.08, pod + 12], [r * 0.8, pod + 22], [4, pod + 30]], 24); B.paint(WHITE).turned(0, 0, [[3, pod + 30], [1.6, h * 0.82], [0.5, h]], 10);
    }
    for (const y of [h, pod + 8]) B.warn(0, y + 1, 0);
  },
  /** Three legs leaning in, a waist, three masts: Sutro Tower. */
  lattice(B, { h = 298 }) {
    const P = (a, w, y) => [w * Math.cos(a * DEG), y, w * Math.sin(a * DEG)], legs = [90, 210, 330], w = (v) => 22 + 36 * (2 * v - 1.15) ** 2, top = h * 0.77;
    for (const a of legs) { for (let i = 0; i < 10; i++) { B.paint(i % 2 ? WHITE : RED); B.beam(P(a, w(i / 10), lerp(-B.down, top, i / 10)), P(a, w((i + 1) / 10), lerp(-B.down, top, (i + 1) / 10)), 5); } B.paint(RED).beam(P(a, w(1), top), P(a, w(1), h), 2.2); B.warn(...P(a, w(1), h + 1)); }
    for (const v of [0.25, 0.55, 0.75, 1]) for (let k = 0; k < 3; k++) B.paint(WHITE).beam(P(legs[k], w(v), top * v), P(legs[(k + 1) % 3], w(v), top * v), 3, v > 0.5 ? 6 : 3);
  },
  /** A big wheel, d across, its hub h up. */
  wheel(B, { h = 30, d = 50 }) {
    const r = d / 2, n = 20, P = (i, k = 1) => [r * k * Math.cos((i / n) * 2 * Math.PI), h + r * k * Math.sin((i / n) * 2 * Math.PI), 0]; B.paint(WHITE);
    for (let i = 0; i < n; i++) { B.beam(P(i), P(i + 1), 0.7); B.beam([0, h, 0], P(i), 0.3); B.paint(i % 2 ? 0x2f6fb3 : WHITE).box(P(i)[0], 0, 2, 2, P(i)[1] - 3, P(i)[1] - 0.6); B.paint(WHITE); }
    for (const s of [-1, 1]) for (const x of [-1, 1]) B.beam([x * r * 0.45, -B.down, s * 5], [0, h, s * 1.2], 1.2); B.lamp([0, h, 0], { size: 7 });
  },
  /** A fort: round (wide: its radius), or square with a tower at each corner. keep: a tower that high within. */
  fort(B, { wide = 30, h = 12, round = false, col = STONE, keep = 0 }) {
    B.paint(col); if (round) B.turned(0, 0, [[wide, -B.down], [wide * 0.97, h], [wide * 0.85, h], [wide * 0.85, h - 1.5]], 28);
    else { B.box(0, 0, 2 * wide, 2 * wide, -B.down, h); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.turned(x * wide, z * wide, [[wide * 0.24, -B.down], [wide * 0.22, h * 1.3]], 14); }
    if (keep) B.turned(wide * 0.3, 0, [[wide * 0.22, h - 2], [wide * 0.2, keep], [wide * 0.24, keep], [wide * 0.24, keep + 1.5]], 16);
  },
  /** A small fort on a rock in the water with a round tower at one end: Fort Denison. */
  martello(B, { l = 90, h = 7, tower = 16 }) { B.paint(0xb9a583).prism([[-l / 2, -9], [l * 0.3, -11], [l / 2, -4], [l / 2, 6], [l * 0.25, 11], [-l / 2, 8]], -B.down, h); B.turned(-l * 0.36, 0, [[9, h], [8, tower], [8.6, tower], [8.6, tower + 1.2]], 20); B.paint(WHITE).turned(-l * 0.36, 0, [[1.2, tower], [1, tower + 5]], 8); B.lamp([-l * 0.36, tower + 5, 0], { flash: [4, 1], col: [1, 0.25, 0.15] }); },
  /** A dome on a drum on a hall, with a lantern: h to the top. */
  domed(B, { w = 40, d = 30, h = 50, col = WHITE, dome = COPPER }) {
    const r = Math.min(w, d) * 0.3; B.paint(col, 1).box(0, 0, w, d, -B.down, h * 0.34); B.turned(0, 0, [[r, h * 0.34], [r * 0.95, h * 0.55]], 20); B.paint(dome).dome(0, 0, r, h * 0.55, h * 0.27); B.paint(col).turned(0, 0, [[r * 0.2, h * 0.8], [r * 0.2, h * 0.9], [0, h]], 10);
  },
  /** A church: a nave with a steeple h high at its front. */
  church(B, { w = 14, d = 30, h = 40, col = WHITE, roof = DARK }) {
    const e = h * 0.25, r = h * 0.36; B.paint(col, 1).box(0, 0, w, d, -B.down, e); gable(B, 0, 0, w, d, e, r, roof);
    const s = w * 0.42; B.paint(col).box(0, -d / 2, s, s, -B.down, h * 0.58); B.paint(roof === DARK ? col : roof).taper(0, -d / 2, s * 0.8, s * 0.8, 0.1, 0.1, h * 0.58, h);
  },
  /** A cathedral of buttresses and pinnacles, l long, with a bell tower beside it: Palma's. */
  cathedral(B, { l = 110, w = 40, h = 44, col = 0xd6bd8c }) {
    B.paint(col).box(0, 0, w * 0.55, l, -B.down, h); B.box(0, 0, w, l, -B.down, h * 0.62); gable(B, 0, 0, w * 0.55, l, h, h + 5, 0xb9a070);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const z = -l / 2 + (l * i) / 8; B.paint(col).taper(s * w * 0.5, z, 4, 3.4, 1.2, 1.2, -B.down, h * 0.96); B.beam([s * w * 0.5, h * 0.7, z], [s * w * 0.28, h * 0.86, z], 1.4, 2); }
    for (const s of [-1, 1]) B.taper(s * w * 0.3, -l / 2, 6, 6, 1, 1, -B.down, h + 18); B.box(w * 0.62, -l * 0.18, 11, 11, -B.down, h + 4);
  },
  /** A long building with a pitched roof. tower: [how high, how wide, where along it (-0.5 to 0.5)] for a clock tower. */
  hall(B, { w = 60, d = 20, h = 12, col = STONE, roof = ROOF, tower = null, glass = 1 }) {
    B.paint(col, glass).box(0, 0, w, d, -B.down, h); gable(B, 0, 0, w, d, h, h + Math.min(w, d) * 0.28, roof);
    if (tower) { const [th, tw, at = 0] = tower; B.paint(col).box(at * w, 0, tw, tw, -B.down, th * 0.74); B.box(at * w, 0, tw * 0.8, tw * 0.8, th * 0.74, th * 0.88); B.paint(roof).taper(at * w, 0, tw * 0.8, tw * 0.8, 0.2, 0.2, th * 0.88, th); B.lamp([at * w, th * 0.7, -tw / 2 - 0.4], { size: 4 }); }
  },
  /** The bowl of a stadium, r across the middle. */
  stadium(B, { r = 110, h = 45, col = WHITE }) { B.paint(col).turned(0, 0, [[r * 0.94, -B.down], [r, h * 0.7], [r * 0.93, h], [r * 0.66, h * 0.93], [r * 0.62, h * 0.35]], 36); for (let i = 0; i < 4; i++) B.lamp([r * 0.8 * Math.cos(i * 1.571 + 0.7), h + 2, r * 0.8 * Math.sin(i * 1.571 + 0.7)], { size: 8 }); },
  /** A container crane, its boom up. */
  crane(B, { h = 70, col = 0xd9762a }) {
    const w = 26, d = 30; B.paint(col); for (const x of [-1, 1]) for (const z of [-1, 1]) B.beam([x * w / 2, -B.down, z * d / 2], [x * w / 2, h * 0.62, z * d / 2], 2.2); for (const x of [-1, 1]) { B.beam([x * w / 2, h * 0.62, -d / 2 - 4], [x * w / 2, h * 0.62, d / 2 + 22], 2.4); B.beam([x * w / 2, h * 0.3, -d / 2], [x * w / 2, h * 0.3, d / 2], 1.6); }
    for (const z of [-1, 1]) B.beam([-w / 2, h * 0.62, z * d / 2], [w / 2, h * 0.62, z * d / 2], 2); B.beam([0, h * 0.62, -d / 2], [0, h, -d / 2 + 4], 2.6); B.beam([0, h * 0.62, -d / 2 - 2], [0, h * 1.45, -d / 2 - 22], 2.6, 3); B.beam([0, h, -d / 2 + 4], [0, h * 1.3, -d / 2 - 15], 0.6); B.beam([0, h, -d / 2 + 4], [0, h * 0.62, d / 2 + 20], 0.6); B.warn(0, h * 1.46, -d / 2 - 22);
  },
  /** A lighthouse that is a cottage on legs in the water: Thomas Point Shoal, Bean Rock. */
  screwpile(B, { h = 13, col = WHITE, roof = RED, flash = [5, 1] }) {
    B.paint(DARK); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI; B.beam([7 * Math.cos(a), -B.down, 7 * Math.sin(a)], [5 * Math.cos(a), 5.5, 5 * Math.sin(a)], 0.6); }
    B.paint(col, 1).turned(0, 0, [[6.2, 5.5], [6.2, 9.5]], 6); B.paint(roof).turned(0, 0, [[7, 9.5], [2, 11.5]], 6); B.paint(DARK).turned(0, 0, [[1.5, 11.5], [1.5, h + 1], [0, h + 2]], 8); B.lamp([0, h, 0], { size: 8, px: 4, flash });
  },
  /** A concert hall under white shells, on a podium by the water: Sydney's. */
  opera(B, { col = 0xf0ebdd }) {
    B.paint(0xb79f8c).box(0, 10, 118, 186, -B.down, 6); B.box(0, -70, 70, 40, -B.down, 6);
    /** One shell: a pointed arch w wide and h high at its mouth, drawn back l to a point on the podium. dir: +1 its mouth to the front. */
    const shell = (x, z, w, h, l, dir, lean = 0.25) => { const n = 7, m = 8, P = (s, u) => [x + (w / 2) * s * u, 6 + h * Math.pow(s, 0.75) * (1 - Math.pow(Math.abs(u), 1.8)), z - dir * (l * (s - 1) + lean * h * Math.pow(s, 2) * (1 - Math.abs(u)))]; for (let i = 0; i < n; i++) for (let j = -m; j < m; j++) B.quad(P(i / n, j / m), P((i + 1) / n, j / m), P((i + 1) / n, (j + 1) / m), P(i / n, (j + 1) / m)); };
    B.paint(col); for (const [x, k] of [[-30, 1], [30, 0.88]]) { shell(x, -52 * k, 44 * k, 61 * k, 62 * k, 1); shell(x, -6 * k, 40 * k, 50 * k, 44 * k, 1); shell(x, 30 * k, 34 * k, 36 * k, 34 * k, 1); shell(x, 76 * k, 38 * k, 46 * k, 48 * k, -1); }
    shell(-4, 92, 22, 22, 26, -1); B.lamp([0, 8, -80], { size: 6 });
  },
  /** A tower of two white legs that meet, with a sail of ribs between them: Portsmouth's Spinnaker. */
  sailTower(B, { h = 170 }) {
    B.paint(WHITE); const m = 14, bow = (v) => 26 * Math.sin(v * Math.PI) ** 0.8; for (const s of [-1, 1]) B.beam([s * 10, -B.down, 8], [0, h * 0.72, 0], 4.5); B.beam([0, h * 0.72, 0], [0, h, 0], 2.2);
    for (let i = 0; i < m; i++) { const f = (v) => [0, lerp(8, h * 0.88, v), -bow(v)]; B.beam(f(i / m), f((i + 1) / m), 2); B.beam(f((i + 1) / m), [0, f((i + 1) / m)[1], 0], 0.8); } B.paint(GLASS, 2).box(0, -3, 12, 12, h * 0.58, h * 0.66); B.warn(0, h + 1, 0);
  },
  /** A wind turbine: hub at h. */
  turbine(B, { h = 90 }) { B.paint(WHITE).turned(0, 0, [[2.6, -B.down], [1.5, h]], 14); B.box(0, 0.8, 3.4, 9, h - 1.6, h + 2); for (const a of [20, 140, 260]) { const c = Math.cos(a * DEG), s = Math.sin(a * DEG), l = h * 0.6; B.beam([0, h, -4.2], [l * s * 0.5, h + l * c * 0.5, -4.4], 2.6, 0.5); B.beam([l * s * 0.5, h + l * c * 0.5, -4.4], [l * s, h + l * c, -4.6], 1.4, 0.3); } B.warn(0, h + 3, 0); },
};
/** A pitched roof over a block w by d whose walls end at e: the ridge at r, along the longer side. */
function gable(B, x, z, w, d, e, r, col) {
  B.paint(col); const q = [[x - w / 2, e, z - d / 2], [x + w / 2, e, z - d / 2], [x + w / 2, e, z + d / 2], [x - w / 2, e, z + d / 2]];
  if (d >= w) { const a = [x, r, z - d / 2], b = [x, r, z + d / 2]; B.quad(q[1], q[2], b, a, 0); B.quad(q[3], q[0], a, b, 0); B.tri(q[0], q[1], a, 0); B.tri(q[2], q[3], b, 0); } else { const a = [x - w / 2, r, z], b = [x + w / 2, r, z]; B.quad(q[0], q[1], b, a, 0); B.quad(q[2], q[3], a, b, 0); B.tri(q[1], q[2], b, 0); B.tri(q[3], q[0], a, 0); }
}
/** The kinds of thing there are, and what each is called: the first few are the ones a visitor can put up (designer.js). */
export const KINDS = KIND;

// ------------------------------------------------------------------ bridges

/**
 * A bridge between two points of the chart, [x, z], a and b being the towers, the abutments of the arch or the ends of the main span.
 * kind: 'suspension', 'stayed', 'arch' (steel, the road hung from it), 'under' (the arch below the road), 'truss' or 'beam'.
 * deck: height of the road at the middle. clear: height a mast can be there. top: how high the towers or the arch reach. ends: where the
 * road comes to ground, each [x, z] (or null), and lands: how high. side: length of the side spans. step: from pier to pier of the approaches. ground: (x, z) to height, for the piers.
 */
export function bridge(B, { kind = 'suspension', a, b, deck = 60, clear = deck - 5, top = 150, width = 25, colour = STEEL, pier = CONCRETE, side = 0, ends = [null, null], lands = [12, 12], step = 60, one = false, pylons = 0, ground = () => -8 }) {
  B.at(0, 0); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], P = (t, y, off = 0) => [a[0] + u[0] * t + n[0] * off, y, a[1] + u[1] * t + n[1] * off], half = width / 2;
  // the road: from one landing, over the side span, the main one and the other side span, to the other landing
  const road = [[...(ends[0] || [P(-side - (deck - lands[0]) * 14, 0)[0], P(-side - (deck - lands[0]) * 14, 0)[2]]), lands[0]], [P(-side, 0)[0], P(-side, 0)[2], deck - Math.min(8, deck * 0.1)], [a[0], a[1], deck - Math.min(3, deck * 0.05)], [P(L / 2, 0)[0], P(L / 2, 0)[2], deck], [b[0], b[1], deck - Math.min(3, deck * 0.05)], [P(L + side, 0)[0], P(L + side, 0)[2], deck - Math.min(8, deck * 0.1)], [...(ends[1] || [P(L + side + (deck - lands[1]) * 14, 0)[0], P(L + side + (deck - lands[1]) * 14, 0)[2]]), lands[1]]];
  const thick = Math.max(1.5, Math.min(8, deck - clear)), line = []; let since = 0;
  for (let i = 0; i + 1 < road.length; i++) {
    const [x0, z0, y0] = road[i], [x1, z1, y1] = road[i + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 1) continue; const k = Math.max(1, Math.round(l / 60)), out = i === 0 || i === road.length - 2;
    for (let j = 0; j < k; j++) { const p = (t, d) => [lerp(x0, x1, t), lerp(y0, y1, t) - d, lerp(z0, z1, t)], q = thick / 2; B.paint(out && kind !== 'truss' ? pier : colour).beam(p(j / k, q), p((j + 1) / k, q), width, thick); }
    B.decks.push([x0, z0, x1, z1, half, y0 - thick, y1 - thick]); if (!line.length) line.push([x0, z0]); line.push([x1, z1]);
    if (out) for (let t = i ? step * 0.6 : step * 0.4; t < l; t += step) { const x = lerp(x0, x1, t / l), z = lerp(z0, z1, t / l), y = lerp(y0, y1, t / l) - thick, g = ground(x, z); if (y - g < 2) continue; for (const s of [-1, 1]) B.paint(pier).beam([x + n[0] * s * half * 0.6, g - 3, z + n[1] * s * half * 0.6], [x + n[0] * s * half * 0.6, y, z + n[1] * s * half * 0.6], Math.max(2, width * 0.12)); B.solids.push([x, z, Math.max(2.5, half * 0.75)]); }
  }
  B.lines.push(line);
  const foot = (t, w = Math.max(5, width * 0.22), y = 5) => { for (const s of [-1, 1]) { B.paint(pier); const q = P(t, 0, s * half); B.turned(q[0], q[2], [[w, Math.min(-3, ground(q[0], q[2])) - 3], [w, y]], 14); B.solids.push([q[0], q[2], w]); } B.solids.push([P(t, 0)[0], P(t, 0)[2], half]); };
  const cable = (t0, y0, t1, y1, sag, w = 1, m = 24) => { for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const f = (v) => P(lerp(t0, t1, v), lerp(y0, y1, v) - 4 * sag * v * (1 - v), s * half); B.beam(f(i / m), f((i + 1) / m), w); } };
  const onRoad = (t) => (t < 0 || t > L ? lerp(road[2][2], road[1][2], side ? Math.min(1, (t < 0 ? -t : t - L) / side) : 0) : lerp(road[2][2], deck, 1 - Math.abs(1 - (2 * t) / L)));
  if (kind === 'suspension') {
    for (const t of [0, L]) { foot(t); const leg = Math.max(3, width * 0.2); for (const s of [-1, 1]) B.paint(colour).beam(P(t, 5, s * half), P(t, top, s * half), leg, leg * 0.8); for (const y of [deck - thick - 1, lerp(deck, top, 0.35), lerp(deck, top, 0.68), top - 2]) B.beam(P(t, y, -half), P(t, y, half), leg * 0.8, leg); B.warn(...P(t, top + 2)); }
    const low = deck + 4; cable(0, top, L, top, top - low); for (const [t0, t1] of [[-side, 0], [L + side, L]]) if (side) cable(t0, onRoad(t0), t1, top, (top - deck) * 0.12, 1, 8);
    const m = Math.round(L / 28); for (let i = 1; i < m; i++) for (const s of [-1, 1]) { const v = i / m, y = top - 4 * (top - low) * v * (1 - v); B.beam(P(v * L, onRoad(v * L), s * half), P(v * L, y, s * half), 0.35); }
    if (side) for (const [t0, d] of [[0, -1], [L, 1]]) for (let q = 28; q < side - 10; q += 28) for (const s of [-1, 1]) { const v = q / side, y = lerp(top, onRoad(d * side + t0), v) - 4 * (top - deck) * 0.12 * v * (1 - v), x = t0 + d * q; if (y > onRoad(x) + 1) B.beam(P(x, onRoad(x), s * half), P(x, y, s * half), 0.35); }
  } else if (kind === 'stayed') {
    for (const t of one ? [0] : [0, L]) { foot(t); const leg = Math.max(3.5, width * 0.16); for (const s of [-1, 1]) { B.paint(pier).beam(P(t, 3, s * half * 0.8), P(t, deck, s * (half + leg / 2)), leg); B.beam(P(t, deck, s * (half + leg / 2)), P(t, top, 0), leg); } B.warn(...P(t, top + 2)); B.paint(colour);
      for (const d of [-1, 1]) for (let i = 1; i <= 12; i++) { const reach = (d > 0) === (t === 0) ? (one ? L : L / 2) : Math.max(side, L * 0.4), x = t + d * reach * (i / 12) * 0.97; for (const s of [-1, 1]) B.beam(P(x, onRoad(x), s * half), P(t, lerp(deck + (top - deck) * 0.45, top - 3, i / 12), 0), 0.4); } }
  } else if (kind === 'arch') {      // two trussed ribs, deep at the ends, with the road hung from them and running through
    const m = 28, base = Math.min(12, deck * 0.25), lo = (v) => base + (top * 0.88 - base) * 4 * v * (1 - v), hi = (v) => lerp(deck + 9, top, Math.pow(4 * v * (1 - v), 0.8)); B.paint(colour);
    for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const v = i / m, w = (i + 1) / m, p = (x, y) => P(x * L, y, s * half); B.beam(p(v, lo(v)), p(w, lo(w)), 2.2, 2.6); B.beam(p(v, hi(v)), p(w, hi(w)), 2, 2.2); B.beam(p(v, lo(v)), p(v, hi(v)), 1); B.beam(i < m / 2 ? p(v, hi(v)) : p(w, hi(w)), i < m / 2 ? p(w, lo(w)) : p(v, lo(v)), 1); const y = lo(v), r = onRoad(v * L); if (i && y > r) B.beam(p(v, r), p(v, y), 0.7); else if (i) B.beam(p(v, y), p(v, r), 0.9); }
    for (let i = 1; i < m; i++) { const v = i / m; B.beam(P(v * L, hi(v), -half), P(v * L, hi(v), half), 1); if (lo(v) > deck + 7) B.beam(P(v * L, lo(v), -half), P(v * L, lo(v), half), 1); } B.warn(...P(L / 2, top + 2));
    if (pylons) for (const t of [-14, L + 14]) for (const sd of [-1, 1]) { const q = P(t, 0, sd * (half + 3)); B.at(q[0], q[2], Math.atan2(u[0], -u[1]) / DEG).paint(0xcbbd9f).taper(0, 0, 13, 22, 9, 16, Math.min(-3, ground(q[0], q[2])) - 3, pylons); B.at(0, 0); B.solids.push([q[0], q[2], 12]); }
  } else if (kind === 'under') {
    const m = 24, base = 4, y = (v) => base + (deck - thick - 1 - base) * (1 - Math.pow(Math.abs(2 * v - 1), 2)); B.paint(colour); for (let i = 0; i < m; i++) for (const s of [-0.6, 0.6]) { const v = i / m, w = (i + 1) / m; B.beam(P(v * L, y(v), s * half), P(w * L, y(w), s * half), Math.max(2, width * 0.15), Math.max(3, L * 0.012)); if (i && deck - thick - y(v) > 3) B.beam(P(v * L, y(v), s * half), P(v * L, onRoad(v * L) - thick, s * half), 1.4); } foot(0); foot(L);
  } else if (kind === 'beam') { foot(0); foot(L); for (const t of [0, L]) for (const sd of [-1, 1]) B.paint(pier).beam(P(t, 4, sd * half * 0.6), P(t, onRoad(t) - thick, sd * half * 0.6), Math.max(2, width * 0.12));
  } else if (kind === 'truss') {      // over the road, deepest at the two main piers
    for (const t of [0, L]) { foot(t); for (const s of [-1, 1]) B.paint(pier).beam(P(t, 4, s * half * 0.8), P(t, onRoad(t) - thick, s * half * 0.8), Math.max(3, width * 0.16)); } const S = Math.max(side, L * 0.4), all = L + 2 * S, m = Math.round(all / 14), h = (t) => { const d = Math.min(Math.abs(t), Math.abs(t - L)) / (L / 2); return deck + (top - deck) * (0.45 + 0.55 * Math.max(0, 1 - d) ** 1.4) * Math.min(1, Math.max(0.05, Math.min(t + S, L + S - t) / (S * 0.5))); }; B.paint(colour);
    for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const t = -S + (all * i) / m, w = -S + (all * (i + 1)) / m; B.beam(P(t, h(t), s * half), P(w, h(w), s * half), 1.3); B.beam(P(t, onRoad(t), s * half), P(t, h(t), s * half), 0.7); B.beam(i % 2 ? P(t, onRoad(t), s * half) : P(t, h(t), s * half), i % 2 ? P(w, h(w), s * half) : P(w, onRoad(w), s * half), 0.7); }
  }
}

/** A dam across a lake from a to b ([x, z]): its top `top` above the water, `thick` through. */
export function dam(B, { a, b, top = 22, thick = 26, deep = 40 }) {
  B.at(0, 0).paint(0xbdb7a8).beam([a[0], (top - deep) / 2, a[1]], [b[0], (top - deep) / 2, b[1]], thick, top + deep); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / (thick * 0.7));
  for (let i = 0; i <= n; i++) B.solids.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), thick * 0.6]); for (const f of [0.42, 0.5, 0.58]) B.box(lerp(a[0], b[0], f), lerp(a[1], b[1], f), 9, 9, top, top + 7); B.lines.push([a, b]);
}
