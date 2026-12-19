// Cruising cat 51 finishes.
//
// The colours below were measured from the builder's 360-degree photo tour of
// a Cruising cat 51: the median of a patch of each surface, corrected for the lighting
// by comparing with a white surface in the same frame. They are colour values
// only; the textures themselves are drawn procedurally (no photographs are used).

import * as THREE from 'three';
import { rng, tex, planks } from '../../materials.js';
import { makeAtlas } from './paint.js';

export const PHOTO = {
  oak: '#ad9684',          // "Alpi" veneer: a warm taupe-oak, not a yellow oak
  oakDark: [120, 96, 78], oakLight: [214, 198, 186],
  sole: '#383433',         // cabin sole and stair treads: near-black brown
  teak: '#c3b39d',         // cockpit and transom teak, weathered pale
  teakSeam: '#4f4339',
  tableTop: '#a67c56',     // cockpit table: warmer, varnished
  sofa: '#c2c1c2',         // saloon upholstery: light grey
  headboard: '#8c898a',
  cushionExt: '#54565b',   // outdoor cushions: dark slate, as in the press photographs
  curtain: '#26282b',
  pillowPeach: '#d4aea6', pillowCream: '#d8cec4', pillowTeal: '#6f8fa6', pillowOchre: '#c47a36',
  throw: '#ddd6d0', headliner: '#f0ece6', nonskid: '#e9e8e4',
  solar: '#2c334d',
  rust: '#b0563f', taupe: '#b3a89c', lacquer: '#b9ab9d', stripe: '#4b5157',
};

/** Plain colours, all in one atlas (see paint.js): hex, roughness, metalness, glow. */
const SWATCHES = {
  steel: ['#d4d8db', 0.2, 1], alu: ['#b4b8bc', 0.42, 0.8], spar: ['#d9dcde', 0.38, 0.25], black: ['#16181a', 0.6], winch: ['#1a1b1d', 0.38, 0.1],
  rubber: ['#232527', 0.85], gap: ['#2b2622', 0.95], plinth: ['#2d2a29', 0.8], antifoul: ['#23282d', 0.8], bag: ['#505359', 0.95], seat: ['#54565b', 0.95], stripe: [PHOTO.stripe, 0.35], crease: ['#c9ccce', 0.5],
  hatch: ['#15191d', 0.08, 0.3], appliance: ['#1a1c1e', 0.15, 0.4], ovenGlass: ['#0d0f11', 0.06, 0.2], fridge: ['#6a6663', 0.34, 0.75], wire: ['#33363a', 0.45, 0.6],
  counter: ['#f4f3ef', 0.28], ceramic: ['#fafafa', 0.12], wet: ['#eceeed', 0.3], gloss: ['#f3f1ec', 0.22], lacquer: [PHOTO.lacquer, 0.25], taupe: [PHOTO.taupe, 0.9], post: ['#5d544d', 0.6],
  linen: ['#f1eee7', 1], linen2: ['#dcd2c8', 1], duvet: ['#e9dfd4', 1], bedBase: ['#44464a', 1], blush: ['#b98d89', 1], peach: ['#dcae8c', 1], rust: [PHOTO.rust, 1], sand: ['#cbb795', 1],
  sail: ['#f2f1ec', 0.85], uv: ['#5d636c', 0.9], rope: ['#e6e2d6', 0.9], ropeDark: ['#2a2c30', 0.9], ropeTan: ['#c9a56a', 0.9], ropeGrey: ['#8d8f92', 0.9], leather: ['#b7a48a', 0.75], strap: ['#2a2d31', 0.95],
  mirror: ['#dfe6ea', 0.03, 1], iron: ['#1c1c1d', 0.5, 0.3], wicker: ['#b08a56', 1], glassDark: ['#1d2a1c', 0.1], terracotta: ['#a9583c', 0.9], paper: ['#efe9dc', 0.95], book1: ['#31506a', 0.8], book2: ['#a8473a', 0.8], book3: ['#cbb894', 0.8],
  welt: ['#6e7176', 0.9], weltIn: ['#a7a5a4', 1], weltDark: ['#36383c', 0.9], headboard: ['#8e8d8c', 1], ropeFleck: ['#3a3523', 0.9], navAmber: ['#f2c14e', 0.3], white: ['#f4f4f2', 0.3],
  green: ['#58724a', 0.95], petal: ['#f5efd0', 0.8], navRed: ['#b3262b', 0.3], navGreen: ['#1f8a4c', 0.3], yellow: ['#e0b02c', 0.6], glow: ['#fff1d6', 0.5, 0, 1],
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
    g.fillStyle = '#1b2a38'; g.beginPath(); g.moveTo(150, 120); g.lineTo(156, 136); g.lineTo(144, 136); g.fill();
    g.fillStyle = '#10202c'; g.fillRect(w - 40, 6, 34, h - 12); g.fillStyle = '#dfe8ee'; g.font = 'bold 13px sans-serif'; ['6.2', '1.8', '095'].forEach((t, i) => g.fillText(t, w - 37, 34 + i * 44));
  }, 0.45],
  num: [256, 64, 96, 96, 0.1, (g, w, h) => {
    g.fillStyle = '#0b0d0f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f3438'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#e8ecef'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('1.8', w / 2, 58); g.font = '10px sans-serif'; g.fillText('DEPTH', w / 2, 22); g.fillStyle = '#777'; g.fillRect(16, h - 14, 64, 2);
  }, 0.4],
  wind: [352, 64, 96, 96, 0.1, (g, w, h) => {
    g.fillStyle = '#0b0d0f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f3438'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
    g.lineWidth = 5; g.strokeStyle = '#8a9299'; g.beginPath(); g.arc(48, 48, 32, 0, 7); g.stroke(); g.strokeStyle = '#c9353a'; g.beginPath(); g.arc(48, 48, 32, -2.5, -1.95); g.stroke(); g.strokeStyle = '#2f9c57'; g.beginPath(); g.arc(48, 48, 32, -1.2, -0.65); g.stroke();
    g.strokeStyle = '#f2f2f2'; g.lineWidth = 3; g.beginPath(); g.moveTo(48, 48); g.lineTo(68, 24); g.stroke();
  }, 0.4],
  gauge: [448, 64, 96, 96, 0.15, (g, w, h) => {              // engine dial in a steel ring
    g.fillStyle = '#f0efec'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9bdc0'; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill(); g.fillStyle = '#101214'; g.beginPath(); g.arc(48, 48, 41, 0, 7); g.fill();
    g.strokeStyle = '#e8e8e8'; g.lineWidth = 2; for (let i = 0; i <= 10; i++) { const a = 2.36 + (i * 4.71) / 10; g.beginPath(); g.moveTo(48 + 30 * Math.cos(a), 48 + 30 * Math.sin(a)); g.lineTo(48 + 37 * Math.cos(a), 48 + 37 * Math.sin(a)); g.stroke(); }
    g.strokeStyle = '#d9542b'; g.lineWidth = 3; g.beginPath(); g.moveTo(48, 48); g.lineTo(28, 66); g.stroke(); g.fillStyle = '#3a3d40'; g.beginPath(); g.arc(48, 48, 6, 0, 7); g.fill(); g.fillStyle = '#ddd'; g.font = '9px sans-serif'; g.fillText('RPM', 38, 76);
  }],
  keys: [544, 64, 64, 96, 0.4, (g, w, h) => {                // start and stop switches
    g.fillStyle = '#17191b'; g.fillRect(0, 0, w, h); for (const [y, c] of [[10, '#3b4146'], [38, '#3b4146'], [66, '#6d2426']]) { g.fillStyle = c; g.fillRect(12, y, 40, 20); g.fillStyle = '#e8e8e8'; g.fillRect(28, y + 8, 8, 4); }
  }],
  wallSwitch: [608, 64, 64, 64, 0.35, (g, w, h) => { g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9b6b0'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); g.strokeRect(14, 14, 36, 36); g.beginPath(); g.moveTo(32, 14); g.lineTo(32, 50); g.stroke(); }],
  socket: [672, 64, 64, 64, 0.35, (g, w, h) => { g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9b6b0'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#d9d7d1'; g.beginPath(); g.arc(32, 32, 21, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#222'; for (const x of [23, 41]) { g.beginPath(); g.arc(x, 32, 3.4, 0, 7); g.fill(); } }],
  vent: [736, 64, 128, 64, 0.5, (g, w, h) => { g.fillStyle = '#a3988c'; g.fillRect(0, 0, w, h); for (let x = 8; x < w - 6; x += 10) { g.fillStyle = '#2a2623'; g.fillRect(x, 7, 5, h - 14); } }],
  louvre: [864, 64, 128, 64, 0.3, (g, w, h) => { for (let y = 0; y < h; y += 8) { const q = g.createLinearGradient(0, y, 0, y + 8); q.addColorStop(0, '#f2f4f5'); q.addColorStop(0.55, '#a5aaae'); q.addColorStop(1, '#3a3d40'); g.fillStyle = q; g.fillRect(0, y, w, 8); } }],
  speaker: [608, 128, 64, 64, 0.6, (g, w, h) => { g.fillStyle = '#eeece8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5d3ce'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.fillStyle = '#8f8d89'; for (let y = 10; y < 56; y += 5) for (let x = 10; x < 56; x += 5) if (Math.hypot(x - 32, y - 32) < 24) g.fillRect(x, y, 2, 2); }],
  radio: [672, 128, 128, 48, 0.2, (g, w, h) => { g.fillStyle = '#0e1012'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d3f66'; g.fillRect(46, 8, 74, 30); g.fillStyle = '#cfe3f5'; g.font = 'bold 13px sans-serif'; g.fillText('FM 98.4', 54, 28); g.strokeStyle = '#8f969c'; g.lineWidth = 3; g.beginPath(); g.arc(24, 24, 14, 0, 7); g.stroke(); }, 0.35],
  grate: [0, 224, 256, 64, 0.8, (g, w, h) => {               // slotted teak duckboard at the saloon door
    g.fillStyle = '#b3925f'; g.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(70,45,20,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 40, 1); }
    g.fillStyle = '#231a12'; for (let y = 6, k = 0; y < h - 6; y += 12, k++) for (let x = k % 2 ? 22 : 6; x < w - 24; x += 34) g.fillRect(x, y, 24, 5);
    g.strokeStyle = '#8c6c3f'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }],
  drain: [800, 128, 64, 64, 0.3, (g, w, h) => { g.fillStyle = '#c4c8cb'; g.fillRect(0, 0, w, h); g.fillStyle = '#34383b'; for (let y = 10; y < 56; y += 11) for (let x = 10; x < 56; x += 11) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }],
  diamonds: [256, 160, 128, 128, 1, (g, w) => {              // scatter cushion: tan lozenges on cream
    g.fillStyle = '#e6ded1'; g.fillRect(0, 0, w, w); g.strokeStyle = '#9b7d57'; g.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) for (let y = 0; y <= w; y += 43) for (const k of [29, 18, 7]) { g.beginPath(); g.moveTo(x, y - k * 0.72); g.lineTo(x + k, y); g.lineTo(x, y + k * 0.72); g.lineTo(x - k, y); g.closePath(); g.stroke(); }
  }],
  zigzag: [384, 160, 128, 128, 1, (g, w) => {                // rust and cream
    g.fillStyle = '#ad573f'; g.fillRect(0, 0, w, w); g.strokeStyle = '#ecdccb'; g.lineWidth = 3.5;
    for (let y = -12; y < w + 16; y += 14) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + ((x / 8) % 2 ? 7 : 0)); g.stroke(); }
  }],
  coral: [512, 160, 96, 128, 1, (g, w, h) => {               // cream with pale sprigs
    g.fillStyle = '#e9e1d5'; g.fillRect(0, 0, w, h); const r = rng(12); g.strokeStyle = '#c9b99f'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const x = 12 + r() * 74, y = 30 + r() * 90; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + i * 3, y - 14, x + i * 8, y - 24 + Math.abs(i) * 4); g.stroke(); } }
  }],
  sprigs: [800, 192, 128, 96, 1, (g, w, h) => {              // teal with white berries, guest cabins
    g.fillStyle = '#7f9ba3'; g.fillRect(0, 0, w, h); const r = rng(21); g.strokeStyle = '#e9efef'; g.fillStyle = '#f3f5f3'; g.lineWidth = 1.5;
    for (let k = 0; k < 16; k++) { const x = r() * w, y = r() * h, a = r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22 * Math.cos(a), y + 22 * Math.sin(a)); g.stroke(); for (let i = 1; i < 5; i++) { g.beginPath(); g.arc(x + 5.5 * i * Math.cos(a) + (i % 2 ? 4 : -4), y + 5.5 * i * Math.sin(a), 2.4, 0, 7); g.fill(); } }
  }],
  clutch: [608, 192, 64, 96, 0.5, (g, w, h) => { g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, w, h); for (const x of [3, 34]) { g.fillStyle = '#2c2e31'; g.fillRect(x, 4, 27, h - 8); g.fillStyle = '#0c0d0e'; g.fillRect(x + 8, 12, 11, h - 24); } g.fillStyle = '#c9ccd0'; g.fillRect(8, 44, 6, 6); g.fillRect(40, 44, 6, 6); }],
  magazine: [672, 176, 96, 112, 0.6, (g, w, h) => { g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#3e7896'; g.fillRect(6, 24, w - 12, 60); g.fillStyle = '#e6d7a9'; g.fillRect(6, 66, w - 12, 18); g.fillStyle = '#333'; g.fillRect(6, 8, 50, 9); g.fillRect(6, 92, 70, 4); g.fillRect(6, 100, 54, 4); }],
};

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/** Woven cloth: fine two-tone speckle. */
function weave(base, seed, contrast = 0.07, tile = 0.16) {
  return tex(128, tile, tile, (g, n) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) {
      const v = (r() - 0.5) * 2 * contrast;
      g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
      g.fillRect(x, y, 2, 2);
    }
  });
}

let cache = null;

/** The shared materials with the Cruising cat 51's own finishes swapped in. */
export function cat51Finishes(M) {
  if (cache) return cache;
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `cat51-${name}`, shadowSide: THREE.DoubleSide });

  const oakMap = tex(512, 1.1, 0.55, (g, n) => {
    const r = rng(5);
    g.fillStyle = PHOTO.oak; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 16; k++) { g.fillStyle = rgba(PHOTO.oakDark, 0.03 + r() * 0.05); g.fillRect(0, r() * n, n, 6 + r() * 20); }
    for (let k = 0; k < 1500; k++) {                     // fine straight grain
      g.fillStyle = r() < 0.55 ? rgba(PHOTO.oakDark, 0.05 + r() * 0.11) : rgba(PHOTO.oakLight, 0.05 + r() * 0.11);
      g.fillRect(r() * n - n * 0.2, r() * n, n * (0.25 + r() * 0.9), 1);
    }
  });
  const teakMap = tex(512, 0.48, 1.6, planks(512, 8, PHOTO.teak, PHOTO.teakSeam, 4, 7, 0.08));
  const soleMap = tex(512, 0.72, 2.2, planks(512, 6, PHOTO.sole, '#252221', 2, 23, 0.1));
  const curtainMap = tex(64, 0.05, 1, (g, n) => {         // pleats
    for (let x = 0; x < n; x++) {
      const v = 0.5 + 0.5 * Math.sin((x / n) * Math.PI * 2);
      g.fillStyle = `rgb(${28 + v * 26},${30 + v * 26},${33 + v * 27})`;
      g.fillRect(x, 0, 1, n);
    }
  });
  const throwMap = tex(64, 0.03, 0.03, (g, n) => {        // waffle knit
    g.fillStyle = PHOTO.throw; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(120,108,98,0.22)'; g.fillRect(0, 0, n, 9); g.fillRect(0, 0, 9, n);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(22, 22, 28, 28);
  });
  const linerMap = tex(128, 0.9, 0.9, (g, n) => {         // headliner panels with fine joints
    g.fillStyle = PHOTO.headliner; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(110,104,96,0.16)'; g.fillRect(0, 0, n, 1); g.fillRect(0, 0, 1, n);
  });
  const nonskidMap = tex(64, 0.045, 0.045, (g, n) => {    // moulded non-skid dots
    g.fillStyle = PHOTO.nonskid; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(96,98,100,0.2)';
    for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
  });
  const rustMap = tex(128, 0.16, 0.16, (g, n) => {        // owner's bedcover: rust triangles on cream
    const r = rng(17); g.fillStyle = '#ecdfd3'; g.fillRect(0, 0, n, n); g.fillStyle = '#b9674f';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { if (r() < 0.12) continue; const a = x * 16 + (y % 2 ? 8 : 0), b = y * 16; g.beginPath(); g.moveTo(a + 1, b + 14); g.lineTo(a + 8, b + 1); g.lineTo(a + 15, b + 14); g.fill(); }
  });

  const F = { ...M };
  F.oak = std('oak', { map: oakMap, roughness: 0.5 });
  F.oak2 = std('oak-2s', { map: oakMap, roughness: 0.5, side: THREE.DoubleSide });
  F.sole = std('sole', { map: soleMap, roughness: 0.38 });
  F.teak = std('teak', { map: teakMap, roughness: 0.8 });
  F.tableTop = std('table-teak', { map: tex(256, 0.5, 1.4, planks(256, 5, PHOTO.tableTop, '#6f5238', 1, 31, 0.1)), roughness: 0.35 });
  F.fabric = std('upholstery', { map: weave(PHOTO.sofa, 3), roughness: 1 });
  F.fabricDark = std('upholstery-grey', { map: weave(PHOTO.headboard, 4, 0.09), roughness: 1 });
  F.cushionOut = std('cushion-ext', { map: weave(PHOTO.cushionExt, 6, 0.06), roughness: 0.95 });
  F.curtain = std('curtain', { map: curtainMap, roughness: 1, side: THREE.DoubleSide });
  F.throw = std('throw', { map: throwMap, roughness: 1 });
  F.liner = std('liner', { map: linerMap, roughness: 0.95 });
  F.liner2 = std('liner-2s', { map: linerMap, roughness: 0.95, side: THREE.DoubleSide });
  F.nonskid = std('nonskid', { map: nonskidMap, roughness: 0.92 });
  F.solar = std('solar', { map: M.solar.map, color: new THREE.Color(PHOTO.solar).multiplyScalar(2.2), roughness: 0.18, metalness: 0.3 });
  F.net = std('net', { map: tex(64, 0.045, 0.045, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = '#a6a9ab'; g.fillRect(0, 0, n, 15); g.fillRect(0, 0, 15, n); }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  F.net.userData.noShadow = true;
  F.bedcover = std('bedcover', { map: rustMap, roughness: 1 });
  F.tint = std('tint', { color: 0x0b1013, roughness: 0.05, transparent: true, opacity: 0.66, depthWrite: false, envMapIntensity: 0.7 });   // dark film on the saloon glass, outside face only
  F.tint.userData.noShadow = true; F.tint.userData.noReceive = true;
  F.winGlass = std('hull-window', { color: 0x070b0e, roughness: 0.04, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.7 });   // lighter from inside: the dark film is outside only
  F.winGlass.userData.noShadow = true; F.winGlass.userData.noReceive = true;
  F.shade = Object.assign(new THREE.MeshBasicMaterial({ color: 0x1a1512, transparent: true, depthWrite: false, toneMapped: true,
    alphaMap: tex(64, 1, 1, (g, n) => {                   // contact shadow: across = strength, up = nearness to the corner
      for (let x = 0; x < n; x++) { const q = g.createLinearGradient(0, 0, 0, n); for (let k = 0; k <= 8; k++) { const v = Math.round(255 * 0.42 * (x / (n - 1)) * (1 - k / 8) ** 2.2); q.addColorStop(k / 8, `rgb(${v},${v},${v})`); } g.fillStyle = q; g.fillRect(x, 0, 1, n); }
    }) }), { name: 'cat51-shade' });
  F.shade.alphaMap.wrapS = F.shade.alphaMap.wrapT = THREE.ClampToEdgeWrapping;
  F.shade.userData.noShadow = true; F.shade.userData.noReceive = true;
  // everything plain or small comes from one atlas
  const { mat, paint } = makeAtlas(SWATCHES, PICTURES);
  F.atlas = mat;
  Object.assign(F, paint);
  return (cache = F);
}
