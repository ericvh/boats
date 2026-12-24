// The mast coming down, for any boat: the rig is picked out of her finished model, broken off above the boom, laid over the
// side and, once it is cut away, left astern. When it happens is for damage.js.
//
// A boat's model is one mesh per material, made of many pieces laid end to end; Kit.build notes how long each is (userData.runs).
// A piece that stands wholly above the break falls. One that crosses it on the centreline and where the mast is, is the mast
// or something running up it, and is cut in two. Any other that crosses it is a stay or a shroud, gone slack: it is not drawn.

import * as THREE from 'three';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const UP = new THREE.Vector3(0, 1, 0), FALL = 1.9;      // seconds from upright to over the side

/** The triangles of a geometry (from vertex a, n of them) on one side of the break: f(x, y, z) > 0, cut where they cross it. */
function cut(geo, a, n, f, into, edge) {
  const names = into.names, A = names.map((k) => geo.attributes[k]), size = A.map((q) => q.itemSize), read = (i) => A.map((q, k) => { const v = []; for (let c = 0; c < size[k]; c++) v.push(q.array[i * size[k] + c]); return v; });
  const put = (v) => v.forEach((q, k) => into.data[k].push(...q)), mid = (p, q, t) => p.map((v, k) => v.map((c, i) => c + (q[k][i] - c) * t));
  for (let i = a; i + 2 < a + n; i += 3) {
    const V = [read(i), read(i + 1), read(i + 2)], d = V.map((v) => f(...v[0])), out = [];
    for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; if (d[k] > 0) out.push(V[k]); if (d[k] > 0 !== d[m] > 0) { const p = mid(V[k], V[m], d[k] / (d[k] - d[m])); out.push(p); edge?.push(p[0]); } }
    for (let k = 1; k + 1 < out.length; k++) { put(out[0]); put(out[k]); put(out[k + 1]); }
  }
}
/** Where a piece of n vertices from a crosses the height y: the middle of it, and how wide it is there. Null if it does not. */
function across(P, a, n, y) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = a; i + 2 < a + n; i += 3) for (let k = 0; k < 3; k++) { const p = (i + k) * 3, q = (i + ((k + 1) % 3)) * 3, d = P[p + 1] - y, e = P[q + 1] - y; if (d > 0 === e > 0) continue; const t = d / (d - e), x = P[p] + (P[q] - P[p]) * t, z = P[p + 2] + (P[q + 2] - P[p + 2]) * t; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return x1 < x0 ? null : { x: (x0 + x1) / 2, z: (z0 + z1) / 2, wide: Math.max(x1 - x0, z1 - z0) };
}
/** How far aft the mast is at the height y: it rakes. The widest thing there on the centreline, near the foot of the mainsail's luff. */
function mastAt(meshes, y, near) {
  let best = 0.04, z = near; for (const m of meshes) { const P = m.geometry.attributes.position.array; let a = 0; for (const n of m.userData.runs) { let lo = 1e9, hi = -1e9; for (let i = a * 3 + 1; i < (a + n) * 3; i += 3) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i]; } if (lo < y && hi > y) { const q = across(P, a, n, y); if (q && Math.abs(q.x) < 0.1 && Math.abs(q.z - near) < 1.3 && q.wide < 0.9 && q.wide > best) { best = q.wide; z = q.z; } } a += n; } } return z;
}
const pile = (geo) => { const names = ['position', 'normal', 'uv', 'color'].filter((k) => geo.attributes[k]); return { names, size: names.map((k) => geo.attributes[k].itemSize), data: names.map(() => []) }; };
const built = (p) => { const g = new THREE.BufferGeometry(); p.names.forEach((k, i) => g.setAttribute(k, new THREE.Float32BufferAttribute(p.data[i], p.size[i]))); return g; };

export class Wreck {
  constructor(model, gear, spec) { this.model = model; this.gear = gear; this.spec = spec; this.up = null; }

  /** Take the rig out of the model, and lay out the pose it ends up in. */
  _break(boat) {
    const { model, gear, spec: S } = this, M = S.main, yB = boat.damage.stump, ms = M.neck[1], side = boat.damage.mast.side, g = new THREE.Group(), stump = new THREE.Group(), edge = [], meshes = model.group.children.filter((m) => m.isMesh && m.userData.runs), zm = mastAt(meshes, yB, -ms), f = (x, y, z) => y - yB - 0.5 * x - 0.25 * (z - zm);
    this.up = { g, stump, kept: [], geos: [], parts: [] }; let spar = null, best = 0;
    for (const [k, p] of Object.entries(model.parts)) if (k !== 'boom' && p.group.visible && new THREE.Box3().setFromObject(p.group).applyMatrix4(model.group.matrixWorld.clone().invert()).max.y > yB + 1) { p.group.visible = false; this.up.parts.push(p.group); }      // a furled staysail
    for (const m of meshes) {
      const runs = m.userData.runs, G = m.geometry, P = G.attributes.position, top = pile(G), low = pile(G); let a = 0, touched = false;
      for (const n of runs) {
        let y0 = 1e9, y1 = -1e9; for (let i = a * 3; i < (a + n) * 3; i += 3) { const y = P.array[i + 1]; if (y > y1) y1 = y; if (y < y0) y0 = y; }
        if (y1 > yB + 0.1) {
          const at = y0 < yB - 0.1 && across(P.array, a, n, yB), mast = at && Math.abs(at.x) < 0.35 && Math.abs(at.z - zm) < 0.5 && at.wide < 0.9;
          if (!at) cut(G, a, n, () => 1, top); else if (mast) { cut(G, a, n, f, top, edge); cut(G, a, n, (x, y, z) => -f(x, y, z), low); if (at.wide > best) { best = at.wide; spar = m.material; } }
          this.up.kept.push([P, a * 3, P.array.slice(a * 3, (a + n) * 3)]); P.array.fill(-50, a * 3, (a + n) * 3); touched = true;      // out of sight, and no size
        }
        a += n;
      }
      if (touched) P.needsUpdate = true; for (const [p, into] of [[top, g], [low, stump]]) if (p.data[0].length) { const q = new THREE.Mesh(built(p), m.material); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; into.add(q); this.up.geos.push(q.geometry); }
    }
    for (const c of g.children) c.geometry.translate(0, -yB, -zm);
    if (edge.length) { // torn metal standing up round the break
      const xs = edge.map((e) => e[0]), zs = edge.map((e) => e[2]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], rx = Math.max(0.02, (Math.max(...xs) - Math.min(...xs)) / 2 - 0.01), rz = Math.max(0.02, (Math.max(...zs) - Math.min(...zs)) / 2 - 0.01);
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, h = 0.1 + 0.16 * ((i * 0.618) % 1), q = new THREE.Mesh(new THREE.ConeGeometry(0.035, h, 3), spar); const x = mid[0] + Math.cos(a) * rx, z = mid[1] + Math.sin(a) * rz; q.scale.z = 0.35; q.rotation.set(Math.sin(a) * 0.35, -a, -Math.cos(a) * 0.35); q.position.set(x, yB + 0.5 * x + 0.25 * (z - zm) + h * 0.35, z); stump.add(q); this.up.geos.push(q.geometry); }
    }
    // over the lee side and aft, its butt on the side deck and its head under water
    const half = S.mono ? boat.hull.half : S.hull.c + boat.hull.bMax, L = M.head[0] - yB, butt = new THREE.Vector3(side * (half - Math.min(0.7, 0.3 * half)), S.hull.deck + Math.min(0.4, 0.3 * half), -(ms - 0.6)), dir = new THREE.Vector3(side * 0.62, -(butt.y + 1.1) / L, 0.75).normalize(), flat = new THREE.Vector3(-dir.z * -side, 0, -Math.abs(dir.x)).normalize();
    this.pose = { butt, dir, flat, side, L, at: new THREE.Vector3(0, yB, zm), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(dir, flat), dir, flat)) };

    // the mainsail goes with it, and spreads on the water beside it
    if (boat.damage.mast.sail && gear.main.mesh.visible) {
      const sail = gear.main.geometry.toNonIndexed(), p = pile(sail); cut(sail, 0, sail.attributes.position.count, (x, y) => y - yB, p); sail.dispose();
      if (p.data[0].length) { const geo = built(p); geo.translate(0, -yB, -zm); const fly = new THREE.Mesh(geo, gear.main.mesh.material); fly.castShadow = true; fly.frustumCulled = false; g.add(fly); this.up.geos.push(geo); this.up.fly = fly; this.up.flown = geo.attributes.position.array.slice(); }
    }
    // a few of the wires still holding it
    const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.4, metalness: 0.6 }), F = S.fit?.shroud || (S.mono ? [0.93, 1.5, 4.4] : [S.hull.c * 1.12, S.hull.deck + 0.4, ms - 1.7]), lines = (this.up.lines = new THREE.Group()), end = (k) => butt.clone().addScaledVector(dir, L * k);
    for (const [from, to] of [[new THREE.Vector3(side * F[0], Math.min(F[1], S.hull.deck + 0.5), -F[2]), end(0.45)], [new THREE.Vector3(-side * F[0], Math.min(F[1], S.hull.deck + 0.5), -F[2]), end(0.2)], [new THREE.Vector3(0, yB - 0.2, zm), end(0.12)]]) { const d = to.clone().sub(from), q = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, d.length(), 5), steel); q.position.copy(from).addScaledVector(d, 0.5); q.quaternion.setFromUnitVectors(UP, d.normalize()); lines.add(q); this.up.geos.push(q.geometry); }
    gear.group.add(g, stump, lines); this.off = new THREE.Vector3(); this.t = 0;
  }

  _mend() {
    const u = this.up; if (!u) return; for (const [P, a, was] of u.kept) { P.array.set(was, a); P.needsUpdate = true; } for (const q of [u.g, u.stump, u.lines]) this.gear.group.remove(q); for (const q of u.geos) q.dispose(); for (const q of u.parts) q.visible = true; this.up = null;
  }

  update(dt, boat) {
    const D = boat.damage.mast; if (!D) { this._mend(); return; } if (this.up && this.was !== D) this._mend(); this.was = D; if (!this.up) this._break(boat);
    const u = this.up, p = this.pose, k = clamp(D.t / FALL, 0, 1), turn = k * k, slide = ease((D.t - 0.45 * FALL) / (0.75 * FALL)), gone = D.cut >= 1; this.t += dt;
    u.g.visible = D.gone < 14; u.lines.visible = D.t > FALL * 1.2 && !gone; if (!u.g.visible) return;
    if (gone) { this.off.x -= boat.v[0] * dt * 0.8; this.off.z -= boat.v[2] * dt; this.off.x += p.side * 0.25 * dt; this.off.y = -0.04 * D.gone * D.gone; }
    u.g.position.lerpVectors(p.at, p.butt, slide).add(this.off); u.g.quaternion.identity().slerp(p.q, turn); if (k >= 1 && !gone) u.g.position.y += 0.05 * Math.sin(this.t * 1.7);
    if (u.fly) { // it flies from the mast while that falls, then settles on the water
      const P = u.fly.geometry.attributes.position, W = u.flown, wet = ease((D.t - FALL * 0.6) / 1.6); for (let i = 0; i < W.length; i += 3) {
        const x = W[i], y = W[i + 1], z = W[i + 2], h = p.butt.y + p.dir.y * y, out = clamp(z / 1.1, 0, 1), want = Math.min(h, 0.06 + 0.1 * Math.sin(this.t * 1.6 + z * 1.4 + y * 0.8)), down = (h - want) * out * wet;      // h: how high its luff lies there
        P.array[i] = x * (1 - 0.85 * wet) - down * (_x.set(1, 0, 0).applyQuaternion(p.q).y > 0 ? 1 : -1); P.array[i + 1] = y; P.array[i + 2] = z;
      }
      P.needsUpdate = true; u.fly.geometry.computeVertexNormals();
    }
  }
  dispose() { this._mend(); }
}
const _x = new THREE.Vector3();
