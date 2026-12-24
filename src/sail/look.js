// How a boat looks: the colour of her topsides, boot stripe and bottom, a name and a logo on the hull,
// and her sails' cloth, weight, number, logo and headsail window. Kept in this browser for each boat.
//
// The topsides are painted with a skin laid over the model's own: the outward-facing gelcoat triangles of the
// hull sides, copied, with a canvas for their texture. Each side has its own half of the canvas, so that names
// and logos read the right way from both sides. Logos come from a small built-in set, a picture of your own, or a
// library: a folder or git repository with a library.json listing { "images": [{ "name", "url" }] }.
//
// The name and logo find their own clear spot on the topsides, off the windows, or go where they are put. A look can
// be kept as a design: saved in this browser under a name, downloaded as a file to share, and opened again from that
// file or from a library's "designs": [{ "name", "boat", "url" }] (or the design itself in place of "url").

import { logoOf, logoArt, loadLogos } from './logos.js';
import * as THREE from 'three';
import { rawBase } from '../boats/imported.js';
import { BOATS } from '../boats/registry.js';
import { CLOTHS, CUTS } from './rig.js';

const NO_ROOM = 'This browser has no room left to keep this look, or does not allow it: it lasts until the page closes. Download it, or forget an old design.';
const KEY = 'boats.look.', DESIGNS = 'boats.designs', KIND = 'boats.look';
export const HULLS = [['White', '#f3f2ee'], ['Cream', '#ece3cc'], ['Silver', '#b9bec3'], ['Navy', '#1d2c46'], ['Flag blue', '#1f5fa8'], ['Racing green', '#1f4a36'], ['Red', '#a8262a'], ['Black', '#141618']];
export const STRIPES = [['None', null], ['Navy', '#1d2c46'], ['Red', '#b3282d'], ['Teal', '#1c8f8a'], ['Gold', '#d4a03a'], ['White', '#f3f2ee']];
export const BOTTOMS = [['Black', '#14171a'], ['Blue', '#1c3f78'], ['Red', '#8e2522'], ['Copper', '#9c5b34']];
export const DEFAULT = { hull: '#f3f2ee', stripe: null, bottom: '#14171a', name: '', logo: null, logoOn: 'hull', cloth: 'dacron', weight: 'medium', window: false, number: '', numberK: 1, nameAt: null, logoAt: null,
  skin: null, skinColor: '#1f5fa8', decals: [], sails: null, kite: null };      // set in the walkthrough's customizer (customize.js): a pattern on the topsides and its colour, decals, and the sails' own colours

/** A look as read from a file, a library or storage: only what a look holds, each in its own form. */
export function cleanLook(x) {
  const o = { ...DEFAULT }, col = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined), txt = (v, n) => (typeof v === 'string' ? v.slice(0, n) : undefined);
  const at = (v) => (v && [v.f, v.v].every((q) => Number.isFinite(q)) ? { f: Math.min(0.98, Math.max(0.02, v.f)), v: Math.min(0.95, Math.max(0.05, v.v)), k: Math.min(3, Math.max(0.2, Number.isFinite(v.k) ? v.k : 1)) } : null);
  if (!x || typeof x !== 'object') return o;
  o.hull = col(x.hull) ?? o.hull; o.stripe = x.stripe === null ? null : col(x.stripe) ?? o.stripe; o.bottom = col(x.bottom) ?? o.bottom;
  o.name = txt(x.name, 24) ?? ''; o.number = txt(x.number, 8) ?? ''; o.numberK = Number.isFinite(x.numberK) ? Math.min(2.5, Math.max(0.4, x.numberK)) : 1; o.logo = txt(x.logo, 24) || null;
  o.logoOn = ['hull', 'main', 'both'].includes(x.logoOn) ? x.logoOn : 'hull'; o.cloth = CLOTHS[x.cloth] ? x.cloth : 'dacron';
  o.weight = ['light', 'medium', 'heavy'].includes(x.weight) ? x.weight : 'medium'; o.window = !!x.window;
  o.nameAt = at(x.nameAt); o.logoAt = at(x.logoAt);
  o.skin = Object.hasOwn(SKINS, String(x.skin)) ? x.skin : null; o.skinColor = col(x.skinColor) ?? o.skinColor;
  o.decals = (Array.isArray(x.decals) ? x.decals : []).filter((d) => d && (Object.hasOwn(DECALS, String(d.art)) || logoOf(d.art) || d.art === 'Text' || d.art === 'Mine')).slice(0, DECALS_MOST).map((d) => ({ art: d.art, color: col(d.color) ?? '#1d2c46', on: DECAL_ON.some(([k]) => k === d.on) ? d.on : 'hull', side: ['both', 'port', 'starboard'].includes(d.side) ? d.side : 'both', ...(d.art === 'Text' ? { text: txt(d.text, 20) ?? '' } : {}), ...(logoOf(d.art) && d.mono === true ? { mono: true } : {}), ...(Number.isFinite(d.r) && d.r ? { r: Math.max(-180, Math.min(180, Math.round(d.r))) } : {}), ...(at(d) || { f: 0.5, v: 0.5, k: 1 }) }));
  const suit = (c) => (c && typeof c === 'object' && col(c.a) && col(c.b) ? { a: c.a, b: c.b, cut: Object.hasOwn(CUTS, String(c.cut)) ? c.cut : 'plain' } : null); o.sails = suit(x.sails); o.kite = suit(x.kite);
  if (typeof x.mine === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(x.mine) && x.mine.length < 1.5e6) o.mine = x.mine;
  return o;
}

/** Built-in emblems, drawn here so that the repository carries no pictures. */
const EMBLEMS = {
  Compass: (g, n) => { g.translate(n / 2, n / 2); g.fillStyle = '#c9302c'; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -n * (i % 2 ? 0.28 : 0.46)); g.lineTo(n * 0.07, 0); g.lineTo(-n * 0.07, 0); g.closePath(); g.fillStyle = i % 2 ? '#1d2c46' : '#c9302c'; g.fill(); } g.beginPath(); g.arc(0, 0, n * 0.06, 0, 7); g.fillStyle = '#f0b23c'; g.fill(); },
  Wave: (g, n) => { g.lineWidth = n * 0.07; g.lineCap = 'round'; ['#1f5fa8', '#38a7c4', '#7fd3dd'].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); for (let x = 0; x <= n * 0.9; x += 4) { const y = n * (0.38 + i * 0.16) + Math.sin((x / n) * 9 + i) * n * 0.06; x ? g.lineTo(n * 0.05 + x, y) : g.moveTo(n * 0.05 + x, y); } g.stroke(); }); },
  Star: (g, n) => { g.translate(n / 2, n / 2); g.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.19 : 0.46) * n, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(r * Math.cos(a), r * Math.sin(a)); } g.closePath(); g.fillStyle = '#d4a03a'; g.fill(); g.lineWidth = n * 0.02; g.strokeStyle = '#7a5a16'; g.stroke(); },
  Gull: (g, n) => { g.lineWidth = n * 0.06; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1b2f4a'; g.beginPath(); g.moveTo(n * 0.08, n * 0.45); g.quadraticCurveTo(n * 0.28, n * 0.22, n * 0.5, n * 0.52); g.quadraticCurveTo(n * 0.72, n * 0.22, n * 0.92, n * 0.45); g.stroke(); },
};

/** Patterns for the topsides, drawn over their colour in a second one: (g, W, H, a) with the stern at the left, the bow at the right and the sheer at the top; a: px along for each px up. */
export const SKINS = {
  Sheer: (g, W, H) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H * 0.62); g.quadraticCurveTo(W * 0.45, H * 0.3, 0, H * 0.34); g.fill(); },
  Bands: (g, W, H) => { g.fillRect(0, H * 0.22, W, H * 0.2); g.fillRect(0, H * 0.48, W, H * 0.07); },
  Fade: (g, W, H) => { const c = g.fillStyle, G = g.createLinearGradient(W * 0.1, 0, W * 0.95, 0); G.addColorStop(0, c); G.addColorStop(1, `${c}00`); g.fillStyle = G; g.fillRect(0, 0, W, H); },
  Slash: (g, W, H, a) => { for (const [x, w] of [[0.5, 0.13], [0.66, 0.045], [0.73, 0.02]]) { g.beginPath(); g.moveTo(W * x, H); g.lineTo(W * (x + w), H); g.lineTo(W * (x + w) + H * a * 1.1, 0); g.lineTo(W * x + H * a * 1.1, 0); g.fill(); } },
  Waves: (g, W, H) => { for (const [y, k, al] of [[0.42, 9, 0.35], [0.56, 7, 0.6], [0.72, 11, 1]]) { g.globalAlpha = al; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (y + 0.09 * Math.sin((x / W) * k * 6.283) + 0.03 * Math.sin((x / W) * k * 15))); g.lineTo(W, H); g.fill(); } g.globalAlpha = 1; },
  Flames: (g, W, H) => { const tongues = [[0.3, 0.2], [0.42, 0.42], [0.22, 0.6], [0.38, 0.8], [0.5, 0.95]]; g.beginPath(); g.moveTo(W, 0); let y0 = 0; tongues.forEach(([x, y], i) => { const y1 = (y + (tongues[i + 1]?.[1] ?? 1)) / 2; g.bezierCurveTo(W * 0.8, H * y0, W * (x + 0.25), H * (y - 0.13), W * x, H * y); g.bezierCurveTo(W * (x + 0.2), H * (y + 0.02), W * 0.62, H * (y1 - 0.02), W * 0.78, H * y1); y0 = y1; }); g.lineTo(W, H); g.fill(); },
  Checks: (g, W, H, a) => { const n = 4, h = H / 8, w = h * a, x0 = W * 0.62; for (let j = 0; j < 8; j++) for (let x = x0, i = 0; x < W; x += w, i++) if ((i + j) % 2 && (x - x0) / (W - x0) > ((j * 37) % 10) / 14) g.fillRect(x, j * h, w + 0.5, h); void n; },
  Camouflage: (g, W, H, a) => { let q = 7; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 110; i++) { g.globalAlpha = 0.35 + 0.65 * (i % 2); g.beginPath(); g.ellipse(r() * W, r() * H, H * a * (0.12 + r() * 0.3), H * (0.05 + r() * 0.14), r() * 0.5 - 0.25, 0, 7); g.fill(); } g.globalAlpha = 1; },
};
/** Decals in one colour, drawn on a square of side n. */
const star = (g, x, y, r, k = 0.42) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * k : r, t = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(x + q * Math.cos(t), y + q * Math.sin(t)); } g.closePath(); g.fill(); };
export const DECALS = {
  Star: (g, n) => star(g, n / 2, n / 2, n * 0.48),
  Anchor: (g, n) => { g.lineWidth = n * 0.09; g.lineCap = 'round'; g.beginPath(); g.arc(n / 2, n * 0.16, n * 0.09, 0, 7); g.moveTo(n / 2, n * 0.27); g.lineTo(n / 2, n * 0.9); g.moveTo(n * 0.33, n * 0.38); g.lineTo(n * 0.67, n * 0.38); g.moveTo(n * 0.14, n * 0.58); g.quadraticCurveTo(n * 0.2, n * 0.9, n / 2, n * 0.9); g.quadraticCurveTo(n * 0.8, n * 0.9, n * 0.86, n * 0.58); g.stroke(); },
  Shark: (g, n) => { g.beginPath(); g.moveTo(0, n * 0.3); g.quadraticCurveTo(n * 0.6, n * 0.32, n, n * 0.14); g.quadraticCurveTo(n * 0.86, n * 0.66, 0, n * 0.8); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { const x = (i * n) / 8; for (const [y, d] of [[0.27 - i * 0.012, 0.19], [0.83 - i * 0.055, -0.19]]) { g.beginPath(); g.moveTo(x, n * y); g.lineTo(x + n / 8, n * y); g.lineTo(x + n / 16, n * (y + d)); g.fill(); } } g.restore(); },
  Bolt: (g, n) => { g.beginPath(); for (const [x, y] of [[0.6, 0.02], [0.18, 0.56], [0.46, 0.56], [0.36, 0.98], [0.82, 0.4], [0.54, 0.4]]) g.lineTo(n * x, n * y); g.closePath(); g.fill(); },
  Dolphin: (g, n) => { g.beginPath(); g.moveTo(n * 0.98, n * 0.56); g.quadraticCurveTo(n * 0.86, n * 0.3, n * 0.6, n * 0.26); g.quadraticCurveTo(n * 0.52, n * 0.1, n * 0.38, n * 0.12); g.quadraticCurveTo(n * 0.46, n * 0.2, n * 0.44, n * 0.29); g.quadraticCurveTo(n * 0.2, n * 0.38, n * 0.12, n * 0.66); g.lineTo(n * 0.0, n * 0.82); g.quadraticCurveTo(n * 0.1, n * 0.78, n * 0.15, n * 0.8); g.quadraticCurveTo(n * 0.2, n * 0.86, n * 0.26, n * 0.92); g.quadraticCurveTo(n * 0.27, n * 0.78, n * 0.21, n * 0.7); g.quadraticCurveTo(n * 0.36, n * 0.5, n * 0.6, n * 0.52); g.quadraticCurveTo(n * 0.58, n * 0.62, n * 0.5, n * 0.7); g.quadraticCurveTo(n * 0.66, n * 0.66, n * 0.72, n * 0.54); g.quadraticCurveTo(n * 0.86, n * 0.54, n * 0.98, n * 0.56); g.fill(); },
  Palm: (g, n) => { g.lineWidth = n * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(n * 0.42, n * 0.98); g.quadraticCurveTo(n * 0.44, n * 0.6, n * 0.56, n * 0.34); g.stroke(); for (const [x, y] of [[0.1, 0.4], [0.2, 0.12], [0.56, 0.02], [0.9, 0.14], [0.98, 0.46]]) { g.beginPath(); g.moveTo(n * 0.56, n * 0.34); g.quadraticCurveTo(n * (0.56 + (x - 0.56) * 0.5), n * (Math.min(y, 0.34) - 0.1), n * x, n * y); g.quadraticCurveTo(n * (0.56 + (x - 0.56) * 0.5), n * (Math.min(y, 0.34) + 0.06), n * 0.56, n * 0.34); g.fill(); } },
  Rose: (g, n) => { g.save(); g.translate(n / 2, n / 2); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); const r = n * (i % 2 ? 0.48 : 0.3); g.beginPath(); g.moveTo(0, -r); g.lineTo(n * 0.075, -n * 0.075); g.lineTo(0, 0); g.lineTo(-n * 0.075, -n * 0.075); g.fill(); } g.restore(); },
  Stripes: (g, n) => { for (let i = 0; i < 3; i++) { g.beginPath(); const x = i * n * 0.28; g.moveTo(x, n); g.lineTo(x + n * 0.16, n); g.lineTo(x + n * 0.42, 0); g.lineTo(x + n * 0.26, 0); g.fill(); } },
};
export const DECAL_ON = [['hull', 'Hull'], ['main', 'Mainsail'], ['head', 'Headsail'], ['kite', 'Spinnaker']], DECALS_MOST = 8;
/** A decal as a picture. own: the visitor's, for 'Mine'. Null when there is nothing to draw. */
export function decalArt(d, own) {
  if (d.art === 'Mine') return own || null; const l = logoOf(d.art);
  if (l) { const pic = logoArt(l); if (!pic || !d.mono) return pic || null; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = pic.width; c.height = pic.height; g.drawImage(pic, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = d.color; g.fillRect(0, 0, c.width, c.height); return c; }
  const c = document.createElement('canvas'), g = c.getContext('2d');
  if (d.art === 'Text') { if (!d.text) return null; const font = 'italic 800 110px "Segoe UI", -apple-system, Roboto, sans-serif'; g.font = font; c.width = Math.ceil(g.measureText(d.text).width) + 24; c.height = 140; g.font = font; g.textBaseline = 'middle'; g.fillStyle = d.color; g.fillText(d.text, 12, 74); return c; }
  c.width = c.height = 256; g.fillStyle = g.strokeStyle = d.color; DECALS[d.art](g, 256); return c;
}
function emblem(name) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); EMBLEMS[name](g, 256); return c; }

/** Turn a picture (file, blob or URL) into a canvas no larger than 512 px, kept as a data URL so it can be saved. */
export async function picture(src) {
  const blob = src instanceof Blob ? src : await (await fetch(src)).blob();
  const bmp = await createImageBitmap(blob), k = Math.min(1, 512 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

/** What is left of a triangle above the height y, as triangles. */
function cutBelow(P, y) {
  const out = []; for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3]; if (p.y >= y) out.push(p); if ((p.y >= y) !== (q.y >= y)) out.push(p.clone().lerp(q, (y - p.y) / (q.y - p.y))); }
  return out.length < 3 ? [] : out.slice(2).map((v, i) => [out[0], out[i + 1], v]);
}

export class Look {
  constructor(app) { this.app = app; this.s = { ...DEFAULT }; this.images = new Map(Object.keys(EMBLEMS).map((k) => [k, null])); this.library = []; this.shared = []; this.armed = null; this.note = ''; }

  /** The logos to choose from: the built-in ones, then the library's, then your own. */
  get logos() { return [...this.images.keys()]; }

  /** A boat has been loaded: read her look and put it on. */
  async load() {
    let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY + this.app.boat.id)); } catch { /* none */ }
    this.s = cleanLook(saved); this.armed = null;
    if (this.s.mine) await this._own(this.s.mine).catch(() => {});
    this.apply();
  }
  /** Keep the look in this browser. If it will not take it, say so, once for each time it goes wrong. */
  save() {
    try { localStorage.setItem(KEY + this.app.boat.id, JSON.stringify(this.s)); if (this.unkept) this.note = ''; this.unkept = false; }
    catch { this.note = NO_ROOM; if (!this.unkept) this.app.tell?.(NO_ROOM, 10, 1); this.unkept = true; }
  }

  /** Put a whole look on without keeping it. */
  async put(s) { this.s = s; this.images.delete('Mine'); if (s.mine) await this._own(s.mine).catch(() => {}); return this.apply(); }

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
  /** A picture of your own for decals: kept with the look, without making it the logo. */
  async own(file) { const c = await picture(file); this.s.mine = c.toDataURL('image/png'); this.images.set('Mine', c); }
  async _own(url) { this.images.set('Mine', await picture(url)); }

  /** Read a library: a folder or git repository (github.com/owner/repo/...) holding library.json, or the address of that file. */
  async openLibrary(text) {
    const t = text.trim(), url = /\.json$/i.test(t) ? t : (/github\.com/.test(t) ? rawBase(t) : t.replace(/\/?$/, '/')) + 'library.json';
    const r = await fetch(url); if (!r.ok) throw new Error(`no library.json at ${url} (${r.status})`);
    const lib = await r.json(), list = lib.images || [];
    this.library = list.filter((x) => x?.name && x?.url).slice(0, 24).map((x) => ({ name: String(x.name).slice(0, 24), url: new URL(x.url, url).href }));
    for (const x of this.library) if (!this.images.has(x.name)) this.images.set(x.name, null);
    // designs shared in the library: fetched when used
    this.shared = (lib.designs || []).filter((x) => x?.name && x?.boat && (x.url || x.look)).slice(0, 24).map((x) => ({ id: 'lib:' + x.name, name: String(x.name).slice(0, 32), boat: String(x.boat), look: x.look, url: x.url && new URL(x.url, url).href, shared: true }));
    return this.library.length;
  }

  // ------------------------------------------------------------------ placing the name and logo by hand

  /** Where the name or logo is now (as painted on starboard, else port), for nudging from. */
  _at(what) { const p = this.app.model._paint?.placed?.[what]; return this.s[what + 'At'] || p?.[1] || p?.[-1] || { f: what === 'name' ? 0.2 : 0.76, v: 0.5, k: 1 }; }
  /** Move the name or logo by a step along (df) or up (dv) the hull, or grow it (dk, a factor). It then stays where put. */
  nudge(what, df = 0, dv = 0, dk = 1) {
    const a = this._at(what);
    this.set({ [what + 'At']: { f: Math.min(0.98, Math.max(0.02, a.f + df)), v: Math.min(0.95, Math.max(0.05, a.v + dv)), k: Math.min(3, Math.max(0.2, (a.k ?? 1) * dk)) } });
  }
  /** Let the name or logo find its own clear spot again. */
  auto(what) { this.set({ [what + 'At']: null }); this.note = ''; }
  /** Point at the hull to put the name or logo there: the next click or pinch on the topsides. */
  arm(what) { this.armed = this.armed === what ? null : what; this.note = this.armed ? `Now click or pinch the hull where the ${what} should go.` : ''; }
  /** Where a ray meets the painted topsides: { f along from the stern, v up }, or null. */
  where(ray) { const P = this.app.model._paint, hit = P && ray.intersectObject(P.mesh, false)[0]; if (!hit?.uv) return null; const u = hit.uv.x; return { f: u < 0.5 ? u * 2 : 1 - (u - 0.5) * 2, v: hit.uv.y, side: u < 0.5 ? 1 : -1, far: hit.distance }; }
  /** A click or pinch while armed: put the name or logo where the ray meets the topsides. True if it was ours to take. */
  pick(ray) {
    const what = this.armed, P = this.app.model._paint; if (!what || !P) return false;
    const at = this.where(ray);
    if (!at) { this.note = `That missed the hull. Click or pinch the topsides where the ${what} should go.`; this.app.changed?.(); return true; }
    this.armed = null; this.note = `The ${what} is where you put it. "Find a clear spot" lets it choose again.`;
    this.set({ [what + 'At']: { f: at.f, v: at.v, k: this._at(what).k ?? 1 } }); this.app.changed?.();
    return true;
  }

  // ------------------------------------------------------------------ designs: looks kept under a name, to use again or share

  /** Every design kept in this browser: [{ id, name, boat, look, at }]. */
  designs() { try { return JSON.parse(localStorage.getItem(DESIGNS)) || []; } catch { return []; } }
  _keep(list) { localStorage.setItem(DESIGNS, JSON.stringify(list)); }
  /** The look as it can travel: a logo from a library or file goes with it as a picture. */
  async _portable() {
    const s = { ...this.s }; delete s.mine;
    if (s.logo && !EMBLEMS[s.logo]) { const c = await this._image(s.logo).catch(() => null); if (c) { s.mine = s.logo === 'Mine' && this.s.mine ? this.s.mine : c.toDataURL('image/png'); s.logo = 'Mine'; } else s.logo = null; }
    if (!s.mine && this.s.mine && s.decals.some((d) => d.art === 'Mine')) s.mine = this.s.mine;
    return s;
  }
  /** Keep the boat's look as a design. Throws if this browser has no room for it. */
  async saveDesign(name) {
    const list = this.designs(), boat = this.app.boat.id, n = list.filter((d) => d.boat === boat).length + 1;
    const d = { id: Date.now().toString(36), name: (name || this.s.name || `${this.app.model.spec.short} design ${n}`).slice(0, 32), boat, look: await this._portable(), at: new Date().toISOString() };
    try { this._keep([...list, d]); } catch { throw new Error('this browser has no room left for it: download it as a file instead, or forget an old design'); }
    return d;
  }
  forget(id) { this._keep(this.designs().filter((d) => d.id !== id)); }
  /** Put a design on: changes boat first if it was made for another. */
  async use(d) {
    if (!d.look && d.url) { const r = await fetch(d.url); if (!r.ok) throw new Error(`could not fetch it (${r.status})`); const x = await r.json(); d = { ...d, look: x.look ?? x }; }
    if (d.boat !== this.app.boat.id) { if (!this.app.load) throw new Error(`it is for the ${d.boat}`); if (!(await this.app.load(d.boat))) throw new Error(`the ${d.boat} could not be loaded`); }
    this.s = cleanLook(d.look); this.images.delete('Mine'); if (this.s.mine) await this._own(this.s.mine).catch(() => {});
    this.save(); await this.apply(); this.app.changed?.();
  }
  /** A design as a file to keep or send: the look, the boat it is for, and its own logo. */
  async download(d) {
    d ||= { name: this.s.name || `${this.app.model.spec.short} design`, boat: this.app.boat.id, look: await this._portable() };
    const blob = new Blob([JSON.stringify({ kind: KIND, version: 1, name: d.name, boat: d.boat, look: d.look }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${(d.name || 'design').replace(/[^\w-]+/g, '-').toLowerCase()}.${d.boat}.boat.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  /** A design from a file (or its text): kept in this browser, and returned. */
  async importDesign(file) {
    const x = JSON.parse(typeof file === 'string' ? file : await file.text());
    if (x?.kind !== KIND || !x.boat || !x.look) throw new Error('that is not a boat design file');
    const d = { id: Date.now().toString(36), name: String(x.name || 'Design').slice(0, 32), boat: String(x.boat).slice(0, 40), look: cleanLook(x.look), at: new Date().toISOString() };
    this._keep([...this.designs(), d]); return d;
  }

  async apply() {
    const { model, gear, boat, materials } = this.app, s = this.s, turn = (this.turn = (this.turn || 0) + 1);
    const logo = await this._image(s.logo).catch(() => null), own = s.decals.some((d) => d.art === 'Mine') ? this.images.get('Mine') : null; if (s.decals.length) await loadLogos(s.decals.map((d) => d.art)); if (turn !== this.turn) return;
    materials.antifoul.color.set(s.bottom); for (const m of model.bottoms || []) m.color.set(s.bottom); model.hullMat?.color.set(s.hull);
    this._paint(model, logo, own);
    gear.restyle({ ...s, logo, art: s.decals.map((d) => (d.on === 'hull' ? null : decalArt(d, own))) });
    boat.cloth = CLOTHS[s.cloth]?.lift;
  }

  /**
   * Paint the topsides: build the skin once for each model, then redraw its canvas.
   * The name and the logo go where they are put (`nameAt`, `logoAt`: { f along the hull from the stern, v up the
   * topsides, k size }) or, left to themselves, in the clear spot nearest their usual place: never over a window,
   * portlight or fitting in the topsides, and smaller if no spot is big enough.
   */
  _paint(model, logo, own = null) {
    const P = (model._paint ||= this._skin(model)); if (!P) return;
    const g = P.canvas.getContext('2d'), W = P.canvas.width, H = P.canvas.height, s = this.s, v = (y) => H * (1 - (y - P.y0) / (P.y1 - P.y0));
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = s.hull; g.fillRect(0, 0, W, H);
    const halves = (fn, sides = [1, -1]) => { for (const side of sides) { g.save(); g.beginPath(); g.rect(side > 0 ? 0 : W / 2, 0, W / 2, H); g.clip(); if (side < 0) g.translate(W, 0), g.scale(-1, 1); fn(side); g.restore(); } };      // each side by itself, drawn with the stern at the left
    if (s.skin) halves(() => { g.fillStyle = g.strokeStyle = s.skinColor; SKINS[s.skin](g, W / 2, H, P.aspect); });
    if (s.stripe) { g.fillStyle = s.stripe; g.fillRect(0, v(0.17), W, v(0.06) - v(0.17)); g.fillRect(0, v(P.y1 - 0.12), W, v(P.y1 - 0.16) - v(P.y1 - 0.12)); }   // boot top and a cove line under the sheer
    const ink = new THREE.Color(s.hull).getHSL({}).l > 0.5 ? '#1b2f4a' : '#f3f2ee';
    const tall = Math.min(v(0.25) - v(P.y1 - 0.1), H * 0.5), mid = v((P.y1 + 0.25) / 2 + 0.05), a = P.aspect;   // a: canvas px across for each px up, for true proportions on the hull
    P.placed = { name: {}, logo: {} }; P.items = [];      // items: what the customizer can take hold of, each { what, sides, f, v, w, h } as parts of the hull's length and height
    const taken = { 1: [], [-1]: [] };   // each side has half the canvas; the bow is to the right on the starboard half and to the left on the port half
    if (s.name) {
      g.font = `italic 700 100px Georgia, serif`; const per = (g.measureText(s.name).width * a) / 100;   // width for each px of type
      let size = Math.max(10, tall * 0.55); if (size * per > W * 0.12) size = (W * 0.12) / per;
      for (const at of this._spots(P, 'name', s.nameAt, { f: 0.2, y: mid }, (k) => [size * k * per, size * k * 1.15], taken)) {
        g.save(); g.translate(at.x, at.y); g.scale(a, 1); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 700 ${size * at.k}px Georgia, serif`; g.fillText(s.name, 0, 0); g.restore();
        const side = at.x < W / 2 ? 1 : -1; P.items.push({ what: 'name', sides: [side], f: side > 0 ? (2 * at.x) / W : 2 - (2 * at.x) / W, v: 1 - at.y / H, k: at.k, w: (2 * size * at.k * per) / W, h: (size * at.k * 1.15) / H });
      }
    }
    if (logo && s.logoOn !== 'main') {
      const h = tall * 0.95, w = (h * logo.width * a) / logo.height;
      for (const at of this._spots(P, 'logo', s.logoAt, { f: 0.76, y: mid }, (k) => [w * k, h * k], taken)) g.drawImage(logo, at.x - (w * at.k) / 2, at.y - (h * at.k) / 2, w * at.k, h * at.k);
    }
    for (const d of s.decals) {
      const c = d.on === 'hull' && decalArt(d, own); if (!c) continue; const h = tall * 0.95 * d.k, w = (h * c.width * a) / c.height, reads = d.art === 'Text' || d.art === 'Mine' || d.art[0] === '@';      // words read from both sides; a picture looks towards the bow on both
      halves((side) => { g.translate((d.f * W) / 2, H * (1 - d.v)); g.scale(a, 1); g.rotate((-(d.r || 0) * Math.PI) / 180); if (reads && side < 0) g.scale(-1, 1); g.drawImage(c, -w / a / 2, -h / 2, w / a, h); }, { both: [1, -1], starboard: [1], port: [-1] }[d.side]);
      P.items.push({ what: s.decals.indexOf(d), sides: { both: [1, -1], starboard: [1], port: [-1] }[d.side], f: d.f, v: d.v, w: (2 * w) / W, h: h / H });
    }
    P.tex.needsUpdate = true;
  }

  /**
   * Where to put a name or logo whose box at size k is box(k) = [w, h] px, on each side: where it was put by hand, or
   * the nearest spot to `usual` that is clear (on the topsides, off windows and fittings, off what is already there),
   * shrinking it in steps if need be. The same spot on both sides if there is one; if not, each side its own.
   * Notes the spots in P.placed and the boxes in `taken`; returns where to draw, { x, y, k } for each side that has room.
   */
  _spots(P, what, put, usual, box, taken) {
    const W = P.canvas.width, H = P.canvas.height, X = (side, f) => (side > 0 ? f * 0.5 : 0.5 + (1 - f) * 0.5) * W, n = H / (P.y1 - P.y0);   // n: px to the metre, up the topsides
    const done = (side, f, y, k, auto) => { const [w, h] = box(k), x = X(side, f); taken[side].push([x - w / 2, y - h / 2, x + w / 2, y + h / 2]); P.placed[what][side] = { f, v: 1 - y / H, k, auto }; return { x, y, k }; };
    if (put) return [1, -1].map((side) => done(side, put.f, H * (1 - put.v), put.k ?? 1, false));
    const clear = (side, f, y, w, h) => {
      const x0 = X(side, f) - w / 2, x1 = x0 + w, y0 = y - h / 2, y1 = y0 + h;
      if (x0 < 0 || y0 < 0 || x1 > W || y1 > H || taken[side].some(([a, b, c, d]) => x0 < c && x1 > a && y0 < d && y1 > b)) return false;
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) if (!P.free(x0 + (w * i) / 6, y0 + (h * j) / 3)) return false;
      return true;
    };
    const search = (sides, least = 0.4) => {
      for (let k = 1; k > least; k *= 0.88) {
        const [w, h] = box(k); let best = null;
        for (let f = 0.03; f <= 0.97; f += 0.01) for (let y = h / 2; y <= H - h / 2; y += 4) {
          const cost = Math.abs(f - usual.f) * P.L + (1.5 * Math.abs(y - usual.y)) / n; if (best && cost >= best.cost) continue;
          if (sides.every((side) => clear(side, f, y, w, h))) best = { f, y, k, cost };
        }
        if (best) return best;
      }
      return null;
    };
    const both = search([1, -1], 0.75);   // matching sides, unless that would cost much of its size
    if (both) return [1, -1].map((side) => done(side, both.f, both.y, both.k, true));
    return [1, -1].flatMap((side) => { const b = search([side]); return b ? [done(side, b.f, b.y, b.k, true)] : []; });   // no room on one side: left off it
  }

  /** A skin over the topsides: the outermost, outward-facing gelcoat of the hull sides, from the boot top to the sheer. */
  _skin(model) {
    const gel = model.topsides || this.app.materials.gel, inv = new THREE.Matrix4().copy(model.group.matrixWorld).invert(), m4 = new THREE.Matrix4(), tris = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
    model.group.updateMatrixWorld(true);
    model.group.traverse((m) => {
      if (!m.isMesh || m.material !== gel) return;
      for (let p = m.parent; p && p !== model.group; p = p.parent) if (Object.values(model.parts).some((q) => q.group === p)) return;   // not the boom or the wheels
      m4.multiplyMatrices(inv, m.matrixWorld); const flip = m4.determinant() < 0 ? -1 : 1;   // a mirrored mesh winds its triangles the other way
      const G = m.geometry, Pa = G.attributes.position, I = G.index, N = I ? I.count : Pa.count;
      for (let i = 0; i < N; i += 3) {
        a.fromBufferAttribute(Pa, I ? I.getX(i) : i).applyMatrix4(m4); b.fromBufferAttribute(Pa, I ? I.getX(i + 1) : i + 1).applyMatrix4(m4); c.fromBufferAttribute(Pa, I ? I.getX(i + 2) : i + 2).applyMatrix4(m4);
        n.crossVectors(e.subVectors(b, a), c.clone().sub(a)).multiplyScalar(flip).normalize();
        const t = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3;
        const flat = Math.max(a.y, b.y, c.y) < 0.45 && n.y < 0 ? 0.95 : 0.75;   // near the water a round bilge or a flat run aft faces mostly down
        if (Math.abs(n.y) > flat || Math.abs(n.x) < 0.12 || n.x * t <= 0 || Math.max(a.y, b.y, c.y) < 0) continue;   // the hull sides face outboard (at a fine bow, mostly forward)
        const lean = Math.min(0.5, 0.25 * Math.abs(n.z / n.x) + 0.06 * Math.abs(n.y / n.x));   // how far she narrows across one of the bins below: a lot at a full bow
        for (const [p, q, w] of y < -0.1 ? cutBelow([a, b, c], -0.1) : [[a, b, c]]) tris.push([p.clone(), q.clone(), w.clone(), (p.x + q.x + w.x) / 3, (p.y + q.y + w.y) / 3, -(p.z + q.z + w.z) / 3, lean]);
      }
    });
    if (!tris.length) return null;
    // the outermost of them at each station and height: inboard ones are cabin sides, not topsides
    const bin = (sd, s, y) => `${sd}:${Math.round(s / 0.25)}:${Math.round(y / 0.06)}`, out = new Map(), wide = new Map();
    for (const [, , , t, y, s] of tris) { const k = bin(Math.sign(t), s, y); out.set(k, Math.max(out.get(k) ?? 0, Math.abs(t))); const w = `${Math.sign(t)}:${Math.round(s / 0.25)}`; wide.set(w, Math.max(wide.get(w) ?? 0, Math.abs(t))); }
    // ... and no further inboard than the hull side below them: a cabin side stands back from the sheer under it, while a fine bow is narrow all the way down
    const under = new Map();
    for (const k of [...out.keys()].sort((p, q) => +p.split(':')[2] - +q.split(':')[2])) { const [sd, st, yb] = k.split(':'), w = `${sd}:${st}`; under.set(k, under.get(w) ?? 0); under.set(w, Math.max(under.get(w) ?? 0, out.get(k))); void yb; }
    const keep = tris.filter(([, , , t, y, s, lean]) => { const k = bin(Math.sign(t), s, y); return Math.abs(t) > out.get(k) - 0.1 - lean && Math.abs(t) > under.get(k) - 0.12 - lean; });
    const L = this.app.model.spec.loa, y0 = 0, y1 = Math.max(...keep.map((k) => Math.max(k[0].y, k[1].y, k[2].y)));
    const W = 4096, H = 256, U = (t, s) => { const f = Math.min(1, Math.max(0, s / L)); return t > 0 ? f * 0.5 : 0.5 + (1 - f) * 0.5; }, Vf = (y) => (y - y0) / (y1 - y0);
    const pos = [], uv = [];
    for (const [p, q, r, t] of keep) for (const v of [p, q, r]) { pos.push(v.x, v.y, v.z); uv.push(U(t, -v.z), Vf(v.y)); }
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    mesh.name = 'topside-paint'; mesh.receiveShadow = true; mesh.castShadow = false; model.group.add(mesh);
    return { canvas, tex, mesh, y0, y1, L, aspect: ((W / 2) / L) / (H / (y1 - y0)), free: this._clear(model, mesh, keep, out, wide, bin, { W, H, U, Vf, y0, y1, L }) };
  }

  /**
   * Where paint may carry a name or logo: the topside skin, less anything else in the hull side (windows, portlights,
   * vents, fittings: whatever faces outboard within a few centimetres of the skin or fills a hole in it), with a
   * margin of 6 cm round each. Returns free(x, y) in canvas px.
   */
  _clear(model, paint, keep, out, wide, bin, { W, H, U, Vf, y0, y1, L }) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const px = ([p, q, r], t) => [p, q, r].map((v) => [U(t, -v.z) * W, (1 - Vf(v.y)) * H]);
    const tri = (P) => { g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[1]); g.lineTo(...P[2]); g.closePath(); };
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
    for (const k of keep) { tri(px(k, k[3])); g.fill(); g.stroke(); }   // the paintable skin (the stroke closes hairline gaps between triangles)
    const gel = model.topsides || this.app.materials.gel, inv = new THREE.Matrix4().copy(model.group.matrixWorld).invert(), m4 = new THREE.Matrix4();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();
    g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineJoin = 'round'; g.lineWidth = 2 * 0.06 * ((W / 2) / L + H / (y1 - y0)) / 2;
    model.group.traverse((m) => {
      if (!m.isMesh || m === paint || m.material === gel || !m.visible || m.userData.extra) return;
      for (let p = m.parent; p && p !== model.group; p = p.parent) if (Object.values(model.parts).some((q) => q.group === p)) return;   // the boom, the wheels: they move
      m4.multiplyMatrices(inv, m.matrixWorld); const flip = m4.determinant() < 0 ? -1 : 1;   // a mirrored mesh winds its triangles the other way
      const two = m.material.side === THREE.DoubleSide;   // which way it faces says nothing: it counts only where it stands proud of the skin
      const G = m.geometry, Pa = G.attributes.position, I = G.index, N = I ? I.count : Pa.count;
      for (let i = 0; i < N; i += 3) {
        a.fromBufferAttribute(Pa, I ? I.getX(i) : i).applyMatrix4(m4); b.fromBufferAttribute(Pa, I ? I.getX(i + 1) : i + 1).applyMatrix4(m4); d.fromBufferAttribute(Pa, I ? I.getX(i + 2) : i + 2).applyMatrix4(m4);
        const t = (a.x + b.x + d.x) / 3, y = (a.y + b.y + d.y) / 3, s = -(a.z + b.z + d.z) / 3;
        if (y < y0 - 0.05 || y > y1 + 0.05) continue;
        const skin = out.get(bin(Math.sign(t), s, y)), hole = 0.92 * (wide.get(`${Math.sign(t)}:${Math.round(s / 0.25)}`) ?? Infinity);
        if (Math.abs(t) < (skin != null ? skin - (two ? -0.002 : 0.015) : hole)) continue;   // behind the painted skin (its lining, what is inside) or well inboard of a hole in it
        n.crossVectors(e.subVectors(b, a), f.subVectors(d, a)).multiplyScalar(flip); if (n.lengthSq() < 1e-12) continue; n.normalize();
        if (Math.abs(n.x) < 0.2 || n.x * t <= 0) continue;   // faces outboard
        tri(px([a, b, d], t)); g.fill(); g.stroke();
      }
    });
    const px8 = g.getImageData(0, 0, W, H).data;
    return (x, y) => { const i = (Math.min(H - 1, Math.max(0, y | 0)) * W + Math.min(W - 1, Math.max(0, x | 0))) * 4; return px8[i] > 128; };
  }
}

/** The desktop panel's own controls for the Look page: colours, the name and number, your own picture, a library, designs. */
export function mountLook(el, app) {
  const L = app.look, boatName = (id) => BOATS.find((b) => b.id === id)?.name || id;
  el.innerHTML = `
    <div class="row"><label>Your own colours</label><div class="items"><label class="pick">Topsides <input type="color" data-k="hull"></label><label class="pick">Stripe <input type="color" data-k="stripe"></label><label class="pick">Bottom <input type="color" data-k="bottom"></label></div></div>
    <div class="row"><label for="look-name">Name on the hull</label><div class="items"><input id="look-name" type="text" maxlength="24" placeholder="e.g. Wanderer"></div></div>
    <div class="row"><label for="look-number">Sail number</label><div class="items"><input id="look-number" type="text" maxlength="8" placeholder="e.g. GBR 1234"></div></div>
    <div class="row"><label for="look-file">Your own logo (a picture file)</label><div class="items"><input id="look-file" type="file" accept="image/*"></div></div>
    <form class="row" id="look-lib"><label for="look-url">Logos and designs from a library: a folder or git repository with library.json</label><div class="items"><input id="look-url" type="text" placeholder="github.com/owner/repo/tree/main/logos"><button>Open</button></div></form>
    <p id="look-note" class="note"></p>
    <form class="row" id="look-save"><label for="look-dname">Designs: keep this look to use again, or download it to share</label><div class="items"><input id="look-dname" type="text" maxlength="32" placeholder="Design name"><button>Save</button><button type="button" id="look-dl">Download</button></div></form>
    <div id="look-designs"></div>
    <div class="row"><label for="look-import">Open a design file</label><div class="items"><input id="look-import" type="file" accept=".json,application/json"></div></div>`;
  const $ = (q) => el.querySelector(q), note = (t) => { $('#look-note').textContent = t; };
  for (const i of el.querySelectorAll('input[type=color]')) i.oninput = () => L.set({ [i.dataset.k]: i.value });
  $('#look-name').onchange = () => L.set({ name: $('#look-name').value.trim() });
  $('#look-number').onchange = () => L.set({ number: $('#look-number').value.trim().toUpperCase() });
  $('#look-file').onchange = async () => { const f = $('#look-file').files[0]; if (!f) return; try { await L.upload(f); note(`${f.name} is the logo now. Choose where it goes above.`); app.changed(); } catch (e) { note(`That picture could not be read: ${e.message}`); } };
  $('#look-lib').onsubmit = async (e) => { e.preventDefault(); note('Opening the library…'); try { const n = await L.openLibrary($('#look-url').value), m = L.shared.length; note(`${n} logo${n === 1 ? '' : 's'} added to the Logo choices${m ? `, and ${m} design${m === 1 ? '' : 's'} below` : ''}.`); app.changed(); } catch (err) { note(`Could not open it: ${err.message}`); } };
  $('#look-save').onsubmit = async (e) => { e.preventDefault(); try { const d = await L.saveDesign($('#look-dname').value.trim()); $('#look-dname').value = ''; note(`Saved as “${d.name}”.`); app.changed(); } catch (err) { note(`Not saved: ${err.message}`); } };
  $('#look-dl').onclick = () => L.download();
  $('#look-import').onchange = async () => { const f = $('#look-import').files[0]; if (!f) return; try { const d = await L.importDesign(f); note(`“${d.name}”, for the ${boatName(d.boat)}, is in your designs.`); app.changed(); } catch (err) { note(`That file could not be opened: ${err.message}`); } $('#look-import').value = ''; };
  const act = async (fn, done) => { try { await fn(); if (done) note(done); } catch (err) { note(`That did not work: ${err.message}`); } app.changed(); };
  let shown = '';
  return () => { // show the current look in the fields, and the designs
    for (const i of el.querySelectorAll('input[type=color]')) if (document.activeElement !== i) i.value = L.s[i.dataset.k] || '#ffffff';
    if (document.activeElement !== $('#look-name')) $('#look-name').value = L.s.name || '';
    if (document.activeElement !== $('#look-number')) $('#look-number').value = L.s.number || '';
    if (L.note && $('#look-note').textContent !== L.note) note(L.note);
    const list = [...L.designs(), ...L.shared], key = JSON.stringify(list.map((d) => [d.id, d.name, d.boat]));
    if (key === shown) return; shown = key;
    const box = $('#look-designs'); box.innerHTML = '';
    for (const d of list) {
      const row = document.createElement('div'); row.className = 'row design';
      const here = d.boat === app.boat.id, label = document.createElement('label'); label.textContent = `${d.name}${d.shared ? ' (library)' : ''}${here ? '' : ` · ${boatName(d.boat)}`}`;
      const items = document.createElement('div'); items.className = 'items';
      const btn = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; items.append(b); };
      btn(here ? 'Use' : 'Use (changes boat)', () => act(() => L.use(d), `“${d.name}” is on.`));
      if (!d.shared) { btn('Download', () => L.download(d)); btn('Forget', () => act(() => L.forget(d.id), `“${d.name}” is forgotten.`)); }
      row.append(label, items); box.append(row);
    }
  };
}
