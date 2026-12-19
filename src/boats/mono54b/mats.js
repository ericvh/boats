// Finishes particular to the Monohull 54, B and 60 (the rest come from src/materials.js).
// All drawn in code: light oak joinery (the builder's interior photographs), a greyer limed-oak
// sole, white lacquer panels, the dark grey hull band. Everything small or plain-coloured (handles,
// shadow gaps, lamps, appliances, scatter cushions, screens, deck fittings) is a cell of one atlas
// (src/boats/cruisingcat51/paint.js), so it all costs a single draw call. Shared by both boats.

import * as THREE from 'three';
import { tex, planks, rng } from '../../materials.js';
import { makeAtlas } from '../cruisingcat51/paint.js';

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
  // Light oak (the standard Alpi joinery in every one of the builder's interior photographs): pale honey
  // with visible straight grain and a few darker flame streaks, so it reads as wood next to the white
  // lacquer and the grey fabric. Vertical faces get the same oak; the sole is a greyer, darker
  // limed oak in narrow planks with dark seams, so floor and furniture separate.
  const oakGrain = (base, seed, dark = '120,88,52', streaks = 500) => (g, n) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let k = 0; k < streaks; k++) {
      const y = r() * n, dk = r() < 0.6;
      g.fillStyle = dk ? `rgba(${dark},${0.02 + r() * 0.06})` : `rgba(255,248,232,${0.02 + r() * 0.05})`;
      g.fillRect(r() * n - n * 0.2, y, n * (0.4 + r() * 0.9), 0.6 + r() * 1.8);
    }
    for (let k = 0; k < 10; k++) {   // flame (cathedral) figure
      const y0 = r() * n, x0 = r() * n, w = 30 + r() * 80;
      g.strokeStyle = `rgba(${dark},0.09)`; g.lineWidth = 1.2;
      for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x0, y0, w + j * 9, 5 + j * 3, 0, 0, Math.PI * 2); g.stroke(); }
    }
  };
  const oak = tex(512, 1.1, 1.1, oakGrain('#d7bf98', 54));
  const oak2 = tex(512, 1.1, 1.1, oakGrain('#cbb08a', 77));
  const sole = tex(512, 0.84, 2.4, (g, n) => {
    planks(512, 6, '#bba78a', '#5b4c3c', 3, 31, 0.16)(g, n);
    oakGrain('rgba(0,0,0,0)', 9, '90,70,50', 600)(g, n);
  });
  const lacquerMap = tex(128, 0.5, 0.5, (g, n) => {   // a faint orange-peel so the lacquer is not a flat fill
    const r = rng(5); g.fillStyle = '#f2efe8'; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.012)`; g.fillRect(r() * n, r() * n, 1, 1); }
  });
  const curtainMap = tex(64, 0.06, 1, (g, n) => {           // pleats
    for (let x = 0; x < n; x++) { const v = 0.5 + 0.5 * Math.sin((x / n) * Math.PI * 2); g.fillStyle = `rgb(${170 + v * 40},${170 + v * 38},${168 + v * 36})`; g.fillRect(x, 0, 1, n); }
  });
  const weave = (base, seed, contrast = 0.07, tile = 0.16, basket = true) => tex(128, tile, tile, (g, n) => {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const v = (r() - 0.5) * 2 * contrast; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2); }
    if (basket) g.fillStyle = 'rgba(0,0,0,0.08)'; if (basket) for (let k = 0; k < n; k += 4) { g.fillRect(k, 0, 1, n); g.fillRect(0, k, n, 1); }   // basket weave
  });
  const C = {
    wal: std('mono-oak', { map: oak, roughness: 0.5 }),
    wal2: std('mono-oak-2s', { map: oak2, roughness: 0.5, side: THREE.DoubleSide }),
    floor: std('mono-sole', { map: sole, roughness: 0.55 }),
    lacquer: std('mono-lacquer-2s', { map: lacquerMap, roughness: 0.22, side: THREE.DoubleSide }),
    // deckhead and hull lining: bright white, matt, with a fine vinyl grain (the builder's photos: white deckhead, oak around the ports)
    liner: std('mono-headlining', { map: weave('#f7f6f2', 12, 0.012, 0.3, false), roughness: 0.9 }),
    counter: std('mono-worktop', { color: 0xfafaf8, roughness: 0.18 }),   // white solid-surface worktops, a little gloss
    stripe: std('mono-hull-band', { color: 0x3b4046, roughness: 0.3 }),
    furled: std('mono-furled', { color: 0x8f969c, roughness: 0.9 }),
    leather: std('mono-helm-leather', { color: 0x2b2b2d, roughness: 0.7 }),
    upholstery: std('mono-upholstery', { map: weave('#a9a8a5', 3, 0.1), roughness: 1 }),        // mid-grey woven saloon fabric (photos), cooler than the oak
    wallFabric: std('mono-wall-fabric', { map: weave('#8e8f91', 21, 0.06, 0.12), roughness: 1, side: THREE.DoubleSide }),   // the 60's cabins: grey fabric hull panels
    mirror: std('mono-mirror', { color: 0xb3bec5, roughness: 0.18, metalness: 0.15 }),
    curtain: std('mono-curtain', { map: curtainMap, roughness: 1, side: THREE.DoubleSide }),
  };
  const { mat, paint } = makeAtlas(SWATCHES, PICTURES);
  C.atlas = mat;
  Object.assign(C, paint);
  return (cache = C);
}
