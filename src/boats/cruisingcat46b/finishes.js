// Finishes: the Cruising cat 48's procedural materials, with this boat's own gelcoat, grey oak joinery over a pale floor, off-white
// cloth and white ceilings. The colours were sampled from photographs of the real boat, by eye for the light they were taken in.

import * as THREE from 'three';
import { tex, planks } from '../../materials.js';
import { fpFinishes } from '../cruisingcat48/finishes.js';

let cache = null;
export function finishes(M) {
  if (cache) return cache;
  const F = { ...fpFinishes(M) }, own = Object.assign(F.gel.base.clone(), { name: 'cruisingcat46b-gelcoat' });
  F.gel = { base: own, tint: new THREE.Color(0xf4f4f1) };              // a material of her own, so that painting her topsides leaves the other boat's alone
  for (const k of ['oak', 'oak2']) { F[k] = Object.assign(F[k].clone(), { name: `cruisingcat46b-${k}` }); F[k].color.setRGB(0.6, 0.7, 0.92); }      // linear: takes the yellow out of the other boat's oak
  F.sole = Object.assign(new THREE.MeshStandardMaterial({ map: tex(512, 0.8, 2.4, planks(512, 4, '#c0aa94', '#a8937e', 2, 23, 0.1)), roughness: 0.5 }), { name: 'cruisingcat46b-sole' });
  F.antifoul = F.satin(0x1a1d22); F.stripe = F.satin(0x8b9298);
  F.fabric = F.cloth(0xd8d0c5); F.fabricDark = F.cloth(0x8b8a88); F.cushionOut = F.cloth(0xc9c6c0);
  F.canvas = F.satin(0x3f4448);
  return (cache = F);
}
