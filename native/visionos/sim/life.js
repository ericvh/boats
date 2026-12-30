// The sea life, for the native app: the web page's own animals (src/sail/life.js says who turns up and what they do) in their own
// shapes (src/sail/creature-shapes.js). Nothing is drawn here: SeaLife.swift draws them, as src/sail/creatures.js does on the page,
// from what this hands it: each kind's shape once, and every frame where each animal is and how it swims.
//
// A shape is handed over as a mesh and a picture. The page colours each point of a shape; RealityKit's materials take their
// colours from a picture, so each loft of a shape (a grid of points) gets a block of the picture, one texel a point, and the
// colours are blended between the points just as they are on the page.

import { KINDS, whereabouts } from '../../../src/sail/life.js';
import { BUILD, MOST, LONG, SWAY, SPAN, DEEP, FISH, BLOOM, HERD } from '../../../src/sail/creature-shapes.js';
import { settings } from '../../../src/settings.js';

/** The kinds, in the order everything here lists them. */
export const ORDER = Object.keys(MOST);
/** Numbers for each animal in `animals`: x, y, z from the centre asked for; heading, pitch and roll (radians, as creatures.js turns it);
 *  size; then how it swims, as creatures.js gives its shader: phase, how far, how much its back arches, how far an octopus's arms are folded;
 *  which colours (a school's or a bloom's); and the sea's height over it. */
export const STRIDE = 16;
const FIRST = {}; { let at = 0; for (const k of ORDER) { FIRST[k] = at; at += MOST[k]; } }
const TOTAL = ORDER.reduce((n, k) => n + MOST[k], 0), GUTTER = 2;

/** A kind's shape for SeaLife.swift: v, eight numbers a point (x, y, z, its normal, and its texel across and down the picture);
 *  i, the triangles; and the picture, w by h texels of red, green and blue (0..1, as the page's colours are: before the light) and how
 *  much light a point has from above when it is seen through the water (as creatures.js lights what is under). */
function shape(kind) {
  const s = BUILD[kind](), P = s.p, n0 = P.length / 3, normal = new Float64Array(P.length);
  for (let i = 0; i < s.i.length; i += 3) {      // as three.js works the normals out: each face's, weighted by its area, summed at its points
    const [a, b, c] = [s.i[i] * 3, s.i[i + 1] * 3, s.i[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { normal[q] += x; normal[q + 1] += y; normal[q + 2] += z; }
  }
  for (let i = 0; i < n0; i++) { const l = Math.hypot(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]) || 1; normal[i * 3] /= l; normal[i * 3 + 1] /= l; normal[i * 3 + 2] /= l; }
  // the picture: the lofts' blocks one under another, each with a gutter of its own edge round it, so that a smaller copy of the picture does not run them together
  const w = Math.max(...s.lofts.map((l) => l.n + (l.close ? 1 : 0))) + 2 * GUTTER, h = s.lofts.reduce((t, l) => t + l.rows + 2 * GUTTER, 0), rgb = new Float32Array(w * h * 4), v = [], idx = []; let row = 0, top = 0;
  for (const l of s.lofts) {
    const cols = l.n + (l.close ? 1 : 0), from = v.length / 8;
    for (let j = 0; j < l.rows; j++) for (let k = 0; k < cols; k++) { const q = (l.at + j * l.n + (k % l.n)) * 3; v.push(P[q], P[q + 1], P[q + 2], normal[q], normal[q + 1], normal[q + 2], GUTTER + k + 0.5, row + GUTTER + j + 0.5); top = Math.max(top, P[q + 1]); }
    for (let y = 0; y < l.rows + 2 * GUTTER; y++) for (let x = 0; x < w; x++) { const j = Math.min(l.rows - 1, Math.max(0, y - GUTTER)), k = Math.min(cols - 1, Math.max(0, x - GUTTER)), q = (l.at + j * l.n + (k % l.n)) * 3, o = ((row + y) * w + x) * 4; rgb[o] = s.c[q]; rgb[o + 1] = s.c[q + 1]; rgb[o + 2] = s.c[q + 2]; rgb[o + 3] = 0.62 + 0.38 * normal[q + 1]; }
    for (let j = 0; j < l.rows - 1; j++) for (let k = 0; k < cols - 1; k++) { const a = from + j * cols + k, b = a + 1; if (l.flip) idx.push(b, a, a + cols, b + cols, b, a + cols); else idx.push(a, b, a + cols, b, b + cols, a + cols); }
    row += l.rows + 2 * GUTTER;
  }
  const looks = kind === 'fish' ? FISH : kind === 'jellies' ? BLOOM : [[1, 1, 1]];
  return { v: new Float32Array(v), i: new Uint32Array(idx), w, h, rgb, looks: new Float32Array(looks.flat()), top, long: LONG[kind], sway: SWAY[kind] || 0, span: SPAN[kind] || 1, most: MOST[kind], deep: DEEP.has(kind), dry: kind === 'birds', clear: kind === 'jellies' ? 0.62 : 1 };
}

export class Life {
  /** boat, wx: this sail's. sea: who is about (a SeaLife of src/sail/life.js; the menu's Sea life page has it too). say(text, secs): the crew's call. */
  constructor(boat, wx, sea, say) {
    Object.assign(this, { boat, wx, say, sea, animals: new Float32Array(TOTAL * STRIDE), shapes: {}, _w: { h: 0, hd: 0, u: 0, w: 0 }, _wind: [0, 0, 0] });
    /** More animals to draw, as life.js lists its own (groups): the orcas and the megalodon of the hazards. */
    this.more = () => [];
  }
  /** One frame on. busy: something else has the sea to itself (a hazard), and the animals make themselves scarce, as on the page.
   *  night: no birds come, and more squid, as on the page. */
  step(dt, busy = false, night = false) {
    const L = this.sea; L.often = settings.life; if (busy) { L.wait = Math.max(L.wait || 0, 30); for (const g of L.groups) g.gone = true; }
    L.step(dt, this.boat, this.wx, night);
  }
  shape(kind) { return (this.shapes[kind] ||= shape(kind)); }

  /**
   * Where they all are, for a sea drawn round (cx, cz): `animals` is filled, each kind's from its own first place (FIRST), and this returns how
   * many there are of each kind, in ORDER, and then what has happened since it was last asked, nine numbers each: what (0 a whale's blow, 1 a
   * splash), x, y, z from the centre, how it is thrown (a blow: its velocity, m/s; a splash: how fast outwards and upwards, and 0), its size as
   * life.js gives it, and how long it goes on (s).
   */
  now(cx, cz) {
    const { wx, animals: A, boat: b } = this, count = ORDER.map(() => 0), out = [];
    for (const g of [...this.sea.groups, ...this.more()]) {
      const ki = ORDER.indexOf(g.kind); if (ki < 0) continue; const herd = HERD.has(g.kind), still = herd ? wx.water(g.x, g.z, this._w).h : 0, look = g.kind === 'fish' || g.kind === 'jellies' ? g.look || 0 : 0;
      for (const a of g.a) {
        if (count[ki] >= MOST[g.kind]) break; const h = herd ? still : wx.water(a.x, a.z, this._w).h, lift = h * Math.max(0, Math.min(1, a.y > 0 && g.kind === 'birds' ? 1 - a.y / 4 : 1 + a.y / 6)), o = (FIRST[g.kind] + count[ki]++) * STRIDE;
        A[o] = a.x - cx; A[o + 1] = a.y + lift; A[o + 2] = a.z - cz; A[o + 3] = (g.kind === 'squid' ? 180 - a.hd : -a.hd) * (Math.PI / 180); A[o + 4] = a.pitch; A[o + 5] = a.roll; A[o + 6] = a.size;
        A[o + 7] = a.phase % 6283.185; A[o + 8] = a.amp / a.size; A[o + 9] = a.arch; A[o + 10] = a.fold || 0; A[o + 11] = look; A[o + 12] = h;
      }
    }
    // blows and splashes, as creatures.js has them (_events), and the crew's call
    const L = this.sea, wind = wx.wind(b.p[0], b.p[2], 3, this._wind);
    for (const e of L.events) {
      const y = wx.water(e.x, e.z, this._w).h, f = (e.hd * Math.PI) / 180; if (e.first) this.say(`${KINDS[e.kind].name} ${whereabouts(b, e.x, e.z)}.`, 6);
      if (e.is === 'blow') { // a sperm whale's goes forward and to its left
        const sperm = e.kind === 'sperm', nose = (sperm ? 0.47 : 0.3) * KINDS[e.kind].long, on = sperm ? 3.4 : 0, left = sperm ? 2.2 : 0, up = sperm ? 0.7 : 1;
        out.push(0, e.x + Math.sin(f) * nose - cx, y + 0.3 + 0.5 * e.size + (sperm ? 0.7 : 0), e.z - Math.cos(f) * nose - cz, wind[0] * 0.3 + Math.sin(f) * on - Math.cos(f) * left, up * (2.2 + 6 * e.size) * 0.8, wind[2] * 0.3 - Math.cos(f) * on - Math.sin(f) * left, e.size, 0.35 + e.size * 0.7);
      } else if (e.is === 'splash') out.push(1, e.x - cx, y + 0.1, e.z - cz, 1 + e.size * 3, 1.5 + e.size * 6, 0, e.size, 0.3 + e.size * 1.2);
    }
    L.events.length = 0;
    return [...count, ...out];
  }
}

/** What SeaLife.swift needs to know of each kind before it has its shape: [name, the most there can be at once, where its animals begin in `animals`]. */
export const kinds = () => ORDER.map((k) => [k, MOST[k], FIRST[k]]);
