// The Model view's window, top right, of two panes: the chosen boat's polar diagram and her figures.
// Both show what the simulator sails her on (sail/specs.js, sail/polars.js), as she is fitted out: with another keel
// chosen under Options, the figures and the polars are that version's. A boat the simulator does not know has neither.

import { SAILING, LIKE, fitted } from './sail/specs.js';
import { TWS, TWA, POLARS } from './sail/polars.js';
import { settings } from './settings.js';

const NS = 'http://www.w3.org/2000/svg';
const WIND = ['#2f9088', '#35a79b', '#3fbdae', '#5fcfbf', '#8cdccf', '#b9e9e0', '#eaf8f5'];      // one hue, lighter as the wind rises: a curve for each of TWS
const el = (parent, tag, attrs = {}, text) => { const e = tag === 'svg' || parent?.namespaceURI === NS ? document.createElementNS(NS, tag) : document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent?.appendChild(e); return e; };
const m = (v) => `${+v.toFixed(2)} m`, m2 = (v) => `${v < 100 ? v.toFixed(1) : Math.round(v)} m²`, kg = (v) => `${Math.round(v).toLocaleString('en')} kg`;

/** What the simulator knows of a boat as her options are set: { spec, polars }, either of them null if it has none. entry: her line in the registry. */
export function sailingOf(id, entry, chosen = settings.boatOptions[id]) {
  const spec = SAILING[id] ? fitted(id, chosen) : entry?.sailing || null;
  return { spec, polars: spec ? POLARS[spec.polar || LIKE[id] || id] || (entry?.polars?.speed ? entry.polars : null) : null };
}

/** Her figures as rows of [name, value, a note under it]. S: her sailing specification; hull: { loa, beam } from her model. */
export function figures(S, hull = {}) {
  const sails = S.headsails.filter((h) => h.kind !== 'storm'), up = S.main.area + sails[0].area, K = S.keel, sink = S.sink || 0;
  return [
    hull.loa && ['Length overall', m(hull.loa)],
    hull.beam && ['Beam', m(hull.beam)],
    S.lwl && ['Waterline', m(S.lwl)],
    ['Draft', K.draftUp ? `${m(K.draftUp + sink).replace(' m', '')} to ${m(K.draft + sink)}` : m(K.draft + sink), K.draftUp ? (K.kind === 'swing' ? 'keel up, and down' : 'boards up, and down') : sink ? `${Math.round(sink * 100)} cm deeper than light` : ''],
    ['Displacement', kg(S.displacement), S.weighed || ''],
    S.tanks && ['Tanks', `${(S.tanks.fuel + S.tanks.water).toLocaleString('en')} l`, `${S.tanks.fuel} l of fuel, ${S.tanks.water} l of water`],
    ['Mainsail', m2(S.main.area)],
    ...sails.map((h) => [h.name, m2(h.area)]),
    ['Sail area upwind', m2(up), `main and ${sails[0].name.toLowerCase()}`],
    ['Sail area / displacement', (up / (S.displacement / 1025) ** (2 / 3)).toFixed(1), 'upwind sail area over her volume to the power ⅔'],
    S.engine?.kw >= 1 && ['Engine', `${S.engine.n > 1 ? `${S.engine.n} × ` : ''}${S.engine.kw} kW`],
  ].filter(Boolean);
}

/** Where a speed at a true wind angle falls on the diagram. */
const at = (G, deg, kn) => [G.cx + G.k * kn * Math.sin((deg * Math.PI) / 180), G.cy - G.k * kn * Math.cos((deg * Math.PI) / 180)];
const f = (v) => v.toFixed(1);

/** Draw a boat's polars into an svg: half a disc, the wind from the top, a curve for each wind speed. Returns the points, to find the one pointed at. */
function diagram(svg, P) {
  svg.replaceChildren();
  const top = Math.max(...P.speed.flat()), step = top <= 9 ? 2 : top <= 14 ? 4 : 5, rim = Math.ceil(top / step) * step, G = { cx: 40, cy: 150, k: 132 / rim }, R = 132, pts = [], curves = [];
  const arc = (r, stroke) => el(svg, 'path', { d: `M${G.cx} ${G.cy - r}A${r} ${r} 0 0 1 ${G.cx} ${G.cy + r}`, fill: 'none', stroke });
  for (let v = step; v <= rim; v += step) { arc(G.k * v, v === rim ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.14)'); el(svg, 'text', { x: G.cx - 5, y: G.cy - G.k * v + 3.5, 'text-anchor': 'end' }, v === rim ? `${v} kn` : v); }
  for (const a of [30, 60, 90, 120, 150]) { const [x, y] = at(G, a, rim); el(svg, 'line', { x1: G.cx, y1: G.cy, x2: f(x), y2: f(y), stroke: 'rgba(255,255,255,.14)' }); }
  el(svg, 'line', { x1: G.cx, y1: G.cy - R, x2: G.cx, y2: G.cy + R, stroke: 'rgba(255,255,255,.3)' });
  for (const a of [0, 30, 60, 90, 120, 150, 180]) { const x = G.cx + (R + 5) * Math.sin((a * Math.PI) / 180), y = G.cy - (R + 9) * Math.cos((a * Math.PI) / 180); el(svg, 'text', { x: f(a % 180 ? x : G.cx + 4), y: f(y + 3.5) }, `${a}°`); }
  P.speed.forEach((row, i) => {
    const Q = row.map((v, j) => at(G, TWA[j], v)), g = el(svg, 'g');
    let d = `M${f(Q[0][0])} ${f(Q[0][1])}`;
    for (let j = 0; j < Q.length - 1; j++) {      // a smooth curve through every point
      const a = Q[j - 1] || Q[j], b = Q[j], c = Q[j + 1], e = Q[j + 2] || c;
      d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    }
    el(g, 'path', { d, fill: 'none', stroke: WIND[i], 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    Q.forEach(([x, y], j) => { el(g, 'circle', { cx: f(x), cy: f(y), r: 1.7, fill: WIND[i] }); pts.push({ x, y, i, j }); });
    curves.push(g);
  });
  const ring = el(svg, 'circle', { r: 4.5, fill: 'none', 'stroke-width': 1.5, visibility: 'hidden' });
  return { pts, curves, ring };
}

/**
 * Put the two panes in their window. host: the window; boats: the registry.
 * Returns draw(boat, on): show them for this boat (on) or put them away.
 */
export function mountFigures(host, boats) {
  const polar = el(host, 'aside', { id: 'polar', 'aria-label': 'Her polar diagram' }), stats = el(host, 'aside', { id: 'figures', 'aria-label': 'Her figures' });
  stats.hidden = polar.hidden = true;
  el(stats, 'h2', {}, 'Figures'); const rows = el(stats, 'dl'), src = el(stats, 'p', {}, 'What the simulator sails her on.');
  el(polar, 'h2', {}, 'Polars'); const sub = el(polar, 'p'), svg = el(polar, 'svg', { viewBox: '0 0 212 300', role: 'img' }), key = el(polar, 'div', { class: 'key' }), read = el(polar, 'p', { class: 'read', role: 'status' });
  el(key, 'span', {}, 'Wind'); TWS.forEach((w, i) => { const s = el(key, 'span'); el(s, 'i').style.background = WIND[i]; s.append(i === TWS.length - 1 ? `${w} kn` : w); });
  let D = null, shown = '', now = null;
  const idle = 'Point at a curve for her speed there.';
  const point = (ev) => {
    if (!D) return;
    const r = svg.getBoundingClientRect(), x = ((ev.clientX - r.left) * 212) / r.width, y = ((ev.clientY - r.top) * 300) / r.height;
    let best = null, d2 = 20 * 20;
    for (const p of D.pts) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < d2) { d2 = d; best = p; } }
    D.curves.forEach((g, i) => g.setAttribute('opacity', !best || i === best.i ? 1 : 0.3));
    D.ring.setAttribute('visibility', best ? 'visible' : 'hidden');
    if (!best) { read.textContent = idle; return; }
    D.ring.setAttribute('cx', f(best.x)); D.ring.setAttribute('cy', f(best.y)); D.ring.setAttribute('stroke', WIND[best.i]);
    const sail = now.spec.headsails[now.polars.sail[best.i][best.j]]?.name;
    read.textContent = `${now.polars.speed[best.i][best.j].toFixed(2)} kn in ${TWS[best.i]} kn of wind at ${TWA[best.j]}°${sail ? `, ${sail.toLowerCase()}` : ''}`;
  };
  svg.addEventListener('pointermove', point); svg.addEventListener('pointerdown', point); svg.addEventListener('pointerleave', () => point({ clientX: -1e4, clientY: -1e4 }));
  return function draw(boat, on) {
    const chosen = settings.boatOptions[boat?.id], what = on && boat ? `${boat.id} ${JSON.stringify(chosen || {})}` : '';
    if (what === shown) return; shown = what;
    now = what ? sailingOf(boat.id, boats.find((b) => b.id === boat.id), chosen) : null;
    stats.hidden = !now?.spec; polar.hidden = !now?.polars; D = null;
    if (!now?.spec) return;
    rows.replaceChildren(...figures(now.spec, boat.spec).flatMap(([name, value, note]) => { const dt = el(null, 'dt', {}, name), dd = el(null, 'dd', {}, value); if (note) el(dt, 'small', {}, note); return [dt, dd]; }));
    src.textContent = `What the simulator sails the ${boat.spec.short || boat.spec.name} on.`;
    if (!now.polars) return;
    sub.textContent = 'Boat speed by true wind angle, on flat water under her best headsail.';
    svg.setAttribute('aria-label', `Polar diagram: boat speed against true wind angle from ${TWA[0]}° to ${TWA.at(-1)}°, a curve for each wind speed from ${TWS[0]} to ${TWS.at(-1)} knots; fastest ${Math.max(...now.polars.speed.flat())} knots.`);
    D = diagram(svg, now.polars); read.textContent = idle;
  };
}
