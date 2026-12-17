// Aura 51 finishes.
//
// The colours below were measured from the builder's 360-degree photo tour of
// an Aura 51: the median of a patch of each surface, corrected for the lighting
// by comparing with a white surface in the same frame. They are colour values
// only; the textures themselves are drawn procedurally (no photographs are used).

import * as THREE from 'three';
import { rng, tex, planks } from '../../materials.js';

export const PHOTO = {
  oak: '#ad9684',          // "Alpi" veneer: a warm taupe-oak, not a yellow oak
  oakDark: [120, 96, 78], oakLight: [214, 198, 186],
  sole: '#383433',         // cabin sole and stair treads: near-black brown
  teak: '#c3b39d',         // cockpit and transom teak, weathered pale
  teakSeam: '#4f4339',
  tableTop: '#a67c56',     // cockpit table: warmer, varnished
  sofa: '#b3b4b9',         // saloon upholstery: light cool grey
  headboard: '#8c898a',
  cushionExt: '#737a86',   // outdoor cushions: slate blue-grey
  curtain: '#26282b',
  pillowPeach: '#d4aea6', pillowCream: '#d8cec4', pillowTeal: '#6f8fa6', pillowOchre: '#c47a36',
  throw: '#ddd6d0', headliner: '#f0ece6', nonskid: '#e9e8e4',
  solar: '#2c334d',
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

/** The shared materials with the Aura's own finishes swapped in. */
export function auraFinishes(M) {
  if (cache) return cache;
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `aura-${name}`, shadowSide: THREE.DoubleSide });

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
  const stripe = (base, line, seed) => tex(128, 0.3, 0.3, (g, n) => {  // scatter-cushion pattern
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    g.strokeStyle = line; g.lineWidth = 3;
    for (let k = -n; k < n * 2; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + n, n); g.stroke(); g.beginPath(); g.moveTo(k, n); g.lineTo(k + n, 0); g.stroke(); }
    for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * n, r() * n, 2, 2); }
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
  F.curtain = std('curtain', { map: curtainMap, roughness: 1 });
  F.throw = std('throw', { map: throwMap, roughness: 1 });
  F.liner = std('liner', { map: linerMap, roughness: 0.95 });
  F.liner2 = std('liner-2s', { map: linerMap, roughness: 0.95, side: THREE.DoubleSide });
  F.nonskid = std('nonskid', { map: nonskidMap, roughness: 0.92 });
  F.solar = std('solar', { map: M.solar.map, color: new THREE.Color(PHOTO.solar).multiplyScalar(2.2), roughness: 0.18, metalness: 0.3 });
  F.pillowCream = std('pillow-cream', { map: stripe(PHOTO.pillowCream, 'rgba(110,100,92,0.55)', 8), roughness: 1 });
  F.pillowPeach = std('pillow-peach', { map: weave(PHOTO.pillowPeach, 9, 0.05), roughness: 1 });
  F.pillowTeal = std('pillow-teal', { map: stripe(PHOTO.pillowTeal, 'rgba(235,240,242,0.6)', 10), roughness: 1 });
  F.pillowOchre = std('pillow-ochre', { map: weave(PHOTO.pillowOchre, 11, 0.06), roughness: 1 });
  return (cache = F);
}
