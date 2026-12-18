// J/80 rig: keel-stepped fractional mast with one set of swept spreaders, backstay, the
// retracting bowsprit (shown run out), boom and vang, stowed sails and the mainsheet.
// Spar and sail positions are the sailing specification's (src/sail/specs.js, entry j80).

import { Do, sheer, deckY, roofY, Y, S } from './lines.js';

const HOUNDS = 10.46;   // forestay: I (9.60, pub) above the sheer at the mast
const TOP = 11.05;      // masthead, just above the mainsail's head (P 9.14 pub above the gooseneck)
const SPREAD = 5.9;     // spreaders (est)

export function buildRig(K, M, C) {
  const m = S.mast, foot = roofY(m, 0);

  // mast: tapered above the hounds, black masthead crane
  K.rod([0, foot, m], [0, HOUNDS, m], 0.052, M.alu, { seg: 14 });
  K.rod([0, HOUNDS, m], [0, TOP, m], 0.052, M.alu, { seg: 14, r2: 0.03 });
  K.box(-0.025, 0.025, m - 0.18, m + 0.03, TOP, TOP + 0.04, M.black);
  K.rod([0, foot, m], [0, foot + 0.06, m], 0.075, M.black, { seg: 14 });          // mast collar
  // swept spreaders and the shrouds: caps to the masthead region, lowers to the spreader roots
  const chain = (sd) => [sd * (Do(S.chain) - 0.085), deckY(S.chain, Do(S.chain) - 0.085) + 0.07, S.chain];
  const tip = (sd) => [sd * 0.78, SPREAD, m - 0.25];
  for (const sd of [-1, 1]) {
    K.rod([sd * 0.04, SPREAD, m - 0.02], tip(sd), 0.016, M.alu, { r2: 0.011 });
    K.pipe([chain(sd), tip(sd), [sd * 0.03, HOUNDS, m]], 0.0035, M.steel);
    K.rod(chain(sd), [sd * 0.04, SPREAD - 0.05, m], 0.003, M.steel);
  }
  // forestay to the stem, backstay to the transom
  K.rod([0, HOUNDS, m + 0.05], [0, 1.0, 7.9], 0.0035, M.steel);
  K.rod([0, TOP, m - 0.16], [0, sheer(0) + 0.08, 0.05], 0.003, M.steel);
  K.rod([0, sheer(0) + 0.02, 0.05], [0, sheer(0) + 0.08, 0.05], 0.008, M.steel);

  // bowsprit, run out (it slides back inside the hull when the spinnaker is down)
  K.rod([0, 0.97, 6.9], [0, 1.02, S.sprit], 0.035, M.black, { seg: 12, r2: 0.03 });
  K.rod([0, 1.02, S.sprit], [0, 1.03, S.sprit + 0.03], 0.022, M.steel);

  // boom and vang: they swing with the mainsheet
  const n = Y.neck, aft = 1.22;
  K.as('boom', () => {
    K.rod([0, n, m - 0.06], [0, n, aft], 0.042, M.alu, { seg: 10 });
    K.box(-0.03, 0.03, aft - 0.06, aft + 0.02, n - 0.05, n + 0.04, M.black);
    K.rod([0, foot + 0.12, m - 0.06], [0, n - 0.03, m - 0.95], 0.02, M.black);   // vang
    K.rod([0, n - 0.05, 1.3], [0, n - 0.05, 3.0], 0.004, M.rope);                 // reefing line under the boom
  });
  // the mainsail flaked on the boom, sheet tackle and traveller; the jib bagged on the foredeck
  K.as('mainStow', () => {
    K.rbox(-0.09, 0.09, aft + 0.08, m - 0.15, n + 0.02, n + 0.2, C.mainsail, 0.08);
    K.rod([0, n - 0.05, aft + 0.12], [0, Y.cockpit + 0.12, S.traveller], 0.004, M.rope);
    K.rod([0.02, n - 0.05, aft + 0.12], [0.02, Y.cockpit + 0.12, S.traveller], 0.004, M.rope);
  });
  K.as('jibStow', () => K.rod([0, deckY(6.3, 0) + 0.08, 6.3], [0, deckY(7.55, 0) + 0.06, 7.55], 0.09, C.jib, { r2: 0.05, seg: 10 }));

  // mainsheet traveller across the cockpit sole, with its block
  const half = 0.45, ty = Y.cockpit;
  K.box(-half - 0.03, half + 0.03, S.traveller - 0.03, S.traveller + 0.03, ty, ty + 0.04, M.alu);
  K.rbox(-0.04, 0.04, S.traveller - 0.04, S.traveller + 0.04, ty + 0.04, ty + 0.12, M.black, 0.02);
}
