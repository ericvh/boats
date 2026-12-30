// The painted surroundings there are (skybox.js shows them on the web page; the Vision Pro app has its own way, and takes this list).

/** The pictures, src/sail/skybox/<id>.jpg: sun: its bearing and height in degrees, as in tools/skybox.py. */
export const SKYBOXES = {
  hills: { name: 'Lake hills', sun: [222, 38] },
  fjord: { name: 'Fjord, low sun', sun: [262, 7] },
  amalfi: { name: 'Amalfi coast', sun: [228, 33] },
};
export const LEAST = 5;                    // metres of water there is at least, wherever land is not to be seen
