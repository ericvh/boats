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
  g.lineWidth = 1.4;
  for (const [cx, cy] of [[0.27, 0.3], [0.74, 0.72]]) for (let k = 1; k < 15; k++) {
    const w = k * n * 0.0125, h = n * (0.1 + k * 0.05);
    g.strokeStyle = rgba(PHOTO.walnutDark, 0.16 + r() * 0.2);
    for (const dy of [-n, 0, n]) { g.beginPath(); g.ellipse(cx * n, cy * n + dy, w, h, 0, 0, Math.PI * 2); g.stroke(); }
  }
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
  X.mirror = std('mirror', { color: 0xb4c0c5, roughness: 0.22, metalness: 0.15 });
  X.screen = std('display', { color: 0x1d4a66, emissive: 0x12384f, emissiveIntensity: 0.8, roughness: 0.2 });
  X.led = std('led-strip', { color: 0xffe2b0, emissive: 0xffc773, emissiveIntensity: 1.1, roughness: 0.8 });
  X.led.userData.noShadow = true;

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
