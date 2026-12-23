// Logos that can be put on a boat as decals (look.js, customize.js): yacht clubs, builders and classes.
//
// The pictures are in logos/ beside this file. Each belongs to its club, builder or class, and is here so that a boat can be
// shown as the real ones are; where each came from is in logos/README.md. A look names one as '@id'.

/** { id, name, group, file }. */
export const LOGOS = [
  { id: 'ayc-burgee', name: 'AYC burgee', group: 'Clubs', file: 'ayc-burgee.png' },
  { id: 'ayc-name', name: 'Austin Yacht Club', group: 'Clubs', file: 'ayc-name.png' },
  { id: 'bca', name: 'Bluewater Cruising', group: 'Clubs', file: 'bca.png' },
  { id: 'catalina-yachts', name: 'Catalina Yachts', group: 'Builders', file: 'catalina-yachts.png' },
  { id: 'catalina-22', name: 'Catalina 22', group: 'Builders', file: 'catalina-22.png' },
  { id: 'catalina-25', name: 'Catalina 25', group: 'Builders', file: 'catalina-25.png' },
  { id: 'catalina-27', name: 'Catalina 27', group: 'Builders', file: 'catalina-27.png' },
  { id: 'catalina-30', name: 'Catalina 30', group: 'Builders', file: 'catalina-30.png' },
  { id: 'catalina-320', name: 'Catalina 320', group: 'Builders', file: 'catalina-320.png' },
  { id: 'capri-22', name: 'Capri 22', group: 'Builders', file: 'capri-22.png' },
  { id: 'capri-25', name: 'Capri 25', group: 'Builders', file: 'capri-25.png' },
  { id: 'j-boats', name: 'J/Boats', group: 'Builders', file: 'j-boats.png' },
  { id: 'hunter', name: 'Hunter', group: 'Builders', file: 'hunter.png' },
  { id: 'jeanneau', name: 'Jeanneau', group: 'Builders', file: 'jeanneau.png' },
  { id: 'hobie', name: 'Hobie', group: 'Builders', file: 'hobie.png' },
  { id: 'hobie-cat', name: 'Hobie Cat', group: 'Builders', file: 'hobie-cat.png' },
  { id: 'north-sails', name: 'North Sails', group: 'Sails and gear', file: 'north-sails.png' },
  { id: 'harken', name: 'Harken', group: 'Sails and gear', file: 'harken.png' },
  { id: 'west-marine', name: 'West Marine', group: 'Sails and gear', file: 'west-marine.png' },
  { id: 'garmin', name: 'Garmin', group: 'Sails and gear', file: 'garmin.png' },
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
