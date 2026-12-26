// Who is aboard: up to eight people, each a look of the Avatar workshop (people/lib/avatar.js) and what they wear (person.js).
// The first steers. They are kept in the visitor's settings; until somebody is changed, they are the eight below.
// Nothing here draws, so that settings.js can check what it reads back.

export const MOST = 8;
export const TOPS = { tee: 'T-shirt', long: 'Long sleeves', jacket: 'Jacket', tank: 'Tank top', swimsuit: 'Swimsuit', bikini: 'Bikini', bare: 'No shirt' }, LEGS = { shorts: 'Shorts', jeans: 'Trousers', trunks: 'Swim shorts', swim: 'Swim briefs' }, SHOES = { shoes05: 'Deck shoes', shoes07: 'High tops', bare: 'Bare feet' }, HATS = { none: 'No hat', cap: 'Cap', sun: 'Sun hat', beanie: 'Beanie' };
export const HAIR = {
  f: { long01: 'Long', culturalibre_hair_01: 'Wavy', ponytail01: 'Ponytail', braid01: 'Braid', rehmanpolanski_hair_bun_brown: 'Bun', bob02: 'Bob', short03: 'Short', afro01: 'Afro', buzz: 'Buzz cut' },
  m: { short02: 'Short', short04: 'Side parting', short01: 'Fuller', culturalibre_hair_02: 'Tousled', culturalibre_hair_01: 'Long', rehmanpolanski_hair_bun_brown: 'Bun', afro01: 'Afro', buzz: 'Buzz cut', none: 'Bald' },
};
export const HAIR_COLORS = [['Black', '#1a1412'], ['Dark brown', '#3d2618'], ['Brown', '#6b4428'], ['Auburn', '#8e3b1f'], ['Copper', '#c0602c'], ['Dark blonde', '#b88c55'], ['Blonde', '#e6c88a'], ['Grey', '#a8a39c'], ['White', '#f4f2ee'], ['Pink', '#e58ab8'], ['Red', '#a3262b'], ['Purple', '#7d4fae'], ['Blue', '#3a74c8'], ['Teal', '#2fa39a'], ['Green', '#4f9e55']];
/** Skins: the tone of people/lib/catalog.js, and the features that go with it. */
export const SKINS = [['Fair', 'fair', 'european'], ['Light', 'light', 'european'], ['Beige', 'beige', 'asian'], ['Olive', 'olive', 'asian'], ['Tan', 'tan', 'european'], ['Caramel', 'caramel', 'asian'], ['Brown', 'brown', 'african'], ['Deep', 'deep', 'african'], ['Ebony', 'ebony', 'african']];
export const COLORS = [['White', '#e9e6dd'], ['Navy', '#22304a'], ['Blue', '#2f6fae'], ['Teal', '#2b7f83'], ['Red', '#b3261c'], ['Coral', '#d9654a'], ['Yellow', '#d9a621'], ['Green', '#4a6b46'], ['Khaki', '#a08d69'], ['Grey', '#6c7278'], ['Black', '#1b1d20']];

const own = (o, k, d) => (Object.hasOwn(o, k) ? k : d), hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
/** Places on deck to send the crew to: a boat has those that her model names (its `places`). */
export const SPOTS = { cockpit: 'Cockpit', lounge: 'Lounge deck', fly: 'Flybridge', sundeck: 'Sun deck', pit: 'Mast pit', cabintop: 'Cabin top', foredeck: 'Foredeck', trampoline: 'Trampoline', sidedeck: 'Side deck', swim: 'Stern', transom: 'Stern', platform: 'Stern' };
/** Where the visitor has put people: { boat id: { which of them, 1 to 7: a place } }. The one who steers, 0, is not moved. */
export function cleanSpots(v) {
  const out = {}; if (v && typeof v === 'object') for (const [b, w] of Object.entries(v).slice(0, 500)) { if (!/^[\w-]{1,40}$/.test(b) || b === '__proto__' || !w || typeof w !== 'object') continue; const o = {}; for (let i = 1; i < MOST; i++) if (typeof w[i] === 'string' && Object.hasOwn(SPOTS, w[i])) o[i] = w[i]; if (Object.keys(o).length) out[b] = o; }
  return out;
}
/** The tops there are for a woman ('f'), a man ('m'), or both. */
export const topsFor = (sex) => Object.fromEntries(Object.entries(TOPS).filter(([k]) => (sex === 'm' ? !/^(swimsuit|bikini)$/.test(k) : sex !== 'f' || k !== 'bare')));
/** What somebody wears, made safe: anything unknown is left at its usual. */
export function cleanKit(w, sex) { w = w && typeof w === 'object' ? w : {}; const top = own(TOPS, w.top, 'tee'); return { top: Object.hasOwn(topsFor(sex), top) ? top : sex === 'm' ? 'bare' : 'bikini', legs: own(LEGS, w.legs, 'shorts'), shoes: own(SHOES, w.shoes, 'shoes05'), hat: own(HATS, w.hat, 'none'), hatColor: hex(w.hatColor, '#e9e6dd'), glasses: w.glasses === true, vest: w.vest !== false, vestColor: hex(w.vestColor, '#b3261c') }; }
/** A look, as short plain data: numbers, short words and colours (people/lib/avatar.js checks each against what it can be). */
function cleanWho(p) {
  const look = {}, l = p && typeof p.look === 'object' && p.look ? p.look : {};
  for (const [k, v] of Object.entries(l).slice(0, 60)) if (/^\w{1,24}$/.test(k) && k !== '__proto__' && (Number.isFinite(v) || v === null || (typeof v === 'string' && /^[#\w-]{0,60}$/.test(v)))) look[k] = v;
  if (l.face && typeof l.face === 'object') look.face = Object.fromEntries(Object.entries(l.face).filter(([k, v]) => /^\w{1,24}$/.test(k) && k !== '__proto__' && Number.isFinite(v)).slice(0, 80));
  look.sex = look.sex === 'm' ? 'm' : 'f'; return { look, wear: cleanKit(p?.wear, look.sex) };
}
export const cleanPeople = (v) => (Array.isArray(v) ? v.slice(0, MOST).map(cleanWho) : []);

const one = (sex, tone, look, wear) => ({ look: { sex, tone, european: 0, [SKINS.find((s) => s[1] === tone)[2]]: 100, ...look }, wear: cleanKit(wear) });
/** The people aboard until the visitor changes them. */
export const USUAL = [
  one('f', 'light', { height: 170, build: 44, muscle: 58, age: 34, hair: 'ponytail01', hairColor: '#6b4428', top: '#e9e6dd', bottom: '#22304a' }, { top: 'long', hat: 'cap', hatColor: '#22304a', vestColor: '#b3261c' }),
  one('m', 'brown', { height: 183, build: 50, muscle: 64, age: 38, hair: 'buzz', hairColor: '#1a1412', beard: 30, top: '#2f6fae', bottom: '#a08d69' }, { top: 'tee', glasses: true, vestColor: '#22304a' }),
  one('m', 'tan', { height: 178, build: 58, muscle: 48, age: 61, hair: 'short04', hairColor: '#a8a39c', beard: 60, beardColor: '#a8a39c', top: '#22304a', bottom: '#a08d69' }, { top: 'long', hat: 'sun', vestColor: '#d9a621' }),
  one('f', 'olive', { height: 164, build: 46, muscle: 52, age: 27, hair: 'braid01', hairColor: '#1a1412', top: '#d9654a', bottom: '#22304a' }, { top: 'tank', vestColor: '#2b7f83' }),
  one('m', 'fair', { height: 186, build: 46, muscle: 58, age: 25, hair: 'culturalibre_hair_02', hairColor: '#c0602c', beard: 8, top: '#4a6b46', bottom: '#22304a' }, { top: 'tee', shoes: 'shoes07', vestColor: '#b3261c' }),
  one('f', 'deep', { height: 173, build: 52, muscle: 55, age: 45, hair: 'afro01', hairColor: '#1a1412', top: '#d9a621', bottom: '#1b1d20' }, { top: 'tee', legs: 'jeans', glasses: true, vestColor: '#22304a' }),
  one('m', 'beige', { height: 172, build: 47, muscle: 50, age: 31, hair: 'short02', hairColor: '#1a1412', top: '#b3261c', bottom: '#6c7278' }, { top: 'jacket', legs: 'jeans', hat: 'cap', hatColor: '#e9e6dd', vest: false }),
  one('f', 'fair', { height: 167, build: 55, muscle: 45, age: 58, hair: 'bob02', hairColor: '#e6c88a', top: '#2b7f83', bottom: '#e9e6dd' }, { top: 'long', hat: 'sun', hatColor: '#a08d69', vestColor: '#d9a621' }),
];
/** Everyone aboard, the visitor's own choices first and the usual people after them. */
export const everyone = (chosen) => USUAL.map((p, i) => chosen?.[i] || p);

/** Somebody made up on the spot. */
export function surprise(random = Math.random) {
  const pick = (a) => a[Math.floor(random() * a.length)], sex = random() < 0.5 ? 'f' : 'm', near = (m, d) => Math.round(m + (random() + random() - 1) * d), age = Math.round(18 + 52 * random() ** 1.4), color = () => pick(COLORS)[1], tone = pick(SKINS)[1];
  return one(sex, tone, { height: near(sex === 'f' ? 167 : 180, 13), build: near(50, 34), muscle: near(52, 32), age, hair: pick(Object.keys(HAIR[sex])), hairColor: age > 56 ? pick(['#a8a39c', '#f4f2ee', '#6b4428']) : pick(HAIR_COLORS.slice(0, ['european'].includes(SKINS.find((s) => s[1] === tone)[2]) ? 7 : 3))[1], beard: sex === 'm' && random() < 0.5 ? near(45, 45) : 0, top: color(), bottom: pick(COLORS.filter((c) => /Navy|Khaki|Grey|Black|White/.test(c[0])))[1] },
    { top: pick(['tee', 'long', 'jacket', 'tank']), legs: random() < 0.6 ? 'shorts' : 'jeans', shoes: pick(['shoes05', 'shoes07']), hat: pick(['none', 'none', 'cap', 'sun', 'beanie']), hatColor: color(), glasses: random() < 0.35, vest: random() < 0.75, vestColor: color() });
}
