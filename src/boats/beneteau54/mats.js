// Finishes particular to the Oceanis Yacht 54 and 60 (the rest come from src/materials.js).
// All drawn in code: walnut (the standard joinery, CRUISING WORLD and SAIL-WORLD), a pale oak
// sole, white lacquer panels, the dark grey hull band. Everything small or plain-coloured (handles,
// shadow gaps, lamps, appliances, scatter cushions, screens, deck fittings) is a cell of one atlas
// (src/boats/aura51/paint.js), so it all costs a single draw call. Shared by both boats.

import * as THREE from 'three';
import { tex, veneer, planks, rng } from '../../materials.js';
import { makeAtlas } from '../aura51/paint.js';

/** Plain colours: hex, roughness, metalness, glow. */
const SWATCHES = {
  gap: ['#1f1915', 0.95], black: ['#16181a', 0.6], handle: ['#2a2b2d', 0.35, 0.6], winch: ['#1a1b1d', 0.38, 0.1], rubber: ['#232527', 0.85],
  glow: ['#fff1d6', 0.5, 0, 1], led: ['#fff3dc', 0.5, 0, 1], navRed: ['#b3262b', 0.25], navGreen: ['#1f8a4c', 0.25], navWhite: ['#f4f2ec', 0.2],
  ovenGlass: ['#0d0f11', 0.06, 0.2], fridge: ['#9a9ea1', 0.3, 0.8], hob: ['#0f1012', 0.08, 0.2], white: ['#f4f4f2', 0.3], ceramic: ['#fbfbfa', 0.12],
  blind: ['#e6e1d7', 0.95], towel: ['#ece8e0', 1], towel2: ['#6f7f8c', 1], bedBase: ['#4a4b4e', 1], headboard: ['#8d8781', 1],
  duvet: ['#eeeae2', 1], throw: ['#5a6673', 1], navy: ['#2c3a52', 1], sand: ['#cdb894', 1], rust: ['#a95a40', 1], welt: ['#5d5f63', 0.9], weltLight: ['#a9a59f', 1],
  rope: ['#e6e2d6', 0.9], ropeBlue: ['#2f4f8a', 0.9], ropeRed: ['#a3312e', 0.9], clutch: ['#202224', 0.5], tube: ['#5a5f66', 0.8], tubeFloor: ['#3d4146', 0.9],
  glassDark: ['#1d2a1c', 0.1], paper: ['#efe9dc', 0.95], book1: ['#31506a', 0.8], book2: ['#a8473a', 0.8], book3: ['#cbb894', 0.8], green: ['#58724a', 0.95],
  canvas: ['#77746f', 0.92], canvasLight: ['#b3afa8', 0.9], screen: ['#0b0d0f', 0.1], bezel: ['#1b1d20', 0.4, 0.3],
};

/** Drawn pictures: x, y, width, height in the atlas, roughness, how to draw it, glow. */
const PICTURES = {
  chart: [0, 64, 256, 160, 0.08, (g, w, h) => {              // chart plotter page
    g.fillStyle = '#0a0d10'; g.fillRect(0, 0, w, h); g.fillStyle = '#86b6d6'; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#b9d7e8'; g.beginPath(); g.ellipse(90, 96, 78, 42, 0.5, 0, 7); g.fill();
    g.fillStyle = '#dccb8d'; g.beginPath(); g.moveTo(6, 62); g.bezierCurveTo(60, 40, 70, 120, 120, 112); g.bezierCurveTo(150, 108, 120, 150, 96, 154); g.lineTo(6, 154); g.fill();
    g.beginPath(); g.ellipse(196, 40, 26, 14, -0.4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(60,90,120,.35)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * 44, 6); g.lineTo(i * 44, h - 6); g.moveTo(6, i * 30); g.lineTo(w - 6, i * 30); g.stroke(); }
    g.strokeStyle = '#c2336b'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 130); g.lineTo(214, 72); g.stroke();
    g.fillStyle = '#10202c'; g.fillRect(w - 40, 6, 34, h - 12); g.fillStyle = '#dfe8ee'; g.font = 'bold 13px sans-serif'; ['7.4', '14', '048'].forEach((t, i) => g.fillText(t, w - 37, 34 + i * 44));
  }, 0.45],
  num: [256, 64, 96, 96, 0.1, (g, w, h) => {                  // single-figure instrument
    g.fillStyle = '#0b0d0f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f3438'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#e8ecef'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('7.4', w / 2, 58); g.font = '10px sans-serif'; g.fillText('BOAT SPEED', w / 2, 22);
  }, 0.4],
  ship: [352, 64, 160, 96, 0.1, (g, w, h) => {                // the builder's touchscreen for the boat's systems: tiles on a dark page
    g.fillStyle = '#0c1117'; g.fillRect(0, 0, w, h);
    const tiles = [['#2c6db3', 'TANKS'], ['#2f8f6a', 'BATT'], ['#b0782c', 'LIGHTS'], ['#6a4fa0', 'PUMPS'], ['#3f4a57', 'FRIDGE'], ['#3f4a57', 'HEAT']];
    tiles.forEach(([c, t], i) => { const x = 8 + (i % 3) * 50, y = 10 + Math.floor(i / 3) * 42; g.fillStyle = c; g.fillRect(x, y, 44, 36); g.fillStyle = '#eef2f5'; g.font = 'bold 9px sans-serif'; g.fillText(t, x + 4, y + 30); });
  }, 0.4],
  switches: [512, 64, 96, 128, 0.35, (g, w, h) => {          // breaker panel
    g.fillStyle = '#1b1d20'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a3d41'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) { const x = 12 + c * 42, y = 12 + r * 19; g.fillStyle = '#d8dadc'; g.fillRect(x, y, 10, 12); g.fillStyle = r % 3 ? '#38b35a' : '#d7a52c'; g.fillRect(x + 16, y + 4, 5, 5); g.fillStyle = '#8e9398'; g.fillRect(x + 24, y + 5, 12, 2); }
  }, 0.3],
  stripes: [608, 64, 128, 128, 1, (g, w) => {                // scatter cushion: navy and cream stripes
    g.fillStyle = '#ece6da'; g.fillRect(0, 0, w, w); g.fillStyle = '#2c3a52';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, w); g.fillStyle = '#b08b5a'; for (let x = 22; x < w; x += 32) g.fillRect(x, 0, 3, w);
  }],
  knot: [736, 64, 128, 128, 1, (g, w) => {                   // scatter cushion: sand with a grey lattice
    g.fillStyle = '#d6c7aa'; g.fillRect(0, 0, w, w); g.strokeStyle = '#6d6f72'; g.lineWidth = 3;
    for (let k = -w; k < w * 2; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + w, w); g.stroke(); g.beginPath(); g.moveTo(k, w); g.lineTo(k + w, 0); g.stroke(); }
  }],
  waves: [864, 64, 128, 128, 1, (g, w) => {                  // scatter cushion: blue waves on white
    g.fillStyle = '#eef0f0'; g.fillRect(0, 0, w, w); g.strokeStyle = '#4a6f93'; g.lineWidth = 4;
    for (let y = 8; y < w + 8; y += 18) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, y + 5 * Math.sin((x / w) * Math.PI * 4)); g.stroke(); }
  }],
  clutchFace: [0, 224, 64, 96, 0.5, (g, w, h) => { g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, w, h); for (const x of [3, 34]) { g.fillStyle = '#2c2e31'; g.fillRect(x, 4, 27, h - 8); g.fillStyle = '#0c0d0e'; g.fillRect(x + 8, 12, 11, h - 24); } }],
  grill: [256, 224, 96, 64, 0.5, (g, w, h) => { g.fillStyle = '#c9ccce'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3d40'; for (let y = 6; y < h - 4; y += 8) g.fillRect(6, y, w - 12, 3); }],
};

let cache = null;

export function makeMats() {
  if (cache) return cache;
  const std = (name, p) => { const m = new THREE.MeshStandardMaterial(p); m.name = name; m.shadowSide = THREE.DoubleSide; return m; };
  const walnut = tex(512, 1.2, 1.2, veneer(512, '#6e4a31', 54));
  const curtainMap = tex(64, 0.06, 1, (g, n) => {           // pleats
    for (let x = 0; x < n; x++) { const v = 0.5 + 0.5 * Math.sin((x / n) * Math.PI * 2); g.fillStyle = `rgb(${196 + v * 32},${188 + v * 31},${174 + v * 30})`; g.fillRect(x, 0, 1, n); }
  });
  const weave = (base, seed, contrast = 0.07, tile = 0.16) => tex(128, tile, tile, (g, n) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const v = (r() - 0.5) * 2 * contrast; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2); }
  });
  const C = {
    wal: std('oy-walnut', { map: walnut, roughness: 0.45 }),
    wal2: std('oy-walnut-2s', { map: walnut, roughness: 0.45, side: THREE.DoubleSide }),
    floor: std('oy-sole', { map: tex(512, 0.96, 2.4, planks(512, 6, '#9c7a58', '#4a3a2c', 2, 31, 0.1)), roughness: 0.42 }),
    lacquer: std('oy-lacquer-2s', { color: 0xf3f2ee, roughness: 0.28, side: THREE.DoubleSide }),
    stripe: std('oy-hull-band', { color: 0x3b4046, roughness: 0.3 }),
    furled: std('oy-furled', { color: 0x8f969c, roughness: 0.9 }),
    leather: std('oy-helm-leather', { color: 0x2b2b2d, roughness: 0.7 }),
    upholstery: std('oy-upholstery', { map: weave('#cfc9bf', 3), roughness: 1 }),        // pale grey-beige saloon fabric
    curtain: std('oy-curtain', { map: curtainMap, roughness: 1, side: THREE.DoubleSide }),
  };
  const { mat, paint } = makeAtlas(SWATCHES, PICTURES);
  C.atlas = mat;
  Object.assign(C, paint);
  return (cache = C);
}
