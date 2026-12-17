// Finishes of the HH52-OCF.
//
// PHOTO holds colours measured from the builder's photographs of "Taboo II", a finished forward-helm
// HH52: the median of a patch of each surface, corrected for the light against something white in the
// same frame, then checked against the same surface on screen (the viewer's sky light is cool, so warm
// colours are set a touch warmer than measured). Only the colour values are used; the textures are drawn
// here, and no photograph goes into the model. Colours are an owner's choice on this boat, so another
// HH52 may look quite different.

import * as THREE from 'three';
import { rng, tex, planks } from '../../materials.js';

export const PHOTO = {
  navy: '#17263d',      // hull topsides
  roof: '#263247',      // coachroof, seen in sunlight
  boot: '#6d4a35',      // bottom paint where it shows at the waterline
  teak: '#cdb096', teakSeam: '#4b3c31',                        // cockpit sole and steps: pale planks, dark caulking
  net: '#33393c',       // trampolines
  walnut: '#7b5544', walnutDark: [38, 20, 12], walnutLight: [168, 120, 92],  // joinery veneer
  sole: '#ab7340', soleSeam: '#5f3c20',                        // cabin sole: warm mid-brown planks
  hide: '#decfba',      // saloon upholstery
  hideOut: '#dccab2',   // cockpit upholstery
  panel: '#7c6a57',     // padded panels along the cabin sides
  bed: '#e8dbc8', bedPrint: '#c9b9a3',                         // bedding with a scatter of small triangles
  navyPillow: '#363d4b', tanPillow: '#a8755a', print: '#d9d4ca', // printed pillows
  bluePillow: '#7c8199', // plain pillows in the saloon
  weave: '#857666', pink: '#eacfbb', cream: '#f4ece0',         // cockpit pillows
  table: '#8a4e2a',     // varnished cockpit table
  stone: '#1c1b1f',     // galley tops: black with a pale fleck (the target on screen; see black-stone)
  liner: '#f0e4d3',     // cabin linings and deckheads: warm white
  wet: '#e9e5dc',       // heads
};

// The viewer's tone curve deepens dark colours and its sky light cools them, so the dark, warm ones are
// lifted a little: next to white they then read on screen as they do in the photographs.
const seen = (hex, dark = 0.9) => {
  const c = new THREE.Color(hex), lift = (v, k) => Math.min(1, v * k * (1 + dark * Math.exp(-v / 0.12)));
  return `#${c.setRGB(lift(c.r, 1.03), lift(c.g, 0.98), lift(c.b, 0.9)).getHexString()}`;
};
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/** Walnut: straight grain running along U, with broad darker figure. */
const walnutMap = (P) => tex(512, 1.3, 0.62, (g, n) => {
  const r = rng(5);
  g.fillStyle = P.walnut; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 18; k++) { g.fillStyle = rgba(P.walnutDark, 0.04 + r() * 0.09); g.fillRect(0, r() * n, n, 5 + r() * 24); }
  for (let k = 0; k < 1500; k++) {
    g.fillStyle = r() < 0.6 ? rgba(P.walnutDark, 0.06 + r() * 0.14) : rgba(P.walnutLight, 0.05 + r() * 0.12);
    g.fillRect(r() * n - n * 0.2, r() * n, n * (0.25 + r() * 0.9), 1);
  }
});

/** Cabin sole: wide planks with a lively figure and staggered butts. */
const soleMap = (P) => tex(512, 0.72, 2.2, (g, n) => {
  planks(n, 5, P.sole, P.soleSeam, 1.5, 23, 0.26)(g);
  const r = rng(29), w = n / 5;
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(${r() < 0.6 ? '64,32,10' : '255,214,160'},${0.05 + r() * 0.1})`; g.fillRect(i * w + r() * w, r() * n, 1 + r() * 3, n * (0.06 + r() * 0.35)); }
    g.fillStyle = P.soleSeam; g.fillRect(i * w, n * ((0.13 + i * 0.37) % 1), w, 1.5);
  }
});

const cloth = (base, seed, contrast = 0.06) => tex(128, 0.16, 0.16, (g, n) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) {
    const v = (r() - 0.5) * 2 * contrast;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2);
  }
});

/** Small solid triangles tumbled over a plain ground (bedding). */
const triangles = (base, ink, tile, size, count, seed) => tex(512, tile, tile, (g, n) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n); g.fillStyle = ink;
  for (let k = 0; k < count; k++) {
    const x = r() * n, y = r() * n, a = r() * 6.28, z = size * (0.6 + r() * 0.7);
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      g.beginPath();
      for (const q of [0, 2.2, 3.9]) g.lineTo(x + dx + Math.cos(a + q) * z, y + dy + Math.sin(a + q) * z);
      g.fill();
    }
  }
});

/** Regular rows of little three-pointed stars (printed pillows). */
const stars = (base, ink) => tex(256, 0.22, 0.22, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n); g.fillStyle = ink;
  const m = 4, w = n / m;
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
    const x = (i + (j % 2 ? 0.75 : 0.25)) * w, y = (j + 0.5) * w, up = (i + j) % 2 ? 1 : -1;
    for (const q of [0, 2.094, 4.189]) {
      g.beginPath();
      const a = q + up * 1.571; g.moveTo(x, y);
      g.lineTo(x + Math.cos(a - 0.42) * w * 0.26, y + Math.sin(a - 0.42) * w * 0.26);
      g.lineTo(x + Math.cos(a) * w * 0.4, y + Math.sin(a) * w * 0.4);
      g.lineTo(x + Math.cos(a + 0.42) * w * 0.26, y + Math.sin(a + 0.42) * w * 0.26); g.fill();
    }
  }
});

/** Chunky basket weave (cockpit pillows). */
const basket = (base) => tex(128, 0.09, 0.09, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  const w = n / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) % 2 ? 'rgba(255,240,220,.22)' : 'rgba(20,12,6,.34)';
    if ((i + j) % 2) g.fillRect(i * w + 2, j * w + w * 0.2, w - 4, w * 0.6); else g.fillRect(i * w + w * 0.2, j * w + 2, w * 0.6, w - 4);
  }
});

/** Big soft loops in cream on blush (cockpit pillows). */
const loops = (base, ink) => tex(256, 0.5, 0.36, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n); g.strokeStyle = ink; g.lineWidth = 24;
  for (const [x, y, rx, ry] of [[70, 90, 90, 46], [210, 200, 96, 52], [10, 240, 70, 50], [250, 40, 60, 60]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.5, 0, 6.29); g.stroke(); }
});

export function finishes(M) {
  const P = { ...PHOTO };
  for (const k of ['walnut', 'panel', 'navyPillow', 'table', 'bluePillow', 'tanPillow', 'net']) P[k] = seen(P[k]);
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name, shadowSide: THREE.DoubleSide });
  const both = { side: THREE.DoubleSide };
  const wal = walnutMap(P);
  const flat = (m) => { m.userData.noShadow = m.userData.noReceive = true; return m; };
  const F = {
    ...M,
    // exterior
    navy: std('hull-navy', { color: P.navy, roughness: 0.22, envMapIntensity: 0.8, ...both }),
    roof: std('coachroof', { color: P.roof, roughness: 0.3 }),
    band: std('gloss-black', { color: 0x0a0c0f, roughness: 0.12 }),          // window band, hatches, screens' surrounds, appliances
    // hull windows: nearly black from outside, clear from inside (the same panes, drawn once for each side)
    hullGlass: flat(std('hull-glass-out', { color: 0x070b0e, roughness: 0.05, transparent: true, opacity: 0.84, depthWrite: false, envMapIntensity: 0.8 })),
    hullGlassIn: flat(std('hull-glass-in', { color: 0x10181c, roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 0.4, side: THREE.BackSide })),
    boot: std('bottom-paint', { color: P.boot, roughness: 0.75 }),
    teak: std('teak-deck', { map: tex(512, 0.44, 1.7, planks(512, 8, P.teak, P.teakSeam, 5, 7, 0.1)), roughness: 0.82 }),
    net: flat(std('trampoline-dark', {
      map: tex(64, 0.06, 0.06, (g, n) => {
        g.clearRect(0, 0, n, n); g.strokeStyle = P.net; g.lineWidth = 15;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(n, n); g.moveTo(n, 0); g.lineTo(0, n); g.stroke();
      }), alphaTest: 0.4, ...both, roughness: 0.9,
    })),
    spar: std('spar', { color: 0x3a3e43, roughness: 0.45, metalness: 0.55 }),
    sailbag: std('sail-bag', { color: 0x9a9ea2, roughness: 0.9, ...both }),
    black: std('satin-black', { color: 0x16181a, roughness: 0.5, ...both }),
    hideOut: std('cockpit-hide', { map: cloth(P.hideOut, 6, 0.03), roughness: 0.8 }),
    weave: std('pillow-weave', { map: basket(P.weave), roughness: 1 }),
    loops: std('pillow-loops', { map: loops(P.pink, P.cream), roughness: 1 }),
    table: std('varnish', { roughness: 0.16, map: tex(256, 1.2, 0.5, (g, n) => {
      const r = rng(31);
      g.fillStyle = P.table; g.fillRect(0, 0, n, n);
      for (let k = 0; k < 520; k++) { g.fillStyle = r() < 0.6 ? `rgba(34,12,2,${0.06 + r() * 0.14})` : `rgba(236,160,92,${0.04 + r() * 0.12})`; g.fillRect(r() * n - 40, r() * n, n * (0.2 + r()), 1 + r() * 1.5); }
    }) }),
    // interior
    wal: std('walnut', { map: wal, roughness: 0.42 }),
    wal2: std('walnut-2s', { map: wal, roughness: 0.42, ...both }),
    liner: std('cream-liner', { color: P.liner, roughness: 0.95 }),
    liner2: std('cream-liner-2s', { color: P.liner, roughness: 0.95, ...both }),
    wet: std('head-moulding', { color: P.wet, roughness: 0.35 }),
    counter: std('white-lacquer', { color: 0xf3f0ea, roughness: 0.25 }),
    daylight: std('hatch-daylight', { color: 0xdfeaf2, emissive: 0xcfe2f2, emissiveIntensity: 0.9, roughness: 0.4 }),
    screen: std('screen', { color: 0x10202c, emissive: 0x16384c, emissiveIntensity: 0.9, roughness: 0.1 }),
    sole: std('cabin-sole', { map: soleMap(P), roughness: 0.5 }),
    hide: std('saloon-hide', { map: cloth(P.hide, 3, 0.025), roughness: 0.7 }),
    stone: std('black-stone', { roughness: 0.42, envMapIntensity: 0.3, map: tex(256, 0.3, 0.3, (g, n) => {
      const r = rng(41);
      g.fillStyle = '#30251c'; g.fillRect(0, 0, n, n);              // warmer than P.stone, which the sky light turns navy
      for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(215,215,225,${0.1 + r() * 0.5})`; const z = 0.6 + r() * 1.3; g.fillRect(r() * n, r() * n, z, z); }
    }) }),
    panel: std('padded-panel', { map: cloth(P.panel, 4, 0.03), roughness: 0.75, ...both }),
    bedding: std('bedding', { map: triangles(P.bed, P.bedPrint, 0.62, 30, 74, 13), roughness: 1 }),
    pNavy: std('pillow-navy', { map: stars(P.navyPillow, P.print), roughness: 1 }),
    pTan: std('pillow-tan', { map: stars(P.tanPillow, P.print), roughness: 1 }),
    pBlue: std('pillow-blue', { map: cloth(P.bluePillow, 8, 0.06), roughness: 1 }),
    inox: std('brushed-steel', { color: 0xb3a79b, roughness: 0.36, metalness: 0.7 }),
    looking: std('looking-glass', { color: 0xb9c3c8, roughness: 0.3, metalness: 0.4, envMapIntensity: 0.35 }),
  };
  // one material where two names would look the same: every extra one is another draw call
  return Object.assign(F, {
    navy2: F.navy, black2: F.black, darkGlass: F.band, appliance: F.band, ceramic: F.counter, linen: F.bedding, wood: F.sole, rope: F.sail, walGloss: F.table, wet2: F.liner2,
  });
}
