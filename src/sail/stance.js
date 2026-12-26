// How somebody on deck holds themselves: hips here, feet and hands there, the limbs bent to reach. It works on the skeleton of
// people/lib/pose.js, in the figure's own axes (x to its left, y up, z ahead) and its own size, before it is scaled.
import { Quaternion, Vector3 } from 'three';

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), V = (x, y, z) => new Vector3(x, y, z);
const turn = (axis, a) => new Quaternion().setFromAxisAngle(axis, a), sum = (...q) => q.reduce((a, b) => a.multiply(b));
export const SIDES = [['Left', 1], ['Right', -1]];

/** Two bones from a to a target, bending toward the pole: the way each of them points. */
function reach(from, to, l1, l2, pole) {
  const d = to.clone().sub(from), L = Math.max(Math.abs(l1 - l2) + 0.02, Math.min(d.length(), (l1 + l2) * 0.99)); d.normalize();
  const c = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  const e = d.clone().multiplyScalar(c * l1).addScaledVector(side, Math.sqrt(1 - c * c) * l1); return [e.clone().normalize(), d.multiplyScalar(L).sub(e).normalize()];
}

/**
 * P: a Poser; t: seconds; S: { hip: [y, z, x], where the hips are, tip: how far the hips roll back (radians, negative back), lean, roll, twist: of the trunk (ahead, to its left, to its left),
 * look: [to its left, down], feet, hands: { Left, Right }: { at: Vector3 of the ankle or wrist, pole: which way the knee or elbow goes, pitch: toes down, grip: 0 to 1.4, roll: of the wrist } }.
 * Returns how far the eyes are shut.
 */
export function hold(P, t, S) {
  const breath = Math.sin(t * 1.5), abs = {}, D = {}, [hy, hz, hx = 0] = S.hip, lean = S.lean || 0, roll = S.roll || 0, twist = S.twist || 0, bones = P.a.bones, H = P.at('Hips');
  const part = (k) => sum(turn(Y, twist * k), turn(Z, -roll * k), turn(X, (S.tip ?? lean * 0.5) * (1 - k) + lean * k));
  abs.Hips = part(0); abs.Spine = part(0.35); abs.Spine1 = part(0.7); abs.Spine2 = part(1).multiply(turn(X, 0.012 * breath));
  const [yaw, down] = S.look || [0, 0]; abs.Neck = sum(turn(Y, twist * 0.7 + yaw * 0.4), turn(Z, -roll * 0.4), turn(X, lean * 0.45 + down * 0.3)); abs.Head = sum(turn(Y, twist * 0.4 + yaw), turn(Z, -roll * 0.1), turn(X, lean * 0.1 + down));
  const spot = (n) => { let k = P.i[n]; const chain = []; while (k >= 0) { chain.unshift(k); k = P.parent[k]; } const v = V(hx, hy, hz); let q = new Quaternion(); chain.forEach((c, j) => { if (j) v.add(P.world[c].p.clone().sub(P.world[chain[j - 1]].p).applyQuaternion(q)); const m = bones[c].name.replace(/^mixamorig:?/, ''); if (abs[m]) q = abs[m]; }); return v; };
  const limb = (n, m, d) => { abs[n] = new Quaternion().setFromUnitVectors(P.dir(n, m), d); };
  for (const [s, k] of SIDES) {
    const F = S.feet[s], [d1, d2] = reach(spot(`${s}UpLeg`), F.at, P.len(`${s}UpLeg`, `${s}Leg`), P.len(`${s}Leg`, `${s}Foot`), F.pole); limb(`${s}UpLeg`, `${s}Leg`, d1); limb(`${s}Leg`, `${s}Foot`, d2);
    abs[`${s}Foot`] = turn(Y, k * (F.out ?? 0.14)).multiply(turn(X, F.pitch || 0)); if (F.pitch > 0.3) abs[`${s}ToeBase`] = turn(Y, k * (F.out ?? 0.14));
    const G = S.hands[s], [a1, a2] = reach(spot(`${s}Arm`), G.at, P.len(`${s}Arm`, `${s}ForeArm`), P.len(`${s}ForeArm`, `${s}Hand`), G.pole); limb(`${s}Arm`, `${s}ForeArm`, a1); limb(`${s}ForeArm`, `${s}Hand`, a2);
    if (G.roll) abs[`${s}ForeArm`].premultiply(turn(a2, k * G.roll));
    const across = P.at(`${s}HandPinky1`).clone().sub(P.at(`${s}HandIndex1`)).normalize().multiplyScalar(k), grip = G.grip ?? 0.2; if (G.bend) D[`${s}Hand`] = turn(across, G.bend);
    ['Index', 'Middle', 'Ring', 'Pinky'].forEach((f, j) => { for (const q of [1, 2, 3]) D[`${s}Hand${f}${q}`] = turn(across, grip * (0.72 + j * 0.14) * (q === 1 ? 0.75 : 1)); }); D[`${s}HandThumb2`] = turn(across, grip * 0.25); D[`${s}HandThumb3`] = turn(across, grip * 0.35);
    D[`${s}Shoulder`] = turn(Z, -k * 0.03);
  }
  P.apply(D, abs, null); bones[0].position.set(P.local[0].p.x + hx, hy, P.local[0].p.z + hz); P.drop = hy - H.y;
  return P.blink(t, {});
}
