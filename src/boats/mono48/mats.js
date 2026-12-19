// The finishes the shared materials (src/materials.js) do not have. Drawn in code, no images.
//
// `fit(M, C)` gathers what the Cruising cat 51's fittings and soft goods (../cruisingcat51/fittings.js, soft.js)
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

/** A speckled stone (solid-surface worktops): fine light and dark flecks on a base colour. */
const stone = (base, seed) => (g, n) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let i = 0; i < n * n / 6; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.05 + r() * 0.08})` : `rgba(255,255,255,${0.08 + r() * 0.1})`; g.fillRect(r() * n, r() * n, 1, 1); }
};
/** Deckhead vinyl: a soft pin-dot grain, with faint panel seams every quarter tile. */
const panel = (base, seed) => (g, n) => {
  weave(base, seed)(g, n);
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < n; i += n / 2) { g.fillRect(i, 0, 1, n); }
};

export function makeMats(L) {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name, shadowSide: THREE.DoubleSide });
  const n = L.SPEC.short;
  return {
    stripe: std(`${n}-stripe`, { color: L.MAT.stripe, roughness: 0.35 }),           // cove and boot stripes, hull-window surrounds
    floor: std(`${n}-floor`, { map: tex(512, 0.9, 2.4, planks(512, 6, ...(L.MAT.sole || ['#5a4a3c', '#2a221c']), 2, 41, 0.1)), roughness: 0.5 }),   // smoked-oak sole, darker than the joinery (the builder's photos)
    oak: std(`${n}-oak`, { map: tex(512, 1.4, 1.4, veneer(512, L.MAT.oak || '#d6bd93', 17)), roughness: 0.5, side: THREE.DoubleSide }),   // pale oak: furniture and bulkheads, both faces
    dark: std(`${n}-smoked-oak`, { map: tex(512, 1.2, 1.2, veneer(512, '#6e5440', 23)), roughness: 0.45 }),   // table top, trims, fiddles, headboards
    grey: std(`${n}-grey`, { map: tex(256, 0.5, 0.5, veneer(256, '#8b8e93', 5)), roughness: 0.3 }),   // lacquered fronts: a faint brushed grain
    gap: std(`${n}-gap`, { color: 0x2b2622, roughness: 0.95 }),                       // shadow gaps, plinths, carcass behind the fronts
    leather: std(`${n}-leather`, { color: 0x2a2724, roughness: 0.7 }),                // wheel rims
    cushion: std(`${n}-cushion`, { map: tex(128, 0.18, 0.18, weave(L.MAT.cushion || '#aaa7a2', 3)), roughness: 1 }),   // saloon upholstery: warm light grey, woven, cooler than the oak
    accent: std(`${n}-accent`, { map: tex(128, 0.18, 0.18, weave('#3f5d6b', 9)), roughness: 1 }),    // scatter cushions, blue
    accent2: std(`${n}-accent2`, { map: tex(128, 0.18, 0.18, weave('#c39a52', 12)), roughness: 1 }), // scatter cushions, ochre
    day: Object.assign(std(`${n}-daylight`, { color: 0x9fb4c0, emissive: 0xcfe2ee, emissiveIntensity: 0.75, roughness: 0.2 }), { userData: { noShadow: true } }),   // windows and hatches from inside: daylight through them
    panel: std(`${n}-panel`, { map: tex(128, 0.25, 0.25, weave('#9a8b7b', 57)), roughness: 0.9 }),   // taupe upright lining behind the settees
    lacquer: std(`${n}-white-lacquer`, { color: 0xf3f1ec, roughness: 0.18, metalness: 0 }),   // gloss white overhead lockers (photos 01, 02, 05)
    niche: std(`${n}-niche`, { map: tex(512, 1.4, 1.4, veneer(512, '#e0a868', 29)), roughness: 0.5, emissive: 0x6a3a10, emissiveIntensity: 0.6 }),   // lit oak niche in the lockers
    worktop: std(`${n}-worktop`, { map: tex(256, 0.6, 0.6, stone('#d9d8d4', 31)), roughness: 0.25 }),   // light grey solid surface
    head: std(`${n}-deckhead`, { map: tex(128, 0.6, 0.6, panel('#f6f5f1', 44)), roughness: 0.8 }),   // white deckhead panels
    hullLiner: std(`${n}-hull-liner`, { map: tex(128, 0.25, 0.25, weave(L.MAT.hullLiner || '#8e8b86', 51)), roughness: 0.95, side: THREE.DoubleSide }),   // mid-grey fabric hull lining (photos 08, 10)
    navRed: std(`${n}-nav-red`, { color: 0xb3262b, roughness: 0.3, emissive: 0x400000 }),
    navGreen: std(`${n}-nav-green`, { color: 0x1f8a4c, roughness: 0.3, emissive: 0x003010 }),
  };
}

/** The material names the Cruising cat 51 helpers use, on this boat's own materials. */
export const fit = (M, C) => ({ ...M, winch: M.black, hatch: M.darkGlass, ovenGlass: M.appliance, gap: C.gap, white: M.ceramic, glow: M.lamp });
