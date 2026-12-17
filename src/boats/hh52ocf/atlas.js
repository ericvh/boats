// Two small texture atlases, so that dozens of little colours, dials and cloth prints cost two draw calls.
//
// A cell is [x, y, w, h] in 64-pixel units on a 1024-pixel sheet. A plain colour fills one cell and is used
// like a material (K.rod(..., M.ink.red)); a picture goes on a panel with decal() or on a pillow.
// Everything is drawn here from what the photographs show; there are no logos and no brand artwork.

import { rng, tex } from '../../materials.js';

const N = 1024, U = 64;
const PLAIN = {
  hard: {
    red: '#c3202a', green: '#159a52', orange: '#e2622b', grey: '#85898c', seam: '#8f8a80', dark: '#33373b', lemon: '#e8c22c', leaf: '#4f7a3d',
    white: '#f1efe9', petal: '#f0b98a', stem: '#6f8f63', rose: '#b98a84', rubber: '#232628', smoke: '#34343f', bronze: '#8d6b4c', amber: '#a05a22',
  },
  soft: {
    bag: '#17181a', mesh: '#24272a', white: '#e9e7df', towel: '#f2efe8', blue2: '#3c7590', lime: '#6c9a4d', plum: '#5f5468', orange: '#bd6a3e',
    grey: '#8d9092', cord: '#141517', stitch: '#b9aa94', stitch2: '#5d5043', red: '#a12a2a', tan: '#b59a72', net: '#24282b', sand: '#cdbda4',
  },
};
/** Pictures: [x, y, w, h] in cells, below the two rows kept for plain colours. */
const PICS = {
  hard: {
    oven: [0, 2, 4, 3], hob: [4, 2, 3, 3], hatch: [7, 2, 4, 4], breakers: [11, 2, 4, 2], keypad: [11, 4, 3, 2], pilot: [14, 4, 2, 1], usb: [15, 2, 1, 1], latch: [15, 3, 1, 1],
    socket: [0, 5, 2, 1], grille: [2, 5, 2, 1], vhf: [4, 5, 1, 2], mast: [5, 5, 2, 4], pod: [7, 6, 3, 2], compass: [10, 6, 2, 2], ring: [14, 5, 1, 1], flush: [15, 5, 1, 1],
    tray: [12, 6, 2, 2], drain: [14, 6, 1, 1], label: [15, 6, 1, 1], louvre: [0, 6, 4, 2], meter: [12, 8, 2, 1], lid: [0, 8, 4, 2], cap: [14, 7, 1, 1], exit: [15, 7, 1, 1],
  },
  soft: { navyStars: [0, 2, 4, 4], tanStars: [4, 2, 4, 4], blue: [8, 2, 4, 4], weave: [12, 2, 4, 4], loops: [0, 6, 6, 4], wire: [8, 6, 4, 4] },
};

/** Cells as stand-ins for materials: { of: the real material, uv: [u0, v0, u1, v1], solid }. */
export function picture(kind, of, plainOnly = false) {
  const out = {}, put = (name, x, y, w, h, solid) => { const e = solid ? 0.5 : 2 / U; out[name] = { of, solid, uv: [(x + e) * U / N, 1 - (y + h - e) * U / N, (x + w - e) * U / N, 1 - (y + e) * U / N] }; };
  if (plainOnly || kind === 'soft') Object.keys(PLAIN[kind]).forEach((k, i) => put(k, i % 16, 0, 1, 1, true));
  if (!plainOnly) for (const [k, c] of Object.entries(PICS[kind])) put(k, ...c, false);
  return out;
}

export const draw = (kind, P) => tex(N, 1, 1, (g) => {
  g.fillStyle = '#202326'; g.fillRect(0, 0, N, N);
  Object.values(PLAIN[kind]).forEach((c, i) => { g.fillStyle = c; g.fillRect((i % 16) * U, 0, U, U); });
  for (const [k, [x, y, w, h]] of Object.entries(PICS[kind])) {
    g.save(); g.beginPath(); g.rect(x * U, y * U, w * U, h * U); g.clip(); g.translate(x * U, y * U);
    (kind === 'hard' ? DIALS : PRINTS)[k](g, w * U, h * U, P); g.restore();
  }
});

const fill = (g, c, x, y, w, h, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); };
const ringed = (g, c, x, y, r, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.stroke(); };
const text = (g, c, s, x, y, px, al = 'center') => { g.fillStyle = c; g.font = `600 ${px}px sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };

const DIALS = {
  oven(g, w, h) {                                   // black glass, clock in the middle of the steel strip, window below
    fill(g, '#121416', 0, 0, w, h); fill(g, '#9a958e', 0, 0, w, h * 0.2); fill(g, '#15181a', w * 0.36, h * 0.03, w * 0.28, h * 0.14, 4);
    text(g, '#bfe3ff', '12:40', w / 2, h * 0.1, 18); for (const x of [0.12, 0.22, 0.78, 0.88]) { disc(g, '#4a4c4e', w * x, h * 0.1, 10); disc(g, '#b9b4ac', w * x, h * 0.1, 7); }
    fill(g, '#1d2022', w * 0.08, h * 0.36, w * 0.84, h * 0.54, 8); fill(g, '#2a2420', w * 0.11, h * 0.4, w * 0.78, h * 0.46, 5);
    g.fillStyle = 'rgba(190,180,165,.35)'; for (const y of [0.54, 0.7]) g.fillRect(w * 0.12, h * y, w * 0.76, 2);
  },
  hob(g, w, h) {
    fill(g, '#0d0f11', 0, 0, w, h); g.globalAlpha = 0.75;
    for (const [x, y, r] of [[0.28, 0.27, 30], [0.72, 0.27, 24], [0.28, 0.68, 24], [0.72, 0.68, 32]]) { ringed(g, '#8d9297', x * w, y * h, r, 1.6); ringed(g, '#565b5f', x * w, y * h, r * 0.55, 1.2); }
    for (let i = 0; i < 7; i++) disc(g, '#8d9297', w * (0.2 + i * 0.1), h * 0.94, 2.4); g.globalAlpha = 1;
  },
  hatch(g, w, h) {                                  // smoked pane with its black border and two inside handles showing through
    fill(g, '#0c0d10', 0, 0, w, h); const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#2c2b36'); q.addColorStop(0.6, '#22222b'); q.addColorStop(1, '#34343f');
    fill(g, q, w * 0.09, h * 0.09, w * 0.82, h * 0.82, 16); for (const x of [0.28, 0.72]) { fill(g, '#131318', w * x - 8, h * 0.62, 16, 48, 6); disc(g, '#131318', w * x, h * 0.84, 13); }
  },
  breakers(g, w, h) {
    fill(g, '#17191b', 0, 0, w, h); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = 8 + i * 84, y = 8 + j * 40; fill(g, '#26292c', x, y, 76, 32, 3); for (let k = 0; k < 4; k++) { fill(g, '#0c0d0e', x + 5 + k * 18, y + 6, 12, 20, 2); fill(g, k % 3 ? '#d8d5cc' : '#c3202a', x + 8 + k * 18, y + (k + i) % 2 * 8 + 9, 6, 7, 1); } }
  },
  keypad(g, w, h) {                                 // two blocks of eight round keys
    fill(g, '#101213', 0, 0, w, h); for (const x0 of [6, w / 2 + 4]) { g.strokeStyle = '#3b3f43'; g.lineWidth = 2; g.strokeRect(x0, 6, w / 2 - 12, h - 12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const x = x0 + 16 + i * 26, y = 22 + j * 28; disc(g, '#8f9498', x, y, 10); disc(g, '#1b1d1f', x, y, 7.5); disc(g, '#c9dcec', x, y, 2.6); } }
  },
  pilot(g, w, h) { fill(g, '#0c0d0e', 0, 0, w, h); fill(g, '#191c1e', 4, 4, w - 8, h - 8, 8); fill(g, '#2d4a58', 12, 10, w * 0.46, h - 28, 3); text(g, '#e8f2f6', '050', 12 + w * 0.23, 26, 22); for (let i = 0; i < 4; i++) fill(g, '#6f7478', w * 0.58 + (i % 2) * 24, 12 + (i >> 1) * 22, 18, 14, 4); },
  usb(g, w, h) { fill(g, '#1b1d1f', 0, 0, w, h, 8); ringed(g, '#5a5e61', w / 2, h / 2, 22, 3); fill(g, '#070808', 20, 24, 24, 7); fill(g, '#070808', 20, 35, 24, 7); },
  latch(g, w, h) { fill(g, '#111315', 0, 0, w, h); fill(g, '#2a2d30', 6, 14, w - 12, h - 24, 4); fill(g, '#c9c5bd', 12, 18, w - 24, 14, 3); },
  socket(g, w, h) { fill(g, '#26282a', 0, 0, w, h, 6); for (const x of [8, w / 2 + 4]) { fill(g, '#131517', x, 8, w / 2 - 12, h - 16, 5); for (const d of [14, 32]) fill(g, '#555a5e', x + d, 20, 5, 12); disc(g, '#555a5e', x + 26, 44, 4); } },
  grille(g, w, h) { fill(g, '#15171a', 0, 0, w, h, 4); for (let i = 0; i < 5; i++) fill(g, '#3d4246', 6, 6 + i * 11, w - 12, 5, 2); },
  vhf(g, w, h) { fill(g, '#17191b', 0, 0, w, h, 6); fill(g, '#e08a3c', 8, 12, w - 16, 34, 3); text(g, '#241200', '16', w / 2, 30, 26); for (let i = 0; i < 9; i++) fill(g, '#74797d', 10 + (i % 3) * 16, 58 + Math.floor(i / 3) * 18, 12, 11, 3); },
  mast(g, w, h) {                                   // big-figure display on the mast: speed, wind angle, heading
    fill(g, '#0a0b0c', 0, 0, w, h); g.strokeStyle = '#34383b'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    [['4.1', '#59d07a'], ['48°', '#5aa6ff'], ['192', '#ff5c50']].forEach(([s, c], i) => text(g, c, s, w / 2, 48 + i * 78, 56));
  },
  pod(g, w, h) {                                    // button plate of the tiller seats: lit rings round a small joystick
    fill(g, '#141618', 0, 0, w, h); for (const [x, y] of [[0.14, 0.3], [0.27, 0.3], [0.2, 0.68], [0.33, 0.68], [0.68, 0.3], [0.82, 0.3], [0.75, 0.68], [0.89, 0.68]]) { disc(g, '#b8b0ff', x * w, y * h, 12); disc(g, '#23252a', x * w, y * h, 9); ringed(g, '#e8e6ff', x * w, y * h, 5, 1.6); }
    disc(g, '#08090a', w * 0.5, h * 0.5, 25); disc(g, '#2a2d30', w * 0.5, h * 0.5, 17);
  },
  compass(g, w, h) {
    disc(g, '#111315', w / 2, h / 2, w / 2 - 1); disc(g, '#1c262c', w / 2, h / 2, w * 0.4); for (let a = 0; a < 36; a++) { const c = Math.cos(a * 0.1745), s = Math.sin(a * 0.1745), q = a % 3 ? 0.34 : 0.3; g.strokeStyle = '#eef1f2'; g.lineWidth = a % 3 ? 1 : 2; g.beginPath(); g.moveTo(w / 2 + c * w * q, h / 2 + s * w * q); g.lineTo(w / 2 + c * w * 0.385, h / 2 + s * w * 0.385); g.stroke(); }
    ['N', 'E', 'S', 'W'].forEach((k, i) => text(g, i ? '#eef1f2' : '#ff6a5a', k, w / 2 + Math.sin(i * 1.571) * w * 0.22, h / 2 - Math.cos(i * 1.571) * w * 0.22, 20));
  },
  ring(g, w, h, P) { fill(g, P.sole, 0, 0, w, h); fill(g, '#aeb2b4', 6, 6, w - 12, h - 12, 8); fill(g, '#4b4e50', 14, 16, w - 28, h - 32, 10); fill(g, '#c9cccd', 18, 20, w - 36, 10, 4); },
  flush(g, w, h) { fill(g, '#e9e7e1', 0, 0, w, h, 6); disc(g, '#c6c9ca', 21, 32, 11); disc(g, '#c6c9ca', 45, 32, 7); disc(g, '#7fb8d8', 21, 32, 4); },
  tray(g, w, h) { fill(g, '#dedbd3', 0, 0, w, h); g.fillStyle = '#b5b2aa'; for (let i = 0; i < 7; i++) g.fillRect(8, 8 + i * 17, w - 16, 5); },
  drain(g, w, h) { disc(g, '#24272a', w / 2, h / 2, 31); for (let i = 0; i < 8; i++) { const a = i * 0.785; disc(g, '#c8ab8c', w / 2 + Math.cos(a) * 19, h / 2 + Math.sin(a) * 19, 4); } },
  label(g, w, h) { fill(g, '#e2622b', 0, 0, w, h); fill(g, '#f4efe4', 5, 5, w - 10, h - 10); fill(g, '#c3202a', 12, 12, w - 24, 22); for (let i = 0; i < 3; i++) fill(g, '#55504a', 12, 40 + i * 6, w - 24, 2); },
  louvre(g, w, h, P) { fill(g, P.walnut, 0, 0, w, h); for (let i = 0; i < 9; i++) { fill(g, '#120b07', 6, 5 + i * 13.6, w - 12, 6); fill(g, 'rgba(255,220,180,.16)', 6, 11 + i * 13.6, w - 12, 2); } },
  meter(g, w, h) { fill(g, '#1a1d1f', 0, 0, w, h, 4); fill(g, '#9fc3ae', 8, 8, w * 0.5, h - 16, 2); text(g, '#16241c', '13.4', 8 + w * 0.25, h / 2, 24); for (let i = 0; i < 4; i++) disc(g, '#7a7f83', w * 0.68 + (i % 2) * 24, 18 + (i >> 1) * 26, 8); },
  lid(g, w, h) {                                    // brushed steel hood of the cockpit grill, lit along its crown
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#55585a'); q.addColorStop(0.4, '#c9ccce'); q.addColorStop(1, '#6b6e70'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  },
  cap(g, w, h) { disc(g, '#1a1c1e', w / 2, h / 2, 32); disc(g, '#c9ccce', w / 2, h / 2, 19); for (let i = 0; i < 8; i++) disc(g, '#101112', w / 2 + Math.cos(i * 0.785) * 8, h / 2 + Math.sin(i * 0.785) * 8, 4.6); },
  exit(g, w, h) { fill(g, '#1f8a56', 0, 0, w, h); fill(g, '#eef5f0', 10, 24, 20, 16); g.beginPath(); g.moveTo(34, 18); g.lineTo(54, 32); g.lineTo(34, 46); g.fill(); },
};

/** Regular rows of little three-pointed stars. */
const stars = (base, ink) => (g, n) => {
  g.fillStyle = base; g.fillRect(0, 0, n, n); g.fillStyle = ink;
  const m = 8, w = n / m;
  for (let i = -1; i <= m; i++) for (let j = 0; j < m; j++) {
    const x = (i + (j % 2 ? 0.75 : 0.25)) * w, y = (j + 0.5) * w, up = (i + j) % 2 ? 1 : -1;
    for (const q of [0, 2.094, 4.189]) {
      const a = q + up * 1.571, p = (d, r) => [x + Math.cos(a + d) * w * r, y + Math.sin(a + d) * w * r];
      g.beginPath(); g.moveTo(x, y); g.lineTo(...p(-0.42, 0.26)); g.lineTo(...p(0, 0.4)); g.lineTo(...p(0.42, 0.26)); g.fill();
    }
  }
};
const PRINTS = {
  navyStars: (g, w, h, P) => stars(P.navyPillow, P.print)(g, w),
  tanStars: (g, w, h, P) => stars(P.tanPillow, P.print)(g, w),
  blue(g, w, h, P) { g.fillStyle = P.bluePillow; g.fillRect(0, 0, w, h); const r = rng(8); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = (r() - 0.5) * 0.16; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x, y, 2, 2); } },
  weave(g, w, h, P) {                               // basket weave, about 15 mm to the strand
    g.fillStyle = P.weave; g.fillRect(0, 0, w, h); const m = 28, z = w / m;
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,240,220,.13)' : 'rgba(20,12,6,.2)'; if ((i + j) % 2) g.fillRect(i * z + 0.5, j * z + z * 0.2, z - 1, z * 0.6); else g.fillRect(i * z + z * 0.2, j * z + 0.5, z * 0.6, z - 1); }
  },
  loops(g, w, h, P) {                               // big soft loops in cream on blush
    g.fillStyle = P.pink; g.fillRect(0, 0, w, h); g.strokeStyle = P.cream; g.lineWidth = 26;
    for (const [x, y, rx, ry] of [[0.2, 0.35, 0.22, 0.2], [0.75, 0.75, 0.26, 0.22], [0.05, 0.95, 0.18, 0.2], [0.9, 0.12, 0.17, 0.24], [0.48, 0.1, 0.12, 0.1]]) { g.beginPath(); g.ellipse(x * w, y * h, rx * w, ry * h, 0.5, 0, 6.29); g.stroke(); }
  },
  wire(g, w, h) { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4b5054'; g.lineWidth = 3; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } },
};
