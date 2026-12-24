// Explorer cat 48 finishes. Everyday parts share the paints of the Cruising cat 51; her own are the painted
// aluminium, the honey-coloured paulownia laid in angled panels, and the pale limed wood of the owner's cabin.
// Colours are estimated by eye from the builder's photographs. The textures are drawn here; no photograph is used.

import * as THREE from 'three';
import { rng, tex } from '../../materials.js';
import { cat51Finishes } from '../cruisingcat51/finishes.js';

let cache = null;

/** Boards laid in hexagon-like panels, each at its own angle, with thin dark joints (deck, cockpit and the step in the saloon). */
function panels(base, seam, tile, board, seed) {
  return tex(1024, tile, tile, (g, n) => {
    const r = rng(seed), k = n / 2, ang = [0.52, -0.52, 1.57, 0.52, -0.52, 1.57, -0.52, 0.52];
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    const cell = (cx, cy, a) => {
      g.save(); g.beginPath();
      for (const [x, y] of [[-0.5, -0.25], [0, -0.5], [0.5, -0.25], [0.5, 0.25], [0, 0.5], [-0.5, 0.25]]) g.lineTo(cx + x * k, cy + y * k * 1.334);
      g.closePath(); g.clip(); g.translate(cx, cy); g.rotate(a);
      for (let y = -k; y < k; y += board) {
        const v = (r() - 0.5) * 0.2; g.fillStyle = v > 0 ? `rgba(255,236,200,${v})` : `rgba(90,54,20,${-v})`; g.fillRect(-k, y, 2 * k, board);
        for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(110,70,30,${0.04 + r() * 0.08})`; g.fillRect(-k, y + r() * board, 2 * k, 1.2); }
        g.fillStyle = seam; g.fillRect(-k, y, 2 * k, 2);
      }
      g.restore(); g.strokeStyle = 'rgba(70,45,22,.55)'; g.lineWidth = 3; g.stroke();
    };
    let i = 0;
    for (let row = -1; row < 4; row++) for (let col = -1; col < 4; col++) {
      const a = ang[(((row + 3) % 3) * 2 + ((col + 2) % 2) + (i++ && 0)) % 8];
      cell((col + (((row + 3) % 3) % 2 ? 0.5 : 0)) * k, (row + 0.25) * (n / 3), a);
    }
  });
}

const grain = (base, dark, light, seed, tu = 1.1, tv = 0.55) => tex(512, tu, tv, (g, n) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${dark},${0.03 + r() * 0.06})`; g.fillRect(0, r() * n, n, 5 + r() * 22); }
  for (let k = 0; k < 1100; k++) { g.fillStyle = `rgba(${r() < 0.55 ? dark : light},${0.05 + r() * 0.1})`; g.fillRect(r() * n - n * 0.2, r() * n, n * (0.25 + r() * 0.9), 1); }
  for (let y = 0; y < n; y += n / 4) { g.fillStyle = `rgba(${dark},.28)`; g.fillRect(0, y, n, 1.5); }
});

export function explorerFinishes(M) {
  if (cache) return cache;
  const base = cat51Finishes(M), two = { side: THREE.DoubleSide };
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `explorer48-${name}`, shadowSide: THREE.DoubleSide });
  const F = { ...base };
  F.paint = std('topsides', { color: 0x6d7c8a, roughness: 0.4, metalness: 0.15 });            // the painted aluminium of the hulls
  F.grey = std('grey', { color: 0x9aa3aa, roughness: 0.5, metalness: 0.2, ...two });            // deck margins, rails, beam
  F.white = std('white', { color: 0xf1f2f1, roughness: 0.4, ...two });
  F.gel = F.white; F.gel2 = F.white;
  F.deck = std('paulownia', { map: panels('#cfa569', 'rgba(84,52,22,.2)', 2.6, 34, 3), roughness: 0.72 });
  F.wood = std('wood', { map: grain('#c79e70', '104,66,34', '232,200,160', 9), roughness: 0.55, ...two });
  F.limed = std('limed', { map: grain('#e4ddd5', '150,134,120', '255,252,248', 11), roughness: 0.6, ...two });
  F.carpet = std('carpet', { map: tex(128, 0.2, 0.2, (g, n) => { const r = rng(8); g.fillStyle = '#8b8b8d'; g.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,40,44,.16)' : 'rgba(230,230,232,.16)'; g.fillRect(r() * n, r() * n, 2, 2); } }), roughness: 1 });
  F.sofa = std('sofa', { map: tex(128, 0.12, 0.12, (g, n) => { const r = rng(4); g.fillStyle = '#55565a'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { g.fillStyle = r() < 0.5 ? 'rgba(20,20,22,.18)' : 'rgba(220,220,224,.1)'; g.fillRect(x, y, 2, 2); } }), roughness: 1 });
  F.smoke = std('smoke', { color: 0x10171b, roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false, envMapIntensity: 0.8, ...two });   // tinted saloon glass
  F.smoke.userData.noShadow = F.smoke.userData.noReceive = true;
  F.mesh = std('mesh', { map: tex(64, 0.05, 0.05, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = '#5e6468'; g.fillRect(0, 0, n, 17); g.fillRect(0, 0, 17, n); }), alphaTest: 0.5, roughness: 0.9, ...two });      // the nets
  F.mesh.userData.noShadow = true;
  F.cloth = std('teal', { color: 0x1f5a63, roughness: 1 }); F.ochre = std('ochre', { color: 0xd3a02c, roughness: 1 }); F.orange = std('orange', { color: 0xc4491f, roughness: 1 });
  F.blue = std('blue', { color: 0x2f7fc0, roughness: 0.45 });
  F.solar = std('solar', { map: tex(256, 0.65, 0.65, (g, n) => { g.fillStyle = '#1b2030'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(190,200,215,.5)'; for (let i = 0; i < 4; i++) { g.fillRect(0, i * 64, n, 1.5); g.fillRect(i * 64, 0, 1.5, n); } g.fillStyle = 'rgba(150,165,190,.22)'; for (let i = 0; i < n; i += 13) g.fillRect(i, 0, 1, n); g.fillStyle = '#c9d0da'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(i * 64, j * 64); g.rotate(0.785); g.fillRect(-4, -4, 8, 8); g.restore(); } }), roughness: 0.22, metalness: 0.2 });
  F.cushionLight = std('pad', { color: 0xe4e1d8, roughness: 1 });
  F.lilac = std('lilac', { color: 0xa24a9c, roughness: 0.9 }); F.ropeOrange = base.ropeTan;
  F.leaf = std('leaf', { color: 0x3f6a34, roughness: 0.8, ...two }); F.sock = std('sock', { color: 0x8d745c, roughness: 0.95 });
  return (cache = F);
}
