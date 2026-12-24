// Cruising cat 46, A finishes: those of the Cruising cat 51 (../cruisingcat51/finishes.js) with this boat's own joinery and cloth.
// The joinery is the darker of the builder's veneers, a brown walnut (YACHT, SAIL). The shades are judged from the reviews' words,
// not measured from photographs.

import * as THREE from 'three';
import { rng, tex } from '../../materials.js';
import { cat51Finishes } from '../cruisingcat51/finishes.js';

const WALNUT = '#84654d', DARK = [62, 40, 26], LIGHT = [176, 142, 112];
const TAUPE = '#8f8880', SOFA = '#cfc9c0', SPREAD = '#a99c8d';

const cloth = (base, seed, k) => tex(128, 0.16, 0.16, (g, n) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const v = (r() - 0.5) * 2 * k; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2); }
});

let cache = null;

export function cat46Finishes(M) {
  if (cache) return cache;
  const F = { ...cat51Finishes(M) };
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `cat46a-${name}`, shadowSide: THREE.DoubleSide });
  const walnut = tex(512, 1.2, 0.6, (g, n) => {
    const r = rng(46), ink = ([a, b, c], o) => `rgba(${a},${b},${c},${o})`;
    g.fillStyle = WALNUT; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 22; k++) { g.fillStyle = ink(DARK, 0.05 + r() * 0.08); g.fillRect(0, r() * n, n, 5 + r() * 26); }
    for (let k = 0; k < 1700; k++) { g.fillStyle = r() < 0.6 ? ink(DARK, 0.05 + r() * 0.13) : ink(LIGHT, 0.04 + r() * 0.1); g.fillRect(r() * n - n * 0.2, r() * n, n * (0.25 + r() * 0.9), 1); }
  });
  F.oak = std('walnut', { map: walnut, roughness: 0.48 });               // (the shared parts ask for `oak`: it is the boat's joinery, whatever the wood)
  F.oak2 = std('walnut-2s', { map: walnut, roughness: 0.48, side: THREE.DoubleSide });
  F.fabric = std('upholstery', { map: cloth(SOFA, 8, 0.06), roughness: 1 });
  F.cushionOut = std('cushion-ext', { map: cloth(TAUPE, 9, 0.06), roughness: 0.95 });
  F.bedcover = std('bedcover', { map: cloth(SPREAD, 10, 0.1), roughness: 1 });
  return (cache = F);
}
