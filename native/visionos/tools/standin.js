// A stand-in for the map and weather services a real place is fetched from, so that real places can be checked where those
// services cannot be reached (tools/place.check.js, in JavaScriptCore or node; and a browser test of the web page can serve the
// same world). It is a plain script: StandIn.answer(url) gives what the service would, { status, kind, body, n }, with
// kind 'text', 'bytes' (a vector tile), 'pixels' (a picture, four bytes a pixel, n across) or 'photo' (StandIn.colour says what).
//
// The world it serves is the same everywhere: bands of land and sea running east and west, 12 km of each (on the map's own
// scale), the land rising to a ridge along its middle, the sea deepening to 25 m two kilometres off and 50 m four off, and a
// lake three kilometres long every 24 km along each band of land. Towns here and there.
globalThis.StandIn = (() => {
  const RING = 2 * Math.PI * 6378137, P = 24000, SHORE = 12000;
  /** Height of the ground (metres; 0 at sea, as the maps of heights have it) at a spot S metres south and E metres east of the map's corner. */
  const height = (S, E) => { const p = ((S % P) + P) % P; if (p >= SHORE) return 0; const d = Math.min(p, SHORE - p); return 2 + d * 0.08 + 30 * Math.sin(E / 900) * Math.sin(S / 700) * Math.min(1, d / 500); };

  // ----------------------------------------------------------- vector tiles, written
  const varint = (n, out) => { while (n > 127) { out.push((n % 128) | 128); n = Math.floor(n / 128); } out.push(n); return out; };
  const zig = (n) => (n < 0 ? -2 * n - 1 : 2 * n), ascii = (s) => Array.from(s, (c) => c.charCodeAt(0));
  /** A message: [[field, value], ...], a value being a whole number, or bytes (a list). */
  const message = (parts) => { const out = []; for (const [no, v] of parts) if (typeof v === 'number') { varint(no * 8, out); varint(v, out); } else { varint(no * 8 + 2, out); varint(v.length, out); for (const b of v) out.push(b); } return out; };
  const double = (x) => [3 * 8 + 1, ...new Uint8Array(new Float64Array([x]).buffer)];
  /** A layer: its name and features, each { type: 1 a point or 3 shapes, rings: [[x, y, ...] 0..1 across the tile], p: properties }. */
  function layer(name, list) {
    const keys = [], vals = [], feats = [];
    for (const f of list) {
      const tags = []; for (const [k, v] of Object.entries(f.p)) { let i = keys.indexOf(k); if (i < 0) i = keys.push(k) - 1; tags.push(i, vals.push(typeof v === 'string' ? message([[1, ascii(v)]]) : double(v)) - 1); }
      const geo = []; let x = 0, y = 0; const go = (r, i) => { const nx = Math.round(r[i] * 4096), ny = Math.round(r[i + 1] * 4096); geo.push(zig(nx - x), zig(ny - y)); x = nx; y = ny; };
      for (const r of f.rings) { geo.push(9); go(r, 0); if (f.type === 3) { geo.push((r.length / 2 - 1) * 8 + 2); for (let i = 2; i < r.length; i += 2) go(r, i); geo.push(15); } }
      feats.push(message([[2, tags.reduce((o, t) => varint(t, o), [])], [3, f.type], [4, geo.reduce((o, t) => varint(t, o), [])]]));
    }
    return message([[15, 2], [1, ascii(name)], ...feats.map((f) => [2, f]), ...keys.map((k) => [3, ascii(k)]), ...vals.map((v) => [4, v]), [5, 4096]]);
  }
  /** Boxes, in a tile's own measure, of what lies between `from` and `to` metres down each band (and, with `along`, that far along every P metres east). */
  function boxes(t, from, to, along) {
    const out = [], lim = (v) => Math.min(1.05, Math.max(-0.05, v));
    for (let m = Math.floor(t.S / P) - 1; m * P < t.S + t.w; m++) {
      const a = lim((m * P + from - t.S) / t.w), b = lim((m * P + to - t.S) / t.w); if (b <= a) continue;
      if (!along) { out.push([-0.05, a, 1.05, a, 1.05, b, -0.05, b]); continue; }
      for (let n = Math.floor(t.E / P) - 1; n * P < t.E + t.w; n++) { const c = lim((n * P + along[0] - t.E) / t.w), d = lim((n * P + along[1] - t.E) / t.w); if (d > c) out.push([c, a, d, a, d, b, c, b]); }
    }
    return out;
  }
  const tileOf = (z, x, y) => { const w = RING / 2 ** z; return { z, x, y, w, S: y * w, E: x * w }; };
  function coast(t) {
    const water = [...boxes(t, SHORE, P).map((r) => ({ type: 3, rings: [r], p: { class: 'ocean' } })), ...boxes(t, 5000, 6000, [0, 3000]).map((r) => ({ type: 3, rings: [r], p: { class: 'lake' } }))];
    const town = (t.x + t.y) % 5 ? [] : [{ type: 1, rings: [[0.5, 0.5]], p: { class: 'town', name: `Stand-in ${t.x % 100}-${t.y % 100}`, rank: 3 } }];
    return new Uint8Array([...message([[3, layer('water', water)]]), ...message([[3, layer('place', town)]])]);
  }
  const bed = (t) => new Uint8Array(message([[3, layer('bathymetry', [...boxes(t, SHORE + 2000, P - 2000).map((r) => ({ type: 3, rings: [r], p: { mindepth: -25 } })), ...boxes(t, SHORE + 4000, P - 4000).map((r) => ({ type: 3, rings: [r], p: { mindepth: -50 } }))])]]));
  /** Heights as Terrarium has them, n pixels square. */
  function dem(t, n = 64) {
    const out = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = height(t.S + ((j + 0.5) / n) * t.w, t.E + ((i + 0.5) / n) * t.w) + 32768, o = (j * n + i) * 4; out[o] = Math.floor(v / 256); out[o + 1] = Math.floor(v) % 256; out[o + 2] = Math.floor((v % 1) * 256); out[o + 3] = 255; }
    return out;
  }
  /** The colour of a photograph of the land: green low down, brown higher, grey on the ridge; blue water. */
  function colour(z, y, x) { const t = tileOf(z, x, y), h = height(t.S + t.w / 2, t.E + t.w / 2); return h < 0 ? [28, 58, 92] : h < 150 ? [70, 110 + ((x + y) % 2) * 14, 58] : h < 350 ? [120, 104, 70] : [150, 148, 142]; }

  // ----------------------------------------------------------- the weather
  const wind = { kn: 14, from: 200, gust: 21 };
  function weather(url) {
    const now = Math.floor(Date.now() / 1000), t0 = Math.floor(now / 3600) * 3600 - 24 * 3600, hours = Array.from({ length: 96 }, (_, i) => t0 + i * 3600), iso = new Date(now * 1000).toISOString().slice(0, 16);
    if (url.includes('marine-api')) return { utc_offset_seconds: 36000, current: { wind_wave_height: 0.6, wind_wave_direction: 195, wind_wave_peak_period: 4, wind_wave_period: 3.5, swell_wave_height: 0.9, swell_wave_direction: 150, swell_wave_period: 9, ocean_current_velocity: 1, ocean_current_direction: 90 },
      hourly: { time: hours, sea_level_height_msl: hours.map((h) => 0.8 * Math.sin((2 * Math.PI * h) / 44714)), ocean_current_velocity: hours.map(() => 1), ocean_current_direction: hours.map(() => 90) } };
    return { utc_offset_seconds: 36000, current: { time: iso, wind_speed_10m: wind.kn, wind_direction_10m: wind.from, wind_gusts_10m: wind.gust, weather_code: 2, cloud_cover: 40, cloud_cover_low: 20, cloud_cover_mid: 20, cloud_cover_high: 10, rain: 0, showers: 0, snowfall: 0, visibility: 24000 } };
  }

  const asked = {};                                       // how many of each kind were asked for
  function answer(url) {
    const count = (k) => { asked[k] = (asked[k] || 0) + 1; }, m = /\/(\d+)\/(\d+)\/(\d+)(?:\.\w+)?$/.exec(url), [a, b, c] = m ? m.slice(1).map(Number) : [];
    if (url === 'https://tiles.openfreemap.org/planet') { count('coastline'); return { status: 200, kind: 'text', body: JSON.stringify({ tiles: ['https://tiles.openfreemap.org/planet/stand-in/{z}/{x}/{y}.pbf'] }) }; }
    if (url.includes('open-meteo.com')) { count('weather'); return { status: 200, kind: 'text', body: JSON.stringify(weather(url)) }; }
    if (!m) return { status: 404, kind: 'text', body: '' };
    if (url.includes('openfreemap.org')) { count('coast'); return { status: 200, kind: 'bytes', body: coast(tileOf(a, b, c)) }; }
    if (url.includes('bathymetry-vector')) { count('bed'); return { status: 200, kind: 'bytes', body: bed(tileOf(a, b, c)) }; }
    if (url.includes('elevation-raster')) { count('heights'); return { status: 200, kind: 'pixels', body: dem(tileOf(a, b, c)), n: 64 }; }
    if (url.includes('maps.eox.at')) { count('photo'); return { status: 200, kind: 'photo', body: null }; }      // a photograph's address has its row before its column
    return { status: 404, kind: 'text', body: '' };
  }
  return { answer, asked, height, colour, wind };
})();
