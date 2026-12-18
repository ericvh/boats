// The few finishes the shared materials (src/materials.js) do not have. Drawn in code, no images.

import * as THREE from 'three';
import { tex, planks, veneer } from '../../materials.js';

export function makeMats(L) {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name, shadowSide: THREE.DoubleSide });
  return {
    stripe: std(`${L.SPEC.short}-stripe`, { color: L.MAT.stripe, roughness: 0.35 }),           // cove and boot stripes
    floor: std(`${L.SPEC.short}-floor`, { map: tex(512, 0.9, 2.4, planks(512, 6, '#b89a72', '#6b5842', 2, 41, 0.08)), roughness: 0.55 }),   // light oak sole
    oak: std(`${L.SPEC.short}-oak`, { map: tex(512, 1.4, 1.4, veneer(512, '#c9b18c', 17)), roughness: 0.5, side: THREE.DoubleSide }),   // furniture and bulkheads, both faces
    grey: std(`${L.SPEC.short}-grey`, { color: 0x6f7274, roughness: 0.6 }),                    // lacquered panels, cabinet fronts
    leather: std(`${L.SPEC.short}-leather`, { color: 0x2a2724, roughness: 0.7 }),              // wheel rims
    cushion: std(`${L.SPEC.short}-cushion`, { color: 0xbfb6a6, roughness: 1 }),                // saloon upholstery
  };
}
