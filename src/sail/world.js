// Sailing together: one wind, one sky, one clock and one chart. They are the host's (whoever has been in the room
// longest); the host sends them every couple of seconds and everyone else's follow. No graphics here.
//
// The waves are not sent. Every browser raises its own sea from the same wind (or the height and period the host chose), sheltered by the land where its own
// boat is, so two boats far apart need not see the same water; others.js sits each boat on the sea she is drawn in.

import { MIXES, FETCH, HIGHEST, PERIOD } from './weather.js';

const DEG = Math.PI / 180;
const num = (v, lo, hi, or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const run = (s) => (s && [s.hs, s.period, s.from].every(Number.isFinite) && s.period > 0.5 ? { hs: num(s.hs, 0, 20, 0), period: num(s.period, 0.5, 30, 8), from: num(s.from, -360, 720, 0) } : null);

/** A chart's name among charts: the made-up islands, or a real place by where its middle is; and the visitor's own design of it, if it has one (designs.js: designKey). */
export const worldKey = (place, design = '') => (place ? `${place.lat.toFixed(4)},${place.lon.toFixed(4)}` : 'isles') + (design ? `#${design}` : '');
/** The same as a number a pose can carry (net.js): boats on another chart are not drawn. */
export function worldTag(key) { let h = 7; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 16777213; return h + 1; }

/** What the host has set, to tell whether it has changed: not the clocks, which run on by themselves. */
export function signature(app, place = true) {
  const { wx, sky } = app, T = app.tide, C = app.current;
  return JSON.stringify([place && worldKey(app.place, app.designKey), wx.tws.toFixed(2), wx.from, wx.gust, wx.sea, wx.mix, wx.flat, wx.chosen.hs, wx.chosen.period, sky.want, sky.moonIs, T.range, T.rate, C.tidal, C.tidal ? 0 : [C.kn, C.to], !!app.live]);
}

/** The world as the host has it at `now` (the shared clock, ms). */
export function packWorld(app, now) {
  const { wx, sky } = app, T = app.tide, P = app.place, L = app.live, C = app.current;
  return {
    k: 'world', at: now, place: P ? { lat: P.lat, lon: P.lon, name: P.name } : null,
    wx: { t: wx.t, drift: [...wx.drift], tws: wx.tws, from: wx.from, gust: wx.gust, sea: wx.sea, mix: wx.mix, flat: wx.flat, high: wx.chosen.hs, every: wx.chosen.period, waveFrom: wx.waveFrom, oldFrom: wx.oldFrom, live: wx.live },
    tide: { time: T.time, rate: T.rate, range: T.range }, sky: { ...sky.want }, moon: sky.moonIs, cur: { kn: C.kn, to: C.to, tidal: !!C.tidal },
    live: L ? { time: L.time, wind: L.wind, own: L.own, swell: L.swell } : null,
  };
}

/** A world as it arrived, with nothing taken on trust. Null if it is not one. */
export function cleanWorld(w) {
  const W = w?.wx, T = w?.tide, S = w?.sky, C = w?.cur, P = w?.place, L = w?.live; if (!W || !T || !S || !C || !Number.isFinite(w.at) || !Number.isFinite(W.t)) return null;
  return {
    dk: typeof w.dk === 'string' && /^[\w.-]{1,60}$/.test(w.dk) ? w.dk : '', design: w.design && typeof w.design === 'object' ? w.design : null,      // a place of the host's own: app.js makes sure of it (designs.js)
    at: w.at, place: P && Number.isFinite(P.lat) && Number.isFinite(P.lon) ? { lat: num(P.lat, -85, 85, 0), lon: num(P.lon, -180, 180, 0), name: String(P.name || 'there').slice(0, 60) } : null,
    wx: { t: W.t, drift: [num(W.drift?.[0], -1e9, 1e9, 0), num(W.drift?.[1], -1e9, 1e9, 0)], tws: num(W.tws, 0.5, 40, 7), from: num(W.from, -360, 720, 0), gust: num(W.gust, 0, 1.5, 0.5),
      sea: FETCH[W.sea] ? W.sea : 'bay', mix: MIXES[W.mix] ? W.mix : 'regular', flat: !!W.flat, high: num(W.high, 0.05, HIGHEST, null), every: num(W.every, PERIOD[0], PERIOD[1], null), waveFrom: num(W.waveFrom, -360, 720, 0), oldFrom: num(W.oldFrom, -360, 720, 0), live: W.live ? { own: run(W.live.own), swell: run(W.live.swell) } : null },
    tide: { time: num(T.time, 0, 1e11, 0), rate: num(T.rate, 1, 60, 1), range: num(T.range, 0, 12, 0) },
    sky: { cover: num(S.cover, 0, 1, 0.4), high: num(S.high, 0, 1, 0.25), dark: num(S.dark, 0, 1, 0.1), rain: num(S.rain, 0, 60, 0), snow: num(S.snow, 0, 60, 0), vis: num(S.vis, 30, 1e5, 40000), storm: !!S.storm },
    moon: w.moon == null || typeof w.moon === 'number' || typeof w.moon === 'string' ? w.moon ?? null : null,
    cur: { kn: num(C.kn, 0, 12, 0), to: num(C.to, -360, 720, 0), tidal: !!C.tidal },
    live: L?.wind && Number.isFinite(L.wind.kn) ? { time: String(L.time || '').slice(0, 5), wind: { kn: num(L.wind.kn, 0, 99, 0), from: num(L.wind.from, 0, 360, 0), gust: num(L.wind.gust, 0, 150, 0) }, own: run(L.own), swell: run(L.swell) } : null,
  };
}

/**
 * Make this browser's weather and clocks the host's: `w` from cleanWorld, `now` the shared clock. The chart is not
 * changed here; app.js goes where w.place says. Small errors in the time are taken up slowly, so the sea does not jump.
 */
export function followWorld(app, w, now) {
  const { wx, sky } = app, T = app.tide, W = w.wx, dt = Math.min(30, Math.max(0, (now - w.at) / 1000));
  Object.assign(wx, { tws: W.tws, from: W.from, gust: W.gust, sea: W.sea, mix: W.mix, flat: W.flat, waveFrom: W.waveFrom, oldFrom: W.oldFrom, live: W.live }); if (wx.chosen.hs !== W.high || wx.chosen.period !== W.every) wx.chosen = { hs: W.high, period: W.every };
  const late = W.t + dt - wx.t; wx.t += Math.abs(late) > 1 ? late : late * 0.3;
  const d = (W.from + 180) * DEG, far = W.tws * 0.9 * dt; wx.drift[0] = W.drift[0] + Math.sin(d) * far; wx.drift[1] = W.drift[1] - Math.cos(d) * far;
  if (JSON.stringify(sky.want) !== JSON.stringify({ ...sky.want, ...w.sky })) sky.set(w.sky);
  if (sky.moonIs !== w.moon) app.setMoon(w.moon);
  const time = w.tide.time + dt * w.tide.rate; T.rate = w.tide.rate; if (Math.abs(T.time - time) > 2 * T.rate) app.setClock(time);
  if (!T.curve && T.range !== w.tide.range) app.setTide(w.tide.range);
  const C = app.current; if (C.tidal !== w.cur.tidal || (!C.tidal && (C.kn !== w.cur.kn || C.to !== w.cur.to))) app.setCurrent(w.cur.tidal ? null : w.cur.kn, w.cur.to);
  app.live = w.live; if (w.live) app.liveAt = globalThis.performance?.now() ?? 0;      // the host asks for the weather; nobody else need
}
