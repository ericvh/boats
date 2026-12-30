// The landmarks drawn: one mesh for all that stands on the chart, its windows lit at night, and the lamps of its lighthouses.
// landmarks.js lays them out and says what a boat can hit; this puts them in the scene and on the plotters.

import * as THREE from 'three';
import { Lamps } from './lights.js';
import { groundAt } from './isles.js';
import { layOut, setsNear, Ground, airDraft } from './landmarks.js';

/** How dark it is, 0 to 1: how brightly the windows shine. */
const night = { value: 0 };
let mat = null;
/** One material for all of them. The windows are worked out from where on a wall a spot is; far off, where they would only flicker, they run together. */
function material() {
  if (mat) return mat; mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float win; varying float vWin; varying vec3 vAt, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin = win; vAt = position; vN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vWin; varying vec3 vAt, vN; uniform float uNight; vec3 lampLight = vec3(0.0);
      float roll(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vWin > 0.5 && abs(vN.y) < 0.6) {
        vec2 q = vec2(dot(vAt.xz, normalize(vec2(-vN.z, vN.x) + 1e-5)) / 3.4, vAt.y / 3.8), f = fract(q), wide = max(fwidth(q), 1e-4); float all = smoothstep(0.3, 0.9, max(wide.x, wide.y)), full = vWin > 1.5 ? 0.86 : 0.45;
        float pane = mix(step(0.5 - full * 0.5, f.x) * step(f.x, 0.5 + full * 0.5) * step(vWin > 1.5 ? 0.12 : 0.3, f.y), full * 0.8, all), one = roll(floor(q) + floor(vN.xz * 7.0) * 13.0), lit = mix(step(0.62, one) * (0.5 + one * 0.5), 0.15 + 0.1 * roll(floor(vAt.xz / 40.0)), all);
        diffuseColor.rgb *= mix(1.0, vWin > 1.5 ? 0.62 : 0.42, pane); lampLight = vec3(1.0, 0.78, 0.5) * pane * lit * uNight * 0.6;
      }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampLight;');
  };
  return mat;
}

const data = new Map();
/** The tall buildings of a set, from its file: [[height, from, x, z, ...]], or none if it cannot be had. */
const blocksOf = (id) => { if (!data.has(id)) data.set(id, fetch(new URL(`./landmarks/${id}.json`, import.meta.url)).then((r) => (r.ok ? r.json() : null)).then((d) => d?.blocks || null).catch(() => { data.delete(id); return null; })); return data.get(id); };

export class Landmarks {
  constructor(app, small) { this.app = app; this.small = small; this.ground = new Ground(); this.names = []; this.bridges = []; this.mesh = null; this.lamps = null; this.turn = 0; this.t = 0; }

  /** Put up what stands on a chart. p: a Place (place.js), or null for the made-up islands. known: the sets of landmarks/sets.js as well. things: the visitor's own (designs.js). */
  async show(p, known = true, things = []) {
    const turn = ++this.turn; this.clear(); const host = p ? p.group : this.app.chart.islands, place = p || { ground: groundAt };
    const sets = p && known ? await Promise.all(setsNear(p.lat, p.lon).map(async (s) => ({ ...s, blocks: s.blocks ? await blocksOf(s.id) : null }))) : []; if (turn !== this.turn || (!sets.length && !things.length)) return;
    const L = layOut(place, sets, things, { light: this.small }), B = L.build; if (!B.pos.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3)); g.setAttribute('win', new THREE.Float32BufferAttribute(B.win, 1));
    this.mesh = new THREE.Mesh(g, material()); this.mesh.name = 'landmarks'; this.mesh.raycast = () => {}; host.add(this.mesh); this.host = host;
    if (B.lamps.length) { this.lamps = new Lamps(B.lamps.map((l) => ({ ...l, on: 0, lit: l.on }))); host.add(this.lamps.mesh); }
    this.ground = L.ground; this.names = L.names; this.bridges = L.bridges; this.app.changed?.();
  }
  clear() { for (const m of [this.mesh, this.lamps?.mesh]) if (m) { this.host?.remove(m); m.geometry.dispose(); } this.mesh = this.lamps = null; this.ground = new Ground(); this.names = []; this.bridges = []; }

  /** How high a boat's rig reaches: for the menu, which has no other way to ask. */
  air(spec) { return airDraft(spec); }

  /** Each frame: the windows come on as it gets dark, and the lighthouses flash. */
  update(dt) {
    const sky = this.app.sky, t = (this.t += dt); night.value = Math.min(1, Math.max(0, 1.15 - sky.bright * 2.2)); const L = this.lamps; if (!L) return; L.mesh.visible = !!sky.lampsDue; if (!sky.lampsDue) return;
    L.list.forEach((l, i) => { if (!l.flash) return L.set(i, l.lit); const u = t % l.flash[0], k = Math.floor(u / 1.6), v = u % 1.6; L.set(i, k < l.flash[1] && v < 0.7 ? Math.sin((v / 0.7) * Math.PI) * l.lit : 0); });
  }

  /** On a chart: the bridges as lines, and what has a name as a dot with it beside. put: from the water to the canvas; seen(x, y): is that on it? u: the size of things. */
  chart(g, put, seen, u = 1, most = 9) {
    g.save(); g.lineJoin = 'round'; g.strokeStyle = '#4b4f55'; g.lineWidth = 3 * u; for (const b of this.bridges) { g.beginPath(); b.line.forEach(([x, z], i) => { const q = put(x, z); if (i) g.lineTo(...q); else g.moveTo(...q); }); g.stroke(); }
    let n = 0; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `600 ${11 * u}px -apple-system, "Segoe UI", sans-serif`;
    for (const q of this.names) { const [x, y] = put(q.x, q.z); if (!seen(x, y)) continue; g.fillStyle = q.kind === 'lighthouse' || q.kind === 'screwpile' ? '#b0188a' : '#2b2f36'; g.beginPath(); g.arc(x, y, 2.6 * u, 0, 7); g.fill(); if (++n > most) continue; const text = q.clear ? `${q.text}, ${Math.round(q.clear)} m` : q.text; g.lineWidth = 3 * u; g.strokeStyle = 'rgba(255,255,255,.8)'; g.strokeText(text, x + 5 * u, y); g.fillText(text, x + 5 * u, y); }
    g.restore();
  }
}
