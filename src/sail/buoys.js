// A club's buoys where they lie (coursecard.js), on the chart of a real place: there whether or not you race. The
// club's own are yellow with a letter, the channel buoys white with an orange band and a number. Racing round one of
// the club's courses, the moving buoy A is where that course has it, and the signal boat sits on the starting mark.

import * as THREE from 'three';
import { CLUBS, clubAt, clubCourse } from './coursecard.js';

const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 20);
const BODY = lathe([[0, -0.6], [0.8, -0.55], [0.95, 0], [0.92, 1.9], [0.7, 2.25], [0, 2.35]]);

function label(text, club) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = club ? '#f4c81c' : '#f3f3ef'; g.fillRect(0, 0, 512, 128); if (!club) { g.fillStyle = '#ef6a1a'; g.fillRect(0, 0, 512, 18); g.fillRect(0, 110, 512, 18); }
  g.fillStyle = '#111'; g.font = '800 84px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [85, 256, 427]) g.fillText(text, x, 67);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Buoys {
  constructor(app) { this.app = app; this.group = new THREE.Group(); this.group.name = 'club buoys'; app.chart.group.add(this.group); this.club = null; this.list = []; this._w = { h: 0, u: 0, w: 0 }; }

  /** Put out the buoys of the club on this chart, if there is one (null: none). A buoy charted in water too shallow here is moved to the nearest that is not. */
  set(place) {
    for (const o of this.list) { this.group.remove(o.mesh); o.mesh.traverse((m) => { if (m.geometry !== BODY) m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); } this.list = [];
    this.club = clubAt(place); if (!this.club) return; const C = CLUBS[this.club], depth = this.app.race.depthAt;
    const white = new THREE.MeshStandardMaterial({ color: 0xf3f3ef, roughness: 0.5 }), yellow = new THREE.MeshStandardMaterial({ color: 0xf4c81c, roughness: 0.5 });
    for (const [name, [lat, lon]] of Object.entries(C.marks)) {
      const club = /^[A-Z]/.test(name), text = /^A[ANS]$/.test(name) ? 'A' : name, at = this._water(place.toXZ(lat, lon), depth), mesh = new THREE.Group();
      const body = new THREE.Mesh(BODY, club ? yellow : white), band = new THREE.Mesh(new THREE.CylinderGeometry(0.935, 0.95, 0.8, 24, 1, true), new THREE.MeshStandardMaterial({ map: label(text, club), roughness: 0.6 }));
      band.position.y = 1.05; mesh.add(body, band); mesh.traverse((m) => { m.raycast = () => {}; }); mesh.name = `buoy ${name}`; this.group.add(mesh);
      this.list.push({ name, text, club, at, mesh, moves: text === 'A' && name !== 'AA' });
    }
  }
  _water(q, depth) {
    if (depth(...q) >= 3) return q;
    for (let r = 15; r <= 600; r += 15) for (let k = 0; k < 24; k++) { const a = (k / 24) * 2 * Math.PI, p = [q[0] + r * Math.cos(a), q[1] + r * Math.sin(a)]; if (depth(...p) >= 3) return p; }
    return q;
  }
  /** Where a club course's marks lie, and its lines: start, where the signal boat anchors; finish, where a finish line of its own lies, or null. startAt, finishAt: '' (the card's), a buoy's name, or '@x,z' dropped on the chart. */
  forCourse(card, startAt = '', finishAt = '') {
    const K = clubCourse(card); if (!K || K.club !== this.club) return null; const at = Object.fromEntries(this.list.map((o) => [o.name, o.at]));
    const spot = (v) => (!v ? null : v[0] === '@' ? v.slice(1).split(',').map(Number) : at[v] ? [...at[v]] : null);
    return { marks: { ...at, A: at[K.a] }, start: spot(startAt) || at[CLUBS[this.club].start], finish: spot(finishAt) };
  }
  /** The buoys a line may be laid at: their names, the club's first. */
  get names() { return this.list.map((o) => o.name).filter((n) => !/^A[NS]$/.test(n)); }
  /** The buoys as they are just now, for the plotter: [{ text, at }], A only where it is. */
  get shown() { return this.list.filter((o) => o.mesh.visible).map((o) => ({ text: o.text, at: o.at, name: o.name })); }

  update(dt) {
    if (!this.list.length) return; const app = this.app, R = app.race, C = R.on ? R.course : null, K = C?.fixed ? clubCourse(C.card) : null, a = K ? K.a : 'AA', start = CLUBS[this.club].start, lv = app.tide.level, wx = app.wx, [bx, , bz] = app.boat.p;
    for (const o of this.list) {
      const m = o.mesh; m.visible = (o.text !== 'A' || o.name === a) && !(K && o.name === start); if (!m.visible) continue;
      const far = Math.hypot(o.at[0] - bx, o.at[1] - bz); if (far > 4000) { m.position.set(o.at[0], lv, o.at[1]); m.rotation.set(0, 0, 0); continue; }
      const w = wx.water(o.at[0], o.at[1], this._w); m.position.set(o.at[0], w.h + lv, o.at[1]); m.rotation.set(w.u * 0.12, 0, -w.w * 0.12);
    }
  }
}
