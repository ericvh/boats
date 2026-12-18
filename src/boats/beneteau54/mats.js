// Finishes particular to the Oceanis Yacht 54 and 60 (the rest come from src/materials.js).
// All drawn in code: walnut (the standard joinery, CRUISING WORLD and SAIL-WORLD), a pale oak
// sole, white lacquer panels, the dark grey hull band.

import * as THREE from 'three';
import { tex, veneer, planks } from '../../materials.js';

export function makeMats() {
  const std = (name, p) => { const m = new THREE.MeshStandardMaterial(p); m.name = name; m.shadowSide = THREE.DoubleSide; return m; };
  const walnut = tex(512, 1.2, 1.2, veneer(512, '#6e4a31', 54));
  return {
    wal: std('oy-walnut', { map: walnut, roughness: 0.45 }),
    wal2: std('oy-walnut-2s', { map: walnut, roughness: 0.45, side: THREE.DoubleSide }),
    floor: std('oy-sole', { map: tex(512, 0.96, 2.4, planks(512, 6, '#9c7a58', '#4a3a2c', 2, 31, 0.1)), roughness: 0.42 }),
    lacquer: std('oy-lacquer-2s', { color: 0xf3f2ee, roughness: 0.28, side: THREE.DoubleSide }),
    stripe: std('oy-hull-band', { color: 0x3b4046, roughness: 0.3 }),
    furled: std('oy-furled', { color: 0x8f969c, roughness: 0.9 }),
    leather: std('oy-helm-leather', { color: 0x2b2b2d, roughness: 0.7 }),
  };
}
