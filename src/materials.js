// Shared materials. Textures are drawn procedurally so the app has no image
// assets to download and nothing borrowed from the builder's own renders.
// UVs are in metres (see kit.js), so texture.repeat is "tiles per metre".

import * as THREE from 'three';

function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tex(size, tileU, tileV, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / tileU, 1 / tileV);
  t.anisotropy = 8;
  return t;
}

// Scale an sRGB hex colour's brightness. (Done on the sRGB values directly: going through
// THREE.Color would convert to linear light and darken every plank texture.)
const shade = (hex, f) => {
  const v = parseInt(hex.slice(1), 16);
  const ch = (k) => Math.max(0, Math.min(255, Math.round(((v >> k) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

/** Planked surface: planks run along V, seams across U. */
function planks(size, n, base, seam, seamPx, seed, vary = 0.1) {
  return (g) => {
    const r = rng(seed), w = size / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade(base, 1 - vary / 2 + r() * vary);
      g.fillRect(i * w, 0, w + 1, size);
      for (let k = 0; k < 26; k++) { // grain streaks
        g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,235,200'},${0.03 + r() * 0.05})`;
        g.fillRect(i * w + r() * w, r() * size, 1 + r() * 2, size * (0.2 + r() * 0.6));
      }
      if (seamPx) { g.fillStyle = seam; g.fillRect(i * w - seamPx / 2, 0, seamPx, size); }
    }
    if (seamPx) { g.fillStyle = seam; g.fillRect(size - seamPx / 2, 0, seamPx, size); }
  };
}

/** Veneer: soft grain running along U. */
function veneer(size, base, seed) {
  return (g) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, size, size);
    for (let k = 0; k < 420; k++) {
      g.fillStyle = `rgba(${r() < 0.55 ? '70,45,20' : '255,240,215'},${0.02 + r() * 0.05})`;
      g.fillRect(r() * size, r() * size, size * (0.25 + r() * 0.75), 1 + r() * 1.6);
    }
  };
}

export function makeMaterials() {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name });
  const M = {};

  // --- exterior
  M.gel = std('gelcoat', { color: 0xf3f2ee, roughness: 0.32 });
  M.gel2 = std('gelcoat-2s', { color: 0xf3f2ee, roughness: 0.4, side: THREE.DoubleSide });
  M.nonskid = std('nonskid', { color: 0xe7e6e1, roughness: 0.92 });
  M.antifoul = std('antifoul', { color: 0x14171a, roughness: 0.8 });
  M.teak = std('teak', {
    map: tex(512, 0.48, 1.6, planks(512, 8, '#a6733c', '#4b4136', 4, 7, 0.1)), roughness: 0.78,
  });
  M.glass = std('glass', {
    color: 0x0c1418, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.27,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.55,
  });
  M.glass.userData.noShadow = true; M.glass.userData.noReceive = true;
  M.hullGlass = std('hull-glass', {
    color: 0x070b0e, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.62,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.7,
  });
  M.hullGlass.userData.noShadow = true; M.hullGlass.userData.noReceive = true;
  M.darkGlass = std('hatch', { color: 0x15191d, roughness: 0.08, metalness: 0.3, envMapIntensity: 1.4 });
  M.steel = std('stainless', { color: 0xd4d8db, roughness: 0.2, metalness: 1 });
  M.alu = std('aluminium', { color: 0xb4b8bc, roughness: 0.42, metalness: 0.8 });
  M.black = std('black', { color: 0x16181a, roughness: 0.6 });
  M.solar = std('solar', {
    map: tex(256, 0.33, 0.33, (g, n) => {
      g.fillStyle = '#0d1424'; g.fillRect(0, 0, n, n);
      g.strokeStyle = '#27324a'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, n - 3, n - 3);
      g.strokeStyle = 'rgba(160,175,200,.22)'; g.lineWidth = 1;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo((i * n) / 4, 0); g.lineTo((i * n) / 4, n); g.stroke(); }
    }), roughness: 0.18, metalness: 0.3,
  });
  M.cushionOut = std('cushion-ext', { color: 0x63615f, roughness: 0.95 });
  M.canvas = std('sail-cover', { color: 0x8b9095, roughness: 0.9 });
  M.sail = std('sail', { color: 0xf2f1ec, roughness: 0.85 });
  M.rope = std('rope', { color: 0xe6e2d6, roughness: 0.9 });
  M.net = std('trampoline', {
    map: tex(64, 0.05, 0.05, (g, n) => {
      g.clearRect(0, 0, n, n);
      g.fillStyle = '#e8e8e4';
      g.fillRect(0, 0, n, 14); g.fillRect(0, 0, 14, n);
    }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9,
  });
  M.net.userData.noShadow = true;

  // --- interior
  M.oak = std('oak', { map: tex(512, 1.4, 1.4, veneer(512, '#cdae84', 11)), roughness: 0.55 });
  M.oak2 = std('oak-2s', { map: M.oak.map, roughness: 0.55, side: THREE.DoubleSide });
  M.sole = std('sole', {
    map: tex(512, 0.72, 2.2, planks(512, 6, '#130e0b', '#2f2823', 2, 23, 0.12)), roughness: 0.5,
  });
  M.liner = std('liner', { color: 0xf1efe9, roughness: 0.95 });
  M.liner2 = std('liner-2s', { color: 0xf1efe9, roughness: 0.95, side: THREE.DoubleSide });
  M.counter = std('counter', { color: 0xf4f3ef, roughness: 0.35 });
  M.fabric = std('upholstery', { color: 0xd6d2ca, roughness: 1 });
  M.fabricDark = std('upholstery-dark', { color: 0x97948f, roughness: 1 });
  M.linen = std('linen', { color: 0xf3f1eb, roughness: 1 });
  M.throw = std('throw', { color: 0xdad3c5, roughness: 1 });
  M.wet = std('wetroom', { color: 0xe4e6e6, roughness: 0.35 });
  M.ceramic = std('ceramic', { color: 0xfafafa, roughness: 0.12 });
  M.appliance = std('appliance', { color: 0x1a1c1e, roughness: 0.15, metalness: 0.4 });
  M.mirror = std('mirror', { color: 0xdfe6ea, roughness: 0.03, metalness: 1 });
  M.lamp = std('lamp', { color: 0xfff4dc, emissive: 0xffe9bf, emissiveIntensity: 2.2, roughness: 0.6 });
  M.lamp.userData.noShadow = true;
  M.showerGlass = std('shower-glass', {
    color: 0xcfe2e6, roughness: 0.05, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false,
  });
  M.showerGlass.userData.noShadow = true; M.showerGlass.userData.noReceive = true;
  // Every surface blocks the sun, whichever way it faces (many panels are single-sided).
  for (const m of Object.values(M)) m.shadowSide = THREE.DoubleSide;
  return M;
}

// Texture helpers, for boats that define finishes of their own.
export { rng, tex, shade, planks, veneer };
