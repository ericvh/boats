// Club course cards: buoys at real places, and the courses a club sails round them. No graphics here: race.js sails
// the courses and buoys.js draws the buoys.
//
// Austin Yacht Club, Lake Travis: the long-distance courses of its 2021 course card
// (https://austinyachtclub.net/wp-content/uploads/2021-Course-Card.pdf). The card has a sketch map but no positions.
// Each mark was put where the sketch has it on the OpenStreetMap shoreline, then moved, most by under 400 m, until
// the courses came out at the card's lengths (sailed round the land where a leg must go round it). All but five are
// now within 0.2 NM of the card. The Y courses disagree with the rest of the card by 1.5 to 3 NM and were left out of
// the fit. Not for navigation.

/** Each club: its marks ([lat, lon]; letters are the club's own buoys, numbers the channel buoys), where its races
 * start (the signal boat anchors on that mark), and its courses by the wind they are for. In a course, a mark with
 * "s" after it is left to starboard; all the others to port. "A" is a buoy the club moves, at the place in `a`. */
export const CLUBS = {
  ayc: {
    name: 'Austin Yacht Club', short: 'AYC', where: 'Lake Travis', start: 'H',
    marks: {
      B: [30.43611, -97.92386], D: [30.44127, -97.92145], E: [30.42199, -97.90019], H: [30.42339, -97.90902], J: [30.40408, -97.89658], X: [30.40797, -97.90018],
      AA: [30.42271, -97.91426], AN: [30.42562, -97.91411], AS: [30.41435, -97.91022],
      3: [30.40876, -97.88991], 4: [30.39949, -97.90075], 5: [30.40721, -97.9063], 6: [30.42061, -97.90574], 7: [30.43259, -97.92115], 8: [30.43744, -97.93079],
      9: [30.43817, -97.94486], 10: [30.42603, -97.95673], 11: [30.4102, -97.95272], 12: [30.39867, -97.93942],
    },
    /** A: off the club's point (AA), to the north by Keller's (AN), or to the south by Travis Landing (AS). */
    places: { AA: 'off the club’s point', AN: 'north, by Keller’s', AS: 'south, by Travis Landing' },
    /** X: if it is out, the line from it to Windy Point is an obstruction. */
    notes: { X: 'with Windy Point, an obstruction' },
    groups: [
      { wind: [280, 320], rc: 'between B and 6', courses: { 'B-1': [4.85, 'B-6-7-6'], 'B-2': [5.03, 'B-4'], 'B-3': [5.35, 'B-6-B-6'], 'B-4': [5.91, 'B-E-B-E'], 'B-5': [6.59, 'B-5-B-6'], 'B-6': [7.03, 'B-6-B-6-7-6'], 'B-7': [7.91, 'B-5-B-5'], 'B-8': [8.87, 'B-4-B-5'], 'B-9': [9.98, 'B-4-B-4'] } },
      { wind: [280, 320], rc: 'upwind of 6', courses: { '9-1': [4.62, '9-6'], '9-2': [9.23, '9-6-9-6'], '9-3': [13.85, '9-6-9-6-9-6'] } },
      { wind: [280, 320], rc: 'north of 6', courses: { 'Y-1': [8.79, 'B-9-4'], 'Y-2': [14.6, 'B-9-4-B-4'], 'Y-3': [17.58, 'B-9-4-B-9-4'], 'Y-4': [10.68, 'D-11-9s-4'] } },
      { wind: [240, 300], rc: 'west of B', courses: { '9-4': [4.73, '9-B-9-7'], '9-5': [4.75, '9-B-9-D'], '9-6': [5.1, '9-7-9-7'], '9-7': [5.14, '9-D-9-D'], '9-8': [null, '9-D-10-D'], '9-9': [null, '9-D-11-D'] } },
      { wind: [260, 280], rc: 'between A and E', a: 'AA', courses: { 'A-1': [2.91, 'A-E-A-E'], 'A-2': [3.92, 'A-E-7-E'], 'A-3': [4.36, 'A-E-A-E-A-E'], 'A-4': [5.73, 'A-6-7-6-7-E'] } },
      { wind: [220, 270], rc: 'between A and E', a: 'AS', courses: { 'A-5': [2.81, 'A-6-5-E'], 'A-6': [3.44, 'A-E-5-E'], 'A-7': [4.41, 'A-E-5-E-5-E'], 'A-8': [4.91, 'A-E-5-E-A-E'], 'A-9': [4.78, 'A-6-5-E-5-E'] } },
      { wind: [180, 220], rc: 'between 5 and 6', courses: { '5-1': [2.84, '5-4-6'], '5-2': [4.58, '5-4-7'], '5-3': [5.28, '5-4-6-4-6'], '5-4': [5.52, '5-4-D'], '5-5': [6.22, '5-4-6-5-7'], '5-6': [7.16, '5-4-6-5-D'], '5-7': [8.88, '5-4-6-5-6-5-D'], '5-8': [9.06, '5-4-6-5-6-4-D'], '5-9': [15.52, '5-4-D-5-6-D-4-D'] } },
      { wind: [140, 180], rc: 'between 5 and 6', courses: { '4-1': [4.48, '4-7'], '4-2': [5.44, '4-D'], '4-3': [7.08, '4-6-4-7'], '4-4': [8.04, '4-D-4-6'], '4-5': [9, '4-7-4-7'], '4-6': [9.92, '4-D-4-7'], '4-7': [10.88, '4-D-4-D'], '4-8': [13.47, '4-D-4-D-4-6'], '4-9': [16.32, '4-D-4-D-4-D'] } },
      { wind: [140, 180], rc: 'between 4 and 9', courses: { 'Q-1': [8.53, '4-B-9-10-9s'], 'Q-2': [9.96, '4-D-9-11-9s'] } },
      { wind: [120, 150], rc: 'between 6 and 7', a: 'AN', courses: { '6-1': [3.25, '6-A-6-7'], '6-2': [3.74, '6-A-6-B'], '6-3': [4.36, '6-7-6-7'], '6-4': [5.35, '6-B-6-B'], '6-5': [6.65, '6-7-4-7'], '6-6': [7.63, '6-B-4-B'] } },
      { wind: [100, 130], rc: 'between E and A', a: 'AN', courses: { 'E-9': [2.97, 'E-A-E-A'], 'E-10': [4.03, 'E-A-E-7'], 'E-11': [5.01, 'E-7-E-7'], 'E-12': [5.99, 'E-B-E-B'] } },
      { wind: [70, 110], rc: 'between E and A', a: 'AA', courses: { 'E-7': [2.91, 'E-A-E-A'], 'E-8': [4.36, 'E-A-E-A-E-A'] } },
      { wind: [60, 120], rc: 'west of B', courses: { 'Z-1': [4.37, 'B-9-B-9'], 'Z-2': [5.1, '7-9-7-9'], 'Z-3': [4.75, 'D-9-B-9'], 'Z-4': [4.73, '7-9-B-9'], 'Z-5': [5.14, 'D-9-D-9'], 'Z-6': [8.32, 'D-11-D-9'] } },
      { wind: [30, 80], rc: 'between E and 5', a: 'AS', courses: { 'E-1': [3.36, 'E-A-E-5'], 'E-2': [3.87, 'E-5-E-5'], 'E-3': [4.4, 'E-B-5'], 'E-4': [5.84, 'E-5-E-5-E-5'], 'E-5': [7.24, 'E-B-4-E-5'], 'E-6': [9.2, 'E-5-E-B-4-E-5'] } },
      { wind: [0, 30], rc: 'north of A', a: 'AA', courses: { 'D-8': [4.79, 'D-A-D-A'], 'D-9': [5.22, 'D-A-D-6'], 'D-10': [5.99, 'D-6-D-6'] } },
      { wind: [320, 360], rc: 'between 7 and 6', courses: { 'D-1': [4.41, 'D-5'], 'D-2': [5.44, 'D-4'], 'D-3': [5.98, 'D-6-D-6'], 'D-4': [7.4, 'D-6-D-5'], 'D-5': [8.83, 'D-5-D-5'], 'D-6': [9.85, 'D-4-D-5'], 'D-7': [10.88, 'D-4-D-4'] } },
    ],
  },
};

/** The colour of a mark by its name: numbered marks alternate, even red and odd green, as channel buoys are numbered; a club's lettered buoys are yellow. */
export const markColour = (name) => (!/^\d+$/.test(name) ? '#f4c81c' : name % 2 ? '#0f9d4f' : '#d8202c');

/** A club's course by its code, 'ayc:B-1': { club, id, code, nm (null where the card has none), legs, sides ('p' or 's'), a (where A is), wind, rc }, or null. */
export function clubCourse(card) {
  const m = /^([a-z]+):(.+)$/.exec(typeof card === 'string' ? card : ''), club = m && CLUBS[m[1]]; if (!club) return null;
  const g = club.groups.find((G) => G.courses[m[2]]); if (!g) return null; const [nm, text] = g.courses[m[2]], marks = text.split('-');
  return { club: m[1], id: card, code: m[2], nm, legs: marks.map((s) => s.replace(/s$/, '')), sides: marks.map((s) => (/s$/.test(s) ? 's' : 'p')), a: g.a || 'AA', wind: g.wind, rc: g.rc };
}
/** The card of a course whose marks the race committee has put where it likes (office.js). */
export const OWN = 'own';
/** The course as the card writes it: B-6-7-6-f, with s after a mark left to starboard. */
export const courseText = (c) => [...c.legs.map((m, i) => `${m}${c.sides[i] === 's' ? 's' : ''}`), 'f'].join('-');
/** The name to show for a race card's code: the club's course code without the club. */
export const cardName = (card) => clubCourse(card)?.code || (card === OWN ? 'of the committee’s own' : card);
/** The groups of a club's card that are for a wind from `from`, or every group. */
export function groupsFor(club, from) {
  const C = CLUBS[club], d = ((from % 360) + 360) % 360; if (from == null) return C.groups;
  return C.groups.filter(({ wind: [lo, hi] }) => (lo <= hi ? d >= lo && d <= hi : d >= lo || d <= hi) || (hi === 360 && d === 0));
}
/** The club whose marks all lie on the chart of a real place (place.js), or null. */
export function clubAt(place) {
  if (!place?.toXZ) return null;
  for (const [id, C] of Object.entries(CLUBS)) if (Object.values(C.marks).every(([la, lo]) => place.inside(...place.toXZ(la, lo), 600))) return id;
  return null;
}
