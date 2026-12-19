// One material that carries the small printed and coloured things on both of these boats: rope and plastic colours,
// cushion prints, louvres, pleated blinds, sockets, switch panels. Each lives in its own cell of one drawn texture,
// so any number of them costs a single draw call. Everything is drawn here; nothing comes from a photograph.

import * as THREE from 'three';
import { rng } from '../../materials.js';

const W = 2048, H = 1024, GUT = 4;

/** Flat colours, by eye from the photos of the example boat and a second example boat. */
const SWATCH = {
  ropeBlue: '#2f74a8', ropeGreen: '#1f7a45', ropeYellow: '#d9cf52', ropeRed: '#b3262b', ropeBlack: '#2b2c2f', rope: '#e6e2d6',
  plastic: '#eceae4', joint: '#a9a59c', jointDark: '#6f6a63', grey: '#8f9294', mid: '#5d6064', dark: '#26282b', black: '#141517',
  red: '#c0282c', green: '#2f9a50', aqua: '#5fb7b4', cream: '#eadfc8', chrome: '#d7dadc', boom: '#cfd0ce', rubber: '#35373a', led: '#9fd4ff', tan: '#b08a5c',
};

const fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
const box = (g, x, y, w, h, c, r = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const speckle = (base, seed, k = 0.07) => (g, w, h) => {
  const r = rng(seed); fill(g, w, h, base);
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = (r() - 0.5) * 2 * k; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2); }
  for (const [a, b, c, d] of [[0, 0, w, 3], [0, h - 3, w, 3], [0, 0, 3, h], [w - 3, 0, 3, h]]) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(a, b, c, d); } // edge seam
};

/** Printed cells: name -> [width, height, draw(g, w, h)]. P is the boat's palette. */
const prints = (P) => ({
  leaf: [256, 148, (g, w, h) => {                                   // scatter cushion with pale leaves on black
    const r = rng(17); fill(g, w, h, '#1d1f22');
    for (let k = 0; k < 26; k++) {
      g.save(); g.translate(r() * w, r() * h); g.rotate(r() * Math.PI * 2);
      g.fillStyle = P.leaf[k % P.leaf.length]; g.beginPath(); g.ellipse(0, 0, 30 + r() * 14, 8 + r() * 5, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#1d1f22'; g.lineWidth = 2; g.beginPath(); g.moveTo(-42, 0); g.lineTo(42, 0); g.stroke(); g.restore();
    }
  }],
  cushDark: [128, 128, speckle(P.cushDark, 10)], cushPale: [128, 128, speckle(P.cushPale, 11)], pillow: [192, 128, speckle(P.pillow, 8, 0.05)],
  world: [512, 256, (g, w, h) => {                                  // chart of the world cut into the cockpit table, coasts drawn freehand
    const r = rng(52), at = ([lon, lat]) => [((lon + 180) / 360) * w, ((82 - lat) / 142) * h];
    fill(g, w, h, P.table); for (let k = 0; k < 420; k++) { g.fillStyle = r() < 0.6 ? `rgba(22,10,2,${0.05 + r() * 0.12})` : `rgba(214,150,88,${0.04 + r() * 0.1})`; g.fillRect(r() * w - 60, r() * h, w * (0.1 + r() * 0.5), 1 + r()); }
    g.strokeStyle = g.fillStyle = 'rgba(28,14,6,.8)'; g.lineWidth = 1.6; g.lineJoin = 'round';
    for (const land of [
      [[-166, 66], [-156, 71], [-125, 70], [-95, 68], [-82, 63], [-94, 58], [-80, 52], [-77, 60], [-64, 59], [-56, 52], [-66, 45], [-75, 37], [-81, 26], [-90, 30], [-97, 26], [-95, 18], [-88, 21], [-84, 10], [-78, 8], [-92, 14], [-106, 21], [-114, 30], [-124, 40], [-124, 49], [-134, 58], [-152, 60], [-165, 55], [-158, 59]],
      [[-78, 8], [-62, 10], [-50, 0], [-35, -6], [-39, -17], [-48, -27], [-58, -37], [-66, -46], [-68, -54], [-75, -50], [-71, -30], [-71, -18], [-81, -5]],
      [[-17, 15], [-16, 25], [-6, 35], [10, 37], [20, 31], [33, 31], [43, 11], [51, 11], [40, -4], [40, -16], [32, -28], [19, -35], [12, -17], [9, 1], [-8, 5]],
      [[-9, 37], [-1, 43], [-4, 48], [8, 54], [10, 59], [5, 61], [16, 69], [28, 71], [42, 66], [68, 69], [104, 77], [140, 72], [178, 68], [162, 60], [156, 52], [140, 54], [130, 43], [122, 38], [121, 30], [108, 20], [104, 9], [98, 9], [90, 22], [80, 14], [77, 8], [72, 20], [58, 25], [50, 28], [56, 18], [44, 13], [35, 30], [36, 37], [27, 37], [22, 37], [13, 45], [17, 39], [8, 44], [3, 42]],
      [[114, -22], [131, -12], [142, -11], [153, -27], [147, -39], [131, -32], [116, -35]], [[-52, 61], [-22, 70], [-20, 80], [-55, 80], [-58, 75]], [[44, -25], [50, -15], [47, -25]], [[96, 5], [106, -6], [103, 0]], [[109, 1], [117, 6], [116, -4]], [[131, -1], [150, -10], [138, -8]], [[166, -46], [178, -38], [172, -44]], [[-5, 50], [1, 52], [-5, 58]], [[131, 33], [141, 41], [140, 35]],
    ]) { g.beginPath(); land.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p))); g.closePath(); g.stroke(); g.globalAlpha = 0.16; g.fill(); g.globalAlpha = 1; }
  }],
  pleat: [64, 256, (g, w, h) => {                                   // pleated blind, folds across v
    for (let y = 0; y < h; y += 8) { const a = g.createLinearGradient(0, y, 0, y + 8); a.addColorStop(0, '#f2efe8'); a.addColorStop(0.55, '#dcd7cc'); a.addColorStop(1, '#b9b3a6'); g.fillStyle = a; g.fillRect(0, y, w, 8); }
  }],
  louvre: [256, 48, (g, w, h) => {                                  // black air outlet with slats
    fill(g, w, h, '#101113'); for (let y = 4; y < h - 4; y += 11) { g.fillStyle = '#3c3e41'; g.fillRect(4, y, w - 8, 4); g.fillStyle = '#22262b'; g.fillRect(4, y + 4, w - 8, 2); }
  }],
  grille: [128, 128, (g, w, h) => {                                 // white return-air grille
    fill(g, w, h, '#e9e7e1'); for (let y = 10; y < h - 10; y += 9) { g.fillStyle = '#8d8a84'; g.fillRect(10, y, w - 20, 4); g.fillStyle = '#ffffff'; g.fillRect(10, y + 4, w - 20, 1); }
  }],
  speaker: [96, 96, (g, w, h) => {
    fill(g, w, h, '#efede7'); dot(g, 48, 48, 41, '#d3d0c9'); for (let y = 10; y < h - 8; y += 5) for (let x = 10; x < w - 8; x += 5) if (Math.hypot(x - 48, y - 48) < 37) { g.fillStyle = '#8b8882'; g.fillRect(x, y, 2, 2); }
  }],
  books: [256, 96, (g, w, h) => {
    const r = rng(41); fill(g, w, h, '#2a241d');
    for (let x = 2; x < w - 10;) { const b = 12 + r() * 16, t = 4 + r() * 22; const c = ['#2d5f86', '#8fb8c9', '#d8d2c2', '#3f7f86', '#b8533e', '#e4d9a8', '#345063'][(r() * 7) | 0]; g.fillStyle = c; g.fillRect(x, t, b, h); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + b * 0.3, t + 14, b * 0.4, 30); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + b - 1, t, 1, h); x += b; }
  }],
  hob: [256, 164, (g, w, h) => {                                    // glass hob: four rings and touch keys
    fill(g, w, h, '#0d0e10'); g.strokeStyle = '#5a5d61'; g.lineWidth = 2;
    for (const [x, y, r] of [[60, 48, 30], [60, 118, 34], [192, 48, 34], [192, 118, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.stroke(); }
    for (let i = 0; i < 5; i++) dot(g, 112 + i * 9, 150, 2, '#b9bcc0');
  }],
  breakers: [224, 72, (g, w, h) => {                                // breaker and switch panel
    fill(g, w, h, '#17181a'); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { box(g, 10 + i * 23, 8 + j * 32, 13, 22, '#3a3c40', 2); g.fillStyle = i % 4 === 2 ? '#c0282c' : '#8f9296'; g.fillRect(13 + i * 23, 11 + j * 32, 7, 5); g.fillStyle = '#c9ccd0'; g.fillRect(11 + i * 23, 33 + j * 32, 11, 2); }
  }],
  vhf: [112, 72, (g, w, h) => { fill(g, w, h, '#1a1b1d'); box(g, 10, 10, 58, 32, '#6f8078'); g.fillStyle = '#28302c'; for (const [x, y, l] of [[15, 16, 30], [15, 24, 44], [15, 32, 22]]) g.fillRect(x, y, l, 4); dot(g, 90, 26, 13, '#33363a'); dot(g, 90, 26, 9, '#1d1f21'); for (let i = 0; i < 5; i++) box(g, 10 + i * 19, 52, 14, 10, '#3a3d41', 2); }],
  socket: [96, 56, (g, w, h) => {                                   // double socket with switches
    fill(g, w, h, '#6b6d70'); box(g, 3, 3, w - 6, h - 6, '#585a5d'); for (const x of [26, 70]) { g.fillStyle = '#17181a'; g.fillRect(x - 3, 14, 6, 9); g.fillRect(x - 11, 30, 7, 5); g.fillRect(x + 4, 30, 7, 5); } g.fillStyle = '#d9dadb'; g.fillRect(44, 12, 8, 12);
  }],
  touch: [96, 56, (g, w, h) => { fill(g, w, h, '#111214'); box(g, 4, 4, w - 8, h - 8, '#1b1d20'); for (const x of [28, 68]) { g.strokeStyle = '#4f9dff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, 28, 10, 0, 7); g.stroke(); dot(g, x, 28, 3, '#9fcbff'); } }], // two lit buttons
  thermo: [72, 64, (g, w, h) => { fill(g, w, h, '#101113'); g.fillStyle = '#8fd0ff'; g.font = 'bold 22px sans-serif'; g.fillText('20.5', 12, 30); g.fillStyle = '#5c7f9a'; for (let i = 0; i < 4; i++) g.fillRect(12 + i * 13, 42, 8, 8); }],
  keypad: [64, 104, (g, w, h) => {                                  // autopilot keys
    fill(g, w, h, '#17181b'); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) box(g, 9 + i * 26, 22 + j * 22, 20, 14, j === 1 && i === 0 ? '#c8352f' : '#34373b', 5); box(g, 18, 88, 28, 10, '#34373b', 4);
  }],
  rotary: [64, 136, (g, w, h) => {                                  // plotter remote: keys and a turn knob
    fill(g, w, h, '#17181b'); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) box(g, 7 + i * 18, 14 + j * 16, 14, 10, '#33363a'); dot(g, 32, 76, 22, '#2b2d30'); dot(g, 32, 76, 15, '#0d0e10'); g.strokeStyle = '#5a5d61'; g.lineWidth = 1.5; g.beginPath(); g.arc(32, 76, 18, 0, 7); g.stroke(); for (let i = 0; i < 3; i++) box(g, 7 + i * 18, 110, 14, 10, '#33363a');
  }],
  stop: [64, 64, (g, w, h) => { fill(g, w, h, '#17181b'); dot(g, 32, 32, 26, '#2a2c2f'); for (const x of [22, 42]) dot(g, x, 32, 7, '#c0392f'); }], // engine start and stop
  keys: [128, 80, (g, w, h) => { fill(g, w, h, '#1a1b1d'); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { box(g, 8 + i * 29, 10 + j * 33, 22, 22, '#2f3236', 3); g.fillStyle = '#cfd2d5'; g.fillRect(14 + i * 29, 16 + j * 33, 9, 2); g.fillStyle = i === 1 ? '#c8352f' : '#6f7377'; g.fillRect(14 + i * 29, 24 + j * 33, 9, 3); } }],
  oven: [256, 40, (g, w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#cfd1d2'); a.addColorStop(1, '#a5a8aa'); g.fillStyle = a; g.fillRect(0, 0, w, h); box(g, 104, 9, 48, 22, '#111214'); g.fillStyle = '#7fb4d8'; g.fillRect(114, 16, 8, 8); g.fillRect(126, 16, 4, 8); g.fillRect(134, 16, 8, 8); }],
  fridge: [128, 24, (g, w, h) => { fill(g, w, h, '#b9bcbe'); box(g, 20, 4, 88, 16, '#17181a'); for (let i = 0; i < 4; i++) box(g, 26 + i * 12, 9, 8, 6, '#55595d', 2); g.fillStyle = '#8fd0ff'; g.fillRect(82, 8, 6, 8); g.fillRect(92, 8, 6, 8); }],
  woven: [128, 128, (g, w, h) => {                                  // round mat of plaited seagrass
    fill(g, w, h, '#9a7442'); for (let r = 4; r < 92; r += 8) for (let a = 0; a < r * 0.8 + 6; a++) { const q = (a / (r * 0.8 + 6)) * Math.PI * 2 + r; g.save(); g.translate(64 + Math.cos(q) * r, 64 + Math.sin(q) * r); g.rotate(q + 0.9); box(g, -4.5, -2.6, 9, 5.2, a % 2 ? '#c69c62' : '#b1854d', 2.4); g.restore(); }
  }],
  carpet: [128, 64, speckle('#4b4d50', 33, 0.14)],
  ribs: [96, 96, (g, w, h) => { fill(g, w, h, '#f4f4f2'); for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) { const o = (y / 12) % 2 ? 6 : 0; box(g, x + o + 1, y + 1, 9, 9, '#ffffff', 4); g.fillStyle = 'rgba(120,124,126,.25)'; g.fillRect(x + o + 2, y + 10, 8, 1.5); } }], // moulded shower floor
  seaPort: [128, 32, (g, w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#123f46'); a.addColorStop(1, '#3fa7a3'); g.fillStyle = a; g.fillRect(0, 0, w, h); }], // light off the water between the hulls
});

/** Draws the atlas and returns its material plus uv(name) -> [u0, v0, u1, v1]. */
export function makeAtlas(P, tag) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), cells = { ...prints(P) }, at = {};
  for (const [k, hex] of Object.entries(SWATCH)) cells[k] = [12, 12, (q, w, h) => fill(q, w, h, hex)];
  const order = Object.keys(cells).sort((a, b) => cells[b][1] - cells[a][1]);
  let x = GUT, y = GUT, row = 0;
  for (const k of order) {
    const [w, h, draw] = cells[k];
    if (x + w + GUT > W) { x = GUT; y += row + 2 * GUT; row = 0; }
    if (y + h + GUT > H) throw new Error('atlas is full');
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    // spread the edge into the gutter, so that the smaller mip levels do not pick up the neighbour
    g.drawImage(c, x, y, 1, h, x - GUT, y, GUT, h); g.drawImage(c, x + w - 1, y, 1, h, x + w, y, GUT, h);
    g.drawImage(c, x - GUT, y, w + 2 * GUT, 1, x - GUT, y - GUT, w + 2 * GUT, GUT); g.drawImage(c, x - GUT, y + h - 1, w + 2 * GUT, 1, x - GUT, y + h, w + 2 * GUT, GUT);
    at[k] = [(x + 0.5) / W, 1 - (y + h - 0.5) / H, (x + w - 0.5) / W, 1 - (y + 0.5) / H];
    x += w + 2 * GUT; row = Math.max(row, h);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.62, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  mat.name = `${tag}-atlas`;
  return { mat, uv: (k) => { if (!at[k]) throw new Error(`no atlas cell "${k}"`); return at[k]; } };
}
