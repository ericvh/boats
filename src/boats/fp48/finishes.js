// FP48 finishes.
//
// The colours below were measured from the builder's own photographs of the FP48:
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
  teak: '#a39a88',           // cockpit and transom teak, silvery
  teakSeam: '#4d473e',
  slat: '#b0a596',           // tender-platform slats
  tableTop: '#ad784c',       // varnished outdoor tables: the one warm, reddish wood
  sofa: '#a89d95',           // saloon upholstery: taupe grey
  bedBase: '#a3968a',        // upholstered bed sides and headboards: beige-grey cloth
  cushionExt: '#9d968f',     // outdoor cushions: warm grey
  canvas: '#cdc1b3',         // bimini and boom cover: cream
  curtain: [214, 198, 176],  // beige
  headliner: '#f3eee5', beige: '#e0d5c6', // ceiling panels
  pillowCream: '#ead6b8', pillowTan: '#c79363', pillowSage: '#8e977f', pillowRust: '#b35c33',
  throwRust: '#a56e57', throwNavy: '#16345f',
  nonskid: '#e6e5e1', solar: '#22304f',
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

let cache = null;

/** The shared materials with the FP48's own finishes swapped in. */
export function fpFinishes(M) {
  if (cache) return cache;
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `fp48-${name}`, shadowSide: THREE.DoubleSide });

  const oakMap = tex(512, 1.2, 0.6, (g, n) => {
    const r = rng(17);
    g.fillStyle = PHOTO.oak; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 16; k++) { g.fillStyle = rgba(PHOTO.oakDark, 0.02 + r() * 0.04); g.fillRect(0, r() * n, n, 6 + r() * 22); }
    for (let k = 0; k < 1500; k++) {                     // fine straight grain
      g.fillStyle = r() < 0.5 ? rgba(PHOTO.oakDark, 0.04 + r() * 0.1) : rgba(PHOTO.oakLight, 0.04 + r() * 0.1);
      g.fillRect(r() * n - n * 0.2, r() * n, n * (0.25 + r() * 0.9), 1);
    }
  });
  const curtainMap = tex(64, 0.055, 1, (g, n) => {        // pleats
    for (let x = 0; x < n; x++) {
      const v = 0.94 + 0.06 * Math.sin((x / n) * Math.PI * 2);
      g.fillStyle = `rgb(${PHOTO.curtain.map((c) => Math.round(c * v)).join(',')})`;
      g.fillRect(x, 0, 1, n);
    }
  });
  const nonskidMap = tex(64, 0.045, 0.045, (g, n) => {    // moulded non-skid
    g.fillStyle = PHOTO.nonskid; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(96,98,100,0.17)';
    for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
  });
  const zigzag = (base, line, seed) => tex(128, 0.3, 0.3, (g, n) => {  // scatter-cushion pattern
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    g.strokeStyle = line; g.lineWidth = 3;
    for (let k = -n; k < n * 2; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + n / 2, n / 2); g.lineTo(k, n); g.stroke(); }
    for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * n, r() * n, 2, 2); }
  });
  const slatMap = tex(256, 4, 0.085, (g, n) => {           // slats running athwartships, dark gaps
    g.fillStyle = PHOTO.slat; g.fillRect(0, 0, n, n);
    g.fillStyle = '#2a2724'; g.fillRect(0, 0, n, n * 0.11);
  });

  const F = { ...M };
  F.oak = std('oak', { map: oakMap, roughness: 0.52 });
  F.oak2 = std('oak-2s', { map: oakMap, roughness: 0.52, side: THREE.DoubleSide });
  F.sole = std('sole', { map: tex(512, 0.8, 2.4, planks(512, 6, PHOTO.sole, PHOTO.soleSeam, 2, 23, 0.16)), roughness: 0.45 });
  F.teak = std('teak', { map: tex(512, 0.4, 1.6, planks(512, 8, PHOTO.teak, PHOTO.teakSeam, 4, 7, 0.09)), roughness: 0.82 });
  F.slat = std('slats', { map: slatMap, roughness: 0.8 });
  F.tableTop = std('table-teak', { map: tex(256, 0.5, 1.4, planks(256, 5, PHOTO.tableTop, '#7b5536', 1, 31, 0.1)), roughness: 0.35 });
  F.greige = std('bath-front', { color: PHOTO.greige, roughness: 0.6 });
  F.wet = std('bath-wall', { color: PHOTO.bathWall, roughness: 0.4 });
  F.fabric = std('sofa', { map: weave(PHOTO.sofa, 3), roughness: 1 });
  F.fabricDark = std('bed-cloth', { map: weave(PHOTO.bedBase, 4, 0.09), roughness: 1 });
  F.cushionOut = std('cushion-ext', { map: weave(PHOTO.cushionExt, 6, 0.06), roughness: 0.95 });
  F.canvas = std('canvas', { map: weave(PHOTO.canvas, 7, 0.03), roughness: 0.95, side: THREE.DoubleSide });
  F.curtain = std('curtain', { map: curtainMap, roughness: 1 });
  F.throw = std('throw-rust', { map: waffle(PHOTO.throwRust, 'rgba(70,36,24,0.16)', 'rgba(240,205,185,0.22)'), roughness: 1 });
  F.throwNavy = std('throw-navy', { map: waffle(PHOTO.throwNavy, 'rgba(0,6,22,0.2)', 'rgba(120,150,200,0.1)'), roughness: 1 });
  // a little self-light stands in for the bounced light that keeps the real boat's ceilings bright
  const glow = { emissive: PHOTO.headliner, emissiveIntensity: 0.13 };
  F.liner = std('liner', { color: PHOTO.headliner, roughness: 0.95, ...glow });
  F.liner2 = std('liner-2s', { color: PHOTO.headliner, roughness: 0.95, side: THREE.DoubleSide, ...glow });
  // smoked glass: near-black from outside, as in every photograph, but clear to look out of
  const smoked = (name, opacity) => {
    const m = std(name, { color: 0x070a0d, roughness: 0.05, transparent: true, opacity, depthWrite: false, envMapIntensity: 0.8 });
    m.userData.noShadow = true; m.userData.noReceive = true;
    return m;
  };
  F.hullGlassOut = smoked('hull-glass', 0.94);
  F.saloonGlass = smoked('saloon-glass', 0.5);
  F.pane = smoked('cabin-pane', 0.12);
  F.mirror = std('mirror', { color: 0xd9dcdb, roughness: 0.42, metalness: 0.75 });
  F.linen = std('linen', { color: 0xf8f1e6, roughness: 1 });
  F.daylight = std('hatch-daylight', { color: 0xdfe8ee, emissive: 0xd6e6f2, emissiveIntensity: 0.75, roughness: 0.5 });
  F.daylight.userData.noShadow = true;
  F.beige = std('headliner-beige', { map: weave(PHOTO.beige, 15, 0.02), roughness: 1, emissive: PHOTO.beige, emissiveIntensity: 0.13 });
  F.nonskid = std('nonskid', { map: nonskidMap, roughness: 0.92 });
  F.solar = std('solar', { color: PHOTO.solar, roughness: 0.2, metalness: 0.25 });
  F.pillowCream = std('pillow-cream', { map: zigzag(PHOTO.pillowCream, 'rgba(150,116,74,0.5)', 8), roughness: 1 });
  F.pillowTan = std('pillow-tan', { map: weave(PHOTO.pillowTan, 9, 0.05), roughness: 1 });
  F.pillowSage = std('pillow-sage', { map: weave(PHOTO.pillowSage, 10, 0.06), roughness: 1 });
  F.pillowRust = std('pillow-rust', { map: weave(PHOTO.pillowRust, 11, 0.06), roughness: 1 });
  return (cache = F);
}
