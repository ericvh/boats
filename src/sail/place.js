// Real places: 26 km square of coast, hills and sea bed round any spot on Earth, built in the browser from open data.
//   coastline, names    OpenStreetMap, as vector tiles from OpenFreeMap
//   heights, depths     VersaTiles (Mapterhorn land heights, and sea bed contours from 25 m down)
//   colour of the land  Sentinel-2 cloudless 2016 by EOX
// Between the shore and the 25 m contour the depth is an estimate from the distance to each. Not for navigation.
// What a place is, apart from fetching and drawing it, is in terrain.js, which the Vision Pro app shares.

import * as THREE from 'three';

import { G, CH, SPAN, COAST, BED, Ground, frame, tileUrl, bedUrl, demUrl, photoUrl, coastTile, bedTile, heights } from './terrain.js';
export { PLACES, CREDIT, position } from './terrain.js';

// ------------------------------------------------------------------- fetching

async function get(url, kind, tries = 2) {
  for (let k = 0; ; k++) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try { const r = await fetch(url, { signal: stop.signal }); if (r.status === 404 || r.status === 204) return null; if (!r.ok) throw new Error(`${r.status} from ${new URL(url).host}`); return await r[kind](); } catch (e) { if (k + 1 >= tries) throw e; } finally { clearTimeout(timer); }
  }
}
/** Run jobs a few at a time. */
async function pool(jobs, n = 8) { const todo = jobs.slice(); await Promise.all(Array.from({ length: n }, async () => { while (todo.length) await todo.shift()(); })); }

function canvas(n, opts) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', opts)]; }

/** Fetch everything and build the place. Throws if the coastline cannot be had. */
export async function loadPlace(lat, lon, name, { light = false, progress, high = 1 } = {}) {
  const F = frame(lat, lon, light);
  const [, sea] = canvas(G, { willReadFrequently: true }), bed = BED.map((d) => ({ d, g: canvas(G, { willReadFrequently: true })[1], any: false })), [photo, paint] = canvas(2048), names = [], land = new Float32Array(G * G);
  sea.fillStyle = '#fff'; for (const b of bed) b.g.fillStyle = '#fff';
  const fill = (g, t, rings) => { const P = new Path2D(), x0 = t.u * G, y0 = t.v * G, s = t.s * G; for (const r of rings) { for (let i = 0; i < r.length; i += 2) P[i ? 'lineTo' : 'moveTo'](x0 + r[i] * s, y0 + r[i + 1] * s); P.closePath(); } g.save(); g.beginPath(); g.rect(Math.floor(x0), Math.floor(y0), Math.ceil(x0 + s) - Math.floor(x0), Math.ceil(y0 + s) - Math.floor(y0)); g.clip(); g.fill(P); g.restore(); };
  const tiles = (await get(COAST, 'json')).tiles[0];
  let done = 0; const jobs = [], job = (f, need) => jobs.push(async () => { try { await f(); } catch (e) { if (need) throw e; console.warn('place:', e.message); } progress?.(++done / jobs.length); });

  for (const t of F.coast) job(async () => coastTile(await get(tileUrl(tiles, t), 'arrayBuffer'), t, (t, rings, salt) => { sea.fillStyle = salt ? '#fff' : '#000'; fill(sea, t, rings); }, names), true);      // white: the sea; black: lakes and rivers
  for (const t of F.bed) job(async () => bedTile(await get(bedUrl(t), 'arrayBuffer'), t, (i, t, rings) => { bed[i].any = true; fill(bed[i].g, t, rings); }));
  const [, dem] = canvas(512, { willReadFrequently: true }), picture = async (url) => { const b = await get(url, 'blob'); return b && createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
  for (const t of F.dem) job(async () => { const im = await picture(demUrl(t)); if (!im) return; const n = im.width; dem.canvas.width = dem.canvas.height = n; dem.drawImage(im, 0, 0); heights(land, t, dem.getImageData(0, 0, n, n).data, n); });
  paint.fillStyle = '#5c6a48'; paint.fillRect(0, 0, 2048, 2048);
  for (const t of F.photo) job(async () => { const im = await picture(photoUrl(t)); if (im) paint.drawImage(im, t.u * 2048, t.v * 2048, t.s * 2048 + 0.5, t.s * 2048 + 0.5); });
  await pool(jobs);
  return new Place({ high: Math.max(0.5, await high), lat: F.lat, lon: F.lon, name, k: F.k, X0: F.X0, Y0: F.Y0, sea: sea.getImageData(0, 0, G, G).data, bed: bed.filter((b) => b.any).map((b) => ({ d: b.d, a: b.g.getImageData(0, 0, G, G).data })), land, photo, names: names.sort((a, b) => a.rank - b.rank).slice(0, 60), light });
}

// ------------------------------------------------------------------ the place

export class Place extends Ground {
  /** high: how far the highest tide stands above mean sea level; maps draw the coast at about that line. */
  constructor(data) {
    super(data); const { photo } = data, high = this.high;
    this.group = new THREE.Group(); this.group.name = 'place'; this.chunks = new Map();
    const tex = (this.tex = new THREE.CanvasTexture(photo)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.flipY = false;
    this.mat = new THREE.MeshLambertMaterial({ map: tex, color: 0xffffff });
    this.mat.onBeforeCompile = (s) => {   // the photos are 10 m to the pixel, so close to, some invented roughness
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUp = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAt; varying vec3 vUp;
        float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float lump(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        float away = length(vViewPosition), steep = 1.0 - normalize(vUp).y;
        float n = lump(vAt.xz / 31.0) * 0.5 + lump(vAt.xz / 8.0 + vAt.y * 0.1) * 0.3 * smoothstep(5000.0, 800.0, away) + lump(vAt.xz / 2.1 + vAt.y * 0.4) * 0.3 * smoothstep(1200.0, 150.0, away);
        diffuseColor.rgb *= 0.72 + 0.62 * n;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.21, 0.19, 0.16) * (0.6 + 0.8 * n), smoothstep(0.22, 0.5, steep) * 0.6);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.36, 0.26) * (0.8 + 0.4 * n), smoothstep(${(high + 1.8).toFixed(2)}, ${(high + 0.3).toFixed(2)}, vAt.y) * 0.75);
        diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(${(high - 0.5).toFixed(2)}, ${(high + 0.1).toFixed(2)}, vAt.y));`);
    };
  }

  /** Put the land round the boat: fine near her, coarse far away. Builds a piece or so a frame. */
  update(x, z, all = false) {
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const [step, keep, r] = this.detail(i, j, x, z), key = j * CH + i, now = this.chunks.get(key); if (now && (now.step === step || (now.step < step && r < now.keep))) continue;
      if (now?.mesh) { this.group.remove(now.mesh); now.mesh.geometry.dispose(); }
      const mesh = this._chunk(i * SPAN, j * SPAN, step); if (mesh) this.group.add(mesh); this.chunks.set(key, { step, mesh, keep }); if (!all) return;
    }
  }

  _chunk(i0, j0, step) {
    const c = this.chunk(i0, j0, step); if (!c) return null; const { pos, nor, uv, idx } = c;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, this.mat); mesh.name = 'land'; return mesh;
  }

  /** The chart a plotter shows: a picture of the whole square, north up. */
  get map() {
    if (this._map) return this._map; const [c, g] = canvas(G), im = g.createImageData(G, G); im.data.set(this.pixels());
    g.putImageData(im, 0, 0); return (this._map = c);
  }

  dispose() { for (const c of this.chunks.values()) c.mesh?.geometry.dispose(); this.tex.dispose(); this.mat.dispose(); }
}
