// Painted surroundings: a picture of sky and shore all round in place of the drawn sky, islands and coasts. The water and
// everything on it stay as they are. Off unless chosen (settings.surroundings).
//
// A picture is the upper half of an equirectangular panorama, north at its middle, its bottom row at the waterline
// (tools/skybox.py paints those here). It has no depth: it is as far away as the sky, and never comes nearer. The light
// on the boat and the sun's path on the water come from sky.js, for a sun held where the picture has it.

import * as THREE from 'three';

const DEG = Math.PI / 180;
/** The pictures: sun: its bearing and height in degrees, as in tools/skybox.py. */
export const SKYBOXES = {
  hills: { name: 'Lake hills', sun: [222, 38] },
  fjord: { name: 'Fjord, low sun', sun: [262, 7] },
  amalfi: { name: 'Amalfi coast', sun: [228, 33] },
};
export const LEAST = 5;                    // metres of water there is at least, wherever land is not to be seen

/** GLSL: the picture in a direction; lod: how blurred. In fog it is lost as the drawn sky is (AIR in sky.js comes first). */
export const BOX = /* glsl */ `
  uniform sampler2D uBox;
  uniform float uBoxOn;
  vec3 boxAt(vec3 d, float lod) { return textureLod(uBox, vec2(atan(d.x, -d.z) * 0.15915494 + 0.5, asin(clamp(d.y, 0.0, 1.0)) * 0.63661977), lod).rgb; }
  vec3 boxAir(vec3 d, float lod) { return mix(boxAt(d, lod), uFogCol, murk(max(d.y, 0.0))); }`;

const loaded = new Map();
/** The picture `id`, ready to show: { id, sun: towards it (x east, y up, z south), tex }. */
export function skybox(id) {
  if (!loaded.has(id)) {
    const [b, h] = SKYBOXES[id].sun.map((x) => x * DEG);
    loaded.set(id, new THREE.TextureLoader().loadAsync(new URL(`./skybox/${id}.jpg`, import.meta.url).href).then((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
      return { id, tex, sun: [Math.sin(b) * Math.cos(h), Math.sin(h), -Math.cos(b) * Math.cos(h)] };
    }, (e) => { loaded.delete(id); throw e; }));
  }
  return loaded.get(id);
}
