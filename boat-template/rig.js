// Mast, standing rigging, boom, stowed sails, wheel and pedestal.
//
// The sailing simulator moves the parts built inside K.as(name, ...): see the names in AGENTS.md.
// The walkthrough shows them as they are built.

import { sheer, Do, Y, S } from './lines.js';
import { SAILING } from './sailing.js';

export function buildRig(K, M) {
  const m = SAILING.main, mast = S.mast, foot = Y.roofCrown, hounds = 12.2;
  const G = SAILING.headsails[0];

  // mast, spreaders, shrouds, forestay, backstay
  K.rod([0, foot, mast], [0, m.head[0] + 0.15, mast], 0.075, M.alu, { seg: 12, r2: 0.06 });
  const chain = (sd) => [sd * (Do(mast) - 0.12), sheer(mast) + 0.05, mast + 0.05], spreader = (sd) => [sd * 0.85, 7.3, mast];
  for (const sd of [-1, 1]) {
    K.rod([0, 7.3, mast], spreader(sd), 0.02, M.alu);
    K.pipe([chain(sd), spreader(sd), [0, hounds, mast]], 0.0045, M.steel);
    K.rod(chain(sd), [0, 7.2, mast], 0.004, M.steel);
  }
  K.rod([0, hounds, mast + 0.04], [0, G.tack[0], G.tack[1]], 0.005, M.steel);
  K.rod([0, m.head[0] + 0.1, mast - 0.05], [0, sheer(0.05) + 0.05, 0.08], 0.004, M.steel);
  K.rod([0, 1.3, 8.9], [0, 1.35, 9.65], 0.035, M.alu);                     // bowsprit for the gennaker

  // boom and kicker: they swing with the mainsheet
  K.as('boom', () => {
    K.rod([0, m.neck[0], mast - 0.08], [0, m.neck[0], m.clew[1] - 0.05], 0.055, M.alu, { seg: 10 });
    K.rod([0, foot + 0.25, mast - 0.08], [0, m.neck[0] - 0.05, mast - 0.9], 0.02, M.black);
  });
  // the mainsail flaked on the boom under its cover, and the genoa rolled on the forestay: hidden while they are set
  K.as('mainStow', () => K.rbox(-0.13, 0.13, m.clew[1] + 0.1, mast - 0.15, m.neck[0] + 0.05, m.neck[0] + 0.3, M.canvas, 0.1));
  K.as('jibStow', () => K.rod([0, G.tack[0] + 0.3, G.tack[1] - 0.03], [0, G.head[0] - 0.4, G.head[1] + 0.25], 0.06, M.sail, { r2: 0.025 }));

  // mainsheet traveller across the cockpit sole
  const [, ty, ts] = SAILING.fit.traveller, half = SAILING.fit.track;
  K.box(-half - 0.03, half + 0.03, ts - 0.03, ts + 0.03, Y.cockpit, ty, M.alu);

  // pedestal and wheel: the wheel turns about its axle at `at`, radius r
  const at = [0, 1.02, S.wheel], r = 0.4;
  K.rod([0, Y.cockpit, S.wheel + 0.15], [0, 1.02, S.wheel + 0.15], 0.06, M.steel);
  K.box(-0.12, 0.12, S.wheel + 0.08, S.wheel + 0.24, 1.0, 1.12, M.black);
  K.as('wheel', () => {
    const rim = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [r * Math.cos(a), at[1] + r * Math.sin(a), at[2]]; });
    K.pipe(rim, 0.016, M.steel);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; K.rod([0, at[1], at[2]], [r * Math.cos(a), at[1] + r * Math.sin(a), at[2]], 0.01, M.steel); }
    K.rod([0, at[1], at[2] - 0.04], [0, at[1], at[2] + 0.15], 0.025, M.steel);
  }, { at, r, tilt: 0 });
}
