// A real place without its graphics: where its chart lies on the Earth, which map tiles cover it, how they are read, and the
// ground made from them (heights, depths, the shore, a berth, the shelter of the land, the land as meshes). Nothing is fetched
// or drawn here: place.js does that on the web page with canvases and three.js, and native/visionos/sim/place.js in the Vision
// Pro app, where JavaScriptCore has neither. World coordinates: x east, z south, metres from the middle of the chart.
//   coastline, names    OpenStreetMap, as vector tiles from OpenFreeMap
//   heights, depths     VersaTiles (Mapterhorn land heights, and sea bed contours from 25 m down)
//   colour of the land  Sentinel-2 cloudless 2016 by EOX
// Between the shore and the 25 m contour the depth is an estimate from the distance to each. Not for navigation.

export const DEG = Math.PI / 180, EARTH = 6378137, HALF = 13000, G = 1024, CELL = (2 * HALF) / G, CH = 8, SPAN = G / CH;
export const COAST = 'https://tiles.openfreemap.org/planet', DATA = 'https://tiles.versatiles.org/tiles', PHOTO = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g';
export const CREDIT = 'Coast © OpenStreetMap contributors, OpenMapTiles, OpenFreeMap. Buildings: Overture Maps. Heights and depths: VersaTiles, © Mapterhorn. Land: EOxCloudless (cloudless.eox.at) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016). Weather: Open-Meteo.com. Not for navigation.';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** The depths the sea bed's contours come at, metres. */
export const BED = [25, 50, 100, 200, 500, 1000];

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
/** Text from its UTF-8 bytes. (JavaScriptCore, which runs this in the Vision Pro app, has no TextDecoder.) */
const text = { decode(b) { let s = ''; for (let i = 0; i < b.length;) { let c = b[i++]; if (c > 127) { const n = c >= 240 ? 3 : c >= 224 ? 2 : 1; c &= 63 >> n; for (let k = 0; k < n && i < b.length; k++) c = (c << 6) | (b[i++] & 63); } s += String.fromCodePoint(Math.min(c, 0x10ffff)); } return s; } };
function value(b) {
  for (const [f, v] of fields(b)) { if (f === 1) return text.decode(v); const d = typeof v === 'number' ? 0 : new DataView(v.buffer, v.byteOffset, v.byteLength); return f === 2 ? d.getFloat32(0, true) : f === 3 ? d.getFloat64(0, true) : f === 6 ? (v % 2 ? -(v + 1) / 2 : v / 2) : f === 4 && v > 2 ** 52 ? v - 2 ** 64 : v; }
  return null;
}
/** Features of the wanted layers: { layer, type, p: properties, rings: [[x, y, x, y...]] } with 0..1 across the tile. */
export function features(bytes, wanted) {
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

// ------------------------------------------------------------------ the tiles

/**
 * Where a chart round (lat, lon) lies: { lat, lon, k, X0, Y0 } for the Ground, and the tiles that cover it, each
 * { z, x, y, u, v, s }: left, top and size as fractions of the square. light: for a headset, less of the photographs.
 */
export function frame(lat, lon, light = false) {
  lat = clamp(lat, -75, 75); lon = ((lon + 540) % 360) - 180;
  const k = Math.cos(lat * DEG), X0 = lon * DEG * EARTH, Y0 = EARTH * Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2)), H = HALF / k, ring = 2 * Math.PI * EARTH;
  const zoom = (across, most) => Math.min(most, Math.round(Math.log2((ring * across) / (2 * H))));
  const over = (z) => { const n = 2 ** z, w = ring / n, a = Math.floor((X0 - H + ring / 2) / w), b = Math.floor((X0 + H + ring / 2) / w), c = Math.max(0, Math.floor((ring / 2 - Y0 - H) / w)), d = Math.min(n - 1, Math.floor((ring / 2 - Y0 + H) / w)), out = []; for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) out.push({ z, x: ((x % n) + n) % n, y, u: (x * w - ring / 2 - X0 + H) / (2 * H), v: (y * w - ring / 2 + Y0 + H) / (2 * H), s: w / (2 * H) }); return out; };
  return { lat, lon, k, X0, Y0, coast: over(zoom(3, 13)), bed: over(Math.min(10, zoom(3, 10))), dem: over(zoom(3, 12)), photo: over(zoom(light ? 4 : 6, 14)) };
}
/** A tile's address: `url` has {z}, {x} and {y} in it. */
export const tileUrl = (url, t) => url.replace('{z}', t.z).replace('{x}', t.x).replace('{y}', t.y);
export const bedUrl = (t) => tileUrl(`${DATA}/bathymetry-vector/{z}/{x}/{y}`, t), demUrl = (t) => tileUrl(`${DATA}/elevation-raster/{z}/{x}/{y}`, t), photoUrl = (t) => `${PHOTO}/${t.z}/${t.y}/${t.x}.jpg`;

/**
 * A tile of the coast (its bytes; none: open ocean). fill(t, rings, salt) paints water over tile t, the sea (salt) or a lake or river;
 * names gathers what is named in it: { text, x, z, water, rank }.
 */
export function coastTile(b, t, fill, names) {
  if (!b || !b.byteLength) return fill(t, [[0, 0, 1, 0, 1, 1, 0, 1]], true);
  for (const f of features(b instanceof Uint8Array ? b : new Uint8Array(b), ['water', 'place', 'water_name'])) {
    if (f.layer === 'water') { if (f.type === 3 && f.p.class !== 'swimming_pool' && f.p.brunnel !== 'tunnel' && !f.p.intermittent) fill(t, f.rings, f.p.class === 'ocean'); continue; }
    const [x, y] = f.rings[0] || [], text = f.p['name:latin'] || f.p.name_en || f.p.name; if (f.type !== 1 || !text || x < 0 || x >= 1 || y < 0 || y >= 1) continue;
    const u = t.u + x * t.s, v = t.v + y * t.s; if (u > 0 && u < 1 && v > 0 && v < 1 && !names.some((q) => q.text === text)) names.push({ text, x: (u * 2 - 1) * HALF, z: (v * 2 - 1) * HALF, water: f.layer === 'water_name', rank: ({ city: 0, town: 2, island: 3, village: 5, suburb: 6, islet: 8 }[f.p.class] ?? (f.layer === 'water_name' ? 4 : 9)) + (f.p.rank || 0) * 0.05 });
  }
}
/** A tile of the sea bed's contours. fill(i, t, rings) paints where it is deeper than BED[i]. */
export function bedTile(b, t, fill) {
  if (!b?.byteLength) return;
  for (const f of features(b instanceof Uint8Array ? b : new Uint8Array(b), ['bathymetry'])) { const i = BED.indexOf(-f.p.mindepth); if (i >= 0 && f.type === 3) fill(i, t, f.rings); }
}
/** A tile of heights, n pixels square (D: its pixels, four bytes each, heights as Terrarium has them), into land, a height for each cell. */
export function heights(land, t, D, n) {
  const h = (i, j) => { const o = (clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)) * 4; return D[o] * 256 + D[o + 1] + D[o + 2] / 256 - 32768; };
  for (let y = Math.max(0, Math.ceil(t.v * G - 0.5)); y < G && (y + 0.5) / G < t.v + t.s; y++) for (let x = Math.max(0, Math.ceil(t.u * G - 0.5)); x < G && (x + 0.5) / G < t.u + t.s; x++) {
    const a = (((x + 0.5) / G - t.u) / t.s) * n - 0.5, b = (((y + 0.5) / G - t.v) / t.s) * n - 0.5, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j; land[y * G + x] = (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
  }
}

// ------------------------------------------------------------------ the ground

/** For every cell, how far (metres) it is to the nearest cell where set(i) is true. In steps, so that it need not be done all at once. */
function* awaying(set) {
  const d = new Float32Array(G * G), far = 1e6, a = CELL, b = CELL * Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = set(i) ? 0 : far;
  for (let y = 0; y < G; y++) { if (!(y & 15)) yield; for (let x = 0; x < G; x++) { const i = y * G + x; let v = d[i]; if (!v) continue; if (x) v = Math.min(v, d[i - 1] + a); if (y) { v = Math.min(v, d[i - G] + a); if (x) v = Math.min(v, d[i - G - 1] + b); if (x < G - 1) v = Math.min(v, d[i - G + 1] + b); } d[i] = v; } }
  for (let y = G - 1; y >= 0; y--) { if (!(y & 15)) yield; for (let x = G - 1; x >= 0; x--) { const i = y * G + x; let v = d[i]; if (!v) continue; if (x < G - 1) v = Math.min(v, d[i + 1] + a); if (y < G - 1) { v = Math.min(v, d[i + G] + a); if (x < G - 1) v = Math.min(v, d[i + G + 1] + b); if (x) v = Math.min(v, d[i + G - 1] + b); } d[i] = v; } }
  return d;
}


/** How high the water nearest the middle lies above sea level: 0 at sea, its own height for a lake. */
function surface(land, wet) {
  const near = []; for (let r = 0; r < G / 2 && near.length < 400; r += 2) for (let k = 0; k < 48; k++) { const a = (k / 48) * 2 * Math.PI, i = Math.round(G / 2 + r * Math.sin(a)) * G + Math.round(G / 2 + r * Math.cos(a)); if (i >= 0 && i < land.length && wet(i)) near.push(land[i]); }
  const m = near.sort((a, b) => a - b)[near.length >> 1] || 0; return Math.abs(m) < 4 ? 0 : m;
}

/** A place's ground. */
export class Ground {
  /**
   * sea, and each bed[].a: G by G pixels of four bytes, the fourth saying how much of the cell is water (or deeper than bed[].d), the first
   * of sea whether it is salt; land: a height for each cell. high: how far the highest tide stands above mean sea level; maps draw the
   * coast at about that line. later: the ground is not worked out yet: call work() until it says it is.
   */
  constructor({ high, lat, lon, name, k, X0, Y0, sea, bed, land, names, light }, later = false) {
    Object.assign(this, { lat, lon, name, k, X0, Y0, names, light, high }); this.level = 0; this.half = HALF;
    this.shaping = this._shape(sea, bed, land, high); if (!later) while (!this.work(1e9));
  }
  /** Work on the ground for about so many milliseconds. True once it is ready. */
  work(ms = 8) { const t = Date.now(); while (this.shaping) { if (this.shaping.next().done) this.shaping = null; else if (Date.now() - t > ms) return false; } return true; }
  * _shape(sea, bed, land, high) {
    const wet = (i) => sea[i * 4 + 3] > 127, offshore = (this.off = yield* awaying((i) => !wet(i))), inland = yield* awaying(wet), f = (this.field = new Float32Array(G * G));   // + height of the land, - depth of the water
    const to25 = bed[0]?.d === 25 ? yield* awaying((i) => bed[0].a[i * 4 + 3] > 127) : null, deep = [];
    for (let j = 0; j < bed.length; j++) { const b = bed[j]; deep.push({ d: b.d, a: b.a, next: bed[j + 1] ? yield* awaying((i) => bed[j + 1].a[i * 4 + 3] > 127) : null, back: yield* awaying((i) => b.a[i * 4 + 3] <= 127), to: bed[j + 1]?.d }); }
    yield; const base = (this.surface = surface(land, wet)); const brine = (this.brine = new Uint8Array(G * G)); if (!base) for (let i = 0; i < brine.length; i++) { if (!(i & 65535)) yield; if (wet(i) && sea[i * 4] > 127) brine[i] = 1; }
    for (let i = 0; i < f.length; i++) {
      if (!(i & 16383)) yield;
      const w = sea[i * 4 + 3] / 255, o = offshore[i];
      if (w > 0.03 && w < 0.97) { f[i] = high + 0.1 + (0.5 - w) * 0.8; continue; }
      if (w < 0.5) { f[i] = Math.min(Math.max(land[i] - base, high + 0.6), high + inland[i] * 1.2); continue; }
      let d = Math.min(o * 0.03, 4 + 8 * (1 - Math.exp(-o / 1500)));                                // a gently shelving bottom where nothing better is known
      if (to25 && to25[i] < 1e5) d = Math.max(Math.min(d, 24), 25 * Math.pow(o / (o + to25[i]), 0.8));
      for (const b of deep) if (b.a[i * 4 + 3] > 127) d = b.next && b.next[i] < 1e5 ? b.d + (b.to - b.d) * (b.back[i] / (b.back[i] + b.next[i])) : b.d + Math.min(b.d * 0.5, b.back[i] * 0.01);
      f[i] = high * Math.exp(-o / (40 + 40 * high)) - Math.min(d, 0.6 + o * 0.3);                  // the beach between high and low water
    }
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

  /** How fine the piece (i, j) of the land is drawn with the boat at (x, z): [every how many cells, and how far off it may be kept so]. */
  detail(i, j, x, z) {
    const w = SPAN * CELL, dx = Math.max(0, Math.abs(x - ((i + 0.5) * w - HALF)) - w / 2), dz = Math.max(0, Math.abs(z - ((j + 0.5) * w - HALF)) - w / 2), r = Math.hypot(dx, dz), near = r < 1300 ? 1 : r < 5000 ? 2 : r < 11000 ? 4 : 8;
    return [near * (this.light ? 2 : 1), { 1: 1800, 2: 6000, 4: 13000 }[near] || 0, r];
  }

  /** A piece of the land as a mesh: { pos, nor, uv, idx }, plain lists, every step-th cell of the SPAN from (i0, j0), with a skirt down round its edge. Null where it is all under water. */
  chunk(i0, j0, step) {
    const n = SPAN / step, m = n + 3, pos = [], nor = [], uv = [], idx = [], F = this.field, at = (i, j) => F[clamp(j, 0, G - 1) * G + clamp(i, 0, G - 1)]; let dry = false;
    const high = (i, j) => { if (step === 1) return at(i, j); let s = 0, c = 0; const h = step >> 1; for (let b = -h; b <= h; b += h) for (let a = -h; a <= h; a += h) { s += at(i + a, j + b); c++; } return s / c; };
    for (let b = -1; b <= n + 1; b++) for (let a = -1; a <= n + 1; a++) {
      const i = i0 + clamp(a, 0, n) * step, j = j0 + clamp(b, 0, n) * step, skirt = a < 0 || b < 0 || a > n || b > n; let y = high(i, j); if (y > -this.high - 0.5) dry = true; y = Math.max(y, -8);
      pos.push((i + 0.5) * CELL - HALF, y - (skirt ? 25 : 0), (j + 0.5) * CELL - HALF); uv.push((i + 0.5) / G, (j + 0.5) / G);
      const gx = (at(i + step, j) - at(i - step, j)) / (2 * step * CELL), gz = (at(i, j + step) - at(i, j - step)) / (2 * step * CELL), l = Math.hypot(gx, 1, gz); nor.push(-gx / l, 1 / l, -gz / l);
    }
    if (!dry) return null;
    for (let b = 0; b < m - 1; b++) for (let a = 0; a < m - 1; a++) { const p = b * m + a, q = p + m; if (Math.max(pos[p * 3 + 1], pos[p * 3 + 4], pos[q * 3 + 1], pos[q * 3 + 4]) < -7.9) continue; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    return { pos, nor, uv, idx };
  }

  /** The chart a plotter shows, north up: G by G pixels of four bytes. */
  pixels() {
    const data = new Uint8ClampedArray(G * G * 4), F = this.field;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const o = j * G + i, y = F[o]; let q; if (y > 0 && this.off[o] > 0) q = [158, 190, 142]; else if (y > 0) { const s = clamp((F[j * G + Math.min(i + 1, G - 1)] - y + (F[Math.min(j + 1, G - 1) * G + i] - y)) * 0.022, -0.16, 0.16); q = [230 * (1 - s), 210 * (1 - s), 155 * (1 - s)]; } else q = y > -2 ? [105, 169, 214] : y > -5 ? [147, 196, 228] : y > -10 ? [188, 217, 236] : y > -25 ? [210, 229, 242] : [232, 241, 247];
      const p = o * 4; data[p] = q[0]; data[p + 1] = q[1]; data[p + 2] = q[2]; data[p + 3] = 255;
    }
    return data;
  }
}

/** Read a position from what someone typed: "18.43, -64.62", or a Google Maps or OpenStreetMap link. */
export function position(text) {
  const n = '(-?\\d{1,3}(?:\\.\\d+)?)', m = text.match(new RegExp(`!3d${n}!4d${n}`)) || text.match(new RegExp(`@${n},${n}`)) || text.match(new RegExp(`map=\\d+(?:\\.\\d+)?/${n}/${n}`)) || text.match(new RegExp(`[?&](?:q|ll|center|query)=${n}(?:,|%2C)${n}`)) || text.match(new RegExp(`^\\s*${n}\\s*[, ]\\s*${n}\\s*$`));
  return m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180 ? [+m[1], +m[2]] : null;
}
