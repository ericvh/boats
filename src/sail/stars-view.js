// The bonus stars of a race (stars.js) as you see them: gold, turning over the water, each under a faint shaft of light
// that shows where it is from far off. One that has been taken shrinks away, and grows again when it is back.

import * as THREE from 'three';
import { MOST } from './stars.js';
import { HAZARDS } from './hazards.js';

const HIGH = 2.6, R = 1.5, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** The outline of a star with five points, on any canvas or shape. */
export function starPath(g, x, y, r) { for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, q = k % 2 ? r * 0.45 : r; g[k ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); }
/** Draw the stars there are on a chart. put: from a place on the water to the canvas. */
export function chartStars(g, stars, put, r) { if (!stars?.on) return; for (const [, x, z] of stars.out) { const [a, b] = put(x, z); g.beginPath(); starPath(g, a, b, r); g.fillStyle = '#ffc61a'; g.fill(); g.strokeStyle = '#7a4b00'; g.lineWidth = r * 0.16; g.stroke(); } }

export class StarView {
  constructor(app) {
    this.app = app; this.t = 0; this.size = new Float32Array(MOST); this._w = {}; const g = (this.group = new THREE.Group()); g.name = 'stars'; g.visible = false; app.chart.group.add(g);
    const shape = new THREE.Shape(); starPath(shape, 0, 0, R); const solid = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 2 }).translate(0, 0, -0.11).rotateX(Math.PI);
    this.gold = new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xffa200, emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.3 }); this.light = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const many = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MOST); m.frustumCulled = false; m.raycast = () => {}; g.add(m); return m; }; this.stars = many(solid, this.gold); this.shafts = many(new THREE.CylinderGeometry(0.35, 0.35, 34, 8, 1, true).translate(0, 17, 0), this.light);
  }
  /** On the page, for as long as she holds something: what it is, and a button that sends it. In a headset the Race page and the instruments say so. */
  _badge() {
    const { app } = this, S = app.stars, at = (this.at ||= document.getElementById('star')), kind = S?.on && S.sailing && (S.has || S.pending?.gift)?.kind, T = kind && S.has ? S.next : null, title = kind ? `★ You hold ${HAZARDS[kind].a}` : '', text = !kind ? '' : S.pending ? `On its way to ${app.together.called(S.pending.to)}` : T ? 'The Race page has the other boats.' : S.nobody, key = `${title}|${text}|${T?.id}|${T?.name}`;
    if (key === this.key) return; this.key = key; at.hidden = !kind; if (!kind) return at.replaceChildren(); const el = (tag, t) => Object.assign(document.createElement(tag), { textContent: t }), send = T && el('button', `Send to ${T.name} (Enter)`); if (send) send.onclick = () => { S.send(T.id); app.changed(); }; at.replaceChildren(...[el('b', title), send, el('span', text)].filter(Boolean));
  }
  update(dt) {
    this._badge(); const { app, size } = this, S = app.stars, race = app.race.view; this.group.visible = !!S?.on && !!race && !app.race.over; if (!this.group.visible) return size.fill(0);
    this.t += dt; const now = app.net.now(), lv = app.tide.level, bright = app.sky.bright; this.light.opacity = 0.05 + 0.17 * bright; this.gold.emissiveIntensity = 0.35 + 0.35 * bright; this.stars.count = this.shafts.count = S.spots.length;
    for (let i = 0; i < S.spots.length; i++) {
      const there = S.taken[i] <= now ? 1 : 0; size[i] += Math.max(-dt * 3, Math.min(dt * 1.5, there - size[i])); const k = Math.max(1e-4, size[i]), [x, z] = S.at(i), y = app.wx.water(x, z, this._w).h + lv;
      this.stars.setMatrixAt(i, _m.compose(_p.set(x, y + HIGH + 0.25 * Math.sin(this.t * 1.7 + i), z), _q.setFromAxisAngle(UP, this.t * 1.4 + i), _s.setScalar(k))); this.shafts.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.identity(), _s.set(k, k, k)));
    }
    this.stars.instanceMatrix.needsUpdate = this.shafts.instanceMatrix.needsUpdate = true;
  }
}
