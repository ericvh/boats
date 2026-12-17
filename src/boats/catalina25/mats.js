// Finishes particular to the Catalina 25 (the rest come from src/materials.js).
//
// The colours in PHOTO were measured from owners' photographs of real boats: the
// median of a patch of one surface, corrected for the lighting against a white
// object in the same frame where there was one. The comment on each line says
// which boat (sailboatlistings.com listing number) it came from; NOTES.md has the
// method and the exceptions. They are colour values only: every texture below is
// drawn procedurally and no photograph is used in the model.

import * as THREE from 'three';
import { rng, tex } from '../../materials.js';

export const PHOTO = {
  teak: '#aa6645',        // bulkheads, locker doors: 91064, three patches in two frames
  trim: '#cc8d6f',        // solid teak in the light: compression post and table leg, 91064
  laminate: '#c79b6b',    // folding table: yellow-oak woodgrain laminate, 91064, two frames
  counter: '#79623d',     // galley counter: darker woodgrain laminate, 97344
  liner: '#dfcca9',       // cabin sides and deckhead: cream, 91064, two patches
  mould: '#e6decf',       // bare moulded sole and seat fronts: mean of 91064 and 106895
  strip: '#6a4b44',       // dark teak strips in the sole: 106895
  plaid: '#8e796e', plaidDark: '#67534c', plaidLight: '#b8a498',   // brown plaid: 96060; 92013 agrees
  doorCurtain: '#6d5045', // gathered curtain at the head doorway: 91064
  curtain: '#e3dccc',     // window curtains: 113942
  teakOut: '#867265',     // exterior teak: between oiled (93667, #6c4c39) and greyed (113942, #9f948d)
  cover: '#0c5eb8',       // sail cover: mean of 113942 and 91064
  boot: '#7a90a6',        // boot stripe, faded blue: 113942
  sheer: '#2f3a55',       // sheer stripe: 113942; too thin in the photo to measure well, darkened by eye
  navy: '#191b29',        // navy pillow with a light rope pattern: 94826, not light-corrected
  bagRed: '#e23a38', bagBlue: '#375b8a',   // gear stowed on a berth: 113942, not light-corrected
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgba = (hex, a) => `rgba(${rgb(hex).join()},${a})`;

/** Straight-grained wood, grain running up the canvas. */
function wood(base, dark, light, u, v, seed, streaks, strength) {
  return tex(512, u, v, (g, n) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 14; k++) { g.fillStyle = rgba(r() < 0.5 ? dark : light, 0.04 + r() * 0.06); g.fillRect(r() * n, 0, 10 + r() * 50, n); }
    for (let k = 0; k < streaks; k++) {
      g.fillStyle = rgba(r() < 0.52 ? dark : light, strength * (0.3 + r() * 0.9));
      g.fillRect(r() * n, r() * n * 1.3 - n * 0.3, 1 + r() * 1.8, n * (0.15 + r() * 0.8));
    }
  });
}

export function makeMats() {
  const std = (name, p) => {
    const m = new THREE.MeshStandardMaterial(p);
    m.name = `c25-${name}`; m.shadowSide = THREE.DoubleSide;
    return m;
  };
  const two = { side: THREE.DoubleSide };
  const C = {};

  // --- wood
  const ply = wood(PHOTO.teak, '#6b3a22', '#d39a75', 0.9, 1.6, 5, 900, 0.13);
  C.teak = std('teak-ply', { map: ply, roughness: 0.5 });
  C.teak2 = std('teak-ply-2s', { map: ply, roughness: 0.5, ...two });
  C.trim = std('teak-trim', { map: wood(PHOTO.trim, '#94583c', '#eebb9d', 0.35, 1.1, 8, 600, 0.13), roughness: 0.5 });
  C.weathered = std('teak-weathered', { map: wood(PHOTO.teakOut, '#544539', '#b9aca2', 0.3, 0.9, 12, 900, 0.16), roughness: 0.85 });
  C.strip = std('sole-strip', { map: wood(PHOTO.strip, '#3d2a26', '#96756a', 0.3, 0.9, 14, 700, 0.14), roughness: 0.75 });
  C.laminate = std('table-laminate', { map: wood(PHOTO.laminate, '#8a6238', '#e6c398', 0.4, 0.9, 17, 1300, 0.17), roughness: 0.38 });
  C.counter = std('counter-laminate', { map: wood(PHOTO.counter, '#4c3a20', '#a78d62', 0.4, 0.9, 19, 1200, 0.15), roughness: 0.4 });

  // --- mouldings
  C.liner = std('liner', { color: PHOTO.liner, roughness: 0.75 });
  C.liner2 = std('liner-2s', { color: PHOTO.liner, roughness: 0.75, ...two });
  C.mould = std('moulding', {
    map: tex(128, 0.12, 0.12, (g, n) => {
      const r = rng(21);
      g.fillStyle = PHOTO.mould; g.fillRect(0, 0, n, n);
      for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,75,55,.05)' : 'rgba(255,255,255,.09)'; g.fillRect(r() * n, r() * n, 3, 3); }
    }), roughness: 0.6,
  });

  // --- cloth
  C.plaid = std('plaid', {
    map: tex(512, 0.3, 0.3, (g, n) => {
      const r = rng(9);
      g.fillStyle = '#9b877b'; g.fillRect(0, 0, n, n);
      // [position, width, colour, strength] across the cloth, then (fainter) along it
      const bars = [[0.02, 0.1, PHOTO.plaidDark, 0.5], [0.15, 0.018, '#3f312b', 0.6], [0.2, 0.05, PHOTO.plaidLight, 0.75], [0.3, 0.14, PHOTO.plaid, 0.8],
        [0.47, 0.018, '#3f312b', 0.6], [0.52, 0.09, PHOTO.plaidDark, 0.45], [0.66, 0.035, '#cfc0a2', 0.65], [0.74, 0.12, PHOTO.plaid, 0.7], [0.9, 0.05, PHOTO.plaidLight, 0.7]];
      for (const [p, w, c, a] of bars) { g.fillStyle = rgba(c, a); g.fillRect(p * n, 0, w * n, n); }
      for (const [p, w, c, a] of bars) { g.fillStyle = rgba(c, a * 0.62); g.fillRect(0, p * n, n, w * n); }
      for (let k = 0; k < 9000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(30,20,12,.09)' : 'rgba(255,246,228,.09)'; g.fillRect(r() * n, r() * n, 4, 1.5); }
    }), roughness: 1,
  });
  const pleats = (base, shade, seed) => tex(128, 0.12, 0.6, (g, n) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 10; k++) { g.fillStyle = shade; g.fillRect(r() * n, 0, 2 + r() * 8, n); }
  });
  C.doorCurtain = std('door-curtain', { map: pleats(PHOTO.doorCurtain, 'rgba(25,14,10,.22)', 41), roughness: 1, ...two });
  C.curtain = std('window-curtain', { map: pleats(PHOTO.curtain, 'rgba(120,100,70,.12)', 43), roughness: 1, ...two });
  C.pillow = std('pillow', {
    map: tex(256, 0.12, 0.09, (g, n) => {
      g.fillStyle = PHOTO.navy; g.fillRect(0, 0, n, n);
      g.strokeStyle = 'rgba(222,220,214,.85)'; g.lineWidth = 9;
      g.beginPath();
      for (const o of [0, n / 2]) for (let x = 0; x <= n; x += 4) { const y = n / 4 + o + Math.cos((x / n) * 2 * Math.PI) * (o ? -1 : 1) * n * 0.25; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }), roughness: 1,
  });
  C.bagRed = std('bag-red', { color: PHOTO.bagRed, roughness: 0.9 });
  C.bagBlue = std('bag-blue', { color: PHOTO.bagBlue, roughness: 0.9 });

  // --- outside
  C.navy = std('sheer-stripe', { color: PHOTO.sheer, roughness: 0.4 });
  C.boot = std('boot-stripe', { color: PHOTO.boot, roughness: 0.45 });
  C.cover = std('sail-cover', { color: PHOTO.cover, roughness: 0.95 });
  return C;
}
