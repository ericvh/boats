// Shapes (creatures.js Shape) as meshes in three's own materials, for the hazards' views: hazards-view.js, pirates-view.js and
// mild-view.js all make their things with these. On their own here so that those three do not need each other to begin with.

import * as THREE from 'three';

export const skin = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, ...o });
/** A Shape as a mesh in three's own materials, which take the sun and the fog. */
export function solid(shape, mat) { const g = shape.make(); g.setAttribute('color', g.attributes.tint); g.deleteAttribute('tint'); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.raycast = () => {}; return m; }
