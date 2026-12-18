// Mast with three swept spreaders, shrouds, forestay with the furled genoa, split backstay,
// boom with its lazy bag and vang. The sailing simulator moves the parts built in K.as().

import * as THREE from 'three';

/** Oval spar between two [t, y, s] points: rt = half-width athwartships, rs = half-depth fore and aft. */
function spar(K, a, b, rt, rs, mat, seg = 16) {
  const A = new THREE.Vector3(a[0], a[1], -a[2]), B = new THREE.Vector3(b[0], b[1], -b[2]), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(1, 1, len, seg).scale(rt, 1, rs);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return K.add(g, mat);
}

export function buildRig(K, M, C, H) {
  const { L, S, Y, Do, sheer, roofY } = H, R = L.RIG, m = R.main, gen = R.genoa ?? R.jib, ms = S.mast, end = L.SPEC.hull;
  const foot = roofY(ms, 0), top = m.head[0] + 0.45, sweep = 0.06;   // spreaders swept aft
  const sAt = (y) => ms + 0.02 - (y - foot) * 0.003;                  // the mast rakes a little aft
  spar(K, [0, foot, sAt(foot)], [0, top, sAt(top)], 0.11, 0.17, M.alu);
  K.rod([0, foot - 0.02, ms], [0, foot + 0.08, ms], 0.2, M.alu, { seg: 16 });        // mast step
  K.rbox(-0.06, 0.06, sAt(top) - 0.25, sAt(top) + 0.08, top, top + 0.06, M.alu, 0.02);   // masthead crane

  // spreaders and shrouds: caps to the masthead, intermediates and lowers
  const chain = (sd) => [sd * R.chainT, sheer(S.mast - 0.25) + 0.05, R.chainS];
  const sp = R.spreaders, width = [1.05, 0.78, 0.52];
  for (const sd of [-1, 1]) {
    const tips = sp.map((y, i) => [sd * width[i], y, sAt(y) - sweep * (3 - i) - 0.1]);
    sp.forEach((y, i) => spar(K, [0, y, sAt(y)], tips[i], 0.035, 0.012, M.alu, 8));
    const c = chain(sd);
    K.pipe([c, ...tips, [0, top - 0.25, sAt(top)]], 0.006, M.steel);
    K.pipe([c, tips[0], [0, sp[1] + 0.05, sAt(sp[1])]], 0.005, M.steel);
    K.rod(c, [0, sp[0] + 0.05, sAt(sp[0])], 0.005, M.steel);
  }
  // forestay with the furled genoa, split backstay to the stern corners
  K.rod([0, R.hounds, sAt(R.hounds) + 0.1], [0, gen.tack[0], gen.tack[1]], 0.006, M.steel);
  const split = top - 5.5;
  K.rod([0, top, sAt(top) - 0.2], [0, split, 0.9], 0.005, M.steel);
  for (const sd of [-1, 1]) K.rod([0, split, 0.9], [sd * (Do(0.15) - 0.3), sheer(0.15) + 0.05, 0.15], 0.005, M.steel);
  K.as('jibStow', () => K.rod([0, gen.tack[0] + 0.35, gen.tack[1] - 0.04], [0, gen.head[0] - 0.4, gen.head[1] + 0.3], 0.075, M.sail, { r2: 0.03, seg: 10 }));
  K.rod([0, gen.tack[0] - 0.05, gen.tack[1]], [0, gen.tack[0] + 0.35, gen.tack[1] - 0.04], 0.05, M.alu, { seg: 12 });    // furling drum

  // boom and vang: they swing with the mainsheet
  const nk = m.neck, ck = m.clew;
  K.as('boom', () => {
    spar(K, [0, nk[0], ms - 0.15], [0, ck[0], ck[1] - 0.12], 0.07, 0.11, M.alu, 12);
    K.rod([0, foot + 0.35, ms - 0.15], [0, nk[0] - 0.08, ms - 1.6], 0.028, M.black);
    K.rbox(-0.04, 0.04, ck[1] - 0.2, ck[1] - 0.05, ck[0] - 0.12, ck[0] - 0.06, M.steel, 0.01);
  });
  // the mainsail flaked in its lazy bag, and the lazy jacks: hidden under sail
  K.as('mainStow', () => {
    // the bag: deep at the mast, shallower towards the clew, in three overlapping lengths
    const len = ms - 0.2 - (ck[1] + 0.2);
    for (const [f0, f1, h, w] of [[0, 0.4, 0.42, 0.17], [0.35, 0.75, 0.36, 0.155], [0.7, 1, 0.28, 0.14]]) {
      const y = nk[0] + 0.06 + (ck[0] - nk[0]) * (f0 + f1) / 2;
      K.rbox(-w, w, ms - 0.2 - len * f1, ms - 0.2 - len * f0, y, y + h, M.canvas, 0.1);
    }
    for (const sd of [-1, 1]) for (const k of [0.3, 0.65]) {
      const s = ms - (ms - ck[1]) * k, y = nk[0] + (ck[0] - nk[0]) * k;
      K.rod([sd * 0.16, y + 0.45, s], [0, 10, ms - 0.1], 0.003, M.rope);
    }
  });
  void Y; void end;
}
