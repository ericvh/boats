// Finishes particular to the Monohull 25 (the rest come from src/materials.js).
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
  counter: '#b3935c',     // galley counter: golden woodgrain laminate, 106895, 113942 and 92013 (97344 is browner); by eye
  liner: '#dfcca9',       // cabin sides and deckhead: cream, 91064, two patches
  mould: '#e6decf',       // bare moulded sole and seat fronts: mean of 91064 and 106895
  strip: '#6a4b44',       // dark teak strips in the sole: 106895
  rust: '#8e5133', plaidDark: '#3a2a22', plaidLight: '#cdbb9a', tan: '#a58a68',   // woven stripe: 106895 V-berth and quarter berth (by eye)
  deckTan: '#e3d9c6',     // non-skid panels: 106895, 105854; nearly white on others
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
    m.name = `mono25-${name}`; m.shadowSide = THREE.DoubleSide;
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
  // the liner and deckhead are moulded with a leather-like grain (91064, 106895)
  const grain = tex(256, 0.22, 0.22, (g, n) => {
    const r = rng(33);
    g.fillStyle = PHOTO.liner; g.fillRect(0, 0, n, n);
    for (let k = 0; k < 2600; k++) {
      const x = r() * n, y = r() * n, a = r() * 6.3, l = 2 + r() * 6, d = r() < 0.5;
      g.strokeStyle = d ? 'rgba(110,88,52,.07)' : 'rgba(255,248,228,.10)'; g.lineWidth = 0.8 + r();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); g.lineTo(x + l * 1.7 * Math.cos(a + 0.6), y + l * 1.7 * Math.sin(a + 0.6)); g.stroke();
    }
  });
  C.liner = std('liner', { map: grain, roughness: 0.62 });
  C.liner2 = std('liner-2s', { map: grain, roughness: 0.62, ...two });
  // the sole is moulded with fine grooves running fore and aft, like planking (106895, 113185)
  C.sole = std('sole', {
    map: tex(512, 0.36, 1.2, (g, n) => {
      const r = rng(27);
      g.fillStyle = '#e9e3d6'; g.fillRect(0, 0, n, n);
      for (let k = 0; k < 420; k++) { g.fillStyle = r() < 0.6 ? `rgba(120,108,88,${0.05 + r() * 0.13})` : 'rgba(255,255,255,.22)'; g.fillRect(r() * n, r() * n * 1.3 - n * 0.3, 1 + r() * 1.4, n * (0.1 + r() * 0.5)); }
      for (let x = 0; x < n; x += 64) { g.fillStyle = 'rgba(96,84,64,.30)'; g.fillRect(x, 0, 1.6, n); }
    }), roughness: 0.55,
  });
  // moulded non-skid: a fine diamond pattern (the hatch lid in 106895)
  C.skid = std('nonskid', {
    map: tex(128, 0.05, 0.05, (g, n) => {
      g.fillStyle = PHOTO.deckTan; g.fillRect(0, 0, n, n);
      g.strokeStyle = 'rgba(120,104,76,.30)'; g.lineWidth = 3.5;
      for (let k = -4; k <= 8; k++) for (const d of [-1, 1]) { g.beginPath(); g.moveTo((k * n) / 4, 0); g.lineTo((k * n) / 4 + d * n, n); g.stroke(); }
    }), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  C.mould = std('moulding', {
    map: tex(128, 0.12, 0.12, (g, n) => {
      const r = rng(21);
      g.fillStyle = PHOTO.mould; g.fillRect(0, 0, n, n);
      for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,75,55,.05)' : 'rgba(255,255,255,.09)'; g.fillRect(r() * n, r() * n, 3, 3); }
    }), roughness: 0.6,
  });

  // --- cloth
  // Woven stripe running across the seats, with pale threads the other way (106895). 0.36 m repeat, estimated.
  C.plaid = std('plaid', {
    map: tex(512, 0.36, 0.36, (g, n) => {
      const r = rng(9), { rust, plaidDark: dk, plaidLight: lt, tan } = PHOTO;
      g.fillStyle = tan; g.fillRect(0, 0, n, n);
      // [position, width, colour, strength]
      const bars = [[0.0, 0.07, lt, 0.85], [0.07, 0.018, dk, 0.85], [0.1, 0.13, rust, 0.9], [0.235, 0.014, dk, 0.8], [0.26, 0.05, lt, 0.8], [0.325, 0.012, dk, 0.7], [0.35, 0.012, dk, 0.7],
        [0.375, 0.1, tan, 0.9], [0.48, 0.06, dk, 0.72], [0.55, 0.035, lt, 0.8], [0.6, 0.11, rust, 0.85], [0.715, 0.016, dk, 0.8], [0.74, 0.07, tan, 0.9], [0.82, 0.02, dk, 0.75], [0.85, 0.06, lt, 0.85], [0.92, 0.07, '#7a5a42', 0.8]];
      for (const [p, w, c, a] of bars) { g.fillStyle = rgba(c, a); g.fillRect(0, p * n, n, w * n); }
      for (const p of [0.12, 0.15, 0.18, 0.58, 0.61, 0.64, 0.9]) { g.fillStyle = rgba(lt, 0.3); g.fillRect(p * n, 0, 5, n); }
      for (let y = 0; y < n; y += 4) { g.fillStyle = 'rgba(20,12,6,.13)'; g.fillRect(0, y, n, 1.4); }
      for (let k = 0; k < 14000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(30,18,10,.16)' : 'rgba(255,244,222,.15)'; g.fillRect(r() * n, r() * n, 5, 2); }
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

  // --- one sheet of small printed and moulded parts, so they all draw in one call
  Object.assign(C, fittings(std));

  // --- outside
  C.navy = std('sheer-stripe', { color: PHOTO.sheer, roughness: 0.4 });
  C.boot = std('boot-stripe', { color: PHOTO.boot, roughness: 0.45 });
  C.cover = std('sail-cover', { color: PHOTO.cover, roughness: 0.95 });
  // tinted acrylic looks nearly black from outside and clear from the cabin: this layer faces outwards only
  C.tint = std('window-tint', { color: 0x0a0d10, roughness: 0.04, transparent: true, opacity: 0.72, depthWrite: false, envMapIntensity: 0.8 });
  C.tint.userData.noShadow = true; C.tint.userData.noReceive = true;
  return C;
}

/** Fittings sheet: 1024 px square. cells[name] = [u0, v0, u1, v1] with v upwards. Lettering is suggested, not copied. */
function fittings(std) {
  const N = 1024, cells = {}, jobs = [];
  const cell = (name, x, y, w, h, draw) => { cells[name] = [(x + 1) / N, 1 - (y + h - 1) / N, (x + w - 1) / N, 1 - (y + 1) / N]; jobs.push([x, y, w, h, draw]); };
  const words = (g, x, y, w, h, c) => { g.fillStyle = c; for (let a = x; a < x + w; a += h * 2.1) g.fillRect(a, y, Math.min(h * 1.6, x + w - a), h); };
  // breaker panel: black with gold lines, seven circuits (97344)
  cell('breakers', 0, 0, 160, 256, (g) => {
    g.fillStyle = '#1b1917'; g.fillRect(0, 0, 160, 256); g.strokeStyle = '#c9a75c'; g.lineWidth = 2.5; g.strokeRect(9, 9, 142, 238);
    words(g, 48, 22, 64, 11, '#d9bb72');
    for (let i = 0; i < 7; i++) { const y = 46 + i * 28; g.lineWidth = 1.5; g.strokeRect(18, y, 70, 20); words(g, 25, y + 7, 52, 6, '#c9a75c'); }
  });
  // battery switch: grey dial in an orange ring (97344, 113942)
  cell('battery', 160, 0, 192, 192, (g) => {
    const p = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(96, 96, r, 0, 6.3); g.fill(); };
    p(96, '#d9441c'); p(88, '#e8562a'); p(64, '#c4c6c4');
    g.strokeStyle = '#333'; g.lineWidth = 2; for (const a of [-2.5, -1.95, -1.2, -0.65]) { g.beginPath(); g.moveTo(96 + 38 * Math.cos(a), 96 + 38 * Math.sin(a)); g.lineTo(96 + 63 * Math.cos(a), 96 + 63 * Math.sin(a)); g.stroke(); }
    for (const a of [-2.8, -2.2, -1.57, -0.9, -0.3]) { g.fillStyle = '#222'; g.fillRect(96 + 50 * Math.cos(a) - 7, 96 + 50 * Math.sin(a) - 5, 14, 9); }
    for (const a of [0.8, 2.4, -0.8, -2.4]) { g.fillStyle = '#8f2c12'; g.beginPath(); g.arc(96 + 80 * Math.cos(a), 96 + 80 * Math.sin(a), 5, 0, 6.3); g.fill(); }
  });
  // compass card (90407)
  cell('compass', 544, 0, 192, 192, (g) => {
    g.fillStyle = '#0d1512'; g.fillRect(0, 0, 192, 192); g.strokeStyle = '#8fd3a5'; g.fillStyle = '#a9e3bb';
    for (let k = 0; k < 72; k++) { const a = (k / 72) * 6.2832, i = k % 6 ? 74 : 66; g.lineWidth = k % 6 ? 1.5 : 3; g.beginPath(); g.moveTo(96 + i * Math.cos(a), 96 + i * Math.sin(a)); g.lineTo(96 + 82 * Math.cos(a), 96 + 82 * Math.sin(a)); g.stroke(); }
    g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['N', 0], ['E', 1], ['S', 2], ['W', 3]].forEach(([c, k]) => { g.save(); g.translate(96, 96); g.rotate((k * Math.PI) / 2); g.fillText(c, 0, -50); g.restore(); });
    g.fillStyle = '#e8e2c8'; g.fillRect(94, 20, 4, 70);
  });
  // brass clock and barometer (93667)
  cell('clock', 736, 0, 160, 160, (g) => {
    g.fillStyle = '#b9934a'; g.fillRect(0, 0, 160, 160); g.fillStyle = '#f2ead6'; g.beginPath(); g.arc(80, 80, 62, 0, 6.3); g.fill();
    g.fillStyle = '#2a241c'; for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.save(); g.translate(80 + 50 * Math.cos(a), 80 + 50 * Math.sin(a)); g.rotate(a); g.fillRect(-6, -2.5, 12, 5); g.restore(); }
    g.lineWidth = 5; g.strokeStyle = '#2a241c'; g.beginPath(); g.moveTo(80, 80); g.lineTo(58, 56); g.moveTo(80, 80); g.lineTo(98, 40); g.stroke();
  });
  cell('baro', 896, 0, 128, 128, (g) => {
    g.fillStyle = '#b9934a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f2ead6'; g.beginPath(); g.arc(64, 64, 50, 0, 6.3); g.fill(); g.strokeStyle = '#2a241c'; g.lineWidth = 2; g.beginPath(); g.arc(64, 64, 40, 2.4, 7.0); g.stroke();
    for (let k = 0; k <= 16; k++) { const a = 2.4 + k * 0.2875; g.beginPath(); g.moveTo(64 + 34 * Math.cos(a), 64 + 34 * Math.sin(a)); g.lineTo(64 + 40 * Math.cos(a), 64 + 40 * Math.sin(a)); g.stroke(); }
    words(g, 50, 84, 28, 5, '#2a241c'); g.lineWidth = 3; g.beginPath(); g.moveTo(58, 78); g.lineTo(78, 30); g.stroke(); g.strokeStyle = '#b9934a'; g.beginPath(); g.moveTo(64, 64); g.lineTo(50, 34); g.stroke();
  });
  // two-part louvred grille let into the seat fronts (113948)
  cell('grille', 0, 256, 256, 112, (g) => {
    g.fillStyle = '#cfcabb'; g.fillRect(0, 0, 256, 112);
    for (const x of [20, 136]) { g.fillStyle = '#4c4a44'; g.fillRect(x, 16, 100, 80); for (let k = 0; k < 8; k++) { g.fillStyle = '#e4dfd0'; g.fillRect(x, 19 + k * 10, 100, 5); } }
    g.fillStyle = '#77736a'; for (const x of [10, 246]) for (const y of [12, 100]) { g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill(); }
  });
  // stove front (94826, 106895)
  cell('stove', 256, 256, 512, 112, (g) => {
    g.fillStyle = '#17181c'; g.fillRect(0, 0, 512, 112); g.strokeStyle = '#a9abac'; g.lineWidth = 2; g.strokeRect(10, 12, 240, 88); g.strokeRect(262, 12, 240, 88);
    words(g, 24, 78, 58, 7, '#c9cbcc'); words(g, 120, 24, 26, 6, '#c9cbcc'); words(g, 366, 24, 26, 6, '#c9cbcc');
  });
  // 110 V outlet (113942)
  cell('outlet', 768, 256, 80, 128, (g) => {
    g.fillStyle = '#ded8c8'; g.fillRect(0, 0, 80, 128); g.fillStyle = '#efeade'; g.fillRect(14, 12, 52, 104); g.fillStyle = '#2a2824';
    for (const y of [28, 84]) { g.fillRect(28, y, 4, 13); g.fillRect(46, y, 4, 13); g.beginPath(); g.arc(39, y + 20, 4, 0, 6.3); g.fill(); } g.fillStyle = '#b0452e'; g.fillRect(30, 58, 8, 10); g.fillStyle = '#333'; g.fillRect(42, 58, 8, 10);
  });
  // ribbed tread pad (106895)
  cell('tread', 848, 256, 176, 128, (g) => { g.fillStyle = '#7d7b74'; g.fillRect(0, 0, 176, 128); for (let y = 5; y < 128; y += 9) { g.fillStyle = '#57554f'; g.fillRect(0, y, 176, 4); } });
  // bilge pump socket in the footwell (105854): blue-grey plate, dark slot
  cell('pump', 0, 384, 128, 160, (g) => {
    g.fillStyle = '#7d8b99'; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#5f6b77'; g.lineWidth = 6; g.strokeRect(8, 8, 112, 144);
    g.fillStyle = '#15181a'; g.beginPath(); g.roundRect(44, 38, 40, 84, 18); g.fill(); g.fillStyle = '#c9cdd0'; for (const x of [22, 106]) for (const y of [24, 136]) { g.beginPath(); g.arc(x, y, 7, 0, 6.3); g.fill(); }
  });
  // instruction label
  cell('label', 128, 384, 160, 64, (g) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 160, 64); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(5, 5, 150, 54); for (const y of [16, 28, 40]) words(g, 14, y, 130, 5, '#444'); });
  // perforated genoa track, half a metre of it (93667, 113185)
  cell('track', 0, 960, 1024, 24, (g) => { g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, 1024, 24); g.fillStyle = '#3a3d40'; g.fillRect(0, 0, 1024, 4); for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? '#c8cbcd' : '#050505'; g.beginPath(); g.arc(51 + k * 102.4, 13, 5.5, 0, 6.3); g.fill(); } });
  // plain swatches for small coloured things: 64 px each
  ['#b3261e', '#1f7a4a', '#e7e3d8', '#23262b', '#c9a24a', '#d8632b', '#7c8a4c', '#31507c', '#8f9498', '#d9d4c6', '#6e342c', '#46523f', '#33415a', '#b59c72', '#73553a', '#4f4a45'].forEach((c, k) => cell(`c${k}`, k * 64, 880, 64, 64, (g) => { g.fillStyle = c; g.fillRect(0, 0, 64, 64); }));
  const map = tex(N, 1, 1, (g) => { g.fillStyle = '#777'; g.fillRect(0, 0, N, N); for (const [x, y, w, h, draw] of jobs) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g); g.restore(); } });
  return { sheet: std('fittings-sheet', { map, roughness: 0.5 }), cells };
}
