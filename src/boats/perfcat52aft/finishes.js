// Finishes: those of the Performance cat 50 with this boat's colours. Photographs show greyed oak veneer, a
// warm light sole, dark grey upholstery and white mouldings; the exact shades are by eye.

import * as THREE from 'three';
import { finishes as base } from '../perfcat50/mats.js';
import { tex, veneer, planks } from '../../materials.js';

let cache = null;
export function finishes(M) {
  if (cache) return cache;
  const B = base(M), two = { side: THREE.DoubleSide };
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial({ shadowSide: THREE.DoubleSide, ...p }), { name: `aft52-${name}` });
  const beige = tex(512, 1.3, 1.3, veneer(512, '#b89f82', 23));
  beige.rotation = Math.PI / 2;                                     // upright grain
  const X = { ...B };
  X.walnut = std('veneer', { map: beige, roughness: 0.5 }); X.walnut2 = std('veneer-2s', { map: beige, roughness: 0.5, ...two });
  X.oak = std('sole', { map: tex(512, 0.8, 2.0, planks(512, 5, '#cba97c', '#a98a62', 2, 31, 0.08)), roughness: 0.55 });
  X.weave = X.oak;
  X.weaveOut = std('cockpit-sole', { map: tex(512, 0.4, 1.8, planks(512, 7, '#b0a898', '#5c5852', 3, 8, 0.05)), roughness: 0.85 });
  X.pewter = std('deck-cushion', { color: 0xa4a8ab, roughness: 0.95 });
  X.cream = std('saloon-upholstery', { color: 0x62676d, roughness: 1 });
  X.canvas = std('sail-bag', { color: 0x24272b, roughness: 0.9, ...two });
  X.band = std('berth-band', { color: 0xb9b3a7, roughness: 0.7 });
  X.boot = std('boot-stripe', { color: 0x27465c, roughness: 0.5 });
  X.carbon = std('carbon', { color: 0x1a1c1f, roughness: 0.34, metalness: 0.25 });
  return (cache = X);
}
