// Real places: 26 km square of coast, hills and sea bed round any spot on Earth, built in the browser from open data.
//   coastline, names    OpenStreetMap, as vector tiles from OpenFreeMap
//   heights, depths     VersaTiles (Mapterhorn land heights, and sea bed contours from 25 m down)
//   colour of the land  Sentinel-2 cloudless 2016 by EOX
// Between the shore and the 25 m contour the depth is an estimate from the distance to each. Not for navigation.

import * as THREE from 'three';

const DEG = Math.PI / 180, EARTH = 6378137, HALF = 13000, G = 1024, CELL = (2 * HALF) / G, CH = 8, SPAN = G / CH;
const COAST = 'https://tiles.openfreemap.org/planet', DATA = 'https://tiles.versatiles.org/tiles', PHOTO = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g';
export const CREDIT = 'Coast © OpenStreetMap contributors, OpenMapTiles, OpenFreeMap. Buildings: OpenStreetMap, Overture Maps. Heights and depths: VersaTiles, © Mapterhorn. Land: Sentinel-2 cloudless by EOX (modified Copernicus data 2016). Weather: Open-Meteo.com. Not for navigation.';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const PLACES = [
  ['Virgin Islands', 18.43, -64.62], ['Newport', 41.47, -71.36], ['Annapolis', 38.95, -76.43], ['San Francisco', 37.83, -122.43], ['Seattle', 47.63, -122.42], ['Lake Travis', 30.405, -97.915], ['The Solent', 50.78, -1.29],
  ['Palma', 39.53, 2.63], ['Hvar', 43.15, 16.42], ['Cape Town', -33.88, 18.4], ['Sydney', -33.85, 151.25], ['Whitsundays', -20.26, 148.92], ['Auckland', -36.83, 174.82],
];

// ------------------------------------------------------------- vector tiles (a small protocol buffer reader)

function* fields(b) {
  let i = 0; const num = () => { let r = 0, m = 1, c; do { c = b[i++]; r += (c & 127) * m; m *= 128; } while (c > 127); return r; };
  while (i < b.length) { const k = num(), t = k & 7; let v; if (t === 0) v = num(); else { const n = t === 2 ? num() : t === 5 ? 4 : 8; v = b.subarray(i, i + n); i += n; } yield [k >> 3, v]; }
}
const ints = (b) => { const out = []; let r = 0, m = 1; for (const c of b) { r += (c & 127) * m; m *= 128; if (c < 128) { out.push(r); r = 0; m = 1; } } return out; };
const text = new TextDecoder();
function value(b) {
  for (const [f, v] of fields(b)) { if (f === 1) return text.decode(v); const d = typeof v === 'number' ? 0 : new DataView(v.buffer, v.byteOffset, v.byteLength); return f === 2 ? d.getFloat32(0, true) : f === 3 ? d.getFloat64(0, true) : f === 6 ? (v % 2 ? -(v + 1) / 2 : v / 2) : f === 4 && v > 2 ** 52 ? v - 2 ** 64 : v; }
  return null;
}
/** Features of the wanted layers: { layer, type, p: properties, rings: [[x, y, x, y...]] } with 0..1 across the tile. */
function features(bytes, wanted) {
  const out = [];
  for (const [f, layer] of fields(bytes)) {
    if (f !== 3) continue; let name = '', ext = 4096; const keys = [], vals = [], raw = [];
    for (const [g, v] of fields(layer)) if (g === 1) name = text.decode(v); else if (g === 2) raw.push(v); else if (g === 3) keys.push(text.decode(v)); else if (g === 4) vals.push(v); else if (g === 5) ext = v;
    if (!wanted.includes(name)) continue;
    for (const r of raw) {
      const p = {}; let type = 0, geo = []; for (const [g, v] of fields(r)) if (g === 2) { const t = ints(v); for (let i = 0; i + 1 < t.length; i += 2) p[keys[t[i]]] = value(vals[t[i + 1]]); } else if (g === 3) type = v; else if (g === 4) geo = ints(v);
      const rings = []; let x = 0, y = 0, i = 0; const z = (n) => (n % 2 ? -(n + 1) / 2 : n / 2);
      while (i < geo.length) { const c = geo[i++], op = c & 7, n = c >> 3; if (op === 7) continue; for (let k = 0; k < n; k++) { x += z(geo[i++]); y += z(geo[i++]); if (op === 1) rings.push([]); rings[rings.length - 1].push(x / ext, y / ext); } }
      out.push({ layer: name, type, p, rings });
    }
  }
  return out;
}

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

/** For every cell, how far (metres) it is to the nearest cell where set(i) is true. */
function away(set) {
  const d = new Float32Array(G * G), far = 1e6, a = CELL, b = CELL * Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = set(i) ? 0 : far;
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const i = y * G + x; let v = d[i]; if (!v) continue; if (x) v = Math.min(v, d[i - 1] + a); if (y) { v = Math.min(v, d[i - G] + a); if (x) v = Math.min(v, d[i - G - 1] + b); if (x < G - 1) v = Math.min(v, d[i - G + 1] + b); } d[i] = v; }
  for (let y = G - 1; y >= 0; y--) for (let x = G - 1; x >= 0; x--) { const i = y * G + x; let v = d[i]; if (!v) continue; if (x < G - 1) v = Math.min(v, d[i + 1] + a); if (y < G - 1) { v = Math.min(v, d[i + G] + a); if (x < G - 1) v = Math.min(v, d[i + G + 1] + b); if (x) v = Math.min(v, d[i + G - 1] + b); } d[i] = v; }
  return d;
}

/** Fetch everything and build the place. Throws if the coastline cannot be had. */
export async function loadPlace(lat, lon, name, { light = false, progress, high = 1 } = {}) {
  lat = clamp(lat, -75, 75); lon = ((lon + 540) % 360) - 180;
  const k = Math.cos(lat * DEG), X0 = lon * DEG * EARTH, Y0 = EARTH * Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2)), H = HALF / k, ring = 2 * Math.PI * EARTH;
  const zoom = (across, most) => Math.min(most, Math.round(Math.log2((ring * across) / (2 * H))));
  // tiles of one zoom level over the square, with where each falls: left, top, size as fractions of the square
  const over = (z) => { const n = 2 ** z, w = ring / n, a = Math.floor((X0 - H + ring / 2) / w), b = Math.floor((X0 + H + ring / 2) / w), c = Math.max(0, Math.floor((ring / 2 - Y0 - H) / w)), d = Math.min(n - 1, Math.floor((ring / 2 - Y0 + H) / w)), out = []; for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) out.push({ z, x: ((x % n) + n) % n, y, u: (x * w - ring / 2 - X0 + H) / (2 * H), v: (y * w - ring / 2 + Y0 + H) / (2 * H), s: w / (2 * H) }); return out; };
  const [, sea] = canvas(G, { willReadFrequently: true }), bed = [25, 50, 100, 200, 500, 1000].map((d) => ({ d, g: canvas(G, { willReadFrequently: true })[1], any: false })), [photo, paint] = canvas(2048), names = [], land = new Float32Array(G * G);
  sea.fillStyle = '#fff'; for (const b of bed) b.g.fillStyle = '#fff';
  const fill = (g, t, rings) => { const P = new Path2D(), x0 = t.u * G, y0 = t.v * G, s = t.s * G; for (const r of rings) { for (let i = 0; i < r.length; i += 2) P[i ? 'lineTo' : 'moveTo'](x0 + r[i] * s, y0 + r[i + 1] * s); P.closePath(); } g.save(); g.beginPath(); g.rect(Math.floor(x0), Math.floor(y0), Math.ceil(x0 + s) - Math.floor(x0), Math.ceil(y0 + s) - Math.floor(y0)); g.clip(); g.fill(P); g.restore(); };
  const tiles = (await get(COAST, 'json')).tiles[0], at = (url, t) => url.replace('{z}', t.z).replace('{x}', t.x).replace('{y}', t.y);
  let done = 0; const jobs = [], job = (f, need) => jobs.push(async () => { try { await f(); } catch (e) { if (need) throw e; console.warn('place:', e.message); } progress?.(++done / jobs.length); });

  for (const t of over(zoom(3, 13))) job(async () => {
    const b = await get(at(tiles, t), 'arrayBuffer'); sea.fillStyle = '#fff'; if (!b || !b.byteLength) return fill(sea, t, [[0, 0, 1, 0, 1, 1, 0, 1]]);
    for (const f of features(new Uint8Array(b), ['water', 'place', 'water_name'])) {
      if (f.layer === 'water') { if (f.type === 3 && f.p.class !== 'swimming_pool' && f.p.brunnel !== 'tunnel' && !f.p.intermittent) { sea.fillStyle = f.p.class === 'ocean' ? '#fff' : '#000'; fill(sea, t, f.rings); } continue; }      // white: the sea; black: lakes and rivers
      const [x, y] = f.rings[0] || [], text = f.p['name:latin'] || f.p.name_en || f.p.name; if (f.type !== 1 || !text || x < 0 || x >= 1 || y < 0 || y >= 1) continue;
      const u = t.u + x * t.s, v = t.v + y * t.s; if (u > 0 && u < 1 && v > 0 && v < 1 && !names.some((q) => q.text === text)) names.push({ text, x: (u * 2 - 1) * HALF, z: (v * 2 - 1) * HALF, water: f.layer === 'water_name', rank: ({ city: 0, town: 2, island: 3, village: 5, suburb: 6, islet: 8 }[f.p.class] ?? (f.layer === 'water_name' ? 4 : 9)) + (f.p.rank || 0) * 0.05 });
    }
  }, true);
  for (const t of over(Math.min(10, zoom(3, 10)))) job(async () => {
    const b = await get(at(`${DATA}/bathymetry-vector/{z}/{x}/{y}`, t), 'arrayBuffer'); if (!b?.byteLength) return;
    for (const f of features(new Uint8Array(b), ['bathymetry'])) { const q = bed.find((c) => c.d === -f.p.mindepth); if (q && f.type === 3) { q.any = true; fill(q.g, t, f.rings); } }
  });
  const [, dem] = canvas(512, { willReadFrequently: true }), picture = async (url) => { const b = await get(url, 'blob'); return b && createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
  for (const t of over(zoom(3, 12))) job(async () => {
    const im = await picture(at(`${DATA}/elevation-raster/{z}/{x}/{y}`, t)); if (!im) return; const n = im.width; dem.canvas.width = dem.canvas.height = n; dem.drawImage(im, 0, 0); const D = dem.getImageData(0, 0, n, n).data, h = (i, j) => { const o = (clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)) * 4; return D[o] * 256 + D[o + 1] + D[o + 2] / 256 - 32768; };
    for (let y = Math.max(0, Math.ceil(t.v * G - 0.5)); y < G && (y + 0.5) / G < t.v + t.s; y++) for (let x = Math.max(0, Math.ceil(t.u * G - 0.5)); x < G && (x + 0.5) / G < t.u + t.s; x++) {
      const a = (((x + 0.5) / G - t.u) / t.s) * n - 0.5, b = (((y + 0.5) / G - t.v) / t.s) * n - 0.5, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j; land[y * G + x] = (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
    }
  });
  paint.fillStyle = '#5c6a48'; paint.fillRect(0, 0, 2048, 2048);
  for (const t of over(zoom(light ? 4 : 6, 14))) job(async () => { const im = await picture(`${PHOTO}/${t.z}/${t.y}/${t.x}.jpg`); if (im) paint.drawImage(im, t.u * 2048, t.v * 2048, t.s * 2048 + 0.5, t.s * 2048 + 0.5); });
  await pool(jobs);
  return new Place({ high: Math.max(0.5, await high), lat, lon, name, k, X0, Y0, sea: sea.getImageData(0, 0, G, G).data, bed: bed.filter((b) => b.any).map((b) => ({ d: b.d, a: b.g.getImageData(0, 0, G, G).data })), land, photo, names: names.sort((a, b) => a.rank - b.rank).slice(0, 60), light });
}

// ------------------------------------------------------------------ the place

/** How high the water nearest the middle lies above sea level: 0 at sea, its own height for a lake. */
function surface(land, wet) {
  const near = []; for (let r = 0; r < G / 2 && near.length < 400; r += 2) for (let k = 0; k < 48; k++) { const a = (k / 48) * 2 * Math.PI, i = Math.round(G / 2 + r * Math.sin(a)) * G + Math.round(G / 2 + r * Math.cos(a)); if (i >= 0 && i < land.length && wet(i)) near.push(land[i]); }
  const m = near.sort((a, b) => a - b)[near.length >> 1] || 0; return Math.abs(m) < 4 ? 0 : m;
}

export class Place {
  /** high: how far the highest tide stands above mean sea level; maps draw the coast at about that line. */
  constructor({ high, lat, lon, name, k, X0, Y0, sea, bed, land, photo, names, light }) {
    Object.assign(this, { lat, lon, name, k, X0, Y0, names, light, high }); this.level = 0; this.half = HALF;
    const wet = (i) => sea[i * 4 + 3] > 127, offshore = (this.off = away((i) => !wet(i))), inland = away(wet), f = (this.field = new Float32Array(G * G));   // + height of the land, - depth of the water
    const to25 = bed[0]?.d === 25 ? away((i) => bed[0].a[i * 4 + 3] > 127) : null, deep = bed.map((b, j) => ({ d: b.d, a: b.a, next: bed[j + 1] ? away((i) => bed[j + 1].a[i * 4 + 3] > 127) : null, back: away((i) => b.a[i * 4 + 3] <= 127), to: bed[j + 1]?.d }));
    const base = (this.surface = surface(land, wet)); this.brine = Uint8Array.from({ length: G * G }, (_, i) => (!base && wet(i) && sea[i * 4] > 127 ? 1 : 0));
    for (let i = 0; i < f.length; i++) {
      const w = sea[i * 4 + 3] / 255, o = offshore[i];
      if (w > 0.03 && w < 0.97) { f[i] = high + 0.1 + (0.5 - w) * 0.8; continue; }
      if (w < 0.5) { f[i] = Math.min(Math.max(land[i] - base, high + 0.6), high + inland[i] * 1.2); continue; }
      let d = Math.min(o * 0.03, 4 + 8 * (1 - Math.exp(-o / 1500)));                                // a gently shelving bottom where nothing better is known
      if (to25 && to25[i] < 1e5) d = Math.max(Math.min(d, 24), 25 * Math.pow(o / (o + to25[i]), 0.8));
      for (const b of deep) if (b.a[i * 4 + 3] > 127) d = b.next && b.next[i] < 1e5 ? b.d + (b.to - b.d) * (b.back[i] / (b.back[i] + b.next[i])) : b.d + Math.min(b.d * 0.5, b.back[i] * 0.01);
      f[i] = high * Math.exp(-o / (40 + 40 * high)) - Math.min(d, 0.6 + o * 0.3);                  // the beach between high and low water
    }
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

  /** Height of the ground (minus: depth of the water) in metres. */
  ground(x, z) {
    const a = clamp((x + HALF) / CELL - 0.5, 0, G - 1.001), b = clamp((z + HALF) / CELL - 0.5, 0, G - 1.001), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, F = this.field, o = j * G + i;
    return (F[o] * (1 - f) + F[o + 1] * f) * (1 - g) + (F[o + G] * (1 - f) + F[o + G + 1] * f) * g;
  }
  offshore(x, z) { return this.off[clamp(Math.floor((z + HALF) / CELL), 0, G - 1) * G + clamp(Math.floor((x + HALF) / CELL), 0, G - 1)]; }
  /** Is this the sea, and not a lake or a river? */
  salt(x, z) { return this.brine[clamp(Math.floor((z + HALF) / CELL), 0, G - 1) * G + clamp(Math.floor((x + HALF) / CELL), 0, G - 1)] > 0; }
  toLatLon(x, z) { return [(2 * Math.atan(Math.exp((this.Y0 - z / this.k) / EARTH)) - Math.PI / 2) / DEG, (this.X0 + x / this.k) / EARTH / DEG]; }
  /** Where a latitude and longitude lie on this chart: [x, z], metres east and south of its middle. */
  toXZ(lat, lon) { return [(lon * DEG * EARTH - this.X0) * this.k, (this.Y0 - Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2)) * EARTH) * this.k]; }
  inside(x, z, margin = 0) { return Math.max(Math.abs(x), Math.abs(z)) < HALF - margin; }

  /** How open the water is towards a direction: the share of it that is open sea, and the mean distance to land over the rest. */
  fetch(x, z, from) {
    let open = 0, shut = 0, far = 0;
    for (const off of [-40, -20, 0, 20, 40]) {
      const th = (from + off) * DEG, sx = Math.sin(th), sz = -Math.cos(th), w = Math.cos(off * DEG) ** 2; let r = 60, hit = false;
      while (this.inside(x + sx * r, z + sz * r)) { if (this.ground(x + sx * r, z + sz * r) > this.level) { hit = true; break; } r += 60 + r * 0.02; }
      if (hit) { shut += w; far += w * r; } else open += w;
    }
    return { open: open / (open + shut), length: shut ? Math.max(150, far / shut) : 20000 };
  }

  /** A good spot to start near the middle: deep enough, clear of the land, with room ahead on one tack. */
  berth(from) {
    let best = null; const low = Math.min(0, this.level);
    for (const [deep, clear] of [[6, 350], [4, 150], [2.5, 120]]) {
      for (let j = 8; j < G - 8; j += 3) for (let i = 8; i < G - 8; i += 3) {
        const o = j * G + i; if (low - this.field[o] < deep || this.off[o] < clear) continue; const x = (i + 0.5) * CELL - HALF, z = (j + 0.5) * CELL - HALF, r = Math.hypot(x, z); if (r > 9000 || (best && r > best.score)) continue;
        for (const side of [-70, 70]) { const h = (from + side + 360) % 360; let room = 0; while (room < 1500 && -this.ground(x + Math.sin(h * DEG) * room, z - Math.cos(h * DEG) * room) + low > deep * 0.7) room += 50; const score = r + (1500 - room) * 1.5; if (!best || score < best.score) best = { x, z, heading: h, score }; }
      }
      if (best) return best;
    }
    return null;
  }

  /** Put the land round the boat: fine near her, coarse far away. Builds a piece or so a frame. */
  update(x, z, all = false) {
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const w = SPAN * CELL, dx = Math.max(0, Math.abs(x - ((i + 0.5) * w - HALF)) - w / 2), dz = Math.max(0, Math.abs(z - ((j + 0.5) * w - HALF)) - w / 2), r = Math.hypot(dx, dz), key = j * CH + i, now = this.chunks.get(key);
      const step = (r < 1300 ? 1 : r < 5000 ? 2 : r < 11000 ? 4 : 8) * (this.light ? 2 : 1); if (now && (now.step === step || (now.step < step && r < now.keep))) continue;
      if (now?.mesh) { this.group.remove(now.mesh); now.mesh.geometry.dispose(); }
      const mesh = this._chunk(i * SPAN, j * SPAN, step); if (mesh) this.group.add(mesh); this.chunks.set(key, { step, mesh, keep: ({ 1: 1800, 2: 6000, 4: 13000 }[step / (this.light ? 2 : 1)] || 0) }); if (!all) return;
    }
  }

  _chunk(i0, j0, step) {
    const n = SPAN / step, m = n + 3, pos = [], nor = [], uv = [], idx = [], F = this.field, at = (i, j) => F[clamp(j, 0, G - 1) * G + clamp(i, 0, G - 1)]; let dry = false;
    const high = (i, j) => { if (step === 1) return at(i, j); let s = 0, c = 0; const h = step >> 1; for (let b = -h; b <= h; b += h) for (let a = -h; a <= h; a += h) { s += at(i + a, j + b); c++; } return s / c; };
    for (let b = -1; b <= n + 1; b++) for (let a = -1; a <= n + 1; a++) {
      const i = i0 + clamp(a, 0, n) * step, j = j0 + clamp(b, 0, n) * step, skirt = a < 0 || b < 0 || a > n || b > n; let y = high(i, j); if (y > -this.high - 0.5) dry = true; y = Math.max(y, -8);
      pos.push((i + 0.5) * CELL - HALF, y - (skirt ? 25 : 0), (j + 0.5) * CELL - HALF); uv.push((i + 0.5) / G, (j + 0.5) / G);
      const gx = (at(i + step, j) - at(i - step, j)) / (2 * step * CELL), gz = (at(i, j + step) - at(i, j - step)) / (2 * step * CELL), l = Math.hypot(gx, 1, gz); nor.push(-gx / l, 1 / l, -gz / l);
    }
    if (!dry) return null;
    for (let b = 0; b < m - 1; b++) for (let a = 0; a < m - 1; a++) { const p = b * m + a, q = p + m; if (Math.max(pos[p * 3 + 1], pos[p * 3 + 4], pos[q * 3 + 1], pos[q * 3 + 4]) < -7.9) continue; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, this.mat); mesh.name = 'land'; return mesh;
  }

  /** The chart a plotter shows: a picture of the whole square, north up. */
  get map() {
    if (this._map) return this._map; const [c, g] = canvas(G), im = g.createImageData(G, G), F = this.field;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const o = j * G + i, y = F[o]; let q; if (y > 0 && this.off[o] > 0) q = [158, 190, 142]; else if (y > 0) { const s = clamp((F[j * G + Math.min(i + 1, G - 1)] - y + (F[Math.min(j + 1, G - 1) * G + i] - y)) * 0.022, -0.16, 0.16); q = [230 * (1 - s), 210 * (1 - s), 155 * (1 - s)]; } else q = y > -2 ? [105, 169, 214] : y > -5 ? [147, 196, 228] : y > -10 ? [188, 217, 236] : y > -25 ? [210, 229, 242] : [232, 241, 247];
      const p = o * 4; im.data[p] = q[0]; im.data[p + 1] = q[1]; im.data[p + 2] = q[2]; im.data[p + 3] = 255;
    }
    g.putImageData(im, 0, 0); return (this._map = c);
  }

  dispose() { for (const c of this.chunks.values()) c.mesh?.geometry.dispose(); this.tex.dispose(); this.mat.dispose(); }
}

/** Read a position from what someone typed: "18.43, -64.62", or a Google Maps or OpenStreetMap link. */
export function position(text) {
  const n = '(-?\\d{1,3}(?:\\.\\d+)?)', m = text.match(new RegExp(`!3d${n}!4d${n}`)) || text.match(new RegExp(`@${n},${n}`)) || text.match(new RegExp(`map=\\d+(?:\\.\\d+)?/${n}/${n}`)) || text.match(new RegExp(`[?&](?:q|ll|center|query)=${n}(?:,|%2C)${n}`)) || text.match(new RegExp(`^\\s*${n}\\s*[, ]\\s*${n}\\s*$`));
  return m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180 ? [+m[1], +m[2]] : null;
}
