// Gives a boat another finish and added parts (boats/custom.js), once her model is built.
//
// Boats name their materials ('teak', 'cat51-teak', 'j24-nonskid'), so a surface is found by those names on any boat, without
// the boats having to know of this. Materials are shared between boats: the ones changed here are copies of her own. Some boats
// paint many small things from one picture (an "atlas"); those stay as they are.

import * as THREE from 'three';
import { tex, shade, planks, veneer, rng } from './materials.js';
import { buildExtras } from './extras.js';

const NOT = /atlas|paint|print|textiles|cloth|decals|small-parts|fittings|glass|lamp|mirror|mask|hatch|window|curtain|display|screen|table|bedcover/;
const NAMES = [
  ['bottom', /antifoul|bottom/], ['trim', /stripe|hull-band|-boot$|-accent$|coachroof/], ['nonskid', /nonskid|woven-deck|^perf54-deck$/],
  ['teak', /^teak$|-teak$|teak-deck|deck-teak|teak-weathered|platform/], ['sole', /sole/], ['cover', /sail-cover|-cover$|canvas|sprayhood|sail-bag/],
  ['cushion', /cushion-ext|deck-cushion|cockpit-(cushion|upholstery|hide)/], ['upholstery', /upholstery|settee|saloon-hide|plaid|-cushion$/],
  ['wood', /oak|walnut|veneer|joinery|teak-ply|teak-trim/], ['net', /trampoline|^net$|-net$|-tramp$/], ['line', /^rope$|-line$/], ['deck', /^gelcoat|-deck$|-moulding$/],
];
export function roleOf(name = '') { return NOT.test(name) ? null : NAMES.find(([, re]) => re.test(name))?.[0] || null; }

/** The material her topsides are made of, for the paint (sail/look.js): hers to say, a hull's own by its name, or the gelcoat. */
function topsidesOf(model, M) {
  if (model.topsides) return model.topsides; let own = null;
  model.group.traverse((m) => { if (m.isMesh && /^hull-navy$|-hull$/.test(m.material.name)) own = m.material; }); return own || M.gel;
}

/** A picture in greys of what a material has now, so that it takes any colour and keeps its seams and grain. */
function greyed(map) {
  const from = map.image, c = document.createElement('canvas'), w = (c.width = from.width), h = (c.height = from.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(from, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data; let sum = 0, n = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 128) { sum += 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; n++; }
  const mean = Math.max(8, sum / Math.max(1, n));      // the usual tone comes out as white, near enough, and so as the colour asked for
  for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = Math.min(255, (240 * (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2])) / mean);
  g.putImageData(d, 0, 0); 
  const t = new THREE.CanvasTexture(c); for (const k of ['wrapS', 'wrapT', 'colorSpace', 'anisotropy', 'rotation', 'magFilter', 'minFilter', 'flipY', 'channel']) t[k] = map[k];      // not map.clone(): that shares the picture
  t.repeat.copy(map.repeat); t.offset.copy(map.offset); t.center.copy(map.center); return t;
}

const DRAW = {
  planks: (a) => [512, 0.48, 1.6, planks(512, 8, a, shade(a, 0.4), 4, 7, 0.1)],
  veneer: (a) => [512, 1.4, 1.4, veneer(512, a, 11)],
  stripes: (a, b) => [128, 0.16, 0.16, (g, n) => { g.fillStyle = a; g.fillRect(0, 0, n, n); g.fillStyle = b; g.fillRect(0, 0, n / 2, n); }],
  check: (a, b) => [128, 0.2, 0.2, (g, n) => { g.fillStyle = a; g.fillRect(0, 0, n, n); g.globalAlpha = 0.5; g.fillStyle = b; g.fillRect(0, 0, n / 2, n); g.fillRect(0, 0, n, n / 2); g.globalAlpha = 1; }],
  weave: (a) => [64, 0.03, 0.03, (g, n) => { const h = n / 2; g.fillStyle = a; g.fillRect(0, 0, n, n); g.fillStyle = shade(a, 0.8); g.fillRect(0, 0, h, h); g.fillRect(h, h, h, h); }],
  diamond: (a) => [64, 0.05, 0.05, (g, n) => { g.fillStyle = shade(a, 0.86); g.fillRect(0, 0, n, n); g.fillStyle = shade(a, 1.08); g.beginPath(); g.moveTo(n / 2, 4); g.lineTo(n - 14, n / 2); g.lineTo(n / 2, n - 4); g.lineTo(14, n / 2); g.fill(); }],
  carbon: (a) => [64, 0.04, 0.04, (g, n) => { const q = n / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = shade(a, (i + j) % 4 < 2 ? 0.7 : 1.15); g.fillRect(i * q, j * q, q, q); } }],
  camo: (a) => [256, 1.1, 1.1, (g, n) => { const r = rng(5); g.fillStyle = a; g.fillRect(0, 0, n, n); for (let k = 0; k < 30; k++) { g.fillStyle = shade(a, [0.55, 0.75, 1.25][k % 3]); const x = r() * n, y = r() * n, w = 18 + r() * 30, h = 10 + r() * 20, t = r() * 3; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.ellipse(x + dx, y + dy, w, h, t, 0, 7); g.fill(); } } }],
};

/** Give a copy of a material the finish chosen, or (none) what it had. The copy keeps its original in userData.was. */
function wear(m, f) {
  const was = m.userData.was; if (m.userData.drawn) { m.map.dispose(); m.userData.drawn = false; }
  m.map = was.map; m.color.copy(was.color); m.vertexColors = was.vertexColors; m.metalness = was.metalness; m.roughness = was.roughness; m.bumpMap = was.bumpMap; m.normalMap = was.normalMap;
  if (f) {
    const T = f.texture || 'own', a = f.color || toneOf(was);
    if (T === 'own') { if (f.color) { if (was.map?.image) { m.map = greyed(was.map); m.userData.drawn = true; } m.color.set(a); m.vertexColors = false; } }
    else {
      m.bumpMap = m.normalMap = null; m.vertexColors = false;
      if (T === 'plain') { m.map = null; m.color.set(a); if (was.alphaTest) m.map = greyed(was.map), m.userData.drawn = true; }
      else { m.map = tex(...DRAW[T](a, f.color2 || '#f3f2ee')); m.userData.drawn = true; m.color.set(0xffffff); if (T === 'carbon') m.roughness = 0.3; }
    }
  }
  m.needsUpdate = true;
}

/**
 * Dress a model just built with materials M: rec.finish on her surfaces, rec.extras added. sailing: her specification, to fit
 * the parts by. She gets
 *   refinish(finish), refit(extras)   to change them on the spot;
 *   roles                             the surfaces she has, with the colour of each as built: { teak: '#a6733c', ... };
 *   topsides, bottoms, materials      for the paint and the rig in the simulator;
 *   undress()                         frees what was made here.
 */
export function dress(model, M, rec, sailing = null) {
  model.sailing = sailing;
  const top = topsidesOf(model, M), own = new Map(), by = {}, bottoms = [], roles = {};
  const mine = (m) => { let c = own.get(m); if (!c) { c = m.clone(); c.shadowSide = m.shadowSide; c.userData = { ...m.userData, was: m }; own.set(m, c); } return c; };
  model.group.traverse((m) => {
    if (!m.isMesh || m === model.navMesh || !m.material?.name) return; const role = roleOf(m.material.name);
    if (m.material === top && top !== M.gel) return;      // a hull of its own material is the paint's business alone
    if (role === 'bottom') { if (m.material !== M.antifoul) { m.material = mine(m.material); if (!bottoms.includes(m.material)) bottoms.push(m.material); } return; }
    if (!role) return; m.material = mine(m.material); (by[role] ||= new Set()).add(m.material);
  });
  for (const [k, set] of Object.entries(by)) roles[k] = toneOf([...set][0].userData.was);
  const at = (m) => own.get(m) || m;
  Object.assign(model, { roles, bottoms, topsides: at(top), hullTone: toneOf(top), bottomTone: bottoms[0] ? toneOf(bottoms[0].userData.was) : null, materials: { ...M, gel: at(M.gel), gel2: at(M.gel2), canvas: at(M.canvas), nonskid: at(M.nonskid), teak: at(M.teak) }, dressed: true });
  if (model.topsides === top && top !== M.gel) {      // her own hull material: the parts the paint does not reach (a transom) go with it
    const hull = top.clone(); hull.shadowSide = top.shadowSide; model.group.traverse((m) => { if (m.isMesh && m.material === top) m.material = hull; }); model.topsides = hull; if (!top.map && !top.vertexColors) model.hullMat = hull; own.set(top, hull);
  }
  if (!model.hullMat && top === M.gel) transom(model, at(M.gel), at(M.gel2));
  model.refinish = (finish = {}) => { for (const [k, set] of Object.entries(by)) for (const m of set) wear(m, finish[k]); };
  model.refit = (extras = {}) => {
    model.extras?.group.removeFromParent(); model.extras?.dispose(); model.extras = null;
    const X = buildExtras(model, M, extras); if (X) { model.extras = X; model.group.add(X.group); X.swing(model.boomAt || 0); }
    model.group.traverse((m) => { if (m.userData.stock) m.visible = !X?.sheet; });      // her own mainsheet and traveller
    return X;
  };
  model.undress = () => { model.extras?.dispose(); for (const m of own.values()) { if (m.userData.drawn) m.map.dispose(); m.dispose(); } };
  model.refinish(rec.finish); model.refit(rec.extras);
  if (rec.id) model.spec = { ...model.spec, name: rec.name, short: rec.name };
  return model;
}

/** Her transom, where it is of the same gelcoat as the deck: the faces that look aft at the very stern, laid over in the hull's colour (model.hullMat). */
function transom(model, gel, gel2) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), tris = [], last = new Map(); let stern = -Infinity;
  model.group.updateMatrixWorld(true); inv.copy(model.group.matrixWorld).invert(); const moving = new Set(Object.values(model.parts || {}).map((p) => p.group));
  model.group.traverse((m) => {
    if (!m.isMesh || (m.material !== gel && m.material !== gel2)) return; const two = m.material === gel2; for (let p = m.parent; p && p !== model.group; p = p.parent) if (moving.has(p)) return;
    m4.multiplyMatrices(inv, m.matrixWorld); const P = m.geometry.attributes.position;
    for (let i = 0; i + 2 < P.count; i += 3) {
      a.fromBufferAttribute(P, i).applyMatrix4(m4); b.fromBufferAttribute(P, i + 1).applyMatrix4(m4); c.fromBufferAttribute(P, i + 2).applyMatrix4(m4); n.crossVectors(e.subVectors(b, a), c.clone().sub(a)); if (n.lengthSq() < 1e-12) continue; n.normalize();
      const y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3; if ((two ? Math.abs(n.z) : n.z) < 0.6 || y < -0.1 || y > 2.6) continue;
      const k = `${Math.round((a.x + b.x + c.x) / 0.36)}:${Math.round(y / 0.12)}`; tris.push([a.clone(), b.clone(), c.clone(), k, z]); last.set(k, Math.max(last.get(k) ?? -Infinity, z)); if (e.lengthSq() > 0.01) stern = Math.max(stern, z);
    }
  });
  const pos = []; for (const [p, q, r, k, z] of tris) if (z > last.get(k) - 0.12 && z > stern - 0.55) for (const v of [p, q, r]) pos.push(v.x, v.y, v.z); if (!pos.length) return;
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  model.hullMat = new THREE.MeshStandardMaterial({ color: gel.color, roughness: 0.3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); model.hullMat.name = 'transom-paint';
  const mesh = new THREE.Mesh(g, model.hullMat); mesh.name = 'transom-paint'; mesh.receiveShadow = true; mesh.userData.extra = true; model.group.add(mesh);
}

/** The colour of a material as one would call it: its own, or for one with a picture that of the picture as a whole. */
function toneOf(m) {
  if (!m.map?.image) return `#${m.color.getHexString()}`;
  try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(m.map.image, 0, 0, 1, 1); const [r, gr, b, a] = g.getImageData(0, 0, 1, 1).data; return a < 30 ? '#e8e8e4' : `#${[r, gr, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`; } catch { return '#ffffff'; }
}
