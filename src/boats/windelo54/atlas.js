// One texture for every small coloured or printed thing on this boat: solid swatches, rope braid, gratings,
// vents, switch panels, appliance fronts, book spines. Drawn here, so it all costs a single material.
// What each cell shows comes from photos (see NOTES.md); nothing is copied from one, and there are no logos.

import * as THREE from 'three';
import { rng } from '../../materials.js';

const N = 1024;

/** Solid colours, 32 px squares along the top edge. */
const SWATCH = {
  white: '#f1efea', offwhite: '#ded9d0', grey: '#9a9a98', mid: '#62646a', dark: '#2b2d30', black: '#15171a',
  red: '#b3261e', orange: '#c8632c', yellow: '#d9a520', blue: '#2a66a8', green: '#2f7a4d', taupe: '#8d8175',
  straw: '#c5a673', bronze: '#8c7a3c', leaf: '#5d7a3e', navy: '#22314f', glass: '#a9c0c4', pasta: '#d29a3c',
  coffee: '#4a3324', cream: '#e9e1d2', teal: '#1f4f5e', lens: '#f7f3e4', starboard: '#1f9d55', port: '#c1272d',
};

/** Everything else: [x, y, width, height] in pixels from the top left. */
const CELL = {
  ropeBlue: [0, 34, 126, 28], ropeGreen: [128, 34, 126, 28], ropeFleck: [256, 34, 126, 28], ropeRed: [384, 34, 126, 28],
  ropeGrey: [640, 34, 126, 28],
  grate: [0, 66, 252, 124], slats: [256, 66, 124, 124], louvre: [384, 66, 124, 124], vent: [512, 66, 124, 60], speaker: [640, 66, 124, 124],
  mat: [768, 66, 124, 124], keys: [512, 130, 60, 60], flush: [576, 130, 60, 60],
  breaker: [0, 194, 124, 124], charger: [128, 194, 124, 124], epanel: [256, 194, 92, 124], monitor: [352, 194, 92, 124],
  plate: [448, 194, 60, 60], socket: [512, 194, 60, 60], thermo: [576, 194, 60, 60], start: [640, 194, 124, 60], twin: [448, 258, 60, 60],
  helmlcd: [512, 258, 60, 60], phone: [576, 258, 60, 60], label: [640, 258, 124, 60], sky: [768, 194, 124, 124], stripe: [896, 194, 124, 124],
  oven: [0, 322, 252, 252], hob: [256, 322, 252, 252], washer: [512, 322, 252, 252],
  books: [0, 578, 252, 92], cover: [256, 578, 92, 124], page: [352, 578, 124, 92], fan: [480, 578, 124, 124], ext: [608, 578, 60, 124],
};

/** Where a cell or swatch lies in texture coordinates: [u0, v0, u1, v1]. */
export function area(name) {
  const i = Object.keys(SWATCH).indexOf(name);
  if (i >= 0) { const u = (i * 32 + 16) / N, v = 1 - 16 / N; return [u, v, u, v]; }
  const c = CELL[name];
  if (!c) throw new Error(`atlas: no cell ${name}`);
  return [(c[0] + 1) / N, 1 - (c[1] + c[3] - 1) / N, (c[0] + c[2] - 1) / N, 1 - (c[1] + 1) / N];
}

const DRAW = {
  grate(g, w, h) { // moulded white grating: staggered round-ended slots
    fill(g, w, h, '#e9e8e3'); g.strokeStyle = '#3c3f41'; g.lineCap = 'round'; g.lineWidth = 9;
    for (let j = 0; j < 5; j++) for (let i = -1; i < 7; i++) { const x = i * 42 + (j % 2 ? 21 : 0) + 10; seg(g, x, 14 + j * 24, x + 20, 14 + j * 24); }
  },
  slats(g, w, h) { fill(g, w, h, '#1d1510'); for (let j = 0; j < 8; j++) { g.fillStyle = j % 2 ? '#7a5640' : '#6f4d39'; g.fillRect(0, j * 15.5 + 3, w, 10); } },
  louvre(g, w, h) { fill(g, w, h, '#e6e2da'); for (let j = 0; j < 9; j++) { g.fillStyle = '#8b8780'; g.fillRect(10, j * 12.4 + 7, w - 20, 4); g.fillStyle = '#f6f3ee'; g.fillRect(10, j * 12.4 + 11, w - 20, 4); } },
  vent(g, w, h) { fill(g, w, h, '#c9ccce'); g.fillStyle = '#2a2d30'; for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) g.fillRect(7 + i * 16, 8 + j * 12, 12, 6); },
  speaker(g, w, h) { fill(g, w, h, '#eceae5'); g.fillStyle = '#b9b7b2'; for (let j = 0; j < 21; j++) for (let i = 0; i < 21; i++) g.fillRect(i * 6 + (j % 2 ? 3 : 0), j * 6, 2, 2); ringOf(g, w, h, 0.47, '#d6d3cd', 4); },
  mat(g, w, h) { fill(g, w, h, '#c6ab7c'); for (let k = 1; k < 18; k++) ringOf(g, w, h, k * 0.028, k % 2 ? '#b0946a' : '#d3ba8d', 2); g.globalAlpha = 0.25; g.strokeStyle = '#8c7048'; g.lineWidth = 1; for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24; seg(g, w / 2, h / 2, w / 2 + 62 * Math.cos(a), h / 2 + 62 * Math.sin(a)); } g.globalAlpha = 1; },
  keys(g, w, h) { fill(g, w, h, '#17191c'); dot(g, w * 0.32, h / 2, 10, '#c2452f'); dot(g, w * 0.68, h / 2, 10, '#c2452f'); g.strokeStyle = '#f3efe8'; g.lineWidth = 3; seg(g, 14, 33, 19, 27); seg(g, 19, 27, 24, 33); seg(g, 36, 27, 41, 33); seg(g, 41, 33, 46, 27); },
  flush(g, w, h) { fill(g, w, h, '#1a1c1f'); box(g, 8, 10, 20, 40, '#3a3d41'); box(g, 32, 10, 20, 40, '#3a3d41'); },
  breaker(g, w, h) { // three small control units, one above the other
    fill(g, w, h, '#1b1d20');
    for (let j = 0; j < 3; j++) { box(g, 4, 4 + j * 41, w - 8, 36, '#24272b'); lines(g, 12, 12 + j * 41, 34, 3, '#c7c9cb', j); if (j < 2) { box(g, 88, 12 + j * 41, 14, 20, '#0b0c0e'); dot(g, 64, 22 + j * 41, 5, '#d8d4cc'); } else box(g, 40, 12 + j * 41, 46, 22, '#9fb6b0'); }
  },
  charger(g, w, h) { fill(g, w, h, '#202327'); lines(g, 34, 14, 56, 2, '#d8dadc', 3); for (let i = 0; i < 3; i++) { dot(g, 30 + i * 32, 74, 9, '#d9d6cf'); dot(g, 30 + i * 32, 74, 5, '#8e9093'); lines(g, 20 + i * 32, 94, 20, 1, '#c7c9cb', i); } for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) dot(g, x, y, 3, '#85888b'); },
  epanel(g, w, h) { // the panel with coloured buttons and a yellow edge
    fill(g, w, h, '#121416'); box(g, 2, 3, w - 4, 3, '#d8b21c'); box(g, 2, h - 6, w - 4, 3, '#d8b21c');
    for (let j = 0; j < 4; j++) { dot(g, 20, 28 + j * 22, 7, ['#c9402f', '#c9402f', '#d06a2c', '#3a74b8'][j]); lines(g, 34, 22 + j * 22, 22, 3, '#c9cbcd', j); } dot(g, 46, 106, 6, '#3f9a58'); dot(g, 70, 94, 6, '#c9402f');
  },
  monitor(g, w, h) { fill(g, w, h, '#1b1d20'); box(g, 18, 8, 56, 36, '#d9dedd'); box(g, 6, 58, 80, 60, '#ebe9e4'); box(g, 16, 66, 60, 40, '#b9c6c8'); },
  plate(g, w, h) { fill(g, w, h, '#f2f0eb'); g.strokeStyle = '#b7b3ab'; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24); g.strokeRect(1, 1, w - 2, h - 2); },
  twin(g, w, h) { fill(g, w, h, '#f2f0eb'); g.strokeStyle = '#b7b3ab'; g.lineWidth = 2; g.strokeRect(10, 10, 19, h - 20); g.strokeRect(31, 10, 19, h - 20); g.strokeRect(1, 1, w - 2, h - 2); },
  socket(g, w, h) { fill(g, w, h, '#f2f0eb'); g.strokeStyle = '#b7b3ab'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); dot(g, w / 2, h / 2, 19, '#dcd9d2'); dot(g, w / 2 - 8, h / 2, 3, '#33302c'); dot(g, w / 2 + 8, h / 2, 3, '#33302c'); },
  thermo(g, w, h) { fill(g, w, h, '#191b1e'); box(g, 14, 14, w - 28, h - 28, '#7fa6bb'); lines(g, 18, 26, 22, 1, '#2d4a58', 1); },
  start(g, w, h) { fill(g, w, h, '#dfdcd6'); lines(g, 10, 10, 50, 2, '#44474a', 2); dot(g, 34, 42, 9, '#2f7fd0'); dot(g, 34, 42, 5, '#e6eef5'); box(g, 74, 8, 42, 44, '#191b1e'); dot(g, 86, 24, 5, '#c9402f'); dot(g, 104, 24, 5, '#3f9a58'); },
  helmlcd(g, w, h) { fill(g, w, h, '#14171a'); box(g, 8, 10, w - 16, h - 24, '#9db6a4'); g.fillStyle = '#17211b'; g.font = 'bold 22px sans-serif'; g.fillText('0.0', 14, 37); },
  phone(g, w, h) { fill(g, w, h, '#121416'); box(g, 12, 6, w - 24, 26, '#26303a'); for (let i = 0; i < 9; i++) dot(g, 18 + (i % 3) * 12, 38 + ((i / 3) | 0) * 7, 2, '#8e9296'); },
  label(g, w, h) { fill(g, w, h, '#17191c'); lines(g, 10, 12, 90, 4, '#8b8f93', 5); },
  sky(g, w, h) { // what shows through a tinted deck hatch from below
    const a = g.createLinearGradient(0, 0, w, h); a.addColorStop(0, '#8fa9bd'); a.addColorStop(0.55, '#b9cad6'); a.addColorStop(1, '#8aa2b6');
    g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(240,244,247,.35)'; for (let i = 0; i < 4; i++) g.fillRect(20 + i * 24, 12, 9, h - 24);
  },
  stripe(g, w, h) { fill(g, w, h, '#ddd5c9'); for (let i = 0; i < 21; i++) { g.fillStyle = i % 3 ? '#a9a199' : '#8c857f'; g.fillRect(i * 6 + 1, 0, 2, h); } },
  oven(g, w, h) {
    fill(g, w, h, '#101214'); box(g, 6, 6, w - 12, 46, '#191c1f'); dot(g, 126, 29, 17, '#b9bdc0'); dot(g, 126, 29, 12, '#23262a'); box(g, 30, 20, 58, 18, '#26333a'); lines(g, 166, 22, 50, 2, '#9aa0a4', 4);
    box(g, 26, 78, w - 52, 146, '#1a1d20'); box(g, 36, 88, w - 72, 126, '#23272b'); g.fillStyle = '#343a3f'; for (let j = 0; j < 4; j++) g.fillRect(40, 108 + j * 26, w - 80, 3);
  },
  hob(g, w, h) { fill(g, w, h, '#0e1012'); for (const [x, y, r] of [[70, 74, 44], [184, 72, 34], [70, 176, 34], [184, 172, 44]]) { circ(g, x, y, r, '#5b6064', 2); circ(g, x, y, r * 0.62, '#34383b', 2); } for (let i = 0; i < 7; i++) dot(g, 66 + i * 20, 236, 4, i % 3 ? '#6f757a' : '#a33b2e'); },
  washer(g, w, h) {
    fill(g, w, h, '#eae9e6'); box(g, 0, 46, w, 2, '#b9b8b4'); box(g, 10, 10, 62, 28, '#d6d5d1'); dot(g, 126, 24, 15, '#c9cacb'); dot(g, 126, 24, 10, '#eeeeec'); box(g, 158, 12, 78, 24, '#1c2126'); lines(g, 166, 18, 40, 2, '#7fb0c9', 1);
    dot(g, 126, 146, 88, '#d1d2d2'); dot(g, 126, 146, 76, '#8e9397'); dot(g, 126, 146, 66, '#20252a'); g.fillStyle = 'rgba(190,210,220,.25)'; g.beginPath(); g.arc(108, 124, 34, 0, 7); g.fill();
  },
  books(g, w, h) {
    const r = rng(77), c = ['#7a2f28', '#24465c', '#d9d2c3', '#3d5a4a', '#b88a3c', '#2b2d30', '#8d8175', '#e7e2d8', '#5a3b2c', '#35607a'];
    fill(g, w, h, '#1b1612'); for (let x = 0; x < w - 8;) { const b = 11 + r() * 12, t = h * (0.72 + r() * 0.26); g.fillStyle = c[(r() * c.length) | 0]; g.fillRect(x, h - t, b, t); g.fillStyle = 'rgba(245,240,225,.55)'; g.fillRect(x + 3, h - t + 12, b - 6, 3); g.fillRect(x + 3, h - t + 18, b - 6, 2); x += b + 1.5; }
  },
  cover(g, w, h) { fill(g, w, h, '#dfe5e6'); box(g, 0, 30, w, 70, '#3f7590'); g.fillStyle = '#f3f1ea'; g.beginPath(); g.moveTo(40, 88); g.lineTo(46, 40); g.lineTo(66, 88); g.fill(); lines(g, 10, 10, 60, 2, '#2b2d30', 6); },
  page(g, w, h) { fill(g, w, h, '#f0eee8'); box(g, 61, 0, 2, h, '#c9c5bc'); box(g, 8, 8, 46, 34, '#6f9ab0'); lines(g, 8, 50, 46, 6, '#8d8b86', 8); lines(g, 70, 10, 46, 12, '#8d8b86', 9); },
  fan(g, w, h) { fill(g, w, h, '#1a1c1f'); for (let k = 0; k < 5; k++) { g.save(); g.translate(w / 2, h / 2); g.rotate(k * Math.PI * 0.4); g.fillStyle = '#3c4045'; g.beginPath(); g.ellipse(28, 0, 24, 12, 0.5, 0, 7); g.fill(); g.restore(); } for (let k = 1; k < 6; k++) ringOf(g, w, h, k * 0.095, '#0c0d0f', 2); dot(g, w / 2, h / 2, 10, '#0c0d0f'); },
  ext(g, w, h) { fill(g, w, h, '#b02a22'); box(g, 10, 40, w - 20, 50, '#e9e4da'); lines(g, 15, 48, 28, 5, '#5a2a26', 3); },
};
const rope = (a, b, c) => (g, w, h) => { // diagonal braid, so it twists round the line
  fill(g, w, h, a); g.lineWidth = 5;
  for (let k = -4; k < 22; k++) { g.strokeStyle = k % 2 ? b : c; seg(g, k * 8, 0, k * 8 + 20, h); g.globalAlpha = 0.35; seg(g, k * 8 + 20, 0, k * 8, h); g.globalAlpha = 1; }
};
Object.assign(DRAW, {
  ropeBlue: rope('#2b63a6', '#1d4a80', '#4c83c4'), ropeGreen: rope('#2d6b4c', '#1f4c37', '#6fa588'), ropeFleck: rope('#c9c6bd', '#22262b', '#e7e4db'),
  ropeRed: rope('#a8352b', '#7a221b', '#d98a5a'), ropeGrey: rope('#4a4e55', '#2b2e33', '#7c8189'),
});

function fill(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); }
function box(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function circ(g, x, y, r, c, lw) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
function ringOf(g, w, h, f, c, lw) { circ(g, w / 2, h / 2, f * w, c, lw); }
function seg(g, x0, y0, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
/** Rows of small marks that read as lettering from arm's length. */
function lines(g, x, y, w, n, c, seed) { const r = rng(seed + 900); g.fillStyle = c; for (let i = 0; i < n; i++) for (let p = 0; p < w;) { const b = 3 + r() * 9; g.fillRect(x + p, y + i * 7, Math.min(b, w - p), 2.5); p += b + 3; } }

export function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, N, N);
  Object.values(SWATCH).forEach((k, i) => { g.fillStyle = k; g.fillRect(i * 32, 0, 32, 32); });
  for (const [k, [x, y, w, h]] of Object.entries(CELL)) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); DRAW[k](g, w, h); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
