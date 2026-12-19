// Cruising cat 48 finishes.
//
// The colours below were measured from the builder's own photographs of the Cruising cat 48:
// the median of a patch of each surface, corrected for the lighting by comparing
// with a white surface in the same frame. They are colour values only; the
// textures themselves are drawn procedurally (no photographs are used).

import * as THREE from 'three';
import { rng, tex, planks } from '../../materials.js';

export const PHOTO = {
  oak: '#ba9670',            // light oak laminate (joinery throughout)
  oakDark: [128, 92, 58], oakLight: [226, 200, 166],
  sole: '#372d29',           // cabin and saloon sole: near-black brown planks
  soleSeam: '#1f1917',
  greige: '#c7bbb5',         // bathroom cabinet fronts
  bathWall: '#e2dace',
  teak: '#ae9b80',           // cockpit and transom teak
  teakSeam: '#4d473e',
  slat: '#9c8470',           // tender-platform slats
  tableTop: '#ad784c',       // varnished outdoor tables: the one warm, reddish wood
  sofa: '#a89d95',           // saloon upholstery: taupe grey
  bedBase: '#a3968a',        // upholstered bed sides and headboards: beige-grey cloth
  cushionExt: '#8c8782',     // outdoor cushions: mid grey, about half as bright as the gelcoat beside them
  canvas: '#b8ab99',         // bimini and boom cover: beige-taupe
  curtain: '#d6c6b0',        // beige
  headliner: '#f3eee5', beige: '#e0d5c6', // ceiling panels
  pillowTan: '#c79363', pillowSage: '#8e977f', pillowRust: '#b35c33', pillowSea: '#9db8b2',
  throwRust: '#b07a66', throwNavy: '#3a5a88',
  nonskid: '#e6e5e1', solar: '#22304f',
  stripe: '#2450a0', boot: '#1b2438',      // the blue line along the hull, and the dark band at the waterline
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

/** Waffle-knit throw. */
const waffle = (base, dark, light) => tex(64, 0.03, 0.03, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  g.fillStyle = dark; g.fillRect(0, 0, n, 11); g.fillRect(0, 0, 11, n);
  g.fillStyle = light; g.fillRect(24, 24, 26, 26);
});

/**
 * One sheet of small pictures: instrument pages, switch panels, sockets and a patterned cloth. Each is a cell
 * [u0, v0, u1, v1] used by decal() in parts.js. The second sheet says which parts of the first light up.
 */
export const CELLS = {};
function sheets(n = 1024) {
  const make = () => Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d');
  const g = make(), e = make(), r = rng(41);
  e.fillStyle = '#000'; e.fillRect(0, 0, n, n); g.fillStyle = '#888'; g.fillRect(0, 0, n, n);
  const cell = (name, x, y, w, h, draw, lit) => {
    for (const c of lit ? [g, e] : [g]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(c, w, h); c.restore(); }
    CELLS[name] = [(x + 2) / n, 1 - (y + h - 2) / n, (x + w - 2) / n, 1 - (y + 2) / n];
  };
  const fill = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const say = (c, s, x, y, px, col = '#e8eef2') => { c.fillStyle = col; c.font = `600 ${px}px sans-serif`; c.fillText(s, x, y); };
  const dial = (c, x, y, R, a) => {
    c.strokeStyle = '#cfd8dc'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
    for (let k = 0; k < 12; k++) { const q = (k * Math.PI) / 6; c.beginPath(); c.moveTo(x + Math.cos(q) * R, y + Math.sin(q) * R); c.lineTo(x + Math.cos(q) * R * 0.84, y + Math.sin(q) * R * 0.84); c.stroke(); }
    c.strokeStyle = '#ffb347'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); c.stroke();
  };
  cell('chart', 0, 0, 512, 320, (c, w, h) => {            // chart plotter: pale sea, ochre land, a dark bar of readings
    fill(c, '#b9cfd2', 0, 0, w, h); fill(c, '#dfe9e6', 60, 50, 330, 200);
    c.fillStyle = '#b5a54a'; c.beginPath(); c.moveTo(300, 0); c.bezierCurveTo(330, 60, 410, 70, 430, 130); c.bezierCurveTo(450, 180, 400, 200, 440, 270); c.lineTo(512, 290); c.lineTo(512, 0); c.fill();
    c.strokeStyle = '#6f9b8d'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#40545c'; c.lineWidth = 2; c.beginPath(); c.arc(210, 160, 46, 0, 7); c.moveTo(210, 220); c.lineTo(210, 60); c.stroke();
    for (let k = 0; k < 30; k++) fill(c, '#4b6a78', r() * 290, 20 + r() * 250, 4, 3);
    fill(c, '#10161a', 0, h - 34, w, 34); for (let k = 0; k < 9; k++) fill(c, '#8fa3ad', 16 + k * 56, h - 22, 26, 8);
  }, true);
  cell('gauges', 512, 0, 256, 192, (c, w, h) => {
    fill(c, '#0a0e11', 0, 0, w, h); dial(c, 64, 70, 42, -2.2); dial(c, 180, 70, 42, -1.1);
    say(c, '13.2', 30, 150, 26); say(c, '0.23', 150, 150, 26); fill(c, '#3ccf6e', 18, 170, 90, 8); fill(c, '#3ccf6e', 148, 170, 70, 8);
  }, true);
  cell('wind', 768, 0, 256, 192, (c, w, h) => {
    fill(c, '#0a0e11', 0, 0, w, h); dial(c, 128, 100, 74, -0.7); say(c, '056', 12, 36, 30); say(c, '13.1', 190, 36, 28, '#9fe2ff');
  }, true);
  cell('data', 512, 192, 256, 192, (c, w, h) => {
    fill(c, '#0a0e11', 0, 0, w, h); say(c, '6.26', 14, 66, 58); say(c, '014', 152, 66, 52); say(c, '21.5', 110, 150, 62); say(c, '47 21.246', 10, 130, 20); fill(c, '#26343b', 0, 84, w, 3);
  }, true);
  cell('audio', 768, 192, 256, 96, (c, w, h) => {         // radio, or the battery page: dark with one small lit window
    fill(c, '#0c0d0f', 0, 0, w, h); c.strokeStyle = '#d8dadc'; c.lineWidth = 5; c.beginPath(); c.arc(50, 48, 26, 0, 7); c.stroke(); fill(c, '#7f96a6', 104, 18, 130, 60);
  }, true);
  cell('breakers', 768, 288, 256, 96, (c, w, h) => {      // rocker switches and red guarded battery switches
    fill(c, '#232426', 0, 0, w, h); for (let k = 0; k < 6; k++) { fill(c, '#0d0e0f', 8 + k * 41, 14, 32, 68); fill(c, k > 3 ? '#d8452b' : '#b9c0c4', 18 + k * 41, k > 3 ? 30 : 22, 12, k > 3 ? 34 : 6); }
  });
  cell('socket', 0, 320, 256, 128, (c, w, h) => {         // double wall socket with USB
    fill(c, '#f2f1ee', 0, 0, w, h); c.strokeStyle = '#c9c6c0'; c.lineWidth = 3; c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = '#d9d6d0'; c.beginPath(); c.arc(72, 64, 42, 0, 7); c.fill(); c.fillStyle = '#26282a'; for (const [x, y] of [[56, 64], [88, 64], [72, 44]]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); }
    fill(c, '#26282a', 150, 30, 62, 22); fill(c, '#26282a', 150, 74, 62, 22);
  });
  cell('grille', 256, 320, 128, 128, (c, w, h) => {       // round speaker
    fill(c, '#e9e8e4', 0, 0, w, h); c.fillStyle = '#b9bbbd'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#4a4d50';
    for (let y = 8; y < 124; y += 8) for (let x = 8; x < 124; x += 8) if (Math.hypot(x - 64, y - 64) < 50) c.fillRect(x, y, 5, 5);
  });
  cell('label', 384, 320, 128, 128, (c, w, h) => { fill(c, '#f6f5f2', 0, 0, w, h); fill(c, '#c03528', 14, 14, 100, 20); for (let k = 0; k < 6; k++) fill(c, '#6b6b6b', 14, 48 + k * 12, 60 + r() * 40, 4); });
  cell('oven', 0, 448, 512, 64, (c, w, h) => {            // oven controls on brushed steel
    fill(c, '#b4b7b9', 0, 0, w, h); for (let k = 0; k < 90; k++) fill(c, `rgba(255,255,255,${r() * 0.2})`, 0, r() * h, w, 1);
    for (const x of [90, 190, 330, 420]) { c.fillStyle = '#3a3c3e'; c.beginPath(); c.arc(x, 32, 19, 0, 7); c.fill(); c.fillStyle = '#e6e8e9'; c.beginPath(); c.arc(x, 32, 14, 0, 7); c.fill(); fill(c, '#222', x - 2, 18, 4, 14); }
  });
  cell('glow', 512, 384, 64, 128, (c, w, h) => {          // light strip under the joinery, fading down to the floor
    const q = c.createLinearGradient(0, 0, 0, h); for (const [a, col] of [[0, '#ffe3a8'], [0.12, '#f3bf6c'], [0.45, '#8e6330'], [1, '#2c211a']]) q.addColorStop(a, col);
    c.fillStyle = q; c.fillRect(0, 0, w, h);
  }, true);
  cell('wash', 768, 384, 64, 128, (c, w, h) => {          // wash of warm light down a white wall from a strip above, fading into the lining
    const q = c.createLinearGradient(0, 0, 0, h); for (const [a, col] of [[0, '#fff0cf'], [0.25, '#f9e8c8'], [1, PHOTO.headliner]]) q.addColorStop(a, col); c.fillStyle = q; c.fillRect(0, 0, w, h);
  });
  { const q = e.createLinearGradient(0, 0, 0, 128); for (const [a, col] of [[0, '#d6a85e'], [0.3, '#8c7552'], [1, '#77746e']]) q.addColorStop(a, col); e.fillStyle = q; e.fillRect(768, 384, 64, 128); }
  cell('stripes', 0, 512, 512, 512, (c, w, h) => {        // cream cushion: fine stripes with darker zigzag bands
    fill(c, '#e6d6bd', 0, 0, w, h); for (let y = 0; y < h; y += 10) fill(c, 'rgba(255,255,255,.35)', 0, y, w, 4);
    c.strokeStyle = 'rgba(138,104,66,.75)'; c.lineWidth = 7;
    for (const y0 of [70, 120, 250, 300, 420]) { c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y0 + ((x / 16) % 2 ? 13 : 0)); c.stroke(); }
    for (let k = 0; k < 5000; k++) fill(c, `rgba(${r() < 0.5 ? '90,66,40' : '255,255,255'},.08)`, r() * w, r() * h, 3, 3);
  });
  cell('tv', 576, 384, 192, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#15181b'); q.addColorStop(0.5, '#0b0c0e'); q.addColorStop(1, '#1d2226'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  cell('rug', 512, 512, 256, 256, (c, w, h) => { fill(c, '#d9c9ae', 0, 0, w, h); for (let k = 0; k < 2600; k++) fill(c, `rgba(${r() < 0.5 ? '120,90,55' : '255,246,225'},.16)`, r() * w, r() * h, 7, 3); for (let y = 0; y < h; y += 12) fill(c, 'rgba(95,66,38,.22)', 0, y, w, 3); });
  const map = (c, srgb) => { const t = new THREE.CanvasTexture(c.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: map(g, true), emissiveMap: map(e, true) };
}

let cache = null;

/** The shared materials with the Cruising cat 48's own finishes swapped in. */
export function fpFinishes(M) {
  if (cache) return cache;
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `cruisingcat48-${name}`, shadowSide: THREE.DoubleSide });

  const oakMap = tex(512, 1.2, 0.6, (g, n) => {
    const r = rng(17);
    g.fillStyle = PHOTO.oak; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 16; k++) { g.fillStyle = rgba(PHOTO.oakDark, 0.02 + r() * 0.04); g.fillRect(0, r() * n, n, 6 + r() * 22); }
    for (let k = 0; k < 1500; k++) {                     // fine straight grain
      g.fillStyle = r() < 0.5 ? rgba(PHOTO.oakDark, 0.04 + r() * 0.1) : rgba(PHOTO.oakLight, 0.04 + r() * 0.1);
      g.fillRect(r() * n - n * 0.2, r() * n, n * (0.25 + r() * 0.9), 1);
    }
  });
  const nonskidMap = tex(64, 0.045, 0.045, (g, n) => {    // moulded non-skid
    g.fillStyle = PHOTO.nonskid; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(96,98,100,0.17)';
    for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
  });
  const slatMap = tex(256, 0.1, 4, (g, n) => {             // slats running fore and aft, dark gaps (exterior photo 6)
    g.fillStyle = PHOTO.slat; g.fillRect(0, 0, n, n);
    const r = rng(5); for (let k = 0; k < 120; k++) { g.fillStyle = rgba(r() < 0.5 ? [70, 52, 38] : [222, 200, 176], 0.1); g.fillRect(r() * n, r() * n, 5, n * 0.3); }
    g.fillStyle = '#2a2724'; g.fillRect(0, 0, n * 0.17, n);
  });
  const solarMap = tex(256, 0.56, 1.12, (g, n) => {        // laminated panels: near-uniform navy with faint joints
    g.fillStyle = PHOTO.solar; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(150,170,210,0.10)'; for (let k = 1; k < 8; k++) { g.fillRect((k * n) / 8, 0, 1, n); g.fillRect(0, (k * n) / 8, n, 1); }
    g.fillStyle = 'rgba(8,12,24,0.75)'; g.fillRect(0, 0, 4, n); g.fillRect(0, 0, n, 3);
  });

  const F = { ...M };
  // --- tinted bases: one material each, and the colour is stored in the geometry (see tune() in parts.js)
  const base = (name, p) => std(name, { color: 0xffffff, vertexColors: true, ...p });
  const tints = (mat) => (hex) => ({ base: mat, tint: new THREE.Color(hex) });
  F.cloth = tints(base('cloth', { map: weave('#f4f4f4', 3, 0.065), roughness: 1 }));
  F.knit = tints(base('knit', { map: waffle('#ececec', 'rgba(40,20,14,0.2)', 'rgba(255,255,255,0.5)'), roughness: 1 }));
  F.satin = tints(base('satin', { roughness: 0.5 }));
  F.gloss = tints(base('gloss', { roughness: 0.3 }));
  F.decal = std('decals', { ...sheets(), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.4 });

  F.gel = F.gloss(0xf3f2ee); F.counter = F.gloss(0xf4f3ef); F.quartz = F.gloss(0xe6dccb); F.wet = F.gloss(PHOTO.bathWall);
  F.greige = F.satin(PHOTO.greige); F.black = F.satin(0x16181a); F.antifoul = F.satin(PHOTO.boot); F.stripe = F.satin(PHOTO.stripe); F.gap = F.satin(0x2b241f);
  F.white = F.satin(0xf0eee9); F.dim = F.satin(0xb9b8b4); F.navyRope = F.satin(0x20262e); F.rope = F.satin(0xe6e2d6);
  F.oak = std('oak', { map: oakMap, roughness: 0.52 });
  F.oak2 = std('oak-2s', { map: oakMap, roughness: 0.52, side: THREE.DoubleSide });
  F.sole = std('sole', { map: tex(512, 0.8, 2.4, planks(512, 6, PHOTO.sole, PHOTO.soleSeam, 2, 23, 0.16)), roughness: 0.45 });
  F.teak = std('teak', { map: tex(512, 0.44, 1.6, planks(512, 8, PHOTO.teak, PHOTO.teakSeam, 5, 7, 0.09)), roughness: 0.82 });
  F.slat = std('slats', { map: slatMap, roughness: 0.8 });
  F.tableTop = std('table-teak', { map: tex(256, 0.5, 1.4, planks(256, 5, PHOTO.tableTop, '#7b5536', 1, 31, 0.1)), roughness: 0.35 });
  F.fabric = F.cloth(PHOTO.sofa); F.fabricDark = F.cloth(PHOTO.bedBase); F.cushionOut = F.cloth(PHOTO.cushionExt);
  F.linen = F.cloth(0xf8f1e6); F.curtain = F.cloth(PHOTO.curtain);
  F.sail = F.cloth(0xf2f1ec);
  F.canvas = std('canvas', { map: weave(PHOTO.canvas, 7, 0.03), roughness: 0.95, side: THREE.DoubleSide });
  F.throw = F.knit(PHOTO.throwRust); F.throwNavy = F.knit(PHOTO.throwNavy); F.towel = F.knit(0xe9ddca); F.wicker = F.knit(0x9c7446);
  // a little self-light stands in for the bounced light that keeps the real boat's ceilings bright
  const glow = { emissive: PHOTO.headliner, emissiveIntensity: 0.2 };
  F.liner = std('liner', { color: PHOTO.headliner, roughness: 0.95, ...glow });
  F.liner2 = std('liner-2s', { color: PHOTO.headliner, roughness: 0.95, side: THREE.DoubleSide, ...glow });
  // smoked glass: near-black from outside, as in every photograph, but clear to look out of
  const smoked = (name, opacity) => {
    const m = std(name, { color: 0x070a0d, roughness: 0.05, transparent: true, opacity, depthWrite: false, envMapIntensity: 0.8 });
    m.userData.noShadow = true; m.userData.noReceive = true;
    return m;
  };
  F.hullGlassOut = smoked('hull-glass', 0.94);
  F.saloonGlass = smoked('saloon-glass', 0.74);
  F.pane = smoked('cabin-pane', 0.12);
  F.mirror = std('mirror', { color: 0xd9dcdb, roughness: 0.42, metalness: 0.75 });
  F.daylight = std('hatch-daylight', { color: 0xdfe8ee, emissive: 0xd6e6f2, emissiveIntensity: 0.75, roughness: 0.5 });
  F.daylight.userData.noShadow = true;
  F.beige = std('headliner-beige', { map: weave(PHOTO.beige, 15, 0.02), roughness: 1, emissive: PHOTO.beige, emissiveIntensity: 0.13 });
  F.nonskid = std('nonskid', { map: nonskidMap, roughness: 0.92 });
  F.solar = std('solar', { map: solarMap, roughness: 0.2, metalness: 0.25 });
  F.pillowCream = { cell: 'stripes' };                       // drawn from the sheet of pictures
  F.pillowTan = F.cloth(PHOTO.pillowTan); F.pillowSage = F.cloth(PHOTO.pillowSage); F.pillowRust = F.cloth(PHOTO.pillowRust); F.pillowSea = F.cloth(PHOTO.pillowSea);
  return (cache = F);
}
