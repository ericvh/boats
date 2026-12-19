// Performance cat 46 finishes.
//
// Colours were measured on the builder's photographs of hull no. 1, Hello World: the median
// of a patch of each surface, corrected against a white surface in the same frame, then
// averaged over the frames listed in NOTES.md. They are colour values only: every texture and
// pattern below is drawn procedurally, none is a photograph, and the textile patterns are
// generic stripes and waves, not copies of the real fabrics.

import * as THREE from 'three';
import { rng, tex } from '../../materials.js';

export const PHOTO = {
  veneer: '#7c5240',        // dark brown, upright straight grain (daylight #744a3c, lamplight #8c614b)
  veneerDark: [44, 24, 16], veneerLight: [176, 130, 104],
  sole: '#a27e62',          // mid oak planks: #96705d to #957e6e
  nosing: '#8a5a3a',        // solid edge of the stair treads
  table: '#7d4f3c',         // small saloon table, redder than the veneer
  sofa: '#cdbba8',          // warm grey linen: #d2bdad, #c3b3a3, #d3c7c0
  deckCushion: '#c8bdb1',   // taupe-grey deck upholstery: #bfb4af to #ebeae8
  teak: '#b5987f', caulk: '#453b35', // synthetic teak and its dark seams
  grate: '#9a989b',
  navy: '#24345c', wave: '#263c62', waveLine: '#5b7cab', mustard: '#b48a35', paleBlue: '#97a2b4',
  knit: '#e8e0d8', throwNavy: '#33384f', bedThrow: '#d0bda6', bedStripe: '#8d7663', cover: '#eeecea',
  antifoul: '#16244a',      // navy
  canvas: '#3b3f48',        // charcoal sail bag
  headliner: '#f3f0ea',
  net: '#1f2327',
  blind: '#efece5', towelBlue: '#7d929c', towelGrey: '#6f7377', portThrow: '#ece8df', charcoal: '#3a3b3f',
};

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/** Cloth: fine two-tone speckle over a base colour. */
const cloth = (base, seed, contrast) => (g, n) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) {
    const v = (r() - 0.5) * 2 * contrast;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(x, y, 2, 2);
  }
};

/** Veneer: straight, upright, fairly even grain. */
const veneer = (g, n) => {
  const r = rng(31);
  g.fillStyle = PHOTO.veneer; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 22; k++) { g.fillStyle = rgba(r() < 0.55 ? PHOTO.veneerDark : PHOTO.veneerLight, 0.04 + r() * 0.06); g.fillRect(r() * n, 0, 6 + r() * 26, n); }
  for (let k = 0; k < 1700; k++) {
    g.fillStyle = r() < 0.6 ? rgba(PHOTO.veneerDark, 0.06 + r() * 0.16) : rgba(PHOTO.veneerLight, 0.05 + r() * 0.12);
    const x = r() * n, y = r() * n, h = n * (0.12 + r() * 0.6);
    g.fillRect(x, y, 1, h); if (y + h > n) g.fillRect(x, 0, 1, y + h - n);
  }
};

const boards = (hex, seed, seam, across = 4) => (g, n) => {
  const r = rng(seed), w = n / across, v0 = parseInt(hex.slice(1), 16), ch = [(v0 >> 16) & 255, (v0 >> 8) & 255, v0 & 255];
  for (let i = 0; i < across; i++) {
    const v = 0.93 + r() * 0.12;
    g.fillStyle = `rgb(${ch.map((x) => Math.min(255, Math.round(x * v)))})`; g.fillRect(i * w, 0, w + 1, n);
    for (let k = 0; k < 90; k++) {
      g.fillStyle = `rgba(${r() < 0.6 ? '74,48,30' : '255,236,212'},${0.04 + r() * 0.08})`;
      g.fillRect(i * w + r() * w, r() * n, 1 + r() * 2, n * (0.2 + r() * 0.6));
    }
    g.fillStyle = seam; g.fillRect(i * w, 0, 1.5, n); g.fillRect(i * w, n * ((i * 0.37) % 1), w, 1.5);
  }
};

/** Synthetic teak: narrow strakes with dark caulking. */
const teak = (g, n) => {
  const r = rng(12), k = 8, w = n / k, v0 = parseInt(PHOTO.teak.slice(1), 16), ch = [(v0 >> 16) & 255, (v0 >> 8) & 255, v0 & 255];
  for (let i = 0; i < k; i++) {
    const v = 0.96 + r() * 0.07;
    g.fillStyle = `rgb(${ch.map((x) => Math.round(x * v))})`; g.fillRect(i * w, 0, w + 1, n);
    for (let j = 0; j < 40; j++) { g.fillStyle = `rgba(${r() < 0.5 ? '80,58,42' : '255,240,220'},${0.04 + r() * 0.06})`; g.fillRect(i * w + r() * w, r() * n, 1, n * (0.2 + r() * 0.6)); }
    g.fillStyle = PHOTO.caulk; g.fillRect(i * w, 0, w * 0.11, n);
  }
};

// ------------------------------------------------------------ textile atlas

/** One texture holds every patterned fabric, so cushions, throws and the rug cost a single draw call. */
export const CELLS = 5;
export const CLOTH = { wave: 0, navy: 1, knit: 2, mustard: 3, paleBlue: 4, throwNavy: 5, bedThrow: 6, fringe: 7, striped: 8, rug: 9, waffle: 10, white: 11, grate: 12, palette: 13, margin: 14, headboard: 15, portThrow: 16, portFringe: 17, blueCushion: 18, seat: 19 };

/** Plain colours for ropes, fruit and other small things: a 6 x 6 palette in one cell of the atlas. */
export const ROPE = { red: 0, green: 1, blue: 2, yellow: 3, fleck: 4, orange: 5, grey: 6, white: 7, seam: 8, roll: 9, pepperRed: 10, pepperYellow: 11, pepperGreen: 12, tangerine: 13, board: 14, bottle: 15, foil: 16, pineapple: 17, leaf: 18, leather: 19, terracotta: 20, lightGrey: 21, stone: 22, teal: 23, clearRoll: 24, jacket: 25, bagBlue: 26, cream: 27 };
const PALETTE = ['#b23a3f', '#3f9c78', '#3f78b4', '#d0b93c', '#3b3d40', '#c8713a', '#c9ccce', '#f1f0ec', '#a7a39c', '#8b8e92', '#a3222c', '#e0a51f', '#37692f', '#e27a26', '#5b3a26', '#20331f', '#b99a3e', '#8a6a2a', '#4d6b35', '#2b2a30', '#a7603a', '#d7dadb', '#b7b0a4', '#2f7f86', '#b9bcbd', '#c2482f', '#2c4f8f', '#e6dcc6'];

function atlas(g, size) {
  const n = size / CELLS, r = rng(17);
  const cell = (i, draw, grain = 0.07) => {
    g.save(); g.translate((i % CELLS) * n, Math.floor(i / CELLS) * n); g.beginPath(); g.rect(0, 0, n, n); g.clip();
    draw();
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * grain})`; g.fillRect(r() * n, r() * n, 2, 2); }
    g.restore();
  };
  const flat = (c) => () => { g.fillStyle = c; g.fillRect(0, 0, n, n); };
  const bars = (list) => { // [width, colour] across the cell's height
    const sum = list.reduce((a, [w]) => a + w, 0); let y = 0;
    for (const [w, c] of list) { g.fillStyle = c; g.fillRect(0, (y / sum) * n, n, (w / sum) * n + 1); y += w; }
  };
  cell(CLOTH.wave, () => { // contour lines on blue
    flat(PHOTO.wave)(); g.strokeStyle = PHOTO.waveLine; g.lineWidth = 5;
    for (const [cx, cy] of [[0.2, 0.25], [0.8, 0.7], [0.25, 1.0], [0.85, 0.05]]) for (let k = 1; k < 9; k++) {
      g.globalAlpha = 0.9; g.beginPath();
      for (let a = 0; a <= 64; a++) { const t = (a / 64) * Math.PI * 2, d = k * n * 0.04 * (1 + 0.18 * Math.sin(3 * t + cx * 9) + 0.1 * Math.sin(5 * t)); g.lineTo(cx * n + d * Math.cos(t), cy * n + d * 0.9 * Math.sin(t)); }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  cell(CLOTH.navy, flat(PHOTO.navy), 0.12);
  cell(CLOTH.knit, () => {
    flat(PHOTO.knit)(); g.strokeStyle = 'rgba(120,100,84,0.28)'; g.lineWidth = 3;
    for (let x = 0; x < n; x += 16) { g.beginPath(); for (let y = 0; y <= n; y += 8) g.lineTo(x + ((y / 8) % 2 ? 7 : 0), y); g.stroke(); }
  });
  cell(CLOTH.mustard, flat(PHOTO.mustard));
  cell(CLOTH.paleBlue, flat(PHOTO.paleBlue), 0.03);
  cell(CLOTH.throwNavy, () => { flat(PHOTO.throwNavy)(); for (let y = 0; y < n; y += 6) { g.fillStyle = `rgba(150,160,190,${0.1 + r() * 0.12})`; g.fillRect(0, y, n, 2); } });
  const B = PHOTO.bedThrow, D = PHOTO.bedStripe;
  const beads = (y, c) => { g.fillStyle = c; for (let x = 0; x < n; x += 15) { g.beginPath(); g.ellipse(x + 5, y * n, 6, 3, 0, 0, 7); g.fill(); } };
  const weave = (y0, y1, c) => { g.strokeStyle = c; g.lineWidth = 1.6; for (let x = 0; x < n; x += 10) for (let y = y0 * n; y < y1 * n; y += 5) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 4); g.lineTo(x + 10, y); g.stroke(); } }; // herringbone
  const throwOf = (base, dark, knot) => () => {
    flat(base)(); weave(0.03, 0.2, dark); weave(0.72, 0.94, dark);
    g.fillStyle = dark; for (let k = 0; k < 9; k++) g.fillRect(0, n * (0.33 + k * 0.034), n, n * 0.016);
    for (const y of [0.25, 0.67, 0.98]) beads(y, knot);
  };
  cell(CLOTH.bedThrow, throwOf(B, D, '#6f5d4b'));
  cell(CLOTH.portThrow, throwOf(PHOTO.portThrow, '#77777a', '#222327'));
  cell(CLOTH.portFringe, () => { flat(PHOTO.portThrow)(); for (let x = 0; x < n; x += 8) { g.fillStyle = 'rgba(70,70,74,.5)'; g.fillRect(x, 0, 3, n); } });
  cell(CLOTH.palette, () => { // each patch is one colour, with the fleck of a braided rope in the first six
    const w = n / 6;
    PALETTE.forEach((c, i) => {
      const x = (i % 6) * w, y = Math.floor(i / 6) * w; g.fillStyle = c; g.fillRect(x, y, w + 1, w + 1);
      if (i < 6) { g.fillStyle = 'rgba(245,245,240,.5)'; g.fillRect(x, y + w * 0.56, w, w * 0.2); }
    });
  }, 0.03);
  cell(CLOTH.margin, () => { flat(PHOTO.teak)(); for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '80,58,42' : '255,240,220'},${0.03 + r() * 0.05})`; g.fillRect(r() * n, r() * n, n * 0.5, 1); } }, 0.03);
  cell(CLOTH.headboard, () => { // grey and white basket weave
    flat('#cfcbc5')(); g.fillStyle = '#5c5a59';
    for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 12) g.fillRect(x + (y / 8 % 2 ? 6 : 0), y, 7, 3);
  }, 0.05);
  cell(CLOTH.blueCushion, () => { flat('#5d6f87')(); for (let y = 0; y < n; y += 3) { g.fillStyle = `rgba(230,235,245,${r() * 0.16})`; g.fillRect(0, y, n, 1); } }, 0.12);
  cell(CLOTH.seat, flat(PHOTO.deckCushion), 0.12);
  cell(CLOTH.fringe, () => { flat(B)(); for (let x = 0; x < n; x += 8) { g.fillStyle = 'rgba(90,76,64,.45)'; g.fillRect(x, 0, 3, n); } });
  cell(CLOTH.striped, () => bars(Array.from({ length: 26 }, (_, k) => [k % 2 ? 1 : 2.4, k % 2 ? '#a2968c' : '#e6dfd6'])));
  cell(CLOTH.rug, () => bars([[3, '#2b3252'], ...Array.from({ length: 5 }, (_, k) => [[2, '#e4ded3'], [1, '#2b3252'], [1, '#e4ded3'], [1, '#2b3252'], [1, '#e4ded3'], [1, '#2b3252'], [2, '#e4ded3'], [k % 2 ? 4 : 7, '#2b3252']]).flat()])); // navy and cream stripes
  cell(CLOTH.waffle, () => { flat(PHOTO.cover)(); g.fillStyle = 'rgba(120,112,106,0.08)'; for (let k = 0; k < n; k += 8) { g.fillRect(k, 0, 2, n); g.fillRect(0, k, n, 2); } }, 0.03);
  cell(CLOTH.white, flat('#f4f3f1'), 0.04);
  cell(CLOTH.grate, () => { // slotted aluminium door mat
    flat(PHOTO.grate)(); g.fillStyle = '#4c4b4e';
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const inset = j === 0 || j === 8 ? 0.02 : 0; g.fillRect(n * (0.08 + i * 0.22 + inset), n * (0.1 + j * 0.094), n * (0.18 - 2 * inset), n * 0.042); }
  }, 0.03);
}

// ----------------------------------------------------------- fittings atlas

/** Printed faces of small fittings, all drawn here and sharing one material. */
export const FIT = { n: 8, outUS: 0, outEU: 1, switch: 2, vent: 3, bedVent: 4, breakers: 5, engine: 6, pilot: 7, sticker: 8, gauge: 9, vhf: 10, rack: 11, ribs: 12, label: 13, track: 14, charger: 15, blind: 16, wicker: 17, towelBlue: 18, towelGrey: 19, inverter: 20, keys: 21, grill: 22, slats: 23, ovenKeys: 24, glossBlack: 25, plate: 26, trap: 27, watermaker: 28, sheet: 29, slotVeneer: 30, net: 31 };

function fittings(g, size) {
  const N = FIT.n, n = size / N, r = rng(5);
  const cell = (i, base, draw = () => {}) => { // draw in a square of 100 x 100
    g.save(); g.translate((i % N) * n, Math.floor(i / N) * n); g.beginPath(); g.rect(0, 0, n, n); g.clip(); g.scale(n / 100, n / 100);
    g.fillStyle = base; g.fillRect(0, 0, 100, 100); draw(); g.restore();
  };
  const box = (c, x, y, w, h, q = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };
  const disc = (c, x, y, q) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  const slots = (c, x, y, w, count, pitch, h, q = 2) => { for (let k = 0; k < count; k++) box(c, x, y + k * pitch, w, h, q); };
  const W = '#f2f1ed', E = '#dcdad4', K = '#15171a';
  cell(FIT.outUS, W, () => { box(E, 12, 24, 76, 52, 4); box(W, 14, 26, 72, 48, 3); for (const x of [26, 62]) { box('#333', x, 38, 3, 12, 0); box('#333', x + 9, 38, 3, 12, 0); disc('#333', x + 6, 58, 3); } });
  cell(FIT.outEU, W, () => { disc(E, 34, 50, 26); disc('#d0cdc6', 34, 50, 21); disc('#333', 26, 50, 3); disc('#333', 42, 50, 3); box('#333', 72, 34, 14, 7, 1); box('#333', 72, 56, 14, 7, 1); });
  cell(FIT.switch, W, () => { box(E, 12, 12, 76, 76, 6); for (const x of [18, 52]) { box('#fbfaf7', x, 18, 30, 64, 3); box('#cfccc5', x, 49, 30, 2, 0); } });
  cell(FIT.vent, W, () => { box(E, 2, 2, 96, 96, 8); box('#f6f5f1', 5, 5, 90, 90, 6); slots('#2a2b2d', 16, 18, 68, 8, 8.4, 4.6); });
  cell(FIT.bedVent, W, () => { box(E, 2, 2, 96, 96, 8); box('#f6f5f1', 5, 6, 90, 88, 5); slots('#3a3a3b', 18, 34, 64, 4, 12, 6); disc('#b9bcbe', 50, 18, 5); });
  cell(FIT.breakers, '#e9e9e6', () => { for (let j = 0; j < 4; j++) { box('#cfd0cf', 5, 6 + j * 24, 90, 17, 2); for (let i = 0; i < 12; i++) { box('#f7f7f5', 7 + i * 7.3, 8 + j * 24, 6, 13, 1); box(K, 8.4 + i * 7.3, 11 + j * 24, 3.2, 6, 0.5); } } });
  cell(FIT.engine, K, () => { box('#2b2e32', 6, 14, 24, 72, 4); box('#b3262a', 36, 14, 28, 72, 4); box('#e8dada', 44, 40, 12, 18, 2); box('#2b2e32', 70, 14, 24, 72, 4); disc('#d8d8d8', 18, 34, 4); disc('#d8d8d8', 82, 34, 4); });
  cell(FIT.pilot, '#1b1d20', () => { for (let j = 0; j < 4; j++) for (const x of [30, 70]) disc(j === 2 && x === 30 ? '#c02a2c' : '#4a4e54', x, 26 + j * 19, 7); box('#c9ccce', 28, 6, 44, 6, 1); });
  cell(FIT.sticker, '#f5f5f2', () => { for (const y of [6, 54]) { for (const x of [26, 62]) { g.fillStyle = '#e5b72d'; g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x + 8, y); g.lineTo(x + 16, y + 16); g.fill(); } for (let k = 0; k < 4; k++) box('#8d8d8b', 14, y + 21 + k * 5, 60 + r() * 14, 2, 0); } });
  cell(FIT.gauge, K, () => { disc('#c8cbcd', 50, 50, 46); disc('#0c0d0f', 50, 50, 39); g.strokeStyle = '#d7d9db'; g.lineWidth = 2; for (let k = 0; k < 11; k++) { const a = 2.4 + k * 0.47; g.beginPath(); g.moveTo(50 + 31 * Math.cos(a), 50 + 31 * Math.sin(a)); g.lineTo(50 + 36 * Math.cos(a), 50 + 36 * Math.sin(a)); g.stroke(); } g.strokeStyle = '#e0523a'; g.beginPath(); g.moveTo(50, 50); g.lineTo(28, 62); g.stroke(); });
  cell(FIT.vhf, '#202327', () => { box('#8fa0a6', 18, 10, 64, 24, 2); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) box('#4d5359', 20 + i * 22, 42 + j * 13, 16, 8, 2); });
  cell(FIT.rack, '#b9bcbe', () => { for (let i = 0; i < 12; i++) box('#16181a', 4 + i * 8, 8, 4.6, 84, 1); });
  cell(FIT.ribs, '#f0efea', () => { for (let i = 0; i < 8; i++) box('#dcdedd', 5 + i * 12, 3, 6, 94, 2); });
  cell(FIT.label, K, () => box('#e9e9e6', 22, 40, 56, 20, 2));
  cell(FIT.track, '#101214', () => { for (let i = 0; i < 4; i++) disc('#8d9196', 12.5 + i * 25, 50, 6); box('#30343a', 0, 12, 100, 8, 0); box('#30343a', 0, 80, 100, 8, 0); });
  cell(FIT.charger, '#f4f3ef', () => { g.strokeStyle = '#d9d7d1'; g.lineWidth = 3; g.strokeRect(6, 6, 88, 88); });
  cell(FIT.blind, '#efece5', () => { for (const y of [0, 34, 67]) { const q = g.createLinearGradient(0, y, 0, y + 33); q.addColorStop(0, '#cfcabf'); q.addColorStop(0.25, '#f3f1eb'); q.addColorStop(0.8, '#e9e5dc'); q.addColorStop(1, '#b3aea2'); g.fillStyle = q; g.fillRect(0, y, 100, 33.5); } });
  cell(FIT.wicker, '#b39c7a', () => { for (let y = 0; y < 100; y += 8) for (let x = 0; x < 100; x += 12) { box((x / 12 + y / 8) % 2 ? '#8d7656' : '#cbb694', x, y, 11, 7, 3); } });
  for (const [c, base] of [[FIT.towelBlue, '#7d929c'], [FIT.towelGrey, '#6f7377']]) cell(c, base, () => { for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.12})`; g.fillRect(r() * 100, r() * 100, 2, 2); } for (const y of [76, 80, 84]) box('rgba(255,255,255,.35)', 0, y, 100, 1.6, 0); });
  cell(FIT.inverter, '#c3c6c7', () => { for (let k = 0; k < 8; k++) box('#8e9294', 4 + k * 8, 2, 2, 66, 0); box('#2f7f86', 68, 0, 24, 70, 0); box('#4c5053', 0, 70, 100, 30, 0); box('#10343a', 73, 14, 14, 24, 1); });
  cell(FIT.keys, '#0f1113', () => { disc('#5b6066', 50, 24, 13); for (let k = 0; k < 4; k++) box('#4b5057', 34, 44 + k * 13, 32, 8, 3); });
  cell(FIT.grill, '#141516', () => { for (let j = 0; j < 14; j++) { box('#2d2f31', 4, 4 + j * 6.8, 92, 2.6, 1); for (let i = 0; i < 5; i++) box('#000', 8 + i * 18 + (j % 2) * 6, 7 + j * 6.8, 11, 2, 1); } });
  cell(FIT.slats, '#0d0e10', () => { for (let j = 0; j < 8; j++) { const q = g.createLinearGradient(0, j * 12.5, 0, j * 12.5 + 12); q.addColorStop(0, '#3b3e42'); q.addColorStop(0.5, '#1c1e21'); q.addColorStop(1, '#050505'); g.fillStyle = q; g.fillRect(2, j * 12.5 + 1, 96, 11); } });
  cell(FIT.ovenKeys, K, () => { disc('#55585c', 50, 50, 12); disc('#1d1f22', 50, 50, 9); for (const x of [20, 30, 70, 80]) disc('#6b6f74', x, 50, 2.5); });
  cell(FIT.glossBlack, '#131517');
  cell(FIT.plate, '#c9cccd', () => { g.strokeStyle = '#9ea2a4'; g.lineWidth = 3; g.strokeRect(4, 4, 92, 92); for (const [x, y] of [[12, 12], [88, 12], [12, 88], [88, 88]]) disc('#85898b', x, y, 3); });
  cell(FIT.trap, '#d5d8d9', () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) disc('#55595b', 10 + i * 10, 10 + j * 10, 2.4); });
  cell(FIT.watermaker, '#17191c', () => { for (const x of [16, 50, 84]) disc('#3a3d42', x, 30, 11); box('#2c6fae', 10, 60, 44, 10, 5); box('#c84a2c', 66, 56, 16, 36, 4); box('#c5c9cb', 88, 56, 8, 36, 2); });
  cell(FIT.sheet, '#f6f5f2');
}

// ---------------------------------------------------------------- materials

let cache = null;
/** This boat's own materials, and (as `shared`) the common set with a few entries swapped. */
export function finishes(M) {
  if (cache) return cache;
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial({ shadowSide: THREE.DoubleSide, ...p }), { name: `perf46-${name}` });
  const two = { side: THREE.DoubleSide };
  const X = {}, grain = tex(1024, 1.1, 1.5, veneer);
  X.veneer = std('veneer', { map: grain, roughness: 0.5 });
  X.veneer2 = std('veneer-2s', { map: grain, roughness: 0.5, ...two });
  X.sole = std('oak-sole', { map: tex(512, 0.72, 1.9, boards(PHOTO.sole, 9, 'rgba(70,46,30,.5)')), roughness: 0.52 });
  X.nosing = std('tread-edge', { color: PHOTO.nosing, roughness: 0.5 });
  X.teak = std('synthetic-teak', { map: tex(512, 0.4, 1.4, teak), roughness: 0.85 });
  X.deckCushion = std('deck-cushion', { map: tex(128, 0.14, 0.14, cloth(PHOTO.deckCushion, 6, 0.07)), roughness: 0.95 });
  X.sofa = std('saloon-upholstery', { map: tex(128, 0.16, 0.16, cloth(PHOTO.sofa, 7, 0.08)), roughness: 1 });
  X.canvas = std('sail-bag', { color: PHOTO.canvas, roughness: 0.9, ...two });
  X.table = std('saloon-table', { color: PHOTO.table, roughness: 0.4 });
  X.textile = std('textiles', { map: tex(1280, 1, 1, atlas), roughness: 1, ...two });
  X.fit = std('fittings', { map: tex(1024, 1, 1, fittings), roughness: 0.5, ...two });
  X.solar = std('solar-cells', { // 0.16 m cells with clipped corners (tour video, 46:50)
    map: tex(256, 0.326, 0.326, (g, n) => {
      const c = n / 2; g.fillStyle = '#0c1018'; g.fillRect(0, 0, n, n); g.strokeStyle = '#aab2bd'; g.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, n); g.moveTo(0, i * c); g.lineTo(n, i * c); g.stroke(); }
      g.fillStyle = '#aab2bd'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(i * c - 11, j * c); g.lineTo(i * c, j * c - 11); g.lineTo(i * c + 11, j * c); g.lineTo(i * c, j * c + 11); g.fill(); }
    }), roughness: 0.16, metalness: 0.25,
  });
  // Windows look black from outside and clear from inside: a dark film drawn on the outer face only.
  X.film = std('window-film', { color: 0x05090f, roughness: 0.05, transparent: true, opacity: 0.8, depthWrite: false, envMapIntensity: 0.8 });
  X.film.userData.noShadow = true; X.film.userData.noReceive = true;
  // a true mirror would reflect the outdoor sky map (no local reflections), which reads as a hole in the wall
  X.mirror = std('mirror', { color: 0xb4c0c5, roughness: 0.22, metalness: 0.15 });
  X.screen = std('display', { color: 0x1d4a66, emissive: 0x12384f, emissiveIntensity: 0.8, roughness: 0.2 });
  X.led = std('led-strip', { color: 0xffd08a, emissive: 0xffa640, emissiveIntensity: 1.3, roughness: 0.8 }); // amber toe-kick lighting
  X.led.userData.noShadow = true;

  const lining = tex(256, 1.22, 1.22, (g, n) => { // white panels with fine joints
    g.fillStyle = PHOTO.headliner; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(104,96,86,0.14)'; g.fillRect(0, 0, n, 1); g.fillRect(0, 0, 1, n);
  });
  const L = { ...M };
  L.antifoul = std('antifoul', { color: PHOTO.antifoul, roughness: 0.75 });
  const lit = { emissive: 0xf2f4ff, emissiveMap: lining, emissiveIntensity: 0.24 }; // light bounced round the white rooms, which the app's lighting does not work out
  L.liner = std('liner', { map: lining, roughness: 0.9, ...lit });
  L.liner2 = std('liner-2s', { map: lining, roughness: 0.9, ...lit, ...two });
  L.wet = std('wetroom', { color: 0xeceae5, roughness: 0.22, emissive: 0xf2f4ff, emissiveIntensity: 0.18, ...two }); // gloss white mouldings of the heads
  L.net = std('trampoline', { // open dark mesh, a little over half covered so it reads as solid from afar
    map: tex(64, 0.05, 0.05, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = PHOTO.net; g.fillRect(0, 0, n, 20); g.fillRect(0, 0, 20, n); }),
    alphaTest: 0.5, roughness: 0.9, ...two,
  });
  L.net.userData.noShadow = true;
  X.shared = L;
  return (cache = X);
}
