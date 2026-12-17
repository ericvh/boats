// Balance 502 finishes.
//
// Colours were measured on the designer's photographs of hull no. 1, Tiger Lily: the median of
// a patch of each surface, corrected against a white surface in the same frame, then averaged by
// eye over several frames because much of the interior was shot under warm LED light. They are
// colour values only: every texture and pattern below is drawn procedurally, none is a photograph,
// and the textile patterns are generic stripes and checks, not copies of the real fabrics.

import * as THREE from 'three';
import { rng, tex } from '../../materials.js';

export const PHOTO = {
  walnut: '#985f36', walnutDark: [58, 30, 12], walnutLight: [214, 160, 108],
  oak: '#caa173',           // hull soles and steps
  lounge: '#96765a',        // greyer planks of the saloon platform
  weaveIn: '#bb9e78',       // woven covering, saloon (seen under warm light)
  weaveOut: '#aaa598',      // the same kind of covering in the cockpit, daylight
  sofa: '#d9c5ad',          // oatmeal linen
  cushionOut: '#a8a7a2',    // deck upholstery: heathered mid grey
  orange: '#d2500f',        // plain scatter cushions
  canvas: '#d8600f',        // sail bag, daggerboard covers, jib UV strip
  bootStripe: '#dc5a1c',
  band: '#929c99',          // upholstered band round the forward berths
  headliner: '#f2eee6',
  net: '#23282a',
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

/** Walnut veneer, upright grain: straight streaks with a few broad "cathedral" figures. */
const walnut = (g, n) => {
  const r = rng(5);
  g.fillStyle = PHOTO.walnut; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 14; k++) { g.fillStyle = rgba(r() < 0.6 ? PHOTO.walnutDark : PHOTO.walnutLight, 0.05 + r() * 0.07); g.fillRect(r() * n, 0, 8 + r() * 30, n); }
  g.lineWidth = 6; g.filter = 'blur(3px)';   // soft, broad figure: thin hard rings read as drawn lines at full scale
  for (const [cx, cy] of [[0.27, 0.3], [0.74, 0.72]]) for (let k = 1; k < 15; k++) {
    const w = k * n * 0.0125, h = n * (0.1 + k * 0.05);
    g.strokeStyle = rgba(PHOTO.walnutDark, 0.05 + r() * 0.07);
    for (const dy of [-n, 0, n]) { g.beginPath(); g.ellipse(cx * n, cy * n + dy, w, h, 0, 0, Math.PI * 2); g.stroke(); }
  }
  g.filter = 'none';
  for (let k = 0; k < 900; k++) {
    g.fillStyle = r() < 0.62 ? rgba(PHOTO.walnutDark, 0.05 + r() * 0.13) : rgba(PHOTO.walnutLight, 0.05 + r() * 0.12);
    g.fillRect(r() * n, r() * n - n * 0.2, 1, n * (0.15 + r() * 0.7));
  }
};

const boards = (hex, seed, seam) => (g, n) => {
  const r = rng(seed), w = n / 4, c = new THREE.Color(hex).getHex(THREE.SRGBColorSpace), ch = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  for (let i = 0; i < 4; i++) {
    const v = 0.93 + r() * 0.12;
    g.fillStyle = `rgb(${ch.map((x) => Math.min(255, Math.round(x * v)))})`; g.fillRect(i * w, 0, w + 1, n);
    for (let k = 0; k < 90; k++) {
      g.fillStyle = `rgba(${r() < 0.6 ? '92,62,34' : '255,238,208'},${0.04 + r() * 0.08})`;
      g.fillRect(i * w + r() * w, r() * n, 1 + r() * 2, n * (0.2 + r() * 0.6));
    }
    g.fillStyle = seam; g.fillRect(i * w, 0, 1.5, n); g.fillRect(i * w, n * ((i * 0.37) % 1), w, 1.5);
  }
};

const woven = (base, seed) => (g, n) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    g.fillStyle = `rgba(${(i + j) % 2 ? '84,76,64' : '250,245,234'},${0.14 + r() * 0.2})`;
    g.fillRect(i * 8 + 1, j * 8 + 1, 6, 6);
  }
};

// ------------------------------------------------------------ textile atlas

/** One texture holds every patterned fabric, so cushions, throws and baskets cost a single draw call. */
export const CELLS = 4;
export const CLOTH = { rust: 0, orange: 1, blue: 2, tan: 3, ikat: 4, navy: 5, tanThrow: 6, tartan: 7, plaid: 8, throwStripe: 9, headboard: 10, basket: 11, sand: 12 };

function atlas(g, size) {
  const n = size / CELLS, r = rng(17);
  const cell = (i, draw) => {
    g.save(); g.translate((i % CELLS) * n, Math.floor(i / CELLS) * n); g.beginPath(); g.rect(0, 0, n, n); g.clip();
    draw();
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`; g.fillRect(r() * n, r() * n, 2, 2); } // weave
    g.restore();
  };
  const stripes = (list, across) => { // [width, colour, rung colour?]
    const sum = list.reduce((a, [w]) => a + w, 0); let x = 0;
    for (const [w, c, rung] of list) {
      const a = (x / sum) * n, b = (w / sum) * n;
      const bar = (u, v, du, dv) => (across ? g.fillRect(v, u, dv, du) : g.fillRect(u, v, du, dv));
      g.fillStyle = c; bar(a, 0, b + 1, n);
      if (rung) { g.fillStyle = rung; for (let y = 0; y < n; y += 8) bar(a, y, b, 3); }
      x += w;
    }
  };
  const R = '#b8431a', K = '#2b2723', C = '#dcc5a0', G = '#2f5650', B = '#6b4030', W = '#c9c0b2';
  cell(CLOTH.rust, () => stripes([[9, R], [2, K], [5, C, R], [3, R], [5, C, R], [2, K], [6, R], [5, C, R], [2, W], [3, K], [9, R], [6, G], [2, W], [8, R], [4, B], [8, R], [2, K], [14, W, K]]));
  cell(CLOTH.orange, () => { g.fillStyle = PHOTO.orange; g.fillRect(0, 0, n, n); });
  const U = '#467079', P = '#a9b8ba', O = '#c8742c', E = '#e0d3bd';
  cell(CLOTH.blue, () => stripes([[10, U], [4, P], [9, U], [3, E], [2, K], [3, E], [4, O], [2, E], [4, O], [2, E], [4, O], [3, E], [2, K], [3, E], [9, U], [5, P], [10, U]]));
  cell(CLOTH.tan, () => stripes(Array.from({ length: 60 }, (_, k) => [1 + (k % 3), ['#e4d4c2', '#b8967c', '#e0cfbc', '#9a8480', '#e8d8c6', '#c4906e'][k % 6]]), true));
  const motif = (base, line, mark) => {
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let b = 0; b < 5; b++) {
      const y = (b / 5) * n;
      g.fillStyle = line; g.fillRect(0, y, n, 4); g.fillRect(0, y + 8, n, 3);
      g.fillStyle = mark;
      for (let k = 0; k < 32; k++) { const d = Math.abs((k % 8) - 4); g.fillRect(k * 8, y + 18 + d * 3.5, 6, 3); g.fillRect(k * 8, y + 46 - d * 3.5, 6, 3); }
    }
  };
  cell(CLOTH.ikat, () => motif('#3a3932', '#b0562a', '#b5a68c'));
  cell(CLOTH.navy, () => motif('#1f2d3b', '#b07a3a', '#9aa7ac'));
  cell(CLOTH.tanThrow, () => {
    g.fillStyle = '#c79d78'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(122,78,48,0.42)'; g.lineWidth = 2;
    for (let y = -n; y < n * 2; y += 6) { g.beginPath(); for (let x = 0; x <= n; x += 8) g.lineTo(x, y + ((x / 8) % 2 ? 6 : 0)); g.stroke(); }
  });
  const checks = (cols, rows, pal, waffle) => {
    const a = [], b = []; let x = 0, y = 0;
    for (let i = 0; i < cols; i++) a.push(0.6 + r() * 0.9); for (let j = 0; j < rows; j++) b.push(0.6 + r() * 0.9);
    const sa = a.reduce((p, q) => p + q, 0), sb = b.reduce((p, q) => p + q, 0);
    for (let i = 0; i < cols; i++) { y = 0; for (let j = 0; j < rows; j++) { g.fillStyle = pal[(i * 2 + j * 3 + ((i * j) % 2)) % pal.length]; g.fillRect(x, y, (a[i] / sa) * n + 1, (b[j] / sb) * n + 1); y += (b[j] / sb) * n; } x += (a[i] / sa) * n; }
    if (waffle) { g.fillStyle = 'rgba(20,18,16,0.28)'; for (let k = 0; k < n; k += 8) { g.fillRect(k, 0, 3, n); g.fillRect(0, k, n, 3); } }
  };
  cell(CLOTH.tartan, () => checks(5, 5, ['#e08a45', '#93a19f', '#2f3a3b', '#c9672e', '#6d7d78', '#7d2f1c', '#b3b5a6'], true));
  cell(CLOTH.plaid, () => checks(8, 5, ['#6f7f86', '#b0552e', '#d9c6a3', '#2d3346', '#8fa0a3', '#b9813f', '#7a3426'], false));
  cell(CLOTH.throwStripe, () => stripes([[6, '#6f4b48'], [1, C], [3, R], [1, '#4f716c'], [5, '#6f4b48'], [2, '#d98a3c'], [1, '#4f716c'], [4, R], [1, C], [5, '#5d4144'], [2, '#4f716c'], [3, '#d98a3c'], [6, '#6f4b48']], true));
  cell(CLOTH.headboard, () => stripes(Array.from({ length: 28 }, (_, k) => [1 + ((k * 7) % 4), ['#cfc6bb', '#b5ada4', '#d8d0c5', '#c3bab0'][k % 4]])));
  cell(CLOTH.basket, () => {
    g.fillStyle = '#d3a565'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { g.fillStyle = ['#26211d', '#c65a1e', '#e0c08a', '#26211d', '#d3a565'][(i + j * 2) % 5]; g.fillRect((i / 12) * n, (j / 8) * n + 2, n / 12, n / 8 - 4); }
  });
  cell(CLOTH.sand, () => stripes(Array.from({ length: 30 }, (_, k) => [k % 2 ? 1 : 2, ['#dccdb5', '#c9966a', '#e6dac6', '#b9ab95'][k % 4]]), true));
}

/** Mirror: pale grey glass crossed by soft diagonal bands of light and shade, so it reads as a reflection, not a grey board. Tiles both ways. */
const sheen = (g, n) => {
  g.fillStyle = '#b8c3c7'; g.fillRect(0, 0, n, n); g.filter = 'blur(3px)';
  for (const [x, w, c] of [[0.08, 0.2, 'rgba(244,247,248,.5)'], [0.36, 0.05, 'rgba(250,252,253,.45)'], [0.55, 0.24, 'rgba(228,234,236,.35)'], [0.86, 0.05, 'rgba(70,64,58,.16)']])
    for (const dx of [-n, 0, n]) { g.fillStyle = c; g.beginPath(); g.moveTo(x * n + dx, 0); g.lineTo((x + w) * n + dx, 0); g.lineTo((x + w) * n + dx - n, n); g.lineTo(x * n + dx - n, n); g.fill(); }
  g.filter = 'none';
};

// --------------------------------------------------------------- deco atlas

/** Plain colours for ropes, fruit, instruments and other small things, 32 px each along the top of the deco atlas. */
export const PAINT = [['white', '#f3f2ee'], ['shadow', '#a9a8a3'], ['red', '#b5342a'], ['blue', '#4a7fb8'], ['teal', '#58a894'], ['lime', '#b4bf57'], ['pink', '#c4606a'], ['yellow', '#d9c94f'],
  ['dark', '#1c1e20'], ['grey', '#8d9194'], ['hypalon', '#aeb3b6'], ['plate', '#d9cbb6'], ['banana', '#e0b23a'], ['citrus', '#dd7a26'], ['apple', '#7f9438'], ['bowl', '#8a5a30'],
  ['bottle', '#1c261a'], ['label', '#d8ab2e'], ['glaze', '#dde6e8'], ['tan', '#b88a58'], ['green', '#2f7d4b'], ['brass', '#b99a5a'], ['louvre', '#2a1c12'], ['mat', '#70716d'],
  ['rust', '#a8430c'], ['fog', '#d3d1ca'], ['leaf', '#4f6b3a'], ['steel', '#b6babd']];
/** Pictures in the atlas: [x, y, width, height] in pixels. All drawn here; the cabin pictures only follow the subjects of the real ones. */
export const DECO = { size: 1024, sunset: [0, 40, 200, 290], tree: [210, 40, 200, 270], hills: [420, 40, 360, 200], rocks: [790, 40, 190, 190], grille: [420, 250, 180, 92],
  switches: [610, 250, 240, 160], dial: [860, 250, 128, 128], keypad: [860, 390, 128, 140], rockers: [610, 420, 100, 120], socket: [720, 420, 120, 80], wc: [720, 510, 140, 100],
  labels: [420, 350, 120, 160], placemat: [0, 340, 256, 180], helmmat: [0, 530, 400, 200] };

function deco(g) {
  const r = rng(41);
  PAINT.forEach(([, c], i) => { g.fillStyle = c; g.fillRect(i * 32, 0, 32, 32); });
  const on = (name, draw) => { const [x, y, w, h] = DECO[name]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(w, h); g.restore(); };
  const sky = (h, stops) => { const f = g.createLinearGradient(0, 0, 0, h); stops.forEach(([a, c]) => f.addColorStop(a, c)); g.fillStyle = f; };
  const streaks = (w, y0, y1, n, cols) => { for (let k = 0; k < n; k++) { g.fillStyle = cols[k % cols.length]; g.fillRect(r() * w - 40, y0 + r() * (y1 - y0), 30 + r() * w * 0.6, 1 + r() * 4); } };
  const ridge = (w, h, y, amp, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); let v = y; for (let x = 0; x <= w; x += 8) { v += (r() - 0.5) * amp; g.lineTo(x, v); } g.lineTo(w, h); g.fill(); };
  on('sunset', (w, h) => {
    sky(h, [[0, '#6d6470'], [0.3, '#c9713a'], [0.52, '#f3b457'], [0.56, '#a86a5e'], [0.72, '#c98a62'], [1, '#54404a']]); g.fillRect(0, 0, w, h);
    streaks(w, 0, h * 0.5, 60, ['rgba(250,190,110,.28)', 'rgba(90,60,80,.25)', 'rgba(230,120,50,.25)']); streaks(w, h * 0.56, h, 60, ['rgba(255,215,160,.22)', 'rgba(60,40,60,.25)']);
  });
  on('tree', (w, h) => {
    sky(h, [[0, '#6d4a78'], [0.4, '#b0667c'], [0.68, '#e79a52'], [0.78, '#d97a36'], [0.8, '#4a2f2a'], [1, '#2a1c1a']]); g.fillRect(0, 0, w, h);
    ridge(w, h, h * 0.84, 7, '#2f211d'); g.strokeStyle = '#1f1512'; g.lineCap = 'round';
    const limb = (x, y, a, l, k) => { const X = x + Math.cos(a) * l, Y = y - Math.sin(a) * l; g.lineWidth = Math.max(1.5, k * k * 0.75); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (k > 1) for (const d of [-0.42, 0.05, 0.45]) limb(X, Y, a + d + (r() - 0.5) * 0.2, l * 0.66, k - 1); else { g.fillStyle = '#2b1f16'; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fill(); } };
    limb(w * 0.6, h * 0.88, 1.6, h * 0.24, 5);
  });
  on('hills', (w, h) => {
    sky(h, [[0, '#8f7f98'], [0.35, '#c9a7a4'], [0.5, '#e6cfae'], [1, '#b98a4a']]); g.fillRect(0, 0, w, h); streaks(w, 0, h * 0.35, 40, ['rgba(245,235,235,.35)', 'rgba(90,70,110,.28)']);
    ridge(w, h, h * 0.4, 9, '#6f6b8c'); ridge(w, h, h * 0.52, 7, '#8d7a78'); ridge(w, h, h * 0.62, 5, '#b4935a'); ridge(w, h, h * 0.76, 5, '#c9a65c'); streaks(w, h * 0.66, h, 60, ['rgba(120,90,40,.3)', 'rgba(235,205,130,.3)']);
    g.fillStyle = '#a8352c'; for (let k = 0; k < 11; k++) { g.save(); g.translate(w * 0.22, h * 0.9); g.rotate((k - 5) * 0.26); g.fillRect(-2, -30, 4, 30); g.restore(); }
  });
  on('rocks', (w, h) => {
    sky(h, [[0, '#8fa0a4'], [0.35, '#c7b79c'], [0.4, '#5c7a80'], [1, '#39494c']]); g.fillRect(0, 0, w, h); ridge(w, h, h * 0.36, 8, '#5f6a62');
    for (let k = 0; k < 26; k++) { g.fillStyle = ['#8a7b66', '#6a6054', '#a39278', '#51514b'][k % 4]; g.beginPath(); g.ellipse(r() * w, h * (0.55 + r() * 0.45), 12 + r() * 30, 8 + r() * 18, r(), 0, 7); g.fill(); }
  });
  on('grille', (w, h) => { g.fillStyle = '#efeee9'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1c1d'; for (let k = 0; k < 5; k++) g.fillRect(w * 0.1, h * (0.15 + k * 0.155), w * 0.8, h * 0.075); g.strokeStyle = '#cfcdc6'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); });
  const key = (x, y, w, h, c, dot) => { g.fillStyle = '#34373a'; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3); if (dot) { g.fillStyle = dot; g.fillRect(x + w * 0.35, y + h * 0.2, w * 0.3, 3); } };
  on('switches', (w, h) => {
    g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, w, h); g.fillStyle = '#16384c'; g.fillRect(14, 14, 110, 62); g.fillStyle = '#bfe3ee'; g.font = 'bold 20px sans-serif'; g.fillText('26.8 V', 26, 42); g.fillText('98 %', 26, 66);
    for (let k = 0; k < 8; k++) key(12 + k * 27.5, 92, 22, 24, '#1d2022', k % 3 ? '#4fae6a' : '#c9503e'); for (let k = 0; k < 8; k++) key(12 + k * 27.5, 124, 22, 24, '#1d2022', k % 2 ? '#4fae6a' : '');
    g.fillStyle = '#26292c'; g.fillRect(140, 14, 84, 62); for (let k = 0; k < 12; k++) key(146 + (k % 4) * 19, 20 + Math.floor(k / 4) * 18, 14, 13, '#3a3e42');
  });
  on('dial', (w) => {
    g.fillStyle = '#101214'; g.fillRect(0, 0, w, w); const c = w / 2; g.fillStyle = '#c9cdd0'; g.beginPath(); g.arc(c, c, c * 0.96, 0, 7); g.fill(); g.fillStyle = '#12182c'; g.beginPath(); g.arc(c, c, c * 0.8, 0, 7); g.fill();
    g.strokeStyle = '#5d7fb0'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c * 0.62, 2.4, 6.9); g.stroke(); g.fillStyle = '#d7e3f2'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('0.0', c, c + 10); g.textAlign = 'left';
  });
  on('keypad', (w, h) => {
    g.fillStyle = '#2a2d30'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4e52'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = '#0d1012'; g.fillRect(16, 14, w - 32, 74); g.fillStyle = '#6f8a94'; g.font = 'bold 30px sans-serif'; g.fillText('121°', 30, 62);
    for (let k = 0; k < 4; k++) key(16 + k * 25, 98, 21, 24, '#23272a');
  });
  on('rockers', (w, h) => { g.fillStyle = '#0f1012'; g.fillRect(0, 0, w, h); for (const x of [8, 54]) { key(x, 10, 38, 100, '#232628'); g.fillStyle = '#d8dadb'; g.fillRect(x + 12, 26, 14, 3); g.fillRect(x + 12, 88, 14, 3); g.fillStyle = '#17191b'; g.fillRect(x + 4, 58, 30, 3); } });
  on('socket', (w, h) => { g.fillStyle = '#f6f5f1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c4c2bb'; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10); for (const x of [0.28, 0.72]) { g.fillStyle = '#e4e2dc'; g.beginPath(); g.arc(w * x, h / 2, 20, 0, 7); g.fill(); g.fillStyle = '#2b2c2d'; for (const [a, b] of [[-7, -5], [7, -5], [0, 8]]) g.fillRect(w * x + a - 2, h / 2 + b - 3, 4, 6); } });
  on('wc', (w, h) => { g.fillStyle = '#f7f6f3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfccc4'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = '#9aa0a2'; for (const x of [0.36, 0.64]) { g.beginPath(); g.arc(w * x, h / 2, 9, 0, 7); g.fill(); } });
  on('labels', (w, h) => { g.fillStyle = '#f3f2ee'; g.fillRect(0, 0, w, h); for (const y of [6, 86]) { g.fillStyle = '#26282a'; g.fillRect(20, y, 30, 26); g.fillRect(66, y, 30, 26); for (let k = 0; k < 5; k++) g.fillRect(14, y + 34 + k * 7, 60 + r() * 30, 2); } });
  on('placemat', (w, h) => { g.fillStyle = '#c3a063'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 8) { g.fillStyle = (x / 8 + y / 6) % 2 ? 'rgba(96,66,28,.42)' : 'rgba(250,226,170,.35)'; g.fillRect(x, y, 7, 5); } });
  on('helmmat', (w, h) => { // the cut-out mat at the saloon door
    g.fillStyle = '#a7a399'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8b887f'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#2c2b29';
    for (let k = 0; k < 11; k++) for (const [a, b] of k > 3 && k < 7 ? [[0.14, 0.3], [0.7, 0.86]] : [[0.14, 0.46], [0.54, 0.86]]) { g.beginPath(); g.roundRect(40 + k * 30, h * a, 11, h * (b - a), 5); g.fill(); }
  });
}

// ---------------------------------------------------------------- materials

let cache = null;
/** This boat's own materials, and (as `shared`) the common set with a few entries swapped. */
export function finishes(M) {
  if (cache) return cache;
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial({ shadowSide: THREE.DoubleSide, ...p }), { name: `b502-${name}` });
  const two = { side: THREE.DoubleSide };
  const X = {}, grain = tex(1024, 1.15, 1.5, walnut);
  X.walnut = std('walnut', { map: grain, roughness: 0.48 });
  X.walnut2 = std('walnut-2s', { map: grain, roughness: 0.48, ...two });
  X.oak = std('oak-sole', { map: tex(512, 0.72, 1.9, boards(PHOTO.oak, 9, 'rgba(86,60,36,.5)')), roughness: 0.5 });
  X.lounge = std('platform', { map: tex(512, 0.6, 1.8, boards(PHOTO.lounge, 14, 'rgba(50,36,24,.5)')), roughness: 0.55 });
  X.weave = std('woven-floor', { map: tex(128, 0.06, 0.06, woven(PHOTO.weaveIn, 3)), roughness: 0.95 });
  X.weaveOut = std('woven-deck', { map: tex(128, 0.06, 0.06, woven(PHOTO.weaveOut, 4)), roughness: 0.95 });
  X.pewter = std('deck-cushion', { map: tex(128, 0.14, 0.14, cloth(PHOTO.cushionOut, 6, 0.1)), roughness: 0.95 });
  X.cream = std('saloon-upholstery', { map: tex(128, 0.16, 0.16, cloth(PHOTO.sofa, 7, 0.06)), roughness: 1 });
  X.canvas = std('orange-canvas', { map: tex(128, 0.3, 0.3, cloth(PHOTO.canvas, 8, 0.04)), roughness: 0.9, ...two });
  X.band = std('berth-band', { color: PHOTO.band, roughness: 0.6 });
  X.textile = std('textiles', { map: tex(1024, 1, 1, atlas), roughness: 1, ...two });
  X.boot = std('boot-stripe', { color: PHOTO.bootStripe, roughness: 0.5 });
  // a true mirror would reflect the outdoor sky map (no local reflections), which reads as a hole in the wall
  X.mirror = std('mirror', { map: tex(256, 1.6, 1.6, sheen), roughness: 0.18, metalness: 0.15 });
  X.screen = std('display', { color: 0x1d4a66, emissive: 0x12384f, emissiveIntensity: 0.8, roughness: 0.2 });
  X.led = std('led-strip', { color: 0xffe2b0, emissive: 0xffc773, emissiveIntensity: 1.1, roughness: 0.8 });
  X.led.userData.noShadow = true;
  X.deco = std('deco', { map: tex(1024, 1, 1, deco), roughness: 0.55 });
  // smoked film on the outside of the saloon windows: seen from outside only, so the view out stays clear
  X.tint = std('window-tint', { color: 0x0a0e11, roughness: 0.05, transparent: true, opacity: 0.7, depthWrite: false, envMapIntensity: 0.6 });
  X.tint.userData.noShadow = true; X.tint.userData.noReceive = true;

  const lining = tex(256, 1.22, 1.22, (g, n) => { // white panels with fine joints
    g.fillStyle = PHOTO.headliner; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(104,96,86,0.16)'; g.fillRect(0, 0, n, 1); g.fillRect(0, 0, 1, n);
  });
  const S = { ...M };
  S.liner = std('liner', { map: lining, roughness: 0.95 });
  S.liner2 = std('liner-2s', { map: lining, roughness: 0.95, ...two });
  S.net = std('trampoline', { // open dark mesh
    map: tex(64, 0.05, 0.05, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = PHOTO.net; g.fillRect(0, 0, n, 20); g.fillRect(0, 0, 20, n); }), // just over half covered, so it reads as solid, not speckled, from afar
    alphaTest: 0.5, roughness: 0.9, ...two,
  });
  S.net.userData.noShadow = true;
  X.shared = S;
  return (cache = X);
}
