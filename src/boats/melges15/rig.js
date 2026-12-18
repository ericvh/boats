// Melges 15 rig: deck-stepped aluminium mast with swept adjustable spreaders and no backstay, the
// retracting bowsprit (shown run out) in its deck guides, the high boom with the Gnav vang (a strut
// from the mast above the boom down to a car on the boom's top), the mainsheet's boom block, and the
// stowed sails.
// Spar and sail positions are the sailing specification's (src/sail/specs.js, entry melges15).

import { Do, sheer, deckY, Y, S } from './lines.js';
import { block } from './deck.js';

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
    K.box(sd * 0.025, sd * 0.06, m - 0.04, m + 0.02, SPREAD - 0.025, SPREAD + 0.025, M.black);              // adjustable spreader bracket
    K.rbox(tip(sd)[0] - 0.015, tip(sd)[0] + 0.015, tip(sd)[2] - 0.02, tip(sd)[2] + 0.02, SPREAD - 0.02, SPREAD + 0.02, M.black, 0.01);
    K.pipe([chain(sd), tip(sd), [sd * 0.02, HOUNDS, m]], 0.0025, M.steel);
    K.box(sd * (Do(3.1) - 0.012), sd * (Do(3.1) + 0.004), 3.08, 3.12, sheer(3.1) - 0.04, sheer(3.1) + 0.05, M.steel);   // chainplate
    K.rod(chain(sd), [chain(sd)[0] - sd * 0.006, chain(sd)[1] + 0.1, chain(sd)[2] - 0.002], 0.005, M.steel, { seg: 8 });   // adjuster
  }
  K.rod([0, HOUNDS, m + 0.035], [0, 0.56, 4.42], 0.0025, M.steel);                 // forestay
  // bowsprit, run out through two guides on the foredeck and the fitting at the stem; tack line and block at its end
  const sy = (s) => deckY(3.6, 0) + 0.04 + ((s - 3.6) * (0.58 - deckY(3.6, 0) - 0.04)) / (S.sprit - 3.6);
  K.rod([0, sy(3.6), 3.6], [0, 0.58, S.sprit], 0.022, M.black, { seg: 10, r2: 0.019 });
  K.rod([0, deckY(4.3, 0) - 0.005, 4.3], [0, sheer(4.55) + 0.01, 4.56], 0.03, M.black, { seg: 10 });
  for (const s of [3.72, 4.05]) K.rbox(-0.032, 0.032, s - 0.025, s + 0.025, deckY(s, 0) - 0.005, sy(s) + 0.03, M.black, 0.01);
  K.rod([0, sy(3.6), 3.6], [0, sy(3.6), 3.57], 0.026, M.black, { seg: 10 });                                   // its end stop
  block(K, M, [0, 0.545, S.sprit - 0.01], 0.016, 't');
  K.pipe([[0.012, 0.53, S.sprit - 0.02], [0.03, 0.55, 4.6], [0.045, deckY(4.2, 0.045) + 0.012, 4.2], [0.045, deckY(3.75, 0.045) + 0.012, 3.75], [0.06, deckY(3.3, 0.06) + 0.012, 3.3]], 0.003, C.line, { seg: 5 });
  // the vang's cleat on a swivel on the mast
  K.rod([0, foot + 0.26, m - 0.034], [0, foot + 0.26, m - 0.05], 0.014, M.black, { seg: 8 });
  K.box(-0.018, 0.018, m - 0.075, m - 0.05, foot + 0.24, foot + 0.28, M.black);

  // boom, Gnav vang and the mainsheet's boom block: they swing with the mainsheet
  const n = Y.neck, aft = 1.0, car = m - 0.7;
  K.as('boom', () => {
    K.rod([0, n, m - 0.04], [0, n, aft], 0.03, M.alu, { seg: 10 });
    K.box(-0.022, 0.022, aft - 0.04, aft + 0.02, n - 0.035, n + 0.03, M.black);
    K.box(-0.025, 0.025, m - 0.1, m - 0.035, n - 0.03, n + 0.03, M.black);                     // gooseneck
    K.box(-0.01, 0.01, m - 1.0, m - 0.45, n + 0.028, n + 0.038, M.black);                       // track on the boom's top
    K.box(-0.018, 0.018, car - 0.045, car + 0.045, n + 0.03, n + 0.052, M.black);               // car
    K.box(-0.02, 0.02, m - 0.075, m - 0.034, n + 0.43, n + 0.49, M.black);                      // strut's fitting on the mast
    K.rod([0, n + 0.46, m - 0.06], [0, n + 0.05, car], 0.013, M.alu, { seg: 8 });             // the strut
    block(K, M, [0, n + 0.06, m - 0.25], 0.016, 's');
    for (const o of [-0.006, 0.006]) K.rod([o, n + 0.045, car + 0.04], [o, n + 0.06, m - 0.26], 0.0025, M.rope, { seg: 5 });
    K.rod([0, n + 0.06, m - 0.235], [0, foot + 0.29, m - 0.06], 0.0025, M.rope, { seg: 5 });
    K.rod([0, n - 0.03, 1.55], [0, n - 0.03, 2.4], 0.004, C.strap);                   // mainsheet run along the boom
    K.rod([0, n - 0.03, 1.55], [0, n - 0.08, 1.55], 0.004, C.strap);                  // strop and the boom block
    block(K, M, [0, n - 0.1, 1.55], 0.022, 't');
  });
  // the mainsail rolled along the boom, and the 3:1 sheet down to the ratchet block; the jib rolled on the foredeck
  K.as('mainStow', () => {
    K.rbox(-0.06, 0.06, aft + 0.05, m - 1.05, n + 0.02, n + 0.14, C.mainsail, 0.055);
    for (const [o, s] of [[-0.008, 1.55], [0, 1.55], [0.008, 1.55]]) K.rod([o, n - 0.12, s], [o, 0.3, S.traveller + 0.07], 0.0035, M.rope, { seg: 5 });
  });
  K.as('jibStow', () => K.rod([0.1, deckY(3.6, 0.1) + 0.05, 3.6], [0.05, deckY(4.3, 0.05) + 0.04, 4.3], 0.05, C.mainsail, { r2: 0.03, seg: 10 }));
}
