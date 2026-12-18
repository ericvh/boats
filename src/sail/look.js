// How a boat looks: the colour of her topsides, boot stripe and bottom, a name and a logo on the hull,
// and her sails' cloth, weight, number, logo and headsail window. Kept in this browser for each boat.
//
// The topsides are painted with a skin laid over the model's own: the outward-facing gelcoat triangles of the
// hull sides, copied, with a canvas for their texture. Each side has its own half of the canvas, so that names
// and logos read the right way from both sides. Logos come from a small built-in set, a picture of your own, or a
// library: a folder or git repository with a library.json listing { "images": [{ "name", "url" }] }.

import * as THREE from 'three';
import { rawBase } from '../boats/imported.js';
import { CLOTHS } from './rig.js';

const KEY = 'boats.look.';
export const HULLS = [['White', '#f3f2ee'], ['Cream', '#ece3cc'], ['Silver', '#b9bec3'], ['Navy', '#1d2c46'], ['Flag blue', '#1f5fa8'], ['Racing green', '#1f4a36'], ['Red', '#a8262a'], ['Black', '#141618']];
export const STRIPES = [['None', null], ['Navy', '#1d2c46'], ['Red', '#b3282d'], ['Teal', '#1c8f8a'], ['Gold', '#d4a03a'], ['White', '#f3f2ee']];
export const BOTTOMS = [['Black', '#14171a'], ['Blue', '#1c3f78'], ['Red', '#8e2522'], ['Copper', '#9c5b34']];
export const DEFAULT = { hull: '#f3f2ee', stripe: null, bottom: '#14171a', name: '', logo: null, logoOn: 'hull', cloth: 'dacron', weight: 'medium', window: false, number: '' };

/** Built-in emblems, drawn here so that the repository carries no pictures. */
const EMBLEMS = {
  Compass: (g, n) => { g.translate(n / 2, n / 2); g.fillStyle = '#c9302c'; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -n * (i % 2 ? 0.28 : 0.46)); g.lineTo(n * 0.07, 0); g.lineTo(-n * 0.07, 0); g.closePath(); g.fillStyle = i % 2 ? '#1d2c46' : '#c9302c'; g.fill(); } g.beginPath(); g.arc(0, 0, n * 0.06, 0, 7); g.fillStyle = '#f0b23c'; g.fill(); },
  Wave: (g, n) => { g.lineWidth = n * 0.07; g.lineCap = 'round'; ['#1f5fa8', '#38a7c4', '#7fd3dd'].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); for (let x = 0; x <= n * 0.9; x += 4) { const y = n * (0.38 + i * 0.16) + Math.sin((x / n) * 9 + i) * n * 0.06; x ? g.lineTo(n * 0.05 + x, y) : g.moveTo(n * 0.05 + x, y); } g.stroke(); }); },
  Star: (g, n) => { g.translate(n / 2, n / 2); g.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.19 : 0.46) * n, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(r * Math.cos(a), r * Math.sin(a)); } g.closePath(); g.fillStyle = '#d4a03a'; g.fill(); g.lineWidth = n * 0.02; g.strokeStyle = '#7a5a16'; g.stroke(); },
  Gull: (g, n) => { g.lineWidth = n * 0.06; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1b2f4a'; g.beginPath(); g.moveTo(n * 0.08, n * 0.45); g.quadraticCurveTo(n * 0.28, n * 0.22, n * 0.5, n * 0.52); g.quadraticCurveTo(n * 0.72, n * 0.22, n * 0.92, n * 0.45); g.stroke(); },
};
function emblem(name) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); EMBLEMS[name](g, 256); return c; }

/** Turn a picture (file, blob or URL) into a canvas no larger than 512 px, kept as a data URL so it can be saved. */
async function picture(src) {
  const blob = src instanceof Blob ? src : await (await fetch(src)).blob();
  const bmp = await createImageBitmap(blob), k = Math.min(1, 512 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

export class Look {
  constructor(app) { this.app = app; this.s = { ...DEFAULT }; this.images = new Map(Object.keys(EMBLEMS).map((k) => [k, null])); this.library = []; }

  /** The logos to choose from: the built-in ones, then the library's, then your own. */
  get logos() { return [...this.images.keys()]; }

  /** A boat has been loaded: read her look and put it on. */
  async load() {
    let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY + this.app.boat.id)); } catch { /* none */ }
    this.s = { ...DEFAULT, ...(saved || {}) };
    if (this.s.mine) await this._own(this.s.mine).catch(() => {});
    this.apply();
  }
  save() { try { localStorage.setItem(KEY + this.app.boat.id, JSON.stringify(this.s)); } catch { /* full or blocked: lasts until the page closes */ } }

  set(changes) { Object.assign(this.s, changes); this.save(); this.apply(); }

  async _image(name) {
    if (!name) return null;
    if (EMBLEMS[name]) return (this.images.get(name) || this.images.set(name, emblem(name)).get(name));
    const known = this.images.get(name); if (known) return known;
    const item = this.library.find((x) => x.name === name); if (!item) return null;
    const c = await picture(item.url); this.images.set(name, c); return c;
  }

  /** A picture of your own (a File from the page): it becomes the logo, and is kept with the look. */
  async upload(file) { const c = await picture(file); this.s.mine = c.toDataURL('image/png'); this.images.set('Mine', c); this.set({ logo: 'Mine' }); }
  async _own(url) { this.images.set('Mine', await picture(url)); }

  /** Read a library: a folder or git repository (github.com/owner/repo/...) holding library.json, or the address of that file. */
  async openLibrary(text) {
    const t = text.trim(), url = /\.json$/i.test(t) ? t : (/github\.com/.test(t) ? rawBase(t) : t.replace(/\/?$/, '/')) + 'library.json';
    const r = await fetch(url); if (!r.ok) throw new Error(`no library.json at ${url} (${r.status})`);
    const list = (await r.json()).images || [];
    this.library = list.filter((x) => x?.name && x?.url).slice(0, 24).map((x) => ({ name: String(x.name).slice(0, 24), url: new URL(x.url, url).href }));
    for (const x of this.library) if (!this.images.has(x.name)) this.images.set(x.name, null);
    return this.library.length;
  }

  async apply() {
    const { model, gear, boat, materials } = this.app, s = this.s, turn = (this.turn = (this.turn || 0) + 1);
    const logo = await this._image(s.logo).catch(() => null); if (turn !== this.turn) return;
    materials.antifoul.color.set(s.bottom);
    this._paint(model, logo);
    gear.restyle({ ...s, logo });
    boat.cloth = CLOTHS[s.cloth]?.lift;
  }

  /** Paint the topsides: build the skin once for each model, then redraw its canvas. */
  _paint(model, logo) {
    const P = (model._paint ||= this._skin(model)); if (!P) return;
    const g = P.canvas.getContext('2d'), W = P.canvas.width, H = P.canvas.height, s = this.s, v = (y) => H * (1 - (y - P.y0) / (P.y1 - P.y0));
    g.fillStyle = s.hull; g.fillRect(0, 0, W, H);
    if (s.stripe) { g.fillStyle = s.stripe; g.fillRect(0, v(0.17), W, v(0.06) - v(0.17)); g.fillRect(0, v(P.y1 - 0.12), W, v(P.y1 - 0.16) - v(P.y1 - 0.12)); }   // boot top and a cove line under the sheer
    const ink = new THREE.Color(s.hull).getHSL({}).l > 0.5 ? '#1b2f4a' : '#f3f2ee';
    for (const side of [1, -1]) { // each side has half the canvas; the bow is to the right on the starboard half and to the left on the port half
      const x = (f) => (side > 0 ? f * 0.5 : 0.5 + (1 - f) * 0.5) * W, mid = v((P.y1 + 0.25) / 2 + 0.05), tall = Math.min(v(0.25) - v(P.y1 - 0.1), H * 0.5);
      if (s.name) { g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = Math.max(10, tall * 0.55); do g.font = `italic 700 ${size}px Georgia, serif`; while (g.measureText(s.name).width > W * 0.12 && --size > 8); g.fillText(s.name, x(0.2), mid); }
      if (logo && s.logoOn !== 'main') { const h = tall * 0.95, w = (h * logo.width) / logo.height; g.drawImage(logo, x(0.76) - w / 2, mid - h / 2, w, h); }
    }
    P.tex.needsUpdate = true;
  }

  /** A skin over the topsides: the outermost, outward-facing gelcoat of the hull sides, from the boot top to the sheer. */
  _skin(model) {
    const gel = this.app.materials.gel, inv = new THREE.Matrix4().copy(model.group.matrixWorld).invert(), m4 = new THREE.Matrix4(), tris = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
    model.group.updateMatrixWorld(true);
    model.group.traverse((m) => {
      if (!m.isMesh || m.material !== gel) return;
      for (let p = m.parent; p && p !== model.group; p = p.parent) if (Object.values(model.parts).some((q) => q.group === p)) return;   // not the boom or the wheels
      m4.multiplyMatrices(inv, m.matrixWorld);
      const G = m.geometry, Pa = G.attributes.position, I = G.index, N = I ? I.count : Pa.count;
      for (let i = 0; i < N; i += 3) {
        a.fromBufferAttribute(Pa, I ? I.getX(i) : i).applyMatrix4(m4); b.fromBufferAttribute(Pa, I ? I.getX(i + 1) : i + 1).applyMatrix4(m4); c.fromBufferAttribute(Pa, I ? I.getX(i + 2) : i + 2).applyMatrix4(m4);
        n.crossVectors(e.subVectors(b, a), c.clone().sub(a)).normalize();
        const t = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3;
        if (Math.abs(n.y) > 0.75 || Math.abs(n.x) < 0.25 || n.x * t <= 0 || y < -0.1) continue;   // the hull sides face outboard
        tris.push([a.clone(), b.clone(), c.clone(), t, y, -(a.z + b.z + c.z) / 3]);
      }
    });
    if (!tris.length) return null;
    // the outermost of them at each station and height: inboard ones are cabin sides, not topsides
    const bin = (sd, s, y) => `${sd}:${Math.round(s / 0.25)}:${Math.round(y / 0.12)}`, out = new Map(), wide = new Map();
    for (const [, , , t, y, s] of tris) { const k = bin(Math.sign(t), s, y); out.set(k, Math.max(out.get(k) ?? 0, Math.abs(t))); const w = `${Math.sign(t)}:${Math.round(s / 0.25)}`; wide.set(w, Math.max(wide.get(w) ?? 0, Math.abs(t))); }
    const keep = tris.filter(([, , , t, y, s]) => Math.abs(t) > out.get(bin(Math.sign(t), s, y)) - 0.08 && Math.abs(t) > 0.8 * wide.get(`${Math.sign(t)}:${Math.round(s / 0.25)}`));
    const L = this.app.model.spec.loa, y0 = 0, y1 = Math.max(...keep.map((k) => Math.max(k[0].y, k[1].y, k[2].y)));
    const pos = [], uv = [];
    for (const [p, q, r, t] of keep) for (const v of [p, q, r]) { const f = Math.min(1, Math.max(0, -v.z / L)); pos.push(v.x, v.y, v.z); uv.push(t > 0 ? f * 0.5 : 0.5 + (1 - f) * 0.5, (v.y - y0) / (y1 - y0)); }
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const canvas = document.createElement('canvas'); canvas.width = 4096; canvas.height = 256;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    mesh.name = 'topside-paint'; mesh.receiveShadow = true; mesh.castShadow = false; model.group.add(mesh);
    return { canvas, tex, mesh, y0, y1 };
  }
}

/** The desktop panel's own controls for the Look page: colours, the name and number, your own picture, a library. */
export function mountLook(el, app) {
  const L = app.look;
  el.innerHTML = `
    <div class="row"><label>Your own colours</label><div class="items"><label class="pick">Topsides <input type="color" data-k="hull"></label><label class="pick">Stripe <input type="color" data-k="stripe"></label><label class="pick">Bottom <input type="color" data-k="bottom"></label></div></div>
    <div class="row"><label for="look-name">Name on the hull</label><div class="items"><input id="look-name" type="text" maxlength="24" placeholder="e.g. Wanderer"></div></div>
    <div class="row"><label for="look-number">Sail number</label><div class="items"><input id="look-number" type="text" maxlength="8" placeholder="e.g. GBR 1234"></div></div>
    <div class="row"><label for="look-file">Your own logo (a picture file)</label><div class="items"><input id="look-file" type="file" accept="image/*"></div></div>
    <form class="row" id="look-lib"><label for="look-url">Logos from a library: a folder or git repository with library.json</label><div class="items"><input id="look-url" type="text" placeholder="github.com/owner/repo/tree/main/logos"><button>Open</button></div></form>
    <p id="look-note" class="note"></p>`;
  const $ = (q) => el.querySelector(q), note = (t) => { $('#look-note').textContent = t; };
  for (const i of el.querySelectorAll('input[type=color]')) i.oninput = () => L.set({ [i.dataset.k]: i.value });
  $('#look-name').onchange = () => L.set({ name: $('#look-name').value.trim() });
  $('#look-number').onchange = () => L.set({ number: $('#look-number').value.trim().toUpperCase() });
  $('#look-file').onchange = async () => { const f = $('#look-file').files[0]; if (!f) return; try { await L.upload(f); note(`${f.name} is the logo now. Choose where it goes above.`); app.changed(); } catch (e) { note(`That picture could not be read: ${e.message}`); } };
  $('#look-lib').onsubmit = async (e) => { e.preventDefault(); note('Opening the library…'); try { const n = await L.openLibrary($('#look-url').value); note(`${n} logo${n === 1 ? '' : 's'} added to the Logo choices.`); app.changed(); } catch (err) { note(`Could not open it: ${err.message}`); } };
  return () => { // show the current look in the fields
    for (const i of el.querySelectorAll('input[type=color]')) if (document.activeElement !== i) i.value = L.s[i.dataset.k] || '#ffffff';
    if (document.activeElement !== $('#look-name')) $('#look-name').value = L.s.name || '';
    if (document.activeElement !== $('#look-number')) $('#look-number').value = L.s.number || '';
  };
}
