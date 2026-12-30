// Things made with three.js on the web page, for the native app to draw: the hazards' views (src/sail/hazards-view.js and its
// friends) build their funnels, monsters and ships as three.js meshes and move them about every frame. Here that code runs as it
// is, on three.js itself with nothing to draw on, and what it has built is read off for the app: which meshes are to be seen,
// where, and in what paint. Props.swift makes a RealityKit mesh of each the first time it is listed, and moves them.
//
// Only what three's own materials draw is listed (MeshStandardMaterial, MeshBasicMaterial). A mesh with a shader of the page's own
// has nothing the app could run: those are left out, and what stands in for them is the caller's business (sim/hazards.js).

import * as THREE from 'three';

/** Numbers for each thing in `items`: the mesh's id and which copy of it this is; its geometry's id and how often that has changed; its material's id;
 *  what it is (1 lit by the scene, 2 its own colour whatever the light); bits (1 coloured point by point, 2 flat faces, 4 seen from both sides, 8 seen through);
 *  how rough; its colour (as three.js keeps it: before the screen's curve) and how solid; and where it is, a matrix, columns first. */
export const STRIDE = 28, MOST = 600;
const _m = new THREE.Matrix4();

export class Props {
  constructor() { this.root = new THREE.Group(); this.items = new Float32Array(STRIDE * MOST); this.geoms = new Map(); this.left = 0; }

  /** Fill `items` with what is to be seen now; returns how many. */
  list() {
    const A = this.items; let n = 0; this.left = 0; this.root.updateMatrixWorld(true);
    const put = (o, copy, M) => {
      const g = o.geometry, mat = Array.isArray(o.material) ? o.material[0] : o.material; if (mat.map && !mat.map.image?.plain) return;      // a picture the app has not got
      if (n >= MOST) { this.left++; return; } const at = n++ * STRIDE, P = g.attributes.position, c = mat.map ? (mat._plain ||= new THREE.Color(mat.map.image.plain)) : mat.color;
      this.geoms.set(g.id, g); A[at] = o.id; A[at + 1] = copy; A[at + 2] = g.id; A[at + 3] = P.version + (g.attributes.normal?.version || 0) + (g.attributes.color?.version || 0); A[at + 4] = mat.id; A[at + 5] = mat.isMeshBasicMaterial ? 2 : 1;
      A[at + 6] = (mat.vertexColors && g.attributes.color ? 1 : 0) + (mat.flatShading ? 2 : 0) + (mat.side === THREE.DoubleSide ? 4 : 0) + (mat.transparent ? 8 : 0); A[at + 7] = mat.roughness ?? 1;
      A[at + 8] = c ? c.r : 1; A[at + 9] = c ? c.g : 1; A[at + 10] = c ? c.b : 1; A[at + 11] = mat.transparent ? mat.opacity : 1; A.set(M.elements, at + 12);
    };
    const walk = (o) => {
      if (!o.visible) return;
      if (o.isMesh && o.geometry?.attributes.position?.count && (o.material?.isMeshStandardMaterial || o.material?.isMeshBasicMaterial) && o.material.visible !== false) {
        if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); put(o, i, _m.premultiply(o.matrixWorld)); } else put(o, 0, o.matrixWorld);
      }
      for (const k of o.children) walk(k);
    };
    walk(this.root); return n;
  }

  /** A geometry listed in `items`, as it is now: its points, their normals, their colours if they have any, and its triangles, or null. */
  geometry(id) {
    const g = this.geoms.get(id); if (!g) return null; if (!g.attributes.normal) g.computeVertexNormals();
    const I = g.index?.array, index = !I ? null : I instanceof Uint32Array ? I : ((g._wide ||= {}).from === I ? g._wide.to : (g._wide = { from: I, to: Uint32Array.from(I) }).to), draw = g.drawRange;
    return { position: g.attributes.position.array, normal: g.attributes.normal.array, color: g.attributes.color?.itemSize === 3 ? g.attributes.color.array : null, index, first: draw.start || 0, count: Number.isFinite(draw.count) ? draw.count : -1 };
  }
}
