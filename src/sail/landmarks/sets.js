// What stands where at the places the simulator knows: the famous buildings, the bridges and the lighthouses, written out by hand.
// The run of tall buildings behind them comes from open map data (<id>.json beside this, made by tools/landmarks.py).
//
// Positions are [latitude, longitude]: of buildings and lighthouses as OpenStreetMap has them (through Overture Maps), of bridges
// from the ends OpenStreetMap gives and the published length of the main span. Heights and clearances are the published figures,
// in metres; a clearance is above mean high water as charted, here taken above mean sea level. Shapes are likenesses made of a
// few simple solids (structures.js), not surveys. NOT FOR NAVIGATION.
//
// A thing: { k: its kind (KINDS in structures.js, or 'bridge' or 'dam'), n: its name, at, to: the way its front faces (degrees),
// clear (gone, for a bridge, whose `clear` is the room under it): the tall buildings of the map data within so many metres are left out, sea: it stands in the water, and what the kind takes }.
// A bridge: a, b: its towers, or the ends of its main span; ends: where the road comes to ground; see bridge() in structures.js.

const RED = 0xb3281f, WHITE = 0xf1efe8, STONE = 0xc9b48c, GRANITE = 0x8f8a80, BRICK = 0x8a4b3a, CONCRETE = 0xb3b0a8, GREY = 0x8e959b;
/** A point part of the way from p to q. */
const mix = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];

const HARBOUR = [[-33.85454, 151.20926], [-33.85003, 151.21209]];      // the pylons, which stand behind the arch's feet
const ANZAC = [[-33.86792, 151.18158], [-33.87025, 151.1898]], GLADESVILLE = [[-33.84004, 151.14594], [-33.84418, 151.14989]], IRON_COVE = [[-33.85745, 151.16027], [-33.86088, 151.16403]];
const BAY_W = [[37.7872, -122.3893], [37.8075, -122.3672]], BAY_E = [[37.815, -122.361], [37.8236, -122.3125]];
const AKL = [[-36.83576, 174.74246], [-36.82278, 174.75057]], CHESAPEAKE = [[39.0048, -76.4055], [38.9799, -76.3419]], USNA = [[38.9954, -76.48325], [38.99104, -76.49158]], SEVERN = [[39.00327, -76.50659], [39.00908, -76.50143]];
const PELL = [[41.49929, -71.32198], [41.50763, -71.36146]], JAMESTOWN = [[41.53041, -71.41597], [41.52626, -71.38969]], AURORA = [[47.64315, -122.34725], [47.6512, -122.34737]];

export const SETS = [
  { id: 'sydney', name: 'Sydney', at: [-33.85, 151.25], blocks: true, things: [
    { k: 'opera', n: 'Sydney Opera House', at: [-33.85711, 151.21512], to: 10, clear: 130 },
    { k: 'bridge', n: 'Sydney Harbour Bridge', kind: 'arch', a: mix(...HARBOUR, 0.056), b: mix(...HARBOUR, 0.944), top: 134, deck: 53, clear: 49, width: 49, colour: 0x5f6770, pylons: 89, gone: 60, ends: [[-33.85929, 151.20686], [-33.84681, 151.21299]], lands: [28, 30] },
    { k: 'needle', n: 'Sydney Tower', at: [-33.87049, 151.20894], h: 309, pod: 252, r: 12, style: 'gold', clear: 45 },
    { k: 'bridge', n: 'Anzac Bridge', kind: 'stayed', a: mix(...ANZAC, 0.285), b: mix(...ANZAC, 0.715), top: 120, deck: 30, clear: 27, width: 32, ends: ANZAC, lands: [14, 14] },
    { k: 'bridge', n: 'Gladesville Bridge', kind: 'under', a: mix(...GLADESVILLE, 0.24), b: mix(...GLADESVILLE, 0.76), deck: 45, clear: 40, width: 26, colour: CONCRETE, ends: GLADESVILLE, lands: [30, 30] },
    { k: 'bridge', n: 'Iron Cove Bridge', kind: 'beam', a: mix(...IRON_COVE, 0.1), b: mix(...IRON_COVE, 0.9), deck: 14, clear: 12, width: 28, colour: CONCRETE, ends: IRON_COVE, lands: [10, 10], step: 55 },
    { k: 'martello', n: 'Fort Denison', at: [-33.85455, 151.22543], to: 100, sea: true, solid: 45 },
    { k: 'lighthouse', n: 'Macquarie Lighthouse', at: [-33.85395, 151.28505], h: 26, flash: [10, 2] },
    { k: 'lighthouse', n: 'Hornby Lighthouse', at: [-33.83356, 151.28101], h: 9, bands: [RED, WHITE, RED, WHITE], flash: [5, 1] },
    { k: 'lighthouse', n: 'Bradleys Head Light', at: [-33.85361, 151.24673], h: 7, r: 1.2, flash: [3, 1], light: [0.2, 1, 0.4], sea: true },
    { k: 'wheel', n: 'Luna Park', at: [-33.8477, 151.2098], to: 60, h: 22, d: 35 },
  ] },
  { id: 'seattle', name: 'Seattle', at: [47.63, -122.42], blocks: true, things: [
    { k: 'needle', n: 'Space Needle', at: [47.62051, -122.3493], h: 184, pod: 153, r: 21, clear: 40 },
    { k: 'tower', n: 'Smith Tower', at: [47.60198, -122.33173], w: 20, h: 122, cap: 26, col: WHITE, glass: 1, capCol: 0xd9d4c4, clear: 25 },
    { k: 'wheel', n: 'Seattle Great Wheel', at: [47.6061, -122.3425], to: 55, h: 30, d: 50 },
    { k: 'stadium', n: 'Lumen Field', at: [47.5952, -122.3316], r: 120, h: 62, clear: 170 },
    { k: 'stadium', n: 'T-Mobile Park', at: [47.5914, -122.3325], r: 110, h: 66, col: 0x4f6b5a, clear: 160 },
    { k: 'lighthouse', n: 'Alki Point Light', at: [47.57626, -122.42062], h: 11, flash: [5, 1], house: 6 },
    { k: 'lighthouse', n: 'West Point Light', at: [47.66197, -122.43574], h: 7, flash: [10, 2], house: 6 },
    { k: 'bridge', n: 'West Seattle Bridge', kind: 'under', a: [47.57107, -122.36], b: [47.5711, -122.3576], deck: 46, clear: 43, width: 32, colour: CONCRETE, ends: [[47.57104, -122.3723], [47.57138, -122.3414]], lands: [40, 10] },
    { k: 'bridge', n: 'Aurora Bridge', kind: 'under', a: mix(...AURORA, 0.4), b: mix(...AURORA, 0.6), deck: 49, clear: 41, width: 21, ends: AURORA, lands: [45, 45] },
    ...[[47.5905, -122.3398, 270], [47.5925, -122.34, 270], [47.5945, -122.3402, 270], [47.5815, -122.3478, 90], [47.584, -122.348, 90], [47.5865, -122.3482, 90]].map(([la, lo, to]) => ({ k: 'crane', at: [la, lo], to })),
  ] },
  { id: 'sf', name: 'San Francisco', at: [37.83, -122.43], blocks: true, things: [
    { k: 'bridge', n: 'Golden Gate Bridge', kind: 'suspension', a: [37.81406, -122.47787], b: [37.8255, -122.47919], top: 227, deck: 71, clear: 67, width: 27, side: 343, colour: 0xc0362c, pier: 0xc0362c, ends: [[37.8078, -122.475], [37.83239, -122.48056]], lands: [60, 72] },
    { k: 'bridge', n: 'Bay Bridge, western spans', kind: 'suspension', a: mix(...BAY_W, 0.125), b: mix(...BAY_W, 0.375), top: 160, deck: 71, clear: 67, width: 20, side: 372, colour: 0xa9adb0, ends: [BAY_W[0], mix(...BAY_W, 0.5)], lands: [55, 67] },
    { k: 'bridge', n: 'Bay Bridge, western spans', kind: 'suspension', a: mix(...BAY_W, 0.625), b: mix(...BAY_W, 0.875), top: 160, deck: 71, clear: 67, width: 20, side: 372, colour: 0xa9adb0, ends: [mix(...BAY_W, 0.5), BAY_W[1]], lands: [67, 60] },
    { k: 'tower', at: mix(...BAY_W, 0.5), to: 42, w: 28, d: 60, h: 86, col: CONCRETE, glass: 0, sea: true, solid: 36 },
    { k: 'bridge', n: 'Bay Bridge, eastern span', kind: 'stayed', one: true, a: mix(...BAY_E, 0.085), b: mix(...BAY_E, 0.175), top: 160, deck: 50, clear: 42, width: 50, side: 180, colour: WHITE, pier: 0xe4e2dc, ends: BAY_E, lands: [48, 8], step: 150 },
    { k: 'pyramid', n: 'Transamerica Pyramid', at: [37.79517, -122.40279], h: 260, w: 53, clear: 45 },
    { k: 'column', n: 'Coit Tower', at: [37.80237, -122.40583], h: 64, r: 5.5, r1: 5, bands: [0xe6dfcf], clear: 20 },
    { k: 'lattice', n: 'Sutro Tower', at: [37.75524, -122.45285], h: 298, clear: 70 },
    { k: 'lighthouse', n: 'Alcatraz', at: [37.82625, -122.42229], h: 26, bands: [0xdcd8cc], cap: 0x3a4046, flash: [5, 1], clear: 15 },
    { k: 'hall', at: [37.8268, -122.4232], to: 315, w: 46, d: 150, h: 14, col: 0xd5cfbf, roof: 0xb9b3a4 },
    { k: 'column', at: [37.8281, -122.4241], h: 28, r: 3.5, bands: [0x8d9499, 0x8d9499, 0xb9b3a4] },
    { k: 'hall', n: 'Ferry Building', at: [37.79553, -122.39344], to: 57, w: 200, d: 48, h: 15, col: 0xd8d2c2, roof: 0x8d9499, tower: [75, 12, 0], clear: 40 },
    { k: 'domed', n: 'Palace of Fine Arts', at: [37.80292, -122.4484], w: 50, d: 50, h: 49, col: 0xc9a27c, dome: 0xb5714f, clear: 60 },
    { k: 'fort', n: 'Fort Point', at: [37.8106, -122.47705], wide: 36, h: 13, col: BRICK },
    { k: 'lighthouse', n: 'Point Bonita Light', at: [37.8156, -122.52954], h: 10, flash: [4, 1] },
    { k: 'column', n: 'Mile Rocks', at: [37.79277, -122.51034], h: 12, r: 7, bands: [WHITE, 0xd9762a], lit: [5, 1], sea: true, solid: 10 },
  ] },
  { id: 'auckland', name: 'Auckland', at: [-36.83, 174.82], blocks: true, things: [
    { k: 'needle', n: 'Sky Tower', at: [-36.84847, 174.76218], h: 328, pod: 190, r: 10, style: 'sky', clear: 45 },
    { k: 'bridge', n: 'Auckland Harbour Bridge', kind: 'truss', a: mix(...AKL, 0.5), b: mix(...AKL, 0.65), top: 64, deck: 47, clear: 43, width: 30, side: 180, colour: GREY, ends: AKL, lands: [10, 30] },
    { k: 'lighthouse', n: 'Rangitoto Beacon', at: [-36.78187, 174.82244], h: 21, bands: [RED, WHITE, RED], flash: [12, 1], light: [1, 0.25, 0.15], sea: true },
    { k: 'screwpile', n: 'Bean Rock', at: [-36.8331, 174.8306], sea: true, flash: [8, 1] },
    { k: 'hall', n: 'Auckland Museum', at: [-36.86071, 174.77781], to: 0, w: 110, d: 70, h: 24, col: 0xd9d3c3, roof: 0xb9b3a4 },
  ] },
  { id: 'cape', name: 'Cape Town', at: [-33.88, 18.4], blocks: true, things: [
    { k: 'stadium', n: 'Cape Town Stadium', at: [-33.9035, 18.4111], r: 135, h: 50, clear: 190 },
    { k: 'lighthouse', n: 'Green Point Lighthouse', at: [-33.901, 18.4], h: 16, r: 3, bands: [RED, WHITE, RED, WHITE], flash: [10, 1] },
    { k: 'lighthouse', n: 'Robben Island Lighthouse', at: [-33.8146, 18.3745], h: 18, flash: [7, 1], light: [1, 0.25, 0.15] },
    { k: 'lighthouse', n: 'Milnerton Lighthouse', at: [-33.8839, 18.4862], h: 21, flash: [20, 3] },
    { k: 'hall', n: 'Clock Tower', at: [-33.9064, 18.4221], w: 8, d: 8, h: 6, col: RED, roof: 0x3a4046, tower: [18, 6, 0] },
    { k: 'wheel', n: 'Cape Wheel', at: [-33.9055, 18.4195], to: 40, h: 22, d: 36 },
  ] },
  { id: 'annapolis', name: 'Annapolis', at: [38.95, -76.43], things: [
    { k: 'bridge', n: 'Chesapeake Bay Bridge', kind: 'suspension', a: mix(...CHESAPEAKE, 0.31), b: mix(...CHESAPEAKE, 0.39), top: 108, deck: 61, clear: 56, width: 34, side: 200, colour: 0x8f9a94, ends: CHESAPEAKE, lands: [8, 8], step: 90 },
    { k: 'bridge', n: 'Naval Academy Bridge', kind: 'beam', a: mix(...USNA, 0.4), b: mix(...USNA, 0.6), deck: 26, clear: 23, width: 20, colour: CONCRETE, ends: USNA, lands: [8, 12] },
    { k: 'bridge', n: 'Severn River Bridge', kind: 'beam', a: mix(...SEVERN, 0.4), b: mix(...SEVERN, 0.6), deck: 27, clear: 24, width: 36, colour: CONCRETE, ends: SEVERN, lands: [15, 15] },
    { k: 'domed', n: 'Maryland State House', at: [38.97876, -76.49106], to: 130, w: 50, d: 36, h: 55, col: 0x9a5544, dome: 0xe6e2d8 },
    { k: 'domed', n: 'Naval Academy Chapel', at: [38.9817, -76.4848], to: 40, w: 46, d: 46, h: 61, col: 0xd9d3c3 },
    { k: 'screwpile', n: 'Thomas Point Shoal Light', at: [38.89872, -76.43588], sea: true },
    ...[[38.976, -76.4565], [38.979, -76.4585], [38.9812, -76.4545]].map((at, i) => ({ k: 'mast', ...(i ? {} : { n: 'Greenbury Point towers' }), at, h: 183 })),
  ] },
  { id: 'newport', name: 'Newport', at: [41.47, -71.36], things: [
    { k: 'bridge', n: 'Claiborne Pell Bridge', kind: 'suspension', a: mix(...PELL, 0.613), b: mix(...PELL, 0.756), top: 122, deck: 63, clear: 59, width: 18, side: 210, colour: 0x9aa39f, ends: PELL, lands: [10, 10], step: 85 },
    { k: 'bridge', n: 'Jamestown Verrazzano Bridge', kind: 'under', a: mix(...JAMESTOWN, 0.455), b: mix(...JAMESTOWN, 0.545), deck: 44, clear: 41, width: 22, colour: CONCRETE, ends: JAMESTOWN, lands: [8, 8], step: 70 },
    { k: 'lighthouse', n: 'Castle Hill Light', at: [41.46215, -71.36291], h: 10, bands: [GRANITE, WHITE], cap: 0x3a4046, flash: [6, 1], light: [1, 0.25, 0.15] },
    { k: 'lighthouse', n: 'Rose Island Light', at: [41.49548, -71.34273], h: 14, flash: [6, 1], house: 10 },
    { k: 'lighthouse', n: 'Goat Island Light', at: [41.49332, -71.32705], h: 11, cap: 0x3a4046, flash: [4, 1], light: [0.2, 1, 0.4] },
    { k: 'lighthouse', n: 'Beavertail Light', at: [41.44936, -71.39943], h: 20, bands: [GRANITE], r: 2.4, cap: 0x3a4046, flash: [10, 1], house: 9 },
    { k: 'fort', n: 'Fort Adams', at: [41.478, -71.337], to: 20, wide: 110, h: 9, col: GRANITE },
    { k: 'hall', n: 'The Breakers', at: [41.46975, -71.2982], to: 110, w: 76, d: 46, h: 21, col: 0xd8cfb8 },
    { k: 'church', n: 'Trinity Church', at: [41.48729, -71.31315], to: 270, h: 46 },
  ] },
  { id: 'solent', name: 'The Solent', at: [50.78, -1.29], blocks: true, things: [
    { k: 'sailTower', n: 'Spinnaker Tower', at: [50.79559, -1.10844], to: 250, h: 170, clear: 40 },
    { k: 'fort', n: 'Calshot Castle', at: [50.8195, -1.3075], round: true, wide: 17, h: 9, keep: 15, col: GRANITE },
    { k: 'fort', n: 'Royal Yacht Squadron', at: [50.7665, -1.301], round: true, wide: 13, h: 7, keep: 12, col: 0xb9ad94 },
    { k: 'hall', n: 'Osborne House', at: [50.7505, -1.27], to: 45, w: 90, d: 48, h: 19, col: 0xe3d5a8, roof: 0x8d9499, tower: [33, 9, 0.38] },
    { k: 'chimney', n: 'Fawley refinery', at: [50.833, -1.365], h: 110 }, { k: 'chimney', at: [50.837, -1.36], h: 95 },
    { k: 'lighthouse', n: 'Egypt Point', at: [50.7668, -1.314], h: 8, r: 1.1, bands: [WHITE, RED], flash: [3, 1] },
  ] },
  { id: 'palma', name: 'Palma', at: [39.53, 2.63], blocks: true, things: [
    { k: 'cathedral', n: 'La Seu', at: [39.56747, 2.64832], to: 300, clear: 80 },
    { k: 'hall', n: 'Almudaina', at: [39.56789, 2.64714], to: 210, w: 80, d: 40, h: 20, col: 0xd6bd8c, tower: [30, 9, -0.4] },
    { k: 'fort', n: 'Castell de Bellver', at: [39.56385, 2.61921], round: true, wide: 25, h: 15, keep: 33, col: 0xd6bd8c },
    { k: 'fort', n: 'Castell de Sant Carles', at: [39.54634, 2.62319], wide: 34, h: 8, col: 0xd6bd8c },
    { k: 'lighthouse', n: 'Far de Portopí', at: [39.549, 2.6235], h: 38, r: 4, bands: [0xd6bd8c, WHITE], flash: [15, 2] },
  ] },
  { id: 'hvar', name: 'Hvar', at: [43.15, 16.42], things: [
    { k: 'fort', n: 'Fortica', at: [43.17462, 16.44087], to: 20, wide: 34, h: 12, col: STONE },
    { k: 'church', n: 'Hvar Cathedral', at: [43.17212, 16.4431], to: 270, w: 16, d: 32, h: 32, col: STONE, roof: 0xb5714f },
    { k: 'church', n: 'Franciscan monastery', at: [43.16824, 16.44308], to: 300, w: 12, d: 28, h: 26, col: STONE, roof: 0xb5714f },
    { k: 'hall', n: 'Arsenal', at: [43.17212, 16.44171], to: 0, w: 36, d: 13, h: 12, col: STONE, roof: 0xb5714f },
    { k: 'lighthouse', n: 'Pokonji Dol', at: [43.1556, 16.4572], h: 15, bands: [STONE], flash: [4, 1], sea: true, house: 7 },
  ] },
  { id: 'travis', name: 'Lake Travis', at: [30.405, -97.915], blocks: true, things: [
    { k: 'dam', n: 'Mansfield Dam', a: [30.38629, -97.89857], b: [30.39292, -97.90978] },
    { k: 'bridge', n: 'Pennybacker Bridge', kind: 'arch', a: [30.35087, -97.79629], b: [30.34807, -97.79808], top: 48, deck: 33, clear: 30, width: 26, colour: 0x8a4b3a, lands: [33, 33], ends: [[30.35087, -97.79629], [30.34807, -97.79808]] },
  ] },
];
