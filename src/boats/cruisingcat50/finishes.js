// Finishes of the two related boats.
//
// PHOTO holds colours measured from the builder's photos of the example boat, a 2024 Cruising cat 50: the median of a
// patch of each surface, corrected for the lighting against a white surface in the same frame. Only the
// colour values are used. The textures are drawn here; no photographs go into the model.
// ../cruisingcat54/finishes.js passes its own palette to paint().

import * as THREE from 'three';
import { rng, tex, planks } from '../../materials.js';
import { makeAtlas } from './atlas.js';

export const PHOTO = {
  oak: '#c9b08d', oakDark: [126, 96, 62], oakLight: [240, 226, 200],   // veneer: pale oak, grain lying level
  sole: '#8a7159', soleSeam: '#5c4938', soleVary: 0.24,                // cabin sole and stair treads: brown wood planks
  deck: '#80705f', deckSeam: '#dacfba',                                // synthetic teak with cream caulking
  table: '#63401f',                                                    // cockpit table, stair nosing, seat in the owner's bath
  worktop: '#ecdcb9',                                                  // galley, island and wet bar: cream
  settee: '#c3b6a8',                                                   // warm grey-beige hide
  trim: '#4c4344',                                                     // band above the saloon windows, mast column
  padding: '#504e55',                                                  // padded bands in the cabins
  seat: '#6f7276',                                                     // cockpit cushions and sunbed
  quilt: '#6e6866', pillow: '#84947f',                                 // pillows: sage in the port cabins, settee colour in the owner's
  cushDark: '#5b7b87', cushPale: '#a9bfba', leaf: ['#4fa3ad', '#9fb4b2', '#e4e8e4', '#5d6468'],
  lining: '#d8d0c3',                                                   // padded panels round the windows and on the cabin sides: warm light grey
  cover: '#3f434a',                                                    // sail covers, mainsail, canvas over the helm: dark grey
  antifoul: '#17463b',                                                 // dark green on both Cruising cat 50 boats photographed afloat
};

/**
 * The viewer's tone curve deepens dark colours and its sky light cools them. This lifts and warms a
 * measured colour so that, next to white in the rendered view, it reads as it does in the photo.
 * dark = 0 leaves out the lift, for surfaces that face up to the light.
 */
const seen = (hex, dark = 1.3) => {
  const c = new THREE.Color(hex), lift = (v, k) => Math.min(1, v * k * (1 + dark * Math.exp(-v / 0.12)));
  return `#${c.setRGB(lift(c.r, 1.04), lift(c.g, 0.97), lift(c.b, 0.84)).getHexString()}`;
};

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/** Veneer with fine straight grain along U, which the kit lays level on every upright face. */
const veneer = (P) => tex(512, 1.15, 0.6, (g, n) => {
  const r = rng(5);
  g.fillStyle = P.oak; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 14; k++) { g.fillStyle = rgba(P.oakDark, 0.02 + r() * 0.045); g.fillRect(0, r() * n, n, 6 + r() * 22); }
  for (let k = 0; k < 1500; k++) {
    g.fillStyle = r() < 0.55 ? rgba(P.oakDark, 0.05 + r() * 0.1) : rgba(P.oakLight, 0.05 + r() * 0.12);
    g.fillRect(r() * n - n * 0.2, r() * n, n * (0.25 + r() * 0.9), 1);
  }
});

/** Wood-look sole: wide planks with a figure and staggered butt joints. */
const soleMap = (P) => tex(512, 0.76, 2.2, (g, n) => {
  planks(n, 4, P.sole, P.soleSeam, 2, 23, P.soleVary)(g);
  const r = rng(29), w = n / 4;
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 46; k++) { g.fillStyle = `rgba(${r() < 0.6 ? '30,18,8' : '255,236,208'},${0.04 + r() * 0.08})`; g.fillRect(i * w + r() * w, r() * n, 1 + r() * 3, n * (0.06 + r() * 0.35)); }
    g.fillStyle = P.soleSeam; g.fillRect(i * w, n * ((0.13 + i * 0.37) % 1), w, 1.5);
  }
});

/** Woven cloth or hide: fine speckle. */
const cloth = (base, seed, contrast = 0.07) => tex(128, 0.16, 0.16, (g, n) => {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) {
    const v = (r() - 0.5) * 2 * contrast;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2);
  }
});

/** Quilt stitched in honeycomb cells, each one puffed. */
const quiltMap = (base) => tex(256, 0.3, 0.52, (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  const cell = (cx, cy) => {
    const a = g.createRadialGradient(cx - n * 0.05, cy - n * 0.07, n * 0.02, cx, cy, n * 0.5);
    a.addColorStop(0, 'rgba(255,255,255,.06)'); a.addColorStop(0.6, 'rgba(255,255,255,0)'); a.addColorStop(1, 'rgba(0,0,0,.13)');
    g.beginPath(); for (let k = 0; k < 6; k++) { const q = (k * Math.PI) / 3 + Math.PI / 6; g.lineTo(cx + Math.cos(q) * n * 0.5774, cy + Math.sin(q) * n / 3); } g.closePath();
    g.fillStyle = a; g.fill(); g.strokeStyle = 'rgba(20,18,20,.2)'; g.lineWidth = 2; g.stroke();
  };
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) cell(x * n, y * n);
});

/** Deck with moulded non-skid: a fine raised pattern, only seen from close by. */
const gripMap = () => tex(128, 0.09, 0.09, (g, n) => {
  g.fillStyle = '#e9e8e3'; g.fillRect(0, 0, n, n);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = x * 16 + (y % 2) * 8, b = y * 16; g.fillStyle = '#f3f2ee'; g.beginPath(); g.roundRect(a + 2, b + 2, 11, 11, 4); g.fill(); g.fillStyle = 'rgba(96,94,88,.2)'; g.fillRect(a + 3, b + 13, 9, 1.6); }
});

/** Shower glass: frosted to waist height and in one band above, clear elsewhere (a second example boat). v is the height in metres. */
const frostMap = () => {
  const t = tex(256, 1, 2.4, (g, n) => {
    const row = (a, b, alpha) => { g.fillStyle = `rgba(226,236,237,${alpha})`; g.fillRect(0, n * (1 - (b + 0.3) / 2.4), n, (n * (b - a)) / 2.4); }; // a..b metres above the water
    g.clearRect(0, 0, n, n); row(-0.3, 2.1, 0.1); g.clearRect(0, n * (1 - 1.13 / 2.4), n, (n * 1.13) / 2.4); row(-0.3, 0.83, 0.74);
    g.clearRect(0, n * (1 - 1.42 / 2.4), n, (n * 0.16) / 2.4); row(0.96, 1.12, 0.74);
  });
  t.offset.y = 0.3 / 2.4;
  return t;
};

/** The shared materials with a boat's own veneer, worktop and table swapped in (M), and its other finishes (F). */
export function paint(shared, photo = PHOTO, tag = 'cat50') {
  const P = { ...photo };
  for (const k of ['sole', 'table', 'worktop', 'settee', 'trim', 'padding', 'pillow', 'cushDark', 'cushPale', 'cover', 'antifoul']) P[k] = seen(P[k]);
  for (const k of ['seat', 'quilt']) P[k] = seen(P[k], 0);
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `${tag}-${name}`, shadowSide: THREE.DoubleSide });
  const both = { side: THREE.DoubleSide }, oak = veneer(P), atlas = makeAtlas(P, tag), clear = (m) => { m.userData.noShadow = m.userData.noReceive = true; return m; }, named = (m, name) => Object.assign(m, { name });
  const wood = std('table-wood', { roughness: 0.45, envMapIntensity: 0.5, map: tex(256, 1.2, 0.5, (g, n) => {
    const r = rng(31);
    g.fillStyle = P.table; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 520; k++) { g.fillStyle = r() < 0.6 ? `rgba(22,10,2,${0.06 + r() * 0.16})` : `rgba(214,150,88,${0.04 + r() * 0.12})`; g.fillRect(r() * n - 40, r() * n, n * (0.2 + r()), 1 + r() * 1.5); }
  }) });
  const M = {
    ...shared,
    oak: named(std('oak', { map: oak, roughness: 0.5 }), 'oak'), oak2: named(std('oak', { map: oak, roughness: 0.5, ...both }), 'oak-2s'),
    counter: named(std('worktop', { color: P.worktop, roughness: 0.4, envMapIntensity: 0.5 }), 'counter'), teak: wood,
    nonskid: named(std('nonskid', { map: gripMap(), roughness: 0.9 }), 'nonskid'), antifoul: named(std('antifoul', { color: P.antifoul, roughness: 0.75 }), 'antifoul'),
    showerGlass: clear(named(std('shower-glass', { map: frostMap(), roughness: 0.25, transparent: true, depthWrite: false, ...both }), 'shower-glass')),
  };
  const F = {
    deck: std('deck-teak', { map: tex(512, 0.42, 1.6, planks(512, 8, P.deck, P.deckSeam, 6, 7, 0.09)), roughness: 0.85 }),
    sole: std('sole', { map: soleMap(P), roughness: 0.65, envMapIntensity: 0.6 }),
    charcoal: std('charcoal', { color: P.trim, roughness: 0.9, ...both }),
    padding: std('padding', { map: cloth(P.padding, 4, 0.05), roughness: 0.95, ...both }),
    hide: std('settee', { map: cloth(P.settee, 3, P.setteeGrain ?? 0.03), roughness: 0.85 }),
    seat: std('cockpit-cushion', { map: cloth(P.seat, 6, 0.05), roughness: 0.95 }),
    atlas: atlas.mat, uv: atlas.uv,                                                  // small coloured and printed things; see atlas.js
    lining: std('lining', { map: cloth(P.lining, 12, 0.018), roughness: 0.9, ...both }),
    cover: std('cover', { map: cloth(P.cover, 14, 0.03), roughness: 0.95, ...both }),
    davit: 'grey', boom: 'boom', pillow: 'pillow', hatchRim: M.alu,
    mirror: std('mirror', { color: 0xc9d2d6, roughness: 0.22, metalness: 0.35, envMapIntensity: 0.5 }),
    inox: std('brushed-steel', { color: 0xc2c5c6, roughness: 0.42, metalness: 0.55 }),
    quilt: std('quilt', { map: quiltMap(P.quilt), roughness: 1 }),
  };
  return { M, F };
}
