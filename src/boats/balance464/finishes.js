// Balance 464 finishes.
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
export const CELLS = 4;
export const CLOTH = { wave: 0, navy: 1, knit: 2, mustard: 3, paleBlue: 4, throwNavy: 5, bedThrow: 6, fringe: 7, striped: 8, rug: 9, waffle: 10, white: 11, grate: 12 };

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
  cell(CLOTH.bedThrow, () => bars([[10, B], [2, D], [2, B], [5, D], [2, B], [2, D], [12, B], [2, D], [2, B], [5, D], [2, B], [2, D], [10, B], [1, D], [8, B]]));
  cell(CLOTH.fringe, () => { flat(B)(); for (let x = 0; x < n; x += 8) { g.fillStyle = 'rgba(90,76,64,.45)'; g.fillRect(x, 0, 3, n); } });
  cell(CLOTH.striped, () => bars(Array.from({ length: 26 }, (_, k) => [k % 2 ? 1 : 2.4, k % 2 ? '#a2968c' : '#e6dfd6'])));
  cell(CLOTH.rug, () => {
    flat('#2b2f4c')();
    const c = '#dcd5c9';
    for (let b = 0; b < 6; b++) { // bands of diamonds between plain stripes
      const x = (b / 6) * n; g.fillStyle = c; g.fillRect(x, 0, n * 0.022, n); g.fillRect(x + n * 0.038, 0, n * 0.012, n);
      for (let y = 0; y < n; y += 12) { const d = Math.abs(((y / 12) % 4) - 2); g.fillRect(x + n * (0.07 + d * 0.016), y, n * 0.03, 9); }
    }
  });
  cell(CLOTH.waffle, () => { flat(PHOTO.cover)(); g.fillStyle = 'rgba(120,112,106,0.08)'; for (let k = 0; k < n; k += 8) { g.fillRect(k, 0, 2, n); g.fillRect(0, k, n, 2); } }, 0.03);
  cell(CLOTH.white, flat('#f4f3f1'), 0.04);
  cell(CLOTH.grate, () => { // slotted aluminium door mat
    flat(PHOTO.grate)(); g.fillStyle = '#4c4b4e';
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const inset = j === 0 || j === 8 ? 0.02 : 0; g.fillRect(n * (0.08 + i * 0.22 + inset), n * (0.1 + j * 0.094), n * (0.18 - 2 * inset), n * 0.042); }
  }, 0.03);
}

// ---------------------------------------------------------------- materials

let cache = null;
/** This boat's own materials, and (as `shared`) the common set with a few entries swapped. */
export function finishes(M) {
  if (cache) return cache;
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial({ shadowSide: THREE.DoubleSide, ...p }), { name: `b464-${name}` });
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
  X.textile = std('textiles', { map: tex(1024, 1, 1, atlas), roughness: 1, ...two });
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
  L.liner = std('liner', { map: lining, roughness: 0.95 });
  L.liner2 = std('liner-2s', { map: lining, roughness: 0.95, ...two });
  L.net = std('trampoline', { // open dark mesh, a little over half covered so it reads as solid from afar
    map: tex(64, 0.05, 0.05, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = PHOTO.net; g.fillRect(0, 0, n, 20); g.fillRect(0, 0, 20, n); }),
    alphaTest: 0.5, roughness: 0.9, ...two,
  });
  L.net.userData.noShadow = true;
  X.shared = L;
  return (cache = X);
}
