// The weather now, anywhere, from Open-Meteo (open data, no key): wind, waves, swell and current.

const KMH = 1 / 3.6, DEG = Math.PI / 180;
async function ask(url) {
  for (let k = 0; ; k++) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
    try { const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error(`${r.status} from ${new URL(url).host}`); return await r.json(); } catch (e) { if (k === 2) throw e; } finally { clearTimeout(timer); }
    await new Promise((r) => setTimeout(r, 400 * (k + 1)));
  }
}

/** Towns and harbours by name: [{ name, where, lat, lon }]. */
export async function findPlaces(name) {
  const d = await ask(`https://geocoding-api.open-meteo.com/v1/search?count=6&name=${encodeURIComponent(name)}`);
  return (d.results || []).map((r) => ({ name: r.name, where: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}

/**
 * { time, wind: { kn, from, gust }, own, swell: { hs, period, from } or null, tide: for Tide.follow, or null }
 * Sea data is null where the wave models have none (well up a harbour, or on a lake).
 */
export async function liveWeather(lat, lon) {
  const at = `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&timezone=auto`;
  const [air, sea] = await Promise.all([
    ask(`https://api.open-meteo.com/v1/forecast?${at}&wind_speed_unit=kn&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,rain,showers,snowfall,visibility`),
    ask(`https://marine-api.open-meteo.com/v1/marine?${at}&current=wind_wave_height,wind_wave_direction,wind_wave_peak_period,wind_wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,ocean_current_velocity,ocean_current_direction&hourly=sea_level_height_msl,ocean_current_velocity,ocean_current_direction&timeformat=unixtime&past_days=1&forecast_days=3`).catch((e) => { console.warn('live:', e.message); return null; }),
  ]);
  const a = air.current, s = sea?.current || {}, ok = Number.isFinite, run = (hs, period, from) => (ok(hs) && ok(period) && ok(from) && period > 0.5 ? { hs, period, from } : null);
  if (!a || !ok(a.wind_speed_10m)) throw new Error('no wind in the reply');
  return {
    time: a.time.slice(11, 16), wind: { kn: a.wind_speed_10m, from: a.wind_direction_10m, gust: a.wind_gusts_10m || a.wind_speed_10m },
    own: run(s.wind_wave_height, s.wind_wave_peak_period || s.wind_wave_period, s.wind_wave_direction), swell: run(s.swell_wave_height, s.swell_wave_period, s.swell_wave_direction),
    tide: tideOf(sea), zone: air.utc_offset_seconds || 0, sky: skyOf(a),
  };
}
/** What the sky is doing, in the terms of sky.js. */
function skyOf(a) {
  const n = (x) => (Number.isFinite(x) ? x : 0), low = n(a.cloud_cover_low) / 100, mid = n(a.cloud_cover_mid) / 100, code = n(a.weather_code), wet = n(a.rain) + n(a.showers), snow = n(a.snowfall) * 3;
  let vis = Number.isFinite(a.visibility) ? Math.max(80, a.visibility) : 30000; if (code === 45 || code === 48) vis = Math.min(vis, 700);
  return { cover: Math.min(1, Math.max(low, mid * 0.85, n(a.cloud_cover) / 100 * 0.7)), high: n(a.cloud_cover_high) / 100, dark: Math.min(1, low * 0.45 + wet / 8 + (code >= 95 ? 0.4 : 0)), rain: wet, snow, vis, storm: code >= 95 };
}
/** The unbroken run of hourly levels and currents, if there is at least a day of it. */
function tideOf(sea) {
  const h = sea?.hourly, L = h?.sea_level_height_msl, good = (i) => Number.isFinite(L[i]); if (!L) return null;
  let a = 0; while (a < L.length && !good(a)) a++; let b = a; while (b < L.length && good(b)) b++; if (b - a < 36) return null;
  const v = h.ocean_current_velocity?.slice(a, b), to = h.ocean_current_direction?.slice(a, b), runs = v?.every(Number.isFinite) && to?.every(Number.isFinite);
  return { t0: h.time[a], zone: sea.utc_offset_seconds || 0, level: L.slice(a, b), kn: runs ? v.map((x) => (x * KMH) / 0.514444) : null, to: runs ? to : null };
}
/** Velocity (x east, z south, m/s) of a current of so many knots towards a direction. */
export const stream = (kn, to) => [kn * 0.514444 * Math.sin(to * DEG), -kn * 0.514444 * Math.cos(to * DEG)];
