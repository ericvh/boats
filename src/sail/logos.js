// Logos that can be put on a boat as decals (look.js, customize.js): yacht clubs, builders and classes.
//
// The pictures are in logos/ beside this file. Each belongs to its club, builder or class, and is here so that a boat can be
// shown as the real ones are; where each came from is in logos/README.md. A look names one as '@id'.

/** { id, name, group, file }. */
export const LOGOS = [
];
export const logoOf = (art) => (typeof art === 'string' && art[0] === '@' ? LOGOS.find((l) => l.id === art.slice(1)) : null) || null;
export const logoUrl = (l) => new URL(`logos/${l.file}`, import.meta.url).href;

const got = new Map();      // id -> canvas, once it has been fetched
/** The picture of a logo that loadLogos has fetched, or undefined. */
export const logoArt = (l) => got.get(l.id);
/** Fetch the pictures of these decals that are not here yet. One that will not come is left off the boat, and tried again next time. */
export async function loadLogos(arts) {
  await Promise.all([...new Set(arts)].map(logoOf).filter((l) => l && !got.has(l.id)).map(async (l) => {
    try {
      const img = new Image(); img.src = logoUrl(l); await img.decode(); const k = 512 / Math.max(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');      // an svg is drawn as sharp as it is needed
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); got.set(l.id, c);
    } catch (e) { console.warn('logo', l.id, e); }
  }));
}
