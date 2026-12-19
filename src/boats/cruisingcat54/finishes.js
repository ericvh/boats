// Finishes of the Cruising cat 54: colours measured from the builder's photos of a second example boat, where they show the
// surface, over the Cruising cat 50 palette. NOTES.md lists which is which.

import * as THREE from 'three';
import { PHOTO as CAT50, paint as paint5 } from '../cruisingcat50/finishes.js';

export const PHOTO = {
  ...CAT50,
  oak: '#ccb193', oakDark: [122, 94, 68], oakLight: [242, 230, 212],   // the same pale oak, a shade less yellow
  sole: '#6a5c50', soleSeam: '#443931', soleVary: 0.2,                 // greyish brown, darker than on the example boat; one shaded photo
  deck: '#7d7467', deckSeam: '#cbc5b8',                                // greyer than on the example boat
  table: '#6a3e1c',                                                    // walnut
  worktop: '#f0e4ca',
  settee: '#a89e99', setteeGrain: 0.1,                                 // mid-grey woven cloth
  trim: '#353335', padding: '#34363b',                                 // darker and cooler than on the example boat
  seat: '#33353b',                                                     // render 02; not on the photographed boat
  antifoul: '#1b1e22',
  cover: '#2c2e33',                                                    // dark sails and canvas
};

export function paint(shared) {
  const { M, F } = paint5(shared, PHOTO, 'cat54');
  const std = (name, p) => Object.assign(new THREE.MeshStandardMaterial(p), { name: `cat54-${name}`, shadowSide: THREE.DoubleSide });
  const black = std('satin-black', { color: 0x1d1e21, roughness: 0.45, side: THREE.DoubleSide });
  return { M, F: { ...F, pillow: F.hide, black, spar: black, boom: black, davit: black, archEdge: black, hatchRim: black } };
}
