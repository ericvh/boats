// Finishes: the Cruising cat 48's procedural materials, with this boat's own gelcoat and a cooler, greyer scheme.
// No colours could be measured from photographs of the real boat: all of these are estimated.

import * as THREE from 'three';
import { fpFinishes } from '../cruisingcat48/finishes.js';

let cache = null;
export function finishes(M) {
  if (cache) return cache;
  const F = { ...fpFinishes(M) }, own = Object.assign(F.gel.base.clone(), { name: 'cruisingcat46b-gelcoat' });
  F.gel = { base: own, tint: new THREE.Color(0xf4f4f1) };              // a material of her own, so that painting her topsides leaves the other boat's alone
  F.antifoul = F.satin(0x1a1d22); F.stripe = F.satin(0x8b9298);
  F.fabric = F.cloth(0x9b9c9b); F.fabricDark = F.cloth(0x8b8a88); F.cushionOut = F.cloth(0x9a9da0);
  F.canvas = F.satin(0x3f4448);
  return (cache = F);
}
