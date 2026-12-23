// What a boat tows in a gale to slow herself: a drogue from the stern, or a parachute sea anchor from the bow.
// Part of the physics: no graphics library.
//
// The drogue is a series drogue, Donald Jordan's: a long line with a hundred or so small cones spliced into it, on a bridle from
// both quarters. She still makes way, slowly, with the seas behind her, and answers her helm. The sea anchor is a parachute on a long
// nylon line, from the bow (from both bows of a catamaran): it all but stops her, and holds her head to the seas. Each is a drag in
// the water at the end of a line that stretches: it creeps after the boat just fast enough for its drag to match the pull.

import { G } from './weather.js';
import { bowOf } from './specs.js';

const RHO = 1025, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const DRAGS = { drogue: 'Drogue', chute: 'Sea anchor' };
const PAY = 3, HEAVE = 1.3;                                          // metres a second: paid out, and winched in (est)

/**
 * What she carries. Cones: from the numbers published for the Jordan drogue (100 at 10,000 lb, 116 at 20,000 lb, about 130 at 25,000 lb),
 * 5 inches across, on 300 ft of line (Practical Sailor). Sea anchor: a third of the boat's length across, as US Sailing advises.
 * The makers want 300 ft of line for it or 12 boat lengths, if that is more; here it is held to 120 m, so that it is set sooner (est).
 * Drag coefficients and the stretch of the line are est.
 */
export function dragsOf(S) {
  const m = S.displacement, L = S.lwl * 1.04, cones = Math.round(84 + 0.00364 * m), across = L / 3;
  return { drogue: { cones, line: 91, K: 0.5 * RHO * 1.2 * cones * (Math.PI / 4) * 0.127 ** 2 }, chute: { across, line: clamp(12 * L, 91, 120), K: 0.5 * RHO * 1.3 * (Math.PI / 4) * across ** 2 }, EA: 12 * m + 8000 };
}

export class Drag {
  constructor(boat) {
    this.boat = boat; const S = boat.spec; this.gear = S.unballasted ? null : dragsOf(S);
    const half = S.mono ? Math.max(0.35, (S.hull.deckHalf[0][1] || 0) * 0.9) : S.hull.c + 0.3, aft = (S.mono ? S.hull.deckHalf[0][0] : S.hull.wl[0][0]) + 0.15, y = S.hull.deck - 0.1;
    const J = bowOf(S), end = S.mono ? 0 : S.hull.wl.at(-1)[0] - 0.45;
    this.at = { drogue: [[-half, y, aft], [half, y, aft]], chute: S.mono ? [[0, (S.tackle?.roller || J)[0], (S.tackle?.roller || [0, J[1] + 0.1])[1]]] : [[-S.hull.c, y, end], [S.hull.c, y, end]] };      // where the lines are made fast
    this.reset();
  }

  reset() { this.kind = null; this.out = 0; this.want = 0; this.p = [0, 0]; this.load = 0; this.mean = 0; this.taut = 0; this.drift = 0; this.stalled = false; this.was = null; }

  get stowed() { return !this.kind; }
  /** The shortest line there can be: the thing itself has come up to the bridle, whose two legs would only pull against each other. */
  get least() { return 1 + 1.2 * Math.abs(this.at[this.kind][0][0]); }
  /** All the line is out, and it has taken the load. */
  get set() { return !!this.kind && this.want > 0 && this.out >= this.want - 0.1 && this.mean > 0.004 * this.boat.mass * G; }
  /** She hangs from it by the bow: nothing to steer or sail. */
  get held() { return this.kind === 'chute'; }
  get hauling() { return !!this.kind && this.want === 0; }

  /** Let one go: 'drogue' or 'chute'. Returns why not, if not. */
  stream(kind) {
    if (!this.gear) return 'A dinghy carries neither. Sail her ashore.'; if (this.kind) return `The ${DRAGS[this.kind].toLowerCase()} is already out.`; if (!this.boat.tackle.stowed) return 'She is made fast to the bottom already.';
    this.reset(); this.kind = kind; this.want = this.gear[kind].line; this.out = this.least + 0.5; const a = this.mid(); this.p = [a[0], a[2]]; return null;
  }
  recover() { this.want = 0; }

  point(t, y, s) { const b = this.boat, o = b.toWorld(t, y - b.spec.kg, b.lcg - s); return [b.p[0] + o[0], b.p[1] + o[1], b.p[2] + o[2]]; }
  /** The middle of where the lines leave her, in the world. */
  mid() { const P = this.at[this.kind].map((q) => this.point(...q)); return [0, 1, 2].map((i) => P.reduce((s, q) => s + q[i], 0) / P.length); }

  step(dt, wx, F, T) {
    if (!this.kind) return; const b = this.boat, g = this.gear[this.kind], fl = wx.flow || [0, 0], ends = this.at[this.kind], most = 0.08 * b.mass * G + 150;       // what the winches and the windlass can pull (est)
    if (this.was && Math.hypot(b.p[0] - this.was[0], b.p[2] - this.was[1]) > 60) { this.reset(); return; }                                    // put down somewhere else
    this.was = [b.p[0], b.p[2]]; this.p[0] += fl[0] * dt; this.p[1] += fl[1] * dt;

    // ---------------------------------------------------------------- the line, paid out or winched in
    const m = this.mid(), far = Math.hypot(this.p[0] - m[0], this.p[1] - m[2]);
    if (this.out < this.want) this.out = Math.min(this.want, Math.max(this.out + PAY * dt, Math.min(far, this.out + 12 * dt)));
    else if (this.hauling) { const ease = clamp(1.15 - this.mean / most, 0, 1); this.stalled = ease < 0.08; this.out -= HEAVE * ease * dt; if (this.out < this.least) { this.reset(); return; } }

    // how much of it bites: the cones that are in the water; the parachute once it has filled, or spilt by its trip line
    const share = this.kind === 'drogue' ? clamp((this.out - 12) / (g.line - 12), 0.02, 1) : this.hauling ? 0.03 : clamp((this.out / g.line - 0.5) / 0.5, 0.02, 1), K = g.K * share, k = this.gear.EA / Math.max(12, this.out) / ends.length;

    // ---------------------------------------------------------------- the pull of each leg
    let X = 0, Z = 0, sum = 0, over = 0; for (const [t, y, s] of ends) {
      const a = this.point(t, y, s), dx = this.p[0] - a[0], dz = this.p[1] - a[2], L = Math.hypot(dx, dz) || 1e-3, long = L - this.out; if (long <= 0) continue; over = Math.max(over, long);
      const x = t, h = y - b.spec.kg, z = b.lcg - s, v = b.toWorld(b.v[0] + b.w[1] * z - b.w[2] * h, 0, b.v[2] - b.w[1] * t), ux = dx / L, uz = dz / L, away = -(v[0] * ux + v[2] * uz);
      const pull = Math.max(0, k * long + 0.12 * Math.sqrt(k * b.mass) * away * clamp(long / 0.5, 0, 1)), f = b.toBody(ux * pull, -0.1 * pull, uz * pull);
      b._apply(F, T, f[0], f[1], f[2], x, h, z); X -= ux * pull; Z -= uz * pull; sum += pull;
    }
    this.load = sum; this.mean += (sum - this.mean) * Math.min(1, dt / 6); this.taut = clamp(sum / (0.012 * b.mass * G), 0, 1);

    // ---------------------------------------------------------------- and the thing itself, dragged through the water
    const pull = Math.hypot(X, Z), v = Math.sqrt(pull / K); this.drift = v;
    if (pull > 0) { const d = Math.min(v * dt, 0.4 * over); this.p[0] += (X / pull) * d; this.p[1] += (Z / pull) * d; }
  }
}
