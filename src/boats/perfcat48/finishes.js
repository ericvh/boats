// Performance cat 48 finishes: the Performance cat 50's materials (../perfcat50/mats.js) with this boat's joinery, canvas and cloths. The joinery follows the
// first boats' striped zebrawood, and the sail bag a later owner's grey canvas; the cloths are chosen here (NOTES.md).
// Every texture is drawn procedurally.

import * as THREE from 'three';
import { rng, tex } from '../../materials.js';
import { finishes as longer, CELLS, CLOTH } from '../perfcat50/mats.js';

export const COLOURS = {
  zebra: '#b08a5c', zebraDark: [66, 40, 22], zebraLight: [226, 194, 146],
  canvas: '#7d8488',        // sail bag, board covers, the jib's sun strip
  boot: '#2c4a5e',          // waterline stripe
  deck: '#8f979b',          // deck cushions
  sofa: '#d6d3cb',          // saloon upholstery
  band: '#a7adaf',          // band round the forward berths
};

/** Zebrawood, upright grain: close dark stripes of uneven width that waver a little. Tiles both ways. */
const zebra = (g, n) => {
  const r = rng(23), line = (x, w, ink, a) => {
    const p = r() * 6.28, k = 1 + Math.floor(r() * 2), sway = 2 + r() * 5;
    g.strokeStyle = `rgba(${ink},${a})`; g.lineWidth = w;
    for (const dx of [-n, 0, n]) { g.beginPath(); for (let y = 0; y <= n; y += n / 32) g.lineTo(x + dx + sway * Math.sin((y / n) * 6.2832 * k + p), y); g.stroke(); }
  };
  g.fillStyle = COLOURS.zebra; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 40; k++) line(r() * n, 8 + r() * 16, COLOURS.zebraLight, 0.06 + r() * 0.1);
  for (let k = 0; k < 95; k++) line(((k + r() * 0.8) / 95) * n, 1.2 + r() * 3.6, COLOURS.zebraDark, 0.18 + r() * 0.34);
  for (let k = 0; k < 160; k++) line(r() * n, 0.8, COLOURS.zebraDark, 0.08 + r() * 0.1);
};

const cloth = (base, seed, contrast) => (g, n) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const v = (r() - 0.5) * 2 * contrast; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2); }
};

/** The patterned cloths, in the same cells of one texture as on the longer boat, in sea blues, white and sand. */
function cloths(g, size) {
  const n = size / CELLS, r = rng(31), W = '#e9e6dd', S = '#cdb995', N = '#24394c', B = '#4d7f97', L = '#a9c3cb', G = '#7f898c';
  const cell = (i, draw) => {
    g.save(); g.translate((i % CELLS) * n, Math.floor(i / CELLS) * n); g.beginPath(); g.rect(0, 0, n, n); g.clip(); draw();
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.06})`; g.fillRect(r() * n, r() * n, 2, 2); }
    g.restore();
  };
  const stripes = (list, across) => { const sum = list.reduce((a, [w]) => a + w, 0); let x = 0; for (const [w, c] of list) { g.fillStyle = c; if (across) g.fillRect(0, (x / sum) * n, n, (w / sum) * n + 1); else g.fillRect((x / sum) * n, 0, (w / sum) * n + 1, n); x += w; } };
  const zigzag = (base, ink, step) => { g.fillStyle = base; g.fillRect(0, 0, n, n); g.strokeStyle = ink; g.lineWidth = 4; for (let y = -step; y < n + step; y += step) { g.beginPath(); for (let k = 0; k <= 16; k++) g.lineTo((k / 16) * n, y + (k % 2 ? step * 0.5 : 0)); g.stroke(); } };
  const checks = (pal, k) => { for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { g.fillStyle = pal[(i * 2 + j * 3 + ((i * j) % 2)) % pal.length]; g.fillRect((i / k) * n, (j / k) * n, n / k + 1, n / k + 1); } };
  cell(CLOTH.rust, () => stripes([[10, N], [2, W], [6, N], [2, W], [10, B], [2, W], [6, B], [2, W], [10, N]]));
  cell(CLOTH.orange, () => { g.fillStyle = B; g.fillRect(0, 0, n, n); });
  cell(CLOTH.blue, () => stripes([[8, W], [3, B], [3, W], [3, B], [12, W], [3, B], [3, W], [3, B], [8, W]]));
  cell(CLOTH.tan, () => stripes(Array.from({ length: 40 }, (_, k) => [1 + (k % 3), [W, L, W, S][k % 4]]), true));
  cell(CLOTH.ikat, () => zigzag(N, L, 30));
  cell(CLOTH.navy, () => zigzag(L, N, 36));
  cell(CLOTH.tanThrow, () => zigzag(S, 'rgba(120,98,66,.4)', 12));
  cell(CLOTH.tartan, () => checks([L, W, G, B, W], 6));
  cell(CLOTH.plaid, () => checks([N, B, W, G, L], 7));
  cell(CLOTH.throwStripe, () => stripes([[8, W], [2, N], [6, W], [4, L], [2, W], [4, L], [6, W], [2, N], [8, W]], true));
  cell(CLOTH.headboard, () => stripes(Array.from({ length: 28 }, (_, k) => [1 + ((k * 7) % 4), ['#c9cac7', '#b3b7b7', '#d4d4d0', '#bfc2c1'][k % 4]])));
  cell(CLOTH.basket, () => { g.fillStyle = S; g.fillRect(0, 0, n, n); for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { g.fillStyle = [N, S, W, S, '#b79f77'][(i + j * 2) % 5]; g.fillRect((i / 12) * n, (j / 8) * n + 2, n / 12, n / 8 - 4); } });
  cell(CLOTH.sand, () => stripes(Array.from({ length: 30 }, (_, k) => [k % 2 ? 1 : 2, [S, W, '#dccfb6', G][k % 4]]), true));
}

let cache = null;
/** This boat's own materials, with (as `shared`) the common set, like ../perfcat50/mats.js. */
export function finishes(M) {
  if (cache) return cache;
  const X = { ...longer(M) }, two = { side: THREE.DoubleSide }, grain = tex(1024, 1.0, 1.4, zebra);
  const own = (name, p) => Object.assign(new THREE.MeshStandardMaterial({ shadowSide: THREE.DoubleSide, ...p }), { name: `perf48-${name}` });
  X.walnut = own('zebrawood', { map: grain, roughness: 0.42 });              // the names are those the shared modules know them by
  X.walnut2 = own('zebrawood-2s', { map: grain, roughness: 0.42, ...two });
  X.pewter = own('deck-cushion', { map: tex(128, 0.14, 0.14, cloth(COLOURS.deck, 6, 0.09)), roughness: 0.95 });
  X.cream = own('saloon-upholstery', { map: tex(128, 0.16, 0.16, cloth(COLOURS.sofa, 7, 0.06)), roughness: 1 });
  X.canvas = own('grey-canvas', { map: tex(128, 0.3, 0.3, cloth(COLOURS.canvas, 8, 0.05)), roughness: 0.9, ...two });
  X.band = own('berth-band', { color: COLOURS.band, roughness: 0.6 });
  X.boot = own('boot-stripe', { color: COLOURS.boot, roughness: 0.5 });
  X.textile = own('textiles', { map: tex(1024, 1, 1, cloths), roughness: 1, ...two });
  X.sunStrip = 'dark';                                                       // the shadow of the wraps in the furled jib
  return (cache = X);
}
