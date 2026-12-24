// What kind of boat each one is, for the lists of boats: worked out from what she sails on (specs.js), so that a boat
// brought in from git falls into her group without anyone having to say so.

/** The groups, in the order they are listed. The last is for a boat with no sailing specification to go by. */
export const GROUPS = [['bluewater', 'Blue water'], ['keelboat', 'Keelboats'], ['multihull', 'Multihulls'], ['centerboard', 'Centerboards'], ['other', 'Other boats']];

const OCEAN = 13;      // metres on the waterline: from here up a boat is one to cross oceans in, with one hull or two

/** The group of a boat that sails on specification S. A keel that lifts is still a keel: only a boat with no ballast in it is a centerboarder. */
export function groupOf(S) {
  if (!S) return 'other';
  if (S.lwl >= OCEAN) return 'bluewater';
  if (!S.mono || S.hull?.amas) return 'multihull';      // a trimaran sails as one hull with floats
  return S.unballasted ? 'centerboard' : 'keelboat';
}
