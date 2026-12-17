// Where the sun, the moon and the stars are, for any place and time. Directions are [x east, y up, z south].
// Sun good to about 0.01 degrees, moon to about 0.3 (the Astronomical Almanac's short series). No libraries.

const DEG = Math.PI / 180, sin = (d) => Math.sin(d * DEG), cos = (d) => Math.cos(d * DEG);
const days = (t) => t / 86400 - 10957.5;                   // days since noon on 1 January 2000
/** Ecliptic longitude and latitude to a unit vector towards [equinox, 90 degrees east on the equator, north pole]. */
function equatorial(l, b, n) { const e = 23.439 - 4e-7 * n, x = cos(b) * cos(l), y = cos(b) * sin(l), z = sin(b); return [x, y * cos(e) - z * sin(e), y * sin(e) + z * cos(e)]; }

/** Local sidereal time in degrees. */
export const sidereal = (t, lon) => (((280.46061837 + 360.98564736629 * days(t) + lon) % 360) + 360) % 360;
/** Rows of the rotation from the equatorial frame to [east, up, south] at a place. */
export function turnSky(t, lat, lon) { const a = sidereal(t, lon), s = sin(a), c = cos(a), S = sin(lat), C = cos(lat); return [[-s, c, 0], [C * c, C * s, S], [S * c, S * s, -C]]; }
export const apply = (M, v) => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);

export function sunAt(t, lat, lon) { const n = days(t), g = 357.528 + 0.9856003 * n; return apply(turnSky(t, lat, lon), equatorial(280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g), 0, n)); }
export function moonAt(t, lat, lon) {
  const n = days(t), T = n / 36525;
  const l = 218.32 + 481267.881 * T + 6.29 * sin(135 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T) + 0.66 * sin(235.7 + 890534.22 * T) + 0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.5 + 966404.03 * T);
  const b = 5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T) - 0.17 * sin(217.6 - 407332.21 * T);
  const v = apply(turnSky(t, lat, lon), equatorial(l, b, n)); v[1] -= 1 / 60.3; const k = Math.hypot(...v); return v.map((x) => x / k);       // seen from the surface, not the middle, of the earth
}
/** Share of the moon's face that is lit. */
export const lit = (sun, moon) => (1 - sun[0] * moon[0] - sun[1] * moon[1] - sun[2] * moon[2]) / 2;
export const height = (v) => Math.asin(Math.max(-1, Math.min(1, v[1]))) / DEG;
export const bearing = (v) => (Math.atan2(v[0], -v[2]) / DEG + 360) % 360;

/** The next 'dawn', 'day', 'dusk' or 'night' after a time. Where the sun never gets there (far north or south), the nearest to it. */
export function when(what, t, lat, lon) {
  const h = (s) => height(sunAt(s, lat, lon)), want = { dawn: 0.5, dusk: 1.5, night: -20, day: 38 }[what], half = 43200; let top = t, low = t, best = -99, worst = 99;
  for (let s = t; s < t + 86400; s += 600) { const a = h(s); if (a > best) { best = a; top = s; } if (a < worst) { worst = a; low = s; } }
  // the sun climbs from low to top and sinks from top to low: look on the proper side
  const up = what === 'dawn'; let a = up ? top - half : top, b = up ? top : top + half; if (what === 'night' && worst > want) return low; if (what === 'day' && best < want) return top;
  for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (h(m) < want === up) a = m; else b = m; }
  return a < t + 60 ? a + 86400 : a > t + 86400 ? a - 86400 : a;
}

// The bright stars: right ascension (hours), declination (degrees), magnitude, warmth (-1 blue, 1 orange)
const LIST = `6.752 -16.72 -1.46 -.5,6.399 -52.7 -.74 -.1,14.261 19.18 -.05 .9,14.66 -60.83 -.27 .2,18.616 38.78 .03 -.4,5.278 46 .08 .3,5.242 -8.2 .13 -.7,7.655 5.22 .34 0,1.629 -57.24 .46 -.8,5.919 7.41 .5 1,14.064 -60.37 .61 -.9,19.846 8.87 .77 -.2,12.443 -63.1 .76 -.9,4.599 16.51 .86 1,16.49 -26.43 .96 1,13.42 -11.16 .97 -.9,7.755 28.03 1.14 .6,22.961 -29.62 1.16 -.3,20.69 45.28 1.25 -.3,12.795 -59.69 1.25 -.9,10.139 11.97 1.35 -.6,6.977 -28.97 1.5 -.9,7.577 31.89 1.58 -.3,12.519 -57.11 1.63 1,17.56 -37.1 1.63 -.9,5.419 6.35 1.64 -.9,5.438 28.61 1.65 -.6,5.604 -1.2 1.69 -.9,5.679 -1.94 1.77 -.9,5.533 -.3 2.23 -.9,5.796 -9.67 2.07 -.9,22.137 -46.96 1.74 -.6,
12.9 55.96 1.77 -.2,11.062 61.75 1.79 .6,13.792 49.31 1.86 -.8,13.399 54.93 2.04 -.2,11.031 56.38 2.37 -.2,11.897 53.69 2.44 -.2,12.257 57.03 3.31 -.2,2.53 89.26 1.98 .2,14.845 74.16 2.08 .8,15.345 71.83 3 -.1,.675 56.54 2.23 .7,.153 59.15 2.27 .1,.945 60.72 2.47 -.8,1.43 60.24 2.68 -.1,1.907 63.67 3.38 -.7,3.405 49.86 1.79 .2,7.14 -26.39 1.84 .3,2.12 23.46 2 .7,.726 -17.99 2.02 .6,.14 29.09 2.06 -.6,1.162 35.62 2.05 1,2.065 42.33 2.26 .8,23.079 15.21 2.48 -.3,23.063 28.08 2.42 1,.221 15.18 2.83 -.9,21.736 9.88 2.39 .9,11.818 14.57 2.13 -.1,10.333 19.84 2.28 .7,11.235 20.52 2.56 -.1,15.578 26.71 2.23 -.3,17.582 12.56 2.07 -.1,17.943 51.49 2.23 .9,20.37 40.26 2.23 .3,20.77 33.97 2.48 .7,19.512 27.96 3.08 .7,19.75 45.13 2.87 -.3,
18.403 -34.38 1.85 -.3,18.921 -26.3 2.05 -.7,19.044 -29.88 2.6 -.1,18.35 -29.83 2.7 .9,18.466 -25.42 2.81 .7,18.761 -26.99 3.17 -.4,19.116 -27.67 3.32 .8,18.097 -30.42 2.98 .7,17.622 -43 1.86 .2,16.006 -22.62 2.29 -.5,16.091 -19.81 2.56 -.4,15.981 -26.11 2.89 -.7,16.836 -34.29 2.29 .8,17.708 -39.03 2.41 -.9,12.252 -58.75 2.79 -.9,8.375 -59.51 1.86 .8,9.22 -69.72 1.67 -.2,9.285 -59.28 2.21 .1,9.133 -43.43 2.21 1,8.159 -47.34 1.75 -.9,16.811 -69.03 1.91 .9,20.427 -56.74 1.94 -.8,14.111 -36.37 2.06 .6,9.46 -8.66 1.98 .9,5.992 44.95 1.9 -.1,6.629 16.4 1.93 -.2,6.378 -17.96 1.98 -.9,7.402 -29.3 2.45 -.6,3.791 24.11 2.87 -.6,3.819 24.05 3.6 -.6,3.748 24.11 3.7 -.6,3.763 24.37 3.87 -.6,3.772 23.95 4.1 -.6,3.136 40.96 2.12 -.4,5.546 -17.82 2.58 .1,.438 -42.31 2.38 .7,12.263 -17.54 2.59 -.6,15.283 -9.38 2.6 -.6,14.75 27.07 2.37 .6,1.911 20.81 2.64 -.1,5.661 -34.07 2.6 -.6`;
const GAL = [-0.8677, -0.1981, 0.456], RISE = [-0.0549, -0.8734, -0.4838];      // towards the pole, and the middle, of the Milky Way
export { GAL as MILKY, RISE as CORE };

/** Every star to draw: { v: equatorial unit vector, mag, warm }. The bright ones are real; the faint ones are scattered, thicker along the Milky Way. */
export function stars(faint = 1500) {
  const unit = (ra, dec) => [cos(dec) * cos(ra * 15), cos(dec) * sin(ra * 15), sin(dec)], out = LIST.split(',').map((s) => { const [ra, dec, mag, warm] = s.trim().split(' ').map(Number); return { v: unit(ra, dec), mag, warm }; });
  let a = 11; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  while (faint > 0) { const z = r() * 2 - 1, p = r() * 360, q = Math.sqrt(1 - z * z), v = [q * cos(p), q * sin(p), z], off = v[0] * GAL[0] + v[1] * GAL[1] + v[2] * GAL[2]; if (r() > 0.4 + 0.6 * Math.exp(-((off / 0.25) ** 2))) continue; out.push({ v, mag: 5.6 - 2.3 * r() ** 2.2, warm: r() * 1.6 - 0.8 }); faint--; }
  return out;
}
