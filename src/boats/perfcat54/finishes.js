// Finishes: the builder's "Blue Wave" Yachting scheme. Colours were measured from the material
// board in the September 2025 brochure and from the builder's photos of this layout; the
// patterns (grain, weave, veins) are generated here. No photos are used as textures.
// UVs are in metres (see kit.js): U runs fore and aft on the boat's sides and athwartships
// elsewhere, so wood grain is horizontal on upright panels, as on the real furniture.

import * as THREE from 'three';
import { atlas } from './atlas.js';

function rng(seed) {
  let a = seed;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

/** Smooth noise that repeats across the tile: nx by ny cells, u and v from 0 to 1. */
function noise(seed, nx, ny) {
  const r = rng(seed * 7919 + 13), g = new Float32Array(nx * ny);
  for (let i = 0; i < 8; i++) r();
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (u, v) => {
    u -= Math.floor(u); v -= Math.floor(v);
    const x = u * nx, y = v * ny, i = x | 0, j = y | 0;
    let a = x - i, b = y - j; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b);
    const i0 = i % nx, i1 = (i + 1) % nx, j0 = (j % ny) * nx, j1 = ((j + 1) % ny) * nx;
    return (g[j0 + i0] * (1 - a) + g[j0 + i1] * a) * (1 - b) + (g[j1 + i0] * (1 - a) + g[j1 + i1] * a) * b;
  };
}

/** Texture of w by h pixels covering tileU by tileV metres; px(u, v, rgb) fills one pixel. */
function paint(w, h, tileU, tileV, px, after) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, rgb = [0, 0, 0];
  for (let y = 0, o = 0; y < h; y++) {
    for (let x = 0; x < w; x++, o += 4) {
      px(x / w, y / h, rgb);
      d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  if (after) after(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / tileU, 1 / tileV);
  t.anisotropy = 8;
  return t;
}
/** The same texture with its U direction turned to run fore and aft on level surfaces. */
const turned = (t) => { const c = t.clone(); c.rotation = Math.PI / 2; return c; };

/** Colour ramp through [dark, mid, light] for f in 0..1. */
const ramp = (dark, mid, light) => (f, out) => {
  f = Math.min(1, Math.max(0, f));
  const a = f < 0.5 ? dark : mid, b = f < 0.5 ? mid : light, k = f < 0.5 ? f * 2 : f * 2 - 1;
  for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * k;
};

// ---- wood

function walnut() {
  const tone = noise(1, 3, 6), wa = noise(2, 2, 5), wb = noise(3, 7, 16), streak = noise(4, 5, 70);
  const fibre = noise(5, 24, 420), pore = noise(6, 90, 460), col = ramp([96, 64, 46], [146, 103, 77], [186, 141, 111]);
  return paint(1024, 1024, 1.9, 0.95, (u, v, out) => {
    const w = v + 0.1 * wa(u, v) + 0.018 * wb(u, v);
    const ring = 0.5 + 0.5 * Math.sin(2 * Math.PI * 19 * w), line = ring * ring * ring;
    const p = pore(u, v);
    col(0.5 + 0.5 * (tone(u, v) - 0.5) + 0.26 * (streak(u, w) - 0.5) + 0.34 * (fibre(u, v) - 0.5) - 0.13 * (line - 0.3) - (p > 0.74 ? 0.7 * (p - 0.74) : 0), out);
  });
}

/** Pale grey-oak planks, 18 cm wide, with faint joints. */
function planks() {
  const n = 5, r = rng(77), rows = Array.from({ length: n }, () => ({ du: r(), dv: r(), k: (r() - 0.5) * 0.16, end: r() }));
  const wa = noise(11, 3, 6), tone = noise(12, 3, 9), streak = noise(13, 5, 64), fibre = noise(14, 26, 380);
  const col = ramp([150, 127, 107], [194, 167, 142], [222, 200, 177]);
  return paint(1024, 1024, 2.4, 0.9, (u, v, out) => {
    const q = v * n, i = Math.min(n - 1, q | 0), f = q - i, { du, dv, k, end } = rows[i], x = u + du, y = v + dv;
    const w = y + 0.12 * wa(x, y), ring = 0.5 + 0.5 * Math.sin(2 * Math.PI * 14 * w);
    col(0.52 + k + 0.26 * (tone(x, y) - 0.5) + 0.22 * (streak(x, w) - 0.5) + 0.26 * (fibre(x, y) - 0.5) - 0.1 * (ring ** 4 - 0.25), out);
    const joint = Math.min(f, 1 - f) * 0.18, butt = Math.abs(((u - end + 1.5) % 1) - 0.5) * 2.4;
    if (joint < 0.0011 || butt < 0.0012) for (let c = 0; c < 3; c++) out[c] *= 0.68;
  });
}

// ---- cloth and linings

/** Saloon upholstery: chunky staggered loops, 10 by 6 mm. */
function basket() {
  const nx = 12, ny = 20, yarn = noise(21, 60, 100), soft = noise(22, 3, 3), col = ramp([156, 139, 118], [216, 200, 179], [246, 234, 216]);
  return paint(512, 512, 0.12, 0.12, (u, v, out) => {
    const y = v * ny, j = y | 0, x = u * nx + (j % 2 ? 0.5 : 0), fx = x - Math.floor(x) - 0.5, fy = y - j - 0.42;
    const d = (fx / 0.5) ** 2 + (fy / 0.46) ** 2;
    const h = d < 1 ? 0.5 + 0.5 * Math.sqrt(1 - d) : 0.22 + 0.14 * Math.sin(fx * 44);
    col(h + 0.24 * (yarn(u, v) - 0.5) + 0.06 * (soft(u, v) - 0.5), out);
  });
}

/** Plain woven cloth with slubs: each thread a little lighter or darker than its neighbours. */
function cloth(seed, rgb, tile, depth) {
  const n = 512, r = rng(seed * 31 + 5), warp = Float32Array.from({ length: n / 2 }, () => r() - 0.5), weft = Float32Array.from({ length: n / 2 }, () => r() - 0.5);
  const a = noise(seed, 14, 200), b = noise(seed + 1, 200, 14), soft = noise(seed + 2, 3, 3);
  return paint(n, n, tile, tile, (u, v, out) => {
    const i = (u * n / 2) | 0, j = (v * n / 2) | 0, over = (i + j) % 2;
    const f = 1 + depth * ((over ? 0.5 : -0.5) * 0.7 + (over ? warp[i] : weft[j]) + 1.1 * (a(u, v) - 0.5) + 1.1 * (b(u, v) - 0.5)) + 0.03 * (soft(u, v) - 0.5);
    for (let c = 0; c < 3; c++) out[c] = rgb[c] * f;
  });
}

/** Plain cloth stitched in squares of `cell` metres, each square a little puffed (the throws in the cabin photos). */
function quilt(seed, rgb, tile, depth, cell) {
  const base = cloth(seed, rgb, tile, depth), src = base.image, n = src.width, g = src.getContext('2d'), im = g.getImageData(0, 0, n, n), d = im.data, k = tile / cell;
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const a = (x / n) * k % 1, b = (y / n) * k % 1, e = Math.min(a, 1 - a, b, 1 - b), f = e < 0.012 ? 0.7 : 0.86 + 0.14 * Math.min(1, e / 0.22) ** 0.6;
    d[o] *= f; d[o + 1] *= f; d[o + 2] *= f;
  }
  g.putImageData(im, 0, 0); base.needsUpdate = true;
  return base;
}

/**
 * Mirror: a soft impression of a white cabin, ceiling above and furniture below, with diagonal sheen.
 * It hangs only in the hulls, so v is height above the hull sole (the tile is 3.2 m high).
 */
function sheen() {
  const blur = noise(81, 3, 8), H = 3.2, mixc = (a, b, f) => a.map((c, i) => c + (b[i] - c) * f);
  const ceil = [228, 226, 220], wall = [214, 214, 212], win = [150, 166, 178], wood = [158, 134, 114], trim = [96, 98, 102];
  return paint(256, 512, 1.6, H, (u, v, out) => {
    const y = (1 - v) * H, s = (a, b) => Math.min(1, Math.max(0, (y - a) / (b - a)));
    let c = mixc(wood, wall, s(0.82, 1.0));
    c = mixc(c, win, (s(1.42, 1.5) - s(1.72, 1.8)) * (0.35 + 0.4 * blur(u, v)));
    c = mixc(c, trim, s(1.86, 1.9) - s(1.94, 1.98)); c = mixc(c, ceil, s(1.96, 2.02));
    const streak = ((u * 1.6 + y * 0.55) / 0.85) % 1, hi = streak < 0.1 ? 15 * Math.sin(streak / 0.1 * Math.PI) : 0;
    for (let i = 0; i < 3; i++) out[i] = Math.min(255, 0.72 * c[i] + 0.28 * 206 + hi);
  });
}

/** Upper lining: fine horizontal ribs. */
function ribs(rgb) {
  const soft = noise(41, 4, 4), yarn = noise(42, 24, 160);
  return paint(512, 512, 0.4, 0.4, (u, v, out) => {
    const f = 1 + 0.035 * Math.sin(2 * Math.PI * 64 * v) + 0.04 * (yarn(u, v) - 0.5) + 0.012 * (soft(u, v) - 0.5);
    for (let c = 0; c < 3; c++) out[c] = rgb[c] * f;
  });
}

// ---- stone and deck

/** White quartz with sparse grey crackle veins. */
function quartz() {
  const cloud = noise(51, 5, 5), speck = noise(52, 200, 200);
  return paint(1024, 1024, 1.3, 1.3, (u, v, out) => {
    const f = 1 + 0.035 * (cloud(u, v) - 0.5) + 0.03 * (speck(u, v) - 0.5);
    out[0] = 240 * f; out[1] = 235 * f; out[2] = 227 * f;
  }, (g, w, h) => {
    const r = rng(512);
    g.lineCap = 'round';
    for (let k = 0; k < 46; k++) {
      let x = r() * w, y = r() * h, a = (r() - 0.5) * 0.9;
      const n = 5 + ((r() * 16) | 0);
      for (let i = 0; i < n; i++) {
        a += (r() - 0.5) * 1.5;
        const l = 4 + r() * 12, p = x + Math.cos(a) * l, q = y + Math.sin(a) * l;
        g.strokeStyle = `rgba(112,104,98,${0.12 + r() * 0.36})`; g.lineWidth = 0.6 + r() * 1.5;
        for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(p + dx, q + dy); g.stroke(); }
        x = p; y = q;
      }
    }
  });
}

/** Moulded non-skid: small raised studs. */
function studs(rgb) {
  const soft = noise(61, 4, 4), n = 32;
  return paint(512, 512, 0.32, 0.32, (u, v, out) => {
    const x = u * n, y = v * n, j = y | 0, fx = (x + (j % 2 ? 0.5 : 0)) % 1 - 0.5, fy = y - j - 0.5, d = Math.hypot(fx, fy);
    const f = (d < 0.3 ? 1.05 : d < 0.42 ? 0.9 : 0.98) + 0.05 * (soft(u, v) - 0.5);
    for (let c = 0; c < 3; c++) out[c] = rgb[c] * f;
  });
}

/** Flexible solar film: dark matt cells, 16 cm square, with fine dashed lines between them. */
function film() {
  const soft = noise(71, 6, 6);
  return paint(512, 512, 0.64, 0.64, (u, v, out) => {
    const f = 1 + 0.16 * (soft(u, v) - 0.5), x = (u * 4) % 1, y = (v * 4) % 1, edge = Math.min(x, 1 - x, y, 1 - y) < 0.012;
    const dash = Math.min(Math.abs(x - 0.33), Math.abs(x - 0.67)) < 0.006 && ((v * 64) % 1) < 0.55;
    const c = edge ? [60, 64, 72] : dash ? [96, 102, 112] : [34, 37, 45];
    for (let k = 0; k < 3; k++) out[k] = c[k] * f;
  });
}

export function finishes() {
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `perf54-${name}`, shadowSide: THREE.DoubleSide });
  const both = { side: THREE.DoubleSide };
  const pane = (name, opacity) => {
    const m = std(name, { color: 0x070b0e, roughness: 0.04, transparent: true, opacity, depthWrite: false });
    m.userData.noShadow = m.userData.noReceive = true;
    return m;
  };
  const wood = { map: walnut(), roughness: 0.6 }, upper = { map: ribs([238, 227, 212]), roughness: 0.95 };
  const cream = basket(), denim = cloth(31, [72, 124, 143], 0.42, 0.09), lower = cloth(34, [221, 205, 190], 0.5, 0.018);
  const deck = studs([196, 196, 191]);
  const net = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 }); // blended, so it does not sparkle at a distance
  {
    const c = document.createElement('canvas'), n = 64;
    c.width = c.height = n;
    const g = c.getContext('2d');
    g.clearRect(0, 0, n, n); g.fillStyle = '#3a3c3e'; g.fillRect(0, 0, n, 22); g.fillRect(0, 0, 22, n);
    const t = net.map = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / 0.04, 1 / 0.04); t.anisotropy = 8;
    net.name = 'perf54-trampoline'; net.userData.noShadow = true;
  }
  /**
   * Light bounced around inside the boat. The viewer lights every surface straight from the open
   * sky, which leaves cabins cold and their ceilings dark; this adds back a little warm light in
   * the surface's own colour.
   */
  const indoors = (mats, k) => {
    for (const [key, m] of Object.entries(mats)) {
      const f = k * (key === 'ceiling' ? 2.4 : key === 'cabin' ? 0.45 : 1);
      if (key === 'ceiling') m.emissive.setRGB(f, f, 1.04 * f); else m.emissive.setRGB(1.12 * f, f, 0.9 * f);
      if (m.map) m.emissiveMap = m.map; else m.emissive.multiply(m.color);
    }
    return mats;
  };
  const inside = indoors({
    // furniture
    walnut: std('walnut', { ...wood, ...both }),
    joint: std('joint', { color: 0x8d8a86, roughness: 0.6 }),                  // satin metal strips; not metallic here, or they mirror blue sky
    walnutF: std('walnut-fore-aft', { ...wood, map: turned(wood.map) }),       // table and desk tops
    petrol: std('petrol', { color: 0x335d6a, roughness: 0.5 }),
    quartz: std('quartz', { map: quartz(), roughness: 0.3 }),
    floor: std('sole', { map: turned(planks()), roughness: 0.6 }),
    // linings and cloth
    ceiling: std('ceiling', upper), lining: std('lining', { ...upper, ...both }),
    cabin: std('cabin-lining', { map: lower, roughness: 1, ...both }),
    cream: std('upholstery', { map: cream, bumpMap: cream, bumpScale: 1.4, roughness: 1 }),
    denim: std('cockpit-upholstery', { map: denim, bumpMap: denim, bumpScale: 0.6, roughness: 0.95 }),
    sheet: std('sheet', { map: cloth(44, [242, 234, 226], 0.6, 0.02), roughness: 1 }),
    throw: std('throw', { map: quilt(47, [176, 158, 144], 0.5, 0.13, 0.125), roughness: 1 }),
    rust: std('rust', { map: cloth(50, [170, 58, 46], 0.5, 0.1), roughness: 1 }),
    // wet rooms
    gloss: std('gloss', { color: 0xf0e9e0, roughness: 0.16 }),
    // A true mirror can only reflect the sky here, which reads as a hole in the wall: paint a soft
    // impression of the room instead, bright as in the bathroom photo, and keep only a little sheen.
    mirror: std('mirror', { map: sheen(), roughness: 0.3, metalness: 0.1 }),
    // small coloured and printed things: one texture for all of them, see atlas.js
    print: std('print', { map: atlas(), roughness: 0.62 }),
  }, 0.2);
  return {
    ...inside,
    // frames
    trim: std('trim', { color: 0x1f2022, roughness: 0.5 }), trim2: std('trim-2s', { color: 0x1f2022, roughness: 0.5, ...both }),
    // Hull windows: dark from outside, only lightly tinted from inside.
    paneOut: pane('window-out', 0.72), paneIn: pane('window-in', 0.2),
    // on deck
    deck: std('deck', { map: deck, bumpMap: deck, bumpScale: 1, roughness: 0.9 }),
    canvas: std('sail-cover', { map: cloth(57, [139, 133, 125], 0.6, 0.1), roughness: 0.95 }),
    net,
    film: std('solar-film', { map: film(), roughness: 0.5 }),
  };
}
