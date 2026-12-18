// Melges 15 rig: deck-stepped aluminium mast with swept spreaders and no backstay, the
// retracting bowsprit (shown run out), the high boom and its vang, and the stowed sails.
// Spar and sail positions are the sailing specification's (src/sail/specs.js, entry melges15).

import { Do, sheer, deckY, Y, S } from './lines.js';

const HOUNDS = 5.05;   // forestay (est: from the jib's luff)
const TOP = 6.62;      // masthead (est: the mainsail's head, P about 5.2 m)
const SPREAD = 3.0;    // spreaders (est)

export function buildRig(K, M, C) {
  const m = S.mast, foot = deckY(m, 0);
  K.rod([0, foot, m], [0, HOUNDS, m], 0.034, M.alu, { seg: 12 });
  K.rod([0, HOUNDS, m], [0, TOP, m - 0.03], 0.034, M.alu, { seg: 12, r2: 0.022 });
  K.rbox(-0.05, 0.05, m - 0.06, m + 0.06, foot, foot + 0.05, M.black, 0.015);      // mast step
  const chain = (sd) => [sd * (Do(3.1) - 0.03), sheer(3.1) + 0.03, 3.1];
  const tip = (sd) => [sd * 0.42, SPREAD, m - 0.18];
  for (const sd of [-1, 1]) {
    K.rod([sd * 0.03, SPREAD, m - 0.01], tip(sd), 0.011, M.alu);
    K.pipe([chain(sd), tip(sd), [sd * 0.02, HOUNDS, m]], 0.0025, M.steel);
    K.box(sd * (Do(3.1) - 0.012), sd * (Do(3.1) + 0.004), 3.08, 3.12, sheer(3.1) - 0.04, sheer(3.1) + 0.05, M.steel);   // chainplate
  }
  K.rod([0, HOUNDS, m + 0.035], [0, 0.56, 4.42], 0.0025, M.steel);                 // forestay
  // bowsprit, run out through its tube in the foredeck
  K.rod([0, deckY(3.6, 0) + 0.04, 3.6], [0, 0.58, S.sprit], 0.022, M.black, { seg: 10, r2: 0.019 });
  K.rod([0, deckY(4.3, 0) - 0.005, 4.3], [0, sheer(4.55) + 0.01, 4.56], 0.03, M.black, { seg: 10 });

  // boom and vang: they swing with the mainsheet
  const n = Y.neck, aft = 1.0;
  K.as('boom', () => {
    K.rod([0, n, m - 0.04], [0, n, aft], 0.03, M.alu, { seg: 10 });
    K.box(-0.022, 0.022, aft - 0.04, aft + 0.02, n - 0.035, n + 0.03, M.black);
    K.rod([0, foot + 0.08, m - 0.04], [0, n - 0.02, m - 0.6], 0.012, M.black);      // vang
    K.rod([0, n - 0.03, 1.4], [0, n - 0.03, 2.4], 0.004, C.strap);                   // mainsheet run along the boom
  });
  // the mainsail rolled along the boom, and the sheet down to the centre block; the jib rolled on the foredeck
  K.as('mainStow', () => {
    K.rbox(-0.06, 0.06, aft + 0.05, m - 0.1, n + 0.02, n + 0.14, C.mainsail, 0.055);
    K.rod([0, n - 0.03, 1.6], [0, 0.26, S.traveller], 0.004, M.rope);
    K.rod([0.015, n - 0.03, 1.6], [0.015, 0.26, S.traveller], 0.004, M.rope);
  });
  K.as('jibStow', () => K.rod([0.1, deckY(3.6, 0.1) + 0.05, 3.6], [0.05, deckY(4.3, 0.05) + 0.04, 4.3], 0.05, C.mainsail, { r2: 0.03, seg: 10 }));
}
