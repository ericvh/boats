// Keeps the sea out of hulls whose cabin soles lie below the waterline.
//
// The sea is one opaque sheet at y = 0, so it would otherwise show inside such
// a cabin. A boat can list its "dry" waterplane outlines (boat.dry, polygons of
// [t, s] points just inside the hull at the waterline); the viewer then draws
// invisible depth-only patches over them after the boat and before the sea.
// (The technique comes from the Xquisite X5 Plus model.)

import * as THREE from 'three';

export function addSeaMask(boat) {
  if (!boat.dry || !boat.dry.length) return;
  for (const m of boat.group.children) if (m.material && !m.material.transparent && m.renderOrder === 0) m.renderOrder = -2;
  const mat = new THREE.MeshBasicMaterial({ name: 'sea-mask', colorWrite: false, side: THREE.DoubleSide });
  for (const poly of boat.dry) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([t, s]) => new THREE.Vector2(t, s))));
    g.rotateX(-Math.PI / 2);          // (t, s) plan -> (x, z) = (t, -s)
    g.translate(0, 0.06, 0);          // a little above the sea: its depth is coarse close to the camera
    const mask = new THREE.Mesh(g, mat);
    mask.name = 'sea-mask';
    mask.renderOrder = -1;
    boat.navMesh.add(mask);           // rides with the walk mesh: never exported, never ray-cast
  }
}
