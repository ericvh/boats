// One atlas material for every small or plain-coloured part.
//
// A "paint" names a cell of the atlas: a plain swatch (colour, roughness, metalness, glow) or a drawn
// picture (dial, switch panel, louvre). paints(K, atlas) lets the kit take a paint wherever it takes a
// material, so dozens of colours and pictures cost a single draw call.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const N = 1024, SW = 16, COLS = N / SW;     // atlas size, swatch size, swatches per row (along the top edge)

/** swatches: { name: [hex, roughness, metalness, glow] }; pictures: { name: [x, y, w, h, roughness, draw(g, w, h), glow] }. */
export function makeAtlas(swatches, pictures) {
  const sheet = (fill) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, N, N); return g; };
  const G = sheet('#808080'), R = sheet('rgb(0,160,0)'), E = sheet('#000'), paint = {};
  const rough = (r, m = 0) => `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`;
  Object.entries(swatches).forEach(([name, [hex, r, m, glow]], i) => {
    const x = (i % COLS) * SW, y = Math.floor(i / COLS) * SW;
    G.fillStyle = hex; G.fillRect(x, y, SW, SW);
    R.fillStyle = rough(r, m); R.fillRect(x, y, SW, SW);
    if (glow) { E.globalAlpha = glow; E.fillStyle = hex; E.fillRect(x, y, SW, SW); E.globalAlpha = 1; }
    paint[name] = { name, cell: [(x + SW / 2) / N, 1 - (y + SW / 2) / N] };
  });
  for (const [name, [x, y, w, h, r, draw, glow]] of Object.entries(pictures)) {
    for (const g of glow ? [G, E] : [G]) {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); if (g === E) g.globalAlpha = glow; draw(g, w, h); g.restore();
    }
    R.fillStyle = rough(r); R.fillRect(x, y, w, h);
    paint[name] = { name, rect: [(x + 1) / N, 1 - (y + h - 1) / N, (x + w - 1) / N, 1 - (y + 1) / N] };   // u0, v0, u1, v1
  }
  const tex = (g, srgb) => { const t = new THREE.CanvasTexture(g.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const rm = tex(R);
  const mat = Object.assign(new THREE.MeshStandardMaterial({ map: tex(G, true), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, emissive: 0xffffff, emissiveMap: tex(E, true) }),
    { name: 'cat51-paint', shadowSide: THREE.DoubleSide });
  return { mat, paint };
}

/** Teaches one kit to take paints as materials, to draw pictures, and to round boxes with no more facets than they need. */
export function paints(K, atlas) {
  const add = K.add;
  K.add = function (geom, mat, o) {
    if (!mat || !(mat.cell || mat.rect)) return add.call(K, geom, mat, o);
    const g = add.call(K, geom, atlas, o), uv = g.attributes.uv, [u, v] = mat.cell || mat.rect;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
    return g;
  };
  K.rbox = function (t0, t1, s0, s1, y0, y1, mat, r = 0.05, o = {}) {
    const w = Math.abs(t1 - t0), h = Math.abs(y1 - y0), d = Math.abs(s1 - s0), rr = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
    const g = new RoundedBoxGeometry(w, h, d, o.seg || (rr > 0.032 ? 2 : 1), rr);
    g.translate((t0 + t1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2);
    return K.add(g, mat, o);
  };
  /** A picture from the atlas on a flat plate: centre [t, y, s], world normal (x, y, z), width, height, and which way is up. */
  K.pic = function (paint, [t, y, s], face, w, h, up = [0, 1, 0]) {
    const n = new THREE.Vector3(...face).normalize(), U = new THREE.Vector3(...up);
    U.addScaledVector(n, -U.dot(n)).normalize();
    const Rt = new THREE.Vector3().crossVectors(U, n), c = new THREE.Vector3(t, y, -s), ab = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    const p = ab.map(([a, b]) => c.clone().addScaledVector(Rt, (a - 0.5) * w).addScaledVector(U, (b - 0.5) * h));
    const g = K.add(new THREE.BufferGeometry().setFromPoints(p), paint), [u0, v0, u1, v1] = paint.rect || [...paint.cell, ...paint.cell];
    ab.forEach(([a, b], i) => g.attributes.uv.setXY(i, a ? u1 : u0, b ? v1 : v0));   // the kit writes its own uvs, so these go on afterwards
    return g;
  };
  return K;
}
