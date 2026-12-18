// The finishes the shared materials (src/materials.js) do not have. Drawn in code, no images.
//
// `fit(M, C)` gathers what the Aura 51's fittings and soft goods (../aura51/fittings.js, soft.js)
// expect to find on their material argument, mapped on to materials the boat already has, so that
// borrowing those helpers adds no new materials.

import * as THREE from 'three';
import { tex, planks, veneer, rng } from '../../materials.js';

/** A woven upholstery: a fine cross-weave over a base colour. */
const weave = (base, seed) => (g, n) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let i = 0; i < n; i += 2) {
    g.fillStyle = `rgba(0,0,0,${0.025 + r() * 0.035})`; g.fillRect(0, i, n, 1);
    g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; g.fillRect(i, 0, 1, n);
  }
};

export function makeMats(L) {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name, shadowSide: THREE.DoubleSide });
  const n = L.SPEC.short;
  return {
    stripe: std(`${n}-stripe`, { color: L.MAT.stripe, roughness: 0.35 }),           // cove and boot stripes, hull-window surrounds
    floor: std(`${n}-floor`, { map: tex(512, 0.9, 2.4, planks(512, 6, '#b89a72', '#6b5842', 2, 41, 0.08)), roughness: 0.55 }),   // light oak sole
    oak: std(`${n}-oak`, { map: tex(512, 1.4, 1.4, veneer(512, '#c9b18c', 17)), roughness: 0.5, side: THREE.DoubleSide }),   // furniture and bulkheads, both faces
    dark: std(`${n}-smoked-oak`, { map: tex(512, 1.2, 1.2, veneer(512, '#6e5440', 23)), roughness: 0.45 }),   // table top, trims, fiddles, headboards
    grey: std(`${n}-grey`, { map: tex(256, 0.5, 0.5, veneer(256, '#74767a', 5)), roughness: 0.42 }),   // lacquered fronts: a faint brushed grain
    gap: std(`${n}-gap`, { color: 0x2b2622, roughness: 0.95 }),                       // shadow gaps, plinths, carcass behind the fronts
    leather: std(`${n}-leather`, { color: 0x2a2724, roughness: 0.7 }),                // wheel rims
    cushion: std(`${n}-cushion`, { map: tex(128, 0.18, 0.18, weave('#c2b9a8', 3)), roughness: 1 }),   // saloon upholstery, woven
    accent: std(`${n}-accent`, { map: tex(128, 0.18, 0.18, weave('#3f5d6b', 9)), roughness: 1 }),    // scatter cushions, blue
    accent2: std(`${n}-accent2`, { map: tex(128, 0.18, 0.18, weave('#c39a52', 12)), roughness: 1 }), // scatter cushions, ochre
    navRed: std(`${n}-nav-red`, { color: 0xb3262b, roughness: 0.3, emissive: 0x400000 }),
    navGreen: std(`${n}-nav-green`, { color: 0x1f8a4c, roughness: 0.3, emissive: 0x003010 }),
  };
}

/** The material names the Aura 51 helpers use, on this boat's own materials. */
export const fit = (M, C) => ({ ...M, winch: M.black, hatch: M.darkGlass, ovenGlass: M.appliance, gap: C.gap, white: M.ceramic, glow: M.lamp });
